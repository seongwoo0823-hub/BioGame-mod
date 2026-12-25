// 지형: 256px 조각을 그때그때 픽셀 단위로 그려 둠. 절벽·경사로·웅덩이·생물막(크립)
import { hash } from './map.js';
const N = 256, CH = 256, FH = 22, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => v / 16 - .47);
const hx = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
// 이어 붙는 잡음판
function noise(cell, seed) { const o = new Float32Array(N * N), g = N / cell, r = (x, y) => hash(((x % g) + g) % g, ((y % g) + g) % g, seed), s = t => t * t * (3 - 2 * t); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const X = x / cell | 0, Y = y / cell | 0, u = s(x / cell - X), v = s(y / cell - Y); o[y * N + x] = (r(X, Y) * (1 - u) + r(X + 1, Y) * u) * (1 - v) + (r(X, Y + 1) * (1 - u) + r(X + 1, Y + 1) * u) * v; } return o; }
function mix(l) { const o = new Float32Array(N * N); let t = 0; for (const [c, w, s] of l) { const n = noise(c, s); t += w; for (let i = 0; i < o.length; i++) o[i] += n[i] * w; } for (let i = 0; i < o.length; i++) o[i] /= t; return o; }
// 세포 무늬(보로노이): 가장자리까지 거리와 칸 번호
function cells(g, seed, jit = .8) { const s = N / g, d = new Float32Array(N * N), id = new Float32Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const X = Math.floor(x / s), Y = Math.floor(y / s); let a = 1e9, b = 1e9, k = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const p = (X + i + g) % g, q = (Y + j + g) % g, dx = (X + i + .5 + (hash(p, q, seed) - .5) * jit) * s - x, dy = (Y + j + .5 + (hash(p, q, seed + 1) - .5) * jit) * s - y, D = dx * dx + dy * dy; if (D < a) { b = a; a = D; k = hash(p, q, seed + 2); } else if (D < b) b = D; } d[y * N + x] = (Math.sqrt(b) - Math.sqrt(a)) / s; id[y * N + x] = k; } return { d, id }; }
const THEME = {
  flesh: { lo: ['#3f2a33', '#654249', '#7d5353'], hi: ['#5f4040', '#8f655a', '#b08770'], face: ['#2b1420', '#6e2f3a', '#a4555a'], lip: '#d9a990', pool: ['#4d0d1a', '#a3202c', '#ec6a4a'], vein: '#8e3040', vein2: '#46507c' },
  soil: { lo: ['#2e2a1f', '#514830', '#6b5d3a'], hi: ['#3a4029', '#575f36', '#7a7f48'], face: ['#1f1712', '#4e3826', '#7d5d3c'], lip: '#b7b766', pool: ['#10293a', '#23586c', '#79bcc4'], vein: '#3c3323', vein2: '#7c5a34' },
  agar: { lo: ['#26343c', '#3f555b', '#567074'], hi: ['#48605f', '#718b82', '#9bb19c'], face: ['#16232c', '#34505a', '#5f8a8c'], lip: '#d3e2c0', pool: ['#5a3410', '#b5792a', '#f3cf6a'], vein: '#2e444c', vein2: '#87a59a' },
};
const ramp = (r, v) => { v = clamp(v, 0, 1) * 2; const i = v < 1 ? 0 : 1, t = v - i, a = r[i], b = r[i + 1]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
export class Terrain {
  constructor(map, deco) {
    this.m = map; this.deco = deco; const t = THEME[map.theme]; this.t = {}; for (const k in t) this.t[k] = Array.isArray(t[k]) ? t[k].map(hx) : hx(t[k]); this.PW = map.W * 32; this.PH = map.H * 32; this.CW = Math.ceil(this.PW / CH); this.CHn = Math.ceil(this.PH / CH); this.ch = new Map();
    this.n1 = mix([[64, 1, 1], [32, .7, 2], [16, .4, 3]]); this.n2 = mix([[32, .6, 4], [8, .8, 5], [4, .6, 6]]); this.n3 = noise(16, 7); this.fine = mix([[4, .5, 8], [2, .5, 9]]); this.big = mix([[128, 1, 10], [64, .6, 11]]);
    this.ce = cells(map.theme === 'flesh' ? 14 : map.theme === 'soil' ? 20 : 9, 12); this.ce2 = cells(6, 31, 1);
    const { W, H, ramp: R } = map; this.rt = new Float32Array(W * H);   // 경사로에서 높은 쪽까지 진행 정도
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const r = R[y * W + x]; if (!r) continue; const dx = r === 2 ? 1 : r === 4 ? -1 : 0, dy = r === 1 ? -1 : r === 3 ? 1 : 0; let a = 0, b = 0, p = x + dx, q = y + dy; while (p >= 0 && q >= 0 && p < W && q < H && R[q * W + p]) { a++; p += dx; q += dy; } p = x - dx; q = y - dy; while (p >= 0 && q >= 0 && p < W && q < H && R[q * W + p]) { b++; p -= dx; q -= dy; } this.rt[y * W + x] = (b + .5) / (a + b + 1); }
    this.dl = this.place(); this.mini = this.makeMini(); this.initCreep();
  }
  bil(A, x, y) { const { W, H } = this.m; x = x / 32 - .5; y = y / 32 - .5; const X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y, g = (a, b) => A[clamp(b, 0, H - 1) * W + clamp(a, 0, W - 1)]; return (g(X, Y) * (1 - u) + g(X + 1, Y) * u) * (1 - v) + (g(X, Y + 1) * (1 - u) + g(X + 1, Y + 1) * u) * v; }
  place() { const { W, H, walk, lvl, pool, ramp: R, res } = this.m, o = [], th = this.m.theme; const hi = (x, y) => x >= 0 && y >= 0 && x < W && y < H && lvl[y * W + x]; for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (walk[i] || R[i]) continue; const h = hash(x, y, 77); if (pool[i]) { if (h < .035 && pool[i - 1] && pool[i + 1] && pool[i - W] && pool[i + W]) o.push([x, y, th + (h * 1000 | 0) % 4]); continue; } if (hi(x, y - 1)) continue; if (h < .3 && !res.some(r => x >= r.x - 1 && x <= r.x + r.w && y >= r.y - 1 && y <= r.y + r.h)) o.push([x, y, th + (h * 997 | 0) % 4]); } return o; }
  get(cx, cy, make) { const k = cy * this.CW + cx; let c = this.ch.get(k); if (!c && make) { c = this.gen(cx, cy); this.ch.set(k, c); } return c; }
  // 한 조각 그리기
  gen(cx, cy) {
    const cv = document.createElement('canvas'); cv.width = cv.height = CH; const g = cv.getContext('2d'), im = g.createImageData(CH, CH), D = im.data, { W, H, lvl, pool, ramp: R } = this.m, T = this.t, x0 = cx * CH, y0 = cy * CH, P = FH + 4, SW = CH + 24, SH = CH + P + 12;
    // 높은 땅/웅덩이 덮개를 넉넉히 미리 계산
    const hiM = new Uint8Array(SW * SH), poM = new Uint8Array(SW * SH), Q = this.n1, Q2 = this.n3; for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) { const X = x0 + x - 12, Y = y0 + y - P, i = (Y & 255) * N + (X & 255), w = (Q[i] - .5) * .34 + (Q2[i] - .5) * .12; const tx = clamp(X >> 5, 0, W - 1), ty = clamp(Y >> 5, 0, H - 1), t = ty * W + tx; if (!R[t]) { if (lvl[t] || this.bil(lvl, X, Y) + w > .36) hiM[y * SW + x] = 1; } if (this.bil(pool, X, Y) + w * .7 > .52) poM[y * SW + x] = 1; }
    const th = this.m.theme;
    for (let y = 0; y < CH; y++) for (let x = 0; x < CH; x++) {
      const X = x0 + x, Y = y0 + y, i = (Y & 255) * N + (X & 255), s = (y + P) * SW + x + 12, j = (y * CH + x) * 4, tx = clamp(X >> 5, 0, W - 1), ty = clamp(Y >> 5, 0, H - 1), t = ty * W + tx; let c, v, q = 11;
      const big = this.big[((Y >> 2) & 255) * N + ((X >> 2) & 255)], hi = hiM[s], rp = R[t]; if (X >= this.PW || Y >= this.PH) { D[j + 3] = 255; continue; }
      const ground = up => { const ce = this.ce; let v = .16 + this.n1[i] * .34 + this.n2[i] * .3 + (big - .5) * .7 + (this.fine[i] - .5) * .2; let cc = null;
        if (th === 'flesh') { const e = ce.d[i]; v += (ce.id[i] - .5) * .18; if (e < .1) v -= .15; else if (e > .55) v += .07; if (e < .06 && ce.id[i] > .9) cc = T.vein; }
        else if (th === 'soil') { const e = ce.d[i]; if (ce.id[i] > .74) { v += e > .16 ? .2 : -.16; } if (this.ce2.id[i] > .8 && this.ce2.d[i] > .5 && !up) cc = T.vein2; if (up && this.fine[i] > .6) v += .14; }
        else { const gx = X % 64, gy = Y % 64; if (gx < 1 || gy < 1) v += .1; const e = ce.d[i]; if (ce.id[i] > .7 && e > .24) v += .13; else if (ce.id[i] > .7 && e > .18) v -= .12; }
        const r = up ? T.hi : T.lo; if (cc) { const l = .55 + v * .7; return [cc[0] * l, cc[1] * l, cc[2] * l, v]; } v = Math.floor(v * q + BAY[(y & 3) * 4 + (x & 3)] * .8 + .5) / q; const C = ramp(r, v); C.push(v); return C; };
      if (hi) { c = ground(1); const rb = R[Math.min(H - 1, (Y + 3) >> 5) * W + tx]; if (rb) ; else if (!hiM[s + SW] || !hiM[s + SW * 2]) c = T.lip; else if (!hiM[s + SW * 4]) c = c.map((a, k) => k < 3 ? a * .8 + T.lip[k] * .2 : a); else if (!hiM[s - SW * 2] || !hiM[s - 2] ) c = c.map(a => a * 1.18); else if (!hiM[s + 2]) c = c.map(a => a * .75); if (lvl[t] === 0 && rp) c = ground(1); }
      else {
        let k = 0; if (!rp) for (let a = 1; a <= FH; a++) if (hiM[s - a * SW]) { k = a; break; }
        if (k) { const u = k / FH, sx = this.n3[(X * 3 & 255)], st = this.n2[((Y >> 1) & 255) * N + ((X * 2) & 255)]; v = .78 - u * .55 + (sx - .5) * .5 + (st - .5) * .35; if (!hiM[s - k * SW - 6] || !hiM[s - k * SW + 6]) v -= .12; v = Math.floor(v * 8 + BAY[(y & 3) * 4 + (x & 3)] * .7 + .5) / 8; c = ramp(T.face, v); if (k < 3) c = c.map(a => a * .6); }
        else if (poM[s]) { let b = 0; for (let a = 1; a < 8; a++) if (!poM[s - a * SW]) { b = a; break; } if (b) c = ramp(T.face, .55 - b * .06 + (this.n2[i] - .5) * .4); else { v = .12 + this.n1[(Y + 60 & 255) * N + (X & 255)] * .5 + (this.n3[i] - .5) * .2; if (Math.abs(this.n1[(Y * 2 & 255) * N + (X + 30 & 255)] - .52) < .018) v += .4; if (!poM[s + SW * 2] || !poM[s + 2] || !poM[s - 2]) v += .3; let f = 0; for (let a = 8; a < 13; a++) if (!poM[s - Math.min(a, P - 1) * SW]) f = 1; if (f) v -= .2; c = ramp(T.pool, Math.floor(v * 9 + BAY[(y & 3) * 4 + (x & 3)] * .8 + .5) / 9); } }
        else if (rp) { const fx = (X & 31) / 32, fy = (Y & 31) / 32, p = this.rt[t], L = rp === 1 || rp === 3 ? 1 : 1; let along = rp === 1 ? 1 - fy : rp === 3 ? fy : rp === 2 ? fx : 1 - fx; const step = 1 / 4; const a = clamp(p + (along - .5) * step, 0, 1); const A = ground(0), Bc = ground(1), w = rp === 1 || rp === 3 ? X : Y, bnd = ((along * 32 + (this.n3[i] - .5) * 7) % 10); let l = 1; if (bnd < 1.4) l = .84; else if (bnd < 2.8) l = 1.1; const e = rp === 1 || rp === 3 ? [R[t - 1], R[t + 1], X & 31] : [R[t - W], R[t + W], Y & 31]; if (!e[0] && e[2] < 4 || !e[1] && e[2] > 27) l *= .62; c = [0, 1, 2].map(z => (A[z] + (Bc[z] - A[z]) * a) * l * 1.06); }
        else { c = ground(0); let sh = 0; for (let a = 0; a < 3; a++) { const d = 4 + a * 4; if (hiM[s - (d >> 1) * SW - d] || hiM[s - (FH + 3 - a) * SW]) sh = 1; } if (sh) c = c.map(a => a * .66); if (poM[s + 3 * SW] || poM[s + 4] || poM[s - 4] || poM[s - 3 * SW]) c = c.map((a, z) => z < 3 ? a * .8 : a); }
      }
      D[j] = c[0]; D[j + 1] = c[1]; D[j + 2] = c[2]; D[j + 3] = 255;
    }
    g.putImageData(im, 0, 0); if (this.deco) for (const [tx, ty, k] of this.dl) { const X = tx * 32 + 16 - x0, Y = ty * 32 + 20 - y0; if (X > -50 && Y > -50 && X < CH + 50 && Y < CH + 50) this.deco(g, k, X, Y); } return cv;
  }
  makeMini() { const { W, H, lvl, pool, ramp: R, walk } = this.m, T = this.t, o = new Uint8ClampedArray(W * H * 4); for (let i = 0; i < W * H; i++) { const c = pool[i] ? T.pool[1] : R[i] ? T.hi[1] : lvl[i] ? T.hi[2] : !walk[i] ? T.face[1] : T.lo[1]; o[i * 4] = c[0]; o[i * 4 + 1] = c[1]; o[i * 4 + 2] = c[2]; o[i * 4 + 3] = 255; } return o; }
  // 생물막: 네 귀퉁이가 덮였는지에 따라 16가지 모양 × 이어지는 무늬 4×4
  initCreep() {
    const cv = this.cr = document.createElement('canvas'); cv.width = cv.height = 512; const g = cv.getContext('2d'), im = g.createImageData(512, 512), D = im.data, C = [[34, 17, 38], [82, 42, 80], [146, 88, 130]], ce = cells(9, 50); for (let p = 0; p < 16; p++) for (let k = 0; k < 16; k++) { const ox = (p % 4) * 128 + (k % 4) * 32, oy = (p >> 2) * 128 + (k >> 2) * 32, X0 = (k % 4) * 32, Y0 = (k >> 2) * 32; for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const u = (x + .5) / 32, v = (y + .5) / 32, a = p & 1, b = p >> 1 & 1, c = p >> 2 & 1, d = p >> 3 & 1; const wrap = (Y0 + y) * 2 * N + (X0 + x) * 2, n = this.n1[wrap % (N * N)]; const h = (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v, m = h + (n - .5) * .5 * (h > .05 && h < .95 ? 1 : 0); if (m < .48) { if (m > .4 && h > 0) { const j = ((oy + y) * 512 + ox + x) * 4; D[j + 3] = 90; } continue; } const q = ((Y0 + y) * 2 % 256) * N + (X0 + x) * 2 % 256, e = ce.d[q]; let l = .22 + e * .75 + (this.n2[q] - .5) * .5; if (e > .62) l += .25; if (m < .56) l = l * .5 + .42; l = Math.floor(l * 9 + BAY[(y & 3) * 4 + (x & 3)] * .8 + .5) / 9; const K = ramp(C, l), j = ((oy + y) * 512 + ox + x) * 4; D[j] = K[0]; D[j + 1] = K[1]; D[j + 2] = K[2]; D[j + 3] = 255; } } g.putImageData(im, 0, 0);
  }
  creep(g, c, x0, y0, x1, y1, ox, oy) { const { W, H } = this.m, at = (x, y) => x >= 0 && y >= 0 && x < W && y < H && c[y * W + x] ? 1 : 0, co = (x, y) => at(x - 1, y - 1) + at(x, y - 1) + at(x - 1, y) + at(x, y) >= 2 ? 1 : 0; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const p = co(x, y) | co(x + 1, y) << 1 | co(x, y + 1) << 2 | co(x + 1, y + 1) << 3; if (!p) continue; g.drawImage(this.cr, (p % 4) * 128 + (x & 3) * 32, (p >> 2) * 128 + (y & 3) * 32, 32, 32, x * 32 - ox, y * 32 - oy, 32, 32); } }
}
export { CH };
