// 큐브 갤럭시: 메인 (행성 표면 이동 · 채집 도구 20종 · 자원 반응 · 위험 · 펫 · 정복 타워 · 우주 여행 · 저장)
import * as THREE from 'three';
import { TOOLS, PETS, PET_ABIL, HAZARDS, KINDS, RARITY, BIOMES, toolMul, petVal, planetInfo, rng } from './data.js';
import { VK, MAT, MAT_GLOW, astronaut, toolModel, petModel, shipModel, towerModel, shade } from './voxel.js';
import { buildPlanet, buildSpace, placeObj, surfDist, randUnit } from './planet.js';
import { UI, icon, fmt } from './ui.js';

const $ = (s) => document.querySelector(s);
const SAVE = 'cubeGalaxy1', PREF = 'cubeGalaxyPrefs';
const prefs = { q: 'auto', snd: true };
try { Object.assign(prefs, JSON.parse(localStorage.getItem(PREF) || '{}')); } catch {}
const savePrefs = () => { try { localStorage.setItem(PREF, JSON.stringify(prefs)); } catch {} };
const touch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
document.body.classList.toggle('touch', touch);
const rnd = Math.random, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// ================================================================= 렌더러
const canvas = $('#gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
const QMAX = prefs.q === 'low' ? 1 : prefs.q === 'high' ? 2 : 1.6; let dpr = Math.min(devicePixelRatio || 1, QMAX); renderer.setPixelRatio(dpr);
renderer.shadowMap.enabled = prefs.q !== 'low'; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1, 0.1, 900);
const hemi = new THREE.HemisphereLight('#ffffff', '#5a6a8a', 1.15); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff4e0', 2.4); sun.castShadow = true; scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = c.bottom = -16; c.right = c.top = 16; c.near = 1; c.far = 80; sun.shadow.mapSize.set(prefs.q === 'high' ? 2048 : 1024, prefs.q === 'high' ? 2048 : 1024); sun.shadow.bias = -0.0008; }
function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.fov = innerWidth < innerHeight ? 64 : 50; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
let space = buildSpace(scene, ['#04061a', '#1a2a5a']);

// ================================================================= 소리
let AC = null;
function tone(f, t0, d, type = 'sine', v = 0.08, f2) { if (!prefs.snd) return; try { AC ||= new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + t0; o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + 0.02); } catch {} }
const SFXK = {
  hit: () => tone(320 + rnd() * 120, 0, 0.07, 'square', 0.04), chip: () => tone(900 + rnd() * 300, 0, 0.06, 'triangle', 0.04), chop: () => tone(180, 0, 0.09, 'square', 0.05, 120), pop: () => tone(600, 0, 0.12, 'sine', 0.07, 1200),
  break: () => { tone(220, 0, 0.18, 'sawtooth', 0.05, 80); tone(880, 0.05, 0.15, 'triangle', 0.04); }, pick: () => tone(1200 + rnd() * 400, 0, 0.06, 'sine', 0.035), hurt: () => { tone(200, 0, 0.2, 'sawtooth', 0.07, 90); },
  ui: () => tone(700, 0, 0.04, 'triangle', 0.04), buy: () => { tone(660, 0, 0.1, 'triangle', 0.07); tone(990, 0.08, 0.14, 'triangle', 0.07); }, success: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.07, 0.2, 'triangle', 0.07)), fail: () => tone(300, 0, 0.3, 'sawtooth', 0.05, 120),
  zap: () => tone(1500, 0, 0.08, 'square', 0.03, 400), boom: () => tone(90, 0, 0.35, 'sawtooth', 0.09, 40), warn: () => { tone(880, 0, 0.1, 'square', 0.04); tone(660, 0.12, 0.1, 'square', 0.04); }, launch: () => { tone(80, 0, 1.6, 'sawtooth', 0.06, 400); },
  build: () => tone(400 + rnd() * 200, 0, 0.08, 'square', 0.04), win: () => [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.12, 0.4, 'triangle', 0.07)), beam: () => tone(1400, 0, 0.05, 'sine', 0.015),
};
const sfx = (k) => SFXK[k] && SFXK[k]();

// ================================================================= 저장
const fresh = () => ({ v: 1, dust: 150, tools: { pick: 0 }, tool: 'pick', pets: {}, pet: null, conquered: [], seed0: Math.floor(Math.random() * 1e6), cur: null });
let S; try { S = JSON.parse(localStorage.getItem(SAVE) || 'null'); } catch {} if (!S || S.v !== 1) S = null;
const hasSave = !!S; S ||= fresh();
function save() { if (G.planet) S.cur = { n: G.planet.info.n, seed: G.planet.info.seed, taken: G.planet.nodes.filter((n) => !n.alive).map((n) => n.id), inv: G.inv, tower: G.towerBuilt }; try { localStorage.setItem(SAVE, JSON.stringify(S)); } catch {} try { const b = JSON.parse(localStorage.getItem('cubeGalaxyBest') || '{}'); b.planets = Math.max(b.planets || 0, S.conquered.length); b.dust = Math.max(b.dust || 0, Math.floor(S.dust)); localStorage.setItem('cubeGalaxyBest', JSON.stringify(b)); } catch {} }

// ================================================================= 공용 상태
const G = { S, prefs, savePrefs, save, touch, sfx, planet: null, inv: [], hp: 100, maxhp: 100, paused: false, towerBuilt: false, reset: () => { try { localStorage.removeItem(SAVE); } catch {} location.reload(); } };
const ui = new UI(G); ui.fill();
let mode = 'title', T = 0;
// 플레이어
const player = astronaut(); scene.add(player);
const P = { u: new THREE.Vector3(0, 1, 0), f: new THREE.Vector3(0, 0, -1), cf: new THREE.Vector3(0, 0, -1), spd: 0, phase: 0, swing: 0, faint: 0, slow: 1, knock: new THREE.Vector3(), inv: 0 };
let toolMesh = null, petObj = null, pet = null;
const petS = { u: new THREE.Vector3(0, 1, 0), f: new THREE.Vector3(0, 0, 1), cd: 0, phase: 0 };
G.equipTool = () => { const T_ = curTool(); if (toolMesh) player.userData.tool.remove(toolMesh); toolMesh = toolModel(T_.id); player.userData.tool.add(toolMesh); clearToolFx(); ui.hk = ''; };
G.equipPet = () => { if (petObj) scene.remove(petObj); petObj = null; pet = PETS.find((p) => p.id === S.pet) || null; if (pet) { petObj = petModel(pet); scene.add(petObj); petS.u.copy(P.u); } ui.hk = ''; };
const curTool = () => TOOLS.find((t) => t.id === S.tool) || TOOLS[0];
const petAb = (k) => (pet && pet.abil === k ? petVal(pet, S.pets[pet.id] || 0) : 0);

// ================================================================= 입자
const PN = 400, pGeo = new THREE.BoxGeometry(1, 1, 1), PI = new THREE.InstancedMesh(pGeo, new THREE.MeshBasicMaterial({ color: '#fff' }), PN); PI.frustumCulled = false; PI.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(PI);
const parts = []; for (let i = 0; i < PN; i++) { parts.push({ life: 0 }); PI.setColorAt(i, new THREE.Color('#fff')); } let pNext = 0;
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
function emit(pos, col, o = {}) { const p = parts[pNext]; const up = pos.clone().normalize(); Object.assign(p, { p: pos.clone(), v: o.v ? o.v.clone() : new THREE.Vector3((rnd() - 0.5), (rnd() - 0.5), (rnd() - 0.5)).multiplyScalar(o.sp ?? 4).addScaledVector(up, o.up ?? 3), up, life: o.life ?? 0.7, max: o.life ?? 0.7, size: o.size ?? 0.12, g: o.g ?? 8, rot: rnd() * 6 }); PI.setColorAt(pNext, _c.set(col)); PI.instanceColor.needsUpdate = true; pNext = (pNext + 1) % PN; }
function burst(pos, cols, n, o) { for (let i = 0; i < n; i++) emit(pos, cols[i % cols.length], o); }
function stepParts(dt) {
  for (let i = 0; i < PN; i++) { const p = parts[i]; if (p.life > 0) { p.life -= dt; p.v.addScaledVector(p.up, -p.g * dt); p.p.addScaledVector(p.v, dt); const R = G.planet ? G.planet.R + 0.15 : 0; if (R && p.p.length() < R) { p.p.setLength(R); p.v.multiplyScalar(0.4); } p.rot += dt * 6; }
    const s = p.life > 0 ? p.size * Math.min(1, p.life / p.max * 2) : 0; _m4.compose(p.p || _v.set(0, 0, 0), _q.setFromAxisAngle(_s.set(0.4, 1, 0.2).normalize(), p.rot || 0), _s.set(s, s, s)); PI.setMatrixAt(i, _m4); }
  PI.instanceMatrix.needsUpdate = true;
}

