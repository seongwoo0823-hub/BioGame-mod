// 바이오 카트 X — 화면 흐름: 첫 화면 → 로비 → (차고 · 맵 선택 · 대기실 · 온라인) → 레이스 → 결과
import * as THREE from 'three';
import { setLow, instance } from './assets.js';
import { KARTS, CHARS, PAINTS, STAT_NAMES, STAT_KEYS, STAT_MAX, combinedStats } from './data.js';
import { MAPS, THEMES } from './maps.js';
import { draw as postDraw } from './post.js';
import { putIcons } from './icons.js';
import { buildLayout } from './layout.js';
import { preloadMapProps } from './track.js';
import { buildRacer, buildChar } from './rider.js';
import { RaceView, fmt, esc, drawTrackPath, bgmOf } from './racing.js';
import { audio } from './audio.js';
import { input, ACTIONS, keyName } from './input.js';
import { NET } from './online.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { raceCoin, PARTS, partById, gearById, PART_IDS, GEAR, kartGrade, GRADE, gearAbility } from './shopdata.js';
import { initShop } from './shop.js';
import { initLab } from './lab.js';

const $ = id => document.getElementById(id);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const DEV = window.BioDevice || { type: 'pc', touch: false, maxDpr: 2 };

// ---------------------------------------------------------------- 저장
const KEY = 'biokartx_save';
const DEF = { nick: '', kart: 'k01', char: 'c01', paint: 0, mode: 'speed', map: 'cytosol', diff: 1, ai: 7, quality: 'auto', auto: 1, cam: 1, xp: 0, coin: 500, paints: [0], best: {} };
let S;
try { S = Object.assign({}, DEF, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { S = { ...DEF }; }
if (!S.nick) S.nick = '레이서' + Math.floor(100 + Math.random() * 900);
// 예전에는 기기 종류만 보고 품질을 저장해 두었음 → '자동'으로 한 번 옮김 (그 뒤 직접 고른 값은 그대로)
if (!S.qv) { S.qv = 1; S.quality = 'auto'; }
// 보유 카트(대수) · 카트별 파츠 · 펫/풍선/고글. 처음 20대는 기본으로 가짐
if (!S.own || typeof S.own !== 'object') { S.own = {}; for (const k of KARTS) if (!k.g) S.own[k.id] = 1; }
if (!S.parts) S.parts = {}; if (!S.gear) S.gear = { pet: '', bal: '', gog: '' }; if (!S.gears) S.gears = [];
if (!S.own[S.kart]) S.kart = Object.keys(S.own).find(id => KARTS.some(k => k.id === id)) || (S.own.k01 = 1, 'k01');
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
save();
const level = xp => Math.floor(Math.sqrt(xp / 60)) + 1;
const lvXp = lv => (lv - 1) * (lv - 1) * 60;

// ---------------------------------------------------------------- 렌더러
putIcons();
const canvas = $('gl');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: !(S.quality === 'low' || (S.quality === 'auto' && DEV.type === 'phone')), powerPreference: 'high-performance' });
} catch (e) {
  $('loadTxt').textContent = '이 기기에서는 3D 그래픽(WebGL)을 쓸 수 없어요.'; throw e;
}
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
// 자동 품질: 그래픽 칩을 보고 시작하고, 실제로 달려 본 결과(S.autoQ)를 기억해 다음 판에 씀
const TIERS = ['low', 'mid', 'high'];
function guessTier() {
  let n = ''; try { const gl = renderer.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info'); n = String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); } catch (e) {}
  if (DEV.type === 'phone' || DEV.lowPower || /SwiftShader|llvmpipe|Basic Render|Software/i.test(n)) return 'low';
  if (DEV.type === 'tablet') return 'mid';
  return /NVIDIA|GeForce|RTX|Radeon (RX|Pro)|Apple M\d/i.test(n) ? 'high' : 'mid';
}
const baseTier = guessTier();
const Q = () => S.quality !== 'auto' ? S.quality : TIERS.includes(S.autoQ) ? S.autoQ : baseTier;
let dprScale = 1;
const REC = '_3';   // 코스를 다시 만든 뒤의 기록만 비교: 길 모양과 물리가 바뀌어 옛 기록(_2 와 그 전)과는 견줄 수 없음. 옛 기록은 지우지 않고 저장에 남겨 둠
function applyQuality() {
  const q = Q(), base = q === 'low' ? 1 : q === 'mid' ? 1.35 : 1.75;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, base, DEV.maxDpr || 2) * dprScale);
  setLow(q === 'low');
}
applyQuality();
const camera = new THREE.PerspectiveCamera(66, 1, 0.1, 2400);
const scene = new THREE.Scene();
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  if (show3d.cam) { show3d.cam.aspect = w / h; show3d.cam.updateProjectionMatrix(); }
}
addEventListener('resize', () => setTimeout(resize, 50));

