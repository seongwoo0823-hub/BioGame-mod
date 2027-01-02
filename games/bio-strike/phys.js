/* 바이오 스트라이크 물리 · 길찾기
   충돌: 축에 맞춘 상자 W.boxes {minx..maxz, mat} + 경사 W.ramps {minx,maxx,minz,maxz,y0,y1,dir} (dir 0=+x 1=-x 2=+z 3=-z 쪽이 높음, under=true 면 아래가 빈 계단)
   RB: 탄피·탄창·파편처럼 작은 물체의 간이 강체 (중력·튕김·마찰·구르기·잠들기) */
'use strict';
const V3 = THREE.Vector3;
/* 상자를 4m 칸으로 나눠 근처 것만 봄. 상자가 늘거나 줄면 다시 만들고, 자리만 옮겼으면 W.boxV++ 로 알림 */
const GRID = {
  of(W) { const g = W._grid, B = W.boxes, n = B.length; if (g && g.n === n && g.v === W.boxV && g.a === B[0] && g.b === B[n - 1]) return g; return this.make(W); },
  make(W) {
    const S = (W.S || 34) + 9, C = 4, N = Math.ceil(S * 2 / C), cells = Array.from({ length: N * N }, () => []), B = W.boxes, big = [], c = v => Math.max(0, Math.min(N - 1, Math.floor((v + S) / C)));
    for (const b of B) { b._s = 0; if (b.maxx - b.minx > 60 && b.maxz - b.minz > 60) { big.push(b); continue; } for (let z = c(b.minz); z <= c(b.maxz); z++) for (let x = c(b.minx); x <= c(b.maxx); x++) cells[z * N + x].push(b); }
    return W._grid = { n: B.length, v: W.boxV, a: B[0], b: B[B.length - 1], S, C, N, cells, big, st: 1 };
  },
  near(W, x0, z0, x1, z1, out) { const g = this.of(W), st = ++g.st, c = v => Math.max(0, Math.min(g.N - 1, Math.floor((v + g.S) / g.C))); out.length = 0; for (const b of g.big) out.push(b); const X0 = c(x0), X1 = c(x1), Z1 = c(z1); for (let z = c(z0); z <= Z1; z++) for (let x = X0; x <= X1; x++) for (const b of g.cells[z * g.N + x]) if (b._s !== st) { b._s = st; out.push(b); } return out; }
};
const _nb = [], _nb2 = [];
const PHYS = {
  lastN: new V3(0, 1, 0), lastBox: null, lastAxis: null,
  rampY(r, x, z) { const u = r.dir < 2 ? (x - r.minx) / (r.maxx - r.minx) : (z - r.minz) / (r.maxz - r.minz), t = clamp(r.dir & 1 ? 1 - u : u, 0, 1); return r.y0 + (r.y1 - r.y0) * t; },
  // 기둥 모양 캐릭터를 상자·경사와 충돌 처리. e: {pos(발), vel, r, h, ground}
  move(W, e, dt, step) {
    const r = e.r, h = e.h, p = e.pos, ex = Math.abs(e.vel.x * dt) + r + .6, ez = Math.abs(e.vel.z * dt) + r + .6, B = GRID.near(W, p.x - ex, p.z - ez, p.x + ex, p.z + ez, _nb), n = B.length, RM = W.ramps || []; step = step == null ? .45 : step; e.hitWall = false; e.onRamp = null;
    for (let ax = 0; ax < 2; ax++) {
      const v = ax ? e.vel.z : e.vel.x; if (!v) continue; if (ax) p.z += v * dt; else p.x += v * dt;
      for (let i = 0; i < n; i++) {
        const b = B[i]; if (p.y >= b.maxy - .001 || p.y + h <= b.miny || p.x + r <= b.minx || p.x - r >= b.maxx || p.z + r <= b.minz || p.z - r >= b.maxz) continue;
        if (b.maxy - p.y <= step && e.ground) { let up = b.maxy; for (let j = 0; j < n; j++) { const c = B[j]; if (c.maxy > up && c.maxy - p.y <= step && p.x + r > c.minx && p.x - r < c.maxx && p.z + r > c.minz && p.z - r < c.maxz) up = c.maxy; } if (!this.blockedAbove(W, e, up)) { p.y = up; continue; } } // 계단 옆면처럼 여러 단에 한꺼번에 닿으면 가장 높은 단으로 오름
        if (RM.length && b.maxy - p.y < 1 && this.rampOver(W, e, b.maxy)) continue;
        if (ax) p.z = v > 0 ? b.minz - r - .001 : b.maxz + r + .001; else p.x = v > 0 ? b.minx - r - .001 : b.maxx + r + .001; e.hitWall = true;
      }
      for (const q of RM) { if (p.x + r <= q.minx || p.x - r >= q.maxx || p.z + r <= q.minz || p.z - r >= q.maxz) continue; const y = this.rampY(q, p.x, p.z); if (y - p.y <= step || p.y + h <= (q.under ? y - .35 : q.y0)) continue; if (q.under && p.y + h < y) continue; if (ax) p.z = v > 0 ? q.minz - r - .001 : q.maxz + r + .001; else p.x = v > 0 ? q.minx - r - .001 : q.maxx + r + .001; e.hitWall = true; }
    }
    const py = p.y; p.y += e.vel.y * dt; let floor = W.floorY || 0, ceil = Infinity; e.floorBox = null;
    for (let i = 0; i < n; i++) { const b = B[i]; if (p.x + r <= b.minx || p.x - r >= b.maxx || p.z + r <= b.minz || p.z - r >= b.maxz) continue; if (py >= b.maxy - .05) { if (b.maxy > floor) { floor = b.maxy; e.floorBox = b; } } else if (py + h <= b.miny + .05 && b.miny < ceil) ceil = b.miny; }
    for (const q of RM) { if (p.x + r * .4 <= q.minx || p.x - r * .4 >= q.maxx || p.z + r * .4 <= q.minz || p.z - r * .4 >= q.maxz) continue; const y = this.rampY(q, p.x, p.z); if (py >= y - .5) { if (y > floor) { floor = y; e.floorBox = q; e.onRamp = q; } } else if (q.under && py + h <= y && y - .3 < ceil) ceil = y - .3; }
    const was = e.ground; e.ground = false;
    if (p.y <= floor) { p.y = floor; if (e.vel.y < 0) { e.landV = e.vel.y; e.vel.y = 0; } e.ground = true; } else if (was && e.vel.y <= 0 && p.y - floor < .4) { p.y = floor; e.vel.y = 0; e.ground = true; }
    if (p.y + h > ceil) { p.y = ceil - h; if (e.vel.y > 0) e.vel.y = 0; }
  },
  rampOver(W, e, top) { const p = e.pos; for (const q of W.ramps) { if (p.x <= q.minx - e.r || p.x >= q.maxx + e.r || p.z <= q.minz - e.r || p.z >= q.maxz + e.r) continue; const y = this.rampY(q, p.x, p.z); if (Math.abs(y - p.y) < .5 && y > top - .5) return true; } return false; },
  blockedAbove(W, e, y, h) { const p = e.pos, r = e.r, B = GRID.near(W, p.x - r, p.z - r, p.x + r, p.z + r, _nb2); h = h || e.h; for (let i = 0; i < B.length; i++) { const b = B[i]; if (b.miny >= y + h || b.maxy <= y + .01 || p.x + r <= b.minx || p.x - r >= b.maxx || p.z + r <= b.minz || p.z - r >= b.maxz) continue; return true; } return false; },
  floorAt(W, x, z, r, maxY) { let f = W.floorY || 0; this.lastBox = null; for (const b of GRID.near(W, x - r, z - r, x + r, z + r, _nb2)) { if (x + r <= b.minx || x - r >= b.maxx || z + r <= b.minz || z - r >= b.maxz) continue; if (b.maxy <= maxY + .01 && b.maxy > f) { f = b.maxy; this.lastBox = b; } } for (const q of W.ramps || []) if (x > q.minx && x < q.maxx && z > q.minz && z < q.maxz) { const y = this.rampY(q, x, z); if (y <= maxY + .01 && y > f) { f = y; this.lastBox = q; } } return f; },
  // 밟거나 맞은 곳의 재질: concrete metal dirt grass water wood glass
  matOf(W, b, x, y, z) { if (b && b.mat) return b.mat; if (!b && W.matAt) return W.matAt(x, y, z) || W.groundMat || 'concrete'; return b ? 'concrete' : W.groundMat || 'concrete'; },
  // 선이 상자에 닿는 가장 가까운 거리. 바닥(y=0) 포함. 닿은 면: PHYS.lastN, 상자: PHYS.lastBox
  ray(W, o, d, maxT) {
    let best = maxT == null ? Infinity : maxT, nrm = null, hb = null; const ox = o.x, oy = o.y - (W.floorY || 0), dx = d.x, dy = d.y, dz = d.z, oY = o.y, oz = o.z, N = this.lastN; if (dy < 0) { const t = -oy / dy; if (t > 0 && t < best) { best = t; nrm = 1; } }
    const ix = 1 / (dx || 1e-9), iy = 1 / (dy || 1e-9), iz = 1 / (dz || 1e-9);
    const test = b => {
      let a = (b.minx - ox) * ix, c = (b.maxx - ox) * ix, t0 = a < c ? a : c, t1 = a < c ? c : a, ax = 0; if (t1 < 0 || t0 > best) return;
      a = (b.miny - oY) * iy; c = (b.maxy - oY) * iy; let u = a < c ? a : c, w = a < c ? c : a; if (u > t0) { t0 = u; ax = 1; } if (w < t1) t1 = w; if (t0 > t1) return;
      a = (b.minz - oz) * iz; c = (b.maxz - oz) * iz; u = a < c ? a : c; w = a < c ? c : a; if (u > t0) { t0 = u; ax = 2; } if (w < t1) t1 = w; if (t0 > t1) return;
      if (t0 > 0 && t0 < best) { best = t0; nrm = ax; hb = b; }
    };
    const g = GRID.of(W), S = g.S, C = g.C, M = g.N, st = ++g.st; for (const b of g.big) test(b);
    if (Math.abs(ox) >= S || Math.abs(oz) >= S) { for (const b of W.boxes) test(b); }
    else { let cx = Math.floor((ox + S) / C), cz = Math.floor((oz + S) / C); const sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1, qx = Math.abs(C * ix), qz = Math.abs(C * iz); let tx = ((cx + (dx > 0 ? 1 : 0)) * C - S - ox) * ix, tz = ((cz + (dz > 0 ? 1 : 0)) * C - S - oz) * iz; if (Math.abs(dx) < 1e-9) tx = Infinity; if (Math.abs(dz) < 1e-9) tz = Infinity; let t = 0; while (cx >= 0 && cz >= 0 && cx < M && cz < M && t <= best) { const L = g.cells[cz * M + cx]; for (let i = 0; i < L.length; i++) { const b = L[i]; if (b._s !== st) { b._s = st; test(b); } } if (tx < tz) { t = tx; tx += qx; cx += sx; } else { t = tz; tz += qz; cz += sz; } } }
    let rn = null; for (const q of W.ramps || []) { // 쐐기: 상자 ∩ 경사면 아래
      let a = (q.minx - ox) * ix, c = (q.maxx - ox) * ix, t0 = Math.min(a, c), t1 = Math.max(a, c), ax = 0; a = (q.minz - oz) * iz; c = (q.maxz - oz) * iz; if (Math.min(a, c) > t0) { t0 = Math.min(a, c); ax = 2; } t1 = Math.min(t1, Math.max(a, c)); a = (q.y0 - oY) * iy; c = (q.y1 - oY) * iy; if (Math.min(a, c) > t0) { t0 = Math.min(a, c); ax = 1; } t1 = Math.min(t1, Math.max(a, c)); if (t0 > t1 || t1 < 0 || t0 > best) continue;
      const al = q.dir < 2, L = al ? q.maxx - q.minx : q.maxz - q.minz, s = (q.y1 - q.y0) / L * (q.dir & 1 ? -1 : 1), b0 = q.dir & 1 ? q.y1 : q.y0, o1 = al ? ox - q.minx : oz - q.minz, d1 = al ? dx : dz, f0 = oY - b0 - s * o1, df = dy - s * d1; let sl = false; if (q.under) { if (Math.abs(df) < 1e-9) continue; const t = -f0 / df; if (t <= Math.max(t0, 0) || t > t1 || t >= best) continue; best = t; sl = true; } else { if (df < 0) { const t = -f0 / df; if (t > t0) { t0 = t; sl = true; } } else if (df > 0) t1 = Math.min(t1, -f0 / df); else if (f0 > 0) continue; if (t0 > t1 || t0 <= 0 || t0 >= best) continue; best = t0; }
      nrm = sl ? 1 : ax; hb = q; rn = sl ? [al ? -s : 0, 1, al ? 0 : -s] : null;
    }
    this.lastAxis = nrm; this.lastBox = hb; if (rn && hb && hb.dir != null) { N.set(rn[0], rn[1], rn[2]).normalize(); if (N.dot(d) > 0) N.negate(); } else N.set(nrm === 0 ? -Math.sign(dx) : 0, nrm === 1 ? -Math.sign(dy) || 1 : 0, nrm === 2 ? -Math.sign(dz) : 0); return best;
  },
  raySphere(o, d, c, r) { const ox = o.x - c.x, oy = o.y - c.y, oz = o.z - c.z, b = ox * d.x + oy * d.y + oz * d.z, cc = ox * ox + oy * oy + oz * oz - r * r, h = b * b - cc; if (h < 0) return Infinity; const t = -b - Math.sqrt(h); return t > 0 ? t : cc < 0 ? 0 : Infinity; },
  los(W, a, b) { const d = _los.subVectors(b, a), L = d.length(); if (L < .01) return true; d.divideScalar(L); return PHYS.ray(W, a, d, L) >= L - .05; }
};
const _los = new V3();
/* 1m 격자 길찾기. 칸마다 설 수 있는 높이를 최대 3층까지 기억해 계단·옥상·다리 밑을 구분함 */
class Nav {
  constructor(W) { this.W = W; this.S = W.S + 2; this.N = this.S * 2; const n = this.N * this.N; this.lv = new Float32Array(n * 3).fill(-99); this.top = new Float32Array(n * 12); this.ceil = new Float32Array(n * 3).fill(99); this.cache = new Map(); this.q = new Int32Array(n * 3); this.scan(0, 0, this.N - 1, this.N - 1); }
  scan(x0, z0, x1, z1) {
    const N = this.N, S = this.S, lv = this.lv, all = this.W.boxes.filter(b => !b.door), X0 = x0 - S - 1, X1 = x1 - S + 2, Z0 = z0 - S - 1, Z1 = z1 - S + 2, near = all.filter(b => b.maxx > X0 && b.minx < X1 && b.maxz > Z0 && b.minz < Z1), cols = [];
    for (let x = x0; x <= x1; x++) { const wx = x - S + .5, col = near.filter(b => b.maxx > wx - .3 && b.minx < wx + .3); for (let z = z0; z <= z1; z++) { const wz = z - S + .5, i = (z * N + x) * 3; cols.length = 0; for (const b of col) if (b.maxz > wz - .3 && b.minz < wz + .3) cols.push(b); let k = 0; lv[i] = lv[i + 1] = lv[i + 2] = -99; const T = [this.W.floorY || 0]; for (const q of this.W.ramps || []) if (wx > q.minx && wx < q.maxx && wz > q.minz && wz < q.maxz) { const y = PHYS.rampY(q, wx, wz); if (y > T[0] + .05) { if (!q.under) T[0] = y; else T.push(y); } } for (const b of cols) if (b.maxx > wx - .08 && b.minx < wx + .08 && b.maxz > wz - .08 && b.minz < wz + .08 && b.maxy < 9) T.push(b.maxy); T.sort((a, b) => a - b); for (const t of T) { if (k > 2 || k && t - lv[i + k - 1] < .1) continue; let ok = true; for (const b of cols) if (b.maxy > t + .55 && b.miny < t + 1.6) { ok = false; break; } if (!ok) continue; let m = 99; for (const b of cols) if (b.miny > t + 1.2 && b.miny < m && b.maxx > wx - .08 && b.minx < wx + .08 && b.maxz > wz - .08 && b.minz < wz + .08) m = b.miny; this.ceil[i + k] = m; lv[i + k++] = t; } } }
    // 옆 칸 사이에 걸치는 상자의 가장 높은 윗면도 기억함 (얇은 난간·울타리·계단 옆면. 방향마다 하나: +x, -x, +z, -z)
    const top = this.top, R = .49; for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { const i = (z * N + x) * 3, wx = x - S + .5, wz = z - S + .5; for (let k = 0; k < 3; k++) { const y = lv[i + k], o = (i + k) * 4; top[o] = top[o + 1] = top[o + 2] = top[o + 3] = -99; if (y < -50) continue; for (const b of near) { const h = b.maxy; if (h <= y + .05 || b.miny >= y + 1.5 || b.minx >= wx + 1 || b.maxx <= wx - 1 || b.minz >= wz + 1 || b.maxz <= wz - 1) continue; if (b.minz < wz + R && b.maxz > wz - R) { if (b.maxx > wx && h > top[o]) top[o] = h; if (b.minx < wx && h > top[o + 1]) top[o + 1] = h; } if (b.minx < wx + R && b.maxx > wx - R) { if (b.maxz > wz && h > top[o + 2]) top[o + 2] = h; if (b.minz < wz && h > top[o + 3]) top[o + 3] = h; } } } }
    this.cache.clear();
  }
  // 두 칸(층 번호 i → j, 방향 s: 0=+x 1=-x 2=+z 3=-z) 사이가 막혔는지: 높은 쪽 바닥을 기준으로 봄
  // 뛰어내리는 길은 아래층 위에 바닥판이나 밟을 층이 없을 때만 (위층 바닥을 뚫고 떨어지지 않게)
  shut(i, j, s) { const a = this.lv[i], b = this.lv[j]; if (Math.abs(a - b) > .78) { const l = a > b ? j : i, y = a > b ? a : b; if (this.ceil[l] < y + .5) return true; if (l % 3 < 2) { const u = this.lv[l + 1]; if (u > -50 && u <= y + .78) return true; } }
    const t = a >= b ? this.top[i * 4 + s] : this.top[j * 4 + (s ^ 1)], hi = a >= b ? a : b, lo = a >= b ? b : a; return t > hi + .55 || t > hi + .05 && t > lo + .78; }
  redo(boxes) { const c = v => clamp(Math.floor(v + this.S), 0, this.N - 1); for (const b of boxes) this.scan(c(b.minx - 1.1), c(b.minz - 1.1), c(b.maxx + 1.1), c(b.maxz + 1.1)); }
  node(x, y, z) { const N = this.N, cx = clamp(Math.floor(x + this.S), 0, N - 1), cz = clamp(Math.floor(z + this.S), 0, N - 1); let b = -1, bd = 1e9; for (let r = 0; r < 3 && (b < 0 || bd > 4); r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue; const nx = cx + dx, nz = cz + dz; if (nx < 0 || nz < 0 || nx >= N || nz >= N) continue; const i = (nz * N + nx) * 3; for (let k = 0; k < 3; k++) { const h = this.lv[i + k]; if (h < -50) break; const d = Math.abs(y - h) + (h > y + .8 ? 4 : 0) + Math.hypot(dx, dz) * .5; if (d < bd) { bd = d; b = i + k; } } } return b; }
  field(p, now) {
    const c = this.node(p.x, p.y, p.z); if (c < 0) return null; const k = this.cache.get(c); if (k && now - k.t < 1.2) return k.f; const N = this.N, lv = this.lv, f = k ? k.f : this.cache.size > 20 ? this.recycle() : new Uint16Array(N * N * 3), q = this.q; f.fill(65535); let h = 0, t = 0; f[c] = 0; q[t++] = c;
    for (let ps = 0; ps < 2; ps++) { while (h < t) { const i = q[h++], cell = (i / 3) | 0, ix = cell % N, iz = (cell / N) | 0, nd = f[i] + 1, y = lv[i]; for (let s = 0; s < 4; s++) { const nx = ix + (s === 0) - (s === 1), nz = iz + (s === 2) - (s === 3); if (nx < 0 || nz < 0 || nx >= N || nz >= N) continue; const j = (nz * N + nx) * 3; for (let m = 0; m < 3; m++) { const u = lv[j + m]; if (u < -50) break; const up = y - u; if (up > .78 || up < -5) continue; if (f[j + m] > nd && !this.shut(i, j + m, s)) { f[j + m] = nd; q[t++] = j + m; } } } }
      // 상자 위처럼 걸어서 갈 수 없는 곳에 서 있으면 그 둘레의 바닥까지 오게 함
      if (ps || t > 90) break; const cell = (c / 3) | 0, cx = cell % N, cz = (cell / N) | 0; for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) { const nx = cx + dx, nz = cz + dz; if (nx < 0 || nz < 0 || nx >= N || nz >= N) continue; const j = (nz * N + nx) * 3; for (let m = 0; m < 3; m++) if (lv[j + m] >= -50 && f[j + m] === 65535) { f[j + m] = 1; q[t++] = j + m; } } }
    this.cache.set(c, { f, t: now }); return f;
  }
  recycle() { const k = this.cache.keys().next().value, f = this.cache.get(k).f; this.cache.delete(k); return f; }
  dir(f, p, out) {
    if (!f) return false; const N = this.N, c = this.node(p.x, p.y, p.z); if (c < 0) return false; const cell = (c / 3) | 0, cx = cell % N, cz = (cell / N) | 0, lv = this.lv; let best = f[c], bx = 0, bz = 0;
    // 한 칸 옮겨 갈 때 가장 가까운 층
    const go = (i, s) => { const cl = (i / 3) | 0, x = cl % N + (s === 0) - (s === 1), z = ((cl / N) | 0) + (s === 2) - (s === 3); if (x < 0 || z < 0 || x >= N || z >= N) return -1; const j = (z * N + x) * 3, y = lv[i]; let b = -1; for (let m = 0; m < 3; m++) { const u = lv[j + m]; if (u < -50) break; if (u - y <= .78 && y - u < 5 && !this.shut(i, j + m, s) && (b < 0 || f[j + m] < f[b])) b = j + m; } return b; };
    const e = [go(c, 0), go(c, 1), go(c, 2), go(c, 3)]; for (let s = 0; s < 4; s++) if (e[s] >= 0 && f[e[s]] < best) { best = f[e[s]]; bx = (s === 0) - (s === 1); bz = (s === 2) - (s === 3); }
    for (let sx = 0; sx < 2; sx++) for (let sz = 2; sz < 4; sz++) { if (e[sx] < 0 || e[sz] < 0) continue; const a = go(e[sx], sz), b = go(e[sz], sx); if (a < 0 || a !== b || f[a] + .4 >= best) continue; best = f[a] + .4; bx = sx ? -1 : 1; bz = sz === 2 ? 1 : -1; }
    if (!bx && !bz) return false; const tx = cx + bx + .5 - this.S - p.x, tz = cz + bz + .5 - this.S - p.z, L = Math.hypot(tx, tz) || 1; out.x = tx / L; out.z = tz / L; return true;
  }
}

