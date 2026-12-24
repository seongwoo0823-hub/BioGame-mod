/* MISFOLD — 동작 계층: 자세(목표) → 관절마다 다른 스프링 → 발을 세계 좌표에 디딤 → 최종 자세
   골반이 먼저, 몸통·머리·손이 차례로 따라오고(관성·넘침), 손은 어깨를 중심으로 호를 그림 */
import { IX, NK, cl } from './rig.js';
const D = 180 / Math.PI, OM = new Float32Array(NK), ZE = new Float32Array(NK);
const set = (ks, o, z) => { for (const k of ks.split(' ')) { OM[IX[k]] = o; ZE[IX[k]] = z; } };
set('hx hy hz hw hp hr', 21, 0.85); set('sw sp sr', 17, 0.6); set('nw np nr', 13, 0.55); set('by bp br', 16, 0.62);
set('Lx Ly Lz Rx Ry Rz', 23, 0.62); set('lx ly lz rx ry rz lw lp rw rp', 24, 0.9); set('gx gy gz qx qy qz', 24, 1); set('ex ey ez cx cy cz kx kz', 15, 1); set('lo ro', 26, 1);
const wrap = (a) => { while (a > Math.PI) a -= 6.283185; while (a < -Math.PI) a += 6.283185; return a; };
const HL = IX.Lx, HR = IX.Rx;
/* 걸음 묶음: [키, 어긋남] */
const BI = [['l', 0], ['r', 0.5]], QU = [['l', 0], ['R', 0.06], ['r', 0.5], ['L', 0.56]], CR = [['L', 0], ['R', 0.5]];
export class Motion {
  constructor(rig, o = {}) {
    this.rig = rig; this.o = o; this.x = rig.cur.slice(); this.v = new Float32Array(NK); this.out = rig.cur.slice(); this.tg = rig.cur.slice();
    const S = rig.S, P = rig.RP; this.leg = (rig.limb.L.L1 + rig.limb.L.L2) / S; this.hipDy = (P.ulL.y - P.hip.y) / S; this.hipX = Math.abs(P.ulL.x) / S; this.ank = P.ftL.y / S; this.arm = (rig.limb.L.l1 + rig.limb.L.l2) / S;
    this.f = {}; for (const k of 'lrLR') this.f[k] = { x: 0, z: 0, w: 0, sx: 0, sz: 0, sw0: 0, u: -1, n: 0, t: 0.3 }; this.ph = Math.random(); this.pw = 0; this.cor = 0; this.px = NaN; this.vx = this.vz = this.ax = this.az = 0; this.dz = 0; this.mode = null; this.ev = 0;
  }
  reset() { this.x.set(this.rig.cur); this.v.fill(0); this.pw = 0; this.px = NaN; }
  /* 맞은 충격: 부위와 미는 방향(몸 기준)으로 관절에 속도를 줌 */
  kick(part, dx, dz, p) {
    const v = this.v, side = part.endsWith('L') ? 1 : part.endsWith('R') ? -1 : 0; v[IX.sp] += dz * p * 150; v[IX.sr] -= dx * p * 130; v[IX.hz] += dz * p * 0.5; v[IX.hx] += dx * p * 0.35; v[IX.hy] -= p * 0.35;
    if (part === 'hd') { v[IX.np] += dz * p * 520; v[IX.nr] -= dx * p * 420; v[IX.nw] += (Math.random() - 0.5) * p * 420; } else { v[IX.np] -= dz * p * 160; if (side) { v[IX.sw] -= side * dz * p * 420; v[IX.nw] += side * dz * p * 200; } }
    if (part[0] === 'a') { const i = side > 0 ? HL : HR; v[i] += dx * p * 5; v[i + 1] += p * 2.4; v[i + 2] += dz * p * 6; } if (part[0] === 'l') { v[IX.hr] += side * p * 160; v[IX.hy] -= p * 1.2; }
  }
  spring(dt) {
    const x = this.x, v = this.v, t = this.tg, n = dt > 0.02 ? 2 : 1, h = dt / n, W = this.rig.WP, S = this.rig.S, arc = Math.abs(x[IX.bp]) < 25;
    for (let s = 0; s < n; s++) {
      const a = x[HL], b = x[HL + 1], c = x[HL + 2], d = x[HR], e = x[HR + 1], f = x[HR + 2];
      for (let i = 0; i < NK; i++) { const o = OM[i] * this.k; v[i] = (v[i] + h * o * o * (t[i] - x[i])) / (1 + 2 * ZE[i] * o * h + o * o * h * h); x[i] += v[i] * h; }
      if (arc) { this.arcs(HL, a, b, c, W.uaL, S); this.arcs(HR, d, e, f, W.uaR, S); }
    }
  }
  /* 손이 몸을 가로지르는 직선 대신 어깨 둘레의 호를 따라가게 길이를 맞춤 */
  arcs(i, a, b, c, w, S) {
    const x = this.x, t = this.tg, sx = w.x / S, sy = w.y / S, sz = w.z / S, d0 = Math.hypot(a - sx, b - sy, c - sz), d1 = Math.hypot(t[i] - sx, t[i + 1] - sy, t[i + 2] - sz), full = Math.hypot(t[i] - a, t[i + 1] - b, t[i + 2] - c); if (full < 0.05) return;
    const u = cl(Math.hypot(x[i] - a, x[i + 1] - b, x[i + 2] - c) / full, 0, 1), L = Math.min(this.arm, d0 + (d1 - d0) * u), n = Math.hypot(x[i] - sx, x[i + 1] - sy, x[i + 2] - sz); if (n < 0.06) return; const k = cl(L / n, 0.8, 1.25);
    x[i] = sx + (x[i] - sx) * k; x[i + 1] = sy + (x[i + 1] - sy) * k; x[i + 2] = sz + (x[i + 2] - sz) * k;
  }
  /* o: {x,z,yaw,sc, plant:0 없음|1 두 발|2 네 발|3 기기, k 빠르기, nw,np 시선(도), arms} */
  step(dt, o) {
    this.k = o.k || 1; const tg = this.tg, x = this.x, out = this.out, K = this.rig.S * o.sc; tg.set(this.rig.cur); if (o.nw) tg[IX.nw] += o.nw; if (o.np) tg[IX.np] += o.np; if (dt > 0) this.spring(dt); out.set(x); this.ev = 0;
    const jump = !(Math.hypot(o.x - this.px, o.z - this.pz) < 1.2); if (jump) { this.px = o.x; this.pz = o.z; this.vx = this.vz = 0; this.pw = 0; }
    if (dt > 0) { const u = 1 - Math.exp(-14 * dt), vx = (o.x - this.px) / dt, vz = (o.z - this.pz) / dt, a = this.vx, b = this.vz; this.vx += (vx - a) * u; this.vz += (vz - b) * u; const q = 1 - Math.exp(-7 * dt); this.ax += ((this.vx - a) / dt - this.ax) * q; this.az += ((this.vz - b) / dt - this.az) * q; } this.px = o.x; this.pz = o.z;
    const s = Math.sin(o.yaw), c = Math.cos(o.yaw), G = o.plant === 1 ? BI : o.plant === 2 ? QU : o.plant === 3 ? CR : null;
    const want = G && Math.abs(x[IX.bp]) < 25 && Math.abs(x[IX.br]) < 25 && (o.plant !== 1 || (tg[IX.ly] < 0.05 && tg[IX.ry] < 0.05)) ? 1 : 0;
    if (G !== this.mode) { this.mode = G; this.pw = 0; }
    if (want && this.pw < 0.02) { for (const [k] of G) { const f = this.f[k], i = IX[k + 'x'], a = out[i] * K, b = out[i + 2] * K; f.x = o.x + a * c + b * s; f.z = o.z - a * s + b * c; f.w = o.yaw; f.u = -1; } this.pw = 0.02; }
    this.pw = cl(this.pw + (want ? dt * 7 : -dt * 9), 0, 1);
    if (G && this.pw > 0) this.plant(dt, o, G, s, c, K, out, tg); else { this.cor += (0 - this.cor) * Math.min(1, dt * 8); this.dz += (0 - this.dz) * Math.min(1, dt * 8); }
    // 가속하면 앞으로, 멈추면 뒤로, 돌면 안쪽으로 기욺
    const la = cl((this.ax * s + this.az * c) / o.sc, -14, 14), ls = cl((this.ax * c - this.az * s) / o.sc, -12, 12); if (o.plant) { out[IX.sp] += la * 0.75; out[IX.hp] += la * 0.35; out[IX.sr] -= ls * 0.7; out[IX.hz] += la * 0.002; }
    return out;
  }
  plant(dt, o, G, s, c, K, out, tg) {
    const v = Math.hypot(this.vx, this.vz) / K, mv = v > (this.mvd ? 0.18 : 0.3), q4 = G !== BI, tsw = cl(0.40 - 0.045 * v, 0.17, 0.38) * Math.sqrt(o.sc) * (q4 ? 0.85 : 1), Ls = cl(0.40 + 0.11 * v, 0.4, q4 ? 0.62 : 0.86), tst = Math.max(0.09, Ls / Math.max(v, 0.2)), T = tsw + tst, w = this.pw, run = cl((v - 1.6) / 1.6, 0, 1);
    if (mv && !this.mvd) { let b = null, m = 9; for (const [k, off] of G) if (k === 'l' || k === 'r' || G === CR) { const f = this.f[k], q = f.u >= 0 ? 9 : (f.x - o.x) * this.vx + (f.z - o.z) * this.vz; if (q < m) { m = q; b = off; } } if (b !== null) this.ph = Math.floor(this.ph) + b - 0.001; } this.mvd = mv; // 움직이기 시작하면 뒤에 있는 발부터 바로 뗌
    const p0 = this.ph; if (mv) this.ph += dt / T; let busy = 0; for (const [k] of G) if (this.f[k].u >= 0) busy++;
    let worst = null, we = 0; for (const [k, off] of G) {
      const f = this.f[k], i = IX[k + 'x'], hand = k === 'L' || k === 'R', hx = tg[i] * (mv && !hand ? 1 - run * 0.35 : 1) * K, hz = (mv && !hand ? tg[i + 2] * 0.3 : tg[i + 2]) * K, X = o.x + hx * c + hz * s, Z = o.z - hx * s + hz * c; f.hx = X; f.hz = Z; const er = Math.hypot(f.x - X, f.z - Z) / K, tw = Math.abs(wrap(f.w - o.yaw)); let go = 0;
      if (f.u < 0) { if (mv) { if (Math.floor(this.ph - off) !== Math.floor(p0 - off) || er > (hand ? 0.5 : busy ? 0.68 : 0.46)) { go = 1; busy++; } } else { const e = er + tw * 0.22; if (e > (busy ? 0.4 : 0.12) && e > we) { we = e; worst = f; } } }
      if (go) this.lift(f, tsw);
    } if (worst && dt > 0) this.lift(worst, 0.26 * Math.sqrt(o.sc));
    let need = 0, sw = 0; for (const [k] of G) {
      const f = this.f[k], i = IX[k + 'x'], hand = k === 'L' || k === 'R'; let up = 0, pt = 0;
      if (f.u >= 0) {
        f.u += dt / f.t; const u = Math.min(1, f.u), e = u * u * (3 - 2 * u), rem = mv ? (1 - u) * f.t + tst * 0.5 : 0, tx = f.hx + this.vx * rem, tz = f.hz + this.vz * rem; f.x = f.sx + (tx - f.sx) * e; f.z = f.sz + (tz - f.sz) * e; f.w = f.sw0 + wrap(o.yaw - f.sw0) * e; const h = hand ? 0.05 + 0.03 * v : cl(0.05 + 0.035 * v, 0.05, 0.2) + run * 0.06; up = Math.sin(Math.PI * Math.pow(u, 0.8)) * h; if (!hand) { pt = u < 0.5 ? (1 - u * 2) * (18 + 26 * run) * cl(v, 0.3, 1) : -Math.sin((u - 0.5) * 6.283) * 14 * cl(v, 0, 1); if (k === 'l') sw += Math.sin(u * 3.14); else sw -= Math.sin(u * 3.14); }
        if (f.u >= 1) { f.u = -1; this.ev = k === 'l' || k === 'L' ? 1 : 2; }
      }
      const dx = f.x - o.x, dz = f.z - o.z, lx = (dx * c - dz * s) / K, lz = (dx * s + dz * c) / K; f.lz = lz; if (!hand && f.u < 0) pt = cl((-0.16 - lz) * 120, 0, 38) * cl(v * 1.4, 0, 1);
      out[i] += (lx - out[i]) * w; out[i + 2] += (lz - out[i + 2]) * w; out[i + 1] += (Math.max(hand ? tg[i + 1] : 0, 0) + up - out[i + 1]) * w;
      if (!hand) { const a = IX[k + 'w'], b = IX[k + 'p']; out[a] += (cl(tg[a] * (1 - run * 0.7) + wrap(f.w - o.yaw) * D, -70, 70) - out[a]) * w; if (!q4) out[b] += (pt - out[b]) * w; const sd = k === 'l' ? this.hipX : -this.hipX, r = Math.hypot(lx - out[IX.hx] - sd, lz - out[IX.hz]), L = this.leg * 0.985, m = this.ank + Math.sqrt(Math.max(0.04, L * L - r * r)) - this.hipDy + (f.u >= 0 ? up : 0) + Math.sin(Math.max(0, pt) / D) * 0.10; need = Math.max(need, out[IX.hy] - m); }
    }
    this.cor += (cl(need, 0, 0.32) - this.cor) * Math.min(1, dt * 20); out[IX.hy] -= this.cor * w;
    const L = this.f.l.lz || 0, R = this.f.r.lz || 0, g = cl(v / 1.2, 0, 1) * w; if (G !== CR) { this.dz += (cl(L - R, -0.9, 0.9) * g - this.dz) * Math.min(1, dt * 22); const d = this.dz, r2 = q4 ? 0.5 : 1; out[IX.hw] -= d * 17 * r2; out[IX.sw] += d * 27 * r2; out[IX.hr] += sw * 3.5 * g * r2; out[IX.sr] -= sw * 3 * g * r2; out[IX.hx] -= sw * 0.018 * g; if (!q4 && o.arms) { out[IX.Lz] -= d * o.arms; out[IX.Rz] += d * o.arms; out[IX.Ly] += Math.max(0, -d) * o.arms * 0.4; out[IX.Ry] += Math.max(0, d) * o.arms * 0.4; } if (run) out[IX.hy] += Math.sin((this.ph * 2 + 0.55) * 6.283) * 0.028 * run * w; }
  }
  lift(f, t) { f.u = 0; f.sx = f.x; f.sz = f.z; f.sw0 = f.w; f.t = t; }
}
