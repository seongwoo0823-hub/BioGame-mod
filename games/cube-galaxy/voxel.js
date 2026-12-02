// 큐브 갤럭시: 블록(정육면체) 모델 도구와 모든 모델(우주인·펫·생물·자원·장식·우주선·타워)
import * as THREE from 'three';

const BOX = new THREE.BoxGeometry(1, 1, 1).toNonIndexed();
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _n = new THREE.Matrix3(), _c = new THREE.Color();
export const MAT = new THREE.MeshLambertMaterial({ vertexColors: true });
export const MAT_GLOW = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#ffffff', emissiveIntensity: 0.35 });

/** 정육면체를 모아 한 지오메트리로 */
export class VK {
  constructor() { this.parts = []; }
  b(x, y, z, w, h, d, col, r) { this.parts.push({ x, y, z, w, h, d, col, r }); return this; }
  /** 아래쪽 면 기준(y가 바닥) */
  u(x, y, z, w, h, d, col, r) { return this.b(x, y + h / 2, z, w, h, d, col, r); }
  /** 다른 키트를 행렬 M으로 옮겨 합침 */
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
        const sh = _v.y > 0.5 ? 1.06 : _v.y < -0.5 ? 0.72 : 0.9; col[i * 3] = Math.min(1, _c.r * sh); col[i * 3 + 1] = Math.min(1, _c.g * sh); col[i * 3 + 2] = Math.min(1, _c.b * sh); i++;
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeBoundingSphere();
    return g;
  }
  mesh(mat = MAT) { const m = new THREE.Mesh(this.geo(), mat); m.castShadow = true; m.receiveShadow = true; return m; }
}
const shade = (hex, d) => { const c = new THREE.Color(hex); const h = {}; c.getHSL(h); return '#' + c.setHSL(h.h, h.s, Math.max(0, Math.min(1, h.l + d))).getHexString(); };
export { shade };

// ---------------------------------------------------------------- 우주인
export function astronaut(col = '#ffffff', accent = '#3ac8ff') {
  const g = new THREE.Group();
  const body = new VK().u(0, 0.55, 0, 0.62, 0.62, 0.46, col).u(0, 0.62, -0.32, 0.46, 0.5, 0.2, '#c8d0dc').u(0, 0.75, 0.24, 0.3, 0.16, 0.04, accent).u(0, 0.55, 0, 0.66, 0.08, 0.5, '#8a96a8').mesh(); g.add(body);
  const head = new THREE.Group(); head.position.y = 1.18; g.add(head);
  head.add(new VK().b(0, 0.27, 0, 0.62, 0.56, 0.58, col).b(0, 0.27, 0.27, 0.48, 0.32, 0.06, '#1a2a44').b(-0.12, 0.33, 0.305, 0.12, 0.06, 0.02, '#7af0ff').b(0.18, 0.62, 0, 0.05, 0.22, 0.05, '#c8d0dc').b(0.18, 0.75, 0, 0.1, 0.1, 0.1, accent).mesh());
  const limb = (w, h, c) => { const k = new VK().b(0, -h / 2, 0, w, h, w, c).mesh(); const gg = new THREE.Group(); gg.add(k); return gg; };
  const arms = [-1, 1].map((s) => { const a = limb(0.2, 0.48, col); a.position.set(s * 0.42, 1.08, 0); g.add(a); return a; });
  const legs = [-1, 1].map((s) => { const l = limb(0.24, 0.5, '#c8d0dc'); l.position.set(s * 0.16, 0.55, 0); g.add(l); return l; });
  const tool = new THREE.Group(); tool.position.set(0, -0.46, 0.1); arms[1].add(tool);
  g.userData = { body, head, arms, legs, tool };
  return g;
}
// 도구 모델 (손에 듦, +z 앞)
export function toolModel(id) {
  const k = new VK();
  const handle = (len = 0.6, c = '#6a4a3a') => k.b(0, 0, len / 2 - 0.1, 0.07, 0.07, len, c);
  switch (id) {
    case 'pick': handle(); k.b(0, 0, 0.5, 0.5, 0.08, 0.1, '#9aa4b0').b(0.26, -0.05, 0.5, 0.12, 0.12, 0.1, '#9aa4b0').b(-0.26, -0.05, 0.5, 0.12, 0.12, 0.1, '#9aa4b0'); break;
    case 'hammer': handle(0.7); k.b(0, 0, 0.62, 0.42, 0.28, 0.28, '#6a7480').b(0, 0, 0.62, 0.46, 0.08, 0.3, '#ffb84a'); break;
    case 'laser': k.b(0, 0, 0.2, 0.18, 0.18, 0.5, '#e8eef8').b(0, 0, 0.5, 0.08, 0.08, 0.2, '#ff4a6a').b(0, -0.12, 0.08, 0.1, 0.2, 0.1, '#3a4a5a'); break;
    case 'vacuum': k.b(0, 0, 0.25, 0.22, 0.22, 0.45, '#5ac8a8').b(0, 0, 0.55, 0.34, 0.34, 0.12, '#3a8a7a').b(0, 0.18, 0.1, 0.14, 0.1, 0.3, '#e8eef8'); break;
    case 'net': k.b(0, 0, 0.25, 0.16, 0.16, 0.5, '#ffb84a').b(0, 0, 0.55, 0.32, 0.32, 0.06, '#ffffff').b(0, -0.12, 0.1, 0.1, 0.2, 0.1, '#5a4a3a'); break;
    case 'boomer': k.b(0.12, 0, 0.18, 0.4, 0.05, 0.12, '#ff7a4a', [0, 0.7, 0]).b(-0.1, 0, 0.3, 0.4, 0.05, 0.12, '#ff7a4a', [0, -0.7, 0]); break;
    case 'whip': handle(0.25, '#4a3a5a'); for (let i = 0; i < 5; i++) k.b(0, -i * 0.03, 0.25 + i * 0.12, 0.05, 0.05, 0.12, i % 2 ? '#7af0ff' : '#c8a8ff'); break;
    case 'scythe': handle(1.0); k.b(0.25, 0, 0.92, 0.5, 0.06, 0.12, '#d8e0e8').b(0.5, 0, 0.84, 0.12, 0.06, 0.2, '#d8e0e8'); break;
    case 'drone': k.b(0, 0, 0.1, 0.16, 0.16, 0.3, '#3a4a5a').b(0, 0.12, 0.1, 0.1, 0.1, 0.1, '#7af0ff'); break;
    case 'sonic': k.b(0, 0, 0.2, 0.2, 0.2, 0.4, '#a87aff').b(0, 0, 0.45, 0.36, 0.36, 0.08, '#d8c8ff').b(0, 0, 0.52, 0.2, 0.2, 0.06, '#ffffff'); break;
    case 'magnet': k.b(-0.12, 0, 0.35, 0.1, 0.1, 0.4, '#ff4a5a').b(0.12, 0, 0.35, 0.1, 0.1, 0.4, '#4a7aff').b(0, 0, 0.12, 0.34, 0.1, 0.1, '#9aa4b0'); break;
    case 'plasma': k.b(0, 0, 0.3, 0.16, 0.18, 0.6, '#4a5a7a').b(0, 0.02, 0.62, 0.1, 0.1, 0.1, '#7affc8').b(0, -0.14, 0.12, 0.1, 0.22, 0.12, '#2a3448'); break;
    case 'icicle': handle(0.3, '#5a8aa8'); k.b(0, 0, 0.45, 0.12, 0.12, 0.4, '#bfefff').b(0, 0, 0.7, 0.06, 0.06, 0.16, '#ffffff'); break;
    case 'saw': handle(0.35, '#3a3a4a'); k.b(0, 0, 0.45, 0.42, 0.04, 0.42, '#d8e0e8').b(0, 0, 0.45, 0.14, 0.06, 0.14, '#ff8a3a'); break;
    case 'hook': handle(0.4, '#5a4a3a'); k.b(0, 0, 0.45, 0.06, 0.06, 0.24, '#9aa4b0').b(0, 0.1, 0.56, 0.06, 0.2, 0.06, '#9aa4b0'); break;
    case 'bomb': k.b(0, 0, 0.18, 0.28, 0.28, 0.28, '#3a3a4a').b(0, 0.18, 0.18, 0.06, 0.12, 0.06, '#ffb84a'); break;
    case 'twister': k.b(0, 0, 0.2, 0.24, 0.24, 0.3, '#7ad8e8').b(0, 0, 0.4, 0.3, 0.06, 0.3, '#e8f8ff'); break;
    case 'saber': k.b(0, 0, 0.0, 0.08, 0.08, 0.24, '#3a3a4a').b(0, 0, 0.5, 0.08, 0.08, 0.8, '#5affb8'); break;
    case 'chain': k.b(0, 0, 0.2, 0.16, 0.16, 0.4, '#ffd84a').b(0, 0, 0.45, 0.22, 0.22, 0.1, '#ffffff'); break;
    case 'gravorb': k.b(0, 0, 0.2, 0.3, 0.3, 0.3, '#5a3aa8').b(0, 0, 0.2, 0.36, 0.08, 0.36, '#c8a8ff'); break;
  }
  return k.mesh(id === 'saber' || id === 'laser' ? MAT_GLOW : MAT);
}

