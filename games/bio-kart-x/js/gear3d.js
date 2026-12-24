// 파츠(타이어·엔진·핸들) · 펫 · 풍선 · 고글의 입체 모양. 앞쪽이 -Z (카트 모델과 같음)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { toonMat, lineMat, toonCfg } from './toon.js';
import { Kit, sph, cyl, tube, taper, plate, loft, mir } from './kartmodels.js';
import { partById, gearById } from './shopdata.js';

const PI = Math.PI, INK = '#1b1a2e', W = '#ffffff';
// [모양, 색, 종류(0 무광 · .5 광택 · 1 금속)] 목록 → 메시 하나
export function toonGeo(list) {
  const gs = list.map(([g0, color, kind = 0.5]) => {
    const g = new THREE.BufferGeometry(), n = g0.attributes.position.count, c = new THREE.Color(color), a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute('position', g0.attributes.position); g.setAttribute('normal', g0.attributes.normal);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('kind', new THREE.BufferAttribute(new Float32Array(n).fill(kind), 1));
    g.setIndex(g0.index ? Array.from(g0.index.array) : [...Array(n).keys()]); return g;
  });
  return mergeGeometries(gs, false);
}
const cache = new Map();
export function toon(key, make, line = 0.014) {
  if (!cache.has(key)) { const g = toonGeo(make()); g.userData.cached = true; cache.set(key, g); }
  const g = cache.get(key), m = new THREE.Mesh(g, toonMat()); m.userData.baked = true;
  if (line && !toonCfg.low) { const l = new THREE.Mesh(g, lineMat(line)); l.userData.line = true; m.add(l); }
  return m;
}
const ring = (r, t, seg = 24, arc = PI * 2) => new THREE.TorusGeometry(r, t, 8, seg, arc);
const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const cone = (r, h, n = 12) => new THREE.ConeGeometry(r, h, n);
const at = (g, x, y, z) => g.translate(x, y, z);
const pair = (g, c, k) => [[g, c, k], [mir(g), c, k]];
const starPts = (n, a, b) => [...Array(n * 2)].map((_, i) => { const r = i % 2 ? b : a, q = PI / 2 + i * PI / n; return [Math.cos(q) * r, Math.sin(q) * r]; });
const heartPts = s => [[0, -0.9], [0.55, -0.35], [0.95, 0.2], [0.8, 0.7], [0.38, 0.8], [0, 0.42], [-0.38, 0.8], [-0.8, 0.7], [-0.95, 0.2], [-0.55, -0.35]].map(p => [p[0] * s, p[1] * s]);

