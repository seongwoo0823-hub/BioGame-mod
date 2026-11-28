// 에피토프 — 태초의 세포: 메인 (플레이어 조작 · 전투 · AI · 함정 · 상호작용 · 카메라 · 저장)
import * as THREE from 'three';
import { World } from './world.js';
import { Actor, Enemy, FX, Hazards, MOVES, ATK, actionPose, dressPlayer, weaponAR, spellPower, clamp, angDiff, rnd, GRAV } from './game.js';
import { POSE, locoPose, twoHand, buildRig, lookById } from './rig.js';
import { CLASSES, WEAPONS, SHIELDS, ARMOR, ARMOR_SLOTS, SLOT_SHARE, RINGS, SPELLS, ITEMS, ENEMIES, BOSSES, NPCS, AREAS, STATUS, maxHP, maxFP, maxST, maxLoad, levelCost } from './data.js';
import { UI } from './ui.js';

const $ = (s) => document.querySelector(s);
const SAVE_KEY = 'epitope1', PREF_KEY = 'epitopePrefs';
const prefs = { q: 'auto', snd: true, sens: 1, invertY: false };
try { Object.assign(prefs, JSON.parse(localStorage.getItem(PREF_KEY) || '{}')); } catch {}
const savePrefs = () => { try { localStorage.setItem(PREF_KEY, JSON.stringify(prefs)); } catch {} };
const touch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
document.body.classList.toggle('touch', touch);

// ================================================================= 렌더러
const canvas = $('#gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
const QMAX = prefs.q === 'low' ? 0.85 : prefs.q === 'high' ? 2 : 1.5;
let dpr = Math.min(devicePixelRatio || 1, QMAX); renderer.setPixelRatio(dpr);
renderer.shadowMap.enabled = prefs.q !== 'low'; renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 400);
const hemi = new THREE.HemisphereLight('#fff', '#444', 1.25); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff', 2.2); sun.castShadow = true; scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = c.bottom = -26; c.right = c.top = 26; c.near = 1; c.far = 120; sun.shadow.mapSize.set(prefs.q === 'high' ? 2048 : 1024, prefs.q === 'high' ? 2048 : 1024); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.04; }
const lampLight = new THREE.PointLight('#ffb04a', 0, 9); scene.add(lampLight);
function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.fov = innerWidth < innerHeight ? 72 : 58; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

const world = new World(scene), fx = new FX(scene), hz = new Hazards(scene, fx);

// ================================================================= 소리
let AC = null, amb = null;
function ac() { if (!prefs.snd) return null; try { AC ||= new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch { return null; } return AC; }
function tone(f, t0, d, type = 'sine', v = 0.1, f2, dest) { const A = ac(); if (!A) return; const o = A.createOscillator(), g = A.createGain(), t = A.currentTime + t0; o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(dest || A.destination); o.start(t); o.stop(t + d + 0.03); }
function noise(d, f, v = 0.1, q = 1, t0 = 0) { const A = ac(); if (!A) return; const n = A.sampleRate * d, b = A.createBuffer(1, n, A.sampleRate), ch = b.getChannelData(0); for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / n); const s = A.createBufferSource(); s.buffer = b; const bf = A.createBiquadFilter(); bf.type = 'bandpass'; bf.frequency.value = f; bf.Q.value = q; const g = A.createGain(); g.gain.value = v; s.connect(bf).connect(g).connect(A.destination); s.start(A.currentTime + t0); }
const SFX = {
  swing: () => noise(0.18, 1400, 0.12, 0.7), heavy: () => { noise(0.28, 700, 0.16, 0.6); }, hit: () => { noise(0.12, 500, 0.25, 1.2); tone(140, 0, 0.12, 'square', 0.06, 70); }, block: () => { tone(900, 0, 0.12, 'triangle', 0.1, 600); noise(0.08, 3000, 0.12, 3); },
  parry: () => { tone(1300, 0, 0.25, 'triangle', 0.14, 2000); tone(650, 0.03, 0.3, 'sine', 0.1); }, roll: () => noise(0.25, 300, 0.12, 0.8), hurt: () => { tone(220, 0, 0.2, 'sawtooth', 0.08, 110); noise(0.15, 400, 0.2); },
  step: () => noise(0.05, 200, 0.03, 1.5), drink: () => { tone(500, 0, 0.12, 'sine', 0.08, 700); tone(700, 0.15, 0.2, 'sine', 0.08, 1000); }, lamp: () => { [392, 523, 659, 784].forEach((f, i) => tone(f, i * 0.12, 0.6, 'triangle', 0.07)); },
  souls: () => tone(880, 0, 0.3, 'sine', 0.06, 1320), die: () => { tone(300, 0, 1.6, 'sawtooth', 0.08, 60); tone(150, 0.2, 1.6, 'sine', 0.1, 40); }, boss: () => { tone(80, 0, 1.4, 'sawtooth', 0.12, 50); noise(1.2, 200, 0.15, 0.5); },
  victory: () => { [262, 330, 392, 523, 659].forEach((f, i) => tone(f, i * 0.18, 1.2, 'triangle', 0.08)); }, ui: () => tone(700, 0, 0.05, 'triangle', 0.05), buy: () => { tone(660, 0, 0.1, 'triangle', 0.08); tone(990, 0.08, 0.15, 'triangle', 0.08); },
  cast: () => { tone(400, 0, 0.4, 'sine', 0.08, 1200); noise(0.3, 2400, 0.06, 2); }, boom: () => { noise(0.5, 120, 0.3, 0.5); tone(60, 0, 0.4, 'sine', 0.15, 30); }, roar: () => { tone(110, 0, 0.9, 'sawtooth', 0.1, 70); noise(0.9, 300, 0.18, 0.6); },
  trap: () => { tone(200, 0, 0.15, 'square', 0.06, 400); }, door: () => { noise(0.6, 150, 0.15, 0.6); }, crit: () => { noise(0.2, 600, 0.3, 1); tone(90, 0, 0.3, 'sine', 0.15, 45); },
};
function ambience(area) {
  const A = ac(); if (!A) return; if (amb) { try { amb.g.gain.linearRampToValueAtTime(0, A.currentTime + 1); const old = amb; setTimeout(() => old.o.forEach((o) => o.stop()), 1200); } catch {} amb = null; }
  const g = A.createGain(); g.gain.value = 0; g.connect(A.destination); g.gain.linearRampToValueAtTime(0.035, A.currentTime + 2);
  const o = AREAS[area].bgm.map((f, i) => { const os = A.createOscillator(); os.type = i ? 'triangle' : 'sine'; os.frequency.value = f / 2; const lfo = A.createOscillator(), lg = A.createGain(); lfo.frequency.value = 0.08 + i * 0.05; lg.gain.value = 3; lfo.connect(lg).connect(os.frequency); os.connect(g); os.start(); lfo.start(); return os; });
  amb = { g, o };
}

// ================================================================= 저장 상태
function fresh(clsId, diff) {
  const C = CLASSES.find((c) => c.id === clsId) || CLASSES[0];
  const S = { v: 1, cls: C.id, diff: diff || 'normal', st: { ...C.st }, souls: 0, weapons: [], shields: [], armor: {}, rings: [], spells: [...(C.spells || [])], items: { atp: 0, nadh: 0, home: 1, needle: 3 },
    eq: { rh: 0, lh: C.lh, armor: { head: C.armor, body: C.armor, arms: C.armor, legs: C.armor }, rings: [null, null], spell: C.spells ? C.spells[0] : null, quick: ['atp', 'nadh', 'home', 'needle'], qi: 0 },
    flask: { atp: 3, nadh: 1, lv: 0 }, mitoUsed: 0, lit: [], last: { area: 'wall', lamp: null }, bossDead: {}, altars: [], taken: [], doors: [], drop: null, met: {}, bought: {}, ng: 0, deaths: 0, time: 0, npcTalk: {}, ending: null, flaskNeed: 0 };
  S.weapons.push({ id: C.rh, up: 0 }); if (C.lh) S.shields.push(C.lh); S.armor[C.armor] = 1;
  return S;
}
function load() { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (s && s.v === 1) return s; } catch {} return null; }
let S = load();
function save() { if (!S) return; try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch {} try { const b = JSON.parse(localStorage.getItem('epitopeBest') || '{}'); b.lv = Math.max(b.lv || 0, level()); b.bosses = Math.max(b.bosses || 0, Object.keys(S.bossDead).length); b.ng = Math.max(b.ng || 0, S.ng + (S.ending ? 1 : 0)); localStorage.setItem('epitopeBest', JSON.stringify(b)); } catch {} }
const level = () => S ? Object.values(S.st).reduce((a, b) => a + b, 0) - 69 : 1;
const hard = () => (S.diff === 'easy' ? 0.8 : 1) * (1 + S.ng * 0.6);
const ringMod = (k) => (S.eq.rings || []).reduce((a, r) => a + ((r && RINGS[r][k]) || 0), 0);
function D() {
  let w = 0, def = 0, poise = 0;
  const W = S.weapons[S.eq.rh]; if (W) w += WEAPONS[W.id].w; if (S.eq.lh) w += SHIELDS[S.eq.lh].w;
  for (const [sl] of ARMOR_SLOTS) { const A = ARMOR[S.eq.armor[sl] || 'stem']; w += A.w * SLOT_SHARE[sl]; def += A.def * SLOT_SHARE[sl]; poise += A.poise * SLOT_SHARE[sl]; }
  const load = maxLoad(S.st.vit) * (1 + ringMod('load'));
  return { hp: Math.round(maxHP(S.st.vig) * (1 + ringMod('hp'))), fp: maxFP(S.st.att), st: maxST(S.st.end), w, load, ratio: w / load, def, poise: poise + S.st.vit * 0.4, red: def / (def + 55) };
}

// ================================================================= 캐릭터
const P = new Actor(scene, { player: true });
P.onLand = (fell) => { if (P.dead) return; if (fell > 4.5) { fx.burst(P.pos.x, P.pos.y + 0.1, P.pos.z, ['#ffffff', '#d8d0c0'], 10, { sp: 4, up: 2, life: 0.5 }); } if (fell > 16) { hurtPlayer(99999, { fall: true }); } else if (fell > 6) { hurtPlayer((fell - 6) * 70, { fall: true, unblock: true }); } if (P.act && P.act.name === 'plunge') P.act.landed = true; };
let enemies = [], npcs = [], bossFight = null, lockT = null, area = 'wall', stain = null, inMenu = false, T = 0, dead = false;
const stat = { hp: 0, fp: 0, st: 0, atp: 0, nadh: 0, stDelay: 0, status: { poison: 0, bleed: 0, fire: 0, virus: 0 }, poisoned: 0, burning: 0, virus: 0 };

function spawnEnemies() {
  for (const e of enemies) scene.remove(e.rig); enemies = []; hz.clear();
  for (const s of world.lv.enemies) { const e = new Enemy(scene, 'enemy', s.t, s, hard()); enemies.push(e); }
  for (const e of enemies) { e.draw(0); drawActor(e, 0.016); }
  const b = world.lv.boss; if (b && !S.bossDead[b.id]) { const e = new Enemy(scene, 'boss', b.id, b, hard()); e.rig.visible = true; enemies.push(e); e.st = 'sleep'; }
}
function spawnNPCs() { for (const n of npcs) scene.remove(n.rig); npcs = []; for (const s of world.lv.npcs) { const a = new Actor(scene, { npc: s.id }); lookById(a.J, 'npc', s.id); a.pos.set(s.x, s.y, s.z); a.yaw = s.yaw; a.home = a.pos.clone(); a.homeYaw = s.yaw; a.draw(0); npcs.push(a); } }