// ---------------------------------------------------------------- 펫
export function petModel(pet) {
  const L = pet.look, s = L.s || 1, g = new THREE.Group(), k = new VK();
  if (pet.fam === 'dog' || pet.fam === 'cat') {
    const cat = pet.fam === 'cat', len = L.long ? 0.9 : 0.62, ht = L.short ? 0.22 : 0.3;
    k.u(0, ht, 0, 0.36, 0.3, len, L.a).u(0, ht - 0.02, 0.05, 0.3, 0.06, len * 0.7, L.b);
    for (const [x, z] of [[-0.12, len / 2 - 0.08], [0.12, len / 2 - 0.08], [-0.12, -len / 2 + 0.08], [0.12, -len / 2 + 0.08]]) k.u(x, 0, z, 0.1, ht, 0.1, L.a);
    const hy = ht + 0.32, hz = len / 2 + 0.06;
    k.b(0, hy, hz, cat ? 0.36 : 0.34, 0.3, 0.32, L.a).b(0, hy - 0.06, hz + 0.18, cat ? 0.14 : 0.18, 0.12, 0.12, L.b).b(0, hy - 0.02, hz + 0.25, 0.06, 0.05, 0.03, '#2a1a1a');
    for (const sx of [-1, 1]) {
      k.b(sx * 0.08, hy + 0.04, hz + 0.165, 0.06, 0.06, 0.02, L.eye || '#1a1a1a');
      if (cat) { if (L.earfold) k.b(sx * 0.11, hy + 0.15, hz - 0.02, 0.1, 0.05, 0.1, L.a); else k.b(sx * 0.11, hy + 0.2, hz - 0.02, L.bigear ? 0.14 : 0.1, L.bigear ? 0.2 : 0.14, 0.06, L.point ? L.b : L.a); if (L.tuft) k.b(sx * 0.11, hy + 0.3, hz - 0.02, 0.03, 0.08, 0.03, L.b); }
      else if (L.ear === 'up') k.b(sx * 0.11, hy + 0.2, hz - 0.04, 0.09, 0.15, 0.06, L.a);
      else if (L.ear === 'big') k.b(sx * 0.13, hy + 0.22, hz - 0.04, 0.13, 0.2, 0.06, L.a);
      else if (L.ear === 'fluff') k.b(sx * 0.19, hy - 0.04, hz - 0.02, 0.1, 0.22, 0.14, L.b);
      else k.b(sx * 0.19, hy - 0.04, hz - 0.02, 0.06, 0.22, 0.12, shade(L.a, -0.12));
    }
    if (L.mask) k.b(0, hy + 0.02, hz + 0.165, 0.2, 0.08, 0.02, L.b);
    if (L.point) { k.b(0, hy - 0.06, hz + 0.18, 0.2, 0.14, 0.13, L.b); }
    if (L.fluff) k.u(0, ht - 0.04, 0, 0.44, 0.38, len + 0.06, L.a);
    if (L.patch) k.b(0.1, ht + 0.2, 0.0, 0.2, 0.12, 0.24, L.patch).b(-0.08, hy + 0.08, hz, 0.16, 0.14, 0.2, L.patch);
    if (L.spots) for (let i = 0; i < 6; i++) k.b(((i * 37) % 7 - 3) * 0.05, ht + 0.31, ((i * 53) % 9 - 4) * len / 10, 0.07, 0.02, 0.07, L.spots);
    if (L.stripe) for (let i = 0; i < 3; i++) k.b(0, ht + 0.31, -len / 3 + i * len / 3, 0.38, 0.02, 0.06, L.stripe);
    const t = L.tail;
    if (t === 'curl') k.b(0, ht + 0.32, -len / 2 - 0.02, 0.12, 0.16, 0.12, L.b);
    else if (t === 'bush') k.b(0, ht + 0.12, -len / 2 - 0.16, 0.14, 0.14, 0.3, L.a, [0.5, 0, 0]);
    else if (t === 'stub') k.b(0, ht + 0.2, -len / 2 - 0.03, 0.08, 0.08, 0.06, L.a);
    else if (t === 'pom') k.b(0, ht + 0.32, -len / 2 - 0.06, 0.14, 0.14, 0.14, L.b);
    else k.b(0, ht + 0.22, -len / 2 - 0.15, 0.06, 0.06, cat ? 0.4 : 0.3, L.a, [cat ? -0.7 : -0.4, 0, 0]);
  } else { // 새
    const fly = !L.walk;
    k.b(0, 0.32, 0, 0.32, 0.3, 0.38, L.a).b(0, 0.27, 0.06, 0.24, 0.18, 0.28, L.b).b(0, 0.55, 0.12, 0.26, 0.24, 0.24, L.a);
    k.b(0, 0.52, 0.29, L.bigbeak ? 0.12 : 0.08, L.bigbeak ? 0.12 : 0.06, L.bigbeak ? 0.24 : 0.12, L.c);
    for (const sx of [-1, 1]) { k.b(sx * 0.08, 0.6, 0.245, 0.05, 0.05, 0.02, '#1a1a1a'); k.b(sx * 0.19, 0.34, -0.02, 0.06, 0.2, 0.3, shade(L.a, -0.08)); if (L.horns) k.b(sx * 0.09, 0.72, 0.1, 0.05, 0.1, 0.05, L.a); }
    k.b(0, 0.3, -0.26, 0.2, 0.06, 0.18, shade(L.a, -0.1));
    if (L.legs) { k.u(-0.06, -0.4, 0, 0.04, 0.55, 0.04, L.c).u(0.06, -0.4, 0, 0.04, 0.55, 0.04, L.c); }
    if (L.fan) for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.32; k.b(Math.sin(a) * 0.32, 0.6 + Math.cos(a) * 0.3, -0.24, 0.12, 0.44, 0.03, i % 2 ? L.b : L.a, [0, 0, -a]); k.b(Math.sin(a) * 0.5, 0.6 + Math.cos(a) * 0.47, -0.25, 0.07, 0.07, 0.03, L.c); }
    if (L.walk) k.u(-0.08, 0, 0.04, 0.1, 0.17, 0.12, L.c).u(0.08, 0, 0.04, 0.1, 0.17, 0.12, L.c);
    g.userData.fly = fly;
  }
  const m = k.mesh(); g.add(m); g.scale.setScalar(s); g.userData.body = m;
  return g;
}

