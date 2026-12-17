// 생물의 번제 — 2~6구역 환경 그림 (독창 디자인)
// 2 모세혈관 내벽 · 3 위 점막 · 4 폐포 · 5 신경 그물 · 6 핵 속 염색질
(function () {
  'use strict';
  const CR = window.CR, A = CR.ART, T = CR.T, RW = CR.RW, RH = CR.RH;
  const sh = CR.shade, mix = CR.mix, put = A.put, noise2 = A.noise2;
  const X0 = T, Y0 = T, X1 = RW - T, Y1 = RH - T;

  /* ───────── 팔레트 (벽 4단 + 구역 고유 색) ───────── */
  Object.assign(A.PAL, {
    2: { wallTop: '#f08a96', wallMid: '#b8414f', wallDeep: '#701a2b', wallDark: '#2c0611', wound: '#9a1e30', wound2: '#4a0816',
         base: '#8a2232', base2: '#a02c3e', memb: '#5a1020', nuc: '#6c1730', rbc: '#e0384c', plasma: '#c2505e', vig: 'rgba(40,0,8,0.5)' },
    3: { wallTop: '#dfe596', wallMid: '#9fa846', wallDeep: '#5a6320', wallDark: '#22270a', wound: '#7c8a24', wound2: '#3a4410',
         base: '#8e9a3a', base2: '#a2ac48', memb: '#5e6a1e', pit: '#3a420e', mucus: '#e6f0b0', acid: '#c8f23c', vig: 'rgba(16,22,0,0.5)' },
    4: { wallTop: '#eef4fb', wallMid: '#a9bbcf', wallDeep: '#5d7089', wallDark: '#1e2836', wound: '#8496ae', wound2: '#3a4860',
         base: '#9fb2c8', base2: '#b8c8da', memb: '#6a7c96', cap: '#c9707f', pink: '#d6b0bf', vig: 'rgba(8,16,30,0.45)' },
    5: { wallTop: '#c2b2f6', wallMid: '#6c5ac4', wallDeep: '#392b7c', wallDark: '#100a2c', wound: '#4a3a9a', wound2: '#1e1650',
         base: '#2a2258', base2: '#33296a', fiber: '#5f4fae', glow: '#8fd6ff', myelin: '#ddd4f6', vig: 'rgba(4,2,20,0.55)' },
    6: { wallTop: '#f4dc92', wallMid: '#b38c3c', wallDeep: '#5e4418', wallDark: '#1a1105', wound: '#7a5a1c', wound2: '#2e2008',
         base: '#3a2a14', base2: '#46331a', strand: '#c99b3c', bead: '#ebc463', hetero: '#20160a', vig: 'rgba(14,8,0,0.55)' },
  });

  /* ───────── 공통 도우미 ───────── */
  const inside = (x, y) => x >= X0 && y >= Y0 && x < X1 && y < Y1;
  // 보로노이 세포 (sx·sy로 늘이기) → 각 픽셀에 대해 콜백
  function voronoi(seed, cs, sx, sy, fn) {
    const r = CR.rng(seed), gw = Math.ceil(RW / (cs * sx)) + 2, gh = Math.ceil(RH / (cs * sy)) + 2, S = [];
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) S.push({ x: (i - 0.5 + 0.15 + r() * 0.7) * cs * sx, y: (j - 0.5 + 0.15 + r() * 0.7) * cs * sy, t: r(), u: r(), v: r() });
    for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) {
      const gi = Math.floor(x / (cs * sx) + 0.5), gj = Math.floor(y / (cs * sy) + 0.5); let d1 = 1e9, d2 = 1e9, b = null;
      for (let j = gj - 1; j <= gj + 1; j++) for (let i = gi - 1; i <= gi + 1; i++) { if (i < 0 || j < 0 || i >= gw || j >= gh) continue; const s = S[j * gw + i], dd = Math.hypot((x - s.x) / sx, (y - s.y) / sy); if (dd < d1) { d2 = d1; d1 = dd; b = s; } else if (dd < d2) d2 = dd; }
      fn(x, y, b, d2 - d1, (x - b.x) / (cs * sx), (y - b.y) / (cs * sy));
    }
  }
  // 굵기 있는 곡선 붓 (이미지 데이터에)
  function stroke(d, pts, wdt, col, a, hl) {
    for (let k = 0; k < pts.length - 1; k++) {
      const [x0, y0] = pts[k], [x1, y1] = pts[k + 1], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.5) + 1;
      for (let s = 0; s <= n; s++) { const x = x0 + (x1 - x0) * s / n, y = y0 + (y1 - y0) * s / n;
        for (let oy = -wdt; oy <= wdt; oy++) for (let ox = -wdt; ox <= wdt; ox++) { if (ox * ox + oy * oy > wdt * wdt + 0.3) continue; const ix = Math.round(x + ox), iy = Math.round(y + oy); if (!inside(ix, iy)) continue; put(d, RW, ix, iy, hl && oy < 0 && wdt >= 1 ? hl : col, a); } }
    }
  }
  function wander(r, x, y, a, n, step, turn) { const pts = [[x, y]]; for (let i = 0; i < n; i++) { a += (r() - 0.5) * turn; x += Math.cos(a) * step; y += Math.sin(a) * step; pts.push([x, y]); } return pts; }
  function blot(d, cx, cy, rx, ry, colA, colB, a, r) { for (let y = -ry - 1; y <= ry + 1; y++) for (let x = -rx - 1; x <= rx + 1; x++) { const q = (x * x) / (rx * rx) + (y * y) / (ry * ry) + (r ? (r() - 0.5) * 0.2 : 0); if (q > 1) continue; const ix = Math.round(cx + x), iy = Math.round(cy + y); if (!inside(ix, iy)) continue; put(d, RW, ix, iy, q > 0.6 ? colA : (x + y < -(rx + ry) * 0.3 ? sh(colB, 0.18) : colB), a); } }

  /* ═════════ 2구역: 모세혈관 내벽 ═════════ */
  A.floor[2] = function (img, room, st, p) {
    const d = img.data, seed = CR.hashStr(room.key + 'cap'), r = CR.rng(seed), flow = noise2(seed + 3, 3, 9), grain = noise2(seed + 4, 50, 30);
    // 혈류 방향으로 길쭉한 내피세포
    voronoi(seed, 10, 1.8, 0.95, (x, y, b, edge, gx, gy) => {
      let col = mix(p.base, p.base2, 0.35 + b.t * 0.5);
      col = sh(col, -(gx * 0.5 + gy) * 0.16);
      const fl = flow(x / RW, y / RH); col = sh(col, (fl - 0.5) * 0.22);                       // 혈장이 흐르며 생긴 밝은 띠
      if (edge < 1.1) col = p.memb; else if (edge < 2) col = sh(col, -0.12); else if (edge < 3 && gy < 0) col = sh(col, 0.06);
      const nx = (x - b.x) / 2.4, ny = (y - b.y) / 1.2; if (b.u < 0.8 && nx * nx + ny * ny < 1.6) col = nx * nx + ny * ny < 0.9 ? p.nuc : sh(col, -0.06);   // 납작한 핵
      col = sh(col, (grain(x / RW, y / RH) - 0.5) * 0.06);
      put(d, RW, x, y, col);
    });
    // 바닥에 가라앉은 적혈구 (가운데 오목한 원반)
    for (let k = 0; k < 14; k++) {
      const cx = X0 + 8 + r() * (X1 - X0 - 16), cy = Y0 + 8 + r() * (Y1 - Y0 - 16), R = 4.2 + r() * 1.6, sq = 0.6 + r() * 0.35;
      for (let y = -R - 1; y <= R + 1; y++) for (let x = -R - 1; x <= R + 1; x++) { const q = Math.hypot(x, y / sq) / R; if (q > 1.15) continue; const ix = Math.round(cx + x), iy = Math.round(cy + y + 1); if (q <= 1.15 && q > 1) { if (inside(ix, iy + 1)) put(d, RW, ix, iy + 1, '#3a0610', 0.35); continue; }
        let col = q > 0.92 ? sh(p.rbc, -0.4) : q > 0.62 ? p.rbc : q > 0.35 ? sh(p.rbc, -0.15) : sh(p.rbc, -0.26); if (q > 0.72 && x + y < -R * 0.4) col = sh(p.rbc, 0.25); if (q > 0.9 && x + y > R * 0.5) col = sh(p.rbc, -0.3);
        if (inside(ix, iy)) put(d, RW, ix, iy, col); }
    }
    // 혈소판 · 백혈구 한 마리
    for (let k = 0; k < 10; k++) { const x = X0 + r() * (X1 - X0), y = Y0 + r() * (Y1 - Y0); blot(d, x, y, 1.3, 0.9, '#c8a060', '#f0d690', 1); }
    { const x = X0 + 30 + r() * (X1 - X0 - 60), y = Y0 + 20 + r() * (Y1 - Y0 - 40); blot(d, x, y, 5, 4.2, '#c8c0d8', '#ece6f4', 1, r); for (let k = 0; k < 3; k++) blot(d, x - 2 + k * 2, y + (k % 2) - 0.5, 1.2, 1.2, '#7a5aa8', '#9a7ac8', 1); }
  };
  A.wallDecor[2] = function (d, w, r, p) {
    // 혈관벽 평활근 띠 + 탄력판 물결
    for (let y = 2; y < T - 8; y += 3) for (let x = 2; x < RW - 2; x++) if ((x + y * 3) % 7 < 3) put(d, w, x, y + (Math.sin(x * 0.2 + y) > 0.6 ? 1 : 0), sh(p.wallMid, 0.12), 0.5);
    for (let x = 0; x < RW; x++) { const y = 5 + Math.round(Math.sin(x * 0.35) * 1.2); put(d, w, x, y, sh(p.wallTop, 0.2), 0.8); }
    for (let k = 0; k < 6; k++) { let x = T + r() * (RW - 2 * T), y = 2 + r() * 4, a = Math.PI / 2 + (r() - 0.5); for (let s = 0; s < 16; s++) { a += (r() - 0.5) * 0.7; x += Math.cos(a) * 0.9; y += Math.sin(a) * 0.5; if (y > T - 9) break; put(d, w, Math.round(x), Math.round(y), '#5a0a1a', 0.8); } }
  };
  A.decor[2] = function (c, room, st, p) {
    const r = CR.rng(CR.hashStr(room.key + 'cd'));
    // 벽에서 갈라져 나온 가는 모세혈관
    c.save(); c.globalAlpha = 0.75;
    for (let k = 0; k < 4; k++) { const side = k % 2; let x = side ? X0 - 2 : X1 + 1, y = Y0 + 12 + r() * (Y1 - Y0 - 24), a = side ? 0 : Math.PI; if (Math.abs(y - RH / 2) < 14) continue;
      for (let s = 0; s < 16 + r() * 10; s++) { a += (r() - 0.5) * 0.6; x += Math.cos(a); y += Math.sin(a); c.fillStyle = s < 6 ? '#b8263c' : '#9c1c30'; c.fillRect(Math.round(x), Math.round(y), 1, s < 8 ? 2 : 1); } }
    c.restore();
  };
  A.rock[2] = (st, v) => CR.spr('env-clot' + v, 16, 16, g => {   // 혈전: 섬유소에 엉킨 적혈구 덩어리
    const r = CR.rng(220 + v * 31), p = A.PAL[2];
    g.blob(8, 10, 6.8, 4.8, '#4a0814');
    for (let k = 0; k < 6; k++) { const cx = 3.5 + r() * 9, cy = 5.5 + r() * 5.5, R = 2.1 + r() * 0.9; g.blob(cx, cy, R, R * 0.75, k % 2 ? p.rbc : sh(p.rbc, -0.15)); g.blob(cx, cy, R * 0.4, R * 0.3, sh(p.rbc, -0.32), true); }
    for (let k = 0; k < 4; k++) { let x = 2 + r() * 12, y = 4 + r() * 8, a = r() * 6.28; for (let s = 0; s < 9; s++) { a += (r() - 0.5) * 0.9; x += Math.cos(a); y += Math.sin(a) * 0.7; g.set(x, y, s % 3 ? '#f2dc9a' : '#d6b870'); } }
    g.set(5, 5, '#ffd0d6');
  });
  A.block[2] = st => CR.spr('env-stent', 16, 16, g => {   // 혈관 스텐트: 금속 그물 원통
    for (let y = 2; y < 15; y++) for (let x = 1; x < 15; x++) { const t = (x - 1) / 13, base = mix('#5c6474', '#c8d2de', Math.sin(t * Math.PI) * 0.9); g.set(x, y, sh(base, y === 2 ? 0.25 : y === 14 ? -0.3 : 0)); }
    for (let k = -14; k < 16; k += 4) for (let s = 0; s < 13; s++) { g.set(1 + k + s, 2 + s, '#eef4fa'); g.set(14 - k - s + 1, 2 + s, '#3a4250'); }
    for (let x = 1; x < 15; x++) { g.set(x, 2, '#f4f8fc'); g.set(x, 14, '#2a303c'); }
  });
  A.spike[2] = st => CR.spr('env-fib', 16, 16, g => { for (const [x, y] of [[3, 5], [10, 4], [6, 11], [12, 11]]) { g.blob(x + 1, y + 3, 2.2, 1.2, '#7a1020', true); for (let i = 0; i < 6; i++) g.set(x + 1 + Math.round(Math.sin(i * 1.3) * 0.6), y + 2 - i, i < 2 ? '#fff4c8' : '#e8c870'); g.set(x + 2, y - 1, '#ffffff'); } });
  A.puddle[2] = (c, px, py) => { c.fillStyle = 'rgba(70,0,14,0.55)'; c.beginPath(); c.ellipse(px + 8, py + 9, 8.5, 5.5, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(255,140,150,0.35)'; c.fillRect(px + 4, py + 7, 4, 1); };
  A.overlay[2] = (function () { const m = []; return function (c, t, p) {
    if (!m.length) for (let i = 0; i < 18; i++) m.push({ x: Math.random() * RW, y: T + Math.random() * (RH - 2 * T), s: 0.5 + Math.random(), p: Math.random() * 6 });
    for (const o of m) { const x = (o.x + t * 14 * o.s) % RW, y = o.y + Math.sin(t * 1.5 + o.p) * 3; if (x < T || x > RW - T) continue; c.globalAlpha = 0.5; c.fillStyle = '#ff5a6c'; c.fillRect(Math.round(x), Math.round(y), 2, 1); c.fillStyle = '#ffb0b8'; c.fillRect(Math.round(x), Math.round(y), 1, 1); }
    c.globalAlpha = 1;
  }; })();

  /* ═════════ 3구역: 위 점막 ═════════ */
  A.floor[3] = function (img, room, st, p) {
    const d = img.data, seed = CR.hashStr(room.key + 'gas'), r = CR.rng(seed), fold = noise2(seed + 5, 4, 3), grain = noise2(seed + 6, 44, 26);
    // 위소구(작은 다각형 언덕) + 위오목(어두운 구멍)
    voronoi(seed, 15, 1, 1, (x, y, b, edge, gx, gy) => {
      let col = mix(p.base, p.base2, 0.3 + b.t * 0.6);
      const dome = 1 - Math.min(1, Math.hypot(gx, gy) * 1.6); col = sh(col, dome * 0.12 - (gx + gy) * 0.18);
      if (edge < 1.6) col = sh(p.memb, -0.1); else if (edge < 2.6) col = sh(col, -0.1);
      // 주름(점막 주름) — 길게 이어진 굵은 능선
      const f = fold(x / RW, y / RH), ridge = Math.abs(f - 0.5);
      if (ridge < 0.035) col = sh(col, 0.22); else if (ridge < 0.06) col = sh(col, f > 0.5 ? 0.08 : -0.2);
      col = sh(col, (grain(x / RW, y / RH) - 0.5) * 0.08);
      put(d, RW, x, y, col);
    });
    // 위오목 구멍
    for (let k = 0; k < 120; k++) { const x = Math.round(X0 + 2 + r() * (X1 - X0 - 4)), y = Math.round(Y0 + 2 + r() * (Y1 - Y0 - 4)); put(d, RW, x, y, p.pit); put(d, RW, x + 1, y, sh(p.pit, 0.15), 0.7); put(d, RW, x, y + 1, sh(p.base2, 0.2), 0.5); }
    // 반짝이는 점액막
    for (let k = 0; k < 6; k++) { const cx = X0 + 10 + r() * (X1 - X0 - 20), cy = Y0 + 10 + r() * (Y1 - Y0 - 20); blot(d, cx, cy, 3 + r() * 4, 2 + r() * 2, p.mucus, p.mucus, 0.16, r); put(d, RW, Math.round(cx - 2), Math.round(cy - 1), '#ffffff', 0.6); put(d, RW, Math.round(cx - 1), Math.round(cy - 1), '#ffffff', 0.4); }
    // 위산 웅덩이 (거품 포함)
    const n = 1 + Math.floor(r() * 2);
    for (let k = 0; k < n; k++) { const cx = X0 + 30 + r() * (X1 - X0 - 60), cy = Y0 + 20 + r() * (Y1 - Y0 - 40), rx = 10 + r() * 10, ry = 6 + r() * 5;
      blot(d, cx, cy + 1, rx + 1, ry + 1, '#4c5a10', '#4c5a10', 0.7, r); blot(d, cx, cy, rx, ry, sh(p.acid, -0.15), p.acid, 0.85, r);
      for (let m = 0; m < 7; m++) { const bx = Math.round(cx + (r() - 0.5) * rx * 1.4), by = Math.round(cy + (r() - 0.5) * ry * 1.2); put(d, RW, bx, by, '#f4ffc0'); put(d, RW, bx + 1, by + 1, sh(p.acid, -0.25)); } }
  };
  A.wallDecor[3] = function (d, w, r, p) {
    for (let x = 0; x < RW; x += 2) { const y = 3 + Math.round(Math.sin(x * 0.18) * 1.5 + Math.sin(x * 0.05) * 1.5); put(d, w, x, y, sh(p.wallTop, 0.15), 0.8); put(d, w, x, y + 1, sh(p.wallDeep, 0.1), 0.6); }
    for (let k = 0; k < 40; k++) put(d, w, Math.round(r() * RW), Math.round(1 + r() * (T - 10)), sh(p.wallDeep, -0.2), 0.8);
  };
  A.decor[3] = function (c, room, st, p) {   // 벽에서 자란 융모(손가락 모양 돌기)
    const r = CR.rng(CR.hashStr(room.key + 'vil'));
    for (let k = 0; k < 9; k++) { const side = Math.floor(r() * 3); let x, y, dx, dy;
      if (side === 0) { x = X0 + 8 + r() * (X1 - X0 - 16); y = Y0 - 2; dx = 0; dy = 1; } else if (side === 1) { x = X0 - 2; y = Y0 + 8 + r() * (Y1 - Y0 - 16); dx = 1; dy = 0; } else { x = X1 + 1; y = Y0 + 8 + r() * (Y1 - Y0 - 16); dx = -1; dy = 0; }
      if (Math.abs(x - RW / 2) < 16 || Math.abs(y - RH / 2) < 14) continue;
      const len = 5 + r() * 5;
      for (let s = 0; s < len; s++) { const px = Math.round(x + dx * s), py = Math.round(y + dy * s), wd = s > len - 2 ? 1 : 2;
        c.fillStyle = sh(p.wallMid, 0.05 - s * 0.02); c.fillRect(px - (dy ? wd - 1 : 0), py - (dx ? wd - 1 : 0), dy ? wd * 2 - 1 : 1, dx ? wd * 2 - 1 : 1);
        c.fillStyle = sh(p.wallTop, 0.1); c.fillRect(px - (dy ? 1 : 0), py - (dx ? 1 : 0), 1, 1); }
    }
  };
  A.rock[3] = (st, v) => CR.spr('env-bez' + v, 16, 16, g => {   // 위석: 덜 소화된 찌꺼기 덩어리
    const r = CR.rng(330 + v * 17), cols = [['#7a6a30', '#9a8a44'], ['#6a5a2a', '#8c7a3c'], ['#8a7a3a', '#aa9850'], ['#5e5428', '#7e7238']][v];
    g.blob(8, 10, 6.8, 5, sh(cols[0], -0.3));
    for (let k = 0; k < 5; k++) g.blob(4 + r() * 8, 6 + r() * 5, 2.4 + r() * 1.6, 2 + r(), k % 2 ? cols[0] : cols[1]);
    for (let k = 0; k < 3; k++) { let x = 3 + r() * 10, y = 6 + r() * 6; for (let s = 0; s < 5; s++) { x += 1; y += (r() - 0.5); g.set(x, y, '#d8c88a'); } }
    if (v === 2) { g.blob(10, 7, 1.6, 1.2, '#e8e0b0'); } if (v === 3) { g.set(6, 8, '#c8f23c'); g.set(7, 9, '#c8f23c'); }
    g.set(5, 6, '#f0e8c0');
  });
  A.block[3] = st => CR.spr('env-tab', 16, 16, g => {   // 제산제 알약 (깨지지 않음)
    g.blob(8, 9, 7, 5.8, '#c8ccd0'); g.blob(8, 8, 6.6, 5.2, '#f2f4f6'); g.line(3, 8, 13, 8, '#b4bac2'); g.set(4, 6, '#ffffff'); g.set(5, 5, '#ffffff');
    for (const [x, y] of [[10, 5], [6, 11], [11, 11]]) g.set(x, y, '#dde2e8');
  });
  A.spike[3] = st => CR.spr('env-acx', 16, 16, g => { for (const [x, y] of [[3, 5], [10, 4], [6, 11], [12, 11]]) { for (let i = 0; i < 6; i++) for (let j = -Math.floor((5 - i) / 2); j <= Math.floor((5 - i) / 2); j++) g.set(x + 1 + j, y + 3 - i, j < 0 ? '#eaff9a' : i > 3 ? '#ffffff' : '#b6e030'); g.set(x + 1, y + 4, '#4c5a10'); } });
  A.puddle[3] = (c, px, py) => { c.fillStyle = 'rgba(60,80,0,0.5)'; c.beginPath(); c.ellipse(px + 8, py + 10, 9, 6, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(200,242,60,0.65)'; c.beginPath(); c.ellipse(px + 8, py + 9, 8, 5, 0, 0, 7); c.fill(); c.fillStyle = '#f4ffc0'; c.fillRect(px + 4, py + 7, 2, 1); c.fillRect(px + 10, py + 10, 1, 1); };
  A.overlay[3] = (function () { const m = []; return function (c, t) {
    if (!m.length) for (let i = 0; i < 16; i++) m.push({ x: T + Math.random() * (RW - 2 * T), y: Math.random() * RH, s: 0.5 + Math.random(), p: Math.random() * 6 });
    for (const o of m) { const y = RH - ((RH - o.y + t * 8 * o.s) % RH), x = o.x + Math.sin(t * 2 + o.p) * 2; if (y < T || y > RH - T) continue; c.strokeStyle = 'rgba(230,255,170,0.55)'; c.beginPath(); c.arc(Math.round(x) + 0.5, Math.round(y) + 0.5, o.s > 1.1 ? 1.5 : 1, 0, 7); c.stroke(); }
  }; })();

  /* ═════════ 4구역: 폐포 ═════════ */
  A.floor[4] = function (img, room, st, p) {
    const d = img.data, seed = CR.hashStr(room.key + 'alv'), r = CR.rng(seed), grain = noise2(seed + 7, 40, 24), tint = noise2(seed + 8, 3, 2);
    // 둥근 공기주머니가 빽빽이 모인 벌집 — 칸막이(사이벽)에 모세혈관
    voronoi(seed, 16, 1, 1, (x, y, b, edge, gx, gy) => {
      const rr = Math.min(1, Math.hypot(gx, gy) * 1.7);
      // 오목한 공기주머니: 가운데는 깊고 푸르게, 아래쪽 안벽은 빛을 받아 밝게
      let col = mix('#7d92ad', p.base2, rr * rr); col = mix(col, p.pink, tint(x / RW, y / RH) * 0.3);
      if (rr > 0.45) col = sh(col, gy > 0 ? 0.12 * rr : -0.1 * rr);
      if (edge < 3.4) {   // 두꺼운 사이벽 + 그 속 모세혈관
        col = mix(p.pink, '#e8d4dc', Math.max(0, 1 - edge / 3.4) * 0.5); if (edge < 1) col = sh(col, 0.15);
        const cap = Math.sin((x + y * 0.7) * 0.45 + b.t * 6) > 0.2 && edge > 0.8 && edge < 2.2; if (cap && b.u < 0.7) col = p.cap;
      } else if (edge < 4.4) col = sh(col, -0.14);
      col = sh(col, (grain(x / RW, y / RH) - 0.5) * 0.05);
      put(d, RW, x, y, col);
    });
    // 2형 폐포세포 · 대식세포 · 먼지
    for (let k = 0; k < 14; k++) { const x = X0 + 4 + r() * (X1 - X0 - 8), y = Y0 + 4 + r() * (Y1 - Y0 - 8); blot(d, x, y, 1.6, 1.3, sh(p.pink, -0.15), sh(p.pink, 0.1), 1); }
    for (let k = 0; k < 30; k++) put(d, RW, Math.round(X0 + r() * (X1 - X0)), Math.round(Y0 + r() * (Y1 - Y0)), '#4a4e5a', 0.6);
    { const x = X0 + 20 + r() * (X1 - X0 - 40), y = Y0 + 20 + r() * (Y1 - Y0 - 40); blot(d, x, y, 4.5, 3.6, '#a8a0b8', '#d8d2e2', 1, r); put(d, RW, Math.round(x + 1), Math.round(y), '#383848'); put(d, RW, Math.round(x - 1), Math.round(y + 1), '#383848'); }
  };
  A.wallDecor[4] = function (d, w, r, p) {   // 기관지 연골 고리 띠
    for (let x = 4; x < RW - 4; x += 9) for (let y = 1; y < T - 9; y++) { put(d, w, x, y, sh(p.wallTop, 0.1), 0.7); put(d, w, x + 1, y, sh(p.wallTop, 0.05), 0.5); put(d, w, x + 2, y, sh(p.wallDeep, 0.1), 0.5); }
    for (let y = T + 4; y < RH - T - 4; y += 9) for (const x0 of [2, RW - 9]) for (let x = x0; x < x0 + 7; x++) { put(d, w, x, y, sh(p.wallTop, 0.1), 0.6); put(d, w, x, y + 1, sh(p.wallDeep, 0.1), 0.5); }
  };
  A.decor[4] = function (c, room, st, p) {   // 섬모 카펫 (벽 안쪽 가장자리)
    const r = CR.rng(CR.hashStr(room.key + 'cil'));
    c.save(); c.globalAlpha = 0.8;
    for (let x = X0 + 2; x < X1 - 2; x += 2) { if (Math.abs(x - RW / 2) < 12) continue; const h = 2 + Math.floor(r() * 3); c.fillStyle = r() < 0.5 ? '#e6eef8' : '#c4d2e2'; c.fillRect(x, Y0, 1, h); }
    for (let y = Y0 + 2; y < Y1 - 2; y += 2) { if (Math.abs(y - RH / 2) < 10) continue; const h = 2 + Math.floor(r() * 2); c.fillStyle = r() < 0.5 ? '#e6eef8' : '#c4d2e2'; c.fillRect(X0, y, h, 1); c.fillRect(X1 - h, y, h, 1); }
    c.restore();
  };
  A.rock[4] = (st, v) => CR.spr('env-lym' + v, 16, 16, g => {   // 0·1 점액 덩어리 · 2 탄분(그을음) · 3 림프절 콩
    const r = CR.rng(440 + v * 13);
    if (v === 2) { g.blob(8, 10, 6.6, 4.8, '#2c2e36'); for (let k = 0; k < 5; k++) g.blob(4 + r() * 8, 6 + r() * 5, 2 + r() * 1.5, 1.8 + r(), k % 2 ? '#44464f' : '#585a64'); for (let k = 0; k < 6; k++) g.set(3 + r() * 10, 5 + r() * 7, '#1a1a20'); g.set(5, 6, '#8a8c96'); return; }
    if (v === 3) { g.blob(8, 10, 6.8, 4.6, '#7a5a70'); g.blob(8, 9, 6.2, 4, '#c89ab4'); g.blob(10.5, 9.5, 2, 1.6, '#8a5a78'); for (let k = 0; k < 6; k++) g.set(4 + r() * 6, 7 + r() * 4, '#a8789a'); g.set(5, 7, '#f0d8e6'); return; }
    g.blob(8, 10, 6.8, 5, '#8a9aa8'); for (let k = 0; k < 4; k++) g.blob(4 + r() * 8, 6 + r() * 5, 2.6 + r() * 1.4, 2 + r(), k % 2 ? '#c8d6e2' : '#dce6ee');
    g.set(5, 6, '#ffffff'); g.set(6, 6, '#ffffff'); g.set(9, 8, '#a8b8c6');
  });
  A.block[4] = st => CR.spr('env-cart', 16, 16, g => {   // 유리연골 덩어리
    g.rect(1, 2, 14, 13, '#8aa0b8'); g.rect(1, 2, 14, 11, '#c8d8e8'); g.rect(2, 3, 12, 1, '#f2f8ff'); g.rect(1, 13, 14, 2, '#5d7089');
    for (const [x, y] of [[4, 6], [9, 5], [6, 9], [11, 9]]) { g.rect(x, y, 3, 2, '#8a9cb4'); g.set(x + 1, y, '#5a6c84'); g.set(x, y, '#e8f0f8'); }
  });
  A.spike[4] = st => CR.spr('env-cilsp', 16, 16, g => { for (const [x, y] of [[3, 5], [10, 4], [6, 11], [12, 11]]) { g.blob(x + 1, y + 3.5, 2.6, 1.3, '#8494ac'); for (let k = -2; k <= 2; k++) { const bend = k * 0.5; for (let i = 0; i < 5; i++) g.set(x + 1 + k * 0.6 + bend * i * 0.35, y + 3 - i, i > 3 ? '#ffffff' : i > 1 ? '#dfe8f4' : '#a8b8cc'); } } });
  A.puddle[4] = (c, px, py) => { c.fillStyle = 'rgba(220,235,245,0.35)'; c.beginPath(); c.ellipse(px + 8, py + 9, 8.5, 5.5, 0, 0, 7); c.fill(); c.strokeStyle = 'rgba(255,255,255,0.45)'; c.beginPath(); c.ellipse(px + 7, py + 8, 4, 2, 0, 3.4, 5.6); c.stroke(); };
  A.overlay[4] = (function () { const m = []; return function (c, t) {
    if (!m.length) for (let i = 0; i < 22; i++) m.push({ x: Math.random() * RW, y: Math.random() * RH, s: 0.3 + Math.random() * 0.7, p: Math.random() * 6 });
    const br = 0.5 + Math.sin(t * 0.9) * 0.5;   // 숨쉬기: 입자가 천천히 들어왔다 나감
    for (const o of m) { const x = o.x + Math.sin(t * 0.9 + o.p) * 6 * o.s, y = (o.y - t * 3 * o.s + RH * 4) % RH; if (x < T || y < T || x > RW - T || y > RH - T) continue; c.fillStyle = 'rgba(240,248,255,' + (0.2 + 0.35 * br * o.s) + ')'; c.fillRect(Math.round(x), Math.round(y), 1, 1); }
  }; })();

  /* ═════════ 5구역: 신경 그물 · 시냅스 ═════════ */
  A.floor[5] = function (img, room, st, p) {
    const d = img.data, seed = CR.hashStr(room.key + 'syn'), r = CR.rng(seed), neb = noise2(seed + 9, 5, 3), grain = noise2(seed + 10, 60, 36);
    for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) { const n = neb(x / RW, y / RH); let col = mix(p.base, p.base2, n); col = sh(col, (grain(x / RW, y / RH) - 0.5) * 0.12); put(d, RW, x, y, col); }
    // 가지 돌기 그물 (어두운 것 → 밝은 것 순서로 겹침)
    const branch = (x, y, a, n, wd, col, depth) => { const pts = wander(r, x, y, a, n, 1.6, 0.7); stroke(d, pts, wd, col, 0.85); if (depth > 0) for (let k = 0; k < 2; k++) { const q = pts[Math.floor(n * (0.3 + r() * 0.5))]; if (q) branch(q[0], q[1], a + (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.8), Math.floor(n * 0.6), Math.max(0, wd - 1), sh(col, 0.08), depth - 1); } };
    for (let k = 0; k < 9; k++) branch(X0 + r() * (X1 - X0), Y0 + r() * (Y1 - Y0), r() * 6.28, 26, 0, sh(p.fiber, -0.25), 2);
    for (let k = 0; k < 5; k++) branch(X0 + r() * (X1 - X0), Y0 + r() * (Y1 - Y0), r() * 6.28, 30, 1, p.fiber, 2);
    // 말이집 축삭: 흰 관 + 랑비에 마디
    for (let k = 0; k < 2; k++) { const y0 = Y0 + 20 + r() * (Y1 - Y0 - 40), pts = []; for (let x = X0; x <= X1; x += 4) pts.push([x, y0 + Math.sin(x * 0.03 + k * 2) * 10]);
      stroke(d, pts, 2, sh(p.myelin, -0.55), 0.7); stroke(d, pts, 1, sh(p.myelin, -0.2), 0.75, p.myelin);
      for (let i = 3; i < pts.length; i += 6) { const [x, y] = pts[i]; for (let oy = -3; oy <= 3; oy++) { put(d, RW, Math.round(x), Math.round(y + oy), p.fiber); put(d, RW, Math.round(x) + 1, Math.round(y + oy), sh(p.fiber, -0.2)); } put(d, RW, Math.round(x), Math.round(y), p.glow); } }
    // 시냅스 단추 (빛나는 점)
    for (let k = 0; k < 12; k++) { const x = X0 + 4 + r() * (X1 - X0 - 8), y = Y0 + 4 + r() * (Y1 - Y0 - 8); blot(d, x, y, 3.5, 3.5, p.glow, p.glow, 0.12); blot(d, x, y, 1.6, 1.6, sh(p.glow, -0.2), p.glow, 0.9); put(d, RW, Math.round(x - 0.5), Math.round(y - 0.5), '#ffffff'); }
  };
  A.wallDecor[5] = function (d, w, r, p) {   // 말이집 겹층 무늬
    for (let y = 1; y < T - 8; y++) if (y % 2) for (let x = 0; x < RW; x++) put(d, w, x, y, sh(p.wallTop, -0.05 + Math.sin(x * 0.1 + y) * 0.05), 0.35);
    for (let k = 0; k < 18; k++) { const x = Math.round(r() * RW), y = Math.round(1 + r() * (T - 10)); put(d, w, x, y, p.glow, 0.7); }
  };
  A.decor[5] = function (c, room, st, p) {   // 벽에서 뻗은 빛나는 수상돌기
    const r = CR.rng(CR.hashStr(room.key + 'den'));
    for (let k = 0; k < 5; k++) { const side = Math.floor(r() * 3); let x, y, a;
      if (side === 0) { x = X0 + 10 + r() * (X1 - X0 - 20); y = Y0 - 1; a = Math.PI / 2; } else if (side === 1) { x = X0 - 1; y = Y0 + 10 + r() * (Y1 - Y0 - 20); a = 0; } else { x = X1; y = Y0 + 10 + r() * (Y1 - Y0 - 20); a = Math.PI; }
      if (Math.abs(x - RW / 2) < 18 || Math.abs(y - RH / 2) < 14) continue;
      const len = 12 + r() * 10; for (let s = 0; s < len; s++) { a += (r() - 0.5) * 0.5; x += Math.cos(a); y += Math.sin(a); c.fillStyle = s > len - 3 ? p.glow : sh(p.wallTop, -0.1 - s * 0.015); c.fillRect(Math.round(x), Math.round(y), 1, 1); if (s === Math.floor(len / 2)) { let bx = x, by = y, ba = a + 0.9; for (let q = 0; q < 6; q++) { bx += Math.cos(ba); by += Math.sin(ba); c.fillRect(Math.round(bx), Math.round(by), 1, 1); } } }
      c.fillStyle = 'rgba(143,214,255,0.3)'; c.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3);
    }
  };
  A.rock[5] = (st, v) => CR.spr('env-soma' + v, 16, 16, g => {   // 0·1 신경세포체 · 2 별아교세포 · 3 말이집 조각
    const r = CR.rng(550 + v * 19), p = A.PAL[5];
    if (v === 2) { for (let k = 0; k < 7; k++) { const a = k * 0.9 + r() * 0.3; g.line(8, 9, 8 + Math.cos(a) * 7, 9 + Math.sin(a) * 6, '#8a7ad0', 1); } g.blob(8, 9, 3.6, 3.2, '#a898e8'); g.set(7, 8, '#e6e0ff'); return; }
    if (v === 3) { for (let k = 0; k < 4; k++) g.blob(8, 10 - k * 0.5, 6.6 - k * 1.4, 4.6 - k, k % 2 ? '#bfb4e8' : p.myelin); g.blob(8, 8, 1.4, 1, '#5a4aa0', true); return; }
    for (let k = 0; k < 5; k++) { const a = r() * 6.28; g.line(8, 9, 8 + Math.cos(a) * 7.5, 9 + Math.sin(a) * 6.5, sh(p.fiber, 0.15)); }
    g.blob(8, 9.5, 5.4, 4.6, '#7462c8'); g.blob(8.5, 9.5, 2.4, 2, '#3e2f86'); g.set(8, 9, p.glow); g.set(5, 7, '#d8d0ff');
  });
  A.block[5] = st => CR.spr('env-elec', 16, 16, g => {   // 이식 전극 판
    g.rect(1, 2, 14, 13, '#2c3046'); g.rect(1, 2, 14, 11, '#5c6286'); g.rect(2, 3, 12, 1, '#9aa0c4'); g.rect(1, 13, 14, 2, '#1a1c2c');
    for (let k = 0; k < 3; k++) for (let j = 0; j < 2; j++) { g.rect(3 + k * 4, 5 + j * 4, 2, 2, '#e8c048'); g.set(3 + k * 4, 5 + j * 4, '#fff0a8'); }
    g.set(13, 4, '#8fd6ff');
  });
  A.spike[5] = st => CR.spr('env-zap', 16, 16, g => { for (const [x, y] of [[3, 5], [10, 4], [6, 11], [12, 11]]) { const pts = [[0, 4], [1, 2], [0, 1], [1, -1], [0, -2]]; for (let i = 0; i < pts.length - 1; i++) g.line(x + pts[i][0], y + pts[i][1], x + pts[i + 1][0], y + pts[i + 1][1], i > 2 ? '#ffffff' : '#8fd6ff'); g.set(x, y + 5, '#3a2b7c'); g.set(x + 1, y + 5, '#3a2b7c'); } });
  A.puddle[5] = (c, px, py) => { c.fillStyle = 'rgba(143,214,255,0.22)'; c.beginPath(); c.ellipse(px + 8, py + 9, 9, 6, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(200,240,255,0.7)'; for (let k = 0; k < 4; k++) c.fillRect(px + 3 + k * 3, py + 7 + (k % 2) * 3, 1, 1); };
  A.overlay[5] = (function () { const m = []; return function (c, t, p) {
    if (!m.length) for (let i = 0; i < 14; i++) m.push({ x: Math.random() * RW, y: T + Math.random() * (RH - 2 * T), a: Math.random() * 6.28, s: 0.6 + Math.random(), p: Math.random() * 6 });
    for (const o of m) { const k = (t * o.s + o.p) % 3, x = o.x + Math.cos(o.a) * k * 20, y = o.y + Math.sin(o.a) * k * 12; if (x < T || y < T || x > RW - T || y > RH - T) continue; const al = Math.sin(k / 3 * Math.PI);
      c.fillStyle = 'rgba(143,214,255,' + (0.25 * al) + ')'; c.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3); c.fillStyle = 'rgba(230,250,255,' + (0.85 * al) + ')'; c.fillRect(Math.round(x), Math.round(y), 1, 1); }
  }; })();

  /* ═════════ 6구역: 핵 속 염색질 ═════════ */
  A.floor[6] = function (img, room, st, p) {
    const d = img.data, seed = CR.hashStr(room.key + 'nuc'), r = CR.rng(seed), neb = noise2(seed + 11, 6, 4), grain = noise2(seed + 12, 60, 36);
    for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) { const n = neb(x / RW, y / RH); let col = mix(p.base, p.base2, n); if (n < 0.3) col = mix(col, p.hetero, (0.3 - n) * 2.5); col = sh(col, (grain(x / RW, y / RH) - 0.5) * 0.1); put(d, RW, x, y, col); }
    // 이질염색질 뭉치
    for (let k = 0; k < 6; k++) blot(d, X0 + 10 + r() * (X1 - X0 - 20), Y0 + 10 + r() * (Y1 - Y0 - 20), 8 + r() * 10, 5 + r() * 6, p.hetero, sh(p.hetero, 0.1), 0.55, r);
    // 염주 모양 DNA 가닥 (실 + 뉴클레오솜 구슬)
    for (let k = 0; k < 7; k++) {
      const pts = wander(r, X0 + r() * (X1 - X0), Y0 + r() * (Y1 - Y0), r() * 6.28, 60, 1.5, 0.5);
      stroke(d, pts, 0, sh(p.strand, -0.15), 0.9);
      for (let i = 4; i < pts.length; i += 5 + Math.floor(r() * 3)) { const [x, y] = pts[i]; blot(d, x, y, 2, 1.8, sh(p.bead, -0.3), p.bead, 1); put(d, RW, Math.round(x - 1), Math.round(y - 1), '#fff4c8'); }
    }
    // 인 (진한 원) 하나
    { const x = X0 + 40 + r() * (X1 - X0 - 80), y = Y0 + 24 + r() * (Y1 - Y0 - 48); blot(d, x, y + 1, 14, 9, '#120c04', '#120c04', 0.5, r); blot(d, x, y, 13, 8, sh('#5a3e16', -0.2), '#6a4a1c', 0.9, r); for (let m = 0; m < 16; m++) put(d, RW, Math.round(x + (r() - 0.5) * 20), Math.round(y + (r() - 0.5) * 11), p.bead, 0.7); }
  };
  A.wallDecor[6] = function (d, w, r, p) {   // 두 겹 핵막 + 핵공
    for (let x = 0; x < RW; x++) { put(d, w, x, 4, sh(p.wallTop, 0.1), 0.8); put(d, w, x, 7, sh(p.wallTop, 0.05), 0.7); }
    for (let x = 10; x < RW - 10; x += 22) for (let a = 0; a < 6.28; a += 0.4) { put(d, w, Math.round(x + Math.cos(a) * 3), Math.round(5.5 + Math.sin(a) * 2.2), p.bead); put(d, w, x, 5, '#1a1105'); put(d, w, x + 1, 6, '#1a1105'); }
  };
  A.decor[6] = function (c, room, st, p) {   // 벽 안쪽 핵 라미나 그물
    c.save(); c.globalAlpha = 0.35; c.strokeStyle = p.wallTop;
    for (let x = X0 + 6; x < X1 - 4; x += 12) { if (Math.abs(x - RW / 2) < 14) continue; c.beginPath(); c.moveTo(x, Y0); c.lineTo(x + 6, Y0 + 5); c.lineTo(x + 12, Y0); c.stroke(); }
    c.restore();
  };
  A.rock[6] = (st, v) => CR.spr('env-hist' + v, 16, 16, g => {   // 0·1 히스톤 뭉치 · 2 X 염색체 · 3 단백질 결정
    const r = CR.rng(660 + v * 23), p = A.PAL[6];
    if (v === 2) { for (const s of [-1, 1]) { g.line(8 + s * 5, 3, 8 - s * 5, 14, '#a8402a', 3); g.line(8 + s * 5, 3, 8 - s * 5, 14, '#d86a48', 1); } g.blob(8, 8.5, 2, 1.6, '#f2c060'); g.set(5, 4, '#ffd0b8'); return; }
    if (v === 3) { for (let y = 0; y < 12; y++) { const wd = y < 5 ? y + 1 : 12 - y; for (let x = -wd; x <= wd; x++) g.set(8 + x * 0.6, 2.5 + y, x < 0 ? '#ffe7a0' : x === 0 ? '#fff6d0' : '#c89a3c'); } return; }
    g.blob(8, 10, 6.6, 4.8, '#4a3410');
    for (let k = 0; k < 7; k++) { const cx = 3.5 + r() * 9, cy = 5.5 + r() * 6; g.blob(cx, cy, 2, 1.8, k % 2 ? p.bead : sh(p.bead, -0.15)); }
    for (let s = 0; s < 18; s++) g.set(2 + s * 0.7, 8 + Math.sin(s * 0.9) * 3, '#7a5418');
    g.set(5, 5, '#fff4c8');
  });
  A.block[6] = st => CR.spr('env-pore', 16, 16, g => {   // 핵공 복합체 (팔각 금 고리)
    g.rect(1, 2, 14, 13, '#4a3410'); g.rect(1, 2, 14, 11, '#9a7428'); g.rect(1, 13, 14, 2, '#2e2008');
    for (let a = 0; a < 6.28; a += 0.785) { g.rect(Math.round(8 + Math.cos(a) * 4.5) - 1, Math.round(7.5 + Math.sin(a) * 4) - 1, 2, 2, '#f4d070'); }
    g.blob(8, 7.5, 2.2, 2, '#1a1105', true); g.rect(2, 3, 12, 1, '#d8b058');
  });
  A.spike[6] = st => CR.spr('env-spin', 16, 16, g => { for (const [x, y] of [[3, 5], [10, 4], [6, 11], [12, 11]]) { g.set(x + 1, y + 4, '#5e4418'); for (let i = 0; i < 7; i++) g.set(x + 1, y + 3 - i, i > 4 ? '#ffffff' : '#f0c860'); g.set(x, y + 1, '#c89a3c'); g.set(x + 2, y + 1, '#c89a3c'); } });
  A.puddle[6] = (c, px, py) => { c.fillStyle = 'rgba(235,196,99,0.25)'; c.beginPath(); c.ellipse(px + 8, py + 9, 9, 6, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(255,236,170,0.65)'; c.fillRect(px + 5, py + 8, 6, 1); c.fillRect(px + 7, py + 10, 3, 1); };
  A.overlay[6] = (function () { const m = [], L = 'ATGC'; return function (c, t) {
    if (!m.length) for (let i = 0; i < 12; i++) m.push({ x: T + Math.random() * (RW - 2 * T), y: Math.random() * RH, s: 0.3 + Math.random() * 0.6, p: Math.random() * 6, ch: L[i % 4] });
    for (const o of m) { const y = (o.y - t * 5 * o.s + RH * 9) % RH, x = o.x + Math.sin(t + o.p) * 3; if (y < T + 2 || y > RH - T - 6) continue; c.globalAlpha = 0.18 + 0.12 * Math.sin(t * 2 + o.p); CR.text(c, o.ch, Math.round(x), Math.round(y), '#ffd76a', 1, false); }
    c.globalAlpha = 1;
  }; })();
})();