// ================================================================= 레벨 이동
function loadLevel(id, at) {
  area = id; world.build(id, S); bossFight = null; lockT = null;
  const A = AREAS[id]; hemi.color.set(A.hemi[0]); hemi.groundColor.set(A.hemi[1]); sun.color.set(A.light);
  spawnEnemies(); spawnNPCs();
  let sp = world.lv.spawn;
  if (at) { const l = world.lamps.find((q) => q.id === at); if (l) sp = [l.x + 1.4, l.y, l.z + 1.4, Math.atan2(-1.4, -1.4) + Math.PI]; }
  P.pos.set(sp[0], sp[1] + 0.05, sp[2]); P.yaw = sp[3] || 0; P.vel.set(0, 0, 0); P.fallY = P.pos.y; P.act = null; camYaw = P.yaw + Math.PI; camTgt.set(P.pos.x, P.pos.y + 1.55, P.pos.z); ui.bossBar(null);
  if (stain) { scene.remove(stain); stain = null; }
  if (S.drop && S.drop.area === id) { stain = new THREE.Group(); const m = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 8), new THREE.MeshBasicMaterial({ color: '#7aff9a', transparent: true, opacity: 0.8 })); m.position.y = 0.4; stain.add(m); stain.position.set(S.drop.x, S.drop.y, S.drop.z); scene.add(stain); }
  ambience(id); ui.banner(A.name, A.sub); save();
}
function refill() { const d = D(); stat.hp = d.hp; stat.fp = d.fp; stat.st = d.st; stat.atp = S.flask.atp; stat.nadh = S.flask.nadh; for (const k in stat.status) stat.status[k] = 0; stat.poisoned = stat.burning = stat.virus = 0; }
function rest(l) {
  S.last = { area, lamp: l.id }; refill(); spawnEnemies();
  for (const t of world.traps) resetTrap(t);
  P.act = { name: 'rest', def: { pose: 'rest' }, t: 0, hit: new Set() }; SFX.lamp(); save();
}

// ================================================================= 입력
const keys = new Set(), press = {}; let mouseDX = 0, mouseDY = 0, locked = false, camYaw = 0, camPitch = 0.28;
const joy = { id: null, ox: 0, oy: 0, x: 0, y: 0 }, camTouch = { id: null, x: 0, y: 0 };
const tap = (k) => { press[k] = T; };
const pressed = (k, win = 0.22) => { if (press[k] !== undefined && T - press[k] <= win) { delete press[k]; return true; } return false; };
let spaceT = -9;
const KEYMAP = { KeyJ: 'light', KeyK: 'heavy', KeyQ: 'parry', KeyR: 'use', KeyF: 'cast', KeyE: 'act', Tab: 'lock', KeyC: 'jump', ArrowUp: 'qprev', ArrowDown: 'qnext', KeyV: 'two', KeyI: 'menu', KeyM: 'menu' };
addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') return;
  if (e.code === 'Escape') { if (inMenu) ui.closeAll(); else if (mode === 'play') ui.openMenu('equip'); e.preventDefault(); return; }
  if (!keys.has(e.code) && KEYMAP[e.code]) tap(KEYMAP[e.code]);
  if (e.code === 'Space' && !keys.has('Space')) spaceT = T;
  keys.add(e.code); if (['Space', 'Tab', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
  if (KEYMAP[e.code] === 'menu' && mode === 'play' && !inMenu) ui.openMenu('equip');
});
addEventListener('keyup', (e) => { if (e.code === 'Space' && T - spaceT < 0.3) tap('roll'); keys.delete(e.code); });
addEventListener('blur', () => { keys.clear(); });
canvas.addEventListener('mousedown', (e) => {
  if (touch || mode !== 'play' || inMenu) return;
  if (!locked) { canvas.requestPointerLock?.(); return; }
  if (e.button === 0) tap('light'); else if (e.button === 2) tap('heavy'); else if (e.button === 1) tap('lock');
});
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('pointerlockchange', () => { locked = document.pointerLockElement === canvas; });
document.addEventListener('mousemove', (e) => { if (locked) { mouseDX += e.movementX; mouseDY += e.movementY; } });
canvas.addEventListener('pointerdown', (e) => {
  if (e.pointerType !== 'touch') return;
  if (e.clientX < innerWidth * 0.42 && joy.id === null) { Object.assign(joy, { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0 }); ui.joy(true, joy); }
  else if (camTouch.id === null) Object.assign(camTouch, { id: e.pointerId, x: e.clientX, y: e.clientY });
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerId === joy.id) { const dx = e.clientX - joy.ox, dy = e.clientY - joy.oy, d = Math.hypot(dx, dy), R = 58, k = d > R ? R / d : 1; joy.x = dx * k / R; joy.y = dy * k / R; ui.joy(true, joy); }
  else if (e.pointerId === camTouch.id) { mouseDX += (e.clientX - camTouch.x) * 1.6; mouseDY += (e.clientY - camTouch.y) * 1.6; camTouch.x = e.clientX; camTouch.y = e.clientY; }
});
const endTouch = (e) => { if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = 0; ui.joy(false, joy); } if (e.pointerId === camTouch.id) camTouch.id = null; };
canvas.addEventListener('pointerup', endTouch); canvas.addEventListener('pointercancel', endTouch);
const held = { block: false, sprint: false };
for (const b of document.querySelectorAll('[data-k]')) {
  const k = b.dataset.k;
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add('on'); if (k === 'roll') { held.sprint = true; spaceT = T; } else if (k === 'menu') { if (!inMenu) ui.openMenu('equip'); } else tap(k); if (k === 'block') held.block = true; });
  const up = () => { if (!b.classList.contains('on')) return; b.classList.remove('on'); if (k === 'block') held.block = false; if (k === 'roll') { held.sprint = false; if (T - spaceT < 0.3) tap('roll'); } };
  b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up);
}

// ================================================================= 피해
function hurtPlayer(raw, src = {}) {
  if (P.dead || dead) return false;
  const a = P.act;
  if (!src.fall && a && a.name === 'roll' && a.t > 0.03 && a.t < a.def.iframe) { if (!src.quiet) ui.float('회피', P.pos, '#cfe8ff'); return false; }
  if (a && a.name === 'rest') return false;
  const d = D();
  // 패링
  if (src.from && a && a.name === 'parry' && !src.unblock && a.t > 0.04 && a.t < 0.04 + a.def.window && src.parryable !== false) {
    const e = src.from; e.st = 'parried'; e.act = null; e.ptime = e.boss ? 1.4 : 2.2; SFX.parry(); ui.float('패링!', e.pos, '#ffe07a'); fx.burst(P.pos.x, P.pos.y + 1.3, P.pos.z, ['#ffe07a', '#ffffff'], 14, { sp: 6 }); return false;
  }
  // 막기
  const front = src.dir !== undefined ? Math.abs(angDiff(src.dir + Math.PI, P.yaw)) < 1.3 : true;
  let dmg = raw * (1 - d.red) * (S.diff === 'easy' ? 0.6 : 1) * (1 - ringMod('guard'));
  if (src.fx === 'fire') dmg *= 1 - ringMod('fire');
  if (P.blocking && S.eq.lh && front && !src.unblock && !src.fall) {
    const SH = SHIELDS[S.eq.lh]; const cost = raw * 0.55 * (1 - SH.stab / 100) + 6; stat.st -= cost; stat.stDelay = 0.8;
    SFX.block(); fx.burst(P.pos.x + Math.sin(P.yaw) * 0.5, P.pos.y + 1.2, P.pos.z + Math.cos(P.yaw) * 0.5, ['#ffe8a0', '#ffffff'], 8, { sp: 4 });
    if (stat.st < 0) { stat.st = 0; P.start('stagger', { pose: 'stagger', dur: 1.2 }); ui.float('자세 무너짐', P.pos, '#ff9a6a'); }
    dmg *= 1 - SH.guard / 100; if (src.fx && SH.res === src.fx) dmg *= 0.3;
    if (dmg < 1) return true;
  }
  stat.hp -= dmg; SFX.hurt(); ui.hurt(dmg);
  fx.burst(P.pos.x, P.pos.y + 1.2, P.pos.z, ['#ff5a6a', '#ffb0b8'], 10, { sp: 4 });
  if (src.fx && STATUS[src.fx]) { const res = (src.fx === 'poison' || src.fx === 'virus') && ringMod('poison') ? 0.25 : 1; stat.status[src.fx] = Math.min(100, stat.status[src.fx] + (src.build || 35) * res); }
  if (stat.hp <= 0) { die(); return true; }
  const hyper = a && a.name === 'atk' && a.def.armor && a.t < a.def.w + a.def.h;
  if (!src.fall && !hyper && (dmg > d.poise * 2.2 || src.knock || !a || a.name !== 'atk')) {
    if (src.knock || dmg > d.hp * 0.3) { P.start('stagger', { pose: 'stagger', dur: 0.95 }); if (src.dir !== undefined) { P.vel.x = Math.sin(src.dir) * 5; P.vel.z = Math.cos(src.dir) * 5; } }
    else P.start('hit', { pose: 'hit', dur: 0.42 });
  }
  return true;
}
function hurtEnemy(e, dmg, o = {}) {
  if (e.dead) return;
  if (e.st === 'sleep') return;
  e.hp -= dmg; SFX.hit(); ui.float(Math.round(dmg), e.pos.clone().setY(e.pos.y + e.h), o.crit ? '#ffd27a' : '#ffffff', o.crit ? 1.4 : 1);
  fx.burst(e.pos.x, e.pos.y + e.h * 0.6, e.pos.z, ['#ff5a6a', '#ffd0d8', '#ffffff'], o.crit ? 22 : 10, { sp: 5 });
  if (o.fx) { e.status[o.fx] = (e.status[o.fx] || 0) + 30; if (e.status[o.fx] >= 100) { e.status[o.fx] = 0; if (o.fx === 'bleed') { const b = e.maxhp * 0.12 + 90; e.hp -= b; ui.float('출혈 ' + Math.round(b), e.pos.clone().setY(e.pos.y + e.h + 0.4), '#ff3a4a', 1.2); fx.burst(e.pos.x, e.pos.y + e.h * 0.6, e.pos.z, ['#e83a4a'], 24, { sp: 7 }); } else e.poisonT = 12; } }
  if (e.st === 'idle' || e.st === 'return') { e.st = 'chase'; e.alert = 1; }
  if (e.hp <= 0) return killEnemy(e);
  if (!e.boss) { e.poise -= o.poise || dmg * 0.5; if (e.poise <= 0 || o.crit) { e.poise = e.poiseMax; e.start('hit', { pose: 'hit', dur: e.D.poise > 40 ? 0.55 : 0.7 }); } }
}
function killEnemy(e) {
  e.dead = true; e.act = { name: 'dead', def: { pose: 'dead' }, t: 0, hit: new Set() }; if (lockT === e) lockT = null;
  const souls = Math.round(e.D.souls * (1 + ringMod('greed')) * (1 + S.ng * 0.5));
  S.souls += souls; ui.souls(souls); SFX.souls();
  S.met[e.id] = 1;
  if (e.boss) return bossDown(e);
  if (e.id === 'mimic') giveItem({ weapon: ['chitinfist', 'cilirapier', 'marrowham', 'memstaff'][Math.floor(rnd() * 4)] });
  else if (rnd() < 0.18) giveItem({ item: rnd() < 0.5 ? 'enz1' : ['moss', 'needle', 'mem1', 'clot'][Math.floor(rnd() * 4)], n: 1 });
}
function bossDown(e) {
  const B = e.D; S.bossDead[e.id] = 1; bossFight = null; SFX.victory();
  ui.bossBar(null); ui.banner(e.id === 'macro' ? '관문지기를 쓰러뜨렸다' : e.id === 'luca' ? '태초의 세포가 잠들었다' : '왕의 소울을 손에 넣었다', B.name, 'gold');
  if (B.drop.wpn && !S.weapons.some((w) => w.id === B.drop.wpn)) S.weapons.push({ id: B.drop.wpn, up: 0 });
  if (B.drop.mito) S.items.mito = (S.items.mito || 0) + 1;
  if (B.drop.armor) S.armor[B.drop.armor] = 1;
  for (const f of world.fogs) if (f.boss === e.id) { f.dead = true; f.m.visible = false; if (f.c) f.c.off = true; }
  for (const l of world.lamps) if (l.afterBoss === e.id) { l.hidden = false; l.g.visible = true; }
  for (const p of world.portals) if (p.afterBoss === e.id) p.g.visible = true;
  if (e.id === 'luca') setTimeout(() => ui.ending(), 4000);
  save();
}
function die() {
  if (dead) return; dead = true; P.dead = true; stat.hp = 0; SFX.die(); S.deaths++;
  P.start('dead', { pose: 'dead', dur: 99 });
  S.drop = S.souls > 0 ? { area, x: P.pos.x, y: P.pos.y, z: P.pos.z, souls: S.souls } : null; S.souls = 0;
  if (bossFight) { bossFight = null; ui.bossBar(null); }
  ui.death();
  setTimeout(() => { dead = false; P.dead = false; refill(); const last = S.last; loadLevel(last.area, last.lamp); if (!last.lamp) { P.pos.set(...world.lv.spawn.slice(0, 3)); } save(); }, 3800);
}

