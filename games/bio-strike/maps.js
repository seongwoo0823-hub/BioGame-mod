/* 바이오 스트라이크 전장: 공용 그릇(World)과 불러오기(MAPLIB).
   전장마다 maps/<id>.js 가 MAPBUILD.<id> 를 채운다. 모양·빛은 tools/bio-strike/maps/ 의 파이썬과 언리얼에서 만든다 */
'use strict';
class World {
  constructor(id) {
    this.id = id; this.group = new THREE.Group(); this.S = 36; this.bossPos = new THREE.Vector3(0, 0, 0); this.zone = null; this.rain = false; this.sky = null;
    this.boxes = []; this.ramps = []; this.spawns = []; this.mspawns = []; this.pickSpots = []; this.anim = []; this.props = []; this.pads = []; this.mists = []; this.stations = []; this.zips = []; this.areas = []; this.owned = [];
  }
  add(o) { this.group.add(o); return o; }
  // 충돌 상자: 가운데 x,z 와 바닥 y, 크기 w,h,d
  col(x, y, z, w, h, d) { const b = { minx: x - w / 2, maxx: x + w / 2, miny: y, maxy: y + h, minz: z - d / 2, maxz: z + d / 2 }; this.boxes.push(b); return b; }
  // 바깥 테두리
  bound(h) { const S = this.S, L = S * 2 + 6, y = (this.floorY || 0) - 1; this.col(0, y, -S - 1.5, L, h, 3); this.col(0, y, S + 1.5, L, h, 3); this.col(-S - 1.5, y, 0, 3, h, L); this.col(S + 1.5, y, 0, 3, h, L); }
  // 부서지는 것
  prop(kind, obj, boxes, cx, cy, cz, r, hp, extra) { const p = Object.assign({ id: this.props.length, kind, obj, boxes, c: new THREE.Vector3(cx, cy, cz), r, hp, maxHp: hp, alive: true, rT: 0 }, extra || {}); this.props.push(p); return p; }
  dyn(obj, fn) { this.add(obj); if (fn) this.anim.push(fn); return obj; }
  dispose() { this.group.traverse(o => { if (o.isMesh && o.geometry) o.geometry.dispose(); }); }
}
const MAPBUILD = {};

/* 타일 무늬
   타일 재질은 모두 한 장의 배열 무늬에 담아 24m 칸마다 한 번에 그림. 꼭짓점 색 = 색배수(제곱근) + 층 번호 */
