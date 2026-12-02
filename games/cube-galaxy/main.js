// 큐브 갤럭시: 메인 — 높낮이 행성 이동 · 손에 든 도구로 조준 · 영화 같은 효과 · 위험 · 유다이(잔해 회수) · 펫 · 타워 · 우주선 강화·룰렛 · 자동 채집 · 우주 여행
import * as THREE from 'three';
import { TOOLS, PETS, HAZARDS, RARITY, BIOMES, SUITS, REELS, toolMul, petVal, planetInfo, rng, shipMul, AUTO_TIME } from './data.js';
import { VK, voxMat, astronaut, toolModel, petModel, shipModel, towerModel, shade, fillEll } from './voxel.js';
import { buildPlanet, buildSpace, placeObj } from './planet.js';
import { UI, icon, fmt } from './ui.js';
import { Sound } from './audio.js';
import { FX } from './fx.js';

const $ = (s) => document.querySelector(s);
const SAVE = 'cubeGalaxy1', PREF = 'cubeGalaxyPrefs';
const prefs = { q: 'auto', snd: true, bgm: true };
try { Object.assign(prefs, JSON.parse(localStorage.getItem(PREF) || '{}')); } catch {}
const savePrefs = () => { try { localStorage.setItem(PREF, JSON.stringify(prefs)); } catch {} };
const touch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
document.body.classList.toggle('touch', touch);
const rnd = Math.random, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, ease = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const V = () => new THREE.Vector3();

// ================================================================= 렌더러
const canvas = $('#gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
const QMAX = prefs.q === 'low' ? 1 : prefs.q === 'high' ? 2 : 1.6; let dpr = Math.min(devicePixelRatio || 1, QMAX); renderer.setPixelRatio(dpr);
renderer.shadowMap.enabled = prefs.q !== 'low'; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1, 0.1, 900);
const hemi = new THREE.HemisphereLight('#ffffff', '#5a6a8a', 1.1); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff4e0', 2.5); sun.castShadow = true; scene.add(sun, sun.target);
const rim = new THREE.DirectionalLight('#9ad8ff', 0.6); scene.add(rim, rim.target);
{ const c = sun.shadow.camera; c.left = c.bottom = -18; c.right = c.top = 18; c.near = 1; c.far = 90; sun.shadow.mapSize.set(prefs.q === 'high' ? 2048 : 1024, prefs.q === 'high' ? 2048 : 1024); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02; }
function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.fov = innerWidth < innerHeight ? 64 : 50; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
let space = buildSpace(scene, ['#04061a', '#1a2a5a']);
const fx = new FX(scene, camera);

// ================================================================= 소리
const snd = new Sound(prefs);
const sfx = (k, o) => snd.play(k, o);
const wake = () => { if (!snd.ctx) { snd.init(); snd.setVol(); snd.music(mode === 'title' ? 'title' : mode === 'space' ? 'space' : G.planet ? G.planet.info.biome.id : 'title'); } else if (snd.ctx.state === 'suspended') snd.ctx.resume(); };
addEventListener('pointerdown', wake); addEventListener('keydown', wake);

// ================================================================= 저장
const fresh = () => ({ v: 2, dust: 150, tools: { pick: 0 }, tool: 'pick', pets: {}, pet: null, conquered: [], seed0: Math.floor(Math.random() * 1e6), cur: null, suit: 'basic', suits: { basic: 1 }, ship: 0, pts: 0, tickets: 3, tBought: 0, gear: {}, playTime: 0, autoOn: false });
let S; try { S = JSON.parse(localStorage.getItem(SAVE) || 'null'); } catch {}
if (S && S.v === 1) { S = Object.assign(fresh(), S, { v: 2 }); }
if (!S || S.v !== 2) S = null;
const hasSave = !!S; S ||= fresh();
function save() {
  if (G.planet && mode === 'planet') S.cur = { n: G.planet.info.n, seed: G.planet.info.seed, taken: G.planet.nodes.filter((n) => !n.alive || n.dying).map((n) => n.id), inv: G.inv, pend: Math.round(G.pend), tower: G.towerBuilt, bag: G.bag ? { u: G.bag.u.toArray(), inv: G.bag.inv, pend: G.bag.pend } : null };
  try { localStorage.setItem(SAVE, JSON.stringify(S)); } catch {}
  try { const b = JSON.parse(localStorage.getItem('cubeGalaxyBest') || '{}'); b.planets = Math.max(b.planets || 0, S.conquered.length); b.dust = Math.max(b.dust || 0, Math.floor(S.dust)); b.ship = Math.max(b.ship || 0, S.ship); localStorage.setItem('cubeGalaxyBest', JSON.stringify(b)); } catch {}
}

// ================================================================= 공용 상태
const G = { S, prefs, savePrefs, save, touch, sfx, snd, planet: null, inv: [], pend: 0, bag: null, hp: 100, maxhp: 100, paused: false, towerBuilt: false, stop: 0, reset: () => { try { localStorage.removeItem(SAVE); } catch {} location.reload(); } };
G.bonusAll = () => { const B = {}; for (const rl of REELS) for (const it of rl.items) { const n = S.gear[it.id]; if (!n) continue; for (const [k, v] of Object.entries(it.b)) B[k] = (B[k] || 0) + v * n; } return B; };
let BON = G.bonusAll(); const bon = (k) => BON[k] || 0;
const ui = new UI(G); ui.fill();
let mode = 'title', T = 0;
const timers = []; const later = (t, f) => timers.push({ t, f });

// 플레이어
let player = null, toolMesh = null, petObj = null, pet = null;
const P = { u: new THREE.Vector3(0, 1, 0), f: new THREE.Vector3(0, 0, -1), cf: new THREE.Vector3(0, 0, -1), h: 0, spd: 0, phase: 0, dead: 0, slow: 1, knock: V(), inv: 0, anim: 0, animDur: 0.4, style: 'aim', sweep: 1, recoil: 0, stepS: 0 };
const petS = { u: new THREE.Vector3(0, 1, 0), f: new THREE.Vector3(0, 0, 1), cd: 0, phase: 0 };
const curTool = () => TOOLS.find((t) => t.id === S.tool) || TOOLS[0];
const petAb = (k) => (pet && pet.abil === k ? petVal(pet, S.pets[pet.id] || 0) : 0);
function buildPlayer() {
  const s = SUITS.find((x) => x.id === S.suit) || SUITS[0], old = player; player = astronaut(s); scene.add(player);
  if (old) { player.position.copy(old.position); player.quaternion.copy(old.quaternion); player.visible = old.visible; scene.remove(old); }
  if (toolMesh) player.userData.tool.add(toolMesh);
}
buildPlayer();
G.equipSuit = () => { buildPlayer(); if (G.planet && player) fx.spark(player.position.clone().addScaledVector(P.u, 1), ['#ffffff', (SUITS.find((x) => x.id === S.suit) || SUITS[0]).trim], 30, { sp: 4, up: 2, g: 1, life: 0.8 }); };
G.equipTool = () => { const T_ = curTool(); if (toolMesh) toolMesh.parent?.remove(toolMesh); toolMesh = toolModel(T_.id); player.userData.tool.add(toolMesh); clearToolFx(); ui.hk = ''; };
G.equipPet = () => { if (petObj) scene.remove(petObj); petObj = null; pet = PETS.find((p) => p.id === S.pet) || null; if (pet) { petObj = petModel(pet); scene.add(petObj); petS.u.copy(P.u); } ui.hk = ''; };
G.shipUp = () => { BON = G.bonusAll(); if (ship && G.planet) { const u = ship.userData.u, land = ship.userData.land; scene.remove(ship); ship = shipModel(undefined, undefined, S.ship); ship.userData.u = u; ship.userData.land = land; placeObj(ship, u, gR(u), 0); scene.add(ship); fx.spark(ship.position.clone().addScaledVector(u, 2), ['#ffd25a', '#ffffff'], 40, { sp: 6, up: 3 }); } };
const TIP = { pick: 0.55, hammer: 0.7, laser: 0.6, vacuum: 0.6, net: 0.52, boomer: 0.3, whip: 0.85, scythe: 1.0, drone: 0.3, sonic: 0.5, magnet: 0.5, plasma: 0.64, icicle: 0.72, saw: 0.5, hook: 0.6, bomb: 0.3, twister: 0.45, saber: 0.92, chain: 0.5, gravorb: 0.3 };
const STYLE = { melee: 'swing', combo: 'swing', slam: 'slam', line: 'crack', boomer: 'throw', bomb: 'throw', twister: 'throw' };
const tipPos = () => toolMesh ? toolMesh.localToWorld(new THREE.Vector3(0, 0, TIP[curTool().id] || 0.5)) : worldOf(P.u, 1);

// ================================================================= 구 표면 도우미
const tang = (u, v) => v.clone().addScaledVector(u, -v.dot(u)).normalize();
const moveOn = (u, d, dist, R) => u.clone().addScaledVector(d, dist / R).normalize();
function dirTo(u, f, tu) { const v = tu.clone().addScaledVector(u, -tu.dot(u)); const l = v.length(); if (l < 1e-6) return { ang: 0, v: f.clone() }; v.divideScalar(l); return { ang: Math.acos(clamp(v.dot(f), -1, 1)), v }; }
const _m4 = new THREE.Matrix4();
function orient(obj, u, f, rad) { const x = V().crossVectors(u, f); if (x.lengthSq() < 1e-10) x.crossVectors(u, Math.abs(u.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0)); x.normalize(); const ff = V().crossVectors(x, u); _m4.makeBasis(x, u, ff); obj.quaternion.setFromRotationMatrix(_m4); obj.position.copy(u).multiplyScalar(rad); }
function orientAt(obj, pos, f) { const u = pos.clone().normalize(); orient(obj, u, tang(u, f), pos.length()); }
const gR = (u) => G.planet.R + G.planet.gAt(u);
const worldOf = (u, h = 0) => u.clone().multiplyScalar(gR(u) + h);
const surfDist = (a, b, R) => Math.acos(clamp(a.dot(b), -1, 1)) * R;
const rightOf = () => V().crossVectors(P.f, P.u).normalize();
function maxG(u, rad) { const R = G.planet.R; let m = G.planet.gAt(u); const t1 = tang(u, new THREE.Vector3(0.3, 1, 0.2)), t2 = V().crossVectors(u, t1); for (let i = 0; i < 8; i++) { const a = i * 0.785; m = Math.max(m, G.planet.gAt(moveOn(u, t1.clone().multiplyScalar(Math.cos(a)).addScaledVector(t2, Math.sin(a)), rad * 0.8, R))); } return m; }

// ================================================================= 행성 불러오기
let planetObjs = null, tower = null, ship = null, hazards = [];
function loadPlanet(info, state) {
  if (planetObjs) { scene.remove(planetObjs.G); planetObjs.G.traverse((o) => { if (o.geometry && !o.geometry.userData?.keep) o.geometry.dispose(); }); }
  for (const h of hazards) h.dispose && h.dispose(); hazards = [];
  clearToolFx(); clearPickups(); clearAuto(); if (tower) scene.remove(tower); if (ship) scene.remove(ship); tower = ship = null; if (G.bag) { scene.remove(G.bag.m); G.bag = null; }
  scene.remove(space); space = buildSpace(scene, info.biome.sky);
  planetObjs = buildPlanet(info, state || {}); scene.add(planetObjs.G); G.planet = planetObjs;
  fx.ground = (up) => G.planet.R + G.planet.gAt(up);
  G.inv = state && state.inv ? state.inv.slice() : info.res.map(() => 0); G.pend = (state && state.pend) || 0; G.towerBuilt = !!(state && state.tower);
  P.u.copy(moveOn(G.planet.landing, new THREE.Vector3(0, 0, 1), 1.6, info.R)); P.f.set(0, 0, 1); P.f = tang(P.u, P.f); P.cf = P.f.clone(); P.dead = 0; P.h = G.planet.gAt(P.u); G.hp = G.maxhp; petS.u.copy(P.u);
  hemi.color.set(shade(info.biome.g[1], 0.3)); hemi.groundColor.set(shade(info.biome.sky[1], 0.05));
  scene.fog = new THREE.Fog(shade(info.biome.sky[1], 0.05), 28, 75);
  if (state && state.bag) dropBag(new THREE.Vector3(...state.bag.u), state.bag.inv, state.bag.pend);
  setupHazards(info);
  if (G.towerBuilt) buildTower(true);
  mode = 'planet'; $('#hud').classList.remove('hidden'); ui.hk = ''; ui.hud(); ui.died(false);
  ui.banner(info.name, `${info.biome.name} 행성 · #${info.n + 1}`, info.hz.map((h) => `<span style="--c:${HAZARDS[h].col}">${icon('h_' + h)}${HAZARDS[h].name}</span>`).join(''));
  snd.music(info.biome.id);
  save();
}

