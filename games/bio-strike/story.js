/* 바이오 스트라이크 이야기 임무 · 생존 · 봇 훈련 시작 · 대사창.
   이야기 한 장 = CHAPTERS[i].steps 를 차례로 진행: waves(무리) swab(검체) gens(장비 켜기) hold(거점) escort(호위) reach(이동) boss */
'use strict';
function startBots(cfg) {
  G.lastBotCfg = cfg; const players = [{ id: 'me', name: SET.nick, ch: SET.ch, team: 0, kit: SHOP.kits(), gear: SHOP.gearOf(SET.ch) }], used = new Set(), tdm = cfg.mode === 'tdm';
  for (let i = 0; i < cfg.bots; i++) { let n; do { n = pick(BOT_NAMES); } while (used.has(n) && used.size < BOT_NAMES.length); used.add(n); players.push({ id: 'bot' + i, name: n, ch: pick(CHAR_IDS), bot: true, team: tdm ? (i % 2 ? 0 : 1) : 0 }); }
  return startArena({ mode: cfg.mode, map: cfg.map, seed: 11, dur: 300, killLimit: tdm ? 30 : 20, net: 'off', me: 'me', players, botDiff: cfg.diff });
}
/* 모델과 전장을 받는 동안 상식 화면을 보여 줌. 끝나면 {k: 화면 번호} 또는 null */
async function openMap(id, seed, types, o) {
  if (G.busy) return null; G.busy = true; menuTok++; const k = LOAD.show(Object.assign({ map: id }, o));
  try { const got = await Promise.all([...new Set(types)].map(t => loadModel(t).then(() => 1, e => (console.warn('모델을 받지 못함', t, e && e.message), 0)))); if (types.length && (!got.includes(1) || types.includes('boss') && !isReady('boss') && o && o.boss)) { G.busy = false; LOAD.hide(k); toast('모델을 불러오지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요.'); return null; } clearGame(); G.mode = 'menu'; G.state = 'menu'; G.player = null; document.body.classList.remove('ingame'); ['#hud', '#touch', '#result', '#pause', '#dialog'].forEach(s => $(s).classList.add('hidden')); await loadWorld(mapKey(id), seed); G.busy = false; return { k }; }
  catch (e) { console.error(e); G.busy = false; LOAD.hide(k); toast('전장을 불러오지 못했습니다. 다시 눌러 주세요.'); return null; }
}
// 파일 하나를 못 받아도 판이 막히지 않게, 준비된 다른 감염체로 바꿔 내보냄
const isReady = t => MDL.ready.has(t) && (!MON[t].split || MDL.ready.has(MON[t].split));
// 보스전을 이어서 할 때는 보스에게서 떨어진 땅 위의 자리에서 시작
function bossStart(W) { const b = W.objs && W.objs.boss; if (!b) return W.spawns[0]; const c = Array.isArray(b[0]) ? b[0] : b, v = s => { const d = Math.hypot(s[0] - c[0], s[1] - c[2]); return (d > 36 ? 72 - d : d) - Math.abs((s[2] || 0) - c[1]) * 6; }; return W.spawns.slice().sort((a, q) => v(q) - v(a))[0]; }
// 같은 임무에서 거듭 쓰러지면 적의 공격을 조금씩 낮춤 (한 번에 12%, 많아야 48%)
const _spawnMon = spawnMonster;
spawnMonster = function (...a) { const m = _spawnMon(...a), S = G.story, n = S && S.cp && S.cp.step === S.si && S.cp.tries; if (m && n) m.dmgMul *= 1 - .12 * Math.min(4, n); if (m && S && m.type === 'boss') m.dmgMul *= .8; return m; };
const subType = t => isReady(t) ? t : ['virus', 'bacteria', 'adeno', ...Object.keys(MON)].find(q => q !== 'boss' && isReady(q)) || t;
function soloPlayer(guns) { const p = G.player = makePlayer(SET.ch, guns); SHOP.equip(p); buildViewmodels(SET.ch, p.kits, p.gear); return p; }

