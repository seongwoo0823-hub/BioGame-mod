// 캐릭터 8명: 입체 모양(코드로 만듦, 내려받는 파일 없음) · 관절 · 표정 · 몸짓
// 모델 좌표: 앞 -Z, 오른쪽 +X, 원점 = 방석 윗면 가운데(앉은 자세가 기본 모양). 한 캐릭터 = 메시 하나, 뼈는 꼭짓점 셰이더가 움직임
import * as THREE from 'three';
import { toonMat } from './toon.js';
import { lighter } from './lod.js';

const PI = Math.PI, { sin, cos, abs, min, max, sqrt, hypot, atan2, exp, pow, floor, round } = Math;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mixn = (a, b, t) => a + (b - a) * t, ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- 뼈대
// 골반 허리 가슴 목 머리 · 위팔 아래팔 손 손가락(첫 마디, 끝 마디) · 허벅지 종아리 발 (오른쪽, 왼쪽) · 흔들리는 것 3개
const PEL = 0, SPI = 1, CHE = 2, NEK = 3, HEA = 4, UA = 5, FA = 7, HA = 9, FI = 11, TH = 13, SH = 15, FO = 17, SW = 19, FJ = 22;
export const CHAR_BONES = 24, MAX_BONES = 30;      // 30 = 캐릭터 24 + 차체 1 + 바퀴 4 + 핸들 1
function bindOf(b) {
  const J = new Array(24); J[PEL] = [0, 0.1, 0.02]; J[SPI] = [0, 0.2, 0.022]; J[CHE] = [0, 0.31, 0.02]; J[NEK] = [0, 0.42, 0.005]; J[HEA] = [0, 0.455, 0];
  for (const i of [0, 1]) {
    const s = i ? -1 : 1, x = 0.135 * b;
    J[UA + i] = [s * x, 0.372, 0.012]; J[FA + i] = [s * (x + 0.075), 0.245, -0.11]; J[HA + i] = [s * 0.172, 0.275, -0.275]; J[FI + i] = [s * 0.207, 0.288, -0.353]; J[FJ + i] = [s * 0.176, 0.288, -0.391];
    J[TH + i] = [s * 0.078 * b, 0.072, -0.03]; J[SH + i] = [s * 0.112 * b, 0.15, -0.235]; J[FO + i] = [s * 0.1 * b, -0.02, -0.385];
  }
  for (let i = 0; i < 3; i++) J[SW + i] = [0, 0.7, 0.1];
  return J;
}
const GRIP = s => [s * 0.17, 0.288, -0.34];      // 손이 감싸는 막대의 가운데(기본 자세)
export const DROP = 0.022;                        // 머리 모양을 목 쪽으로 내리는 만큼
const H = [0, 0.682, 0];                          // 머리 가운데

// ---------------------------------------------------------------- 모양 만드는 도구
const _c = new THREE.Color(), colCache = new Map();
const rgb = h => { let c = colCache.get(h); if (!c) { _c.set(h); colCache.set(h, c = [_c.r, _c.g, _c.b]); } return c; };
const blend = (a, b, t) => { const x = rgb(a), y = rgb(b); return [mixn(x[0], y[0], t), mixn(x[1], y[1], t), mixn(x[2], y[2], t)]; };
// 높이에 따라 물드는 색: [높이, 색] 목록(아래에서 위로)
const ramp = L => (x, y) => { let i = 0; while (i < L.length - 2 && L[i + 1][0] < y) i++; return blend(L[i][1], L[i + 1][1], clamp((y - L[i][0]) / (L[i + 1][0] - L[i][0]), 0, 1)); };
class Mold {
  constructor() { this.P = []; this.N = []; this.C = []; this.K = []; this.B = []; this.F = []; this.I = []; this.skin = []; }
  // 격자 면: f(u, v) → [x, y, z]. col 은 색 또는 (u, v, x, y, z) → 색 | [색, 종류]. 색이 갈리는 곳은 꼭짓점을 나눠 또렷하게
  grid(nu, nv, f, o = {}) {
    const w = nu + 1, n = w * (nv + 1), p = new Array(n), id = new Int32Array(n), weld = new Map(), tris = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const k = j * w + i, q = p[k] = f(i / nu, j / nv, i, j), key = round(q[0] * 2e4) + ',' + round(q[1] * 2e4) + ',' + round(q[2] * 2e4); if (!weld.has(key)) weld.set(key, weld.size); id[k] = weld.get(key); }
    const nr = new Float64Array(weld.size * 3), cen = [0, 0, 0]; for (const q of p) for (let c = 0; c < 3; c++) cen[c] += q[c] / n;
    let vol = 0;
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = j * w + i, b = a + 1, c = a + w, d = c + 1;
      for (const t of [[a, c, b], [b, c, d]]) {
        if (id[t[0]] === id[t[1]] || id[t[1]] === id[t[2]] || id[t[0]] === id[t[2]]) continue;
        const A = p[t[0]], B = p[t[1]], C = p[t[2]], x1 = B[0] - A[0], y1 = B[1] - A[1], z1 = B[2] - A[2], x2 = C[0] - A[0], y2 = C[1] - A[1], z2 = C[2] - A[2];
        const x = y1 * z2 - z1 * y2, y = z1 * x2 - x1 * z2, z = x1 * y2 - y1 * x2;
        for (const k of t) { const q = id[k] * 3; nr[q] += x; nr[q + 1] += y; nr[q + 2] += z; }
        vol += x * (A[0] - cen[0]) + y * (A[1] - cen[1]) + z * (A[2] - cen[2]); tris.push([t, (i + 0.5) / nu, (j + 0.5) / nv, a]);
      }
    }
    const fl = (vol < 0) !== !!o.flip, sg = fl ? -1 : 1, made = new Map(), dyn = typeof o.col === 'function';
    for (const [t, u, v, q0] of tris) {
      let col = o.col, kind = o.kind ?? 0;
      if (dyn) { const A = p[q0], B = p[q0 + 1], C = p[q0 + w], D = p[q0 + w + 1]; col = o.col(u, v, (A[0] + B[0] + C[0] + D[0]) / 4, (A[1] + B[1] + C[1] + D[1]) / 4, (A[2] + B[2] + C[2] + D[2]) / 4); if (Array.isArray(col)) { kind = col[1]; col = col[0]; } }
      const ix = t.map(k => {
        const key = k + '|' + col; let v = made.get(key);
        if (v === undefined) { const q = id[k] * 3, l = hypot(nr[q], nr[q + 1], nr[q + 2]) || 1; v = this.vert(p[k], [sg * nr[q] / l, sg * nr[q + 1] / l, sg * nr[q + 2] / l], col, kind, o, (k % w) / nu, floor(k / w) / nv); made.set(key, v); }
        return v;
      });
      fl ? this.I.push(ix[0], ix[2], ix[1]) : this.I.push(ix[0], ix[1], ix[2]);
    }
    return this;
  }
  vert(p, n, col, kind, o, u = 0, v = 0) {
    const sh = o.shade ? o.shade(p[0], p[1], p[2], u, v) : 1, c = o.vcol ? o.vcol(p[0], p[1], p[2], u, v) : rgb(col); let b = o.bone ?? HEA; if (typeof b === 'function') b = b(p[0], p[1], p[2], u, v);
    this.P.push(p[0], p[1], p[2]); this.N.push(n[0], n[1], n[2]); this.C.push(c[0] * sh, c[1] * sh, c[2] * sh); this.K.push(kind);
    typeof b === 'number' ? this.B.push(b, b, 0, o.face ? 1 : 0) : this.B.push(b[0], b[1], round(clamp(b[2], 0, 1) * 255), o.face ? 1 : 0);
    if (o.face) { const x = p[0] - H[0], y = p[1] - H[1], z = p[2] - H[2]; this.F.push(round(atan2(x, -z) / 3.2 * 32767), round(atan2(y, hypot(x, z)) / 3.2 * 32767)); } else this.F.push(0, 0);
    this.skin.push(o.skin ? 1 : 0); return this.P.length / 3 - 1;
  }
  // 굵기가 변하는 관. r = 숫자 | 점마다의 굵기, fl = 납작한 정도(옆 방향 비율), up = 납작한 면이 볼 쪽
  tube(pts, r, o = {}) {
    const cu = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), !!o.closed, 'centripetal'), n = max(1, round((o.n ?? pts.length * 3) * 0.72)), rows = [], m = pts.length - 1;
    const R = t => { if (typeof r === 'number') return r; const q = t * m, i = min(m - 1, floor(q)), k = q - i, h = k * k * (3 - 2 * k); return r[i] + (r[i + 1] - r[i]) * h; };
    const cap = min(o.cap ?? 2, typeof r === 'number' && r < 0.013 ? 1 : 2); if (!o.closed) for (let k = 0; k < cap; k++) { const a = k / cap * PI / 2; rows.push([0, sin(a), -cos(a) * (o.cl ?? 1)]); }
    for (let i = 0; i <= n; i++) rows.push([i / n, 1, 0]);
    if (!o.closed) for (let k = cap - 1; k >= 0; k--) { const a = k / cap * PI / 2; rows.push([1, sin(a), cos(a) * (o.cl ?? 1)]); }
    let N = new THREE.Vector3(...(o.up || [0.01, 1, 0.02])); const F = rows.map(([t, sc, off]) => {
      const c = cu.getPoint(t), T = cu.getTangent(t); N = N.clone().addScaledVector(T, -N.dot(T)).normalize(); const B = new THREE.Vector3().crossVectors(T, N), rr = R(t);
      c.addScaledVector(T, off * rr * min(1, o.fl ?? 1)); return { c, N, B, r: max(rr * sc, 0.0004), t };
    });
    const seg = max(4, round((o.seg ?? 10) * 0.8)), fl = o.fl ?? 1, col = o.col, bone = o.bone;
    return this.grid(seg, rows.length - 1, (u, v, i, j) => { const f = F[j], a = u * 2 * PI, x = cos(a) * f.r * fl, y = sin(a) * f.r; return [f.c.x + f.N.x * x + f.B.x * y, f.c.y + f.N.y * x + f.B.y * y, f.c.z + f.N.z * x + f.B.z * y]; },
      { ...o, col: typeof col === 'function' ? (u, v, x, y, z) => { const q = v * (rows.length - 1), i = min(rows.length - 2, floor(q)); return col(u, mixn(rows[i][0], rows[i + 1][0], q - i), x, y, z); } : col, bone: typeof bone === 'function' ? (x, y, z, u, v) => bone(x, y, z, rows[round(v * (rows.length - 1))][0]) : bone });
  }
  // 타원체 (e < 1 이면 각진 덩어리)
  ell(c, r, o = {}) {
    const e = o.e ?? 1, E = new THREE.Euler(...(o.rot || [0, 0, 0])), q = new THREE.Vector3(), pw = v => Math.sign(v) * pow(abs(v), e);
    return this.grid(max(6, round((o.nu ?? 14) * 0.8)), max(4, round((o.nv ?? 9) * 0.8)), (u, v) => { const a = u * 2 * PI, b = v * PI; q.set(pw(cos(a)) * pw(sin(b)) * r[0], pw(cos(b)) * r[1], pw(sin(a)) * pw(sin(b)) * r[2]).applyEuler(E); return [c[0] + q.x, c[1] + q.y, c[2] + q.z]; }, o);
  }
  // three 모양을 그대로 넣음
  add(g, o) {
    const P = g.attributes.position, N = g.attributes.normal, n = P.count, at = this.P.length / 3;
    for (let i = 0; i < n; i++) this.vert([P.getX(i), P.getY(i), P.getZ(i)], [N.getX(i), N.getY(i), N.getZ(i)], o.col, o.kind ?? 0, o);
    if (g.index) for (let i = 0; i < g.index.count; i++) this.I.push(at + g.index.getX(i)); else for (let i = 0; i < n; i++) this.I.push(at + i);
    return this;
  }
  // 머리를 감싸는 껍데기: 얼굴 쪽 구멍 가장자리에서 뒤통수까지 고리 모양으로 이어짐
  shell(o) {
    const c = o.c || [0, 0.69, 0.008], r = o.r || HR, th = o.th ?? 0.02, nt = o.nt ?? 34, np = o.np ?? 13, op = opening(o.open);
    const lip = [[0.07, -th], [0.012, -th * 0.9], [-0.012, -th * 0.4], [0, 0]];
    this.grid(nt, np + lip.length - 1, (u, v, i, j) => {
      const t = u * 2 * PI + 1e-4, p0 = op(t); let ph, of = 0;
      if (j < lip.length) { ph = p0 + lip[j][0]; of = lip[j][1]; } else ph = p0 + (PI - p0) * (j - lip.length + 1) / np;
      const d = [sin(ph) * cos(t), sin(ph) * sin(t), -cos(ph)]; if (o.bump) of += o.bump(d, t, ph) * ss(0, 0.16, ph - p0);
      return onEll(c, r, d, of);
    }, { ...o, col: o.col });
    if (o.rim) { const pts = []; for (let i = 0; i < 36; i++) { const t = i / 36 * 2 * PI, p = op(t); pts.push(onEll(c, r, [sin(p) * cos(t), sin(p) * sin(t), -cos(p)], 0.001)); } this.tube(pts, o.rim[1] ?? 0.012, { closed: true, n: 62, seg: 8, col: o.rim[0], kind: o.rim[2] ?? 0.1 }); }
    return this;
  }
}
const HR = [0.25, 0.25, 0.24, 0.258];            // 헬멧 반지름: 옆, 위, 아래, 앞뒤
const onEll = (c, r, d, of) => [c[0] + d[0] * (r[0] + of), c[1] + d[1] * ((d[1] > 0 ? r[1] : r[2]) + of), c[2] + d[2] * (r[3] + of)];
// 얼굴 구멍: 옆 a, 위 u, 아래 d (라디안), n 이 클수록 네모
const opening = ({ a = 0.98, u = 0.5, d = 0.86, n = 2.7 } = {}) => t => { const c = abs(cos(t)) / a, s = abs(sin(t)) / (sin(t) > 0 ? u : d); return pow(pow(c, n) + pow(s, n), -1 / n); };
// 방향: 옆각 az(0 = 앞, + = 오른쪽), 높이각 el
const dir = (az, el) => [sin(az) * cos(el), sin(el), -cos(az) * cos(el)];
const unit = a => { const l = hypot(...a); return a.map(v => v / l); };
function plateGeo(pts, d, smooth) {
  const s = new THREE.Shape(), P = smooth ? new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], 0)), true).getPoints(pts.length * 4) : pts.map(p => ({ x: p[0], y: p[1] }));
  P.forEach((p, i) => i ? s.lineTo(p.x, p.y) : s.moveTo(p.x, p.y)); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: d * 0.5, bevelThickness: d * 0.5, bevelSegments: 1, curveSegments: 4 });
}
// 판을 방향 d 로 세워 머리 껍데기 위에 붙임 (판의 앞면 +Z 가 바깥)
function stick(g, p, d, roll = 0) { const m = new THREE.Matrix4(), z = new THREE.Vector3(...d).normalize(), x = new THREE.Vector3(0, 1, 0).cross(z); if (x.lengthSq() < 1e-4) x.set(1, 0, 0); x.normalize(); m.makeBasis(x, new THREE.Vector3().crossVectors(z, x), z); return g.rotateZ(roll).applyMatrix4(m.setPosition(p[0], p[1], p[2])); }

