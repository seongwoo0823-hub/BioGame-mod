// 랜덤 박스 열기 · 합성 연출 (따로 만든 3D 장면). 끝나면 onReveal 을 부름
import * as THREE from 'three';
import { buildRacer } from './rider.js';
import { toonGeo } from './gear3d.js';
import { cyl } from './kartmodels.js';
import { toonMat } from './toon.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { audio } from './audio.js';

const PI = Math.PI, COL = { n: ['#5fb0f0', '#0c1626'], r: ['#b070ff', '#160c2a'], h: ['#ffc040', '#22130a'] };
const rnd = k => (Math.random() - 0.5) * 2 * k, ease = t => 1 - (1 - t) ** 3, back = t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
// 모서리를 둥글린 상자 (칸을 나눈 정육면체를 안쪽 상자에서 r 만큼 밀어냄)
function rbox(w, h, d, r, n = 4) {
  const g = new THREE.BoxGeometry(1, 1, 1, n * 2, n * 2, n * 2), p = g.attributes.position, m = g.attributes.normal, v = new THREE.Vector3(), c = new THREE.Vector3(), H = [w / 2 - r, h / 2 - r, d / 2 - r];
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const s = [v.x, v.y, v.z].map(x => Math.abs(x) < 1e-5 ? 0 : Math.sign(x)); c.set(s[0] * H[0], s[1] * H[1], s[2] * H[2]); v.set(...[v.x, v.y, v.z].map((x, k) => Math.tan(x * 2 * PI / 4))); const on = [v.x, v.y, v.z].map(Math.abs); v.normalize(); if (on.every(x => x < 0.999)) v.set(...s); p.setXYZ(i, c.x + v.x * r, c.y + v.y * r, c.z + v.z * r); m.setXYZ(i, v.x, v.y, v.z); }
  return g;
}
const mesh = list => new THREE.Mesh(toonGeo(list), toonMat());

