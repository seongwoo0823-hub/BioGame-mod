// 바이오 게이트: 물리·퍼즐 규칙 (화면과 분리 — node에서도 그대로 돌려 퍼즐이 풀리는지 시험한다)
export const DIR = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
export const dirOf = s => ({ '+x': 0, '-x': 1, '+y': 2, '-y': 3, '+z': 4, '-z': 5 })[s];
const { abs, min, max, floor, sqrt, sin, cos, sign, hypot, PI } = Math;
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], len = a => sqrt(dot(a, a)), clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const PW = .7, PH = 1.2, G = 16, EYE = 1.55, JUMP = 5.4, BOUNCE = 10.6, WALK = 5.2;

// ───────── 방 짓기: 1m 칸. 0 빈칸 1 벽 2 유리(빛만 통과) 3 산성액이 찬 빈칸 4 그물막(몸만 막음)
export class Grid {
  constructor(X, Y, Z) { this.X = X; this.Y = Y; this.Z = Z; const n = X * Y * Z; this.v = new Uint8Array(n).fill(1); this.w = new Uint8Array(n); this.p = new Uint8Array(n * 6); this.el = []; this.pv = 0; }
  i(x, y, z) { return x + this.X * (y + this.Y * z); }
  at(x, y, z) { return x < 0 || y < 0 || z < 0 || x >= this.X || y >= this.Y || z >= this.Z ? 1 : this.v[this.i(x, y, z)]; }
  box(k, x0, y0, z0, x1, y1, z1) { for (let z = z0; z < z1; z++) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) this.v[this.i(x, y, z)] = k; return this; }
  air(...a) { return this.box(0, ...a); } solid(...a) { return this.box(1, ...a); } glass(...a) { return this.box(2, ...a); } acid(...a) { return this.box(3, ...a); } net(...a) { return this.box(4, ...a); }
  // 빈칸 상자 안에서 dirs 방향으로 맞닿은 벽을 '막'(통로를 열 수 있는 면)으로
  mem(dirs, x0, y0, z0, x1, y1, z1) { for (const s of dirs.split(' ')) { const d = dirOf(s), D = DIR[d]; for (let z = z0; z < z1; z++) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { if (T_SOLID(this.at(x, y, z))) continue; const a = x + D[0], b = y + D[1], c = z + D[2]; if (this.at(a, b, c) === 1 && a >= 0 && b >= 0 && c >= 0 && a < this.X && b < this.Y && c < this.Z) this.w[this.i(a, b, c)] |= 1 << (d ^ 1); } } return this; }
  add(t, o) { this.el.push({ t, ...o }); return this; }
  // 나가는 문: (x,y,z) 문 첫 칸, d 바깥 방향. 폭 2 높이 3
  exit(x, y, z, d, on) { const D = DIR[dirOf(d)], ax = D[0] ? 'x' : 'z'; const w = ax === 'x' ? [1, 3, 2] : [2, 3, 1]; for (let k = 0; k < 4; k++) this.air(x + D[0] * k, y, z + D[2] * k, x + D[0] * k + w[0], y + 3, z + D[2] * k + w[2]); const c = ax === 'x' ? [x + .5, y, z + 1] : [x + 1, y, z + .5]; this.add('door', { p: c, ax, on, exit: 1 }); const e = add(c, D, 2.4); this.goal = { min: [e[0] - 1, y, e[2] - 1], max: [e[0] + 1, y + 3, e[2] + 1], p: e, d: D }; return this; }
  door(x, y, z, ax, on, id) { this.air(x, y, z, x + (ax === 'x' ? 1 : 2), y + 3, z + (ax === 'x' ? 2 : 1)); return this.add('door', { p: ax === 'x' ? [x + .5, y, z + 1] : [x + 1, y, z + .5], ax, on, id }); }
}
export const TOX = 240, FUSE = 12;
const T_SOLID = v => v === 1 || v === 2 || v === 4;

export class Sim {
  constructor(level) {
    this.lv = level; this.g = level.build(); this.t = 0; this.ev = []; this.ch = {}; this.portals = [null, null]; this.shotCount = 0; this.deaths = 0; this.done = false;
    const g = this.g, s = g.start || [3, 1, 3, 0];
    this.pl = { kind: 'player', c: [s[0], s[1] + .86, s[2]], h: [.35, .85, .35], v: [0, 0, 0], hp: 100, ground: null, gun: g.gun == null ? 3 : g.gun, off: [0, 0, 0] };
    this.yaw = s[3] || 0; this.pitch = 0; this.tilt = [0, 0, 0, 1]; this.cp = { p: s.slice(0, 3), yaw: this.yaw };
    this.ents = []; this.els = g.el.map(e => ({ ...e })); this.blobs = []; this.beams = []; this.bridges = []; this.funnels = []; this.held = null; this.rockets = []; this.notes = 0; this.hint = 0;
    for (const e of this.els) { if (e.t === 'port') { this.portals[e.c] = this.mkPortal(e.c, e.p, dirOf(e.d), e.u ? DIR[dirOf(e.u)] : null); this.portals[e.c].fixed = true; }
      if (e.t === 'plat') { e.k = 0; e.pos = e.p.slice(); e.half = e.size.map(v => v / 2); } if (e.t === 'door') e.open = 0; if (e.t === 'tur') this.mkTur(e); if (e.t === 'rkt') { e.aim = [0, 0, 1]; e.tr = 0; e.cd = 1.2; e.lk = 0; } if (e.t === 'boss') { this.boss = e; e.ph = 0; e.m = 'idle'; e.c = e.p.slice(); e.tox = TOX; e.at = 5; e.th = 9; e.slams = []; e.a = 0; e.st = 0; } if (e.t === 'ped') e.left = 0; if (e.t === 'gel') e.acc = 0; }
    this.logic(); this.spawnCubes(); this.traceAll();
  }
  mkTur(e) { e.ent = { kind: 'turret', type: e.k || 'n', c: [e.p[0], e.p[1] + .6, e.p[2]], h: [.3, .6, .3], v: [0, 0, 0], yaw: e.yaw || 0, on: true, fire: 0, el: e, fresh: 1 }; this.ents.push(e.ent); return e.ent; }
  emit(k, o) { this.ev.push({ k, ...o }); }
  // ───────── 신호: 'a !b' = a 켜짐 그리고 b 꺼짐
  test(on) { if (!on) return true; return on.split(' ').every(s => s[0] === '!' ? !this.ch[s.slice(1)] : !!this.ch[s]); }
  spawnCubes() { for (const e of this.els) if (e.t === 'cube' && !e.ent && this.test(e.on)) { e.ent = { kind: 'cube', type: e.k || 'cube', c: [e.p[0], e.p[1] + .46, e.p[2]], h: [.45, .45, .45], v: [0, 0, 0], yaw: e.yaw || 0, el: e, fresh: 1 }; this.ents.push(e.ent); this.emit('spawn', { p: e.ent.c }); } }
  kill(ent, why) { const i = this.ents.indexOf(ent); if (i < 0) return; this.ents.splice(i, 1); if (this.held === ent) this.held = null; this.emit('fizz', { p: ent.c, type: ent.type || ent.kind, why }); if (ent.el) ent.el.ent = null; if (ent.type === 'core' && this.boss) this.coreGone(why); }

  // ───────── 광선: 칸을 하나씩 건너며 첫 면을 찾음
  ray(o, d, R = 80, glassPass = false) {
    const g = this.g; let x = floor(o[0]), y = floor(o[1]), z = floor(o[2]); const s = d.map(v => v > 0 ? 1 : -1), inv = d.map(v => abs(v) < 1e-9 ? 1e12 : abs(1 / v));
    const T = [0, 1, 2].map(k => { const c = [x, y, z][k]; return abs(d[k]) < 1e-9 ? 1e12 : (s[k] > 0 ? c + 1 - o[k] : o[k] - c) * inv[k]; }); let t = 0, ax = -1;
    for (let n = 0; n < 400; n++) { const v = g.at(x, y, z); if (n && (v === 1 || v === 2 && !glassPass)) return { t, x, y, z, v, nd: ax * 2 + (s[ax] > 0 ? 1 : 0), p: add(o, d, t) }; ax = T[0] < T[1] ? (T[0] < T[2] ? 0 : 2) : T[1] < T[2] ? 1 : 2; t = T[ax]; if (t > R) return null; T[ax] += inv[ax]; if (ax === 0) x += s[0]; else if (ax === 1) y += s[1]; else z += s[2]; }
    return null;
  }
  boxRay(o, d, mn, mx) { let a = 0, b = 1e9; for (let k = 0; k < 3; k++) { if (abs(d[k]) < 1e-9) { if (o[k] < mn[k] || o[k] > mx[k]) return -1; continue; } let p = (mn[k] - o[k]) / d[k], q = (mx[k] - o[k]) / d[k]; if (p > q) [p, q] = [q, p]; a = max(a, p); b = min(b, q); if (a > b) return -1; } return a; }