// ---------------------------------------------------------------- 몸 (옷 색과 무늬만 다르고 뼈대는 같음)
const TORSO = [[-0.005, 0.1, 0.095, 0.012], [0.03, 0.142, 0.122, 0.006], [0.085, 0.152, 0.126, 0.004], [0.14, 0.148, 0.118, 0.006], [0.2, 0.138, 0.108, 0.01], [0.27, 0.142, 0.108, 0.01], [0.33, 0.144, 0.104, 0.01], [0.375, 0.122, 0.09, 0.01], [0.405, 0.086, 0.074, 0.006], [0.428, 0.064, 0.062, 0.004]];
function torsoAt(y, a, b, off = 0) {
  let i = 0; while (i < TORSO.length - 2 && TORSO[i + 1][0] < y) i++; const A = TORSO[i], B = TORSO[i + 1], t = clamp((y - A[0]) / (B[0] - A[0]), 0, 1), g = mixn(b, 1, ss(0.33, 0.42, y)), rx = mixn(A[1], B[1], t) * g + off, rz = mixn(A[2], B[2], t) * mixn(g, 1, 0.35) + off, c = mixn(A[3], B[3], t);
  const s = sin(a), k = cos(a); return [Math.sign(s) * pow(abs(s), 0.88) * rx, y, c - Math.sign(k) * pow(abs(k), 0.88) * rz];
}
const torsoBone = (x, y) => y < 0.06 ? PEL : y < 0.19 ? [PEL, SPI, ss(0.06, 0.19, y)] : y < 0.31 ? [SPI, CHE, ss(0.19, 0.31, y)] : CHE;
function body(m, D, J) {
  const b = D.b || 1, S = D.suit, soft = 0;
  // 몸통: 가운데 지퍼, 옆판, 허리띠, 어깨 배색
  const ring = TORSO.map(r => r[0]), ys = []; for (let i = 0; i < ring.length - 1; i++) { ys.push(ring[i], (ring[i] + ring[i + 1]) / 2); } ys.push(ring[ring.length - 1]);
  m.grid(28, ys.length, (u, v, i, j) => j === 0 ? [0, -0.008, 0.01] : torsoAt(ys[j - 1], (i / 28) * 2 * PI - PI, b), { bone: torsoBone, kind: soft, col: (u, v, x, y, z) => { const a = u * 2 * PI - PI; return S.pat(a, y, x, z); } });
  // 허리띠 · 지퍼 · 이음선
  const loop = (y, off, n = 24) => [...Array(n)].map((_, i) => torsoAt(y, i / n * 2 * PI, b, off));
  m.tube(loop(0.105, 0.001), 0.013, { closed: true, n: 26, seg: 6, fl: 1, col: S.belt, kind: 0.3, bone: torsoBone });
  m.ell([0, 0.105, torsoAt(0.105, 0, b, 0.006)[2]], [0.024, 0.018, 0.012], { nu: 8, nv: 6, e: 0.5, col: '#d5dbe4', kind: 0.9, bone: [PEL, SPI, 0.3] });
  m.tube([0.12, 0.19, 0.26, 0.33, 0.385].map(y => torsoAt(y, 0, b, 0.001)), 0.0042, { n: 9, seg: 5, col: S.zip || '#d5dbe4', kind: 0.9, bone: torsoBone });
  if (S.zig) for (const s of [-1, 1]) m.tube([0.14, 0.175, 0.21, 0.245, 0.28, 0.315].map((y, i) => torsoAt(y, s * (i % 2 ? 0.95 : 0.55), b, 0.0005)), 0.0065, { n: 20, seg: 5, col: '#ffd028', bone: torsoBone });
  else for (const s of [-1, 1]) m.tube([0.13, 0.2, 0.27, 0.34, 0.39].map((y, i) => torsoAt(y, s * (0.62 + (i > 2 ? (i - 2) * 0.12 : 0)), b, 0.0005)), 0.0034, { n: 9, seg: 4, col: S.seam, bone: torsoBone });
  // 목 · 깃
  m.tube([[0, 0.39, 0.004], [0, 0.44, 0.002], [0, 0.5, 0]], [0.058, 0.057, 0.06], { n: 4, seg: 14, cap: 1, col: S.neck || D.skin, skin: !S.neck, bone: (x, y) => y < 0.42 ? CHE : [NEK, HEA, ss(0.42, 0.47, y)] });
  m.tube([...Array(16)].map((_, i) => { const a = i / 16 * 2 * PI; return [sin(a) * 0.071, 0.433 - cos(a) * -0.006, 0.004 + cos(a) * 0.069]; }), 0.021, { closed: true, n: 20, seg: 7, col: S.collar || S.sub, bone: [CHE, NEK, 0.25] });
  for (const i of [0, 1]) {
    const s = i ? -1 : 1, U = J[UA + i], E = J[FA + i], W = J[HA + i], ab = 0.9 + b * 0.1 + (b - 1) * 0.45;
    // 팔: 어깨 안쪽에서 손목까지 한 줄로 이어 팔꿈치가 부드럽게 굽음
    const In = [U[0] - s * 0.045, U[1] - 0.004, U[2] + 0.002];
    m.tube([In, U, [mixn(U[0], E[0], 0.5), mixn(U[1], E[1], 0.5), mixn(U[2], E[2], 0.5)], E, [mixn(E[0], W[0], 0.5), mixn(E[1], W[1], 0.5), mixn(E[2], W[2], 0.5)], [mixn(E[0], W[0], 0.94), mixn(E[1], W[1], 0.94), mixn(E[2], W[2], 0.94)]], [0.05, 0.061, 0.054, 0.049, 0.045, 0.038].map(v => v * ab),
      { n: 17, seg: 12, cap: 2, kind: soft, bone: (x, y, z, t) => t < 0.2 ? [CHE, UA + i, ss(0.02, 0.2, t)] : t < 0.44 ? UA + i : [UA + i, FA + i, ss(0.47, 0.74, t)], col: (u, t) => S.arm(u, t, s) });
    m.ell([E[0] + s * 0.018, E[1] - 0.022, E[2] + 0.018], [0.03 * ab, 0.034 * ab, 0.03 * ab], { nu: 9, nv: 6, col: S.pad, kind: 0.3, bone: [UA + i, FA + i, 0.5] });
    hand(m, D, s, i, W);
    // 다리
    const Hp = J[TH + i], K = J[SH + i], A = J[FO + i], lb = mixn(1, b, 0.6), md = (p, q, t) => [mixn(p[0], q[0], t), mixn(p[1], q[1], t), mixn(p[2], q[2], t)];
    m.tube([[Hp[0] * 0.72, Hp[1] + 0.004, Hp[2] + 0.05], Hp, md(Hp, K, 0.55), [K[0], K[1] + 0.002, K[2] - 0.004], md(K, A, 0.45), md(K, A, 0.88)], [0.072, 0.078, 0.07, 0.061, 0.055, 0.047].map(v => v * lb),
      { n: 17, seg: 12, kind: soft, bone: (x, y, z, t) => t < 0.24 ? [PEL, TH + i, ss(0.02, 0.24, t)] : t < 0.44 ? TH + i : [TH + i, SH + i, ss(0.46, 0.76, t)], col: (u, t) => S.leg(u, t, s) });
    m.ell([K[0], K[1] + 0.026, K[2] - 0.03], [0.046 * lb, 0.042, 0.036], { nu: 10, nv: 7, rot: [-0.5, 0, 0], col: S.pad, kind: 0.3, bone: [TH + i, SH + i, 0.5] });
    boot(m, D, A, K, i);
  }
  D.badge && D.badge(m, y => torsoAt(y, 0.42, b, 0.003));
}
// 장갑: 손바닥 + 말아 쥔 손가락 4개 + 엄지. 손가락은 따로 펴고 접음
function hand(m, D, s, i, W) {
  const S = D.suit, G = GRIP(s), q = (x, y, z) => [G[0] + s * x * 1.12, G[1] + y * 1.12, G[2] + z * 1.12], g = S.glove, hb = HA + i, fb = FI + i;
  m.ell(q(0.03, -0.001, 0.016), [0.024, 0.05, 0.04], { nu: 12, nv: 8, e: 0.82, col: g, kind: 0.05, bone: hb });
  m.ell(q(0.046, 0, 0.012), [0.013, 0.036, 0.028], { nu: 8, nv: 6, e: 0.7, col: S.pad, kind: 0.3, bone: hb });
  for (let k = 0; k < 4; k++) { const y = -0.034 + k * 0.0222, l = [0.9, 1, 1.03, 0.96][k]; m.tube([q(0.033, y, -0.012), q(0.022, y, -0.04 * l), q(-0.004, y * 0.96, -0.046 * l), q(-0.026, y * 0.92, -0.03 * l), q(-0.026, y * 0.9, -0.012)], [0.0135, 0.0135, 0.0125, 0.0115, 0.0105], { n: 7, seg: 7, col: g, kind: 0.05, bone: (x, yy, z, t) => t < 0.12 ? [hb, fb, t / 0.12 * 0.6 + 0.2] : t < 0.34 ? fb : [fb, FJ + i, ss(0.34, 0.6, t)] }); }
  m.tube([q(0.022, 0.03, 0.036), q(0.006, 0.045, 0.034), q(-0.02, 0.044, 0.018), q(-0.03, 0.036, 0.0)], [0.0155, 0.0145, 0.013, 0.0115], { n: 6, seg: 7, col: g, kind: 0.05, bone: hb });
  // 손목 띠
  const e = [G[0] + s * 0.016, G[1] - 0.006, G[2] + 0.034], w2 = [W[0] + (W[0] - e[0]) * 0.5, W[1] + (W[1] - e[1]) * 0.5, W[2] + (W[2] - e[2]) * 0.5];
  m.tube([e, W, w2], [0.03, 0.039, 0.049], { n: 5, seg: 12, cap: 1, col: (u, t) => t > 0.42 && t < 0.66 ? S.trim : g, kind: 0.05, bone: (x, y, z, t) => [hb, FA + i, ss(0.25, 0.85, t)] });
}
function boot(m, D, A, K, i) {
  const S = D.suit, f = FO + i, sole = A[1] - 0.052, d = [mixn(K[0], A[0], 0.66), mixn(K[1], A[1], 0.66), mixn(K[2], A[2], 0.66)];
  m.tube([d, [A[0], A[1] + 0.008, A[2] - 0.002]], [0.058, 0.054], { n: 4, seg: 12, cap: 1, col: (u, t) => t < 0.3 ? S.trim : S.boot, kind: 0.1, bone: (x, y, z, t) => [SH + i, f, ss(0.2, 0.9, t)] });
  // 발: 앞코가 둥글고 바닥은 평평
  m.grid(14, 8, (u, v) => { const a = u * 2 * PI, t = v * PI, c = -cos(t), r = sin(t), w = 0.05 + 0.011 * ss(-0.2, 0.9, c), hh = 0.052 - 0.014 * ss(-0.1, 1, c); let y = sin(a) * r; y = y > 0 ? y * hh * 1.25 : max(y * 1.7, -1) * (0.034) * min(1, r * 1.6); return [A[0] + cos(a) * r * w, sole + 0.034 + y, A[2] - 0.04 - c * 0.098]; }, { bone: f, kind: 0.1, col: (u, v, x, y, z) => y < sole + 0.013 ? S.sole : z < A[2] - 0.105 ? S.trim : S.boot });
}
// 머리(피부): 앞 축 둘레 고리 격자 → 코와 얼굴 가운데가 촘촘함
function head(m, D) {
  const F = D.head || {}, op = opening(D.open), jaw = F.jaw ?? 0.17, chk = F.cheek ?? 0.012;
  m.grid(30, 17, (u, v) => {
    const t = u * 2 * PI, ph = pow(v, 1.25) * 2.5, d = [sin(ph) * cos(t), sin(ph) * sin(t), -cos(ph)], az = atan2(d[0], -d[2]), el = Math.asin(clamp(d[1], -1, 1));
    const dn = max(0, -d[1]), sx = 1 - jaw * pow(dn, 1.4), c = chk * exp(-(pow((abs(az) - 0.72) / 0.42, 2) + pow((el + 0.36) / 0.3, 2)));
    const nose = 0.019 * exp(-(pow(az / 0.075, 2) + pow((el + 0.2) / 0.075, 2))) + 0.005 * exp(-(pow(az / 0.06, 2) + pow((el + 0.06) / 0.14, 2)));
    const sock = -0.006 * exp(-(pow((abs(az) - 0.4) / 0.2, 2) + pow((el + 0.02) / 0.2, 2)));
    const chin = 0.006 * exp(-(pow(az / 0.25, 2) + pow((el + 0.78) / 0.18, 2)));
    const o = c + nose + sock + chin; return [H[0] + d[0] * (0.218 * sx + o), H[1] + d[1] * ((d[1] > 0 ? 0.222 : 0.225) + o * 0.5), H[2] + d[2] * (0.214 - 0.02 * dn + o)];
  }, { col: D.skin, face: true, skin: true, bone: HEA, shade: (x, y, z) => { const dx = x - H[0], dy = y - H[1], dz = z - H[2], l = hypot(dx, dy, dz), ph = Math.acos(clamp(-dz / l, -1, 1)), t = atan2(dy, dx); return 1 - 0.34 * ss(0.2, -0.02, op(t) - ph); } });
}
// 머리카락 한 가닥(납작하고 끝이 뾰족함)
const lock = (m, pts, r, o = {}) => m.tube(pts, pts.map((_, i) => r * (o.pf ? o.pf(i / (pts.length - 1)) : [0.72, 1, 0.92, 0.62, 0.08][round(i / (pts.length - 1) * 4)])), { n: pts.length * 2, seg: 8, cap: 1, fl: 0.45, kind: 0.2, ...o });
// 머리 표면 길: [az, el, 띄움] 목록 → 점
const path = (list, c = [0, 0.69, 0.008], r = HR) => list.map(([az, el, of = 0]) => onEll(c, r, dir(az, el), of));
// 점 p 에서 멀어질수록 흔들림 뼈를 따름
const sway = (k, at, r, from = HEA) => (x, y, z) => [from, SW + k, ss(0.15, 1, hypot(x - at[0], y - at[1], z - at[2]) / r)];
const pods = (m, c1, c2, r = 0.058, y = 0.668) => { for (const s of [-1, 1]) { m.tube([[s * 0.232, y, 0.012], [s * 0.262, y, 0.012]], [r, r * 0.9], { n: 1, seg: 18, cap: 2, cl: 0.35, col: c1, kind: 0.5 }); m.tube([[s * 0.262, y, 0.012], [s * 0.277, y, 0.012]], [r * 0.56, r * 0.5], { n: 1, seg: 14, cap: 2, cl: 0.4, col: c2, kind: 0.5 }); } };
const badgeAt = (g, f, y) => { const p = f(y), q = f(y + 0.01); return stick(g, p, [0.42, 0.12 + (q[2] - p[2]) * 2, -0.9]); };

