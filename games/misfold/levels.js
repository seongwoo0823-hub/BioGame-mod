/* MISFOLD : RESISTANCE — 레벨 생성기
   높이가 있는 격자 맵(칸 = 2m). 방·복도·계단·산성 웅덩이·리프트·다리·문·열쇠문·비밀 구역·함정 벽장을 만든다.
   같은 챕터는 항상 같은 맵(고정 시드). 브라우저와 node 양쪽에서 돈다. */
(function (root) {
'use strict';

const S = 2;                 // 칸 크기(m)
const STEP = 0.55;           // 걸어서 오를 수 있는 높이
const JUMP_UP = 1.25;        // 점프로 오를 수 있는 높이
const CROUCH_H = 1.05;       // 앉아서 지날 수 있는 높이

const TEX = ['none', 'wall', 'wall2', 'accent', 'trim', 'door', 'lockB', 'lockY', 'lockR', 'floor', 'floor2', 'ceil', 'light',
  'acid', 'crate', 'tank', 'swoff', 'swon', 'flesh', 'comp', 'exit', 'sky', 'ice', 'secret', 'pillar', 'lift', 'bench', 'beam', 'vent', 'rock', 'snow', 'server'];
const T = {}; TEX.forEach((n, i) => { T[n] = i; });

function RNG(seed) {
  let a = seed >>> 0;
  const f = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.i = (n) => Math.floor(f() * n);
  f.r = (lo, hi) => lo + f() * (hi - lo);
  f.ri = (lo, hi) => lo + Math.floor(f() * (hi - lo + 1));
  f.pick = (arr) => arr[Math.floor(f() * arr.length)];
  f.chance = (p) => f() < p;
  f.wpick = (obj) => { let s = 0; for (const k in obj) s += obj[k]; let r = f() * s; for (const k in obj) { r -= obj[k]; if (r <= 0) return k; } return Object.keys(obj)[0]; };
  f.shuffle = (arr) => { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); const t = arr[i]; arr[i] = arr[j]; arr[j] = t; } return arr; };
  return f;
}

// =========================================================================
// 챕터 설정
// =========================================================================
const CH_CFG = [
  { seed: 9101, mx: 4, my: 4, M: 18, keys: ['B'], boss: 'warden', theme: 0,
    pool: { husk: 5, guard: 5, trooper: 3, spitter: 3, crawler: 2 }, dens: 0.85,
    tpl: { pillars: 3, pool: 2, sunken: 2, raised: 3, crates: 3, lab: 3, twotier: 2 },
    weapons: [['shotgun', 0], ['chaingun', 1]], secretN: 3, logSecret: false, dark: 0.25, stalker: false, sky: 0 },
  { seed: 2207, mx: 4, my: 5, M: 18, keys: ['B', 'Y'], boss: 'queen', theme: 1,
    pool: { husk: 3, guard: 2, trooper: 3, spitter: 5, crawler: 5, brute: 3, floater: 1 }, dens: 1.15,
    tpl: { pillars: 2, pool: 5, sunken: 3, raised: 2, crates: 2, lab: 3, twotier: 2, hive: 3 },
    weapons: [['sshotgun', 0], ['chaingun', 0]], secretN: 4, logSecret: true, dark: 0.3, stalker: true, sky: 0 },
  { seed: 3313, mx: 5, my: 4, M: 18, keys: ['B', 'Y', 'R'], boss: 'colossus', theme: 2,
    pool: { husk: 2, trooper: 3, spitter: 4, crawler: 3, brute: 4, floater: 3, gunner: 3, mother: 1 }, dens: 1.25,
    tpl: { pillars: 3, pool: 2, sunken: 3, raised: 3, crates: 3, cryo: 4, twotier: 3, outdoor: 1 },
    weapons: [['launcher', 0], ['sshotgun', 0]], secretN: 4, logSecret: false, dark: 0.3, stalker: true, sky: 0.12 },
  { seed: 4421, mx: 5, my: 5, M: 18, keys: ['B', 'Y', 'R'], boss: 'overmind', theme: 3,
    pool: { trooper: 3, spitter: 3, crawler: 2, brute: 3, floater: 3, gunner: 4, knight: 2, mother: 2 }, dens: 1.35,
    tpl: { pillars: 2, pool: 2, sunken: 2, raised: 3, crates: 2, server: 5, twotier: 3, lab: 2 },
    weapons: [['plasma', 0], ['launcher', 0]], secretN: 5, logSecret: true, dark: 0.35, stalker: true, sky: 0 },
  { seed: 5531, mx: 5, my: 5, M: 18, keys: ['B', 'Y', 'R'], boss: 'apex', theme: 4,
    pool: { spitter: 3, crawler: 3, brute: 4, floater: 3, gunner: 3, knight: 4, mother: 2 }, dens: 1.45,
    tpl: { pillars: 2, pool: 3, sunken: 3, raised: 2, hive: 5, twotier: 2, outdoor: 3, crates: 1 },
    weapons: [['sterilizer', 1], ['plasma', 0]], secretN: 5, logSecret: false, dark: 0.3, stalker: false, sky: 0.25 }
];

// 몬스터 '비용'과 키(배치 판단용). 실제 능력치는 game.js
const MOB_COST = { husk: 1, guard: 1, trooper: 1.5, spitter: 2, crawler: 1.2, brute: 3.5, floater: 5, gunner: 3, knight: 8, mother: 7, stalker: 0 };
const MOB_TALL = { husk: 1.9, guard: 1.9, trooper: 1.9, spitter: 2.0, crawler: 0.9, brute: 2.1, floater: 2.4, gunner: 2.0, knight: 2.8, mother: 2.6, stalker: 2.4 };
const MOB_FLY = { floater: 1, mother: 1 };
const MOB_HP = { husk: 50, guard: 30, trooper: 40, spitter: 70, crawler: 35, brute: 170, floater: 380, gunner: 80, knight: 700, mother: 400, stalker: 0 };
const DIFF_MUL = { easy: 0.6, normal: 1.0, hard: 1.35, nightmare: 1.45 };

