// 셀 팩토리 화면: 3D 그리기 · 조작(키보드·게임패드·터치) · 장치 위 표시 · 소리 · 메뉴/결과
import * as THREE from 'three';
import { Game } from './game.js';
import { RECIPES, RULE, LEVELS, REGIONS, COOK, WORK, BOX, ITEMS } from './data.js';
import { itemMesh, setPlate, charMesh, setFace, counterInstances, stationMesh, floorMesh, membrane, cytoplasm, decorMesh, toon, COL, CHARS, flowMesh, flowTex, convTex, convMesh, portalMesh, streamTex, streamMesh, raftMesh, splitMesh, wallMesh, virusMesh } from './models.js';
import { FX } from './fx.js';
import { NET } from './online.js';

const $ = id => document.getElementById(id);
const touch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
document.body.classList.add(touch ? 'touch' : 'pc');
const TOP = 0.92;

// ---------- 3D 기본
const renderer = new THREE.WebGLRenderer({ canvas: $('cv'), antialias: true });
if (window.BioDevice && BioDevice.tuneGL) BioDevice.tuneGL(renderer); // 기기별 해상도 상한 + 느려지면 자동으로 낮춤
renderer.setPixelRatio(Math.min(window.BioDevice ? BioDevice.maxDpr : 2, devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene(); scene.background = new THREE.Color('#3a2b5c');
if (window.BioBatch) BioBatch(renderer, scene, {THREE}); // 같은 모양은 묶어서 한 번에 그림
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);
const hemi = new THREE.HemisphereLight('#ffffff', '#9a8fc8', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffffff', 1.9); sun.position.set(-4, 10, 7); scene.add(sun);

let online = null, th = REGIONS[0], dev = null, game = null, mode = 'solo', active = 0, chars = [], stations = new Map(), world = null, cyto = null, anim = [], shake = 0;
const decor = new Map(); let camBase = null;
let sel = (() => { try { const v = JSON.parse(localStorage.getItem('cellFactoryChars')); if (Array.isArray(v) && v.length === 2) return v.map(n => Math.max(0, Math.min(CHARS.length - 1, n | 0))); } catch (e) {} return [0, 1]; })();
const fx = new FX(scene);
function build() {
  if (world) scene.remove(world);
  world = new THREE.Group(); scene.add(world); stations.clear();
  th = REGIONS[game.level.region - 1] || REGIONS[0]; scene.background = new THREE.Color(th.back);
  world.add(floorMesh(game.W, game.H, th, game.tiles), membrane(game.W, game.H, th), counterInstances(game.tiles));
  cyto = cytoplasm(game.W, game.H, th); world.add(cyto);
  // 맵 장치
  dev = { flow: flowTex(), conv: convTex(), stream: streamTex(), portals: [], rafts: [], splits: [], walls: [], viruses: new Map() };
  for (const t of game.tiles) {
    if (t.flow) world.add(flowMesh(t, dev.flow));
    if (t.conv) world.add(convMesh(t, dev.conv));
    if (t.pit) { const h = game.tile(t.x - 1, t.z)?.pit || game.tile(t.x + 1, t.z)?.pit; world.add(streamMesh(t, dev.stream, h)); }
    if (t.split) { const m = splitMesh(t); world.add(m); dev.splits.push(m); }
  }
  const PC = ['#7be3ff', '#ffd23f', '#ff9ec4'];
  game.portals.forEach((t, i) => { const m = portalMesh(t, PC[(i >> 1) % 3]); world.add(m); dev.portals.push(m); });
  dev.rafts = game.rafts.map(() => { const m = raftMesh(); world.add(m); return m; });
  decor.clear();
  [[0, 0], [game.W - 1, 0], [0, game.H - 1], [game.W - 1, game.H - 1]].forEach(([x, z], i) => { const t = game.tile(x, z); if (t && t.ch === 'C') { const d = decorMesh(i); d.position.set(x + (x ? 0.1 : -0.1), TOP, z + (z ? 0.1 : -0.12)); d.rotation.y = i * 0.9; world.add(d); decor.set(t, d); } });
  for (const t of game.tiles) if (BOX[t.ch] || WORK[t.ch] || COOK[t.ch] || 'DSPBT'.includes(t.ch)) { const m = stationMesh(t); world.add(m); stations.set(t, m); }
  const cs = charSel(); chars = game.players.map((p, i) => { const m = charMesh(cs[i] ?? i % CHARS.length, i); world.add(m); return m; });
  anim = game.players.map(() => ({ pick: 0, thr: 0, cat: 0, emo: null, emoT: 0, blink: 2 + Math.random() * 2, land: 0, step: 0 }));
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
  camera.position.set(cx, Math.sin(el) * d, cz + Math.cos(el) * d); camera.lookAt(cx, 0, cz - 0.15); camBase = camera.position.clone();
  camera.updateProjectionMatrix();
  fx.setScale(H * renderer.getPixelRatio(), camera.fov);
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
  m.position.set(x, y, z); m.rotation.y = ry; m.scale.y = 1; m.visible = true; seen.add(item.id);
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
  worked: () => { tone(660, 0.08, 'square', 0.04); tone(990, 0.12, 'square', 0.04, 1, 0.07); },
  portal: () => { tone(400, 0.25, 'sine', 0.05, 3); tone(1200, 0.2, 'triangle', 0.02, 0.5, 0.1); },
  splash: () => { noise(0.3, 0.06, 700, 0.7); tone(300, 0.2, 'sine', 0.04, 0.4); },
  virus: () => { tone(180, 0.18, 'sawtooth', 0.03, 1.6); tone(240, 0.18, 'sawtooth', 0.025, 1.4, 0.12); },
  infect: () => { tone(120, 0.4, 'sawtooth', 0.06, 0.5); noise(0.3, 0.05, 400, 0.8); },
  virusDie: () => { tone(900, 0.06, 'square', 0.04, 1.6); noise(0.15, 0.05, 3000, 1); tone(1400, 0.1, 'triangle', 0.03, 1, 0.06); },
  lightOn: () => [0, 0.08, 0.16].forEach((w, i) => tone(880 + i * 220, 0.15, 'sine', 0.04, 1, w)),
  lightOff: () => tone(500, 0.4, 'sine', 0.04, 0.5),
  divWarn: () => [0, 0.2, 0.4].forEach(w => tone(740, 0.14, 'square', 0.04, 1.2, w)),
  divide: () => { noise(0.5, 0.06, 500, 0.6); tone(220, 0.5, 'triangle', 0.06, 2); },
};
// 배경음악: 밝은 4마디 반복 (남은 시간 30초부터 조금 빠르게)
const bgm = { step: 0, next: 0 };
const PROGS = [
  [[60, 64, 67, 72], [57, 60, 64, 69], [53, 57, 60, 65], [55, 59, 62, 67]],   // 1 밝은 공장
  [[57, 60, 64, 69], [53, 57, 60, 65], [55, 59, 62, 67], [52, 56, 59, 64]],   // 2 신비한 핵
  [[60, 64, 67, 71], [65, 69, 72, 76], [62, 65, 69, 72], [67, 71, 74, 77]],   // 3 산뜻한 온실
  [[57, 60, 64, 69], [57, 60, 64, 69], [53, 57, 60, 65], [55, 59, 62, 67]],   // 4 질주하는 혈관
  [[57, 60, 64, 69], [55, 58, 62, 67], [53, 57, 60, 65], [52, 56, 59, 64]],   // 5 긴장감 면역
  [[60, 64, 67, 72], [62, 65, 69, 74], [64, 67, 71, 76], [65, 69, 72, 77]],   // 6 오르는 분열
], ARP = [[0, 1, 2, 3], [0, 2, 1, 3], [0, 1, 2, 1], [0, 0, 2, 3], [0, 2, 0, 3], [0, 1, 2, 3]], mf = n => 440 * Math.pow(2, (n - 69) / 12);
setInterval(() => {
  if (!ac || !soundOn || !game || game.over || game.cd > 0 || document.hidden || paused) return;
  const spb = th.bpm * (game.time < 30 ? 0.9 : 1), key = th.key - 60, lead = th.lead;
  if (bgm.next < ac.currentTime) bgm.next = ac.currentTime + 0.05;
  while (bgm.next < ac.currentTime + 0.25) {
    const s = bgm.step, P = PROGS[(th.id - 1) % PROGS.length], ch = P[Math.floor(s / 16) % 4].map(n => n + key), w = bgm.next - ac.currentTime;
    if (s % 4 === 0) tone(mf(ch[0] - 24), 0.2, 'triangle', 0.07, 0, w);
    if (s % 8 === 4) noise(0.05, 0.02, 5000, 1, w);
    if (th.id === 4 && s % 4 === 2) tone(mf(ch[0] - 12), 0.08, 'triangle', 0.03, 0, w);   // 혈관: 심장 박동
    if (th.id === 5 && s % 8 === 6) noise(0.04, 0.025, 1800, 3, w);                       // 면역: 행진 북
    if (s % 2 === 0) tone(mf(ch[ARP[th.id - 1][(s >> 1) % 4]] + 12), 0.09, lead, lead === 'sawtooth' ? 0.009 : 0.014, 0, w);
    if (s % 16 === 14) tone(mf(ch[2] + 24), 0.12, 'triangle', 0.02, 0, w);
    if (th.id === 3 && s % 32 === 24) tone(mf(ch[3] + 24), 0.5, 'sine', 0.025, 0, w);   // 온실: 반짝 종소리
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
  if (ITEM_IC[k]) return icons[k] = ITEM_IC[k];
  if (k === 'sun') { for (let i = 0; i < 8; i++) { const a = i * 0.785; x.beginPath(); x.moveTo(32 + Math.cos(a) * 18, 32 + Math.sin(a) * 18); x.lineTo(32 + Math.cos(a) * 28, 32 + Math.sin(a) * 28); x.stroke(); } dot(32, 32, 15, '#ffd23f'); }
  else if (k === 'vat') { x.beginPath(); x.moveTo(12, 20); x.lineTo(16, 54); x.lineTo(48, 54); x.lineTo(52, 20); x.closePath(); x.fillStyle = '#e8eef8'; x.fill(); x.stroke(); x.fillStyle = '#f4e3b0'; x.fillRect(16, 30, 32, 20); x.beginPath(); x.moveTo(40, 8); x.lineTo(30, 44); x.stroke(); }
  else if (k === 'nucleus') { dot(32, 32, 24, '#8f6fe0'); x.strokeStyle = '#e4d8ff'; x.beginPath(); x.moveTo(18, 26); x.bezierCurveTo(26, 14, 38, 50, 46, 38); x.stroke(); x.strokeStyle = '#1b1530'; }
  else if (k === 'ribo') { x.beginPath(); x.ellipse(32, 40, 24, 14, 0, 0, 6.283); x.fillStyle = '#5b8cff'; x.fill(); x.stroke(); x.beginPath(); x.ellipse(32, 22, 16, 10, 0, 0, 6.283); x.fillStyle = '#9ab8ff'; x.fill(); x.stroke(); }
  else if (k === 'scope') { x.fillStyle = '#3a3355'; x.fillRect(14, 50, 36, 8); x.strokeRect(14, 50, 36, 8); x.save(); x.translate(34, 30); x.rotate(0.45); x.fillStyle = '#ffffff'; x.fillRect(-7, -22, 14, 34); x.strokeRect(-7, -22, 14, 34); x.restore(); x.beginPath(); x.moveTo(22, 50); x.lineTo(22, 30); x.stroke(); }
  else if (k === 'bcell') { dot(32, 34, 22, '#7a9cff'); dot(32, 34, 9, '#4a5ccf'); x.beginPath(); x.moveTo(14, 18); x.lineTo(8, 8); x.moveTo(50, 18); x.lineTo(56, 8); x.stroke(); }
  else if (k === 'type') { x.fillStyle = '#ffffff'; x.beginPath(); x.roundRect(4, 18, 56, 28, 8); x.fill(); x.stroke(); ['#5ab0ff', '#ffd23f', '#e6f8ff'].forEach((c, i) => dot(16 + i * 16, 32, 6, c)); }
  else if (k === 'fold') { x.strokeStyle = '#b48cff'; x.lineWidth = 7; x.beginPath(); x.moveTo(8, 20); x.bezierCurveTo(30, 0, 30, 40, 56, 20); x.moveTo(8, 34); x.bezierCurveTo(30, 14, 30, 54, 56, 34); x.moveTo(8, 48); x.bezierCurveTo(30, 28, 30, 68, 56, 48); x.stroke(); }
  else if (k === 'pack') { for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(32, 64, 46 - i * 8, 3.6, 5.8); x.strokeStyle = i & 1 ? '#ffb84d' : '#ff9a4d'; x.lineWidth = 6; x.stroke(); } x.lineWidth = 4; x.strokeStyle = '#1b1530'; dot(52, 18, 6, '#ffb0d0'); }
  else if (k === 'glucose') poly(32, 32, 22, 6, 0, COL.glucose);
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
// 재료 · 완성품 아이콘은 3D 모양을 한 번 그려서 씀
const ITEM_IC = (() => {
  const S = 96, rt = new THREE.WebGLRenderTarget(S, S), sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.1, 20), out = {};
  sc.add(new THREE.HemisphereLight('#ffffff', '#9a8fc8', 1.7)); const l = new THREE.DirectionalLight('#ffffff', 1.6); l.position.set(-2, 4, 5); sc.add(l);
  const buf = new Uint8Array(S * S * 4), box3 = new THREE.Box3(), cen = new THREE.Vector3(), siz = new THREE.Vector3();
  for (const k of Object.keys(ITEMS)) {
    if (['glucose', 'pyruvate', 'oxygen', 'atp', 'plate', 'spray'].includes(k)) continue;
    const m = itemMesh(k); m.rotation.set(0.5, -0.5, 0); sc.add(m); m.updateMatrixWorld(true);
    box3.setFromObject(m); box3.getCenter(cen); box3.getSize(siz); const d = Math.max(siz.x, siz.y, siz.z) * 2.3 + 0.1;
    cam.position.set(cen.x, cen.y, cen.z + d); cam.lookAt(cen);
    renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(sc, cam); renderer.readRenderTargetPixels(rt, 0, 0, S, S, buf); renderer.setRenderTarget(null);
    const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), id = x.createImageData(S, S);
    for (let y = 0; y < S; y++) id.data.set(buf.subarray((S - 1 - y) * S * 4, (S - y) * S * 4), y * S * 4);
    x.putImageData(id, 0, 0); out[k] = c.toDataURL(); sc.remove(m);
  }
  rt.dispose(); renderer.setClearColor(0x000000, 1); return out;
})();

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
const keys = new Set(), tapped = new Set(), prev = [{}, {}];   // tapped: 한 프레임 안에 눌렀다 뗀 키도 놓치지 않게
addEventListener('keydown', e => { if (e.code === 'Tab' || e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault(); if (!e.repeat) { keys.add(e.code); tapped.add(e.code); } audio(); });
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => keys.clear());
const K = c => keys.has(c) || tapped.has(c);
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
  if (mode !== 'duo') {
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
  if (online) {   // 온라인: 내 요원 하나 + (방장이면) 참가자들이 보낸 입력
    const r = raw(0), pv = prev[0], n = game.players.length, o = [];
    for (let i = 0; i < n; i++) o.push({});
    o[online.me] = { mx: r.mx, mz: r.mz, grab: r.grab && !pv.grab, work: r.work, workPress: r.work && !pv.work, dash: r.dash && !pv.dash };
    prev[0] = r;
    if (online.host) online.roster.forEach((pl, i) => { if (i === online.me) return; const k = online.ins.get(pl.id); if (!k) return; const L = online.last.get(pl.id) || { g: k.g, wp: k.wp, d: k.d };
      o[i] = { mx: k.mx, mz: k.mz, work: !!k.w, grab: k.g !== L.g, workPress: k.wp !== L.wp, dash: k.d !== L.d }; online.last.set(pl.id, { g: k.g, wp: k.wp, d: k.d }); });
    return o;
  }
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
      case 'worked': { const m = stations.get(game.tile(x, z)); if (m && m.userData.scope) m.userData.scopeT = 0.4; }
        puff(x, TOP + 0.2, z, [WORK_COL[e.ch] || COL.pyruvate, '#ffffff'], 10, { sp: 1.2 }); fx.emit(x, TOP + 0.3, z, { n: 6, shape: 'spark', col: '#fff3a0', size: 0.35, size1: 0.1, sp: 1.4, up: 1.4, life: 0.45, add: true }); break;
      case 'washed': fx.emit(x, TOP + 0.3, z, { n: 10, shape: 'ring', col: '#e8fbff', size: 0.16, size1: 0.28, sp: 0.7, up: 1.6, life: 0.8 }); fx.emit(x, TOP + 0.4, z, { n: 5, shape: 'spark', col: '#ffffff', size: 0.4, size1: 0.1, sp: 0.8, up: 1, add: true, life: 0.5 }); break;
      case 'cooked': puff(x, TOP + 0.6, z, [COL.phos, '#ffffff'], 10, { up: 2.6 }); fx.emit(x, TOP + 0.6, z, { n: 10, shape: 'spark', col: ['#fff3a0', '#ffd0e4'], size: 0.45, size1: 0.1, sp: 1.6, up: 1.8, life: 0.6, add: true }); break;
      case 'burnt': fx.emit(x, TOP + 0.6, z, { n: 14, col: ['#3a3340', '#5a5a3a'], size: 0.35, size1: 0.9, sp: 0.6, up: 1.2, g: -0.5, life: 1.4, alpha: 0.85 }); shake = Math.max(shake, 0.25); break;
      case 'fire': fx.emit(x, TOP + 0.3, z, { n: 12, col: ['#7d5bd6', '#58c26a'], size: 0.3, size1: 0.8, sp: 0.8, up: 1, life: 1, alpha: 0.8 }); puff(x, TOP + 0.3, z, ['#7d5bd6', '#58c26a'], 6, { up: 1.2 }); shake = Math.max(shake, 0.15); break;
      case 'fireOut': fx.emit(x, TOP + 0.3, z, { n: 14, col: ['#ffffff', '#d9fff0'], size: 0.3, size1: 0.9, sp: 1, up: 0.8, life: 0.9, alpha: 0.85 }); fx.emit(x, TOP + 0.5, z, { n: 6, shape: 'spark', col: '#ffffff', size: 0.4, size1: 0.1, add: true, life: 0.5 }); break;
      case 'deliver': {
        puff(x, TOP + 0.4, z, [COL.phos, COL.atp, '#7be38a', '#8fe3ff'], 16, { up: 3.4, sp: 2.4 });
        fx.emit(x, TOP + 0.5, z, { n: 12, shape: 'star', col: ['#ffd23f', '#ff9ec4', '#8fe3ff', '#7be38a'], size: 0.32, size1: 0.2, sp: 2.4, up: 3.2, g: 5, drag: 0.97, life: 1.1, spin: 6 });
        fx.emit(x, TOP + 0.6, z, { n: 10, shape: 'spark', col: '#fff6c0', size: 0.6, size1: 0.1, sp: 1.8, up: 1.4, add: true, life: 0.6 });
        const m = stations.get(game.tile(x, z)); if (m && m.userData.arch) m.userData.archT = 0.6;
        popAt(x, z, '+' + e.pts + (e.combo > 1 ? ` 콤보×${e.combo}` : ''), e.combo > 1 ? '#ffd23f' : '#ffffff'); markDelivered(e.r);
        anim.forEach((a, i) => { a.emo = 'h'; a.emoT = 1.2; const p = game.players[i]; fx.emit(p.x, 1.3, p.z, { n: 2, shape: 'heart', col: '#ff7ab0', size: 0.24, size1: 0.3, sp: 0.3, up: 1, life: 0.9 }); });
        flashCombo(); break;
      }
      case 'trash': { const m = stations.get(game.tile(x, z)); if (m && m.userData.lid) m.userData.lidT = 0.35; puff(x, 1.1, z, ['#e3c8ff', '#a46be0'], 6); fx.emit(x, 1.1, z, { n: 6, col: '#c8a4ff', size: 0.25, size1: 0.6, sp: 0.6, up: 1, life: 0.6, alpha: 0.7 }); break; }
      case 'wrong': if (x != null) popAt(x, z, '이건 아니에요!', '#ffb0b0'); if (e.p != null) { anim[e.p].emo = 'o'; anim[e.p].emoT = 0.6; } break;
      case 'blocked': if (e.p != null && anim[e.p]) { anim[e.p].emo = 'o'; anim[e.p].emoT = 0.5; } break;
      case 'fail': popAtOrders('주문 놓침 −' + RULE.failPenalty); anim.forEach(a => { a.emo = 's'; a.emoT = 1.1; }); break;
      case 'land': if (x != null) fx.emit(x, 0.15, z, { n: 5, col: '#ffffff', size: 0.2, size1: 0.45, sp: 1, up: 0.3, life: 0.4, alpha: 0.8 }); break;
      case 'pick': case 'drop': case 'plate': {
        if (e.p != null && anim[e.p]) anim[e.p].pick = 0.2;
        if (e.type === 'pick' && x != null) { const m = stations.get(game.tile(x, z)); if (m && m.userData.crate) { m.userData.lidT = 0.4; fx.emit(x, TOP + 0.45, z, { n: 4, shape: 'spark', col: '#ffffff', size: 0.35, size1: 0.1, sp: 0.7, up: 1.2, add: true, life: 0.4 }); } }
        if (e.type === 'plate') fx.emit(x, TOP + 0.3, z, { n: 5, shape: 'spark', col: '#fff3a0', size: 0.35, size1: 0.1, add: true, life: 0.4 });
        break;
      }
      case 'throw': if (anim[e.p]) anim[e.p].thr = 0.32; break;
      case 'catch': if (anim[e.p]) { anim[e.p].cat = 0.25; const p = game.players[e.p]; fx.emit(p.x, 0.9, p.z, { n: 6, shape: 'spark', col: '#ffffff', size: 0.4, size1: 0.1, sp: 1, up: 0.8, add: true, life: 0.4 }); } break;
      case 'cookStart': fx.emit(x, TOP + 0.4, z, { n: 6, shape: 'spark', col: '#ffe27a', size: 0.4, size1: 0.1, add: true, life: 0.5 }); break;
      case 'add': if (x != null) fx.emit(x, TOP + 0.6, z, { n: 4, shape: 'ring', col: '#ffffff', size: 0.12, size1: 0.3, sp: 0.4, up: 0.8, life: 0.5 }); break;
      case 'plateBack': fx.emit(x, TOP + 0.3, z, { n: 4, col: '#ffffff', size: 0.2, size1: 0.5, sp: 0.5, up: 0.6, life: 0.5, alpha: 0.7 }); break;
      case 'count': $('big').textContent = e.n; bigPulse(); break;
      case 'go': $('big').textContent = '시작!'; bigPulse(); setTimeout(() => { if ($('big').textContent === '시작!') $('big').textContent = ''; }, 800); break;
      case 'end': { $('big').textContent = '끝!'; bigPulse(); setTimeout(showResult, 1300); const st = game.stars(); anim.forEach(a => { a.emo = st > 0 ? 'cheer' : 's'; a.emoT = 99; }); break; }
      case 'portal': {
        for (const [px, pz] of [[x, z], [e.tx, e.tz]]) fx.emit(px, 0.4, pz, { n: 12, shape: 'ring', col: ['#7be3ff', '#ffffff'], size: 0.15, size1: 0.5, sp: 1.2, up: 1.2, life: 0.6, add: true });
        if (anim[e.p]) { anim[e.p].emo = 'o'; anim[e.p].emoT = 0.4; } break;
      }
      case 'splash': fx.emit(x, 0.2, z, { n: 14, shape: 'drop', col: ['#ff5a5f', '#c8323c', '#ffd0d4'], size: 0.18, size1: 0.1, sp: 1.6, up: 2.6, g: 7, life: 0.7 }); if (e.lost) popAt(x, z, '혈류에 빠졌어요!', '#ffb0b0'); break;
      case 'virus': fx.emit(x, 0.3, z, { n: 10, col: ['#7be38a', '#3a8a4a'], size: 0.25, size1: 0.6, sp: 0.8, up: 1, life: 0.7, alpha: 0.8 }); break;
      case 'infect': fx.emit(x, TOP + 0.4, z, { n: 16, shape: 'spark', col: ['#7be38a', '#ff5a5f'], size: 0.4, size1: 0.1, sp: 2, up: 1.6, life: 0.6, add: true }); popAt(x, z, '감염!', '#b0ffb8'); shake = Math.max(shake, 0.2); break;
      case 'virusDie': fx.emit(x, 0.5, z, { n: 14, shape: 'star', col: ['#ffffff', '#7be3ff', '#7be38a'], size: 0.25, size1: 0.1, sp: 2.2, up: 2, life: 0.7, spin: 6 }); popAt(x, z, '+' + e.pts, '#7be3ff'); break;
      case 'lightOff': banner('☁ 구름이 해를 가렸어요 — 엽록체가 잠깐 쉬어요'); break;
      case 'lightOn': banner('☀ 햇빛이 다시 비쳐요!'); break;
      case 'divWarn': banner('세포 분열 준비! 노란 선 위의 물건을 옮겨요', 'warn'); break;
      case 'divide': {
        for (const t of game.tiles) if (t.split) { const w = wallMesh(t); world.add(w); dev.walls.push(w); fx.emit(t.x, 0.6, t.z, { n: 6, col: ['#ffc6dc', '#ffffff'], size: 0.3, size1: 0.8, sp: 0.8, up: 1.2, life: 0.8, alpha: 0.8 }); }
        dev.splits.forEach(m => { m.visible = false; }); shake = Math.max(shake, 0.4); banner('세포가 둘로 나뉘었어요!'); break;
      }
      case 'dash': { const p = game.players[e.p]; fx.emit(p.x, 0.2, p.z, { n: 7, col: '#ffffff', size: 0.25, size1: 0.6, sp: 1.2, up: 0.4, life: 0.45, alpha: 0.85, vx: -p.dx * 1.5, vz: -p.dz * 1.5 }); break; }
    }
  }
}
function banner(t, cls = '') { const b = $('ban'); b.textContent = t; b.className = 'cp show ' + cls; clearTimeout(banner.h); banner.h = setTimeout(() => { b.className = 'cp ' + cls; }, 2600); }
const WORK_COL = { K: COL.pyruvate, I: '#ff8a8a', J: '#d8323c', e: '#b48cff', g: '#ffb84d' };
function bigPulse() { const b = $('big'); b.style.transition = 'none'; b.style.transform = 'translate(-50%,-50%) scale(1.5)'; requestAnimationFrame(() => { b.style.transition = 'transform .35s cubic-bezier(.2,.9,.3,1.4)'; b.style.transform = 'translate(-50%,-50%) scale(1)'; }); }
function popAtOrders(t) { const e = document.createElement('div'); e.className = 'pop'; e.textContent = t; e.style.left = '120px'; e.style.top = '120px'; e.style.color = '#ff8a8a'; $('ov').appendChild(e); setTimeout(() => e.remove(), 1150); }
function flashCombo() { const c = $('combo'); if (game.combo > 1) { c.textContent = '콤보 ×' + game.combo; c.classList.remove('hidden'); } else c.classList.add('hidden'); }

