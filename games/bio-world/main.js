// 바이오 월드 · 렌더·청크 관리·플레이어·조작·캐기/놓기·낮밤·저장 + 2단계(제작·도구·배양기·보관함·생존) + 3단계(생물) + 4단계(구조물·회로·교환·미니 보스)
import * as THREE from 'three';
import {BLOCKS, PALETTE, blockColor, isSolid, isLiquid, CRACK, tileUV, atlasTexture} from './blocks.js';
import {World, BloodWorld, AbyssWorld, AY, FACTORIES, ARRIVE, BSEA, BIOMES, CS, CH, SEA, buildMesh, material, waterMat, TORCH, torchTip} from './world.js';
import {IT, itemIcon, itemName, itemFact, maxStack, toolOf, foodOf, digInfo, RECIPES, SMELT, CREATIVE_ITEMS, isBlockItem, armorOf, bowOf, drugOf, toolId, armorId, TOOL_TYPES, ARMOR_PARTS} from './items.js';
import {makeMobs, MOBS, DIFF} from './mobs.js';
import {makeUI, tickIncubator} from './inv.js';
import {makeCircuit, opposite} from './circuit.js';
import {structsNear, STYPES} from './structures.js';
import {makeOnline} from './online.js';

const $ = s => document.querySelector(s);
const DEV = window.BioDevice || {type: 'pc', touch: false, lowPower: false, maxDpr: 2};
const TOUCH = !!DEV.touch;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

/* ── 설정·저장 ── */
const OPT_KEY = 'bioWorldOpt';
const OPT = Object.assign({dist: DEV.type === 'phone' ? 4 : DEV.type === 'tablet' ? 5 : 7, sens: 1, sound: 1, music: 1, debug: 0}, (() => { try { return JSON.parse(localStorage.getItem(OPT_KEY) || '{}'); } catch (e) { return {}; } })());
const saveOpt = () => { try { localStorage.setItem(OPT_KEY, JSON.stringify(OPT)); } catch (e) {} };
const SLOT_KEY = n => 'bioWorldSlot' + n;
const loadSlot = n => { try { return JSON.parse(localStorage.getItem(SLOT_KEY(n)) || 'null'); } catch (e) { return null; } };

/* ── 렌더러 ── */
const renderer = new THREE.WebGLRenderer({canvas: $('#cv'), antialias: !DEV.lowPower, powerPreference: 'high-performance'});
if (window.BioDevice && BioDevice.tuneGL) BioDevice.tuneGL(renderer); // 기기별 해상도 상한 + 느려지면 자동으로 낮춤
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, DEV.maxDpr || 2, DEV.type === 'pc' ? 2 : 1.5));
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(72, 1, .05, 400);
scene.add(camera);
function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

// 해·달·구름
const sunM = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshBasicMaterial({color: '#fff6c0', fog: false})); scene.add(sunM);
const moonM = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.MeshBasicMaterial({color: '#e8e0ff', fog: false})); scene.add(moonM);
const cloudTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); for (let i = 0; i < 70; i++) { x.fillStyle = 'rgba(255,255,255,.9)'; const a = Math.random() * 64, b = Math.random() * 64, w = 2 + Math.random() * 7; x.fillRect(Math.floor(a), Math.floor(b), Math.floor(w), Math.floor(w * .6)); } const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 6); return t; })();
const clouds = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshBasicMaterial({map: cloudTex, transparent: true, opacity: .75, depthWrite: false, fog: false, side: THREE.DoubleSide})); clouds.rotation.x = -Math.PI / 2; scene.add(clouds);

// 조준 블록 테두리·금 간 표시
const hl = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.004, 1.004, 1.004)), new THREE.LineBasicMaterial({color: '#20101a', transparent: true, opacity: .7})); hl.visible = false; scene.add(hl);
const crackGeo = new THREE.BoxGeometry(1.01, 1.01, 1.01), crackMat = new THREE.MeshBasicMaterial({map: atlasTexture, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1}); const crack = new THREE.Mesh(crackGeo, crackMat); crack.visible = false; scene.add(crack);
{ const uv = crackGeo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) > .5 ? 1 : 0, uv.getY(i) > .5 ? 1 : 0); }
const crackBase = crackGeo.attributes.uv.array.slice();
function setCrack(stage) { const [u0, v0, u1, v1] = tileUV(CRACK[stage]); const uv = crackGeo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, crackBase[i * 2] ? u1 : u0, crackBase[i * 2 + 1] ? v1 : v0); uv.needsUpdate = true; }

// 블록 모양 도형 (손·떨어진 블록)
const geoCache = {};
function blockGeo(id) {
  if (geoCache[id]) return geoCache[id];
  const b = BLOCKS[id], g = new THREE.BoxGeometry(1, 1, 1), uv = g.attributes.uv, faces = [b.side, b.side, b.top, b.bot, b.side, b.side];
  for (let f = 0; f < 6; f++) { const [u0, v0, u1, v1] = tileUV(faces[f]); for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) ? u1 : u0, uv.getY(i) ? v1 : v0); } }
  return (geoCache[id] = g);
}
const plainMat = new THREE.MeshBasicMaterial({map: atlasTexture, alphaTest: .5});
const texCache = {};
function itemTex(id) { if (texCache[id]) return texCache[id]; const t = new THREE.TextureLoader().load(itemIcon(id, 32)); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; return (texCache[id] = t); }
const flatGeo = new THREE.PlaneGeometry(1, 1);
function itemMesh(id) {
  if (isBlockItem(id)) { const b = BLOCKS[id]; if (b.kind === 'plant' || b.kind === 'torch') return new THREE.Mesh(flatGeo, new THREE.MeshBasicMaterial({map: itemTex(id), alphaTest: .5, side: THREE.DoubleSide})); return new THREE.Mesh(blockGeo(id), plainMat); }
  return new THREE.Mesh(flatGeo, new THREE.MeshBasicMaterial({map: itemTex(id), alphaTest: .5, side: THREE.DoubleSide}));
}

// 손에 든 것
const hand = new THREE.Group(); camera.add(hand); hand.position.set(.42, -.38, -.62);
let handMesh = null, handId = -1;
function updateHand() {
  const it = inv[sel]; const id = it ? it.id : 0; if (id === handId) return; handId = id;
  if (handMesh) { hand.remove(handMesh); handMesh = null; }
  if (!id) { handMesh = new THREE.Mesh(new THREE.BoxGeometry(.11, .11, .4), new THREE.MeshBasicMaterial({color: '#f2c8b8'})); handMesh.position.set(.1, -.06, .05); handMesh.rotation.set(.3, .2, 0); }
  else if (isBlockItem(id) && BLOCKS[id].kind !== 'plant' && BLOCKS[id].kind !== 'torch') { handMesh = itemMesh(id); handMesh.scale.setScalar(.2); handMesh.position.set(.04, -.02, 0); handMesh.rotation.set(.12, .75, 0); }
  else { handMesh = itemMesh(id); handMesh.scale.setScalar(.26); handMesh.position.set(.02, .02, -.08); handMesh.rotation.set(0, -.45, .2); }
  hand.add(handMesh);
}

/* ── 소리 ── */
const AU = {ctx: null, init() { if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; } try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); this.g = this.ctx.createGain(); this.g.gain.value = .4; this.g.connect(this.ctx.destination); } catch (e) {} },
  noise(d, v, fc, q = 1) { if (!this.ctx || !OPT.sound) return; const n = Math.floor(this.ctx.sampleRate * d), b = this.ctx.createBuffer(1, n, this.ctx.sampleRate), ch = b.getChannelData(0); for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2); const s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = fc; f.Q.value = q; g.gain.value = v; s.connect(f); f.connect(g); g.connect(this.g); s.start(); },
  tone(f, d, v = .1, type = 'sine', f2) { if (!this.ctx || !OPT.sound) return; const t = this.ctx.currentTime, o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2 || f * .6, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g); g.connect(this.g); o.start(t); o.stop(t + d); },
  dig(id) { const b = BLOCKS[id]; this.noise(.08, .35, b.h > 2 ? 2200 : b.h > 1 ? 1400 : 700, 2); },
  brk(id) { const b = BLOCKS[id]; this.noise(.22, .5, b.h > 2 ? 1800 : 600, 1.2); if (b.kind === 'cut') this.tone(1400, .15, .05, 'triangle'); },
  place() { this.noise(.1, .4, 500, 1.5); this.tone(180, .08, .08); },
  step(id) { this.noise(.05, .12, id === 6 ? 2600 : id === 1 || id === 8 ? 900 : 1500, 1.5); },
  splash() { this.noise(.35, .3, 1200, .6); },
  pop() { this.tone(500 + Math.random() * 300, .08, .08, 'sine', 1200); },
  hurt() { this.tone(260, .22, .2, 'square', 120); this.noise(.12, .3, 800); },
  eat() { this.noise(.09, .3, 900 + Math.random() * 600, 3); },
  burp() { this.tone(140, .3, .14, 'sawtooth', 90); },
  xp() { this.tone(880 + Math.random() * 400, .12, .06, 'sine', 1800); },
  level() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, .25, .08, 'triangle', f * 1.01), i * 90)); },
  craft() { this.tone(660, .1, .07, 'triangle', 990); },
  slot() { this.noise(.03, .12, 3000, 3); },
  broke() { this.noise(.3, .5, 2500, 2); this.tone(400, .3, .1, 'square', 100); },
  door() { this.noise(.2, .3, 400, 1); },
  mobHurt(h) { this.tone(h ? 320 : 700, .15, .12, h ? 'sawtooth' : 'triangle', h ? 160 : 400); },
  mobDie() { this.tone(500, .4, .1, 'triangle', 90); this.noise(.3, .2, 900); },
  mobIdle(m) { const d = m ? Math.hypot(m.pos.x - P.pos.x, m.pos.z - P.pos.z) : 0; if (d > 16) return; const v = .06 * (1 - d / 16); const f = {infected: 140, radiolarian: 900, amoeba: 260, mite: 1400, wraith: 200, tapeworm: 500, fguard: 90, fgiant: 60, veel: 120}[m.type] || (m.def.kind === 'npc' ? 620 : 400); this.tone(f, .35, v, m.type === 'mite' ? 'square' : 'sine', f * .7); },
  boom() { this.noise(.9, 1, 120, .5); this.noise(.5, .6, 600, .7); this.tone(70, .8, .4, 'sine', 30); },
  hiss() { this.noise(1.4, .35, 4200, .6); },
  shoot() { this.noise(.12, .3, 2600, 2); this.tone(1200, .1, .05, 'triangle', 600); },
  spore() { this.noise(.4, .25, 500, .8); },
  love() { [880, 1175].forEach((f, i) => setTimeout(() => this.tone(f, .2, .07, 'sine', f * 1.02), i * 120)); },
  hit() { this.noise(.08, .5, 700, 1.5); this.tone(220, .08, .1, 'square', 110); },
  bow(k) { this.tone(300 + k * 500, .08, .04, 'triangle', 300 + k * 520); },
  click() { this.tone(1600, .04, .06, 'square', 1200); this.noise(.03, .15, 3000, 3); },
  muscle() { this.noise(.18, .35, 300, 1); this.tone(110, .15, .1, 'sawtooth', 70); },
  trade() { [660, 880, 1320].forEach((f, i) => setTimeout(() => this.tone(f, .12, .06, 'triangle', f), i * 70)); },
  bossDown() { [392, 523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, .35, .09, 'triangle', f * 1.01), i * 130)); }
};

/* ── 상태 ── */
let world = null, slot = 0, mode = 'survival', state = 'title', worldName = '';
const inv = Array.from({length: 40}, () => null); // 0~35 가방(0~8 단축칸), 36~39: 모자·조끼·바지·장화
let sel = 0;
const P = {pos: new THREE.Vector3(), vel: new THREE.Vector3(), yaw: 0, pitch: 0, onGround: false, fly: false, inWater: false, sneak: false, sprint: false, stepT: 0,
  hp: 20, energy: 20, sat: 5, exh: 0, air: 10, xp: 0, lvl: 0, fallTop: null, invuln: 0, regenT: 0, starveT: 0, lysisT: 0, airT: 0, dead: false, blind: 0, sick: 0, atkCD: 0};
let diff = 2; // 0 평화로움 1 쉬움 2 보통 3 어려움
const HW = .3, PH = 1.8, EYE = 1.62;
let time = .3; // 0~1 하루
const DAY = 1200; // 하루 20분
let tiles = {};          // "x,y,z" → 보관함·배양기·새싹 정보
let spawn = [0, 64, 0], bed = null;
let stats = {t: 0, deaths: 0, won: false, winT: 0}; // 6단계: 기록
let dim = 0, worlds = {0: null, 1: null, 2: null}, tilesBy = {0: {}, 1: {}, 2: {}}, portals = {0: [], 1: []}, mobsBy = {0: [], 1: [], 2: []}, portalT = 0, portalCD = 0, plasmaT = 0; // 5단계: 차원
let cleared = {}, compassT = 0, compassTo = null, nestT = {}, structT = 0; // 4단계: 물리친 구조물 보스, 나침반, 둥지 타이머
const tkey = (x, y, z) => x + ',' + y + ',' + z;

function addItem(st) { // st: {id, n, d?} → 남은 수
  if (!st || !st.id) return 0; let n = st.n; const mx = maxStack(st.id);
  if (!st.d) for (let i = 0; i < 36 && n; i++) { const s = inv[i]; if (s && s.id === st.id && !s.d && s.n < mx) { const k = Math.min(n, mx - s.n); s.n += k; n -= k; } }
  for (let i = 0; i < 36 && n; i++) if (!inv[i]) { const k = Math.min(n, mx); inv[i] = {...st, n: k}; n -= k; }
  renderHotbar(); return n;
}

/* ── 생물 ── */
const mobs = makeMobs(scene);
let mobTarget = null, shake = 0;
function armorPts() { let n = 0; for (let k = 0; k < 4; k++) { const s = inv[36 + k], a = s && armorOf(s.id); if (a) n += a.pts; } return n; }
function wearArmor(dmg) { for (let k = 0; k < 4; k++) { const s = inv[36 + k], a = s && armorOf(s.id); if (!a) continue; s.d = (s.d || 0) + Math.max(1, Math.floor(dmg / 4)); if (s.d >= a.dur) { inv[36 + k] = null; AU.broke(); toast(`${itemName(s.id)}이(가) 닳아 부서졌어요`); } } }
let lastHitBy = null;
function hurtPlayer(n, cause, from, mob) {
  if (!survival() || P.dead || P.invuln > 0) return;
  if (cause === 'mob' || cause === 'spike' || cause === 'blast' || cause === 'trap') { n = n * DIFF[diff].mult; if (cause === 'blast' && diff === 0) n = 0; }
  else if (cause === 'boss') n = n * Math.max(.5, DIFF[diff].mult);
  const pts = armorPts(); const red = Math.min(.8, pts * .04); const real = Math.max(cause === 'blast' ? 0 : .5, n * (1 - red));
  if (real <= 0) return;
  if (pts) wearArmor(n);
  if (from) { const k = new THREE.Vector3(P.pos.x - from.x, 0, P.pos.z - from.z); if (k.lengthSq() < 1e-4) k.set(Math.random() - .5, 0, Math.random() - .5); k.normalize().multiplyScalar(cause === 'blast' ? 10 : 6); P.vel.x = k.x; P.vel.z = k.z; P.vel.y = Math.max(P.vel.y, cause === 'blast' ? 7 : 5); }
  lastHitBy = mob ? mob.def.name : cause === 'spike' ? '바늘 방산충' : cause === 'trap' ? '가시 발사기' : null;
  damage(Math.max(1, Math.round(real)), cause === 'blast' ? 'blast' : 'mob');
}
function breakBlockBy(x, y, z, dropIt) { const id = world.get(x, y, z); if (!id) return; world.set(x, y, z, 0); removeTileAt(x, y, z); dropTorches(x, y, z); if (dropIt && BLOCKS[id].drop) spawnDrop({id: BLOCKS[id].drop, n: 1}, x + .5, y + .5, z + .5, true); markSave(); }
const MC = { // 생물에게 넘겨주는 정보·기능
  get world() { return world; }, get dim() { return dim; }, P, get day() { return dayLevel; }, get diff() { return diff; }, get survival() { return survival(); }, get holding() { return inv[sel] && inv[sel].id; },
  blockGrief: true, sfx: (n, a) => AU[n] && AU[n](a), drop: (st, x, y, z) => spawnDrop(st, x, y, z), xp: n => giveXp(n), give: st => addItem(st),
  hurtPlayer, breakBlock: breakBlockBy, everyone: () => ON.everyone(), targetFor: p => ON.targetFor(p), nearest: p => ON.nearest(p), hitRep: (m, d, f, c) => ON.hitRep(m, d, f, c), get crowd() { return ON.here().length + 1; },
  ctxOf: id => { const o = ON.others.get(id); return o && ON.everyone().find(q => q !== MC && q.P === o.pp); }, shake: v => { shake = Math.max(shake, v); }, blind: t => { if (survival()) P.blind = Math.max(P.blind, t); },
  bossDown: m => bossDown(m), killed: (t, by) => { if (by && ON.others.has(by)) { ON.killed(by, t); return; } stats.kills = stats.kills || {}; stats.kills[t] = (stats.kills[t] || 0) + 1; }, toast: t => toast(t), coreHit: (x, y, z) => { if (world.get(x, y, z) === 87) { world.set(x, y, z, 0); coreDestroyed(x, y, z); } },
  get abyss() { return dim === 2 ? {y: AY, cores: FACTORIES.filter(F => world.get(F.x, F.top + 1, F.z) === 87).map(F => ({x: F.x, y: F.top + 1, z: F.z}))} : null; }
};
let dayLevel = 1;
function attackMob(hit) {
  if (P.atkCD > 0) return; P.atkCD = .45; swing = 1; ON.swing();
  const s = inv[sel], t = s && toolOf(s.id); let dmg = (t ? t.dmg : 1) + (P.fx && P.fx.str > 0 ? 3 : 0);
  const crit = !P.onGround && P.vel.y < -1 && !P.inWater; if (crit) dmg *= 1.5;
  hit.m.killedByPlayer = true;
  if (mobs.hurt(hit.m, survival() ? dmg : 999, P.pos, MC)) { AU.hit(); if (crit) mobs.puff(hit.m.pos.x, hit.m.pos.y + hit.m.def.h, hit.m.pos.z, '#ffe27a', 6, 2); if (t) useTool(sel, t.type === 'sword' ? 1 : 2); exhaust(.1); }
}