/* ===================== 작은 강체 ===================== */
const RB = (() => {
  const L = [], g = 9.81, t = new V3(), t2 = new V3(), rv = new V3(), nn = new V3(), im = new V3(), iq = new THREE.Quaternion(), dq = new THREE.Quaternion();
  /* o: {obj 또는 set(pos,quat), pos, quat, vel, ang, half:[x,y,z], mass, bounce, fric, life, snd, onEnd} */
  function add(o) {
    const h = o.half || [.02, .02, .02], b = { o, obj: o.obj, pos: o.pos.clone(), q: o.quat ? o.quat.clone() : new THREE.Quaternion(), v: o.vel ? o.vel.clone() : new V3(), w: o.ang ? o.ang.clone() : new V3(), h, m: o.mass || 1, e: o.bounce == null ? .35 : o.bounce, f: o.fric == null ? .5 : o.fric, life: o.life || 12, sl: 0, hit: 0, r: Math.hypot(h[0], h[1], h[2]) };
    b.I = (h[0] * h[0] + h[1] * h[1] + h[2] * h[2]) * .5 + 1e-6; b.c = []; for (let i = 0; i < 8; i++) b.c.push(new V3(i & 1 ? h[0] : -h[0], i & 2 ? h[1] : -h[1], i & 4 ? h[2] : -h[2])); L.push(b); return b;
  }
  const near = [];
  function step(W, b, dt) {
    b.v.y -= g * dt; const k = Math.exp(-.12 * dt); b.v.multiplyScalar(k); b.w.multiplyScalar(Math.exp(-.5 * dt)); b.pos.addScaledVector(b.v, dt); const wl = b.w.length(); if (wl > 1e-4) { dq.setFromAxisAngle(t.copy(b.w).multiplyScalar(1 / wl), wl * dt); b.q.premultiply(dq).normalize(); }
    GRID.near(W, b.pos.x - b.r, b.pos.z - b.r, b.pos.x + b.r, b.pos.z + b.r, near); let con = 0, dx = 0, dy = 0, dz = 0;
    for (const c of b.c) {
      t.copy(c).applyQuaternion(b.q); const x = b.pos.x + t.x, y = b.pos.y + t.y, z = b.pos.z + t.z; let pen = 0; const fl = W.floorY || 0; if (y < fl) { pen = fl - y; nn.set(0, 1, 0); }
      for (const a of near) { if (x <= a.minx || x >= a.maxx || y <= a.miny || y >= a.maxy || z <= a.minz || z >= a.maxz) continue; const u = a.maxy - y, q = [u, x - a.minx, a.maxx - x, z - a.minz, a.maxz - z, y - a.miny]; let m = 0; for (let i = 1; i < 6; i++) if (q[i] < q[m]) m = i; if (u < .06 && b.v.y <= 0) m = 0; if (q[m] > pen) { pen = q[m]; nn.set(m === 1 ? -1 : m === 2 ? 1 : 0, m === 0 ? 1 : m === 5 ? -1 : 0, m === 3 ? -1 : m === 4 ? 1 : 0); } }
      for (const a of W.ramps || []) { if (x <= a.minx || x >= a.maxx || z <= a.minz || z >= a.maxz) continue; const u = PHYS.rampY(a, x, z) - y; if (u > 0 && u < .25 && u > pen) { pen = u; const s = (a.y1 - a.y0) / (a.dir < 2 ? a.maxx - a.minx : a.maxz - a.minz) * (a.dir & 1 ? -1 : 1); nn.set(a.dir < 2 ? -s : 0, 1, a.dir < 2 ? 0 : -s).normalize(); } }
      if (pen <= 0) continue; con++; const ax = nn.x * pen, ay = nn.y * pen, az = nn.z * pen; if (Math.abs(ax) > Math.abs(dx)) dx = ax; if (Math.abs(ay) > Math.abs(dy)) dy = ay; if (Math.abs(az) > Math.abs(dz)) dz = az;
      rv.crossVectors(b.w, t).add(b.v); const vn = rv.dot(nn); if (vn >= 0) continue; t2.crossVectors(t, nn); const K = 1 + t2.lengthSq() / b.I, j = -(1 + (vn < -.5 ? b.e : 0)) * vn / K; im.copy(nn).multiplyScalar(j); rv.addScaledVector(nn, -vn); const vt = rv.length(); if (vt > 1e-4) { rv.multiplyScalar(1 / vt); t2.crossVectors(t, rv); im.addScaledVector(rv, -Math.min(b.f * j, vt / (1 + t2.lengthSq() / b.I))); }
      b.v.add(im); t2.crossVectors(t, im).multiplyScalar(1 / b.I); b.w.add(t2); if (vn < -1 && b.o.snd && b.hit < (b.o.maxSnd || 3)) { const n = G.time; if (n - (b.ht || 0) > .07) { b.ht = n; b.hit++; b.o.snd(b, -vn, PHYS.matOf(W, null, x, y, z)); } }
    }
    if (con) { b.pos.x += dx; b.pos.y += dy; b.pos.z += dz; } const mw = 14; if (b.w.lengthSq() > mw * mw * 25) b.w.setLength(mw * 5); return con;
  }
  function update(dt) {
    const W = G.W; if (!W) return; const n = dt > .02 ? 3 : 2, h = Math.min(dt, .05) / n; for (let i = L.length - 1; i >= 0; i--) {
      const b = L[i]; b.life -= dt; if (b.life <= 0 || b.pos.y < -15) { kill(i); continue; } if (b.sl < .35) { let c = 0; for (let k = 0; k < n; k++) c = Math.max(c, step(W, b, h)); if (c && b.v.lengthSq() < .03 && b.w.lengthSq() * Math.max(b.r * b.r, .0004) < Math.max(.018, 1.2 * b.r * b.r)) b.sl += dt; else b.sl = Math.max(0, b.sl - dt); if (b.sl >= .35) { b.v.set(0, 0, 0); b.w.set(0, 0, 0); } }
      const s = Math.min(1, b.life * 2); if (b.obj) { b.obj.position.copy(b.pos); b.obj.quaternion.copy(b.q); } if (b.o.set) b.o.set(b.pos, b.q, s);
    }
  }
  function kill(i) { const b = L[i]; L.splice(i, 1); if (b.o.set) b.o.set(b.pos, b.q, 0); if (b.o.onEnd) b.o.onEnd(b); }
  return { add, update, list: L, clear() { while (L.length) kill(L.length - 1); }, push(p, R, k) { for (const b of L) { t.subVectors(b.pos, p); const d = t.length(); if (d > R || d < .01) continue; b.sl = 0; const q = k * (1 - d / R); b.v.addScaledVector(t.multiplyScalar(1 / d), q); b.v.y += q * .5; b.w.set(rand(-9, 9), rand(-9, 9), rand(-9, 9)); } } };
})();
