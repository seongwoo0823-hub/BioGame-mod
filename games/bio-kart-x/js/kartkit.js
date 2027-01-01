// 카트를 만드는 공구함: 차체 판(단면 잇기) · 틈새선 · 도색 띠 · 펜더 · 타이어 · 엔진 · 핸들 · 등
// 앞쪽 -Z, 바퀴 바닥 y=0. 재질 종류(kind)는 toon.js 머리말과 같음
import * as THREE from 'three';
const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const INK = '#12151c', STEEL = '#c3ccd6', IRON = '#6d7682', GUN = '#3a414c', GUM = '#1b1d22';

// ---------------------------------------------------------------- 기본 도형
export function mk(P, I, N) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); if (N) g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); else g.computeVertexNormals(); return g; }
export const ball = (r, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, n = 11) => new THREE.SphereGeometry(r, n, Math.max(r < 0.06 ? 4 : 5, Math.round(n * 0.55))).scale(sx, sy, sz).translate(x, y, z);
export const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
export const rod = (r1, r2, h, x, y, z, ax = 'y', n = 12) => { const g = new THREE.CylinderGeometry(r1, r2, h, n); if (ax === 'x') g.rotateZ(PI / 2); if (ax === 'z') g.rotateX(PI / 2); return g.translate(x, y, z); };
export const ring = (r, t, n = 16, m = 5, arc = PI * 2) => new THREE.TorusGeometry(r, t, m, n, arc);
export const pipe = (pts, r, n = 10, seg = 6, closed) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p)), !!closed), n > 16 ? Math.round(n * 0.75) : n, r, Math.min(r < 0.021 ? 5 : 6, seg), !!closed);
export const lathe = (pts, n = 18) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), n);
// 두 점을 잇는 막대
export function bar(a, b, r, n = 6, r2 = r) { n = Math.min(n, 6); const A = V(...a), d = V(...b).sub(A), h = d.length(); return new THREE.CylinderGeometry(r2, r, h, n).translate(0, h / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())).translate(...a); }
// 굵기가 변하는 관
export function horn(pts, r0, r1, n = 10, seg = 7, f = t => t) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => V(...p))), fr = c.computeFrenetFrames(n, false), P = [], I = [];
  for (let i = 0; i <= n; i++) { const t = i / n, p = c.getPointAt(t), r = Math.max(0.002, r0 + (r1 - r0) * f(t)), N = fr.normals[i], B = fr.binormals[i]; for (let k = 0; k < seg; k++) { const a = k / seg * PI * 2, x = Math.cos(a) * r, y = Math.sin(a) * r; P.push(p.x + N.x * x + B.x * y, p.y + N.y * x + B.y * y, p.z + N.z * x + B.z * y); } }
  for (let i = 0; i < n; i++) for (let k = 0; k < seg; k++) { const a = i * seg + k, b = i * seg + (k + 1) % seg; I.push(a, b, a + seg, b, b + seg, a + seg); }
  const e = P.length / 3, q = c.getPointAt(1), s = c.getPointAt(0); P.push(q.x, q.y, q.z, s.x, s.y, s.z); for (let k = 0; k < seg; k++) { const b = (k + 1) % seg; I.push(n * seg + k, n * seg + b, e, b, k, e + 1); }
  return mk(P, I);
}
// 모서리를 깎은 판 (그린 면은 XY, 두께는 Z). sm>1 이면 점 사이를 둥글게
export function slab(pts, d = 0.04, bev = 0.012, sm = 1) {
  let p = pts.map(q => new THREE.Vector2(q[0], q[1]));
  if (sm > 1) p = new THREE.CatmullRomCurve3(pts.map(q => V(q[0], q[1], 0)), true, 'catmullrom', 0.5).getPoints(pts.length * sm).slice(0, -1).map(q => new THREE.Vector2(q.x, q.y));
  if (THREE.ShapeUtils.area(p) < 0) p.reverse();
  const n = p.length, P = [], I = [], inn = p.map((q, i) => { const a = p[(i + n - 1) % n], b = p[(i + 1) % n], t1 = q.clone().sub(a).normalize(), t2 = b.clone().sub(q).normalize(), m = new THREE.Vector2(-(t1.y + t2.y), t1.x + t2.x).normalize(); return q.clone().addScaledVector(m, bev); });
  const h = d / 2, rows = bev ? [[inn, h], [p, h - bev], [p, -h + bev], [inn, -h]] : [[p, h], [p, -h]];
  rows.forEach(([r, z]) => r.forEach(q => P.push(q.x, q.y, z)));
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; I.push(a, a + n, b, b, a + n, b + n); }
  const c0 = P.length / 3; for (const z of [h, -h]) inn.forEach(q => P.push(q.x, q.y, z));
  for (const f of THREE.ShapeUtils.triangulateShape(inn, [])) { I.push(c0 + f[0], c0 + f[1], c0 + f[2], c0 + n + f[0], c0 + n + f[2], c0 + n + f[1]); }
  return mk(P, I);
}
// 모서리를 깎은 상자
export const cbox = (w, h, d, x = 0, y = 0, z = 0, b = 0.018) => { const c = b * 1.2, X = w / 2, Y = h / 2; return slab([[-X + c, -Y], [X - c, -Y], [X, -Y + c], [X, Y - c], [X - c, Y], [-X + c, Y], [-X, Y - c], [-X, -Y + c]], d, b).translate(x, y, z); };
export const mir = g => { const h = g.clone(), a = h.attributes.position.array, n = h.attributes.normal.array; for (let i = 0; i < a.length; i += 3) { a[i] = -a[i]; n[i] = -n[i]; } const q = h.index.array; for (let i = 0; i < q.length; i += 3) { const t = q[i]; q[i] = q[i + 1]; q[i + 1] = t; } if (g.userData.sh) h.userData.sh = g.userData.sh; return h; };
// 모양 점들
export const SH = {
  circle: (r, n = 12, sx = 1) => [...Array(n)].map((_, i) => [Math.cos(i / n * PI * 2) * r * sx, Math.sin(i / n * PI * 2) * r]),
  hex: (r, a = 0) => [...Array(6)].map((_, i) => [Math.cos(i * PI / 3 + a) * r, Math.sin(i * PI / 3 + a) * r]),
  star: (n, a, b) => [...Array(n * 2)].map((_, i) => { const r = i % 2 ? b : a, q = PI / 2 + i * PI / n; return [Math.cos(q) * r, Math.sin(q) * r]; }),
  leaf: (l, w) => [[0, 0], [w * 0.8, l * 0.25], [w, l * 0.5], [w * 0.55, l * 0.8], [0, l], [-w * 0.55, l * 0.8], [-w, l * 0.5], [-w * 0.8, l * 0.25]],
  slit: (w, h, k = 0.3) => [[-w / 2, -h * k], [w * 0.35, -h / 2], [w / 2, 0], [w / 2, h / 2], [-w * 0.2, h * 0.3], [-w / 2, h * 0.1]],
  rect: (w, h) => { const c = Math.min(w, h) * 0.25, X = w / 2, Y = h / 2; return [[-X + c, -Y], [X - c, -Y], [X, -Y + c], [X, Y - c], [X - c, Y], [-X + c, Y], [-X, Y - c], [-X, -Y + c]]; },
  bolt: s => [[0.1, 1], [-0.5, -0.1], [-0.08, -0.1], [-0.2, -1], [0.5, 0.2], [0.08, 0.2], [0.35, 1]].map(p => [p[0] * s, p[1] * s]),
};

