// 셀 팩토리 화면: 3D 그리기 · 조작(키보드·게임패드·터치) · 장치 위 표시 · 소리 · 메뉴/결과
import * as THREE from 'three';
import { Game } from './game.js';
import { RECIPES, RULE } from './data.js';
import { itemMesh, setPlate, charMesh, counterInstances, stationMesh, floorMesh, membrane, toon, COL, CHARS } from './models.js';

const $ = id => document.getElementById(id);
const touch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
document.body.classList.add(touch ? 'touch' : 'pc');
const TOP = 0.92;

// ---------- 3D 기본
const renderer = new THREE.WebGLRenderer({ canvas: $('cv'), antialias: true });
renderer.setPixelRatio(Math.min(window.BioDevice ? BioDevice.maxDpr : 2, devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene(); scene.background = new THREE.Color('#3a2b5c');
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);
scene.add(new THREE.HemisphereLight('#ffffff', '#9a8fc8', 1.5));
const sun = new THREE.DirectionalLight('#ffffff', 1.9); sun.position.set(-4, 10, 7); scene.add(sun);

let game = null, mode = 'solo', active = 0, chars = [], stations = new Map(), world = null;
function build() {
  if (world) scene.remove(world);
  world = new THREE.Group(); scene.add(world); stations.clear();
  world.add(floorMesh(game.W, game.H), membrane(game.W, game.H), counterInstances(game.tiles));
  for (const t of game.tiles) if ('GOKRDSPBT'.includes(t.ch)) { const m = stationMesh(t); world.add(m); stations.set(t, m); }
  chars = game.players.map((p, i) => { const m = charMesh(i); world.add(m); return m; });
  for (const m of itemMeshes.values()) m.removeFromParent();
  itemMeshes.clear();
  fit();
}
function fit() {
  const W = innerWidth, H = innerHeight; renderer.setSize(W, H, false); camera.aspect = W / H;
  const gw = game ? game.W : 13, gh = game ? game.H : 9, el = 56 * Math.PI / 180, half = camera.fov * Math.PI / 360;
  const needV = (gh + 2.4) / 2 * Math.sin(el) + 0.9, needH = (gw + 2.2) / 2;
  let d = Math.max(needV / Math.tan(half), needH / (Math.tan(half) * camera.aspect));
  d *= W / H < 1.3 ? 1.04 : 1.0;
  const cx = (gw - 1) / 2, cz = (gh - 1) / 2 + 0.35;
  camera.position.set(cx, Math.sin(el) * d, cz + Math.cos(el) * d); camera.lookAt(cx, 0, cz - 0.15);
  camera.updateProjectionMatrix();
}
addEventListener('resize', fit);

// ---------- 물건 그리기 (아이디마다 모양 하나)
const itemMeshes = new Map(); let seen = new Set();
function showItem(item, x, y, z, ry = 0, parent = world) {
  let m = itemMeshes.get(item.id);
  if (!m) { m = itemMesh(item.kind); itemMeshes.set(item.id, m); }
  if (item.kind === 'plate') {
    setPlate(m, item);
    const n = item.n || 1, extra = m.userData.extra || (m.userData.extra = []);
    while (extra.length < n - 1) { const e = itemMesh('plate'); setPlate(e, { dirty: true }); e.position.y = 0.06 * (extra.length + 1); m.add(e); extra.push(e); }
    extra.forEach((e, i) => { e.visible = i < n - 1; setPlate(e, { dirty: item.dirty }); });
  }
  if (m.parent !== parent) parent.add(m);
  m.position.set(x, y, z); m.rotation.y = ry; m.visible = true; seen.add(item.id);
}
// 접시 더미(거치대 · 반납대 · 세척대)는 숫자만 있어서 따로 모양을 모아 둠
const stacks = new Map();
function showStack(key, n, dirty, x, y, z) {
  let arr = stacks.get(key); if (!arr) stacks.set(key, arr = []);
  while (arr.length < n) { const m = itemMesh('plate'); world.add(m); arr.push(m); }
  arr.forEach((m, i) => { m.visible = i < n; if (i < n) { setPlate(m, { dirty }); m.position.set(x, y + i * 0.06, z); } });
}

// ---------- 효과 입자 (한 번에 그리는 인스턴스)
const PMAX = 260, pGeo = new THREE.IcosahedronGeometry(0.07, 0), pMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
const pMesh = new THREE.InstancedMesh(pGeo, pMat, PMAX); pMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); pMesh.frustumCulled = false; scene.add(pMesh);
const parts = []; const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
for (let i = 0; i < PMAX; i++) pMesh.setColorAt(i, _c.set('#fff'));
function puff(x, y, z, col, n = 8, o = {}) {
  for (let i = 0; i < n && parts.length < PMAX; i++) {
    const a = Math.random() * 6.283, sp = (o.sp || 1.6) * (0.4 + Math.random() * 0.8);
    parts.push({ x, y, z, vx: Math.cos(a) * sp * (o.flat ? 1 : 0.6) + (o.vx || 0), vy: (o.up ?? 1.8) * (0.5 + Math.random()), vz: Math.sin(a) * sp * (o.flat ? 1 : 0.6) + (o.vz || 0), t: 0, life: o.life || (0.5 + Math.random() * 0.4), s: o.s || 1, c: Array.isArray(col) ? col[i % col.length] : col, g: o.g ?? 3 });
  }
}
function updParts(dt) {
  for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.t += dt; if (p.t >= p.life) { parts.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vy -= p.g * dt; p.vx *= 0.96; p.vz *= 0.96; }
  for (let i = 0; i < PMAX; i++) {
    const p = parts[i];
    if (!p) { _m.makeScale(0, 0, 0); pMesh.setMatrixAt(i, _m); continue; }
    const k = 1 - p.t / p.life; _m.compose(_v.set(p.x, p.y, p.z), _q, _s.setScalar(p.s * (0.4 + k * 0.9))); pMesh.setMatrixAt(i, _m); pMesh.setColorAt(i, _c.set(p.c));
  }
  pMesh.instanceMatrix.needsUpdate = true; if (pMesh.instanceColor) pMesh.instanceColor.needsUpdate = true;
}
// 오염 덩어리 (칸마다)
const fires = new Map();
function fireMesh() {
  const g = new THREE.Group();
  for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.16 + i * 0.03, 10, 8), toon(i & 1 ? '#7d5bd6' : '#58c26a')); m.userData.ph = i * 1.7; g.add(m); }
  world.add(g); return g;
}

