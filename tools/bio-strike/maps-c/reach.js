/* 감염체가 그 자리까지 올 수 있는지: 사람이 설 자리마다 길 찾기를 거꾸로 펴서, 감염체 자리 가운데 못 오는 것을 적음 (walk.js 는 내려가는 쪽만 봄) */
(async () => {
  const W = G.W, n = G.nav, P = s => s.x != null ? { x: s.x, y: s.y || 0, z: s.z } : { x: s[0], z: s[1], y: s[2] || 0 }, M = (W.mspawns || []).map(P), R = { id: W.id, bad: [] }; let k = 0;
  for (const [w, L] of [['spawn', W.spawns], ['pick', W.pickSpots]]) for (const s of L) { const h = P(s), f = n.field(h, G.time + 99 + k++); let c = 0; for (let i = 0; i < f.length; i++) if (f[i] < 60000) c++; if (c < 1000) R.bad.push([w, h.x, h.y, h.z, c]); R.n = k; R.min = Math.min(R.min || 1e9, c); }
  await fetch('/save?name=shots/C/reach_' + W.id + '.json', { method: 'POST', body: JSON.stringify(R) });
})()