// ---------------------------------------------------------------- 차체 판: 단면 [z, 반폭, 아래, 위, 허리높이(.45), 윗폭비(.72), 바닥폭비(.8), 둥글기(.3), 지붕배(.06), 가운데x(0)]
const DEF = [0, 0, 0, 0, 0.45, 0.72, 0.8, 0.3, 0.06, 0], HN = 10, RN = 18;
export class Loft {
  constructor(secs, o = {}) { this.s = secs.map(s => DEF.map((d, i) => s[i] ?? d)); this.o = o; this.c = new Map(); }
  par(z) {
    const s = this.s, n = s.length; let j = 0; while (j < n - 2 && z > s[j + 1][0]) j++;
    const t = clamp((z - s[j][0]) / (s[j + 1][0] - s[j][0]), 0, 1), a = s[Math.max(0, j - 1)], b = s[j], c = s[j + 1], d = s[Math.min(n - 1, j + 2)];
    return DEF.map((_, k) => k ? 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t) : z);
  }
  // 반쪽 단면: 위 가운데 → 옆 → 아래 가운데
  half(z, k = 1) {
    const key = z + '|' + k; if (this.c.has(key)) return this.c.get(key);
    let [, w, lo, hi, yb, t, b, r, cr, cx] = this.par(z); if (this.o.mod) k *= this.o.mod(z); w = Math.max(0.006, w); hi = Math.max(lo + 0.01, hi); const my = (lo + hi) / 2; w *= k; lo = my + (lo - my) * k; hi = my + (hi - my) * k;
    const h = hi - lo; yb = clamp(yb, 0.05, 0.95); r = clamp(r, 0.05, 0.48); const C = [[0, hi], [t * w, hi - cr * h], [w, lo + yb * h], [b * w, lo], [0, lo]], o = [[0, hi]];
    for (let i = 1; i < 4; i++) { const [p, c, n] = [C[i - 1], C[i], C[i + 1]], a = [c[0] + (p[0] - c[0]) * r, c[1] + (p[1] - c[1]) * r], e = [c[0] + (n[0] - c[0]) * r, c[1] + (n[1] - c[1]) * r]; o.push(a); if (i < 3) o.push([c[0] * 0.5 + (a[0] + e[0]) * 0.25, c[1] * 0.5 + (a[1] + e[1]) * 0.25]); o.push(e); }
    o.push([0, lo]); o.cx = cx; this.c.set(key, o); return o;
  }
  // 실제로 그리는 단면 자리 [z, 크기, 밝기]
  stations() {
    if (this.st) return this.st; const { s, o } = this, sub = o.sub || 2, st = []; for (let j = 0; j < s.length - 1; j++) for (let i = 0; i < sub; i++) st.push([s[j][0] + (s[j + 1][0] - s[j][0]) * i / sub, 1, 1]); st.push([s[s.length - 1][0], 1, 1]); this.raw = st.map(r => r[0]);
    for (const g of o.gaps || []) st.push([g - 0.007, 1, 1], [g, 0.965, 0.08], [g + 0.007, 1, 1]);
    return this.st = st.sort((a, b) => a[0] - b[0]);
  }
  // 그려진 면 위의 단면 (이웃 단면 사이는 곧게 이음)
  flat(z) { this.stations(); const R = this.raw, n = R.length; z = clamp(z, R[0], R[n - 1]); let j = 0; while (j < n - 2 && z > R[j + 1]) j++; const t = (z - R[j]) / (R[j + 1] - R[j]), a = this.half(R[j]), b = this.half(R[j + 1]), o = a.map((p, i) => [p[0] + (b[i][0] - p[0]) * t, p[1] + (b[i][1] - p[1]) * t]); o.cx = a.cx + (b.cx - a.cx) * t; return o; }
  geo() {
    const st = this.stations(), P = [], I = [], sh = [];
    for (const [z, k, c] of st) { const h = k === 1 && this.raw.includes(z) ? this.half(z) : this.flat(z), m0 = k === 1 ? 0 : 1; let my = 0; if (m0) my = (h[0][1] + h[HN - 1][1]) / 2; for (let i = 0; i < RN; i++) { const q = i < HN ? h[i] : h[RN - i], m = i < HN ? 1 : -1; P.push(h.cx + q[0] * m * k, m0 ? my + (q[1] - my) * k : q[1], z); sh.push(c); } }
    const n = st.length - 1;
    const under = this.o.under && this.s.every(r => r[2] < 0.33);      // 땅 가까운 차체의 바닥면은 보이지 않으므로 뺌
    for (let j = 0; j < n; j++) for (let i = 0; i < RN; i++) { if (under && (i === HN - 2 || i === HN - 1)) continue; const a = j * RN + i, b = j * RN + (i + 1) % RN; I.push(a, a + RN, b, b, a + RN, b + RN); }
    for (const [j, f] of [[0, 1], [n, 0]]) { const c = P.length / 3, h = this.half(st[j][0]); for (let i = 0; i < RN; i++) { const q = (j * RN + i) * 3; P.push(P[q], P[q + 1], P[q + 2]); sh.push(1); } P.push(h.cx, (h[0][1] + h[HN - 1][1]) / 2, st[j][0]); sh.push(1); for (let i = 0; i < RN; i++) { const a = c + i, b = c + (i + 1) % RN; f ? I.push(c + RN, a, b) : I.push(c + RN, b, a); } }
    const g = mk(P, I); g.userData.sh = sh; g.userData.keep = 1; return g;
  }
  top(z, x) { const h = this.flat(z), q = Math.abs(x - h.cx); for (let i = 0; i < 6; i++) if (q <= h[i + 1][0] + 1e-6) { const d = h[i + 1][0] - h[i][0] || 1; return h[i][1] + (h[i + 1][1] - h[i][1]) * clamp((q - h[i][0]) / d, 0, 1); } return h[5][1]; }
  side(z, y) { const h = this.flat(z); for (let i = 1; i < HN - 1; i++) if (y <= h[i][1] && y >= h[i + 1][1]) { const d = h[i][1] - h[i + 1][1] || 1; return h.cx + h[i][0] + (h[i + 1][0] - h[i][0]) * (h[i][1] - y) / d; } return h.cx + h[4][0]; }
  // 표면을 따라가는 띠: pts = [[x,z]…](위) 또는 [[z,y]…](옆). w = 폭 (수 또는 t=>폭)
  ribbon(pts, w, side, n = 10, off = side ? 0.01 : 0.007) {
    const c = new THREE.CatmullRomCurve3(pts.map(p => V(p[0], p[1], 0)), false, 'catmullrom', 0.4), P = [], I = [], f = typeof w === 'number' ? () => w : w;
    for (let i = 0; i <= n; i++) { const t = i / n, p = c.getPoint(t), d = c.getTangent(t), W = f(t) / 2; for (let k = -1; k <= 1; k++) { const a = p.x - d.y * W * k, b = p.y + d.x * W * k; side ? P.push(this.side(a, b) + off, b, a) : P.push(a, this.top(b, a) + off, b); } }
    for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) { const a = i * 3 + k; I.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); }
    return up(P, I, side ? 0 : 1);
  }
  // 표면에 붙인 무늬(가운데에서 부채꼴): 위는 [x,z], 옆은 [z,y]
  decal(pts, x, y, side, off = 0.006) {
    const n = pts.length, P = [], I = [], put = (a, b) => side ? P.push(this.side(a, b) + off, b, a) : P.push(a, this.top(b, a) + off, b);
    put(x, y); for (const k of [0.5, 1]) for (const p of pts) put(x + p[0] * k, y + p[1] * k);
    for (let i = 0; i < n; i++) { const a = 1 + i, b = 1 + (i + 1) % n; I.push(0, a, b, a, a + n, b, b, a + n, b + n); }
    return up(P, I, side ? 0 : 1);
  }
}
// 겉면 방향을 +축으로 맞춤
function up(P, I, ax) { const g = up0(P, I, ax); g.userData.keep = 1; return g; }
function up0(P, I, ax) { const g = mk(P, I), n = g.attributes.normal.array; let s = 0; for (let i = ax; i < n.length; i += 3) s += n[i]; if (s < 0) { for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } return mk(P, I); } return g; }
// 숫자 (막대 7개) → [가운데x, 가운데y, 가로?, …]
const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
export function digits(txt, h) { const w = h * 0.5, t = h * 0.15, o = []; [...txt].forEach((c, i) => { const x = (i - (txt.length - 1) / 2) * h * 0.74; for (const s of SEG[c]) { const q = { a: [0, h / 2, 1], g: [0, 0, 1], d: [0, -h / 2, 1], b: [w / 2, h / 4], c: [w / 2, -h / 4], e: [-w / 2, -h / 4], f: [-w / 2, h / 4] }[s]; o.push(q[2] ? [x + q[0], q[1], w + t, t] : [x + q[0], q[1], t, h / 2 + t]); } }); return o; }