// ---------- 소리 (Web Audio로 직접 만듦)
let ac = null, master = null, soundOn = (() => { try { return localStorage.getItem('cellFactorySnd') !== '0'; } catch (e) { return true; } })();
function audio() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.connect(ac.destination); } catch (e) { return null; } } if (ac.state === 'suspended') ac.resume(); master.gain.value = soundOn ? 0.9 : 0; return ac; }
function tone(f, d = 0.1, type = 'square', v = 0.05, slide = 0, when = 0) {
  const a = audio(); if (!a || !soundOn) return;
  const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + when;
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t + d);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(master); o.start(t); o.stop(t + d + 0.03);
}
let noiseBuf = null;
function noise(d = 0.2, v = 0.06, f = 1200, q = 1, when = 0) {
  const a = audio(); if (!a || !soundOn) return;
  if (!noiseBuf) { noiseBuf = a.createBuffer(1, a.sampleRate, a.sampleRate); const ch = noiseBuf.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1; }
  const s = a.createBufferSource(), b = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime + when;
  s.buffer = noiseBuf; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q;
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(b).connect(g).connect(master); s.start(t); s.stop(t + d + 0.02);
}
const SFX = {
  pick: () => tone(880, 0.06, 'square', 0.04, 1.4), drop: () => tone(300, 0.07, 'triangle', 0.06, 0.7),
  throw: () => noise(0.18, 0.06, 900, 0.8), catch: () => { tone(700, 0.05, 'square', 0.04); tone(1200, 0.08, 'triangle', 0.03, 1, 0.04); },
  land: () => tone(200, 0.06, 'triangle', 0.05, 0.6), dash: () => noise(0.12, 0.05, 2200, 1.4),
  chop: () => tone(520 + Math.random() * 80, 0.04, 'square', 0.035, 0.6), chopped: () => { tone(660, 0.08, 'square', 0.04); tone(990, 0.12, 'square', 0.04, 1, 0.07); },
  add: () => tone(420, 0.1, 'sine', 0.07, 1.6), cookStart: () => tone(220, 0.35, 'sawtooth', 0.025, 2),
  cooked: () => { tone(784, 0.1, 'triangle', 0.07); tone(1047, 0.18, 'triangle', 0.07, 1, 0.1); }, warn: () => [0, 0.12, 0.24].forEach(w => tone(1400, 0.06, 'square', 0.03, 1, w)),
  burnt: () => tone(160, 0.4, 'sawtooth', 0.06, 0.5), fire: () => { noise(0.4, 0.05, 300, 0.6); tone(110, 0.3, 'sawtooth', 0.04, 0.8); },
  fireOut: () => noise(0.25, 0.04, 3000, 0.6), wash: () => noise(0.12, 0.03, 1800, 2), washed: () => tone(1180, 0.12, 'sine', 0.06, 1.2),
  plate: () => tone(1320, 0.06, 'triangle', 0.05), trash: () => { tone(260, 0.12, 'square', 0.04, 0.5); noise(0.1, 0.04, 600); },
  deliver: () => { [660, 880, 1320].forEach((f, i) => tone(f, 0.12, 'square', 0.045, 1, i * 0.07)); tone(1760, 0.2, 'triangle', 0.04, 1, 0.22); },
  wrong: () => { tone(220, 0.12, 'square', 0.05); tone(180, 0.18, 'square', 0.05, 1, 0.1); }, fail: () => { tone(330, 0.2, 'sawtooth', 0.05, 0.6); tone(240, 0.3, 'sawtooth', 0.05, 0.6, 0.15); },
  order: () => tone(1568, 0.15, 'sine', 0.05), plateBack: () => tone(980, 0.05, 'triangle', 0.03),
  count: () => tone(660, 0.12, 'square', 0.06), go: () => { tone(990, 0.3, 'square', 0.06); tone(1320, 0.3, 'square', 0.04); },
  hurry: () => [0, 0.15, 0.3].forEach(w => tone(1200, 0.08, 'square', 0.04, 1, w)), end: () => { noise(0.5, 0.05, 2800, 6); tone(1900, 0.5, 'square', 0.04, 0.98); },
  blocked: () => tone(150, 0.08, 'square', 0.04), spray: () => noise(0.08, 0.025, 4000, 0.5),
};
// 배경음악: 밝은 4마디 반복 (남은 시간 30초부터 조금 빠르게)
const bgm = { step: 0, next: 0 };
const PROG = [[60, 64, 67, 72], [57, 60, 64, 69], [53, 57, 60, 65], [55, 59, 62, 67]], mf = n => 440 * Math.pow(2, (n - 69) / 12);
setInterval(() => {
  if (!ac || !soundOn || !game || game.over || game.cd > 0 || document.hidden || paused) return;
  const spb = game.time < 30 ? 0.13 : 0.145;
  if (bgm.next < ac.currentTime) bgm.next = ac.currentTime + 0.05;
  while (bgm.next < ac.currentTime + 0.25) {
    const s = bgm.step, ch = PROG[Math.floor(s / 16) % 4], w = bgm.next - ac.currentTime;
    if (s % 4 === 0) tone(mf(ch[0] - 24), 0.2, 'triangle', 0.07, 0, w);
    if (s % 8 === 4) noise(0.05, 0.02, 5000, 1, w);
    if (s % 2 === 0) tone(mf(ch[(s >> 1) % 4] + 12), 0.09, 'square', 0.014, 0, w);
    if (s % 16 === 14) tone(mf(ch[2] + 24), 0.12, 'triangle', 0.02, 0, w);
    bgm.step++; bgm.next += spb;
  }
}, 80);

