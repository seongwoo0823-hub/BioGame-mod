// 효과: 카툰 입자 · 충격파 · 부스터 불꽃 · 리본 궤적 · 속도선 · 타이어 자국 · 아이템 모양
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { instance } from './assets.js';
import { toonMat, lineMat } from './toon.js';

const keep = o => { o.userData.cached = true; return o; };
// 화면에 그대로 내보낼 색 (sRGB)
const _c = new THREE.Color();
const srgb = c => { _c.set(c).convertLinearToSRGB(); return _c; };

// ---------- 카툰 그림 모음 (4×4 칸)
export const T = { DOT: 0, PUFF: 1, STAR: 2, STREAK: 3, RING: 4, TWINKLE: 5, BOLT: 6, PAPER: 7, FLAME: 8, BUBBLE: 9, POW: 10, HEX: 11, GLOW: 12, DROP: 13, SMOKE: 14, CROSS: 15 };
let atlas = null;
function getAtlas() {
  if (atlas) return atlas;
  const N = 128, c = document.createElement('canvas'); c.width = c.height = N * 4;
  const g = c.getContext('2d');
  const at = (k, f) => { g.save(); g.translate((k % 4) * N + N / 2, Math.floor(k / 4) * N + N / 2); g.beginPath(); g.rect(-N / 2, -N / 2, N, N); g.clip(); f(); g.restore(); };
  const star = (n, r1, r2, rot = -Math.PI / 2) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const r = i % 2 ? r2 : r1, a = rot + i * Math.PI / n; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); };
  // 흰색 = 입자 색, 회색 = 그늘, 진한 색 = 테두리 (R 채널: 밝기, 알파: 모양)
  const paint = (path, lw = 7) => { g.lineJoin = 'round'; path(); g.fillStyle = '#fff'; g.fill(); if (lw) { g.lineWidth = lw; g.strokeStyle = '#3c3c3c'; path(); g.stroke(); } };
  const rad = (r, stops) => { const q = g.createRadialGradient(0, 0, 0, 0, 0, r); stops.forEach(([a, b]) => q.addColorStop(a, `rgba(255,255,255,${b})`)); g.fillStyle = q; g.fillRect(-64, -64, 128, 128); };
  at(T.DOT, () => { g.beginPath(); g.arc(0, 0, 50, 0, 7); g.fillStyle = '#fff'; g.fill(); });
  const cloud = lw => { const L = [[-20, 10, 28], [18, 12, 30], [-4, -14, 32], [26, -8, 22], [-28, -10, 21]];
    if (lw) { g.fillStyle = '#7d7d7d'; for (const [x, y, r] of L) { g.beginPath(); g.arc(x, y, r + lw, 0, 7); g.fill(); } }
    g.fillStyle = '#c9c9c9'; for (const [x, y, r] of L) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    g.fillStyle = '#fff'; for (const [x, y, r] of L) { g.beginPath(); g.arc(x - 3, y - 6, r * 0.86, 0, 7); g.fill(); } };
  at(T.PUFF, () => cloud(4)); at(T.SMOKE, () => cloud(0));
  at(T.STAR, () => paint(() => star(5, 50, 25), 8));
  at(T.STREAK, () => { const q = g.createLinearGradient(-60, 0, 60, 0); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(0.75, 'rgba(255,255,255,1)'); q.addColorStop(1, 'rgba(255,255,255,1)'); g.fillStyle = q; g.beginPath(); g.moveTo(-60, 0); g.quadraticCurveTo(30, -20, 58, 0); g.quadraticCurveTo(30, 20, -60, 0); g.fill(); });
  at(T.RING, () => { g.lineWidth = 11; g.strokeStyle = '#fff'; g.beginPath(); g.arc(0, 0, 52, 0, 7); g.stroke(); });
  at(T.TWINKLE, () => { g.fillStyle = '#fff'; star(4, 60, 11); g.fill(); });
  at(T.BOLT, () => paint(() => { g.beginPath(); [[8, -56], [-26, 8], [-4, 8], [-12, 56], [28, -12], [6, -12], [22, -56]].forEach(p => g.lineTo(...p)); g.closePath(); }, 7));
  at(T.PAPER, () => { g.fillStyle = '#fff'; g.fillRect(-34, -20, 68, 40); g.fillStyle = '#cfcfcf'; g.fillRect(-34, 4, 68, 16); });
  at(T.FLAME, () => { const p = k => { g.beginPath(); g.moveTo(0, -56 * k); g.bezierCurveTo(14 * k, -20 * k, 44 * k, -4 * k, 34 * k, 26 * k); g.bezierCurveTo(24 * k, 54 * k, -24 * k, 54 * k, -34 * k, 26 * k); g.bezierCurveTo(-42 * k, 0, -16 * k, -14 * k, 0, -56 * k); }; p(1); g.fillStyle = '#c4c4c4'; g.fill(); g.translate(0, 9); p(0.68); g.fillStyle = '#fff'; g.fill(); });
  at(T.BUBBLE, () => { g.beginPath(); g.arc(0, 0, 50, 0, 7); g.fillStyle = 'rgba(255,255,255,.25)'; g.fill(); g.lineWidth = 7; g.strokeStyle = '#fff'; g.stroke(); g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, 33, 3.5, 4.6); g.stroke(); });
  at(T.POW, () => paint(() => { g.beginPath(); for (let i = 0; i < 22; i++) { const r = i % 2 ? 32 : 46 + (i * 7 % 5) * 3, a = i * Math.PI / 11; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); }, 6));
  at(T.HEX, () => paint(() => star(3, 52, 45, 0), 7));
  at(T.GLOW, () => rad(62, [[0, 1], [0.25, 0.65], [0.6, 0.18], [1, 0]]));
  at(T.DROP, () => paint(() => { g.beginPath(); g.arc(0, 12, 34, -0.5, Math.PI + 0.5); g.quadraticCurveTo(-14, -26, 0, -54); g.quadraticCurveTo(14, -26, 30, -4); g.closePath(); }, 6));
  at(T.CROSS, () => paint(() => { g.beginPath(); [[-14, -48], [14, -48], [14, -14], [48, -14], [48, 14], [14, 14], [14, 48], [-14, 48], [-14, 14], [-48, 14], [-48, -14], [-14, -14]].forEach(p => g.lineTo(...p)); g.closePath(); }, 7));
  atlas = new THREE.CanvasTexture(c); atlas.flipY = false; atlas.generateMipmaps = true; atlas.minFilter = THREE.LinearMipmapLinearFilter; keep(atlas);
  return atlas;
}
const PREMUL = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };

