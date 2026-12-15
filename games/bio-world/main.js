// 바이오 월드 · 1단계 엔진 (렌더·청크 관리·플레이어·조작·캐기/놓기·낮밤·저장)
import * as THREE from 'three';
import {BLOCKS, PALETTE, blockIcon, blockColor, isSolid, isLiquid, CRACK, tileUV, atlasTexture} from './blocks.js';
import {World, BIOMES, CS, CH, SEA, buildMesh, material, waterMat} from './world.js';

const $ = s => document.querySelector(s);
const DEV = window.BioDevice || {type: 'pc', touch: false, lowPower: false, maxDpr: 2};
const TOUCH = !!DEV.touch;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

/* ── 설정·저장 ── */
const OPT_KEY = 'bioWorldOpt';
const OPT = Object.assign({dist: DEV.type === 'phone' ? 4 : DEV.type === 'tablet' ? 5 : 7, sens: 1, sound: 1, debug: 0}, (() => { try { return JSON.parse(localStorage.getItem(OPT_KEY) || '{}'); } catch (e) { return {}; } })());
const saveOpt = () => { try { localStorage.setItem(OPT_KEY, JSON.stringify(OPT)); } catch (e) {} };
const SLOT_KEY = n => 'bioWorldSlot' + n;
const loadSlot = n => { try { return JSON.parse(localStorage.getItem(SLOT_KEY(n)) || 'null'); } catch (e) { return null; } };

/* ── 렌더러 ── */
const renderer = new THREE.WebGLRenderer({canvas: $('#cv'), antialias: !DEV.lowPower, powerPreference: 'high-performance'});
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
function setCrack(stage) { const [u0, v0, u1, v1] = tileUV(CRACK[stage]); const uv = crackGeo.attributes.uv; for (let i = 0; i < uv.count; i++) { const u = uv.getX(i) > .5 ? u1 : u0, v = uv.getY(i) > .5 ? v1 : v0; uv.setXY(i, u, v); } uv.needsUpdate = true; }
{ const uv = crackGeo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) > .5 ? 1 : 0, uv.getY(i) > .5 ? 1 : 0); }
const crackBase = crackGeo.attributes.uv.array.slice();
function setCrack2(stage) { const [u0, v0, u1, v1] = tileUV(CRACK[stage]); const uv = crackGeo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, crackBase[i * 2] ? u1 : u0, crackBase[i * 2 + 1] ? v1 : v0); uv.needsUpdate = true; }

// 손에 든 블록
const hand = new THREE.Group(); camera.add(hand); hand.position.set(.42, -.38, -.62);
let handMesh = null;
function blockGeo(id) {
  const b = BLOCKS[id], g = new THREE.BoxGeometry(1, 1, 1), uv = g.attributes.uv, faces = [b.side, b.side, b.top, b.bot, b.side, b.side];
  for (let f = 0; f < 6; f++) { const [u0, v0, u1, v1] = tileUV(faces[f]); for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) ? u1 : u0, uv.getY(i) ? v1 : v0); } }
  return g;
}
const handMat = new THREE.MeshBasicMaterial({map: atlasTexture, alphaTest: .5});
function updateHand() {
  if (handMesh) { hand.remove(handMesh); handMesh.geometry.dispose(); handMesh = null; }
  const it = inv[sel]; const id = it && it.id;
  if (!id) { handMesh = new THREE.Mesh(new THREE.BoxGeometry(.11, .11, .4), new THREE.MeshBasicMaterial({color: '#f2c8b8'})); handMesh.position.set(.1, -.06, .05); handMesh.rotation.set(.3, .2, 0); hand.add(handMesh); return; }
  handMesh = new THREE.Mesh(blockGeo(id), handMat); handMesh.scale.setScalar(.2); handMesh.position.set(.04, -.02, 0); handMesh.rotation.set(.12, .75, 0); hand.add(handMesh);
}

/* ── 소리 ── */
const AU = {ctx: null, init() { if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; } try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); this.g = this.ctx.createGain(); this.g.gain.value = .4; this.g.connect(this.ctx.destination); } catch (e) {} },
  noise(d, v, fc, q = 1) { if (!this.ctx || !OPT.sound) return; const n = Math.floor(this.ctx.sampleRate * d), b = this.ctx.createBuffer(1, n, this.ctx.sampleRate), ch = b.getChannelData(0); for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2); const s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = fc; f.Q.value = q; g.gain.value = v; s.connect(f); f.connect(g); g.connect(this.g); s.start(); },
  tone(f, d, v = .1, type = 'sine') { if (!this.ctx || !OPT.sound) return; const t = this.ctx.currentTime, o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .6, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g); g.connect(this.g); o.start(t); o.stop(t + d); },
  dig(id) { const b = BLOCKS[id]; this.noise(.08, .35, b.h > 2 ? 2200 : b.h > 1 ? 1400 : 700, 2); },
  brk(id) { const b = BLOCKS[id]; this.noise(.22, .5, b.h > 2 ? 1800 : 600, 1.2); if (b.kind === 'cut') this.tone(1400, .15, .05, 'triangle'); },
  place() { this.noise(.1, .4, 500, 1.5); this.tone(180, .08, .08); },
  step(id) { this.noise(.05, .12, id === 6 ? 2600 : id === 1 || id === 8 ? 900 : 1500, 1.5); },
  splash() { this.noise(.35, .3, 1200, .6); }
};