// ================================================================= 구 표면 도우미
const tang = (u, v) => v.clone().addScaledVector(u, -v.dot(u)).normalize();
function moveOn(u, d, dist, R) { const nu = u.clone().addScaledVector(d, dist / R).normalize(); return nu; }
function dirTo(u, f, tu) { const v = tu.clone().addScaledVector(u, -tu.dot(u)); const l = v.length(); if (l < 1e-6) return { ang: 0, v: f.clone() }; v.divideScalar(l); return { ang: Math.acos(clamp(v.dot(f), -1, 1)), v }; }
function orient(obj, u, f, rad) { const x = new THREE.Vector3().crossVectors(u, f).normalize(), ff = new THREE.Vector3().crossVectors(x, u); _m4.makeBasis(x, u, ff); obj.quaternion.setFromRotationMatrix(_m4); obj.position.copy(u).multiplyScalar(rad); }
const worldOf = (u, h = 0) => u.clone().multiplyScalar(G.planet.R + 0.12 + h);

// ================================================================= 행성 불러오기
let planetObjs = null, tower = null, ship = null, hazards = [];
function loadPlanet(info, state) {
  if (planetObjs) { scene.remove(planetObjs.G); planetObjs.G.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }
  for (const h of hazards) h.dispose && h.dispose(); hazards = [];
  clearToolFx(); clearPickups(); if (tower) scene.remove(tower); if (ship) scene.remove(ship); tower = ship = null;
  scene.remove(space); space = buildSpace(scene, info.biome.sky);
  planetObjs = buildPlanet(info, state || {}); scene.add(planetObjs.G); G.planet = planetObjs;
  G.inv = state && state.inv ? state.inv.slice() : info.res.map(() => 0); G.towerBuilt = !!(state && state.tower);
  P.u.set(0, 1, 0); P.f.set(0, 0, -1); P.cf.set(0, 0, -1); P.faint = 0; G.hp = G.maxhp; petS.u.copy(P.u);
  hemi.color.set(shade(info.biome.g[1], 0.25)); hemi.groundColor.set(shade(info.biome.sky[1], 0.1));
  setupHazards(info);
  if (G.towerBuilt) { buildTower(true); }
  mode = 'planet'; $('#hud').classList.remove('hidden'); ui.hk = ''; ui.hud();
  ui.banner(info.name, `${info.biome.name} 행성 · #${info.n + 1}`, info.hz.map((h) => `<span style="--c:${HAZARDS[h].col}">${icon('h_' + h)}${HAZARDS[h].name}</span>`).join(''));
  save();
}

// ================================================================= 입력
const keys = new Set(); let actHeld = false, mouseHeld = false, joy = { id: null, x: 0, y: 0, ox: 0, oy: 0 }, camDrag = { id: null, x: 0 }, camZoom = 1;
addEventListener('keydown', (e) => {
  if (e.code === 'Escape') { ui.open ? ui.close() : mode === 'planet' && ui.openMenu(); return; }
  keys.add(e.code); if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
  if (/^Digit\d$/.test(e.code) && mode === 'planet') { const i = (+e.code.slice(5) + 9) % 10; const own = TOOLS.filter((t) => S.tools[t.id] !== undefined); if (own[i]) { S.tool = own[i].id; G.equipTool(); } }
  if (e.code === 'KeyF') doAction();
});
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('blur', () => { keys.clear(); actHeld = mouseHeld = false; });
canvas.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'touch') { if (e.clientX < innerWidth * 0.45 && joy.id === null) { Object.assign(joy, { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0 }); showJoy(); } else if (camDrag.id === null) Object.assign(camDrag, { id: e.pointerId, x: e.clientX }); }
  else { if (e.button === 0) mouseHeld = true; if (e.button === 2 || e.button === 1) Object.assign(camDrag, { id: e.pointerId, x: e.clientX }); else Object.assign(camDrag, { id: e.pointerId, x: e.clientX, soft: true }); }
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerId === joy.id) { const dx = e.clientX - joy.ox, dy = e.clientY - joy.oy, d = Math.hypot(dx, dy), R = 56, k = d > R ? R / d : 1; joy.x = dx * k / R; joy.y = dy * k / R; showJoy(); }
  else if (e.pointerId === camDrag.id) { const dx = e.clientX - camDrag.x; if (!camDrag.soft || Math.abs(dx) > 2) rotCam(-dx * 0.006); camDrag.x = e.clientX; }
});
const endP = (e) => { if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = 0; showJoy(); } if (e.pointerId === camDrag.id) camDrag.id = null; if (e.pointerType !== 'touch' && e.button === 0) mouseHeld = false; };
canvas.addEventListener('pointerup', endP); canvas.addEventListener('pointercancel', endP);
canvas.addEventListener('wheel', (e) => { if (e.ctrlKey || e.shiftKey) { camZoom = clamp(camZoom + e.deltaY * 0.001, 0.6, 1.6); } else { const own = TOOLS.filter((t) => S.tools[t.id] !== undefined), i = own.findIndex((t) => t.id === S.tool); const n = own[(i + (e.deltaY > 0 ? 1 : own.length - 1)) % own.length]; if (n && n.id !== S.tool) { S.tool = n.id; G.equipTool(); } } e.preventDefault(); }, { passive: false });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
function showJoy() { const j = $('#joy'); j.classList.toggle('on', joy.id !== null); if (joy.id !== null) { j.style.left = joy.ox + 'px'; j.style.top = joy.oy + 'px'; $('#knob').style.transform = `translate(${joy.x * 44}px,${joy.y * 44}px)`; } }
const gb = $('#gatherbtn'); gb.addEventListener('pointerdown', (e) => { e.preventDefault(); gb.setPointerCapture(e.pointerId); actHeld = true; gb.classList.add('on'); }); const gu = () => { actHeld = false; gb.classList.remove('on'); }; gb.addEventListener('pointerup', gu); gb.addEventListener('pointercancel', gu);
$('#actbtn').addEventListener('click', () => doAction());
function rotCam(a) { const q = new THREE.Quaternion().setFromAxisAngle(P.u, a); P.cf.applyQuaternion(q); }