  // ───────── 통로(포털)
  mkPortal(c, p, nd, up) { const n = DIR[nd], u = up || (abs(n[1]) ? [0, 0, -1] : [0, 1, 0]); return { c, p: p.slice(), n, u, r: cross(u, n), nd, t: this.t }; }
  open() { return this.portals[0] && this.portals[1]; }
  portalable(x, y, z, nd) { const g = this.g; if (x < 0 || y < 0 || z < 0 || x >= g.X || y >= g.Y || z >= g.Z) return false; const i = g.i(x, y, z); if (g.v[i] !== 1) return false; const D = DIR[nd], f = g.at(x + D[0], y + D[1], z + D[2]); if (T_SOLID(f)) return false; return (g.w[i] >> nd & 1) || g.p[i * 6 + nd] === 3; }
  fits(P, other) {
    const e = .02, S = []; for (let a = -PW + e; ; a = min(a + .7, PW - e)) { for (let b = -PH + e; ; b = min(b + .8, PH - e)) { const q = add(add(add(P.p, P.r, a), P.u, b), P.n, -.5); if (!this.portalable(floor(q[0]), floor(q[1]), floor(q[2]), P.nd)) return false; if (b >= PH - e) break; } if (a >= PW - e) break; }
    if (other && other.nd === P.nd && abs(dot(sub(P.p, other.p), P.n)) < .1) { const d = sub(P.p, other.p), hr = abs(dot(P.r, other.r)) > .5; const w = abs(dot(d, P.r)), h = abs(dot(d, P.u)); if (w < PW + (hr ? PW : PH) + .02 && h < PH + (hr ? PH : PW) + .02) return false; } return true;
  }
  shoot(c, from, d) {
    const pl = this.pl; if (!(pl.gun >> c & 1)) return null; if (this.held) { this.emit('nope'); return null; } this.shotCount++; const o = from || this.eye(), dir = d || this.fwd(), h = this.ray(o, dir, 120); const col = { c, from: o };
    let lim = h ? h.t : 120, why = null; for (const e of this.els) if (e.t === 'fiz' && this.test(e.on)) { const t = this.boxRay(o, dir, e.min, e.max); if (t >= 0 && t < lim) { lim = t; why = 'fiz'; } } else if (e.t === 'door' && e.open < .5) { const b = this.doorBox(e), t = this.boxRay(o, dir, b.min, b.max); if (t >= 0 && t < lim) { lim = t; why = 'door'; } } else if (e.t === 'plat') { const t = this.boxRay(o, dir, sub(e.pos, e.half), add(e.pos, e.half)); if (t >= 0 && t < lim) { lim = t; why = 'plat'; } } else if (e.t === 'pane' && !e.broken) { const t = this.boxRay(o, dir, e.min, e.max); if (t >= 0 && t < lim) { lim = t; why = 'pane'; } }
    const at = add(o, dir, lim); if (why || !h) { this.emit('shotfail', { ...col, p: at, why }); return null; }
    if (!this.portalable(h.x, h.y, h.z, h.nd)) { this.emit('shotfail', { ...col, p: h.p, n: DIR[h.nd], why: 'wall' }); return null; }
    let up = null; if (h.nd === 2 || h.nd === 3) { const f = [sin(this.yaw), 0, cos(this.yaw)]; up = abs(f[0]) > abs(f[2]) ? [sign(f[0]), 0, 0] : [0, 0, sign(f[2]) || 1]; if (h.nd === 3) up = mul(up, 1); }
    const P = this.mkPortal(c, h.p, h.nd, up), other = this.portals[1 - c]; const cand = []; for (let a = -14; a <= 14; a++) for (let b = -14; b <= 14; b++) cand.push([a * .1, b * .1, a * a + b * b]); cand.sort((p, q) => p[2] - q[2]);
    // 칸 모서리에 정확히 맞춘 자리도 후보로 (폭 2칸짜리 막에 여유 없이 들어가는 경우)
    for (const [a, b] of cand) { const Q = { ...P, p: add(add(h.p, P.r, a), P.u, b) }; if (this.fits(Q, other)) { this.settle(Q, other); this.portals[c] = Q; this.emit('portal', { ...col, p: Q.p, n: Q.n }); this.traceAll(); return Q; } }
    this.emit('shotfail', { ...col, p: h.p, n: DIR[h.nd], why: 'wall' }); return null;
  }
  // 벽 통로가 바닥에서 조금 떠 있으면 바닥에 붙여 걸어 들어가기 쉽게
  settle(Q, other) { if (Q.n[1]) return; const b = Q.p[1] - PH, f = add(Q.p, Q.n, .4), g = this.g; for (let y = floor(b + .01); y >= floor(b - 1.3); y--) if (T_SOLID(g.at(floor(f[0]), y - 1, floor(f[2]))) && y < b && b - y < 1.3) { const p = [Q.p[0], y + PH, Q.p[2]]; if (this.fits({ ...Q, p }, other)) Q.p = p; return; } }
  clearPortals(quiet) { let any = false; for (let i = 0; i < 2; i++) if (this.portals[i] && !this.portals[i].fixed) { if (!quiet) this.emit('portaloff', { c: i, p: this.portals[i].p }); this.portals[i] = null; any = true; } if (any) this.traceAll(); }
  local(P, p) { const d = sub(p, P.p); return [dot(d, P.r), dot(d, P.u), dot(d, P.n)]; }
  mapP(A, B, p) { const l = this.local(A, p); return add(add(add(B.p, B.r, -l[0]), B.u, l[1]), B.n, -l[2]); }
  mapV(A, B, v) { return add(add(mul(B.r, -dot(v, A.r)), B.u, dot(v, A.u)), B.n, -dot(v, A.n)); }
  // 광선이 통로로 들어가는지: 부딪힌 면이 통로 안이면 [들어간 통로, 나올 통로]
  portalAt(h) { if (!this.open() || !h) return null; for (let i = 0; i < 2; i++) { const P = this.portals[i]; if (P.nd !== h.nd) continue; const l = this.local(P, h.p); if (abs(l[2]) < .06 && abs(l[0]) < PW && abs(l[1]) < PH) return [P, this.portals[1 - i]]; } return null; }

