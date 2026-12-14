// 모델 불러오기 · 복제 · 색 바꾸기 · 합치기(그리기 호출 줄이기)
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);
const cache = new Map();
export const BASE = new URL('../models/', import.meta.url).href;
export let LOW = false;                       // 낮은 품질: 반짝이 재질 → 일반 재질
export function setLow(v) { LOW = !!v; }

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

// 재질별로 한 덩어리로 합친 형태 → [{geometry, material}] (소품을 많이 깔 때 InstancedMesh 용)
const mergedCache = new Map();
export async function merged(path) {
  if (mergedCache.has(path)) return mergedCache.get(path);
  const p = (async () => {
    const src = await loadGLB(path);
    if (!src) return [];
    src.updateMatrixWorld(true);
    const byMat = new Map();
    src.traverse(c => {
      if (!c.isMesh) return;
      let g = c.geometry.clone();
      for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k);
      // 양자화된 속성을 일반 실수로 (합치기 위해)
      for (const k of ['position', 'normal']) {
        const a = g.attributes[k];
        if (a && (a.isInterleavedBufferAttribute || a.normalized || !(a.array instanceof Float32Array))) {
          const f = new Float32Array(a.count * 3);
          for (let i = 0; i < a.count; i++) { f[i * 3] = a.getX(i); f[i * 3 + 1] = a.getY(i); f[i * 3 + 2] = a.getZ(i); }
          g.setAttribute(k, new THREE.BufferAttribute(f, 3));
        }
      }
      if (!g.attributes.normal) g.computeVertexNormals();
      g.applyMatrix4(c.matrixWorld);
      if (g.index) g = g.toNonIndexed();
      const m = simpleMat(c.material);
      if (!byMat.has(m)) byMat.set(m, []);
      byMat.get(m).push(g);
    });
    const out = [];
    for (const [m, gs] of byMat) { const g = gs.length > 1 ? mergeGeometries(gs, false) : gs[0]; if (g) { g.computeBoundingSphere(); g.userData.cached = true; out.push({ geometry: g, material: m }); } }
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
    const im = new THREE.InstancedMesh(geometry, mat, matrices.length);
    matrices.forEach((m, i) => im.setMatrixAt(i, m));
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
    grp.add(im);
  }
  return grp;
}

export function bbox(o) { return new THREE.Box3().setFromObject(o); }
