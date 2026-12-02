// 큐브 갤럭시: 효과 — 빛 입자(가산 혼합) · 작은 블록 파편(구 표면에 튕김) · 연기 · 충격파 · 섬광 · 화면 흔들림
import * as THREE from 'three';

const VS = `attribute float size; attribute vec3 color; attribute float alpha; varying vec3 vC; varying float vA;
void main(){ vC=color; vA=alpha; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_PointSize=size*(320.0/-mv.z); gl_Position=projectionMatrix*mv; }`;
const FS = `varying vec3 vC; varying float vA; uniform float soft;
void main(){ vec2 p=gl_PointCoord-0.5; float d=length(p); if(d>0.5) discard; float a=soft>0.5? smoothstep(0.5,0.0,d) : (1.0-smoothstep(0.32,0.5,d)); float core=smoothstep(0.22,0.0,d); gl_FragColor=vec4(vC+core*0.6*(1.0-soft),a*vA); }`;

class PointPool {
  constructor(scene, n, blending, soft) {
    this.n = n; this.i = 0; this.p = []; const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(n * 3); this.col = new Float32Array(n * 3); this.size = new Float32Array(n); this.alpha = new Float32Array(n);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.col, 3)); g.setAttribute('size', new THREE.BufferAttribute(this.size, 1)); g.setAttribute('alpha', new THREE.BufferAttribute(this.alpha, 1));
    this.g = g; for (let i = 0; i < n; i++) this.p.push({ life: 0 });
    this.mesh = new THREE.Points(g, new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { soft: { value: soft ? 1 : 0 } }, transparent: true, depthWrite: false, blending })); this.mesh.frustumCulled = false; scene.add(this.mesh);
    this.c = new THREE.Color();
  }
  add(o) { const k = this.i; this.i = (this.i + 1) % this.n; Object.assign(this.p[k], o); this.c.set(o.col); this.col.set([this.c.r, this.c.g, this.c.b], k * 3); return this.p[k]; }
  step(dt, ground) {
    for (let k = 0; k < this.n; k++) {
      const p = this.p[k];
      if (p.life > 0) {
        p.life -= dt;
        const len = Math.hypot(p.px, p.py, p.pz) || 1, ux = p.px / len, uy = p.py / len, uz = p.pz / len;
        p.vx -= ux * p.g * dt; p.vy -= uy * p.g * dt; p.vz -= uz * p.g * dt; const dr = Math.pow(1 - p.drag, dt * 60); p.vx *= dr; p.vy *= dr; p.vz *= dr;
        p.px += p.vx * dt; p.py += p.vy * dt; p.pz += p.vz * dt;
        const k2 = p.life / p.max; this.alpha[k] = Math.min(1, k2 * 2) * p.a; this.size[k] = p.s * (p.grow ? 1 + (1 - k2) * p.grow : 1) * (p.shrink ? k2 : 1);
      } else { this.alpha[k] = 0; this.size[k] = 0; }
      this.pos[k * 3] = p.px || 0; this.pos[k * 3 + 1] = p.py || 0; this.pos[k * 3 + 2] = p.pz || 0;
    }
    this.g.attributes.position.needsUpdate = true; this.g.attributes.size.needsUpdate = true; this.g.attributes.alpha.needsUpdate = true; this.g.attributes.color.needsUpdate = true;
  }
}