// ================================================================= 입력
const keys = new Set(); let actHeld = false, mouseHeld = false, joy = { id: null, x: 0, y: 0, ox: 0, oy: 0 }, camDrag = { id: null, x: 0 }, camZoom = 1;
addEventListener('keydown', (e) => {
  if (e.code === 'Escape') { ui.open ? ui.close() : mode === 'planet' && ui.openMenu(); return; }
  if (e.code === 'KeyI' || e.code === 'Tab') { e.preventDefault(); if (mode === 'planet') ui.open ? ui.close() : ui.openMenu('suits'); return; }
  keys.add(e.code); if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
  if (/^Digit\d$/.test(e.code) && mode === 'planet' && !ui.open) { const i = (+e.code.slice(5) + 9) % 10; const own = TOOLS.filter((t) => S.tools[t.id] !== undefined); if (own[i] && own[i].id !== S.tool) { S.tool = own[i].id; G.equipTool(); sfx('equip'); } }
  if (e.code === 'KeyF') doAction();
});
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('blur', () => { keys.clear(); actHeld = mouseHeld = false; });
canvas.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'touch') { if (e.clientX < innerWidth * 0.45 && joy.id === null) { Object.assign(joy, { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0 }); showJoy(); } else if (camDrag.id === null) Object.assign(camDrag, { id: e.pointerId, x: e.clientX }); }
  else { if (e.button === 0) mouseHeld = true; Object.assign(camDrag, { id: e.pointerId, x: e.clientX, soft: e.button === 0 }); }
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerId === joy.id) { const dx = e.clientX - joy.ox, dy = e.clientY - joy.oy, d = Math.hypot(dx, dy), R = 56, k = d > R ? R / d : 1; joy.x = dx * k / R; joy.y = dy * k / R; showJoy(); }
  else if (e.pointerId === camDrag.id) { const dx = e.clientX - camDrag.x; if (!camDrag.soft || Math.abs(dx) > 2) rotCam(-dx * 0.006); camDrag.x = e.clientX; }
});
const endP = (e) => { if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = 0; showJoy(); } if (e.pointerId === camDrag.id) camDrag.id = null; if (e.pointerType !== 'touch' && e.button === 0) mouseHeld = false; };
canvas.addEventListener('pointerup', endP); canvas.addEventListener('pointercancel', endP);
canvas.addEventListener('wheel', (e) => { if (e.ctrlKey || e.shiftKey) { camZoom = clamp(camZoom + e.deltaY * 0.001, 0.6, 1.6); } else if (mode === 'planet') { const own = TOOLS.filter((t) => S.tools[t.id] !== undefined), i = own.findIndex((t) => t.id === S.tool); const n = own[(i + (e.deltaY > 0 ? 1 : own.length - 1)) % own.length]; if (n && n.id !== S.tool) { S.tool = n.id; G.equipTool(); sfx('equip'); } } e.preventDefault(); }, { passive: false });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
function showJoy() { const j = $('#joy'); j.classList.toggle('on', joy.id !== null); if (joy.id !== null) { j.style.left = joy.ox + 'px'; j.style.top = joy.oy + 'px'; $('#knob').style.transform = `translate(${joy.x * 44}px,${joy.y * 44}px)`; } }
const gb = $('#gatherbtn'); gb.addEventListener('pointerdown', (e) => { e.preventDefault(); gb.setPointerCapture(e.pointerId); actHeld = true; gb.classList.add('on'); }); const gu = () => { actHeld = false; gb.classList.remove('on'); }; gb.addEventListener('pointerup', gu); gb.addEventListener('pointercancel', gu);
$('#actbtn').addEventListener('click', () => doAction());
function rotCam(a) { const q = new THREE.Quaternion().setFromAxisAngle(P.u, a); P.cf.applyQuaternion(q); }
const actOn = () => (actHeld || mouseHeld || keys.has('Space')) && !ui.open && P.dead <= 0;

// ================================================================= 효과 도우미 (월드 공간에서 그림)
let toolFx = [];
const ADD = (col, a = 0.9) => new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: a, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
function addFx(m, life, o = {}) { scene.add(m); toolFx.push({ m, life, max: life, a: o.a ?? 0.9, grow: o.grow, draw: o.draw }); return m; }
/** 휘두르기 궤적: center에서 축 A·B가 만드는 면 위로 θ0→θ1 */
function slash(center, A, B, th0, th1, r0, r1, col, life = 0.26) {
  const N = 18, pos = new Float32Array((N + 1) * 6), colr = new Float32Array((N + 1) * 6), c = new THREE.Color(col), idx = [];
  for (let s = 0; s <= N; s++) { const t = s / N, th = lerp(th0, th1, t), d = A.clone().multiplyScalar(Math.cos(th)).addScaledVector(B, Math.sin(th)), a = center.clone().addScaledVector(d, r0), b = center.clone().addScaledVector(d, r1); pos.set([a.x, a.y, a.z, b.x, b.y, b.z], s * 6); const k = Math.pow(t, 1.6); colr.set([c.r * k * 0.5, c.g * k * 0.5, c.b * k * 0.5, c.r * k, c.g * k, c.b * k], s * 6); if (s < N) { const i = s * 2; idx.push(i, i + 1, i + 3, i, i + 3, i + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(colr, 3)); g.setIndex(idx); g.setDrawRange(0, 0);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  addFx(m, life, { a: 1, draw: N * 6 });
}
function bolt(a, b, col, w, life, jag = 0.5, segs = 7) {
  const g = new THREE.Group(); let prev = a.clone(); const mat = ADD(col, 1), core = ADD('#ffffff', 1);
  for (let i = 1; i <= segs; i++) { const t = i / segs, p = a.clone().lerp(b, t); if (jag && i < segs) p.add(new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(jag)); const L = prev.distanceTo(p); for (const [mm, ww] of [[mat, w], [core, w * 0.35]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(ww, ww, L), mm); m.position.copy(prev).lerp(p, 0.5); m.lookAt(p); g.add(m); } prev = p; }
  addFx(g, life, { a: 1 });
}
function pillar(pos, up, col, h = 9, life = 1.6) { const g = new THREE.CylinderGeometry(0.35, 0.6, h, 12, 1, true); g.translate(0, h / 2, 0); const m = new THREE.Mesh(g, ADD(col, 0.7)); m.position.copy(pos); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), up); addFx(m, life, { a: 0.7 }); }
function groundRing(u, r0, r1, col, life = 0.5, a = 0.8) { fx.ring(worldOf(u, 0.12), u, r0, r1, col, life, { a }); }
function stepToolFx(dt) {
  for (let i = toolFx.length - 1; i >= 0; i--) {
    const f = toolFx[i]; f.life -= dt; const k = Math.max(0, f.life / f.max);
    if (f.draw) { const g = f.m.geometry; g.setDrawRange(0, Math.min(f.draw, Math.ceil(f.draw * Math.min(1, (1 - k) * 3) / 6) * 6)); }
    f.m.traverse((o) => { if (o.material) o.material.opacity = f.a * Math.min(1, k * 1.6); });
    if (f.life <= 0) { scene.remove(f.m); f.m.traverse((o) => o.geometry && o.geometry.dispose()); toolFx.splice(i, 1); }
  }
}

