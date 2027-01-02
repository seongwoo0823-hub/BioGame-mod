/* 몸 검사(화면 없이 점 위치 계산). await BODY('이름','virus,staph') → shots/mon/<이름>.json
   종류마다: act(공격·맞음·등장 중 바닥 아래로 가장 깊은 값과 그 뼈, mm), die(쓰러짐 여섯 방식: 가장 깊은 값·멈춘 뒤 가장 낮은 값과 그 뼈·멈춘 뒤 움직임), bend(무릎·팔꿈치가 반대로 꺾인 정도, 도) */
window.BODY = async (out, ids, o = {}) => {
  const V = new THREE.Vector3(), R = {}, D = 180 / Math.PI;
  const verts = g => { const m = g.mesh[0], p = m.geometry.attributes.position, si = m.geometry.attributes.skinIndex, sw = m.geometry.attributes.skinWeight, st = o.step || 3, L = []; for (let i = 0; i < p.count; i += st) L.push(i); return { m, si, sw, L }; };
  const low = (g, K) => { g.root.updateMatrixWorld(true); K.m.skeleton.update(); let y = 9, b = 0; for (const i of K.L) { K.m.getVertexPosition(i, V).applyMatrix4(K.m.matrixWorld); if (V.y < y) { y = V.y; b = i; } } let k = 0; for (let j = 1; j < 4; j++) if (K.sw.getComponent(b, j) > K.sw.getComponent(b, k)) k = j; return [Math.round(y * 1000), K.m.skeleton.bones[K.si.getComponent(b, k)].name]; };
  // 무릎이 거꾸로 꺾였는지: 허벅지×정강이가 몸의 오른쪽 축과 같은 쪽이어야 함
  const bend = g => { const { J, P, W } = g; if (J.uaL === undefined) return 0; let w = 0, wn = ''; const a = new THREE.Vector3(), b = new THREE.Vector3(), f = new THREE.Vector3(); for (const s of 'LR') { a.subVectors(P[J['ll' + s]], P[J['ul' + s]]).normalize(); b.subVectors(P[J['ft' + s]], P[J['ll' + s]]).normalize(); const an = a.angleTo(b) * D; f.set(1, 0, 0).applyQuaternion(W[J.hip]); if (a.cross(b).normalize().dot(f) < -.25 && an > 12 && an > w) { w = an; wn = 'll' + s; } } return [Math.round(w), wn]; };
  for (const id of ids.split(',')) {
    await BSGerm.load(id); const C = BSGerm.CFG[id], r = R[id] = { act: {}, die: {}, bend: {} };
    const run = (fn, T, every) => { const g = BSGerm.make(id); scene.add(g.root); const K = verts(g); g.root.position.set(0, 0, 0); let t = 0, mn = [9999, ''], bw = [0, ''], n = 0; const end = {}; fn.init && fn.init(g); while (t < T) { t += 1 / 60; fn.step(g, t); if (++n % every === 0) { const l = low(g, K); if (l[0] < mn[0]) mn = [...l, +t.toFixed(2)]; const b = bend(g); if (b[0] > bw[0]) bw = [...b, +t.toFixed(2)]; } } end.mn = mn; end.bw = bw; K.L = [...Array(K.m.geometry.attributes.position.count).keys()]; end.last = low(g, K); g.root.removeFromParent(); g.dispose(); return end; };
    const acts = [...new Set([...C.atk, 'roar', 'stagger', 'alert'])]; for (const a of acts) { let on = 0; const e = run({ step: (g, t) => { if (t > .5 && !on) { on = 1; g.play(a, 1); g.act = a; } g.update(1 / 60, { ground: true, grow: 1 }); } }, 1.7, 4); r.act[a] = e.mn; if (e.bw[0]) r.bend[a] = e.bw; }
    { let on = 0; const e = run({ step: (g, t) => { if (t > .5 && !on) { on = 1; g.hit(0, -1, .5); } g.update(1 / 60, { ground: true, grow: 1 }); } }, 1.5, 4); r.act.hit = e.mn; if (e.bw[0]) r.bend.hit = e.bw; }
    { const e = run({ step: (g, t) => g.update(1 / 60, { ground: true, grow: Math.min(1, t / 1.5) }) }, 2.2, 4); r.act.spawn = e.mn; if (e.bw[0]) r.bend.spawn = e.bw; }
    { const e = run({ step: (g, t) => { g.root.position.z += .025; g.update(1 / 60, { ground: true, grow: 1 }); } }, 2, 4); r.act.walk = e.mn; if (e.bw[0]) r.bend.walk = e.bw; }
    for (const [k, x, z] of [['drop', 0, -1], ['back', 0, -1], ['back', 1, 0], ['twist', .5, -.9], ['knees', 0, 1], ['trip', 0, 1], ['blast', -.7, -.7]]) { let on = 0; const e = run({ step: (g, t) => { if (k === 'trip' && t < .5) g.root.position.z += .05; if (t > .5 && !on) { on = 1; g.die(x, z, id === 'boss', k); } g.update(1 / 60, { ground: true, grow: 1 }); } }, id === 'boss' ? 5.5 : 4.9, 6); r.die[k + (x === 1 ? 'S' : '')] = [e.mn[0], e.mn[1], '>', ...e.last]; if (e.bw[0]) r.bend['die ' + k] = e.bw; }
    await new Promise(r => setTimeout(r, 0));
  }
  await fetch('/save?name=' + encodeURIComponent('shots/mon/' + out + '.json'), { method: 'POST', body: JSON.stringify(R) });
};
