// 미리 계산한 빛(언리얼 라이트매스)을 입힌 구역. 구역 안 모양을 GLB로 바꿔 끼우고, 낮·노을·밤마다 빛 그림을 곱함.
// 실시간 그림자·조명 계산이 없어 느린 기기에서 오히려 가벼움. 만드는 법: tools/hanseo/bake/README.md
import * as THREE from 'three';
// 구역 상자(미터). 2층 2-3 교실: 복도 쪽 벽의 교실 면부터 창틀까지
export const ZONES = { room23: { min: [-30, 8.18, -8.075], max: [-20, 11.5, -.09] } };
export const SKIP = ['clear', 'frost', 'lamp', 'lampW', 'glass']; // 비치는 것과 스스로 빛나는 것은 원래대로 둠
const inside = (z, x, y, w) => x > z.min[0] && x < z.max[0] && y > z.min[1] && y < z.max[1] && w > z.min[2] && w < z.max[2];

// 상자 면을 따라 삼각형을 잘라 안쪽(in)과 바깥쪽(out)으로 나눔
function split(g, z) {
  const A = ['position', 'normal', 'uv', 'color'].filter(k => g.attributes[k]), S = A.map(k => g.attributes[k].itemSize), n = S.reduce((a, b) => a + b), ix = g.index, P = g.attributes.position, mk = () => ({ v: [], i: [], m: new Map() }), I = mk(), O = mk();
  const vert = i => { const o = []; A.forEach((k, a) => { const t = g.attributes[k]; for (let c = 0; c < S[a]; c++) o.push(t.getComponent(i, c)); }); o.id = i; return o; };
  const put = (B, poly) => { const q = poly.map(v => { if (v.id !== undefined && B.m.has(v.id)) return B.m.get(v.id); const k = B.v.length / n; B.v.push(...v); if (v.id !== undefined) B.m.set(v.id, k); return k; }); for (let k = 1; k + 1 < q.length; k++) B.i.push(q[0], q[k], q[k + 1]); };
  for (let t = 0; t < ix.count; t += 3) {
    const a = ix.getX(t), b = ix.getX(t + 1), c = ix.getX(t + 2); let out = false, cross = false;
    for (let d = 0; d < 3; d++) { const q = [P.getComponent(a, d), P.getComponent(b, d), P.getComponent(c, d)], lo = Math.min(...q), hi = Math.max(...q); if (hi <= z.min[d] + 1e-5 && lo < z.min[d] + 1e-5 || lo >= z.max[d] - 1e-5) { out = true; break; } if (lo < z.min[d] - 1e-5 || hi > z.max[d] + 1e-5) cross = true; }
    let poly = [vert(a), vert(b), vert(c)]; if (out) { put(O, poly); continue; } if (!cross) { put(I, poly); continue; }
    for (let d = 0; d < 3 && poly.length; d++) for (const [lim, s] of [[z.min[d], 1], [z.max[d], -1]]) {
      const inn = [], ext = []; for (let k = 0; k < poly.length; k++) { const u = poly[k], v = poly[(k + 1) % poly.length], e = (u[d] - lim) * s, f = (v[d] - lim) * s; (e >= 0 ? inn : ext).push(u); if (e >= 0 !== f >= 0 && Math.abs(e - f) > 1e-9) { const w = e / (e - f), m = u.map((x, j) => x + (v[j] - x) * w); inn.push(m); ext.push(m.slice()); } }
      if (ext.length > 2) put(O, ext); poly = inn.length > 2 ? inn : []; if (!poly.length) break;
    }
    if (poly.length) put(I, poly);
  }
  const geo = B => { const b = new THREE.BufferGeometry(), N = B.v.length / n; let off = 0; A.forEach((k, a) => { const f = new Float32Array(N * S[a]); for (let i = 0; i < N; i++) for (let c = 0; c < S[a]; c++) f[i * S[a] + c] = B.v[i * n + off + c]; b.setAttribute(k, new THREE.BufferAttribute(f, S[a])); off += S[a]; }); b.setIndex(N > 65535 ? new THREE.Uint32BufferAttribute(B.i, 1) : new THREE.Uint16BufferAttribute(B.i, 1)); return b; };
  return { in: I.i.length ? geo(I) : null, out: O.i.length ? geo(O) : null };
}
// 묶음에서 구역을 떼어 냄 → [{ key, geo }]. remove면 원래 묶음에서는 지움
export function carve(group, M, z, remove) {
  const keyOf = new Map(Object.entries(M).map(([k, m]) => [m, k])), got = [], mt = new THREE.Matrix4(), box = new THREE.Box3(new THREE.Vector3(...z.min), new THREE.Vector3(...z.max));
  for (const m of group.children.slice()) {
    const key = keyOf.get(m.material); if (!m.isMesh || !key || SKIP.includes(key)) continue;
    if (m.isInstancedMesh) { const keep = []; for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, mt); const e = mt.elements; if (inside(z, e[12], e[13] + .2, e[14])) got.push({ key, geo: m.geometry.clone().applyMatrix4(mt) }); else keep.push(mt.clone()); } if (remove && keep.length < m.count) { keep.forEach((q, i) => m.setMatrixAt(i, q)); m.count = keep.length; m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); } continue; }
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); if (!m.geometry.boundingBox.intersectsBox(box)) continue;
    const s = split(m.geometry, z); if (!s.in) continue; got.push({ key, geo: s.in }); if (remove) { m.geometry.dispose(); if (s.out) m.geometry = s.out; else m.removeFromParent(); }
  }
  return got;
}

