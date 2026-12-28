/* 인형 만들기 도구: 거리 함수(SDF) 조각 → 매끈한 메시, 자수·얼굴은 표면에 얹는 얇은 천 조각 */
'use strict';
const H = Math.hypot, mx = Math.max, mn = Math.min, PI = Math.PI;
const rot = (a) => [Math.cos(a), Math.sin(a)];
// ── 기본 모양 (bb: 경계 상자) ──
const S = (x, y, z, r) => { const f = (X, Y, Z) => H(X - x, Y - y, Z - z) - r; f.bb = [x - r, y - r, z - r, x + r, y + r, z + r]; return f; };
function E(x, y, z, a, b, c, rz = 0, ry = 0) {
  const [cz, sz] = rot(rz), [cy, sy] = rot(ry); const m = mx(a, b, c);
  const f = (X, Y, Z) => { let px = X - x, py = Y - y, pz = Z - z; if (ry) { const t = px * cy - pz * sy; pz = px * sy + pz * cy; px = t; } if (rz) { const t = px * cz + py * sz; py = -px * sz + py * cz; px = t; } const k0 = H(px / a, py / b, pz / c); if (k0 < 1e-4) return -mn(a, b, c); const k1 = H(px / a / a, py / b / b, pz / c / c); return k0 * (k0 - 1) / k1; };
  f.bb = rz || ry ? [x - m, y - m, z - m, x + m, y + m, z + m] : [x - a, y - b, z - c, x + a, y + b, z + c]; return f;
}
function C(ax, ay, az, bx, by, bz, r1, r2 = r1) {
  const dx = bx - ax, dy = by - ay, dz = bz - az, L = dx * dx + dy * dy + dz * dz || 1e-9;
  const f = (X, Y, Z) => { const px = X - ax, py = Y - ay, pz = Z - az; let t = (px * dx + py * dy + pz * dz) / L; t = t < 0 ? 0 : t > 1 ? 1 : t; return H(px - dx * t, py - dy * t, pz - dz * t) - (r1 + (r2 - r1) * t); };
  const r = mx(r1, r2); f.bb = [mn(ax, bx) - r, mn(ay, by) - r, mn(az, bz) - r, mx(ax, bx) + r, mx(ay, by) + r, mx(az, bz) + r]; return f;
}
function B(x, y, z, a, b, c, r, rz = 0, ry = 0, rx = 0) {
  const [cz, sz] = rot(rz), [cy, sy] = rot(ry), [cx, sx] = rot(rx), m = H(a, b, c);
  const f = (X, Y, Z) => { let px = X - x, py = Y - y, pz = Z - z, t; if (rx) { t = py * cx + pz * sx; pz = -py * sx + pz * cx; py = t; } if (ry) { t = px * cy - pz * sy; pz = px * sy + pz * cy; px = t; } if (rz) { t = px * cz + py * sz; py = -px * sz + py * cz; px = t; } const qx = Math.abs(px) - a + r, qy = Math.abs(py) - b + r, qz = Math.abs(pz) - c + r; return H(mx(qx, 0), mx(qy, 0), mx(qz, 0)) + mn(mx(qx, qy, qz), 0) - r; };
  f.bb = rz || ry || rx ? [x - m, y - m, z - m, x + m, y + m, z + m] : [x - a, y - b, z - c, x + a, y + b, z + c]; return f;
}
// 원기둥(둥근 모서리). ax: 축 0=x 1=y 2=z
function D(x, y, z, R, h, r, ax = 2) {
  const f = (X, Y, Z) => { const p = [X - x, Y - y, Z - z]; const a = Math.abs(p[ax]) - h + r, q = H(p[(ax + 1) % 3], p[(ax + 2) % 3]) - R + r; return H(mx(a, 0), mx(q, 0)) + mn(mx(a, q), 0) - r; };
  const e = [R, R, R]; e[ax] = h; f.bb = [x - e[0], y - e[1], z - e[2], x + e[0], y + e[1], z + e[2]]; return f;
}
function T(x, y, z, R, r, ax = 2) {
  const f = (X, Y, Z) => { const p = [X - x, Y - y, Z - z]; return H(H(p[(ax + 1) % 3], p[(ax + 2) % 3]) - R, p[ax]) - r; };
  const e = [R + r, R + r, R + r]; e[ax] = r; f.bb = [x - e[0], y - e[1], z - e[2], x + e[0], y + e[1], z + e[2]]; return f;
}
// 여러 평면으로 깎은 볼록 다면체
function K(planes, r, bb) { const f = (X, Y, Z) => { let d = -9; for (const p of planes) { const v = X * p[0] + Y * p[1] + Z * p[2] - p[3]; if (v > d) d = v; } return d; }; const g = (X, Y, Z) => f(X, Y, Z) - r; g.bb = bb; return g; }
function curve(P, n = 5) {   // 캣멀롬
  const o = []; const q = (i) => P[mx(0, mn(P.length - 1, i))];
  for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < n; j++) { const t = j / n, a = q(i - 1), b = q(i), c = q(i + 1), d = q(i + 2); o.push(b.map((_, k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t))); }
  o.push(P[P.length - 1]); return o;
}
function P(pts, r1, r2 = r1, n = 5) { const c = curve(pts.map((p) => p.length < 3 ? [p[0], p[1], 0] : p), n), o = []; for (let i = 0; i < c.length - 1; i++) { const u = i / (c.length - 1), v = (i + 1) / (c.length - 1); o.push(C(...c[i], ...c[i + 1], r1 + (r2 - r1) * u, r1 + (r2 - r1) * v)); } return o; }
const mirror = (fs) => fs.flatMap((f) => { const g = (x, y, z) => f(-x, y, z), b = f.bb; g.bb = [-b[3], b[1], b[2], -b[0], b[4], b[5]]; return [f, g]; });
const smin = (a, b, k) => { if (k <= 0) return a < b ? a : b; const h = mx(k - Math.abs(a - b), 0) / k; return mn(a, b) - h * h * k * 0.25; };
function rnd(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

class Doll {
  constructor() { this.pieces = []; this.body = []; this.pos = []; this.nor = []; this.col = []; this.idx = []; this.didx = []; this.fidx = []; this.pal = []; this.hull = {}; }
  color(c, fx) { const k = c + (fx ? '!' : ''); let i = this.pal.indexOf(k); if (i < 0) i = this.pal.push(k) - 1; return i; }
  /* 몸통 조각. o: k 이어붙임 정도, q 격자 크기, g 충돌 묶음(0=없음), fx 색 고정, cut 깎기, bump 울퉁불퉁, fur 털 */
  p(c, prims, o = {}) {
    prims = prims.flat(3); const k = o.k === undefined ? 0.08 : o.k; const cut = o.cut ? [o.cut].flat(3) : null;
    const f = (x, y, z) => { let d = 9; for (const g of prims) { const b = g.bb, m = 0.45; if (x < b[0] - m || y < b[1] - m || z < b[2] - m || x > b[3] + m || y > b[4] + m || z > b[5] + m) { const e = H(mx(b[0] - x, 0, x - b[3]), mx(b[1] - y, 0, y - b[4]), mx(b[2] - z, 0, z - b[5])); if (e < d) d = e; continue; } d = smin(d, g(x, y, z), k); } if (cut) for (const g of cut) d = -smin(-d, g(x, y, z), o.ck === undefined ? 0.05 : o.ck); if (o.bump) d -= o.bump(x, y, z); return d; };
    this.pieces.push({ c: this.color(c, o.fx), f, prims, o }); this.body.push(f); return this;
  }
  sdf(x, y, z) { let d = 9; for (const f of this.body) { const v = f(x, y, z); if (v < d) d = v; } return d; }
  grad(f, x, y, z, e = 0.012) { const a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e), l = H(a, b, c) || 1; return [a / l, b / l, c / l]; }
  build() { const dec = this.decs || []; for (const p of this.pieces) this.mesh(p); this.nBody = this.idx.length; for (const d of dec) d(); this.didx = this.fidx.concat(this.didx); return this; }
  mesh(pc) {   // 서피스 넷
    const { f, o, c } = pc; const q = o.q || 0.085; let b = [9, 9, 9, -9, -9, -9]; for (const g of pc.prims) for (let i = 0; i < 3; i++) { b[i] = mn(b[i], g.bb[i]); b[i + 3] = mx(b[i + 3], g.bb[i + 3]); }
    const pad = q * 1.6 + (o.bump ? 0.1 : 0) + (o.k || 0.08) * 0.25; const N = [0, 1, 2].map((i) => Math.ceil((b[i + 3] - b[i] + 2 * pad) / q) + 1), O = [0, 1, 2].map((i) => b[i] - pad);
    const V = new Float32Array(N[0] * N[1] * N[2]), at = (i, j, k) => i + N[0] * (j + N[1] * k);
    for (let k = 0; k < N[2]; k++) for (let j = 0; j < N[1]; j++) for (let i = 0; i < N[0]; i++) V[at(i, j, k)] = f(O[0] + i * q, O[1] + j * q, O[2] + k * q);
    const id = new Int32Array(V.length).fill(-1), base = this.pos.length / 3, vs = [];
    for (let k = 0; k < N[2] - 1; k++) for (let j = 0; j < N[1] - 1; j++) for (let i = 0; i < N[0] - 1; i++) {
      let n = 0, sx = 0, sy = 0, sz = 0; const v = (a, b2, c2) => V[at(i + a, j + b2, k + c2)];
      const ed = (a, b2) => { const p = v(...a), r = v(...b2); if ((p < 0) !== (r < 0)) { const t = p / (p - r); n++; sx += a[0] + (b2[0] - a[0]) * t; sy += a[1] + (b2[1] - a[1]) * t; sz += a[2] + (b2[2] - a[2]) * t; } };
      for (let u = 0; u < 2; u++) for (let w = 0; w < 2; w++) { ed([0, u, w], [1, u, w]); ed([u, 0, w], [u, 1, w]); ed([u, w, 0], [u, w, 1]); }
      if (!n) continue; let x = O[0] + (i + sx / n) * q, y = O[1] + (j + sy / n) * q, z = O[2] + (k + sz / n) * q;
      for (let s = 0; s < 3; s++) { const d = f(x, y, z); if (Math.abs(d) < 1e-3) break; const g = this.grad(f, x, y, z); const m = mx(-q * 0.5, mn(q * 0.5, d)); x -= g[0] * m; y -= g[1] * m; z -= g[2] * m; }
      id[at(i, j, k)] = vs.length; vs.push([x, y, z]);
    }
    const oth = this.pieces.filter((p) => p !== pc && !p.o.thin), hid = vs.map(([x, y, z]) => oth.some((p) => p.f(x, y, z) < -0.045));
    const quad = (a, b2, c2, d, fl) => { if (a < 0 || b2 < 0 || c2 < 0 || d < 0) return; const t = (p, r, s) => { if (hid[p] && hid[r] && hid[s]) return; this.idx.push(base + p, base + (fl ? s : r), base + (fl ? r : s)); }; const dd = (p, r) => H(vs[p][0] - vs[r][0], vs[p][1] - vs[r][1], vs[p][2] - vs[r][2]); if (dd(a, c2) < dd(b2, d)) { t(a, b2, c2); t(a, c2, d); } else { t(a, b2, d); t(b2, c2, d); } };
    for (let k = 1; k < N[2] - 1; k++) for (let j = 1; j < N[1] - 1; j++) for (let i = 1; i < N[0] - 1; i++) {
      const s = V[at(i, j, k)] < 0;
      if (s !== V[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !s);
      if (s !== V[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !s);
      if (s !== V[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !s);
    }
    const ns = vs.map((v) => this.grad(f, ...v)); vs.forEach((v, i) => { this.pos.push(...v); this.nor.push(...ns[i]); this.col.push(c); });
    const g = o.g === undefined ? 1 : o.g; if (g) (this.hull[g] = this.hull[g] || []).push(...vs);
    if (o.fur) this.fur(vs, ns, hid, c, o.fur);
  }
  fur(vs, ns, hid, c, { n = 300, len = 0.12, r = 0.05, seed = 3, face, down = 0.25 }) {
    const R = rnd(seed), done = []; let tries = 0;
    while (done.length < n && tries++ < n * 12) {
      const i = Math.floor(R() * vs.length), v = vs[i], m = ns[i]; if (hid[i]) continue; if (face && m[2] > 0.3 && H((v[0] - face[0]) / face[2], (v[1] - face[1]) / face[3]) < 1) continue; if (done.some((d) => H(d[0] - v[0], d[1] - v[1], d[2] - v[2]) < r * 1.15)) continue; done.push(v);
      const l = len * (0.7 + R() * 0.6); let d = [m[0] + (R() - 0.5) * 0.7, m[1] - down + (R() - 0.5) * 0.5, m[2] + (R() - 0.5) * 0.7]; const dl = H(...d); d = d.map((q) => q / dl);
      let u = Math.abs(m[1]) < 0.9 ? [m[2], 0, -m[0]] : [1, 0, 0]; const ul = H(...u); u = u.map((q) => q / ul); const w = [m[1] * u[2] - m[2] * u[1], m[2] * u[0] - m[0] * u[2], m[0] * u[1] - m[1] * u[0]];
      const b = this.pos.length / 3; for (let k = 0; k < 4; k++) { const a = k * PI / 2; this.pos.push(...[0, 1, 2].map((q) => v[q] - m[q] * 0.02 + (u[q] * Math.cos(a) + w[q] * Math.sin(a)) * r)); this.nor.push(...m); this.col.push(c); }
      this.pos.push(...[0, 1, 2].map((q) => v[q] + d[q] * l)); this.nor.push(...m); this.col.push(c); for (let k = 0; k < 4; k++) this.fidx.push(b + k, b + (k + 1) % 4, b + 4);
    }
  }
  // ── 자수(표면에 얹기) ── fr: {o:[x,y,z] 기준점, yaw, pitch}
  frame(fr) { const y = fr && fr.yaw || 0, p = fr && fr.pitch || 0, o = fr && fr.o || [0, 0, 0]; const N = [Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)], U = [Math.cos(y), 0, -Math.sin(y)]; return { o, N, U, V: [N[1] * U[2] - N[2] * U[1], N[2] * U[0] - N[0] * U[2], N[0] * U[1] - N[1] * U[0]] }; }
  hit(F, u, v, off) {
    let t = 2.4; const w = (t2) => [0, 1, 2].map((i) => F.o[i] + F.U[i] * u + F.V[i] * v + F.N[i] * t2);
    for (let i = 0; i < 90; i++) { const d = this.sdf(...w(t)); if (d < 0.002) break; t -= mx(d * 0.7, 0.003); if (t < -1.6) { t = 0; break; } }
    const p = w(t), g = this.grad((x, y, z) => this.sdf(x, y, z), ...p, 0.03); return [[p[0] + g[0] * off, p[1] + g[1] * off, p[2] + g[2] * off], g];
  }
  add(fn) { (this.decs = this.decs || []).push(fn); return this; }
  v(p, n, c) { this.pos.push(...p); this.nor.push(...n); this.col.push(c); return this.pos.length / 3 - 1; }
  blob(pts, c, o = {}) {   // 닫힌 도형
    if (pts.length < 8) { const n = pts.length, q = []; for (let i = 0; i < n; i++) { const a = pts[(i + n - 1) % n], b = pts[i], e = pts[(i + 1) % n], f = pts[(i + 2) % n]; for (let j = 0; j < 4; j++) { const t = j / 4; q.push([0, 1].map((k) => 0.5 * (2 * b[k] + (e[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * e[k] - f[k]) * t * t + (3 * b[k] - a[k] - 3 * e[k] + f[k]) * t * t * t))); } } pts = q; }
    return this.add(() => { const F = this.frame(o.fr), k = this.color(c, o.fx), off = o.off || 0.014, n = pts.length; let cx = 0, cy = 0; pts.forEach((p) => { cx += p[0] / n; cy += p[1] / n; }); const R = o.rings || 2, dm = o.dome || 0;
      const [cp, cn] = this.hit(F, cx, cy, off + dm); const c0 = this.v(cp, cn, k); let prev = null;
      for (let r = 1; r <= R; r++) { const s = r / R; const cur = pts.map((p) => { const du = (p[0] - cx) * s, dv = (p[1] - cy) * s; const [q, m] = this.hit(F, cx + du, cy + dv, off + dm * (1 - s * s)); let nn = m; if (dm) { const l = H(du, dv) || 1, t = s * 0.9; nn = m.map((a, i) => a + (F.U[i] * du / l + F.V[i] * dv / l) * t); const L = H(...nn); nn = nn.map((a) => a / L); } return this.v(q, nn, k); });
        for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (!prev) this.didx.push(c0, cur[i], cur[j]); else this.didx.push(prev[i], cur[i], cur[j], prev[i], cur[j], prev[j]); } prev = cur; } });
  }
  ell(u, v, a, b, c, o = {}) { const n = o.n || (a > 0.12 ? 18 : 12), [cr, sr] = rot(o.rot || 0), p = []; for (let i = 0; i < n; i++) { const t = i / n * 2 * PI, x = Math.cos(t) * a, y = Math.sin(t) * b; p.push([u + x * cr - y * sr, v + x * sr + y * cr]); } return this.blob(p, c, o); }
  line(pts, w, c, o = {}) {
    return this.add(() => { const F = this.frame(o.fr), k = this.color(c, o.fx), off = o.off || 0.016; let P0 = o.sharp ? pts : curve(pts, o.n || 6); if (o.close) P0 = curve([...pts, pts[0]], o.n || 6); let prev = null; const m = P0.length;
      P0.forEach((p, i) => { const a = P0[mx(0, i - 1)], b = P0[mn(m - 1, i + 1)]; let tx = b[0] - a[0], ty = b[1] - a[1]; const l = H(tx, ty) || 1; tx /= l; ty /= l; const e = o.close ? 1 : i === 0 || i === m - 1 ? 0.45 : 1; const row = [-1, 0, 1].map((s) => { const [q, n] = this.hit(F, p[0] - ty * w * s * e, p[1] + tx * w * s * e, off + (s ? 0 : w * 0.45)); return this.v(q, n, k); }); if (prev) for (let j = 0; j < 2; j++) this.didx.push(prev[j], row[j], row[j + 1], prev[j], row[j + 1], prev[j + 1]); prev = row; }); }).fixW();
  }
  fixW() { return this; }
  face(y = 0, o = {}) {
    const lf = o.lift || 0; const s = o.s || 1, dx = (o.dx || 0.27) * s, x = o.x || 0, fr = o.fr, r = 0.095 * s, K0 = '#1d1a22', q = { fr, fx: 1 };
    if (o.blush !== 0) for (const m of [-1, 1]) this.ell(x + m * (dx + 0.15 * s), y - 0.14 * s, 0.1 * s, 0.065 * s, o.blushC || '#ff8fa3', { ...q, off: 0.012 + (o.lift || 0) });
    const eye = o.eyes || 'o';
    for (const m of [-1, 1]) {
      if (eye === 'o') { this.ell(x + m * dx, y, r, r * 1.18, K0, { ...q, dome: 0.045 * s, off: 0.016 + (o.lift || 0) }); this.ell(x + m * dx - 0.03 * s, y + 0.045 * s, r * 0.36, r * 0.36, '#ffffff', { ...q, off: (o.lift || 0) + 0.062 * mx(s, 0.6), n: 10 }); this.ell(x + m * dx + 0.032 * s, y - 0.045 * s, r * 0.17, r * 0.17, '#ffffff', { ...q, off: (o.lift || 0) + 0.052 * mx(s, 0.6), n: 8 }); }
      if (eye === 'z') this.line([[x + m * dx - 0.11 * s, y + 0.03 * s], [x + m * dx, y - 0.035 * s], [x + m * dx + 0.11 * s, y + 0.03 * s]], 0.022 * s, K0, q);
      if (eye === 'x') { this.ell(x + m * dx, y, 0.13 * s, 0.13 * s, '#ffffff', q); for (const d of [-1, 1]) this.line([[x + m * dx - 0.065 * s, y - 0.065 * s * d], [x + m * dx + 0.065 * s, y + 0.065 * s * d]], 0.02 * s, K0, { ...q, off: 0.03 }); }
    }
    const my = y - (o.my || 0.13) * s, w = (o.mw || 0.1) * s, l = 0.018 * s;
    if (o.mouth === 'w') this.line([[x - w * 1.2, my - 0.05 * s], [x - w * 0.5, my + 0.02 * s], [x, my - 0.03 * s], [x + w * 0.5, my + 0.02 * s], [x + w * 1.2, my - 0.05 * s]], l, K0, q);
    else if (o.mouth !== 0) this.line([[x - w, my + 0.02 * s], [x - w * 0.55, my - 0.045 * s], [x, my - 0.065 * s], [x + w * 0.55, my - 0.045 * s], [x + w, my + 0.02 * s]], l, K0, lf ? { ...q, off: 0.016 + lf } : q);
    return this;
  }
}
module.exports = { S, E, C, B, D, T, K, P, curve, mirror, smin, rnd, Doll, H, PI, rot };
