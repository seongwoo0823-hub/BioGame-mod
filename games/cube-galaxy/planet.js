// 큐브 갤럭시: 행성 하나를 시드로 지음 — 높낮이 지형(작은 기둥 블록) · 물 · 화산·모래언덕 같은 지형 특징 · 무리 지은 장식 · 자원 · 구름 · 대기
import * as THREE from 'three';
import { VK, voxMat, shade, resourceModel, creatureModel, decoTemplate, fillEll } from './voxel.js';
import { KINDS, CREATURES, RARITY, rng } from './data.js';

const UP = new THREE.Vector3(0, 1, 0);
export function frame(u, rad, yaw = 0, out = new THREE.Matrix4(), sc = 1) {
  const q = new THREE.Quaternion().setFromUnitVectors(UP, u).multiply(new THREE.Quaternion().setFromAxisAngle(UP, yaw));
  return out.compose(u.clone().multiplyScalar(rad), q, new THREE.Vector3(sc, sc, sc));
}
export function placeObj(o, u, rad, yaw = 0) { o.quaternion.setFromUnitVectors(UP, u).multiply(new THREE.Quaternion().setFromAxisAngle(UP, yaw)); o.position.copy(u).multiplyScalar(rad); }
export const surfDist = (a, b, R) => Math.acos(Math.max(-1, Math.min(1, a.dot(b)))) * R;
export function randUnit(r) { const z = r() * 2 - 1, a = r() * Math.PI * 2, s = Math.sqrt(1 - z * z); return new THREE.Vector3(Math.cos(a) * s, z, Math.sin(a) * s); }
// 부드러운 3D 잡음 (값 잡음 + 여러 겹)
function hash3(x, y, z, s) { const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + s * 19.3) * 43758.5453; return h - Math.floor(h); }
function vnoise(x, y, z, s) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const L = (a, b, t) => a + (b - a) * t, H = (i, j, k) => hash3(xi + i, yi + j, zi + k, s);
  return L(L(L(H(0, 0, 0), H(1, 0, 0), u), L(H(0, 1, 0), H(1, 1, 0), u), v), L(L(H(0, 0, 1), H(1, 0, 1), u), L(H(0, 1, 1), H(1, 1, 1), u), v), w) * 2 - 1;
}
const fbm = (p, f, s, oct = 4) => { let a = 0, amp = 1, n = 0; for (let i = 0; i < oct; i++) { a += vnoise(p.x * f, p.y * f, p.z * f, s + i * 7) * amp; n += amp; amp *= 0.5; f *= 2.03; } return a / n; };

