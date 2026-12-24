// 맵 장치의 모습: 굴러오는 공 · 산책하는 병원균 · 철퇴 · 프레스 · 도는 막대 · 판막 문 · 간헐천 · 옆바람 · 벨트 · 끈끈이 · 버섯 · 대포 · 갈림길 문
// 자리와 움직임은 layout.js 의 moverAt 이 정함 (물리와 같은 값). 앞쪽이 -Z
import * as THREE from 'three';
import { moverAt } from './layout.js';
import { toon, toonGeo } from './gear3d.js';
import { sph, cyl, tube, taper, plate, mir } from './kartmodels.js';
import { toonMat } from './toon.js';

const PI = Math.PI, W = '#ffffff', INK = '#1b1a2e', V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const ring = (r, t, seg = 28, arc = PI * 2) => new THREE.TorusGeometry(r, t, 10, seg, arc);
const cone = (r, h, x = 0, y = 0, z = 0, n = 12) => new THREE.ConeGeometry(r, h, n).translate(x, y, z);
const pair = (g, c, k) => [[g, c, k], [mir(g), c, k]];
const ico = (r, d = 1) => new THREE.IcosahedronGeometry(r, d);
const M4 = () => new THREE.Matrix4();
// 구 위에 고르게 놓인 방향들
const dirs = n => [...Array(n)].map((_, i) => { const y = 1 - (i + 0.5) * 2 / n, a = i * 2.39996, r = Math.sqrt(1 - y * y); return V3(Math.cos(a) * r, y, Math.sin(a) * r); });
const onDir = (g, d, r) => g.applyMatrix4(M4().compose(d.clone().multiplyScalar(r), new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d), V3(1, 1, 1)));
// 귀여운 얼굴 (눈 · 볼 · 입). mad = 화난 눈썹
export function face(x, y, z, s, mad = 0) {
  const o = [];
  for (const k of [-1, 1]) {
    o.push([sph(0.2 * s, x + k * 0.3 * s, y, z, 0.86, 1.15, 0.5, 14), W, 0.5], [sph(0.125 * s, x + k * 0.28 * s, y - 0.01 * s, z - 0.075 * s, 0.86, 1.2, 0.5, 12), INK, 0.5], [sph(0.045 * s, x + k * 0.28 * s + 0.045 * s, y + 0.07 * s, z - 0.13 * s, 1, 1, 0.5, 8), W, 0],
      [sph(0.11 * s, x + k * 0.52 * s, y - 0.22 * s, z + 0.03 * s, 1.1, 0.7, 0.35, 10), '#ff8fa8', 0]);
    if (mad) o.push([box(0.34 * s, 0.07 * s, 0.08 * s).rotateZ(k * 0.42).translate(x + k * 0.3 * s, y + 0.25 * s, z - 0.08 * s), INK, 0]);
  }
  o.push([ring(0.12 * s, 0.028 * s, 14, PI).rotateZ(mad ? 0 : PI).translate(x, y - (mad ? 0.36 : 0.22) * s, z - 0.03 * s), INK, 0]);
  return o;
}
export const faceB = (...a) => face(...a).map(([g, c, k]) => [g.rotateY(PI), c, k]);      // 뒤(달려오는 카트 쪽)를 보는 얼굴
const feet = (c, x, s = 1) => pair(sph(0.34 * s, x, 0.2 * s, -0.12 * s, 1, 0.62, 1.35, 14), c, 0.5);