/* ===================== 이야기 ===================== */
const storyTypes = ch => { const s = new Set(); for (const q of ch.steps) { for (const w of q.waves || []) for (const [t] of w) s.add(t); for (const [t] of q.pool || []) s.add(t); if (q.k === 'boss') ['boss', 'virus', 'phage', 'prion'].forEach(t => s.add(t)); } for (const t of [...s]) if (MON[t].split) s.add(MON[t].split); return [...s]; };
// from: 쓰러진 단계부터 이어서 할 때 {step, score, kills, dmg, t}
async function startStory(ci, from) {
  const ch = CHAPTERS[ci]; SFX.init(); const L = await openMap(ch.map, 100 + ci, storyTypes(ch), { boss: ch.steps.some(q => q.k === 'boss'), s: `${ch.id}장 · ${MAPS[ch.map].name}`, t: ch.title }); if (!L) return;
  const W = G.W, p = soloPlayer(ch.weapons), s = from && ch.steps[from.step] && ch.steps[from.step].k === 'boss' ? bossStart(W) : W.spawns[0]; placeAt(p, s[0], s[1], s[2]); p.yaw = openYaw(p.pos, 24, 1.5, 30) + Math.PI; G.mode = 'story';
  const S = G.story = { ci, ch, si: -1, step: null, queue: [], spawnT: 0, done: false, startT: G.time, score: 0, bossDead: false, boss: null, tasks: [], once: {}, retry: !!from, from: from || null };
  if (from) { S.score = from.score; S.startT = G.time - from.t; p.kills = from.kills; p.dmgTaken = from.dmg; }
  for (const [x, z, y] of W.pickSpots.slice(0, 3)) spawnPickup(x, (y || 0) + .6, z, true);
  setupHud('story'); beginPlay(); G.frozen = true; await LOAD.hide(L.k); if (G.story !== S) return;
  const go = () => { if (G.story !== S) return; G.frozen = false; resumeLock(); SFX.play('wave'); centerMsg(`${ch.id}장`, ch.title, 2.6); nextStep(from ? from.step : 0); };
  if (from) return go(); G.state = 'dialog'; showDialog(ch.intro, go);
}
function resumeLock() { G.state = 'play'; G.hadLock = false; if (!IS_TOUCH) lockPointer(); }
/* 감염체가 나타날 자리: 너무 가깝거나 빤히 보이는 곳은 되도록 피함 */
const _ps = new V3(), _pe = new V3();
function pickMSpawn() {
  const W = G.W, p = G.player.pos; _pe.set(p.x, p.y + 1.5, p.z); let b = null, bs = -1e9;
  for (const s of W.mspawns) { const d = Math.hypot(s[0] - p.x, s[1] - p.z); let v = Math.random() * 14 - Math.max(0, d - 34) * .7; if (d < 14) v -= 40; if (d < 45) { _ps.set(s[0], (s[2] || 0) + 1.3, s[1]); if (PHYS.los(W, _pe, _ps)) v -= 16; } if (v > bs) { bs = v; b = s; } }
  if (!b) return [rand(-10, 10), rand(-10, 10)];
  for (let i = 0; i < 8; i++) { const x = b[0] + rand(-1.6, 1.6), z = b[1] + rand(-1.6, 1.6), h = b[2] || 0, y = PHYS.floorAt(W, x, z, .2, h + .6); if (Math.abs(y - h) < .6 && !PHYS.blockedAbove(W, { pos: _ps.set(x, y, z), r: .55 }, y + .05, 1.7) && PHYS.los(W, _pe.set(b[0], h + .9, b[1]), _ps.setY(y + .9))) return [x, z, b[2]]; }   // 벽 속이나 벽 너머에는 놓지 않음
  return [b[0], b[1], b[2]];
}
const maxMon = n => SET.q === 'low' ? Math.min(n, 9) : n;
const poolPick = P => { let n = 0; for (const q of P) n += q[1]; let r = Math.random() * n; for (const q of P) if ((r -= q[1]) < 0) return q[0]; return P[0][0]; };
/* ---------- 임무 자리 고르기: 전장 자료(W.objs)가 있으면 그것을, 없으면 걸어서 갈 수 있는 곳 중 서로 먼 곳 ---------- */
const navLen = (f, v) => { const n = G.nav.node(v.x, v.y, v.z); return n < 0 || !f ? 65535 : f[n]; };
function spots(n, key) {
  const W = G.W, p = G.player.pos, O = W.objs && W.objs[key], at = s => { const y = s[2] != null ? s[2] : PHYS.floorAt(W, s[0], s[1], .3, 1.2); return new V3(s[0], y, s[1]); };
  if (O && O.length) { const a = objPts(O).map(v => at([v.x, v.z, v.y])); return n >= a.length ? a : a.slice(0, n); }
  const f = G.nav.field(p, G.time + 99), C = [...W.pickSpots, ...W.spawns, ...W.mspawns].map(at).filter(v => navLen(f, v) < 60000 && navLen(f, v) > 8), R = []; for (let i = 0; i < 260 && C.length < n * 5; i++) { const x = rand(-W.S + 3, W.S - 3), z = rand(-W.S + 3, W.S - 3), v = at([x, z]), L = navLen(f, v); if (v.y < 1.3 && L > 14 && L < 60000 && !W.boxes.some(b => b.miny < v.y + 1.6 && b.maxy > v.y + .1 && x + 1 > b.minx && x - 1 < b.maxx && z + 1 > b.minz && z - 1 < b.maxz)) C.push(v); } if (!C.length) return [new V3(p.x, p.y, p.z)];
  while (R.length < n && C.length) { let b = 0, bs = -1; C.forEach((c, i) => { let d = Math.min(40, c.distanceTo(p)); for (const r of R) d = Math.min(d, c.distanceTo(r) * 1.3); if (d > bs) { bs = d; b = i; } }); R.push(C.splice(b, 1)[0]); } return R.sort((a, b) => a.distanceTo(p) - b.distanceTo(p));
}
// 전장이 정해 준 자리 [x, y, z, 방향]. 하나만 적어도 되고 여러 개도 됨
function objPts(O) { return (Array.isArray(O[0]) ? O : [O]).map(s => new V3(s[0], s[1] || 0, s[2])); }
// 벽을 보지 않게 가장 트인 쪽. n = 살펴볼 방향 수, h = 눈높이
function openYaw(v, n, h, far) { const o = new V3(v.x, v.y + h, v.z), d = new V3(); let b = 0, bd = -1; for (let i = 0; i < n; i++) { const a = i / n * TAU; let m = far; for (const e of n > 4 ? [-.2, 0, .2] : [0]) { d.set(Math.sin(a + e), 0, Math.cos(a + e)); m = Math.min(m, PHYS.ray(G.W, o, d, far)); } if (m > bd + .3) { bd = m; b = a; } } return b; }
/* ---------- 임무에 쓰는 물건 ---------- */
const OBJ_GLB = Object.fromEntries(['gen', 'cool', 'cart', 'case'].map(k => [k, 'bio-strike/obj/' + k + '.glb']));   // tools/bio-strike/ui/props.py 가 만듦. 못 받으면 아래의 단순한 모양을 그대로 씀
const OBJ_MAT = { paint: [.75, .56, .1, .5], steel: [.5, .4, .85, .25], rubber: [.16, .82, 0, .3], panel: [.9, .5, 0, 0], copper: [.4, .38, .9, 0], glass: [.9, .08, 0, 0] }, objMats = {};   // 색 배율(props.py SC) · 거침 · 금속 · 결 세기
function objMat(n) { if (objMats[n]) return objMats[n]; const [c, r, m, k] = OBJ_MAT[n] || OBJ_MAT.paint, M = GFX.mat({ rough: r, metal: m, vertexColors: true, transparent: n === 'glass', opacity: n === 'glass' ? .45 : 1 }); M.color.setRGB(c, c, c); if (k) try { const t = GFX.tex('metal'); if (t.normalMap) t.ready.then(() => { const q = t.normalMap.clone(); q.wrapS = q.wrapT = THREE.RepeatWrapping; q.repeat.set(1.6, 1.6); q.needsUpdate = true; M.normalMap = q; M.normalScale.setScalar(k); M.needsUpdate = true; }, () => {}); } catch (e) {} return objMats[n] = M; }
function storyProp(kind) {
  const g = new THREE.Group(), M = (c, r, m) => GFX.mat({ color: c, rough: r, metal: m || 0 }), dark = M('#2b2e2f', .7, .3), body = M(kind === 'gen' ? '#6a6a4c' : kind === 'cool' ? '#a9aeae' : kind === 'cart' ? '#8d9290' : '#4c5347', .62, .15), steel = M('#82878a', .38, .85), b = (w, h, d, x, y, z, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; }, cy = (r, h, x, y, z, m, ax) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 16), m); o.position.set(x, y, z); if (ax === 'x') o.rotation.z = Math.PI / 2; if (ax === 'z') o.rotation.x = Math.PI / 2; o.castShadow = true; g.add(o); return o; };
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(.035, 12, 8), new THREE.MeshBasicMaterial({ color: '#c0392b' })); g.userData = { lamp, wheels: [] }; g.add(lamp);
  if (kind === 'gen' || kind === 'cool') { b(1.5, .12, .8, 0, .06, 0, dark); b(1.36, .78, .68, 0, .52, 0, body); for (let i = 0; i < 7; i++) b(.03, .5, .02, -.5 + i * .075, .52, .35, dark); b(.34, .36, .03, .42, .6, .35, dark); b(.2, .1, .02, .42, .68, .37, M('#1d2a24', .3)); for (const x of [-.68, .68]) for (const z of [-.34, .34]) cy(.022, 1.0, x, .56, z, steel); for (const z of [-.34, .34]) cy(.022, 1.38, 0, 1.06, z, steel, 'x'); for (const x of [-.68, .68]) cy(.022, .7, x, 1.06, 0, steel, 'z'); cy(.05, .34, -.5, 1.02, -.2, dark); lamp.position.set(.42, .5, .375); }
  else if (kind === 'cart') { b(.72, .16, 1.15, 0, .34, 0, dark); b(.62, .46, .86, 0, .66, -.04, body); b(.64, .05, .9, 0, .91, -.04, steel); b(.3, .2, .02, 0, .7, .4, M('#d8dad6', .6)); b(.5, .1, .08, 0, .45, .6, dark); cy(.02, .5, -.26, 1.12, -.42, steel); for (const x of [-.4, .4]) for (const z of [-.38, .38]) { const w = cy(.19, .12, x, .19, z, M('#1b1c1c', .9), 'x'); w.userData.ax = 1; g.userData.wheels.push(w); } lamp.position.set(-.26, 1.4, -.42); }
  else { b(.52, .2, .36, 0, .1, 0, body); const l = b(.52, .07, .36, 0, .3, -.19, body); l.rotation.x = -1.15; b(.46, .01, .3, 0, .205, 0, M('#1f2322', .9)); for (let i = 0; i < 5; i++) cy(.016, .12, -.16 + i * .08, .25, 0, M('#d9dfdc', .25)); lamp.position.set(.2, .16, .19); }
  if (OBJ_GLB[kind]) GFX.load(OBJ_GLB[kind]).then(r => { const q = (GFX.clone ? GFX.clone(r.scene) : r.scene.clone(true)); [...g.children].forEach(c => { if (c !== lamp) g.remove(c); }); g.add(q); g.userData.wheels = []; q.traverse(o => { if (o.isMesh) { o.material = objMat(o.material.name); o.castShadow = o.receiveShadow = true; } if (/^wheel/i.test(o.name) && !/_q$/.test(o.name)) g.userData.wheels.push(o); if (/^lamp/i.test(o.name) && !o.isMesh) { o.updateWorldMatrix(true, false); lamp.position.copy(o.position); lamp.scale.setScalar(kind === 'cart' ? .8 : .45); } }); }).catch(e => console.warn('임무 물건', kind, e));
  return g;
}
const TASK = { swab: { n: '검체 채취', t: 1.6, m: 'case', mark: '검체', snd: 'pickup' }, gens: { n: '시동 걸기', t: 2.4, m: 'gen', mark: '발전기', snd: 'generator' }, cool: { n: '냉장 장치 켜기', t: 2.4, m: 'cool', mark: '냉장 장치', snd: 'generator' } };
function addTask(kind, v) {
  const D = TASK[kind], m = storyProp(D.m), W = G.W; m.position.copy(v); m.rotation.y = openYaw(v, 4, .6, 6); W.group.add(m);
  if (kind !== 'swab') { const t = Math.abs(Math.sin(m.rotation.y)) > .5, hx = t ? .4 : .75, hz = t ? .75 : .4, b = { minx: v.x - hx, maxx: v.x + hx, miny: v.y, maxy: v.y + 1, minz: v.z - hz, maxz: v.z + hz, mat: 'metal' }; W.boxes.push(b); G.nav.redo([b]); }
  return { kind, D, pos: v, m, k: 0, done: false };
}
function clearTasks() { const S = G.story; if (!S) return; if (S.ring) { G.W.group.remove(S.ring); S.ring = null; } S.tasks = []; G.marks = []; }
/* ---------- 단계 넘기기 ---------- */
function nextStep(i) {
  const S = G.story, ch = S.ch; clearTasks(); S.si = i == null ? S.si + 1 : i; S.queue = []; S.wave = 0; S.waveDelay = i === 0 ? 3 : 2.2; S.pct = 0; S.hold = 0; S.n = 0; S.once = {}; S.spawnT = 2; S.stepT = 0; S.left = S.rest = null;
  const q = S.step = ch.steps[S.si]; if (!q) { S.step = null; S.sweep = 25; if (!G.monsters.length) storyWin(); return; }
  if (S.si > 0) { const p = G.player; p.hp = Math.min(p.maxHp, p.hp + 30); banner('새 임무', q.obj, '', 3); SFX.play('wave'); }
  S.cp = { tries: S.from && S.from.step === S.si ? (S.from.tries || 0) + 1 : 0, step: S.si, score: S.score, kills: G.player.kills, dmg: G.player.dmgTaken, t: G.time - S.startT }; if (q.say) radio(q.say[0], q.say[1], 6); if (q.radio && SFX.voicePre) SFX.voicePre(Object.values(q.radio).map(r => touchTx(r[1])));
  const W = G.W, O = W.objs || {};
  if (q.k === 'swab' || q.k === 'gens') { const cool = /냉장/.test(q.obj), a = spots(q.n, q.k === 'swab' ? 'swab' : 'gens'); S.tasks = a.map(v => addTask(q.k === 'swab' ? 'swab' : cool ? 'cool' : 'gens', v)); S.n = 0; }
  if (q.k === 'hold') { const z = O.hold ? { x: O.hold[0], y: O.hold[1], z: O.hold[2], r: O.hold[3] } : W.zone || (v => ({ x: v.x, y: v.y, z: v.z }))(spots(1, 'hold')[0]); S.zone = { pos: new V3(z.x, z.y || 0, z.z), r: z.r || 6 }; S.ring = zoneRing(S.zone); G.W.group.add(S.ring); if (W.zone && W.zone.ring) W.zone.ring.visible = false; }
  if (q.k === 'reach') { const v = spots(1, 'reach')[0]; S.zone = { pos: v, r: 4 }; S.ring = zoneRing(S.zone); G.W.group.add(S.ring); }
  if (q.k === 'escort') { S.path = cartPath(); S.cart = storyProp('cart'); S.cartD = 0; S.cartY = null; G.W.group.add(S.cart); moveCart(0); }
  if (q.k === 'boss') { const b0 = O.boss; if (b0) W.bossPos = objPts(b0)[0]; else if (!W.bossPos) W.bossPos = spots(1, 'boss')[0].clone(); const b = spawnMonster('boss', W.bossPos.x, W.bossPos.z); S.boss = G.bossRef = b; $('#bossBar').classList.remove('hidden'); SFX.play('roar'); G.shake = 1; }
  setMarks();
}
function zoneRing(z) { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: '#d2a941', transparent: true, opacity: .55, depthWrite: false, side: THREE.DoubleSide, fog: false }), r = new THREE.Mesh(new THREE.RingGeometry(z.r - .07, z.r, 72), m); r.rotation.x = -Math.PI / 2; g.add(r); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, t = new THREE.Mesh(new THREE.PlaneGeometry(.06, .5), m); t.rotation.set(-Math.PI / 2, 0, -a); t.position.set(Math.sin(a) * (z.r - .3), 0, Math.cos(a) * (z.r - .3)); g.add(t); } g.position.copy(z.pos); g.position.y += .05; g.userData.m = m; return g; }
function setMarks() { const S = G.story, q = S.step, M = []; if (q) { for (const t of S.tasks) if (!t.done) M.push({ pos: t.pos, t: t.D.mark }); if (q.k === 'hold' || q.k === 'reach') M.push({ pos: S.zone.pos, t: q.k === 'hold' ? '방어 구역' : '목적지' }); if (q.k === 'escort') M.push({ pos: S.cart.position, t: '검체 로봇' }); } G.marks = M; }
/* ---------- 호위 로봇: 길찾기로 길을 미리 그어 두고 그 위를 감 ---------- */
function cartPath() {
  const W = G.W, O = W.objs && W.objs.route; if (O && O.length > 1) return trim(objPts(O));
  const p = G.player.pos, f = G.nav.field(p, G.time + 99); let goal = null, bd = -1; for (const s of [...W.spawns, ...W.pickSpots, ...W.mspawns]) { const v = new V3(s[0], PHYS.floorAt(W, s[0], s[1], .3, 1.2), s[1]); if (v.y > .6) continue; const d = navLen(f, v); if (d < 60000 && d > bd) { bd = d; goal = v; } }
  const P = [new V3(p.x, p.y, p.z)], F = goal && G.nav.field(goal, G.time + 99), v = P[0].clone(), h = { x: 0, z: 0 }; if (F) for (let i = 0; i < 700 && v.distanceTo(goal) > 1 && G.nav.dir(F, v, _md); i++) { h.x = lerp(h.x, _md.x, .6); h.z = lerp(h.z, _md.z, .6); v.x += _md.x * .4; v.z += _md.z * .4; v.y = PHYS.floorAt(W, v.x, v.z, .25, v.y + .5); if (i % 3 === 2) P.push(v.clone()); }
  return trim(P);
}
function trim(P) { if (P.length < 2) P.push(P[0].clone().add(new V3(0, 0, 4))); for (let k = 0; k < 2; k++) for (let i = 1; i < P.length - 1; i++) { P[i].x = (P[i - 1].x + P[i].x * 2 + P[i + 1].x) / 4; P[i].z = (P[i - 1].z + P[i].z * 2 + P[i + 1].z) / 4; } const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z)); return { P, L, len: L[L.length - 1] }; }
function moveCart(dt) { const S = G.story, T = S.path, d = S.cartD; let i = 1; while (i < T.L.length - 1 && T.L[i] < d) i++; const a = T.P[i - 1], b = T.P[i], k = clamp((d - T.L[i - 1]) / (T.L[i] - T.L[i - 1] || 1), 0, 1), c = S.cart, x = lerp(a.x, b.x, k), z = lerp(a.z, b.z, k), y = PHYS.floorAt(G.W, x, z, .2, (S.cartY == null ? lerp(a.y, b.y, k) : S.cartY) + .5); S.cartY = S.cartY == null ? y : lerp(S.cartY, y, Math.min(1, dt * 9)); c.position.set(x, S.cartY, z); const r = Math.atan2(b.x - a.x, b.z - a.z); c.rotation.y = dt ? lerpAng(c.rotation.y, r, Math.min(1, dt * 3)) : r; }
/* ---------- 누르고 있기(E) ---------- */
const _nearUse = nearUse, _useNear = useNear;
nearUse = function () { const S = G.story, p = G.player; if (S && S.tasks.length && p && p.alive) { let b = null, bd = 2.3; for (const t of S.tasks) { if (t.done) continue; const d = Math.hypot(p.pos.x - t.pos.x, p.pos.z - t.pos.z); if (d < bd && Math.abs(p.pos.y - t.pos.y) < 1.6) { bd = d; b = t; } } if (b) return { task: b, name: b.D.n + (IS_TOUCH ? ' (누르고 있기)' : ' · 누르고 있기'), cd: 0 }; } return _nearUse(); };
useNear = function () { const u = nearUse(); return u && u.task ? true : _useNear(); };
function runTasks(dt) {
  const S = G.story, u = nearUse(), t = u && u.task, p = G.player; for (const q of S.tasks) if (!q.done && q !== t) q.k = Math.max(0, q.k - dt * .6);
  if (t) { if (K.KeyE && p.reloadT <= 0) { if (t.k === 0) SFX.play('swap', .8, t.pos); t.k += dt / t.D.t; if (t.k >= 1) { t.done = true; S.n++; S.score += 50; p.hp = Math.min(p.maxHp, p.hp + 15); t.m.userData.lamp.material.color.set('#6fae5c'); SFX.play(t.D.snd, 1, t.pos); SFX.play('wave', .5); centerMsg('', `${t.D.mark} ${S.n} / ${S.tasks.length}`, 1.6); stepRadio(S.n); setMarks(); } } else t.k = Math.max(0, t.k - dt * .6); }
  const bar = $('#use u'); if (bar) bar.style.transform = `scaleX(${t ? t.k.toFixed(3) : 0})`;
}
// 단계 안에서 숫자(무리 번호·개수·%)에 닿으면 한 번만 무전
function stepRadio(v, down) { const S = G.story, R = S.step && S.step.radio; if (R) for (const k in R) if ((down ? v <= +k : v >= +k) && !S.once[k]) { S.once[k] = 1; radio(R[k][0], R[k][1], 6); } }
// 임무 중의 감염체: 한 차례 몰려오고(left) 거의 정리되면 잠깐 쉼. 그 틈에 장치를 켜거나 이동할 수 있음
function trickle(dt, q) { const S = G.story, D = DIFFS[SET.diff] || DIFFS[1]; if (!q.pool) return; if (S.left == null) S.left = Math.round(q.max * D.n * 1.3); if (S.left <= 0) { if (G.monsters.length > 2 && S.rest == null) return; S.rest = (S.rest == null ? D.rest : S.rest) - dt; if (S.rest > 0) return; S.rest = S.left = null; return; } S.spawnT -= dt; if (S.spawnT > 0 || G.monsters.length >= maxMon(Math.round(q.max * D.n))) return; S.spawnT = rand(1.3, 2.5) / D.n; S.left--; const [x, z, y] = pickMSpawn(); spawnMonster(subType(poolPick(q.pool)), x, z, y ? { y } : null); }
function updateStory(dt) {
  const S = G.story, p = G.player, q = S.step; if (S.done) return; S.stepT += dt; if (S.boss && !S.boss.alive && G.bossRef === S.boss && !S.bossDead) S.bossDead = true;
  if (!q) { S.sweep -= dt; if (!G.monsters.length || S.sweep <= 0) { for (const m of G.monsters.slice()) if (m.alive) killMonster(m); storyWin(); } return; }   // 마지막 임무 뒤 남은 감염체 정리
  const D = DIFFS[SET.diff] || DIFFS[1];
  switch (q.k) {
    case 'waves':
      if (S.queue.length) { S.spawnT -= dt; if (S.spawnT <= 0 && G.monsters.length < maxMon(14)) { S.spawnT = rand(.3, .75); const t = subType(S.queue.shift()), [x, z, y] = pickMSpawn(); spawnMonster(t, x, z, y ? { y } : null); } }
      else if (!G.monsters.length || S.wave === 0 && S.stepT > 6) { if (S.wave >= q.waves.length) return nextStep(); S.waveDelay -= dt; if (S.waveDelay <= 0) { const wv = q.waves[S.wave++]; S.waveDelay = 3; for (const [t, n] of wv) for (let i = 0; i < Math.max(1, Math.round(n * D.n)); i++) S.queue.push(t); S.queue.sort(() => Math.random() - .5); banner('감염체 접근', q.waves.length > 1 ? `${S.wave} / ${q.waves.length}번째 무리` : q.obj, 'red', 2.4); SFX.play('wave'); stepRadio(S.wave); if (S.wave > 1) p.hp = Math.min(p.maxHp, p.hp + 25); } } break;
    case 'swab': case 'gens': trickle(dt, q); runTasks(dt); if (S.n >= S.tasks.length) nextStep(); break;
    case 'hold': { const z = S.zone, inn = p.alive && Math.hypot(p.pos.x - z.pos.x, p.pos.z - z.pos.z) < z.r; S.inn = inn; if (inn) S.hold += dt; S.ring.userData.m.color.set(inn ? '#8fa37a' : '#d2a941'); S.pct = S.hold / q.t; stepRadio(S.pct * 100); trickle(dt, q); if (S.hold >= q.t) nextStep(); break; }
    case 'reach': { const z = S.zone; trickle(dt, q); if (Math.hypot(p.pos.x - z.pos.x, p.pos.z - z.pos.z) < z.r && Math.abs(p.pos.y - z.pos.y) < 3) nextStep(); break; }
    case 'escort': { const c = S.cart, near = p.alive && Math.hypot(p.pos.x - c.position.x, p.pos.z - c.position.z) < 9; let stuck = false; for (const m of G.monsters) if (m.alive && Math.hypot(m.foot.x - c.position.x, m.foot.z - c.position.z) < 1.9 + m.r) { stuck = true; break; } S.cs = stuck ? 2 : near ? 0 : 1; c.userData.lamp.material.color.set(stuck ? '#c0392b' : near ? '#6fae5c' : '#d2a941'); const v = near && !stuck ? 1.55 : 0; S.cv = lerp(S.cv || 0, v, Math.min(1, dt * 3)); S.cartD = Math.min(S.path.len, S.cartD + S.cv * dt); for (const w of c.userData.wheels) w.rotateOnAxis(w.userData.ax ? _ax.y : _ax.x, S.cv * dt / .19); moveCart(dt); S.pct = S.cartD / S.path.len; stepRadio(S.pct * 100); trickle(dt, q); if (S.cartD >= S.path.len - .05) nextStep(); break; }
    case 'boss': { const b = S.boss; if (b) stepRadio(Math.ceil(b.hp / b.maxHp * 100), 1); if (S.bossDead) { S.bossDead = false; G.bossRef = null; $('#bossBar').classList.add('hidden'); for (const m of G.monsters.slice()) if (m.alive) killMonster(m); G.shake = 1.2; nextStep(); } break; }
  }
}
const _ax = { x: new V3(1, 0, 0), y: new V3(0, 1, 0) };
function storyHud() {
  const S = G.story, q = S.step, pg = $('#objPg'); setTx('#objN', `임무 ${Math.min(S.si + 1, S.ch.steps.length)} / ${S.ch.steps.length}`); let s = '', k = -1;
  if (!q) { setTx('#objT', S.done ? '작전 완료' : '남은 감염체 정리'); s = S.done ? '' : `남은 감염체 ${G.monsters.length}`; }
  else { setTx('#objT', q.obj); const n = G.monsters.length + S.queue.length; if (q.k === 'waves') s = n ? `남은 감염체 ${n}` : '주변을 살피며 준비하세요'; else if (q.k === 'swab' || q.k === 'gens') s = `${S.n} / ${S.tasks.length}`; else if (q.k === 'hold') { s = S.inn ? `${Math.ceil(q.t - S.hold)}초 남음` : '구역 안으로 들어가세요'; k = S.pct; } else if (q.k === 'escort') { s = ['이동 중', '로봇 가까이 가세요', '로봇에 붙은 감염체를 떼어 내세요'][S.cs || 0]; k = S.pct; } else if (q.k === 'reach') s = '표시된 곳으로 이동하세요'; }
  setTx('#objS', s); pg.classList.toggle('hidden', k < 0); if (k >= 0) setW('#objPgi', clamp(k, 0, 1));
}
function storyWin() {
  const S = G.story; if (S.done) return; S.done = true; G.marks = []; centerMsg('작전 성공', S.ch.title, 2); SFX.play('win'); $('#radio').classList.remove('on'); RQ.length = 0;
  setTimeout(() => { if (G.story !== S) return; G.frozen = true; G.state = 'dialog'; if (document.pointerLockElement) document.exitPointerLock(); showDialog(S.ch.outro, () => showStoryResult(true)); }, 1700);
}
function onLocalDeath() {
  const S = G.story, V = G.surv; if (S) { G.frozen = true; centerMsg('쓰러짐', '구조대가 대원을 옮기고 있습니다', 2); SFX.play('lose'); setTimeout(() => { if (G.story === S) showStoryResult(false); }, 1800); }
  if (V) { G.frozen = true; centerMsg('쓰러짐', `${V.wave}번째 무리에서 멈췄습니다`, 2); SFX.play('lose'); setTimeout(() => { if (G.surv === V) showSurvResult(); }, 1800); }
}
function showStoryResult(win) {
  const S = G.story, p = G.player, V = SET.v3, acc = p.shots ? Math.min(100, Math.round(p.hits / p.shots * 100)) : 0, D = DIFFS[SET.diff] || DIFFS[1], why = [['점수', SHOP.scoreCoin(S.score - (S.paid || 0), D.coin)]]; let st = 0;
  if (win) { const key = 'c' + S.ch.id, was = V.stars[key] || 0, first = V.cleared < S.ch.id; st = S.retry ? 1 : 1 + (acc >= 30 ? 1 : 0) + (p.dmgTaken < 150 ? 1 : 0); why.push(['작전 성공', SHOP.pay.clear * D.coin]); if (first) why.push(['첫 성공', SHOP.pay.first]); if (st > was) why.push(['새 별', (st - was) * SHOP.pay.star]); V.stars[key] = Math.max(was, st); V.cleared = Math.max(V.cleared, S.ch.id); store.save(); }
  else if (S.retry) why.length = 0;   // 이어서 하기를 되풀이해 코인을 모으지 못하게
  const c = SHOP.earn(why), ci = S.ci, cp = S.cp, B = []; if (win && ci + 1 < CHAPTERS.length) B.push(['다음 작전', () => startStory(ci + 1), 1]); if (!win && cp && cp.step > 0) B.push(['이 임무부터 이어서', () => startStory(ci, cp), 1]); B.push([win ? '다시 하기' : '처음부터', () => startStory(ci), !win && !(cp && cp.step > 0)]); B.push(['보급소', () => { toMenu('story'); openShop('title'); }]); B.push(['작전 목록', () => toMenu('story')]);
  showResult({ sub: `${S.ch.id}장 · ${S.ch.title}`, title: win ? '작전 성공' : '작전 실패', stars: win ? st : null, head: win ? '' : S.step ? S.step.obj : '', rows: [['처치', p.kills], ['점수', S.score.toLocaleString()], ['명중률', acc + '%'], ['받은 피해', p.dmgTaken], ['걸린 시간', fmtTime(G.time - S.startT)]], hint: win ? (S.retry ? '이어서 하면 별은 1개까지 받습니다.' : '별: 작전 성공 · 명중률 30% 이상 · 받은 피해 150 미만') : S.cp && S.cp.step > 0 ? '이어서 하면 이 임무에서 적의 공격이 조금 약해집니다. 별은 1개까지 받습니다.' : '', coins: c, btns: B });
}
function fmtTime(s) { s = Math.max(0, s); const m = Math.floor(s / 60), x = Math.floor(s % 60); return String(m).padStart(2, '0') + ':' + String(x).padStart(2, '0'); }