// ---------------------------------------------------------------- 쇼룸 (로비·차고 배경 3D): 부드러운 조명이 켜진 정비소
let thumbEnv = null;
const show3d = { scene: new THREE.Scene(), cam: new THREE.PerspectiveCamera(30, 1, 0.1, 120), racer: null, token: 0, ang: 0.6 };
(function buildShowroom() {
  const sc = show3d.scene;
  // 반사용 방: 천장의 넓은 조명판들이 차체에 길게 비침
  { const e = new THREE.Scene(), bx = (w, h, d, x, y, z, c, k = 1) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) })); m.position.set(x, y, z); e.add(m); };
    const room = new THREE.Mesh(new THREE.BoxGeometry(30, 14, 30), new THREE.MeshBasicMaterial({ color: '#4a5668', side: THREE.BackSide })); room.position.y = 5; e.add(room); bx(30, 0.2, 30, 0, -1.9, 0, '#5a6068');
    for (const x of [-6, 0, 6]) bx(2.2, 0.2, 18, x, 10.5, 0, '#fff6e8', 9); bx(0.2, 6, 12, -14, 4, 2, '#cfe4ff', 5); bx(0.2, 4, 9, 14, 4, 3, '#ffe2bd', 4); bx(12, 3, 0.2, 0, 5, 14, '#ffffff', 2.5);
    const p = new THREE.PMREMGenerator(renderer); sc.environment = thumbEnv = p.fromScene(e, 0.03).texture; p.dispose(); e.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); }
  sc.environmentIntensity = 0.62; sc.background = new THREE.Color('#1a2433'); sc.fog = new THREE.Fog('#1a2433', 15, 34);
  const tex = (w, h, f, rx, ry) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; if (rx) t.repeat.set(rx, ry); t.anisotropy = 8; return t; };
  const mat = (c, r = 0.6, m = 0, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...o });
  // 카트 주변의 물건은 재질별로 하나로 합쳐 그리기 횟수를 줄임
  const bins = new Map(), put = (g, m, x = 0, y = 0, z = 0, ry = 0) => { if (g.index) g = g.toNonIndexed(); if (ry) g.rotateY(ry); g.translate(x, y, z); if (!bins.has(m)) bins.set(m, []); bins.get(m).push(g); };
  const box = (w, h, d, m, x, y, z, ry) => put(new THREE.BoxGeometry(w, h, d), m, x, y, z, ry), cyl = (r0, r1, h, m, x, y, z, n = 32) => put(new THREE.CylinderGeometry(r0, r1, h, n), m, x, y, z);
  // 바닥: 매끈한 콘크리트 (이음매와 얼룩) + 안내선
  const floorT = tex(512, 512, (g, w) => { g.fillStyle = '#5d646e'; g.fillRect(0, 0, w, w); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 500; i++) { const x = r() * w, y = r() * w, q = 12 + r() * 70, l = g.createRadialGradient(x, y, 0, x, y, q), d = r() < 0.5; l.addColorStop(0, d ? 'rgba(30,36,44,.09)' : 'rgba(190,200,212,.06)'); l.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = l; g.fillRect(x - q, y - q, q * 2, q * 2); } g.strokeStyle = 'rgba(22,27,34,.75)'; g.lineWidth = 3; g.strokeRect(0, 0, w, w); }, 9, 9);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(50, 50).rotateX(-Math.PI / 2), mat('#ffffff', 0.34, 0, { map: floorT, envMapIntensity: 0.9 })); fl.position.y = -0.3; fl.receiveShadow = true; sc.add(fl);
  const steel = mat('#8d97a5', 0.32, 1), dark = mat('#20262f', 0.5, 0.3), white = mat('#d9dee5', 0.55), teal = mat('#178a80', 0.42), amber = mat('#d98a1c', 0.42), rubber = mat('#17181b', 0.88), wall = mat('#66748a', 0.8), wall2 = mat('#556278', 0.8), lamp = new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff4e2').multiplyScalar(2.2), fog: false }), cool = new THREE.MeshBasicMaterial({ color: new THREE.Color('#8fd8ff').multiplyScalar(1.5), fog: false });
  // 회전판
  put(new THREE.LatheGeometry([[2.62, -0.3], [2.62, -0.1], [2.6, -0.03], [2.55, 0], [0, 0]].map(p => new THREE.Vector2(...p)), 72), dark); put(new THREE.TorusGeometry(2.66, 0.028, 8, 96).rotateX(Math.PI / 2), lamp, 0, -0.13); put(new THREE.RingGeometry(2.28, 2.34, 72).rotateX(-Math.PI / 2), steel, 0, 0.004); put(new THREE.TorusGeometry(2.8, 0.05, 8, 96).rotateX(Math.PI / 2), steel, 0, -0.28);
  // 뒷벽: 세로 판 · 기둥 · 셔터 두 칸 · 선반
  for (let i = -9; i <= 9; i++) box(1.42, 7.5, 0.16, i % 2 ? wall : wall2, i * 1.46, 3.4, -9.2 + (i % 2 ? 0 : 0.05));
  for (const x of [-9.4, -3.1, 3.1, 9.4]) { box(0.42, 7.6, 0.5, dark, x, 3.4, -8.9); box(0.05, 5.4, 0.06, cool, x, 2.9, -8.62); }
  for (const s of [-1, 1]) for (let i = 0; i < 13; i++) put(new THREE.CylinderGeometry(0.17, 0.17, 4.9, 8).rotateZ(Math.PI / 2), i === 12 ? amber : steel, s * 6.25, -0.1 + i * 0.3, -8.95);
  box(5.6, 0.55, 0.1, teal, 0, 4.6, -8.98); box(5.6, 0.06, 0.14, amber, 0, 4.28, -8.98);
  for (const y of [0.35, 1.35, 2.35, 3.2]) box(4.6, 0.07, 0.75, steel, 0, y, -8.5); for (const x of [-2.25, 2.25]) box(0.08, 3.5, 0.7, dark, x, 1.5, -8.5);
  { let k = 0; for (const y of [0.39, 1.39]) for (let x = -1.85; x < 2; x += 0.74) put(new THREE.TorusGeometry(0.25, 0.125, 12, 26), rubber, x, y + 0.375, -8.45 + (k++ % 2) * 0.05); for (let x = -1.9; x < 2; x += 0.55) box(0.4, 0.34 + (k % 3) * 0.06, 0.42, [amber, teal, white, dark][k++ % 4], x, 2.6, -8.5); }
  // 공구함 · 타이어 더미 · 드럼통 · 작업대 · 안전 고깔
  for (const [x, z, m, ry] of [[-6.1, -4.6, teal, 0.5], [6.4, -4.9, amber, -0.5]]) { box(1.9, 1.15, 0.85, m, x, 0.5, z, ry); const c = Math.cos(ry), n = Math.sin(ry); for (let i = 0; i < 4; i++) { box(1.72, 0.2, 0.05, dark, x + n * 0.43, 0.15 + i * 0.25, z + c * 0.43, ry); box(1.1, 0.03, 0.05, steel, x + n * 0.48, 0.19 + i * 0.25, z + c * 0.48, ry); } box(2.0, 0.05, 0.95, steel, x, 1.1, z, ry); cyl(0.13, 0.13, 0.36, white, x - 0.5, 1.3, z); box(0.5, 0.22, 0.3, dark, x + 0.4, 1.24, z, ry); }
  for (const [x, z, n] of [[-4.6, -5.9, 4], [-3.75, -6.5, 3], [4.7, -6.3, 4], [5.0, -3.1, 2], [-5.2, -2.6, 2]]) for (let i = 0; i < n; i++) put(new THREE.TorusGeometry(0.33, 0.165, 12, 30).rotateX(Math.PI / 2), rubber, x + Math.sin(i * 3) * 0.03, -0.14 + i * 0.31, z);
  for (const [x, z, m] of [[8.2, -6.4, teal], [7.5, -7, white], [-8.3, -6.3, amber]]) { cyl(0.36, 0.36, 1.05, m, x, 0.22, z); for (const y of [-0.05, 0.4]) cyl(0.375, 0.375, 0.05, steel, x, y, z); }
  for (const [x, z] of [[-3.7, 0.9], [3.8, 0.4], [3.3, -3.4]]) { cyl(0.035, 0.17, 0.5, amber, x, -0.02, z, 20); box(0.42, 0.04, 0.42, dark, x, -0.28, z, 0.4); cyl(0.085, 0.115, 0.1, white, x, 0.02, z, 20); }
  // 천장 조명판 (부드러운 빛의 근원이 눈에 보이게)
  for (const x of [-4.6, 0, 4.6]) { box(1.5, 0.1, 6.5, dark, x, 6.35, -3.5); box(1.3, 0.04, 6.2, lamp, x, 6.28, -3.5); }
  const line = new THREE.Mesh(new THREE.RingGeometry(3.4, 3.47, 80).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#e0a02c', roughness: 0.6 })); line.position.y = -0.294; line.receiveShadow = true; sc.add(line);
  for (const [m, gs] of bins) { for (const g of gs) for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); const o = new THREE.Mesh(mergeGeometries(gs), m); o.castShadow = m !== lamp && m !== cool && m !== wall && m !== wall2; o.receiveShadow = true; sc.add(o); gs.forEach(g => g.dispose()); }
  // 빛: 위에서 내려오는 주 조명 + 옆의 차가운 빛 + 뒤에서 테두리를 밝히는 빛
  sc.add(new THREE.HemisphereLight('#dfe9f5', '#6a6e76', 1.15));
  const key = new THREE.SpotLight('#fff1dc', 190, 22, 0.62, 0.9, 1.9); key.position.set(3.4, 7.2, 5.2); key.target.position.set(0, 0.3, 0); key.castShadow = true; key.shadow.mapSize.setScalar(Q() === 'high' ? 2048 : 1024); key.shadow.camera.near = 2; key.shadow.camera.far = 16; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 5; sc.add(key, key.target);
  const rim = new THREE.DirectionalLight('#a9d4ff', 1.5); rim.position.set(-5, 4, -6); sc.add(rim); const back = new THREE.PointLight('#ffd9a8', 26, 12, 2); back.position.set(0, 3.6, -6.6); sc.add(back);
  show3d.holder = new THREE.Group(); sc.add(show3d.holder);
})();
async function refreshShowRacer(o) {
  const tk = ++show3d.token;
  const r = await buildRacer(S.kart, S.char, S.paint, o || { parts: myParts(), gear: S.gear });
  if (tk !== show3d.token) return;
  r.root.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  if (show3d.racer) show3d.racer.root.traverse(o => { if (o.isMesh && o.userData.baked) o.geometry.dispose(); });
  show3d.holder.clear(); show3d.holder.add(r.root); show3d.racer = r;
}
function renderShowroom(dt) {
  const c = show3d.cam, w = innerWidth, h = innerHeight;
  show3d.ang += dt * 0.35;
  show3d.holder.rotation.y = show3d.ang;
  if (show3d.racer) show3d.racer.update({ speed: 0, steer: Math.sin(show3d.ang * 1.3) * 0.5, dt, win: cur === 'title' });
  // 화면마다 모델이 보일 자리 (빈 공간의 가운데)
  const port = h > w;
  let cx = w / 2, cy = h * 0.55, zoom = 1;
  if (cur === 'garage' || cur === 'shop') { if (port) { cy = h * 0.3; zoom = 0.85; } else { const e = document.querySelector('#' + cur + ' .gpanel'), pw = h <= 500 && e && e.offsetWidth || Math.min(440, Math.max(320, w * 0.36)); cx = (w - pw) / 2; zoom = Math.min(1.05, (w - pw) / h * 1.02); } }
  else if (cur === 'lobby') { if (port) { cy = h * 0.42; zoom = 0.9; } else { cx = w * 0.5; cy = h * 0.58; } }
  else if (cur === 'title') { cy = h * (port ? 0.68 : 0.74); zoom = port ? 0.85 : 0.86; }
  const dist = (port ? 13.5 : 9.6) / zoom;
  c.position.set(0, 1.5 + dist * 0.1, dist); c.lookAt(0, 0.75, 0);
  c.setViewOffset(w, h, w / 2 - cx, h / 2 - cy, w, h);
  renderer.render(show3d.scene, c);
}

