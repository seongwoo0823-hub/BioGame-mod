/* 쓸 수 있는 것 시험: 문을 열고 닫으며 충돌이 바뀌는지, 발전기를 켜면 둘째 빛으로 바뀌는지, 부서지는 것이 부서지는지 */
(async () => {
  const W = G.W, R = { id: W.id, doors: [], uses: [], err: [] }, wait = ms => new Promise(r => setTimeout(r, ms));
  for (const s of W.stations || []) try {
    if (s.door && s.door.set) { const n0 = W.boxes.length, v0 = W.boxV, on = !!s.door.on; s.door.set(!on); await wait(700); const n1 = W.boxes.length, on1 = !!s.door.on, v1 = W.boxV; s.door.set(on); await wait(700); R.doors.push([s.name || s.kind, on, on1, n0, n1, W.boxes.length, v1 !== v0, !!s.door.on === on]); }
    else R.uses.push([s.name || s.kind || s.k, Object.keys(s).slice(0, 14).join(',')]);
  } catch (e) { R.err.push(String(e).slice(0, 160)); }
  R.brk = (W.breaks || W.breakables || []).length; R.keys = Object.keys(W).join(',');
  await fetch('/save?name=shots/C/use_' + W.id + '.json', { method: 'POST', body: JSON.stringify(R) });
})()
