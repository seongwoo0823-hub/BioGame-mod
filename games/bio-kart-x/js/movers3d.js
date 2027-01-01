// 맵 장치의 모습: 굴러오는 공 · 산책하는 미생물 · 철퇴 · 프레스 · 도는 막대 · 판막 문 · 간헐천 · 옆바람 · 벨트 · 끈끈이 · 버섯 · 대포 · 갈림길 문 · 급행열차 · 건널목
// 자리와 움직임은 layout.js 의 moverAt 이 정함 (물리와 같은 값). 앞쪽이 -Z
// 재질은 toonMat 의 kind (0 무광 · .1 고무 · .3 반무광 · .5 도장 · .6 자동차 도장 · .9 거친 금속 · 1 금속 · 2 빛)
import * as THREE from 'three';
import { moverAt, CAR, CAR_H } from './layout.js';
import { surf } from './path.js';
import { toon } from './gear3d.js';
import { sph, cyl, tube, taper, plate, mir } from './kartmodels.js';
import { toonMat } from './toon.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const PI = Math.PI, V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const W = '#dfe3e6', INK = '#1c1f24', STEEL = '#8e979f', DARK = '#3d444c', HZ = '#d99a16', CONC = '#a5a39c', RUB = '#23262a';
const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const ring = (r, t, seg = 28, arc = PI * 2) => new THREE.TorusGeometry(r, t, 10, seg, arc);
const cone = (r, h, x = 0, y = 0, z = 0, n = 12) => new THREE.ConeGeometry(r, h, n).translate(x, y, z);
const pair = (g, c, k) => [[g, c, k], [mir(g), c, k]];
const ico = (r, d = 1) => new THREE.IcosahedronGeometry(r, d);
const M4 = () => new THREE.Matrix4();
const N = (n, f) => [...Array(n)].map((_, i) => f(i, i / n * PI * 2));
// 구 위에 고르게 놓인 방향들
const dirs = n => N(n, i => { const y = 1 - (i + 0.5) * 2 / n, a = i * 2.39996, r = Math.sqrt(1 - y * y); return V3(Math.cos(a) * r, y, Math.sin(a) * r); });
const onDir = (g, d, r) => g.applyMatrix4(M4().compose(d.clone().multiplyScalar(r), new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d), V3(1, 1, 1)));
// 겉면을 울퉁불퉁하게 (생물 · 바위 · 눈)
function lump(g, amp, fq = 2.2, seed = 0) {
  g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-3); g.computeVertexNormals();
  const a = g.attributes.position, v = V3(), n = g.attributes.normal;
  for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); const k = amp * (Math.sin(v.x * fq + seed) * Math.cos(v.z * fq * 1.3 + seed) + 0.5 * Math.sin(v.y * fq * 2.1 + v.x * fq + seed * 2)); a.setXYZ(i, v.x + n.getX(i) * k, v.y + n.getY(i) * k, v.z + n.getZ(i) * k); }
  g.computeVertexNormals(); return g;
}
// 만든 뒤 한 번: 색을 차분하게, 아래쪽은 그늘지게, 얼룩과 때를 넣음
function wear(g) {
  if (g.userData.worn) return; g.userData.worn = true; g.computeBoundingBox();
  const p = g.attributes.position, c = g.attributes.color, k = g.attributes.kind, y0 = g.boundingBox.min.y, h = Math.max(0.5, (g.boundingBox.max.y - y0) * 0.3);
  for (let i = 0; i < p.count; i++) {
    if (k.getX(i) > 1.5) continue;
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = Math.sin(x * 2.7 + y * 1.3) * Math.cos(z * 3.1 - y * 1.7) * 0.5 + Math.sin(x * 9.1 + z * 7.3 + y * 8.7) * 0.5;
    const s = (0.9 + 0.08 * n) * (0.66 + 0.34 * Math.min(1, (y - y0) / h)), r = c.getX(i), q = c.getY(i), b = c.getZ(i), l = r * 0.3 + q * 0.59 + b * 0.11, m = 0.84;
    c.setXYZ(i, (l + (r - l) * m) * s, (l + (q - l) * m) * s, (l + (b - l) * m) * s);
  }
}
const mk = (key, list, def) => { const m = toon('mvr-' + key, list, 0, def); wear(m.geometry); return m; };
// 생물의 작은 눈 (눈꺼풀이 덮인 촉촉한 눈) · 입. mad = 찡그림, lid = 눈꺼풀 색
export function face(x, y, z, s, mad = 0, lid = null) {
  const o = [];
  for (const k of [-1, 1]) {
    const ex = x + k * 0.27 * s;
    o.push([sph(0.15 * s, ex, y, z, 0.95, 1, 0.7, 14), '#eceae2', 0.5], [sph(0.098 * s, ex - k * 0.01 * s, y - 0.005 * s, z - 0.062 * s, 1, 1, 0.55, 14), '#5b3a22', 0.5], [sph(0.058 * s, ex - k * 0.01 * s, y - 0.005 * s, z - 0.098 * s, 1, 1, 0.5, 10), '#0d0d10', 0.5]);
    if (lid || mad) o.push([new THREE.SphereGeometry(0.168 * s, 14, 7, 0, PI * 2, 0, PI * 0.42).rotateX(-0.25).rotateZ(mad ? k * 0.4 : 0).translate(ex, y, z), lid || '#4a3038', 0.3]);
  }
  o.push([ring(0.11 * s, 0.016 * s, 14, PI).rotateZ(mad ? 0 : PI).translate(x, y - (mad ? 0.34 : 0.22) * s, z - 0.02 * s), '#3a1e22', 0.3]);
  return o;
}
export const faceB = (...a) => face(...a).map(([g, c, k]) => [g.rotateY(PI), c, k]);      // 뒤(달려오는 카트 쪽)를 보는 얼굴