// ================================================================= 채집 도구 효과
let toolFx = [], cd = 0, beamMesh = null, droneObjs = [], orbObj = null, comboN = 0;
function clearToolFx() { for (const f of toolFx) scene.remove(f.m); toolFx = []; if (beamMesh) { scene.remove(beamMesh); beamMesh = null; } for (const d of droneObjs) scene.remove(d.m); droneObjs = []; if (orbObj) { scene.remove(orbObj.m); orbObj = null; } }
function targets(range, arc, max, from = P.u, f = P.f) {
  const R = G.planet.R, out = [];
  for (const n of G.planet.nodes) { if (!n.alive || n.dying) continue; const d = surfDist(from, n.u, R) - n.rad; if (d > range) continue; const { ang } = dirTo(from, f, n.u); if (arc < 360 && ang * 57.3 > arc / 2 && d > 0.6) continue; out.push({ n, d }); }
  return out.sort((a, b) => a.d - b.d).slice(0, max).map((o) => o.n);
}
const nearestNode = (range) => targets(range, 360, 1)[0];
const dmgMul = () => toolMul(S.tools[S.tool] || 0);
function useTool(dt) {
  const T_ = curTool(), R = G.planet.R; cd -= dt;
  // 가장 가까운 자원 쪽으로 몸을 돌림
  const near = nearestNode(Math.min(T_.range + 1.5, 7)); if (near && actOn()) { const { v } = dirTo(P.u, P.f, near.u); P.f.lerp(v, Math.min(1, dt * 8)).normalize(); P.f = tang(P.u, P.f); }
  const firing = actOn();
  // 지속형
  if (['beam', 'cone', 'pull', 'grind'].includes(T_.mode)) {
    if (firing) {
      const tg = T_.mode === 'cone' ? targets(T_.range, T_.arc, 99) : targets(T_.range, T_.arc, 1);
      if (!beamMesh) beamMesh = makeBeam(T_.mode); beamMesh.visible = true;
      const a = worldOf(P.u, 1.0).addScaledVector(P.f, 0.6);
      if (T_.mode === 'cone') { orientCone(beamMesh, a, P.f, T_.range); } else if (tg[0]) { stretch(beamMesh, a, worldOf(tg[0].u, 0.6)); } else { stretch(beamMesh, a, a.clone().addScaledVector(P.f, T_.range * 0.6)); }
      if (cd <= 0) { cd = T_.cd; for (const n of tg) { hitNode(n, T_.dmg * dmgMul(), T_.mode); if (T_.mode === 'pull' && n.kind !== 'catch') { /* 흔들림 */ } } if (tg.length) sfx('beam'); }
      if (T_.mode === 'cone' || T_.mode === 'pull') pullPickups(T_.range + 2);
      P.swing = 0.15;
    } else if (beamMesh) beamMesh.visible = false;
    return;
  }
  // 드론(자동)
  if (T_.mode === 'drone') {
    while (droneObjs.length < 2) { const m = new VK().b(0, 0, 0, 0.36, 0.14, 0.36, '#3a4a5a').b(0, 0.1, 0, 0.16, 0.1, 0.16, '#7af0ff').b(0.24, 0, 0, 0.14, 0.04, 0.14, '#c8d0dc').b(-0.24, 0, 0, 0.14, 0.04, 0.14, '#c8d0dc').mesh(MAT_GLOW); scene.add(m); droneObjs.push({ m, a: droneObjs.length * Math.PI, cd: 0, tgt: null }); }
    for (const d of droneObjs) {
      d.a += dt * 1.6; d.cd -= dt; const t = d.tgt && d.tgt.alive && !d.tgt.dying ? d.tgt : (d.tgt = targets(T_.range, 360, 2)[droneObjs.indexOf(d) % 2] || targets(T_.range, 360, 1)[0]);
      const home = worldOf(P.u, 2.2).addScaledVector(P.f.clone().applyAxisAngle(P.u, d.a), 1.3), want = t ? worldOf(t.u, 1.6) : home;
      d.m.position.lerp(want, Math.min(1, dt * 4)); d.m.lookAt(0, 0, 0);
      if (t && d.cd <= 0 && d.m.position.distanceTo(worldOf(t.u, 1.6)) < 1.2) { d.cd = T_.cd * 2; hitNode(t, T_.dmg * dmgMul(), 'drone'); emit(d.m.position, '#7af0ff', { sp: 1, up: -2, life: 0.3 }); }
    }
    return;
  }
  // 설치형 구슬
  if (T_.mode === 'place') {
    if (firing && cd <= 0 && (!orbObj || orbObj.life < 5.5)) { cd = 1; if (orbObj) scene.remove(orbObj.m); const m = new VK().b(0, 0, 0, 0.5, 0.5, 0.5, '#5a3aa8').b(0, 0, 0, 0.7, 0.1, 0.7, '#c8a8ff').mesh(MAT_GLOW); scene.add(m); orbObj = { m, u: P.u.clone().addScaledVector(P.f, 1.5 / R).normalize(), life: 7, cd: 0 }; sfx('pop'); }
    if (orbObj) { orbObj.life -= dt; orbObj.cd -= dt; orbObj.m.position.copy(worldOf(orbObj.u, 0.6 + Math.sin(T * 4) * 0.1)); orbObj.m.rotation.y += dt * 3; if (orbObj.cd <= 0) { orbObj.cd = T_.cd; const tg = targets(T_.range, 360, 99, orbObj.u); for (const n of tg) hitNode(n, T_.dmg * dmgMul(), 'place'); if (Math.random() < 0.5) burst(orbObj.m.position, ['#c8a8ff'], 3, { sp: 3, up: 0.5, g: 0, life: 0.5 }); } if (orbObj.life <= 0) { scene.remove(orbObj.m); orbObj = null; } }
    return;
  }
  if (!firing || cd > 0) return;
  cd = T_.cd; P.swing = Math.min(0.35, T_.cd * 0.8); const mul = dmgMul();
  switch (T_.mode) {
    case 'melee': case 'combo': { const tg = targets(T_.range, T_.arc, T_.n); for (const n of tg) hitNode(n, T_.dmg * mul, T_.mode); swoosh(T_.arc, T_.range, T_.mode === 'combo' ? '#5affb8' : '#ffffff'); if (T_.mode === 'combo') { comboN = (comboN + 1) % 3; if (comboN === 0) cd = T_.cd * 2; } break; }
    case 'slam': { const tg = targets(T_.range, 360, 99); for (const n of tg) hitNode(n, T_.dmg * mul, 'slam'); ring(P.u, T_.range, '#ffb84a', 0.35); burst(worldOf(P.u, 0.2), ['#c8b8a8', '#ffffff'], 14, { sp: 6, up: 2 }); sfx('boom'); break; }
    case 'line': { const tg = targets(T_.range, T_.arc, 99); for (const n of tg) hitNode(n, T_.dmg * mul, 'line'); const a = worldOf(P.u, 1), b = worldOf(moveOn(P.u, P.f, T_.range, R), 0.8); flashLine(a, b, '#c8a8ff', 0.18, 0.12); break; }
    case 'pulse': { pulses.push({ u: P.u.clone(), r: 0, max: T_.range, dmg: T_.dmg * mul, hit: new Set(), m: ring(P.u, 0.2, '#c8a8ff', 0.6, true) }); sfx('zap'); break; }
    case 'chain': { let from = P.u, f = P.f, hit = new Set(); let a = worldOf(P.u, 1); for (let i = 0; i < T_.n; i++) { const c = targets(i ? 4 : T_.range, i ? 360 : T_.arc, 99, from, f).find((n) => !hit.has(n)); if (!c) break; hit.add(c); const b = worldOf(c.u, 0.7); flashLine(a, b, '#ffe85a', 0.1, 0.18, true); hitNode(c, T_.dmg * mul, 'chain'); a = b; from = c.u; } sfx('zap'); break; }
    case 'proj': case 'pierce': case 'hook': case 'boomer': case 'bomb': case 'twister': shoot(T_, mul); break;
  }
}
const actOn = () => (actHeld || mouseHeld || keys.has('Space')) && !ui.open;
function makeBeam(m) {
  if (m === 'cone') { const g = new THREE.ConeGeometry(1, 1, 16, 1, true); g.translate(0, -0.5, 0); g.rotateX(-Math.PI / 2); const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#7affd8', transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })); scene.add(mesh); return mesh; }
  const col = m === 'pull' ? '#ff9aff' : m === 'grind' ? '#ffb84a' : '#ff4a6a'; const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0, 0.5); const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.8 })); scene.add(mesh); return mesh;
}
function stretch(mesh, a, b) { mesh.position.copy(a); mesh.lookAt(b); const L = a.distanceTo(b); const w = 0.08 + Math.sin(T * 40) * 0.02; mesh.scale.set(w, w, L); if (Math.random() < 0.4) emit(b, mesh.material.color.getStyle(), { sp: 2, up: 1, life: 0.3, size: 0.08 }); }
function orientCone(mesh, a, f, range) { mesh.position.copy(a); mesh.lookAt(a.clone().add(f)); const w = Math.tan(35 / 57.3) * range; mesh.scale.set(w, w, range); mesh.material.opacity = 0.16 + Math.sin(T * 20) * 0.05; }
function ring(u, r, col, life, grow) { const m = new THREE.Mesh(new THREE.RingGeometry(Math.max(0.01, r - 0.18), r, 40), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false })); placeObj(m, u, G.planet.R + 0.3); m.rotateX(-Math.PI / 2); scene.add(m); toolFx.push({ m, life, max: life, kind: 'fade' }); return m; }
function flashLine(a, b, col, w, life, jag) {
  const g = new THREE.Group(); const segs = jag ? 5 : 1; let prev = a.clone();
  for (let i = 1; i <= segs; i++) { const t = i / segs, p = a.clone().lerp(b, t); if (jag && i < segs) p.add(new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(0.5)); const m = new THREE.Mesh(new THREE.BoxGeometry(w, w, prev.distanceTo(p)), new THREE.MeshBasicMaterial({ color: col })); m.position.copy(prev).lerp(p, 0.5); m.lookAt(p); g.add(m); prev = p; }
  scene.add(g); toolFx.push({ m: g, life, max: life, kind: 'fade' });
}
function swoosh(arc, range, col) { const a = Math.min(arc, 200) / 57.3, g = new THREE.RingGeometry(range * 0.5, range, 24, 1, -a / 2, a); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false })); orient(m, P.u, P.f, G.planet.R + 1.0); m.rotateX(-Math.PI / 2); m.rotateZ(Math.PI / 2); scene.add(m); toolFx.push({ m, life: 0.18, max: 0.18, kind: 'fade' }); }
// 투사체 (표면을 따라 날아감)
let projs = [], pulses = [];
function shoot(T_, mul) {
  const col = { net: '#ffffff', plasma: '#7affc8', icicle: '#bfefff', hook: '#c8d0dc', boomer: '#ff7a4a', bomb: '#3a3a4a', twister: '#c8f0ff' }[T_.id] || '#ffffff';
  const sz = T_.mode === 'bomb' ? 0.4 : T_.mode === 'twister' ? 0.9 : T_.id === 'net' ? 0.5 : 0.22;
  const m = T_.mode === 'twister' ? new VK().b(0, 0, 0, 0.9, 0.2, 0.9, col).b(0, 0.3, 0, 0.7, 0.2, 0.7, col).b(0, 0.6, 0, 0.5, 0.2, 0.5, col).mesh() : new VK().b(0, 0, 0, sz, sz, sz, col).mesh(T_.mode === 'proj' ? MAT_GLOW : MAT);
  scene.add(m);
  projs.push({ T: T_, u: P.u.clone(), d: P.f.clone(), m, dist: 0, back: false, hit: new Set(), dmg: T_.dmg * mul, h: T_.mode === 'bomb' ? 1.2 : 0.9, life: 4 });
  sfx(T_.mode === 'bomb' ? 'pop' : 'zap');
}
function stepProjs(dt) {
  const R = G.planet.R;
  for (let i = projs.length - 1; i >= 0; i--) {
    const p = projs[i], T_ = p.T, sp = (T_.speed || 16) * dt; p.life -= dt;
    if (p.back) { const { v } = dirTo(p.u, p.d, P.u); p.d = v; }
    p.u = moveOn(p.u, p.d, sp, R); p.d = tang(p.u, p.d); p.dist += sp;
    const arcH = T_.mode === 'bomb' ? Math.sin(Math.min(1, p.dist / T_.range) * Math.PI) * 2.2 : 0;
    p.m.position.copy(worldOf(p.u, p.h + arcH)); p.m.rotation.y += dt * (T_.mode === 'boomer' || T_.mode === 'twister' ? 18 : 4);
    if (T_.mode === 'twister') { p.m.scale.setScalar(1 + Math.sin(T * 10) * 0.08); if (Math.random() < 0.5) emit(p.m.position, '#e8f8ff', { sp: 3, up: 2, life: 0.4 }); }
    let done = p.life <= 0 || (!p.back && p.dist > T_.range);
    if (T_.mode === 'bomb') { if (p.dist >= T_.range * 0.9 || targets(0.6, 360, 1, p.u)[0]) { for (const n of targets(2.4, 360, 99, p.u)) hitNode(n, p.dmg, 'bomb'); burst(worldOf(p.u, 0.3), ['#ffb84a', '#ff5a2a', '#ffffff'], 24, { sp: 7, up: 4 }); ring(p.u, 2.4, '#ffb84a', 0.3); sfx('boom'); done = true; } }
    else if (T_.mode === 'twister') { if (Math.floor(p.dist * 2) !== Math.floor((p.dist - sp) * 2)) for (const n of targets(1.4, 360, 99, p.u)) hitNode(n, p.dmg, 'twister'); }
    else for (const n of targets(0.7, 360, 99, p.u)) { if (p.hit.has(n)) continue; p.hit.add(n); hitNode(n, p.dmg, T_.mode); if (T_.mode === 'hook') { n.pull = 1; } if (T_.mode === 'proj' || T_.mode === 'hook') { done = true; break; } }
    if (T_.mode === 'boomer' && !p.back && p.dist > T_.range) { p.back = true; p.hit.clear(); done = false; }
    if (p.back && surfDist(p.u, P.u, R) < 0.8) done = true;
    if (done) { scene.remove(p.m); projs.splice(i, 1); }
  }
  for (let i = pulses.length - 1; i >= 0; i--) { const q = pulses[i]; q.r += dt * 9; q.m.scale.setScalar(q.r / 0.2); q.m.material.opacity = 0.8 * (1 - q.r / q.max); for (const n of targets(q.r, 360, 99, q.u)) if (!q.hit.has(n)) { q.hit.add(n); hitNode(n, q.dmg, 'pulse'); } if (q.r >= q.max) pulses.splice(i, 1); }
  for (let i = toolFx.length - 1; i >= 0; i--) { const f = toolFx[i]; f.life -= dt; f.m.traverse((o) => { if (o.material) o.material.opacity = Math.max(0, f.life / f.max) * 0.8; if (o.material) o.material.transparent = true; }); if (f.life <= 0) { scene.remove(f.m); toolFx.splice(i, 1); } }
}