// ---------------------------------------------------------------- 작은 그림 (카트·캐릭터 썸네일)
const thumbCache = new Map();
const thumbScene = new THREE.Scene(); thumbScene.environment = thumbEnv; thumbScene.environmentIntensity = 0.75;
thumbScene.add(new THREE.HemisphereLight('#ffffff', '#334', 1.6));
const tl = new THREE.DirectionalLight('#fff', 2.4); tl.position.set(3, 5, 4); thumbScene.add(tl);
const thumbCam = new THREE.PerspectiveCamera(30, 1.2, 0.1, 50);
const thumbRT = new THREE.WebGLRenderTarget(240, 200, { colorSpace: THREE.SRGBColorSpace });
let thumbQ = Promise.resolve();
function thumb(kind, id, extra) {
  const key = kind + id + (extra || '');
  if (thumbCache.has(key)) return thumbCache.get(key);
  if (kind !== 'combo' && !window.BKX_BAKE) { const u = Promise.resolve(new URL('../thumb/' + id + '.webp', import.meta.url).href); thumbCache.set(key, u); return u; }   // 미리 만들어 둔 그림
  const p = thumbQ = thumbQ.then(async () => {
    let obj;
    if (kind === 'combo') { const [c, pt, eq] = extra.split('|'); const o = { parts: {} }; (eq || '').split(',').forEach(x => { const p = partById(x); if (p) o.parts[p.cat] = x; }); obj = (await buildRacer(id, c, +pt, o)).root; }
    else obj = kind === 'kart' ? await instance('karts/' + id + '.glb') : buildChar(id);
    if (obj.userData.rig) for (let i = 0; i < 30; i++) obj.userData.rig.update(1 / 60, { speed: 0, dt: 1 / 60 }, 0, 0);   // 앉은 자세를 잡은 뒤 찍음
    const box = new THREE.Box3().setFromObject(obj), size = box.getSize(new THREE.Vector3()), ctr = box.getCenter(new THREE.Vector3());
    const g = new THREE.Group(); g.add(obj); obj.position.sub(ctr);
    g.rotation.y = kind === 'char' ? Math.PI + 0.35 : kind === 'combo' ? 0.75 : Math.PI + 0.75;
    thumbScene.add(g);
    const r = Math.max(size.x, size.y, size.z) * 0.62;
    thumbCam.position.set(0, r * 0.55, r / Math.tan(THREE.MathUtils.degToRad(15)) * 0.95); thumbCam.lookAt(0, 0, 0);
    renderer.setRenderTarget(thumbRT); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(thumbScene, thumbCam);
    const px = new Uint8Array(240 * 200 * 4); renderer.readRenderTargetPixels(thumbRT, 0, 0, 240, 200, px);
    renderer.setRenderTarget(null); renderer.setClearColor(0x000000, 1);
    thumbScene.remove(g); g.traverse(o => { if (o.isMesh && o.userData.baked) o.geometry.dispose(); });
    const c = document.createElement('canvas'); c.width = 240; c.height = 200; const cx = c.getContext('2d'); const im = cx.createImageData(240, 200);
    for (let y = 0; y < 200; y++) im.data.set(px.subarray((199 - y) * 960, (200 - y) * 960), y * 960);
    cx.putImageData(im, 0, 0);
    await new Promise(r2 => setTimeout(r2, 0));
    return c.toDataURL('image/png');
  }).catch(() => '');
  thumbCache.set(key, p);
  return p;
}
const imgInto = (el, p) => p.then(u => { if (u && el.isConnected !== false) { let im = el.querySelector('img'); if (!im) { im = new Image(); el.prepend(im); } im.src = u; im.alt = ''; } });

// ---------------------------------------------------------------- 화면 전환
let cur = 'load';
const stack = [];
function show(id, push = true) {
  if (push && cur && cur !== id && !['load', 'title'].includes(cur)) stack.push(cur);
  for (const s of $$('.scr')) s.classList.toggle('on', s.id === id);
  cur = id;
  if (id === 'lab') { stack.length = 0; lab.open(); } else lab.close();
  if (['title', 'lobby', 'garage', 'maps', 'room', 'online', 'shop', 'lab'].includes(id) && !view) audio.bgm('lobby');
  if (id === 'lobby') { stack.length = 0; renderLobby(); }
  if (id === 'garage') renderGarage();
  if (id === 'maps') renderMaps();
  if (id === 'shop') shop.open();
  if (id === 'room') renderRoom();
  document.getElementById('app').classList.toggle('racing', id === 'hud');
}
function back() { const to = stack.pop() || 'lobby'; show(to, false); }
function modal(id, on) { $(id).classList.toggle('on', on); }
let toastT;
function toast(t, ms = 2200) { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), ms); }
function confirmBox(msg, yes = '나가기') {
  return new Promise(ok => {
    $('cfMsg').textContent = msg; $('cfYes').textContent = yes; modal('confirm', true);
    $('cfYes').onclick = () => { modal('confirm', false); audio.ui(); ok(true); };
    $('cfNo').onclick = () => { modal('confirm', false); audio.ui(); ok(false); };
  });
}
function segBind(id, get, set) {
  const el = $(id);
  const upd = () => $$('button', el).forEach(b => b.classList.toggle('on', String(get()) === b.dataset.v));
  $$('button', el).forEach(b => b.onclick = () => { if (b.disabled) return; audio.ui(); set(b.dataset.v); upd(); });
  upd(); return upd;
}
document.addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.closest('#tc')) audio.init(); }, true);

// 나가기 버튼들
$$('[data-exit]').forEach(b => b.onclick = async () => {
  audio.ui();
  if (b.dataset.exit === 'hub') { if (await confirmBox('게임 목록으로 나갈까요?')) { NET.leave(); location.href = '../index.html'; } }
  else if (b.dataset.exit === 'room') { if (NET.role && !(await confirmBox(NET.role === 'host' ? '방을 닫고 나갈까요?' : '방에서 나갈까요?'))) return; leaveRoom(); }
});
$$('[data-back]').forEach(b => b.onclick = () => { audio.play('uiback'); if (cur === 'online') NET.leave(); if (cur === 'shop') refreshShowRacer(); if (cur === 'garage' || cur === 'shop') onComboChange(); back(); });

// ---------------------------------------------------------------- 능력치 막대
function statsHtml(st, ref, diff) {
  const f = v => v.toFixed(1).replace('.0', '');
  return STAT_KEYS.map((k, i) => {
    const v = st[k], d = ref ? v - ref[k] : 0, b = diff ? Math.min(v, ref[k]) : v;
    return `<div class="stat"><span>${STAT_NAMES[i]}</span><div class="bar"><i style="width:${(b / STAT_MAX * 100).toFixed(0)}%"></i>${diff && Math.abs(d) > 0.04 ? `<u class="${d < 0 ? 'dn' : 'up'}" style="left:${b / STAT_MAX * 100}%;width:${Math.abs(d) / STAT_MAX * 100}%"></u>` : ''}</div><em>${f(v)}${diff && Math.abs(d) > 0.04 ? `<small class="${d < 0 ? 'dn' : 'up'}">${d > 0 ? '+' : '−'}${f(Math.abs(d))}</small>` : ''}</em></div>`;
  }).join('');
}
const myParts = () => (S.parts[S.kart] || {}).eq || {};

// ---------------------------------------------------------------- 로비
const lbModeUpd = segBind('lbMode', () => S.mode, v => { S.mode = v; save(); renderLobby(); });
function renderLobby() {
  lbModeUpd();
  const lv = level(S.xp);
  $('pfLv').textContent = 'Lv.' + lv; $('pfNick').textContent = S.nick; $('pfCoin').textContent = S.coin;
  $('pfXp').style.width = Math.min(100, (S.xp - lvXp(lv)) / (lvXp(lv + 1) - lvXp(lv)) * 100) + '%';
  const k = KARTS.find(x => x.id === S.kart), c = CHARS.find(x => x.id === S.char);
  $('lbKart').textContent = k.name; $('lbChar').textContent = c.name + ' · ' + PAINTS[S.paint].name;
  $('lbStats').innerHTML = statsHtml(combinedStats(S.kart, S.char, myParts()));
  $('lbNote').textContent = S.mode === 'speed' ? '스피드전: 카트와 파츠 성능으로 겨뤄요 · 드리프트로 부스터를 모아요' : '아이템전: 캡슐을 먹고 아이템 사용 · 펫·풍선·고글이 도와줘요';
}
$('pfNick').onclick = () => {
  const v = prompt('닉네임 (최대 10자)', S.nick);
  if (v != null && v.trim()) { S.nick = v.trim().slice(0, 10); save(); renderLobby(); }
};
$('lbSet').onclick = () => openSettings();
$$('.lmenu button').forEach(b => b.onclick = () => {
  audio.ui();
  const g = b.dataset.go;
  if (g === 'single') openRoom('single');
  if (g === 'online') { $('onNick').value = S.nick; $('onLog').textContent = '친구에게 방 코드를 알려 주면 같이 달릴 수 있어요. (최대 8명)'; show('online'); initRoomList(); }
  if (g === 'time') { mapPick = id => { S.map = id; save(); startTimeAttack(); }; show('maps'); }
  if (g === 'garage' || g === 'shop' || g === 'lab') show(g);
});
$('pfCoinBox').onclick = () => { audio.ui(); show('shop'); };
$('gShop').onclick = () => { audio.ui(); show('shop'); shop.open('part'); };
$('lbStart').onclick = () => { audio.play('uiok'); openRoom('single'); };