// ================================================================= 채집 도구
let cd = 0, beamMesh = null, droneObjs = [], orbObj = null, comboN = 0, loopOn = null;
function clearToolFx() { for (const f of toolFx) scene.remove(f.m); toolFx = []; if (beamMesh) { scene.remove(beamMesh); beamMesh = null; } for (const d of droneObjs) scene.remove(d.m); droneObjs = []; if (orbObj) { scene.remove(orbObj.m); orbObj = null; } for (const p of projs) scene.remove(p.m); projs = []; pulses = []; setLoop(null); }
function setLoop(kind) { if (loopOn === kind) return; if (loopOn) snd.loop('tool', false); loopOn = kind; if (kind) snd.loop('tool', true, kind); }
function targets(range, arc, max, from = P.u, f = P.f) {
  const R = G.planet.R, out = [];
  for (const n of G.planet.nodes) { if (!n.alive || n.dying) continue; const d = surfDist(from, n.u, R) - n.rad; if (d > range) continue; const { ang } = dirTo(from, f, n.u); if (arc < 360 && ang * 57.3 > arc / 2 && d > 0.6) continue; out.push({ n, d }); }
  return out.sort((a, b) => a.d - b.d).slice(0, max).map((o) => o.n);
}
const nearestNode = (range) => targets(range, 360, 1)[0];
const dmgMul = () => toolMul(S.tools[S.tool] || 0);
function startAnim(style, dur) { P.style = style; P.anim = dur; P.animDur = dur; }
const droneMesh = (gold) => new VK().b(0, 0, 0, 0.36, 0.12, 0.36, gold ? '#8a6a2a' : '#3a4a5a').b(0, 0.09, 0, 0.18, 0.08, 0.18, gold ? '#ffd25a' : '#7af0ff').b(0, -0.08, 0.1, 0.08, 0.06, 0.08, '#ff5a6a').b(0.26, 0.02, 0.26, 0.2, 0.02, 0.04, '#c8d0dc').b(-0.26, 0.02, 0.26, 0.2, 0.02, 0.04, '#c8d0dc').b(0.26, 0.02, -0.26, 0.2, 0.02, 0.04, '#c8d0dc').b(-0.26, 0.02, -0.26, 0.2, 0.02, 0.04, '#c8d0dc').mesh(voxMat(18, 0.3));
function useTool(dt) {
  const T_ = curTool(), R = G.planet.R; cd -= dt; P.recoil = Math.max(0, P.recoil - dt * 6);
  const firing = actOn();
  const near = nearestNode(Math.min(T_.range + 1.5, 7)); if (near && firing) { const { v } = dirTo(P.u, P.f, near.u); P.f.lerp(v, Math.min(1, dt * 10)).normalize(); P.f = tang(P.u, P.f); }
  const tip = tipPos();
  // 지속형: 광선 · 흡입 · 끌어당김 · 갈아내기 (도구 끝에서 나감)
  if (['beam', 'cone', 'pull', 'grind'].includes(T_.mode)) {
    if (firing) {
      setLoop(T_.mode);
      const tg = T_.mode === 'cone' ? targets(T_.range, T_.arc, 99) : targets(T_.range, T_.arc, 1);
      if (!beamMesh) beamMesh = makeBeam(T_.mode); beamMesh.visible = true;
      const fdir = P.f.clone();
      if (T_.mode === 'cone') { orientCone(beamMesh, tip, fdir, T_.range); for (let i = 0; i < 3; i++) { const p = tip.clone().addScaledVector(fdir, T_.range * (0.5 + rnd() * 0.5)).addScaledVector(rightOf(), (rnd() - 0.5) * T_.range * 0.9).addScaledVector(P.u, (rnd() - 0.3) * 1.2); fx.spark(p, ['#7affd8', '#ffffff'], 1, { dir: tip.clone().sub(p).normalize(), focus: 1, sp: 9, up: 0, g: 0, life: 0.35, size: 0.12 }); } }
      else { const end = tg[0] ? worldOf(tg[0].u, 0.6) : tip.clone().addScaledVector(fdir, T_.range * 0.6); if (T_.mode === 'grind') end.copy(tip).addScaledVector(fdir, 0.25); stretch(beamMesh, tip, end); if (tg[0] || T_.mode === 'grind') { const cols = T_.mode === 'grind' ? ['#ffd25a', '#ff8a3a', '#ffffff'] : T_.mode === 'pull' ? ['#ff9aff', '#ffffff'] : ['#ff4a6a', '#ffb0c0', '#ffffff']; if (rnd() < 0.7) fx.spark(end, cols, T_.mode === 'grind' ? 4 : 2, { sp: T_.mode === 'grind' ? 8 : 4, up: 2, dir: P.f.clone().negate(), focus: 0.4, life: 0.35, size: 0.1 }); if (rnd() < 0.12) fx.flash(end, cols[0], 6, 0.12); } }
      if (cd <= 0) { cd = T_.cd; for (const n of tg) hitNode(n, T_.dmg * dmgMul(), T_.mode, tip); }
      if (T_.mode === 'cone' || T_.mode === 'pull') pullPickups(T_.range + 2);
    } else { if (beamMesh) beamMesh.visible = false; setLoop(null); }
    return;
  }
  setLoop(null);
  // 드론 (자동)
  if (T_.mode === 'drone') {
    while (droneObjs.length < 2) { const m = droneMesh(false); m.position.copy(worldOf(P.u, 2)); scene.add(m); droneObjs.push({ m, a: droneObjs.length * Math.PI, cd: 0, tgt: null, f: P.f.clone() }); }
    droneObjs.forEach((d, i) => {
      d.a += dt * 1.6; d.cd -= dt; const t = d.tgt && d.tgt.alive && !d.tgt.dying ? d.tgt : (d.tgt = targets(T_.range, 360, 2)[i % 2] || targets(T_.range, 360, 1)[0]);
      const home = worldOf(P.u, 2.2).addScaledVector(P.f.clone().applyAxisAngle(P.u, d.a), 1.3), want = t ? worldOf(t.u, 1.8) : home;
      const prev = d.m.position.clone(); d.m.position.lerp(want, Math.min(1, dt * 4)); const mv = d.m.position.clone().sub(prev); if (mv.lengthSq() > 1e-6) d.f.lerp(mv.normalize(), 0.2); orientAt(d.m, d.m.position, d.f); d.m.rotateY(Math.sin(T * 3 + i) * 0.2);
      if (t && d.cd <= 0 && d.m.position.distanceTo(worldOf(t.u, 1.8)) < 1.2) { d.cd = T_.cd * 2; hitNode(t, T_.dmg * dmgMul(), 'drone', d.m.position); bolt(d.m.position, worldOf(t.u, 0.5), '#7af0ff', 0.05, 0.12, 0.15, 3); sfx('drone'); }
    });
    return;
  }
  // 설치형 구슬
  if (T_.mode === 'place') {
    if (firing && cd <= 0 && (!orbObj || orbObj.life < 5.5)) { cd = 1; startAnim('throw', 0.35); if (orbObj) scene.remove(orbObj.m); const m = new VK(); fillEll(m, 0, 0, 0, 0.3, 0.3, 0.3, 0.08, (i, j) => (j > 1 ? '#c8a8ff' : '#5a3aa8')); for (let i = 0; i < 8; i++) m.b(Math.cos(i * 0.785) * 0.48, 0, Math.sin(i * 0.785) * 0.48, 0.08, 0.04, 0.08, '#e8d8ff'); const mm = m.mesh(voxMat(18, 0.5)); scene.add(mm); orbObj = { m: mm, u: moveOn(P.u, P.f, 1.6, R), life: 7, cd: 0 }; sfx('place'); groundRing(orbObj.u, 0.2, T_.range, '#c8a8ff', 0.6); }
    if (orbObj) { orbObj.life -= dt; orbObj.cd -= dt; orient(orbObj.m, orbObj.u, P.f, gR(orbObj.u) + 0.7 + Math.sin(T * 4) * 0.1); orbObj.m.rotateY(T * 3); if (orbObj.cd <= 0) { orbObj.cd = T_.cd; const tg = targets(T_.range, 360, 99, orbObj.u); for (const n of tg) { hitNode(n, T_.dmg * dmgMul(), 'place', orbObj.m.position); if (rnd() < 0.3) bolt(orbObj.m.position, worldOf(n.u, 0.5), '#c8a8ff', 0.04, 0.1, 0.2, 3); } fx.spark(orbObj.m.position, ['#c8a8ff', '#ffffff'], 3, { sp: 3, up: 0.5, g: 0, life: 0.5 }); } if (orbObj.life <= 0) { fx.spark(orbObj.m.position, ['#c8a8ff', '#ffffff'], 20, { sp: 5 }); scene.remove(orbObj.m); orbObj = null; } }
    return;
  }
  if (!firing || cd > 0) return;
  cd = T_.cd; const mul = dmgMul(), right = rightOf(), up = P.u.clone();
  switch (T_.mode) {
    case 'melee': case 'combo': {
      const wide = T_.arc >= 120, dur = Math.min(0.42, T_.cd * 0.9); comboN = T_.mode === 'combo' ? (comboN + 1) % 3 : 0; P.sweep = comboN % 2 ? -1 : 1;
      startAnim(wide ? 'sweep' : 'swing', dur); sfx(wide ? 'heavy' : 'swing');
      later(dur * 0.42, () => {
        if (!G.planet || mode !== 'planet') return;
        const sh = worldOf(P.u, 1.0).addScaledVector(rightOf(), wide ? 0 : 0.3), f = P.f.clone(), r = rightOf(), u = P.u.clone(), col = T_.mode === 'combo' ? '#5affb8' : '#ffffff';
        if (wide) { const a = Math.min(T_.arc, 200) / 57.3 / 2; slash(sh, f, r.clone().multiplyScalar(P.sweep), a, -a, 0.5, T_.range * 0.95, col, 0.24); }
        else slash(sh, f, u, 1.7, -0.6, 0.35, 1.35, col, 0.22);
        const tg = targets(T_.range, T_.arc, T_.n); for (const n of tg) hitNode(n, T_.dmg * mul, T_.mode, tipPos());
      });
      if (T_.mode === 'combo' && comboN === 0) cd = T_.cd * 2;
      break; }
    case 'slam': { startAnim('slam', 0.8); sfx('heavy'); later(0.42, () => { if (!G.planet || mode !== 'planet') return; const c = moveOn(P.u, P.f, 1.0, R), pos = worldOf(c, 0.1); for (const n of targets(T_.range, 360, 99)) hitNode(n, T_.dmg * mul, 'slam', pos); groundRing(c, 0.3, T_.range * 1.1, '#ffb84a', 0.45); groundRing(c, 0.2, T_.range * 0.6, '#ffffff', 0.3); fx.debris(pos, [shade(G.planet.info.biome.g[0], -0.1), G.planet.info.biome.g[1], '#ffffff'], 26, { sp: 5, up: 6 }); fx.puff(pos, shade(G.planet.info.biome.g[1], 0.2), 10, { sp: 3, up: 0.6, size: 1.1 }); fx.flash(pos, '#ffb84a', 14, 0.2); fx.shake(0.35, 0.3); sfx('slam'); G.stop = 0.06; }); break; }
    case 'line': { startAnim('crack', 0.35); sfx('whip'); later(0.14, () => { if (!G.planet || mode !== 'planet') return; const tg = targets(T_.range, T_.arc, 99); for (const n of tg) hitNode(n, T_.dmg * mul, 'line', tipPos()); const a = tipPos(), b = worldOf(moveOn(P.u, P.f, T_.range, R), 0.8); bolt(a, b, '#c8a8ff', 0.09, 0.2, 0.25, 9); fx.spark(b, ['#c8a8ff', '#7af0ff'], 10, { sp: 4 }); }); break; }
    case 'pulse': { startAnim('aim', 0.3); P.recoil = 1; pulses.push({ u: P.u.clone(), r: 0, max: T_.range, dmg: T_.dmg * mul, hit: new Set() }); groundRing(P.u, 0.3, T_.range, '#c8a8ff', 0.5); fx.ring(tip, P.f, 0.1, 1.2, '#ffffff', 0.25); sfx('sonic'); break; }
    case 'chain': { startAnim('aim', 0.25); P.recoil = 1; let from = P.u, f = P.f, a = tip.clone(); const hit = new Set(); for (let i = 0; i < T_.n; i++) { const c = targets(i ? 4 : T_.range, i ? 360 : T_.arc, 99, from, f).find((n) => !hit.has(n)); if (!c) break; hit.add(c); const b = worldOf(c.u, 0.7); bolt(a, b, '#ffe85a', 0.08, 0.2, 0.45, 6); fx.flash(b, '#ffe85a', 8, 0.15); hitNode(c, T_.dmg * mul, 'chain', a); a = b; from = c.u; } sfx('zap'); break; }
    case 'proj': case 'pierce': case 'hook': startAnim('aim', 0.25); P.recoil = 1; shoot(T_, mul, tip); break;
    case 'boomer': case 'bomb': case 'twister': startAnim('throw', 0.38); sfx('throw'); later(0.15, () => { if (G.planet && mode === 'planet') shoot(T_, mul, tipPos()); }); break;
  }
}
function makeBeam(m) {
  if (m === 'cone') { const g = new THREE.ConeGeometry(1, 1, 20, 1, true); g.translate(0, -0.5, 0); g.rotateX(-Math.PI / 2); const mesh = new THREE.Mesh(g, ADD('#7affd8', 0.18)); scene.add(mesh); return mesh; }
  const col = m === 'pull' ? '#ff9aff' : m === 'grind' ? '#ffb84a' : '#ff4a6a', grp = new THREE.Group();
  for (const [c, w, a] of [[col, 1, 0.55], ['#ffffff', 0.35, 0.95]]) { const g = new THREE.BoxGeometry(w, w, 1); g.translate(0, 0, 0.5); grp.add(new THREE.Mesh(g, ADD(c, a))); }
  scene.add(grp); return grp;
}
function stretch(mesh, a, b) { mesh.position.copy(a); mesh.lookAt(b); const L = a.distanceTo(b); const w = 0.12 + Math.sin(T * 40) * 0.03; mesh.scale.set(w, w, L); }
function orientCone(mesh, a, f, range) { mesh.position.copy(a); mesh.lookAt(a.clone().add(f)); const w = Math.tan(35 / 57.3) * range; mesh.scale.set(w, w * 0.7, range); mesh.material.opacity = 0.12 + Math.sin(T * 20) * 0.04; }
// 투사체 (도구 끝에서 출발해 표면을 따라 날아감)
let projs = [], pulses = [];
function projMesh(T_) {
  const k = new VK();
  switch (T_.id) {
    case 'net': for (let i = -2; i <= 2; i++) { k.b(i * 0.12, 0, 0, 0.02, 0.02, 0.5, '#ffffff'); k.b(0, 0, i * 0.12, 0.5, 0.02, 0.02, '#ffffff'); } for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) k.b(x * 0.26, 0, z * 0.26, 0.08, 0.08, 0.08, '#ffb84a'); return k.mesh(voxMat(18));
    case 'plasma': fillEll(k, 0, 0, 0, 0.16, 0.16, 0.22, 0.06, () => '#7affc8'); return k.mesh(voxMat(18, 0.9));
    case 'icicle': for (let i = 0; i < 6; i++) k.b(0, 0, 0.3 - i * 0.1, 0.06 + i * 0.025, 0.06 + i * 0.025, 0.1, i % 2 ? '#bfefff' : '#ffffff'); return k.mesh(voxMat(18, 0.4));
    case 'hook': for (let i = 0; i < 5; i++) { const an = i / 4 * Math.PI; k.b(Math.cos(an) * 0.14, 0, Math.sin(an) * 0.14 - 0.05, 0.06, 0.06, 0.06, '#c8d0dc'); } k.b(0, 0, -0.15, 0.05, 0.05, 0.25, '#9aa4b0'); return k.mesh(voxMat(18));
    case 'twister': { for (let j = 0; j < 9; j++) for (let a = 0; a < 8; a++) { const an = a / 8 * Math.PI * 2 + j * 0.5, r = 0.2 + j * 0.08; k.b(Math.cos(an) * r, j * 0.22, Math.sin(an) * r, 0.1, 0.1, 0.1, j % 2 ? '#e8f8ff' : '#a8e0f0'); } return k.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.8 })); }
    default: return toolModel(T_.id);
  }
}
function shoot(T_, mul, from) {
  const m = projMesh(T_); scene.add(m);
  const u = from.clone().normalize(), h0 = from.length() - gR(u);
  projs.push({ T: T_, u: u.clone(), d: tang(u, P.f), m, dist: 0, back: false, hit: new Set(), dmg: T_.dmg * mul, h: h0, hT: T_.mode === 'bomb' ? 1.2 : T_.mode === 'twister' ? 0 : 0.9, life: 4 });
  sfx({ net: 'net', plasma: 'pew', icicle: 'pew', hook: 'hook' }[T_.id] || 'throw');
  fx.spark(from, T_.id === 'plasma' ? ['#7affc8', '#ffffff'] : ['#ffffff'], 6, { dir: P.f, focus: 0.8, sp: 5, up: 0.5, g: 0, life: 0.2 });
}
function stepProjs(dt) {
  const R = G.planet.R;
  for (let i = projs.length - 1; i >= 0; i--) {
    const p = projs[i], T_ = p.T, sp = (T_.speed || 16) * dt; p.life -= dt;
    if (p.back) { const { v } = dirTo(p.u, p.d, P.u); p.d = v; }
    p.u = moveOn(p.u, p.d, sp, R); p.d = tang(p.u, p.d); p.dist += sp; p.h += (p.hT - p.h) * Math.min(1, dt * 5);
    const arcH = T_.mode === 'bomb' ? Math.sin(Math.min(1, p.dist / T_.range) * Math.PI) * 2.2 : 0;
    orient(p.m, p.u, p.d, gR(p.u) + p.h + arcH);
    if (T_.mode === 'boomer') p.m.rotateY(T * 22); else if (T_.mode === 'twister') p.m.rotateY(T * 9); else if (T_.mode === 'bomb') p.m.rotateX(T * 8);
    if (T_.id === 'plasma') fx.spark(p.m.position, ['#7affc8'], 1, { sp: 0.3, up: 0, g: 0, life: 0.25, size: 0.16 });
    if (T_.mode === 'pierce' && rnd() < 0.5) fx.spark(p.m.position, ['#bfefff'], 1, { sp: 0.3, up: 0, g: 0, life: 0.3, size: 0.1 });
    if (T_.mode === 'twister' && rnd() < 0.6) fx.puff(worldOf(p.u, 0.2), '#e8f8ff', 1, { sp: 2, up: 1.5, size: 0.7, life: 0.6 });
    if (T_.mode === 'hook' && !p.line) { p.line = makeBeam('pull'); p.line.children.forEach((c) => c.material.color.set('#c8d0dc')); }
    if (p.line) stretch(p.line, tipPos(), p.m.position);
    let done = p.life <= 0 || (!p.back && p.dist > T_.range);
    if (T_.mode === 'bomb') { if (p.dist >= T_.range * 0.9 || targets(0.6, 360, 1, p.u)[0]) { const pos = worldOf(p.u, 0.3); for (const n of targets(2.4, 360, 99, p.u)) hitNode(n, p.dmg, 'bomb', pos); explode(pos, p.u, 2.4, '#ffb84a'); done = true; } }
    else if (T_.mode === 'twister') { if (Math.floor(p.dist * 2) !== Math.floor((p.dist - sp) * 2)) for (const n of targets(1.4, 360, 99, p.u)) hitNode(n, p.dmg, 'twister', p.m.position); }
    else for (const n of targets(0.7, 360, 99, p.u)) { if (p.hit.has(n)) continue; p.hit.add(n); hitNode(n, p.dmg, T_.mode, p.m.position); if (T_.mode === 'hook') n.pull = 1; if (T_.mode === 'proj' || T_.mode === 'hook') { done = true; break; } }
    if (T_.mode === 'boomer' && !p.back && p.dist > T_.range) { p.back = true; p.hit.clear(); done = false; }
    if (p.back && surfDist(p.u, P.u, R) < 0.8) done = true;
    if (done) { if (T_.id === 'net') fx.spark(p.m.position, ['#ffffff'], 8, { sp: 3 }); scene.remove(p.m); if (p.line) scene.remove(p.line); projs.splice(i, 1); }
  }
  for (let i = pulses.length - 1; i >= 0; i--) { const q = pulses[i]; q.r += dt * 9; for (const n of targets(q.r, 360, 99, q.u)) if (!q.hit.has(n)) { q.hit.add(n); hitNode(n, q.dmg, 'pulse', worldOf(q.u, 1)); } if (q.r >= q.max) pulses.splice(i, 1); }
}
function explode(pos, u, r, col) { groundRing(u, 0.3, r * 1.2, col, 0.4); fx.flash(pos, col, 22, 0.3); fx.spark(pos, [col, '#ff5a2a', '#ffffff'], 40, { sp: 9, up: 4, life: 0.6, size: 0.22 }); fx.puff(pos, '#5a5a5a', 14, { sp: 3, up: 1.6, size: 1.3, life: 1.6 }); fx.debris(pos, [shade(G.planet.info.biome.g[0], -0.1), '#3a3a3a', '#ffb84a'], 24, { sp: 6, up: 6 }); fx.shake(0.4, 0.35); sfx('boom'); G.stop = 0.05; }

