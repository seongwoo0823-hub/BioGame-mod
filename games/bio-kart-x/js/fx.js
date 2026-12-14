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