// ---------- 그리기 (매 프레임)
let T0 = 0;
function draw(dt) {
  T0 += dt; seen = new Set(); ovSeen = new Set();
  // 요원
  game.players.forEach((p, i) => {
    const m = chars[i], u = m.userData, A = anim[i]; if (!A) return;
    m.position.set(p.x, 0, p.z);
    const want = Math.atan2(p.dx, p.dz); let d = want - m.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); m.rotation.y += d * Math.min(1, dt * 16);
    const sp = Math.hypot(p.vx, p.vz), walk = Math.min(1, sp / RULE.speed), ph = p.walk * 3.2;
    for (const k of ['pick', 'thr', 'cat', 'land']) A[k] = Math.max(0, A[k] - dt);
    if (A.emoT > 0) { A.emoT -= dt; if (A.emoT <= 0) A.emo = null; }
    const tgt = p.working ? game.target(p) : null, chop = tgt && !!WORK[tgt.ch], wash = tgt && tgt.ch === 'S';
    const cheer = A.emo === 'cheer', sad = A.emo === 's';
    // 몸: 걷기 통통 · 숨쉬기 · 대시 늘어남 · 착지 눌림 · 기쁨 점프
    let by = Math.abs(Math.sin(ph)) * 0.07 * walk, sx = 1, sy = 1 + Math.sin(T0 * 2.4 + i) * 0.018 * (1 - walk), lean = walk * 0.12;
    if (p.dashT > 0) { sx = 1.14; sy = 0.86; lean = 0.32; A.land = 0.12; }
    else if (A.land > 0) { const k = A.land / 0.12; sx = 1 + 0.1 * k; sy = 1 - 0.1 * k; }
    if (chop) { by += Math.abs(Math.sin(T0 * 16)) * 0.03; lean = 0.18; }
    if (A.thr > 0) { const k = A.thr / 0.32; lean = k > 0.5 ? -0.25 : 0.35 * (k * 2); }
    if (cheer) { const j = Math.abs(Math.sin(T0 * 6 + i)); by = j * 0.35; sy = 1 + j * 0.06; sx = 1 - j * 0.03; }
    if (sad) { lean = 0.3; sy = 0.94; }
    u.body.position.y = by; u.body.rotation.x = lean;
    u.body.scale.set(u.S * sx, u.S * sy, u.S * sx);
    u.shadow.scale.setScalar(1 - by * 0.8);
    // 머리 장식 흔들림
    u.head.rotation.z = Math.sin(ph) * 0.06 * walk + (p.dashT > 0 ? 0 : Math.sin(T0 * 1.7 + i) * 0.02);
    u.head.rotation.x = -lean * 0.6 + (p.dashT > 0 ? -0.15 : 0);
    if (u.head.userData.leaf) u.head.userData.leaf.rotation.z = Math.sin(T0 * 2.2 + i) * 0.15 + Math.sin(ph) * 0.12 * walk;
    for (const s of [-1, 1]) { const an = u.head.userData['ant' + s]; if (an) an.rotation.x = Math.sin(T0 * 3 + s) * 0.1 - lean * 0.8 - walk * 0.15 * Math.abs(Math.sin(ph)); }
    if (u.axon) u.axon.rotation.y = Math.sin(T0 * 2 + ph * 0.5) * 0.25;
    // 발
    u.feet.forEach((f, k) => { f.position.z = 0.03 + Math.sin(ph + k * Math.PI) * 0.13 * walk; f.position.y = 0.07 + Math.max(0, Math.sin(ph + k * Math.PI)) * 0.05 * walk + (cheer ? by * 0.8 : 0); });
    // 손: 들기 · 자르기 · 씻기 · 스프레이 · 던지기 · 받기 · 집기 · 만세 · 걷기 흔들기
    const hy = 0.42, sw = Math.sin(ph);
    u.hands.forEach((h, k) => {
      const s = k ? 1 : -1;
      if (cheer) h.position.set(s * 0.34, 0.85 + Math.sin(T0 * 12 + k) * 0.06, 0.05);
      else if (A.thr > 0) { const t = A.thr / 0.32; h.position.set(s * 0.26, t > 0.5 ? 0.78 : 0.55, t > 0.5 ? -0.05 : 0.48); }
      else if (A.cat > 0) h.position.set(s * 0.3, 0.58, 0.42);
      else if (p.hold) h.position.set(s * 0.24, 0.5, 0.36);
      else if (chop) h.position.set(s * 0.2, 0.46 + Math.max(0, Math.sin(T0 * 16 + k * Math.PI)) * 0.16, 0.38);
      else if (wash) h.position.set(s * 0.18 + Math.cos(T0 * 10 + k * Math.PI) * 0.06, 0.4, 0.38 + Math.sin(T0 * 10 + k * Math.PI) * 0.06);
      else if (A.pick > 0) h.position.set(s * 0.22, 0.4, 0.42);
      else if (sad) h.position.set(s * 0.3, 0.3, 0.05);
      else h.position.set(s * 0.36, hy + sw * s * 0.03 * walk, 0.08 + sw * s * 0.1 * walk);
    });
    // 표정 (깜박 · 기쁨 · 슬픔 · 놀람 · 작업 중 집중)
    A.blink -= dt; if (A.blink < -0.12) A.blink = 2 + Math.random() * 3;
    setFace(u, cheer ? 'h' : A.emo ? A.emo : A.blink < 0 ? 'b' : 'n');
    const mine = online ? online.me : mode === 'solo' ? active : -1;
    u.arrow.visible = i === mine && !game.over;
    if (online && online.roster[i]) { const [nx, ny] = proj(p.x, 1.5, p.z), e = ovEl('nm' + i, 'nmT r' + i, ''); if (e.textContent !== online.roster[i].name) e.textContent = online.roster[i].name; e.style.left = nx + 'px'; e.style.top = ny + 'px'; } u.arrow.position.y = 1.25 + Math.sin(T0 * 5) * 0.06;
    u.ring.material.opacity = mode === 'solo' && i !== active ? 0.35 : 0.85;
    // 발소리 먼지
    if (walk > 0.6 && !game.over) { A.step -= dt; if (A.step < 0) { A.step = 0.22; fx.emit(p.x - p.dx * 0.2, 0.06, p.z - p.dz * 0.2, { n: 1, col: '#ffffff', size: 0.14, size1: 0.3, sp: 0.2, up: 0.2, life: 0.35, alpha: 0.6 }); } }
    if (p.dashT > 0) fx.emit(p.x, 0.5, p.z, { n: 1, col: CHARS[sel[i]].body, size: 0.4, size1: 0.1, sp: 0.1, up: 0, life: 0.25, alpha: 0.5 });
    if (p.hold) {
      _v.set(0, 0.5, 0.44).applyAxisAngle(_up, m.rotation.y); showItem(p.hold, p.x + _v.x, _v.y + by, p.z + _v.z, m.rotation.y);
      const fk = p.hold.kind === 'plate' ? p.hold.food : p.hold.kind;
      if (['atp', 'protein', 'antibody'].includes(fk) && Math.random() < dt * 4) fx.emit(p.x + _v.x, 0.75 + by, p.z + _v.z, { n: 1, shape: 'spark', col: '#fff3a0', size: 0.3, size1: 0.05, sp: 0.3, up: 0.6, add: true, life: 0.5 });
    }
    if (tgt) { if (chop && (chopTick -= dt) < 0) { chopTick = 0.18; SFX.chop(); puff(tgt.x, TOP + 0.15, tgt.z, WORK_COL[tgt.ch] || COL.glucose, 2, { sp: 0.8, up: 1.2 }); } if (wash && (washTick -= dt) < 0) { washTick = 0.25; SFX.wash(); fx.emit(tgt.x, TOP + 0.3, tgt.z, { n: 3, shape: 'ring', col: '#ffffff', size: 0.1, size1: 0.22, sp: 0.4, up: 1, life: 0.7 }); fx.emit(tgt.x, TOP + 0.3, tgt.z, { n: 2, shape: 'drop', col: '#7fd3ff', size: 0.14, size1: 0.1, sp: 0.8, up: 2, g: 6, life: 0.5 }); } }
    if (p.spraying) { if ((sprayTick -= dt) < 0) { sprayTick = 0.09; SFX.spray(); } fx.emit(p.x + p.dx * 0.55, 0.65, p.z + p.dz * 0.55, { n: 2, col: ['#e8fff6', '#bff5e1'], size: 0.15, size1: 0.6, vx: p.dx * 4.2, vz: p.dz * 4.2, sp: 0.5, up: 0.2, life: 0.45, alpha: 0.75 }); }
  });
  // 칸 위의 물건 · 장치
  for (const t of game.tiles) {
    if (t.item) {
      const cp = t.conv ? t.cp : 0;
      showItem(t.item, t.x + (t.conv ? t.conv[0] * cp : 0), TOP + (WORK[t.ch] ? 0.05 : 0), t.z + (t.conv ? t.conv[1] * cp : 0));
      const im = itemMeshes.get(t.item.id);
      if (im) { const sp = t.ch === 'K' && t.item.kind === 'glucose' ? t.prog : 0; im.children.forEach((c, j) => { c.position.x = c.userData.bx ??= c.position.x; c.position.x = c.userData.bx + (j % 2 ? 1 : -1) * sp * 0.08; }); im.scale.y = 1 - (WORK[t.ch] && t.prog > 0 ? Math.abs(Math.sin(T0 * 16)) * 0.12 : 0); }
      if (t.item.kind === 'spoiled' && Math.random() < dt * 3) fx.emit(t.x, TOP + 0.3, t.z, { n: 1, col: '#9ab04a', size: 0.15, size1: 0.4, sp: 0.1, up: 0.5, life: 1, alpha: 0.6 });
    }
    const dc = decor.get(t); if (dc) dc.visible = !t.item;
    const m = stations.get(t);
    if (m && m.userData.crate) { const L = m.userData.lidT = Math.max(0, (m.userData.lidT || 0) - dt); m.userData.lid.rotation.x = -Math.sin(Math.min(1, L / 0.4) * Math.PI) * 0.7; }
    if (m && m.userData.arch) { const L = m.userData.archT = Math.max(0, (m.userData.archT || 0) - dt); m.userData.arch.material.emissiveIntensity = L * 0.9; m.userData.arch.scale.setScalar(1 + L * 0.25); m.userData.gate.material.opacity = 0.2 + L * 0.8 + Math.sin(T0 * 3) * 0.05; }
    if (m && m.userData.water) m.userData.water.position.y = TOP + 0.2 + Math.sin(T0 * 3) * 0.006;
    if (t.ch === 'P') showStack('P', game.rack.clean, false, t.x, TOP + 0.05, t.z);
    if (t.ch === 'B') showStack('B', t.dirty, true, t.x, TOP + 0.05, t.z);
    if (t.ch === 'S') showStack('S', t.dirty, true, t.x, TOP + 0.12, t.z);
    if ((WORK[t.ch] || t.ch === 'S') && t.prog > 0) bar('pb' + t.x + ',' + t.z, t.x, t.z, t.prog);
    if (m && m.userData.scope) { const k = m.userData.scopeT = Math.max(0, (m.userData.scopeT || 0) - dt); m.userData.scope.rotation.y = t.prog > 0 ? Math.sin(T0 * 6) * 0.15 : 0; m.userData.scope.scale.setScalar(1.6 + k * 0.4); }
    if (t.ch === 'K' && m) m.userData.enz.rotation.z = t.prog > 0 ? Math.abs(Math.sin(T0 * 14)) * 0.5 : 0;
    if (t.r && m) {
      const r = t.r, u = m.userData, C = COOK[t.ch], paused = C.light && !game.light && r.state === 'cook', cooking = r.state === 'cook' && !paused;
      let si = 0;
      for (const k in u.slots) u.slots[k].forEach((sm, j) => { sm.visible = r.state === 'idle' && j < (r.have[k] || 0); sm.position.y = TOP + 0.72 + Math.sin(T0 * 3 + si++) * 0.04; });
      u.glow.material.opacity = cooking ? 0.18 + 0.12 * Math.sin(T0 * 8) : r.state === 'done' ? 0.35 : 0;
      if (u.shell) { const want = r.state === 'burnt' ? '#5a4a3a' : u.base; if (u.shell.userData.col !== want) { u.shell.material = toon(want); u.shell.userData.col = want; } }
      u.bulb.material.color.set(r.state === 'burnt' ? '#3a3a3a' : paused ? '#8aa0c8' : r.state === 'cook' ? (Math.sin(T0 * 10) > 0 ? '#ffd23f' : '#ffb000') : r.state === 'done' ? (C.burn && r.t > RULE.warnTime ? (Math.sin(T0 * 20) > 0 ? '#ff4040' : '#5a1010') : '#7be38a') : '#c6d2e6');
      if (u.crist) { u.crist.rotation.z = cooking ? T0 * 3 : 0; u.crist.children[0].material = toon(cooking ? '#fff3a0' : r.state === 'burnt' ? '#4a3a2a' : '#ffe9c8'); }
      if (u.helix) u.helix.rotation.x = cooking ? T0 * 4 : 0;
      if (u.pad) u.pad.rotation.y = cooking ? T0 * 5 : 0;
      if (u.liq) u.liq.material.color.set(r.state === 'done' ? '#ffb84d' : r.state === 'burnt' ? '#6a5a3a' : '#f4e3b0');
      if (u.strand) u.strand.position.x = cooking ? ((T0 * 0.3) % 0.4) - 0.2 : 0;
      if (u.panel) u.panel.material.emissiveIntensity = game.light ? 0.5 + 0.2 * Math.sin(T0 * 4) : 0;
      if (paused) badge('rp' + t.x + ',' + t.z, t.x, t.z, 'pause', '☁');
      if (cooking && Math.random() < dt * 5) fx.emit(t.x, TOP + 0.7, t.z, { n: 1, col: '#ffffff', size: 0.2, size1: 0.6, sp: 0.15, up: 0.7, g: -0.3, life: 1, alpha: 0.6 });
      if (r.state === 'done' && Math.random() < dt * 3) fx.emit(t.x + (Math.random() - 0.5) * 0.5, TOP + 0.65, t.z, { n: 1, shape: 'spark', col: '#fff3a0', size: 0.3, size1: 0.05, sp: 0.1, up: 0.5, add: true, life: 0.6 });
      const warn = C.burn && r.state === 'done' && r.t > RULE.warnTime;
      m.position.x = t.x + (warn ? Math.sin(T0 * 60) * 0.02 : 0);
      if (r.state === 'cook') bar('rb' + t.x + ',' + t.z, t.x, t.z, r.t / C.t, 'cook');
      if (r.state === 'done') { if (warn) badge('rw' + t.x + ',' + t.z, t.x, t.z, 'warn', '!'); else badge('rk' + t.x + ',' + t.z, t.x, t.z, 'ok', '✓'); }
      if (r.state === 'burnt' && Math.random() < dt * 6) fx.emit(t.x, TOP + 0.65, t.z, { n: 1, col: ['#3a3340', '#5a5a3a'], size: 0.25, size1: 0.8, sp: 0.15, up: 0.8, g: -0.3, life: 1.3, alpha: 0.75 });
    }
    if (t.ch === 'D' && m) m.userData.belt.material.map.offset.y = -T0 * 0.8;
    if (t.ch === 'T' && m && m.userData.lidT != null) { m.userData.lidT -= dt; m.userData.lid.position.y = 0.72 + Math.max(0, m.userData.lidT) * 0.6; }
    // 오염
    let f = fires.get(t);
    if (t.fire > 0) {
      if (!f) { f = fireMesh(); fires.set(t, f); }
      f.visible = true; f.position.set(t.x, TOP + 0.1, t.z); f.scale.setScalar(0.5 + t.fire * 0.6);
      f.children.forEach((b, i) => { const ph = b.userData.ph + T0 * 3; b.position.set(Math.cos(ph) * 0.18, 0.12 + Math.abs(Math.sin(ph * 1.3)) * 0.2, Math.sin(ph) * 0.18); });
      if (Math.random() < dt * 6) fx.emit(t.x, TOP + 0.4, t.z, { n: 1, col: ['#7d5bd6', '#58c26a', '#a07bff'], size: 0.2, size1: 0.6, sp: 0.2, up: 0.9, g: -0.3, life: 1, alpha: 0.75 });
    } else if (f) f.visible = false;
  }
  let fsi = 0;
  for (const fl of game.floor) {
    const h = fl.fly ? 0.75 + Math.sin(Math.PI * Math.min(1, fl.t / RULE.throwTime)) * 0.5 : 0.02; showItem(fl.item, fl.x, h, fl.z, fl.fly ? T0 * 12 : 0);
    const sh = floorShadow(fsi++); sh.position.set(fl.x, 0.01, fl.z); sh.scale.setScalar(fl.fly ? 0.7 : 1);
    if (fl.fly) fx.emit(fl.x, h + 0.1, fl.z, { n: 1, col: '#ffffff', size: 0.22, size1: 0.05, sp: 0.05, up: 0, life: 0.25, alpha: 0.7 });
  }
  floorShadows.forEach((m, k) => { m.visible = k < fsi; });
  // 맵 장치 움직임
  if (dev) {
    dev.flow.offset.y = -T0 * RULE.flowSpeed * 0.5; dev.conv.offset.y = -T0 / RULE.convTime * 0.5; dev.stream.offset.y = -T0 * 0.6;
    dev.portals.forEach(m => { m.userData.swirl.rotation.z = T0 * 3; m.userData.ring.position.y = 0.03 + Math.sin(T0 * 3) * 0.02; });
    game.rafts.forEach((r, i) => { const m = dev.rafts[i]; m.position.set(r.x, Math.sin(T0 * 2 + i) * 0.02, r.z); m.rotation.y = T0 * 0.3; });
    if (game.divWarned && !game.divided) dev.splits.forEach(m => { m.material.opacity = 0.5 + 0.5 * Math.sin(T0 * 12); });
    const vs = new Set();
    for (const v of game.viruses) {
      let m = dev.viruses.get(v.id); if (!m) { m = virusMesh(); world.add(m); dev.viruses.set(v.id, m); }
      vs.add(v.id); m.position.set(v.x, 0, v.z); m.rotation.y = Math.atan2(v.dx, v.dz);
      const b = m.userData.body; b.rotation.y = T0 * 2; b.position.y = 0.42 + Math.sin(T0 * 6 + v.id) * 0.06;
      if (v.dead) { const k = v.t / 0.6; m.scale.setScalar(1 + k * 0.8); m.visible = k < 0.95 && Math.sin(T0 * 50) > -0.5; }
      else { m.scale.setScalar(1 + (v.inf > 0 ? Math.sin(T0 * 30) * 0.06 : 0)); m.visible = true; if (v.inf > 0) bar('vi' + v.id, v.x, v.z, v.inf / RULE.virusInfect, 'virus'); }
    }
    for (const [id, m] of dev.viruses) if (!vs.has(id)) { m.removeFromParent(); dev.viruses.delete(id); }
    // 빛: 구름이 끼면 어두워짐
    const lk = game.level.light && !game.light ? 1 : 0; dim += (lk - dim) * Math.min(1, dt * 3);
    hemi.intensity = 1.5 - dim * 0.7; sun.intensity = 1.9 - dim * 1.3;
  }
  // 세포질 소기관 떠다니기
  if (cyto) for (const o of cyto.userData.anim) { o.m.position.x = o.x + Math.sin(T0 * o.sp + o.ph) * o.amp; o.m.position.z = o.z + Math.cos(T0 * o.sp * 0.8 + o.ph) * o.amp; o.m.rotation.y += o.spin * dt; }
  // 화면 흔들림
  if (shake > 0) { shake = Math.max(0, shake - dt); camera.position.x = camBase.x + (Math.random() - 0.5) * shake * 0.4; camera.position.z = camBase.z + (Math.random() - 0.5) * shake * 0.4; } else if (camBase) camera.position.copy(camBase);
  for (const [id, m] of itemMeshes) if (!seen.has(id)) { m.removeFromParent(); itemMeshes.delete(id); }
  for (const [k, e] of ovEls) if (!ovSeen.has(k)) { e.remove(); ovEls.delete(k); }
  updParts(dt); fx.update(dt);
  renderer.render(scene, camera);
}
const _up = new THREE.Vector3(0, 1, 0); let dim = 0;
const floorShadows = [];
function floorShadow(k) { while (floorShadows.length <= k) { const m = new THREE.Mesh(new THREE.CircleGeometry(0.2, 14), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.2, depthWrite: false })); m.rotation.x = -Math.PI / 2; scene.add(m); floorShadows.push(m); } return floorShadows[k]; }