// ---------------------------------------------------------------- 차고
let gTab = 'kart';
segBind('gTabs', () => gTab, v => { gTab = v; renderGarage(); });
const PAINT_COST = 300;
const PAINT_SW = ['', '#22c55e', '#1e3a8a', '#f97316'];
function renderGarage() {
  $$('#garage .cval').forEach(e => e.textContent = S.coin);
  const list = $('gList'); list.innerHTML = '';
  const items = gTab === 'kart' ? KARTS : gTab === 'char' ? CHARS : PAINTS.map((p, i) => ({ id: i, name: p.name }));
  for (const it of items) {
    const b = document.createElement('button'); b.className = 'gi';
    const sel = gTab === 'kart' ? S.kart === it.id : gTab === 'char' ? S.char === it.id : S.paint === it.id;
    if (sel) b.classList.add('on');
    const no = gTab === 'kart' && !S.own[it.id], gr = gTab === 'kart' ? kartGrade(it) : 'n'; if (gr !== 'n') b.classList.add('g-' + gr); if (no) b.classList.add('out');
    b.innerHTML = `<span>${esc(it.name)}${it.bike ? ' · 2륜' : ''}</span>`;
    if (gTab === 'paint') {
      const sw = document.createElement('i'); sw.className = 'sw';
      sw.style.background = it.id === 0 ? 'conic-gradient(#ef4444,#facc15,#22c55e,#3b82f6,#ef4444)' : PAINT_SW[it.id]; b.prepend(sw);
      if (!S.paints.includes(it.id)) { const l = document.createElement('em'); l.className = 'lock'; l.textContent = PAINT_COST + '코인'; b.appendChild(l); }
    } else { imgInto(b, thumb(gTab, it.id)); if (gr !== 'n') b.insertAdjacentHTML('beforeend', `<em class="grd g-${gr}">${GRADE[gr].name}</em>`); if (gTab === 'kart' && S.own[it.id] > 1) b.insertAdjacentHTML('beforeend', `<em class="num">×${S.own[it.id]}</em>`); }
    b.onclick = () => {
      audio.ui();
      if (no) { toast(`${it.name} — 상점의 랜덤 박스나 합성 박스에서 나와요`); return; }
      if (gTab === 'kart') S.kart = it.id; else if (gTab === 'char') S.char = it.id;
      else {
        if (!S.paints.includes(it.id)) {
          if (S.coin < PAINT_COST) { toast(`코인이 부족해요 (${PAINT_COST} 필요) — AI와 달려 3등 안에 들면 받아요`); return; }
          S.coin -= PAINT_COST; S.paints.push(it.id); toast(`${it.name} 색을 샀어요!`);
        }
        S.paint = it.id;
      }
      save(); refreshShowRacer(); renderGarage();
    };
    list.appendChild(b);
  }
  // 자세히
  const st = combinedStats(S.kart, S.char, myParts());
  if (gTab === 'char') { const c = CHARS.find(x => x.id === S.char); $('gName').textContent = c.name; $('gDesc').textContent = c.desc + ' · ' + modText(c.mod); }
  else if (gTab === 'kart') { const k = KARTS.find(x => x.id === S.kart); $('gName').textContent = k.name; $('gDesc').textContent = k.desc + (k.bike ? ' · 2륜' : '') + ` · 무게 ${k.w}`; }
  else { $('gName').textContent = PAINTS[S.paint].name; $('gDesc').textContent = '카트 색을 바꿔요 (능력치 변화 없음)'; }
  $('gStats').innerHTML = statsHtml(st, { spd: 3, acc: 3, hnd: 3, drf: 3, bst: 3 });
}
function modText(m) { const ks = Object.keys(m); if (!ks.length) return '능력치 보정 없음'; return ks.map(k => STAT_NAMES[STAT_KEYS.indexOf(k)] + (m[k] > 0 ? ' ▲' : ' ▼')).join(' · '); }
function onComboChange() { if (NET.role === 'guest') NET.toHost({ t: 'combo', combo: myCombo() }); if (NET.role === 'host' && room) { const me = room.slots.find(s => s.pid === NET.myId); if (me) { me.combo = myCombo(); me.name = S.nick; } syncRoom(); } }
const myCombo = () => ({ kart: S.kart, char: S.char, paint: S.paint, parts: { ...myParts() }, gear: { ...S.gear } });

// ---------------------------------------------------------------- 맵 선택
let mapPick = null;
const miniCache = new Map();
function mapMini(m) {
  if (miniCache.has(m.id)) return miniCache.get(m.id);
  const Y = buildLayout(m), P = Y.S, pts = [], br = Y.branches.filter(b => !b.fly).map(b => { const a = []; for (let i = b.ga; i <= b.gb; i += 3) a.push([b.S.px[i], b.S.pz[i], b.S.py[i]]); return a; }), fly = Y.branches.filter(b => b.fly).map(b => [[b.S.px[0], b.S.pz[0]], [b.S.px[b.S.N - 1], b.S.pz[b.S.N - 1]]]);
  for (let i = 0; i < P.N; i += 3) pts.push([P.px[i], P.pz[i], P.py[i]]);
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const [x, z, y] of [...pts, ...br.flat()]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const o = { pts, br, fly, x0, x1, z0, z1, y0, y1, L: P.L };
  miniCache.set(m.id, o); return o;
}
function drawMapMini(cv, m) {
  const o = mapMini(m), W = cv.width, H = cv.height, g = cv.getContext('2d');
  g.clearRect(0, 0, W, H);
  const pad = 10, sc = Math.min((W - pad * 2) / (o.x1 - o.x0), (H - pad * 2) / (o.z1 - o.z0));
  const ox = (W - (o.x1 - o.x0) * sc) / 2, oz = (H - (o.z1 - o.z0) * sc) / 2;
  const mp = (x, z) => [ox + (x - o.x0) * sc, oz + (z - o.z0) * sc], lw = Math.max(3, W / 54);
  for (const b of o.br) drawTrackPath(g, b, mp, o.y0, o.y1, lw * 0.6, true);
  drawTrackPath(g, o.pts, mp, o.y0, o.y1, lw);
  // 대포 길: 점선 화살표
  for (const [a, b] of o.fly) { const [x0, y0] = mp(...a), [x1, y1] = mp(...b); for (const [c, w] of [['rgba(8,12,22,.7)', lw * 1.1], ['#ffc45c', lw * 0.55]]) { g.strokeStyle = c; g.lineWidth = w; g.setLineDash([lw * 1.6, lw * 1.6]); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); } g.setLineDash([]); g.fillStyle = '#ffc45c'; g.strokeStyle = 'rgba(8,12,22,.8)'; g.lineWidth = 2; g.beginPath(); g.arc(x0, y0, lw * 0.9, 0, 7); g.fill(); g.stroke(); }
  { const t = THEMES[m.theme]; cv.style.setProperty('--s1', t.sky[0]); cv.style.setProperty('--s2', t.sky[1]); cv.style.setProperty('--gr', t.ground); }
  g.fillStyle = '#e8eef7'; g.strokeStyle = 'rgba(8,12,22,.75)'; g.lineWidth = 3; g.lineJoin = 'round'; g.font = '600 ' + Math.round(W / 22) + 'px sans-serif'; { const t = '높이 ' + Math.round(o.y1 - o.y0) + 'm'; g.strokeText(t, 8, H - 8); g.fillText(t, 8, H - 8); }
}
// 맵 목록은 아이템전용 · 스피드전용으로 나눠 보여 줌 (어느 맵이든 두 방식 모두 달릴 수 있음)
let mpTab = null; const MTYPE = { item: '아이템전 맵', speed: '스피드전 맵' };
function renderMaps() {
  const g = $('mpGrid'); g.innerHTML = '';
  if (!mpTab) mpTab = mapPick ? 'speed' : (room ? room.mode : S.mode) === 'speed' ? 'speed' : 'item';
  $$('#mpTabs button').forEach(b => { b.classList.toggle('on', b.dataset.v === mpTab); b.onclick = () => { audio.ui(); mpTab = b.dataset.v; renderMaps(); g.scrollTop = 0; }; });
  const LIST = MAPS.filter(m => mpTab === 'all' || m.type === mpTab);
  const all = [...LIST, { id: 'random', name: '랜덤 맵', desc: LIST.length + '개 맵 중 하나를 무작위로 골라요.', feat: ['?'], diff: 0 }];
  for (const m of all) {
    const b = document.createElement('button'); b.className = 'mcard' + (S.map === m.id ? ' on' : '');
    const best = S.best[m.id + '_' + (mapPick ? 'speed' : S.mode) + REC];
    b.innerHTML = `<canvas width="320" height="200"></canvas>${m.type ? `<i class="mtype ${m.type}">${MTYPE[m.type]}</i>` : ''}<b>${esc(m.name)}</b><span class="stars">${m.diff ? '★'.repeat(m.diff) + '☆'.repeat(5 - m.diff) : ''}${m.laps ? ` · ${m.laps}바퀴` : ''}</span><p>${esc(m.desc)}</p><div class="chips">${(m.feat || []).map(f => `<span>${esc(f)}</span>`).join('')}</div>${best ? `<span class="rec">내 기록 ${fmt(best)}</span>` : ''}`;
    const cv = b.querySelector('canvas');
    if (m.id === 'random') { const c = cv.getContext('2d'); c.fillStyle = '#fff'; c.font = '900 italic 110px "Noto Sans KR", system-ui, sans-serif'; c.textAlign = 'center'; c.fillText('?', 156, 140); }
    else requestAnimationFrame(() => drawMapMini(cv, m));
    b.onclick = () => {
      audio.ui();
      const id = m.id === 'random' ? LIST[Math.floor(Math.random() * LIST.length)].id : m.id;
      if (mapPick) { const f = mapPick; mapPick = null; f(id); return; }
      S.map = id; save(); if (room) { room.map = id; syncRoom(); } back(); prefetchMap(id);
    };
    g.appendChild(b);
  }
}