// ---------- 입자: 화면을 보는 네모 그림을 한 번에 그림 (보통 그림 + 빛 그림을 같이)
//  o: { tile, add(0~1 빛), rot, vr(회전 속도), grow(커지는 배수), drag, stretch(진행 방향으로 늘림) }
export class Particles {
  constructor(max = 1200) {
    this.max = max; this.head = 0; this.live = 0;
    const g = this.geo = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const A = (n, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * k), k).setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a.array; };
    this.oP = A('iP', 3); this.oC = A('iC', 4); this.oA = A('iA', 4); this.oV = A('iV', 3);
    const F = k => new Float32Array(max * k);
    this.pos = F(3); this.vel = F(3); this.col = F(3); this.life = F(1); this.life0 = F(1); this.grav = F(1); this.size = F(1); this.grow = F(1); this.rot = F(1); this.vr = F(1); this.drag = F(1); this.st = F(1); this.tile = F(1); this.add = F(1); this.al = F(1);
    const m = new THREE.ShaderMaterial({
      ...PREMUL, uniforms: { map: { value: getAtlas() } },
      vertexShader: `attribute vec3 iP; attribute vec4 iC; attribute vec4 iA; attribute vec3 iV; varying vec4 vC; varying vec2 vU; varying float vAdd;
        void main(){ vC = iC; vec4 mv = viewMatrix * vec4(iP, 1.); vec2 q = position.xy; float s = min(iA.x, -mv.z * .42), tl = floor(iA.z + .5);
          vec2 off;
          if (iA.w > .001) { vec2 v = (viewMatrix * vec4(iV, 0.)).xy; float l = length(v); vec2 d = l > .001 ? v / l : vec2(1., 0.); off = d * q.x * s * (1. + iA.w * l) + vec2(-d.y, d.x) * q.y * s; }
          else { float c = cos(iA.y), n = sin(iA.y); off = vec2(c * q.x - n * q.y, n * q.x + c * q.y) * s; }
          mv.xy += off; vAdd = clamp((iA.z - tl) / .44, 0., 1.);
          vU = (vec2(mod(tl, 4.), floor(tl / 4.)) + vec2(q.x + .5, .5 - q.y)) / 4.;
          // 카메라 바로 앞은 흐리게, 깊이는 살짝 앞으로 (바닥에 잘린 자국이 안 보이게)
          vC.a *= smoothstep(1.4, 5., -mv.z);
          gl_Position = projectionMatrix * mv;
          vec4 n = projectionMatrix * (mv + vec4(0., 0., min(s * .6, -mv.z * .4), 0.)); gl_Position.z = n.z / n.w * gl_Position.w; }`,
      fragmentShader: `uniform sampler2D map; varying vec4 vC; varying vec2 vU; varying float vAdd;
        void main(){ vec4 t = texture2D(map, vU); if (t.a < .01) discard; float a = t.a * vC.a; vec3 sh = mix(vC.rgb * vec3(.36,.30,.46), vC.rgb, smoothstep(.2,1.,t.r)); gl_FragColor = vec4(sh * a, a * (1. - vAdd * 1.12)); }`,
    });
    this.points = new THREE.Mesh(g, m); this.points.frustumCulled = false; this.points.renderOrder = 6; g.instanceCount = 0;
  }
  emit(x, y, z, vx, vy, vz, color, size, life, grav = 0, o) {
    const i = this.head; this.head = (this.head + 1) % this.max;
    const P = this.pos, V = this.vel, C = this.col, j = i * 3;
    P[j] = x; P[j + 1] = y; P[j + 2] = z; V[j] = vx; V[j + 1] = vy; V[j + 2] = vz;
    const c = srgb(color); C[j] = c.r; C[j + 1] = c.g; C[j + 2] = c.b;
    this.size[i] = size; this.life[i] = this.life0[i] = life; this.grav[i] = grav; o = o || {};
    this.tile[i] = o.tile ?? T.GLOW; this.add[i] = o.add ?? (o.tile == null ? 1 : 0); this.rot[i] = o.rot ?? 0; this.vr[i] = o.vr ?? 0; this.grow[i] = o.grow ?? 1; this.drag[i] = o.drag ?? 0; this.st[i] = o.stretch ?? 0; this.al[i] = o.alpha ?? 1;
  }
  burst(p, color, n = 20, speed = 6, size = 0.6, life = 0.7, o = {}) {
    for (let k = 0; k < n; k++) {
      const a = Math.random() * 6.283, b = Math.random() * 2.2 - 0.6, v = speed * (0.4 + Math.random() * 0.6);
      this.emit(p.x, p.y + (o.up ?? 0.6), p.z, Math.cos(a) * Math.cos(b) * v, Math.sin(b) * v + speed * (o.lift ?? 0.25), Math.sin(a) * Math.cos(b) * v, Array.isArray(color) ? color[k % color.length] : color, size * (0.7 + Math.random() * 0.6), life * (0.6 + Math.random() * 0.6), o.grav ?? 9, { rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 10, ...o });
    }
  }
  // 한 자리에서 커지며 사라지는 그림
  pop(p, tile, color, size, life = 0.35, o = {}) { this.emit(p.x, p.y + (o.up ?? 0.9), p.z, 0, o.vy ?? 0, 0, color, size, life, 0, { tile, grow: 1.6, rot: (Math.random() - 0.5) * 0.6, ...o }); }
  update(dt) {
    let n = 0; const P = this.pos, V = this.vel, C = this.col;
    for (let i = 0; i < this.max; i++) {
      if (this.life[i] <= 0) continue;
      if ((this.life[i] -= dt) <= 0) continue;
      const j = i * 3, k = this.life[i] / this.life0[i], dr = this.drag[i] ? Math.exp(-this.drag[i] * dt) : 1;
      V[j] *= dr; V[j + 1] = V[j + 1] * dr - this.grav[i] * dt; V[j + 2] *= dr;
      P[j] += V[j] * dt; P[j + 1] += V[j + 1] * dt; P[j + 2] += V[j + 2] * dt; this.rot[i] += this.vr[i] * dt;
      const a = n * 3, b = n * 4, u = 1 - k;
      this.oP[a] = P[j]; this.oP[a + 1] = P[j + 1]; this.oP[a + 2] = P[j + 2]; this.oV[a] = V[j]; this.oV[a + 1] = V[j + 1]; this.oV[a + 2] = V[j + 2];
      this.oC[b] = C[j]; this.oC[b + 1] = C[j + 1]; this.oC[b + 2] = C[j + 2]; this.oC[b + 3] = Math.min(1, k * 2.4) * this.al[i];
      this.oA[b] = this.size[i] * (1 + (this.grow[i] - 1) * (1 - (1 - u) * (1 - u))) * Math.min(1, u * 9 + 0.45); this.oA[b + 1] = this.rot[i]; this.oA[b + 2] = this.tile[i] + this.add[i] * 0.44; this.oA[b + 3] = this.st[i];
      n++;
    }
    this.geo.instanceCount = n; this.points.visible = n > 0;
    for (const k of ['iP', 'iC', 'iA', 'iV']) { const a = this.geo.attributes[k]; a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; }
  }
}