/* ===================== 생존 ===================== */
const SURV_ORDER = [['bacteria', 2], ['adeno', 3], ['phage', 4], ['corona', 5], ['strep', 5], ['prion', 6], ['hpylori', 6], ['amoeba', 7], ['staph', 7], ['candida', 8], ['tb', 9]];
async function startSurvival(map) {
  SFX.init(); const L = await openMap(map, 55, ['virus', 'bacteria', 'adeno'], { s: '생존', t: MAPS[map].name }); if (!L) return; Object.keys(MON).forEach(t => loadModel(t).catch(() => {}));
  const W = G.W, p = soloPlayer(WEAPON_IDS), s = W.spawns[0]; placeAt(p, s[0], s[1], s[2]); p.yaw = openYaw(p.pos, 24, 1.5, 30) + Math.PI; G.mode = 'survival'; const V = G.surv = { map, wave: 0, queue: [], spawnT: 0, delay: 4, score: 0, startT: G.time };
  for (const [x, z, y] of W.pickSpots) spawnPickup(x, (y || 0) + .6, z, true); setupHud('survival'); beginPlay(); G.frozen = true; await LOAD.hide(L.k); if (G.surv !== V) return; G.frozen = false; if (G.state === 'play' && !IS_TOUCH) lockPointer(); centerMsg('생존', '밀려오는 감염체를 막으세요', 2.5);
}
function updateSurvival(dt) {
  const S = G.surv, p = G.player; if (!p.alive) return;
  if (S.queue.length) { S.spawnT -= dt; if (S.spawnT <= 0 && G.monsters.length < maxMon(16)) { S.spawnT = Math.max(.25, .9 - S.wave * .03); const t = subType(S.queue.shift()), [x, z, y] = pickMSpawn(), b = t === 'boss'; if (b && !G.W.bossPos) G.W.bossPos = new V3(x, 0, z); const m = spawnMonster(t, x, z, { hpMul: b ? .35 + S.wave * .02 : 1 + S.wave * .07, dmgMul: 1 + S.wave * .03, y: y || null }); if (b) { G.bossRef = m; $('#bossBar').classList.remove('hidden'); SFX.play('roar'); } } }
  else if (!G.monsters.length) { S.delay -= dt; if (S.delay <= 0) {
    S.wave++; S.delay = 5; const pool = ['virus'], ten = S.wave % 10 === 0 && MDL.ready.has('boss'); for (const [t, w] of SURV_ORDER) if (S.wave >= w && MDL.ready.has(t) && (!MON[t].split || MDL.ready.has(MON[t].split))) { pool.push(t); if (t === 'prion' || S.wave === w) pool.push(t); }
    const n = 5 + Math.floor(S.wave * 2.2); for (let i = 0; i < n; i++) S.queue.push(pick(pool)); if (ten) S.queue.unshift('boss'); banner(`${S.wave}번째 무리`, ten ? '페이션트 제로가 나타났다' : `감염체 ${n} 접근`, ten ? 'red' : '', 2.5); SFX.play('wave'); if (S.wave > 1) { p.hp = Math.min(p.maxHp, p.hp + 30); S.score += S.wave * 100; }
    const nw = SURV_ORDER.find(o => o[1] === S.wave); if (nw && MON[nw[0]]) setTimeout(() => { if (G.surv === S) radio('bibi', `새로운 감염체예요. ${MON[nw[0]].name}. 도감에서 약점을 볼 수 있어요.`, 4); }, 2600); } }
  if (G.bossRef && !G.bossRef.alive) { G.bossRef = null; $('#bossBar').classList.add('hidden'); }
}
function showSurvResult() {
  const S = G.surv, p = G.player, R = SET.v3.surv, acc = p.shots ? Math.min(100, Math.round(p.hits / p.shots * 100)) : 0, best = S.score > (R.score || 0);
  if (window.BioGoal) BioGoal.result('bio-strike', S.score, { text: S.score.toLocaleString('ko-KR') + '점 · ' + p.kills + '처치', rank: { v: S.score, cat: '생존 모드 · 새 전장', f: { score: S.score, kills: p.kills } } });
  SET.v3.surv = { wave: Math.max(S.wave, R.wave || 0), score: Math.max(S.score, R.score || 0) }; store.save(); const c = SHOP.earn([['점수', SHOP.scoreCoin(S.score, (DIFFS[SET.diff] || DIFFS[1]).coin)]]);
  showResult({ sub: `생존 · ${MAPS[S.map].name}`, title: best ? '최고 기록' : '생존 종료', head: `${S.wave}번째 무리`, rows: [['점수', S.score.toLocaleString()], ['처치', p.kills], ['명중률', acc + '%'], ['버틴 시간', fmtTime(G.time - S.startT)], ['최고 기록', `${SET.v3.surv.wave}번째 무리 · ${SET.v3.surv.score.toLocaleString()}점`]], coins: c, btns: [['다시 하기', () => startSurvival(S.map), 1], ['보급소', () => { toMenu('title'); openShop('title'); }], ['처음으로', () => toMenu('title')]] });
}

