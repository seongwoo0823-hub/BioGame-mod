// 효과: 빛을 받는 연기 · 불꽃 · 불똥 · 물방울 · 충격파 · 부스터 화염 · 타이어 자국 · 그림자 · 아이템 모양
// 모든 입자는 한 번에 그림(인스턴싱). 색은 선형 공간으로 계산하고 끝에서 톤매핑·색공간을 거침 (후처리가 있든 없든 같은 색)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { toonMat, toonU } from './toon.js';

const keep = o => { o.userData.cached = true; return o; };
// 색 이름 → 선형 rgb (문자열을 매번 풀지 않게 기억)
const _c = new THREE.Color(), colMemo = new Map();
const rgb = c => { let v = colMemo.get(c); if (!v) { _c.set(c); colMemo.set(c, v = [_c.r, _c.g, _c.b]); } return v; };
const lin = c => new THREE.Color(c);
const sat = x => x < 0 ? 0 : x > 1 ? 1 : x, step3 = (a, b, x) => { x = sat((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const PREMUL = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
// 조각 셰이더의 끝: C 색(선형, 1 넘으면 빛남) · A 세기 · G 뒤를 가리는 정도
const END = `gl_FragColor = vec4(C, 1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
gl_FragColor = vec4(gl_FragColor.rgb * A, G);`;
const NOISE = `float h21(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1,0)), f.x), mix(h21(i + vec2(0,1)), h21(i + vec2(1,1)), f.x), f.y); }`;

// 맵의 햇빛을 효과에도 똑같이 비춤
export const fxU = { sun: { value: new THREE.Vector3(0.4, 0.8, 0.4).normalize() }, sunC: { value: new THREE.Color(1, 0.96, 0.88) }, amb: { value: new THREE.Color(0.5, 0.56, 0.66) } };
export function setFxLight(track) {
  const th = track.theme, s = track.sun;
  if (s) { fxU.sun.value.copy(s.position); if (s.target) fxU.sun.value.sub(s.target.position); if (fxU.sun.value.lengthSq() < 1e-6) fxU.sun.value.set(0.4, 0.8, 0.4); fxU.sun.value.normalize(); }
  fxU.sunC.value.set(th.night ? '#8f98d8' : '#fff3dd').multiplyScalar(th.night ? 0.42 : 0.72);
  fxU.amb.value.set(th.sky[1]).lerp(new THREE.Color('#ffffff'), 0.45).multiplyScalar(th.night ? 0.2 : 0.42);
}

// ---------- 입자 그림 모음 (4×4 칸, 코드로 계산)
//  R·G = 겉면 방향(빛 계산용) · B = 속의 밝기 · A = 짙기
export const T = { SMOKE: 0, SMOKE2: 1, SMOKE3: 2, FIRE: 3, STREAK: 4, GLOW: 5, FLARE: 6, RING: 7, DROP: 8, CHUNK: 9, PAPER: 10, LEAF: 11, SNOW: 12, BUBBLE: 13, ARC: 14, SHARD: 15 };
let atlas = null;
function getAtlas() {
  if (atlas) return atlas;
  const N = 128, W = N * 4, D = new Uint8Array(W * W * 4), H = new Float32Array(N * N), A = new Float32Array(N * N), B = new Float32Array(N * N);
  const hash = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1); return a + (b - a) * f + (c - a) * g + (a - b - c + d) * f * g; };
  const fbm = (x, y, o = 4) => { let s = 0, a = 0.5, t = 0; for (let k = 0; k < o; k++) { s += noise(x, y) * a; t += a; a *= 0.52; x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; } return s / t; };
  // f(x, y, r) → [짙기, 속 밝기, 높이]
  const cell = (k, bump, f) => {
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = (i + 0.5) / N * 2 - 1, y = 1 - (j + 0.5) / N * 2, r = Math.hypot(x, y), q = f(x, y, r), n = j * N + i, edge = step3(1, 0.93, Math.max(Math.abs(x), Math.abs(y))); A[n] = sat(q[0]) * edge; B[n] = sat(q[1]); H[n] = q[2] ?? q[0]; }
    const ox = (k % 4) * N, oy = Math.floor(k / 4) * N;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const n = j * N + i, gx = (H[j * N + Math.min(N - 1, i + 1)] - H[j * N + Math.max(0, i - 1)]) * bump, gy = (H[Math.max(0, j - 1) * N + i] - H[Math.min(N - 1, j + 1) * N + i]) * bump, l = Math.sqrt(1 + gx * gx + gy * gy), o = ((oy + j) * W + ox + i) * 4;
      D[o] = (0.5 - gx / l * 0.5) * 255; D[o + 1] = (0.5 - gy / l * 0.5) * 255; D[o + 2] = B[n] * 255; D[o + 3] = A[n] * 255;
    }
  };
  for (let k = 0; k < 3; k++) cell(k, 16, (x, y, r) => { const n = fbm(x * 2.1 + k * 31 + 5, y * 2.1 + k * 13 + 3, 5), m = fbm(x * 4.3 + k * 7, y * 4.3 + 40, 3), d = 1 - r * 1.12 + (n - 0.5) * 1.15; return [step3(0, 0.85, d) * 0.92, 0.5 + n * 0.5, Math.sqrt(Math.max(0, 1 - r * r)) * 0.55 + n * 0.55 + m * 0.18]; });
  cell(T.FIRE, 12, (x, y, r) => { const n = fbm(x * 2.6 + 70, y * 2.6 + 20, 5), c = Math.abs(fbm(x * 3.4 + 9, y * 3.4 + 90, 3) - 0.5) * 2, d = 1 - r * 1.16 + (n - 0.5) * 1.3; return [step3(0.02, 0.6, d), step3(0.1, 1.05, d) * (1 - c * 0.55), n + (1 - r) * 0.5]; });
  cell(T.STREAK, 1, (x, y) => { const e = Math.exp(-((y * 9) ** 2)), l = step3(-1, 0.75, x) * step3(1, 0.86, x); return [e * l, 1, 0]; });
  cell(T.GLOW, 1, (x, y, r) => { const q = sat(1 - r); return [q * q * (0.35 + 0.65 * q * q), 1, 0]; });
  cell(T.FLARE, 1, (x, y, r) => { const q = sat(1 - r), s = Math.exp(-Math.abs(y) * 26) * (1 - Math.abs(x)) ** 4 + Math.exp(-Math.abs(x) * 26) * (1 - Math.abs(y)) ** 4; return [q ** 4 * 0.85 + q * q * 0.12 + s * 0.16, 1, 0]; });
  cell(T.RING, 1, (x, y, r) => [Math.exp(-(((r - 0.82) / 0.055) ** 2)) + Math.exp(-(((r - 0.7) / 0.16) ** 2)) * 0.28, 1, 0]);
  cell(T.DROP, 20, (x, y) => { const yy = y * 0.86 + 0.06, w = yy > 0 ? 0.52 * (1 - yy * 0.98) ** 0.62 : 0.52 * Math.sqrt(Math.max(0, 1 - (yy / 0.62) ** 2)), q = w > 0.001 ? Math.abs(x) / w : 9, h = Math.sqrt(Math.max(0, 1 - q * q)); const hl = Math.exp(-(((x + 0.16) / 0.1) ** 2 + ((yy + 0.02) / 0.16) ** 2)); return [q < 1 ? 0.42 + 0.5 * (1 - h) + hl * 0.6 : 0, hl, h * 0.7]; });
  cell(T.CHUNK, 5, (x, y) => { let d = 9; const nn = 6; let a0 = 0; for (let i = 0; i < nn; i++) { const a = i / nn * 6.283 + hash(i, 3) * 0.6, rr = 0.55 + hash(i, 8) * 0.3, q = rr - (x * Math.cos(a) + y * Math.sin(a)); if (q < d) { d = q; a0 = i; } } return [step3(0, 0.05, d), 0.5 + 0.5 * hash(a0, 21), Math.min(d, 0.3) * 2.2]; });
  cell(T.PAPER, 1, (x, y) => [step3(0, 0.05, 0.62 - Math.abs(x)) * step3(0, 0.05, 0.38 - Math.abs(y)), 1, x * 0.1]);
  cell(T.LEAF, 6, (x, y) => { const w = 0.42 * Math.sqrt(Math.max(0, 1 - (x / 0.9) ** 2)) * (1 - 0.2 * x), q = Math.abs(y) / Math.max(w, 0.001); return [step3(1, 0.88, q) * (Math.abs(x) < 0.9 ? 1 : 0), 1 - Math.exp(-((y * 40) ** 2)) * 0.5, 0.3 * (1 - q)]; });
  cell(T.SNOW, 10, (x, y, r) => { const n = fbm(x * 5 + 3, y * 5 + 8, 3), d = 0.75 - r + (n - 0.5) * 0.5; return [step3(0, 0.4, d), 0.8, Math.sqrt(Math.max(0, 1 - r * r)) * 0.5 + n * 0.4]; });
  cell(T.BUBBLE, 14, (x, y, r) => { const q = r / 0.86, rim = q < 1 ? q ** 7 : 0, hl = Math.exp(-(((x + 0.32) / 0.13) ** 2 + ((y - 0.36) / 0.1) ** 2)), h2 = Math.exp(-(((x - 0.38) / 0.16) ** 2 + ((y + 0.42) / 0.07) ** 2)) * 0.4; return [(q < 1 ? 0.07 + rim * 0.75 : step3(1.06, 1, q) * 0.8) + hl + h2, sat(hl * 1.4 + h2), Math.sqrt(Math.max(0, 1 - q * q)) * 0.9]; });
  { const P = []; let px = -0.92, py = 0; for (let i = 1; i <= 7; i++) { const nx = -0.92 + i * 0.263, ny = i === 7 ? 0 : (hash(i, 55) - 0.5) * 0.7; P.push([px, py, nx, ny, 1]); if (i === 3 || i === 5) P.push([px, py, px + 0.25, py + (hash(i, 9) - 0.5) * 1.1, 0.5]); px = nx; py = ny; }
    cell(T.ARC, 1, (x, y) => { let v = 0; for (const [a, b, c, d, s] of P) { const ex = c - a, ey = d - b, u = sat(((x - a) * ex + (y - b) * ey) / (ex * ex + ey * ey)), q = Math.hypot(x - a - ex * u, y - b - ey * u); v = Math.max(v, s * (Math.exp(-((q / 0.022) ** 2)) + Math.exp(-q * 15) * 0.38)); } return [v, v, 0]; }); }
  cell(T.SHARD, 1, (x, y) => { const d = Math.min(0.62 - x * 0.35 - y * 0.95, 0.5 + x * 0.98 - y * 0.05, 0.55 - x * 0.62 + y * 0.82); return [d > 0 ? 0.3 + 0.28 * step3(-0.9, 0.9, x + y) + Math.exp(-((d / 0.06) ** 2)) * 0.34 * step3(-0.6, 0.5, y - x) : step3(-0.04, 0, d) * 0.3, Math.exp(-((d / 0.07) ** 2)), x * 0.05 + y * 0.08]; });
  atlas = new THREE.DataTexture(D, W, W, THREE.RGBAFormat); atlas.generateMipmaps = true; atlas.minFilter = THREE.LinearMipmapLinearFilter; atlas.magFilter = THREE.LinearFilter; atlas.needsUpdate = true; keep(atlas);
  return atlas;
}

