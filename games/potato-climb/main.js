/* 비커 감자 탈출기 · 본체 (화면·조작·소리·저장) */
import * as T from 'three';
import {World, Sim, C, H} from './physics.js';
import {S, START, GOAL, LEVERS, FIELDS, CUTS, zoneAt} from './level.js';
import {buildLevel} from './props.js';
import {loadPlayer} from './player.js';
const $ = q => document.querySelector(q), clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const ID = 'potato-climb', KEY = 'potatoClimbSave', touch = matchMedia('(pointer:coarse)').matches;
const FACTS = ['감자는 뿌리가 아니라 땅속 줄기예요. 고구마는 뿌리예요.', '감자의 움푹한 곳은 눈이에요. 여기서 싹이 나요.', '초록색으로 변한 감자에는 솔라닌이 많아 먹으면 안 돼요.', '감자에 아이오딘-아이오딘화 칼륨 용액을 떨어뜨리면 청람색이 돼요. 녹말이 있다는 뜻이에요.', '생감자에 과산화 수소수를 부으면 거품이 나요. 카탈레이스가 산소를 만들기 때문이에요.', '깎은 감자가 갈색이 되는 건 효소가 산소와 만나 일으킨 반응이에요.', '감자를 진한 소금물에 넣으면 삼투로 물이 빠져나가 물러져요.', '감자 세포는 녹말을 녹말체라는 색소체에 모아 둬요.', '감자의 고향은 남아메리카 안데스 산맥이에요.', '재배하는 감자는 보통 염색체가 48개인 사배체예요.'];
const HINTS = [[-9, 1.2, 0, touch ? '화면을 끌면 집게가 움직여요. 바닥을 찍고 밀어 앞으로 가세요.' : '마우스를 움직이면 집게가 따라와요. 바닥을 찍고 밀어 앞으로 가세요.'], [1.2, 2.6, 0, '노란 말뚝은 지름길이에요. 어렵지만 잘 오르면 여러 구역을 건너뛰어요.'], [2.6, 4.4, 0, '집게를 아래로 빠르게 밀면 몸이 튀어 올라요.'], [4.4, 9, 0, '모서리에 갈고리를 걸고 아래로 당기면 몸이 올라가요.'], [9, 14, 0, touch ? '물기 버튼을 누르면 1.6초 동안 꽉 물어요. 미끄러운 곳에서 써 보세요.' : '마우스 버튼을 누르면 1.6초 동안 꽉 물어요. 미끄러운 곳에서 써 보세요.']];
const MAPV = 2;   // 지도가 바뀌면 이어하기 위치를 버림
// ---------- 저장
let save = {best: 0, bestT: 0, clear: 0, sound: true, run: null};
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); if (save.mv !== MAPV) { save.run = null; save.clear = 0; save.mv = MAPV; } } catch (e) {}
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };
const fmtT = s => { s = Math.floor(s); return (s >= 3600 ? Math.floor(s / 3600) + ':' : '') + String(Math.floor(s / 60) % 60).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
const cm = y => Math.max(0, Math.round(y * 100));
// ---------- 소리
let ac = null, mg = null, nb = null;
function audio() { if (ac) { if (ac.state === 'suspended') ac.resume(); return; } try { ac = new (window.AudioContext || window.webkitAudioContext)(); mg = ac.createGain(); mg.gain.value = save.sound ? .5 : 0; mg.connect(ac.destination); nb = ac.createBuffer(1, ac.sampleRate * .5, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } catch (e) { ac = null; } }
function ping(f, v, d, type = 'sine') { if (!ac) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0005, t + d); o.connect(g).connect(mg); o.start(t); o.stop(t + d); }
function noise(f, v, d, q = 1) { if (!ac) return; const t = ac.currentTime, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0005, t + d); s.connect(b).connect(g).connect(mg); s.start(t, Math.random() * .2, d); }
let lastSnd = 0;
function hitSound(kind, v, mat) {
  const now = performance.now(); if (now - lastSnd < 45) return; lastSnd = now; const a = clamp(v / 9, .05, .8), r = .94 + Math.random() * .12;
  if (kind === 'tip') { ping(2350 * r, a * .16, .16, 'triangle'); ping(3710 * r, a * .09, .1); }
  else { ping(1480 * r, a * .2, .3); ping(2960 * r, a * .08, .22); noise(420, a * .3, .16, .8); if (v > 4) noise(900, a * .25, .35, .5); }
  if (mat === 'glass') { ping(3100 * r, a * .16, .4); ping(4650 * r, a * .08, .3); } else if (mat === 'metal') { ping(820 * r, a * .16, .4, 'triangle'); ping(1960 * r, a * .1, .3); } else if (mat === 'wood' || mat === 'book') noise(260, a * .6, .09, 1.2); else noise(180, a * .5, .1, 1);
}
// ---------- 화면
const cvs = $('#gl'), low = touch && Math.min(screen.width, screen.height) < 500;
const rn = new T.WebGLRenderer({canvas: cvs, antialias: true, powerPreference: 'high-performance'});
rn.toneMapping = T.ACESFilmicToneMapping; rn.toneMappingExposure = 1.02; rn.shadowMap.enabled = true; rn.shadowMap.type = T.PCFShadowMap;
if (window.BioDevice && BioDevice.tuneGL) BioDevice.tuneGL(rn);      // 느려지면 해상도를 자동으로 낮췄다 되돌림
const pr = Math.min(devicePixelRatio || 1, low ? 1.5 : 1.75);
const sc = new T.Scene(); sc.background = new T.Color(0x8fa3a8);
{ // 반사용 간단한 방
  const r = new T.Scene(), box = (c, i, x, y, z, w, h, d) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide})); m.position.set(x, y, z); r.add(m); };
  box(0xb9c6cb, .55, 0, 0, 0, 20, 12, 20); box(0x8a6844, .5, 0, -5.8, 0, 19, .2, 19); box(0xffffff, 9, -3, 5.6, 2, 7, .1, 1.4); box(0xffffff, 9, 4, 5.6, -3, 7, .1, 1.4); box(0xd9efff, 5, 9.6, 1, 2, .1, 6, 5); box(0xfff0d8, 2.4, -9.6, 1, 3, .1, 4, 3);
  const p = new T.PMREMGenerator(rn); sc.environment = p.fromScene(r, .03).texture; sc.environmentIntensity = .62; p.dispose();
}
const cam = new T.PerspectiveCamera(34, 1, .5, 60);
const sun = new T.DirectionalLight(0xfff1dc, 2.6); sun.castShadow = true; sun.shadow.mapSize.setScalar(low ? 1024 : 2048); Object.assign(sun.shadow.camera, {left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 26}); sun.shadow.bias = -.0004; sun.shadow.normalBias = .02; sc.add(sun, sun.target);
const rim = new T.DirectionalLight(0xbfe0ff, .9); rim.position.set(-4, 5, -6); sc.add(rim, new T.HemisphereLight(0xeaf4f7, 0x7a5f43, .55));
let dist = 7.2, W = 1, HH = 1;
function resize() { W = innerWidth; HH = innerHeight; rn.setPixelRatio(pr); rn.setSize(W, HH, false); cam.aspect = W / HH; const vh = Math.max(4.3, 4.7 / cam.aspect); dist = Math.min(vh, 8.2) / 2 / Math.tan(cam.fov * Math.PI / 360); cam.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
const {fan, setOpen, tick} = buildLevel(sc, S, GOAL, LEVERS, FIELDS, CUTS);
const world = new World(S, FIELDS), cx = new T.Vector3(0, 1.4, 0);
let sim, pl, state = 'load', time = 0, maxY = 0, maxX, maxT = 0, falls = 0, peak = 0, acc = 0, prev = [0, 0, 0, 0], shake = 0, endT = 0;
// 물기 불꽃·먼지
const PN = 60, pg = new T.BufferGeometry(), pp = new Float32Array(PN * 3).fill(-99), pv = [], pm = new T.PointsMaterial({color: 0xfff3cf, size: .045, transparent: true, opacity: .9, depthWrite: false}); pg.setAttribute('position', new T.BufferAttribute(pp, 3)); const pts = new T.Points(pg, pm); pts.frustumCulled = false; sc.add(pts); for (let i = 0; i < PN; i++) pv.push([0, 0, 0, 0]); let pi = 0;
const burst = (x, y, n, sp) => { for (let i = 0; i < n; i++) { const k = pi++ % PN, a = Math.random() * 6.283, v = sp * (.4 + Math.random()); pp.set([x, y, .1], k * 3); pv[k] = [Math.cos(a) * v, Math.sin(a) * v + sp * .4, (Math.random() - .2) * v, .5 + Math.random() * .3]; } };
// ---------- 조작
const aim = [.7, .35], mouse = {on: false, x: 0, y: 0}, v3 = new T.Vector3(); let dragId = null, last = null, scale = 100, biteIds = new Set(), keyBite = false;
const pxPerM = () => HH / (2 * Math.tan(cam.fov * Math.PI / 360) * dist);
const limit = () => { const l = Math.hypot(...aim), m = C.rmax * 1.04; if (l > m) { aim[0] *= m / l; aim[1] *= m / l; } };
cvs.addEventListener('pointerdown', e => {
  audio(); if (state !== 'play') return; e.preventDefault();
  if (e.pointerType === 'mouse') { mouse.on = true; mouse.x = e.clientX; mouse.y = e.clientY; if (e.button === 0 || e.button === 2) { biteIds.add('m'); press(); } return; }
  mouse.on = false; if (dragId === null) { dragId = e.pointerId; last = [e.clientX, e.clientY]; } else { biteIds.add(e.pointerId); press(); }
});
addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse') { mouse.on = true; mouse.x = e.clientX; mouse.y = e.clientY; return; }
  if (e.pointerId !== dragId || state !== 'play') return;
  const k = 1.35 / pxPerM(); aim[0] += (e.clientX - last[0]) * k; aim[1] -= (e.clientY - last[1]) * k; last = [e.clientX, e.clientY]; limit();
});
const up = e => { if (e.pointerType === 'mouse') biteIds.delete('m'); if (e.pointerId === dragId) dragId = null; biteIds.delete(e.pointerId); if (!biteIds.size && !keyBite && sim) sim.wantBite = false; };
addEventListener('pointerup', up); addEventListener('pointercancel', up); cvs.addEventListener('contextmenu', e => e.preventDefault());
function press() { if (sim && state === 'play') { sim.wantBite = true; if (sim.cd > 0) ping(180, .08, .08, 'square'); } }
const bb = $('#bite'); bb.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audio(); biteIds.add(e.pointerId); press(); });
const typing = e => /INPUT|TEXTAREA/.test(e.target.tagName || '');
addEventListener('keydown', e => { if (typing(e) || e.repeat) return; if (e.code === 'Space' && state === 'play') { e.preventDefault(); audio(); keyBite = true; press(); } if (e.code === 'Escape') { if (state === 'play') pause(); else if (state === 'pause') resume(); } });
addEventListener('keyup', e => { if (e.code === 'Space') { keyBite = false; if (!biteIds.size && sim) sim.wantBite = false; } });
const dropInput = () => { biteIds.clear(); keyBite = false; dragId = null; if (sim) sim.wantBite = false; };
addEventListener('blur', dropInput); addEventListener('pagehide', () => keepRun()); document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') pause(); });
// ---------- 진행
const show = (id, on) => $(id).classList.toggle('hidden', !on);
function begin(run) {
  audio(); const r = run || {x: START[0], y: START[1], t: 0, max: 0, maxT: 0, falls: 0};
  sim = new Sim(world, r.x, r.y); aim[0] = .7; aim[1] = .35; if (r.a) { sim.tx = r.x + r.a[0]; sim.ty = r.y + r.a[1]; aim[0] = r.a[0]; aim[1] = r.a[1] - C.sy; sim.roll = Math.sign(aim[0]) || 1; safe = {x: r.x, y: r.y}; } else safe = null; world.open.clear(); for (const l of LEVERS) { const on = !!(r.open && r.open.includes(l.id)); if (on) world.open.add(l.id); setOpen(l.id, on, true); } cuts = new Set(r.cuts || []); half = -1; time = r.t; maxY = r.max; maxT = r.maxT; falls = r.falls; peak = r.y; acc = 0; prev = [sim.x, sim.y, sim.tx, sim.ty]; cx.set(sim.x, sim.y + 1, 0);
  state = 'play'; for (const q of ['#title', '#pause', '#end']) show(q, false); show('#hud', true); hintAt = -1; dropInput();
  if (!run && window.BioGoal) BioGoal.show(ID);
}
let safe = null, cuts = new Set(), half = -1, seenZ = '';
function keepRun() { if (safe && (state === 'play' || state === 'pause')) { save.run = {x: sim.x, y: sim.y, a: [sim.tx - sim.x, sim.ty - sim.y], t: time, max: maxY, maxT, falls, open: [...world.open], cuts: [...cuts]}; store(); } }
function pause() { state = 'pause'; dropInput(); keepRun(); $('#pInfo').textContent = `최고 ${cm(maxY)}cm · ${fmtT(time)}`; show('#pause', true); }
function resume() { show('#pause', false); state = 'play'; tPrev = performance.now(); }
function finish(clear) {
  state = 'end'; dropInput(); const h = cm(maxY), tt = clear ? time : maxT;
  if (h > save.best || h === save.best && (!save.bestT || tt < save.bestT)) { save.best = h; save.bestT = tt; } if (clear) save.clear++; save.run = null; safe = null; store();
  $('#eT').textContent = clear ? '탈출 성공' : '도전 끝'; $('#eH').textContent = h + 'cm'; $('#eS').textContent = `${zoneAt(maxY, maxX)} · ${fmtT(tt)} · 떨어짐 ${falls}번 · 지름길 ${cuts.size}/${CUTS.length}`; $('#eF').textContent = FACTS[Math.random() * FACTS.length | 0];
  show('#hud', false); show('#end', true); if (clear) [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => ping(f, .2, .5, 'triangle'), i * 130));
  if (window.BioGoal) BioGoal.result(ID, h, {text: `${h}cm · ${fmtT(tt)}`, rank: {v: BioGoal.key([[h, 1e5, 1], [Math.floor(tt), 1e6, -1]]), f: {h, time: Math.floor(tt), zone: clear ? '탈출!' : zoneAt(maxY, maxX)}}});
}
function titleUI() { const r = save.run; show('#cont', !!r); if (r) $('#cont').textContent = `이어하기 (${cm(r.y)}cm)`; $('#start').textContent = r ? '처음부터' : '시작하기'; $('#start').classList.toggle('sub', !!r); $('#tBest').textContent = save.best ? `최고 ${save.best}cm · ${fmtT(save.bestT)}` : ''; }
function toTitle() { keepRun(); state = 'title'; show('#hud', false); show('#pause', false); show('#end', false); show('#title', true); demo(); titleUI(); }
function demo() { sim = new Sim(world, .1, .02); prev = [sim.x, sim.y, sim.tx, sim.ty]; }
$('#start').onclick = () => { if (save.run && !$('#start').dataset.ok) { $('#start').dataset.ok = 1; $('#start').textContent = '정말 처음부터? 한 번 더'; return; } delete $('#start').dataset.ok; save.run = null; store(); begin(); };
$('#cont').onclick = () => begin(save.run); $('#pBtn').onclick = pause; $('#resume').onclick = resume; $('#giveup').onclick = () => { show('#pause', false); finish(false); }; $('#pTitle').onclick = toTitle; $('#again').onclick = () => begin(); $('#eTitle').onclick = toTitle;
document.querySelectorAll('.hub').forEach(b => b.onclick = () => { keepRun(); location.href = '../index.html'; });
const sndUI = () => document.querySelectorAll('.snd').forEach(b => { b.textContent = save.sound ? '소리 켜짐' : '소리 꺼짐'; }); document.querySelectorAll('.snd').forEach(b => b.onclick = () => { audio(); save.sound = !save.sound; if (mg) mg.gain.value = save.sound ? .5 : 0; store(); sndUI(); }); sndUI();
let toastT = 0, hintAt = -1; const toast = (t, ms) => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), ms); };
// ---------- 한 프레임
let tPrev = performance.now(), hudN = 0, clock = 0, gOld = '', rest = 0;
function events() {
  for (const e of sim.ev) {
    if (e[0] === 'bite') { ping(1250, .16, .09, 'square'); noise(2600, .22, .06); burst(sim.tx, sim.ty, 9, .8); if (navigator.vibrate && touch) navigator.vibrate(14); }
    else if (e[0] === 'unbite') noise(1700, .08, .05); else { hitSound(e[0], e[1], e[2]); if (e[0] === 'land' && e[1] > 4) { shake = Math.min(.12, e[1] * .012); burst(sim.x, sim.y + .05, 8, .7); } else if (e[0] === 'tip' && e[1] > 5) burst(sim.tx, sim.ty, 3, .5); }
  } sim.ev.length = 0;
}
// 처음 보이는 순간 멈칫하지 않게: 모든 소품의 셰이더·그림·모양을 시작 전에 그래픽 장치로 올려 둠
async function warm() {
  const off = []; sc.traverse(o => { if (o.isMesh) { if (o.frustumCulled) { off.push(o); o.frustumCulled = false; } const m = o.material; if (m.map) rn.initTexture(m.map); } });
  try { await Promise.race([rn.compileAsync(sc, cam), new Promise(r => setTimeout(r, 4000))]); rn.render(sc, cam); } catch (e) { console.warn(e); }
  off.forEach(o => { o.frustumCulled = true; });
}
function frame(now) {
  requestAnimationFrame(frame); if (!pl) return;
  const raw = (now - tPrev) / 1000, dt = clamp(raw, 0, .05); tPrev = now; clock += dt;
  if (state === 'play') {
    if (mouse.on) { v3.set(sim.x, sim.y + C.sy, 0).project(cam); const k = pxPerM(); aim[0] = (mouse.x - (v3.x + 1) / 2 * W) / k; aim[1] = -(mouse.y - (1 - v3.y) / 2 * HH) / k; }
    sim.setAim(aim[0], aim[1]);
  } else if (state === 'title' || state === 'load') { const a = clock * .7; sim.setAim(.75 + Math.sin(a) * .25, .45 + Math.cos(a * 1.3) * .3); }
  if (state === 'play' || state === 'title') {
    acc += dt; while (acc >= H) { prev = [sim.x, sim.y, sim.tx, sim.ty]; sim.step(); acc -= H; } events();
    if (state === 'play') {
      time += dt; peak = Math.max(peak, sim.y);
      if (sim.y < -6 || !isFinite(sim.x + sim.y)) { begin(safe ? {...safe, t: time, max: maxY, maxT, falls, open: [...world.open], cuts: [...cuts]} : null); }
      if (sim.ground) {
        if (peak - sim.y > 1.6) { falls++; toast(FACTS[falls % FACTS.length], 5200); } peak = sim.y;
        if (Math.hypot(sim.vx, sim.vy) < 1.2) { safe = {x: sim.x, y: sim.y + .01}; if (cm(sim.y) > cm(maxY)) { maxY = sim.y; maxX = sim.x; maxT = time; } }
        if (sim.x > GOAL.x && sim.x < GOAL.x + GOAL.w && Math.abs(sim.y - GOAL.y + .45) < .6) { maxY = Math.max(maxY, sim.y); finish(true); }
      }
      for (const l of LEVERS) if (!world.open.has(l.id) && (Math.hypot(sim.tx - l.x, sim.ty - l.y - .45) < .42 || Math.abs(sim.x - l.x) < .3 && Math.abs(sim.y - l.y) < .5)) { world.open.add(l.id); setOpen(l.id, true); toast(l.msg, 6000); ping(240, .25, .12, 'square'); ping(660, .2, .5, 'triangle'); noise(700, .3, .5); burst(l.x, l.y + .5, 14, 1.2); }
      if (sim.ground) { const c = CUTS.findIndex(c => Math.hypot(sim.x - c[1], sim.y - c[2]) < .55); if (c >= 0) half = c; else if (half >= 0) { const c = CUTS[half]; if (Math.abs(sim.x - c[3]) < 1.3 && Math.abs(sim.y - c[4]) < .5) { if (!cuts.has(half)) { cuts.add(half); toast(`${c[0]} 성공! 지름길 ${cuts.size}/${CUTS.length}`, 3600); [660, 880, 1180].forEach((f, i) => setTimeout(() => ping(f, .16, .3, 'triangle'), i * 90)); } half = -1; } else if (sim.y < c[2] - .6) half = -1; } }
      else if (world.open.has('fan') && sim.y > 12 && sim.y < 16 && sim.x > 20.3) half = 6;
      if (sim.y < 1 && !save.clear) { const i = HINTS.findIndex(h => sim.x >= h[0] && sim.x < h[1]); if (i !== hintAt && i >= 0) { hintAt = i; toast(HINTS[i][3], 7000); } }
      if (hudN++ % 6 === 0) { $('#h').textContent = cm(sim.y); $('#z').textContent = zoneAt(sim.y, sim.x); $('#t').textContent = fmtT(time); $('#m').textContent = `최고 ${cm(maxY)}cm`; if (hudN % 600 === 1) keepRun(); }
      const g = sim.bite > 0 ? sim.bite / C.biteT : 1 - clamp(sim.cd / C.biteCd, 0, 1); const gs = g.toFixed(2) + (sim.bite > 0) + (sim.cd > 0); if (gs !== gOld) { gOld = gs; bb.style.setProperty('--g', g.toFixed(2)); bb.classList.toggle('on', sim.bite > 0); bb.classList.toggle('cd', sim.cd > 0); }
    }
  }
  const k = clamp(acc / H, 0, 1), L = (a, b) => a + (b - a) * k, x = L(prev[0], sim.x), y = L(prev[1], sim.y), tx = L(prev[2], sim.tx), ty = L(prev[3], sim.ty);
  if (state !== 'pause') pl.update(sim, x, y, tx, ty, Math.max(dt, .001), clock);
  // 카메라
  const f = 1 - Math.exp(-dt * 6.5), wide = W / HH > 1.1, menu = state === 'title' || state === 'load'; const gx = menu ? x + (wide ? -1.1 : .1) : x + clamp(sim.vx * .1, -.4, .4) + .12, gy = menu ? y + (wide ? 1.05 : .3) : y + 1.12 + clamp(sim.vy * .06, -.6, .2);
  cx.x += (gx - cx.x) * f; cx.y += (gy - cx.y) * f; shake *= Math.exp(-dt * 9); const d = menu ? Math.min(dist, 6.6) : dist, sx = (Math.random() - .5) * shake, sy = (Math.random() - .5) * shake;
  cam.position.set(cx.x + sx, cx.y + .35 + sy, d); cam.lookAt(cx.x + sx, cx.y + sy, 0); cam.updateMatrixWorld();
  const q = .5, lx = Math.round(cx.x / q) * q, ly = Math.round(cx.y / q) * q; sun.position.set(lx + 4.2, ly + 9, 8); sun.target.position.set(lx, ly, 0); sun.target.updateMatrixWorld();
  fan.rotation.z -= dt * 5; tick(dt, cx.y);
  let live = 0; for (let i = 0; i < PN; i++) { const p = pv[i]; if (p[3] <= 0) continue; live = 1; p[3] -= dt; p[1] -= 4 * dt; pp[i * 3] += p[0] * dt; pp[i * 3 + 1] += p[1] * dt; pp[i * 3 + 2] += p[2] * dt; if (p[3] <= 0) pp[i * 3 + 1] = -99; } if (live) pg.attributes.position.needsUpdate = true;
  if (state === 'pause' || state === 'end') { if (rest++ > 20 && rest % 6) return; } else rest = 0;   // 멈춘 화면은 가끔만 그림
  rn.render(sc, cam);
}
demo(); loadPlayer(window.PC_GLB || new URL('./gamja.glb', import.meta.url).href).then(async p => { pl = p; sc.add(p.root); await warm(); tPrev = performance.now(); state = 'title'; show('#load', false); show('#title', true); titleUI(); requestAnimationFrame(frame); }).catch(e => { $('#load').textContent = '불러오지 못했어요. 새로고침해 주세요.'; console.error(e); });
if (/[?&]debug/.test(location.search)) window.__pc = {get sim() { return sim; }, aim, rn, get state() { return state; }, begin, finish, mouse, put(x, y) { sim = new Sim(world, x, y); prev = [x, y, sim.tx, sim.ty]; peak = y; cx.set(x, y + 1, 0); }, cx, world, setOpen, get cuts() { return cuts; }};