// ---------- 화면 글자 (시간 · 점수)
function hud() {
  const s = Math.ceil(game.time), tm = $('timer');
  tm.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  tm.classList.toggle('hurry', game.time <= 30 && !game.over);
  $('sc').textContent = game.score;
  if (game.combo < 2) $('combo').classList.add('hidden');
  const li = $('light'); li.classList.toggle('hidden', !game.level.light);
  if (game.level.light) { li.textContent = (game.light ? '☀ ' : '☁ ') + Math.ceil(game.lightT); li.classList.toggle('off', !game.light); }
  syncOrders();
}

// ---------- 메뉴 · 결과
let paused = true;
function start(id = selLv) {
  document.querySelectorAll('.bg-res').forEach(e => e.remove());   // 지난 판 목표 카드 닫기
  selLv = id; active = 0; auto[0] = auto[1] = false; prev[0] = {}; prev[1] = {};
  game = new Game({ level: id, players: online ? online.roster.length : 2 }); build(); $('orders').innerHTML = ''; shownOrders = [];
  if (online) { online.outEv = []; online.inEv = []; online.snapT = 0; online.ins.clear(); online.last.clear(); online.cnt = { g: 0, wp: 0, d: 0 }; online.prevIn = {}; }
  dim = 0; $('ban').className = 'cp'; $('rgn').textContent = `${game.level.id === 'SP' ? '특별판' : game.level.id} · ${game.level.name}`;
  for (const f of fires.values()) f.removeFromParent(); fires.clear();
  for (const arr of stacks.values()) arr.forEach(x => x.removeFromParent()); stacks.clear();
  parts.length = 0; fx.clear(); shake = 0; $('big').textContent = '';
  $('menu').classList.add('hidden'); $('result').classList.add('hidden');
  $('tSwap').classList.toggle('hidden', mode !== 'solo');
  paused = false; audio(); if (!online || online.host) SFX.count();
  $('big').textContent = online && !online.host ? '' : '3'; bigPulse();
}
// 진행 기록 {판 id: {s: 별, b: 최고 점수}}
const ALL = /[?&]all=1/.test(location.search);
let prog = (() => { try { return JSON.parse(localStorage.getItem('cellFactoryProg')) || {}; } catch (e) { return {}; } })();
const unlocked = i => ALL || i === 0 || (prog[LEVELS[i - 1].id]?.s || 0) >= 1;
let selLv = (() => { let k = 0; LEVELS.forEach((L, i) => { if (unlocked(i) && LEVELS[i].id !== 'SP') k = i; }); return LEVELS[k].id; })();
function showResult() {
  const L = game.level, st = game.stars(), b = prog[L.id] || { s: 0, b: 0 }, prevBest = b.b || 0;
  prog[L.id] = { s: Math.max(b.s || 0, st), b: Math.max(prevBest, game.score) }; try { localStorage.setItem('cellFactoryProg', JSON.stringify(prog)); } catch (e) {}
  const ni = LEVELS.indexOf(L) + 1, guest = online && !online.host; $('rNext').classList.toggle('hidden', guest || !(ni < LEVELS.length && unlocked(ni)));
  $('rAgain').classList.toggle('hidden', !!guest); $('rWait').classList.toggle('hidden', !guest);
  // 사이트 목표 · 랭킹
  setTimeout(() => { if (!window.BioGoal) return; const lv = LEVELS.indexOf(L) + 1;
    BioGoal.result('cell-factory', st >= 1 ? lv : 0, { text: `${L.id === 'SP' ? '특별판' : L.id} ${L.name} · ${game.score}점 · 별 ${st}개`,
      rank: { v: BioGoal.key([[st ? lv : 0, 32, 1], [game.score, 100000, 1]]), f: { stage: `${L.id} ${L.name}`, score: game.score, stars: '★'.repeat(st) || '-', mode: online ? `온라인 ${online.roster.length}명` : mode === 'duo' ? '둘이' : '혼자' } } }); }, 1600);
  $('rStars').innerHTML = [0, 1, 2].map(i => `<i class="${i < st ? 'on' : ''}" style="animation-delay:${0.25 + i * 0.3}s">★</i>`).join('');
  [0, 1, 2].forEach(i => { if (i < st) setTimeout(() => tone(880 + i * 220, 0.18, 'square', 0.05), 250 + i * 300); });
  $('rScore').textContent = game.score; $('rDel').textContent = game.delivered; $('rFail').textContent = game.failed; $('rTip').textContent = game.tips;
  $('rBest').textContent = (game.score > prevBest && game.score > 0 ? '새 최고 기록! · ' : `최고 기록 ${prevBest}점 · `) + `별 기준 ${L.stars.join(' / ')}점`;
  const sci = [...new Set(Object.keys(L.recipes).map(r => RECIPES[r].sci || RECIPES.bloodA.sci))];
  if (L.virus) sci.push('백신: 약해진 병원체(항원)를 미리 넣어 면역 기억을 만들어 두는 방법이에요.');
  if (L.division) sci.push('세포 분열: 세포질이 나뉘며 세포막이 가운데로 파고들어 두 세포가 돼요.');
  $('rSci').innerHTML = '<b>오늘의 과학</b><br>' + sci.map(t => '· ' + t).join('<br>');
  $('result').classList.remove('hidden');
}
// 모드 고르기 · 판 지도
const setMode = m => { mode = m; if (m !== 'online' && online) { NET.leave(); online = null; } if (m === 'online') slot = 0; setTimeout(() => { drawLobby(); drawPick(); }); document.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === m)); try { localStorage.setItem('cellFactoryMode', m); } catch (e) {} };
document.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => { audio(); SFX.plate(); setMode(b.dataset.mode); }));
setMode((() => { try { return localStorage.getItem('cellFactoryMode') === 'duo' ? 'duo' : 'solo'; } catch (e) { return 'solo'; } })());   // 온라인은 매번 직접 고름
const starTxt = n => '★'.repeat(n) + '☆'.repeat(3 - n);
function recipeRows(L) {
  const keys = Object.keys(L.recipes), rows = []; let blood = false;
  for (const r of keys) { if (r.startsWith('blood')) { if (blood) continue; blood = true; rows.push(`<b>혈액형 판정</b> <small>(A·B·O·AB 주문에 맞춰)</small><div class="recipe">${img('blood')}<span>›</span>${img('type')}<span>›</span>${img('bloodA')}${img('bloodB')}${img('bloodO')}${img('bloodAB')}<span>›</span>${img('plate')}</div>`); } else rows.push(`<b>${RECIPES[r].name}</b><div class="recipe">${recipeHTML(r)}</div>`); }
  return rows.join('');
}
function drawLevels() {
  const box = $('lvmap'); let h = '';
  for (const Rg of REGIONS) {
    const ls = LEVELS.filter(L => L.region === Rg.id); if (!ls.length) continue;
    h += `<div class="rg" style="--c:${Rg.mem};--f:${Rg.floorA}"><div class="rn">${Rg.id < 6 ? Rg.id + '. ' : ''}${Rg.name}<small>${Rg.sub}</small></div><div class="lvs">`;
    for (const L of ls) { const i = LEVELS.indexOf(L), u = unlocked(i), st = prog[L.id]?.s || 0; h += `<button type="button" class="lv ${L.id === selLv ? 'on' : ''} ${u ? '' : 'lock'}" data-lv="${L.id}" ${u ? '' : 'disabled'}><b>${L.id === 'SP' ? 'SP' : L.id}</b><i>${u ? starTxt(st) : '🔒'}</i></button>`; }
    h += '</div></div>';
  }
  box.innerHTML = h;
  const L = LEVELS.find(l => l.id === selLv), Rg = REGIONS[L.region - 1], pr = prog[L.id];
  $('lcard').innerHTML = `<div class="lh" style="background:${Rg.floorA}"><b>${L.id === 'SP' ? '특별판' : L.id} ${L.name}</b><span>${Rg.name} · ${Math.round(L.time / 60 * 10) / 10}분</span></div><p>${L.tip}</p>${recipeRows(L)}<div class="lf"><span>별 ${L.stars.map((v, k) => `<em>${'★'.repeat(k + 1)}</em>${v}`).join(' ')}</span><span>${pr ? `최고 ${pr.b}점 ${starTxt(pr.s)}` : '첫 도전'}</span></div>`;
}
$('lvmap').addEventListener('click', e => {
  const b = e.target.closest('.lv'); if (!b || b.disabled) return;
  if (online && !online.host) { banner('판은 방장이 골라요'); return; }
  audio(); SFX.pick();
  selLv = b.dataset.lv; drawLevels(); game = new Game({ level: selLv, players: 2 }); build(); if (online) sendLobby();
});
const go = id => { if (online) { if (!online.host) return; if (online.roster.length < 2) { onLog('친구가 들어오면 시작할 수 있어요. 방 코드를 알려 주세요!'); return; } NET.broadcast({ t: 'go', lv: id, roster: online.roster }); } start(id); };
$('lStart').onclick = () => go(selLv);
$('rAgain').onclick = () => go(selLv);
$('rNext').onclick = () => { const i = LEVELS.findIndex(l => l.id === selLv); go(LEVELS[i + 1].id); };
const toMenu = () => { paused = true; $('result').classList.add('hidden'); $('menu').classList.remove('hidden'); drawLevels(); drawLobby(); };
$('rMenu').onclick = toMenu;
$('btnExit').onclick = () => { if (online && !paused) { if (online.host) NET.broadcast({ t: 'menu' }); else { NET.leave(); online = null; setMode('solo'); } } toMenu(); };

