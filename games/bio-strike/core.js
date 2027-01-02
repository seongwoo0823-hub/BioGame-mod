/* 바이오 스트라이크 핵심 1: 화면 · 입력 */
'use strict';
function canvasTex(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; }

/* ===================== 화면 ===================== */
const G = { time: 0, mode: 'menu', state: 'menu', W: null, nav: null, monsters: [], dying: [], eprojs: [], pprojs: [], pickups: [], clouds: [], player: null, arena: null, story: null, surv: null, shake: 0, hadLock: false, chatOpen: false, menuProps: [], frozen: false, vm: null, cam: null, loadN: 0 };
let renderer, scene, cam, vmScene, vmCam, sun, hemi, clock, rainObj = null, flashLight, vmSun, vmHemi, vmFlash, skyDome;
const MAPOLD = { seoul: 'lab', plant: 'bench', ruin: 'necro', ward: 'lung', rail: 'vessel' }; // 새 전장이 아직 없을 때 대신 쓸 옛 전장
function initRenderer() {
  renderer = new THREE.WebGLRenderer({ canvas: $('#gl'), antialias: SET.q === 'low', powerPreference: 'high-performance' }); renderer.autoClear = false; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.CustomToneMapping; POST.init(renderer);
  scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(SET.fov, innerWidth / innerHeight, .1, 700); cam.rotation.order = 'YXZ'; G.cam = cam;
  // 1인칭 장면은 카메라 자리에 통째로 놓음 → 총과 팔도 전장의 빛(탐침·반사·해)을 그대로 받음
  vmScene = new THREE.Scene(); vmScene.matrixAutoUpdate = false; vmCam = new THREE.PerspectiveCamera(56, innerWidth / innerHeight, .01, 10); vmCam.matrixAutoUpdate = false; vmCam.matrixWorldAutoUpdate = false;
  vmScene.add(vmHemi = new THREE.HemisphereLight('#ffffff', '#8a86a0', 1.6)); vmSun = new THREE.DirectionalLight('#ffffff', 1); vmScene.add(vmSun, vmSun.target); vmFlash = new THREE.PointLight('#ffc98a', 0, 3, 2); vmScene.add(vmFlash);
  hemi = new THREE.HemisphereLight('#ffffff', '#666666', 2); scene.add(hemi); sun = new THREE.DirectionalLight('#ffffff', 2); sun.castShadow = true; const c = sun.shadow.camera; c.left = c.bottom = -22; c.right = c.top = 22; c.near = 1; c.far = 130; sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; sun.shadow.radius = 2.2; scene.add(sun, sun.target);
  flashLight = new THREE.PointLight('#ffd27a', 0, 9, 2); scene.add(flashLight); skyDome = GFX.makeSkyDome(); skyDome.visible = false; scene.add(skyDome);
  clock = { t: performance.now(), getDelta() { const n = performance.now(), d = (n - this.t) / 1000; this.t = n; return d; } }; applyQuality(); addEventListener('resize', onResize); onResize();
  let lq = SET.q; addEventListener('bs-settings', () => { if (SET.q !== lq) { lq = SET.q; applyQuality(); } });
}
/* 자동 화질: 최근 화면 시간의 가운데 값을 보고 해상도를 조금씩 바꿈 */
const RES = { k: 1, t: [], hold: 0, top: 1, off: false, basePR() { const d = devicePixelRatio || 1; return Math.min(d, SET.q === 'high' ? 1.5 : SET.q === 'mid' ? 1.25 : 1); }, set(k) { this.k = clamp(k, .45, 1); renderer.setPixelRatio(this.basePR() * this.k); renderer.setSize(innerWidth, innerHeight, false); this.t.length = 0; this.hold = 1.2; },
  tick(dt, real) { if (this.off) return; if (document.hidden || real > .25) { this.t.length = 0; return; } if (this.hold > 0) { this.hold -= dt; return; } this.t.push(real * 1000); if (this.t.length < 50) return; const s = this.t.sort((a, b) => a - b), m = s[25]; this.t = []; if (m > 21.5 && this.k > .46) { this.top = this.k - .02; this.set(this.k * (m > 34 ? .72 : .86)); this.good = 0; } else if (m < 17.4 && this.k < 1) { this.good = (this.good || 0) + 1; if (this.good > 6 && (this.k * 1.12 < this.top || this.good > 40)) { this.good = 0; this.set(this.k * 1.12); } } } };