// ================================================================= 자원 반응
const KFX = { mine: ['#a0a0ac', '#8a8a96'], crystal: null, chop: ['#5ab84a', '#8a5a3a'], pick: null, pluck: ['#5aa84a'], catch: ['#ffffff', '#c8e8ff'], scoop: null, suck: null, melt: ['#ffffff', '#bfefff'], orb: null, dig: ['#8a6a4a', '#a88a6a'], charge: ['#ffe85a', '#ffffff'] };
const HSND = { mine: 'hit', crystal: 'chip', chop: 'chop', pick: 'pop', pluck: 'pop', catch: 'pop', scoop: 'pop', suck: 'beam', melt: 'beam', orb: 'pick', dig: 'hit', charge: 'zap' };
function hitNode(n, dmg, how) {
  if (!n.alive || n.dying) return;
  n.hp -= dmg; n.shake = 0.22; n.flee = 2.5;
  const pos = worldOf(n.u, 0.7), cols = KFX[n.kind] || [n.col, shade(n.col, 0.2)];
  burst(pos, cols, n.kind === 'crystal' || n.kind === 'charge' ? 5 : 3, { sp: 3, up: 3, life: 0.5, size: 0.1 });
  if (Math.random() < 0.5) sfx(HSND[n.kind]);
  if (n.hp <= 0) killNode(n);
}
function killNode(n) {
  n.dying = 0.75; sfx('break'); const pos = worldOf(n.u, 0.7);
  const cols = [n.col, shade(n.col, 0.25), '#ffffff'];
  burst(pos, cols, n.kind === 'crystal' ? 26 : 16, { sp: 5, up: 5, life: 0.8, size: n.kind === 'crystal' ? 0.16 : 0.12 });
  if (n.kind === 'catch') { const b = new THREE.Mesh(new THREE.SphereGeometry(0.75, 16, 12), new THREE.MeshLambertMaterial({ color: '#cfefff', transparent: true, opacity: 0.45 })); b.position.y = 0.6; n.g.add(b); n.bubble = b; }
}
function stepNodes(dt) {
  const R = G.planet.R;
  for (const n of G.planet.nodes) {
    if (!n.alive) continue; n.t += dt;
    const m = n.model;
    if (n.dying !== undefined && n.dying !== null && n.dying > 0) {
      n.dying -= dt; const k = 1 - n.dying / 0.75;
      switch (n.kind) {
        case 'chop': m.rotation.z = -k * 1.4; break; case 'crystal': case 'mine': m.scale.setScalar(Math.max(0.01, 1 - k)); break;
        case 'catch': n.g.position.copy(worldOf(n.u, k * 1.5)); m.rotation.y += dt * 10; break; case 'scoop': m.scale.set(1 - k, 1, 1 - k); break;
        case 'suck': case 'melt': m.scale.setScalar(Math.max(0.01, 1 - k)); break; case 'orb': n.g.position.lerp(worldOf(P.u, 1.2), k * 0.3); m.scale.setScalar(1 - k * 0.8); break;
        case 'dig': m.position.y = k * 0.8; m.rotation.x = k * 2; break; case 'pluck': m.scale.y = 1 + k * 0.6; m.position.y = k * 0.9; break;
        default: m.scale.setScalar(Math.max(0.01, 1 - k));
      }
      if (n.dying <= 0) { n.alive = false; n.dying = null; n.g.visible = false; spawnPickups(n); }
      continue;
    }
    // 흔들림
    if (n.shake > 0) { n.shake -= dt; m.rotation.z = Math.sin(T * 50) * 0.08 * (n.shake / 0.22); m.position.x = Math.sin(T * 60) * 0.04; } else { m.rotation.z *= 0.8; m.position.x = 0; }
    if (n.kind === 'orb') m.position.y = Math.sin(n.t * 2) * 0.2;
    if (n.kind === 'suck' && Math.random() < dt * 2) emit(worldOf(n.u, 1.2), n.col, { sp: 0.6, up: 2, life: 0.8, g: -0.5, size: 0.14 });
    if (n.kind === 'charge' && Math.random() < dt * 3) emit(worldOf(n.u, 0.4 + Math.random() * 1.2), '#ffffff', { sp: 2, up: 0, g: 0, life: 0.2, size: 0.06 });
    // 생물: 돌아다니다 맞으면 도망
    if (n.kind === 'catch') {
      n.flee = Math.max(0, (n.flee || 0) - dt);
      let d;
      if (n.flee > 0) { const { v } = dirTo(n.u, P.f, P.u); d = v.negate(); }
      else { n.wander += (Math.random() - 0.5) * dt * 2; const t1 = tang(n.u, new THREE.Vector3(1, 0, 0)), t2 = new THREE.Vector3().crossVectors(n.u, t1); d = t1.multiplyScalar(Math.cos(n.wander)).addScaledVector(t2, Math.sin(n.wander)); }
      const sp = n.spd * (n.flee > 0 ? 1.15 : 0.35) * (slowK) * dt;
      if (n.pull) { const { v } = dirTo(n.u, P.f, P.u); d = v; n.pull -= dt * 2; }
      const nu = moveOn(n.u, d, sp, R);
      if (!G.planet.solids.some((s) => surfDist(s.u, nu, R) < s.r + 0.3) && nu.dot(G.planet.landing) < 0.995) n.u.copy(nu);
      orient(n.g, n.u, d.lengthSq() > 0 ? tang(n.u, d) : P.f, R + 0.12 + (n.fly ? n.fly + Math.sin(n.t * 3) * 0.2 : Math.abs(Math.sin(n.t * 8)) * 0.08 * n.spd));
    } else if (n.pull > 0) { const { v } = dirTo(n.u, P.f, P.u); const nu = moveOn(n.u, v, dt * 6, R); if (surfDist(nu, P.u, R) > 1.4) n.u.copy(nu); n.pull -= dt * 2; placeObj(n.g, n.u, R + 0.12, n.yaw); }
  }
}
// 조각
let pickups = [];
function clearPickups() { for (const p of pickups) scene.remove(p.m); pickups = []; }
function spawnPickups(n) {
  const k = Math.min(8, n.units); let units = n.units;
  if (Math.random() * 100 < petAb('double')) { units *= 2; floatText(icon('double') + '두 배!', worldOf(n.u, 2), '#ffd84a'); }
  if (Math.random() * 100 < petAb('lucky')) units += Math.ceil(n.units * 0.5);
  for (let i = 0; i < k; i++) {
    const m = new VK().b(0, 0, 0, 0.26, 0.26, 0.26, n.col).b(0, 0, 0, 0.3, 0.06, 0.06, '#ffffff').mesh(MAT_GLOW); scene.add(m);
    const pos = worldOf(n.u, 0.8); m.position.copy(pos);
    pickups.push({ m, ri: n.ri, units: Math.floor(units / k) + (i < units % k ? 1 : 0), rar: n.rar, v: new THREE.Vector3((rnd() - 0.5) * 4, 0, (rnd() - 0.5) * 4).addScaledVector(pos.clone().normalize(), 5), t: 0, fly: false });
  }
  const left = G.planet.nodes.filter((q) => q.alive).length;
  if (left === 0) setTimeout(() => { ui.banner('모든 자원 채집!', '정복 타워를 지을 수 있어요', icon('tower')); sfx('win'); }, 900);
}
function pullPickups(r) { for (const p of pickups) if (p.m.position.distanceTo(worldOf(P.u, 1)) < r) p.fly = true; }
function stepPickups(dt) {
  const tgt = worldOf(P.u, 1), mag = 3 + petAb('magnet'), cleared = !G.planet.nodes.some((n) => n.alive);
  for (let i = pickups.length - 1; i >= 0; i--) {
    const p = pickups[i]; p.t += dt; const up = p.m.position.clone().normalize();
    if (!p.fly) { p.v.addScaledVector(up, -14 * dt); p.m.position.addScaledVector(p.v, dt); const R = G.planet.R + 0.3; if (p.m.position.length() < R) { p.m.position.setLength(R); p.v.multiplyScalar(0.3); } if (p.t > 0.5 && p.m.position.distanceTo(tgt) < mag) p.fly = true; if (p.t > 8 || (cleared && p.t > 0.6)) p.fly = true; }
    else { const d = tgt.clone().sub(p.m.position); const L = d.length(); p.m.position.addScaledVector(d.normalize(), Math.min(L, dt * (10 + p.t * 6))); if (L < 0.5) { collect(p); scene.remove(p.m); pickups.splice(i, 1); continue; } }
    p.m.rotation.y += dt * 5; p.m.rotation.x += dt * 3;
  }
}
function collect(p) {
  G.inv[p.ri] = (G.inv[p.ri] || 0) + p.units;
  const info = G.planet.info, val = 3 * RARITY[p.rar].mul * (1 + info.n * 0.05) * (1 + info.hz.length * 0.3) * (1 + petAb('coin') / 100);
  const d = Math.round(val * p.units); S.dust += d; sfx('pick');
  if (Math.random() < 0.35) floatText(`+${fmt(d)}`, worldOf(P.u, 2.4), RARITY[p.rar].col);
}
function floatText(html, pos, col) { const v = pos.clone().project(camera); if (v.z > 1) return; ui.float(html, (v.x * 0.5 + 0.5) * innerWidth, (-v.y * 0.5 + 0.5) * innerHeight, col); }

