// 셀 팩토리 규칙 (화면과 분리된 순수 로직 — node 에서도 돌아감)
//   좌표: 칸 가운데가 정수 (x, z). 칸 하나는 [x-0.5, x+0.5]
import { ITEMS, RECIPES, RULE as R, LEVELS, BOX, WORK, COOK, CONV, FLOW, PLATEABLE, BLOODS } from './data.js';

let uid = 1;
export const mk = (kind, o = {}) => ({ id: uid++, kind, ...o });
const newPlate = (dirty = false, n = 1) => mk('plate', { dirty, n, food: null });
const NOT_FOOD = ['plate', 'spray', 'vaccine'];
const SPOILS = k => !NOT_FOOD.includes(k) && k !== 'spoiled';

export class Game {
  constructor(opt = {}) {
    this.rand = opt.rand || Math.random;
    this.level = typeof opt.level === 'object' ? opt.level : LEVELS.find(l => l.id === opt.level) || LEVELS[1];
    this.reset(opt.players || 2);
  }

  reset(np = 2) {
    const L = this.level, MAP = L.map;
    this.W = MAP[0].length; this.H = MAP.length; this.tiles = []; this.portals = []; this.flowN = 0;
    for (let z = 0; z < this.H; z++) for (let x = 0; x < this.W; x++) {
      const ch = MAP[z][x], t = { x, z, ch, solid: !'.→←↑↓@_|*'.includes(ch), item: null, prog: 0, fire: 0 };
      if (COOK[ch]) t.r = { have: {}, state: 'idle', t: 0, fired: false };
      if (ch === 'S' || ch === 'B') t.dirty = 0;
      if (ch === 'P') { this.rack = t; this.rack.clean = R.startPlates; }
      if (ch === 'B') this.ret = t;
      if (ch === 'X') t.item = mk('spray');
      if (CONV[ch]) { t.conv = CONV[ch]; t.cp = 0; }
      if (FLOW[ch]) { t.flow = FLOW[ch]; this.flowN++; }
      if (ch === '@') this.portals.push(t);
      if (ch === '_') t.pit = true;
      if (ch === '|') t.split = true;
      if (ch === '*') t.hole = true;
      this.tiles.push(t);
    }
    for (let i = 0; i + 1 < this.portals.length; i += 2) { this.portals[i].pair = this.portals[i + 1]; this.portals[i + 1].pair = this.portals[i]; }
    this.rafts = (L.rafts || []).map(r => { const hz = r.z != null; return { hz, line: hz ? r.z : r.x, a: r.a, b: r.b, p: r.a, dir: 1, wait: 0.5, x: hz ? r.a : r.x, z: hz ? r.z : r.a, dx: 0, dz: 0 }; });
    this.players = this.spawns(np).map(([x, z], i) => ({ i, x, z, vx: 0, vz: 0, dx: 0, dz: 1, hold: null, dashT: 0, dashCD: 0, working: false, spraying: false, walk: 0, portalLock: false, onRaft: null }));
    this.floor = [];            // 바닥에 떨어진 것 · 날아가는 것 {item, x, z, vx, vz, t, fly, by}
    this.orders = []; this.returns = []; this.events = []; this.viruses = [];
    this.score = 0; this.combo = 0; this.delivered = 0; this.failed = 0; this.tips = 0; this.kills = 0;
    this.roundTime = L.time || R.roundTime;
    this.time = this.roundTime; this.cd = R.countdown; this.over = false; this.nextOrder = L.orderEvery || R.orderEvery; this.fireT = 0;
    this.light = true; this.lightT = R.lightOn;
    this.virusT = L.virus ? L.virus.every * 0.7 : 0;
    this.divided = false; this.divWarned = false;
    this.recipeKeys = Object.keys(L.recipes);
    for (const r of L.first || []) this.addOrder(r);
  }
  // 판의 출발 자리 + 모자라면 가까운 빈 바닥 (3~4명)
  spawns(np) {
    const base = (this.level.spawn || [[2, 1], [10, 7]]).slice(0, np), used = new Set(base.map(([x, z]) => x + ',' + z));
    for (let k = 0; base.length < np && k < 2; k++) {
      const [sx, sz] = this.level.spawn[k % this.level.spawn.length], q = [[sx, sz]], seen = new Set([sx + ',' + sz]);
      while (q.length) { const [x, z] = q.shift(), key = x + ',' + z, t = this.tile(x, z);
        if (t && !t.solid && !t.pit && !t.flow && !t.split && !used.has(key) && Math.abs(x - sx) + Math.abs(z - sz) >= 2) { base.push([x, z]); used.add(key); break; }
        for (const [ox, oz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = this.tile(x + ox, z + oz), nk = (x + ox) + ',' + (z + oz); if (n && !n.solid && !seen.has(nk)) { seen.add(nk); q.push([x + ox, z + oz]); } } }
    }
    while (base.length < np) base.push(base[0]);
    return base;
  }
  tile(x, z) { return x < 0 || z < 0 || x >= this.W || z >= this.H ? null : this.tiles[z * this.W + x]; }
  solid(x, z) { const t = this.tile(x, z); return !t || t.solid; }
  // 걸어서 못 들어가는 칸 (막힌 칸 + 뗏목이 없는 혈류)
  block(x, z) { const t = this.tile(x, z); if (!t) return true; if (t.solid) return true; return !!t.pit && !this.raftOver(t); }
  raftOver(t) { return this.rafts.find(r => (r.hz ? r.line === t.z && Math.abs(r.p - t.x) < 0.5 : r.line === t.x && Math.abs(r.p - t.z) < 0.5)); }
  ev(type, o = {}) { this.events.push({ type, ...o }); }

  // ---------- 주문
  addOrder(r) {
    if (!r) {
      const L = this.level.recipes, keys = this.recipeKeys; let tot = 0; for (const k of keys) tot += L[k];
      let u = this.rand() * tot; r = keys[keys.length - 1];
      for (const k of keys) { u -= L[k]; if (u <= 0) { r = k; break; } }
    }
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
    this.updateDevices(dt);
    this.players.forEach((p, i) => this.movePlayer(p, inputs[i] || {}, dt));
    this.separate();
    this.players.forEach(p => this.afterMove(p, dt));
    this.players.forEach((p, i) => { const k = inputs[i] || {}; if (k.grab) this.grab(p); this.work(p, k, dt); });
    this.updateStations(dt); this.updateFloor(dt); this.updateViruses(dt); this.updateOrders(dt);
  }

  // ---------- 맵 장치: 빛 · 뗏목 · 분열 · 컨베이어
  updateDevices(dt) {
    const L = this.level;
    if (L.light) { this.lightT -= dt; if (this.lightT <= 0) { this.light = !this.light; this.lightT = this.light ? R.lightOn : R.lightOff; this.ev(this.light ? 'lightOn' : 'lightOff'); } }
    for (const r of this.rafts) {
      const ox = r.x, oz = r.z;
      if (r.wait > 0) r.wait -= dt;
      else { r.p += r.dir * R.raftSpeed * dt; if (r.p >= r.b) { r.p = r.b; r.dir = -1; r.wait = R.raftWait; } else if (r.p <= r.a) { r.p = r.a; r.dir = 1; r.wait = R.raftWait; } }
      if (r.hz) { r.x = r.p; r.z = r.line; } else { r.x = r.line; r.z = r.p; }
      r.dx = r.x - ox; r.dz = r.z - oz;
      for (const p of this.players) if (p.onRaft === r) { p.x += r.dx; p.z += r.dz; }
    }
    if (L.division && !this.divided) {
      const at = this.roundTime * (1 - L.division);
      if (!this.divWarned && this.roundTime - this.time >= at - R.divisionWarn) { this.divWarned = true; this.ev('divWarn'); }
      if (this.roundTime - this.time >= at) {
        this.divided = true;
        for (const t of this.tiles) if (t.split) { t.solid = true; t.ch = 'C'; }
        for (let i = this.floor.length - 1; i >= 0; i--) { const f = this.floor[i], t = this.tile(Math.round(f.x), Math.round(f.z)); if (t && t.split && !f.fly) { if (!t.item) t.item = f.item; this.floor.splice(i, 1); } }
        for (const p of this.players) { const t = this.tile(Math.round(p.x), Math.round(p.z)); if (t && t.split) { p.x += (p.x >= t.x ? 1 : -1) * 0.9; this.collide(p); } }
        this.ev('divide');
      }
    }
    // 컨베이어: 물건을 화살표 쪽으로 한 칸씩
    for (const t of this.tiles) {
      if (!t.conv || !t.item || t.fire) { if (t.conv) t.cp = 0; continue; }
      const n = this.tile(t.x + t.conv[0], t.z + t.conv[1]);
      const ok = n && !n.fire && !n.item && (n.conv || 'CX'.includes(n.ch));
      if (!ok) { t.cp = Math.min(t.cp + dt / R.convTime, 0.98); continue; }
      t.cp += dt / R.convTime;
      if (t.cp >= 1) { n.item = t.item; n.cp = 0; n.prog = 0; t.item = null; t.cp = 0; }
    }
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
    const ft = this.tile(Math.round(p.x), Math.round(p.z));
    if (ft && ft.flow) { p.x += ft.flow[0] * R.flowSpeed * dt; p.z += ft.flow[1] * R.flowSpeed * dt; }
    this.collide(p);
    p.walk += Math.hypot(p.vx, p.vz) * dt;
  }
  collide(p) {   // 둥근 몸 vs 막힌 칸 (가까운 점에서 밀어내기)
    const r = R.radius;
    for (let it = 0; it < 2; it++) {
      const cx = Math.round(p.x), cz = Math.round(p.z);
      for (let z = cz - 1; z <= cz + 1; z++) for (let x = cx - 1; x <= cx + 1; x++) {
        if (!this.block(x, z) || (p.onRaft && this.tile(x, z)?.pit)) continue;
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
  // 움직인 뒤: 뗏목 타기 · 핵공 이동
  afterMove(p, dt) {
    const t = this.tile(Math.round(p.x), Math.round(p.z));
    p.onRaft = null;
    if (t && t.pit) {
      const r = this.rafts.find(r => Math.abs(p.x - r.x) < 0.62 && Math.abs(p.z - r.z) < 0.62);
      if (r) {   // 뗏목 위: 땅 쪽으로만 내려갈 수 있음
        p.onRaft = r; const rx = Math.round(r.x), rz = Math.round(r.z), land = (a, b) => !this.block(rx + a, rz + b) && !this.tile(rx + a, rz + b)?.pit;
        p.x = Math.max(r.x - (land(-1, 0) ? 0.62 : 0.36), Math.min(r.x + (land(1, 0) ? 0.62 : 0.36), p.x));
        p.z = Math.max(r.z - (land(0, -1) ? 0.62 : 0.36), Math.min(r.z + (land(0, 1) ? 0.62 : 0.36), p.z));
      }
      else {   // 뗏목이 떠나 버림 → 가까운 땅으로
        let best = null, bd = 9;
        for (const [ox, oz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = this.tile(t.x + ox, t.z + oz); if (n && !this.block(n.x, n.z)) { const d = Math.hypot(n.x - p.x, n.z - p.z); if (d < bd) { bd = d; best = n; } } }
        if (best) { p.x = best.x - Math.sign(best.x - t.x) * 0.1; p.z = best.z - Math.sign(best.z - t.z) * 0.1; this.ev('splash', { x: t.x, z: t.z }); }
      }
    }
    const near = t && t.pair && Math.hypot(p.x - t.x, p.z - t.z);
    if (p.portalLock) { if (!(t && t.pair && near < 0.55)) p.portalLock = false; }
    else if (t && t.pair && near < 0.32) {   // 핵공: 짝 고리로 이동 (고리에서 나갈 때까지 다시 안 탐)
      this.ev('portal', { x: t.x, z: t.z, p: p.i, tx: t.pair.x, tz: t.pair.z });
      p.x = t.pair.x + p.dx * 0.05; p.z = t.pair.z + p.dz * 0.05; p.portalLock = true;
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
    if (t) { if (t.fire > 0) { this.ev('blocked', { x: t.x, z: t.z, p: p.i }); return; } this.useTile(p, t); return; }
    const f = this.floorNear(p);
    if (f && !p.hold) { p.hold = f.item; this.floor.splice(this.floor.indexOf(f), 1); this.ev('pick', { p: p.i }); return; }
    if (p.hold) {   // 바닥에 내려놓기 (혈류 위면 떠내려감)
      let x = p.x + p.dx * 0.45, z = p.z + p.dz * 0.45; if (this.solid(Math.round(x), Math.round(z))) { x = p.x; z = p.z; }
      const pt = this.tile(Math.round(x), Math.round(z));
      if (pt && pt.pit && !p.onRaft) { this.lose(p.hold, x, z); p.hold = null; return; }
      this.floor.push({ item: p.hold, x, z, vx: 0, vz: 0, t: 0, fly: false }); p.hold = null; this.ev('drop', { p: p.i });
    }
  }
  lose(item, x, z) { if (item.kind === 'plate') this.returns.push(R.plateReturn); this.ev('splash', { x, z, lost: true }); }
  useTile(p, t) {
    const h = p.hold, at = { x: t.x, z: t.z, p: p.i };
    if (BOX[t.ch]) { if (!h) { p.hold = mk(BOX[t.ch]); this.ev('pick', at); } else this.ev('wrong', at); return; }
    if (t.r) return this.useCook(p, t);
    switch (t.ch) {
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
        if (h && h.kind !== 'plate' && h.kind !== 'spray') { p.hold = null; this.ev('trash', at); }
        else if (h && h.kind === 'plate' && h.food) { h.food = null; this.ev('trash', at); }
        return;
    }
    if (!this.counterish(t)) return;
    // 작업대 (손 작업대 · 컨베이어 포함): 놓기 · 집기 · 접시에 담기
    if (h && !t.item) { t.item = h; p.hold = null; t.prog = 0; t.cp = 0; this.ev('drop', at); return; }
    if (!h && t.item) { p.hold = t.item; t.item = null; t.prog = 0; t.cp = 0; this.ev('pick', at); return; }
    if (h && t.item) {
      if (this.plateTakes(h, t.item)) { h.food = t.item.kind; t.item = null; this.ev('plate', at); }
      else if (this.plateTakes(t.item, h)) { t.item.food = h.kind; p.hold = null; this.ev('plate', at); }
    }
  }
  counterish(t) { return t.ch === 'C' || t.ch === 'X' || !!WORK[t.ch] || !!t.conv; }
  plateTakes(plate, item) { return plate.kind === 'plate' && !plate.dirty && !plate.food && plate.n === 1 && PLATEABLE.includes(item.kind); }

  // 익히는 장치 (미토콘드리아 · 엽록체 · 반응조 · B세포 · 전사기 · 리보솜)
  needs(t, kind) { const c = COOK[t.ch], r = t.r; return r.state === 'idle' && c.need[kind] && (r.have[kind] || 0) < c.need[kind]; }
  addTo(t, kind, at) {
    const c = COOK[t.ch], r = t.r; r.have[kind] = (r.have[kind] || 0) + 1; this.ev('add', at);
    if (Object.entries(c.need).every(([k, n]) => (r.have[k] || 0) >= n)) { r.state = 'cook'; r.t = 0; this.ev('cookStart', at); }
  }
  useCook(p, t) {
    const r = t.r, c = COOK[t.ch], h = p.hold, at = { x: t.x, z: t.z, p: p.i };
    if (h && this.needs(t, h.kind)) { p.hold = null; this.addTo(t, h.kind, at); return; }
    if (h && h.kind === 'plate' && !h.dirty && !h.food && h.n === 1 && r.state === 'done' && PLATEABLE.includes(c.out)) { h.food = c.out; this.resetCook(r); this.ev('plate', at); return; }
    if (!h && r.state === 'done') { p.hold = mk(c.out); this.resetCook(r); this.ev('pick', at); return; }
    if (!h && r.state === 'burnt') { p.hold = mk('spoiled'); this.resetCook(r); this.ev('pick', at); return; }
    if (!h && r.state === 'idle') { const k = Object.keys(r.have).find(k => r.have[k] > 0); if (k) { p.hold = mk(k); r.have[k]--; this.ev('pick', at); return; } }
    if (h) this.ev('wrong', at);
  }
  resetCook(r) { r.have = {}; r.state = 'idle'; r.t = 0; r.fired = false; }

  // ---------- 작업 (누르고 있기) · 던지기 · 소독
  work(p, k, dt) {
    p.working = false; p.spraying = false;
    const h = p.hold;
    if (h && h.kind === 'spray') { if (k.work) { p.spraying = true; this.spray(p, dt); } return; }
    const t = this.target(p);
    if (!h && k.work && t && !t.fire) {
      const w = WORK[t.ch];
      if (w && t.item && t.item.kind === w.from) {
        p.working = true; t.prog += dt / w.t;
        if (t.prog >= 1) { t.item = mk(w.to === 'blood?' ? this.bloodType() : w.to); t.prog = 0; this.ev('worked', { x: t.x, z: t.z, ch: t.ch, out: t.item.kind }); }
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
  // 판정 결과: 절반은 지금 주문에 있는 혈액형, 나머지는 아무 혈액형
  bloodType() {
    const want = this.orders.map(o => o.r).filter(r => BLOODS.includes(r));
    if (want.length && this.rand() < 0.5) return want[Math.floor(this.rand() * want.length)];
    return BLOODS[Math.floor(this.rand() * 4)];
  }
  spray(p, dt) {
    const cone = (x, z) => { const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); return d <= R.sprayRange && (d < 0.6 || (dx * p.dx + dz * p.dz) / d >= 0.55); };
    for (const t of this.tiles) {
      if (!t.fire || !cone(t.x, t.z)) continue;
      t.fire = Math.max(0, t.fire - R.sprayRate * dt);
      if (!t.fire) this.ev('fireOut', { x: t.x, z: t.z });
    }
    for (const v of this.viruses) if (!v.dead && cone(v.x, v.z)) { v.hp -= dt * 1.6; if (v.hp <= 0) this.killVirus(v); }
  }

  // ---------- 장치 · 오염 · 접시 반납
  updateStations(dt) {
    for (const t of this.tiles) {
      if (!t.r) continue;
      const r = t.r, c = COOK[t.ch];
      if (r.state === 'cook') { if (!(c.light && !this.light)) r.t += dt; if (r.t >= c.t) { r.state = 'done'; r.t = 0; this.ev('cooked', { x: t.x, z: t.z }); } }
      else if (r.state === 'done' && c.burn) {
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
        if (n && n.solid && !n.fire && !BOX[n.ch] && !'DT'.includes(n.ch) && this.rand() < R.fireSpreadChance) this.ignite(n);
      }
    }
    for (const t of this.tiles) if (t.fire > 0) {   // 오염된 칸 위의 재료는 상함
      if (t.item && SPOILS(t.item.kind)) t.item = mk('spoiled');
      if (t.item && t.item.kind === 'plate' && t.item.food && t.item.food !== 'spoiled') t.item.food = 'spoiled';
      if (t.r && (t.r.state === 'cook' || t.r.state === 'done' || (t.r.state === 'idle' && Object.values(t.r.have).some(n => n > 0)))) { t.r.state = 'burnt'; t.r.t = 0; t.r.fired = true; }
    }
    for (let i = this.returns.length - 1; i >= 0; i--) { this.returns[i] -= dt; if (this.returns[i] <= 0) { this.returns.splice(i, 1); this.ret.dirty++; this.ev('plateBack', { x: this.ret.x, z: this.ret.z }); } }
  }
  ignite(t) { t.fire = 1; this.ev('fire', { x: t.x, z: t.z }); }

  // ---------- 날아가는 것 · 흐르는 바닥 위의 것
  updateFloor(dt) {
    for (let i = this.floor.length - 1; i >= 0; i--) {
      const f = this.floor[i];
      if (!f.fly) {
        const ft = this.tile(Math.round(f.x), Math.round(f.z));
        if (ft && ft.flow) { const nx = f.x + ft.flow[0] * R.flowSpeed * dt, nz = f.z + ft.flow[1] * R.flowSpeed * dt; if (!this.solid(Math.round(nx), Math.round(nz))) { f.x = nx; f.z = nz; } }
        if (ft && ft.pit) { this.floor.splice(i, 1); this.lose(f.item, f.x, f.z); }
        continue;
      }
      const px = f.x, pz = f.z; f.t += dt; f.x += f.vx * dt; f.z += f.vz * dt;
      // 백신이 바이러스에 맞음
      if (f.item.kind === 'vaccine') { const v = this.viruses.find(v => !v.dead && Math.hypot(v.x - f.x, v.z - f.z) < 0.5); if (v) { this.floor.splice(i, 1); this.killVirus(v); continue; } }
      const q = this.players.find(q => q.i !== f.by && !q.hold && Math.hypot(q.x - f.x, q.z - f.z) < 0.6);
      if (q) { q.hold = f.item; this.floor.splice(i, 1); this.ev('catch', { p: q.i }); continue; }
      const t = this.tile(Math.round(f.x), Math.round(f.z));
      if (!t || t.solid) {
        if (t && !t.fire && t.r && this.needs(t, f.item.kind)) { this.floor.splice(i, 1); this.addTo(t, f.item.kind, { x: t.x, z: t.z }); continue; }
        if (t && !t.fire && this.counterish(t) && !t.item) { t.item = f.item; t.prog = 0; t.cp = 0; this.floor.splice(i, 1); this.ev('land', { x: t.x, z: t.z }); continue; }
        f.x = px; f.z = pz; f.fly = false; this.ev('land', { x: f.x, z: f.z });
      } else if (f.t >= R.throwTime) { f.fly = false; this.ev('land', { x: f.x, z: f.z }); }
      if (!f.fly) { const lt = this.tile(Math.round(f.x), Math.round(f.z)); if (lt && lt.pit) { this.floor.splice(i, 1); this.lose(f.item, f.x, f.z); } }
    }
  }

  // ---------- 바이러스: 구멍에서 들어와 작업대로 걸어가 감염시킴
  updateViruses(dt) {
    const V = this.level.virus; if (!V) return;
    this.virusT -= dt;
    const alive = this.viruses.filter(v => !v.dead);
    if (this.virusT <= 0 && alive.length < V.max) { this.virusT = V.every * (0.8 + this.rand() * 0.4); this.spawnVirus(); }
    for (const v of this.viruses) {
      if (v.dead) { v.t += dt; continue; }
      if (v.path.length) {
        const [tx, tz] = v.path[0], dx = tx - v.x, dz = tz - v.z, d = Math.hypot(dx, dz), s = V.speed * dt;
        if (d <= s) { v.x = tx; v.z = tz; v.path.shift(); } else { v.x += dx / d * s; v.z += dz / d * s; v.dx = dx / d; v.dz = dz / d; }
      } else {
        const t = v.target;
        if (!t || t.fire) { v.target = this.virusTarget(); v.path = v.target ? this.pathTo(v, v.target) : []; if (!v.target) v.path = []; continue; }
        v.inf += dt; v.dx = t.x - v.x; v.dz = t.z - v.z;
        if (v.inf >= R.virusInfect) { this.ignite(t); v.dead = true; v.t = 0; v.burst = true; this.ev('infect', { x: t.x, z: t.z }); }
      }
    }
    this.viruses = this.viruses.filter(v => !v.dead || v.t < 0.6);
  }
  spawnVirus() {
    const holes = this.tiles.filter(t => t.hole); if (!holes.length) return;
    const h = holes[Math.floor(this.rand() * holes.length)], target = this.virusTarget(); if (!target) return;
    const v = { id: uid++, x: h.x, z: h.z, dx: 0, dz: 1, hp: 1, inf: 0, dead: false, t: 0, target, path: [] };
    v.path = this.pathTo(v, target); this.viruses.push(v); this.ev('virus', { x: h.x, z: h.z });
  }
  virusTarget() {
    const c = this.tiles.filter(t => t.solid && !t.fire && !BOX[t.ch] && !'DT'.includes(t.ch) && this.adjFloor(t).length);
    const busy = c.filter(t => t.item || t.r || WORK[t.ch]);
    const pool = busy.length && this.rand() < 0.7 ? busy : c;
    return pool[Math.floor(this.rand() * pool.length)] || null;
  }
  adjFloor(t) { return [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([ox, oz]) => this.tile(t.x + ox, t.z + oz)).filter(n => n && !n.solid && !n.pit); }
  pathTo(v, target) {   // 칸 그물에서 너비 우선 탐색 → 목표 옆 바닥까지
    const goal = new Set(this.adjFloor(target).map(n => n.z * this.W + n.x));
    const sx = Math.round(v.x), sz = Math.round(v.z), start = sz * this.W + sx, prev = new Map([[start, -1]]), q = [start];
    while (q.length) {
      const c = q.shift(); if (goal.has(c)) { const out = []; for (let k = c; k !== start; k = prev.get(k)) out.unshift([k % this.W, Math.floor(k / this.W)]); return out; }
      const x = c % this.W, z = Math.floor(c / this.W);
      for (const [ox, oz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = this.tile(x + ox, z + oz); if (!n || n.solid || n.pit) continue; const k = n.z * this.W + n.x; if (!prev.has(k)) { prev.set(k, c); q.push(k); } }
    }
    return [];
  }
  killVirus(v) { v.dead = true; v.t = 0; this.kills++; this.score += R.virusBonus; this.ev('virusDie', { x: v.x, z: v.z, pts: R.virusBonus }); }

  // ---------- 납품 · 주문 시간
  deliver(p, t) {
    const food = p.hold.food, idx = this.orders.findIndex(o => o.r === food);
    if (idx < 0) { this.ev('wrong', { x: t.x, z: t.z, p: p.i }); return; }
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
    const L = this.level;
    this.nextOrder -= dt;
    if (this.nextOrder <= 0 && this.orders.length < (L.maxOrders || R.maxOrders)) { this.addOrder(); this.nextOrder = L.orderEvery || R.orderEvery; }
    if (!this.orders.length && this.nextOrder > 2) this.nextOrder = 2;
  }
  // ---------- 온라인: 방장이 보내는 상태 (움직이는 것만)
  snap() {
    const it = o => o ? [o.id, o.kind, o.food || 0, o.dirty ? 1 : 0, o.n || 1] : 0, r2 = v => Math.round(v * 100) / 100;
    const T = [];
    this.tiles.forEach((t, i) => {
      const hv = t.r && Object.keys(t.r.have).length;
      if (t.item || t.prog || t.fire || (t.r && (t.r.state !== 'idle' || hv)) || t.dirty || t.cp) T.push([i, it(t.item), r2(t.prog), r2(t.fire), t.r ? [t.r.state, r2(t.r.t), t.r.have, t.r.fired ? 1 : 0] : 0, t.dirty || 0, r2(t.cp || 0)]);
    });
    return {
      tm: r2(this.time), cd: r2(this.cd), ov: this.over ? 1 : 0, sc: this.score, cb: this.combo, dl: this.delivered, fl: this.failed, tp: this.tips, kl: this.kills,
      li: this.light ? 1 : 0, lT: r2(this.lightT), dv: this.divided ? 1 : 0, dw: this.divWarned ? 1 : 0, rc: this.rack ? this.rack.clean : 0,
      P: this.players.map(p => [r2(p.x), r2(p.z), r2(p.vx), r2(p.vz), r2(p.dx), r2(p.dz), it(p.hold), r2(p.dashT), p.working ? 1 : 0, p.spraying ? 1 : 0, r2(p.walk)]),
      T, F: this.floor.map(f => [it(f.item), r2(f.x), r2(f.z), f.fly ? 1 : 0, r2(f.t)]),
      O: this.orders.map(o => [o.id, o.r, r2(o.t), o.total]), RF: this.rafts.map(r => [r2(r.p), r.dir, r2(r.wait)]),
      V: this.viruses.map(v => [v.id, r2(v.x), r2(v.z), r2(v.dx), r2(v.dz), r2(v.inf), v.dead ? 1 : 0, r2(v.t)]),
    };
  }
  apply(S, me = -1) {
    const it = a => a ? { id: a[0], kind: a[1], food: a[2] || null, dirty: !!a[3], n: a[4] } : null;
    Object.assign(this, { time: S.tm, cd: S.cd, over: !!S.ov, score: S.sc, combo: S.cb, delivered: S.dl, failed: S.fl, tips: S.tp, kills: S.kl, light: !!S.li, lightT: S.lT, divWarned: !!S.dw });
    if (this.rack) this.rack.clean = S.rc;
    if (S.dv && !this.divided) { this.divided = true; for (const t of this.tiles) if (t.split) { t.solid = true; t.ch = 'C'; } }
    for (const t of this.tiles) { t.item = null; t.prog = 0; t.fire = 0; if (t.r) { t.r.state = 'idle'; t.r.t = 0; t.r.have = {}; } if (t.dirty != null) t.dirty = 0; if (t.conv) t.cp = 0; }
    for (const [i, item, prog, fire, r, dirty, cp] of S.T) { const t = this.tiles[i]; t.item = it(item); t.prog = prog; t.fire = fire; if (r && t.r) { t.r.state = r[0]; t.r.t = r[1]; t.r.have = r[2]; t.r.fired = !!r[3]; } if (t.dirty != null) t.dirty = dirty; if (t.conv) t.cp = cp; }
    S.P.forEach((a, i) => { const p = this.players[i]; if (!p) return;
      Object.assign(p, { hold: it(a[6]), working: !!a[8], spraying: !!a[9] });
      if (i === me) { const d = Math.hypot(a[0] - p.x, a[1] - p.z); if (d > 0.9) { p.x = a[0]; p.z = a[1]; } else { p.x += (a[0] - p.x) * 0.25; p.z += (a[1] - p.z) * 0.25; } }
      else { p.tx = a[0]; p.tz = a[1]; if (p.tx0 == null || Math.hypot(a[0] - p.x, a[1] - p.z) > 1.5) { p.x = a[0]; p.z = a[1]; } p.tx0 = 1; Object.assign(p, { vx: a[2], vz: a[3], dx: a[4], dz: a[5], dashT: a[7], walk: a[10] }); }
    });
    this.floor = S.F.map(a => ({ item: it(a[0]), x: a[1], z: a[2], fly: !!a[3], t: a[4], vx: 0, vz: 0 }));
    this.orders = S.O.map(a => ({ id: a[0], r: a[1], t: a[2], total: a[3] }));
    S.RF.forEach((a, i) => { const r = this.rafts[i]; if (!r) return; r.p = a[0]; r.dir = a[1]; r.wait = a[2]; if (r.hz) { r.x = r.p; r.z = r.line; } else { r.x = r.line; r.z = r.p; } });
    this.viruses = S.V.map(a => ({ id: a[0], x: a[1], z: a[2], dx: a[3], dz: a[4], inf: a[5], dead: !!a[6], t: a[7] }));
  }
  // 다른 사람 요원은 받은 자리로 부드럽게
  smooth(dt, me) { this.players.forEach((p, i) => { if (i === me || p.tx == null) return; const k = Math.min(1, dt * 14); p.x += (p.tx - p.x) * k; p.z += (p.tz - p.z) * k; }); }
  stars() { return this.level.stars.filter(s => this.score >= s).length; }
}
