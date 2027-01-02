/* ruin·ward·rail 이 함께 쓰는 펼치기: 되풀이되는 것(차·나무·풀·가구)은 <id>_i.glb 에 본 하나만 있고, <id>_i.bin 의 자리마다
   펼쳐서 같은 칸의 덩어리에 합침. 그리기 수와 구운 빛은 펼쳐서 저장한 것과 같고 내려받는 크기만 작음 (만드는 곳: tools/bio-strike/maps-c/inst.py) */
window.MAPINST = async function (W, J) {
  const p = 'bio-strike/maps/' + W.id, ld = new THREE.GLTFLoader(); ld.setMeshoptDecoder(THREE.MeshoptDecoder);
  const [g, bin] = await Promise.all([ld.loadAsync(p + '_i.glb'), fetch(p + '_i.bin').then(r => { if (!r.ok) throw new Error(p + '_i.bin'); return r.arrayBuffer(); })]);
  const dv = new DataView(bin), hn = dv.getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(bin, 4, hn))), G = 65.536, N16 = 65535, CELL = 24;
  /* 본: 꼭짓점 값을 보통 배열로 */
  const pro = H.g.map(() => []); g.scene.updateMatrixWorld(true);
  const raw = a => { const n = a.count, k = a.itemSize, s = a.isInterleavedBufferAttribute ? a.data.stride : k, o = a.isInterleavedBufferAttribute ? a.offset : 0, A = a.isInterleavedBufferAttribute ? a.data.array : a.array, r = new A.constructor(n * k); for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) r[i * k + j] = A[i * s + o + j]; return r; };
  g.scene.traverse(m => { if (!m.isMesh) return; const [i, kind, lod, fl] = (m.userData.name || m.name).split('|'), c = m.geometry.attributes, q = raw(c.position), P = new Float32Array(q.length), e = m.matrixWorld.elements; for (let v = 0; v < q.length; v++) P[v] = q[v] / N16 * e[0] + e[12 + v % 3]; pro[+i].push({ kind, lod: +lod, fl: fl === '1', n: c.position.count, P, N: raw(c.normal), T: raw(c.uv), U: raw(c.uv1), C: raw(c.color), I: m.geometry.index.array }); m.geometry.dispose(); });
  /* 자리를 읽어 칸별로 모음. low 는 차의 잔 부품(좌석·바퀴살 따위)을 한 대씩 따로 묶어 가까운 차만 그림 */
  const low = GFX.qi() === 0;
  const B = new Map(), M3 = new THREE.Matrix4(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(); let o = 4 + hn;
  H.g.forEach(([n, nc], gi) => { for (let k = 0; k < n; k++) {
    V.set(dv.getFloat32(o, true), dv.getFloat32(o + 4, true), dv.getFloat32(o + 8, true)); Q.set(dv.getInt16(o + 12, true), dv.getInt16(o + 14, true), dv.getInt16(o + 16, true), dv.getInt16(o + 18, true)).normalize(); const s = dv.getFloat32(o + 20, true), t = [0, 1, 2].map(i => dv.getUint8(o + 24 + i) / 127.5); o += 28;
    const ch = new Uint16Array(nc * 4); for (let i = 0; i < nc * 4; i++) ch[i] = dv.getUint16(o + i * 2, true); o += nc * 8;
    let cx = Math.floor(V.x / CELL + .5), cz = Math.floor(V.z / CELL + .5); if (Math.max(Math.abs(cx), Math.abs(cz)) >= H.far) { cx = cx > 0 ? 9 : -9; cz = cz > 0 ? 9 : -9; }
    const e = M3.compose(V, Q, S.set(s, s, s)).elements.slice(); for (const q of pro[gi]) { const key = low && q.kind === 'tile' && q.lod === 1 && q.I.length > 3000 ? `s|tile|1|c${Math.round(V.x / 7)}_${Math.round(V.z / 7)}` : `s|${q.kind}|${q.lod}|${cx}_${cz}`; (B.get(key) || B.set(key, []).get(key)).push({ q, e, s, t, ch }); }
  } });
  const have = new Map(W.stat.map(m => [m.name, m])), byKind = {}; for (const m of W.stat) byKind[m.userData.kind] = byKind[m.userData.kind] || m.material; let tick = performance.now();
  for (const [key, L] of B) {
    const old = have.get(key), c0 = old && old.geometry.attributes, n0 = old ? c0.position.count : 0, i0 = old ? old.geometry.index.array : []; let nv = n0, ni = i0.length, far = false; for (const l of L) { nv += l.q.n; ni += l.q.I.length; far = far || Math.max(Math.abs(l.e[12]), Math.abs(l.e[14])) > G - 12; }
    const P = new Float32Array(nv * 3), N = new Int8Array(nv * 4), T = new Uint16Array(nv * 2), U = new Uint16Array(nv * 2), C = new Uint8Array(nv * 4), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    if (old) { const q = raw(c0.position), e = old.matrix.elements, nn = raw(c0.normal); for (let v = 0; v < n0 * 3; v++) P[v] = q[v] / N16 * e[0] + e[12 + v % 3]; for (let v = 0; v < n0; v++) for (let j = 0; j < 3; j++) N[v * 4 + j] = nn[v * 3 + j]; T.set(raw(c0.uv)); U.set(raw(c0.uv1)); C.set(raw(c0.aTint)); I.set(i0); }
    let v = n0, f = i0.length;
    for (const { q, e, s, t, ch } of L) {
      for (let k = 0; k < q.n; k++) {
        const a = q.P[k * 3], b = q.P[k * 3 + 1], c = q.P[k * 3 + 2], x = q.N[k * 3] / s, y = q.N[k * 3 + 1] / s, z = q.N[k * 3 + 2] / s, w = v + k;
        for (let j = 0; j < 3; j++) { P[w * 3 + j] = e[j] * a + e[4 + j] * b + e[8 + j] * c + e[12 + j]; N[w * 4 + j] = Math.max(-127, Math.min(127, Math.round(e[j] * x + e[4 + j] * y + e[8 + j] * z))); C[w * 4 + j] = q.fl ? Math.min(255, Math.round(q.C[k * 4 + j] * t[j])) : q.C[k * 4 + j]; }
        C[w * 4 + 3] = q.C[k * 4 + 3]; T[w * 2] = q.T[k * 2]; T[w * 2 + 1] = q.T[k * 2 + 1];
        const u0 = q.U[k * 2], u1 = q.U[k * 2 + 1], h = ((u0 >> 8) + (u1 >> 8) * 256) * 4, sw = ch[h + 2] >> 15, l0 = (sw ? u1 : u0) % 256 / 255, l1 = (sw ? u0 : u1) % 256 / 255;
        U[w * 2] = Math.round((ch[h] + .5 + l0 * ((ch[h + 2] & 32767) - 1)) / H.W * N16); U[w * 2 + 1] = Math.round((1 - (ch[h + 1] + .5 + l1 * (ch[h + 3] - 1)) / H.W) * N16);
      }
      for (let k = 0; k < q.I.length; k++) I[f++] = q.I[k] + v; v += q.n;
    }
    const a = new THREE.BufferGeometry(), BA = THREE.BufferAttribute; a.setAttribute('position', new BA(P, 3)); a.setAttribute('normal', new BA(N, 4, true)); a.setAttribute('uv', new BA(T, 2, true)); a.setAttribute('uv1', new BA(U, 2, true)); a.setAttribute('aTint', new BA(C, 4, true)); a.setIndex(new BA(I, 1)); a.computeBoundingSphere();
    let m = old; const [, kind, lod] = key.split('|'); if (old) { old.geometry.dispose(); old.geometry = a; } else { m = new THREE.Mesh(a, byKind[kind]); m.name = key; m.matrixAutoUpdate = false; m.userData = { kind, lod: +lod, noBatch: true }; m.receiveShadow = true; if (!byKind[kind]) { console.error('재질 없음', key); continue; } W.stat.push(m); W.group.add(m); }
    m.matrix.identity(); m.updateMatrixWorld(true); m.userData.c = a.boundingSphere.center.clone(); m.userData.r = a.boundingSphere.radius; if (kind === 'decal') m.renderOrder = 1;
    if (performance.now() - tick > 24) { await new Promise(r => setTimeout(r)); tick = performance.now(); }
  }
};
/* 늦은 오후: 잎과 풀이 해를 마주 보면 빛이 비쳐 밝은 연두로 보임 (구운 빛을 받은 만큼만, 그늘은 그대로) */
const LEAFLIT = W => { const m = (W.stat.find(q => q.userData.kind === 'cut') || {}).material; if (!m || m.userData.leaf) return; m.userData.leaf = 1; const f = m.onBeforeCompile, k = m.customProgramCacheKey(), d = new THREE.Vector3(...W.env.sun).normalize();
  m.onBeforeCompile = function (s, r) { f.call(this, s, r); s.uniforms.uLeafD = { value: d }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uLeafD;').replace('#include <aomap_fragment>', '#include <aomap_fragment>\n reflectedLight.indirectDiffuse *= vec3( 1.04, 1.06, .8 ) * ( 1. + vec3( .5, .55, .15 ) * pow( max( dot( normalize( vWP - cameraPosition ), uLeafD ), 0. ), 3. ) );'); }; m.customProgramCacheKey = () => k + 'leaf'; m.needsUpdate = true; };
/* low: 1.5m 보다 작은 낱개(잔해·상자·바퀴)를 칸마다 따로 묶어 멀면 그리지 않음. 벽에 붙은 창·높은 곳·전장 밖 배경은 그대로 */
const LOWCUT = async W => { if (GFX.qi() !== 0) return; const v = new THREE.Vector3(), far = [], FAR = 29; for (const m of W.stat.slice()) { const u = m.userData; if (u.kind !== 'tile' || u.lod !== 0 || /\d\d|9/.test(m.name.split('|')[3])) continue;
  const g = m.geometry, P = g.attributes.position, I = g.index.array, ids = new Map(), w = new Int32Array(P.count), par = [], X = []; m.updateMatrixWorld(true);
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); const k = Math.round(v.x * 200) + ',' + Math.round(v.y * 200) + ',' + Math.round(v.z * 200); let q = ids.get(k); if (q == null) { q = par.length; ids.set(k, q); par.push(q); X.push(v.x, v.y, v.z); } w[i] = q; }
  const root = a => { while (par[a] !== a) a = par[a] = par[par[a]]; return a; }; for (let i = 0; i < I.length; i += 3) { const a = root(w[I[i]]); par[root(w[I[i + 1]])] = a; par[root(w[I[i + 2]])] = a; }
  const C = new Map(); for (let i = 0; i < I.length; i++) { const r = root(w[I[i]]), q = w[I[i]] * 3; let c = C.get(r); if (!c) C.set(r, c = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]); for (let k = 0; k < 3; k++) { c[k] = Math.min(c[k], X[q + k]); c[k + 3] = Math.max(c[k + 3], X[q + k]); } }
  const small = c => { const d = [c[3] - c[0], c[4] - c[1], c[5] - c[2]]; return Math.hypot(...d) < 1.5 && Math.min(...d) > .07 && c[1] < 6; }, A = [], B = []; for (const [r, c] of C) C.set(r, small(c)); for (let i = 0; i < I.length; i += 3) (C.get(root(w[I[i]])) ? B : A).push(I[i], I[i + 1], I[i + 2]);
  if (B.length < 900) continue; g.setIndex(A); const q = new THREE.BufferGeometry(); for (const n in g.attributes) q.setAttribute(n, g.attributes[n]); q.setIndex(B); const b = new THREE.Box3(); for (const i of B) b.expandByPoint(v.fromBufferAttribute(P, i)); q.boundingBox = b; q.boundingSphere = b.getBoundingSphere(new THREE.Sphere());
  const r = new THREE.Mesh(q, m.material), c = q.boundingSphere.clone().applyMatrix4(m.matrixWorld); r.name = m.name + '|s'; r.matrixAutoUpdate = false; r.matrix.copy(m.matrix); r.receiveShadow = m.receiveShadow; r.userData = { ...u, c: c.center, r: c.radius }; m.parent.add(r); r.updateMatrixWorld(true); W.stat.push(r); far.push(r); await new Promise(z => setTimeout(z)); }
  let t = 0; W.anim.push(dt => { if ((t -= dt) > 0) return; t = .2; const lo = GFX.qi() === 0; for (const r of far) r.visible = !lo || Math.hypot(r.userData.c.x - cam.position.x, r.userData.c.z - cam.position.z) < FAR; }); };
MAPBUILD.ruin = (W, rng) => buildMap(W, 'ruin', rng, { setup: async (W, J) => { await MAPINST(W, J); LEAFLIT(W); await LOWCUT(W); } });