// ---------------------------------------------------------------- 길을 가로지르는 친구들 (키 약 3m)
const pili = (n, c, l, oy, sy) => dirs(n).map((d, i) => [onDir(taper([[0, 0, 0], [0.06, l * 0.5, 0.04], [0.16 * Math.sin(i), l, 0.12 * Math.cos(i * 2)]], 0.035, 0.01, 5, 5), d, 1.02).translate(0, oy + d.y * sy, 0), c, 0.3]);
const WALK = {
  // 막대 모양 세균: 반투명한 껍질 무늬 · 잔털 · 꼬리 편모
  bac: () => [[lump(new THREE.CapsuleGeometry(1.05, 1.0, 10, 26).translate(0, 1.75, 0), 0.03, 3), '#6f9a4e', 0.5], ...[1.15, 1.75, 2.35].map(y => [ring(1.04, 0.05, 30).rotateX(PI / 2).translate(0, y, 0), '#587d3c', 0.5]), ...pili(30, '#b6c98f', 0.5, 1.75, 0.45), ...face(0, 2.25, -0.97, 1.25, 0, '#587d3c'), ...[-0.35, 0.35].map(x => [taper([[x, 0.9, 0.8], [x + 0.5, 1.1, 1.7], [x - 0.4, 1.5, 2.3], [x + 0.3, 1.9, 3.0]], 0.09, 0.02), '#8fae66', 0.5]), ...pair(sph(0.32, 0.5, 0.2, -0.05, 1, 0.55, 1.3, 14), '#587d3c', 0.5)],
  // 대식세포: 울퉁불퉁한 몸과 뻗은 발
  macro: () => [[lump(sph(1.45, 0, 1.55, 0, 1.08, 0.98, 1, 34), 0.09, 2.6), '#b9a7c9', 0.5], ...N(7, (i, a) => [taper([[Math.cos(a) * 0.9, 0.8, Math.sin(a) * 0.9], [Math.cos(a) * 1.45, 0.45, Math.sin(a) * 1.4], [Math.cos(a + 0.2) * 1.95, 0.1, Math.sin(a + 0.2) * 1.8]], 0.5, 0.14, 10, 10), '#a38fb8', 0.5]), ...dirs(18).map((d, i) => [onDir(sph(0.16 + 0.07 * (i % 3), 0, 0, 0, 1, 0.45, 1, 10), d, 1.44).translate(0, 1.55, 0), '#8f78a8', 0.5]), ...face(0, 1.85, -1.42, 1.35, 0, '#a38fb8'), ...pair(taper([[1.3, 1.5, -0.2], [1.9, 2.0, -0.6], [1.9, 2.5, -0.95]], 0.28, 0.1), '#b9a7c9', 0.5)],
  // 무당벌레
  bug: () => [[sph(1.45, 0, 1.2, 0.2, 1, 0.84, 1.12, 30), '#b3231d', 0.6], [box(0.05, 1.0, 2.9, 0, 1.72, 0.3), INK, 0.3], ...[[0.7, 2.0, 0.1], [0.98, 1.45, 1.0], [0.55, 2.0, 1.1], [1.15, 1.45, -0.3]].flatMap(p => pair(sph(0.28, ...p, 1, 0.55, 1, 14), INK, 0.5)), [sph(0.82, 0, 1.15, -1.25, 1.15, 0.9, 0.8, 22), '#202226', 0.6], [sph(0.5, 0, 1.15, -1.95, 1.05, 0.85, 0.75, 20), '#202226', 0.5], ...pair(sph(0.17, 0.42, 1.28, -2.05, 0.8, 1, 0.8, 12), '#0a0a0c', 0.5), ...pair(sph(0.16, 0.62, 1.45, -1.62, 1, 0.8, 0.5), '#e6e0cf', 0.3), ...pair(taper([[0.2, 1.4, -2.2], [0.5, 1.9, -2.6], [0.9, 1.95, -2.95]], 0.045, 0.03), INK, 0.3), ...[-0.7, 0.2, 1.1].flatMap(z => pair(taper([[0.9, 0.75, z], [1.65, 0.85, z * 1.1], [1.95, 0.05, z * 1.25]], 0.1, 0.05, 10, 6), INK, 0.3))],
  // 짐을 나르는 운동 단백질: 두 다리로 걷고 위에 소포(막 주머니)를 짐
  crate: () => [...pair(taper([[0.12, 1.7, 0], [0.5, 1.15, 0.1], [0.5, 0.55, 0]], 0.17, 0.13), '#b5793b', 0.5), ...pair(lump(sph(0.42, 0.52, 0.3, -0.12, 1, 0.72, 1.45, 18), 0.03, 5), '#9a6330', 0.5), [taper([[-0.07, 1.6, 0], [0.07, 2.0, 0], [-0.05, 2.35, 0]], 0.2, 0.16), '#c48a4a', 0.5], [lump(sph(1.1, 0, 3.2, 0, 1, 0.9, 1, 30), 0.04, 4), '#4f8f8a', 0.5], ...dirs(26).map(d => [onDir(sph(0.13, 0, 0, 0, 1, 0.7, 1, 8), d, 1.08).scale(1, 0.9, 1).translate(0, 3.2, 0), '#d8c9a0', 0.3]), [ring(1.11, 0.06, 30).rotateX(PI / 2).translate(0, 3.2, 0), '#d99a16', 0.5]],
  // 적혈구: 가운데가 오목한 원반
  rbc: () => [[disc(1.55).rotateX(PI / 2).translate(0, 1.62, 0), '#a81f22', 0.5]],
  // 유산균: 띠가 있는 짧은 막대
  lacto: () => [[lump(new THREE.CapsuleGeometry(0.95, 1.2, 10, 26).translate(0, 1.75, 0), 0.025, 3), '#9d7fb0', 0.5], [cyl(0.975, 0.975, 0.3, 0, 1.45, 0, 'y', 26), '#e4d9b0', 0.3], [ring(0.95, 0.045, 28).rotateX(PI / 2).translate(0, 2.0, 0), '#7f6392', 0.5], ...pili(20, '#c9b6d6', 0.35, 1.75, 0.5), ...face(0, 2.35, -0.84, 1.2, 0, '#7f6392'), ...pair(sph(0.32, 0.45, 0.2, -0.05, 1, 0.55, 1.3, 14), '#7f6392', 0.5), ...pair(taper([[0.9, 1.8, 0], [1.4, 1.6, -0.3], [1.55, 1.9, -0.7]], 0.13, 0.08), '#9d7fb0', 0.5)],
  snowman: () => [[lump(sph(1.25, 0, 1.05, 0, 1, 0.9, 1, 30), 0.035, 4), '#e9eff4', 0.1], [lump(sph(0.88, 0, 2.55, 0, 1, 1, 1, 26), 0.03, 5), '#eef3f7', 0.1], [cone(0.12, 0.8, 0, 0, 0, 10).rotateX(-PI / 2).translate(0, 2.45, -1.15), '#c8692a', 0.1], ...[-1, 1].map(k => [lump(sph(0.1, k * 0.3, 2.78, -0.78, 1, 1, 0.7, 8), 0.01, 20), '#17181b', 0.1]), ...N(5, i => [sph(0.055, (i - 2) * 0.13, 2.2 + Math.abs(i - 2) * 0.05, -0.82, 1, 1, 0.7, 7), '#17181b', 0.1]), ...[1.55, 1.15, 0.75].map(y => [sph(0.1, 0, y, -1.12 - (1.05 - Math.abs(y - 1.05)) * 0.1, 1, 1, 0.7, 8), '#17181b', 0.1]), [lump(ring(0.78, 0.18).rotateX(PI / 2), 0.02, 9).translate(0, 1.92, 0), '#8c2430', 0], [box(0.32, 0.95, 0.12).rotateZ(0.2).translate(0.5, 1.45, -0.98), '#8c2430', 0], [cyl(0.95, 0.95, 0.07, 0, 3.25, 0, 'y', 24), '#26282c', 0], [cyl(0.56, 0.62, 0.85, 0, 3.7, 0, 'y', 24), '#26282c', 0], [cyl(0.64, 0.64, 0.16, 0, 3.4, 0, 'y', 24), '#8c2430', 0], ...pair(taper([[1.0, 1.8, 0], [1.5, 2.2, -0.15], [1.95, 2.6, -0.2]], 0.06, 0.025), '#5d4330', 0), ...pair(taper([[1.6, 2.28, -0.15], [1.9, 2.25, -0.35]], 0.03, 0.012), '#5d4330', 0)],
};
// 적혈구 원반 (축 = Y)
function disc(r) { const P = N(25, i => { const a = -PI / 2 + PI * i / 24, c = Math.cos(a), x = r * (i === 0 || i === 24 ? 0 : c), q = Math.min(1, x / r), h = 0.5 * Math.sqrt(Math.max(0, 1 - q * q)) * (0.28 + 2.0 * q * q - 1.12 * q * q * q * q) * r; return new THREE.Vector2(x, Math.sign(Math.sin(a)) * h); }); return new THREE.LatheGeometry(P, 36); }
// ---------------------------------------------------------------- 굴러오는 공 (반지름 약 1.7)
const BALL = {
  rbc: () => [[disc(1.72).rotateZ(PI / 2), '#a81f22', 0.5]],
  virus: () => [[lump(ico(1.2, 5), 0.03, 5), '#7c5a9a', 0.5], ...dirs(9).map(d => [onDir(sph(0.3, 0, 0, 0, 1, 0.3, 1, 12), d, 1.18), '#5f4279', 0.5]), ...dirs(28).flatMap(d => [[onDir(cyl(0.05, 0.08, 0.42, 0, 0.18, 0, 'y', 7), d, 1.15), '#a98fbd', 0.3], ...N(3, (i, a) => [onDir(sph(0.1, Math.cos(a) * 0.08, 0.42, Math.sin(a) * 0.08, 1, 0.8, 1, 8), d, 1.15), '#b5485f', 0.5])])],
  boulder: () => [[lump(lump(ico(1.6, 5), 0.16, 1.7), 0.05, 5, 2), '#7b7670', 0], ...dirs(9).map((d, i) => [onDir(new THREE.OctahedronGeometry(0.22).scale(0.7, 1.3, 0.7).rotateZ(0.4 * Math.sin(i * 3)), d, 1.6), '#c08a4a', 0.5])],
  snow: () => [[lump(lump(ico(1.66, 5), 0.07, 2.4), 0.03, 7, 1), '#e9f0f5', 0.1]],
  candy: () => [[ico(1.66, 5), '#e9dfe0', 0.5], ...N(3, i => [ring(1.6, 0.13, 44).rotateY(i * PI / 3), ['#a83a55', '#c9952c', '#3f8f88'][i], 0.5])],
};
// ---------------------------------------------------------------- 구조물: 철골 문틀
// x0~x1 에 노랑·검정 빗금 띠
const stripes = (x0, x1, y, z, h, d, n) => N(n, i => [box((x1 - x0) / n, h, d, x0 + (x1 - x0) * (i + 0.5) / n, y, z), i % 2 ? '#202226' : HZ, 0.3]);
const stripesY = (x, z, y0, y1, s, n) => N(n, i => [box(s, (y1 - y0) / n, s, x, y0 + (y1 - y0) * (i + 0.5) / n, z), i % 2 ? '#202226' : HZ, 0.3]);
function gantry(w, h, c = STEEL, t = 0.55) {
  const o = [], n = Math.max(4, Math.round(w * 2 / 1.5));
  for (const k of [-1, 1]) o.push([box(t, h, t, k * w, h / 2, 0), c, 0.9], [box(t * 2.3, 0.28, t * 2.3, k * w, 0.14, 0), DARK, 0.9], ...stripesY(k * w, 0, 0.3, 2.3, t + 0.05, 5), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(q => [cyl(0.09, 0.09, 0.2, k * w + q[0] * t * 0.9, 0.34, q[1] * t * 0.9, 'y', 6), STEEL, 1]));
  for (const y of [h, h + 0.95]) for (const z of [-0.24, 0.24]) o.push([box(w * 2 + t, 0.15, 0.15, 0, y, z), c, 0.9]);
  for (let i = 0; i < n; i++) { const a = -w + w * 2 * i / n, b = a + w * 2 / n, l = Math.hypot(b - a, 0.95), q = Math.atan2(0.95, b - a) * (i % 2 ? -1 : 1); for (const z of [-0.24, 0.24]) o.push([box(l, 0.09, 0.09).rotateZ(q).translate((a + b) / 2, h + 0.47, z), c, 0.9]); }
  return o;
}
// 사슬
const chain = (x, y0, y1, r = 0.17) => { const n = Math.round((y0 - y1) / (r * 2.3)); return N(n, i => [ring(r, 0.05, 12).scale(0.72, 1, 1).rotateY(i % 2 ? PI / 2 : 0).translate(x, y0 - (i + 0.5) * (y0 - y1) / n, 0), '#6d757d', 1]); };