// ================================================================= 아이템 주기
function giveItem(g, silent) {
  const out = [];
  if (g.item) { if (g.item === 'mito' || g.item === 'creatine' || ITEMS[g.item]) { S.items[g.item] = (S.items[g.item] || 0) + (g.n || 1); out.push(`${ITEMS[g.item].name}${(g.n || 1) > 1 ? ' ×' + g.n : ''}`); } }
  if (g.weapon && WEAPONS[g.weapon]) { S.weapons.push({ id: g.weapon, up: 0 }); out.push(WEAPONS[g.weapon].name); }
  if (g.shield && SHIELDS[g.shield]) { if (!S.shields.includes(g.shield)) S.shields.push(g.shield); out.push(SHIELDS[g.shield].name); }
  if (g.armor && ARMOR[g.armor]) { S.armor[g.armor] = 1; out.push(ARMOR[g.armor].name + ' 세트'); }
  if (g.ring && RINGS[g.ring]) { if (!S.rings.includes(g.ring)) S.rings.push(g.ring); out.push(RINGS[g.ring].name); }
  if (g.spell && SPELLS[g.spell]) { if (!S.spells.includes(g.spell)) S.spells.push(g.spell); out.push(SPELLS[g.spell].name); }
  if (g.souls) { S.souls += g.souls; out.push('항원 조각 ' + g.souls); }
  if (out.length && !silent) ui.pickup(out);
  return out;
}

