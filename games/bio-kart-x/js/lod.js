// 거리별 정밀도: 멀수록 가벼운 모델로 그림. 꼭짓점은 그대로 함께 쓰고 삼각형 목록만 줄이므로 메모리가 거의 늘지 않음
import * as THREE from 'three';
import { MeshoptSimplifier as MS } from 'three/addons/libs/meshopt_simplifier.module.js';

let ok = false;
export const lodReady = MS.supported ? MS.ready.then(() => { ok = true; }).catch(() => {}) : Promise.resolve();

// err: 모델 크기 대비 허용 오차 (0.01 = 1%)
export function lighter(geo, err) {
  const src = geo.index; if (!ok || !src || src.count < 300) return geo;
  const pos = geo.attributes.position, col = geo.attributes.color, idx = src.array instanceof Uint32Array ? src.array : new Uint32Array(src.array);
  try {
    const [out] = MS.simplifyWithAttributes(idx, pos.array, 3, col.array, 3, [0.35, 0.35, 0.35], null, 0, err, ['Prune', 'Permissive']);
    if (!out.length || out.length > src.count * 0.9) return geo;
    const g = new THREE.BufferGeometry();
    for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
    g.setIndex(new THREE.BufferAttribute(pos.count < 65536 ? new Uint16Array(out) : out, 1));
    g.boundingSphere = geo.boundingSphere; g.boundingBox = geo.boundingBox; g.userData = geo.userData;
    return g;
  } catch (e) { console.warn(e); return geo; }
}

// 같은 소품 여러 개: 물체마다 화면 안인지·얼마나 크게 보이는지 보고 정밀도 3단계로 나눠 담음
const CUT = [0.3, 0.075];                 // 반지름 ÷ 거리: 이보다 크면 0단계, 1단계, 나머지 2단계
const _s = new THREE.Sphere(), _f = new THREE.Frustum(), _pm = new THREE.Matrix4();
export class PropField {
  constructor(low) { this.sets = []; this.k = low ? 0.6 : 1; this.tiny = low ? 0.006 : 0.0035; this.n = 0; }
  // parts: [{lods:[g0,g1,g2], material}]
  add(parts, matrices, cast, receive) {
    const grp = new THREE.Group(), n = matrices.length, box = new THREE.Sphere();
    parts.forEach((p, i) => { const b = p.lods[0].boundingSphere; if (i) box.union(b); else box.copy(b); });
    const src = new Float32Array(n * 16), sph = new Float32Array(n * 4);
    matrices.forEach((m, i) => { m.toArray(src, i * 16); _s.copy(box).applyMatrix4(m); sph.set([_s.center.x, _s.center.y, _s.center.z, _s.radius], i * 4); });
    const lods = [0, 1, 2].map(l => {
      const attr = new THREE.InstancedBufferAttribute(new Float32Array(n * 16), 16); attr.setUsage(THREE.DynamicDrawUsage);
      const ms = parts.map(p => {
        const im = new THREE.InstancedMesh(p.lods[l], p.material, 1); im.instanceMatrix = attr; im.count = 0; im.visible = false;
        im.frustumCulled = false; im.matrixAutoUpdate = false; im.castShadow = cast && l < 2; im.receiveShadow = receive; grp.add(im); return im;
      });
      return { attr, ms, n: 0, sum: -1 };
    });
    this.sets.push({ n, src, sph, lods });
    return grp;
  }
  update(cam, force) {
    if (!force && this.n++ % 4) return;           // 4프레임마다 (그 사이 움직임은 여유 거리로 흡수)
    _f.setFromProjectionMatrix(_pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const c = cam.position, P = _f.planes, K = this.k;
    for (const s of this.sets) {
      const L = s.lods; for (const l of L) { l.n = 0; l.h = 0; }
      for (let i = 0; i < s.n; i++) {
        const o = i * 4, x = s.sph[o], y = s.sph[o + 1], z = s.sph[o + 2], r = s.sph[o + 3];
        const d = Math.hypot(x - c.x, y - c.y, z - c.z), q = r / Math.max(0.01, d - r * 0.6);
        if (q < this.tiny) continue;
        if (d > r + 55) { let out = false; for (let k = 0; k < 6; k++) { const p = P[k]; if (p.normal.x * x + p.normal.y * y + p.normal.z * z + p.constant < -r - 10) { out = true; break; } } if (out) continue; }   // 가까운 것은 그림자가 보일 수 있어 남김
        const l = L[q * K > CUT[0] ? 0 : q * K > CUT[1] ? 1 : 2], a = l.attr.array, t = l.n++ * 16, f = i * 16;
        for (let k = 0; k < 16; k++) a[t + k] = s.src[f + k];
        l.h = (l.h * 31 + i + 1) | 0;
      }
      for (const l of L) {
        if (l.h === l.sum) continue; l.sum = l.h;   // 바뀐 묶음만 다시 올림
        for (const m of l.ms) { m.count = l.n; m.visible = l.n > 0; }
        if (l.n) { l.attr.clearUpdateRanges(); l.attr.addUpdateRange(0, l.n * 16); l.attr.needsUpdate = true; }
      }
    }
  }
}