// ---------- 아이콘 (주문서 · 레시피용 그림)
const icons = {};
function icon(k) {
  if (icons[k]) return icons[k];
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  x.lineWidth = 4; x.strokeStyle = '#1b1530'; x.lineJoin = 'round';
  const poly = (cx, cy, r, n, rot, col) => { x.beginPath(); for (let i = 0; i < n; i++) { const a = rot + i / n * 6.283; x[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * r, cy + Math.sin(a) * r); } x.closePath(); x.fillStyle = col; x.fill(); x.stroke(); };
  const dot = (cx, cy, r, col) => { x.beginPath(); x.arc(cx, cy, r, 0, 6.283); x.fillStyle = col; x.fill(); x.stroke(); };
  if (k === 'glucose') poly(32, 32, 22, 6, 0, COL.glucose);
  else if (k === 'pyruvate') { poly(21, 34, 14, 3, -1.57, COL.pyruvate); poly(43, 32, 14, 3, -1.2, COL.pyruvate); }
  else if (k === 'oxygen') { dot(22, 32, 13, COL.oxygen); dot(42, 32, 13, COL.oxygen); }
  else if (k === 'atp') { poly(18, 32, 13, 5, -1.57, COL.atp); dot(35, 32, 7, COL.phos); dot(46, 32, 7, COL.phos); dot(57, 32, 6, COL.phos); }
  else if (k === 'cut') { x.beginPath(); x.moveTo(32, 32); x.arc(32, 32, 22, 0.6, 5.68); x.closePath(); x.fillStyle = COL.enzyme; x.fill(); x.stroke(); dot(34, 21, 3, '#1b1530'); }
  else if (k === 'mito') { x.beginPath(); x.ellipse(32, 32, 26, 16, 0, 0, 6.283); x.fillStyle = COL.mito; x.fill(); x.stroke(); x.beginPath(); x.moveTo(12, 32); for (let i = 0; i < 6; i++) x.lineTo(16 + i * 7, i & 1 ? 40 : 24); x.lineTo(52, 32); x.strokeStyle = COL.mitoDark; x.stroke(); }
  else if (k === 'plate') { x.beginPath(); x.ellipse(32, 36, 26, 12, 0, 0, 6.283); x.fillStyle = '#d6f6ff'; x.fill(); x.stroke(); }
  return icons[k] = c.toDataURL();
}
const img = k => `<img src="${icon(k)}" alt="">`;
function recipeHTML(r) { return RECIPES[r].steps.map(img).join('<span>›</span>') + '<span>›</span>' + img('plate'); }
$('rcATP').innerHTML = recipeHTML('atp'); $('rcPYR').innerHTML = recipeHTML('pyruvate');