/* ── 청크 관리 ── */
const meshes = new Map();
function chunkKey(cx, cz) { return cx + ',' + cz; }
let chunkHere = '';
function updateChunks(budgetMs) {
  const t0 = performance.now(), pcx = Math.floor(P.pos.x / CS), pcz = Math.floor(P.pos.z / CS), R = OPT.dist;
  const need = [], here = pcx + ',' + pcz + ',' + R + ',' + dim;
  if (here !== chunkHere) for (let dz = -R - 1; dz <= R + 1; dz++) for (let dx = -R - 1; dx <= R + 1; dx++) { if (dx * dx + dz * dz > (R + 1.5) * (R + 1.5)) continue; const k = chunkKey(pcx + dx, pcz + dz); if (!world.chunks.has(k)) need.push([dx * dx + dz * dz, pcx + dx, pcz + dz]); }
  need.sort((a, b) => a[0] - b[0]);
  for (const [, cx, cz] of need) { world.generate(cx, cz); if (performance.now() - t0 > budgetMs * .5) break; }
  if (here !== chunkHere && performance.now() - t0 <= budgetMs * .5) chunkHere = here; // 둘레가 다 만들어졌으면 자리를 옮길 때까지 다시 찾지 않음
  const todo = [];
  for (const c of world.chunks.values()) { const dx = c.cx - pcx, dz = c.cz - pcz; if (dx * dx + dz * dz > (R + .5) * (R + .5)) continue; if (!c.dirty) continue;
    if (!world.chunks.has(chunkKey(c.cx + 1, c.cz)) || !world.chunks.has(chunkKey(c.cx - 1, c.cz)) || !world.chunks.has(chunkKey(c.cx, c.cz + 1)) || !world.chunks.has(chunkKey(c.cx, c.cz - 1))) continue;
    todo.push([dx * dx + dz * dz, c]); }
  todo.sort((a, b) => a[0] - b[0]);
  for (const [, c] of todo) { remesh(c); if (performance.now() - t0 > budgetMs) break; }
  for (const [k, c] of world.chunks) { const dx = c.cx - pcx, dz = c.cz - pcz; if (dx * dx + dz * dz > (R + 3.5) * (R + 3.5)) { dropMesh(k); world.forget(k); } }
}
function remesh(c) { const k = chunkKey(c.cx, c.cz); dropMesh(k); const m = buildMesh(world, c); if (m.solid) scene.add(m.solid); if (m.water) scene.add(m.water); meshes.set(k, m); c.dirty = false; }
/* ── 횃불 불꽃: 가까운 횃불만 점 하나씩 (그리기 1번) ── */
const FLN = 160, flGeo = new THREE.BufferGeometry(); flGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(FLN * 3), 3).setUsage(THREE.DynamicDrawUsage)); flGeo.setDrawRange(0, 0);
const flMat = new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: {t: {value: 0}, px: {value: 600}},
  vertexShader: 'uniform float px,t; varying float vS; void main(){ vS=fract(sin(dot(floor(position),vec3(12.9,78.2,37.7)))*43758.5)*6.28; vec4 m=modelViewMatrix*vec4(position,1.); gl_PointSize=clamp(px*.62/-m.z,2.,420.); gl_Position=projectionMatrix*m; }',
  fragmentShader: `uniform float t; varying float vS;
    void main(){ vec2 p=gl_PointCoord*2.-1.; p.y=-p.y; float gl=exp(-dot(p,p)*3.2)*.34; p*=2.6; p.y+=.35; p=floor(p*9.)/9.; // 도트 느낌
      float w=sin(t*9.+vS+p.y*4.)*.16*max(p.y,0.); p.x+=w; float h=1.05+.18*sin(t*13.+vS*3.); float r=.52*(1.-smoothstep(-.4,h,p.y))*smoothstep(-.62,-.2,p.y);
      float d=abs(p.x)/max(r,.001); float f=step(d,1.)*step(p.y,h)*step(-.6,p.y); vec3 c=mix(vec3(1.,.95,.62),mix(vec3(1.,.66,.14),vec3(1.,.3,.06),smoothstep(.1,.95,p.y)),smoothstep(.15,.75,d+max(p.y,0.)*.35));
      gl_FragColor=vec4(c*f+vec3(1.,.55,.18)*gl,1.); if(f+gl<.02) discard; }`});
const flames = new THREE.Points(flGeo, flMat); flames.frustumCulled = false; scene.add(flames); let flT = 0;
function updateFlames(dt, now) {
  flMat.uniforms.t.value = now / 1000 % 1000; flMat.uniforms.px.value = renderer.domElement.height / 1.45;
  material.uniforms.uFlick.value = waterMat.uniforms.uFlick.value = 1 + Math.sin(now * .011) * .018 + Math.sin(now * .027) * .014;
  flT -= dt; if (flT > 0) return; flT = .2; const a = flGeo.attributes.position.array, L = [];
  for (const m of meshes.values()) if (m.torches) for (let i = 0; i < m.torches.length; i += 4) { const d = Math.hypot(m.torches[i] - P.pos.x, m.torches[i + 1] - P.pos.y, m.torches[i + 2] - P.pos.z); if (d < 56) L.push([d, m.torches[i], m.torches[i + 1], m.torches[i + 2], m.torches[i + 3]]); }
  if (L.length > FLN) L.sort((p, q) => p[0] - q[0]); const n = Math.min(FLN, L.length);
  for (let i = 0; i < n; i++) { const q = torchTip(L[i][4]); a[i * 3] = L[i][1] + q[0]; a[i * 3 + 1] = L[i][2] + q[1] + .06; a[i * 3 + 2] = L[i][3] + q[2]; if (L[i][0] < 14 && Math.random() < .05) mobs.puff(L[i][1] + q[0], L[i][2] + q[1] + .1, L[i][3] + q[2], '#8a7a80', 1, .3); }
  flGeo.setDrawRange(0, n); flGeo.attributes.position.needsUpdate = true;
}
function dropMesh(k) { const m = meshes.get(k); if (!m) return; for (const me of [m.solid, m.water]) if (me) { scene.remove(me); me.geometry.dispose(); } meshes.delete(k); }

/* ── 생존: 피해·회복·에너지 ── */
const survival = () => mode === 'survival';
function exhaust(v) { if (survival()) P.exh += v; }
function damage(n, why) {
  if (!survival() || P.dead || n <= 0) return;
  if (P.invuln > 0) return; P.invuln = .5;
  P.hp = Math.max(0, P.hp - n); exhaust(.1); hurtFlash = .7; camKick = .25; AU.hurt();
  if (P.hp <= 0) die(why);
  renderStats();
}
function heal(n) { P.hp = Math.min(20, P.hp + n); renderStats(); }
function giveXp(n) {
  if (n <= 0) return; P.xp += n; AU.xp();
  let need; while (P.xp >= (need = 7 + P.lvl * 2)) { P.xp -= need; P.lvl++; AU.level(); toast(`ATP 레벨 ${P.lvl}!`); }
  renderStats();
}
const DEATH = {fall: '높은 곳에서 떨어져', lysis: '용해액에 녹아', drown: '산소가 모자라', starve: '에너지(ATP)가 바닥나', void: '세계 밖으로 떨어져', blast: '용해 아메바가 터져서', mob: '생물의 공격을 받아', heat: '열수 분출구에 데어', plasma: '뜨거운 혈장에 데어'};
function die(why) {
  P.dead = true; state = 'dead'; if (survival()) stats.deaths++; breakHold = false; useHold = false; for (const k in keys) keys[k] = false;
  if (ui.open) ui.closeUI(); doneTile();
  document.exitPointerLock && document.exitPointerLock();
  // 가진 것을 그 자리에 떨어뜨림
  for (let i = 0; i < 40; i++) if (inv[i]) { spawnDrop(inv[i], P.pos.x, P.pos.y + 1, P.pos.z, true); inv[i] = null; }
  P.lvl = 0; P.xp = 0;
  renderHotbar(); renderStats();
  $('#deathWhy').textContent = why === 'mob' && lastHitBy ? `${lastHitBy}에게 당해 세포가 분해되었어요.` : `${DEATH[why] || ''} 세포가 분해되었어요.`;
  $('#death').classList.remove('hidden');
}
function respawn() {
  P.dead = false; P.hp = 20; P.energy = 20; P.sat = 5; P.exh = 0; P.air = 10; P.lysisT = 0; P.blind = 0; P.sick = 0; P.fallTop = null; P.vel.set(0, 0, 0);
  if (dim !== 0) switchDim(0, new THREE.Vector3(spawn[0], spawn[1], spawn[2]));
  let s = spawn;
  if (bed && world.get(bed[0], bed[1], bed[2]) === 34) s = [bed[0] + .5, bed[1] + 1, bed[2] + .5]; else if (bed) { bed = null; toast('휴면 캡슐이 없어져서 처음 지점에서 깨어났어요'); }
  P.pos.set(s[0], s[1], s[2]); ensureAround(); if (isSolid(world.get(Math.floor(P.pos.x), Math.floor(P.pos.y), Math.floor(P.pos.z))) || !bed) P.pos.y = world.surface(Math.floor(P.pos.x), Math.floor(P.pos.z)) + 1.01;
  $('#death').classList.add('hidden'); state = 'play'; lockPointer(); renderStats();
}
function ensureAround() { const pcx = Math.floor(P.pos.x / CS), pcz = Math.floor(P.pos.z / CS); for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) world.ensure(pcx + dx, pcz + dz); }

function survivalTick(dt) {
  if (!survival()) { P.hp = 20; P.energy = 20; P.air = 10; return; }
  P.invuln = Math.max(0, P.invuln - dt);
  for (const k in P.fx) { P.fx[k] -= dt; if (P.fx[k] <= 0) { delete P.fx[k]; toast(`${FX_NAME[k]} 효과가 끝났어요`); } }
  // 에너지 소모
  P.blind = Math.max(0, P.blind - dt); if (P.sick > 0) { P.sick -= dt; exhaust(dt * .6); }
  if (diff === 0) { P.exh = 0; P.energy = 20; P.regenT += dt; if (P.regenT > 1.5 && P.hp < 20) { P.regenT = 0; heal(1); } }
  while (P.exh >= 4) { P.exh -= 4; if (P.sat > 0) P.sat = Math.max(0, P.sat - 1); else P.energy = Math.max(0, P.energy - 1); renderStats(); }
  // 회복·굶주림
  if (P.energy >= 18 && P.hp < 20) { P.regenT += dt; if (P.regenT > 3) { P.regenT = 0; heal(1); exhaust(1.5); } } else P.regenT = 0;
  if (P.energy <= 0) { P.starveT += dt; if (P.starveT > 4) { P.starveT = 0; if (P.hp > DIFF[diff].starveMin) { P.invuln = 0; damage(1, 'starve'); } } } else P.starveT = 0;
  // 산소
  const head = world.get(Math.floor(P.pos.x), Math.floor(P.pos.y + EYE), Math.floor(P.pos.z));
  if (isLiquid(head)) { P.air -= dt; if (P.air <= 0) { P.air = 0; P.airT += dt; if (P.airT > 1) { P.airT = 0; P.invuln = 0; damage(2, 'drown'); } } }
  else P.air = Math.min(10, P.air + dt * 5);
  // 열수 분출구
  if (world.get(Math.floor(P.pos.x), Math.floor(P.pos.y - .05), Math.floor(P.pos.z)) === 64 && P.onGround && !(P.fx.heat > 0)) damage(1, 'heat');
  // 뜨거운 혈장
  let inPlasma = false; for (const dy of [.1, 1]) if (world.get(Math.floor(P.pos.x), Math.floor(P.pos.y + dy), Math.floor(P.pos.z)) === 67) inPlasma = true;
  if (P.fx.heat > 0) inPlasma = false;
  if (inPlasma) { plasmaT -= dt; if (plasmaT <= 0) { plasmaT = .8; P.invuln = 0; damage(3, 'plasma'); } } else plasmaT = 0;
  // 용해액
  let inLysis = false; for (const dy of [.1, 1]) if (world.get(Math.floor(P.pos.x), Math.floor(P.pos.y + dy), Math.floor(P.pos.z)) === 11) inLysis = true;
  if (inLysis) { P.lysisT = 4; damage(4, 'lysis'); } else if (P.lysisT > 0) { P.lysisT -= dt; if (Math.floor(P.lysisT + dt) !== Math.floor(P.lysisT)) { P.invuln = 0; damage(1, 'lysis'); } }
}

/* ── 물리 ── */
function solidAt(x, y, z) { return isSolid(world.get(Math.floor(x), Math.floor(y), Math.floor(z))); }
function boxHits(p) { for (let y = Math.floor(p.y); y <= Math.floor(p.y + PH - 1e-4); y++) for (let z = Math.floor(p.z - HW); z <= Math.floor(p.z + HW - 1e-4); z++) for (let x = Math.floor(p.x - HW); x <= Math.floor(p.x + HW - 1e-4); x++) if (isSolid(world.get(x, y, z))) return [x, y, z]; return null; }
function moveAxis(ax, d) {
  if (!d) return false; const p = P.pos; p[ax] += d; const h = boxHits(p); if (!h) return false;
  if (ax === 'y') p.y = d > 0 ? h[1] - PH - 1e-4 : h[1] + 1; else { const c = ax === 'x' ? h[0] : h[2]; p[ax] = d > 0 ? c - HW - 1e-4 : c + 1 + HW + 1e-4; }
  return true;
}
const keys = {}; const touchMove = {x: 0, y: 0}; let touchJump = false;
const edgeStop = p => !solidAt(p.x - HW + .05, p.y - .1, p.z - HW + .05) && !solidAt(p.x + HW - .05, p.y - .1, p.z - HW + .05) && !solidAt(p.x - HW + .05, p.y - .1, p.z + HW - .05) && !solidAt(p.x + HW - .05, p.y - .1, p.z + HW - .05);
function physics(dt) {
  const p = P.pos, v = P.vel;
  const feet = world.get(Math.floor(p.x), Math.floor(p.y + .4), Math.floor(p.z)); const wasWater = P.inWater; P.inWater = isLiquid(feet);
  if (P.inWater && !wasWater && v.y < -4) AU.splash();
  let fx = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + touchMove.x, fz = (keys.KeyS ? 1 : 0) - (keys.KeyW ? 1 : 0) + touchMove.y;
  const fl = Math.hypot(fx, fz); if (fl > 1) { fx /= fl; fz /= fl; }
  P.sneak = !!(keys.ShiftLeft || keys.ShiftRight || sneakToggle) && !P.fly;
  const canSprint = !survival() || P.energy > 6;
  const sprint = canSprint && (keys.ControlLeft || P.sprint || (TOUCH && Math.hypot(touchMove.x, touchMove.y) > .95)) && fz < 0 && !P.sneak;
  const eatSlow = eating ? .35 : 1;
  const speed = (P.fly ? (sprint ? 16 : 9) : P.inWater ? 2.4 : P.sneak ? 1.4 : sprint ? 5.8 : 4.3) * eatSlow * (P.fx && P.fx.speed > 0 && !P.fly ? 1.3 : 1);
  const sy = Math.sin(P.yaw), cy = Math.cos(P.yaw);
  const wx = (fx * cy + fz * sy) * speed, wz = (-fx * sy + fz * cy) * speed;
  const acc = P.onGround || P.fly || P.inWater ? 14 : 3; v.x += (wx - v.x) * Math.min(1, acc * dt); v.z += (wz - v.z) * Math.min(1, acc * dt);
  const jump = keys.Space || touchJump;
  if (P.fly) { const up = (jump ? 1 : 0) - ((keys.ShiftLeft || sneakToggle) ? 1 : 0); v.y += (up * 9 - v.y) * Math.min(1, 10 * dt); }
  else if (P.inWater) { v.y -= 9 * dt; v.y *= Math.pow(.25, dt); if (jump) v.y = Math.min(v.y + 22 * dt, 3.2); }
  else { v.y -= 30 * dt; if (v.y < -55) v.y = -55; if (jump && P.onGround) { v.y = 8.9; P.onGround = false; exhaust(sprint ? .2 : .05); } }
  const ox = p.x, oz = p.z;
  moveAxis('x', v.x * dt) && (v.x = 0);
  if (P.sneak && P.onGround && edgeStop(p)) { p.x = ox; v.x = 0; }
  moveAxis('z', v.z * dt) && (v.z = 0);
  if (P.sneak && P.onGround && edgeStop(p)) { p.z = oz; v.z = 0; }
  if (sprint && P.onGround) exhaust(Math.hypot(p.x - ox, p.z - oz) * .1);
  const vy = v.y; const hitY = moveAxis('y', v.y * dt);
  const wasGround = P.onGround;
  if (hitY) { P.onGround = vy < 0; v.y = 0; } else P.onGround = false;
  // 낙하 피해
  if (P.inWater || P.fly) P.fallTop = null;
  else if (!P.onGround) { if (P.fallTop === null || p.y > P.fallTop) P.fallTop = Math.max(P.fallTop ?? p.y, p.y); }
  else if (!wasGround && P.fallTop !== null) { const d = P.fallTop - p.y - 3; P.fallTop = null; if (d >= 1) { P.invuln = 0; damage(Math.floor(d), 'fall'); } }
  else P.fallTop = null;
  if (P.onGround && P.fly) P.fly = false;
  if (P.onGround && Math.hypot(v.x, v.z) > 1) { P.stepT -= dt * Math.hypot(v.x, v.z); if (P.stepT <= 0) { P.stepT = 2.2; AU.step(world.get(Math.floor(p.x), Math.floor(p.y - .1), Math.floor(p.z))); } }
  if (p.y < -20) { if (survival()) { P.invuln = 0; P.hp = 1; damage(99, 'void'); } else { p.y = CH; v.set(0, 0, 0); } }
}

/* ── 조준(광선) ── */
function raycast(maxD) {
  const o = camera.getWorldPosition(new THREE.Vector3()), d = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
  let x = Math.floor(o.x), y = Math.floor(o.y), z = Math.floor(o.z); const sx = Math.sign(d.x), sy = Math.sign(d.y), sz = Math.sign(d.z);
  const tdx = Math.abs(1 / d.x), tdy = Math.abs(1 / d.y), tdz = Math.abs(1 / d.z);
  let tx = (sx > 0 ? x + 1 - o.x : o.x - x) * tdx, ty = (sy > 0 ? y + 1 - o.y : o.y - y) * tdy, tz = (sz > 0 ? z + 1 - o.z : o.z - z) * tdz; let n = [0, 0, 0], t = 0;
  while (t <= maxD) {
    const id = world.get(x, y, z); if (id && !isLiquid(id) && id !== 74) return {x, y, z, n, id};
    if (tx < ty && tx < tz) { x += sx; t = tx; tx += tdx; n = [-sx, 0, 0]; } else if (ty < tz) { y += sy; t = ty; ty += tdy; n = [0, -sy, 0]; } else { z += sz; t = tz; tz += tdz; n = [0, 0, -sz]; }
  }
  return null;
}