// ================================================================= 플레이어 행동
const rollDef = () => { const r = D().ratio; return r < 0.3 ? { pose: 'roll', dur: 0.62, iframe: 0.4, dist: 4.4, st: 18 } : r < 0.7 ? { pose: 'roll', dur: 0.7, iframe: 0.33, dist: 3.8, st: 20 } : r <= 1 ? { pose: 'roll', dur: 0.9, iframe: 0.22, dist: 2.4, st: 24 } : null; };
let combo = 0, comboT = 0, trail = null;
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _v = new THREE.Vector3();
function playerUpdate(dt) {
  const d = D();
  // 입력 방향 (카메라 기준)
  let ix = 0, iy = 0;
  if (!inMenu) { if (keys.has('KeyW')) iy += 1; if (keys.has('KeyS')) iy -= 1; if (keys.has('KeyD')) ix += 1; if (keys.has('KeyA')) ix -= 1; if (joy.id !== null) { ix += joy.x; iy -= joy.y; } }
  const im = Math.min(1, Math.hypot(ix, iy)); if (im > 0) { const n = Math.hypot(ix, iy); ix /= n; iy /= n; }
  const fx_ = -Math.sin(camYaw), fz_ = -Math.cos(camYaw), rx = Math.cos(camYaw), rz = -Math.sin(camYaw);
  const mx = (rx * ix + fx_ * iy) * im, mz = (rz * ix + fz_ * iy) * im, moveYaw = Math.atan2(mx, mz);
  P.blocking = false;
  const a = P.act;
  if (a) {
    a.t += dt;
    const done = a.def.dur !== undefined ? a.t >= a.def.dur : a.t >= a.def.w + a.def.h + a.def.r;
    switch (a.name) {
      case 'roll': { const sp = a.def.dist / a.def.dur * (a.t < a.def.dur * 0.8 ? 1 : 0.3); P.vel.x = Math.sin(a.dir) * sp; P.vel.z = Math.cos(a.dir) * sp; P.yaw = a.dir; break; }
      case 'backstep': { const sp = a.t < 0.3 ? -5 : 0; P.vel.x = Math.sin(P.yaw) * sp; P.vel.z = Math.cos(P.yaw) * sp; break; }
      case 'atk': {
        const df = a.def;
        if (a.t < df.w * 0.8) { const ty = lockT && !lockT.dead ? Math.atan2(lockT.pos.x - P.pos.x, lockT.pos.z - P.pos.z) : im > 0.2 ? moveYaw : P.yaw; P.turnTo(ty, dt * 10); }
        const act = a.t >= df.w && a.t < df.w + df.h, sp = act ? (df.root || 0) / df.h : 0; P.vel.x = Math.sin(P.yaw) * sp; P.vel.z = Math.cos(P.yaw) * sp;
        if (act) { if (!a.trail) { a.trail = fx.slash(WEAPONS[S.weapons[S.eq.rh]?.id]?.fx === 'fire' ? '#ffb070' : '#e8f4ff'); df.heavy ? SFX.heavy() : SFX.swing(); } if (P.bladePts(_a, _b)) fx.trailPush(a.trail, _a, _b); playerHits(a); }
        else if (a.trail) { a.trail.fade = 1; a.trail = null; }
        if (df.shock && act && !a.shocked) { a.shocked = 1; const f = P.facing(); hz.zone({ x: P.pos.x + f.x * 2, y: P.pos.y, z: P.pos.z + f.z * 2, r: df.shock, delay: 0.01, dur: 0.15, col: '#ffd890', owner: 'player', dmg: weaponAR(S, S.eq.rh) * 0.4 }); }
        // 콤보 이어가기
        if (a.t > df.w + df.h + df.r * 0.3 && pressed('light')) { startAttack(false); return; }
        if (a.t > df.w + df.h + df.r * 0.4 && pressed('roll')) { if (tryRoll(im, moveYaw)) return; }
        break;
      }
      case 'riposte': { if (a.t > 0.35 && !a.done) { a.done = 1; const crit = MOVES[P.wcls].crit; hurtEnemy(a.def.target, weaponAR(S, S.eq.rh) * crit, { crit: true }); SFX.crit(); } P.vel.x = P.vel.z = 0; break; }
      case 'drink': { P.vel.x *= 0.8; P.vel.z *= 0.8; if (a.t > 0.6 && !a.done) { a.done = 1; if (a.def.kind === 'atp') { stat.hp = Math.min(d.hp, stat.hp + 300 + S.flask.lv * 70); fx.burst(P.pos.x, P.pos.y + 1, P.pos.z, ['#ffb04a', '#fff0b0'], 18, { sp: 2, up: 3 }); } else { stat.fp = Math.min(d.fp, stat.fp + 90 + S.flask.lv * 15); fx.burst(P.pos.x, P.pos.y + 1, P.pos.z, ['#7ab8ff', '#e0f0ff'], 18, { sp: 2, up: 3 }); } SFX.drink(); } break; }
      case 'cast': { P.vel.x *= 0.7; P.vel.z *= 0.7; if (a.t > 0.42 && !a.done) { a.done = 1; castSpell(a.def.spell); } break; }
      case 'use': { P.vel.x *= 0.7; P.vel.z *= 0.7; if (a.t > 0.3 && !a.done) { a.done = 1; useItemNow(a.def.item); } break; }
      case 'parry': case 'hit': case 'stagger': P.vel.x *= Math.pow(0.02, dt); P.vel.z *= Math.pow(0.02, dt); break;
      case 'plunge': { if (P.ground || a.landed) { if (!a.done) { a.done = 1; SFX.boom(); for (const e of enemies) if (!e.dead && e.pos.distanceTo(P.pos) < 2.4 + e.r) hurtEnemy(e, weaponAR(S, S.eq.rh) * 2.6, { crit: true }); fx.burst(P.pos.x, P.pos.y + 0.2, P.pos.z, ['#ffffff', '#ffd27a'], 20, { sp: 7, up: 2 }); } if (a.t > 0.5) P.act = null; } break; }
      case 'rest': P.vel.x = P.vel.z = 0; if (im > 0.3 || pressed('roll') || pressed('light')) P.act = null; break;
      case 'dead': P.vel.x = P.vel.z = 0; break;
    }
    if (P.act === a && done && a.name !== 'dead' && a.name !== 'rest' && a.name !== 'plunge') { if (a.trail) a.trail.fade = 1; P.act = null; }
  }
  if (!P.act && !P.dead) {
    // 자유 이동
    held.sprint = touch ? held.sprint : keys.has('Space');
    const sprint = held.sprint && im > 0.3 && stat.st > 1 && T - spaceT > 0.3;
    const blockHeld = (keys.has('ShiftLeft') || keys.has('ShiftRight') || held.block) && !inMenu;
    P.blocking = blockHeld && !!S.eq.lh;
    const over = d.ratio > 1;
    let sp = (sprint ? 6.4 : 4.1) * (P.blocking ? 0.55 : 1) * (over ? 0.6 : 1);
    if (sprint) { stat.st -= 13 * dt; stat.stDelay = 0.4; }
    const tx = mx * sp, tz = mz * sp, kk = P.ground ? 12 : 3;
    P.vel.x += (tx - P.vel.x) * Math.min(1, dt * kk); P.vel.z += (tz - P.vel.z) * Math.min(1, dt * kk);
    if (lockT && !lockT.dead && !sprint) P.turnTo(Math.atan2(lockT.pos.x - P.pos.x, lockT.pos.z - P.pos.z), dt * 10);
    else if (im > 0.15) P.turnTo(moveYaw, dt * 12);
    // 행동 시작
    if (inMenu) {}
    else if (!P.ground && pressed('light')) { P.start('plunge', { pose: 'plunge', dur: 9 }); }
    else if (pressed('light')) { if (!tryCrit()) startAttack(false); }
    else if (pressed('heavy')) startAttack(true);
    else if (pressed('jump') && P.ground && stat.st > 10) { P.vel.y = 7.2; P.ground = false; stat.st -= 12; stat.stDelay = 0.6; P.vel.x *= 1.15; P.vel.z *= 1.15; }
    else if (pressed('roll', 0.3)) tryRoll(im, moveYaw);
    else if (pressed('parry') && S.eq.lh && SHIELDS[S.eq.lh].parry > 0 && stat.st > 10) { stat.st -= 18; stat.stDelay = 0.8; P.start('parry', { pose: 'parry', dur: 0.62, window: SHIELDS[S.eq.lh].parry * (1 + ringMod('parry')) }); }
    else if (pressed('use')) quickUse();
    else if (pressed('cast')) trySpell();
  }
  // 스태미나·상태
  stat.stDelay -= dt; if (stat.stDelay <= 0) stat.st = Math.min(d.st, stat.st + 55 * (P.blocking ? 0.35 : 1) * (1 + ringMod('stamRegen')) * dt);
  stat.hp = Math.min(stat.hp, d.hp); stat.fp = Math.min(stat.fp, d.fp);
  for (const k of ['poison', 'bleed', 'fire', 'virus']) {
    if (stat.status[k] >= 100) { stat.status[k] = 0; if (k === 'bleed') { const b = d.hp * 0.25; stat.hp -= b; ui.float('출혈', P.pos, '#ff3a4a'); fx.burst(P.pos.x, P.pos.y + 1, P.pos.z, ['#e83a4a'], 22, { sp: 6 }); if (stat.hp <= 0) die(); } if (k === 'poison') stat.poisoned = 20; if (k === 'fire') stat.burning = 6; if (k === 'virus') { stat.virus = 1; ui.float('감염! 최대 체력 감소', P.pos, '#c84aff'); } }
    stat.status[k] = Math.max(0, stat.status[k] - dt * 6);
  }
  if (stat.poisoned > 0) { stat.poisoned -= dt; stat.hp -= 9 * dt; if (stat.hp <= 0) die(); }
  if (stat.burning > 0) { stat.burning -= dt; stat.hp -= 22 * dt * (1 - ringMod('fire')); if (stat.hp <= 0) die(); }
  if (stat.virus) stat.hp = Math.min(stat.hp, d.hp * 0.7);
  P.physics(dt, world);
  if (P.pos.y < world.lv.killY && !dead) die();
  if (bossFight) { const [x0, z0, x1, z1] = bossFight.arena; P.pos.x = clamp(P.pos.x, x0 + 0.5, x1 - 0.5); P.pos.z = clamp(P.pos.z, z0 + 0.5, z1 - 0.5); }
}
function tryRoll(im, moveYaw) {
  const r = rollDef(); if (stat.st < 4) return false;
  if (!r || im < 0.2) { stat.st -= 12; stat.stDelay = 0.6; P.start('backstep', { pose: 'backstep', dur: 0.45 }); SFX.roll(); return true; }
  stat.st -= r.st; stat.stDelay = 0.7; P.start('roll', r, { dir: moveYaw }); SFX.roll(); return true;
}
function startAttack(heavy) {
  const W = S.weapons[S.eq.rh], cls = W ? WEAPONS[W.id].cls : 'fist', set = MOVES[cls];
  if (stat.st <= 2) return;
  let def;
  if (heavy) { def = { ...set.heavy, heavy: true }; combo = 0; }
  else { if (T - comboT > 1.1) combo = 0; def = { ...set.light[combo % set.light.length] }; combo++; comboT = T; }
  const wt = WEAPONS[W?.id || 'calclub'].w; const slow = 1 + Math.max(0, wt - 6) * 0.015 - Math.min(0.12, Math.max(0, S.st.dex - 12) * 0.004);
  def.w *= slow; def.r *= slow; def.two = def.two || cls === 'greatsword' || cls === 'ultra' || cls === 'scythe';
  stat.st -= def.st || 18; stat.stDelay = 0.7;
  P.start('atk', def);
}
function tryCrit() {
  for (const e of enemies) {
    if (e.dead || e.st === 'sleep') continue;
    const dx = e.pos.x - P.pos.x, dz = e.pos.z - P.pos.z, dist = Math.hypot(dx, dz); if (dist > 1.9 + e.r || Math.abs(e.pos.y - P.pos.y) > 1) continue;
    const toE = Math.atan2(dx, dz); if (Math.abs(angDiff(toE, P.yaw)) > 0.8) continue;
    const behind = Math.abs(angDiff(Math.atan2(-dx, -dz), e.yaw)) > 2.1;
    if (e.st === 'parried' || (behind && !e.boss && e.st !== 'parried' && (!e.act || e.act.name !== 'atk'))) {
      const lbl = e.st === 'parried' ? '치명타' : '백스탭'; P.yaw = toE; P.start('riposte', { pose: 'riposte', dur: 1.0, target: e }); e.st = 'riposted'; e.act = null; e.ptime = 1.4; ui.float(lbl, e.pos, '#ffd27a');
      return true;
    }
  }
  return false;
}
function playerHits(a) {
  const df = a.def, W = S.weapons[S.eq.rh], ar = weaponAR(S, S.eq.rh), fxk = W ? WEAPONS[W.id].fx : null;
  for (const e of enemies) {
    if (e.dead || a.hit.has(e) || e.st === 'sleep') continue;
    const dx = e.pos.x - P.pos.x, dz = e.pos.z - P.pos.z, dist = Math.hypot(dx, dz) - e.r;
    if (dist > df.range + (P.wlen || 1) * 0.2) continue;
    if (Math.abs(e.pos.y + e.h * 0.5 - (P.pos.y + 1)) > e.h * 0.6 + 1) continue;
    if (Math.abs(angDiff(Math.atan2(dx, dz), P.yaw)) * 57.3 > df.arc / 2 + 8) continue;
    a.hit.add(e);
    let dmg = ar * df.dmg * (df.two && !S.eq.lh ? 1.1 : 1);
    if (e.shield && !e.act && e.st === 'chase' && Math.abs(angDiff(Math.atan2(-dx, -dz), e.yaw)) < 0.9 && rnd() < 0.5) { dmg *= 0.25; SFX.block(); ui.float('막힘', e.pos.clone().setY(e.pos.y + e.h), '#c8d0e8'); }
    hurtEnemy(e, dmg, { fx: fxk === 'bleed' || fxk === 'poison' ? fxk : null, poise: dmg * (df.heavy ? 1.2 : 0.6) });
  }
}
function quickUse() {
  const id = S.eq.quick[S.eq.qi]; if (!id) return;
  if (id === 'atp') { if (stat.atp <= 0) { ui.float('비었다', P.pos, '#aaa'); return; } stat.atp--; P.start('drink', { pose: 'drink', dur: 1.05, kind: 'atp' }); return; }
  if (id === 'nadh') { if (stat.nadh <= 0) { ui.float('비었다', P.pos, '#aaa'); return; } stat.nadh--; P.start('drink', { pose: 'drink', dur: 1.05, kind: 'nadh' }); return; }
  if (!(S.items[id] > 0)) return;
  P.start('use', { pose: ITEMS[id].use === 'throw' ? 'cast' : 'drink', dur: 0.7, item: id });
}
function useItemNow(id) {
  const I = ITEMS[id]; if (!(S.items[id] > 0)) return; S.items[id]--;
  if (I.use === 'souls') { S.souls += I.v; ui.souls(I.v); SFX.souls(); }
  else if (I.use === 'home') { setTimeout(() => { refill(); loadLevel(S.last.area, S.last.lamp); }, 600); fx.burst(P.pos.x, P.pos.y + 1, P.pos.z, ['#c8b8ff', '#ffffff'], 30, { sp: 2, up: 4 }); }
  else if (I.use === 'cure') { if (I.cure === 'poison') { stat.poisoned = 0; stat.status.poison = 0; } if (I.cure === 'bleed') stat.status.bleed = 0; if (I.cure === 'fire') { stat.burning = 0; stat.status.fire = 0; } if (I.cure === 'virus') { stat.virus = 0; stat.status.virus = 0; } SFX.drink(); }
  else if (I.use === 'throw') { const f = P.facing(); let dir = new THREE.Vector3(f.x, 0.08, f.z); if (lockT) dir = lockT.pos.clone().add(new THREE.Vector3(0, lockT.h * 0.5, 0)).sub(P.pos.clone().add(new THREE.Vector3(0, 1.4, 0))).normalize(); hz.shoot({ pos: P.pos.clone().add(new THREE.Vector3(0, 1.4, 0)), vel: dir.multiplyScalar(18), dmg: I.dmg * (1 + S.ng * 0.3), owner: 'player', col: id === 'peroxide' ? '#e8f8ff' : '#d8d8e0', r: id === 'peroxide' ? 0.16 : 0.07, grav: id === 'peroxide' ? 9 : 2, boom: id === 'peroxide' ? 2 : 0, fx: I.fx }); }
  if (S.items[id] <= 0 && !['atp', 'nadh'].includes(id)) { /* 빈 칸 유지 */ }
}
function trySpell() {
  const sp = S.eq.spell && SPELLS[S.eq.spell]; const pw = spellPower(S);
  if (!sp) { ui.float('마법이 없다', P.pos, '#aaa'); return; } if (!pw) { ui.float('지팡이가 필요하다', P.pos, '#aaa'); return; }
  if (stat.fp < sp.fp) { ui.float('집중력 부족', P.pos, '#7ab8ff'); return; }
  stat.fp -= sp.fp; P.start('cast', { pose: 'cast', w: 0.42, h: 0.1, r: 0.45, spell: S.eq.spell });
}
function castSpell(id) {
  const sp = SPELLS[id], pw = spellPower(S) * sp.pow; SFX.cast();
  const origin = P.pos.clone().add(new THREE.Vector3(0, 1.4, 0)), f = P.facing();
  if (sp.kind === 'bolt') { let dir = new THREE.Vector3(f.x, 0, f.z); if (lockT) dir = lockT.pos.clone().add(new THREE.Vector3(0, lockT.h * 0.5, 0)).sub(origin).normalize(); hz.shoot({ pos: origin.add(dir.clone().multiplyScalar(0.6)), vel: dir.multiplyScalar(20), dmg: pw, owner: 'player', col: '#9ad8ff', r: 0.18, home: lockT }); }
  if (sp.kind === 'burst') hz.zone({ x: P.pos.x, y: P.pos.y, z: P.pos.z, r: 3.4, delay: 0.25, dur: 0.2, col: '#c8f0ff', owner: 'player', dmg: pw });
  if (sp.kind === 'heal') { stat.hp = Math.min(D().hp, stat.hp + 260 + pw); stat.virus = 0; fx.burst(P.pos.x, P.pos.y + 1, P.pos.z, ['#a8ffc8', '#ffffff'], 30, { sp: 3, up: 4 }); }
  if (sp.kind === 'grab') hz.zone({ x: P.pos.x + f.x * 2.6, y: P.pos.y, z: P.pos.z + f.z * 2.6, r: 1.8, delay: 0.3, dur: 0.2, col: '#ffe0a0', owner: 'player', dmg: pw });
  if (sp.kind === 'storm') for (let i = 0; i < 7; i++) { const a = P.yaw + (i - 3) * 0.35, rr = 3 + (i % 3) * 1.6; hz.zone({ x: P.pos.x + Math.sin(a) * rr, y: P.pos.y, z: P.pos.z + Math.cos(a) * rr, r: 1.8, delay: 0.3 + i * 0.08, dur: 0.2, col: '#ff9ac8', owner: 'player', dmg: pw * 0.6 }); }
}

