// 3D 모델(거리 함수) → 도트 스프라이트. 모델은 +x 가 앞, z 가 위. 카메라는 비스듬히 내려다보는 직교 시점
const S = Math.sin, K = Math.cos, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const SY = .62, SZ = .785;            // 바닥 세로 압축 · 높이 비율
const hash3 = (x, y, z) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(z | 0, 1274126177); n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
const n3 = (x, y, z) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = t => t * t * (3 - 2 * t), u = f(x - X), v = f(y - Y), w = f(z - Z), l = (a, b, t) => a + (b - a) * t, h = (i, j, k) => hash3(X + i, Y + j, Z + k); return l(l(l(h(0, 0, 0), h(1, 0, 0), u), l(h(0, 1, 0), h(1, 1, 0), u), v), l(l(h(0, 0, 1), h(1, 0, 1), u), l(h(0, 1, 1), h(1, 1, 1), u), v), w); };
export const hex = h => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
// 재질: c 색 · c2 무늬 색 · tex 무늬(spot/band/grain/vein/seg) · ts 무늬 크기 · team 진영 색 · glow 빛남 · sp 반짝임
export const mat = (c, o = {}) => ({ c: hex(c), c2: o.c2 ? hex(o.c2) : null, tex: o.tex || '', ts: o.ts || 3, th: o.th ?? .6, team: !!o.team, glow: o.glow || 0, sp: o.sp ?? .15, bump: o.bump || 0 });
const mul = (A, B) => { const r = new Array(12); for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) r[i * 4 + j] = A[i * 4] * B[j] + A[i * 4 + 1] * B[4 + j] + A[i * 4 + 2] * B[8 + j] + (j === 3 ? A[i * 4 + 3] : 0); return r; };
const T = (x, y, z) => [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z], RZ = a => [K(a), -S(a), 0, 0, S(a), K(a), 0, 0, 0, 0, 1, 0], RY = a => [K(a), 0, S(a), 0, 0, 1, 0, 0, -S(a), 0, K(a), 0], RX = a => [1, 0, 0, 0, 0, K(a), -S(a), 0, 0, S(a), K(a), 0], SC = s => [s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0];
const inv = m => { const r = new Array(12); const s2 = m[0] * m[0] + m[4] * m[4] + m[8] * m[8]; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r[i * 4 + j] = m[j * 4 + i] / s2; for (let i = 0; i < 3; i++) r[i * 4 + 3] = -(r[i * 4] * m[3] + r[i * 4 + 1] * m[7] + r[i * 4 + 2] * m[11]); r.s = Math.sqrt(s2); return r; };
export class Model {
  constructor() { this.p = []; this.m = T(0, 0, 0); this.k = 0; this.st = []; }
  at(x, y, z, rz, fn, o = {}) { const old = this.m; let m = mul(old, T(x, y, z)); if (rz) m = mul(m, RZ(rz)); if (o.ry) m = mul(m, RY(o.ry)); if (o.rx) m = mul(m, RX(o.rx)); if (o.s) m = mul(m, SC(o.s)); this.m = m; fn(this); this.m = old; return this; }
  mir(fn) { fn(1); fn(-1); return this; }
  add(t, x, y, z, a, mt, br, o = {}) { let m = mul(this.m, T(x, y, z)); if (o.rz) m = mul(m, RZ(o.rz)); if (o.ry) m = mul(m, RY(o.ry)); if (o.rx) m = mul(m, RX(o.rx)); const i = inv(m), k = o.k ?? this.k; this.p.push({ t, i, a, mt, k, cx: m[3], cy: m[7], cz: m[11], br: br * i.s + k * .5 + .5, s: i.s, cut: o.cut || 0 }); return this; }
  sph(x, y, z, r, m, o) { return this.add(0, x, y, z, [r], m, r, o); }
  ell(x, y, z, a, b, c, m, o) { return this.add(1, x, y, z, [a, b, c], m, Math.max(a, b, c), o); }
  box(x, y, z, a, b, c, r, m, o) { return this.add(2, x, y, z, [a - r, b - r, c - r, r], m, Math.hypot(a, b, c), o); }
  cap(x, y, z, X, Y, Z, r, R, m, o) { const dx = X - x, dy = Y - y, dz = Z - z, l = Math.hypot(dx, dy, dz); this.add(3, x, y, z, [dx, dy, dz, r, R, l * l || 1e-6], m, l + Math.max(r, R), o); return this; }
  tor(x, y, z, R, r, m, o) { return this.add(4, x, y, z, [R, r], m, R + r, o); }
  cone(x, y, z, h, r, R, m, o) { return this.add(5, x, y, z + 0, [h / 2, r, R, o?.r || .3], m, Math.hypot(h / 2, Math.max(r, R)) + .5, o); }   // 가운데 기준, 아래 r · 위 R
  ico(x, y, z, r, m, o) { return this.add(6, x, y, z, [r], m, r * 1.3, o); }
  oct(x, y, z, a, h, m, o) { return this.add(7, x, y, z, [a, h], m, Math.max(a, h), o); }
  dome(x, y, z, r, h, m, o) { return this.add(8, x, y, z, [r, h], m, Math.max(r, h), o); }   // 위쪽 반만 있는 타원
}
const Q = [[.577, .577, .577], [-.577, .577, .577], [.577, -.577, .577], [.577, .577, -.577], [0, .357, .934], [0, -.357, .934], [.934, 0, .357], [-.934, 0, .357], [.357, .934, 0], [-.357, .934, 0]];
function dist(p, X, Y, Z) {
  const i = p.i, x = i[0] * X + i[1] * Y + i[2] * Z + i[3], y = i[4] * X + i[5] * Y + i[6] * Z + i[7], z = i[8] * X + i[9] * Y + i[10] * Z + i[11], a = p.a; let d;
  switch (p.t) {
    case 0: d = Math.sqrt(x * x + y * y + z * z) - a[0]; break;
    case 1: { const q = Math.sqrt(x * x / (a[0] * a[0]) + y * y / (a[1] * a[1]) + z * z / (a[2] * a[2])), g = Math.sqrt(x * x / a[0] ** 4 + y * y / a[1] ** 4 + z * z / a[2] ** 4); d = g < 1e-6 ? -Math.min(a[0], a[1], a[2]) : q * (q - 1) / g; break; }
    case 2: { const qx = Math.abs(x) - a[0], qy = Math.abs(y) - a[1], qz = Math.abs(z) - a[2]; d = Math.sqrt(Math.max(qx, 0) ** 2 + Math.max(qy, 0) ** 2 + Math.max(qz, 0) ** 2) + Math.min(Math.max(qx, qy, qz), 0) - a[3]; break; }
    case 3: { const h = clamp((x * a[0] + y * a[1] + z * a[2]) / a[5], 0, 1), dx = x - a[0] * h, dy = y - a[1] * h, dz = z - a[2] * h; d = Math.sqrt(dx * dx + dy * dy + dz * dz) - a[3] - (a[4] - a[3]) * h; break; }
    case 4: { const q = Math.sqrt(x * x + y * y) - a[0]; d = Math.sqrt(q * q + z * z) - a[1]; break; }
    case 5: { const h = clamp((z + a[0]) / (2 * a[0]), 0, 1), R = a[1] + (a[2] - a[1]) * h, q = Math.sqrt(x * x + y * y) - R, w = Math.abs(z) - a[0], sl = 1 / Math.sqrt(1 + ((a[2] - a[1]) / (2 * a[0])) ** 2); d = Math.min(Math.max(q * sl, w), 0) + Math.sqrt(Math.max(q * sl, 0) ** 2 + Math.max(w, 0) ** 2) - a[3]; break; }
    case 6: { d = -1e9; for (const n of Q) { const v = Math.abs(x * n[0] + y * n[1] + z * n[2]); if (v > d) d = v; } d -= a[0]; break; }
    case 7: { const f = a[0] / a[1]; d = (Math.abs(x) + Math.abs(y) + Math.abs(z) * f - a[0]) * .577 / Math.max(1, f); break; }
    case 8: { const q = Math.sqrt((x * x + y * y) / (a[0] * a[0]) + z * z / (a[1] * a[1])), g = Math.sqrt((x * x + y * y) / a[0] ** 4 + z * z / a[1] ** 4); d = Math.max(g < 1e-6 ? -a[1] : q * (q - 1) / g, -z); break; }
  }
  return d * p.s;
}
const L = (() => { const v = [-.5, -.42, .76], l = Math.hypot(...v); return v.map(a => a / l); })();
const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => v / 16 - .47);
export function render(model, th, o = {}) {
  const P0 = model.p, c = K(th), s = S(th), SS = o.ss || 3, sc = o.sc || 1;
  // 모델을 돌리는 대신 광선을 돌림
  const pr = P0.map(p => { const x = (p.cx * c - p.cy * s) * sc, y = (p.cx * s + p.cy * c) * sc, z = p.cz * sc; return { sx: x, sy: -(y * SY + z * SZ), br: p.br * sc, p }; });
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const q of pr) { x0 = Math.min(x0, q.sx - q.br); x1 = Math.max(x1, q.sx + q.br); y0 = Math.min(y0, q.sy - q.br); y1 = Math.max(y1, q.sy + q.br); }
  x0 = Math.floor(x0) - 2; y0 = Math.floor(y0) - 2; const W = Math.ceil(x1) + 2 - x0, H = Math.ceil(y1) + 2 - y0;
  const V = new Float32Array(W * H), CO = new Float32Array(W * H * 3), TM = new Float32Array(W * H), GL = new Float32Array(W * H), DP = new Float32Array(W * H).fill(1e9), CV = new Uint8Array(W * H), SPc = new Float32Array(W * H);
  const dy = SZ, dz = -SY;       // 시선 방향 (0, dy, dz)
  const all = P0; let act = [];
  const f = (x, y, z) => { let d = 1e9; for (let i = 0; i < act.length; i++) { const p = act[i], q = dist(p, x, y, z); if (p.k > 0 && d < 1e8) { const h = clamp(.5 + .5 * (d - q) / p.k, 0, 1); d = d + (q - d) * h - p.k * h * (1 - h); } else if (q < d) d = q; } return d; };
  const fA = (x, y, z, r) => { let d = 1e9; for (let i = 0; i < all.length; i++) { const p = all[i], ex = x - p.cx, ey = y - p.cy, ez = z - p.cz, l = Math.sqrt(ex * ex + ey * ey + ez * ez) - p.br; if (l > d) continue; const q = l > r ? l : dist(p, x, y, z); if (q < d) d = q; } return d; };
  const col = (x, y, z) => { let d = 1e9, m = null, cr = 0, cg = 0, cb = 0, tm = 0, gl = 0, sp = 0; for (let i = 0; i < act.length; i++) { const p = act[i], q = dist(p, x, y, z), M = p.mt; let h = q < d ? 1 : 0; if (p.k > 0 && d < 1e8) { h = clamp(.5 + .5 * (d - q) / p.k, 0, 1); d = d + (q - d) * h - p.k * h * (1 - h); } else if (q < d) d = q; if (h <= 0) continue; let C = M.c; if (M.tex) { const I = p.i, u = I[0] * x + I[1] * y + I[2] * z + I[3], v = I[4] * x + I[5] * y + I[6] * z + I[7], w = I[8] * x + I[9] * y + I[10] * z + I[11], t = M.ts; let k = 0; if (M.tex === 'spot') k = n3(u / t + 9, v / t + 3, w / t) > M.th ? 1 : 0; else if (M.tex === 'band') k = (u / t - Math.floor(u / t)) > M.th ? 1 : 0; else if (M.tex === 'ring') k = (w / t - Math.floor(w / t)) > M.th ? 1 : 0; else if (M.tex === 'rad') { const a = Math.atan2(v, u) / 6.2832 * t; k = (a - Math.floor(a)) > M.th ? 1 : 0; } else if (M.tex === 'vein') k = Math.abs(n3(u / t + 5, v / t, w / t + 8) - .5) < .06 ? 1 : 0; else if (M.tex === 'grain') k = n3(u / t, v / t, w / t); else if (M.tex === 'panel') k = (Math.abs(u / t - Math.round(u / t)) < .08 || Math.abs(v / t - Math.round(v / t)) < .08) ? 1 : 0; const B = M.c2 || C; C = [C[0] + (B[0] - C[0]) * k, C[1] + (B[1] - C[1]) * k, C[2] + (B[2] - C[2]) * k]; } if (h > .5) { tm = M.team ? 1 : 0; } gl += (M.glow - gl) * h; sp += (M.sp - sp) * h; cr += (C[0] - cr) * h; cg += (C[1] - cg) * h; cb += (C[2] - cb) * h; } return [cr, cg, cb, tm, gl, sp]; };
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    let n = 0, nc = 0, v = 0, r = 0, g = 0, b = 0, t = 0, gl = 0, dp = 0, spc = 0; const CX = px + x0 + .5, CY = py + y0 + .5; const loc = pr.filter(q => Math.hypot(q.sx - CX, q.sy - CY) < q.br + .8); if (!loc.length) continue; act = loc.map(q => q.p);
    let far = 1e9, near = -1e9; for (const q of loc) { }
    for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) {
      const sx = (px + x0 + (i + .5) / SS) / sc, sy = -(py + y0 + (j + .5) / SS) / sc;   // 화면 → 광선 시작점
      const Y0 = sy * SY, Z0 = sy * SZ; let D = -140 / Math.min(1, sc) * 1, hit = 0, X, Y, Z;
      for (let q = 0; q < 90; q++) { const yy = Y0 + dy * D, zz = Z0 + dz * D; X = sx * c + yy * s; Y = -sx * s + yy * c; Z = zz; const d = f(X, Y, Z); if (d < .06) { hit = 1; break; } D += d * .92; if (D > 240 / Math.min(1, sc)) break; }
      if (!hit) continue; n++; const e = .12, k1 = f(X + e, Y - e, Z - e), k2 = f(X - e, Y - e, Z + e), k3 = f(X - e, Y + e, Z - e), k4 = f(X + e, Y + e, Z + e); let nx = k1 - k2 - k3 + k4, ny = -k1 - k2 + k3 + k4, nz = -k1 + k2 - k3 + k4; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      const C = col(X, Y, Z); const wx = nx * c - ny * s, wy = nx * s + ny * c; const df = Math.max(0, wx * L[0] + wy * L[1] + nz * L[2]);
      const lx = L[0] * c + L[1] * s, ly = -L[0] * s + L[1] * c, lz = L[2]; let sh = 1, q = 1.2; for (let a = 0; a < 9; a++) { const d = fA(X + nx * .6 + lx * q, Y + ny * .6 + ly * q, Z + nz * .6 + lz * q, 3); sh = Math.min(sh, clamp(d * 5 / q + .1, 0, 1)); if (sh < .05) break; q += Math.max(1, d); }
      const a1 = fA(X + nx * 1.6, Y + ny * 1.6, Z + nz * 1.6, 3) / 1.6, a2 = fA(X + nx * 4.5, Y + ny * 4.5, Z + nz * 4.5, 6) / 4.5, ao = clamp(.35 + .35 * a1 + .3 * a2, .3, 1);
      let hx = lx + -(dy * s), hy = ly + -(dy * c), hz = lz - dz; const hl = Math.hypot(hx, hy, hz); const sp = Math.pow(Math.max(0, (nx * hx + ny * hy + nz * hz) / hl), 26) * C[5] * 2 * sh;
      v += (.2 + .26 * (nz * .5 + .5) + .1 * Math.max(0, wx)) * ao + .66 * df * sh * (.6 + .4 * ao); spc += sp; if (!C[3]) { r += C[0]; g += C[1]; b += C[2]; nc++; } t += C[3]; gl += C[4]; dp += D;
    }
    if (n * 2 < SS * SS) continue; const i = py * W + px; CV[i] = 1; V[i] = v / n; nc = nc || 1; CO[i * 3] = r / nc; CO[i * 3 + 1] = g / nc; CO[i * 3 + 2] = b / nc; TM[i] = t / n; GL[i] = gl / n; DP[i] = dp / n * sc; SPc[i] = spc / n;
  }
  const out = new Uint8ClampedArray(W * H * 4), LV = o.lv || 9;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, j = i * 4; if (CV[i]) {
      let v = V[i], cut = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const q = Y * W + X; if (CV[q] && DP[i] - DP[q] > (o.edge || 2.6)) cut = 1; } if (cut) v *= .62;
      v = v * 1.08 + SPc[i]; v = Math.max(0, Math.floor(v * LV + .5 + BAY[(y & 3) * 4 + (x & 3)] * .55) / LV); const g = GL[i] * .84;
      const lit = clamp(v, 0, 1.5);
      if (TM[i] > .5) { const m = clamp(Math.round((lit * .92 + g * .4) * 200), 20, 255); out[j] = m; out[j + 1] = 0; out[j + 2] = m; }
      else { let R = CO[i * 3], G = CO[i * 3 + 1], B = CO[i * 3 + 2]; const dk = clamp(1 - lit, 0, 1), hi = clamp(lit - .92, 0, 1); let r = R * lit * (1 - .16 * dk) + hi * .35, gg = G * lit * (1 - .2 * dk) + hi * .32, b = B * lit * (1 + .16 * dk) + hi * .2 + dk * .025; if (g > 0) { r = r * (1 - g) + R * 1.12 * g; gg = gg * (1 - g) + G * 1.12 * g; b = b * (1 - g) + B * 1.12 * g; } out[j] = Math.round(r * 255 / 5) * 5; out[j + 1] = Math.max(1, Math.round(gg * 255 / 5) * 5); out[j + 2] = Math.round(b * 255 / 5) * 5; }
      out[j + 3] = 255;
    } else { let m = 0, r = 0, g = 0, b = 0; for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + c; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const q = Y * W + X; if (CV[q]) { m++; r += CO[q * 3]; g += CO[q * 3 + 1]; b += CO[q * 3 + 2]; if (GL[q] > .7) m -= .9; } } if (m >= 1 && !o.noline) { const n = Math.max(1, Math.round(m)); out[j] = Math.round(r / n * 40 + 6); out[j + 1] = Math.max(1, Math.round(g / n * 34 + 4)); out[j + 2] = Math.round(b / n * 46 + 12); out[j + 3] = 255; } }
  }
  // 여백 자르기
  let a = W, b = H, C = -1, D = -1; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (out[(y * W + x) * 4 + 3]) { if (x < a) a = x; if (x > C) C = x; if (y < b) b = y; if (y > D) D = y; } if (C < 0) return { w: 1, h: 1, ox: 0, oy: 0, d: new Uint8ClampedArray(4) };
  const w = C - a + 1, h = D - b + 1, d = new Uint8ClampedArray(w * h * 4); for (let y = 0; y < h; y++) d.set(out.subarray(((y + b) * W + a) * 4, ((y + b) * W + a + w) * 4), y * w * 4); return { w, h, ox: a + x0, oy: b + y0, d };
}
