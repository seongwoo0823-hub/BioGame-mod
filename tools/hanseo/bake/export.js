// 1단계: 구역 모양(zone.glb)과 빛을 막고 되비치는 둘레(context.glb)를 언리얼로 보낼 GLB로 만듦. README.md 참고
import * as THREE from 'three';
import { ZONES, SKIP, carve } from '../../../maps/hanseo/bake.js';
const save = (name, b) => fetch('/save?name=' + name, { method: 'POST', body: b }).then(r => { if (!r.ok) throw new Error(name + ' 저장 실패'); });
// 재질의 평균색(선형) — 되비치는 빛의 색이 됨
function avg(m) {
  const c = m.color ? m.color.clone() : new THREE.Color(1, 1, 1), im = m.map && m.map.image; if (!im) return c.toArray();
  const k = document.createElement('canvas'); k.width = k.height = 64; const g = k.getContext('2d'); g.drawImage(im, 0, 0, 64, 64); const d = g.getImageData(0, 0, 64, 64).data, s = [0, 0, 0], L = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; let w = 0;
  for (let i = 0; i < d.length; i += 4) { const a = d[i + 3] / 255; w += a; for (let q = 0; q < 3; q++) s[q] += L(d[i + q]) * a; } return s.map((v, i) => v / Math.max(w, 1) * c.toArray()[i]);
}
// 이어진 덩어리마다 펼친 그림 자리를 잡음. 평평하면 실제 크기대로, 휜 것은 원래 uv로 펼침
function charts(parts) {
  const out = [];
  for (const p of parts) { const g = p.geo, n = g.attributes.position.count, r = Int32Array.from({ length: n }, (_, i) => i), f = i => { while (r[i] !== i) i = r[i] = r[r[i]]; return i; }, ix = g.index.array; for (let t = 0; t < ix.length; t += 3) { r[f(ix[t])] = f(ix[t + 1]); r[f(ix[t + 1])] = f(ix[t + 2]); }
    const C = new Map(); for (let i = 0; i < n; i++) { const q = f(i); C.has(q) ? C.get(q).v.push(i) : C.set(q, { p, v: [i], area: 0, ua: 0 }); }
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), P = g.attributes.position, U = g.attributes.uv; for (let t = 0; t < ix.length; t += 3) { const q = C.get(f(ix[t])), [i, j, k] = [ix[t], ix[t + 1], ix[t + 2]]; a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, j).sub(a); c.fromBufferAttribute(P, k).sub(a); q.area += b.cross(c).length() / 2; q.ua += Math.abs((U.getX(j) - U.getX(i)) * (U.getY(k) - U.getY(i)) - (U.getX(k) - U.getX(i)) * (U.getY(j) - U.getY(i))) / 2; }
    const N = g.attributes.normal, nv = new THREE.Vector3(), n0 = new THREE.Vector3(); for (const q of C.values()) { n0.fromBufferAttribute(N, q.v[0]); const flat = q.v.every(i => nv.fromBufferAttribute(N, i).dot(n0) > .999); q.st = [];
      if (flat) { const t = Math.abs(n0.y) > .9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0).cross(n0).normalize(); t.addScaledVector(n0, -t.dot(n0)).normalize(); const s = n0.clone().cross(t); for (const i of q.v) { a.fromBufferAttribute(P, i); q.st.push([a.dot(t), a.dot(s)]); } }
      else { const k = Math.sqrt(q.area / Math.max(q.ua, 1e-9)); for (const i of q.v) q.st.push([U.getX(i) * k, U.getY(i) * k]); }
      const x = q.st.map(s => s[0]), y = q.st.map(s => s[1]), x0 = Math.min(...x), y0 = Math.min(...y); q.st.forEach(s => { s[0] -= x0; s[1] -= y0; }); q.w = Math.max(...x) - x0; q.h = Math.max(...y) - y0; q.g = p.key; out.push(q); } }
  return out;
}
function pack(C, S, den) { // 선반 채우기. 자리 사이 2칸 비움
  for (const c of C) { let w = Math.max(2, Math.ceil(c.w * den)) + 1, h = Math.max(2, Math.ceil(c.h * den)) + 1; c.rot = h > w; if (c.rot) [w, h] = [h, w]; c.pw = w; c.ph = h; if (w + 4 > S) return false; }
  let x = 2, y = 2, rh = 0; for (const c of C.slice().sort((a, b) => b.ph - a.ph || b.pw - a.pw)) { if (x + c.pw + 2 > S) { x = 2; y += rh + 2; rh = 0; } if (y + c.ph + 2 > S) return false; c.x = x; c.y = y; x += c.pw + 2; rh = Math.max(rh, c.ph); } return true;
}
function glb(parts, mats) { // 한 물체, 재질마다 한 조각
  const bin = []; let off = 0; const J = { asset: { version: '2.0', generator: 'hanseo bake' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, name: 'zone' }], meshes: [{ name: 'zone', primitives: [] }], materials: [], accessors: [], bufferViews: [] };
  const acc = (arr, type, ct, target, mm) => { const b = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength); J.bufferViews.push({ buffer: 0, byteOffset: off, byteLength: b.length, target }); const pad = (4 - b.length % 4) % 4; bin.push(b, new Uint8Array(pad)); off += b.length + pad; const a = { bufferView: J.bufferViews.length - 1, componentType: ct, count: arr.length / { SCALAR: 1, VEC2: 2, VEC3: 3 }[type], type }; if (mm) { a.min = [1 / 0, 1 / 0, 1 / 0]; a.max = [-1 / 0, -1 / 0, -1 / 0]; for (let i = 0; i < arr.length; i++) { a.min[i % 3] = Math.min(a.min[i % 3], arr[i]); a.max[i % 3] = Math.max(a.max[i % 3], arr[i]); } } J.accessors.push(a); return J.accessors.length - 1; };
  const by = new Map(); for (const p of parts) by.has(p.key) ? by.get(p.key).push(p) : by.set(p.key, [p]);
  for (const [key, L] of by) { const P = [], N = [], U = [], V = [], I = []; for (const { geo: g, uv1 } of L) { const b = P.length / 3; for (const [o, k] of [[P, 'position'], [N, 'normal'], [U, 'uv']]) { const a = g.attributes[k].array; for (let i = 0; i < a.length; i++) o.push(a[i]); } for (let i = 0; i < g.attributes.position.count * 2; i++) V.push(uv1 ? uv1[i] : 0); for (const i of g.index.array) I.push(b + i); }
    J.materials.push({ name: key, pbrMetallicRoughness: { baseColorFactor: [...avg(mats[key]).map(v => Math.min(.9, Math.max(0, v))), 1], metallicFactor: 0, roughnessFactor: 1 }, doubleSided: true });
    J.meshes[0].primitives.push({ attributes: { POSITION: acc(Float32Array.from(P), 'VEC3', 5126, 34962, 1), NORMAL: acc(Float32Array.from(N), 'VEC3', 5126, 34962), TEXCOORD_0: acc(Float32Array.from(U), 'VEC2', 5126, 34962), TEXCOORD_1: acc(Float32Array.from(V), 'VEC2', 5126, 34962) }, indices: acc(Uint32Array.from(I), 'SCALAR', 5125, 34963), material: J.materials.length - 1 }); }
  J.buffers = [{ byteLength: off }]; let s = new TextEncoder().encode(JSON.stringify(J)); const sp = (4 - s.length % 4) % 4, js = new Uint8Array(s.length + sp).fill(32); js.set(s); const h = (...v) => new Uint8Array(Uint32Array.from(v).buffer); return new Blob([h(0x46546C67, 2, 28 + js.length + off), h(js.length, 0x4E4F534A), js, h(off, 0x004E4942), ...bin]);
}
export async function run(camp, name = 'room23', S = 2048) {
  const z = ZONES[name], IM = camp.inside.M, parts = carve(camp.inside.A, IM, z, false), C = charts(parts); let lo = 5, hi = 200; for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; pack(C, S, m) ? lo = m : hi = m; } pack(C, S, lo);
  for (const p of parts) p.uv1 = new Float32Array(p.geo.attributes.position.count * 2);
  for (const c of C) { const sx = (c.rot ? c.ph : c.pw) - 1, sy = (c.rot ? c.pw : c.ph) - 1; c.v.forEach((i, k) => { let u = c.st[k][0] / (c.w || 1) * sx + .5, v = c.st[k][1] / (c.h || 1) * sy + .5; if (c.rot) [u, v] = [v, u]; c.p.uv1[i * 2] = (c.x + u) / S; c.p.uv1[i * 2 + 1] = (c.y + v) / S; }); }
  await save(`in/${name}.glb`, glb(parts, IM));
  // 둘레: 옆 복도와 이웃 교실, 바깥 건물과 땅. 비치는 것은 뺌
  const near = { min: [-42, 3, -12], max: [-8, 13, .6] }, far = { min: [-90, -6, -30], max: [40, 40, 90] }, ctx = []; const cut = (grp, M, box, pre) => { for (const p of carve(grp, M, box, false)) ctx.push({ ...p, key: pre + p.key }); };
  const all = {}; for (const [k, m] of Object.entries(IM)) all['i_' + k] = m; for (const [k, m] of Object.entries(camp.M)) if (m.isMaterial) all['o_' + k] = m;
  const own = new Set(parts.map(p => p.key)); void own; cut(camp.inside.A, IM, near, 'i_'); cut(camp.group, camp.M, far, 'o_');
  // 구역 안쪽은 빼서 겹치지 않게
  const clean = []; for (const p of ctx) { const g = new THREE.Group(), m = new THREE.Mesh(p.geo, all[p.key]); g.add(m); carve(g, { [p.key]: all[p.key] }, z, true); if (m.parent) clean.push({ key: p.key, geo: m.geometry }); }
  await save(`in/${name}_context.glb`, glb(clean, all));
  const tri = L => L.reduce((a, p) => a + p.geo.index.count / 3, 0), vt = L => L.reduce((a, p) => a + p.geo.attributes.position.count, 0); return { 조각: C.length, 밀도: +lo.toFixed(1), 삼각형: tri(parts), 꼭짓점: vt(parts), 재질: new Set(parts.map(p => p.key)).size, 둘레삼각형: tri(clean) };
}