// ---------------------------------------------------------------- 상상 생물
const eyes = (k, y, z, gap = 0.1, s = 0.07, c = '#1a1a1a') => { for (const sx of [-1, 1]) { k.b(sx * gap, y, z, s, s, 0.03, '#ffffff'); k.b(sx * gap, y, z + 0.02, s * 0.55, s * 0.55, 0.02, c); } };
export function creatureModel(sp, col) {
  const k = new VK(), c2 = shade(col, -0.15), c3 = shade(col, 0.15);
  switch (sp) {
    case 'jellybird': k.b(0, 0.6, 0, 0.5, 0.36, 0.5, col).b(0, 0.78, 0, 0.38, 0.12, 0.38, c3); for (let i = 0; i < 6; i++) k.b(Math.cos(i) * 0.16, 0.25, Math.sin(i) * 0.16, 0.05, 0.4, 0.05, c2); for (const sx of [-1, 1]) k.b(sx * 0.36, 0.62, 0, 0.3, 0.04, 0.18, c3, [0, 0, sx * 0.3]); eyes(k, 0.62, 0.26); k.b(0, 0.55, 0.3, 0.08, 0.05, 0.1, '#ffb84a'); break;
    case 'shellturtle': k.u(0, 0.12, 0, 0.6, 0.18, 0.7, c2); for (let i = 0; i < 4; i++) k.b(((i % 2) - 0.5) * 0.24, 0.42, ((i >> 1) - 0.5) * 0.28, 0.2, 0.24 + (i % 3) * 0.06, 0.2, col, [0.2, i, 0.2]); k.b(0, 0.22, 0.44, 0.22, 0.18, 0.22, '#9ad08a'); for (const [x, z] of [[-0.25, 0.25], [0.25, 0.25], [-0.25, -0.25], [0.25, -0.25]]) k.u(x, 0, z, 0.12, 0.14, 0.12, '#9ad08a'); eyes(k, 0.26, 0.555, 0.06, 0.05); break;
    case 'boltfox': k.u(0, 0.25, 0, 0.3, 0.26, 0.6, col).b(0, 0.55, 0.32, 0.3, 0.26, 0.28, col).b(0, 0.49, 0.5, 0.12, 0.1, 0.14, '#ffffff'); for (const sx of [-1, 1]) k.b(sx * 0.1, 0.76, 0.28, 0.08, 0.2, 0.05, col); for (let i = 0; i < 3; i++) k.b(0, 0.45 + i * 0.12, -0.38 - i * 0.08, 0.14, 0.12, 0.14, i % 2 ? '#ffffff' : col, [0, 0, i * 0.5]); for (const [x, z] of [[-0.1, 0.22], [0.1, 0.22], [-0.1, -0.22], [0.1, -0.22]]) k.u(x, 0, z, 0.08, 0.25, 0.08, c2); eyes(k, 0.58, 0.465, 0.08, 0.06, '#3a2aff'); break;
    case 'lavasnail': k.u(0, 0, 0.05, 0.3, 0.16, 0.7, '#5a3a3a').b(0, 0.42, -0.1, 0.44, 0.44, 0.38, col).b(0, 0.42, -0.1, 0.26, 0.26, 0.4, c3).b(0, 0.26, 0.38, 0.22, 0.24, 0.16, '#5a3a3a'); for (const sx of [-1, 1]) k.b(sx * 0.07, 0.45, 0.42, 0.04, 0.2, 0.04, '#5a3a3a').b(sx * 0.07, 0.56, 0.42, 0.08, 0.08, 0.08, '#ffe85a'); break;
    case 'cloudsheep': for (let i = 0; i < 7; i++) k.b(Math.cos(i * 0.9) * 0.2, 0.55 + Math.sin(i * 2) * 0.08, Math.sin(i * 0.9) * 0.2, 0.32, 0.28, 0.32, i % 2 ? col : '#ffffff'); k.b(0, 0.55, 0.34, 0.2, 0.22, 0.16, '#5a5a6a'); eyes(k, 0.6, 0.425, 0.06, 0.05); for (const [x, z] of [[-0.12, 0.12], [0.12, 0.12], [-0.12, -0.12], [0.12, -0.12]]) k.u(x, 0, z, 0.07, 0.36, 0.07, '#5a5a6a'); break;
    case 'windray': k.b(0, 0.7, 0, 0.9, 0.08, 0.5, col).b(0, 0.74, 0.05, 0.4, 0.1, 0.4, c3).b(0, 0.7, -0.5, 0.05, 0.04, 0.6, c2); for (const sx of [-1, 1]) k.b(sx * 0.55, 0.68, -0.02, 0.3, 0.05, 0.3, c2, [0, 0, sx * 0.3]); eyes(k, 0.78, 0.26, 0.12, 0.06); break;
    case 'bubblewhale': k.b(0, 0.7, 0, 0.6, 0.5, 0.8, col).b(0, 0.55, 0.05, 0.5, 0.2, 0.7, '#e8f8ff').b(0, 0.8, -0.55, 0.5, 0.12, 0.2, c2); for (let i = 0; i < 4; i++) k.b((i - 1.5) * 0.08, 1.05 + i * 0.1, 0.2, 0.08, 0.08, 0.08, '#e8f8ff'); eyes(k, 0.78, 0.405, 0.18, 0.07); break;
    case 'gearbeetle': k.u(0, 0.1, 0, 0.5, 0.26, 0.6, col).b(0, 0.4, 0, 0.44, 0.08, 0.54, c3); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; k.b(Math.cos(a) * 0.22, 0.48, Math.sin(a) * 0.22, 0.08, 0.06, 0.08, '#c8d0d8'); } for (const sx of [-1, 1]) for (let j = 0; j < 3; j++) k.u(sx * 0.3, 0, (j - 1) * 0.2, 0.12, 0.08, 0.05, '#3a3a4a'); k.b(0, 0.24, 0.36, 0.26, 0.18, 0.14, c2); eyes(k, 0.27, 0.44, 0.07, 0.05, '#ff3a3a'); break;
    case 'candyslime': k.u(0, 0, 0, 0.6, 0.42, 0.6, col).u(0, 0.42, 0, 0.42, 0.12, 0.42, c3).b(0, 0.6, 0, 0.12, 0.12, 0.12, '#ffffff'); eyes(k, 0.3, 0.31, 0.12, 0.08); k.b(0, 0.18, 0.31, 0.16, 0.05, 0.02, '#ff3a6a'); break;
    case 'shadowmoth': k.b(0, 0.7, 0, 0.18, 0.18, 0.4, col); for (const sx of [-1, 1]) { k.b(sx * 0.3, 0.75, 0.05, 0.42, 0.04, 0.32, c2, [0, 0, sx * 0.2]); k.b(sx * 0.32, 0.77, 0.06, 0.12, 0.05, 0.12, '#c8a8ff'); k.b(sx * 0.06, 0.88, 0.2, 0.03, 0.16, 0.03, c3); } eyes(k, 0.74, 0.205, 0.05, 0.05, '#ff3a3a'); break;
    case 'aurodeer': k.u(0, 0.45, 0, 0.32, 0.3, 0.7, col).b(0, 0.92, 0.38, 0.26, 0.26, 0.3, col).b(0, 0.85, 0.56, 0.12, 0.1, 0.1, c2); for (const [x, z] of [[-0.1, 0.25], [0.1, 0.25], [-0.1, -0.25], [0.1, -0.25]]) k.u(x, 0, z, 0.08, 0.45, 0.08, c2); for (const sx of [-1, 1]) { k.b(sx * 0.1, 1.2, 0.34, 0.05, 0.3, 0.05, '#7affd8'); k.b(sx * 0.18, 1.3, 0.34, 0.16, 0.05, 0.05, '#7affd8'); } eyes(k, 0.96, 0.535, 0.08, 0.05); break;
    case 'sporemole': k.u(0, 0, 0, 0.44, 0.34, 0.56, col).b(0, 0.18, 0.34, 0.16, 0.12, 0.14, '#ff9ab8'); for (let i = 0; i < 4; i++) k.b((i - 1.5) * 0.1, 0.42, -0.05 + (i % 2) * 0.1, 0.1, 0.12, 0.1, '#c8ff9a'); for (const sx of [-1, 1]) k.u(sx * 0.24, 0, 0.2, 0.14, 0.06, 0.14, '#ffe0e8'); eyes(k, 0.26, 0.285, 0.1, 0.04); break;
    case 'frostbat': k.b(0, 0.6, 0, 0.32, 0.4, 0.3, '#2a3a4a').b(0, 0.55, 0.1, 0.24, 0.3, 0.14, col); for (const sx of [-1, 1]) k.b(sx * 0.36, 0.66, 0, 0.42, 0.04, 0.24, '#5a7a9a', [0, 0, sx * 0.4]); k.b(0, 0.66, 0.18, 0.06, 0.05, 0.1, '#ffb84a'); eyes(k, 0.72, 0.155, 0.07, 0.05); break;
    case 'sandcrab': k.u(0, 0.1, 0, 0.5, 0.2, 0.4, col); for (const sx of [-1, 1]) { k.b(sx * 0.36, 0.3, 0.24, 0.16, 0.14, 0.18, c2); for (let j = 0; j < 3; j++) k.u(sx * 0.3, 0, (j - 1) * 0.12, 0.14, 0.06, 0.04, c2); k.b(sx * 0.08, 0.38, 0.16, 0.04, 0.16, 0.04, c2).b(sx * 0.08, 0.48, 0.16, 0.07, 0.07, 0.07, '#1a1a1a'); } break;
    case 'emberpup': k.u(0, 0.18, 0, 0.36, 0.3, 0.5, col); for (let i = 0; i < 6; i++) k.b((i % 3 - 1) * 0.1, 0.5 + Math.floor(i / 3) * 0.1, (Math.floor(i / 3) - 0.5) * 0.14, 0.08, 0.18, 0.08, i % 2 ? '#ff5a2a' : '#ffd84a'); for (const [x, z] of [[-0.12, 0.17], [0.12, 0.17], [-0.12, -0.17], [0.12, -0.17]]) k.u(x, 0, z, 0.08, 0.18, 0.08, c2); eyes(k, 0.38, 0.265, 0.08, 0.06); break;
    case 'glowfrog': k.u(0, 0, 0, 0.5, 0.28, 0.46, col).u(0, 0, 0.06, 0.4, 0.2, 0.4, '#e8ffd8'); for (const sx of [-1, 1]) { k.b(sx * 0.14, 0.34, 0.12, 0.14, 0.14, 0.14, col); k.b(sx * 0.14, 0.36, 0.195, 0.08, 0.08, 0.02, '#1a1a1a'); k.u(sx * 0.3, 0, 0.0, 0.18, 0.08, 0.3, c2); } k.b(0, 0.22, 0.235, 0.24, 0.03, 0.02, '#2a4a1a'); break;
    case 'pearlfish': k.b(0, 0.6, 0, 0.26, 0.3, 0.56, col).b(0, 0.6, -0.36, 0.06, 0.3, 0.2, c2); for (const sx of [-1, 1]) k.b(sx * 0.24, 0.66, 0.02, 0.3, 0.04, 0.2, c3, [0, 0, sx * 0.3]); k.b(0, 0.6, 0.06, 0.18, 0.18, 0.18, '#ffffff'); eyes(k, 0.66, 0.285, 0.08, 0.05); break;
    case 'mossyak': k.u(0, 0.3, 0, 0.56, 0.5, 0.8, col).u(0, 0.2, 0, 0.62, 0.3, 0.82, '#5a8a3a').b(0, 0.66, 0.48, 0.3, 0.3, 0.26, c2); for (const sx of [-1, 1]) k.b(sx * 0.2, 0.84, 0.48, 0.2, 0.06, 0.06, '#e8e0c8'); for (const [x, z] of [[-0.18, 0.28], [0.18, 0.28], [-0.18, -0.28], [0.18, -0.28]]) k.u(x, 0, z, 0.12, 0.3, 0.12, c2); eyes(k, 0.7, 0.615, 0.08, 0.05); break;
    default: k.u(0, 0, 0, 0.5, 0.5, 0.5, col); eyes(k, 0.3, 0.26);
  }
  return k.mesh();
}