// ---------- 입자 종류 (미리 만들어 두어 뿌릴 때마다 새 물건을 만들지 않음)
//  tile(-1 = 연기 셋 중 하나) · grav 중력 · grow 커지는 배수 · drag 공기 저항 · vr 도는 빠르기 · add 빛(0~1) · heat 불덩이 온도 · st 길게 늘임(-1 = 팔랑거림) · al 짙기 · in 나타나는 시간(비율) · cv 사라지는 곡선
const K = (tile, o) => ({ tile, grav: 0, grow: 1, drag: 0, vr: 0, add: 0, heat: 0, st: 0, al: 1, in: 0.06, cv: 1.3, ...o });
export const FX = {
  tyre: K(-1, { grav: -0.9, grow: 3.6, drag: 1.9, vr: 1.4, al: 0.34, in: 0.14, cv: 1.5 }),
  puff: K(-1, { grav: -0.7, grow: 3.0, drag: 2.6, vr: 1.2, al: 0.42, in: 0.08, cv: 1.5 }),
  dust: K(-1, { grav: -0.3, grow: 4.0, drag: 2.2, vr: 1.0, al: 0.30, in: 0.12, cv: 1.6 }),
  ground: K(-1, { grav: 0.2, grow: 3.4, drag: 3.6, vr: 0.8, al: 0.42, in: 0.05, cv: 1.4 }),
  wisp: K(-1, { grav: -0.4, grow: 2.6, drag: 1.2, vr: 1.0, al: 0.13, in: 0.2, cv: 1.4 }),
  black: K(-1, { grav: -2.4, grow: 3.4, drag: 1.5, vr: 0.9, al: 0.62, in: 0.25, cv: 1.5 }),
  fire: K(T.FIRE, { grav: -2.6, grow: 2.3, drag: 3.4, vr: 1.6, al: 0.95, heat: 1, in: 0.03, cv: 1.1 }),
  jet: K(T.FIRE, { grav: -1, grow: 0.5, drag: 2, vr: 5, add: 1, al: 0.5, in: 0.02, cv: 1.2 }),
  spark: K(T.STREAK, { grav: 15, drag: 0.6, add: 1, st: 0.30, in: 0, cv: 0.7 }),
  ember: K(T.GLOW, { grav: 5, drag: 1.4, add: 1, in: 0, cv: 0.8 }),
  glow: K(T.GLOW, { add: 1, in: 0, cv: 1 }),
  flare: K(T.FLARE, { add: 1, in: 0, cv: 1, grow: 1.5 }),
  ring: K(T.RING, { add: 1, in: 0, cv: 1.6, grow: 3.2, al: 0.7 }),
  drop: K(T.DROP, { grav: 13, drag: 0.5, in: 0, cv: 0.6, st: 0.03 }),
  spray: K(-1, { grav: 3, grow: 2.8, drag: 2.4, vr: 1.5, al: 0.26, in: 0.05, cv: 1.3 }),
  chunk: K(T.CHUNK, { grav: 19, drag: 0.3, vr: 12, in: 0, cv: 0.4 }),
  paper: K(T.PAPER, { grav: 3.4, drag: 1.5, vr: 9, st: -1, in: 0, cv: 0.4 }),
  leaf: K(T.LEAF, { grav: 2.4, drag: 1.6, vr: 5, st: -1, in: 0, cv: 0.5 }),
  snow: K(T.SNOW, { grav: 8, drag: 1.1, vr: 3, in: 0, cv: 0.7, al: 0.9 }),
  bubble: K(T.BUBBLE, { grav: -1.6, drag: 1.5, grow: 1.5, in: 0.1, cv: 0.5, al: 0.9 }),
  arc: K(T.ARC, { add: 1, in: 0, cv: 0.6, grow: 1.1 }),
  shard: K(T.SHARD, { grav: 11, drag: 0.7, vr: 9, add: 0.35, st: -1, in: 0, cv: 0.6 }),
  mote: K(T.GLOW, { grav: -1.4, drag: 1.1, add: 1, in: 0.1, cv: 0.9 }),
};

