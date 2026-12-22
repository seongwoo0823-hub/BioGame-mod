/* MISFOLD : RESISTANCE — 벽·바닥·천장 텍스처 (코드로 그린 64×64 도트, 챕터별 색) */
(function () {
'use strict';
const N = 64;

// 챕터 색 (0 검역동, 1 배양동, 2 저온 혈청동, 3 중앙 통제동, 4 심층 에어록)
const PAL = [
  { wall: ['#5f6d74', '#4b585f', '#6f7e85'], wall2: ['#3e4a50', '#323c41', '#4d5a61'], floor: ['#4a4f52', '#3b4043', '#5a6064'], ceil: ['#2f3538', '#262b2e'], accent: '#d8a21c', glow: '#bfe6ff', acid: ['#58e02a', '#2a8a10', '#b8ff6a'], tint: '#9fb3bb', flesh: ['#6b2a2e', '#4a171c', '#8e3d3c'] },
  { wall: ['#56665c', '#435249', '#64776b'], wall2: ['#3a463e', '#2e3832', '#4a584e'], floor: ['#43493f', '#353a32', '#525a4d'], ceil: ['#2b312c', '#232824'], accent: '#c9d21c', glow: '#9dff9a', acid: ['#7cff2a', '#2e9a12', '#d6ff7a'], tint: '#a6c09f', flesh: ['#6a3a2c', '#47231a', '#8f553c'] },
  { wall: ['#6b8494', '#566e7d', '#7d97a8'], wall2: ['#425866', '#354855', '#526c7c'], floor: ['#4c5c66', '#3c4a53', '#5e707b'], ceil: ['#2f3c44', '#273239'], accent: '#3fd0ff', glow: '#9fd8ff', acid: ['#3affd0', '#0f8a7a', '#aaffee'], tint: '#bcd8e8', flesh: ['#5a3a4a', '#3a2232', '#7a5266'] },
  { wall: ['#3d4452', '#2f3542', '#4b5364'], wall2: ['#2a2f3a', '#20242d', '#363c4a'], floor: ['#343844', '#282b35', '#40465a'], ceil: ['#1f222a', '#181a20'], accent: '#ff4a3a', glow: '#ff8a7a', acid: ['#ff7a2a', '#a8300c', '#ffc07a'], tint: '#9aa2c0', flesh: ['#6a2236', '#46121f', '#8e3550'] },
  { wall: ['#5a3a34', '#452a25', '#6e4a42'], wall2: ['#3e2622', '#2e1b18', '#4e322c'], floor: ['#3e2e2a', '#2f221f', '#4e3a35'], ceil: ['#261a18', '#1d1412'], accent: '#ff6a2a', glow: '#ff6a4a', acid: ['#ff3a2a', '#8a0c0c', '#ff9a7a'], tint: '#c09a90', flesh: ['#7a2428', '#521418', '#a03a38'] }
];

function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; }; }
function mk(fn, w, h) { const c = document.createElement('canvas'); c.width = w || N; c.height = h || N; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; fn(g, c.width, c.height); return c; }
function hex(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function rgb(a, f) { return `rgb(${Math.round(Math.max(0, Math.min(255, a[0] * f)))},${Math.round(Math.max(0, Math.min(255, a[1] * f)))},${Math.round(Math.max(0, Math.min(255, a[2] * f)))})`; }
function shade(h, f) { return rgb(hex(h), f); }
// 픽셀 단위 노이즈 덮기
function grain(g, w, h, amt, seed, dark) {
  const id = g.getImageData(0, 0, w, h), d = id.data, r = rng(seed);
  for (let i = 0; i < d.length; i += 4) { const n = (r() - 0.5) * amt * (dark && r() < 0.06 ? 3 : 1); d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  g.putImageData(id, 0, 0);
}
function grime(g, w, h, seed, alpha) {
  const r = rng(seed * 7 + 3);
  for (let k = 0; k < 7; k++) {
    const x = r() * w, y = r() * h, rad = 6 + r() * 16;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, `rgba(10,8,6,${alpha})`); gr.addColorStop(1, 'rgba(10,8,6,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  }
  // 흘러내린 자국
  for (let k = 0; k < 5; k++) { const x = Math.floor(r() * w); const len = 6 + r() * 26; g.fillStyle = `rgba(20,14,10,${alpha * 0.7})`; g.fillRect(x, Math.floor(r() * 20), 1, len); }
}
function bevel(g, x, y, w, h, base, hi, lo) {
  g.fillStyle = base; g.fillRect(x, y, w, h);
  g.fillStyle = hi; g.fillRect(x, y, w, 1); g.fillRect(x, y, 1, h);
  g.fillStyle = lo; g.fillRect(x, y + h - 1, w, 1); g.fillRect(x + w - 1, y, 1, h);
}
function rivets(g, pts, col, hi) { for (const [x, y] of pts) { g.fillStyle = col; g.fillRect(x, y, 2, 2); g.fillStyle = hi; g.fillRect(x, y, 1, 1); } }
function blood(g, w, h, seed, n) {
  const r = rng(seed * 13 + 1);
  for (let k = 0; k < n; k++) {
    const x = r() * w, y = r() * h * 0.8;
    g.fillStyle = `rgba(${90 + r() * 60},8,10,${0.5 + r() * 0.4})`;
    g.beginPath(); g.ellipse(x, y, 1 + r() * 4, 1 + r() * 3, r() * 3, 0, 7); g.fill();
    if (r() < 0.6) g.fillRect(Math.floor(x), Math.floor(y), 1, 4 + r() * 18);
  }
}
function hazard(g, x, y, w, h, col) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.fillStyle = '#16140e'; g.fillRect(x, y, w, h);
  g.fillStyle = col;
  for (let k = -h; k < w + h; k += 8) { g.beginPath(); g.moveTo(x + k, y + h); g.lineTo(x + k + 4, y + h); g.lineTo(x + k + 4 + h, y); g.lineTo(x + k + h, y); g.fill(); }
  g.restore();
}

// ---------------------------------------------------------------------------
const DRAW = {
  wall(g, w, h, p, th) {
    const [a, b, c] = p.wall;
    if (th === 4) { // 심층: 녹슨 철판 + 살덩이 번짐
      bevel(g, 0, 0, 64, 64, a, c, b);
      for (let y = 0; y < 64; y += 16) { g.fillStyle = b; g.fillRect(0, y, 64, 2); g.fillStyle = c; g.fillRect(0, y + 2, 64, 1); }
      rivets(g, [[3, 5], [59, 5], [3, 21], [59, 21], [3, 37], [59, 37], [3, 53], [59, 53]], '#2a1a16', '#8a6a5a');
      grain(g, 64, 64, 30, 11, true); grime(g, 64, 64, 11, 0.45); blood(g, 64, 64, 4, 6);
      return;
    }
    // 큰 판넬 2장 + 가운데 이음매 + 아래 몰딩
    bevel(g, 0, 0, 32, 48, a, c, b); bevel(g, 32, 0, 32, 48, a, c, b);
    g.fillStyle = b; g.fillRect(4, 6, 24, 2); g.fillRect(36, 6, 24, 2);
    g.fillStyle = shade(a, 0.85); g.fillRect(6, 12, 20, 28); g.fillRect(38, 12, 20, 28);
    g.fillStyle = c; g.fillRect(6, 12, 20, 1); g.fillRect(38, 12, 20, 1);
    rivets(g, [[2, 2], [28, 2], [34, 2], [60, 2], [2, 44], [28, 44], [34, 44], [60, 44]], shade(b, 0.6), shade(c, 1.3));
    bevel(g, 0, 48, 64, 16, shade(b, 0.8), shade(c, 0.9), shade(b, 0.5));
    if (th === 0 || th === 3) hazard(g, 0, 56, 64, 6, p.accent);
    else { g.fillStyle = shade(b, 0.6); for (let x = 2; x < 64; x += 6) g.fillRect(x, 52, 3, 9); }
    if (th === 2) { g.fillStyle = 'rgba(220,245,255,0.55)'; const r = rng(5); for (let k = 0; k < 40; k++) g.fillRect(Math.floor(r() * 64), Math.floor(r() * 6), 1, 1 + Math.floor(r() * 5)); }
    grain(g, 64, 64, 18, 21 + th, true); grime(g, 64, 64, 21 + th, 0.32);
    if (th === 1) blood(g, 64, 64, 9, 3);
  },
  wall2(g, w, h, p, th) {
    const [a, b, c] = p.wall2;
    // 타일 벽 (작은 정사각 타일)
    g.fillStyle = shade(b, 0.7); g.fillRect(0, 0, 64, 64);
    const r = rng(77 + th);
    for (let y = 0; y < 64; y += 8) for (let x = 0; x < 64; x += 8) {
      const f = 0.9 + r() * 0.2;
      bevel(g, x, y, 7, 7, shade(a, f), shade(c, f), shade(b, f));
      if (r() < 0.07) { g.fillStyle = shade(b, 0.5); g.fillRect(x + 2, y + 1, 1, 5); g.fillRect(x + 3, y + 3, 3, 1); }
    }
    if (th >= 3) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, 0, 64, 64); }
    grain(g, 64, 64, 14, 31 + th, false); grime(g, 64, 64, 31 + th, 0.38);
    if (th === 4 || th === 1) blood(g, 64, 64, 12 + th, 5);
  },
  accent(g, w, h, p, th) {
    // 경고 판넬 / 배관
    DRAW.wall(g, w, h, p, th === 4 ? 0 : th);
    g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(8, 10, 48, 30);
    hazard(g, 8, 10, 48, 6, p.accent); hazard(g, 8, 34, 48, 6, p.accent);
    g.fillStyle = p.accent; g.font = 'bold 9px monospace'; g.textAlign = 'center';
    g.fillText(['BSL-4', 'BIO-H', 'CRYO', 'CTRL', 'DANGER'][th], 32, 30);
    // 세로 배관
    for (const x of [2, 58]) { g.fillStyle = shade(p.wall[1], 0.6); g.fillRect(x, 0, 4, 64); g.fillStyle = shade(p.wall[2], 1.3); g.fillRect(x + 1, 0, 1, 64); }
  },
  trim(g, w, h, p, th) {
    const [a, b, c] = p.wall2;
    g.fillStyle = shade(b, 0.9); g.fillRect(0, 0, 64, 64);
    for (let y = 0; y < 64; y += 16) { bevel(g, 0, y, 64, 16, shade(a, 0.95), shade(c, 1.1), shade(b, 0.6)); }
    hazard(g, 0, 0, 64, 4, p.accent); hazard(g, 0, 32, 64, 4, p.accent);
    grain(g, 64, 64, 16, 41 + th, false);
  },
  door(g, w, h, p, th, keyCol) {
    const [a, b, c] = p.wall;
    bevel(g, 0, 0, 64, 64, shade(a, 0.9), shade(c, 1.2), shade(b, 0.6));
    // 가운데 갈라지는 두 짝
    g.fillStyle = shade(b, 0.4); g.fillRect(31, 0, 2, 64);
    for (const x of [4, 36]) {
      bevel(g, x, 4, 24, 56, shade(a, 0.95), shade(c, 1.15), shade(b, 0.7));
      g.fillStyle = shade(b, 0.7); g.fillRect(x + 3, 10, 18, 2); g.fillRect(x + 3, 52, 18, 2);
    }
    hazard(g, 4, 26, 56, 6, keyCol || p.accent);
    if (keyCol) {
      // 색 띠 + 카드 리더기
      g.fillStyle = keyCol; g.fillRect(0, 0, 4, 64); g.fillRect(60, 0, 4, 64); g.fillRect(4, 0, 56, 3);
      g.fillStyle = '#111'; g.fillRect(26, 38, 12, 10); g.fillStyle = keyCol; g.fillRect(28, 40, 8, 3); g.fillStyle = '#fff'; g.fillRect(29, 45, 2, 1);
    } else { g.fillStyle = '#0c1'; g.fillRect(29, 40, 6, 3); }
    grain(g, 64, 64, 14, 51 + th, false); grime(g, 64, 64, 51 + th, 0.25);
  },
  floor(g, w, h, p, th) {
    const [a, b, c] = p.floor;
    // 큰 타일 4장
    g.fillStyle = shade(b, 0.6); g.fillRect(0, 0, 64, 64);
    for (const [x, y] of [[0, 0], [32, 0], [0, 32], [32, 32]]) bevel(g, x + 1, y + 1, 30, 30, a, c, b);
    g.fillStyle = shade(b, 0.8); g.fillRect(14, 14, 4, 4); g.fillRect(46, 46, 4, 4);
    grain(g, 64, 64, 22, 61 + th, true); grime(g, 64, 64, 61 + th, 0.4);
    if (th === 1 || th === 4) blood(g, 64, 64, 33 + th, 4);
  },
  floor2(g, w, h, p, th) {
    const [a, b, c] = p.floor;
    // 철 격자 바닥
    g.fillStyle = shade(b, 0.35); g.fillRect(0, 0, 64, 64);
    for (let y = 0; y < 64; y += 4) { g.fillStyle = shade(a, 0.85); g.fillRect(0, y, 64, 2); g.fillStyle = shade(c, 1.05); g.fillRect(0, y, 64, 1); }
    for (let x = 0; x < 64; x += 16) { g.fillStyle = shade(b, 0.7); g.fillRect(x, 0, 3, 64); g.fillStyle = shade(c, 1.1); g.fillRect(x, 0, 1, 64); }
    grain(g, 64, 64, 18, 71 + th, false); grime(g, 64, 64, 71 + th, 0.35);
  },
  ceil(g, w, h, p, th) {
    const [a, b] = p.ceil;
    g.fillStyle = b; g.fillRect(0, 0, 64, 64);
    for (const [x, y] of [[0, 0], [32, 0], [0, 32], [32, 32]]) bevel(g, x + 1, y + 1, 30, 30, a, shade(a, 1.25), shade(b, 0.7));
    g.fillStyle = shade(b, 0.6); for (let k = 4; k < 30; k += 5) { g.fillRect(k, 6, 2, 2); g.fillRect(32 + k, 38, 2, 2); }
    grain(g, 64, 64, 14, 81 + th, false);
  },
  light(g, w, h, p, th) {
    DRAW.ceil(g, w, h, p, th);
    g.fillStyle = '#111'; g.fillRect(10, 22, 44, 20);
    const gr = g.createLinearGradient(0, 24, 0, 40); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.5, p.glow); gr.addColorStop(1, '#ffffff');
    g.fillStyle = gr; g.fillRect(12, 24, 40, 16);
    g.fillStyle = 'rgba(0,0,0,0.25)'; for (let x = 14; x < 52; x += 6) g.fillRect(x, 24, 1, 16);
  },
  acid(g, w, h, p, th, frame) {
    const [a, b, c] = p.acid;
    const r = rng(91 + (frame || 0) * 5);
    g.fillStyle = b; g.fillRect(0, 0, 64, 64);
    for (let k = 0; k < 18; k++) {
      const x = r() * 64, y = r() * 64, rad = 6 + r() * 14;
      const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, a); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
      // 바둑판 반복 이음매 맞추기
      if (x < rad) { g.save(); g.translate(64, 0); g.fillStyle = gr; g.fillRect(-64, 0, 64, 64); g.restore(); }
    }
    for (let k = 0; k < 26; k++) { g.fillStyle = c; const x = Math.floor(r() * 64), y = Math.floor(r() * 64); g.fillRect(x, y, 2, 1); g.fillRect(x + 1, y - 1, 1, 1); }
  },
  crate(g, w, h, p, th) {
    const base = th === 2 ? '#5c6e76' : th === 3 ? '#4a4652' : '#6b5638';
    bevel(g, 0, 0, 64, 64, shade(base, 0.9), shade(base, 1.3), shade(base, 0.5));
    bevel(g, 4, 4, 56, 56, base, shade(base, 1.2), shade(base, 0.6));
    g.strokeStyle = shade(base, 0.55); g.lineWidth = 4; g.beginPath(); g.moveTo(6, 6); g.lineTo(58, 58); g.moveTo(58, 6); g.lineTo(6, 58); g.stroke();
    g.strokeStyle = shade(base, 1.25); g.lineWidth = 1; g.beginPath(); g.moveTo(6, 4); g.lineTo(60, 58); g.stroke();
    g.fillStyle = p.accent; g.fillRect(24, 26, 16, 12); g.fillStyle = '#111'; g.font = 'bold 8px monospace'; g.textAlign = 'center'; g.fillText('☣', 32, 35);
    grain(g, 64, 64, 20, 101 + th, true); grime(g, 64, 64, 101, 0.3);
  },
  swoff(g, w, h, p, th, on) {
    DRAW.wall(g, w, h, p, th === 4 ? 0 : th);
    g.fillStyle = '#121416'; g.fillRect(18, 12, 28, 34); bevel(g, 20, 14, 24, 30, '#2a2e32', '#4a5056', '#101214');
    g.fillStyle = on ? '#30ff60' : '#ff3030'; g.fillRect(28, 16, 8, 4);
    g.fillStyle = '#888'; g.fillRect(30, on ? 22 : 30, 4, 12);
    g.fillStyle = '#ddd'; g.fillRect(27, on ? 20 : 38, 10, 5);
    hazard(g, 18, 46, 28, 4, p.accent);
  },
  flesh(g, w, h, p, th) {
    const [a, b, c] = p.flesh;
    const r = rng(121 + th);
    g.fillStyle = b; g.fillRect(0, 0, 64, 64);
    for (let k = 0; k < 30; k++) {
      const x = r() * 64, y = r() * 64, rad = 4 + r() * 10;
      for (const ox of [-64, 0, 64]) for (const oy of [-64, 0, 64]) {
        const gr = g.createRadialGradient(x + ox - rad * 0.3, y + oy - rad * 0.3, 0, x + ox, y + oy, rad);
        gr.addColorStop(0, c); gr.addColorStop(0.7, a); gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr; g.beginPath(); g.arc(x + ox, y + oy, rad, 0, 7); g.fill();
      }
    }
    // 핏줄
    g.strokeStyle = 'rgba(40,0,10,0.7)'; g.lineWidth = 1;
    for (let k = 0; k < 8; k++) { g.beginPath(); let x = r() * 64, y = r() * 64; g.moveTo(x, y); for (let s = 0; s < 6; s++) { x += (r() - 0.5) * 16; y += (r() - 0.5) * 16; g.lineTo(x, y); } g.stroke(); }
    g.fillStyle = th === 1 ? 'rgba(160,255,90,0.8)' : 'rgba(255,200,90,0.7)';
    for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(r() * 64, r() * 64, 1 + r() * 1.5, 0, 7); g.fill(); }
    grain(g, 64, 64, 16, 131 + th, false);
  },
  comp(g, w, h, p, th) {
    g.fillStyle = '#16191c'; g.fillRect(0, 0, 64, 64);
    bevel(g, 0, 0, 64, 64, '#22262b', '#3a4048', '#0c0e10');
    const sc = th === 3 ? '#ff5a4a' : th === 2 ? '#5ad8ff' : '#4aff8a';
    for (const [x, y, ww, hh] of [[5, 5, 26, 18], [34, 5, 25, 18]]) {
      g.fillStyle = '#031008'; g.fillRect(x, y, ww, hh);
      g.fillStyle = sc; const r = rng(x + th); for (let yy = y + 2; yy < y + hh - 1; yy += 3) g.fillRect(x + 2, yy, Math.floor(4 + r() * (ww - 6)), 1);
      g.fillStyle = 'rgba(255,255,255,0.15)'; g.fillRect(x, y, ww, 2);
    }
    // 단추판
    for (let y = 30; y < 58; y += 6) for (let x = 6; x < 58; x += 6) { const r = (x * 7 + y * 13) % 5; g.fillStyle = r === 0 ? '#ff4040' : r === 1 ? '#ffd040' : r === 2 ? sc : '#3a4048'; g.fillRect(x, y, 3, 3); }
  },
  server(g, w, h, p, th) {
    g.fillStyle = '#121418'; g.fillRect(0, 0, 64, 64);
    for (let y = 2; y < 64; y += 8) {
      bevel(g, 2, y, 60, 7, '#22262e', '#3a404c', '#0a0c10');
      for (let x = 6; x < 40; x += 3) { g.fillStyle = '#0a0c10'; g.fillRect(x, y + 2, 2, 3); }
      const r = (y * 31) % 7;
      g.fillStyle = r < 3 ? '#38ff6a' : r < 5 ? '#ffb030' : '#ff3a3a'; g.fillRect(46, y + 3, 2, 2);
      g.fillStyle = '#38a0ff'; g.fillRect(52, y + 3, 2, 2);
    }
  },
  exit(g, w, h, p, th) {
    g.fillStyle = '#0d1a10'; g.fillRect(0, 0, 64, 64);
    hazard(g, 0, 0, 64, 6, '#30ff60'); hazard(g, 0, 58, 64, 6, '#30ff60');
    g.strokeStyle = '#30ff60'; g.lineWidth = 2; g.strokeRect(10, 12, 44, 40);
    g.fillStyle = '#30ff60'; g.beginPath(); g.moveTo(32, 18); g.lineTo(44, 32); g.lineTo(37, 32); g.lineTo(37, 46); g.lineTo(27, 46); g.lineTo(27, 32); g.lineTo(20, 32); g.fill();
  },
  ice(g, w, h, p, th) {
    g.fillStyle = '#9fd4ea'; g.fillRect(0, 0, 64, 64);
    const r = rng(141);
    for (let k = 0; k < 10; k++) { const x = r() * 64, y = r() * 64; const gr = g.createRadialGradient(x, y, 0, x, y, 14); gr.addColorStop(0, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }
    g.strokeStyle = 'rgba(60,120,160,0.6)'; g.lineWidth = 1;
    for (let k = 0; k < 7; k++) { g.beginPath(); let x = r() * 64, y = r() * 64; g.moveTo(x, y); for (let s = 0; s < 4; s++) { x += (r() - 0.5) * 22; y += (r() - 0.5) * 22; g.lineTo(x, y); } g.stroke(); }
    grain(g, 64, 64, 10, 142, false);
  },
  pillar(g, w, h, p, th) {
    const [a, b, c] = p.wall;
    g.fillStyle = shade(b, 0.7); g.fillRect(0, 0, 64, 64);
    // 둥근 기둥처럼 가로 명암
    for (let x = 0; x < 64; x++) { const f = 0.55 + 0.6 * Math.sin((x / 64) * Math.PI); g.fillStyle = shade(a, f); g.fillRect(x, 0, 1, 64); }
    for (let y = 0; y < 64; y += 16) { g.fillStyle = shade(b, 0.5); g.fillRect(0, y, 64, 2); g.fillStyle = shade(c, 1.2); g.fillRect(0, y + 2, 64, 1); }
    // 빛나는 띠
    g.fillStyle = p.glow; g.fillRect(28, 20, 8, 24); g.fillStyle = '#fff'; g.fillRect(31, 22, 2, 20);
    grain(g, 64, 64, 12, 151 + th, false);
  },
  lift(g, w, h, p, th) {
    g.fillStyle = '#3a3c3e'; g.fillRect(0, 0, 64, 64);
    for (let y = 0; y < 64; y += 8) for (let x = (y / 8) % 2 ? 4 : 0; x < 64; x += 8) { g.fillStyle = '#55585b'; g.fillRect(x, y, 4, 2); g.fillRect(x + 1, y + 2, 2, 2); }
    hazard(g, 0, 0, 64, 6, '#e6b01c'); hazard(g, 0, 58, 64, 6, '#e6b01c'); hazard(g, 0, 0, 6, 64, '#e6b01c'); hazard(g, 58, 0, 6, 64, '#e6b01c');
    grain(g, 64, 64, 14, 161, false);
  },
  bench(g, w, h, p, th) {
    g.fillStyle = '#d8dde0'; g.fillRect(0, 0, 64, 64);
    bevel(g, 0, 0, 64, 10, '#eef2f4', '#ffffff', '#9aa2a6');
    g.fillStyle = '#6c7478'; g.fillRect(0, 10, 64, 54);
    for (const x of [2, 33]) { bevel(g, x, 14, 29, 46, '#7c8488', '#9aa2a6', '#4a5054'); g.fillStyle = '#2a2e30'; g.fillRect(x + 11, 20, 7, 2); }
    grain(g, 64, 64, 10, 171, false); grime(g, 64, 64, 171, 0.2);
  },
  vent(g, w, h, p, th) {
    g.fillStyle = '#2a2e30'; g.fillRect(0, 0, 64, 64);
    bevel(g, 2, 2, 60, 60, '#3a3e42', '#5a6064', '#1a1c1e');
    for (let y = 8; y < 58; y += 6) { g.fillStyle = '#0c0e10'; g.fillRect(8, y, 48, 3); g.fillStyle = '#6a7074'; g.fillRect(8, y + 3, 48, 1); }
    rivets(g, [[4, 4], [58, 4], [4, 58], [58, 58]], '#1a1c1e', '#8a9094');
    grain(g, 64, 64, 12, 181, false);
  },
  rock(g, w, h, p, th) {
    const base = th === 2 ? '#7a8a96' : '#5a4a44';
    g.fillStyle = base; g.fillRect(0, 0, 64, 64);
    const r = rng(191 + th);
    for (let k = 0; k < 40; k++) { const x = r() * 64, y = r() * 64, rad = 3 + r() * 9; const f = 0.7 + r() * 0.5; g.fillStyle = shade(base, f); g.beginPath(); g.ellipse(x, y, rad, rad * 0.7, r() * 3, 0, 7); g.fill(); }
    grain(g, 64, 64, 26, 192, true);
  },
  snow(g, w, h, p, th) {
    g.fillStyle = '#dfeaf0'; g.fillRect(0, 0, 64, 64);
    const r = rng(201);
    for (let k = 0; k < 30; k++) { const x = r() * 64, y = r() * 64; g.fillStyle = `rgba(150,180,200,${0.15 + r() * 0.2})`; g.beginPath(); g.ellipse(x, y, 3 + r() * 8, 2 + r() * 4, r() * 3, 0, 7); g.fill(); }
    grain(g, 64, 64, 10, 202, false);
  },
  beam(g, w, h, p) { DRAW.pillar(g, w, h, p, 0); },
  secret(g, w, h, p, th) { DRAW.wall(g, w, h, p, th); g.fillStyle = 'rgba(0,0,0,0.08)'; g.fillRect(31, 0, 2, 48); }
};