// ---------------------------------------------------------------- 대기실
const AI_NAMES = ['리보', '엔자임', '사이토', '플라즈마', '클론', '바실루스', '오가넬', '펩타이드', '뉴클레오', '라이소', '센트리올', '알파헬릭스'];
let room = null;     // {online, map, mode, diff, slots:[{pid,name,combo,ready,ai,skill}]}
// AI 레이서: 난이도가 높을수록 레어 카트와 펫·풍선·고글을 더 자주 씀
const pickOf = a => a[Math.floor(Math.random() * a.length)];
function randomCombo() {
  if (window.BKX_SAMPLE) return { kart: 'k01', char: 'c01', paint: 1 + Math.floor(Math.random() * 3) };
  const d = room ? room.diff : S.diff, q = Math.random(), gr = q < [0, 0.02, 0.06][d] ? 'h' : q < [0.05, 0.14, 0.3][d] ? 'r' : 'n', gear = {};
  for (const k of ['pet', 'bal', 'gog']) gear[k] = Math.random() < [0.25, 0.45, 0.75][d] ? pickOf(GEAR.filter(x => x.kind === k)).id : '';
  return { kart: pickOf(KARTS.filter(k => kartGrade(k) === gr)).id, char: pickOf(CHARS).id, paint: Math.floor(Math.random() * PAINTS.length), parts: { tire: pickOf(PARTS.filter(p => p.cat === 'tire')).id }, gear };
}
// 레이스 참가자 목록. 사람 차가 좋아진 만큼 AI 차도 일부 따라 올라가 끝까지 겨룰 만하게 함
const power = c => { const st = combinedStats(c.kart, c.char, c.parts); return STAT_KEYS.reduce((a, k) => a + st[k], 0) / STAT_KEYS.length; };
function raceRacers() {
  const hs = room.slots.filter(s => !s.ai), avg = hs.reduce((a, s) => a + power(s.combo), 0) / Math.max(1, hs.length);
  return room.slots.map(s => { const c = s.combo; return { id: s.pid, name: s.name, kart: c.kart, char: c.char, paint: c.paint | 0, parts: s.ai ? { tire: (c.parts || {}).tire } : c.parts, gear: c.gear, ai: !!s.ai, skill: s.skill || 1, boost: s.ai ? Math.max(-0.2, (avg - power(c)) * [0.4, 0.62, 0.85][room.diff]) : 0 }; });
}
function fillAI() {
  const humans = room.slots.filter(s => !s.ai);
  const want = Math.max(0, Math.min(8 - humans.length, S.ai));
  let ais = room.slots.filter(s => s.ai);
  while (ais.length > want) ais.pop();
  const used = new Set(ais.map(a => a.name));
  while (ais.length < want) {
    const nm = AI_NAMES.find(n => !used.has(n)) || 'AI' + ais.length; used.add(nm);
    ais.push({ pid: 'ai' + Math.random().toString(36).slice(2, 7), name: nm, combo: randomCombo(), ai: true, ready: true, skill: 0.75 + Math.random() * 0.3 });
  }
  room.slots = [...humans, ...ais];
}
function openRoom(kind) {
  room = { online: kind !== 'single', map: S.map, mode: S.mode, diff: S.diff, fair: 0, slots: [{ pid: NET.myId, name: S.nick, combo: myCombo(), ready: true, host: true }] };
  fillAI();
  $('rmLog').innerHTML = '';
  if (!room.online) { chatSys('싱글 레이스 — AI 레이서 수와 난이도를 고르고 시작하세요.'); chatSys('팁: 출발 신호 직전에 가속하면 스타트 부스터!'); }
  show('room');
}
function syncRoom() { if (!room) return; if (NET.role === 'host') NET.broadcast({ t: 'room', room: pubRoom() }); if (cur === 'room') renderRoom(); }
const pubRoom = () => ({ map: room.map, mode: room.mode, diff: room.diff, fair: room.fair | 0, slots: room.slots, code: NET.code });
const rmModeUpd = segBind('rmMode', () => room ? room.mode : S.mode, v => { if (!isHostish()) return; room.mode = S.mode = v; save(); syncRoom(); });
const rmDiffUpd = segBind('rmDiff', () => room ? room.diff : S.diff, v => { if (!isHostish()) return; room.diff = S.diff = +v; save(); syncRoom(); });
const rmFairUpd = segBind('rmFair', () => room ? room.fair | 0 : 0, v => { if (!isHostish()) return; room.fair = +v; syncRoom(); });
const isHostish = () => room && (!room.online || NET.role === 'host');
$('rmAiM').onclick = () => { if (!isHostish()) return; audio.ui(); S.ai = Math.max(0, Math.min(S.ai, room.slots.filter(s => s.ai).length) - 1); save(); fillAI(); syncRoom(); };
$('rmAiP').onclick = () => { if (!isHostish()) return; audio.ui(); S.ai = Math.min(7, room.slots.filter(s => s.ai).length + 1); save(); fillAI(); syncRoom(); };
$('rmMapBtn').onclick = () => { if (!isHostish()) { toast('맵은 방장이 골라요'); return; } audio.ui(); mapPick = null; mpTab = null; show('maps'); };
$('rmShop').onclick = () => { audio.ui(); show('shop'); };
$('rmGarage').onclick = () => { audio.ui(); show('garage'); };
function renderRoom() {
  if (!room) return;
  const host = isHostish();
  $('rmTitle').textContent = room.online ? (NET.role === 'host' ? '내 방' : '온라인 대기실') : '싱글 레이스';
  $('rmCode').textContent = room.online && NET.code ? '코드 ' + NET.code : '';
  const m = MAPS.find(x => x.id === room.map) || MAPS[0];
  $('rmMapName').textContent = m.name; $('rmMapInfo').textContent = `${'★'.repeat(m.diff)} · ${m.laps}바퀴 · ${room.mode === 'speed' ? '스피드전' : '아이템전'}`;
  drawMapMini($('rmMini'), m);
  rmModeUpd(); rmDiffUpd(); rmFairUpd(); $('rmFair').style.display = room.online ? '' : 'none';
  $$('#rmMode button, #rmDiff button, #rmFair button, #rmAiM, #rmAiP').forEach(b => b.disabled = !host);
  $('rmMapBtn').disabled = !host;
  $('rmAi').textContent = room.slots.filter(s => s.ai).length;
  $('rmChat').style.display = '';
  // 자리
  const box = $('rmSlots'); box.innerHTML = '';
  for (let i = 0; i < 8; i++) {
    const s = room.slots[i], d = document.createElement('div');
    if (!s) { d.className = 'slot empty'; d.textContent = room.online ? '빈 자리' : '—'; box.appendChild(d); continue; }
    const k = KARTS.find(x => x.id === s.combo.kart) || KARTS[0], c = CHARS.find(x => x.id === s.combo.char) || CHARS[0];
    d.className = 'slot' + (s.pid === NET.myId ? ' me' : '');
    const tag = s.host ? '<p class="tag host">방장</p>' : s.ai ? '<p class="tag ai">AI</p>' : s.ready ? '<p class="tag ready">준비</p>' : '<p class="tag">대기</p>';
    d.innerHTML = `${tag}<div class="sn">${esc(s.name)}</div><div class="sk">${esc(k.name)} · ${esc(c.name)}</div>`;
    if (NET.role === 'host' && !s.host && !s.ai) { const kb = document.createElement('button'); kb.className = 'kick'; kb.textContent = '✕'; kb.title = '내보내기'; kb.onclick = () => { NET.sendTo(s.pid, { t: 'deny', why: '방장이 내보냈어요.' }); NET.drop(s.pid); }; d.appendChild(kb); }
    imgInto(d, thumb('combo', s.combo.kart, s.combo.char + '|' + (s.combo.paint | 0) + '|' + Object.values(s.combo.parts || {}).join()));
    box.appendChild(d);
  }
  // 시작 / 준비
  const st = $('rmStart');
  if (!room.online || NET.role === 'host') { st.textContent = '시작'; st.classList.remove('ready'); }
  else { const me = room.slots.find(s => s.pid === NET.myId); st.textContent = me && me.ready ? '준비 완료' : '준비'; st.classList.toggle('ready', !!(me && me.ready)); }
}
$('rmStart').onclick = () => {
  audio.play('uiok');
  if (!room) return;
  if (room.online && NET.role === 'guest') { const me = room.slots.find(s => s.pid === NET.myId); NET.toHost({ t: 'ready', on: !(me && me.ready) }); return; }
  if (room.online && room.slots.some(s => !s.ai && !s.host && !s.ready)) { toast('아직 준비하지 않은 레이서가 있어요'); return; }
  const m = MAPS.find(x => x.id === room.map) || MAPS[0];
  const cfg = { map: m.id, mode: room.mode, laps: m.laps, diff: room.diff, online: room.online, fair: room.online && room.fair ? 1 : 0, racers: raceRacers() };
  if (room.online) { NET.broadcast({ t: 'start', cfg }); try { window.BioRelay && BioRelay.setInfo && BioRelay.setInfo(NET.peer, { name: S.nick + '의 방', playing: true }); } catch (e) {} }
  startRace(cfg);
};
function chatSys(t) { const p = document.createElement('p'); p.className = 'sys'; p.textContent = t; addLog(p); }
function chatLine(name, msg) { const p = document.createElement('p'); p.innerHTML = `<b>${esc(name)}</b> ${esc(msg)}`; addLog(p); }
function addLog(p) { const l = $('rmLog'); l.appendChild(p); while (l.children.length > 60) l.firstChild.remove(); l.scrollTop = l.scrollHeight; }
function sendChat() {
  const v = $('rmMsg').value.trim(); if (!v) return; $('rmMsg').value = '';
  chatLine(S.nick, v);
  if (NET.role === 'host') NET.broadcast({ t: 'chat', name: S.nick, msg: v, src: NET.myId });
  else if (NET.role === 'guest') NET.toHost({ t: 'chat', name: S.nick, msg: v, src: NET.myId });
}
$('rmSend').onclick = sendChat;
$('rmMsg').addEventListener('keydown', e => { if (e.key === 'Enter') sendChat(); });
function leaveRoom() { NET.leave(); room = null; show('lobby'); }

