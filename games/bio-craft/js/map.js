// 맵: 대칭으로 만들어 어느 자리나 공평함. 칸(32px)마다 높이(0 낮음 · 1 높음) · 경사로 · 걷기 · 짓기
export function hash(x, y, s = 0) { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177) | 0; h = Math.imul(h ^ h >>> 13, 1103515245); return ((h ^ h >>> 16) >>> 0) / 4294967296; }
export function vnoise(x, y, s = 0) { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = hash(i, j, s), b = hash(i + 1, j, s), c = hash(i, j + 1, s), d = hash(i + 1, j + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }

const HI = (x0, y0, x1, y1, r = 5) => ({ o: 'hi', x0, y0, x1, y1, r }), LO = (x0, y0, x1, y1, r = 4) => ({ o: 'lo', x0, y0, x1, y1, r });
const POOL = (x0, y0, x1, y1, r = 4) => ({ o: 'pool', x0, y0, x1, y1, r }), RAMP = (x, y, w, h, up) => ({ o: 'ramp', x, y, w, h, up });
const START = (x, y, side) => ({ o: 'base', x, y, side, st: 1 }), EXP = (x, y, side, g = 1) => ({ o: 'base', x, y, side, g });
export const MAPS = [
  { id: 'capil', name: '모세혈관 협곡', n: 2, w: 96, h: 96, sym: 2, theme: 'flesh', d: '언덕 위 본진과 좁은 비탈. 앞마당을 지키기 쉬운 기본 맵이에요.', ops: [
    HI(-6, -6, 30, 27, 8), RAMP(20, 27, 5, 4, 'n'), START(12, 10, 'L'), EXP(12, 37, 'L'), POOL(-4, 47, 14, 53, 4), HI(26, 40, 34, 50, 4), POOL(38, -4, 45, 16, 4),
    EXP(74, 8, 'U'), HI(58, 22, 68, 32, 4), RAMP(56, 25, 3, 4, 'e'), EXP(10, 66, 'L'), POOL(41, 29, 49, 35, 3), HI(-4, 74, 6, 100, 4) ] },
  { id: 'fores', name: '낙엽 숲 분지', n: 2, w: 96, h: 80, sym: 2, theme: 'soil', d: '가운데가 넓게 트인 숲. 옆 언덕으로 돌아가는 길이 있어요.', ops: [
    HI(-6, -6, 26, 24, 7), RAMP(26, 13, 4, 5, 'w'), START(11, 9, 'L'), EXP(38, 8, 'U'), HI(52, -5, 62, 14, 4), RAMP(54, 14, 5, 4, 'n'), POOL(27, 26, 34, 34, 3), EXP(9, 34, 'L'), HI(16, 43, 28, 51, 4), RAMP(28, 45, 3, 4, 'w'),
    POOL(44, 26, 51, 32, 3), EXP(11, 62, 'D') ] },
  { id: 'petri', name: '페트리 신전', n: 4, w: 128, h: 128, sym: 4, theme: 'agar', d: '네 모퉁이에서 시작하는 큰 배양 접시. 가운데 높은 신전을 차지해 보세요.', ops: [
    HI(-6, -6, 32, 28, 8), RAMP(21, 28, 5, 4, 'n'), START(12, 10, 'L'), EXP(12, 40, 'L'), POOL(20, 50, 30, 57, 4), POOL(46, 4, 54, 18, 4), HI(44, 30, 50, 40, 3), EXP(60, 8, 'U'),
    { o: 'hi', x0: 52, y0: 52, x1: 76, y1: 76, r: 9 }, RAMP(61, 47, 6, 5, 's') ] },
  { id: 'rich', name: '무한 영양 배지', n: 4, w: 96, h: 96, sym: 4, theme: 'agar', rich: 1, d: '포도당 결정이 끝없이 나오는 평평한 맵. 큰 병력을 마음껏 뽑아 보세요.', ops: [
    START(13, 11, 'L'), POOL(40, -4, 46, 14, 3), POOL(30, 30, 37, 37, 4) ] },
];
const SIDE = ['L', 'U', 'R', 'D'];
export function buildMap(id) {
  const M = MAPS.find(m => m.id === id) || MAPS[0], W = M.w, H = M.h, N = W * H;
  const lvl = new Uint8Array(N), ramp = new Uint8Array(N), pool = new Uint8Array(N), walk = new Uint8Array(N).fill(1), build = new Uint8Array(N).fill(1), res = [], bases = [];
  const K = M.sym === 4 ? 4 : 2;
  const rot = (x, y, k) => K === 2 ? (k ? [W - 1 - x, H - 1 - y] : [x, y]) : k === 0 ? [x, y] : k === 1 ? [W - 1 - y, x] : k === 2 ? [W - 1 - x, H - 1 - y] : [y, W - 1 - x];
  const inside = (o, x, y) => { const n = (vnoise(x * .35, y * .35, 7) - .5) * 3.2, cx = (o.x0 + o.x1) / 2, cy = (o.y0 + o.y1) / 2, hx = (o.x1 - o.x0) / 2 - o.r, hy = (o.y1 - o.y0) / 2 - o.r, dx = Math.max(0, Math.abs(x - cx) - hx), dy = Math.max(0, Math.abs(y - cy) - hy); return Math.sqrt(dx * dx + dy * dy) < o.r + n; };
  for (const pass of ['hi', 'lo', 'pool', 'ramp']) for (const o of M.ops) if (o.o === pass) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (pass === 'ramp') { if (x < o.x || y < o.y || x >= o.x + o.w || y >= o.y + o.h) continue; } else if (!inside(o, x, y)) continue;
    for (let k = 0; k < K; k++) { const [a, b] = rot(x, y, k); if (a < 0 || b < 0 || a >= W || b >= H) continue; const i = b * W + a;
      if (pass === 'hi') lvl[i] = 1; else if (pass === 'lo') lvl[i] = 0; else if (pass === 'pool') { if (!lvl[i]) pool[i] = 1; }
      else { lvl[i] = 0; pool[i] = 0; ramp[i] = 1 + ('nesw'.indexOf(o.up) + (K === 4 ? k : k * 2)) % 4; } }   // 경사로 방향: 1 위쪽이 높음 · 2 오른쪽 · 3 아래 · 4 왼쪽
  }
  // 절벽: 높은 땅에 붙은 낮은 칸은 못 지나감
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (pool[i]) { walk[i] = 0; build[i] = 0; } if (ramp[i]) { build[i] = 0; continue; }
    let near = 0, edge = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const p = x + a, q = y + b; if (p < 0 || q < 0 || p >= W || q >= H) continue; const j = q * W + p; if (lvl[j] > lvl[i]) near = 1; if (ramp[j] || pool[j]) edge = 1; }
    if (near) { walk[i] = 0; build[i] = 0; } if (edge) build[i] = 0; if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1) build[i] = 0; if (y === H - 1) walk[i] = 0; }
  // 자원
  const put = (k, x, y, amt) => { const w = k === 'm' ? 2 : 4, h = k === 'm' ? 1 : 2; if (x < 0 || y < 0 || x + w > W || y + h > H) return; res.push({ k, x, y, w, h, amt }); };
  for (const o of M.ops) if (o.o === 'base') for (let k = 0; k < K; k++) {
    let [cx, cy] = rot(o.x + 1.5, o.y + 1, k); const hx = Math.round(cx - 1.5), hy = Math.round(cy - 1), sd = SIDE[(SIDE.indexOf(o.side) + (K === 4 ? k : k * 2)) % 4], ma = M.rich ? 50000 : o.st ? 1500 : 1500, n = o.st ? 9 : 7;
    const off = [0, 1, 2, 2, 2, 2, 1, 0, 1];
    for (let i = 0; i < n; i++) { if (sd === 'L' || sd === 'R') { const y = hy - 3 + i, x = sd === 'L' ? hx - 4 - off[i] : hx + 6 + off[i]; put('m', x, y, ma); } else { const up = sd === 'U', j = i - 3, x = hx + 1 + (i % 2 ? -1 : 0) + (Math.floor(i / 2) - 2) * 2 + (i % 2), y = up ? hy - 4 - (i % 2) - (Math.abs(j) < 3 ? 1 : 0) : hy + 6 + (i % 2) + (Math.abs(j) < 3 ? 1 : 0); put('m', x, y, ma); } }
    if (sd === 'L' || sd === 'R') put('g', hx, sd === 'L' ? hy - 6 : hy + 7, M.rich ? 50000 : 5000); else put('g', sd === 'U' ? hx + 8 : hx - 8, hy, M.rich ? 50000 : 5000);
    bases.push({ x: hx, y: hy, start: o.st ? 1 : 0, k, side: sd });
  }
  // 자원 둘레는 평평하게
  for (const r of res) for (let y = r.y - 1; y <= r.y + r.h; y++) for (let x = r.x - 1; x <= r.x + r.w; x++) if (x >= 0 && y >= 0 && x < W && y < H) { const i = y * W + x; if (pool[i]) { pool[i] = 0; walk[i] = 1; } }
  const starts = bases.filter(b => b.start).sort((a, b) => a.k - b.k);
  return { id: M.id, def: M, W, H, lvl, ramp, pool, walk, build, res, bases, starts, theme: M.theme };
}
