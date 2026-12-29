import { blankPlayer, keyOf, today } from './data';
import { type CharConfig } from './charConfig';

export const QA_MODE = (() => { try { return new URLSearchParams(location.search).get('qa') === '1'; } catch { return false; } })();
export const API_URL = 'https://qokjbyhtsyhbhtxlshaz.supabase.co';
export const API_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFva2pieWh0c3loYmh0eGxzaGF6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg0NTY4NTIsImV4cCI6MjExNDAzMjg1Mn0.07aBs_bjkJaISxSUoBxy7DhjPbMWd_4Lm1TJr_fbKe8';
export const SEASON = 3;

export interface BoardRow { id: string; name: string; points: number; color: string | null; profit: number; earned: number; day: number; sold: number }
export interface AccountResult {
  ok: boolean; code?: string; message?: string; token?: string; revision?: number;
  player?: Record<string, any>; market?: Record<string, unknown>; character?: CharConfig | null; takenOver?: boolean;
  network?: boolean;
}

const sessionStore = (): Storage => QA_MODE ? sessionStorage : localStorage;
const TOKEN_KEY = QA_MODE ? 'pm_qa_s3_session' : 'pm_s3_session';

export async function rpc<T = AccountResult>(name: string, args: Record<string, unknown> = {}, keepalive = false): Promise<T> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 15000);
  try {
    const body = JSON.stringify(args);
    const r = await fetch(API_URL + '/rest/v1/rpc/pehlivan_market_' + name, {
      method: 'POST',
      headers: { apikey: API_KEY, Authorization: 'Bearer ' + API_KEY, 'Content-Type': 'application/json' },
      body, signal: ctl.signal, keepalive: keepalive && body.length < 60000,
    });
    if (!r.ok) throw new Error('Sunucu yanıtı: ' + r.status);
    return await r.json() as T;
  } finally { clearTimeout(timer); }
}

interface QAData { accounts: Record<string, { pin: string; data: AccountResult }> }
function qaRead(): QAData {
  try { return JSON.parse(sessionStorage.getItem('pm_qa_s3_accounts') || '') as QAData; }
  catch { return { accounts: {} }; }
}
function qaWrite(d: QAData) { try { sessionStorage.setItem('pm_qa_s3_accounts', JSON.stringify(d)); } catch { /* ignore */ } }

export class Accounts {
  token: string | null = null;
  id: string | null = null;
  revision = 0;
  blocked = false;
    private pendingRetry: Record<string, unknown> | null = null;
  private queued: (() => Record<string, unknown>) | null = null;
  private running: Promise<boolean> | null = null;
  private lastSaved = '';
  snapshot: (() => { player: Record<string, unknown>; market: Record<string, unknown>; character: CharConfig }) | null = null;
  onProblem: (message: string, fatal: boolean) => void = () => {};

  constructor() {
    try { this.token = sessionStore().getItem(TOKEN_KEY); } catch { /* ignore */ }
  }

  private remember(t: string | null) {
    this.token = t;
    try { if (t) sessionStore().setItem(TOKEN_KEY, t); else sessionStore().removeItem(TOKEN_KEY); } catch { /* ignore */ }
  }

  private accept(r: AccountResult): AccountResult {
    if (r.ok) {
      if (r.token) this.remember(r.token);
      if (r.player) this.id = String(r.player.id);
      if (typeof r.revision === 'number') this.revision = r.revision;
    }
    return r;
  }

  private async call(name: string, args: Record<string, unknown>, keepalive = false): Promise<AccountResult> {
    try { return await rpc<AccountResult>(name, args, keepalive); }
    catch { return { ok: false, network: true, code: 'network', message: 'Bağlantı kurulamadı. İnternetini kontrol edip tekrar dene.' }; }
  }

  async register(username: string, pin: string, character: CharConfig): Promise<AccountResult> {
    if (QA_MODE) {
      const n = username.trim().replace(/\s+/g, ' '), id = keyOf(n), d = qaRead();
      if (n.length < 2 || n.length > 24 || !id || !/^[A-Za-z0-9ÇĞİIÖŞÜçğıöşüÂâ][A-Za-z0-9ÇĞİIÖŞÜçğıöşüÂâ _.-]*$/.test(n)) return { ok: false, message: 'Kullanıcı adı 2–24 karakter olmalı; harf veya rakam kullan.' };
      if (pin.length < 4 || pin.length > 32) return { ok: false, message: 'Şifren en az 4, en fazla 32 karakter olmalı. Örneğin 4 rakam yazabilirsin.' };
      const board = await this.board().catch(() => [] as BoardRow[]);
      if (d.accounts[id] || board.some(p => p.id === id)) return { ok: false, code: 'taken', message: 'Bu kullanıcı adı alınmış. Başka bir ad seç veya Giriş Yap.' };
      const p = blankPlayer(n); p.taskCounts = { marketSeason: SEASON, marketEarned: 0, marketProfit: 0, marketDay: 1, marketSold: 0, money: 0 };
      const data: AccountResult = { ok: true, player: { id, name: n, points: 0, task_counts: p.taskCounts, day: today() }, market: {}, character, takenOver: false, revision: 0 };
      d.accounts[id] = { pin, data }; qaWrite(d);
      return this.accept({ ...data, token: id });
    }
    return this.accept(await this.call('register', { p_username: username, p_pin: pin, p_character: character }));
  }

  async login(username: string, pin: string): Promise<AccountResult> {
    if (QA_MODE) {
      const id = keyOf(username.trim()), a = qaRead().accounts[id];
      if (!a || a.pin !== pin) return { ok: false, message: 'Kullanıcı adı veya şifre yanlış.' };
      return this.accept({ ...a.data, token: id });
    }
    return this.accept(await this.call('login', { p_username: username, p_pin: pin }));
  }