// ---------- 입자: 화면을 보는 네모 그림을 한 번에 그림 (연기와 빛을 같이)
const ST = 16;
export class Particles {
  constructor(max = 1200) {
    this.max = max; this.head = 0; this.rate = 1;
    const g = this.geo = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.O = new Float32Array(max * ST); const ib = this.ib = new THREE.InstancedInterleavedBuffer(this.O, ST).setUsage(THREE.DynamicDrawUsage);
    for (const [n, k, o] of [['iP', 3, 0], ['iV', 3, 3], ['iC', 4, 6], ['iA', 4, 10], ['iB', 2, 14]]) g.setAttribute(n, new THREE.InterleavedBufferAttribute(ib, k, o));
    const F = k => new Float32Array(max * k);
    this.pos = F(3); this.vel = F(3); this.col = F(3); this.life = F(1); this.life0 = F(1); this.size = F(1); this.rot = F(1); this.vr = F(1); this.tile = F(1); this.al = F(1); this.kind = new Array(max).fill(FX.glow);
    const m = new THREE.ShaderMaterial({
      ...PREMUL, uniforms: { map: { value: getAtlas() }, uSun: fxU.sun, uSunC: fxU.sunC, uAmb: fxU.amb },
      vertexShader: `attribute vec3 iP, iV; attribute vec4 iC, iA; attribute vec2 iB; uniform vec3 uSun; varying vec4 vC; varying vec2 vU, vB, vR; varying vec3 vL;
        void main(){ vC = iC; vB = iB; vec4 mv = viewMatrix * vec4(iP, 1.); vec2 q = position.xy; float s = min(iA.x, -mv.z * .5), tl = iA.z; vec2 off; float c = cos(iA.y), n = sin(iA.y); vR = vec2(c, n);
          if (iA.w > .001) { vec2 v = (viewMatrix * vec4(iV, 0.)).xyz.xy; float l = length(v); vec2 d = l > .001 ? v / l : vec2(1., 0.); off = d * q.x * s * (1. + iA.w * l) + vec2(-d.y, d.x) * q.y * s; vR = d; }
          else { if (iA.w < -.5) q.y *= max(.12, abs(cos(iA.y * 1.7))); off = vec2(c * q.x - n * q.y, n * q.x + c * q.y) * s; }
          mv.xy += off; vU = (vec2(mod(tl, 4.), floor(tl / 4.)) + vec2(position.x, -position.y) * .985 + .5) / 4.; vL = (viewMatrix * vec4(uSun, 0.)).xyz;
          // 카메라 바로 앞은 흐리게 · 깊이는 살짝 앞으로 (바닥에 잘린 자국이 안 보이게)
          vC.a *= smoothstep(2.6, 6., -mv.z);
          gl_Position = projectionMatrix * mv; vec4 p2 = projectionMatrix * (mv + vec4(0., 0., min(s * .55, -mv.z * .4), 0.)); gl_Position.z = p2.z / p2.w * gl_Position.w; }`,
      fragmentShader: `uniform sampler2D map; uniform vec3 uSunC, uAmb; varying vec4 vC; varying vec2 vU, vB, vR; varying vec3 vL;
        void main(){ vec4 t = texture2D(map, vU); float A = t.a * vC.a; if (A < .004) discard;
          vec2 n = t.rg * 2. - 1.; n = vec2(vR.x * n.x - vR.y * n.y, vR.y * n.x + vR.x * n.y); vec3 N = vec3(n, sqrt(max(.05, 1. - dot(n, n))));
          float l = dot(N, vL) * .5 + .5, back = max(0., -vL.z) * (1. - t.a) * .9;
          vec3 C = vC.rgb * (uAmb * (.72 + .28 * N.y) + uSunC * (l * l + back));
          C = mix(C, vC.rgb * (.5 + t.b * 1.9), vB.x);
          float h = vB.y * t.b * 1.35; C += mix(vec3(1., .13, .015), vec3(1., .62, .2), smoothstep(.15, .95, h)) * h * h * 7.;
          float G = A * (1. - vB.x); ${END} }`,
    });
    this.points = new THREE.Mesh(g, m); this.points.frustumCulled = false; this.points.renderOrder = 6; g.instanceCount = 0;
  }
  // k = FX 의 종류 하나
  emit(x, y, z, vx, vy, vz, color, size, life, k = FX.glow, al = 1) {
    const i = this.head; this.head = (i + 1) % this.max;
    const P = this.pos, V = this.vel, C = this.col, j = i * 3, c = rgb(color);
    P[j] = x; P[j + 1] = y; P[j + 2] = z; V[j] = vx; V[j + 1] = vy; V[j + 2] = vz; C[j] = c[0]; C[j + 1] = c[1]; C[j + 2] = c[2];
    this.size[i] = size; this.life[i] = this.life0[i] = life; this.kind[i] = k; this.al[i] = k.al * al;
    this.tile[i] = k.tile < 0 ? Math.floor(Math.random() * 3) : k.tile; this.rot[i] = k.st > 0 || k === FX.flare ? 0 : Math.random() * 6.283; this.vr[i] = (Math.random() - 0.5) * 2 * k.vr;
  }
  // 사방으로 (up 높이, lift 위로 솟는 정도, flat 바닥을 따라 퍼짐)
  burst(p, color, n, speed, size, life, k, up = 0.6, lift = 0.25, flat = false) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, b = flat ? Math.random() * 0.22 : Math.random() * 2.2 - 0.6, v = speed * (0.35 + Math.random() * 0.65), h = Math.cos(b) * v;
      this.emit(p.x, p.y + up, p.z, Math.cos(a) * h, Math.sin(b) * v + speed * lift, Math.sin(a) * h, typeof color === 'string' ? color : color[i % color.length], size * (0.65 + Math.random() * 0.7), life * (0.6 + Math.random() * 0.6), k);
    }
  }
  pop(p, k, color, size, life = 0.3, up = 0.8, al = 1) { this.emit(p.x, p.y + up, p.z, 0, 0, 0, color, size, life, k, al); }
  update(dt) {
    let n = 0; const P = this.pos, V = this.vel, C = this.col, O = this.O;
    for (let i = 0; i < this.max; i++) {
      if (this.life[i] <= 0 || (this.life[i] -= dt) <= 0) continue;
      const j = i * 3, k = this.kind[i], u = 1 - this.life[i] / this.life0[i], dr = k.drag ? Math.exp(-k.drag * dt) : 1, e = 1 - u;
      V[j] *= dr; V[j + 1] = V[j + 1] * dr - k.grav * dt; V[j + 2] *= dr; P[j] += V[j] * dt; P[j + 1] += V[j + 1] * dt; P[j + 2] += V[j + 2] * dt; this.rot[i] += this.vr[i] * dt;
      const o = n * ST, fade = (k.in > 0 ? Math.min(1, u / k.in) : 1) * (k.cv === 1 ? e : Math.pow(e, k.cv));
      O[o] = P[j]; O[o + 1] = P[j + 1]; O[o + 2] = P[j + 2]; O[o + 3] = V[j]; O[o + 4] = V[j + 1]; O[o + 5] = V[j + 2];
      O[o + 6] = C[j]; O[o + 7] = C[j + 1]; O[o + 8] = C[j + 2]; O[o + 9] = fade * this.al[i];
      O[o + 10] = this.size[i] * (1 + (k.grow - 1) * (1 - e * e)); O[o + 11] = this.rot[i]; O[o + 12] = this.tile[i]; O[o + 13] = k.st; O[o + 14] = k.add; O[o + 15] = k.heat ? k.heat * Math.max(0, 1 - u * 1.75) : 0;
      n++;
    }
    this.geo.instanceCount = n; this.points.visible = n > 0;
    if (n) { this.ib.clearUpdateRanges(); this.ib.addUpdateRange(0, n * ST); this.ib.needsUpdate = true; }
  }
}

