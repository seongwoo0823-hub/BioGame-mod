// 큐브 갤럭시: 행성 하나를 시드로 지음 (블록 땅 · 장식 · 자원 · 대기 · 우주 배경)
import * as THREE from 'three';
import { VK, MAT, MAT_GLOW, shade, resourceModel, creatureModel, decoModel } from './voxel.js';
import { KINDS, RARITY, CREATURES, rng } from './data.js';

const UP = new THREE.Vector3(0, 1, 0);
/** 표면 위 점 u(단위벡터)에 서고 yaw만큼 돈 변환 */
export function frame(u, rad, yaw = 0, out = new THREE.Matrix4()) {
  const q = new THREE.Quaternion().setFromUnitVectors(UP, u); const qy = new THREE.Quaternion().setFromAxisAngle(UP, yaw); q.multiply(qy);
  return out.compose(u.clone().multiplyScalar(rad), q, new THREE.Vector3(1, 1, 1));
}
export function placeObj(o, u, rad, yaw = 0) { const q = new THREE.Quaternion().setFromUnitVectors(UP, u).multiply(new THREE.Quaternion().setFromAxisAngle(UP, yaw)); o.position.copy(u).multiplyScalar(rad); o.quaternion.copy(q); }
export const surfDist = (a, b, R) => Math.acos(Math.max(-1, Math.min(1, a.dot(b)))) * R;
function noise3(v, s) { return Math.sin(v.x * 3.1 + s) * Math.cos(v.y * 2.7 + s * 1.7) + Math.sin(v.z * 3.7 - s) * 0.6 + Math.sin((v.x + v.z) * 6.3 + s * 3) * 0.3; }
export function randUnit(r) { const z = r() * 2 - 1, a = r() * Math.PI * 2, s = Math.sqrt(1 - z * z); return new THREE.Vector3(Math.cos(a) * s, z, Math.sin(a) * s); }

