// 파츠(타이어·엔진·핸들) · 펫 · 풍선 · 고글을 카트에 맞춰 다는 곳. 앞쪽이 -Z (카트 모델과 같음)
// 타이어·엔진·핸들 모양은 카트 본래 부품과 같은 공구함(kartkit.js)으로 만들어 크기와 재질이 맞음. 자리는 mountsOf(카트 id)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { toonMat } from './toon.js';
import { sph, cyl, tube, taper, plate, loft, mir, wheelGeo, headers } from './kartmodels.js';
import { engineList, wheelList, packGeo } from './kartkit.js';
import { mountsOf } from './kartmeta.js';
import { partById, gearById } from './shopdata.js';
import { lighter } from './lod.js';
export { mountsOf, engineList, wheelList };

const PI = Math.PI, INK = '#1b1a2e', W = '#ffffff';
// [모양, 색, 종류(0 무광 · .5 광택 · 1 금속)] 목록 → 메시 하나
export function toonGeo(list, def = 0.5) {
  const gs = list.map(([g0, color, kind = def]) => {
    const g = new THREE.BufferGeometry(), n = g0.attributes.position.count, c = new THREE.Color(color), a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute('position', g0.attributes.position); g.setAttribute('normal', g0.attributes.normal);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('kind', new THREE.BufferAttribute(new Float32Array(n).fill(kind), 1));
    g.setIndex(g0.index ? Array.from(g0.index.array) : [...Array(n).keys()]); return g;
  });
  return mergeGeometries(gs, false);
}
const cache = new Map();
export function toon(key, make, line = 0, def = 0.5) {
  if (!cache.has(key)) { const g = lighter(toonGeo(make(), def), 0.004); g.userData.cached = true; cache.set(key, g); }
  const g = cache.get(key), m = new THREE.Mesh(g, toonMat()); m.userData.baked = true;
  return m;
}
const ring = (r, t, seg = 24, arc = PI * 2) => new THREE.TorusGeometry(r, t, 8, seg, arc);
const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const cone = (r, h, n = 12) => new THREE.ConeGeometry(r, h, n);
const at = (g, x, y, z) => g.translate(x, y, z);
const pair = (g, c, k) => [[g, c, k], [mir(g), c, k]];
const starPts = (n, a, b) => [...Array(n * 2)].map((_, i) => { const r = i % 2 ? b : a, q = PI / 2 + i * PI / n; return [Math.cos(q) * r, Math.sin(q) * r]; });
const heartPts = s => [[0, -0.9], [0.55, -0.35], [0.95, 0.2], [0.8, 0.7], [0.38, 0.8], [0, 0.42], [-0.38, 0.8], [-0.8, 0.7], [-0.95, 0.2], [-0.55, -0.35]].map(p => [p[0] * s, p[1] * s]);

// ---------------------------------------------------------------- 타이어 · 엔진 · 핸들
const baked = (key, make) => { if (!cache.has(key)) { const g = make(); g.userData.cached = true; cache.set(key, g); } const m = new THREE.Mesh(cache.get(key), toonMat()); m.userData.baked = true; return m; };
const empty = o => { for (const c of [...o.children]) o.remove(c); };
// 카트마다 다른 바퀴 크기(반지름·폭)에 맞춰 통째로 새 바퀴를 끼움
export function dressWheels(kart, id) {
  const p = partById(id); if (!p || p.cat !== 'tire') return;
  for (const nm of ['Wheel_FL', 'Wheel_FR', 'Wheel_RL', 'Wheel_RR', 'Wheel_F', 'Wheel_R']) {
    const n = kart.getObjectByName(nm), w = n && n.userData.wheel; if (!w) continue;
    empty(n); n.add(baked(['T', id, w.x, w.y, w.z, w.r, w.w].join(), () => wheelGeo({ ...w, L: p.look })));
  }
}
// 본래 엔진을 들어내고 같은 자리에 얹은 뒤, 카트의 배기구까지 관을 이음
export function addEngine(kart, id) {
  const p = partById(id); if (!p || p.cat !== 'engine') return; const kid = kart.name, M = mountsOf(kid); let E = kart.getObjectByName('Engine');
  if (E) empty(E); else { E = new THREE.Group(); E.name = 'Engine'; kart.add(E); }
  E.add(baked('E' + id + kid, () => packGeo([...engineList(p.look).map(([g, c, k]) => [g.scale(M.es, M.es, M.es).translate(...M.engine), c, k]), ...headers(kid)])));
}
// 바이크는 손잡이 막대를 부품 색으로 갈고, 가운데에 그 핸들 모양의 작은 장식을 얹음
const bikeBar = L => [...wheelList({ ...L, shape: 3 }), ...(L.shape === 3 ? [] : wheelList(L).map(([g, c, k]) => [g.scale(0.34, 0.34, 0.5).translate(0, 0.015, 0.03), c, k]))];
export function swapWheel(sw, id, pos) {
  const p = partById(id); if (!p || p.cat !== 'wheel' || !sw) return; empty(sw);
  const g = new THREE.Group(); g.position.copy(pos); g.rotation.x = -0.5; const bike = pos.y > 0.8; g.add(bike ? toon('HB' + id, () => bikeBar(p.look)) : toon('H' + id, () => wheelList(p.look))); (sw.parent || sw).add(g); g.updateMatrixWorld(true); sw.attach(g);
}