// ---------- 바닥을 따라 퍼지는 물결: 먼지 고리(energy 0) · 힘의 고리(energy 1). 한 번에 그림
const planeGeo = () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _m = new THREE.Matrix4();
export class Waves {
  constructor(n = 12) {
    this.n = n; this.i = 0; this.list = Array.from({ length: n }, () => ({ t: 1, d: 1, s: 1, p: new THREE.Vector3(), q: new THREE.Quaternion() }));
    const g = planeGeo(); this.c = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage); this.e = new THREE.InstancedBufferAttribute(new Float32Array(n), 1).setUsage(THREE.DynamicDrawUsage); g.setAttribute('iC', this.c); g.setAttribute('iE', this.e);
    this.g = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ ...PREMUL, side: THREE.DoubleSide, uniforms: { uSunC: fxU.sunC, uAmb: fxU.amb },
      vertexShader: 'attribute vec4 iC; attribute float iE; varying vec4 vC; varying vec2 vU; varying float vE; void main(){ vC = iC; vE = iE; vU = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform vec3 uSunC, uAmb; varying vec4 vC; varying vec2 vU; varying float vE; ${NOISE}
        void main(){ float r = length(vU), k = vC.a; if (r > 1. || k >= 1.) discard; float a = atan(vU.y, vU.x), n = vn(vec2(a * 5., r * 5. - k * 3.)) * .6 + vn(vec2(a * 13. + 4., r * 11.)) * .4;
          float w = mix(.5, .16, k), dust = smoothstep(1., .9 - .1 * n, r) * smoothstep(1. - w * 1.9, 1. - w * .4, r) * (.3 + .9 * n) * (1. - k) * (1. - k);
          float e = exp(-pow((r - .8) / mix(.13, .085, k), 2.)) * (.35 + .3 * n) + exp(-pow((r - .62) / .2, 2.)) * .2 * n; e *= (1. - k) * (1. - k) * smoothstep(1., .9, r);
          vec3 C = mix(vC.rgb * (uAmb + uSunC * .55), vC.rgb * 1.7, vE); float A = mix(dust * .6, e, vE), G = A * (1. - vE); ${END} }` }), n);
    this.g.frustumCulled = false; this.g.renderOrder = 4; this.g.count = 0;
  }
  add(p, quat, color, size = 7, dur = 0.45, energy = 1, up = 0.1) { const w = this.list[this.i = (this.i + 1) % this.n]; w.t = 0; w.d = dur; w.s = size; w.e = energy; w.c = rgb(color); if (quat) w.q.copy(quat); else w.q.identity(); w.p.set(0, up, 0).applyQuaternion(w.q).add(p); }
  update(dt) {
    let n = 0;
    for (const w of this.list) { if (w.t >= w.d) continue; w.t += dt; const k = w.t / w.d; if (k >= 1) continue; const s = w.s * (0.12 + 0.88 * (1 - (1 - k) ** 2.6)); this.g.setMatrixAt(n, _m.compose(w.p, w.q, _s.set(s, s, s))); this.c.setXYZW(n, w.c[0], w.c[1], w.c[2], k); this.e.setX(n, w.e); n++; }
    this.g.count = n; this.g.visible = n > 0; if (n) this.g.instanceMatrix.needsUpdate = this.c.needsUpdate = this.e.needsUpdate = true;
  }
}

// ---------- 타이어 자국: 가장자리가 흐린 고무 자국. 시간이 지나면 셰이더가 알아서 옅어짐
export class Skids {
  constructor(max = 1200, color = '#15151a', al = 0.62) {
    this.max = max; this.i = 0; this.n = 0; const g = this.geo = new THREE.BufferGeometry();
    this.p = new THREE.BufferAttribute(new Float32Array(max * 12), 3).setUsage(THREE.DynamicDrawUsage); this.a = new THREE.BufferAttribute(new Float32Array(max * 16), 4).setUsage(THREE.DynamicDrawUsage);   // 옆 · 길이 · 세기 · 생긴 때
    const idx = new Uint32Array(max * 6); for (let k = 0; k < max; k++) idx.set([k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3], k * 6);
    g.setAttribute('position', this.p); g.setAttribute('a', this.a); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.setDrawRange(0, 0);
    this.u = { t: { value: 0 }, c: { value: lin(color) }, k: { value: al } };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...PREMUL, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, uniforms: this.u,
      vertexShader: 'attribute vec4 a; uniform float t; varying vec3 v; void main(){ v = vec3(a.xy, a.z * (1. - smoothstep(7., 20., t - a.w))); vec4 m = viewMatrix * vec4(position, 1.); v.z *= 1. - smoothstep(60., 120., -m.z); gl_Position = projectionMatrix * m; gl_Position.z -= .012 * gl_Position.w / max(2., -m.z); }',
      fragmentShader: `uniform vec3 c; uniform float k; varying vec3 v; ${NOISE} void main(){ float e = 1. - abs(v.x), g = vn(vec2(v.x * 9., v.y * 2.3)); float A = smoothstep(0., .34, e) * (.62 + .38 * g) * (.86 + .14 * step(.5, fract(v.x * 2.5 + .25))) * v.z * k; if (A < .01) discard; vec3 C = c; float G = A; ${END} }` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 1;
  }
  // a0,a1 앞 자리의 왼쪽·오른쪽 끝, b0,b1 지금 자리. s 는 길이(무늬가 이어지게), k0/k1 세기
  add(a0, a1, b0, b1, s0, s1, k0, k1) {
    const n = this.i, o = n * 4, P = this.p, A = this.a, t = this.u.t.value; this.i = (n + 1) % this.max; this.n = Math.min(this.max, this.n + 1);
    P.setXYZ(o, a0.x, a0.y, a0.z); P.setXYZ(o + 1, a1.x, a1.y, a1.z); P.setXYZ(o + 2, b1.x, b1.y, b1.z); P.setXYZ(o + 3, b0.x, b0.y, b0.z);
    A.setXYZW(o, -1, s0, k0, t); A.setXYZW(o + 1, 1, s0, k0, t); A.setXYZW(o + 2, 1, s1, k1, t); A.setXYZW(o + 3, -1, s1, k1, t);
    P.addUpdateRange(o * 3, 12); A.addUpdateRange(o * 4, 16); P.needsUpdate = A.needsUpdate = true; this.geo.setDrawRange(0, this.n * 6);
  }
  update(dt) { this.u.t.value += dt; this.mesh.visible = this.n > 0; }
}

// ---------- 부스터 화염: 속(밝은 심) + 겉(흔들리는 불길) 두 겹
const flameGeoFor = pts => {
  const mk = (prof, ly) => { const b = new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), 14); b.rotateX(-Math.PI / 2); const n = b.attributes.position.count; b.setAttribute('ly', new THREE.BufferAttribute(new Float32Array(n).fill(ly), 1)); return b; };
  const outer = mk([[0.1, 0], [0.17, 0.05], [0.205, 0.16], [0.2, 0.34], [0.155, 0.56], [0.09, 0.78], [0.03, 0.94], [0, 1]], 0), core = mk([[0.085, 0], [0.11, 0.05], [0.1, 0.16], [0.065, 0.32], [0.02, 0.47], [0, 0.52]], 1), gs = [];
  for (const p of pts) for (const b of [outer, core]) { const g = b.clone(), n = g.attributes.position.count, o = new Float32Array(n * 3); for (let i = 0; i < n; i++) { o[i * 3] = p.x; o[i * 3 + 1] = p.y; o[i * 3 + 2] = p.z; } g.setAttribute('org', new THREE.BufferAttribute(o, 3)); gs.push(g); }
  const r = mergeGeometries(gs); for (const g of [...gs, outer, core]) g.dispose(); return r;
};
// [속 색, 겉 색, 끝 색]
export const FLAME = { mini: ['#ffc46a', '#ff7a1c', '#ff3a08'], nitro: ['#7fc8ff', '#1f6dff', '#ff7a24'], exceed: ['#ffb0f4', '#b637ff', '#4a2bff'], draft: ['#dff3ff', '#a8d6ff', '#ffffff'] };
export function makeFlames(vis) {
  const pts = vis.flames.length ? vis.flames : [new THREE.Vector3(0, 0.6, -1.2)];
  const U = { k: { value: 0 }, w: { value: 1 }, t: { value: 0 }, a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, e: { value: new THREE.Color() } };
  const m = new THREE.ShaderMaterial({ ...PREMUL, side: THREE.DoubleSide, uniforms: U,
    vertexShader: `attribute vec3 org; attribute float ly; uniform float k, t, w; varying float vZ, vA, vL; varying vec3 vN, vP;
      void main(){ float z = -position.z; vZ = z; vL = ly; float fl = .9 + .1 * sin(t * 57. + org.x * 9.) + .06 * sin(t * 91.);
        float wob = 1. + (.12 * sin(z * 9. - t * 41. + org.x * 9.) + .07 * sin(z * 17. - t * 63.)) * z * (1. - ly * .6);
        vec3 p = org + vec3(position.xy * w * wob * (.72 + .45 * k), position.z * k * 2.25 * fl); p.x += sin(z * 6. - t * 23. + org.x * 4.) * .045 * z * z * k; p.y += z * z * .1 * k; vA = atan(position.y, position.x);
        vec4 mv = modelViewMatrix * vec4(p, 1.); vN = normalize(normalMatrix * normal); vP = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float t, k; uniform vec3 a, b, e; varying float vZ, vA, vL; varying vec3 vN, vP; ${NOISE}
      void main(){ float f = abs(dot(normalize(vN), vP)); float n = vn(vec2(vA * 2.2 + 3., vZ * 5. - t * 16.)) * .65 + vn(vec2(vA * 4.5, vZ * 12. - t * 27.)) * .35;
        float body = f * f * (1.15 - vZ); vec3 C; float A;
        if (vL > .5) { float dia = .75 + .25 * sin(vZ * 46. - 1.); A = smoothstep(.0, .7, f) * smoothstep(.52, .2, vZ); C = mix(a, vec3(1.), .6) * 3.6 * dia; }
        else { A = smoothstep(.1, .8, body + (n - .5) * (.35 + vZ * .9)) * (1. - smoothstep(.55, 1., vZ)) * .85; C = mix(mix(b, a, body * .8), e, smoothstep(.3, .8, vZ + (n - .5) * .5)) * (1.3 + body * 1.3); }
        A *= min(1., k * 1.6); float G = A * .12; ${END} }` });
  const mesh = new THREE.Mesh(flameGeoFor(pts), m); mesh.visible = false; mesh.frustumCulled = false; mesh.renderOrder = 7; vis.root.add(mesh);
  let cur = 0, last = '';
  return { mesh, pts, set(k, t, kind = 'nitro', dt = 0.016) {
    cur += (k - cur) * Math.min(1, dt * (k > cur ? 24 : 8)); mesh.visible = cur > 0.03; if (!mesh.visible) return;
    if (kind && kind !== last && k > 0) { last = kind; const [a, b, e] = kind === 'nitro' && vis.flameCol || FLAME[kind]; U.a.value.set(a); U.b.value.set(b); U.e.value.set(e || b); }
    U.k.value = cur; U.t.value = t; U.w.value = kind === 'exceed' ? 1.35 : kind === 'nitro' ? 1.15 : 0.95;
  } };
}

// ---------- 리본 궤적: 부스터를 쓸 때 꼬리등이 길게 남는 빛줄기
export class Trails {
  constructor(max = 16, seg = 20) {
    this.max = max; this.seg = seg; this.list = []; const n = max * seg * 2, g = this.geo = new THREE.BufferGeometry(); this.p = new Float32Array(n * 3); this.c = new Float32Array(n * 4);
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(this.c, 4).setUsage(THREE.DynamicDrawUsage));
    const u = new Float32Array(n); for (let i = 0; i < n; i++) u[i] = i % 2 ? 1 : -1; g.setAttribute('side', new THREE.BufferAttribute(u, 1));
    const idx = []; for (let r = 0; r < max; r++) for (let k = 0; k < seg - 1; k++) { const a = (r * seg + k) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...PREMUL, side: THREE.DoubleSide,
      vertexShader: 'attribute vec4 color; attribute float side; varying vec4 vC; varying float vS; void main(){ vC = color; vS = side; gl_Position = projectionMatrix * viewMatrix * vec4(position,1.); }',
      fragmentShader: `varying vec4 vC; varying float vS; void main(){ float e = 1. - vS * vS; e *= e * e; vec3 C = mix(vC.rgb, vec3(1.), e * .18) * 1.15; float A = vC.a * vC.a * e * .3, G = 0.; if (A < .004) discard; ${END} }` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; this.mesh.visible = false;
  }
  get() { if (this.list.length >= this.max) return null; const t = { id: this.list.length, n: 0, h: Array.from({ length: this.seg }, () => ({ x: new THREE.Vector3(), r: new THREE.Vector3(), a: 0, c: null, w: 0 })) }; this.list.push(t); return t; }
  // on = 새 점을 더할지, w = 반폭
  push(t, p, R, on, color, w, dt) {
    if (!t || (!t.n && !on)) return; const h = t.h; t.dirty = true;
    for (let i = 0; i < t.n; i++) h[i].a -= dt * 2.6; while (t.n && h[t.n - 1].a <= 0) t.n--;
    if (!on) return; if (t.n && h[0].x.distanceToSquared(p) > 100) t.n = 0;
    if (!(t.n > 1 && h[1].x.distanceToSquared(p) < 0.8)) { const q = h.pop(); h.unshift(q); t.n = Math.min(this.seg, t.n + 1); }
    const q = h[0]; q.x.copy(p); q.r.copy(R); q.a = 1; q.c = rgb(color); q.w = w;
  }
  update() {
    let any = false, live = false; const P = this.p, C = this.c, S = this.seg;
    for (const t of this.list) {
      if (t.n) live = true; if (!t.dirty) continue; any = true;
      for (let k = 0; k < S; k++) { const q = t.n ? t.h[Math.min(k, t.n - 1)] : null, b = (t.id * S + k) * 2; for (let s = 0; s < 2; s++) { const i = (b + s) * 3, j = (b + s) * 4; if (!q) { C[j + 3] = 0; continue; } const w = q.w * (0.25 + 0.75 * Math.sin(Math.PI * Math.min(1, 0.12 + 0.88 * (1 - q.a)))) * (s ? 1 : -1); P[i] = q.x.x + q.r.x * w; P[i + 1] = q.x.y + q.r.y * w; P[i + 2] = q.x.z + q.r.z * w; C[j] = q.c[0]; C[j + 1] = q.c[1]; C[j + 2] = q.c[2]; C[j + 3] = k >= t.n ? 0 : Math.max(0, q.a); } }
      if (!t.n) t.dirty = false;
    }
    this.mesh.visible = live; if (any) this.geo.attributes.position.needsUpdate = this.geo.attributes.color.needsUpdate = true;
  }
}

// ---------- 속도감: 화면 가장자리에서만 옅게 스치는 빛줄기 (가운데 길은 가리지 않음)
export function makeSpeedLines(n = 60) {
  const s = [], e = [], idx = []; for (let i = 0; i < n; i++) { const a = (i + Math.random()) / n * 6.283, sd = Math.random(), sp = 0.7 + Math.random() * 0.8; for (let k = 0; k < 4; k++) { s.push(a, sd, sp); e.push(k >> 1, k % 2 * 2 - 1, 0); } const b = i * 4; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(e, 3)); g.setAttribute('s', new THREE.Float32BufferAttribute(s, 3)); g.setIndex(idx);
  const U = { t: { value: 0 }, k: { value: 0 }, asp: { value: 1.78 }, c: { value: new THREE.Color(1, 1, 1) } };
  const m = new THREE.ShaderMaterial({ ...PREMUL, depthTest: false, side: THREE.DoubleSide, uniforms: U,
    vertexShader: `attribute vec3 s; uniform float t, k, asp; varying vec2 v; void main(){ float u = fract(s.y + t * s.z * 1.9), q = u * u; vec2 d = vec2(cos(s.x), sin(s.x)); float r = .62 + q * 1.1 + position.x * (.05 + .3 * q) * (.5 + k); vec2 p = d * r * vec2(max(1., asp) * .62, .98) + vec2(-d.y, d.x) * position.y * (.0012 + .003 * q) * vec2(1., 1.); p.x /= max(1., asp) * .62; v = vec2(position.y, k * smoothstep(.0, .35, u) * (1. - position.x * .8)); gl_Position = vec4(p, 0., 1.); }`,
    fragmentShader: `uniform vec3 c; varying vec2 v; void main(){ float A = (1. - abs(v.x)) * v.y * .30, G = A * .35; vec3 C = c * 1.1; ${END} }` });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 20; mesh.visible = false;
  return { mesh, set(k, t, col, asp) { U.k.value += (k - U.k.value) * 0.1; U.t.value = t; U.asp.value = asp || 1.78; if (col) U.c.value.set(col); mesh.visible = U.k.value > 0.02; } };
}

// ---------- 카트 밑 그늘: 차체 모양의 부드러운 얼룩. 카트 수만큼을 한 번에 그림
export class Shadows {
  constructor(n, k = 0.5) {
    const g = planeGeo(); this.a = new THREE.InstancedBufferAttribute(new Float32Array(n), 1).setUsage(THREE.DynamicDrawUsage); g.setAttribute('iA', this.a);
    this.g = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ ...PREMUL, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: { k: { value: k } },
      vertexShader: 'attribute float iA; varying vec2 v; varying float a; void main(){ v = uv * 2. - 1.; a = iA; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform float k; varying vec2 v; varying float a; void main(){ vec2 q = max(abs(v) - vec2(.36, .46), 0.) / vec2(.64, .54); float d = 1. - smoothstep(0., 1., length(q)); float A = d * d * a * k; if (A < .005) discard; gl_FragColor = vec4(vec3(.012, .014, .03) * A, A); }` }), n);
    this.g.frustumCulled = false; this.g.renderOrder = 1; for (let i = 0; i < n; i++) this.hide(i);
  }
  set(i, p, q, al, sc) { this.g.setMatrixAt(i, _m.compose(p, q, _s.set(2.55 * sc, 1, 3.3 * sc))); this.a.setX(i, al); }
  hide(i) { this.g.setMatrixAt(i, _m.makeScale(0, 0, 0)); this.a.setX(i, 0); }
  flush() { this.g.instanceMatrix.needsUpdate = this.a.needsUpdate = true; }
}

