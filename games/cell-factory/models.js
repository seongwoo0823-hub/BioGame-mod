// 셀 팩토리 모델: 코드로 조립하는 로우폴리 카툰 모양 (3단 명암 + 검은 외곽선)
import * as THREE from 'three';

// ---------- 재료(머티리얼)
const grad = (() => { const d = new Uint8Array([95, 95, 95, 255, 175, 175, 175, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 3, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const mats = new Map();
export function toon(color, o = {}) {
  const k = color + JSON.stringify(o);
  if (!mats.has(k)) mats.set(k, new THREE.MeshToonMaterial({ color, gradientMap: grad, ...o }));
  return mats.get(k);
}
export const LINE = new THREE.MeshBasicMaterial({ color: 0x1b1530, side: THREE.BackSide });
const geoCache = new Map();
const G = (k, f) => { if (!geoCache.has(k)) geoCache.set(k, f()); return geoCache.get(k); };

// 외곽선: 같은 모양을 조금 키워 뒤쪽 면만 검게 그림
export function outline(mesh, th = 0.025) {
  const g = mesh.geometry; g.computeBoundingBox(); const s = new THREE.Vector3(); g.boundingBox.getSize(s);
  const o = new THREE.Mesh(g, LINE);
  o.scale.set(1 + 2 * th / Math.max(s.x, 0.01), 1 + 2 * th / Math.max(s.y, 0.01), 1 + 2 * th / Math.max(s.z, 0.01));
  o.raycast = () => {}; mesh.add(o); return mesh;
}
function part(geo, color, pos = [0, 0, 0], o = {}) {
  const m = new THREE.Mesh(geo, o.mat || toon(color, o.m || {}));
  m.position.set(...pos); if (o.rot) m.rotation.set(...o.rot); if (o.scale) m.scale.set(...o.scale);
  if (o.line !== false) outline(m, o.th || 0.022);
  return m;
}
const box = (w, h, d) => G(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d));
const sph = (r, ws = 16, hs = 12) => G(`s${r},${ws}`, () => new THREE.SphereGeometry(r, ws, hs));
const cyl = (rt, rb, h, seg = 16) => G(`c${rt},${rb},${h},${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg));
const cap = (r, l) => G(`p${r},${l}`, () => new THREE.CapsuleGeometry(r, l, 4, 10));

export const COL = {
  floorA: '#bdeee0', floorB: '#a9e4d4', counter: '#e8eef8', counterTop: '#ffffff', counterSide: '#c6d2e6',
  glucose: '#ffd23f', pyruvate: '#ff8c42', oxygen: '#5ab0ff', spoiled: '#6b6a3a', atp: '#ff6fa8', phos: '#ffe066',
  mito: '#ff9a4d', mitoDark: '#c8561c', enzyme: '#9b6bff', lyso: '#a46be0', membrane: '#ff9ec4',
};

// ---------- 재료 · 완성품
export function itemMesh(kind) {
  const g = new THREE.Group();
  if (EXTRA[kind]) { EXTRA[kind](g); return g; }
  if (kind === 'glucose') { g.add(part(cyl(0.2, 0.2, 0.11, 6), COL.glucose, [0, 0.06, 0])); g.add(part(sph(0.045, 8, 6), '#ff6b6b', [0.2, 0.12, 0], { th: 0.012 })); g.add(part(box(0.1, 0.012, 0.035), '#fff6c8', [-0.05, 0.118, -0.08], { line: false, rot: [0, 0.5, 0] })); }
  else if (kind === 'pyruvate') { g.add(part(cyl(0.13, 0.13, 0.1, 3), COL.pyruvate, [-0.09, 0.05, 0], { rot: [0, 0.3, 0] })); g.add(part(cyl(0.13, 0.13, 0.1, 3), COL.pyruvate, [0.1, 0.05, 0.02], { rot: [0, 1.2, 0] })); }
  else if (kind === 'oxygen') { for (const s of [-1, 1]) { g.add(part(sph(0.11), COL.oxygen, [s * 0.08, 0.12, 0])); g.add(part(sph(0.03, 6, 4), '#ffffff', [s * 0.08 - 0.03, 0.19, 0.06], { line: false })); } }
  else if (kind === 'spoiled') { g.add(part(G('ico', () => new THREE.IcosahedronGeometry(0.17, 1)), COL.spoiled, [0, 0.12, 0], { scale: [1.2, 0.75, 1] })); g.add(part(sph(0.05, 8, 6), '#9a8f3c', [0.08, 0.21, 0.05], { line: false })); }
  else if (kind === 'atp') {
    g.add(part(cyl(0.12, 0.12, 0.09, 5), COL.atp, [-0.13, 0.06, 0]));
    for (let i = 0; i < 3; i++) g.add(part(sph(0.065, 10, 8), COL.phos, [0.0 + i * 0.11, 0.07, 0]));
  } else if (kind === 'spray') {
    g.add(part(cyl(0.09, 0.1, 0.32, 12), '#f4f7ff', [0, 0.16, 0]));
    g.add(part(box(0.12, 0.08, 0.16), '#3fd08a', [0, 0.36, 0.02]));
    g.add(part(cyl(0.025, 0.025, 0.1, 6), '#3fd08a', [0, 0.36, 0.13], { rot: [Math.PI / 2, 0, 0] }));
    g.add(part(box(0.19, 0.08, 0.02), '#3fd08a', [0, 0.18, 0.1], { line: false }));
  } else if (kind === 'plate') return plateMesh();
  return g;
}
// 새 재료 · 중간물 · 완성품
const hexG = () => cyl(0.13, 0.13, 0.08, 6);
const bag = (g, col, label) => {
  g.add(part(G('bagG', () => new THREE.CapsuleGeometry(0.13, 0.14, 4, 10)), col, [0, 0.16, 0], { scale: [1.1, 1, 0.55] }));
  g.add(part(cyl(0.03, 0.03, 0.08, 8), '#e6f8ff', [0, 0.36, 0], { th: 0.01 }));
  const lb = new THREE.Mesh(G('bagL', () => new THREE.PlaneGeometry(0.2, 0.14)), new THREE.MeshBasicMaterial({ map: textTex(label, '#ffffff', 36) })); lb.position.set(0, 0.18, 0.085); g.add(lb);
};
const tubeT = (g, col, top) => {
  g.add(part(cap(0.06, 0.2), '#e6f8ff', [0, 0.17, 0], { m: { transparent: true, opacity: 0.85 }, th: 0.012 }));
  g.add(part(cap(0.05, 0.08), col, [0, 0.11, 0], { line: false }));
  g.add(part(cyl(0.075, 0.075, 0.04, 12), '#3a3355', [0, 0.32, 0], { th: 0.01 }));
  if (top) g.add(top);
};
const spiky = (r, col) => { const g = new THREE.Group(); g.add(part(G('ico' + r, () => new THREE.IcosahedronGeometry(r, 0)), col, [0, 0, 0], { th: 0.012 })); for (let i = 0; i < 8; i++) { const a = i * 2.4, b = Math.acos(1 - 2 * (i + 0.5) / 8), d = new THREE.Vector3(Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)); const c = part(G('spk2', () => new THREE.ConeGeometry(r * 0.35, r * 0.8, 5)), col, d.clone().multiplyScalar(r * 1.05).toArray(), { th: 0.01 }); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); g.add(c); } return g; };
const BEADS = ['#6fd36a', '#ffb84d', '#5ab0ff', '#ff6fa8', '#b48cff', '#ffd23f'];
const EXTRA = {
  water: g => { g.add(part(sph(0.12, 14, 10), '#7fd3ff', [0, 0.13, 0])); g.add(part(G('drop', () => new THREE.ConeGeometry(0.085, 0.14, 12)), '#7fd3ff', [0, 0.27, 0], { th: 0.014 })); g.add(part(sph(0.03, 6, 4), '#ffffff', [-0.04, 0.18, 0.08], { line: false })); },
  co2: g => { g.add(part(sph(0.1, 12, 8), '#4a4a5a', [0, 0.12, 0])); for (const s of [-1, 1]) g.add(part(sph(0.075, 10, 8), '#ff6b6b', [s * 0.15, 0.12, 0])); },
  dna: g => { for (let i = 0; i < 6; i++) { const a = i * 0.75, x = -0.2 + i * 0.08, y1 = Math.cos(a) * 0.09, z1 = Math.sin(a) * 0.09; g.add(part(sph(0.032, 8, 6), '#5ab0ff', [x, 0.14 + y1, z1], { th: 0.01 })); g.add(part(sph(0.032, 8, 6), '#ff6fa8', [x, 0.14 - y1, -z1], { th: 0.01 })); const r = part(box(0.018, 0.16, 0.018), BEADS[i % 4], [x, 0.14, 0], { line: false }); r.rotation.x = -a; g.add(r); } },
  mrna: g => { for (let i = 0; i < 6; i++) { const x = -0.2 + i * 0.08, y = 0.1 + Math.sin(i * 1.2) * 0.04; g.add(part(sph(0.04, 8, 6), '#ff9a4d', [x, y, 0], { th: 0.01 })); g.add(part(box(0.02, 0.07, 0.02), BEADS[i % 4], [x, y + 0.06, 0], { line: false })); } },
  amino: g => { g.add(part(sph(0.1, 12, 8), '#6fd36a', [0, 0.11, 0])); g.add(part(sph(0.045, 8, 6), '#ffd23f', [0.08, 0.2, 0], { th: 0.01 })); },
  poly: g => { for (let i = 0; i < 4; i++) g.add(part(sph(0.075, 10, 8), BEADS[i], [-0.16 + i * 0.105, 0.1 + (i % 2) * 0.05, 0])); },
  folded: g => { for (let i = 0; i < 7; i++) { const a = i * 2.4, b = Math.acos(1 - 2 * (i + 0.5) / 7); g.add(part(sph(0.07, 10, 8), BEADS[i % 6], [Math.sin(b) * Math.cos(a) * 0.09, 0.15 + Math.cos(b) * 0.09, Math.sin(b) * Math.sin(a) * 0.09], { th: 0.01 })); } },
  protein: g => { EXTRA.folded(g); g.children.forEach(c => c.scale.setScalar(0.8)); g.add(part(sph(0.19, 16, 12), '#ffb0d0', [0, 0.15, 0], { m: { transparent: true, opacity: 0.45 }, th: 0.014 })); },
  starch: g => { for (let i = 0; i < 3; i++) g.add(part(hexG(), '#f4f0e0', [-0.15 + i * 0.15, 0.05, (i % 2) * 0.05])); },
  amylase: g => { g.add(part(G('enz2', () => new THREE.SphereGeometry(0.13, 16, 12, 0.5, Math.PI * 2 - 1)), '#3fd0b0', [0, 0.13, 0], { rot: [0, Math.PI / 2, 0] })); g.add(part(sph(0.025, 6, 4), INK, [0.06, 0.22, 0.06], { line: false })); },
  maltose: g => { g.add(part(hexG(), '#ffb84d', [-0.08, 0.05, 0])); g.add(part(hexG(), '#ffb84d', [0.1, 0.05, 0.02])); g.add(part(sph(0.035, 6, 4), '#ff6b6b', [0.01, 0.07, 0.01], { th: 0.01 })); },
  sample: g => tubeT(g, '#9aa0b0'),
  antigen: g => { const sp = spiky(0.06, '#ff5a5f'); sp.position.set(0, 0.42, 0); tubeT(g, '#ff8a8a', sp); },
  antibody: g => { g.add(part(cap(0.035, 0.16), '#5b8cff', [0, 0.12, 0])); for (const s of [-1, 1]) { g.add(part(cap(0.035, 0.14), '#5b8cff', [s * 0.07, 0.3, 0], { rot: [0, 0, -s * 0.6] })); g.add(part(sph(0.035, 8, 6), '#ffd23f', [s * 0.13, 0.38, 0], { th: 0.01 })); } },
  blood: g => bag(g, '#d8323c', '?'),
  bloodA: g => bag(g, '#d8323c', 'A'), bloodB: g => bag(g, '#d8323c', 'B'), bloodO: g => bag(g, '#d8323c', 'O'), bloodAB: g => bag(g, '#d8323c', 'AB'),
  vaccine: g => { g.add(part(cyl(0.05, 0.05, 0.26, 12), '#e6f8ff', [0, 0.06, 0], { rot: [0, 0, Math.PI / 2], m: { transparent: true, opacity: 0.9 } })); g.add(part(cyl(0.04, 0.04, 0.18, 10), '#7be3ff', [0.02, 0.06, 0], { rot: [0, 0, Math.PI / 2], line: false })); g.add(part(cyl(0.01, 0.01, 0.12, 6), '#9aa9c4', [0.19, 0.06, 0], { rot: [0, 0, Math.PI / 2], th: 0.006 })); g.add(part(box(0.03, 0.12, 0.12), '#3fd08a', [-0.14, 0.06, 0])); },
};
function textTex(t, bg, size = 30, fg = INK) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d');
  x.fillStyle = bg; x.beginPath(); x.roundRect(4, 4, 120, 56, 12); x.fill(); x.lineWidth = 5; x.strokeStyle = INK; x.stroke();
  x.fillStyle = fg; x.font = `bold ${size}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 64, 35);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx;
}

// 페트리 접시: 투명한 접시 + (담긴 것) + 더러우면 얼룩
const glass = new THREE.MeshToonMaterial({ color: '#d6f6ff', gradientMap: grad, transparent: true, opacity: 0.72 });
export function plateMesh() {
  const g = new THREE.Group();
  g.add(part(cyl(0.3, 0.28, 0.05, 20), null, [0, 0.025, 0], { mat: glass, th: 0.018 }));
  const rim = new THREE.Mesh(G('rim', () => new THREE.TorusGeometry(0.29, 0.018, 6, 24)), toon('#ffffff')); rim.rotation.x = Math.PI / 2; rim.position.y = 0.05; g.add(rim);
  const dirt = new THREE.Mesh(G('dirt', () => new THREE.CircleGeometry(0.2, 9)), toon('#8f7d4a')); dirt.rotation.x = -Math.PI / 2; dirt.position.y = 0.056; dirt.scale.set(1, 0.7, 1); g.add(dirt);
  g.userData.dirt = dirt; g.userData.food = null; g.userData.foodKind = null;
  return g;
}
export function setPlate(m, item) {
  m.userData.dirt.visible = !!item.dirty;
  const want = item.dirty ? null : item.food;
  if (m.userData.foodKind !== want) {
    if (m.userData.food) m.remove(m.userData.food);
    m.userData.food = want ? itemMesh(want) : null; m.userData.foodKind = want;
    if (m.userData.food) { m.userData.food.position.y = 0.04; m.userData.food.scale.setScalar(0.9); m.add(m.userData.food); }
  }
}

// ---------- 요원 6명 (몸은 둥근 세포 + 실험 가운, 머리 위 특징으로 구별). 앞쪽 = +z
export const CHARS = [
  { id: 'mako',  name: '마코',  cell: '대식세포', body: '#ffd36b', dark: '#e0a93c', coat: '#ffffff', trim: '#4fc3ff', desc: '크고 동글동글, 무엇이든 꿀꺽' },
  { id: 'redi',  name: '레디',  cell: '적혈구',   body: '#ff5a5f', dark: '#c8323c', coat: '#ffffff', trim: '#ff7ab0', desc: '납작한 원반 몸, 산소 배달 담당' },
  { id: 'pleti', name: '플레티', cell: '혈소판',   body: '#8fd8ff', dark: '#4fa8d8', coat: '#ffffff', trim: '#ffd23f', desc: '작은 조각, 상처를 막는 수리공' },
  { id: 'tino',  name: '티노',  cell: 'T세포',    body: '#a77bff', dark: '#7a4fd8', coat: '#ffffff', trim: '#3fd08a', desc: '수용체 안테나로 적을 알아봐요' },
  { id: 'nuni',  name: '뉴니',  cell: '신경세포', body: '#5b8cff', dark: '#3a5fd0', coat: '#ffffff', trim: '#ffb84d', desc: '돌기 머리카락으로 신호를 전해요' },
  { id: 'clo',   name: '클로',  cell: '엽록체',   body: '#6fd36a', dark: '#3f9d48', coat: '#ffffff', trim: '#ff9ec4', desc: '잎 모자로 햇빛을 모아요' },
];
export const RINGS = ['#4fc3ff', '#ff7ab0', '#ffd23f', '#3fd08a'];   // 1P~4P 발밑 고리
const INK = '#1b1530';
function tube(pts, r, col, o = {}) {   // 휘어진 관 (돌기 · 축삭) — 외곽선은 굵은 관을 뒤쪽 면만 그림
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)));
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, r, 7, false), o.mat || toon(col));
  if (o.line !== false) { const l = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, r + (o.th || 0.014), 7, false), LINE); l.raycast = () => {}; m.add(l); }
  return m;
}
export function charMesh(ci, pi = ci) {
  const C = CHARS[ci % CHARS.length], root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const k = C.id, S = { mako: 1.06, redi: 1, pleti: 0.86, tino: 1, nuni: 1, clo: 1 }[k];
  body.scale.setScalar(S);
  const head = new THREE.Group(); body.add(head);   // 몸통 위쪽(머리 장식 · 얼굴) — 흔들기용
  // 몸통
  let torso;
  if (k === 'redi') torso = part(sph(0.33, 22, 16), C.body, [0, 0.52, 0], { scale: [1.14, 0.84, 1.1] });
  else if (k === 'pleti') torso = part(G('pleti', () => new THREE.DodecahedronGeometry(0.33, 1)), C.body, [0, 0.52, 0], { m: { flatShading: true }, scale: [1.05, 0.95, 1] });
  else if (k === 'clo') torso = part(sph(0.32, 20, 16), C.body, [0, 0.54, 0], { scale: [0.94, 1.12, 0.94] });
  else torso = part(sph(0.32, 20, 16), C.body, [0, 0.52, 0], { scale: k === 'mako' ? [1.04, 1.04, 1.04] : [1, 1.02, 1] });
  body.add(torso);
  // 머리 위 특징
  if (k === 'mako') {   // 위족(가짜 발) 혹 3개
    head.add(part(sph(0.11, 10, 8), C.body, [0.13, 0.84, -0.05]), part(sph(0.08, 10, 8), C.body, [-0.09, 0.87, 0.02]), part(sph(0.06, 8, 6), C.body, [0.02, 0.89, -0.14]));
    // 이마 고글
    head.add(part(box(0.44, 0.06, 0.06), '#3a3355', [0, 0.76, 0.24], { line: false, rot: [-0.5, 0, 0] }));
    for (const s of [-1, 1]) head.add(part(cyl(0.07, 0.07, 0.05, 14), '#9fe8ff', [s * 0.1, 0.78, 0.26], { rot: [Math.PI / 2 - 0.5, 0, 0] }));
  } else if (k === 'redi') {   // 가운데 오목한 곳
    const dim = new THREE.Mesh(G('dim', () => new THREE.CircleGeometry(0.17, 18)), toon(C.dark)); dim.rotation.x = -Math.PI / 2; dim.position.set(0, 0.795, 0); head.add(dim);
    const tor = part(G('rtor', () => new THREE.TorusGeometry(0.2, 0.035, 8, 22)), C.body, [0, 0.79, 0], { rot: [Math.PI / 2, 0, 0], line: false }); head.add(tor);
    // 산소 배지
    head.add(part(sph(0.05, 8, 6), COL.oxygen, [0.26, 0.42, 0.25], { th: 0.012 }), part(sph(0.05, 8, 6), COL.oxygen, [0.31, 0.45, 0.2], { th: 0.012 }));
  } else if (k === 'pleti') {   // 작은 가시 돌기
    for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283, r = 0.24; head.add(part(G('spk', () => new THREE.ConeGeometry(0.045, 0.14, 5)), C.dark, [Math.cos(a) * r, 0.74 + (i % 2) * 0.03, Math.sin(a) * r * 0.9 - 0.02], { rot: [Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7], th: 0.012 })); }
    head.add(part(box(0.2, 0.08, 0.04), '#ffe2c4', [0.0, 0.83, 0.12], { rot: [0, 0, 0.6] }), part(box(0.2, 0.08, 0.04), '#ffe2c4', [0.0, 0.83, 0.12], { rot: [0, 0, -0.6] }));   // 반창고
  } else if (k === 'tino') {   // Y자 수용체 안테나 2개
    for (const s of [-1, 1]) {
      const a = new THREE.Group(); a.position.set(s * 0.12, 0.8, -0.02); a.rotation.z = -s * 0.35;
      a.add(part(cyl(0.022, 0.022, 0.2, 6), C.dark, [0, 0.1, 0], { th: 0.012 }));
      for (const t of [-1, 1]) { a.add(part(cyl(0.02, 0.02, 0.12, 6), C.dark, [t * 0.04, 0.24, 0], { rot: [0, 0, -t * 0.6], th: 0.012 })); a.add(part(sph(0.035, 8, 6), '#3fd08a', [t * 0.08, 0.3, 0], { th: 0.012 })); }
      head.add(a); head.userData['ant' + s] = a;
    }
  } else if (k === 'nuni') {   // 갈라진 돌기 머리카락 + 뒤로 뻗은 축삭
    const den = [[0, 1, 0.2], [0.6, 0.9, -0.1], [-0.6, 0.9, -0.1], [0.3, 0.8, -0.6], [-0.3, 0.8, -0.6]];
    for (const [dx, dy, dz] of den) {
      const b0 = [dx * 0.12, 0.78, dz * 0.12], b1 = [dx * 0.24, 0.95 + dy * 0.04, dz * 0.22], b2 = [dx * 0.34, 1.02, dz * 0.3];
      head.add(tube([b0, b1, b2], 0.022, C.body));
      head.add(tube([b1, [b1[0] + dx * 0.05 + 0.06, b1[1] + 0.1, b1[2] + 0.04]], 0.016, C.body));
      head.add(part(sph(0.03, 8, 6), C.trim, b2, { th: 0.01 }));
    }
    root.userData.axon = tube([[0, 0.38, -0.28], [0, 0.3, -0.5], [0.08, 0.18, -0.62], [0.02, 0.12, -0.74]], 0.035, C.body);
    body.add(root.userData.axon);
    for (let i = 0; i < 2; i++) body.add(part(cyl(0.05, 0.05, 0.07, 10), '#ffffff', [0.03 * i, 0.27 - i * 0.1, -0.52 - i * 0.1], { rot: [Math.PI / 2 - 0.5, 0, 0], th: 0.01 }));   // 말이집
  } else if (k === 'clo') {   // 잎 모자 + 그라나(동전 더미) 무늬
    const leaf = new THREE.Group(); leaf.position.set(0, 0.88, 0); head.add(leaf); head.userData.leaf = leaf;
    const lg = G('leaf', () => { const sh = new THREE.Shape(); sh.moveTo(0, -0.02); sh.quadraticCurveTo(0.2, 0.08, 0, 0.36); sh.quadraticCurveTo(-0.2, 0.08, 0, -0.02); const g = new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: false }); g.translate(0, 0, -0.015); return g; });
    leaf.add(part(lg, '#3fbf5a', [0, 0, 0], { rot: [-1.1, 0, 0.3], th: 0.012 }));
    leaf.add(part(lg, '#56d46b', [0, 0, 0], { rot: [-1.0, 2.6, -0.3], th: 0.012, scale: [0.8, 0.8, 1] }));
    leaf.add(part(cyl(0.02, 0.025, 0.1, 6), '#2f8a3f', [0, 0.02, 0], { th: 0.01 }));
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) body.add(part(cyl(0.05, 0.05, 0.02, 10), C.dark, [s * 0.27, 0.6 + i * 0.03, 0.08], { rot: [0, 0, s * 1.2], line: false }));
  }
  // 실험 가운 (아래쪽) + 가운 띠 색
  const coatR = k === 'redi' ? 0.36 : 0.3;
  body.add(part(cyl(coatR, coatR + 0.07, 0.3, 18), C.coat, [0, 0.32, 0]));
  body.add(part(cyl(coatR + 0.072, coatR + 0.075, 0.04, 18), C.trim, [0, 0.19, 0], { line: false }));
  body.add(part(box(0.05, 0.22, 0.02), '#c8d4ea', [0, 0.33, coatR + 0.05], { line: false }));
  body.add(part(box(0.08, 0.06, 0.02), C.trim, [0.15, 0.38, coatR + 0.035], { line: false, rot: [0, 0.4, 0] }));   // 이름표
  // 얼굴: 눈(깜박 · 웃음 · 슬픔) + 볼 + 입
  const face = new THREE.Group(); face.position.set(0, k === 'redi' ? 0.58 : 0.6, k === 'redi' ? 0.31 : 0.29); body.add(face);
  const eyes = [-1, 1].map(s => { const e = part(cap(0.036, 0.06), INK, [s * 0.11, 0, 0], { line: false }); face.add(e); e.add(part(sph(0.014, 6, 4), '#ffffff', [0.01, 0.03, 0.025], { line: false })); return e; });
  const happy = [-1, 1].map(s => { const e = new THREE.Mesh(G('hap', () => new THREE.TorusGeometry(0.04, 0.014, 5, 10, Math.PI)), toon(INK)); e.position.set(s * 0.11, -0.01, 0.01); e.visible = false; face.add(e); return e; });
  for (const s of [-1, 1]) face.add(part(sph(0.045, 8, 6), '#ff9fb4', [s * 0.19, -0.1, -0.04], { line: false, scale: [1, 0.6, 0.5] }));
  const mouth = new THREE.Mesh(G('mth', () => new THREE.TorusGeometry(0.035, 0.012, 5, 10, Math.PI)), toon(INK)); mouth.rotation.z = Math.PI; mouth.position.set(0, -0.09, 0.0); face.add(mouth);
  const mouthO = new THREE.Mesh(G('mtho', () => new THREE.CircleGeometry(0.04, 12)), toon('#7a2240')); mouthO.position.set(0, -0.1, 0.012); mouthO.scale.set(1, 0.8, 1); mouthO.visible = false; face.add(mouthO);
  // 손 · 발
  const hands = [-1, 1].map(s => { const h = part(sph(0.075, 10, 8), C.body, [s * 0.36, 0.42, 0.08]); body.add(h); return h; });
  const feet = [-1, 1].map(s => { const f = part(cap(0.06, 0.06), '#3a3355', [s * 0.13, 0.07, 0.03], { rot: [Math.PI / 2, 0, 0] }); root.add(f); return f; });
  // 발밑 고리 (몇 P인지)
  const rc = RINGS[pi % RINGS.length];
  const ring = new THREE.Mesh(G('ring', () => new THREE.RingGeometry(0.36, 0.44, 28)), new THREE.MeshBasicMaterial({ color: rc, transparent: true, opacity: 0.85 }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.012; root.add(ring);
  const shadow = new THREE.Mesh(G('shd', () => new THREE.CircleGeometry(0.34, 20)), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.008; root.add(shadow);
  const arrow = new THREE.Mesh(G('arw', () => new THREE.ConeGeometry(0.1, 0.18, 4)), new THREE.MeshBasicMaterial({ color: rc }));
  arrow.rotation.x = Math.PI; arrow.position.y = 1.2; root.add(arrow);
  root.userData = { ...root.userData, body, head, face, eyes, happy, mouth, mouthO, hands, feet, ring, arrow, shadow, torso, S, kind: k };
  return root;
}
// 얼굴 표정: 'n' 보통, 'b' 깜박, 'h' 기쁨, 's' 슬픔, 'o' 놀람
export function setFace(u, f) {
  if (u.faceNow === f) return; u.faceNow = f;
  u.eyes.forEach(e => { e.visible = f !== 'h'; e.scale.set(1, f === 'b' ? 0.12 : f === 's' ? 0.7 : f === 'o' ? 1.25 : 1, 1); e.rotation.z = 0; });
  if (f === 's') { u.eyes[0].rotation.z = -0.5; u.eyes[1].rotation.z = 0.5; }
  u.happy.forEach(e => { e.visible = f === 'h'; });
  u.mouth.visible = f !== 'o' && f !== 'h'; u.mouth.rotation.z = f === 's' ? 0 : Math.PI; u.mouth.position.y = f === 's' ? -0.12 : -0.09;
  u.mouthO.visible = f === 'o' || f === 'h'; u.mouthO.scale.set(1, f === 'h' ? 0.7 : 1, 1);
}

// ---------- 작업대 · 장치
//  모든 막힌 칸은 기본 작업대 몸통(인스턴스로 한 번에 그림) 위에 장치를 얹음
export function counterInstances(tiles) {
  const list = tiles.filter(t => t.solid && t.ch !== 'T' && t.ch !== 'D');
  const grp = new THREE.Group(), n = list.length, M = new THREE.Matrix4(), q = new THREE.Quaternion();
  const mk = (geo, mat, y, sc) => {
    const im = new THREE.InstancedMesh(geo, mat, n);
    list.forEach((t, i) => { M.compose(new THREE.Vector3(t.x, y, t.z), q, new THREE.Vector3(...sc)); im.setMatrixAt(i, M); });
    grp.add(im); return im;
  };
  const body = box(0.98, 0.82, 0.98), top = box(1.0, 0.1, 1.0);
  mk(body, LINE, 0.41, [1.035, 1.02, 1.035]);
  mk(body, toon(COL.counterSide), 0.41, [1, 1, 1]);
  mk(top, LINE, 0.87, [1.03, 1.3, 1.03]);
  mk(top, toon(COL.counterTop), 0.87, [1, 1, 1]);
  // 앞면 띠 (민트)
  mk(box(0.99, 0.06, 0.99), toon('#7fd8c4'), 0.7, [1, 1, 1]);
  return grp;
}
const TOP = 0.92;   // 작업대 윗면 높이
// 익히는 장치 공통: 빛 · 상태 등 · 넣은 재료 아이콘
function cookParts(g, t, shell, glowCol) {
  const glow = new THREE.Mesh(sph(0.36, 16, 10), new THREE.MeshBasicMaterial({ color: glowCol, transparent: true, opacity: 0, depthWrite: false }));
  glow.position.y = TOP + 0.3; glow.scale.set(1.5, 1, 1.3); g.add(glow);
  const bulb = new THREE.Mesh(sph(0.07, 12, 8), new THREE.MeshBasicMaterial({ color: '#c6d2e6' })); bulb.position.set(0.38, TOP + 0.62, 0.22); outline(bulb, 0.015); g.add(bulb);
  g.add(part(cyl(0.035, 0.035, 0.3, 8), '#9aa9c4', [0.38, TOP + 0.42, 0.22], { th: 0.012 }));
  const C = COOK_NEED[t.ch] || {}, slots = {}, kinds = Object.entries(C); let n = 0; kinds.forEach(([, c]) => { n += c; });
  let i = 0;
  for (const [k, c] of kinds) { slots[k] = []; for (let j = 0; j < c; j++) { const m = itemMesh(k); m.scale.setScalar(0.75); m.position.set((i - (n - 1) / 2) * 0.24, TOP + 0.72, 0.18); m.visible = false; g.add(m); slots[k].push(m); i++; } }
  Object.assign(g.userData, { glow, bulb, shell, mat: shell && shell.material, base: shell && shell.material.color.getStyle(), slots });
}
const COOK_NEED = { F: { water: 1, co2: 1 }, A: { starch: 1, amylase: 1 }, Y: { antigen: 1 }, Z: { dna: 1 }, M: { mrna: 1, amino: 3 } };
export function stationMesh(t) {
  const g = new THREE.Group(); g.position.set(t.x, 0, t.z); g.userData = {};
  const crate = (col, icon) => {
    g.add(part(box(0.84, 0.3, 0.84), col, [0, TOP + 0.15, 0]));
    for (const s of [-1, 1]) g.add(part(box(0.86, 0.05, 0.05), '#ffffff', [0, TOP + 0.1, s * 0.42], { line: false }));
    const front = new THREE.Mesh(G('cfront', () => new THREE.PlaneGeometry(0.4, 0.2)), new THREE.MeshBasicMaterial({ map: labelTex(icon) }));
    front.position.set(0, TOP + 0.17, 0.425); g.add(front);
    const lid = new THREE.Group(); lid.position.set(0, TOP + 0.3, -0.42); g.add(lid);   // 뒤쪽 경첩
    lid.add(part(box(0.88, 0.06, 0.88), '#ffffff', [0, 0.03, 0.42]));
    const ic = itemMesh(icon); ic.position.set(0, 0.06, 0.42); ic.scale.setScalar(1.25); lid.add(ic);
    g.userData.lid = lid; g.userData.crate = true;
  };
  switch (t.ch) {
    case 'G': crate('#ffe9a3', 'glucose'); break;
    case 'O': crate('#cfe6ff', 'oxygen'); break;
    case 'W': crate('#c8ecff', 'water'); break;
    case 'Q': crate('#dcdce6', 'co2'); break;
    case 'N': crate('#e4d8ff', 'dna'); break;
    case 'U': crate('#d8f5cf', 'amino'); break;
    case 'H': crate('#f6f0dc', 'starch'); break;
    case 'E': crate('#c8f3ea', 'amylase'); break;
    case 'V': crate('#e6e8f0', 'sample'); break;
    case 'L': crate('#ffd0d4', 'blood'); break;
    case '+': crate('#d0f6ff', 'vaccine'); break;
    case 'I': {   // 현미경: 뒤쪽에 큰 현미경, 앞에 유리 받침
      g.add(part(box(0.5, 0.04, 0.36), '#e6f8ff', [0, TOP + 0.02, 0.12], { m: { transparent: true, opacity: 0.85 } }));
      const sc = decorMesh(0); sc.scale.setScalar(1.6); sc.position.set(0, TOP, -0.22); g.add(sc); g.userData.scope = sc; break;
    }
    case 'J': {   // 혈액형 판정대: 시약 칸 3개 (항 A · 항 B · 항 Rh)
      g.add(part(box(0.78, 0.04, 0.3), '#ffffff', [0, TOP + 0.02, -0.28]));
      ['#5ab0ff', '#ffd23f', '#e6f8ff'].forEach((c, i) => { g.add(part(cyl(0.08, 0.08, 0.03, 14), '#e8eef8', [-0.24 + i * 0.24, TOP + 0.05, -0.28], { th: 0.01 })); g.add(part(cyl(0.06, 0.06, 0.02, 14), c, [-0.24 + i * 0.24, TOP + 0.065, -0.28], { line: false })); });
      g.add(part(box(0.6, 0.03, 0.4), '#ffe0e4', [0, TOP + 0.015, 0.14])); break;
    }
    case 'e': {   // 소포체: 뒤쪽에 겹친 주름 띠
      for (let k = 0; k < 3; k++) g.add(tube([[-0.38, TOP + 0.08 + k * 0.1, -0.32], [-0.18, TOP + 0.12 + k * 0.1, -0.24], [0, TOP + 0.08 + k * 0.1, -0.32], [0.18, TOP + 0.12 + k * 0.1, -0.24], [0.38, TOP + 0.08 + k * 0.1, -0.32]], 0.045, ['#c89cff', '#b48cff', '#d8b8ff'][k], { th: 0.012 }));
      for (let k = 0; k < 6; k++) g.add(part(sph(0.03, 6, 4), '#5b8cff', [-0.3 + k * 0.12, TOP + 0.36, -0.28], { line: false }));
      g.add(part(box(0.66, 0.03, 0.4), '#efe4ff', [0, TOP + 0.015, 0.12])); break;
    }
    case 'g': {   // 골지체: 뒤쪽에 휜 주머니 더미 + 소포
      for (let k = 0; k < 4; k++) g.add(part(G('gol' + k, () => new THREE.TorusGeometry(0.34 - k * 0.04, 0.045, 6, 14, 2.4)), ['#ffb84d', '#ff9a4d', '#ffcf7a', '#ffb84d'][k], [0, TOP + 0.06 + k * 0.08, -0.12], { rot: [Math.PI / 2, 0, Math.PI + 0.37], th: 0.012 }));
      g.add(part(sph(0.06, 8, 6), '#ffb0d0', [0.36, TOP + 0.3, -0.2], { th: 0.01 }));
      g.add(part(box(0.62, 0.03, 0.36), '#fff1dc', [0, TOP + 0.015, 0.16])); break;
    }
    case 'F': {   // 엽록체: 초록 캡슐 + 틸라코이드 더미 + 햇빛 판
      const shell = part(cap(0.3, 0.42), '#58c26a', [0, TOP + 0.3, 0], { rot: [0, 0, Math.PI / 2] }); g.add(shell);
      for (let k = -1; k <= 1; k++) for (let j = 0; j < 3; j++) g.add(part(cyl(0.07, 0.07, 0.03, 12), '#2f8a3f', [k * 0.22, TOP + 0.6 + j * 0.035, 0.0], { line: false }));
      const panel = part(box(0.34, 0.02, 0.22), '#ffe066', [0, TOP + 0.75, -0.3], { rot: [0.5, 0, 0], m: { emissive: '#ffcc00' } }); g.add(panel); g.userData.panel = panel;
      cookParts(g, t, shell, '#d4ff8a'); break;
    }
    case 'A': {   // 반응조: 넓은 통 + 젓개
      g.add(part(cyl(0.38, 0.32, 0.4, 20), '#e8eef8', [0, TOP + 0.2, 0]));
      const liq = new THREE.Mesh(G('liq', () => new THREE.CircleGeometry(0.34, 20)), new THREE.MeshToonMaterial({ color: '#f4e3b0', gradientMap: grad })); liq.rotation.x = -Math.PI / 2; liq.position.y = TOP + 0.36; g.add(liq);
      const pad = new THREE.Group(); pad.position.set(0, TOP + 0.36, 0); pad.add(part(cyl(0.02, 0.02, 0.5, 6), '#9aa9c4', [0.1, 0.18, 0], { rot: [0, 0, 0.35], th: 0.01 })); pad.add(part(box(0.14, 0.02, 0.06), '#9aa9c4', [0.03, 0.0, 0], { th: 0.01 })); g.add(pad);
      g.userData.liq = liq; g.userData.pad = pad; cookParts(g, t, null, '#ffe9a8'); break;
    }
    case 'Y': {   // B세포 공장: 파란 세포 반구 + Y자 안테나
      const shell = part(sph(0.36, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), '#7a9cff', [0, TOP, 0]); g.add(shell);
      for (const s of [-1, 1]) { const y = EXTRA.antibody, a = new THREE.Group(); y(a); a.position.set(s * 0.18, TOP + 0.26, 0); a.rotation.z = -s * 0.4; a.scale.setScalar(0.9); g.add(a); }
      for (const s of [-1, 1]) g.add(part(cap(0.03, 0.05), INK, [s * 0.1, TOP + 0.2, 0.31], { line: false }));
      cookParts(g, t, shell, '#bcd0ff'); break;
    }
    case 'Z': {   // 전사기: 보라 핵 반구(이중막) + 위에서 도는 DNA
      const shell = part(sph(0.36, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), '#8f6fe0', [0, TOP, 0]); g.add(shell);
      g.add(part(G('nmem', () => new THREE.TorusGeometry(0.36, 0.03, 6, 24)), '#c8b4ff', [0, TOP + 0.01, 0], { rot: [Math.PI / 2, 0, 0], line: false }));
      for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28; g.add(part(sph(0.035, 6, 4), '#e4d8ff', [Math.cos(a) * 0.25, TOP + 0.22, Math.sin(a) * 0.25], { line: false })); }
      const helix = new THREE.Group(); EXTRA.dna(helix); helix.position.set(0, TOP + 0.36, 0); helix.rotation.z = Math.PI / 2; helix.scale.setScalar(1.2); g.add(helix); g.userData.helix = helix;
      cookParts(g, t, shell, '#e0d0ff'); break;
    }
    case 'M': {   // 리보솜: 큰 소단위 + 작은 소단위
      const shell = part(sph(0.3, 16, 12), '#5b8cff', [0, TOP + 0.24, 0], { scale: [1.2, 0.8, 1] }); g.add(shell);
      g.add(part(sph(0.2, 14, 10), '#9ab8ff', [0, TOP + 0.52, 0], { scale: [1.2, 0.7, 1] }));
      const strand = new THREE.Group(); EXTRA.mrna(strand); strand.position.set(0, TOP + 0.36, 0.05); strand.scale.set(1.5, 0.9, 0.9); g.add(strand); g.userData.strand = strand;
      cookParts(g, t, shell, '#c8d8ff'); break;
    }
    case 'K': {   // 효소 절단대: 도마 + 가위 효소(팩맨 모양)
      g.add(part(box(0.78, 0.05, 0.62), '#b8f0b0', [0, TOP + 0.025, 0.04]));
      const enz = part(G('enz', () => new THREE.SphereGeometry(0.14, 16, 12, 0.5, Math.PI * 2 - 1)), COL.enzyme, [0.3, TOP + 0.16, -0.3], { rot: [0, Math.PI / 2, 0] });
      g.add(enz); g.userData.enz = enz; break;
    }
    case 'R': {   // 미토콘드리아 반응기
      const shell = part(cap(0.3, 0.42), COL.mito, [0, TOP + 0.3, 0], { rot: [0, 0, Math.PI / 2] });
      g.add(shell);
      for (let i = -1; i <= 1; i++) g.add(part(box(0.06, 0.05, 0.42), COL.mitoDark, [i * 0.2, TOP + 0.6, 0], { line: false, rot: [0, 0, i * 0.4] }));
      const glow = new THREE.Mesh(sph(0.36, 16, 10), new THREE.MeshBasicMaterial({ color: '#ffe27a', transparent: true, opacity: 0 }));
      glow.position.y = TOP + 0.3; glow.scale.set(1.8, 1, 1); g.add(glow);
      const pyr = itemMesh('pyruvate'), oxy = itemMesh('oxygen');
      pyr.position.set(-0.2, TOP + 0.72, 0.2); oxy.position.set(0.2, TOP + 0.66, 0.2);
      g.add(pyr, oxy);
      const bulb = new THREE.Mesh(sph(0.07, 12, 8), new THREE.MeshBasicMaterial({ color: '#7be38a' })); bulb.position.set(0.36, TOP + 0.62, 0.22); outline(bulb, 0.015); g.add(bulb);
      g.add(part(cyl(0.035, 0.035, 0.3, 8), '#9aa9c4', [0.36, TOP + 0.42, 0.22], { th: 0.012 }));
      for (const s of [-1, 1]) g.add(part(G('pipe', () => new THREE.TorusGeometry(0.12, 0.03, 6, 10, Math.PI)), '#9aa9c4', [s * 0.42, TOP + 0.08, -0.15], { rot: [0, Math.PI / 2, 0], th: 0.012 }));
      const crist = new THREE.Group(); crist.position.set(0, TOP + 0.3, 0.27); g.add(crist);   // 앞 창문 속 크리스타(주름)
      crist.add(part(G('win', () => new THREE.CircleGeometry(0.17, 18)), '#ffe9c8', [0, 0, 0], { line: false }));
      crist.add(tube([[-0.13, 0, 0.01], [-0.08, 0.08, 0.01], [-0.03, -0.08, 0.01], [0.02, 0.08, 0.01], [0.07, -0.08, 0.01], [0.12, 0.02, 0.01]], 0.018, COL.mitoDark, { line: false }));
      const rim = part(G('wrim', () => new THREE.TorusGeometry(0.17, 0.025, 6, 20)), COL.mitoDark, [0, 0, 0], { line: false }); crist.add(rim);
      pyr.visible = oxy.visible = false;
      g.userData = { shell, glow, mat: shell.material, bulb, crist, base: COL.mito, slots: { pyruvate: [pyr], oxygen: [oxy] } };
      break;
    }
    case 'D': {   // 납품구: 컨베이어 + 세포막 아치
      g.add(part(box(0.98, 0.84, 0.98), '#5a4a86', [0, 0.42, 0]));
      const belt = new THREE.Mesh(G('belt', () => new THREE.PlaneGeometry(0.8, 0.9)), new THREE.MeshBasicMaterial({ map: beltTex() }));
      belt.rotation.x = -Math.PI / 2; belt.position.y = 0.851; g.add(belt); g.userData.belt = belt;
      const arch = part(G('arch', () => new THREE.TorusGeometry(0.42, 0.07, 8, 20, Math.PI)), null, [0, 0.86, -0.25], { mat: new THREE.MeshToonMaterial({ color: COL.membrane, gradientMap: grad, emissive: '#ffffff', emissiveIntensity: 0 }) });
      for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI; arch.add(part(sph(0.05, 8, 6), '#ffd0e4', [Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0.06], { line: false })); }
      const gate = new THREE.Mesh(G('gate', () => new THREE.CircleGeometry(0.38, 20, 0, Math.PI)), new THREE.MeshBasicMaterial({ color: '#ffe9f3', transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false }));
      gate.position.set(0, 0.86, -0.25); g.add(gate);
      g.add(arch); g.userData.arch = arch; g.userData.gate = gate; break;
    }
    case 'S': {   // 세척대: 물 담긴 대야
      g.add(part(box(0.8, 0.22, 0.7), '#dfe8f5', [0, TOP + 0.11, 0]));
      const water = new THREE.Mesh(G('water', () => new THREE.PlaneGeometry(0.66, 0.56)), new THREE.MeshBasicMaterial({ color: '#7fd3ff', transparent: true, opacity: 0.85 }));
      water.rotation.x = -Math.PI / 2; water.position.y = TOP + 0.2; g.add(water); g.userData.water = water;
      for (let i = 0; i < 5; i++) g.add(part(sph(0.04 + (i % 2) * 0.02, 8, 6), '#ffffff', [-0.25 + i * 0.12, TOP + 0.21, 0.22 - (i % 3) * 0.05], { line: false, scale: [1, 0.5, 1] }));
      g.add(part(cyl(0.03, 0.03, 0.3, 8), '#9aa9c4', [0, TOP + 0.3, -0.36]));
      g.add(part(cyl(0.03, 0.03, 0.18, 8), '#9aa9c4', [0, TOP + 0.44, -0.28], { rot: [Math.PI / 2, 0, 0] }));
      break;
    }
    case 'P': g.add(part(box(0.7, 0.04, 0.7), '#cfd9ea', [0, TOP + 0.02, 0])); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(part(cyl(0.025, 0.025, 0.36, 6), '#9aa9c4', [a * 0.31, TOP + 0.2, b * 0.31], { th: 0.01 })); g.add(part(box(0.66, 0.03, 0.03), '#9aa9c4', [0, TOP + 0.38, -0.31], { th: 0.01 })); break;
    case 'B': g.add(part(box(0.7, 0.04, 0.7), '#e9d9c3', [0, TOP + 0.02, 0])); g.add(arrowSign('#e9a24f', TOP)); break;
    case 'T': {   // 리소좀 폐기통
      g.add(part(cyl(0.38, 0.32, 0.72, 18), '#6b4a9a', [0, 0.36, 0]));
      const ball = part(sph(0.4, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), COL.lyso, [0, 0.72, 0], { scale: [1, 0.55, 1] });
      g.add(ball); g.userData.lid = ball;
      for (let i = 0; i < 4; i++) g.add(part(sph(0.05, 8, 6), '#e3c8ff', [Math.cos(i * 1.6) * 0.22, 0.86, Math.sin(i * 1.6) * 0.22], { line: false }));
      break;
    }
  }
  return g;
}
function arrowSign(col, y) {
  const s = new THREE.Mesh(G('asg', () => { const sh = new THREE.Shape(); sh.moveTo(-0.12, -0.18); sh.lineTo(0.12, -0.18); sh.lineTo(0.12, 0); sh.lineTo(0.22, 0); sh.lineTo(0, 0.2); sh.lineTo(-0.22, 0); sh.lineTo(-0.12, 0); return new THREE.ShapeGeometry(sh); }), new THREE.MeshBasicMaterial({ color: col }));
  s.rotation.x = -Math.PI / 2; s.position.y = y + 0.045; return s;
}
let _belt = null;
function beltTex() {
  if (_belt) return _belt;
  const c = document.createElement('canvas'); c.width = 64; c.height = 64; const x = c.getContext('2d');
  x.fillStyle = '#2d2448'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#ffd23f';
  for (const y of [8, 40]) { x.beginPath(); x.moveTo(16, y + 14); x.lineTo(32, y); x.lineTo(48, y + 14); x.lineTo(40, y + 14); x.lineTo(32, y + 7); x.lineTo(24, y + 14); x.fill(); }
  _belt = new THREE.CanvasTexture(c); _belt.wrapS = _belt.wrapT = THREE.RepeatWrapping; _belt.repeat.set(1, 1.4); _belt.magFilter = THREE.NearestFilter; return _belt;
}