// =========================================================================
// 생성
// =========================================================================
function generate(chIdx, diff) {
  const cfg = CH_CFG[chIdx];
  const rng = RNG(cfg.seed);
  const M = cfg.M, W = cfg.mx * M + 2, H = cfg.my * M + 2;
  const N = W * H;
  const L = {
    ch: chIdx, theme: cfg.theme, W, H, S,
    solid: new Uint8Array(N).fill(1),   // 1 벽, 3 유리(부술 수 있음)
    fl: new Float32Array(N), ce: new Float32Array(N),
    haz: new Uint8Array(N),             // 1 산성, 2 얼음
    sky: new Uint8Array(N),
    wt: new Uint8Array(N).fill(T.wall), ft: new Uint8Array(N).fill(T.floor), ct: new Uint8Array(N).fill(T.ceil), st: new Uint8Array(N), // st: 계단 옆면 재질
    lt: new Float32Array(N).fill(0.4), lch: new Uint8Array(N),   // 밝기, 깜빡임 채널
    rm: new Int16Array(N).fill(-1), door: new Int16Array(N).fill(-1), mov: new Int16Array(N).fill(-1), sec: new Int16Array(N).fill(-1),
    exitc: new Uint8Array(N),
    rooms: [], edges: [], doors: [], movers: [], glass: [], switches: [], triggers: [], secrets: [], things: [],
    start: null, exitPad: [], bossRoom: -1, keys: cfg.keys.slice(), lights: [], boss: cfg.boss
  };
  const id = (x, y) => y * W + x;
  const inb = (x, y) => x > 0 && y > 0 && x < W - 1 && y < H - 1;
  L.id = id;

  // ---------------- 1. 방 배치 (매크로 격자) ----------------
  const macro = [];           // macro[mj][mi] = room index
  for (let j = 0; j < cfg.my; j++) macro.push(new Array(cfg.mx).fill(-1));
  // 보스 방: 시작 반대쪽 모서리에 2칸 크기
  const startCorner = [0, 0];
  const bossW = 2, bossH = (chIdx >= 3) ? 2 : 1;
  const bmi = cfg.mx - bossW, bmj = cfg.my - bossH;
  function addRoom(mi, mj, sw, sh, big) {
    const ox = mi * M + 1, oy = mj * M + 1, aw = sw * M, ah = sh * M;
    const pad = 2;
    let w, h;
    if (big) { w = aw - 2 * pad - 2; h = ah - 2 * pad - 2; }
    else {
      const small = rng.chance(0.18);
      w = small ? rng.ri(5, 7) : rng.ri(8, aw - 2 * pad - 2);
      h = small ? rng.ri(5, 7) : rng.ri(8, ah - 2 * pad - 2);
    }
    const x0 = ox + pad + rng.i(aw - 2 * pad - w + 1), y0 = oy + pad + rng.i(ah - 2 * pad - h + 1);
    const r = { i: L.rooms.length, mi, mj, sw, sh, x0, y0, x1: x0 + w - 1, y1: y0 + h - 1, w, h, h0: 0, ceil: 4, ents: [], nb: [], tpl: 'plain', light: 0.6, lch: 0, big: !!big, depth: 0, region: 0 };
    L.rooms.push(r);
    for (let j = 0; j < sh; j++) for (let i = 0; i < sw; i++) macro[mj + j][mi + i] = r.i;
    return r;
  }
  const bossRoom = addRoom(bmi, bmj, bossW, bossH, true);
  for (let mj = 0; mj < cfg.my; mj++) for (let mi = 0; mi < cfg.mx; mi++) if (macro[mj][mi] < 0) addRoom(mi, mj, 1, 1, false);
  const startRoom = L.rooms[macro[startCorner[1]][startCorner[0]]];
  L.bossRoom = bossRoom.i;

  // ---------------- 2. 연결 그래프 ----------------
  const adj = new Map();
  const key2 = (a, b) => a < b ? a + ',' + b : b + ',' + a;
  for (let mj = 0; mj < cfg.my; mj++) for (let mi = 0; mi < cfg.mx; mi++) {
    const a = macro[mj][mi];
    if (mi + 1 < cfg.mx) { const b = macro[mj][mi + 1]; if (a !== b) adj.set(key2(a, b), { a: Math.min(a, b), b: Math.max(a, b), dir: 'h', mi, mj }); }
    if (mj + 1 < cfg.my) { const b = macro[mj + 1][mi]; if (a !== b) adj.set(key2(a, b), { a: Math.min(a, b), b: Math.max(a, b), dir: 'v', mi, mj }); }
  }
  // 경계 후보 (보스 방 연결은 하나만)
  const cand = [...adj.values()];
  const inTree = new Set([startRoom.i]);
  const chosen = [];
  const isBoss = (r) => r === bossRoom.i;
  while (inTree.size < L.rooms.length - 1) {
    const opts = cand.filter((e) => !isBoss(e.a) && !isBoss(e.b) && (inTree.has(e.a) !== inTree.has(e.b)));
    if (!opts.length) break;
    const e = rng.pick(opts);
    chosen.push(e); inTree.add(e.a); inTree.add(e.b);
  }
  // 추가 순환 통로
  for (const e of cand) {
    if (chosen.includes(e) || isBoss(e.a) || isBoss(e.b)) continue;
    if (rng.chance(0.32)) { e.loop = true; chosen.push(e); }
  }
  // 보스 방: 시작에서 가장 먼 이웃 하나
  const dist0 = bfsRooms(L.rooms.length, chosen, startRoom.i);
  const bossOpts = cand.filter((e) => (isBoss(e.a) || isBoss(e.b)));
  bossOpts.sort((p, q) => dist0[(isBoss(p.a) ? p.b : p.a)] - dist0[(isBoss(q.a) ? q.b : q.a)]);
  const bossEdge = bossOpts[bossOpts.length - 1];
  bossEdge.boss = true; chosen.push(bossEdge);

  function bfsRooms(n, edges, src) {
    const d = new Array(n).fill(1e9); d[src] = 0; const q = [src];
    while (q.length) { const u = q.shift(); for (const e of edges) { const v = e.a === u ? e.b : e.b === u ? e.a : -1; if (v >= 0 && d[v] > d[u] + 1) { d[v] = d[u] + 1; q.push(v); } } }
    return d;
  }

  // ---------------- 3. 복도 경로 계획 ----------------
  for (const e of chosen) {
    const A = L.rooms[e.a], B = L.rooms[e.b];
    const wid = e.boss ? 3 : (rng.chance(0.25) ? 3 : 2);
    e.wid = wid;
    const path = planCorridor(A, B, e, wid);
    e.path = path; e.len = path.length;
    e.idx = L.edges.length; L.edges.push(e);
    A.nb.push(e.idx); B.nb.push(e.idx);
  }
  function planCorridor(A, B, e, wid) {
    // 중심선 칸 목록 (A 바깥 첫 칸 → B 바깥 첫 칸). 폭은 진행 방향의 옆으로 붙인다.
    const pts = [];
    if (e.dir === 'h') {           // A 왼쪽, B 오른쪽 (a<b 보장 안 됨 → 좌표로 판단)
      let L1 = A, R1 = B; if (A.x0 > B.x0) { L1 = B; R1 = A; }
      const lo = Math.max(L1.y0, R1.y0), hi = Math.min(L1.y1, R1.y1) - wid + 1;
      if (hi >= lo + 1) {
        const y = rng.ri(lo + 1, Math.max(lo + 1, hi - 1));
        for (let x = L1.x1 + 1; x <= R1.x0 - 1; x++) pts.push([x, y, 'h']);
      } else {
        e.wid = wid = 2;
        const ya = rng.ri(L1.y0 + 1, L1.y1 - wid), yb = rng.ri(R1.y0 + 1, R1.y1 - wid);
        const xm = (e.mi + 1) * M;
        for (let x = L1.x1 + 1; x <= xm; x++) pts.push([x, ya, 'h']);
        const sy = yb > ya ? 1 : -1;
        if (ya !== yb) for (let y = ya + sy; ; y += sy) { pts.push([xm, y, 'v']); if (y === yb) break; }
        for (let x = xm + 1; x <= R1.x0 - 1; x++) pts.push([x, yb, 'h']);
      }
      if (L1 !== A) pts.reverse();
    } else {
      let T1 = A, B1 = B; if (A.y0 > B.y0) { T1 = B; B1 = A; }
      const lo = Math.max(T1.x0, B1.x0), hi = Math.min(T1.x1, B1.x1) - wid + 1;
      if (hi >= lo + 1) {
        const x = rng.ri(lo + 1, Math.max(lo + 1, hi - 1));
        for (let y = T1.y1 + 1; y <= B1.y0 - 1; y++) pts.push([x, y, 'v']);
      } else {
        e.wid = wid = 2;
        const xa = rng.ri(T1.x0 + 1, T1.x1 - wid), xb = rng.ri(B1.x0 + 1, B1.x1 - wid);
        const ym = (e.mj + 1) * M;
        for (let y = T1.y1 + 1; y <= ym; y++) pts.push([xa, y, 'v']);
        const sx = xb > xa ? 1 : -1;
        if (xa !== xb) for (let x = xa + sx; ; x += sx) { pts.push([x, ym, 'h']); if (x === xb) break; }
        for (let y = ym + 1; y <= B1.y0 - 1; y++) pts.push([xb, y, 'v']);
      }
      if (T1 !== A) pts.reverse();
    }
    return pts;
  }
  // 복도 칸 펼치기 (폭) : 진행 방향 'h' → 아래쪽(+y)으로, 'v' → 오른쪽(+x)으로 폭을 붙임
  function corridorCells(e) {
    const out = new Map();
    e.path.forEach(([x, y, d], t) => {
      for (let k = 0; k < e.wid; k++) {
        for (const [cx, cy] of (d === 'h' ? [[x, y + k]] : [[x + k, y]])) {
          const i = id(cx, cy); if (!out.has(i) || out.get(i) > t) out.set(i, t);
        }
        // 꺾이는 곳 모서리 채우기
        if (t > 0 && e.path[t - 1][2] !== d) for (let a = 0; a < e.wid; a++) for (let b = 0; b < e.wid; b++) { const i = id(x + a, y + b); if (!out.has(i)) out.set(i, t); }
      }
    });
    return out;
  }

  // ---------------- 4. 방 높이 ----------------
  {
    const order = [startRoom.i]; startRoom.h0 = 0; const seen = new Set(order);
    const dd = bfsRooms(L.rooms.length, chosen, startRoom.i);
    L.rooms.forEach((r) => { r.depth = dd[r.i]; });
    while (order.length < L.rooms.length) {
      let progressed = false;
      for (const e of chosen) {
        const u = seen.has(e.a) ? e.a : seen.has(e.b) ? e.b : -1, v = u === e.a ? e.b : e.a;
        if (u < 0 || seen.has(v)) continue;
        const maxd = Math.max(0, Math.floor((e.len - 1) * 0.4 * 2) / 2);
        let d = rng.pick([-2, -1.5, -1, -0.5, 0, 0, 0.5, 1, 1.5, 2]);
        d = Math.max(-maxd, Math.min(maxd, d));
        let h = L.rooms[u].h0 + d; h = Math.max(-2, Math.min(4, h));
        L.rooms[v].h0 = h; seen.add(v); order.push(v); progressed = true;
      }
      if (!progressed) break;
    }
    // 순환 통로 높이 맞추기: 경사가 너무 크면 순환을 막는다
    for (const e of chosen) {
      const dh = Math.abs(L.rooms[e.a].h0 - L.rooms[e.b].h0);
      if (dh > (e.len - 1) * 0.4) e.blocked = true;
    }
  }
  const edges = L.edges.filter((e) => !e.blocked);
  L.edges = edges; edges.forEach((e, i) => { e.idx = i; });
  L.rooms.forEach((r) => { r.nb = []; });
  edges.forEach((e) => { L.rooms[e.a].nb.push(e.idx); L.rooms[e.b].nb.push(e.idx); });

  // ---------------- 5. 방 파기 + 기본 속성 ----------------
  const TH = THEMES_GEN[cfg.theme];
  L.rooms.forEach((r) => {
    r.ceil = r.h0 + (r.big ? rng.pick([7, 8]) : rng.pick([3.5, 4, 4.5, 5, 6, 7]));
    if (r.w <= 6 || r.h <= 6) r.ceil = r.h0 + rng.pick([3.5, 4]);
    r.light = rng.chance(cfg.dark) ? rng.r(0.16, 0.26) : rng.r(0.45, 0.85);
    r.lch = rng.chance(0.22) ? 1 + rng.i(5) : 0;
    r.wall = rng.pick(TH.walls); r.floor = rng.pick(TH.floors); r.ceilT = TH.ceil;
    for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) {
      const i = id(x, y);
      L.solid[i] = 0; L.fl[i] = r.h0; L.ce[i] = r.ceil; L.rm[i] = r.i; L.lt[i] = r.light; L.lch[i] = r.lch;
      L.ft[i] = r.floor; L.ct[i] = r.ceilT;
    }
    // 방을 둘러싼 벽 재질
    for (let y = r.y0 - 1; y <= r.y1 + 1; y++) for (let x = r.x0 - 1; x <= r.x1 + 1; x++) {
      const i = id(x, y); if (L.solid[i]) L.wt[i] = r.wall;
    }
  });

  // ---------------- 6. 진행 구역(열쇠) ----------------
  // 시작→보스 경로 위의 통로 중에서 잠글 문을 고른다.
  {
    const nR = L.rooms.length;
    const prev = new Array(nR).fill(-1), pe = new Array(nR).fill(-1), d = new Array(nR).fill(1e9);
    d[startRoom.i] = 0; const q = [startRoom.i];
    while (q.length) { const u = q.shift(); for (const ei of L.rooms[u].nb) { const e = edges[ei]; const v = e.a === u ? e.b : e.a; if (d[v] > d[u] + 1) { d[v] = d[u] + 1; prev[v] = u; pe[v] = ei; q.push(v); } } }
    const path = []; let c = bossRoom.i; while (c !== startRoom.i && c >= 0) { path.unshift(pe[c]); c = prev[c]; }
    L.mainPath = path.slice();
    // 마지막 통로는 보스 문. 열쇠 문은 그 앞쪽 통로들 중에서 고르게.
    const nk = cfg.keys.length;
    const candEdges = path.slice(0, -1);
    const locks = [];
    for (let k = 0; k < nk; k++) {
      const pos = Math.min(candEdges.length - 1, Math.max(k, Math.round((k + 1) * candEdges.length / (nk + 1))));
      if (pos >= 0 && !locks.includes(candEdges[pos])) locks.push(candEdges[pos]);
    }
    // 순환 통로가 잠금을 우회하면 안 된다 → 구역 계산 후 우회 통로 차단
    locks.forEach((ei, k) => { edges[ei].lock = cfg.keys[k]; edges[ei].lockOrder = k; });
    const bossE = edges[path[path.length - 1]]; bossE.bossDoor = true;
    // 구역: 잠금 통로를 끊고 시작에서 퍼진다. 우회가 생기면 해당 순환 통로를 막는다.
    for (let iter = 0; iter < 20; iter++) {
      const region = computeRegions();
      let bad = false;
      for (const e of edges) {
        if (e.blocked || e.lock || e.bossDoor || !e.loop) continue;
        if (region[e.a] !== region[e.b]) { e.blocked = true; bad = true; }
      }
      if (!bad) { L.rooms.forEach((r) => { r.region = region[r.i]; }); break; }
      L.rooms.forEach((r) => { r.nb = r.nb.filter((ei) => !edges[ei].blocked); });
    }
    function computeRegions() {
      const reg = new Array(nR).fill(-1);
      let cur = 0; const seeds = [startRoom.i];
      const flood = (s, rg) => { const st = [s]; reg[s] = rg; while (st.length) { const u = st.pop(); for (const ei of L.rooms[u].nb) { const e = edges[ei]; if (e.blocked || e.loop) continue; const v = e.a === u ? e.b : e.a; if (reg[v] >= 0) continue; if (e.lock || e.bossDoor) continue; reg[v] = rg; st.push(v); } } };
      flood(startRoom.i, 0);
      // 잠금 순서대로 다음 구역
      const lockEs = edges.filter((e) => e.lock && !e.blocked).sort((p, q) => p.lockOrder - q.lockOrder);
      for (const e of lockEs) { cur++; const v = reg[e.a] >= 0 && reg[e.b] < 0 ? e.b : reg[e.b] >= 0 && reg[e.a] < 0 ? e.a : -1; if (v >= 0) flood(v, cur); }
      const be = edges.find((e) => e.bossDoor); cur++;
      if (be) { const v = reg[be.a] < 0 ? be.a : be.b; if (reg[v] < 0) reg[v] = cur; }
      for (let i = 0; i < nR; i++) if (reg[i] < 0) reg[i] = cur;
      return reg;
    }
  }
  const liveEdges = edges.filter((e) => !e.blocked);

  // ---------------- 7. 방 내부 형태 (템플릿) ----------------
  L.rooms.forEach((r) => {
    r.ents = [];
    for (const ei of r.nb) {
      const e = edges[ei]; if (e.blocked) continue;
      const p0 = e.path[0], p1 = e.path[e.path.length - 1];
      const near = (e.a === r.i) ? p0 : p1;
      // 방 쪽 입구 칸 (복도 첫 칸의 안쪽 이웃들)
      const cells = [];
      for (let k = 0; k < e.wid; k++) {
        const cx = near[2] === 'h' ? near[0] : near[0] + k, cy = near[2] === 'h' ? near[1] + k : near[1];
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = cx + dx, ny = cy + dy;
          if (nx >= r.x0 && nx <= r.x1 && ny >= r.y0 && ny <= r.y1) cells.push([nx, ny]);
        }
      }
      r.ents.push({ e: ei, cells });
    }
  });
  const padSet = (r, rad) => {
    const s = new Set();
    for (const en of r.ents) for (const [x, y] of en.cells) for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) {
      const nx = x + dx, ny = y + dy; if (nx >= r.x0 && nx <= r.x1 && ny >= r.y0 && ny <= r.y1) s.add(id(nx, ny));
    }
    return s;
  };
  function snapshotRoom(r) {
    const s = [];
    for (let y = r.y0 - 4; y <= r.y1 + 4; y++) for (let x = r.x0 - 4; x <= r.x1 + 4; x++) if (inb(x, y)) {
      const i = id(x, y); s.push([i, L.solid[i], L.fl[i], L.ce[i], L.haz[i], L.wt[i], L.ft[i], L.st[i], L.sky[i], L.ct[i], L.mov[i], L.rm[i]]);
    }
    return { s, glass: L.glass.length, movers: L.movers.length, things: L.things.length, sw: L.switches.length, lights: L.lights.length };
  }
  function restoreRoom(sn) {
    for (const [i, a, b, c, d, e2, f, g, h2, k, m, rr] of sn.s) { L.solid[i] = a; L.fl[i] = b; L.ce[i] = c; L.haz[i] = d; L.wt[i] = e2; L.ft[i] = f; L.st[i] = g; L.sky[i] = h2; L.ct[i] = k; L.mov[i] = m; L.rm[i] = rr; }
    L.glass.length = sn.glass; L.movers.length = sn.movers; L.things.length = sn.things; L.switches.length = sn.sw; L.lights.length = sn.lights;
  }
  // 방 안에서 입구끼리 걸어서(점프 없이) 오갈 수 있는가
  function roomConnected(r) {
    if (r.ents.length < 2 && !r.mustReach) return true;
    const starts = r.ents.map((en) => id(en.cells[0][0], en.cells[0][1]));
    const targets = starts.slice();
    if (r.mustReach) targets.push(...r.mustReach);
    for (const s of starts) {
      const seen = walkFlood(s, r, false);
      for (const t of targets) if (!seen.has(t)) return false;
    }
    return true;
  }
  function walkFlood(s, r, jump) {
    const seen = new Set([s]); const st = [s];
    const up = jump ? JUMP_UP : STEP;
    while (st.length) {
      const i = st.pop(); const x = i % W, y = (i - x) / W;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (r && (nx < r.x0 || nx > r.x1 || ny < r.y0 || ny > r.y1)) continue;
        const j = id(nx, ny); if (seen.has(j) || !canStep(i, j, up)) continue;
        seen.add(j); st.push(j);
      }
    }
    return seen;
  }
  function canStep(i, j, up) {
    if (L.solid[j]) return false;
    let fj = L.fl[j];
    const m = L.mov[j];
    if (m >= 0) { const mv = L.movers[m]; if (mv.kind === 'block') return false; if (mv.kind === 'lift') return true; if (mv.kind === 'bridge') fj = mv.lo; }
    const mi = L.mov[i]; let fi = L.fl[i];
    if (mi >= 0 && L.movers[mi].kind === 'lift') return true;
    if (fj - fi > up) return false;
    if (L.ce[j] - Math.max(fi, fj) < CROUCH_H) return false;
    return true;
  }

  const TPL = {
    plain(r) { return true; },
    pillars(r) {
      if (r.w < 7 || r.h < 7) return false;
      const pads = padSet(r, 1);
      const big = r.w >= 11 && r.h >= 11 && rng.chance(0.5);
      const step = big ? 4 : 3;
      for (let y = r.y0 + 2; y <= r.y1 - 2; y += step) for (let x = r.x0 + 2; x <= r.x1 - 2; x += step) {
        const cells = big ? [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]] : [[x, y]];
        if (cells.some(([a, b]) => pads.has(id(a, b)) || a > r.x1 - 1 || b > r.y1 - 1)) continue;
        for (const [a, b] of cells) { const i = id(a, b); L.solid[i] = 1; L.wt[i] = T.pillar; }
        if (rng.chance(0.4)) L.lights.push({ x: x + (big ? 1 : 0.5), y: y + (big ? 1 : 0.5), h: L.fl[id(x, y)] + 2.2, col: TH.lamp, r: 7 });
      }
      return true;
    },
    pool(r) {
      if (r.w < 8 || r.h < 8) return false;
      const x0 = r.x0 + 2, y0 = r.y0 + 2, x1 = r.x1 - 2, y1 = r.y1 - 2;
      const pads = padSet(r, 1);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const i = id(x, y); if (pads.has(i)) continue;
        L.fl[i] = r.h0 - 0.4; L.haz[i] = 1; L.ft[i] = T.acid; L.st[i] = T.trim;
      }
      // 다리: 입구에서 가운데로 (일부는 스위치로 올라오는 다리)
      const cx = (x0 + x1) >> 1, cy = (y0 + y1) >> 1;
      const mode = rng.pick(['cross', 'cross', 'stones', 'switch']);
      if (mode === 'stones') {
        for (let y = y0; y <= y1; y += 2) for (let x = x0 + ((y - y0) % 4 ? 1 : 0); x <= x1; x += 2) { const i = id(x, y); L.fl[i] = r.h0 + 0.25; L.haz[i] = 0; L.ft[i] = T.floor2; L.st[i] = T.trim; }
      } else {
        const bridge = [];
        for (let x = x0; x <= x1; x++) bridge.push(id(x, cy));
        for (let y = y0; y <= y1; y++) bridge.push(id(cx, y));
        if (mode === 'switch' && r.ents.length) {
          const mv = { kind: 'bridge', cells: [], lo: r.h0 - 0.4, hi: r.h0, cur: r.h0 - 0.4, tex: T.lift, top: T.lift, speed: 1.2 };
          const mi = L.movers.length; L.movers.push(mv);
          for (const i of bridge) if (L.haz[i]) { mv.cells.push(i); L.mov[i] = mi; L.haz[i] = 0; L.fl[i] = mv.lo; L.ft[i] = T.lift; }
          // 스위치: 방 벽 하나
          const wc = wallSpot(r);
          if (wc) L.switches.push({ cell: wc.cell, face: wc.face, act: 'mover', m: mi, used: false });
          else { mv.cur = mv.hi; mv.lo = mv.hi; }
        } else for (const i of bridge) { L.fl[i] = r.h0; L.haz[i] = 0; L.ft[i] = T.floor2; }
      }
      r.acid = true;
      return true;
    },
    sunken(r) {
      if (r.w < 9 || r.h < 9) return false;
      const D = rng.pick([1.5, 2]);
      const x0 = r.x0 + 2, y0 = r.y0 + 2, x1 = r.x1 - 2, y1 = r.y1 - 2;
      const pads = padSet(r, 1);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = id(x, y); if (pads.has(i)) return false; }
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = id(x, y); L.fl[i] = r.h0 - D; L.st[i] = T.trim; L.ft[i] = T.floor2; }
      // 계단: 위/아래 가운데
      const n = Math.round(D / 0.5);
      const sx = (x0 + x1) >> 1;
      for (const dir of [1, -1]) {
        for (let k = 0; k < n; k++) {
          const yy = dir === 1 ? y0 + k : y1 - k;
          for (let w = 0; w < 2; w++) { const i = id(sx + w, yy); L.fl[i] = r.h0 - 0.5 * (k + 1) + (k === n - 1 ? 0 : 0); L.ft[i] = r.floor; }
        }
      }
      if (rng.chance(0.4)) { // 바닥 일부 산성
        for (let y = y0 + n + 1; y <= y1 - n - 1; y++) for (let x = x0 + 1; x <= x1 - 1; x++) if (rng.chance(0.25) && Math.abs(x - sx) > 1) { const i = id(x, y); L.haz[i] = 1; L.ft[i] = T.acid; L.fl[i] -= 0.25; }
      }
      r.pit = { x0, y0, x1, y1, h: r.h0 - D };
      return true;
    },
    raised(r) {
      if (r.w < 9 || r.h < 9) return false;
      const U = rng.pick([1.5, 2, 2.5]);
      const x0 = r.x0 + 3, y0 = r.y0 + 3, x1 = r.x1 - 3, y1 = r.y1 - 3;
      if (x1 - x0 < 2 || y1 - y0 < 2) return false;
      const pads = padSet(r, 2);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (pads.has(id(x, y))) return false;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = id(x, y); L.fl[i] = r.h0 + U; L.st[i] = T.accent; L.ft[i] = T.floor2; }
      const useLift = rng.chance(0.45);
      const side = rng.i(4);
      const n = Math.round(U / 0.5);
      const mid = side < 2 ? (x0 + x1) >> 1 : (y0 + y1) >> 1;
      if (useLift) {
        const mv = { kind: 'lift', cells: [], lo: r.h0, hi: r.h0 + U, cur: r.h0 + U, tex: T.lift, top: T.lift, speed: 2.2, wait: 0, state: 'top' };
        const mi = L.movers.length; L.movers.push(mv);
        for (let w = 0; w < 2; w++) {
          const [x, y] = side === 0 ? [mid + w, y0 - 1] : side === 1 ? [mid + w, y1 + 1] : side === 2 ? [x0 - 1, mid + w] : [x1 + 1, mid + w];
          const i = id(x, y); if (L.solid[i]) continue; mv.cells.push(i); L.mov[i] = mi; L.fl[i] = r.h0 + U; L.ft[i] = T.lift;
        }
      } else {
        for (let k = 0; k < n; k++) for (let w = 0; w < 2; w++) {
          const off = n - k; // 바깥에서 안쪽으로 올라감
          const [x, y] = side === 0 ? [mid + w, y0 - off] : side === 1 ? [mid + w, y1 + off] : side === 2 ? [x0 - off, mid + w] : [x1 + off, mid + w];
          if (x < r.x0 || x > r.x1 || y < r.y0 || y > r.y1) continue;
          const i = id(x, y); if (pads.has(i)) continue; L.fl[i] = r.h0 + 0.5 * k; L.st[i] = T.trim; L.ft[i] = r.floor;
        }
      }
      r.plat = { x0, y0, x1, y1, h: r.h0 + U };
      r.mustReach = [id(x0 + 1, y0 + 1)];
      return true;
    },
    twotier(r) {
      if (r.w < 8 || r.h < 8) return false;
      const U = rng.pick([1, 1.5, 2]);
      const horiz = r.w >= r.h;
      const pads = padSet(r, 1);
      const half = horiz ? (r.x0 + r.x1) >> 1 : (r.y0 + r.y1) >> 1;
      const hiSide = rng.chance(0.5);
      const isHigh = (x, y) => horiz ? (hiSide ? x > half : x < half) : (hiSide ? y > half : y < half);
      for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) if (isHigh(x, y) && pads.has(id(x, y))) return false;
      for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) if (isHigh(x, y)) { const i = id(x, y); L.fl[i] = r.h0 + U; L.st[i] = T.accent; L.ft[i] = T.floor2; }
      // 계단: 경계선 가운데에서 낮은 쪽으로 뻗음
      const n = Math.round(U / 0.5);
      const mid = horiz ? (r.y0 + r.y1) >> 1 : (r.x0 + r.x1) >> 1;
      for (let k = 0; k < n; k++) for (let w = -1; w <= 1; w++) {
        const dist = k + 1;
        const [x, y] = horiz ? [hiSide ? half - (dist - 1) : half + (dist - 1), mid + w] : [mid + w, hiSide ? half - (dist - 1) : half + (dist - 1)];
        if (x < r.x0 || x > r.x1 || y < r.y0 || y > r.y1) continue;
        const i = id(x, y); if (isHigh(x, y)) continue; L.fl[i] = r.h0 + U - 0.5 * (k + 1); L.st[i] = T.trim;
      }
      // 반대편 끝에도 계단 하나 더 (넓은 방)
      const hx = horiz ? (hiSide ? half + 1 : half - 1) : mid, hy = horiz ? mid : (hiSide ? half + 1 : half - 1);
      r.mustReach = [id(hx, hy)];
      r.tier = { U, horiz, half, hiSide };
      return true;
    },
    crates(r) {
      if (r.w < 7 || r.h < 7) return false;
      const pads = padSet(r, 1);
      const n = Math.floor(r.w * r.h / 11);
      for (let k = 0; k < n; k++) {
        const x = rng.ri(r.x0 + 1, r.x1 - 1), y = rng.ri(r.y0 + 1, r.y1 - 1);
        const sw = rng.chance(0.4) ? 2 : 1, sh = rng.chance(0.4) ? 2 : 1;
        const hgt = rng.pick([1, 1, 1, 2]);
        for (let b = 0; b < sh; b++) for (let a = 0; a < sw; a++) {
          const cx = x + a, cy = y + b; if (cx > r.x1 - 1 || cy > r.y1 - 1) continue;
          const i = id(cx, cy); if (pads.has(i) || L.solid[i]) continue;
          L.fl[i] = r.h0 + hgt; L.st[i] = T.crate; L.ft[i] = T.crate;
          // 2단 상자 옆에는 1단 상자 (점프로 올라가게)
          if (hgt === 2) { const j = id(cx - 1, cy); if (!pads.has(j) && cx - 1 > r.x0 && L.fl[j] === r.h0) { L.fl[j] = r.h0 + 1; L.st[j] = T.crate; L.ft[j] = T.crate; } }
        }
      }
      r.crates = true;
      return true;
    },
    lab(r) {
      if (r.w < 8 || r.h < 8) return false;
      const pads = padSet(r, 1);
      const horiz = r.w >= r.h;
      for (let y = r.y0 + 2; y <= r.y1 - 2; y += 3) for (let x = r.x0 + 2; x <= r.x1 - 2; x++) {
        const [cx, cy] = horiz ? [x, y] : [r.x0 + (y - r.y0), r.y0 + (x - r.x0)];
        if (cx > r.x1 - 2 || cy > r.y1 - 2) continue;
        if ((x - r.x0) % 5 === 4) continue; // 통로
        const i = id(cx, cy); if (pads.has(i)) continue;
        if (rng.chance(0.18)) { L.solid[i] = 3; L.glass.push({ cell: i, hp: 30, kind: 'tank', spawn: rng.chance(0.25) ? 'crawler' : null }); }
        else { L.fl[i] = r.h0 + 1.0; L.st[i] = T.bench; L.ft[i] = T.bench; }
      }
      // 벽 컴퓨터
      for (let y = r.y0 - 1; y <= r.y1 + 1; y++) for (let x = r.x0 - 1; x <= r.x1 + 1; x++) { const i = id(x, y); if (L.solid[i] === 1 && rng.chance(0.3)) L.wt[i] = T.comp; }
      return true;
    },
    cryo(r) {
      if (r.w < 7 || r.h < 7) return false;
      const pads = padSet(r, 1);
      for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) { const i = id(x, y); if (L.fl[i] === r.h0 && !pads.has(i) && rng.chance(0.75)) { L.haz[i] = 2; L.ft[i] = T.ice; } }
      // 냉동 포드 줄
      for (let x = r.x0 + 1; x <= r.x1 - 1; x += 2) for (const y of [r.y0, r.y1]) {
        const i = id(x, y); if (pads.has(i)) continue;
        L.solid[i] = 3; L.glass.push({ cell: i, hp: 30, kind: 'pod', spawn: rng.chance(0.2) ? 'husk' : null });
      }
      return TPL.pillars(r) || true;
    },
    server(r) {
      if (r.w < 8 || r.h < 8) return false;
      const pads = padSet(r, 1);
      const horiz = rng.chance(0.5);
      for (let k = (horiz ? r.y0 : r.x0) + 2; k <= (horiz ? r.y1 : r.x1) - 2; k += 3) {
        for (let t = (horiz ? r.x0 : r.y0) + 1; t <= (horiz ? r.x1 : r.y1) - 1; t++) {
          if ((t - (horiz ? r.x0 : r.y0)) % 6 === 0) continue;
          const [x, y] = horiz ? [t, k] : [k, t];
          const i = id(x, y); if (pads.has(i)) continue;
          L.solid[i] = 1; L.wt[i] = T.server;
        }
      }
      return true;
    },
    hive(r) {
      const pads = padSet(r, 1);
      for (let y = r.y0 - 1; y <= r.y1 + 1; y++) for (let x = r.x0 - 1; x <= r.x1 + 1; x++) { const i = id(x, y); if (L.solid[i] === 1) L.wt[i] = rng.chance(0.75) ? T.flesh : L.wt[i]; }
      for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) {
        const i = id(x, y); if (pads.has(i)) continue;
        const n = noise2(x * 0.45, y * 0.45, cfg.seed);
        if (n > 0.55) { L.fl[i] = r.h0 + 0.25 + Math.floor((n - 0.55) * 8) * 0.25; L.ft[i] = T.flesh; L.st[i] = T.flesh; }
        else if (n < 0.22) { L.haz[i] = 1; L.ft[i] = T.acid; L.fl[i] = r.h0 - 0.3; L.st[i] = T.flesh; }
        else if (rng.chance(0.3)) L.ft[i] = T.flesh;
        if (n > 0.86 && !pads.has(i)) { L.solid[i] = 1; L.wt[i] = T.flesh; }
      }
      r.lch = r.lch || 6; // 맥박
      return true;
    },
    outdoor(r) {
      if (r.w < 8 || r.h < 8) return false;
      const pads = padSet(r, 2);
      r.ceil = r.h0 + 12;
      for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) {
        const i = id(x, y); L.sky[i] = 1; L.ce[i] = r.ceil; L.ft[i] = cfg.theme === 2 ? T.snow : T.rock; L.lt[i] = Math.max(0.6, r.light);
        if (pads.has(i)) continue;
        const n = noise2(x * 0.35, y * 0.35, cfg.seed + 7);
        if (n > 0.62) { L.fl[i] = r.h0 + 0.5 + Math.floor((n - 0.62) * 10) * 0.5; L.st[i] = T.rock; L.ft[i] = T.rock; }
        if (n > 0.9) { L.solid[i] = 1; L.wt[i] = T.rock; }
      }
      for (let y = r.y0 - 1; y <= r.y1 + 1; y++) for (let x = r.x0 - 1; x <= r.x1 + 1; x++) { const i = id(x, y); if (L.solid[i] === 1) { L.wt[i] = T.rock; L.ce[i] = r.ceil; } }
      r.outdoor = true; r.lch = 0;
      return true;
    },
    arena(r) {
      // 큰 보스 방: 네 모서리 높은 단 + 기둥 + 산성 고리
      const x0 = r.x0, y0 = r.y0, x1 = r.x1, y1 = r.y1;
      const pads = padSet(r, 2);
      const U = 1.5;
      for (const [cx, cy] of [[x0, y0], [x1 - 3, y0], [x0, y1 - 3], [x1 - 3, y1 - 3]]) {
        for (let y = cy; y < cy + 4; y++) for (let x = cx; x < cx + 4; x++) { const i = id(x, y); if (pads.has(i)) continue; L.fl[i] = r.h0 + U; L.st[i] = T.accent; L.ft[i] = T.floor2; }
        // 계단 (단 바깥쪽 가운데로 3칸)
        const sx = cx === x0 ? cx + 4 : cx - 1, sy = cy + 1;
        for (let k = 0; k < 3; k++) { const xx = cx === x0 ? sx + k : sx - k; for (let w = 0; w < 2; w++) { const i = id(xx, sy + w); if (!pads.has(i)) { L.fl[i] = r.h0 + U - 0.5 * (k + 1); L.st[i] = T.trim; } } }
      }
      // 산성 고리
      const mx0 = x0 + 6, my0 = y0 + 6, mx1 = x1 - 6, my1 = y1 - 6;
      if (mx1 - mx0 > 6 && my1 - my0 > 6) {
        for (let y = my0; y <= my1; y++) for (let x = mx0; x <= mx1; x++) {
          const ring = (x <= mx0 + 1 || x >= mx1 - 1 || y <= my0 + 1 || y >= my1 - 1);
          const cxm = (mx0 + mx1) >> 1, cym = (my0 + my1) >> 1;
          const bridge = Math.abs(x - cxm) <= 1 || Math.abs(y - cym) <= 1;
          const i = id(x, y);
          if (ring && !bridge) { L.fl[i] = r.h0 - 0.5; L.haz[i] = 1; L.ft[i] = T.acid; L.st[i] = T.trim; }
        }
      }
      // 기둥
      for (const [px, py] of [[x0 + 5, y0 + 5], [x1 - 5, y0 + 5], [x0 + 5, y1 - 5], [x1 - 5, y1 - 5]]) {
        for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const i = id(px + a, py + b); if (!pads.has(i)) { L.solid[i] = 1; L.wt[i] = T.pillar; } }
        L.lights.push({ x: px + 1, y: py + 1, h: r.h0 + 3, col: TH.lamp, r: 10 });
      }
      // 탈출 승강기 자리 (보스가 죽으면 켜짐)
      const ex = (x0 + x1) >> 1, ey = (y0 + y1) >> 1;
      for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const i = id(ex + a - 1, ey + b - 1); L.fl[i] = r.h0; L.haz[i] = 0; L.ft[i] = T.exit; L.exitc[i] = 1; L.exitPad.push(i); }
      return true;
    }
  };

  function wallSpot(r) {
    // 방 둘레 벽 중 입구에서 떨어진 곳 (스위치 자리)
    const opts = [];
    for (let x = r.x0 + 1; x < r.x1; x++) { opts.push([x, r.y0 - 1, 0, 1]); opts.push([x, r.y1 + 1, 0, -1]); }
    for (let y = r.y0 + 1; y < r.y1; y++) { opts.push([r.x0 - 1, y, 1, 0]); opts.push([r.x1 + 1, y, -1, 0]); }
    const pads = padSet(r, 2);
    rng.shuffle(opts);
    for (const [x, y, dx, dy] of opts) {
      const i = id(x, y), f = id(x + dx, y + dy);
      if (L.solid[i] !== 1 || L.solid[f] || pads.has(f) || L.haz[f]) continue;
      if (Math.abs(L.fl[f] - r.h0) > 0.01) continue;
      return { cell: i, face: f };
    }
    return null;
  }

  L.rooms.forEach((r) => {
    let order;
    if (r === bossRoom) order = ['arena'];
    else if (r === startRoom) order = rng.chance(0.5) ? ['pillars', 'plain'] : ['lab', 'plain'];
    else {
      const w = Object.assign({}, cfg.tpl);
      order = [];
      for (let k = 0; k < 4; k++) { const t = rng.wpick(w); order.push(t); delete w[t]; if (!Object.keys(w).length) break; }
      order.push('pillars', 'plain');
    }
    for (const t of order) {
      const sn = snapshotRoom(r);
      r.mustReach = null;
      const ok = TPL[t](r);
      if (ok && roomConnected(r)) { r.tpl = t; break; }
      restoreRoom(sn);
      r.plat = r.pit = r.tier = null; r.acid = r.crates = r.outdoor = false;
    }
    // 천장 조명
    if (!r.outdoor && r.light > 0.4) {
      for (let y = r.y0 + 1; y <= r.y1 - 1; y += 3) for (let x = r.x0 + 1; x <= r.x1 - 1; x += 3) { const i = id(x, y); if (!L.solid[i]) L.ct[i] = T.light; }
    }
  });

  // 열쇠 방 정하기 (벽장 함정보다 먼저)
  const regionRooms = (k) => L.rooms.filter((r) => r.region === k && r !== bossRoom);
  cfg.keys.forEach((kc, k) => {
    const rs = regionRooms(k).filter((r) => r !== startRoom && !r.keyRoom);
    const pool = rs.length ? rs : regionRooms(k);
    pool.sort((a, b) => (b.plat ? 3 : 0) + b.depth - ((a.plat ? 3 : 0) + a.depth));
    pool[0].keyRoom = kc;
  });

  // ---------------- 8. 복도 파기 ----------------
  for (const e of liveEdges) {
    const A = L.rooms[e.a], B = L.rooms[e.b];
    const cells = corridorCells(e);
    // 양 끝 높이: 입구 칸 바닥
    const entA = A.ents.find((x) => x.e === e.idx), entB = B.ents.find((x) => x.e === e.idx);
    const ha = entA ? L.fl[id(entA.cells[0][0], entA.cells[0][1])] : A.h0;
    const hb = entB ? L.fl[id(entB.cells[0][0], entB.cells[0][1])] : B.h0;
    const n = e.path.length;
    const vent = e.loop && !e.lock && rng.chance(0.3) && n >= 4;
    const acidStrip = !vent && rng.chance(0.15) && n >= 6;
    e.vent = vent;
    const light = rng.chance(0.3) ? rng.r(0.12, 0.22) : rng.r(0.3, 0.5);
    const lch = rng.chance(0.25) ? 1 + rng.i(5) : 0;
    for (const [i, t] of cells) {
      if (!L.solid[i] && L.rm[i] >= 0) continue;
      const f = n <= 1 ? ha : quant(ha + (hb - ha) * clamp01(t / (n - 1)), 0.125);
      L.solid[i] = 0; L.fl[i] = f; L.ce[i] = f + (vent && t > 0 && t < n - 1 ? 1.25 : 3.25);
      L.wt[i] = L.wt[i] || T.wall; L.ft[i] = vent ? T.vent : T.floor2; L.ct[i] = vent ? T.vent : T.ceil; L.st[i] = T.trim;
      L.lt[i] = light; L.lch[i] = lch; L.rm[i] = -2 - e.idx;
      if (acidStrip && t > 1 && t < n - 2) {
        const [px, py] = [i % W, (i / W) | 0];
        const onEdge = e.path[t] && (e.path[t][2] === 'h' ? (py === e.path[t][1] || py === e.path[t][1] + e.wid - 1) : (px === e.path[t][0] || px === e.path[t][0] + e.wid - 1));
        if (!onEdge && e.wid === 3) { L.haz[i] = 1; L.ft[i] = T.acid; L.fl[i] = f - 0.3; }
      }
    }
    // 복도 벽 재질
    for (const [i] of cells) { const x = i % W, y = (i / W) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const j = id(x + dx, y + dy); if (L.solid[j] === 1 && L.rm[j] === -1) L.wt[j] = rng.chance(0.1) ? T.accent : T.wall2; } }
    // 문: 양 끝 복도 칸
    const mkDoor = (t, key, boss, side) => {
      const p = e.path[t]; if (!p) return;
      const dcells = [];
      for (let k = 0; k < e.wid; k++) { const cx = p[2] === 'h' ? p[0] : p[0] + k, cy = p[2] === 'h' ? p[1] + k : p[1]; dcells.push(id(cx, cy)); }
      const f = L.fl[dcells[0]];
      for (const i of dcells) { L.fl[i] = f; L.ce[i] = f + 3; }
      const d = { cells: dcells, axis: p[2] === 'h' ? 'x' : 'z', key: key || '', boss: !!boss, secret: false, open: 0, state: 'closed', h: 3, lo: f, edge: e.idx };
      const di = L.doors.length; L.doors.push(d);
      for (const i of dcells) L.door[i] = di;
    };
    if (vent) continue;
    if (e.lock) mkDoor(L.rooms[e.a].region < L.rooms[e.b].region ? n - 1 : 0, e.lock);
    else if (e.bossDoor) mkDoor(e.a === bossRoom.i ? 0 : n - 1, '', true);
    else {
      if (rng.chance(0.5)) mkDoor(0);
      if (n > 3 && rng.chance(0.4)) mkDoor(n - 1);
    }
  }

  // ---------------- 9. 함정 벽장 + 비밀 구역 ----------------
  const isFreeSolid = (x, y) => inb(x, y) && L.solid[id(x, y)] === 1 && L.rm[id(x, y)] === -1 && L.door[id(x, y)] < 0;
  function rectFree(x0, y0, x1, y1) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (!isFreeSolid(x, y)) return false; return true; }
  function sideSpots(r, depth, span) {
    const out = [];
    const pads = padSet(r, 2);
    for (let x = r.x0; x + span - 1 <= r.x1; x++) {
      out.push({ side: 'n', x0: x, y0: r.y0 - depth, x1: x + span - 1, y1: r.y0 - 1, mouth: [r.y0 - 1, 'row'] });
      out.push({ side: 's', x0: x, y0: r.y1 + 1, x1: x + span - 1, y1: r.y1 + depth, mouth: [r.y1 + 1, 'row'] });
    }
    for (let y = r.y0; y + span - 1 <= r.y1; y++) {
      out.push({ side: 'w', x0: r.x0 - depth, y0: y, x1: r.x0 - 1, y1: y + span - 1, mouth: [r.x0 - 1, 'col'] });
      out.push({ side: 'e', x0: r.x1 + 1, y0: y, x1: r.x1 + depth, y1: y + span - 1, mouth: [r.x1 + 1, 'col'] });
    }
    return rng.shuffle(out.filter((s) => {
      if (!rectFree(s.x0 - 1, s.y0 - 1, s.x1 + 1, s.y1 + 1)) {
        // 방 쪽 테두리는 방 칸이라 rectFree 가 실패 → 방 쪽 한 줄은 제외하고 다시
        const [a, b, c, d] = s.side === 'n' ? [s.x0 - 1, s.y0 - 1, s.x1 + 1, s.y1] : s.side === 's' ? [s.x0 - 1, s.y0, s.x1 + 1, s.y1 + 1] : s.side === 'w' ? [s.x0 - 1, s.y0 - 1, s.x1, s.y1 + 1] : [s.x0, s.y0 - 1, s.x1 + 1, s.y1 + 1];
        if (!rectFree(a, b, c, d)) return false;
      }
      // 방 쪽 붙는 칸이 바닥(입구 아님, 높이 같음)
      for (let y = s.y0; y <= s.y1; y++) for (let x = s.x0; x <= s.x1; x++) {
        const nx = s.side === 'n' ? x : s.side === 's' ? x : s.side === 'w' ? r.x0 : r.x1, ny = s.side === 'n' ? r.y0 : s.side === 's' ? r.y1 : y;
        if (s.side === 'n' || s.side === 's') { const j = id(x, ny); if (L.solid[j] || pads.has(j) || Math.abs(L.fl[j] - r.h0) > 0.01) return false; }
        else { const j = id(nx, y); if (L.solid[j] || pads.has(j) || Math.abs(L.fl[j] - r.h0) > 0.01) return false; }
      }
      return true;
    }));
  }
  function carve(x0, y0, x1, y1, f, c, props) {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = id(x, y); L.solid[i] = 0; L.fl[i] = f; L.ce[i] = c;
      L.ft[i] = props.ft || T.floor2; L.ct[i] = props.ct || T.ceil; L.lt[i] = props.lt || 0.3; L.lch[i] = props.lch || 0; L.rm[i] = props.rm;
    }
  }
  // 함정 벽장: 열쇠 방 + 일부 방
  L.closets = [];
  L.rooms.forEach((r) => {
    if (r === startRoom || r === bossRoom) return;
    const want = r.keyRoom || rng.chance(0.25);
    if (!want) return;
    const spots = sideSpots(r, 2, 3);
    let made = 0;
    for (const s of spots) {
      if (made >= (rng.chance(0.5) ? 2 : 1)) break;
      if (!rectFree(s.x0, s.y0, s.x1, s.y1)) continue;
      carve(s.x0, s.y0, s.x1, s.y1, r.h0, r.h0 + 3.5, { rm: r.i, lt: Math.min(0.3, r.light), ft: T.floor2 });
      // 입구 줄(방에 닿는 줄)은 벽처럼 보이는 내려가는 블록
      const mv = { kind: 'block', cells: [], lo: r.h0, hi: r.h0 + 3.5, cur: r.h0 + 3.5, tex: r.wall, top: T.ceil, speed: 3.0, tag: 'closet' + r.i };
      const mi = L.movers.length; L.movers.push(mv);
      const inner = [];
      for (let y = s.y0; y <= s.y1; y++) for (let x = s.x0; x <= s.x1; x++) {
        const mouth = (s.side === 'n' && y === s.y1) || (s.side === 's' && y === s.y0) || (s.side === 'w' && x === s.x1) || (s.side === 'e' && x === s.x0);
        const i = id(x, y);
        if (mouth) { mv.cells.push(i); L.mov[i] = mi; L.fl[i] = r.h0; } else inner.push(i);
      }
      L.closets.push({ room: r.i, mover: mi, inner, tag: mv.tag });
      made++;
    }
  });

  // 비밀 구역
  let secretsMade = 0;
  const secretRooms = rng.shuffle(L.rooms.filter((r) => r !== bossRoom)).slice();
  for (const r of secretRooms) {
    if (secretsMade >= cfg.secretN) break;
    const spots = sideSpots(r, 5, 3);
    for (const s of spots) {
      // 깊이 5: 입구 1칸(비밀문) + 통로 1칸 + 방 3칸 → 방 부분을 넓힌다
      let rx0 = s.x0, ry0 = s.y0, rx1 = s.x1, ry1 = s.y1;
      const grow = (s.side === 'n' || s.side === 's') ? [rx0 - 1, rx1 + 1] : [ry0 - 1, ry1 + 1];
      if (s.side === 'n' || s.side === 's') { if (!rectFree(grow[0] - 1, ry0 - 1, grow[1] + 1, ry1 + (s.side === 'n' ? 0 : 1))) continue; }
      else if (!rectFree(rx0 - 1, grow[0] - 1, rx1 + (s.side === 'w' ? 0 : 1), grow[1] + 1)) continue;
      const kindS = rng.pick(['door', 'door', 'vent', 'ledge']);
      const sid = L.secrets.length;
      const secCells = [];
      const mouthLine = (x, y) => (s.side === 'n' && y === s.y1) || (s.side === 's' && y === s.y0) || (s.side === 'w' && x === s.x1) || (s.side === 'e' && x === s.x0);
      const secondLine = (x, y) => (s.side === 'n' && y === s.y1 - 1) || (s.side === 's' && y === s.y0 + 1) || (s.side === 'w' && x === s.x1 - 1) || (s.side === 'e' && x === s.x0 + 1);
      const midA = (s.side === 'n' || s.side === 's') ? s.x0 + 1 : s.y0 + 1;
      const fh = kindS === 'ledge' ? r.h0 + 1.0 : r.h0;
      for (let y = s.y0; y <= s.y1; y++) for (let x = s.x0; x <= s.x1; x++) {
        const along = (s.side === 'n' || s.side === 's') ? x : y;
        const i = id(x, y);
        if (mouthLine(x, y) || secondLine(x, y)) {
          if (along !== midA) continue; // 통로는 1칸 폭
          L.solid[i] = 0; L.fl[i] = fh; L.ce[i] = fh + (kindS === 'vent' ? 1.2 : 2.6);
          L.ft[i] = kindS === 'vent' ? T.vent : T.floor2; L.ct[i] = kindS === 'vent' ? T.vent : T.ceil; L.lt[i] = 0.25; L.rm[i] = -100 - sid;
          if (mouthLine(x, y)) {
            if (kindS === 'door') { const d = { cells: [i], axis: (s.side === 'n' || s.side === 's') ? 'z' : 'x', key: '', boss: false, secret: true, open: 0, state: 'closed', h: 2.6, lo: fh, tex: r.wall }; L.door[i] = L.doors.length; L.doors.push(d); }
            else if (kindS === 'vent') { L.solid[i] = 3; L.glass.push({ cell: i, hp: 10, kind: 'grate' }); }
          }
        } else {
          L.solid[i] = 0; L.fl[i] = fh; L.ce[i] = fh + 3; L.ft[i] = T.floor2; L.ct[i] = T.light; L.lt[i] = 0.7; L.lch[i] = 0; L.rm[i] = -100 - sid; L.sec[i] = sid; secCells.push(i);
        }
      }
      // 너비 넓히기 (방 부분)
      for (let y = s.y0; y <= s.y1; y++) for (let x = s.x0; x <= s.x1; x++) {
        if (L.sec[id(x, y)] !== sid) continue;
        for (const [ax, ay] of ((s.side === 'n' || s.side === 's') ? [[x - 1, y], [x + 1, y]] : [[x, y - 1], [x, y + 1]])) {
          const j = id(ax, ay); if (!isFreeSolid(ax, ay)) continue;
          if ((s.side === 'n' || s.side === 's') && (ax < grow[0] || ax > grow[1])) continue;
          if ((s.side === 'w' || s.side === 'e') && (ay < grow[0] || ay > grow[1])) continue;
          L.solid[j] = 0; L.fl[j] = fh; L.ce[j] = fh + 3; L.ft[j] = T.floor2; L.ct[j] = T.ceil; L.lt[j] = 0.6; L.rm[j] = -100 - sid; L.sec[j] = sid; secCells.push(j);
        }
      }
      if (kindS === 'ledge') {
        // 벽 앞에 상자 하나 (점프로 올라감)
        const mx = (s.side === 'n' || s.side === 's') ? midA : (s.side === 'w' ? r.x0 : r.x1);
        const my = (s.side === 'n' || s.side === 's') ? (s.side === 'n' ? r.y0 : r.y1) : midA;
        const c = id(mx, my);
        if (!L.solid[c] && L.door[c] < 0) { L.fl[c] = r.h0 + 0.5; L.ft[c] = T.crate; L.st[c] = T.crate; }
      }
      L.secrets.push({ cells: secCells, kind: kindS, room: r.i, found: false });
      secretsMade++;
      break;
    }
  }

  // ---------------- 10. 물건 배치 ----------------
  const things = L.things;
  const used = new Set();
  const walkable = (i, tall) => !L.solid[i] && L.door[i] < 0 && L.mov[i] < 0 && !L.haz[i] && !L.exitc[i] && L.ce[i] - L.fl[i] >= (tall || 1.8) && !used.has(i);
  function roomCells(r, pred) { const out = []; for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) { const i = id(x, y); if (pred(i)) out.push(i); } return out; }
  const put = (t, i, extra) => { used.add(i); const x = i % W, y = (i / W) | 0; const o = Object.assign({ t, x: (x + 0.5) * S, z: (y + 0.5) * S, y: L.fl[i] }, extra || {}); things.push(o); return o; };

  // 시작 위치
  {
    const c = id((startRoom.x0 + startRoom.x1) >> 1, (startRoom.y0 + startRoom.y1) >> 1);
    let best = c;
    if (!walkable(c)) { const opts = roomCells(startRoom, (i) => walkable(i)); best = opts[0]; }
    const e0 = edges[startRoom.nb[0]];
    const tgt = e0 ? e0.path[0] : [best % W, (best / W) | 0];
    const sx = (best % W + 0.5) * S, sz = ((best / W | 0) + 0.5) * S;
    L.start = { x: sx, z: sz, y: L.fl[best], ang: Math.atan2(-((tgt[0] + 0.5) * S - sx), -((tgt[1] + 0.5) * S - sz)) };
    used.add(best);
  }

  // 열쇠: 구역 k 에서 잠금 문으로부터 먼 방
  cfg.keys.forEach((kc) => {
    const r = L.rooms.find((q) => q.keyRoom === kc);
    let cell;
    if (r.plat) { cell = id((r.plat.x0 + r.plat.x1) >> 1, (r.plat.y0 + r.plat.y1) >> 1); if (!walkable(cell)) cell = null; }
    if (!cell) { const opts = roomCells(r, (i) => walkable(i) && Math.abs(L.fl[i] - r.h0) < 0.01 && distToEnts(r, i) > 1); opts.sort((a, b) => Math.abs((a % W) - (r.x0 + r.x1) / 2) + Math.abs((a / W | 0) - (r.y0 + r.y1) / 2) - (Math.abs((b % W) - (r.x0 + r.x1) / 2) + Math.abs((b / W | 0) - (r.y0 + r.y1) / 2))); cell = opts[0]; }
    put('key', cell, { key: kc, trap: 'closet' + r.i });
  });
  // 열쇠 방이 벽장을 아직 못 가졌다면 (열쇠 배정이 벽장보다 뒤) — 이미 배치한 벽장 태그로 연결만 한다.

  // 무기
  cfg.weapons.forEach(([w, reg]) => {
    const rs = regionRooms(Math.min(reg, cfg.keys.length)).filter((r) => r !== startRoom);
    if (!rs.length) return;
    rs.sort((a, b) => a.depth - b.depth);
    const r = rs[Math.min(rs.length - 1, 1 + rng.i(2))];
    const opts = roomCells(r, (i) => walkable(i) && Math.abs(L.fl[i] - r.h0) < 0.01);
    if (opts.length) put('weapon', rng.pick(opts), { w });
  });

  // 비밀 구역 보상
  L.secrets.forEach((s, k) => {
    const opts = s.cells.filter((i) => walkable(i, 1.6));
    const rewards = rng.shuffle(['mega', 'armor2', 'backpack', 'berserk', 'armor1', 'ammobox', 'invis', 'suit']);
    for (let n = 0; n < Math.min(opts.length, 2 + rng.i(2)); n++) put('item', opts[n], { it: n === 0 ? rewards[0] : rng.pick(['medkit', 'ammobox', 'shells4', 'armor1', 'cells']) });
  });

  // 블랙박스 로그
  {
    let cell = null;
    if (cfg.logSecret && L.secrets.length) { const s = L.secrets[0]; const o = s.cells.filter((i) => walkable(i, 1.6)); if (o.length) cell = o[o.length - 1]; }
    if (cell == null) {
      const rs = L.rooms.filter((r) => r !== startRoom && r !== bossRoom && r.region === Math.min(1, cfg.keys.length - 1));
      const r = rs.length ? rng.pick(rs) : L.rooms[1];
      const o = roomCells(r, (i) => walkable(i)); if (o.length) cell = rng.pick(o);
    }
    if (cell != null) put('log', cell, { log: chIdx });
  }

  // 몬스터
  const pool = Object.assign({}, cfg.pool);
  const dmul = DIFF_MUL[diff] || 1;
  let hpTotal = 0;
  const maxDepth = Math.max(1, ...L.rooms.map((r) => r.depth));
  L.rooms.forEach((r) => {
    if (r === bossRoom) return;
    const area = r.w * r.h;
    let budget = area / 13 * (0.55 + 0.9 * r.depth / maxDepth) * cfg.dens * dmul;
    if (r === startRoom) budget = diff === 'easy' ? 0 : 0.8;
    if (r.keyRoom) budget *= 1.25;
    let guard = 0;
    while (budget > 0.6 && guard++ < 60) {
      const type = rng.wpick(pool);
      const cost = MOB_COST[type];
      if (cost > budget + 0.5) { if (rng.chance(0.5)) continue; else break; }
      const tall = MOB_TALL[type] + 0.1;
      let opts = roomCells(r, (i) => walkable(i, tall) && distToEnts(r, i) > 2);
      if (r === startRoom) opts = opts.filter((i) => Math.hypot((i % W + 0.5) * S - L.start.x, ((i / W | 0) + 0.5) * S - L.start.z) > 14);
      if (r.plat && (type === 'spitter' || type === 'guard' || type === 'gunner') && rng.chance(0.6)) {
        const p = opts.filter((i) => { const x = i % W, y = i / W | 0; return x >= r.plat.x0 && x <= r.plat.x1 && y >= r.plat.y0 && y <= r.plat.y1; }); if (p.length) opts = p;
      }
      if (!opts.length) break;
      const i = rng.pick(opts);
      put('mob', i, { m: type, ang: rng.r(-Math.PI, Math.PI), ambush: rng.chance(0.3), room: r.i, fly: !!MOB_FLY[type] });
      hpTotal += MOB_HP[type]; budget -= cost;
    }
  });
  function distToEnts(r, i) {
    const x = i % W, y = i / W | 0; let d = 99;
    for (const en of r.ents) for (const [ex, ey] of en.cells) d = Math.min(d, Math.abs(ex - x) + Math.abs(ey - y));
    return d;
  }
  // 벽장 속 몬스터
  L.closets.forEach((c) => {
    const r = L.rooms[c.room];
    const types = Object.keys(pool).filter((t) => !MOB_FLY[t] && MOB_TALL[t] < 3);
    const n = Math.max(1, Math.round((diff === 'easy' ? 1 : diff === 'normal' ? 2 : 3)));
    const cells = c.inner.filter((i) => walkable(i, 2.4));
    for (let k = 0; k < Math.min(n, cells.length); k++) {
      const type = rng.pick(types);
      put('mob', cells[k], { m: type, ang: 0, ambush: false, room: r.i, closet: c.tag, fly: false });
      hpTotal += MOB_HP[type];
    }
  });
  // 추적자 (Specimen-09B)
  if (cfg.stalker) {
    const rs = L.rooms.filter((r) => r.region === cfg.keys.length - 1 && r !== bossRoom && r.w >= 9 && r.h >= 9);
    const r = rs.length ? rng.pick(rs) : null;
    if (r) { const o = roomCells(r, (i) => walkable(i, 2.6) && distToEnts(r, i) > 3); if (o.length) put('mob', rng.pick(o), { m: 'stalker', ang: 0, ambush: true, room: r.i }); }
  }
  // 보스
  {
    const r = bossRoom;
    const tx = (r.x0 + r.x1) >> 1, ty = r.y0 + 3 + ((r.y1 - r.y0) >> 2);
    const opts = roomCells(r, (i) => walkable(i, 4) && Math.abs(L.fl[i] - r.h0) < 0.01);
    opts.sort((a, b) => Math.hypot(a % W - tx, (a / W | 0) - ty) - Math.hypot(b % W - tx, (b / W | 0) - ty));
    put('boss', opts[0], { m: cfg.boss, room: r.i });
  }

  // 아이템: 몬스터 체력 총합에 맞춘 탄약·체력
  const ammoKinds = ['clip', 'clip', 'shells', 'shells'];
  if (chIdx >= 1) ammoKinds.push('clipbox', 'shells4');
  if (chIdx >= 2) ammoKinds.push('rocket', 'rocket');
  if (chIdx >= 3) ammoKinds.push('cells', 'cells');
  if (chIdx >= 4) ammoKinds.push('cellpack', 'rocketbox');
  const AMMO_DMG = { clip: 100, clipbox: 400, shells: 280, shells4: 280, rocket: 160, rocketbox: 800, cells: 450, cellpack: 1800 };
  let ammoBudget = hpTotal * (diff === 'easy' ? 2.2 : diff === 'normal' ? 1.55 : 1.3) + 2500; // 보스 몫 포함
  let healthBudget = L.rooms.length * (diff === 'easy' ? 60 : diff === 'normal' ? 40 : 30) * (1 + chIdx * 0.12);
  const roomsByPath = L.rooms.filter((r) => r !== bossRoom).sort((a, b) => a.region - b.region || a.depth - b.depth);
  let guardN = 0;
  while ((ammoBudget > 0 || healthBudget > 0) && guardN++ < 500) {
    const r = rng.pick(roomsByPath);
    const opts = roomCells(r, (i) => walkable(i, 1.4));
    if (!opts.length) continue;
    if (ammoBudget > 0 && (healthBudget <= 0 || rng.chance(0.6))) {
      const k = rng.pick(ammoKinds); put('item', rng.pick(opts), { it: k }); ammoBudget -= AMMO_DMG[k];
    } else {
      const k = rng.chance(0.62) ? 'vial' : rng.chance(0.75) ? 'medkit' : 'armor1';
      put('item', rng.pick(opts), { it: k }); healthBudget -= k === 'vial' ? 10 : k === 'medkit' ? 25 : 40;
    }
  }
  // 보스 방 탄약·체력
  {
    const opts = roomCells(bossRoom, (i) => walkable(i, 1.4));
    rng.shuffle(opts);
    const bk = ['medkit', 'medkit', 'shells4', 'clipbox', 'armor1'];
    if (chIdx >= 2) bk.push('rocketbox'); if (chIdx >= 3) bk.push('cellpack'); if (chIdx >= 4) bk.push('cellpack', 'mega');
    bk.forEach((k, n) => { if (opts[n] != null) put('item', opts[n], { it: k }); });
  }
  // 폭발통
  L.rooms.forEach((r) => {
    if (r === startRoom) return;
    const n = rng.chance(0.55) ? rng.ri(1, 3) : 0;
    const opts = roomCells(r, (i) => walkable(i));
    for (let k = 0; k < n && opts.length; k++) { const i = opts.splice(rng.i(opts.length), 1)[0]; put('barrel', i); }
  });
  // 장식
  const decoT = TH.deco;
  L.rooms.forEach((r) => {
    const n = Math.floor(r.w * r.h / 30) + rng.i(3);
    const opts = roomCells(r, (i) => walkable(i));
    for (let k = 0; k < n && opts.length; k++) { const i = opts.splice(rng.i(opts.length), 1)[0]; put('deco', i, { d: rng.pick(decoT) }); }
  });

  // 점프로도 못 가는 아이템은 지운다
  {
    const saveKeys = L.keys; const reach = reachAll(L);
    L.things = L.things.filter((t) => !(t.t === 'item' || t.t === 'weapon') || reach[id(Math.floor(t.x / S), Math.floor(t.z / S))]);
    void saveKeys;
  }
  L.hpTotal = hpTotal;
  L.cfg = cfg;
  return L;
}

