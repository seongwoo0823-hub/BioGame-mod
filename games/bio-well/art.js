'use strict';
/* 생명 유전 — 도트 그림 (모두 코드로 한 점씩 그려요) */
const P = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
function hexA(h) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
const mixC = (a, b, t) => { a = typeof a === 'string' ? hexA(a) : a; b = typeof b === 'string' ? hexA(b) : b; return `rgb(${Math.round(a[0] + (b[0] - a[0]) * t)},${Math.round(a[1] + (b[1] - a[1]) * t)},${Math.round(a[2] + (b[2] - a[2]) * t)})`; };
const shade = (h, t) => mixC(h, t > 0 ? '#ffffff' : '#000000', Math.abs(t));

// ---------- 얼굴 (16×16) ----------
function drawFace(cv, p, bg) {
  const c = cv.getContext('2d'); cv.width = 16; cv.height = 16; c.clearRect(0, 0, 16, 16);
  P(c, 0, 0, 16, 16, bg || shade(p.c || '#888888', -0.55));
  for (let i = 0; i < 16; i += 2) P(c, i, (i * 7) % 16, 1, 1, 'rgba(255,255,255,.08)');
  // 어깨 · 가운
  P(c, 2, 13, 12, 3, p.coat); P(c, 7, 13, 2, 3, p.c || '#5ee07a'); P(c, 6, 13, 1, 2, shade(p.coat, -0.25)); P(c, 9, 13, 1, 2, shade(p.coat, -0.25));
  P(c, 6, 11, 4, 2, shade(p.skin, -0.12));
  // 얼굴
  P(c, 4, 4, 8, 8, p.skin); P(c, 5, 12, 6, 1, p.skin); P(c, 3, 6, 1, 3, p.skin); P(c, 12, 6, 1, 3, p.skin);
  P(c, 4, 10, 8, 2, shade(p.skin, -0.08));
  // 머리카락
  const h = p.hair, hd = shade(h, -0.3);
  if (p.style === 0) { P(c, 4, 2, 8, 3, h); P(c, 3, 3, 1, 3, h); P(c, 12, 3, 1, 3, h); P(c, 5, 1, 6, 1, h); P(c, 4, 5, 2, 1, h); }
  else if (p.style === 1) { P(c, 4, 2, 8, 3, h); P(c, 3, 3, 2, 9, h); P(c, 11, 3, 2, 9, h); P(c, 5, 1, 6, 1, h); P(c, 2, 8, 1, 4, hd); P(c, 13, 8, 1, 4, hd); }
  else if (p.style === 2) { P(c, 3, 4, 2, 3, h); P(c, 11, 4, 2, 3, h); P(c, 5, 3, 6, 1, shade(p.skin, -0.05)); P(c, 4, 3, 1, 1, h); P(c, 11, 3, 1, 1, h); }
  else { P(c, 4, 2, 8, 2, h); P(c, 3, 3, 10, 2, h); P(c, 3, 5, 1, 5, h); P(c, 12, 5, 1, 5, h); P(c, 9, 1, 4, 2, h); P(c, 12, 1, 2, 1, hd); }
  P(c, 5, 2, 2, 1, shade(h, 0.25));
  // 눈 · 입
  P(c, 6, 7, 1, 1, '#1a1220'); P(c, 9, 7, 1, 1, '#1a1220'); P(c, 5, 6, 2, 1, shade(h, -0.2)); P(c, 9, 6, 2, 1, shade(h, -0.2));
  P(c, 7, 10, 2, 1, '#a0505a');
  P(c, 5, 9, 1, 1, 'rgba(255,120,120,.35)'); P(c, 10, 9, 1, 1, 'rgba(255,120,120,.35)');
  if (p.glasses) { P(c, 5, 7, 3, 1, 'rgba(0,0,0,0)'); c.fillStyle = '#20202a'; c.fillRect(5, 6, 3, 1); c.fillRect(8, 6, 3, 1); c.fillRect(5, 8, 3, 1); c.fillRect(8, 8, 3, 1); c.fillRect(5, 6, 1, 3); c.fillRect(10, 6, 1, 3); c.fillRect(7, 7, 2, 1); }
  if (p.beard) { P(c, 5, 10, 6, 2, p.hair); P(c, 6, 12, 4, 1, p.hair); P(c, 7, 10, 2, 1, '#a0505a'); }
}