// ---------------------------------------------------------------- 온라인
NET.log = t => { $('onLog').innerHTML = t; };
let roomListInit = false;
function initRoomList() { if (roomListInit) return; roomListInit = true; try { window.BioRelay && BioRelay.roomPanel && BioRelay.roomPanel({ prefix: 'biokartx-v1-', input: '#onCode', join: '#onJoin', box: $('onLog') }); } catch (e) {} }
const nickNow = () => { const v = ($('onNick').value || '').trim().slice(0, 10); if (v) { S.nick = v; save(); } return S.nick; };
$('onHost').onclick = async () => { audio.ui(); nickNow(); await NET.host(S.nick); openRoom('online'); chatSys(`방 코드 ${NET.code} — 친구는 '온라인 대전 → 방 코드'에 이 코드를 넣으면 들어와요.`); };
$('onJoin').onclick = async () => { audio.ui(); nickNow(); await NET.join($('onCode').value, S.nick, myCombo()); };
// 방장
NET.listen('join', (pid, m) => {
  if (!room) return '방이 아직 준비되지 않았어요.';
  if (view) return '레이스가 진행 중이에요. 잠시 뒤 다시 참가해 주세요.';
  if (room.slots.filter(s => !s.ai).length >= 8) return '방이 꽉 찼어요.';
  return null;
});
NET.listen('joined', (pid, m) => {
  if (!room) return;
  if (!room.slots.find(s => s.pid === pid)) room.slots.splice(room.slots.filter(s => !s.ai).length, 0, { pid, name: String(m.name || '레이서').slice(0, 10), combo: sanitizeCombo(m.combo), ready: false });
  fillAI(); chatSys(`${m.name || '레이서'} 님이 들어왔어요.`); audio.play('horn', { vol: 0.4 }); syncRoom();
});
NET.listen('left', pid => {
  if (room) { const s = room.slots.find(x => x.pid === pid); if (s) { room.slots = room.slots.filter(x => x !== s); chatSys(`${s.name} 님이 나갔어요.`); fillAI(); syncRoom(); } }
  if (view) { const r = view.race.racers.find(x => x.id === pid); if (r && !r.finished) { r.finished = true; r.dnf = true; r.remote = r.remote || {}; r.remote.fin = 1; } }
});
NET.listen('combo', m => { if (!room) return; const s = room.slots.find(x => x.pid === m.from); if (s) { s.combo = sanitizeCombo(m.combo); syncRoom(); } });
NET.listen('ready', m => { if (!room) return; const s = room.slots.find(x => x.pid === m.from); if (s) { s.ready = !!m.on; syncRoom(); } });
function sanitizeCombo(c) { c = c || {}; return { kart: KARTS.some(k => k.id === c.kart) ? c.kart : 'k01', char: CHARS.some(k => k.id === c.char) ? c.char : 'c01', paint: Math.max(0, Math.min(PAINTS.length - 1, c.paint | 0)), ...sanitizeGear(c) }; }
function sanitizeGear(c) { const parts = {}, gear = {}; for (const k of PART_IDS) { const p = partById(c.parts && c.parts[k]); if (p && p.cat === k) parts[k] = p.id; } for (const k of ['pet', 'bal', 'gog']) { const g = gearById(c.gear && c.gear[k]); gear[k] = g && g.kind === k ? g.id : ''; } return { parts, gear }; }
// 참가자
NET.listen('welcome', () => { room = { online: true, map: 'cytosol', mode: 'speed', diff: 1, slots: [] }; $('rmLog').innerHTML = ''; chatSys('방에 들어왔어요! 준비 버튼을 눌러 주세요.'); show('room'); });
NET.listen('room', m => { if (NET.role !== 'guest') return; if (!room) room = { online: true }; Object.assign(room, m.room, { online: true }); if (m.room.code) NET.code = m.room.code; if (cur === 'room') renderRoom(); });
NET.listen('deny', m => { toast(m.why || '방에서 나왔어요'); if (view) endRaceView(); room = null; show('lobby'); });
NET.listen('lost', () => { toast('방장과 연결이 끊겼어요'); if (!view) { room = null; NET.leave(); show('lobby'); } });
NET.listen('chat', m => { if (m.src === NET.myId) return; chatLine(m.name || '?', String(m.msg || '').slice(0, 60)); });
NET.listen('start', m => { if (NET.role === 'guest') startRace(m.cfg); });
NET.listen('ks', m => { if (!view || !m.list) return; for (const [id, st] of m.list) { if (id === NET.myId) continue; const r = view.race.racers.find(x => x.id === id); if (r && r.isRemote) r.remote = Object.assign(st, { at: performance.now() }); } });
NET.listen('item', m => { if (!view) return; const r = view.race.racers.find(x => x.id === m.id); if (r && r.isRemote) view.race.applyItem(r, ...String(m.it).split(':')); });

// ---------------------------------------------------------------- 미리 받기
// 고른 맵의 소품과 내 카트·캐릭터를 쉬는 시간에 미리 받아 둠 (출발 대기 단축)
const prefetched = new Set();
function prefetchMap(id) {
  const m = MAPS.find(x => x.id === id); if (!m || prefetched.has(id)) return;
  prefetched.add(id);
  const go = () => { preloadMapProps(m); instance('karts/' + S.kart + '.glb'); };
  (window.requestIdleCallback || (f => setTimeout(f, 400)))(go, { timeout: 2500 });
}

// ---------------------------------------------------------------- 레이스
let view = null, lastCfg = null;
async function startRace(cfg) {
  lastCfg = cfg;
  if (S.nextQ) { if (S.quality === 'auto') { S.autoQ = S.nextQ; dprScale = 1; } delete S.nextQ; save(); }
  Object.assign(tune, { t: 0, n: 0, skip: 2, good: 0, before: 0, bad: 0, off: false, cap: 1, learn: false, from: dprScale });
  applyQuality();
  audio.init(); audio.bgm(false);
  $('load').classList.add('on'); $('loadBar').style.width = '0%';
  const map = MAPS.find(m => m.id === cfg.map) || MAPS[0];
  $('loadTxt').textContent = map.name; audio.preload(bgmOf(map)); audio.preload('result');
  if (view) endRaceView();
  input.autoAccel = !!S.auto; input.clear();
  $('app').classList.toggle('auto', !!S.auto);
  const rv = new RaceView(renderer, scene, camera);
  rv.camDist = S.cam;
  const online = !!cfg.online;
  const racers = cfg.racers.map(o => ({
    id: o.id, name: o.name, kart: o.kart, char: o.char, paint: o.paint, ...sanitizeGear(o), boost: +o.boost || 0,
    player: o.id === NET.myId || (!online && !o.ai),
    remote: online && o.id !== NET.myId && !(o.ai && NET.role === 'host'),
    skill: o.skill || 1, brain: o.brain || null,
  }));
  try {
    await rv.load({ map, mode: cfg.mode, laps: cfg.laps, difficulty: cfg.diff, online, fair: cfg.fair, racers, quality: Q(), best: cfg.lab ? 0 : S.best[map.id + '_' + cfg.mode + REC] || 0, face: r => new URL('../thumb/' + r.char + '.webp', import.meta.url).href }, (p, t) => { $('loadBar').style.width = (p * 100).toFixed(0) + '%'; if (t) $('loadTxt').textContent = map.name + ' — ' + t; });
  } catch (e) { console.error(e); toast('레이스를 불러오지 못했어요'); $('load').classList.remove('on'); rv.dispose(); show(room ? 'room' : 'lobby'); return; }
  view = rv;
  if (cfg.lab) { rv.lab = cfg.lab; rv.race.noBand = true; if (!rv.race.player) rv.focus = rv.race.racers[0]; }
  $('app').classList.toggle('film', !!cfg.film); if (cfg.film) { rv.startFilm(cfg.film); filmBar(rv); }
  $('app').classList.toggle('spec', !!rv.focus); $('hView').onclick = () => { audio.ui(); rv.nextFocus(); };
  rv.timeAttack = !!cfg.timeAttack;
  rv.onPause = () => togglePause();
  rv.onEnd = () => rv.lab ? showLabResult() : showResult();
  if (online) {
    const race = rv.race;
    race.onItemUse = (r, it) => { if (!r.isRemote) sendNet({ t: 'item', id: r.id, it }); };
    rv.onSend = () => {
      const list = race.racers.filter(r => !r.isRemote).map(r => [r.id, race.netState(r)]);
      sendNet({ t: 'ks', list });
    };
  }
  // 셰이더를 미리 만들어 두기 (첫 프레임·첫 부스터에서 멈칫하지 않게)
  try {
    $('loadTxt').textContent = map.name + ' — 그래픽 준비 중…';
    resize();
    rv.update(0);
    const cp = renderer.compileAsync ? renderer.compileAsync(scene, camera) : Promise.resolve(renderer.compile(scene, camera));
    await Promise.race([cp, new Promise(r => setTimeout(r, 4000))]);
  } catch (e) { console.warn(e); }
  $('load').classList.remove('on');
  resize();
  show('hud');
}
// 1등 AI 영상 조작: 카메라 · 빠르기
const FILM_CAM = ['뒤에서', '중계 화면', '옆에서', '위에서'], FILM_SP = [1, 2, 0.5];
function filmBar(rv) {
  const M = rv.film, put = () => { $('fmCam').textContent = '카메라: ' + FILM_CAM[M.cam]; $('fmSp').textContent = M.sp + '배속'; };
  $('fmCam').onclick = () => { audio.ui(); M.cam = (M.cam + 1) % FILM_CAM.length; M.spot = null; rv.cam.init = false; put(); };
  $('fmSp').onclick = () => { audio.ui(); M.sp = FILM_SP[(FILM_SP.indexOf(M.sp) + 1) % FILM_SP.length]; put(); }; put();
}
function sendNet(m) { if (NET.role === 'host') NET.broadcast(m); else if (NET.role === 'guest') NET.toHost(m); }
function startTimeAttack() {
  const m = MAPS.find(x => x.id === S.map) || MAPS[0];
  room = null;
  startRace({ map: m.id, mode: 'speed', laps: m.laps, diff: 1, online: false, timeAttack: true, racers: [{ id: NET.myId, name: S.nick, ...myCombo() }] });
}
function endRaceView() { if (!view) return; view.dispose(); view = null; modal('pause', false); audio.bgm(false); }
function togglePause(force) {
  if (!view) return;
  const on = force ?? !view.paused;
  view.paused = on; modal('pause', on);
  $('psRetry').style.display = view.race.online ? 'none' : ''; $('psRescue').style.display = view.focus ? 'none' : '';
  if (on) audio.stopLoops();
}
$('hPause').onclick = () => { audio.init(); togglePause(true); };
$('psResume').onclick = () => togglePause(false);
$('psRescue').onclick = () => { if (view && view.race.player) view.race.rescue(view.race.player); togglePause(false); };
$('psSet').onclick = () => openSettings();
$('psRetry').onclick = async () => { if (!(await confirmBox('처음부터 다시 달릴까요?', '다시 시작'))) return; const c = lastCfg; endRaceView(); startRace(c); };
$('psExit').onclick = async () => {
  if (!(await confirmBox(view && view.race.online ? '레이스를 포기하고 나갈까요? (방에서도 나가요)' : '레이스를 그만두고 나갈까요?'))) return;
  const online = view && view.race.online, lb = view && view.lab;
  endRaceView();
  if (online) leaveRoom(); else show(lb ? 'lab' : room ? 'room' : 'lobby');
};
addEventListener('visibilitychange', () => { if (document.hidden && view && !view.paused && !view.race.online && view.race.state === 'race') togglePause(true); });