/* ── 떨어진 아이템 ── */
const drops = [];
function spawnDrop(st, x, y, z, scatter, vel, remote) {
  if (!st || !st.id || st.n <= 0) return null;
  const m = itemMesh(st.id); const flat = !isBlockItem(st.id) || BLOCKS[st.id].kind === 'plant' || BLOCKS[st.id].kind === 'torch'; m.scale.setScalar(flat ? .38 : .24); scene.add(m);
  const v = vel ? vel.clone() : new THREE.Vector3((Math.random() - .5) * (scatter ? 5 : 2), 3 + Math.random() * 2, (Math.random() - .5) * (scatter ? 5 : 2));
  drops.push({st: {...st}, m, flat, pos: new THREE.Vector3(x, y, z), v, age: 0, pick: vel ? 1.5 : .5, spin: Math.random() * 6});
  const d = drops[drops.length - 1]; if (!remote) ON.dropNew(d); return d;
}
function throwStack(st) { const d = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).multiplyScalar(6); d.y += 1.5; spawnDrop(st, camera.position.x, camera.position.y - .3, camera.position.z, false, d); }
function updateDrops(dt) {
  for (let i = drops.length - 1; i >= 0; i--) {
    const d = drops[i]; d.age += dt; d.spin += dt * 1.5;
    if (d.age > 300 || d.pos.y < -10) { killDrop(i); continue; }
    const fx = Math.floor(d.pos.x), fz = Math.floor(d.pos.z);
    const inside = world.get(fx, Math.floor(d.pos.y), fz);
    if (inside === 11) { killDrop(i); continue; } // 용해액에 녹음
    if (isSolid(inside)) { d.pos.y = Math.floor(d.pos.y) + 1.13; d.v.y = 0; }
    d.v.y -= (isLiquid(inside) ? 4 : 22) * dt; if (isLiquid(inside)) { d.v.multiplyScalar(Math.pow(.2, dt)); d.v.y += 6 * dt; }
    const nx = d.pos.x + d.v.x * dt, nz = d.pos.z + d.v.z * dt;
    if (!isSolid(world.get(Math.floor(nx), Math.floor(d.pos.y), Math.floor(d.pos.z)))) d.pos.x = nx; else d.v.x *= -.3;
    if (!isSolid(world.get(Math.floor(d.pos.x), Math.floor(d.pos.y), Math.floor(nz)))) d.pos.z = nz; else d.v.z *= -.3;
    const ny = d.pos.y + d.v.y * dt;
    if (d.v.y < 0 && isSolid(world.get(Math.floor(d.pos.x), Math.floor(ny - .13), Math.floor(d.pos.z)))) { d.pos.y = Math.floor(ny - .13) + 1.13; d.v.y = 0; d.v.x *= Math.pow(.02, dt); d.v.z *= Math.pow(.02, dt); }
    else d.pos.y = ny;
    // 줍기
    if (!P.dead && d.age > d.pick) {
      const dx = P.pos.x - d.pos.x, dy = P.pos.y + .8 - d.pos.y, dz = P.pos.z - d.pos.z, dist = Math.hypot(dx, dy, dz);
      if (dist < 2.4) {
        if (dist > .6) { d.pos.x += dx * dt * 8; d.pos.y += dy * dt * 8; d.pos.z += dz * dt * 8; }
        else if (ON.on() && d.own !== ON.N.me) { if (canHold(d.st)) ON.dropWant(d); }
        else { const had = d.st.n, left = addItem(d.st); if (left < had) { AU.pop(); if (ui.open) ui.refresh(); } if (!left) { ON.dropGone(d); killDrop(i); continue; } if (left < had) { ON.dropGone(d); d.st.n = left; ON.dropNew(d); } }
      }
    }
    d.m.position.set(d.pos.x, d.pos.y + Math.sin(d.age * 2.5) * .06 + .08, d.pos.z);
    if (d.flat) d.m.rotation.set(0, Math.atan2(camera.position.x - d.pos.x, camera.position.z - d.pos.z), 0); else d.m.rotation.set(0, d.spin, 0);
  }
}
function canHold(st) { return inv.slice(0, 36).some(s => !s || (s.id === st.id && !st.d && !s.d && s.n < maxStack(st.id))); }
function killDrop(i) { const d = drops[i]; scene.remove(d.m); if (d.m.material !== plainMat) d.m.material.dispose(); drops.splice(i, 1); }

/* ── 캐기·놓기·쓰기 ── */
let target = null, breaking = null, breakHold = false, useHold = false, useCool = 0, hurtFlash = 0, swing = 0, camKick = 0;
let eating = null; // {slot, t}
let charging = null; // 주사총 힘 모으기
const parts = []; const partGeo = new THREE.BoxGeometry(.12, .12, .12);
function burst(x, y, z, id) { const c = blockColor(id); for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(partGeo, new THREE.MeshBasicMaterial({color: c.clone().multiplyScalar(.7 + Math.random() * .5)})); m.position.set(x + .5 + (Math.random() - .5) * .6, y + .5 + (Math.random() - .5) * .6, z + .5 + (Math.random() - .5) * .6); scene.add(m); parts.push({m, v: new THREE.Vector3((Math.random() - .5) * 4, Math.random() * 4, (Math.random() - .5) * 4), t: .6 + Math.random() * .4}); } }
const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
function blockDrops(id, ok) {
  const b = BLOCKS[id]; if (!ok) return [];
  if (id === 14) { const out = []; if (Math.random() < .07) out.push({id: 35, n: 1}); if (Math.random() < .05) out.push({id: 265, n: 1}); return out; }
  if (id === 31) return Math.random() < .35 ? [{id: 264, n: 1}] : [];
  if (id === 56) { const out = [{id: 265, n: rint(1, 3)}]; if (Math.random() < .3) out.push({id: 56, n: 1}); return out; }
  if (!b.drop) return [];
  const n = b.dropN ? rint(b.dropN[0], b.dropN[1]) : 1; return n ? [{id: b.drop, n}] : [];
}
function useTool(slotI, amount = 1) {
  const s = inv[slotI]; const t = s && toolOf(s.id); if (!t || !survival()) return;
  s.d = (s.d || 0) + amount; if (s.d >= t.dur) { inv[slotI] = null; AU.broke(); toast(`${itemName(s.id)}이(가) 닳아 부서졌어요`); }
  renderHotbar();
}
function removeTileAt(x, y, z) {
  const k = tkey(x, y, z), t = tiles[k]; if (!t) return; delete tiles[k];
  if (ui.open && ui.tile === t) { ui.closeUI(); openTile = null; ON.unlock(); if (state === 'ui') { state = 'play'; lockPointer(); } }
  const list = t.type === 'box' ? t.slots : t.type === 'inc' ? [t.in, t.fuel, t.out] : [];
  for (const s of list) if (s) spawnDrop(s, x + .5, y + .5, z + .5, true);
  if (t.type === 'inc' && t.xp >= 1) giveXp(Math.floor(t.xp));
}
function doBreak(t) {
  const id = world.get(t.x, t.y, t.z); if (!id || BLOCKS[id].h === Infinity) return;
  const info = digInfo(id, inv[sel] && inv[sel].id, !survival());
  const k0 = tkey(t.x, t.y, t.z), tile0 = tiles[k0];
  if (id === 26 && !tile0 && world.loot[k0] && survival()) tiles[k0] = lootTile(world.loot[k0]);
  world.set(t.x, t.y, t.z, 0); burst(t.x, t.y, t.z, id); AU.brk(id); swing = 1; ON.swing(); exhaust(.005);
  removeTileAt(t.x, t.y, t.z);
  breakLinked(t.x, t.y, t.z, id, tile0);
  const above = world.get(t.x, t.y + 1, t.z); if (above && (BLOCKS[above].kind === 'plant' || BLOCKS[above].kind === 'flat')) { world.set(t.x, t.y + 1, t.z, 0); delete tiles[tkey(t.x, t.y + 1, t.z)]; if (survival()) for (const st of blockDrops(above, true)) spawnDrop(st, t.x + .5, t.y + 1.3, t.z + .5); }
  dropTorches(t.x, t.y, t.z);
  for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0]]) { const n = world.get(t.x + dx, t.y + dy, t.z + dz); if (isLiquid(n)) { flowQ.push([t.x, t.y, t.z, n, 4]); break; } }
  if (survival()) {
    for (const st of blockDrops(id, info.ok)) spawnDrop(st, t.x + .5, t.y + .4, t.z + .5);
    if (info.ok && BLOCKS[id].xp) giveXp(rint(0, BLOCKS[id].xp) + (BLOCKS[id].xp > 2 ? 1 : 0));
    if (BLOCKS[id].h > 0) useTool(sel, toolOf(inv[sel] && inv[sel].id) && toolOf(inv[sel].id).type === 'sword' ? 2 : 1);
    if (!info.ok && BLOCKS[id].tier) toast(BLOCKS[id].tier > 1 ? `${['', '', '뼈', '헤모 철'][BLOCKS[id].tier]} 이상의 채굴 집게가 있어야 얻을 수 있어요` : '채굴 집게로 캐야 얻을 수 있어요');
  }
  markSave();
}
// 받치던 블록이 사라진 횃불은 떨어짐
function dropTorches(x, y, z) {
  if (isSolid(world.get(x, y, z))) return;
  for (const [f, dx, dy, dz] of [[2, 0, 1, 0], [0, 1, 0, 0], [1, -1, 0, 0], [4, 0, 0, 1], [5, 0, 0, -1]]) { const X = x + dx, Y = y + dy, Z = z + dz; if (world.get(X, Y, Z) !== TORCH) continue; const g = world.faceOf(X, Y, Z); if ((g < 0 ? 2 : g) !== f) continue;
    world.set(X, Y, Z, 0); delete world.facing[tkey(X, Y, Z)]; if (survival()) spawnDrop({id: TORCH, n: 1}, X + .5, Y + .3, Z + .5); }
}
// 문 두 칸·근육 팔처럼 붙어 있는 블록 같이 정리
function breakLinked(x, y, z, id, tile0) {
  const k = tkey(x, y, z);
  if (id === 50 || id === 51) for (const dy of [1, -1]) { const o = world.get(x, y + dy, z); if (o === 50 || o === 51) { world.set(x, y + dy, z, 0); delete world.facing[tkey(x, y + dy, z)]; delete tiles[tkey(x, y + dy, z)]; break; } }
  if (id === 75 || id === 74) closePortalNear(x, y, z);
  if (id === 87) coreDestroyed(x, y, z);
  if (id === 46) { const f = world.faceOf(x, y, z), [dx, dy, dz] = circuit.DIRS[f < 0 ? 0 : f]; if (world.get(x + dx, y + dy, z + dz) === 47) { world.set(x + dx, y + dy, z + dz, 0); delete tiles[tkey(x + dx, y + dy, z + dz)]; } }
  if (id === 47 && tile0 && tile0.of) { const [mx, my, mz] = tile0.of.split(',').map(Number); if (world.get(mx, my, mz) === 46) world.set(mx, my, mz, 45); }
  delete world.facing[k];
}
const flowQ = []; let flowT = 0;
function flow(dt) { flowT -= dt; if (flowT > 0 || !flowQ.length) return; flowT = .35; const n = flowQ.splice(0, 24);
  for (const [x, y, z, id, life] of n) { const was = world.get(x, y, z); if (was && was !== TORCH) continue; if (was) { delete world.facing[tkey(x, y, z)]; if (survival() && id === 10) spawnDrop({id: TORCH, n: 1}, x + .5, y + .5, z + .5); AU.hiss(); } world.set(x, y, z, id); if (life <= 0) continue; if (!world.get(x, y - 1, z) || world.get(x, y - 1, z) === TORCH) flowQ.push([x, y - 1, z, id, life]); else for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if ((!world.get(x + dx, y, z + dz) || world.get(x + dx, y, z + dz) === TORCH) && world.get(x + dx, y - 1, z + dz)) flowQ.push([x + dx, y, z + dz, id, life - 1]); } }
function doPlace(t) {
  const it = inv[sel]; if (!it || !isBlockItem(it.id)) return false; const id = it.id, b = BLOCKS[id];
  const x = t.x + t.n[0], y = t.y + t.n[1], z = t.z + t.n[2];
  const cur = world.get(x, y, z); if (cur && !isLiquid(cur) && BLOCKS[cur].kind !== 'plant') return false;
  if (b.kind === 'plant') { const below = world.get(x, y - 1, z); if (!isSolid(below) || (id === 35 && ![1, 2, 8].includes(below)) || (id === 56 && ![55, 1, 2].includes(below))) return false; }
  if (b.kind === 'flat' && BLOCKS[world.get(x, y - 1, z)]?.kind !== 'solid') return false;
  let tf = 2; if (b.kind === 'torch') { // 바닥 또는 바라본 벽에 붙임 (tf: 벽에서 바깥을 보는 방향)
    const holds = (a, bb, c) => isSolid(world.get(a, bb, c)); if (cur && isLiquid(cur)) { toast('물속에서는 횃불이 꺼져요'); return false; }
    if (t.n[1] === 0 && holds(t.x, t.y, t.z)) tf = t.n[0] > 0 ? 0 : t.n[0] < 0 ? 1 : t.n[2] > 0 ? 4 : 5;
    else if (!holds(x, y - 1, z)) { tf = [0, 1, 4, 5].find(f => holds(x - circuit.DIRS[f][0], y, z - circuit.DIRS[f][2])) ?? -1; if (tf < 0) return false; } }
  if (id === 50) { const up = world.get(x, y + 1, z); if ((up && !isLiquid(up) && BLOCKS[up].kind !== 'plant') || y + 1 >= CH) return false; const p = P.pos; if (x + 1 > p.x - HW && x < p.x + HW && z + 1 > p.z - HW && z < p.z + HW && y + 2 > p.y && y < p.y + PH) return false; }
  if (isSolid(id)) { const p = P.pos; if (x + 1 > p.x - HW && x < p.x + HW && z + 1 > p.z - HW && z < p.z + HW && y + 1 > p.y && y < p.y + PH) return false; }
  if (y < 1 || y >= CH) return false;
  if (dim === 1 && id === 10) { burst(x, y, z, 10); AU.splash(); toast('너무 뜨거워서 체액이 금세 증발했어요'); if (survival()) { it.n--; if (it.n <= 0) inv[sel] = null; renderHotbar(); } return true; }
  const fk = tkey(x, y, z);
  if (id === TORCH) world.facing[fk] = tf; else if (id === 43) world.facing[fk] = lookFace();
  else if (id === 45 || id === 52) world.facing[fk] = P.pitch > .85 ? 3 : P.pitch < -.85 ? 2 : opposite(lookFace());
  else if (id === 50) { world.facing[fk] = world.facing[tkey(x, y + 1, z)] = lookFace(); world.set(x, y + 1, z, 50); }
  world.set(x, y, z, id); AU.place(); swing = 1; ON.swing();
  if (id === 26) tiles[tkey(x, y, z)] = {type: 'box', slots: Array(27).fill(null)};
  if (id === 25) tiles[tkey(x, y, z)] = {type: 'inc', in: null, fuel: null, out: null, burn: 0, burnMax: 0, prog: 0, xp: 0};
  if (id === 35) tiles[tkey(x, y, z)] = {type: 'sap', t: 60 + Math.random() * 90};
  ON.sendTile(fk, tiles[fk]);
  if (survival()) { it.n--; if (it.n <= 0) inv[sel] = null; renderHotbar(); }
  if (isLiquid(id)) flowQ.push([x, y - 1, z, id, 4]);
  markSave(); return true;
}
function lookFace() { const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw); return Math.abs(fx) > Math.abs(fz) ? (fx > 0 ? 0 : 1) : (fz > 0 ? 4 : 5); }
function isNight() { return Math.sin(time * Math.PI * 2) < -.08; }
// 오른쪽 클릭/톡/사용 버튼
function useAction(fromHold) {
  if (state !== 'play' || P.dead) return;
  const t = target;
  if (t && !P.sneak && !fromHold) {
    const id = t.id;
    if (id === 24) { openScreen('table'); return; }
    if ((id === 25 || id === 36 || id === 26) && !fromHold) { const who = ON.lockedBy(tkey(t.x, t.y, t.z)); if (who) { toast(`${who}님이 쓰는 중이에요. 잠시 기다려 주세요`); return; } }
    if (id === 25 || id === 36) { const k = tkey(t.x, t.y, t.z); tiles[k] = tiles[k] || {type: 'inc', in: null, fuel: null, out: null, burn: 0, burnMax: 0, prog: 0, xp: 0}; ON.lock(k); openTile = k; openScreen('inc', tiles[k]); return; }
    if (id === 26) { const k = tkey(t.x, t.y, t.z); tiles[k] = tiles[k] || (world.loot[k] ? lootTile(world.loot[k]) : {type: 'box', slots: Array(27).fill(null)}); AU.door(); ON.lock(k); openTile = k; ON.sendTile(k, tiles[k]); openScreen('box', tiles[k]); markSave(); return; }
    if (id === 39 || id === 40) { world.set(t.x, t.y, t.z, id === 39 ? 40 : 39); AU.click(); swing = 1; markSave(); return; }
    if (id === 43 || id === 44) { const k = tkey(t.x, t.y, t.z), tt = tiles[k] || (tiles[k] = {}); tt.delay = (tt.delay || 1) % 4 + 1; ON.sendTile(k, tt); AU.click(); toast(`시냅스 지연: ${tt.delay}틱 (${(tt.delay * .1).toFixed(1)}초)`); markSave(); return; }
    if (id === 50 || id === 51) { circuit.toggleDoor(t.x, t.y, t.z); swing = 1; markSave(); return; }
    if (id === 62) { openNote('연구 일지', journalText(t.x * 31 + t.z)); return; }
    if (id === 34) { useCapsule(t); return; }
    if (id === 77) { openEditor(); return; }
    if (id === 78 || id === 79) { useAltar(t); return; }
  }
  const s = inv[sel];
  if (mobTarget && !fromHold && mobTarget.m.def.kind === 'npc') { openTrade(mobTarget.m); return; }
  if (s && s.id === 334 && !fromHold) { useCompass(); return; }
  if (s && s.id === 340 && !fromHold) { useKey(); return; }
  if (s && drugOf(s.id) && !fromHold) { useDrug(s); return; }
  if (s && s.id === 339 && !fromHold) { if (t) plantSeed(t); else toast('칼슘 블록 받침을 바라보고 심어요'); return; }
  if (s && s.id === 335 && !fromHold) { openNote('연구 일지', journalText(Math.floor(Math.random() * 1e6))); return; }
  if (mobTarget && s && !fromHold) { const m = mobTarget.m; if (m.def.food === s.id && m.age >= 0) { if (m.loveCD > 0 || m.love > 0) { toast('지금은 쉬고 싶어 해요'); return; } m.love = 30; if (m.rep) ON.feed(m); if (survival()) { s.n--; if (!s.n) inv[sel] = null; renderHotbar(); } AU.love(); return; } }
  if (s && armorOf(s.id) && !fromHold) { const k = armorOf(s.id).slot; const old = inv[36 + k]; inv[36 + k] = s; inv[sel] = old; AU.place(); renderHotbar(); renderStats(true); markSave(); return; }
  if (s && bowOf(s.id)) { if (!fromHold && !charging) { if (survival() && !inv.slice(0, 36).some(x => x && x.id === 274)) { toast('바늘 가시가 없어요'); return; } charging = {t: 0, slot: sel}; } return; }
  if (s && foodOf(s.id) && survival()) { if (P.energy < 20 && !eating) eating = {slot: sel, id: s.id, t: 0}; else if (P.energy >= 20 && !fromHold) toast('배가 불러서 지금은 못 먹어요'); return; }
  if (t) doPlace(t);
}
function useCapsule(t) {
  if (dim === 1 || dim === 2) { toast('혈류 차원에서는 휴면할 수 없어요. 너무 뜨거워요!'); return; }
  if (isNight() && diff > 0 && mobs.list.some(m => m.def.kind === 'hostile' && m.pos.distanceTo(P.pos) < 10)) { toast('근처에 위험한 생물이 있어서 잘 수 없어요'); return; }
  bed = [t.x, t.y, t.z];
  if (!isNight()) { toast('부활 지점을 이 휴면 캡슐로 정했어요 (잠은 밤에만 잘 수 있어요)'); markSave(); return; }
  if (ON.on()) { state = 'sleep'; sleepT = 0; $('#sleepFade').classList.add('on'); ON.sleep(); return; }
  state = 'sleep'; const f = $('#sleepFade'); f.classList.add('on'); toast('휴면 상태로 대사를 줄이고 잠들어요…');
  setTimeout(() => { time = .02; f.classList.remove('on'); state = 'play'; lockPointer(); toast('좋은 아침! 부활 지점이 저장됐어요'); saveWorld(); }, 1800);
}
let sleepT = 0;
function stopSleep(why) { if (state !== 'sleep') return; $('#sleepFade').classList.remove('on'); state = 'play'; lockPointer(); if (why) toast(why); }
function fireBow() {
  const c = charging; charging = null; if (!c) return; const s = inv[c.slot]; if (!s || !bowOf(s.id)) return;
  const k = Math.min(1, c.t / 1); if (k < .15) return;
  if (survival()) { const i = inv.slice(0, 36).findIndex(x => x && x.id === 274); if (i < 0) return; inv[i].n--; if (!inv[i].n) inv[i] = null; s.d = (s.d || 0) + 1; if (s.d >= bowOf(s.id).dur) { inv[c.slot] = null; AU.broke(); } renderHotbar(); }
  const d = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
  mobs.shoot('spike', camera.position.clone().addScaledVector(d, .5), d.multiplyScalar(10 + k * 22), 'player', Math.round(2 + k * 7));
  AU.shoot(); swing = .6; ON.swing();
}
// 새싹 → 나무
function growTree(x, y, z) {
  const h = 4 + Math.floor(Math.random() * 3);
  for (let i = 1; i <= h + 1; i++) if (isSolid(world.get(x, y + i, z))) return false;
  world.set(x, y, z, 12); for (let i = 1; i < h; i++) world.set(x, y + i, z, 12);
  for (let dy = h - 2; dy <= h + 1; dy++) { const r = dy >= h ? 1 : 2; for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) { if (Math.abs(dx) === r && Math.abs(dz) === r && (dy > h - 1 || Math.random() < .5)) continue; if (!world.get(x + dx, y + dy, z + dz)) world.set(x + dx, y + dy, z + dz, 14); } }
  return true;
}
/* ── 4단계: 신경 회로 ── */
function occupied(x, y, z) {
  const inCell = (p, hw, h) => p.x + hw > x && p.x - hw < x + 1 && p.z + hw > z && p.z - hw < z + 1 && p.y < y + .45 && p.y + h > y;
  if (!P.dead && inCell(P.pos, HW, PH)) return true; for (const o of ON.here()) if (!o.pp.dead && inCell(o.to, HW, PH)) return true;
  for (const m of mobs.list) if (!m.dead && inCell(m.pos, m.def.w * (m.scale || 1) / 2, m.def.h * (m.scale || 1))) return true;
  return false;
}
function pushEntities(cells, [dx, dy, dz]) {
  const hitsCell = (p, hw, h) => cells.some(([x, y, z]) => p.x + hw > x && p.x - hw < x + 1 && p.z + hw > z && p.z - hw < z + 1 && p.y < y + 1 && p.y + h > y);
  if (hitsCell(P.pos, HW, PH)) { P.pos.x += dx * 1.02; P.pos.y += dy * 1.02 + (dy > 0 ? .05 : 0); P.pos.z += dz * 1.02; if (dy > 0) P.vel.y = Math.max(P.vel.y, 2); }
  for (const m of mobs.list) if (hitsCell(m.pos, m.def.w * (m.scale || 1) / 2, m.def.h * (m.scale || 1))) { m.pos.x += dx * 1.02; m.pos.y += dy * 1.02; m.pos.z += dz * 1.02; }
}
function fireTrap(x, y, z, f) {
  const [dx, dy, dz] = circuit.DIRS[f];
  const from = new THREE.Vector3(x + .5 + dx * .75, y + .5 + dy * .75, z + .5 + dz * .75), v = new THREE.Vector3(dx, dy, dz).multiplyScalar(16); v.y += dy ? 0 : 1.2;
  mobs.shoot('spike', from, v, 'trap', 3); mobs.puff(from.x, from.y, from.z, '#f4f0e8', 4, 1); AU.shoot();
}
const circuit = makeCircuit({get world() { return world; }, get tiles() { return tiles; }, tkey, occupied,
  mine: (x, z) => ON.mine(x, z), setBlock: (x, y, z, id) => { world.set(x, y, z, id); markSave(); }, fire: fireTrap, sfx: n => AU[n] && AU[n](), pushEntities});

