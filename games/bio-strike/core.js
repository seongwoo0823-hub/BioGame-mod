/* 바이오 스트라이크 핵심 1: 물리 · 길찾기 · 화면 · 효과 · 입력 */
'use strict';
function canvasTex(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; }
const V3 = THREE.Vector3;

const PHYS = {
  // 기둥 모양 캐릭터를 상자들과 충돌 처리. e: {pos(발), vel, r, h, ground}
  move(W, e, dt, step) {
    const B = W.boxes, r = e.r, h = e.h, n = B.length, p = e.pos; step = step == null ? .45 : step; e.hitWall = false;
    for (let ax = 0; ax < 2; ax++) {
      const v = ax ? e.vel.z : e.vel.x; if (!v) continue; if (ax) p.z += v * dt; else p.x += v * dt;
      for (let i = 0; i < n; i++) {
        const b = B[i]; if (p.y >= b.maxy - .001 || p.y + h <= b.miny || p.x + r <= b.minx || p.x - r >= b.maxx || p.z + r <= b.minz || p.z - r >= b.maxz) continue;
        if (b.maxy - p.y <= step && e.ground) { let up = b.maxy; for (let j = 0; j < n; j++) { const c = B[j]; if (c.maxy > up && c.maxy - p.y <= step && p.x + r > c.minx && p.x - r < c.maxx && p.z + r > c.minz && p.z - r < c.maxz) up = c.maxy; } if (!this.blockedAbove(W, e, up)) { p.y = up; continue; } } // 계단 옆면처럼 여러 단에 한꺼번에 닿으면 가장 높은 단으로 오름
        if (ax) p.z = v > 0 ? b.minz - r - .001 : b.maxz + r + .001; else p.x = v > 0 ? b.minx - r - .001 : b.maxx + r + .001; e.hitWall = true;
      }
    }
    const py = p.y; p.y += e.vel.y * dt; let floor = 0, ceil = Infinity;
    for (let i = 0; i < n; i++) { const b = B[i]; if (p.x + r <= b.minx || p.x - r >= b.maxx || p.z + r <= b.minz || p.z - r >= b.maxz) continue; if (py >= b.maxy - .05) { if (b.maxy > floor) floor = b.maxy; } else if (py + h <= b.miny + .05 && b.miny < ceil) ceil = b.miny; }
    const was = e.ground; e.ground = false;
    if (p.y <= floor) { p.y = floor; if (e.vel.y < 0) { e.landV = e.vel.y; e.vel.y = 0; } e.ground = true; } else if (was && e.vel.y <= 0 && p.y - floor < .4) { p.y = floor; e.vel.y = 0; e.ground = true; }
    if (p.y + h > ceil) { p.y = ceil - h; if (e.vel.y > 0) e.vel.y = 0; }
  },
  blockedAbove(W, e, y, h) { const B = W.boxes, p = e.pos, r = e.r; h = h || e.h; for (let i = 0; i < B.length; i++) { const b = B[i]; if (b.miny >= y + h || b.maxy <= y + .01 || p.x + r <= b.minx || p.x - r >= b.maxx || p.z + r <= b.minz || p.z - r >= b.maxz) continue; return true; } return false; },
  floorAt(W, x, z, r, maxY) { let f = 0; for (const b of W.boxes) { if (x + r <= b.minx || x - r >= b.maxx || z + r <= b.minz || z - r >= b.maxz) continue; if (b.maxy <= maxY + .01 && b.maxy > f) f = b.maxy; } return f; },
  // 선이 상자에 닿는 가장 가까운 거리. 바닥(y=0) 포함
  ray(W, o, d, maxT) {
    let best = maxT == null ? Infinity : maxT, nrm = null; const ox = o.x, oy = o.y, oz = o.z, dx = d.x, dy = d.y, dz = d.z; if (dy < 0) { const t = -oy / dy; if (t > 0 && t < best) { best = t; nrm = 1; } }
    const ix = 1 / (dx || 1e-9), iy = 1 / (dy || 1e-9), iz = 1 / (dz || 1e-9), B = W.boxes;
    for (let i = 0, n = B.length; i < n; i++) {
      const b = B[i]; let a = (b.minx - ox) * ix, c = (b.maxx - ox) * ix, t0 = a < c ? a : c, t1 = a < c ? c : a, ax = 0; if (t1 < 0 || t0 > best) continue;
      a = (b.miny - oy) * iy; c = (b.maxy - oy) * iy; let u = a < c ? a : c, w = a < c ? c : a; if (u > t0) { t0 = u; ax = 1; } if (w < t1) t1 = w; if (t0 > t1) continue;
      a = (b.minz - oz) * iz; c = (b.maxz - oz) * iz; u = a < c ? a : c; w = a < c ? c : a; if (u > t0) { t0 = u; ax = 2; } if (w < t1) t1 = w; if (t0 > t1) continue;
      if (t0 > 0 && t0 < best) { best = t0; nrm = ax; }
    }
    PHYS.lastAxis = nrm; return best;
  },
  raySphere(o, d, c, r) { const ox = o.x - c.x, oy = o.y - c.y, oz = o.z - c.z, b = ox * d.x + oy * d.y + oz * d.z, cc = ox * ox + oy * oy + oz * oz - r * r, h = b * b - cc; if (h < 0) return Infinity; const t = -b - Math.sqrt(h); return t > 0 ? t : cc < 0 ? 0 : Infinity; },
  los(W, a, b) { const d = _los.subVectors(b, a), L = d.length(); if (L < .01) return true; d.divideScalar(L); return PHYS.ray(W, a, d, L) >= L - .05; }
};
const _los = new V3();
/* 1m 격자 길찾기. 칸마다 설 수 있는 높이를 최대 3층까지 기억해 계단·옥상·다리 밑을 구분함 */
class Nav {
  constructor(W) { this.W = W; this.S = W.S + 2; this.N = this.S * 2; const n = this.N * this.N; this.lv = new Float32Array(n * 3).fill(-1); this.top = new Float32Array(n * 12); this.cache = new Map(); this.q = new Int32Array(n * 3); this.scan(0, 0, this.N - 1, this.N - 1); }
  scan(x0, z0, x1, z1) {
    const N = this.N, S = this.S, lv = this.lv, all = this.W.boxes, X0 = x0 - S - 1, X1 = x1 - S + 2, Z0 = z0 - S - 1, Z1 = z1 - S + 2, near = all.filter(b => b.maxx > X0 && b.minx < X1 && b.maxz > Z0 && b.minz < Z1), cols = [];
    for (let x = x0; x <= x1; x++) { const wx = x - S + .5, col = near.filter(b => b.maxx > wx - .3 && b.minx < wx + .3); for (let z = z0; z <= z1; z++) { const wz = z - S + .5, i = (z * N + x) * 3; cols.length = 0; for (const b of col) if (b.maxz > wz - .3 && b.minz < wz + .3) cols.push(b); let k = 0; lv[i] = lv[i + 1] = lv[i + 2] = -1; const T = [0]; for (const b of cols) if (b.maxx > wx - .08 && b.minx < wx + .08 && b.maxz > wz - .08 && b.minz < wz + .08 && b.maxy < 9) T.push(b.maxy); T.sort((a, b) => a - b); for (const t of T) { if (k > 2 || k && t - lv[i + k - 1] < .1) continue; let ok = true; for (const b of cols) if (b.maxy > t + .55 && b.miny < t + 1.6) { ok = false; break; } if (ok) lv[i + k++] = t; } } }
    // 옆 칸 사이에 걸치는 상자의 가장 높은 윗면도 기억함 (얇은 난간·울타리·계단 옆면. 방향마다 하나: +x, -x, +z, -z)
    const top = this.top, R = .49; for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { const i = (z * N + x) * 3, wx = x - S + .5, wz = z - S + .5; for (let k = 0; k < 3; k++) { const y = lv[i + k], o = (i + k) * 4; top[o] = top[o + 1] = top[o + 2] = top[o + 3] = 0; if (y < 0) continue; for (const b of near) { const h = b.maxy; if (h <= y + .05 || b.miny >= y + 1.5 || b.minx >= wx + 1 || b.maxx <= wx - 1 || b.minz >= wz + 1 || b.maxz <= wz - 1) continue; if (b.minz < wz + R && b.maxz > wz - R) { if (b.maxx > wx && h > top[o]) top[o] = h; if (b.minx < wx && h > top[o + 1]) top[o + 1] = h; } if (b.minx < wx + R && b.maxx > wx - R) { if (b.maxz > wz && h > top[o + 2]) top[o + 2] = h; if (b.minz < wz && h > top[o + 3]) top[o + 3] = h; } } } }
    this.cache.clear();
  }
  // 두 칸(층 번호 i → j, 방향 s: 0=+x 1=-x 2=+z 3=-z) 사이가 막혔는지: 높은 쪽 바닥을 기준으로 봄
  shut(i, j, s) { const a = this.lv[i], b = this.lv[j], t = a >= b ? this.top[i * 4 + s] : this.top[j * 4 + (s ^ 1)], hi = a >= b ? a : b, lo = a >= b ? b : a; return t > hi + .55 || t > hi + .05 && t > lo + .78; }
  redo(boxes) { const c = v => clamp(Math.floor(v + this.S), 0, this.N - 1); for (const b of boxes) this.scan(c(b.minx - 1.1), c(b.minz - 1.1), c(b.maxx + 1.1), c(b.maxz + 1.1)); }
  node(x, y, z) { const N = this.N, cx = clamp(Math.floor(x + this.S), 0, N - 1), cz = clamp(Math.floor(z + this.S), 0, N - 1); let b = -1, bd = 1e9; for (let r = 0; r < 3 && (b < 0 || bd > 4); r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue; const nx = cx + dx, nz = cz + dz; if (nx < 0 || nz < 0 || nx >= N || nz >= N) continue; const i = (nz * N + nx) * 3; for (let k = 0; k < 3; k++) { const h = this.lv[i + k]; if (h < 0) break; const d = Math.abs(y - h) + (h > y + .8 ? 4 : 0) + Math.hypot(dx, dz) * .5; if (d < bd) { bd = d; b = i + k; } } } return b; }
  field(p, now) {
    const c = this.node(p.x, p.y, p.z); if (c < 0) return null; const k = this.cache.get(c); if (k && now - k.t < 1.2) return k.f; const N = this.N, lv = this.lv, f = k ? k.f : this.cache.size > 20 ? this.recycle() : new Uint16Array(N * N * 3), q = this.q; f.fill(65535); let h = 0, t = 0; f[c] = 0; q[t++] = c;
    for (let ps = 0; ps < 2; ps++) { while (h < t) { const i = q[h++], cell = (i / 3) | 0, ix = cell % N, iz = (cell / N) | 0, nd = f[i] + 1, y = lv[i]; for (let s = 0; s < 4; s++) { const nx = ix + (s === 0) - (s === 1), nz = iz + (s === 2) - (s === 3); if (nx < 0 || nz < 0 || nx >= N || nz >= N) continue; const j = (nz * N + nx) * 3; for (let m = 0; m < 3; m++) { const u = lv[j + m]; if (u < 0) break; const up = y - u; if (up > .78 || up < -5) continue; if (f[j + m] > nd && !this.shut(i, j + m, s)) { f[j + m] = nd; q[t++] = j + m; } } } }
      // 상자 위처럼 걸어서 갈 수 없는 곳에 서 있으면 그 둘레의 바닥까지 오게 함
      if (ps || t > 90) break; const cell = (c / 3) | 0, cx = cell % N, cz = (cell / N) | 0; for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) { const nx = cx + dx, nz = cz + dz; if (nx < 0 || nz < 0 || nx >= N || nz >= N) continue; const j = (nz * N + nx) * 3; for (let m = 0; m < 3; m++) if (lv[j + m] >= 0 && f[j + m] === 65535) { f[j + m] = 1; q[t++] = j + m; } } }
    this.cache.set(c, { f, t: now }); return f;
  }
  recycle() { const k = this.cache.keys().next().value, f = this.cache.get(k).f; this.cache.delete(k); return f; }
  dir(f, p, out) {
    if (!f) return false; const N = this.N, c = this.node(p.x, p.y, p.z); if (c < 0) return false; const cell = (c / 3) | 0, cx = cell % N, cz = (cell / N) | 0, lv = this.lv; let best = f[c], bx = 0, bz = 0;
    // 한 칸 옮겨 갈 때 가장 가까운 층
    const go = (i, s) => { const cl = (i / 3) | 0, x = cl % N + (s === 0) - (s === 1), z = ((cl / N) | 0) + (s === 2) - (s === 3); if (x < 0 || z < 0 || x >= N || z >= N) return -1; const j = (z * N + x) * 3, y = lv[i]; let b = -1; for (let m = 0; m < 3; m++) { const u = lv[j + m]; if (u < 0) break; if (u - y <= .78 && y - u < 5 && !this.shut(i, j + m, s) && (b < 0 || f[j + m] < f[b])) b = j + m; } return b; };
    const e = [go(c, 0), go(c, 1), go(c, 2), go(c, 3)]; for (let s = 0; s < 4; s++) if (e[s] >= 0 && f[e[s]] < best) { best = f[e[s]]; bx = (s === 0) - (s === 1); bz = (s === 2) - (s === 3); }
    for (let sx = 0; sx < 2; sx++) for (let sz = 2; sz < 4; sz++) { if (e[sx] < 0 || e[sz] < 0) continue; const a = go(e[sx], sz), b = go(e[sz], sx); if (a < 0 || a !== b || f[a] + .4 >= best) continue; best = f[a] + .4; bx = sx ? -1 : 1; bz = sz === 2 ? 1 : -1; }
    if (!bx && !bz) return false; const tx = cx + bx + .5 - this.S - p.x, tz = cz + bz + .5 - this.S - p.z, L = Math.hypot(tx, tz) || 1; out.x = tx / L; out.z = tz / L; return true;
  }
}

