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
  if (kind === 'glucose') g.add(part(cyl(0.2, 0.2, 0.11, 6), COL.glucose, [0, 0.06, 0]));
  else if (kind === 'pyruvate') { g.add(part(cyl(0.13, 0.13, 0.1, 3), COL.pyruvate, [-0.09, 0.05, 0], { rot: [0, 0.3, 0] })); g.add(part(cyl(0.13, 0.13, 0.1, 3), COL.pyruvate, [0.1, 0.05, 0.02], { rot: [0, 1.2, 0] })); }
  else if (kind === 'oxygen') { g.add(part(sph(0.11), COL.oxygen, [-0.08, 0.12, 0])); g.add(part(sph(0.11), COL.oxygen, [0.08, 0.12, 0])); }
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

// ---------- 요원 (몸은 둥근 세포 + 실험 가운). 앞쪽 = +z
export const CHARS = [
  { name: '마코', body: '#ffd36b', ring: '#4fc3ff', kind: 'macro' },
  { name: '레디', body: '#ff5a5f', ring: '#ff7ab0', kind: 'red' },
];
export function charMesh(ci) {
  const C = CHARS[ci], root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const red = C.kind === 'red';
  const torso = part(sph(0.32, 20, 16), C.body, [0, 0.52, 0], { scale: red ? [1.12, 0.86, 1.12] : [1, 1.04, 1] });
  body.add(torso);
  if (red) { const dim = new THREE.Mesh(G('dim', () => new THREE.CircleGeometry(0.15, 16)), toon('#d23a44')); dim.rotation.x = -Math.PI / 2; dim.position.set(0, 0.8, 0); body.add(dim); }
  else { body.add(part(sph(0.1, 10, 8), C.body, [0.12, 0.84, -0.04])); body.add(part(sph(0.07, 10, 8), C.body, [-0.08, 0.86, 0.02])); }   // 위족(가짜 발) 혹
  // 실험 가운
  body.add(part(cyl(0.3, 0.37, 0.3, 18), '#ffffff', [0, 0.32, 0]));
  body.add(part(box(0.05, 0.22, 0.02), '#9fb2d6', [0, 0.33, 0.35], { line: false }));
  for (const s of [-1, 1]) {
    body.add(part(cap(0.035, 0.06), '#1b1530', [s * 0.11, 0.6, 0.29], { line: false }));                  // 눈
    body.add(part(sph(0.045, 8, 6), '#ff9fb4', [s * 0.19, 0.5, 0.25], { line: false, scale: [1, 0.6, 0.5] })); // 볼
  }
  const hands = [-1, 1].map(s => { const h = part(sph(0.075, 10, 8), C.body, [s * 0.36, 0.42, 0.08]); body.add(h); return h; });
  const feet = [-1, 1].map(s => { const f = part(cap(0.06, 0.06), '#3a3355', [s * 0.13, 0.07, 0.03], { rot: [Math.PI / 2, 0, 0] }); root.add(f); return f; });
  // 발밑 고리 (누가 누구인지)
  const ring = new THREE.Mesh(G('ring', () => new THREE.RingGeometry(0.36, 0.44, 28)), new THREE.MeshBasicMaterial({ color: C.ring, transparent: true, opacity: 0.85 }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.012; root.add(ring);
  const shadow = new THREE.Mesh(G('shd', () => new THREE.CircleGeometry(0.34, 20)), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.008; root.add(shadow);
  // 지금 조종 중 표시 (혼자 할 때)
  const arrow = new THREE.Mesh(G('arw', () => new THREE.ConeGeometry(0.1, 0.18, 4)), new THREE.MeshBasicMaterial({ color: C.ring }));
  arrow.rotation.x = Math.PI; arrow.position.y = 1.2; root.add(arrow);
  root.userData = { body, hands, feet, ring, arrow, holdAt: new THREE.Vector3(0, 0.5, 0.44) };
  return root;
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
export function stationMesh(t) {
  const g = new THREE.Group(); g.position.set(t.x, 0, t.z); g.userData = {};
  const crate = (col, icon) => {
    g.add(part(box(0.84, 0.3, 0.84), col, [0, TOP + 0.15, 0]));
    g.add(part(box(0.86, 0.05, 0.86), '#ffffff', [0, TOP + 0.31, 0], { line: false }));
    const ic = itemMesh(icon); ic.position.y = TOP + 0.33; ic.scale.setScalar(1.25); g.add(ic);
  };
  switch (t.ch) {
    case 'G': crate('#ffe9a3', 'glucose'); break;
    case 'O': crate('#cfe6ff', 'oxygen'); break;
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
      g.userData = { shell, glow, pyr, oxy, mat: shell.material };
      break;
    }
    case 'D': {   // 납품구: 컨베이어 + 세포막 아치
      g.add(part(box(0.98, 0.84, 0.98), '#5a4a86', [0, 0.42, 0]));
      const belt = new THREE.Mesh(G('belt', () => new THREE.PlaneGeometry(0.8, 0.9)), new THREE.MeshBasicMaterial({ map: beltTex() }));
      belt.rotation.x = -Math.PI / 2; belt.position.y = 0.851; g.add(belt); g.userData.belt = belt;
      const arch = part(G('arch', () => new THREE.TorusGeometry(0.42, 0.07, 8, 20, Math.PI)), COL.membrane, [0, 0.86, -0.25]);
      g.add(arch); break;
    }
    case 'S': {   // 세척대: 물 담긴 대야
      g.add(part(box(0.8, 0.22, 0.7), '#dfe8f5', [0, TOP + 0.11, 0]));
      const water = new THREE.Mesh(G('water', () => new THREE.PlaneGeometry(0.66, 0.56)), new THREE.MeshBasicMaterial({ color: '#7fd3ff', transparent: true, opacity: 0.85 }));
      water.rotation.x = -Math.PI / 2; water.position.y = TOP + 0.2; g.add(water);
      g.add(part(cyl(0.03, 0.03, 0.3, 8), '#9aa9c4', [0, TOP + 0.3, -0.36]));
      g.add(part(cyl(0.03, 0.03, 0.18, 8), '#9aa9c4', [0, TOP + 0.44, -0.28], { rot: [Math.PI / 2, 0, 0] }));
      break;
    }
    case 'P': g.add(part(box(0.7, 0.04, 0.7), '#cfd9ea', [0, TOP + 0.02, 0])); break;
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

// ---------- 바닥 · 세포막 테두리 · 배경
export function floorMesh(W, H) {
  const c = document.createElement('canvas'), px = 32; c.width = W * px; c.height = H * px; const x = c.getContext('2d');
  for (let z = 0; z < H; z++) for (let i = 0; i < W; i++) {
    x.fillStyle = (i + z) & 1 ? COL.floorA : COL.floorB; x.fillRect(i * px, z * px, px, px);
    x.fillStyle = 'rgba(255,255,255,0.22)'; x.fillRect(i * px + 3, z * px + 3, px - 10, 3);
    x.fillStyle = 'rgba(0,80,70,0.08)'; x.fillRect(i * px, z * px + px - 2, px, 2);
  }
  const tex = new THREE.CanvasTexture(c); tex.magFilter = THREE.NearestFilter; tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: tex }));
  m.rotation.x = -Math.PI / 2; m.position.set((W - 1) / 2, 0, (H - 1) / 2);
  return m;
}
export function membrane(W, H) {   // 인지질 구슬 두 줄로 둥근 사각 테두리
  const grp = new THREE.Group(), pts = [], pad = 0.95, cx = (W - 1) / 2, cz = (H - 1) / 2, hw = W / 2 + pad, hh = H / 2 + pad, rr = 1.2;
  const sh = new THREE.Shape(), x0 = -hw, z0 = -hh, w = hw * 2, h = hh * 2;
  sh.moveTo(x0 + rr, z0); sh.lineTo(x0 + w - rr, z0); sh.quadraticCurveTo(x0 + w, z0, x0 + w, z0 + rr); sh.lineTo(x0 + w, z0 + h - rr); sh.quadraticCurveTo(x0 + w, z0 + h, x0 + w - rr, z0 + h);
  sh.lineTo(x0 + rr, z0 + h); sh.quadraticCurveTo(x0, z0 + h, x0, z0 + h - rr); sh.lineTo(x0, z0 + rr); sh.quadraticCurveTo(x0, z0, x0 + rr, z0);
  const N = Math.round(sh.getLength() / 0.3), sp = sh.getSpacedPoints(N);
  for (let i = 0; i < N; i++) { const a = sp[(i + N - 1) % N], b = sp[(i + 1) % N], tx = b.x - a.x, tz = b.y - a.y, l = Math.hypot(tx, tz) || 1; pts.push([cx + sp[i].x, cz + sp[i].y, tz / l, -tx / l]); }
  const im = new THREE.InstancedMesh(sph(0.15, 10, 8), toon(COL.membrane), pts.length * 2), M = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1);
  pts.forEach(([x, z, nx, nz], i) => { M.compose(new THREE.Vector3(x - nx * 0.16, 0.12, z - nz * 0.16), q, s); im.setMatrixAt(i * 2, M); M.compose(new THREE.Vector3(x + nx * 0.2, 0.12, z + nz * 0.2), q, s); im.setMatrixAt(i * 2 + 1, M); });
  grp.add(im);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(W + 30, H + 30), new THREE.MeshBasicMaterial({ color: '#3a2b5c' }));
  back.rotation.x = -Math.PI / 2; back.position.set(cx, -0.02, cz); grp.add(back);
  const inner = new THREE.Mesh(new THREE.PlaneGeometry(W + pad * 2, H + pad * 2), new THREE.MeshBasicMaterial({ color: '#8fd9c8' }));
  inner.rotation.x = -Math.PI / 2; inner.position.set(cx, -0.01, cz); grp.add(inner);
  return grp;
}