// ---------- 주문서 · 점수 화면
let shownOrders = [];
function syncOrders() {
  const ids = game.orders.map(o => o.id).join(',');
  if (ids !== shownOrders.map(o => o.id).join(',')) {
    const box = $('orders');
    for (const el of [...box.children]) if (!game.orders.some(o => 'o' + o.id === el.id) && !el.classList.contains('out') && !el.classList.contains('bad')) { el.classList.add(el.dataset.ok ? 'out' : 'bad'); setTimeout(() => el.remove(), 350); }
    for (const o of game.orders) if (!$('o' + o.id)) {
      const R = RECIPES[o.r], d = document.createElement('div'); d.className = 'od cp'; d.id = 'o' + o.id;
      d.innerHTML = `<div class="bar"><i></i></div><div class="nm">${img(o.r)}${R.name}</div><div class="st">${R.steps.slice(0, -1).map(img).join('<b>+</b>')}</div>`;
      box.appendChild(d);
    }
    shownOrders = game.orders.slice();
  }
  for (const o of game.orders) { const el = $('o' + o.id); if (!el) continue; const k = o.t / o.total, i = el.querySelector('.bar i'); i.style.width = (k * 100) + '%'; i.style.background = k > 0.5 ? '#3fd0b0' : k > 0.25 ? '#ffc23d' : '#ff5b5b'; }
}
function markDelivered(r) { const el = [...$('orders').children].find(e => !e.dataset.ok && game.orders.every(o => 'o' + o.id !== e.id)); if (el) el.dataset.ok = 1; }

// ---------- 장치 위 표시 (진행 막대 · 완성 · 경고)
const ovEls = new Map(); let ovSeen = new Set();
const proj = (x, y, z) => { _v.set(x, y, z).project(camera); return [(_v.x + 1) / 2 * innerWidth, (1 - _v.y) / 2 * innerHeight]; };
function ovEl(key, cls, html = '') { let e = ovEls.get(key); if (!e) { e = document.createElement('div'); $('ov').appendChild(e); ovEls.set(key, e); } if (e.className !== cls) { e.className = cls; e.innerHTML = html; } ovSeen.add(key); return e; }
function bar(key, x, z, k, cls = '') { const [sx, sy] = proj(x, 1.55, z), e = ovEl(key, 'pb ' + cls, '<i></i>'); e.style.left = sx + 'px'; e.style.top = sy + 'px'; e.firstChild.style.width = Math.min(100, k * 100) + '%'; }
function badge(key, x, z, cls, txt) { const [sx, sy] = proj(x, 1.75, z), e = ovEl(key, 'ic ' + cls, txt); e.style.left = sx + 'px'; e.style.top = sy + 'px'; }
function popAt(x, z, txt, col = '#fff') { const [sx, sy] = proj(x, 1.4, z), e = document.createElement('div'); e.className = 'pop'; e.textContent = txt; e.style.left = sx + 'px'; e.style.top = sy + 'px'; e.style.color = col; $('ov').appendChild(e); setTimeout(() => e.remove(), 1150); }