  async resume(): Promise<AccountResult> {
    if (!this.token) return { ok: false, code: 'session' };
    if (QA_MODE) {
      const a = qaRead().accounts[this.token];
      return a ? this.accept(a.data) : { ok: false, code: 'session' };
    }
    return this.accept(await this.call('resume', { p_token: this.token }));
  }

  async takeover(initial: Record<string, unknown>): Promise<AccountResult> {
    if (QA_MODE) {
      const d = qaRead(), a = this.token ? d.accounts[this.token] : undefined;
      if (!a) return { ok: false, message: 'Lütfen tekrar giriş yap.' };
      if (!a.data.takenOver) { a.data.takenOver = true; a.data.market = initial; a.data.revision = 1; }
      qaWrite(d); return this.accept(a.data);
    }
    return this.accept(await this.call('takeover', { p_token: this.token, p_market: initial }));
  }

  save(keepalive = false): Promise<boolean> {
    if (!this.token || !this.id || !this.snapshot || this.blocked) return Promise.resolve(false);
    const build = () => {
      const s = this.snapshot!();
      return { p_player: s.player, p_market: s.market, p_character: s.character };
    };
    this.queued = build;
    if (keepalive) {
      // Sayfa kapanırken: önceki istek yoksa hemen gönder.
      if (!this.running && !this.pendingRetry && !QA_MODE) {
        const data = build(); this.queued = null;
        this.running = this.send(data, true).then(ok => ok);
        const run = this.running;
        void run.finally(() => { if (this.running === run) this.running = null; });
        return run;
      }
    }
    if (this.running) return this.running;
    this.running = this.drain().finally(() => {
      this.running = null;
    });
    return this.running;
  }

  private async drain(): Promise<boolean> {
    let ok = true;
    while (this.queued || this.pendingRetry) {
      if (this.pendingRetry) {
        ok = await this.submit(this.pendingRetry);
        if (!ok) return false;
        continue;
      }
      const b = this.queued!; this.queued = null;
      let data: Record<string, unknown>;
      try { data = b(); } catch { return false; }
      ok = await this.send(data);
      if (!ok) return false;
    }
    return ok;
  }

  private async send(data: Record<string, unknown>, keepalive = false): Promise<boolean> {
    if (QA_MODE) {
      const d = qaRead(), a = this.token ? d.accounts[this.token] : undefined;
      if (!a) return false;
      a.data.player = { ...(data.p_player as Record<string, unknown>) };
      a.data.market = data.p_market as Record<string, unknown>;
      a.data.character = data.p_character as CharConfig;
      qaWrite(d);
      return true;
    }
    // Konum dışında değişiklik olmasa da konum kaydedilir; gereksiz tekrarları azaltmak için içerik karşılaştırılır.
    const serialized = JSON.stringify(data);
    if (serialized === this.lastSaved) return true;
    const request = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('');
    const args = { ...data, p_token: this.token, p_revision: this.revision, p_season: SEASON, p_request: request };
    return this.submit(args, keepalive);
  }

  private async submit(args: Record<string, unknown>, keepalive = false): Promise<boolean> {
    const r = await this.call('save', args, keepalive);
    if (r.ok) {
      if (typeof r.revision === 'number') this.revision = r.revision;
      this.pendingRetry = null;
      this.lastSaved = JSON.stringify({ p_player: args.p_player, p_market: args.p_market, p_character: args.p_character });
      return true;
    }
    if (r.network) {
      this.pendingRetry = args;
      this.queued = null;
      this.onProblem('Kayıt gönderilemedi — tekrar denenecek', false);
      return false;
    }
    this.pendingRetry = null; this.queued = null;
    if (r.code === 'session' || r.code === 'conflict' || r.code === 'season') this.blocked = true;
    this.onProblem(r.message || 'Kaydedilemedi.', this.blocked);
    return false;
  }

  async flush(): Promise<boolean> {
    let ok = await this.save();
    if (ok && this.queued) ok = await this.save();
    while (this.running) await this.running;
    if (ok && this.snapshot && !this.blocked) {
      const s = this.snapshot();
      const serialized = JSON.stringify({ p_player: s.player, p_market: s.market, p_character: s.character });
      if (!QA_MODE && serialized !== this.lastSaved) ok = await this.save();
    }
    return ok;
  }

  async logout(force = false): Promise<void> {
    const t = this.token;
    this.remember(null);
    this.id = null; this.snapshot = null; this.queued = null; this.pendingRetry = null;
    if (!QA_MODE && t) {
      await Promise.race([this.call('logout', { p_token: t }, true), new Promise(r => setTimeout(r, force ? 1500 : 5000))]);
    }
  }

  forget() { this.remember(null); }

  async board(): Promise<BoardRow[]> {
    const rows = await rpc<BoardRow[]>('leaderboard');
    if (!QA_MODE) return rows;
    const d = qaRead();
    const local: BoardRow[] = Object.values(d.accounts).map(({ data }) => ({
      id: String(data.player!.id), name: String(data.player!.name), points: Number(data.player!.points ?? 0), color: null,
      profit: Number(data.market?.netProfit ?? 0), earned: Number(data.market?.totalEarned ?? 0),
      day: Number(data.market?.day ?? 1), sold: Number(data.market?.itemsSold ?? 0),
    }));
    return [...rows, ...local].sort((a, b) => b.profit - a.profit || b.earned - a.earned);
  }
}

export const accounts = new Accounts();
