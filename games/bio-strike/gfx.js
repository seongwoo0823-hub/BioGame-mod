/* 바이오 스트라이크 그리기 바탕 (three r187)
   GFX.load(url) · GFX.tex(이름) · GFX.mat({...}) · GFX.probe(pos,out) · GFX.q · GFX.onQuality(fn) · GFX.patch(재질)
   빛의 단위: 1 = 흐린 하늘 아래 흰 종이의 밝기. 구운 빛 그림(lm)은 sRGB webp 로, 값 1.0 = range 배.
   재질 셰이더: 구운 빛(UV2) + 빛 탐침 부피(움직이는 것) + 해 그림자 + 하늘 반사 + 젖음 + 높이 안개 */
const GFX = (() => {
  'use strict';
  const C = THREE.ShaderChunk, PI = Math.PI;
  const set = () => typeof SET !== 'undefined' ? SET : (window.BS_SET || (window.BS_SET = { q: 'high' }));
  /* ---------- 모든 재질이 함께 쓰는 값 ---------- */
  const fogP = new Float32Array([.012, .07, 0, .5]), fogS = new Float32Array([0, .5, -1, 0]), fogC = new Float32Array([1, .95, .85, 0]), post = new Float32Array([0, 1, 1, .1]);
  for (const k in THREE.ShaderLib) { const u = THREE.ShaderLib[k].uniforms; if (u && u.fogColor) { u.bsFogP = { value: fogP }; u.bsFogS = { value: fogS }; u.bsFogC = { value: fogC }; } }
  C.fog_pars_vertex = '#ifdef USE_FOG\n varying vec3 vFogW;\n#endif';
  C.fog_vertex = '#ifdef USE_FOG\n vFogW = mvPosition.xyz * mat3( viewMatrix );\n#endif';
  C.fog_pars_fragment = `#ifdef USE_FOG
 uniform vec3 fogColor; varying vec3 vFogW; uniform vec4 bsFogP, bsFogS, bsFogC;
 vec4 bsFog( vec3 w ) { float d = length( w ), k = bsFogP.y, t = w.y * k;
  float f = bsFogP.x * exp( - clamp( cameraPosition.y - bsFogP.z, 0., 60. ) * k ) * d * d / ( d + 14. ) * ( abs( t ) > .001 ? ( 1. - exp( - t ) ) / t : 1. );
  float s = pow( max( dot( w / max( d, .001 ), bsFogS.xyz ), 0. ), 6. ) * bsFogP.w;
  return vec4( mix( fogColor, bsFogC.rgb, s ), 1. - exp( - f ) ); }
#endif`;
  C.fog_fragment = '';   // 안개는 색 변환 앞에서(opaque_fragment) 섞음
  C.opaque_fragment += '\n#ifdef USE_FOG\n { vec4 bf = bsFog( vFogW ); gl_FragColor.rgb = mix( gl_FragColor.rgb, bf.rgb, bf.a ); }\n#endif\n';
  /* 색 변환: ACES + 살짝 바랜 색. 후처리와 낮은 화질이 같은 식을 씀 */
  const TONE = `vec3 bsGrade( vec3 c ) { float l = dot( c, vec3( .2126, .7152, .0722 ) ); c = mix( vec3( l ), c, .86 ); c = mix( c, c * vec3( .955, 1.0, 1.035 ), 1. - smoothstep( 0., .45, l ) ); c *= 1. + .9 * exp( -l * 16. ); c = sqrt( clamp( c, 0., 1. ) ); c = mix( c, c * c * ( 3. - 2. * c ), .2 ); return c * c; }`;
  C.tonemapping_pars_fragment = C.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', TONE + ' vec3 CustomToneMapping( vec3 color ) { return bsGrade( ACESFilmicToneMapping( color ) ); }');

  /* ---------- 빛 탐침 부피: A = 평균 빛 rgb + 해가 드는 정도, B = 밝은 쪽 방향 ---------- */
  const H = THREE.DataUtils.toHalfFloat, one = H(1), zero = H(0);
  const vtex = (d, n) => { const t = new THREE.Data3DTexture(d, n[0], n[1], n[2]); t.format = THREE.RGBAFormat; t.type = THREE.HalfFloatType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
  const U = { bsVA: { value: null }, bsVB: { value: null }, bsVMin: { value: new THREE.Vector3() }, bsVInv: { value: new THREE.Vector3(1, 1, 1) }, bsP: { value: new THREE.Vector4(0, 0, 1, .5) }, bsSunK: { value: new THREE.Vector4(.5, .9, .62, 1) }, bsAdd: { value: new THREE.Vector3() } };
  let vol = null;
  /* A: Float32Array(n*4) 선형, B: Float32Array(n*4) -1~1 */
  function setVolume(v) {
    vol = v; for (const k of ['bsVA', 'bsVB']) if (U[k].value) U[k].value.dispose(); const c = v.A.length, a = new Uint16Array(c), b = new Uint16Array(c); for (let i = 0; i < c; i++) { a[i] = H(v.A[i]); b[i] = H(v.B[i]); }
    U.bsVA.value = vtex(a, v.n); U.bsVB.value = vtex(b, v.n); const s = v.step; U.bsVMin.value.set(v.min[0] - s[0] / 2, v.min[1] - s[1] / 2, v.min[2] - s[2] / 2); U.bsVInv.value.set(1 / (s[0] * v.n[0]), 1 / (s[1] * v.n[1]), 1 / (s[2] * v.n[2]));
    let m = 0, k = 0; for (let i = 0; i < c; i += 4) { const l = v.A[i] * .2126 + v.A[i + 1] * .7152 + v.A[i + 2] * .0722; if (l > .05) { m += l; k++; } } v.avg = k ? m / k : 1; U.bsP.value.z = Math.max(.15, v.avg);
  }
  const flat = (r, g, b) => setVolume({ n: [1, 1, 1], min: [0, 0, 0], step: [200, 50, 200], A: new Float32Array([r, g, b, 1]), B: new Float32Array([0, .45, 0, 0]) });
  /* 그 자리의 빛: out = {r,g,b,sun,dx,dy,dz} */
  function probe(p, out) {
    out = out || {}; const v = vol, n = v.n, s = v.step, f = [0, 0, 0], i0 = [0, 0, 0], q = [p.x, p.y, p.z]; for (let k = 0; k < 3; k++) { const x = Math.min(n[k] - 1, Math.max(0, (q[k] - v.min[k]) / s[k])); i0[k] = Math.min(Math.floor(x), Math.max(0, n[k] - 2)); f[k] = x - i0[k]; }
    const R = [0, 0, 0, 0, 0, 0, 0]; for (let c = 0; c < 8; c++) { const a = c & 1, b = c >> 1 & 1, d = c >> 2, w = (a ? f[0] : 1 - f[0]) * (b ? f[1] : 1 - f[1]) * (d ? f[2] : 1 - f[2]); if (!w) continue; const j = ((i0[2] + d) * n[1] + i0[1] + b) * n[0] + i0[0] + a; for (let k = 0; k < 4; k++) R[k] += v.A[j * 4 + k] * w; for (let k = 0; k < 3; k++) R[4 + k] += v.B[j * 4 + k] * w; }
    out.r = R[0]; out.g = R[1]; out.b = R[2]; out.sun = R[3]; out.dx = R[4]; out.dy = R[5]; out.dz = R[6]; out.l = R[0] * .2126 + R[1] * .7152 + R[2] * .0722; return out;
  }
  /* 파일 <맵>_probe.bin: [길이 u32][json {n,min,step,range}][A rgba8 (제곱근)][B rgba8] */
  async function loadVolume(url) {
    const r = await fetch(url); if (!r.ok) throw new Error(url); const b = await r.arrayBuffer(), L = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, L))), c = h.n[0] * h.n[1] * h.n[2] * 4, a = new Uint8Array(b, 4 + L, c), e = new Uint8Array(b, 4 + L + c, c), A = new Float32Array(c), B = new Float32Array(c);
    for (let i = 0; i < c; i++) { const v = a[i] / 255; A[i] = (i & 3) === 3 ? v : v * v * h.range; B[i] = e[i] / 127.5 - 1; } setVolume({ n: h.n, min: h.min, step: h.step, A, B }); return vol;
  }
  /* 구운 탐침이 없을 때: 충돌 상자로 하늘이 얼마나 보이는지 재서 대신함 */
  function volumeFromBoxes(boxes, S, L) {
    const st = 2.6, nx = Math.ceil(S * 2 / st) + 1, ny = 5, n = [nx, ny, nx], min = [-S, .5, -S], step = [S * 2 / (nx - 1), 1.9, S * 2 / (nx - 1)], c = nx * ny * nx * 4, A = new Float32Array(c), B = new Float32Array(c), sun = L.sun, D = [];
    for (let i = 0; i < 20; i++) { const y = 1 - (i + .5) / 20 * 1.7, a = i * 2.39996, r = Math.sqrt(Math.max(0, 1 - y * y)); D.push([Math.cos(a) * r, y, Math.sin(a) * r]); }
    const hit = (ox, oy, oz, d, mx) => { const ix = 1 / (d[0] || 1e-9), iy = 1 / (d[1] || 1e-9), iz = 1 / (d[2] || 1e-9); for (const b of near) { let a = (b.minx - ox) * ix, e = (b.maxx - ox) * ix, t0 = a < e ? a : e, t1 = a < e ? e : a; a = (b.miny - oy) * iy; e = (b.maxy - oy) * iy; t0 = Math.max(t0, a < e ? a : e); t1 = Math.min(t1, a < e ? e : a); a = (b.minz - oz) * iz; e = (b.maxz - oz) * iz; t0 = Math.max(t0, a < e ? a : e); t1 = Math.min(t1, a < e ? e : a); if (t1 > 0 && t0 < t1 && t0 < mx) return t0 <= 0 ? -1 : 1; } return 0; };
    let near = boxes; const sky = L.skyCol || [.8, .9, 1], gnd = .16;
    for (let z = 0; z < nx; z++) for (let x = 0; x < nx; x++) { const wx = min[0] + x * step[0], wz = min[2] + z * step[2]; near = boxes.filter(b => b.minx < wx + 16 && b.maxx > wx - 16 && b.minz < wz + 16 && b.maxz > wz - 16); for (let y = 0; y < ny; y++) {
      const wy = min[1] + y * step[1], j = ((z * ny + y) * nx + x) * 4; let m = 0, bx = 0, by = 0, bz = 0, inside = 0; for (const d of D) { const h = hit(wx, wy, wz, d, 15); if (h < 0) inside++; const l = h ? gnd : d[1] < 0 ? .22 : .8 + d[1] * .35; m += l; bx += d[0] * l; by += d[1] * l; bz += d[2] * l; }
      m /= 20; const k = 2 / 20 / m; A[j] = m * sky[0]; A[j + 1] = m * sky[1]; A[j + 2] = m * sky[2]; A[j + 3] = hit(wx, wy, wz, sun, 60) ? 0 : 1; B[j] = bx * k; B[j + 1] = by * k; B[j + 2] = bz * k; if (inside > 9) A[j + 3] = -1; } }
    for (let p = 0; p < 2; p++) for (let i = 0; i < c; i += 4) if (A[i + 3] < 0) for (const o of [4, -4, nx * 4, -nx * 4, nx * ny * 4, -nx * ny * 4]) if (A[i + o + 3] >= 0) { for (let k = 0; k < 4; k++) { A[i + k] = A[i + o + k]; B[i + k] = B[i + o + k]; } break; }
    for (let i = 3; i < c; i += 4) if (A[i] < 0) A[i] = 0; setVolume({ n, min, step, A, B });
  }

  /* ---------- 재질 셰이더 ---------- */
  const LUM = 'vec3( .2126, .7152, .0722 )';
  const LB = C.lights_fragment_begin.replace(/#if \( NUM_HEMI_LIGHTS > 0 \)[\s\S]*?#endif/, '').replace(/#if \( NUM_DIR_LIGHTS > 0 \) && defined\( RE_Direct \)[\s\S]*?#pragma unroll_loop_end\s*#endif/, `
 vec3 bsN = transformNormalByInverseViewMatrix( geometryNormal, viewMatrix ), bsE; float bsSun = 1., bsSh = 1.;
 #ifdef USE_LIGHTMAP
  bsE = texture2D( lightMap, vLightMapUv ).rgb * lightMapIntensity; bsSun = smoothstep( bsSunK.x, bsSunK.y, dot( bsE, ${LUM} ) * RECIPROCAL_PI );
 #else
  { vec3 q = ( vWP + bsN * .22 - bsVMin ) * bsVInv; vec4 a = texture( bsVA, q ); vec3 b = texture( bsVB, q ).xyz; bsSun = a.a; bsE = PI * a.rgb * max( .1, 1. + dot( b, bsN ) ); }
 #endif
 { float f = PI * bsP.z * .065; bsE = max( bsE, vec3( f ) ); }
 #if NUM_DIR_LIGHTS > 0
 { DirectionalLight dl = directionalLights[ 0 ]; getDirectionalLightInfo( dl, directLight );
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
   DirectionalLightShadow ds = directionalLightShadows[ 0 ];
   bsSh = receiveShadow ? getShadow( directionalShadowMap[ 0 ], ds.shadowMapSize, ds.shadowIntensity, ds.shadowBias, ds.shadowRadius, vDirectionalShadowCoord[ 0 ] ) : 1.;
  #endif
  directLight.color *= bsSh * bsSun;
  #ifdef USE_LIGHTMAP
   bsE *= mix( 1., mix( .72, bsSunK.z, bsSun ), 1. - bsSh );
   #if BSQ > 0
    vec3 dd = reflectedLight.directDiffuse; RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight ); reflectedLight.directDiffuse = dd;
   #endif
  #else
   RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
  #endif
 }
 #endif`);
  const LM = `
 irradiance += bsE + bsAdd;
 #if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
 { float lo = dot( bsE, ${LUM} ) * RECIPROCAL_PI; vec3 r = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness ) * clamp( lo / bsP.z * 1.15, 0., 1.5 );
  radiance += mix( r, bsE * RECIPROCAL_PI, smoothstep( .45, 1., material.roughness ) * .7 ); }
 #endif`;
  const WET = `
 #ifdef BS_WET
 { vec3 gn = transformNormalByInverseViewMatrix( nonPerturbedNormal, viewMatrix ); float up = smoothstep( .7, .97, gn.y ), w = bsP.y;
  #ifdef USE_LIGHTMAP
   w *= smoothstep( .16, .42, dot( texture2D( lightMap, vLightMapUv ).rgb * lightMapIntensity, ${LUM} ) * RECIPROCAL_PI / bsP.z );
  #endif
  float n = bsNoise( vWP.xz * .42 ) * .65 + bsNoise( vWP.xz * 1.7 + 7. ) * .35, pud = up * smoothstep( .6, .7, n ) * w; w *= .35 + .65 * up;
  roughnessFactor = mix( roughnessFactor * mix( 1., .58, w ), .05, pud ); diffuseColor.rgb *= mix( 1., .66, w ); normal = normalize( mix( normal, nonPerturbedNormal, pud * .92 ) ); }
 #endif\n`;
  const qi = () => ({ low: 0, mid: 1, high: 2 })[set().q] ?? 1;
  const live = new Set();
  function patch(m, o) {
    if (!m || m.userData.bsP || !(m.isMeshStandardMaterial)) return m; o = o || {}; const f = m.userData.bsP = { wet: !!(o.wet || m.userData.wet), nm: m.normalMap, keep: !!o.keepNormal }, prev = o.shader; live.add(m); m.addEventListener('dispose', () => live.delete(m));
    m.onBeforeCompile = s => {
      for (const k in U) s.uniforms[k] = U[k]; const tag = `#define BSQ ${qi()}\n${f.wet ? '#define BS_WET\n' : ''}`;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <fog_vertex>', `#include <fog_vertex>
 { vec4 w = vec4( transformed, 1. );
 #ifdef USE_BATCHING
  w = batchingMatrix * w;
 #endif
 #ifdef USE_INSTANCING
  w = instanceMatrix * w;
 #endif
 vWP = ( modelMatrix * w ).xyz; }`);
      s.fragmentShader = tag + s.fragmentShader.replace('#include <common>', `#include <common>
 varying vec3 vWP; uniform highp sampler3D bsVA, bsVB; uniform vec3 bsVMin, bsVInv, bsAdd; uniform vec4 bsP, bsSunK;
 #ifdef BS_WET
 float bsH( vec2 p ) { p = fract( p * vec2( .1031, .103 ) ); p += dot( p, p.yx + 33.33 ); return fract( ( p.x + p.y ) * p.x ); }
 float bsNoise( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); return mix( mix( bsH( i ), bsH( i + vec2( 1, 0 ) ), f.x ), mix( bsH( i + vec2( 0, 1 ) ), bsH( i + 1. ), f.x ), f.y ); }
 #endif`).replace('#include <lights_physical_fragment>', WET + '#include <lights_physical_fragment>').replace('#include <lights_fragment_begin>', LB).replace('#include <lights_fragment_maps>', LM);
      if (prev) prev(s);
    };
    const key = o.key || ''; m.customProgramCacheKey = () => 'bs' + qi() + (f.wet ? 'w' : '') + key; tune(m); return m;
  }
  // 낮은 화질: 노멀 무늬를 빼서 가볍게 (keepNormal 은 남김)
  function tune(m) { const f = m.userData.bsP, want = qi() === 0 && !f.keep ? null : f.nm; if (m.normalMap !== want) { if (!f.nm) f.nm = m.normalMap; m.normalMap = qi() === 0 && !f.keep ? null : f.nm; } m.needsUpdate = true; }

  /* ---------- 불러오기 ---------- */
  const aniso = () => [2, 4, 8][qi()], maxTex = () => [512, 1024, 2048][qi()];
  let gl = null, tl = null; const gc = new Map(), tc = new Map(), texc = new Map(), qf = [], texl = [];
  function shrink(t, lim) { const i = t && t.image; if (!i || !i.width || t.bsS || t.isCompressedTexture) return null; t.bsS = true; t.anisotropy = aniso(); const k = lim / Math.max(i.width, i.height); if (k >= 1 || !window.createImageBitmap) return null; return createImageBitmap(i, { resizeWidth: Math.max(1, Math.round(i.width * k)), resizeHeight: Math.max(1, Math.round(i.height * k)), resizeQuality: 'high', imageOrientation: 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }).then(b => { t.image = b; t.needsUpdate = true; }, () => {}); }
  const SLOTS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'alphaMap'];
  function load(url, o) {
    if (gc.has(url)) return gc.get(url); if (!gl) { gl = new THREE.GLTFLoader(); gl.setMeshoptDecoder(THREE.MeshoptDecoder); }
    const p = gl.loadAsync(url).then(async g => { const J = [], seen = new Set(); g.scene.traverse(n => { if (!n.isMesh) return; for (const m of Array.isArray(n.material) ? n.material : [n.material]) { if (seen.has(m)) continue; seen.add(m); for (const k of SLOTS) if (m[k]) J.push(shrink(m[k], maxTex())); patch(m, o); } }); await Promise.all(J); return { scene: g.scene, animations: g.animations, userData: g.userData }; });
    gc.set(url, p); p.catch(() => gc.delete(url)); return p;
  }
  function texture(url, srgb, o) {
    const k = url + (srgb ? 's' : ''); let t = tc.get(k); if (t) return t; if (!tl) tl = new THREE.TextureLoader(); let ok, no; const pr = new Promise((a, b) => { ok = a; no = b; }); pr.catch(() => {}); t = tl.load(url, () => ok(t), undefined, e => { tc.delete(k); no(new Error(url)); }); t.ready = pr; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = o && o.clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; if (o && o.flipY != null) t.flipY = o.flipY; t.anisotropy = aniso(); tc.set(k, t); return t;
  }
  /* 공용 재질 묶음: tex/<이름>_c.webp(색) _n.webp(노멀, +Y), 거칠기·금속은 tex.json. low 는 뒤에 _s (512) */
  const TEX = 'bio-strike/tex/'; let texBase = TEX;
  let texj = null; function tex(name) {
    const s = '', k = name; if (texc.has(k)) return texc.get(k); const b = texBase + name, e = s + '.webp', r = { map: texture(b + '_c' + e, true), normalMap: qi() ? texture(b + '_n' + e) : null, info: null }; r.map.flipY = false; if (r.normalMap) r.normalMap.flipY = false;
    texj = texj || fetch(texBase + 'tex.json').then(x => x.json()).catch(() => ({})); r.ready = Promise.all([r.map.ready, r.normalMap && r.normalMap.ready, texj.then(j => r.info = j[name] || {})]); r.ready.catch(() => {}); texc.set(k, r); return r;
  }
  function mat(o) {
    o = o || {}; const p = { color: o.color == null ? '#ffffff' : o.color, roughness: o.rough == null ? (o.tex ? .85 : .8) : o.rough, metalness: o.metal == null ? 0 : o.metal }; if (o.tex) { const t = typeof o.tex === 'string' ? tex(o.tex) : o.tex; for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap']) if (t[k]) { p[k] = t[k]; if (o.uv) { const u = Array.isArray(o.uv) ? o.uv : [o.uv, o.uv]; p[k] = t[k].clone(); p[k].version = 0; t.ready && t.ready.then(() => { p[k].image = t[k].image; p[k].needsUpdate = true; }); p[k].repeat.set(u[0], u[1]); } } }
    const m = new THREE.MeshStandardMaterial(p); if (typeof o.tex === 'string') tex(o.tex).ready.then(() => { const i = tex(o.tex).info || {}; if (o.rough == null && i.rough) m.roughness = i.rough[0]; if (o.metal == null && i.metal != null) m.metalness = i.metal; }, () => {}); if (o.normal != null) m.normalScale.setScalar(o.normal); for (const k of ['side', 'transparent', 'opacity', 'alphaTest', 'vertexColors', 'emissive', 'emissiveIntensity', 'depthWrite']) if (o[k] != null) { if (k === 'emissive') m.emissive.set(o[k]); else m[k] = o[k]; } return patch(m, o);
  }
  /* 구운 빛 그림 입히기: root 아래에서 UV2 가 있는 것 모두 */
  async function lightmap(root, url, range) { const t = texture(url, true, { clamp: true, flipY: false }); t.channel = 1; await t.ready; root.traverse(n => { if (!n.isMesh || !n.geometry.attributes.uv1) return; for (const m of Array.isArray(n.material) ? n.material : [n.material]) if (m.isMeshStandardMaterial) { m.lightMap = t; m.lightMapIntensity = (range || 4) * PI; patch(m); m.needsUpdate = true; } n.receiveShadow = true; n.castShadow = false; }); return t; }
  /* 반사용 주변 그림: 그 자리에서 전장을 한 바퀴 찍어 만듦 */
  let pm = null, envT = null; function capture(renderer, scene, pos, size) { const rt = new THREE.WebGLCubeRenderTarget(size || 128, { type: THREE.HalfFloatType, generateMipmaps: false }), cc = new THREE.CubeCamera(.1, 600, rt); cc.position.copy(pos); scene.environment = null; const tm = renderer.toneMapping, sm = renderer.shadowMap.enabled; renderer.toneMapping = THREE.NoToneMapping; scene.add(cc); const ac = renderer.autoClear; renderer.autoClear = true; cc.update(renderer, scene); renderer.autoClear = ac; scene.remove(cc); renderer.toneMapping = tm; pm = pm || new THREE.PMREMGenerator(renderer); const e = pm.fromCubemap(rt.texture); rt.dispose(); if (envT) envT.dispose(); envT = e; return e.texture; }

  /* ---------- 하늘 ---------- */
  const skyU = { map: { value: null }, hasMap: { value: 0 }, I: { value: 1 }, top: { value: new THREE.Color('#aab6c2') }, mid: { value: new THREE.Color('#d6dadd') }, fogC: { value: new THREE.Color('#c4c8cb') }, sunD: { value: new THREE.Vector3(0, 1, 0) }, sunC: { value: new THREE.Color('#fff1da') }, rot: { value: 0 }, haze: { value: .16 }, time: { value: 0 } };
  function makeSkyDome() {
    const m = new THREE.ShaderMaterial({ uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4( mat3( viewMatrix ) ) * vec4( position, 1. ); gl_Position = p.xyww; }',
      fragmentShader: `uniform sampler2D map; uniform float hasMap, I, rot, haze, time; uniform vec3 top, mid, fogC, sunD, sunC; varying vec3 vD;
 float h( vec2 p ) { p = fract( p * vec2( .1031, .103 ) ); p += dot( p, p.yx + 33.33 ); return fract( ( p.x + p.y ) * p.x ); }
 float n( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); return mix( mix( h( i ), h( i + vec2( 1, 0 ) ), f.x ), mix( h( i + vec2( 0, 1 ) ), h( i + 1. ), f.x ), f.y ); }
 void main() { vec3 d = normalize( vD ), c; float y = max( d.y, 0. );
  if ( hasMap > .5 ) { float u = atan( d.z, d.x ) / 6.2831853 + .5 + rot; vec2 uv = vec2( u, 1. - acos( clamp( d.y, -1., 1. ) ) / 3.14159265 ); c = textureGrad( map, uv, vec2( dFdx( d.x ) * .2, 0. ), vec2( 0., dFdy( d.y ) * .3 ) ).rgb * I; }
  else { vec2 p = d.xz / ( y + .14 ) * 1.3 + time * .006; float f = n( p ) * .5 + n( p * 2.1 + 3. ) * .28 + n( p * 4.3 + 9. ) * .14 + n( p * 9. ) * .08; c = mix( mid, top, pow( y, .55 ) ) * ( .78 + f * .48 ); float s = max( dot( d, sunD ), 0. ); c += sunC * ( pow( s, 6. ) * .22 + pow( s, 60. ) * .5 ); c *= I; }
  c = mix( c, fogC, exp( - y / max( haze, .001 ) ) * .92 ); gl_FragColor = vec4( c, 1. );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }` });
    const o = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 20), m); o.frustumCulled = false; o.renderOrder = -10; o.userData.noBatch = true; o.name = 'sky'; return o;
  }
  /* 맵의 빛 설정(json 의 light). 기본값은 흐린 낮 */
  const DEF = { sun: [.45, .8, .4], sunCol: '#ffeeda', sunI: .9, sky: null, skyI: 1, skyRot: 0, skyTop: '#a3afbb', skyMid: '#dcdfe1', fog: ['#bfc4c8', .011, 16], haze: .14, exp: 1, wet: .35, rain: 0, sunShade: .62 };
  const light = Object.assign({}, DEF); light.dir = new THREE.Vector3();
  function applyLight(L, base) {
    Object.assign(light, DEF, L || {}); const d = light.dir.set(...light.sun).normalize(), f = new THREE.Color(light.fog[0]), s = new THREE.Color(light.sunCol); fogP.set([light.fog[1], 1 / Math.max(2, light.fog[2] || 16), 0, clamp01(light.sunI * .45)]); fogS.set([d.x, d.y, d.z, 0]); fogC.set([f.r * .5 + s.r * .6, f.g * .5 + s.g * .6, f.b * .5 + s.b * .6, 0]);
    skyU.top.value.set(light.skyTop); skyU.mid.value.set(light.skyMid); skyU.fogC.value.copy(f); skyU.sunD.value.copy(d); skyU.sunC.value.copy(s).multiplyScalar(light.sunI); skyU.I.value = light.skyI; skyU.rot.value = light.skyRot; skyU.haze.value = light.haze; skyU.hasMap.value = 0; U.bsP.value.y = light.wet; U.bsSunK.value.z = light.sunShade;
    const mean = 1, sunL = light.sunI * Math.max(.2, d.y); U.bsSunK.value.x = mean * .8 + sunL * .25; U.bsSunK.value.y = mean * .9 + sunL * .7; if (light.sunMask) { U.bsSunK.value.x = light.sunMask[0]; U.bsSunK.value.y = light.sunMask[1]; }
    if (light.sky) { const t = texture((base || '') + light.sky, true, { clamp: false }); t.wrapT = THREE.ClampToEdgeWrapping; t.generateMipmaps = true; return t.ready.then(() => { skyU.map.value = t; skyU.hasMap.value = 1; }, () => {}); } return Promise.resolve();
  }
  const clamp01 = v => Math.max(0, Math.min(1, v));

  function quality() { for (const t of tc.values()) { t.anisotropy = aniso(); } for (const m of live) tune(m); for (const f of qf) try { f(set().q); } catch (e) { console.error(e); } }
  flat(.8, .88, .95);
  // 받는 중인 파일이 있는지: 전장을 열기 전에 그림이 다 오기를 기다림 (검은 총·검은 잎이 잠깐 보이지 않게)
  let busyN = 0; { const M = THREE.DefaultLoadingManager, a = M.itemStart, b = M.itemEnd; M.itemStart = u => { busyN++; a(u); }; M.itemEnd = u => { busyN--; b(u); }; }
  const idle = async ms => { const t = performance.now(); let q = 0; while (performance.now() - t < (ms || 6000)) { q = busyN > 0 ? 0 : q + 1; if (q > 2) break; await new Promise(r => setTimeout(r, 25)); } };
  return { idle, get busy() { return busyN > 0; }, get q() { return set().q; }, set q(v) { set().q = v; quality(); }, onQuality(f) { qf.push(f); return f; }, quality, qi, load, tex, mat, patch, texture, lightmap, probe, setVolume, flat, loadVolume, volumeFromBoxes, capture, applyLight, light, makeSkyDome, sky: skyU, U, TONE, clone: o => THREE.SkeletonUtils.clone(o), set texBase(v) { texBase = v; }, get volume() { return vol; }, tick(dt) { U.bsP.value.x += dt; skyU.time.value += dt; } };
})();