// ---------- 바닥 충격파 고리
const waveGeo = keep(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2));
export class Waves {
  constructor(n = 12) {
    this.g = new THREE.Group(); this.list = []; this.i = 0;
    for (let k = 0; k < n; k++) {
      const m = new THREE.Mesh(waveGeo, new THREE.ShaderMaterial({ ...PREMUL, side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color() }, k: { value: 0 } },
        vertexShader: 'varying vec2 vU; void main(){ vU = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
        fragmentShader: `varying vec2 vU; uniform vec3 c; uniform float k; void main(){ float r = length(vU); float w = mix(.42, .05, k); float o = smoothstep(1., .96, r) * smoothstep(1. - w - .04, 1. - w, r); float s = .6 + .4 * step(.0, sin(atan(vU.y, vU.x) * 14. + r * 6.)); float a = o * (1. - k * k) + smoothstep(1., 0., r) * .25 * (1. - k); gl_FragColor = vec4(mix(c, vec3(1.), o * .45 * s) * a, a * .35); }` }));
      m.visible = false; m.renderOrder = 4; this.g.add(m); this.list.push({ m, t: 0, d: 1, s: 1 });
    }
  }
  add(p, quat, color, size = 7, dur = 0.45, up = 0.08) {
    const w = this.list[this.i = (this.i + 1) % this.list.length]; w.t = 0; w.d = dur; w.s = size; w.m.visible = true;
    w.m.position.copy(p); if (quat) w.m.quaternion.copy(quat); w.m.position.add(new THREE.Vector3(0, up, 0).applyQuaternion(w.m.quaternion)); w.m.material.uniforms.c.value.copy(srgb(color));
  }
  update(dt) { for (const w of this.list) if (w.m.visible) { w.t += dt; const k = w.t / w.d; if (k >= 1) { w.m.visible = false; continue; } w.m.scale.setScalar(w.s * (0.15 + 0.85 * (1 - (1 - k) ** 3))); w.m.material.uniforms.k.value = k; } }
}

// ---------- 타이어 자국 (넓고 진하게, 서서히 흐려짐)
export class Skids {
  constructor(max = 1200) {
    this.max = max; this.i = 0;
    const g = new THREE.BufferGeometry(); this.p = new Float32Array(max * 12); this.c = new Float32Array(max * 16);
    const idx = []; for (let k = 0; k < max; k++) { const a = k * 4; idx.push(a, a + 1, a + 2, a, a + 2, a + 3); }
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(this.c, 4).setUsage(THREE.DynamicDrawUsage)); g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, side: THREE.DoubleSide }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 1; this.geo = g; this.col = new THREE.Color('#2a2438');
  }
  add(a0, a1, b0, b1, a = 0.55, color) {
    const n = this.i, o = n * 12, q = n * 16; this.i = (this.i + 1) % this.max; const P = this.p, c = color || this.col;
    [a0, a1, b1, b0].forEach((v, k) => { P[o + k * 3] = v.x; P[o + k * 3 + 1] = v.y; P[o + k * 3 + 2] = v.z; const e = q + k * 4; this.c[e] = c.r; this.c[e + 1] = c.g; this.c[e + 2] = c.b; this.c[e + 3] = a; });
    // 앞쪽(오래된) 자국은 조금씩 투명하게
    for (let k = 1; k <= 60; k += 1) { const m = (n + k * 7) % this.max, e = m * 16; for (let j = 3; j < 16; j += 4) this.c[e + j] *= 0.985; }
    this.geo.attributes.position.needsUpdate = this.geo.attributes.color.needsUpdate = true;
  }
  clear() { this.p.fill(0); this.geo.attributes.position.needsUpdate = true; }
}