  // ───────── 움직이는 단단한 것들
  doorBox(e) { const w = 1, h = 3, t = .2; return e.ax === 'x' ? { min: [e.p[0] - t, e.p[1], e.p[2] - w], max: [e.p[0] + t, e.p[1] + h, e.p[2] + w] } : { min: [e.p[0] - w, e.p[1], e.p[2] - t], max: [e.p[0] + w, e.p[1] + h, e.p[2] + t] }; }
  solids(self) { const S = []; for (const e of this.els) { if (e.t === 'door' && e.open < .6) S.push({ ...this.doorBox(e), e }); else if (e.t === 'plat') S.push({ min: sub(e.pos, e.half), max: add(e.pos, e.half), e }); else if (e.t === 'ped') S.push({ min: [e.p[0] - .2, e.p[1], e.p[2] - .2], max: [e.p[0] + .2, e.p[1] + 1, e.p[2] + .2], e }); else if (e.t === 'shield' && this.test(e.on)) S.push({ min: e.min, max: e.max, e }); else if (e.t === 'pane' && !e.broken) S.push({ min: e.min, max: e.max, e }); else if (e.t === 'rkt' && !(e.dead > 0) && this.test(e.on)) S.push({ min: [e.p[0] - .32, e.p[1], e.p[2] - .32], max: [e.p[0] + .32, e.p[1] + 1.5, e.p[2] + .32], e }); }
    for (const b of this.bridges) S.push(b); for (const n of this.ents) if (n !== self && !n.dead && !(self === this.pl && n === this.held) && !(n.kind === 'turret' && !n.on && self === this.pl)) S.push({ min: sub(n.c, n.h), max: add(n.c, n.h), e: n }); if (self !== this.pl && self !== this.held) S.push({ min: sub(this.pl.c, this.pl.h), max: add(this.pl.c, this.pl.h), e: this.pl }); return S; }
  zones(e, dt) { const Z = []; if (!this.open()) return Z; for (let i = 0; i < 2; i++) { const P = this.portals[i], l = this.local(P, e.c), ex = k => abs(k[0]) * e.h[0] + abs(k[1]) * e.h[1] + abs(k[2]) * e.h[2], eu = ex(P.r), ev = ex(P.u), en = ex(P.n), mu = max(0, PW - eu), mv = max(0, PH - ev); const nearD = l[2] - en; if (nearD > .35 + max(0, -dot(e.v, P.n)) * dt * 2 || l[2] < -2.2) continue;
      const over = max(abs(l[0]) - mu, 0), ov = max(abs(l[1]) - mv, 0), Q = { P, O: this.portals[1 - i], l, mu, mv, en, nearD }; if (over <= .06 && ov <= .06) Z.push(Q); else if (nearD > -.05 && over < .42 && ov < .5 && (dot(e.v, P.n) < -.6 || dot(e.wish || [0, 0, 0], P.n) < -.4 || P.n[1] > .5)) { Q.nudge = [-sign(l[0]) * over, -sign(l[1]) * ov]; Z.push(Q); } } return Z; }
  // 칸·물체에 막히며 이동. 통로 구멍 안에서는 뒤쪽 벽을 무시
  move(e, d, dt) {
    const g = this.g, Z = this.zones(e, dt), S = this.solids(e), hit = { x: 0, y: 0, z: 0 }, c = e.c, h = e.h; const act = Z.filter(z => !z.nudge);
    for (const z of Z) if (z.nudge) { const k = min(1, dt * 14); d = add(add(d, z.P.r, z.nudge[0] * k + sign(z.nudge[0]) * .01), z.P.u, z.nudge[1] * k + sign(z.nudge[1]) * .01); }
    const skipV = (x, y, z) => { for (const q of act) { const P = q.P; if ((x + .5 - P.p[0]) * P.n[0] + (y + .5 - P.p[1]) * P.n[1] + (z + .5 - P.p[2]) * P.n[2] < 0) return true; } return false; };
    const pre = S.filter(s => { for (let k = 0; k < 3; k++) if (c[k] + h[k] <= s.min[k] + .001 || c[k] - h[k] >= s.max[k] - .001) return true; return false; });
    const steps = Math.ceil(max(abs(d[0]), abs(d[1]), abs(d[2])) / .3) || 1;
    for (let n = 0; n < steps; n++) for (const k of [0, 2, 1]) {
      const dk = d[k] / steps; if (!dk) continue; c[k] += dk; const E = 1e-4; let lim = null, who = null; const a = [0, 1, 2].map(j => floor(c[j] - h[j] + E)), b = [0, 1, 2].map(j => floor(c[j] + h[j] - E));
      for (let z = a[2]; z <= b[2]; z++) for (let y = a[1]; y <= b[1]; y++) for (let x = a[0]; x <= b[0]; x++) { const v = g.at(x, y, z); if (!T_SOLID(v)) continue; if (act.length && skipV(x, y, z)) continue; const q = [x, y, z][k], f = dk > 0 ? q - h[k] : q + 1 + h[k]; if (lim === null || (dk > 0 ? f < lim : f > lim)) { lim = f; who = { x, y, z, v }; } }
      for (const s of pre) { if (s.e === this.held && e === this.pl) continue; let ok = true; for (let j = 0; j < 3; j++) if (c[j] + h[j] <= s.min[j] + E || c[j] - h[j] >= s.max[j] - E) { ok = false; break; } if (!ok) continue; if (act.length) { const m = [0, 1, 2].map(j => (s.min[j] + s.max[j]) / 2); if (act.some(q => dot(sub(m, q.P.p), q.P.n) < -.3)) continue; } const f = dk > 0 ? s.min[k] - h[k] : s.max[k] + h[k]; if (lim === null || (dk > 0 ? f < lim : f > lim)) { lim = f; who = s; } }
      if (lim !== null) { const old = c[k] - dk; if (abs(lim - old) < .62) c[k] = lim; else c[k] = old; 'xyz'[k] in hit; hit['xyz'[k]] = sign(dk); hit['w' + 'xyz'[k]] = who; }
    }
    for (const q of act) { const l = this.local(q.P, c); if (l[2] - q.en < -.001) { const a = clamp(l[0], -q.mu, q.mu), b = clamp(l[1], -q.mv, q.mv); e.c = add(add(c, q.P.r, a - l[0]), q.P.u, b - l[1]); } }
    e.zone = act.length; return hit;
  }
  // 기준점(플레이어는 눈, 상자는 중심)이 통로 면을 앞→뒤로 넘으면 반대편으로
  cross(e, before, after) {
    if (!this.open()) return null; for (let i = 0; i < 2; i++) { const A = this.portals[i], B = this.portals[1 - i], a = this.local(A, before), b = this.local(A, after); if (a[2] >= -1e-6 && b[2] < 0 && abs(b[0]) < PW + .05 && abs(b[1]) < PH + .05) return [A, B]; } return null;
  }
  eye() { return add(this.pl.c, [0, EYE - .85, 0]); }
  fwd() { const c = cos(this.pitch); return [sin(this.yaw) * c, sin(this.pitch), cos(this.yaw) * c]; }