// 도트 스타일 하늘 (디더링 밴드 + 픽셀 별 + 계단식 산/시설 실루엣)
function sky(theme) {
  return mk((g, w, h) => {
    const bands = [
      ['#06090e', '#0c131d', '#15202e', '#1e2c3c', '#263648'],
      ['#050a07', '#0a160f', '#122419', '#1c3322', '#26422b'],
      ['#0c1826', '#182d44', '#2c4a66', '#4a6e8c', '#6e94b2'],
      ['#07060d', '#110d1e', '#1c1530', '#2b1b3a', '#3d2238'],
      ['#140404', '#280a08', '#42120c', '#601c10', '#802814']
    ][theme];
    const bh = Math.ceil(h / bands.length);
    for (let i = 0; i < bands.length; i++) {
      g.fillStyle = bands[i];
      g.fillRect(0, i * bh, w, bh);
      // 2px 바이어 디더링 경계
      if (i > 0) {
        g.fillStyle = bands[i - 1];
        for (let y = i * bh; y < i * bh + 6; y += 2) {
          for (let x = (y % 4 ? 2 : 0); x < w; x += 4) g.fillRect(x, y, 2, 2);
        }
      }
    }
    const r = rng(300 + theme);
    for (let k = 0; k < 140; k++) {
      g.fillStyle = r() < 0.25 ? '#ffffff' : 'rgba(220,235,255,0.6)';
      g.fillRect(Math.floor(r() * w / 2) * 2, Math.floor(r() * h * 0.55 / 2) * 2, 2, 2);
    }
    // 픽셀 구름 띠
    for (let k = 0; k < 18; k++) {
      const cx = Math.floor(r() * w / 4) * 4, cy = Math.floor(h * (0.32 + r() * 0.36) / 2) * 2;
      const cw = 24 + Math.floor(r() * 44) * 2;
      g.fillStyle = theme === 4 ? 'rgba(180,55,25,0.3)' : 'rgba(200,220,240,0.14)';
      g.fillRect(cx, cy, cw, 4); g.fillRect(cx + 8, cy - 2, cw - 16, 2); g.fillRect(cx + 4, cy + 4, cw - 8, 2);
    }
    // 먼 산·시설 픽셀 실루엣
    const sil1 = theme === 2 ? '#34485a' : '#0d1014';
    const sil2 = theme === 2 ? '#243442' : '#07080a';
    for (let x = 0; x < w; x += 4) {
      const mh = Math.floor((16 + Math.abs(Math.sin(x * 0.015) * 22 + Math.sin(x * 0.047) * 8)) / 2) * 2;
      g.fillStyle = sil1; g.fillRect(x, h - mh, 4, mh);
      const mh2 = Math.floor((10 + Math.abs(Math.cos(x * 0.021) * 14)) / 2) * 2;
      g.fillStyle = sil2; g.fillRect(x, h - mh2, 4, mh2);
    }
  }, 512, 128);
}