// ---------- 조작
const keys = new Set(), prev = [{}, {}];
addEventListener('keydown', e => { if (e.code === 'Tab' || e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault(); if (!e.repeat) keys.add(e.code); audio(); });
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => keys.clear());
const K = c => keys.has(c);
const T = { mx: 0, mz: 0, grab: false, work: false, dash: false, swap: false };   // 터치 상태
function joystick() {
  const j = $('joy'), knob = j.firstElementChild; let id = null, cx = 0, cy = 0;
  const R = () => j.getBoundingClientRect().width / 2;
  j.addEventListener('pointerdown', e => { id = e.pointerId; j.setPointerCapture(id); const b = j.getBoundingClientRect(); cx = b.left + b.width / 2; cy = b.top + b.height / 2; move(e); audio(); });
  const move = e => { if (e.pointerId !== id) return; let dx = e.clientX - cx, dy = e.clientY - cy; const r = R(), d = Math.hypot(dx, dy); if (d > r) { dx *= r / d; dy *= r / d; } knob.style.transform = `translate(${dx}px,${dy}px)`; T.mx = dx / r; T.mz = dy / r; if (Math.hypot(T.mx, T.mz) < 0.18) T.mx = T.mz = 0; };
  j.addEventListener('pointermove', move);
  const up = e => { if (e.pointerId !== id) return; id = null; knob.style.transform = ''; T.mx = T.mz = 0; };
  j.addEventListener('pointerup', up); j.addEventListener('pointercancel', up);
  for (const [el, k] of [['tGrab', 'grab'], ['tWork', 'work'], ['tDash', 'dash'], ['tSwap', 'swap']]) {
    const b = $(el);
    b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); T[k] = true; b.classList.add('on'); audio(); });
    const off = () => { T[k] = false; b.classList.remove('on'); };
    b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off);
  }
}
joystick();
function pad(i) {
  const p = (navigator.getGamepads ? navigator.getGamepads() : [])[i];
  if (!p) return null;
  const ax = Math.abs(p.axes[0]) > 0.2 ? p.axes[0] : 0, az = Math.abs(p.axes[1]) > 0.2 ? p.axes[1] : 0, b = n => !!(p.buttons[n] && p.buttons[n].pressed);
  return { mx: ax + (b(15) ? 1 : 0) - (b(14) ? 1 : 0), mz: az + (b(13) ? 1 : 0) - (b(12) ? 1 : 0), grab: b(0), work: b(2), dash: b(1), swap: b(3) || b(4) || b(5) };
}
// 사람 하나의 입력 상태 (눌린 그대로)
function raw(slot) {
  const g = pad(slot) || {};
  if (mode === 'solo') {
    return {
      mx: (K('KeyD') || K('ArrowRight') ? 1 : 0) - (K('KeyA') || K('ArrowLeft') ? 1 : 0) + T.mx + (g.mx || 0),
      mz: (K('KeyS') || K('ArrowDown') ? 1 : 0) - (K('KeyW') || K('ArrowUp') ? 1 : 0) + T.mz + (g.mz || 0),
      grab: K('Space') || K('KeyJ') || T.grab || !!g.grab, work: K('KeyE') || K('KeyK') || K('ControlLeft') || T.work || !!g.work,
      dash: K('ShiftLeft') || K('ShiftRight') || K('KeyL') || T.dash || !!g.dash, swap: K('Tab') || K('KeyQ') || T.swap || !!g.swap,
    };
  }
  if (slot === 0) return {
    mx: (K('KeyD') ? 1 : 0) - (K('KeyA') ? 1 : 0) + (g.mx || 0) + T.mx, mz: (K('KeyS') ? 1 : 0) - (K('KeyW') ? 1 : 0) + (g.mz || 0) + T.mz,
    grab: K('Space') || !!g.grab || T.grab, work: K('KeyE') || K('ControlLeft') || !!g.work || T.work, dash: K('ShiftLeft') || !!g.dash || T.dash,
  };
  return {
    mx: (K('ArrowRight') ? 1 : 0) - (K('ArrowLeft') ? 1 : 0) + (g.mx || 0), mz: (K('ArrowDown') ? 1 : 0) - (K('ArrowUp') ? 1 : 0) + (g.mz || 0),
    grab: K('Slash') || K('Numpad0') || K('Enter') || !!g.grab, work: K('Period') || K('NumpadDecimal') || !!g.work, dash: K('ShiftRight') || !!g.dash,
  };
}
const auto = [false, false];   // 혼자 할 때: 교대한 요원이 하던 작업을 계속
function inputs() {
  const out = [{}, {}];
  if (mode === 'solo') {
    const r = raw(0), pv = prev[0];
    if (r.swap && !pv.swap) { auto[active] = game.players[active].working; active = 1 - active; auto[active] = false; SFX.pick(); }
    out[active] = { mx: r.mx, mz: r.mz, grab: r.grab && !pv.grab, work: r.work, workPress: r.work && !pv.work, dash: r.dash && !pv.dash };
    const o = 1 - active; out[o] = { work: auto[o] };
    if (auto[o] && !game.players[o].working && game.cd <= 0) auto[o] = false;
    prev[0] = r;
  } else for (let i = 0; i < 2; i++) { const r = raw(i), pv = prev[i]; out[i] = { mx: r.mx, mz: r.mz, grab: r.grab && !pv.grab, work: r.work, workPress: r.work && !pv.work, dash: r.dash && !pv.dash }; prev[i] = r; }
  return out;
}