// ---------------------------------------------------------------- 펫 (크기 약 0.8, 가운데가 원점, 앞 -Z)
const eyes = (x, y, z, r, o = {}) => [...pair(sph(r, x, y, z, 0.85, 1.15, 0.5, 12), o.c || INK), ...pair(sph(r * 0.36, x - r * 0.25, y + r * 0.42, z - r * 0.42, 1, 1, 0.5, 8), W), ...(o.blush === 0 ? [] : pair(sph(r * 0.62, x + r * 1.45, y - r * 1.1, z + r * 0.42, 1.1, 0.6, 0.4, 8), o.blush || '#ff9ab0', 0))];
const mouth = (y, z, w = 0.05) => [[tube([[-w, y + 0.015, z], [0, y - 0.02, z - 0.008], [w, y + 0.015, z]], 0.011, 8, 5), INK, 0]];
export function petList(L) {
  const { body, c, c2, ear } = L; let o = [];
  const E = {
    leaf: () => [[tube([[0, 0.3, 0], [0.01, 0.42, 0.01], [0, 0.48, 0]], 0.016, 8, 6), c2], [plate([[0, 0], [0.12, 0.07], [0.22, 0.02], [0.1, -0.04]], 0.02).translate(0, 0.46, 0), c2], [mir(plate([[0, 0], [0.12, 0.07], [0.22, 0.02], [0.1, -0.04]], 0.02).translate(0, 0.46, 0)), c]],
    round: () => [...pair(sph(0.1, 0.22, 0.27, 0.02), c), ...pair(sph(0.06, 0.22, 0.27, -0.06, 1, 1, 0.5), c2)],
    bunny: () => [...pair(sph(0.075, 0.12, 0.47, 0.04, 1, 2.6, 0.7).rotateZ(-0.12), c), ...pair(sph(0.042, 0.12, 0.47, -0.005, 1, 2.6, 0.5).rotateZ(-0.12), '#ffd0d8')],
    flop: () => pair(sph(0.1, 0.33, 0.1, 0.02, 0.6, 1.7, 1).rotateZ(0.2), c2),
    cat: () => [...pair(cone(0.1, 0.2, 4).rotateY(PI / 4).rotateZ(-0.35).translate(0.21, 0.31, 0), c2), ...pair(cone(0.055, 0.12, 4).rotateY(PI / 4).rotateZ(-0.35).translate(0.2, 0.3, -0.05), '#ffb8c8')],
    horn: () => [...pair(taper([[0.14, 0.26, 0.02], [0.24, 0.4, 0.08], [0.24, 0.52, 0.18]], 0.05, 0.01, 10, 8), '#ffd86a', 1)],
    crest: () => [0, 1, 2].map(i => [plate([[0, 0], [0.05, 0.12], [0, 0.28 - i * 0.05], [-0.05, 0.1]], 0.03).rotateY(PI / 2).rotateX(-0.2 + i * 0.5).translate(0, 0.26 - i * 0.03, 0.02 + i * 0.1), [c, c2, '#fff0a0'][i]]),
    none: () => [],
  }[ear]();
  if (body === 'blob') o = [[sph(0.33, 0, 0, 0, 1.02, 0.95, 0.95), c], [sph(0.2, 0, -0.12, -0.2, 1.1, 0.8, 0.5), W, 0], ...eyes(0.12, 0.05, -0.29, 0.06), ...mouth(-0.05, -0.325), ...pair(sph(0.08, 0.32, -0.1, -0.05), c2), ...pair(sph(0.09, 0.14, -0.31, -0.03, 1, 0.6, 1.3), c2)];
  if (body === 'bear') o = [[sph(0.3, 0, 0.06, 0, 1.05, 0.95, 0.9), c], [sph(0.24, 0, -0.24, 0.06, 1.05, 0.9, 1.1), c], [cyl(0.075, 0.09, 0.08, 0, 0.0, -0.28, 'z'), c2], ...eyes(0.13, 0.12, -0.25, 0.055), ...[-0.12, 0.06].flatMap(z => pair(sph(0.08, 0.2, -0.38, z, 0.9, 1.1, 1), c2)), ...pair(sph(0.07, 0.27, -0.16, -0.1), c2), [ring(0.23, 0.02).rotateX(PI / 2).translate(0, -0.2, 0.06), c2]];
  if (body === 'phage') o = [[new THREE.IcosahedronGeometry(0.28, 0).scale(1, 1.1, 1).translate(0, 0.16, 0), c], ...eyes(0.1, 0.16, -0.235, 0.055), ...mouth(0.06, -0.25, 0.04), [cyl(0.075, 0.075, 0.24, 0, -0.2, 0), W], ...[0, 1, 2].map(i => [ring(0.08, 0.018, 14).rotateX(PI / 2).translate(0, -0.12 - i * 0.075, 0), c2]), [cyl(0.13, 0.11, 0.05, 0, -0.33, 0, 'y', 6), c2], ...[0, 1, 2, 3, 4, 5].map(i => [tube([[0.1, -0.33, 0], [0.32, -0.2, 0], [0.42, -0.48, 0]], 0.02, 10, 6).rotateY(i * PI / 3 + 0.5), c2])];
  if (body === 'jelly') o = [[new THREE.SphereGeometry(0.34, 22, 12, 0, PI * 2, 0, PI * 0.56).translate(0, 0.0, 0), c], [sph(0.3, 0, -0.02, 0, 1, 0.3, 1), c2], ...eyes(0.12, 0.08, -0.3, 0.055), ...mouth(0.0, -0.335), ...[...Array(7)].map((_, i) => { const q = i / 7 * PI * 2, x = Math.cos(q) * 0.2, z = Math.sin(q) * 0.2; return [taper([[x, -0.05, z], [x * 1.25, -0.22, z * 1.1], [x * 0.9, -0.36, z], [x * 1.3, -0.5, z * 1.2]], 0.035, 0.012, 14, 6), i % 2 ? c2 : W]; }), ...[0, 1, 2].map(i => [sph(0.04, Math.cos(i * 2 + 0.5) * 0.16, 0.27, Math.sin(i * 2 + 0.5) * 0.16), W])];
  if (body === 'slime') o = [[new THREE.LatheGeometry([[0, 0.33], [0.1, 0.31], [0.24, 0.18], [0.33, -0.05], [0.4, -0.25], [0.36, -0.33], [0, -0.34]].map(p => new THREE.Vector2(...p)), 26), c], ...eyes(0.12, 0.0, -0.31, 0.062), ...mouth(-0.1, -0.36), ...pair(sph(0.1, 0.4, -0.27, 0.05), c), [sph(0.1, 0.1, 0.18, 0.12, 1, 0.8, 1), c2], [sph(0.035, -0.13, 0.2, -0.15), W], [sph(0.05, 0.02, 0.4, 0), c]];
  if (body === 'dog') o = [[sph(0.31, 0, 0.05, 0), c], [sph(0.15, 0, -0.05, -0.24, 1.15, 0.85, 0.8), W, 0], [sph(0.05, 0, 0.0, -0.36, 1.2, 0.85, 0.8), INK], ...eyes(0.14, 0.13, -0.26, 0.055, { blush: 0 }), [sph(0.05, 0, -0.14, -0.33, 0.9, 1.1, 0.5), '#ff7f9a'], [sph(0.23, 0, -0.27, 0.12, 0.95, 0.85, 1.15), c], ...[-0.04, 0.26].flatMap(z => pair(sph(0.07, 0.13, -0.42, z), W, 0)), [taper([[0, -0.2, 0.34], [0, -0.05, 0.46], [0, 0.1, 0.44]], 0.05, 0.025, 10, 8), c2], [ring(0.22, 0.03).rotateX(PI / 2).translate(0, -0.16, 0.04), '#ff5f7a']];
  if (body === 'cat') o = [[sph(0.31, 0, 0.05, 0, 1.08, 0.95, 0.95), c], ...eyes(0.13, 0.07, -0.27, 0.062), ...mouth(-0.06, -0.3, 0.04), [sph(0.022, 0, -0.01, -0.31), '#ff7f9a'], ...pair(tube([[0.18, -0.03, -0.25], [0.4, 0.0, -0.22]], 0.008, 4, 4), INK, 0), ...pair(tube([[0.18, -0.07, -0.25], [0.4, -0.1, -0.22]], 0.008, 4, 4), INK, 0), ...[0, 1, 2].map(i => [sph(0.045, (i - 1) * 0.09, 0.32, -0.06, 0.6, 0.5, 1.6), c2]), [sph(0.2, 0, -0.28, 0.1, 0.95, 0.85, 1.1), c], ...pair(sph(0.065, 0.11, -0.42, -0.04), W, 0), [tube([[0.05, -0.28, 0.3], [0.2, -0.2, 0.42], [0.18, 0.02, 0.46], [0.3, 0.12, 0.42]], 0.04, 16, 8), c2], [new THREE.SphereGeometry(0.05, 10, 8).translate(0, -0.2, -0.13), '#ffd21f', 1]];
  if (body === 'worm') o = [...[0, 1, 2, 3].map(i => [sph(0.19 - i * 0.02, Math.sin(i * 1.4) * 0.06, -0.2 + Math.abs(Math.sin(i * 1.2)) * 0.07, 0.02 + i * 0.2), i % 2 ? c2 : c]), [sph(0.27, 0, 0.05, -0.12), c], ...eyes(0.11, 0.09, -0.36, 0.055), ...mouth(0.0, -0.39), ...pair(tube([[0.08, 0.28, -0.1], [0.14, 0.42, -0.14], [0.2, 0.46, -0.2]], 0.014, 8, 5), c2), ...pair(sph(0.04, 0.21, 0.47, -0.21), '#ff6fa8'), [cyl(0.13, 0.13, 0.035, 0, -0.17, -0.36, 'z'), '#ffcf3a', 1], [ring(0.09, 0.014, 18).translate(0, -0.17, -0.385), '#c98a1f', 1]];
  if (body === 'dragon') o = [[sph(0.29, 0, 0.08, -0.04, 1, 0.95, 0.95), c], [sph(0.14, 0, 0.0, -0.29, 1.15, 0.75, 0.9), c], ...pair(sph(0.018, 0.05, 0.03, -0.41), INK), ...eyes(0.15, 0.16, -0.26, 0.058), [sph(0.22, 0, -0.24, 0.1, 1, 0.95, 1.15), c], [sph(0.16, 0, -0.26, -0.02, 1, 1, 0.8), '#fff6d0', 0], ...pair(plate([[0, 0], [0.2, 0.24], [0.42, 0.26], [0.34, 0.1], [0.36, -0.04], [0.18, -0.02]], 0.025).rotateY(-0.5).translate(0.16, -0.12, 0.16), c2), [taper([[0, -0.3, 0.3], [0.05, -0.32, 0.5], [0.12, -0.16, 0.6]], 0.1, 0.02, 12, 8), c], [cone(0.07, 0.13, 4).translate(0.12, -0.1, 0.61), c2], ...pair(sph(0.07, 0.13, -0.42, 0.02), c)];
  if (body === 'ghost') o = [[new THREE.LatheGeometry([[0, 0.36], [0.13, 0.34], [0.27, 0.2], [0.31, 0], [0.32, -0.26], [0, -0.26]].map(p => new THREE.Vector2(...p)), 24), c], ...[...Array(7)].map((_, i) => [sph(0.105, Math.cos(i * PI * 2 / 7) * 0.215, -0.27, Math.sin(i * PI * 2 / 7) * 0.215), c]), ...eyes(0.11, 0.08, -0.28, 0.068), [sph(0.045, 0, -0.06, -0.3, 0.9, 1.2, 0.5), '#7a4fd0'], ...pair(sph(0.08, 0.34, -0.03, -0.08, 1.3, 0.7, 0.8), c), [ring(0.14, 0.022).rotateX(PI / 2 - 0.2).translate(0, 0.47, 0.03), c2]];
  if (body === 'penguin') o = [[sph(0.31, 0, 0, 0, 1, 1.15, 0.95), c], [sph(0.24, 0, -0.06, -0.12, 1, 1.12, 0.85), c2, 0], ...pair(sph(0.13, 0.1, 0.14, -0.2, 1, 1, 0.5), c2, 0), ...eyes(0.11, 0.13, -0.27, 0.05), [cone(0.06, 0.14, 4).rotateX(-PI / 2).scale(1.3, 0.7, 1).translate(0, 0.05, -0.36), '#ffb01f'], ...pair(sph(0.12, 0.33, -0.05, 0, 0.45, 1.5, 0.9).rotateZ(0.12), c), ...pair(sph(0.09, 0.12, -0.36, -0.08, 1.1, 0.45, 1.4), '#ffb01f'), [ring(0.25, 0.035).rotateX(PI / 2 - 0.1).translate(0, -0.02, -0.02), '#ff5f7a']];
  if (body === 'phoenix') { const fe = (l, w) => plate([[0, -w * 0.4], [l * 0.45, -w], [l, 0], [l * 0.55, w * 0.7], [0, w * 0.4]], 0.025); o = [[sph(0.3, 0, 0.04, 0), c], [sph(0.2, 0, -0.1, -0.17, 1, 0.95, 0.7), '#fff3c0', 0], ...eyes(0.12, 0.1, -0.265, 0.055), [cone(0.06, 0.15, 4).rotateX(-PI / 2).translate(0, 0.02, -0.36), '#ff8a1f'], ...[[0.5, 0.7, c2], [0.44, 0.3, '#ff8a1f'], [0.34, -0.1, c]].flatMap(([l, a, col]) => pair(fe(l, 0.075).rotateZ(a).rotateY(-0.45).translate(0.22, 0.02, 0.06), col)), ...[-0.4, 0, 0.4].map((a, i) => [fe(0.55, 0.08).rotateY(-PI / 2).rotateX(-0.2).rotateY(a).translate(0, -0.1, 0.22), i === 1 ? '#fff0a0' : c2]), ...pair(sph(0.05, 0.1, -0.31, -0.05), '#ff8a1f')]; }
  return [...o, ...E];
}
// ---------------------------------------------------------------- 풍선 (아래 끝이 원점, 높이 약 0.9)
export function balloonList(L) {
  const { shape, c, c2 } = L, knot = [mergeGeometries([cone(0.05, 0.08, 10).translate(0, 0.03, 0), cyl(0.022, 0.035, 0.24, 0, 0.12, 0, 'y', 8)]), c], hi = (x, y, z, r = 0.07) => [sph(r, x, y, z, 0.8, 1.3, 0.5, 10), W], face = (y, z, x = 0.12, r = 0.045) => [...eyes(x, y, z, r), ...mouth(y - 0.1, z - 0.02)];
  switch (shape) {
    case 'round': return [knot, [sph(0.38, 0, 0.47, 0, 1, 1.12, 1), c], hi(-0.17, 0.66, -0.29), ...face(0.46, -0.365)];
    case 'cluster': return [knot, ...[[0, 0.62, 0, 0.27], [0.25, 0.42, 0.05, 0.22], [-0.25, 0.4, 0.02, 0.23], [0.02, 0.36, -0.22, 0.2], [0.05, 0.38, 0.24, 0.2]].flatMap(([x, y, z, r], i) => [[sph(r, x, y, z), i % 2 ? c2 : c], hi(x - r * 0.4, y + r * 0.45, z - r * 0.72, r * 0.18)])];
    case 'nucleus': return [knot, [sph(0.37, 0, 0.45, 0), c], [sph(0.18, 0.1, 0.52, -0.23), c2], hi(-0.18, 0.62, -0.27), ...[0, 1, 2, 3, 4, 5, 6].map(i => [sph(0.04, Math.cos(i * 2.4) * 0.34, 0.45 + Math.sin(i * 1.7) * 0.2, Math.sin(i * 2.4) * 0.28), c2])];
    case 'heart': return [knot, [plate(heartPts(0.42), 0.2, true, 0.09).translate(0, 0.44, 0), c], hi(-0.2, 0.62, -0.19), ...face(0.47, -0.19)];
    case 'star': return [knot, [plate(starPts(5, 0.44, 0.24), 0.18, true, 0.08).translate(0, 0.45, 0), c], ...face(0.45, -0.17), hi(-0.05, 0.68, -0.16, 0.05)];
    case 'donut': return [knot, [new THREE.TorusGeometry(0.27, 0.15, 14, 30).translate(0, 0.46, 0), c], [sph(0.2, 0, 0.46, 0, 1, 1, 0.3), c2], hi(-0.2, 0.64, -0.14), ...eyes(0.09, 0.47, -0.07, 0.035)];
    case 'shield': return [knot, [plate([[0, -0.42], [0.32, -0.16], [0.37, 0.28], [0, 0.42], [-0.37, 0.28], [-0.32, -0.16]], 0.14, true, 0.06).translate(0, 0.47, 0), c2], [plate([[0, -0.3], [0.22, -0.1], [0.26, 0.2], [0, 0.3], [-0.26, 0.2], [-0.22, -0.1]], 0.22, true, 0.03).translate(0, 0.47, 0), c], [box(0.07, 0.28, 0.32, 0, 0.47, 0), W], [box(0.28, 0.07, 0.32, 0, 0.47, 0), W]];
    case 'helix': return [knot, ...[0, PI].map(p => [tube([...Array(15)].map((_, i) => { const t = i / 14, a = t * PI * 3 + p; return [Math.cos(a) * 0.24, 0.06 + t * 0.86, Math.sin(a) * 0.24]; }), 0.075, 50, 9), p ? c2 : c]), ...[...Array(7)].map((_, i) => { const t = (i + 0.5) / 7, a = t * PI * 3; return [new THREE.CapsuleGeometry(0.025, 0.42, 3, 6).rotateZ(PI / 2).rotateY(-a).translate(0, 0.06 + t * 0.86, 0), W]; })];
    case 'whale': return [knot, [loft([[-0.42, 0.12, 0.34, 0.58, 0.95], [-0.25, 0.28, 0.2, 0.74, 0.95], [0.05, 0.3, 0.19, 0.74, 0.95], [0.35, 0.13, 0.34, 0.6, 0.95], [0.55, 0.04, 0.5, 0.6, 0.95]], 22, 5), c], [sph(0.24, 0, 0.32, -0.14, 1, 0.6, 1.2), c2], ...pair(plate([[0, 0], [0.12, 0.12], [0.26, 0.12], [0.14, -0.02]], 0.03).rotateX(-1).translate(0.02, 0.56, 0.58), c), ...eyes(0.24, 0.46, -0.28, 0.04), ...pair(plate([[0, 0], [0.24, -0.06], [0.2, -0.16], [0, -0.1]], 0.03).translate(0.24, 0.36, 0), c), [tube([[0, 0.72, -0.1], [0, 0.85, -0.1], [0.1, 0.9, -0.1]], 0.025, 8, 6), '#a8e6ff'], [tube([[0, 0.72, -0.1], [0, 0.85, -0.1], [-0.1, 0.9, -0.1]], 0.025, 8, 6), '#a8e6ff']];
    case 'hotair': return [...[...Array(8)].map((_, i) => [new THREE.SphereGeometry(0.37, 6, 16, i * PI / 4, PI / 4, 0, PI * 0.86).scale(1, 1.1, 1).translate(0, 0.56, 0), i % 2 ? c2 : c]), [ring(0.17, 0.03).rotateX(PI / 2).translate(0, 0.19, 0), '#8a4a12'], ...[0, 1, 2, 3].map(i => [cyl(0.01, 0.01, 0.16, Math.cos(i * PI / 2 + 0.8) * 0.1, 0.12, Math.sin(i * PI / 2 + 0.8) * 0.1), '#8a4a12']), [cyl(0.12, 0.1, 0.14, 0, 0.0, 0), '#c98a4a', 0], [ring(0.12, 0.02).rotateX(PI / 2).translate(0, 0.07, 0), '#8a4a12']];
    case 'capsid': return [knot, [new THREE.IcosahedronGeometry(0.4, 0).translate(0, 0.46, 0), c], ...new THREE.IcosahedronGeometry(0.4, 0).attributes.position.array.reduce((a, v, i, arr) => { if (i % 3 === 0) { const k = [v, arr[i + 1], arr[i + 2]].map(x => x.toFixed(2)).join(); if (!a.k.has(k)) { a.k.add(k); a.o.push([sph(0.055, v, arr[i + 1] + 0.46, arr[i + 2], 1, 1, 1, 8), c2]); } } return a; }, { k: new Set(), o: [] }).o];
    case 'cloud': return [knot, ...[[0, 0.52, 0, 0.27], [0.27, 0.42, 0, 0.2], [-0.27, 0.42, 0, 0.21], [0.13, 0.38, -0.16, 0.18], [-0.12, 0.37, -0.17, 0.18], [0, 0.4, 0.18, 0.2]].map(([x, y, z, r]) => [sph(r, x, y, z), c]), ...face(0.45, -0.32, 0.1, 0.04), [plate([[0.02, 0.1], [-0.1, -0.06], [-0.01, -0.05], [-0.05, -0.2], [0.1, -0.01], [0.01, -0.01], [0.09, 0.1]], 0.04, false).translate(0.14, 0.2, -0.12), c2], [plate([[0.02, 0.1], [-0.1, -0.06], [-0.01, -0.05], [-0.05, -0.2], [0.1, -0.01], [0.01, -0.01], [0.09, 0.1]], 0.04, false).translate(-0.16, 0.18, 0), c2]];
    default: return [knot, [sph(0.32, 0, 0.47, 0), c], [ring(0.44, 0.035, 34).scale(1, 1, 0.5).rotateX(PI / 2 - 0.35).rotateZ(0.3).translate(0, 0.47, 0), c2], [ring(0.52, 0.018, 34).rotateX(PI / 2 - 0.35).rotateZ(0.3).translate(0, 0.47, 0), '#ffe27a'], ...[...Array(9)].map((_, i) => [plate(starPts(4, 0.055, 0.02), 0.02, false, 0.006).translate(Math.cos(i * 2.4) * 0.22, 0.47 + Math.sin(i * 1.9) * 0.2, -0.27 + (i % 3) * 0.03), '#fff6c8']), hi(-0.12, 0.62, -0.26, 0.05)];
  }
}
// ---------------------------------------------------------------- 고글 (캐릭터 머리 좌표: 눈높이 y .98, 얼굴 앞 z -.40)
const GY = 0.985, GZ = -0.415;
export function goggleList(L) {
  const { shape, c, c2 } = L, o = [], a = (g, col, k) => o.push([g, col, k]), P = (g, col, k) => o.push(...pair(g, col, k)), X = 0.165, F = (g, x = X) => g.rotateY(0.28).translate(x, GY, GZ + 0.03);
  const strap = col => a(new THREE.TorusGeometry(0.46, 0.035, 8, 34, PI * 1.24).scale(1, 1, 1.1).rotateZ(PI / 2 + PI * 0.38 - PI).rotateX(PI / 2).rotateY(0).translate(0, GY + 0.01, 0.02), col, 0);
  const bridge = col => a(new THREE.CapsuleGeometry(0.02, 0.08, 3, 6).rotateZ(PI / 2).translate(0, GY + 0.02, GZ), col);
  const glass = (g, col) => { const m = [g]; return m; }; void glass;
  if (shape !== 'third' && shape !== 'heart' && shape !== 'star') strap(shape === 'visor' ? c2 : c2);
  const R = (r, t) => ring(r, t, 26);
  if (shape === 'lab') { P(F(R(0.15, 0.022).scale(1.05, 0.9, 1)), c2); bridge(c2); P(cyl(0.05, 0.05, 0.04, 0.455, GY, -0.05, 'x'), c); }
  if (shape === 'racer') { P(F(R(0.15, 0.036)), c); P(F(R(0.12, 0.016).translate(0, 0, -0.025)), '#ffe27a', 1); bridge(c2); }
  if (shape === 'dive') { a(tube([[-0.36, GY, GZ + 0.12], [-0.28, GY + 0.16, GZ + 0.02], [0, GY + 0.17, GZ - 0.03], [0.28, GY + 0.16, GZ + 0.02], [0.36, GY, GZ + 0.12], [0.27, GY - 0.15, GZ + 0.03], [0.07, GY - 0.12, GZ - 0.03], [0, GY - 0.05, GZ - 0.05], [-0.07, GY - 0.12, GZ - 0.03], [-0.27, GY - 0.15, GZ + 0.03], [-0.36, GY, GZ + 0.12]], 0.035, 60, 8), c2); a(tube([[0.42, GY, GZ + 0.35], [0.5, GY + 0.2, GZ + 0.35], [0.48, GY + 0.62, GZ + 0.4]], 0.035, 16, 8), c); }
  if (shape === 'scope') { a(F(cyl(0.13, 0.15, 0.14, 0, 0, -0.04, 'z')), c2); a(F(R(0.14, 0.024).translate(0, 0, -0.12)), c); a(F(box(0.24, 0.014, 0.012, 0, 0, -0.125)), c); a(F(box(0.014, 0.24, 0.012, 0, 0, -0.125)), c); a(F(R(0.13, 0.024), -X), c2); }
  if (shape === 'heart' || shape === 'star') { const pts = shape === 'heart' ? heartPts(0.19) : starPts(5, 0.21, 0.12), hole = pts.map(p => [p[0] * 0.68, p[1] * 0.68]); const c3 = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0] * 0.86, p[1] * 0.86, 0)), true, 'catmullrom', shape === 'star' ? 0.05 : 0.5); void hole; P(F(new THREE.TubeGeometry(c3, 60, 0.028, 7, true)), c); bridge(c2); P(tube([[0.33, GY + 0.03, GZ + 0.06], [0.42, GY + 0.04, GZ + 0.22], [0.42, GY + 0.03, GZ + 0.42]], 0.018, 12, 6), c); }
  if (shape === 'micro') { P(F(cyl(0.1, 0.14, 0.2, 0, 0, -0.08, 'z')), c2); P(F(R(0.105, 0.022).translate(0, 0, -0.18)), c); P(F(R(0.145, 0.02).translate(0, 0, 0)), c); bridge(c2); }
  if (shape === 'guard') { P(F(new THREE.TorusGeometry(0.17, 0.034, 8, 4).rotateZ(PI / 4).scale(1.05, 0.95, 1)), c2); P(F(sph(0.035, 0.15, 0.13, -0.02)), c); P(F(sph(0.035, 0.15, -0.13, -0.02)), c); bridge(c2); }
  if (shape === 'night') { P(F(cyl(0.085, 0.12, 0.26, 0, 0, -0.1, 'z')), c2); P(F(cyl(0.075, 0.075, 0.02, 0, 0, -0.24, 'z')), c); P(F(R(0.09, 0.018).translate(0, 0, -0.23)), '#4a5a4a'); a(box(0.16, 0.09, 0.1, 0, GY + 0.1, GZ - 0.05), c2); a(sph(0.025, 0, GY + 0.1, GZ - 0.11), c); }
  if (shape === 'visor') { const v = new THREE.CylinderGeometry(0.47, 0.47, 0.17, 30, 1, true, PI - 1.05, 2.1).scale(1, 1, 0.98).translate(0, GY, 0.03); a(tube([...Array(9)].map((_, i) => { const q = -1.1 + i * 0.275; return [Math.sin(q) * 0.48, GY + 0.1, 0.03 - Math.cos(q) * 0.475]; }), 0.022, 30, 7), c); a(tube([...Array(9)].map((_, i) => { const q = -1.1 + i * 0.275; return [Math.sin(q) * 0.48, GY - 0.1, 0.03 - Math.cos(q) * 0.475]; }), 0.022, 30, 7), c2); void v; P(cyl(0.09, 0.09, 0.05, 0.46, GY, 0.0, 'x'), c); }
  if (shape === 'third') { a(ring(0.47, 0.028, 40).scale(1, 1, 1.02).rotateX(PI / 2 + 0.08).translate(0, GY + 0.24, 0), c, 1); a(plate([[-0.13, 0], [0, 0.09], [0.13, 0], [0, -0.09]], 0.05, true).translate(0, GY + 0.27, GZ - 0.03), c, 1); a(sph(0.06, 0, GY + 0.27, GZ - 0.06, 1, 1, 0.6), c2); a(sph(0.025, 0.015, GY + 0.29, GZ - 0.1), W); P(F(R(0.15, 0.018)), c, 1); bridge(c); }
  return o;
}
// 고글 렌즈 (비침)
function lens(L) {
  const g = [], F = (q, x) => q.rotateY(Math.sign(x) * 0.28).translate(x, GY, GZ + 0.025); const s = L.shape;
  if (s === 'visor') g.push(new THREE.CylinderGeometry(0.478, 0.478, 0.19, 30, 1, true, PI - 1.08, 2.16).translate(0, GY, 0.03));
  else if (s === 'dive') g.push(new THREE.SphereGeometry(0.47, 24, 10, PI * 0.28, PI * 0.44, PI * 0.4, PI * 0.2).rotateY(PI).scale(-1, 1, 1).translate(0, GY, 0.03));
  else if (s !== 'night') for (const x of [-0.165, 0.165]) g.push(F(new THREE.CircleGeometry(s === 'micro' ? 0.1 : 0.145, 22).translate(0, 0, s === 'micro' ? -0.17 : 0), x));
  if (!g.length) return null;
  const m = new THREE.MeshBasicMaterial({ color: L.c, transparent: true, opacity: s === 'visor' ? 0.5 : 0.3, side: THREE.DoubleSide, depthWrite: false }); m.name = 'lens' + L.c; m.userData.cached = true;
  const me = new THREE.Mesh(mergeGeometries(g.map(q => { const n = q.index ? q.toNonIndexed() : q; n.deleteAttribute('uv'); return n; })), m); me.renderOrder = 3; return me;
}
export function makeGoggles(id, lines) { const it = gearById(id); if (!it || it.kind !== 'gog') return null; const g = new THREE.Group(), m = toon(id, () => goggleList(it.look), 0.01); g.add(m); if (m.children[0]) lines.push(m.children[0]); const l = lens(it.look); if (l) g.add(l); return g; }