// 고퀄리티 도트 타일 아틀라스 (5x4, 128x128) 매핑 및 챕터별 색보정
const TILE_NAMES = [
  'wall', 'wall2', 'accent', 'door', 'floor',
  'floor2', 'ceil', 'light', 'crate', 'flesh',
  'comp', 'server', 'exit', 'ice', 'pillar',
  'vent', 'lift', 'bench', 'rock', 'acid'
];
const THEME_TINT = [
  { col: 'rgba(120,150,170,0.16)', mode: 'color' },
  { col: 'rgba(90,170,80,0.22)', mode: 'color' },
  { col: 'rgba(90,185,245,0.26)', mode: 'color' },
  { col: 'rgba(110,90,175,0.24)', mode: 'color' },
  { col: 'rgba(190,65,45,0.28)', mode: 'color' }
];
const NO_TINT = { exit: 1, ice: 1, acid: 1, flesh: 1, comp: 1, server: 1 };

function sliceTile(atlas, idx, theme, name, extraFn) {
  const S = 128;
  const col = idx % 5, row = Math.floor(idx / 5);
  return mk((g) => {
    g.imageSmoothingEnabled = false;
    g.drawImage(atlas, col * S, row * S, S, S, 0, 0, S, S);
    if (!NO_TINT[name]) {
      const t = THEME_TINT[theme];
      g.save(); g.globalCompositeOperation = t.mode; g.fillStyle = t.col; g.fillRect(0, 0, S, S); g.restore();
    }
    if (extraFn) extraFn(g, S, S);
  }, S, S);
}

