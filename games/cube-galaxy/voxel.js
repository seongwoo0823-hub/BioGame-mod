// 큐브 갤럭시: 작은 블록(도트) 모델 — 미세 도트 셰이더, 모양 채우기, 우주인(수트 12종)·도구·펫·생물·자원·장식·우주선·타워
import * as THREE from 'three';

const BOX = new THREE.BoxGeometry(1, 1, 1).toNonIndexed();
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _n = new THREE.Matrix3(), _c = new THREE.Color();

// ---------------------------------------------------------------- 미세 도트 재질 (면마다 작은 칸 무늬 + 칸마다 밝기 차이)
const MATS = new Map();
export function voxMat(dens = 10, glow = 0, world = false) {
  const key = dens + ':' + glow + ':' + world; if (MATS.has(key)) return MATS.get(key);
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  if (glow) { m.emissive = new THREE.Color('#ffffff'); m.emissiveIntensity = glow; }
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uDens = { value: dens };
    sh.vertexShader = 'varying vec3 vLoc; varying vec3 vNo; varying vec3 vSeed;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vLoc = position; vNo = normal; vSeed = vec3(0.0);
      ${world ? `#ifdef USE_INSTANCING
        vec3 isc = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
        vLoc = position * isc; vSeed = instanceMatrix[3].xyz;
      #endif` : ''}`);
    sh.fragmentShader = 'uniform float uDens; varying vec3 vLoc; varying vec3 vNo; varying vec3 vSeed;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec3 gp = vLoc * uDens; vec3 cell = floor(gp + 0.0001);
      float hh = fract(sin(dot(cell + floor(vSeed * 13.0), vec3(12.9898, 78.233, 37.719))) * 43758.5453);
      vec3 ff = fract(gp); vec3 ee = min(ff, 1.0 - ff); vec3 an = abs(normalize(vNo));
      float ex = an.x > 0.6 ? 1.0 : ee.x; float ey = an.y > 0.6 ? 1.0 : ee.y; float ez = an.z > 0.6 ? 1.0 : ee.z;
      float line = 1.0 - smoothstep(0.03, 0.075, min(ex, min(ey, ez)));
      diffuseColor.rgb *= (0.91 + hh * 0.14) * (1.0 - line * 0.16);`);
  };
  MATS.set(key, m); return m;
}
export const MAT = voxMat(10), MAT_GLOW = voxMat(10, 0.4);