export class FX {
  constructor(scene, camera) {
    this.scene = scene; this.camera = camera;
    this.glow = new PointPool(scene, 900, THREE.AdditiveBlending, false);
    this.smoke = new PointPool(scene, 260, THREE.NormalBlending, true);
    // 블록 파편
    this.DN = 520; const geo = new THREE.BoxGeometry(1, 1, 1);
    this.deb = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: '#ffffff' }), this.DN); this.deb.frustumCulled = false; this.deb.castShadow = true; this.deb.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(this.deb);
    this.d = []; for (let i = 0; i < this.DN; i++) { this.d.push({ life: 0 }); this.deb.setColorAt(i, new THREE.Color('#fff')); } this.di = 0;
    this.rings = []; this.lights = [0, 1, 2].map(() => { const l = new THREE.PointLight('#fff', 0, 10, 1.6); scene.add(l); return { l, t: 0 }; }); this.li = 0;
    this.shakeT = 0; this.shakeA = 0; this.m4 = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.v = new THREE.Vector3(); this.s = new THREE.Vector3(); this.c = new THREE.Color(); this.ax = new THREE.Vector3(0.3, 1, 0.5).normalize();
    this.ground = () => 0;
  }
  /** 빛 입자 */
  spark(pos, col, n, o = {}) {
    const up = pos.clone().normalize();
    for (let i = 0; i < n; i++) {
      const sp = (o.sp ?? 5) * (0.4 + Math.random() * 0.8), d = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
      if (o.dir) d.lerp(o.dir, o.focus ?? 0.6).normalize();
      const v = d.multiplyScalar(sp).addScaledVector(up, o.up ?? 2);
      const life = (o.life ?? 0.6) * (0.6 + Math.random() * 0.8), c = Array.isArray(col) ? col[i % col.length] : col;
      this.glow.add({ px: pos.x, py: pos.y, pz: pos.z, vx: v.x, vy: v.y, vz: v.z, life, max: life, s: (o.size ?? 0.18) * (0.6 + Math.random() * 0.8), a: o.a ?? 1, g: o.g ?? 6, drag: o.drag ?? 0.02, col: c, shrink: o.shrink ?? 1, grow: 0 });
    }
  }
  /** 연기·먼지 */
  puff(pos, col, n, o = {}) {
    const up = pos.clone().normalize();
    for (let i = 0; i < n; i++) { const d = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar((o.sp ?? 1.5) * Math.random()).addScaledVector(up, (o.up ?? 1) * (0.5 + Math.random())); const life = (o.life ?? 1.2) * (0.7 + Math.random() * 0.6); this.smoke.add({ px: pos.x, py: pos.y, pz: pos.z, vx: d.x, vy: d.y, vz: d.z, life, max: life, s: (o.size ?? 0.8) * (0.7 + Math.random() * 0.6), a: o.a ?? 0.45, g: o.g ?? -0.4, drag: 0.03, col: Array.isArray(col) ? col[i % col.length] : col, grow: o.grow ?? 1.4, shrink: 0 }); }
  }
  /** 작은 블록 파편 */
  debris(pos, cols, n, o = {}) {
    const up = pos.clone().normalize();
    for (let i = 0; i < n; i++) {
      const k = this.di; this.di = (this.di + 1) % this.DN; const p = this.d[k];
      const d = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(); if (o.dir) d.lerp(o.dir, 0.5).normalize();
      p.p = pos.clone(); p.v = d.multiplyScalar((o.sp ?? 4) * (0.5 + Math.random())).addScaledVector(up, (o.up ?? 4) * (0.6 + Math.random() * 0.6));
      p.life = (o.life ?? 1.4) * (0.7 + Math.random() * 0.6); p.max = p.life; p.s = (o.size ?? 0.09) * (0.6 + Math.random() * 0.9); p.rv = (Math.random() - 0.5) * 20; p.rot = Math.random() * 6; p.bounce = 0;
      this.deb.setColorAt(k, this.c.set(Array.isArray(cols) ? cols[i % cols.length] : cols));
    }
    this.deb.instanceColor.needsUpdate = true;
  }
  ring(center, normal, r0, r1, col, life = 0.5, o = {}) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 48), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: o.a ?? 0.8, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    m.position.copy(center); m.lookAt(center.clone().add(normal)); m.scale.setScalar(r0); this.scene.add(m); this.rings.push({ m, t: 0, life, r0, r1, a: o.a ?? 0.8 });
  }
  flash(pos, col, I = 20, dur = 0.25) { const L = this.lights[this.li]; this.li = (this.li + 1) % this.lights.length; L.l.position.copy(pos); L.l.color.set(col); L.l.intensity = I; L.t = dur; L.max = dur; L.I = I; }
  shake(a, t = 0.3) { this.shakeA = Math.max(this.shakeA, a); this.shakeT = Math.max(this.shakeT, t); }
  shakeOffset() { if (this.shakeT <= 0) return null; const k = this.shakeA * (this.shakeT > 0 ? 1 : 0); return new THREE.Vector3((Math.random() - 0.5) * k, (Math.random() - 0.5) * k, (Math.random() - 0.5) * k); }
  step(dt) {
    this.glow.step(dt); this.smoke.step(dt);
    for (let k = 0; k < this.DN; k++) {
      const p = this.d[k]; let s = 0;
      if (p.life > 0) {
        p.life -= dt; const up = p.p.clone().normalize(); p.v.addScaledVector(up, -14 * dt); p.p.addScaledVector(p.v, dt); p.rot += p.rv * dt;
        const gh = this.ground(up); if (p.p.length() < gh) { p.p.setLength(gh); const vn = p.v.dot(up); p.v.addScaledVector(up, -vn * 1.5); p.v.multiplyScalar(0.55); p.rv *= 0.6; }
        s = p.s * Math.min(1, p.life / p.max * 3);
      }
      this.m4.compose(p.p || this.v.set(0, 0, 0), this.q.setFromAxisAngle(this.ax, p.rot || 0), this.s.set(s, s, s)); this.deb.setMatrixAt(k, this.m4);
    }
    this.deb.instanceMatrix.needsUpdate = true;
    for (let i = this.rings.length - 1; i >= 0; i--) { const r = this.rings[i]; r.t += dt; const k = r.t / r.life; r.m.scale.setScalar(r.r0 + (r.r1 - r.r0) * (1 - Math.pow(1 - k, 3))); r.m.material.opacity = r.a * (1 - k); if (k >= 1) { this.scene.remove(r.m); r.m.geometry.dispose(); this.rings.splice(i, 1); } }
    for (const L of this.lights) { if (L.t > 0) { L.t -= dt; L.l.intensity = L.I * Math.max(0, L.t / L.max); } else L.l.intensity = 0; }
    this.shakeT -= dt; if (this.shakeT <= 0) this.shakeA = 0;
  }
}