const FACES = [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 1, 0], [0, 0, -1]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [0, 0, -1], [1, 0, 0]], [[0, 0, 1], [0, 1, 0], [-1, 0, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]]].map((f) => f.map((a) => new THREE.Vector3(...a)));
function terrainMat() {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = 'attribute vec3 iSoil; varying vec3 vSoil; varying vec3 vTopC; varying float vSide; varying float vY; varying vec3 vL; varying vec3 vSd; varying vec3 vNn;\n' + sh.vertexShader.replace('#include <color_vertex>', `#include <color_vertex>
      vSoil = iSoil; vTopC = vec3(1.0);
      #ifdef USE_INSTANCING_COLOR
        vTopC = instanceColor;
      #endif
      vSide = abs(normal.y) < 0.5 ? 1.0 : 0.0; vNn = normal;
      vec3 isc = vec3(1.0); vSd = vec3(0.0);
      #ifdef USE_INSTANCING
        isc = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vSd = instanceMatrix[3].xyz;
      #endif
      vY = (position.y - 0.5) * isc.y; vL = position * isc;`);
    sh.fragmentShader = 'varying vec3 vSoil; varying vec3 vTopC; varying float vSide; varying float vY; varying vec3 vL; varying vec3 vSd; varying vec3 vNn;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec3 gp = vL * 6.0; vec3 cell = floor(gp + 0.0001);
      float hh = fract(sin(dot(cell + floor(vSd * 7.0), vec3(12.9898, 78.233, 37.719))) * 43758.5453);
      vec3 ff = fract(gp); vec3 ee = min(ff, 1.0 - ff); vec3 an = abs(vNn);
      float ex = an.x > 0.6 ? 1.0 : ee.x; float ey = an.y > 0.6 ? 1.0 : ee.y; float ez = an.z > 0.6 ? 1.0 : ee.z;
      float line = 1.0 - smoothstep(0.03, 0.08, min(ex, min(ey, ez)));
      float lip = 0.13 + hh * 0.06;
      vec3 base = vSide > 0.5 ? (vY > -lip ? vTopC * 0.86 : vSoil * (0.8 + 0.1 * step(0.5, fract(vY * 1.5)))) : vTopC;
      if (vSide < 0.5 && vNn.y < 0.0) base = vSoil * 0.5;
      diffuseColor.rgb = base * (0.9 + hh * 0.16) * (1.0 - line * 0.14);`);
  };
  return m;
}
let DOT = null;
function dotTex() { if (DOT) return DOT; const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); DOT = new THREE.CanvasTexture(c); return DOT; }
const COLD = new Set(['ice', 'glacier', 'tundra', 'evergreen', 'aurora']);
const GREEN = new Set(['jungle', 'temperate', 'evergreen', 'tundra', 'swamp', 'wind', 'mushroom']);

export function buildPlanet(info, state = {}) {
  const r = rng(info.seed * 31 + info.n * 977), B = info.biome, R = info.R, G = new THREE.Group();
  const solids = [], nodes = [], landing = new THREE.Vector3(0, 1, 0), sd = r() * 100;
  const water = !!B.water, sea = water ? 0 : -99;
  const nT = Math.round(R * 2.2), TS = 2 / nT;
  // ---------------------------------------------------------------- 지형 특징
  const feats = [];
  const fu = () => { let u; do u = randUnit(r); while (u.dot(landing) > 0.7); return u; };
  if (B.id === 'volcano' || B.id === 'fire') for (let i = 0; i < (B.id === 'volcano' ? 2 : 1); i++) feats.push({ t: 'cone', u: fu(), rad: 5 + r() * 2, h: 3.2 + r() * 1.2, crater: 1.3 });
  if (['ice', 'glacier', 'tundra', 'crystal', 'evergreen', 'metal'].includes(B.id)) for (let i = 0; i < 2; i++) feats.push({ t: 'cone', u: fu(), rad: 4 + r() * 3, h: 2.2 + r() * 1.6, crater: 0 });
  if (B.id === 'wind' || B.id === 'storm' || B.id === 'aurora') for (let i = 0; i < 3; i++) feats.push({ t: 'mesa', u: fu(), rad: 2.5 + r() * 1.5, h: 1.5 + r() });
  if (B.id === 'swamp' || B.id === 'mushroom' || B.id === 'candy') for (let i = 0; i < 4; i++) feats.push({ t: 'pond', u: fu(), rad: 2 + r() * 1.5 });
  // 높이 (칸 하나마다)
  const amp = { ocean: 1.9, wave: 1.8, volcano: 1.2, desert: 0.9, glacier: 1.4, ice: 1.2, crystal: 1.3, wind: 1.0, storm: 1.1, metal: 0.8 }[B.id] || 1.0;
  function rawH(u) {
    let h = fbm(u, 1.5, sd) * amp * 1.7 + fbm(u, 4, sd + 3, 2) * 0.16;
    if (water) h = h * 1.25 + 0.15;
    if (B.id === 'desert') h = Math.abs(Math.sin(u.x * 9 + u.z * 5 + fbm(u, 2, sd) * 3)) * 0.7 + h * 0.4;
    for (const f of feats) {
      const d = Math.acos(Math.max(-1, Math.min(1, u.dot(f.u)))) * R;
      if (f.t === 'cone' && d < f.rad) { const k = 1 - d / f.rad; h += f.h * k * k * (3 - 2 * k) - (f.crater && d < f.crater ? (f.crater - d) * 1.2 : 0); }
      if (f.t === 'mesa' && d < f.rad) h = Math.max(h, f.h - Math.max(0, d - f.rad + 0.8));
      if (f.t === 'pond' && d < f.rad) h = Math.min(h, -0.6);
    }
    const ld = Math.acos(Math.max(-1, Math.min(1, u.dot(landing)))) * R;
    if (ld < 4.5) { const k = Math.max(0, (ld - 2.6) / 1.9); h = 0.25 + (h - 0.25) * k; }
    return Math.max(-1.25, Math.min(4.5, h));
  }
  const H = new Float32Array(6 * nT * nT), U = [];
  for (let f = 0; f < 6; f++) { const [N0, A1, A2] = FACES[f]; for (let i = 0; i < nT; i++) for (let j = 0; j < nT; j++) { const c = N0.clone().addScaledVector(A1, (i + 0.5) * TS - 1).addScaledVector(A2, (j + 0.5) * TS - 1).normalize(); U.push(c); H[(f * nT + i) * nT + j] = Math.round(rawH(c) * 4) / 4; } }
  function tileIdx(u) {
    const ax = Math.abs(u.x), ay = Math.abs(u.y), az = Math.abs(u.z); let f;
    if (ax >= ay && ax >= az) f = u.x > 0 ? 0 : 1; else if (ay >= az) f = u.y > 0 ? 2 : 3; else f = u.z > 0 ? 4 : 5;
    const [N0, A1, A2] = FACES[f], dd = u.dot(N0), i = Math.min(nT - 1, Math.max(0, Math.floor(((u.dot(A1) / dd) + 1) / TS))), j = Math.min(nT - 1, Math.max(0, Math.floor(((u.dot(A2) / dd) + 1) / TS)));
    return (f * nT + i) * nT + j;
  }
  const hAt = (u) => H[tileIdx(u)];
  const gAt = (u) => Math.max(hAt(u), water ? sea - 0.35 : -9); // 물 속은 얕게 걸음
  const wet = (u) => water && hAt(u) < sea - 0.1;
  // ---------------------------------------------------------------- 블록 기둥 (인스턴스)
  const boxG = new THREE.BoxGeometry(1, 1, 1); { const p = boxG.attributes.position, n = boxG.attributes.normal, col = new Float32Array(p.count * 3); for (let k = 0; k < p.count; k++) { const top = n.getY(k) > 0.5, bot = n.getY(k) < -0.5, c = top ? 1 : bot ? 0.5 : 0.74 + (p.getY(k) > 0 ? 0.08 : 0); col.set([c, c, c], k * 3); } boxG.setAttribute('color', new THREE.BufferAttribute(col, 3)); }
  const tiles = new THREE.InstancedMesh(boxG, terrainMat(), H.length); tiles.receiveShadow = true; tiles.castShadow = true;
  const soilA = new Float32Array(H.length * 3), soil0 = new THREE.Color({ jungle: '#6a4a2a', temperate: '#8a6a4a', evergreen: '#5a4a3a', tundra: '#6a5a4a', swamp: '#4a3a2a', wind: '#9a8a7a', mushroom: '#5a3a4a', candy: '#7a4a3a', ocean: '#c8b080', wave: '#b8a070', desert: '#c8a060', ice: '#8ab8d8', glacier: '#9ac8e8', aurora: '#3a5a8a', abyss: '#3a2a5a', volcano: '#3a2a2a' }[B.id] || shade(B.r, -0.02)), soilC = new THREE.Color();
  const M = new THREE.Matrix4(), cc = new THREE.Color(), BASE = 1.6, lowC = B.g[0], hiC = B.g[1], sandC = water ? '#e8d8a0' : shade(B.g[0], 0.1), rockC = shade(B.r, 0.05);
  for (let f = 0; f < 6; f++) { const [, A1, A2] = FACES[f]; for (let i = 0; i < nT; i++) for (let j = 0; j < nT; j++) {
    const k = (f * nT + i) * nT + j, u = U[k], h = H[k];
    const fwd = A2.clone().addScaledVector(u, -A2.dot(u)).normalize(), x = new THREE.Vector3().crossVectors(u, fwd);
    const sz = TS * R * 1.06 / Math.pow(Math.max(Math.abs(u.x), Math.abs(u.y), Math.abs(u.z)), 1) * 0.95;
    M.makeBasis(x.multiplyScalar(sz * 1.04), u.clone().multiplyScalar(h + BASE), fwd.multiplyScalar(sz * 1.04)); M.setPosition(u.clone().multiplyScalar(R + (h - BASE) / 2));
    tiles.setMatrixAt(k, M);
    // 색: 높이 · 경사 · 물가 · 눈
    const nz = vnoise(u.x * 9, u.y * 9, u.z * 9, sd + 11), pz = vnoise(u.x * 4, u.y * 4, u.z * 4, sd + 23); let col = h > 0.9 + nz * 0.3 ? hiC : lowC; if (pz > 0.35) col = shade(col, 0.06); else if (pz < -0.4) col = shade(col, -0.07);
    if (water && h < sea + 0.3) col = h < sea - 0.1 ? shade(sandC, -0.12 + h * 0.08) : sandC;
    if (h > 2.4 && !['desert', 'fire', 'volcano', 'candy', 'abyss', 'metal'].includes(B.id)) col = COLD.has(B.id) || h > 3.2 ? '#f6faff' : rockC;
    else if (h > 1.7 && (B.id === 'volcano' || B.id === 'fire')) col = '#2a1a1a';
    if (feats.some((ft) => ft.t === 'cone' && ft.crater && surfDist(u, ft.u, R) < ft.crater + 0.3)) col = '#ff6a1a';
    if (feats.some((ft) => ft.t === 'pond' && surfDist(u, ft.u, R) < ft.rad)) col = B.id === 'candy' ? '#ff6aa8' : B.id === 'mushroom' ? '#5a3a7a' : '#4a6a2a';
    if (u.dot(landing) > 0.985) col = shade(hiC, 0.04);
    cc.set(col).offsetHSL(0, 0, (hash3(f, i, j, sd) - 0.5) * 0.06 + ((i + j) % 2 ? 0.012 : -0.012)); tiles.setColorAt(k, cc);
    soilC.copy(h > 2.4 || col === '#2a1a1a' ? new THREE.Color(rockC) : water && h < sea + 0.3 ? new THREE.Color(sandC).multiplyScalar(0.85) : soil0).offsetHSL(0, 0, (hash3(i, f, j, sd) - 0.5) * 0.05); soilA.set([soilC.r, soilC.g, soilC.b], k * 3);
  } }
  boxG.setAttribute('iSoil', new THREE.InstancedBufferAttribute(soilA, 3)); G.add(tiles);
  // 용암 웅덩이 · 연못 빛
  for (const ft of feats) if (ft.t === 'cone' && ft.crater) { const m = new THREE.Mesh(new THREE.CircleGeometry(ft.crater + 0.2, 20), new THREE.MeshBasicMaterial({ color: '#ff7a2a' })); placeObj(m, ft.u, R + hAt(ft.u) + 0.15); m.rotateX(-Math.PI / 2); G.add(m); const L = new THREE.PointLight('#ff6a2a', 8, 9, 1.5); L.position.copy(ft.u).multiplyScalar(R + ft.h); G.add(L); }
  // 물
  if (water || feats.some((f) => f.t === 'pond')) {
    const lvl = water ? sea : -0.35, wc = B.id === 'wave' ? '#2ab8d8' : B.id === 'candy' ? '#ff7ab8' : B.id === 'swamp' ? '#5a8a3a' : B.id === 'mushroom' ? '#7a5aa8' : '#2a7ae8';
    const w = new THREE.Mesh(new THREE.IcosahedronGeometry(R + lvl, 5), new THREE.MeshPhongMaterial({ color: wc, transparent: true, opacity: 0.62, shininess: 90, specular: '#ffffff', flatShading: true, depthWrite: false })); G.add(w); G.userData.water = w;
  }
  // ---------------------------------------------------------------- 장식: 무리 지어 (인스턴스)
  const groups = new Map(), addInst = (name, vari, m) => { const key = name + ':' + vari; if (!groups.has(key)) groups.set(key, { name, vari, ms: [] }); groups.get(key).ms.push(m.clone()); };
  const underOK = new Set(['coral', 'kelp', 'shell', 'waverock']);
  const nClu = Math.floor(R * R * 0.21);
  for (let c = 0; c < nClu; c++) {
    const cu = randUnit(r); if (cu.dot(landing) > 0.9) continue;
    const name = B.deco[Math.floor(r() * B.deco.length)], n = 2 + Math.floor(r() * 5), spread = 1.2 + r() * 2;
    for (let i = 0; i < n; i++) {
      const t1 = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).cross(cu).normalize(), u = cu.clone().addScaledVector(t1, (r() * spread) / R).normalize();
      if (u.dot(landing) > 0.95) continue; if (wet(u) && !underOK.has(name)) continue;
      const tpl = decoTemplate(name, B, Math.floor(r() * 3)), sc = 0.75 + r() * 0.5;
      if (tpl.solid > 0 && solids.some((s) => surfDist(s.u, u, R) < s.r + tpl.solid * sc)) continue;
      frame(u, R + hAt(u), r() * 6.28, M, sc); addInst(name, Math.floor(r() * 3) % 3, M);
      if (tpl.solid > 0) solids.push({ u, r: tpl.solid * sc + 0.05, tall: tpl.solid > 0.3 });
    }
  }
  // 풀·작은 돌 (흩뿌림)
  const small = GREEN.has(B.id) ? 'grass' : B.id === 'mushroom' ? 'tinyshroom' : null, nSmall = small ? Math.floor(R * R * 0.9) : 0;
  for (let i = 0; i < nSmall; i++) { const u = randUnit(r); if (u.dot(landing) > 0.985 || wet(u)) continue; frame(u, R + hAt(u), r() * 6.28, M, 0.7 + r() * 0.6); addInst(small, i % 3, M); }
  // 작은 돌·조각 (모든 환경)
  const peb = { desert: 'sandrock', ice: 'snowrock', glacier: 'iceshard', volcano: 'basalt', fire: 'flamerock', crystal: 'crystalspike', metal: 'boltpile', storm: 'metalrock', aurora: 'glowrock', abyss: 'glowplant', candy: 'gumdrop', ocean: 'shell', wave: 'shell', wind: 'stone', tundra: 'tundrarock', swamp: 'reeds', jungle: 'fern', temperate: 'flowerbed', evergreen: 'mossrock', mushroom: 'puffball' }[B.id] || 'stone';
  const nPeb = Math.floor(R * R * 0.32);
  for (let i = 0; i < nPeb; i++) { const u = randUnit(r); if (u.dot(landing) > 0.96 || (wet(u) && !underOK.has(peb))) continue; const sc = ['shell', 'gumdrop', 'boltpile', 'flowerbed', 'fern', 'reeds', 'glowplant', 'puffball'].includes(peb) ? 0.6 + r() * 0.5 : 0.25 + r() * 0.2; frame(u, R + hAt(u), r() * 6.28, M, sc); addInst(peb, 10 + (i % 2), M); }
  // 착륙장
  frame(landing, R + hAt(landing), 0, M); addInst('landpad', 0, M);
  for (const gp of groups.values()) {
    const tpl = decoTemplate(gp.name, B, gp.vari % 10); const im = new THREE.InstancedMesh(tpl.geo, tpl.glow ? voxMat(10, tpl.glow * 0.5) : voxMat(10), gp.ms.length);
    gp.ms.forEach((m, i) => im.setMatrixAt(i, m)); im.castShadow = tpl.solid > 0; im.receiveShadow = true; im.computeBoundingSphere(); G.add(im);
  }
  // ---------------------------------------------------------------- 자원
  const nh = info.hz.length, nNodes = Math.min(46, 12 + nh * 5 + Math.floor(Math.min(12, info.n * 0.5)));
  const placed = [];
  for (let i = 0; i < nNodes; i++) {
    const ri = i % info.res.length, [name, kind, col, base0, sp] = info.res[ri];
    let u, tries = 0; do { u = randUnit(r); tries++; } while (tries < 60 && (u.dot(landing) > 0.95 || wet(u) && kind !== 'scoop' || placed.some((p) => p.dot(u) > Math.cos(2.4 / R)) || solids.some((s) => surfDist(s.u, u, R) < s.r + 0.9)));
    placed.push(u);
    const roll = r() < 0.12 * (1 + nh * 0.5) ? 1 : 0, roll2 = r() < 0.04 * nh ? 1 : 0;
    const rar = Math.min(4, base0 + roll + roll2 + (info.rare > 2 && r() < 0.3 ? 1 : 0));
    const id = i, dead = state.taken && state.taken.includes(id);
    const hp = Math.round(28 * KINDS[kind].hp * (1 + rar * 0.6) * (1 + info.n * 0.05));
    const units = 2 + rar + Math.floor(r() * 3) + Math.floor(nh / 2);
    const style = kind === 'chop' ? (B.id === 'evergreen' ? 'pine' : B.id === 'desert' ? 'cactus' : B.id === 'mushroom' ? 'shroom' : B.id === 'jungle' || B.id === 'storm' ? 'vine' : 'round') : kind === 'pick' ? shade(B.g[0], -0.25) : null;
    const g = new THREE.Group(), model = kind === 'catch' ? creatureModel(sp, col) : resourceModel(kind, col, i % 4, style);
    g.add(model);
    if (rar >= 2) { const ring = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.0, 32), new THREE.MeshBasicMaterial({ color: RARITY[rar].col, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; g.add(ring); g.userData.ring = ring; }
    const yaw = r() * 6.28; placeObj(g, u, R + hAt(u), yaw); G.add(g); g.visible = !dead;
    const C = sp ? CREATURES[sp] : null;
    nodes.push({ id, ri, name, kind, col, rar, hp, max: hp, units, u: u.clone(), yaw, g, model, alive: !dead, sp, fly: C?.fly || 0, spd: C?.spd || 0, wander: r() * 6.28, rad: kind === 'chop' ? 0.7 : kind === 'scoop' ? 0.9 : 0.6, shake: 0, t: r() * 10 });
  }
  // ---------------------------------------------------------------- 구름 (행성을 천천히 돎)
  const clouds = new THREE.Group();
  if (!['abyss', 'metal'].includes(B.id)) {
    const cc0 = { volcano: '#5a4a4a', fire: '#8a5a4a', storm: '#5a5a7a', swamp: '#8a9a7a', candy: '#ffe8f4', desert: '#f6e8c8' }[B.id] || '#ffffff', k = new VK();
    for (let i = 0; i < 9; i++) { const u = randUnit(r), M2 = frame(u, R + 13 + r() * 4, r() * 6.28, new THREE.Matrix4()), ck = new VK(); for (let j = 0; j < 4; j++) fillEll(ck, (j - 1.5) * 0.9 + r() * 0.4, r() * 0.3, (r() - 0.5) * 0.8, 0.9 + r() * 0.5, 0.45 + r() * 0.2, 0.7 + r() * 0.3, 0.3, (a, b) => (b < 0 ? shade(cc0, -0.08) : cc0)); k.merge(ck, M2); }
    const cm = k.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: B.id === 'storm' ? 0.9 : 0.78 })); cm.castShadow = false; clouds.add(cm);
  }
  G.add(clouds); G.userData.clouds = clouds;
  // ---------------------------------------------------------------- 대기 입자
  const AT = { snow: ['#ffffff', 0.12, -1], ash: ['#5a4a4a', 0.12, -0.6], sand: ['#e8c87a', 0.08, 0.2], wind: ['#e8f0f0', 0.06, 0], mist: ['#c8ffd8', 0.1, 0.2], drops: ['#9ad8ff', 0.08, -1.2], ember: ['#ffb04a', 0.08, 0.8], streak: ['#ffffff', 0.08, 0], spark: ['#ffe85a', 0.07, 0.3], pollen: ['#fff0a0', 0.07, 0.2], needle: ['#5a8a5a', 0.07, -0.5], glitter: ['#ffffff', 0.07, 0.3], spore: ['#c8ff9a', 0.08, 0.4], bubble: ['#c8ff7a', 0.1, 0.6], aurora: ['#7affd8', 0.1, 0.3], dust: ['#c8d0d8', 0.06, 0], sugar: ['#ffffff', 0.07, -0.4], glow: ['#7af0ff', 0.09, 0.3] }[B.atmo] || ['#ffffff', 0.08, 0];
  const NP = 700, pp = new Float32Array(NP * 3);
  for (let i = 0; i < NP; i++) { const u = randUnit(r), h = R + 0.5 + r() * 9; pp.set([u.x * h, u.y * h, u.z * h], i * 3); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  const atmo = new THREE.Points(pg, new THREE.PointsMaterial({ map: dotTex(), alphaTest: 0.05, color: AT[0], size: AT[1] * 1.1, transparent: true, opacity: 0.85, depthWrite: false, blending: ['ember', 'spark', 'glow', 'aurora', 'glitter'].includes(B.atmo) ? THREE.AdditiveBlending : THREE.NormalBlending })); G.add(atmo);
  G.userData.atmo = { pts: atmo, kind: B.atmo };
  if (B.atmo === 'aurora') for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.TorusGeometry(R + 6 + i * 1.5, 0.6, 6, 64), new THREE.MeshBasicMaterial({ color: i % 2 ? '#7affd8' : '#a87aff', transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending })); m.rotation.x = 0.4 + i * 0.3; m.rotation.y = i; G.add(m); }
  return { G, solids, nodes, landing, R, info, hAt, gAt, wet, sea, feats };
}

/** 우주 배경: 그라데이션 하늘 + 별 + 성운 + 먼 행성 */
export function buildSpace(scene, sky) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, sky[0]); gr.addColorStop(1, sky[1]); g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, depthWrite: false, fog: false }));
  const N = 2200, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), cc = new THREE.Color();
  for (let i = 0; i < N; i++) { const z = Math.random() * 2 - 1, a = Math.random() * 6.28, s = Math.sqrt(1 - z * z), rr = 300 + Math.random() * 80; pos.set([Math.cos(a) * s * rr, z * rr, Math.sin(a) * s * rr], i * 3); cc.set(['#ffffff', '#cfe8ff', '#ffe8c8', '#e8d0ff'][i % 4]).multiplyScalar(0.5 + Math.random() * 0.5); col.set([cc.r, cc.g, cc.b], i * 3); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); sg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ size: 1.4, vertexColors: true, sizeAttenuation: false, fog: false }));
  const grp = new THREE.Group(); grp.add(sphere, stars);
  // 성운 (부드러운 빛 덩어리)
  const nc = document.createElement('canvas'); nc.width = nc.height = 64; const ng = nc.getContext('2d'), rg = ng.createRadialGradient(32, 32, 0, 32, 32, 32); rg.addColorStop(0, 'rgba(255,255,255,0.9)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); ng.fillStyle = rg; ng.fillRect(0, 0, 64, 64);
  const ntex = new THREE.CanvasTexture(nc);
  for (let i = 0; i < 7; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: ntex, color: ['#5a3aff', '#ff3a8a', '#3ac8ff', '#7affb8'][i % 4], transparent: true, opacity: 0.12, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); const a = Math.random() * 6.28, b = (Math.random() - 0.5) * 1.6; sp.position.set(Math.cos(a) * 320, Math.sin(b) * 200, Math.sin(a) * 320); sp.scale.setScalar(140 + Math.random() * 120); grp.add(sp); }
  for (let i = 0; i < 4; i++) { const p = new THREE.Mesh(new THREE.IcosahedronGeometry(6 + Math.random() * 10, 2), new THREE.MeshLambertMaterial({ color: ['#ff9a6a', '#7ab8ff', '#c87aff', '#7affb8'][i], flatShading: true })); const a = Math.random() * 6.28, b = (Math.random() - 0.3) * 1.2; p.position.set(Math.cos(a) * 200, Math.sin(b) * 120, Math.sin(a) * 200); grp.add(p); }
  scene.add(grp); return grp;
}
