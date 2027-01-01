// 3D 트랙 만들기: 도로 · 연석 · 방호벽 · 굴 · 지형 · 하늘 · 길가 꾸미기 · 장치(아이템/부스터/장애물)
import { PropField } from './lod.js';
import * as THREE from 'three';
import { frameAt, surf } from './path.js';
import { buildLayout } from './layout.js';
import { buildMovers } from './movers3d.js';
import { buildLandmarks } from './landmarks.js';
import { makeSets, placeScenery, gateGeo } from './scenery.js';
import { THEMES } from './maps.js';
import { toonCfg } from './toon.js';
import * as A from './assets.js';
import * as Look from './look.js';

const BASES = { cytosol: -0.65, vascular: -7, garden: -2.5, neuron: -0.65, immune: -0.65, helix: -60, canyon: -24, mega: -0.65, gastric: -2.5, capsid: -70, gut: -2.5, abyss: -26, freezer: -1.2 };
const { rng } = Look, PI = Math.PI;
const hashStr = t => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const sm = (a, b, x) => { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };
for (const k in THEMES) Look.regTheme(k, THEMES[k]);

// 받아야 하는 모델 파일: 길 위 장애물과 고리만 (길가 꾸미기는 모두 코드로 만듦)
const BUMPER = 't02_03_rbc_bumper_cluster', MINE = 't05_03_virus_hazard_mine', RING = 't05_05_perforin_ring_booster';
export function mapPropPaths(map) { const w = new Set(), see = o => { for (const h of o.hz || []) w.add(h[2] === 'bumper' ? BUMPER : MINE); if (o.ring) w.add(RING); }; map.segs.forEach(see); (map.forks || []).forEach(see); return [...w]; }
// 미리 받아 두기: 맵을 고르면 뒤에서 조용히 내려받아 출발 대기 시간을 줄임 (같은 약속을 다시 쓰므로 두 번 받지 않음)
export function preloadMapProps(map) { const th = THEMES[map.theme], low = toonCfg.low; return Promise.all([...mapPropPaths(map).map(p => A.lodded('props/' + p + '.glb').catch(() => null)), Look.skyTex(th.skyMode || 'day'), ...[th.rd.tex, ...th.gnd.tex].map(k => Look.texSet(k, low))]); }

// ---------------------------------------------------------------- 방호벽 단면. p 는 [바깥으로, 위로] 점들 (안쪽 아래에서 시작). row 그림 줄, rep 그림 한 장 길이, s 둥글게, 2 양면, gl 유리, em 빛남, flip 글자가 바로 보이게
const top = (h, t = '#34363b') => ({ p: [[0, h], [0.07, h + 0.09], [0.38, h + 0.09], [0.45, h]], row: 7, rep: 5, t }), back = (h, t = '#8d8a84') => ({ p: [[0.45, h], [0.45, -0.75]], row: 7, rep: 5, t });
const beam = (o, h, w, t, row = 7, c = '#fff', x = {}) => ({ p: [[o, h], [o, h + t], [o + w, h + t], [o + w, h], [o, h]], row, rep: 5, t: c, ...x }), tubeP = (o, h, r, c, x = {}) => ({ p: [0, 1, 2, 3, 4, 5, 6].map(i => { const a = -PI * 0.5 - i * PI / 3; return [o + Math.cos(a) * r, h + Math.sin(a) * r]; }), row: 7, rep: 5, t: c, s: 1, ...x });
const BARS = {
  chev: () => [{ p: [[0, 0], [0, 1.06]], row: 0, rep: 9, t: '#f0b428' }, top(1.06, '#3a3c42'), back(1.06)],
  ad: () => [{ p: [[0, 0], [0, 1.06]], row: 1, rep: 13, t: '#f4f0e8', flip: 1 }, top(1.06, '#d8d4ca'), back(1.06)],
  tyre: () => [{ p: [[0.1, 0], [-0.0, 0.1], [0, 0.26], [0.1, 0.36], [0, 0.46], [0, 0.62], [0.1, 0.72], [0, 0.82], [0, 0.98], [0.1, 1.08]], row: 2, rep: 5.2, t: '#ffffff', s: 1 }, { p: [[0.1, 1.08], [0.24, 1.12], [0.5, 1.12], [0.62, 1.05]], row: 6, rep: 2.6, t: '#ffffff' }, { p: [[0.62, 1.05], [0.66, 0.5], [0.62, -0.75]], row: 2, rep: 5.2, t: '#c8c8c8' }],
  wood: () => [beam(0.04, 0.24, 0.1, 0.24, 3, '#d8b890'), beam(0.04, 0.62, 0.1, 0.2, 3, '#d0ac80'), beam(0.04, 0.95, 0.1, 0.18, 3, '#dcbc94')],
  net: () => [{ p: [[0, 0], [0, 0.3], [0.08, 0.36], [0.4, 0.36], [0.45, 0.3], [0.45, -0.75]], row: 7, rep: 5, t: '#d8dce0' }, { p: [[0.22, 0.34], [0.22, 1.86]], row: 4, rep: 9, t: '#b8364a', d: 1 }, tubeP(0.22, 1.9, 0.07, '#c43a50'), tubeP(0.22, 0.42, 0.05, '#c43a50')],
  stone: () => [{ p: [[0, 0], [0.03, 0.96]], row: 5, rep: 7, t: '@wall' }, { p: [[-0.04, 0.96], [-0.04, 1.1], [0.06, 1.16], [0.44, 1.16], [0.54, 1.1], [0.54, 0.96]], row: 7, rep: 3, t: '@cap' }, { p: [[0.5, 0.96], [0.52, -0.75]], row: 5, rep: 7, t: '@wall' }],
  rail: () => [{ p: [[0.12, 0.4], [0.02, 0.48], [0.02, 0.56], [0.12, 0.66], [0.12, 0.74], [0.02, 0.84], [0.02, 0.92], [0.12, 1.0]], row: 6, rep: 8, t: '#ffffff', s: 1 }, { p: [[0.14, 1.0], [0.14, 0.4]], row: 7, rep: 5, t: '#9aa0a6' }],
  snow: () => [{ p: [[-0.02, 0], [0.0, 0.34], [0.1, 0.66], [0.3, 0.86], [0.6, 0.9], [0.95, 0.7], [1.3, 0.2], [1.6, -0.75]], row: 7, rep: 6, t: '#eef4fa', s: 1, j: 0.24 }],
  glass: () => [{ p: [[0, 0], [0, 0.26], [0.08, 0.32], [0.36, 0.32], [0.45, 0.26], [0.45, -0.75]], row: 7, rep: 5, t: '@metal' }, { p: [[0.18, 0.3], [0.18, 1.3]], row: 7, rep: 5, t: '#fff', gl: 1 }, tubeP(0.18, 1.33, 0.06, '@metal')],
  neon: () => [{ p: [[0, 0], [0.0, 0.36], [0.08, 0.44], [0.36, 0.44], [0.45, 0.36], [0.45, -0.75]], row: 7, rep: 5, t: '@metal' }, { p: [[-0.005, 0.14], [-0.005, 0.24]], row: 7, rep: 5, t: '@glow', em: 1.3 }, tubeP(0.2, 0.78, 0.055, '@metal'), tubeP(0.2, 1.1, 0.07, '@glow', { em: 0.9 })],
  bone: () => [tubeP(0.16, 0.5, 0.11, '#e6dac0'), tubeP(0.16, 1.0, 0.13, '#ece0c8')],
  lip: () => [{ p: [[0, 0], [0.02, 0.14], [0.3, 0.14], [0.34, 0]], row: 6, rep: 4, t: '#ffffff' }, { p: [[0.34, 0], [0.34, -0.72]], row: 7, rep: 5, t: '#8d8a84' }],
  rim: () => [{ p: [[0, 0], [0.3, 0.35]], row: 6, rep: 4, t: '#ffffff', d: 1 }],
};
// 기둥: [두께, 높이, 바깥 거리, 간격, 색, 종류]
const POST = { wood: [0.15, 1.26, 0.2, 3, '#8a6442', 3], net: [0.1, 1.95, 0.26, 3.6, '#a82f42', 1], rail: [0.12, 1.06, 0.24, 3.4, '#7c8288', 1], glass: [0.09, 1.34, 0.2, 2.8, '#a8b0b8', 1], neon: [0.1, 1.12, 0.22, 3.6, '#4c5068', 1], bone: [0.17, 1.2, 0.2, 3, '#dccfb4', 4] };

