// 바이오 게이트 자동 풀이 도구: 엔진을 화면 없이 돌려 각 방이 정말 풀리는지 확인
import { Sim, sub, add } from '../../games/bio-gate/sim.js';
const PI = Math.PI;
export class Bot {
  constructor(level, log) { this.s = new Sim(level); this.I = { f: 0, s: 0, jump: 0, yaw: this.s.yaw, pitch: 0, duck: false }; this.log = log; this.evs = []; }
  tick() { const s = this.s; s.step(1 / 120, this.I); if (s.turned) { s.turned = false; this.tele = true; } this.I.yaw = s.yaw; this.I.pitch = s.pitch; this.I.jump = 0; if (s.ev.length) { this.evs.push(...s.ev); if (this.log) for (const e of s.ev) if (!['jump', 'splat', 'tick', 'land'].includes(e.k)) console.log(s.t.toFixed(2), e.k, e.why || '', (e.p || e.id || []).toString().slice(0, 40)); s.ev.length = 0; } }
  look(p) { const e = this.s.eye(), d = sub(p, e); this.I.yaw = Math.atan2(d[0], d[2]); this.I.pitch = Math.atan2(d[1], Math.hypot(d[0], d[2])); this.s.yaw = this.I.yaw; this.s.pitch = this.I.pitch; }
  wait(t) { this.I.f = 0; for (let i = 0; i < t * 120; i++) this.tick(); return this; }
  until(f, t = 10, m = '') { this.I.f = 0; for (let i = 0; i < t * 120; i++) { if (f(this.s)) return this; this.tick(); } throw Error('기다림 실패 ' + m + ' ' + this.at()); }
  at() { return this.s.pl.c.map(v => v.toFixed(2)).join(','); }
  // 걸어가기. 통로를 지나면 멈춤. o.jump = 이 거리 안에서 점프, o.stop=false면 도착 때 그대로
  turn(x, z) { const p = this.s.pl.c, y = Math.atan2(x - p[0], z - p[2]); for (let i = 0; i < 200; i++) { let d = (y - this.s.yaw + 9 * PI) % (2 * PI) - PI; if (Math.abs(d) < .03) break; this.I.f = 0; this.I.yaw = this.s.yaw = this.s.yaw + Math.sign(d) * Math.min(Math.abs(d), .05); this.tick(); } }
  go(x, z, o = {}) { if (this.s.held && this.s.pl.ground) this.turn(x, z); const T = o.t || 8; this.tele = false; let j = o.jump; for (let i = 0; i < T * 120; i++) { const s = this.s, p = s.pl.c, dx = x - p[0], dz = z - p[2], L = Math.hypot(dx, dz); if (this.tele || s.done) { this.I.f = o.keep ? 1 : 0; return this; } if (L < (o.tol || .15) && (!o.air || s.pl.ground)) { this.I.f = 0; if (o.stop !== false) for (let k = 0; k < 30; k++) this.tick(); return this; } this.I.yaw = Math.atan2(dx, dz); s.yaw = this.I.yaw; if (j != null && (typeof j === 'function' ? j(p) : L < j)) { this.I.jump = 1; j = null; } this.I.f = o.f || 1; this.tick(); } throw Error(`못 감 (${x},${z}) 지금 ${this.at()} ` + (o.m || '')); }
  shoot(c, x, y, z) { this.look([x, y, z]); const P = this.s.shoot(c); if (!P) throw Error(`통로 실패 ${c} (${x},${y},${z}) 에서 ${this.at()} ` + JSON.stringify(this.s.ev.at(-1))); this.tick(); return this; }
  use(x, y, z) { this.look([x, y, z]); const r = this.s.use(); if (!r) throw Error(`잡기 실패 (${x},${y},${z}) 에서 ${this.at()}`); this.tick(); return this; }
  drop(x, y, z) { if (x != null) { this.look([x, y, z]); this.wait(.5); } this.s.use(); return this.wait(.4); }
  cube(i = 0) { return this.s.ents.filter(e => e.kind === 'cube')[i]; }
  grab(i = 0) { const c = this.cube(i).c; const p = this.s.pl.c, dx = c[0] - p[0], dz = c[2] - p[2], L = Math.hypot(dx, dz); if (L > 1.7) this.go(c[0] - dx / L * 1.4, c[2] - dz / L * 1.4); return this.use(...this.cube(i).c); }
  put(x, y, z) { const p = this.s.pl.c, dx = x - p[0], dz = z - p[2], L = Math.hypot(dx, dz); this.go(x - dx / L * 1.6, z - dz / L * 1.6); return this.drop(x, y + .4, z); }
  // 프리즘을 (cx,cz)에 놓아 (tx,tz)를 향하게
  prism(cx, cz, tx, tz) { const L = Math.hypot(tx - cx, tz - cz), a = (tx - cx) / L, b = (tz - cz) / L; this.go(cx - a * 1.35, cz - b * 1.35, { tol: .06 }); const y = this.s.pl.c[1] - .85 + .5; this.look([tx, y, tz]); this.I.pitch = this.s.pitch = -.62; this.wait(.5); this.I.yaw = this.s.yaw = Math.atan2(a, b); this.wait(.2); this.s.use(); return this.wait(.5); }
  out() { const g = this.s.g.goal; const d = this.s.els.find(e => e.exit); this.go(d.p[0] - g.d[0] * 1.2, d.p[2] - g.d[2] * 1.2); this.until(s => d.open > .9, 3, '문'); this.go(g.p[0], g.p[2], { t: 6 }); if (!this.s.done) throw Error('나가지 못함'); return this; }
  // 도약판까지 걸어가 날아가고, 착지하면 멈춤
  pad(x, z, t = 6) { const n = this.evs.filter(e => e.k === 'launch').length; for (let i = 0; i < t * 120; i++) { const p = this.s.pl.c; this.s.yaw = this.I.yaw = Math.atan2(x - p[0], z - p[2]); this.I.f = 1; this.tick(); if (this.evs.filter(e => e.k === 'launch').length > n) { this.wait(.1); return this.fly(); } } throw Error('도약판 못 밟음 ' + this.at()); }
  fly(t = 4) { this.I.f = 0; this.I.duck = true; for (let i = 0; i < t * 120; i++) { this.tick(); if (this.s.pl.ground) { this.I.duck = false; return this; } } throw Error('착지 못함 ' + this.at()); }
  // 칠해진 면 보기
  paint(k) { const g = this.s.g, o = {}; g.p.forEach((v, i) => { if (v === k) { const c = i / 6 | 0, nd = i % 6; const x = c % g.X, y = (c / g.X | 0) % g.Y, z = c / g.X / g.Y | 0; (o[nd] = o[nd] || []).push([x, y, z].join()); } }); for (const n in o) console.log('면', n, o[n].join(' ')); return this; }
  // 로켓 터렛을 유인: (x,z)에 서서 조준이 굳으면 (dx,dz)로 피한다
  lure(x, z, dx, dz, o = {}) { const n = o.n || 0; for (let q = 0; q < 9; q++) { this.go(x, z, { tol: .08 }); if (!this.s.rockets.length && !this.s.els.some(e => e.t === 'rkt' && e.lk > 0)) break; this.go(dx, dz, { t: 3, stop: false }); this.until(s => !s.rockets.length, 9); } const E0 = this.evs.length; this.until(() => this.evs.slice(E0).some(e => e.k === 'rlock' && (o.at == null || Math.abs(e.p[0] - o.at) < .5)), o.t || 26, '조준'); this.go(dx, dz, { stop: false, t: 3 }); const E1 = this.evs.length - 1; this.until(() => this.evs.slice(E0).some(e => e.k === 'boom' && e.r < 2.5), 9, '폭발'); return this.wait(.3); }
  broke(m) { if (!this.evs.some(e => e.k === 'glass')) throw Error('유리 안 깨짐 ' + (m || '') + JSON.stringify(this.evs.filter(e => e.k === 'boom').map(e => e.p.map(v => +v.toFixed(1))))); this.evs = this.evs.filter(e => e.k !== 'glass'); return this; }
  tur(k) { const L = this.s.ents.filter(e => e.kind === 'turret' && e.type === (k || 'bad') && !e.dead); return L[0]; }
  grabT(e) { const c = e.c, p = this.s.pl.c, dx = c[0] - p[0], dz = c[2] - p[2], L = Math.hypot(dx, dz); if (L > 1.6) this.go(c[0] - dx / L * 1.3, c[2] - dz / L * 1.3); return this.use(...e.c); }
  live() { return this.s.ents.filter(e => e.kind === 'turret' && e.type !== 'bad' && !e.dead).length; }
  frankCome(t = 12) { return this.until(s => s.ents.some(e => e.type === 'frank' && Math.hypot(e.c[0] - s.pl.c[0], e.c[2] - s.pl.c[2]) < 1.9 && Math.abs(e.c[1] - s.pl.c[1]) < 1), t, '프랑켄'); }
  grabF() { this.frankCome(); const p = this.s.pl.c, e = this.s.ents.filter(e => e.type === 'frank' && !e.rest).sort((a, b) => Math.hypot(a.c[0] - p[0], a.c[2] - p[2]) - Math.hypot(b.c[0] - p[0], b.c[2] - p[2]))[0]; return this.use(...e.c); }
  deaths() { return this.s.deaths; }
}