// ---------------------------------------------------------------- 산책하는 친구들 (키 약 3m)
const WALK = {
  bac: () => [[new THREE.CapsuleGeometry(1.05, 1.0, 8, 20).translate(0, 1.75, 0), '#5fd36a', 0.5], [sph(0.62, 0, 1.35, -0.62, 1.05, 1, 0.62), '#c9f7b8', 0.3], ...dirs(26).map(d => [onDir(cyl(0.05, 0.07, 0.42, 0, 0.18, 0, 'y', 6), d, 1.04).translate(0, 1.75 + d.y * 0.45, 0), '#3aa74f', 0]), ...face(0, 2.1, -0.98, 1.35),
    [taper([[0, 0.9, 0.8], [0.5, 1.1, 1.7], [-0.4, 1.5, 2.3], [0.3, 2.0, 2.9]], 0.13, 0.04), '#3aa74f', 0.5], ...feet('#2f8f45', 0.5), ...pair(taper([[1.0, 1.7, 0], [1.5, 1.4, -0.3]], 0.17, 0.2), '#5fd36a', 0.5)],
  macro: () => [[sph(1.45, 0, 1.55, 0, 1.08, 0.98, 1), '#d9c8ff', 0.5], [sph(0.62, 0.45, 2.45, 0.35, 1.1, 0.8, 1), '#a889f2', 0.5], [sph(0.6, -0.55, 2.35, 0.3, 1, 0.75, 1), '#a889f2', 0.5], ...[0, 1, 2, 3, 4, 5].map(i => { const a = i * PI / 3 + 0.3; return [sph(0.55, Math.cos(a) * 1.25, 0.45, Math.sin(a) * 1.15, 1, 0.8, 1, 12), '#c3adf9', 0.5]; }), ...face(0, 1.75, -1.4, 1.55), ...pair(taper([[1.3, 1.5, -0.2], [1.9, 2.1, -0.6], [1.8, 2.6, -0.9]], 0.3, 0.2), '#d9c8ff', 0.5)],
  bug: () => [[sph(1.45, 0, 1.25, 0.2, 1, 0.86, 1.1), '#ff4d4d', 0.5], [box(0.09, 1.0, 2.9, 0, 1.75, 0.3), INK, 0], ...[[0.7, 2.05, 0.1], [0.95, 1.5, 1.0], [0.55, 2.05, 1.1]].flatMap(p => pair(sph(0.3, ...p, 1, 0.55, 1, 12), INK, 0.5)), [sph(0.85, 0, 1.2, -1.35, 1.1, 1, 0.9), '#2b2d42', 0.5], ...face(0, 1.35, -2.05, 1.05), ...pair(taper([[0.3, 1.9, -1.5], [0.5, 2.6, -1.8], [0.8, 2.8, -2.2]], 0.07, 0.05), INK, 0), ...pair(sph(0.15, 0.8, 2.85, -2.25), '#ffd23f', 0.5), ...[-0.7, 0.2, 1.1].flatMap(z => pair(taper([[0.9, 0.8, z], [1.6, 0.75, z], [1.75, 0.08, z]], 0.13, 0.12, 8, 6), INK, 0))],
  crate: () => [[sph(1.0, 0, 1.15, 0, 1, 0.95, 1), '#ffb52e', 0.5], ...face(0, 1.25, -0.95, 1.25), [box(1.9, 1.15, 1.5, 0, 2.75, 0), '#c98b52', 0], ...[-0.45, 0.45].map(y => [box(1.98, 0.16, 1.58, 0, 2.75 + y, 0), '#8c5a30', 0]), [box(0.24, 1.17, 1.58, 0, 2.75, 0), '#4fd1c5', 0.5], ...pair(taper([[0.95, 1.2, 0], [1.35, 1.7, 0], [1.0, 2.3, 0]], 0.18, 0.2), '#ffb52e', 0.5), ...feet('#e08a10', 0.45), [cyl(0.05, 0.05, 0.5, 0, 3.55, 0), INK, 0], [sph(0.16, 0, 3.85, 0), '#ff4f6e', 0.5]],
  rbc: () => [[sph(1.5, 0, 1.6, 0, 1, 1, 0.62), '#ff4f55', 0.5], [ring(1.12, 0.42).translate(0, 1.6, 0), '#ff6a6a', 0.5], ...face(0, 1.75, -1.02, 1.4), ...feet('#d92f3f', 0.55), ...pair(taper([[1.45, 1.6, 0], [1.95, 1.9, -0.3]], 0.18, 0.2), '#ff4f55', 0.5)],
  lacto: () => [[new THREE.CapsuleGeometry(0.95, 1.2, 8, 20).translate(0, 1.75, 0), '#c98bff', 0.5], [cyl(0.98, 0.98, 0.34, 0, 1.45, 0, 'y', 22), '#fff1a8', 0.3], ...face(0, 2.15, -0.88, 1.3), [cone(0.6, 1.15, 0, 3.65, 0, 18), '#ff5f8f', 0.5], [ring(0.42, 0.07).rotateX(PI / 2).translate(0, 3.45, 0), '#ffe25a', 0.5], [sph(0.2, 0, 4.25, 0), '#ffe25a', 0.5], ...feet('#9a55e0', 0.45), ...pair(taper([[0.9, 1.8, 0], [1.45, 2.3, -0.2]], 0.17, 0.2), '#c98bff', 0.5), [taper([[1.45, 2.3, -0.2], [1.6, 3.2, -0.3]], 0.05, 0.05), W, 0], [sph(0.42, 1.62, 3.45, -0.3, 1, 1, 0.35), '#4fd8ff', 0.5]],
  snowman: () => [[sph(1.25, 0, 1.05, 0, 1, 0.9, 1), '#f6fbff', 0.2], [sph(0.88, 0, 2.55, 0), '#ffffff', 0.2], [cone(0.13, 0.75, 0, 0, 0, 10).rotateX(-PI / 2).translate(0, 2.45, -1.1), '#ff8a2a', 0.5], ...[-1, 1].map(k => [sph(0.12, k * 0.3, 2.78, -0.78, 1, 1.2, 0.6), INK, 0.5]), ...[1.55, 1.15, 0.75].map(y => [sph(0.12, 0, y, -1.12 - (1.05 - Math.abs(y - 1.05)) * 0.1), INK, 0.5]), [ring(0.78, 0.2).rotateX(PI / 2).translate(0, 1.92, 0), '#ff3f5e', 0.2], [box(0.32, 0.9, 0.14).rotateZ(0.2).translate(0.5, 1.45, -0.95), '#ff3f5e', 0.2], [cyl(0.95, 0.95, 0.12, 0, 3.25, 0, 'y', 20), INK, 0.2], [cyl(0.58, 0.62, 0.85, 0, 3.7, 0, 'y', 20), INK, 0.2], [cyl(0.64, 0.64, 0.2, 0, 3.42, 0, 'y', 20), '#27c4f5', 0.5], ...pair(taper([[1.0, 1.8, 0], [1.9, 2.5, -0.2]], 0.08, 0.05), '#8a5a35', 0)],
};
// ---------------------------------------------------------------- 굴러오는 공 (반지름 약 1.7)
const BALL = {
  rbc: () => [[sph(1.15, 0, 0, 0, 0.55, 1.1, 1.1), '#ff6a6a', 0.5], [ring(1.18, 0.54).rotateY(PI / 2), '#ff4048', 0.5]],
  virus: () => [[ico(1.2, 3), '#a855f7', 0.5], ...dirs(9).map(d => [onDir(sph(0.3, 0, 0, 0, 1, 0.4, 1, 10), d, 1.17), '#7b2fd6', 0.3]), ...dirs(22).flatMap(d => [[onDir(cyl(0.07, 0.11, 0.42, 0, 0.18, 0, 'y', 7), d, 1.15), '#c78bff', 0.3], [onDir(sph(0.17, 0, 0.42, 0, 1, 0.8, 1, 10), d, 1.15), '#ff5fc0', 0.5]])],
  boulder: () => { const g = ico(1.65, 1), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const v = V3().fromBufferAttribute(a, i), k = 1 + 0.13 * Math.sin(v.x * 3.1 + v.y * 2.3) * Math.cos(v.z * 2.7); a.setXYZ(i, v.x * k, v.y * k, v.z * k); } g.computeVertexNormals(); return [[g, '#8d7f9e', 0], ...dirs(7).map(d => [onDir(new THREE.OctahedronGeometry(0.34).scale(0.7, 1.5, 0.7), d, 1.62), '#ff8f3f', 0.5])]; },
  snow: () => [[ico(1.7, 3), '#f7fcff', 0.2], ...dirs(12).map(d => [onDir(sph(0.42, 0, 0, 0, 1, 0.3, 1, 10), d, 1.62), '#d4ecff', 0.2])],
  candy: () => [[ico(1.68, 3), '#fff6fb', 0.5], ...[0, 1, 2].map(i => [ring(1.62, 0.17, 40).rotateY(i * PI / 3), ['#ff5f8f', '#ffd23f', '#4fd1c5'][i], 0.5])],
};
// 입체 화살표/끝장식
const archBeam = (w, h, r, c, kind = 0.5) => [...pair(cyl(r, r * 1.25, h, w, h / 2, 0, 'y', 14), c, kind), ...pair(cyl(r * 1.8, r * 2.1, 0.5, w, 0.25, 0, 'y', 14), '#4a4e69', 0.5), [cyl(r, r, w * 2, 0, h, 0, 'x', 14), c, kind], ...pair(sph(r * 1.35, w, h, 0), '#ffd23f', 0.5)];