/* ===================== 화면 ===================== */
const G = { time: 0, mode: 'menu', state: 'menu', W: null, nav: null, monsters: [], dying: [], eprojs: [], pprojs: [], pickups: [], clouds: [], player: null, arena: null, story: null, surv: null, shake: 0, hadLock: false, chatOpen: false, menuProps: [], frozen: false, vm: null, cam: null };
const HK = .8, SK = .82; // 밝은 색이 하얗게 날아가지 않도록 빛의 합을 1.0 근처로 맞춤
let renderer, scene, cam, vmScene, vmCam, sun, hemi, clock, rainObj = null, flashLight;
function initRenderer() {
  renderer = new THREE.WebGLRenderer({ canvas: $('#gl'), antialias: true, powerPreference: 'high-performance' }); renderer.autoClear = false; renderer.shadowMap.type = THREE.PCFSoftShadowMap; BioHero.tuneShadow(renderer);
  scene = new THREE.Scene(); if (window.BioBatch) BioBatch(renderer, scene);
  cam = new THREE.PerspectiveCamera(SET.fov, innerWidth / innerHeight, .06, 700); cam.rotation.order = 'YXZ'; G.cam = cam; vmScene = new THREE.Scene(); vmCam = new THREE.PerspectiveCamera(56, innerWidth / innerHeight, .01, 10);
  vmScene.add(new THREE.HemisphereLight('#ffffff', '#8a86a0', .62)); const v = new THREE.DirectionalLight('#ffffff', .42); v.position.set(-.5, 1.4, .9); vmScene.add(v);
  hemi = new THREE.HemisphereLight('#ffffff', '#666666', .7); scene.add(hemi); sun = new THREE.DirectionalLight('#ffffff', .9); sun.castShadow = true; const c = sun.shadow.camera; c.left = c.bottom = -26; c.right = c.top = 26; c.near = 1; c.far = 130; sun.shadow.bias = -.0005; sun.shadow.normalBias = .035; scene.add(sun, sun.target);
  flashLight = new THREE.PointLight('#ffd27a', 0, 9, 2); scene.add(flashLight); clock = new THREE.Clock(); applyQuality(); addEventListener('resize', onResize); onResize();
}
/* 자동 화질: 최근 화면 시간의 가운데 값을 보고 해상도를 조금씩 바꿈 */
const RES = { k: 1, t: [], hold: 0, top: 1, basePR() { const d = devicePixelRatio || 1; return Math.min(d, SET.q === 'high' ? 2 : SET.q === 'mid' ? 1.35 : 1); }, set(k) { this.k = clamp(k, .45, 1); renderer.setPixelRatio(this.basePR() * this.k); renderer.setSize(innerWidth, innerHeight, false); this.t.length = 0; this.hold = 1.2; },
  tick(dt, real) { if (document.hidden || real > .25) { this.t.length = 0; return; } if (this.hold > 0) { this.hold -= dt; return; } this.t.push(real * 1000); if (this.t.length < 50) return; const s = this.t.sort((a, b) => a - b), m = s[25]; this.t = []; if (m > 21.5 && this.k > .46) { this.top = this.k - .02; this.set(this.k * (m > 34 ? .72 : .86)); this.good = 0; } else if (m < 17.4 && this.k < 1) { this.good = (this.good || 0) + 1; if (this.good > 6 && (this.k * 1.12 < this.top || this.good > 40)) { this.good = 0; this.set(this.k * 1.12); } } } };