/* ── 상태 ── */
let world = null, slot = 0, mode = 'survival', state = 'title', worldName = '';
const inv = Array.from({length: 36}, () => null); let sel = 0; // 0~8 단축칸, 9~35 가방
const P = {pos: new THREE.Vector3(), vel: new THREE.Vector3(), yaw: 0, pitch: 0, onGround: false, fly: false, inWater: false, sneak: false, sprint: false, stepT: 0};
const HW = .3, PH = 1.8, EYE = 1.62;
let time = .3; // 0~1 하루 (0.25 정오 무렵 시작)
const DAY = 1200; // 하루 20분

function addItem(id, n = 1) {
  if (!id) return; for (let i = 0; i < 36 && n; i++) { const s = inv[i]; if (s && s.id === id && s.n < 64) { const k = Math.min(n, 64 - s.n); s.n += k; n -= k; } }
  for (let i = 0; i < 36 && n; i++) if (!inv[i]) { const k = Math.min(n, 64); inv[i] = {id, n: k}; n -= k; }
  renderHotbar();
}

/* ── 청크 관리 ── */
const meshes = new Map();
function chunkKey(cx, cz) { return cx + ',' + cz; }
function updateChunks(budgetMs) {
  const t0 = performance.now(), pcx = Math.floor(P.pos.x / CS), pcz = Math.floor(P.pos.z / CS), R = OPT.dist;
  // 생성할 청크 (가까운 순)
  const need = [];
  for (let dz = -R - 1; dz <= R + 1; dz++) for (let dx = -R - 1; dx <= R + 1; dx++) { if (dx * dx + dz * dz > (R + 1.5) * (R + 1.5)) continue; const k = chunkKey(pcx + dx, pcz + dz); if (!world.chunks.has(k)) need.push([dx * dx + dz * dz, pcx + dx, pcz + dz]); }
  need.sort((a, b) => a[0] - b[0]);
  for (const [, cx, cz] of need) { world.generate(cx, cz); if (performance.now() - t0 > budgetMs * .5) break; }
  // 메시 (이웃이 모두 있는 청크만)
  const todo = [];
  for (const c of world.chunks.values()) { const dx = c.cx - pcx, dz = c.cz - pcz; if (dx * dx + dz * dz > (R + .5) * (R + .5)) continue; if (!c.dirty) continue;
    if (!world.chunks.has(chunkKey(c.cx + 1, c.cz)) || !world.chunks.has(chunkKey(c.cx - 1, c.cz)) || !world.chunks.has(chunkKey(c.cx, c.cz + 1)) || !world.chunks.has(chunkKey(c.cx, c.cz - 1))) continue;
    todo.push([dx * dx + dz * dz, c]); }
  todo.sort((a, b) => a[0] - b[0]);
  for (const [, c] of todo) { remesh(c); if (performance.now() - t0 > budgetMs) break; }
  // 멀어진 청크 버리기
  for (const [k, c] of world.chunks) { const dx = c.cx - pcx, dz = c.cz - pcz; if (dx * dx + dz * dz > (R + 3.5) * (R + 3.5)) { dropMesh(k); world.chunks.delete(k); } }
}
function remesh(c) { const k = chunkKey(c.cx, c.cz); dropMesh(k); const m = buildMesh(world, c); if (m.solid) scene.add(m.solid); if (m.water) scene.add(m.water); meshes.set(k, m); c.dirty = false; }
function dropMesh(k) { const m = meshes.get(k); if (!m) return; for (const me of [m.solid, m.water]) if (me) { scene.remove(me); me.geometry.dispose(); } meshes.delete(k); }