const glow = (c, o = 0.5, add = false) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending });
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
// 길 바닥을 따라 휘는 띠
function strip(LAY, o, len, hw, y, vPer) {
  const n = Math.max(2, Math.ceil(len / 2)), P = [], U = [], I = [], q = {};
  for (let i = 0; i <= n; i++) {
    const e = -len / 2 + len * i / n, f = LAY.at(o.br ? { br: o.br, bs: Math.max(0, Math.min(o.br.S.L, o.bs + e)) } : { s: LAY.wrap(o.s + e), br: null }, q);
    for (const k of [-1, 1]) { const d = o.d + k * hw; P.push(f.px + f.rx * d + f.ux * y, f.py + f.ry * d + f.uy * y, f.pz + f.rz * d + f.uz * y); U.push((k + 1) / 2, (e + len / 2) / vPer); }
    if (i) { const a = i * 2; I.push(a - 2, a - 1, a + 1, a - 2, a + 1, a); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); g.computeBoundingSphere(); return g;
}
export function buildMovers(LAY, map, th, quality) {
  const group = new THREE.Group(), list = [], F = {}, low = quality === 'low', mtx = M4();
  // 길 위의 자리: +X 오른쪽 · +Y 위 · -Z 앞
  const seat = (obj, o, d, y = 0) => { const f = LAY.at(o, F); mtx.makeBasis(V3(f.rx, f.ry, f.rz), V3(f.ux, f.uy, f.uz), V3(-f.tx, -f.ty, -f.tz)); obj.quaternion.setFromRotationMatrix(mtx); obj.position.set(f.px + f.rx * d + f.ux * y, f.py + f.ry * d + f.uy * y, f.pz + f.rz * d + f.uz * y); return f; };
  const sh = o => { o.traverse(m => { if (m.isMesh && !m.userData.line) m.castShadow = !low; }); return o; };
  const add = (o, m, tick, far = 260) => { group.add(o); list.push({ o, m, tick, far: far * far, p: V3() }); return o; };
  const blob = new THREE.Mesh(new THREE.CircleGeometry(1, 24).rotateX(-PI / 2), glow('#101830', 0.32)), shade = r => { const b = blob.clone(); b.scale.setScalar(r); b.position.y = 0.05; return b; };
  const warnTex = canvasTex(128, 128, g => { g.translate(64, 64); g.strokeStyle = '#ff2f4f'; g.lineWidth = 9; g.beginPath(); g.arc(0, 0, 56, 0, 7); g.stroke(); g.fillStyle = 'rgba(255,47,79,.35)'; g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(-7, -34, 14, 42, 7); g.fill(); g.beginPath(); g.arc(0, 24, 8, 0, 7); g.fill(); });
  const warn = r => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: warnTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })); m.scale.setScalar(r); m.position.y = 0.06; m.visible = false; return m; };
  const wrapO = (m, e) => m.br ? { br: m.br, bs: Math.max(0, m.bs + e) } : { s: LAY.wrap(m.s + e), br: null };

  for (const m of LAY.movers) {
    const g = new THREE.Group(), f0 = LAY.at(m, {}), W0 = m.w;
    if (m.type === 'roll') {
      const sk = BALL[m.skin] ? m.skin : 'virus', b = sh(toon('mv-ball-' + sk, BALL[sk], 0.03)), k = m.r / 1.7, s = shade(m.r); b.scale.setScalar(k); b.position.y = m.r; g.add(b, s);
      add(g, m, () => { seat(g, wrapO(m, m.cs), m.d + m.cd); b.rotation.x = (m.cs / m.r) * -1; b.rotation.y = 0; b.rotation.order = 'YXZ'; g.scale.setScalar(Math.max(0.001, Math.min(1, m.u * 14, (1 - m.u) * 14))); });
    } else if (m.type === 'walk') {
      const sk = WALK[m.skin] ? m.skin : 'bac', b = sh(toon('mv-walk-' + sk, WALK[sk], 0.026)); g.add(b, shade(1.5)); b.scale.setScalar(m.r / 1.6);
      add(g, m, t => { seat(g, m, m.d + m.cd); const dir = Math.cos(m.a), hop = Math.abs(Math.sin(t * 5.5 + m.ph)); b.rotation.y = PI + dir * 0.95; b.position.y = hop * 0.35; b.rotation.z = Math.sin(t * 5.5 + m.ph) * 0.09; b.scale.set(m.r / 1.6 * (1.05 - hop * 0.08), m.r / 1.6 * (0.94 + hop * 0.12), m.r / 1.6 * (1.05 - hop * 0.08)); });
    } else if (m.type === 'pend') {
      const pw = W0 + 1.5, ship = m.skin === 'ship';
      const post = toon('mv-pendpost-' + pw.toFixed(1) + ship, () => [...archBeam(pw, 9.7, 0.38, ship ? '#ff9f1c' : '#6c7a9c'), ...pair(cyl(0.2, 0.2, 5.2, 0, 0, 0).rotateZ(0.5).translate(pw - 1.2, 7.6, 0), ship ? '#ffd23f' : '#4a4e69', 0.5), ...(ship ? [-0.6, -0.2, 0.2, 0.6].map((u, i) => [sph(0.32, u * pw, 10.05, 0), ['#ff5f8f', '#4fd1c5', '#ffe25a', '#c98bff'][i], 0.5]) : [])], 0.03); sh(post); g.add(post);
      const arm = new THREE.Group(); arm.position.set(m.d, 9.6, 0); g.add(arm);
      arm.add(sh(toon('mv-pend-' + (ship ? 'ship' : 'mace'), ship ? () => [[cyl(0.14, 0.14, 6.2, -0.9, -3.4, 0), '#ffd23f', 1], [cyl(0.14, 0.14, 6.2, 0.9, -3.4, 0), '#ffd23f', 1], [plate([[-2.6, 0.9], [-1.9, -0.6], [0, -1.05], [1.9, -0.6], [2.6, 0.9], [1.6, 0.35], [-1.6, 0.35]], 1.5).translate(0, -7.6, 0), '#ff5f5f', 0.5], [plate([[-2.65, 1.05], [-1.7, 0.5], [1.7, 0.5], [2.65, 1.05], [1.7, 0.2], [-1.7, 0.2]], 1.66).translate(0, -7.6, 0), '#fff1c8', 0.3], ...[-0.9, 0, 0.9].map((x, i) => [sph(0.42, x, -6.9, 0), ['#c98bff', '#5fd36a', '#4fd8ff'][i], 0.5]), ...faceB(0, -8.0, -0.86, 1.1)]
        : () => [[cyl(0.16, 0.2, 6.8, 0, -3.4, 0), '#8f9bbd', 1], ...[...Array(5)].map((_, i) => [ring(0.24, 0.09).rotateX(PI / 2).translate(0, -1.2 - i * 1.2, 0), '#ffd23f', 1]), [sph(1.45, 0, -8, 0), '#5a5f86', 1], [ring(1.42, 0.16).rotateX(PI / 2).translate(0, -8, 0), '#ffd23f', 1], ...dirs(18).map(d => [onDir(cone(0.28, 0.75, 0, 0.3, 0, 10), d, 1.36).translate(0, -8, 0), '#d8deef', 1])], 0.03)));
      const s = shade(1.6); g.add(s); seat(g, m, 0);
      add(g, m, () => { arm.rotation.z = m.a; s.position.x = m.d + m.cd; s.material = blob.material; s.scale.setScalar(1.7 - m.cy * 0.12); });
    } else if (m.type === 'press') {
      const cr = m.skin === 'crystal' || m.skin === 'icicle', pw = W0 + 1.3, col = m.skin === 'icicle' ? ['#bfe9ff', '#7fd0ff', '#ffffff'] : ['#ff7ae0', '#a45cff', '#ffd6ff'];
      const frame = toon('mv-pressf-' + pw.toFixed(1) + (cr ? m.skin : ''), () => cr ? [[tube([[-pw, 0, 0], [-pw, 5, 0], [-pw * 0.6, 8, 0], [0, 8.8, 0], [pw * 0.6, 8, 0], [pw, 5, 0], [pw, 0, 0]], 0.62, 40, 8), m.skin === 'icicle' ? '#d6efff' : '#7a6a94', 0], ...[-0.75, -0.4, 0.4, 0.75].map((u, i) => [cone(0.35, 1.5, u * pw, 6.6 + (i % 3) * 0.2 - Math.abs(u) * 1.2, 0).rotateX(0), col[i % 2], 0.5])] : [...archBeam(pw, 8.2, 0.42, '#ffb52e'), [box(3.4, 0.9, 1.5, 0, 8.3, 0), '#ff7a2f', 0.5], ...[-1, 0, 1].map(k => [box(0.5, 0.95, 1.56).rotateZ(0.5).translate(k * 1.05, 8.3, 0), INK, 0])], 0.03); sh(frame); g.add(frame);
      const hd = new THREE.Group(); hd.position.x = m.d; g.add(hd);
      hd.add(sh(toon('mv-press-' + (cr ? m.skin : 'plate'), cr ? () => [[new THREE.ConeGeometry(1.25, 4.4, 6).rotateX(PI).translate(0, 2.2, 0), col[1], 0.5], ...[0, 1, 2, 3, 4].map(i => { const a = i * PI * 0.4; return [new THREE.ConeGeometry(0.62, 2.6 + (i % 2) * 0.7, 6).rotateX(PI).translate(Math.cos(a) * 1.35, 2.6, Math.sin(a) * 1.1), col[i % 2 ? 0 : 2], 0.5]; }), [cyl(2.1, 1.7, 0.8, 0, 4.4, 0, 'y', 8), m.skin === 'icicle' ? '#eaf7ff' : '#7a6a94', 0]]
        : () => [[cyl(2.35, 2.55, 0.8, 0, 0.55, 0, 'y', 28), '#5a5f86', 1], [cyl(2.6, 2.6, 0.22, 0, 0.2, 0, 'y', 28), '#ff4f5e', 0.5], ...[...Array(8)].map((_, i) => [sph(0.2, Math.cos(i * PI / 4) * 2.0, 1.0, Math.sin(i * PI / 4) * 2.0), '#ffd23f', 1]), [cyl(0.62, 0.62, 8, 0, 4.8, 0, 'y', 16), '#c9d2ea', 1], ...[0, 1, 2].map(i => [cyl(0.8, 0.8, 0.3, 0, 1.6 + i * 1.2, 0, 'y', 16), '#ffb52e', 0.5])], 0.03)));
      const w = warn(m.r); w.position.x = m.d; g.add(w); seat(g, m, 0);
      add(g, m, t => { hd.position.y = m.h * (cr ? 4.4 : 4.9); if (m.warn && cr) hd.position.x = m.d + Math.sin(t * 60) * 0.07; w.visible = m.warn || m.h < 0.9 && m.h > 0 && m.on; w.material.opacity = 0.55 + 0.45 * Math.sin(t * 22); });
    } else if (m.type === 'spin') {
      const R = W0 * 0.94, sk = ['cup', 'flower'].includes(m.skin) ? m.skin : 'bar', b = new THREE.Group(); g.add(b);
      b.add(sh(toon('mv-spin-' + sk + R.toFixed(1), sk === 'cup' ? () => [[cyl(1.5, 1.1, 1.5, 0, 0.95, 0, 'y', 26), '#ff8fb8', 0.5], [ring(1.5, 0.16).rotateX(PI / 2).translate(0, 1.7, 0), W, 0.5], [sph(0.85, 0, 1.95, 0), '#7ee08a', 0.5], ...face(0, 2.15, -0.75, 1.0), ...pair(cyl(0.3, 0.3, R - 1.2, (R + 1.2) / 2, 0.85, 0, 'x', 14), '#ffe25a', 0.5), ...[0.45, 0.68, 0.9].flatMap(u => pair(cyl(0.34, 0.34, 0.35, R * u, 0.85, 0, 'x', 14), '#ff5f8f', 0.5)), ...pair(sph(0.72, R - 0.4, 0.95, 0), '#4fd1c5', 0.5)]
        : sk === 'flower' ? () => [[cyl(1.05, 1.3, 0.9, 0, 0.5, 0, 'y', 20), '#4fae5a', 0.3], [sph(1.0, 0, 1.25, 0, 1, 0.75, 1), '#ffd23f', 0.5], ...face(0, 1.35, -0.92, 0.95), ...pair(sph(1, (R + 1) / 2, 0.85, 0, (R - 1) / 2, 0.42, 0.85, 20), '#ff8fc8', 0.5), ...pair(sph(1, (R + 1) / 2, 0.98, 0, (R - 1) / 2.6, 0.34, 0.4, 16), '#ffd6ec', 0.5), ...[1, 2, 4, 5].map(i => [sph(0.62, Math.cos(i * PI / 3) * 1.35, 0.85, Math.sin(i * PI / 3) * 1.35, 1, 0.5, 1), '#ff8fc8', 0.5])]
        : () => [[cyl(0.95, 1.25, 1.7, 0, 0.85, 0, 'y', 22), '#5a5f86', 1], [sph(0.95, 0, 1.75, 0, 1, 0.7, 1), '#ff4fd0', 0.5], ...[...Array(14)].map((_, i) => [cyl(0.42, 0.42, R * 2 / 14, -R + R * 2 * (i + 0.5) / 14, 0.85, 0, 'x', 14), i % 2 ? '#38e0ff' : W, 0.5]), ...pair(sph(0.62, R, 0.85, 0), '#ff4fd0', 0.5)], 0.028)));
      seat(g, m, m.d); add(g, m, () => { b.rotation.y = m.a - PI / 2; });
    } else if (m.type === 'gate') {
      const pw = W0 + 1.1, fr = sh(toon('mv-gate-' + pw.toFixed(1), () => [...archBeam(pw, 6.4, 0.5, '#e84a6f'), [sph(0.9, 0, 6.6, 0, 1.2, 0.9, 0.9), '#ffd23f', 0.5], ...faceB(0, 6.65, -0.78, 0.8)], 0.03)); g.add(fr);
      const leaf = k => { const q = new THREE.Group(), w = W0; q.add(sh(toon('mv-leaf-' + w.toFixed(1) + k, () => { const p = [[0, 0.1], [w * 0.55, 0], [w * 0.98, 0.5], [w * 0.98, 3.6], [w * 0.6, 4.5], [w * 0.2, 4.9], [0, 5]].map(a => [a[0] - w, a[1]]); const g = plate(k < 0 ? p : p.map(a => [-a[0], a[1]]), 0.55); return [[g, '#ff8fa6', 0.5], ...[1.2, 2.4, 3.6].map(y => [cyl(0.12, 0.12, w * 0.8, k * w * 0.5, y, 0.33, 'x', 8), '#ffd6de', 0.3]), ...[0.35, 0.65].map(u => [cone(0.3, 0.7).rotateX(PI / 2).translate(k * w * u, 1.8, 0.55), W, 1])]; }, 0.028))); g.add(q); return q; };
      const A = leaf(-1), B = leaf(1); seat(g, m, 0); add(g, m, () => { A.position.x = -(1 - m.l) * W0 * 0.93; B.position.x = (1 - m.rr) * W0 * 0.93; });
    } else if (m.type === 'geyser') {
      const ac = m.skin === 'acid' || map.theme === 'acid', c = ac ? ['#b6ff3f', '#e8ffb0', '#7fbf2a'] : map.theme === 'cave' ? ['#ff9a2f', '#ffe08a', '#a8483a'] : ['#7fe0ff', '#e6fbff', '#5a8fb0'];
      g.add(toon('mv-vent-' + c[0], () => [[new THREE.TorusGeometry(1.75, 0.34, 8, 26).rotateX(PI / 2).scale(1, 0.5, 1), c[2], 0], [cyl(1.6, 1.6, 0.06, 0, 0.05, 0, 'y', 26), c[0], 0.5], ...[0, 1, 2, 3, 4, 5].map(i => [sph(0.34, Math.cos(i * 1.05) * 2, 0.08, Math.sin(i * 1.05) * 2, 1, 0.7, 1, 10), c[2], 0])], 0.02));
      // 분수: 아래가 넓은 물기둥 여러 가닥이 우산처럼 퍼져 떨어지고 물방울이 튐
      const col = new THREE.Group(), ma = glow(c[0], 0.8), mb = glow(c[1], 0.85), up = new THREE.Group(), top = new THREE.Group(); g.add(col); col.add(up, top); ma.side = mb.side = THREE.FrontSide;
      up.add(new THREE.Mesh(new THREE.CylinderGeometry(0.45, 1.6, 1, 16, 1, true).translate(0, 0.5, 0), ma), ...[0, 1, 2, 3, 4].map(i => new THREE.Mesh(taper([[Math.cos(i * 1.26) * 1.25, 0, Math.sin(i * 1.26) * 1.25], [Math.cos(i * 1.26 + 0.9) * 0.75, 0.5, Math.sin(i * 1.26 + 0.9) * 0.75], [Math.cos(i * 1.26 + 1.8) * 0.4, 1, Math.sin(i * 1.26 + 1.8) * 0.4]], 0.26, 0.14, 12, 6), mb)));
      for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2, r = i % 2 ? 2.5 : 3.3, C = Math.cos(a), D = Math.sin(a); top.add(new THREE.Mesh(taper([[C * 0.2, -0.3, D * 0.2], [C * r * 0.45, 1.0 - i % 2 * 0.3, D * r * 0.45], [C * r * 0.85, 0.2, D * r * 0.85], [C * r, -1.9 - i % 3 * 0.4, D * r]], 0.36, 0.07, 14, 7), i % 2 ? mb : ma), new THREE.Mesh(sph(0.2, C * (r + 0.25), -2.4 - i % 3 * 0.5, D * (r + 0.25), 0.8, 1.3, 0.8, 8), i % 2 ? ma : mb)); }
      const bub = [...Array(6)].map((_, i) => { const b = new THREE.Mesh(sph(0.26, 0, 0, 0, 1, 1, 1, 10), mb); b.userData.i = i; g.add(b); return b; }), w = warn(m.r); g.add(w); seat(g, m, m.d);
      add(g, m, t => { col.visible = m.h > 0.02; const h = Math.max(0.05, m.h * 7.5 + Math.sin(t * 18) * 0.2); up.scale.set(1 + Math.sin(t * 15) * 0.06, h, 1 + Math.sin(t * 15) * 0.06); up.rotation.y = t * 3; top.position.y = h - 0.2; top.rotation.y = -t * 1.4; top.scale.set(0.35 + m.h * 0.65 + Math.sin(t * 13) * 0.04, 0.6 + m.h * 0.4 + Math.sin(t * 9) * 0.1, 0.35 + m.h * 0.65 + Math.sin(t * 13) * 0.04); w.visible = m.warn; w.material.opacity = 0.55 + 0.45 * Math.sin(t * 20);
        for (const b of bub) { const u = (t * (m.warn ? 2.2 : 0.7) + b.userData.i / 6) % 1, a = b.userData.i * 2.1; b.visible = !col.visible; b.position.set(Math.cos(a) * 1.0, 0.1 + u * (m.warn ? 1.6 : 0.4), Math.sin(a) * 1.0); b.scale.setScalar((1 - u) * (m.warn ? 1.5 : 0.8)); } });
    } else if (m.type === 'wind') {
      const cold = map.theme === 'frost', n = Math.max(2, Math.round(m.len / 22));
      const fans = []; for (let i = 0; i < n; i++) for (const k of [-1, 1]) {
        const e = -m.len / 2 + m.len * (i + 0.5) / n, o = wrapO(m, e), q = new THREE.Group(), bl = new THREE.Group(); const wd = LAY.at(o, F).w;
        q.add(sh(toon('mv-fan' + cold, () => [[cyl(0.28, 0.45, 3.2, 0, 0.6, 0), '#8f9bbd', 0.5], [ring(1.6, 0.2, 32).translate(0, 3.4, 0), cold ? '#2f7dff' : '#ffb52e', 0.5], [ring(1.6, 0.12, 32).translate(0, 3.4, 0.5), W, 0.5], [cyl(0.4, 0.4, 0.7, 0, 3.4, 0.35, 'z'), '#5a5f86', 1]], 0.026))); bl.position.set(0, 3.4, 0);
        bl.add(toon('mv-blade' + cold, () => [0, 1, 2, 3].map(j => [sph(0.62, 0, 0.8, 0, 0.62, 1.15, 0.14, 12).rotateY(0.5).rotateZ(j * PI / 2), cold ? '#bfe9ff' : '#ffe25a', 0.5]).concat([[sph(0.3, 0, 0, -0.1), '#ff4f6e', 0.5]]), 0.02)); q.add(bl); q.userData = { bl, k };
        const h = new THREE.Group(); seat(h, o, k * (wd + 1.7)); q.rotation.y = k * PI / 2; h.add(q); g.add(h); fans.push(q);
      }
      const nS = low ? 14 : 30, st = new THREE.InstancedMesh(new THREE.PlaneGeometry(2.6, 0.09), glow(W, 0.55), nS), mm = M4(), hold = new THREE.Group(); g.add(st); st.frustumCulled = false;
      add(g, m, (t, dt) => { for (const q of fans) q.userData.bl.rotation.z += dt * 26 * m.a * q.userData.k; const amp = Math.abs(m.a), sg = Math.sign(m.a); st.material.opacity = amp * 0.6; for (let i = 0; i < nS; i++) { const u = ((t * 0.9 + i * 0.377) % 1), f = LAY.at(wrapO(m, (((i * 0.618) % 1) - 0.5) * m.len), F), d = (u * 2 - 1) * sg * f.w, y = 0.6 + (i * 0.271 % 1) * 2.6; mm.makeBasis(V3(f.rx, f.ry, f.rz), V3(f.ux, f.uy, f.uz), V3(-f.tx, -f.ty, -f.tz)).scale(V3(0.5 + amp, 1, 1)).setPosition(f.px + f.rx * d + f.ux * y, f.py + f.ry * d + f.uy * y, f.pz + f.rz * d + f.uz * y); st.setMatrixAt(i, mm); } st.instanceMatrix.needsUpdate = true; });
      list[list.length - 1].at = V3(f0.px, f0.py, f0.pz);
    } else if (m.type === 'belt') {
      const bad = m.v < 0, c = bad ? ['#ff4f5e', '#7a1f38'] : map.theme === 'vascular' ? ['#ff5f6e', '#c81f3f'] : th.night ? ['#38f0ff', '#1c4f9c'] : ['#35d6ff', '#1c7fd0'];
      const tex = canvasTex(256, 256, (x, w, h) => { x.fillStyle = c[1]; x.fillRect(0, 0, w, h); const l = x.createLinearGradient(0, 0, w, 0); l.addColorStop(0, 'rgba(255,255,255,.35)'); l.addColorStop(0.12, 'rgba(255,255,255,0)'); l.addColorStop(0.88, 'rgba(255,255,255,0)'); l.addColorStop(1, 'rgba(255,255,255,.35)'); for (const y of [0, 128]) { x.fillStyle = y ? c[0] : W; x.beginPath(); x.moveTo(34, y + 96); x.lineTo(128, y + 24); x.lineTo(222, y + 96); x.lineTo(222, y + 128); x.lineTo(128, y + 62); x.lineTo(34, y + 128); x.fill(); } x.fillStyle = l; x.fillRect(0, 0, w, h); });
      tex.wrapT = THREE.RepeatWrapping; if (bad) tex.repeat.y = -1; const me = new THREE.Mesh(strip(LAY, m, m.len, m.hw, 0.045, 7), new THREE.MeshLambertMaterial({ map: tex, emissive: c[0], emissiveIntensity: th.night ? 0.55 : 0.28, emissiveMap: tex, polygonOffset: true, polygonOffsetFactor: -2 })); g.add(me);
      add(g, m, t => { tex.offset.y = -((t * (bad ? 0.9 : 2.1)) % 1) * (bad ? -1 : 1); }); list[list.length - 1].at = V3(f0.px, f0.py, f0.pz);
    } else if (m.type === 'goo') {
      const c = { nectar: ['#ffb52e', '#ffe08a'], clot: ['#c81f3f', '#ff7a8a'], slime: ['#8fe03f', '#dcff9a'] }[m.skin] || ['#8fe03f', '#dcff9a'], hw = Math.min(m.hw, W0 - 0.3), hl = m.len / 2;
      const mk = (k, y, col, op) => { const s = new THREE.Shape(), n = 40; for (let i = 0; i <= n; i++) { const a = i / n * PI * 2, r = k * (0.93 + 0.07 * Math.sin(a * 5 + m.ph) + 0.04 * Math.sin(a * 9)); (i ? s.lineTo : s.moveTo).call(s, Math.cos(a) * hw * r, Math.sin(a) * hl * r); } const q = new THREE.Mesh(new THREE.ShapeGeometry(s, 1).rotateX(-PI / 2), new THREE.MeshPhongMaterial({ color: col, specular: '#ffffff', shininess: 90, transparent: true, opacity: op, polygonOffset: true, polygonOffsetFactor: -2 })); q.position.y = y; return q; };
      g.add(mk(1, 0.04, c[0], 0.94), mk(0.78, 0.06, c[1], 0.55)); const bs = [...Array(7)].map((_, i) => { const b = new THREE.Mesh(sph(0.4, 0, 0, 0, 1, 0.7, 1, 12), new THREE.MeshPhongMaterial({ color: c[i % 2], specular: '#fff', shininess: 80 })); b.position.set(Math.cos(i * 2.4) * hw * 0.6 * (0.3 + i / 9), 0, Math.sin(i * 2.4) * hl * 0.7 * (0.3 + i / 9)); g.add(b); return b; });
      seat(g, m, m.d); add(g, m, t => bs.forEach((b, i) => { const u = (t * 0.6 + i * 0.37) % 1; b.scale.setScalar(u < 0.85 ? u * 1.15 : Math.max(0.01, (1 - u) * 3)); }));
    }
  }
  // 튀어 오르는 버섯
  for (const sp of LAY.springs) {
    const g = new THREE.Group(), b = toon('mv-shroom' + map.theme, () => { const c = { garden: ['#ff4f5e', '#fff'], frost: ['#4fb4ff', '#fff'], brain: ['#ff8fd0', '#fff'], gut: ['#ff7a2f', '#fff3b0'] }[map.theme] || ['#ff5f8f', '#fff']; return [[cyl(0.75, 1.0, 0.7, 0, 0.35, 0, 'y', 20), '#fff0d8', 0.3], [new THREE.SphereGeometry(1.85, 28, 12, 0, PI * 2, 0, PI * 0.5).scale(1, 0.5, 1).translate(0, 0.62, 0), c[0], 0.5], [cyl(1.85, 1.5, 0.16, 0, 0.6, 0, 'y', 28), '#ffe6c8', 0.3], [sph(0.55, 0, 1.45, 0, 1, 0.28, 1), c[1], 0.3], ...[0, 1, 2, 3, 4, 5].map(i => [sph(0.33, Math.cos(i * 1.047) * 1.25, 1.24, Math.sin(i * 1.047) * 1.25, 1, 0.45, 1, 12), c[1], 0.3])]; }, 0.026);
    sh(b); g.add(b, shade(1.9)); const ar = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.8, 4), glow('#ffe25a', 0.9)); g.add(ar); seat(g, sp, sp.d); sp.hitT = -9;
    add(g, null, t => { const e = t - sp.hitT, k = e >= 0 && e < 0.7 ? Math.sin(e * 22) * 0.38 * (1 - e / 0.7) : Math.sin(t * 3 + sp.s) * 0.05; b.scale.set(1 - k * 0.5, 1 + k, 1 - k * 0.5); ar.position.y = 2.6 + Math.sin(t * 5) * 0.25; ar.rotation.y = t * 2; });
  }
  // 갈림길 문(이름표) · 대포
  const sign = (txt, c0, c1) => { const t = canvasTex(512, 128, (x, w, h) => { const l = x.createLinearGradient(0, 0, 0, h); l.addColorStop(0, c0); l.addColorStop(1, c1); x.fillStyle = INK; x.beginPath(); x.roundRect(0, 0, w, h, 40); x.fill(); x.fillStyle = l; x.beginPath(); x.roundRect(9, 9, w - 18, h - 18, 32); x.fill(); x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.roundRect(20, 16, w - 40, 34, 17); x.fill(); x.font = '900 60px "Jua","Pretendard","Noto Sans KR",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; const k = Math.min(1, 440 / x.measureText(txt).width); x.translate(w / 2, h / 2 + 4); x.scale(k, 1); x.lineWidth = 14; x.lineJoin = 'round'; x.strokeStyle = INK; x.strokeText(txt, 0, 0); x.fillStyle = '#fff'; x.fillText(txt, 0, 0); }); const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.25), new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.DoubleSide })); return m; };
  for (const b of LAY.branches) {
    const g = new THREE.Group();
    if (!b.fly) {
      const w = b.wb, a = sh(toon('mv-arch' + w, () => [...archBeam(w + 0.7, 5.6, 0.34, '#ffb52e'), ...[-0.66, -0.33, 0, 0.33, 0.66].map((u, i) => [ring(0.42, 0.16).rotateY(PI / 2).translate(u * w, 5.6, 0), i % 2 ? '#ff5f8f' : W, 0.5])], 0.03)); g.add(a);
      const s = sign(b.name || '지름길', '#ff9f2f', '#ff5a5f'); s.scale.setScalar(w * 1.75); s.position.set(0, 6.9, 0); g.add(s); seat(g, { br: b, bs: b.g0 + 7 }, 0);
      add(g, null, t => { s.position.y = 6.9 + Math.sin(t * 2.4) * 0.12; }, 220); continue;
    }
    // 대포: 입구 포신 + 하늘길 고리
    const col = { sky: '#4fb4ff', space: '#8f7bff', gut: '#ff7a2f' }[map.theme] || '#ffb52e', cg = sh(toon('mv-cannon' + col, () => { const q = new THREE.LatheGeometry([[2.5, -1.4], [2.95, -1.2], [2.95, 0], [2.5, 0.3], [2.55, 3.2], [3.0, 3.4], [3.0, 4.2], [2.5, 4.4], [2.3, 4.2], [2.3, -1.2], [2.5, -1.4]].map(p => new THREE.Vector2(...p)), 30).rotateX(-PI / 2 + 0.42).translate(0, 1.3, 0.6); return [[q, col, 0.5], ...[[-0.6, '#ffffff'], [2.1, '#ff4f6e']].map(([z, c]) => [ring(2.72, 0.26, 36).rotateX(0).translate(0, 0, -z).rotateX(0.42).translate(0, 1.3, 0.6), c, 0.5]), ...pair(cyl(1.25, 1.25, 0.7, 3.4, 1.1, 0.4, 'x', 22), '#5a5f86', 1), ...pair(cyl(0.55, 0.55, 0.8, 3.5, 1.1, 0.4, 'x', 16), '#ffd23f', 0.5)]; }, 0.032)); g.add(cg);
    const s = sign(b.name || '대포', '#ff5fb0', '#a24fff'); s.scale.setScalar(8); s.position.set(0, 7.0, 0); g.add(s);
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 9).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: canvasTex(128, 256, (x, w, h) => { for (let i = 0; i < 4; i++) { x.fillStyle = i % 2 ? '#ffe25a' : '#ff5fb0'; x.beginPath(); const y = i * 64; x.moveTo(14, y + 50); x.lineTo(64, y + 10); x.lineTo(114, y + 50); x.lineTo(114, y + 64); x.lineTo(64, y + 30); x.lineTo(14, y + 64); x.fill(); } }), transparent: true, polygonOffset: true, polygonOffsetFactor: -3 })); pad.position.set(0, 0.06, 7.5); g.add(pad);
    seat(g, { s: b.sa, br: null }, b.d0); add(g, null, t => { const e = t - (b.hitT ?? -9), k = e >= 0 && e < 0.5 ? Math.sin(e * 25) * 0.16 * (1 - e * 2) : 0; cg.scale.set(1 - k, 1 - k, 1 + k * 1.4); s.position.y = 7 + Math.sin(t * 2.4) * 0.15; pad.material.opacity = 0.7 + 0.3 * Math.sin(t * 8); }, 300);
    const n = Math.floor(b.S.L / 20), im = new THREE.InstancedMesh(new THREE.TorusGeometry(2.7, 0.16, 8, 30), new THREE.MeshBasicMaterial({ color: W, transparent: true, opacity: 0.85 }), n), mm = M4(), pal = ['#ff5f8f', '#ffd23f', '#4fd1c5', '#7f9bff'];
    for (let i = 0; i < n; i++) im.setColorAt(i, new THREE.Color(pal[i % 4])); group.add(im); im.frustumCulled = false;
    list.push({ o: im, m: null, far: 1e9, p: V3(), tick: t => { for (let i = 0; i < n; i++) { const f = b.frame((i + 0.8) * b.S.L / n, F), k = 1 + 0.12 * Math.sin(t * 6 - i * 0.8); mm.makeBasis(V3(f.rx, f.ry, f.rz), V3(f.ux, f.uy, f.uz), V3(-f.tx, -f.ty, -f.tz)).scale(V3(k, k, k)).setPosition(f.px, f.py + 0.9, f.pz); im.setMatrixAt(i, mm); } im.instanceMatrix.needsUpdate = true; } });
  }
  group.updateMatrixWorld(true);
  for (const l of list) { if (l.m) moverAt(l.m, 0); l.tick(0, 0); l.p.copy(l.at || l.o.position); }
  let last = 0;
  // t = 레이스 시간(장치 자리) · 멀리 있는 것은 쉬게 함
  function update(t, cam) {
    const dt = Math.max(0, Math.min(0.1, t - last)); last = t;
    for (const l of list) { if (l.m && l.m.type === 'roll') l.p.copy(l.o.position); const v = l.p.distanceToSquared(cam) < l.far; if (l.o.visible !== v) l.o.visible = v; if (!v && !(l.m && l.m.type === 'roll')) continue; if (l.m) moverAt(l.m, t); l.tick(t, dt); }
  }
  update(0, V3(0, 0, 0)); return { group, update };
}