export function buildPlanet(info, state = {}) {
  const r = rng(info.seed * 31 + info.n * 977), B = info.biome, R = info.R, G = new THREE.Group();
  const solids = [], nodes = [], landing = new THREE.Vector3(0, 1, 0);
  const sd = r() * 100;
  // 바탕 구
  const base = new THREE.Mesh(new THREE.IcosahedronGeometry(R - 0.1, 4), new THREE.MeshLambertMaterial({ color: shade(B.g[0], -0.15), flatShading: true })); base.receiveShadow = true; G.add(base);
  // 블록 땅
  const kg = new VK(), M = new THREE.Matrix4(), water = !!B.water, nT = Math.round(R * 1.15);
  const FACES = [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 1, 0], [0, 0, -1]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [0, 0, -1], [1, 0, 0]], [[0, 0, 1], [0, 1, 0], [-1, 0, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]]];
  let ti = 0;
  for (const [nn, a1, a2] of FACES) {
    const N0 = new THREE.Vector3(...nn), A1 = new THREE.Vector3(...a1), A2 = new THREE.Vector3(...a2);
    for (let i = 0; i < nT; i++) for (let j = 0; j < nT; j++) {
      const s1 = (i + 0.5) / nT * 2 - 1, s2 = (j + 0.5) / nT * 2 - 1, c = N0.clone().addScaledVector(A1, s1).addScaledVector(A2, s2), cl = c.length(), u = c.clone().divideScalar(cl);
      const nz = noise3(u, sd); let h = 0.1 + Math.max(0, nz) * 0.26; ti++;
      let col = nz > 0.35 ? B.g[1] : B.g[0];
      if (water && nz < -0.15) { h = -0.18; col = shade(B.g[0], -0.25); }
      if (u.dot(landing) > 0.985) { h = 0.1; col = shade(B.g[1], 0.04); }
      const cc = (i + j) % 2 ? col : shade(col, -0.035);
      const fwd = A2.clone().addScaledVector(u, -A2.dot(u)).normalize(), x = new THREE.Vector3().crossVectors(u, fwd);
      M.makeBasis(x, u, fwd); M.setPosition(u.clone().multiplyScalar(R + h - 0.4));
      const sz = 2 * R / (nT * cl) * 1.06, sx = sz * Math.sqrt(1 - Math.pow(A1.dot(u), 2)) * 1.02 + 0.02, sz2 = sz * Math.sqrt(1 - Math.pow(A2.dot(u), 2)) * 1.02 + 0.02;
      kg.merge(new VK().u(0, 0, 0, Math.max(sz * 0.7, sx), 0.4, Math.max(sz * 0.7, sz2), cc), M.clone());
    }
  }
  // 장식
  const nDeco = Math.floor(R * R * 0.32);
  const decoGlow = new VK();
  for (let i = 0; i < nDeco; i++) {
    const u = randUnit(r); if (u.dot(landing) > 0.93) continue;
    const name = B.deco[Math.floor(r() * B.deco.length)], { k, solid, glow } = decoModel(name, B, r);
    const yaw = r() * 6.28; frame(u, R + 0.12, yaw, M); (glow ? decoGlow : kg).merge(k, M.clone());
    if (solid > 0) solids.push({ u, r: solid + 0.1 });
  }
  const gm = kg.mesh(); gm.castShadow = true; G.add(gm); if (decoGlow.parts.length) G.add(decoGlow.mesh(MAT_GLOW));
  if (water) { const w = new THREE.Mesh(new THREE.SphereGeometry(R + 0.05, 48, 32), new THREE.MeshLambertMaterial({ color: B.id === 'wave' ? '#3ab8d8' : '#3a8ae8', transparent: true, opacity: 0.55 })); G.add(w); G.userData.water = w; }
  // 자원
  const nh = info.hz.length, nNodes = Math.min(46, 12 + nh * 5 + Math.floor(Math.min(12, info.n * 0.5)));
  const placed = [];
  for (let i = 0; i < nNodes; i++) {
    const ri = i % info.res.length, [name, kind, col, base0, sp] = info.res[ri];
    let u, tries = 0; do { u = randUnit(r); tries++; } while (tries < 40 && (u.dot(landing) > 0.96 || placed.some((p) => p.dot(u) > Math.cos(2.4 / R)) || solids.some((s) => surfDist(s.u, u, R) < s.r + 0.9)));
    placed.push(u);
    const roll = r() < 0.12 * (1 + nh * 0.5) ? 1 : 0, roll2 = r() < 0.04 * nh ? 1 : 0;
    const rar = Math.min(4, base0 + roll + roll2 + (info.rare > 2 && r() < 0.3 ? 1 : 0));
    const id = i;
    const dead = state.taken && state.taken.includes(id);
    const hp = Math.round(28 * KINDS[kind].hp * (1 + rar * 0.6) * (1 + info.n * 0.05));
    const units = 2 + rar + Math.floor(r() * 3) + Math.floor(nh / 2);
    const style = kind === 'chop' ? (B.id === 'evergreen' ? 'pine' : B.id === 'desert' ? 'cactus' : B.id === 'mushroom' ? 'shroom' : B.id === 'jungle' || B.id === 'storm' ? 'vine' : 'round') : kind === 'pick' ? shade(B.g[0], -0.25) : null;
    const g = new THREE.Group();
    const model = kind === 'catch' ? creatureModel(sp, col) : resourceModel(kind, col, r, style);
    g.add(model); g.userData.model = model;
    if (rar >= 2) { const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.05, 4), new THREE.MeshBasicMaterial({ color: RARITY[rar].col, transparent: true, opacity: 0.7, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06; g.add(ring); }
    const yaw = r() * 6.28; placeObj(g, u, R + 0.12, yaw); G.add(g); g.visible = !dead;
    const C = sp ? CREATURES[sp] : null;
    nodes.push({ id, ri, name, kind, col, rar, hp, max: hp, units, u: u.clone(), yaw, g, model, alive: !dead, sp, fly: C?.fly || 0, spd: C?.spd || 0, wander: r() * 6.28, rad: kind === 'chop' ? 0.7 : kind === 'scoop' ? 0.9 : 0.6, shake: 0, t: r() * 10 });
  }
  // 대기 입자
  const AT = { snow: ['#ffffff', 0.12, -1], ash: ['#5a4a4a', 0.12, -0.6], sand: ['#e8c87a', 0.08, 0.2], wind: ['#e8f0f0', 0.06, 0], mist: ['#c8ffd8', 0.1, 0.2], drops: ['#9ad8ff', 0.08, -1.2], ember: ['#ffb04a', 0.08, 0.8], streak: ['#ffffff', 0.08, 0], spark: ['#ffe85a', 0.07, 0.3], pollen: ['#fff0a0', 0.07, 0.2], needle: ['#5a8a5a', 0.07, -0.5], glitter: ['#ffffff', 0.07, 0.3], spore: ['#c8ff9a', 0.08, 0.4], bubble: ['#c8ff7a', 0.1, 0.6], aurora: ['#7affd8', 0.1, 0.3], dust: ['#c8d0d8', 0.06, 0], sugar: ['#ffffff', 0.07, -0.4], glow: ['#7af0ff', 0.09, 0.3] }[B.atmo] || ['#ffffff', 0.08, 0];
  const NP = 500, pp = new Float32Array(NP * 3), pv = [];
  for (let i = 0; i < NP; i++) { const u = randUnit(r), h = R + 0.5 + r() * 9; pp.set([u.x * h, u.y * h, u.z * h], i * 3); pv.push({ u, h, ph: r() * 6 }); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  const atmo = new THREE.Points(pg, new THREE.PointsMaterial({ color: AT[0], size: AT[1] * 2.2, transparent: true, opacity: 0.85, depthWrite: false })); G.add(atmo);
  G.userData.atmo = { pts: atmo, pv, vy: AT[2], kind: B.atmo };
  // 오로라 띠
  if (B.atmo === 'aurora') for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.TorusGeometry(R + 6 + i * 1.5, 0.6, 6, 64), new THREE.MeshBasicMaterial({ color: i % 2 ? '#7affd8' : '#a87aff', transparent: true, opacity: 0.25, depthWrite: false })); m.rotation.x = 0.4 + i * 0.3; m.rotation.y = i; G.add(m); }
  return { G, solids, nodes, landing, R, info };
}