const MAPLIB = (() => {
  const B = 'bio-strike/', LUM = 'vec3( .2126, .7152, .0722 )', qi = () => GFX.qi();
  const json = u => fetch(u).then(r => { if (!r.ok) throw new Error(u); return r.json(); });
  let gl = null; const glb = u => { if (!gl) { gl = new THREE.GLTFLoader(); gl.setMeshoptDecoder(THREE.MeshoptDecoder); } return gl.loadAsync(u); };
  /* 타일 무늬 배열 */
  async function pixels(url, n, d, off) {
    const r = await fetch(url); if (!r.ok) throw new Error(url); const b = await createImageBitmap(await r.blob(), { resizeWidth: n, resizeHeight: n, resizeQuality: 'high', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(b, 0, 0); b.close(); d.set(x.getImageData(0, 0, n, n).data, off);
  }
  async function arrays(tex) {
    const k = tex.length || 1, one = async (suf, n, srgb, fill) => { const d = new Uint8Array(n * n * 4 * k); await Promise.all(tex.map((t, i) => pixels(B + t.file + suf, n, d, n * n * 4 * i).catch(e => { console.error(e); for (let j = n * n * 4 * i; j < n * n * 4 * (i + 1); j += 4) d.set(fill, j); }))); const t = new THREE.DataArrayTexture(d, n, n, k); t.format = THREE.RGBAFormat; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = [2, 4, 8][qi()]; t.needsUpdate = true; return t; };
    const [c, n] = await Promise.all([one('_c.webp', qi() === 2 ? 1024 : 512, true, [128, 128, 128, 255]), qi() ? one('_n.webp', 512, false, [128, 128, 255, 255]) : null]); return { c, n };
  }
  const TV = 'attribute vec4 aTint; varying vec3 vTint;', TVB = 'vTint = aTint.rgb * aTint.rgb * 4.;';
  // 같은 자리에 겹친 면은 정해 둔 순서(aTint.a 의 32 이상 자리, tools/bio-strike/maps/flat.py)만큼 깊이를 앞으로 당겨 깜빡이지 않게 함
  const ZBIAS = add => `#include <project_vertex>\n gl_Position.z -= ${add || 'floor( aTint.a * 255. / 32. + .001 )'} * ( 1.6e-6 * gl_Position.w - projectionMatrix[ 3 ][ 2 ] * 1.5e-4 / max( gl_Position.w, .05 ) );`; // 멀리서는 깊이 눈금만큼, 가까이서는 .15mm 만큼
  // 구운 빛에 작은 요철의 그늘을 더함: 그 자리에서 밝은 쪽(탐침)을 보고 세기를 바꿈
  // uLift: 아주 어두운 구석에만 조금 더하는 빛(잎은 빛이 비쳐 나오므로 더 밝게). 밝은 곳은 바뀌지 않음
  const BUMP = s => s.replace('#include <common>', '#include <common>\nuniform float uLift;').replace('bsE = texture2D( lightMap, vLightMapUv ).rgb * lightMapIntensity;', `bsE = texture2D( lightMap, vLightMapUv ).rgb * lightMapIntensity;
   if ( uLift > 0. ) bsE += uLift * PI * vec3( .94, 1., 1.05 ) / ( 1. + dot( bsE, ${LUM} ) / ( uLift * PI ) );
   #if BSQ > 0
   { vec3 gn = transformNormalByInverseViewMatrix( nonPerturbedNormal, viewMatrix ), b = texture( bsVB, ( vWP + gn * .3 - bsVMin ) * bsVInv ).xyz; bsE *= clamp( ( 1.25 + dot( b, bsN ) ) / ( 1.25 + dot( b, gn ) ), .45, 1.5 ); }
   #endif
`);
  function tileMat(T, tex, lift) {
    const n = Math.max(1, tex.length), P = [], M = []; for (let i = 0; i < n; i++) { const t = tex[i] || { rough: [.8, 0], mean: [.5, .5, .5] }; P.push(new THREE.Vector4(t.rough[0], t.rough[1], t.metal || 0, t.wet || 0)); M.push(new THREE.Vector3(...t.mean)); }
    return GFX.patch(new THREE.MeshStandardMaterial({ roughness: 1 }), { wet: true, key: 'tile' + n + (T.n ? 'n' : ''), shader: s => {
      s.uniforms.uLift = { value: lift || 0 }; s.uniforms.tA = { value: T.c }; s.uniforms.tN = { value: T.n }; s.uniforms.tP = { value: P }; s.uniforms.tM = { value: M };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + TV + ' varying vec2 vTUv; flat varying float vLay;').replace('#include <begin_vertex>', '#include <begin_vertex>\n' + TVB + ' vTUv = uv * 16.; vLay = mod( floor( aTint.a * 255. + .5 ), 32. );').replace('#include <project_vertex>', ZBIAS());
      s.fragmentShader = BUMP(s.fragmentShader).replace('#include <common>', `#include <common>\nuniform highp sampler2DArray tA;${T.n ? ' uniform highp sampler2DArray tN;' : ''} uniform vec4 tP[ ${n} ]; uniform vec3 tM[ ${n} ]; varying vec3 vTint; varying vec2 vTUv; flat varying float vLay;`)
        .replace('#include <map_fragment>', `int li = int( vLay + .5 ); vec3 tc = vec3( vTUv, vLay ); vec3 tx = texture( tA, tc ).rgb; vec4 tp = tP[ li ]; float ml = dot( tM[ li ], ${LUM} ), tl = dot( tx, ${LUM} ) / ml;
 #if BSQ > 0
  tx *= mix( 1., clamp( dot( texture( tA, vec3( vTUv.yx * .137 + .31, vLay ) ).rgb, ${LUM} ) / ml, .55, 1.6 ), .32 );
 #endif
 #if BSQ > 0
  tx *= mix( 1., clamp( dot( texture( tA, vec3( ( vWP.x + vWP.z ) * .19, vWP.y * .011 + .4, vLay ) ).rgb, ${LUM} ) / ml, .5, 1.25 ), .5 * smoothstep( .6, .3, abs( normalize( cross( dFdx( vWP ), dFdy( vWP ) ) ).y ) ) );
 #endif
 diffuseColor.rgb *= tx * vTint;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp( tp.x + tp.y * ( tl - 1. ), .06, 1. );').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = tp.z;').replace('w = bsP.y;', 'w = bsP.y * tp.w;')
        .replace('#include <normal_fragment_maps>', T.n ? `{ vec3 mn = texture( tN, tc ).xyz * 2. - 1., q0 = dFdx( - vViewPosition ), q1 = dFdy( - vViewPosition ), N = normal, a = cross( q1, N ), b = cross( N, q0 ); vec2 s0 = dFdx( vTUv ), s1 = dFdy( vTUv ); vec3 tt = a * s0.x + b * s1.x, bb = a * s0.y + b * s1.y; float dt = max( dot( tt, tt ), dot( bb, bb ) ), sc = dt == 0. ? 0. : inversesqrt( dt ); normal = normalize( tt * ( mn.x * sc ) - bb * ( mn.y * sc ) + N * mn.z ); }` : '');
    } });
  }
  /* 그림판을 쓰는 것·유리·잎 */
  function pieceMat(kind, atlas, lift) {
    const o = { prop: { map: atlas, roughness: .72 }, gloss: { map: atlas, roughness: .2, envMapIntensity: .6 }, cut: { map: atlas, roughness: .85, alphaTest: .42, side: THREE.DoubleSide }, decal: { map: atlas, roughness: .8, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, glass: { roughness: .05, metalness: 0, transparent: true, opacity: .24, depthWrite: false, side: THREE.DoubleSide } }[kind];
    return GFX.patch(new THREE.MeshStandardMaterial(o), { wet: kind === 'prop', key: 'pc' + kind, shader: s => {
      s.uniforms.uT = GFX.sky.time; s.uniforms.uLift = { value: ( lift || 0 ) * ( kind === 'cut' ? 4 : 1 ) }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + TV + ' uniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\n' + TVB).replace('#include <project_vertex>', (kind === 'cut' ? '{ vec3 w = ( modelMatrix * vec4( transformed, 1. ) ).xyz; float t = uT * 1.7 + w.x * .35 + w.z * .27, k = aTint.a * .12 / length( modelMatrix[ 0 ].xyz ); transformed.x += ( sin( t ) + .4 * sin( t * 2.7 ) ) * k * .7; transformed.z += cos( t * .8 ) * k * .5; }\n' : '') + (kind === 'prop' || kind === 'gloss' ? ZBIAS() : kind === 'decal' ? ZBIAS('9.') : '#include <project_vertex>'));
      s.fragmentShader = BUMP(s.fragmentShader).replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>' + (kind === 'cut' ? '\n normal = normalize( vNormal ); nonPerturbedNormal = normal;' : '')).replace('#include <common>', '#include <common>\nvarying vec3 vTint;').replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb *= vTint;').replace('w = bsP.y;', 'w = bsP.y * .5;');
      if (kind === 'glass') s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float fr = pow( 1. - abs( dot( normal, normalize( vViewPosition ) ) ), 4. ); diffuseColor.a = clamp( diffuseColor.a + fr * .6, 0., .92 );\n#include <opaque_fragment>');
    } });
  }
  function emitMat(k) { const m = new THREE.MeshBasicMaterial(); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + TV).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + TVB); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTint;').replace('#include <map_fragment>', `diffuseColor.rgb *= vTint * ${k.toFixed(2)};`); }; m.customProgramCacheKey = () => 'em' + k; return m; }

  /* 전장 하나 만들기. o.setup(W, J, rng) 로 맵마다 더할 수 있음 */
  async function build(W, id, rng, o) {
    const p = B + 'maps/' + id, tx = (u, srgb) => { const t = GFX.texture(u, srgb, { clamp: true, flipY: false }); return t.ready.then(() => t); };
    const J = await json(p + '.json'), low = qi() === 0, lmf = f => tx(p + f + (low ? '_s' : '') + '.webp', true).then(t => { t.channel = 1; return t; }).catch(e => { console.error(e); return null; });
    const [g, atlas, lm, lm2, T] = await Promise.all([glb(p + '.glb'), J.atlas ? tx(p + '_a.webp', true) : null, lmf('_lm'), J.lm2 ? lmf('_lm2') : null, arrays(J.tex)]);
    W.J = J; W.S = J.S; W.env = J.light; W.objs = J.objs; W.amb = J.amb; W.ramps = []; W.owned = [atlas, lm, lm2, T.c, T.n].filter(Boolean);
    if (atlas) { atlas.anisotropy = [2, 4, 8][qi()]; if (low && atlas.image && atlas.image.width > 1024) { atlas.image = await createImageBitmap(atlas.image, { resizeWidth: atlas.image.width / 2, resizeHeight: atlas.image.height / 2, resizeQuality: 'high', imageOrientation: 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); atlas.needsUpdate = true; } }
    /* 재질: 정적인 것(구운 빛)과 움직이는 것(탐침 빛) */
    const mats = { s: {}, d: {} }, mat = (kind, st) => { const M = mats[st ? 's' : 'd']; if (M[kind]) return M[kind]; const m = M[kind] = kind === 'tile' ? tileMat(T, J.tex, J.light.lift) : kind === 'emit' ? emitMat(2.2) : pieceMat(kind, atlas, J.light.lift); if (st && lm && kind !== 'emit') { m.lightMap = lm; m.lightMapIntensity = (J.lmrange || 1.6) * Math.PI; } return m; };
    /* 덩어리 나누기 */
    const parts = new Map(), stat = []; g.scene.updateMatrixWorld(true); const ms = []; g.scene.traverse(n => { if (n.isMesh) ms.push(n); });
    for (const n of ms) { const a = n.geometry, c = a.attributes; a.setAttribute('aTint', c.color); a.deleteAttribute('color'); const [pt, kind, lod, cell] = (n.userData.name || n.name).split('|'), st = pt === 's'; if (!st) a.deleteAttribute('uv1'); a.boundingBox = null; a.computeBoundingSphere();   /* glb 의 최소·최대값은 이미 나눈 값이라 읽개가 또 나눠 거의 0 이 됨: 그대로 두면 문·상자가 화면 가장자리에서 사라짐 */
      const m = new THREE.Mesh(a, mat(kind, st)); m.matrix.copy(n.matrixWorld); m.matrixAutoUpdate = false; m.name = n.name; m.userData = { kind, lod: +lod, noBatch: true }; if (kind === 'glass' || kind === 'decal') m.renderOrder = kind === 'glass' ? 3 : 1;
      if (st) { m.receiveShadow = kind !== 'glass'; m.castShadow = false; m.userData.c = a.boundingSphere.center.clone().applyMatrix4(m.matrix); m.userData.r = a.boundingSphere.radius * m.matrix.getMaxScaleOnAxis(); stat.push(m); W.group.add(m); m.updateMatrixWorld(true); } else { m.receiveShadow = true; m.castShadow = kind !== 'glass' && kind !== 'emit'; (parts.get(pt) || parts.set(pt, []).get(pt)).push(m); } }
    W.stat = stat; W.partNames = [...parts.keys()];
    W.inst = (name, x, y, z, yaw) => { const r = new THREE.Group(); for (const m of parts.get(name) || (console.error('없는 부품', name), [])) { const q = m.clone(); q.matrixAutoUpdate = false; r.add(q); } r.position.set(x || 0, y || 0, z || 0); r.rotation.y = yaw || 0; return r; };
    /* 가까운 것만 자세히: lod 1 은 중간 거리, 2 는 가까이·높은 화질만 */
    const cull = () => { const q = qi(), D = [[1e9, -1e9, -1e9], [1e9, 30, 12], [1e9, 52, 30]][q], c = cam.position; for (const m of stat) { const u = m.userData; if (!u.lod) { if (!q && u.kind === 'prop') m.visible = Math.hypot(u.c.x - c.x, u.c.z - c.z) - u.r < 14; continue; } m.visible = Math.hypot(u.c.x - c.x, u.c.y - c.y, u.c.z - c.z) - u.r < D[Math.min(2, u.lod)]; } }; let ct = 0; if (!qi()) cull(); let px = 1e9, pz = 0; W.anim.push(dt => { ct -= dt; if (ct < 0 || Math.abs(cam.position.x - px) + Math.abs(cam.position.z - pz) > 4) { ct = .2; px = cam.position.x; pz = cam.position.z; cull(); } });
    /* 충돌·자리 */
    for (const b of J.boxes) { const q = W.col(b[0], b[1], b[2], b[3], b[4], b[5]); q.mat = J.surfs[b[6]]; }
    for (const r of J.ramps) { const d = { '+x': 0, '-x': 1, '+z': 2, '-z': 3 }[r[6]]; W.ramps.push({ minx: r[0] - r[3] / 2, maxx: r[0] + r[3] / 2, minz: r[2] - r[5] / 2, maxz: r[2] + r[5] / 2, y0: r[1], y1: r[1] + r[4], dir: d, mat: J.surfs[r[7]] }); }
    if (J.floorY != null) W.floorY = J.floorY; W.bound(34); W.spawns = J.spawns; W.mspawns = J.mspawns; W.pickSpots = J.picks; W.zone = J.zone || null; if (J.boss) W.bossPos = new THREE.Vector3(...J.boss); for (const z of J.zips) W.zips.push({ a: new THREE.Vector3(...z[0]), b: new THREE.Vector3(...z[1]) }); W.areas = J.areas; W.groundMat = J.ground || 'concrete';
    /* 부서지는 것 */
    const many = new Map(); for (const q of J.props) many.set(q.part, (many.get(q.part) || 0) + 1); const inst = [];   // 같은 것이 여럿이면 한 번에 그림
    for (const q of J.props) { const one = many.get(q.part) < 2, ob = one ? W.inst(q.part, ...q.p, q.yaw) : new THREE.Group(); if (!one) { ob.position.set(...q.p); ob.rotation.y = q.yaw || 0; ob.updateMatrix(); inst.push({ part: q.part, ob, on: null }); } W.add(ob); const bx = q.boxes.map(b => { const c = W.col(...b); c.mat = q.mat || { glass: 'glass', crate: 'wood' }[q.kind] || 'metal'; return c; }); W.prop(q.kind, ob, bx, q.p[0], q.p[1] + q.cy, q.p[2], q.r, q.hp, { blue: !!q.blue, s: q.s || .6, mat: q.mat, stay: !!q.stay }); }
    { const by = new Map(), m4 = new THREE.Matrix4(), zero = new THREE.Matrix4().makeScale(0, 0, 0); for (const e of inst) (by.get(e.part) || by.set(e.part, []).get(e.part)).push(e);
      for (const [name, L] of by) for (const m of parts.get(name) || []) { const im = new THREE.InstancedMesh(m.geometry, m.material, L.length); L.forEach((e, i) => { im.setMatrixAt(i, m4.multiplyMatrices(e.ob.matrix, m.matrix)); (e.ms = e.ms || []).push([im, i, m4.clone()]); }); im.userData = { noBatch: true, kind: m.userData.kind }; im.castShadow = m.castShadow; im.receiveShadow = m.receiveShadow; im.renderOrder = m.renderOrder; im.computeBoundingSphere(); W.add(im); }
      if (inst.length) W.anim.push(() => { const far = qi() ? 1e9 : 900, c = cam.position; for (const e of inst) { const see = e.ob.visible && (e.ob.position.x - c.x) ** 2 + (e.ob.position.z - c.z) ** 2 < far; if (see === e.on) continue; e.on = see; for (const [im, i, k] of e.ms) { im.setMatrixAt(i, e.on ? k : zero); im.instanceMatrix.needsUpdate = true; } } }); }
    if (J.props.some(q => q.stay)) W.anim.push(() => { for (const q of W.props) if (q.stay && !q.alive) q.rT = 1e6; });
    /* 장치: 보급함·소독기·유인기 + 문 + 그 밖의 쓸 것. 순서가 곧 번호라 온라인에서도 같음 */
    const st = s => { const S = Object.assign({ id: W.stations.length, cd: 0, t: 0 }, s); W.stations.push(S); return S; };
    for (const q of J.stations) { const ob = W.add(W.inst(q.part, ...q.p, q.yaw)), S = st({ kind: q.kind, x: q.p[0], y: q.p[1], z: q.p[2], rot: q.yaw, obj: ob, name: q.name }); if (q.lamp) { const l = new THREE.Mesh(new THREE.SphereGeometry(.035, 10, 8), new THREE.MeshStandardMaterial({ color: '#111', emissive: '#4fd07a', emissiveIntensity: 2.5, roughness: .3 })); l.position.set(...q.lamp); ob.add(l); S.lamp = l; } if (q.lid && parts.has(q.part + '_lid')) { const l = W.inst(q.part + '_lid', ...q.lid); ob.add(l); S.lid = l; } }
    for (const q of J.doors) door(W, st, q); for (const q of J.uses) USES[q.kind] ? USES[q.kind](W, st, q) : st({ kind: q.kind, x: q.p[0], y: q.p[1], z: q.p[2], name: q.name });
    W.power = on => { if (!lm2) return; for (const k in mats.s) { const m = mats.s[k]; if (m.lightMap) { m.lightMap = on ? lm2 : lm; m.needsUpdate = true; } } };
    const d0 = W.dispose; W.dispose = function () { d0.call(this); for (const t of this.owned) t.dispose(); for (const a of [mats.s, mats.d]) for (const k in a) a[k].dispose(); this.ended = true; };
    if (o && o.setup) await o.setup(W, J, rng); return W;
  }

  /* ---------- 문·셔터 ---------- */
  const bodies = () => { const L = []; if (G.player && G.player.alive) L.push(G.player.pos); for (const m of G.monsters) if (m.alive) L.push(m.foot); if (G.arena) for (const P of G.arena.players.values()) if (P.alive) L.push(P.pos); return L; };
  const clear = b => bodies().every(p => p.x + .5 < b.minx || p.x - .5 > b.maxx || p.z + .5 < b.minz || p.z - .5 > b.maxz || p.y > b.maxy || p.y + 1.8 < b.miny);
  function door(W, st, q) {
    const ob = W.add(W.inst(q.part, ...q.p, q.yaw)), c = Math.cos(q.yaw), s = Math.sin(q.yaw), sw = q.kind === 'swing', dir = q.dir || 1, ang = (q.ang || 1.62) * dir;
    const mk = (a, w, y, h) => { const x1 = q.p[0] + Math.cos(a) * w, z1 = q.p[2] - Math.sin(a) * w, t = q.t / 2 + .01; return { minx: Math.min(q.p[0], x1) - t * Math.abs(Math.sin(a)) - .005, maxx: Math.max(q.p[0], x1) + t * Math.abs(Math.sin(a)) + .005, miny: y, maxy: y + h, minz: Math.min(q.p[2], z1) - t * Math.abs(Math.cos(a)) - .005, maxz: Math.max(q.p[2], z1) + t * Math.abs(Math.cos(a)) + .005, mat: q.surf || 'metal', door: true }; };
    const shut = mk(q.yaw, q.w, q.p[1], q.h), open = sw ? mk(q.yaw + Math.PI / 2 * dir, q.w, q.p[1], q.h) : null, D = { on: q.open ? 1 : 0, k: q.open ? 1 : 0, box: null, want: undefined, obj: ob };
    // 열린 문짝의 충돌 상자는 경첩 쪽 벽으로 비켜 둠: 문 너비(1m)를 그대로 써야 덩치 큰 감염체(0.96m)가 끼지 않음
    if (open) { const k = q.t / 2 + .02, x = -c * k, z = s * k; open.minx += x; open.maxx += x; open.minz += z; open.maxz += z; open.door = false; }   // 열린 문짝은 길찾기도 돌아가게 함(닫힌 문은 밀고 들어오므로 길로 침)
    const pose = () => { const k = D.k * D.k * (3 - 2 * D.k); if (sw) { const o = Math.sin(Math.abs(ang) * k) * (q.t / 2 + .003); ob.rotation.y = q.yaw + ang * k; ob.position.x = q.p[0] + c * o; ob.position.z = q.p[2] - s * o; }   /* 문짝 두께만큼 문틀에서 비켜 돎 */ else if (q.kind === 'slide') { ob.position.x = q.p[0] + c * q.w * .94 * k * dir; ob.position.z = q.p[2] - s * q.w * .94 * k * dir; } else { const h = 1 - k * .9; ob.scale.y = h; ob.position.y = q.p[1] + q.h * (1 - h); } };
    const swap = b => { if (D.box === b) return true; if (b && !clear(b)) return false; const B = W.boxes, i = D.box ? B.indexOf(D.box) : -1; if (i >= 0) B.splice(i, 1); if (b) B.push(b); const was = D.box; D.box = b; W.boxV = (W.boxV || 0) + 1; if (open && (b === open || was === open) && G.nav && G.nav.W === W) G.nav.redo([open]); return true; };
    D.set = v => { if (D.on === v) return; D.on = v; if (v) swap(null); SFX.play(q.kind === 'shutter' ? 'shutter' : v ? 'door_open' : 'door_close', 1, new V3(q.p[0], q.p[1] + 1, q.p[2])); };
    const mx = q.p[0] + c * q.w / 2, mz = q.p[2] - s * q.w / 2, S = st({ kind: q.kind === 'shutter' ? 'shutter' : 'door', x: mx, y: q.p[1], z: mz, obj: ob, name: q.name + ' 열고 닫기', cdT: q.kind === 'shutter' ? 2 : .8, use: () => D.set(D.on ? 0 : 1), door: D }); pose(); let first = true, near = rndT();
    W.anim.push(dt => { if (first) { first = false; D.box = null; } const tg = D.on; if (D.k !== tg) { D.k = tg > D.k ? Math.min(1, D.k + dt / (q.kind === 'shutter' ? 1.6 : .55)) : Math.max(0, D.k - dt / (q.kind === 'shutter' ? 1.6 : .55)); pose(); } swap(D.on ? (D.k === 1 ? open : null) : D.k < .5 ? shut : D.box);
      // 감염체와 봇은 닫힌 문을 밀고 들어옴
      near -= dt; if (near < 0) { near = .25; if (!D.on && !(G.arena && G.arena.net === 'guest')) { const hit = p => Math.abs(p.y - q.p[1]) < 1.2 && Math.hypot(p.x - mx, p.z - mz) < q.w / 2 + .75; let h = false; for (const m of G.monsters) if (m.alive && hit(m.foot)) h = true; if (G.arena) for (const P of G.arena.players.values()) if (P.ctrl === 'bot' && P.alive && hit(P.pos)) h = true; if (h) { S.cd = 0; G.arena ? useStation(S, 'bot') : D.set(1); } } } });
    return S;
  }
  const rndT = () => Math.random() * .25;
  /* ---------- 그 밖의 쓸 것 ---------- */
  const pull = (S, R, dt) => { for (const m of G.monsters) { if (!m.alive || m.type === 'boss') continue; const dx = S.x - m.foot.x, dz = S.z - m.foot.z, L = Math.hypot(dx, dz); if (L < R && L > 1.4) { m.vel.x += dx / L * 20 * dt; m.vel.z += dz / L * 20 * dt; } } };
  const USES = {
    // 밸브: 뜨거운 김이 뿜어 나와 가까운 감염체를 막음. at=[[x,y,z,dx,dy,dz]...]
    valve(W, st, q) { const wh = q.part ? W.add(W.inst(q.part, ...q.p, q.yaw)) : null; let t = 0, n = 0; const S = st({ kind: 'valve', x: q.p[0], y: q.p[1] - (q.up || 1), z: q.p[2], name: q.name, cdT: 18, use: () => { t = 7; for (const a of q.at) { const c = new V3(a[0], a[1], a[2]); FX.emitter({ type: 'steam', pos: c, scale: 1.3, dir: [a[3] * 4, a[4] * 4, a[5] * 4], life: 7 }); SFX.play('steam', 1, c); } } }); W.anim.push(dt => { if (t <= 0) return; t -= dt; if (wh) wh.rotation.z += dt * (t > 5.5 ? 5 : 0); n -= dt; if (n > 0) return; n = .3; for (const a of q.at) { const x = a[0] + a[3] * 1.2, z = a[2] + a[5] * 1.2; for (const m of G.monsters.slice()) if (m.alive && Math.hypot(m.foot.x - x, m.foot.z - z) < 2.6) damageMonster(m, 14, false, m.c, 'burn'); const p = G.player; if (!G.arena && p && p.alive && Math.hypot(p.pos.x - x, p.pos.z - z) < 1.3) hurtPlayer(3, p.pos, true); } }); },
    // 자동차 경보·방송: 소리로 감염체를 끌어모음
    alarm(W, st, q) { let t = 0, b = 0; const ls = (q.lights || []).map(l => { const m = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff9a2a' })); m.position.set(...l); m.visible = false; return W.add(m); }); const S = st({ kind: 'alarm', x: q.p[0], y: q.p[1], z: q.p[2], name: q.name, cdT: 35, use: () => { t = 9; centerMsg('', '큰 소리에 감염체가 몰려듭니다', 1.8); } }); W.anim.push(dt => { if (t <= 0) return; t -= dt; b -= dt; if (b < 0) { b = .55; SFX.play(q.snd || 'alarm', .9, new V3(S.x, S.y + 1, S.z)); } const on = t > 0 && b > .28; for (const l of ls) l.visible = on; if (!G.arena) pull(S, 16, dt); }); },
    // 전원: 구운 빛 그림을 켜진 것으로 바꾸고 빛나는 부품을 보임
    power(W, st, q) { const on = (q.show || []).map(n => { const r = W.add(W.inst(n)); r.visible = false; return r; }); let v = false; st({ kind: 'gen', x: q.p[0], y: q.p[1], z: q.p[2], name: q.name, cdT: 3, use: () => { v = !v; W.power(v); for (const r of on) r.visible = v; } }); }
  };
  return { build, USES, arrays, tileMat, pieceMat };
})();
/* maps/<id>.js 에서: MAPBUILD.<id> = (W, rng) => buildMap(W, '<id>', rng, { setup(W, J, rng) {...} }); */
const buildMap = (W, id, rng, o) => MAPLIB.build(W, id, rng, o);