// ---------- 부스터 불꽃: 겹겹이 색 띠가 흐르는 카툰 불꽃
const flameGeoFor = pts => {
  const base = new THREE.LatheGeometry([[0.12, 0], [0.2, 0.08], [0.225, 0.2], [0.2, 0.42], [0.13, 0.72], [0.05, 0.93], [0, 1]].map(([x, y]) => new THREE.Vector2(x, y)), 14); base.rotateX(-Math.PI / 2);
  const gs = pts.map(p => { const g = base.clone(); const n = g.attributes.position.count, o = new Float32Array(n * 3); for (let i = 0; i < n; i++) { o[i * 3] = p.x; o[i * 3 + 1] = p.y; o[i * 3 + 2] = p.z; } g.setAttribute('org', new THREE.BufferAttribute(o, 3)); return g; });
  return gs.length > 1 ? mergeGeometries(gs) : gs[0];
};
export const FLAME = { mini: ['#ffb01f', '#ff5a1f'], nitro: ['#3fc0ff', '#2f5bff'], exceed: ['#ff5fe0', '#8a2fff'], draft: ['#d8f4ff', '#9ad8ff'] };
export function makeFlames(vis) {
  const pts = vis.flames.length ? vis.flames : [new THREE.Vector3(0, 0.6, -1.2)];
  const m = new THREE.ShaderMaterial({ ...PREMUL, side: THREE.DoubleSide, uniforms: { k: { value: 0 }, w: { value: 1 }, t: { value: 0 }, a: { value: new THREE.Color() }, b: { value: new THREE.Color() } },
    vertexShader: `attribute vec3 org; uniform float k, t, w; varying float vZ; varying vec3 vN; varying vec3 vP; varying float vA;
      void main(){ float z = -position.z; vZ = z; float wob = 1. + .16 * sin(z * 11. - t * 46. + org.x * 9.) * z + .08 * sin(t * 71. + org.x * 5.);
        vec3 p = org + vec3(position.xy * w * wob * (.7 + .5 * k), position.z * k * (2.1 + .22 * sin(t * 53. + org.x * 7.)));
        p.x += sin(z * 7. - t * 31.) * .05 * z * k; vA = atan(position.y, position.x);
        vec4 mv = modelViewMatrix * vec4(p, 1.); vN = normalize(normalMatrix * normal); vP = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float t, k; uniform vec3 a, b; varying float vZ, vA; varying vec3 vN, vP;
      void main(){ float f = abs(dot(normalize(vN), vP)); float n = sin(vZ * 16. - t * 40. + sin(vA * 3. + t * 9.) * 1.2) * .10; float h = f * (1.15 - vZ) + n;
        vec3 c = h > .62 ? vec3(1.) : h > .40 ? mix(a, vec3(1.), .55) : h > .18 ? a : b; float al = smoothstep(.02, .10, h + .06) * (1. - smoothstep(.8, 1., vZ) * .8); gl_FragColor = vec4(c * al, al * .45); }` });
  const mesh = new THREE.Mesh(flameGeoFor(pts), m); mesh.visible = false; mesh.frustumCulled = false; mesh.renderOrder = 5; vis.root.add(mesh);
  let cur = 0, last = '';
  return { mesh, pts, set(k, t, kind = 'nitro', dt = 0.016) {
    cur += (k - cur) * Math.min(1, dt * (k > cur ? 26 : 9)); mesh.visible = cur > 0.03; if (!mesh.visible) return;
    if (kind && kind !== last && k > 0) { last = kind; const [a, b] = kind === 'nitro' && vis.flameCol || FLAME[kind]; m.uniforms.a.value.copy(srgb(a)); m.uniforms.b.value.copy(srgb(b)); }
    m.uniforms.k.value = cur; m.uniforms.t.value = t; m.uniforms.w.value = kind === 'exceed' ? 1.5 : kind === 'nitro' ? 1.3 : 1.05;
  } };
}

// ---------- 리본 궤적 (부스터·드리프트 때 뒤에 길게 남는 빛줄기)
export class Trails {
  constructor(max = 16, seg = 20) {
    this.max = max; this.seg = seg; this.list = []; const n = max * seg * 2;
    const g = this.geo = new THREE.BufferGeometry(); this.p = new Float32Array(n * 3); this.c = new Float32Array(n * 4);
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(this.c, 4).setUsage(THREE.DynamicDrawUsage));
    const u = new Float32Array(n); for (let i = 0; i < n; i++) u[i] = i % 2 ? 1 : -1; g.setAttribute('side', new THREE.BufferAttribute(u, 1));
    const idx = []; for (let r = 0; r < max; r++) for (let k = 0; k < seg - 1; k++) { const a = (r * seg + k) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...PREMUL, side: THREE.DoubleSide,
      vertexShader: 'attribute vec4 color; attribute float side; varying vec4 vC; varying float vS; void main(){ vC = color; vS = side; gl_Position = projectionMatrix * viewMatrix * vec4(position,1.); }',
      fragmentShader: 'varying vec4 vC; varying float vS; void main(){ float e = 1. - abs(vS); vec3 c = mix(vC.rgb, vec3(1.), smoothstep(.45,.7,e)); float a = vC.a * smoothstep(0.,.25,e); gl_FragColor = vec4(c * a, a * .3); }' }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 5;
  }
  get() { if (this.list.length >= this.max) return null; const t = { id: this.list.length, h: [] }; this.list.push(t); return t; }
  // on = 새 점을 더할지, w = 반폭
  push(t, p, R, on, color, w, dt) {
    if (!t) return; const h = t.h;
    for (const q of h) q.a -= dt * 2.6; while (h.length && h[h.length - 1].a <= 0) h.pop();
    if (on) { const c = srgb(color); if (h.length && h[0].d2 !== undefined && h[0].x.distanceToSquared(p) > 100) h.length = 0; const q = h.length > 1 && h[1].x.distanceToSquared(p) < 0.8 ? h[0] : (h.unshift({}), h[0]); q.x = (q.x || new THREE.Vector3()).copy(p); q.r = (q.r || new THREE.Vector3()).copy(R); q.a = 1; q.c = [c.r, c.g, c.b]; q.w = w; q.d2 = 1; if (h.length > this.seg) h.length = this.seg; }
    t.dirty = h.length > 0 || t.dirty;
  }
  update() {
    let any = false;
    for (const t of this.list) {
      if (!t.dirty) continue; any = true; const h = t.h, S = this.seg;
      for (let k = 0; k < S; k++) { const q = h[Math.min(k, h.length - 1)], b = (t.id * S + k) * 2; for (let s = 0; s < 2; s++) { const i = (b + s) * 3, j = (b + s) * 4; if (!q) { this.c[j + 3] = 0; continue; } const w = q.w * Math.sqrt(Math.max(0, q.a)) * (s ? 1 : -1); this.p[i] = q.x.x + q.r.x * w; this.p[i + 1] = q.x.y + q.r.y * w; this.p[i + 2] = q.x.z + q.r.z * w; this.c[j] = q.c[0]; this.c[j + 1] = q.c[1]; this.c[j + 2] = q.c[2]; this.c[j + 3] = k >= h.length ? 0 : Math.max(0, q.a) * 0.85; } }
      if (!h.length) t.dirty = false;
    }
    if (any) this.geo.attributes.position.needsUpdate = this.geo.attributes.color.needsUpdate = true;
  }
}