/* ── 물리 ── */
function solidAt(x, y, z) { return isSolid(world.get(Math.floor(x), Math.floor(y), Math.floor(z))); }
function boxHits(p) { for (let y = Math.floor(p.y); y <= Math.floor(p.y + PH - 1e-4); y++) for (let z = Math.floor(p.z - HW); z <= Math.floor(p.z + HW - 1e-4); z++) for (let x = Math.floor(p.x - HW); x <= Math.floor(p.x + HW - 1e-4); x++) if (isSolid(world.get(x, y, z))) return [x, y, z]; return null; }
function moveAxis(ax, d) {
  if (!d) return false; const p = P.pos; p[ax] += d; const h = boxHits(p); if (!h) return false;
  if (ax === 'y') p.y = d > 0 ? h[1] - PH - 1e-4 : h[1] + 1; else { const c = ax === 'x' ? h[0] : h[2]; p[ax] = d > 0 ? c - HW - 1e-4 : c + 1 + HW + 1e-4; }
  return true;
}
const keys = {}; const touchMove = {x: 0, y: 0}; let touchJump = false;
function physics(dt) {
  const p = P.pos, v = P.vel;
  const feet = world.get(Math.floor(p.x), Math.floor(p.y + .4), Math.floor(p.z)); const wasWater = P.inWater; P.inWater = isLiquid(feet);
  if (P.inWater && !wasWater && v.y < -4) AU.splash();
  if (world.get(Math.floor(p.x), Math.floor(p.y + .2), Math.floor(p.z)) === 11) hurtFlash = .6;
  // 입력
  let fx = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + touchMove.x, fz = (keys.KeyS ? 1 : 0) - (keys.KeyW ? 1 : 0) + touchMove.y;
  const fl = Math.hypot(fx, fz); if (fl > 1) { fx /= fl; fz /= fl; }
  P.sneak = !!(keys.ShiftLeft || keys.ShiftRight || sneakToggle) && !P.fly;
  const sprint = (keys.ControlLeft || P.sprint || (TOUCH && Math.hypot(touchMove.x, touchMove.y) > .95)) && fz < 0 && !P.sneak;
  const speed = P.fly ? (sprint ? 16 : 9) : P.inWater ? 2.4 : P.sneak ? 1.4 : sprint ? 5.8 : 4.3;
  const sy = Math.sin(P.yaw), cy = Math.cos(P.yaw);
  const wx = (fx * cy + fz * sy) * speed, wz = (-fx * sy + fz * cy) * speed;
  const acc = P.onGround || P.fly || P.inWater ? 14 : 3; v.x += (wx - v.x) * Math.min(1, acc * dt); v.z += (wz - v.z) * Math.min(1, acc * dt);
  const jump = keys.Space || touchJump;
  if (P.fly) { const up = (jump ? 1 : 0) - ((keys.ShiftLeft || sneakToggle) ? 1 : 0); v.y += (up * 9 - v.y) * Math.min(1, 10 * dt); }
  else if (P.inWater) { v.y -= 9 * dt; v.y *= Math.pow(.25, dt); if (jump) v.y = Math.min(v.y + 22 * dt, 3.2); }
  else { v.y -= 30 * dt; if (v.y < -55) v.y = -55; if (jump && P.onGround) { v.y = 8.9; P.onGround = false; } }
  // 이동 (웅크리면 가장자리에서 멈춤)
  const ox = p.x, oz = p.z;
  moveAxis('x', v.x * dt) && (v.x = 0);
  if (P.sneak && P.onGround && !solidAt(p.x - HW + .05, p.y - .1, p.z - HW + .05) && !solidAt(p.x + HW - .05, p.y - .1, p.z - HW + .05) && !solidAt(p.x - HW + .05, p.y - .1, p.z + HW - .05) && !solidAt(p.x + HW - .05, p.y - .1, p.z + HW - .05)) { p.x = ox; v.x = 0; }
  moveAxis('z', v.z * dt) && (v.z = 0);
  if (P.sneak && P.onGround && !solidAt(p.x - HW + .05, p.y - .1, p.z - HW + .05) && !solidAt(p.x + HW - .05, p.y - .1, p.z - HW + .05) && !solidAt(p.x - HW + .05, p.y - .1, p.z + HW - .05) && !solidAt(p.x + HW - .05, p.y - .1, p.z + HW - .05)) { p.z = oz; v.z = 0; }
  const vy = v.y; const hitY = moveAxis('y', v.y * dt); if (hitY) { P.onGround = vy < 0; v.y = 0; } else P.onGround = false;
  if (P.onGround && P.fly) P.fly = false;
  // 걸음 소리
  if (P.onGround && Math.hypot(v.x, v.z) > 1) { P.stepT -= dt * Math.hypot(v.x, v.z); if (P.stepT <= 0) { P.stepT = 2.2; AU.step(world.get(Math.floor(p.x), Math.floor(p.y - .1), Math.floor(p.z))); } }
  if (p.y < -20) { p.y = CH; v.set(0, 0, 0); }
}