// 바퀴 덮개: 각도 a0~a1 (0 = 앞쪽 수평, 90 = 꼭대기, 180 = 뒤쪽 수평), R 반지름, w 폭. f(t) 로 폭을, k(t) 로 반지름을 바꿈
export function fender(x, y, z, R, w, a0, a1, o = {}) {
  const n = o.n || 8, t = o.t || 0.028, P = [], I = [], cr = o.cr ?? 0.03, dr = o.drop ?? 0.035; const sh = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, a = (a0 + (a1 - a0) * u) * PI / 180, W = w / 2 * (o.f ? o.f(u) : 1), r = R * (o.k ? o.k(u) : 1), c = Math.cos(a), s = Math.sin(a);
    for (const [q, d] of [[-1, -dr], [-0.88, 0], [-0.45, cr * 0.78], [0, cr], [0.45, cr * 0.78], [0.88, 0], [1, -dr], [0.86, -t - 0.012], [0, cr - t], [-0.86, -t - 0.012]]) { P.push(x + q * W, y + s * (r + d), z - c * (r + d)); sh.push(d < -t ? 0.5 : 1); }
  }
  for (let i = 0; i < n; i++) for (let k = 0; k < 10; k++) { const a = i * 10 + k, b = i * 10 + (k + 1) % 10; I.push(a, a + 10, b, b, a + 10, b + 10); }
  const e = n * 10; for (const q of [[0, 1, 9], [1, 2, 9], [2, 3, 9], [3, 8, 9], [3, 4, 8], [4, 5, 8], [5, 7, 8], [5, 6, 7]]) { I.push(q[0], q[1], q[2], e + q[0], e + q[2], e + q[1]); }
  const g = mk(P, I); g.userData.sh = sh; return g;
}
// 코일 스프링이 감긴 완충기
export function shock(a, b, r = 0.034) {
  const A = V(...a), v = V(...b).sub(A), h = v.length(), P = [], I = [], add = (g, y) => { const o = P.length / 3, p = g.attributes.position.array; for (let i = 0; i < p.length; i += 3) P.push(p[i], p[i + 1] + y, p[i + 2]); for (const x of g.index.array) I.push(x + o); };
  add(new THREE.CylinderGeometry(r * 0.42, r * 0.42, h, 6, 1, true), h / 2); const t = new THREE.TorusGeometry(r, r * 0.3, 3, 7).rotateX(PI / 2 - 0.16); for (let i = 0; i < 4; i++) add(t, h * (0.24 + i * 0.16));
  return mk(P, I).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), v.normalize())).translate(...a);
}