// ---------- 온라인 협동 (방 코드로 2~4명). 방장 기기가 게임을 계산하고 참가자는 입력만 보냄
const nickIn = $('onNick');
nickIn.value = (() => { try { return localStorage.getItem('cellFactoryNick') || ''; } catch (e) { return ''; } })() || '요원' + (10 + Math.floor(Math.random() * 90));
const nick = () => { const v = (nickIn.value || '요원').trim().slice(0, 8) || '요원'; try { localStorage.setItem('cellFactoryNick', v); } catch (e) {} return v; };
['keydown', 'keyup'].forEach(k => { nickIn.addEventListener(k, e => e.stopPropagation()); $('onCode').addEventListener(k, e => e.stopPropagation()); });
function onLog(t) { $('onLog').innerHTML = t; }
NET.log = onLog;
function charSel() { return online ? online.roster.map(r => r.ci) : sel; }
function sendLobby() { if (online && online.host) NET.broadcast({ t: 'lobby', roster: online.roster, lv: selLv }); drawLobby(); }
function drawLobby() {
  document.body.classList.toggle('onl', mode === 'online');
  const box = $('onLobby'), st = $('lStart'); if (!box) return;
  if (mode !== 'online') { st.disabled = false; st.textContent = '작업 시작!'; return; }
  $('onSetup').classList.toggle('hidden', !!online);
  if (!online) { box.innerHTML = ''; st.disabled = true; st.textContent = '방을 만들거나 참가하세요'; return; }
  box.innerHTML = `<div class="code">방 코드 <b>${NET.code}</b></div><div class="who">${online.roster.map((r, i) => `<span class="r${i}"><img src="${portraits[r.ci]}" alt="">${esc(r.name)}${i === 0 ? ' 👑' : ''}${r.id === NET.myId ? ' (나)' : ''}</span>`).join('')}${online.roster.length < 4 ? '<span class="emp">빈 자리</span>' : ''}</div><button class="bt" type="button" id="onLeave">방 나가기</button>`;
  $('onLeave').onclick = () => { NET.leave(); online = null; onLog('방에서 나왔어요.'); drawLobby(); };
  st.disabled = !online.host; st.textContent = online.host ? `작업 시작! (${online.roster.length}명)` : '방장이 시작하기를 기다리는 중…';
}
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const mkOnline = host => ({ host, me: 0, roster: [], ins: new Map(), last: new Map(), outEv: [], inEv: [], snapT: 0, cnt: { g: 0, wp: 0, d: 0 }, prevIn: {}, snap: null });
$('onHost').onclick = async () => {
  audio(); $('onHost').disabled = true; onLog('방을 만드는 중…');
  await NET.host(nick()); $('onHost').disabled = false; if (NET.role !== 'host') return;
  online = mkOnline(true); online.roster = [{ id: NET.myId, name: nick(), ci: sel[0] }]; sendLobby();
};
$('onJoin').onclick = async () => {
  audio(); const code = $('onCode').value; online = mkOnline(false);
  const ok = await NET.join(code, nick(), sel[0]); if (!ok) { online = null; } drawLobby();
};
NET.listen('join', (pid, m) => { if (!online || !online.host) return '방이 닫혔어요.'; if (!paused) return '지금 게임 중이에요. 판이 끝나면 다시 들어와 주세요.'; if (online.roster.length >= 4 && !online.roster.find(r => r.id === pid)) return '방이 가득 찼어요 (최대 4명).'; return null; });
NET.listen('joined', (pid, m) => { if (!online) return; let r = online.roster.find(r => r.id === pid); if (!r) online.roster.push(r = { id: pid }); r.name = String(m.name || '요원').slice(0, 8); r.ci = Math.max(0, Math.min(CHARS.length - 1, m.combo | 0)); SFX.order(); sendLobby(); });
NET.listen('left', pid => { if (!online || !online.host) return; const i = online.roster.findIndex(r => r.id === pid); if (i < 0) return; if (paused) { online.roster.splice(i, 1); sendLobby(); } else banner(online.roster[i].name + ' 요원이 나갔어요'); });
NET.listen('pick', m => { if (!online || !online.host) return; const r = online.roster.find(r => r.id === m.from); if (r) { r.ci = Math.max(0, Math.min(CHARS.length - 1, m.ci | 0)); sendLobby(); } });
NET.listen('in', m => { if (online && online.host) online.ins.set(m.from, m); });
NET.listen('welcome', () => { onLog('방에 들어왔어요!'); });
NET.listen('lobby', m => { if (!online || online.host) return; online.roster = m.roster; online.me = Math.max(0, m.roster.findIndex(r => r.id === NET.myId)); if (paused && m.lv !== selLv) { selLv = m.lv; game = new Game({ level: selLv, players: 2 }); build(); } selLv = m.lv; drawLevels(); drawLobby(); });
NET.listen('go', m => { if (!online || online.host) return; online.roster = m.roster; online.me = Math.max(0, m.roster.findIndex(r => r.id === NET.myId)); start(m.lv); });
NET.listen('s', m => { if (!online || online.host || paused) return; online.snap = m; if (m.ev) online.inEv.push(...m.ev); });
NET.listen('menu', () => { if (online && !online.host) toMenu(); });
const lost = why => { if (!online) return; online = null; if (!paused) toMenu(); onLog(why); banner(why); drawLobby(); };
NET.listen('deny', m => lost(m.why || '방에서 나왔어요.'));
NET.listen('lost', () => lost('방장과 연결이 끊겼어요.'));
// 참가자: 입력 보내기 · 받은 상태 적용 · 내 요원은 먼저 움직여 보기
function guestTick(dt) {
  const r = raw(0), pv = online.prevIn, c = online.cnt;
  if (r.grab && !pv.grab) c.g++; if (r.work && !pv.work) c.wp++; if (r.dash && !pv.dash) c.d++;
  online.prevIn = r;
  const k = { mx: Math.round(r.mx * 100) / 100, mz: Math.round(r.mz * 100) / 100, w: r.work ? 1 : 0, g: c.g, wp: c.wp, d: c.d }, key = JSON.stringify(k);
  online.sendT -= dt; if (key !== online.lastKey || online.sendT <= 0) { NET.toHost(Object.assign({ t: 'in' }, k)); online.lastKey = key; online.sendT = 0.25; }
  if (online.snap) { game.apply(online.snap, online.me); online.snap = null; }
  const p = game.players[online.me];
  if (p && game.cd <= 0 && !game.over) { acc += dt; const inp = { mx: r.mx, mz: r.mz, dash: r.dash && !pv.dash }; while (acc >= 1 / 120) { game.movePlayer(p, inp, 1 / 120); inp.dash = false; acc -= 1 / 120; } game.events.length = 0; }
  game.smooth(dt, online.me);
  if (online.inEv.length) { handle(online.inEv); online.inEv = []; }
}
$('mExit').onclick = $('rExit').onclick = () => { location.href = '../index.html'; };
$('btnSnd').onclick = () => { soundOn = !soundOn; try { localStorage.setItem('cellFactorySnd', soundOn ? '1' : '0'); } catch (e) {} audio(); $('btnSnd').style.opacity = soundOn ? 1 : 0.45; };
$('btnSnd').style.opacity = soundOn ? 1 : 0.45;
$('rotOk').onclick = () => document.body.classList.add('rotok');
$('keys').innerHTML = touch
  ? '<b>조작</b> 왼쪽 조이스틱으로 이동 · <b>집기</b> 버튼 · <b>작업</b>은 누르고 있기(들고 있으면 던지기) · <b>교대</b>로 다른 요원 조종'
  : '<b>혼자</b> <kbd>WASD</kbd>/<kbd>방향키</kbd> 이동 · <kbd>Space</kbd> 집기/놓기 · <kbd>E</kbd> 작업(누르고 있기)·던지기 · <kbd>Shift</kbd> 대시 · <kbd>Tab</kbd> 교대<br><b>둘이</b> 1P <kbd>WASD</kbd> <kbd>Space</kbd> <kbd>E</kbd> <kbd>Shift</kbd> · 2P <kbd>방향키</kbd> <kbd>/</kbd> 집기 <kbd>.</kbd> 작업 <kbd>오른쪽 Shift</kbd> 대시 · 게임패드 A 집기 X 작업 B 대시';