// ---------- 모양 만들기: [기하, 색, 종류(0 무광 · .5 도장 · 1 금속)]
function paintGeo(list) {
  const gs = list.map(([g, color, kind = 0.5]) => { const n = g.attributes.position.count, c = new THREE.Color(color), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('kind', new THREE.BufferAttribute(new Float32Array(n).fill(kind), 1)); g.deleteAttribute('uv'); if (!g.index) g.setIndex([...Array(n).keys()]); return g; });
  const r = mergeGeometries(gs); gs.forEach(g => g.dispose()); return keep(r);
}
const geoMemo = new Map(), memo = (k, f) => { let g = geoMemo.get(k); if (!g) geoMemo.set(k, g = f()); return g; };   // 한 번 만든 모양은 계속 씀 (쓸 때마다 멈칫하지 않게)
const solid = g => { const m = new THREE.Mesh(g, toonMat()); m.castShadow = true; return m; };
const lat = (pts, n = 24) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n);
const sph = (r, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, n = 16) => new THREE.SphereGeometry(r, n, Math.round(n * 0.7)).scale(sx, sy, sz).translate(x, y, z);
const mixC = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
const shade = (c, k) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();

// 맞았을 때 머리 위를 도는 작은 세포 셋
export function makeDizzy() {
  const g = new THREE.Group(), a = memo('dizzy', () => paintGeo([[sph(0.1, 0, 0, 0, 1, 0.9, 1), '#ffd65a'], [sph(0.065, 0.07, 0.06, 0.02), '#fff1c2'], [new THREE.TorusGeometry(0.15, 0.012, 6, 24).rotateX(1.2), '#e9edf4', 1]]));
  for (let k = 0; k < 3; k++) g.add(solid(a)); g.position.y = 2.3;
  g.userData.tick = t => g.children.forEach((m, k) => { const q = t * 4.6 + k * 2.094; m.position.set(Math.cos(q) * 0.62, Math.sin(q * 2) * 0.06, Math.sin(q) * 0.62); m.rotation.set(t * 3, -q, 0); });
  return g;
}