class Mesh3 { constructor(ex) { this.p = []; this.n = []; this.i = []; this.ex = {}; for (const k in ex) this.ex[k] = []; this.sz = ex; }
  get c() { return this.p.length / 3; }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.n), 3)); for (const k in this.ex) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(this.ex[k]), this.sz[k])); g.setIndex(this.c < 65536 ? new THREE.BufferAttribute(new Uint16Array(this.i), 1) : this.i); g.computeBoundingSphere(); return g; } }

export async function buildTrack(map, opts = {}) {
  const th = THEMES[map.theme], quality = opts.quality || 'high', low = quality === 'low', group = new THREE.Group();
  const [, skyT] = await Promise.all([Look.applyTheme(th, low), Look.skyTex(th.skyMode || 'day'), ...mapPropPaths(map).map(p => A.lodded('props/' + p + '.glb').catch(() => null))]);
  const LAY = buildLayout(map), S = LAY.S, branches = LAY.branches, N = S.N, L = S.L;
  const base = BASES[map.id] ?? -0.65, R = rng(hashStr(map.id)), tmp = {}, TH = 0.7, WT = 0.45;
  const stat = o => { o.matrixAutoUpdate = false; o.updateMatrix(); group.add(o); return o; };

  // ---------- 큰길 + 갈림길 점을 한 줄로 (road 0 = 큰길, 1.. = 갈림길)
  const C = { px: [], py: [], pz: [], rx: [], ry: [], rz: [], uy: [], w: [], f: [], tag: [], road: [], i: [], ey: [] };
  const edgeY = (Q, i, sg = 1) => surf({ w: Q.w[i], pipe: Q.pipe ? Q.pipe[i] : 0 }, sg * Q.w[i], {}).y;
  const addPts = (Q, a, b, road, ex) => { for (let i = a; i < b; i++) { for (const k of ['px', 'py', 'pz', 'rx', 'ry', 'rz', 'uy', 'f', 'tag']) C[k].push(Q[k][i]); C.w.push(Q.w[i] + (ex ? Math.max(S.extL[i], S.extR[i]) : 0)); C.road.push(road); C.i.push(i); C.ey.push(edgeY(Q, i)); } };
  addPts(S, 0, N, 0, true); for (const b of branches) if (!b.fly) addPts(b.S, Math.max(0, b.ga - 6), Math.min(b.S.N, b.gb + 7), b.i + 1);
  const CN = C.px.length, CELL = 8, grid = new Map(), key = (gx, gz) => gx * 73856093 ^ gz * 19349663;
  for (let i = 0; i < CN; i++) { const k = key(Math.floor(C.px[i] / CELL), Math.floor(C.pz[i] / CELL)); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i); }
  function near(x, z, r, fn) { const g0 = Math.floor((x - r) / CELL), g1 = Math.floor((x + r) / CELL), h0 = Math.floor((z - r) / CELL), h1 = Math.floor((z + r) / CELL); for (let gx = g0; gx <= g1; gx++) for (let gz = h0; gz <= h1; gz++) { const a = grid.get(key(gx, gz)); if (a) for (const i of a) fn(i); } }
  function roadClear(x, z, r) { let ok = true; near(x, z, r + 12, i => { if (Math.hypot(C.px[i] - x, C.pz[i] - z) < C.w[i] + r + 2.5) ok = false; }); return ok; }
  // (x,z) 에 다른 길(같은 길이라도 멀리 떨어진 곳)이 지나가는지
  const other = (x, y, z, r, road, i0, dy = 6) => { let hit = false; near(x, z, r + 14, i => { if (hit) return; if (C.road[i] === road) { const d = Math.abs(C.i[i] - i0); if (Math.min(d, road ? d : N - d) < 30) return; } if (Math.abs(C.py[i] - y) < dy && Math.hypot(C.px[i] - x, C.pz[i] - z) < C.w[i] + r) hit = true; }); return hit; };

  // ---------- 지형: 길 주변은 둑처럼 올리고, 멀어지면 언덕과 산
  let minx = 1e9, maxx = -1e9, minz = 1e9, maxz = -1e9, miny = 1e9, maxy = -1e9;
  for (let i = 0; i < CN; i++) { minx = Math.min(minx, C.px[i]); maxx = Math.max(maxx, C.px[i]); minz = Math.min(minz, C.pz[i]); maxz = Math.max(maxz, C.pz[i]); miny = Math.min(miny, C.py[i]); maxy = Math.max(maxy, C.py[i]); }
  const M = 168, gx0 = minx - M, gz0 = minz - M, gW = maxx - minx + 2 * M, gD = maxz - minz + 2 * M, TC = low ? 4.5 : 3, nx = Math.ceil(gW / TC) + 1, nz = Math.ceil(gD / TC) + 1;
  const H = new Float32Array(nx * nz).fill(base), core = new Float32Array(nx * nz).fill(1e9), wbest = new Float32Array(nx * nz), DF = new Float32Array(nx * nz).fill(1e4);
  const cap = new Float32Array(nx * nz).fill(1e9);      // 길 바로 옆 땅이 넘을 수 없는 높이 (더 높은 길의 둑이 아래 길을 덮지 않게)
  const noLift = i => (C.f[i] & (2 | 8)) || !!map.float || C.uy[i] < 0.7 || C.tag[i] === 'bridge' || C.tag[i] === 'skybridge';
  for (let i = 0; i < CN; i++) {
    const cx = Math.round((C.px[i] - gx0) / TC), cz = Math.round((C.pz[i] - gz0) / TC); DF[cz * nx + cx] = 0;
    if (C.uy[i] < 0.93 && !(C.f[i] & 8) && !map.float) {      // 몸통이 도는 길(꽈배기): 길 끝이 땅에 박히지 않게 아래를 파 둠
      const low0 = C.py[i] - Math.abs(C.ry[i]) * C.w[i] - 1.3, r0 = C.w[i] + 4, q = Math.ceil((r0 + 14) / TC); for (let a = -q; a <= q; a++) for (let b = -q; b <= q; b++) { const ix = cx + a, iz = cz + b; if (ix < 0 || iz < 0 || ix >= nx || iz >= nz) continue; const d = Math.hypot(gx0 + ix * TC - C.px[i], gz0 + iz * TC - C.pz[i]), id = iz * nx + ix; cap[id] = Math.min(cap[id], low0 + Math.max(0, d - r0) * 0.9); }
    }
    if (noLift(i)) continue;
    const tgt = C.py[i] - 0.68, wr = C.w[i] + WT + 0.6, ro = wr + 22, rc = Math.ceil(ro / TC), hl = Math.hypot(C.rx[i], C.rz[i]) || 1;
    for (let a = -rc; a <= rc; a++) for (let b = -rc; b <= rc; b++) {
      const ix = cx + a, iz = cz + b; if (ix < 0 || iz < 0 || ix >= nx || iz >= nz) continue;
      const x = gx0 + ix * TC, z = gz0 + iz * TC, d = Math.hypot(x - C.px[i], z - C.pz[i]); if (d > ro) continue;
      const id = iz * nx + ix, dq = ((x - C.px[i]) * C.rx[i] + (z - C.pz[i]) * C.rz[i]) / hl, dl = Math.max(-C.w[i], Math.min(C.w[i], dq));
      // 기울어진 길은 그 옆 높이를, 하프파이프는 바깥에서만 벽 높이를 따라감
      const t2 = tgt + C.ry[i] * dl / hl - Math.abs(C.ry[i]) * 0.6 + (C.ey[i] > 0.05 && Math.abs(dq) > C.w[i] + 1.5 && d > wr ? C.ey[i] - 0.3 : 0);
      cap[id] = Math.min(cap[id], t2 + 0.1 + Math.max(0, d - wr - TC * 1.5) * 2.2); if (d <= wr) core[id] = Math.min(core[id], t2); else { const wgt = 1 - (d - wr) / (ro - wr), ww = wgt * wgt * (3 - 2 * wgt); if (ww > wbest[id]) { wbest[id] = ww; H[id] = base + (t2 - base) * ww; } }
    }
  }
  for (let id = 0; id < H.length; id++) if (core[id] < 1e8) H[id] = core[id];
  // 길까지의 거리 (두 번 훑기)
  { const a = TC, b = TC * 1.414, D = DF, q = (i, j, v) => { if (D[j] + v < D[i]) D[i] = D[j] + v; };
    for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) { const i = z * nx + x; if (x) q(i, i - 1, a); if (z) { q(i, i - nx, a); if (x) q(i, i - nx - 1, b); if (x < nx - 1) q(i, i - nx + 1, b); } }
    for (let z = nz - 1; z >= 0; z--) for (let x = nx - 1; x >= 0; x--) { const i = z * nx + x; if (x < nx - 1) q(i, i + 1, a); if (z < nz - 1) { q(i, i + nx, a); if (x < nx - 1) q(i, i + nx + 1, b); if (x) q(i, i + nx - 1, b); } } }
  const hill = th.gnd.hill, rim = th.gnd.rim, seed = (hashStr(map.id) % 100) * 0.7;
  const relief = (x, z, D) => { if (D < 20) return 0; const a = Math.sin(x * 0.021 + seed) * Math.cos(z * 0.024 - seed) * 0.5 + Math.sin(x * 0.047 + z * 0.035 + seed * 2) * 0.3 + Math.sin(x * 0.011 - z * 0.055) * 0.2, b = 1 - Math.abs(Math.sin(x * 0.014 + Math.sin(z * 0.02 + seed) * 1.3) * Math.cos(z * 0.0125 + seed)); return hill * (a * 0.6 + 0.35) * sm(20, 62, D) + rim * (0.3 + b * 0.75 + a * 0.15) * sm(72, 168, D); };
  for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) { const id = iz * nx + ix; if (core[id] > 1e8) H[id] += relief(gx0 + ix * TC, gz0 + iz * TC, DF[id]) * (1 - wbest[id]) + Math.sin(ix * 1.7) * Math.cos(iz * 1.3) * 0.12 * (1 - wbest[id]); }
  for (let id = 0; id < H.length; id++) if (H[id] > cap[id]) H[id] = cap[id];
  // 기찻길: 땅을 선로 아래로 깎고, 주변에는 아무것도 세우지 않음
  const blocks = [];
  for (const r of LAY.rails || []) for (let u = -24; u <= r.L + 24; u += 4) { const c = Math.max(0, Math.min(r.L, u)), f = r.frame(c), e = u - c, x = f.x + f.t[0] * e, y = f.y + f.t[1] * e, z = f.z + f.t[2] * e; blocks.push([x, z, 6]); if (e) continue; const ix = Math.round((x - gx0) / TC), iz = Math.round((z - gz0) / TC), q = Math.ceil(20 / TC); for (let a = -q; a <= q; a++) for (let b = -q; b <= q; b++) { const X = ix + a, Z = iz + b; if (X < 0 || Z < 0 || X >= nx || Z >= nz) continue; const id = Z * nx + X, d = Math.hypot(gx0 + X * TC - x, gz0 + Z * TC - z); if (core[id] > 1e8 && d < 20) { const mx = y - 1.9 + Math.max(0, d - 7) * 0.75; if (H[id] > mx) H[id] = mx; } } }
  for (const m of LAY.movers) if (m.type === 'cross') { const f = LAY.at(m, {}); for (const sg of [-1, 1]) for (let d = f.w + 2; d < (m.o.span || 30) + 12; d += 4) blocks.push([f.px + f.rx * d * sg, f.pz + f.rz * d * sg, 5]); }
  const clearB = (x, z, r) => { for (const b of blocks) if (Math.hypot(b[0] - x, b[1] - z) < b[2] + r) return false; return true; };
  const samp = (A0, x, z) => { const fx = (x - gx0) / TC, fz = (z - gz0) / TC, ix = Math.max(0, Math.min(nx - 2, Math.floor(fx))), iz = Math.max(0, Math.min(nz - 2, Math.floor(fz))), tx = Math.min(1, Math.max(0, fx - ix)), tz = Math.min(1, Math.max(0, fz - iz)), a = iz * nx + ix; return (A0[a] * (1 - tx) + A0[a + 1] * tx) * (1 - tz) + (A0[a + nx] * (1 - tx) + A0[a + nx + 1] * tx) * tz; };
  const groundAt = (x, z) => samp(H, x, z), distAt = (x, z) => samp(DF, x, z), cxM = (minx + maxx) / 2, czM = (minz + maxz) / 2, radM = Math.hypot(maxx - minx, maxz - minz) / 2 + 40;
  const gCol = (() => { const a = new THREE.Color(th.ground), b = new THREE.Color(th.ground2), c = new THREE.Color(); return (x, z) => c.copy(a).lerp(b, (Math.sin(x * 0.13) * Math.cos(z * 0.11) + Math.sin(x * 0.031 + z * 0.047)) * 0.25 + 0.5); })();
  const groundMat = Look.groundMat(low), GA = { color: 3, aMx: 2 };
  if (!map.float) {
    // 길 가까이는 촘촘히, 먼 곳은 성기게. 조각 사이 틈은 아래로 내린 치마로 가림. 8x8 칸씩, 큰 덩어리 단위로 화면 밖은 안 그림
    const B = 8, big = new Map(), nrm = (ix, iz) => { const l = H[iz * nx + Math.max(0, ix - 1)], r = H[iz * nx + Math.min(nx - 1, ix + 1)], u = H[Math.max(0, iz - 1) * nx + ix], d = H[Math.min(nz - 1, iz + 1) * nx + ix], x = l - r, z = u - d, y = 2 * TC, q = Math.hypot(x, y, z); return [x / q, y / q, z / q]; };
    for (let bz = 0; bz < nz - 1; bz += B) for (let bx = 0; bx < nx - 1; bx += B) {
      const k = Math.floor(bx / 40) + ',' + Math.floor(bz / 40); if (!big.has(k)) big.set(k, new Mesh3(GA)); const G = big.get(k), dm = distAt(gx0 + (bx + B / 2) * TC, gz0 + (bz + B / 2) * TC), st = dm < 42 ? 1 : dm < 90 ? 2 : 4, xs = [], zs = []; for (let i = 0; i <= B; i += st) { xs.push(Math.min(nx - 1, bx + i)); zs.push(Math.min(nz - 1, bz + i)); }
      const b0 = G.c, w = xs.length, v = (ix, iz, dy) => { const id = iz * nx + ix, x = gx0 + ix * TC, z = gz0 + iz * TC, c = gCol(x, z), D = DF[id]; G.p.push(x, H[id] - dy, z); G.n.push(...nrm(ix, iz)); G.ex.color.push(c.r, c.g, c.b); G.ex.aMx.push(0.16 + 0.34 * (1 - sm(9, 17, D)) + 0.2 * sm(0.45, 0.9, Math.sin(x * 0.043 + 1.3) * Math.sin(z * 0.051)), 0.82 + 0.18 * sm(8, 20, D)); };
      for (const iz of zs) for (const ix of xs) v(ix, iz, 0);
      for (let j = 0; j < w - 1; j++) for (let i = 0; i < w - 1; i++) { const a = b0 + j * w + i; if (xs[i] === xs[i + 1] || zs[j] === zs[j + 1]) continue; G.i.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
      const sk = (list, flip) => { const s0 = G.c; for (const [ix, iz] of list) v(ix, iz, 0.5 + st * 0.9); list.forEach(([ix, iz], i) => { if (i === list.length - 1) return; const a = b0 + zs.indexOf(iz) * w + xs.indexOf(ix), n = list[i + 1], b = b0 + zs.indexOf(n[1]) * w + xs.indexOf(n[0]); if (flip) G.i.push(a, s0 + i, b, b, s0 + i, s0 + i + 1); else G.i.push(a, b, s0 + i, b, s0 + i + 1, s0 + i); }); };
      if (dm > 36) { sk(xs.map(x => [x, zs[0]]), false); sk(xs.map(x => [x, zs[w - 1]]), true); sk(zs.map(z => [xs[0], z]), true); sk(zs.map(z => [xs[w - 1], z]), false); }
    }
    for (const G of big.values()) if (G.i.length) { const m = stat(new THREE.Mesh(G.geo(), groundMat)); m.receiveShadow = true; }
    const far = new THREE.Mesh(new THREE.CircleGeometry(2200, 40).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(th.ground2).lerp(new THREE.Color(th.fog), 0.8), fog: false })); let lo = base; for (let id = 0; id < H.length; id++) if (H[id] < lo) lo = H[id]; far.position.set(cxM, Math.min(base - 9, lo - 2), czM); far.renderOrder = -0.6; stat(far);
  } else if (th.skyMode === 'space') {
    const pl = new THREE.Mesh(new THREE.SphereGeometry(300, 48, 32), Look.planetMat(th)); pl.position.set(cxM - 620, base - 60, czM + 980); stat(pl);
    const rg = new THREE.Mesh(new THREE.RingGeometry(370, 520, 80), new THREE.MeshBasicMaterial({ color: '#b8a8c8', transparent: true, opacity: 0.28, side: THREE.DoubleSide, fog: false, depthWrite: false })); rg.position.copy(pl.position); rg.rotation.set(-1.25, 0.35, 0); stat(rg);
  } else for (const [y, r] of [[base - 26, -0.45], [base, -0.4]]) { const cm = new THREE.Mesh(new THREE.PlaneGeometry(4200, 4200).rotateX(-PI / 2), Look.cloudSea(th, low)); cm.position.set(cxM, y, czM); cm.renderOrder = r; stat(cm); }

  // ---------- 도로 · 연석 · 방호벽 · 옆면 (약 150m 씩 나눠 화면 밖은 안 그림)
  const CHK = 150, road = new Map(), bars = new Map(), stru = new Map(), glass = new Mesh3({}), verge = new Map(), posts = {};
  const chunk = (Mp, k, ex) => { if (!Mp.has(k)) Mp.set(k, new Mesh3(ex)); return Mp.get(k); };
  const wallC = new THREE.Color(th.pal.wall ? th.pal.wall[0] : '#ccc'), colOf = c => new THREE.Color(c === '@wall' ? wallC.clone().lerp(new THREE.Color(th.pal.rock), 0.55) : c === '@cap' ? wallC.clone().lerp(new THREE.Color('#fff'), 0.2) : c === '@metal' ? th.night ? '#4c5168' : '#c0c6cc' : c === '@glow' ? th.glow : c);
  const BP = {}; const barOf = n => BP[n] || (BP[n] = BARS[n]().map(s => { const q = { ...s, t: colOf(s.t) }; let l = 0; q.v = s.p.map((p, i) => i ? l += Math.hypot(p[0] - s.p[i - 1][0], p[1] - s.p[i - 1][1]) : 0).map(v => (s.row + 0.04 + 0.92 * v / l) / 8); q.e = s.p.slice(1).map((p, i) => { const a = p[0] - s.p[i][0], b = p[1] - s.p[i][1], n2 = Math.hypot(a, b) || 1; return [-b / n2, a / n2]; }); return q; }));
  const avg = (A0, n, loop, r, f = v => v) => { const o = new Float32Array(n); let s = 0, c = 0; const at = i => loop ? A0[(i + n * 4) % n] : A0[Math.max(0, Math.min(n - 1, i))]; for (let i = -r; i <= r; i++) { s += f(at(i)); c++; } for (let i = 0; i < n; i++) { o[i] = s / c; s += f(at(i + r + 1)) - f(at(i - r)); } return o; };
  const ribbon = (Q, i0, i1, loop, extL, extR, roadId, w0 = 0, w1 = 1e9, sepA = -1, sepB = 1e9) => {
    const n = Q.N, kA = avg(Q.k, n, loop, 8), kB = avg(Q.k, n, loop, 40), kM = avg(Q.k, n, loop, 14, Math.abs), br = roadId ? 1 : 0, rl = i => Q.w[i] * 0.55 * Math.tanh((kA[i] * 2 - kB[i]) * 60), pp = i => Q.pipe ? Q.pipe[i] : 0, sf = {};
    const gapAt = i => (Q.f[i] & 2) !== 0, openAt = i => (Q.f[i] & 1) !== 0;
    // 노면 위의 점: d 옆으로, o 바깥으로(벽 두께 쪽), u 노면에서 위로
    const frame = (i, d, drop) => { surf({ w: Q.w[i], pipe: pp(i) }, d, sf); const c = Math.cos(sf.a), s = Math.sin(sf.a), y = sf.y - drop; return { p: [Q.px[i] + Q.rx[i] * d + Q.ux[i] * y, Q.py[i] + Q.ry[i] * d + Q.uy[i] * y, Q.pz[i] + Q.rz[i] * d + Q.uz[i] * y], n: [Q.ux[i] * c - Q.rx[i] * s, Q.uy[i] * c - Q.ry[i] * s, Q.uz[i] * c - Q.rz[i] * s], r: [Q.rx[i] * c + Q.ux[i] * s, Q.ry[i] * c + Q.uy[i] * s, Q.rz[i] * c + Q.uz[i] * s] }; };
    const ex = (E, i, j) => { if (!E) return [0, 0]; const a = E[i], b = E[j]; return Math.abs(a - b) > 2 ? [0, 0] : [a, b]; };
    // 방호벽 종류: 12m 마다 정함. 안쪽/바깥쪽, 다리, 굽은 정도
    const high = i => { const g = groundAt(Q.px[i], Q.pz[i]); return !!map.float || Q.py[i] - g > 3.2; };
    const kinds = new Map(), kindOf = (i, sg) => { const q = Math.floor(i / 12) * 2 + (sg > 0 ? 1 : 0); if (!kinds.has(q)) { const m = Math.min(n - 1, Math.floor(i / 12) * 12 + 6), K = kA[m], B4 = th.bar; kinds.set(q, pp(m) ? (th.night ? 'neon' : 'rail') : Math.abs(K) > 0.0075 ? (Math.sign(K) === sg ? B4[2] : B4[1]) : high(m) ? B4[3] : B4[0]); } return kinds.get(q); };
    for (let i = i0; i < i1;) {
      // 곧은 곳은 성기게, 굽거나 높이가 변하는 곳은 촘촘하게
      let st = 1; if (!extL || !(ex(extL, i, (i + 4) % n)[0] + ex(extR, i, (i + 4) % n)[0] + extL[i] + extR[i])) { const bend = Math.max(Math.abs(Q.k[i]), Math.abs(Q.k[(i + 3) % n]), Q.kv ? Math.abs(Q.kv[i]) * 1.5 : 0.01); st = Q.f[i] & 8 ? 1 : bend < 0.004 ? 4 : bend < 0.03 ? 2 : 1; }
      st = Math.min(st, i1 - i, 12 - i % 12); for (let q = 1; q <= st; q++) { const e = loop ? (i + q) % n : i + q; if (q < st && Q.f[e] !== Q.f[i] || Math.abs(pp(e) - pp(i)) > 0.02) { st = Math.max(1, q - (q > 1 ? 1 : 0)); break; } if (extL && (extL[e] > 0 || extR[e] > 0) && q > 1) { st = q - 1; break; } }
      const j = loop ? (i + st) % n : i + st, i2 = i + st, I0 = i; i = i2; if (gapAt(I0)) continue;
      const ck = roadId * 100 + Math.floor(I0 * Q.ds / CHK), [li, lj] = ex(extL, I0, j), [ri, rj] = ex(extR, I0, j), sep = roadId && (I0 < sepA || I0 >= sepB), drop = sep ? 0.05 : br * 0.008;
      const W = [[Q.w[I0] + li, Q.w[I0] + ri], [Q.w[j] + lj, Q.w[j] + rj]], cu = [I0, j].map(q => sep || Q.f[q] & 8 ? 0 : th.rd.curb * sm(0.0035, 0.0085, kM[q]));
      // 노면 + 연석
      const RM = chunk(road, ck, { aRd: 4, aRk: 4 }), b0 = RM.c, pipe = pp(I0) > 0 || pp(j) > 0, nIn = pipe ? 15 : 0, es = [0, 0.34, 0.5, 0.62], up = [1, 1, 0.6, 0], tl = [0, 0.2, 0.38, 0.2], cols = 8 + nIn;
      [I0, j].forEach((q, a) => {
        const [wl, wr] = W[a], h = cu[a] * 0.1, sD = (a ? i2 : I0) * Q.ds, put = (d, hh, tilt) => { const F = frame(q, d, drop); for (let c = 0; c < 3; c++) RM.p.push(F.p[c] + F.n[c] * hh); const nn = [0, 1, 2].map(c => F.n[c] + F.r[c] * tilt), l = Math.hypot(...nn); RM.n.push(nn[0] / l, nn[1] / l, nn[2] / l); RM.ex.aRd.push(d, sep ? 6 : d + wl, sep ? 6 : wr - d, sD); RM.ex.aRk.push(cu[a], rl(q), kA[q], br); };
        es.forEach((e, c) => put(-wl + e, h * up[c], tl[c] * cu[a])); for (let c = 1; c <= nIn; c++) put(-wl + 0.62 + (wl + wr - 1.24) * c / (nIn + 1), 0, 0); [...es].reverse().forEach((e, c) => put(wr - e, h * up[3 - c], -tl[3 - c] * cu[a]));
      });
      for (let c = 0; c < cols - 1; c++) { const a = b0 + c, b = b0 + cols + c; RM.i.push(a, a + 1, b + 1, a, b + 1, b); }
      // 옆면과 바닥
      const SM = chunk(stru, ck, { color: 3, kind: 1 }), sc = new THREE.Color(th.struct), gnd = groundAt(Q.px[I0], Q.pz[I0]), lift = map.float || Q.py[I0] - gnd > 1.6, sq = (pts, nr) => { const b = SM.c; for (const p of pts) { SM.p.push(...p); SM.n.push(...nr); SM.ex.color.push(sc.r, sc.g, sc.b); SM.ex.kind.push(0); } SM.i.push(b, b + 1, b + 2, b, b + 2, b + 3); }, dn = (F, h) => F.p.map((v, c) => v - F.n[c] * h);
      for (const sg of [-1, 1]) { const A1 = frame(I0, sg * W[0][sg > 0 ? 1 : 0], drop), B1 = frame(j, sg * W[1][sg > 0 ? 1 : 0], drop), nr = A1.r.map(v => v * sg); sq(sg < 0 ? [A1.p, B1.p, dn(B1, TH), dn(A1, TH)] : [B1.p, A1.p, dn(A1, TH), dn(B1, TH)], nr); }
      if (lift || Q.f[I0] & 8) { const m = pipe ? 6 : 1; for (let c = 0; c < m; c++) { const t0 = c / m, t1 = (c + 1) / m, d = (a, t) => -W[a][0] + (W[a][0] + W[a][1]) * t, P0 = frame(I0, d(0, t0), drop), P1 = frame(I0, d(0, t1), drop), P2 = frame(j, d(1, t1), drop), P3 = frame(j, d(1, t0), drop); sq([dn(P0, TH), dn(P3, TH), dn(P2, TH), dn(P1, TH)], P0.n.map(v => -v)); } }
      // 방호벽과 길가 둑
      if (I0 < w0 || i2 > w1) continue;
      for (const sg of [-1, 1]) {
        const E = sg > 0 ? extR : extL; if (E && Math.abs(E[I0] - E[j]) > 2) continue;      // 갈라지는 곳은 비움
        const A1 = frame(I0, sg * W[0][sg > 0 ? 1 : 0], 0), B1 = frame(j, sg * W[1][sg > 0 ? 1 : 0], 0), lp = Q.f[I0] & 8, op = openAt(I0) || openAt(j), kd = lp ? 'rim' : op ? 'lip' : kindOf(I0, sg), at = (F, o, u) => [0, 1, 2].map(c => F.p[c] + F.r[c] * o * sg + F.n[c] * u);
        for (const s of barOf(kd)) for (const rev of s.d ? [0, 1] : [0]) {
          const G = s.gl ? glass : chunk(bars, ck, { uv: 2, color: 3, aEm: 1 }), ua = I0 * Q.ds / s.rep * (s.flip && sg > 0 ? -1 : 1), ub = i2 * Q.ds / s.rep * (s.flip && sg > 0 ? -1 : 1), jj = s.j ? q => s.j * (Math.sin(q * 0.9) + Math.sin(q * 2.3 + sg)) * 0.5 : null;
          for (let e = 0; e < s.p.length - 1; e++) {
            const b = G.c, n0 = s.e[e], na = s.s && e ? s.e[e - 1] : n0, nb = s.s && e < s.e.length - 1 ? s.e[e + 1] : n0, q = (F, k, nn, u, q0) => { const h = s.p[k][1], z = jj && h > 0.3 ? h * (1 + jj(q0)) : h; G.p.push(...at(F, s.p[k][0], z)); let a = n0[0] + nn[0], c = n0[1] + nn[1]; const l = Math.hypot(a, c) * (rev ? -1 : 1); a /= l; c /= l; for (let x = 0; x < 3; x++) G.n.push(F.r[x] * sg * a + F.n[x] * c); if (!s.gl) { G.ex.uv.push(u, s.v[k]); G.ex.color.push(s.t.r, s.t.g, s.t.b); G.ex.aEm.push(s.em || 0); } };
            q(A1, e, na, ua, I0); q(B1, e, na, ub, i2); q(B1, e + 1, nb, ub, i2); q(A1, e + 1, nb, ua, I0);
            if ((sg > 0) !== !!rev) G.i.push(b, b + 2, b + 1, b, b + 3, b + 2); else G.i.push(b, b + 1, b + 2, b, b + 2, b + 3);
          }
        }
        const PD = POST[kd]; if (PD) for (let q = I0; q < i2; q++) { if (Math.floor(q * Q.ds / PD[3]) === Math.floor((q + 1) * Q.ds / PD[3])) continue; const F = frame(loop ? q % n : q, sg * (Q.w[q % n] + (E ? E[q % n] : 0)), 0), u = new THREE.Vector3(...F.n), t = new THREE.Vector3(Q.tx[q % n], Q.ty[q % n], Q.tz[q % n]), m = new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(u, t), u, t); m.setPosition(...at(F, PD[2], 0)); (posts[kd] || (posts[kd] = [])).push(m); }
        // 길가 둑: 길 높이에서 땅까지 부드럽게 이어짐
        if (!lift && !map.float && !lp) { const mid = at(A1, 1.3, 0); if (!other(mid[0], mid[1], mid[2], 1.2, roadId, I0)) { const G = chunk(verge, ck, GA), b = G.c; for (const F of [A1, B1]) for (const [o, u] of [[0, -0.03], [0.75, -0.07], [2.8, -0.95]]) { const p = at(F, o, 0); p[1] += u; const c = gCol(p[0], p[2]); G.p.push(...p); G.n.push(F.r[0] * sg * 0.22, 0.97, F.r[2] * sg * 0.22); G.ex.color.push(c.r, c.g, c.b); G.ex.aMx.push(o < 0.5 ? 0.72 : 0.42, o < 0.5 ? 0.66 : 0.88); } for (const a of [0, 1]) if (sg > 0) G.i.push(b + a, b + 1 + a, b + 4 + a, b + a, b + 4 + a, b + 3 + a); else G.i.push(b + a, b + 4 + a, b + 1 + a, b + a, b + 3 + a, b + 4 + a); } }
      }
    }
  };
  ribbon(S, 0, N, true, S.extL, S.extR, 0);
  for (const b of branches) if (!b.fly) ribbon(b.S, Math.max(0, b.ga - 2), Math.min(b.S.N - 1, b.gb + 2), false, null, null, b.i + 1, b.ga, b.gb, b.ga, b.gb);
  for (const [Mp, mat, cast] of [[road, Look.roadMat(low), 0], [bars, Look.barrierMat(low), 1], [stru, Look.propMat(low), 1], [verge, groundMat, 0]]) for (const G of Mp.values()) if (G.i.length) { const m = stat(new THREE.Mesh(G.geo(), mat)); m.receiveShadow = !low; m.castShadow = !!cast && !low; }
  if (glass.i.length) { const m = stat(new THREE.Mesh(glass.geo(), Look.glassMat())); m.renderOrder = 2; }

  // ---------- 길에 얹는 그림 (노면 단면을 따라 놓음): 출발선 · 출발 칸 · 부스터 판
  const field = new PropField(low, quality === 'mid'), DM = new Mesh3({ color: 3 }), PM = new Mesh3({ color: 3, aPd: 3 });
  const onRoad = (o, e, d, up) => { const f = o.br ? o.br.frame(Math.max(0, o.bs + e), tmp) : frameAt(S, o.s + e, tmp), q = surf(f, d, {}), y = q.y + up; return { p: [f.px + f.rx * d + f.ux * y, f.py + f.ry * d + f.uy * y, f.pz + f.rz * d + f.uz * y], n: [f.ux, f.uy, f.uz].map((v, c) => v * Math.cos(q.a) - [f.rx, f.ry, f.rz][c] * Math.sin(q.a)) }; };
  const patch = (G, o, e0, e1, d0, d1, up, nE, nD, ext) => { const b = G.c; for (let a = 0; a <= nE; a++) for (let c = 0; c <= nD; c++) { const u = c / nD, v = a / nE, F = onRoad(o, e0 + (e1 - e0) * v, d0 + (d1 - d0) * u, up); G.p.push(...F.p); G.n.push(...F.n); ext(u, v); } for (let a = 0; a < nE; a++) for (let c = 0; c < nD; c++) { const i = b + a * (nD + 1) + c, j = i + nD + 1; G.i.push(i, i + 1, j + 1, i, j + 1, j); } };
  { const ink = (r, g, b) => () => DM.ex.color.push(r, g, b), w = frameAt(S, 0, tmp).w - 0.62, n = Math.round(w / 0.62) * 2; for (let y = 0; y < 3; y++) for (let x = 0; x < n; x++) { const c = (x + y) % 2 ? 0.02 : 0.82; patch(DM, { s: 0 }, -1.35 + y * 0.9, -0.45 + y * 0.9, -w + x * 2 * w / n, -w + (x + 1) * 2 * w / n, 0.02, 1, 1, ink(c, c, c)); }
    const wh = ink(0.8, 0.79, 0.75); for (let i = 0; i < 8; i++) { const row = Math.floor(i / 2), col = i % 2, sg = L - 11 - row * 6.5, wd = frameAt(S, sg, tmp).w, d = (col ? 1 : -1) * Math.min(3.2, wd * 0.4); patch(DM, { s: sg }, 1.6, 1.86, d - 1.4, d + 1.4, 0.02, 1, 1, wh); patch(DM, { s: sg }, -1.6, 1.6, d - 1.4, d - 1.2, 0.02, 1, 1, wh); patch(DM, { s: sg }, -1.6, 1.6, d + 1.2, d + 1.4, 0.02, 1, 1, wh); } }
  for (const pd of LAY.pads) { const c = new THREE.Color(th.night ? th.glow : '#ff9a1f'); patch(PM, pd, -2.2, 2.4, pd.d - 1.5, pd.d + 1.5, 0.045, 5, 6, (u, v) => { PM.ex.color.push(c.r, c.g, c.b); PM.ex.aPd.push(u * 2 - 1, v * 4.6, 4.6); }); }
  for (const [G, mt] of [[DM, Look.decalMat()], [PM, Look.padMat()]]) if (G.i.length) { const m = stat(new THREE.Mesh(G.geo(), mt)); m.receiveShadow = !low; m.renderOrder = 1; }

  // ---------- 기둥 (높이 뜬 도로 아래)
  { const ms = []; for (let i = 0; i < CN; i += 12) { if (C.f[i] & (2 | 8) || C.uy[i] < 0.6 || map.float) continue; for (const side of [-0.55, 0.55]) { const x = C.px[i] + C.rx[i] * C.w[i] * side, z = C.pz[i] + C.rz[i] * C.w[i] * side, tp = C.py[i] + C.ry[i] * C.w[i] * side - TH, gy = groundAt(x, z); if (tp - gy < 2.2) continue; let bl = false; near(x, z, 12, k => { if (k !== i && (C.road[k] !== C.road[i] || Math.abs(k - i) > 6 && (C.road[i] || Math.abs(k - i) < N - 6)) && Math.hypot(C.px[k] - x, C.pz[k] - z) < C.w[k] + 1.6 && C.py[k] < tp - 1 && C.py[k] > gy - 1) bl = true; }); if (!bl) ms.push(new THREE.Matrix4().compose(new THREE.Vector3(x, (tp + gy) / 2, z), new THREE.Quaternion(), new THREE.Vector3(1, tp - gy, 1))); } }
    if (ms.length) { const g = new THREE.CylinderGeometry(0.6, 0.82, 1, 12), c = new THREE.Color(th.struct), n = g.attributes.position.count; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).map((_, i) => [c.r, c.g, c.b][i % 3]), 3)); g.setAttribute('kind', new THREE.BufferAttribute(new Float32Array(n), 1)); g.computeBoundingSphere(); group.add(field.add([{ lods: [g, g, g], material: Look.propMat(low) }], ms, !low, !low, { cut: [0.02, 0.001] })); } }
  for (const k in posts) { const [t, h, , , col, kind] = POST[k], g = k === 'bone' ? new THREE.CylinderGeometry(t * 0.8, t, h + 0.7, 7) : new THREE.BoxGeometry(t, h + 0.7, t * 1.2); g.translate(0, (h - 0.7) / 2, 0); const c = new THREE.Color(col), n = g.attributes.position.count; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).map((_, i) => [c.r, c.g, c.b][i % 3]), 3)); g.setAttribute('kind', new THREE.BufferAttribute(new Float32Array(n).fill(kind), 1)); g.computeBoundingSphere(); group.add(field.add([{ lods: [g, g, g], material: Look.propMat(low) }], posts[k], false, !low, { far: low ? 70 : 150, cut: [0.0001, 0] })); }

  // ---------- 하늘 · 빛 · 안개
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1800, 32, 20), Look.skyMat(th, skyT)); sky.renderOrder = -1; sky.frustumCulled = false; group.add(sky); sky.onBeforeRender = (r, s, cam) => { sky.matrixWorld.setPosition(cam.position); sky.modelViewMatrix.multiplyMatrices(cam.matrixWorldInverse, sky.matrixWorld); };
  if (th.far) group.add(Look.farRing(th, cxM, czM, map.float ? radM : radM + 60, map.float ? base - 20 : base, low));
  const fog = new THREE.Fog(th.fog, th.fogNear ?? 90, th.fogFar ?? (map.float ? 1100 : 720)), lights = new THREE.Group();
  lights.add(new THREE.HemisphereLight(new THREE.Color(th.amb.sky).lerp(new THREE.Color('#d8d8d4'), th.night ? 0.1 : 0.4), new THREE.Color(th.amb.low), th.night ? 1.25 : 0.95));
  const sun = Look.makeSun(th, quality); lights.add(sun, sun.target); if (th.night) { const fill = new THREE.DirectionalLight(th.glow, 0.5); fill.position.set(-60, 40, -80); lights.add(fill); } group.add(lights);

  // ---------- 소품
  const wrapS = s => ((s % L) + L) % L, propMats = new Map(), addProp = (path, m) => { if (!propMats.has(path)) propMats.set(path, []); propMats.get(path).push(m); };
  const sets = makeSets(th, map, field, low, quality === 'mid'), sizeCache = new Map();
  async function propSize(path) { if (!sizeCache.has(path)) { const parts = await A.merged('props/' + path + '.glb'), b = new THREE.Box3(); for (const p of parts) { p.geometry.computeBoundingBox(); b.union(p.geometry.boundingBox); } sizeCache.set(path, b); } return sizeCache.get(path); }
  const frameMatrix = (s, d, up, yaw, scale) => {
    const f = typeof s === 'object' ? LAY.at(s, tmp) : frameAt(S, s, tmp), q = surf(f, d, {}), Uv = new THREE.Vector3(f.ux, f.uy, f.uz), Rv = new THREE.Vector3(f.rx, f.ry, f.rz), Tv = new THREE.Vector3(f.tx, f.ty, f.tz), pos = new THREE.Vector3(f.px, f.py, f.pz).addScaledVector(Rv, d).addScaledVector(Uv, q.y);
    if (q.a) { const R2 = Rv.clone().multiplyScalar(Math.cos(q.a)).addScaledVector(Uv, Math.sin(q.a)); Uv.multiplyScalar(Math.cos(q.a)).addScaledVector(Rv, -Math.sin(q.a)); Rv.copy(R2); }
    const mtx = new THREE.Matrix4().makeBasis(Rv.clone().negate(), Uv, Tv); if (yaw) mtx.multiply(new THREE.Matrix4().makeRotationY(yaw)); pos.addScaledVector(Uv, up); mtx.scale(new THREE.Vector3(scale, scale, scale)); mtx.setPosition(pos); return mtx;      // 모델 +X = 왼쪽, +Z = 앞
  };
  for (const rg of LAY.rings) { const b = await propSize(RING), w = LAY.at(rg, tmp).w, sc = (w * 1.6) / Math.max(1, b.max.x - b.min.x); addProp(RING, frameMatrix(rg, 0, -b.min.y * sc - 0.2, 0, sc)); }
  for (const h of LAY.hazards) { const bp = h.type === 'bumper', path = bp ? BUMPER : MINE, b = await propSize(path), sc = bp ? 1.0 : 0.85; addProp(path, frameMatrix(h, h.d, -b.min.y * sc - (bp ? 0 : 0.25), bp ? PI / 2 : 0, sc)); }
  const clearFork = (s, half) => { const n = Math.ceil(half / S.ds), i0 = Math.round(s / S.ds); for (let k = -n; k <= n; k++) { const i = (i0 + k + N * 4) % N; if (S.extL[i] > 0.3 || S.extR[i] > 0.3) return false; } return true; };
  // 문: 첫 구간은 출발/결승선 위, 나머지는 구간 시작
  for (const mk of S.marks) if (mk.seg.gate) { const first = mk === S.marks[0], s = first ? 0 : mk.s0 + 2, f = frameAt(S, s, tmp), hw = f.w + 1.5; if (!clearFork(s, 2)) continue; const m = frameMatrix(s, 0, 0, 0, 1); for (const o of gateGeo(th, hw, first, map.name, low)) { o.matrixAutoUpdate = false; o.matrix.copy(m); o.castShadow = !low; o.receiveShadow = !low; group.add(o); } }
  buildTunnels({ S, N, L, group, th, map, low, other, clearFork, groundAt });
  // 굽은 길 바깥 화살 표지판 · 타이어 더미 · 출발 직선 깃발 · 갈림길 코
  { const put = (n, s, sg, off, yaw, sc = 1, up = 0) => { const f = frameAt(S, s, tmp); if (f.f & (1 | 2 | 8 | 16) || f.uy < 0.8 || !clearFork(s, 2)) return; const d = sg * (f.w + off), x = f.px + f.rx * d, z = f.pz + f.rz * d; if (other(x, f.py, z, 1.8, 0, Math.round(wrapS(s) / S.ds), 9)) return; sets.put(n, frameMatrix(s, d, up, yaw, sc)); };
    for (const mk of S.marks) { const seg = mk.seg; if (!seg.turn || Math.abs(seg.turn) < 45 || seg.loop || seg.pipe) continue; const len = mk.s1 - mk.s0, kk = Math.sign(frameAt(S, mk.s0 + len * 0.5, tmp).k) || Math.sign(seg.turn), n = Math.max(2, Math.min(7, Math.round(len / 15))); for (let i = 0; i < n; i++) { const s = mk.s0 + len * (0.1 + 0.72 * i / (n - 1)); put(kk > 0 ? 'arrR' : 'arrL', s, -kk, 1.15, PI - kk * 0.55, 1.12, 0.1); } }
    for (let q = -40; q <= 64; q += 9) if (Math.abs(frameAt(S, wrapS(q), tmp).k) < 0.004) for (const sg of [-1, 1]) put('flag', wrapS(q), sg, 1.3, sg > 0 ? 0 : PI);
    for (const b of branches) if (!b.fly) for (const [m, dir] of [[b.m0, 1], [b.m1, -1]]) { const f = frameAt(S, m + dir * 2.4, tmp); sets.put('tyres', frameMatrix(m + dir * 2.4, b.side * (f.w + 0.75), 0, PI / 2, 1.2)); if (dir > 0) for (let e = 6; e < 34; e += 2) { const g = frameAt(S, m + e, tmp), d = b.side * (g.w + 2.3), x = g.px + g.rx * d, z = g.pz + g.rz * d; let ok = true; near(x, z, 14, i => { if (Math.hypot(C.px[i] - x, C.pz[i] - z) < C.w[i] + 2) ok = false; }); if (ok) { sets.put(b.side > 0 ? 'arrR' : 'arrL', frameMatrix(m + e, d, 0.1, PI, 0.9)); break; } } } }
  const movers = buildMovers(LAY, map, th, quality); group.add(movers.group);
  const bx = { minx, maxx, minz, maxz, miny, maxy }, land = buildLandmarks({ map, th, S, C, near, groundAt, roadClear: (x, z, r) => clearB(x, z, r) && roadClear(x, z, r), R, quality, box: bx, base }); group.add(land.group);
  // 장치(바람개비 등)가 서 있는 길가는 비워 둠
  const spots = []; for (const m of LAY.movers) { const o = e => m.br ? { br: m.br, bs: Math.max(0, m.bs + e) } : { s: wrapS(m.s + e), br: null }; if (m.type === 'wind') { const n = Math.max(2, Math.round(m.len / 22)); for (let i = 0; i < n; i++) spots.push(LAY.at(o(-m.len / 2 + m.len * (i + 0.5) / n), {})); } else if (['pend', 'press', 'gate', 'spin'].includes(m.type)) spots.push(LAY.at(o(0), {})); }
  const edge = []; for (const f of spots) for (const k of [-1, 1]) edge.push([f.px + f.rx * k * (f.w + 1.5), f.pz + f.rz * k * (f.w + 1.5)]);
  placeScenery({ th, map, S, C, near, groundAt, dist: distAt, R, quality, sets, land, box: bx, blocks, moverClear: (x, z, r) => edge.every(e => Math.hypot(e[0] - x, e[1] - z) > r) && clearB(x, z, 0.5) });
  // 점프 구간 아래의 물 · 산 · 용암
  if (map.pond || th.skyMode === 'cave') for (const [g0, g1] of LAY.gaps) { const f = frameAt(S, (g0 + g1) / 2, tmp), wg = new THREE.Mesh(new THREE.CircleGeometry(27, 44).rotateX(-PI / 2), Look.waterMat(th.skyMode === 'cave' ? 'lava' : th.pond || '#3a88a8')); wg.material.color.set(th.pond || '#2f7f9c'); wg.position.set(f.px, groundAt(f.px, f.pz) + 0.3, f.pz); stat(wg); }
  const propGroup = new THREE.Group(); group.add(propGroup); sets.flush(propGroup);
  await Promise.all([...propMats].map(async ([path, ms]) => { propGroup.add(field.add(await A.lodded('props/' + path + '.glb'), ms, !low, !low)); }));

  // 미니맵용 점
  const mini = []; for (let i = 0; i < N; i += 3) mini.push([S.px[i], S.pz[i], S.py[i]]);
  const miniB = branches.filter(b => !b.fly).map(b => { const a = []; for (let i = b.ga; i <= b.gb; i += 3) a.push([b.S.px[i], b.S.pz[i], b.S.py[i]]); return a; });
  return { ...LAY, map, theme: th, sun, field, group, fog, base, groundAt, mini, miniB, moversFx: movers, land, bounds: bx, isOpen(s) { const f = frameAt(S, s, tmp); return (f.f & 1) !== 0; } };
}