// ---------- 화석 아이콘 (10×10) ----------
function drawFossil(c, x, y, id, s) {
  s = s || 1; const q = (a, b, w, h, col) => P(c, x + a * s, y + b * s, w * s, h * s, col);
  const bone = '#efe2c0', bd = '#a08a60', dk = '#6a5638';
  switch (id) {
    case 0: q(3, 1, 4, 1, bd); q(2, 2, 6, 6, bone); q(3, 8, 4, 1, bone); q(4, 2, 2, 7, bd); q(2, 4, 6, 1, bd); q(2, 6, 6, 1, bd); q(1, 3, 1, 4, bd); q(8, 3, 1, 4, bd); break;
    case 1: q(2, 2, 6, 6, bone); q(1, 3, 1, 4, bone); q(8, 3, 1, 4, bone); q(3, 1, 4, 1, bone); q(3, 3, 4, 4, bd); q(4, 4, 2, 2, bone); q(5, 5, 1, 1, dk); q(7, 4, 1, 1, bd); break;
    case 2: q(4, 1, 1, 8, '#7a9a5a'); for (let i = 0; i < 4; i++) { q(2, 2 + i * 2, 2, 1, '#9aba6a'); q(5, 2 + i * 2, 2, 1, '#9aba6a'); } q(1, 1, 8, 8, 'rgba(0,0,0,0)'); break;
    case 3: q(2, 1, 6, 8, '#f0a020'); q(1, 2, 8, 6, '#e08a10'); q(3, 2, 2, 1, '#ffd070'); q(4, 4, 2, 2, '#3a2a10'); q(3, 5, 1, 1, '#3a2a10'); q(6, 5, 1, 1, '#3a2a10'); q(4, 3, 1, 1, '#5a4a20'); break;
    case 4: q(1, 3, 8, 4, '#7ab0c8'); q(2, 2, 6, 6, '#7ab0c8'); for (let i = 0; i < 3; i++) q(2 + i * 2, 3, 1, 4, '#4a7a9a'); q(3, 2, 3, 1, '#c0e0f0'); break;
    case 5: q(4, 2, 2, 7, bd); q(0, 3, 4, 2, '#d8e8f0'); q(6, 3, 4, 2, '#d8e8f0'); q(1, 5, 3, 1, '#b8c8d8'); q(6, 5, 3, 1, '#b8c8d8'); q(4, 1, 2, 1, dk); break;
    case 6: for (let i = 0; i < 7; i++) q(1 + i, 7 - Math.round(Math.sin(i / 6 * 2.4) * 5), 2, 2, bone); q(1, 8, 2, 1, bd); break;
    case 7: q(3, 1, 4, 1, '#e8d8b8'); q(2, 2, 6, 7, '#e8d8b8'); q(3, 9, 4, 1, '#e8d8b8'); q(3, 3, 2, 2, '#fff8e8'); q(5, 5, 2, 1, bd); q(4, 7, 1, 1, bd); break;
    default: q(1, 6, 8, 3, '#8a7a6a'); q(2, 4, 6, 2, '#9a8a7a'); q(3, 2, 4, 2, '#aa9a8a'); q(2, 5, 6, 1, '#6a5a4a'); q(3, 3, 4, 1, '#7a6a5a');
  }
}