// ---------------------------------------------------------------- 바퀴 (가운데가 원점, 축은 X). 결과: [형태, 색, 종류] 목록
// tread 0 세로홈 · 1 블록 · 2 V자 · 3 매끈 · 4 돌기 · 5 물결 / hub 0 두 갈래 살 · 1 별 · 2 촘촘한 살 · 3 꽃잎 · 4 터빈 · 5 오목 접시 · 6 빈 고리 · 7 비드락(오프로드)
export function wheelGeos(r, w, L, out = 1) {
  const o = [], a = (g, c, k) => o.push([g, c, k]), W = w / 2, n = 22, tr = L.tread | 0, hub = L.hub | 0, R0 = hub === 6 ? 0.76 : 0.66;
  // 고무: [반지름비, 폭비, 홈?]
  const pf = [[R0, -0.9], [0.8, -1], [0.93, -0.98], [0.985, -0.8], [1, -0.5], [1, -0.16], [1, 0.16], [1, 0.5], [0.985, 0.8], [0.93, 0.98], [0.8, 1], [R0, 0.9]], m = pf.length, P = [], I = [], sh = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j < m; j++) {
    let [q, x] = pf[j], s = 1; const face = j > 1 && j < m - 2, mid = j > 3 && j < m - 4;
    let g = 0; if (face) { if (tr === 0) g = mid && (j === 5 || j === 6) ? 1 : 0; if (tr === 1) g = (i + (j > 5 ? 1 : 0)) % 2 && !mid || mid && i % 2 ? 1 : 0; if (tr === 2) g = (i + Math.abs(j - 5.5) * 0.99 | 0) % 3 === 0 ? 1 : 0; if (tr === 4) g = (i + j) % 2 ? 1 : -0.9; if (tr === 5) g = (i + [0, 1, 2, 1, 0][j % 5]) % 4 === 0 ? 1 : 0; }
    if (!face) s = 0.72; if (g > 0) { q -= 0.04; s = 0.22; } else if (g < 0) q += 0.012;
    const A = i / n * PI * 2; P.push(x * W, Math.cos(A) * q * r, Math.sin(A) * q * r); sh.push(s);
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const A = i * m + j; I.push(A, A + m, A + 1, A + 1, A + m, A + m + 1); }
  const g = mk(P, I); g.userData.sh = sh; a(g, L.rub || '#3b3e45', 0.1);
  const X = f => out * W * f, disc = (r0, r1, x0, x1, c, k, seg = 18) => { const gg = lathe(out > 0 ? [[r1 * r, X(x1)], [r0 * r, X(x0)]] : [[r0 * r, X(x0)], [r1 * r, X(x1)]], seg).rotateZ(-PI / 2); a(gg, c, k); };
  disc(0.825, 0.865, 1.012, 1.008, L.band || L.c2, 0.3, 22);                        // 옆면 띠
  a(new THREE.CircleGeometry(r * R0, 18).rotateY(-out * PI / 2).translate(-X(0.82), 0, 0), '#23272f', 0.3);   // 안쪽 막이
  const met = L.glow ? 0.5 : 1, c1 = L.c1, c2 = L.c2, rot = (gg, i, k) => gg.rotateX(i * PI * 2 / k);
  disc(R0 - 0.05, R0 + 0.012, 0.93, 0.99, c1, met); disc(R0 - 0.07, R0 - 0.05, 0.1, 0.93, '#5a6069', 0.9);                // 림 테두리와 깊은 안쪽
  if (L.glow) disc(R0 - 0.075, R0 - 0.045, 0.95, 0.97, L.glow, 2);
  if (hub === 6) { disc(0.6, 0.7, -0.1, 0.1, c2, 0.5); a(rod(r * 0.1, r * 0.1, w * 0.9, 0, 0, 0, 'x', 10), c1, 1); for (let i = 0; i < 3; i++) a(rot(box(W * 0.5, r * 0.62, r * 0.05, 0, r * 0.38, 0), i, 3), c2, 1); a(ring(r * 0.2, r * 0.03, 16, 5).rotateY(PI / 2).translate(X(0.75), 0, 0), L.glow || c1, L.glow ? 2 : 1); return o; }
  disc(0.12, 0.46, 0.12, 0.12, '#7d838b', 0.9, 18); disc(0.46, R0 - 0.06, 0.08, 0.08, '#15171b', 0.1, 18); disc(0, 0.2, 0.3, 0.16, GUN, 0.9, 12);                        // 브레이크 원판
  // 살: 가운데 낮고 테두리 쪽이 나온 모양
  const sp = (r0, r1, w0, w1, d, x0, x1, off = 0, sw = 0) => { const q = [], f = (rr, ww, x, dd, z) => { for (const [s1, s2] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) q.push(X(x) + out * s2 * dd / 2, rr * r, s1 * ww * r + z * r); }; f(r0, w0, x0, d, off); f(r1, w1, x1, d, off + sw); const gg = mk(q, out > 0 ? [0, 4, 1, 1, 4, 5, 1, 5, 2, 2, 5, 6, 3, 7, 0, 0, 7, 4, 2, 6, 3, 3, 6, 7] : [0, 1, 4, 1, 5, 4, 1, 2, 5, 2, 6, 5, 3, 0, 7, 0, 4, 7, 2, 3, 6, 3, 7, 6]).toNonIndexed(); gg.computeVertexNormals(); gg.setIndex([...Array(gg.attributes.position.count).keys()]); return gg; };
  const e = R0 - 0.045, d = Math.max(0.02, w * 0.1);
  if (hub === 0) for (let i = 0; i < 5; i++) for (const s of [-1, 1]) a(rot(sp(0.12, e, 0.035, 0.028, d, 0.66, 0.9, s * 0.05, s * 0.06), i, 5), c1, met);
  if (hub === 1) for (let i = 0; i < 5; i++) a(rot(sp(0.1, e, 0.11, 0.045, d, 0.72, 0.9), i, 5), c1, met);
  if (hub === 2) for (let i = 0; i < 12; i++) a(rot(sp(0.1, e, 0.022, 0.016, d * 0.8, 0.7, 0.9, 0, i % 2 ? 0.07 : -0.07), i >> 1, 6), c1, met);
  if (hub === 3) for (let i = 0; i < 5; i++) a(rot(ball(r * 0.16, X(0.8), r * 0.37, 0, 0.22, 1.35, 0.95, 8), i, 5), c1, met);
  if (hub === 4) for (let i = 0; i < 9; i++) a(rot(sp(0.1, e, 0.05, 0.05, d * 0.7, 0.78, 0.86, 0, 0.13), i, 9), c1, met);
  if (hub === 5) { disc(0.1, e, 0.5, 0.9, c1, met); for (let i = 0; i < 6; i++) a(rot(ball(r * 0.075, X(0.74), r * 0.4, 0, 0.3, 1, 1, 7), i, 6), INK, 0.3); }
  if (hub === 7) { disc(0.1, 0.5, 0.45, 0.5, c1, 0.9); disc(0.5, e, 0.5, 0.9, c1, 0.9); disc(e - 0.07, e + 0.06, 1.0, 1.0, c2, 0.5); for (let i = 0; i < 10; i++) a(rot(rod(r * 0.026, r * 0.026, 0.02, X(1.02), r * (e - 0.005), 0, 'x', 5), i, 10), STEEL, 1); }
  a(rod(r * 0.13, r * 0.15, W * 0.3, X(0.82), 0, 0, 'x', 10), c2, L.glow ? 0.5 : 0.6); a(ball(r * 0.085, X(0.97), 0, 0, 0.4, 1, 1, 8), L.glow || STEEL, L.glow ? 2 : 1);
  return o;
}