// 연구소 레이스 결과: 연습이라 코인·경험치·최고 기록·랭킹에는 넣지 않음
function showLabResult() {
  if (!view) return;
  const race = view.race, pl = race.player, win = race.order[0], place = pl && pl.finished && !pl.dnf ? pl.place : 0;
  $('rsTitle').textContent = pl ? place === 1 ? 'AI를 이겼어요!' : place ? `${place}위로 완주!` : '리타이어' : `${win.name} 1등!`;
  if (view.film) {
    const M = view.film, r = race.racers[0], box = (a, b, c = '#fff') => `<div><span class="big" style="color:${c}">${a}</span><small>${b}</small></div>`;
    $('rsTitle').textContent = '1등 AI 완주!';
    $('rsMe').innerHTML = box(fmt(r.finishTime), `${race.laps}바퀴 기록`) + box(M.nitro + M.mini + '번', '부스터 사용', '#ff9fc0') + box(M.hits + '번', '벽에 부딪힘', '#7fe9db');
    $('rsTable').innerHTML = r.lapTimes.slice(0, race.laps).map((t, i) => `<div class="rr"><i>${i + 1}</i><span>${i + 1}바퀴</span><span class="k">${i ? '달리면서 시작' : '멈춘 채 출발'}</span><em>${fmt(t)}</em></div>`).join('');
    $('rsRetry').style.display = $('rsRoom').style.display = ''; $('rsRetry').textContent = '다시 보기'; $('rsRoom').textContent = '연구소로';
    show('result'); audio.bgm('result'); return;
  }
  const ai = race.racers.find(r => r.id === 'labA'), gap = place && ai.finished && !ai.dnf ? pl.finishTime - ai.finishTime : null;
  $('rsMe').innerHTML = `<div><span class="big">${fmt((pl && place ? pl : win).finishTime)}</span><small>${pl && place ? '내 기록' : esc(win.name)}</small></div>` +
    (gap !== null ? `<div><span class="big">${Math.abs(gap).toFixed(2)}초</span><small>학습한 AI보다 ${gap < 0 ? '빠름' : '느림'}</small></div>` : '') + `<div><span class="big" style="color:#7fe9db">연습</span><small>랭킹·코인에는 들어가지 않아요</small></div>`;
  $('rsTable').innerHTML = race.order.map(r => `<div class="rr ${r === pl ? 'me' : ''}"><i>${r.finished && !r.dnf ? r.place : '-'}</i><span>${esc(r.name)}</span><span class="k">${r.brain ? '스스로 배움' : r === pl ? '내 운전' : '사람이 짠 규칙'}</span><em>${r.finished && !r.dnf ? fmt(r.finishTime) : '시간 초과'}</em></div>`).join('');
  $('rsRetry').style.display = $('rsRoom').style.display = ''; $('rsRetry').textContent = '다시 달리기'; $('rsRoom').textContent = '연구소로';
  show('result'); audio.bgm('result');
}
// 결과
function showResult() {
  if (!view) return;
  const race = view.race, pl = race.player, m = race.track.map;
  const ordered = race.order;
  const place = pl.finished && !pl.dnf ? pl.place : 0;
  // 보상
  const n = race.racers.length;
  // 코인: AI 와 겨룬 싱글 레이스에서 1~3등만 (등수·난이도·AI 수·맵 길이에 따라)
  const vsAI = !view.timeAttack && !race.online, dist = race.L * race.laps, bonus = gearAbility(S.gear).coin, coin = vsAI ? raceCoin(place, n - 1, race.difficulty, dist, bonus) : 0;
  const coinWhy = coin ? `${['쉬움', '보통', '어려움'][race.difficulty]} ${place}등${bonus > 1 ? ` · 보너스 +${Math.round((bonus - 1) * 100)}%` : ''}` : vsAI ? n < 2 ? 'AI가 있어야 받아요' : '3등 안에 들면 받아요' : '싱글 AI전에서 받아요';
  let xp = 0; if (!view.timeAttack) xp = place ? 20 + (n - place) * 12 : 8; else if (place) xp = 25;
  const lvBefore = level(S.xp);
  S.xp += xp; S.coin += coin;
  let newRec = false;
  if (place) { const k = m.id + '_' + race.mode + REC; if (!S.best[k] || pl.finishTime < S.best[k]) { S.best[k] = pl.finishTime; newRec = true; } }
  save();
  $('rsTitle').textContent = view.timeAttack ? '타임어택 결과' : place === 1 ? '우승!' : place ? `${place}위로 완주!` : '리타이어';
  $('rsMe').innerHTML = `<div><span class="big">${place ? place + '위' : '—'}</span><small>${esc(m.name)}</small></div>
    <div><span class="big">${place ? fmt(pl.finishTime) : '--:--.--'}</span><small>${newRec ? '새 기록!' : '내 최고 ' + (S.best[m.id + '_' + race.mode + REC] ? fmt(S.best[m.id + '_' + race.mode + REC]) : '-')}</small></div>
    <div><span class="big" style="color:#7fe9db">+${xp}</span><small>경험치${level(S.xp) > lvBefore ? ' · 레벨 업!' : ''}</small></div>
    <div class="rcoin${coin ? ' got' : ''}"><span class="big"><i class="ci"></i>+${coin}</span><small>${coinWhy}</small></div>`;
  if (coin) setTimeout(() => audio.play('gauge'), 500);
  $('rsTable').innerHTML = ordered.map(r => {
    const k = KARTS.find(x => x.id === r.kart);
    return `<div class="rr ${r === pl ? 'me' : ''}"><i>${r.finished && !r.dnf ? r.place : '-'}</i><span>${esc(r.name)}</span><span class="k">${esc(k ? k.name : '')}</span><em>${r.finished && !r.dnf ? fmt(r.finishTime) : '리타이어'}</em></div>`;
  }).join('');
  $('rsRetry').style.display = race.online && NET.role !== 'host' ? 'none' : '';
  $('rsRoom').style.display = view.timeAttack ? 'none' : ''; $('rsRoom').textContent = '대기실';
  $('rsRetry').textContent = race.online ? '대기실에서 다시' : '다시하기';
  show('result'); audio.bgm('result');
  try {
    if (window.BioGoal) {
      const mn = view.timeAttack ? '타임어택' : race.mode === 'speed' ? '스피드전' : '아이템전';
      BioGoal.result('bio-kart', place, { ok: !!place && place <= (BioGoal.GOALS['bio-kart'] ? BioGoal.GOALS['bio-kart'].t : 5), rankOnly: race.online || view.timeAttack ? false : undefined,
        text: `[${m.name} · ${mn}${race.online ? ' · 온라인' : ''}] ${place ? place + '위 · ' + fmt(pl.finishTime) : '미완주'}`,
        rank: place ? { cat: m.name + ' · ' + mn + ' · 새 코스', v: BioGoal.key([[pl.finishTime * 1000, 1e9, -1]]), f: { time: Math.round(pl.finishTime * 1000) / 1000, place: place + '위', kart: (KARTS.find(k => k.id === pl.kart) || {}).name || '' } } : false });
    }
  } catch (e) {}
  if (NET.role === 'host') try { window.BioRelay && BioRelay.setInfo && BioRelay.setInfo(NET.peer, { name: S.nick + '의 방', playing: false }); } catch (e) {}
}
$('rsRetry').onclick = () => {
  audio.ui();
  const c = lastCfg, ta = view && view.timeAttack, online = view && view.race.online;
  endRaceView();
  if (c.lab) { startRace(c); return; }
  if (online) { show('room'); return; }
  if (ta) { startTimeAttack(); return; }
  // AI 조합을 새로 섞어서 다시
  if (room) { room.slots.forEach(s => { if (s.ai) s.combo = randomCombo(); }); const me = room.slots.find(s => s.pid === NET.myId); if (me) me.combo = myCombo(); c.racers = raceRacers(); }
  startRace(c);
};
$('rsRoom').onclick = () => { audio.ui(); const lb = view && view.lab; endRaceView(); if (lb) { show('lab', false); return; } if (room) { room.slots.forEach(s => { if (!s.ai && !s.host) s.ready = false; }); syncRoom(); show('room'); } else show('lobby'); };
$('rsLobby').onclick = async () => { audio.ui(); const online = view && view.race.online; if (online && !(await confirmBox('방에서 나가 로비로 갈까요?'))) return; endRaceView(); if (online) leaveRoom(); else { room = null; show('lobby'); } };