const THEMES_GEN = [
  { walls: [T.wall, T.wall, T.wall2], floors: [T.floor, T.floor2], ceil: T.ceil, lamp: 0xbfe6ff, deco: ['lamp', 'body', 'cart', 'cone', 'gore', 'chair', 'body2'] },
  { walls: [T.wall, T.wall2, T.flesh], floors: [T.floor, T.floor2], ceil: T.ceil, lamp: 0x9dff9a, deco: ['pod', 'gore', 'body', 'tendril', 'lamp', 'body2', 'gore'] },
  { walls: [T.wall, T.wall2], floors: [T.floor, T.floor2], ceil: T.ceil, lamp: 0x9fd8ff, deco: ['icicle', 'body', 'cart', 'lamp', 'cryo', 'body2'] },
  { walls: [T.wall, T.wall2, T.accent], floors: [T.floor, T.floor2], ceil: T.ceil, lamp: 0xff8a7a, deco: ['lamp', 'body', 'chair', 'gore', 'terminal', 'body2', 'beacon'] },
  { walls: [T.flesh, T.wall2, T.flesh], floors: [T.floor2, T.floor], ceil: T.ceil, lamp: 0xff6a4a, deco: ['tendril', 'gore', 'skel', 'body2', 'beacon', 'pod', 'gore'] }
];