// ---------- 속도선 (카메라 앞을 스쳐 지나가는 흰 줄)
export function makeSpeedLines(n = 70) {
  const p = [], s = [], idx = [];
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = 3.2 + Math.random() * 5.5, x = Math.cos(a) * r, y = Math.sin(a) * r * 0.72, sd = Math.random(), sp = 0.7 + Math.random() * 0.7; for (let k = 0; k < 4; k++) { p.push(x, y, 0); s.push(sd, sp, k); } const b = i * 4; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('sd', new THREE.Float32BufferAttribute(s, 3)); g.setIndex(idx);
  const m = new THREE.ShaderMaterial({ ...PREMUL, depthTest: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, k: { value: 0 }, c: { value: new THREE.Color(1, 1, 1) } },
    vertexShader: `attribute vec3 sd; uniform float t, k; varying float vA; void main(){ float u = fract(sd.x + t * sd.y * 1.6); float z = mix(-60., -2., u); float e = step(1.5, sd.z); float o = mod(sd.z, 2.) * 2. - 1.; vec2 d = normalize(position.xy);
      vec3 q = vec3(position.xy + vec2(-d.y, d.x) * o * .022, z - e * (3. + 7. * k)); vA = (1. - e) * smoothstep(0., .3, u) * k; gl_Position = projectionMatrix * vec4(q, 1.); }`,
    fragmentShader: 'uniform vec3 c; varying float vA; void main(){ gl_FragColor = vec4(c * vA * .8, vA * .35); }' });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 20; mesh.visible = false;
  return { mesh, set(k, t, col) { const u = m.uniforms; u.k.value += (k - u.k.value) * 0.12; u.t.value = t; if (col) u.c.value.copy(srgb(col)); mesh.visible = u.k.value > 0.02; } };
}

// ---------- 그림자 (둥근 얼룩)
let shadowTex = null;
export function makeShadow() {
  if (!shadowTex) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 14, 32, 32, 31); gr.addColorStop(0, 'rgba(24,16,50,0.5)'); gr.addColorStop(1, 'rgba(24,16,50,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    shadowTex = keep(new THREE.CanvasTexture(c)); shadowTex.colorSpace = THREE.SRGBColorSpace;
  }
  const mt = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }); mt.name = 'kartshadow';
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 3.3), mt); m.rotation.x = -Math.PI / 2; m.renderOrder = 1;
  return m;
}

// ---------- 카툰 모양 만들기: [기하, 색, 종류(0 무광 · .5 광택 · 1 금속)]
function toonGeo(list) {
  return mergeGeometries(list.map(([g0, color, kind = 0.5]) => { const g = g0.index ? g0 : g0; const n = g.attributes.position.count, c = new THREE.Color(color), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('kind', new THREE.BufferAttribute(new Float32Array(n).fill(kind), 1)); g.deleteAttribute('uv'); if (!g.index) g.setIndex([...Array(n).keys()]); return g; }));
}
function toonMesh(list, line = 0.02) { const g = toonGeo(list), m = new THREE.Mesh(g, toonMat()); if (line) m.add(new THREE.Mesh(g, lineMat(line))); return m; }
const lat = (pts, n = 20) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n);
const sph = (r, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => new THREE.SphereGeometry(r, 16, 12).scale(sx, sy, sz).translate(x, y, z);
const starGeo = (r1, r2, d) => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? r2 : r1, a = Math.PI / 2 + i * Math.PI / 5; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }).center(); };

// 맞았을 때 머리 위를 도는 별
export function makeDizzy() {
  const g = new THREE.Group(), a = toonGeo([[starGeo(0.2, 0.1, 0.06), '#ffd21f']]);
  for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(a, toonMat()); m.add(new THREE.Mesh(a, lineMat(0.018))); g.add(m); }
  g.position.y = 2.35;
  g.userData.tick = t => g.children.forEach((m, k) => { const q = t * 6 + k * Math.PI / 2; m.position.set(Math.cos(q) * 0.72, Math.sin(q * 2) * 0.08, Math.sin(q) * 0.72); m.rotation.y = -q * 1.5; });
  return g;
}