/* ── 4단계: 구조물 보물·일지·교환·나침반·미니 보스 ── */
const LOOT = {
  house: [[265, 2, 6, .8], [268, 1, 3, .5], [12, 2, 6, .5], [256, 2, 5, .5], [264, 1, 4, .4], [330, 1, 2, .35], [56, 1, 2, .35], [35, 1, 2, .3]],
  lab: [[330, 1, 4, .9], [259, 1, 4, .6], [261, 2, 6, .6], [275, 1, 1, .2], [274, 4, 12, .5], [335, 1, 1, .7], [334, 1, 1, .25], [37, 4, 10, .5], [263, 1, 2, .2]],
  tower: [[330, 3, 7, 1], [277, 2, 5, .6], [266, 3, 8, .6], [263, 1, 3, .5], [259, 2, 5, .5], [262, 1, 3, .4], [292, 1, 1, .12]],
  mine: [[330, 3, 8, 1], [258, 4, 10, .7], [259, 2, 6, .6], [257, 4, 10, .6], [263, 1, 3, .4], [272, 2, 5, .4], [313, 1, 1, .1], [275, 1, 1, .15]],
  fortress: [[336, 1, 3, .7], [337, 2, 5, .8], [330, 4, 9, 1], [259, 3, 8, .6], [262, 2, 4, .6], [263, 1, 3, .5], [313, 1, 1, .15], [314, 1, 1, .15]],
  altar: [[346, 1, 2, .7], [336, 2, 4, .6], [330, 4, 8, 1], [341, 1, 2, .5], [343, 1, 1, .3], [263, 1, 3, .5], [274, 8, 16, .5]],
  temple: [[330, 4, 9, 1], [262, 2, 5, .6], [263, 2, 4, .6], [260, 2, 6, .5], [273, 1, 4, .4], [295, 1, 1, .12], [335, 1, 1, .4]]
};
function lootTile(kind) {
  const slots = Array(27).fill(null), tab = LOOT[kind] || LOOT.house;
  for (const [id, a, b, p] of tab) if (Math.random() < p) { let i = Math.floor(Math.random() * 27), g = 0; while (slots[i] && g++ < 30) i = (i + 1) % 27; const n = Math.min(maxStack(id), rint(a, b)); slots[i] = maxStack(id) === 1 ? {id, n: 1} : {id, n}; }
  return {type: 'box', slots};
}
const JOURNAL = [
  '연구 기록 #12\n세포 군락 주민들은 ATP 결정을 화폐처럼 쓴다. 물건을 넘겨주면 결정을 주고, 결정을 내면 귀한 물건을 판다. 리보솜 상인은 당분 열매를 특히 좋아한다.',
  '연구 기록 #19\n균류 탑 꼭대기에 거대한 버섯이 서 있다. 가까이 가면 깨어나 땅을 내려친다. 팔을 높이 드는 순간 물러서면 피할 수 있다. 쓰러뜨리면 "게놈 조각 A"가 나온다.',
  '연구 기록 #23\n사막 아래 화석 갱도는 미로처럼 얽혀 있다. 바닥의 압력 감지판을 밟으면 벽의 가시 발사기가 작동한다. 끝방의 화석 거인은 돌진하다 벽에 부딪히면 잠시 멍해진다.',
  '연구 기록 #31\n깊은 바다 밑 열수구 신전. 천장 바로 아래 한 줄의 공기층이 있어 숨을 쉴 수 있다. 해룡은 물 밖으로 나오지 못하지만 뜨거운 물방울을 뿜는다.',
  '연구 기록 #40\n게놈 조각 세 개(A·B·C)를 모두 모으면 무언가를 열 수 있다는 기록이 있다. 조각이 가리키는 곳은 세포 바깥, 혈류 너머의 또 다른 세계다…',
  '연구 기록 #44 · 회로 메모\n감각 스위치 → 신경 섬유선 → 램프. 섬유선은 한 칸마다 신호가 1씩 약해져서 8칸쯤 가면 끊긴다. 멀리 보내려면 중간에 시냅스 블록을 놓아 신호를 다시 키운다.',
  '연구 기록 #47 · 회로 메모\n근육 블록은 신호를 받으면 앞의 블록을 최대 12개까지 밀어낸다. 문 두 칸 옆에 압력 감지판을 놓으면 다가갈 때 저절로 열린다.',
  '연구 기록 #52\n탐사 나침반은 아직 정복하지 않은 수호자의 둥지 쪽을 가리킨다. 기록 세포 주민이 ATP 결정을 받고 판다.',
  '연구 기록 #61 · 최종 기록\n게놈 조각 세 개와 역전사 결정을 유전자 편집대에서 이으면 완전 게놈 열쇠가 된다. 열쇠를 들고 쓰면 땅속 깊은 곳(높이 14쯤) 고대 핵막 제단 쪽으로 빛이 날아간다.',
  '연구 기록 #63\n제단 둘레 핵공 기둥 네 개에 형광 결정을 넣고 제단에 열쇠를 꽂으면 바닥이 열린다고 한다. 그 아래는 원형질 심연… 돌아온 연구원은 없다.',
  '연구 기록 #66\n캡시드 여왕은 섬 둘레 복제 공장이 남아 있는 동안 보호막에 싸여 있다. 공장 꼭대기의 복제 핵을 주사총으로 맞히면 부술 수 있다.',
  '연구 기록 #58\n감염 둥지는 부수지 않으면 병원체를 계속 내보낸다. 철 채굴 집게 정도면 빨리 깰 수 있다.'
];
const journalText = n => JOURNAL[Math.abs(Math.floor(n)) % JOURNAL.length];
function openNote(title, text) {
  state = 'ui'; breakHold = false; useHold = false; for (const k in keys) keys[k] = false; document.exitPointerLock && document.exitPointerLock();
  $('#noteTitle').textContent = title; $('#noteText').textContent = text; $('#note').classList.remove('hidden'); AU.door();
}
$('#noteClose').onclick = closeScreen;
const OFFERS = {
  ribo: [[[[265, 16]], [330, 1]], [[[269, 10]], [330, 1]], [[[330, 1]], [268, 4]], [[[330, 1]], [270, 5]], [[[330, 2]], [56, 3]]],
  enzyme: [[[[257, 15]], [330, 1]], [[[259, 4]], [330, 1]], [[[330, 3]], [292, 1]], [[[330, 3]], [295, 1]], [[[330, 2]], [263, 1]], [[[330, 6]], [313, 1]]],
  builder: [[[[12, 16]], [330, 1]], [[[330, 1]], [23, 10]], [[[330, 1]], [22, 6]], [[[330, 2]], [37, 12]], [[[330, 3]], [45, 2]], [[[330, 1]], [53, 16]]],
  archivist: [[[[261, 10]], [330, 1]], [[[274, 12]], [330, 1]], [[[330, 5]], [334, 1]], [[[330, 2]], [275, 1]], [[[330, 1]], [274, 8]], [[[330, 1]], [335, 1]]]
};
function openTrade(m) {
  const day = Math.floor(time + (worldDays || 0));
  if (!m.offers || m.offerDay !== day) { m.offerDay = day; m.offers = OFFERS[m.def.prof].map(([give, get]) => ({give: give.map(([id, n]) => ({id, n})), get: {id: get[0], n: get[1]}, uses: 0, max: 8})); }
  m.greet = 1.2; AU.trade(); openScreen('trade', {type: 'trade', name: m.def.name, offers: m.offers, mob: m});
}
let worldDays = 0;
function useCompass() {
  const list = structsNear(world, P.pos.x, P.pos.z, 3, dim === 1 ? ['fortress'] : ['tower', 'mine', 'temple']).filter(p => !cleared[p.id]);
  if (!list.length) { toast(dim === 1 ? '주변에 정복하지 않은 혈류 요새가 없어요' : '주변에 정복하지 않은 수호자의 둥지가 없어요'); return; }
  list.sort((a, b) => Math.hypot(a.cx - P.pos.x, a.cz - P.pos.z) - Math.hypot(b.cx - P.pos.x, b.cz - P.pos.z));
  const p = list[0], dx = p.cx - P.pos.x, dz = p.cz - P.pos.z, d = Math.round(Math.hypot(dx, dz));
  const dirs = ['동', '남동', '남', '남서', '서', '북서', '북', '북동'], dn = dirs[(Math.round(Math.atan2(dz, dx) / (Math.PI / 4)) + 8) % 8];
  compassTo = p; compassT = 8; AU.click(); swing = 1;
  toast(`🧭 ${p.name}: ${dn}쪽으로 약 ${d}칸`);
}
function bossDown(m) {
  if (m.type === 'capsid') { ON.event('win'); win(m); return; }
  if (m.sid) { cleared[m.sid] = true; ON.event('clear', m.sid); } ON.event('toast', `${m.def.name}을(를) 물리쳤어요!`);
  const g = STYPES[Object.keys(STYPES).find(k => STYPES[k].boss === m.type)] || {};
  AU.bossDown(); toast(`${m.def.name}을(를) 물리쳤어요! ${g.genome ? itemName(g.genome) + '을(를) 얻었어요' : ''}${m.type === 'rtgolem' ? ' — 최종 열쇠 재료예요!' : ''}`); saveWorld();
}
function tickStructures(dt) {
  structT += dt; if (structT < .5) return; const step = structT; structT = 0;
  const near = structsNear(world, P.pos.x, P.pos.z, 1);
  for (const p of near) {
    const d2 = Math.hypot(p.cx - P.pos.x, p.cz - P.pos.z);
    if (p.type === 'village' && d2 < 64 && p.villagers) {
      p.villagers.forEach((v, i) => { if (!ON.mine(v.x, v.z) || !world.chunk(v.x, v.z) || mobs.list.some(m => m.village === p.id && m.vi === i)) return; if (p.seen && Math.hypot(v.x - P.pos.x, v.z - P.pos.z) < 24) return;
        const m = mobs.spawn(v.type, v.x, v.y + .05, v.z); m.village = p.id; m.vi = i; m.home = {x: v.x, z: v.z}; });
      p.seen = true;
    }
    if (p.boss && !cleared[p.id] && survival() && ON.mine(p.boss.x, p.boss.z)) {
      const b = p.boss, near14 = ON.anyNear(new THREE.Vector3(b.x, b.y, b.z), 14);
      if (near14 && !mobs.list.some(m => m.sid === p.id)) { const T = STYPES[p.type], m = mobs.spawn(T.boss, b.x, b.y, b.z); m.sid = p.id; m.engagedT = 8; toast(`⚠ ${m.def.name}이(가) 깨어났어요!`); AU.boom(); shake = Math.max(shake, .4); }
    }
  }
  // 감염 둥지
  if (diff > 0) for (const k in world.nests) {
    const [x, y, z] = k.split(',').map(Number); if (Math.abs(x - P.pos.x) > 24 || Math.abs(z - P.pos.z) > 24 || Math.abs(y - P.pos.y) > 16) continue;
    if (world.get(x, y, z) !== 63 || !ON.mine(x, z)) continue;
    nestT[k] = (nestT[k] ?? 2) - step; if (nestT[k] > 0) continue; nestT[k] = 7 + Math.random() * 5;
    if (mobs.list.filter(m => m.nest === k).length >= 3) continue;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (!world.get(x + dx, y, z + dz) && !world.get(x + dx, y + 1, z + dz) && isSolid(world.get(x + dx, y - 1, z + dz))) { const m = mobs.spawn(world.nests[k], x + dx + .5, y + .02, z + dz + .5); m.nest = k; mobs.puff(m.pos.x, m.pos.y + .5, m.pos.z, '#8a5bb0', 8); break; } }
  }
}
function updateHUD4(dt) {
  const b = survival() ? mobs.boss(P.pos) : null, bar = $('#bossBar');
  if (b) { bar.classList.remove('hidden'); $('#bossName').textContent = b.label || b.def.name; bar.querySelector('i').style.setProperty('--p', Math.max(0, b.hp / b.def.hp)); } else if (!bar.classList.contains('hidden')) bar.classList.add('hidden');
  compassT = Math.max(0, compassT - dt); const c = $('#compass'); c.classList.toggle('on', compassT > 0 && !!compassTo);
  if (compassT > 0 && compassTo) { const dx = compassTo.cx - P.pos.x, dz = compassTo.cz - P.pos.z, fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw);
    c.style.transform = `rotate(${Math.atan2(dx * rx + dz * rz, dx * fx + dz * fz)}rad)`; }
}