/* ── 조준(광선) ── */
function raycast(maxD) {
  const o = camera.getWorldPosition(new THREE.Vector3()), d = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
  let x = Math.floor(o.x), y = Math.floor(o.y), z = Math.floor(o.z); const sx = Math.sign(d.x), sy = Math.sign(d.y), sz = Math.sign(d.z);
  const tdx = Math.abs(1 / d.x), tdy = Math.abs(1 / d.y), tdz = Math.abs(1 / d.z);
  let tx = (sx > 0 ? x + 1 - o.x : o.x - x) * tdx, ty = (sy > 0 ? y + 1 - o.y : o.y - y) * tdy, tz = (sz > 0 ? z + 1 - o.z : o.z - z) * tdz; let n = [0, 0, 0], t = 0;
  while (t <= maxD) {
    const id = world.get(x, y, z); if (id && !isLiquid(id)) return {x, y, z, n, id};
    if (tx < ty && tx < tz) { x += sx; t = tx; tx += tdx; n = [-sx, 0, 0]; } else if (ty < tz) { y += sy; t = ty; ty += tdy; n = [0, -sy, 0]; } else { z += sz; t = tz; tz += tdz; n = [0, 0, -sz]; }
  }
  return null;
}

/* ── 캐기·놓기 ── */
let target = null, breaking = null, breakHold = false, useCool = 0, hurtFlash = 0, swing = 0;
const parts = []; const partGeo = new THREE.BoxGeometry(.12, .12, .12);
function burst(x, y, z, id) { const c = blockColor(id); for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(partGeo, new THREE.MeshBasicMaterial({color: c.clone().multiplyScalar(.7 + Math.random() * .5)})); m.position.set(x + .5 + (Math.random() - .5) * .6, y + .5 + (Math.random() - .5) * .6, z + .5 + (Math.random() - .5) * .6); scene.add(m); parts.push({m, v: new THREE.Vector3((Math.random() - .5) * 4, Math.random() * 4, (Math.random() - .5) * 4), t: .6 + Math.random() * .4}); } }
function breakTime(id) { const h = BLOCKS[id].h; if (mode === 'creative') return h === Infinity ? Infinity : 0; return h === Infinity ? Infinity : h * 1.5; }
function doBreak(t) {
  const id = world.get(t.x, t.y, t.z); if (!id || BLOCKS[id].h === Infinity) return;
  world.set(t.x, t.y, t.z, 0); burst(t.x, t.y, t.z, id); AU.brk(id); swing = 1;
  const above = world.get(t.x, t.y + 1, t.z); if (above && BLOCKS[above].kind === 'plant') { world.set(t.x, t.y + 1, t.z, 0); if (mode === 'survival' && BLOCKS[above].drop) addItem(BLOCKS[above].drop); }
  // 물이 옆에 있으면 흘러 들어오기 (간단)
  for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0]]) { const n = world.get(t.x + dx, t.y + dy, t.z + dz); if (isLiquid(n)) { flowQ.push([t.x, t.y, t.z, n, 4]); break; } }
  if (mode === 'survival') addItem(BLOCKS[id].drop); markSave();
}
const flowQ = []; let flowT = 0;
function flow(dt) { flowT -= dt; if (flowT > 0 || !flowQ.length) return; flowT = .35; const n = flowQ.splice(0, 24);
  for (const [x, y, z, id, life] of n) { if (world.get(x, y, z)) continue; world.set(x, y, z, id); if (life <= 0) continue; if (!world.get(x, y - 1, z)) flowQ.push([x, y - 1, z, id, life]); else for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!world.get(x + dx, y, z + dz) && world.get(x + dx, y - 1, z + dz)) flowQ.push([x + dx, y, z + dz, id, life - 1]); } }
function doPlace(t) {
  const it = inv[sel]; if (!it) return; const id = it.id, b = BLOCKS[id];
  const x = t.x + t.n[0], y = t.y + t.n[1], z = t.z + t.n[2];
  const cur = world.get(x, y, z); if (cur && !isLiquid(cur)) return;
  if (b.kind === 'plant' && !isSolid(world.get(x, y - 1, z))) return;
  if (isSolid(id)) { const p = P.pos; if (x + 1 > p.x - HW && x < p.x + HW && z + 1 > p.z - HW && z < p.z + HW && y + 1 > p.y && y < p.y + PH) return; }
  world.set(x, y, z, id); AU.place(); swing = 1;
  if (mode === 'survival') { it.n--; if (it.n <= 0) inv[sel] = null; renderHotbar(); }
  if (isLiquid(id)) flowQ.push([x, y - 1, z, id, 4]);
  markSave();
}