document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });

// ---------- 요원 고르기 (초상화는 같은 렌더러로 한 번 그려 둠)
const portraits = (() => {
  const S = 160, rt = new THREE.WebGLRenderTarget(S, S), sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.1, 20);
  sc.add(new THREE.HemisphereLight('#ffffff', '#9a8fc8', 1.6)); const l = new THREE.DirectionalLight('#ffffff', 1.8); l.position.set(-2, 4, 5); sc.add(l);
  cam.position.set(0, 1.0, 2.6); cam.lookAt(0, 0.6, 0);
  const buf = new Uint8Array(S * S * 4), out = [];
  CHARS.forEach((C, i) => {
    const m = charMesh(i, 0); m.userData.ring.visible = m.userData.arrow.visible = m.userData.shadow.visible = false; m.rotation.y = -0.35; sc.add(m);
    if (C.id === 'nuni') { cam.position.set(0, 1.05, 2.8); } else cam.position.set(0, 1.0, 2.6);
    cam.lookAt(0, 0.62, 0);
    renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(sc, cam); renderer.readRenderTargetPixels(rt, 0, 0, S, S, buf); renderer.setRenderTarget(null);
    const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), id = x.createImageData(S, S);
    for (let y = 0; y < S; y++) id.data.set(buf.subarray((S - 1 - y) * S * 4, (S - y) * S * 4), y * S * 4);
    x.putImageData(id, 0, 0); out.push(c.toDataURL()); sc.remove(m);
  });
  rt.dispose(); renderer.setClearColor(0x000000, 1); return out;
})();
let slot = 0;
function drawPick() {
  $('chars').innerHTML = CHARS.map((C, i) => `<button class="ch ${sel[0] === i ? 'p0' : ''} ${sel[1] === i ? 'p1' : ''}" type="button" data-c="${i}">${sel[0] === i ? '<i class="t0">1P</i>' : ''}${sel[1] === i ? '<i class="t1">2P</i>' : ''}<img src="${portraits[i]}" alt="">${C.name}</button>`).join('');
  document.querySelectorAll('.slot').forEach(b => { const k = +b.dataset.slot, C = CHARS[sel[k]]; b.classList.toggle('on', k === slot); b.querySelector('img').src = portraits[sel[k]]; b.querySelector('span').textContent = C.name; });
  const C = CHARS[sel[slot]]; $('cinfo').innerHTML = `<b style="color:${C.dark}">${C.name}</b> · ${C.cell} — ${C.desc}`;
}
$('chars').addEventListener('click', e => {
  const b = e.target.closest('.ch'); if (!b) return; audio(); SFX.pick();
  sel[slot] = +b.dataset.c; try { localStorage.setItem('cellFactoryChars', JSON.stringify(sel)); } catch (err) {}
  if (mode === 'online') { slot = 0; if (online) { if (online.host) { online.roster[0].ci = sel[0]; sendLobby(); } else NET.toHost({ t: 'pick', ci: sel[0] }); } }
  else slot = 1 - slot;
  drawPick(); build();
});
document.querySelectorAll('.slot').forEach(b => b.addEventListener('click', () => { slot = +b.dataset.slot; audio(); SFX.plate(); drawPick(); }));

