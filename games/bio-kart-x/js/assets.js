// 모델 불러오기 · 복제 · 색 바꾸기 · 합치기(그리기 호출 줄이기)
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

import { bakeGeo, isGlow, toonMat, toonCfg } from './toon.js';

const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);
const cache = new Map();
export const BASE = new URL('../models/', import.meta.url).href;
export let LOW = false;                       // 낮은 품질: 반짝이 재질 → 일반 재질
export function setLow(v) { LOW = toonCfg.low = !!v; }

export function loadGLB(path) {
  if (!cache.has(path)) {
    cache.set(path, new Promise((ok, no) => loader.load(BASE + path + (window.BKX_GLB_EXT || ''), g => { g.scene.traverse(c => { if (c.isMesh) { c.geometry.userData.cached = true; const ms = Array.isArray(c.material) ? c.material : [c.material]; ms.forEach(m => m && (m.userData.cached = true)); } }); ok(g.scene); }, undefined, e => no(e))).catch(e => { console.warn('모델 불러오기 실패', path, e); cache.delete(path); return null; }));
  }
  return cache.get(path);
}

function simpleMat(m) {
  if (!LOW || !m || !m.isMeshPhysicalMaterial) return m;
  if (!m.userData.low) {
    const s = new THREE.MeshStandardMaterial({ color: m.color, roughness: m.roughness, metalness: m.metalness, emissive: m.emissive,
      emissiveIntensity: m.emissiveIntensity, transparent: m.transparent, opacity: m.opacity, side: m.side, name: m.name });
    m.userData.low = s;
  }
  return m.userData.low;
}

// 원본을 그대로 복제 (재질은 공유)
export async function instance(path) {
  const src = await loadGLB(path);
  if (!src) return new THREE.Group();
  const o = src.clone(true);
  o.traverse(c => { if (c.isMesh) { c.material = simpleMat(c.material); c.castShadow = false; c.receiveShadow = false; } });
  return o;
}

// 한 덩어리로 합친 형태 → [{geometry, material}] : 불투명 = 카툰 재질 하나(색은 꼭짓점에 구움) · 빛나는 부분 = 하나
const mergedCache = new Map(), glowMats = {};
export function glowMat(k = 'v') { return glowMats[k] || (glowMats[k] = Object.assign(new THREE.MeshBasicMaterial({ vertexColors: true }), { name: 'propglow', userData: { cached: true } })); }
export async function merged(path) {
  if (mergedCache.has(path)) return mergedCache.get(path);
  const p = (async () => {
    const src = await loadGLB(path);
    if (!src) return [];
    src.updateMatrixWorld(true);
    const solid = [], glow = [];
    src.traverse(c => {
      if (!c.isMesh) return;
      const gl = isGlow(c.material), g = bakeGeo(c, c.matrixWorld);
      if (gl) { const a = g.attributes.color.array; for (let i = 0; i < a.length; i++) a[i] = Math.min(1, a[i] * 1.25 + 0.08); g.deleteAttribute('kind'); glow.push(g); } else solid.push(g);
    });
    const out = [];
    for (const [gs, m] of [[solid, toonMat(THREE.FrontSide, true)], [glow, glowMat()]]) if (gs.length) { const g = gs.length > 1 ? mergeGeometries(gs, false) : gs[0]; g.computeBoundingSphere(); g.userData.cached = true; out.push({ geometry: g, material: m }); }
    return out;
  })();
  mergedCache.set(path, p);
  return p;
}

// 같은 소품 여러 개 → 재질마다 InstancedMesh 하나
export async function instanced(path, matrices, tint) {
  const parts = await merged(path);
  const grp = new THREE.Group();
  if (!matrices.length) return grp;
  for (const { geometry, material } of parts) {
    let mat = material;
    if (tint) { mat = material.clone(); mat.color = mat.color.clone().lerp(new THREE.Color(tint), 0.35); }
    // 무거운 소품은 구역(가로세로 180m)별로 나눠서, 화면 밖 구역은 그리지 않음
    const tri = (geometry.index ? geometry.index.count : geometry.attributes.position.count) / 3, cells = new Map();
    for (const m of matrices) { const e = m.elements, k = tri * matrices.length > 9000 ? Math.floor(e[12] / 180) + ',' + Math.floor(e[14] / 180) : ''; (cells.get(k) || cells.set(k, []).get(k)).push(m); }
    for (const ms of cells.values()) {
      const im = new THREE.InstancedMesh(geometry, mat, ms.length);
      ms.forEach((m, i) => im.setMatrixAt(i, m));
      im.instanceMatrix.needsUpdate = true;
      im.computeBoundingSphere();
      grp.add(im);
    }
  }
  return grp;
}

export function bbox(o) { return new THREE.Box3().setFromObject(o); }