// ---------- 시추 판 배경 (지역별 미리 그려 둠) ----------
function buildDigBG(bx, zone, seed) {
  const R = rng(seed), img = bx.createImageData(WW, WH), d = img.data, s1 = hexA(zone.sky[0]), s2 = hexA(zone.sky[1]), so = zone.soil.map(hexA);
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  for (let y = 0; y < WH; y++) for (let x = 0; x < WW; x++) {
    let c;
    if (y < SURF) { const t = y / SURF, b = Math.floor(t * 8) / 8; c = lerp(s1, s2, b); }
    else { const r = (y - SURF) / (WH - SURF), k = r * 3, i = Math.min(2, Math.floor(k)); c = lerp(so[i], so[i + 1], Math.floor((k - i) * 4) / 4);
      // 삼각 조각 결 (도트)
      const tx = Math.floor(x / 16), ty = Math.floor((y - SURF) / 16), h = ((tx * 73856093) ^ (ty * 19349663)) >>> 0, lx = x % 16, ly = (y - SURF) % 16;
      const tri = (h & 1) ? lx > ly : lx + ly < 16; c = lerp(c, tri ? [255, 230, 200] : [0, 0, 0], ((h >> 3) % 5) * 0.012 + 0.02); }
    const k = (y * WW + x) * 4; d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = 255; }
  bx.putImageData(img, 0, 0);
  // 구름 · 언덕
  for (let i = 0; i < 6; i++) { const cx = Math.floor(R() * WW), cy = 6 + Math.floor(R() * 16), w = 18 + Math.floor(R() * 26); P(bx, cx, cy, w, 4, 'rgba(255,255,255,.7)'); P(bx, cx + 4, cy - 3, w - 10, 3, 'rgba(255,255,255,.7)'); }
  for (let pass = 0; pass < 2; pass++) { let h = 14 + R() * 8; const col = zone.hill[pass], base = SURF - 4;
    for (let x = 0; x < WW; x += 2) { h += (R() - 0.5) * 3; h = clamp(h, 6 + pass * 2, 26 - pass * 6); P(bx, x, base - h, 2, h, col); } }
  if (zone.vent) for (let i = 0; i < 4; i++) { const x = 80 + R() * (WW - 160); for (let k = 0; k < 6; k++) P(bx, x + k, SURF - 20 - k * 2, 2, 2, 'rgba(255,255,255,.25)'); }
  // 지면 (풀 · 흙길)
  P(bx, 0, SURF - 4, WW, 4, zone.grass); for (let x = 0; x < WW; x += 3) P(bx, x, SURF - 5 - ((x * 7) % 3 === 0 ? 1 : 0), 1, 1, zone.grassD);
  P(bx, 0, SURF - 1, WW, 1, shade(zone.soil[0], -0.35));
  // 땅속 작은 돌 · 뿌리 · 미생물 점
  for (let i = 0; i < 380; i++) { const x = Math.floor(R() * WW), y = SURF + 3 + Math.floor(R() * (WH - SURF - 4)); P(bx, x, y, 2, 1, 'rgba(0,0,0,.18)'); P(bx, x, y - 1, 1, 1, 'rgba(255,240,220,.12)'); }
  for (let i = 0; i < 26; i++) { let x = R() * WW, y = SURF; for (let k = 0; k < 10 + R() * 14; k++) { P(bx, x, y, 1, 1, 'rgba(60,30,10,.35)'); y += 1; x += (R() - 0.5) * 2; } }
}

