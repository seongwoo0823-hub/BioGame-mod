// 셀 팩토리 규칙 (화면과 분리된 순수 로직 — node 에서도 돌아감)
//   좌표: 칸 가운데가 정수 (x, z). 칸 하나는 [x-0.5, x+0.5]
import { MAP, SPAWN, ITEMS, RECIPES, RULE as R } from './data.js';

let uid = 1;
export const mk = (kind, o = {}) => ({ id: uid++, kind, ...o });
const newPlate = (dirty = false, n = 1) => mk('plate', { dirty, n, food: null });
const COUNTERISH = 'CKX';          // 물건을 올려 둘 수 있는 칸
const FOODS = ['glucose', 'pyruvate', 'oxygen', 'spoiled'];

export class Game {
  constructor(opt = {}) { this.rand = opt.rand || Math.random; this.reset(opt.players || 2); }

  reset(np = 2) {
    this.W = MAP[0].length; this.H = MAP.length; this.tiles = [];
    for (let z = 0; z < this.H; z++) for (let x = 0; x < this.W; x++) {
      const ch = MAP[z][x], t = { x, z, ch, solid: ch !== '.', item: null, prog: 0, fire: 0 };
      if (ch === 'R') t.r = { pyr: false, oxy: false, state: 'idle', t: 0, fired: false };
      if (ch === 'S' || ch === 'B') t.dirty = 0;
      if (ch === 'P') { t.clean = R.startPlates; this.rack = t; }
      if (ch === 'B') this.ret = t;
      if (ch === 'X') t.item = mk('spray');
      this.tiles.push(t);
    }
    this.players = SPAWN.slice(0, np).map(([x, z], i) => ({ i, x, z, vx: 0, vz: 0, dx: 0, dz: 1, hold: null, dashT: 0, dashCD: 0, working: false, spraying: false, walk: 0 }));
    this.floor = [];            // 바닥에 떨어진 것 · 날아가는 것 {item, x, z, vx, vz, t, fly, by}
    this.orders = []; this.returns = []; this.events = [];
    this.score = 0; this.combo = 0; this.delivered = 0; this.failed = 0; this.tips = 0;
    this.time = R.roundTime; this.cd = R.countdown; this.over = false; this.nextOrder = R.orderEvery; this.fireT = 0;
    this.addOrder('pyruvate'); this.addOrder('atp');
  }
  tile(x, z) { return x < 0 || z < 0 || x >= this.W || z >= this.H ? null : this.tiles[z * this.W + x]; }
  solid(x, z) { const t = this.tile(x, z); return !t || t.solid; }
  ev(type, o = {}) { this.events.push({ type, ...o }); }

  // ---------- 주문
  addOrder(r) {
    if (!r) r = this.rand() < 0.38 ? 'pyruvate' : 'atp';
    const T = RECIPES[r].time; this.orders.push({ id: uid++, r, t: T, total: T }); this.ev('order', { r });
  }

  // ---------- 한 걸음
  //  inputs[i] = {mx, mz, grab(누른 순간), work(누르고 있음), workPress(누른 순간), dash(누른 순간)}
  step(dt, inputs = []) {
    if (this.over) return;
    if (this.cd > 0) { const c = Math.ceil(this.cd); this.cd -= dt; if (Math.ceil(this.cd) !== c) this.ev(this.cd <= 0 ? 'go' : 'count', { n: Math.ceil(this.cd) }); return; }
    const before = this.time;
    this.time -= dt;
    if (before > 30 && this.time <= 30) this.ev('hurry');
    if (this.time <= 0) { this.time = 0; this.over = true; this.ev('end'); return; }
    this.players.forEach((p, i) => this.movePlayer(p, inputs[i] || {}, dt));
    this.separate();
    this.players.forEach((p, i) => { const k = inputs[i] || {}; if (k.grab) this.grab(p); this.work(p, k, dt); });
    this.updateStations(dt); this.updateFloor(dt); this.updateOrders(dt);
  }