// ---------- 껍질 효과 (실드 · 버블 · 익시드 기운): 가장자리가 밝은 카툰 막
const shellGeo = keep(new THREE.SphereGeometry(1, 32, 22));
function shell(kind, c1, c2) {
  const m = new THREE.ShaderMaterial({ ...PREMUL, defines: { ['K_' + kind]: 1 }, uniforms: { t: { value: 0 }, k: { value: 1 }, a: { value: srgb(c1).clone() }, b: { value: srgb(c2).clone() } },
    vertexShader: `uniform float t; varying vec3 vN, vP, vO; void main(){ vO = normalize(position); vec3 p = position;
      #ifdef K_BUBBLE
      p *= 1. + .035 * sin(t * 6. + p.y * 5.) + .025 * sin(t * 8. + p.x * 6.);
      #endif
      #ifdef K_AURA
      p.z -= max(0., -p.z) * (.55 + .2 * sin(t * 20. + p.y * 6.)); p *= 1. + .05 * sin(t * 24. + p.y * 9. + p.x * 7.);
      #endif
      vec4 mv = modelViewMatrix * vec4(p, 1.); vN = normalize(normalMatrix * normal); vP = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float t, k; uniform vec3 a, b; varying vec3 vN, vP, vO;
      void main(){ float f = 1. - abs(dot(normalize(vN), vP)); vec3 c = a; float al = 0., g = .5;
      #ifdef K_SHIELD
        vec2 u = vec2(atan(vO.x, vO.z) * 3.2, vO.y * 4.2); u.x += .5 * mod(floor(u.y), 2.); vec2 q = abs(fract(u) - .5); float hx = smoothstep(.40, .47, max(q.x, q.y));
        float w = smoothstep(.12, .0, abs(fract(vO.y * .5 - t * .7) - .5)); al = smoothstep(.55, .85, f) * .85 + hx * (.16 + .5 * w) + .07; c = mix(a, b, smoothstep(.6, .95, f)); g = .35;
      #endif
      #ifdef K_BUBBLE
        float s = smoothstep(.86, .90, dot(normalize(vN), normalize(vec3(-.45, .6, .65)))); al = smoothstep(.45, .92, f) * .8 + .14 + s * .85; c = mix(a, b, .5 + .5 * sin(vO.y * 5. + t * 2. + f * 6.)); c = mix(c, vec3(1.), s); g = .75;
      #endif
      #ifdef K_AURA
        float n = sin(vO.y * 9. + sin(vO.x * 8. + t * 9.) * 1.6 - vO.z * 7. - t * 22.); float e = smoothstep(.42, .75, f + n * .16); al = e * .85; c = mix(a, b, smoothstep(.0, .5, n)); c = mix(c, vec3(1.), smoothstep(.88, .96, f + n * .1)); g = .2;
      #endif
        al *= k; gl_FragColor = vec4(c * al, al * g); }` });
  const o = new THREE.Mesh(shellGeo, m); o.renderOrder = 5; o.castShadow = false;
  o.userData.tick = (t, k = 1) => { m.uniforms.t.value = t; m.uniforms.k.value = k; };
  return o;
}
export function makeShield() { const s = shell('SHIELD', '#4fd8ff', '#ffffff'); s.scale.set(1.65, 1.5, 1.95); s.position.y = 0.85; return s; }
export function makeExceedAura() {
  const g = new THREE.Group(), a = shell('AURA', '#ff4fd8', '#ffd83f'); a.scale.set(1.45, 1.2, 1.9); a.position.y = 0.75; g.add(a);
  g.userData.tick = t => a.userData.tick(t, 0.8 + 0.2 * Math.sin(t * 18));
  return g;
}
export function makeThemedBubble(key) { const T = themeFx(key), g = new THREE.Group(), b = shell('BUBBLE', T.bub, '#ff9fe0'); b.scale.setScalar(1.55); g.add(b); g.userData.tick = t => b.userData.tick(t); return g; }