/** 우주 배경: 그라데이션 하늘 + 별 + 성운 */
export function buildSpace(scene, sky) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, sky[0]); gr.addColorStop(1, sky[1]); g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, depthWrite: false, fog: false }));
  const N = 1400, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), cc = new THREE.Color();
  for (let i = 0; i < N; i++) { const z = Math.random() * 2 - 1, a = Math.random() * 6.28, s = Math.sqrt(1 - z * z), rr = 300 + Math.random() * 80; pos.set([Math.cos(a) * s * rr, z * rr, Math.sin(a) * s * rr], i * 3); cc.set(['#ffffff', '#cfe8ff', '#ffe8c8', '#e8d0ff'][i % 4]); col.set([cc.r, cc.g, cc.b], i * 3); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); sg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ size: 1.6, vertexColors: true, sizeAttenuation: false, fog: false }));
  const grp = new THREE.Group(); grp.add(sphere, stars);
  // 먼 행성 몇 개
  for (let i = 0; i < 4; i++) { const p = new THREE.Mesh(new THREE.IcosahedronGeometry(6 + Math.random() * 10, 1), new THREE.MeshLambertMaterial({ color: ['#ff9a6a', '#7ab8ff', '#c87aff', '#7affb8'][i], flatShading: true })); const a = Math.random() * 6.28, b = (Math.random() - 0.3) * 1.2; p.position.set(Math.cos(a) * 200, Math.sin(b) * 120, Math.sin(a) * 200); grp.add(p); }
  scene.add(grp); return grp;
}