// ---------- 시추 판 물체 ----------
function drawCompany(c, side, t, boost, contract) {
  const x0 = side ? WW - CO_W : 0, b = SURF - 1;
  if (side === 0) { // 제약 회사: 하얀 건물 · 파란 십자
    P(c, x0 + 4, b - 40, 52, 40, '#e8ecf0'); P(c, x0 + 4, b - 40, 52, 2, '#9aa8b8'); P(c, x0 + 2, b - 42, 56, 3, '#5a6a80');
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) P(c, x0 + 9 + i * 12, b - 33 + j * 12, 6, 7, '#7ab8e8');
    P(c, x0 + 22, b - 52, 16, 12, '#ffffff'); P(c, x0 + 28, b - 50, 4, 8, '#3a7ae0'); P(c, x0 + 26, b - 48, 8, 4, '#3a7ae0');
    P(c, x0 + 48, b - 12, 8, 12, '#4a5a70'); P(c, x0 + 50, b - 10, 4, 10, '#2a3a50');
  } else { // 식품 공장: 벽돌 · 굴뚝 · 발효통
    P(c, x0 + 8, b - 36, 52, 36, '#b05a40'); for (let y = 0; y < 36; y += 4) for (let x = (y / 4) % 2 * 4; x < 52; x += 8) P(c, x0 + 8 + x, b - 36 + y, 7, 3, '#c06a4c');
    P(c, x0 + 6, b - 38, 56, 3, '#6a3020'); P(c, x0 + 44, b - 58, 8, 22, '#7a3a2a'); P(c, x0 + 43, b - 60, 10, 3, '#4a2018');
    for (let i = 0; i < 3; i++) { const sy = b - 64 - i * 6 - ((t / 300) % 6); P(c, x0 + 46 + Math.sin(t / 400 + i) * 2, sy, 4 + i, 3, 'rgba(240,240,240,.55)'); }
    for (let i = 0; i < 3; i++) P(c, x0 + 13 + i * 11, b - 28, 7, 8, '#ffd890');
    P(c, x0 + 8, b - 12, 8, 12, '#5a3020');
  }
  if (boost > 0.05) { const f = Math.floor(t / 150) % 2; for (let i = 0; i < 5; i++) P(c, x0 + 10 + i * 10, b - 46 - (f ? 2 : 0) - (i % 2) * 2, 3, 3, i % 2 ? '#7ae8ff' : '#ffe066'); }
  if (contract) { P(c, x0 + 2, b - 46, 8, 6, '#ffe066'); P(c, x0 + 3, b - 45, 6, 1, '#a07818'); P(c, x0 + 3, b - 43, 4, 1, '#a07818'); }
}
function drawRig(c, r, t, col) {
  const x = Math.round(r.x), b = SURF - 1, on = r.pumping, bob = on ? Math.round(Math.sin(t * 0.012) * 1.5) : 0, d = shade(col, -0.45), l = shade(col, 0.45);
  P(c, x - 12, b - 3, 24, 3, '#5a4a40'); P(c, x - 12, b - 3, 24, 1, '#8a7a6a');
  // 격자 탑
  for (let y = 0; y < 26; y += 2) { const w = 10 - Math.floor(y / 4); P(c, x - w, b - 4 - y, 1, 2, d); P(c, x + w - 1, b - 4 - y, 1, 2, d); }
  for (let y = 4; y < 26; y += 6) { const w = 10 - Math.floor(y / 4); P(c, x - w, b - 4 - y, w * 2, 1, d); }
  for (let y = 0; y < 24; y += 6) { const w = 10 - Math.floor(y / 4); for (let k = 0; k < w * 2; k += 2) P(c, x - w + k, b - 5 - y - Math.floor(k / (w * 2) * 5), 1, 1, shade(col, -0.25)); }
  // 꼭대기 세포 (핵이 보이는 둥근 머리)
  const hy = b - 36 + bob; P(c, x - 5, hy + 1, 10, 7, d); P(c, x - 4, hy, 8, 9, d); P(c, x - 4, hy + 1, 8, 7, col); P(c, x - 3, hy + 1, 3, 2, l); P(c, x, hy + 3, 3, 3, d); P(c, x + 1, hy + 4, 1, 1, l);
  // 펌프 팔
  const arm = on ? Math.sin(t * 0.008) * 3 : 0; P(c, x + 6, b - 14, 8, 2, '#6a5a50'); P(c, x + 12, b - 15 + Math.round(arm), 2, 5, '#d8c8b8'); P(c, x + 4, b - 10, 4, 7, '#7a6a60');
  // 저장 눈금
  const f = r.store / r.cap; P(c, x - 16, b - 22, 3, 18, '#1a1014'); if (f > 0) P(c, x - 15, b - 5 - Math.round(16 * f), 1, Math.round(16 * f), f > 0.95 ? '#ff7050' : '#f0c040');
  if (r.tier > 1) for (let i = 0; i < r.tier - 1; i++) P(c, x + 8 + i * 3, b - 30, 2, 2, r.tier === 3 ? '#5ad0ff' : '#7ae0c0');
  if (r.drill) { P(c, x - 3, b - 2, 6, 2, '#c0c0d0'); P(c, x - 1, b, 2, 2, '#e0e0f0'); }
}
function drawTank(c, k, t) {
  const w = k.w * SLOT_W - 6, x0 = Math.round(k.x - w / 2), b = SURF - 1, h = k.super ? 34 : 26, top = b - h, f = clamp(k.store / k.cap, 0, 1);
  P(c, x0, top + 3, w, h - 3, '#c8ccd4'); P(c, x0 + 2, top, w - 4, 3, '#dfe3ea'); P(c, x0 + 1, top + 1, w - 2, 2, '#dfe3ea');
  P(c, x0, top + 3, 2, h - 3, '#9aa0aa'); P(c, x0 + w - 2, top + 3, 2, h - 3, '#9aa0aa');
  for (let y = top + 8; y < b - 2; y += 8) P(c, x0, y, w, 1, '#8a909a');
  // 창 (배양액 높이)
  const wx = x0 + 6, wy = top + 6, wh = h - 10, ww = Math.min(w - 12, 10 + w * 0.5);
  P(c, wx - 1, wy - 1, ww + 2, wh + 2, '#4a4e58'); P(c, wx, wy, ww, wh, '#1c1a20'); const fh = Math.round(wh * f); if (fh > 0) { P(c, wx, wy + wh - fh, ww, fh, '#d8a428'); P(c, wx, wy + wh - fh, ww, 1, '#ffe08a'); }
  if (f > 0 && Math.floor(t / 400 + k.x) % 3 === 0) P(c, wx + 2 + (t / 90) % (ww - 3), wy + wh - Math.max(1, fh - 1), 1, 1, '#fff2c0');
  P(c, x0 + w - 8, top - 4, 3, 4, '#7a808a'); P(c, x0 + w - 10, top - 5, 7, 2, '#5a606a');
  if (k.super) { P(c, x0 + w / 2 - 6, top + 1, 12, 2, '#ffe066'); }
}
function drawCart(c, k, t, col, sel) {
  const x = Math.round(k.x), y = ROAD, dir = k.dir || 1, mv = k.mv, fr = mv ? Math.floor(t / 110 + k.x * 0.1) % 2 : 0;
  // 딱정벌레 (앞)
  const bx = x + dir * 9; P(c, bx - 4, y - 7, 8, 5, '#2a2a3a'); P(c, bx - 3, y - 8, 6, 1, '#2a2a3a'); P(c, bx - 3, y - 7, 2, 1, '#6a6aa0'); P(c, bx, y - 7, 1, 5, '#14141e');
  P(c, bx + dir * 4, y - 6, 2, 2, '#1a1a24'); P(c, bx + dir * 5, y - 8, 1, 2, '#1a1a24');
  for (let i = -3; i <= 2; i += 2) P(c, bx + i + (fr ? 1 : 0), y - 2, 1, 2, '#1a1a24');
  // 끈 · 수레
  P(c, x + dir * 4, y - 5, 2, 1, '#8a6a3a');
  P(c, x - 6, y - 9, 12, 6, '#8a5a2a'); P(c, x - 6, y - 9, 12, 1, '#b07a3a'); P(c, x - 6, y - 4, 12, 1, '#5a3a1a'); P(c, x - 6, y - 9, 1, 6, '#5a3a1a'); P(c, x + 5, y - 9, 1, 6, '#5a3a1a');
  P(c, x - 5, y - 3, 3, 3, '#3a2a1a'); P(c, x + 2, y - 3, 3, 3, '#3a2a1a'); P(c, x - 4, y - 2, 1, 1, '#9a8a7a'); P(c, x + 3, y - 2, 1, 1, '#9a8a7a');
  const f = k.load / k.cap; if (f > 0.02) { const n = Math.ceil(f * 3); for (let i = 0; i < n; i++) { P(c, x - 5 + i * 4, y - 13, 3, 4, '#d8a428'); P(c, x - 5 + i * 4, y - 13, 3, 1, '#ffe08a'); } }
  P(c, x - 1, y - 12 - (f > 0.02 ? 3 : 0), 2, 2, col);
  if (sel && Math.floor(t / 250) % 2) { P(c, x - 8, y - 16, 26 * (dir > 0 ? 1 : 1), 1, '#ffffff'); P(c, x - 8, y + 1, 26, 1, '#ffffff'); }
  if (k.auto) P(c, x - 7, y - 11, 1, 1, '#ffe066');
}
function drawDog(c, g, t) {
  const x = Math.round(g.x), y = ROAD, d = g.dir, f = g.st === 'walk' ? Math.floor(t / 140) % 2 : 0, sn = g.st === 'sniff';
  P(c, x - 4, y - 6, 8, 3, '#a8703a'); P(c, x + d * 3, y - (sn ? 5 : 8), 4, 4, '#a8703a'); P(c, x + d * 6, y - (sn ? 3 : 6), 2, 2, '#c8905a'); P(c, x + d * 7, y - (sn ? 3 : 6), 1, 1, '#1a1010');
  P(c, x + d * 3, y - (sn ? 6 : 9), 2, 2, '#6a3a1a'); P(c, x - d * 5, y - 8 + f, 1, 3, '#a8703a');
  P(c, x - 3 + f, y - 3, 1, 3, '#7a4a20'); P(c, x + 2 - f, y - 3, 1, 3, '#7a4a20'); P(c, x - 1, y - 6, 3, 1, '#e8d080');
  if (g.found > 0) { const a = Math.floor(t / 200) % 2; P(c, x - 1, y - 18 - a, 2, 5, '#ffe066'); P(c, x - 1, y - 11 - a, 2, 2, '#ffe066'); }
}
function drawMole(c, m, t) {
  const x = Math.round(m.x), y = Math.round(m.y), f = Math.floor(t / 120) % 2;
  P(c, x - 3, y - 2, 6, 4, '#6a6070'); P(c, x - 2, y - 3, 4, 1, '#7a7080'); P(c, x + (m.dx > 0 ? 3 : -4), y - 1, 2, 2, '#f0a0b0'); P(c, x - 3 + f, y + 2, 2, 1, '#e8c0c8'); P(c, x + 1 - f, y + 2, 2, 1, '#e8c0c8');
  if (m.fossil != null) drawFossil(c, x - 5, y - 13, m.fossil, 1);
}