// ================================================================= 적 AI
function enemyUpdate(e, dt) {
  e.t += dt;
  if (e.dead) { if (e.act) { e.act.t += dt; if (e.act.t > 2.2) { e.rig.position.y -= dt * 0.8; if (e.act.t > 4) e.rig.visible = false; } } return; }
  if (e.st === 'sleep') { e.vel.x = e.vel.z = 0; e.physics(dt, world); return; }
  const dx = P.pos.x - e.pos.x, dz = P.pos.z - e.pos.z, dist = Math.hypot(dx, dz), dy = P.pos.y - e.pos.y, toP = Math.atan2(dx, dz);
  if (e.poisonT > 0) { e.poisonT -= dt; e.hp -= e.maxhp * 0.012 * dt + 4 * dt; if (e.hp <= 0) return killEnemy(e); }
  e.cd -= dt; if (e.leapT > 0) { e.leapT -= dt; if (e.ground && e.leapT < 0.7) e.leapT = 0; }
  let mv = 0, my = e.yaw;
  if (e.act) {
    const a = e.act; a.t += dt; const df = a.def;
    if (a.name === 'atk') {
      if (a.t < df.w * 0.85) e.turnTo(toP, dt * (e.boss ? 3.2 : 4.5));
      const act = a.t >= df.w && a.t < df.w + df.h;
      if (act) {
        if (df.root) { const sp = df.root * e.s / df.h; e.vel.x = Math.sin(e.yaw) * sp; e.vel.z = Math.cos(e.yaw) * sp; if (df.leap && !a.leapt) { a.leapt = 1; e.vel.y = 6; } }
        if (!a.fired) { a.fired = 1; enemyFire(e, df, toP, dist); if (!df.ranged && !df.special) SFX.swing(); }
        if (!df.ranged && !df.special && !a.hitP && dist - P.r <= df.range * e.s && Math.abs(angDiff(toP, e.yaw)) * 57.3 <= df.arc / 2 + 10 && Math.abs(dy) < 1.4 * e.s) {
          a.hitP = true; hurtPlayer(e.D.dmg * df.dmg * e.dmgMul * (e.phase2 ? 1.1 : 1), { dir: e.yaw, from: e, unblock: df.unblock, knock: df.knock || (e.boss && df.dmg > 1.3), fx: e.D.fx, build: 30 });
        }
        if (df.tent && e.wpn) e.wpn.scale.z = 1 + (a.t - df.w) / df.h * 2.5;
      } else { if (!(e.leapT > 0)) { e.vel.x *= 0.8; e.vel.z *= 0.8; } if (e.wpn && e.wpn.scale.z !== 1) e.wpn.scale.z = 1; }
      if (a.t >= df.w + df.h + df.r) { e.act = null; if (a.chain && a.ci + 1 < a.chain.length) { const nx = a.chain[a.ci + 1]; e.start('atk', ATK[nx], { chain: a.chain, ci: a.ci + 1 }); } else e.cd = e.boss ? 0.6 + rnd() * 0.8 : 0.9 + rnd() * 1.4; }
    } else { // 피격·자세 무너짐
      e.vel.x *= 0.85; e.vel.z *= 0.85;
      if (a.t >= (a.def.dur || 0.6)) e.act = null;
    }
  } else if (e.st === 'parried' || e.st === 'riposted') {
    e.ptime -= dt; e.vel.x *= 0.8; e.vel.z *= 0.8; if (e.ptime <= 0) e.st = 'chase';
  } else if (e.st === 'idle') {
    e.vel.x *= 0.8; e.vel.z *= 0.8;
    if (!e.boss && dist < (e.D.ranged ? 15 : 11) && Math.abs(dy) < 4 && !dead && !world.blocked(e.pos, P.pos)) { e.st = 'chase'; e.alert = 1; ui.float('!', e.pos.clone().setY(e.pos.y + e.h + 0.3), '#ffd27a'); }
  } else if (e.st === 'return') {
    const hx = e.home.x - e.pos.x, hzz = e.home.z - e.pos.z, hd = Math.hypot(hx, hzz);
    if (hd < 0.6) { e.st = 'idle'; e.hp = e.maxhp; e.yaw = e.homeYaw; } else { mv = e.spd; my = Math.atan2(hx, hzz); }
    if (dist < 6 && !dead) e.st = 'chase';
  } else if (e.st === 'chase') {
    if (dead) { e.st = 'return'; }
    else if (!e.boss && e.pos.distanceTo(e.home) > 30) { e.st = 'return'; }
    else {
      const moves = (e.phase2 && e.D.mv2) || e.D.mv;
      e.turnTo(toP, dt * 5);
      if (e.cd <= 0 && Math.abs(dy) < 3 * e.s + 1) {
        const opts = moves.filter((m) => { const df = ATK[m]; if (df.chain) return dist < 3 * e.s; return df.ranged ? dist > 3.5 && dist < df.range : dist < df.range * e.s + 0.4; });
        if (opts.length) { const m = opts[Math.floor(rnd() * opts.length)], df = ATK[m]; if (df.chain) e.start('atk', ATK[df.chain[0]], { chain: df.chain, ci: 0 }); else e.start('atk', df); }
      }
      if (!e.act) {
        const keep = e.D.ranged ? 7 : 1.5 * e.s;
        if (e.onTop) mv = 0;
        else if (dist > keep + 0.4) { mv = e.spd * (dist > 8 ? 1.25 : 1); my = toP; }
        else if (e.D.ranged && dist < keep - 2) { mv = e.spd * 0.8; my = toP + Math.PI; }
        else { e.strafe += dt; mv = e.spd * 0.45; my = toP + Math.PI / 2 * (Math.sin(e.t * 0.7 + e.home.x) > 0 ? 1 : -1); }
      }
    }
  }
  if (mv > 0) {
    const nx = e.pos.x + Math.sin(my) * mv * 0.35, nz = e.pos.z + Math.cos(my) * mv * 0.35, g = world.ground(nx, nz, e.pos.y + 0.4, 0.8);
    if (g.y < e.pos.y - 1.4 && !e.boss) mv = 0;
    const kx = Math.sin(my) * mv, kz = Math.cos(my) * mv; e.vel.x += (kx - e.vel.x) * Math.min(1, dt * 8); e.vel.z += (kz - e.vel.z) * Math.min(1, dt * 8);
  } else if (!e.act) { e.vel.x *= 0.8; e.vel.z *= 0.8; }
  e.physics(dt, world, { noGrav: e.float && false });
  if (e.pos.y < world.lv.killY) { e.hp = 0; killEnemy(e); }
  if (bossFight && e.boss) { const [x0, z0, x1, z1] = bossFight.arena; e.pos.x = clamp(e.pos.x, x0 + e.r, x1 - e.r); e.pos.z = clamp(e.pos.z, z0 + e.r, z1 - e.r); }
  // 보스 2페이즈
  if (e.boss && !e.phase2 && e.hp < e.maxhp * 0.5) { e.phase2 = true; e.act = null; e.start('roar', { pose: 'raise', dur: 1.6 }); SFX.roar(); ui.banner2(e.D.name, '분노한다'); fx.burst(e.pos.x, e.pos.y + e.h * 0.6, e.pos.z, ['#ff5a8a', '#ffd27a', '#ffffff'], 40, { sp: 9, up: 6 }); e.spd *= 1.15; if (e.id === 'macro') { const t = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.12, 6, 12), new THREE.MeshToonMaterial({ color: '#e8b0c0' })); t.position.set(0, 0.2, 0.2); e.J.chest.add(t); } }
}
function enemyFire(e, df, toP, dist) {
  const o = e.pos.clone().add(new THREE.Vector3(0, e.h * 0.75, 0)), tgt = P.pos.clone().add(new THREE.Vector3(0, 1, 0)), dmg = e.D.dmg * df.dmg * e.dmgMul;
  if (df.proj === 'spore') { const dir = tgt.clone().sub(o).normalize(); hz.shoot({ pos: o, vel: dir.multiplyScalar(11), dmg, owner: 'enemy', col: e.D.fx === 'virus' ? '#ff6ad8' : e.D.fx === 'bleed' ? '#ff4a5a' : '#b8ff6a', fx: e.D.fx, from: e }); SFX.cast(); }
  if (df.proj === 'cloud' || df.proj === 'bomb') { const t = Math.max(0.6, dist / 9), v = tgt.clone().sub(o); v.x /= t; v.z /= t; v.y = (v.y + 0.5 * 12 * t * t) / t; hz.shoot({ pos: o, vel: v, dmg, owner: 'enemy', col: df.proj === 'bomb' ? '#ff9a3a' : '#c8ff7a', grav: 12, boom: df.proj === 'bomb' ? 2.4 : 2.0, fx: df.proj === 'bomb' ? 'fire' : 'poison', from: e, r: 0.26 }); }
  const sp = df.special; if (!sp) return; const bd = e.D.dmg * e.dmgMul;
  if (sp === 'rain') { SFX.cast(); for (let i = 0; i < 12; i++) { const a = rnd() * Math.PI * 2, r = rnd() * 7; hz.zone({ x: P.pos.x + Math.cos(a) * r, y: P.pos.y, z: P.pos.z + Math.sin(a) * r, r: 1.4, delay: 1.1 + rnd() * 0.8, dur: 0.25, col: e.id === 'luca' ? '#ffb04a' : '#b8ff6a', owner: 'enemy', dmg: bd * 0.7, fx: 'poison', rain: 1 }); } }
  if (sp === 'line') { SFX.boom(); const a = toP; for (let i = 1; i <= 8; i++) hz.zone({ x: e.pos.x + Math.sin(a) * i * 1.6, y: e.pos.y, z: e.pos.z + Math.cos(a) * i * 1.6, r: 1.1, delay: 0.25 + i * 0.09, dur: 0.25, col: '#c8ff7a', owner: 'enemy', dmg: bd * 0.9, spike: 1 }); }
  if (sp === 'orbs') { SFX.cast(); for (let i = 0; i < 5; i++) { const a = e.yaw + (i - 2) * 0.5; hz.shoot({ pos: o.clone().add(new THREE.Vector3(Math.sin(a) * 1.5, 0.5, Math.cos(a) * 1.5)), vel: new THREE.Vector3(Math.sin(a) * 4, 2, Math.cos(a) * 4), dmg: bd * 0.55, owner: 'enemy', col: '#ff6ad8', home: P, homeK: 3.2, fx: 'virus', life: 5, from: e, delay: i * 0.15 }); } }
  if (sp === 'leap') { e.leapT = 0.95; e.vel.y = 9; const t = 0.9; e.vel.x = dx_(e) / t; e.vel.z = dz_(e) / t; hz.zone({ x: P.pos.x, y: P.pos.y, z: P.pos.z, r: 3.2, delay: 0.95, dur: 0.25, col: '#ff8a5a', owner: 'enemy', dmg: bd * 1.3, shake: 1 }); }
  if (sp === 'ring') { SFX.boom(); hz.zone({ x: e.pos.x, y: e.pos.y, z: e.pos.z, r: 4.6 * Math.min(1.4, e.s / 2.2), delay: 0.05, dur: 0.25, col: '#ffb04a', owner: 'enemy', dmg: bd, shake: 1 }); }
  if (sp === 'geyser') { SFX.boom(); for (let i = 0; i < 5; i++) { const ox = P.pos.x + P.vel.x * (0.6 + i * 0.25) + (rnd() - 0.5) * 3, oz = P.pos.z + P.vel.z * (0.6 + i * 0.25) + (rnd() - 0.5) * 3; hz.zone({ x: ox, y: P.pos.y, z: oz, r: 1.5, delay: 0.9 + i * 0.25, dur: 0.6, col: '#ff6a2a', owner: 'enemy', dmg: bd * 0.85, fx: 'fire', geyser: 1 }); } }
  if (sp === 'clones') { SFX.roar(); for (let i = 0; i < 2; i++) { const a = e.yaw + (i ? 1.4 : -1.4); const c = new Enemy(scene, 'enemy', 'cloneguard', { x: e.pos.x + Math.sin(a) * 3, y: e.pos.y, z: e.pos.z + Math.cos(a) * 3, yaw: e.yaw }, hard() * 0.5); c.st = 'chase'; c.summon = true; enemies.push(c); fx.burst(c.pos.x, c.pos.y + 1, c.pos.z, ['#ff8aa0', '#ffffff'], 20, { sp: 4, up: 4 }); } }
}
const dx_ = (e) => P.pos.x - e.pos.x, dz_ = (e) => P.pos.z - e.pos.z;