/* ── 단축칸·가방 UI ── */
function renderHotbar() {
  const hb = $('#hotbar'); hb.innerHTML = '';
  for (let i = 0; i < 9; i++) { const s = inv[i], d = document.createElement('button'); d.className = 'hs' + (i === sel ? ' on' : ''); d.dataset.i = i; d.innerHTML = s ? `<img src="${blockIcon(s.id)}" alt="">${mode === 'survival' && s.n > 1 ? `<b>${s.n}</b>` : ''}` : ''; hb.appendChild(d); }
  const s = inv[sel]; $('#selName').textContent = s ? BLOCKS[s.id].name : ''; $('#selName').classList.remove('show'); void $('#selName').offsetWidth; if (s) $('#selName').classList.add('show');
  updateHand();
}
function selectSlot(i) { sel = (i + 9) % 9; renderHotbar(); }
$('#hotbar').addEventListener('pointerdown', e => { const b = e.target.closest('.hs'); if (!b) return; e.stopPropagation(); selectSlot(+b.dataset.i); });
function openBag() {
  state = 'bag'; document.exitPointerLock && document.exitPointerLock(); $('#bag').classList.remove('hidden');
  const g = $('#bagGrid'); g.innerHTML = '';
  if (mode === 'creative') { $('#bagTitle').textContent = '블록 고르기 (누르면 선택한 단축칸에 들어가요)'; for (const id of PALETTE) { const d = document.createElement('button'); d.className = 'bs'; d.title = BLOCKS[id].name; d.innerHTML = `<img src="${blockIcon(id)}" alt=""><span>${BLOCKS[id].name}</span>`; d.onclick = () => { inv[sel] = {id, n: 64}; renderHotbar(); showFact(id); }; g.appendChild(d); } }
  else { $('#bagTitle').textContent = '가방 (누르면 선택한 단축칸과 바꿔요)'; for (let i = 9; i < 36; i++) { const s = inv[i], d = document.createElement('button'); d.className = 'bs'; d.innerHTML = s ? `<img src="${blockIcon(s.id)}" alt=""><span>${BLOCKS[s.id].name}</span><b>${s.n}</b>` : ''; d.onclick = () => { const t = inv[sel]; inv[sel] = inv[i]; inv[i] = t; renderHotbar(); openBag(); if (inv[sel]) showFact(inv[sel].id); }; g.appendChild(d); } }
}
function closeBag() { $('#bag').classList.add('hidden'); state = 'play'; lockPointer(); }
function showFact(id) { $('#fact').innerHTML = `<b>${BLOCKS[id].name}</b> — ${BLOCKS[id].fact}`; }

/* ── 조작 ── */
let sneakToggle = false, lastSpace = 0;
const cvs = $('#cv');
function lockPointer() { if (!TOUCH && state === 'play' && cvs.requestPointerLock) { try { const r = cvs.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (e) {} } }
document.addEventListener('pointerlockchange', () => { if (!TOUCH && !document.pointerLockElement && state === 'play') pause(); });
addEventListener('keydown', e => {
  if (state === 'title') return;
  if (e.code === 'KeyE' && (state === 'play' || state === 'bag')) { e.preventDefault(); state === 'bag' ? closeBag() : openBag(); return; }
  if (state === 'bag' && e.code === 'Escape') { closeBag(); return; }
  if (state !== 'play') return;
  keys[e.code] = true;
  if (e.code.startsWith('Digit')) { const n = +e.code.slice(5); if (n >= 1 && n <= 9) selectSlot(n - 1); }
  if (e.code === 'Space') { e.preventDefault(); const now = performance.now(); if (mode === 'creative' && now - lastSpace < 300 && !e.repeat) P.fly = !P.fly; if (!e.repeat) lastSpace = now; }
  if (e.code === 'KeyW' && !e.repeat) { const now = performance.now(); if (now - (P.lastW || 0) < 280) P.sprint = true; P.lastW = now; }
  if (e.code === 'F3') { e.preventDefault(); OPT.debug = !OPT.debug; saveOpt(); }
  if (e.code === 'KeyQ' && mode === 'survival' && inv[sel]) { inv[sel].n--; if (inv[sel].n <= 0) inv[sel] = null; renderHotbar(); }
});
addEventListener('keyup', e => { keys[e.code] = false; if (e.code === 'KeyW') P.sprint = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
addEventListener('mousemove', e => { if (state !== 'play' || !document.pointerLockElement) return; P.yaw -= e.movementX * .0024 * OPT.sens; P.pitch = clamp(P.pitch - e.movementY * .0024 * OPT.sens, -1.55, 1.55); });
cvs.addEventListener('mousedown', e => { if (TOUCH) return; if (state !== 'play') return; if (!document.pointerLockElement) { lockPointer(); return; } AU.init(); if (e.button === 0) breakHold = true; else if (e.button === 2) { useHold = true; useCool = 0; } });
addEventListener('mouseup', e => { if (e.button === 0) breakHold = false; if (e.button === 2) useHold = false; });
cvs.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('wheel', e => { if (state === 'play') selectSlot(sel + (e.deltaY > 0 ? 1 : -1)); }, {passive: true});
let useHold = false;

// 터치: 왼쪽 조이스틱 · 오른쪽 시점 + 탭(놓기)/꾹(캐기)
const touches = new Map(); const joy = $('#joy'), knob = $('#knob');
function onTouchStart(e) {
  if (state !== 'play') return; AU.init();
  for (const t of e.changedTouches) {
    if (t.target.closest && t.target.closest('.tb,#hotbar')) continue;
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
    if (performance.now() - s.t0 < 280 && s.moved < 18 && target) doPlace(target);
  }
}
cvs.addEventListener('touchstart', onTouchStart, {passive: false}); cvs.addEventListener('touchmove', onTouchMove, {passive: false}); cvs.addEventListener('touchend', onTouchEnd); cvs.addEventListener('touchcancel', onTouchEnd);
function touchBreaking() { for (const [k, s] of touches) if (k !== 'joy' && performance.now() - s.t0 > 300 && s.moved < 40) return true; return false; }
const tbtn = (id, down, up) => { const b = $(id); b.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); AU.init(); down(); b.classList.add('on'); }, {passive: false}); b.addEventListener('touchend', e => { e.preventDefault(); up && up(); b.classList.remove('on'); }); };
tbtn('#tJump', () => { touchJump = true; const now = performance.now(); if (mode === 'creative' && now - lastSpace < 300) P.fly = !P.fly; lastSpace = now; }, () => { touchJump = false; });
tbtn('#tSneak', () => { sneakToggle = !sneakToggle; $('#tSneak').classList.toggle('lock', sneakToggle); });
tbtn('#tBreak', () => { breakHold = true; }, () => { breakHold = false; });
tbtn('#tBag', () => openBag());
tbtn('#tPause', () => pause());

