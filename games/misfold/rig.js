/* MISFOLD — 모델 불러오기, 역운동학 자세, 사람·변이체 동작, 부위 절단 */
import * as T from '../../vendor/three-r187/three.module.js';
const V = (x, y, z) => new T.Vector3(x, y, z), Q = () => new T.Quaternion(), RAD = Math.PI / 180;
export const cl = (x, a, b) => (x < a ? a : x > b ? b : x);
const base = 'misfold/model/', cache = {};
export const KEYS = ['hx', 'hy', 'hz', 'hw', 'hp', 'hr', 'sw', 'sp', 'sr', 'nw', 'np', 'nr', 'by', 'bp', 'br', 'Lx', 'Ly', 'Lz', 'Rx', 'Ry', 'Rz', 'lx', 'ly', 'lz', 'rx', 'ry', 'rz', 'lw', 'lp', 'rw', 'rp', 'gx', 'gy', 'gz', 'qx', 'qy', 'qz', 'ex', 'ey', 'ez', 'cx', 'cy', 'cz', 'lo', 'ro', 'kx', 'kz'];
export const IX = {}; KEYS.forEach((k, i) => { IX[k] = i; }); export const NK = KEYS.length;
const TRI = { L: 1, R: 1, l: 1, r: 1, g: 1, q: 1, e: 1, c: 1 };
const BASE = { hx: 0, hy: 0.93, hz: 0, L: [0.3, 0.98, 0.16], R: [-0.3, 0.98, 0.16], l: [0.13, 0, 0.05], r: [-0.13, 0, -0.03], lw: 10, rw: -10, g: [0.2, 0.3, 0.9], q: [-0.2, 0.3, 0.9], e: [-0.5, -0.4, -0.8], c: [0.5, -0.4, -0.8], lo: 0.5, ro: 0.5, sp: 4 };
export function put(a, s) { for (const k in s) { if (TRI[k]) { a[IX[k + 'x']] = s[k][0]; a[IX[k + 'y']] = s[k][1]; a[IX[k + 'z']] = s[k][2]; } else a[IX[k]] = s[k]; } return a; }
export const vec = (o, b) => { const a = put(new Float32Array(NK), BASE); if (b) put(a, b); return put(a, o || {}); };
export const mixV = (o, a, b, u) => { for (let i = 0; i < NK; i++) o[i] = a[i] + (b[i] - a[i]) * u; return o; };