  movePlayer(p, k, dt) {
    let mx = k.mx || 0, mz = k.mz || 0; const m = Math.hypot(mx, mz);
    if (m > 1) { mx /= m; mz /= m; }
    if (m > 0.2) { const l = Math.hypot(mx, mz); p.dx = mx / l; p.dz = mz / l; }
    p.dashCD = Math.max(0, p.dashCD - dt);
    if (k.dash && p.dashCD <= 0) { p.dashT = R.dashTime; p.dashCD = R.dashCool; this.ev('dash', { p: p.i }); }
    if (p.dashT > 0) { p.dashT -= dt; p.vx = p.dx * R.dashSpeed; p.vz = p.dz * R.dashSpeed; }
    else {
      const tx = mx * R.speed, tz = mz * R.speed, a = R.accel * dt;
      p.vx += Math.max(-a, Math.min(a, tx - p.vx)); p.vz += Math.max(-a, Math.min(a, tz - p.vz));
    }
    p.x += p.vx * dt; p.z += p.vz * dt;
    this.collide(p);
    p.walk += Math.hypot(p.vx, p.vz) * dt;
  }
  collide(p) {   // 둥근 몸 vs 막힌 칸 (가까운 점에서 밀어내기)
    const r = R.radius;
    for (let it = 0; it < 2; it++) {
      const cx = Math.round(p.x), cz = Math.round(p.z);
      for (let z = cz - 1; z <= cz + 1; z++) for (let x = cx - 1; x <= cx + 1; x++) {
        if (!this.solid(x, z)) continue;
        const nx = Math.max(x - 0.5, Math.min(x + 0.5, p.x)), nz = Math.max(z - 0.5, Math.min(z + 0.5, p.z));
        let ddx = p.x - nx, ddz = p.z - nz, d = Math.hypot(ddx, ddz);
        if (d >= r) continue;
        if (d < 1e-6) { ddx = p.x - x; ddz = p.z - z; d = Math.hypot(ddx, ddz) || 1; p.x = x + ddx / d * (0.5 + r); p.z = z + ddz / d * (0.5 + r); continue; }
        p.x += ddx / d * (r - d); p.z += ddz / d * (r - d);
        if (Math.abs(ddx) > Math.abs(ddz)) p.vx = 0; else p.vz = 0;
      }
    }
  }
  separate() {
    const P = this.players, r2 = R.radius * 2;
    for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
      const a = P[i], b = P[j], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
      if (d >= r2 || d < 1e-6) continue;
      const k = (r2 - d) / 2 / d; a.x -= dx * k; a.z -= dz * k; b.x += dx * k; b.z += dz * k;
      this.collide(a); this.collide(b);
    }
  }

  // 바라보는 앞 칸 (막힌 칸만)
  target(p) {
    const t = this.tile(Math.round(p.x + p.dx * R.reach), Math.round(p.z + p.dz * R.reach));
    if (t && t.solid) return t;
    const hx = Math.abs(p.dx) >= Math.abs(p.dz), sx = hx ? Math.sign(p.dx) : 0, sz = hx ? 0 : Math.sign(p.dz);
    const t2 = this.tile(Math.round(p.x) + sx, Math.round(p.z) + sz);
    if (t2 && t2.solid && Math.hypot(t2.x - p.x, t2.z - p.z) < 1.15) return t2;
    return null;
  }
  floorNear(p) {
    const fx = p.x + p.dx * 0.5, fz = p.z + p.dz * 0.5; let best = null, bd = 0.65;
    for (const f of this.floor) if (!f.fly) { const d = Math.hypot(f.x - fx, f.z - fz); if (d < bd) { bd = d; best = f; } }
    return best;
  }

  // ---------- 집기 / 놓기
  grab(p) {
    const t = this.target(p);
    if (t) { if (t.fire > 0) { this.ev('blocked', { x: t.x, z: t.z }); return; } this.useTile(p, t); return; }
    const f = this.floorNear(p);
    if (f && !p.hold) { p.hold = f.item; this.floor.splice(this.floor.indexOf(f), 1); this.ev('pick', { p: p.i }); return; }
    if (p.hold) {   // 바닥에 내려놓기
      let x = p.x + p.dx * 0.45, z = p.z + p.dz * 0.45; if (this.solid(Math.round(x), Math.round(z))) { x = p.x; z = p.z; }
      this.floor.push({ item: p.hold, x, z, vx: 0, vz: 0, t: 0, fly: false }); p.hold = null; this.ev('drop', { p: p.i });
    }
  }
  useTile(p, t) {
    const h = p.hold, at = { x: t.x, z: t.z, p: p.i };
    switch (t.ch) {
      case 'G': case 'O':
        if (!h) { p.hold = mk(t.ch === 'G' ? 'glucose' : 'oxygen'); this.ev('pick', at); }
        return;
      case 'R': return this.useReactor(p, t);
      case 'D':
        if (h && h.kind === 'plate' && h.food && !h.dirty) this.deliver(p, t);
        else if (h) this.ev('wrong', at);
        return;
      case 'S':
        if (h && h.kind === 'plate' && h.dirty) { t.dirty += h.n; p.hold = null; this.ev('drop', at); }
        return;
      case 'P':
        if (!h && this.rack.clean > 0) { this.rack.clean--; p.hold = newPlate(); this.ev('pick', at); }
        else if (h && h.kind === 'plate' && !h.dirty && !h.food) { this.rack.clean++; p.hold = null; this.ev('drop', at); }
        return;
      case 'B':
        if (!h && t.dirty > 0) { p.hold = newPlate(true, t.dirty); t.dirty = 0; this.ev('pick', at); }
        return;
      case 'T':
        if (h && FOODS.includes(h.kind)) { p.hold = null; this.ev('trash', at); }
        else if (h && h.kind === 'plate' && h.food) { h.food = null; this.ev('trash', at); }
        return;
    }
    if (!COUNTERISH.includes(t.ch)) return;
    // 작업대: 놓기 · 집기 · 접시에 담기
    if (h && !t.item) { t.item = h; p.hold = null; t.prog = 0; this.ev('drop', at); return; }
    if (!h && t.item) { p.hold = t.item; t.item = null; t.prog = 0; this.ev('pick', at); return; }
    if (h && t.item) {
      if (this.plateTakes(h, t.item)) { h.food = t.item.kind; t.item = null; this.ev('plate', at); }
      else if (this.plateTakes(t.item, h)) { t.item.food = h.kind; p.hold = null; this.ev('plate', at); }
    }
  }
  plateTakes(plate, item) { return plate.kind === 'plate' && !plate.dirty && !plate.food && plate.n === 1 && item.kind === 'pyruvate'; }

  useReactor(p, t) {
    const r = t.r, h = p.hold, at = { x: t.x, z: t.z, p: p.i };
    if (h && r.state === 'idle' && ((h.kind === 'pyruvate' && !r.pyr) || (h.kind === 'oxygen' && !r.oxy))) {
      r[h.kind === 'pyruvate' ? 'pyr' : 'oxy'] = true; p.hold = null; this.ev('add', at);
      if (r.pyr && r.oxy) { r.state = 'cook'; r.t = 0; this.ev('cookStart', at); }
      return;
    }
    if (h && h.kind === 'plate' && !h.dirty && !h.food && h.n === 1 && r.state === 'done') { h.food = 'atp'; this.resetReactor(r); this.ev('plate', at); return; }
    if (!h && r.state === 'burnt') { p.hold = mk('spoiled'); this.resetReactor(r); this.ev('pick', at); return; }
    if (!h && r.state === 'idle' && (r.pyr || r.oxy)) { p.hold = mk(r.oxy ? 'oxygen' : 'pyruvate'); r[r.oxy ? 'oxy' : 'pyr'] = false; this.ev('pick', at); return; }
    if (h) this.ev('wrong', at);
  }
  resetReactor(r) { r.pyr = r.oxy = false; r.state = 'idle'; r.t = 0; r.fired = false; }

  // ---------- 작업 (누르고 있기) · 던지기 · 소독
  work(p, k, dt) {
    p.working = false; p.spraying = false;
    const h = p.hold;
    if (h && h.kind === 'spray') { if (k.work) { p.spraying = true; this.spray(p, dt); } return; }
    const t = this.target(p);
    if (!h && k.work && t && !t.fire) {
      if (t.ch === 'K' && t.item && t.item.kind === 'glucose') {
        p.working = true; t.prog += dt / R.chopTime;
        if (t.prog >= 1) { t.item = mk('pyruvate'); t.prog = 0; this.ev('chopped', { x: t.x, z: t.z }); }
        return;
      }
      if (t.ch === 'S' && t.dirty > 0) {
        p.working = true; t.prog += dt / R.washTime;
        if (t.prog >= 1) { t.dirty--; t.prog = 0; this.rack.clean++; this.ev('washed', { x: t.x, z: t.z }); }
        return;
      }
    }
    if (k.workPress && h && ITEMS[h.kind].throwable) {
      this.floor.push({ item: h, x: p.x + p.dx * 0.35, z: p.z + p.dz * 0.35, vx: p.dx * R.throwSpeed, vz: p.dz * R.throwSpeed, t: 0, fly: true, by: p.i });
      p.hold = null; this.ev('throw', { p: p.i });
    }
  }
  spray(p, dt) {
    for (const t of this.tiles) {
      if (!t.fire) continue;
      const dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz);
      if (d > R.sprayRange || (d > 0.6 && (dx * p.dx + dz * p.dz) / d < 0.55)) continue;
      t.fire = Math.max(0, t.fire - R.sprayRate * dt);
      if (!t.fire) this.ev('fireOut', { x: t.x, z: t.z });
    }
  }

  // ---------- 반응기 · 오염 · 접시 반납
  updateStations(dt) {
    for (const t of this.tiles) {
      if (!t.r) continue;
      const r = t.r;
      if (r.state === 'cook') { r.t += dt; if (r.t >= R.cookTime) { r.state = 'done'; r.t = 0; this.ev('cooked', { x: t.x, z: t.z }); } }
      else if (r.state === 'done') {
        const w = r.t > R.warnTime; r.t += dt;
        if (!w && r.t > R.warnTime) this.ev('warn', { x: t.x, z: t.z });
        if (r.t >= R.burnTime) { r.state = 'burnt'; r.t = 0; this.ev('burnt', { x: t.x, z: t.z }); }
      } else if (r.state === 'burnt') { r.t += dt; if (r.t > R.fireDelay && !r.fired) { r.fired = true; this.ignite(t); } }
    }
    // 오염이 옆 칸으로 번짐
    this.fireT += dt;
    if (this.fireT >= R.fireSpreadEvery) {
      this.fireT = 0;
      const burning = this.tiles.filter(t => t.fire > 0);
      for (const t of burning) for (const [ox, oz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const n = this.tile(t.x + ox, t.z + oz);
        if (n && n.solid && !n.fire && !'DTGO'.includes(n.ch) && this.rand() < R.fireSpreadChance) this.ignite(n);
      }
    }
    for (const t of this.tiles) if (t.fire > 0) {   // 오염된 칸 위의 재료는 상함
      if (t.item && ['glucose', 'pyruvate', 'oxygen'].includes(t.item.kind)) t.item = mk('spoiled');
      if (t.item && t.item.kind === 'plate' && t.item.food && t.item.food !== 'spoiled') t.item.food = 'spoiled';
      if (t.r && (t.r.state === 'cook' || t.r.state === 'done')) { t.r.state = 'burnt'; t.r.t = 0; t.r.fired = true; }
    }
    for (let i = this.returns.length - 1; i >= 0; i--) { this.returns[i] -= dt; if (this.returns[i] <= 0) { this.returns.splice(i, 1); this.ret.dirty++; this.ev('plateBack', { x: this.ret.x, z: this.ret.z }); } }
  }
  ignite(t) { t.fire = 1; this.ev('fire', { x: t.x, z: t.z }); }

  // ---------- 날아가는 것
  updateFloor(dt) {
    for (let i = this.floor.length - 1; i >= 0; i--) {
      const f = this.floor[i]; if (!f.fly) continue;
      const px = f.x, pz = f.z; f.t += dt; f.x += f.vx * dt; f.z += f.vz * dt;
      const q = this.players.find(q => q.i !== f.by && !q.hold && Math.hypot(q.x - f.x, q.z - f.z) < 0.6);
      if (q) { q.hold = f.item; this.floor.splice(i, 1); this.ev('catch', { p: q.i }); continue; }
      const t = this.tile(Math.round(f.x), Math.round(f.z));
      if (!t || t.solid) {
        if (t && !t.fire && t.r && t.r.state === 'idle' && ((f.item.kind === 'pyruvate' && !t.r.pyr) || (f.item.kind === 'oxygen' && !t.r.oxy))) {
          t.r[f.item.kind === 'pyruvate' ? 'pyr' : 'oxy'] = true; this.floor.splice(i, 1); this.ev('add', { x: t.x, z: t.z });
          if (t.r.pyr && t.r.oxy) { t.r.state = 'cook'; t.r.t = 0; this.ev('cookStart', { x: t.x, z: t.z }); }
          continue;
        }
        if (t && !t.fire && COUNTERISH.includes(t.ch) && !t.item) { t.item = f.item; t.prog = 0; this.floor.splice(i, 1); this.ev('land', { x: t.x, z: t.z }); continue; }
        f.x = px; f.z = pz; f.fly = false; this.ev('land', { x: f.x, z: f.z }); continue;
      }
      if (f.t >= R.throwTime) { f.fly = false; this.ev('land', { x: f.x, z: f.z }); }
    }
  }

  // ---------- 납품 · 주문 시간
  deliver(p, t) {
    const food = p.hold.food, idx = this.orders.findIndex(o => o.r === food);
    if (idx < 0) { this.ev('wrong', { x: t.x, z: t.z }); return; }
    const o = this.orders[idx], tip = Math.ceil(R.tipMax * o.t / o.total);
    this.combo = idx === 0 ? Math.min(R.comboMax, this.combo + 1) : 0;
    const pts = RECIPES[o.r].pts + tip * Math.max(1, this.combo);
    this.score += pts; this.tips += tip * Math.max(1, this.combo); this.delivered++;
    this.orders.splice(idx, 1); p.hold = null; this.returns.push(R.plateReturn);
    this.ev('deliver', { x: t.x, z: t.z, pts, tip, combo: this.combo, r: o.r });
    if (!this.orders.length) this.nextOrder = Math.min(this.nextOrder, 1.5);
  }
  updateOrders(dt) {
    for (let i = this.orders.length - 1; i >= 0; i--) {
      const o = this.orders[i]; o.t -= dt;
      if (o.t <= 0) { this.orders.splice(i, 1); this.score = Math.max(0, this.score - R.failPenalty); this.combo = 0; this.failed++; this.ev('fail', { r: o.r }); }
    }
    this.nextOrder -= dt;
    if (this.nextOrder <= 0 && this.orders.length < R.maxOrders) { this.addOrder(); this.nextOrder = R.orderEvery; }
    if (!this.orders.length && this.nextOrder > 2) this.nextOrder = 2;
  }
  stars() { return R.stars.filter(s => this.score >= s).length; }
}
