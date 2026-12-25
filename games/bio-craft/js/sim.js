// 규칙 엔진. 화면과 상관없이 돌아가고, 같은 명령을 넣으면 어느 기기에서나 똑같이 계산됨 (삼각함수·Math.random 안 씀 → 온라인 대전이 어긋나지 않음)
import { T, U, B, R, A, MULT, SIEGE, LURK, UPW, UPA, UPREQ, upCost, ADDON, UPGRADED, RACES, MORPH_U, cargo } from './data.js';
import { buildMap } from './map.js';

U.pmine = { id: 'pmine', race: 'I', name: '보체 지뢰', hp: 20, sh: 0, ar: 0, size: 'S', sup: 0, m: 0, g: 0, t: 0, spd: 16, r: 5, sight: 3, key: '', f: { mine: 1, mech: 1 }, req: [], en: 0, d: '가까이 온 지상의 적에게 튀어 올라 125 피해로 터져요.', w: {}, ab: [] };
const C = 16, sq = Math.sqrt, BIG = 1e9;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---------------------------------------------------------------- 길 찾기: 목적지에서 거꾸로 퍼지는 거리판. 같은 곳으로 가는 유닛끼리 함께 씀
class Field {
  constructor(n) { this.d = new Int32Array(n); this.key = ''; this.use = 0; }
  init(P, seeds, cls) { this.d.fill(BIG); this.P = P; this.cls = cls; this.bk = Array.from({ length: 8 }, () => []); this.cur = 0; this.left = 0; this.end = false; for (const s of seeds) { this.d[s] = 0; this.bk[0].push(s); this.left++; } }
  // cell 까지 거리가 정해질 때까지만 퍼뜨림
  reach(cell) {
    const { P, d, bk } = this, W = P.CW, N = W * P.CH; if (d[cell] < BIG && d[cell] <= this.cur) return true;
    let slack = -1;
    while (this.left > 0) {
      const q = bk[this.cur & 7]; if (!q.length) { this.cur++; if (slack >= 0 && --slack < 0) break; continue; }
      const c = q.pop(); this.left--; if (d[c] !== this.cur) continue;
      if (c === cell && slack < 0) slack = 14;
      const x = c % W, D = this.cur;
      const n = c - W, s = c + W, e = c + 1, w = c - 1, on = n >= 0 && P.free(n, this.cls), os = s < N && P.free(s, this.cls), oe = x < W - 1 && P.free(e, this.cls), ow = x > 0 && P.free(w, this.cls);
      if (on) this.put(n, D + 5); if (os) this.put(s, D + 5); if (oe) this.put(e, D + 5); if (ow) this.put(w, D + 5);
      if (on && oe && P.free(n + 1, this.cls)) this.put(n + 1, D + 7); if (on && ow && P.free(n - 1, this.cls)) this.put(n - 1, D + 7);
      if (os && oe && P.free(s + 1, this.cls)) this.put(s + 1, D + 7); if (os && ow && P.free(s - 1, this.cls)) this.put(s - 1, D + 7);
    }
    return d[cell] < BIG;
  }
  put(c, v) { if (v < this.d[c]) { this.d[c] = v; this.bk[v & 7].push(c); this.left++; } }
}

export class Sim {
  constructor(cfg) {
    this.cfg = cfg; this.map = buildMap(cfg.map); const M = this.map; this.W = M.W * T; this.H = M.H * T; this.CW = M.W * 2; this.CH = M.H * 2;
    this.rnd = rng(cfg.seed | 0 || 1); this.f = 0; this.nid = 1; this.es = []; this.by = new Map(); this.shots = []; this.zones = []; this.late = []; this.ev = []; this.over = null;
    const N = this.CW * this.CH; this.wall = new Uint8Array(N); this.occ = new Int32Array(N); this.ver = 1; this.fields = [];
    for (let y = 0; y < this.CH; y++) for (let x = 0; x < this.CW; x++) if (!M.walk[(y >> 1) * M.W + (x >> 1)]) this.wall[y * this.CW + x] = 1;
    this.HW = Math.ceil(this.W / 64); this.HH = Math.ceil(this.H / 64); this.hash = Array.from({ length: this.HW * this.HH }, () => []);
    this.res = M.res.map((r, i) => ({ ...r, i, px: (r.x + r.w / 2) * T, py: (r.y + r.h / 2) * T, max: r.amt, busy: 0, gb: 0 }));
    for (const r of this.res) this.setOcc(r.x, r.y, r.w, r.h, -1 - r.i);
    this.creep = new Uint8Array(M.W * M.H); this.cover = new Uint8Array(M.W * M.H); this.creepV = 0;
    const teams = [...new Set(cfg.players.map(p => p.team))]; this.teams = teams;
    this.pl = cfg.players.map((p, i) => ({ i, race: p.race, kind: p.kind, diff: p.diff | 0, name: p.name, color: p.color, tm: teams.indexOf(p.team), m: 50, g: 0, sup: 0, max: 0, up: {}, busy: {}, have: {}, dead: false, st: { made: 0, lost: 0, kill: 0, raze: 0, built: 0, m: 0, g: 0, ks: 0 }, start: M.starts[p.start ?? i], nukes: 0, boost: p.kind === 'ai' && p.diff >= 3 ? 1.25 : 1 }));
    this.vis = teams.map(() => new Uint8Array(M.W * M.H));
    for (const p of this.pl) this.setup(p);
    this.census(); this.fog(); this.creepTick(true);
  }
  setup(p) {
    const r = RACES[p.race], s = p.start, m = this.addB(p, r.main, s.x, s.y, true), wx = m.x, wy = m.y;
    const near = this.res.filter(q => q.k === 'm').sort((a, b) => this.d2(a.px, a.py, wx, wy) - this.d2(b.px, b.py, wx, wy));
    for (let i = 0; i < 4; i++) { const u = this.addU(p, r.worker, wx - 45 + i * 30, wy + 62); u.ord = { t: 'gather', r: near[i].i }; }
    if (p.race === 'P') { for (let i = 0; i < 3; i++) this.larva(m); this.addU(p, 'mega', wx + 90, wy - 50); }
  }
  d2(a, b, c, d) { return (a - c) * (a - c) + (b - d) * (b - d); }
  setOcc(x, y, w, h, v) { for (let j = y * 2; j < (y + h) * 2; j++) for (let i = x * 2; i < (x + w) * 2; i++) if (i >= 0 && j >= 0 && i < this.CW && j < this.CH) this.occ[j * this.CW + i] = v; this.ver++; }
  free(c, cls) { if (this.wall[c] || this.occ[c]) return false; if (cls) { const x = c % this.CW; if (x < 1 || x >= this.CW - 1) return false; const a = c - this.CW, b = c + this.CW; if (this.wall[c - 1] || this.wall[c + 1] || this.occ[c - 1] || this.occ[c + 1] || a < 0 || b >= this.wall.length || this.wall[a] || this.wall[b] || this.occ[a] || this.occ[b]) return false; } return true; }
  cell(x, y) { return clamp(y / C | 0, 0, this.CH - 1) * this.CW + clamp(x / C | 0, 0, this.CW - 1); }
  tile(x, y) { return clamp(y / T | 0, 0, this.map.H - 1) * this.map.W + clamp(x / T | 0, 0, this.map.W - 1); }
  lvl(e) { return this.map.lvl[this.tile(e.x, e.y)]; }

  // ---------------------------------------------------------------- 개체
  base(p, k, d, x, y) { return { id: this.nid++, own: p.i, tm: p.tm, k, d, x, y, px: x, py: y, hp: d.hp, sh: d.sh, en: 0, fx: 0, fy: 1, cd: 0, ord: { t: 'idle' }, q: [], tgt: 0, vx: 0, vy: 0, det: 0, seen: 0, born: this.f, kills: 0, hid: 0, stl: 0, s: {}, act: 0, stk: 0 }; }
  add(e) { this.es.push(e); this.by.set(e.id, e); return e; }
  addU(p, k, x, y) { const d = U[k], e = this.base(p, k, d, clamp(x, 8, this.W - 8), clamp(y, 8, this.H - 8)); if (d.en) e.en = 50; if (d.f.larva || d.f.mine) e.r = 0; if (k === 'dend') e.mines = p.up.mines ? 3 : 0; if (d.f.timed) e.life = 1800; if (k === 'lotus') e.bees = []; if (k === 'pump') e.seeds = 0; if (d.f.carry) e.load = []; e.air = !!d.f.air; return this.add(e); }
  addB(p, k, tx, ty, done) { const d = B[k], e = this.base(p, k, d, (tx + d.w / 2) * T, (ty + d.h / 2) * T); e.b = 1; e.tx = tx; e.ty = ty; e.done = !!done; e.bt = done ? d.t : 0; if (!done) { e.hp = d.hp * .1; e.sh = d.sh * .1; } e.pq = []; e.pow = true; if (d.f.bunk) e.load = []; if (k === 'scan' || k === 'sap') e.en = 50; this.setOcc(tx, ty, d.w, d.h, e.id); if (d.f.gas) { const r = this.res.find(r => r.k === 'g' && r.x === tx && r.y === ty); if (r) { r.gb = e.id; e.ri = r.i; } } this.creepV = -1; return this.add(e); }
  larva(h) { const L = this.addU(this.pl[h.own], 'larva', h.x + (this.rnd() - .5) * 100, h.y + 62 + this.rnd() * 14); L.home = h.id; return L; }
  become(e, k) { const d = U[k], fr = e.hp / e.d.hp; e.k = k; e.d = d; e.hp = Math.max(1, d.hp * fr); e.sh = d.sh; e.air = !!d.f.air; e.ord = { t: 'idle' }; e.q = []; e.cd = 0; if (d.en && !e.en) e.en = 50; if (d.f.carry) e.load = e.load || []; return e; }
  kill(e, by) {
    if (e.gone) return; e.gone = 1; e.hp = 0; const p = this.pl[e.own];
    if (by && this.pl[by.own] && by.tm !== e.tm) { by.kills = (by.kills || 0) + 1; const q = this.pl[by.own]; if (e.b) q.st.raze++; else q.st.kill++; q.st.ks += (e.d.m + e.d.g * 2) * (e.b ? .8 : 1); }
    if (!e.d.f.larva && !e.d.f.drone && !e.d.f.mine) p.st.lost++;
    this.ev.push({ t: 'die', k: e.k, x: e.x, y: e.y, own: e.own, b: e.b, air: e.air, fx: e.fx, fy: e.fy, hal: e.hal });
    this.unplace(e);
    if (e.b) for (const q of e.pq) { this.refund(p, q, q.r ? .75 : 1); }
    if (e.load) for (const id of e.load) { const u = this.by.get(id); if (!u) continue; u.hid = 0; if (e.b) { const s = this.spot(e.x, e.y + e.d.h * 16 + 8); u.x = u.px = s[0]; u.y = u.py = s[1]; u.ord = { t: 'idle' }; } else this.kill(u, by); }
    if (e.bees) for (const id of e.bees) { const u = this.by.get(id); if (u) this.kill(u, by); }
  }
  unplace(e) { if (!e.b) return; if (!e.lift) this.setOcc(e.tx, e.ty, e.d.w, e.d.h, 0); if (e.d.f.gas) { const r = this.res[e.ri]; if (r) { r.gb = 0; this.setOcc(r.x, r.y, r.w, r.h, -1 - r.i); } } if (e.add) { const a = this.by.get(e.add); if (a) a.par = 0; } if (e.par) { const a = this.by.get(e.par); if (a) a.add = 0; } this.creepV = -1; }
  refund(p, q, k) { const [m, g] = q.r ? upCost(q.r, q.lv) : [U[q.k].m, U[q.k].g]; p.m += Math.floor(m * k); p.g += Math.floor(g * k); if (q.r) p.busy[q.r] = 0; }