// ---------- 껍질 효과: 실드(육각 무늬 돔) · 버블(얇은 물막) · 익시드 기운
const shellGeo = keep(new THREE.SphereGeometry(1, 40, 28));
function shell(kind, c1, c2) {
  const U = { t: { value: 0 }, k: { value: 1 }, a: { value: lin(c1) }, b: { value: lin(c2) }, uSky: toonU.sky, uLow: toonU.low, uSun: fxU.sun, uSunC: fxU.sunC };
  const m = new THREE.ShaderMaterial({ ...PREMUL, side: kind === 'SHIELD' ? THREE.DoubleSide : THREE.FrontSide, defines: { ['K_' + kind]: 1 }, uniforms: U,
    vertexShader: `uniform float t; varying vec3 vN, vP, vO, vW; void main(){ vO = normalize(position); vec3 p = position;
      #ifdef K_BUBBLE
      p *= 1. + .028 * sin(t * 5. + p.y * 4.) + .02 * sin(t * 7. + p.x * 5.);
      #endif
      #ifdef K_AURA
      p.z -= max(0., -p.z) * (.5 + .15 * sin(t * 17. + p.y * 6.)); p *= 1. + .035 * sin(t * 21. + p.y * 9. + p.x * 7.);
      #endif
      vec4 w = modelMatrix * vec4(p, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * (normal / max(vec3(.2), vec3(1.)))); vP = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float t, k; uniform vec3 a, b, uSky, uLow, uSun, uSunC; varying vec3 vN, vP, vO, vW; ${NOISE}
      float hexe(vec2 p){ p = abs(p); return max(dot(p, vec2(.5, .8660254)), p.x); }
      vec4 hexg(vec2 u){ vec2 r = vec2(1., 1.7320508), h = r * .5, a = mod(u, r) - h, b = mod(u - h, r) - h; vec2 g = dot(a, a) < dot(b, b) ? a : b; return vec4(g, u - g); }
      void main(){ vec3 N = normalize(vN); float nv = dot(N, vP); if (nv < 0.) { N = -N; nv = -nv; } float f = 1. - nv, A = 0., G = 0.; vec3 C = a, R = reflect(-vP, N), sky = mix(uLow * .5, uSky, smoothstep(-.25, .45, R.y)); float sp = pow(max(0., dot(R, uSun)), 220.);
      #ifdef K_SHIELD
        vec4 h = hexg(vO.xz / (1.12 + vO.y) * 5.4); float e = smoothstep(.40, .5, hexe(h.xy)), id = h21(h.zw), pulse = smoothstep(.8, 1., sin(id * 40. + t * 2.6)), scan = exp(-pow((vO.y + 1. - mod(t * .9, 2.6)) * 5., 2.));
        float fr = pow(f, 2.6); A = fr * .8 + e * (.13 + scan * .55 + fr * .4) + pulse * .09 + scan * .1 + .025; C = mix(a * 1.25, b * 1.6, clamp(fr + e * scan, 0., 1.)) + sky * fr * .25 + uSunC * sp * 4.; A += sp; G = A * .22;
      #endif
      #ifdef K_BUBBLE
        float fr = .04 + .96 * pow(f, 3.2), th = f * 2.2 + vn(vO.xy * 2.6 + t * .25) * .9 + vO.y * .5; vec3 film = .5 + .5 * cos(6.283 * (th + vec3(0., .33, .67)));
        float w1 = smoothstep(.93, .96, dot(R, normalize(vec3(-.5, .75, .4)))) * .8; C = mix(sky, a, .25) * mix(vec3(1.), film * 1.5, .45) * .95 + uSunC * sp * 5. + vec3(w1); A = clamp(fr * .9 + .07 + sp + w1 * .7 + smoothstep(.75, 1., f) * .25, 0., 1.); G = A * .6;
      #endif
      #ifdef K_AURA
        float n = vn(vec2(atan(vO.x, vO.y) * 3., vO.z * 4. - t * 7.)) * .6 + vn(vec2(vO.x * 9., vO.z * 9. - t * 14.)) * .4, e = smoothstep(.35, .95, f + (n - .5) * .7); A = e * .55; C = mix(a, b, smoothstep(.35, .8, n)) * 1.9; G = A * .06;
      #endif
        A *= k; G *= k; ${END} }` });
  const o = new THREE.Mesh(shellGeo, m); o.renderOrder = 8; o.castShadow = false;
  o.userData.tick = (t, k = 1) => { U.t.value = t; U.k.value = k; };
  return o;
}
export function makeShield() { const s = shell('SHIELD', '#35b6ff', '#c9f4ff'); s.scale.set(1.75, 1.65, 2.05); s.position.y = 0.72; return s; }
export function makeExceedAura() {
  const g = new THREE.Group(), a = shell('AURA', '#c03bff', '#ff8a5c'); a.scale.set(1.45, 1.2, 1.9); a.position.y = 0.75; g.add(a);
  g.userData.tick = t => a.userData.tick(t, 0.8 + 0.2 * Math.sin(t * 15)); return g;
}
export function makeThemedBubble(key) { const g = new THREE.Group(), b = shell('BUBBLE', themeFx(key).bub, '#ffffff'); b.scale.setScalar(1.6); g.add(b); g.userData.tick = t => b.userData.tick(t); return g; }

// ---------- 번개 (신경 쇼크): 들쭉날쭉한 줄기 + 곁가지. 네 줄기까지 한 번에 그림
export class Bolts {
  constructor(n = 4) {
    this.n = n; this.seg = 12; this.br = 3; this.i = 0; this.t = new Float32Array(n).fill(9);
    const quads = this.q = (this.seg + this.br * 4) * 2, V = n * quads * 4; this.p = new THREE.BufferAttribute(new Float32Array(V * 3), 3).setUsage(THREE.DynamicDrawUsage); this.a = new THREE.BufferAttribute(new Float32Array(V * 2), 2).setUsage(THREE.DynamicDrawUsage);
    const idx = []; for (let k = 0; k < V; k += 4) idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); const g = new THREE.BufferGeometry(); g.setAttribute('position', this.p); g.setAttribute('a', this.a); g.setIndex(idx);
    this.u = { k: { value: new THREE.Vector4() } };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...PREMUL, side: THREE.DoubleSide, uniforms: this.u, vertexShader: 'attribute vec2 a; uniform vec4 k; varying vec2 v; void main(){ int i = int(a.y + .5); v = vec2(a.x, i == 0 ? k.x : i == 1 ? k.y : i == 2 ? k.z : k.w); gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec2 v; void main(){ float e = 1. - abs(v.x), core = smoothstep(.78, .95, e); float A = (core + e * e * e * .42) * v.y, G = 0.; if (A < .004) discard; vec3 C = mix(vec3(.25, .45, 1.6), vec3(3.2, 3.4, 4.), core); ${END} }` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 9; this.mesh.visible = false; this.A = new THREE.Vector3(); this.B = new THREE.Vector3(); this.C = new THREE.Vector3();
  }
  add(p) {
    const b = this.i = (this.i + 1) % this.n; let v = b * this.q * 4; const A = this.A, B = this.B, r = k => (Math.random() - 0.5) * 2 * k;
    const line = (a, c, w0, w1) => { for (const [x, z] of [[1, 0.3], [-0.3, 1]]) { for (let s = 0; s < 4; s++) { const e = s < 2 ? a : c, w = (s < 2 ? w0 : w1) * (s % 2 ? 1 : -1); this.p.setXYZ(v, e.x + x * w, e.y, e.z + z * w); this.a.setXY(v, s % 2 ? 1 : -1, b); v++; } } };
    A.set(p.x + r(3), p.y + 24, p.z + r(3)); let left = this.br;
    for (let i = 1; i <= this.seg; i++) {
      const u = i / this.seg, j = i === this.seg ? 0 : 1.5 * (1 - u * 0.5); B.set(p.x + r(j), p.y + 24 * (1 - u), p.z + r(j)); line(A, B, 0.5 * (1.1 - u * 0.5), 0.5 * (1.05 - u * 0.5));
      if (left && i > 2 && Math.random() < 0.45 || left && this.seg - i < left) { left--; const C = this.C.copy(B), D = { x: 0, y: 0, z: 0 }, dx = r(1), dz = r(1); for (let k = 0; k < 4; k++) { D.x = C.x + dx * 1.1 + r(0.5); D.y = C.y - 1 - Math.random(); D.z = C.z + dz * 1.1 + r(0.5); line(C, D, 0.24 * (1 - k / 4), 0.24 * (0.75 - k / 4)); C.copy(D); } }
      A.copy(B);
    }
    this.p.needsUpdate = this.a.needsUpdate = true; this.t[b] = 0;
  }
  update(dt) { let on = false; for (let i = 0; i < this.n; i++) { const t = this.t[i] += dt, k = t < 0.05 ? 1 : t < 0.09 ? 0.2 : t < 0.15 ? 0.9 : Math.max(0, 1 - (t - 0.15) / 0.25) * 0.8; this.u.k.value.setComponent(i, k); if (k > 0) on = true; } this.mesh.visible = on; }
}