// ================================================================= 투사체·범위
function hazardsUpdate(dt) {
  for (let i = hz.proj.length - 1; i >= 0; i--) {
    const p = hz.proj[i];
    if (p.delay > 0) { p.delay -= dt; continue; }
    p.life -= dt;
    if (p.home && !p.home.dead) { const tgt = p.home.pos.clone().add(new THREE.Vector3(0, (p.home.h || 1.8) * 0.55, 0)); const want = tgt.sub(p.m.position).normalize().multiplyScalar(p.vel.length()); p.vel.lerp(want, Math.min(1, dt * (p.homeK || 2))); }
    p.vel.y -= (p.grav || 0) * dt; p.m.position.addScaledVector(p.vel, dt);
    if (Math.random() < 0.6) fx.emit(p.m.position.x, p.m.position.y, p.m.position.z, p.col, { sp: 0.4, up: 0.3, life: 0.35, size: 0.05, g: 0 });
    let hit = false; const pp = p.m.position;
    const g = world.ground(pp.x, pp.z, pp.y, 0);
    if (pp.y <= g.y + 0.05 || p.life <= 0) hit = true;
    if (p.owner === 'enemy') { if (_v.set(P.pos.x, P.pos.y + 1, P.pos.z).distanceTo(pp) < 0.7 + (p.r || 0.2)) { if (!p.boom) hurtPlayer(p.dmg, { dir: Math.atan2(p.vel.x, p.vel.z), from: p.from, fx: p.fx, build: 40, parryable: false }); hit = true; } }
    else for (const e of enemies) { if (e.dead || e.st === 'sleep') continue; if (_v.set(e.pos.x, e.pos.y + e.h * 0.55, e.pos.z).distanceTo(pp) < e.r + 0.5 + (p.r || 0.2)) { if (!p.boom) hurtEnemy(e, p.dmg, { fx: p.fx }); hit = true; break; } }
    if (hit) {
      if (p.boom) { hz.zone({ x: pp.x, y: Math.max(g.y, pp.y - 1), z: pp.z, r: p.boom, delay: 0.01, dur: p.fx === 'poison' ? 2.5 : 0.2, col: p.col, owner: p.owner, dmg: p.dmg, fx: p.fx, tick: p.fx === 'poison' }); SFX.boom(); }
      fx.burst(pp.x, pp.y, pp.z, [p.col, '#ffffff'], 10, { sp: 4 }); scene.remove(p.m); p.m.geometry.dispose(); hz.proj.splice(i, 1);
    }
  }
  for (let i = hz.aoe.length - 1; i >= 0; i--) {
    const z = hz.aoe[i]; z.t += dt;
    const k = Math.min(1, z.t / z.delay); z.m.material.opacity = 0.25 + k * 0.5; z.m.scale.setScalar(0.4 + k * 0.6);
    if (z.t >= z.delay && !z.done) {
      z.done = true; if (!z.tick) applyZone(z);
      const col = z.col; fx.burst(z.x, z.y + 0.2, z.z, [col, '#ffffff'], z.r > 2 ? 26 : 14, { sp: z.r * 3, up: z.geyser ? 9 : 4, life: z.geyser ? 1 : 0.6 });
      if (z.geyser || z.spike) { const jet = new THREE.Mesh(z.spike ? new THREE.ConeGeometry(0.4, 2.4, 6) : new THREE.CylinderGeometry(0.5, z.r * 0.8, 5, 10, 1, true), new THREE.MeshBasicMaterial({ color: z.spike ? '#c8ff7a' : col, transparent: true, opacity: 0.75, depthWrite: false })); jet.position.set(z.x, z.y + (z.spike ? 1.2 : 2.5), z.z); scene.add(jet); z.jet = jet; }
      if (z.shake) shake = 0.5;
    }
    if (z.done && z.tick) { z.tk = (z.tk || 0) - dt; if (z.tk <= 0) { z.tk = 0.5; applyZone(z, 0.25); } }
    if (z.t >= z.delay + z.dur) { scene.remove(z.m); z.m.geometry.dispose(); if (z.jet) scene.remove(z.jet); hz.aoe.splice(i, 1); }
  }
}
function applyZone(z, mul = 1) {
  if (z.owner === 'enemy') { if (Math.hypot(P.pos.x - z.x, P.pos.z - z.z) < z.r + P.r && Math.abs(P.pos.y - z.y) < 2) hurtPlayer(z.dmg * mul, { fx: z.fx, unblock: !!z.geyser || !!z.rain, build: 45, knock: !!z.shake, parryable: false, dir: Math.atan2(P.pos.x - z.x, P.pos.z - z.z) }); }
  else for (const e of enemies) if (!e.dead && e.st !== 'sleep' && Math.hypot(e.pos.x - z.x, e.pos.z - z.z) < z.r + e.r && Math.abs(e.pos.y - z.y) < 2.5) hurtEnemy(e, z.dmg * mul, { fx: z.fx });
}

// ================================================================= 함정
function resetTrap(t) {
  if (t.kind === 'boulder') { t.state = 0; t.d = 0; t.m.visible = true; t.m.position.set(t.x, t.y + t.r, t.z); }
  if (t.kind === 'collapse') { t.state = 0; t.time = 0; t.c.off = false; t.m.visible = true; t.m.position.set(t.x, t.y - 0.25, t.z); }
}
function trapsUpdate(dt) {
  for (const t of world.traps) {
    t.time += dt; t.cd = Math.max(0, (t.cd || 0) - dt);
    const inRect = (x0, z0, x1, z1, y) => P.pos.x > x0 && P.pos.x < x1 && P.pos.z > z0 && P.pos.z < z1 && Math.abs(P.pos.y - y) < 0.6;
    switch (t.kind) {
      case 'boulder': {
        const [x0, z0, x1, z1, ymin] = t.trig;
        if (t.state === 0 && P.pos.x > x0 && P.pos.x < x1 && P.pos.z > z0 && P.pos.z < z1 && P.pos.y > ymin) { t.state = 1; SFX.door(); }
        if (t.state === 1) { t.d += dt * 9; const x = t.x + t.dx * t.d, z = t.z + t.dz * t.d; t.m.position.set(x, t.y + t.r, z); t.m.rotation.x -= dt * 9 / t.r * Math.sign(t.dz || 1); if (Math.random() < 0.4) fx.emit(x, t.y + 0.1, z, '#c8a088', { sp: 2, up: 1, life: 0.4 }); if (Math.hypot(P.pos.x - x, P.pos.z - z) < t.r + P.r && P.pos.y < t.y + t.r * 2 && !t.cd) { t.cd = 1; hurtPlayer(240, { knock: true, dir: Math.atan2(t.dx, t.dz), unblock: true }); } for (const e of enemies) if (!e.dead && Math.hypot(e.pos.x - x, e.pos.z - z) < t.r + e.r) hurtEnemy(e, 400); if (t.d > t.len) { t.state = 2; t.m.visible = false; fx.burst(x, t.y + 1, z, ['#c85a5a', '#e88a8a'], 30, { sp: 6 }); SFX.boom(); } }
        break;
      }
      case 'pendulum': { const a = t.amp * Math.sin(t.time / t.period * Math.PI * 2 + t.phase); t.piv.rotation.z = a; const bx = t.x + Math.sin(a) * t.len, by = t.y + t.len + 0.6 - Math.cos(a) * t.len; if (!t.cd && Math.abs(P.pos.x - bx) < 0.9 && Math.abs(P.pos.z - t.z) < 0.55 && P.pos.y < by + 0.4 && P.pos.y + 1.8 > by - 0.4) { t.cd = 0.8; hurtPlayer(170, { knock: true, dir: a > 0 ? -Math.PI / 2 : Math.PI / 2, unblock: true }); SFX.hit(); } break; }
      case 'arrows': { const [x0, z0, x1, z1] = t.plate, py = world.lv.id === 'cathedral' ? 3 : 0; if (!t.cd && inRect(x0, z0, x1, z1, py)) { t.cd = 3; t.shots = 3; t.st = 0; SFX.trap(); } if (t.shots > 0) { t.st -= dt; if (t.st <= 0) { t.st = 0.35; t.shots--; hz.shoot({ pos: new THREE.Vector3(t.x - 0.3, t.y, t.z + (rnd() - 0.5) * 2), vel: new THREE.Vector3(t.dx * 22, 0, t.dz * 22), dmg: 85, owner: 'enemy', col: '#d8d0c0', r: 0.08, parry: false }); } } break; }
      case 'spikes': { const ph = ((t.time + (t.phase || 0)) % t.period) / t.period, up = ph > 0.6; t.g.position.y = t.y - 0.5 + (up ? Math.min(0.5, (ph - 0.6) * 8) : 0); if (up && !t.cd && inRect(t.x0, t.z0, t.x1, t.z1, t.y)) { t.cd = 0.6; hurtPlayer(95, { unblock: true, fx: 'bleed', build: 30 }); } break; }
      case 'vent': { const ph = (t.time % t.period) / t.period, on = ph > 0.78; t.jet.visible = on; if (ph > 0.6 && ph < 0.78 && Math.random() < 0.5) fx.emit(t.x, t.y + 0.2, t.z, t.col, { sp: 0.6, up: 2, life: 0.5, g: -1 }); if (on) { t.jet.scale.y = 0.6 + Math.random() * 0.4; if (!t.cd && Math.hypot(P.pos.x - t.x, P.pos.z - t.z) < 1.1 && Math.abs(P.pos.y - t.y) < 3) { t.cd = 0.5; hurtPlayer(t.dmg, { unblock: true, fx: t.kind2, build: 50 }); } } break; }
      case 'poison': if (inRect(t.x0, t.z0, t.x1, t.z1, t.y)) stat.status.poison = Math.min(100, stat.status.poison + 34 * dt * (ringMod('poison') ? 0.25 : 1) * (ARMOR[S.eq.armor.body].res === 'poison' ? 0.4 : 1)); t.m.material.opacity = 0.5 + Math.sin(T * 2) * 0.06; break;
      case 'boil': if (inRect(t.x0, t.z0, t.x1, t.z1, t.y)) { stat.hp -= 70 * dt * (1 - ringMod('fire')) * (ARMOR[S.eq.armor.body].res === 'fire' ? 0.4 : 1); stat.status.fire = Math.min(100, stat.status.fire + 40 * dt); if (stat.hp <= 0) die(); } if (Math.random() < 0.15) fx.emit(t.x0 + Math.random() * (t.x1 - t.x0), t.y + 0.1, t.z0 + Math.random() * (t.z1 - t.z0), '#ffb070', { sp: 0.3, up: 1.5, life: 0.6, g: -0.5 }); break;
      case 'collapse': { if (t.state === 0 && P.on === t.c) { t.state = 1; t.time = 0; SFX.trap(); } if (t.state === 1) { t.m.position.x = t.x + Math.sin(T * 60) * 0.04; if (t.time > 0.55) { t.state = 2; t.c.off = true; t.vy = 0; } } if (t.state === 2) { t.vy -= GRAV * dt; t.m.position.y += t.vy * dt; if (t.m.position.y < t.y - 30) t.m.visible = false; } break; }
      case 'blades': { t.g.rotation.y += t.speed * dt; const dxp = P.pos.x - t.x, dzp = P.pos.z - t.z, d = Math.hypot(dxp, dzp); if (!t.cd && d < t.r && d > 0.3 && Math.abs(P.pos.y - t.y) < 1.2) { const ang = Math.atan2(dxp, dzp); for (let k = 0; k < 4; k++) if (Math.abs(angDiff(ang, -t.g.rotation.y + k * Math.PI / 2)) < 0.22) { t.cd = 0.7; hurtPlayer(140, { knock: true, unblock: true, dir: ang, fx: 'bleed', build: 25 }); break; } } break; }
    }
  }
  // 승강기
  for (const l of world.lifts) {
    const onIt = P.on === l.c, atTop = Math.abs(l.y - l.y1) < 0.01, atBot = Math.abs(l.y - l.y0) < 0.01;
    if (l.dir === 0) {
      const inFoot = Math.abs(P.pos.x - l.x) < l.w / 2 && Math.abs(P.pos.z - l.z) < l.d / 2;
      if (!onIt) l.armed = true;
      if (onIt && l.armed !== false) { l.wait += dt; if (l.wait > 0.5) { l.dir = atTop ? -1 : 1; l.wait = 0; l.armed = false; SFX.door(); } }
      else if (inFoot && !onIt && ((atTop && Math.abs(P.pos.y - l.y0) < 0.6) || (atBot && Math.abs(P.pos.y - l.y1) < 0.6))) { l.wait += dt; if (l.wait > 0.6) { l.dir = atTop ? -1 : 1; l.wait = 0; } }
      else l.wait = 0;
    } else { l.y += l.dir * 2.6 * dt; if (l.y >= l.y1) { l.y = l.y1; l.dir = 0; } if (l.y <= l.y0) { l.y = l.y0; l.dir = 0; } l.c.y1 = l.y + 0.04; l.c.y0 = l.y - 0.3; l.m.position.y = l.y - 0.11; if (onIt) { P.pos.y = l.y + 0.04; P.vel.y = 0; } }
  }
}