  // ───────── 한 걸음 (dt ≈ 1/120)
  step(dt, I) {
    if (this.done) return; this.t += dt; const pl = this.pl; this.I = I; if (I.yaw != null) { this.yaw = I.yaw; this.pitch = clamp(I.pitch, -1.553, 1.553); }
    this.logic(dt); this.spawnCubes(); this.traceAll(); this.gels(dt); this.platforms(dt); this.player(dt, I); this.carry(dt); for (const e of this.ents.slice()) this.entity(e, dt); this.turrets(dt); this.rocketTur(dt); this.rocketFly(dt); if (this.boss) this.bossStep(dt); if (this.done) return; this.triggers(dt);
    // 기울어진 시야를 바로 세움
    const q = this.tilt, k = Math.exp(-dt * 7); q[0] *= k; q[1] *= k; q[2] *= k; q[3] = sqrt(max(0, 1 - q[0] ** 2 - q[1] ** 2 - q[2] ** 2)) * (q[3] < 0 ? -1 : 1); const o = pl.off, kk = Math.exp(-dt * 9); o[0] *= kk; o[1] *= kk; o[2] *= kk;
  }
  logic(dt = 0) {
    const over = (p, r, y0, y1) => { const t = b => b.c[0] + b.h[0] > p[0] - r && b.c[0] - b.h[0] < p[0] + r && b.c[2] + b.h[2] > p[2] - r && b.c[2] - b.h[2] < p[2] + r && b.c[1] - b.h[1] > p[1] + y0 && b.c[1] - b.h[1] < p[1] + y1; return t(this.pl) || this.ents.some(e => e.kind === 'cube' && e !== this.held && t(e)); };
    for (const e of this.els) { if (e.t === 'btn') { const n = over(e.p, .5, -.1, .3); if (n !== !!e.down) this.emit(n ? 'press' : 'release', { p: e.p }); e.down = n; this.ch[e.id] = n; } else if (e.t === 'ped') { if (e.left > 0) { const b = Math.ceil(e.left); e.left -= dt; if (Math.ceil(e.left) !== b) this.emit('tick', { p: e.p, left: b }); if (e.left <= 0) this.emit('release', { p: e.p }); } this.ch[e.id] = e.left > 0 || !!e.latch; } else if (e.t === 'rec') { const n = !!e.lit; if (n !== !!this.ch[e.id]) this.emit(n ? 'recon' : 'recoff', { p: e.p }); this.ch[e.id] = n; } else if (e.t === 'door') { const n = this.test(e.on); if (n !== !!e.want) { e.want = n; if (this.t > .1) this.emit(n ? 'open' : 'close', { p: e.p, exit: e.exit }); } e.open = clamp(e.open + (n ? dt : -dt) * 2.6, 0, 1); } else if (e.t === 'scan') { const n = this.ents.some(b => b.kind === 'turret' && b.type === 'bad' && b !== this.held && abs(b.c[0] - e.p[0]) < .8 && abs(b.c[2] - e.p[2]) < .8 && abs(b.c[1] - e.p[1] - .8) < .6 && (b.safe = 1)); if (n && !e.lit) { e.lit = 1; this.emit('scanbad', { p: e.p }); } this.ch[e.id] = !!e.lit; } else if (e.t === 'tur' && e.resp) { if (!e.ent || e.ent.dead) { e.rt = (e.rt == null ? 2.2 : e.rt) - dt; if (e.rt <= 0) { e.rt = null; if (e.ent) this.kill(e.ent, 'old'); this.mkTur(e); this.emit('spawn', { p: e.ent.c }); } } } else if (e.t === 'or') { this.ch[e.id] = e.of.some(s => this.test(s)); } }
  }
  use() { // E: 잡기·놓기·스위치
    if (this.held) { const h = this.held; this.held = null; h.v = add(mul(this.pl.v, 1), [0, 0, 0]); const m = len(h.v); if (m > 6) h.v = mul(h.v, 6 / m); this.emit('drop', { p: h.c }); return 'drop'; }
    const best = this.target(); if (!best) { this.emit('nope'); return null; } if (best.t === 'ped') { if (best.time) best.left = best.time; else best.latch = !best.toggle || !best.latch; this.emit('press', { p: best.p }); return 'ped'; } if (best.kind === 'turret') { best.on = false; best.grabbed = true; if (best.type === 'bad') { best.fuse = best.fuse || FUSE; best.safe = 0; } } this.held = best; best.block = 0; best.fresh = 0; this.emit('grab', { p: best.c, type: best.type }); return 'grab';
  }
  target() { const seg = this.reach(2.7); let best = null, bd = 9; for (const s of seg) for (const e of [...this.ents, ...this.els.filter(e => e.t === 'ped')]) { const mn = e.t ? [e.p[0] - .3, e.p[1] + .5, e.p[2] - .3] : sub(e.c, e.h), mx = e.t ? [e.p[0] + .3, e.p[1] + 1.35, e.p[2] + .3] : add(e.c, e.h), pad = .18, t = this.boxRay(s.o, s.d, mn.map(v => v - pad), mx.map(v => v + pad)); if (t >= 0 && t <= s.len && s.off + t < bd) { bd = s.off + t; best = e; } } return best; }
  reach(R) { let o = this.eye(), d = this.fwd(), off = 0; const out = []; for (let i = 0; i < 3 && R > 0; i++) { const h = this.ray(o, d, R), L = h ? h.t : R; out.push({ o, d, len: L, off }); const q = h && this.portalAt(h); if (!q) break; off += L; R -= L; o = add(this.mapP(q[0], q[1], h.p), q[1].n, .01); d = this.mapV(q[0], q[1], d); } return out; }
  player(dt, I) {
    const pl = this.pl, sy = sin(this.yaw), cy = cos(this.yaw); let wx = sy * I.f - cy * I.s, wz = cy * I.f + sy * I.s; const wl = hypot(wx, wz); if (wl > 1) { wx /= wl; wz /= wl; } pl.wish = [wx, 0, wz]; const v = pl.v;
    if (I.jump) pl.jb = .14; else pl.jb = max(0, (pl.jb || 0) - dt); const F = this.inFunnel(pl); pl.funnel = !!F;
    if (F) { pl.launched = 0; const s = F.s, tgt = add(mul(s.d, F.speed), [wx * 2.6, 0, wz * 2.6]); const l = sub(add(s.a, s.d, dot(sub(pl.c, s.a), s.d)), pl.c); for (let k = 0; k < 3; k++) v[k] += (tgt[k] + l[k] * (k === 1 || wl < .1 ? 3.2 : abs(s.d[1]) > .5 ? 0 : .8) - v[k]) * min(1, dt * 9); pl.ground = null; }
    else if (pl.ground) {
      const gel = pl.gel === 2, sp = gel ? 13.5 : WALK, tx = wx * sp, tz = wz * sp, cur = hypot(v[0], v[2]), acc = wl > .05 ? (gel ? 26 : cur > sp + .5 ? 26 : 60) : gel ? 14 : 48, dx = tx - v[0], dz = tz - v[2], m = hypot(dx, dz) || 1, k = min(1, acc * dt / m); v[0] += dx * k; v[2] += dz * k;
    } else if (wl > .05) { const cur = v[0] * wx + v[2] * wz, a = min((pl.launched ? 1.2 : 15) * dt, max(0, WALK * wl - cur)); v[0] += wx * a; v[2] += wz * a; } else if (!pl.launched && hypot(v[0], v[2]) < 5.4) { const k = Math.exp(-dt * 4.5); v[0] *= k; v[2] *= k; }
    pl.coy = pl.ground ? .09 : max(0, (pl.coy || 0) - dt); if (pl.jb > 0 && pl.coy > 0 && !F) { v[1] = max(v[1], 0) + (pl.gel === 1 ? BOUNCE : JUMP); if (pl.gel === 1) this.emit('boing', { p: pl.c }); else this.emit('jump'); pl.jb = 0; pl.coy = 0; pl.ground = null; }
    if (!F) v[1] = max(v[1] - G * dt, -30);
    this.funnelIn(pl, dt); const vy0 = v[1], vh = [v[0], v[2]], e0 = this.eye(), hit = this.move(pl, mul(v, dt), dt), was = pl.ground; pl.ground = null;
    if (was && (hit.x || hit.z)) for (const w of [hit.wx, hit.wz]) if (w && w.max && !(w.e && w.e.t === 'door')) { const up = w.max[1] - (pl.c[1] - pl.h[1]); if (up > .001 && up < .37) { pl.c[1] += up + .002; pl.off[1] -= up; const h2 = this.move(pl, [v[0] * dt, 0, v[2] * dt], dt); hit.x = h2.x; hit.z = h2.z; hit.wx = h2.wx; hit.wz = h2.wz; break; } } // 낮은 턱은 걸어 올라감
    const e1 = this.eye();
    if (hit.y < 0) { pl.launched = 0; pl.ground = hit.wy; pl.gel = this.gelUnder(pl); if (pl.gel === 1 && vy0 < -3.2 && !I.duck) { v[1] = max(-vy0, BOUNCE); pl.ground = null; this.emit('boing', { p: pl.c }); } else { if (!was && vy0 < -4) this.emit('land', { v: -vy0, gel: pl.gel }); v[1] = 0; } } else if (hit.y > 0) v[1] = min(v[1], 0); else pl.gel = 0;
    for (const [k, w, j] of [[0, hit.wx, hit.x], [2, hit.wz, hit.z]]) if (j) { const sp = abs(k ? vh[1] : vh[0]); if (w && w.v === 1 && !was && sp > 3.5 && this.g.p[this.g.i(w.x, w.y, w.z) * 6 + (k + (j > 0 ? 1 : 0))] === 1) { v[k] = -j * max(sp, 8); v[1] = max(v[1], 7); this.emit('boing', { p: pl.c }); } else v[k] = 0; }
    const X = this.cross(pl, e0, e1); if (X) this.through(pl, X, e1);
    pl.hp = min(100, pl.hp + (this.t - (pl.hurt || -9) > 2.5 ? 30 * dt : 0));
  }
  gelUnder(pl) { const y = pl.c[1] - pl.h[1] - .08, g = this.g; for (const [a, b] of [[0, 0], [.3, 0], [-.3, 0], [0, .3], [0, -.3]]) { const x = floor(pl.c[0] + a), z = floor(pl.c[2] + b), Y = floor(y); if (g.at(x, Y, z) === 1) { const k = g.p[g.i(x, Y, z) * 6 + 2]; if (k || !a && !b && 0) return k; } } return 0; }
  // 바닥 통로로 떨어질 때 가운데로 살짝 모아 줌
  funnelIn(e, dt) { if (!this.open() || e.v[1] > -5) return; for (const P of this.portals) { if (P.n[1] < .5) continue; const l = this.local(P, e.c); if (l[2] > 0 && l[2] < 7 && abs(l[0]) < 1.3 && abs(l[1]) < 1.7) { const k = min(1, dt * 7); e.c = add(add(e.c, P.r, -l[0] * k * .6), P.u, -sign(l[1]) * max(0, abs(l[1]) - .25) * k * .6); const a = dot(e.v, P.r), b = dot(e.v, P.u); if (!e.wish || hypot(e.wish[0], e.wish[2]) < .3 || abs(a) + abs(b) < 2.5) e.v = add(add(e.v, P.r, -a * k), P.u, -b * k); } } }
  through(e, [A, B], pt) {
    const isP = e === this.pl, np = this.mapP(A, B, pt); let v = this.mapV(A, B, e.v); const out = dot(v, B.n); const need = B.n[1] > .5 ? (isP ? 7.6 : 5) : 1.2; if (out < need) v = add(v, B.n, need - out); const m = len(v); if (m > 32) v = mul(v, 32 / m);
    if (isP) {
      const f = this.mapV(A, B, this.fwd()), Q = this.viewBasis(this.yaw, this.pitch, this.tilt), R = Q.map(k => this.mapV(A, B, k)); this.pitch = Math.asin(clamp(f[1], -1, 1)); if (abs(f[1]) < .98) this.yaw = Math.atan2(f[0], f[2]); else { const u = this.mapV(A, B, Q[1]); this.yaw = Math.atan2(-sign(f[1]) * u[0], -sign(f[1]) * u[2]); } this.pitch = clamp(this.pitch, -1.553, 1.553);
      this.tilt = this.relQ(R, this.viewBasis(this.yaw, this.pitch, null)); this.turned = true;
      let c = add(np, [0, -(EYE - .85), 0]); const l = this.local(B, c), ex = k => abs(k[0]) * e.h[0] + abs(k[1]) * e.h[1] + abs(k[2]) * e.h[2], mu = PW - ex(B.r), mv = max(0, PH - ex(B.u)); c = add(add(c, B.r, clamp(l[0], -mu, mu) - l[0]), B.u, clamp(l[1], -mv, mv) - l[1]); e.c = c; const en = this.eye(); e.off = add(e.off.every(x => abs(x) < 1e-3) ? [0, 0, 0] : this.mapV(A, B, e.off), sub(np, en)); e.ground = null; e.v = v; if (e.launched) e.launched = 1; this.emit('through', { v: m, from: A.c });
    } else { e.c = np; e.v = v; const f = this.mapV(A, B, [sin(e.yaw), 0, cos(e.yaw)]); if (hypot(f[0], f[2]) > .5) e.yaw = Math.atan2(f[0], f[2]); if (e !== this.held) this.emit('objthrough', { p: np }); const l = this.local(B, np), ex = k => abs(k[0]) * e.h[0] + abs(k[1]) * e.h[1] + abs(k[2]) * e.h[2]; const mu = max(0, PW - ex(B.r)), mv = max(0, PH - ex(B.u)); e.c = add(add(np, B.r, clamp(l[0], -mu, mu) - l[0]), B.u, clamp(l[1], -mv, mv) - l[1]); }
  }
  // 시야 축 [오른쪽, 위, 앞] (기울기 포함)
  viewBasis(yaw, pitch, q) { const c = cos(pitch), s = sin(pitch), f = [sin(yaw) * c, s, cos(yaw) * c], r = [-cos(yaw), 0, sin(yaw)], u = cross(r, f); return q ? [r, u, f].map(v => qrot(q, v)) : [r, u, f]; }
  relQ(R, S) { // S를 R로 돌리는 사원수
    const m = [0, 1, 2].map(i => [0, 1, 2].map(j => R[0][i] * S[0][j] + R[1][i] * S[1][j] + R[2][i] * S[2][j])), t = m[0][0] + m[1][1] + m[2][2]; let q; if (t > 0) { const s = sqrt(t + 1) * 2; q = [(m[2][1] - m[1][2]) / s, (m[0][2] - m[2][0]) / s, (m[1][0] - m[0][1]) / s, s / 4]; } else { const i = m[0][0] > m[1][1] ? (m[0][0] > m[2][2] ? 0 : 2) : m[1][1] > m[2][2] ? 1 : 2, j = (i + 1) % 3, k = (i + 2) % 3, s = sqrt(max(1e-9, 1 + m[i][i] - m[j][j] - m[k][k])) * 2; q = [0, 0, 0, 0]; q[i] = s / 4; q[j] = (m[j][i] + m[i][j]) / s; q[k] = (m[k][i] + m[i][k]) / s; q[3] = (m[k][j] - m[j][k]) / s; } return q[3] < 0 ? q.map(v => -v) : q;
  }
  carry(dt) {
    const h = this.held; if (!h) return; let o = this.eye(), d = this.fwd(); const p = max(this.pitch, -.75), c = cos(p); d = [sin(this.yaw) * c, sin(p), cos(this.yaw) * c]; let R = 1.65, yaw = this.yaw, crossed = false; const hh = this.ray(o, d, R), q = hh && this.portalAt(hh); let T; if (q) { crossed = true; const o2 = this.mapP(q[0], q[1], add(o, d, R)); T = o2; const f = this.mapV(q[0], q[1], d); yaw = Math.atan2(f[0], f[2]); } else T = add(o, d, R);
    let e = sub(T, h.c), L = len(e); if (L > 1.6) { const s = h.c; h.c = T; const bad = this.stuck(h); if (bad) { h.c = s; h.block = (h.block || 0) + dt; } else { h.v = [0, 0, 0]; e = [0, 0, 0]; L = 0; this.emit('blink'); } } else if (L > .9) h.block = (h.block || 0) + dt; else h.block = 0; if (h.block > .5) { this.held = null; h.v = [0, 0, 0]; this.emit('drop', { p: h.c }); return; }
    h.v = mul(e, min(1 / dt, 18)); const m = len(h.v); if (m > 26) h.v = mul(h.v, 26 / m); h.yaw = h.type === 'prism' ? this.snapYaw(h, yaw) : yaw;
  }
  // 프리즘 방향: 90° 단위나 수용체·다른 프리즘 쪽이면 딱 맞춰 줌
  snapYaw(h, yaw) { let best = yaw, bd = .13; for (let k = -2; k <= 2; k++) { const a = k * PI / 2, d = abs(wrap(yaw - a)); if (d < bd) { bd = d; best = a; } } for (const e of this.els) if (e.t === 'rec') { const a = Math.atan2(e.p[0] - h.c[0], e.p[2] - h.c[2]), d = abs(wrap(yaw - a)); if (d < .16 && d < bd + .05 && abs(e.p[1] - h.c[1]) < .9) { bd = d; best = a; } } return best; }
  stuck(e) { const E = .02, g = this.g; for (let z = floor(e.c[2] - e.h[2] + E); z <= floor(e.c[2] + e.h[2] - E); z++) for (let y = floor(e.c[1] - e.h[1] + E); y <= floor(e.c[1] + e.h[1] - E); y++) for (let x = floor(e.c[0] - e.h[0] + E); x <= floor(e.c[0] + e.h[0] - E); x++) if (T_SOLID(g.at(x, y, z)) && !(this.open() && this.portals.some(P => { const l = this.local(P, [x + .5, y + .5, z + .5]), m = this.local(P, e.c); return l[2] < 0 && l[2] > -2 && abs(m[0]) < PW && abs(m[1]) < PH && abs(m[2]) < 1; }))) return true; return false; }
  entity(e, dt) {
    const held = e === this.held, F = !held && this.inFunnel(e); if (F) { const l = sub(add(F.s.a, F.s.d, dot(sub(e.c, F.s.a), F.s.d)), e.c); for (let k = 0; k < 3; k++) e.v[k] += (F.s.d[k] * F.speed + l[k] * 3.5 - e.v[k]) * min(1, dt * 9); e.fly = 0; } else if (!held) { e.v[1] = max(e.v[1] - G * dt, -30); if (e.ground) { const f = Math.exp(-dt * 9); e.v[0] *= f; e.v[2] *= f; } } if (!held) this.funnelIn(e, dt);
    const v = e.v, vy = v[1], c0 = e.c.slice(), hit = this.move(e, mul(v, dt), dt); e.ground = null; if (hit.y) { if (hit.y < 0) { e.ground = hit.wy; if (e.fly) v[0] = v[2] = 0; e.fly = 0; if (vy < -4 && !held) this.emit('thud', { p: e.c, v: -vy }); if (e.kind === 'turret') { if (e.type === 'bad') { if (vy < -7.5 && !held) this.killTurret(e); } else if (vy < -5 || e.grabbed && !held) this.killTurret(e); } } if (!held) v[1] = 0; } if (!held) { if (hit.x) v[0] = 0; if (hit.z) v[2] = 0; }
    if (e.kind === 'turret' && e.type === 'bad' && !held && [hit.wx, hit.wz, hit.wy].some(w => w && w.e && (w.e.t === 'pane' || w.e.kind === 'turret' && w.e.on && w.e.type !== 'bad'))) return this.killTurret(e);
    if (e.kind === 'turret' && e.on && [hit.wx, hit.wz].some(w => w && w.e && w.e.kind === 'cube')) this.killTurret(e);
    if (e.type === 'frank') this.frank(e, dt, held); if (e.fuse != null && !e.safe) { const b = Math.ceil(e.fuse * 2); e.fuse -= dt; if (Math.ceil(e.fuse * 2) !== b) this.emit('fuse', { p: e.c, left: e.fuse }); if (e.fuse <= 0) return this.killTurret(e); }
    if (e.kind === 'cube') for (const w of [hit.wx, hit.wz, hit.wy]) if (w && w.e && w.e.kind === 'turret' && w.e.on) this.killTurret(w.e);
    const X = this.cross(e, c0, e.c); if (X) { this.through(e, X, e.c); if (e.kind === 'turret' && e.type !== 'bad') this.killTurret(e); } if (!this.ents.includes(e)) return; const f = this.g.at(floor(e.c[0]), floor(e.c[1] - e.h[1] + .1), floor(e.c[2])); if (f === 3) { this.emit('splash', { p: e.c }); this.kill(e, 'acid'); }
  }
  killTurret(e) { if (e.dead) return; if (e.type === 'bad') { e.dead = true; const p = e.c.slice(); this.kill(e, 'boom'); this.explode(p, 3, 46); return; } e.on = false; e.dead = true; this.emit('turretoff', { p: e.c }); }

