import { SALES_CATEGORIES, SALES_METHODS, MAX_ACTIVE_METHODS, SYNERGIES, describeEffects, durationText, whenText, enabledMethods, conditionMet, purchaseError, remainingText, salesMethod, type Effects, type SalesContext, type SalesSave, type SalesTotal } from './sales';

export interface SalesUIState { cat:string; query:string; confirm:string; }
interface Props {
 getState:()=>{balance:number;level:number;sales:SalesSave;context:SalesContext;total:SalesTotal};
 ui:SalesUIState;
 buy:(id:string)=>void;
 change:(id:string)=>void;
}
const esc=(v:unknown)=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'} as Record<string,string>)[c]!);
const fold=(v:string)=>v.toLocaleLowerCase('tr-TR').replace(/ı/g,'i').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const money=(v:number)=>v.toLocaleString('tr-TR',{maximumFractionDigits:2})+' ₺';

function totalEffects(t:SalesTotal):string[] {
 const {checkout,...rest}=t;
 const e:Effects=rest;
 const out=describeEffects(e);
 for(const c of checkout)out.push(...describeEffects({checkout:c}));
 return out;
}

export function renderSalesUI(root:HTMLElement,p:Props) {
 const st=p.getState(),ui=p.ui;
 const active=enabledMethods(st.sales);
 const chips=Object.entries(st.sales.active).map(([id,v])=>{
   const m=salesMethod(id)!;
   const waiting=!v.paused&&m.when&&m.when!=='even'&&m.when!=='odd'&&!conditionMet(m.when,st.context);
   return '<span class="sales-chip'+(v.paused||waiting?' waiting':'')+'" title="'+esc(describeEffects(m.effect).join(' · '))+'">'+esc(m.icon+' '+m.name)+' <small data-sales-time="'+esc(id)+'">'+esc(remainingText(m,v))+'</small>'+(waiting?' <small>· koşul bekliyor</small>':'')+'</span>';
 }).join('');
 const paused=Object.values(st.sales.active).filter(v=>v.paused).length;
 const filters:[string,string][]=[['all','Tümü ('+SALES_METHODS.length+')'],['active','✅ Aktif ('+active.length+')'],['available','🔓 Açık olanlar']];
 if(paused)filters.push(['paused','⏸️ Duraklatılan ('+paused+')']);
 for(const [id,icon,name] of SALES_CATEGORIES)filters.push([id,icon+' '+name]);

 
 root.classList.add('sales-host');
 root.innerHTML='<div class="sales-wrap">'+
 '<div class="sales-active"><b>Aktif yöntemler: '+active.length+'/'+MAX_ACTIVE_METHODS+'</b>'+
 (chips?'<div class="sales-chips">'+chips+'</div>':'<small>Bir yöntem seçerek müşteri çekebilir, sepetleri büyütebilir veya masrafları azaltabilirsin.</small>')+
 (active.length?'<details><summary>Birleşik etkiler ve uyumlar</summary><p>'+esc(totalEffects(st.total).join(' · ')||'Şu anda koşulu sağlayan yöntem yok.')+'</p>'+(st.total.synergies.length?'<p><b>Uyum: '+esc(st.total.synergies.join(', '))+'</b></p>':'')+'</details>':'')+
 '</div>'+
 '<input id="salesSearch" type="search" autocomplete="off" placeholder="🔍 Yöntem veya ürün ara (ör. ekmek, müzik)" aria-label="Satış yöntemlerinde ara" value="'+esc(ui.query)+'">'+
 '<div class="sales-filters" aria-label="Kategoriler">'+filters.map(([id,name])=>'<button type="button" data-sales-cat="'+id+'" class="'+(ui.cat===id?'on':'')+'" aria-pressed="'+(ui.cat===id)+'">'+esc(name)+'</button>').join('')+'</div>'+
 '<details class="sales-help"><summary>Nasıl çalışır?</summary>'+
 '<p>En fazla '+MAX_ACTIVE_METHODS+' yöntemi birlikte kullanabilirsin. Yöntemlerle aynı anda en fazla 8 müşteri markette olur. Süreler yalnızca market açıkken azalır. Koşullar müşteri markete girdiğinde kontrol edilir ve müşteri çıkana kadar geçerli kalır.</p>'+
 '<p>Kesirli adetler ortalamadır; bazı müşteriler bir fazla alır. İndirimler ve hizmet giderleri kârı azaltabilir. Erken bitirilen süreli yöntemin ücreti iade edilmez. Kalıcı geliştirmeleri ücretsiz duraklatıp yeniden açabilirsin. Mağaza seviyesi yükseldikçe yeni yöntemler açılır.</p>'+
 '<p><b>Birlikte daha güçlü:</b></p><ul>'+SYNERGIES.map(s=>'<li>'+esc(s.name)+': '+esc(describeEffects(s.effect).join(' · '))+'</li>').join('')+'</ul></details>'+
 '<div class="sales-count" aria-live="polite"></div><div class="sales-grid"></div></div>';

 const grid=root.querySelector('.sales-grid') as HTMLElement;
 const count=root.querySelector('.sales-count') as HTMLElement;
 const list=()=>{
   const cur=p.getState();
   const words=fold(ui.query).trim().split(/\s+/).filter(Boolean);
   const items=SALES_METHODS.filter(m=>{
     if(ui.cat==='active'&&(!cur.sales.active[m.id]||cur.sales.active[m.id].paused))return false;
     if(ui.cat==='paused'&&!cur.sales.active[m.id]?.paused)return false;
     if(ui.cat==='available'&&m.level>cur.level)return false;
     if(!['all','active','available','paused'].includes(ui.cat)&&m.cat!==ui.cat)return false;
     const cat=SALES_CATEGORIES.find(c=>c[0]===m.cat)?.[2]??'';
     const hay=fold([m.name,cat,durationText(m),whenText(m),...describeEffects(m.effect)].join(' '));
     return words.every(w=>hay.includes(w));
   });
   count.textContent=items.length+' yöntem gösteriliyor';
   grid.innerHTML=items.length?items.map(m=>{
     const v=cur.sales.active[m.id];
     const locked=cur.level<m.level;
     const err=v?null:purchaseError(cur.sales,m.id,cur.level,cur.balance);
     const cat=SALES_CATEGORIES.find(c=>c[0]===m.cat);
     const synergies=SYNERGIES.filter(s=>s.a===m.cat||s.b===m.cat).map(s=>{
       const other=s.a===m.cat?s.b:s.a;
       return SALES_CATEGORIES.find(c=>c[0]===other)?.[2]??other;
     });
     let action='';
     if(v){
       if(m.duration===0)action='<button class="sim-sec" data-sales-change="'+esc(m.id)+'">'+(v.paused?'Yeniden Aç':'Duraklat')+'</button>';
       else action='<button class="sim-sec" data-sales-end="'+esc(m.id)+'">'+(ui.confirm===m.id?'Emin misin? İade yok':'Bitir')+'</button>';
     }else action='<button class="sim-primary" data-sales-buy="'+esc(m.id)+'"'+(err?' disabled':'')+'>'+(locked?'🔒 Seviye '+m.level+' gerekli':esc(money(m.cost))+' · Başlat')+'</button>';
     return '<article class="sales-card'+(v&&!v.paused?' on':'')+(locked?' locked':'')+'" data-sales-id="'+esc(m.id)+'">'+
       '<div class="sales-title"><span class="sales-icon">'+esc(m.icon)+'</span><div><b>'+esc(m.name)+'</b><small>'+esc(cat?.[2]??'')+' · '+(m.level===1?'Başlangıç':'Seviye '+m.level)+'</small></div></div>'+
       '<p class="sales-effect"><b>Ne yapar?</b> '+esc(describeEffects(m.effect).join(' · '))+'</p>'+
       '<div class="sales-meta"><span><b>'+esc(money(m.cost))+'</b></span><span>'+esc(durationText(m))+'</span><span>'+esc(whenText(m))+'</span></div>'+
       (synergies.length?'<small class="sales-syn">✨ Uyum: '+esc(synergies.join(', '))+' kategorisiyle birlikte</small>':'')+
       (v?'<small class="sales-status">'+(v.paused?'Duraklatıldı':'✓ Aktif')+' · <span data-sales-time="'+esc(m.id)+'">'+esc(remainingText(m,v))+'</span></small>':'')+
       (err&&!locked?'<small class="sales-error">'+esc(err)+'</small>':'')+action+'</article>';
   }).join(''):'<p class="sales-empty">Aramana uygun yöntem bulunamadı.</p>';
 };
 const input=root.querySelector('#salesSearch') as HTMLInputElement;
 input.addEventListener('input',()=>{
   ui.query=input.value;
   // Yazarak arama tüm kategorilerde yapılır.
   if(ui.query.trim()&&ui.cat!=='all'){
     ui.cat='all';
     root.querySelectorAll<HTMLElement>('[data-sales-cat]').forEach(x=>{const on=x.dataset.salesCat==='all';x.classList.toggle('on',on);x.setAttribute('aria-pressed',String(on));});
   }
   list();
 });
 input.addEventListener('keydown',e=>{if(e.key!=='Escape')e.stopPropagation();});
 root.querySelectorAll<HTMLElement>('[data-sales-cat]').forEach(b=>b.addEventListener('click',()=>{
   ui.cat=b.dataset.salesCat!;ui.confirm='';
   root.querySelectorAll<HTMLElement>('[data-sales-cat]').forEach(x=>{
     const on=x.dataset.salesCat===ui.cat;x.classList.toggle('on',on);x.setAttribute('aria-pressed',String(on));
   });
   list();
 }));
 grid.addEventListener('click',e=>{
   const b=(e.target as HTMLElement).closest<HTMLButtonElement>('button');
   if(!b||b.disabled)return;
   if(b.dataset.salesBuy)p.buy(b.dataset.salesBuy);
   else if(b.dataset.salesChange)p.change(b.dataset.salesChange);
   else if(b.dataset.salesEnd){
     const id=b.dataset.salesEnd;
     if(ui.confirm===id){ui.confirm='';p.change(id);}
     else {ui.confirm=id;list();}
   }
 });
 list();
}
