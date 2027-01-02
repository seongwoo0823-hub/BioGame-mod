/* 진짜 Nav 의 높이·거리를 통째로 저장(촬영 도구의 js= 로 부름). 읽는 쪽: navsee.py */
(async () => {
  const W = G.W, n = W.nav || G.nav || new Nav(W); for (const s of W.stations || []) s.door && s.door.set && s.door.set(true);
  const a = W.spawns[0], h = a.x != null ? { x: a.x, y: a.y, z: a.z } : { x: a[0], z: a[1], y: a[2] || 0 }, f = n.field(h, 0);
  const R = { id: W.id, N: n.N, S: n.S, home: h, lv: [...n.lv].map(v => +v.toFixed(2)), f: [...f], top: [...n.top].map(v => +v.toFixed(2)), boxes: W.boxes.map(b => [b.minx, b.miny, b.minz, b.maxx, b.maxy, b.maxz, b.door ? 1 : 0].map(v => +v.toFixed(2))) };
  await fetch('/save?name=shots/C/nav_' + W.id + '.json', { method: 'POST', body: JSON.stringify(R) });
})()
