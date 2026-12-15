// 셀 팩토리 부드러운 효과: 점 스프라이트 (둥근 연기 · 별 · 고리 · 반짝이 · 물방울)
import * as THREE from 'three';

const FR = { soft: 0, star: 1, ring: 2, spark: 3, drop: 4, heart: 5 };
function atlas() {
  const N = 6, S = 64, c = document.createElement('canvas'); c.width = S * N; c.height = S; const x = c.getContext('2d');
  // 0 부드러운 공
  let g = x.createRadialGradient(32, 32, 0, 32, 32, 30); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.55, 'rgba(255,255,255,0.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, S, S);
  // 1 별 (외곽선 있음)
  x.save(); x.translate(S + 32, 32); x.beginPath(); for (let i = 0; i < 10; i++) { const r = i & 1 ? 11 : 26, a = -Math.PI / 2 + i * Math.PI / 5; x[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.fillStyle = '#fff'; x.fill(); x.lineWidth = 4; x.strokeStyle = 'rgba(27,21,48,0.9)'; x.stroke(); x.restore();
  // 2 고리 (거품)
  x.beginPath(); x.arc(S * 2 + 32, 32, 22, 0, 6.283); x.lineWidth = 6; x.strokeStyle = '#fff'; x.stroke(); x.beginPath(); x.arc(S * 2 + 24, 24, 5, 0, 6.283); x.fillStyle = '#fff'; x.fill();
  // 3 반짝이 (십자 빛)
  x.save(); x.translate(S * 3 + 32, 32); g = x.createRadialGradient(0, 0, 0, 0, 0, 30); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g;
  x.beginPath(); x.moveTo(0, -30); x.quadraticCurveTo(3, -3, 30, 0); x.quadraticCurveTo(3, 3, 0, 30); x.quadraticCurveTo(-3, 3, -30, 0); x.quadraticCurveTo(-3, -3, 0, -30); x.fill(); x.restore();
  // 4 물방울
  x.save(); x.translate(S * 4 + 32, 34); x.beginPath(); x.moveTo(0, -24); x.bezierCurveTo(14, -6, 18, 6, 0, 20); x.bezierCurveTo(-18, 6, -14, -6, 0, -24); x.fillStyle = '#fff'; x.fill(); x.restore();
  // 5 하트 (기쁨)
  x.save(); x.translate(S * 5 + 32, 30); x.beginPath(); x.moveTo(0, 20); x.bezierCurveTo(-30, 0, -14, -26, 0, -10); x.bezierCurveTo(14, -26, 30, 0, 0, 20); x.fillStyle = '#fff'; x.fill(); x.lineWidth = 4; x.strokeStyle = 'rgba(27,21,48,0.9)'; x.stroke(); x.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const VS = `attribute float size; attribute float alpha; attribute float frame; attribute float rot; attribute vec3 color;
varying vec3 vC; varying float vA; varying float vF; varying float vR; uniform float uScale;
void main(){ vC=color; vA=alpha; vF=frame; vR=rot; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_PointSize=size*uScale/max(0.1,-mv.z); gl_Position=projectionMatrix*mv; }`;
const FS = `uniform sampler2D map; varying vec3 vC; varying float vA; varying float vF; varying float vR;
void main(){ vec2 p=gl_PointCoord-0.5; float c=cos(vR), s=sin(vR); p=vec2(c*p.x-s*p.y, s*p.x+c*p.y)+0.5; if(p.x<0.0||p.x>1.0||p.y<0.0||p.y>1.0) discard;
 vec4 t=texture2D(map, vec2((p.x+vF)/6.0, 1.0-p.y)); vec3 col = vF==1.0||vF==5.0 ? mix(vec3(0.106,0.082,0.188), vC, step(0.5, t.r)) : vC*t.rgb; float a=t.a*vA; if(a<0.01) discard; gl_FragColor=vec4(col,a); }`;

export class FX {
  constructor(scene, max = 700) {
    this.max = max; this.list = []; this.map = atlas();
    this.sys = [false, true].map(add => {
      const geo = new THREE.BufferGeometry();
      for (const [n, k] of [['position', 3], ['color', 3], ['size', 1], ['alpha', 1], ['frame', 1], ['rot', 1]]) geo.setAttribute(n, new THREE.BufferAttribute(new Float32Array(max * k), k).setUsage(THREE.DynamicDrawUsage));
      const mat = new THREE.ShaderMaterial({ uniforms: { map: { value: this.map }, uScale: { value: 400 } }, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending });
      const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = add ? 6 : 5; scene.add(pts); return pts;
    });
    this._c = new THREE.Color();
  }
  setScale(h, fov) { const s = h / (2 * Math.tan(fov * Math.PI / 360)); this.sys.forEach(p => { p.material.uniforms.uScale.value = s; }); }
  // o: n, col(배열 가능), shape, size, size1, life, sp(퍼짐), up, g(중력), drag, add(더하기 섞기), vx/vz, spread(시작 위치 흩음), spin
  emit(x, y, z, o = {}) {
    const n = o.n ?? 6, cols = Array.isArray(o.col) ? o.col : [o.col || '#ffffff'];
    for (let i = 0; i < n && this.list.length < this.max; i++) {
      const a = Math.random() * 6.283, sp = (o.sp ?? 1) * (0.35 + Math.random() * 0.8), sd = o.spread || 0;
      this.list.push({ x: x + (Math.random() - 0.5) * sd, y: y + (Math.random() - 0.5) * sd * 0.5, z: z + (Math.random() - 0.5) * sd,
        vx: Math.cos(a) * sp + (o.vx || 0), vy: (o.up ?? 1) * (0.5 + Math.random() * 0.7), vz: Math.sin(a) * sp + (o.vz || 0),
        t: 0, life: (o.life ?? 0.8) * (0.7 + Math.random() * 0.6), s0: (o.size ?? 0.3) * (0.7 + Math.random() * 0.6), s1: o.size1 ?? (o.size ?? 0.3) * 1.6,
        c: cols[i % cols.length], f: FR[o.shape || 'soft'], g: o.g ?? 0, drag: o.drag ?? 0.9, add: !!o.add, r: Math.random() * 6.28, spin: (o.spin ?? 0) * (Math.random() - 0.5) * 2, a0: o.alpha ?? 1 });
    }
  }
  clear() { this.list.length = 0; }
  update(dt) {
    const L = this.list;
    for (let i = L.length - 1; i >= 0; i--) { const p = L[i]; p.t += dt; if (p.t >= p.life) { L[i] = L[L.length - 1]; L.pop(); continue; } const d = Math.pow(p.drag, dt * 10); p.vx *= d; p.vz *= d; p.vy = p.vy * d - p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += p.spin * dt; }
    for (const [si, sys] of this.sys.entries()) {
      const A = sys.geometry.attributes, pos = A.position.array, col = A.color.array, sz = A.size.array, al = A.alpha.array, fr = A.frame.array, ro = A.rot.array; let n = 0;
      for (const p of L) {
        if (p.add !== (si === 1)) continue;
        const k = p.t / p.life; this._c.set(p.c);
        pos[n * 3] = p.x; pos[n * 3 + 1] = p.y; pos[n * 3 + 2] = p.z; col[n * 3] = this._c.r; col[n * 3 + 1] = this._c.g; col[n * 3 + 2] = this._c.b;
        sz[n] = p.s0 + (p.s1 - p.s0) * k; al[n] = p.a0 * (k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85); fr[n] = p.f; ro[n] = p.r; n++;
      }
      sys.geometry.setDrawRange(0, n); for (const k in A) A[k].needsUpdate = true;
    }
  }
}