// ---------------------------------------------------------------- 타이어: 색을 바꾸고 바깥 무늬와 휠 장식을 붙임
export function dressWheels(kart, id) {
  const p = partById(id); if (!p || p.cat !== 'tire') return; const L = p.look; kart.updateMatrixWorld(true);
  const swap = new Map(), mat = (m, c, glow) => { const k = m.uuid + c; if (!swap.has(k)) { const n = m.clone(); n.color.set(c); if (glow) { n.emissive = new THREE.Color(glow); n.emissiveIntensity = 1.6; } else if (n.emissive) { n.emissive.set(0); } swap.set(k, n); } return swap.get(k); };
  for (const nm of ['Wheel_FL', 'Wheel_FR', 'Wheel_RL', 'Wheel_RR', 'Wheel_F', 'Wheel_R']) {
    const w = kart.getObjectByName(nm); if (!w) continue; const ms = []; w.traverse(o => o.isMesh && ms.push(o));
    const bb = new THREE.Box3().setFromObject(w), c = bb.getCenter(new THREE.Vector3()), r = (bb.max.y - bb.min.y) / 2, hw = (bb.max.x - bb.min.x) / 2, out = nm.length < 8 ? 1 : Math.sign(c.x) || 1;
    for (const o of ms) { const n = o.material.name || ''; if (/Rim|Chrome|White|Secondary/.test(n)) o.material = mat(o.material, L.c1); else if (/Accent|Primary|Glow|Light/.test(n)) o.material = mat(o.material, L.c2, L.glow); else if (/Groove/.test(n) && L.glow) o.material = mat(o.material, L.glow, L.glow); }
    const add = (g, col, glow) => { const m = new THREE.MeshStandardMaterial({ color: col, roughness: 0.25 }); if (glow) { m.emissive.set(glow); m.emissiveIntensity = 1.4; } m.name = 'Part_Tire'; const o = new THREE.Mesh(g.translate(c.x, c.y, c.z), m); kart.add(o); o.updateMatrixWorld(true); w.attach(o); };
    // 노면 무늬 (한 덩어리로)
    const tr = [], n = [0, 14, 12, 0, 12, 10][L.tread], w2 = hw * 0.78;
    for (let i = 0; i < n; i++) {
      const T = g => g.translate(0, r * 0.985, 0).rotateX(i / n * PI * 2);
      if (L.tread === 1) tr.push(T(box(w2 * 0.8, 0.045, r * 0.2, (i % 2 ? 1 : -1) * w2 * 0.45)));
      if (L.tread === 2) for (const s of [-1, 1]) tr.push(T(new THREE.BoxGeometry(w2, 0.045, r * 0.13).rotateY(s * 0.55).translate(s * w2 * 0.46, 0, 0)));
      if (L.tread === 4) for (const s of [-0.62, 0, 0.62]) tr.push(T(cone(r * 0.09, r * 0.2, 6).translate(s * w2 * 1.1, 0.04, s ? 0 : r * 0.14)));
      if (L.tread === 5) tr.push(T(new THREE.CapsuleGeometry(r * 0.055, w2 * 1.3, 3, 6).rotateZ(PI / 2).rotateY(i % 2 ? 0.4 : -0.4)));
    }
    if (tr.length) add(mergeGeometries(tr.map(g => g.index ? g.toNonIndexed() : g)), L.tread === 4 ? L.c1 : L.tread === 5 ? L.c2 : '#454b60', L.tread === 5 ? L.glow : 0);
    // 휠 장식
    const X = out * hw * 1.02, hub = [];
    const face = g => g.rotateY(PI / 2).translate(X, 0, 0);
    if (L.hub === 1) hub.push(face(plate(starPts(6, r * 0.42, r * 0.2), 0.04, false)));
    if (L.hub === 2) hub.push(face(ring(r * 0.3, 0.03)), face(ring(r * 0.46, 0.022)));
    if (L.hub === 3) for (let i = 0; i < 5; i++) hub.push(sph(r * 0.12, 0, r * 0.3, 0, 0.5, 1.5, 1, 10).rotateX(i * PI * 0.4).translate(X, 0, 0));
    if (L.hub === 4) hub.push(face(plate([...Array(6)].map((_, i) => [Math.cos(i * PI / 3) * r * 0.4, Math.sin(i * PI / 3) * r * 0.4]), 0.05, false)));
    if (L.hub === 5) for (let i = 0; i < 4; i++) hub.push(face(ring(r * 0.18, 0.024, 14).translate(r * 0.24, 0, 0).rotateZ(i * PI / 2)));
    if (hub.length) add(mergeGeometries(hub.map(g => g.index ? g.toNonIndexed() : g)), L.c2, L.glow); if (L.hub) add(sph(r * 0.12, X, 0, 0, 0.6, 1, 1, 10), L.c1);
  }
}
// ---------------------------------------------------------------- 엔진 (가운데 아래가 원점)
export function engineList(L) {
  const { kind, n, c1, c2 } = L, o = [], a = (g, c, k) => o.push([g, c, k]);
  if (kind === 0) { a(box(0.2, 0.16, 0.16 + n * 0.1, 0, 0.1, 0), c2); for (let i = 0; i < n; i++) { const z = (i - (n - 1) / 2) * 0.13; a(cyl(0.055, 0.06, 0.14, 0, 0.24, z), c1, 1); a(ring(0.06, 0.012, 14).rotateX(PI / 2).translate(0, 0.22, z), c2); a(ring(0.06, 0.012, 14).rotateX(PI / 2).translate(0, 0.27, z), c2); a(sph(0.05, 0, 0.32, z), '#ff5f7a'); } }
  if (kind === 1) { const m = n / 2; a(box(0.18, 0.14, 0.12 + m * 0.11, 0, 0.09, 0), c2); for (let i = 0; i < m; i++) for (const s of [-1, 1]) { const z = (i - (m - 1) / 2) * 0.115, T = g => g.rotateZ(-s * 0.7).translate(s * 0.05, 0.14, z); a(T(cyl(0.045, 0.05, 0.2, 0, 0.1, 0)), c1, 1); a(T(sph(0.052, 0, 0.21, 0, 1, 0.7, 1)), c2); a(tube([[s * 0.17, 0.27, z], [s * 0.26, 0.24, z], [s * 0.27, 0.12, z + 0.05]], 0.02, 10, 6), '#dfe7ef', 1); } a(box(0.1, 0.07, m * 0.11, 0, 0.26, 0), c1); }
  if (kind === 2) { for (let i = 0; i < n; i++) { const q = i / n * PI * 2 + PI / 2, T = g => g.rotateZ(q - PI / 2).translate(0, 0.2, 0); a(T(cyl(0.05, 0.06, 0.17, 0, 0.13, 0)), c1, 1); for (const y of [0.09, 0.13, 0.17]) a(T(ring(0.066, 0.011, 14).rotateX(PI / 2).translate(0, y, 0)), c2); } a(sph(0.09, 0, 0.2, 0.05), c2); a(cyl(0.02, 0.05, 0.1, 0, 0.2, 0.15, 'z'), '#ffd21f'); }
  if (kind === 3) for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 0.22, r = n > 1 ? 0.1 : 0.15; a(cyl(r, r * 0.75, 0.32, x, r + 0.05, 0, 'z'), c2); a(ring(r, 0.024).translate(x, r + 0.05, 0.16), c1, 1); a(ring(r, 0.02).translate(x, r + 0.05, -0.02), c1, 1); for (let k = 0; k < 7; k++) a(box(0.014, r * 0.8, 0.02, 0, r * 0.45, 0).rotateZ(k * PI * 2 / 7).translate(x, r + 0.05, 0.15), c1, 1); a(sph(r * 0.3, x, r + 0.05, 0.16), '#ffffff'); }
  if (kind === 4) for (let i = 0; i < n; i++) { const q = n === 2 ? (i ? 1 : -1) * 0.15 : 0, x = n === 2 ? q : Math.sin(i * PI * 2 / 3) * 0.15, y = n === 2 ? 0.17 : 0.2 + Math.cos(i * PI * 2 / 3) * 0.1; a(sph(0.115, x, y, 0, 1, 1, 1.25), c2); a(ring(0.12, 0.02).rotateX(0.5 + i).translate(x, y, 0), c1, 1); a(ring(0.12, 0.016).rotateY(1.1 + i).translate(x, y, 0), W); a(sph(0.05, x, y + 0.03, 0.12), c1); }
  if (kind === 5) { a(cyl(0.13, 0.17, 0.09, 0, 0.05, 0, 'y', 6), c2); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 0.11; a(new THREE.OctahedronGeometry(0.075).scale(0.8, i === 1 ? 2.1 : 1.5, 0.8).rotateZ(-x * 2.4).translate(x, i === 1 ? 0.24 : 0.19, 0), c1); } a(ring(0.17, 0.018).rotateX(PI / 2).translate(0, 0.12, 0), W, 1); }
  return o;
}
// 핸들 (가운데가 원점, 얼굴은 +Z)
export function wheelList(L) {
  const { shape, c1, c2 } = L, o = [], a = (g, c, k) => o.push([g, c, k]), T = 0.03;
  if (shape === 0) { a(ring(0.155, T), c1); a(box(0.28, 0.035, 0.025), c2, 1); a(box(0.035, 0.14, 0.025, 0, -0.07, 0), c2, 1); }
  if (shape === 1) { a(ring(0.155, T, 24, PI * 1.3).rotateZ(-PI * 0.15), c1); a(new THREE.CapsuleGeometry(T, 0.24, 4, 8).rotateZ(PI / 2).translate(0, -0.08, 0), c2); a(box(0.27, 0.05, 0.025), c2, 1); }
  if (shape === 2) { for (const s of [-1, 1]) { a(new THREE.CapsuleGeometry(T * 1.1, 0.15, 4, 8).rotateZ(s * 0.18).translate(s * 0.17, 0.01, 0), c1); a(plate([[0, -0.03], [0.1, 0.02], [0.17, 0.1], [0.1, 0.12], [0.02, 0.05]].map(p => [p[0] * s, p[1]]), 0.02), c2); } a(box(0.3, 0.06, 0.035), c2); }
  if (shape === 3) { for (const s of [-1, 1]) { a(cyl(0.022, 0.028, 0.2, s * 0.13, 0.05, 0), c2, 1); a(sph(0.055, s * 0.13, 0.17, 0), c1); } a(box(0.32, 0.05, 0.05, 0, -0.05, 0), c2); a(sph(0.04, 0, -0.03, 0.03), '#ffd21f'); }
  if (shape === 4) { a(new THREE.TorusGeometry(0.16, T, 8, 6), c1); for (let i = 0; i < 6; i++) a(sph(0.036, Math.cos(i * PI / 3) * 0.16, Math.sin(i * PI / 3) * 0.16, 0), c2); a(box(0.27, 0.035, 0.025), c2, 1); a(box(0.035, 0.26, 0.025), c2, 1); }
  if (shape === 5) { for (const p of [0, PI]) a(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([...Array(28)].map((_, i) => { const q = i / 28 * PI * 2, h = q * 6 + p, r = 0.155 + Math.cos(h) * 0.028; return new THREE.Vector3(Math.cos(q) * r, Math.sin(q) * r, Math.sin(h) * 0.028); }), true), 96, 0.017, 6, true), p ? c2 : c1); a(box(0.28, 0.03, 0.02), W, 1); }
  a(sph(0.05, 0, 0, 0.01, 1, 1, 0.6), L.glow || c1); return o;
}
// 엔진 붙이기: 부스터 사이 위쪽. 핸들 바꾸기
export function addEngine(kart, id, pos, lines) { const p = partById(id); if (!p || p.cat !== 'engine') return; const m = toon('E' + id, () => engineList(p.look)); m.position.copy(pos); m.scale.setScalar(1.15); kart.add(m); if (m.children[0]) { const l = m.children[0]; lines.push(l); } }
export function swapWheel(sw, id, pos, lines) {
  const p = partById(id); if (!p || p.cat !== 'wheel' || !sw) return;
  sw.traverse(o => { if (o.isMesh) o.visible = false; }); const m = toon('H' + id, () => wheelList(p.look), 0.01);
  const g = new THREE.Group(); g.position.copy(pos); g.rotation.x = -0.5; m.scale.setScalar(1.12); g.add(m); (sw.parent || sw).add(g); g.updateMatrixWorld(true); sw.attach(g); if (m.children[0]) lines.push(m.children[0]);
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

// 펫과 풍선: root 에 붙이고 매 프레임 흔들림. root 좌표는 +Z 가 앞
export function makePet(id) { const it = gearById(id); if (!it || it.kind !== 'pet') return null; const g = new THREE.Group(), m = toon(id, () => petList(it.look), 0.013); m.rotation.y = PI; m.scale.setScalar(0.92); g.add(m); g.userData.body = m; return g; }
export function makeBalloon(id) { const it = gearById(id); if (!it || it.kind !== 'bal') return null; const g = new THREE.Group(), m = toon(id, () => balloonList(it.look), 0.013); m.rotation.y = PI; m.scale.setScalar(0.82); g.add(m); g.userData.body = m; return g; }
const stringMat = new THREE.MeshBasicMaterial({ color: '#f4f6ff' }); stringMat.name = 'string'; stringMat.userData.cached = true;
export function attachGear(root, gear) {
  const pet = makePet(gear && gear.pet), bal = makeBalloon(gear && gear.bal); if (!pet && !bal) return null;
  let str = null; const A = new THREE.Vector3(-0.42, 0.95, -1.0), B = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3();
  if (pet) { root.add(pet); pet.position.set(1.62, 1.35, -0.1); }
  if (bal) { root.add(bal); str = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 5).translate(0, 0.5, 0), stringMat); root.add(str); }
  let t = Math.random() * 9, lag = 0, sw = 0, hop = 0; const ph = Math.random() * 6;
  return { pet, bal, cheer() { hop = 0.7; }, update(dt, s) {
    t += dt; lag += (Math.min(1, (s.speed || 0) / 45) - lag) * Math.min(1, dt * 3); sw += ((s.steer || 0) - sw) * Math.min(1, dt * 4); if (hop > 0) hop -= dt;
    if (pet) { const h = hop > 0 ? Math.abs(Math.sin(hop * 13)) * 0.45 : 0; pet.position.set(1.62 - sw * 0.22, 1.32 + Math.sin(t * 3.1 + ph) * 0.09 + h, -0.05 - lag * 0.4 + Math.sin(t * 1.7) * 0.05); pet.rotation.set(0.12 * lag, hop > 0 ? hop * 9 : -sw * 0.35, -sw * 0.25 + Math.sin(t * 2.3) * 0.05); const q = 1 + Math.sin(t * 6.2 + ph) * 0.03; pet.scale.set(1 / Math.sqrt(q), q, 1 / Math.sqrt(q)); }
    if (bal) { B.set(-0.85 + sw * 0.4 + Math.sin(t * 1.3 + ph) * 0.07, 2.0 - lag * 0.32 + Math.sin(t * 2) * 0.05, -1.25 - lag * 0.75); bal.position.copy(B); bal.rotation.set(-lag * 0.55, Math.sin(t * 0.9) * 0.25, -sw * 0.3 + Math.sin(t * 1.6) * 0.06); str.position.copy(A); d.copy(B).sub(A); str.scale.set(1, d.length(), 1); str.quaternion.setFromUnitVectors(Y, d.normalize()); }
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
    if (p.cat === 'tire') { const k = new Kit(); k.wheel('Wheel_F', 0.001, 0, 0.42, 0.34, '#dfe7ef', '#7d8aa8', [0, 2, 1, 0, 2, 1][L.hub]); dressWheels(k.root, id); g.add(k.root); g.userData = { raw: k.root, r: 0.5, y: 0.42, yaw: 0.85 }; }
    else if (p.cat === 'engine') { g.add(toon('E' + id, () => engineList(L))); g.userData = { r: L.n > 2 && L.kind !== 4 && L.kind !== 5 ? 0.38 : 0.31, y: 0.18, yaw: 0.6, pitch: 0.4 }; }
    else if (p.cat === 'wheel') { g.add(toon('H' + id, () => wheelList(L), 0.01)); g.userData = { r: 0.24, y: 0.03, yaw: 0.35 }; }
    else { g.add(toon('B' + id, () => bottleList(L))); g.userData = { r: 0.5, y: 0.02, yaw: PI + 0.4 }; }
  } else if (it.kind === 'pet') { g.add(toon(id, () => petList(it.look), 0.013)); g.userData = { r: 0.62, y: 0.04, yaw: PI + 0.4 }; }
  else if (it.kind === 'bal') { g.add(toon(id, () => balloonList(it.look), 0.013)); g.userData = { r: 0.54, y: 0.46, yaw: PI + 0.3 }; }
  else { g.add(makeGoggles(id, [])); g.userData = { r: 0.5, y: id === 'g12' ? 1.1 : id === 'g03' ? 1.1 : 0.99, yaw: PI + 0.45 }; }
  return g;
}