/* ── 5단계: 혈관 관문·차원 이동 ── */
function plantSeed(t) {
  if (t.id !== 66 || t.n[1] !== 1) { toast('혈관 씨앗은 칼슘 블록 받침의 윗면에 심어요'); return; }
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) if (world.get(t.x + dx, t.y, t.z + dz) !== 66) { toast('칼슘 블록을 3×3으로 깔고 가운데에 심어요'); return; }
  let lys = false; for (let dx = -4; dx <= 4 && !lys; dx++) for (let dz = -4; dz <= 4 && !lys; dz++) for (let dy = -2; dy <= 1; dy++) if (world.get(t.x + dx, t.y + dy, t.z + dz) === 11) { lys = true; break; }
  if (!lys) { toast('용해액 웅덩이 옆(4칸 안)이어야 씨앗이 싹 터요'); return; }
  const y = t.y + 1; for (let v = 0; v <= 4; v++) if (world.get(t.x, y + v, t.z)) { toast('씨앗 위에 관문이 자랄 빈 공간(5칸)이 필요해요'); return; }
  const f = lookFace(); world.set(t.x, y, t.z, 76); tiles[tkey(t.x, y, t.z)] = {type: 'vseed', t: survival() ? 30 : 3, a: f >= 4 ? 'x' : 'z'}; ON.sendTile(tkey(t.x, y, t.z), tiles[tkey(t.x, y, t.z)]);
  const s = inv[sel]; if (survival()) { s.n--; if (!s.n) inv[sel] = null; renderHotbar(); }
  AU.place(); swing = 1; toast('혈관 씨앗을 심었어요! 30초 뒤 관문이 열려요'); markSave();
}
// 관문: 가운데 아래 (cx, y, cz), a='x'면 x 방향으로 펼쳐져요. 테 5×5(모서리 빼고) + 안쪽 3×3
function portalCells(cx, y, cz, a, fn) { for (let u = -2; u <= 2; u++) for (let v = 0; v <= 4; v++) { const corner = Math.abs(u) === 2 && (v === 0 || v === 4), frame = Math.abs(u) === 2 || v === 0 || v === 4; fn(a === 'x' ? cx + u : cx, y + v, a === 'x' ? cz : cz + u, corner ? 0 : frame ? 75 : 74, corner); } }
function buildPortal(cx, y, cz, a, dig) {
  if (dig) for (let u = -2; u <= 2; u++) for (let w = -2; w <= 2; w++) { const x = a === 'x' ? cx + u : cx + w, z = a === 'x' ? cz + w : cz + u;
    for (let v = 0; v <= 4; v++) { const id = world.get(x, y + v, z); if (id && id !== 5) { world.set(x, y + v, z, 0); removeTileAt(x, y + v, z); } }
    if (!isSolid(world.get(x, y - 1, z))) world.set(x, y - 1, z, 68); }
  portalCells(cx, y, cz, a, (x, yy, z, id, corner) => { if (!corner) { world.set(x, yy, z, id); removeTileAt(x, yy, z); } });
}
function closePortalNear(x, y, z) { // 테가 깨지면 이어진 관문 블록이 모두 사라져요
  const q = [], seen = new Set();
  for (const [dx, dy, dz] of [[0, 0, 0], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) if (world.get(x + dx, y + dy, z + dz) === 74) q.push([x + dx, y + dy, z + dz]);
  let n = 0; while (q.length && n < 60) { const [a, b, c] = q.pop(), k = tkey(a, b, c); if (seen.has(k) || world.get(a, b, c) !== 74) continue; seen.add(k); world.set(a, b, c, 0); n++; mobs.puff(a + .5, b + .5, c + .5, '#ff4a6a', 3, 1.5);
    for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) q.push([a + dx, b + dy, c + dz]); }
  if (n) { AU.broke(); portals[dim] = portals[dim].filter(p => world.get(p.x, p.y + 1, p.z) === 74); ON.event('portals', portals); markSave(); }
}
function switchDim(to, pos) {
  if (to === dim) { P.pos.copy(pos); return; }
  ON.handover(true); ON.flush();
  mobsBy[dim] = mobs.save(); mobs.clear(); for (let i = drops.length - 1; i >= 0; i--) killDrop(i);
  for (const k of [...meshes.keys()]) dropMesh(k); world.forgetAll(); chunkHere = '';
  dim = to; world = worlds[to]; tiles = tilesBy[to]; hookWorlds(); nestT = {}; compassT = 0; mobTarget = null; target = null;
  P.pos.copy(pos); P.vel.set(0, 0, 0); P.fallTop = null; ensureAround(); mobs.load(mobsBy[to]);
}
function findPortalY(x, z) {
  if (dim === 0) { const s = world.surface(x, z); return Math.min(CH - 8, Math.max(SEA + 1, s + 1)); }
  for (let y = BSEA + 2; y < 100; y++) { if (!isSolid(world.get(x, y - 1, z))) continue; let ok = true; for (let v = 0; v <= 5; v++) if (world.get(x, y + v, z)) { ok = false; break; } if (ok) return y; }
  return BSEA + 3;
}
function travel() {
  const to = 1 - dim, k = to === 1 ? .25 : 4, tx = Math.floor(P.pos.x * k), tz = Math.floor(P.pos.z * k);
  let a = 'x'; for (const p of portals[dim]) if (Math.hypot(p.x - P.pos.x, p.z - P.pos.z) < 4) a = p.a;
  switchDim(to, new THREE.Vector3(tx + .5, 70, tz + .5));
  const range = to === 1 ? 24 : 64; let pt = null, best = 1e9;
  for (const p of [...portals[to]]) { const d = Math.hypot(p.x - tx, p.z - tz); if (d > range || d >= best) continue;
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) world.ensure(Math.floor(p.x / CS) + dx, Math.floor(p.z / CS) + dz);
    if (world.get(p.x, p.y + 1, p.z) === 74) { pt = p; best = d; } else portals[to].splice(portals[to].indexOf(p), 1); }
  if (!pt) { const y = findPortalY(tx, tz); pt = {x: tx, y, z: tz, a}; buildPortal(tx, y, tz, a, true); portals[to].push(pt); ON.event('portals', portals); }
  const off = 2.5; P.pos.set(pt.a === 'x' ? pt.x + .5 : pt.x + off, pt.y + .02, pt.a === 'x' ? pt.z + off : pt.z + .5);
  if (isSolid(world.get(Math.floor(P.pos.x), Math.floor(P.pos.y), Math.floor(P.pos.z))) || isSolid(world.get(Math.floor(P.pos.x), Math.floor(P.pos.y) + 1, Math.floor(P.pos.z)))) { world.set(Math.floor(P.pos.x), Math.floor(P.pos.y), Math.floor(P.pos.z), 0); world.set(Math.floor(P.pos.x), Math.floor(P.pos.y) + 1, Math.floor(P.pos.z), 0); }
  P.yaw = pt.a === 'x' ? 0 : -Math.PI / 2; ensureAround();
  portalCD = 4; portalT = 0; AU.boom(); AU.hiss();
  toast(to === 1 ? '🩸 혈류 차원에 들어왔어요 — 뜨거운 혈장과 백혈구를 조심하세요!' : '🌍 원래 세계로 돌아왔어요'); saveWorld();
}
function portalTick(dt) {
  portalCD = Math.max(0, portalCD - dt);
  if (portalCD <= 0 && !P.dead) for (const dy of [.1, 1]) if (world.get(Math.floor(P.pos.x), Math.floor(P.pos.y + dy), Math.floor(P.pos.z)) === 83) { if (dim === 2) exitAbyss(); else if (dim === 0) enterAbyss(); return; }
  let inP = false; for (const dy of [.2, 1.2]) if (world.get(Math.floor(P.pos.x), Math.floor(P.pos.y + dy), Math.floor(P.pos.z)) === 74) inP = true;
  const need = survival() ? 2.5 : .6;
  if (inP && portalCD <= 0 && !P.dead) { portalT += dt; if (Math.random() < dt * 4) AU.spore(); if (portalT >= need) travel(); }
  else portalT = Math.max(0, portalT - dt * 2);
  $('#portalFx').style.opacity = Math.min(.9, portalT / need);
}

/* ── 6단계: 유전자 편집대 · 약물 · 게놈 열쇠 · 핵막 제단 · 원형질 심연 · 엔딩 ── */
const FX_NAME = {heat: '내열', speed: '신속', str: '근력'}, FX_ICON = {heat: '🔥', speed: '💨', str: '💪'};
const EDITOR = [
  [[[331, 1], [332, 1], [333, 1], [338, 1]], [340, 1]],
  [[[262, 4], [336, 1]], [346, 1]],
  [[[336, 4], [263, 4]], [345, 1]],
  ...TOOL_TYPES.map(ty => [[[toolId(ty, 4), 1], [345, 1]], [toolId(ty, 5), 1]]),
  ...ARMOR_PARTS.map(pa => [[[armorId(pa, 4), 1], [345, 1]], [armorId(pa, 5), 1]]),
  [[[265, 3], [273, 1]], [341, 1]],
  [[[262, 2], [337, 1]], [342, 1]],
  [[[271, 2], [261, 2]], [343, 1]],
  [[[272, 2], [336, 1]], [344, 1]]
];
function openEditor() { AU.click(); openScreen('trade', {type: 'editor', title: '유전자 편집대 · 자르고 붙이기', name: '유전자 편집대', offers: EDITOR.map(([give, get]) => ({give: give.map(([id, n]) => ({id, n})), get: {id: get[0], n: get[1]}, uses: 0, max: Infinity}))}); }
function useDrug(s) {
  const d = drugOf(s.id); if (!survival()) { toast('창작 모드에서는 약물이 필요 없어요'); return; }
  if (d.heal) { if (P.hp >= 20) { toast('체력이 가득해요'); return; } heal(d.heal); }
  if (d.fx) P.fx[d.fx] = d.t;
  s.n--; if (!s.n) inv[sel] = null; renderHotbar(); AU.burp(); AU.xp(); swing = 1;
  toast(d.heal ? '회복 약물: 체력이 회복됐어요' : `${FX_NAME[d.fx]} 약물: ${Math.round(d.t / 60)}분 동안 효과가 있어요`); markSave();
}
function nearestAltar() { const list = structsNear(world, P.pos.x, P.pos.z, 2, ['altar']); list.sort((a, b) => Math.hypot(a.cx - P.pos.x, a.cz - P.pos.z) - Math.hypot(b.cx - P.pos.x, b.cz - P.pos.z)); return list[0]; }
function useKey() {
  if (dim !== 0) { toast('게놈 열쇠는 원래 세계에서만 길을 찾을 수 있어요'); return; }
  const p = nearestAltar(); if (!p) { toast('근처에서 제단을 찾지 못했어요'); return; }
  const dx = p.cx - P.pos.x, dz = p.cz - P.pos.z, d = Math.round(Math.hypot(dx, dz)), dirs = ['동', '남동', '남', '남서', '서', '북서', '북', '북동'], dn = dirs[(Math.round(Math.atan2(dz, dx) / (Math.PI / 4)) + 8) % 8];
  compassTo = p; compassT = 10; AU.level(); swing = 1;
  const v = new THREE.Vector3(dx, 0, dz).normalize(), o = camera.position;
  for (let i = 1; i <= 14; i++) setTimeout(() => mobs.puff(o.x + v.x * i * 1.2, o.y + i * .25, o.z + v.z * i * 1.2, i % 2 ? '#7af2c8' : '#ffe46a', 3, .6), i * 60);
  toast(d < 10 ? `🧬 열쇠가 발밑을 가리켜요 — 높이 ${p.yf} 근처를 파 보세요` : `🧬 게놈 열쇠: ${dn}쪽으로 약 ${d}칸, 땅속 깊이(높이 ${p.yf})`);
}
function altarAt(x, z) { return structsNear(world, x, z, 1, ['altar']).find(p => Math.hypot(p.cx - x, p.cz - z) < 12); }
function useAltar(t) {
  const s = inv[sel], p = altarAt(t.x, t.z);
  if (t.id === 78) { if (!s || s.id !== 340) { toast('완전 게놈 열쇠를 들고 제단을 써요'); return; } world.set(t.x, t.y, t.z, 82); if (survival()) { s.n--; if (!s.n) inv[sel] = null; renderHotbar(); } AU.level(); toast('제단에 게놈 열쇠를 꽂았어요'); }
  else { if (!s || s.id !== 346) { toast('형광 결정을 들고 핵공 기둥에 넣어요'); return; } world.set(t.x, t.y, t.z, 80); if (survival()) { s.n--; if (!s.n) inv[sel] = null; renderHotbar(); } AU.xp(); mobs.puff(t.x + .5, t.y + 1, t.z + .5, '#6aff8a', 10, 1.5);
    if (p) { const n = p.pillars.filter(q => world.get(q.x, q.y, q.z) === 80).length; toast(`핵공 기둥이 빛나요 (${n}/4)`); } }
  swing = 1; markSave(); if (p) checkAltar(p);
}
function checkAltar(p) {
  if (world.get(p.altar.x, p.altar.y, p.altar.z) !== 82 || !p.pillars.every(q => world.get(q.x, q.y, q.z) === 80)) return;
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { world.set(p.cx + a, p.yf - 2, p.cz + b, 81); world.set(p.cx + a, p.yf - 1, p.cz + b, 83); }
  world.set(p.altar.x, p.altar.y, p.altar.z, 0); AU.boom(); shake = Math.max(shake, .6);
  toast('🌌 바닥이 열렸어요! 원형질 심연으로 가는 입구예요'); saveWorld();
}
function coreDestroyed(x, y, z) {
  mobs.puff(x + .5, y + .5, z + .5, '#ff8ad0', 26, 5); AU.boom(); shake = Math.max(shake, .4);
  if (dim === 2) { const n = MC.abyss.cores.length; toast(n ? `복제 공장을 부쉈어요! 남은 공장 ${n}개` : '복제 공장을 모두 부쉈어요! 여왕의 보호막이 사라졌어요'); }
  markSave();
}
function enterAbyss() {
  switchDim(2, new THREE.Vector3(ARRIVE.x + .5, ARRIVE.y + .02, ARRIVE.z + .5)); P.yaw = 0; P.pitch = -.05;
  portalCD = 3; AU.boom(); AU.hiss();
  toast(stats.won ? '🌌 원형질 심연 — 가운데 섬의 관문으로 돌아갈 수 있어요' : '🌌 원형질 심연 — 복제 공장 4개를 부수고 캡시드 여왕을 물리치세요!'); saveWorld();
}
function exitAbyss() {
  let s = bed && worlds[0] ? [bed[0] + .5, bed[1] + 1, bed[2] + .5] : spawn;
  switchDim(0, new THREE.Vector3(s[0], s[1], s[2])); if (!bed || isSolid(world.get(Math.floor(P.pos.x), Math.floor(P.pos.y), Math.floor(P.pos.z)))) P.pos.y = world.surface(Math.floor(P.pos.x), Math.floor(P.pos.z)) + 1.01;
  portalCD = 3; AU.boom(); toast('🌍 원래 세계로 돌아왔어요'); saveWorld();
}
let abyssT = 0;
function tickAbyss(dt) {
  if (dim !== 2) return; abyssT -= dt; if (abyssT > 0) return; abyssT = 1;
  if (!stats.won && survival() && !P.dead && ON.mine(0, 0) && !mobs.list.some(m => m.type === 'capsid')) { const m = mobs.spawn('capsid', 0, AY + 30, 0); m.scale = 1.6; m.g.scale.setScalar(1.6); m.engagedT = 10; AU.boom(); shake = Math.max(shake, .5); toast('⚠ 캡시드 여왕이 나타났어요!'); }
}
function exitGate() { // 가운데 섬 위 돌아가는 관문
  const y = world.surface(0, 0);
  for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const edge = Math.abs(a) === 2 || Math.abs(b) === 2; world.set(a, y, b, edge ? 81 : 83); if (!edge) world.set(a, y - 1, b, 81); for (let k = 1; k <= 3; k++) world.set(a, y + k, b, 0); }
  world.set(0, y + 1, 3, 22);
}
function win(m, guest) {
  stats.won = true; if (ON.on()) stats.coop = true; stats.winT = Math.round(stats.t); AU.bossDown(); shake = Math.max(shake, .8);
  for (let i = 0; i < 6; i++) setTimeout(() => { mobs.puff(m.pos.x, m.pos.y + 4, m.pos.z, ['#c8a0ff', '#ff8ad0', '#ffe46a'][i % 3], 30, 7); AU.boom(); }, i * 300);
  for (const o of [...mobs.list]) if (o.def.dim === 2 && o !== m) { mobs.puff(o.pos.x, o.pos.y, o.pos.z, '#ffffff', 8); mobs.remove(o); }
  if (!guest) exitGate(); toast('🏆 캡시드 여왕을 물리쳤어요! 행성의 감염이 멈추고 있어요…'); saveWorld();
  setTimeout(showEnding, 3800);
}
const fmtT = t => { t = Math.round(t); const h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, s = t % 60; return (h ? h + '시간 ' : '') + m + '분 ' + s + '초'; };
function showEnding() {
  state = 'ui'; breakHold = false; useHold = false; for (const k in keys) keys[k] = false; document.exitPointerLock && document.exitPointerLock();
  const e = $('#ending'); $('#endStats').innerHTML = `처치 시간 <b>${fmtT(stats.winT)}</b> · 쓰러진 횟수 <b>${stats.deaths}번</b> · 난이도 <b>${DIFF[diff].name}</b>${stats.coop ? ' · 함께 해냈어요 (온라인 기록은 랭킹에 올리지 않아요)' : ''}`;
  $('#endRank').classList.toggle('hidden', !(window.BioGoal && survival() && !stats.coop));
  e.classList.remove('hidden'); const sc = $('#endScroll'); sc.style.animation = 'none'; void sc.offsetWidth; sc.style.animation = '';
}
$('#endRank').onclick = () => { if (!window.BioGoal) return; const v = BioGoal.key([[stats.winT, 1e7, -1], [stats.deaths, 1000, -1]]);
  BioGoal.result('bio-world', 1, {text: `캡시드 여왕 처치 · ${fmtT(stats.winT)} · 쓰러짐 ${stats.deaths}번`, rank: {v, f: {time: stats.winT, deaths: stats.deaths, diff: DIFF[diff].name}}}); };
$('#endClose').onclick = () => { $('#ending').classList.add('hidden'); state = 'play'; lockPointer(); toast('계속 탐험해요! 가운데 섬의 관문으로 원래 세계에 돌아갈 수 있어요'); };
function renderFx() { const el = $('#fxBar'); const ks = Object.keys(P.fx || {}); const h = ks.map(k => `<span>${FX_ICON[k]} ${Math.ceil(P.fx[k])}초</span>`).join(''); if (el._h !== h) { el._h = h; el.innerHTML = h; } }

let tileT = 0;
function tickTiles(dt) {
  circuit.tick(dt); tickStructures(dt);
  tileT += dt; if (tileT < .1) return; const step = tileT; tileT = 0;
  for (const k in tiles) {
    const t = tiles[k]; const [x, y, z] = k.split(',').map(Number);
    if (!world.chunk(x, z) || !ON.ticks(k)) continue;
    if (t.type === 'inc') { const lit = tickIncubator(t, step); const cur = world.get(x, y, z); if (lit && cur === 25) world.set(x, y, z, 36); else if (!lit && cur === 36) world.set(x, y, z, 25); if (ui.open && ui.tile === t) ui.refresh(); }
    else if (t.type === 'vseed') { t.t -= step; if (Math.random() < step * 3) mobs.puff(x + .5, y + .6, z + .5, '#ff4a6a', 2, 1.2);
      if (t.t <= 0) { delete tiles[k]; if (world.get(x, y, z) === 76) { buildPortal(x, y, z, t.a || 'x', false); portals[dim].push({x, y, z, a: t.a || 'x'}); ON.event('portals', portals); AU.boom(); shake = Math.max(shake, .3); toast('혈관 관문이 열렸어요! 안에 서 있으면 혈류 차원으로 이동해요'); markSave(); } } }
    else if (t.type === 'sap') { t.t -= step; if (t.t <= 0) { if (world.get(x, y, z) === 35 && growTree(x, y, z)) { delete tiles[k]; markSave(); } else t.t = 20; } }
  }
}

/* ── 화면 표시 (체력·에너지·산소·ATP 레벨) ── */
function hudIcon(draw) { const c = document.createElement('canvas'); c.width = c.height = 9; const x = c.getContext('2d'); draw((a, b, col) => { x.fillStyle = col; x.fillRect(a, b, 1, 1); }); return c.toDataURL(); }
const CELL = ['#ff5a7a', '#ffb0c0'], CELL_E = '#4a2a40';
const cellPix = (half, empty) => px => { for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) { const d = Math.hypot(x - 4, y - 4); if (d > 4.3) continue; const edge = d > 3.3; const fillL = !empty; const fillR = !empty && !half; const filled = x < 5 ? fillL : fillR; px(x, y, edge ? '#2a1430' : filled ? (Math.hypot(x - 4, y - 4) < 1.2 ? '#8a1a3a' : (x + y < 6 ? CELL[1] : CELL[0])) : CELL_E); } };
const boltPix = (half, empty) => px => { const pts = [[5, 0], [4, 1], [3, 2], [2, 3], [2, 4], [3, 4], [4, 4], [5, 4], [4, 5], [3, 6], [2, 7], [3, 7], [4, 6], [5, 5], [6, 4], [6, 3], [5, 3], [4, 3], [5, 2], [6, 1], [6, 0]]; for (const [x, y] of pts) px(x, y, empty || (half && x >= 4) ? '#4a3a20' : (y < 3 ? '#fff2a0' : '#ffc83a')); };
const bubblePix = px => { for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) { const d = Math.hypot(x - 4, y - 4); if (d < 3.6) px(x, y, d > 2.6 ? '#2a6aa8' : '#a8e0ff'); } px(3, 3, '#ffffff'); };
const armPix = (half, empty) => px => { for (let y = 1; y < 8; y++) for (let x = 1; x < 8; x++) { if (y < 3 && x > 2 && x < 6) continue; const on = !empty && !(half && x >= 4); px(x, y, (x === 1 || x === 7 || y === 7) ? '#2a1430' : on ? (y < 4 ? '#e8e8f8' : '#b8b8d0') : '#4a3a54'); } };
const ICONS = {arm: hudIcon(armPix(0, 0)), armH: hudIcon(armPix(1, 0)), armE: hudIcon(armPix(0, 1)), cell: hudIcon(cellPix(0, 0)), cellH: hudIcon(cellPix(1, 0)), cellE: hudIcon(cellPix(0, 1)), bolt: hudIcon(boltPix(0, 0)), boltH: hudIcon(boltPix(1, 0)), boltE: hudIcon(boltPix(0, 1)), bub: hudIcon(bubblePix)};
let lastStats = '';
function renderStats() {
  const show = survival() && state !== 'title';
  $('#stats').classList.toggle('hidden', !show);
  if (!show) return;
  const key = [P.hp, P.energy, Math.ceil(P.air), P.lvl, Math.floor(P.xp * 10), armorPts()].join('|'); if (key === lastStats) return; lastStats = key;
  let h = ''; for (let i = 0; i < 10; i++) h += `<img src="${P.hp >= i * 2 + 2 ? ICONS.cell : P.hp === i * 2 + 1 ? ICONS.cellH : ICONS.cellE}">`;
  let e = ''; for (let i = 9; i >= 0; i--) e += `<img src="${P.energy >= i * 2 + 2 ? ICONS.bolt : P.energy === i * 2 + 1 ? ICONS.boltH : ICONS.boltE}">`;
  let a = ''; if (P.air < 10) for (let i = 0; i < Math.ceil(P.air); i++) a += `<img src="${ICONS.bub}">`;
  const ap = armorPts(); let ar = ''; if (ap) for (let i = 0; i < 10; i++) ar += `<img src="${ap >= i * 2 + 2 ? ICONS.arm : ap === i * 2 + 1 ? ICONS.armH : ICONS.armE}">`; $('#armRow').innerHTML = ar;
  $('#hpRow').innerHTML = h; $('#enRow').innerHTML = e; $('#airRow').innerHTML = a;
  $('#xpFill').style.width = (P.xp / (7 + P.lvl * 2) * 100) + '%'; $('#xpLvl').textContent = P.lvl || '';
  $('#hpRow').classList.toggle('low', P.hp <= 4);
}