function applyQuality() {
  const q = SET.q, on = q !== 'low', ms = q === 'high' ? 2048 : 1024; RES.top = 1; RES.set(1); const ch = renderer.shadowMap.enabled !== on; renderer.shadowMap.enabled = on; sun.castShadow = on;
  if (sun.shadow.mapSize.x !== ms) { sun.shadow.mapSize.set(ms, ms); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } } if (ch) scene.traverse(o => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.needsUpdate = true); }); onResize();
}
function onResize() { layoutUi(); if (!renderer) return; renderer.setSize(innerWidth, innerHeight, false); cam.aspect = vmCam.aspect = innerWidth / innerHeight; vmCam.fov = cam.aspect < 1 ? 64 : 48; cam.updateProjectionMatrix(); vmCam.updateProjectionMatrix(); }
function loadWorld(id, seed) {
  if (G.W) { scene.remove(G.W.group, G.W.sky); G.W.dispose(); } if (rainObj) { scene.remove(rainObj); rainObj.geometry.dispose(); rainObj = null; }
  const W = new World(id); MAPBUILD[id](W, mulberry32(seed || 777)); W.mergeStatic(); scene.add(W.group, W.sky); scene.fog = new THREE.Fog(W.fog[0], W.fog[1], W.fog[2]); scene.background = new THREE.Color(W.fog[0]); hemi.color.set(W.hemi[0]); hemi.groundColor.set(W.hemi[1]); hemi.intensity = W.hemi[2] * HK; sun.color.set(W.sunCol); sun.intensity = W.sunI * SK;
  if (W.rain) { const n = SET.q === 'low' ? 250 : 600, a = new Float32Array(n * 6); for (let i = 0; i < n; i++) { const x = rand(-22, 22), y = rand(0, 24), z = rand(-22, 22); a.set([x, y, z, x + .04, y + .55, z], i * 6); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); rainObj = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#d8c8ff', transparent: true, opacity: .35 })); rainObj.frustumCulled = false; scene.add(rainObj); }
  G.W = W; G.nav = new Nav(W); G.lightningT = 6; if (renderer.compile) renderer.compile(scene, cam); return W;
}
const _sa = new V3(30, 62, 22), _sq = new THREE.Quaternion(), _si = new THREE.Quaternion(), _fr = new THREE.Frustum(), _fm = new THREE.Matrix4(), _fs = new THREE.Sphere();
_sq.setFromRotationMatrix(new THREE.Matrix4().lookAt(_sa, new V3(), new V3(0, 1, 0))); _si.copy(_sq).invert();
function updateWorldFx(dt) {
  const W = G.W; if (!W) return; for (const f of W.anim) f(dt, G.time); W.sky.position.copy(cam.position);
  // 그림자 중심을 그림자 점 단위로 맞춰 걸을 때 떨리지 않게 함
  const m = G.mode === 'menu', fx = m ? 0 : cam.position.x - Math.sin(cam.rotation.y) * 11, fz = m ? 14 : cam.position.z - Math.cos(cam.rotation.y) * 11, u = 52 / sun.shadow.mapSize.x; _pv.set(fx, 0, fz).applyQuaternion(_si); _pv.x = Math.round(_pv.x / u) * u; _pv.y = Math.round(_pv.y / u) * u; _pv.applyQuaternion(_sq); sun.target.position.copy(_pv); sun.position.copy(_pv).add(_sa);
  _fm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); _fr.setFromProjectionMatrix(_fm);
  if (rainObj) { rainObj.position.set(cam.position.x, 0, cam.position.z); const a = rainObj.geometry.attributes.position.array, d = 26 * dt; for (let i = 1; i < a.length; i += 6) { a[i] -= d; a[i + 3] -= d; if (a[i] < 0) { a[i] += 24; a[i + 3] = a[i] + .55; } } rainObj.geometry.attributes.position.needsUpdate = true; }
  if (W.storm) { G.lightningT -= dt; if (G.lightningT < 0) { G.lightningT = rand(8, 16); G.flashT = .35; if (G.mode !== 'menu') SFX.play('boom', .2); } if (G.flashT > 0) { G.flashT -= dt; hemi.intensity = W.hemi[2] * HK + (G.flashT > .2 ? .7 : 0); } }
}
const inView = (p, r) => { _fs.center.copy(p); _fs.radius = r; return _fr.intersectsSphere(_fs); };

