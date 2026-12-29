-- Pehlivan Market sezon 3: kullanıcı adı + şifre, sunucu tarafından kontrol edilen oturumlar.
begin;
lock table public.pehlivan_market_players in access exclusive mode;

create table public.pehlivan_market_accounts (
  player_id text primary key references public.pehlivan_market_players(id) on delete cascade,
  pin_hash text not null,
  market jsonb not null default '{}'::jsonb,
  character jsonb,
  taken_over boolean not null default false,
  revision bigint not null default 0,
  active_session text,
  last_request text,
  failed_count integer not null default 0,
  lock_count integer not null default 0,
  locked_until timestamptz,
  created_at timestamptz not null default now()
);
create table public.pehlivan_market_sessions (
  token_hash text primary key,
  player_id text not null references public.pehlivan_market_accounts(player_id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '90 days'
);
create index pehlivan_market_sessions_player_idx on public.pehlivan_market_sessions(player_id);
create table public.pehlivan_market_auth_limits (
  key text primary key,
  window_start timestamptz not null default now(),
  hits integer not null default 0
);

alter table public.pehlivan_market_accounts enable row level security;
alter table public.pehlivan_market_sessions enable row level security;
alter table public.pehlivan_market_auth_limits enable row level security;
alter table public.pehlivan_market_players enable row level security;
revoke all on public.pehlivan_market_accounts, public.pehlivan_market_sessions, public.pehlivan_market_auth_limits from public, anon, authenticated;
create function public.pehlivan_market_name_key(p_name text) returns text
language sql immutable set search_path = '' as $$
 select trim(both '-' from regexp_replace(translate(lower(translate(p_name,'ÇçĞğIıİiÖöŞşÜüÂâ','ccggiiiioossuuaa')),'çğıöşüâ','cgiosua'), '[^a-z0-9]+', '-', 'g'));
$$;

create function public.pehlivan_market_hash(p_text text) returns text
language sql immutable set search_path = '' as $$
 select encode(extensions.digest(p_text, 'sha256'), 'hex');
$$;

create function public.pehlivan_market_rate(p_kind text, p_limit integer) returns boolean
language plpgsql security definer set search_path = '' as $$
declare h jsonb; ip text; k text; n integer; ok boolean := true;
begin
 begin h := nullif(current_setting('request.headers', true), '')::jsonb; exception when others then h := null; end;
 ip := coalesce(nullif(h->>'cf-connecting-ip',''), nullif(trim(split_part(h->>'x-forwarded-for', ',', 1)),''), 'unknown');
 k := p_kind || ':' || public.pehlivan_market_hash(ip);
 delete from public.pehlivan_market_auth_limits where window_start < now() - interval '1 day';
 insert into public.pehlivan_market_auth_limits as l(key,hits) values(k,1)
 on conflict(key) do update set
   hits = case when l.window_start < now() - interval '10 minutes' then 1 else l.hits+1 end,
   window_start = case when l.window_start < now() - interval '10 minutes' then now() else l.window_start end
 returning hits into n;
 if n > p_limit then ok := false; end if;
 return ok;
end $$;

create function public.pehlivan_market_payload(p_id text) returns jsonb
language sql security definer set search_path = '' as $$
 select jsonb_build_object('ok',true,'player',to_jsonb(p)-'owner_id','market',a.market,'character',a.character,'takenOver',a.taken_over,'revision',a.revision)
 from public.pehlivan_market_accounts a join public.pehlivan_market_players p on p.id=a.player_id
 where a.player_id=p_id;
$$;

create function public.pehlivan_market_new_session(p_id text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare t text; th text;
begin
 t := replace(gen_random_uuid()::text,'-','') || replace(gen_random_uuid()::text,'-','') || encode(extensions.gen_random_bytes(16),'hex');
 th := public.pehlivan_market_hash(t);
 delete from public.pehlivan_market_sessions where player_id=p_id and expires_at < now();
 insert into public.pehlivan_market_sessions(token_hash,player_id) values(th,p_id);
 update public.pehlivan_market_accounts set active_session=th where player_id=p_id;
 return public.pehlivan_market_payload(p_id) || jsonb_build_object('token',t);
end $$;

create function public.pehlivan_market_register(p_username text, p_pin text, p_character jsonb default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare n text; k text; pid text;
begin
 n := regexp_replace(trim(coalesce(p_username,'')), '\s+', ' ', 'g');
 k := public.pehlivan_market_name_key(n);
 if char_length(n)<2 or char_length(n)>24 or n !~ '^[A-Za-z0-9ÇĞİIÖŞÜçğıöşüÂâ][A-Za-z0-9ÇĞİIÖŞÜçğıöşüÂâ _.-]*$' or char_length(k)=0 then
   return jsonb_build_object('ok',false,'code','username','message','Kullanıcı adı 2–24 karakter olmalı; harf veya rakam kullan.');
 end if;
 if p_pin is null or char_length(p_pin)<4 or char_length(p_pin)>32 or octet_length(p_pin)>72 then
   return jsonb_build_object('ok',false,'code','pin','message','Şifren en az 4, en fazla 32 karakter olmalı. Örneğin 4 rakam yazabilirsin.');
 end if;
 if p_character is not null and (jsonb_typeof(p_character)<>'object' or octet_length(p_character::text)>4000) then
   return jsonb_build_object('ok',false,'message','Karakter bilgisi geçersiz.');
 end if;
 if exists(select 1 from public.pehlivan_market_players where id=k) then
   return jsonb_build_object('ok',false,'code','taken','message','Bu kullanıcı adı alınmış. Başka bir ad seç veya Giriş Yap.');
 end if;
 if not public.pehlivan_market_rate('register',30) then
   return jsonb_build_object('ok',false,'code','rate','message','Çok fazla kayıt denemesi yapıldı. Biraz sonra tekrar dene.');
 end if;
 pid := k;
 begin
   insert into public.pehlivan_market_players(id,owner_id,name,points,task_counts,day)
   values(pid,null,n,0,jsonb_build_object('marketSeason',3,'marketEarned',0,'marketProfit',0,'marketDay',1,'marketSold',0,'money',0),to_char(now() at time zone 'Europe/Istanbul','YYYY-MM-DD'));
   insert into public.pehlivan_market_accounts(player_id,pin_hash,character)
   values(pid,extensions.crypt(p_pin,extensions.gen_salt('bf',10)),p_character);
 exception when unique_violation then
   return jsonb_build_object('ok',false,'code','taken','message','Bu kullanıcı adı alınmış. Başka bir ad seç veya Giriş Yap.');
 end;
 return public.pehlivan_market_new_session(pid);
end $$;

create function public.pehlivan_market_login(p_username text, p_pin text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare a public.pehlivan_market_accounts; k text; mins integer;
begin
 k := public.pehlivan_market_name_key(left(coalesce(p_username,''),100));
 if not public.pehlivan_market_rate('login',60) then
   return jsonb_build_object('ok',false,'code','rate','message','Çok fazla giriş denemesi yapıldı. Birkaç dakika sonra tekrar dene.');
 end if;
 select * into a from public.pehlivan_market_accounts where player_id=k for update;
 if not found then
   perform extensions.crypt('0000',extensions.gen_salt('bf',10));
   return jsonb_build_object('ok',false,'code','credentials','message','Kullanıcı adı veya şifre yanlış.');
 end if;
 if a.locked_until is not null and a.locked_until>now() then
   mins := greatest(1,ceil(extract(epoch from (a.locked_until-now()))/60)::integer);
   return jsonb_build_object('ok',false,'code','locked','message','Çok fazla yanlış deneme. ' || mins || ' dakika sonra tekrar dene.');
 end if;
 if p_pin is null or char_length(p_pin)>32 or extensions.crypt(p_pin,a.pin_hash)<>a.pin_hash then
   if a.failed_count+1>=5 then
     update public.pehlivan_market_accounts set failed_count=0,lock_count=lock_count+1,
       locked_until=now()+make_interval(mins=>least(60,5*power(2,least(a.lock_count,4))::integer))
     where player_id=k;
     return jsonb_build_object('ok',false,'code','locked','message','Çok fazla yanlış deneme. Biraz sonra tekrar dene.');
   end if;
   update public.pehlivan_market_accounts set failed_count=failed_count+1 where player_id=k;
   return jsonb_build_object('ok',false,'code','credentials','message','Kullanıcı adı veya şifre yanlış.');
 end if;
 update public.pehlivan_market_accounts set failed_count=0,lock_count=0,locked_until=null where player_id=k;
 return public.pehlivan_market_new_session(k);
end $$;

create function public.pehlivan_market_resume(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare th text; pid text; a public.pehlivan_market_accounts;
begin
 if p_token is null or char_length(p_token)>200 then return jsonb_build_object('ok',false,'code','session','message','Lütfen tekrar giriş yap.'); end if;
 th := public.pehlivan_market_hash(p_token);
 select player_id into pid from public.pehlivan_market_sessions where token_hash=th and expires_at>now();
 if pid is null then return jsonb_build_object('ok',false,'code','session','message','Oturumun sona ermiş. Lütfen tekrar giriş yap.'); end if;
 select * into a from public.pehlivan_market_accounts where player_id=pid for update;
 if not exists(select 1 from public.pehlivan_market_sessions where token_hash=th and expires_at>now()) then
   return jsonb_build_object('ok',false,'code','session','message','Oturumun sona ermiş. Lütfen tekrar giriş yap.');
 end if;
 update public.pehlivan_market_accounts set active_session=th where player_id=pid;
 update public.pehlivan_market_sessions set expires_at=now()+interval '90 days' where token_hash=th;
 return public.pehlivan_market_payload(pid);
end $$;

create function public.pehlivan_market_takeover(p_token text, p_market jsonb, p_character jsonb default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare th text; pid text; a public.pehlivan_market_accounts;
begin
 if p_token is null then return jsonb_build_object('ok',false,'code','session'); end if;
 th:=public.pehlivan_market_hash(p_token);
 select player_id into pid from public.pehlivan_market_sessions where token_hash=th and expires_at>now();
 if pid is null then return jsonb_build_object('ok',false,'code','session','message','Lütfen tekrar giriş yap.'); end if;
 select * into a from public.pehlivan_market_accounts where player_id=pid for update;
 if a.active_session is distinct from th or not exists(select 1 from public.pehlivan_market_sessions where token_hash=th and expires_at>now()) then
   return jsonb_build_object('ok',false,'code','session','message','Hesabın başka bir yerde açıldı. Lütfen tekrar giriş yap.');
 end if;
 if not a.taken_over then
   -- Başlangıç koşulları herkes için aynıdır; yalnızca stok ve fiyat haritası istemcinin oyun sürümünden alınır.
   if p_market is null or jsonb_typeof(p_market)<>'object' or octet_length(p_market::text)>20000
      or jsonb_typeof(p_market->'stock') is distinct from 'object' or jsonb_typeof(p_market->'prices') is distinct from 'object' then
      return jsonb_build_object('ok',false,'message','Başlangıç bilgileri geçersiz.');
   end if;
   update public.pehlivan_market_accounts set taken_over=true, revision=revision+1,
     market=jsonb_build_object('balance',1250,'level',1,'xp',0,'day',1,'clockMin',480,'open',false,
       'stock',p_market->'stock','prices',p_market->'prices','stats',jsonb_build_object('sales',0,'spent',0,'customers',0),
       'totalEarned',0,'netProfit',0,'itemsSold',0,'campaignSpent',0)
   where player_id=pid;
 end if;
 return public.pehlivan_market_payload(pid);
end $$;

create function public.pehlivan_market_save(p_token text, p_revision bigint, p_player jsonb, p_market jsonb, p_character jsonb default null, p_season integer default 3, p_request text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare th text; pid text; a public.pehlivan_market_accounts; pn integer; profit numeric; earned numeric;
begin
 if p_season is distinct from 3 then return jsonb_build_object('ok',false,'code','season','message','Oyun yenilendi. Sayfayı yenile.'); end if;
 if p_token is null or char_length(p_token)>200 then return jsonb_build_object('ok',false,'code','session','message','Lütfen tekrar giriş yap.'); end if;
 th:=public.pehlivan_market_hash(p_token);
 select player_id into pid from public.pehlivan_market_sessions where token_hash=th and expires_at>now();
 if pid is null then return jsonb_build_object('ok',false,'code','session','message','Lütfen tekrar giriş yap.'); end if;
 select * into a from public.pehlivan_market_accounts where player_id=pid for update;
 if not found then return jsonb_build_object('ok',false,'code','session','message','Lütfen tekrar giriş yap.'); end if;
 if a.active_session is distinct from th or not exists(select 1 from public.pehlivan_market_sessions where token_hash=th and expires_at>now()) then
   return jsonb_build_object('ok',false,'code','session','message','Hesabın başka bir cihazda açıldı. Burada devam etmek için tekrar giriş yap.');
 end if;
 if p_player is not null and p_player ? 'id' and (p_player->>'id') is distinct from pid then
   return jsonb_build_object('ok',false,'code','forbidden','message','Başka bir oyuncunun kaydını değiştiremezsin.');
 end if;
 if not a.taken_over then return jsonb_build_object('ok',false,'code','takeover','message','Önce marketi devral.'); end if;
 if p_request is not null and p_request = a.last_request then
   return jsonb_build_object('ok',true,'revision',a.revision);
 end if;
 if p_revision is distinct from a.revision then
   return jsonb_build_object('ok',false,'code','conflict','message','Marketin daha yeni bir kaydı var. Devam etmek için sayfayı yenile.');
 end if;
 if p_player is null or p_market is null or jsonb_typeof(p_player)<>'object' or jsonb_typeof(p_market)<>'object'
    or octet_length(p_player::text)>100000 or octet_length(p_market::text)>50000
    or (p_character is not null and (jsonb_typeof(p_character)<>'object' or octet_length(p_character::text)>4000)) then
   return jsonb_build_object('ok',false,'code','invalid','message','Kayıt bilgileri geçersiz.');
 end if;
 if jsonb_typeof(p_market->'netProfit') is distinct from 'number' or jsonb_typeof(p_market->'totalEarned') is distinct from 'number'
    or jsonb_typeof(p_market->'balance') is distinct from 'number'
    or jsonb_typeof(p_market->'stock') is distinct from 'object' or jsonb_typeof(p_market->'prices') is distinct from 'object' then
   return jsonb_build_object('ok',false,'code','invalid','message','Market kaydı geçersiz.');
 end if;
 profit:=(p_market->>'netProfit')::numeric; earned:=(p_market->>'totalEarned')::numeric;
 if abs(profit)>1000000000 or earned<0 or earned>1000000000 then
   return jsonb_build_object('ok',false,'code','invalid','message','Kazanç değeri geçersiz.');
 end if;
 -- Mevcut puan tetikleyicisi tek kayıtta en fazla 600 puan artışına izin verir.
 select points into pn from public.pehlivan_market_players where id=pid;
 update public.pehlivan_market_players set
   points=least(10000000,greatest(0,least(coalesce((p_player->>'points')::numeric,0)::integer,pn+600))),
   done=greatest(0,coalesce((p_player->>'done')::numeric,0)::integer),
   completed=coalesce(p_player->'completed','[]'::jsonb),
   task_counts=coalesce(p_player->'task_counts','{}'::jsonb) || jsonb_build_object(
      'marketSeason',3,'marketEarned',round(earned,2),'marketProfit',round(profit,2),
      'marketDay',coalesce((p_market->>'day')::numeric,1),'marketSold',coalesce((p_market->>'itemsSold')::numeric,0)),
   active=coalesce(p_player->'active','[]'::jsonb),
   progress=coalesce(p_player->'progress','{}'::jsonb),
   log=coalesce(p_player->'log','[]'::jsonb),
   day=p_player->>'day',
   day_done=coalesce((p_player->>'day_done')::numeric,0)::integer,
   pos_x=(p_player->>'pos_x')::real,pos_y=(p_player->>'pos_y')::real,pos_z=(p_player->>'pos_z')::real,rot_y=(p_player->>'rot_y')::real,
   color=left(p_player->>'color',30)
 where id=pid;
 update public.pehlivan_market_accounts set market=p_market,character=coalesce(p_character,character),revision=revision+1,last_request=left(p_request,64) where player_id=pid;
 return jsonb_build_object('ok',true,'revision',a.revision+1);
end $$;

create function public.pehlivan_market_logout(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
 if p_token is not null then delete from public.pehlivan_market_sessions where token_hash=public.pehlivan_market_hash(p_token); end if;
 return jsonb_build_object('ok',true);
end $$;

create function public.pehlivan_market_leaderboard() returns jsonb
language sql stable security definer set search_path = '' as $$
 select coalesce(jsonb_agg(x.r order by x.profit desc,x.earned desc,x.created_at,x.id),'[]'::jsonb)
 from (
   select p.id,p.created_at,
     coalesce((a.market->>'netProfit')::numeric,0) as profit,
     coalesce((a.market->>'totalEarned')::numeric,0) as earned,
     jsonb_build_object('id',p.id,'name',p.name,'points',p.points,'color',p.color,
       'profit',coalesce((a.market->>'netProfit')::numeric,0),
       'earned',coalesce((a.market->>'totalEarned')::numeric,0),
       'day',coalesce((a.market->>'day')::numeric,1),
       'sold',coalesce((a.market->>'itemsSold')::numeric,0)) as r
   from public.pehlivan_market_accounts a join public.pehlivan_market_players p on p.id=a.player_id
 ) x;
$$;

revoke all on function public.pehlivan_market_name_key(text), public.pehlivan_market_hash(text), public.pehlivan_market_rate(text,integer),
 public.pehlivan_market_payload(text), public.pehlivan_market_new_session(text) from public,anon,authenticated;
revoke all on function public.pehlivan_market_register(text,text,jsonb), public.pehlivan_market_login(text,text),
 public.pehlivan_market_resume(text), public.pehlivan_market_takeover(text,jsonb,jsonb),
 public.pehlivan_market_save(text,bigint,jsonb,jsonb,jsonb,integer,text), public.pehlivan_market_logout(text),
 public.pehlivan_market_leaderboard() from public,anon,authenticated;
grant execute on function public.pehlivan_market_register(text,text,jsonb), public.pehlivan_market_login(text,text),
 public.pehlivan_market_resume(text), public.pehlivan_market_takeover(text,jsonb,jsonb),
 public.pehlivan_market_save(text,bigint,jsonb,jsonb,jsonb,integer,text), public.pehlivan_market_logout(text),
 public.pehlivan_market_leaderboard() to anon,authenticated;
revoke all on public.pehlivan_market_players from public, anon, authenticated;
do $ declare pol record; begin
  for pol in select policyname from pg_policies where schemaname='public' and tablename='pehlivan_market_players' loop
    execute format('drop policy %I on public.pehlivan_market_players', pol.policyname);
  end loop;
end $;


notify pgrst, 'reload schema';
commit;