  // 인구 · 가진 건물 세기
  census() {
    for (const p of this.pl) { p.sup = 0; p.max = 0; p.have = {}; p.nb = 0; p.nw = 0; p.nukes = 0; }
    for (const e of this.es) { if (e.gone) continue; const p = this.pl[e.own];
      if (e.b) { p.nb++; if (e.done) { p.max += e.d.give; p.have[e.k] = (p.have[e.k] || 0) + 1; for (const u of UPGRADED[e.k] || []) p.have[u] = (p.have[u] || 0) + 1; if (e.nuke) p.nukes++; } else if (e.mor) { p.have[e.mor] = (p.have[e.mor] || 0) + 1; p.max += e.mor === 'colony' || e.mor === 'lair' ? 2 : 0; } if (e.pq.length && e.pq[0].on && !e.pq[0].r) p.sup += U[e.pq[0].k].sup; }
      else { if (e.hal) continue; if (e.k === 'egg') p.sup += U[e.mk].sup * (U[e.mk].f.pair ? 2 : 1); else p.sup += e.d.sup; if (e.d.f.over) p.max += 16; if (e.d.f.worker) p.nw++; } }
    for (const p of this.pl) p.max = Math.min(400, p.max);
  }
  hasReq(p, list) { return (Array.isArray(list) ? list : [list]).every(r => p.have[r]); }
  upLv(p, r) { return p.up[r] | 0; }
  canRes(p, r) { const d = R[r], lv = this.upLv(p, r); if (lv >= d.lv || p.busy[r]) return false; if (!this.hasReq(p, d.req)) return false; if (lv > 0 && UPREQ[r]) { const q = UPREQ[r]; if (Array.isArray(q)) { if (!p.have[q[Math.min(lv - 1, 1)]]) return false; } else if (!p.have[q]) return false; } return true; }

  // ---------------------------------------------------------------- 능력치
  spd(u) { let v = u.d.spd; const p = this.pl[u.own].up, k = u.k; if (k === 'dend' && p.vspd || k === 'cocc' && p.lspd || k === 'vibr' && p.hspd || k === 'tape' && p.uspd || k === 'thorn' && p.zspd || k === 'samar' && p.sspd || k === 'dandl' && p.obspd || k === 'leaf' && p.scspd) v *= 1.5; if (k === 'mega' && p.ospd) v *= 4; if (u.s.stim > this.f) v *= 1.5; if (u.s.ensn > this.f) v *= .5; return v; }
  sight(u) { if (u.s.blind) return 1; const p = this.pl[u.own].up; if (u.b && !u.done) return 4; return u.d.sight + (u.k === 'nkc' && p.grng ? 2 : 0) + (u.k === 'dandl' && p.obsee ? 2 : 0); }
  wpn(u, air) { if (u.b) return u.d.wp[air ? 'a' : 'g'] || null; if (u.sg) return air ? null : SIEGE; if (u.k === 'nema') return u.bur && !air ? LURK : null; return u.d.w[air ? 'a' : 'g'] || null; }
  range(u, w, air) { const p = this.pl[u.own].up, k = u.k; return w[4] + (k === 'neut' && p.irange || k === 'vibr' && p.hrng ? 32 : 0) + (k === 'cact' && p.drng ? 64 : 0) + (k === 'bcell' && air && p.grange ? 96 : 0); }
  cool(u, w) { let c = w[3]; if (u.s.stim > this.f) c *= .5; if (u.k === 'cocc' && this.pl[u.own].up.lcrk) c *= .75; if (u.s.ensn > this.f) c *= 1.25; if (u.s.acid > this.f) c += u.s.acn * 3; return Math.max(2, Math.round(c)); }
  armor(u) { const p = this.pl[u.own].up; if (u.b) return u.d.ar; return u.d.ar + (p[UPA[u.k]] | 0) + (u.k === 'tape' && p.uarm ? 2 : 0); }
  power(u, w) { return w[0] + w[8] * (this.pl[u.own].up[UPW[u.k]] | 0) + (u.k === 'pump' && this.pl[u.own].up.scdmg && !w.x ? 25 : 0); }

  // ---------------------------------------------------------------- 보이기 · 은신
  hidden(e) { return e.bur || e.clk || e.d.f.cloaked || e.arb > this.f || e.d.f.mine && !e.pop; }
  canSee(tm, e) { if (e.tm === tm) return true; if (e.hid) return false; if (this.vis[tm][this.tile(e.x, e.y)] < 2 && !(e.para >> tm & 1)) { if (!e.b) return false; let ok = 0; for (let y = e.ty; y < e.ty + e.d.h && !ok; y++) for (let x = e.tx; x < e.tx + e.d.w; x++) if (this.vis[tm][y * this.map.W + x] === 2) { ok = 1; break; } if (!ok || e.lift) return false; } return !this.hidden(e) || (e.det >> tm & 1) === 1 || e.s.ensn > this.f; }
  fog() {
    const { W, H, lvl } = this.map; for (const v of this.vis) for (let i = 0; i < v.length; i++) if (v[i] === 2) v[i] = 1;
    const stamp = (v, x, y, r, l) => { const cx = x / T | 0, cy = y / T | 0, r2 = r * r + r * .8; for (let j = -r; j <= r; j++) { const b = cy + j; if (b < 0 || b >= H) continue; for (let i = -r; i <= r; i++) { const a = cx + i; if (a < 0 || a >= W || i * i + j * j > r2) continue; const t = b * W + a; if (lvl[t] <= l) v[t] = 2; } } };
    for (const e of this.es) { if (e.gone || e.hid) continue; const l = e.air || e.lift || e.b ? 2 : this.map.ramp[this.tile(e.x, e.y)] ? 1 : this.lvl(e); stamp(this.vis[e.tm], e.x, e.y, this.sight(e), l); if (e.para) for (let t = 0; t < this.vis.length; t++) if (e.para >> t & 1) stamp(this.vis[t], e.x, e.y, this.sight(e), l); }
    for (const z of this.zones) if (z.k === 'scan') stamp(this.vis[this.pl[z.own].tm], z.x, z.y, 10, 2);
    // 탐지
    const D = this.es.filter(e => !e.gone && !e.hid && (e.d.f.det) && (!e.b || e.done && e.pow) && !e.s.blind);
    for (const e of this.es) { if (e.gone || !this.hidden(e)) { e.det = 0; continue; } let m = 0; for (const q of D) if (q.tm !== e.tm && !(m >> q.tm & 1)) { const r = (q.b ? 7 : this.sight(q)) * T; if (this.d2(q.x, q.y, e.x, e.y) < r * r) m |= 1 << q.tm; } for (const z of this.zones) if (z.k === 'scan' && this.d2(z.x, z.y, e.x, e.y) < 320 * 320) m |= 1 << this.pl[z.own].tm; e.det = m; }
    for (const e of this.es) if (e.b && !e.gone) for (let t = 0; t < this.vis.length; t++) if (!(e.seen >> t & 1) && this.canSee(t, e)) e.seen |= 1 << t;
  }

