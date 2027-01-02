/* 무엇이 면을 쓰는지: 시작 자리마다 8방향에서 시야에 든 것을 종류별로 더하고, 가장 나쁜 곳의 내역을 저장 */
(async () => {
  const W = G.W, c = cam, fr = new THREE.Frustum(), m4 = new THREE.Matrix4(), sp = new THREE.Sphere(), out = [], wait = ms => new Promise(r => setTimeout(r, ms)), gl = c.parent; let worst = null;
  const sc = W.group.parent || scene; const S = W.spawns.map(p => p.x != null ? [p.x, p.y, p.z] : [p[0], p[2] || 0, p[1]]), D = [[1e9, -1e9, -1e9], [1e9, 30, 12], [1e9, 52, 30]][GFX.qi()];
  const test = new THREE.PerspectiveCamera(c.fov, c.aspect, .05, c.far);
  for (const [x, y, z] of S) for (let k = 0; k < 8; k++) {
    test.position.set(x, y + 1.65, z); test.rotation.set(0, k * Math.PI / 4, 0); test.updateMatrixWorld(true); test.matrixWorldInverse.copy(test.matrixWorld).invert(); fr.setFromProjectionMatrix(m4.multiplyMatrices(test.projectionMatrix, test.matrixWorldInverse));
    const R = {}; let t = 0, n = 0; const add = (a, v) => { const r = R[a] = R[a] || [0, 0]; r[0] += v; r[1]++; t += v; n++; };
    const go = o => { if (o !== W.group && !o.visible && !(o.userData.lod)) return; if (o.isMesh && o.geometry) { const g = o.geometry, u = o.userData, cnt = (g.index ? Math.min(g.index.count, g.drawRange.count) : g.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); let ok = o.visible || u.lod; if (u.lod) ok = Math.hypot(u.c.x - x, u.c.y - y - 1.65, u.c.z - z) - u.r < D[Math.min(2, u.lod)]; if (ok && o.frustumCulled) { if (o.isInstancedMesh) { if (!o.boundingSphere) o.computeBoundingSphere(); sp.copy(o.boundingSphere).applyMatrix4(o.matrixWorld); } else { if (!g.boundingSphere) g.computeBoundingSphere(); sp.copy(g.boundingSphere).applyMatrix4(o.matrixWorld); } ok = fr.intersectsSphere(sp); } if (ok) add(u.lod != null ? 'map' + u.lod + (/9/.test(o.name.split('|')[3] || '') ? 'far' : '') : o.isInstancedMesh ? 'inst ' + Math.round(cnt / o.count) + 'x' + o.count : 'other ' + (o.name || o.parent && o.parent.name || o.type), cnt); } for (const q of o.children) go(q); };
    go(sc); out.push(Math.round(t)); if (!worst || t > worst.t) worst = { t: Math.round(t), n, at: [x, y, z, k * 45], R };
  }
  out.sort((a, b) => a - b); worst.R = Object.entries(worst.R).sort((a, b) => b[1][0] - a[1][0]).slice(0, 22).map(([k, v]) => k + ':' + Math.round(v[0]) + '/' + v[1]);
  await fetch('/save?name=shots/C/cost_' + W.id + '_' + GFX.qi() + '.json', { method: 'POST', body: JSON.stringify({ mid: out[out.length >> 1], max: out[out.length - 1], worst }) });
})()