// ---------------------------------------------------------------- 캐릭터 8명
// face: sp 눈 사이, w·h 눈 크기, cant 눈꼬리, br 눈썹 높이, bt 눈썹 굵기, wing 속눈썹 꼬리
const suit = o => ({ seam: '#22283a', pad: '#2a3046', sole: '#1b1f2c', belt: '#262b3d', ...o });
const DEF = {
  // 헬릭스: 이중나선 볏이 지나가는 청록 헬멧, 뒤로 날리는 두 가닥 스카프. 자신만만
  c01: {
    skin: '#e6b08c', open: { a: 1.0, u: 0.5, d: 0.86 }, head: { jaw: 0.16 },
    face: { iris: '#0b5f6b', iris2: '#3fd6c6', lash: '#1c1a26', brow: '#232238', lip: '#9a4438', sp: 0.395, w: 0.15, h: 0.2, cant: 0.1, br: 0.33, bt: 0.032, bl: 0.35 },
    suit: suit({ trim: '#ff5d86', glove: '#f2f5f8', boot: '#f2f5f8', sub: '#0c8f88', collar: '#ffffff', pat: (a, y) => abs(a) > 1.05 && abs(a) < 2.1 ? '#f2f5f8' : y > 0.335 ? '#0b7f7a' : '#13b3a7', arm: (u, t) => t > 0.3 && t < 0.38 ? '#ff5d86' : t < 0.3 ? '#f2f5f8' : '#13b3a7', leg: (u, t) => t > 0.36 && t < 0.41 ? '#ff5d86' : '#13b3a7' }),
    badge: (m, f) => { for (const k of [0, 1]) m.tube([...Array(7)].map((_, i) => { const p = f(0.285 + i * 0.011); return [p[0] + sin(i * 1.05 + k * PI) * 0.014, p[1], p[2] - 0.004]; }), 0.0042, { n: 10, seg: 5, col: k ? '#ffffff' : '#ff5d86', kind: 0.5, bone: torsoBone }); },
    sway: [{ way: 'back', at: [0, 0.41, 0.085], from: CHE, k: 60, c: 7, g: 1.5, wind: 0.75 }, { way: 'back', at: [0, 0.365, 0.16], from: SW, k: 42, c: 5, g: 1.3, wind: 0.5 }],
    build(m) {
      m.shell({ open: this.open, vcol: (x, y) => blend('#0a6f6c', '#14b8ab', ss(0.5, 0.6, y)), kind: 0.5, rim: ['#f4f7fa', 0.013, 0.3], bump: (d, t, p) => 0.01 * ss(0.5, 1, d[2]) });
      // 이중나선 볏
      const T = 15, cr = k => [...Array(T)].map((_, i) => { const q = i / (T - 1), a = q * PI * 3.6 + k * PI, el = mixn(0.64, 2.8, q), f = ss(0, 0.12, q) * ss(1, 0.88, q); const p = onEll([0, 0.69, 0.008], HR, [0, sin(el), -cos(el)], 0.006 + f * (0.014 + cos(a) * 0.01)); return [p[0] + sin(a) * 0.042 * mixn(0.35, 1, f), p[1], p[2]]; });
      const A = cr(0), B = cr(1); m.tube(A, 0.0125, { n: 66, seg: 8, col: '#ff5d86', kind: 0.5 }); m.tube(B, 0.0125, { n: 66, seg: 8, col: '#ffffff', kind: 0.5 });
      for (let i = 1; i < T - 1; i++) if (abs(A[i][0] - B[i][0]) > 0.035) m.tube([A[i], B[i]], 0.0062, { n: 1, seg: 5, cap: 0, col: '#ffd95a', kind: 0.5 });
      pods(m, '#f4f7fa', '#ff5d86');
      for (const [a, l, w] of [[-0.3, 0.3, 0.04], [0.02, 0.24, 0.05], [0.34, 0.33, 0.042]]) lock(m, path([[a * 0.7, 0.62, -0.05], [a * 0.9, 0.52, -0.034], [a * 1.1, 0.41, -0.022], [a * 1.35 + 0.05, l, -0.022]]), w, { up: dir(a, 0.5), col: '#2b2a44' });
      // 스카프
      m.tube([...Array(14)].map((_, i) => { const a = i / 14 * 2 * PI; return [sin(a) * 0.088, 0.408 + cos(a) * 0.012, 0.006 + cos(a) * 0.084]; }), 0.021, { closed: true, n: 22, seg: 7, col: '#ff5d86', bone: CHE });
      for (const s of [-1, 1]) m.tube([[s * 0.012, 0.41, 0.08], [s * 0.03, 0.385, 0.135], [s * 0.042, 0.345, 0.185], [s * 0.05, 0.315, 0.235]], [0.02, 0.032, 0.036, 0.03], { n: 9, seg: 8, fl: 0.22, up: [0, 1, 0.9], col: s > 0 ? '#ff5d86' : '#ffffff', bone: (x, y, z, t) => t < 0.45 ? [CHE, SW, ss(0, 0.4, t)] : [SW, SW + 1, ss(0.45, 0.9, t)] });
    },
    per: { cheer: 0, lose: 0, idle: 0, energy: 1, smile: 0.06, smirk: 1, hit: 2, boost: 0 },
  },
  // 미토: 주름(크리스테)이 접힌 콩 모양 주황 헬멧, 양 갈래 머리. 늘 신남
  c02: {
    skin: '#f0bd95', open: { a: 1.02, u: 0.47, d: 0.88 }, head: { jaw: 0.1, cheek: 0.017 },
    face: { iris: '#7a3410', iris2: '#f09a3c', lash: '#3a1c16', brow: '#7c3a1c', lip: '#a84a38', sp: 0.41, w: 0.165, h: 0.205, cant: 0.02, br: 0.34, bt: 0.024, bl: 0.7, fr: 1 },
    suit: suit({ trim: '#ffe08a', glove: '#d8412a', boot: '#d8412a', sub: '#e0601a', pad: '#8a2f1c', belt: '#7a2c1c', seam: '#8a3a14', pat: (a, y) => abs(a) < 0.34 && y > 0.12 ? '#ffe9bd' : y > 0.3 && abs(a) > 0.34 ? '#e8641c' : '#ff8a24', arm: (u, t) => t < 0.4 ? '#e8641c' : t < 0.46 ? '#ffe08a' : '#ff8a24', leg: (u, t) => t > 0.3 && t < 0.35 ? '#ffe08a' : '#ff8a24' }),
    badge: (m, f) => m.add(badgeAt(plateGeo([[0.006, 0.026], [-0.016, -0.002], [-0.003, -0.002], [-0.008, -0.026], [0.016, 0.005], [0.003, 0.005]], 0.004), f, 0.315), { col: '#ffd23a', kind: 0.5, bone: CHE }),
    sway: [{ at: [0.17, 0.56, 0.12], k: 75, c: 6, g: 1.5, wind: 0.5 }, { at: [-0.17, 0.56, 0.12], k: 75, c: 6, g: 1.5, wind: 0.5 }],
    build(m) {
      const c = [0, 0.69, 0.02], r = [0.248, 0.246, 0.236, 0.272];
      m.shell({ c, r, open: this.open, vcol: (x, y) => blend('#c23f14', '#ff8420', ss(0.5, 0.62, y)), kind: 0.5, rim: ['#fff0cf', 0.0135, 0.3], bump: d => 0.01 * ss(0.3, 0.9, d[2]) - 0.006 * exp(-pow(d[2] / 0.25, 2)) * max(0, d[1]) });
      // 크리스테: 위를 가로지르며 접히는 주름
      const pts = []; for (let i = 0; i <= 8; i++) { const el = mixn(0.72, 2.62, i / 8), w = (i % 2 ? 1 : -1) * 0.13 * sin(mixn(0.5, 2.7, i / 8)); for (const k of [-1, 1]) pts.push(onEll(c, r, unit([w / 0.24, sin(el + k * 0.06), -cos(el + k * 0.06)]), 0.007)); }
      m.tube(pts, 0.0165, { n: 110, seg: 8, col: '#ffdf9c', kind: 0.5 });
      for (const s of [-1, 1]) m.tube(path([[s * 0.95, 0.5, 0.004], [s * 1.35, 0.16, 0.006], [s * 1.75, 0.34, 0.008], [s * 2.15, 0.02, 0.01], [s * 2.55, 0.2, 0.01]], c, r), 0.0115, { n: 22, seg: 6, col: '#ffdf9c', kind: 0.5 });
      // 이마 등
      m.add(stick(plateGeo([[0.01, 0.036], [-0.022, -0.003], [-0.004, -0.003], [-0.01, -0.036], [0.022, 0.006], [0.004, 0.006]], 0.006), onEll(c, r, dir(0, 0.64), 0.006), dir(0, 0.64)), { col: '#fff3a0', kind: 2 });
      for (const a of [-0.38, -0.12, 0.16, 0.42]) lock(m, path([[a * 0.8, 0.6, -0.05], [a, 0.5, -0.034], [a * 1.15 + 0.03, 0.39, -0.022], [a * 1.3 + 0.09, 0.31, -0.022]], c, r), 0.04, { up: dir(a, 0.5), col: '#a8481c' });
      // 양 갈래
      for (const i of [0, 1]) { const s = i ? -1 : 1; m.tube([[s * 0.165, 0.565, 0.1], [s * 0.185, 0.555, 0.125]], [0.026, 0.026], { n: 1, seg: 9, col: '#ffe08a', kind: 0.3 }); lock(m, [[s * 0.18, 0.56, 0.12], [s * 0.215, 0.545, 0.16], [s * 0.235, 0.5, 0.19], [s * 0.235, 0.45, 0.195], [s * 0.225, 0.405, 0.18]], 0.046, { fl: 0.85, pf: t => [0.55, 1.05, 1.1, 0.8, 0.12][round(t * 4)], col: '#b5501e', bone: sway(i, [s * 0.17, 0.56, 0.12], 0.13) }); }
    },
    per: { cheer: 1, lose: 1, idle: 1, energy: 1.5, smile: 0.1, smirk: 0, hit: 1, boost: 1 },
  },
  // 클로라: 잎이 겹겹이 포개진 초록 단발, 머리 위 떡잎, 옆머리 꽃. 느긋하고 다정함
  c03: {
    skin: '#c98d63', open: { a: 1.0, u: 0.42, d: 2.15, n: 2.5 }, head: { jaw: 0.13, cheek: 0.014 },
    face: { iris: '#2c5a1e', iris2: '#a6d84a', lash: '#22301c', brow: '#2c6a34', lip: '#9c3f3a', sp: 0.4, w: 0.155, h: 0.195, cant: 0.06, br: 0.32, bt: 0.022, bl: 0.55, wing: 1 },
    suit: suit({ trim: '#ffd34a', glove: '#3f9a48', boot: '#7a5236', sub: '#3f9a48', sole: '#4a3222', pad: '#2f7a3c', belt: '#7a5236', seam: '#9db7a0', pat: (a, y) => (abs(a) > 0.5 && abs(a) < 0.85 && y > 0.1) || y < 0.13 ? '#46ad52' : '#f3f6ea', arm: (u, t) => t < 0.36 ? '#f3f6ea' : t < 0.42 ? '#ffd34a' : '#46ad52', leg: (u, t) => '#46ad52' }),
    badge: (m, f) => m.add(badgeAt(plateGeo([[0, 0.028], [0.018, 0.006], [0.01, -0.02], [-0.01, -0.02], [-0.018, 0.006]], 0.004, true), f, 0.315), { col: '#7ed957', kind: 0.3, bone: CHE }),
    sway: [{ way: 'top', at: [0, 0.93, 0.02], k: 48, c: 3.6, g: 1.7, wind: 0.5 }, { at: [0, 0.58, 0.2], k: 90, c: 8, g: 0.9, wind: 0.35 }],
    build(m) {
      const r = [0.236, 0.242, 0.232, 0.246];
      m.shell({ r, open: this.open, th: 0.03, col: '#2f9a45', kind: 0.2, bump: d => 0.006 * sin(atan2(d[0], d[2]) * 9) * ss(0.95, 0.4, abs(d[1])) });
      const leaf = (pts, w, c1, c2, o = {}) => lock(m, pts, w, { fl: 0.3, seg: 10, pf: t => [0.4, 0.95, 1.1, 0.75, 0.04][round(t * 4)], col: (u) => abs(u - 0.5) < 0.05 || u < 0.05 || u > 0.95 ? c2 : c1, ...o });
      // 뒤·옆: 두 겹 잎
      for (const [row, n, e0, e1, w, c1] of [[0, 9, 0.5, -0.3, 0.074, '#37ab4e'], [1, 9, 0.02, -0.86, 0.066, '#2b9142']]) for (let i = 0; i < n; i++) { const a = mixn(-2.05, 2.05, (i + (row ? 0.5 : 0) * 0) / (n - 1)) + PI, sd = atan2(sin(a), cos(a)), el = t => mixn(e0, e1, t), fl = t => 0.006 + row * 0.002 + 0.03 * t * t; if (abs(sd) < 1.12) continue; leaf([0, 0.25, 0.5, 0.75, 1].map(t => onEll([0, 0.69, 0.008], r, dir(a, el(t)), fl(t))), w, c1, '#8fdc6a', { up: dir(a, 0), bone: row ? sway(1, [0, 0.66, 0.1], 0.3) : HEA }); }
      // 정수리 잎과 앞머리
      for (const [a, e0, e1, w] of [[0.5, 1.5, 0.56, 0.07], [-0.5, 1.5, 0.56, 0.07], [1.25, 1.4, 0.3, 0.075], [-1.25, 1.4, 0.3, 0.075], [2.3, 1.4, 0.35, 0.08], [-2.3, 1.4, 0.35, 0.08], [PI, 1.4, 0.35, 0.08], [0.02, 1.45, 0.48, 0.062]]) leaf([0, 0.25, 0.5, 0.75, 1].map(t => onEll([0, 0.69, 0.008], r, dir(a, mixn(e0, e1, t)), 0.01 + 0.012 * t)), w, '#3fb655', '#a5e878', { up: dir(a, 0.7) });
      for (const [a, w] of [[-0.62, 0.05], [-0.24, 0.05], [0.2, 0.05], [0.6, 0.05]]) leaf([[a * 0.8, 0.85, 0.004], [a * 0.9, 0.68, 0.008], [a, 0.54, 0.006], [a * 1.06 + 0.04, 0.42, 0.0], [a * 1.1 + 0.08, 0.32, -0.006]].map(q => path([q], undefined, r)[0]), w, '#46c05c', '#a5e878', { up: dir(a, 0.5) });
      for (const s of [-1, 1]) leaf(path([[s * 0.98, 0.3, 0.008], [s * 1.05, 0.05, 0.012], [s * 1.06, -0.25, 0.014], [s * 1.0, -0.55, 0.012], [s * 0.9, -0.78, 0.006]], undefined, r), 0.05, '#37ab4e', '#8fdc6a', { up: dir(s, 0) });
      // 떡잎
      const T = [0, 0.935, 0.02], bn = sway(0, T, 0.05); m.tube([[0, 0.92, 0.02], [0.004, 0.955, 0.026], [0, 0.985, 0.036]], 0.0085, { n: 4, seg: 6, col: '#7ed957', bone: bn });
      for (const s of [-1, 1]) leaf([[0, 0.98, 0.034], [s * 0.03, 0.995, 0.04], [s * 0.06, 0.996, 0.048], [s * 0.088, 0.984, 0.056], [s * 0.108, 0.965, 0.06]], 0.03, '#8be25f', '#d2ff9a', { up: [0, 1, 0.1], bone: bn });
      // 꽃
      const d = dir(0.92, 0.5), p = onEll([0, 0.69, 0.008], r, d, 0.022); for (let i = 0; i < 7; i++) { const a = i / 7 * 2 * PI, g = new THREE.SphereGeometry(1, 7, 5).scale(0.017, 0.022, 0.007).translate(0, 0.031, 0).rotateZ(a); m.add(stick(g, p, d), { col: '#ffd93d', kind: 0.2 }); } m.add(stick(new THREE.SphereGeometry(0.019, 9, 6).scale(1, 1, 0.6), p, d), { col: '#8a4b1e' });
    },
    per: { cheer: 2, lose: 2, idle: 2, energy: 0.8, smile: 0.08, smirk: 0, hit: 1, boost: 2 },
  },
  // 파지: 정이십면체 캡시드 헬멧, 접힌 꼬리 섬유. 침착하고 말수 적음
  c04: {
    skin: '#f3d6ca', open: { a: 0.98, u: 0.44, d: 0.8, n: 3.4 }, head: { jaw: 0.2, cheek: 0.007 },
    face: { iris: '#3b2a8c', iris2: '#a58cff', lash: '#211c3a', brow: '#57509a', lip: '#a05a66', sp: 0.395, w: 0.155, h: 0.165, cant: 0.12, br: 0.28, bt: 0.022, bl: 0.18, wing: 0.5 },
    suit: suit({ trim: '#37e3e6', glove: '#37c9d4', boot: '#2b2460', sub: '#4434a0', pad: '#2b2460', belt: '#1f1a48', collar: '#37c9d4', pat: (a, y) => { const k = abs(a); return k > 0.5 && k < 0.62 && y > 0.12 ? '#37e3e6' : k < 0.5 ? '#3d2f96' : '#5b46d0'; }, arm: (u, t) => t > 0.24 && t < 0.3 ? '#37e3e6' : t < 0.24 ? '#3d2f96' : '#5b46d0', leg: (u, t) => t > 0.4 && t < 0.45 ? '#37e3e6' : '#3d2f96' }),
    badge: (m, f) => m.add(badgeAt(plateGeo([...Array(6)].map((_, i) => [cos(i * PI / 3 + PI / 6) * 0.022, sin(i * PI / 3 + PI / 6) * 0.022]), 0.005), f, 0.315), { col: '#37e3e6', kind: 2, bone: CHE }),
    sway: [{ way: 'back', at: [0.262, 0.67, 0.025], k: 130, c: 8, g: 0.8, wind: 0.25 }, { way: 'back', at: [-0.262, 0.67, 0.025], k: 130, c: 8, g: 0.8, wind: 0.25 }],
    build(m) {
      const ph = (1 + sqrt(5)) / 2, V = []; for (const a of [-1, 1]) for (const b of [-ph, ph]) { V.push(unit([0, a, b]), unit([a, b, 0]), unit([b, 0, a])); }
      // 꼭짓점 하나가 정수리에 오게 세움
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(...V[1]), new THREE.Vector3(0, 1, 0)).premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), 0)); let P = V.map(v => new THREE.Vector3(...v).applyQuaternion(q));
      const f0 = P.filter(p => p.y > 0.2 && p.y < 0.9)[0], tw = atan2(f0.x, -f0.z); P = P.map(p => p.applyAxisAngle(new THREE.Vector3(0, 1, 0), tw));       // 앞 가운데에 꼭짓점 선
      const near = (a, b) => a.dot(b) > 0.4 && a !== b, N = []; for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) for (let k = j + 1; k < 12; k++) if (near(P[i], P[j]) && near(P[j], P[k]) && near(P[i], P[k])) N.push(P[i].clone().add(P[j]).add(P[k]).normalize());
      const R = d => { let s = 0; for (const n of N) { const v = n.x * d[0] + n.y * d[1] + n.z * d[2]; if (v > 0) s += pow(v / 0.94, 16); } return pow(s, -1 / 16); }, c = [0, 0.69, 0.008];
      m.shell({ open: this.open, nt: 54, np: 22, bump: d => 0.25 * (R(d) - 1) - 0.004, vcol: (x, y) => blend('#3a2c90', '#7a63f0', ss(0.48, 0.64, y)), kind: 0.5, rim: ['#37e3e6', 0.011, 0.5] });
      const op = opening(this.open), at = d => onEll(c, HR, [d.x, d.y, d.z], 0.25 * (R([d.x, d.y, d.z]) - 1) - 0.001);
      for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) if (near(P[i], P[j])) { const pt = [0, 0.5, 1].map(t => P[i].clone().lerp(P[j], t).normalize()); if (pt.some(d => Math.acos(clamp(-d.z, -1, 1)) < op(atan2(d.y, d.x)) + 0.12 || d.y < -0.6)) continue; m.tube(pt.map(at), 0.0062, { n: 4, seg: 5, cap: 0, col: '#37e3e6', kind: 0.5 }); }
      for (const p of P) if (Math.acos(clamp(-p.z, -1, 1)) > op(atan2(p.y, p.x)) + 0.12 && p.y > -0.6) m.ell(at(p), [0.013, 0.013, 0.013], { nu: 8, nv: 5, col: '#c9fbff', kind: 0.5 });
      pods(m, '#37c9d4', '#2b2460', 0.05);
      // 꼬리 섬유: 귀에서 뒤로 접힌 마디 다리
      for (const i of [0, 1]) { const s = i ? -1 : 1; for (const [dy, dz] of [[0.06, 0.07], [0.0, 0.1], [-0.05, 0.075]]) { const a = [s * 0.262, 0.67 + dy * 0.3, 0.025], b = [s * 0.285, 0.69 + dy * 1.5, 0.05 + dz * 1.1], e = [s * 0.245, 0.6 + dy * 1.6, 0.12 + dz * 1.5], bn = sway(i, a, 0.2); m.tube([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], b], [0.009, 0.0075, 0.0085], { n: 4, seg: 6, col: '#37c9d4', kind: 0.5, bone: bn }); m.ell(b, [0.0115, 0.0115, 0.0115], { nu: 7, nv: 5, col: '#2b2460', kind: 0.5, bone: bn }); m.tube([b, [(e[0] + b[0]) / 2 + s * 0.006, (e[1] + b[1]) / 2, (e[2] + b[2]) / 2], e], [0.0075, 0.006, 0.0035], { n: 5, seg: 6, col: '#37e3e6', kind: 0.5, bone: bn }); } }
      for (const [a, b, w] of [[0.5, -0.12, 0.05], [0.36, 0.3, 0.046], [0.2, 0.62, 0.036]]) lock(m, path([[a, 0.58, -0.052], [(a + b) / 2, 0.45, -0.032], [b, 0.35, -0.022], [b - 0.12, 0.27, -0.022]]), w, { up: dir(0.1, 0.5), col: '#cfc8f2' });
    },
    per: { cheer: 3, lose: 3, idle: 3, energy: 0.45, smile: 0.015, smirk: 0.6, hit: 2, boost: 3 },
  },
  // 헤모: 가운데가 오목한 적혈구 모자를 비스듬히 쓴 배달원. 씩씩하고 표정이 큼
  c05: {
    skin: '#9c5f40', open: { a: 1.0, u: 0.4, d: 2.15, n: 2.5 }, head: { jaw: 0.13, cheek: 0.015 },
    face: { iris: '#4a1712', iris2: '#d8683c', lash: '#1d0f12', brow: '#4a1218', lip: '#7e2a2c', sp: 0.405, w: 0.16, h: 0.2, cant: 0.05, br: 0.325, bt: 0.027, bl: 0.5, wing: 0.8 },
    suit: suit({ trim: '#ffd1c8', glove: '#d02a3a', boot: '#d02a3a', sub: '#c41f32', pad: '#7e1624', belt: '#7e1624', seam: '#b9a4a4', collar: '#d02a3a', pat: (a, y) => y < 0.12 ? '#c41f32' : a > 0.25 - (y - 0.12) * 2.4 && a < 0.62 - (y - 0.12) * 2.4 ? '#d02a3a' : abs(a) > 1.2 && abs(a) < 1.95 ? '#d02a3a' : '#f7efee', arm: (u, t) => t < 0.2 ? '#d02a3a' : t < 0.52 ? '#f7efee' : '#c41f32', leg: (u, t) => '#c41f32' }),
    badge: (m, f) => m.add(badgeAt(plateGeo([[0, 0.03], [0.014, 0.004], [0.016, -0.012], [0, -0.024], [-0.016, -0.012], [-0.014, 0.004]], 0.004, true), f, 0.31), { col: '#e8283c', kind: 0.5, bone: CHE }),
    sway: [{ at: [0, 0.62, 0.16], k: 80, c: 7, g: 1.2, wind: 0.5 }, { way: 'top', at: [0.02, 0.86, 0.02], k: 120, c: 7, g: 0.35, wind: 0.05 }],
    build(m) {
      const r = [0.234, 0.236, 0.232, 0.244];
      m.shell({ r, open: this.open, th: 0.03, col: '#8c1226', kind: 0.2, bump: d => 0.007 * sin(atan2(d[0], d[2]) * 7 + d[1] * 3) * ss(0.95, 0.3, abs(d[1])) });
      // 단발: 끝이 안으로 말린 굵은 가닥
      for (let i = 0; i < 11; i++) { const a = mixn(1.06, 2 * PI - 1.06, i / 10), bk = ss(1, 2.4, min(a, 2 * PI - a)); lock(m, path([[a, 0.42, 0.006], [a, 0.1, 0.018], [a, -0.25, 0.03], [a, -0.58, 0.026], [a * 1, -0.92 + 0.06 * (i % 2), -0.01]], undefined, r), 0.066, { up: dir(a, 0), pf: t => [0.6, 1, 1.05, 0.9, 0.3][round(t * 4)], fl: 0.5, col: i % 2 ? '#a3182f' : '#951429', bone: sway(0, [0, 0.72, 0], mixn(0.5, 0.42, bk)) }); }
      for (const [a, b, w] of [[-0.66, -0.9, 0.05], [-0.3, -0.62, 0.054], [0.08, -0.28, 0.056], [0.44, 0.22, 0.052], [0.7, 0.78, 0.044]]) lock(m, path([[a * 0.7 + 0.1, 0.86, -0.004], [a, 0.66, 0.006], [(a + b) / 2, 0.52, 0.006], [b, 0.4, 0], [b - 0.07, 0.3, -0.008]], undefined, r), w, { up: dir(a, 0.5), col: '#a81a32' });
      // 적혈구 모자
      const E = new THREE.Euler(0.2, 0, -0.2), q = new THREE.Vector3(), C = [0.022, 0.892, 0.018], bn = [HEA, SW + 1, 0.8];
      m.grid(34, 18, (u, v) => { const a = u * 2 * PI, t = v * PI, rr = sin(t) , x = pow(rr, 0.8) * 0.205, h = cos(t) >= 0 ? 1 : -1, th = 0.012 + 0.03 * pow(min(1, x / 0.15), 2); let y = h * th * pow(max(0, 1 - pow(x / 0.205, 6)), 0.5); q.set(cos(a) * x, y, sin(a) * x).applyEuler(E); return [C[0] + q.x, C[1] + q.y, C[2] + q.z]; }, { col: (u, v) => v < 0.5 && v > 0.0 && v < 0.2 ? '#c51c30' : '#e22b3e', kind: 0.5, bone: bn });
      m.tube([...Array(18)].map((_, i) => { const a = i / 18 * 2 * PI; q.set(cos(a) * 0.168, -0.034, sin(a) * 0.168).applyEuler(E); return [C[0] + q.x, C[1] + q.y, C[2] + q.z]; }), 0.016, { closed: true, n: 26, seg: 6, col: '#f7efee', bone: bn });
      // 산소 방울 핀
      const p = onEll([0, 0.69, 0.008], r, dir(-0.98, 0.32), 0.026); m.ell(p, [0.022, 0.022, 0.022], { nu: 10, nv: 7, col: '#8fd8ff', kind: 0.5 }); m.ell([p[0] - 0.012, p[1] - 0.032, p[2] - 0.006], [0.018, 0.018, 0.018], { nu: 10, nv: 7, col: '#c8efff', kind: 0.5 });
    },
    per: { cheer: 4, lose: 4, idle: 4, energy: 1.15, smile: 0.07, smirk: 0.3, hit: 1, boost: 1 },
  },
  // 뉴로: 뒤로 뻗은 가지돌기 머리, 번개 머리띠. 안절부절, 반응이 빠름
  c06: {
    skin: '#f2c49c', open: { a: 1.04, u: 0.52, d: 2.1, n: 2.6 }, head: { jaw: 0.21, cheek: 0.008 },
    face: { iris: '#1a2f9a', iris2: '#4fc3ff', lash: '#20203a', brow: '#c27a10', lip: '#a04a3c', sp: 0.4, w: 0.15, h: 0.205, cant: 0.16, br: 0.33, bt: 0.03, bl: 0.3 },
    suit: suit({ trim: '#ffd028', glove: '#32b6ec', boot: '#ffd028', sub: '#27307e', pad: '#151a4c', belt: '#151a4c', seam: '#ffd028', collar: '#ffd028', zig: 1, pat: (a, y) => y > 0.335 ? '#ffd028' : '#2b3690', arm: (u, t) => t > 0.4 && t < 0.47 ? '#ffd028' : '#2b3690', leg: (u, t) => t > 0.62 ? '#ffd028' : '#2b3690' }),
    badge: (m, f) => m.add(badgeAt(plateGeo([[0.008, 0.03], [-0.016, -0.003], [-0.003, -0.003], [-0.009, -0.03], [0.016, 0.005], [0.003, 0.005]], 0.004), f, 0.32), { col: '#8fe6ff', kind: 2, bone: CHE }),
    sway: [{ way: 'top', at: [0, 0.84, 0.06], k: 95, c: 6, g: 1.3, wind: 0.5 }, { way: 'back', at: [0, 0.66, 0.2], k: 80, c: 6, g: 1.3, wind: 0.35 }],
    build(m) {
      const r = [0.234, 0.236, 0.226, 0.244], c = [0, 0.69, 0.008];
      m.shell({ r, open: this.open, th: 0.03, col: '#f2b21a', kind: 0.2, bump: d => 0.006 * sin(d[0] * 26) * max(0, d[2] + 0.4) });
      // 가지돌기: 이마 위에서 뒤로 넘어가는 굵은 가시, 끝에 시냅스 단추
      const spike = (a, e0, e1, len, w, k, knob) => { const p = e => onEll(c, r, dir(a, e), 0), A = p(e0), B = onEll(c, r, dir(a, e1), 0.018), d = unit([B[0] - A[0], B[1] - A[1], B[2] - A[2]]), o = dir(a, e1), E = [B[0] + d[0] * len * 0.75 + o[0] * len * 0.35, B[1] + d[1] * len * 0.5 + o[1] * len * 0.22, B[2] + d[2] * len * 0.8 + 0.02], M2 = [(B[0] + E[0]) / 2 + o[0] * len * 0.1, (B[1] + E[1]) / 2 + o[1] * len * 0.12, (B[2] + E[2]) / 2]; const bn = sway(k, A, 0.3); lock(m, [A, onEll(c, r, dir(a, (e0 + e1) / 2), 0.014), B, M2, E], w, { fl: 0.7, seg: 9, pf: t => [0.5, 1, 1, 0.62, knob ? 0.16 : 0.05][round(t * 4)], up: o, col: (u, t) => t > 0.8 ? '#fff0a0' : '#ffc928', bone: bn }); if (knob) m.ell(E, [0.0155, 0.0155, 0.0155], { nu: 9, nv: 6, col: '#7fe3ff', kind: 2, bone: bn }); };
      for (const [a, e0, e1, l, w, k, n] of [[0, 0.62, 1.75, 0.11, 0.062, 0, 1], [0.5, 0.66, 1.25, 0.1, 0.06, 0, 0], [-0.5, 0.66, 1.25, 0.1, 0.06, 0, 0]]) spike(a, e0, e1, l, w, k, n);
      for (const [a, e0, e1, l, w, k, n] of [[1.5, 0.95, 0.55, 0.085, 0.058, 0, 1], [-1.5, 0.95, 0.55, 0.085, 0.058, 0, 1], [2.3, 1.15, 0.55, 0.1, 0.066, 0, 0], [-2.3, 1.15, 0.55, 0.1, 0.066, 0, 0], [PI, 1.35, 0.72, 0.11, 0.07, 0, 1], [2.72, 0.6, 0.05, 0.085, 0.062, 1, 1], [-2.72, 0.6, 0.05, 0.085, 0.062, 1, 1], [1.95, 0.45, -0.1, 0.075, 0.056, 1, 0], [-1.95, 0.45, -0.1, 0.075, 0.056, 1, 0], [PI, 0.3, -0.35, 0.08, 0.062, 1, 0], [2.4, 0.0, -0.55, 0.06, 0.05, 1, 0], [-2.4, 0.0, -0.55, 0.06, 0.05, 1, 0]]) spike(a, e0, e1, l, w, k, n);
      for (const [a, b, w] of [[-0.5, -0.72, 0.042], [-0.16, -0.3, 0.046], [0.2, 0.1, 0.046], [0.52, 0.5, 0.042]]) lock(m, path([[a * 0.8, 0.86, 0.006], [a, 0.72, 0.014], [(a + b) / 2, 0.6, 0.016], [b, 0.48, 0.006], [b * 1.05, 0.38, -0.004]], undefined, r), w, { up: dir(a, 0.6), col: '#ffcf33' });
      for (const s of [-1, 1]) lock(m, path([[s * 1.06, 0.3, 0.002], [s * 1.08, 0.08, 0.008], [s * 1.05, -0.12, 0.008], [s * 1.0, -0.32, 0.0]], undefined, r), 0.034, { up: dir(s, 0), col: '#ffc928' });
      // 머리띠와 축삭 이어폰
      m.tube([...Array(15)].map((_, i) => { const a = mixn(-1.45, 1.45, i / 14); return onEll(c, r, dir(a, mixn(0.64, 0.05, pow(abs(a) / 1.45, 2))), 0.032); }), 0.016, { n: 30, seg: 7, fl: 0.6, up: [0, 0.6, -1], col: '#27307e', kind: 0.3 });
      m.add(stick(plateGeo([[0.012, 0.03], [-0.024, -0.002], [-0.005, -0.003], [-0.013, -0.03], [0.024, 0.005], [0.005, 0.006]], 0.006), onEll(c, r, dir(0, 0.645), 0.042), dir(0, 0.645)), { col: '#aef0ff', kind: 2 });
      pods(m, '#27307e', '#32b6ec', 0.046, 0.665);
    },
    per: { cheer: 5, lose: 5, idle: 5, energy: 1.8, smile: 0.05, smirk: 1, hit: 2, boost: 0 },
  },
  // 매크로: 말랑한 혹이 솟은 파란 대식세포 헬멧, 떡 벌어진 몸. 순하고 듬직함
  c07: {
    b: 1.2, skin: '#d9a27c', open: { a: 1.02, u: 0.42, d: 0.84, n: 3 }, head: { jaw: 0.04, cheek: 0.016 },
    face: { iris: '#23324a', iris2: '#6f9fd0', lash: '#1c1c2a', brow: '#3a2a26', lip: '#8e4a3c', sp: 0.4, w: 0.135, h: 0.155, cant: -0.06, br: 0.255, bt: 0.042, bl: 0.45 },
    suit: suit({ trim: '#ffb02e', glove: '#f4f7fb', boot: '#24457e', sub: '#2c64c4', pad: '#f4f7fb', belt: '#1c3566', seam: '#1c3566', collar: '#f4f7fb', pat: (a, y) => y > 0.17 && y < 0.3 && abs(a) < 0.95 - (0.3 - y) * 3 ? '#f4f7fb' : y < 0.13 ? '#2c64c4' : '#4a90f0', arm: (u, t) => t < 0.24 ? '#f4f7fb' : t < 0.3 ? '#ffb02e' : '#4a90f0', leg: (u, t) => '#2c64c4' }),
    badge: (m, f) => m.add(badgeAt(plateGeo([[0, 0.032], [0.026, 0.02], [0.022, -0.012], [0, -0.034], [-0.022, -0.012], [-0.026, 0.02]], 0.006), f, 0.3), { col: '#ffb02e', kind: 0.5, bone: CHE }),
    sway: [{ way: 'top', at: [0, 0.86, 0.06], k: 110, c: 5, g: 1.0, wind: 0.2 }],
    build(m) {
      const L = [[0, 1.25, 0.04, 0.3], [0.95, 0.95, 0.032, 0.27], [-0.95, 0.98, 0.03, 0.27], [2.1, 0.75, 0.036, 0.3], [-2.05, 0.8, 0.034, 0.3], [PI, 0.55, 0.036, 0.3], [1.55, 0.25, 0.026, 0.24], [-1.55, 0.28, 0.026, 0.24], [2.6, 0.05, 0.032, 0.27], [-2.6, 0.0, 0.032, 0.27], [PI, -0.45, 0.026, 0.27], [2.0, -0.3, 0.026, 0.25], [-2.0, -0.28, 0.026, 0.25], [0.45, 0.72, 0.016, 0.2], [-0.45, 0.72, 0.016, 0.2]].map(([a, e, h, w]) => [...dir(a, e), h, w]);
      const r = [0.248, 0.238, 0.238, 0.25], lump = d => { let s = 0; for (const l of L) { const q = Math.acos(clamp(d[0] * l[0] + d[1] * l[1] + d[2] * l[2], -1, 1)) / l[4]; if (q < 1) { const k = 1 - q * q; s = max(s, l[3] * k * sqrt(k)) + min(s, l[3] * k * k) * 0.35; } } return s; };
      m.shell({ r, nt: 44, np: 22, open: this.open, bump: lump, vcol: (x, y, z) => { const d = unit([x, y - 0.69, z - 0.008]); return blend('#2f74dc', '#7db8ff', ss(0, 0.032, lump(d)) * 0.9); }, kind: 0.5, rim: ['#f4f7fb', 0.017, 0.3], bone: (x, y, z) => y > 0.86 ? [HEA, SW, ss(0.86, 0.98, y) * 0.8] : HEA });
      // 이마 보호대
      m.grid(20, 5, (u, v) => onEll([0, 0.69, 0.008], r, dir(mixn(-0.86, 0.86, u), mixn(0.47, 0.68, v) - pow(abs(u - 0.5) * 2, 2) * 0.1), 0.014 * sin(mixn(0.3, 2.84, v)) * 1.6), { col: '#f4f7fb', kind: 0.5 });
      m.add(stick(plateGeo([[0, 0.032], [0.027, 0.019], [0.022, -0.013], [0, -0.032], [-0.022, -0.013], [-0.027, 0.019]], 0.008), onEll([0, 0.69, 0.008], r, dir(0, 0.585), 0.022), dir(0, 0.585)), { col: '#ffb02e', kind: 0.5 });
      pods(m, '#f4f7fb', '#ffb02e', 0.056);
      for (const a of [-0.45, 0, 0.45]) lock(m, path([[a * 0.9, 0.56, -0.05], [a, 0.44, -0.034], [a * 1.05, 0.34, -0.022], [a * 1.08, 0.26, -0.024]]), 0.046, { up: dir(a, 0.5), col: '#3a2a26' });
    },
    per: { cheer: 6, lose: 6, idle: 6, energy: 0.65, smile: 0.06, smirk: 0, hit: 1, boost: 4 },
  },
  // 스템: 분홍에서 보라로 물드는 구슬 머리, 작은 세포 덩어리 묶음. 몽글몽글 호기심
  c08: {
    skin: '#fbdccf', open: { a: 1.0, u: 0.4, d: 2.15, n: 2.5 }, head: { jaw: 0.07, cheek: 0.019 },
    face: { iris: '#7a2f9a', iris2: '#ff9fdc', lash: '#3c2350', brow: '#b878c8', lip: '#b8506a', sp: 0.415, w: 0.17, h: 0.215, cant: 0.02, br: 0.35, bt: 0.02, bl: 0.9, wing: 0.9 },
    suit: suit({ trim: '#ffcf5a', glove: '#ffcf5a', boot: '#b58cf0', sub: '#c79bf2', pad: '#9a6fd8', belt: '#9a6fd8', sole: '#5a3c86', seam: '#d9c4ee', collar: '#ffcf5a', pat: (a, y) => y < 0.13 ? '#c79bf2' : y > 0.335 ? '#ffb3d9' : abs(a) > 1.1 && abs(a) < 2.0 ? '#c79bf2' : '#fbf6ff', arm: (u, t) => t < 0.42 ? '#fbf6ff' : t < 0.48 ? '#ffcf5a' : '#c79bf2', leg: (u, t) => '#c79bf2' }),
    badge: (m, f) => { const p = f(0.32); for (const [x, y, c] of [[0, 0.012, '#ff8fc8'], [0.013, -0.008, '#8fe0c8'], [-0.013, -0.008, '#a98bff']]) m.ell([p[0] + x, p[1] + y, p[2]], [0.0125, 0.0125, 0.008], { nu: 9, nv: 6, col: c, kind: 0.5, bone: CHE }); },
    sway: [{ way: 'top', at: [0, 0.86, 0.12], k: 60, c: 4, g: 1.3, wind: 0.25 }, { at: [0, 0.6, 0.18], k: 70, c: 6, g: 1.3, wind: 0.5 }],
    build(m) {
      const r = [0.236, 0.238, 0.232, 0.246], c = [0, 0.69, 0.008], grad = ramp([[0.47, '#8f86f5'], [0.6, '#b98af2'], [0.74, '#ee92dc'], [0.88, '#ffa6d6']]);
      m.shell({ r, open: this.open, th: 0.03, vcol: grad, kind: 0.3, bump: d => 0.01 * sin(atan2(d[0], d[2]) * 6) * ss(0.9, 0.2, abs(d[1])) });
      for (let i = 0; i < 11; i++) { const a = mixn(1.05, 2 * PI - 1.05, i / 10); lock(m, path([[a, 0.5, 0.004], [a + 0.05, 0.16, 0.02], [a - 0.05, -0.2, 0.028], [a + 0.05, -0.55, 0.04], [a, -0.84, 0.05]], undefined, r), 0.07, { fl: 0.62, pf: t => [0.6, 1, 1.02, 0.98, 0.62][round(t * 4)], up: dir(a, 0), cap: 2, vcol: grad, kind: 0.3, bone: sway(1, [0, 0.74, 0], 0.42) }); }
      for (const [a, b, w] of [[-0.7, -0.84, 0.052], [-0.3, -0.5, 0.06], [0.14, -0.06, 0.06], [0.56, 0.44, 0.058], [0.8, 0.88, 0.046]]) lock(m, path([[a * 0.7, 0.92, 0], [a, 0.7, 0.01], [(a + b) / 2, 0.55, 0.012], [b, 0.42, 0.004], [b, 0.34, -0.004]], undefined, r), w, { up: dir(a, 0.5), fl: 0.55, pf: t => [0.6, 1, 1, 0.85, 0.3][round(t * 4)], col: '#ffa9d8', kind: 0.3 });
      // 구슬 머리띠
      const cs = ['#ffcf5a', '#8fe0c8', '#8fc8ff', '#ff8fc8', '#a98bff']; for (let i = 0; i < 11; i++) { const a = mixn(-1.35, 1.35, i / 10); m.ell(onEll(c, r, dir(a, mixn(0.98, 0.3, pow(abs(a) / 1.35, 1.6))), 0.032), [0.0205, 0.0205, 0.0205], { nu: 9, nv: 6, col: cs[i % 5], kind: 0.5 }); }
      // 세포 덩어리 묶음
      const C = [0, 0.905, 0.135], bn = [HEA, SW, 0.9]; m.ell(C, [0.05, 0.046, 0.05], { nu: 12, nv: 8, col: '#ffe3f2', kind: 0.5, bone: bn });
      [[1, 0.1, 0], [-1, 0.1, 0], [0, 0.2, 1], [0, 0.2, -1], [0.6, 0.9, 0.3], [-0.6, 0.9, 0.3], [0.7, -0.5, 0.7], [-0.7, -0.5, 0.7], [0, 0.95, -0.45]].forEach((d, i) => { d = unit(d); m.ell([C[0] + d[0] * 0.038, C[1] + d[1] * 0.034, C[2] + d[2] * 0.038], [0.03, 0.03, 0.03], { nu: 10, nv: 7, col: cs[i % 5], kind: 0.5, bone: bn }); });
    },
    per: { cheer: 7, lose: 7, idle: 7, energy: 1.05, smile: 0.07, smirk: 0, hit: 1, boost: 2 },
  },
};