// ---------------------------------------------------------------- 기차
// 단면 고리들을 이어 붙인 몸통. S = [z, 폭, 지붕 높이, 바닥 높이]
function loft(S, hw, rr) {
  const P = [], I = [], sec = (w, t, b) => { const r = Math.min(rr, (t - b) * 0.4, w * 0.6), o = [[w, b + 0.12], [w, t - r]]; for (let i = 1; i <= 4; i++) { const a = i / 4 * PI / 2; o.push([w - r + Math.cos(a) * r, t - r + Math.sin(a) * r]); } const q = [...o, ...o.slice().reverse().map(p => [-p[0], p[1]])]; return [[w - 0.12, b], ...q, [-w + 0.12, b]]; };
  const put = (A, B, za, zb, flip) => { const k = P.length / 3; for (const [p, z] of [[A[0], za], [A[1], za], [B[1], zb], [B[0], zb]]) P.push(p[0], p[1], z); I.push(...(flip ? [k, k + 1, k + 2, k, k + 2, k + 3] : [k, k + 2, k + 1, k, k + 3, k + 2])); };
  const R = S.map(([z, w, t, b]) => [z, sec(hw * w, t, b)]), m = R[0][1].length;
  for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < m; j++) { const a = R[i][1], b = R[i + 1][1], e = (j + 1) % m; put([a[j], a[e]], [b[j], b[e]], R[i][0], R[i + 1][0], true); }
  for (const [q, f] of [[R[0], 0], [R[R.length - 1], 1]]) for (let j = 1; j < m - 1; j++) { const k = P.length / 3; for (const p of [q[1][0], q[1][j], q[1][j + 1]]) P.push(p[0], p[1], q[0]); I.push(...(f ? [k, k + 1, k + 2] : [k, k + 2, k + 1])); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const bogie = (z, x = 1.35) => [[box(x * 2 + 0.9, 0.35, 2.6, 0, 0.62, z), DARK, 0.9], ...[-0.85, 0.85].flatMap(d => [...pair(cyl(0.48, 0.48, 0.2, x, 0.48, z + d, 'x', 18), '#767e86', 1), [cyl(0.1, 0.1, x * 2, 0, 0.48, z + d, 'x', 5), DARK, 0.9]])];
const TR = { body: '#d9dcd8', belt: '#8c1f2b', glass: '#10171e', roof: '#6a7077' };
// 급행열차 칸: 길이 CAR, 지붕은 평평하게 CAR_H (위로 카트가 달림)
function carList(loco, low) {
  const L = CAR / 2 - 0.25, hw = 3.72, H = CAR_H, o = [];
  const S = loco ? [[L, 1, H, 0.95], [-L + 3.4, 1, H, 0.95], [-L + 2.1, 0.985, H - 0.08, 0.9], [-L + 1.1, 0.93, H - 0.75, 0.8], [-L + 0.35, 0.82, H - 1.85, 0.72], [-L, 0.66, H - 2.7, 0.75]] : [[L, 1, H, 0.95], [-L, 1, H, 0.95]];
  o.push([loft(S.slice().reverse(), hw, 0.42), TR.body, 0.6]);
  const z0 = loco ? -L + 3.6 : -L + 0.5, z1 = L - 0.5, n = loco ? 5 : 8, st = (z1 - z0) / n;
  for (const k of [-1, 1]) {
    o.push([box(0.06, 0.42, z1 - z0 + 0.9, k * hw, 1.55, (z0 + z1) / 2), TR.belt, 0.6], [box(0.05, 0.1, z1 - z0 + 0.9, k * hw, 1.9, (z0 + z1) / 2), '#c9a24a', 0.9], [box(0.05, 1.15, z1 - z0, k * hw, 2.95, (z0 + z1) / 2), '#1a1e24', 0.3]);
    for (let i = 0; i < n; i++) { const z = z0 + st * (i + 0.5), door = !loco && (i === 0 || i === n - 1); o.push([box(0.09, door ? 2.2 : 0.95, st * (door ? 0.62 : 0.84), k * hw, door ? 2.42 : 2.95, z), door ? '#b9bdbb' : TR.glass, door ? 0.6 : 0.5]); if (door) o.push([box(0.12, 0.8, st * 0.36, k * hw, 2.95, z), TR.glass, 0.5]); }
    o.push([box(0.1, 0.16, L * 2 - (loco ? 3.6 : 0.2), k * (hw + 0.08), H + 0.02, loco ? 1.7 : 0), HZ, 0.3]);
  }
  // 지붕: 미끄럼 막이 철판 · 가로 살 · 앞쪽 화살표
  o.push([box(hw * 2 - 0.9, 0.05, L * 2 - (loco ? 3.4 : 0.1), 0, H + 0.005, loco ? 1.6 : 0), TR.roof, 0]);
  for (let z = (loco ? -L + 3.6 : -L + 0.6); z < L && !low; z += 1.2) o.push([box(hw * 2 - 1.1, 0.03, 0.07, 0, H + 0.04, z), '#4c5258', 0]);
  if (!loco) for (const z of [-3.6, 3.6]) for (const k of [-1, 1]) o.push([box(1.5, 0.03, 0.34).rotateY(k * -0.62).translate(k * 0.56, H + 0.05, z), '#d8c27a', 0.3]);
  o.push(...bogie(-L + 2.6, 2.2), ...bogie(L - 2.6, 2.2), [box(hw * 1.5, 0.5, L * 2 - 7, 0, 0.72, 0), DARK, 0.3]);
  if (loco) { const a = Math.atan2(0.75, 1.1); o.push([box(5.1, 0.06, 1.35).rotateX(-PI / 2 + Math.atan2(1.0, 1.1)).translate(0, H - 1.26, -L + 0.68), TR.glass, 0.5], ...pair(sph(0.26, 1.75, 1.55, -L + 0.02, 1.3, 0.8, 0.5, 14), '#fff2c8', 2), ...pair(box(0.5, 0.12, 0.1, 1.75, 1.2, -L - 0.02), '#a11d1d', 0.5), [box(4.2, 0.5, 0.5, 0, 0.62, -L + 0.25), DARK, 0.9]); }
  o.push([box(4.6, 3.1, 0.55, 0, 2.5, L + 0.2), RUB, 0.1]);
  return o;
}
// 건널목 화물 열차 칸 (길이 9 · 폭 4)
const wagon = i => i === 0 ? [[loft([[4.1, 1, 3.5, 0.8], [-2.9, 1, 3.5, 0.8], [-3.5, 0.97, 2.5, 0.8], [-4.1, 0.9, 2.2, 0.8]].reverse(), 1.9, 0.3), '#a8631c', 0.6], ...stripes(-1.7, 1.7, 1.05, -4.12, 0.5, 0.06, 8), [box(3.0, 0.75, 0.06).rotateX(0.55).translate(0, 2.98, -3.26), TR.glass, 0.5], ...pair(sph(0.2, 1.2, 1.7, -4.08, 1, 1, 0.5), '#fff2c8', 2), ...pair(box(0.06, 0.8, 2.0, 1.9, 2.6, -1.2), TR.glass, 0.5), ...N(6, j => pair(box(0.05, 1.3, 0.12, 1.9, 2.3, 0.6 + j * 0.5), DARK, 0.9)).flat(), [cyl(0.28, 0.3, 0.5, 0, 3.7, 1.2), DARK, 0.9], ...bogie(-2.4), ...bogie(2.4), [box(3.4, 0.35, 8.2, 0, 0.85, 0), DARK, 0.9]]
  : i === 1 ? [[cyl(1.5, 1.5, 7.4, 0, 2.55, 0, 'z', 28), '#9aa39f', 0.9], ...[-1, 1].map(k => [sph(1.5, 0, 2.55, k * 3.7, 1, 1, 0.3, 24), '#9aa39f', 0.9]), ...[-2.5, 0, 2.5].map(z => [ring(1.52, 0.06, 30).translate(0, 2.55, z), DARK, 0.9]), [cyl(0.5, 0.5, 0.4, 0, 4.1, 0), DARK, 0.9], ...bogie(-2.4), ...bogie(2.4), [box(3.4, 0.35, 8.4, 0, 0.9, 0), DARK, 0.9]]
  : [[box(3.7, 2.5, 8.2, 0, 2.35, 0), '#3c5f66', 0.3], ...N(15, j => pair(box(0.1, 2.35, 0.2, 1.87, 2.35, -3.9 + j * 0.557), '#35545a', 0.3)).flat(), [box(3.5, 0.1, 8.0, 0, 3.62, 0), '#35545a', 0.3], ...bogie(-2.4), ...bogie(2.4), [box(3.4, 0.35, 8.4, 0, 0.9, 0), DARK, 0.9]];
// 굴 입구: 콘크리트 앞벽 + 흙더미. 앞벽이 z = 0, 안쪽이 +Z. 반 폭 w, 높이 h
const portal = (w, h, rw, c) => { const o = [], t = 1.1, arch = new THREE.Shape(); arch.moveTo(-w - t, -4); arch.lineTo(-w - t, h * 0.72); arch.quadraticCurveTo(-w - t, h + t, -w * 0.3, h + t + 0.3); arch.lineTo(w * 0.3, h + t + 0.3); arch.quadraticCurveTo(w + t, h + t, w + t, h * 0.72); arch.lineTo(w + t, -4); arch.lineTo(w, -4); arch.lineTo(w, h * 0.7); arch.quadraticCurveTo(w, h, w * 0.3, h); arch.lineTo(-w * 0.3, h); arch.quadraticCurveTo(-w, h, -w, h * 0.7); arch.lineTo(-w, -4);
  o.push([new THREE.ExtrudeGeometry(arch, { depth: 1.6, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 1, curveSegments: 8 }).translate(0, 0, -0.5), CONC, 0], [box(w * 2, h + 4, 0.1, 0, h / 2 - 2, 1.05), '#05060a', 0]);
  o.push([lump(sph(1, 0, 0, 0, rw, h + 3.4, 12, 30).translate(0, -1.5, 12.6), 0.5, 0.5), c, 0], [lump(sph(1, 0, 0, 0, rw * 0.7, h + 1, 9, 24).translate(rw * 0.2, -2.5, 20), 0.4, 0.6, 3), c, 0]);
  return o; };
// 길이 방향으로 단면을 밀어 만든 띠. F = [{x,y,z,t,r,u}], pts = 단면 [[가로, 세로]...] (닫힌 고리)
function sweep(F, pts) {
  const P = [], I = [], m = pts.length, at = (f, p) => [f.x + f.r[0] * p[0] + f.u[0] * p[1], f.y + f.r[1] * p[0] + f.u[1] * p[1], f.z + f.r[2] * p[0] + f.u[2] * p[1]];
  for (let j = 0; j < m; j++) { const a = pts[j], b = pts[(j + 1) % m], k = P.length / 3; for (const f of F) P.push(...at(f, a), ...at(f, b)); for (let i = 0; i < F.length - 1; i++) { const q = k + i * 2; I.push(q, q + 1, q + 3, q, q + 3, q + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const rect = (x, y, w, h) => [[x - w, y], [x - w, y + h], [x + w, y + h], [x + w, y]];

const glow = (c, o = 0.5, add = false) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending });
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
// 노면의 그 자리: 하프파이프에서는 벽을 따라 올라가고 기울어짐
const sq = { y: 0, a: 0 };
function spot(f, d, y, o) {
  let h = 0, a = 0; if (f.pipe) { surf(f, d, sq); h = sq.y; a = sq.a; } const c = Math.cos(a), s = Math.sin(a);
  for (const k of ['x', 'y', 'z']) { const r = f['r' + k], u = f['u' + k]; o['R' + k] = r * c + u * s; o['U' + k] = u * c - r * s; o['P' + k] = f['p' + k] + r * d + u * h + o['U' + k] * y; } return o;
}
// 길 바닥을 따라 휘는 띠
function strip(LAY, o, len, hw, y, vPer) {
  const n = Math.max(2, Math.ceil(len / 2)), P = [], U = [], I = [], q = {}, z = {};
  for (let i = 0; i <= n; i++) {
    const e = -len / 2 + len * i / n, f = LAY.at(o.br ? { br: o.br, bs: Math.max(0, Math.min(o.br.S.L, o.bs + e)) } : { s: LAY.wrap(o.s + e), br: null }, q);
    for (const k of [-1, 1]) { spot(f, o.d + k * hw, y, z); P.push(z.Px, z.Py, z.Pz); U.push((k + 1) / 2, (e + len / 2) / vPer); }
    if (i) { const a = i * 2; I.push(a - 2, a - 1, a + 1, a - 2, a + 1, a); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); g.computeBoundingSphere(); return g;
}
const MOUND = { garden: '#5f7a3c', frost: '#dfe8ee', vascular: '#7d4a48', factory: '#7b6f5c', ribosome: '#7b6f5c' };

export function buildMovers(LAY, map, th, quality) {
  const group = new THREE.Group(), list = [], F = {}, Z = {}, low = quality === 'low', mtx = M4(), vx = V3(), vy = V3(), vz = V3(), eye = V3(), carFar = (low ? 200 : 340) ** 2;
  // 길 위의 자리: +X 오른쪽 · +Y 위 · -Z 앞
  const seat = (obj, o, d, y = 0) => { const f = LAY.at(o, F); spot(f, d, y, Z); mtx.makeBasis(vx.set(Z.Rx, Z.Ry, Z.Rz), vy.set(Z.Ux, Z.Uy, Z.Uz), vz.set(-f.tx, -f.ty, -f.tz)); obj.quaternion.setFromRotationMatrix(mtx); obj.position.set(Z.Px, Z.Py, Z.Pz); return f; };
  const sh = o => { o.traverse(m => { if (m.isMesh) { m.castShadow = !low; m.receiveShadow = !low; } }); return o; };
  // 카메라 바로 앞을 지날 때는 작아져 화면을 가리지 않음 (카트는 카메라보다 5m 넘게 앞에 있어 부딪히는 곳에서는 그대로)
  const near = o => Math.max(0.001, Math.min(1, (o.position.distanceTo(eye) - 2.2) / 2.4));
  const add = (o, m, tick, far = 260) => { group.add(o); list.push({ o, m, tick, far: far * far, p: V3() }); return o; };
  const wet = (c, op = 1) => low ? new THREE.MeshLambertMaterial({ color: c, transparent: op < 1, opacity: op }) : new THREE.MeshStandardMaterial({ color: c, roughness: 0.16, metalness: 0, transparent: op < 1, opacity: op });
  const blob = new THREE.Mesh(new THREE.CircleGeometry(1, 24).rotateX(-PI / 2), glow('#0c1018', 0.3)), shade = r => { const b = blob.clone(); b.scale.setScalar(r); b.position.y = 0.05; return b; };
  const warnTex = canvasTex(128, 128, g => { g.translate(64, 64); g.strokeStyle = '#e0442c'; g.lineWidth = 8; g.beginPath(); g.arc(0, 0, 56, 0, 7); g.stroke(); g.fillStyle = 'rgba(224,68,44,.28)'; g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(-6, -34, 12, 42, 5); g.fill(); g.beginPath(); g.arc(0, 24, 7, 0, 7); g.fill(); });
  const warn = r => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: warnTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })); m.scale.setScalar(r); m.position.y = 0.06; m.visible = false; return m; };
  const wrapO = (m, e) => m.br ? { br: m.br, bs: Math.max(0, m.bs + e) } : { s: LAY.wrap(m.s + e), br: null };
  // 신호등 알: 켜진 색만 밝게
  const lampGeo = new THREE.SphereGeometry(0.3, 14, 10).scale(1, 1, 0.5), lamp = (x, y, z, r = 1) => { const m = new THREE.Mesh(lampGeo, new THREE.MeshBasicMaterial({ color: '#222' })); m.position.set(x, y, z); m.scale.setScalar(r); return m; };
  let ready = false; const mound = MOUND[map.theme] || '#6b6a58';

  for (const m of LAY.movers) {
    const g = new THREE.Group(), f0 = LAY.at(m, {}), W0 = m.w;
    if (m.type === 'train') { buildRailway(m); continue; }
    if (m.type === 'cross') { buildCross(m, g); continue; }
    if (m.type === 'roll') {
      const sk = BALL[m.skin] ? m.skin : 'virus', b = sh(mk('ball-' + sk, BALL[sk])), k = m.r / 1.7, s = shade(m.r); b.scale.setScalar(k); b.position.y = m.r; g.add(b, s); b.rotation.order = 'YXZ';
      add(g, m, () => { seat(g, wrapO(m, m.cs), m.d + m.cd); b.rotation.x = (m.cs / m.r) * -1; g.scale.setScalar(Math.max(0.001, Math.min(1, m.u * 14, (1 - m.u) * 14)) * near(g)); });
    } else if (m.type === 'walk') {
      const sk = WALK[m.skin] ? m.skin : 'bac', b = sh(mk('walk-' + sk, WALK[sk])), K = m.r / 1.6, legs = sk === 'crate'; g.add(b, shade(1.5)); b.scale.setScalar(K);
      // 걷는 몸짓: 디딜 때 눌리고 뜰 때 늘어남, 가는 쪽으로 몸을 돌리고 기울임
      add(g, m, t => { seat(g, m, m.d + m.cd); const dir = Math.cos(m.a), q = t * 5.5 + m.ph, hop = Math.abs(Math.sin(q)), sp = Math.min(1, Math.abs(dir) * 1.6); b.rotation.y = PI + dir * 0.95 + (legs ? Math.sin(q) * 0.25 : 0); b.position.y = hop * 0.22 * sp; b.rotation.z = Math.sin(q) * 0.07 * sp; b.rotation.x = -0.06 * sp; const y = 0.96 + hop * 0.07 * sp + Math.sin(t * 2 + m.ph) * 0.012; b.scale.set(K / Math.sqrt(y), K * y, K / Math.sqrt(y)); g.scale.setScalar(near(g)); });
    } else if (m.type === 'pend') {
      const pw = W0 + 1.5, ship = m.skin === 'ship';
      g.add(sh(mk('pendpost-' + pw.toFixed(1) + ship, () => [...gantry(pw, 9.5, ship ? '#7a5a3c' : STEEL, 0.7), ...pair(box(0.22, 4.6, 0.22).rotateZ(0.62).translate(pw - 1.4, 8.0, 0), ship ? '#7a5a3c' : STEEL, 0.9), [cyl(0.34, 0.34, 1.5, m.d, 9.6, 0, 'z', 18), DARK, 0.9], ...[-0.8, 0.8].map(z => [cyl(0.55, 0.55, 0.2, m.d, 9.6, z, 'z', 18), STEEL, 1])])));
      const arm = new THREE.Group(); arm.position.set(m.d, 9.6, 0); g.add(arm);
      arm.add(sh(mk('pend-' + (ship ? 'ship' : 'mace'), ship ? () => [[cyl(0.1, 0.1, 6.4, -0.9, -3.4, 0), STEEL, 1], [cyl(0.1, 0.1, 6.4, 0.9, -3.4, 0), STEEL, 1], [plate([[-2.6, 0.9], [-1.9, -0.6], [0, -1.05], [1.9, -0.6], [2.6, 0.9], [1.6, 0.35], [-1.6, 0.35]], 1.5).translate(0, -7.6, 0), '#7d3b2a', 0.5], ...[0.1, -0.25, -0.6].map((y, i) => [box(4.2 - i * 0.9, 0.06, 1.6, 0, -7.6 + y, 0), '#5a2a1e', 0.3]), [plate([[-2.68, 1.05], [-1.7, 0.5], [1.7, 0.5], [2.68, 1.05], [1.7, 0.26], [-1.7, 0.26]], 1.68).translate(0, -7.6, 0), '#b99a5b', 0.9], ...[-0.9, 0, 0.9].map(x => [box(0.5, 0.12, 1.2, x, -7.05, 0), '#8a6a45', 0])]
        : () => [...chain(0, -0.3, -6.5, 0.2), [lump(sph(1.45, 0, -8, 0, 1, 1, 1, 30), 0.02, 5), '#565d65', 0.9], [ring(1.44, 0.13, 34).rotateX(PI / 2).translate(0, -8, 0), '#7d858d', 1], [cyl(0.3, 0.42, 0.35, 0, -6.55, 0), '#7d858d', 1], ...dirs(20).map(d => [onDir(cone(0.26, 0.62, 0, 0.24, 0, 10), d, 1.38).translate(0, -8, 0), '#98a0a8', 1])])));
      const s = shade(1.6); g.add(s); seat(g, m, 0);
      add(g, m, () => { arm.rotation.z = m.a; s.position.x = m.d + m.cd; s.scale.setScalar(1.7 - m.cy * 0.12); });
    } else if (m.type === 'press') {
      const ice = m.skin === 'icicle', cr = m.skin === 'crystal' || ice, pw = W0 + 1.3, col = ice ? ['#b9d3e0', '#9cc2d6', '#dcebf2'] : ['#8f6aa6', '#6c4a8a', '#b79ac6'];
      if (!LAY.movers.some(q => q !== m && q.type === 'press' && q.ph < m.ph && q.br === m.br && Math.abs((m.br ? q.bs : q.s) - (m.br ? m.bs : m.s)) < 1)) g.add(sh(mk('pressf-' + pw.toFixed(1) + (cr ? m.skin : ''), () => cr ? [[lump(tube([[-pw, -1, 0], [-pw, 4, 0], [-pw * 0.72, 7.4, 0], [0, 8.8, 0], [pw * 0.72, 7.4, 0], [pw, 4, 0], [pw, -1, 0]], 0.95, 60, 12), 0.18, 1.6), ice ? '#c3d8e3' : '#5f5a62', ice ? 0.3 : 0], ...N(11, i => { const u = (i - 5) / 5 * 0.82; return [new THREE.ConeGeometry(0.2 + 0.1 * (i % 3), 1.0 + (i % 3) * 0.5, ice ? 9 : 6).rotateX(PI).translate(u * pw, 8.1 - u * u * 3.2 - 0.4, (i % 2 - 0.5) * 0.6), col[i % 3], 0.5]; })]
        : [...gantry(pw, 8.0, '#b8862a', 0.7), [box(3.4, 1.5, 1.7, 0, 8.5, 0), '#8f6a24', 0.5], ...stripes(-1.7, 1.7, 7.95, 0.88, 0.35, 0.05, 9), ...pair(cyl(0.18, 0.18, 3.2, 1.3, 9.0, 0.5, 'y', 10), DARK, 0.9)])));
      const hd = new THREE.Group(); hd.position.x = m.d; g.add(hd);
      hd.add(sh(mk('press-' + (cr ? m.skin : 'plate'), cr ? () => [[new THREE.ConeGeometry(1.2, 4.4, ice ? 12 : 6).rotateX(PI).translate(0, 2.2, 0), col[1], 0.5], ...N(6, (i, a) => [new THREE.ConeGeometry(0.55, 2.4 + (i % 3) * 0.6, ice ? 10 : 6).rotateX(PI).translate(Math.cos(a) * 1.35, 3.0, Math.sin(a) * 1.15), col[i % 2 ? 0 : 2], 0.5]), [lump(cyl(2.1, 1.7, 0.9, 0, 4.4, 0, 'y', 14), 0.1, 3), ice ? '#dbe8ef' : '#5f5a62', ice ? 0.3 : 0]]
        : () => [[cyl(2.45, 2.55, 0.8, 0, 0.55, 0, 'y', 34), '#555d65', 0.9], [cyl(2.62, 2.62, 0.18, 0, 0.16, 0, 'y', 34), '#2a2e33', 0.1], ...N(16, (i, a) => [box(0.5, 0.34, 0.08).rotateY(-a + PI / 2).translate(Math.cos(a) * 2.53, 0.66, Math.sin(a) * 2.53), i % 2 ? '#202226' : HZ, 0.3]), ...N(8, (i, a) => [cyl(0.16, 0.16, 0.16, Math.cos(a) * 2.0, 1.02, Math.sin(a) * 2.0, 'y', 6), '#9aa2aa', 1]), [cyl(1.0, 1.25, 0.6, 0, 1.2, 0, 'y', 24), '#555d65', 0.9], [cyl(0.5, 0.5, 8, 0, 4.8, 0, 'y', 20), '#c3cad0', 1], ...pair(cyl(0.16, 0.16, 7, 1.25, 4.4, 0, 'y', 12), '#c3cad0', 1)])));
      const w = warn(m.r); w.position.x = m.d; g.add(w); seat(g, m, 0);
      add(g, m, t => { hd.position.y = m.h * (cr ? 4.4 : 4.9); hd.position.x = m.d + (m.warn && cr ? Math.sin(t * 60) * 0.05 : 0); w.visible = m.warn || m.h < 0.9 && m.h > 0 && m.on; w.material.opacity = 0.55 + 0.45 * Math.sin(t * 22); });
    } else if (m.type === 'spin') {
      const R = W0 * 0.94, sk = ['cup', 'flower'].includes(m.skin) ? m.skin : 'bar', b = new THREE.Group(); g.add(b);
      b.add(sh(mk('spin-' + sk + R.toFixed(1), sk === 'cup' ? () => [[new THREE.LatheGeometry([[0, 0.15], [0.9, 0.15], [1.05, 0.3], [1.35, 1.0], [1.55, 1.75], [1.46, 1.75], [1.25, 1.0], [0, 0.95]].map(p => new THREE.Vector2(...p)), 34), '#d8d3c6', 0.5], [cyl(1.42, 1.42, 0.05, 0, 1.55, 0, 'y', 30), '#5a3520', 0.5], [ring(1.5, 0.04, 34).rotateX(PI / 2).translate(0, 1.76, 0), '#b5923f', 1], [ring(1.33, 0.05, 34).rotateX(PI / 2).translate(0, 1.05, 0), '#3f6f86', 0.5], ...pair(cyl(0.3, 0.3, R - 1.2, (R + 1.2) / 2, 0.85, 0, 'x', 18), '#8b5a34', 0.3), ...[0.45, 0.68, 0.9].flatMap(u => pair(cyl(0.34, 0.34, 0.16, R * u, 0.85, 0, 'x', 18), '#b5923f', 1)), ...pair(sph(0.55, R - 0.3, 0.85, 0), '#8b5a34', 0.3)]
        : sk === 'flower' ? () => [[lump(cyl(1.05, 1.35, 0.9, 0, 0.45, 0, 'y', 24), 0.05, 4), '#5c7a3a', 0], [sph(1.0, 0, 1.1, 0, 1, 0.55, 1, 24), '#a8741f', 0], ...dirs(70).filter(d => d.y > 0.05).map(d => [onDir(cone(0.07, 0.2, 0, 0.06, 0, 5), d, 1).scale(1, 0.55, 1).translate(0, 1.1, 0), '#d9a63a', 0]), ...pair(lump(sph(1, (R + 1) / 2, 0.85, 0, (R - 1) / 2, 0.16, 0.85, 26), 0.04, 3), '#c97a9a', 0.3), ...pair(box(R - 2, 0.06, 0.1, (R + 1) / 2, 1.0, 0), '#a8557a', 0.3), ...[1, 2, 4, 5].map(i => [sph(0.85, 0, 0, 0, 1, 0.14, 0.6, 18).rotateZ(0.2).translate(1.35, 0.85, 0).rotateY(i * PI / 3), '#d493ad', 0.3])]
        : () => [[cyl(0.95, 1.3, 1.5, 0, 0.75, 0, 'y', 28), '#4f575f', 0.9], [cyl(0.7, 0.9, 0.45, 0, 1.7, 0, 'y', 24), '#8e979f', 1], ...N(8, (i, a) => [cyl(0.08, 0.08, 0.12, Math.cos(a) * 1.05, 1.5, Math.sin(a) * 1.05, 'y', 6), '#9aa2aa', 1]), ...N(14, i => [cyl(0.42, 0.42, R * 2 / 14, -R + R * 2 * (i + 0.5) / 14, 0.85, 0, 'x', 20), i % 2 ? '#8f2a22' : '#cfd3d4', 0.3]), ...pair(cyl(0.5, 0.5, 0.3, R, 0.85, 0, 'x', 20), RUB, 0.1)])));
      g.add(shade(1.6)); seat(g, m, m.d); add(g, m, () => { b.rotation.y = m.a - PI / 2; });
    } else if (m.type === 'gate') {
      const pw = W0 + 1.1; g.add(sh(mk('gate-' + pw.toFixed(1), () => [[lump(tube([[-pw, -1, 0], [-pw, 3.6, 0], [-pw * 0.72, 5.7, 0], [0, 6.5, 0], [pw * 0.72, 5.7, 0], [pw, 3.6, 0], [pw, -1, 0]], 0.85, 64, 14), 0.1, 1.9), '#8f4a46', 0.5], ...N(9, i => { const u = (i - 4) / 4.6; return [lump(ring(0.92, 0.12, 18).rotateY(PI / 2), 0.02, 6).rotateZ(-u * 1.1).translate(u * pw, 6.5 - u * u * 2.2, 0), '#a8635a', 0.5]; })])));
      // 판막: 얇은 막 + 힘줄
      const leaf = k => { const q = new THREE.Group(), w = W0; q.add(sh(mk('leaf-' + w.toFixed(1) + k, () => { const p = [[0, 0.1], [w * 0.55, 0], [w * 0.98, 0.5], [w * 0.98, 3.6], [w * 0.6, 4.5], [w * 0.2, 4.9], [0, 5]].map(a => [a[0] - w, a[1]]); const g = plate(k < 0 ? p : p.map(a => [-a[0], a[1]]), 0.4, true, 0.08); return [[lump(g, 0.05, 1.6), '#b3736a', 0.5], ...[1.0, 1.9, 2.8, 3.7].map((y, i) => [taper([[k * w * 0.95, y, 0.28], [k * w * 0.55, y + 0.25, 0.34], [k * w * 0.1, y + (i - 1.5) * 0.25, 0.3]], 0.1, 0.04, 12, 7), '#d3a89a', 0.5])]; }))); g.add(q); return q; };
      const A = leaf(-1), B = leaf(1); seat(g, m, 0); add(g, m, () => { A.position.x = -(1 - m.l) * W0 * 0.93; B.position.x = (1 - m.rr) * W0 * 0.93; });
    } else if (m.type === 'geyser') {
      const ac = m.skin === 'acid' || map.theme === 'acid', c = ac ? ['#b5c65a', '#e3e9b8', '#6d6a3c'] : map.theme === 'cave' ? ['#c98a4f', '#ecd6b4', '#6e5040'] : ['#9cc3d2', '#e4eff3', '#6a7478'];
      g.add(sh(mk('vent-' + c[0], () => [[lump(new THREE.TorusGeometry(1.8, 0.42, 10, 34).rotateX(PI / 2).scale(1, 0.5, 1), 0.1, 3), c[2], 0], [cyl(1.6, 1.6, 0.06, 0, 0.05, 0, 'y', 26), c[0], 0.5], ...N(13, (i, a) => [lump(sph(0.24 + 0.1 * (i % 3), Math.cos(a) * (2.1 + 0.15 * (i % 2)), 0.06, Math.sin(a) * (2.1 + 0.15 * (i % 2)), 1, 0.65, 1, 10), 0.05, 6), c[2], 0])])));
      // 분수: 아래가 넓은 물기둥 여러 가닥이 우산처럼 퍼져 떨어지고 물방울이 튐
      const col = new THREE.Group(), ma = glow(c[0], 0.55), mb = glow(c[1], 0.7), up = new THREE.Group(), top = new THREE.Group(); g.add(col); col.add(up, top); ma.side = mb.side = THREE.FrontSide;
      up.add(new THREE.Mesh(new THREE.CylinderGeometry(0.45, 1.5, 1, 16, 1, true).translate(0, 0.5, 0), ma), ...N(5, i => new THREE.Mesh(taper([[Math.cos(i * 1.26) * 1.25, 0, Math.sin(i * 1.26) * 1.25], [Math.cos(i * 1.26 + 0.9) * 0.75, 0.5, Math.sin(i * 1.26 + 0.9) * 0.75], [Math.cos(i * 1.26 + 1.8) * 0.4, 1, Math.sin(i * 1.26 + 1.8) * 0.4]], 0.22, 0.12, 12, 6), mb)));
      for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2, r = i % 2 ? 2.5 : 3.3, C = Math.cos(a), D = Math.sin(a); top.add(new THREE.Mesh(taper([[C * 0.2, -0.3, D * 0.2], [C * r * 0.45, 1.0 - i % 2 * 0.3, D * r * 0.45], [C * r * 0.85, 0.2, D * r * 0.85], [C * r, -1.9 - i % 3 * 0.4, D * r]], 0.3, 0.03, 14, 7), i % 2 ? mb : ma), new THREE.Mesh(sph(0.14, C * (r + 0.25), -2.4 - i % 3 * 0.5, D * (r + 0.25), 0.8, 1.3, 0.8, 8), mb)); }
      const bub = N(6, i => { const b = new THREE.Mesh(sph(0.26, 0, 0, 0, 1, 1, 1, 10), mb); b.userData.i = i; g.add(b); return b; }), w = warn(m.r); g.add(w); seat(g, m, m.d);
      add(g, m, t => { col.visible = m.h > 0.02; const h = Math.max(0.05, m.h * 7.5 + Math.sin(t * 18) * 0.2); up.scale.set(1 + Math.sin(t * 15) * 0.06, h, 1 + Math.sin(t * 15) * 0.06); up.rotation.y = t * 3; top.position.y = h - 0.2; top.rotation.y = -t * 1.4; top.scale.set(0.35 + m.h * 0.65 + Math.sin(t * 13) * 0.04, 0.6 + m.h * 0.4 + Math.sin(t * 9) * 0.1, 0.35 + m.h * 0.65 + Math.sin(t * 13) * 0.04); w.visible = m.warn; w.material.opacity = 0.55 + 0.45 * Math.sin(t * 20);
        for (const b of bub) { const u = (t * (m.warn ? 2.2 : 0.7) + b.userData.i / 6) % 1, a = b.userData.i * 2.1; b.visible = !col.visible; b.position.set(Math.cos(a) * 1.0, 0.1 + u * (m.warn ? 1.6 : 0.4), Math.sin(a) * 1.0); b.scale.setScalar((1 - u) * (m.warn ? 1.5 : 0.8)); } });
    } else if (m.type === 'wind') {
      const n = Math.max(2, Math.round(m.len / 22)), fans = [];
      for (let i = 0; i < n; i++) for (const k of [-1, 1]) {
        const e = -m.len / 2 + m.len * (i + 0.5) / n, o = wrapO(m, e), q = new THREE.Group(), bl = new THREE.Group(); const wd = LAY.at(o, F).w;
        q.add(sh(mk('fan', () => [[box(1.2, 0.3, 1.2, 0, 0.1, 0.2), CONC, 0], [cyl(0.2, 0.3, 2.2, 0, 1.0, 0.25), STEEL, 0.9], [new THREE.LatheGeometry([[1.75, -0.35], [1.66, -0.3], [1.6, 0.5], [1.72, 0.5], [1.75, -0.35]].map(p => new THREE.Vector2(...p)).reverse(), 36).rotateX(PI / 2).translate(0, 3.4, 0), '#b9791f', 0.5], ...[0.55, 0.95, 1.35].map(r => [ring(r, 0.025, 30).translate(0, 3.4, -0.3), '#9aa2aa', 1]), ...N(6, (j, a) => [box(3.2, 0.03, 0.03).rotateZ(a / 2).translate(0, 3.4, -0.3), '#9aa2aa', 1]), [cyl(0.4, 0.4, 0.7, 0, 3.4, 0.35, 'z'), DARK, 0.9]]))); bl.position.set(0, 3.4, 0);
        bl.add(mk('blade', () => [...N(5, (j, a) => [box(0.55, 1.35, 0.05).rotateY(0.55).translate(0, 0.85, 0).rotateZ(a), '#6f7880', 0.9]), [sph(0.26, 0, 0, -0.08, 1, 1, 0.7), '#3d444c', 0.9]])); q.add(bl); q.userData = { bl, k };
        const h = new THREE.Group(); seat(h, o, k * (wd + 1.7)); q.rotation.y = k * PI / 2; h.add(q); g.add(h); fans.push(q);
      }
      const nS = low ? 14 : 30, st = new THREE.InstancedMesh(new THREE.PlaneGeometry(2.6, 0.05), glow('#eef4f6', 0.4), nS), mm = M4(); g.add(st); st.frustumCulled = false;
      add(g, m, (t, dt) => { for (const q of fans) q.userData.bl.rotation.z += dt * 26 * m.a * q.userData.k; const amp = Math.abs(m.a), sg = Math.sign(m.a); st.material.opacity = amp * 0.45; for (let i = 0; i < nS; i++) { const u = ((t * 0.9 + i * 0.377) % 1), f = LAY.at(wrapO(m, (((i * 0.618) % 1) - 0.5) * m.len), F), d = (u * 2 - 1) * sg * f.w, y = 0.6 + (i * 0.271 % 1) * 2.6; spot(f, d, y, Z); mm.makeBasis(vx.set(Z.Rx, Z.Ry, Z.Rz), vy.set(Z.Ux, Z.Uy, Z.Uz), vz.set(-f.tx, -f.ty, -f.tz)).scale(V3(0.5 + amp, 1, 1)).setPosition(Z.Px, Z.Py, Z.Pz); st.setMatrixAt(i, mm); } st.instanceMatrix.needsUpdate = true; });
      list[list.length - 1].at = V3(f0.px, f0.py, f0.pz);
    } else if (m.type === 'belt') {
      // 고무 컨베이어: 가는 쪽 화살표. 거꾸로 가는 벨트는 붉은색
      const bad = m.v < 0, c = bad ? '#b8342a' : '#d9a02a';
      const tex = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#2b2e33'; x.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) { x.fillStyle = y % 32 ? 'rgba(255,255,255,.045)' : 'rgba(0,0,0,.28)'; x.fillRect(0, y, w, 5); } for (const y of [0, 128]) { x.fillStyle = c; x.globalAlpha = y ? 0.95 : 0.7; x.beginPath(); x.moveTo(48, y + 92); x.lineTo(128, y + 30); x.lineTo(208, y + 92); x.lineTo(208, y + 116); x.lineTo(128, y + 56); x.lineTo(48, y + 116); x.fill(); } x.globalAlpha = 1; for (const s of [0, w - 20]) { x.fillStyle = '#8b939a'; x.fillRect(s, 0, 20, h); x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(s ? s : 17, 0, 3, h); } });
      const key = { map: tex, emissive: '#ffffff', emissiveIntensity: th.night ? 0.3 : 0.06, emissiveMap: tex, polygonOffset: true, polygonOffsetFactor: -2 };
      tex.wrapT = THREE.RepeatWrapping; if (bad) tex.repeat.y = -1; const me = new THREE.Mesh(strip(LAY, m, m.len, m.hw, 0.045, 7), low ? new THREE.MeshLambertMaterial(key) : new THREE.MeshStandardMaterial({ ...key, roughness: 0.62 })); me.receiveShadow = !low; g.add(me);
      add(g, m, t => { tex.offset.y = -((t * (bad ? 0.9 : 2.1)) % 1) * (bad ? -1 : 1); }); list[list.length - 1].at = V3(f0.px, f0.py, f0.pz);
    } else if (m.type === 'goo') {
      const c = { nectar: ['#b87a1e', '#d9a548'], clot: ['#6e1420', '#96303a'], slime: ['#6f8a34', '#9db25a'] }[m.skin] || ['#6f8a34', '#9db25a'], hw = Math.min(m.hw, W0 - 0.3), hl = m.len / 2;
      // 가장자리가 도톰한 웅덩이
      const puddle = (() => { const P = [], I = [], n = 44, R = [[1, 0], [0.97, 0.05], [0.9, 0.085], [0.6, 0.07], [0, 0.06]]; R.forEach(([k, y]) => { for (let i = 0; i < n; i++) { const a = i / n * PI * 2, r = k * (0.9 + 0.07 * Math.sin(a * 5 + m.ph) + 0.05 * Math.sin(a * 9)); P.push(Math.cos(a) * hw * r, y + 0.03, Math.sin(a) * hl * r); } }); for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; I.push(a, a + n, b, b, a + n, b + n); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setIndex(I); q.computeVertexNormals(); return q; })();
      const pm = new THREE.Mesh(puddle, wet(c[0], 0.93)); pm.receiveShadow = !low; g.add(pm); const bm = wet(c[1], 0.85), bs = N(7, i => { const b = new THREE.Mesh(sph(0.34, 0, 0, 0, 1, 0.6, 1, 12), bm); b.position.set(Math.cos(i * 2.4) * hw * 0.6 * (0.3 + i / 9), 0.06, Math.sin(i * 2.4) * hl * 0.7 * (0.3 + i / 9)); g.add(b); return b; });
      seat(g, m, m.d); add(g, m, t => bs.forEach((b, i) => { const u = (t * 0.45 + i * 0.37) % 1; b.scale.setScalar(u < 0.85 ? u * 1.15 : Math.max(0.01, (1 - u) * 3)); }));
    }
  }

  // ------------------------------------------------------------ 급행열차: 고가 선로 + 달리는 칸 + 양 끝 굴
  function buildRailway(m) {
    const r = m.rail, L = r.L, g = new THREE.Group(), up = [0, 1, 0];
    const fr = u => { const c = Math.max(0, Math.min(L, u)), f = r.frame(c), t = f.t, l = Math.hypot(t[0], t[2]) || 1, R = [-t[2] / l, 0, t[0] / l], e = u - c; return { x: f.x + t[0] * e, y: f.y + t[1] * e, z: f.z + t[2] * e, t, r: R, u: [R[1] * t[2] - R[2] * t[1], R[2] * t[0] - R[0] * t[2], R[0] * t[1] - R[1] * t[0]], s: f.s }; };
    const FS = []; for (let u = -3; u <= L + 3; u += 3) FS.push(fr(u));
    const jobs = [[sweep(FS, rect(0, -1.35, 2.9, 0.85)), CONC, 0], [sweep(FS, rect(0, -2.2, 1.5, 0.9)), '#8f8d86', 0], ...[-1, 1].flatMap(k => [[sweep(FS, rect(k * 2.2, -0.2, 0.09, 0.2)), '#8b8f94', 1], [sweep(FS, rect(k * 2.85, -0.5, 0.14, 0.45)), '#b3b0a8', 0]])];
    for (let u = 8; u < L; u += 22) { const f = fr(u), a = Math.atan2(f.r[2], f.r[0]); jobs.push([new THREE.CylinderGeometry(1.0, 1.25, 16, 14).translate(f.x, f.y - 10.1, f.z), CONC, 0], [new THREE.BoxGeometry(5.2, 0.9, 2.0).rotateY(-a).translate(f.x, f.y - 2.5, f.z), '#99978f', 0]); }
    const key = 'rail-' + map.id + r.i, tm = mk(key, () => jobs); tm.castShadow = tm.receiveShadow = !low; g.add(tm);
    // 침목
    const nS = Math.floor(L / (low ? 2.4 : 1.5)), sl = new THREE.InstancedMesh(mk('sleeper', () => [[box(5.0, 0.18, 0.42), '#5d5852', 0]]).geometry, toonMat(), nS), mm = M4();
    const basis = f => mm.makeBasis(vx.set(...f.r), vy.set(...f.u), vz.set(-f.t[0], -f.t[1], -f.t[2])).setPosition(f.x, f.y, f.z);
    for (let i = 0; i < nS; i++) { const f = fr((i + 0.5) * L / nS); f.y -= 0.34; sl.setMatrixAt(i, basis(f)); } sl.receiveShadow = !low; sl.frustumCulled = false; g.add(sl);
    for (const e of [0, 1]) { const f = fr(e ? L : 0), q = mk('portal' + mound, () => portal(4.5, 6.6, 7.4, mound)); q.position.set(f.x, f.y, f.z); mm.makeBasis(vx.set(...f.r), vy.set(...up), vz.set(-f.t[0], 0, -f.t[2]).normalize()); q.quaternion.setFromRotationMatrix(mm); if (e) q.rotateY(PI); sh(q); g.add(q); }
    // 칸: 0 번 = 기관차. 굴 안의 칸은 그리지 않음
    const max = Math.ceil(L / CAR) + 3, car = new THREE.InstancedMesh(mk('traincar' + low, () => carList(false, low)).geometry, toonMat(), max), loco = new THREE.InstancedMesh(mk('trainloco' + low, () => carList(true, low)).geometry, toonMat(), 3);
    for (const q of [car, loco]) { q.castShadow = q.receiveShadow = !low; q.frustumCulled = false; g.add(q); }
    add(g, m, t => {
      const H = (t + r.ph) * r.v, slots = Math.round(r.cyc / CAR); let a = 0, b = 0;
      for (let j = Math.ceil((H - L) / CAR - 1); j < (H + CAR) / CAR && a < max; j++) { const u = H - (j + 0.5) * CAR; if (u < -CAR * 0.5 || u > L + CAR * 0.5) continue; const i = ((j % slots) + slots) % slots; if (i >= r.cars) continue; const f = fr(u); if (ready && eye.distanceToSquared(vx.set(f.x, f.y, f.z)) > carFar) continue; basis(f); if (i) car.setMatrixAt(a++, mm); else if (b < 3) loco.setMatrixAt(b++, mm); }
      car.count = a; loco.count = b; car.instanceMatrix.needsUpdate = loco.instanceMatrix.needsUpdate = true;
    }, 1e5);
  }
  // ------------------------------------------------------------ 건널목: 선로 · 화물 열차 · 차단기 · 경보등
  function buildCross(m, g) {
    const w = m.w, X = m.span + 3, f = LAY.at(m, {}), q = mk('cross-' + map.id + w.toFixed(1), () => [...pair(box(X - w - 0.6, 0.7, 5.4, (X + w + 0.6) / 2, -0.38, 0), '#77716a', 0), ...[-1, 1].map(k => [box(X * 2, 0.1, 0.12, 0, 0.05, k * 1.3), '#8b8f94', 1]), ...N(3, i => [box(w * 2 + 1, 0.06, 0.95, 0, 0.02, (i - 1) * 1.0 * 0.98), '#4b463f', 0]), ...N(Math.floor((X - w) / 1.3), i => pair(box(0.42, 0.14, 4.0, w + 1 + i * 1.3, 0.0, 0), '#5d5852', 0)).flat()]);
    sh(q); g.add(q);
    for (const k of [-1, 1]) { const p = mk('portalS' + mound, () => portal(2.7, 4.7, 5.6, mound)); p.position.set(k * X, 0, 0); p.rotation.y = k * PI / 2; sh(p); g.add(p); }
    const cars = N(m.cars, i => { const c = mk('wagon' + Math.min(i, 2), () => wagon(Math.min(i, 2))); c.rotation.y = m.dir > 0 ? -PI / 2 : PI / 2; sh(c); g.add(c); return c; });
    // 차단기 한 쌍 (들어오는 쪽) + X 표지 + 번갈아 깜박이는 등
    const arms = [], lamps = [];
    for (const k of [-1, 1]) {
      const post = new THREE.Group(); post.position.set(k * (w + 1.3), 0, 5.6); g.add(post);
      post.add(sh(mk('xpost', () => [[box(0.9, 0.35, 0.9, 0, 0.1, 0), CONC, 0], [cyl(0.11, 0.13, 4.6, 0, 2.3, 0), W, 0.5], ...[-1, 1].map(j => [box(1.9, 0.26, 0.06).rotateZ(j * 0.6).translate(0, 4.5, 0.14), W, 0.3]), [box(1.5, 0.62, 0.14, 0, 3.3, 0.12), '#1d1f22', 0.3], [box(0.5, 0.9, 0.6, 0, 1.1, -0.35), DARK, 0.9]])));
      const L1 = lamp(-0.42, 3.3, 0.22, 0.75), L2 = lamp(0.42, 3.3, 0.22, 0.75); post.add(L1, L2); lamps.push([L1, L2]);
      const arm = new THREE.Group(); arm.position.set(0, 1.25, -0.35); arm.add(sh(mk('xarm' + w.toFixed(1) + k, () => [...N(8, i => [box((w + 0.9) / 8, 0.16, 0.1, -k * (w + 0.9) * (i + 0.5) / 8, 0, 0), i % 2 ? '#a82a22' : W, 0.3]), [box(0.8, 0.4, 0.3, k * 0.6, 0, 0), DARK, 0.9]]))); post.add(arm); arms.push([arm, k]);
    }
    seat(g, m, 0); let dn = 0;
    add(g, m, (t, dt) => {
      const on = m.warn || m.on; dn += ((on ? 1 : 0) - dn) * Math.min(1, dt * 4);
      for (const [a, k] of arms) a.rotation.z = -k * (1 - dn) * 1.45;
      for (const [a, b] of lamps) { const z = Math.sin(t * 9) > 0; a.material.color.set(on && z ? '#ff3a22' : '#2a0c0a'); b.material.color.set(on && !z ? '#ff3a22' : '#2a0c0a'); }
      cars.forEach((c, i) => { const x = m.h - (i + 0.5) * 9; c.visible = Math.abs(x) < X + 5; c.position.set(x * m.dir, 0.1, 0); });
    }, 330);
  }

  // 튀어 오르는 버섯
  for (const sp of LAY.springs) {
    const c = { garden: '#9c3b2a', frost: '#5f8aa3', brain: '#a5647f', gut: '#a8622e' }[map.theme] || '#9c4a3a';
    const g = new THREE.Group(), b = mk('shroom' + c, () => [[lump(cyl(0.62, 0.9, 0.8, 0, 0.3, 0, 'y', 22), 0.04, 4), '#d6c6a6', 0], [lump(new THREE.SphereGeometry(1.85, 34, 14, 0, PI * 2, 0, PI * 0.5).scale(1, 0.5, 1).translate(0, 0.62, 0), 0.04, 2.4), c, 0.5], ...N(30, (i, a) => [box(1.2, 0.14, 0.03).translate(1.15, 0.58, 0).rotateY(a), '#cbb58f', 0]), [cyl(1.84, 1.5, 0.08, 0, 0.62, 0, 'y', 34), '#b89f78', 0], ...N(15, (i, a) => { const e = 0.35 + (i * 0.618 % 1) * 0.95, q = a * 4.1, s = Math.sin(e), h = Math.cos(e); return [lump(sph(0.13 + 0.07 * (i % 3), Math.cos(q) * s * 1.83, 0.64 + h * 0.93, Math.sin(q) * s * 1.83, 1, 0.45, 1, 9), 0.02, 9), '#e2d6ba', 0]; })]);
    sh(b); g.add(b, shade(1.9)); const ar = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.7, 4), glow('#f2d27a', 0.8)); g.add(ar); seat(g, sp, sp.d); sp.hitT = -9;
    add(g, null, t => { const e = t - sp.hitT, k = e >= 0 && e < 0.7 ? Math.sin(e * 22) * 0.38 * (1 - e / 0.7) : Math.sin(t * 2.2 + sp.s) * 0.02; b.scale.set(1 - k * 0.5, 1 + k, 1 - k * 0.5); ar.position.y = 2.6 + Math.sin(t * 5) * 0.25; ar.rotation.y = t * 2; });
  }
  // 갈림길 문(도로 표지판) · 대포
  const sign = (txt, c0) => {
    const t = canvasTex(512, 128, (x, w, h) => { x.fillStyle = '#e8ebe8'; x.fillRect(0, 0, w, h); x.fillStyle = c0; x.beginPath(); x.roundRect(7, 7, w - 14, h - 14, 14); x.fill(); const l = x.createLinearGradient(0, 0, w, h); l.addColorStop(0, 'rgba(255,255,255,.12)'); l.addColorStop(0.5, 'rgba(255,255,255,0)'); l.addColorStop(1, 'rgba(0,0,0,.18)'); x.fillStyle = l; x.fillRect(7, 7, w - 14, h - 14); x.font = '700 58px "Pretendard","Noto Sans KR",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#f4f5f0'; const k = Math.min(1, 350 / x.measureText(txt).width); x.save(); x.translate(w / 2 + 34, h / 2 + 3); x.scale(k, 1); x.fillText(txt, 0, 0); x.restore(); x.beginPath(); x.moveTo(62, 26); x.lineTo(92, 62); x.lineTo(72, 62); x.lineTo(72, 102); x.lineTo(52, 102); x.lineTo(52, 62); x.lineTo(32, 62); x.fill(); });
    const key = { map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: th.night ? 0.5 : 0.12 }, m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.25), low ? new THREE.MeshLambertMaterial(key) : new THREE.MeshStandardMaterial({ ...key, roughness: 0.45 })); return m;
  };
  for (const b of LAY.branches) {
    const g = new THREE.Group();
    if (!b.fly) {
      const w = b.wb, sw = Math.min(w * 1.75, 8); g.add(sh(mk('arch' + w, () => [...gantry(w + 0.9, 5.6), [box(sw + 0.16, sw * 0.25 + 0.16, 0.12, 0, 6.35, 0.38), DARK, 0.9], ...[-0.4, 0.4].map(u => [box(0.12, 1.4, 0.12, u * sw, 6.2, 0.3), STEEL, 0.9])])));
      const s = sign(b.name || '지름길', b.deck ? '#7a4a12' : '#1f5a44'); s.scale.setScalar(sw); s.position.set(0, 6.35, 0.46); g.add(s); seat(g, { br: b, bs: b.g0 + 7 }, 0); add(g, null, () => {}, 240);
      if (b.deck) {     // 기차가 오는지 알려 주는 신호등: 초록이면 타도 됨
        const p = new THREE.Group(), R = lamp(0, 5.15, 0.3), G = lamp(0, 4.35, 0.3), back = b.g0 - 24, at = { s: LAY.wrap(b.m0 - 24), br: null }, f = LAY.at(at, F), len = b.jump[1] - b.jump[0];
        p.add(sh(mk('signal', () => [[box(0.9, 0.35, 0.9, 0, 0.1, 0), CONC, 0], [cyl(0.12, 0.15, 5.4, 0, 2.6, 0), STEEL, 0.9], [box(0.9, 1.9, 0.4, 0, 4.75, 0), '#1d1f22', 0.3], ...[5.15, 4.35].map(y => [new THREE.CylinderGeometry(0.36, 0.36, 0.4, 16, 1, true, -PI / 2, PI).rotateX(PI / 2).translate(0, y, 0.36), '#1d1f22', 0.3])])), R, G);
        const t2 = sign('초록불에 타기', '#2c3138'); t2.scale.setScalar(3.2); t2.position.set(0, 3.1, 0.24); p.add(t2, new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.9, 0.08).translate(0, 3.1, 0.16), t2.material.clone())); p.children[p.children.length - 1].material.map = p.children[p.children.length - 1].material.emissiveMap = null; p.children[p.children.length - 1].material.color.set('#3d444c'); p.children[p.children.length - 1].material.emissiveIntensity = 0;
        seat(p, at, b.side * (f.w + 1.8));
        add(p, null, t => { const q = t + (b.jump[0] - back) / 42, ok = LAY.deckRoom(b, b.jump[0], q) > 30 && LAY.deckRoom(b, b.jump[1], q + len / 45) > 4; R.material.color.set(ok ? '#2a0c0a' : '#ff3a22'); G.material.color.set(ok ? '#3dff8a' : '#0a2414'); }, 300);
      }
      continue;
    }
    // 대포: 입구 포신 + 하늘길 고리
    const col = { sky: '#4f7896', space: '#5d5a7c', gut: '#96583a' }[map.theme] || '#8a6a2e', cg = sh(mk('cannon' + col, () => { const q = new THREE.LatheGeometry([[2.5, -1.4], [2.95, -1.2], [2.95, 0], [2.6, 0.3], [2.6, 3.2], [3.0, 3.4], [3.0, 4.2], [2.5, 4.4], [2.3, 4.2], [2.3, -1.2], [2.5, -1.4]].map(p => new THREE.Vector2(...p)), 40).rotateX(-PI / 2 + 0.42).translate(0, 1.3, 0.6), tilt = g => g.rotateX(0.42).translate(0, 1.3, 0.6); return [[q, col, 0.9], ...[-0.6, 1.1, 2.1, 3.8].map(z => [tilt(ring(z > 3 || z < 0 ? 3.0 : 2.65, 0.1, 40).translate(0, 0, -z)), '#9aa2aa', 1]), ...N(14, (i, a) => [tilt(cyl(0.13, 0.13, 0.16, Math.cos(a) * 3.0, Math.sin(a) * 3.0, -3.8, 'z', 6)), '#9aa2aa', 1]), ...pair(box(0.5, 2.6, 3.6, 3.15, 0.4, 0.4), DARK, 0.9), ...pair(cyl(1.1, 1.1, 0.5, 3.6, 0.9, 0.4, 'x', 26), '#555d65', 0.9), ...pair(cyl(0.45, 0.45, 0.6, 3.65, 0.9, 0.4, 'x', 18), '#9aa2aa', 1), ...pair(cyl(0.16, 0.16, 3.4, 2.5, -0.1, 1.6, 'z', 12), '#c3cad0', 1)]; })); g.add(cg);
    const s = sign(b.name || '대포', '#6a2f22'); s.scale.setScalar(6.4); s.position.set(0, 6.2, 0.1); g.add(s, sh(mk('cannonsign', () => [[box(6.56, 1.76, 0.12, 0, 6.2, 0), DARK, 0.9], ...pair(cyl(0.12, 0.14, 6.6, 3.6, 3.2, -0.05), STEEL, 0.9), [box(7.3, 0.14, 0.14, 0, 6.2, -0.12), STEEL, 0.9]])));
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 9).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: canvasTex(128, 256, (x, w, h) => { for (let i = 0; i < 4; i++) { x.fillStyle = i % 2 ? '#f2c45a' : '#f4f1e6'; x.beginPath(); const y = i * 64; x.moveTo(14, y + 50); x.lineTo(64, y + 10); x.lineTo(114, y + 50); x.lineTo(114, y + 64); x.lineTo(64, y + 30); x.lineTo(14, y + 64); x.fill(); } }), transparent: true, polygonOffset: true, polygonOffsetFactor: -3 })); pad.position.set(0, 0.06, 7.5); g.add(pad);
    seat(g, { s: b.sa, br: null }, b.d0); add(g, null, t => { const e = t - (b.hitT ?? -9), k = e >= 0 && e < 0.5 ? Math.sin(e * 25) * 0.07 * (1 - e * 2) : 0; cg.position.z = k * 9; cg.scale.set(1 - k, 1 - k, 1 + k * 1.2); pad.material.opacity = 0.65 + 0.25 * Math.sin(t * 6); }, 300);
    const n = Math.floor(b.S.L / 20), im = new THREE.InstancedMesh(new THREE.TorusGeometry(2.7, 0.09, 8, 34), new THREE.MeshBasicMaterial({ color: '#ffd68a', transparent: true, opacity: 0.75 }), n), mm = M4(), c1 = new THREE.Color(), on = new THREE.Color('#ffffff'), off = new THREE.Color('#8a6a3a');
    group.add(im); im.frustumCulled = false; for (let i = 0; i < n; i++) { const f = b.frame((i + 0.8) * b.S.L / n, F); mm.makeBasis(V3(f.rx, f.ry, f.rz), V3(f.ux, f.uy, f.uz), V3(-f.tx, -f.ty, -f.tz)).setPosition(f.px, f.py + 0.9, f.pz); im.setMatrixAt(i, mm); im.setColorAt(i, on); }
    list.push({ o: im, m: null, far: 1e9, p: V3(), tick: t => { for (let i = 0; i < n; i++) im.setColorAt(i, c1.lerpColors(off, on, Math.max(0, Math.sin(t * 6 - i * 0.8)) ** 2)); im.instanceColor.needsUpdate = true; } });
  }
  group.updateMatrixWorld(true);
  for (const l of list) { if (l.m) moverAt(l.m, 0); l.tick(0, 0); l.p.copy(l.at || l.o.position); }
  let last = 0; ready = true;
  // t = 레이스 시간(장치 자리) · 멀리 있는 것은 쉬게 함
  function update(t, cam) {
    const dt = Math.max(0, Math.min(0.1, t - last)); last = t; eye.copy(cam);
    for (const l of list) { if (l.m && l.m.type === 'roll') l.p.copy(l.o.position); const v = l.p.distanceToSquared(cam) < l.far; if (l.o.visible !== v) l.o.visible = v; if (!v && !(l.m && l.m.type === 'roll')) continue; if (l.m) moverAt(l.m, t); l.tick(t, dt); }
  }
  update(0, V3(0, 0, 0)); return { group, update };
}