// ---------- 맵(테마)별 색
//  cols: 캡슐 색들 · mis: 미사일 몸통/날개 · drop: 막 조각 색 · bub: 버블 색 · floor: 바닥 종류(asphalt 연기 · dirt 흙먼지 · snow 눈가루 · wet 물보라) · dust: 날리는 가루 색
const TF = (cols, mis, drop, bub, floor = 'asphalt', dust = '#b9b4aa') => ({ cols, mis, drop, bub, floor, dust });
export const THEME_FX = {
  cytosol: TF(['#ff5c8a', '#2f9bff', '#ffb81f', '#54c84a'], ['#e0453f', '#f4c64a'], '#f2b624', '#a9d4ff'),
  vascular: TF(['#ff5a72', '#ffb0b8', '#ff8a5c'], ['#d8304a', '#ffd9dc'], '#c9223f', '#ffc4cc', 'wet', '#e9b9bd'),
  garden: TF(['#3fb84a', '#a6d83f', '#ffb81f'], ['#4f8f22', '#f0d65a'], '#7fbf24', '#c4f0cf', 'dirt', '#b49a72'),
  neuron: TF(['#22c8e8', '#9a5cff', '#ff7ae0'], ['#7a45d8', '#30d6f0'], '#2fc8ea', '#8fe4ff', 'asphalt', '#9aa0d8'),
  immune: TF(['#f58a2a', '#f4c030', '#e8503a'], ['#d86a22', '#ffe2a0'], '#ee8a2a', '#ffdcb4', 'dirt', '#cdaa80'),
  sky: TF(['#2f9bff', '#ff6fa8', '#ffc02f'], ['#3f7fe0', '#f2f6fc'], '#35a8f0', '#d8f0ff', 'asphalt', '#e6eef8'),
  canyon: TF(['#f07a34', '#d8432f', '#f0c060'], ['#b84a1f', '#f0c98a'], '#a8481f', '#ffd6ac', 'dirt', '#c98f5f'),
  mega: TF(['#ff5fa8', '#2f9bff', '#ffb81f', '#5cc84a', '#a862ff'], ['#e04f9a', '#f4c64a'], '#f2b624', '#c4ccff'),
  factory: TF(['#f0981f', '#ffc640', '#8f97a6'], ['#7f8896', '#f0981f'], '#e89020', '#ffe0a0', 'asphalt', '#c4b494'),
  kidney: TF(['#1fc4ae', '#a98cff', '#f2f4fa'], ['#6a3fd0', '#35d2c0'], '#27c4b2', '#a6f0e4', 'wet', '#cfe6ee'),
  cave: TF(['#f08a35', '#ffcf40', '#e0602a'], ['#6e3a1c', '#f0924a'], '#e8842f', '#ffcc9c', 'dirt', '#8f7566'),
  lung: TF(['#ff6fae', '#f6f8fc', '#3fa8ff'], ['#e0558f', '#ffffff'], '#e0558f', '#ffe0ee', 'asphalt', '#f2dfe8'),
  heart: TF(['#f4f0f2', '#ff8a9c', '#ffcf40'], ['#c9223f', '#ffffff'], '#b01f3c', '#ffc4cc', 'wet', '#e0aab2'),
  acid: TF(['#8fd02f', '#f4c62f', '#2f7a44'], ['#4a7a18', '#f0cf3f'], '#a8d83a', '#e6f8b8', 'wet', '#d6e8a0'),
  brain: TF(['#d868f0', '#f6eefc', '#8f5cff'], ['#8a48d8', '#f0a8f4'], '#d468e8', '#f2d0fc', 'asphalt', '#e0c4e4'),
  gut: TF(['#ff5f8f', '#ffc640', '#3fc8b8', '#b078ff'], ['#e84f7f', '#ffd84a'], '#f0a42a', '#ffd6e6', 'asphalt', '#e0cdb4'),
  frost: TF(['#3fa4ff', '#eef6ff', '#ff6f96'], ['#2f6fe0', '#f4f8ff'], '#7accf4', '#e2f4ff', 'snow', '#f4f9ff'),
  retina: TF(['#ff3fb8', '#30d8f0', '#ffc640'], ['#d82fa0', '#30d8f0'], '#f03fb8', '#ffbfee', 'asphalt', '#a890d0'),
  abyss: TF(['#30dcc0', '#ffc640', '#2f9be8'], ['#d8a428', '#40e0c4'], '#34dcc0', '#c0fff0', 'wet', '#a8dce4'),
  space: TF(['#7a84f4', '#38b4f0', '#eef2fa'], ['#3a4660', '#38b4f0'], '#7a84f4', '#c4ccff', 'asphalt', '#a0a8d8'),
};
export const themeFx = key => THEME_FX[key] || THEME_FX.cytosol;

// ---------- 아이템 캡슐: 유리 상자 안에 나선으로 떠 있는 알갱이 (굴절은 셰이더에서 광선으로 계산)
function boxGeo(sz = 1.35, r = 0.3, seg = 6) {
  const g = new THREE.BoxGeometry(sz, sz, sz, seg, seg, seg), P = g.attributes.position, N = g.attributes.normal, v = new THREE.Vector3(), c = new THREE.Vector3(), h = sz / 2 - r;
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); c.set(Math.max(-h, Math.min(h, v.x)), Math.max(-h, Math.min(h, v.y)), Math.max(-h, Math.min(h, v.z))); v.sub(c).normalize(); N.setXYZ(i, v.x, v.y, v.z); P.setXYZ(i, c.x + v.x * r, c.y + v.y * r, c.z + v.z * r); }
  return g;
}
export function itemBoxParts(key, low) {
  const T = themeFx(key), body = boxGeo(1.35, 0.3, low ? 4 : 6), U = { t: { value: 0 }, uSky: toonU.sky, uLow: toonU.low, uSun: fxU.sun, uSunC: fxU.sunC };
  const bodyMat = new THREE.ShaderMaterial({ ...PREMUL, depthWrite: true, defines: { BEADS: low ? 6 : 12, GAP: low ? '.26' : '.155' }, uniforms: U,
    vertexShader: `varying vec3 vO, vR, vN, vW, vC; varying vec3 m0, m1, m2; void main(){ mat3 M = mat3(instanceMatrix); vec3 T = instanceMatrix[3].xyz; float s2 = max(1e-5, dot(M[0], M[0])); vO = position; vR = (cameraPosition - T) * M / s2; vN = normal; m0 = M[0] / sqrt(s2); m1 = M[1] / sqrt(s2); m2 = M[2] / sqrt(s2); vC = instanceColor; vec4 w = instanceMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float t; uniform vec3 uSky, uLow, uSun, uSunC; varying vec3 vO, vR, vN, vW, vC; varying vec3 m0, m1, m2;
      vec3 env(vec3 d){ vec3 c = mix(uLow * .5, uSky, smoothstep(-.3, .35, d.y)); return c + uSunC * pow(max(0., dot(d, uSun)), 90.) * 5.; }
      void main(){ vec3 N = normalize(vN), rd = normalize(vO - vR); mat3 M = mat3(m0, m1, m2); float nv = clamp(-dot(N, rd), 0., 1.), fr = .05 + .95 * pow(1. - nv, 4.), edge = smoothstep(.02, .22, 1. - max(abs(N.x), max(abs(N.y), abs(N.z))));
        vec3 q = refract(rd, N, .86), ro = vO; float best = 9.; vec3 bn = vec3(0.), bc = vec3(0.);
        for (int i = 0; i < BEADS; i++) { float fi = float(i), lv = floor(fi * .5), sd = mod(fi, 2.) * 2. - 1., a = lv * .72 + t * 1.3; vec3 c = vec3(cos(a) * sd * .25, (lv - float(BEADS) * .25 + .5) * GAP, sin(a) * sd * .25); vec3 o = ro - c; float b = dot(o, q), h = b * b - dot(o, o) + .0074; if (h > 0.) { float d = -b - sqrt(h); if (d > 0. && d < best) { best = d; bn = (o + q * d) / .086; bc = sd > 0. ? vC : mix(vC, vec3(1.), .8); } } }
        float ax = length(cross(ro, q)); vec3 core = vC * exp(-ax * ax * 15.) * 1.4;      // 속에서 번지는 빛
        vec3 Rw = M * reflect(rd, N), Nw = M * N, back = env(M * q) * mix(vec3(1.), vC, .62);
        vec3 C = back * .5 + core; float A = .42;
        if (best < 8.) { vec3 bw = M * bn; C = bc * (.35 + .65 * (.5 + .5 * dot(bw, uSun))) * (uSunC + uSky * .45) + bc * .35 + pow(max(0., dot(reflect(M * q, bw), uSun)), 40.); A = .96; }
        C = mix(C, env(Rw), fr) + mix(vC, vec3(1.), .55) * edge * .5 + env(Rw) * .06; A = clamp(A + fr * .6 + edge * .42, 0., 1.); float G = A * .92; ${END} }` });
  const groundMat = new THREE.ShaderMaterial({ ...PREMUL, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, vertexShader: 'varying vec2 vU; varying vec3 vC; void main(){ vU = uv * 2. - 1.; vC = instanceColor; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position,1.); }',
    fragmentShader: `varying vec2 vU; varying vec3 vC; void main(){ float r = length(vU), g = max(0., 1. - r); float A = g * g * .5 + exp(-pow((r - .8) / .035, 2.)) * .35, G = g * g * .25; if (A < .005) discard; vec3 C = vC * 1.15; ${END} }` });
  return { T, body, bodyMat, ground: planeGeo(), groundMat, u: U };
}