function labelTex(kind) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d');
  x.fillStyle = '#ffffff'; x.beginPath(); x.roundRect(4, 4, 120, 56, 12); x.fill(); x.lineWidth = 5; x.strokeStyle = INK; x.stroke();
  x.fillStyle = INK; x.font = 'bold 30px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  const L = { glucose: 'C₆H₁₂O₆', oxygen: 'O₂', water: 'H₂O', co2: 'CO₂', dna: 'DNA', amino: '아미노산', starch: '녹말', amylase: '효소', sample: '샘플', blood: '혈액', vaccine: '백신' }[kind] || kind;
  x.font = `bold ${L.length > 4 ? 24 : 30}px sans-serif`; x.fillText(L, 64, 34);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// 구석 작업대 장식 (현미경 · 시험관 꽂이 · 플라스크 · 화분 같은 엽록체 병)
export function decorMesh(kind) {
  const g = new THREE.Group();
  if (kind === 0) {   // 현미경
    g.add(part(box(0.3, 0.05, 0.26), '#3a3355', [0, 0.025, 0]));
    g.add(part(box(0.06, 0.32, 0.06), '#e8eef8', [0, 0.2, -0.08], { rot: [0.25, 0, 0] }));
    g.add(part(cyl(0.05, 0.06, 0.24, 10), '#ffffff', [0, 0.36, 0.0], { rot: [0.5, 0, 0] }));
    g.add(part(box(0.18, 0.03, 0.14), '#cfd9ea', [0, 0.16, 0.04]));
  } else if (kind === 1) {   // 시험관 꽂이
    g.add(part(box(0.38, 0.06, 0.14), '#ffb84d', [0, 0.12, 0]));
    ['#ff6fa8', '#5ab0ff', '#7be38a'].forEach((c, i) => { g.add(part(cap(0.035, 0.18), '#e6f8ff', [-0.11 + i * 0.11, 0.17, 0], { th: 0.012 })); g.add(part(cap(0.03, 0.06), c, [-0.11 + i * 0.11, 0.1, 0], { line: false })); });
    for (const s of [-1, 1]) g.add(part(box(0.04, 0.12, 0.12), '#ffb84d', [s * 0.17, 0.06, 0], { line: false }));
  } else if (kind === 2) {   // 삼각 플라스크
    g.add(part(cyl(0.05, 0.16, 0.24, 14), '#e6f8ff', [0, 0.12, 0], { m: { transparent: true, opacity: 0.8 } }));
    g.add(part(cyl(0.14, 0.15, 0.08, 14), '#b48cff', [0, 0.05, 0], { line: false }));
    g.add(part(cyl(0.05, 0.05, 0.1, 10), '#e6f8ff', [0, 0.28, 0]));
  } else {   // 세포 배양 병
    g.add(part(cyl(0.13, 0.13, 0.24, 14), '#e6f8ff', [0, 0.12, 0], { m: { transparent: true, opacity: 0.75 } }));
    for (let i = 0; i < 4; i++) g.add(part(sph(0.045, 8, 6), ['#6fd36a', '#ffd36b', '#ff5a5f', '#a77bff'][i], [Math.cos(i * 1.7) * 0.06, 0.08 + i * 0.04, Math.sin(i * 1.7) * 0.06], { line: false }));
    g.add(part(cyl(0.14, 0.14, 0.04, 14), '#3fd08a', [0, 0.26, 0]));
  }
  return g;
}
// 세포막 바깥 세포질: 떠다니는 소기관 (배경)
export function cytoplasm(W, H, th = {}) {
  const grp = new THREE.Group(), anim = []; grp.userData.anim = anim;
  const cx = (W - 1) / 2, cz = (H - 1) / 2, rnd = mulberry(7);
  const dim = c => { const k = new THREE.Color(c); k.lerp(new THREE.Color(th.back || '#3a2b5c'), 0.38); return '#' + k.getHexString(); };
  const add = (m, x, z, o = {}) => { m.position.set(x, o.y ?? 0.05, z); m.rotation.y = o.ry ?? rnd() * 6.28; grp.add(m); anim.push({ m, x, z, ph: rnd() * 6.28, sp: o.sp ?? 0.3, amp: o.amp ?? 0.15, spin: o.spin ?? 0 }); return m; };
  const ring = (fn) => { const out = []; for (let i = 0; i < 400 && out.length < 60; i++) { const x = cx + (rnd() - 0.5) * (W + 16), z = cz + (rnd() - 0.5) * (H + 12); if (Math.abs(x - cx) < W / 2 + 1.6 && Math.abs(z - cz) < H / 2 + 1.6) continue; if (out.some(p => Math.hypot(p[0] - x, p[1] - z) < 1.7)) continue; out.push([x, z]); } return out; };
  const spots = ring();
  spots.forEach(([x, z], i) => {
    const t = i % 6, g = new THREE.Group(), rg = th.id || 1;
    if (rg === 3 && t % 2 === 0) {   // 엽록체 온실: 틸라코이드 더미 · 녹말 알갱이
      for (let k = 0; k < 4; k++) g.add(part(cyl(0.2, 0.2, 0.07, 14), dim('#58c26a'), [0, 0.05 + k * 0.08, 0], { th: 0.015 }));
      g.add(part(cyl(0.2, 0.2, 0.07, 14), dim('#58c26a'), [0.5, 0.05, 0.2], { th: 0.015 }));
      add(g, x, z, { sp: 0.2 });
    } else if (rg === 4 && t % 2 === 0) {   // 혈관: 떠내려가는 적혈구
      g.add(part(G('rbcT', () => new THREE.TorusGeometry(0.22, 0.1, 8, 16)), dim('#ff5a5f'), [0, 0.1, 0], { rot: [Math.PI / 2, 0, 0], th: 0.015 }));
      g.add(part(G('rbcC', () => new THREE.CircleGeometry(0.22, 16)), dim('#c8323c'), [0, 0.07, 0], { rot: [-Math.PI / 2, 0, 0], line: false }));
      add(g, x, z, { sp: 0.6, amp: 0.5, spin: 0.4 });
    } else if (rg === 5 && t % 2 === 0) {   // 면역 전선: 떠다니는 항체 · 바이러스
      if (t === 0) { const a = new THREE.Group(); EXTRA.antibody(a); a.scale.setScalar(1.8); a.rotation.x = -1.2; g.add(a); } else { const v = spiky(0.18, dim('#7be38a')); v.position.y = 0.2; g.add(v); }
      add(g, x, z, { sp: 0.5, amp: 0.35, spin: 0.3 });
    } else if (rg === 2 && t % 2 === 0) {   // 핵 연구소: DNA 가닥
      const d = new THREE.Group(); EXTRA.dna(d); d.scale.setScalar(2.6); g.add(d);
      add(g, x, z, { sp: 0.25, spin: 0.2 });
    } else if (t === 0) {   // 미토콘드리아
      g.add(part(cap(0.28, 0.5), dim(COL.mito), [0, 0.2, 0], { rot: [0, 0, Math.PI / 2], th: 0.02 }));
      g.add(tube([[-0.38, 0.4, 0], [-0.25, 0.42, 0.18], [-0.1, 0.42, -0.18], [0.05, 0.42, 0.18], [0.2, 0.42, -0.18], [0.36, 0.4, 0]], 0.03, dim(COL.mitoDark), { line: false }));
      add(g, x, z, { spin: 0.1 });
    } else if (t === 1) {   // 골지체: 휜 납작 주머니 더미
      for (let k = 0; k < 4; k++) g.add(part(G('golgi' + k, () => new THREE.TorusGeometry(0.42 - k * 0.07, 0.06, 6, 14, 2.2)), dim(['#ffb84d', '#ff9a4d', '#ffcf7a', '#ffb84d'][k]), [0, 0.1, k * 0.14], { rot: [Math.PI / 2, 0, 0.5], th: 0.015 }));
      add(g, x, z, { sp: 0.2 });
    } else if (t === 2) {   // 거친면 소포체 + 리보솜
      g.add(tube([[-0.6, 0.08, 0], [-0.3, 0.08, 0.3], [0, 0.08, -0.1], [0.3, 0.08, 0.3], [0.6, 0.08, 0]], 0.08, dim('#c89cff'), { th: 0.015 }));
      for (let k = 0; k < 7; k++) g.add(part(sph(0.04, 6, 4), dim('#5b8cff'), [-0.55 + k * 0.18, 0.18, 0.12 * Math.sin(k * 1.4) + 0.08], { line: false }));
      add(g, x, z, { sp: 0.15 });
    } else if (t === 3) {   // 소포 (작은 공)
      g.add(part(sph(0.18, 12, 10), dim('#ff9ec4'), [0, 0.18, 0], { th: 0.015 }));
      g.add(part(sph(0.08, 8, 6), dim('#ffd23f'), [0.03, 0.2, 0.05], { line: false }));
      add(g, x, z, { sp: 0.5, amp: 0.35 });
    } else if (t === 4) {   // 리보솜 무리
      for (let k = 0; k < 6; k++) g.add(part(sph(0.06, 6, 4), dim('#5b8cff'), [Math.cos(k) * 0.3 * rnd(), 0.06, Math.sin(k * 2) * 0.3], { line: false }));
      add(g, x, z, { sp: 0.4, amp: 0.25 });
    } else {   // 중심체 / 리소좀
      g.add(part(sph(0.22, 12, 10), dim(COL.lyso), [0, 0.2, 0], { th: 0.015 }));
      for (let k = 0; k < 3; k++) g.add(part(sph(0.05, 6, 4), dim('#e3c8ff'), [Math.cos(k * 2) * 0.12, 0.38, Math.sin(k * 2) * 0.12], { line: false }));
      add(g, x, z, { sp: 0.25 });
    }
  });
  // 왼쪽 위 핵 (큰 공 일부 + 핵공 + 인)
  const nuc = new THREE.Group();
  nuc.add(part(sph(2.2, 28, 18), dim('#7a5fd0'), [0, -1.2, 0], { th: 0.04 }));
  nuc.add(part(sph(0.8, 16, 12), dim('#5a3fb0'), [0.4, 0.4, 0.6], { line: false }));
  for (let k = 0; k < 10; k++) { const a = k / 10 * 6.28; nuc.add(part(sph(0.1, 6, 4), dim('#c8b4ff'), [Math.cos(a) * 1.95, -0.2, Math.sin(a) * 1.95], { line: false })); }
  nuc.position.set(-3.6, 0, -2.6); if ([1, 2, 6].includes(th.id || 1)) grp.add(nuc);
  return grp;
}
function cytoTex(back = '#3a2b5c') {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'), r = mulberry(3);
  x.fillStyle = back; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 70; i++) { const px = r() * 512, py = r() * 512, rad = 10 + r() * 40, g = x.createRadialGradient(px, py, 0, px, py, rad); g.addColorStop(0, `rgba(${120 + r() * 60 | 0},${90 + r() * 50 | 0},${170 + r() * 50 | 0},0.22)`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(px - rad, py - rad, rad * 2, rad * 2); }
  for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(200,180,255,${0.08 + r() * 0.12})`; x.beginPath(); x.arc(r() * 512, r() * 512, 1 + r() * 2.2, 0, 6.283); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); return t;
}
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---------- 바닥 · 세포막 테두리 · 배경
export function floorMesh(W, H, th = {}, tiles = []) {
  const c = document.createElement('canvas'), px = 32; c.width = W * px; c.height = H * px; const x = c.getContext('2d');
  for (let z = 0; z < H; z++) for (let i = 0; i < W; i++) {
    const tt = tiles[z * W + i];
    x.fillStyle = (i + z) & 1 ? th.floorA || COL.floorA : th.floorB || COL.floorB; x.fillRect(i * px, z * px, px, px);
    if (tt && tt.pit) { x.fillStyle = '#7a1424'; x.fillRect(i * px, z * px, px, px); continue; }
    if (tt && tt.hole) { x.fillStyle = '#1b1530'; x.beginPath(); x.arc(i * px + 16, z * px + 16, 13, 0, 6.283); x.fill(); continue; }
    x.fillStyle = 'rgba(255,255,255,0.22)'; x.fillRect(i * px + 3, z * px + 3, px - 10, 3);
    x.fillStyle = 'rgba(0,80,70,0.08)'; x.fillRect(i * px, z * px + px - 2, px, 2);
  }
  const tex = new THREE.CanvasTexture(c); tex.magFilter = THREE.NearestFilter; tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: tex }));
  m.rotation.x = -Math.PI / 2; m.position.set((W - 1) / 2, 0, (H - 1) / 2);
  return m;
}
export function membrane(W, H, th = {}) {   // 인지질 구슬 두 줄로 둥근 사각 테두리
  const grp = new THREE.Group(), pts = [], pad = 0.95, cx = (W - 1) / 2, cz = (H - 1) / 2, hw = W / 2 + pad, hh = H / 2 + pad, rr = 1.2;
  const sh = new THREE.Shape(), x0 = -hw, z0 = -hh, w = hw * 2, h = hh * 2;
  sh.moveTo(x0 + rr, z0); sh.lineTo(x0 + w - rr, z0); sh.quadraticCurveTo(x0 + w, z0, x0 + w, z0 + rr); sh.lineTo(x0 + w, z0 + h - rr); sh.quadraticCurveTo(x0 + w, z0 + h, x0 + w - rr, z0 + h);
  sh.lineTo(x0 + rr, z0 + h); sh.quadraticCurveTo(x0, z0 + h, x0, z0 + h - rr); sh.lineTo(x0, z0 + rr); sh.quadraticCurveTo(x0, z0, x0 + rr, z0);
  const N = Math.round(sh.getLength() / 0.3), sp = sh.getSpacedPoints(N);
  for (let i = 0; i < N; i++) { const a = sp[(i + N - 1) % N], b = sp[(i + 1) % N], tx = b.x - a.x, tz = b.y - a.y, l = Math.hypot(tx, tz) || 1; pts.push([cx + sp[i].x, cz + sp[i].y, tz / l, -tx / l]); }
  const im = new THREE.InstancedMesh(sph(0.15, 10, 8), toon(th.mem || COL.membrane), pts.length * 2), M = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1);
  pts.forEach(([x, z, nx, nz], i) => { M.compose(new THREE.Vector3(x - nx * 0.16, 0.12, z - nz * 0.16), q, s); im.setMatrixAt(i * 2, M); M.compose(new THREE.Vector3(x + nx * 0.2, 0.12, z + nz * 0.2), q, s); im.setMatrixAt(i * 2 + 1, M); });
  grp.add(im);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(W + 30, H + 30), new THREE.MeshBasicMaterial({ map: cytoTex(th.back) }));
  back.rotation.x = -Math.PI / 2; back.position.set(cx, -0.02, cz); grp.add(back);
  const inner = new THREE.Mesh(new THREE.PlaneGeometry(W + pad * 2, H + pad * 2), new THREE.MeshBasicMaterial({ color: th.inner || '#8fd9c8' }));
  inner.rotation.x = -Math.PI / 2; inner.position.set(cx, -0.01, cz); grp.add(inner);
  return grp;
}

// ---------- 맵 장치 모양
function arrowTex(col, bg) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, 64, 64); x.fillStyle = col;
  for (const y of [6, 38]) { x.beginPath(); x.moveTo(14, y + 16); x.lineTo(32, y); x.lineTo(50, y + 16); x.lineTo(42, y + 16); x.lineTo(32, y + 8); x.lineTo(22, y + 16); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
const rotFor = ([dx, dz]) => Math.atan2(-dx, -dz);   // 무늬의 '위'(-z)를 화살표 쪽으로
export function flowMesh(t, tex) {   // 흐르는 바닥: 반투명 화살표 무늬 (텍스처 하나를 같이 움직임)
  const m = new THREE.Mesh(G('flowP', () => new THREE.PlaneGeometry(0.98, 0.98)), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.55, depthWrite: false }));
  m.rotation.set(-Math.PI / 2, 0, rotFor(t.flow)); m.position.set(t.x, 0.006, t.z); return m;
}
export const flowTex = () => arrowTex('rgba(255,255,255,0.9)', 'rgba(60,170,150,0.35)');
export const convTex = () => arrowTex('#ffd23f', '#3a2b5c');
export function convMesh(t, tex) {   // 컨베이어 작업대 윗면
  const m = new THREE.Mesh(G('convP', () => new THREE.PlaneGeometry(0.9, 0.9)), new THREE.MeshBasicMaterial({ map: tex }));
  m.rotation.set(-Math.PI / 2, 0, rotFor(t.conv)); m.position.set(t.x, TOP + 0.004, t.z); return m;
}
export function portalMesh(t, col) {   // 핵공: 빛나는 고리 + 도는 소용돌이
  const g = new THREE.Group(); g.position.set(t.x, 0.02, t.z);
  const ring = part(G('pring', () => new THREE.TorusGeometry(0.36, 0.07, 8, 24)), col, [0, 0.03, 0], { rot: [Math.PI / 2, 0, 0], th: 0.015 }); g.add(ring);
  for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28; g.add(part(sph(0.05, 6, 4), '#ffffff', [Math.cos(a) * 0.36, 0.08, Math.sin(a) * 0.36], { line: false })); }
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 2, 32, 32, 30);
  gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.5, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  x.strokeStyle = 'rgba(255,255,255,0.8)'; x.lineWidth = 4; for (let k = 0; k < 3; k++) { x.beginPath(); x.arc(32, 32, 8 + k * 7, k * 2, k * 2 + 2.4); x.stroke(); }
  const sw = new THREE.Mesh(G('pswirl', () => new THREE.CircleGeometry(0.32, 20)), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  sw.rotation.x = -Math.PI / 2; sw.position.y = 0.01; g.add(sw); g.userData = { swirl: sw, ring };
  return g;
}
export function streamTex() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  x.fillStyle = '#a3182c'; x.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 5; i++) { const px = (i * 23) % 64, py = (i * 37) % 64; x.fillStyle = '#e0404f'; x.beginPath(); x.ellipse(px, py, 7, 5, 0, 0, 6.283); x.fill(); x.fillStyle = '#b8202f'; x.beginPath(); x.ellipse(px, py, 3, 2, 0, 0, 6.283); x.fill(); }
  x.strokeStyle = 'rgba(255,200,200,0.35)'; x.lineWidth = 2; for (let y = 8; y < 64; y += 16) { x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(20, y - 4, 40, y + 4, 64, y); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function streamMesh(t, tex, horiz) {
  const m = new THREE.Mesh(G('strP', () => new THREE.PlaneGeometry(1, 1)), new THREE.MeshBasicMaterial({ map: tex }));
  m.rotation.set(-Math.PI / 2, 0, horiz ? Math.PI / 2 : 0); m.position.set(t.x, 0.004, t.z); return m;
}
export function raftMesh() {   // 적혈구 뗏목 (가운데 오목한 원반)
  const g = new THREE.Group();
  g.add(part(G('raftT', () => new THREE.TorusGeometry(0.34, 0.13, 10, 24)), '#ff5a5f', [0, 0.1, 0], { rot: [Math.PI / 2, 0, 0], th: 0.02 }));
  const c = new THREE.Mesh(G('raftC', () => new THREE.CircleGeometry(0.36, 22)), toon('#d8323c')); c.rotation.x = -Math.PI / 2; c.position.y = 0.05; g.add(c);
  return g;
}
export function splitMesh(t) {   // 분열선 (점선)
  const m = new THREE.Mesh(G('splP', () => new THREE.PlaneGeometry(0.16, 0.6)), new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: 0.85 }));
  m.rotation.x = -Math.PI / 2; m.position.set(t.x, 0.006, t.z); return m;
}
export function wallMesh(t) {   // 분열 뒤 생긴 막 작업대
  const g = new THREE.Group(); g.position.set(t.x, 0, t.z);
  g.add(part(box(0.98, 0.82, 0.98), '#ffc6dc', [0, 0.41, 0]));
  g.add(part(box(1.0, 0.1, 1.0), '#ffffff', [0, 0.87, 0]));
  for (let k = 0; k < 3; k++) g.add(part(sph(0.13, 10, 8), COL.membrane, [0, 0.5, -0.33 + k * 0.33], { th: 0.015 }));
  return g;
}
export function virusMesh() {   // 바이러스: 가시 공 + 성난 눈
  const g = new THREE.Group(), b = spiky(0.2, '#7be38a'); b.position.y = 0.42; g.add(b);
  for (const s of [-1, 1]) { const e = part(cap(0.03, 0.04), INK, [s * 0.08, 0.46, 0.18], { line: false }); g.add(e); const br = part(box(0.08, 0.02, 0.02), INK, [s * 0.08, 0.53, 0.18], { line: false, rot: [0, 0, s * 0.5] }); g.add(br); }
  const sh = new THREE.Mesh(G('vshd', () => new THREE.CircleGeometry(0.22, 16)), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.01; g.add(sh);
  g.userData.body = b; return g;
}