// ================================================================= 상호작용
let prompt = null;
function findPrompt() {
  if (P.act || P.dead) return null;
  const near = (o, r) => Math.hypot(o.x - P.pos.x, o.z - P.pos.z) < r && Math.abs((o.y || 0) - P.pos.y) < 2;
  for (const l of world.lamps) if (!l.hidden && near(l, 1.8)) return { k: 'lamp', o: l, label: l.lit ? '등불에서 쉰다' : '줄기세포 등불을 밝힌다' };
  for (const n of npcs) if (near(n.pos, 2)) return { k: 'npc', o: n, label: `${NPCS[n.npc].name}와(과) 말한다` };
  for (const it of world.items) if (near(it, it.chest ? 1.6 : 1.3)) return { k: 'item', o: it, label: it.chest ? '상자를 연다' : '줍는다' };
  for (const f of world.fogs) if (!f.dead && !f.ring && near(f, 2.2)) return { k: 'fog', o: f, label: '세포막 장벽을 지난다' };
  for (const p of world.portals) if (p.g.visible !== false && near(p, 1.8)) { if (p.needSouls && S.altars.length < 4) return { k: 'none', label: `태초의 문은 닫혀 있다 (왕의 소울 ${S.altars.length}/4)` }; return { k: 'portal', o: p, label: p.label + ' 이동' }; }
  for (const a of world.altars) if (near(a, 2)) { if (a.filled) return { k: 'none', label: `${BOSSES[a.boss].name}의 소울이 타오른다` }; if (S.bossDead[a.boss]) return { k: 'altar', o: a, label: '왕의 소울을 바친다' }; return { k: 'none', label: `${BOSSES[a.boss].name}의 빈 제단` }; }
  for (const d of world.doors) if (!d.open && near(d, 2)) return { k: 'door', o: d, label: '문을 연다' };
  for (const m of world.msgs) if (near(m, 1.4)) return { k: 'msg', o: m, label: '비석을 읽는다' };
  return null;
}
function interact(p) {
  switch (p.k) {
    case 'lamp': { const l = p.o; if (!l.lit) { world.setLampLit(l, true); S.lit.push(l.id); ui.banner('등불이 밝혀졌다', l.name, 'lamp'); } rest(l); ui.openMenu('lamp', l); break; }
    case 'npc': ui.openMenu('npc', p.o.npc); break;
    case 'item': { const it = p.o; S.taken.push(it.key); world.root.remove(it.g); world.items = world.items.filter((q) => q !== it); const c = world.dyn.find((q) => q.item === it.key);
      if (it.give.mimic) { if (c) c.off = true; const e = new Enemy(scene, 'enemy', 'mimic', { x: it.x, y: it.y, z: it.z, yaw: Math.atan2(P.pos.x - it.x, P.pos.z - it.z) }, hard()); e.st = 'chase'; enemies.push(e); SFX.roar(); ui.float('상자가 아니다!', e.pos, '#ff6a6a'); }
      else { if (it.chest) { const m = world.chestMesh(true); m.position.set(it.x, it.y, it.z); world.root.add(m); SFX.door(); } giveItem(it.give); }
      save(); break; }
    case 'fog': { const f = p.o; const sgn = f.axis === 'x' ? Math.sign(f.z - P.pos.z) : Math.sign(f.x - P.pos.x); if (f.axis === 'x') { P.pos.z = f.z + sgn * 1.4; P.pos.x = f.x; } else { P.pos.x = f.x + sgn * 1.4; P.pos.z = f.z; } P.yaw = f.axis === 'x' ? (sgn > 0 ? 0 : Math.PI) : (sgn > 0 ? Math.PI / 2 : -Math.PI / 2); startBoss(); break; }
    case 'portal': { const pt = p.o; SFX.lamp(); fx.burst(P.pos.x, P.pos.y + 1, P.pos.z, ['#c8b8ff', '#ffffff'], 30, { sp: 2, up: 4 }); setTimeout(() => { loadLevel(pt.to, pt.at); }, 350); break; }
    case 'altar': { const a = p.o; S.altars.push(a.boss); a.filled = true; a.flame.visible = true; SFX.lamp(); ui.banner('왕의 소울을 바쳤다', `${BOSSES[a.boss].name} · ${S.altars.length}/4`, 'gold'); if (S.altars.length === 4) setTimeout(() => ui.banner('태초의 문이 열렸다', '제단 한가운데로', 'gold'), 2600); save(); break; }
    case 'door': { const d = p.o, ok = d.openSide === 's' ? P.pos.z < d.z : d.openSide === 'n' ? P.pos.z > d.z : true; if (!ok) { ui.toast('이쪽에서는 열리지 않는다'); return; } d.open = true; d.m.visible = false; d.c.off = true; S.doors.push(d.id); SFX.door(); ui.toast('지름길이 열렸다'); save(); break; }
    case 'msg': ui.message(p.o.text); break;
  }
}
function startBoss() {
  const e = enemies.find((q) => q.boss && !q.dead); if (!e) return;
  e.st = 'chase'; e.cd = 1.5; bossFight = { e, arena: world.lv.boss.arena }; ui.bossBar(e); SFX.boss(); lockT = e;
}

// ================================================================= 카메라
let shake = 0, camDist = 5.4;
const camPos = new THREE.Vector3(), camTgt = new THREE.Vector3();
function cameraUpdate(dt) {
  const sens = 0.0026 * prefs.sens;
  camYaw -= mouseDX * sens; camPitch = clamp(camPitch + mouseDY * sens * (prefs.invertY ? -1 : 1), -0.35, 1.0); mouseDX = mouseDY = 0;
  if (lockT && !lockT.dead) { const want = Math.atan2(P.pos.x - lockT.pos.x, P.pos.z - lockT.pos.z); camYaw += angDiff(want, camYaw) * Math.min(1, dt * 6); camPitch += (0.22 - camPitch) * Math.min(1, dt * 3); }
  const head = P.pos.y + 1.55 + (P.act && P.act.name === 'roll' ? -0.3 : 0);
  camTgt.lerp(_v.set(P.pos.x, head, P.pos.z), Math.min(1, dt * 14));
  let dist = camDist * (bossFight ? 1.25 : 1);
  const dir = new THREE.Vector3(Math.sin(camYaw) * Math.cos(camPitch), Math.sin(camPitch), Math.cos(camYaw) * Math.cos(camPitch));
  for (let d = 0.6; d <= dist; d += 0.4) { const x = camTgt.x + dir.x * d, y = camTgt.y + dir.y * d, z = camTgt.z + dir.z * d; let hit = false; for (const c of world.near(x, z)) if (c.t === 'box' && !c.off && x > c.x0 - 0.2 && x < c.x1 + 0.2 && z > c.z0 - 0.2 && z < c.z1 + 0.2 && y > c.y0 - 0.2 && y < c.y1 + 0.2) { hit = true; break; } if (hit) { dist = Math.max(0.8, d - 0.4); break; } }
  camPos.copy(camTgt).addScaledVector(dir, dist);
  if (shake > 0) { shake -= dt; camPos.x += (rnd() - 0.5) * shake * 0.6; camPos.y += (rnd() - 0.5) * shake * 0.6; }
  camera.position.copy(camPos);
  if (lockT && !lockT.dead) { const lt = lockT.pos.clone(); lt.y += lockT.h * 0.55; camera.lookAt(camTgt.clone().lerp(lt, 0.35)); } else camera.lookAt(camTgt);
  sun.position.set(P.pos.x + 18, P.pos.y + 40, P.pos.z + 12); sun.target.position.copy(P.pos);
}
function toggleLock() {
  if (lockT) { lockT = null; return; }
  let best = null, bs = 1e9; const cf = new THREE.Vector3(); camera.getWorldDirection(cf);
  for (const e of enemies) { if (e.dead || e.st === 'sleep') continue; const v = e.pos.clone().sub(P.pos); const d = v.length(); if (d > 16) continue; v.normalize(); const dot = v.x * cf.x + v.z * cf.z; if (dot < 0.3) continue; const s = d * (1.6 - dot); if (s < bs) { bs = s; best = e; } }
  lockT = best; if (!best) camYaw = P.yaw + Math.PI;
}