/* ── 단축칸 ── */
function slotInner(s) {
  if (!s) return '';
  let h = `<img src="${itemIcon(s.id)}" alt="">${survival() && s.n > 1 ? `<b>${s.n}</b>` : ''}`;
  const t = toolOf(s.id); if (t && s.d) { const f = Math.max(0, 1 - s.d / t.dur); h += `<i style="--f:${f};--c:hsl(${f * 120},80%,50%)"></i>`; }
  return h;
}
let lastSelName = -1;
function renderHotbar() {
  const hb = $('#hotbar'); if (hb.children.length !== 9) { hb.innerHTML = ''; for (let i = 0; i < 9; i++) { const d = document.createElement('button'); d.className = 'hs'; d.dataset.i = i; hb.appendChild(d); } }
  for (let i = 0; i < 9; i++) { const d = hb.children[i]; d.className = 'hs' + (i === sel ? ' on' : ''); d.innerHTML = slotInner(inv[i]); }
  const s = inv[sel], nm = s ? s.id * 100 + sel : -1;
  if (nm !== lastSelName) { lastSelName = nm; $('#selName').textContent = s ? itemName(s.id) : ''; $('#selName').classList.remove('show'); void $('#selName').offsetWidth; if (s) $('#selName').classList.add('show'); }
  updateHand();
  if (eating && eating.slot !== sel) eating = null;
}
function selectSlot(i) { sel = (i + 9) % 9; renderHotbar(); }
$('#hotbar').addEventListener('pointerdown', e => { const b = e.target.closest('.hs'); if (!b) return; e.stopPropagation(); selectSlot(+b.dataset.i); });

/* ── 가방·조립대·보관함·배양기 화면 ── */
const ui = makeUI({inv, sel: () => sel, creative: () => !survival(), addItem, throwStack, changed: () => { if (openTile && ui.open && ui.tile && tiles[openTile] === ui.tile) ON.sendTile(openTile, ui.tile); renderHotbar(); markSave(); }, giveXp, sfx: n => AU[n] && AU[n](), traded: () => { giveXp(1); AU.trade(); }});
let openTile = null;
function openScreen(kind, tile) {
  if (kind === 'bag' && !survival()) kind = 'creative';
  state = 'ui'; breakHold = false; useHold = false; for (const k in keys) keys[k] = false;
  document.exitPointerLock && document.exitPointerLock(); ui.openUI(kind, tile);
}
function closeScreen() { const note = $('#note'); if (!note.classList.contains('hidden')) { note.classList.add('hidden'); if (!ui.open) { state = 'play'; lockPointer(); return; } } if (!ui.open) return; ui.closeUI(); doneTile(); state = 'play'; lockPointer(); }
function doneTile() { if (openTile) { ON.sendTile(openTile, tiles[openTile]); ON.unlock(); openTile = null; } }
$('#scClose').onclick = closeScreen;
// ── 7단계: 생명 도감 (제작·배양·편집대·생물·블록/아이템) + 발견 기록
let seenSet = new Set();
function markSeen() { let add = false; for (let i = 0; i < 40; i++) { const s = inv[i]; if (s && !seenSet.has(s.id)) { seenSet.add(s.id); add = true; } } if (add) stats.seen = [...seenSet]; }
function markMet() { for (const m of mobs.list) if (!m.dead && m.pos.distanceTo(P.pos) < 10) { stats.met = stats.met || {}; if (!stats.met[m.type]) stats.met[m.type] = 1; } }
const BK = {tab: 'craft', q: '', can: false};
const known = id => !survival() || seenSet.has(id);
const recIngr = r => r.items ? r.items : r.shape.join('').split('').filter(c => c !== ' ').map(c => r.key[c]);
function canMake(r, cw) {
  if (r.shape && (Math.max(...r.shape.map(x => x.length)) > cw || r.shape.length > cw)) return false; if (r.items && r.items.length > cw * cw) return false;
  if (!survival()) return true; const need = {}; for (const id of recIngr(r)) need[id] = (need[id] || 0) + 1;
  return Object.entries(need).every(([id, n]) => ui.countInv(+id) >= n);
}
const bkCell = id => `<span class="bk">${id ? `<img src="${itemIcon(id, 32)}" title="${itemName(id)}">` : ''}</span>`;
function recipeGrid(r) {
  if (r.items) return `<div class="bg" style="grid-template-columns:repeat(${Math.min(3, r.items.length)},22px)">${r.items.map(bkCell).join('')}</div>`;
  const w = Math.max(...r.shape.map(x => x.length));
  return `<div class="bg" style="grid-template-columns:repeat(${w},22px)">${r.shape.map(row => [...row.padEnd(w)].map(ch => bkCell(ch === ' ' ? 0 : r.key[ch])).join('')).join('')}</div>`;
}
const BOOK_RECIPES = (() => { const seen = new Set(), out = []; RECIPES.forEach(r => { const k = r.out + ':' + (r.items ? r.items.join(',') : r.shape.join('/')); if (!seen.has(k)) { seen.add(k); out.push(r); } }); return out; })();
function bookHTML() {
  const q = BK.q.trim(), match = (...names) => !q || names.some(n => n && n.includes(q));
  const cw = ui.open && ui.kind === 'bag' ? 2 : 3;
  let h = '', total = 0, open = 0;
  if (BK.tab === 'craft') {
    BOOK_RECIPES.forEach((r, i) => {
      const ing = recIngr(r), unlocked = known(r.out) || ing.some(known); total++; if (unlocked) open++;
      if (!match(itemName(r.out), ...ing.map(itemName))) return;
      const big = r.shape ? Math.max(r.shape.length, ...r.shape.map(x => x.length)) > 2 : r.items.length > 4, ok = unlocked && canMake(r, cw);
      if (BK.can && !ok) return;
      if (!unlocked) { h += `<div class="br lock"><div class="bg q">?</div><span class="ar">➜</span><span class="bq">?</span><div class="bn"><b>??? </b><small>재료 중 하나를 얻으면 열려요</small></div></div>`; return; }
      h += `<button class="br${ok ? ' ok' : ''}" data-ri="${RECIPES.indexOf(r)}"><div>${recipeGrid(r)}</div><span class="ar">➜</span><img src="${itemIcon(r.out, 32)}"><div class="bn"><b>${itemName(r.out)}</b>${r.n > 1 ? ` ×${r.n}` : ''}<small>${ok ? '✔ 지금 만들 수 있어요 · 누르면 채워져요' : big ? '조립대 필요' : r.items ? '모양 상관없음' : ''}</small></div></button>`;
    });
  } else if (BK.tab === 'inc') {
    for (const [inp, [out]] of Object.entries(SMELT)) { total++; const u = known(+inp) || known(out); if (u) open++; if (!match(itemName(+inp), itemName(out))) continue;
      h += u ? `<div class="br">${bkCell(+inp)}<span class="ar">🔥➜</span><img src="${itemIcon(out, 32)}"><div class="bn"><b>${itemName(out)}</b><small>${itemName(+inp)}을(를) 배양기 위 칸에, 연료를 아래 칸에</small></div></div>` : `<div class="br lock"><span class="bq">?</span><span class="ar">🔥➜</span><span class="bq">?</span><div class="bn"><b>???</b></div></div>`; }
    h += `<div class="br"><div class="bn"><b>연료</b><small>탄소 덩어리 · 섬유판 · 세포벽 줄기 · 막대 등 — 탈 수 있는 것은 무엇이든</small></div></div>`;
  } else if (BK.tab === 'edit') {
    for (const [give, [out, n]] of EDITOR) { total++; const u = known(out) || give.some(([id]) => known(id)); if (u) open++; if (!match(itemName(out), ...give.map(([id]) => itemName(id)))) continue;
      h += u ? `<div class="br"><div class="bg" style="grid-template-columns:repeat(${give.length},22px)">${give.map(([id]) => bkCell(id)).join('')}</div><span class="ar">🧬➜</span><img src="${itemIcon(out, 32)}"><div class="bn"><b>${itemName(out)}</b>${n > 1 ? ` ×${n}` : ''}<small>${give.map(([id, k]) => itemName(id) + (k > 1 ? ' ' + k : '')).join(' + ')}</small></div></div>` : `<div class="br lock"><span class="bq">?</span><span class="ar">🧬➜</span><span class="bq">?</span><div class="bn"><b>???</b><small>유전자 편집대에서 바꿀 수 있어요</small></div></div>`; }
  } else if (BK.tab === 'mob') {
    const K = {passive: '우호', hostile: '적대', npc: '주민', boss: '보스'}, kills = stats.kills || {}, met = stats.met || {};
    for (const [type, d] of Object.entries(MOBS)) { total++; const u = !survival() || kills[type] || met[type]; if (u) open++; if (!match(d.name, d.fact)) continue;
      h += u ? `<div class="br mob"><span class="mk ${d.kind}">${K[d.kind]}</span><div class="bn"><b>${d.name}</b> <small class="dm">${d.dim === 1 ? '혈류 차원' : d.dim === 2 ? '원형질 심연' : '원래 세계'} · 체력 ${d.hp}${d.dmg ? ' · 공격 ' + d.dmg : ''}${kills[type] ? ' · 물리침 ' + kills[type] + '번' : ''}</small><small>${d.fact || ''}</small></div></div>` : `<div class="br lock mob"><span class="mk">?</span><div class="bn"><b>???</b><small>가까이에서 만나면 기록돼요</small></div></div>`; }
  } else {
    const ids = [...new Set([...PALETTE, ...CREATIVE_ITEMS])];
    for (const id of ids) { total++; const u = known(id); if (u) open++; if (u && !match(itemName(id), itemFact(id))) continue; if (!u && q) continue;
      h += u ? `<div class="br">${bkCell(id)}<div class="bn"><b>${itemName(id)}</b><small>${itemFact(id) || ''}</small></div></div>` : `<div class="br lock"><span class="bq">?</span><div class="bn"><b>???</b></div></div>`; }
  }
  $('#bookSum').textContent = (survival() ? `발견 ${open} / ${total}` : `창작 모드: 모두 보기 (${total})`) + (BK.tab === 'craft' ? (ui.open && (ui.kind === 'bag' || ui.kind === 'table') ? ` · ${ui.kind === 'bag' ? '가방(2×2)' : '조립대(3×3)'}에 채우기` : ' · 가방(E)이나 조립대를 열고 누르면 재료가 채워져요') : '');
  return h || '<div class="br"><div class="bn"><small>찾는 것이 없어요</small></div></div>';
}
function openBook(tab) {
  if (tab) BK.tab = tab; markSeen();
  if (state === 'play') { state = 'ui'; document.exitPointerLock && document.exitPointerLock(); for (const k in keys) keys[k] = false; }
  $('#book').classList.remove('hidden'); drawBook();
}
function drawBook() {
  document.querySelectorAll('#bookTabs button').forEach(b => b.classList.toggle('on', b.dataset.bt === BK.tab));
  $('#bookCanL').classList.toggle('hidden', BK.tab !== 'craft'); $('#bookList').innerHTML = bookHTML();
}
function closeBook() { $('#book').classList.add('hidden'); if (state === 'ui' && !ui.open && $('#note').classList.contains('hidden')) { state = 'play'; lockPointer(); } }
$('#bookBtn').onclick = () => { if (!$('#book').classList.contains('hidden')) return closeBook(); openBook(); };
$('#bookClose').onclick = closeBook;
$('#bookTabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; BK.tab = b.dataset.bt; AU.slot(); drawBook(); });
$('#bookQ').addEventListener('input', e => { BK.q = e.target.value; drawBook(); });
$('#bookQ').addEventListener('keydown', e => e.stopPropagation());
$('#bookCan').addEventListener('change', e => { BK.can = e.target.checked; drawBook(); });
$('#bookList').addEventListener('click', e => {
  const b = e.target.closest('[data-ri]'); if (!b) return; const r = RECIPES[+b.dataset.ri];
  const res = ui.fill(r);
  if (res === 'ok') { $('#bookSum').textContent = `${itemName(r.out)} 재료를 채웠어요! 오른쪽 결과 칸을 누르세요`; $('#book').classList.add('hidden'); }
  else if (res === 'closed') $('#bookSum').textContent = '가방(E)이나 조립대를 연 상태에서 누르면 재료가 채워져요';
  else if (res === 'small') $('#bookSum').textContent = '3×3 모양이라 조립대에서 만들어야 해요';
  else $('#bookSum').textContent = '재료가 모자라요: ' + res.lack.map(([id, k]) => `${itemName(id)} ${k}개`).join(', ');
  AU.slot();
});
$('#pauseBook').onclick = () => { $('#pause').classList.add('hidden'); openBook(); };

// ── 7단계: 배경 음악 (직접 만든 잔잔한 생성 음악 · 장소마다 다른 음계)
const MU = {g: null, t: 0, next: 2, piece: 0, rest: 8, last: '', pad: 0,
  scales: {day: [0, 2, 4, 7, 9], night: [0, 3, 5, 7, 10], blood: [0, 1, 4, 5, 7, 8], abyss: [0, 2, 4, 6, 8, 10], boss: [0, 3, 5, 6, 7, 10]},
  roots: {day: 261.6, night: 220, blood: 164.8, abyss: 196, boss: 146.8},
  init() { if (this.g || !AU.ctx) return; this.g = AU.ctx.createGain(); this.g.gain.value = .32; this.g.connect(AU.ctx.destination); },
  note(f, d, v, type = 'triangle', attack = .015, cut = 2200) {
    const c = AU.ctx, t = c.currentTime, o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), lp = c.createBiquadFilter();
    o.type = type; o.frequency.value = f; o2.type = 'sine'; o2.frequency.value = f * 2.003; lp.type = 'lowpass'; lp.frequency.value = cut;
    const g2 = c.createGain(); g2.gain.value = .25; o2.connect(g2); g2.connect(g); o.connect(g); g.connect(lp); lp.connect(this.g);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.start(t); o2.start(t); o.stop(t + d + .05); o2.stop(t + d + .05);
  },
  mood() { if (survival() && mobs.boss(P.pos)) return 'boss'; if (dim === 1) return 'blood'; if (dim === 2) return 'abyss'; return dayLevel < .45 ? 'night' : 'day'; },
  tick(dt) {
    if (!OPT.music || !AU.ctx || AU.ctx.state !== 'running') return; this.init();
    const mood = this.mood(); if (mood !== this.last) { if (mood === 'boss' || this.last === 'boss') { this.piece = 0; this.rest = .5; } this.last = mood; }
    if (this.piece <= 0) { this.rest -= dt; if (this.rest > 0) return; this.piece = mood === 'boss' ? 1e9 : 50 + Math.random() * 50; this.rest = 25 + Math.random() * 45; this.next = .3; this.pad = 0; }
    this.piece -= dt; this.next -= dt; this.pad -= dt;
    const sc = this.scales[mood], root = this.roots[mood], fr = (deg, oct) => root * Math.pow(2, (sc[((deg % sc.length) + sc.length) % sc.length] + 12 * (oct + Math.floor(deg / sc.length))) / 12);
    if (this.pad <= 0) { // 느린 바탕 화음
      const base = Math.floor(Math.random() * sc.length); const dur = mood === 'boss' ? 3 : 7;
      [0, 2, 4].forEach(k => this.note(fr(base + k, -1), dur, mood === 'boss' ? .035 : .028, 'sawtooth', dur * .35, mood === 'abyss' ? 700 : 900));
      this.pad = dur * .85;
    }
    if (this.next <= 0) {
      if (mood === 'boss') { this.note(fr(0, -2), .35, .09, 'square', .005, 500); if (Math.random() < .6) this.note(fr(Math.floor(Math.random() * 6), 1), .5, .045, 'triangle'); this.next = .42; return; }
      const deg = Math.floor(Math.random() * 8), oct = mood === 'blood' ? -1 : 0;
      this.note(fr(deg, oct), mood === 'abyss' ? 3.5 : 2.4, mood === 'night' ? .05 : .065);
      if (Math.random() < .25) setTimeout(() => this.note(fr(deg + 2, oct), 2, .04), 180);
      this.next = (mood === 'abyss' ? 1.4 : mood === 'night' ? 1.2 : .8) + Math.random() * (mood === 'day' ? 1.2 : 1.8);
    }
  }
};
$('#musBtn').onclick = () => { OPT.music = OPT.music ? 0 : 1; saveOpt(); $('#musBtn').textContent = OPT.music ? '음악 켜짐' : '음악 꺼짐'; if (!OPT.music && MU.g) { MU.g.disconnect(); MU.g = null; } };
$('#musBtn').textContent = OPT.music ? '음악 켜짐' : '음악 꺼짐';