// ================================================================= 위험 요소
let slowK = 1;
function hurt(dmg, from) {
  if (P.faint > 0 || P.inv > 0 || mode !== 'planet') return;
  dmg *= 1 - petAb('shield') / 100; G.hp -= dmg; P.inv = 0.5; sfx('hurt');
  const v = $('#vign'); v.classList.remove('hit'); void v.offsetWidth; v.classList.add('hit');
  floatText(`-${Math.round(dmg)}`, worldOf(P.u, 2), '#ff6a6a');
  if (from) { const { v: d } = dirTo(from, P.f, P.u); P.knock.copy(d).multiplyScalar(6); }
  if (G.hp <= 0) { G.hp = 0; P.faint = 2.2; ui.toast(`${icon('warn')} 기절했어요! 착륙 지점에서 다시 시작해요.`, 'bad'); burst(worldOf(P.u, 1), ['#ffffff', '#ffd84a'], 20, { sp: 5 }); }
}
const tele = (u, r, col, life) => { const m = new THREE.Mesh(new THREE.RingGeometry(r * 0.15, r, 32), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false })); placeObj(m, u, G.planet.R + 0.22); m.rotateX(-Math.PI / 2); scene.add(m); return m; };
function nearPlayer(r0, r1) { const R = G.planet.R, t1 = tang(P.u, new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5)); return moveOn(P.u, t1, r0 + rnd() * (r1 - r0), R); }
function setupHazards(info) {
  const R = G.planet.R, r = rng(info.seed * 13 + 7);
  const ru = () => { let u; do { const z = r() * 2 - 1, a = r() * 6.28, s = Math.sqrt(1 - z * z); u = new THREE.Vector3(Math.cos(a) * s, z, Math.sin(a) * s); } while (u.dot(new THREE.Vector3(0, 1, 0)) > 0.9); return u; };
  for (const id of info.hz) {
    const H = { id, D: HAZARDS[id], t: r() * 3, ev: [], objs: [] };
    const add = (o) => { scene.add(o); H.objs.push(o); return o; };
    H.dispose = () => { for (const o of H.objs) scene.remove(o); for (const e of H.ev) { if (e.m) scene.remove(e.m); if (e.fx) scene.remove(e.fx); } };
    if (id === 'lava' || id === 'gravity' || id === 'efield' || id === 'quicksand' || id === 'gas') {
      const n = { lava: 7, gravity: 2, efield: 4, quicksand: 6, gas: 3 }[id];
      H.spots = [...Array(n)].map(() => { const u = ru(); const rad = { lava: 1.5, gravity: 5.5, efield: 2.6, quicksand: 2.2, gas: 2.4 }[id];
        const m = id === 'gas' ? add(new VK().b(0, 1, 0, 3, 1.4, 3, '#9aff5a').b(0.6, 1.8, 0.3, 2, 1, 2, '#b8ff7a').mesh()) : add(new THREE.Mesh(new THREE.CircleGeometry(rad, 24), new THREE.MeshBasicMaterial({ color: { lava: '#3a1a10', gravity: '#2a1a4a', efield: '#2a3a5a', quicksand: '#c8a060' }[id], transparent: true, opacity: id === 'quicksand' ? 0.85 : 0.6, depthWrite: false })));
        if (id === 'gas') { m.traverse((o) => { if (o.material) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.35; } }); placeObj(m, u, R + 0.1); } else { placeObj(m, u, R + 0.2); m.rotateX(-Math.PI / 2); }
        const fx = id === 'lava' ? add(new VK().u(0, 0, 0, 1, 4, 1, '#ff7a2a').u(0, 0, 0, 0.6, 4.4, 0.6, '#ffd84a').mesh(MAT_GLOW)) : id === 'efield' ? add(new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, 2.4, 20, 1, true), new THREE.MeshBasicMaterial({ color: '#7ad8ff', transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false }))) : null;
        if (fx) { placeObj(fx, u, R + (id === 'efield' ? 1.3 : 0.1)); fx.visible = false; }
        return { u, rad, m, fx, ph: r() * 4, drift: tang(u, new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5)) }; });
    }
    if (id === 'tornado' || id === 'critter') {
      const n = id === 'tornado' ? 2 : 3;
      H.mob = [...Array(n)].map(() => { const u = ru(); const m = id === 'tornado' ? add(new VK().u(0, 0, 0, 1.6, 0.6, 1.6, '#c8e0e8').u(0, 0.6, 0, 1.2, 0.6, 1.2, '#e0f0f4').u(0, 1.2, 0, 0.9, 0.6, 0.9, '#c8e0e8').u(0, 1.8, 0, 0.6, 0.6, 0.6, '#e0f0f4').mesh()) : add(critterModel(info.biome)); return { u, m, d: tang(u, new THREE.Vector3(1, 0, 0)), cd: 0, t: r() * 5 }; });
    }
    if (id === 'tide') { const m = add(new THREE.Mesh(new THREE.TorusGeometry(R + 0.4, 0.9, 6, 96), new THREE.MeshLambertMaterial({ color: '#5ac8ff', transparent: true, opacity: 0.75 }))); H.axis = new THREE.Vector3(1, 0.3, 0.2).normalize(); H.m = m; H.ang = 0; }
    hazards.push(H);
  }
}
function critterModel(B) { return new VK().u(0, 0, 0, 0.8, 0.6, 1, shade(B.r, -0.1)).u(0, 0.6, 0.2, 0.6, 0.4, 0.6, shade(B.r, 0.05)).b(-0.18, 0.85, 0.52, 0.14, 0.1, 0.04, '#ff3a3a').b(0.18, 0.85, 0.52, 0.14, 0.1, 0.04, '#ff3a3a').b(-0.3, 1.1, 0.2, 0.08, 0.3, 0.08, '#2a2a2a', [0, 0, 0.4]).b(0.3, 1.1, 0.2, 0.08, 0.3, 0.08, '#2a2a2a', [0, 0, -0.4]).b(0, 0.5, 0.55, 0.5, 0.06, 0.04, '#ffffff').mesh(); }
function stepHazards(dt) {
  const R = G.planet.R, slowP = 1 - petAb('slow') / 100, dts = dt * slowP; slowK = slowP;
  P.slow = 1; let warnFlare = false;
  for (const H of hazards) {
    H.t += dts; const D = H.D;
    switch (H.id) {
      case 'lava': for (const s of H.spots) { const c = (H.t + s.ph) % 4.5; s.m.material.color.set(c > 2.4 && c < 3.2 ? '#ff5a1a' : '#3a1a10'); s.fx.visible = c > 3.2 && c < 4.4; if (s.fx.visible) { s.fx.scale.y = 0.6 + Math.random() * 0.5; if (Math.random() < 0.4) emit(worldOf(s.u, 2 + rnd() * 2), '#ffb04a', { sp: 3, up: 4, life: 0.6 }); if (surfDist(P.u, s.u, R) < s.rad) hurt(D.dmg, s.u); } } break;
      case 'quicksand': for (const s of H.spots) if (surfDist(P.u, s.u, R) < s.rad) { P.slow = Math.min(P.slow, 0.45); if (Math.random() < dt * 1.5) hurt(D.dmg); } break;
      case 'gas': for (const s of H.spots) { s.u = moveOn(s.u, s.drift, dts * 0.8, R); s.drift = tang(s.u, s.drift); placeObj(s.m, s.u, R + 0.1); s.m.rotation.y += dt * 0.3; if (surfDist(P.u, s.u, R) < s.rad && Math.random() < dt * 2) hurt(D.dmg); } break;
      case 'gravity': for (const s of H.spots) { s.m.rotation.z += dt; const d = surfDist(P.u, s.u, R); if (d < s.rad) { const { v } = dirTo(P.u, P.f, s.u); P.u.copy(moveOn(P.u, v, dt * (s.rad - d) * 0.6, R)); if (d < 1 && Math.random() < dt * 3) hurt(D.dmg, s.u); if (Math.random() < dt * 6) emit(worldOf(s.u, 0.5).addScaledVector(tang(s.u, new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5)), s.rad * 0.8), '#c8a8ff', { sp: 0.5, up: 0.5, g: 0, life: 0.8 }); } } break;
      case 'efield': for (const s of H.spots) { const on = ((H.t + s.ph) % 4) > 2.4; const pre = ((H.t + s.ph) % 4) > 1.8; s.fx.visible = on; s.m.material.color.set(on ? '#7ad8ff' : pre ? '#4a6a9a' : '#2a3a5a'); if (on && surfDist(P.u, s.u, R) < s.rad && Math.random() < dt * 4) { hurt(D.dmg); sfx('zap'); } } break;
      case 'tornado': for (const m of H.mob) { const { v } = dirTo(m.u, m.d, P.u); m.d.lerp(v, dts * 0.3).normalize(); m.d = tang(m.u, m.d); m.u = moveOn(m.u, m.d, dts * 2.2, R); orient(m.m, m.u, m.d, R + 0.1); m.m.rotation.y += dt * 8; if (Math.random() < 0.3) emit(worldOf(m.u, rnd() * 2.4), '#e0f0f4', { sp: 4, up: 2, life: 0.4 }); if (surfDist(P.u, m.u, R) < 1.2) hurt(D.dmg, m.u); } break;
      case 'critter': for (const m of H.mob) { m.t += dt; m.cd -= dt; const dist = surfDist(P.u, m.u, R); let tgt; if (dist < 8) { tgt = dirTo(m.u, m.d, P.u).v; } else { tgt = tang(m.u, m.d.clone().applyAxisAngle(m.u, Math.sin(m.t) * 0.05)); } m.d.lerp(tgt, dts * 3).normalize(); m.d = tang(m.u, m.d); m.u = moveOn(m.u, m.d, dts * (dist < 8 ? 3.4 : 1.2), R); orient(m.m, m.u, m.d, R + 0.12 + Math.abs(Math.sin(m.t * 10)) * 0.12); if (dist < 0.9 && m.cd <= 0) { m.cd = 1.4; hurt(D.dmg, m.u); } } break;
      case 'tide': { H.ang += dts * 0.35; H.m.quaternion.setFromAxisAngle(H.axis, H.ang); const nrm = new THREE.Vector3(0, 0, 1).applyQuaternion(H.m.quaternion); if (Math.abs(P.u.dot(nrm)) < 0.07) hurt(D.dmg, P.u.clone().addScaledVector(nrm, -Math.sign(P.u.dot(nrm)) * 0.1).normalize()); break; }
      case 'blizzard': case 'acidrain': { const c = H.t % 12, on = c > 7; if (on) { P.slow = Math.min(P.slow, H.id === 'blizzard' ? 0.6 : 0.85); if (Math.random() < dt * 1.2) hurt(D.dmg); for (let i = 0; i < 4; i++) emit(worldOf(nearPlayer(0, 6), 6), H.id === 'blizzard' ? '#ffffff' : '#c8ff5a', { sp: H.id === 'blizzard' ? 6 : 0.5, up: -6, g: 4, life: 0.8, size: 0.08 }); } if (c > 6.2 && c < 7 && !H.warned) { H.warned = true; ui.toast(`${icon('h_' + H.id)} ${D.name}가 몰아쳐요!`, 'warn'); sfx('warn'); } if (c < 6) H.warned = false; break; }
      case 'meteor': case 'lightning': case 'spikes': case 'icicle': {
        const period = { meteor: 2.6, lightning: 3, spikes: 2.4, icicle: 1.8 }[H.id];
        if (H.t > period) { H.t = 0; const n = H.id === 'spikes' ? 3 : 1; for (let i = 0; i < n; i++) { const pred = P.u.clone().addScaledVector(P.f, (P.spd * 0.9) / R).normalize(); const u = H.id === 'icicle' ? pred : H.id === 'spikes' ? nearPlayer(0.5, 4) : nearPlayer(0, 3.5); const rad = { meteor: 1.8, lightning: 1.3, spikes: 1.2, icicle: 1.0 }[H.id]; H.ev.push({ u, rad, t: 0, del: H.id === 'icicle' ? 1.0 : 1.3, m: tele(u, rad, D.col, 0) }); } }
        for (let i = H.ev.length - 1; i >= 0; i--) { const e = H.ev[i]; e.t += dts; e.m.material.opacity = 0.2 + Math.min(1, e.t / e.del) * 0.5; e.m.scale.setScalar(0.5 + Math.min(1, e.t / e.del) * 0.5);
          if (H.id !== 'lightning' && H.id !== 'spikes' && !e.fx) { e.fx = new VK().b(0, 0, 0, H.id === 'meteor' ? 0.9 : 0.25, H.id === 'meteor' ? 0.9 : 0.9, H.id === 'meteor' ? 0.9 : 0.25, H.id === 'meteor' ? '#8a5a3a' : '#bfefff').mesh(H.id === 'meteor' ? MAT : MAT_GLOW); scene.add(e.fx); }
          if (e.fx && e.t < e.del) { e.fx.position.copy(worldOf(e.u, 14 * (1 - e.t / e.del))); e.fx.rotation.x += dt * 5; if (H.id === 'meteor') emit(e.fx.position, '#ffb04a', { sp: 0.5, up: 1, life: 0.4 }); }
          if (e.t >= e.del && !e.done) { e.done = true; e.t2 = 0; sfx(H.id === 'lightning' ? 'zap' : 'boom'); burst(worldOf(e.u, 0.3), [D.col, '#ffffff'], 18, { sp: 6, up: 5 }); if (H.id === 'lightning') { flashLine(worldOf(e.u, 20), worldOf(e.u, 0), '#ffe85a', 0.25, 0.25, true); } if (H.id === 'spikes') { e.fx = new VK(); for (let k = 0; k < 5; k++) e.fx.u((rnd() - 0.5) * 1.4, 0, (rnd() - 0.5) * 1.4, 0.25, 1 + rnd(), 0.25, '#c8a8ff', [rnd() * 0.3, 0, rnd() * 0.3]); e.fx = e.fx.mesh(MAT_GLOW); placeObj(e.fx, e.u, R + 0.1); scene.add(e.fx); } if (surfDist(P.u, e.u, R) < e.rad + 0.3) hurt(D.dmg, e.u); }
          if (e.done) { e.t2 += dt; if (e.t2 > 0.5) { scene.remove(e.m); if (e.fx) scene.remove(e.fx); H.ev.splice(i, 1); } } }
        break; }
      case 'flare': { const c = H.t % 16; if (c > 11 && c < 14) { warnFlare = true; if (!H.warned) { H.warned = true; ui.toast(`${icon('h_flare')} 태양 플레어! 큰 바위·나무 그늘로 피하세요`, 'warn'); sfx('warn'); } } else H.warned = false; if (c > 14 && c < 15.2) { sun.intensity = 6; const safe = G.planet.solids.some((s) => s.r > 0.35 && surfDist(s.u, P.u, R) < s.r + 1.3); if (!safe && Math.random() < dt * 3) hurt(D.dmg); } else sun.intensity = 2.4; break; }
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
  if (tn && surfDist(petS.u, tn.u, R) < 1.4 && petS.cd <= 0) { petS.cd = 0.5; hitNode(tn, petAb('auto') * 0.5, 'pet'); }
  orient(petObj, petS.u, petS.f, R + 0.12 + (fly ? 1.4 + Math.sin(T * 3) * 0.2 : d > 0.6 ? Math.abs(Math.sin(petS.phase)) * 0.15 : 0));
  if (pet.abil === 'heal') G.hp = Math.min(G.maxhp, G.hp + petAb('heal') * dt);
}

// ================================================================= 정복 타워 · 우주선
let towerAnim = 0;
function canBuild() { return G.planet && !G.towerBuilt && G.planet.nodes.every((n) => !n.alive) && pickups.length === 0; }
function buildTower(instant) {
  const cols = G.planet.info.res.map((r) => r[2]);
  tower = towerModel(cols); placeObj(tower, G.planet.landing, G.planet.R + 0.12, 0); scene.add(tower);
  if (instant) { for (const l of tower.userData.layers) l.visible = true; spawnShip(true); return; }
  G.towerBuilt = true; towerAnim = 0.01; P.u.copy(moveOn(G.planet.landing, new THREE.Vector3(0, 0, 1), 4.5, G.planet.R)); P.f = tang(P.u, G.planet.landing.clone().sub(P.u));
  // 자원을 타워에 씀
  const used = G.inv.reduce((a, b) => a + b, 0); G.inv = G.inv.map(() => 0);
  ui.toast(`${icon('tower')} 자원 ${fmt(used)}개로 정복 타워를 쌓아요!`);
}
function spawnShip(instant) {
  ship = shipModel(); const u = moveOn(G.planet.landing, new THREE.Vector3(0.7, 0, 0.7), 3.6, G.planet.R); ship.userData.u = u; placeObj(ship, u, G.planet.R + 0.12 + (instant ? 0 : 20), 0); scene.add(ship); ship.userData.land = instant ? 0 : 1;
}
function stepTower(dt) {
  if (towerAnim > 0 && tower) {
    towerAnim += dt; const L = tower.userData.layers, k = Math.floor(towerAnim / 0.32);
    for (let i = 0; i < L.length; i++) { if (i <= k && !L[i].visible) { L[i].visible = true; L[i].scale.setScalar(0.3); sfx('build'); burst(L[i].getWorldPosition(new THREE.Vector3()), [G.planet.info.res[i % G.planet.info.res.length][2], '#ffffff'], 10, { sp: 4, up: 3 }); } if (L[i].visible) L[i].scale.lerp(_v.set(1, 1, 1), Math.min(1, dt * 10)); }
    if (k >= L.length + 1) { towerAnim = 0; sfx('win'); const info = G.planet.info; S.conquered.push({ n: info.n, name: info.name, biome: info.biome.name, hz: info.hz.length }); const bonus = Math.round(200 * (1 + info.n * 0.3) * (1 + info.hz.length * 0.5)); S.dust += bonus; ui.banner('행성 정복!', `${info.name} · 보너스 별가루 +${fmt(bonus)}`, icon('flag')); spawnShip(false); save(); }
  }
  if (ship && ship.userData.land > 0) { ship.userData.land = Math.max(0, ship.userData.land - dt * 0.6); placeObj(ship, ship.userData.u, G.planet.R + 0.12 + ship.userData.land * 20, 0); ship.userData.flame.visible = true; if (Math.random() < 0.5) emit(ship.position, '#ffb84a', { sp: 2, up: -3, life: 0.4 }); if (ship.userData.land === 0) { ship.userData.flame.visible = false; burst(ship.position, ['#ffffff', '#c8c8c8'], 20, { sp: 6, up: 2 }); } }
  else if (ship) ship.userData.flame.visible = false;
}
function doAction() {
  if (mode !== 'planet' || ui.open) return;
  if (canBuild()) { buildTower(false); return; }
  if (ship && ship.userData.land === 0 && surfDist(P.u, ship.userData.u, G.planet.R) < 4.6) launch();
}

// ================================================================= 우주 여행
let spaceT = 0, flyers = [], choices = null, travel = null;
function launch() {
  mode = 'space'; spaceT = 0; sfx('launch'); $('#hud').classList.add('hidden'); clearToolFx(); clearPickups();
  player.visible = false; if (petObj) petObj.visible = false;
  const n = G.planet.info.n + 1; choices = [0, 1, 2].map((i) => planetInfo(n, (S.seed0 + n * 101 + i * 7777 + Math.floor(Math.random() * 1000)) % 1e7));
  travel = { stage: 'lift', t: 0, from: ship.position.clone(), up: ship.userData.u.clone() };
}
function stepSpace(dt) {
  travel.t += dt;
  if (travel.stage === 'lift') {
    const h = travel.t * travel.t * 14; ship.position.copy(travel.from).addScaledVector(travel.up, h); ship.userData.flame.visible = true; emit(ship.position, '#ffb84a', { sp: 2, up: -4, life: 0.5 });
    camera.position.copy(travel.from).addScaledVector(travel.up, 10 + h * 0.7).add(new THREE.Vector3(8, 4, 8)); camera.up.copy(travel.up); camera.lookAt(ship.position);
    if (travel.t > 2.4) { travel.stage = 'cruise'; travel.t = 0; scene.remove(planetObjs.G); for (const h of hazards) h.dispose(); hazards = []; if (tower) scene.remove(tower); scene.remove(ship); setupCruise(); }
  } else if (travel.stage === 'cruise') {
    ship.position.set(0, Math.sin(T * 2) * 0.3, 0); ship.rotation.set(-Math.PI / 2 + Math.sin(T) * 0.05, 0, Math.sin(T * 1.3) * 0.1);
    camera.up.set(0, 1, 0); camera.position.set(Math.sin(T * 0.3) * 3, 3.5, 11); camera.lookAt(0, 0, -6);
    for (const f of flyers) { f.m.position.z += dt * f.v; f.m.rotation.y += dt * 0.4; if (f.m.position.z > 30) { f.m.position.z = -260; f.m.position.x = (rnd() - 0.5) * 120; f.m.position.y = (rnd() - 0.5) * 60; } }
    streaks.position.z = (streaks.position.z + dt * 120) % 200;
    if (travel.t > 1.6 && !travel.shown) { travel.shown = true; ui.choices(choices, (info) => { travel.stage = 'arrive'; travel.t = 0; travel.info = info; arrivePlanet(info); }); }
  } else if (travel.stage === 'arrive') {
    const k = Math.min(1, travel.t / 1.6); travel.orb.position.z = -120 + k * 112; travel.orb.scale.setScalar(0.2 + k * 0.8);
    ship.position.set(0, 0, -k * 4); camera.position.set(0, 3.5, 11); camera.lookAt(0, 0, -10);
    if (k >= 1) { endCruise(); player.visible = true; if (petObj) petObj.visible = true; loadPlanet(travel.info); travel = null; }
  }
  stepParts(dt);
}
let streaks = null;
function setupCruise() {
  ship = shipModel(); scene.add(ship); flyers = [];
  for (let i = 0; i < 9; i++) { const b = BIOMES[Math.floor(rnd() * BIOMES.length)], m = new THREE.Mesh(new THREE.IcosahedronGeometry(3 + rnd() * 6, 1), new THREE.MeshLambertMaterial({ color: b.g[0], flatShading: true })); m.position.set((rnd() < 0.5 ? -1 : 1) * (20 + rnd() * 40), (rnd() - 0.5) * 40, -260 * rnd()); scene.add(m); flyers.push({ m, v: 40 + rnd() * 40 }); }
  const N = 300, pos = new Float32Array(N * 6); for (let i = 0; i < N; i++) { const x = (rnd() - 0.5) * 80, y = (rnd() - 0.5) * 50, z = -rnd() * 200; pos.set([x, y, z, x, y, z + 3], i * 6); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); streaks = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#cfe8ff', transparent: true, opacity: 0.6 })); scene.add(streaks);
  scene.remove(space); space = buildSpace(scene, ['#02030c', '#141a3a']); sun.position.set(20, 30, 20); sun.target.position.set(0, 0, 0);
}
function arrivePlanet(info) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(info.R, 2), new THREE.MeshLambertMaterial({ color: info.biome.g[0], flatShading: true })); m.position.set(0, -2, -120); scene.add(m); travel.orb = m; flyers.push({ m, v: 0, keep: 1 }); }
function endCruise() { for (const f of flyers) scene.remove(f.m); flyers = []; if (streaks) scene.remove(streaks); streaks = null; if (ship) scene.remove(ship); ship = null; }

