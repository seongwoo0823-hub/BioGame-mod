/* 걷기·길찾기 시험(촬영 도구의 js= 로 부름): 실제 PHYS·Nav 로 모든 자리를 걸어가 보고 막힌 곳을 모은다.
   bash tools/bio-strike/shot.sh "out=B/walk&map=seoul&w=&js=await (0,eval)(await (await fetch('/tools/bio-strike/maps/walk.js')).text())" 110 */
(async () => {
  const W = G.W, J = W.J, R = { map: W.id }, n = G.nav || new Nav(W), P = [], mk = (x, y, z) => ({ pos: new THREE.Vector3(x, y, z), vel: new THREE.Vector3(), r: .34, h: 1.66, ground: true }), fx = v => +v.toFixed(1);
  const all = [...W.spawns.map(p => ['spawn', ...p]), ...W.mspawns.map(p => ['mspawn', ...p]), ...(W.pickSpots || []).map(p => ['pick', ...p])].map(a => a[1] && a[1].x != null ? [a[0], a[1].x, a[1].z, a[1].y] : a), O = J.objs || {};
  for (const k of ['gens', 'swab', 'route']) for (const q of O[k] || []) all.push([k, q[0], q[2], q[1]]); for (const k of ['reach', 'boss']) if (O[k]) all.push([k, O[k][0], O[k][2], O[k][1]]);
  const free = (x, y, z, r = .34, h = 1.6) => W.boxes.filter(b => !b.door && b.maxx > x - r && b.minx < x + r && b.maxz > z - r && b.minz < z + r && b.maxy > y + .47 && b.miny < y + h);
  R.inBox = all.filter(a => free(a[1], a[3], a[2]).length).map(a => [...a, free(a[1], a[3], a[2]).map(b => [fx(b.minx), fx(b.maxx), fx(b.miny), fx(b.maxy), fx(b.minz), fx(b.maxz)])[0]]);
  R.noFloor = all.filter(a => Math.abs(PHYS.floorAt(W, a[1], a[2], .2, a[3] + .3) - a[3]) > .25).map(a => [...a, fx(PHYS.floorAt(W, a[1], a[2], .2, a[3] + .3))]);
  for (const s of W.stations || []) s.door && s.door.set && s.door.set(1); for (let t = 0; t < 3; t += .05) for (const f of [...W.anim]) f(.05);   // 열린 문짝도 걸리는지 봄
 
  const home = W.spawns[0], h = home.x != null ? home : { x: home[0], z: home[1], y: home[2] || 0 }, f = n.field(h, 0), val = (x, y, z) => { const i = n.node(x, y, z); return i < 0 ? -1 : f[i]; };
  R.unreach = all.filter(a => { const v = val(a[1], a[3], a[2]); return v < 0 || v > 60000; });
  // 높은 자리로 올라가는 길
  R.noUp = all.filter(a => Math.abs(a[3] - (h.y || 0)) > 1).filter(a => { const g = n.field({ x: a[1], y: a[3], z: a[2] }, 0); if (!g) return true; const i = n.node(h.x, h.y, h.z), v = g[i]; n.cache.clear(); return !(v < 60000); });
  // 길 따라 실제로 걷기
  const d = {}; R.stuck = []; R.fell = 0; for (const a of all) { const e = mk(a[1], a[3] + .05, a[2]); let t = 0, st = 0, lx = e.pos.x, lz = e.pos.z; for (; t < 150; t += .033) { const ok = n.dir(f, e.pos, d); if (Math.hypot(e.pos.x - h.x, e.pos.z - h.z) < 1.6 && Math.abs(e.pos.y - h.y) < 1.5) break; if (!ok) { st = 9; break; } e.vel.x = d.x * 4.5; e.vel.z = d.z * 4.5; e.vel.y -= 18 * .033; PHYS.move(W, e, .033, .8); if (Math.round(t / .033) % 45 === 44) { if (Math.hypot(e.pos.x - lx, e.pos.z - lz) < .5) { st++; if (st > 2) break; const r = Math.random() * 6.3; e.pos.x += Math.cos(r) * .01; } else st = 0; lx = e.pos.x; lz = e.pos.z; } } if (st > 2 || t >= 150) R.stuck.push([...a, '→', fx(e.pos.x), fx(e.pos.y), fx(e.pos.z)]); }
  // 마구 걷기: 갇힘·떨어짐, 닿은 칸 수
  const seen = new Set(), nj = []; for (let k = 0; k < 120; k++) { const a = all[k % all.length], e = mk(a[1], a[3] + .05, a[2]); let yaw = Math.random() * 6.3, t0 = 0; const s0 = new Set(); for (let t = 0; t < 2400; t++) { if (--t0 < 0 || e.hitWall && Math.random() < .25) { yaw = Math.random() * 6.3; t0 = 20 + Math.random() * 120; } if (e.ground && Math.random() < .01) e.vel.y = 6.2; e.vel.x = Math.sin(yaw) * 6; e.vel.z = Math.cos(yaw) * 6; e.vel.y -= 18 * .033; PHYS.move(W, e, .033); const c = Math.floor(e.pos.x) + ',' + Math.round(e.pos.y / 3) + ',' + Math.floor(e.pos.z); seen.add(c); s0.add(c); if (Math.abs(e.pos.x) > W.S + .6 || Math.abs(e.pos.z) > W.S + .6 || e.pos.y < (W.floorY || 0) - .1) { R.fell++; nj.push([fx(e.pos.x), fx(e.pos.y), fx(e.pos.z)]); break; } } if (s0.size < 12) R.stuck.push(['rand', s0.size, fx(e.pos.x), fx(e.pos.y), fx(e.pos.z)]); }
  R.cells = seen.size; R.out = nj.slice(0, 8); let ok = 0, cut = []; for (let i = 0; i < n.lv.length; i++) if (Math.abs((((i / 3) | 0) % n.N) - n.S + .5) < W.S && Math.abs((((i / 3) | 0) / n.N | 0) - n.S + .5) < W.S) if (n.lv[i] > -50 && n.lv[i] !== -1 || n.lv[i] === 0) { if (f[i] < 60000) ok++; else { const c = (i / 3) | 0; cut.push([c % n.N - n.S, fx(n.lv[i]), ((c / n.N) | 0) - n.S]); } }
  R.navOk = ok; R.navCut = cut.length; const ly = {}; for (const c of cut) { const k = Math.floor(c[0] / 6) * 6 + ',' + c[1] + ',' + Math.floor(c[2] / 6) * 6; ly[k] = (ly[k] || 0) + 1; } R.cutAt = Object.entries(ly).sort((a, b) => b[1] - a[1]).slice(0, 24).map(q => q.join(':')).join('  ');
  await fetch('/save?name=shots/B/walk_' + W.id + '.json', { method: 'POST', body: JSON.stringify(R) });
})()