function parse(buf) {
  const n = new DataView(buf).getUint32(4, true), meta = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n))), at = 8 + n, S = (meta.hi - meta.lo) / 65535;
  const pk = (A, o, l) => new A(buf.slice(at + o, at + o + l * A.BYTES_PER_ELEMENT));
  const geos = meta.mesh.map((m) => {
    const g = new T.BufferGeometry(), q = pk(Uint16Array, m.p, m.nv * 3), p = new Float32Array(q.length); for (let i = 0; i < q.length; i++) p[i] = (q[i] * S + meta.lo) * 0.1;
    const nr = pk(Int8Array, m.n, m.nv * 4), n3 = new Int8Array(m.nv * 3); for (let i = 0; i < m.nv; i++) for (let k = 0; k < 3; k++) n3[i * 3 + k] = nr[i * 4 + k];
    g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(n3, 3, true));
    g.setAttribute('skinIndex', new T.BufferAttribute(pk(Uint8Array, m.j, m.nv * 4), 4)); g.setAttribute('skinWeight', new T.BufferAttribute(pk(Uint8Array, m.w, m.nv * 4), 4, true));
    if (m.uv !== undefined) g.setAttribute('uv', new T.BufferAttribute(pk(Uint16Array, m.uv, m.nv * 2), 2, true));
    if (m.c !== undefined) { const c4 = pk(Uint8Array, m.c, m.nv * 4), c3 = new Float32Array(m.nv * 3), co = new T.Color(); for (let i = 0; i < m.nv; i++) { co.setRGB(c4[i * 4] / 255, c4[i * 4 + 1] / 255, c4[i * 4 + 2] / 255, T.SRGBColorSpace); c3[i * 3] = co.r; c3[i * 3 + 1] = co.g; c3[i * 3 + 2] = co.b; } g.setAttribute('color', new T.BufferAttribute(c3, 3)); }
    g.setIndex(new T.BufferAttribute(pk(m.nv < 65536 ? Uint16Array : Uint32Array, m.t, m.nt * 3), 1)); g.boundingSphere = new T.Sphere(V(0, 1, 0), 2.2); return g;
  });
  return { meta, geos, cut: {} };
}
/* 멀리 있거나 그림자를 그릴 때 쓰는 간단한 면: 가까운 꼭짓점끼리(같은 뼈) 묶어 면 번호만 뒤에 덧붙임 */
function coarse(g, cell) {
  const P = g.attributes.position.array, K = g.attributes.skinIndex.array, I = g.index.array, n = P.length / 3, rep = new Uint32Array(n), M = new Map(), seen = new Set(), out = [];
  for (let i = 0; i < n; i++) { const k = (Math.floor(P[i * 3] / cell) + 128) + 256 * ((Math.floor(P[i * 3 + 1] / cell) + 128) + 256 * ((Math.floor(P[i * 3 + 2] / cell) + 128) + 256 * K[i * 4])), r = M.get(k); if (r === undefined) { M.set(k, i); rep[i] = i; } else rep[i] = r; }
  for (let i = 0; i < I.length; i += 3) { const a = rep[I[i]], b = rep[I[i + 1]], c = rep[I[i + 2]]; if (a === b || b === c || a === c) continue; const lo = Math.min(a, b, c), hi = Math.max(a, b, c), k = (lo * 65536 + a + b + c - lo - hi) * 65536 + hi; if (seen.has(k)) continue; seen.add(k); out.push(a, b, c); }
  const A = new I.constructor(I.length + out.length); A.set(I); A.set(out, I.length); g.setIndex(new T.BufferAttribute(A, 1)); g.setDrawRange(0, I.length); g.userData.full = I.length; g.userData.lod = out.length;
}
const lodOn = function () { const g = this.geometry; if (g.userData.lod) g.setDrawRange(g.userData.full, g.userData.lod); }, lodOff = function () { const g = this.geometry; if (g.userData.lod) g.setDrawRange(0, g.userData.full); }, farOn = function () { if (this.userData.far) lodOn.call(this); };
/* 피부: 젖은 번들거림, 가장자리 빛, 맞을수록 번지는 피, 꿈틀대는 핏줄 */
export const skinT = { value: 0 };
/* 무늬는 작은 타일 그림 한 장에서 읽음(R 얼룩, G 잔무늬, B 핏줄) */
const NZ = (() => { const n = 256, d = new Uint8Array(n * n * 4), lat = (c, q) => { const a = new Float32Array(c * c); let s = q * 7919 + 13; for (let i = 0; i < a.length; i++) { s = (s * 16807) % 2147483647; a[i] = (s % 10007) / 10007; } return (x, y) => { x *= c / n; y *= c / n; const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), p = (a_, b) => a[((b + c) % c) * c + (a_ + c) % c]; return (p(i, j) * (1 - u) + p(i + 1, j) * u) * (1 - v) + (p(i, j + 1) * (1 - u) + p(i + 1, j + 1) * u) * v; }; }, A = [lat(4, 1), lat(8, 2), lat(16, 3), lat(32, 4), lat(9, 5), lat(18, 6)];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const o = (y * n + x) * 4; d[o] = 255 * (A[0](x, y) * 0.5 + A[1](x, y) * 0.3 + A[2](x, y) * 0.2); d[o + 1] = 255 * (A[2](x, y) * 0.5 + A[3](x, y) * 0.5); const v = 1 - Math.abs((A[4](x, y) * 0.7 + A[5](x, y) * 0.3) * 2 - 1); d[o + 2] = 255 * cl((v - 0.84) / 0.13, 0, 1); d[o + 3] = 255; }
  const t = new T.DataTexture(d, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; })();