// 텍스처 묶음 만들기: 이름 → canvas
function buildTheme(theme, images) {
  const p = PAL[theme];
  const out = {};
  if (images && images.tiles) {
    const atlas = images.tiles;
    TILE_NAMES.forEach((n, idx) => { out[n] = sliceTile(atlas, idx, theme, n); });
    // 챕터별 특수 변형 타일
    out.trim = sliceTile(atlas, 2, theme, 'trim');
    out.beam = sliceTile(atlas, 14, theme, 'beam');
    out.secret = sliceTile(atlas, 0, theme, 'secret', (g, S) => {
      g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(S / 2 - 2, 0, 4, S - 20);
    });
    out.snow = sliceTile(atlas, 13, theme, 'snow', (g, S) => {
      g.fillStyle = 'rgba(235,246,255,0.58)'; g.fillRect(0, 0, S, S);
      const r = rng(201);
      for (let k = 0; k < 70; k++) { g.fillStyle = k % 2 ? 'rgba(255,255,255,0.65)' : 'rgba(155,190,215,0.35)'; g.fillRect(Math.floor(r() * 64) * 2, Math.floor(r() * 64) * 2, 4, 2); }
    });
    // 보안 잠금 문 (도트 문 타일 위에 픽셀 보안 프레임 + 카드 리더기)
    const lockDoor = (keyCol) => sliceTile(atlas, 3, theme, 'door', (g, S) => {
      g.fillStyle = '#0c0e10';
      g.fillRect(0, 0, 10, S); g.fillRect(S - 10, 0, 10, S); g.fillRect(0, 0, S, 8);
      g.fillStyle = keyCol;
      g.fillRect(2, 2, 6, S - 4); g.fillRect(S - 8, 2, 6, S - 4); g.fillRect(2, 2, S - 4, 4);
      g.fillStyle = 'rgba(255,255,255,0.55)';
      g.fillRect(2, 2, 2, S - 4); g.fillRect(S - 8, 2, 2, S - 4);
      // 중앙 카드 리더기
      g.fillStyle = '#0a0c0e'; g.fillRect(50, 72, 28, 22);
      g.fillStyle = '#2a3038'; g.fillRect(52, 74, 24, 18);
      g.fillStyle = keyCol; g.fillRect(56, 78, 16, 6);
      g.fillStyle = '#ffffff'; g.fillRect(58, 80, 4, 2);
      g.fillStyle = '#111'; g.fillRect(56, 87, 16, 2);
    });
    out.lockB = lockDoor('#3a7cff');
    out.lockY = lockDoor('#ffd21a');
    out.lockR = lockDoor('#ff3030');
    out.bossdoor = lockDoor('#c840ff');
    // 스위치 벽 (도트 벽 타일 + 픽셀 제어 레버)
    const makeSwitch = (on) => sliceTile(atlas, 0, theme, 'wall', (g, S) => {
      g.fillStyle = '#0a0c0e'; g.fillRect(36, 24, 56, 68);
      bevel(g, 40, 28, 48, 60, '#2a3036', '#525c66', '#121518');
      g.fillStyle = '#0a0c0e'; g.fillRect(52, 34, 24, 10);
      g.fillStyle = on ? '#38ff6a' : '#ff3030'; g.fillRect(54, 36, 20, 6);
      g.fillStyle = '#ffffff'; g.fillRect(56, 36, 6, 2);
      g.fillStyle = '#141618'; g.fillRect(56, 48, 16, 34);
      g.fillStyle = '#7a848e'; g.fillRect(60, on ? 50 : 62, 8, 20);
      bevel(g, 52, on ? 46 : 74, 24, 10, on ? '#38d060' : '#d03838', '#ffffff', '#1a1a1a');
    });
    out.swoff = makeSwitch(false);
    out.swon = makeSwitch(true);
    // 챕터별 산성액 색조
    if (theme >= 2) {
      out.acid = sliceTile(atlas, 19, theme, 'acid', (g, S) => {
        g.save(); g.globalCompositeOperation = 'hue';
        g.fillStyle = theme === 2 ? '#20f0e0' : theme === 3 ? '#ff7a20' : '#ff2a20';
        g.fillRect(0, 0, S, S); g.restore();
      });
    }
    out.sky = sky(theme);
    return out;
  }
  const names = ['wall', 'wall2', 'accent', 'trim', 'floor', 'floor2', 'ceil', 'light', 'crate', 'flesh', 'comp', 'server', 'exit', 'ice', 'pillar', 'lift', 'bench', 'vent', 'rock', 'snow', 'beam', 'secret'];
  for (const n of names) out[n] = mk((g, w, h) => DRAW[n](g, w, h, p, theme));
  out.door = mk((g, w, h) => DRAW.door(g, w, h, p, theme, null));
  out.lockB = mk((g, w, h) => DRAW.door(g, w, h, p, theme, '#3a6cff'));
  out.lockY = mk((g, w, h) => DRAW.door(g, w, h, p, theme, '#ffd21a'));
  out.lockR = mk((g, w, h) => DRAW.door(g, w, h, p, theme, '#ff2a2a'));
  out.bossdoor = mk((g, w, h) => DRAW.door(g, w, h, p, theme, '#c040ff'));
  out.swoff = mk((g, w, h) => DRAW.swoff(g, w, h, p, theme, false));
  out.swon = mk((g, w, h) => DRAW.swoff(g, w, h, p, theme, true));
  out.acid = mk((g, w, h) => DRAW.acid(g, w, h, p, theme, 0));
  out.sky = sky(theme);
  return out;
}

window.MF_TEX = { buildTheme, PAL, mk, rng, shade, hex, rgb, bevel, hazard, grain, blood };
})();