/* ── 메뉴 ── */
function pause() { if (state !== 'play') return; state = 'pause'; breakHold = false; for (const k in keys) keys[k] = false; $('#pause').classList.remove('hidden'); saveWorld(); }
function resume() { $('#pause').classList.add('hidden'); state = 'play'; lockPointer(); }
$('#resumeBtn').onclick = resume;
$('#saveQuit').onclick = () => { saveWorld(); location.reload(); };
$('#bagClose').onclick = closeBag;
$('#distR').oninput = e => { OPT.dist = +e.target.value; $('#distV').textContent = OPT.dist; saveOpt(); updateFog(); };
$('#sensR').oninput = e => { OPT.sens = +e.target.value; saveOpt(); };
$('#sndBtn').onclick = () => { OPT.sound = OPT.sound ? 0 : 1; saveOpt(); $('#sndBtn').textContent = OPT.sound ? '소리 켜짐' : '소리 꺼짐'; };
$('#modeBtn').onclick = () => { mode = mode === 'creative' ? 'survival' : 'creative'; P.fly = false; $('#modeBtn').textContent = mode === 'creative' ? '창작 모드 (바꾸기)' : '탐험 모드 (바꾸기)'; renderHotbar(); toast(mode === 'creative' ? '창작 모드: 블록이 무한, 스페이스 두 번으로 날기' : '탐험 모드: 캔 블록을 모아서 놓아요'); };
$('#distR').value = OPT.dist; $('#distV').textContent = OPT.dist; $('#sensR').value = OPT.sens; $('#sndBtn').textContent = OPT.sound ? '소리 켜짐' : '소리 꺼짐';
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('show'); clearTimeout(e._t); e._t = setTimeout(() => e.classList.remove('show'), 2400); }
function updateFog() { const far = OPT.dist * CS; material.uniforms.uFogNear.value = waterMat.uniforms.uFogNear.value = far * .55; material.uniforms.uFogFar.value = waterMat.uniforms.uFogFar.value = far * .95; camera.far = far + 60; camera.updateProjectionMatrix(); }

/* ── 저장 ── */
let saveDirty = false, saveT = 0;
function markSave() { saveDirty = true; }
function saveWorld() {
  if (!world) return;
  const data = {v: 1, name: worldName, seed: world.seed, mode, time, diffs: world.diffs, inv, sel, p: [P.pos.x, P.pos.y, P.pos.z, P.yaw, P.pitch], at: Date.now()};
  try { localStorage.setItem(SLOT_KEY(slot), JSON.stringify(data)); saveDirty = false; } catch (e) { toast('저장 공간이 부족해요. 다른 세계를 지워 주세요.'); }
}
addEventListener('pagehide', () => { if (world) saveWorld(); });
addEventListener('visibilitychange', () => { if (document.hidden && world) { saveWorld(); if (state === 'play') pause(); } });