// ================================================================= 자원 반응 (방식마다 다른 효과·소리)
function hitNode(n, dmg, how, from) {
  if (!n.alive || n.dying) return;
  n.hp -= dmg; n.shake = 0.22; n.flee = 2.5;
  const c = worldOf(n.u, 0.6), pos = from ? c.clone().lerp(from, 0.35) : c, dir = from ? from.clone().sub(c).normalize() : P.u.clone(), col2 = shade(n.col, 0.25), B = G.planet.info.biome;
  switch (n.kind) {
    case 'mine': fx.spark(pos, ['#ffd25a', '#ffffff', '#ff9a3a'], 6, { dir, focus: 0.5, sp: 7, up: 2, life: 0.35, size: 0.09 }); fx.debris(pos, ['#8a8a96', '#a0a0ac', n.col], 3, { dir, sp: 3, up: 3, size: 0.07 }); fx.puff(pos, '#b8b0a8', 1, { size: 0.5, life: 0.6 }); break;
    case 'crystal': fx.spark(pos, [n.col, col2, '#ffffff'], 8, { dir, focus: 0.3, sp: 6, up: 3, life: 0.5, size: 0.12 }); fx.debris(pos, [n.col, col2], 3, { sp: 3, up: 4, size: 0.08 }); break;
    case 'chop': fx.debris(pos, ['#c8a070', '#8a5a3a', '#e8c890'], 5, { dir, sp: 4, up: 3, size: 0.07 }); fx.debris(worldOf(n.u, 1.6), [n.col, shade(n.col, -0.15)], 2, { sp: 1.5, up: 0.5, size: 0.08, life: 2 }); break;
    case 'pick': case 'pluck': fx.debris(pos, ['#5aa84a', '#7ac85a', n.col], 3, { sp: 2.5, up: 3, size: 0.07 }); fx.puff(pos, '#c8f0a8', 1, { size: 0.4 }); break;
    case 'catch': fx.spark(pos, ['#ffffff', '#ffe85a'], 6, { sp: 4, up: 3, life: 0.5, size: 0.1 }); break;
    case 'scoop': fx.spark(pos, [n.col, col2], 7, { sp: 3, up: 4, g: 12, life: 0.6, size: 0.12 }); break;
    case 'suck': fx.puff(c, n.col, 2, { sp: 1, up: 0.5, size: 0.6 }); for (let i = 0; i < 3; i++) fx.spark(c.clone().add(new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5)), [n.col, '#ffffff'], 1, { dir: tipPos().sub(c).normalize(), focus: 1, sp: 8, up: 0, g: 0, life: 0.3 }); break;
    case 'melt': fx.puff(pos, '#ffffff', 2, { sp: 0.8, up: 1.5, size: 0.7, life: 1 }); fx.spark(pos, ['#bfefff', '#ffffff'], 3, { sp: 2, up: 2, g: 10, life: 0.4 }); break;
    case 'orb': fx.spark(pos, [n.col, '#ffffff'], 6, { sp: 3, up: 1, g: 0, life: 0.6, size: 0.14 }); break;
    case 'dig': fx.debris(pos, ['#8a6a4a', '#a88a6a', shade(B.g[0], -0.2)], 5, { sp: 3, up: 4, size: 0.08 }); fx.puff(pos, '#a88a6a', 2, { sp: 1.5, up: 0.6, size: 0.7 }); break;
    case 'charge': fx.spark(pos, ['#ffe85a', '#ffffff', n.col], 8, { sp: 8, up: 1, g: 0, life: 0.18, size: 0.07 }); if (rnd() < 0.3) bolt(c, c.clone().add(new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(1.6)), '#ffe85a', 0.04, 0.1, 0.3, 3); break;
  }
  if (rnd() < (how === 'beam' || how === 'cone' || how === 'pull' || how === 'grind' || how === 'place' ? 0.35 : 1)) sfx(n.kind, { pitch: 0.9 + rnd() * 0.2 });
  if (n.hp <= 0) killNode(n);
}
function killNode(n) {
  n.dying = 0.75; sfx('break', { pitch: 0.8 + rnd() * 0.3 }); const pos = worldOf(n.u, 0.7), cols = [n.col, shade(n.col, 0.25), shade(n.col, -0.2), '#ffffff'];
  fx.debris(pos, cols, n.kind === 'crystal' || n.kind === 'mine' ? 34 : 22, { sp: 5, up: 6, size: n.kind === 'crystal' ? 0.11 : 0.09 });
  fx.spark(pos, cols, 24, { sp: 7, up: 4, life: 0.7, size: 0.16 });
  fx.puff(pos, n.kind === 'melt' ? '#ffffff' : shade(G.planet.info.biome.g[1], 0.15), 8, { sp: 2.2, up: 0.8, size: 1, life: 1.2 });
  groundRing(n.u, 0.3, 2.2, n.col, 0.4, 0.6); fx.flash(pos, n.col, 10, 0.2); fx.shake(0.12, 0.15); G.stop = Math.max(G.stop, 0.045);
  if (n.rar >= 3) { pillar(worldOf(n.u, 0), n.u, RARITY[n.rar].col, 12, 2); sfx('rare'); fx.spark(pos, [RARITY[n.rar].col, '#ffffff'], 40, { sp: 4, up: 8, life: 1.2, size: 0.2, g: 2 }); }
  if (n.kind === 'catch') { const b = new THREE.Mesh(new THREE.SphereGeometry(0.75, 16, 12), new THREE.MeshPhongMaterial({ color: '#cfefff', transparent: true, opacity: 0.4, shininess: 100 })); b.position.y = 0.6; n.g.add(b); n.bubble = b; }
}
function stepNodes(dt) {
  const R = G.planet.R;
  for (const n of G.planet.nodes) {
    if (!n.alive) continue; n.t += dt;
    const m = n.model;
    if (n.g.userData.ring) n.g.userData.ring.material.opacity = 0.35 + Math.sin(n.t * 3) * 0.2;
    if (n.dying !== undefined && n.dying !== null && n.dying > 0) {
      n.dying -= dt; const k = 1 - n.dying / 0.75;
      switch (n.kind) {
        case 'chop': m.rotation.z = -ease(k) * 1.5; if (k > 0.9 && !n.thud) { n.thud = 1; fx.puff(worldOf(moveOn(n.u, tang(n.u, V().crossVectors(n.u, new THREE.Vector3(0, 0, 1))), 1.2, R), 0.2), '#c8b8a0', 6, { sp: 2, size: 0.9 }); sfx('dig'); } break;
        case 'crystal': case 'mine': m.scale.setScalar(Math.max(0.01, 1 - k)); break;
        case 'catch': orient(n.g, n.u, P.f, gR(n.u) + k * 1.5); m.rotation.y += dt * 10; break;
        case 'scoop': m.scale.set(1 - k, 1, 1 - k); break;
        case 'suck': case 'melt': m.scale.setScalar(Math.max(0.01, 1 - k)); break;
        case 'orb': n.g.position.lerp(worldOf(P.u, 1.2), k * 0.3); m.scale.setScalar(1 - k * 0.8); break;
        case 'dig': m.position.y = k * 0.8; m.rotation.x = k * 2; break;
        case 'pluck': m.scale.y = 1 + k * 0.6; m.position.y = k * 0.9; break;
        default: m.scale.setScalar(Math.max(0.01, 1 - k));
      }
      if (n.dying <= 0) { n.alive = false; n.dying = null; n.g.visible = false; spawnPickups(n); }
      continue;
    }
    if (n.shake > 0) { n.shake -= dt; m.rotation.z = Math.sin(T * 50) * 0.08 * (n.shake / 0.22); m.position.x = Math.sin(T * 60) * 0.04; } else { m.rotation.z *= 0.8; m.position.x = 0; }
    if (n.kind === 'orb') m.position.y = Math.sin(n.t * 2) * 0.2;
    if (n.kind === 'suck' && rnd() < dt * 2) fx.puff(worldOf(n.u, 0.7), n.col, 1, { sp: 0.3, up: 1, size: 0.5, a: 0.3, life: 1.6 });
    if (n.kind === 'charge' && rnd() < dt * 3) fx.spark(worldOf(n.u, 0.4 + rnd() * 1.2), ['#ffffff', n.col], 2, { sp: 2, up: 0, g: 0, life: 0.2, size: 0.06 });
    if (n.kind === 'catch') {
      n.flee = Math.max(0, (n.flee || 0) - dt);
      let d;
      if (n.flee > 0) d = dirTo(n.u, P.f, P.u).v.negate();
      else { n.wander += (rnd() - 0.5) * dt * 2; const t1 = tang(n.u, new THREE.Vector3(1, 0.1, 0)), t2 = V().crossVectors(n.u, t1); d = t1.multiplyScalar(Math.cos(n.wander)).addScaledVector(t2, Math.sin(n.wander)); }
      const sp = n.spd * (n.flee > 0 ? 1.15 : 0.35) * slowK * dt;
      if (n.pull) { d = dirTo(n.u, P.f, P.u).v; n.pull -= dt * 2; }
      const nu = moveOn(n.u, d, sp, R), cliff = !n.fly && Math.abs(G.planet.gAt(nu) - G.planet.gAt(n.u)) > 0.8;
      if (!cliff && !G.planet.solids.some((s) => surfDist(s.u, nu, R) < s.r + 0.3) && nu.dot(G.planet.landing) < 0.995) n.u.copy(nu); else n.wander += 2;
      orient(n.g, n.u, tang(n.u, d), gR(n.u) + (n.fly ? n.fly + Math.sin(n.t * 3) * 0.2 : Math.abs(Math.sin(n.t * 8)) * 0.08 * n.spd));
    } else if (n.pull > 0) { const { v } = dirTo(n.u, P.f, P.u); const nu = moveOn(n.u, v, dt * 6, R); if (surfDist(nu, P.u, R) > 1.4) n.u.copy(nu); n.pull -= dt * 2; placeObj(n.g, n.u, gR(n.u), n.yaw); }
  }
}
// 조각
let pickups = [], combo = 0, comboT = 0;
function clearPickups() { for (const p of pickups) scene.remove(p.m); pickups = []; }
const PICK_GEO = new Map();
function spawnPickups(n) {
  const info = G.planet.info; let units = n.units * shipMul(S.ship) * (1 + bon('yield') / 100);
  if (rnd() * 100 < petAb('double')) { units *= 2; floatText(icon('double') + '두 배!', worldOf(n.u, 2), '#ffd84a'); }
  if (rnd() * 100 < petAb('lucky') + bon('luck')) units *= 1.5;
  units = Math.max(1, Math.round(units));
  const valPer = 3 * RARITY[n.rar].mul * (1 + info.n * 0.05) * (1 + info.hz.length * 0.3) * (1 + petAb('coin') / 100) * (1 + bon('dust') / 100) / Math.max(1, shipMul(S.ship) * 0.5);
  const k = Math.min(8, units);
  if (!PICK_GEO.has(n.col)) PICK_GEO.set(n.col, new VK().b(0, 0, 0, 0.22, 0.22, 0.22, n.col).b(0, 0, 0, 0.26, 0.06, 0.06, '#ffffff').b(0, 0, 0, 0.06, 0.26, 0.06, '#ffffff').geo());
  for (let i = 0; i < k; i++) {
    const m = new THREE.Mesh(PICK_GEO.get(n.col), voxMat(20, 0.5)); scene.add(m);
    const pos = worldOf(n.u, 0.8); m.position.copy(pos); const u0 = Math.floor(units / k) + (i < units % k ? 1 : 0);
    pickups.push({ m, ri: n.ri, units: u0, val: valPer * u0, rar: n.rar, col: n.col, v: new THREE.Vector3((rnd() - 0.5) * 4, (rnd() - 0.5) * 4, (rnd() - 0.5) * 4).addScaledVector(pos.clone().normalize(), 5), t: 0, fly: !!n.auto });
  }
  floatText(`+${fmt(units)}`, worldOf(n.u, 2.2), RARITY[n.rar].col, n.rar >= 2);
  if (!G.planet.nodes.some((q) => q.alive && q !== n)) later(0.9, () => { if (mode === 'planet' && !G.towerBuilt) { ui.banner('모든 자원 채집!', '정복 타워를 지을 수 있어요', icon('tower')); sfx('win2'); } });
}
function pullPickups(r) { const c = worldOf(P.u, 1); for (const p of pickups) if (p.m.position.distanceTo(c) < r) p.fly = true; }
function stepPickups(dt) {
  if (P.dead > 0) return;
  const tgt = worldOf(P.u, 1), mag = 3 + petAb('magnet') + bon('magnet'), cleared = !G.planet.nodes.some((n) => n.alive);
  comboT -= dt; if (comboT <= 0) combo = 0;
  for (let i = pickups.length - 1; i >= 0; i--) {
    const p = pickups[i]; p.t += dt; const up = p.m.position.clone().normalize();
    if (!p.fly) { p.v.addScaledVector(up, -14 * dt); p.m.position.addScaledVector(p.v, dt); const R = gR(up) + 0.2; if (p.m.position.length() < R) { p.m.position.setLength(R); p.v.multiplyScalar(0.3); } if (p.t > 0.5 && p.m.position.distanceTo(tgt) < mag) p.fly = true; if (p.t > 8 || (cleared && p.t > 0.6)) p.fly = true; }
    else { const d = tgt.clone().sub(p.m.position); const L = d.length(); p.m.position.addScaledVector(d.normalize(), Math.min(L, dt * (10 + p.t * 6))); if (rnd() < 0.3) fx.spark(p.m.position, [p.col], 1, { sp: 0.2, up: 0, g: 0, life: 0.25, size: 0.08 }); if (L < 0.5) { collect(p); scene.remove(p.m); pickups.splice(i, 1); continue; } }
    p.m.rotation.y += dt * 5; p.m.rotation.x += dt * 3;
  }
}
function collect(p) {
  G.inv[p.ri] = (G.inv[p.ri] || 0) + p.units;
  const now = Math.round(p.val * 0.25); S.dust += now; G.pend += p.val - now;
  combo++; comboT = 0.6; sfx('pickup', { pitch: 1 + Math.min(10, combo) * 0.05 });
  fx.spark(worldOf(P.u, 1), [p.col, '#ffffff'], 3, { sp: 2, up: 1.5, life: 0.3, size: 0.08 });
}
function floatText(html, pos, col, big) { const v = pos.clone().project(camera); if (v.z > 1) return; ui.float(html, (v.x * 0.5 + 0.5) * innerWidth, (-v.y * 0.5 + 0.5) * innerHeight, col, big); }