// 상자 모양: basic 파란 부품 상자 · gold 금빛 상자 · fuse 합성 장치 (도장한 철판 + 알루미늄 모서리 + 잠금쇠 + 빛나는 창)
const glow = c => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1.6) });
export function boxModel(kind) {
  const c = { basic: ['#1f5fb4', '#c9d1da', '#8fe0ff'], gold: ['#b9801c', '#efe2c0', '#d9a2ff'], fuse: ['#178a80', '#d3dbe2', '#8fffe6'] }[kind], G = new THREE.Group(), base = [], lid = [], DK = '#1d232c';
  if (kind === 'fuse') {                                  // 배양 캡슐: 철제 받침 + 유리통 + 고리
    base.push([cyl(0.98, 1.12, 0.3, 0, 0.15, 0, 'y', 48), DK], [cyl(0.9, 0.98, 0.12, 0, 0.36, 0, 'y', 48), c[0]], [new THREE.TorusGeometry(0.98, 0.045, 10, 56).rotateX(PI / 2).translate(0, 0.31, 0), c[1], 1]);
    for (let i = 0; i < 8; i++) { const a = i * PI / 4; base.push([cyl(0.045, 0.045, 0.05, Math.cos(a) * 1.0, 0.33, Math.sin(a) * 1.0, 'y', 8), c[1], 1]); }
    for (let i = 0; i < 3; i++) { const a = i * PI * 2 / 3 + 0.5, x = Math.cos(a) * 0.88, z = Math.sin(a) * 0.88; base.push([cyl(0.055, 0.055, 1.5, x, 1.12, z), c[1], 1], [cyl(0.1, 0.12, 0.16, x, 0.48, z), DK], [cyl(0.09, 0.09, 0.14, x, 1.84, z), DK]); }
    lid.push([cyl(0.62, 0.94, 0.2, 0, 1.98, 0, 'y', 48), c[0]], [cyl(0.34, 0.5, 0.16, 0, 2.15, 0, 'y', 32), DK], [new THREE.TorusGeometry(0.93, 0.04, 10, 56).rotateX(PI / 2).translate(0, 1.87, 0), c[1], 1], [new THREE.TorusGeometry(0.2, 0.03, 8, 24).translate(0, 2.34, 0), c[1], 1]);
    const gl = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 1.44, 40, 1, true).translate(0, 1.15, 0), new THREE.MeshStandardMaterial({ color: '#bfeee6', roughness: 0.06, metalness: 0, envMapIntensity: 1.6, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false })); gl.renderOrder = 3; G.add(gl);
    G.add(new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.03, 8, 56).rotateX(PI / 2).translate(0, 0.45, 0), glow(c[2])));
  } else {
    const rb = (w, h, d, x, y, z, r = 0.06) => rbox(w, h, d, r).translate(x, y, z);
    base.push([rb(1.84, 1.16, 1.84, 0, 0.68, 0, 0.07), c[0]], [rb(1.94, 0.14, 1.94, 0, 0.12, 0, 0.05), DK, 0]);
    for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) base.push([rb(0.17, 1.16, 0.17, x * 0.88, 0.68, z * 0.88, 0.05), c[1], 1], [cyl(0.1, 0.1, 0.08, x * 0.78, 0.03, z * 0.78, 'y', 16), DK, 0]);
    for (let k = 0; k < 4; k++) { const T = g => g.rotateY(k * PI / 2);
      for (const x of [-0.56, 0.56]) base.push([T(rb(0.09, 0.86, 0.05, x, 0.68, 0.93, 0.02)), c[0]]);                                                         // 보강 골
      base.push([T(cyl(0.33, 0.35, 0.07, 0, 0.66, 0.94, 'z', 6)), c[1], 1], [T(cyl(0.25, 0.25, 0.09, 0, 0.66, 0.945, 'z', 6)), DK]);                              // 육각 창 테두리
      for (const x of [-0.62, 0.62]) lid.push([T(rb(0.17, 0.3, 0.07, x, 1.27, 0.985, 0.02)), c[1], 1], [T(cyl(0.03, 0.03, 0.14, x, 1.2, 1.03, 'x', 8)), DK]); }  // 잠금쇠
    lid.push([rb(1.96, 0.26, 1.96, 0, 1.42, 0, 0.08), c[0]], [rb(1.5, 0.08, 1.5, 0, 1.56, 0, 0.03), DK, 0], [rb(2.0, 0.06, 2.0, 0, 1.31, 0, 0.025), c[1], 1]);
    for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) lid.push([rb(0.3, 0.3, 0.3, x * 0.87, 1.42, z * 0.87, 0.07), c[1], 1]);
    for (const x of [-0.34, 0.34]) lid.push([cyl(0.035, 0.035, 0.17, x, 1.67, 0), c[1], 1]); lid.push([cyl(0.05, 0.05, 0.84, 0, 1.76, 0, 'x', 14), kind === 'gold' ? '#5b2f86' : '#22262c', 0]);
    // 창 안의 이중나선 (빛남)
    const gs = []; for (let k = 0; k < 4; k++) { const T = g => g.rotateY(k * PI / 2); for (const s of [0, PI]) gs.push(T(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([...Array(9)].map((_, i) => new THREE.Vector3(Math.sin(i * 0.8 + s) * 0.09, 0.49 + i * 0.0425, 0.993))), 24, 0.014, 5))); for (let i = 1; i < 8; i += 1) { const w = Math.abs(Math.sin(i * 0.8)) * 0.18; if (w > 0.05) gs.push(T(new THREE.BoxGeometry(w, 0.012, 0.012).translate(0, 0.49 + i * 0.0425, 0.993))); } }
    const g = mergeGeometries(gs.map(x => x.toNonIndexed())); G.add(new THREE.Mesh(g, glow(c[2])));
  }
  const b = mesh(base), l = mesh(lid); G.add(b, l); G.userData = { lid: l }; return G;
}