// ---------- 마을 그림 (320 × 120) ----------
const TOWN_W = 320, TOWN_H = 120;
const TOWN_SPOTS = [ // 건물 자리 (x, 너비)
  {k: 'stable', x: 6, w: 40}, {k: 'shop', x: 50, w: 38}, {k: 'lab', x: 92, w: 42}, {k: 'cafe', x: 138, w: 34}, {k: 'bank', x: 176, w: 36}, {k: 'hall', x: 216, w: 46}, {k: 'museum', x: 266, w: 48}];
function drawTown(c, t, zi) {
  const z = ZONES[zi || 0];
  for (let y = 0; y < TOWN_H; y++) { const k = Math.floor(y / 12) / 8; c.fillStyle = mixC(z.sky[0], z.sky[1], Math.min(1, k)); c.fillRect(0, y, TOWN_W, 1); }
  const R = rng(7); for (let i = 0; i < 5; i++) { const cx = (R() * TOWN_W + t / 120 * (0.5 + i * 0.2)) % (TOWN_W + 40) - 20, cy = 8 + R() * 18; P(c, cx, cy, 20, 4, 'rgba(255,255,255,.8)'); P(c, cx + 4, cy - 3, 11, 3, 'rgba(255,255,255,.8)'); }
  for (let pass = 0; pass < 2; pass++) { let h = 24 - pass * 6; for (let x = 0; x < TOWN_W; x += 2) { h += Math.sin(x * 0.05 + pass * 3) * 0.9 + (R() - 0.5) * 1.2; h = clamp(h, 10, 40 - pass * 10); P(c, x, 92 - h, 2, h, z.hill[pass]); } }
  for (let x = 0; x < TOWN_W; x += 7) { P(c, x, 80, 3, 10, '#3f7a3a'); P(c, x - 1, 76, 5, 5, '#4f9a45'); } // 나무 줄
  P(c, 0, 92, TOWN_W, 28, '#6a4a2e'); P(c, 0, 92, TOWN_W, 3, z.grass); for (let x = 0; x < TOWN_W; x += 4) P(c, x, 96 + (x % 3), 2, 1, '#5a3c24');
  const by = 92;
  for (const s of TOWN_SPOTS) drawBuilding(c, s.k, s.x, by, s.w, t);
  // 지나가는 딱정벌레 수레
  const cx = (t / 40) % (TOWN_W + 40) - 20; c.save(); c.translate(0, by + 1 - ROAD); drawCart(c, {x: cx, dir: 1, mv: 1, load: 100, cap: 200}, t, '#5ee07a', false); c.restore();
}
function drawBuilding(c, k, x, b, w, t) {
  const roof = (col, h) => { for (let i = 0; i < h; i++) P(c, x + i, b - 30 - i + 0, w - i * 2, 1, col); };
  switch (k) {
    case 'stable': P(c, x, b - 28, w, 28, '#b8362e'); for (let i = 0; i < 6; i++) P(c, x + i * 2, b - 28 - i * 2, w - i * 4, 2, i % 2 ? '#e8e0d0' : '#c8c0b0'); P(c, x + 13, b - 18, 14, 18, '#5a2a20'); P(c, x + 13, b - 18, 14, 1, '#e8e0d0'); P(c, x + 13, b - 18, 1, 18, '#e8e0d0'); P(c, x + 26, b - 18, 1, 18, '#e8e0d0');
      P(c, x + 16, b - 24, 8, 4, '#2a2a3a'); P(c, x + 17, b - 25, 6, 1, '#2a2a3a'); break;
    case 'shop': P(c, x, b - 26, w, 26, '#8a8a92'); P(c, x - 1, b - 28, w + 2, 3, '#5a5a62'); P(c, x + 4, b - 18, 12, 18, '#4a3a2a'); P(c, x + 22, b - 20, 10, 8, '#ffd070');
      { const a = t / 300; P(c, x + w - 12, b - 38, 8, 8, '#c0c0c8'); P(c, x + w - 9 + Math.round(Math.cos(a) * 4), b - 35 + Math.round(Math.sin(a) * 4), 2, 2, '#707078'); P(c, x + w - 9, b - 35, 2, 2, '#707078'); } break;
    case 'lab': P(c, x, b - 24, w, 24, '#eef2f6'); P(c, x + 6, b - 34, w - 12, 10, '#d0e8f0'); P(c, x + 10, b - 38, w - 20, 4, '#d0e8f0'); P(c, x + 14, b - 40, w - 28, 2, '#a0c8d8');
      P(c, x + 4, b - 16, 7, 7, '#7ac0e8'); P(c, x + w - 11, b - 16, 7, 7, '#7ac0e8'); P(c, x + w / 2 - 4, b - 14, 8, 14, '#4a6a8a');
      { const g = Math.floor(t / 300) % 3; P(c, x + w / 2 - 2, b - 46 - g, 4, 5, '#7ae07a'); P(c, x + w / 2 - 1, b - 48 - g, 2, 2, '#c0ffc0'); } break;
    case 'cafe': P(c, x, b - 24, w, 24, '#f0d8a8'); for (let i = 0; i < w; i += 4) P(c, x + i, b - 28, 2, 6, '#e05050'); for (let i = 2; i < w; i += 4) P(c, x + i, b - 28, 2, 6, '#fff0e0'); P(c, x - 1, b - 22, w + 2, 1, '#a04040');
      P(c, x + 4, b - 16, 10, 8, '#ffd070'); P(c, x + w - 12, b - 18, 8, 18, '#6a3a2a'); P(c, x + 2, b - 34, 14, 5, '#5a3a2a'); P(c, x + 4, b - 33, 10, 3, '#ffe0a0'); break;
    case 'bank': P(c, x, b - 24, w, 24, '#e8e0d0'); for (let i = 0; i < 5; i++) P(c, x + 3 + i * 7, b - 22, 3, 20, '#c8c0b0'); P(c, x - 2, b - 30, w + 4, 6, '#d8d0c0'); for (let i = 0; i < 6; i++) P(c, x + 6 + i, b - 30 - i, w - 12 - i * 2, 1, '#c8c0b0');
      P(c, x + w / 2 - 3, b - 33, 6, 3, '#f0c040'); break;
    case 'hall': P(c, x, b - 30, w, 30, '#e0e0e8'); P(c, x - 2, b - 32, w + 4, 3, '#9a7aa8'); P(c, x + w / 2 - 6, b - 46, 12, 14, '#e0e0e8'); P(c, x + w / 2 - 7, b - 48, 14, 3, '#9a7aa8');
      { for (let i = 0; i < 8; i++) { const yy = b - 45 + i; P(c, x + w / 2 - 3 + Math.round(Math.sin(i * 0.8 + t / 300) * 2), yy, 2, 1, '#e05a8a'); P(c, x + w / 2 + 1 - Math.round(Math.sin(i * 0.8 + t / 300) * 2), yy, 2, 1, '#5a8ae0'); } }
      for (let i = 0; i < 4; i++) P(c, x + 5 + i * 10, b - 24, 5, 8, '#7ab8e8'); P(c, x + w / 2 - 5, b - 13, 10, 13, '#6a4a7a'); break;
    case 'museum': P(c, x, b - 26, w, 26, '#d8c8a8'); for (let i = 0; i < 8; i++) P(c, x + i * 3, b - 26 - i * 1, w - i * 6, 1, '#b8a888'); P(c, x + 4, b - 14, w - 8, 3, '#a89878');
      drawFossil(c, x + 6, b - 24, 6, 1); drawFossil(c, x + w - 16, b - 24, 1, 1); P(c, x + w / 2 - 4, b - 12, 8, 12, '#5a4a3a'); break;
  }
}