function applyQuality() {
  const q = SET.q, on = q !== 'low', ms = q === 'high' ? 2048 : 1024; RES.top = 1; RES.set(1); POST.free(); renderer.shadowMap.enabled = on; sun.castShadow = on;
  if (sun.shadow.mapSize.x !== ms) { sun.shadow.mapSize.set(ms, ms); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } } for (const s of [scene, vmScene]) s.traverse(o => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.needsUpdate = true); }); GFX.quality(); onResize();
}
function onResize() { layoutUi(); if (!renderer) return; renderer.setSize(innerWidth, innerHeight, false); cam.aspect = vmCam.aspect = innerWidth / innerHeight; vmCam.fov = cam.aspect < 1 ? 64 : 48; cam.updateProjectionMatrix(); vmCam.updateProjectionMatrix(); }
/* 전장 열기. 옛 전장은 바로, 새 전장(비동기)은 Promise 가 끝날 때 준비됨 */
function loadWorld(id, seed) {
  if (!MAPBUILD[id]) { const o = MAPOLD[id] || Object.keys(MAPOLD).find(k => MAPOLD[k] === id); id = MAPBUILD[o] ? o : Object.keys(MAPBUILD)[0]; }
  const tok = ++G.loadN; if (G.W) { scene.remove(G.W.group); if (G.W.sky) scene.remove(G.W.sky); try { G.W.dispose(); } catch (e) { console.error(e); } G.W = null; G.nav = null; } if (rainObj) { scene.remove(rainObj); rainObj.geometry.dispose(); rainObj = null; }
  const W = new World(id); let r; try { r = MAPBUILD[id](W, mulberry32(seed || 777)); } catch (e) { console.error(e); blankWorld(W); }
  if (!r || !r.then) { const q = openWorld(W); return q && q.then ? q : Promise.resolve(W); }
  return r.catch(e => { console.error('전장을 만들지 못함', id, e); blankWorld(W); }).then(() => tok === G.loadN ? openWorld(W) : (W.dispose(), G.W)).then(() => seed !== 777 && window.VIEW && VIEW.load ? Promise.race([VIEW.load().catch(e => console.warn('총 모델', e && e.message)), new Promise(f => setTimeout(f, 6000))]) : 0).then(() => G.W);   // 총은 판이 열리기 전에 (길어도 6초)
}
function blankWorld(W) { const m = new THREE.Mesh(new THREE.PlaneGeometry(120, 120).rotateX(-Math.PI / 2), GFX.mat({ color: '#6c6a66', rough: .9 })); m.receiveShadow = true; W.add(m); W.bound && W.bound(12); if (!W.spawns.length) W.spawns = [[0, 20], [0, -20], [20, 0], [-20, 0]]; if (!W.mspawns.length) W.mspawns = [[20, 20], [-20, -20], [20, -20], [-20, 20]]; W.env = W.env || {}; }
function openWorld(W) {
  if (W.mergeStatic) W.mergeStatic(); scene.add(W.group); const env = W.env || (typeof W.light === 'object' ? W.light : null), legacy = !env; G.W = W; G.nav = new Nav(W); G.lightningT = 6; W.env = env;
  // 옛 전장(만화풍)은 하늘·안개 값을 새 방식으로 옮겨 적음
  const L = env || { sun: [30, 62, 22], sunCol: W.sunCol, sunI: W.sunI * .7, fog: [W.fog[0], 1.3 / W.fog[2], 40], exp: 1, wet: 0 }, done = GFX.applyLight(L, 'bio-strike/maps/'); W.L = GFX.light;
  skyDome.visible = !W.sky; if (W.sky) scene.add(W.sky); scene.fog = new THREE.Fog(GFX.light.fog[0], 1, 1000); scene.background = new THREE.Color(GFX.light.fog[0]);
  const h = W.hemi || ['#dfe6ec', '#77716a', .62]; hemi.color.set(h[0]); hemi.groundColor.set(h[1]); hemi.intensity = h[2] * 2.6; W.hemi0 = hemi.intensity; vmHemi.intensity = hemi.intensity * .9; sun.color.set(GFX.light.sunCol); sun.intensity = GFX.light.sunI * Math.PI; _sa.copy(GFX.light.dir).multiplyScalar(70);
  _sq.setFromRotationMatrix(new THREE.Matrix4().lookAt(_sa, new V3(), Math.abs(GFX.light.dir.y) > .98 ? new V3(0, 0, 1) : new V3(0, 1, 0))); _si.copy(_sq).invert();
  const sk = new THREE.Color(GFX.light.skyMid), m = Math.max(sk.r, sk.g, sk.b) || 1; GFX.light.skyCol = [sk.r / m, sk.g / m, sk.b / m];
  const fin = () => { if (G.W !== W) return W; const c = GFX.light.cap || [0, 1.7, 0]; try { scene.environment = vmScene.environment = GFX.capture(renderer, scene, new V3(c[0], c[1] + PHYS.floorAt(W, c[0], c[2], .3, c[1]), c[2]), SET.q === 'low' ? 64 : 128); } catch (e) { console.error(e); } POST.snapExposure(); if (FX.world) FX.world(W); try { if (!legacy) renderer.compile(scene, cam); } catch (e) { console.error(e); } return W; };
  const probes = env && env.probe ? GFX.loadVolume('bio-strike/maps/' + env.probe).catch(e => { console.error(e); GFX.volumeFromBoxes(W.boxes, W.S, Object.assign({}, GFX.light, { sun: GFX.light.dir.toArray() })); }) : (GFX.volumeFromBoxes(W.boxes, W.S, Object.assign({}, GFX.light, { sun: GFX.light.dir.toArray() })), null);
  if (legacy) { fin(); return W; } return Promise.all([done, probes]).then(() => GFX.idle(8000)).then(fin);
}
const _sa = new V3(30, 62, 22), _sq = new THREE.Quaternion(), _si = new THREE.Quaternion(), _fr = new THREE.Frustum(), _fm = new THREE.Matrix4(), _fs = new THREE.Sphere(), _vq = new THREE.Quaternion();
function updateWorldFx(dt) {
  const W = G.W; GFX.tick(dt); if (!W) return; for (const f of W.anim) f(dt, G.time); if (W.sky) W.sky.position.copy(cam.position);
  // 그림자 중심을 그림자 점 단위로 맞춰 걸을 때 떨리지 않게 함
  const m = G.mode === 'menu', fx = cam.position.x - Math.sin(cam.rotation.y) * (m ? 6 : 11), fz = cam.position.z - Math.cos(cam.rotation.y) * (m ? 6 : 11), u = 44 / sun.shadow.mapSize.x; _pv.set(fx, 0, fz).applyQuaternion(_si); _pv.x = Math.round(_pv.x / u) * u; _pv.y = Math.round(_pv.y / u) * u; _pv.applyQuaternion(_sq); sun.target.position.copy(_pv); sun.position.copy(_pv).add(_sa);
  _fm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); _fr.setFromProjectionMatrix(_fm);
  if (W.storm || W.env && W.env.storm) { G.lightningT -= dt; if (G.lightningT < 0) { G.lightningT = rand(9, 22); G.flashT = .35; if (G.mode !== 'menu') setTimeout(() => SFX.play('thunder', .5), 900); } } if (G.flashT > 0) { G.flashT -= dt; const k = G.flashT > .27 || G.flashT > .08 && G.flashT < .18 ? 1 : 0; hemi.intensity = W.hemi0 * (1 + k); POST.P.expo = 1 + k * .55; } else POST.P.expo = 1;
  // 1인칭 장면을 카메라 자리로
  cam.updateMatrixWorld(); vmScene.matrix.copy(cam.matrixWorld); vmScene.matrixWorldNeedsUpdate = true; vmCam.matrixWorld.copy(cam.matrixWorld); vmCam.matrixWorldInverse.copy(cam.matrixWorld).invert(); _vq.setFromRotationMatrix(cam.matrixWorld).invert(); vmSun.position.copy(GFX.light.dir).applyQuaternion(_vq).multiplyScalar(3); vmSun.color.copy(sun.color); vmSun.intensity = sun.intensity;
}
const inView = (p, r) => { _fs.center.copy(p); _fs.radius = r; return _fr.intersectsSphere(_fs); };