/* ===================== 이펙트 (전부 묶음 그리기) ===================== */
const FX = (() => {
  const N = 420, M = 48, D = 72, P = [], T = [], X = [], B = [], o = new THREE.Object3D(), c = new THREE.Color(), hide = new THREE.Matrix4().makeScale(0, 0, 0); let pI, tI, dI, muz, mT = 0, pi = 0, ti = 0, di = 0, bi = 0, pn = 0; const cols = new Map(), col = h => { let q = cols.get(h); if (!q) cols.set(h, q = new THREE.Color(h)); return q; };
  const inst = (g, m, n) => { const q = new THREE.InstancedMesh(g, m, n); q.frustumCulled = false; for (let i = 0; i < n; i++) { q.setMatrixAt(i, hide); q.setColorAt(i, c); } scene.add(q); return q; };
  function init() {
    pI = inst(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial(), N); tI = inst(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), M);
    const s = new THREE.Shape(); for (let i = 0; i <= 28; i++) { const a = i / 28 * TAU, r = .1 + Math.sin(a * 5) * .025 + Math.sin(a * 3 + 1) * .02; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(r, 0); } dI = inst(new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({ polygonOffset: true, polygonOffsetFactor: -2, side: THREE.DoubleSide }), D);
    for (let i = 0; i < N; i++) P.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, max: 1, s: 0, g: 0, dr: 0, grow: 0, f: 0 }); for (let i = 0; i < M; i++) T.push({ life: 0, w: 0, m: new THREE.Matrix4() });
    const sg = new THREE.SphereGeometry(1, 20, 14), rg = new THREE.TorusGeometry(1, .07, 6, 36); for (let i = 0; i < 8; i++) { const a = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false })), b = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false })); b.rotation.x = Math.PI / 2; a.visible = b.visible = false; a.userData.noBatch = b.userData.noBatch = true; scene.add(a, b); B.push({ a, b, t: 1, r: 1 }); }
    const mt = canvasTex(128, 128, x => { x.translate(64, 64); for (const [r, q, f] of [[60, 20, 'rgba(255,255,255,.55)'], [44, 15, '#ffffff']]) { x.fillStyle = f; x.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, k = i % 2 ? q : r; x.lineTo(Math.cos(a) * k, Math.sin(a) * k); } x.fill(); } }); muz = new THREE.Mesh(new THREE.PlaneGeometry(.26, .26), new THREE.MeshBasicMaterial({ map: mt, transparent: true, depthWrite: false, depthTest: false })); muz.visible = false; muz.renderOrder = 5; vmScene.add(muz);
  }
  function put(x, y, z, vx, vy, vz, h, s, life, g, dr, grow, f) { const i = pi = (pi + 1) % N, q = P[i]; q.x = x; q.y = y; q.z = z; q.vx = vx; q.vy = vy; q.vz = vz; q.s = s; q.life = q.max = life; q.g = g; q.dr = dr || 0; q.grow = grow || 0; q.f = f || 0; pI.setColorAt(i, col(h)); pI.instanceColor.needsUpdate = true; }
  function burst(p, h, n, spd, size, g, life) { for (let i = 0; i < n; i++) { let x = rand(-1, 1), y = rand(-.3, 1.2), z = rand(-1, 1); const L = spd * rand(.4, 1) / (Math.hypot(x, y, z) || 1); put(p.x, p.y, p.z, x * L, y * L, z * L, h, (size || .1) * rand(.35, .8), (life || .6) * rand(.6, 1.2), g == null ? 14 : g, 1); } }
  const FC = { fire: ['#ffffff', '#fff3a0', '#ffc83a', '#ff8a2a', '#ff5a2a'], ice: ['#ffffff', '#e8fbff', '#c0f0ff', '#8fdcff', '#ffffff'] };
  function flame(a, d, kind, n, reach) { const C = FC[kind]; for (let i = 0; i < n; i++) { const v = reach * rand(1.9, 2.6), s = .11; put(a.x + d.x * i * .12, a.y + d.y * i * .12, a.z + d.z * i * .12, (d.x + rand(-s, s)) * v, (d.y + rand(-s, s)) * v, (d.z + rand(-s, s)) * v, C[Math.random() * C.length | 0], .05, rand(.32, .46), kind === 'fire' ? -5 : 1, 1.6, rand(.75, 1.15), 1); } }
  function smoke(p, h, n, s, r) { for (let i = 0; i < n; i++) put(p.x + rand(-r, r), p.y + rand(-r, r) * .4, p.z + rand(-r, r), rand(-1, 1), rand(.4, 1.8), rand(-1, 1), h, s * .4, rand(.7, 1.3), -1, 1.2, s * rand(.5, 1)); }
  function tracer(a, b, h, w) { const i = ti = (ti + 1) % M, L = a.distanceTo(b); if (L < .4) return; const k = Math.min(L, 5 + L * .35) ; o.position.copy(b).lerp(a, k / L / 2); o.up.set(0, 1, 0); o.lookAt(b); o.scale.set(1, 1, k); o.updateMatrix(); T[i].m.copy(o.matrix); T[i].life = .075; T[i].w = w || .03; tI.setColorAt(i, col(h || '#fff3b0')); tI.instanceColor.needsUpdate = true; }
  function decal(p, ax, d, h) { const i = di = (di + 1) % D, n = _t.set(0, 0, 0); if (ax === 0) n.x = -Math.sign(d.x); else if (ax === 2) n.z = -Math.sign(d.z); else n.y = -Math.sign(d.y) || 1; o.position.copy(p).addScaledVector(n, .012); o.up.set(0, 1, .01); _u.copy(o.position).add(n); o.lookAt(_u); o.rotateZ(Math.random() * 6); o.scale.setScalar(rand(.7, 1.5)); o.updateMatrix(); dI.setMatrixAt(i, o.matrix); dI.setColorAt(i, col(h || '#5a4a6a')); dI.instanceMatrix.needsUpdate = dI.instanceColor.needsUpdate = true; }
  function boom(p, h, r) { const b = B[bi = (bi + 1) % 8]; b.t = 0; b.r = r; b.a.position.copy(p); b.b.position.copy(p); b.a.material.color.set(h); b.a.visible = b.b.visible = true; flashLight.position.copy(p); flashLight.color.set(h); flashLight.intensity = 2.4; flashLight.distance = r * 4; burst(p, h, 22, 11, .26, 12, .9); burst(p, '#ffffff', 10, 9, .18, 6, .5); smoke(p, '#ffffff', 7, r * .3, r * .4); }
  function muzzle(h) { mT = .05; muz.visible = true; muz.material.color.set(h || '#ffffff'); muz.rotation.z = rand(0, 3); muz.scale.setScalar(rand(.8, 1.25)); }
  function update(dt) {
    const cp = cam.position; let any = false; for (let i = 0; i < N; i++) { const q = P[i]; if (q.life <= 0) continue; any = true; q.life -= dt; if (q.life <= 0) { pI.setMatrixAt(i, hide); continue; } const k = Math.exp(-q.dr * dt); q.vx *= k; q.vz *= k; q.vy = q.vy * k - q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.y < .04) { q.y = .04; q.vy *= -.3; q.vx *= .5; q.vz *= .5; } const cx = q.x - cp.x, cy = q.y - cp.y, cz = q.z - cp.z, cd = cx * cx + cy * cy + cz * cz, a = q.life / q.max, s = (cd < 2.2 ? cd / 2.2 : 1) * (q.grow ? (q.s + q.grow * (1 - a)) * Math.min(1, a * 2.6) * (q.f ? .55 : .6) : q.s * Math.min(1, a * 1.7)), e = pI.instanceMatrix.array, j = i * 16; e[j] = e[j + 5] = e[j + 10] = s; e[j + 1] = e[j + 2] = e[j + 4] = e[j + 6] = e[j + 8] = e[j + 9] = 0; e[j + 12] = q.x; e[j + 13] = q.y; e[j + 14] = q.z; e[j + 15] = 1; } if (any || pn) pI.instanceMatrix.needsUpdate = true; pn = any;
    let tn = false; for (let i = 0; i < M; i++) { const q = T[i]; if (q.life <= 0) continue; tn = true; q.life -= dt; if (q.life <= 0) tI.setMatrixAt(i, hide); else { const s = q.w * q.life / .075; _fm.makeScale(s, s, 1).premultiply(q.m); tI.setMatrixAt(i, _fm); } } if (tn) tI.instanceMatrix.needsUpdate = true;
    for (const b of B) { if (b.t >= 1) continue; b.t += dt / .42; const k = Math.min(1, b.t), e = 1 - Math.pow(1 - k, 3); b.a.scale.setScalar(b.r * (.25 + e * .75)); b.a.material.opacity = .75 * (1 - k); b.b.scale.setScalar(b.r * (.4 + e * 1.15)); b.b.material.opacity = 1 - k; if (k >= 1) b.a.visible = b.b.visible = false; }
    if (flashLight.intensity > 0) flashLight.intensity = Math.max(0, flashLight.intensity - dt * 24); if (mT > 0) { mT -= dt; if (mT <= 0) muz.visible = false; }
  }
  function clear() { for (let i = 0; i < N; i++) { P[i].life = 0; pI.setMatrixAt(i, hide); } for (let i = 0; i < M; i++) { T[i].life = 0; tI.setMatrixAt(i, hide); } for (let i = 0; i < D; i++) dI.setMatrixAt(i, hide); pI.instanceMatrix.needsUpdate = tI.instanceMatrix.needsUpdate = dI.instanceMatrix.needsUpdate = true; for (const b of B) { b.t = 1; b.a.visible = b.b.visible = false; } }
  return { init, burst, flame, smoke, tracer, decal, boom, muzzle, update, clear, get muz() { return muz; } };
})();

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
    if (k === 'KeyR') startReload(); if (k === 'KeyF') throwGrenade(); if (k === 'KeyV') melee(); if (k === 'KeyE') { if (!useNear()) melee(); } if (k === 'KeyQ') switchWeapon(G.player && G.player.prev); if (/^Digit[1-7]$/.test(k)) switchWeapon(WEAPON_IDS[+k.slice(5) - 1]);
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