// ---------- 세계 지도 (8 × 5 구역) ----------
const MAP_C = 8, MAP_R = 5, CELL_W = 40, CELL_H = 30;
function drawWorld(c, t) {
  const W = MAP_C * CELL_W, H = MAP_R * CELL_H;
  for (let r = 0; r < MAP_R; r++) for (let q = 0; q < MAP_C; q++) {
    const p = CAMP.parcels[r * MAP_C + q], z = ZONES[p.z], x = q * CELL_W, y = r * CELL_H, open = CAMP.year >= ZONE_YEAR[p.z], R = rng(p.seed);
    P(c, x, y, CELL_W, CELL_H, (q + r) % 2 ? z.map[0] : z.map[1]);
    for (let i = 0; i < 10; i++) P(c, x + R() * CELL_W, y + R() * CELL_H, 2, 1, 'rgba(0,0,0,.12)');
    if (p.z === 1) for (let i = 0; i < 3; i++) P(c, x + 4 + R() * 30, y + 4 + R() * 20, 6, 2, '#6ab0c0');
    if (p.z === 2) { P(c, x + 6 + R() * 24, y + 8 + R() * 12, 4, 3, '#5a3a2a'); P(c, x + 7 + R() * 24, y + 4, 2, 2, 'rgba(255,255,255,.35)'); }
    if (p.z === 0) for (let i = 0; i < 2; i++) { const tx = x + 5 + R() * 28, ty = y + 6 + R() * 16; P(c, tx, ty, 3, 3, '#3f7a3a'); P(c, tx + 1, ty + 3, 1, 2, '#5a3a20'); }
    if (p.mined) { c.fillStyle = 'rgba(40,24,16,.55)'; c.fillRect(x, y, CELL_W, CELL_H); for (let i = 0; i < 3; i++) P(c, x + 6 + i * 11, y + 22, 2, 5, '#3a2a1a'); }
    if (!open) { c.fillStyle = 'rgba(10,8,14,.55)'; c.fillRect(x, y, CELL_W, CELL_H); }
  }
  c.fillStyle = 'rgba(255,255,255,.55)';
  for (let q = 1; q < MAP_C; q++) for (let y = 0; y < H; y += 4) c.fillRect(q * CELL_W, y, 1, 2);
  for (let r = 1; r < MAP_R; r++) for (let x = 0; x < W; x += 4) c.fillRect(x, r * CELL_H, 2, 1);
  // 강 (지역 경계)
  for (const bq of [3, 6]) for (let y = 0; y < H; y++) { const xx = bq * CELL_W + Math.round(Math.sin(y * 0.15 + bq) * 2); P(c, xx - 2, y, 4, 1, '#4a90b8'); P(c, xx - 1, y, 1, 1, '#8ad0f0'); }
}