// 앉은 자세에서 몸끼리 드리우는 부드러운 그늘
function bakeShade(m, D) {
  const b = D.b || 1, S = [[0, 0.69, 0, 0.225], [0, 0.32, 0.01, 0.125 * b], [0, 0.11, 0.01, 0.135 * b]]; for (const s of [-1, 1]) S.push([s * 0.095 * b, 0.115, -0.14, 0.06], [s * 0.1 * b, 0.06, -0.31, 0.048], [s * 0.17, 0.288, -0.335, 0.035], [s * 0.19 * b, 0.3, -0.05, 0.042]);
  const { P, N, C, skin } = m;
  for (let i = 0; i < P.length / 3; i++) {
    let o = 0; const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
    for (const s of S) { const dx = s[0] - x, dy = s[1] - y, dz = s[2] - z, l = hypot(dx, dy, dz); if (l < s[3] * 1.18) continue; const c = (N[i * 3] * dx + N[i * 3 + 1] * dy + N[i * 3 + 2] * dz) / l; if (c > 0) o += c * (s[3] * s[3]) / (l * l); }
    const a = 1 - 0.62 * min(1, o * 1.25), sk = skin[i]; C[i * 3] *= sk ? mixn(a, 1, 0.35) : a; C[i * 3 + 1] *= sk ? a * 0.98 : mixn(a, 1, 0.05); C[i * 3 + 2] *= mixn(a, 1, sk ? 0 : 0.14);
  }
}
const built = new Map();
// 캐릭터 모양 (한 번만 만들어 함께 씀): { geo, J, D }
export function charShape(id) {
  const D = DEF[id] || DEF.c01; id = DEF[id] ? id : 'c01';
  if (!built.has(id)) {
    const m = new Mold(), J = bindOf(D.b || 1); (D.sway || []).forEach((s, i) => { J[SW + i] = s.at; });
    head(m, D); D.build(m); body(m, D, J); bakeShade(m, D);
    const g = new THREE.BufferGeometry(), n = m.P.length / 3, top = k => k === HEA || k >= SW && (D.sway[k - SW].from ?? HEA) === HEA; for (let i = 0; i < n; i++) if (top(m.B[i * 4])) m.P[i * 3 + 1] -= DROP; (D.sway || []).forEach((s, i) => { if (top(SW + i)) J[SW + i] = [s.at[0], s.at[1] - DROP, s.at[2]]; });
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(m.P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(m.N), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(m.C), 3)); g.setAttribute('kind', new THREE.BufferAttribute(new Float32Array(m.K), 1));
    g.setAttribute('bn', new THREE.BufferAttribute(new Uint8Array(m.B), 4)); g.setAttribute('fc', new THREE.BufferAttribute(new Int16Array(m.F), 2, true));
    g.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(m.I) : new Uint32Array(m.I), 1)); g.computeBoundingBox(); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.45, -0.1), 0.85); g.userData.cached = true;
    built.set(id, { geo: g, J, D });
  }
  return built.get(id);
}