// 펫과 풍선 (원점 = 앉는 바닥 / 묶는 끝, 앞 -Z)
const PET = 0.5, BAL = 0.56, FOOT = { jelly: 0.5, phage: 0.48, bear: 0.47, dog: 0.49, cat: 0.48, dragon: 0.49 };
export function makePet(id) { const it = gearById(id); if (!it || it.kind !== 'pet') return null; const g = new THREE.Group(), m = toon(id, () => petList(it.look), 0, 0.3); m.scale.setScalar(PET); m.position.y = (FOOT[it.look.body] || 0.36) * PET; g.add(m); g.userData.body = m; return g; }
export function makeBalloon(id) { const it = gearById(id); if (!it || it.kind !== 'bal') return null; const g = new THREE.Group(), m = toon(id, () => balloonList(it.look)); m.rotation.y = PI; m.scale.setScalar(BAL); g.add(m); g.userData.body = m; return g; }
// 펫이 앉는 작은 의자: 받침 위 둥근 방석 + 허리 고리 + 기둥
const cradle = c => [[new THREE.LatheGeometry([[0, 0.02], [0.1, 0.022], [0.135, 0.045], [0.15, 0.085], [0.165, 0.085], [0.155, 0.03], [0.11, 0], [0, 0]].map(p => new THREE.Vector2(...p)).reverse(), 18), c, 0.5], [cyl(0.11, 0.11, 0.02, 0, 0.03, 0, 'y', 14), '#23262e', 0], [ring(0.158, 0.009, 20).rotateX(PI / 2).translate(0, 0.088, 0), '#c3ccd6', 1]];
const stringMat = new THREE.MeshBasicMaterial({ color: '#e9ecf2' }); stringMat.name = 'string'; stringMat.userData.cached = true;
// root 는 +Z 가 앞. 카트 모델(holder)은 -Z 가 앞이라 자리 값의 x·z 를 뒤집어 씀. holder 에 달아 차체와 함께 기울어짐
export function attachGear(root, gear) {
  const pet = makePet(gear && gear.pet), bal = makeBalloon(gear && gear.bal); if (!pet && !bal) return null;
  let kid = 'k01', H = root; root.traverse(o => { if (/^k\d\d$/.test(o.name)) { kid = o.name; H = o.parent || root; } }); const M = mountsOf(kid), flip = H === root ? -1 : 1, P = new THREE.Vector3(...M.pet), A = new THREE.Vector3(...M.hook); if (flip < 0) for (const v of [P, A]) { v.x *= -1; v.z *= -1; }
  const B = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3(); let str = null;
  if (pet) { const c = toon('cradle' + kid, () => cradle('#e9ecef')); c.position.copy(P); H.add(c); H.add(pet); pet.position.copy(P); pet.scale.setScalar(1); if (flip < 0) pet.rotation.y = PI; }
  if (bal) { H.add(bal); str = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 1, 5).translate(0, 0.5, 0), stringMat); H.add(str); }
  let t = Math.random() * 9, lag = 0, sw = 0, hop = 0; const ph = Math.random() * 6, side = Math.sign(A.x) || 1, turn = flip < 0 ? PI : 0;
  return { pet, bal, cheer() { hop = 0.7; }, update(dt, s) {
    t += dt; lag += (Math.min(1, (s.speed || 0) / 45) - lag) * Math.min(1, dt * 3); sw += ((s.steer || 0) - sw) * Math.min(1, dt * 4); if (hop > 0) hop -= dt;
    if (pet) { const h = hop > 0 ? Math.abs(Math.sin(hop * 13)) * 0.3 : 0, b = Math.abs(Math.sin(t * 9 + ph)) * 0.008 * lag; pet.position.set(P.x, P.y + 0.035 + h + b, P.z); pet.rotation.set(-0.1 * lag, turn + (hop > 0 ? hop * 9 : -sw * 0.3 + Math.sin(t * 0.8 + ph) * 0.12), sw * 0.16 + Math.sin(t * 2.3) * 0.03); const q = 1 + Math.sin(t * 5.2 + ph) * 0.02; pet.scale.set(1 / Math.sqrt(q), q, 1 / Math.sqrt(q)); }
    if (bal) { B.set(A.x + side * (0.42 - sw * side * 0.12) + Math.sin(t * 1.3 + ph) * 0.04, A.y + 0.62 - lag * 0.16 + Math.sin(t * 2) * 0.03, A.z + flip * (0.12 + lag * 0.42)); bal.position.copy(B); bal.rotation.set(flip * lag * 0.5, turn + Math.sin(t * 0.9) * 0.2, sw * 0.2 + Math.sin(t * 1.6) * 0.05); str.position.copy(A); d.copy(B).sub(A); str.scale.set(1, d.length(), 1); str.quaternion.setFromUnitVectors(Y, d.normalize()); }
  } };
}

