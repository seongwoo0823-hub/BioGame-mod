/* BIOGENESIS — 구역 맵: 세포 자동자 동굴 생성·연결 보장·쿼터뷰 벽 그리기·충돌·길찾기·시야 */
(() => {
  'use strict';
  const BG = window.BG, T = BG.TILE;

  // 구역 크기(타일)
  const SIZE = {combat: [56, 34], elite: [48, 30], treasure: [30, 20], event: [30, 20], shop: [32, 20], heal: [30, 20], midboss: [40, 26], boss: [44, 28]};

  function gen(type, seed, deco) {
    const r = BG.rng(seed), [W, H] = SIZE[type] || SIZE.combat;
    let g = new Uint8Array(W * H); // 1 = 벽
    const open = type === 'combat' || type === 'elite';
    if (open) {
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) g[y * W + x] = (x < 2 || y < 2 || x >= W - 2 || y >= H - 2) ? 1 : (r() < .43 ? 1 : 0);
      for (let it = 0; it < 5; it++) {
        const n = new Uint8Array(W * H);
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
          if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1) { n[y * W + x] = 1; continue; }
          let c = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (g[(y + dy) * W + x + dx]) c++;
          n[y * W + x] = c >= 5 ? 1 : 0;
        }
        g = n;
      }
      // 너무 좁은 통로 넓히기: 벽 사이 1칸 틈 제거
      for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) {
        const i = y * W + x; if (g[i]) continue;
        if ((g[i - 1] && g[i + 1]) ) { g[i + 1] = 0; }
        if ((g[i - W] && g[i + W])) { g[i + W] = 0; }
      }
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (x < 2 || y < 2 || x >= W - 2 || y >= H - 2) g[y * W + x] = 1;
    } else {
      // 타원형 방(+작은 기둥)
      const cx = W / 2, cy = H / 2;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const nx = (x + .5 - cx) / (cx - 2), ny = (y + .5 - cy) / (cy - 2);
        const wob = 1 + Math.sin(Math.atan2(ny, nx) * 5 + seed) * .05;
        g[y * W + x] = (nx * nx + ny * ny > wob) ? 1 : 0;
      }
      if (type === 'boss' || type === 'midboss') {
        for (const [px, py] of [[.25, .3], [.75, .3], [.25, .72], [.75, .72]]) { const tx = (W * px) | 0, ty = (H * py) | 0; if (r() < .7) g[ty * W + tx] = 1; }
      }
    }
    // 가장 큰 연결 영역만 남기기(모든 곳이 이어지도록 보장)
    const lab = new Int32Array(W * H).fill(-1); let best = -1, bestN = 0, id = 0;
    for (let i = 0; i < W * H; i++) {
      if (g[i] || lab[i] >= 0) continue;
      const q = [i]; lab[i] = id; let n = 0;
      for (let k = 0; k < q.length; k++) { const j = q[k]; n++; const x = j % W, y = (j / W) | 0;
        for (const o of [x > 0 ? j - 1 : -1, x < W - 1 ? j + 1 : -1, j - W, j + W]) if (o >= 0 && o < W * H && !g[o] && lab[o] < 0) { lab[o] = id; q.push(o); } }
      if (n > bestN) { bestN = n; best = id; } id++;
    }
    for (let i = 0; i < W * H; i++) if (!g[i] && lab[i] !== best) g[i] = 1;
    if (open && bestN < W * H * .33) return gen(type, seed + 7919, deco); // 너무 좁으면 다시
    const floors = []; for (let i = 0; i < W * H; i++) if (!g[i]) floors.push(i);
    // 시작 지점: 왼쪽에서 가장 가까운 넓은 바닥
    let start = floors[0], bs = -1e9;
    for (const i of floors) { const x = i % W, y = (i / W) | 0; let ok = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (!g[(y + dy) * W + x + dx]) ok++;
      const s = ok * 10 - (open ? x * 3 : Math.hypot(x - W / 2, y - H * .75) * 4); if (s > bs) { bs = s; start = i; } }
    const map = {type, W, H, g, seed, floors, start: {x: (start % W) * T + T / 2, y: ((start / W) | 0) * T + T / 2}, deco: []};
    // 장식(소기관)
    const decoN = Math.floor(floors.length / 40);
    for (let k = 0; k < decoN; k++) { const i = floors[(r() * floors.length) | 0]; map.deco.push({x: (i % W) * T + r() * T, y: ((i / W) | 0) * T + r() * T, id: BG.pick(deco || ['dMito', 'dRibo', 'dGolgi', 'dVes', 'dVes', 'dER', 'dRibo'], r), flip: r() < .5}); }
    return map;
  }

  const solid = (m, tx, ty) => tx < 0 || ty < 0 || tx >= m.W || ty >= m.H || m.g[ty * m.W + tx] === 1;
  const solidAt = (m, x, y) => solid(m, Math.floor(x / T), Math.floor(y / T));

  // 구역 그림을 한 장의 캔버스로 미리 그림
  function render(m, theme) {
    const ts = BG.SPR.tileset(theme, m.seed), W = m.W, H = m.H;
    const c = document.createElement('canvas'); c.width = W * T; c.height = H * T; const x = c.getContext('2d');
    x.fillStyle = theme.bg; x.fillRect(0, 0, c.width, c.height);
    const r = BG.rng(m.seed + 3);
    for (let ty = 0; ty < H; ty++) for (let tx = 0; tx < W; tx++) {
      if (solid(m, tx, ty)) continue;
      x.drawImage(ts.floors[(r() * (r() < .7 ? 1 : 4)) | 0], tx * T, ty * T);
    }
    // 큰 세포질 얼룩
    for (let k = 0; k < (W * H) / 60; k++) { const px = r() * c.width, py = r() * c.height, rr = 6 + r() * 16; x.fillStyle = 'rgba(120,80,200,0.05)'; x.beginPath(); x.ellipse(px, py, rr, rr * .7, 0, 0, BG.TAU); x.fill(); }
    // 장식
    for (const d of m.deco) { const s = BG.SPR.get(d.id, 'i', 0); x.globalAlpha = .75; x.drawImage(s, Math.round(d.x - s.width / 2), Math.round(d.y - s.height / 2)); }
    x.globalAlpha = 1;
    // 벽 아래쪽 그림자
    for (let ty = 0; ty < H; ty++) for (let tx = 0; tx < W; tx++) {
      if (!solid(m, tx, ty) || solid(m, tx, ty + 1)) continue;
      const gy = (ty + 1) * T, gr = x.createLinearGradient(0, gy, 0, gy + 7); gr.addColorStop(0, 'rgba(5,0,12,0.55)'); gr.addColorStop(1, 'rgba(5,0,12,0)');
      x.fillStyle = gr; x.fillRect(tx * T, gy, T, 7);
    }
    // 벽: 윗면 + 앞면(쿼터뷰)
    for (let ty = 0; ty < H; ty++) for (let tx = 0; tx < W; tx++) {
      if (!solid(m, tx, ty)) continue;
      const deep = solid(m, tx - 1, ty) && solid(m, tx + 1, ty) && solid(m, tx, ty - 1) && solid(m, tx, ty + 1) && solid(m, tx - 1, ty - 1) && solid(m, tx + 1, ty + 1) && solid(m, tx + 1, ty - 1) && solid(m, tx - 1, ty + 1);
      if (deep) { x.fillStyle = theme.deep || theme.bg; x.fillRect(tx * T, ty * T, T, T); x.fillStyle = theme.wall2; for (let k = 0; k < 3; k++) if (r() < .5) x.fillRect(tx * T + ((r() * 14) | 0), ty * T + ((r() * 14) | 0), 2, 1 + (r() < .4)); continue; }
      x.drawImage(ts.walls[(r() * 3) | 0], tx * T, ty * T);
      if (!solid(m, tx, ty + 1)) x.drawImage(ts.faces[(r() * 2) | 0], tx * T, ty * T + T - 10, T, 10);
    }
    // 벽 가장자리 외곽선(바닥과 맞닿는 곳)
    x.fillStyle = '#0b0714';
    for (let ty = 0; ty < H; ty++) for (let tx = 0; tx < W; tx++) {
      if (solid(m, tx, ty)) continue;
      if (solid(m, tx - 1, ty)) x.fillRect(tx * T, ty * T, 1, T);
      if (solid(m, tx + 1, ty)) x.fillRect(tx * T + T - 1, ty * T, 1, T);
      if (solid(m, tx, ty - 1)) x.fillRect(tx * T, ty * T, T, 1);
    }
    m.canvas = c;
    return c;
  }

  // 원 vs 벽 타일 충돌 밀어내기
  function collide(m, o, r) {
    const x0 = Math.floor((o.x - r) / T), x1 = Math.floor((o.x + r) / T), y0 = Math.floor((o.y - r) / T), y1 = Math.floor((o.y + r) / T);
    let hit = false;
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      if (!solid(m, tx, ty)) continue;
      const cx = BG.clamp(o.x, tx * T, tx * T + T), cy = BG.clamp(o.y, ty * T, ty * T + T);
      let dx = o.x - cx, dy = o.y - cy; const d = Math.hypot(dx, dy);
      if (d < r) {
        hit = true;
        if (d < .0001) { // 중심이 벽 안: 가장 가까운 바닥 쪽으로
          const fx = o.x - (tx * T + T / 2), fy = o.y - (ty * T + T / 2);
          if (Math.abs(fx) > Math.abs(fy)) o.x = fx > 0 ? tx * T + T + r : tx * T - r; else o.y = fy > 0 ? ty * T + T + r : ty * T - r;
        } else { o.x += dx / d * (r - d); o.y += dy / d * (r - d); }
      }
    }
    return hit;
  }

  // 시야(벽이 가리는지)
  function los(m, ax, ay, bx, by) {
    const d = Math.hypot(bx - ax, by - ay), n = Math.ceil(d / 6);
    for (let i = 1; i < n; i++) { const t = i / n; if (solidAt(m, ax + (bx - ax) * t, ay + (by - ay) * t)) return false; }
    return true;
  }

  // 길찾기: 플레이어 위치에서 퍼지는 거리장(BFS, 8방향)
  function flow(m, px, py) {
    const W = m.W, H = m.H, N = W * H; if (!m.dist) m.dist = new Int16Array(N);
    const d = m.dist; d.fill(-1);
    const s = Math.floor(py / T) * W + Math.floor(px / T); if (s < 0 || s >= N || m.g[s]) return;
    const q = new Int32Array(N); let h = 0, t = 0; q[t++] = s; d[s] = 0;
    while (h < t) {
      const i = q[h++], x = i % W, y = (i / W) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue; const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const j = ny * W + nx; if (m.g[j] || d[j] >= 0) continue;
        if (dx && dy && (m.g[y * W + nx] || m.g[ny * W + x])) continue; // 대각선 모서리 끼임 방지
        d[j] = d[i] + 1; q[t++] = j;
      }
    }
  }
  // 거리장을 따라 다음 방향
  function flowDir(m, x, y) {
    const W = m.W, tx = Math.floor(x / T), ty = Math.floor(y / T), d = m.dist; if (!d) return null;
    const cur = d[ty * W + tx]; if (cur < 0) return null;
    let best = cur, bx = 0, by = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue; const nx = tx + dx, ny = ty + dy; if (solid(m, nx, ny)) continue;
      if (dx && dy && (solid(m, nx, ty) || solid(m, tx, ny))) continue;
      const v = d[ny * W + nx]; if (v >= 0 && v < best) { best = v; bx = dx; by = dy; }
    }
    if (!bx && !by) return null;
    const gx = (tx + bx) * T + T / 2 - x, gy = (ty + by) * T + T / 2 - y, l = Math.hypot(gx, gy) || 1;
    return {x: gx / l, y: gy / l};
  }

  // 플레이어에서 떨어진 바닥 지점 고르기
  function spawnPoint(m, px, py, minD, r = Math.random) {
    for (let k = 0; k < 80; k++) {
      const i = m.floors[(r() * m.floors.length) | 0], x = (i % m.W) * T + T / 2, y = ((i / m.W) | 0) * T + T / 2;
      if (Math.hypot(x - px, y - py) < minD) continue;
      // 주변이 열려 있어야 함
      const tx = i % m.W, ty = (i / m.W) | 0; let ok = true;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (solid(m, tx + dx, ty + dy)) ok = false;
      if (!ok && k < 60) continue;
      return {x, y};
    }
    return {x: m.start.x, y: m.start.y};
  }
  // 열린 바닥 가운데 근처
  function centerOpen(m) {
    let best = m.floors[0], bs = 1e9; const cx = m.W / 2, cy = m.H / 2;
    for (const i of m.floors) { const x = i % m.W, y = (i / m.W) | 0; const s = Math.hypot(x - cx, y - cy); if (s < bs) { bs = s; best = i; } }
    return {x: (best % m.W) * T + T / 2, y: ((best / m.W) | 0) * T + T / 2};
  }

  BG.World = {gen, render, collide, los, flow, flowDir, solid, solidAt, spawnPoint, centerOpen, SIZE};
})();