// 달릴 때 쓰는 가벼운 모양 (삼각형 9천 개 아래). 꼭짓점은 함께 쓰고 삼각형 목록만 줄임
export function charLight(id) {
  const s = charShape(id); if (!s.light) { s.light = s.geo; for (let e = 0.0006; e < 0.006 && s.light.index.count > 27000; e *= 1.35) s.light = lighter(s.geo, e); } return s.light;
}

// ---------------------------------------------------------------- 재질: toonMat 에 뼈 움직임과 그린 얼굴을 더함
const VH = `attribute vec4 bn; attribute vec2 fc; uniform vec4 uB[${MAX_BONES * 3}]; varying vec2 vFc; varying float vFl;
vec3 bkB(vec4 p, float b) { int i = int(b + .5) * 3; return vec3(dot(uB[i], p), dot(uB[i + 1], p), dot(uB[i + 2], p)); }
vec3 bkV(vec4 p) { vec3 a = bkB(p, bn.x); return bn.z < .5 ? a : mix(a, bkB(p, bn.y), bn.z / 255.); }`;
const FH = `varying vec2 vFc; varying float vFl; uniform vec4 uE0, uE1, uE2, uE3, uE4, uFs, uFt; uniform vec3 uIr, uIr2, uLash, uBrow, uLip;
float bkS(float d, float w) { return 1. - smoothstep(-w, w, d); }
// uE0 눈꺼풀 왼·오, 아래 눈꺼풀, 찡그림 · uE1 시선, 눈동자 크기, 모양(1 빙글 2 질끈) · uE2 눈썹 높이·각도·짝짝이, 볼 · uE3 입 너비·벌림·웃음·이 악물기 · uE4 입 쏠림·혀, 시간
vec3 bkFace(vec3 c, vec2 p, float px, inout float gk) {
  vec3 skin = c;
  // 볼
  vec2 bq = vec2(abs(p.x) - .62, p.y + .25); c = mix(c, c * vec3(1.06, .62, .58), uFt.z * (.55 + uE2.w) * exp(-dot(bq, bq * vec2(28., 52.))));
  if (uFt.w > .5) for (int i = 0; i < 3; i++) { vec2 f = vec2(abs(p.x) - .5 - .085 * float(i), p.y + .2 + .035 * mod(float(i), 2.)); c = mix(c, skin * vec3(.74, .55, .45), .7 * bkS(length(f) - .012, px)); }
  float s = p.x < 0. ? -1. : 1., lu = s < 0. ? uE0.x : uE0.y;
  // 눈
  vec2 q = vec2(p.x * s - uFs.x, p.y + .02); q.y -= q.x * uFs.w; vec2 e = q / uFs.yz; float ew = px / uFs.z;
  if (abs(e.x) < 1.75 && abs(e.y) < 1.9) {
    if (uE1.w > 1.5) { float d = abs(abs(e.y + .05) - (e.x + .75) * .52) - .13; d = max(d, abs(e.x) - .8); c = mix(c, uLash, bkS(d, ew * 1.3)); }
    else {
      float d1 = pow(pow(abs(e.x), 2.25) + pow(abs(e.y), 2.25), .4444) - 1., xx = e.x * e.x;
      float low = max(mix(-1.35, .12, uE0.z), mix(-.42, -1.35, smoothstep(0., .4, lu))) - xx * (.1 + .38 * uE0.z), lid = mix(low + .0, 1.3, lu) - xx * .2 * lu + uE0.w * e.x;
      float d = max(d1, max(e.y - lid, low - e.y));
      c *= 1. - .1 * bkS(d1 - .3, .12); c = mix(c, skin * vec3(.8, .68, .66), .5 * bkS(abs(d1 - .27) - .02, .05) * smoothstep(.1, .6, e.y));       // 눈두덩과 쌍꺼풀
      c = mix(c, skin * vec3(.93, .84, .82), bkS(d1, ew) * step(lid, e.y));
      vec3 w = vec3(.93, .94, .97) * mix(.66, 1., smoothstep(0., .5, min(lid, .95 - xx * .5) - e.y)); vec2 ic = e * vec2(uFs.y / uFs.z, 1.); 
      if (uE1.w > .5) { float r = length(ic), a = atan(ic.y, ic.x * s); w = mix(w, uLash, bkS(.1 - sin(a + r * 13. - uE4.w * 9.) * .6, .25) * bkS(r - .8, .05)); }
      else {
        ic -= vec2(uE1.x * s * .3, uE1.y * .32 - .04); float r = length(ic) / .7; vec3 ir = mix(uIr2, uIr, smoothstep(-.55, .5, ic.y)); ir = mix(ir, uIr * .45, smoothstep(.78, .98, r));
        ir += uIr2 * .35 * bkS(abs(r - .62) - .1, .12) * smoothstep(.1, -.5, ic.y); ir = mix(ir, vec3(.018, .014, .03), bkS(r - .47 * uE1.z, ew * 1.6 + .02)); w = mix(w, ir, bkS(r - 1., ew * 1.6));
        vec2 h = vec2(ic.x * s, ic.y); w = mix(w, vec3(1.25), bkS(length(h - vec2(-.24, .3)) - .17, ew + .02)); w = mix(w, vec3(1.), .7 * bkS(length(h - vec2(.24, -.3)) - .085, ew + .02));
      }
      float m = bkS(d, ew); c = mix(c, w, m); gk = mix(gk, .5, step(.5, m));
      float top = 1. - smoothstep(.06, .62, min(lid, .98 - xx * .45) - e.y), th = mix(.02, .17, top) + (1. - min(1., lu * 2.5)) * .05 + uFt.y * .13 * smoothstep(.35, 1.05, e.x) * top;
      c = mix(c, mix(skin * vec3(.5, .34, .34), uLash, max(top, 1. - smoothstep(.1, .4, lu))), bkS(d - th, ew) * (1. - m));
    }
  }
  // 눈썹
  vec2 b = vec2(p.x * s - uFs.x * 1.03, p.y - uFt.x - uE2.x - uE2.z * s * .05); float bx = b.x / .185, by = uE2.y * b.x - bx * bx * .03;
  c = mix(c, uBrow, bkS(max(abs(b.y - by) - uE4.z * (1. - .55 * smoothstep(-.5, 1., bx)) * sqrt(max(0., 1. - bx * bx * bx * bx)), abs(bx) - 1.), px));
  // 입
  vec2 m = vec2(p.x - uE4.x * .05, p.y + .445); float mx = m.x / uE3.x;
  if (abs(mx) < 1.3 && abs(m.y) < .4) {
    float k = min(1.1, mx * mx), y0 = uE3.z * (k * 1.25 - .35) + uE4.x * mx * .028, ar = sqrt(max(0., 1. - k)), yu = y0 + uE3.y * .32 * ar, yl = y0 - uE3.y * mix(ar, 1. - k * k, .45);
    float sl = uE3.z * 2.5 * mx / uE3.x, d = max(m.y - yu, yl - m.y); d = d > 0. ? d / sqrt(1. + sl * sl) : d; d = max(d, (abs(mx) - 1.) * uE3.x); float hh = max(.0001, yu - yl), v = (yu - m.y) / hh;
    vec3 in_ = vec3(.2, .03, .04); in_ = mix(in_, vec3(.78, .27, .28), uE4.y * bkS(length(vec2(mx * .75, (m.y - yl) / max(.02, uE3.y) * .8)) - .5, .06));
    float tooth = max(uE3.w, step(.05, uE3.y) * bkS(v - .05 / (uE3.y + .1), .05)); vec3 tc = vec3(.94, .93, .9); tc *= 1. - .3 * uE3.w * bkS(abs(fract(m.x / .052 + .5) - .5) * .052 - .002, px) - .35 * uE3.w * bkS(abs(v - .52) * hh - .0025, px);
    in_ = mix(in_, tc, tooth); c = mix(c, uLip, bkS(d - .0135, px)); c = mix(c, in_, bkS(d + .003, px));
  }
  return c;
}`;
function addBones(sh) {
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + VH).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = bkV(vec4(normal, 0.));').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = bkV(vec4(position, 1.)); vFc = fc * 3.2; vFl = bn.w;');
}
// 카트 한 대(또는 캐릭터 하나)의 재질과 값. U.uB = 뼈마다 3x4 행렬
export function charMaterial(id) {
  const D = (DEF[id] || DEF.c01).face, base = toonMat(), col = h => ({ value: new THREE.Color(h) }), v4 = (...a) => ({ value: new THREE.Vector4(...a) });
  const U = { uB: { value: new Float32Array(MAX_BONES * 12) }, uE0: v4(0.85, 0.85, 0, 0), uE1: v4(0, 0, 1, 0), uE2: v4(0, 0, 0, 0), uE3: v4(0.13, 0, 0.05, 0), uE4: v4(0, 0, D.bt, 0), uFs: v4(D.sp, D.w, D.h, D.cant), uFt: v4(D.br, D.wing || 0, D.bl, D.fr || 0), uIr: col(D.iris), uIr2: col(D.iris2), uLash: col(D.lash), uBrow: col(D.brow), uLip: col(D.lip) };
  for (let b = 0; b < MAX_BONES; b++) U.uB.value[b * 12] = U.uB.value[b * 12 + 5] = U.uB.value[b * 12 + 10] = 1;
  const m = base.clone(); m.name = ''; m.userData = {};
  m.onBeforeCompile = (sh, r) => {
    base.onBeforeCompile(sh, r); Object.assign(sh.uniforms, U); addBones(sh);
    // 눈동자만 젖은 듯 반짝이게: 재질 종류를 조각마다 바꿈
    let f = sh.fragmentShader.replace(/\bvKind\b/g, 'gKind').replace(/varying float gKind;/, 'varying float vKind; float gKind;');
    sh.fragmentShader = f.replace('void main() {', FH + '\nvoid main() {\ngKind = vKind;').replace('#include <color_fragment>', '#include <color_fragment>\nvec2 bkw = fwidth(vFc); if (vFl > .5 && abs(vFc.x) < 1.3) diffuseColor.rgb = bkFace(diffuseColor.rgb, vFc, min(.2, max(bkw.x, bkw.y) * .75 + .0012), gKind);');
  };
  m.customProgramCacheKey = () => base.customProgramCacheKey() + 'bkchar1';
  const depth = new THREE.MeshDepthMaterial(); depth.onBeforeCompile = sh => { Object.assign(sh.uniforms, U); addBones(sh); }; depth.customProgramCacheKey = () => 'bkchardepth';
  return { mat: m, depth, U };
}