/* ===================== 대사창 ===================== */
let DLG = null;
function showDialog(lines, done) { if (document.pointerLockElement) document.exitPointerLock(); DLG = { lines, i: 0, done, typing: 0, full: '' }; $('#dialog').classList.remove('hidden'); $('#hud').classList.add('dim'); dlgLine(); }
function dlgLine() {
  const [who, txt] = DLG.lines[DLG.i], n = NPC[who] || NPC.helix, me = who === 'me' ? CHARS[SET.ch] : null; $('#dlgPt').innerHTML = who === 'zero' ? '<i class="sig"></i>' : pic(me ? SET.ch : n.im); $('#dlgNm').textContent = me ? me.name : n.nm; $('#dlgNm').style.color = me ? me.col : n.col; DLG.full = touchTx(txt); DLG.typing = 0; $('#dlgTx').textContent = ''; SFX.play('chat'); if (SFX.hush) SFX.hush(); say(me ? SET.ch : who, DLG.full); if (SFX.voicePre) SFX.voicePre(DLG.lines.slice(DLG.i + 1, DLG.i + 3).map(l => touchTx(l[1])));
}
function updateDialog(dt) { if (!DLG || DLG.typing >= DLG.full.length) return; DLG.typing = Math.min(DLG.full.length, DLG.typing + dt * 45); $('#dlgTx').textContent = DLG.full.slice(0, Math.floor(DLG.typing)); }
function endDialog() { const d = DLG.done; DLG = null; $('#dialog').classList.add('hidden'); $('#hud').classList.remove('dim'); if (SFX.hush) SFX.hush(); d && d(); }
function advanceDialog() { if (!DLG) return; SFX.init(); if (DLG.typing < DLG.full.length) { DLG.typing = DLG.full.length; $('#dlgTx').textContent = DLG.full; return; } if (++DLG.i >= DLG.lines.length) return endDialog(); dlgLine(); }
function skipDialog() { if (DLG) { SFX.init(); endDialog(); } }
/* 시작하다가 잘못되면 불러오는 화면에 갇히지 않고 처음 화면으로 */
const safeStart = f => async (...a) => { try { return await f(...a); } catch (e) { console.error(e); G.busy = false; LOAD.hide(); toast('시작하지 못했습니다. 다시 눌러 주세요.'); G.story = G.surv = null; try { await toMenu(); } catch (q) { console.error(q); } } };
startStory = safeStart(startStory); startSurvival = safeStart(startSurvival);