  // ---------------------------------------------------------------- 가까운 것 찾기
  rehash() { for (const h of this.hash) h.length = 0; for (const e of this.es) if (!e.gone && !e.hid) this.hash[clamp(e.y / 64 | 0, 0, this.HH - 1) * this.HW + clamp(e.x / 64 | 0, 0, this.HW - 1)].push(e); }
  near(x, y, r, fn) { const x0 = Math.max(0, (x - r) / 64 | 0), x1 = Math.min(this.HW - 1, (x + r) / 64 | 0), y0 = Math.max(0, (y - r) / 64 | 0), y1 = Math.min(this.HH - 1, (y + r) / 64 | 0); for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) for (const e of this.hash[j * this.HW + i]) if (!e.gone && !e.hid) fn(e); }
  // 가장자리끼리 거리
  gap(u, t) { if (t.b && !t.lift) { const hx = t.d.w * 16, hy = t.d.h * 16, dx = Math.max(0, Math.abs(u.x - t.x) - hx), dy = Math.max(0, Math.abs(u.y - t.y) - hy); return sq(dx * dx + dy * dy) - (u.b ? 32 : u.d.r); } const dx = u.x - t.x, dy = u.y - t.y; return sq(dx * dx + dy * dy) - (u.b ? 32 : u.d.r) - (t.b ? 40 : t.d.r); }
  isAir(e) { return e.air || !!e.lift; }
  acquire(u, ext) {
    const g = this.wpn(u, false), a = this.wpn(u, true); if (!g && !a && !u.load) return 0;
    let R = Math.max(g ? this.range(u, g, false) : 0, a ? this.range(u, a, true) : 0); if (u.b && u.d.f.bunk) R = 192; const reach = R + (u.b ? 32 : u.d.r) + ext; let best = 0, bs = -BIG;
    this.near(u.x, u.y, reach + 64, e => {
      if (e.tm === u.tm || e.s.stas > this.f) return; const air = this.isAir(e); if (!(air ? a : g)) return; const dist = this.gap(u, e); if (dist > R + ext) return; const w = air ? a : g; if (w[5] && dist < w[5]) return;
      if (!this.canSee(u.tm, e)) return; if (e.d.f.mine && !(e.det >> u.tm & 1)) return;
      let pr = e.b ? e.d.f.tur || e.d.f.bunk && e.load.length ? 3 : 1 : e.k === 'larva' || e.k === 'egg' ? .4 : e.d.f.worker ? 2.4 : (e.d.w.g || e.d.w.a || e.d.ab.length) ? 3 : 1.6;
      if (u.k === 'viri' && e.b) return; const s = pr * 200 - Math.max(0, dist) - (e.k === 'bee' ? 150 : 0); if (s > bs) { bs = s; best = e.id; }
    }); return best;
  }
  canHit(u, t) { if (!t || t.gone || t.hid || t.s.stas > this.f) return false; if (u.d.f.bunk || u.k === 'lotus') return true; return !!this.wpn(u, this.isAir(t)); }

  // ---------------------------------------------------------------- 움직이기
  cls(u) { return u.d.r >= 13 ? 1 : 0; }
  los(u, x, y) { const c = this.cls(u), dx = x - u.x, dy = y - u.y, n = Math.max(1, Math.ceil(sq(dx * dx + dy * dy) / 8)); for (let i = 1; i <= n; i++) if (!this.free(this.cell(u.x + dx * i / n, u.y + dy * i / n), c)) return i > n - 3 && !c ? true : false; return true; }
  field(x, y, t, cls) {
    const key = (t ? 'e' + t.id + ',' + (t.tx ?? t.x) + ',' + (t.ty ?? t.y) : this.cell(x, y)) + '|' + cls + '|' + this.ver; let f = this.fields.find(f => f.key === key); if (f) { f.use = this.f; return f; }
    if (this.fields.length < 28) { f = new Field(this.CW * this.CH); this.fields.push(f); } else f = this.fields.reduce((a, b) => a.use <= b.use ? a : b);
    f.key = key; f.use = this.f; const S = [];
    if (t) { const x0 = t.tx * 2 - 1, y0 = t.ty * 2 - 1, x1 = (t.tx + t.w) * 2, y1 = (t.ty + t.h) * 2; for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) if ((j === y0 || j === y1 || i === x0 || i === x1) && i >= 0 && j >= 0 && i < this.CW && j < this.CH) { const c = j * this.CW + i; if (this.free(c, cls)) S.push(c); } }
    if (!S.length) { const cx = clamp(x / C | 0, 0, this.CW - 1), cy = clamp(y / C | 0, 0, this.CH - 1); for (let r = 0; r < 40 && !S.length; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if ((Math.abs(i) === r || Math.abs(j) === r) && cx + i >= 0 && cy + j >= 0 && cx + i < this.CW && cy + j < this.CH) { const c = (cy + j) * this.CW + cx + i; if (this.free(c, cls)) S.push(c); } }
    f.init(this, S, cls); return f;
  }
  // (x,y) 쪽으로 한 걸음. rect = 건물·자원이면 그 둘레로. 도착하면 true
  go(u, x, y, stop = 2, rect = null) {
    const dx = x - u.x, dy = y - u.y, D = sq(dx * dx + dy * dy); if (D <= stop) { u.vx = u.vy = 0; return true; }
    if (u.stl > 0) return false; const v = this.spd(u); if (!v) return false; let tx = x, ty = y;
    if (!u.air && !u.lift && !u.d.f.larva) {
      if (!u.wt || this.f >= u.wt || u.wgx !== x || u.wgy !== y) {
        u.wt = this.f + 5 + (u.id & 3); u.wgx = x; u.wgy = y; u.wx = x; u.wy = y;
        if (!this.los(u, x, y)) {
          const cl = this.cls(u); let c = this.cell(u.x, u.y), f = this.field(x, y, rect, cl);
          if (!f.reach(c) && cl) f = this.field(x, y, rect, 0), f.reach(c);
          if (f.d[c] < BIG) { let k = c, lx = x, ly = y; for (let s = 0; s < 7; s++) { let b = k, bd = f.d[k]; const X = k % this.CW; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { if (!i && !j || X + i < 0 || X + i >= this.CW) continue; const q = k + j * this.CW + i; if (q < 0 || q >= f.d.length || f.d[q] >= bd) continue; if (i && j && (!this.free(k + i, 0) || !this.free(k + j * this.CW, 0))) continue; b = q; bd = f.d[q]; } if (b === k) break; const nx = (b % this.CW) * C + 8, ny = (b / this.CW | 0) * C + 8; if (s > 0 && !this.los(u, nx, ny)) break; k = b; lx = nx; ly = ny; } if (k !== c) { u.wx = lx; u.wy = ly; } }
        }
      }
      tx = u.wx; ty = u.wy; if (this.d2(tx, ty, u.x, u.y) < 9 && (tx !== x || ty !== y)) u.wt = 0;
    }
    const ex = tx - u.x, ey = ty - u.y, E = sq(ex * ex + ey * ey) || 1, s = Math.min(v, D);
    let ax = ex / E * s, ay = ey / E * s; if (u.air) { const k = u.k === 'phage' || u.k === 'bee' ? .35 : .18; ax = u.vx + (ax - u.vx) * k; ay = u.vy + (ay - u.vy) * k; }
    u.vx = ax; u.vy = ay; u.fx = ex / E; u.fy = ey / E; u.mov = this.f; return false;
  }
  move(u) {
    if (!u.vx && !u.vy) return; const nx = clamp(u.x + u.vx, 6, this.W - 6), ny = clamp(u.y + u.vy, 6, this.H - 6);
    if (u.air || u.lift || u.d.f.larva) { u.x = nx; u.y = ny; } else { const here = !this.free(this.cell(u.x, u.y), 0); if (here || this.free(this.cell(nx, ny), 0)) { u.x = nx; u.y = ny; } else if (this.free(this.cell(nx, u.y), 0)) { u.x = nx; u.wt = 0; } else if (this.free(this.cell(u.x, ny), 0)) { u.y = ny; u.wt = 0; } else u.wt = 0; }
    if (u.air) { if (u.mov !== this.f) { u.vx *= .8; u.vy *= .8; if (u.vx * u.vx + u.vy * u.vy < .02) u.vx = u.vy = 0; } } else u.vx = u.vy = 0;
  }
  ghost(u) { const o = u.ord.t; return u.bur || u.b || u.d.f.larva || u.d.f.mine || u.d.f.egg || u.d.f.drone || u.d.f.worker && (o === 'gather' || o === 'return'); }
  separate() {
    for (const u of this.es) {
      if (u.gone || u.hid || this.ghost(u)) continue; const still = u.mov !== this.f, air = u.air; if (air && !still) continue;
      let px = 0, py = 0; const x = u.x, y = u.y, r = u.d.r;
      this.near(x, y, r + 20, e => { if (e === u || e.air !== air || this.ghost(e) || e.hid) return; let dx = x - e.x, dy = y - e.y, m = (r + e.d.r) * (air ? .7 : 1), d2 = dx * dx + dy * dy; if (d2 >= m * m) return; if (d2 < .01) { dx = (u.id & 1) ? .5 : -.5; dy = (u.id & 2) ? .5 : -.5; d2 = .5; } const d = sq(d2), o = m - d, es = e.mov !== this.f; let k = .5; if (still && !es) k = u.ord.t === 'hold' || u.sg || u.cd > 0 && u.tgt || e.tm !== u.tm ? .05 : .45; else if (!still && es) k = e.tm !== u.tm || e.ord.t === 'hold' || e.sg || e.cd > 0 && e.tgt ? .95 : .55; px += dx / d * o * k; py += dy / d * o * k; });
      if (!px && !py) continue; if (u.sg) continue; const l = sq(px * px + py * py), mx = 5; if (l > mx) { px *= mx / l; py *= mx / l; }
      const nx = clamp(x + px, 6, this.W - 6), ny = clamp(y + py, 6, this.H - 6); if (air || this.free(this.cell(nx, ny), 0)) { u.x = nx; u.y = ny; } else if (this.free(this.cell(nx, y), 0)) u.x = nx; else if (this.free(this.cell(x, ny), 0)) u.y = ny;
    }
  }
  spot(x, y, air) { if (air) return [x, y]; const cx = clamp(x / C | 0, 0, this.CW - 1), cy = clamp(y / C | 0, 0, this.CH - 1); for (let r = 0; r < 30; r++) { let b = null, bd = BIG; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (Math.abs(i) === r || Math.abs(j) === r) { const a = cx + i, c = cy + j; if (a < 0 || c < 0 || a >= this.CW || c >= this.CH) continue; if (this.free(c * this.CW + a, 0) && i * i + j * j < bd) { bd = i * i + j * j; b = [a * C + 8, c * C + 8]; } } if (b) return b; } return [x, y]; }

  // ---------------------------------------------------------------- 피해
  inSwarm(e) { for (const z of this.zones) if (z.k === 'swarm' && !e.air && Math.abs(e.x - z.x) < 96 && Math.abs(e.y - z.y) < 96) return true; return false; }
  hurt(t, amt, ty, src, o = {}) {
    if (!t || t.gone || t.hid && !o.in || t.s.stas > this.f) return; if (t.hal) amt *= 2; const p = this.pl[t.own]; let a = amt;
    if (t.s.mtx > 0 && t.s.mtxT > this.f) { const q = Math.min(t.s.mtx, a); t.s.mtx -= q; a -= q; if (a <= 0) return; }
    if (t.sh >= 1 && !o.raw) { const x = ty === 'm' ? a : Math.max(.5, a - (p.up.gs | 0)); if (t.sh >= x) { t.sh -= x; a = 0; } else { a -= t.sh; t.sh = 0; } this.ev.push({ t: 'shd', id: t.id }); }
    if (a > 0) { if (ty !== 'm') a = Math.max(.5, (a - this.armor(t) - (t.s.acid > this.f ? -t.s.acn : 0)) * MULT[ty][t.d.size]); t.hp -= a; }
    t.hit = this.f; if (src) { t.hby = src.id; if (t.ord.t === 'idle' && !t.b && !t.tgt && src.tm !== t.tm && !t.d.f.worker) { if (this.canHit(t, src) && this.canSee(t.tm, src)) t.tgt = src.id; } p.alarm = this.f; p.ax = t.x; p.ay = t.y; p.ab = t.b || t.d.f.worker; }
    if (t.hp < .5) this.kill(t, src);
  }
  splash(x, y, rad, amt, ty, src, own, o = {}) { const tm = this.pl[own].tm; this.near(x, y, rad[2] + 64, e => { if (e.tm === tm && !o.ff || o.air != null && this.isAir(e) !== !!o.air || e.bur && !o.bur) return; const dx = e.b && !e.lift ? Math.max(0, Math.abs(x - e.x) - e.d.w * 16) : Math.max(0, Math.abs(x - e.x) - e.d.r * .7), dy = e.b && !e.lift ? Math.max(0, Math.abs(y - e.y) - e.d.h * 16) : Math.max(0, Math.abs(y - e.y) - e.d.r * .7), d = sq(dx * dx + dy * dy); const k = d <= rad[0] ? 1 : d <= rad[1] ? .5 : d <= rad[2] ? .25 : 0; if (k) this.hurt(e, amt * k, ty, src); }); }
  fire(u, t, w, from) {
    const air = this.isAir(t), dm = this.power(u, w); u.cd = this.cool(u, w); u.act = this.f; const dx = t.x - u.x, dy = t.y - u.y, d = sq(dx * dx + dy * dy) || 1; u.fx = dx / d; u.fy = dy / d; if (!u.air) u.stl = Math.min(8, u.cd * .4 | 0);
    const S = from || u, melee = w[4] <= 32, k = w[7]; this.ev.push({ t: 'fire', k, x: S.x, y: S.y, id: S.id, tx: t.x, ty: t.y, to: t.id, u: u.k, air });
    const miss = !melee && !this.isAir(u) && !air && (!t.b && this.inSwarm(t) || this.map.lvl[this.tile(t.x, t.y)] > this.map.lvl[this.tile(S.x, S.y)] && this.rnd() < .47);
    if (w[6] === 'line') { const X = u.x, Y = u.y, nx = u.fx, ny = u.fy, hitS = new Set(); for (let i = 1; i <= 6; i++) this.late.push({ f: this.f + i * 2, fn: 'line', x: X + nx * i * 34, y: Y + ny * i * 34, dm, u: u.id, own: u.own, set: hitS }); return; }
    if (w[6] === 'cone') { for (let n = 0; n < w[1]; n++) this.near(S.x + u.fx * 32, S.y + u.fy * 32, 60, e => { if (e.tm === u.tm || this.isAir(e) || e.bur) return; const ex = e.x - S.x, ey = e.y - S.y, a = ex * u.fx + ey * u.fy, b = Math.abs(ex * u.fy - ey * u.fx); if (e === t || a > -4 && a < 76 && b < 18 + e.d.r) this.hurt(e, dm, w[2], u); }); return; }
    if (k === 'boom') { this.splash(u.x, u.y, [1, 2, 3], 0, 'n', u, u.own); this.hurt(t, dm, w[2], u); u.boom = 1; this.kill(u, null); return; }
    if (k === 'siege') { this.late.push({ f: this.f + 7, fn: 'siege', x: t.x, y: t.y, dm, u: u.id, own: u.own, to: t.id, miss }); return; }
    if ('gun laser beam blade claw cut zap flame tent'.includes(k)) { if (miss) return; for (let n = 0; n < w[1]; n++) if (Array.isArray(w[6])) { this.hurt(t, dm, w[2], u); const own = t.gone ? 0 : t.id; this.near(t.x, t.y, 60, e => { if (e.id === own || e.tm === u.tm || this.isAir(e) !== air || e.bur) return; const q = this.gap(t, e) + (t.b ? 0 : t.d.r); if (q < w[6][2]) this.hurt(e, dm * (q < w[6][1] ? .5 : .25), w[2], u); }); } else this.hurt(t, dm, w[2], u); return; }
    const v = k === 'roll' ? 7 : k === 'spark' ? 20 : k === 'miss' ? 13 : k === 'acid' ? 10 : 15;
    for (let n = 0; n < w[1]; n++) this.shots.push({ x: S.x + u.fx * 8, y: S.y + u.fy * 8, px: S.x, py: S.y, to: t.id, tx: t.x, ty: t.y, v, k, dm, w, u: u.id, own: u.own, air, miss, wait: n * (w[1] > 4 ? 2 : 3), jx: w[1] > 4 ? (this.rnd() - .5) * 60 : 0, jy: w[1] > 4 ? (this.rnd() - .5) * 60 : 0, life: k === 'roll' ? 60 : 90, n: 0 });
  }
  shotTick() {
    for (const s of this.shots) { if (s.wait-- > 0) continue; s.px = s.x; s.py = s.y; const t = this.by.get(s.to); if (t && !t.gone && !t.hid) { s.tx = t.x + s.jx; s.ty = t.y + s.jy; } const dx = s.tx - s.x, dy = s.ty - s.y, d = sq(dx * dx + dy * dy); if (d > s.v && --s.life > 0) { s.x += dx / d * s.v; s.y += dy / d * s.v; s.dx = dx / d; s.dy = dy / d; continue; }
      s.dead = 1; s.x = s.tx; s.y = s.ty; const src = this.by.get(s.u); this.ev.push({ t: 'hit', k: s.k, x: s.x, y: s.y, air: s.air }); if (s.miss || s.life <= 0) continue; const w = s.w;
      if (Array.isArray(w[6])) { this.splash(s.x, s.y, w[6], s.dm, w[2], src, s.own, { air: s.air }); continue; }
      if (t && !t.gone) this.hurt(t, s.dm, w[2], src);
      if (w[6] === 'acid') this.near(s.x, s.y, 70, e => { if (e.air && e.tm !== this.pl[s.own].tm && this.d2(e.x, e.y, s.x, s.y) < 4200) { e.s.acn = e.s.acid > this.f ? Math.min(9, e.s.acn + 1) : 1; e.s.acid = this.f + 720; } });
      if (w[6] === 'bounce' && s.n < 2) { let b = 0, bd = BIG; const seen = (s.seen || []).concat(s.to), tm = this.pl[s.own].tm; this.near(s.x, s.y, 100, e => { if (e.tm === tm || seen.includes(e.id) || !this.canSee(tm, e)) return; const q = this.d2(e.x, e.y, s.x, s.y); if (q < bd && q < 9600) { bd = q; b = e.id; } }); if (b) this.shots.push({ ...s, px: s.x, py: s.y, to: b, n: s.n + 1, dm: s.dm / 3, dead: 0, seen, life: 40, wait: 0, jx: 0, jy: 0 }); }
    }
    if (this.shots.length) this.shots = this.shots.filter(s => !s.dead);
    if (this.late.length) { const L = this.late; this.late = []; for (const l of L) { if (l.f > this.f) { this.late.push(l); continue; } const src = this.by.get(l.u);
      if (l.fn === 'line') { this.ev.push({ t: 'spike', x: l.x, y: l.y }); this.near(l.x, l.y, 60, e => { if (e.tm === this.pl[l.own].tm || this.isAir(e) || e.bur || l.set.has(e.id)) return; const dx = Math.max(0, Math.abs(e.x - l.x) - (e.b ? e.d.w * 16 : e.d.r)), dy = Math.max(0, Math.abs(e.y - l.y) - (e.b ? e.d.h * 16 : e.d.r)); if (dx * dx + dy * dy < 340) { l.set.add(e.id); this.hurt(e, l.dm, 'n', src); } }); }
      else if (l.fn === 'siege') { this.ev.push({ t: 'boom', x: l.x, y: l.y, s: 2 }); if (!l.miss) this.splash(l.x, l.y, SIEGE[6], l.dm, 'e', src, l.own, { ff: 1, air: 0 }); }
      else if (l.fn === 'nuke') { this.ev.push({ t: 'nuke', x: l.x, y: l.y }); this.near(l.x, l.y, 320, e => { const d = Math.max(0, this.d2(e.x, e.y, l.x, l.y)); const q = d < 128 * 128 ? 1 : d < 192 * 192 ? .5 : d < 256 * 256 ? .25 : 0; if (q) this.hurt(e, Math.max(500, (e.d.hp + e.d.sh) * 2 / 3) * q, 'm', src); }); }
      else if (l.fn === 'yama') { const t = this.by.get(l.to); if (t && !t.gone) { this.ev.push({ t: 'boom', x: t.x, y: t.y, s: 3 }); this.hurt(t, 260, 'e', src); } } } }
  }

  // ---------------------------------------------------------------- 명령 (사람 · AI · 온라인 모두 이 길로 들어옴)
  issue(u, o, q) { if (q && u.ord.t !== 'idle') { if (u.q.length < 12) u.q.push(o); } else { this.drop(u); u.ord = o; u.q = []; u.tgt = 0; u.stk = 0; u.wt = 0; if (u.k === 'egg' || u.k === 'larva') u.ord = { t: 'idle' }; } }
  drop(u) { const o = u.ord; if (o.t === 'gather' && o.st) { const r = this.res[o.r]; if (r && r.busy === u.id) r.busy = 0; o.st = 0; } if (u.hid === 2) { u.hid = 0; } if (o.t === 'build' && o.bid) { const b = this.by.get(o.bid); if (b && b.wk === u.id) b.wk = 0; } }
  apply(pi, c) {
    const p = this.pl[pi]; if (!p || p.dead) return; const us = (c.ids || []).map(i => this.by.get(i)).filter(e => e && !e.gone && e.own === pi && (!e.hid || e.hid === 2)), t = c.to ? this.by.get(c.to) : null;
    const mob = us.filter(e => (!e.b || e.lift) && !(e.s.stas > this.f)); const k = c.k;
    if (k === 'move' || k === 'amove' || k === 'patrol') {
      const M = mob.filter(u => !u.sg && !(u.bur) && !u.d.f.egg && !u.d.f.mine), n = M.length; if (!n) { for (const b of us) if (b.b && !b.lift) b.rally = { x: c.x, y: c.y, id: c.to, r: c.r }; return; } let ax = 0, ay = 0; for (const u of M) { ax += u.x; ay += u.y; } ax /= n; ay /= n; const mx = 16 + sq(n) * 12; let far = 0; for (const u of M) far = Math.max(far, this.d2(u.x, u.y, ax, ay));
      const tight = far > 260 * 260; M.forEach((u, i) => { let ox = u.x - ax, oy = u.y - ay; const l = sq(ox * ox + oy * oy) || 1; if (tight || l > mx) { const s = Math.min(l, mx * .8) / l; ox *= s; oy *= s; } if (n === 1) ox = oy = 0; let x = clamp(c.x + ox, 8, this.W - 8), y = clamp(c.y + oy, 8, this.H - 8); if (!u.air && !u.lift && !this.free(this.cell(x, y), 0)) { x = c.x; y = c.y; } const o = { t: k, x, y }; if (k === 'patrol') { o.ax = u.x; o.ay = u.y; } if (k === 'amove' && !this.wpn(u, 0) && !this.wpn(u, 1) && u.k !== 'plat' && u.k !== 'lotus' && u.k !== 'pump') o.t = 'move'; this.issue(u, o, c.q); });
    } else if (k === 'attack') { if (!t) return; for (const u of mob) this.canHit(u, t) ? this.issue(u, { t: 'attack', to: t.id }, c.q) : this.issue(u, { t: 'move', x: t.x, y: t.y }, c.q); for (const b of us) if (b.b && (b.d.f.tur || b.d.f.bunk)) b.tgt = t.id; }
    else if (k === 'stop') for (const u of us) { this.issue(u, { t: 'idle' }); u.vx = u.vy = 0; } else if (k === 'hold') for (const u of mob) this.issue(u, { t: 'hold' }, c.q);
    else if (k === 'follow') { for (const u of mob) if (t && u !== t) this.issue(u, { t: 'follow', to: t.id }, c.q); }
    else if (k === 'gather') for (const u of mob) if (u.d.f.worker) this.issue(u, { t: 'gather', r: c.r }, c.q); else this.issue(u, { t: 'move', x: this.res[c.r].px, y: this.res[c.r].py + 30 }, c.q);
    else if (k === 'ret') { for (const u of mob) if (u.cg) this.issue(u, { t: 'return' }, c.q); }
    else if (k === 'build') { const u = mob.find(u => u.d.f.worker && !u.bur); if (u && B[c.b] && B[c.b].race === u.d.race) this.issue(u, { t: 'build', b: c.b, x: c.x, y: c.y }, c.q); }
    else if (k === 'resume') { const u = mob.find(u => u.d.f.worker); if (u && t && t.b && !t.done) this.issue(u, { t: 'build', bid: t.id, st: 1 }, c.q); }
    else if (k === 'repair') { for (const u of mob) if (u.k === 'rbc' && t) this.issue(u, { t: 'repair', to: t.id }, c.q); }
    else if (k === 'train') { for (const b of us) if (b.b && b.done && !b.lift && b.pow && b.pq.length < 5) { if (this.queue(p, b, c.u)) if (!c.all) break; } }
    else if (k === 'morph') { const d = U[c.u]; if (!d) return; let n = c.n || 1; for (const u of us) { if (n <= 0) break; if (!(u.k === 'larva' && d.from === 'larva' || (MORPH_U[u.k] || []).includes(c.u)) || u.bur) continue; if (!this.hasReq(p, d.req) || c.u === 'nema' && !p.up.lurk) { this.say(p, 'req'); break; } if (p.m < d.m || p.g < d.g) { this.say(p, p.m < d.m ? 'm' : 'g'); break; } const s = d.sup * (d.f.pair ? 2 : 1) - (u.k === 'larva' ? 0 : u.d.sup); if (s > 0 && p.sup + s > p.max) { this.say(p, 'sup'); break; } p.m -= d.m; p.g -= d.g; p.sup += s; u.mk = c.u; u.mt = d.t; u.mT = d.t; u.from = u.k; u.home = u.home || 0; const a = u.air; this.become(u, 'egg'); u.hp = 200; u.air = a; n--; } }
    else if (k === 'morphb') { const b = us.find(b => b.b && b.done && !b.pq.length), d = B[c.b]; if (b && d && this.hasReq(p, d.req)) { if (p.m < d.m || p.g < d.g) return this.say(p, p.m < d.m ? 'm' : 'g'); p.m -= d.m; p.g -= d.g; b.mor = b.k; b.k = c.b; const r = b.hp / b.d.hp; b.d = d; b.hp = d.hp * r; b.done = false; b.bt = 0; b.wk = 0; } }
    else if (k === 'res') { const b = us.find(b => b.b && b.done && !b.lift && b.pow && b.pq.length < 1 && (R[c.r].from === b.k || (UPGRADED[b.k] || []).includes(R[c.r].from))); if (b && this.canRes(p, c.r)) { const lv = this.upLv(p, c.r), [m, g, tt] = upCost(c.r, lv); if (p.m < m || p.g < g) return this.say(p, p.m < m ? 'm' : 'g'); p.m -= m; p.g -= g; p.busy[c.r] = 1; b.pq.push({ r: c.r, lv, t: tt, T: tt, on: 1 }); } }
    else if (k === 'nukeb') { const b = us.find(b => b.k === 'silo' && b.done && !b.nuke && !b.nt); if (b) { if (p.m < 200 || p.g < 200) return this.say(p, p.m < 200 ? 'm' : 'g'); p.m -= 200; p.g -= 200; b.nt = 1500; } }
    else if (k === 'addon') { const b = us.find(b => b.b && b.done && !b.lift && !b.add && !b.pq.length && (ADDON[b.k] || []).includes(c.b)), d = B[c.b]; if (!b) return; if (!this.hasReq(p, d.req)) return this.say(p, 'req'); if (!this.canPlace(p, c.b, b.tx + 4, b.ty + 1)) return this.say(p, 'place'); if (p.m < d.m || p.g < d.g) return this.say(p, p.m < d.m ? 'm' : 'g'); p.m -= d.m; p.g -= d.g; const a = this.addB(p, c.b, b.tx + 4, b.ty + 1); a.par = b.id; b.add = a.id; this.shove(a); }
    else if (k === 'cancel') { for (const b of us) { if (b.b && !b.done) { if (b.mor) { const d = b.d; p.m += Math.floor(d.m * .75); p.g += Math.floor(d.g * .75); b.k = b.mor; b.mor = 0; b.d = B[b.k]; b.hp = Math.min(b.hp, b.d.hp); b.done = true; b.bt = b.d.t; } else { p.m += Math.floor(b.d.m * .75); p.g += Math.floor(b.d.g * .75); if (b.d.race === 'P') { const s = this.spot(b.x, b.y); this.unplace(b); b.gone = 1; const u = this.addU(p, 'coli', s[0], s[1]); u.x = u.px = b.x; u.y = u.py = b.y; } else { this.unplace(b); b.gone = 1; } } } else if (b.b && b.nt) { b.nt = 0; p.m += 200; p.g += 200; } else if (b.pq && b.pq.length) { const i = c.i != null ? c.i : b.pq.length - 1, q = b.pq[i]; if (q) { this.refund(p, q, 1); b.pq.splice(i, 1); } } else if (b.k === 'egg') { const d = U[b.mk]; p.m += d.m; p.g += d.g; const a = b.air, fr = b.from; this.become(b, fr); b.air = a; b.hp = b.d.hp; } break; } }
    else if (k === 'lift') { for (const b of us) if (b.b && b.done && b.d.f.lift && !b.lift && !b.pq.length) { this.setOcc(b.tx, b.ty, b.d.w, b.d.h, 0); b.lift = 1; if (b.add) { const a = this.by.get(b.add); if (a) a.par = 0; b.add = 0; } b.ord = { t: 'idle' }; b.rally = null; this.ev.push({ t: 'lift', x: b.x, y: b.y }); } }
    else if (k === 'land') { const b = us.find(b => b.lift); if (b) this.issue(b, { t: 'land', x: c.x, y: c.y }); }
    else if (k === 'load') { if (!t) return; for (const u of mob) { if (u !== t && (t.d.f.carry || t.d.f.bunk) && !u.d.f.carry) this.issue(u, { t: 'enter', to: t.id }, c.q); else if (u.d.f.carry && t !== u) { this.issue(u, { t: 'pick', to: t.id }, c.q); } } }
    else if (k === 'unload') { for (const u of us) if (u.load && u.load.length) { if (u.b) { this.unload(u, 9); } else this.issue(u, { t: 'unload', x: c.x ?? u.x, y: c.y ?? u.y }, c.q); } }
    else if (k === 'nyd') { for (const u of mob) if (!u.air && t && t.d.f.nyd) this.issue(u, { t: 'enter', to: t.id }, c.q); }
    else if (k === 'rally') { for (const b of us) if (b.b) b.rally = { x: c.x, y: c.y, id: c.to, r: c.r }; }
    else if (k === 'cast') this.castCmd(p, us, c, t);
    else if (k === 'gg') { for (const e of this.es) if (e.own === pi && !e.gone && e.b) this.kill(e, null); }
  }
  say(p, w) { this.ev.push({ t: 'msg', p: p.i, w }); }
  queue(p, b, k) { const d = U[k]; if (!d || d.from !== b.k) return false; if (!this.hasReq(p, d.req)) { this.say(p, 'req'); return false; } if (b.k === 'spleen' && k === 'macro' && !b.add || (b.k === 'alveo' && d.req.includes('tower') && !b.add)) { this.say(p, 'addon'); return false; } if (p.m < d.m || p.g < d.g) { this.say(p, p.m < d.m ? 'm' : 'g'); return false; } if (p.sup + d.sup > p.max && !b.pq.length) { this.say(p, 'sup'); return false; } p.m -= d.m; p.g -= d.g; b.pq.push({ k, t: d.t, T: d.t, on: 0 }); return true; }
  // 건물 놓을 수 있나
  why(p, k, tx, ty, me) {
    const d = B[k], M = this.map, W = M.W; if (tx < 0 || ty < 0 || tx + d.w > W || ty + d.h > M.H) return 'place';
    if (d.f.gas) { const r = this.res.find(r => r.k === 'g' && r.x === tx && r.y === ty && !r.gb); return r && this.vis[p.tm][ty * W + tx] ? '' : 'gas'; }
    for (let y = ty; y < ty + d.h; y++) for (let x = tx; x < tx + d.w; x++) { const i = y * W + x; if (!M.build[i] || !this.vis[p.tm][i]) return 'place'; const c = y * 2 * this.CW + x * 2; if (this.occ[c] || this.occ[c + 1] || this.occ[c + this.CW] || this.occ[c + this.CW + 1]) return 'place'; if (d.race === 'P' ? !this.creep[i] && !d.f.hatch : this.creep[i]) return 'creep'; }
    if (d.f.main) for (const r of this.res) if (r.amt > 0) { const gx = Math.max(0, r.x - tx - d.w, tx - r.x - r.w), gy = Math.max(0, r.y - ty - d.h, ty - r.y - r.h); if (gx < 3 && gy < 3 && gx + gy < 3) return "near"; }
    if (d.f.pw && !this.powered(p, (tx + d.w / 2) * T, (ty + d.h / 2) * T)) return 'power';
    let bad = ''; this.near((tx + d.w / 2) * T, (ty + d.h / 2) * T, 100, e => { if (e.b || e.air || e.d.f.larva || e === me || e.own === p.i && !e.d.f.egg && !e.d.f.mine) return; if (Math.abs(e.x - (tx + d.w / 2) * T) < d.w * 16 + e.d.r - 2 && Math.abs(e.y - (ty + d.h / 2) * T) < d.h * 16 + e.d.r - 2) bad = 'unit'; }); return bad;
  }
  canPlace(p, k, x, y, me) { return !this.why(p, k, x, y, me); }
  powered(p, x, y) { for (const e of this.es) if (e.k === 'pillar' && e.own === p.i && e.done && !e.gone && e.s.stas !== 1) { const dx = (e.x - x) / 256, dy = (e.y - y) / 176; if (dx * dx + dy * dy <= 1) return true; } return false; }
  shove(b) { for (const e of this.es) if (!e.b && !e.gone && !e.air && !e.hid && Math.abs(e.x - b.x) < b.d.w * 16 + 4 && Math.abs(e.y - b.y) < b.d.h * 16 + 4) { const s = this.spot(e.x, e.y); e.x = s[0]; e.y = s[1]; } }
  unload(c, n) { while (n-- > 0 && c.load.length) { const u = this.by.get(c.load.shift()); if (!u) continue; const s = this.spot(c.x + (this.rnd() - .5) * 20, c.y + (c.b ? c.d.h * 16 + 8 : 6)); u.hid = 0; u.x = u.px = s[0]; u.y = u.py = s[1]; u.ord = { t: 'idle' }; u.cd = Math.max(u.cd, 8); this.ev.push({ t: 'drop', x: u.x, y: u.y }); } }

  // ---------------------------------------------------------------- 기술
  castCmd(p, us, c, t) {
    const a = A[c.a]; if (!a) return; const us2 = us.filter(u => (u.d.ab || []).includes(c.a) || c.a === 'scan' && u.k === 'scan'); if (!us2.length) return; const f = this.f;
    if (c.a !== 'burrow' && a.res && !p.up[a.id === 'cloak' ? us2[0].k === 'tcell' ? 'wcloak' : 'gcloak' : a.res]) return this.say(p, 'res');
    if (a.tg === 'n') {
      if (c.a === 'stim') for (const u of us2) { if (u.hp > 10) { u.hp -= 10; u.s.stim = f + 300; this.ev.push({ t: 'stim', id: u.id }); } }
      else if (c.a === 'cloak') { const on = !us2.every(u => u.clk); for (const u of us2) { if (on && !u.clk && u.en >= 25) { u.en -= 25; u.clk = 1; } else if (!on) u.clk = 0; } }
      else if (c.a === 'siege') { const on = us2.some(u => !u.sg); for (const u of us2) if (!!u.sg !== on && !u.sgt) { this.issue(u, { t: 'idle' }); u.sgt = 60; u.vx = u.vy = 0; this.ev.push({ t: 'sg', id: u.id, x: u.x, y: u.y }); } }
      else if (c.a === 'burrow') { const on = us2.some(u => !u.bur); if (on && !us2.some(u => p.up.burr || u.k === 'nema')) return this.say(p, 'res'); for (const u of us2) if (!!u.bur !== on && (p.up.burr || u.k === 'nema') && !u.air) { this.issue(u, { t: 'idle' }); u.bur = on ? 1 : 0; u.vx = u.vy = 0; u.cd = Math.max(u.cd, 14); this.ev.push({ t: 'bur', x: u.x, y: u.y, on }); } }
      else if (c.a === 'merge') { for (let i = 0; i + 1 < us2.length; i += 2) { const x = us2[i], y = us2.slice(i + 1).find(v => v.k === x.k && !v.mg); if (!y || x.mg) continue; x.mg = y.id; y.mg = x.id; this.issue(x, { t: 'merge', to: y.id }); this.issue(y, { t: 'merge', to: x.id }); } }
      return;
    }
    // 대상을 고르는 기술: 기력이 되는 가장 가까운 하나만
    const ok = us2.filter(u => u.en >= a.en && (c.a !== 'mine' || u.mines > 0) && (c.a !== 'nuke' || p.nukes > 0) && !(c.a === 'yama' && u.cd > 60)); if (!ok.length) return this.say(p, c.a === 'nuke' ? 'nuke' : 'en');
    if (c.a === 'scan') { const u = ok[0]; u.en -= a.en; this.zones.push({ k: 'scan', x: c.x, y: c.y, own: p.i, t: 262 }); this.ev.push({ t: 'cast', a: 'scan', x: c.x, y: c.y }); this.fog(); return; }
    const X = t ? t.x : c.x, Y = t ? t.y : c.y; ok.sort((u, v) => this.d2(u.x, u.y, X, Y) - this.d2(v.x, v.y, X, Y) || u.id - v.id); this.issue(ok[0], { t: 'cast', a: c.a, x: c.x, y: c.y, to: c.to }, c.q);
  }
  validT(a, u, t) {
    if (!t || t.gone || t.hid) return false; const F = t.d.f, foe = t.tm !== u.tm;
    switch (a) { case 'heal': return !foe && F.bio && !t.b && !t.air && t.hp < t.d.hp; case 'restore': return !t.b; case 'flare': return !t.b; case 'lock': return !t.b && F.mech; case 'matrix': return !t.b; case 'irrad': return !t.b; case 'yama': return true; case 'cons': return !t.b && t.own === u.own && t !== u && F.bio && !F.larva && !F.egg; case 'paras': return !t.b; case 'brood': return !t.b && !t.air && !F.psi && t.k !== 'photo' && t.k !== 'pump'; case 'hallu': return !t.b && !t.hal && t.k !== 'bee'; case 'feed': return !t.b && t.d.en > 0; case 'mind': return !t.b && foe && !F.larva && !F.egg && !F.drone; } return true;
  }
  cast(u, a, x, y, t) {
    const d = A[a], f = this.f, own = u.own, tm = u.tm; u.en -= d.en; u.act = f; this.ev.push({ t: 'cast', a, x, y, id: u.id, to: t ? t.id : 0, ux: u.x, uy: u.y });
    const area = (r, fn) => this.near(x, y, r + 20, e => { if (this.d2(e.x, e.y, x, y) <= (r + (e.b ? 24 : e.d.r * .5)) * (r + (e.b ? 24 : e.d.r * .5)) && !(e.s.stas > f)) fn(e); });
    if (t && t.tm !== tm) t.hby = u.id;
    switch (a) {
      case 'restore': t.s = t.s.mtx ? { mtx: t.s.mtx, mtxT: t.s.mtxT } : {}; t.para = 0; break; case 'flare': t.s.blind = 1; break;
      case 'lock': if (t.hal) { this.kill(t, u); break; } t.s.lock = f + 1050; break; case 'matrix': t.s.mtx = 250; t.s.mtxT = f + 1344; break; case 'irrad': t.s.irr = f + 900; t.s.irs = u.id; break;
      case 'emp': area(80, e => { if (e.hal) return this.kill(e, u); e.sh = 0; if (e !== u) e.en = 0; }); break;
      case 'yama': this.late.push({ f: f + 14, fn: 'yama', to: t.id, u: u.id, own }); break;
      case 'mine': u.mines--; { const m = this.addU(this.pl[own], 'pmine', u.x, u.y); m.arm = f + 48; } break;
      case 'nuke': { const s = this.es.find(b => b.k === 'silo' && b.own === own && b.nuke); if (s) { s.nuke = 0; this.pl[own].nukes--; this.zones.push({ k: 'aim', x, y, own, t: 330 }); this.late.push({ f: f + 330, fn: 'nuke', x, y, u: u.id, own }); this.ev.push({ t: 'warn', x, y, own }); } } break;
      case 'swarm': this.zones.push({ k: 'swarm', x, y, own, t: 1050 }); break; case 'storm': this.zones.push({ k: 'storm', x, y, own, t: 65, u: u.id }); break; case 'dweb': this.zones.push({ k: 'dweb', x, y, own, t: 600 }); break;
      case 'plague': area(72, e => { if (e.tm !== tm) { e.s.plag = f + 600; } }); break; case 'ensn': area(72, e => { if (!e.b && e.tm !== tm) e.s.ensn = f + 600; }); break; case 'mael': area(56, e => { if (e.d.f.bio && !e.b) { e.s.mael = f + 288; e.vx = e.vy = 0; } }); break;
      case 'stasis': area(56, e => { if (!e.b && e !== u) { e.s.stas = f + 900; e.vx = e.vy = 0; } }); break;
      case 'cons': u.en = Math.min(u.d.en, u.en + 50); this.kill(t, null); break; case 'paras': t.para = (t.para | 0) | 1 << tm; break;
      case 'brood': { const X = t.x, Y = t.y; this.kill(t, u); for (let i = 0; i < 2; i++) this.addU(this.pl[own], 'grub', X + i * 10 - 5, Y); } break;
      case 'hallu': for (let i = 0; i < 2; i++) { const h = this.addU(this.pl[own], t.k, t.x + (i ? 18 : -18), t.y + 10); h.hal = 1; h.life = 1350; h.hp = t.hp; h.sh = t.sh; h.en = 0; if (h.bees) h.bees = null; } break;
      case 'feed': { const e = t.en; t.en = 0; this.hurt(t, e, 'm', u); } break;
      case 'mind': u.sh = 0; if (t.hal) { this.kill(t, u); break; } t.own = own; t.tm = tm; t.ord = { t: 'idle' }; t.q = []; t.tgt = 0; t.para = 0; if (t.load) for (const i of t.load) { const v = this.by.get(i); if (v) { v.own = own; v.tm = tm; } } if (t.bees) for (const i of t.bees) { const v = this.by.get(i); if (v) { v.own = own; v.tm = tm; } } break;
      case 'recall': area(80, e => { if (e.own !== own || e.b || e === u || e.d.f.larva || e.d.f.egg) return; const s = this.spot(u.x + (e.x - x) * .6, u.y + (e.y - y) * .6, e.air); e.x = e.px = s[0]; e.y = e.py = s[1]; e.ord = { t: 'idle' }; e.q = []; this.ev.push({ t: 'warp', x: e.x, y: e.y }); }); break;
    }
  }

  // ---------------------------------------------------------------- 한 프레임
  step() {
    const f = ++this.f; for (const e of this.es) { e.px = e.x; e.py = e.y; } this.rehash(); if (f % 4 === 0) this.census();
    for (let i = 0, n = this.es.length; i < n; i++) { const e = this.es[i]; if (e.gone) continue; if (e.b) this.bTick(e); else this.uTick(e); }
    for (const e of this.es) if (!e.gone && (!e.b || e.lift)) { this.move(e); }
    this.rehash(); this.separate(); this.shotTick(); this.zoneTick(); if (f % 8 === 0) { this.fog(); for (const u of this.es) if (u.k === 'orch' && !u.gone && !(u.s.stas > f)) this.near(u.x, u.y, 170, e => { if (e.own === u.own && !e.b && e.k !== 'orch' && !e.d.f.larva) e.arb = f + 10; }); } if (f % 16 === 0) this.creepTick();
    if (this.es.some(e => e.gone)) { for (const e of this.es) if (e.gone) this.by.delete(e.id); this.es = this.es.filter(e => !e.gone); }
    if (f % 24 === 0) this.judge();
  }
  judge() { if (this.over) return; this.census(); for (const p of this.pl) if (!p.dead && !p.nb) { p.dead = true; this.ev.push({ t: 'out', p: p.i }); } const live = new Set(this.pl.filter(p => !p.dead).map(p => p.tm)); if (live.size <= 1 && this.teams.length > 1) this.over = { tm: live.size ? [...live][0] : -1, f: this.f }; }
  zoneTick() {
    for (const z of this.zones) { z.t--; if (z.k === 'storm' && z.t % 8 === 0) { const s = this.by.get(z.u); this.near(z.x, z.y, 80, e => { if (Math.abs(e.x - z.x) < 48 + e.d.r * .5 && Math.abs(e.y - z.y) < 48 + e.d.r * .5 && !e.b && !(e.stf === this.f)) { e.stf = this.f; this.hurt(e, 14, 'm', s); } }); } }
    if (this.zones.some(z => z.t <= 0)) this.zones = this.zones.filter(z => z.t > 0);
  }
  creepTick(full) {
    const { W, H, walk, ramp } = this.map, c = this.creep, v = this.cover; if (this.creepV !== 0) { this.creepV = 0; v.fill(0); this.cs = []; for (const e of this.es) if (e.b && !e.gone && e.d.f.creep && (e.done || e.mor)) { const cx = e.tx + e.d.w / 2, cy = e.ty + e.d.h / 2; this.cs.push(cy | 0, cx | 0); for (let y = Math.max(0, cy - 8 | 0); y < Math.min(H, cy + 8); y++) for (let x = Math.max(0, cx - 12 | 0); x < Math.min(W, cx + 12); x++) { const a = (x + .5 - cx) / 11, b = (y + .5 - cy) / 7.4; if (a * a + b * b <= 1 && walk[y * W + x] && !ramp[y * W + x]) v[y * W + x] = 1; } } if (!this.anyCreep && !this.cs.length) { this.still = 1; } else { this.anyCreep = 1; this.still = 0; } }
    if (this.still) return; for (let k = 0; k < this.cs.length; k += 2) c[this.cs[k] * W + this.cs[k + 1]] = 1; let ch = 0;
    for (let r = 0; r < (full ? 60 : 1); r++) for (let i = 0; i < c.length; i++) { if (v[i] && !c[i]) { if ((c[i - 1] || c[i + 1] || c[i - W] || c[i + W]) && (full || this.rnd() < .22)) { c[i] = 1; ch = 1; } else ch = 1; } else if (c[i] && !v[i]) { ch = 1; if ((!c[i - 1] || !c[i + 1] || !c[i - W] || !c[i + W]) && this.rnd() < .1) c[i] = 0; } } this.still = !ch; this.creepN = (this.creepN | 0) + 1;
  }
  bTick(b) {
    const f = this.f, p = this.pl[b.own], d = b.d;
    if (b.s.plag > f && b.hp > 1.5 && f % 2 === 0) b.hp = Math.max(1, b.hp - 1); if (d.race === 'P' && b.hp < d.hp && (b.done || b.mor)) b.hp = Math.min(d.hp, b.hp + 4 / 256); if (d.race === 'F' && b.sh < d.sh && b.done) b.sh = Math.min(d.sh, b.sh + 7 / 256);
    if (d.race === 'I' && b.done && b.hp < d.hp / 3) { b.hp -= 20 / 256; if (b.hp < 1) return this.kill(b, null); }
    if (!b.done) {
      if (d.race === 'I' && !d.f.add) { const w = this.by.get(b.wk); if (!w || w.gone || w.ord.t !== 'build' || w.ord.bid !== b.id || w.ord.st !== 2) return; }
      b.bt += p.boost > 1 ? 1.1 : 1; if (!b.mor) { b.hp = Math.min(d.hp, b.hp + d.hp * .9 / d.t); b.sh = Math.min(d.sh, b.sh + d.sh * .9 / d.t); }
      if (b.bt >= d.t) { b.done = true; if (b.mor) { b.hp = Math.min(d.hp, b.hp + 200); } b.mor = 0; b.creepV = 0; this.creepV = -1; p.st.built++; this.ev.push({ t: 'built', p: b.own, id: b.id, k: b.k, x: b.x, y: b.y }); if (b.wk) { const w = this.by.get(b.wk); b.wk = 0; if (w) { const s = this.spot(b.x, b.y + d.h * 16 + 10); w.x = s[0]; w.y = s[1]; this.next(w); this.mineOn(w, b); } } this.census(); } return;
    }
    if (b.lift) { if (b.ord.t === 'move' || b.ord.t === 'amove') { if (this.fly(b, b.ord.x, b.ord.y)) this.next(b); } else if (b.ord.t === 'land') { const x = (b.ord.x + d.w / 2) * T, y = (b.ord.y + d.h / 2) * T; if (this.fly(b, x, y)) { if (this.canPlace(p, b.k, b.ord.x, b.ord.y)) { b.x = x; b.y = y; b.tx = b.ord.x; b.ty = b.ord.y; b.lift = 0; b.ord = { t: 'idle' }; this.setOcc(b.tx, b.ty, d.w, d.h, b.id); this.shove(b); const a = this.es.find(e => e.b && e.own === b.own && !e.gone && e.tx === b.tx + 4 && e.ty === b.ty + 1 && (ADDON[b.k] || []).includes(e.k)); if (a) { b.add = a.id; a.par = b.id; } this.ev.push({ t: 'land', x, y }); } else { this.say(p, 'place'); b.ord = { t: 'idle' }; } } } return; }
    if (d.f.pw && f % 12 === b.id % 12) b.pow = this.powered(p, b.x, b.y);
    if (b.nt) { if (--b.nt <= 0) { b.nuke = 1; this.ev.push({ t: 'nukeok', p: b.own }); } }
    if (b.k === 'scan' && b.en < 200 || b.k === 'sap' && b.en < 200) b.en = Math.min(200, b.en + 8 / 256);
    if (b.k === 'sap' && b.pow && b.en >= 1 && f % 2 === 0) { let t = null; this.near(b.x, b.y, 110, e => { if (!t && !e.b && e.tm === b.tm && e.sh < e.d.sh - 1 && e.d.sh) t = e; }); if (t) { b.en -= 1; t.sh = Math.min(t.d.sh, t.sh + 2); if (f % 6 === 0) this.ev.push({ t: 'sap', x: b.x, y: b.y, to: t.id }); } }
    if (d.f.hatch) { let n = 0; if (f % 8 === b.id % 8) { for (const e of this.es) if (e.k === 'larva' && e.home === b.id && !e.gone) n++; b.ln = n; } if ((b.ln | 0) < 3) { b.lt = (b.lt || 342) - 1; if (b.lt <= 0) { b.lt = p.boost > 1 ? 280 : 342; this.larva(b); b.ln++; } } }
    if (d.f.tur || d.f.bunk && b.load.length) this.gunB(b);
    if (!b.pq.length || !b.pow) return; const q = b.pq[0];
    if (!q.on) { if (p.sup + U[q.k].sup > p.max) { if (f % 120 === 0) this.say(p, 'sup'); return; } q.on = 1; p.sup += U[q.k].sup; }
    q.t -= 1; if (q.t > 0) return; b.pq.shift();
    if (q.r) { p.up[q.r] = q.lv + 1; p.busy[q.r] = 0; this.ev.push({ t: 'res', p: b.own, r: q.r, lv: q.lv + 1 }); if (q.r === 'mines') for (const e of this.es) if (e.k === 'dend' && e.own === b.own) e.mines = 3; return; }
    const u = this.birth(p, q.k, b);
  }
  birth(p, k, b) { const air = !!U[k].f.air, rx = b.rally ? b.rally.x : b.x - 20, ry = b.rally ? b.rally.y : b.y + 200, dx = rx - b.x, dy = ry - b.y, l = sq(dx * dx + dy * dy) || 1, s = air ? [b.x, b.y] : this.spot(b.x + clamp(dx, -b.d.w * 16 - 8, b.d.w * 16 + 8), b.y + (Math.abs(dy) > Math.abs(dx) * .7 ? clamp(dy, -b.d.h * 16 - 8, b.d.h * 16 + 8) : clamp(dy, -b.d.h * 16, b.d.h * 16))); const u = this.addU(p, k, s[0], s[1]); p.st.made++; this.ev.push({ t: 'born', p: p.i, k, id: u.id, x: u.x, y: u.y, warp: b.d.race === 'F' }); this.goRally(u, b.rally); if (!b.rally) this.mineOn(u); return u; }
  // 할 일이 없는 일꾼은 알아서 캐러 감 (막 지은 가스 건물이면 그곳부터)
  mineOn(u, b) { if (!u.d.f.worker || u.ord.t !== 'idle') return; if (b && b.d.f.gas) { u.ord = { t: 'gather', r: b.ri }; return; } const m = this.closeM(u, u.x, u.y); if (m) u.ord = { t: 'gather', r: m.i }; }
  goRally(u, r) { if (!r) return; if (r.r != null && u.d.f.worker && this.res[r.r]) u.ord = { t: 'gather', r: r.r }; else u.ord = { t: 'move', x: r.x, y: r.y }; }
  fly(b, x, y) { const dx = x - b.x, dy = y - b.y, d = sq(dx * dx + dy * dy); if (d < 1.5) { b.x = x; b.y = y; return true; } const v = Math.min(1.4, d); b.x += dx / d * v; b.y += dy / d * v; return false; }
  webbed(e) { for (const z of this.zones) if (z.k === 'dweb' && Math.abs(e.x - z.x) < 72 && Math.abs(e.y - z.y) < 56) return true; return false; }
  gunB(b) {
    if (b.cd > 0) b.cd--; if (!b.pow || this.webbed(b)) return; let t = this.by.get(b.tgt); const ok = t => t && !t.gone && !t.hid && t.tm !== b.tm && this.canSee(b.tm, t);
    if (b.d.f.bunk) { for (const id of b.load) { const u = this.by.get(id); if (!u) continue; if (u.cd > 0) { u.cd--; } u.x = u.px = b.x; u.y = u.py = b.y; if (u.cd > 0 || u.k === 'plat') continue; if (!ok(t)) { if ((this.f + u.id) % 4) continue; const h = u.hid; b.tgt = this.acquire({ ...u, d: u.d, b: 0, hid: 0, x: b.x, y: b.y }, 48); t = this.by.get(b.tgt); if (!ok(t)) continue; } const w = this.wpn(u, this.isAir(t)); if (w && this.gap(b, t) <= this.range(u, w, this.isAir(t)) + 32) { this.fire(u, t, w, b); } else b.tgt = 0; } return; }
    if (b.cd > 0) return; const w = t && b.d.wp[this.isAir(t) ? 'a' : 'g']; if (!ok(t) || !w || this.gap(b, t) > w[4]) { if ((this.f + b.id) % 4) return; b.tgt = this.acquire(b, 0); t = this.by.get(b.tgt); if (!t) return; } const w2 = b.d.wp[this.isAir(t) ? 'a' : 'g']; if (w2) this.fire(b, t, w2);
  }
  next(u) { u.ord = u.q.length ? u.q.shift() : { t: 'idle' }; u.tgt = 0; u.stk = 0; u.wt = 0; }

  uTick(u) {
    const f = this.f, p = this.pl[u.own], d = u.d, s = u.s, F = d.f;
    if (s.stas > f) return; if (u.life && --u.life <= 0) return this.kill(u, null);
    if (u.k === 'egg') { if (--u.mt <= 0) { const k = u.mk, n = U[k].f.pair && u.from === 'larva' ? 2 : 1, h = this.by.get(u.home); u.hp = 200; this.become(u, k); u.hp = U[k].hp; u.air = !!U[k].f.air; p.st.made += n; if (h && h.rally) this.goRally(u, h.rally); this.ev.push({ t: 'born', p: u.own, k, id: u.id, x: u.x, y: u.y, egg: 1 }); if (n === 2) { const v = this.addU(p, k, u.x + 10, u.y + 4); if (h && h.rally) this.goRally(v, h.rally); } } return; }
    if (F.larva) { const h = this.by.get(u.home); if (!h || h.gone) { if (!this.creep[this.tile(u.x, u.y)] || f % 200 === 0 && !h) this.kill(u, null); return; } if ((f + u.id * 37) % 90 === 0) { u.lx = h.x + (this.rnd() - .5) * 120; u.ly = h.y + 58 + this.rnd() * 20; } if (u.lx) this.go(u, u.lx, u.ly, 3); return; }
    if (F.mine) return this.mine(u);
    // 저절로 회복 · 상태
    if (d.race === 'P' && u.hp < d.hp) u.hp = Math.min(d.hp, u.hp + 4 / 256); if (u.sh < d.sh) u.sh = Math.min(d.sh, u.sh + 7 / 256); if (d.en && !u.hal) { if (u.clk) { u.en -= 10 / 256; if (u.en <= 0) { u.clk = 0; u.en = 0; } } else u.en = Math.min(d.en, u.en + 8 / 256); }
    if (s.irr > f) { if (f % 4 === 0) { const src = this.by.get(s.irs); this.near(u.x, u.y, 40, e => { if (e.d.f.bio && !e.b && !e.bur && (e === u || this.d2(e.x, e.y, u.x, u.y) < 1100)) this.hurt(e, 1.1, 'm', src, { raw: 1 }); }); if (u.gone) return; } } if (s.plag > f && f % 2 === 0 && u.hp > 1) u.hp = Math.max(1, u.hp - 1);
    if (u.cd > 0) u.cd--; if (u.stl > 0) u.stl--;
    if (s.lock > f || s.mael > f) { u.vx = u.vy = 0; return; }
    if (u.sgt) { if (--u.sgt <= 0) u.sg = u.sg ? 0 : 1; return; }
    if (u.k === 'pump' && u.seeds < (p.up.rcap ? 10 : 5)) { if (u.mkT > 0) { if (--u.mkT === 0) { u.seeds++; } } else if (p.m >= 15 && !u.hal) { p.m -= 15; u.mkT = 168; } }
    if (u.bees && !u.hal) { u.bees = u.bees.filter(i => this.by.has(i)); if (u.bees.length < (p.up.ccap ? 8 : 4)) { if (u.mkT > 0) { if (--u.mkT === 0) { const b = this.addU(p, 'bee', u.x, u.y); b.home = u.id; b.hid = 1; u.bees.push(b.id); } } else if (p.m >= 25) { p.m -= 25; u.mkT = 480; } } }
    if (F.drone) return this.bee(u);
    const o = u.ord; let t;
    switch (o.t) {
      case 'idle': if (u.k === 'plat') { this.medic(u, 160); break; } if (F.worker || u.bur && u.k !== 'nema') break; this.auto(u, u.sg || u.bur ? 0 : 96); break;
      case 'hold': if (u.k === 'plat') this.medic(u, 0); else this.auto(u, 0, true); break;
      case 'move': if (this.go(u, o.x, o.y, 3) || this.jam(u, o)) this.next(u); break;
      case 'amove': case 'patrol': if (u.k === 'plat') { if (this.medic(u, 130)) break; } else if (this.auto(u, 90)) break; if (this.go(u, o.x, o.y, 4) || this.jam(u, o)) { if (o.t === 'patrol' && !u.q.length) { const x = o.x, y = o.y; o.x = o.ax; o.y = o.ay; o.ax = x; o.ay = y; u.stk = 0; } else this.next(u); } break;
      case 'attack': t = this.by.get(o.to); if (!t || t.gone || t.hid || !this.canSee(u.tm, t) && !(t.b && t.seen >> u.tm & 1) || !this.canHit(u, t)) { this.next(u); break; } u.tgt = t.id; this.engage(u, t); break;
      case 'follow': t = this.by.get(o.to); if (!t || t.gone || t.hid || !this.canSee(u.tm, t)) { this.next(u); break; } if (this.gap(u, t) > 24) this.go(u, t.x, t.y, 4, t.b && !t.lift ? this.rect(t) : null); break;
      case 'gather': this.gather(u, o); break; case 'return': this.bring(u); break; case 'build': this.construct(u, o); break; case 'repair': this.repair(u, o); break;
      case 'enter': t = this.by.get(o.to); if (!t || t.gone || t.b && !t.done) { this.next(u); break; } if (this.gap(u, t) > 8) { this.go(u, t.x, t.y, 2, t.b ? this.rect(t) : null); if (this.jam(u, o, 1)) this.next(u); } else { if (t.d.f.nyd) { const e = this.es.find(e => e.d.f.nyd && e !== t && e.own === u.own && e.done && !e.gone); if (e) { const s = this.spot(e.x, e.y + 44); u.x = u.px = s[0]; u.y = u.py = s[1]; this.ev.push({ t: 'warp', x: u.x, y: u.y }); } this.next(u); } else if (this.room(t, u)) { this.drop(u); u.hid = 1; u.ord = { t: 'idle' }; u.q = []; t.load.push(u.id); this.ev.push({ t: 'load', x: t.x, y: t.y }); } else this.next(u); } break;
      case 'pick': t = this.by.get(o.to); if (!t || t.gone || t.hid || t.tm !== u.tm || !this.room(u, t)) { this.next(u); break; } if (this.gap(u, t) > 6) this.go(u, t.x, t.y, 2); else { t.hid = 1; t.ord = { t: 'idle' }; t.q = []; u.load.push(t.id); this.next(u); } break;
      case 'unload': if (this.go(u, o.x, o.y, 6)) { u.dt = (u.dt | 0) + 1; if (u.dt % 10 === 0 && this.map.walk[this.tile(u.x, u.y)]) this.unload(u, 1); if (!u.load.length || !this.map.walk[this.tile(u.x, u.y)]) this.next(u); } break;
      case 'merge': t = this.by.get(o.to); if (!t || t.gone || t.ord.t !== 'merge') { u.mg = 0; this.next(u); break; } if (this.gap(u, t) > 4) this.go(u, t.x, t.y, 3); else if (u.id < t.id) { const k = u.k === 'polle' ? 'photo' : 'shade'; t.gone = 1; this.become(u, k); u.hp = U[k].hp; u.sh = U[k].sh; u.mg = 0; u.en = U[k].en ? 50 : 0; this.ev.push({ t: 'born', p: u.own, k, id: u.id, x: u.x, y: u.y, warp: 1 }); } break;
      case 'cast': { const a = A[o.a]; t = o.to ? this.by.get(o.to) : null; if (a.tg === 'u' && (!this.validT(o.a, u, t) || !this.canSee(u.tm, t)) || u.en < a.en) { this.next(u); break; } const x = t ? t.x : o.x, y = t ? t.y : o.y, D = sq(this.d2(u.x, u.y, x, y)); if (D > a.r + (t ? t.b ? 32 : t.d.r + d.r : 0)) { this.go(u, x, y, 2); if (this.jam(u, o)) this.next(u); } else { u.vx = u.vy = 0; const l = D || 1; if (D > 1) { u.fx = (x - u.x) / l; u.fy = (y - u.y) / l; } if (o.a === 'heal') { u.tgt = t.id; this.heal(u, t); } else { this.next(u); this.cast(u, o.a, x, y, t); } } } break;
    }
  }
  rect(t) { return { id: t.id, tx: t.tx, ty: t.ty, w: t.d.w, h: t.d.h }; }
  room(c, u) { if (u.air || u.b || u.d.f.larva || u.d.f.egg || u.hal || u.sg) return false; if (c.k === 'mega' && !this.pl[c.own].up.ovent) return false; if (c.d.f.bunk) return c.load.length < 4 && u.d.size === 'S' && u.d.f.bio && !u.d.f.worker && c.own === u.own; let n = 0; for (const i of c.load) { const e = this.by.get(i); if (e) n += cargo(e.d); } return n + cargo(u.d) <= 8; }
  // 길이 막혀 제자리걸음이면 포기
  jam(u, o, hard) { if (f0(this.f + u.id, 12)) { const m = this.d2(u.x, u.y, u.jx ?? -99, u.jy ?? -99); u.jx = u.x; u.jy = u.y; if (m < 30 && !u.stl) { u.stk++; u.wt = 0; const near = o.x != null && this.d2(u.x, u.y, o.x, o.y) < 90 * 90; if (u.stk > (near && !hard ? 1 : 9)) return true; } else u.stk = Math.max(0, u.stk - 1); } return false; }
  auto(u, ext, hold) {
    let t = this.by.get(u.tgt); const ok = t && !t.gone && !t.hid && t.tm !== u.tm && this.canHit(u, t) && this.canSee(u.tm, t);
    if (!ok || (this.f + u.id) % 16 === 0) { if (!ok && (this.f + u.id) % 4) { u.tgt = 0; return false; } const n = this.acquire(u, ext); if (n) { const nt = this.by.get(n); if (!ok || this.gap(u, nt) < this.gap(u, t) - 20 || t.b) t = nt; } else if (!ok || this.gap(u, t) > 420) { u.tgt = 0; return false; } } if (!t) return false; u.tgt = t.id; this.engage(u, t, hold); return true;
  }
  engage(u, t, hold) {
    const air = this.isAir(t); if (u.k === 'lotus') { const g = this.gap(u, t); if (g > 256 && !hold) this.go(u, t.x, t.y, 4); if (g < 330 && u.bees && this.f % 6 === 0) { const b = u.bees.map(i => this.by.get(i)).find(b => b && b.hid); if (b) { b.hid = 0; b.x = b.px = u.x; b.y = b.py = u.y; b.tgt = t.id; b.sh = b.d.sh; b.out = this.f; } } if (u.bees) for (const i of u.bees) { const b = this.by.get(i); if (b) b.tgt = t.id; } return; }
    const w = this.wpn(u, air); if (!w) return; const g = this.gap(u, t), R = this.range(u, w, air), fixed = hold || u.sg || u.bur;
    if (u.k === 'pump' && !u.seeds) { if (g > R && !fixed) this.go(u, t.x, t.y, 3, t.b && !t.lift ? this.rect(t) : null); return; }
    if (g > R) { if (!fixed) this.go(u, t.x, t.y, 2, t.b && !t.lift ? this.rect(t) : null); return; } if (w[5] && g < w[5]) return;
    if (u.cd > 0) { if (u.k === 'phage' && u.ord.t !== 'hold' && this.d2(u.x, u.y, t.x, t.y) > 900) { u.vx *= .9; u.vy *= .9; } return; } if (!u.air && this.webbed(u)) return; if (!u.air) u.vx = u.vy = 0; if (u.k === 'pump') { u.seeds--; } if (u.hal) { u.cd = w[3]; u.act = this.f; this.ev.push({ t: 'fire', k: w[7], x: u.x, y: u.y, id: u.id, tx: t.x, ty: t.y, to: t.id, u: u.k, air }); return; } if (u.clk && 0) return; this.fire(u, t, w);
  }
  medic(u, ext) { let t = this.by.get(u.tgt); if (!this.validT('heal', u, t) || t.tm !== u.tm || this.gap(u, t) > 260) { u.tgt = 0; if ((this.f + u.id) % 6 || u.en < 1) return false; let b = null, bs = 0; this.near(u.x, u.y, 40 + ext, e => { if (e === u || !this.validT('heal', u, e)) return; const s = (1 - e.hp / e.d.hp) * 200 - this.gap(u, e) * .5 + 100; if (s > bs) { bs = s; b = e; } }); if (!b) return false; u.tgt = b.id; t = b; } if (u.en < 1) return false; if (this.gap(u, t) > 20) { if (!ext) return false; this.go(u, t.x, t.y, 3); } else this.heal(u, t); return true; }
  heal(u, t) { if (t.hp >= t.d.hp || u.en < 1) { u.tgt = 0; if (u.ord.t === 'cast') this.next(u); return; } if (this.f % 3 === 0) { t.hp = Math.min(t.d.hp, t.hp + 2); u.en -= 1; u.act = this.f; if (this.f % 9 === 0) this.ev.push({ t: 'heal', x: t.x, y: t.y }); } }
  mine(u) { if (u.pop) { const t = this.by.get(u.tgt); if (!t || t.gone || t.air || --u.pop <= 0) { this.boomMine(u); return; } const dx = t.x - u.x, dy = t.y - u.y, l = sq(dx * dx + dy * dy); if (l < 14 + t.d.r) return this.boomMine(u); u.x += dx / l * 13; u.y += dy / l * 13; return; } if (u.arm > this.f || (this.f + u.id) % 6) return; let b = null, bd = 100 * 100; this.near(u.x, u.y, 100, e => { if (e.tm === u.tm || e.b || e.air || e.bur || e.d.f.hover || e.d.f.larva || e.d.f.egg || e.d.f.mine || e.s.stas > this.f) return; const q = this.d2(e.x, e.y, u.x, u.y); if (q < bd && (!this.hidden(e) || e.det)) { bd = q; b = e; } }); if (b) { u.tgt = b.id; u.pop = 40; this.ev.push({ t: 'pop', x: u.x, y: u.y }); } }
  boomMine(u) { this.ev.push({ t: 'boom', x: u.x, y: u.y, s: 2 }); u.pop = 0; const own = u.own; u.hid = 1; this.splash(u.x, u.y, [50, 75, 100], 125, 'e', u, own, { ff: 1, air: 0 }); u.gone = 1; }
  bee(u) { if (u.hid) return; const h = this.by.get(u.home); if (!h || h.gone) return this.kill(u, null); const t = this.by.get(u.tgt), ok = t && !t.gone && !t.hid && this.d2(t.x, t.y, h.x, h.y) < 430 * 430 && h.tgt === t.id; if (!ok) { const dx = h.x - u.x, dy = h.y - u.y, l = sq(dx * dx + dy * dy); if (l < 16) { u.hid = 1; u.sh = u.d.sh; return; } u.vx = dx / l * Math.min(l, 12); u.vy = dy / l * Math.min(l, 12); u.fx = dx / l; u.fy = dy / l; u.mov = this.f; return; } const dx = t.x - u.x, dy = t.y - u.y, l = sq(dx * dx + dy * dy) || 1; if (l < 46 && !u.away) u.away = 1; if (l > 90) u.away = 0; let ax = dx / l, ay = dy / l; if (u.away) { ax = u.fx + ay * .12; ay = u.fy - dx / l * .12; const q = sq(ax * ax + ay * ay) || 1; ax /= q; ay /= q; } u.vx += (ax * 9 - u.vx) * .3; u.vy += (ay * 9 - u.vy) * .3; u.fx = ax; u.fy = ay; u.mov = this.f; if (u.cd <= 0 && l < 90) { const w = u.d.w.g, fx = u.fx, fy = u.fy; this.fire(u, t, w); u.fx = fx; u.fy = fy; } }

  // ---------------------------------------------------------------- 일꾼
  mains(u) { let b = null, bd = BIG; for (const e of this.es) if (e.b && e.own === u.own && e.d.f.drop && e.done | !!e.mor && !e.lift && !e.gone) { const q = this.d2(e.x, e.y, u.x, u.y); if (q < bd) { bd = q; b = e; } } return b; }
  gather(u, o) {
    let r = this.res[o.r]; if (u.cg && !o.st) { o.t = 'return'; o.back = o.r; return; }
    if (r && r.k === 'g') { const g = this.by.get(r.gb); if (!g || !g.done || g.own !== u.own) { const m = this.closeM(u, u.x, u.y); if (m && !g) { o.r = m.i; } else if (g && g.own === u.own) { if (this.gap(u, g) > 20) this.go(u, g.x, g.y, 4, this.rect(g)); } else this.next(u); return; }
      if (o.st) { if (--u.mt <= 0) { u.hid = 0; o.st = 0; r.busy = 0; const n = r.amt > 0 ? Math.min(8, r.amt) : 2; r.amt = Math.max(0, r.amt - 8); u.cg = { k: 'g', n }; u.x = u.px = g.x + (u.x > g.x ? 1 : -1) * 20; u.y = u.py = g.y + 38; const s = this.spot(u.x, u.y); u.x = u.px = s[0]; u.y = u.py = s[1]; } return; }
      if (this.gap(u, g) > 5) { this.go(u, g.x, g.y, 2, this.rect(g)); return; } if (r.busy && this.by.has(r.busy)) return; r.busy = u.id; o.st = 1; u.mt = 50; u.hid = 2; return; }
    if (!r || r.amt <= 0) { const m = this.closeM(u, r ? r.px : u.x, r ? r.py : u.y); if (m) o.r = m.i; else this.next(u); o.st = 0; return; }
    if (o.st) { u.act = this.f; u.wk = this.f; if (--u.mt <= 0) { o.st = 0; r.busy = 0; const n = Math.min(8, r.amt); r.amt -= n; u.cg = { k: 'm', n }; if (r.amt <= 0) { this.setOcc(r.x, r.y, r.w, r.h, 0); this.ev.push({ t: 'mout', x: r.px, y: r.py }); } } return; }
    const dx = Math.max(0, Math.abs(u.x - r.px) - 32), dy = Math.max(0, Math.abs(u.y - r.py) - 16), g = sq(dx * dx + dy * dy) - u.d.r;
    if (g > 4) { if (g < 60 && r.busy && r.busy !== u.id && this.by.has(r.busy) && !o.w) { const m = this.closeM(u, r.px, r.py, 1); if (m) { o.r = m.i; return; } o.w = 1; } this.go(u, r.px, r.py, 2, { id: 'r' + r.i, tx: r.x, ty: r.y, w: r.w, h: r.h }); return; }
    if (r.busy && r.busy !== u.id) { const e = this.by.get(r.busy); if (e && !e.gone && e.ord.t === 'gather' && e.ord.st) { const m = this.f % 10 === 0 && this.closeM(u, r.px, r.py, 1); if (m) o.r = m.i; return; } } r.busy = u.id; o.st = 1; o.w = 0; u.mt = 100; const l = sq(this.d2(r.px, r.py, u.x, u.y)) || 1; u.fx = (r.px - u.x) / l; u.fy = (r.py - u.y) / l;
  }
  closeM(u, x, y, freeOnly) { let b = null, bd = freeOnly ? 260 * 260 : 480 * 480; for (const r of this.res) if (r.k === 'm' && r.amt > 0 && !(freeOnly && r.busy && this.by.has(r.busy))) { const q = this.d2(r.px, r.py, x, y); if (q < bd) { bd = q; b = r; } } return b; }
  bring(u) { const o = u.ord; if (!u.cg) { o.t = 'gather'; o.st = 0; if (o.back == null) { const m = this.closeM(u, u.x, u.y); if (!m) return this.next(u); o.r = m.i; } else o.r = o.back; return; } const h = (this.f + u.id) % 24 === 0 || !u.hm ? this.mains(u) : this.by.get(u.hm); if (!h || h.gone || h.lift) { u.hm = 0; if (!h) return; } u.hm = h.id; if (this.gap(u, h) > 5) { this.go(u, h.x, h.y, 2, this.rect(h)); return; } const p = this.pl[u.own], n = u.cg.n * p.boost; if (u.cg.k === 'm') { p.m += Math.round(n); p.st.m += u.cg.n; } else { p.g += Math.round(n); p.st.g += u.cg.n; } u.cg = null; u.wt = 0; u.stl = 14; if (u.q.length) return this.next(u); o.t = 'gather'; o.st = 0; if (o.back != null) o.r = o.back; else { const m = this.closeM(u, u.x, u.y); if (m) o.r = m.i; else this.next(u); } }
  construct(u, o) {
    const p = this.pl[u.own];
    if (o.st === 2) { const b = this.by.get(o.bid); if (!b || b.done || b.gone) return this.next(u); u.act = this.f; u.wk = this.f; if (this.f % 40 === 0) { u.ox = (this.rnd() - .5) * b.d.w * 28; u.oy = b.d.h * 12 + this.rnd() * 10; } if (u.ox != null) { const dx = b.x + u.ox - u.x, dy = b.y + u.oy - u.y, l = sq(dx * dx + dy * dy); if (l > 3) { u.x += dx / l * 2; u.y += dy / l * 2; } u.fy = -1; u.fx = 0; } return; }
    if (o.bid) { const b = this.by.get(o.bid); if (!b || b.done || b.wk && this.by.has(b.wk) && b.wk !== u.id) return this.next(u); if (this.gap(u, b) > 6) { this.go(u, b.x, b.y, 2, this.rect(b)); if (this.jam(u, o)) this.next(u); return; } b.wk = u.id; o.st = 2; return; }
    const d = B[o.b], x = (o.x + d.w / 2) * T, y = (o.y + d.h / 2) * T, near = d.race === 'F' ? 60 : 10, rect = d.f.gas ? { id: 'g' + o.x + ',' + o.y, tx: o.x, ty: o.y, w: d.w, h: d.h } : null, dx = Math.max(0, Math.abs(u.x - x) - d.w * 16), dy = Math.max(0, Math.abs(u.y - y) - d.h * 16);
    if (dx * dx + dy * dy > near * near) { this.go(u, x, y, 2, rect); if (this.jam(u, o)) this.next(u); return; } if (!this.hasReq(p, d.req)) { this.say(p, 'req'); return this.next(u); } const e = this.why(p, o.b, o.x, o.y, u); if (e) { this.say(p, e); return this.next(u); } if (p.m < d.m || p.g < d.g) { this.say(p, p.m < d.m ? 'm' : 'g'); return this.next(u); } p.m -= d.m; p.g -= d.g; const b = this.addB(p, o.b, o.x, o.y); this.ev.push({ t: 'place', x, y, p: u.own, race: d.race }); if (d.race === 'P') { this.drop(u); u.gone = 1; } else if (d.race === 'I') { b.wk = u.id; o.bid = b.id; o.st = 2; } else this.next(u); this.shove(b); if (d.race === 'F' && u.ord.t === 'idle') { const m = this.closeM(u, u.x, u.y); if (m) u.ord = { t: 'gather', r: m.i }; }
  }
  repair(u, o) { const t = this.by.get(o.to), p = this.pl[u.own]; if (!t || t.gone || t.hp >= t.d.hp || !(t.b ? t.d.race === 'I' : t.d.f.mech) || t.b && !t.done || t.tm !== u.tm) return this.next(u); if (this.gap(u, t) > 8) { this.go(u, t.x, t.y, 2, t.b && !t.lift ? this.rect(t) : null); return; } const T0 = t.d.t || 600; o.c = (o.c || 0) + t.d.m * .3 / T0; if (o.c >= 1) { if (p.m < 1) return; p.m -= 1; o.c -= 1; } t.hp = Math.min(t.d.hp, t.hp + t.d.hp * .9 / T0); u.act = this.f; u.wk = this.f; }
  // 어긋남 검사용 요약값
  sum() { let h = this.f; for (const e of this.es) h = Math.imul(h ^ (e.id + e.x * 16 | 0) ^ (e.y * 16 | 0) << 7 ^ (e.hp * 4 | 0) << 14, 16777619); for (const p of this.pl) h = Math.imul(h ^ p.m ^ p.g << 10, 16777619); return h >>> 0; }
}
const f0 = (a, n) => a % n === 0;