/* ---------- 화면 표시 ---------- */
const nums = [], numPool = [];
function dmgNum(p, v, crit) { if (v < .5) return; const el = numPool.pop() || document.createElement('div'); el.className = 'dnum' + (crit ? ' c' : ''); el.textContent = Math.round(v); $('#nums').appendChild(el); nums.push({ el, p: p.clone().add(_u.set(rand(-.3, .3), .3, rand(-.3, .3))), life: .8 }); if (nums.length > 22) { const n = nums.shift(); n.el.remove(); numPool.push(n.el); } }
const _pv = new V3();
function toScreen(p) { _pv.copy(p).project(cam); return _pv.z > 1 ? null : { x: (_pv.x * .5 + .5) * innerWidth, y: (-_pv.y * .5 + .5) * innerHeight }; }
function updateNums(dt) { for (let i = nums.length - 1; i >= 0; i--) { const n = nums[i]; n.life -= dt; n.p.y += dt * 1.2; if (n.life <= 0) { n.el.remove(); numPool.push(n.el); nums.splice(i, 1); continue; } const s = toScreen(n.p); if (!s) { n.el.style.opacity = 0; continue; } n.el.style.transform = `translate(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px) translate(-50%,-50%) scale(${(1 + Math.max(0, n.life - .65) * 4).toFixed(2)})`; n.el.style.opacity = Math.min(1, n.life * 2.5); } }
let hitmT = 0, bannerT = 0, centerT = 0, killpopT = 0, radioT = 0;
function hitmarker(kind) { const h = $('#hitm'); h.className = kind || ''; h.style.opacity = 1; hitmT = .18; SFX.play(kind === 'head' ? 'head' : 'hit'); }
function banner(a, b, cls, dur) { $('#bnA').textContent = a; $('#bnB').textContent = b; const el = $('#banner'); el.className = cls || ''; el.style.opacity = 1; bannerT = dur || 3; }
function centerMsg(big, small, dur) { $('#center').innerHTML = (big ? `<div class="big">${esc(big)}</div>` : '') + (small ? `<div class="small">${esc(small)}</div>` : ''); centerT = dur || 2.5; }
function killpop(txt, sub) { const el = $('#killpop'); el.innerHTML = esc(txt) + (sub ? `<small>${esc(sub)}</small>` : ''); el.style.opacity = 1; killpopT = 1.4; }
function killfeed(a, w, b, mine) { const el = document.createElement('div'); el.className = 'kf' + (mine ? ' me' : ''); el.innerHTML = `<span>${esc(a)}</span><span class="w">${w}</span><span>${esc(b)}</span>`; const kf = $('#killfeed'); kf.prepend(el); while (kf.children.length > 5) kf.lastChild.remove(); setTimeout(() => el.remove(), 6000); }
/* 그림 조각 (assets/bio-strike-pic.webp): 모델을 미리 찍어 둔 얼굴·무기 그림 */
const PICS = ['tcell', 'bcell', 'macro', 'nk', 'dend', 'helix', 'virus', 'corona', 'adeno', 'bacteria', 'phage', 'amoeba', 'staph', 'ministaph', 'prion', 'hpylori', 'tb', 'candida', 'strep', 'boss', 'rifle', 'smg', 'shotgun', 'sniper', 'launcher', 'burner', 'cryo', 'grenade', 'melee'];
function pic(id, cls) { const i = Math.max(0, PICS.indexOf(id === 'gren' ? 'grenade' : id)); return `<i class="pic ${cls || ''}" style="background-position:${(i % 6) * 20}% ${Math.floor(i / 6) * 25}%"></i>`; }
function radio(who, txt, dur) { const n = NPC[who] || NPC.helix; $('#radioPt').innerHTML = pic(n.im); $('#radioPt').style.background = n.col + '88'; $('#radioNm').textContent = n.nm; $('#radioTx').textContent = txt; $('#radio').classList.add('on'); radioT = dur || 6; SFX.play('chat'); }
function toast(t, ms) { const el = $('#toast'); el.textContent = t; el.style.opacity = 1; clearTimeout(toast.t); toast.t = setTimeout(() => el.style.opacity = 0, ms || 2500); }