// ================================================================= 유다이 (쓰러지면 모은 것을 떨어뜨림)
function bagModel() {
  const k = new VK(); fillEll(k, 0, 0.32, 0, 0.3, 0.3, 0.26, 0.07, (i, j) => (j > 2 ? '#c84a5a' : '#8a2a3a')); k.u(0, 0.6, 0, 0.16, 0.12, 0.16, '#5a1a2a').b(0, 0.74, 0, 0.26, 0.05, 0.05, '#ffd25a').b(0, 0.3, 0.27, 0.12, 0.12, 0.02, '#ffd25a');
  const g = new THREE.Group(); g.add(k.mesh(voxMat(18, 0.25)));
  const cg = new THREE.CylinderGeometry(0.25, 0.5, 14, 12, 1, true); cg.translate(0, 7, 0); const beam = new THREE.Mesh(cg, ADD('#ff4a6a', 0.35)); g.add(beam); g.userData.beam = beam;
  const L = new THREE.PointLight('#ff4a6a', 4, 6, 1.5); L.position.y = 1; g.add(L); return g;
}
function dropBag(u, inv, pend) { const m = bagModel(); placeObj(m, u, gR(u), 0); scene.add(m); G.bag = { u: u.clone(), inv: inv.slice(), pend, m }; }
function die() {
  if (P.dead > 0) return;
  P.dead = 4.6; G.hp = 0; setLoop(null); if (beamMesh) beamMesh.visible = false;
  sfx('died'); snd.music('died'); fx.shake(0.5, 0.5); G.stop = 0.25;
  fx.spark(worldOf(P.u, 1), ['#ff4a6a', '#ffffff'], 30, { sp: 4, up: 2, life: 1 });
  let msg = '';
  if (G.bag) { const lost = G.bag.inv.reduce((a, b) => a + b, 0); fx.puff(G.bag.m.position, '#3a1a2a', 20, { sp: 2, up: 2, size: 1.4, life: 2 }); scene.remove(G.bag.m); G.bag = null; msg += `<span class="lost">${icon('skull')}회수하지 못한 잔해 ${fmt(lost)}개가 영영 사라졌어요…</span>`; }
  const total = G.inv.reduce((a, b) => a + b, 0);
  if (total > 0 || G.pend > 0) { dropBag(P.u.clone(), G.inv, G.pend); msg += `<span>${icon('bag')}모은 자원 ${fmt(total)}개가 쓰러진 자리에 떨어졌어요.<br>다시 쓰러지기 전에 되찾으세요!</span>`; G.inv = G.inv.map(() => 0); G.pend = 0; }
  else msg += '<span>잃은 것은 없어요.</span>';
  ui.died(true, msg); save();
}
function respawn() {
  const R = G.planet.R; ui.died(false);
  P.u.copy(moveOn(G.planet.landing, new THREE.Vector3(0, 0, 1), 1.6, R)); P.f = tang(P.u, G.planet.landing.clone().negate().add(P.u).normalize()); P.cf = P.f.clone(); P.h = G.planet.gAt(P.u);
  G.hp = G.maxhp; P.knock.set(0, 0, 0); P.inv = 2.5; camPos.copy(worldOf(P.u, 9));
  pillar(worldOf(P.u, 0), P.u, '#7af0ff', 10, 1.2); fx.spark(worldOf(P.u, 1), ['#7af0ff', '#ffffff'], 40, { sp: 5, up: 4 }); sfx('recover'); snd.music(G.planet.info.biome.id);
  if (G.bag) ui.toast(`${icon('bag')} 붉은 빛기둥이 잔해 위치예요. 회수하러 가세요!`, 'warn');
}
function stepBag(dt) {
  if (!G.bag) return; const b = G.bag; b.m.children[0].rotation.y += dt * 1.5; b.m.children[0].position.y = Math.sin(T * 3) * 0.1; b.m.userData.beam.material.opacity = 0.25 + Math.sin(T * 4) * 0.1;
  if (rnd() < dt * 6) fx.spark(worldOf(b.u, 0.5), ['#ff4a6a', '#ffd25a'], 1, { sp: 0.5, up: 2, g: -1, life: 1 });
  if (P.dead <= 0 && surfDist(P.u, b.u, G.planet.R) < 1.5) {
    for (let i = 0; i < G.inv.length; i++) G.inv[i] += b.inv[i] || 0;
    if (G.towerBuilt) S.dust += b.pend; else G.pend += b.pend;
    const total = b.inv.reduce((a, c) => a + c, 0); scene.remove(b.m); G.bag = null;
    sfx('recover'); sfx('success'); fx.spark(worldOf(P.u, 1), ['#ffd25a', '#ffffff', '#ff7a9a'], 50, { sp: 6, up: 4, life: 0.9 }); groundRing(P.u, 0.2, 3, '#ffd25a', 0.5);
    ui.toast(`${icon('bag')} 잔해 회수! 자원 ${fmt(total)}개를 되찾았어요`, 'good'); save();
  }
}

