/* 군인 시험: shot.sh "view=1&out=E/x&scripts=/games/bio-strike/mods.js,/games/bio-strike/tools.js,/games/bio-strike/rig.js,/games/bio-strike/men/gear.js,/tools/bio-strike/men/test.js&js=await MT.one('tcell','run',{gun:'rifle'})&t=..."
   동작: stand run sprint walk strafe back crouch cwalk slide jump reload melee throw swap ads fire up down idle hit die0~3 · MT.row(ids, 동작, 옵션) 여러 명 */
document.head.prepend(Object.assign(document.createElement('base'), { href: '/games/' })); // 총 파일은 games/ 기준 경로
window.MT = {
  async one(id, act, o = {}) { return this.row([id], act, o); },
  async row(ids, act, o = {}) {
    await BSRig.load(ids); if (window.BSTools && BSTools.load) await BSTools.load(o.gun === null ? [] : [o.gun || 'rifle']); const L = []; let n = 0;
    for (const id of ids) { const H = BSRig.human(id, (o.gears && o.gears[n]) || o.gear), g = o.gun === null ? null : o.gun || 'rifle'; if (g && window.BSTools) { const q = BSTools.get(g, 'world', o.kit || {}); H.gun = q; H.gunId = g; H.grip = q.userData.grip; H.gunMount.add(q); } if (o.lod != null) H.forceLod = o.lod; H.root.position.x = (n - (ids.length - 1) / 2) * (o.gap || 1.1); H.act0 = Array.isArray(act) ? act[n] : act; obj.add(H.root); L.push(H); n++; }
    MT.L = L; MT.slip = 0; MT.pen = []; window.VTICK = (t, dt) => { for (const H of L) MT.step(H, H.act0, t, dt, o); };
    for (let i = 0; i < 60; i++) for (const H of L) MT.step(H, H.act0, i / 60 - 1, 1 / 60, o); return L;
  },
  step(H, a, t, dt, o) {
    const r = H.root, v = (f, s) => { const c = Math.cos(r.rotation.y), n = Math.sin(r.rotation.y); H.wx = (H.wx || 0) + (f * n + s * c) * dt; H.wz = (H.wz || 0) + (f * c - s * n) * dt; }, u = { pitch: 0, ground: true, yawRate: 0 }; if (H.bx == null) { H.bx = r.position.x; H.bz = r.position.z; }
    const S = { walk: [2.4, 0], run: [6, 0], sprint: [8.6, 0], strafe: [0, 5], strafeR: [0, -5], back: [-4.6, 0], diag: [4.2, 4.2], cwalk: [2.8, 0] }[a]; if (S) v(S[0], S[1]); if (a === 'sprint') u.sprint = true; if (/^c/.test(a)) u.crouch = true; if (a === 'slide') { v(7, 0); u.slide = t > 0; } if (a === 'ads' || o.ads) u.ads = true; if (a === 'up') u.pitch = .6; if (a === 'down') u.pitch = -.6; if (o.pitch) u.pitch = o.pitch; if (a === 'jump') { const k = (t % 1); r.position.y = t > 0 && k < .7 ? Math.max(0, 5.2 * k - 8 * k * k) : 0; u.ground = r.position.y <= 0; v(4, 0); }
    if (a !== 'idle') H.calm = 0; if (t > 0 && !H.done) { H.done = 1; if (/^(reload|melee|throw|swap)$/.test(a)) H.play(a, { reload: o.dur || 2.2, melee: .55, throw: .7, swap: .45 }[a]); if (a === 'hit') H.hit(0, -1, 1); if (a === 'hitL') H.hit(1, 0, 1); if (/^die/.test(a)) { const d = [[0, -1], [0, 1], [1, 0], [-.7, -.7]][+a[3] || 0]; H.die(d[0], d[1]); } } if (a === 'fire' && t > 0 && Math.floor(t * 10) !== Math.floor((t - dt) * 10)) H.fire(1);
    const p = H.s.P, J = H.s.J, sv = [r.position.x, r.position.z]; r.position.x = H.bx + (H.wx || 0); r.position.z = H.bz + (H.wz || 0); H.update(dt, u); /* 미끄러짐: 디딘 발목의 세계 좌표 이동 */ r.updateMatrixWorld(true); H.ank = H.ank || [new THREE.Vector3(), new THREE.Vector3()]; ['ftL', 'ftR'].forEach((n, i) => { const w = H.s.B[J[n]].getWorldPosition(new THREE.Vector3()), f = H.st.f[i]; if (f.u < 0 && H.pu && H.pu[i] < 0 && H.st.pw > .95 && u.ground && !H.dead && t > 0) MT.slip = Math.max(MT.slip, Math.hypot(w.x - H.ank[i].x, w.z - H.ank[i].z) / dt); H.ank[i].copy(w); }); H.pu = H.st.f.map(f => f.u);
    r.position.x = H.bx; r.position.z = H.bz; if (o.at) o.at(H, t);
  },
  // 수치 검사: 발 미끄러짐(m/s)과 쓰러진 뒤 골반·머리 높이
  async meas(id) {
    const out = []; for (const a of ['walk', 'run', 'sprint', 'strafe', 'back', 'diag', 'cwalk']) { const L = await MT.row([id || 'tcell'], [a], {}); window.VTICK = null; MT.slip = 0; const all = []; for (let i = 0; i < 180; i++) { MT.slip = 0; MT.step(L[0], a, i / 60 + .001, 1 / 60, {}); if (MT.slip) all.push(MT.slip); } all.sort((x, y) => x - y); out.push(a + ' ' + (all[all.length >> 1] || 0).toFixed(2) + '/' + (all[all.length * .95 | 0] || 0).toFixed(2)); L[0].root.parent.remove(L[0].root); }
    const L = await MT.row([id || 'tcell'], ['stand'], {}); window.VTICK = null; const H = L[0], bad = []; for (let k = 0; k < 48; k++) { H.reset(); H.done = 0; for (let i = 0; i < 30; i++) MT.step(H, 'run', -1, 1 / 60, {}); const d = k % 4; for (let i = 0; i < 240; i++) MT.step(H, 'die' + d, i / 60 + .001, 1 / 60, {}); const P = H.s.P, J = H.s.J; bad.push([d, H.rag.kind, P[J.hip].y, P[J.chest].y, P[J.head].y, Math.min(P[J.ftL].y, P[J.ftR].y)].map(x => +x.toFixed(2)).join(' ')); }
    console.warn('SLIP ' + out.join(' | ')); console.warn('DIE ' + bad.join(' | ')); return L;
  }
};