// ---------- 번개 (신경 쇼크)
export function makeBolt(p, U) {
  const pts = [], n = 9, R1 = new THREE.Vector3(1, 0, 0.3).normalize(), R2 = new THREE.Vector3(-0.3, 0, 1).normalize(), v = [], idx = [];
  for (let i = 0; i <= n; i++) { const h = 26 * (1 - i / n), j = i === n ? 0 : 1.6; pts.push(p.clone().addScaledVector(U, h).addScaledVector(R1, (Math.random() - 0.5) * 2 * j).addScaledVector(R2, (Math.random() - 0.5) * 2 * j)); }
  for (const R of [R1, R2]) for (let i = 0; i <= n; i++) { const w = 0.55 * (0.45 + 0.55 * (1 - i / n)), b = v.length / 4; for (const s of [-1, 1]) { const q = pts[i].clone().addScaledVector(R, w * s); v.push(q.x, q.y, q.z, s); } if (i < n) idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
  const g = new THREE.BufferGeometry(), P = [], S = []; for (let i = 0; i < v.length; i += 4) { P.push(v[i], v[i + 1], v[i + 2]); S.push(v[i + 3]); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('s', new THREE.Float32BufferAttribute(S, 1)); g.setIndex(idx);
  const m = new THREE.ShaderMaterial({ ...PREMUL, side: THREE.DoubleSide, uniforms: { k: { value: 1 } }, vertexShader: 'attribute float s; varying float v; void main(){ v = s; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }', fragmentShader: 'varying float v; uniform float k; void main(){ float e = 1. - abs(v); vec3 c = e > .5 ? vec3(1.) : e > .2 ? vec3(1.,.9,.25) : vec3(.55,.3,1.); float a = smoothstep(0.,.1,e) * k; gl_FragColor = vec4(c * a, a * .4); }' });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 7; o.userData.t = 0;
  o.userData.tick = dt => { o.userData.t += dt; const t = o.userData.t; m.uniforms.k.value = t < 0.08 ? 1 : t < 0.12 ? 0.25 : Math.max(0, 1 - (t - 0.12) / 0.3); return t < 0.42; };
  return o;
}

let mineSrc = null;
export async function makeMine() { if (!mineSrc) mineSrc = await instance('props/t05_03_virus_hazard_mine.glb'); const m = mineSrc.clone(); m.scale.setScalar(0.55); return m; }

// ---------- 맵(테마)별 색
//  sc: 상자 바탕 · cols: 상자 색들 · boom: 폭발 색 · mis: 미사일 몸통/날개 · drop: 미끄럼 웅덩이 색 · bub: 버블 색
export const THEME_FX = {
  cytosol:  { sc: '#bfe9ff', cols: ['#f472b6', '#38bdf8', '#facc15', '#a3e635'], ring: '#ffffff', boom: ['#fb923c', '#fde047'], mis: ['#f87171', '#fef08a'], drop: '#facc15', bub: '#93c5fd' },
  vascular: { sc: '#ff5a7a', cols: ['#fff1f2', '#fecdd3', '#fda4af'], ring: '#ffd1dc', boom: ['#ff3b5c', '#ffd1dc'], mis: ['#fecdd3', '#ff3b5c'], drop: '#e11d48', bub: '#fecdd3' },
  garden:   { sc: '#86efac', cols: ['#22c55e', '#bef264', '#facc15'], ring: '#fef9c3', boom: ['#a3e635', '#fde047'], mis: ['#65a30d', '#fef08a'], drop: '#84cc16', bub: '#bbf7d0' },
  neuron:   { sc: '#22d3ee', cols: ['#22d3ee', '#a855f7', '#f0abfc'], ring: '#a855f7', boom: ['#22d3ee', '#a855f7'], mis: ['#a855f7', '#22d3ee'], drop: '#22d3ee', bub: '#67e8f9' },
  immune:   { sc: '#fde68a', cols: ['#f97316', '#facc15', '#ef4444'], ring: '#facc15', boom: ['#f97316', '#fde047'], mis: ['#fde68a', '#f97316'], drop: '#f97316', bub: '#fed7aa' },
  sky:      { sc: '#e0f2fe', cols: ['#38bdf8', '#f472b6', '#facc15'], ring: '#ffffff', boom: ['#38bdf8', '#ffffff'], mis: ['#60a5fa', '#ffffff'], drop: '#38bdf8', bub: '#e0f2fe' },
  canyon:   { sc: '#fed7aa', cols: ['#fb923c', '#ef4444', '#fde68a'], ring: '#fb923c', boom: ['#c2410c', '#fde68a'], mis: ['#ea580c', '#fde68a'], drop: '#9a3412', bub: '#fed7aa' },
  mega:     { sc: '#c7d2fe', cols: ['#f472b6', '#38bdf8', '#facc15', '#a3e635', '#c084fc'], ring: '#f472b6', boom: ['#f472b6', '#fde047'], mis: ['#f472b6', '#facc15'], drop: '#facc15', bub: '#c7d2fe' },
  factory:  { sc: '#fde68a', cols: ['#f59e0b', '#fbbf24', '#a8a29e'], ring: '#1c1917', boom: ['#f59e0b', '#78716c'], mis: ['#a8a29e', '#f59e0b'], drop: '#f59e0b', bub: '#fde68a' },
  kidney:   { sc: '#99f6e4', cols: ['#2dd4bf', '#c4b5fd', '#ffffff'], ring: '#2dd4bf', boom: ['#2dd4bf', '#ddd6fe'], mis: ['#7c3aed', '#2dd4bf'], drop: '#2dd4bf', bub: '#99f6e4' },
  cave:     { sc: '#fdba74', cols: ['#fb923c', '#fde047', '#f97316'], ring: '#fb923c', boom: ['#f97316', '#fbbf24'], mis: ['#78350f', '#fb923c'], drop: '#fb923c', bub: '#fdba74' },
  lung:     { sc: '#fbcfe8', cols: ['#f472b6', '#ffffff', '#38bdf8'], ring: '#ffffff', boom: ['#f9a8d4', '#ffffff'], mis: ['#ec4899', '#ffffff'], drop: '#ec4899', bub: '#fce7f3' },
  heart:    { sc: '#fb7185', cols: ['#ffffff', '#fecdd3', '#fde047'], ring: '#fecdd3', boom: ['#e11d48', '#fecdd3'], mis: ['#e11d48', '#ffffff'], drop: '#be123c', bub: '#fecdd3' },
  acid:     { sc: '#d9f99d', cols: ['#a3e635', '#facc15', '#14532d'], ring: '#facc15', boom: ['#a3e635', '#fef08a'], mis: ['#4d7c0f', '#facc15'], drop: '#bef264', bub: '#ecfccb' },
  brain:    { sc: '#f5d0fe', cols: ['#e879f9', '#ffffff', '#a855f7'], ring: '#f0abfc', boom: ['#e879f9', '#ffffff'], mis: ['#a855f7', '#f0abfc'], drop: '#e879f9', bub: '#f5d0fe' },
  gut:      { sc: '#ffd6a8', cols: ['#ff5f8f', '#ffe25a', '#4fd1c5', '#c98bff'], ring: '#ffffff', boom: ['#ff7a2f', '#ffe25a'], mis: ['#ff5f8f', '#ffe25a'], drop: '#ffb52e', bub: '#ffd6ec' },
  frost:    { sc: '#dff3ff', cols: ['#4fb4ff', '#ffffff', '#ff5f8f'], ring: '#ffffff', boom: ['#7fd0ff', '#ffffff'], mis: ['#2f7dff', '#ffffff'], drop: '#8fdcff', bub: '#e6f7ff' },
  retina:   { sc: '#ff8fe0', cols: ['#ff3fc8', '#38f0ff', '#ffe25a'], ring: '#38f0ff', boom: ['#ff3fc8', '#38f0ff'], mis: ['#ff3fc8', '#38f0ff'], drop: '#ff3fc8', bub: '#ffc2f2' },
  abyss:    { sc: '#7fffe4', cols: ['#4fffd8', '#ffd23f', '#38b0ff'], ring: '#ffd23f', boom: ['#4fffd8', '#ffd23f'], mis: ['#ffd23f', '#4fffd8'], drop: '#4fffd8', bub: '#c9fff2' },
  space:    { sc: '#93c5fd', cols: ['#818cf8', '#38bdf8', '#f8fafc'], ring: '#38bdf8', boom: ['#818cf8', '#f8fafc'], mis: ['#334155', '#38bdf8'], drop: '#818cf8', bub: '#c7d2fe' },
};
export const themeFx = key => THEME_FX[key] || THEME_FX.cytosol;

// ---------- 아이템 상자: 모서리가 둥근 물음표 상자
let qTex = null;
function boxGeo(sz = 1.35, r = 0.24, seg = 6) {
  const g = new THREE.BoxGeometry(sz, sz, sz, seg, seg, seg), P = g.attributes.position, N = g.attributes.normal, v = new THREE.Vector3(), c = new THREE.Vector3(), h = sz / 2 - r;
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); c.set(Math.max(-h, Math.min(h, v.x)), Math.max(-h, Math.min(h, v.y)), Math.max(-h, Math.min(h, v.z))); v.sub(c).normalize(); N.setXYZ(i, v.x, v.y, v.z); P.setXYZ(i, c.x + v.x * r, c.y + v.y * r, c.z + v.z * r); }
  return g;
}
export function itemBoxParts(key) {
  const T = themeFx(key);
  if (!qTex) {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.roundRect(24, 24, 208, 208, 44); g.stroke(); g.fillStyle = 'rgba(255,255,255,.16)'; g.fill();
    g.font = '900 176px "Arial Rounded MT Bold","Noto Sans KR",Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 26; g.strokeStyle = '#2a2150'; g.strokeText('?', 128, 138); g.fillStyle = '#fff'; g.fillText('?', 128, 138);
    qTex = keep(new THREE.CanvasTexture(c)); qTex.colorSpace = THREE.SRGBColorSpace; qTex.anisotropy = 4;
  }
  const uv = boxGeo(1.375), q = new THREE.MeshBasicMaterial({ map: qTex, transparent: true, depthWrite: false }); q.name = 'qbox';
  const body = toonGeo([[boxGeo(), '#ffffff', 0.5]]);
  const glow = new THREE.ShaderMaterial({ ...PREMUL, side: THREE.DoubleSide, vertexShader: 'varying vec2 vU; varying vec3 vC; void main(){ vU = uv * 2. - 1.; vC = instanceColor; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position,1.); }', fragmentShader: 'varying vec2 vU; varying vec3 vC; void main(){ float r = length(vU); float a = smoothstep(1.,.2,r) * .35 + smoothstep(.62,.66,r) * smoothstep(.80,.76,r) * .8; vec3 c = pow(vC, vec3(.45)); gl_FragColor = vec4(c * a, a * .35); }' });
  return { T, body, bodyMat: toonMat(), line: lineMat(0.028), face: uv, faceMat: q, ground: waveGeo, groundMat: glow };
}