// ================================================================= 위험 요소
let slowK = 1;
function hurt(dmg, from) {
  if (P.dead > 0 || P.inv > 0 || mode !== 'planet') return;
  dmg *= 1 - Math.min(0.8, (petAb('shield') + bon('shield')) / 100); G.hp -= dmg; P.inv = 0.5; sfx('hurt');
  const v = $('#vign'); v.classList.remove('hit'); void v.offsetWidth; v.classList.add('hit');
  floatText(`-${Math.round(dmg)}`, worldOf(P.u, 2), '#ff6a6a'); fx.shake(0.25, 0.2); fx.spark(worldOf(P.u, 1), ['#ff6a6a', '#ffffff'], 10, { sp: 4, up: 2, life: 0.4 });
  if (from) { const away = dirTo(P.u, P.f, from).v.negate(); P.knock.copy(away).multiplyScalar(6); }
  if (G.hp <= 0) die();
}
const tele = (u, r, col) => { const m = new THREE.Mesh(new THREE.RingGeometry(r * 0.15, r, 40), ADD(col, 0.35)); placeObj(m, u, G.planet.R + maxG(u, r) + 0.08); m.rotateX(-Math.PI / 2); scene.add(m); return m; };
function nearPlayer(r0, r1) { const t1 = tang(P.u, new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5)); return moveOn(P.u, t1, r0 + rnd() * (r1 - r0), G.planet.R); }
function critterModel(B) {
  const k = new VK(), a = shade(B.r, -0.05), b2 = shade(B.r, 0.15);
  fillEll(k, 0, 0.45, 0, 0.42, 0.34, 0.55, 0.08, (i, j) => (j > 1 ? b2 : a)); for (let i = 0; i < 6; i++) k.b(0, 0.8 + (i % 2) * 0.05, -0.35 + i * 0.13, 0.08, 0.18 + (i % 2) * 0.08, 0.08, '#2a2a2a');
  k.b(0, 0.55, 0.58, 0.46, 0.36, 0.3, b2).b(0, 0.42, 0.74, 0.36, 0.08, 0.06, '#ffffff'); for (const s of [-1, 1]) { k.b(s * 0.13, 0.64, 0.735, 0.1, 0.07, 0.02, '#ff2a2a').b(s * 0.24, 0.84, 0.5, 0.06, 0.24, 0.06, '#e8e0c8', [0, 0, -s * 0.5]); for (let j = 0; j < 2; j++) k.u(s * 0.26, 0, (j ? 0.3 : -0.3), 0.14, 0.2, 0.14, shade(a, -0.15)); }
  return k.mesh(voxMat(14));
}
function setupHazards(info) {
  const R = G.planet.R, r = rng(info.seed * 13 + 7);
  const ru = () => { let u; do { const z = r() * 2 - 1, a = r() * 6.28, s = Math.sqrt(1 - z * z); u = new THREE.Vector3(Math.cos(a) * s, z, Math.sin(a) * s); } while (u.dot(G.planet.landing) > 0.88); return u; };
  for (const id of info.hz) {
    const H = { id, D: HAZARDS[id], t: r() * 3, ev: [], objs: [] };
    const add = (o) => { scene.add(o); H.objs.push(o); return o; };
    H.dispose = () => { for (const o of H.objs) scene.remove(o); for (const e of H.ev) { if (e.m) scene.remove(e.m); if (e.fx) scene.remove(e.fx); } };
    if (['lava', 'gravity', 'efield', 'quicksand', 'gas'].includes(id)) {
      const n = { lava: 7, gravity: 2, efield: 4, quicksand: 6, gas: 3 }[id];
      H.spots = [...Array(n)].map(() => {
        const u = ru(), rad = { lava: 1.5, gravity: 5.5, efield: 2.6, quicksand: 2.2, gas: 2.4 }[id], top = R + maxG(u, rad);
        let m;
        if (id === 'gas') { const k = new VK(); for (let i = 0; i < 5; i++) fillEll(k, (r() - 0.5) * 2, 1 + r() * 0.8, (r() - 0.5) * 2, 0.8 + r() * 0.4, 0.5, 0.8, 0.25, () => (r() < 0.5 ? '#9aff5a' : '#c8ff8a')); m = add(k.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.4, depthWrite: false }))); placeObj(m, u, gR(u)); }
        else { m = add(new THREE.Mesh(new THREE.CircleGeometry(rad, 28), new THREE.MeshBasicMaterial({ color: { lava: '#3a1a10', gravity: '#2a1a4a', efield: '#2a3a5a', quicksand: '#c8a060' }[id], transparent: true, opacity: id === 'quicksand' ? 0.9 : 0.7, depthWrite: false }))); placeObj(m, u, top + 0.06); m.rotateX(-Math.PI / 2); }
        let f2 = null;
        if (id === 'lava') { f2 = add(new VK().u(0, 0, 0, 0.9, 4, 0.9, '#ff7a2a').u(0, 0, 0, 0.5, 4.6, 0.5, '#ffe85a').mesh(voxMat(8, 0.9))); placeObj(f2, u, top); f2.visible = false; }
        if (id === 'efield') { f2 = add(new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, 2.4, 24, 1, true), ADD('#7ad8ff', 0.22))); placeObj(f2, u, top + 1.2); f2.visible = false; }
        if (id === 'gravity') { f2 = add(new THREE.Mesh(new THREE.TorusGeometry(rad * 0.5, 0.06, 6, 40), ADD('#c8a8ff', 0.6))); placeObj(f2, u, top + 0.5); f2.rotateX(-Math.PI / 2); }
        return { u, rad, top, m, fx: f2, ph: r() * 4, drift: tang(u, new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5)) };
      });
    }
    if (id === 'tornado' || id === 'critter') {
      const n = id === 'tornado' ? 2 : 3;
      H.mob = [...Array(n)].map(() => { const u = ru(); let m; if (id === 'tornado') { const k = new VK(); for (let j = 0; j < 14; j++) for (let a = 0; a < 10; a++) { const an = a / 10 * 6.28 + j * 0.4, rr = 0.3 + j * 0.09; k.b(Math.cos(an) * rr, j * 0.25, Math.sin(an) * rr, 0.14, 0.14, 0.14, j % 2 ? '#e0f0f4' : '#a8c8d0'); } m = add(k.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.75 }))); } else m = add(critterModel(info.biome)); return { u, m, d: tang(u, new THREE.Vector3(1, 0, 0)), cd: 0, t: r() * 5 }; });
    }
    if (id === 'tide') { const m = add(new THREE.Mesh(new THREE.TorusGeometry(R + 0.9, 1.1, 8, 120), new THREE.MeshPhongMaterial({ color: '#4ab8ff', transparent: true, opacity: 0.7, shininess: 80 }))); H.axis = new THREE.Vector3(1, 0.3, 0.2).normalize(); H.m = m; H.ang = 0; }
    hazards.push(H);
  }
}
function stepHazards(dt) {
  const R = G.planet.R, slowP = 1 - petAb('slow') / 100, dts = dt * slowP; slowK = slowP;
  let warnFlare = false;
  for (const H of hazards) {
    H.t += dts; const D = H.D;
    switch (H.id) {
      case 'lava': for (const s of H.spots) { const c = (H.t + s.ph) % 4.5; s.m.material.color.set(c > 2.4 && c < 3.2 ? (Math.sin(T * 20) > 0 ? '#ff5a1a' : '#ff8a2a') : '#3a1a10'); const on = c > 3.2 && c < 4.4; if (on && !s.fx.visible && surfDist(P.u, s.u, R) < 14) { sfx('lava'); fx.shake(0.12, 0.3); } s.fx.visible = on; if (on) { s.fx.scale.y = 0.6 + rnd() * 0.5; fx.spark(worldOf(s.u, 1 + rnd() * 3), ['#ffb04a', '#ff5a1a', '#ffe85a'], 2, { sp: 3, up: 6, life: 0.8, size: 0.15 }); if (rnd() < 0.2) fx.puff(worldOf(s.u, 3), '#3a2a2a', 1, { up: 2, size: 1.2, life: 2 }); if (surfDist(P.u, s.u, R) < s.rad) hurt(D.dmg, s.u); } } break;
      case 'quicksand': for (const s of H.spots) { s.m.rotation.z += dt * 0.3; if (surfDist(P.u, s.u, R) < s.rad) { P.slow = Math.min(P.slow, 0.45); if (rnd() < dt * 4) fx.puff(worldOf(P.u, 0.1), '#d8a860', 1, { size: 0.5 }); if (rnd() < dt * 1.5) hurt(D.dmg); } } break;
      case 'gas': for (const s of H.spots) { s.u = moveOn(s.u, s.drift, dts * 0.8, R); s.drift = tang(s.u, s.drift); placeObj(s.m, s.u, gR(s.u)); s.m.rotateY(T * 0.3); if (rnd() < dt * 2) fx.puff(worldOf(s.u, 0.5), '#9aff5a', 1, { sp: 1, up: 0.3, size: 0.9, a: 0.25, life: 2 }); if (surfDist(P.u, s.u, R) < s.rad && rnd() < dt * 2) hurt(D.dmg); } break;
      case 'gravity': for (const s of H.spots) { s.fx.rotateZ(dt * 2); s.fx.scale.setScalar(1 + Math.sin(T * 2) * 0.15); const d = surfDist(P.u, s.u, R); if (rnd() < dt * 10) { const p = worldOf(s.u, 0.5).addScaledVector(tang(s.u, new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5)), s.rad * 0.9); fx.spark(p, ['#c8a8ff', '#7a5aff'], 1, { dir: worldOf(s.u, 0.5).sub(p).normalize(), focus: 1, sp: 4, up: 0, g: 0, life: 0.6 }); } if (d < s.rad) { const { v } = dirTo(P.u, P.f, s.u); P.u.copy(moveOn(P.u, v, dt * (s.rad - d) * 0.6, R)); if (d < 1 && rnd() < dt * 3) hurt(D.dmg, s.u); } } break;
      case 'efield': for (const s of H.spots) { const c = (H.t + s.ph) % 4, on = c > 2.4, pre = c > 1.8; s.fx.visible = on; s.m.material.color.set(on ? '#7ad8ff' : pre ? '#4a6a9a' : '#2a3a5a'); if (on && rnd() < dt * 8) bolt(worldOf(s.u, 0.2).addScaledVector(tang(s.u, new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5)), s.rad * rnd()), worldOf(s.u, 2.4), '#7ad8ff', 0.04, 0.08, 0.4, 4); if (on && surfDist(P.u, s.u, R) < s.rad && rnd() < dt * 4) { hurt(D.dmg); sfx('zap'); } } break;
      case 'tornado': for (const m of H.mob) { const { v } = dirTo(m.u, m.d, P.u); m.d.lerp(v, dts * 0.3).normalize(); m.d = tang(m.u, m.d); m.u = moveOn(m.u, m.d, dts * 2.2, R); orient(m.m, m.u, m.d, gR(m.u)); m.m.rotateY(T * 8); if (rnd() < 0.4) fx.puff(worldOf(m.u, rnd() * 2), shade(G.planet.info.biome.g[1], 0.1), 1, { sp: 3, up: 2, size: 0.6, life: 0.7 }); if (rnd() < 0.3) fx.debris(worldOf(m.u, 0.5), [G.planet.info.biome.g[0]], 1, { sp: 4, up: 4 }); const dd = surfDist(P.u, m.u, R); if (dd < 6 && rnd() < dt * 0.4) sfx('wind'); if (dd < 1.2) hurt(D.dmg, m.u); } break;
      case 'critter': for (const m of H.mob) { m.t += dt; m.cd -= dt; const dist = surfDist(P.u, m.u, R), chase = dist < 8 && P.dead <= 0; const tgt = chase ? dirTo(m.u, m.d, P.u).v : tang(m.u, m.d.clone().applyAxisAngle(m.u, Math.sin(m.t) * 0.05)); m.d.lerp(tgt, dts * 3).normalize(); m.d = tang(m.u, m.d); const nu = moveOn(m.u, m.d, dts * (chase ? 3.4 : 1.2), R); if (Math.abs(G.planet.gAt(nu) - G.planet.gAt(m.u)) < 0.9) m.u = nu; else m.d.applyAxisAngle(m.u, 1); orient(m.m, m.u, m.d, gR(m.u) + Math.abs(Math.sin(m.t * 10)) * 0.12); if (dist < 0.9 && m.cd <= 0) { m.cd = 1.4; hurt(D.dmg, m.u); } } break;
      case 'tide': { H.ang += dts * 0.35; H.m.quaternion.setFromAxisAngle(H.axis, H.ang); const nrm = new THREE.Vector3(0, 0, 1).applyQuaternion(H.m.quaternion); if (rnd() < 0.5) { const t1 = tang(nrm, new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5)); fx.spark(t1.multiplyScalar(R + 1.6), ['#ffffff', '#9ad8ff'], 1, { sp: 2, up: 2, life: 0.6 }); } if (Math.abs(P.u.dot(nrm)) < 0.07) hurt(D.dmg, P.u.clone().addScaledVector(nrm, -Math.sign(P.u.dot(nrm)) * 0.1).normalize()); break; }
      case 'blizzard': case 'acidrain': { const c = H.t % 12, on = c > 7; if (on) { P.slow = Math.min(P.slow, H.id === 'blizzard' ? 0.6 : 0.85); if (rnd() < dt * 1.2) hurt(D.dmg); for (let i = 0; i < 5; i++) fx.spark(worldOf(nearPlayer(0, 7), 6), [H.id === 'blizzard' ? '#ffffff' : '#c8ff5a'], 1, { sp: H.id === 'blizzard' ? 5 : 0.5, up: -6, g: 4, life: 1, size: 0.1, drag: 0 }); if (!H.snd) { H.snd = 1; sfx('wind'); } } else H.snd = 0; if (c > 6.2 && c < 7 && !H.warned) { H.warned = true; ui.toast(`${icon('h_' + H.id)} ${D.name}가 몰아쳐요!`, 'warn'); sfx('warn'); } if (c < 6) H.warned = false; break; }
      case 'meteor': case 'lightning': case 'spikes': case 'icicle': {
        const period = { meteor: 2.6, lightning: 3, spikes: 2.4, icicle: 1.8 }[H.id];
        if (H.t > period && P.dead <= 0) { H.t = 0; const n = H.id === 'spikes' ? 3 : 1; for (let i = 0; i < n; i++) { const pred = moveOn(P.u, P.f, P.spd * 0.9, R); const u = H.id === 'icicle' ? pred : H.id === 'spikes' ? nearPlayer(0.5, 4) : nearPlayer(0, 3.5); const rad = { meteor: 1.8, lightning: 1.3, spikes: 1.2, icicle: 1.0 }[H.id]; H.ev.push({ u, rad, t: 0, del: H.id === 'icicle' ? 1.0 : 1.3, m: tele(u, rad, D.col) }); if (H.id === 'meteor') sfx('meteor'); } }
        for (let i = H.ev.length - 1; i >= 0; i--) {
          const e = H.ev[i]; e.t += dts; const k = Math.min(1, e.t / e.del); e.m.material.opacity = 0.2 + k * 0.55; e.m.scale.setScalar(0.5 + k * 0.5);
          if ((H.id === 'meteor' || H.id === 'icicle') && !e.fx) { const kk = new VK(); if (H.id === 'meteor') fillEll(kk, 0, 0, 0, 0.5, 0.5, 0.5, 0.12, (a, b) => (b > 1 ? '#ff9a3a' : '#5a3a2a')); else for (let j = 0; j < 6; j++) kk.b(0, -j * 0.12, 0, 0.3 - j * 0.04, 0.12, 0.3 - j * 0.04, j % 2 ? '#bfefff' : '#ffffff'); e.fx = kk.mesh(voxMat(12, H.id === 'meteor' ? 0.5 : 0.3)); scene.add(e.fx); }
          if (e.fx && e.t < e.del) { const side = H.id === 'meteor' ? tang(e.u, new THREE.Vector3(1, 0, 0.3)).multiplyScalar((1 - k) * 8) : V(); e.fx.position.copy(worldOf(e.u, 16 * (1 - k))).add(side); e.fx.rotation.x += dt * 5; if (H.id === 'meteor') { fx.spark(e.fx.position, ['#ffb04a', '#ff5a1a', '#ffe85a'], 3, { sp: 1, up: 0, g: 0, life: 0.5, size: 0.3 }); fx.puff(e.fx.position, '#4a3a3a', 1, { sp: 0.2, up: 0, size: 0.8, life: 1 }); } }
          if (e.t >= e.del && !e.done) {
            e.done = true; e.t2 = 0; const pos = worldOf(e.u, 0.2);
            if (H.id === 'lightning') { bolt(worldOf(e.u, 22), pos, '#ffe85a', 0.3, 0.3, 1.4, 10); fx.flash(pos, '#fff8c8', 60, 0.35); fx.shake(0.5, 0.35); sfx('thunder'); const fl = $('#flash'); fl.classList.remove('on'); void fl.offsetWidth; fl.classList.add('on'); }
            else if (H.id === 'meteor') { fx.flash(pos, '#ffb04a', 30, 0.35); fx.debris(pos, ['#5a3a2a', '#ff9a3a', shade(G.planet.info.biome.g[0], -0.2)], 30, { sp: 6, up: 7 }); fx.puff(pos, '#4a3a3a', 14, { sp: 3, up: 1.2, size: 1.4, life: 2 }); groundRing(e.u, 0.3, 3.2, '#ffb04a', 0.45); fx.shake(0.45, 0.35); sfx('boom'); }
            else if (H.id === 'icicle') { fx.debris(pos, ['#bfefff', '#ffffff'], 18, { sp: 4, up: 4 }); fx.spark(pos, ['#ffffff', '#bfefff'], 12, { sp: 5 }); sfx('crystal'); }
            fx.spark(pos, [D.col, '#ffffff'], 18, { sp: 6, up: 5 });
            if (H.id === 'spikes') { const kk = new VK(); for (let q = 0; q < 6; q++) { const x = (rnd() - 0.5) * 1.6, z = (rnd() - 0.5) * 1.6, h = 0.8 + rnd() * 1.2; for (let j = 0; j < 6; j++) kk.b(x, j * h / 6, z, 0.24 - j * 0.035, h / 6, 0.24 - j * 0.035, j > 3 ? '#ffffff' : '#c8a8ff'); } if (e.fx) scene.remove(e.fx); e.fx = kk.mesh(voxMat(14, 0.4)); placeObj(e.fx, e.u, gR(e.u)); scene.add(e.fx); sfx('crystal'); fx.debris(pos, ['#c8a8ff'], 10, { sp: 3, up: 5 }); }
            if (surfDist(P.u, e.u, R) < e.rad + 0.3) hurt(D.dmg, e.u);
            if (H.id !== 'spikes' && e.fx) { scene.remove(e.fx); e.fx = null; }
          }
          if (e.done) { e.t2 += dt; if (e.t2 > 0.6) { scene.remove(e.m); if (e.fx) scene.remove(e.fx); H.ev.splice(i, 1); } }
        }
        break; }
      case 'flare': { const c = H.t % 16; if (c > 11 && c < 14) { warnFlare = true; if (!H.warned) { H.warned = true; ui.toast(`${icon('h_flare')} 태양 플레어! 큰 바위·나무 그늘로 피하세요`, 'warn'); sfx('warn'); } } else H.warned = false; if (c > 14 && c < 15.2) { sun.intensity = 6; const safe = G.planet.solids.some((s) => s.tall && surfDist(s.u, P.u, R) < s.r + 1.3); if (!safe && rnd() < dt * 3) hurt(D.dmg); } else sun.intensity = 2.5; break; }
    }
  }
  $('#flare').classList.toggle('hidden', !warnFlare);
}

// ================================================================= 펫
function stepPet(dt) {
  if (!pet || !petObj) return;
  const R = G.planet.R, fly = petObj.userData.fly; petS.cd -= dt; petS.phase += dt * 8;
  const want = moveOn(P.u, P.f.clone().negate().applyAxisAngle(P.u, 0.7), 1.6, R);
  let target = want, tn = null;
  if (pet.abil === 'auto') { tn = targets(5, 360, 1, P.u)[0]; if (tn) target = tn.u; }
  const d = surfDist(petS.u, target, R);
  if (d > 0.6) { const { v } = dirTo(petS.u, petS.f, target); petS.f.lerp(v, Math.min(1, dt * 6)).normalize(); petS.f = tang(petS.u, petS.f); petS.u = moveOn(petS.u, petS.f, Math.min(d, dt * (4 + d * 1.5)), R); }
  if (tn && surfDist(petS.u, tn.u, R) < 1.4 && petS.cd <= 0) { petS.cd = 0.5; hitNode(tn, petAb('auto') * 0.5, 'pet', petObj.position); }
  orient(petObj, petS.u, petS.f, gR(petS.u) + (fly ? 1.4 + Math.sin(T * 3) * 0.2 : d > 0.6 ? Math.abs(Math.sin(petS.phase)) * 0.15 : 0));
  if (pet.abil === 'heal') G.hp = Math.min(G.maxhp, G.hp + petAb('heal') * dt);
}