// ---------- 사건 → 소리 · 효과
let chopTick = 0, washTick = 0, sprayTick = 0;
function handle(ev) {
  for (const e of ev) {
    if (SFX[e.type]) SFX[e.type]();
    const x = e.x, z = e.z;
    switch (e.type) {
      case 'chopped': puff(x, TOP + 0.2, z, [COL.pyruvate, COL.glucose], 10, { sp: 1.2 }); break;
      case 'washed': puff(x, TOP + 0.3, z, ['#bfefff', '#ffffff'], 10, { up: 2.4 }); break;
      case 'cooked': puff(x, TOP + 0.6, z, [COL.phos, '#ffffff'], 14, { up: 2.6 }); break;
      case 'burnt': puff(x, TOP + 0.6, z, ['#4a4a4a', '#6b6a3a'], 16, { up: 1.4, g: -0.5, life: 1.2 }); break;
      case 'fire': puff(x, TOP + 0.3, z, ['#7d5bd6', '#58c26a'], 14, { up: 1.2 }); break;
      case 'fireOut': puff(x, TOP + 0.3, z, ['#ffffff', '#d9fff0'], 12, { up: 1.6 }); break;
      case 'deliver':
        puff(x, TOP + 0.4, z, [COL.phos, COL.atp, '#7be38a', '#8fe3ff'], 26, { up: 3.4, sp: 2.4 });
        popAt(x, z, '+' + e.pts + (e.combo > 1 ? ` 콤보×${e.combo}` : ''), e.combo > 1 ? '#ffd23f' : '#ffffff'); markDelivered(e.r);
        flashCombo(); break;
      case 'trash': { const m = stations.get(game.tile(x, z)); if (m && m.userData.lid) m.userData.lidT = 0.35; puff(x, 1.1, z, ['#e3c8ff', '#a46be0'], 8); break; }
      case 'wrong': if (x != null) popAt(x, z, '이건 아니에요!', '#ffb0b0'); break;
      case 'fail': popAtOrders('주문 놓침 −' + RULE.failPenalty); break;
      case 'land': if (x != null) puff(x, 0.15, z, '#ffffff', 5, { sp: 1, up: 1 }); break;
      case 'count': $('big').textContent = e.n; bigPulse(); break;
      case 'go': $('big').textContent = '시작!'; bigPulse(); setTimeout(() => { if ($('big').textContent === '시작!') $('big').textContent = ''; }, 800); break;
      case 'end': $('big').textContent = '끝!'; bigPulse(); setTimeout(showResult, 1300); break;
      case 'dash': { const p = game.players[e.p]; puff(p.x, 0.2, p.z, '#ffffff', 6, { sp: 1, up: 0.6 }); break; }
    }
  }
}
function bigPulse() { const b = $('big'); b.style.transition = 'none'; b.style.transform = 'translate(-50%,-50%) scale(1.5)'; requestAnimationFrame(() => { b.style.transition = 'transform .35s cubic-bezier(.2,.9,.3,1.4)'; b.style.transform = 'translate(-50%,-50%) scale(1)'; }); }
function popAtOrders(t) { const e = document.createElement('div'); e.className = 'pop'; e.textContent = t; e.style.left = '120px'; e.style.top = '120px'; e.style.color = '#ff8a8a'; $('ov').appendChild(e); setTimeout(() => e.remove(), 1150); }
function flashCombo() { const c = $('combo'); if (game.combo > 1) { c.textContent = '콤보 ×' + game.combo; c.classList.remove('hidden'); } else c.classList.add('hidden'); }