// ---------- 유도 미사일: 눈 달린 통통한 로켓
export function makeThemedMissile(key) {
  const T = themeFx(key), a = T.mis[0], b = T.mis[1], g = new THREE.Group();
  const body = lat([[0, 0.95], [0.13, 0.9], [0.27, 0.68], [0.34, 0.38], [0.35, 0], [0.31, -0.36], [0.22, -0.6], [0, -0.62]]).rotateX(Math.PI / 2);
  const nose = lat([[0, 0.965], [0.14, 0.905], [0.265, 0.72], [0.285, 0.66], [0.27, 0.66]]).rotateX(Math.PI / 2).scale(1.05, 1.05, 1.01);
  const list = [[body, '#ffffff'], [nose, a], [new THREE.TorusGeometry(0.345, 0.045, 8, 22).translate(0, 0, 0.02), a], [new THREE.CylinderGeometry(0.2, 0.27, 0.2, 16).rotateX(Math.PI / 2).translate(0, 0, -0.68), '#4a5068', 1]];
  for (let k = 0; k < 4; k++) list.push([new THREE.BoxGeometry(0.07, 0.42, 0.46).applyMatrix4(new THREE.Matrix4().makeShear(0, 0, 0, -0.55, 0, 0)).translate(0, 0.42, -0.48).rotateZ(k * Math.PI / 2 + Math.PI / 4), b]);
  for (const s of [-1, 1]) list.push([sph(0.11, s * 0.17, 0.22, 0.42, 0.8, 1, 0.8), '#ffffff'], [sph(0.062, s * 0.18, 0.25, 0.49, 0.8, 1, 0.8), '#1b1a2e']);
  const m = toonMesh(list, 0.026); g.add(m); g.scale.setScalar(1.15);
  g.userData.tick = t => { m.rotation.z = Math.sin(t * 9) * 0.35; };
  return g;
}
// 미끄럼 웅덩이: 윤기 나는 점액 + 방울 + 눈
export function makeThemedPeel(key) {
  const T = themeFx(key), c = new THREE.Color(T.drop), d = '#' + c.clone().multiplyScalar(0.62).getHexString(), l = '#' + c.clone().lerp(new THREE.Color('#fff'), 0.35).getHexString();
  const list = [[sph(1, 0, 0.02, 0, 1.0, 0.13, 1.15), T.drop]];
  [[0.75, 0.55, 0.36], [-0.8, 0.35, 0.42], [0.45, -0.85, 0.4], [-0.5, -0.8, 0.34], [0.95, -0.2, 0.3], [-0.1, 1.0, 0.36]].forEach(([x, z, r]) => list.push([sph(r, x, 0.02, z, 1, 0.3, 1), T.drop]));
  list.push([sph(0.42, 0, 0.12, 0, 1, 0.95, 1), l], [sph(0.13, 0.5, 0.16, 0.35), l], [sph(0.1, -0.45, 0.14, -0.4), l]);
  for (const s of [-1, 1]) list.push([sph(0.13, s * 0.16, 0.34, -0.3), '#ffffff'], [sph(0.07, s * 0.165, 0.36, -0.4), '#1b1a2e']);
  list.push([sph(0.09, 0, 0.17, -0.42, 1.4, 0.6, 0.6), d]);
  const m = toonMesh(list, 0.024), g = new THREE.Group(); g.add(m);
  g.userData.tick = t => { const s = Math.sin(t * 5) * 0.06; m.scale.set(1 - s, 1 + s * 2, 1 - s); };
  return g;
}
// 표적 표시 (미사일이 노리는 카트 위)
export function makeTarget() {
  const mk = (r1, r2, n, a) => { const g = []; for (let k = 0; k < n; k++) g.push(new THREE.RingGeometry(r1, r2, 14, 1, k * Math.PI * 2 / n, a)); return mergeGeometries(g); };
  const m = new THREE.MeshBasicMaterial({ color: '#ff2f4e', transparent: true, depthTest: false, side: THREE.DoubleSide }); m.toneMapped = false;
  const a = new THREE.Mesh(mk(1.35, 1.58, 4, 1.05), m), b = new THREE.Mesh(mk(0.95, 1.06, 3, 1.4), m), g = new THREE.Group(); g.add(a, b); g.renderOrder = a.renderOrder = b.renderOrder = 9;
  g.userData.tick = (t, near) => { a.rotation.z = t * 3; b.rotation.z = -t * 4; m.opacity = near ? (Math.floor(t * 12) % 2 ? 1 : 0.35) : 0.8; g.scale.setScalar(near ? 0.85 : 1.1 + Math.sin(t * 6) * 0.08); };
  return g;
}
