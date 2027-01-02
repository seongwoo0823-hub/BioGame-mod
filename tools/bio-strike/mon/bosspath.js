/* 보스 길찾기 시험(화면 없이 계산만). await BP('이름', [[보스 x,z,y], …], [[사람 x,z,y], …], 초) → shots/mon/<이름>.json. 사람 자리를 비우면 맵의 시작 자리들을 씀 */
window.BP = async (out, from, to, sec = 90) => {
  clearMenu(); await loadModel('boss'); const P = G.player, W = G.W, R = [], hp = P.hp; G.frozen = false; G.state = 'play'; if (!from) from = [[W.bossPos.x, W.bossPos.z, W.bossPos.y]]; if (!to) to = W.spawns.map(s => Array.isArray(s) ? s : [s.x, s.z, s.y || 0]);
  for (const a of from) for (const p of to) {
    for (const m of G.monsters.slice()) { m.g.root.removeFromParent(); } G.monsters.length = 0; P.pos.set(p[0], PHYS.floorAt(W, p[0], p[1], .3, (p[2] || 0) + 1), p[1]); const px = P.pos.x, py = P.pos.y, pz = P.pos.z;
    const m = spawnMonster('boss', a[0], a[1], { aware: 1 }); if (a[2] != null) m.foot.y = PHYS.floorAt(W, a[0], a[1], .3, a[2] + 1); m.grow = .99; let T = 0, got = null, still = 0, worst = 0, wall = 0, thin = 0, near = 1e9, far = 0, lx = m.foot.x, lz = m.foot.z, ms = 0, mx = 0; const tr = [];
    while (T < sec) {
      T += 1 / 60; G.time += 1 / 60; P.hp = hp; P.alive = true; P.pos.set(px, py, pz); P.vel.set(0, 0, 0); m.atk.summon = 99; const t0 = performance.now(); updateMonsters(1 / 60); const dt = performance.now() - t0; ms += dt; mx = Math.max(mx, dt); const d = Math.hypot(px - m.foot.x, pz - m.foot.z); near = Math.min(near, d);
      if (m.e.r < .9) thin++; if (MONS(m.foot.x, m.foot.y + 1.3, m.foot.z)) wall++; if (Math.hypot(m.foot.x - lx, m.foot.z - lz) > 1) { lx = m.foot.x; lz = m.foot.z; still = 0; } else if (d > 5) worst = Math.max(worst, still += 1 / 60);
      if (Math.round(T * 60) % 300 === 0) tr.push([+m.foot.x.toFixed(1), +m.foot.y.toFixed(1), +m.foot.z.toFixed(1)]); if (d < 4.6 && Math.abs(m.foot.y - py) < 1.5) { got = +T.toFixed(1); break; }
    }
    R.push({ from: a, to: [+px.toFixed(1), +pz.toFixed(1), +py.toFixed(1)], got, still: +worst.toFixed(1), near: +near.toFixed(1), wall, thin: +(thin / 60).toFixed(1), ms: +(ms / T / 60).toFixed(2), mx: +mx.toFixed(1), tr: got ? undefined : tr }); await new Promise(r => setTimeout(r, 0));
  }
  await fetch('/save?name=' + encodeURIComponent('shots/mon/' + out + '.json'), { method: 'POST', body: JSON.stringify(R) });
};