// ── 웹에서 쓰기 ──
const base = new URL('./bake/', import.meta.url).href, TYPE = { 5121: Uint8Array, 5120: Int8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
function parse(buf) { // 우리가 만든 단순한 GLB만 읽음 (한 물체, 재질마다 한 조각)
  const d = new DataView(buf), n = d.getUint32(12, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, n))), o0 = 28 + n;
  const acc = i => { const a = J.accessors[i], v = J.bufferViews[a.bufferView], T = TYPE[a.componentType], s = SIZE[a.type], st = v.byteStride || 0, at = o0 + v.byteOffset; if (!st || st === s * T.BYTES_PER_ELEMENT) return new THREE.BufferAttribute(new T(buf, at, a.count * s), s, !!a.normalized); return new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new T(buf, at, a.count * st / T.BYTES_PER_ELEMENT), st / T.BYTES_PER_ELEMENT), s, 0, !!a.normalized); };
  return { node: J.nodes[0], extras: J.asset.extras, parts: J.meshes[0].primitives.map(p => { const g = new THREE.BufferGeometry(); for (const [k, q] of [['position', 'POSITION'], ['normal', 'NORMAL'], ['uv', 'TEXCOORD_0'], ['uv1', 'TEXCOORD_1']]) g.setAttribute(k, acc(p.attributes[q])); g.setIndex(acc(p.indices)); return { key: J.materials[p.material].name, geo: g }; }) };
}
const GLOSS = ['vin', 'vinB', 'top', 'steel', 'alu', 'mirror', 'pic', 'leg', 'woodL']; // 되비침을 남길 재질 (화질 높음일 때만)
function material(src, hi, key) {
  const o = { color: src.color, map: src.map || null, alphaTest: src.alphaTest, side: src.side };
  if (!hi || !GLOSS.includes(key)) return new THREE.MeshBasicMaterial(o);
  const m = new THREE.MeshStandardMaterial({ ...o, roughness: src.roughness, metalness: src.metalness }); // 밝기는 구운 빛만 쓰고, 둘레 그림은 반짝임에만 씀
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\niblIrradiance = vec3( 0. );').replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
    reflectedLight.directDiffuse = vec3( 0. ); reflectedLight.directSpecular = vec3( 0. ); { vec3 q = texture2D( lightMap, vLightMapUv ).rgb * lightMapIntensity; reflectedLight.indirectSpecular *= clamp( dot( q, vec3( .2126, .7152, .0722 ) ) * .7, .08, 1. ); }`); };
  m.customProgramCacheKey = () => 'hanseo-bake'; return m;
}
// 무늬 없는 재질은 색을 꼭짓점에 넣어 한 덩어리로 합침 (그리기 호출을 줄임)
function merge(L, M) {
  const nv = L.reduce((a, p) => a + p.geo.attributes.position.count, 0), ni = L.reduce((a, p) => a + p.geo.index.count, 0), P = new Uint16Array(nv * 3), U = new Uint16Array(nv * 2), C = new Uint8Array(nv * 4), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let v = 0, k = 0; const s = new THREE.Color();
  for (const { key, geo } of L) { const p = geo.attributes.position, u = geo.attributes.uv1, n = p.count, c = s.copy(M[key].color).convertLinearToSRGB().toArray().map(x => Math.round(Math.min(1, x) * 255)), pa = p.data ? p.data.array : p.array, ps = p.data ? p.data.stride : 3, ua = u.data ? u.data.array : u.array, us = u.data ? u.data.stride : 2; for (let i = 0; i < n; i++) { for (let q = 0; q < 3; q++) { P[(v + i) * 3 + q] = pa[i * ps + q]; C[(v + i) * 4 + q] = c[q]; } C[(v + i) * 4 + 3] = 255; U[(v + i) * 2] = ua[i * us]; U[(v + i) * 2 + 1] = ua[i * us + 1]; } const ix = geo.index.array; for (let i = 0; i < ix.length; i++) I[k++] = v + ix[i]; v += n; geo.dispose(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3, true)); g.setAttribute('uv1', new THREE.BufferAttribute(U, 2, true)); g.setAttribute('color', new THREE.BufferAttribute(C, 4, true)); g.setIndex(new THREE.BufferAttribute(I, 1)); return g;
}
// 구역을 구운 것으로 바꿈. 다 받은 뒤에 바꾸므로 실패하면 원래 모습 그대로 남음
export async function useBaked(camp, { hi = true, name = 'room23', time = 'day' } = {}) {
  const get = u => fetch(u).then(r => { if (!r.ok) throw new Error(r.status + ' ' + u); return r; }), G = parse(await (await get(base + name + '.glb')).arrayBuffer()), LM = G.extras.light, cache = {}; let now = null;
  const tex = k => cache[k] || (cache[k] = get(`${base}${name}_${k}${hi ? '' : '_s'}.webp`).then(r => r.blob()).then(b => createImageBitmap(b, { imageOrientation: 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' })).then(im => { const t = new THREE.Texture(im); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.channel = 1; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }).catch(e => { delete cache[k]; throw e; }));
  const first = await tex(time), M = camp.inside.M, grp = new THREE.Group(), mats = []; grp.name = '구운 ' + name; if (G.node.scale) grp.scale.fromArray(G.node.scale); if (G.node.translation) grp.position.fromArray(G.node.translation);
  const add = (geo, m, src, n) => { mats.push([m, src]); const e = new THREE.Mesh(geo, m); e.name = n; e.castShadow = true; geo.computeBoundingSphere(); grp.add(e); }, plain = k => !M[k].map && !M[k].alphaTest && M[k].side === THREE.FrontSide && !(hi && GLOSS.includes(k));
  const flat = G.parts.filter(p => plain(p.key)); for (const { key, geo } of G.parts) if (!plain(key)) add(geo, material(M[key], hi, key), M[key], key);
  if (flat.length) { const m = new THREE.MeshBasicMaterial({ vertexColors: true }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb = pow( vColor.rgb, vec3( 2.2 ) );'); }; m.customProgramCacheKey = () => 'hanseo-flat'; add(merge(flat, M), m, null, '민무늬'); }
  const put = (t, k) => { for (const [m, s] of mats) { m.lightMap = t; m.lightMapIntensity = LM[k]; if (m.isMeshStandardMaterial) { m.envMap = s.envMap; m.envMapIntensity = s.envMapIntensity; } m.needsUpdate = true; } };
  put(first, now = time); carve(camp.inside.A, M, ZONES[name], true); camp.inside.A.add(grp);
  // 교실 안에서는 벽 너머라 안 보이는 것(다른 교실 책걸상·사물함, 1층 로비 물건)을, 다른 방이나 바깥에서는 이 교실을 그리지 않음
  const z = ZONES[name], far = new Set(['drum', 'cym', 'tileC', 'floorT', 'pot', 'leaf', 'lime', 'limeL', 'cream', 'blind'].map(k => M[k])), hide = camp.inside.A.children.filter(o => o !== grp && (o.isInstancedMesh || far.has(o.material))); let was = null;
  return { group: grp, see(p, all) { const i = !all && inside(z, p.x, p.y, p.z); if (i !== was) { was = i; for (const o of hide) o.visible = !i; } grp.visible = all || i || p.y > z.min[1] - 1 && p.z < z.min[2]; }, async time(k) { now = k; try { const t = await tex(k); if (now === k) put(t, k); } catch { } } };
}
