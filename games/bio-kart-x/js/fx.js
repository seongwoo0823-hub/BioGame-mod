// 효과: 불꽃 입자 · 부스터 불꽃 · 타이어 자국 · 아이템 모양
import * as THREE from 'three';
import { instance } from './assets.js';

// ---------- 입자 (한 번에 그리기)
export class Particles {
  constructor(max = 1600) {
    this.max = max; this.n = 0; this.head = 0;
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(max * 3); this.col = new Float32Array(max * 4); this.size = new Float32Array(max);
    this.vel = new Float32Array(max * 3); this.life = new Float32Array(max); this.life0 = new Float32Array(max); this.grav = new Float32Array(max);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 4).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('size', new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage));
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute float size; attribute vec4 color; varying vec4 vC;
        void main(){ vC = color; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = size * (300.0 / -mv.z); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying vec4 vC; void main(){ vec2 p = gl_PointCoord - 0.5; float d = dot(p,p); if (d > 0.25) discard; gl_FragColor = vec4(vC.rgb, vC.a * (1.0 - d * 4.0)); }`,
    });
    this.points = new THREE.Points(g, m); this.points.frustumCulled = false;
    this.geo = g; this._c = new THREE.Color();
  }
  emit(x, y, z, vx, vy, vz, color, size, life, grav = 0) {
    const i = this.head; this.head = (this.head + 1) % this.max;
    this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z;
    this.vel[i * 3] = vx; this.vel[i * 3 + 1] = vy; this.vel[i * 3 + 2] = vz;
    this._c.set(color); this.col[i * 4] = this._c.r; this.col[i * 4 + 1] = this._c.g; this.col[i * 4 + 2] = this._c.b; this.col[i * 4 + 3] = 1;
    this.size[i] = size; this.life[i] = this.life0[i] = life; this.grav[i] = grav;
  }
  burst(p, color, n = 20, speed = 6, size = 0.6, life = 0.7) {
    for (let k = 0; k < n; k++) { const a = Math.random() * 6.283, b = Math.random() * 3.14 - 1.57, v = speed * (0.4 + Math.random() * 0.6);
      this.emit(p.x, p.y, p.z, Math.cos(a) * Math.cos(b) * v, Math.sin(b) * v + speed * 0.4, Math.sin(a) * Math.cos(b) * v, color, size, life * (0.6 + Math.random() * 0.6), 9); }
  }
  update(dt) {
    for (let i = 0; i < this.max; i++) {
      if (this.life[i] <= 0) { if (this.col[i * 4 + 3] !== 0) this.col[i * 4 + 3] = 0; continue; }
      this.life[i] -= dt;
      this.vel[i * 3 + 1] -= this.grav[i] * dt;
      this.pos[i * 3] += this.vel[i * 3] * dt; this.pos[i * 3 + 1] += this.vel[i * 3 + 1] * dt; this.pos[i * 3 + 2] += this.vel[i * 3 + 2] * dt;
      this.col[i * 4 + 3] = Math.max(0, this.life[i] / this.life0[i]);
    }
    this.geo.attributes.position.needsUpdate = true; this.geo.attributes.color.needsUpdate = true; this.geo.attributes.size.needsUpdate = true;
  }
}

// ---------- 타이어 자국
export class Skids {
  constructor(max = 1400) {
    this.max = max; this.i = 0;
    const g = new THREE.BufferGeometry();
    this.p = new Float32Array(max * 4 * 3);
    const idx = [];
    for (let k = 0; k < max; k++) { const a = k * 4; idx.push(a, a + 1, a + 2, a, a + 2, a + 3); }
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x111111, transparent: true, opacity: 0.38, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, side: THREE.DoubleSide }));
    this.mesh.frustumCulled = false; this.geo = g;
  }
  // a0,a1 이전 바퀴 위치 왼/오 가장자리, b0,b1 지금
  add(a0, a1, b0, b1) {
    const o = this.i * 12; this.i = (this.i + 1) % this.max;
    const P = this.p; [a0, a1, b1, b0].forEach((v, k) => { P[o + k * 3] = v.x; P[o + k * 3 + 1] = v.y; P[o + k * 3 + 2] = v.z; });
    this.geo.attributes.position.needsUpdate = true;
  }
  clear() { this.p.fill(0); this.geo.attributes.position.needsUpdate = true; }
}

// ---------- 부스터 불꽃 (카트마다)
const flameGeo = new THREE.ConeGeometry(0.22, 1.4, 10, 1, true); flameGeo.rotateX(-Math.PI / 2); flameGeo.translate(0, 0, -0.7);
const flameMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
const flameMat2 = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
export function makeFlames(racerVis) {
  const g = new THREE.Group();
  const list = [];
  for (const p of racerVis.flames.length ? racerVis.flames : [new THREE.Vector3(0, 0.6, -1.2)]) {
    const a = new THREE.Mesh(flameGeo, flameMat); a.position.copy(p); g.add(a);
    const b = new THREE.Mesh(flameGeo, flameMat2); b.position.copy(p); b.scale.set(0.5, 0.5, 0.6); g.add(b);
    list.push(a, b);
  }
  g.visible = false;
  racerVis.root.add(g);
  return { g, list, set(k, t) { g.visible = k > 0.01; if (!g.visible) return; const f = 0.75 + Math.sin(t * 60) * 0.15 + Math.random() * 0.1; for (const m of list) { m.scale.z = (m.material === flameMat2 ? 0.6 : 1) * k * f * 1.6; m.scale.x = m.scale.y = (m.material === flameMat2 ? 0.5 : 1) * (0.8 + k * 0.4); } } };
}

// ---------- 그림자 (둥근 얼룩)
let shadowTex = null;
export function makeShadow() {
  if (!shadowTex) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 4, 32, 32, 31); gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    shadowTex = new THREE.CanvasTexture(c);
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 3.2), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
  m.rotation.x = -Math.PI / 2; m.renderOrder = 1;
  return m;
}

// ---------- 아이템 캡슐 (세포막 방울 + 안쪽에서 도는 핵)
const capGeo = new THREE.SphereGeometry(0.85, 20, 14);
const capMat = new THREE.MeshPhysicalMaterial({ color: 0xbfe9ff, transparent: true, opacity: 0.38, roughness: 0.05, metalness: 0, clearcoat: 1, depthWrite: false });
const coreGeo = new THREE.IcosahedronGeometry(0.42, 0);
export function makeItemBox(color = '#f472b6') {
  const g = new THREE.Group();
  const shell = new THREE.Mesh(capGeo, capMat); g.add(shell);
  const core = new THREE.Mesh(coreGeo, new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.9, roughness: 0.3, flatShading: true })); g.add(core);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 6, 24), new THREE.MeshBasicMaterial({ color: 0xffffff })); g.add(ring);
  g.userData = { core, ring };
  return g;
}

// ---------- 투사체 · 설치물 · 실드 모양
export function makeMissile() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 1.1, 4, 10), new THREE.MeshStandardMaterial({ color: 0xf87171, emissive: 0xb91c1c, emissiveIntensity: 0.6, roughness: 0.35 }));
  body.rotation.x = Math.PI / 2; g.add(body);
  // Y자 항체 날개
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.7, 6), new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 0.5 }));
  for (const s of [-1, 1]) { const a = arm.clone(); a.position.set(s * 0.25, 0, -0.55); a.rotation.z = s * 0.7; g.add(a); }
  return g;
}
export function makeBubble() {
  return new THREE.Mesh(new THREE.SphereGeometry(1.25, 20, 14), new THREE.MeshPhysicalMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.45, roughness: 0.05, clearcoat: 1, depthWrite: false }));
}
export function makePeel() {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5, side: THREE.DoubleSide });
  for (let k = 0; k < 4; k++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2.5), m); p.scale.set(0.5, 0.6, 1.2); p.rotation.y = k * Math.PI / 2; p.rotation.x = 0.9; p.position.y = 0.15; g.add(p); }
  const c = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshStandardMaterial({ color: 0xa16207 })); c.position.y = 0.25; g.add(c);
  return g;
}
let mineSrc = null;
export async function makeMine() {
  if (!mineSrc) mineSrc = await instance('props/t05_03_virus_hazard_mine.glb');
  const m = mineSrc.clone(); m.scale.setScalar(0.55); return m;
}
export function makeShield() {
  return new THREE.Mesh(new THREE.SphereGeometry(1.9, 20, 14), new THREE.MeshBasicMaterial({ color: 0xa3e635, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false }));
}

// ---------- 익시드 오라 (보라·금빛 고리 두 개가 카트를 감싸고 돎)
const auraGeo = new THREE.TorusGeometry(1.55, 0.06, 6, 40);
const auraMatA = new THREE.MeshBasicMaterial({ color: 0xe879f9, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false });
const auraMatB = new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false });
const auraGlowGeo = new THREE.SphereGeometry(1.7, 18, 12);
const auraGlowMat = new THREE.MeshBasicMaterial({ color: 0xa855f7, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.BackSide });
for (const m of [auraGeo, auraGlowGeo]) m.userData.cached = true;
for (const m of [auraMatA, auraMatB, auraGlowMat]) m.userData.cached = true;
export function makeExceedAura() {
  const g = new THREE.Group(); g.position.y = 0.8;
  const a = new THREE.Mesh(auraGeo, auraMatA), b = new THREE.Mesh(auraGeo, auraMatB), c = new THREE.Mesh(auraGlowGeo, auraGlowMat);
  b.scale.setScalar(0.82); c.scale.set(1, 0.6, 1.3);
  g.add(a, b, c);
  g.userData.tick = t => {
    a.rotation.set(Math.PI / 2 + Math.sin(t * 3) * 0.35, 0, t * 4);
    b.rotation.set(Math.PI / 2 - Math.sin(t * 3.4) * 0.4, t * 2, -t * 5);
    const s = 1 + Math.sin(t * 18) * 0.05; a.scale.setScalar(s);
    auraGlowMat.opacity = 0.1 + 0.05 * Math.sin(t * 9);
  };
  return g;
}

// ---------- 맵(테마)별 아이템 캡슐 · 투사체 · 폭발 색
//  shell: 캡슐 겉모양 · core: 안에서 도는 것 · cols: 안쪽 색들 · boom: 폭발 색 · mis: 미사일 몸통/날개 · drop: 떨어뜨리는 것 색 · bub: 버블 색
const heartShape = () => {
  const s = new THREE.Shape();
  s.moveTo(0, -0.55); s.bezierCurveTo(-0.15, -0.35, -0.75, -0.1, -0.7, 0.25); s.bezierCurveTo(-0.65, 0.6, -0.15, 0.65, 0, 0.3);
  s.bezierCurveTo(0.15, 0.65, 0.65, 0.6, 0.7, 0.25); s.bezierCurveTo(0.75, -0.1, 0.15, -0.35, 0, -0.55);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.35, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2, curveSegments: 10 });
  g.center(); g.scale(1.2, 1.2, 1.2); return g;
};
const lathe = pts => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 24);
const SHELLS = {
  bubble: () => new THREE.SphereGeometry(0.85, 20, 14),
  rbc: () => lathe([[0, -0.18], [0.45, -0.28], [0.8, -0.2], [0.9, 0], [0.8, 0.2], [0.45, 0.28], [0, 0.18]]).rotateX(Math.PI / 2),
  capsule: () => new THREE.CapsuleGeometry(0.5, 0.7, 6, 14).rotateZ(Math.PI / 2),
  octa: () => new THREE.OctahedronGeometry(0.95, 0),
  dodeca: () => new THREE.DodecahedronGeometry(0.85, 0),
  crystal: () => new THREE.OctahedronGeometry(0.8, 0).scale(0.85, 1.35, 0.85),
  crate: () => new THREE.BoxGeometry(1.15, 1.15, 1.15, 1, 1, 1),
  bean: () => new THREE.SphereGeometry(0.8, 18, 12).scale(1.2, 0.85, 0.85),
  heart: heartShape,
  drop: () => lathe([[0, -0.75], [0.45, -0.6], [0.65, -0.25], [0.55, 0.15], [0.3, 0.5], [0, 0.85]]),
  ico: () => new THREE.IcosahedronGeometry(0.9, 1),
  capsid: () => new THREE.IcosahedronGeometry(0.9, 0),
};
const CORES = {
  ico: () => new THREE.IcosahedronGeometry(0.42, 0),
  disc: () => new THREE.CylinderGeometry(0.36, 0.36, 0.14, 14),
  knot: () => new THREE.TorusKnotGeometry(0.26, 0.08, 48, 6),
  tetra: () => new THREE.TetrahedronGeometry(0.45, 0),
  gem: () => new THREE.OctahedronGeometry(0.4, 0),
  orb: () => new THREE.SphereGeometry(0.34, 14, 10),
  box: () => new THREE.BoxGeometry(0.5, 0.5, 0.5),
};
export const THEME_FX = {
  cytosol:  { shell: 'bubble', sc: '#bfe9ff', so: 0.38, core: 'ico', cols: ['#f472b6', '#38bdf8', '#facc15', '#a3e635'], ring: '#ffffff', boom: ['#fb923c', '#fde047'], mis: ['#f87171', '#fef08a'], drop: '#facc15', bub: '#93c5fd' },
  vascular: { shell: 'rbc', sc: '#ff5a7a', so: 0.55, core: 'orb', cols: ['#fff1f2', '#fecdd3', '#fda4af'], ring: '#ffd1dc', boom: ['#ff3b5c', '#ffd1dc'], mis: ['#fecdd3', '#ff3b5c'], drop: '#e11d48', bub: '#fecdd3' },
  garden:   { shell: 'capsule', sc: '#86efac', so: 0.45, core: 'disc', cols: ['#22c55e', '#bef264', '#facc15'], ring: '#fef9c3', boom: ['#a3e635', '#fde047'], mis: ['#65a30d', '#fef08a'], drop: '#84cc16', bub: '#bbf7d0' },
  neuron:   { shell: 'octa', sc: '#22d3ee', so: 0.32, core: 'gem', cols: ['#22d3ee', '#a855f7', '#f0abfc'], ring: '#a855f7', boom: ['#22d3ee', '#a855f7'], mis: ['#a855f7', '#22d3ee'], drop: '#22d3ee', bub: '#67e8f9' },
  immune:   { shell: 'dodeca', sc: '#fde68a', so: 0.4, core: 'tetra', cols: ['#f97316', '#facc15', '#ef4444'], ring: '#facc15', boom: ['#f97316', '#fde047'], mis: ['#fde68a', '#f97316'], drop: '#f97316', bub: '#fed7aa' },
  sky:      { shell: 'bubble', sc: '#e0f2fe', so: 0.42, core: 'knot', cols: ['#38bdf8', '#f472b6', '#facc15'], ring: '#ffffff', boom: ['#38bdf8', '#ffffff'], mis: ['#60a5fa', '#ffffff'], drop: '#38bdf8', bub: '#e0f2fe' },
  canyon:   { shell: 'crystal', sc: '#fed7aa', so: 0.45, core: 'gem', cols: ['#fb923c', '#ef4444', '#fde68a'], ring: '#fb923c', boom: ['#c2410c', '#fde68a'], mis: ['#ea580c', '#fde68a'], drop: '#9a3412', bub: '#fed7aa' },
  mega:     { shell: 'ico', sc: '#c7d2fe', so: 0.35, core: 'ico', cols: ['#f472b6', '#38bdf8', '#facc15', '#a3e635', '#c084fc'], ring: '#f472b6', boom: ['#f472b6', '#fde047'], mis: ['#f472b6', '#facc15'], drop: '#facc15', bub: '#c7d2fe' },
  factory:  { shell: 'crate', sc: '#fde68a', so: 0.42, core: 'box', cols: ['#f59e0b', '#fbbf24', '#a8a29e'], ring: '#1c1917', boom: ['#f59e0b', '#78716c'], mis: ['#a8a29e', '#f59e0b'], drop: '#f59e0b', bub: '#fde68a' },
  kidney:   { shell: 'bean', sc: '#99f6e4', so: 0.4, core: 'orb', cols: ['#2dd4bf', '#c4b5fd', '#ffffff'], ring: '#2dd4bf', boom: ['#2dd4bf', '#ddd6fe'], mis: ['#7c3aed', '#2dd4bf'], drop: '#2dd4bf', bub: '#99f6e4' },
  cave:     { shell: 'dodeca', sc: '#fdba74', so: 0.3, core: 'gem', cols: ['#fb923c', '#fde047', '#f97316'], ring: '#fb923c', boom: ['#f97316', '#fbbf24'], mis: ['#78350f', '#fb923c'], drop: '#fb923c', bub: '#fdba74' },
  lung:     { shell: 'bubble', sc: '#fbcfe8', so: 0.45, core: 'orb', cols: ['#f472b6', '#ffffff', '#38bdf8'], ring: '#ffffff', boom: ['#f9a8d4', '#ffffff'], mis: ['#ec4899', '#ffffff'], drop: '#ec4899', bub: '#fce7f3' },
  heart:    { shell: 'heart', sc: '#fb7185', so: 0.55, core: 'orb', cols: ['#ffffff', '#fecdd3', '#fde047'], ring: '#fecdd3', boom: ['#e11d48', '#fecdd3'], mis: ['#e11d48', '#ffffff'], drop: '#be123c', bub: '#fecdd3' },
  acid:     { shell: 'drop', sc: '#d9f99d', so: 0.5, core: 'tetra', cols: ['#a3e635', '#facc15', '#14532d'], ring: '#facc15', boom: ['#a3e635', '#fef08a'], mis: ['#4d7c0f', '#facc15'], drop: '#bef264', bub: '#ecfccb' },
  brain:    { shell: 'ico', sc: '#f5d0fe', so: 0.4, core: 'knot', cols: ['#e879f9', '#ffffff', '#a855f7'], ring: '#f0abfc', boom: ['#e879f9', '#ffffff'], mis: ['#a855f7', '#f0abfc'], drop: '#e879f9', bub: '#f5d0fe' },
  space:    { shell: 'capsid', sc: '#93c5fd', so: 0.32, core: 'orb', cols: ['#818cf8', '#38bdf8', '#f8fafc'], ring: '#38bdf8', boom: ['#818cf8', '#f8fafc'], mis: ['#334155', '#38bdf8'], drop: '#818cf8', bub: '#c7d2fe' },
};
export const themeFx = key => THEME_FX[key] || THEME_FX.cytosol;
// 인스턴스로 한 번에 그릴 캡슐 부품
export function themedBoxParts(key) {
  const T = themeFx(key);
  const shellGeo = SHELLS[T.shell](), coreGeo = CORES[T.core]();
  const shellMat = new THREE.MeshPhysicalMaterial({ color: T.sc, transparent: true, opacity: T.so, roughness: 0.08, clearcoat: 1, depthWrite: false, flatShading: /octa|dodeca|crystal|capsid|crate/.test(T.shell), side: THREE.DoubleSide });
  const coreMat = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0.55, roughness: 0.3, flatShading: true });
  const ringGeo = new THREE.TorusGeometry(0.62, 0.05, 6, 24);
  const ringMat = new THREE.MeshBasicMaterial({ color: T.ring });
  // 물음표 대신 단순한 표시: 캡슐 위 작은 빛 (윤곽선)
  const edge = /octa|dodeca|crystal|capsid|crate|ico/.test(T.shell) ? new THREE.EdgesGeometry(shellGeo) : null;
  return { T, shellGeo, shellMat, coreGeo, coreMat, ringGeo, ringMat, edge };
}

// 테마 투사체
export function makeThemedMissile(key) {
  const T = themeFx(key);
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 1.1, 4, 10), new THREE.MeshStandardMaterial({ color: T.mis[0], emissive: T.mis[0], emissiveIntensity: 0.45, roughness: 0.35 }));
  body.rotation.x = Math.PI / 2; g.add(body);
  const wm = new THREE.MeshStandardMaterial({ color: T.mis[1], emissive: T.mis[1], emissiveIntensity: 0.5 });
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.7, 6), wm);
  for (const s of [-1, 1]) { const a = arm.clone(); a.position.set(s * 0.25, 0, -0.55); a.rotation.z = s * 0.7; g.add(a); }
  // 꼬리 빛
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.0, 8, 1, true), new THREE.MeshBasicMaterial({ color: T.mis[1], transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false }));
  tail.rotation.x = -Math.PI / 2; tail.position.z = -1.2; g.add(tail);
  return g;
}
export function makeThemedBubble(key) {
  const T = themeFx(key);
  return new THREE.Mesh(new THREE.SphereGeometry(1.25, 20, 14), new THREE.MeshPhysicalMaterial({ color: T.bub, transparent: true, opacity: 0.45, roughness: 0.05, clearcoat: 1, depthWrite: false }));
}
// 떨어뜨리는 미끄럼 조각: 납작한 웅덩이 + 테마 색 조각
export function makeThemedPeel(key) {
  const T = themeFx(key);
  const g = new THREE.Group();
  const pool = new THREE.Mesh(new THREE.CircleGeometry(0.95, 20), new THREE.MeshStandardMaterial({ color: T.drop, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.75, polygonOffset: true, polygonOffsetFactor: -3 }));
  pool.rotation.x = -Math.PI / 2; pool.position.y = 0.03; pool.scale.set(1, 1.3, 1); g.add(pool);
  const m = new THREE.MeshStandardMaterial({ color: T.drop, roughness: 0.5, side: THREE.DoubleSide, emissive: T.drop, emissiveIntensity: 0.2 });
  for (let k = 0; k < 4; k++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2.5), m); p.scale.set(0.45, 0.5, 1.0); p.rotation.y = k * Math.PI / 2; p.rotation.x = 0.9; p.position.y = 0.15; g.add(p); }
  return g;
}