// ---------------------------------------------------------------- 설정
let qUpd, aUpd, cUpd;
function openSettings() {
  audio.ui();
  qUpd = qUpd || segBind('stQ', () => S.quality, v => { const ch = S.quality !== v; S.quality = v; delete S.autoQ; save(); if (ch) { dprScale = 1; applyQuality(); resize(); toast(view ? '그래픽 설정은 다음 레이스부터 모두 적용돼요' : '그래픽 설정을 바꿨어요'); } });
  aUpd = aUpd || segBind('stAuto', () => S.auto, v => { S.auto = +v; save(); input.autoAccel = !!S.auto; $('app').classList.toggle('auto', !!S.auto); });
  cUpd = cUpd || segBind('stCam', () => S.cam, v => { S.cam = +v; save(); if (view) view.camDist = S.cam; });
  qUpd(); aUpd(); cUpd();
  $('stSfx').value = audio.vol.sfx; $('stBgm').value = audio.vol.bgm;
  drawKeys(); keyHelp();
  modal('settings', true);
}
$('stSfx').oninput = e => audio.setVol('sfx', +e.target.value);
$('stBgm').oninput = e => audio.setVol('bgm', +e.target.value);
$('stClose').onclick = () => { audio.ui(); input.capture = null; modal('settings', false); };
// 키 설정
function keyHelp() {
  const L = a => input.keyLabel(a);
  $('hlpPC').innerHTML = `<b>PC</b> ${L('accel')} 가속 · ${L('brake')} 브레이크 · ${L('left')} / ${L('right')} 조향 · ${L('drift')} 드리프트 · ${L('item')} 아이템·부스터 · ${L('item2')} 두 번째 아이템 · ${L('exceed')} 익시드 · ${L('rescue')} 복귀 · ${L('pause')} 일시정지`;
  $('tfKeys').textContent = `PC: ${L('left')}${L('right')} 조향 · ${L('drift')} 드리프트 · ${L('item')} 아이템`;
}
function drawKeys() {
  const box = $('stKeys'); box.innerHTML = '';
  for (const [a, label] of ACTIONS) {
    const sp = document.createElement('span'); sp.textContent = label; box.appendChild(sp);
    for (let i = 0; i < 2; i++) {
      const code = input.keys[a][i], b = document.createElement('button'); b.type = 'button';
      b.textContent = code ? keyName(code) : '+ 추가'; b.className = code ? '' : 'empty';
      b.onclick = () => {
        audio.ui(); drawKeys(); const nb = box.querySelectorAll('button')[ACTIONS.findIndex(x => x[0] === a) * 2 + i];
        nb.textContent = '키를 누르세요…'; nb.classList.add('wait');
        input.capture = code2 => { if (code2) { input.bind(a, i, code2); audio.ui(); } drawKeys(); keyHelp(); };
      };
      b.oncontextmenu = e => { e.preventDefault(); if (!code) return; const k = {}; for (const [x] of ACTIONS) k[x] = [...input.keys[x]]; k[a][i] = ''; input.setKeys(k); drawKeys(); keyHelp(); };
      box.appendChild(b);
    }
  }
}
$('stKeyReset').onclick = () => { audio.ui(); input.capture = null; input.resetKeys(); drawKeys(); keyHelp(); toast('기본 키로 되돌렸어요'); };

// ---------------------------------------------------------------- 반복
let last = performance.now(), showT = 0;
// 느리면 해상도를 낮추고 여유가 생기면 되돌림. 낮춰도 빨라지지 않으면(배터리 절약 30프레임 등) 원래대로 돌리고 그만둠
const tune = { t: 0, n: 0, skip: 2, good: 0, before: 0, from: 1, cap: 1, bad: 0, off: false };
function tuneRes(raw) {
  const T = tune; if (raw > 0.4) { T.t = T.n = 0; return; }
  T.t += raw; T.n++; if (T.t < 1.5) return;
  const fps = T.n / T.t; T.t = T.n = 0; T.fps = Math.round(fps);
  if (T.skip > 0) { T.skip--; return; }
  const set = v => { dprScale = v; applyQuality(); resize(); T.skip = 1; };
  if (T.before) {                                         // 방금 낮춘 효과 확인
    if (fps < T.before * 1.06) { if (++T.bad >= 2) { T.off = true; T.before = 0; set(T.from); return; } } else { T.bad = 0; T.from = dprScale; }
    T.before = 0;
  }
  if (T.off) return;
  if (fps < 50) {
    T.good = 0;
    if (dprScale > 0.62) { T.before = fps; if (!T.bad) T.from = dprScale; T.cap = Math.max(0.6, dprScale - 0.05); set(Math.max(0.6, dprScale * (fps < 35 ? 0.76 : 0.87))); }
    else if (S.quality === 'auto' && fps < 42) { const i = TIERS.indexOf(Q()); if (i > 0 && !T.learn) { T.learn = true; S.nextQ = TIERS[i - 1]; } }   // 다음 판부터 한 단계 가볍게
  } else if (fps > 57 && dprScale < T.cap - 0.02) { if (++T.good >= 4) { T.good = 0; set(Math.min(T.cap, dprScale * 1.1)); } } else T.good = 0;
}
function frame(now) {
  requestAnimationFrame(frame);
  const raw = (now - last) / 1000, dt = Math.min(0.05, raw); last = now;
  if (view && cur !== 'load' && (cur === 'hud' || cur === 'result')) {
    if (cur === 'hud' && !view.paused) tuneRes(raw); else tune.t = tune.n = 0;   // 크기를 바꾸면 화면이 지워지므로 그리기 전에
    view.update(dt);
    postDraw(renderer, scene, camera, Q());
  } else if (cur === 'lab') { if (!document.hidden) lab.frame(); }   // 연구소는 자기 화면만 그림
  else if (fxOpen) { if (shop.fx.active) shop.renderFx(dt); }
  else if (cur !== 'load' && !document.hidden) { showT += dt; if (Q() !== 'low' || showT > 0.03) { renderShowroom(showT); showT = 0; } }   // 로비: 낮은 품질은 초당 30번
  window.FRAMES = (window.FRAMES || 0) + 1;
}

// ---------------------------------------------------------------- 상점
let fxOpen = false;
const shop = initShop({ S, save, $, audio, toast, confirmBox, thumb, imgInto, esc, statsHtml, refreshShowRacer, renderer, env: () => show3d.scene.environment,
  url: p => new URL(p, import.meta.url).href, fxOn: on => { fxOpen = on; $('boxfx').classList.toggle('on', on); $('app').classList.toggle('fxon', on); }, pop: e => { e.classList.remove('pulse'); void e.offsetWidth; e.classList.add('pulse'); } });

// ---------------------------------------------------------------- AI 학습 연구소
const lab = initLab({ S, save, $, audio, toast, confirmBox, segBind, startRace, me: () => ({ id: NET.myId, name: S.nick, ...myCombo() }),
  pickMap: f => { mapPick = id => { f(id); back(); }; mpTab = null; show('maps'); } });

// ---------------------------------------------------------------- 시작
async function boot() {
  resize();
  input.init($('tc')); keyHelp();
  $('loadBar').style.width = '30%';
  try { await refreshShowRacer(); } catch (e) { console.warn(e); }
  $('loadBar').style.width = '100%';
  $('load').classList.remove('on');
  show('title');
  requestAnimationFrame(t => { last = t; frame(t); });
  window.DONE = true;
  // 참가한 토너먼트가 있으면 그 맵을 미리 골라 둠
  try {
    const t = Date.now(), m = (JSON.parse(localStorage.getItem('bioTourMine') || '[]') || []).find(x => x.game === 'bio-kart' && x.fix && t < x.end);
    if (m && MAPS.some(x => x.id === m.fix)) { S.map = m.fix; save(); }
  } catch (e) {}
  prefetchMap(S.map);
}
$('tStart').onclick = () => { audio.init(); audio.play('uiok'); show('lobby'); };
boot();

// 시험용 (개발자 도구)
window.BKX = { draw: () => postDraw(renderer, scene, camera, Q()), S, startRace, show, get view() { return view; }, MAPS, openRoom, NET, thumb, tune, Q, shop, lab };