/* ── 조작 ── */
let sneakToggle = false, lastSpace = 0;
const cvs = $('#cv');
function lockPointer() { if (!TOUCH && state === 'play' && cvs.requestPointerLock) { try { const r = cvs.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (e) {} } }
document.addEventListener('pointerlockchange', () => { if (!TOUCH && !document.pointerLockElement && state === 'play') pause(); });
addEventListener('keydown', e => {
  if (state === 'title' || state === 'dead') return;
  if (state === 'sleep' && ON.on()) { ON.wake(); stopSleep('일어났어요'); return; }
  if (e.code === 'KeyT' && state === 'play' && ON.on()) { e.preventDefault(); toggleSay(); return; }
  if (sayOpen && e.code.startsWith('Digit')) { const n = +e.code.slice(5) - 1; ON.say(n); toggleSay(false); return; }
  if (!$('#book').classList.contains('hidden') && (e.code === 'Escape' || e.code === 'KeyB')) { e.preventDefault(); closeBook(); return; }
  if (e.code === 'KeyB' && state === 'play') { e.preventDefault(); openBook(); return; }
  if (e.code === 'KeyE' && (state === 'play' || state === 'ui')) { e.preventDefault(); state === 'ui' ? closeScreen() : openScreen('bag'); return; }
  if (state === 'ui' && e.code === 'Escape') { closeScreen(); return; }
  if (state === 'ui' && e.code.startsWith('Digit')) return;
  if (state !== 'play') return;
  keys[e.code] = true;
  if (e.code.startsWith('Digit')) { const n = +e.code.slice(5); if (n >= 1 && n <= 9) selectSlot(n - 1); }
  if (e.code === 'Space') { e.preventDefault(); const now = performance.now(); if (!survival() && now - lastSpace < 300 && !e.repeat) P.fly = !P.fly; if (!e.repeat) lastSpace = now; }
  if (e.code === 'KeyW' && !e.repeat) { const now = performance.now(); if (now - (P.lastW || 0) < 280) P.sprint = true; P.lastW = now; }
  if (e.code === 'F3') { e.preventDefault(); OPT.debug = !OPT.debug; saveOpt(); }
  if (e.code === 'KeyQ' && inv[sel]) { const s = inv[sel]; const all = e.ctrlKey; throwStack({...s, n: all ? s.n : 1}); if (survival()) { s.n = all ? 0 : s.n - 1; if (s.n <= 0) inv[sel] = null; } renderHotbar(); }
});
addEventListener('keyup', e => { keys[e.code] = false; if (e.code === 'KeyW') P.sprint = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; breakHold = false; useHold = false; charging = null; });
addEventListener('mousemove', e => { if (state !== 'play' || !document.pointerLockElement) return; P.yaw -= e.movementX * .0024 * OPT.sens; P.pitch = clamp(P.pitch - e.movementY * .0024 * OPT.sens, -1.55, 1.55); });
cvs.addEventListener('mousedown', e => { if (TOUCH) return; if (state !== 'play') return; if (!document.pointerLockElement) { lockPointer(); return; } AU.init(); if (e.button === 0) { if (mobTarget) attackMob(mobTarget); else breakHold = true; } else if (e.button === 2) { useHold = true; useCool = .25; useAction(false); } });
addEventListener('mouseup', e => { if (e.button === 0) breakHold = false; if (e.button === 2) { useHold = false; if (charging) fireBow(); } });
cvs.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('wheel', e => { if (state === 'play') selectSlot(sel + (e.deltaY > 0 ? 1 : -1)); }, {passive: true});

// 터치: 왼쪽 조이스틱 · 오른쪽 시점 + 탭(쓰기/놓기)/꾹(캐기)
const touches = new Map(); const joy = $('#joy'), knob = $('#knob');
function onTouchStart(e) {
  if (state === 'sleep' && ON.on()) { ON.wake(); stopSleep('일어났어요'); return; }
  if (state !== 'play') return; AU.init();
  for (const t of e.changedTouches) {
    const left = t.clientX < innerWidth * .4 && !touches.has('joy');
    if (left) { touches.set('joy', {id: t.identifier, x: t.clientX, y: t.clientY}); joy.style.left = (t.clientX - 60) + 'px'; joy.style.top = (t.clientY - 60) + 'px'; joy.classList.add('on'); }
    else touches.set(t.identifier, {x: t.clientX, y: t.clientY, sx: t.clientX, sy: t.clientY, t0: performance.now(), moved: 0});
  }
  e.preventDefault();
}
function onTouchMove(e) {
  for (const t of e.changedTouches) {
    const j = touches.get('joy'); if (j && j.id === t.identifier) { let dx = (t.clientX - j.x) / 55, dy = (t.clientY - j.y) / 55; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } touchMove.x = dx; touchMove.y = dy; knob.style.transform = `translate(${dx * 40}px,${dy * 40}px)`; continue; }
    const s = touches.get(t.identifier); if (!s) continue; const dx = t.clientX - s.x, dy = t.clientY - s.y; s.x = t.clientX; s.y = t.clientY; s.moved += Math.abs(dx) + Math.abs(dy);
    P.yaw -= dx * .0062 * OPT.sens; P.pitch = clamp(P.pitch - dy * .0062 * OPT.sens, -1.55, 1.55);
  }
  e.preventDefault();
}
function onTouchEnd(e) {
  for (const t of e.changedTouches) {
    const j = touches.get('joy'); if (j && j.id === t.identifier) { touches.delete('joy'); touchMove.x = touchMove.y = 0; knob.style.transform = ''; joy.classList.remove('on'); continue; }
    const s = touches.get(t.identifier); if (!s) continue; touches.delete(t.identifier);
    if (performance.now() - s.t0 < 280 && s.moved < 18) { if (mobTarget && !(inv[sel] && (MOBS[mobTarget.m.type].food === inv[sel].id))) attackMob(mobTarget); else useAction(false); }
  }
}
cvs.addEventListener('touchstart', onTouchStart, {passive: false}); cvs.addEventListener('touchmove', onTouchMove, {passive: false}); cvs.addEventListener('touchend', onTouchEnd); cvs.addEventListener('touchcancel', onTouchEnd);
function touchBreaking() { for (const [k, s] of touches) if (k !== 'joy' && performance.now() - s.t0 > 300 && s.moved < 40) return true; return false; }
const tbtn = (id, down, up) => { const b = $(id); b.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); AU.init(); down(); b.classList.add('on'); }, {passive: false}); b.addEventListener('touchend', e => { e.preventDefault(); up && up(); b.classList.remove('on'); }); };
tbtn('#tJump', () => { touchJump = true; const now = performance.now(); if (!survival() && now - lastSpace < 300) P.fly = !P.fly; lastSpace = now; }, () => { touchJump = false; });
tbtn('#tSneak', () => { sneakToggle = !sneakToggle; $('#tSneak').classList.toggle('lock', sneakToggle); });
tbtn('#tBreak', () => { if (mobTarget) attackMob(mobTarget); else breakHold = true; }, () => { breakHold = false; });
tbtn('#tUse', () => { useHold = true; useCool = .3; useAction(false); }, () => { useHold = false; if (charging) fireBow(); });
tbtn('#tBag', () => { if (state === 'play') openScreen('bag'); });
tbtn('#tPause', () => pause());

/* ── 메뉴 ── */
function pause() { if (state !== 'play') return; state = 'pause'; breakHold = false; useHold = false; for (const k in keys) keys[k] = false; $('#pause').classList.remove('hidden'); saveWorld(); }
function resume() { $('#pause').classList.add('hidden'); state = 'play'; lockPointer(); }
$('#resumeBtn').onclick = resume;
$('#saveQuit').onclick = () => { saveWorld(); if (ON.on()) { ON.leave(); $('#saveQuit').disabled = true; setTimeout(() => location.reload(), 450); } else location.reload(); };
$('#respawnBtn').onclick = () => respawn();
$('#distR').oninput = e => { OPT.dist = +e.target.value; $('#distV').textContent = OPT.dist; saveOpt(); updateFog(); };
$('#sensR').oninput = e => { OPT.sens = +e.target.value; saveOpt(); };
$('#sndBtn').onclick = () => { OPT.sound = OPT.sound ? 0 : 1; saveOpt(); $('#sndBtn').textContent = OPT.sound ? '소리 켜짐' : '소리 꺼짐'; };
$('#modeBtn').onclick = () => { if (ON.isGuest()) { toast('방장만 바꿀 수 있어요'); return; } mode = mode === 'creative' ? 'survival' : 'creative'; ON.event('rule', [mode, diff]); P.fly = false; $('#modeBtn').textContent = mode === 'creative' ? '창작 모드 (바꾸기)' : '탐험 모드 (바꾸기)'; lastStats = ''; renderHotbar(); renderStats(); toast(mode === 'creative' ? '창작 모드: 블록이 무한, 스페이스 두 번으로 날기' : '탐험 모드: 캐고 만들고 살아남기'); };
$('#distR').value = OPT.dist; $('#distV').textContent = OPT.dist; $('#sensR').value = OPT.sens; $('#sndBtn').textContent = OPT.sound ? '소리 켜짐' : '소리 꺼짐';
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('show'); clearTimeout(e._t); e._t = setTimeout(() => e.classList.remove('show'), 2600); }
function updateFog() { const far = OPT.dist * CS; material.uniforms.uFogNear.value = waterMat.uniforms.uFogNear.value = far * .55; material.uniforms.uFogFar.value = waterMat.uniforms.uFogFar.value = far * .95; camera.far = far + 60; camera.updateProjectionMatrix(); }

/* ── 저장 ── */
let saveDirty = false, saveT = 0;
function markSave() { saveDirty = true; }
let guests = {}; // 온라인 손님의 가방·위치 (방장의 저장 칸에 함께 보관)
function saveWorld() {
  if (!world) return; if (ON.isGuest() || visitor) { ON.saveMe(); saveDirty = false; return; }
  mobsBy[dim] = mobs.save();
  const data = {v: 4, guests, stats, fx: P.fx, diffs2: worlds[2].diffs, facing2: worlds[2].facing, tiles2: tilesBy[2], mobs2: mobsBy[2], name: worldName, seed: worlds[0].seed, mode, time, diffs: worlds[0].diffs, inv, sel, tiles: tilesBy[0], spawn, bed,
    diff, mobs: mobsBy[0], facing: worlds[0].facing, cleared, dim, portals, diffs1: worlds[1].diffs, facing1: worlds[1].facing, tiles1: tilesBy[1], mobs1: mobsBy[1], p: [P.pos.x, P.pos.y, P.pos.z, P.yaw, P.pitch], s: {hp: P.hp, energy: P.energy, sat: P.sat, exh: P.exh, xp: P.xp, lvl: P.lvl, dead: P.dead}, at: Date.now()};
  try { localStorage.setItem(SLOT_KEY(slot), JSON.stringify(data)); saveDirty = false; } catch (e) { toast('저장 공간이 부족해요. 다른 세계를 지워 주세요.'); }
}
addEventListener('pagehide', () => { if (world) saveWorld(); });
addEventListener('visibilitychange', () => { if (document.hidden && world) { saveWorld(); if (state === 'play') pause(); } });

/* ── 시작 ── */
function findSpawn() {
  for (let r = 0; r < 60; r++) for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, x = Math.round(Math.cos(a) * r * 24), z = Math.round(Math.sin(a) * r * 24); const b = world.biomeAt(x, z); if (b !== 4 && world.heightAt(x, z) > SEA + 1) return [x + .5, z + .5]; }
  return [.5, .5];
}
let visitor = false;
function hookWorlds() { for (const k of [0, 1, 2]) if (worlds[k]) worlds[k].onSet = (x, y, z, id) => ON.onSet(k, x, y, z, id); }
function startWorld(n, fresh, opts, given) {
  slot = n; const d = given || (fresh ? null : loadSlot(n)); guests = d && !given && d.guests || {}; visitor = !!given;
  const seed = d ? d.seed : (opts.seed || Math.floor(Math.random() * 1e9));
  for (const k of [...meshes.keys()]) dropMesh(k); chunkHere = '';
  worlds = {0: new World(seed, d ? d.diffs : {}), 1: new BloodWorld(seed, d && d.diffs1 ? d.diffs1 : {}), 2: new AbyssWorld(seed, d && d.diffs2 ? d.diffs2 : {})};
  hookWorlds(); stats = d && d.stats ? d.stats : {t: 0, deaths: 0, won: false, winT: 0}; seenSet = new Set(stats.seen || []); P.fx = d && d.fx ? d.fx : {}; $('#ending').classList.add('hidden');
  if (d && d.facing) Object.assign(worlds[0].facing, d.facing); if (d && d.facing1) Object.assign(worlds[1].facing, d.facing1); if (d && d.facing2) Object.assign(worlds[2].facing, d.facing2);
  dim = d && d.dim ? d.dim : 0; world = worlds[dim]; portals = d && d.portals ? d.portals : {0: [], 1: []}; mobsBy = {0: d && d.mobs || [], 1: d && d.mobs1 || [], 2: d && d.mobs2 || []}; portalT = 0; portalCD = 2; cleared = d && d.cleared ? d.cleared : {}; compassT = 0; nestT = {}; mode = d ? d.mode : opts.mode; worldName = d ? d.name : opts.name; time = d ? d.time : .3;
  for (let i = 0; i < 40; i++) inv[i] = d && d.inv ? d.inv[i] ?? null : null; sel = d ? d.sel || 0 : 0;
  tilesBy = {0: d && d.tiles ? d.tiles : {}, 1: d && d.tiles1 ? d.tiles1 : {}, 2: d && d.tiles2 ? d.tiles2 : {}}; tiles = tilesBy[dim]; bed = d ? d.bed || null : null; diff = d ? (d.diff ?? 2) : (opts.diff ?? 2); mobs.clear();
  if (d && d.inv && d.inv.length < 40) for (let i = 36; i < 40; i++) inv[i] = null;
  if (mode === 'creative' && !d) [1, 13, 12, 23, 22, 3, 7, 24, 14].forEach((id, i) => inv[i] = {id, n: 64});
  if (given && !d.p) { const q = d.spawn || [.5, 70, .5]; P.pos.set(q[0], q[1], q[2]); P.yaw = 0; P.pitch = -.1; Object.assign(P, {hp: 20, energy: 20, sat: 5, exh: 0, xp: 0, lvl: 0, dead: false}); }
  else if (d) { P.pos.set(d.p[0], d.p[1], d.p[2]); P.yaw = d.p[3]; P.pitch = d.p[4]; if (d.s) Object.assign(P, d.s); }
  else { const [x, z] = findSpawn(); P.pos.set(x, 0, z); P.yaw = 0; P.pitch = -.1; Object.assign(P, {hp: 20, energy: 20, sat: 5, exh: 0, xp: 0, lvl: 0, dead: false}); }
  ensureAround();
  if (!d) { P.pos.y = world.surface(Math.floor(P.pos.x), Math.floor(P.pos.z)) + 1.01; spawn = [P.pos.x, P.pos.y, P.pos.z]; } else spawn = d.spawn || [P.pos.x, P.pos.y, P.pos.z];
  P.vel.set(0, 0, 0); P.fallTop = null;
  $('#title').classList.add('hidden'); $('#hud').classList.remove('hidden'); if (TOUCH) $('#touchUI').classList.remove('hidden');
  $('#modeBtn').textContent = mode === 'creative' ? '창작 모드 (바꾸기)' : '탐험 모드 (바꾸기)';
  state = 'play'; updateFog(); renderHotbar(); lastStats = ''; renderStats(); lockPointer(); AU.init();
  mobs.load(mobsBy[dim]);
  $('#diffBtn').textContent = '난이도: ' + DIFF[diff].name;
  if (P.dead) { P.dead = false; respawn(); }
  if (given) { if (!d.p || isSolid(world.get(Math.floor(P.pos.x), Math.floor(P.pos.y), Math.floor(P.pos.z)))) P.pos.y = world.surface(Math.floor(P.pos.x), Math.floor(P.pos.z)) + 1.01; }
  toast(given ? `${worldName}에 들어왔어요!` : fresh ? (mode === 'creative' ? '창작 모드 — 스페이스 두 번: 날기 · E: 블록 고르기' : '탐험 모드 — 나무(세포벽 줄기)를 캐서 섬유판과 조립대를 만들어 보세요') : `${worldName} — 이어서 시작`);
}
function renderSlots() {
  const L = $('#slots'); L.innerHTML = '';
  for (let n = 0; n < 3; n++) { const d = loadSlot(n), el = document.createElement('div'); el.className = 'slot';
    el.innerHTML = d ? `<div class="sn"><b>${d.name}</b><small>${d.mode === 'creative' ? '창작' : '탐험'} · ${new Date(d.at).toLocaleString('ko-KR', {month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit'})}</small></div><button class="btn big" data-go="${n}">이어하기</button><button class="btn sm" data-host="${n}">친구와</button><button class="btn sm" data-del="${n}">지우기</button>`
      : `<div class="sn"><b>빈 세계 ${n + 1}</b><small>새로 만들 수 있어요</small></div><button class="btn big" data-new="${n}">새 세계</button>`;
    L.appendChild(el); }
}
$('#slots').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.go) startWorld(+b.dataset.go, false); else if (b.dataset.host) { if (nickOk()) { startWorld(+b.dataset.host, false); openRoom(); } }
  else if (b.dataset.del) { if (confirm('이 세계를 지울까요? 되돌릴 수 없어요.')) { localStorage.removeItem(SLOT_KEY(+b.dataset.del)); renderSlots(); } }
  else if (b.dataset.new) { $('#newBox').classList.remove('hidden'); $('#newBox').dataset.n = b.dataset.new; $('#wName').value = '나의 바이옴 ' + (+b.dataset.new + 1); }
});
document.querySelectorAll('[data-diff]').forEach(b => b.onclick = () => { document.querySelectorAll('[data-diff]').forEach(x => x.classList.toggle('on', x === b)); });
$('#diffBtn').onclick = () => { if (ON.isGuest()) { toast('방장만 바꿀 수 있어요'); return; } diff = (diff + 1) % 4; ON.event('rule', [mode, diff]); $('#diffBtn').textContent = '난이도: ' + DIFF[diff].name; markSave(); toast(['평화로움: 적대 생물이 나오지 않아요', '쉬움: 적이 약해요', '보통', '어려움: 적이 세고 굶주리면 쓰러질 수 있어요'][diff]); };
document.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { document.querySelectorAll('[data-mode]').forEach(x => x.classList.toggle('on', x === b)); });
$('#createBtn').onclick = () => { const n = +$('#newBox').dataset.n, s = $('#wSeed').value.trim(); let seed = 0; if (s) { seed = /^\d+$/.test(s) ? +s : [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7); } $('#newBox').classList.add('hidden'); startWorld(n, true, {seed: seed || 0, mode: document.querySelector('[data-mode].on').dataset.mode, diff: +document.querySelector('[data-diff].on').dataset.diff, name: $('#wName').value.trim() || '나의 바이옴'}); };
$('#newCancel').onclick = () => $('#newBox').classList.add('hidden');
$('#hubBtn').onclick = () => { location.href = '../index.html'; };
/* ── 온라인 (규칙은 online.js) ── */
const NICK = 'bioWorldNick'; try { $('#nick').value = localStorage.getItem(NICK) || ''; } catch (e) {}
const onMsg = t => { $('#onMsg').textContent = t || ''; };
function nickOk() { const v = $('#nick').value.trim().slice(0, 8); if (!v) { onMsg('먼저 내 이름을 적어 주세요'); $('#nick').focus(); return ''; } try { localStorage.setItem(NICK, v); } catch (e) {} onMsg(''); return v; }
async function openRoom() { const v = nickOk() || '연구원'; roomBox('방을 여는 중…'); const code = await ON.N.host(v); if (!code) return; toast(`방을 열었어요! 코드 ${code}`); drawRoom(); }
function roomBox(html) { $('#roomBox').innerHTML = html; }
const esc = t => String(t).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
function drawRoom() {
  const N = ON.N; if (!ON.on()) { roomBox('<button class="btn big" id="openRoom">이 세계에 친구 부르기</button><small>방을 열면 친구가 코드로 들어올 수 있어요</small>'); $('#openRoom').onclick = openRoom; return; }
  roomBox(`<small>방 코드</small><div class="code">${N.code}</div>${N.players.map(p => esc(p.name)).join(' · ')} <small>${N.players.length}/${ON.MAXP}명${ON.isHost() && !N.online ? ' · 인터넷 연결이 안 돼서 이 브라우저의 다른 탭에서만 들어올 수 있어요' : ''}${ON.isGuest() ? ' · 세계는 방장의 기기에 저장돼요' : ''}</small>`);
}
let sayOpen = false; function toggleSay(v) { sayOpen = v ?? !sayOpen; $('#sayBox').classList.toggle('hidden', !sayOpen); if (sayOpen && !$('#sayBox').children.length) $('#sayBox').innerHTML = ON.SAY.map((t, i) => `<button data-say="${i}"><b>${i + 1}</b>${t}</button>`).join(''); }
$('#sayBox').addEventListener('click', e => { const b = e.target.closest('[data-say]'); if (b) { ON.say(+b.dataset.say); toggleSay(false); } });
tbtn('#tSay', () => toggleSay());
$('#joinBtn').onclick = () => { const v = nickOk(); if (!v) return; onMsg('방을 찾는 중…'); ON.N.join($('#codeIn').value, v); };
$('#codeIn').addEventListener('keydown', e => { if (e.key === 'Enter') $('#joinBtn').click(); });
const ON = makeOnline({P, scene, mobs, drops, MC, AU, itemMesh, addItem, killDrop, spawnDrop, burst, toast, giveXp, hurtPlayer, markSave,
  get world() { return world; }, get worlds() { return worlds; }, get dim() { return dim; }, get tiles() { return tiles; }, get tilesBy() { return tilesBy; }, get state() { return state; }, get time() { return time; }, get days() { return worldDays; },
  held: () => inv[sel] ? inv[sel].id : 0, uiRefresh: () => { if (ui.open) ui.refresh(); }, tileChanged: t => { if (ui.open && ui.tile === t) ui.refresh(); }, tileGone: t => { if (ui.open && ui.tile === t) closeScreen(); },
  setTime: (t, d) => { if (Math.abs(t - time) > .002) time = t; worldDays = d; },
  // 들어온 손님에게 줄 세계
  pack: id => ({name: worldName, seed: worlds[0].seed, mode, diff, time, days: worldDays, spawn, portals, cleared, won: stats.won, w: [0, 1, 2].map(k => [worlds[k].diffs, worlds[k].facing, tilesBy[k]]), me: guests[id] || null}),
  packMe: () => ({inv, sel, dim, bed, fx: P.fx, stats, p: [P.pos.x, P.pos.y, P.pos.z, P.yaw, P.pitch], s: {hp: P.hp, energy: P.energy, sat: P.sat, exh: P.exh, xp: P.xp, lvl: P.lvl, dead: P.dead}}),
  keepGuest: (id, v) => { guests[id] = v; const ks = Object.keys(guests); if (ks.length > 24) delete guests[ks[0]]; markSave(); },
  enter: d => { const m = d.me || {}; onMsg(''); startWorld(-1, false, null, {name: d.name, seed: d.seed, mode: d.mode, diff: d.diff, time: d.time, spawn: d.spawn, portals: d.portals, cleared: d.cleared, diffs: d.w[0][0], diffs1: d.w[1][0], diffs2: d.w[2][0], facing: d.w[0][1], facing1: d.w[1][1], facing2: d.w[2][1], tiles: d.w[0][2], tiles1: d.w[1][2], tiles2: d.w[2][2],
    inv: m.inv || Array(40).fill(null), sel: m.sel || 0, dim: m.dim || 0, bed: m.bed || null, fx: m.fx, p: m.p, s: m.s, stats: Object.assign(m.stats || {t: 0, deaths: 0, winT: 0}, {won: d.won})}); worldDays = d.days || 0; if (d.mode === 'creative' && !d.me) [1, 13, 12, 23, 22, 3, 7, 24, 14].forEach((id, i) => { inv[i] = {id, n: 64}; }); renderHotbar(); drawRoom(); },
  progress: k => onMsg(k > 0 ? `세계를 받는 중… ${Math.round(k * 100)}%` : '방에 들어가는 중…'), fail: why => { if (state === 'title') onMsg(why); else toast(why); },
  closed: why => { visitor = true; if (state === 'title') { onMsg(why); return; } $('#pause').classList.add('hidden'); if (ui.open) ui.closeUI(); state = 'pause'; document.exitPointerLock && document.exitPointerLock(); openNoteClosed(why); },
  lobby: N => { drawRoom(); $('#tSay').classList.toggle('hidden', !ON.on()); lastCrew = ''; try { if (window.BioRelay && BioRelay.setInfo && ON.isHost() && N.peer) BioRelay.setInfo(N.peer, {name: N.name + '의 세계', playing: false}); } catch (e) {} },
  event: (k, v, who) => {
    if (k === 'toast') toast(v); else if (k === 'clear') cleared[v] = true; else if (k === 'portals') portals = v; else if (k === 'rule') { mode = v[0]; diff = v[1]; P.fly = false; lastStats = ''; renderHotbar(); renderStats(); toast(`방장이 바꿨어요: ${mode === 'creative' ? '창작 모드' : '탐험 모드'} · ${DIFF[diff].name}`); $('#diffBtn').textContent = '난이도: ' + DIFF[diff].name; }
    else if (k === 'wake') { time = .02; if (state === 'sleep') { stopSleep('좋은 아침! 부활 지점이 저장됐어요'); saveWorld(); } else toast('좋은 아침이에요!'); }
    else if (k === 'win') { if (dim === 2) win({pos: new THREE.Vector3(0, AY + 6, 0)}, true); else { stats.won = true; toast(`${who}님이 캡시드 여왕을 물리쳤어요!`); } }
  },
  hud: (N, others, trim) => {
    const el = $('#crew'); el.classList.toggle('hidden', state === 'title'); const h = `<span class="cd">${N.code}</span>` + N.players.map((p, i) => { const o = others.get(p.id); let t = p.id === N.me ? ' (나)' : ''; if (o && o.ready) { if (o.d !== dim) t = ` · ${['원래 세계', '혈류 차원', '원형질 심연'][o.d] || ''}`; else if (o.pp.dead) t = ' · 쓰러짐'; else { const dx = o.to.x - P.pos.x, dz = o.to.z - P.pos.z, a = Math.atan2(dx * Math.cos(P.yaw) - dz * Math.sin(P.yaw), -dx * Math.sin(P.yaw) - dz * Math.cos(P.yaw)); t = ` · ${Math.round(Math.hypot(dx, dz))}칸<svg viewBox="0 0 10 10" style="transform:rotate(${(Math.round(a * 12) / 12).toFixed(2)}rad)"><path d="M5 0 L9 9 L5 7 L1 9Z" fill="${trim(i)}"/></svg>`; } } else if (o || p.id !== N.me) t = ' · 들어오는 중'; return `<div><i style="background:${trim(i)}"></i>${esc(p.name)}${t}</div>`; }).join('');
    if (h !== lastCrew) { lastCrew = h; el.innerHTML = h; }
  }});