/* ===================== 입력 ===================== */
const K = {}, MS = { l: false, r: false, dx: 0, dy: 0, lastDx: 0, lastDy: 0 }, TOUCH = { mx: 0, my: 0, fire: false, ads: false, crouch: false };
function bindInput() {
  addEventListener('keydown', e => {
    if (G.chatOpen) { if (e.key === 'Escape') closeChat(false); return; } if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return; const k = e.code, first = !e.repeat; K[k] = true;
    if (G.state === 'dialog' && (k === 'Space' || k === 'Enter')) { e.preventDefault(); advanceDialog(); return; } if (G.state !== 'play') return;
    if (k === 'Tab') { e.preventDefault(); $('#board').classList.remove('hidden'); renderBoard(); } if (k === 'Enter' && G.arena) { e.preventDefault(); openChat(); return; } if (k === 'Space') { e.preventDefault(); if (first && G.player) G.player.jumpQ = .15; } if (!first) return;
    if (k === 'KeyR') startReload(); if (k === 'KeyF') throwGrenade(); if (k === 'KeyV') melee(); if (k === 'KeyI') inspectGun(); if (k === 'KeyE') { if (!useNear()) melee(); } if (k === 'KeyQ') switchWeapon(G.player && G.player.prev); if (/^Digit[1-7]$/.test(k)) switchWeapon(WEAPON_IDS[+k.slice(5) - 1]);
  });
  addEventListener('keyup', e => { K[e.code] = false; if (e.code === 'Tab') $('#board').classList.add('hidden'); }); addEventListener('blur', () => { for (const k in K) K[k] = false; MS.l = MS.r = false; }); const cv = $('#gl');
  cv.addEventListener('mousedown', e => { SFX.init(); if (G.state === 'play' && document.pointerLockElement !== cv) { lockPointer(); return; } if (e.button === 0) MS.l = true; if (e.button === 2) MS.r = true; }); addEventListener('mouseup', e => { if (e.button === 0) MS.l = false; if (e.button === 2) MS.r = false; }); addEventListener('contextmenu', e => { if (G.state === 'play') e.preventDefault(); });
  addEventListener('mousemove', e => { if (document.pointerLockElement === cv && Math.abs(e.movementX) < 500 && Math.abs(e.movementY) < 500) { MS.dx += e.movementX; MS.dy += e.movementY; } });
  addEventListener('wheel', e => { if (G.state !== 'play' || !G.player) return; const ws = G.player.weapons, i = ws.indexOf(G.player.cur); switchWeapon(ws[(i + (e.deltaY > 0 ? 1 : -1) + ws.length) % ws.length]); }, { passive: true });
  document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement === cv) { G.hadLock = true; return; } MS.l = MS.r = false; if (G.state === 'play' && G.hadLock && !G.chatOpen) pauseGame(); });
  $('#chatIn').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') closeChat(true); if (e.key === 'Escape') closeChat(false); }); bindTouch();
}
function lockPointer() { const cv = $('#gl'); try { const r = cv.requestPointerLock && cv.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (e) {} }
function bindTouch() {
  if (!IS_TOUCH) return; const stick = $('#tStick'), knob = stick.querySelector('i'), look = $('#tLook'), zone = $('#tZone'); let sid = null, sx = 0, sy = 0, lid = null, lx = 0, ly = 0, fid = null, fx = 0, fy = 0; const lookK = () => 1.6 * clamp(1100 / Math.max(innerWidth, 400), .9, 2.4);
  zone.addEventListener('touchstart', e => { e.preventDefault(); SFX.init(); if (sid !== null) return; const t = e.changedTouches[0]; sid = t.identifier; sx = t.clientX; sy = t.clientY; const r = stick.getBoundingClientRect(); stick.style.left = (sx - r.width / 2) + 'px'; stick.style.top = (sy - r.height / 2) + 'px'; stick.style.bottom = 'auto'; stick.classList.add('on'); }, { passive: false });
  look.addEventListener('touchstart', e => { e.preventDefault(); SFX.init(); if (lid !== null) return; const t = e.changedTouches[0]; lid = t.identifier; lx = t.clientX; ly = t.clientY; }, { passive: false });
  addEventListener('touchmove', e => { if (!$('#touch').classList.contains('hidden')) e.preventDefault(); for (const t of e.changedTouches) {
    if (t.identifier === sid) { let dx = t.clientX - sx, dy = t.clientY - sy; const m = stick.getBoundingClientRect().width * .36 || 50, L = Math.hypot(dx, dy); if (L > m) { dx *= m / L; dy *= m / L; } knob.style.transform = `translate(${dx}px,${dy}px)`; TOUCH.mx = dx / m; TOUCH.my = dy / m; }
    if (t.identifier === lid) { MS.dx += (t.clientX - lx) * lookK(); MS.dy += (t.clientY - ly) * lookK(); lx = t.clientX; ly = t.clientY; } if (t.identifier === fid) { MS.dx += (t.clientX - fx) * lookK(); MS.dy += (t.clientY - fy) * lookK(); fx = t.clientX; fy = t.clientY; } } }, { passive: false });
  const end = e => { for (const t of e.changedTouches) { if (t.identifier === sid) { sid = null; TOUCH.mx = TOUCH.my = 0; knob.style.transform = ''; stick.classList.remove('on'); stick.style.left = stick.style.top = stick.style.bottom = ''; } if (t.identifier === lid) lid = null; if (t.identifier === fid) { fid = null; TOUCH.fire = false; $('#tFire').classList.remove('on'); } } }; addEventListener('touchend', end); addEventListener('touchcancel', end);
  const keep = { '#tAds': 1, '#tCrouch': 1 }, hold = (id, on, off) => { const b = $(id); b.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); SFX.init(); b.classList.add('on'); on(e); }, { passive: false }); const up = e => { e.preventDefault(); off && off(e); if (!keep[id]) b.classList.remove('on'); }; b.addEventListener('touchend', up, { passive: false }); b.addEventListener('touchcancel', up, { passive: false }); };
  hold('#tFire', e => { const t = e.changedTouches[0]; fid = t.identifier; fx = t.clientX; fy = t.clientY; TOUCH.fire = true; }); hold('#tAds', () => { TOUCH.ads = !TOUCH.ads; $('#tAds').classList.toggle('on', TOUCH.ads); }); hold('#tCrouch', () => { TOUCH.crouch = !TOUCH.crouch; $('#tCrouch').classList.toggle('on', TOUCH.crouch); }); hold('#tJump', () => { K.Space = true; if (G.player) G.player.jumpQ = .15; if (TOUCH.crouch) { TOUCH.crouch = false; $('#tCrouch').classList.remove('on'); } }, () => K.Space = false); hold('#tReload', () => startReload()); hold('#tGren', () => throwGrenade()); hold('#tMelee', () => melee()); hold('#tUse', () => useNear());
  hold('#tSwap', () => { const p = G.player; if (!p) return; const i = p.weapons.indexOf(p.cur); switchWeapon(p.weapons[(i + 1) % p.weapons.length]); TOUCH.ads = false; $('#tAds').classList.remove('on'); }); hold('#tPause', () => pauseGame());
}
function layoutUi() { const s = clamp(Math.min(innerWidth / 1280, innerHeight / 720), .5, 1.25); document.documentElement.style.setProperty('--ui', s.toFixed(3)); document.body.classList.toggle('touch', IS_TOUCH); }