// ================================================================= 그림 갱신
function drawActor(a, dt, base) {
  const act = a.act; let A, B, u, k = 14, mask = null;
  const spd = Math.hypot(a.vel.x, a.vel.z);
  a.phase += dt * (2.6 + spd * 1.7);
  const loco = locoPose(a.phase, a.ground ? spd : 0, { guard: a.blocking, idleT: a.t });
  if (!a.ground && !act) { A = B = POSE.fall; u = 1; k = 8; }
  else if (!act) { A = B = loco; u = 1; k = 16; if (a.blocking) { mask = (n) => !/^L(clav|upper|fore|hand|fing|thumb)$/.test(n); A = B = { ...loco, ...pick(POSE.guard, ['Lclav', 'Lupper', 'Lfore', 'Lhand', 'Lfing']) }; } }
  else {
    const df = act.def || {};
    if (act.name === 'atk' || (act.name === 'cast' && df.w)) { const r = actionPose(act, loco); if (df.two) { r[0] = twoHand(r[0]); r[1] = twoHand(r[1]); } [A, B, u, k] = r; if (a.player && S.eq.lh && !df.two) { A = { ...A, ...pick(POSE.guard, ['Lupper', 'Lfore']) }; B = { ...B, ...pick(POSE.guard, ['Lupper', 'Lfore']) }; } }
    else if (act.name === 'roll') { A = B = POSE.tuck; u = 1; k = 22; }
    else { const P_ = POSE[df.pose || act.def?.pose] || POSE.idle; const dur = df.dur || 0.6; A = B = P_; u = 1; k = act.name === 'dead' ? 6 : act.name === 'hit' ? 26 : 14; if (act.name === 'hit' && act.t > dur * 0.5) { A = P_; B = loco; u = (act.t - dur * 0.5) / (dur * 0.5); } }
  }
  if (a.st === 'parried' || a.st === 'riposted') { A = B = a.st === 'riposted' ? POSE.kneel : POSE.stagger; u = 1; k = 10; }
  if (a.st === 'sleep' && a.boss) { A = B = a.id === 'luca' ? POSE.kneel : POSE.idle; u = 1; }
  a.anim.apply(A, B, u, Math.min(1, dt * k), null, null);
  // 구르기: 몸 회전
  if (act && act.name === 'roll') { const v = clamp(act.t / (act.def.dur * 0.85), 0, 1); a.J.body.rotation.x = v * Math.PI * 2; a.J.body.position.y = 0.95 - Math.sin(v * Math.PI) * 0.5; a.anim.body.y = a.J.body.position.y; } else a.J.body.rotation.x = 0;
  a.anim.capeStep(dt, spd, a.t);
  a.draw(dt);
  if (a.dead && act && act.t > 2.2) a.rig.position.y = a.pos.y - (act.t - 2.2) * 0.8;
}
POSE.raise_w = POSE.raise_h = POSE.raise; POSE.jab_w = POSE.thrust_w; POSE.grab_w = POSE.grab_w || POSE.ready;
const pick = (o, ks) => { const r = {}; for (const k of ks) if (o[k]) r[k] = o[k]; return r; };

// ================================================================= 메인 루프
let mode = 'title', last = performance.now(), saveT = 0, fpsA = 0, fpsN = 0, fpsT = 0;
function update(dt) {
  T += dt; S.time += dt;
  if (pressed('lock')) toggleLock();
  if (pressed('qnext')) { S.eq.qi = (S.eq.qi + 1) % 4; ui.hudDirty = true; } if (pressed('qprev')) { S.eq.qi = (S.eq.qi + 3) % 4; ui.hudDirty = true; }
  prompt = inMenu ? null : findPrompt();
  if (prompt && pressed('act') && prompt.k !== 'none') interact(prompt);
  if (lockT && (lockT.dead || lockT.pos.distanceTo(P.pos) > 22)) lockT = null;
  playerUpdate(dt);
  for (const e of enemies) { if (e.pos.distanceTo(P.pos) < 55 || e.boss) enemyUpdate(e, dt); }
  enemies = enemies.filter((e) => !(e.summon && e.dead && e.act && e.act.t > 4 && (scene.remove(e.rig), true)));
  for (const n of npcs) { n.t += dt; const d = n.pos.distanceTo(P.pos); if (d < 4) n.turnTo(Math.atan2(P.pos.x - n.pos.x, P.pos.z - n.pos.z), dt * 3); else n.turnTo(n.homeYaw, dt * 2); }
  hazardsUpdate(dt); trapsUpdate(dt);
  // 잔흔 회수
  if (stain && S.drop && Math.hypot(P.pos.x - S.drop.x, P.pos.z - S.drop.z) < 1.3 && Math.abs(P.pos.y - S.drop.y) < 2) { S.souls += S.drop.souls; ui.souls(S.drop.souls); ui.toast(`항원 조각 ${S.drop.souls.toLocaleString()}을(를) 되찾았다`); S.drop = null; scene.remove(stain); stain = null; SFX.souls(); save(); }
  if (stain) { stain.children[0].position.y = 0.4 + Math.sin(T * 3) * 0.1; if (rnd() < 0.3) fx.emit(stain.position.x, stain.position.y + 0.4, stain.position.z, '#7aff9a', { sp: 0.5, up: 1.2, life: 0.8, g: -0.5 }); }
  // 원형 보스 시작
  const rf = world.fogs.find((f) => f.ring && !f.dead); if (rf && !bossFight && P.pos.z < rf.z - 1 && !dead) startBoss();
  // 등불 빛
  let nl = null, nd = 12; for (const l of world.lamps) { if (!l.lit || l.hidden) continue; const d = Math.hypot(l.x - P.pos.x, l.z - P.pos.z); if (d < nd) { nd = d; nl = l; } }
  if (nl) { lampLight.position.set(nl.x, nl.y + 1.4, nl.z); lampLight.intensity = 14 + Math.sin(T * 7) * 2; } else lampLight.intensity = 0;
  for (const l of world.lamps) if (l.lit) l.core.scale.setScalar(1 + Math.sin(T * 3 + l.x) * 0.05);
  for (const it of world.items) if (it.g.userData.spark) { it.g.userData.spark.rotation.y += dt * 2; it.g.userData.spark.position.y = 0.45 + Math.sin(T * 3 + it.x) * 0.08; }
  for (const p of world.portals) { p.ring.rotation.z += dt * 0.8; p.disc.material.opacity = 0.45 + Math.sin(T * 2) * 0.1; if (p.afterBoss && !S.bossDead[p.afterBoss]) p.g.visible = false; if (p.needSouls) p.disc.visible = S.altars.length >= 4; }
  for (const f of world.fogs) if (!f.dead) f.m.material.opacity = 0.3 + Math.sin(T * 2.5) * 0.08;
  for (const a of world.altars) if (a.filled) a.flame.scale.set(1 + Math.sin(T * 9 + a.x) * 0.1, 1 + Math.sin(T * 7) * 0.15, 1);
  if (world.water) world.water.material.opacity = 0.3 + Math.sin(T) * 0.04;
  // 그리기
  drawActor(P, dt); for (const e of enemies) if (e.rig.visible && e.pos.distanceTo(P.pos) < 70) drawActor(e, dt); for (const n of npcs) drawActor(n, dt);
  fx.step(dt); cameraUpdate(dt);
  ui.update(dt);
  saveT -= dt; if (saveT <= 0) { saveT = 10; save(); }
}
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (mode === 'play') update(inMenu && ui.pauses() ? 0 : dt);
  else { T += dt; camera.position.set(Math.cos(T * 0.1) * 9, 4, Math.sin(T * 0.1) * 9); camera.lookAt(0, 1.5, 0); for (const n of npcs) drawActor(n, dt); }
  renderer.render(scene, camera);
  fpsA += dt; fpsN++; fpsT += dt;
  if (fpsT > 2.5 && prefs.q === 'auto') { const fps = fpsN / fpsA; fpsA = fpsN = fpsT = 0; if (fps < 38 && dpr > 0.7) { dpr = Math.max(0.7, dpr - 0.2); renderer.setPixelRatio(dpr); resize(); } else if (fps > 57 && dpr < Math.min(devicePixelRatio || 1, QMAX)) { dpr = Math.min(QMAX, dpr + 0.15); renderer.setPixelRatio(dpr); resize(); } }
}

// ================================================================= UI 연결
const G = {
  get S() { return S; }, set S(v) { S = v; }, stat, D, level, P, prefs, savePrefs, save, touch,
  get enemies() { return enemies; }, get bossFight() { return bossFight; }, get prompt() { return prompt; }, get lockT() { return lockT; }, camera, world, area: () => area,
  set inMenu(v) { inMenu = v; if (v && locked) document.exitPointerLock?.(); }, get inMenu() { return inMenu; },
  weaponAR, spellPower, giveItem, refill, loadLevel, SFX, dressPlayer: () => dressPlayer(P, S), levelCost,
  travel: (a, l) => loadLevel(a, l), reset: () => { try { localStorage.removeItem(SAVE_KEY); } catch {} location.reload(); },
  newGame: (cls, diff) => { S = fresh(cls, diff); boot(); },
  continueGame: () => boot(),
  ngPlus: () => { S.ng++; S.bossDead = {}; S.altars = []; S.lit = []; S.taken = []; S.doors = []; S.drop = null; S.ending = null; S.last = { area: 'wall', lamp: null }; boot(); },
  setEnding: (k) => { S.ending = k; save(); },
};
const ui = new UI(G);
function boot() {
  mode = 'play'; ui.startHud(); dressPlayer(P, S); refill();
  const l = S.last; loadLevel(l.area, l.lamp);
  if (!l.lamp && l.area === 'wall' && !S.lit.length) setTimeout(() => ui.message('…종이 울렸다. 불씨 없는 자여, 일어나라.\n네 군주가 왕의 소울을 들고 달아났다. 그들을 찾아 소울을 제단에 돌려놓아라.'), 1200);
  window.BioGoal?.show?.('epitope');
}
// 타이틀 배경: 성소
world.build('shrine', { lit: [], bossDead: {}, taken: [], doors: [], altars: [] }); spawnNPCs();
{ const A = AREAS.shrine; hemi.color.set(A.hemi[0]); hemi.groundColor.set(A.hemi[1]); sun.position.set(18, 40, 12); }
ui.title(!!S);
$('#loading').classList.add('hidden');
requestAnimationFrame(frame);
window.EPI = { snap: () => camTgt.set(P.pos.x, P.pos.y + 1.55, P.pos.z), G, P, get S() { return S; }, world, get enemies() { return enemies; }, update, render: () => renderer.render(scene, camera), stat, hurtPlayer, tap, keys, setCam: (y, p, d) => { camYaw = y; camPitch = p ?? camPitch; camDist = d ?? camDist; }, interact: () => { const p = findPrompt(); if (p) interact(p); return p && p.label; }, startBoss, loadLevel, giveItem };