  // 프랑켄 터렛: 다리 달린 상자. 깡충깡충 다가와 들이받고, 잡으면 다리를 접는다
  frank(e, dt, held) {
    const pl = this.pl, d = sub(pl.c, e.c), L = hypot(d[0], d[2]); if (held) { e.nap = 1.6; e.fold = 1; return; } e.nap = max(0, (e.nap == null ? .8 : e.nap) - dt); e.bump = max(0, (e.bump || 0) - dt);
    const rest = this.els.some(q => q.t === 'btn' && hypot(q.p[0] - e.c[0], q.p[2] - e.c[2]) < .95 && abs(q.p[1] + .55 - e.c[1]) < .4); e.fold = rest ? 1 : e.nap > 0 ? e.fold : 0; if (rest) { if (!e.rest) this.emit('fold', { p: e.c }); e.rest = 1; return; } e.rest = 0;
    if (L < 1.02 && abs(d[1]) < 1.2 && !e.bump && e.nap <= 0) { e.bump = 1.1; this.hurt(14, '프랑켄 터렛'); pl.v[0] += d[0] / (L || 1) * 5; pl.v[2] += d[2] / (L || 1) * 5; pl.v[1] = max(pl.v[1], 2.6); pl.ground = null; this.emit('bump', { p: e.c }); return; }
    if (e.ground && e.nap <= 0 && L < 24 && abs(d[1]) < 6) { e.nap = .55; const k = min(2.7, L * 1.6); e.v = [d[0] / (L || 1) * k, 3.3, d[2] / (L || 1) * k]; e.ground = null; e.yaw = Math.atan2(d[0], d[2]); this.emit('hop', { p: e.c }); }
  }
  // 폭발: 금 간 유리를 깨고, 터렛을 쓰러뜨리고, 상자를 밀어낸다
  explode(p, r, dmg, src) {
    this.emit('boom', { p, r }); const pl = this.pl, D = len(sub(pl.c, p)); if (D < r + .4) { this.hurt(dmg * clamp(1.25 - D / (r + .4), .25, 1), src || '폭발'); const u = mul(sub(pl.c, p), 1 / (D || 1)); pl.v = add(pl.v, u, 4 * (1 - D / (r + 1))); }
    for (const e of this.ents.slice()) { const d = sub(e.c, p), L = len(d); if (L > r + .3) continue; if (e.kind === 'turret') { if (e.type === 'bad') { if (!e.safe) e.fuse = min(e.fuse || 9, .15); } else if (!e.dead) { e.v = add(mul(d, 3 / (L || 1)), [0, 3, 0]); this.killTurret(e); } } else if (e !== this.held) e.v = add(e.v, d, 4 / (L * L + .6)); }
    for (const e of this.els) if (e.t === 'pane' && !e.broken) { const q = [0, 1, 2].map(k => clamp(p[k], e.min[k], e.max[k])); if (len(sub(q, p)) < min(r, 1.7)) { e.broken = 1; if (e.id) this.ch[e.id] = true; this.emit('glass', { min: e.min, max: e.max, p: q }); } } else if (e.t === 'rkt' && !(e.dead > 0) && this.test(e.on)) { if (len(sub(add(e.p, [0, 1, 0]), p)) < 1.7) { e.dead = e.resp || 14; e.tr = e.lk = 0; this.emit('turretoff', { p: add(e.p, [0, 1.2, 0]), rkt: 1 }); } }
  }
  // 로켓 터렛: 따라보다가(노란 선) 멈춰 조준하고(노란 선) 쏜다
  rocketTur(dt) {
    const pl = this.pl; for (const e of this.els) if (e.t === 'rkt') {
      if (!this.test(e.on)) { e.tr = e.lk = 0; e.up = 0; continue; } e.up = min(1, (e.up || 0) + dt * 1.5); if (e.dead > 0) { e.dead -= dt; if (e.dead <= 0) this.emit('rkup', { p: e.p }); e.see = 0; continue; } const o = add(e.p, [0, 1.35, 0]), d = sub(pl.c, o), L = len(d), u = mul(d, 1 / (L || 1)); e.cd = max(0, e.cd - dt);
      if (e.lk > 0) { e.lk -= dt; if (e.lk <= 0) { this.rockets.push({ c: add(o, e.aim, .75), d: e.aim.slice(), t: 0, src: e }); e.cd = 2.7; e.tr = 0; this.emit('rfire', { p: o }); } continue; }
      let see = L < 46 && e.up >= 1; if (see) { if (this.ray(o, u, L, true)) see = false; else for (const s of this.solids(pl)) if (s.e !== e && !(s.e && (s.e.t === 'pane' || s.e.kind)) && !s.bridge) { const t = this.boxRay(o, u, s.min, s.max); if (t >= 0 && t < L) { see = false; break; } } } e.see = see;
      if (see) { const k = min(1, dt * 9); const a = add(mul(e.aim, 1 - k), u, k), m = len(a) || 1; e.aim = mul(a, 1 / m); if (e.cd <= 0) { if (!e.tr) this.emit('rtrack', { p: o }); e.tr += dt; if (e.tr > 1.25 && dot(e.aim, u) > .995) { e.lk = .5; e.aim = u; this.emit('rlock', { p: o }); } } } else e.tr = max(0, e.tr - dt * 2);
    }
  }
  rocketFly(dt) {
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i]; r.t += dt; let left = 14 * dt, boom = null; for (let n = 0; n < 3 && left > 0 && !boom; n++) {
        const h = this.ray(r.c, r.d, left + .001); let L = h ? h.t : left, hit = h ? 'wall' : null; if (r.t > .12) { const t = this.boxRay(r.c, r.d, sub(this.pl.c, this.pl.h), add(this.pl.c, this.pl.h)); if (t >= 0 && t <= L) { L = t; hit = 'pl'; } }
        for (const s of this.solids(null)) if (s.e !== this.pl && !s.bridge && !(s.e === r.src && r.t < .5)) { const t = this.boxRay(r.c, r.d, s.min.map(v => v - .08), s.max.map(v => v + .08)); if (t >= 0 && t <= L) { L = t; hit = 'thing'; } }
        const B = this.boss; if (B && B.m !== 'end') { const q = sub(B.c, r.c), a = dot(q, r.d), m = len(sub(q, mul(r.d, a))); if (m < 1.9 && a > -.5 && a - sqrt(max(0, 3.61 - m * m)) <= L) { this.bossHit(r); boom = add(r.c, r.d, max(0, a - 1.9)); break; } }
        const q = hit === 'wall' && this.portalAt(h); if (q) { left -= h.t; r.c = add(this.mapP(q[0], q[1], h.p), q[1].n, .03); r.d = this.mapV(q[0], q[1], r.d); r.warp = 1; this.emit('objthrough', { p: r.c }); continue; } r.c = add(r.c, r.d, L); if (hit) boom = r.c; break;
      }
      if (boom || r.t > 9) { this.rockets.splice(i, 1); if (boom) this.explode(add(boom, r.d, -.1), 2.1, 68, '로켓 터렛'); }
    }
  }
  // ───────── 최종 보스: 지노스. 로켓을 되돌려 맞히면 코어가 떨어지고, 코어를 소각로에 버리면 한 겹 벗겨진다
  bossHit(r) {
    const b = this.boss; if (b.m !== 'idle') return; const f = mul(r.d, -1), g = sub(this.pl.c, b.c), k = (f[0] * g[0] + f[2] * g[2]) / (hypot(f[0], f[2]) * hypot(g[0], g[2]) || 1); if (b.ph > 0 && k > .25) { b.sh = this.t; this.emit('bshield', { p: b.c }); return; }
    b.m = 'stun'; b.st = 45; b.hit = this.t; b.slams = []; const d = [g[0], 0, g[2]], m = len(d) || 1; const e = { kind: 'cube', type: 'core', n: b.ph, c: [b.c[0], b.c[1] - 2.6, b.c[2]], h: [.42, .42, .42], v: [d[0] / m * 3, 0, d[2] / m * 3], yaw: 0, el: { p: b.c }, fresh: 1 }; b.core = e; this.ents.push(e); this.emit('bhit', { p: b.c, n: b.ph });
  }
  coreGone(why) { const b = this.boss; b.core = null; if (why !== 'acid') { if (b.m === 'stun') b.m = 'idle'; return; } b.ph++; b.tox = TOX; b.at = 4; this.emit('bcore', { n: b.ph - 1 }); this.ch['ph' + b.ph] = true; if (b.ph >= 3) { b.m = 'final'; for (const e of this.ents.slice()) if (e.type === 'frank' || e.kind === 'turret') this.kill(e, 'old'); this.emit('bfinal', { p: b.c }); } else b.m = 'idle'; }
  bossStep(dt) {
    const b = this.boss, pl = this.pl; if (b.m === 'end') { b.et += dt; if (b.et > 3.2 && !this.done) { this.done = true; this.emit('clear'); } return; } if (this.t < 1) return;
    if (this.t > 3 || b.ph) b.tox -= dt; if (b.tox <= 0) { b.tox = TOX; return this.die('냉각 가스'); }
    const R = [1.2, 2.2, 4][b.ph] || 0, w = [.35, .4, .55][b.ph] || 0; let T; if (b.m === 'idle') { b.a += dt * w; T = [b.p[0] + cos(b.a) * R, b.p[1] + sin(this.t * .9) * .25, b.p[2] + sin(b.a) * R]; } else if (b.m === 'stun') T = [b.c[0], b.p[1] - 1.1, b.c[2]]; else T = [b.p[0], b.g + 2.9, b.p[2]]; b.c = add(b.c, sub(T, b.c), min(1, dt * 2.2));
    for (let i = b.slams.length - 1; i >= 0; i--) { const s = b.slams[i]; s.t -= dt; if (s.t <= 0) { b.slams.splice(i, 1); this.emit('slam', { p: s.p }); if (hypot(pl.c[0] - s.p[0], pl.c[2] - s.p[2]) < 1.75 && pl.c[1] - s.p[1] < 1.8) { this.hurt(40, '지노스'); pl.v[1] = 4; pl.ground = null; } } }
    if (b.m === 'stun') { b.st -= dt; if (b.st <= 0) { if (b.core) this.kill(b.core, 'back'); b.m = 'idle'; this.emit('bback', { p: b.c }); } }
    if (b.m === 'final') { let r = this.ents.find(e => e.type === 'ribo'); if (!r) { r = { kind: 'cube', type: 'ribo', c: [b.r[0], b.r[1] + .5, b.r[2]], h: [.42, .42, .42], v: [0, 0, 0], yaw: 0, el: { p: b.r }, fresh: 1 }; this.ents.push(r); this.emit('spawn', { p: r.c }); } if (hypot(r.c[0] - b.c[0], r.c[2] - b.c[2]) < 2.1 && b.c[1] - b.g < 3.6 && r.c[1] > b.g) { this.kill(r, 'plug'); b.m = 'end'; b.et = 0; this.rockets.length = 0; this.emit('bplug', { p: b.c }); } }
    if (b.m === 'idle') { b.at -= dt; if (b.at <= 0) { b.at = [6.5, 5.5, 4.5][b.ph]; const n = b.ph === 2 ? 3 : 1; for (let i = 0; i < n; i++) { const p = i ? [pl.c[0] + (i === 1 ? 2.8 : -2.8), b.g, pl.c[2] + (i === 1 ? 1.2 : -1.2)] : [pl.c[0], b.g, pl.c[2]]; b.slams.push({ p, t: 1.25 + i * .25, T: 1.25 + i * .25 }); } this.emit('warn', { p: pl.c }); }
      if (b.ph > 0) { b.th -= dt; if (b.th <= 0) { const k = b.ph === 1 ? 'bad' : 'frank', n = this.ents.filter(e => e.type === k).length; b.th = b.ph === 1 ? 11 : 13; if (n < 2) { const d = sub(pl.c, b.c), q = 1.1, el = { p: b.c }; const e = k === 'bad' ? { kind: 'turret', type: 'bad', c: add(b.c, [0, -2.2, 0]), h: [.3, .6, .3], v: [d[0] / q * .75, 1, d[2] / q * .75], yaw: 0, on: true, fly: 1, el } : { kind: 'cube', type: 'frank', c: add(b.c, [0, -2.4, 0]), h: [.45, .45, .45], v: [d[0] / q * .5, 1, d[2] / q * .5], yaw: 0, fly: 1, el }; this.ents.push(e); this.emit('throw', { p: b.c }); } } } }
  }

  // ───────── 빔·다리·수송류: 통로를 지나며 꺾임
  traceAll() {
    this.beams = []; this.bridges = []; this.funnels = []; for (const e of this.els) if (e.t === 'rec') e.lit = false; const pads = [];
    for (const e of this.els) if (e.t === 'bri' && this.test(e.on)) this.line(e.p, DIR[dirOf(e.d)], (s, L, up) => { const a = s.o, b = add(s.o, s.d, L), sd = cross(s.d, up), ex = [0, 1, 2].map(k => abs(sd[k]) * 1 + abs(up[k]) * .06); this.bridges.push({ min: [0, 1, 2].map(k => min(a[k], b[k]) - ex[k]), max: [0, 1, 2].map(k => max(a[k], b[k]) + ex[k]), e, bridge: 1, a, b, up, sd }); }, e.up ? DIR[dirOf(e.up)] : [0, 1, 0]);
    for (const e of this.els) if (e.t === 'fun' && this.test(e.on)) { const rev = e.rev && this.test(e.rev), sg = []; this.line(e.p, DIR[dirOf(e.d)], (s, L) => sg.push({ a: rev ? add(s.o, s.d, L) : s.o, d: rev ? mul(s.d, -1) : s.d, len: L, o: s.o, od: s.d })); this.funnels.push({ e, rev, seg: sg, speed: e.speed || 3.6 }); }
    for (const e of this.els) if (e.t === 'las' && this.test(e.on)) this.laser(e.p, DIR[dirOf(e.d)], 0, e);
  }
  line(o, d, cb, up) { let R = 90; for (let i = 0; i < 6 && R > 0; i++) { const h = this.ray(add(o, d, .02), d, R, true); let L = h ? h.t + .02 : R; for (const e of this.els) if (e.t === 'door' && e.open < .6) { const b = this.doorBox(e), t = this.boxRay(o, d, b.min, b.max); if (t > 0 && t < L) { cb({ o, d }, t, up); return; } } cb({ o, d }, L, up); const q = h && this.portalAt(h); if (!q) return; R -= L; o = this.mapP(q[0], q[1], h.p); o = add(o, q[1].n, -this.local(q[1], o)[2]); d = this.mapV(q[0], q[1], d); if (up) up = this.mapV(q[0], q[1], up); } }
  laser(o, d, depth, src, skip) {
    for (let i = 0; i < 9; i++) {
      const h = this.ray(add(o, d, .01), d, 90, true); let L = h ? h.t + .01 : 90, hitE = null; for (const e of this.ents) { if (e === skip || e.dead) continue; const t = this.boxRay(o, d, sub(e.c, e.h), add(e.c, e.h)); if (t > 0 && t < L) { L = t; hitE = e; } } for (const e of this.els) { let b = null; if (e.t === 'door' && e.open < .6) b = this.doorBox(e); else if (e.t === 'plat') b = { min: sub(e.pos, e.half), max: add(e.pos, e.half) }; if (b) { const t = this.boxRay(o, d, b.min, b.max); if (t > 0 && t < L) { L = t; hitE = b; } } }
      const pt = this.boxRay(o, d, sub(this.pl.c, this.pl.h), add(this.pl.c, this.pl.h)); if (pt >= 0 && pt < L) { this.burn = this.t; if (pt > .05) { L = pt; hitE = this.pl; } }
      const end = add(o, d, L); for (const e of this.els) if (e.t === 'rec' && !(hitE && len(sub(end, e.p)) > .8)) { const D = DIR[dirOf(e.d)]; if (dot(D, d) < -.2 && len(sub(end, e.p)) < .72) e.lit = true; } this.beams.push({ a: o, b: end, end: !(h && !hitE && this.portalAt(h)), red: src.red });
      if (hitE && hitE.kind === 'cube' && hitE.type === 'prism' && depth < 6 && !(hitE.lastT === this.t && hitE.lastS === src && 0)) { if (this.beams.length > 40) return; const f = [sin(hitE.yaw), 0, cos(hitE.yaw)]; hitE.glow = this.t; return this.laser(hitE.c.slice(), f, depth + 1, src, hitE); }
      if (hitE && hitE.kind === 'turret' && hitE.on) { hitE.heat = (hitE.heat || 0) + 1; if (hitE.heat > 60) this.killTurret(hitE); } if (hitE) return; const q = h && this.portalAt(h); if (!q) return; o = this.mapP(q[0], q[1], h.p); d = this.mapV(q[0], q[1], d); skip = null;
    }
  }
  inFunnel(e) { for (const F of this.funnels) for (const s of F.seg) { const r = sub(e.c, s.a), a = dot(r, s.d); if (a < -.5 || a > s.len + .5) continue; const q = sub(r, mul(s.d, a)); if (abs(q[0]) < .95 && abs(q[1]) < 1.05 && abs(q[2]) < .95) return { s, speed: F.speed }; } return null; }

  // ───────── 젤
  gels(dt) {
    for (const e of this.els) if (e.t === 'gel' && this.test(e.on)) { e.acc += dt * 7; while (e.acc > 1) { e.acc--; const j = this.jit = ((this.jit || 1) * 16807) % 2147483647, r = (j % 1000 / 1000 - .5) * .3, r2 = (j % 777 / 777 - .5) * .3; const d = e.d ? DIR[dirOf(e.d)] : [0, -1, 0]; this.blobs.push({ c: [e.p[0] + r, e.p[1], e.p[2] + r2], v: mul(d, 3), k: e.k, t: 0, h: [.12, .12, .12] }); } }
    for (let i = this.blobs.length - 1; i >= 0; i--) { const b = this.blobs[i]; b.t += dt; const F = this.funnels.length && this.inFunnel(b); if (F) { const l = sub(add(F.s.a, F.s.d, dot(sub(b.c, F.s.a), F.s.d)), b.c); for (let k = 0; k < 3; k++) b.v[k] += (F.s.d[k] * F.speed * 1.2 + l[k] * 2 - b.v[k]) * min(1, dt * 6); } else b.v[1] = max(b.v[1] - G * dt, -30);
      let left = len(b.v) * dt, d = mul(b.v, 1 / (len(b.v) || 1)), dead = b.t > 9; for (let n = 0; n < 3 && left > 0; n++) { const h = this.ray(b.c, d, left + .001, 'gel'); let sh = null; for (const s of this.bridges) { const t = this.boxRay(b.c, d, s.min, s.max); if (t >= 0 && t < left && (!h || t < h.t)) sh = s; } for (const e of this.els) if (e.t === 'door' && e.open < .6) { const q = this.doorBox(e), t = this.boxRay(b.c, d, q.min, q.max); if (t >= 0 && t < left && (!h || t < h.t)) sh = e; } if (sh) { dead = true; break; } if (!h) { b.c = add(b.c, d, left); break; } const q = this.portalAt(h); if (q) { left -= h.t; b.c = add(this.mapP(q[0], q[1], h.p), q[1].n, .02); b.v = this.mapV(q[0], q[1], b.v); d = this.mapV(q[0], q[1], d); const o = dot(b.v, q[1].n); if (o < 3) b.v = add(b.v, q[1].n, 3 - o); continue; } if (h.v === 1) this.splat(h, b.k); dead = true; break; }
      if (this.g.at(floor(b.c[0]), floor(b.c[1]), floor(b.c[2])) === 3) dead = true; if (dead) this.blobs.splice(i, 1); }
  }
  splat(h, k) { const g = this.g, nd = h.nd, ax = nd >> 1, o = [0, 1, 2].filter(a => a !== ax), D = DIR[nd]; let ch = false; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const q = [h.x, h.y, h.z]; q[o[0]] += a; q[o[1]] += b; const m = [0, 1, 2].map(i => q[i] + .5), dx = m[o[0]] - h.p[o[0]], dy = m[o[1]] - h.p[o[1]]; if (hypot(dx, dy) > 1.62 && (a || b)) continue; if (g.at(...q) !== 1 || q.some((v, i) => v < 0 || v >= [g.X, g.Y, g.Z][i])) continue; const f = g.at(q[0] + D[0], q[1] + D[1], q[2] + D[2]); if (T_SOLID(f)) continue; const i = g.i(...q) * 6 + nd; if (g.p[i] !== k) { g.p[i] = k; ch = true; } } this.emit('splat', { p: h.p, n: D, g: k }); if (ch) g.pv++; }

  platforms(dt) { for (const e of this.els) if (e.t === 'plat') { const on = this.test(e.on), sp = (e.speed || 2) * dt, L = len(sub(e.q, e.p)); if (e.loop) { if (on) { e.k += sp / L * (e.dir || 1); if (e.k >= 1) { e.k = 1; e.dir = -1; } if (e.k <= 0) { e.k = 0; e.dir = 1; } } } else e.k = clamp(e.k + (on ? sp : -sp) / L, 0, 1); const np = add(e.p, sub(e.q, e.p), e.k), d = sub(np, e.pos); if (!len(d)) continue; const ride = b => abs(b.c[1] - b.h[1] - (e.pos[1] + e.half[1])) < .07 && abs(b.c[0] - e.pos[0]) < e.half[0] + b.h[0] && abs(b.c[2] - e.pos[2]) < e.half[2] + b.h[2]; const R = [this.pl, ...this.ents].filter(b => b !== this.held && ride(b)); e.pos = np; for (const b of R) { const y = b.c[1]; this.move(b, d, dt); if (d[1] > 0) b.c[1] = max(b.c[1], np[1] + e.half[1] + b.h[1] + .001); } } }
  turrets(dt) {
    this.shots = []; const pl = this.pl, eye = pl.c; for (const e of this.ents) if (e.kind === 'turret' && e.on && this.test(e.el.on)) { const o = add(e.c, [0, .25, 0]), d = sub(eye, o), L = len(d), f = [sin(e.yaw), 0, cos(e.yaw)]; let see = L < 22 && dot(d, f) / L > .72; if (see) { const u = mul(d, 1 / L), h = this.ray(o, u, L); if (h) see = false; else for (const s of [...this.solids(pl), ...(this.held ? [{ min: sub(this.held.c, [.5, 1, .5]), max: add(this.held.c, [.5, .5, .5]) }] : [])]) if (s.e !== e) { const t = this.boxRay(o, u, s.min, s.max); if (t >= 0 && t < L) { see = false; break; } } } if (see) { e.see = (e.see || 0) + dt; if (e.see > .55) { if (e.type === 'bad') { e.jam = (e.jam || 0) + dt; if (floor(e.jam * 5) !== floor((e.jam - dt) * 5)) { const j = floor(e.jam * 5) % 4; e.fire = this.t; if (j === 1) this.hurt(5, '불량 터렛'); this.emit('dud', { p: o }); this.shots.push([o, j === 1 ? eye : add(eye, [(j - 1.5) * 1.3, .8 + j * .3, (1.5 - j) * .9])]); } if (e.jam > 4.5 && e.fuse == null) e.fuse = 1.6; } else { this.hurt(dt * 30, '일반 터렛'); this.shots.push([o, eye]); e.fire = this.t; } } else if (e.see - dt <= 0) this.emit('alert', { p: e.c }); } else e.see = max(0, (e.see || 0) - dt * 2); }
    if (this.burn === this.t) this.hurt(dt * 60, '열 빔');
  }
  hurt(n, why) { const pl = this.pl; pl.hp -= n; pl.hurt = this.t; if (!pl.hs || this.t - pl.hs > .18) { pl.hs = this.t; this.emit('hurt'); } if (pl.hp <= 0) this.die(why || '터렛'); }
  die(why) { const pl = this.pl, s = this.cp; this.deaths++; this.emit('die', { why }); if (this.held) this.held = null; pl.c = [s.p[0], s.p[1] + .86, s.p[2]]; pl.v = [0, 0, 0]; pl.hp = 100; pl.launched = 0; pl.off = [0, 0, 0]; this.yaw = s.yaw; this.pitch = 0; this.turned = true; this.tilt = [0, 0, 0, 1]; this.rockets.length = 0; for (const e of this.els) if (e.t === 'rkt') { e.tr = e.lk = 0; e.cd = 2; } if (this.boss) { this.boss.tox = TOX; this.boss.slams = []; this.boss.at = 5; } }
  triggers(dt) {
    const pl = this.pl, inB = (p, a, b) => p[0] > a[0] && p[0] < b[0] && p[1] > a[1] && p[1] < b[1] && p[2] > a[2] && p[2] < b[2]; const f = [floor(pl.c[0]), floor(pl.c[1] - .85 + .05), floor(pl.c[2])]; if (this.g.at(...f) === 3 && pl.c[1] - .85 < f[1] + .75) { this.emit('splash', { p: pl.c }); this.die('산성액'); return; } if (pl.c[1] < -20) return this.die('추락');
    for (const e of this.els) { if (e.t === 'fiz' && this.test(e.on)) { const t = b => [0, 1, 2].every(k => b.c[k] + b.h[k] * .5 > e.min[k] && b.c[k] - b.h[k] * .5 < e.max[k]); if (t(pl)) { if (!e.in) this.emit('fizpass'); e.in = 1; this.clearPortals(); } else e.in = 0; for (const n of this.ents.slice()) if (t(n)) this.kill(n, 'fiz'); }
      else if (e.t === 'pad') { for (const b of [pl, ...this.ents]) { if (b === this.held || abs(b.c[0] - e.p[0]) > .8 || abs(b.c[2] - e.p[2]) > .8 || abs(b.c[1] - b.h[1] - e.p[1]) > .25 || b.v[1] > 2 || this.t - (b.padT || -9) < .3) continue; const T = e.T || 1.2, q = e.to; b.padT = this.t; const s = b.c; b.v = [(q[0] - s[0]) / T, (q[1] - s[1]) / T + G * T / 2, (q[2] - s[2]) / T]; b.ground = null; b.launched = 1; b.fly = 1; e.kick = this.t; this.emit('launch', { p: e.p }); } }
      else if (e.t === 'cp') { if (!e.hit && inB(pl.c, e.min, e.max)) { e.hit = 1; this.cp = { p: e.p, yaw: e.yaw || 0 }; this.emit('cp'); } } else if (e.t === 'gun') { if (!e.got && hypot(pl.c[0] - e.p[0], pl.c[2] - e.p[2]) < 1.1 && abs(pl.c[1] - e.p[1]) < 2) { e.got = 1; pl.gun |= e.lv; this.emit('gun', { lv: e.lv }); } } else if (e.t === 'note') { if (!e.got && hypot(pl.c[0] - e.p[0], pl.c[1] - e.p[1] - .6, pl.c[2] - e.p[2]) < 1.35) { e.got = 1; this.notes++; this.emit('note', { e }); } } else if (e.t === 'say') { if (!e.hit && (e.min ? inB(pl.c, e.min, e.max) : true) && this.test(e.on)) { e.hit = 1; this.emit('say', { id: e.id }); } } }
    const G0 = this.g.goal; if (G0 && inB(pl.c, G0.min, G0.max)) { this.done = true; this.emit('clear'); }
  }
}
const wrap = a => { a = (a + PI) % (2 * PI); if (a < 0) a += 2 * PI; return a - PI; };
export const qrot = (q, v) => { const [x, y, z, w] = q, t = [2 * (y * v[2] - z * v[1]), 2 * (z * v[0] - x * v[2]), 2 * (x * v[1] - y * v[0])]; return [v[0] + w * t[0] + y * t[2] - z * t[1], v[1] + w * t[1] + z * t[0] - x * t[2], v[2] + w * t[2] + x * t[1] - y * t[0]]; };