// ---------------------------------------------------------------- 엔진 (바닥 가운데가 원점, 폭 0.44 · 높이 0.34 · 길이 0.38 안쪽)
// kind 0 직렬 · 1 V형 · 2 공냉 별모양 · 3 터빈 · 4 둥근 노심 · 5 결정 전지 / c1 금속·강조색, c2 덮개색
const valve = (w, h, d, x, y, z) => cbox(w, h, d, x, y, z, 0.01);
export function engineList(L) {
  const { kind, n, c1, c2, glow } = L, o = [], a = (g, c, k) => o.push([g, c, k]);
  const belt = (y, z, x = 0) => { a(rod(0.055, 0.055, 0.026, x, y - 0.05, z, 'z', 12), STEEL, 1); a(rod(0.032, 0.032, 0.026, x + 0.095, y + 0.045, z, 'z', 9), STEEL, 1); a(rod(0.036, 0.036, 0.026, x - 0.09, y + 0.05, z, 'z', 9), IRON, 0.9); a(pipe([[x - 0.06, y - 0.06, z], [x, y - 0.11, z], [x + 0.06, y - 0.06, z], [x + 0.125, y + 0.05, z], [x + 0.08, y + 0.08, z], [x, y + 0.03, z], [x - 0.07, y + 0.09, z], [x - 0.125, y + 0.05, z]], 0.009, 24, 4, true), INK, 0.1); };
  a(cbox(0.24, 0.05, 0.36, 0, 0.025, 0), GUN, 0.9);                                                      // 기름받이
  if (kind === 0) {
    const l = 0.16 + n * 0.07; a(cbox(0.19, 0.14, l, 0, 0.11, 0), IRON, 0.9); a(cbox(0.15, 0.07, l * 0.98, 0, 0.21, 0), c1, 0.9); a(valve(0.13, 0.05, l * 0.92, 0, 0.27, 0), c2, 0.6);
    for (let i = 0; i < n; i++) { const z = (i - (n - 1) / 2) * 0.085; a(rod(0.017, 0.017, 0.03, 0, 0.3, z, 'y', 7), c1, 1); a(horn([[0.07, 0.21, z], [0.13, 0.25, z], [0.16, 0.3, z]], 0.022, 0.034, 5, 7), STEEL, 1); a(pipe([[0, 0.315, z], [-0.05, 0.33, z], [-0.09, 0.25, z * 0.7], [-0.11, 0.16, 0]], 0.008, 7, 4), '#c8342c', 0.3); }
    for (const y of [0.07, 0.1, 0.13, 0.16]) a(box(0.205, 0.008, l * 0.9, 0, y, 0), GUN, 0.9); belt(0.15, l / 2 + 0.014);
  }
  if (kind === 1) {
    const m = n / 2, l = 0.1 + m * 0.07; a(cbox(0.17, 0.14, l, 0, 0.1, 0), IRON, 0.9);
    for (const s of [-1, 1]) {
      const T = g => g.rotateZ(-s * 0.72).translate(s * 0.05, 0.14, 0); a(T(cbox(0.11, 0.11, l * 0.96, 0, 0.06, 0)), IRON, 0.9); a(T(cbox(0.12, 0.05, l, 0, 0.135, 0)), c1, 0.9); a(T(valve(0.1, 0.045, l * 0.94, 0, 0.178, 0)), c2, 0.6);
      for (const q of [0.03, 0.06, 0.09]) a(T(box(0.125, 0.008, l * 0.9, 0, q, 0)), GUN, 0.9);
      for (let i = 0; i < m; i++) { const z = (i - (m - 1) / 2) * 0.075; a(pipe([[s * 0.17, 0.2, z], [s * 0.215, 0.16, z], [s * 0.2, 0.09, z * 0.6 + 0.03]], 0.018, 6, 6), '#b08d6a', 1); a(T(rod(0.01, 0.01, 0.025, 0, 0.205, z, 'y', 5)), INK, 0.3); }
    }
    a(cbox(0.13, 0.06, l * 0.9, 0, 0.27, 0), STEEL, 0.9); for (let i = 0; i < m; i++) a(lathe([[0.026, 0], [0.02, 0.03], [0.034, 0.07], [0.028, 0.072], [0.01, 0.03]], 9).translate(0, 0.3, (i - (m - 1) / 2) * 0.075), c1, 1); belt(0.17, l / 2 + 0.014);
  }
  if (kind === 2) {
    a(rod(0.085, 0.1, 0.16, 0, 0.19, 0, 'z', 12), IRON, 0.9); const q = n * 2 - 1;
    for (let i = 0; i < q; i++) { const t = i / q * PI * 2, T = g => g.rotateZ(t).translate(0, 0.19, 0); a(T(rod(0.04, 0.044, 0.1, 0, 0.12, 0, 'y', 8)), IRON, 0.9); for (const y of [0.09, 0.115, 0.14]) a(T(rod(0.056, 0.056, 0.009, 0, y, 0, 'y', 9)), STEEL, 0.9); a(T(rod(0.03, 0.046, 0.03, 0, 0.178, 0, 'y', 8)), c2, 0.6); }
    a(ring(0.1, 0.014, 16, 5).translate(0, 0.19, -0.085), '#b08d6a', 1); a(ball(0.07, 0, 0.19, 0.08, 1, 1, 0.6, 12), c1, 1); a(rod(0.02, 0.03, 0.05, 0, 0.19, 0.125, 'z', 8), c2, 0.6);
  }
  if (kind === 3) for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * 0.16, r = n === 1 ? 0.13 : n === 2 ? 0.088 : 0.078, y = 0.06 + r + (n === 3 && i === 1 ? 0.06 : 0);
    a(lathe([[r * 0.72, -0.19], [r, -0.16], [r * 1.02, -0.06], [r * 0.86, 0.02], [r * 0.9, 0.08], [r * 0.7, 0.19], [r * 0.62, 0.19], [r * 0.6, 0.1]], 16).rotateX(PI / 2).translate(x, y, 0), c2, 0.6);
    for (const z of [-0.155, -0.05, 0.075]) a(ring(r * (z > 0 ? 0.9 : 1.02), 0.009, 16, 5).translate(x, y, z), c1, 1); a(rod(r * 0.7, r * 0.7, 0.01, x, y, -0.17, 'z', 14), INK, 0.3);
    for (let k = 0; k < 9; k++) a(box(0.012, r * 0.56, 0.02, 0, r * 0.42, 0).rotateY(0.5).rotateZ(k * PI * 2 / 9).translate(x, y, -0.18), STEEL, 1); a(ball(r * 0.2, x, y, -0.185, 1, 1, 1.4, 8), c1, 1); a(rod(r * 0.6, r * 0.6, 0.012, x, y, 0.15, 'z', 14), glow || '#ff8a3a', 2);
    a(pipe([[x - r * 0.8, y - r * 0.5, -0.1], [x - r * 1.1, y, 0], [x - r * 0.7, y + r * 0.6, 0.08]], 0.011, 8, 5), '#b08d6a', 1);
  }
  if (kind === 4) for (let i = 0; i < n; i++) {
    const x = n === 1 ? 0 : n === 2 ? (i ? 0.11 : -0.11) : Math.sin(i * PI * 2 / 3) * 0.12, z = n === 3 ? -Math.cos(i * PI * 2 / 3) * 0.1 : 0, y = 0.19, r = n === 1 ? 0.14 : 0.098;
    a(rod(r * 0.9, r * 1.1, 0.06, x, 0.075, z, 'y', 12), GUN, 0.9); a(ball(r, x, y, z, 1, 1, 1, 12), c2, 0.6); a(ball(r * 0.6, x, y + r * 0.56, z, 1, 0.8, 1, 10), glow || c1, 2); a(ring(r * 1.04, 0.013, 14, 4).rotateX(PI / 2).translate(x, y, z), c1, 1); a(ring(r * 0.68, 0.011, 10, 4).rotateX(PI / 2).translate(x, y + r * 0.74, z), STEEL, 1);
    for (let k = 0; k < 4; k++) a(ring(r * 1.03, 0.009, 5, 3, PI * 0.5).rotateY(k * PI / 2 + 0.4).translate(x, y, z), STEEL, 1);
  }
  if (kind === 5) {
    a(cbox(0.3, 0.08, 0.3, 0, 0.09, 0), c2, 0.6); a(cbox(0.24, 0.03, 0.24, 0, 0.14, 0), STEEL, 0.9);
    for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 0.095, h = i === (n >> 1) ? 0.2 : 0.15; a(lathe([[0, 0], [0.04, 0.02], [0.044, h * 0.7], [0, h]], 6).translate(x, 0.145, 0), glow || c1, glow ? 2 : 0.5); a(ring(0.05, 0.01, 6, 4).rotateX(PI / 2).translate(x, 0.17, 0), STEEL, 1); a(pipe([[x, 0.11, 0.13], [x, 0.17, 0.17], [x * 1.3, 0.1, 0.19]], 0.011, 7, 5), '#ff7a1f', 0.3); }
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) a(box(0.02, 0.07, 0.03, s * 0.16, 0.09, (k - 1.5) * 0.065), STEEL, 1);
  }
  return o;
}
// ---------------------------------------------------------------- 핸들 (가운데가 원점, 운전자 쪽 +Z). 손잡는 반지름 0.155
// shape 0 둥근 · 1 D컷 · 2 나비 · 3 조이스틱 · 4 육각 · 5 이중나선
export function wheelList(L) {
  const { shape, c1, c2, glow } = L, o = [], a = (g, c, k) => o.push([g, c, k]), T = 0.02;
  const spokes = qs => qs.forEach(q => a(slab([[-0.018, 0.03], [0.018, 0.03], [0.013, 0.15], [-0.013, 0.15]], 0.016, 0.004).rotateZ(q), c2, 0.9));
  if (shape === 0) { a(ring(0.155, T, 22, 6), c1, 0.1); for (const q of [0.25, PI - 0.25]) a(ring(0.155, T * 1.12, 4, 6, 0.5).rotateZ(q - 0.25), c2, 0.3); spokes([PI / 2, -PI / 2, PI]); }
  if (shape === 1) { a(ring(0.155, T, 20, 7, PI * 1.36).rotateZ(-PI * 0.18), c1, 0.1); a(pipe([[0.13, -0.083, 0], [0, -0.095, 0], [-0.13, -0.083, 0]], T, 6, 7), c1, 0.1); spokes([PI / 2, -PI / 2]); a(slab([[-0.05, -0.09], [0.05, -0.09], [0.03, 0], [-0.03, 0]], 0.016, 0.004), c2, 0.9); a(box(0.012, 0.045, 0.045, 0, 0.155, 0), '#e8392f', 0.3); }
  if (shape === 2) { for (const s of [-1, 1]) { a(pipe([[s * 0.1, 0.13, 0], [s * 0.165, 0.09, 0], [s * 0.165, -0.06, 0], [s * 0.1, -0.1, 0]], T * 1.1, 10, 7), c1, 0.1); a(slab([[0, -0.04], [s * 0.15, -0.085], [s * 0.15, -0.05], [s * 0.06, 0], [s * 0.15, 0.06], [s * 0.14, 0.1], [0, 0.04]], 0.016, 0.004), c2, 0.5); } }
  if (shape === 3) { a(cbox(0.3, 0.06, 0.05, 0, -0.03, 0, 0.012), c2, 0.5); for (const s of [-1, 1]) { a(rod(0.02, 0.026, 0.15, s * 0.145, 0.03, 0, 'y', 9), INK, 0.1); a(ball(0.034, s * 0.145, 0.115, 0, 1, 1, 1, 10), glow || c1, glow ? 2 : 0.5); } }
  if (shape === 4) { a(ring(0.16, T, 6, 7), c1, 0.1); for (let i = 0; i < 6; i++) a(ball(0.027, Math.cos(i * PI / 3) * 0.158, Math.sin(i * PI / 3) * 0.158, 0, 1, 1, 1, 8), c2, 0.5); spokes([PI / 2, -PI / 2, 0, PI]); }
  if (shape === 5) { for (const p of [0, PI]) a(pipe([...Array(24)].map((_, i) => { const q = i / 24 * PI * 2, h = q * 6 + p, r = 0.155 + Math.cos(h) * 0.016; return [Math.cos(q) * r, Math.sin(q) * r, Math.sin(h) * 0.016]; }), 0.012, 60, 5, true), p ? c2 : c1, 0.5); spokes([PI / 2, -PI / 2]); }
  a(rod(0.045, 0.05, 0.03, 0, 0, 0.006, 'z', 12), INK, 0.3); a(rod(0.03, 0.03, 0.01, 0, 0, 0.024, 'z', 10), glow || c1, glow ? 2 : 0.5);
  if (shape < 3) for (const s of [-1, 1]) a(rod(0.009, 0.009, 0.012, s * 0.07, 0.012, 0.012, 'z', 6), s > 0 ? '#3fd07a' : '#e8392f', 0.5);
  return o;
}
// 목록 → 색·종류를 꼭짓점에 담은 한 덩어리 (색 앞글자 P S A = 칠하는 색 → 흰색으로 두고 재질 색을 곱함)
const col = new THREE.Color();
// userData.keep 인 것(차체 판·무늬)은 앞쪽에 모아 두고, 뒤쪽의 작은 부품만 나중에 삼각형을 줄임
export function packGeo(list) {
  list = [2, 1, 0].flatMap(q => list.filter(x => (x[0].userData.keep | 0) === q)); let split = 0, lock = 0;      // 2 = 번호판 숫자 (어느 품질에서도 그대로)
  let n = 0, m = 0; for (const [g] of list) { n += g.attributes.position.count; m += g.index ? g.index.count : g.attributes.position.count; }
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), K = new Float32Array(n), I = n < 65536 ? new Uint16Array(m) : new Uint32Array(m); let v = 0, t = 0;
  for (const [g, c, k = 0.5] of list) {
    if (g.userData.keep) split = t + g.index.count; if (g.userData.keep === 2) lock = split;
    const q = g.attributes.position.count, s = /^[PSA]/.test(c) ? +(c.slice(1) || 1) : 0; if (s) col.setRGB(s, s, s); else col.set(c); P.set(g.attributes.position.array, v * 3); N.set(g.attributes.normal.array, v * 3);
    const sh = g.userData.sh; for (let i = 0; i < q; i++) { const d = sh ? sh[i] : 1, j = (v + i) * 3; C[j] = col.r * d; C[j + 1] = col.g * d; C[j + 2] = col.b * d; K[v + i] = k; }
    if (g.index) { const A = g.index.array; for (let i = 0; i < A.length; i++) I[t++] = A[i] + v; } else for (let i = 0; i < q; i++) I[t++] = i + v; v += q;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('kind', new THREE.BufferAttribute(K, 1)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.userData.split = split; g.userData.lock = lock; return g;
}
// 틈새 그늘 + 모서리 밝힘: 칸으로 나눈 공간에 부품을 채우고, 꼭짓점마다 바깥 방향 몇 곳이 막혔는지 봄
export function shadeGeos(geos, block = []) {
  const S = 0.055, X = 46, Y = 34, Z = 60, B = new Uint8Array(X * Y * Z), ix = (x, y, z) => { const a = Math.floor(x / S + X / 2), b = Math.floor(y / S + 1), c = Math.floor(z / S + Z / 2); return a < 0 || b < 0 || c < 0 || a >= X || b >= Y || c >= Z ? -1 : a + X * (b + Y * c); };
  const put = (x, y, z) => { const i = ix(x, y, z); if (i >= 0) B[i] = 1; };
  for (const g of [...geos, ...block]) { const p = g.attributes.position.array, I = g.index.array; for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, d = Math.max(Math.abs(p[a] - p[b]) + Math.abs(p[a + 1] - p[b + 1]) + Math.abs(p[a + 2] - p[b + 2]), Math.abs(p[a] - p[c]) + Math.abs(p[a + 1] - p[c + 1]) + Math.abs(p[a + 2] - p[c + 2])), n = Math.min(6, Math.ceil(d / S)); for (let u = 0; u <= n; u++) for (let w = 0; w <= n - u; w++) { const s = u / n, t = w / n, r = 1 - s - t; put(p[a] * r + p[b] * s + p[c] * t, p[a + 1] * r + p[b + 1] * s + p[c + 1] * t, p[a + 2] * r + p[b + 2] * s + p[c + 2] * t); } } }
  const D = []; for (let i = 0; i < 14; i++) { const y = 1 - (i + 0.5) / 7, r = Math.sqrt(1 - y * y), a = i * 2.39996; D.push([Math.cos(a) * r, y, Math.sin(a) * r]); }
  for (const g of geos) {
    const p = g.attributes.position.array, n = g.attributes.normal.array, c = g.attributes.color.array, k = g.attributes.kind.array, I = g.index.array, E = new Float32Array(k.length);
    for (let i = 0; i < I.length; i += 3) for (let e = 0; e < 3; e++) { const a = I[i + e], b = I[i + (e + 1) % 3], A = a * 3, Q = b * 3, x = p[Q] - p[A], y = p[Q + 1] - p[A + 1], z = p[Q + 2] - p[A + 2], l = x * x + y * y + z * z; if (l < 1e-7) continue; const cv = ((n[Q] - n[A]) * x + (n[Q + 1] - n[A + 1]) * y + (n[Q + 2] - n[A + 2]) * z) / l; if (cv > E[a]) E[a] = cv; if (cv > E[b]) E[b] = cv; }
    for (let i = 0; i < k.length; i++) {
      if (k[i] > 1.5) continue; const j = i * 3, nx = n[j], ny = n[j + 1], nz = n[j + 2], x = p[j] + nx * S * 1.25, y = p[j + 1] + ny * S * 1.25, z = p[j + 2] + nz * S * 1.25; let hit = 0, all = 0;
      for (const d of D) { const q = d[0] * nx + d[1] * ny + d[2] * nz; if (q < 0.15) continue; all += q; for (let t = 1; t <= 4; t++) { const s = S * t * 1.15, yy = y + d[1] * s, o = yy < 0 ? -2 : ix(x + d[0] * s, yy, z + d[2] * s); if (o === -2 || o >= 0 && B[o]) { hit += q * (1.15 - t * 0.2); break; } } }
      let f = 1 - 0.72 * Math.min(1, hit / all); f *= 0.72 + 0.28 * Math.min(1, p[j + 1] / 0.3 + Math.max(0, ny));
      const ed = k[i] >= 0.5 && E[i] < 60 ? Math.min(0.1, Math.max(0, E[i] - 9) * 0.003) * (ny > -0.2 ? 1 : 0) : 0; c[j] = c[j] * f + ed; c[j + 1] = c[j + 1] * f + ed; c[j + 2] = c[j + 2] * f + ed * 1.05;
    }
  }
}