// ================================================================= 플레이어 · 카메라
function stepPlayer(dt) {
  const R = G.planet.R;
  P.inv = Math.max(0, P.inv - dt);
  if (P.faint > 0) { P.faint -= dt; player.userData.body.rotation.z = Math.sin(T * 10) * 0.1; if (P.faint <= 0) { P.u.set(0, 1, 0); P.u.copy(moveOn(P.u, new THREE.Vector3(0, 0, 1), 1.5, R)); G.hp = G.maxhp; P.knock.set(0, 0, 0); } }
  let ix = 0, iy = 0;
  if (!ui.open && P.faint <= 0) { if (keys.has('KeyW') || keys.has('ArrowUp')) iy += 1; if (keys.has('KeyS') || keys.has('ArrowDown')) iy -= 1; if (keys.has('KeyD') || keys.has('ArrowRight')) ix += 1; if (keys.has('KeyA') || keys.has('ArrowLeft')) ix -= 1; if (joy.id !== null) { ix += joy.x; iy -= joy.y; } if (keys.has('KeyQ')) rotCam(dt * 2); if (keys.has('KeyE')) rotCam(-dt * 2); }
  const m = Math.min(1, Math.hypot(ix, iy)); const right = new THREE.Vector3().crossVectors(P.cf, P.u);
  const sp = 6 * (1 + petAb('speed') / 100) * P.slow;
  if (m > 0.05) { const d = P.cf.clone().multiplyScalar(iy).addScaledVector(right, ix).normalize(); P.f.lerp(d, Math.min(1, dt * 12)).normalize(); P.f = tang(P.u, P.f); P.spd += (sp * m - P.spd) * Math.min(1, dt * 10); }
  else P.spd += (0 - P.spd) * Math.min(1, dt * 12);
  let nu = moveOn(P.u, P.f, P.spd * dt, R);
  if (P.knock.lengthSq() > 0.01) { nu = moveOn(nu, tang(nu, P.knock), P.knock.length() * dt, R); P.knock.multiplyScalar(Math.pow(0.02, dt)); }
  // 충돌 (장식 · 자원 · 타워 · 우주선)
  const obst = [...G.planet.solids, ...G.planet.nodes.filter((n) => n.alive && !n.dying && !n.fly && n.kind !== 'orb').map((n) => ({ u: n.u, r: n.rad }))];
  if (tower) obst.push({ u: G.planet.landing, r: 1.3 }); if (ship && ship.userData.u) obst.push({ u: ship.userData.u, r: 1.0 });
  for (const o of obst) { const d = surfDist(o.u, nu, R), min = o.r + 0.4; if (d < min) { const { v } = dirTo(o.u, P.f, nu); nu = moveOn(nu, v, min - d, R); } }
  P.u.copy(nu); P.cf = tang(P.u, P.cf); P.f = tang(P.u, P.f);
  // 그림
  P.phase += dt * (3 + P.spd * 2.2); const sw = Math.sin(P.phase) * Math.min(1, P.spd / 4) * 0.8, U = player.userData;
  U.legs[0].rotation.x = sw; U.legs[1].rotation.x = -sw; U.arms[0].rotation.x = -sw * 0.7;
  P.swing = Math.max(0, P.swing - dt); U.arms[1].rotation.x = actOn() ? -1.3 - Math.sin(T * 18) * (P.swing > 0 ? 0.6 : 0.1) : sw * 0.7;
  U.body.position.y = Math.abs(Math.sin(P.phase)) * 0.06 * Math.min(1, P.spd / 4);
  orient(player, P.u, P.f, R + 0.12);
  player.visible = P.inv <= 0 || Math.sin(T * 40) > 0;
}
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
function stepCamera(dt) {
  const R = G.planet.R, p = worldOf(P.u, 0), h = 9 * camZoom, back = 8.5 * camZoom;
  const want = p.clone().addScaledVector(P.u, h).addScaledVector(P.cf, -back);
  camPos.lerp(want, Math.min(1, dt * 6)); camLook.lerp(p.clone().addScaledVector(P.u, 1).addScaledVector(P.cf, 1.5), Math.min(1, dt * 8));
  camera.position.copy(camPos); camera.up.copy(P.u); camera.lookAt(camLook);
  sun.position.copy(p).addScaledVector(P.u, 30).addScaledVector(P.cf, -10).add(new THREE.Vector3(6, 0, 4)); sun.target.position.copy(p);
}
// 남은 자원 안내 화살표
function stepScout() {
  const left = G.planet.nodes.filter((n) => n.alive), k = Math.max(petAb('scout'), left.length <= 4 ? left.length : 0);
  const el = $('#scout'); if (!k || mode !== 'planet') { el.innerHTML = ''; return; }
  const R = G.planet.R, list = left.map((n) => ({ n, d: surfDist(P.u, n.u, R) })).sort((a, b) => a.d - b.d).slice(0, Math.round(k));
  el.innerHTML = list.map(({ n, d }) => { const v = worldOf(n.u, 1).project(camera); let x = (v.x * 0.5 + 0.5) * innerWidth, y = (-v.y * 0.5 + 0.5) * innerHeight; const off = v.z > 1 || x < 30 || x > innerWidth - 30 || y < 70 || y > innerHeight - 90; if (v.z > 1) { x = innerWidth - x; y = innerHeight - y; } x = clamp(x, 40, innerWidth - 40); y = clamp(y, 90, innerHeight - 110); return off || d > 6 ? `<div class="sc" style="left:${x}px;top:${y}px;--c:${n.col}">${icon('k_' + n.kind)}<b>${Math.round(d)}m</b></div>` : ''; }).join('');
}