// ---------------------------------------------------------------- 굴: 길을 따라 휘는 아치. rock 바위굴 · vessel 혈관 · myelin 말이집(빛 고리) · glass 바닷속 유리굴
function buildTunnels({ S, N, L, group, th, map, low, other, clearFork, groundAt }) {
  const run = [], K = 15;
  for (const mk of S.marks) { const g = mk.seg; if (!g.tunnel) continue; const kind = /myelin/.test(g.tunnel) ? 'myelin' : /artery/.test(g.tunnel) ? 'vessel' : th.skyMode === 'sea' ? 'glass' : 'rock', len = mk.s1 - mk.s0, rs = g.tunnelAt ? g.tunnelAt.map(t => [mk.s0 + len * t - 11, mk.s0 + len * t + 11]) : [[mk.s0 + 2, mk.s1 - 2]];
    for (const [a, b] of rs) { let cur = null; for (let s = a; s <= b + 0.01; s += 2) { const f = frameAt(S, s, {}), W = f.w + 2.6, i = Math.round((((s % L) + L) % L) / S.ds) % N; let ok = clearFork(s, 3) && !(f.f & 10); if (ok) for (const q of [-1, 1]) if (other(f.px + f.rx * q * W, f.py, f.pz + f.rz * q * W, 0.8, 0, i, 9)) ok = false; if (ok) { if (!cur) run.push(cur = { kind, f: [] }); cur.f.push([s, f]); } else cur = null; } } }
  const list = run.filter(r => r.f.length > 4); if (!list.length) return;
  const T = new Mesh3({ color: 3, kind: 1 }), G = new Mesh3({}), P = th.pal, col = new THREE.Color(), rockC = new THREE.Color(P.rock), rock2 = new THREE.Color(P.rock2), vein = new THREE.Color(P.vein), glow = new THREE.Color(th.glow), pale = new THREE.Color(th.night ? '#9aa4c8' : '#e0d4c4');
  for (const { kind, f: F } of list) {
    const prof = (f, out) => { const hw = f.w + 1.15 + out, h = Math.max(7.4, f.w * 0.98) + out, o = []; for (let i = 0; i <= K; i++) { const t = i / K, a = PI * (1 - t); o.push([Math.cos(a) * hw * (1 + 0.06 * Math.sin(a) ** 2), i === 0 || i === K ? -0.9 : 1.2 + Math.pow(Math.sin(a), 0.72) * (h - 1.2)]); } return o; };
    const rough = kind === 'rock' ? 1 : 0, at = (f, x, y) => [f.px + f.rx * x + f.ux * y, f.py + f.ry * x + f.uy * y, f.pz + f.rz * x + f.uz * y];
    const shell = (out, dir, M3, cf, kd) => {       // dir -1 안을 봄, 1 밖을 봄
      const b = M3.c; F.forEach(([s, f], j) => { const q = prof(f, out); q.forEach(([x, y], i) => { const jit = rough ? (out > 0.5 ? 0.9 : -0.0) * (0.5 + 0.5 * Math.sin(s * 0.7 + i * 1.9) * Math.sin(i * 2.3 + s * 0.31)) + (out > 0.5 ? 0 : 0.22 * (1 + Math.sin(s * 1.3 + i * 2.7))) : 0, a = PI * (1 - i / K); M3.p.push(...at(f, x + Math.cos(a) * jit, y + Math.sin(a) * jit)); const nx = Math.cos(a) * dir, ny = Math.sin(a) * dir; M3.n.push(f.rx * nx + f.ux * ny, f.ry * nx + f.uy * ny, f.rz * nx + f.uz * ny); if (cf) { const c = cf(i, j, s, y); M3.ex.color.push(c.r, c.g, c.b); M3.ex.kind.push(kd); } }); });
      const w = K + 1; for (let j = 0; j < F.length - 1; j++) for (let i = 0; i < K; i++) { const a = b + j * w + i, c = a + w; if (dir < 0) M3.i.push(a, a + 1, c + 1, a, c + 1, c); else M3.i.push(a, c + 1, a + 1, a, c, c + 1); }
    };
    const ring = (j, r0, r1, len, c, kd) => { const [s, f] = F[Math.max(0, Math.min(F.length - 1, j))], A1 = prof(f, r0), B1 = prof(f, r1), b = T.c, tv = [f.tx, f.ty, f.tz]; for (const e of [-len / 2, len / 2]) for (const [Q, k] of [[A1, 0], [B1, 1]]) Q.forEach(([x, y], i) => { const p = at(f, x, y), a = PI * (1 - i / K); T.p.push(p[0] + tv[0] * e, p[1] + tv[1] * e, p[2] + tv[2] * e); const d = Math.sign(e) * 0.75, nn = k ? 0.6 : -0.6, v = [0, 1, 2].map(z => tv[z] * d + ([f.rx, f.ry, f.rz][z] * Math.cos(a) + [f.ux, f.uy, f.uz][z] * Math.sin(a)) * nn), l = Math.hypot(...v); T.n.push(v[0] / l, v[1] / l, v[2] / l); T.ex.color.push(c.r, c.g, c.b); T.ex.kind.push(kd); });
      const w = K + 1; for (let i = 0; i < K; i++) { const a = b + i, B2 = a + w, C2 = a + 2 * w, D2 = a + 3 * w; T.i.push(a, B2 + 1, a + 1, a, B2, B2 + 1, C2, C2 + 1, D2 + 1, C2, D2 + 1, D2, a, a + 1, C2 + 1, a, C2 + 1, C2, B2, D2 + 1, B2 + 1, B2, D2, D2 + 1); } };
    const n = F.length, step = m => { const o = []; for (let j = 0; j < n; j += m) o.push(j); return o; };
    if (kind === 'glass') { shell(0, -1, G); shell(0.05, 1, G); for (const j of step(4)) ring(j, -0.12, 0.22, 0.4, pale, 1); for (const j of [0, n - 1]) ring(j, -0.3, 0.7, 1, glow, 8); }
    else {
      const dk = low ? 0.5 : 0.8, cf = kind === 'rock' ? (i, j, s, y) => col.copy(rock2).lerp(rockC, 0.45 + 0.45 * Math.sin(y * 1.4 + s * 0.12)).multiplyScalar(dk) : kind === 'vessel' ? (i, j, s) => col.copy(vein).lerp(pale, 0.2 + 0.12 * Math.sin(s * 1.1)).multiplyScalar(dk) : () => col.copy(rock2).lerp(pale, 0.2).multiplyScalar(dk);
      shell(0, -1, T, cf, kind === 'rock' ? 4 : 0.5); shell(1.3, 1, T, kind === 'rock' ? (i, j, s, y) => col.copy(rock2).lerp(rockC, 0.5 + 0.4 * Math.sin(y * 1.4)) : kind === 'vessel' ? () => col.copy(vein) : () => col.copy(pale).multiplyScalar(0.7), kind === 'rock' ? 4 : 0.5);
      for (const j of [0, n - 1]) ring(j, -0.35, 1.9, 1.5, kind === 'rock' ? rockC : kind === 'vessel' ? pale : rockC, kind === 'rock' ? 4 : 0);
      if (kind === 'vessel') for (const j of step(3)) ring(j, -0.24, 0.1, 0.5, new THREE.Color(P.vein).multiplyScalar(0.8), 0.5);
      if (kind === 'myelin') for (const j of step(3)) { ring(j, -0.2, 0.1, 0.9, pale, 1); ring(j, -0.26, -0.1, 0.28, j % 2 ? glow : new THREE.Color(P.flower[1]), 8); }
      else for (const j of step(5)) { const [, f] = F[j]; for (const q of [-1, 1]) { const g = prof(f, -0.14)[q < 0 ? 4 : K - 4], b = T.c, c = new THREE.Color(kind === 'rock' ? '#ffc070' : '#ffd8c0'); for (const [e, u] of [[-0.7, -0.16], [0.7, -0.16], [0.7, 0.16], [-0.7, 0.16]]) { const p = at(f, g[0], g[1] + u); T.p.push(p[0] + f.tx * e, p[1] + f.ty * e, p[2] + f.tz * e); T.n.push(-f.rx * q, -f.ry * q, -f.rz * q); T.ex.color.push(c.r, c.g, c.b); T.ex.kind.push(8); } if (q > 0) T.i.push(b, b + 1, b + 2, b, b + 2, b + 3); else T.i.push(b, b + 2, b + 1, b, b + 3, b + 2); } }
    }
  }
  if (T.i.length) { const m = new THREE.Mesh(T.geo(), Look.propMat(low)); m.castShadow = m.receiveShadow = !low; m.matrixAutoUpdate = false; group.add(m); }
  if (G.i.length) { const m = new THREE.Mesh(G.geo(), Look.glassMat()); m.renderOrder = 3; m.matrixAutoUpdate = false; group.add(m); }
}