// ---------------------------------------------------------------- 자원 (채집 방식별 모양)
export function resourceModel(kind, col, r, extra) {
  const k = new VK(), c2 = shade(col, -0.18), c3 = shade(col, 0.18);
  switch (kind) {
    case 'mine': { const n = 3 + Math.floor(r() * 3); for (let i = 0; i < n; i++) { const s = 0.5 + r() * 0.5; k.u((r() - 0.5) * 0.8, 0, (r() - 0.5) * 0.8, s, s * (0.7 + r() * 0.5), s, i % 2 ? '#8a8a96' : '#a0a0ac', [0, r() * 2, 0]); } for (let i = 0; i < 6; i++) k.b((r() - 0.5) * 0.9, 0.2 + r() * 0.6, (r() - 0.5) * 0.9, 0.16, 0.16, 0.16, col); break; }
    case 'crystal': { const n = 4 + Math.floor(r() * 3); for (let i = 0; i < n; i++) { const h = 0.6 + r() * 1.1, a = r() * 6.28, d = i ? 0.3 : 0; k.u(Math.cos(a) * d, 0, Math.sin(a) * d, 0.24, h, 0.24, i % 2 ? col : c3, [Math.cos(a) * 0.35 * (i ? 1 : 0), a, Math.sin(a) * 0.35 * (i ? 1 : 0)]); } k.u(0, 0, 0, 0.7, 0.14, 0.7, '#6a6a7a'); break; }
    case 'chop': { const h = 1.4 + r() * 1.2, style = extra || 'round'; k.u(0, 0, 0, 0.3, h, 0.3, style === 'cactus' ? col : '#7a5a3a');
      if (style === 'pine') for (let i = 0; i < 3; i++) k.u(0, h * 0.5 + i * 0.5, 0, 1.2 - i * 0.32, 0.5, 1.2 - i * 0.32, i % 2 ? col : c2);
      else if (style === 'cactus') { k.u(0.28, h * 0.4, 0, 0.32, 0.2, 0.2, col).u(0.38, h * 0.4, 0, 0.2, 0.55, 0.2, col).u(-0.3, h * 0.55, 0, 0.32, 0.2, 0.2, col).u(-0.4, h * 0.55, 0, 0.2, 0.42, 0.2, col); }
      else if (style === 'shroom') { k.u(0, h, 0, 1.3, 0.4, 1.3, col).u(0, h + 0.4, 0, 0.9, 0.2, 0.9, c3); for (let i = 0; i < 4; i++) k.b((r() - 0.5) * 0.9, h + 0.42, (r() - 0.5) * 0.9, 0.16, 0.06, 0.16, '#ffffff'); }
      else if (style === 'vine') { for (let i = 0; i < 5; i++) k.b(Math.sin(i) * 0.2, 0.3 + i * h / 5, Math.cos(i) * 0.2, 0.22, 0.22, 0.22, i % 2 ? col : c3); }
      else { k.u(0, h - 0.2, 0, 1.1, 0.8, 1.1, col).u(0, h + 0.5, 0, 0.7, 0.4, 0.7, c3).u(0.3, h - 0.1, 0.3, 0.5, 0.5, 0.5, c2); }
      break; }
    case 'pick': { k.u(0, 0, 0, 0.9, 0.6, 0.9, extra || '#4a8a3a').u(0, 0.5, 0, 0.6, 0.3, 0.6, shade(extra || '#4a8a3a', 0.1)); for (let i = 0; i < 6; i++) k.b(Math.cos(i * 1.05) * 0.42, 0.35 + (i % 2) * 0.3, Math.sin(i * 1.05) * 0.42, 0.2, 0.2, 0.2, col); break; }
    case 'pluck': { k.u(0, 0, 0, 0.06, 0.6, 0.06, '#4a8a3a'); for (let i = 0; i < 4; i++) { const a = i * 1.57; k.b(Math.cos(a) * 0.16, 0.66, Math.sin(a) * 0.16, 0.2, 0.08, 0.2, col); } k.b(0, 0.68, 0, 0.14, 0.14, 0.14, c3); k.u(0.12, 0, 0.05, 0.16, 0.06, 0.24, '#5aa84a'); k.u(-0.12, 0, -0.05, 0.16, 0.06, 0.24, '#5aa84a'); break; }
    case 'scoop': { k.u(0, 0, 0, 1.6, 0.08, 1.6, '#6a6a6a').u(0, 0, 0, 1.4, 0.12, 1.4, col).u(0.4, 0, 0.2, 0.3, 0.16, 0.3, c3); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; k.u(Math.cos(a) * 0.82, 0, Math.sin(a) * 0.82, 0.26, 0.2, 0.26, '#7a7a80'); } break; }
    case 'suck': { k.u(0, 0, 0, 0.9, 0.3, 0.9, '#5a5a5a').u(0, 0.3, 0, 0.6, 0.3, 0.6, '#6a6a6a').u(0, 0.6, 0, 0.36, 0.06, 0.36, col); for (let i = 0; i < 3; i++) k.b((r() - 0.5) * 0.2, 0.9 + i * 0.35, (r() - 0.5) * 0.2, 0.3 - i * 0.05, 0.3 - i * 0.05, 0.3 - i * 0.05, i % 2 ? col : c3); break; }
    case 'melt': { k.u(0, 0, 0, 1.0, 0.9, 1.0, col).u(0.2, 0.9, -0.1, 0.5, 0.4, 0.5, c3).b(-0.3, 0.5, 0.51, 0.2, 0.3, 0.02, '#ffffff'); break; }
    case 'orb': { k.b(0, 1.1, 0, 0.42, 0.42, 0.42, col).b(0, 1.1, 0, 0.56, 0.12, 0.12, c3).b(0, 1.1, 0, 0.12, 0.56, 0.12, c3).b(0, 1.1, 0, 0.12, 0.12, 0.56, c3); break; }
    case 'dig': { k.u(0, 0, 0, 1.2, 0.3, 1.0, '#8a6a4a').u(0.1, 0.3, 0, 0.8, 0.18, 0.6, '#9a7a5a'); k.b(0.1, 0.55, 0, 0.12, 0.5, 0.12, col, [0, 0, 0.4]).b(0.25, 0.75, 0, 0.22, 0.14, 0.14, col).b(-0.2, 0.42, 0.15, 0.36, 0.1, 0.1, col, [0, 0.5, 0]); break; }
    case 'charge': { k.u(0, 0, 0, 0.7, 0.2, 0.7, '#4a4a5a').u(0, 0.2, 0, 0.36, 1.2, 0.36, col).u(0, 1.4, 0, 0.5, 0.2, 0.5, c3); for (let i = 0; i < 3; i++) k.b(0, 0.5 + i * 0.35, 0, 0.44, 0.06, 0.44, '#ffffff'); break; }
  }
  return k.mesh(kind === 'orb' || kind === 'charge' || kind === 'crystal' ? MAT_GLOW : MAT);
}