// ---------------------------------------------------------------- 자세
const Vec = () => new THREE.Vector3(), Qua = () => new THREE.Quaternion();
const a = Vec(), b = Vec(), c = Vec(), d = Vec(), e = Vec(), n = Vec(), g = Vec(), w = Vec(), q0 = Qua(), eu = new THREE.Euler();
// 기준틀 9개 수 (열: 방향, 옆, 둘의 외적)
function frame(o, d, s) { const l = 1 / (d.length() || 1), x = d.x * l, y = d.y * l, z = d.z * l; let k = s.x * x + s.y * y + s.z * z, u = s.x - x * k, v = s.y - y * k, t = s.z - z * k; k = 1 / (hypot(u, v, t) || 1); u *= k; v *= k; t *= k; o[0] = x; o[3] = y; o[6] = z; o[1] = u; o[4] = v; o[7] = t; o[2] = y * t - z * v; o[5] = z * u - x * t; o[8] = x * v - y * u; return o; }
function rel(R, A, B) { for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) R[i * 3 + j] = A[i * 3] * B[j * 3] + A[i * 3 + 1] * B[j * 3 + 1] + A[i * 3 + 2] * B[j * 3 + 2]; return R; }   // A · Bᵀ
const fromQ = (R, q) => { const { x, y, z, w } = q; R[0] = 1 - 2 * (y * y + z * z); R[1] = 2 * (x * y - z * w); R[2] = 2 * (x * z + y * w); R[3] = 2 * (x * y + z * w); R[4] = 1 - 2 * (x * x + z * z); R[5] = 2 * (y * z - x * w); R[6] = 2 * (x * z - y * w); R[7] = 2 * (y * z + x * w); R[8] = 1 - 2 * (x * x + y * y); return R; };
// 손 기준 세로축(엄지 쪽)으로 t 만큼 돌린 틀
function bend(B, R, t) { const co = cos(t), sn = sin(t); for (let r = 0; r < 3; r++) { const x = R[r * 3], z = R[r * 3 + 2]; B[r * 3] = x * co + z * sn; B[r * 3 + 1] = R[r * 3 + 1]; B[r * 3 + 2] = -x * sn + z * co; } }
const F1 = new Float32Array(9), R9 = new Float32Array(9);