// ================================================================= 행성 자동 채집 (2시간 플레이 후 해금)
let autoD = [];
function clearAuto() { for (const d of autoD) scene.remove(d.m); autoD = []; }
function stepAuto(dt) {
  const on = S.autoOn && S.playTime >= AUTO_TIME && !G.towerBuilt && G.planet.nodes.some((n) => n.alive && !n.dying);
  if (!on) { if (autoD.length) clearAuto(); return; }
  const R = G.planet.R, k = 1 + bon('auto') / 100;
  while (autoD.length < 3) { const m = droneMesh(true); scene.add(m); const u = G.planet.landing.clone(); autoD.push({ m, u, f: tang(u, new THREE.Vector3(1, 0, 0)), tgt: null, cd: 0, h: 3 }); }
  for (const d of autoD) {
    d.cd -= dt;
    if (!d.tgt || !d.tgt.alive || d.tgt.dying) { const taken = new Set(autoD.map((x) => x.tgt)); d.tgt = G.planet.nodes.filter((n) => n.alive && !n.dying && !taken.has(n)).sort((a, b) => a.u.distanceTo(d.u) - b.u.distanceTo(d.u))[0] || G.planet.nodes.find((n) => n.alive && !n.dying); }
    if (!d.tgt) continue; const dist = surfDist(d.u, d.tgt.u, R);
    if (dist > 1.1) { const { v } = dirTo(d.u, d.f, d.tgt.u); d.f.lerp(v, Math.min(1, dt * 4)).normalize(); d.f = tang(d.u, d.f); d.u = moveOn(d.u, d.f, Math.min(dist, dt * 6 * k), R); d.f = tang(d.u, d.f); }
    else if (d.cd <= 0) { d.cd = 0.45 / k; d.tgt.auto = 1; hitNode(d.tgt, 7 * k * dmgMul(), 'drone', d.m.position); bolt(d.m.position, worldOf(d.tgt.u, 0.5), '#ffd25a', 0.05, 0.12, 0.2, 3); }
    orient(d.m, d.u, d.f, gR(d.u) + d.h + Math.sin(T * 3 + d.u.x * 9) * 0.15);
  }
}

// ================================================================= 정복 타워 · 우주선
let towerAnim = 0;
function canBuild() { return G.planet && !G.towerBuilt && G.planet.nodes.every((n) => !n.alive) && pickups.length === 0 && P.dead <= 0; }
function buildTower(instant) {
  const cols = G.planet.info.res.map((r) => r[2]);
  tower = towerModel(cols); placeObj(tower, G.planet.landing, gR(G.planet.landing), 0); scene.add(tower);
  if (instant) { for (const l of tower.userData.layers) l.visible = true; spawnShip(true); return; }
  G.towerBuilt = true; towerAnim = 0.01; clearAuto(); P.u.copy(moveOn(G.planet.landing, new THREE.Vector3(0, 0, 1), 4.5, G.planet.R)); P.f = tang(P.u, G.planet.landing.clone().sub(P.u));
  const used = G.inv.reduce((a, b) => a + b, 0); G.inv = G.inv.map(() => 0);
  ui.toast(`${icon('tower')} 자원 ${fmt(used)}개로 정복 타워를 쌓아요!`);
}
function spawnShip(instant) {
  ship = shipModel(undefined, undefined, S.ship); const u = moveOn(G.planet.landing, new THREE.Vector3(0.7, 0, 0.7), 3.6, G.planet.R); ship.userData.u = u; placeObj(ship, u, gR(u) + (instant ? 0 : 20), 0); scene.add(ship); ship.userData.land = instant ? 0 : 1;
  if (!instant) sfx('land');
}
function stepTower(dt) {
  if (towerAnim > 0 && tower) {
    towerAnim += dt; const L = tower.userData.layers, k = Math.floor(towerAnim / 0.32);
    for (let i = 0; i < L.length; i++) { if (i <= k && !L[i].visible) { L[i].visible = true; L[i].scale.setScalar(0.3); sfx('build', { i }); const wp = L[i].getWorldPosition(V()); fx.spark(wp, [G.planet.info.res[i % G.planet.info.res.length][2], '#ffffff', '#7af0ff'], 16, { sp: 5, up: 3, life: 0.6 }); fx.flash(wp, '#7af0ff', 6, 0.15); } if (L[i].visible) L[i].scale.lerp(new THREE.Vector3(1, 1, 1), Math.min(1, dt * 10)); }
    if (k >= L.length + 1) {
      towerAnim = 0; sfx('conquer'); const info = G.planet.info; S.conquered.push({ n: info.n, name: info.name, biome: info.biome.name, hz: info.hz.length });
      const bonus = Math.round(200 * (1 + info.n * 0.3) * (1 + info.hz.length * 0.5) * (1 + bon('dust') / 100)), pay = Math.round(G.pend); S.dust += bonus + pay; G.pend = 0;
      let tix = 3; for (let i = 0; i < 3; i++) if (rnd() * 100 < bon('ticket')) tix++; S.tickets += tix;
      const top = worldOf(G.planet.landing, 6); pillar(worldOf(G.planet.landing, 0), G.planet.landing, '#7af0ff', 30, 3); fx.flash(top, '#7af0ff', 30, 0.8); fx.spark(top, ['#ffd25a', '#7af0ff', '#ffffff', '#ff7ab8'], 120, { sp: 10, up: 6, life: 1.6, size: 0.24, g: 3 }); groundRing(G.planet.landing, 1, 14, '#7af0ff', 1.2); fx.shake(0.3, 0.6);
      ui.banner('행성 정복!', `${info.name} · 정산 +${fmt(pay)} · 보너스 +${fmt(bonus)} · 룰렛 티켓 +${tix}`, icon('flag') + icon('ticket'));
      spawnShip(false); save(); window.BioGoal?.progress?.('cube-galaxy', S.conquered.length);
    }
  }
  if (ship && ship.userData.land > 0) { ship.userData.land = Math.max(0, ship.userData.land - dt * 0.6); placeObj(ship, ship.userData.u, gR(ship.userData.u) + ease(ship.userData.land) * 20, 0); ship.userData.flame.visible = true; ship.userData.flame.scale.y = 1 + rnd() * 0.4; fx.spark(ship.position, ['#ffb84a', '#ff5a2a'], 3, { sp: 2, up: -6, life: 0.4, size: 0.2 }); if (ship.userData.land === 0) { ship.userData.flame.visible = false; fx.puff(ship.position, '#c8c8c8', 20, { sp: 5, up: 0.5, size: 1.4, life: 1.6 }); fx.shake(0.3, 0.3); } }
  else if (ship) ship.userData.flame.visible = false;
}
function doAction() {
  if (mode !== 'planet' || ui.open) return;
  if (canBuild()) { buildTower(false); return; }
  if (ship && ship.userData.land === 0 && surfDist(P.u, ship.userData.u, G.planet.R) < 4.6) launch();
}

// ================================================================= 우주 여행
let flyers = [], choices = null, travel = null, streaks = null;
function launch() {
  mode = 'space'; sfx('launch'); snd.music('space'); $('#hud').classList.add('hidden'); clearToolFx(); clearPickups(); clearAuto();
  player.visible = false; if (petObj) petObj.visible = false; scene.fog = null;
  const n = G.planet.info.n + 1; choices = [0, 1, 2].map((i) => planetInfo(n, (S.seed0 + n * 101 + i * 7777 + Math.floor(rnd() * 1000)) % 1e7));
  travel = { stage: 'lift', t: 0, from: ship.position.clone(), up: ship.userData.u.clone() };
}
function stepSpace(dt) {
  travel.t += dt;
  if (travel.stage === 'lift') {
    const h = travel.t * travel.t * 14; ship.position.copy(travel.from).addScaledVector(travel.up, h); ship.userData.flame.visible = true; ship.userData.flame.scale.y = 1.4 + rnd() * 0.6;
    fx.spark(ship.position, ['#ffb84a', '#ff5a2a', '#ffffff'], 6, { sp: 3, up: -8, life: 0.6, size: 0.3 }); if (travel.t < 1.2) fx.puff(travel.from, '#d8d8d8', 3, { sp: 6, up: 0.4, size: 1.6, life: 1.8 }); fx.shake(0.15 * Math.max(0, 1 - travel.t / 2), 0.1);
    camera.position.copy(travel.from).addScaledVector(travel.up, 10 + h * 0.7).add(new THREE.Vector3(8, 4, 8)); camera.up.copy(travel.up); camera.lookAt(ship.position);
    if (travel.t > 2.4) { travel.stage = 'cruise'; travel.t = 0; scene.remove(planetObjs.G); for (const hz of hazards) hz.dispose(); hazards = []; if (tower) scene.remove(tower); if (G.bag) { scene.remove(G.bag.m); G.bag = null; } scene.remove(ship); setupCruise(); sfx('warp'); }
  } else if (travel.stage === 'cruise') {
    ship.position.set(0, Math.sin(T * 2) * 0.3, 0); ship.rotation.set(-Math.PI / 2 + Math.sin(T) * 0.05, 0, Math.sin(T * 1.3) * 0.1); ship.userData.flame.visible = true;
    fx.spark(new THREE.Vector3(0, 0, 1.2), ['#7af0ff', '#ffffff'], 2, { sp: 1, up: 0, g: 0, dir: new THREE.Vector3(0, 0, 1), focus: 1, life: 0.3, size: 0.25 });
    camera.up.set(0, 1, 0); camera.position.set(Math.sin(T * 0.3) * 3, 3.5, 11); camera.lookAt(0, 0, -6);
    for (const f of flyers) { f.m.position.z += dt * f.v; f.m.rotation.y += dt * 0.4; if (f.m.position.z > 30) { f.m.position.z = -260; f.m.position.x = (rnd() - 0.5) * 120; f.m.position.y = (rnd() - 0.5) * 60; } }
    streaks.position.z = (streaks.position.z + dt * 120) % 200;
    if (travel.t > 1.6 && !travel.shown) { travel.shown = true; ui.choices(choices, (info) => { travel.stage = 'arrive'; travel.t = 0; travel.info = info; arrivePlanet(info); sfx('warp'); }); }
  } else if (travel.stage === 'arrive') {
    const k = Math.min(1, travel.t / 1.6); travel.orb.position.z = -120 + ease(k) * 112; travel.orb.scale.setScalar(0.2 + k * 0.8);
    ship.position.set(0, 0, -k * 4); camera.position.set(0, 3.5, 11); camera.lookAt(0, 0, -10);
    if (k >= 1) { endCruise(); player.visible = true; if (petObj) petObj.visible = true; loadPlanet(travel.info); camPos.copy(worldOf(P.u, 12)); travel = null; sfx('land'); }
  }
  fx.step(dt); stepToolFx(dt);
}
function setupCruise() {
  ship = shipModel(undefined, undefined, S.ship); scene.add(ship); flyers = [];
  for (let i = 0; i < 9; i++) { const b = BIOMES[Math.floor(rnd() * BIOMES.length)], m = new THREE.Mesh(new THREE.IcosahedronGeometry(3 + rnd() * 6, 1), new THREE.MeshLambertMaterial({ color: b.g[0], flatShading: true })); m.position.set((rnd() < 0.5 ? -1 : 1) * (20 + rnd() * 40), (rnd() - 0.5) * 40, -260 * rnd()); scene.add(m); flyers.push({ m, v: 40 + rnd() * 40 }); }
  const N = 400, pos = new Float32Array(N * 6); for (let i = 0; i < N; i++) { const x = (rnd() - 0.5) * 80, y = (rnd() - 0.5) * 50, z = -rnd() * 200; pos.set([x, y, z, x, y, z + 4], i * 6); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); streaks = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#cfe8ff', transparent: true, opacity: 0.6 })); scene.add(streaks);
  scene.remove(space); space = buildSpace(scene, ['#02030c', '#141a3a']); sun.position.set(20, 30, 20); sun.target.position.set(0, 0, 0); fx.ground = () => 0;
}
function arrivePlanet(info) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(info.R, 2), new THREE.MeshLambertMaterial({ color: info.biome.g[0], flatShading: true })); m.position.set(0, -2, -120); scene.add(m); travel.orb = m; flyers.push({ m, v: 0, keep: 1 }); }
function endCruise() { for (const f of flyers) scene.remove(f.m); flyers = []; if (streaks) scene.remove(streaks); streaks = null; if (ship) scene.remove(ship); ship = null; }