// ================================================================= 메인 루프
let last = performance.now(), hudT = 0, saveT = 0, fpsA = 0, fpsN = 0, fpsT = 0;
function update(dt) {
  T += dt;
  if (mode === 'planet') {
    if (!G.paused) { stepPlayer(dt); if (P.faint <= 0) useTool(dt); stepNodes(dt); stepProjs(dt); stepPickups(dt); if (!G.towerBuilt) stepHazards(dt); else { P.slow = 1; $('#flare').classList.add('hidden'); sun.intensity = 2.4; } stepPet(dt); stepTower(dt); }
    stepParts(dt); stepCamera(dt);
    const at = G.planet.G.userData.atmo; if (at) { at.pts.rotation.y += dt * (at.kind === 'streak' || at.kind === 'wind' ? 0.25 : 0.03); at.pts.rotation.x += dt * 0.01; }
    if (G.planet.G.userData.water) G.planet.G.userData.water.scale.setScalar(1 + Math.sin(T) * 0.002);
    // 행동 버튼
    const near = ship && ship.userData.land === 0 && surfDist(P.u, ship.userData.u, G.planet.R) < 4.6;
    ui.action(canBuild() ? '정복 타워 짓기' : near ? '우주선 탑승' : null, canBuild() ? 'tower' : 'rocket');
    hudT -= dt; if (hudT <= 0) { hudT = 0.15; ui.hud(); stepScout(); }
    saveT -= dt; if (saveT <= 0) { saveT = 8; save(); }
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
  $('#title').classList.add('hidden'); $('#hud').classList.remove('hidden');
  G.equipTool(); G.equipPet();
  if (S.cur) loadPlanet(planetInfo(S.cur.n, S.cur.seed), S.cur); else loadPlanet(planetInfo(0, S.seed0));
  if (!hasSave) setTimeout(() => ui.toast(`${icon('hand')} ${touch ? '손 버튼을 누르고 있으면' : 'Space(또는 왼쪽 클릭)를 누르고 있으면'} 가까운 자원을 채집해요`), 2500);
  window.BioGoal?.show?.('cube-galaxy');
}
// 타이틀 배경 행성
{ const info = planetInfo(7, 4242); planetObjs = buildPlanet(info); scene.add(planetObjs.G); scene.remove(space); space = buildSpace(scene, info.biome.sky); sun.position.set(30, 40, 20); }
$('#bStart').addEventListener('click', () => { sfx('ui'); if (planetObjs && !G.planet) { scene.remove(planetObjs.G); planetObjs = null; } start(); });
$('#bStart').innerHTML = `${icon('rocket')}${hasSave ? '이어서 탐험' : '우주로 출발'}`;
if (hasSave) $('#tstat').innerHTML = `${icon('flag')}정복 ${S.conquered.length}개 · ${icon('dust')}${fmt(S.dust)}`;
$('#loading').classList.add('hidden'); $('#title').classList.remove('hidden');
addEventListener('pagehide', save);
requestAnimationFrame(frame);
window.CG = { G, P, get planet() { return G.planet; }, start, update, render: () => renderer.render(scene, camera), set act(v) { actHeld = v; }, keys, doAction, canBuild, loadPlanet, planetInfo, get mode() { return mode; }, ui, get pickups() { return pickups; }, rotCam };