// ---------------------------------------------------------------- 장식 (환경마다)
export function decoModel(name, B, r) {
  const k = new VK(), g0 = B.g[0], g1 = B.g[1], rk = B.r; let solid = 0.5;
  const tree = (trunk, leaf, h, style) => { k.u(0, 0, 0, 0.32, h, 0.32, trunk); if (style === 'pine') for (let i = 0; i < 3; i++) k.u(0, h * 0.45 + i * 0.55, 0, 1.3 - i * 0.35, 0.55, 1.3 - i * 0.35, i % 2 ? leaf : shade(leaf, -0.08)); else if (style === 'palm') { for (let i = 0; i < 5; i++) { const a = i * 1.26; k.b(Math.cos(a) * 0.5, h + 0.05, Math.sin(a) * 0.5, 0.9, 0.08, 0.3, leaf, [0, -a, -0.35]); } k.b(0.1, h - 0.1, 0.1, 0.18, 0.18, 0.18, '#7a5a3a'); } else { k.u(0, h - 0.3, 0, 1.2, 1.0, 1.2, leaf).u(0, h + 0.7, 0, 0.8, 0.4, 0.8, shade(leaf, 0.08)); } };
  switch (name) {
    case 'icepillar': case 'seracs': case 'aurorapillar': { const h = 1.5 + r() * 2.5; k.u(0, 0, 0, 0.7, h, 0.7, name === 'aurorapillar' ? '#3a5a8a' : '#d8f4ff').u(0, h, 0, 0.5, 0.4, 0.5, name === 'aurorapillar' ? '#7affd8' : '#ffffff'); break; }
    case 'iceshard': case 'crystalspike': case 'prism': for (let i = 0; i < 3; i++) k.u((r() - 0.5) * 0.6, 0, (r() - 0.5) * 0.6, 0.25, 0.6 + r(), 0.25, name === 'iceshard' ? '#bfefff' : shade(rk, 0.2), [r() * 0.5, r() * 3, r() * 0.5]); solid = 0.3; break;
    case 'snowrock': case 'sandrock': case 'tundrarock': case 'mossrock': case 'blackrock': case 'stone': case 'metalrock': case 'glowrock': case 'waverock': { const s = 0.8 + r() * 0.9; k.u(0, 0, 0, s, s * 0.7, s * 0.9, rk, [0, r() * 3, 0]).u(0.1, s * 0.7, 0, s * 0.6, 0.12, s * 0.5, name === 'mossrock' ? '#5a9a4a' : name === 'snowrock' ? '#ffffff' : name === 'glowrock' ? '#7affd8' : shade(rk, 0.1)); solid = s * 0.55; break; }
    case 'jungletree': tree('#6a4a2a', '#2a8a3a', 2.4 + r() * 1.5); solid = 0.4; break;
    case 'roundtree': tree('#7a5a3a', ['#5ab84a', '#e8a03a', '#d84a3a'][Math.floor(r() * 3)], 1.6 + r()); solid = 0.4; break;
    case 'pine': case 'pinesmall': tree('#6a4a2a', '#2a6a3a', name === 'pinesmall' ? 0.6 : 1.4 + r(), 'pine'); solid = 0.4; break;
    case 'palm': tree('#a8804a', '#3ab84a', 2 + r(), 'palm'); solid = 0.3; break;
    case 'flametree': tree('#3a1a1a', '#ff7a2a', 1.6 + r()); solid = 0.4; break;
    case 'bendtree': for (let i = 0; i < 5; i++) k.b(i * 0.18, 0.3 + i * 0.4, 0, 0.3, 0.42, 0.3, '#8a7a5a'); k.u(1, 2, 0, 1, 0.5, 0.8, '#7ac8a8'); solid = 0.3; break;
    case 'deadtree': k.u(0, 0, 0, 0.3, 2.2, 0.3, '#4a3a2a').b(0.35, 1.5, 0, 0.6, 0.12, 0.12, '#4a3a2a', [0, 0, 0.5]).b(-0.3, 1.1, 0, 0.5, 0.12, 0.12, '#4a3a2a', [0, 0, -0.5]); solid = 0.3; break;
    case 'lollitree': k.u(0, 0, 0, 0.12, 1.6, 0.12, '#ffffff').b(0, 1.9, 0, 0.9, 0.9, 0.2, ['#ff5a8a', '#5ac8ff', '#ffd84a'][Math.floor(r() * 3)]).b(0, 1.9, 0, 0.5, 0.5, 0.22, '#ffffff'); solid = 0.25; break;
    case 'candycane': for (let i = 0; i < 6; i++) k.u(0, i * 0.3, 0, 0.18, 0.3, 0.18, i % 2 ? '#ff3a5a' : '#ffffff'); k.b(0.18, 1.85, 0, 0.36, 0.18, 0.18, '#ff3a5a'); solid = 0.2; break;
    case 'gumdrop': k.u(0, 0, 0, 0.6, 0.4, 0.6, ['#7aff9a', '#ff9a5a', '#c87aff'][Math.floor(r() * 3)]).u(0, 0.4, 0, 0.36, 0.2, 0.36, '#ffffff'); solid = 0.35; break;
    case 'fern': case 'shrub': case 'burnbush': case 'reeds': case 'kelp': case 'zapvine': case 'flowerbed': case 'vine': { const c = { fern: '#3aa84a', shrub: '#7a8a5a', burnbush: '#ff8a3a', reeds: '#8aa84a', kelp: '#3a8a6a', zapvine: '#9a7aff', flowerbed: '#5aa84a', vine: '#3a8a3a' }[name]; for (let i = 0; i < 5; i++) k.u((r() - 0.5) * 0.6, 0, (r() - 0.5) * 0.6, 0.12, 0.4 + r() * 0.6, 0.12, c, [r() * 0.4, 0, r() * 0.4]); if (name === 'flowerbed') for (let i = 0; i < 5; i++) k.b((r() - 0.5) * 0.7, 0.5, (r() - 0.5) * 0.7, 0.15, 0.15, 0.15, ['#ff5a8a', '#ffd84a', '#ffffff', '#c87aff'][i % 4]); solid = 0; break; }
    case 'basalt': for (let i = 0; i < 4; i++) k.u((i % 2 - 0.5) * 0.5, 0, ((i >> 1) - 0.5) * 0.5, 0.45, 0.8 + r() * 1.4, 0.45, i % 2 ? '#2a2224' : '#3a3034'); solid = 0.6; break;
    case 'lavacrack': k.u(0, 0, 0, 1.6, 0.04, 0.2, '#ff5a1a', [0, r() * 3, 0]).u(0, 0, 0, 0.2, 0.04, 1.2, '#ffb02a', [0, r() * 3, 0]); solid = 0; break;
    case 'smokestack': case 'pipe': { const h = 1.2 + r() * 1.5; k.u(0, 0, 0, 0.5, h, 0.5, name === 'pipe' ? '#7a8494' : '#2a2224').u(0, h, 0, 0.62, 0.15, 0.62, name === 'pipe' ? '#9aa4b0' : '#ff5a1a'); solid = 0.35; break; }
    case 'dune': k.u(0, 0, 0, 2.2, 0.4, 1.2, g1, [0, r() * 3, 0]).u(0, 0.4, 0, 1.4, 0.25, 0.8, g0, [0, r() * 3, 0]); solid = 0; break;
    case 'cactus': k.u(0, 0, 0, 0.3, 1.2, 0.3, '#5aa84a').u(0.22, 0.5, 0, 0.2, 0.15, 0.15, '#5aa84a').u(0.3, 0.5, 0, 0.15, 0.4, 0.15, '#5aa84a'); solid = 0.25; break;
    case 'crevasse': k.u(0, 0, 0, 2, 0.04, 0.3, '#5a9ad8', [0, r() * 3, 0]); solid = 0; break;
    case 'coral': for (let i = 0; i < 4; i++) k.u((r() - 0.5) * 0.5, 0, (r() - 0.5) * 0.5, 0.14, 0.4 + r() * 0.8, 0.14, ['#ff7a9a', '#ffb84a', '#c87aff'][i % 3], [r() * 0.4, 0, r() * 0.4]); solid = 0.2; break;
    case 'shell': k.u(0, 0, 0, 0.5, 0.15, 0.4, '#ffe8f0').u(0, 0.15, 0, 0.3, 0.1, 0.25, '#ffd0e0'); solid = 0; break;
    case 'flamerock': k.u(0, 0, 0, 0.9, 0.6, 0.8, '#5a2a1a'); for (let i = 0; i < 3; i++) k.u((i - 1) * 0.25, 0.6, 0, 0.18, 0.3 + r() * 0.4, 0.18, i % 2 ? '#ff7a2a' : '#ffd84a'); solid = 0.45; break;
    case 'floatrock': { const y = 1.4 + r() * 1.5; k.b(0, y, 0, 1, 0.5, 0.9, rk).b(0, y + 0.3, 0, 0.8, 0.12, 0.7, '#7ac8a8').b(0, y - 0.4, 0, 0.5, 0.3, 0.4, shade(rk, -0.1)); solid = 0; break; }
    case 'windmill': k.u(0, 0, 0, 0.3, 2, 0.3, '#e8e8f0').b(0, 2, 0.2, 1.6, 0.14, 0.04, '#ffffff', [0, 0, r() * 3]).b(0, 2, 0.2, 0.14, 1.6, 0.04, '#ffffff', [0, 0, r() * 3]); solid = 0.25; break;
    case 'rodpillar': k.u(0, 0, 0, 0.5, 0.3, 0.5, '#3a3a5a').u(0, 0.3, 0, 0.14, 2.6, 0.14, '#c8c8e8').u(0, 2.9, 0, 0.26, 0.26, 0.26, '#ffe85a'); solid = 0.3; break;
    case 'stump': k.u(0, 0, 0, 0.6, 0.4, 0.6, '#7a5a3a').u(0, 0.4, 0, 0.5, 0.04, 0.5, '#c8a070'); solid = 0.35; break;
    case 'spiralcrystal': for (let i = 0; i < 8; i++) k.b(Math.cos(i * 0.8) * 0.25, 0.25 + i * 0.3, Math.sin(i * 0.8) * 0.25, 0.26, 0.3, 0.26, i % 2 ? '#ff9aff' : '#9ae8ff', [0, i * 0.8, 0]); solid = 0.35; break;
    case 'giantshroom': { const h = 1.8 + r() * 1.6; k.u(0, 0, 0, 0.4, h, 0.4, '#f0e8d8').u(0, h, 0, 1.8, 0.45, 1.8, ['#e85a5a', '#c87aff', '#ffb84a'][Math.floor(r() * 3)]).u(0, h + 0.45, 0, 1.2, 0.25, 1.2, '#ffffff'); solid = 0.35; break; }
    case 'tinyshroom': for (let i = 0; i < 3; i++) { const x = (r() - 0.5) * 0.6, z = (r() - 0.5) * 0.6; k.u(x, 0, z, 0.08, 0.3, 0.08, '#f0e8d8').u(x, 0.3, z, 0.26, 0.12, 0.26, '#e85a8a'); } solid = 0; break;
    case 'puffball': k.u(0, 0, 0, 0.6, 0.5, 0.6, '#f6efe0').u(0, 0.5, 0, 0.36, 0.14, 0.36, '#ffffff'); solid = 0.3; break;
    case 'bubblepool': k.u(0, 0, 0, 1.2, 0.05, 1.2, '#7aa83a'); for (let i = 0; i < 3; i++) k.b((r() - 0.5) * 0.8, 0.12, (r() - 0.5) * 0.8, 0.16, 0.16, 0.16, '#c8ff7a'); solid = 0; break;
    case 'icebell': k.u(0, 0, 0, 0.1, 1.6, 0.1, '#a8c8e8').b(0, 1.4, 0, 0.36, 0.3, 0.36, '#bfefff').b(0, 1.24, 0, 0.1, 0.1, 0.1, '#ffffff'); solid = 0.15; break;
    case 'gearrock': k.u(0, 0, 0, 0.9, 0.6, 0.9, '#7a8494'); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; k.b(Math.cos(a) * 0.55, 0.3, Math.sin(a) * 0.55, 0.2, 0.3, 0.2, '#9aa4b0', [0, -a, 0]); } solid = 0.55; break;
    case 'boltpile': for (let i = 0; i < 4; i++) k.u((r() - 0.5) * 0.6, 0, (r() - 0.5) * 0.6, 0.2, 0.2 + r() * 0.3, 0.2, '#c8d0d8'); solid = 0; break;
    case 'glowplant': case 'glowtube': { const c = name === 'glowtube' ? '#5a3aff' : '#7af0ff'; for (let i = 0; i < 3; i++) { const h = 0.6 + r() * 1.2, x = (r() - 0.5) * 0.6, z = (r() - 0.5) * 0.6; k.u(x, 0, z, 0.12, h, 0.12, '#2a2a4a').b(x, h + 0.1, z, 0.24, 0.24, 0.24, c); } solid = 0; break; }
    case 'smallrock': default: k.u(0, 0, 0, 0.5, 0.35, 0.5, rk); solid = 0.25;
  }
  const glow = ['glowplant', 'glowtube', 'aurorapillar', 'lavacrack', 'flamerock', 'glowrock'].includes(name);
  return { k, solid, glow };
}