// 표정 값 순서
const LU = 0, LL = 1, GX = 2, GY = 3, PU = 4, ST = 5, BY = 6, BA = 7, BS = 8, MW = 9, MO = 10, MC = 11, GR = 12, MX = 13, TG = 14, SQ = 15, BL = 16, NF = 17;
// 자세 값 순서: 몸통 숙임·기울임·돌림, 머리 숙임·기울임·돌림, 들썩, 손(오·왼) 놓음·밖·위·앞·펼침, 다리 들기·벌림·버둥
const TP = 0, TR = 1, TY = 2, HP = 3, HR_ = 4, HY = 5, UP = 6, RW = 7, RO = 8, RU = 9, RF = 10, RH = 11, LW = 12, LO = 13, LF_U = 14, LF = 15, LH = 16, LG = 17, LS = 18, LK = 19, NP = 20;
const EX = {      // 표정 묶음 [값 자리, 값, …]
  focus: [LU, 0.74, BA, 0.16, MC, 0.02], drift: [LU, 0.66, LL, 0.28, BA, 0.55, BY, -0.05, MW, 0.145, MO, 0.085, MC, -0.005, GR, 1, SQ, 0.14],
  driftGrin: [LU, 0.7, LL, 0.34, BA, 0.45, BY, -0.03, MW, 0.155, MO, 0.085, MC, 0.085, GR, 1, MX, 0.8, SQ, 0.1], driftCalm: [LU, 0.58, BA, 0.26, BY, -0.03, MW, 0.1, MC, 0.0, MX, 0.5, SQ, 0.08],
  wow: [LU, 1.12, PU, 0.7, BY, 0.1, BA, -0.12, MW, 0.1, MO, 0.19, MC, 0.0, TG, 0.8], joy: [LU, 1, LL, 0.3, BY, 0.07, MW, 0.17, MO, 0.18, MC, 0.085, TG, 1, BL, 0.3], whee: [LU, 0.05, LL, 0.8, BY, 0.09, MW, 0.16, MO, 0.17, MC, 0.08, TG, 1, BL, 0.4],
  cool: [LU, 0.9, PU, 0.85, BY, 0.07, BS, 0.5, MW, 0.1, MC, 0.05, MX, 0.9], brace: [LU, 1, BY, 0.03, BA, 0.3, MW, 0.15, MO, 0.1, MC, -0.02, GR, 1],
  throw_: [LU, 0.85, BA, 0.45, MW, 0.14, MO, 0.13, MC, 0.05, TG, 0.6, BY, 0.0], spin: [LU, 1.05, ST, 1, BY, 0.07, BA, -0.35, MW, 0.13, MO, 0.11, MC, -0.05, TG, 0.6], ouch: [ST, 2, BA, 0.2, BY, 0.02, MW, 0.14, MO, 0.13, MC, -0.04, GR, 0.9],
  bubble: [LU, 1.1, PU, 0.62, BY, 0.1, BA, -0.4, MW, 0.11, MO, 0.08, MC, -0.05], air: [LU, 1.08, PU, 0.8, BY, 0.09, MW, 0.12, MO, 0.13, MC, 0.04, TG, 0.7],
  smirk: [LU, 0.64, LL, 0.3, BS, 0.9, BY, 0.03, MW, 0.13, MC, 0.075, MX, 1.3, SQ, 0.06], giggle: [LU, 0.05, LL, 0.8, BY, 0.06, MW, 0.14, MO, 0.07, MC, 0.085, BL, 0.3], annoyed: [LU, 0.62, LL, 0.15, BA, 0.55, BY, -0.05, MW, 0.1, MC, -0.055, MX, -0.6, SQ, 0.12], pout: [LU, 0.8, BA, 0.35, BY, -0.01, MW, 0.07, MC, -0.05, MO, 0.0, BL, 0.5],
  win: [LU, 0.05, LL, 0.85, BY, 0.09, MW, 0.18, MO, 0.2, MC, 0.09, TG, 1, BL, 0.4], winCool: [LU, 0.5, LL, 0.35, BS, 0.5, MW, 0.13, MC, 0.085, MX, 0.5], winRoar: [LU, 0.95, BA, 0.4, MW, 0.18, MO, 0.24, MC, 0.05, TG, 1],
  sad: [LU, 0.55, GY, -0.5, BY, 0.04, BA, -0.55, MW, 0.1, MC, -0.07], cry: [LU, 0.06, BY, 0.07, BA, -0.6, MW, 0.14, MO, 0.13, MC, -0.085, TG, 0.8, BL, 0.3], flat: [LU, 0.36, GY, -0.3, BA, -0.05, MW, 0.1, MC, -0.02], rage: [LU, 0.8, BA, 0.7, BY, -0.05, MW, 0.15, MO, 0.11, MC, -0.05, GR, 1],
};
export class Rig {
  // hold: { bike, c 핸들 가운데, ax 도는 축(운전자 쪽), r 반지름, half 손잡이 너비, seat 방석, feet [x, y, z] 발목 자리 }
  constructor(id, hold, U, at = 0) {       // at: 뼈 번호 시작
    const S = charShape(id); this.S = S; this.J = S.J; this.D = S.D; this.per = S.D.per; this.hold = hold; this.U = U; this.out = U.uB.value; this.at = at;
    this.q = [...Array(5)].map(Qua); this.p = [...Array(5)].map(Vec); this.sq = [Qua(), Qua(), Qua()]; this.sp = [Vec(), Vec(), Vec()];
    this.headM = new THREE.Matrix4(); this.pre = null;           // pre: 차체 움직임(3x4), 카트와 한 덩어리일 때만
    this.T = new Float32Array(NP); this.V = new Float32Array(NP); this.Ft = new Float32Array(NF); this.Fv = new Float32Array(NF);
    this.st = { dr: 0, bo: 0, br: 0, ai: 0, hi: 0, bu: 0, wi: 0, lo: 0, id: 0, re: 0, it: 0, pa: 0, pd: 1, lk: 0, lat: 0, lon: 0, boT: 9 };
    this.sw = new Float32Array(12); this.t = (id.charCodeAt(2) * 1.7) % 9 + Math.random() * 6; this.blink = 1 + Math.random() * 2; this.bt = 0; this.gl = { t: 1, y: 0, p: 0 }; this.li = null; this.lp = 0; this.was = new Float32Array(3); this.bob = Vec();
    const J = S.J, v = (o, i) => o.fromArray(J[i]);
    // 팔다리 길이와 기본 방향
    this.len = new Float32Array(8); this.B0 = [];
    for (const i of [0, 1]) for (const [k, A, M, E] of [[0, UA, FA, HA], [1, TH, SH, FO]]) { v(a, A + i); v(b, M + i); v(c, E + i); const o = i * 4 + k * 2; this.len[o] = a.distanceTo(b); this.len[o + 1] = b.distanceTo(c); n.crossVectors(d.subVectors(c, a), e.subVectors(b, a)).normalize(); this.B0[o] = frame(new Float32Array(9), d.subVectors(b, a), n); this.B0[o + 1] = frame(new Float32Array(9), d.subVectors(c, b), n); }
    this.H0 = frame(new Float32Array(9), d.set(0, 0, 1), e.set(0, 1, 0)); this.grip = [GRIP(1), GRIP(-1)]; this.wr = [0, 1].map(i => v(Vec(), HA + i).sub(a.fromArray(this.grip[i])));
    this.fit(); this.JB = J; this.Fv.set(this.baseFace()); this.step(0, {}); this.V.set(this.T); this.solve();
  }
  // 모양을 좌석 자리로 옮겨 구웠을 때 뼈 기준도 같이 옮김
  shift() { const r = this.root; this.JB = this.J.map(j => [j[0] + r.x, j[1] + r.y, j[2] + r.z]); return r; }
  baseFace() { const f = this.Ft, P = this.per; f.fill(0); f[LU] = 0.86; f[PU] = 1; f[MW] = 0.145; f[MC] = P.smile * 0.8; return f; }
  // 카트마다 다른 좌석·핸들에 맞춰 앉는 자리와 숙임을 정함
  fit() {
    const h = this.hold, J = this.J; this.root = Vec().copy(h.seat); this.lean = 0;
    const arm = this.len[0] + this.len[1], need = k => { const s = sin(k), co = cos(k), y = J[UA][1] - J[PEL][1], z = J[UA][2] - J[PEL][2]; this.gripPos(b, 0, 0, null); a.set(J[UA][0], h.seat.y + J[PEL][1] + y * co, this.root.z + J[PEL][2] - y * s + z); return a.distanceTo(b) - 0.05; };
    this.root.z -= 0.03; for (let i = 0; i < 40 && need(this.lean) > arm * 0.9; i++) { if (!h.bike && this.root.z > h.seat.z - 0.07) this.root.z -= 0.005; this.lean += 0.02; }
    while (need(this.lean) < arm * 0.72 && this.root.z < h.seat.z + 0.04) this.root.z += 0.005;
  }
  // i 번 손이 잡는 자리 (핸들을 th 만큼 돌렸을 때). W 를 주면 손 방향도
  gripPos(o, i, th, W) {
    const h = this.hold, s = i ? -1 : 1, A = h.ax;
    if (h.bike) { o.set(s * h.half, h.gy || 0, h.gz || 0).applyAxisAngle(A, -th).add(h.c); if (W) { W[0].set(s * 0.12, 0.34, 1).applyAxisAngle(A, -th); W[1].set(-s, 0, 0).applyAxisAngle(A, -th); } return o; }
    // 9시 15분 조금 위를 잡음
    const al = (s > 0 ? 0.22 : PI - 0.22) - th, x = cos(al), y = sin(al); g.crossVectors(A, a.set(1, 0, 0)).normalize(); o.copy(h.c).addScaledVector(g, y * h.r); o.x += x * h.r;
    if (W) { W[0].copy(A).multiplyScalar(0.95); W[0].x += x * 0.3; W[0].addScaledVector(g, y * 0.3 - 0.18); W[1].copy(g).multiplyScalar(s * x); W[1].x += -s * y; }
    return o;
  }
  mix(k, v, w) { this.T[k] += (v - this.T[k]) * w; }
  face(list, w) { if (w > 0.004) for (let i = 0; i < list.length; i += 2) this.Ft[list[i]] += (list[i + 1] - this.Ft[list[i]]) * w; }
  arm(i, w, o, u, f, op = 0) { const k = i ? LW : RW; this.mix(k, 1, w); const t = this.T; if (w > 0.01) { t[k + 1] = o; t[k + 2] = u; t[k + 3] = f; this.mix(k + 4, op, w); } }
  // s: speed steer drift boost accel air hit bubble win lose item passed look lat lon
  step(dt, s) {
    const S = this.st, P = this.per, T = this.T, t = this.t += dt, r = (v, k) => { const q = 1 - exp(-dt * k); return v * q; }, en = P.energy, v = s.speed || 0, sp = min(1, abs(v) / 40), z = this.sz || 0;
    const go = (k, tg, sp) => { S[k] += r(tg - S[k], tg > S[k] ? sp : sp * 0.7); };
    const bub = !!s.bubble, hit = !!s.hit && !bub; if (s.boost && !this.was[0]) S.boT = 0; this.was[0] = s.boost ? 1 : 0; S.boT += dt;
    go('dr', s.drift || 0, 9); go('bo', s.boost ? 1 : 0, 9); go('br', (s.accel || 0) < 0 && v > 4 ? 1 : 0, 9); go('ai', s.air ? 1 : 0, 10); go('hi', hit ? 1 : 0, 14); go('bu', bub ? 1 : 0, 9); go('wi', s.win ? 1 : 0, 7); go('lo', s.lose && !s.win ? 1 : 0, 5);
    go('id', abs(v) < 1.5 && !s.win && !s.lose && !hit ? 1 : 0, 5); go('re', abs(v) < 1.5 && (s.accel || 0) > 0 ? 1 : 0, 9); go('lk', clamp(s.look || 0, -1, 1), 7); go('lat', clamp(s.lat || 0, -1.3, 1.3), 8); go('lon', clamp(s.lon || 0, -1.3, 1.3), 7);
    if (s.item && s.item !== this.li) { S.it = 0.62; this.ik = typeof s.item === 'string' ? s.item : 'missile'; } this.li = s.item || null; if (S.it > 0) S.it -= dt;
    if (s.passed && s.passed !== this.lp) { S.pa = 1.25; S.pd = s.passed > 0 ? 1 : -1; S.ps = s.look ? Math.sign(s.look) : s.passed > 0 ? (Math.random() < 0.5 ? 1 : -1) : 0; } this.lp = s.passed || 0; if (S.pa > 0) S.pa -= dt;
    const st = s.steer || 0, dr = S.dr, ad = abs(dr), W = S.wi, L = S.lo * (1 - W), HI = S.hi, BU = S.bu, calm = (1 - W) * (1 - L) * (1 - HI) * (1 - BU), I = S.id * calm;
    // ---- 기본 운전
    T.fill(0); const F = this.baseFace();
    T[TP] = 0.03 + sp * 0.05 - S.lon * 0.07 + S.br * 0.1; T[TR] = st * 0.13 * (0.4 + sp) - S.lat * 0.07; T[TY] = st * 0.05; T[HP] = -0.02 - T[TP] * 0.55; T[HY] = st * 0.34; T[HR_] = -T[TR] * 0.45 + st * 0.06;
    T[UP] = sin(t * 1.9 * (0.7 + en * 0.3)) * 0.0022; T[TP] += sin(t * 1.9 * (0.7 + en * 0.3)) * 0.008;      // 숨쉬기
    F[GX] = st * 0.75; this.face(EX.focus, sp * 0.8 * (1 - ad));
    if (S.br > 0.01) { this.face(EX.brace, S.br * 0.6 * (1 - ad)); T[HP] -= S.br * 0.05; }
    // ---- 드리프트: 안쪽으로 몸을 던지고 머리는 수평, 시선은 코너 안
    if (ad > 0.01) { this.mix(TR, dr * 0.3, ad); this.mix(TP, 0.12, ad); this.mix(HR_, -dr * 0.1, ad); this.mix(HY, dr * 0.5, ad); this.mix(TY, dr * 0.16, ad); this.mix(HP, -0.06, ad); F[GX] = mixn(F[GX], dr * 0.9, ad); this.face(P.cheer === 3 ? EX.driftCalm : P.smirk >= 1 ? EX.driftGrin : EX.drift, ad); T[LG] = ad * 0.1; }
    // ---- 부스터: 먼저 뒤로 젖혀졌다가 앞으로 숙임
    if (S.bo > 0.01) { const k = ss(0.14, 0.5, S.boT), B = S.bo; this.mix(TP, mixn(-0.24, 0.17, k), B); this.mix(HP, mixn(-0.14, -0.1, k), B); T[UP] += B * 0.003 * sin(t * 47); this.face([EX.wow, EX.joy, EX.whee, EX.cool, EX.brace][P.boost], B * (1 - ad * 0.3)); if (k < 1) this.face(EX.wow, B * (1 - k)); }
    // ---- 공중: 엉덩이가 뜨고 다리가 들림
    if (S.ai > 0.01) { const A = S.ai * (1 - HI) * (1 - BU); T[UP] += A * 0.035; T[LG] = max(T[LG], A * 0.85); T[LS] = A * 0.35; this.mix(TP, 0.07, A); this.mix(HP, 0.1, A); this.face(EX.air, A); if (P.cheer === 1 || P.cheer === 4) this.arm(1, A * calm, 0.34, 0.3, 0.06, 1); }
    // ---- 옆 카트 보기 · 추월 · 추월당함
    if (abs(S.lk) > 0.02 && calm > 0.3) { const k = S.lk * (1 - ad * 0.7) * (1 - S.bo * 0.6); T[HY] += k * 0.55; F[GX] += k * 0.8; }
    if (S.pa > 0) { const k = ss(0, 0.2, S.pa) * ss(1.25, 1.08, S.pa) * calm, d = S.ps || 0; T[HY] += d * 0.62 * k; F[GX] += d * 0.6 * k; if (S.pd > 0) { this.face(P.smirk > 0.2 ? EX.smirk : EX.giggle, k); T[HR_] += d * 0.12 * k; if (P.smirk >= 1 && P.cheer === 0) this.arm(d > 0 ? 0 : 1, k, 0.27, 0.2, 0.18, 1); if (P.cheer === 4 || P.cheer === 2) this.arm(d > 0 ? 0 : 1, k, 0.33, 0.27 + sin(t * 15) * 0.03, 0.1, 1); } else { this.face(P.energy > 1 || P.smirk ? EX.annoyed : EX.pout, k); T[HP] += 0.06 * k; T[TP] += 0.07 * k; T[HR_] += sin(t * 20) * 0.025 * k; } }
    // ---- 아이템: 감아올렸다 던지기 / 뒤로 떨구기 / 치켜들기
    if (S.it > 0 && calm > 0.2) {
      const u = 1 - S.it / 0.62, k = ss(0, 0.14, u) * ss(1, 0.8, u) * calm, i = P.cheer % 2, back = this.ik === 'peel' || this.ik === 'mine' || this.ik === 'fog', up = this.ik === 'shield' || this.ik === 'atp' || this.ik === 'magnet' || this.ik === 'shock', f = ss(0.32, 0.55, u), sd = i ? -1 : 1;
      if (up) { this.arm(i, k, 0.3, mixn(0.2, 0.36, f), mixn(0.2, 0.04, f), f); T[TP] -= 0.08 * k; } else if (back) { this.arm(i, k, mixn(0.3, 0.37, f), mixn(0.24, 0.02, f), mixn(0.1, -0.16, f), f); T[HY] += sd * 0.7 * k; T[TY] += sd * 0.2 * k; F[GX] = sd * k; }
      else { this.arm(i, k, mixn(0.33, 0.17, f), mixn(0.31, 0.16, f), mixn(-0.1, 0.33, f), f); T[TY] += sd * mixn(0.24, -0.26, f) * k; T[TP] += mixn(-0.1, 0.17, f) * k; }
      this.face(EX.throw_, k);
    }
    // ---- 출발 대기: 둘레 보기, 시동 떨림, 저마다의 버릇
    if (I > 0.02) {
      const G = this.gl; G.t -= dt * (0.6 + en * 0.4); if (G.t < 0) { G.t = 0.7 + Math.random() * 1.9; G.y = Math.random() < 0.4 ? 0 : (Math.random() - 0.5) * 1.5; G.p = (Math.random() - 0.5) * 0.16; }
      T[HY] += G.y * 0.62 * I; F[GX] += G.y * 0.9 * I; T[HP] += G.p * I; T[HR_] += G.y * 0.1 * I; const re = S.re * I; T[UP] += re * 0.0035 * sin(t * 61); T[TP] += re * 0.07; this.face(EX.focus, re * 0.6);
      const cy = (t * 0.17 + P.idle * 0.13) % 1, k = I * (1 - S.re * 0.6) * ss(0.62, 0.68, cy) * ss(0.95, 0.88, cy), m = t * 6;
      if (k > 0.01) switch (P.idle) {
        case 0: this.arm(0, k, 0.235, 0.13, 0.27, 0); T[HY] += 0.25 * k; this.face(EX.smirk, k); break;                                   // 엄지 척
        case 1: T[UP] += abs(sin(m)) * 0.03 * k; T[HR_] += sin(m) * 0.1 * k; this.face(EX.joy, k); break;                                  // 들썩들썩
        case 2: this.arm(1, k, 0.34, 0.29, 0.1, 1); T[LO] += sin(m * 1.3) * 0.045; T[HR_] -= 0.13 * k; this.face(EX.giggle, k); break;       // 손 흔들기
        case 3: this.arm(0, k, 0.155, 0.33, 0.235, 0.4); T[HP] += 0.07 * k; this.face(EX.flat, k * 0.5); break;                               // 헬멧 고쳐 쓰기
        case 4: this.arm(0, k, 0.3, 0.32 + sin(m * 1.6) * 0.03, 0.05, 0); T[TP] -= 0.05 * k; this.face(EX.joy, k); break;                       // 불끈
        case 5: T[HP] += abs(sin(m * 2)) * 0.1 * k; this.arm(1, k, 0.17, 0.02 + abs(sin(m * 2)) * 0.035, 0.34, 0.7); this.face(EX.cool, k); break;            // 핸들 두드리기
        case 6: T[HR_] += sin(m * 0.5) * 0.24 * k; T[HP] += 0.05 * k; this.face(EX.flat, k * 0.6); break;                                    // 목 풀기
        case 7: T[HR_] += 0.26 * sin(m * 0.35) * k; this.arm(1, k, 0.15, 0.21, 0.24, 0.5); F[GY] = 0.6 * k; break;                                // 턱 괴기
      }
    }
    // ---- 맞음: 몸이 휘둘리고 팔다리가 버둥, 눈이 빙글
    if (HI > 0.01) { const m = t * 17; this.mix(TP, sin(m * 0.7) * 0.2, HI); this.mix(TR, sin(m * 0.55 + 1) * 0.28, HI); this.mix(HR_, sin(m * 0.62) * 0.34, HI); this.mix(HP, cos(m * 0.5) * 0.16, HI); this.mix(HY, sin(m * 0.43) * 0.4, HI); this.arm(0, HI, 0.34 + sin(m) * 0.03, 0.24 + sin(m * 1.1) * 0.13, 0.06 + cos(m) * 0.13, 1); this.arm(1, HI, 0.34 + cos(m) * 0.03, 0.24 + cos(m * 1.2) * 0.13, 0.06 + sin(m) * 0.13, 1); T[LG] = max(T[LG], HI * (0.5 + 0.3 * sin(m))); T[LS] = HI * 0.5; T[LK] = HI; this.face(P.hit === 2 && (t * 0.9) % 1 < 0.45 ? EX.ouch : EX.spin, HI); F[GX] *= 1 - HI; }
    // ---- 거품: 둥실 떠서 벽을 밀며 버둥
    if (BU > 0.01) { const m = t * 5; T[UP] += BU * (0.05 + sin(t * 2.2) * 0.02); this.mix(TR, sin(t * 1.7) * 0.16, BU); this.mix(TP, -0.05 + sin(t * 1.3) * 0.08, BU); this.mix(HR_, sin(t * 1.7 + 0.8) * 0.2, BU); this.mix(HY, sin(t * 1.1) * 0.55, BU); this.mix(HP, -0.1, BU); this.arm(0, BU, 0.25, 0.22 + sin(m) * 0.06, 0.24 + cos(m) * 0.07, 1); this.arm(1, BU, 0.25, 0.22 - sin(m) * 0.06, 0.24 - cos(m) * 0.07, 1); T[LG] = max(T[LG], BU * 0.8); T[LS] = BU * 0.5; T[LK] = BU * 0.7; this.face(EX.bubble, BU); F[GX] = sin(t * 2.3) * 0.7 * BU; }
    // ---- 승리: 저마다 다른 몸짓
    if (W > 0.01) { const m = t * 8, b = abs(sin(m * 0.62)); T[HY] *= 1 - W; F[GX] *= 1 - W; this.mix(HP, -0.1, W); this.mix(TP, -0.05, W); let fc = EX.win;
      switch (P.cheer) {
        case 0: this.arm(0, W, 0.3, 0.3 + sin(m) * 0.08, 0.03 + cos(m) * 0.05, 0); this.mix(TR, 0.12 + sin(m) * 0.04, W); this.mix(HR_, -0.14, W); fc = (t * 0.4) % 1 < 0.5 ? EX.joy : EX.winCool; break;     // 한 손 어퍼컷
        case 1: this.arm(0, W, 0.345, 0.3 + b * 0.06, 0.02, 1); this.arm(1, W, 0.345, 0.3 + b * 0.06, 0.02, 1); T[UP] += W * b * 0.05; T[LG] = W * b * 0.5; break;                                                             // 만세 폴짝
        case 2: this.arm(0, W, 0.33 + sin(m * 0.8) * 0.04, 0.3, 0.07, 1); this.arm(1, W, 0.33 - sin(m * 0.8) * 0.04, 0.3, 0.07, 1); this.mix(TR, sin(m * 0.4) * 0.15, W); this.mix(HR_, sin(m * 0.4) * 0.2, W); break;             // 살랑살랑
        case 3: this.arm(0, W, 0.19 + 0.05 * ss(0.5, 0.6, (t * 0.5) % 1), 0.335 - 0.03 * ss(0.5, 0.6, (t * 0.5) % 1), 0.2, 1); this.mix(HP, 0.05, W); this.mix(HY, 0.22, W); fc = EX.winCool; break;                              // 경례
        case 4: { const k = sin(m * 0.7); this.arm(0, W, 0.33, 0.21 + k * 0.13, 0.08, 0); this.arm(1, W, 0.33, 0.21 - k * 0.13, 0.08, 0); this.mix(TR, k * 0.12, W); this.mix(HR_, -k * 0.08, W); fc = EX.joy; break; }             // 번갈아 주먹
        case 5: { const k = sin(m * 1.9); this.arm(0, W, 0.2, 0.18, 0.2 + k * 0.1, 0); this.arm(1, W, 0.2, 0.18, 0.2 - k * 0.1, 0); this.mix(TY, k * 0.14, W); this.mix(HP, 0.02 + k * 0.04, W); fc = EX.winRoar; break; }          // 속사포 펀치
        case 6: { const k = ss(-0.3, 0.3, sin(m * 0.35)); this.arm(0, W, 0.35, 0.18 + k * 0.1, 0.05 - k * 0.03, 0); this.arm(1, W, 0.35, 0.18 + k * 0.1, 0.05 - k * 0.03, 0); this.mix(TP, -0.1 * k, W); fc = EX.joy; break; }       // 알통
        case 7: { const k = (t * 0.45) % 1 < 0.5; this.arm(0, W, k ? 0.15 : 0.34, k ? 0.2 : 0.3, k ? 0.22 : 0.05, k ? 0.4 : 1); this.arm(1, W, k ? 0.15 : 0.34, k ? 0.2 : 0.3, k ? 0.22 : 0.05, k ? 0.4 : 1); this.mix(HR_, sin(m * 0.45) * 0.24, W); T[UP] += W * b * 0.02; break; }    // 볼 감싸고 활짝
      } this.face(fc, W); }
    // ---- 패배
    if (L > 0.01) { const m = t * 4; T[HY] *= 1 - L; F[GX] *= 1 - L; this.mix(TP, 0.16, L); this.mix(HP, 0.2, L);
      switch (P.lose) {
        case 0: this.arm(0, L, 0.075, 0.275, 0.265, 0.6); T[HY] += sin(m) * 0.08 * L; this.face(EX.sad, L); F[LU] = mixn(F[LU], 0.05, L); break;       // 이마 짚기
        case 1: this.mix(TP, 0.26, L); this.mix(HP, 0.3, L); this.face(EX.sad, L); break;                                                          // 핸들에 푹
        case 2: this.mix(HR_, 0.2, L); T[UP] -= 0.008 * L; this.face(EX.sad, L); break;                                                           // 한숨
        case 3: this.mix(HP, 0.06, L); T[HY] += sin(m * 0.9) * 0.22 * L; this.face(EX.flat, L); break;                                            // 고개 젓기
        case 4: this.arm(0, L, 0.14, 0.245 + sin(m * 2) * 0.01, 0.24, 0.3); this.arm(1, L, 0.14, 0.245 - sin(m * 2) * 0.01, 0.24, 0.3); T[UP] += sin(m * 3) * 0.004 * L; this.face(EX.cry, L); break;   // 엉엉
        case 5: { const k = max(0, sin(m * 2.2)); this.arm(0, L, 0.18, 0.06 + k * 0.13, 0.3, 0); this.arm(1, L, 0.18, 0.06 + k * 0.13, 0.3, 0); this.mix(HP, 0.02 + k * 0.08, L); this.face(EX.rage, L); break; }      // 핸들 쾅쾅
        case 6: this.arm(0, L, 0.255, 0.33, -0.03 + sin(m * 2) * 0.02, 0.5); this.mix(HR_, 0.16, L); this.mix(HP, 0.12, L); this.face(EX.sad, L * 0.8); break;                                     // 뒷머리 긁적
        case 7: this.mix(TR, sin(m * 0.3) * 0.14, L); this.mix(HR_, 0.24, L); this.mix(TP, 0.22, L); this.face(EX.sad, L); F[MC] = mixn(F[MC], -0.03, L); break;      // 녹아내림
      } }
    T[HY] = clamp(T[HY], -0.78, 0.78) * (abs(T[TR]) > 0.2 ? 0.85 : 1); T[HR_] = clamp(T[HR_], -0.35, 0.35); T[HP] = clamp(T[HP], -0.32, 0.34);      // 여러 반응이 겹쳐도 목이 지나치게 꺾이지 않게
    if (this.hold && this.hold.bike) { T[TR] *= 0.5; T[TP] = min(T[TP], 0.13); T[HP] = min(T[HP], 0.17); T[HR_] = clamp(T[HR_] - (s.tilt || 0) * 0.65, -0.5, 0.5); }      // 오토바이는 차체가 눕는 만큼 머리를 세움
    // 눈 깜박임
    this.blink -= dt * (0.7 + en * 0.35); if (this.blink < 0) { this.blink = 1.6 + Math.random() * 3.2; this.bt = Math.random() < 0.2 ? 0.34 : 0.17; }
    let bl = 1; if (this.bt > 0) { this.bt -= dt; bl = abs(((this.bt % 0.17) / 0.17) * 2 - 1); }
    this.bl = F[ST] > 0.5 ? 1 : bl;
  }
  // 값 부드럽게 → 관절 → 셰이더
  ease(dt) {
    const V = this.V, T = this.T, f = 1 - exp(-dt * 15), h = 1 - exp(-dt * 20);
    for (const k of [RW, LW]) { if (V[k] < 0.02 && T[k] > 0) for (let i = 1; i < 4; i++) V[k + i] = T[k + i]; else if (T[k] <= 0.001) for (let i = 1; i < 4; i++) T[k + i] = V[k + i]; }
    for (let i = 0; i < NP; i++) V[i] += (T[i] - V[i]) * (i >= RW && i < LG ? h : f);
    const A = this.Fv, B = this.Ft, k = 1 - exp(-dt * 16); for (let i = 0; i < NF; i++) A[i] += (B[i] - A[i]) * k; A[ST] = B[ST];
    const U = this.U, t = this.Fv, lu = t[LU] * (t[ST] > 0.5 ? 1 : this.bl), sq = t[BS] * 0.09; U.uE0.value.set(lu - sq, lu + sq * 0.3, t[LL], t[SQ] * 2); U.uE1.value.set(clamp(t[GX], -1, 1), clamp(t[GY], -1, 1), t[PU], t[ST]); U.uE2.value.set(t[BY], t[BA], t[BS], t[BL]); U.uE3.value.set(t[MW], t[MO], t[MC], t[GR]); const E = U.uE4.value; E.x = t[MX]; E.y = t[TG]; E.w = this.t % 60;
  }
  // 흔들리는 것들: 가속도와 바람을 받는 용수철 (두 번째가 첫 번째를 따라가며 늦게 옴)
  swing(dt, v, jolt) {
    const L = this.D.sway || [], X = this.sw, S = this.st, V = this.V; if (dt <= 0) return; const h = min(dt, 0.033) / 2;
    const hy = (V[HY] - this.was[1]) / max(dt, 0.004), hr = (V[HR_] + V[TR] - this.was[2]) / max(dt, 0.004); this.was[1] = V[HY]; this.was[2] = V[HR_] + V[TR]; const wind = min(1, abs(v) / 45);
    L.forEach((s, i) => { const o = i * 4, tx = s.g * (S.lon * 0.22 + clamp(jolt, -3, 3) * 0.12) + s.wind * wind * (0.55 + 0.1 * sin(this.t * 13 + i) + 0.07 * sin(this.t * 23 + i * 2)), tz = s.g * (S.lat * 0.3 + clamp(hr, -4, 4) * 0.05 + clamp(hy, -5, 5) * 0.04); for (let k = 0; k < 2; k++) { X[o + 2] += ((tx - X[o]) * s.k - X[o + 2] * s.c) * h; X[o + 3] += ((tz - X[o + 1]) * s.k - X[o + 3] * s.c) * h; X[o] = clamp(X[o] + X[o + 2] * h, -0.7, 1.05); X[o + 1] = clamp(X[o + 1] + X[o + 3] * h, -0.8, 0.8); } });
  }
  put(k, R, p, j) {
    const o = this.out, i = (this.at + k) * 12, M = this.pre, tx = p.x - R[0] * j[0] - R[1] * j[1] - R[2] * j[2], ty = p.y - R[3] * j[0] - R[4] * j[1] - R[5] * j[2], tz = p.z - R[6] * j[0] - R[7] * j[1] - R[8] * j[2];
    if (!M) { o[i] = R[0]; o[i + 1] = R[1]; o[i + 2] = R[2]; o[i + 3] = tx; o[i + 4] = R[3]; o[i + 5] = R[4]; o[i + 6] = R[5]; o[i + 7] = ty; o[i + 8] = R[6]; o[i + 9] = R[7]; o[i + 10] = R[8]; o[i + 11] = tz; return; }
    for (let r = 0; r < 3; r++) { const x = M[r], y = M[r + 4], z = M[r + 8], q = i + r * 4; o[q] = x * R[0] + y * R[3] + z * R[6]; o[q + 1] = x * R[1] + y * R[4] + z * R[7]; o[q + 2] = x * R[2] + y * R[5] + z * R[8]; o[q + 3] = x * tx + y * ty + z * tz + M[r + 12]; }
  }
  // 두 마디 역운동학: A 에서 E 까지, 가운데 관절은 pole 쪽으로 굽음
  limb(o, k1, k2, A, E, pole) {
    const l1 = this.len[o], l2 = this.len[o + 1], J = this.JB; d.subVectors(E, A); let L = d.length(); const mx = (l1 + l2) * 0.995; if (L > mx) { d.multiplyScalar(mx / L); L = mx; E.copy(A).add(d); } const mn = abs(l1 - l2) + 0.06; if (L < mn) { d.setLength(mn); L = mn; E.copy(A).add(d); }
    const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), y = sqrt(max(0, l1 * l1 - x * x)); d.divideScalar(L); e.copy(pole).addScaledVector(d, -pole.dot(d)).normalize(); b.copy(A).addScaledVector(d, x).addScaledVector(e, y); n.crossVectors(d, e);
    this.put(k1, rel(R9, frame(F1, c.subVectors(b, A), n), this.B0[o]), A, J[k1]); this.put(k2, rel(R9, frame(F1, c.subVectors(E, b), n), this.B0[o + 1]), b, J[k2]);
  }
  solve(steer = 0) {
    const V = this.V, J = this.J, q = this.q, p = this.p, h = this.hold, ln = this.lean;
    // 몸통: 숙임은 골반 · 허리 · 가슴에 나눔, 머리는 앞을 보게 되돌림
    const tp = V[TP] + ln, rt = (x, y, z) => q0.setFromEuler(eu.set(-x, -y, -z, 'YXZ'));
    q[0].copy(rt(tp * 0.34 + (h.bike ? ln * 0.12 : 0), V[TY] * 0.2, V[TR] * 0.25)); p[0].set(this.root.x, this.root.y + J[PEL][1] + V[UP], this.root.z + J[PEL][2]);
    const ch = (i, f) => { p[i].set(J[i][0] - J[f][0], J[i][1] - J[f][1], J[i][2] - J[f][2]).applyQuaternion(q[f]).add(p[f]); };
    ch(1, 0); q[1].copy(q[0]).multiply(rt(tp * 0.34, V[TY] * 0.35, V[TR] * 0.35)); ch(2, 1); q[2].copy(q[1]).multiply(rt(tp * 0.32, V[TY] * 0.45, V[TR] * 0.4)); ch(3, 2);
    q[3].copy(q[2]).multiply(rt(V[HP] * 0.4 - ln * 0.5, V[HY] * 0.35, V[HR_] * 0.4)); ch(4, 3); q[4].copy(q[3]).multiply(rt(V[HP] * 0.6 - ln * 0.42, V[HY] * 0.65, V[HR_] * 0.6));
    const JB = this.JB; for (let i = 0; i < 5; i++) this.put(i, fromQ(R9, q[i]), p[i], JB[i]);
    this.headM.makeRotationFromQuaternion(q[4]); a.fromArray(J[HEA]).applyQuaternion(q[4]); this.headM.setPosition(p[4].x - a.x, p[4].y - a.y, p[4].z - a.z);
    // 팔
    for (const i of [0, 1]) {
      const s = i ? -1 : 1, o = i ? LW : RW, free = clamp(V[o], 0, 1), f = free * free * (3 - 2 * free), W = this.W || (this.W = [Vec(), Vec()]), Gp = this.Gp || (this.Gp = Vec()), Sh = this.Sh || (this.Sh = Vec()), E = this.E || (this.E = Vec()), pl = this.pl || (this.pl = Vec());
      Sh.set(J[UA + i][0] - J[CHE][0], J[UA + i][1] - J[CHE][1], J[UA + i][2] - J[CHE][2]).applyQuaternion(q[2]).add(p[2]);
      this.gripPos(Gp, i, steer, W); w.copy(W[0]).normalize(); g.copy(W[1]).normalize();
      if (f > 0.001) { E.set(s * V[o + 1], V[o + 2], -V[o + 3]).applyQuaternion(q[2]).add(p[2]); c.subVectors(Sh, E).normalize(); c.y -= 0.35; c.normalize(); const up = clamp(-c.y * 1.3 - 0.1, 0, 1); d.set(-s * up, 1 - up * 0.8, -0.25).applyQuaternion(q[2]); Gp.lerp(E, f); w.lerp(c, f).normalize(); g.lerp(d, f).normalize(); }
      frame(F1, w, g); const R = this.Rh || (this.Rh = new Float32Array(9)); rel(R, F1, this.H0); const k = this.wr[i]; E.set(Gp.x + R[0] * k.x + R[1] * k.y + R[2] * k.z, Gp.y + R[3] * k.x + R[4] * k.y + R[5] * k.z, Gp.z + R[6] * k.x + R[7] * k.y + R[8] * k.z);
      pl.set(s * 0.75, -0.8, 0.35).applyQuaternion(q[2]); this.limb(i * 4, UA + i, FA + i, Sh, E, pl); this.put(HA + i, R, E, JB[HA + i]);
      // 손가락 펴기: 손등 쪽 관절에서 벌어짐
      const op = clamp(V[o + 4], 0, 1) * f, B = this.Rf || (this.Rf = new Float32Array(9)), B2 = this.Rg || (this.Rg = new Float32Array(9)); bend(B, R, op * 0.35 * s); bend(B2, R, op * 1.75 * s);
      const j = J[FI + i], jw = J[HA + i], x = j[0] - jw[0], y = j[1] - jw[1], z = j[2] - jw[2]; a.set(E.x + R[0] * x + R[1] * y + R[2] * z, E.y + R[3] * x + R[4] * y + R[5] * z, E.z + R[6] * x + R[7] * y + R[8] * z); this.put(FI + i, B, a, JB[FI + i]);
      { const k = J[FJ + i], x = k[0] - j[0], y = k[1] - j[1], z = k[2] - j[2]; a.set(a.x + B[0] * x + B[1] * y + B[2] * z, a.y + B[3] * x + B[4] * y + B[5] * z, a.z + B[6] * x + B[7] * y + B[8] * z); this.put(FJ + i, B2, a, JB[FJ + i]); }
      // 다리
      Sh.set(J[TH + i][0] - J[PEL][0], J[TH + i][1] - J[PEL][1], J[TH + i][2] - J[PEL][2]).applyQuaternion(q[0]).add(p[0]);
      const F = h.feet, lg = V[LG], kk = V[LK], m = this.t * 15 + i * PI; E.set(s * (F.x + V[LS] * 0.07), F.y + lg * 0.13 + kk * sin(m) * 0.035, F.z + lg * 0.045 + kk * cos(m) * 0.045); E.y += (i ? max(0, -this.st.lon) : max(0, this.st.lon)) * -0.006;
      pl.set(s * (h.bike ? 0.55 : 0.28 + V[LS] * 0.6), 1, h.bike ? -0.75 : -0.25); this.limb(i * 4 + 2, TH + i, SH + i, Sh, E, pl);
      const tp2 = (h.bike ? -0.12 : 0.34) - lg * 0.25 + (i ? 0 : this.st.lon * 0.12) + kk * sin(m + 1) * 0.3; rt(-tp2, s * 0.1, 0); this.put(FO + i, fromQ(R9, q0), E, JB[FO + i]);
    }
    // 흔들리는 것
    const L = this.D.sway || [], X = this.sw; for (let i = 0; i < L.length; i++) { const s = L[i], f = s.from ?? HEA, ps = f >= SW, Q = ps ? this.sq[f - SW] : q[f], Pp = ps ? this.sp[f - SW] : p[f], j = J[SW + i], jf = J[f]; this.sp[i].set(j[0] - jf[0], j[1] - jf[1], j[2] - jf[2]).applyQuaternion(Q).add(Pp); this.sq[i].copy(Q).multiply(q0.setFromEuler(s.way === 'top' ? eu.set(X[i * 4], 0, X[i * 4 + 1], 'XYZ') : s.way === 'back' ? eu.set(-X[i * 4], -X[i * 4 + 1], 0, 'XYZ') : eu.set(-X[i * 4], 0, -X[i * 4 + 1], 'XYZ'))); this.put(SW + i, fromQ(R9, this.sq[i]), this.sp[i], JB[SW + i]); }
    for (let i = L.length; i < 3; i++) this.put(SW + i, fromQ(R9, q[4]), p[4], JB[HEA]);
  }
  update(dt, s, steerAng, jolt) { this.step(dt, s); this.ease(dt); this.swing(dt, s.speed || 0, jolt); this.solve(steerAng); }
}
// 지금 자세 그대로 굳힌 형태 (먼 모습 · 그림자용). 눈은 줄이기에서 사라지지 않게 따로 붙임 (addEyes)
export function addEyes(g, eyes) { const a = g.index.array, n = new Uint32Array(a.length + eyes.length); n.set(a); n.set(eyes, a.length); g.setIndex(new THREE.BufferAttribute(n, 1)); return g; }
export function frozenGeo(geo, U, D, O = [0, 0, 0]) {
  const P = geo.attributes.position, N = geo.attributes.normal, C = geo.attributes.color, K = geo.attributes.kind, B = geo.attributes.bn, n = P.count, o = U.uB.value, f = D.face, E = 14, p = new Float32Array((n + E) * 3), r = new Float32Array((n + E) * 3), c = new Float32Array((n + E) * 3), kd = new Float32Array(n + E); c.set(C.array); kd.set(K.array);
  for (let i = 0; i < n; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), u = N.getX(i), v = N.getY(i), t = N.getZ(i), w = B.getZ(i) / 255, a = B.getX(i) * 12, b = B.getY(i) * 12;
    for (let k = 0; k < 3; k++) { const q = k * 4, A = a + q, E = b + q; p[i * 3 + k] = (o[A] * x + o[A + 1] * y + o[A + 2] * z + o[A + 3]) * (1 - w) + (w ? (o[E] * x + o[E + 1] * y + o[E + 2] * z + o[E + 3]) * w : 0); r[i * 3 + k] = (o[A] * u + o[A + 1] * v + o[A + 2] * t) * (1 - w) + (w ? (o[E] * u + o[E + 1] * v + o[E + 2] * t) * w : 0); }
  }
  // 눈 두 개: 가운데 + 둘레 6점 (머리 뼈를 따름)
  const eyes = [], h = HEA * 12, ic = rgb(f.iris); let v = n;
  for (const s of [-1, 1]) { const at = v; for (let k = 0; k < 7; k++) { const t = k * PI / 3, q = dir(s * f.sp + (k ? cos(t) * f.w * 0.9 : 0), -0.02 + (k ? sin(t) * f.h * 0.95 : 0)), x = H[0] + q[0] * 0.226 + O[0], y = H[1] - DROP + q[1] * 0.232 + O[1], z = H[2] + q[2] * 0.226 + O[2]; for (let j = 0; j < 3; j++) { const A = h + j * 4; p[v * 3 + j] = o[A] * x + o[A + 1] * y + o[A + 2] * z + o[A + 3]; r[v * 3 + j] = o[A] * q[0] + o[A + 1] * q[1] + o[A + 2] * q[2]; c[v * 3 + j] = k ? ic[j] * 0.35 : ic[j]; } kd[v] = 0.5; v++; } for (let k = 0; k < 6; k++) eyes.push(at, at + 1 + (k + 1) % 6, at + 1 + k); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(r, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('kind', new THREE.BufferAttribute(kd, 1)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(geo.index.array), 1)); g.userData = { eyes }; return g;
}
// 뼈 하나를 직접 씀 (차체·바퀴·핸들): q 회전, p 자리, j 기본 자리
export function putBone(out, k, q, p, j, pre) { boneBuf.out = out; boneBuf.at = k; boneBuf.pre = pre; Rig.prototype.put.call(boneBuf, 0, fromQ(R9, q), p, j); }
const boneBuf = { out: null, at: 0, pre: null };
export const CHAR_IDS = Object.keys(DEF);