let lastCrew = '';
function openNoteClosed(why) { $('#noteTitle').textContent = '방이 닫혔어요'; $('#noteText').textContent = why + '\n세계와 내 가방은 방장의 기기에 저장되어 있어요. 방장이 다시 방을 열면 이어서 할 수 있어요.'; $('#note').classList.remove('hidden'); $('#noteClose').onclick = () => location.reload(); }
drawRoom();
renderSlots();

/* ── 루프 ── */
const skyDay = new THREE.Color('#ffc9d8'), skyNight = new THREE.Color('#140a24'), skyDusk = new THREE.Color('#ff8a6a'), skyCol = new THREE.Color(), waterFog = new THREE.Color('#1f5f8a'), lysisFog = new THREE.Color('#8acc2a'), bloodSky = new THREE.Color('#5a0c1c'), abyssSky = new THREE.Color('#120824'), plasmaFog = new THREE.Color('#ff6a2a');
let last = performance.now(), fpsT = 0, fpsN = 0, fps = 0; let bookT = 1;
// 7단계: 느린 기기에서 보이는 거리를 자동으로 줄임 (한 번에 1청크, 최소 3, 최대 3번)
const AQ = {t: 0, n: 0, cuts: 0, warm: 6};
function autoQuality(rd) {
  if (state !== 'play' || rd > .5) return; if (AQ.warm > 0) { AQ.warm -= rd; return; }
  AQ.t += rd; AQ.n++; if (AQ.t < 4) return;
  const f = AQ.n / AQ.t; AQ.t = 0; AQ.n = 0;
  if (f < 20 && OPT.dist > 3 && AQ.cuts < 3 && OPT.auto !== 0) { AQ.cuts++; OPT.dist--; $('#distR').value = OPT.dist; $('#distV').textContent = OPT.dist; updateFog(); toast(`화면이 느려서 보이는 거리를 ${OPT.dist}청크로 줄였어요 (멈춤 메뉴에서 바꿀 수 있어요)`); AQ.warm = 5; }
}
function frame(now) {
  requestAnimationFrame(frame); const rawDt = (now - last) / 1000, dt = Math.max(0, Math.min(.05, rawDt)); last = now; autoQuality(rawDt); if (state === 'play' || state === 'ui') MU.tick(dt);
  fpsN++; fpsT += dt; if (fpsT > .5) { fps = Math.round(fpsN / fpsT); fpsN = 0; fpsT = 0; }
  if (!world) { renderer.setClearColor('#2a1430'); renderer.render(scene, camera); return; }
  const live = state === 'play' || state === 'ui' || state === 'sleep' || (ON.on() && (state === 'pause' || state === 'dead'));
  if (live) {
    { const nt = time + dt / DAY; if (nt >= 1) worldDays++; time = nt % 1; }
    if (state === 'sleep' && ON.on()) { sleepT += dt; if (sleepT > 14) { ON.wake(); stopSleep('다 함께 자야 아침이 와요. 친구들에게 알려 보세요'); } }
    if (state !== 'sleep' && !P.dead) physics(dt);
    flow(dt); if (!P.dead) survivalTick(dt); tickTiles(dt); portalTick(dt); tickAbyss(dt); if (survival() && !P.dead) stats.t += dt; bookT -= dt; if (bookT <= 0) { bookT = 1; markSeen(); markMet(); } updateDrops(dt); mobs.update(dt, MC); P.atkCD = Math.max(0, P.atkCD - dt);
    target = state === 'play' ? raycast(survival() ? 5 : 7) : null;
    { const o = camera.getWorldPosition(new THREE.Vector3()), dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion); const reach = survival() ? 3.5 : 6;
      mobTarget = state === 'play' ? mobs.pick(o, dir, reach) : null;
      if (mobTarget && target) { const tc = new THREE.Vector3(target.x + .5, target.y + .5, target.z + .5); if (tc.distanceTo(o) - .5 < mobTarget.d) mobTarget = null; }
      if (mobTarget) target = null; }
    $('#cross').classList.toggle('mob', !!mobTarget);
    if (charging) { charging.t += dt; if (charging.slot !== sel) charging = null; else if (Math.floor(charging.t * 4) !== Math.floor((charging.t - dt) * 4) && charging.t < 1.1) AU.bow(Math.min(1, charging.t)); }
    if (target) { hl.visible = true; hl.position.set(target.x + .5, target.y + .5, target.z + .5); if (target.id === TORCH) { const q = torchTip(world.faceOf(target.x, target.y, target.z)); hl.scale.set(.3, .7, .3); hl.position.set(target.x + (q[0] + .5) / 2, target.y + q[1] / 2, target.z + (q[2] + .5) / 2); } else hl.scale.setScalar(1); } else hl.visible = false;
    // 캐기
    const wantBreak = state === 'play' && (breakHold || touchBreaking()) && target && !eating;
    if (wantBreak) {
      const key = target.x + ',' + target.y + ',' + target.z;
      if (!breaking || breaking.key !== key) breaking = {key, t: breaking && breaking.cool > 0 ? -breaking.cool : 0, snd: 0};
      const info = digInfo(target.id, inv[sel] && inv[sel].id, !survival()); const bt = info.time;
      breaking.t += dt; breaking.snd -= dt; if (breaking.snd <= 0) { breaking.snd = .22; AU.dig(target.id); swing = 1; }
      if (bt !== Infinity && breaking.t >= bt) { doBreak(target); breaking = {key: 'done', t: 0, snd: 0, cool: survival() ? .25 : .2}; }
      if (breaking.key === key && bt > 0 && bt !== Infinity && breaking.t > 0) { crack.visible = true; crack.position.copy(hl.position); setCrack(Math.min(5, Math.floor(breaking.t / bt * 6))); } else crack.visible = false;
    } else { breaking = null; crack.visible = false; }
    // 계속 누르고 있으면 놓기 반복
    if (useHold && state === 'play' && !eating) { useCool -= dt; if (useCool <= 0) { useAction(true); useCool = .22; } }
    // 먹기
    if (eating) {
      const s = inv[eating.slot];
      if (!s || s.id !== eating.id || eating.slot !== sel) eating = null;
      else { eating.t += dt; if (Math.floor(eating.t / .22) !== Math.floor((eating.t - dt) / .22)) AU.eat();
        if (eating.t >= 1.6) { const f = foodOf(s.id); P.energy = Math.min(20, P.energy + f.e); P.sat = Math.min(P.energy, P.sat + f.s); if (f.sick && Math.random() < f.sick) { P.sick = 20; toast('배탈이 났어요! 에너지가 빨리 줄어요'); } s.n--; if (!s.n) inv[eating.slot] = null; AU.burp(); eating = null; renderHotbar(); renderStats(); markSave(); } }
    }
  }
  // 카메라
  const eye = P.sneak ? EYE - .15 : EYE; camKick = Math.max(0, camKick - dt); shake = Math.max(0, shake - dt);
  camera.position.set(P.pos.x + (Math.random() - .5) * shake * .4, P.pos.y + eye + (Math.random() - .5) * shake * .4, P.pos.z); camera.rotation.set(P.pitch, P.yaw, Math.sin(camKick * 30) * camKick * .25, 'YXZ');
  // 손 흔들기
  swing = Math.max(0, swing - dt * 4); const bob = P.onGround ? Math.sin(now / 120) * Math.min(1, Math.hypot(P.vel.x, P.vel.z) / 4) * .02 : 0;
  const eatB = eating ? Math.sin(now / 60) * .03 : 0;
  hand.position.set(eating ? .2 : .42, -.38 + bob + eatB - Math.sin(swing * Math.PI) * .12 + (eating ? .12 : 0), -.62 + Math.sin(swing * Math.PI) * .1); hand.rotation.x = -Math.sin(swing * Math.PI) * .6; if (charging) { const k = Math.min(1, charging.t); hand.position.x = .25; hand.position.z = -.5 + k * .12; hand.rotation.z = .3; } else hand.rotation.z = 0;
  // 하늘·낮밤
  const sunA = time * Math.PI * 2, sunH = Math.sin(sunA); const day = dim === 2 ? .42 : dim === 1 ? .55 : clamp(sunH * 2.2 + .5, 0, 1); dayLevel = .12 + day * .88;
  if (dim === 2) skyCol.copy(abyssSky); else if (dim === 1) skyCol.copy(bloodSky); else { skyCol.copy(skyNight).lerp(skyDay, day); const dusk = Math.max(0, 1 - Math.abs(sunH) * 4) * .55; skyCol.lerp(skyDusk, dusk); }
  const headId = world.get(Math.floor(camera.position.x), Math.floor(camera.position.y), Math.floor(camera.position.z));
  const under = isLiquid(headId);
  const fogC = under ? (headId === 11 ? lysisFog : headId === 67 ? plasmaFog : waterFog) : skyCol; renderer.setClearColor(fogC);
  material.uniforms.uDay.value = waterMat.uniforms.uDay.value = .12 + day * .88; material.uniforms.uFog.value.copy(fogC); waterMat.uniforms.uFog.value.copy(fogC);
  if (P.blind > 0 && !under) { const f = Math.min(1, P.blind / 1.5); material.uniforms.uFogNear.value = waterMat.uniforms.uFogNear.value = 1 + (1 - f) * 40; material.uniforms.uFogFar.value = waterMat.uniforms.uFogFar.value = 7 + (1 - f) * 80; material.uniforms.uFog.value.set('#5a4a6a'); renderer.setClearColor('#5a4a6a'); }
  else if (under) { material.uniforms.uFogNear.value = waterMat.uniforms.uFogNear.value = 1; material.uniforms.uFogFar.value = waterMat.uniforms.uFogFar.value = headId === 11 || headId === 67 ? 4 : 22; } else if (dim === 1 && material.uniforms.uFogFar.value !== OPT.dist * CS * .8) { material.uniforms.uFogNear.value = waterMat.uniforms.uFogNear.value = OPT.dist * CS * .3; material.uniforms.uFogFar.value = waterMat.uniforms.uFogFar.value = OPT.dist * CS * .8; } else if (dim === 0 && material.uniforms.uFogFar.value !== OPT.dist * CS * .95) updateFog();
  sunM.position.set(camera.position.x + Math.cos(sunA) * 250, camera.position.y + Math.sin(sunA) * 250, camera.position.z); sunM.lookAt(camera.position);
  moonM.position.set(camera.position.x - Math.cos(sunA) * 250, camera.position.y - Math.sin(sunA) * 250, camera.position.z); moonM.lookAt(camera.position);
  sunM.visible = moonM.visible = clouds.visible = dim === 0;
  clouds.position.set(Math.floor(camera.position.x / 150) * 150, 118, Math.floor(camera.position.z / 150) * 150); cloudTex.offset.x = (now / 1000 * .002) % 1; clouds.material.opacity = .2 + day * .55;
  for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.t -= dt; p.v.y -= 15 * dt; p.m.position.addScaledVector(p.v, dt); if (p.t <= 0) { scene.remove(p.m); p.m.material.dispose(); parts.splice(i, 1); } }
  ON.update(dt); updateFlames(dt, now); updateChunks(state === 'play' ? (DEV.type === 'pc' ? 8 : 6) : 4);
  // 화면 표시
  hurtFlash = Math.max(0, hurtFlash - dt); $('#hurt').style.opacity = Math.max(hurtFlash, (P.lysisT > 0 || plasmaT > 0) && survival() ? .35 : 0);
  const bi = BIOMES[world.biomeAt(Math.floor(P.pos.x), Math.floor(P.pos.z))];
  $('#info').textContent = (OPT.debug || DEV.type === 'pc') ? `${bi.name} · X ${Math.floor(P.pos.x)} Y ${Math.floor(P.pos.y)} Z ${Math.floor(P.pos.z)}${OPT.debug ? ` · ${fps}fps · 청크 ${meshes.size}` : ''}` : bi.name;
  $('#clock').textContent = dim === 2 ? '🌌' : dim === 1 ? '🩸' : day > .5 ? '☀️' : '🌙';
  $('#eatBar').style.setProperty('--p', eating ? eating.t / 1.6 : charging ? Math.min(1, charging.t) : 0); $('#eatBar').classList.toggle('hidden', !eating && !charging);
  $('#spore').style.opacity = Math.min(.85, P.blind / 2); $('#sickTag').classList.toggle('hidden', !(P.sick > 0 && survival()));
  renderStats(); updateHUD4(dt); renderFx();
  if (saveDirty) { saveT += dt; if (saveT > 20) { saveT = 0; saveWorld(); } }
  renderer.render(scene, camera);
}
window.__bw = {ON, get visitor() { return visitor; }, hand, openBook, closeBook, MU, BK, get seen() { return seenSet; }, useAltar, useDrug, get stats() { return stats; }, enterAbyss, exitAbyss, win, showEnding, checkAltar, nearestAltar, useKey, openEditor, AY, FACTORIES, get dim() { return dim; }, switchDim, travel, plantSeed, buildPortal, get portals() { return portals; }, get worlds() { return worlds; }, get portalT() { return portalT; }, circuit, structsNear: (c = 2, t) => structsNear(world, P.pos.x, P.pos.z, c, t), get cleared() { return cleared; }, openTrade, useCompass, lootTile, mobs, MC, get mobTarget() { return mobTarget; }, attackMob, get diff() { return diff; }, set diff(v) { diff = v; }, get charging() { return charging; }, fireBow, get eating() { return eating; }, get world() { return world; }, P, inv, get state() { return state; }, startWorld, raycast: () => raycast(6), doBreak, doPlace, useAction, get target() { return target; }, keys, meshes, get tiles() { return tiles; }, drops, ui, openScreen, closeScreen, addItem, damage, get time() { return time; }, set time(v) { time = v; }, selectSlot, saveWorld};
requestAnimationFrame(frame);