// ---------------------------------------------------------------- 상점 그림용: 물건 하나만 (구울 때만 씀)
function bottleList(L) {
  const { bottle: b, c1, c2 } = L, o = [], a = (g, c, k) => o.push([g, c, k]), latheOf = pts => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), 26);
  const label = (r, y, h) => { a(new THREE.CylinderGeometry(r + 0.008, r + 0.008, h, 26, 1, true, -0.9, 1.8).rotateY(PI).translate(0, y, 0), W, 0); a(plate([[0, 0.13], [0.09, -0.02], [0.05, -0.1], [-0.05, -0.1], [-0.09, -0.02]].map(p => [p[0] * h * 2.4, p[1] * h * 2.4]), 0.02).translate(0, y, -r - 0.015), c2); };
  if (b === 0) { a(box(0.5, 0.62, 0.3, 0, 0, 0), c1); a(box(0.52, 0.12, 0.32, 0, -0.24, 0), c2); a(tube([[0.02, 0.3, 0], [0.05, 0.46, 0], [0.22, 0.46, 0], [0.24, 0.3, 0]], 0.035, 20, 8), c2); a(cyl(0.07, 0.08, 0.12, -0.15, 0.36, 0), c2); a(plate([[0, 0.16], [0.11, -0.02], [0.06, -0.12], [-0.06, -0.12], [-0.11, -0.02]], 0.03).translate(0, 0.05, -0.17), W, 0); }
  if (b === 1) { a(latheOf([[0, -0.38], [0.24, -0.38], [0.26, -0.33], [0.26, 0.05], [0.2, 0.16], [0.09, 0.22], [0.09, 0.32], [0, 0.32]]), c1); a(cyl(0.11, 0.11, 0.12, 0, 0.37, 0), c2); label(0.26, -0.13, 0.28); }
  if (b === 2) { a(latheOf([[0, -0.38], [0.32, -0.38], [0.37, -0.33], [0.36, -0.27], [0.11, 0.12], [0.1, 0.32], [0.13, 0.35], [0, 0.35]]), c1); a(latheOf([[0.375, -0.32], [0.365, -0.26], [0.24, -0.06], [0, -0.06]]), c2); a(cyl(0.085, 0.07, 0.13, 0, 0.4, 0), '#8a5a2a', 0); for (const [x, y, r] of [[-0.12, -0.2, 0.04], [0.05, -0.14, 0.03], [0.14, -0.27, 0.035]]) a(sph(r, x, y, -0.29 + (y + 0.2) * 0.9), W); }
  if (b === 3) { a(cyl(0.27, 0.27, 0.7, 0, 0, 0, 'y', 28), c2); for (const y of [-0.35, -0.12, 0.12, 0.35]) a(ring(0.275, 0.022, 28).rotateX(PI / 2).translate(0, y, 0), c1, 1); a(cyl(0.05, 0.05, 0.06, 0.1, 0.38, 0), c1); label(0.27, 0, 0.18); }
  if (b === 4) { a(new THREE.CapsuleGeometry(0.17, 0.4, 8, 22), c1); a(new THREE.CapsuleGeometry(0.175, 0.12, 8, 22).translate(0, -0.15, 0), c2); for (const y of [0.3, -0.36]) a(cyl(0.15, 0.15, 0.09, 0, y + 0.06 * Math.sign(y), 0), '#dfe7ef', 1); a(ring(0.18, 0.02).rotateX(PI / 2).translate(0, 0.02, 0), W); for (const y of [-0.05, -0.18, -0.28]) a(sph(0.025, 0.05 * Math.sin(y * 40), y, -0.17), W); }
  if (b === 5) { a(cyl(0.27, 0.25, 0.62, 0, -0.05, 0, 'y', 28), c1); a(cyl(0.278, 0.262, 0.38, 0, -0.17, 0, 'y', 28), c2); a(ring(0.275, 0.025, 28).rotateX(PI / 2).translate(0, 0.27, 0), W); a(plate([[-0.06, 0], [0.06, 0], [0, 0.08]], 0.03).rotateX(-0.6).translate(0, 0.26, -0.29), W); for (let i = 0; i < 4; i++) a(box(0.09, 0.016, 0.02, 0.05, 0.1 - i * 0.11, -0.275), W, 0); }
  return o;
}
export function itemMesh(id) {
  const g = new THREE.Group(), p = partById(id), it = gearById(id);
  if (p) {
    const L = p.look;
    if (p.cat === 'tire') { g.add(baked('TI' + id, () => wheelGeo({ x: -0.001, y: 0.42, z: 0, r: 0.42, w: 0.34, L }))); g.userData = { r: 0.48, y: 0.42, yaw: 0.85 }; }
    else if (p.cat === 'engine') { g.add(toon('E' + id, () => engineList(L))); g.userData = { r: L.n > 2 && L.kind !== 4 && L.kind !== 5 ? 0.38 : 0.31, y: 0.18, yaw: 0.6, pitch: 0.4 }; }
    else if (p.cat === 'wheel') { g.add(toon('H' + id, () => wheelList(L), 0.01)); g.userData = { r: 0.24, y: 0.03, yaw: 0.35 }; }
    else { g.add(toon('B' + id, () => bottleList(L))); g.userData = { r: 0.5, y: 0.02, yaw: PI + 0.4 }; }
  } else if (it.kind === 'pet') { g.add(toon(id, () => petList(it.look), 0, 0.3)); g.userData = { r: 0.62, y: 0.04, yaw: PI + 0.4 }; }
  else if (it.kind === 'bal') { g.add(toon(id, () => balloonList(it.look), 0.013)); g.userData = { r: 0.54, y: 0.46, yaw: PI + 0.3 }; }
  else { g.add(makeGoggles(id, [])); g.userData = { r: 0.5, y: id === 'g12' ? 1.1 : id === 'g03' ? 1.1 : 0.99, yaw: PI + 0.45 }; }
  return g;
}