// ---------- 시작 화면 뒤에 맵을 미리 보여 줌
game = new Game({ level: selLv, players: 2 }); build(); drawPick(); drawLevels();
let last = performance.now(), acc = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!paused && (!document.hidden || online)) tick(dt);
  tapped.clear();
  draw(dt);
  requestAnimationFrame(frame);
}
function tick(dt) {
  if (online && !online.host) { guestTick(dt); hud(); return; }
  const inp = inputs();
  acc += dt; while (acc >= 1 / 120) { game.step(1 / 120, inp); inp.forEach(k => { k.grab = k.workPress = k.dash = false; }); acc -= 1 / 120; }
  if (online) { online.outEv.push(...game.events); online.snapT -= dt; if (online.snapT <= 0 || game.over) { online.snapT = 0.05; const S = game.snap(); S.t = 's'; S.ev = online.outEv; online.outEv = []; NET.broadcast(S); } }
  handle(game.events); game.events.length = 0;
  hud();
}
// 방장 탭이 뒤로 가도 게임은 계속 (참가자들이 멈추지 않게)
let hidT = performance.now();
setInterval(() => { const now = performance.now(); if (document.hidden && online && online.host && !paused) tick(Math.min(0.1, (now - hidT) / 1000)); hidT = now; }, 50);
requestAnimationFrame(frame);
window.CF = { get game() { return game; }, get online() { return online; }, NET, start, setMode, drawLevels, SFX, scene, camera, chars: () => chars, anim: () => anim, cam: (p, l) => { camBase.set(...p); camera.position.copy(camBase); camera.lookAt(...l); }, setSel: v => { sel = v; build(); drawPick(); } };