// ---------- 그리기 (매 프레임)
let T0 = 0;
function draw(dt) {
  T0 += dt; seen = new Set(); ovSeen = new Set();
  // 요원
  game.players.forEach((p, i) => {
    const m = chars[i], u = m.userData; m.position.set(p.x, 0, p.z);
    const want = Math.atan2(p.dx, p.dz); let d = want - m.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); m.rotation.y += d * Math.min(1, dt * 16);
    const sp = Math.hypot(p.vx, p.vz), walk = Math.min(1, sp / RULE.speed);
    u.body.position.y = Math.abs(Math.sin(p.walk * 3.2)) * 0.07 * walk;
    u.body.scale.set(1 + (p.dashT > 0 ? 0.12 : 0), 1 - (p.dashT > 0 ? 0.12 : 0), 1);
    u.feet.forEach((f, k) => { f.position.z = 0.03 + Math.sin(p.walk * 3.2 + k * Math.PI) * 0.12 * walk; });
    const work = p.working ? Math.sin(T0 * 30) * 0.06 : 0;
    u.hands.forEach((h, k) => { const s = k ? 1 : -1; if (p.hold) h.position.set(s * 0.24, 0.5, 0.36); else if (p.working || p.spraying) h.position.set(s * 0.22, 0.48 + work * (k ? 1 : -1), 0.34); else h.position.set(s * 0.36, 0.42 + Math.sin(p.walk * 3.2 + k * Math.PI) * 0.03 * walk, 0.08); });
    u.arrow.visible = mode === 'solo' && i === active; u.arrow.position.y = 1.25 + Math.sin(T0 * 5) * 0.06;
    u.ring.material.opacity = mode === 'solo' && i !== active ? 0.35 : 0.85;
    if (p.hold) { _v.set(0, 0.5, 0.44).applyAxisAngle(_up, m.rotation.y); showItem(p.hold, p.x + _v.x, _v.y + u.body.position.y, p.z + _v.z, m.rotation.y); }
    if (p.working) { const t = game.target(p); if (t) { if (t.ch === 'K' && (chopTick -= dt) < 0) { chopTick = 0.18; SFX.chop(); puff(t.x, TOP + 0.15, t.z, COL.glucose, 2, { sp: 0.8, up: 1.2 }); } if (t.ch === 'S' && (washTick -= dt) < 0) { washTick = 0.3; SFX.wash(); puff(t.x, TOP + 0.25, t.z, '#bfefff', 3, { up: 1.6 }); } } }
    if (p.spraying) { if ((sprayTick -= dt) < 0) { sprayTick = 0.09; SFX.spray(); } puff(p.x + p.dx * 0.5, 0.6, p.z + p.dz * 0.5, ['#e8fff6', '#bff5e1'], 2, { vx: p.dx * 4, vz: p.dz * 4, sp: 0.7, up: 0.4, g: 0, life: 0.45 }); }
  });
  // 칸 위의 물건 · 장치
  for (const t of game.tiles) {
    if (t.item) showItem(t.item, t.x, TOP + (t.ch === 'K' ? 0.05 : 0), t.z);
    const m = stations.get(t);
    if (t.ch === 'P') showStack('P', game.rack.clean, false, t.x, TOP + 0.05, t.z);
    if (t.ch === 'B') showStack('B', t.dirty, true, t.x, TOP + 0.05, t.z);
    if (t.ch === 'S') showStack('S', t.dirty, true, t.x, TOP + 0.12, t.z);
    if ((t.ch === 'K' || t.ch === 'S') && t.prog > 0) bar('pb' + t.x + ',' + t.z, t.x, t.z, t.prog);
    if (t.ch === 'K' && m) m.userData.enz.rotation.z = t.prog > 0 ? Math.abs(Math.sin(T0 * 14)) * 0.5 : 0;
    if (t.r && m) {
      const r = t.r, u = m.userData;
      u.pyr.visible = r.pyr && r.state === 'idle'; u.oxy.visible = r.oxy && r.state === 'idle';
      u.pyr.position.y = TOP + 0.72 + Math.sin(T0 * 3) * 0.04; u.oxy.position.y = TOP + 0.68 + Math.sin(T0 * 3 + 1) * 0.04;
      u.glow.material.opacity = r.state === 'cook' ? 0.18 + 0.12 * Math.sin(T0 * 8) : r.state === 'done' ? 0.35 : 0;
      u.shell.material = toon(r.state === 'burnt' ? '#5a4a3a' : COL.mito);
      const warn = r.state === 'done' && r.t > RULE.warnTime;
      m.position.x = t.x + (warn ? Math.sin(T0 * 60) * 0.02 : 0);
      if (r.state === 'cook') { bar('rb' + t.x, t.x, t.z, r.t / RULE.cookTime, 'cook'); if (Math.random() < dt * 6) puff(t.x, TOP + 0.65, t.z, '#ffffff', 1, { sp: 0.3, up: 0.8, g: -0.6, life: 0.8 }); }
      if (r.state === 'done') { if (warn) badge('rw' + t.x, t.x, t.z, 'warn', '!'); else badge('rk' + t.x, t.x, t.z, 'ok', '✓'); }
      if (r.state === 'burnt' && Math.random() < dt * 8) puff(t.x, TOP + 0.6, t.z, ['#4a4a4a', '#6b6a3a'], 1, { sp: 0.3, up: 0.9, g: -0.6, life: 1 });
    }
    if (t.ch === 'D' && m) m.userData.belt.material.map.offset.y = -T0 * 0.8;
    if (t.ch === 'T' && m && m.userData.lidT != null) { m.userData.lidT -= dt; m.userData.lid.position.y = 0.72 + Math.max(0, m.userData.lidT) * 0.6; }
    // 오염
    let f = fires.get(t);
    if (t.fire > 0) {
      if (!f) { f = fireMesh(); fires.set(t, f); }
      f.visible = true; f.position.set(t.x, TOP + 0.1, t.z); f.scale.setScalar(0.5 + t.fire * 0.6);
      f.children.forEach((b, i) => { const ph = b.userData.ph + T0 * 3; b.position.set(Math.cos(ph) * 0.18, 0.12 + Math.abs(Math.sin(ph * 1.3)) * 0.2, Math.sin(ph) * 0.18); });
      if (Math.random() < dt * 5) puff(t.x, TOP + 0.4, t.z, ['#7d5bd6', '#58c26a'], 1, { sp: 0.4, up: 1, g: -0.4, life: 0.9 });
    } else if (f) f.visible = false;
  }
  for (const fl of game.floor) { const h = fl.fly ? 0.75 + Math.sin(Math.PI * Math.min(1, fl.t / RULE.throwTime)) * 0.5 : 0.02; showItem(fl.item, fl.x, h, fl.z, fl.fly ? T0 * 12 : 0); }
  for (const [id, m] of itemMeshes) if (!seen.has(id)) { m.removeFromParent(); itemMeshes.delete(id); }
  for (const [k, e] of ovEls) if (!ovSeen.has(k)) { e.remove(); ovEls.delete(k); }
  updParts(dt);
  renderer.render(scene, camera);
}
const _up = new THREE.Vector3(0, 1, 0);

