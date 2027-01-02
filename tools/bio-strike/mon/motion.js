/* 동작 시험: view.html 에 scripts 로 넣고 js=await MT('virus','walk',1.4) 로 부른다. 카메라는 감염체를 따라가고 바닥 눈금(0.5m)은 세계에 고정 */
window.MT = async (type, mode, sp) => {
  await BSGerm.load(type); const g = window.g = BSGerm.make(type), a = mode.split(':'), L = THREE.PerspectiveCamera.prototype.lookAt, v = new THREE.Vector3(); scene.add(g.root); let t = 0, n = 0;
  const gr = new THREE.GridHelper(60, 120, 0x222222, 0x4a4a4a); gr.position.y = .003; scene.add(gr); if (a.includes('far')) g.lod(2);
  THREE.PerspectiveCamera.prototype.lookAt = function (x, y, z) { if (this !== window.cam) return L.call(this, x, y, z); this.position.z += g.root.position.z; return L.call(this, v.copy(x).setZ(x.z + g.root.position.z)); };
  const P = g.foot = [], st = dt => {
    t += dt; g.root.position.z += (g.dead ? 0 : sp) * dt; if (a[0] === 'turn') g.root.rotation.y = Math.sin(t * 1.5) * 1.6;
    if (t >= .5 && !n) { n = 1; if (a[0] === 'act') g.play(a[1], +a[2] || 1); if (a[0] === 'die') g.die(a[2] ? +a[2] : 0, a[3] ? +a[3] : -1, type === 'boss', a[1]); if (a[0] === 'hit') g.hit(+a[1] || 0, +a[2] || -1, +a[3] || .4); }
    g.update(dt, { ground: a[0] !== 'air', climb: a[0] === 'climb', spin: a[0] === 'spin' ? 12 : 0, grow: a[0] === 'spawn' ? Math.min(1, t / 1.5) : 1, tele: a[0] === 'tele' ? Math.min(1, t) : 0 });
  }; window.VTICK = T => { while (t < T) st(1 / 60); };
};
/* 모두 한 줄로 세움: js=await ML('virus,staph,…') */
window.ML = async ids => { const L = ids.split(','), W = L.map(i => i === 'boss' ? 2.9 : /phage|corona|adeno|bacteria|hpylori/.test(i) ? 1.75 : 1.3); let x = -W.reduce((a, b) => a + b) / 2, t = 0; await Promise.all(L.map(i => BSGerm.load(i))); const A = L.map((i, k) => { const g = BSGerm.make(i); g.root.position.x = x + W[k] / 2; x += W[k]; scene.add(g.root); return g; }); window.VTICK = T => { while (t < T) { t += 1 / 60; A.forEach((g, i) => g.update(1 / 60 * (1 + i * .03), { ground: true, grow: 1 })); } }; };