/* ── 시작 ── */
function findSpawn() {
  for (let r = 0; r < 60; r++) for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, x = Math.round(Math.cos(a) * r * 24), z = Math.round(Math.sin(a) * r * 24); const b = world.biomeAt(x, z); if (b !== 4 && world.heightAt(x, z) > SEA + 1) return [x + .5, z + .5]; }
  return [.5, .5];
}
function startWorld(n, fresh, opts) {
  slot = n; const d = fresh ? null : loadSlot(n);
  const seed = d ? d.seed : (opts.seed || Math.floor(Math.random() * 1e9));
  world = new World(seed, d ? d.diffs : {}); mode = d ? d.mode : opts.mode; worldName = d ? d.name : opts.name; time = d ? d.time : .3;
  for (let i = 0; i < 36; i++) inv[i] = d && d.inv ? d.inv[i] : null; sel = d ? d.sel || 0 : 0;
  if (mode === 'creative' && !d) [1, 13, 12, 23, 22, 3, 7, 24, 14].forEach((id, i) => inv[i] = {id, n: 64});
  if (d) { P.pos.set(d.p[0], d.p[1], d.p[2]); P.yaw = d.p[3]; P.pitch = d.p[4]; }
  else { const [x, z] = findSpawn(); P.pos.set(x, 0, z); P.yaw = 0; P.pitch = -.1; }
  // 주변 청크 바로 만들기
  const pcx = Math.floor(P.pos.x / CS), pcz = Math.floor(P.pos.z / CS); for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) world.generate(pcx + dx, pcz + dz);
  if (!d) { P.pos.y = world.surface(Math.floor(P.pos.x), Math.floor(P.pos.z)) + 1.01; }
  P.vel.set(0, 0, 0);
  $('#title').classList.add('hidden'); $('#hud').classList.remove('hidden'); if (TOUCH) $('#touchUI').classList.remove('hidden');
  $('#modeBtn').textContent = mode === 'creative' ? '창작 모드 (바꾸기)' : '탐험 모드 (바꾸기)';
  state = 'play'; updateFog(); renderHotbar(); lockPointer(); AU.init();
  toast(fresh ? (mode === 'creative' ? '창작 모드 — 스페이스 두 번: 날기 · E: 블록 고르기' : '탐험 모드 — 블록을 캐서 모으고 놓아 보세요') : `${worldName} — 이어서 시작`);
}
function renderSlots() {
  const L = $('#slots'); L.innerHTML = '';
  for (let n = 0; n < 3; n++) { const d = loadSlot(n), el = document.createElement('div'); el.className = 'slot';
    el.innerHTML = d ? `<div class="sn"><b>${d.name}</b><small>${d.mode === 'creative' ? '창작' : '탐험'} · ${new Date(d.at).toLocaleString('ko-KR', {month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit'})}</small></div><button class="btn big" data-go="${n}">이어하기</button><button class="btn sm" data-del="${n}">지우기</button>`
      : `<div class="sn"><b>빈 세계 ${n + 1}</b><small>새로 만들 수 있어요</small></div><button class="btn big" data-new="${n}">새 세계</button>`;
    L.appendChild(el); }
}
$('#slots').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.go) startWorld(+b.dataset.go, false);
  else if (b.dataset.del) { if (confirm('이 세계를 지울까요? 되돌릴 수 없어요.')) { localStorage.removeItem(SLOT_KEY(+b.dataset.del)); renderSlots(); } }
  else if (b.dataset.new) { $('#newBox').classList.remove('hidden'); $('#newBox').dataset.n = b.dataset.new; $('#wName').value = '나의 바이옴 ' + (+b.dataset.new + 1); }
});
document.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { document.querySelectorAll('[data-mode]').forEach(x => x.classList.toggle('on', x === b)); });
$('#createBtn').onclick = () => { const n = +$('#newBox').dataset.n, s = $('#wSeed').value.trim(); let seed = 0; if (s) { seed = /^\d+$/.test(s) ? +s : [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7); } $('#newBox').classList.add('hidden'); startWorld(n, true, {seed: seed || 0, mode: document.querySelector('[data-mode].on').dataset.mode, name: $('#wName').value.trim() || '나의 바이옴'}); };
$('#newCancel').onclick = () => $('#newBox').classList.add('hidden');
$('#hubBtn').onclick = () => { location.href = '../index.html'; };
renderSlots();

