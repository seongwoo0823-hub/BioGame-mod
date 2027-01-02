/* 쓸 것 시험: 문·셔터·밸브·경보·전기를 모두 눌러 보고, 열리면 지나갈 수 있고 닫히면 막히는지, 부수면 사라지는지 봄. walk.js 와 같은 방법으로 부름 */
(async () => {
  const W = G.W, R = { map: W.id, n: {}, bad: [] }, run = s => { for (let t = 0; t < s; t += .05) for (const f of [...W.anim]) f(.05); };
  const hit = S => W.boxes.filter(b => b.maxx > S.x - .2 && b.minx < S.x + .2 && b.maxz > S.z - .2 && b.minz < S.z + .2 && b.maxy > S.y + .5 && b.miny < S.y + 1.6).length;
  run(.3);
  for (const S of W.stations) {
    R.n[S.kind] = (R.n[S.kind] || 0) + 1;
    try {
      if (S.door) { S.door.set(0); run(2.5); const a = hit(S); S.door.set(1); run(2.5); const b = hit(S); S.door.set(0); run(2.5); const c = hit(S); if (!a || b || !c) R.bad.push([S.name, +S.x.toFixed(1), S.y, +S.z.toFixed(1), a, b, c]); }
      else if (['valve', 'alarm', 'gen'].includes(S.kind)) { const tx = W.power && W.stat[0].material.lightMap; S.use(); run(1); if (S.kind === 'gen' && W.power) R.power = tx !== W.stat[0].material.lightMap; }
    } catch (e) { R.bad.push([S.name, String(e)]); }
  }
  let k = 0; for (const q of W.props) { try { q.obj.visible = false; } catch (e) { R.bad.push([q.kind, String(e)]); } k++; } run(.2);
  let left = 0; W.group.traverse(m => { if (m.isInstancedMesh) for (let i = 0; i < m.count; i++) if (m.instanceMatrix.array[i * 16] || m.instanceMatrix.array[i * 16 + 2]) left++; }); R.props = k; R.left = left; for (const q of W.props) q.obj.visible = true;
  await fetch('/save?name=shots/B/use_' + W.id + '.json', { method: 'POST', body: JSON.stringify(R) });
})()