// ================================================================= 플레이어 · 카메라
function stepPlayer(dt) {
  const R = G.planet.R, PL = G.planet;
  P.inv = Math.max(0, P.inv - dt); P.slow = 1;
  if (P.dead > 0) { P.dead -= dt; P.spd = 0; if (P.dead <= 0) respawn(); }
  let ix = 0, iy = 0;
  if (!ui.open && P.dead <= 0) { if (keys.has('KeyW') || keys.has('ArrowUp')) iy += 1; if (keys.has('KeyS') || keys.has('ArrowDown')) iy -= 1; if (keys.has('KeyD') || keys.has('ArrowRight')) ix += 1; if (keys.has('KeyA') || keys.has('ArrowLeft')) ix -= 1; if (joy.id !== null) { ix += joy.x; iy -= joy.y; } if (keys.has('KeyQ')) rotCam(dt * 2); if (keys.has('KeyE')) rotCam(-dt * 2); }
  if (PL.wet(P.u)) P.slow = Math.min(P.slow, 0.65);
  const m = Math.min(1, Math.hypot(ix, iy)), right = V().crossVectors(P.cf, P.u);
  const sp = 6 * (1 + (petAb('speed') + bon('speed')) / 100) * P.slow;
  if (m > 0.05) { const d = P.cf.clone().multiplyScalar(iy).addScaledVector(right, ix).normalize(); P.f.lerp(d, Math.min(1, dt * 12)).normalize(); P.f = tang(P.u, P.f); P.spd += (sp * m - P.spd) * Math.min(1, dt * 10); }
  else P.spd += (0 - P.spd) * Math.min(1, dt * 12);
  // 이동 (절벽은 막고 옆으로 미끄러짐)
  let nu = P.u.clone();
  if (P.spd > 0.01) { const h0 = PL.gAt(P.u); for (const a of [0, 0.7, -0.7, 1.3, -1.3]) { const d = P.f.clone().applyAxisAngle(P.u, a), c = moveOn(P.u, d, P.spd * dt * Math.cos(a * 0.6), R); if (PL.gAt(c) - h0 < 0.6) { nu = c; break; } } }
  if (P.knock.lengthSq() > 0.01) { const c = moveOn(nu, tang(nu, P.knock), P.knock.length() * dt, R); if (PL.gAt(c) - PL.gAt(nu) < 0.9) nu = c; P.knock.multiplyScalar(Math.pow(0.02, dt)); }
  const obst = [...PL.solids, ...PL.nodes.filter((n) => n.alive && !n.dying && !n.fly && n.kind !== 'orb').map((n) => ({ u: n.u, r: n.rad }))];
  if (tower) obst.push({ u: PL.landing, r: 1.3 }); if (ship && ship.userData.u) obst.push({ u: ship.userData.u, r: 1.0 });
  for (const o of obst) { const d = surfDist(o.u, nu, R), min = o.r + 0.4; if (d < min) { const { v } = dirTo(o.u, P.f, nu); nu = moveOn(nu, v, min - d, R); } }
  P.u.copy(nu); P.cf = tang(P.u, P.cf); P.f = tang(P.u, P.f);
  P.h += (PL.gAt(P.u) - P.h) * Math.min(1, dt * 14);
  // 발걸음
  const prevPh = P.phase; P.phase += dt * (3 + P.spd * 2.2);
  if (P.spd > 1.5 && Math.floor(prevPh / Math.PI) !== Math.floor(P.phase / Math.PI)) { sfx('step'); const foot = worldOf(P.u, 0.05); if (PL.wet(P.u)) fx.spark(foot.addScaledVector(P.u, 0.3), ['#bfefff', '#ffffff'], 4, { sp: 1.5, up: 3, g: 10, life: 0.4, size: 0.08 }); else fx.puff(foot, shade(PL.info.biome.g[1], 0.15), 1, { sp: 0.6, up: 0.4, size: 0.4, a: 0.35, life: 0.7 }); }
  poseBody(dt);
  orient(player, P.u, P.f, R + P.h);
  if (P.dead > 0) { const k = Math.min(1, (4.6 - P.dead) / 0.6); player.rotateX(ease(k) * 1.45); player.position.addScaledVector(P.u, -k * 0.1); }
  player.visible = P.inv <= 0 || P.dead > 0 || Math.sin(T * 40) > 0;
  player.updateMatrixWorld(true);
}
/** 팔·다리·도구 자세: 도구 끝이 실제 방향(앞)을 향하도록 팔 회전을 상쇄 */
function poseBody(dt) {
  const U = player.userData, T_ = curTool(), walk = Math.sin(P.phase) * Math.min(1, P.spd / 4) * 0.8;
  U.legs[0].rotation.x = walk; U.legs[1].rotation.x = -walk; U.arms[0].rotation.x = -walk * 0.7; U.arms[0].rotation.z = 0.05;
  U.body.position.y = Math.abs(Math.sin(P.phase)) * 0.05 * Math.min(1, P.spd / 4); U.head.rotation.x = 0;
  let a = walk * 0.6, aim = 0.6, z = 0;
  const firing = actOn(), st = STYLE[T_.mode] || 'aim';
  if (P.anim > 0) {
    P.anim -= dt; const k = 1 - Math.max(0, P.anim) / P.animDur;
    if (P.style === 'swing') { if (k < 0.3) { const s = ease(k / 0.3); a = lerp(-0.9, -2.7, s); aim = lerp(0.3, -1.1, s); } else if (k < 0.6) { const s = ease((k - 0.3) / 0.3); a = lerp(-2.7, -0.4, s); aim = lerp(-1.1, 1.0, s); } else { const s = (k - 0.6) / 0.4; a = lerp(-0.4, -0.9, s); aim = lerp(1.0, 0.5, s); } }
    else if (P.style === 'sweep') { a = -1.35; aim = 0.15; z = k < 0.3 ? lerp(0, 1.1, ease(k / 0.3)) * P.sweep : k < 0.6 ? lerp(1.1, -0.9, ease((k - 0.3) / 0.3)) * P.sweep : lerp(-0.9, 0, (k - 0.6) / 0.4) * P.sweep; }
    else if (P.style === 'slam') { if (k < 0.45) { const s = ease(k / 0.45); a = lerp(-0.5, -3.0, s); aim = lerp(0.4, -1.6, s); } else if (k < 0.6) { const s = ease((k - 0.45) / 0.15); a = lerp(-3.0, -0.3, s); aim = lerp(-1.6, 1.3, s); } else { a = -0.3; aim = 1.3; } U.arms[0].rotation.x = a; }
    else if (P.style === 'throw') { if (k < 0.4) { const s = ease(k / 0.4); a = lerp(-0.6, -2.8, s); aim = lerp(0, -0.8, s); } else { const s = ease((k - 0.4) / 0.6); a = lerp(-2.8, -1.1, s); aim = lerp(-0.8, 0.2, s); } }
    else if (P.style === 'crack') { if (k < 0.35) { const s = ease(k / 0.35); a = lerp(-1, -2.6, s); aim = -1; } else { const s = ease((k - 0.35) / 0.65); a = lerp(-2.6, -1.2, s); aim = lerp(-1, 0.1, s); } }
    else { a = -1.5; aim = 0; }
  } else if (firing && st === 'aim') { a = -1.5 - P.recoil * 0.25; aim = -P.recoil * 0.2; U.arms[0].rotation.x = -1.2; U.arms[0].rotation.z = -0.35; }
  if (P.dead > 0) { a = 0.3; aim = 0.6; }
  const ar = U.arms[1]; ar.rotation.x += (a - ar.rotation.x) * Math.min(1, dt * 30); ar.rotation.z += (z - ar.rotation.z) * Math.min(1, dt * 30);
  U.tool.rotation.x = aim - ar.rotation.x; U.tool.rotation.z = -ar.rotation.z * 0.5;
}
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
function stepCamera(dt) {
  const p = player.position.clone(), h = 7.2 * camZoom, back = 7.4 * camZoom;
  const want = p.clone().addScaledVector(P.u, h).addScaledVector(P.cf, -back);
  const gh = G.planet.R + G.planet.gAt(want.clone().normalize()) + 2; if (want.length() < gh) want.setLength(gh);
  camPos.lerp(want, Math.min(1, dt * 6)); camLook.lerp(p.clone().addScaledVector(P.u, 1).addScaledVector(P.cf, 1.5), Math.min(1, dt * 8));
  camera.position.copy(camPos); const sh = fx.shakeOffset(); if (sh) camera.position.add(sh); camera.up.copy(P.u); camera.lookAt(camLook);
  sun.position.copy(p).addScaledVector(P.u, 30).addScaledVector(P.cf, -10).add(new THREE.Vector3(6, 0, 4)); sun.target.position.copy(p);
  rim.position.copy(p).addScaledVector(P.u, 10).addScaledVector(P.cf, 20); rim.target.position.copy(p);
}
function stepScout() {
  const left = G.planet.nodes.filter((n) => n.alive), k = Math.max(petAb('scout'), left.length <= 4 ? left.length : 0);
  const el = $('#scout'); if (mode !== 'planet') { el.innerHTML = ''; return; }
  const R = G.planet.R, list = left.map((n) => ({ u: n.u, d: surfDist(P.u, n.u, R), col: n.col, ic: 'k_' + n.kind })).sort((a, b) => a.d - b.d).slice(0, Math.round(k));
  if (G.bag) list.push({ u: G.bag.u, d: surfDist(P.u, G.bag.u, R), col: '#ff6a7a', ic: 'bag', bag: 1 });
  el.innerHTML = list.map(({ u, d, col, ic, bag }) => { const v = worldOf(u, 1).project(camera); let x = (v.x * 0.5 + 0.5) * innerWidth, y = (-v.y * 0.5 + 0.5) * innerHeight; const off = v.z > 1 || x < 30 || x > innerWidth - 30 || y < 70 || y > innerHeight - 90; if (v.z > 1) { x = innerWidth - x; y = innerHeight - y; } x = clamp(x, 40, innerWidth - 40); y = clamp(y, 90, innerHeight - 110); return off || d > 6 || bag ? `<div class="sc ${bag ? 'bag' : ''}" style="left:${x}px;top:${y}px;--c:${col}">${icon(ic)}<b>${Math.round(d)}m</b></div>` : ''; }).join('');
}

// ================================================================= 메인 루프
let last = performance.now(), hudT = 0, saveT = 0, fpsA = 0, fpsN = 0, fpsT = 0;
function update(dt0) {
  let dt = dt0; if (G.stop > 0) { G.stop -= dt0; dt = dt0 * 0.08; }
  T += dt;
  for (let i = timers.length - 1; i >= 0; i--) { timers[i].t -= dt; if (timers[i].t <= 0) { const f = timers[i].f; timers.splice(i, 1); f(); } }
  if (mode === 'planet') {
    if (!G.paused) { S.playTime += dt0; stepPlayer(dt); if (P.dead <= 0) useTool(dt); else setLoop(null); stepNodes(dt); stepProjs(dt); stepPickups(dt); stepBag(dt); if (!G.towerBuilt) stepHazards(dt); else { $('#flare').classList.add('hidden'); sun.intensity = 2.5; } stepPet(dt); stepTower(dt); stepAuto(dt); }
    fx.step(dt); stepToolFx(dt); if (!window.__camLock) stepCamera(dt0);
    const U = G.planet.G.userData; if (U.atmo) { U.atmo.pts.rotation.y += dt * (U.atmo.kind === 'streak' || U.atmo.kind === 'wind' ? 0.25 : 0.03); U.atmo.pts.rotation.x += dt * 0.01; }
    if (U.clouds) U.clouds.rotation.y += dt * 0.012; if (U.water) U.water.rotation.y += dt * 0.01;
    const near = ship && ship.userData.land === 0 && surfDist(P.u, ship.userData.u, G.planet.R) < 4.6;
    ui.action(canBuild() ? '정복 타워 짓기' : near ? '우주선 탑승' : null, canBuild() ? 'tower' : 'rocket');
    hudT -= dt0; if (hudT <= 0) { hudT = 0.15; BON = G.bonusAll(); ui.hud(); stepScout(); const pe = $('#pend'); pe.innerHTML = G.pend > 0 ? `${icon('dust')}정산 대기 +${fmt(G.pend)}` : ''; pe.classList.toggle('hidden', !(G.pend > 0)); }
    saveT -= dt0; if (saveT <= 0) { saveT = 8; save(); }
  } else if (mode === 'space') stepSpace(dt);
  else { camera.position.set(Math.cos(T * 0.15) * 40, 12, Math.sin(T * 0.15) * 40); camera.up.set(0, 1, 0); camera.lookAt(0, 0, 0); if (planetObjs) planetObjs.G.rotation.y += dt * 0.1; }
}
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000); last = now;
  update(dt); renderer.render(scene, camera);
  fpsA += dt; fpsN++; fpsT += dt; if (fpsT > 2.5 && prefs.q === 'auto') { const f = fpsN / fpsA; fpsA = fpsN = fpsT = 0; if (f < 38 && dpr > 0.75) { dpr = Math.max(0.75, dpr - 0.2); renderer.setPixelRatio(dpr); resize(); } else if (f > 57 && dpr < Math.min(devicePixelRatio || 1, QMAX)) { dpr = Math.min(QMAX, dpr + 0.15); renderer.setPixelRatio(dpr); resize(); } }
}

// ================================================================= 시작
function start() {
  wake(); $('#title').classList.add('hidden'); $('#hud').classList.remove('hidden');
  G.equipTool(); G.equipPet();
  if (S.cur) loadPlanet(planetInfo(S.cur.n, S.cur.seed), S.cur); else loadPlanet(planetInfo(0, S.seed0));
  camPos.copy(worldOf(P.u, 12));
  if (!hasSave) setTimeout(() => ui.toast(`${icon('hand')} ${touch ? '손 버튼을 누르고 있으면' : 'Space(또는 왼쪽 클릭)를 누르고 있으면'} 가까운 자원을 채집해요`), 2500);
  window.BioGoal?.show?.('cube-galaxy');
}
{ const info = planetInfo(7, 4242); planetObjs = buildPlanet(info); scene.add(planetObjs.G); scene.remove(space); space = buildSpace(scene, info.biome.sky); sun.position.set(30, 40, 20); player.visible = false; }
$('#bStart').addEventListener('click', () => { if (planetObjs && !G.planet) { scene.remove(planetObjs.G); planetObjs = null; } player.visible = true; start(); });
$('#bStart').innerHTML = `${icon('rocket')}${hasSave ? '이어서 탐험' : '우주로 출발'}`;
if (hasSave) $('#tstat').innerHTML = `${icon('flag')}정복 ${S.conquered.length}개 · ${icon('ship')}우주선 Lv.${S.ship} · ${icon('dust')}${fmt(S.dust)}`;
$('#loading').classList.add('hidden'); $('#title').classList.remove('hidden');
addEventListener('pagehide', save);
requestAnimationFrame(frame);
window.CG = { G, P, S, get planet() { return G.planet; }, start, update, render: () => renderer.render(scene, camera), set act(v) { actHeld = v; }, keys, doAction, canBuild, loadPlanet, planetInfo, get mode() { return mode; }, ui, get pickups() { return pickups; }, rotCam, die, hurt, fx, snd, get player() { return player; }, tipPos, worldOf, get ship() { return ship; } };