// ---------- 항체 미사일: 도장한 금속 몸통 + Y 모양 날개 + 유리 눈(추적 장치)
export function makeThemedMissile(key) {
  const T = themeFx(key), a = T.mis[0], b = T.mis[1], g = new THREE.Group();
  const geo = memo('mis' + key, () => {
    const Z = q => q.rotateX(Math.PI / 2), L = [
      [Z(lat([[0.3, 0.42], [0.315, 0.3], [0.315, -0.3], [0.285, -0.56]], 28)), '#eef1f5'], [Z(lat([[0.05, 0.93], [0.13, 0.87], [0.22, 0.74], [0.285, 0.55], [0.3, 0.42]], 28)), a], [sph(0.1, 0, 0, 0.9, 1, 1, 0.9), '#10141c'],
      [new THREE.TorusGeometry(0.313, 0.018, 8, 32).translate(0, 0, 0.42), '#9aa4b2', 1], [new THREE.TorusGeometry(0.318, 0.014, 8, 32).translate(0, 0, -0.1), '#9aa4b2', 1], [Z(lat([[0.318, 0.16], [0.32, 0.02]], 28)), b],
      [Z(lat([[0.285, -0.56], [0.2, -0.62], [0.19, -0.66], [0.27, -0.84], [0.24, -0.84], [0.14, -0.62], [0, -0.62]], 28)), '#3c424e', 1]];
    const fin = new THREE.Shape(); [[-0.66, 0.26], [-0.28, 0.27], [-0.46, 0.52], [-0.34, 0.74], [-0.46, 0.77], [-0.6, 0.6], [-0.78, 0.76], [-0.9, 0.72], [-0.7, 0.5]].forEach((p, i) => i ? fin.lineTo(...p) : fin.moveTo(...p));
    for (let k = 0; k < 4; k++) L.push([new THREE.ExtrudeGeometry(fin, { depth: 0.035, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1 }).translate(0, 0, -0.0175).rotateY(-Math.PI / 2).rotateZ(k * Math.PI / 2 + Math.PI / 4), a]);
    for (let k = 0; k < 8; k++) { const q = k * Math.PI / 4 + 0.2; L.push([sph(0.014, Math.cos(q) * 0.315, Math.sin(q) * 0.315, -0.2, 1, 1, 1, 6), '#8a93a0', 1]); }
    return paintGeo(L);
  });
  const m = solid(geo); g.add(m); g.scale.setScalar(1.15); g.userData.tick = t => { m.rotation.z = t * 5; }; return g;
}
// ---------- 세포막 조각: 벗겨져 말린 네 갈래 막 + 가장자리 인지질 알갱이 + 젖은 바닥
export function makeThemedPeel(key) {
  const T = themeFx(key), geo = memo('peel' + key, () => {
    const L = [], out = T.drop, inn = mixC(T.drop, '#fff6e0', 0.72), bead = mixC(T.drop, '#ffffff', 0.35);
    const arc = u => { const e = 1 - u; return [0.06 + u * 0.98, 0.5 * e * e * (1 + 1.6 * u) + 0.05 + 0.2 * Math.max(0, u - 0.78) ** 2 * 18, (0.1 + 0.235 * Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.1))) * (u > 0.94 ? 0.75 : 1)]; };   // 바깥 거리 · 높이 · 반폭
    for (let f = 0; f < 4; f++) {
      const rot = f * Math.PI / 2 + 0.25 + (f % 2 ? 0.18 : 0), nu = 12, nv = 4;
      for (const side of [1, -1]) {
        const P = [], I = []; for (let i = 0; i <= nu; i++) { const [x, y, w] = arc(i / nu); for (let j = 0; j <= nv; j++) { const v = j / nv * 2 - 1; P.push(x, y - v * v * 0.07 * (1 - i / nu) + (side < 0 ? -0.03 : 0), v * w); } }
        for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const q = i * (nv + 1) + j; side > 0 ? I.push(q, q + 1, q + nv + 1, q + 1, q + nv + 2, q + nv + 1) : I.push(q, q + nv + 1, q + 1, q + 1, q + nv + 1, q + nv + 2); }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); L.push([g.rotateY(rot), side > 0 ? out : inn]);
      }
      for (let i = 1; i <= 8; i++) { const [x, y, w] = arc(i / 8); for (const s of [-1, 1]) L.push([sph(0.042, x, y - 0.06 * (1 - i / 8), s * w, 1, 1, 1, 7).rotateY(rot), i % 2 ? bead : inn]); }
    }
    L.push([lat([[0, 0.62], [0.05, 0.6], [0.075, 0.5], [0.12, 0.42], [0.1, 0.34]], 12), shade(out, 0.7)], [sph(0.07, 0, 0.62, 0, 1, 1, 1, 10), inn]);
    L.push([sph(1, 0, 0.012, 0, 1.18, 0.022, 1.08, 24), shade(out, 0.55)]);
    return paintGeo(L);
  }), m = solid(geo), g = new THREE.Group(); g.add(m);
  g.userData.tick = t => { const s = Math.sin(t * 3) * 0.018; m.scale.set(1 - s, 1 + s * 2, 1 - s); }; return g;
}
// ---------- 바이러스 지뢰: 금속 껍질 + 스파이크 단백질 + 깜박이는 붉은 눈
export function makeMine() {
  const geo = memo('mine', () => {
    const L = [[new THREE.IcosahedronGeometry(0.42, 1), '#3b4250', 1], [new THREE.TorusGeometry(0.425, 0.03, 8, 30).rotateX(Math.PI / 2), '#8b94a3', 1], [lat([[0, -0.36], [0.42, -0.36], [0.46, -0.32], [0.4, -0.26], [0.2, -0.24]], 24), '#22262f', 0.5]];
    L[0][0].computeVertexNormals(); const d = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), n = 22;
    for (let i = 0; i < n; i++) { const y = 1 - (i + 0.5) / n * 1.75, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996; d.set(Math.cos(a) * r, y, Math.sin(a) * r); q.setFromUnitVectors(up, d); const M = new THREE.Matrix4().makeRotationFromQuaternion(q); L.push([new THREE.CylinderGeometry(0.018, 0.034, 0.2, 7).translate(0, 0.5, 0).applyMatrix4(M), '#8b94a3', 1], [new THREE.SphereGeometry(0.06, 8, 6).scale(1, 0.72, 1).translate(0, 0.61, 0).applyMatrix4(M), '#d3313c', 0.5]); }
    return paintGeo(L);
  }), m = solid(geo), g = new THREE.Group(), mt = new THREE.MeshBasicMaterial({ color: '#ff2a2a' }), eye = new THREE.Mesh(memo('mineEye', () => keep(new THREE.TorusGeometry(0.43, 0.014, 6, 36).rotateX(Math.PI / 2).translate(0, 0.1, 0))), mt); g.add(m, eye); g.scale.setScalar(0.95);
  g.userData.tick = t => { const k = Math.sin(t * 7) > 0 ? 1 : 0.15; mt.color.setRGB(2.4 * k, 0.12 * k, 0.1 * k); }; return g;
}
// ---------- 미사일이 노리는 카트 위의 조준 표시
export function makeTarget() {
  const arc = (r1, r2, n, a) => { const g = []; for (let k = 0; k < n; k++) g.push(new THREE.RingGeometry(r1, r2, 18, 1, k * Math.PI * 2 / n, a)); const r = mergeGeometries(g); g.forEach(x => x.dispose()); return r; }, tri = () => { const g = []; for (let k = 0; k < 4; k++) g.push(new THREE.CircleGeometry(0.15, 3).scale(1, 0.72, 1).rotateZ(Math.PI).translate(0.98, 0, 0).rotateZ(k * Math.PI / 2 + Math.PI / 4)); const r = mergeGeometries(g); g.forEach(x => x.dispose()); return r; };
  const m = new THREE.MeshBasicMaterial({ color: '#ff3b30', transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const a = new THREE.Mesh(arc(1.3, 1.36, 4, 1.15), m), b = new THREE.Mesh(tri(), m), g = new THREE.Group(); g.add(a, b); g.renderOrder = a.renderOrder = b.renderOrder = 19;
  g.userData.tick = (t, near) => { a.rotation.z = t * 1.2; b.scale.setScalar(near ? 0.82 : 1 + Math.sin(t * 6) * 0.06); m.opacity = near ? (Math.floor(t * 12) % 2 ? 1 : 0.35) : 0.85; }; return g;
}