/** 상자를 모아 한 지오메트리로 */
export class VK {
  constructor() { this.parts = []; }
  b(x, y, z, w, h, d, col, r) { this.parts.push({ x, y, z, w, h, d, col, r }); return this; }
  u(x, y, z, w, h, d, col, r) { return this.b(x, y + h / 2, z, w, h, d, col, r); }
  merge(kit, M) { for (const p of kit.parts) this.parts.push({ ...p, M: p.M ? M.clone().multiply(p.M) : M }); return this; }
  geo() {
    const n = this.parts.length * 36, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
    const P = BOX.attributes.position, N = BOX.attributes.normal; let i = 0;
    for (const p of this.parts) {
      _m.compose(_v.set(p.x, p.y, p.z), _q.setFromEuler(_e.set(...(p.r || [0, 0, 0]))), _s.set(p.w, p.h, p.d)); if (p.M) _m.premultiply(p.M); _n.getNormalMatrix(_m);
      _c.set(p.col);
      for (let k = 0; k < 36; k++) {
        _v.fromBufferAttribute(P, k).applyMatrix4(_m); pos[i * 3] = _v.x; pos[i * 3 + 1] = _v.y; pos[i * 3 + 2] = _v.z;
        _v.fromBufferAttribute(N, k).applyMatrix3(_n).normalize(); nor[i * 3] = _v.x; nor[i * 3 + 1] = _v.y; nor[i * 3 + 2] = _v.z;
        col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; i++;
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeBoundingSphere();
    return g;
  }
  mesh(mat = MAT) { const m = new THREE.Mesh(this.geo(), mat); m.castShadow = true; m.receiveShadow = true; return m; }
}
export const shade = (hex, d) => { const c = new THREE.Color(hex); const h = {}; c.getHSL(h); return '#' + c.setHSL(h.h, h.s, Math.max(0, Math.min(1, h.l + d))).getHexString(); };
const jit = (hex, a, r) => shade(hex, (r() - 0.5) * a);
const R0 = (s => () => (s = (s * 16807) % 2147483647) / 2147483647);

// ---------------------------------------------------------------- 모양 채우기 (겉면 칸만)
export function fillEll(k, cx, cy, cz, rx, ry, rz, v, colFn) {
  const nx = Math.ceil(rx / v), ny = Math.ceil(ry / v), nz = Math.ceil(rz / v);
  const inside = (i, j, l) => (i * v / rx) ** 2 + (j * v / ry) ** 2 + (l * v / rz) ** 2 <= 1;
  for (let i = -nx; i <= nx; i++) for (let j = -ny; j <= ny; j++) for (let l = -nz; l <= nz; l++) {
    if (!inside(i, j, l)) continue;
    if (inside(i + 1, j, l) && inside(i - 1, j, l) && inside(i, j + 1, l) && inside(i, j - 1, l) && inside(i, j, l + 1) && inside(i, j, l - 1)) continue;
    k.b(cx + i * v, cy + j * v, cz + l * v, v, v, v, colFn(i, j, l));
  }
}
export function fillCyl(k, cx, y0, cz, r0, r1, h, v, colFn) {
  const ny = Math.max(1, Math.round(h / v));
  for (let j = 0; j < ny; j++) { const t = j / ny, r = r0 + (r1 - r0) * t, n = Math.ceil(r / v); for (let i = -n; i <= n; i++) for (let l = -n; l <= n; l++) { const d = Math.hypot(i, l) * v; if (d > r + v * 0.3) continue; if (d < r - v * 1.2 && j > 0 && j < ny - 1) continue; k.b(cx + i * v, y0 + j * v + v / 2, cz + l * v, v, v, v, colFn(i, j, l, t)); } }
}

// ---------------------------------------------------------------- 우주인 (수트에 따라)
export function astronaut(L) {
  const g = new THREE.Group(), a = L.suit, t = L.trim, d = L.dark || '#3a4258', vis = L.visor;
  const body = new VK();
  // 몸통
  body.u(0, 0.5, 0, 0.56, 0.6, 0.4, a).u(0, 0.5, 0, 0.6, 0.1, 0.44, d).u(0, 0.58, 0, 0.62, 0.05, 0.46, t);
  body.b(0, 0.53, 0.225, 0.14, 0.09, 0.03, '#c8a04a'); for (const s of [-1, 1]) body.b(s * 0.2, 0.55, 0.2, 0.1, 0.12, 0.08, d);
  body.u(0, 0.72, 0.205, 0.3, 0.22, 0.03, '#2a3044'); for (let i = 0; i < 3; i++) body.b(-0.09 + i * 0.09, 0.86, 0.222, 0.05, 0.04, 0.02, ['#ff5a6a', '#5affa8', '#5ac8ff'][i]); body.b(0, 0.77, 0.222, 0.2, 0.03, 0.02, t);
  body.u(0, 0.96, 0, 0.58, 0.12, 0.42, t);
  for (const s of [-1, 1]) { body.b(s * 0.34, 1.0, 0, 0.18, 0.12, 0.32, t); body.b(s * 0.34, 1.07, 0, 0.14, 0.04, 0.26, shade(t, 0.15)); }
  // 등짐
  const pk = L.pack || 'tank';
  if (pk === 'tank') { for (const s of [-1, 1]) { body.u(s * 0.12, 0.6, -0.3, 0.18, 0.46, 0.18, '#d8dce8').u(s * 0.12, 1.06, -0.3, 0.12, 0.06, 0.12, d); } body.u(0, 0.7, -0.22, 0.4, 0.3, 0.06, d); body.b(0, 1.1, -0.26, 0.04, 0.04, 0.2, '#5a6478'); }
  else if (pk === 'jet') { body.u(0, 0.6, -0.27, 0.44, 0.48, 0.16, d); for (const s of [-1, 1]) { body.u(s * 0.14, 0.5, -0.36, 0.12, 0.14, 0.12, '#6a7488'); body.b(s * 0.14, 0.47, -0.36, 0.08, 0.04, 0.08, '#ff9a3a'); } body.b(0, 0.92, -0.36, 0.2, 0.06, 0.02, t); }
  else if (pk === 'wing') { body.u(0, 0.62, -0.26, 0.36, 0.44, 0.14, d); for (const s of [-1, 1]) body.b(s * 0.34, 0.9, -0.3, 0.42, 0.06, 0.18, t, [0, 0, s * 0.35]); }
  else { body.u(0, 0.58, -0.28, 0.46, 0.5, 0.2, d).b(0, 0.83, -0.385, 0.3, 0.16, 0.02, t).b(-0.12, 0.66, -0.385, 0.08, 0.08, 0.02, '#5affa8'); }
  const bodyM = body.mesh(voxMat(14)); g.add(bodyM);
  // 머리
  const head = new THREE.Group(); head.position.y = 1.12; g.add(head);
  const hk = new VK(), helm = L.helm || 'round';
  hk.b(0, 0.06, 0, 0.36, 0.08, 0.34, d);
  if (helm === 'square') hk.b(0, 0.32, 0, 0.6, 0.5, 0.56, a).b(0, 0.58, 0, 0.5, 0.04, 0.46, t);
  else { hk.b(0, 0.32, 0, 0.62, 0.46, 0.56, a).b(0, 0.32, 0, 0.54, 0.54, 0.5, a).b(0, 0.32, 0, 0.66, 0.36, 0.48, a); }
  hk.b(0, 0.32, 0.27, 0.48, 0.3, 0.05, t).b(0, 0.32, 0.29, 0.4, 0.22, 0.03, vis).b(-0.12, 0.38, 0.305, 0.08, 0.05, 0.01, '#ffffff').b(-0.05, 0.4, 0.305, 0.03, 0.03, 0.01, '#ffffff');
  for (const s of [-1, 1]) { hk.b(s * 0.33, 0.3, 0.02, 0.06, 0.14, 0.14, t); hk.b(s * 0.36, 0.3, 0.02, 0.02, 0.06, 0.06, '#7af0ff'); }
  if (helm === 'fin') hk.b(0, 0.62, -0.05, 0.06, 0.18, 0.4, t);
  else if (helm === 'antenna') hk.b(0.18, 0.66, -0.05, 0.03, 0.26, 0.03, '#c8d0dc').b(0.18, 0.8, -0.05, 0.08, 0.08, 0.08, t);
  else if (helm === 'horn') for (const s of [-1, 1]) hk.b(s * 0.24, 0.62, 0, 0.06, 0.2, 0.06, t, [0, 0, -s * 0.5]);
  else if (helm === 'crown') for (let i = 0; i < 5; i++) hk.b(-0.2 + i * 0.1, 0.6, 0, 0.05, 0.1 + (i % 2) * 0.06, 0.05, '#ffd25a');
  else hk.b(0, 0.58, 0, 0.3, 0.04, 0.3, shade(a, 0.08));
  const headM = hk.mesh(voxMat(14)); head.add(headM);
  const visorGlow = new VK().b(0, 0.32, 0.292, 0.4, 0.22, 0.01, vis).mesh(voxMat(14, 0.25)); head.add(visorGlow);
  // 팔다리
  const limb = (parts) => { const gg = new THREE.Group(); const k = new VK(); parts(k); gg.add(k.mesh(voxMat(14))); return gg; };
  const arms = [-1, 1].map((s) => { const ar = limb((k) => { k.b(0, -0.12, 0, 0.17, 0.26, 0.17, a).b(0, -0.25, 0, 0.19, 0.06, 0.19, t).b(0, -0.36, 0, 0.16, 0.18, 0.16, a).b(0, -0.47, 0, 0.18, 0.08, 0.18, t).b(0, -0.56, 0.01, 0.17, 0.12, 0.17, d).b(0, -0.6, 0.08, 0.08, 0.06, 0.06, d); }); ar.position.set(s * 0.38, 1.0, 0); g.add(ar); return ar; });
  const legs = [-1, 1].map((s) => { const lg = limb((k) => { k.b(0, -0.12, 0, 0.2, 0.24, 0.2, a).b(0, -0.24, 0.02, 0.21, 0.07, 0.22, t).b(0, -0.33, 0, 0.18, 0.14, 0.18, a).b(0, -0.44, 0.03, 0.22, 0.12, 0.28, d).b(0, -0.4, 0.15, 0.2, 0.04, 0.04, t); }); lg.position.set(s * 0.14, 0.5, 0); g.add(lg); return lg; });
  const tool = new THREE.Group(); tool.position.set(0, -0.56, 0.06); arms[1].add(tool);
  g.userData = { body: bodyM, head, arms, legs, tool };
  return g;
}

// ---------------------------------------------------------------- 도구 (손에 든 모습, +z 앞)
export function toolModel(id) {
  const k = new VK(), M = '#9aa4b0', D = '#3a4258', W = '#7a5a3a';
  const grip = (len = 0.5, c = W) => { k.b(0, 0, len / 2 - 0.12, 0.07, 0.07, len, c); for (let i = 0; i < 3; i++) k.b(0, 0, -0.06 + i * 0.07, 0.085, 0.085, 0.03, D); };
  switch (id) {
    case 'pick': grip(0.62); k.b(0, 0.02, 0.5, 0.12, 0.12, 0.14, D); for (let i = 0; i < 4; i++) { k.b(0.1 + i * 0.07, -0.01 - i * i * 0.012, 0.5, 0.08, 0.07 - i * 0.008, 0.08, M); k.b(-0.1 - i * 0.07, -0.01 - i * i * 0.012, 0.5, 0.08, 0.07 - i * 0.008, 0.08, M); } k.b(0.38, -0.05, 0.5, 0.04, 0.04, 0.05, '#e8eef8'); break;
    case 'hammer': grip(0.72); k.b(0, 0, 0.66, 0.46, 0.3, 0.3, '#6a7480').b(0, 0, 0.66, 0.5, 0.07, 0.32, '#ffb84a').b(0.25, 0, 0.66, 0.04, 0.24, 0.24, '#c8d0dc').b(-0.25, 0, 0.66, 0.04, 0.24, 0.24, '#c8d0dc'); break;
    case 'laser': k.b(0, 0, 0.18, 0.16, 0.18, 0.46, '#e8eef8').b(0, 0.1, 0.12, 0.12, 0.04, 0.3, '#ff4a6a').b(0, 0, 0.46, 0.1, 0.1, 0.12, D).b(0, 0, 0.54, 0.06, 0.06, 0.06, '#ff8a9a').b(0, -0.13, 0.06, 0.08, 0.18, 0.09, D).b(0, 0.04, 0.3, 0.17, 0.02, 0.06, '#5ac8ff'); break;
    case 'vacuum': k.b(0, 0, 0.22, 0.2, 0.2, 0.42, '#5ac8a8').b(0, 0, 0.5, 0.32, 0.32, 0.1, '#3a8a7a').b(0, 0, 0.56, 0.24, 0.24, 0.04, '#1a3a3a').b(0, 0.16, 0.08, 0.12, 0.08, 0.26, '#e8eef8').b(0, -0.14, 0.04, 0.09, 0.16, 0.09, D); for (let i = 0; i < 3; i++) k.b(0.11, 0, 0.12 + i * 0.1, 0.02, 0.16, 0.04, '#e8eef8'); break;
    case 'net': k.b(0, 0, 0.2, 0.15, 0.15, 0.44, '#ffb84a').b(0, 0, 0.48, 0.3, 0.3, 0.05, '#f0f0f0'); for (let i = 0; i < 3; i++) { k.b(-0.1 + i * 0.1, 0, 0.51, 0.015, 0.3, 0.015, '#9aa4b0'); k.b(0, -0.1 + i * 0.1, 0.51, 0.3, 0.015, 0.015, '#9aa4b0'); } k.b(0, -0.12, 0.06, 0.08, 0.18, 0.09, D); break;
    case 'boomer': for (let i = 0; i < 5; i++) { k.b(0.04 + i * 0.07, 0, 0.12 + i * 0.03, 0.08, 0.04, 0.1, i % 2 ? '#ff7a4a' : '#ffb84a'); k.b(-0.04 - i * 0.07, 0, 0.12 + i * 0.03, 0.08, 0.04, 0.1, i % 2 ? '#ff7a4a' : '#ffb84a'); } break;
    case 'whip': grip(0.26, '#4a3a5a'); for (let i = 0; i < 8; i++) k.b(Math.sin(i * 0.7) * 0.04, -i * 0.025, 0.24 + i * 0.08, 0.045, 0.045, 0.08, i % 2 ? '#7af0ff' : '#c8a8ff'); break;
    case 'scythe': grip(1.05); k.b(0, 0, 0.98, 0.1, 0.1, 0.1, D); for (let i = 0; i < 7; i++) k.b(0.06 + i * 0.075, -i * i * 0.006, 0.96 - i * 0.01, 0.08, 0.05, 0.12 - i * 0.008, i === 6 ? '#ffffff' : '#d8e0e8'); break;
    case 'drone': k.b(0, 0, 0.12, 0.16, 0.16, 0.28, D).b(0, 0.1, 0.12, 0.1, 0.06, 0.1, '#7af0ff').b(0, 0, 0.28, 0.12, 0.04, 0.04, '#5ac8ff'); break;
    case 'sonic': k.b(0, 0, 0.18, 0.2, 0.2, 0.36, '#a87aff'); for (let i = 0; i < 3; i++) k.b(0, 0, 0.4 + i * 0.05, 0.28 + i * 0.08, 0.28 + i * 0.08, 0.03, i % 2 ? '#d8c8ff' : '#ffffff'); k.b(0, -0.13, 0.06, 0.08, 0.16, 0.09, D); break;
    case 'magnet': for (const s of [-1, 1]) { k.b(s * 0.12, 0, 0.3, 0.1, 0.1, 0.34, s > 0 ? '#ff4a5a' : '#4a7aff'); k.b(s * 0.12, 0, 0.48, 0.11, 0.11, 0.04, '#e8eef8'); } k.b(0, 0, 0.12, 0.34, 0.12, 0.12, M).b(0, -0.12, 0.06, 0.09, 0.16, 0.09, D); break;
    case 'plasma': k.b(0, 0, 0.26, 0.16, 0.18, 0.56, '#4a5a7a').b(0, 0.11, 0.2, 0.08, 0.06, 0.24, '#7affc8').b(0, 0.02, 0.58, 0.1, 0.1, 0.1, '#7affc8').b(0, -0.15, 0.1, 0.09, 0.22, 0.12, '#2a3448').b(0, -0.09, 0.32, 0.06, 0.1, 0.14, '#2a3448'); break;
    case 'icicle': grip(0.32, '#5a8aa8'); for (let i = 0; i < 6; i++) k.b(0, 0, 0.3 + i * 0.07, 0.13 - i * 0.018, 0.13 - i * 0.018, 0.08, i % 2 ? '#bfefff' : '#e8fbff'); break;
    case 'saw': grip(0.36, D); for (let i = 0; i < 12; i++) { const an = i / 12 * Math.PI * 2; k.b(Math.cos(an) * 0.2, 0, 0.46 + Math.sin(an) * 0.2, 0.08, 0.035, 0.08, '#d8e0e8', [0, -an, 0]); } k.b(0, 0, 0.46, 0.3, 0.03, 0.3, '#b8c0c8').b(0, 0, 0.46, 0.1, 0.05, 0.1, '#ff8a3a'); break;
    case 'hook': grip(0.36, '#5a4a3a'); k.b(0, 0, 0.4, 0.05, 0.05, 0.2, M); for (let i = 0; i < 5; i++) { const an = i / 4 * Math.PI; k.b(0, Math.sin(an) * 0.1, 0.52 + Math.cos(an) * 0.06, 0.05, 0.05, 0.05, '#c8d0dc'); } break;
    case 'bomb': k.b(0, 0, 0.16, 0.26, 0.26, 0.26, '#3a3a4a').b(0, 0, 0.16, 0.3, 0.06, 0.3, '#5a5a6a').b(0, 0.17, 0.16, 0.06, 0.08, 0.06, '#8a8a9a').b(0, 0.24, 0.17, 0.03, 0.06, 0.03, '#ffb84a'); break;
    case 'twister': k.b(0, 0, 0.18, 0.24, 0.24, 0.28, '#7ad8e8'); for (let i = 0; i < 4; i++) k.b(0, 0, 0.34 + i * 0.04, 0.34 - i * 0.05, 0.03, 0.34 - i * 0.05, '#e8f8ff', [0, i * 0.4, 0]); break;
    case 'saber': k.b(0, 0, -0.02, 0.08, 0.08, 0.22, D).b(0, 0, 0.1, 0.12, 0.12, 0.04, '#c8d0dc').b(0, 0, 0.52, 0.06, 0.06, 0.8, '#5affb8').b(0, 0, 0.52, 0.1, 0.1, 0.76, '#a8ffd8'); break;
    case 'chain': k.b(0, 0, 0.18, 0.16, 0.16, 0.36, '#ffd84a').b(0, 0, 0.4, 0.24, 0.24, 0.08, '#ffffff'); for (const s of [-1, 1]) k.b(s * 0.1, 0, 0.46, 0.03, 0.18, 0.03, '#ffe85a'); break;
    case 'gravorb': k.b(0, 0, 0.18, 0.28, 0.28, 0.28, '#5a3aa8').b(0, 0, 0.18, 0.36, 0.06, 0.36, '#c8a8ff').b(0, 0, 0.18, 0.06, 0.36, 0.36, '#c8a8ff'); break;
  }
  return k.mesh(id === 'saber' || id === 'laser' || id === 'chain' ? voxMat(16, 0.35) : voxMat(16));
}

// ---------------------------------------------------------------- 펫 (작은 도트)
export function petModel(pet) {
  const L = pet.look, s = L.s || 1, g = new THREE.Group(), k = new VK();
  if (pet.fam === 'dog' || pet.fam === 'cat') {
    const cat = pet.fam === 'cat', len = L.long ? 0.9 : 0.62, ht = L.short ? 0.22 : 0.3;
    k.u(0, ht, 0, 0.36, 0.3, len, L.a).u(0, ht - 0.02, 0.05, 0.3, 0.06, len * 0.7, L.b).u(0, ht + 0.28, 0, 0.3, 0.04, len * 0.8, shade(L.a, 0.06));
    for (const [x, z] of [[-0.12, len / 2 - 0.08], [0.12, len / 2 - 0.08], [-0.12, -len / 2 + 0.08], [0.12, -len / 2 + 0.08]]) { k.u(x, 0.04, z, 0.1, ht - 0.04, 0.1, L.a).u(x, 0, z + 0.01, 0.11, 0.05, 0.12, L.b); }
    const hy = ht + 0.32, hz = len / 2 + 0.06;
    k.b(0, hy, hz, cat ? 0.36 : 0.34, 0.3, 0.32, L.a).b(0, hy - 0.06, hz + 0.18, cat ? 0.14 : 0.18, 0.12, 0.12, L.b).b(0, hy - 0.02, hz + 0.25, 0.06, 0.05, 0.03, '#2a1a1a').b(0, hy - 0.1, hz + 0.24, 0.06, 0.02, 0.02, '#ff8a9a');
    for (const sx of [-1, 1]) {
      k.b(sx * 0.08, hy + 0.04, hz + 0.165, 0.07, 0.07, 0.02, L.eye || '#1a1a1a').b(sx * 0.07, hy + 0.06, hz + 0.178, 0.02, 0.02, 0.01, '#ffffff');
      if (cat) { if (L.earfold) k.b(sx * 0.11, hy + 0.15, hz - 0.02, 0.1, 0.05, 0.1, L.a); else { k.b(sx * 0.11, hy + 0.2, hz - 0.02, L.bigear ? 0.14 : 0.1, L.bigear ? 0.2 : 0.14, 0.06, L.point ? L.b : L.a).b(sx * 0.11, hy + 0.19, hz + 0.005, 0.05, 0.08, 0.02, '#ffb0c0'); } if (L.tuft) k.b(sx * 0.11, hy + 0.3, hz - 0.02, 0.03, 0.08, 0.03, L.b); for (let w = 0; w < 2; w++) k.b(sx * 0.15, hy - 0.06 + w * 0.03, hz + 0.2, 0.12, 0.008, 0.008, '#ffffff'); }
      else if (L.ear === 'up') k.b(sx * 0.11, hy + 0.2, hz - 0.04, 0.09, 0.15, 0.06, L.a);
      else if (L.ear === 'big') k.b(sx * 0.13, hy + 0.22, hz - 0.04, 0.13, 0.2, 0.06, L.a);
      else if (L.ear === 'fluff') k.b(sx * 0.19, hy - 0.04, hz - 0.02, 0.1, 0.22, 0.14, L.b);
      else k.b(sx * 0.19, hy - 0.04, hz - 0.02, 0.06, 0.22, 0.12, shade(L.a, -0.12));
    }
    k.b(0, hy - 0.2, hz - 0.05, 0.26, 0.06, 0.1, pet.fam === 'dog' ? '#ff5a6a' : '#5ac8ff').b(0, hy - 0.25, hz + 0.0, 0.06, 0.06, 0.03, '#ffd25a');
    if (L.mask) k.b(0, hy + 0.02, hz + 0.165, 0.2, 0.08, 0.02, L.b);
    if (L.point) k.b(0, hy - 0.06, hz + 0.18, 0.2, 0.14, 0.13, L.b);
    if (L.fluff) k.u(0, ht - 0.04, 0, 0.44, 0.38, len + 0.06, L.a);
    if (L.patch) k.b(0.1, ht + 0.2, 0.0, 0.2, 0.12, 0.24, L.patch).b(-0.08, hy + 0.08, hz, 0.16, 0.14, 0.2, L.patch);
    if (L.spots) for (let i = 0; i < 8; i++) k.b(((i * 37) % 7 - 3) * 0.05, ht + 0.31, ((i * 53) % 9 - 4) * len / 10, 0.07, 0.02, 0.07, L.spots);
    if (L.stripe) for (let i = 0; i < 4; i++) k.b(0, ht + 0.31, -len / 3 + i * len / 4.5, 0.38, 0.02, 0.05, L.stripe);
    const t = L.tail;
    if (t === 'curl') k.b(0, ht + 0.32, -len / 2 - 0.02, 0.12, 0.16, 0.12, L.b);
    else if (t === 'bush') k.b(0, ht + 0.12, -len / 2 - 0.16, 0.14, 0.14, 0.3, L.a, [0.5, 0, 0]);
    else if (t === 'stub') k.b(0, ht + 0.2, -len / 2 - 0.03, 0.08, 0.08, 0.06, L.a);
    else if (t === 'pom') k.b(0, ht + 0.32, -len / 2 - 0.06, 0.14, 0.14, 0.14, L.b);
    else k.b(0, ht + 0.22, -len / 2 - 0.15, 0.06, 0.06, cat ? 0.4 : 0.3, L.a, [cat ? -0.7 : -0.4, 0, 0]);
  } else {
    const fly = !L.walk;
    k.b(0, 0.32, 0, 0.32, 0.3, 0.38, L.a).b(0, 0.27, 0.06, 0.24, 0.18, 0.28, L.b).b(0, 0.55, 0.12, 0.26, 0.24, 0.24, L.a);
    k.b(0, 0.52, 0.29, L.bigbeak ? 0.12 : 0.08, L.bigbeak ? 0.12 : 0.06, L.bigbeak ? 0.24 : 0.12, L.c);
    for (const sx of [-1, 1]) { k.b(sx * 0.08, 0.6, 0.245, 0.055, 0.055, 0.02, '#1a1a1a').b(sx * 0.07, 0.615, 0.256, 0.018, 0.018, 0.01, '#ffffff'); for (let f = 0; f < 3; f++) k.b(sx * 0.19, 0.34 - f * 0.05, -0.02 - f * 0.06, 0.05, 0.16, 0.12, shade(L.a, -0.04 - f * 0.05)); if (L.horns) k.b(sx * 0.09, 0.72, 0.1, 0.05, 0.1, 0.05, L.a); }
    k.b(0, 0.3, -0.26, 0.2, 0.06, 0.18, shade(L.a, -0.1)).b(0, 0.3, -0.34, 0.14, 0.04, 0.08, shade(L.a, -0.18));
    if (L.legs) { k.u(-0.06, -0.4, 0, 0.04, 0.55, 0.04, L.c).u(0.06, -0.4, 0, 0.04, 0.55, 0.04, L.c); }
    if (L.fan) for (let i = 0; i < 9; i++) { const an = (i - 4) * 0.26; k.b(Math.sin(an) * 0.32, 0.6 + Math.cos(an) * 0.3, -0.24, 0.1, 0.44, 0.03, i % 2 ? L.b : L.a, [0, 0, -an]); k.b(Math.sin(an) * 0.5, 0.6 + Math.cos(an) * 0.47, -0.25, 0.07, 0.07, 0.03, L.c); }
    if (L.walk) k.u(-0.08, 0, 0.04, 0.1, 0.17, 0.12, L.c).u(0.08, 0, 0.04, 0.1, 0.17, 0.12, L.c);
    g.userData.fly = fly;
  }
  const m = k.mesh(voxMat(18)); g.add(m); g.scale.setScalar(s); g.userData.body = m;
  return g;
}

// ---------------------------------------------------------------- 상상 생물
const eyes = (k, y, z, gap = 0.1, s = 0.07, c = '#1a1a1a') => { for (const sx of [-1, 1]) { k.b(sx * gap, y, z, s, s, 0.03, '#ffffff'); k.b(sx * gap, y, z + 0.02, s * 0.55, s * 0.55, 0.02, c); k.b(sx * gap - s * 0.15, y + s * 0.18, z + 0.03, s * 0.2, s * 0.2, 0.01, '#ffffff'); } };
export function creatureModel(sp, col) {
  const k = new VK(), c2 = shade(col, -0.15), c3 = shade(col, 0.15);
  switch (sp) {
    case 'jellybird': fillEll(k, 0, 0.62, 0, 0.26, 0.18, 0.26, 0.07, (i, j) => (j > 0 ? c3 : col)); for (let i = 0; i < 8; i++) for (let s2 = 0; s2 < 5; s2++) k.b(Math.cos(i * 0.8) * 0.15, 0.4 - s2 * 0.07, Math.sin(i * 0.8) * 0.15 + Math.sin(s2) * 0.02, 0.04, 0.06, 0.04, s2 % 2 ? c2 : c3); for (const sx of [-1, 1]) k.b(sx * 0.36, 0.62, 0, 0.3, 0.04, 0.18, c3, [0, 0, sx * 0.3]); eyes(k, 0.62, 0.27); k.b(0, 0.55, 0.3, 0.08, 0.05, 0.1, '#ffb84a'); break;
    case 'shellturtle': k.u(0, 0.12, 0, 0.6, 0.12, 0.7, c2); for (let i = 0; i < 7; i++) k.b(((i % 3) - 1) * 0.18, 0.36, (Math.floor(i / 3) - 1) * 0.2, 0.14, 0.24 + (i % 3) * 0.1, 0.14, i % 2 ? col : c3, [0.15, i, 0.15]); k.b(0, 0.22, 0.44, 0.22, 0.18, 0.22, '#9ad08a'); for (const [x, z] of [[-0.25, 0.25], [0.25, 0.25], [-0.25, -0.25], [0.25, -0.25]]) k.u(x, 0, z, 0.12, 0.14, 0.12, '#9ad08a'); eyes(k, 0.26, 0.555, 0.06, 0.05); break;
    case 'boltfox': k.u(0, 0.25, 0, 0.3, 0.26, 0.6, col).u(0, 0.24, 0.05, 0.24, 0.06, 0.4, '#ffffff').b(0, 0.55, 0.32, 0.3, 0.26, 0.28, col).b(0, 0.49, 0.5, 0.12, 0.1, 0.14, '#ffffff').b(0, 0.5, 0.58, 0.05, 0.04, 0.02, '#1a1a1a'); for (const sx of [-1, 1]) { k.b(sx * 0.1, 0.76, 0.28, 0.08, 0.2, 0.05, col); k.b(sx * 0.1, 0.86, 0.28, 0.04, 0.06, 0.04, '#1a1a1a'); } for (let i = 0; i < 4; i++) k.b(0, 0.42 + i * 0.1, -0.36 - i * 0.07, 0.14, 0.11, 0.14, i % 2 ? '#ffffff' : col, [0, 0, i * 0.5]); for (const [x, z] of [[-0.1, 0.22], [0.1, 0.22], [-0.1, -0.22], [0.1, -0.22]]) k.u(x, 0, z, 0.08, 0.25, 0.08, c2); eyes(k, 0.58, 0.465, 0.08, 0.06, '#3a2aff'); break;
    case 'lavasnail': k.u(0, 0, 0.05, 0.3, 0.16, 0.7, '#5a3a3a'); fillEll(k, 0, 0.42, -0.1, 0.24, 0.24, 0.2, 0.06, (i, j, l) => ((Math.abs(i) + Math.abs(j)) % 3 === 0 ? '#ffe85a' : (i + j) % 2 ? col : c3)); k.b(0, 0.26, 0.38, 0.22, 0.24, 0.16, '#5a3a3a'); for (const sx of [-1, 1]) k.b(sx * 0.07, 0.45, 0.42, 0.04, 0.2, 0.04, '#5a3a3a').b(sx * 0.07, 0.56, 0.42, 0.08, 0.08, 0.08, '#ffe85a'); break;
    case 'cloudsheep': fillEll(k, 0, 0.56, 0, 0.32, 0.22, 0.34, 0.07, (i, j) => ((i + j) % 2 ? col : '#ffffff')); k.b(0, 0.56, 0.36, 0.2, 0.22, 0.16, '#5a5a6a'); eyes(k, 0.6, 0.445, 0.06, 0.05); for (const [x, z] of [[-0.12, 0.12], [0.12, 0.12], [-0.12, -0.12], [0.12, -0.12]]) k.u(x, 0, z, 0.07, 0.36, 0.07, '#5a5a6a'); break;
    case 'windray': k.b(0, 0.7, 0, 0.9, 0.06, 0.5, col).b(0, 0.74, 0.05, 0.4, 0.08, 0.4, c3).b(0, 0.7, -0.5, 0.04, 0.04, 0.6, c2); for (let i = 0; i < 5; i++) k.b(-0.32 + i * 0.16, 0.735, 0.0, 0.05, 0.02, 0.3, '#ffffff'); for (const sx of [-1, 1]) k.b(sx * 0.55, 0.68, -0.02, 0.3, 0.05, 0.3, c2, [0, 0, sx * 0.3]); eyes(k, 0.78, 0.26, 0.12, 0.06); break;
    case 'bubblewhale': fillEll(k, 0, 0.7, 0, 0.3, 0.25, 0.4, 0.07, (i, j) => (j < -1 ? '#e8f8ff' : col)); k.b(0, 0.8, -0.5, 0.5, 0.1, 0.18, c2); for (let i = 0; i < 4; i++) k.b((i - 1.5) * 0.08, 1.05 + i * 0.1, 0.2, 0.08, 0.08, 0.08, '#e8f8ff'); eyes(k, 0.78, 0.4, 0.18, 0.07); break;
    case 'gearbeetle': k.u(0, 0.1, 0, 0.5, 0.26, 0.6, col).b(0, 0.4, 0, 0.44, 0.08, 0.54, c3).b(0, 0.445, 0, 0.02, 0.01, 0.5, '#2a2a3a'); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; k.b(Math.cos(a) * 0.22, 0.48, Math.sin(a) * 0.22, 0.07, 0.06, 0.07, '#c8d0d8'); } for (const sx of [-1, 1]) { for (let j = 0; j < 3; j++) k.u(sx * 0.3, 0, (j - 1) * 0.2, 0.12, 0.08, 0.05, '#3a3a4a'); k.b(sx * 0.08, 0.32, 0.46, 0.03, 0.03, 0.14, '#3a3a4a', [0.4, sx * 0.3, 0]); } k.b(0, 0.24, 0.36, 0.26, 0.18, 0.14, c2); eyes(k, 0.27, 0.44, 0.07, 0.05, '#ff3a3a'); break;
    case 'candyslime': fillEll(k, 0, 0.26, 0, 0.3, 0.26, 0.3, 0.06, (i, j) => (j > 2 ? c3 : col)); k.b(0, 0.56, 0, 0.12, 0.12, 0.12, '#ffffff').b(0, 0.63, 0, 0.04, 0.06, 0.04, '#ff3a6a'); eyes(k, 0.3, 0.31, 0.12, 0.08); k.b(0, 0.18, 0.31, 0.16, 0.05, 0.02, '#ff3a6a'); break;
    case 'shadowmoth': k.b(0, 0.7, 0, 0.16, 0.16, 0.4, col); for (let s2 = 0; s2 < 4; s2++) k.b(0, 0.7, -0.24 - s2 * 0.06, 0.12 - s2 * 0.02, 0.12 - s2 * 0.02, 0.06, s2 % 2 ? c2 : col); for (const sx of [-1, 1]) { k.b(sx * 0.3, 0.75, 0.05, 0.42, 0.04, 0.32, c2, [0, 0, sx * 0.2]); k.b(sx * 0.32, 0.77, 0.06, 0.12, 0.05, 0.12, '#c8a8ff'); k.b(sx * 0.42, 0.79, 0.12, 0.05, 0.05, 0.05, '#ffffff'); k.b(sx * 0.06, 0.88, 0.2, 0.03, 0.16, 0.03, c3); } eyes(k, 0.74, 0.205, 0.05, 0.05, '#ff3a3a'); break;
    case 'aurodeer': k.u(0, 0.45, 0, 0.32, 0.3, 0.7, col).u(0, 0.44, 0.05, 0.24, 0.05, 0.5, '#ffffff').b(0, 0.92, 0.38, 0.26, 0.26, 0.3, col).b(0, 0.85, 0.56, 0.12, 0.1, 0.1, c2); for (const [x, z] of [[-0.1, 0.25], [0.1, 0.25], [-0.1, -0.25], [0.1, -0.25]]) k.u(x, 0, z, 0.08, 0.45, 0.08, c2); for (const sx of [-1, 1]) { for (let i = 0; i < 4; i++) k.b(sx * (0.1 + i * 0.04), 1.1 + i * 0.08, 0.34, 0.05, 0.1, 0.05, '#7affd8'); k.b(sx * 0.22, 1.28, 0.34, 0.12, 0.04, 0.04, '#a8ffe8'); } eyes(k, 0.96, 0.535, 0.08, 0.05); break;
    case 'sporemole': fillEll(k, 0, 0.18, 0, 0.24, 0.18, 0.3, 0.06, () => col); k.b(0, 0.18, 0.34, 0.16, 0.12, 0.14, '#ff9ab8'); for (let i = 0; i < 6; i++) k.b((i % 3 - 1) * 0.1, 0.4, -0.05 + Math.floor(i / 3) * 0.12, 0.08, 0.12, 0.08, '#c8ff9a'); for (const sx of [-1, 1]) k.u(sx * 0.24, 0, 0.2, 0.14, 0.06, 0.14, '#ffe0e8'); eyes(k, 0.26, 0.3, 0.1, 0.04); break;
    case 'frostbat': k.b(0, 0.6, 0, 0.32, 0.4, 0.3, '#2a3a4a').b(0, 0.55, 0.1, 0.24, 0.3, 0.14, col); for (const sx of [-1, 1]) for (let f = 0; f < 3; f++) k.b(sx * (0.24 + f * 0.1), 0.66 - f * 0.03, 0, 0.12, 0.04, 0.26 - f * 0.04, f % 2 ? '#5a7a9a' : '#3a5a7a', [0, 0, sx * 0.4]); k.b(0, 0.66, 0.18, 0.06, 0.05, 0.1, '#ffb84a'); eyes(k, 0.72, 0.155, 0.07, 0.05); break;
    case 'sandcrab': k.u(0, 0.1, 0, 0.5, 0.2, 0.4, col).u(0, 0.3, 0, 0.4, 0.04, 0.3, c3); for (const sx of [-1, 1]) { k.b(sx * 0.36, 0.3, 0.24, 0.16, 0.14, 0.18, c2).b(sx * 0.42, 0.34, 0.33, 0.06, 0.1, 0.06, c2); for (let j = 0; j < 3; j++) k.u(sx * 0.3, 0, (j - 1) * 0.12, 0.14, 0.06, 0.04, c2); k.b(sx * 0.08, 0.38, 0.16, 0.04, 0.16, 0.04, c2).b(sx * 0.08, 0.48, 0.16, 0.07, 0.07, 0.07, '#1a1a1a'); } break;
    case 'emberpup': k.u(0, 0.18, 0, 0.36, 0.3, 0.5, col); for (let i = 0; i < 9; i++) k.b((i % 3 - 1) * 0.1, 0.5 + Math.floor(i / 3) * 0.08, (Math.floor(i / 3) - 1) * 0.12, 0.07, 0.16, 0.07, i % 2 ? '#ff5a2a' : '#ffd84a'); for (const [x, z] of [[-0.12, 0.17], [0.12, 0.17], [-0.12, -0.17], [0.12, -0.17]]) k.u(x, 0, z, 0.08, 0.18, 0.08, c2); eyes(k, 0.38, 0.265, 0.08, 0.06); break;
    case 'glowfrog': k.u(0, 0, 0, 0.5, 0.28, 0.46, col).u(0, 0, 0.06, 0.4, 0.2, 0.4, '#e8ffd8'); for (let i = 0; i < 6; i++) k.b(((i * 37) % 5 - 2) * 0.08, 0.285, ((i * 23) % 5 - 2) * 0.07, 0.06, 0.02, 0.06, c3); for (const sx of [-1, 1]) { k.b(sx * 0.14, 0.34, 0.12, 0.14, 0.14, 0.14, col); k.b(sx * 0.14, 0.36, 0.195, 0.08, 0.08, 0.02, '#1a1a1a'); k.u(sx * 0.3, 0, 0.0, 0.18, 0.08, 0.3, c2); } k.b(0, 0.22, 0.235, 0.24, 0.03, 0.02, '#2a4a1a'); break;
    case 'pearlfish': k.b(0, 0.6, 0, 0.26, 0.3, 0.56, col); for (let i = 0; i < 6; i++) k.b(0.135, 0.6 + (i % 2 - 0.5) * 0.1, 0.18 - i * 0.07, 0.01, 0.05, 0.05, c3); k.b(0, 0.6, -0.36, 0.06, 0.3, 0.2, c2); for (const sx of [-1, 1]) k.b(sx * 0.24, 0.66, 0.02, 0.3, 0.04, 0.2, c3, [0, 0, sx * 0.3]); k.b(0, 0.6, 0.06, 0.18, 0.18, 0.18, '#ffffff'); eyes(k, 0.66, 0.285, 0.08, 0.05); break;
    case 'mossyak': k.u(0, 0.3, 0, 0.56, 0.5, 0.8, col); fillEll(k, 0, 0.62, 0, 0.32, 0.12, 0.44, 0.07, (i, j) => (j > 0 ? '#6aa84a' : '#5a8a3a')); k.b(0, 0.66, 0.48, 0.3, 0.3, 0.26, c2); for (const sx of [-1, 1]) k.b(sx * 0.2, 0.84, 0.48, 0.2, 0.06, 0.06, '#e8e0c8').b(sx * 0.3, 0.9, 0.48, 0.06, 0.1, 0.06, '#e8e0c8'); for (const [x, z] of [[-0.18, 0.28], [0.18, 0.28], [-0.18, -0.28], [0.18, -0.28]]) k.u(x, 0, z, 0.12, 0.3, 0.12, c2); eyes(k, 0.7, 0.615, 0.08, 0.05); break;
    default: k.u(0, 0, 0, 0.5, 0.5, 0.5, col); eyes(k, 0.3, 0.26);
  }
  return k.mesh(voxMat(16));
}

// ---------------------------------------------------------------- 자원 (방식별, 작은 도트로 채움)
const RES_CACHE = new Map();
export function resourceGeo(kind, col, variant, extra) {
  const key = [kind, col, variant, extra].join('|'); if (RES_CACHE.has(key)) return RES_CACHE.get(key);
  const r = R0(variant * 9973 + col.length * 31 + kind.length), k = new VK(), c2 = shade(col, -0.18), c3 = shade(col, 0.18), v = 0.09;
  switch (kind) {
    case 'mine': { for (let i = 0; i < 3; i++) { const cx = (r() - 0.5) * 0.6, cz = (r() - 0.5) * 0.6, s = 0.3 + r() * 0.2; fillEll(k, cx, s * 0.7, cz, s, s * 0.75, s * 0.9, v, (a, b, c) => (r() < 0.16 ? (r() < 0.5 ? col : c3) : jit(i % 2 ? '#8a8a96' : '#a0a0ac', 0.12, r))); } break; }
    case 'crystal': { k.u(0, 0, 0, 0.8, 0.12, 0.8, '#5a5a6a'); for (let i = 0; i < 6; i++) { const h = 0.5 + r() * 1.0, a = r() * 6.28, d = i ? 0.25 + r() * 0.12 : 0, tx = Math.cos(a) * d, tz = Math.sin(a) * d; const n = Math.round(h / 0.08), lean = i ? 0.25 : 0; for (let j = 0; j < n; j++) { const t = j / n, w = (0.22 - t * 0.16) * (i ? 0.8 : 1.1); k.b(tx + Math.cos(a) * lean * t * h, 0.12 + j * 0.08 + 0.04, tz + Math.sin(a) * lean * t * h, w, 0.08, w, j % 3 === 0 ? c3 : t > 0.8 ? '#ffffff' : col); } } break; }
    case 'chop': { const h = 1.4 + r() * 0.9, style = extra || 'round';
      if (style === 'cactus') { fillCyl(k, 0, 0, 0, 0.16, 0.14, h, 0.07, (i, j) => ((i + j) % 4 === 0 ? '#e8f0c8' : jit(col, 0.1, r))); for (const s of [-1, 1]) { const y0 = h * (0.35 + r() * 0.2); for (let j = 0; j < 4; j++) k.b(s * (0.2 + j * 0.06), y0, 0, 0.08, 0.1, 0.1, col); fillCyl(k, s * 0.42, y0, 0, 0.09, 0.08, 0.4, 0.07, () => jit(col, 0.1, r)); } break; }
      fillCyl(k, 0, 0, 0, 0.13, 0.1, h, 0.07, (i, j) => jit(style === 'vine' ? '#5a7a3a' : '#7a5a3a', 0.12, r));
      if (style === 'pine') for (let i = 0; i < 4; i++) fillCyl(k, 0, h * 0.4 + i * 0.4, 0, 0.62 - i * 0.14, 0.12, 0.42, 0.09, (a, b, c, t) => jit(i % 2 ? col : c2, 0.12, r));
      else if (style === 'shroom') { fillEll(k, 0, h, 0, 0.7, 0.26, 0.7, 0.09, (i, j, l) => ((i * i + l * l) % 7 === 0 && j > 0 ? '#ffffff' : jit(col, 0.1, r))); }
      else if (style === 'vine') { for (let i = 0; i < 9; i++) k.b(Math.sin(i * 1.2) * 0.22, 0.3 + i * h / 9, Math.cos(i * 1.2) * 0.22, 0.12, 0.12, 0.12, i % 2 ? col : c3); fillEll(k, 0, h + 0.1, 0, 0.3, 0.2, 0.3, 0.09, () => jit(col, 0.12, r)); }
      else { fillEll(k, 0, h, 0, 0.62, 0.5, 0.62, 0.1, (i, j) => jit(j > 2 ? c3 : col, 0.12, r)); fillEll(k, 0.3, h - 0.2, 0.2, 0.32, 0.28, 0.32, 0.1, () => jit(c2, 0.1, r)); }
      break; }
    case 'pick': { fillEll(k, 0, 0.36, 0, 0.5, 0.36, 0.5, 0.09, (i, j) => jit(extra || '#4a8a3a', 0.14, r)); for (let i = 0; i < 10; i++) { const a = r() * 6.28, y = 0.15 + r() * 0.5; k.b(Math.cos(a) * 0.5, y, Math.sin(a) * 0.5, 0.13, 0.13, 0.13, col).b(Math.cos(a) * 0.53, y + 0.05, Math.sin(a) * 0.53, 0.04, 0.04, 0.04, '#ffffff'); } break; }
    case 'pluck': { for (let f = 0; f < 3; f++) { const ox = (f - 1) * 0.22, oz = (r() - 0.5) * 0.2, h = 0.45 + r() * 0.3; k.u(ox, 0, oz, 0.04, h, 0.04, '#4a8a3a'); for (let i = 0; i < 6; i++) { const a = i * 1.05; k.b(ox + Math.cos(a) * 0.1, h + 0.04, oz + Math.sin(a) * 0.1, 0.1, 0.04, 0.1, i % 2 ? col : c3); } k.b(ox, h + 0.06, oz, 0.08, 0.08, 0.08, '#ffe85a'); k.b(ox + 0.07, h * 0.4, oz, 0.12, 0.03, 0.06, '#5aa84a', [0, 0, 0.4]); } break; }
    case 'scoop': { for (let i = 0; i < 18; i++) { const a = i / 18 * 6.28; k.u(Math.cos(a) * 0.85, 0, Math.sin(a) * 0.85, 0.16, 0.14 + r() * 0.1, 0.16, jit('#7a7a80', 0.12, r)); } k.u(0, 0, 0, 1.6, 0.06, 1.6, '#5a5a5a'); k.u(0, 0.04, 0, 1.5, 0.08, 1.5, col); for (let i = 0; i < 8; i++) k.b((r() - 0.5) * 1.1, 0.13, (r() - 0.5) * 1.1, 0.1, 0.02, 0.1, c3); break; }
    case 'suck': { fillCyl(k, 0, 0, 0, 0.5, 0.25, 0.5, 0.08, () => jit('#6a6a6a', 0.14, r)); k.u(0, 0.5, 0, 0.36, 0.06, 0.36, col); for (let i = 0; i < 5; i++) k.b((r() - 0.5) * 0.3, 0.5 + r() * 0.1, (r() - 0.5) * 0.3, 0.06, 0.06, 0.06, c3); break; }
    case 'melt': { fillEll(k, 0, 0.45, 0, 0.5, 0.45, 0.5, 0.1, (i, j) => (r() < 0.12 ? '#ffffff' : jit(j > 2 ? c3 : col, 0.08, r))); k.b(0.2, 0.95, 0, 0.3, 0.2, 0.3, c3); break; }
    case 'orb': { fillEll(k, 0, 1.1, 0, 0.26, 0.26, 0.26, 0.07, (i, j) => (j > 1 ? '#ffffff' : col)); for (let i = 0; i < 6; i++) { const a = i * 1.05; k.b(Math.cos(a) * 0.4, 1.1 + Math.sin(a * 2) * 0.05, Math.sin(a) * 0.4, 0.06, 0.06, 0.06, c3); } break; }
    case 'dig': { fillEll(k, 0, 0.1, 0, 0.6, 0.22, 0.5, 0.09, () => jit('#8a6a4a', 0.14, r)); for (let i = 0; i < 5; i++) k.b(0.1 + i * 0.06, 0.3 + i * 0.07, 0, 0.08, 0.08, 0.08, col); k.b(0.38, 0.62, 0, 0.18, 0.12, 0.12, col).b(-0.2, 0.3, 0.15, 0.36, 0.08, 0.08, col, [0, 0.5, 0]).b(-0.36, 0.3, 0.2, 0.1, 0.12, 0.12, col); break; }
    case 'charge': { k.u(0, 0, 0, 0.7, 0.18, 0.7, '#4a4a5a').u(0, 0.18, 0, 0.5, 0.08, 0.5, '#6a6a7a'); for (let j = 0; j < 14; j++) k.b(0, 0.3 + j * 0.08, 0, 0.3 - Math.abs(j - 7) * 0.012, 0.08, 0.3 - Math.abs(j - 7) * 0.012, j % 4 === 0 ? '#ffffff' : col); k.u(0, 1.42, 0, 0.42, 0.14, 0.42, c3); break; }
  }
  const geo = k.geo(); RES_CACHE.set(key, geo); return geo;
}
export function resourceModel(kind, col, variant, extra) { const m = new THREE.Mesh(resourceGeo(kind, col, variant, extra), ['orb', 'charge', 'crystal'].includes(kind) ? voxMat(11, 0.35) : voxMat(11)); m.castShadow = true; m.receiveShadow = true; return m; }

// ---------------------------------------------------------------- 장식 템플릿 (인스턴스로 많이 세움)
const DECO = new Map();
export function decoTemplate(name, B, variant) {
  const key = name + ':' + B.id + ':' + variant; if (DECO.has(key)) return DECO.get(key);
  const r = R0(variant * 7919 + name.length * 131 + B.id.length * 17), k = new VK(), rk = B.r, g0 = B.g[0], g1 = B.g[1]; let solid = 0.5, glow = 0;
  const leaf = (cx, cy, cz, rx, ry, rz, col, v = 0.12) => fillEll(k, cx, cy, cz, rx, ry, rz, v, (i, j) => jit(j > 0 ? shade(col, 0.08) : col, 0.14, r));
  const trunk = (h, c = '#6a4a2a', r0 = 0.16, bend = 0) => { const n = Math.round(h / 0.1); for (let j = 0; j < n; j++) { const t = j / n, w = r0 * (1 - t * 0.35) * 2; k.b(Math.sin(t * 2) * bend, j * 0.1 + 0.05, 0, w, 0.1, w, jit(c, 0.1, r)); } for (let i = 0; i < 4; i++) { const a = i * 1.57 + r(); k.b(Math.cos(a) * r0 * 1.4, 0.05, Math.sin(a) * r0 * 1.4, 0.12, 0.1, 0.12, shade(c, -0.08)); } };
  const rock = (s, c) => { fillEll(k, 0, s * 0.45, 0, s * 0.6, s * 0.5, s * 0.55, 0.11, (i, j) => jit(j > 1 && (name.includes('snow') || name.includes('ice')) ? '#ffffff' : j > 1 && name.includes('moss') ? '#5a9a4a' : c, 0.16, r)); fillEll(k, s * 0.4, s * 0.25, s * 0.2, s * 0.3, s * 0.25, s * 0.3, 0.11, () => jit(shade(c, -0.06), 0.14, r)); };
  switch (name) {
    case 'jungletree': { const h = 2.6 + r() * 1.4; trunk(h, '#5a3a22', 0.18); for (let i = 0; i < 4; i++) leaf((r() - 0.5) * 1.1, h + (r() - 0.3) * 0.6, (r() - 0.5) * 1.1, 0.7, 0.4, 0.7, '#2a8a3a'); for (let i = 0; i < 6; i++) k.b((r() - 0.5) * 1.4, h - 0.5 - r(), (r() - 0.5) * 1.4, 0.05, 0.6 + r(), 0.05, '#3a7a2a'); solid = 0.4; break; }
    case 'roundtree': { const h = 1.5 + r(); trunk(h, '#7a5a3a', 0.14); const c = ['#5ab84a', '#e8a03a', '#d84a3a', '#8ac84a'][Math.floor(r() * 4)]; leaf(0, h + 0.2, 0, 0.8, 0.7, 0.8, c); leaf(0.35, h - 0.1, 0.25, 0.45, 0.4, 0.45, shade(c, -0.06)); solid = 0.35; break; }
    case 'pine': case 'pinesmall': { const h = name === 'pinesmall' ? 0.5 : 1.0 + r() * 0.8; trunk(h + 0.5, '#5a3a22', 0.12); for (let i = 0; i < (name === 'pinesmall' ? 3 : 5); i++) fillCyl(k, 0, h * 0.3 + i * 0.36, 0, 0.75 - i * 0.13, 0.08, 0.42, 0.1, (a, b, c2, t) => jit(i % 2 ? '#2a6a3a' : '#3a7a44', 0.12, r)); if (B.atmo === 'snow' || B.id === 'tundra') for (let i = 0; i < 3; i++) k.b(0, h * 0.3 + i * 0.36 + 0.42, 0, 0.6 - i * 0.14, 0.06, 0.6 - i * 0.14, '#ffffff'); solid = 0.35; break; }
    case 'palm': { const h = 2 + r(); for (let j = 0; j < 20; j++) k.b(Math.sin(j * 0.12) * 0.4, j * h / 20, 0, 0.18, h / 20 + 0.02, 0.18, j % 2 ? '#a8804a' : '#8a6a3a'); for (let i = 0; i < 7; i++) { const a = i * 0.9; for (let s2 = 0; s2 < 6; s2++) k.b(0.4 + Math.cos(a) * s2 * 0.16, h + 0.1 - s2 * s2 * 0.02, Math.sin(a) * s2 * 0.16, 0.18, 0.04, 0.12, s2 % 2 ? '#3ab84a' : '#2a9a3a', [0, -a, 0]); } for (let i = 0; i < 3; i++) k.b(0.4 + (i - 1) * 0.1, h - 0.1, 0.05, 0.12, 0.12, 0.12, '#7a5a3a'); solid = 0.25; break; }
    case 'flametree': { const h = 1.6 + r(); trunk(h, '#2a1414', 0.15); leaf(0, h + 0.2, 0, 0.7, 0.8, 0.7, '#ff7a2a', 0.12); for (let i = 0; i < 8; i++) k.b((r() - 0.5) * 1.2, h + 0.6 + r() * 0.5, (r() - 0.5) * 1.2, 0.1, 0.18, 0.1, '#ffd84a'); glow = 1; solid = 0.35; break; }
    case 'bendtree': { const h = 2.2; trunk(h, '#8a7a5a', 0.13, 0.7); leaf(0.9, h + 0.1, 0, 0.8, 0.3, 0.6, '#7ac8a8'); solid = 0.3; break; }
    case 'deadtree': { trunk(2.2, '#4a3a2a', 0.13); for (const [y, s, l] of [[1.5, 1, 0.7], [1.1, -1, 0.6], [1.8, -1, 0.4]]) for (let i = 0; i < 6; i++) k.b(s * i * l / 6, y + i * 0.05, 0, 0.08, 0.08, 0.08, '#4a3a2a'); solid = 0.25; break; }
    case 'lollitree': { for (let j = 0; j < 16; j++) k.b(0, j * 0.1 + 0.05, 0, 0.1, 0.1, 0.1, '#ffffff'); const c = ['#ff5a8a', '#5ac8ff', '#ffd84a'][Math.floor(r() * 3)]; for (let i = 0; i < 40; i++) { const a = i * 0.45, d = i * 0.012; k.b(Math.cos(a) * d, 1.9 + Math.sin(a) * d, 0, 0.1, 0.1, 0.18, i % 4 < 2 ? c : '#ffffff'); } solid = 0.25; break; }
    case 'candycane': { for (let j = 0; j < 18; j++) k.b(0, j * 0.1 + 0.05, 0, 0.16, 0.1, 0.16, Math.floor(j / 2) % 2 ? '#ff3a5a' : '#ffffff'); for (let i = 0; i < 6; i++) { const a = i / 5 * Math.PI; k.b(0.2 - Math.cos(a) * 0.2, 1.85 + Math.sin(a) * 0.2, 0, 0.16, 0.12, 0.16, i % 2 ? '#ff3a5a' : '#ffffff'); } solid = 0.2; break; }
    case 'gumdrop': fillEll(k, 0, 0.25, 0, 0.32, 0.28, 0.32, 0.08, (i, j) => (j > 1 && r() < 0.3 ? '#ffffff' : ['#7aff9a', '#ff9a5a', '#c87aff'][variant % 3])); solid = 0.3; break;
    case 'fern': case 'shrub': case 'burnbush': case 'reeds': case 'kelp': case 'zapvine': case 'flowerbed': case 'vine': case 'grass': {
      const c = { fern: '#3aa84a', shrub: '#7a8a5a', burnbush: '#ff8a3a', reeds: '#8aa84a', kelp: '#3a8a6a', zapvine: '#9a7aff', flowerbed: '#5aa84a', vine: '#3a8a3a', grass: shade(g1, -0.08) }[name];
      const n = name === 'grass' ? 6 : 10;
      for (let i = 0; i < n; i++) { const x = (r() - 0.5) * 0.7, z = (r() - 0.5) * 0.7, h = (name === 'grass' ? 0.15 : 0.35) + r() * (name === 'grass' ? 0.2 : 0.6), lx = (r() - 0.5) * 0.3, lz = (r() - 0.5) * 0.3, m = Math.max(2, Math.round(h / 0.08)); for (let j = 0; j < m; j++) k.b(x + lx * j / m, j * 0.08 + 0.04, z + lz * j / m, 0.05, 0.08, 0.05, jit(c, 0.14, r)); if (name === 'reeds') k.b(x + lx, h + 0.06, z + lz, 0.08, 0.16, 0.08, '#7a5a3a'); }
      if (name === 'flowerbed') for (let i = 0; i < 7; i++) { const x = (r() - 0.5) * 0.7, z = (r() - 0.5) * 0.7, c2 = ['#ff5a8a', '#ffd84a', '#ffffff', '#c87aff'][i % 4]; k.b(x, 0.5, z, 0.12, 0.05, 0.12, c2).b(x, 0.53, z, 0.05, 0.05, 0.05, '#ffe85a'); }
      if (name === 'zapvine') glow = 0.6; solid = 0; break; }
    case 'icepillar': case 'seracs': case 'aurorapillar': { const h = 1.4 + r() * 2.4, c = name === 'aurorapillar' ? '#3a5a8a' : '#cfeeff'; fillCyl(k, 0, 0, 0, 0.36, 0.22, h, 0.1, (i, j, l, t) => jit(t > 0.8 && name === 'aurorapillar' ? '#7affd8' : c, 0.1, r)); if (name !== 'aurorapillar') k.b(0, h, 0, 0.3, 0.2, 0.3, '#ffffff'); if (name === 'aurorapillar') glow = 0.5; solid = 0.35; break; }
    case 'iceshard': case 'crystalspike': case 'prism': case 'spiralcrystal': { const cc = name === 'iceshard' ? '#bfefff' : name === 'spiralcrystal' ? '#ff9aff' : shade(rk, 0.2); for (let s2 = 0; s2 < 4; s2++) { const a = r() * 6.28, d = s2 ? 0.25 : 0, h = 0.5 + r() * (name === 'spiralcrystal' ? 1.6 : 1), n = Math.round(h / 0.08); for (let j = 0; j < n; j++) { const t = j / n, w = 0.2 * (1 - t * 0.8); k.b(Math.cos(a) * (d + t * 0.2) + (name === 'spiralcrystal' ? Math.cos(t * 6) * 0.1 : 0), j * 0.08 + 0.04, Math.sin(a) * (d + t * 0.2), w, 0.08, w, t > 0.85 ? '#ffffff' : j % 3 ? cc : shade(cc, 0.15)); } } glow = 0.35; solid = 0.25; break; }
    case 'snowrock': case 'sandrock': case 'tundrarock': case 'mossrock': case 'blackrock': case 'stone': case 'metalrock': case 'glowrock': case 'waverock': case 'basalt': { const s = 0.8 + r() * 0.9; rock(s, name === 'basalt' ? '#2a2224' : rk); if (name === 'glowrock') { for (let i = 0; i < 5; i++) k.b((r() - 0.5) * s, s * (0.3 + r() * 0.5), (r() - 0.5) * s, 0.1, 0.1, 0.1, '#7affd8'); glow = 0.3; } solid = s * 0.55; break; }
    case 'boulders': { for (let i = 0; i < 3; i++) { const s = 0.5 + r() * 0.5; fillEll(k, (r() - 0.5) * 0.9, s * 0.4, (r() - 0.5) * 0.9, s * 0.55, s * 0.45, s * 0.5, 0.11, () => jit(rk, 0.16, r)); } solid = 0.7; break; }
    case 'lavacrack': { for (let i = 0; i < 16; i++) { const t = i / 15 - 0.5; k.u(t * 1.8, 0, Math.sin(t * 5) * 0.2, 0.14, 0.04, 0.14, i % 3 ? '#ff5a1a' : '#ffd02a'); } glow = 1; solid = 0; break; }
    case 'smokestack': case 'pipe': { const h = 1.2 + r() * 1.4; fillCyl(k, 0, 0, 0, 0.28, 0.22, h, 0.09, (i, j) => jit(name === 'pipe' ? '#7a8494' : '#2a2224', 0.12, r)); k.u(0, h, 0, 0.5, 0.12, 0.5, name === 'pipe' ? '#9aa4b0' : '#ff5a1a'); solid = 0.3; break; }
    case 'dune': fillEll(k, 0, 0, 0, 1.4, 0.4, 0.8, 0.14, (i, j) => jit(j > 0 ? g1 : g0, 0.08, r)); solid = 0; break;
    case 'cactus': { fillCyl(k, 0, 0, 0, 0.14, 0.12, 1.2, 0.07, (i, j) => ((i + j) % 4 === 0 ? '#e8f0c8' : jit('#5aa84a', 0.1, r))); fillCyl(k, 0.25, 0.5, 0, 0.08, 0.07, 0.35, 0.07, () => '#5aa84a'); k.b(0.15, 0.55, 0, 0.12, 0.08, 0.08, '#5aa84a'); k.b(0, 1.24, 0, 0.1, 0.08, 0.1, '#ff7ab8'); solid = 0.2; break; }
    case 'crevasse': { for (let i = 0; i < 12; i++) k.u((i - 6) * 0.16, 0, Math.sin(i) * 0.1, 0.18, 0.03, 0.18, '#5a9ad8'); solid = 0; break; }
    case 'coral': { for (let s2 = 0; s2 < 5; s2++) { const x = (r() - 0.5) * 0.5, z = (r() - 0.5) * 0.5, c = ['#ff7a9a', '#ffb84a', '#c87aff'][s2 % 3], h = 0.4 + r() * 0.8, n = Math.round(h / 0.08); for (let j = 0; j < n; j++) k.b(x + Math.sin(j * 0.6 + s2) * 0.06, j * 0.08 + 0.04, z, 0.09, 0.08, 0.09, c); k.b(x, h + 0.04, z, 0.14, 0.08, 0.14, shade(c, 0.15)); } solid = 0.2; break; }
    case 'shell': k.u(0, 0, 0, 0.5, 0.12, 0.4, '#ffe8f0').u(0, 0.12, 0, 0.36, 0.08, 0.28, '#ffd0e0'); for (let i = 0; i < 4; i++) k.b(-0.18 + i * 0.12, 0.13, 0, 0.03, 0.03, 0.4, '#f0b8c8'); solid = 0; break;
    case 'flamerock': { rock(0.9, '#5a2a1a'); for (let i = 0; i < 5; i++) k.u((i - 2) * 0.16, 0.6, (r() - 0.5) * 0.3, 0.1, 0.2 + r() * 0.4, 0.1, i % 2 ? '#ff7a2a' : '#ffd84a'); glow = 0.4; solid = 0.45; break; }
    case 'floatrock': { const y = 1.5 + r() * 1.4; fillEll(k, 0, y, 0, 0.55, 0.3, 0.5, 0.11, (i, j) => jit(j > 0 ? '#7ac8a8' : rk, 0.12, r)); for (let i = 0; i < 4; i++) k.b((r() - 0.5) * 0.5, y - 0.4 - r() * 0.2, (r() - 0.5) * 0.4, 0.1, 0.1, 0.1, rk); solid = 0; break; }
    case 'windmill': { fillCyl(k, 0, 0, 0, 0.18, 0.12, 2, 0.08, () => '#e8e8f0'); for (let i = 0; i < 3; i++) { const a = i * 2.09 + r(); for (let s2 = 1; s2 < 8; s2++) k.b(Math.cos(a) * s2 * 0.11, 2 + Math.sin(a) * s2 * 0.11, 0.18, 0.1, 0.1, 0.04, '#ffffff'); } solid = 0.2; break; }
    case 'rodpillar': { k.u(0, 0, 0, 0.5, 0.25, 0.5, '#3a3a5a'); for (let j = 0; j < 26; j++) k.b(0, 0.3 + j * 0.1, 0, 0.12, 0.1, 0.12, j % 5 === 0 ? '#5a5a7a' : '#c8c8e8'); k.b(0, 2.95, 0, 0.24, 0.24, 0.24, '#ffe85a'); glow = 0.3; solid = 0.25; break; }
    case 'stump': fillCyl(k, 0, 0, 0, 0.3, 0.28, 0.4, 0.08, (i, j, l, t) => (t > 0.85 ? '#c8a070' : jit('#7a5a3a', 0.12, r))); solid = 0.3; break;
    case 'giantshroom': { const h = 1.8 + r() * 1.4, c = ['#e85a5a', '#c87aff', '#ffb84a'][Math.floor(r() * 3)]; fillCyl(k, 0, 0, 0, 0.22, 0.17, h, 0.08, () => jit('#f0e8d8', 0.06, r)); fillEll(k, 0, h + 0.1, 0, 0.9, 0.36, 0.9, 0.11, (i, j, l) => (j > 0 && (i * 3 + l * 5) % 7 === 0 ? '#ffffff' : jit(c, 0.1, r))); solid = 0.3; break; }
    case 'tinyshroom': for (let i = 0; i < 4; i++) { const x = (r() - 0.5) * 0.6, z = (r() - 0.5) * 0.6, h = 0.15 + r() * 0.2; k.u(x, 0, z, 0.06, h, 0.06, '#f0e8d8').u(x, h, z, 0.2, 0.08, 0.2, '#e85a8a').b(x, h + 0.09, z, 0.05, 0.02, 0.05, '#ffffff'); } solid = 0; break;
    case 'puffball': fillEll(k, 0, 0.3, 0, 0.34, 0.3, 0.34, 0.08, (i, j) => (r() < 0.1 ? '#e0d8c8' : '#f6efe0')); solid = 0.3; break;
    case 'bubblepool': { k.u(0, 0, 0, 1.2, 0.04, 1.2, '#7aa83a'); for (let i = 0; i < 6; i++) k.b((r() - 0.5) * 0.9, 0.1 + r() * 0.1, (r() - 0.5) * 0.9, 0.1, 0.1, 0.1, '#c8ff7a'); glow = 0.2; solid = 0; break; }
    case 'icebell': { k.u(0, 0, 0, 0.08, 1.6, 0.08, '#a8c8e8'); fillCyl(k, 0, 1.2, 0, 0.2, 0.08, 0.3, 0.06, () => '#bfefff'); k.b(0, 1.16, 0, 0.08, 0.08, 0.08, '#ffffff'); glow = 0.2; solid = 0.15; break; }
    case 'gearrock': { rock(0.9, '#7a8494'); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28; k.b(Math.cos(a) * 0.55, 0.5, Math.sin(a) * 0.55, 0.14, 0.2, 0.14, '#9aa4b0', [0, -a, 0]); } solid = 0.55; break; }
    case 'boltpile': for (let i = 0; i < 7; i++) k.u((r() - 0.5) * 0.6, 0, (r() - 0.5) * 0.6, 0.12, 0.12 + r() * 0.2, 0.12, jit('#c8d0d8', 0.12, r)); solid = 0; break;
    case 'glowplant': case 'glowtube': { const c = name === 'glowtube' ? '#7a5aff' : '#7af0ff'; for (let s2 = 0; s2 < 4; s2++) { const h = 0.5 + r() * 1.1, x = (r() - 0.5) * 0.6, z = (r() - 0.5) * 0.6; for (let j = 0; j < Math.round(h / 0.08); j++) k.b(x, j * 0.08 + 0.04, z, 0.07, 0.08, 0.07, '#2a2a4a'); fillEll(k, x, h + 0.1, z, 0.12, 0.12, 0.12, 0.06, () => c); } glow = 0.8; solid = 0; break; }
    case 'landpad': { for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) if (i * i + j * j <= 18) k.u(i * 0.3, 0, j * 0.3, 0.29, 0.08, 0.29, (i + j) % 2 ? '#8a94a4' : '#a8b0bc'); for (let a = 0; a < 8; a++) k.u(Math.cos(a * 0.785) * 1.3, 0.08, Math.sin(a * 0.785) * 1.3, 0.12, 0.04, 0.12, '#ffd25a'); glow = 0; solid = 0; break; }
    default: rock(0.6, rk); solid = 0.3;
  }
  const out = { geo: k.geo(), solid, glow }; DECO.set(key, out); return out;
}