// ---------------------------------------------------------------- 우주선 · 타워 · 깃발
export function shipModel(col = '#ffffff', accent = '#ff5a6a') {
  const k = new VK();
  k.u(0, 0.6, 0, 1.4, 2.2, 1.4, col).u(0, 2.8, 0, 1.0, 0.6, 1.0, col).u(0, 3.4, 0, 0.5, 0.5, 0.5, accent).b(0, 2.0, 0.71, 0.6, 0.6, 0.05, '#3a8aff').b(0, 2.0, 0.74, 0.4, 0.4, 0.03, '#9ad8ff');
  for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { k.u(x * 0.9, 0, z * 0.9, x ? 0.5 : 0.18, 1.4, z ? 0.5 : 0.18, accent).u(x * 1.1, 0, z * 1.1, 0.25, 0.3, 0.25, '#6a7480'); }
  k.u(0, 0.3, 0, 0.9, 0.3, 0.9, '#6a7480').u(0, 1.2, 0, 1.46, 0.2, 1.46, accent);
  const g = new THREE.Group(); g.add(k.mesh());
  const flame = new VK().b(0, -0.3, 0, 0.6, 0.6, 0.6, '#ffb84a').b(0, -0.7, 0, 0.36, 0.4, 0.36, '#ff5a2a').mesh(MAT_GLOW); flame.position.y = 0.3; g.add(flame); g.userData.flame = flame;
  return g;
}
export function towerModel(cols) {
  const g = new THREE.Group(), layers = [];
  const n = 9;
  for (let i = 0; i < n; i++) { const w = 2.2 - i * 0.14, col = cols[i % cols.length]; const m = new VK().u(0, 0, 0, w, 0.5, w, col).u(0, 0.5, 0, w * 0.8, 0.06, w * 0.8, shade(col, 0.15)).mesh(); m.position.y = i * 0.56; m.visible = false; g.add(m); layers.push(m); }
  const top = new VK().u(0, 0, 0, 0.1, 1.6, 0.1, '#ffffff').b(0.35, 1.35, 0, 0.6, 0.38, 0.04, '#3ac8ff').b(0, 0, 0, 0.6, 0.12, 0.6, '#ffd84a').mesh(MAT_GLOW); top.position.y = n * 0.56; top.visible = false; g.add(top); layers.push(top);
  g.userData.layers = layers; return g;
}