class Sparks {
  constructor(n = 700) {
    this.n = n; this.i = 0; this.v = new Float32Array(n * 3); this.l = new Float32Array(n); this.m = new Float32Array(n).fill(1); this.gr = new Float32Array(n);
    const g = this.g = new THREE.BufferGeometry(); this.p = new Float32Array(n * 3).fill(-999); this.c = new Float32Array(n * 3); this.s = new Float32Array(n);
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.c, 3)); g.setAttribute('size', new THREE.BufferAttribute(this.s, 1)); this.k = new Float32Array(n); g.setAttribute('kind', new THREE.BufferAttribute(this.k, 1)); this.a = new Float32Array(n); g.setAttribute('al', new THREE.BufferAttribute(this.a, 1));
    this.pts = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { h: { value: 700 } },
      vertexShader: 'attribute vec3 color; attribute float size, kind, al; uniform float h; varying vec3 c; varying float k, a; void main(){ c = color; k = kind; a = al; vec4 m = modelViewMatrix * vec4(position,1.); gl_Position = projectionMatrix * m; gl_PointSize = size * h / -m.z; }',
      fragmentShader: 'varying vec3 c; varying float k, a; void main(){ vec2 p = gl_PointCoord * 2. - 1.; float d; if (k < .5) d = smoothstep(1., .0, length(p)); else { vec2 q = abs(p); d = exp(-dot(p, p) * 26.) + exp(-abs(p.y) * 22. - abs(p.x) * 3.2) * .55 * smoothstep(1., .5, abs(p.x)); } gl_FragColor = vec4(mix(c, vec3(1.), d * d * .6) * d * a, 1.); }' }));
    this.pts.frustumCulled = false; this.col = new THREE.Color();
  }
  emit(x, y, z, vx, vy, vz, col, size, life, grav = 0, kind = 0) { const i = this.i = (this.i + 1) % this.n; this.p.set([x, y, z], i * 3); this.v.set([vx, vy, vz], i * 3); this.col.set(col); this.c.set([this.col.r, this.col.g, this.col.b], i * 3); this.s[i] = size; this.l[i] = this.m[i] = life; this.gr[i] = grav; this.k[i] = kind; }
  burst(x, y, z, cols, n, sp, size, life, grav = 5) { for (let i = 0; i < n; i++) { const a = Math.random() * PI * 2, u = rnd(1), r = Math.sqrt(1 - u * u), s = sp * (0.35 + Math.random() * 0.65); this.emit(x, y, z, Math.cos(a) * r * s, u * s + sp * 0.25, Math.sin(a) * r * s, cols[i % cols.length], size * (0.5 + Math.random()), life * (0.5 + Math.random() * 0.6), grav, i % 3 ? 0 : 1); } }
  tick(dt) { for (let i = 0; i < this.n; i++) { if (this.l[i] <= 0) { this.a[i] = 0; continue; } this.l[i] -= dt; const j = i * 3, dr = Math.exp(-1.3 * dt); this.v[j] *= dr; this.v[j + 1] = this.v[j + 1] * dr - this.gr[i] * dt; this.v[j + 2] *= dr; this.p[j] += this.v[j] * dt; this.p[j + 1] += this.v[j + 1] * dt; this.p[j + 2] += this.v[j + 2] * dt; this.a[i] = Math.min(1, this.l[i] / this.m[i] * 2.2); } for (const k of ['position', 'color', 'size', 'kind', 'al']) this.g.attributes[k].needsUpdate = true; }
}