function quant(v, q) { return Math.round(v / q) * q; }
function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
function noise2(x, y, seed) {
  const h = (ix, iy) => { let n = (ix * 374761393 + iy * 668265263 + seed * 982451653) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = h(x0, y0), b = h(x0 + 1, y0), c = h(x0, y0 + 1), d = h(x0 + 1, y0 + 1);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

function reachAll(L) {
  const W = L.W, id = (x, y) => y * W + x;
  const s = id(Math.floor(L.start.x / S), Math.floor(L.start.z / S));
  const seen = new Uint8Array(W * L.H); seen[s] = 1; const st = [s];
  while (st.length) {
    const i = st.pop(); const x = i % W, y = (i / W) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const j = id(x + dx, y + dy); if (seen[j] || L.solid[j] === 1) continue;
      const m = L.mov[j], mi = L.mov[i];
      let fj = L.fl[j]; if (m >= 0) { const mv = L.movers[m]; if (mv.kind === 'bridge') fj = mv.hi; }
      const lift = (m >= 0 && L.movers[m].kind === 'lift') || (mi >= 0 && L.movers[mi].kind === 'lift');
      if (!lift && fj - L.fl[i] > JUMP_UP) continue;
      const d = L.door[j]; const ceJ = d >= 0 ? L.doors[d].lo + L.doors[d].h : L.ce[j];
      if (ceJ - Math.max(L.fl[i], fj) < CROUCH_H) continue;
      seen[j] = 1; st.push(j);
    }
  }
  return seen;
}

// =========================================================================
// 검증 (node 시험용): 열쇠 순서대로 모두 닿는가
// =========================================================================
function validate(L) {
  const W = L.W, H = L.H, id = (x, y) => y * W + x;
  const keys = new Set();
  const probs = [];
  const passable = (i, j, up) => {
    if (L.solid[j] === 1) return false;
    const d = L.door[j];
    if (d >= 0) { const D = L.doors[d]; if (D.key && !keys.has(D.key)) return false; if (D.boss) return true; }
    const m = L.mov[j];
    let fj = L.fl[j], fi = L.fl[i];
    if (m >= 0) { const mv = L.movers[m]; if (mv.kind === 'block') return false; if (mv.kind === 'lift') return true; if (mv.kind === 'bridge') fj = mv.lo; }
    if (L.mov[i] >= 0 && L.movers[L.mov[i]].kind === 'lift') return true;
    if (fj - fi > up) return false;
    const ceJ = d >= 0 ? L.doors[d].lo + L.doors[d].h : L.ce[j];
    if (ceJ - Math.max(fi, fj) < CROUCH_H) return false;
    return true;
  };
  const flood = (up) => {
    const s = id(Math.floor(L.start.x / S), Math.floor(L.start.z / S));
    const seen = new Uint8Array(W * H); seen[s] = 1; const st = [s];
    while (st.length) { const i = st.pop(); const x = i % W, y = (i / W) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const j = id(x + dx, y + dy); if (seen[j] || !passable(i, j, up)) continue; seen[j] = 1; st.push(j); } }
    return seen;
  };
  const cellOf = (t) => id(Math.floor(t.x / S), Math.floor(t.z / S));
  for (const k of L.keys) {
    const seen = flood(STEP);
    const kt = L.things.find((t) => t.t === 'key' && t.key === k);
    if (!kt || !seen[cellOf(kt)]) probs.push('key ' + k + ' unreachable');
    keys.add(k);
  }
  const seen = flood(STEP);
  if (!L.exitPad.length || !seen[L.exitPad[0]]) probs.push('exit unreachable');
  const bt = L.things.find((t) => t.t === 'boss'); if (!bt || !seen[cellOf(bt)]) probs.push('boss unreachable');
  const seenJ = flood(JUMP_UP);
  let unreach = 0;
  for (const t of L.things) if ((t.t === 'item' || t.t === 'weapon' || t.t === 'log') && !seenJ[cellOf(t)]) {
    // 비밀문 뒤는 문이 열린다고 보고 다시 본다 (secret 문은 키 없음 → 통과로 처리됨)
    unreach++;
  }
  if (unreach) probs.push(unreach + ' items unreachable');
  L._reach = seen;
  return probs;
}

const API = { generate, validate, CH_CFG, TEX, T, S, STEP, JUMP_UP, CROUCH_H, MOB_TALL };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
else root.MF_LEVELS = API;
})(typeof window !== 'undefined' ? window : globalThis);