/* ── 루프 ── */
const skyDay = new THREE.Color('#ffc9d8'), skyNight = new THREE.Color('#140a24'), skyDusk = new THREE.Color('#ff8a6a'), skyCol = new THREE.Color();
let last = performance.now(), fpsT = 0, fpsN = 0, fps = 0;
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now;
  fpsN++; fpsT += dt; if (fpsT > .5) { fps = Math.round(fpsN / fpsT); fpsN = 0; fpsT = 0; }
  if (!world) { renderer.setClearColor('#2a1430'); renderer.render(scene, camera); return; }
  if (state === 'play' || state === 'bag') {
    time = (time + dt / DAY) % 1;
    physics(dt); flow(dt);
    // 조준
    target = raycast(mode === 'creative' ? 7 : 5);
    if (target) { hl.visible = true; hl.position.set(target.x + .5, target.y + .5, target.z + .5); } else hl.visible = false;
    const wantBreak = state === 'play' && (breakHold || touchBreaking()) && target;
    if (wantBreak) {
      const key = target.x + ',' + target.y + ',' + target.z;
      if (!breaking || breaking.key !== key) breaking = {key, t: 0, snd: 0};
      const bt = breakTime(target.id); breaking.t += dt; breaking.snd -= dt; if (breaking.snd <= 0) { breaking.snd = .22; AU.dig(target.id); swing = 1; }
      if (bt !== Infinity && breaking.t >= bt) { doBreak(target); breaking = mode === 'creative' ? {key: 'cool', t: 0, snd: 0} : null; if (mode === 'creative') { breakHold = TOUCH ? breakHold : breakHold; useCool = .2; } }
      if (breaking && bt > 0 && bt !== Infinity) { crack.visible = true; crack.position.copy(hl.position); setCrack2(Math.min(5, Math.floor(breaking.t / bt * 6))); } else crack.visible = false;
      if (mode === 'creative' && breaking && breaking.key === 'cool') { useCool -= dt; }
    } else { breaking = null; crack.visible = false; }
    if (useHold && target) { useCool -= dt; if (useCool <= 0) { doPlace(target); useCool = .22; } }
  }
  // 카메라
  const eye = P.sneak ? EYE - .15 : EYE; camera.position.set(P.pos.x, P.pos.y + eye, P.pos.z); camera.rotation.set(P.pitch, P.yaw, 0, 'YXZ');
  // 손 흔들기
  swing = Math.max(0, swing - dt * 4); const bob = P.onGround ? Math.sin(now / 120) * Math.min(1, Math.hypot(P.vel.x, P.vel.z) / 4) * .02 : 0;
  hand.position.set(.42, -.38 + bob - Math.sin(swing * Math.PI) * .12, -.62 + Math.sin(swing * Math.PI) * .1); hand.rotation.x = -Math.sin(swing * Math.PI) * .6;
  // 하늘·낮밤
  const sunA = time * Math.PI * 2, sunH = Math.sin(sunA); const day = clamp(sunH * 2.2 + .5, 0, 1);
  skyCol.copy(skyNight).lerp(skyDay, day); const dusk = Math.max(0, 1 - Math.abs(sunH) * 4) * .55; skyCol.lerp(skyDusk, dusk);
  const under = P.inWater && isLiquid(world.get(Math.floor(camera.position.x), Math.floor(camera.position.y), Math.floor(camera.position.z)));
  const fogC = under ? new THREE.Color('#1f5f8a') : skyCol; renderer.setClearColor(fogC);
  material.uniforms.uDay.value = waterMat.uniforms.uDay.value = .12 + day * .88; material.uniforms.uFog.value.copy(fogC); waterMat.uniforms.uFog.value.copy(fogC);
  if (under) { material.uniforms.uFogNear.value = 2; material.uniforms.uFogFar.value = 22; } else updateFogIfNeeded();
  sunM.position.set(camera.position.x + Math.cos(sunA) * 250, camera.position.y + Math.sin(sunA) * 250, camera.position.z); sunM.lookAt(camera.position);
  moonM.position.set(camera.position.x - Math.cos(sunA) * 250, camera.position.y - Math.sin(sunA) * 250, camera.position.z); moonM.lookAt(camera.position);
  clouds.position.set(Math.floor(camera.position.x / 150) * 150, 118, Math.floor(camera.position.z / 150) * 150); cloudTex.offset.x = (now / 1000 * .002) % 1; clouds.material.opacity = .2 + day * .55;
  // 조각
  for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.t -= dt; p.v.y -= 15 * dt; p.m.position.addScaledVector(p.v, dt); if (p.t <= 0) { scene.remove(p.m); p.m.material.dispose(); parts.splice(i, 1); } }
  updateChunks(state === 'play' ? (DEV.type === 'pc' ? 8 : 6) : 4);
  // 화면 표시
  hurtFlash = Math.max(0, hurtFlash - dt); $('#hurt').style.opacity = hurtFlash;
  if (OPT.debug || DEV.type === 'pc') { const bi = BIOMES[world.biomeAt(Math.floor(P.pos.x), Math.floor(P.pos.z))]; $('#info').textContent = `${bi.name} · X ${Math.floor(P.pos.x)} Y ${Math.floor(P.pos.y)} Z ${Math.floor(P.pos.z)}${OPT.debug ? ` · ${fps}fps · 청크 ${meshes.size}` : ''}`; }
  else $('#info').textContent = BIOMES[world.biomeAt(Math.floor(P.pos.x), Math.floor(P.pos.z))].name;
  $('#clock').textContent = day > .5 ? '☀️' : '🌙';
  if (saveDirty) { saveT += dt; if (saveT > 20) { saveT = 0; saveWorld(); } }
  renderer.render(scene, camera);
}
let fogFixed = false; function updateFogIfNeeded() { const far = OPT.dist * CS; if (material.uniforms.uFogFar.value !== far * .95) updateFog(); }
requestAnimationFrame(frame);
window.__bw = {get world() { return world; }, P, inv, get state() { return state; }, startWorld, raycast: () => raycast(6), doBreak, doPlace, get target() { return target; }, keys, meshes};