export class BoxFx {
  constructor(renderer, env) { this.renderer = renderer; this.env = env; this.active = false; }
  build() {
    const sc = this.sc = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(38, 1, 0.1, 100); sc.environment = this.env; sc.environmentIntensity = 0.7;
    this.bgU = { t: { value: 0 }, a: { value: new THREE.Color(COL.n[0]) }, b: { value: new THREE.Color(COL.n[1]) }, p: { value: 0.2 }, rb: { value: 0 }, c: { value: new THREE.Vector2(0.5, 0.5) }, as: { value: 1 } };
    const bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: this.bgU, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 1., 1.); }',
      fragmentShader: `varying vec2 u; uniform float t, p, rb, as; uniform vec3 a, b; uniform vec2 c; vec3 hue(float h){ return .5 + .5 * cos(6.283 * (h + vec3(0., .33, .67))); }
      void main(){ vec2 q = (u - c) * vec2(as, 1.); float r = length(q), an = atan(q.y, q.x);
        float s1 = pow(.5 + .5 * sin(an * 9. + t * .35), 3.), s2 = pow(.5 + .5 * sin(an * 5. - t * .5 + 1.), 4.);
        vec3 k = mix(a, hue(an / 6.283 + t * .06 - r * .4), rb * .45); float halo = exp(-r * r * 5.);
        vec3 col = b * (1.15 - .55 * smoothstep(.1, 1.1, r)) + k * halo * (.2 + .42 * p) + k * (s1 * .1 + s2 * .09) * p * smoothstep(1.1, .05, r);
        col += vec3(1.) * exp(-r * r * 26.) * p * .16; col *= 1. - .35 * smoothstep(.0, -.45, q.y); gl_FragColor = vec4(col, 1.);\n#include <colorspace_fragment>\n }` })); bg.frustumCulled = false; bg.renderOrder = -10; sc.add(bg);
    sc.add(new THREE.HemisphereLight('#dfe8f4', '#3c4250', 0.9)); const k = this.key = new THREE.DirectionalLight('#fff5e0', 2.4); k.position.set(3, 6, 6); sc.add(k);
    // 받침대
    this.stand = mesh([[cyl(2.5, 2.56, 0.16, 0, -0.08, 0, 'y', 72), '#59636f', 0.5], [cyl(2.66, 2.66, 0.1, 0, -0.2, 0, 'y', 72), '#c3ccd6', 1], [cyl(2.9, 3.05, 0.4, 0, -0.44, 0, 'y', 72), '#1b212a', 0.5]]); sc.add(this.stand);
    // 빛기둥 · 충격파 고리
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.05, 12, 32, 1, true).translate(0, 6, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 }, c: { value: new THREE.Color() }, t: this.bgU.t }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }', fragmentShader: 'varying vec2 u; uniform float k, t; uniform vec3 c; void main(){ float s = .75 + .25 * sin(u.x * 25. + t * 1.4) * sin(u.x * 13. - t); gl_FragColor = vec4(mix(c, vec3(1.), .35) * k * s * pow(1. - u.y, 1.6), 1.); }' })); sc.add(this.beam);
    this.rings = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 56).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); m.userData.t = 9; sc.add(m); return m; });
    this.sp = new Sparks(); sc.add(this.sp.pts); this.stage = new THREE.Group(); sc.add(this.stage);
  }
  ring(y, col, delay = 0) { const r = this.rings.reduce((a, b) => a.userData.t > b.userData.t ? a : b); r.userData.t = -delay; r.position.y = y; r.material.color.set(col); }
  color(g, now) { this.want = COL[g].map(c => new THREE.Color(c)); if (now) { this.bgU.a.value.copy(this.want[0]); this.bgU.b.value.copy(this.want[1]); } }
  // kind: 'basic' | 'gold' | 'fuse' · grade: 나올 등급 · from: 합성 재료 카트 id
  async play({ kind, kart, grade, char, from = [], onReveal }) {
    if (!this.sc) this.build();
    this.stage.clear(); this.color('n', true); this.bgU.rb.value = 0; this.bgU.p.value = 0.25; this.shake = 0; this.t = 0; this.done = false; this.kind = kind; this.grade = grade; this.onReveal = onReveal; this.beat = 0; this.flash = 0; this.beam.material.uniforms.k.value = 0; this.parts = [];
    const [res, ...ing] = await Promise.all([buildRacer(kart, char, 0), ...from.map(id => buildRacer(id, char, 0).then(r => { r.ch.visible = false; return r; }))]);
    this.res = res; res.root.visible = false; this.stage.add(res.root);
    this.box = boxModel(kind); this.stage.add(this.box);
    this.ing = ing; ing.forEach((r, i) => { r.root.scale.setScalar(0.001); this.stage.add(r.root); r.a = i * PI * 2 / ing.length + PI / 2; });
    this.T1 = calm() ? 1.1 : (kind === 'fuse' ? 2.9 : 1.75) + (grade === 'h' ? 1.1 : grade === 'r' ? 0.5 : 0);
    this.active = true; if (kind === 'fuse') audio.play('magnet');
  }
  skip() { if (this.active && this.t < this.T1 - 0.05) this.t = this.T1 - 0.05; }
  stop() { this.active = false; if (!this.stage) return; this.stage.traverse(o => { if (o.isMesh && o.geometry && !o.geometry.userData.cached) o.geometry.dispose(); if (o.isMesh && (o.material.isMeshBasicMaterial || o.material.opacity === 0.24)) o.material.dispose(); }); this.stage.clear(); this.sp.l.fill(0); }
  render(dt) {
    const t0 = this.t, t = this.t += dt, S = this.sp, T1 = this.T1, C = COL[this.grade][0], hot = this.grade === 'h', U = this.bgU, cross = x => t0 < x && t >= x; U.t.value += dt * (t < T1 ? 1 + t * 1.5 : hot ? 1.6 : 1);
    U.a.value.lerp(this.want[0], Math.min(1, dt * 7)); U.b.value.lerp(this.want[1], Math.min(1, dt * 7));
    const B = this.box, fuse = this.kind === 'fuse';
    if (t < T1) {
      const u = t / T1; U.p.value = 0.25 + u * 0.9;
      if (fuse) {
        // 재료 카트 3대가 돌면서 빨려 들어감
        B.position.y = 0; B.scale.setScalar(back(Math.min(1, t / 0.5)));
        this.ing.forEach((r, i) => { const k = Math.min(1, Math.max(0, (t - i * 0.14) / 0.4)), g = Math.max(0, (t - 0.9) / (T1 - 1.05)), a = r.a + t * 0.8 + g * g * 9, R = 3.0 * (1 - ease(Math.min(1, g)) * 0.97), s = 0.62 * back(k) * (1 - Math.min(1, g) ** 3 * 0.95); if (t0 < i * 0.14 + 0.1 && t >= i * 0.14 + 0.1) audio.play('box', { rate: 1 + i * 0.15 }); r.root.position.set(Math.cos(a) * R, 0.5 + g * 1.0 + Math.sin(t * 4 + i) * 0.12, Math.sin(a) * R * 0.7); r.root.rotation.y = -a + g * 14; r.root.scale.setScalar(Math.max(0.001, s)); if (g > 0 && Math.random() < 0.8) S.emit(r.root.position.x, r.root.position.y + 0.4, r.root.position.z, rnd(1), rnd(1), rnd(1), ['#ff5f86', '#ffd23f', '#4fb4ff'][i], 0.3, 0.5); });
        if (cross(0.9)) audio.play('charge', { rate: 0.8 }); if (cross(T1 - 1.3)) { audio.play('charge', { rate: 1.1 }); if (this.grade !== 'n') { this.color('r'); this.ring(0.1, COL.r[0]); this.shake = 0.12; } } if (cross(T1 - 0.65)) { audio.play('charge', { rate: 1.4 }); if (hot) { this.color('h'); this.ring(0.1, COL.h[0]); this.shake = 0.25; U.rb.value = 0.35; } }
        B.rotation.y = Math.sin(t * 30) * 0.03 * u; if (Math.random() < u) { const a = Math.random() * 6.3; S.emit(Math.cos(a) * 0.8, 0.4, Math.sin(a) * 0.8, 0, 3 + Math.random() * 3, 0, C === COL.n[0] ? '#8fffe8' : C, 0.18, 0.6); }
      } else {
        // 떨어짐 → 점점 세게 흔들림
        const d = Math.min(1, t / 0.42), y = t < 0.42 ? 7 * (1 - d * d) : Math.abs(Math.sin((t - 0.42) * 12)) * 0.5 * Math.exp(-(t - 0.42) * 6); B.position.set(0, y, 0);
        if (cross(0.42)) { audio.play('land'); this.shake = 0.22; this.ring(0.05, '#ffffff'); S.burst(0, 0.1, 0, ['#ffffff', '#bfe4ff'], 26, 5, 0.4, 0.5, 2); }
        const n = this.grade === 'n' ? 2 : hot ? 4 : 3, gap = (T1 - 0.75) / n; for (let i = 0; i < n; i++) if (cross(0.75 + gap * i)) { this.beat = 1; audio.play('charge', { rate: 0.8 + i * 0.2 }); audio.play('bump', { vol: 0.6 }); this.shake = 0.06 + i * 0.05; this.ring(0.1, COL[i >= 3 ? 'h' : i >= 1 && this.grade !== 'n' ? 'r' : 'n'][0]); if (i === 1 && this.grade !== 'n') this.color('r'); if (i >= 2 && hot) { this.color('h'); if (i === 3) U.rb.value = 0.4; } }
        this.beat = Math.max(0, this.beat - dt * 2.6); const w = this.beat, sq = 1 + Math.sin(w * 9) * 0.13 * w; B.rotation.set(Math.sin(t * 47) * 0.05 * w, Math.sin(t * 39) * 0.1 * (w + u * 0.25), Math.sin(t * 53) * 0.1 * w); B.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq)); B.position.y += w * 0.28;
        for (let k = 0; k < (u > 0.4 ? 2 : 1); k++) { const a = Math.random() * 6.3, h = Math.random() * 3, R = 3.4; S.emit(Math.cos(a) * R, h, Math.sin(a) * R, -Math.cos(a) * 5.4, (0.9 - h) * 1.6, -Math.sin(a) * 5.4, '#' + this.want[0].getHexString(), 0.22, 0.6, 0, k); }
      }
    } else {
      if (t0 < T1) {
        // 터짐
        this.color(this.grade); U.rb.value = hot ? 0.85 : 0; this.flash = 1; this.shake = hot ? 0.6 : 0.35; this.ing.forEach(r => { r.root.visible = false; }); const l = B.userData.lid; this.lidV = [rnd(2), 9, 2.5 + rnd(1)]; l.userData.spin = rnd(8);
        S.burst(0, 1.2, 0, hot ? ['#ffd84a', '#ff5f86', '#7fffd8', '#ffffff', '#c57bff'] : [C, '#ffffff', '#ffe27a'], hot ? 320 : this.grade === 'r' ? 200 : 110, hot ? 13 : 10, 0.42, 1.5);
        this.ring(0.1, C); this.ring(0.6, '#ffffff', 0.12); if (this.grade !== 'n') this.ring(1.1, C, 0.26);
        audio.play('explode'); audio.play(this.grade === 'n' ? 'gauge' : 'exready'); if (hot) { audio.play('exceed'); audio.play('finish'); } this.res.root.visible = true;
      }
      const e = t - T1, k = Math.min(1, e / 0.6); U.p.value = 1.15 + (hot ? Math.sin(t * 5) * 0.12 : 0);
      const l = B.userData.lid; l.position.x += this.lidV[0] * dt; l.position.y += this.lidV[1] * dt; l.position.z += this.lidV[2] * dt; this.lidV[1] -= 9 * dt; l.rotation.z += l.userData.spin * dt; l.rotation.x += 5 * dt;
      const bs = Math.max(0.001, 1 - e / 0.35); B.children.forEach(c => { if (c !== l) c.scale.setScalar(bs); }); B.scale.setScalar(1); B.rotation.set(0, 0, 0); B.position.y = 0; l.visible = e < 1.2;
      const r = this.res.root; r.scale.setScalar(Math.max(0.001, back(k)) * 1.12); r.position.y = Math.sin(Math.min(1, e / 0.7) * PI) * 1.1; r.rotation.y = 0.5 + ease(Math.min(1, e / 1.6)) * PI * 4 + e * 0.5; this.res.update({ speed: 0, steer: 0, dt, win: true });
      this.beam.material.uniforms.k.value = Math.max(this.grade === 'n' ? 0 : hot ? 0.5 : 0.28, 1.3 - e * 1.4); this.beam.material.uniforms.c.value.set(C);
      if (this.grade !== 'n') for (let i = 0; i < (hot ? 2 : 1); i++) if (Math.random() < 0.6) { const a = Math.random() * 6.3, R = 1.5 + Math.random() * 2.4; S.emit(Math.cos(a) * R, -0.2, Math.sin(a) * R, 0, 1.6 + Math.random() * 2, 0, hot ? ['#ffd84a', '#ff8ad0', '#7fffd8', '#ffffff'][i + (Math.random() < 0.5 ? 2 : 0)] : C, 0.2 + Math.random() * 0.2, 1.3, -0.4, 1); }
      if (hot && (cross(T1 + 0.7) || cross(T1 + 1.3) || cross(T1 + 2.0))) { S.burst(rnd(3), 3 + rnd(0.6), -1.5, ['#ffd84a', '#ff5f86', '#7fd8ff'], 70, 6, 0.3, 1.1, 4); audio.play('box', { vol: 0.5 }); }
      if (!this.done && e > 0.75) { this.done = true; this.onReveal && this.onReveal(); }
    }
    for (const r of this.rings) { const q = r.userData.t += dt; r.visible = q > 0 && q < 0.7; if (r.visible) { r.scale.setScalar(0.6 + ease(q / 0.7) * 6); r.material.opacity = (1 - q / 0.7) * 0.8; } }
    S.tick(dt); this.beam.visible = this.beam.material.uniforms.k.value > 0.01;
    const w = innerWidth, h = innerHeight, port = h > w, c = this.cam, z = t > T1 ? 0.92 + ease(Math.min(1, Math.max(0, t - T1 - 0.25) / 0.6)) * 0.26 : 1 + (1 - Math.min(1, t / T1)) * 0.08; this.shake = Math.max(0, this.shake - dt * 0.8); const sk = calm() ? 0 : this.shake;
    c.aspect = w / h; U.as.value = c.aspect; c.position.set(rnd(sk), 3.1 + rnd(sk), (port ? 13.5 : 9.4) * z); c.lookAt(0, (port ? 0.9 : 0.55) + (t > T1 ? ease(Math.min(1, (t - T1) / 0.8)) * 0.45 : 0), 0); c.setViewOffset(w, h, 0, port ? h * 0.06 : h * 0.07, w, h); U.c.value.set(0.5, port ? 0.6 : 0.62); S.pts.material.uniforms.h.value = h * this.renderer.getPixelRatio() * 1.2;
    this.flash = Math.max(0, this.flash - dt * 2.4); this.renderer.render(this.sc, c); return this.flash;
  }
}