// ---------------------------------------------------------------- 우주선 · 타워
export function shipModel(col = '#f0f2f8', accent = '#ff5a6a', lv = 0) {
  const k = new VK();
  fillCyl(k, 0, 0.5, 0, 0.72, 0.66, 2.3, 0.12, (i, j, l, t) => (j % 6 === 0 ? shade(col, -0.08) : col));
  fillCyl(k, 0, 2.8, 0, 0.6, 0.12, 1.0, 0.12, (i, j, l, t) => (t > 0.7 ? accent : col));
  for (let i = 0; i < 3; i++) { k.b(0, 2.0 + i * 0.0, 0.72, 0.5, 0.5, 0.06, '#2a4a8a').b(0, 2.0, 0.76, 0.36, 0.36, 0.03, '#9ad8ff').b(-0.1, 2.1, 0.78, 0.08, 0.08, 0.01, '#ffffff'); }
  for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { for (let j = 0; j < 8; j++) k.u(x * (0.7 + j * 0.05), j * 0.15, z * (0.7 + j * 0.05), x ? 0.12 : 0.36, 0.15, z ? 0.12 : 0.36, j % 2 ? accent : shade(accent, -0.1)); k.u(x * 1.2, 0, z * 1.2, 0.22, 0.12, 0.22, '#6a7480'); }
  k.u(0, 0.25, 0, 1.0, 0.25, 1.0, '#5a6474').u(0, 1.25, 0, 1.5, 0.12, 1.5, accent);
  for (let i = 0; i < 8; i++) { const a = i * 0.785; k.b(Math.cos(a) * 0.72, 1.6, Math.sin(a) * 0.72, 0.08, 0.08, 0.08, lv > 3 ? '#ffd25a' : '#7af0ff'); }
  if (lv >= 5) for (const s of [-1, 1]) k.b(s * 1.1, 1.8, 0, 0.6, 0.12, 0.8, '#ffd25a', [0, 0, s * 0.5]);
  const g = new THREE.Group(); g.add(k.mesh(voxMat(9)));
  const fk = new VK(); fillCyl(fk, 0, -1.0, 0, 0.12, 0.42, 1.0, 0.1, (i, j, l, t) => (t > 0.6 ? '#ffffff' : t > 0.3 ? '#ffd25a' : '#ff6a2a'));
  const flame = fk.mesh(voxMat(9, 0.9)); flame.position.y = 0.3; g.add(flame); g.userData.flame = flame;
  return g;
}
export function towerModel(cols) {
  const g = new THREE.Group(), layers = [];
  const n = 10;
  for (let i = 0; i < n; i++) { const w = 2.2 - i * 0.13, col = cols[i % cols.length], k = new VK(); fillCyl(k, 0, 0, 0, w / 2, w / 2 - 0.04, 0.5, 0.11, (a, b, c, t) => (b === 0 ? shade(col, -0.1) : (a + c) % 5 === 0 ? shade(col, 0.15) : col)); for (let s = 0; s < 4; s++) k.b(Math.cos(s * 1.57) * w * 0.5, 0.25, Math.sin(s * 1.57) * w * 0.5, 0.1, 0.1, 0.1, '#7af0ff'); const m = k.mesh(voxMat(9, 0.05)); m.position.y = i * 0.52; m.visible = false; g.add(m); layers.push(m); }
  const top = new VK().u(0, 0, 0, 0.1, 1.8, 0.1, '#ffffff').b(0.38, 1.5, 0, 0.66, 0.42, 0.04, '#3ac8ff').b(0.38, 1.5, 0.025, 0.2, 0.2, 0.02, '#ffffff').b(0, 0, 0, 0.6, 0.12, 0.6, '#ffd84a').b(0, 1.9, 0, 0.16, 0.16, 0.16, '#ffd84a').mesh(voxMat(9, 0.4)); top.position.y = n * 0.52; top.visible = false; g.add(top); layers.push(top);
  g.userData.layers = layers; return g;
}