function skin(m, o) {
  const U = m.userData.u = { uB: { value: 0 }, uBC: { value: new T.Color(o.blood || 0x3a0303) }, uRim: { value: new T.Color(o.rim || 0x2a3a40) }, uWet: { value: o.wet === undefined ? 1 : o.wet }, uT: skinT, uNz: { value: NZ }, uS: { value: Math.random() * 40 }, uL: { value: o.lump || 0 }, uG: { value: o.gore || 0 } };
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO; varying float vL; uniform float uS,uL,uT;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vO=position; { vec3 q=position*vec3(15.,12.,16.)+uS; float a=sin(q.x+sin(q.y*.7))*sin(q.y+sin(q.z*.8))*sin(q.z+uS), b=sin(q.x*2.3+1.)*sin(q.y*2.1+uS)*sin(q.z*2.6); vL=smoothstep(.12,.75,a)+.35*max(0.,b); transformed+=objectNormal*(vL*.026+b*.004+.004*sin(uT*2.6+q.y*.35)*vL)*uL; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO; varying float vL; uniform float uB,uWet,uT,uS,uL,uG; uniform vec3 uBC,uRim; uniform sampler2D uNz;').replace('void main() {', 'float hgt; float gBl; float gSo; void main() {').replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      vec3 nz=texture2D(uNz,vMapUv*3.+uS).rgb, n3=texture2D(uNz,vMapUv*13.).rgb; float n1=nz.r+(n3.g-.5)*.22, lum=dot(diffuseColor.rgb,vec3(.3,.59,.11));
      
      #ifdef USE_BUMPMAP
      float drip=texture2D(uNz,vec2(vO.x*3.1+vO.z*2.3+uS,vO.y*.35)).g;
      #else
      float drip=nz.g;
      #endif
      float zz=0., sore=smoothstep(.60,.72,n1+vL*.10)*uG, dirt=(smoothstep(.40,.70,n3.r*.5+drip*.5)*.55+smoothstep(.55,.0,vO.y)*.45)*uG;
      gBl=smoothstep(.84-uB*.62,.96-uB*.56,n1*.7+drip*.3); gSo=sore;
      diffuseColor.rgb*=.62+.40*n3.g; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.34,.29,.22),dirt); diffuseColor.rgb*=1.-nz.b*.42*uG; diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.045,.004,.006),vec3(.15,.018,.016),n3.g),sore*.9); diffuseColor.rgb=mix(diffuseColor.rgb,uBC*(.5+.9*n3.g),gBl*.92);
      roughnessFactor=mix(max(roughnessFactor,.62),.92,(1.-uWet*.5)*n3.r); roughnessFactor=mix(roughnessFactor,.24,max(sore*.8,smoothstep(.2,.9,vL)*uL*.6)*uWet); roughnessFactor=mix(roughnessFactor,.16,gBl);
      hgt=(n3.g*.55+n3.r*.35+nz.b*.5-sore*.9-gBl*.15)*.011;`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      #ifdef USE_BUMPMAP
        normal=perturbNormalArb(-vViewPosition,normal,vec2(dFdx(hgt),dFdy(hgt))*(.35+.65*uG),faceDirection);
      #endif`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ float f=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.); totalEmissiveRadiance+=uRim*f*f*f*.55*(.35+.65*clamp(normal.y*.5+.5,0.,1.)); }'); };
  m.customProgramCacheKey = () => 'mfskin2'; return m;
}
export function load(id) {
  if (cache[id]) return cache[id];
  const tex = new Promise((ok, no) => new T.TextureLoader().load(base + id + '.jpg', (t) => { t.anisotropy = 4; t.colorSpace = T.SRGBColorSpace; ok(t); }, undefined, no));
  cache[id] = Promise.all([fetch(base + id + '.bin').then((r) => { if (!r.ok) throw new Error(id); return r.arrayBuffer(); }), tex]).then(([b, t]) => { const p = parse(b); p.tex = t; p.id = id; p.mats = {}; for (const g of p.geos) if (g.index.count > 3600) { let top = 0; const P = g.attributes.position.array; for (let i = 1; i < P.length; i += 3) top = Math.max(top, P[i]); coarse(g, top / 34); } return p; });
  cache[id].catch(() => { delete cache[id]; }); return cache[id];
}
/* 잘려 나간 부위: 그 관절 아래 정점만 모은 조각(관절이 원점) */
const TREE = { ua: ['ua', 'la', 'lt', 'ha', 'f1', 'f2', 't1', 't2'], la: ['la', 'lt', 'ha', 'f1', 'f2', 't1', 't2'], ul: ['ul', 'll', 'ft', 'to'], ll: ['ll', 'ft', 'to'], head: ['head'] };
export function cutGeo(p, joint) {
  if (p.cut[joint]) return p.cut[joint]; const { meta } = p, k = joint === 'head' ? 'head' : joint.slice(0, 2), x = joint === 'head' ? '' : joint.slice(2), set = new Set(TREE[k].map((n) => meta.joints.indexOf(n + x))), o = meta.rest[meta.joints.indexOf(joint)];
  return (p.cut[joint] = p.geos.map((g) => { const si = g.attributes.skinIndex.array, ix = g.index.array, P = g.attributes.position.array, N = g.attributes.normal.array, U = g.attributes.uv && g.attributes.uv.array, C = g.attributes.color && g.attributes.color.array, map = new Map(), pp = [], nn = [], uu = [], cc = [], t = []; const add = (v) => { let q = map.get(v); if (q === undefined) { q = map.size; map.set(v, q); pp.push(P[v * 3] - o[0] * 0.1, P[v * 3 + 1] - o[1] * 0.1, P[v * 3 + 2] - o[2] * 0.1); nn.push(N[v * 3] / 127, N[v * 3 + 1] / 127, N[v * 3 + 2] / 127); if (U) uu.push(U[v * 2] / 65535, U[v * 2 + 1] / 65535); if (C) cc.push(C[v * 3], C[v * 3 + 1], C[v * 3 + 2]); } return q; };
    for (let i = 0, e = g.userData.full || ix.length; i < e; i += 3) if (set.has(si[ix[i] * 4]) && set.has(si[ix[i + 1] * 4]) && set.has(si[ix[i + 2] * 4])) t.push(add(ix[i]), add(ix[i + 1]), add(ix[i + 2])); if (!t.length) return null;
    const r = new T.BufferGeometry(); r.setAttribute('position', new T.Float32BufferAttribute(pp, 3)); r.setAttribute('normal', new T.Float32BufferAttribute(nn, 3)); if (U) r.setAttribute('uv', new T.Float32BufferAttribute(uu, 2)); if (C) r.setAttribute('color', new T.Float32BufferAttribute(cc, 3)); r.setIndex(t); return r; }));
}
const GLOW = new T.MeshBasicMaterial({ vertexColors: true });
export function make(p, o = {}) {
  const { meta } = p, root = new T.Group(); const J = {}, idx = {}; meta.joints.forEach((n, i) => { idx[n] = i; });
  const rest = meta.rest.map((r) => V(r[0] * 0.1, r[1] * 0.1, r[2] * 0.1)); const bones = meta.rest.map((r, i) => { const b = new T.Bone(), q = meta.parent[i]; b.name = meta.joints[i]; b.position.copy(rest[i]); if (q >= 0) b.position.sub(rest[q]); J[b.name] = b; return b; });
  bones.forEach((b, i) => (meta.parent[i] < 0 ? root : bones[meta.parent[i]]).add(b)); root.updateMatrixWorld(true); const skel = new T.Skeleton(bones);
  const mat = new T.MeshStandardMaterial({ map: p.tex, roughness: o.rough || 0.55, metalness: o.metal || 0.12, color: o.tint || 0xffffff, side: T.DoubleSide, emissive: 0x000000, emissiveMap: null }); if (o.bump !== 0) { mat.bumpMap = p.tex; mat.bumpScale = o.bump || 1.6; } skin(mat, o);
  const glow = o.glow ? new T.MeshBasicMaterial({ vertexColors: true, color: o.glow }) : GLOW.clone(); glow.color.multiplyScalar(o.glowK || 1.6);
  const meshes = p.geos.map((g, i) => { const s = new T.SkinnedMesh(g, meta.mesh[i].uv !== undefined ? mat : glow); s.bind(skel, new T.Matrix4()); s.castShadow = true; s.receiveShadow = meta.mesh[i].uv !== undefined; s.boundingSphere = new T.Sphere(V(0, 1, 0), 2.4); s.computeBoundingSphere = () => {}; s.onBeforeShadow = lodOn; s.onAfterShadow = lodOff; s.onBeforeRender = farOn; s.onAfterRender = lodOff; root.add(s); return s; });
  const S = rest[idx.hip].y / 0.965, RP = {}; for (const n in idx) RP[n] = rest[idx[n]];
  // 기준 틀
  const m4 = new T.Matrix4(), t1 = V(), t2 = V(), t3 = V(), fz = (d, z, q) => { t1.copy(d).normalize(); t2.copy(z).addScaledVector(t1, -z.dot(t1)); if (t2.lengthSq() < 1e-9) t2.set(0, 0, 1).addScaledVector(t1, -t1.z); t2.normalize(); t3.crossVectors(t2, t1); m4.makeBasis(t1, t3, t2); return q.setFromRotationMatrix(m4); };
  const limb = {}; for (const x of ['L', 'R']) {
    const a = RP['la' + x].clone().sub(RP['ua' + x]), b = RP['ha' + x].clone().sub(RP['la' + x]), r0 = V().crossVectors(a, b); const la = RP['ll' + x].clone().sub(RP['ul' + x]), lb = RP['ft' + x].clone().sub(RP['ll' + x]), z = V(0, 0, 1), lr = V().crossVectors(la, z);
    const H = meta.hand[x].map((v) => V(v[0], v[1], v[2])), D = H[0], N = H[1], Th = H[2], Nn = V().crossVectors(D, Th), hq = Q().setFromRotationMatrix(new T.Matrix4().makeBasis(D, Th, Nn)).invert();
    const ax = V().crossVectors(D, N).normalize(), tt = V(meta.tt[x][0], meta.tt[x][1], meta.tt[x][2]).multiplyScalar(0.1).sub(RP['t1' + x]).normalize();
    limb[x] = { l1: a.length(), l2: b.length(), qa: fz(a, r0, Q()).invert(), qb: fz(b, r0, Q()).invert(), L1: la.length(), L2: lb.length(), Qa: fz(la, lr, Q()).invert(), Qb: fz(lb, V().crossVectors(lb, z), Q()).invert(), hq, ax, ta: V().crossVectors(tt, N).normalize(), tb: V().crossVectors(tt, N.clone().addScaledVector(Th, -0.5)).normalize() };
  }
  const ankle = RP.ftL.y; const WQ = {}, WP = {}; for (const n of meta.joints) { WQ[n] = Q(); WP[n] = V(); }
  const eu = new T.Euler(), qA = Q(), qB = Q(), v1 = V(), v2 = V(), v3 = V(), v4 = V(), v5 = V(), Bq = Q(), hipC = V(), up = V(0, 1, 0);
  const E = (y, x, z) => qA.setFromEuler(eu.set(x * RAD, y * RAD, z * RAD, 'YXZ'));
  const par = {}; meta.joints.forEach((n, i) => { par[n] = meta.parent[i] < 0 ? null : meta.joints[meta.parent[i]]; });
  const fk = (n) => { const a = par[n]; if (!a) return; WP[n].copy(RP[n]).sub(RP[a]).applyQuaternion(WQ[a]).add(WP[a]); };
  const setW = (n) => { const a = par[n], b = J[n]; if (a) b.quaternion.copy(WQ[a]).invert().multiply(WQ[n]); else { b.quaternion.copy(WQ[n]); b.position.copy(WP[n]); } };
  const tgt = (o, x, y, z) => o.set(x * S, y * S, z * S).sub(hipC).applyQuaternion(Bq).add(WP.hip);
  function ik(A_, To, L1, L2, pole, d1, d2) {
    v1.copy(To).sub(A_); let D = v1.length(); const mx = (L1 + L2) * 0.998, mn = Math.abs(L1 - L2) * 1.05 + 0.02; if (D < 1e-4) { v1.set(0, -1, 0); D = 1e-4; } v1.multiplyScalar(1 / D); D = cl(D, mn, mx);
    v2.copy(pole).addScaledVector(v1, -pole.dot(v1)); if (v2.lengthSq() < 1e-6) v2.set(0.01, 0, 1).addScaledVector(v1, -v1.z); v2.normalize(); const ca = cl((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1), sa = Math.sqrt(1 - ca * ca);
    d1.copy(v1).multiplyScalar(ca).addScaledVector(v2, sa); d2.copy(v1).multiplyScalar(D).addScaledVector(d1, -L1).normalize(); return v2;
  }
  const d1 = V(), d2 = V(), pl = V(), To = V(), nr = V(), gd = V();
  function solve(P) {
    const g = (k) => P[IX[k]]; Bq.copy(E(g('by'), g('bp'), g('br'))); WP.hip.set(g('hx') * S, g('hy') * S, g('hz') * S); hipC.set(g('hx') * S, g('hy') * S, g('hz') * S);
    WQ.hip.copy(Bq).multiply(E(g('hw'), g('hp'), g('hr'))); const sw = g('sw'), sp = g('sp'), sr = g('sr'); fk('spine'); WQ.spine.copy(WQ.hip).multiply(E(sw * 0.45, sp * 0.45, sr * 0.45)); fk('chest'); WQ.chest.copy(WQ.spine).multiply(E(sw * 0.55, sp * 0.55, sr * 0.55)); fk('neck');
    WQ.head.copy(Bq).multiply(E(g('nw'), g('np'), g('nr'))); WQ.neck.copy(WQ.chest).slerp(WQ.head, 0.5); fk('head');
    for (const x of ['L', 'R']) {
      const M = limb[x], H = x === 'L' ? 'L' : 'R', o = x === 'L' ? g('lo') : g('ro'); fk('cl' + x); tgt(To, g(H + 'x'), g(H + 'y'), g(H + 'z')); WQ['cl' + x].copy(WQ.chest); fk('ua' + x);
      // 뻗을 때 어깨도 함께 나감
      v5.copy(To).sub(WP['ua' + x]); const far = cl((v5.length() / (M.l1 + M.l2) - 0.75) / 0.35, 0, 1); if (far > 0) { v5.normalize(); v4.copy(WP['ua' + x]).sub(WP['cl' + x]).normalize(); qB.setFromUnitVectors(v4, v5); qA.identity().slerp(qB, far * 0.2); WQ['cl' + x].premultiply(qA); fk('ua' + x); }
      pl.set(g((x === 'L' ? 'c' : 'e') + 'x'), g((x === 'L' ? 'c' : 'e') + 'y'), g((x === 'L' ? 'c' : 'e') + 'z')).applyQuaternion(Bq); ik(WP['ua' + x], To, M.l1, M.l2, pl, d1, d2);
      nr.crossVectors(d1, d2); if (nr.lengthSq() < 0.004) nr.crossVectors(d1, v2).negate(); fz(d1, nr, WQ['ua' + x]).multiply(M.qa); fk('la' + x); fz(d2, nr, WQ['la' + x]).multiply(M.qb); fk('lt' + x);
      gd.set(g((x === 'L' ? 'q' : 'g') + 'x'), g((x === 'L' ? 'q' : 'g') + 'y'), g((x === 'L' ? 'q' : 'g') + 'z')).applyQuaternion(Bq).normalize(); v4.copy(d2).addScaledVector(gd, -d2.dot(gd)); if (v4.lengthSq() < 1e-3) v4.set(0, 1, 0).addScaledVector(gd, -gd.y); v4.normalize(); v5.crossVectors(v4, gd); m4.makeBasis(v4, gd, v5); WQ['ha' + x].setFromRotationMatrix(m4).multiply(M.hq);
      qB.copy(WQ['la' + x]).invert().premultiply(WQ['ha' + x]); let tw = 2 * Math.atan2(qB.x * d2.x + qB.y * d2.y + qB.z * d2.z, qB.w); tw = ((tw + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; WQ['lt' + x].setFromAxisAngle(d2, tw * 0.5).multiply(WQ['la' + x]); fk('ha' + x);
      const cu = (1 - o) * 84 + o * 16; J['f1' + x].quaternion.setFromAxisAngle(M.ax, cu * RAD); J['f2' + x].quaternion.setFromAxisAngle(M.ax, cu * 1.12 * RAD); J['t1' + x].quaternion.setFromAxisAngle(M.ta, cu * 0.5 * RAD); J['t2' + x].quaternion.setFromAxisAngle(M.tb, cu * 0.6 * RAD);
      // 다리
      const k = x === 'L' ? 'l' : 'r'; fk('ul' + x); tgt(To, g(k + 'x'), g(k + 'y'), g(k + 'z')); const yw = g(k + 'w'), pt = g(k + 'p'); WQ['ft' + x].copy(Bq).multiply(E(yw, pt, 0)); v5.set(0, ankle * 0.98, 0).applyQuaternion(qB.copy(Bq).multiply(E(yw, pt * 0.35, 0))); To.add(v5); if (pt > 0) To.y += Math.sin(pt * RAD) * 0.11 * S;
      const kk = k === 'r' ? 1 : 0; pl.set(Math.sin(yw * RAD * 0.7) + g('kx') * kk, 0.15 + g('kz') * kk, Math.cos(yw * RAD * 0.7)).applyQuaternion(Bq); ik(WP['ul' + x], To, M.L1, M.L2, pl, d1, d2); v4.copy(v2); fz(d1, nr.crossVectors(d1, v4), WQ['ul' + x]).multiply(M.Qa); fk('ll' + x); fz(d2, nr.crossVectors(d2, v4), WQ['ll' + x]).multiply(M.Qb); fk('ft' + x); WQ['to' + x].copy(WQ['ft' + x]).multiply(E(0, pt > 0 ? -Math.min(pt, 50) * 0.8 : 0, 0));
    }
    for (const n of meta.joints) { const c0 = n[0] === 'f' && (n[1] === '1' || n[1] === '2') || n[0] === 't' && (n[1] === '1' || n[1] === '2'); if (!c0) setW(n); }
  }
  const lost = {};
  function sever(j) { lost[j] = 1; J[j].scale.setScalar(0.0001); }
  function restore(j) { delete lost[j]; J[j].scale.setScalar(1); }
  const cur = vec(o.pose || {}); solve(cur); root.updateMatrixWorld(true);
  return { p, root, bones, J, WP, WQ, RP, S, cur, solve, mat, glow, meshes, sever, restore, lost, skel, limb,
    to(P, k, dt) { const u = 1 - Math.exp(-k * dt); mixV(cur, cur, P, u); }, apply(o) { solve(o || cur); },
    at(n, v) { v.copy(WP[n]); return root.localToWorld(v); }, dispose() { mat.dispose(); glow.dispose(); skel.dispose(); } };
}
