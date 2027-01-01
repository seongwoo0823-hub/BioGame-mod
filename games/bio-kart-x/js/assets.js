// 모델 불러오기 · 복제 · 색 바꾸기 · 합치기(그리기 호출 줄이기)
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

import { bakeGeo, isGlow, toonMat, toonCfg } from './toon.js';
import { lighter, lodReady } from './lod.js';
import { hasModel, buildKart } from './kartmodels.js';

const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);
const cache = new Map();
export const BASE = new URL('../models/', import.meta.url).href;
export let LOW = false;                       // 낮은 품질: 반짝이 재질 → 일반 재질
export function setLow(v) { LOW = toonCfg.low = !!v; }

// 작은 부품의 삼각형만 눈에 띄지 않게 줄임 (오차 2~3mm). 차체 판과 무늬는 그대로 (낮은 품질은 전부 더 줄임)
function trim(root) {
  if (root.userData.trim) return root; root.userData.trim = 1;
  root.traverse(o => {
    const g = o.geometry; if (!o.isMesh || !g.attributes.kind) return; const A = g.index.array, sp = (LOW ? g.userData.lock : g.userData.split) | 0, t = new THREE.BufferGeometry(); for (const k in g.attributes) t.setAttribute(k, g.attributes[k]); t.setIndex(new THREE.BufferAttribute(A.slice(sp), 1));
    const L = lighter(t, o.parent.name === 'Body' ? (LOW ? 0.0045 : 0.0014) : LOW ? 0.012 : 0.005); if (L === t) return; const B = L.index.array, I = new A.constructor(sp + B.length); I.set(A.subarray(0, sp)); I.set(B, sp); g.setIndex(new THREE.BufferAttribute(I, 1));
  });
  return root;
}
export function loadGLB(path) {
  const own = /^karts\/(k\d+)\.glb$/.exec(path);      // 코드로 만든 카트 (k21~)
  if (own && hasModel(own[1]) && !cache.has(path)) cache.set(path, lodReady.then(() => trim(buildKart(own[1]))));
  if (!cache.has(path)) {
    cache.set(path, new Promise((ok, no) => loader.load(BASE + path + (window.BKX_GLB_EXT || ''), g => { g.scene.traverse(c => { if (c.isMesh) { c.geometry.userData.cached = true; const ms = Array.isArray(c.material) ? c.material : [c.material]; ms.forEach(m => m && (m.userData.cached = true)); } }); ok(g.scene); }, undefined, e => no(e))).catch(e => { console.warn('모델 불러오기 실패', path, e); cache.delete(path); return null; }));
  }
  return cache.get(path);
}

function simpleMat(m) {
  if (!LOW || !m || !(m.isMeshPhysicalMaterial || (m.isMeshStandardMaterial && m.transparent))) return m;
  if (!m.userData.low) {
    if (m.transparent) return m.userData.low = new THREE.MeshLambertMaterial({ color: m.color, transparent: true, opacity: Math.min(1, m.opacity + 0.1), depthWrite: m.depthWrite, side: m.side, name: m.name });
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

// 소품의 정밀도 3단계 (한 번만 만들고 계속 씀)
const lodCache = new Map();
export function lodded(path) {
  if (!lodCache.has(path)) lodCache.set(path, Promise.all([merged(path), lodReady]).then(([ps]) => ps.map(p => { const g0 = lighter(p.geometry, 0.0012), g1 = lighter(p.geometry, 0.007); return { material: p.material, lods: [g0, g1, lighter(p.geometry, 0.025)] }; })));
  return lodCache.get(path);
}

export function bbox(o) { return new THREE.Box3().setFromObject(o); }
