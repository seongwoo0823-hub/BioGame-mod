/* 바이오 스트라이크 총·칼·수류탄·탄피 모형: guns/*.glb 를 불러 파츠를 레일·총열·소켓에 끼워 맞춤
   BSTools.get(id, 'vm'|'world', kit) → Group{userData:{muzzle, eject, sight, parts, grip, optic, laser}} (아직 안 왔으면 빈 묶음이 오고, 다 오면 저절로 채워짐)
   BSTools.load(id) → Promise · BSTools.material(...) · BSTools.pose → 손 모양표
   총 좌표: 총구 -Z, 위 +Y, 원점은 권총 손잡이 윗부분. 크기 1 = 1m */
'use strict';
const BSTools = (() => {
  const DIR = 'bio-strike/guns/', V3 = THREE.Vector3, GUNS = ['rifle', 'smg', 'shotgun', 'sniper', 'launcher', 'burner', 'cryo'];
  const ALIAS = { petri: 'grenade', flask: 'shot40', scalpel: 'knife' }, isGun = id => GUNS.includes(id);
  /* ---------- 그림 ---------- */
  const tx = new Map(), white = (() => { const t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); t.needsUpdate = true; return t; })();
  function pic(name, srgb, lim) { const k = name + lim + srgb; let t = tx.get(k); if (t) return t; t = new THREE.Texture(); t.flipY = false; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = [2, 4, 8][GFX.qi()]; if (srgb) t.colorSpace = THREE.SRGBColorSpace; tx.set(k, t);
    t.ready = fetch(DIR + name + '.webp').then(r => { if (!r.ok) throw new Error(name); return r.blob(); }).then(b => createImageBitmap(b, { imageOrientation: 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }).then(i => i.width > lim ? createImageBitmap(i, { resizeWidth: lim, resizeHeight: Math.round(i.height * lim / i.width), resizeQuality: 'high', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }).catch(() => i) : i)).then(i => { t.image = i; t.needsUpdate = true; }).catch(e => { tx.delete(k); console.warn('총 그림', name, e && e.message); }); return t; }
  /* 겉칠: p 그림이 1 인 자리에 무늬를 총 좌표로 둘러 입힘. 닳은 모서리와 때는 그대로 */
  const CAMO = { cm_khaki: 'khaki', cm_digi: 'digi', cm_grey: 'grey', cm_autumn: 'autumn' }, mats = new Map();
  const camoTex = id => { const t = GFX.texture('bio-strike/men/camo_' + CAMO[id] + '.webp', true, { flipY: false }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  function material(atlas, kind, camo) {
    const small = kind !== 'vm' || GFX.qi() === 0, paint = camo && camo !== 'cm_black' && atlas !== 'gear' ? camo : '', k = atlas + (small ? 's' : 'b' + GFX.qi()) + paint; let m = mats.get(k); if (m) return m;
    const s = small ? '_s' : '', lim = small ? 512 : [512, 1024, 2048][GFX.qi()], orm = pic(atlas + '_o' + s, false, lim);
    m = new THREE.MeshStandardMaterial({ map: pic(atlas + '_c' + s, true, lim), normalMap: pic(atlas + '_n' + s, false, lim), roughnessMap: orm, metalnessMap: orm, aoMap: orm, metalness: 1, roughness: 1 }); m.name = k; m.envMapIntensity = 1.15; if (atlas === 'parts' && kind === 'vm') m.side = THREE.DoubleSide;
    if (paint) { const u = { bsPM: { value: pic(atlas + '_p', false, 512) }, bsCT: { value: CAMO[paint] ? camoTex(paint) : white }, bsCW: { value: CAMO[paint] ? 0 : 1 } };
      GFX.patch(m, { keepNormal: kind === 'vm', key: 'camo', shader: q => { Object.assign(q.uniforms, u); q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGP, vGN;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vGP = position; vGN = normal;');
        q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vGP, vGN; uniform sampler2D bsPM, bsCT; uniform float bsCW;').replace('#include <map_fragment>', `#include <map_fragment>
 { float pk = texture2D( bsPM, vMapUv ).r; vec3 an = abs( vGN ); vec2 cu = an.x > an.y * .9 ? vGP.zy : vGP.zx + vec2( 0., vGP.y ); vec3 cc = mix( texture2D( bsCT, cu * 2.6 ).rgb, vec3( .26, .27, .27 ), bsCW );
  float l = dot( diffuseColor.rgb, vec3( .3, .59, .11 ) ) / .034; diffuseColor.rgb = mix( diffuseColor.rgb, cc * .74 * clamp( .30 + l * .70, .34, 1.35 ), pk * .94 ); }`).replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n { float pk = texture2D( bsPM, vMapUv ).r; metalnessFactor *= 1. - pk * .9; }'); } }); } else GFX.patch(m, { keepNormal: kind === 'vm' });
    mats.set(k, m); return m;
  }
  GFX.onQuality(() => { mats.clear(); });
  /* ---------- 모형 묶음 ---------- */
  const AS = {}, geoC = new Map(); let parts = null, gear = null, pose = null, startP = null;
  const _m = new THREE.Matrix4();
  // GLB 한 벌: 이름 → {자리(회전 중심), 소켓들, 기하(회전 중심 기준)}
  function index(scene) { scene.updateMatrixWorld(true); const N = {}; for (const n of scene.children) { const o = { name: n.name, p: n.position.clone(), s: {}, m: null }; for (const c of n.children) { let hit = false; c.traverse(q => { if (q.isMesh) { (o.m = o.m || []).push({ geometry: q.geometry, matrix: c === q ? c.matrix : c.matrix.clone().multiply(q.matrix) }); hit = true; } }); if (!hit) { const q = c.name.replace(/\.?\d{3}$/, ''); o.s[q] = c.position.clone(); } } if (n.isMesh) o.m = [{ geometry: n.geometry, matrix: new THREE.Matrix4() }]; N[n.name] = o; } return N; }
  const need = (id, f) => AS[id] && AS[id].P || ((AS[id] = AS[id] || {}).P = GFX.load(DIR + f + '.glb').then(g => { AS[id].N = index(g.scene); return AS[id]; }).catch(e => { console.error('총', id, e); delete AS[id].P; throw e; }));
  function start() { return startP || (startP = Promise.all([need('parts', 'parts'), need('gear', 'gear'), fetch(DIR + 'poses.json').then(r => r.json()).then(j => { pose = j; api.pose = j; }), pics('gear', 'world'), simpler()]).catch(e => { startP = null; throw e; })); }
  const load = id => { id = ALIAS[id] || id; return Promise.all([start(), isGun(id) ? need(id, id) : 0, ...(isGun(id) ? [pics(id, 'vm'), pics('parts', 'vm')] : [])]).then(() => api); };
  const pics = (a, k) => { const m = material(a, k, ''); return Promise.all([m.map.ready, m.aoMap.ready, m.userData.bsP && m.userData.bsP.nm ? m.userData.bsP.nm.ready : 0]); };
  const ready = id => !!(AS.parts && AS.parts.N && AS.gear && AS.gear.N && pose && (!isGun(id) || AS[id] && AS[id].N));
  // 조각의 기하를 압축 풀어 꺼냄 (회전 중심 기준, 32비트)
  function geo(as, name) { const k = as + '/' + name; let g = geoC.get(k); if (g !== undefined) return g; const n = AS[as].N[name]; if (!n || !n.m) { geoC.set(k, null); return null; } const gs = n.m.map(one); g = gs.length > 1 ? THREE.BufferGeometryUtils.mergeGeometries(gs) : gs[0]; geoC.set(k, g); return g; }
  function one(nm0) { const s = nm0.geometry, c = s.attributes.position.count, P = new Float32Array(c * 3), Q = new Float32Array(c * 3), U = new Float32Array(c * 2), v = new V3(), M = nm0.matrix, a = s.attributes;
    const nm = new THREE.Matrix3().getNormalMatrix(M); for (let i = 0; i < c; i++) { v.fromBufferAttribute(a.position, i).applyMatrix4(M).toArray(P, i * 3); v.fromBufferAttribute(a.normal, i).applyMatrix3(nm).normalize().toArray(Q, i * 3); U[i * 2] = a.uv.getX(i); U[i * 2 + 1] = a.uv.getY(i); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Q, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(s.index ? new THREE.BufferAttribute(Uint32Array.from(s.index.array), 1) : null); return g; }
  // 짧은·긴 총열: 표준 총열에서 'cut' 보다 앞의 점을 밀어 만듦
  function barrel(id, key, pre) { const N = AS[id].N, base = N['br_std'], alt = N['br_' + key]; if (alt) return { g: geo(id, pre + 'br_' + key) || geo(id, 'br_' + key), n: alt, dz: 0 }; const len = base.s['len_' + key], ref = base.s.sk_muzzle || base.s.muzzle; if (!len || !base.s.cut) return { g: geo(id, pre + 'br_std'), n: base, dz: 0 }; const k = id + '/' + pre + 'br_' + key, dz = len.z - ref.z; let g = geoC.get(k); if (!g) { g = geo(id, pre + 'br_std').clone(); const a = g.attributes.position; for (let i = 0; i < a.count; i++) if (a.getZ(i) < base.s.cut.z) a.setZ(i, a.getZ(i) + dz); geoC.set(k, g); } return { g, n: base, dz }; }
  const KEY = (id, kit) => (MODS.slots || []).map(s => kit[s] || '').join();
  /* 파츠까지 맞춘 배치표: [{as, 기하, 자리, 이름, 접힘}] 와 소켓 자리 */
  function layout(id, kit, world) {
    const N = AS[id].N, PN = AS.parts.N, W = world ? 'w_' : '', out = [], so = {}, add = (as, name, p, o) => { const g = o && o.g || geo(as, W + name) || (world ? null : geo(as, name)); if (g) out.push(Object.assign({ as, name, g, p: p.clone() }, o)); };
    const B = N.body, K = s => so[s] || B.s[s], z0 = new V3(); Object.assign(so, B.s);
    // 총열
    let mz = null; if (N.br_std) { const b = barrel(id, (kit.barrel || 'br_std').slice(3), W), at = b.n.p; add(id, 'br_std', at, { g: b.g }); const e = b.n.s.sk_muzzle || b.n.s.muzzle; mz = e.clone().add(at); mz.z += b.dz; for (const s of ['sk_grip', 'sk_laser', 'sk_pod']) if (b.n.s[s]) so[s] = b.n.s[s].clone().add(at); if (b.n.s.sk_muzzle) so.sk_muzzle = mz.clone(); else so.muzzle = mz.clone(); } if (so.sk_muzzle && !so.muzzle) so.muzzle = so.sk_muzzle.clone();
    if (N.pump && N.pump.s.sk_grip) so.sk_grip = N.pump.s.sk_grip.clone().add(N.pump.p);
    const mag = kit.mag || (N.mg_std ? 'mg_std' : 'cn_std'), iron = !kit.optic || kit.optic === 'op_iron';
    for (const n in N) { if (/^w_/.test(n) || /^br_/.test(n) || /^(mg|cn)_/.test(n) && n !== mag || n === 'round' || n === 'shell') continue; const ir = n === 'iron_r' || n === 'iron_f'; add(id, n, N[n].p, ir && !iron ? { fold: n === 'iron_r' ? -1 : 1 } : null); if (ir && N[n].s.sight && iron) so.sight = N[n].s.sight.clone().add(N[n].p); }
    so.magN = mag; if (N[mag]) so.mag = N[mag].p.clone();
    // 달아 주는 파츠
    const fit = (pid, sock, tag) => { if (!pid || !PN[pid] || !so[sock]) return; let sg = null; if (tag === 'stock' && !world) { const g0 = geo('parts', pid); if (g0) sg = thin.get(pid) || (thin.set(pid, slim(g0)), thin.get(pid)); } /* 1인칭에서는 눈앞의 개머리판이 손을 가리지 않게 조금 홀쭉하게 */ add('parts', pid, so[sock], sg ? { tag, g: sg } : { tag }); const s = PN[pid].s; for (const k in s) { const q = s[k].clone().add(so[sock]); if (k.startsWith('sight')) { so.sight = q; so.optic = pid; } else if (k.startsWith('muzzle')) so.muzzle = q; else if (k.startsWith('beam')) so.beam = q; } };
    if (!iron) fit(kit.optic, 'sk_optic', 'optic'); fit(kit.muzzle, 'sk_muzzle', 'muzzle'); fit(kit.grip, kit.grip === 'gr_pod' && so.sk_pod ? 'sk_pod' : 'sk_grip', 'grip'); fit(kit.stock || 'st_std', 'sk_stock', 'stock'); fit(kit.laser, 'sk_laser', 'laser'); if (!so.sight) so.sight = new V3(0, .15, 0); return { out, so };
  }
  const merge = L => { const a = L.map(q => { const g = q.g.clone(); if (q.fold) g.rotateX(q.fold * Math.PI / 2); g.translate(q.p.x, q.p.y, q.p.z); return g; }); return a.length > 1 ? THREE.BufferGeometryUtils.mergeGeometries(a) : a[0]; };
  const MOVE = /^(bolt|charge|sel|trigger|pump|gate|latch|valve|mg_|cn_)/, cache = new Map();
  /* 조준경: 점은 총이 향한 쪽(무한히 먼 곳)에 맺혀 눈이 움직여도 쏘는 자리와 맞음 */
  const LENS = { op_dot: { r: .0117, z: .004, t: 0 }, op_holo: { r: .0150, z: .004, t: 1, sq: 1 }, op_x3: { r: 0, t: 2 }, op_x6: { r: 0, t: 3 }, op_x10: { r: 0, t: 4 } };
  const retMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, fog: false, uniforms: { k: { value: 0 }, t: { value: 0 }, R: { value: .01 }, px: { value: .0006 }, col: { value: new THREE.Color(3.4, .05, .03) } },
    vertexShader: 'varying vec3 vL, vE; void main(){ vL = position; vE = ( inverse( modelViewMatrix ) * vec4( 0., 0., 0., 1. ) ).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }',
    fragmentShader: `varying vec3 vL, vE; uniform float k, t, R, px; uniform vec3 col; float ln( float d, float w ) { return 1. - smoothstep( w, w + px, abs( d ) ); }
 void main(){ vec3 d = vL - vE; vec2 a = d.xy / max( 1e-4, -d.z ); float r = length( a ), rr = length( vL.xy ) / R, al = 0.; vec3 c = col;
  if ( t < .5 ) { al = ( 1. - smoothstep( .0023, .0023 + px * 1.4, r ) ) + .34 * exp( - r * r / 2.2e-5 ); gl_FragColor = vec4( c, clamp( al, 0., 1. ) * k ); if ( gl_FragColor.a < .01 ) gl_FragColor = vec4( .05, .09, .10, .07 ); return; }
  if ( t < 1.5 ) { float g = ln( r - .0150, .0006 ); float tk = 0.; if ( r > .0150 && r < .0195 ) tk = max( ln( a.x, .0006 ), ln( a.y, .0006 ) ); al = max( max( g, tk ), 1. - smoothstep( .0008, .0008 + px, r ) ); al += .10 * exp( - pow( ( r - .0150 ) / .0016, 2. ) ); gl_FragColor = vec4( c, clamp( al, 0., 1. ) * k ); if ( gl_FragColor.a < .01 ) gl_FragColor = vec4( .07, .08, .10, .06 ); return; }
  float s = t < 2.5 ? 1. : .72, w = px * .55; vec2 b = a / s; float L = 0.; // 배율 조준경: 검은 눈금과 붉은 가운데
  float lim = t < 2.5 ? .030 : .5; if ( abs( b.x ) < lim && abs( b.x ) > .0045 ) L = max( L, ln( a.y, w ) ); if ( abs( b.y ) < lim && abs( b.y ) > .0045 && ( t > 2.5 || b.y < 0. ) ) L = max( L, ln( a.x, w ) );
  if ( t > 2.5 ) { if ( abs( b.x ) > .055 ) L = max( L, ln( a.y, .0016 ) ); if ( b.y < -.055 || b.y > .075 ) L = max( L, ln( a.x, .0016 ) ); }
  for ( int i = 1; i < 6; i ++ ) { float q = float( i ) * .0095; if ( abs( b.x ) < ( i == 5 ? .0044 : .0026 ) ) L = max( L, ln( ( b.y + q ) * s, w ) ); if ( t > 2.5 && abs( b.y ) < ( i == 5 ? .0044 : .0026 ) ) L = max( L, ln( ( abs( b.x ) - q ) * s, w ) ); }
  float red = 1. - smoothstep( .0008, .0008 + px, r ); if ( t < 2.5 ) red = max( red, ln( r - .0085, .0004 ) * step( -.35, - abs( atan( a.x, - a.y ) ) + 2.5 ) );
  vec2 e = vE.xy / R; float sh = smoothstep( .80, .985, length( vL.xy / R + e * 1.6 ) ); vec3 o = mix( vec3( .004 ), c, red ); al = max( max( L * .92, red ), sh ); o = mix( o, vec3( .002 ), sh ); al = mix( 1., al, k ); o = mix( vec3( .006, .008, .010 ), o, k ); gl_FragColor = vec4( o, al ); }` });
  function optic(G, so) { const id = so.optic, L = LENS[id]; if (!L) return null; const g = new THREE.Group(), R = L.r || rearR(id), sq = L.sq, ge = sq ? new THREE.PlaneGeometry(.0306, .0276) : new THREE.CircleGeometry(R, 40), m = retMat(); m.uniforms.t.value = L.t; m.uniforms.R.value = R; const d = new THREE.Mesh(ge, m); d.renderOrder = 4; g.position.copy(so.sight); d.position.z = L.t > 1 ? -.0035 : -.004; g.add(d); let occ = null; if (L.t > 1) { occ = new THREE.Mesh(ge, new THREE.MeshBasicMaterial({ colorWrite: false })); occ.renderOrder = -5; occ.position.z = -.0037; g.add(occ); occ.visible = false; d.visible = false; } let eyeG = null; if (L.t > 1) { eyeG = new THREE.Mesh(ge, glassMat()); eyeG.material.uniforms.R.value = R; eyeG.position.z = -.0036; g.add(eyeG); if (!GFX.qi()) { const w = new THREE.Mesh(new THREE.CylinderGeometry(R, R + .0026, .0062, 24, 1, true).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x1a1b1c, roughness: .7, side: THREE.DoubleSide })); w.position.z = -.0036 - .0031 + .0062; g.add(w); } } /* 낮음: 간추리며 사라진 접안부 안쪽 벽 */ let rim = null; if (L.t > 1) { rim = new THREE.Mesh(new THREE.RingGeometry(R * .99, .5, 48, 1), new THREE.MeshBasicMaterial({ color: 0x020303, transparent: true, opacity: 0, depthWrite: false, fog: false })); rim.position.z = .0008; rim.renderOrder = 3; rim.visible = false; g.add(rim); } G.add(g); return { id, g, u: m.uniforms, lens: d, occ, scope: L.t > 1, R, set(k, lit) { m.uniforms.k.value = k; if (eyeG) { eyeG.visible = k <= .02; if (lit != null) eyeG.material.uniforms.b.value = .35 + .9 * Math.min(1, lit); } if (occ) { occ.visible = d.visible = rim.visible = k > .02; rim.material.opacity = k * (L.t > 2 ? .86 : .5); } } }; }
  // 조준하지 않을 때 보이는 접안 유리: 하늘이 비친 둥근 반사와 보랏빛·초록빛 코팅 테두리
  const glassMat = () => new THREE.ShaderMaterial({ fog: false, uniforms: { R: { value: .01 }, b: { value: 1 } }, vertexShader: 'varying vec3 vL, vE; void main(){ vL = position; vE = ( inverse( modelViewMatrix ) * vec4( 0., 0., 0., 1. ) ).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }',
    fragmentShader: `varying vec3 vL, vE; uniform float R, b; void main(){ vec2 p = vL.xy / R, v = vE.xy / max( .05, vE.z ), q = p - v * .55; float r = length( p ), up = smoothstep( -1., 1., p.y + p.x * -.35 );
 vec3 c = mix( vec3( .004, .006, .009 ), vec3( .030, .040, .050 ), up * up ); vec2 w = ( q - vec2( -.18, .34 ) ) * vec2( 1.25, 2.4 ); c += vec3( .11, .13, .15 ) * exp( - dot( w, w ) * 2.2 ); w = ( q - vec2( .30, -.42 ) ) * vec2( 2.2, 4. ); c += vec3( .035, .05, .045 ) * exp( - dot( w, w ) * 2. );
 float a = dot( normalize( p + 1e-4 ), vec2( -.6, .8 ) ); c += smoothstep( .62, .93, r ) * ( .25 + .75 * smoothstep( -.3, 1., a ) ) * mix( vec3( .012, .034, .028 ), vec3( .034, .020, .046 ), smoothstep( -.2, .9, a ) ); float k = length( p + v * .35 ); c += vec3( .03, .035, .04 ) * smoothstep( .05, .0, abs( k - .60 ) ) * up; c *= 1. - .85 * smoothstep( .90, 1., r ); gl_FragColor = vec4( c * b, 1. );
#include <tonemapping_fragment>
#include <colorspace_fragment>
 }` });
  const rearR = id => ({ op_x3: .0140, op_x6: .0168, op_x10: .0180 })[id] || .015;
  /* ---------- 만들기 ---------- */
  const E3 = () => new THREE.Object3D();
  function fillGun(G, id, kind, kit) {
    const U = G.userData, key = id + kind + (GFX.qi() ? '' : 'L') + KEY(id, kit); let L = cache.get(key); if (!L) { L = layout(id, kit, kind === 'world'); if (kind === 'world') for (const as of [id, 'parts']) { const q = L.out.filter(o => o.as === as); L[as === id ? 'g' : 'a'] = q.length ? merge(q) : null; } else { const st = L.out.filter(o => !MOVE.test(o.name) && !(o.tag === 'grip' && id === 'shotgun')); const bare = o => o.tag === 'optic' || o.tag === 'muzzle' || o.tag === 'laser', grp = { g: st.filter(o => o.as === id), a: st.filter(o => o.as !== id && !bare(o)), c: st.filter(bare) }; for (const o of L.out) o.g = /^iron_/.test(o.name) || o.tag === 'optic' ? lite(o.g, .7, .00008) : lite(o.g, o.tag ? .3 : .4); for (const k in grp) L[k] = grp[k].length ? merge(grp[k]) : null; } cache.set(key, L); if (cache.size > 60) cache.delete(cache.keys().next().value); }
    const so = L.so, mk = (g, as) => { const m = new THREE.Mesh(g, material(as, kind, kit.camo)); m.castShadow = kind === 'world'; m.receiveShadow = false; if (kind === 'vm') m.frustumCulled = false; return m; }; if (L.g) G.add(mk(L.g, id)); if (L.a) G.add(mk(L.a, 'parts')); if (L.c) { const m = mk(L.c, 'parts'); m.material = material('parts', kind, ''); G.add(m); }
    U.muzzle.position.copy(so.muzzle || so.sk_muzzle || _v0); U.eject.position.copy(so.eject || _v0); U.sight.position.copy(so.sight); U.optic = null; U.so = so; U.kit = kit; U.laser = kit.laser && kit.laser !== 'ls_none' && so.beam ? { id: kit.laser, p: so.beam.clone() } : null;
    if (kind === 'vm') { const P = U.parts; for (const o of L.out) if (MOVE.test(o.name)) { const g = new THREE.Group(); g.position.copy(o.p); g.userData.p0 = o.p.clone(); g.add(mk(o.g, o.as)); G.add(g); P[/^(mg|cn)_/.test(o.name) ? 'mag' : o.name] = g; }
      for (const o of L.out) if (o.tag === 'grip' && P.pump) { const m = mk(o.g, 'parts'); m.position.copy(o.p).sub(P.pump.userData.p0); P.pump.add(m); }
      if (P.mag) P.mag.userData.name = so.magN; for (const n of ['round', 'shell']) { const q = lite(geo(id, n), .35); if (q) { const g = new THREE.Group(); g.add(mk(q, id)); g.visible = false; G.add(g); P[n] = g; g.userData.p0 = new V3(); } }
      if (P.round && P.mag) { const c = AS[id].N[so.magN].s, ks = Object.keys(c).filter(k => /^ch/.test(k)).sort(); P.chambers = ks.map(k => { const g = P.round.clone(); g.visible = true; g.position.copy(c[k]); P.mag.add(g); return g; }); }
      U.optic = optic(G, so); G.traverse(o => { if (o.isMesh) o.userData.vm = 1; }); }
    U.grip = { r: hp(id, 'grip'), l: hp(id, 'fore') }; U.ready = true; U.onReady.splice(0).forEach(f => f(G));
  }
  const _v0 = new V3(), hp = (id, k) => { const q = pose && pose[id] && pose[id][k]; return q ? q.p.slice() : [0, 0, 0]; };
  function fillGear(G, id, kind) { const U = G.userData, N = AS.gear.N, mk = n => { const g = kind === 'world' && geo('gear', 'w_' + n) || geo('gear', n); if (!g) return null; const m = new THREE.Mesh(g, material('gear', /^case/.test(id) ? 'world' : kind, '')), o = new THREE.Group(); m.castShadow = kind === 'world'; o.add(m); o.position.copy(N[n].p); o.userData.p0 = N[n].p.clone(); return o; };
    const box = new THREE.Group(); G.add(box); for (const n of id === 'grenade' ? ['grenade', 'lever', 'pin'] : [id]) { const m = mk(n); if (m) { box.add(m); U.parts[n] = m; } } if (U.alias === 'petri' && kind === 'world') box.scale.setScalar(.75); if (U.alias === 'flask') box.scale.setScalar(.75); U.ready = true; U.onReady.splice(0).forEach(f => f(G)); }
  function get(name, kind, kit) {
    kind = kind || 'world'; const id = ALIAS[name] || name, G = new THREE.Group(), U = G.userData; if (/^case_/.test(id) && !ready('gear')) { start().catch(() => {}); return null; }
    Object.assign(U, { id, alias: name, kind, muzzle: E3(), eject: E3(), sight: E3(), parts: {}, grip: { r: [.0, -.04, .03], l: [0, 0, -.28] }, onReady: [], ready: false, optic: null }); G.add(U.muzzle, U.eject, U.sight);
    const go = () => { if (U.ready) return; if (isGun(id)) { const k = window.MODS ? MODS.clean(id, kit || {}) : kit || {}; fillGun(G, id, kind, Object.assign({}, typeof MODS !== 'undefined' ? MODS.default[id] : null, k)); } else if (AS.gear.N[id]) fillGear(G, id, kind); };
    if (ready(id)) go(); else { U.muzzle.position.set(0, .07, -.4); load(id).then(go).catch(() => {}); } return G;
  }
  /* 낮은 화질: 1인칭 총과 팔의 삼각형을 절반 아래로 줄임 (점은 그대로, 잇는 순서만 새로) */
  let simp = null, simpP = null; const simpler = () => GFX.qi() ? Promise.resolve() : simpP || (simpP = import('three/addons/libs/meshopt_simplifier.module.js').then(m => m.MeshoptSimplifier.ready.then(() => { simp = m.MeshoptSimplifier; })).catch(e => console.warn('총 간추림', e && e.message)));
  function lite(g, k, err, rel) { if (!simp || GFX.qi() || !g || !g.index || g.index.count < 600) return g; if (g.userData.lite) return g.userData.lite; const p = g.attributes.position, nn = g.attributes.normal, uv = g.attributes.uv, c = p.count, P = new Float32Array(c * 3), A = new Float32Array(c * 5); for (let i = 0; i < c; i++) { P[i * 3] = p.getX(i); P[i * 3 + 1] = p.getY(i); P[i * 3 + 2] = p.getZ(i); A[i * 5] = nn.getX(i); A[i * 5 + 1] = nn.getY(i); A[i * 5 + 2] = nn.getZ(i); A[i * 5 + 3] = uv.getX(i); A[i * 5 + 4] = uv.getY(i); }
    const r = simp.simplifyWithAttributes(Uint32Array.from(g.index.array), P, 3, A, 5, [.35, .35, .35, .6, .6], null, Math.floor(g.index.count * k / 3) * 3, err || .0011, rel ? [] : ['ErrorAbsolute'])[0], o = new THREE.BufferGeometry(); for (const n in g.attributes) o.setAttribute(n, g.attributes[n]); o.setIndex(new THREE.BufferAttribute(c < 65536 ? Uint16Array.from(r) : r, 1)); return g.userData.lite = o; }
  const thin = new Map(), slim = g0 => { const g = g0.clone(), p = g.attributes.position; for (let i = 0; i < p.count; i++) { let u = (p.getZ(i) - .030) / .030; u = u < 0 ? 0 : u > 1 ? 1 : u; p.setX(i, p.getX(i) * (1 - .28 * u)); p.setY(i, p.getY(i) * (1 - .22 * u)); } p.needsUpdate = true; return g; };
  const warm = id => need(id, id).catch(() => {});
  const api = { get, lite, simpler, load, warm, start, ready, material, pic, geo, pose: null, ids: [...GUNS, 'grenade', 'knife'], get N() { return AS; } };
  return api;
})();
window.BSTools = BSTools;