// ---------- 화면 글자 (시간 · 점수)
function hud() {
  const s = Math.ceil(game.time), tm = $('timer');
  tm.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  tm.classList.toggle('hurry', game.time <= 30 && !game.over);
  $('sc').textContent = game.score;
  if (game.combo < 2) $('combo').classList.add('hidden');
  syncOrders();
}

// ---------- 메뉴 · 결과
let paused = true;
function start(m) {
  mode = m; active = 0; auto[0] = auto[1] = false; prev[0] = {}; prev[1] = {};
  game = new Game({ players: 2 }); build(); $('orders').innerHTML = ''; shownOrders = [];
  for (const f of fires.values()) f.removeFromParent(); fires.clear();
  for (const arr of stacks.values()) arr.forEach(x => x.removeFromParent()); stacks.clear();
  parts.length = 0; $('big').textContent = '';
  $('menu').classList.add('hidden'); $('result').classList.add('hidden');
  $('tSwap').classList.toggle('hidden', mode !== 'solo');
  paused = false; audio(); SFX.count();
  $('big').textContent = '3'; bigPulse();
}
function best() { try { return JSON.parse(localStorage.getItem('cellFactoryBest') || '{}'); } catch (e) { return {}; } }
function showResult() {
  const st = game.stars(), b = best(), prevBest = b.score || 0;
  if (game.score > prevBest) { b.score = game.score; b.stars = Math.max(b.stars || 0, st); try { localStorage.setItem('cellFactoryBest', JSON.stringify(b)); } catch (e) {} }
  $('rStars').innerHTML = [0, 1, 2].map(i => `<i class="${i < st ? 'on' : ''}" style="animation-delay:${0.25 + i * 0.3}s">★</i>`).join('');
  [0, 1, 2].forEach(i => { if (i < st) setTimeout(() => tone(880 + i * 220, 0.18, 'square', 0.05), 250 + i * 300); });
  $('rScore').textContent = game.score; $('rDel').textContent = game.delivered; $('rFail').textContent = game.failed; $('rTip').textContent = game.tips;
  $('rBest').textContent = game.score > prevBest && game.score > 0 ? '새 최고 기록!' : `최고 기록 ${prevBest}점 · 별 기준 ${RULE.stars.join(' / ')}점`;
  $('rSci').innerHTML = '<b>오늘의 과학</b><br>' + Object.values(RECIPES).map(r => '· ' + r.sci).join('<br>');
  $('result').classList.remove('hidden');
}
document.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => start(b.dataset.mode)));
$('rAgain').onclick = () => start(mode);
$('rMenu').onclick = $('btnExit').onclick = () => { paused = true; $('result').classList.add('hidden'); $('menu').classList.remove('hidden'); };
$('mExit').onclick = $('rExit').onclick = () => { location.href = '../index.html'; };
$('btnSnd').onclick = () => { soundOn = !soundOn; try { localStorage.setItem('cellFactorySnd', soundOn ? '1' : '0'); } catch (e) {} audio(); $('btnSnd').style.opacity = soundOn ? 1 : 0.45; };
$('btnSnd').style.opacity = soundOn ? 1 : 0.45;
$('rotOk').onclick = () => document.body.classList.add('rotok');
$('keys').innerHTML = touch
  ? '<b>조작</b> 왼쪽 조이스틱으로 이동 · <b>집기</b> 버튼 · <b>작업</b>은 누르고 있기(들고 있으면 던지기) · <b>교대</b>로 다른 요원 조종'
  : '<b>혼자</b> <kbd>WASD</kbd>/<kbd>방향키</kbd> 이동 · <kbd>Space</kbd> 집기/놓기 · <kbd>E</kbd> 작업(누르고 있기)·던지기 · <kbd>Shift</kbd> 대시 · <kbd>Tab</kbd> 교대<br><b>둘이</b> 1P <kbd>WASD</kbd> <kbd>Space</kbd> <kbd>E</kbd> <kbd>Shift</kbd> · 2P <kbd>방향키</kbd> <kbd>/</kbd> 집기 <kbd>.</kbd> 작업 <kbd>오른쪽 Shift</kbd> 대시 · 게임패드 A 집기 X 작업 B 대시';
document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });

// ---------- 시작 화면 뒤에 맵을 미리 보여 줌
game = new Game({ players: 2 }); build();
let last = performance.now(), acc = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!paused && !document.hidden) {
    const inp = inputs();
    acc += dt; while (acc >= 1 / 120) { game.step(1 / 120, inp); inp.forEach(k => { k.grab = k.workPress = k.dash = false; }); acc -= 1 / 120; }
    handle(game.events); game.events.length = 0;
    hud();
  }
  draw(dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.CF = { get game() { return game; }, start, SFX };
