/* 바이오트로 카드 그림 — 선 도트 화풍 (64×88)
   작은 격자에 깔끔한 원·캡슐로 형태를 잡고, 눈·무늬는 한 칸씩 찍은 뒤
   잉크 선 + 옅은 색으로 바꿔 그린다. */
const BTA = (() => {
  'use strict';
  const W = 64, H = 88;
  /* ---------- 색 ---------- */
  const h2r = h => { if (Array.isArray(h)) return h; const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const lum = c => c[0] * .3 + c[1] * .59 + c[2] * .11;
  const mix = (a, b, t) => [0, 1, 2].map(i => Math.round(a[i] + (b[i] - a[i]) * t));
  const DARK = [22, 16, 34], WHITE = [255, 255, 255];
  const PAPER = h2r('#f6efdc');
  const inkOf = c => { c = h2r(c); let t = .45; let k = mix(c, DARK, t); while (lum(k) > 72 && t < .9) { t += .05; k = mix(c, DARK, t); } return k; };
  const COL = { red: '#e04a50', blue: '#4a86e0', green: '#4ab45a', orange: '#f08a3a', purple: '#9a6ae0', teal: '#2fb0b8', pink: '#e86aa8', yellow: '#e8b828', brown: '#b07848', grey: '#8a8aa0', navy: '#4a5ab0', lime: '#8ac83a', cyan: '#3ac0e0', gold: '#e0a820', violet: '#b45ad0', mint: '#3ac89a' };
  const colOf = c => h2r(COL[c] || c);
  /* 고정 색 (대문자 = 밝은 면, 소문자 = 그늘) */
  const FIX = { k: null, w: '#ffffff', R: '#f0505a', r: '#b83040', P: '#f6a6c8', p: '#d070a0', O: '#ff9450', o: '#c8602a', Y: '#ffd84a', y: '#c89a20', G: '#72d062', g: '#3a9a3a', U: '#64a2f0', u: '#3a6ac0', V: '#b090ee', v: '#7a5ac8', T: '#5cc8d8', t: '#3698b0', N: '#c88c5c', n: '#8a5a3a', K: '#c4c4d4', q: '#8a8aa2', C: '#fff2d2', c: '#e8d0a0', E: '#ffd8b8', e: '#e8a888', X: '#6a6a80' };

  /* ---------- 격자 그리기 도구 ---------- */
  const grid = (w, h) => Array.from({ length: h || w }, () => Array((w)).fill('.'));
  const gw = g => g[0].length, gh = g => g.length;
  const inb = (g, x, y) => x >= 0 && y >= 0 && x < gw(g) && y < gh(g);
  function ell(g, cx, cy, rx, ry, c, only) { for (let y = 0; y < gh(g); y++) for (let x = 0; x < gw(g); x++) { const u = (x + .5 - cx) / rx, v = (y + .5 - cy) / ry; if (u * u + v * v <= 1 && (!only || only.includes(g[y][x]))) g[y][x] = c; } }
  const circ = (g, cx, cy, r, c, only) => ell(g, cx, cy, r, r, c, only);
  function ring(g, cx, cy, r, c, th) { th = th || 1; for (let y = 0; y < gh(g); y++) for (let x = 0; x < gw(g); x++) { const d = Math.hypot(x + .5 - cx, y + .5 - cy); if (d <= r && d > r - th) g[y][x] = c; } }
  function cap(g, ax, ay, bx, by, r0, r1, c, only) { if (r1 == null) r1 = r0; const vx = bx - ax, vy = by - ay, l2 = vx * vx + vy * vy || 1; for (let y = 0; y < gh(g); y++) for (let x = 0; x < gw(g); x++) { const px = x + .5, py = y + .5; let t = ((px - ax) * vx + (py - ay) * vy) / l2; t = Math.max(0, Math.min(1, t)); const d = Math.hypot(px - ax - vx * t, py - ay - vy * t); if (d <= r0 + (r1 - r0) * t && (!only || only.includes(g[y][x]))) g[y][x] = c; } }
  function rect(g, x0, y0, w, h, c) { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (inb(g, x, y)) g[y][x] = c; }
  function poly(g, pts, c) { for (let y = 0; y < gh(g); y++) for (let x = 0; x < gw(g); x++) { const px = x + .5, py = y + .5; let ins = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) ins = !ins; } if (ins) g[y][x] = c; } }
  function line(g, x0, y0, x1, y1, c) { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let i = 0; i <= n; i++) { const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n); if (inb(g, x, y)) g[y][x] = c; } }
  function put(g, x, y, rows) { rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== ' ' && inb(g, x + i, y + j)) g[y + j][x + i] = ch === '_' ? '.' : ch; })); }
  function dots(g, list, c) { list.forEach(([x, y]) => { if (inb(g, x, y)) g[y][x] = c; }); }
  function clean(g, c) { for (let it = 0; it < 2; it++) for (let y = 0; y < gh(g); y++) for (let x = 0; x < gw(g); x++) { const f = (xx, yy) => inb(g, xx, yy) && g[yy][xx] === c; const n = f(x - 1, y) + f(x + 1, y) + f(x, y - 1) + f(x, y + 1); if (g[y][x] === c && n <= 1) g[y][x] = '.'; else if (g[y][x] === '.' && n >= 3) g[y][x] = c; } }
  function outline(g, oc) { oc = oc || 'k'; const s = g.map(r => r.slice()); for (let y = 0; y < gh(g); y++) for (let x = 0; x < gw(g); x++) { if (s[y][x] !== '.') continue; if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => inb(g, x + i, y + j) && s[y + j][x + i] !== '.' && s[y + j][x + i] !== oc)) g[y][x] = oc; } }
  /* 한 색 영역의 오른쪽 아래 가장자리에 그늘 한 겹 */
  function shade(g, c, sc, d) { d = d || 1; const s = g.map(r => r.slice()); for (let y = 0; y < gh(g); y++) for (let x = 0; x < gw(g); x++) if (s[y][x] === c) { let edge = false; for (let k = 1; k <= d; k++) { const a = inb(g, x + k, y + k) ? s[y + k][x + k] : '.', b = inb(g, x + k, y) ? s[y][x + k] : '.', e = inb(g, x, y + k) ? s[y + k][x] : '.'; if (a !== c || (b !== c && e !== c)) edge = true; } if (edge) g[y][x] = sc; } }
  function flipX(g) { return g.map(r => r.slice().reverse()); }
  function swap(g, a, b) { for (const r of g) for (let i = 0; i < r.length; i++) if (r[i] === a) r[i] = b; }
  /* 얼굴: 눈(큰/작은)·입 */
  function face(g, cx, cy, kind, sz) {
    sz = sz || 'b'; const big = sz === 'b';
    const L = cx - (big ? 6 : 3), R = cx + (big ? 2 : 1);
    if (kind === 'sleep') { put(g, L, cy + 1, big ? ['kkkk'] : ['kk']); put(g, R, cy + 1, big ? ['kkkk'] : ['kk']); }
    else if (kind === 'cool') { put(g, L - 1, cy, big ? ['kkkkkkkkkkkk', 'kkwkk kkwkk', ' kkk   kkk'] : ['kkkkkkk', ' kk kk']); }
    else if (kind === 'angry') { if (big) { put(g, L, cy - 1, ['k      k', ' k    k']); put(g, L, cy + 1, ['kkk', 'kwk', 'kkk']); put(g, R + 1, cy + 1, ['kkk', 'kwk', 'kkk']); } else { put(g, L, cy, ['k  k', 'kk kk']); } }
    else if (kind === 'wink') { if (big) { put(g, L, cy, [' kkk', 'kwwwk', 'kwkkk', 'kkkkk', ' kkk']); put(g, R + 1, cy + 2, ['kkkk']); } else { put(g, L, cy, ['kk', 'kk']); put(g, R, cy + 1, ['kk']); } }
    else if (kind === 'dot') { put(g, L + 1, cy, ['kk', 'kk']); put(g, R + 1, cy, ['kk', 'kk']); }
    else if (big) { put(g, L, cy, [' kkk    kkk', 'kwwwk  kwwwk', 'kwkkk  kwkkk', 'kkkkk  kkkkk', ' kkk    kkk']); }
    else { put(g, L, cy, ['kw  kw', 'kk  kk']); }
  }
  function mouth(g, cx, cy, kind) {
    if (kind === 'grin') put(g, cx - 3, cy, ['k     k', ' kkkkk ', ' kRRwk ', '  kkk  ']);
    else if (kind === 'o') put(g, cx - 1, cy, [' k ', 'kRk', ' k ']);
    else if (kind === 'flat') put(g, cx - 2, cy, ['kkkk']);
    else if (kind === 'sad') put(g, cx - 2, cy, [' kk ', 'k  k']);
    else if (kind === 'fang') put(g, cx - 3, cy, ['kkkkkkk', ' w   w ']);
    else if (kind === 'chomp') put(g, cx - 4, cy, ['kkkkkkkkk', 'kRRRRRRRk', 'kwRRRRRwk', ' kkkkkkk ']);
    else put(g, cx - 2, cy, ['k   k', ' kkk ']);
  }
  const cheeks = (g, x1, x2, y) => { put(g, x1, y, ['PP']); put(g, x2, y, ['PP']); };

  /* ---------- 작은 글꼴 (글자 4×5, 숫자 3×5) ---------- */
  const F5 = {
    A: '0110100111111001 1001', B: '1110100111101001 1110', C: '0111100010001000 0111', D: '1110100110011001 1110', E: '1111100011101000 1111', F: '1111100011101000 1000', G: '0111100010111001 0111', H: '1001100111111001 1001', I: '111010010010 111', J: '0011000100011001 0110', K: '1001101011001010 1001', L: '1000100010001000 1111', M: '1001111111011001 1001', N: '1001110110111001 1001', O: '0110100110011001 0110', P: '1110100111101000 1000', Q: '0110100110011010 0101', R: '1110100111101010 1001', S: '0111100001100001 1110', T: '111010010010 010', U: '1001100110011001 0110', V: '1001100110010110 0110', W: '1001100110111111 1001', X: '1001100101101001 1001', Y: '101101010010 010', Z: '1111001001001000 1111',
    0: '111101101101 111', 1: '010110010010 111', 2: '111001111100 111', 3: '111001011001 111', 4: '101101111001 001', 5: '111100111001 111', 6: '111100111101 111', 7: '111001010010 010', 8: '111101111101 111', 9: '111101111001 111', '+': '000010111010 000', 'x': '000101010101 000', '$': '010111110011 111', '?': '111001011000 010', '!': '010010010000 010', '-': '000000111000 000', '%': '101001010100 101', '.': '00001'
  };
  const glyph = ch => { const s = F5[ch]; if (!s) return null; const flat = s.replace(/ /g, ''); const w = flat.length / 5; const rows = []; for (let j = 0; j < 5; j++) rows.push(flat.slice(j * w, j * w + w)); return rows; };
  const textW = (str, sc) => { sc = sc || 1; let w = 0; for (const ch of str) { const g = glyph(ch); w += ((g ? g[0].length : 2) + 1) * sc; } return w - sc; };

  /* ---------- 캔버스(픽셀 버퍼) ---------- */
  function surface(paper, opt) {
    opt = opt || {};
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d'), im = ctx.createImageData(W, H), D = im.data;
    const inCard = (x, y) => { const R = 4, dx = Math.min(x, W - 1 - x), dy = Math.min(y, H - 1 - y); return !(dx < R && dy < R && Math.hypot(R - dx - .5, R - dy - .5) > R); };
    const S = {
      W, H, cv, D,
      set(x, y, c) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= H || !inCard(x, y)) return; const i = (y * W + x) * 4; D[i] = c[0]; D[i + 1] = c[1]; D[i + 2] = c[2]; D[i + 3] = 255; },
      get(x, y) { const i = (y * W + x) * 4; return [D[i], D[i + 1], D[i + 2]]; },
      blend(x, y, c, t) { if (x < 0 || y < 0 || x >= W || y >= H || !inCard(x, y)) return; S.set(x, y, mix(S.get(x, y), c, t)); },
      done() { ctx.putImageData(im, 0, 0); return cv; },
      text(str, x, y, c, sc, flip) { sc = sc || 1; let xx = x; for (const ch of str) { const gl = glyph(ch); if (!gl) { xx += 3 * sc; continue; } const w = gl[0].length; for (let j = 0; j < 5; j++) for (let i = 0; i < w; i++) if (gl[j][i] === '1') for (let a = 0; a < sc; a++) for (let b = 0; b < sc; b++) { const px = xx + i * sc + a, py = y + j * sc + b; flip ? S.set(W - 1 - px, H - 1 - py, c) : S.set(px, py, c); } xx += (w + 1) * sc; } },
      /* 격자 그림을 선 도트로 찍기: 잉크 선 + 옅은 면 */
      sprite(g, pal, ox, oy, sc, ink, o) {
        o = o || {}; const pale = o.pale == null ? .6 : o.pale, pap = o.paper || paper, flip = o.flip;
        const pc = ch => ch === 'k' ? ink : ch === 'A' ? pal.A : ch === 'a' ? pal.a : ch === 'L' ? pal.L : ch === 'B' ? pal.B : ch === 'b' ? pal.b : h2r(FIX[ch] || '#ff00ff');
        const lumC = {}; const L = ch => lumC[ch] || (lumC[ch] = lum(pc(ch)));
        for (let y = 0; y < gh(g); y++) for (let x = 0; x < gw(g); x++) {
          const ch = g[y][x]; if (ch === '.') continue; let c = pc(ch);
          if (ch === 'k') c = ink;
          else if (ch === 'w') c = WHITE;
          else {
            const edge = [[1, 0], [0, 1], [-1, 0], [0, -1]].some(([i, j]) => { const xx = x + i, yy = y + j; if (!inb(g, xx, yy)) return false; const q = g[yy][xx]; return q !== '.' && q !== 'k' && q !== ch && q !== 'w' && L(q) + 22 < L(ch); });
            c = edge ? mix(c, ink, .5) : mix(c, pap, pale);
          }
          for (let a = 0; a < sc; a++) for (let b = 0; b < sc; b++) { const px = ox + x * sc + a, py = oy + (flip ? gh(g) - 1 - y : y) * sc + b; S.set(px, py, c); }
        }
      }
    };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let c = paper; if (!opt.noLines && y % 4 === 0) c = mix(c, [200, 178, 150], .13); S.set(x, y, c); }
    return S;
  }
  const palOf = c => { c = h2r(c); return { A: c, a: mix(c, DARK, .32), L: mix(c, WHITE, .55), B: c, b: mix(c, DARK, .32) }; };

  /* =========================================================
     모티프 (32×32). A·a·L = 카드 색, 나머지는 고정 색
     ========================================================= */
  const M = {};
  /* 세포 · 소기관 */
  M.cell = g => { ell(g, 16, 16.5, 14.5, 14, 'A'); clean(g, 'A'); shade(g, 'A', 'a', 2); ell(g, 16, 16.5, 12, 11.5, 'C'); shade(g, 'C', 'c', 1);
    circ(g, 13.5, 15, 5.6, 'V'); shade(g, 'V', 'v', 1); circ(g, 14.5, 16, 2.1, 'v');
    cap(g, 19.5, 22.5, 24.5, 19.5, 2.3, 2.3, 'O'); shade(g, 'O', 'o', 1); put(g, 20, 20, [' o o', 'o o ']);
    put(g, 19, 8, ['P P  P', ' P PP ', '      ', '  P  P', '   PP ']); put(g, 6, 22, ['PP', '  P', '   PP']);
    put(g, 8, 9, ['YY', 'YY']); put(g, 23, 13, ['GG', 'GG']); put(g, 11, 24, ['YY']); put(g, 11, 12, ['ww', 'w ']); outline(g); };
  M.nucleus = g => { circ(g, 16, 16, 13.5, 'A'); shade(g, 'A', 'a', 2); circ(g, 16, 16, 10.5, 'L');
    for (let a = 0; a < 14; a++) { const t = a / 14 * 6.283; dots(g, [[Math.round(16 + Math.cos(t) * 12.2), Math.round(16 + Math.sin(t) * 12.2)]], 'w'); }
    circ(g, 17, 17, 4.5, 'a'); circ(g, 17, 17, 2.5, 'A'); put(g, 8, 9, ['a a', ' a  a', 'a']); put(g, 21, 22, ['a a', '  a']); put(g, 10, 20, ['aa', ' a']); put(g, 9, 8, ['ww', 'w']); outline(g); };
  M.mito = g => { ell(g, 16, 16, 14, 8.5, 'A'); shade(g, 'A', 'a', 2); ell(g, 16, 16, 11.5, 6, 'L');
    for (let x = 7; x <= 25; x += 4) { line(g, x, 11, x + 1, 16, 'A'); line(g, x + 1, 16, x, 21, 'A'); }
    line(g, 6, 16, 26, 16, 'a'); put(g, 7, 10, ['www', 'w']); outline(g); };
  M.chloro = g => { ell(g, 16, 16, 14, 9.5, 'A'); shade(g, 'A', 'a', 2); ell(g, 16, 16, 12, 7.5, 'L');
    for (const x of [8, 13, 18, 23]) { for (let y = 12; y <= 19; y += 2) rect(g, x - 2, y, 4, 1, y % 4 ? 'a' : 'A'); }
    line(g, 6, 16, 26, 16, 'a'); put(g, 7, 10, ['ww', 'w']); outline(g); };
  M.ribo = g => { ell(g, 16, 12, 9, 6.5, 'A'); shade(g, 'A', 'a', 1); ell(g, 16, 21, 6.5, 4.5, 'L'); shade(g, 'L', 'A', 1);
    for (let x = 1; x < 31; x++) { const y = 26 + Math.round(Math.sin(x * .6)); g[y][x] = 'O'; if (x % 3 === 0) g[y - 1][x] = 'o'; }
    put(g, 11, 9, ['ww', 'w']); outline(g); };
  M.lyso = g => { circ(g, 16, 16, 12, 'A'); shade(g, 'A', 'a', 2); circ(g, 16, 16, 9.5, 'L');
    dots(g, [[12, 12], [19, 11], [14, 19], [20, 18], [17, 15], [11, 16], [21, 14], [16, 22]], 'a'); put(g, 9, 9, ['ww', 'w']);
    put(g, 26, 4, [' k', 'kAk', ' k']); put(g, 3, 24, [' A', 'AaA', ' A']); outline(g); };
  M.golgi = g => { for (let i = 0; i < 5; i++) { const y = 8 + i * 4; for (let x = 5 + i; x <= 27 - i; x++) { const yy = y + Math.round(Math.pow((x - 16) / 11, 2) * -4) + 3; rect(g, x, yy, 1, 2, i % 2 ? 'a' : 'A'); } }
    circ(g, 4, 9, 2, 'L'); circ(g, 28, 11, 2, 'L'); circ(g, 27, 26, 2.2, 'L'); circ(g, 6, 26, 1.6, 'L'); outline(g); };
  M.er = g => { for (let i = 0; i < 4; i++) for (let x = 3; x < 29; x++) { const y = 7 + i * 6 + Math.round(Math.sin(x * .45 + i) * 2); rect(g, x, y, 1, 3, i % 2 ? 'a' : 'A'); if (x % 4 === 0) g[y - 1 < 0 ? 0 : y - 1][x] = 'X'; } outline(g); };
  M.vacuole = g => { ell(g, 16, 16, 14, 13, 'A'); shade(g, 'A', 'a', 1); ell(g, 16, 16.5, 12, 11, 'L'); put(g, 8, 8, [' www', 'ww', 'w']);
    dots(g, [[20, 20], [12, 22], [22, 12]], 'w'); circ(g, 19, 19, 2.5, 'C'); outline(g); };
  M.centri = g => { const cyl = (x, y, w, h) => { rect(g, x, y, w, h, 'A'); for (let i = x + 1; i < x + w; i += 2) rect(g, i, y, 1, h, 'a'); };
    cyl(5, 9, 13, 8); for (let y = 6; y < 28; y++) rect(g, 18, y, 8, 1, y % 2 ? 'A' : 'a'); ell(g, 22, 6, 4, 1.5, 'L'); outline(g); };
  M.perox = g => { circ(g, 16, 16, 12, 'A'); shade(g, 'A', 'a', 2); circ(g, 16, 16, 9, 'L'); poly(g, [[10, 13], [22, 13], [24, 19], [8, 19]], 'Y'); shade(g, 'Y', 'y', 1);
    put(g, 10, 9, ['ww', 'w']); outline(g); };
  M.cytosk = g => { const L = [[3, 5, 28, 27], [4, 26, 27, 4], [16, 2, 16, 30], [2, 14, 30, 18]]; for (const [a, b, c, d] of L) { cap(g, a, b, c, d, 1.3, 1.3, 'A'); }
    for (const [a, b, c, d] of L) line(g, a, b, c, d, 'a'); circ(g, 16, 16, 3.5, 'L'); outline(g); };
  M.endo = g => { circ(g, 15, 17, 11, 'A'); shade(g, 'A', 'a', 2); circ(g, 15, 17, 8.5, 'L'); circ(g, 12, 15, 2.5, 'A'); circ(g, 18, 19, 3, 'A'); circ(g, 17, 12, 1.6, 'A');
    circ(g, 27, 6, 3, 'A'); circ(g, 27, 6, 1.5, 'L'); circ(g, 4, 28, 2, 'A'); outline(g); };
  M.nucleolus = M.nucleus;
  /* 생물 캐릭터 */
  M.blob = (g, o) => { o = o || {}; ell(g, 16, 18, 12.5, 11, 'A'); ell(g, 7, 26, 4, 3, 'A'); ell(g, 25, 26.5, 4, 3, 'A'); clean(g, 'A'); shade(g, 'A', 'a', 2);
    face(g, 16, 14, o.eye || 'big'); mouth(g, 16, 20, o.mouth || 'smile'); if (o.cheek !== false) cheeks(g, 7, 23, 19); put(g, 8, 9, ['ww', 'w']); };
  M.mac = g => { ell(g, 16, 17, 10, 9, 'A'); ell(g, 7, 9, 4, 3.6, 'A'); ell(g, 25.5, 9.5, 3.6, 3.4, 'A'); ell(g, 8, 26, 4.2, 3.6, 'A'); ell(g, 24.5, 26.5, 4.4, 3.8, 'A'); ell(g, 3.5, 17, 2.6, 2.4, 'A'); ell(g, 28.5, 18, 2.4, 2.2, 'A');
    clean(g, 'A'); shade(g, 'A', 'a', 2); ell(g, 22, 22.5, 3.2, 2.8, 'L'); put(g, 20, 22, [' GGg', 'GGg ']);
    face(g, 16, 11); mouth(g, 16, 18, 'grin'); cheeks(g, 8, 22, 16); put(g, 27, 1, [' GGg', 'GGGg', ' Gg ']); outline(g); };
  M.smile = g => { M.blob(g, { mouth: 'grin' }); outline(g); };
  M.sleep = g => { M.blob(g, { eye: 'sleep', mouth: 'o' }); put(g, 22, 1, ['kkkk', '  k', ' k', 'kkkk']); put(g, 27, 6, ['kkk', ' k', 'kkk']); outline(g); };
  M.angry = g => { M.blob(g, { eye: 'angry', mouth: 'fang', cheek: false }); outline(g); };
  M.chomp = g => { ell(g, 16, 17, 14, 12.5, 'A'); clean(g, 'A'); shade(g, 'A', 'a', 2); face(g, 16, 9, 'big'); mouth(g, 16, 17, 'chomp'); put(g, 8, 6, ['ww', 'w']); outline(g); };
  M.mini = g => { ell(g, 16, 20, 7, 6, 'A'); shade(g, 'A', 'a', 1); face(g, 16, 18, 'n', 's'); put(g, 15, 22, ['kk']); put(g, 11, 16, ['w']);
    circ(g, 25, 8, 2, 'L'); circ(g, 6, 9, 1.5, 'L'); circ(g, 27, 26, 1.2, 'L'); outline(g); };
  M.duo = g => { ell(g, 10, 18, 8, 7.5, 'A'); shade(g, 'A', 'a', 1); ell(g, 23, 19, 7.5, 7, 'L'); shade(g, 'L', 'A', 1); face(g, 10, 15, 'n', 's'); face(g, 23, 16, 'n', 's'); mouth(g, 10, 19); mouth(g, 23, 20);
    put(g, 14, 3, [' RR RR', 'RRRRRRR', ' RRRRR', '  RRR', '   R']); outline(g); };
  M.squad = g => { for (const [x, y, c] of [[8, 20, 'L'], [24, 20, 'L'], [16, 15, 'A']]) { ell(g, x, y, 6.5, 6, c); outline(g); }
    face(g, 8, 18, 'n', 's'); face(g, 24, 18, 'n', 's'); face(g, 16, 13, 'n', 's'); mouth(g, 16, 17); outline(g); };
  M.swarm = g => { const P = [[6, 7], [15, 5], [24, 8], [9, 15], [19, 14], [27, 17], [5, 24], [14, 23], [23, 25]]; P.forEach(([x, y], i) => { ell(g, x, y, 3.4, 3, i % 2 ? 'A' : 'L'); }); outline(g); P.forEach(([x, y]) => dots(g, [[x - 1, y], [x + 1, y]], 'k')); };
  M.colony = g => { const P = [[10, 10], [21, 10], [16, 18], [8, 22], [24, 22], [16, 27]]; P.forEach(([x, y]) => { circ(g, x, y, 5.2, 'A'); }); outline(g); P.forEach(([x, y]) => { circ(g, x, y, 4, 'A'); circ(g, x - .5, y - .5, 1.6, 'a'); }); outline(g); };
  M.multi = g => { ell(g, 16, 16, 14, 12, 'A'); clean(g, 'A'); const s = g.map(r => r.slice()); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) if (s[y][x] === 'A' && ((x % 7 === 0) || (y % 6 === 0))) g[y][x] = 'a';
    for (let y = 3; y < 30; y += 6) for (let x = 3; x < 30; x += 7) if (s[y][x] === 'A' && s[y + 1] && s[y + 1][x + 1] === 'A') g[y + 2] && (g[y + 2][x + 3] = 'L'); outline(g); };
  M.scholar = g => { M.blob(g, {}); rect(g, 5, 2, 22, 3, 'X'); poly(g, [[8, 5], [24, 5], [22, 8], [10, 8]], 'X'); line(g, 26, 4, 28, 10, 'Y'); put(g, 27, 10, ['YY']);
    put(g, 9, 13, ['kkkkk  kkkkk', 'k   kkkk   k', 'k   k  k   k', 'kkkkk  kkkkk']); outline(g); };
  M.thief = g => { M.blob(g, { eye: 'dot' }); rect(g, 4, 12, 24, 5, 'X'); dots(g, [[10, 14], [11, 14], [21, 14], [22, 14]], 'w'); outline(g); };
  M.pirate = g => { M.blob(g, { mouth: 'grin' }); poly(g, [[3, 9], [29, 9], [24, 2], [8, 2]], 'X'); put(g, 14, 4, [' ww', 'wkw', ' w']); rect(g, 17, 13, 6, 4, 'k'); line(g, 4, 11, 22, 13, 'k'); outline(g); };
  M.king = g => { M.blob(g, {}); poly(g, [[6, 10], [26, 10], [27, 2], [22, 6], [16, 1], [10, 6], [5, 2]], 'Y'); shade(g, 'Y', 'y', 1); dots(g, [[16, 7]], 'R'); dots(g, [[10, 8], [22, 8]], 'U'); outline(g); };
  M.hobo = g => { M.blob(g, {}); line(g, 22, 22, 30, 4, 'n'); line(g, 23, 22, 31, 4, 'N'); circ(g, 28, 5, 3.6, 'R'); dots(g, [[27, 4], [29, 6]], 'w'); outline(g); };
  M.eye3 = g => { M.blob(g, { eye: 'n' }); put(g, 13, 7, [' kkkk', 'kwVVwk', 'kVkkVk', ' kkkk']); face(g, 16, 13, 'n', 's'); outline(g); };
  M.ghost = g => { ell(g, 16, 13, 11, 10.5, 'L'); rect(g, 5, 13, 22, 11, 'L'); for (let x = 5; x < 27; x++) { const y = 24 + (Math.floor((x - 5) / 4) % 2 ? 2 : 0); for (let yy = 24; yy < y + 1; yy++) g[yy][x] = 'L'; }
    shade(g, 'L', 'A', 1); face(g, 16, 10, 'big'); mouth(g, 16, 17, 'o'); put(g, 24, 2, ['w', ' w']); outline(g); };
  M.ghostcell = g => { for (let a = 0; a < 40; a++) { if (a % 2) continue; const t = a / 40 * 6.283; const x = Math.round(16 + Math.cos(t) * 13), y = Math.round(16 + Math.sin(t) * 12); rect(g, x, y, 2, 1, 'k'); }
    face(g, 16, 14, 'n', 's'); mouth(g, 16, 18, 'o'); put(g, 7, 8, ['ww']); };
  M.empty = g => { for (let i = 0; i < 26; i += 3) { rect(g, 3 + i, 3, 2, 1, 'k'); rect(g, 3 + i, 28, 2, 1, 'k'); rect(g, 3, 3 + i, 1, 2, 'k'); rect(g, 28, 3 + i, 1, 2, 'k'); } put(g, 13, 11, [' kkk', 'k   k', '    k', '  kk', '  k', '', '  k']); };
  M.walk = g => { M.blob(g, {}); for (const [x, y] of [[7, 29], [25, 29]]) { rect(g, x - 2, y, 5, 2, 'X'); } put(g, 27, 13, ['k', ' k', 'k']); put(g, 29, 15, ['k', ' k', 'k']); outline(g); };
  M.blobcrown = M.king;

  /* 미생물 · 바이러스 */
  M.phage = g => { poly(g, [[16, 2], [24, 6.5], [24, 15.5], [16, 20], [8, 15.5], [8, 6.5]], 'A'); poly(g, [[16, 2], [24, 6.5], [16, 11], [8, 6.5]], 'L'); line(g, 16, 11, 16, 20, 'a'); line(g, 16, 11, 24, 15, 'a');
    rect(g, 14, 20, 4, 6, 'K'); for (let y = 21; y < 26; y += 2) rect(g, 14, y, 4, 1, 'q'); rect(g, 12, 26, 8, 2, 'q');
    line(g, 12, 27, 6, 31, 'k'); line(g, 19, 27, 25, 31, 'k'); line(g, 14, 28, 11, 31, 'k'); line(g, 17, 28, 20, 31, 'k'); outline(g); };
  M.virus = g => { for (let a = 0; a < 10; a++) { const t = a / 10 * 6.283 + .2; cap(g, 16 + Math.cos(t) * 9, 16 + Math.sin(t) * 9, 16 + Math.cos(t) * 13, 16 + Math.sin(t) * 13, .8, .8, 'a'); circ(g, 16 + Math.cos(t) * 13.3, 16 + Math.sin(t) * 13.3, 1.8, 'L'); }
    circ(g, 16, 16, 10, 'A'); shade(g, 'A', 'a', 2); dots(g, [[13, 12], [19, 14], [14, 19], [20, 20], [11, 16]], 'L'); put(g, 10, 10, ['ww', 'w']); outline(g); };
  M.virusface = g => { M.virus(g); face(g, 16, 13, 'n', 's'); mouth(g, 16, 17, 'grin'); };
  M.bact = (g, o) => { cap(g, 7, 13, 22, 19, 6, 6, 'A'); shade(g, 'A', 'a', 2); cap(g, 9, 13, 20, 18, 3, 3, 'L'); dots(g, [[11, 13], [16, 16], [19, 15]], 'a');
    for (let x = 27; x < 32; x++) { const y = 21 + Math.round(Math.sin(x)); g[y][x] = 'k'; } line(g, 25, 20, 27, 21, 'k'); line(g, 4, 9, 1, 7, 'k'); line(g, 7, 7, 6, 3, 'k'); line(g, 12, 7, 12, 3, 'k'); put(g, 8, 10, ['ww']); outline(g); };
  M.flag = g => { ell(g, 11, 14, 8.5, 6.5, 'A'); shade(g, 'A', 'a', 2); circ(g, 10, 13, 2.5, 'L'); for (let x = 19; x < 31; x++) { const y = 16 + Math.round(Math.sin(x * .7) * 3 + (x - 19) * .5); g[y][x] = 'k'; if (y + 1 < 32) g[y + 1][x] = 'a'; } put(g, 6, 10, ['ww']); outline(g); };
  M.para = g => { ell(g, 16, 16, 13, 7.5, 'A'); clean(g, 'A'); shade(g, 'A', 'a', 1); ell(g, 13, 15, 3, 2.5, 'L'); circ(g, 20, 17, 2, 'a'); line(g, 10, 19, 15, 20, 'a');
    for (let a = 0; a < 26; a++) { const t = a / 26 * 6.283, x = 16 + Math.cos(t) * 15, y = 16 + Math.sin(t) * 9.5; if (inb(g, Math.round(x), Math.round(y))) g[Math.round(y)][Math.round(x)] = 'k'; } outline(g); };
  M.cilia = g => { circ(g, 16, 16, 10, 'A'); shade(g, 'A', 'a', 2); circ(g, 15, 15, 4, 'L'); for (let a = 0; a < 20; a++) { const t = a / 20 * 6.283; line(g, 16 + Math.cos(t) * 11, 16 + Math.sin(t) * 11, 16 + Math.cos(t + .25) * 14.5, 16 + Math.sin(t + .25) * 14.5, 'k'); } outline(g); };
  M.archaea = g => { ell(g, 16, 16, 13, 9, 'A'); shade(g, 'A', 'a', 2); let a = 0, r = .5; for (let i = 0; i < 70; i++) { a += .3; r += .1; const x = Math.round(16 + Math.cos(a) * r * 1.3), y = Math.round(16 + Math.sin(a) * r * .9); if (inb(g, x, y) && g[y][x] !== '.') g[y][x] = 'a'; }
    line(g, 3, 14, 0, 10, 'k'); line(g, 29, 18, 31, 22, 'k'); outline(g); };
  M.cyano = g => { M.bact(g); circ(g, 26, 5, 3.5, 'Y'); for (let a = 0; a < 8; a++) { const t = a / 8 * 6.283; dots(g, [[Math.round(26 + Math.cos(t) * 5.5), Math.round(5 + Math.sin(t) * 5.5)]], 'y'); } outline(g); };
  M.budding = g => { circ(g, 13, 18, 10, 'A'); shade(g, 'A', 'a', 2); circ(g, 24, 8, 5.5, 'A'); shade(g, 'A', 'a', 1); circ(g, 12, 18, 3.5, 'L'); circ(g, 24, 8, 2, 'L'); circ(g, 28, 3, 2, 'L'); put(g, 7, 12, ['ww', 'w']); outline(g); };
  M.symb = g => { circ(g, 16, 16, 13, 'A'); shade(g, 'A', 'a', 2); circ(g, 16, 16, 10.5, 'C'); cap(g, 11, 13, 19, 17, 3, 3, 'G'); shade(g, 'G', 'g', 1); cap(g, 15, 22, 21, 21, 2.2, 2.2, 'O');
    face(g, 15, 14, 'dot'); outline(g); };
  M.tardi = g => { cap(g, 5, 15, 26, 15, 7.5, 7.5, 'A'); shade(g, 'A', 'a', 2); for (const x of [8, 13, 18, 23]) line(g, x, 9, x, 21, 'a');
    for (const x of [7, 13, 19, 25]) { rect(g, x - 1, 22, 3, 4, 'A'); put(g, x - 2, 26, ['k k k']); }
    put(g, 0, 12, ['  kk', ' kwk', 'k  k']); circ(g, 2, 17, 1.4, 'P'); outline(g); };
  M.prion = g => { const P = [[6, 26], [10, 8], [16, 22], [22, 6], [27, 24], [12, 16], [20, 14]]; for (let i = 0; i < P.length - 1; i++) cap(g, P[i][0], P[i][1], P[i + 1][0], P[i + 1][1], 2, 2, i % 2 ? 'A' : 'L'); outline(g); };
  M.tumor = g => { const P = [[16, 16, 8], [8, 10, 5], [24, 10, 5.5], [9, 23, 5], [23, 24, 5.5], [16, 6, 4], [16, 27, 3.6]]; P.forEach(([x, y, r]) => circ(g, x, y, r, 'A')); outline(g); P.forEach(([x, y, r]) => { circ(g, x, y, r - 1.4, 'A'); circ(g, x + .5, y + .5, r * .38, 'a'); }); outline(g); };
  M.apop = g => { const P = [[12, 12, 7], [22, 10, 4], [22, 22, 5], [10, 24, 3.5], [27, 17, 2.4], [4, 17, 2]]; P.forEach(([x, y, r]) => { circ(g, x, y, r, 'A'); }); outline(g); P.forEach(([x, y, r]) => circ(g, x - r * .2, y - r * .2, r * .4, 'L')); outline(g); };
  M.divide = g => { circ(g, 9.5, 16, 8, 'A'); circ(g, 22.5, 16, 8, 'A'); rect(g, 12, 13, 8, 6, 'A'); shade(g, 'A', 'a', 2); circ(g, 9, 15, 3, 'V'); circ(g, 22, 15, 3, 'V'); line(g, 16, 10, 16, 22, 'k'); put(g, 5, 11, ['ww']); outline(g); };
  M.meiosis = g => { for (const [x, y] of [[9, 9], [23, 9], [9, 23], [23, 23]]) { circ(g, x, y, 6.4, 'A'); } outline(g); for (const [x, y] of [[9, 9], [23, 9], [9, 23], [23, 23]]) { circ(g, x, y, 5, 'A'); circ(g, x, y, 2, 'V'); } outline(g); };
  M.stem = g => { circ(g, 16, 16, 13, 'K'); const cs = ['R', 'O', 'Y', 'G', 'U', 'V']; for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) if (g[y][x] === 'K') g[y][x] = cs[Math.floor((x + y) / 6) % 6]; circ(g, 16, 16, 6, 'C'); circ(g, 16, 16, 3, 'V'); put(g, 8, 8, ['ww', 'w']); outline(g); };
  M.secret = g => { circ(g, 13, 17, 11, 'A'); shade(g, 'A', 'a', 2); circ(g, 12, 18, 4, 'V'); for (const [x, y, r] of [[25, 8, 2.6], [28, 15, 2], [22, 3, 1.8], [29, 24, 1.6]]) { circ(g, x, y, r, 'Y'); } circ(g, 21, 12, 2.3, 'Y'); put(g, 7, 11, ['ww']); outline(g); };
  M.fat = g => { circ(g, 16, 16, 13.5, 'A'); shade(g, 'A', 'a', 1); circ(g, 15, 15, 11, 'Y'); shade(g, 'Y', 'y', 2); put(g, 9, 8, [' www', 'ww', 'w']); ell(g, 26, 20, 2.5, 3.5, 'V'); outline(g); };
  M.platelet = g => { ell(g, 16, 16, 12, 8, 'A'); clean(g, 'A'); for (const [x, y] of [[4, 10], [28, 12], [6, 24], [26, 24], [16, 6], [16, 27]]) cap(g, 16, 16, x, y, 2, 1, 'A'); shade(g, 'A', 'a', 1); dots(g, [[12, 14], [18, 13], [15, 18], [20, 17]], 'V'); outline(g); };
  M.rbc = g => { ell(g, 16, 16, 13.5, 12, 'A'); shade(g, 'A', 'a', 2); ell(g, 16, 16, 9, 7.5, 'a'); ell(g, 16, 16.5, 7, 5.5, 'L'); put(g, 8, 7, ['www', 'w']); outline(g); };
  M.rbcs = g => { for (const [x, y] of [[11, 10], [21, 15], [12, 23]]) { ell(g, x, y, 8.5, 6.5, 'A'); outline(g); ell(g, x, y, 4.5, 3, 'L'); } outline(g); };
  M.neuron = g => { circ(g, 12, 13, 6.5, 'A'); for (const [x, y] of [[2, 4], [3, 20], [14, 2], [21, 6]]) cap(g, 12, 13, x, y, 2, .8, 'A'); cap(g, 15, 17, 26, 27, 1.6, 1.6, 'A');
    for (const [x, y] of [[29, 25], [27, 30], [30, 29]]) cap(g, 26, 27, x, y, 1, 1, 'A'); shade(g, 'A', 'a', 1); circ(g, 12, 13, 2.6, 'L'); for (const t of [.35, .6, .85]) circ(g, 15 + 11 * t, 17 + 10 * t, 1.6, 'Y'); outline(g); };
  M.net = g => { const P = [[6, 6], [24, 5], [15, 15], [5, 25], [26, 24]]; for (const [a, b] of [[0, 2], [1, 2], [2, 3], [2, 4], [0, 1], [3, 4]]) line(g, P[a][0], P[a][1], P[b][0], P[b][1], 'a'); P.forEach(([x, y]) => circ(g, x, y, 3.6, 'A')); outline(g); P.forEach(([x, y]) => circ(g, x - .5, y - .5, 1.3, 'L')); };
  M.synapse = g => { ell(g, 9, 12, 8, 9, 'A'); ell(g, 25, 20, 7, 10, 'L'); shade(g, 'A', 'a', 1); for (const [x, y] of [[9, 9], [12, 13], [7, 15]]) circ(g, x, y, 1.6, 'Y'); for (const [x, y] of [[17, 15], [19, 18], [17, 20]]) dots(g, [[x, y]], 'Y'); outline(g); put(g, 16, 3, ['  Y', ' YY', 'YYYY', '  Y', ' Y']); };
  M.signal = g => { circ(g, 10, 20, 8, 'A'); shade(g, 'A', 'a', 2); circ(g, 9, 19, 3, 'L'); for (const r of [6, 10, 14]) for (let a = -1.3; a < .1; a += .08) dots(g, [[Math.round(17 + Math.cos(a) * r), Math.round(13 + Math.sin(a) * r)]], 'k'); outline(g); };
  M.receptor = g => { rect(g, 0, 20, 32, 6, 'Y'); for (let x = 0; x < 32; x += 3) { dots(g, [[x, 20], [x, 25]], 'y'); } cap(g, 16, 26, 16, 13, 2, 2, 'A'); cap(g, 16, 14, 9, 6, 1.8, 1.8, 'A'); cap(g, 16, 14, 23, 6, 1.8, 1.8, 'A'); circ(g, 16, 4, 3, 'R'); shade(g, 'A', 'a', 1); outline(g); };
  M.pump = g => { rect(g, 0, 11, 32, 10, 'Y'); for (let x = 0; x < 32; x += 3) dots(g, [[x, 11], [x, 20]], 'y'); rect(g, 10, 7, 5, 18, 'A'); rect(g, 17, 7, 5, 18, 'A'); shade(g, 'A', 'a', 1); circ(g, 16, 4, 2.2, 'O'); circ(g, 16, 28, 2.2, 'U'); outline(g); put(g, 5, 2, ['k', 'kk', 'k']); put(g, 25, 26, [' k', 'kk', ' k']); };
  M.villi = g => { rect(g, 0, 24, 32, 8, 'L'); for (const x of [4, 11, 18, 25]) { cap(g, x + 1.5, 24, x + 1.5, 7, 3, 3, 'A'); } shade(g, 'A', 'a', 1); for (const x of [4, 11, 18, 25]) line(g, x + 1, 9, x + 1, 22, 'R'); outline(g); };
  M.cancer = M.tumor;
  M.antibody = g => { cap(g, 16, 29, 16, 15, 2.3, 2.3, 'A'); cap(g, 16, 16, 7, 5, 2.3, 2.3, 'A'); cap(g, 16, 16, 25, 5, 2.3, 2.3, 'A'); cap(g, 12, 15, 4, 6, 1.2, 1.2, 'L'); cap(g, 20, 15, 28, 6, 1.2, 1.2, 'L'); shade(g, 'A', 'a', 1); outline(g); };
  M.tcell = g => { circ(g, 16, 16, 11.5, 'A'); shade(g, 'A', 'a', 2); circ(g, 16, 16, 7, 'L'); for (let a = 0; a < 12; a++) { const t = a / 12 * 6.283; cap(g, 16 + Math.cos(t) * 11, 16 + Math.sin(t) * 11, 16 + Math.cos(t) * 14, 16 + Math.sin(t) * 14, .8, .8, 'a'); } face(g, 16, 14, 'n', 's'); mouth(g, 16, 18); outline(g); };
  M.chromo = g => { cap(g, 9, 4, 22, 27, 3.2, 3.2, 'A'); cap(g, 23, 4, 10, 27, 3.2, 3.2, 'A'); shade(g, 'A', 'a', 1); for (const t of [.18, .35, .65, .82]) { line(g, 9 + 13 * t - 2, 4 + 23 * t, 9 + 13 * t + 2, 4 + 23 * t, 'a'); line(g, 23 - 13 * t - 2, 4 + 23 * t, 23 - 13 * t + 2, 4 + 23 * t, 'a'); } circ(g, 16, 15.5, 2.6, 'L'); outline(g); };
  M.chromoN = (g, o) => { const n = o.n || 2; const xs = n === 2 ? [10, 22] : n === 3 ? [7, 16, 25] : [5, 12, 19, 26]; xs.forEach((x, i) => { const c = i % 2 ? 'L' : 'A'; cap(g, x - 2, 5, x + 2, 27, 2.4, 2.4, c); cap(g, x + 2, 5, x - 2, 27, 2.4, 2.4, c); }); outline(g); xs.forEach(x => { rect(g, x - 1, 15, 3, 1, 'k'); }); };
  M.dna = g => { for (let y = 1; y < 31; y++) { const a = y * .38, x1 = 16 + Math.sin(a) * 10, x2 = 16 - Math.sin(a) * 10; if (y % 3 === 0) line(g, x1, y, x2, y, Math.cos(a) > 0 ? 'Y' : 'G'); } for (let y = 1; y < 31; y++) { const a = y * .38, x1 = 16 + Math.sin(a) * 10, x2 = 16 - Math.sin(a) * 10; rect(g, Math.round(x1) - 1, y, 3, 1, Math.cos(a) > 0 ? 'A' : 'a'); rect(g, Math.round(x2) - 1, y, 3, 1, Math.cos(a) > 0 ? 'L' : 'a'); } outline(g); };
  M.plasmid = g => { ring(g, 16, 16, 13, 'A', 4); ring(g, 16, 16, 11, 'a', 1); for (let a = 0; a < 6; a++) { const t = a / 6 * 6.283; circ(g, 16 + Math.cos(t) * 11, 16 + Math.sin(t) * 11, 1.6, a % 2 ? 'Y' : 'G'); } outline(g); };
  M.bases = g => { const C = ['R', 'Y', 'G', 'U']; for (let i = 0; i < 4; i++) { rect(g, 4, 3 + i * 7, 10, 5, C[i]); rect(g, 18, 3 + i * 7, 10, 5, C[(i + 2) % 4]); rect(g, 14, 5 + i * 7, 4, 1, 'X'); } outline(g); put(g, 7, 4, ['k k', 'kkk', 'k k']); };
  M.genome = g => { rect(g, 3, 3, 26, 26, 'C'); for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const c = ((i * 7 + j * 3) % 5); rect(g, 5 + i * 4, 5 + j * 4, 3, 3, ['A', 'L', 'Y', 'G', 'R'][c]); } outline(g); };
  M.telo = g => { M.chromo(g); for (const [x, y] of [[9, 4], [23, 4], [10, 27], [22, 27]]) circ(g, x, y, 2.6, 'Y'); outline(g); };
  M.chromatid = M.chromo;
  M.scissors = g => { M.dna(g); cap(g, 6, 8, 26, 22, 1.5, 1.5, 'K'); cap(g, 6, 22, 26, 8, 1.5, 1.5, 'K'); ring(g, 5, 7, 3.5, 'R', 1.5); ring(g, 5, 23, 3.5, 'R', 1.5); outline(g); };
  M.glitch = g => { M.dna(g); for (const y of [8, 9, 19, 20, 21]) { const s = g[y].slice(); for (let x = 0; x < 32; x++) g[y][x] = s[(x + 29) % 32]; } dots(g, [[3, 4], [28, 13], [5, 26]], 'P'); };

  /* 몸 · 기관 */
  M.heart = g => { circ(g, 10.5, 12, 7, 'A'); circ(g, 21.5, 12, 7, 'A'); poly(g, [[3.6, 14], [28.4, 14], [16, 29]], 'A'); shade(g, 'A', 'a', 2); put(g, 7, 8, ['www', 'w']); outline(g); };
  M.ecg = g => { M.heart(g); const P = [[0, 18], [8, 18], [11, 12], [14, 24], [17, 8], [20, 18], [32, 18]]; for (let i = 0; i < P.length - 1; i++) line(g, P[i][0], P[i][1], P[i + 1][0], P[i + 1][1], 'w'); for (let i = 0; i < P.length - 1; i++) line(g, P[i][0], P[i][1] + 1, P[i + 1][0], P[i + 1][1] + 1, 'k'); };
  M.brain = g => { ell(g, 16, 15, 14, 11, 'A'); shade(g, 'A', 'a', 2); line(g, 16, 5, 16, 25, 'a'); for (const [a, b, c, d] of [[6, 10, 11, 13], [11, 13, 8, 18], [21, 9, 25, 13], [20, 15, 25, 19], [8, 21, 13, 21], [19, 22, 24, 22], [11, 7, 13, 10]]) line(g, a, b, c, d, 'a');
    cap(g, 18, 25, 20, 30, 2.4, 2, 'L'); put(g, 7, 7, ['ww']); outline(g); };
  M.eye = g => { ell(g, 16, 16, 14, 9, 'w'); circ(g, 16, 16, 7, 'A'); circ(g, 16, 16, 3.5, 'k'); put(g, 12, 12, ['ww', 'w']); for (let x = 3; x < 30; x++) { const y = Math.round(16 - Math.sqrt(Math.max(0, 1 - Math.pow((x - 16) / 14, 2))) * 9); g[y][x] = 'k'; } outline(g); };
  M.eyes2 = g => { for (const cx of [9, 23]) { ell(g, cx, 16, 7, 6, 'w'); circ(g, cx, 16, 3.6, 'A'); circ(g, cx, 16, 1.8, 'k'); dots(g, [[cx - 2, 14]], 'w'); } outline(g); put(g, 2, 5, ['kkk', '   kkk']); put(g, 24, 5, ['   kkk', 'kkk']); };
  M.teareye = g => { M.eye(g); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) if (y < 12 && g[y][x] !== '.') g[y][x] = '.'; ell(g, 16, 16, 14, 4, 'k'); for (let x = 3; x < 30; x++) for (let y = 12; y < 17; y++) if (g[y][x] === 'k' && y < 15) g[y][x] = '.'; cap(g, 22, 25, 22, 29, 1.5, 2.6, 'U'); outline(g); };
  M.bone = g => { cap(g, 8, 24, 24, 8, 3, 3, 'C'); for (const [x, y] of [[5, 23], [9, 27], [23, 5], [27, 9]]) circ(g, x, y, 3.4, 'C'); shade(g, 'C', 'c', 1); outline(g); };
  M.bonehole = g => { M.bone(g); dots(g, [[12, 19], [16, 15], [19, 13], [14, 18], [21, 10]], 'q'); };
  M.muscle = g => { cap(g, 4, 25, 15, 22, 4, 4, 'E'); cap(g, 15, 22, 22, 9, 4, 3.5, 'E'); circ(g, 13, 17, 6, 'A'); shade(g, 'E', 'e', 1); shade(g, 'A', 'a', 1); circ(g, 22, 7, 4.5, 'E'); put(g, 10, 14, ['ww']); outline(g); };
  M.fiber = g => { for (let i = 0; i < 3; i++) { const y = 7 + i * 8; cap(g, 3, y, 28, y + 2, 3.4, 3.4, i % 2 ? 'L' : 'A'); } outline(g); for (let i = 0; i < 3; i++) for (let x = 6; x < 27; x += 3) line(g, x, 5 + i * 8, x, 11 + i * 8, 'a'); outline(g); };
  M.fist = g => { rect(g, 6, 9, 20, 15, 'E'); for (let i = 0; i < 4; i++) { circ(g, 9 + i * 5, 9, 2.8, 'E'); } rect(g, 4, 15, 7, 5, 'E'); shade(g, 'E', 'e', 1); for (let i = 1; i < 4; i++) line(g, 6 + i * 5, 7, 6 + i * 5, 13, 'k'); rect(g, 9, 24, 14, 5, 'A'); outline(g); };
  M.hand = g => { rect(g, 9, 14, 14, 13, 'E'); for (let i = 0; i < 4; i++) cap(g, 10.5 + i * 3.6, 15, 10.5 + i * 3.6, 4 + Math.abs(1.5 - i) * 2, 1.6, 1.6, 'E'); cap(g, 9, 20, 4, 13, 1.8, 1.8, 'E'); shade(g, 'E', 'e', 1); rect(g, 9, 27, 14, 4, 'A'); outline(g); };
  M.mouth = g => { ell(g, 16, 16, 14, 9, 'R'); ell(g, 16, 16, 11, 6, 'r'); rect(g, 8, 10, 16, 2, 'w'); for (let x = 10; x < 23; x += 3) dots(g, [[x, 11]], 'q'); ell(g, 16, 20, 6, 2.5, 'P'); outline(g); };
  M.tooth = M.bone;
  M.drop = g => { cap(g, 16, 4, 16, 20, 1, 9, 'A'); circ(g, 16, 20, 9, 'A'); shade(g, 'A', 'a', 2); put(g, 11, 15, ['w', 'w', 'ww']); outline(g); };
  M.splash = g => { ell(g, 16, 25, 13, 4, 'A'); for (const [x, y, r] of [[16, 12, 5], [6, 14, 2.6], [26, 13, 2.6], [10, 4, 2], [23, 5, 2]]) { circ(g, x, y, r, 'A'); } cap(g, 16, 16, 16, 24, 2.4, 3.5, 'A'); shade(g, 'A', 'a', 1); put(g, 14, 9, ['ww']); outline(g); };
  M.mucus = g => { rect(g, 2, 3, 28, 5, 'A'); for (const [x, l] of [[5, 12], [12, 20], [19, 9], [25, 16]]) { cap(g, x, 6, x, l, 2, 2, 'A'); circ(g, x, l + 1, 3, 'A'); } shade(g, 'A', 'a', 1); circ(g, 12, 28, 2, 'A'); outline(g); };
  M.bubbles = g => { for (const [x, y, r] of [[11, 20, 7], [22, 12, 5], [23, 25, 3.6], [9, 6, 3], [27, 3, 2]]) { circ(g, x, y, r, 'L'); } outline(g); for (const [x, y, r] of [[11, 20, 7], [22, 12, 5], [23, 25, 3.6], [9, 6, 3]]) { ring(g, x, y, r, 'A', 1); dots(g, [[Math.round(x - r / 2), Math.round(y - r / 2)]], 'w'); } };
  /* 동물 · 식물 */
  M.bee = g => { ell(g, 16, 19, 9, 8, 'Y'); for (const x of [12, 17, 22]) rect(g, x, 11, 2, 16, 'X'); ell(g, 16, 19, 9, 8, 'Y', ['X', '.']); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) if (g[y][x] === 'X' && Math.hypot((x + .5 - 16) / 9, (y + .5 - 19) / 8) > 1) g[y][x] = '.';
    ell(g, 10, 9, 5, 4, 'w'); ell(g, 21, 8, 5, 4, 'w'); circ(g, 7, 19, 4, 'Y'); dots(g, [[6, 18]], 'k'); poly(g, [[3, 15], [11, 15], [12, 9], [9, 12], [7, 8], [5, 12], [2, 9]], 'A'); outline(g); };
  M.bat = g => { circ(g, 16, 15, 6, 'A'); poly(g, [[16, 12], [1, 6], [3, 14], [1, 20], [7, 17], [10, 22], [16, 17]], 'a'); poly(g, [[16, 12], [31, 6], [29, 14], [31, 20], [25, 17], [22, 22], [16, 17]], 'a'); circ(g, 16, 15, 6, 'A'); poly(g, [[11, 11], [12, 4], [15, 10]], 'A'); poly(g, [[21, 11], [20, 4], [17, 10]], 'A');
    dots(g, [[14, 14], [18, 14]], 'R'); put(g, 14, 18, ['w  w']); outline(g); };
  M.cat = g => { ell(g, 16, 18, 12, 10, 'A'); poly(g, [[5, 14], [6, 2], [13, 9]], 'A'); poly(g, [[27, 14], [26, 2], [19, 9]], 'A'); poly(g, [[7, 10], [7.5, 5], [11, 9]], 'P'); poly(g, [[25, 10], [24.5, 5], [21, 9]], 'P'); shade(g, 'A', 'a', 1);
    face(g, 16, 14, 'n'); put(g, 15, 20, ['kk', ' '], 0); put(g, 13, 21, ['k kk k', ' k  k']); put(g, 1, 19, ['kkkk', '', 'kkkk']); put(g, 27, 19, ['kkkk', '', 'kkkk']); put(g, 9, 8, ['w']); outline(g); };
  M.bird = g => { ell(g, 15, 18, 11, 9, 'A'); circ(g, 20, 10, 6, 'A'); shade(g, 'A', 'a', 1); poly(g, [[25, 9], [31, 11], [25, 13]], 'Y'); ell(g, 12, 19, 6, 4, 'a'); dots(g, [[21, 9]], 'k'); poly(g, [[4, 18], [0, 13], [1, 22]], 'a'); rect(g, 13, 27, 1, 3, 'k'); rect(g, 18, 27, 1, 3, 'k');
    put(g, 26, 1, ['k', ' k  k', '  kk']); outline(g); };
  M.fish = g => { ell(g, 14, 16, 11, 7.5, 'A'); poly(g, [[23, 16], [31, 9], [31, 23]], 'a'); shade(g, 'A', 'a', 1); circ(g, 8, 14, 2, 'w'); dots(g, [[8, 14]], 'k'); line(g, 13, 10, 13, 22, 'a'); outline(g); };
  M.frog = g => { ell(g, 16, 20, 13, 9, 'A'); circ(g, 9, 10, 4.5, 'A'); circ(g, 23, 10, 4.5, 'A'); shade(g, 'A', 'a', 1); circ(g, 9, 10, 2.5, 'w'); circ(g, 23, 10, 2.5, 'w'); dots(g, [[9, 10], [23, 10]], 'k'); mouth(g, 16, 19);
    for (const x of [3, 25]) put(g, x, 27, ['kAkAk']); cheeks(g, 7, 24, 17); outline(g); };
  M.trilo = g => { ell(g, 16, 16, 11, 14, 'A'); ell(g, 16, 7, 11, 5, 'L'); shade(g, 'A', 'a', 1); rect(g, 13, 4, 6, 25, 'a'); for (let y = 12; y < 29; y += 3) line(g, 5, y, 27, y, 'a'); dots(g, [[11, 7], [21, 7]], 'k'); outline(g); };
  M.fossil = g => { circ(g, 16, 16, 13.5, 'A'); let a = 0, r = 13; for (let i = 0; i < 130; i++) { a += .16; r -= .085; const x = Math.round(16 + Math.cos(a) * r), y = Math.round(16 + Math.sin(a) * r); if (inb(g, x, y)) g[y][x] = 'a'; } for (let k = 0; k < 9; k++) { const t = k * .7; line(g, 16 + Math.cos(t) * 13, 16 + Math.sin(t) * 13, 16 + Math.cos(t) * 8, 16 + Math.sin(t) * 8, 'a'); } outline(g); };
  M.shell = M.fossil;
  M.nautilus = g => { M.fossil(g); };
  M.mush = g => { ell(g, 16, 13, 14, 9, 'A'); rect(g, 2, 13, 28, 4, '.'); ell(g, 16, 13, 14, 9, 'A', ['.']); for (let y = 15; y < 32; y++) for (let x = 0; x < 32; x++) if (g[y][x] === 'A') g[y][x] = '.'; rect(g, 11, 14, 10, 14, 'C'); shade(g, 'C', 'c', 1); shade(g, 'A', 'a', 1);
    for (const [x, y, r] of [[9, 9, 2], [18, 6, 1.6], [23, 11, 2]]) circ(g, x, y, r, 'w'); rect(g, 7, 28, 18, 2, 'g'); outline(g); };
  M.leaf = g => { poly(g, [[3, 29], [5, 14], [12, 6], [24, 3], [29, 3], [28, 12], [22, 23], [10, 28]], 'A'); clean(g, 'A'); shade(g, 'A', 'a', 1); line(g, 3, 29, 26, 6, 'a'); for (const t of [.3, .5, .7]) { const x = 3 + 23 * t, y = 29 - 23 * t; line(g, x, y, x - 4, y - 7, 'a'); line(g, x, y, x + 6, y + 3, 'a'); } outline(g); };
  M.flower = g => { cap(g, 16, 18, 16, 31, 1, 1, 'g'); ell(g, 21, 26, 4, 2, 'G'); for (let a = 0; a < 6; a++) { const t = a / 6 * 6.283; circ(g, 16 + Math.cos(t) * 6.5, 12 + Math.sin(t) * 6.5, 4.6, 'A'); } outline(g); circ(g, 16, 12, 4, 'Y'); shade(g, 'Y', 'y', 1); outline(g); };
  M.pollen = g => { circ(g, 16, 16, 10, 'A'); for (let a = 0; a < 14; a++) { const t = a / 14 * 6.283; cap(g, 16 + Math.cos(t) * 9, 16 + Math.sin(t) * 9, 16 + Math.cos(t) * 14, 16 + Math.sin(t) * 14, 1.6, .4, 'A'); } shade(g, 'A', 'a', 1); for (let i = 0; i < 9; i++) dots(g, [[10 + (i * 5) % 12, 10 + (i * 7) % 12]], 'a'); put(g, 11, 10, ['ww']); outline(g); };
  M.spiky = M.pollen;
  M.spore = g => { ell(g, 16, 18, 9, 12, 'A'); shade(g, 'A', 'a', 2); ell(g, 16, 18, 6, 9, 'L'); circ(g, 16, 18, 3, 'a'); cap(g, 16, 6, 16, 1, 1, 1, 'a'); for (const [x, y] of [[4, 8], [27, 6], [5, 27], [28, 26]]) circ(g, x, y, 1.6, 'A'); outline(g); };
  M.seed = g => { ell(g, 16, 20, 10, 10, 'A'); shade(g, 'A', 'a', 2); ell(g, 16, 9, 11, 4, 'N'); for (let x = 6; x < 27; x += 2) dots(g, [[x, 9]], 'n'); cap(g, 16, 5, 18, 1, 1, 1, 'n'); put(g, 11, 15, ['ww', 'w']); outline(g); };
  M.sprout = g => { rect(g, 6, 22, 20, 9, 'N'); rect(g, 4, 20, 24, 3, 'n'); cap(g, 16, 21, 16, 10, 1, 1, 'g'); ell(g, 10, 10, 6, 3.5, 'A'); ell(g, 22, 7, 6, 3.5, 'A'); shade(g, 'A', 'a', 1); outline(g); put(g, 24, 13, ['  k', ' kkk', 'k k k', '  k', '  k']); };
  M.banana = g => { for (let i = 0; i <= 40; i++) { const t = i / 40, a = 3.6 + t * 2.1; circ(g, 16 + Math.cos(a) * 12, 8 + Math.sin(a) * -12 + 16, 3.6 * Math.sin(t * 3.14) + 1.2, 'A'); } shade(g, 'A', 'a', 1); rect(g, 26, 5, 3, 3, 'n'); outline(g); };
  M.peas = g => { ell(g, 16, 16, 14, 6.5, 'a'); ell(g, 16, 15, 13, 4.6, 'L'); for (const x of [7, 13, 19, 25]) circ(g, x, 15, 3, 'A'); outline(g); cap(g, 30, 12, 31, 8, .8, .8, 'g'); };
  M.tree = g => { cap(g, 16, 30, 16, 16, 1.5, 1.5, 'N'); cap(g, 16, 18, 7, 10, 1, 1, 'N'); cap(g, 16, 16, 25, 8, 1, 1, 'N'); cap(g, 16, 22, 26, 19, .8, .8, 'N'); for (const [x, y, r] of [[7, 8, 5], [25, 7, 5], [16, 7, 5.5], [26, 18, 3.5], [8, 18, 3]]) circ(g, x, y, r, 'A'); outline(g); for (const [x, y] of [[6, 6], [24, 5], [15, 5]]) dots(g, [[x, y]], 'w'); };
  M.anemone = g => { ell(g, 16, 26, 11, 4, 'a'); for (let i = 0; i < 7; i++) { const x = 6 + i * 3.4; cap(g, x, 25, x + Math.sin(i) * 3, 9 + (i % 2) * 3, 1.5, 1.5, 'A'); circ(g, x + Math.sin(i) * 3, 9 + (i % 2) * 3, 2, 'L'); } ell(g, 24, 14, 5, 3, 'O'); rect(g, 23, 11, 1, 6, 'w'); poly(g, [[28, 14], [31, 11], [31, 17]], 'O'); outline(g); };
  M.sponge = g => { poly(g, [[8, 30], [6, 6], [11, 3], [21, 3], [26, 6], [24, 30]], 'A'); for (let y = 6; y < 30; y += 4) for (let x = 9; x < 24; x += 4) put(g, x, y, ['L']); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) if (g[y][x] === 'A' && (x + y) % 4 === 0) g[y][x] = 'a'; ell(g, 16, 4, 6, 1.5, 'k'); outline(g); };
  M.earth = g => { circ(g, 16, 16, 13.5, 'U'); poly(g, [[6, 8], [14, 5], [16, 11], [11, 15], [12, 22], [6, 19]], 'G'); poly(g, [[19, 14], [27, 12], [28, 20], [22, 27], [18, 22]], 'G'); shade(g, 'U', 'u', 2); shade(g, 'G', 'g', 1); put(g, 8, 5, ['ww']); outline(g); };
  M.sun = g => { for (let a = 0; a < 12; a++) { const t = a / 12 * 6.283; cap(g, 16 + Math.cos(t) * 10, 16 + Math.sin(t) * 10, 16 + Math.cos(t) * 14.5, 16 + Math.sin(t) * 14.5, 1.6, .6, 'O'); } circ(g, 16, 16, 9, 'Y'); shade(g, 'Y', 'y', 2); face(g, 16, 14, 'n', 's'); mouth(g, 16, 18); outline(g); };
  M.sunset = g => { circ(g, 16, 20, 10, 'A'); rect(g, 0, 20, 32, 12, '.'); for (let a = 0; a < 7; a++) { const t = Math.PI + a / 6 * Math.PI; cap(g, 16 + Math.cos(t) * 12, 19 + Math.sin(t) * 12, 16 + Math.cos(t) * 15, 19 + Math.sin(t) * 15, 1, .5, 'Y'); } for (let y = 21; y < 30; y += 3) rect(g, 4 + (y - 21), y, 24 - (y - 21) * 2, 1, 'a'); outline(g); };
  M.moon = g => { circ(g, 16, 16, 12, 'Y'); circ(g, 22, 12, 10, '.'); shade(g, 'Y', 'y', 1); dots(g, [[25, 4], [28, 20], [21, 27]], 'Y'); outline(g); };
  M.sunleaf = g => { M.leaf(g); circ(g, 7, 7, 4.5, 'Y'); for (let a = 0; a < 8; a++) { const t = a / 8 * 6.283; dots(g, [[Math.round(7 + Math.cos(t) * 6.5), Math.round(7 + Math.sin(t) * 6.5)]], 'y'); } outline(g); };
  M.vent = g => { poly(g, [[2, 31], [12, 14], [20, 14], [30, 31]], 'N'); shade(g, 'N', 'n', 1); ell(g, 16, 14, 4, 1.5, 'R'); for (const [x, y, r] of [[14, 9, 3], [19, 5, 2.6], [13, 2, 2]]) circ(g, x, y, r, 'K'); circ(g, 16, 25, 4, 'A'); dots(g, [[15, 24], [17, 24]], 'k'); outline(g); };

  /* 실험 도구 · 물건 */
  M.flask = g => { rect(g, 13, 2, 6, 3, 'K'); rect(g, 13, 5, 6, 8, 'w'); poly(g, [[13, 12], [19, 12], [28, 28], [26, 30], [6, 30], [4, 28]], 'w'); poly(g, [[8.5, 20], [23.5, 20], [28, 28], [26, 30], [6, 30], [4, 28]], 'A'); shade(g, 'A', 'a', 1);
    for (const [x, y] of [[12, 24], [18, 22], [15, 27]]) circ(g, x, y, 1.2, 'L'); rect(g, 15, 6, 1, 6, 'K'); outline(g); };
  M.tube = g => { cap(g, 16, 3, 16, 26, 5, 5, 'w'); rect(g, 10, 2, 12, 3, 'K'); cap(g, 16, 14, 16, 26, 4, 4, 'A'); rect(g, 12, 13, 9, 2, 'A'); shade(g, 'A', 'a', 1); rect(g, 13, 6, 1, 6, 'K'); outline(g); };
  M.beaker = g => { rect(g, 7, 5, 18, 24, 'w'); rect(g, 7, 14, 18, 15, 'A'); shade(g, 'A', 'a', 1); rect(g, 5, 4, 3, 2, 'w'); for (let y = 8; y < 26; y += 4) rect(g, 21, y, 3, 1, 'K'); for (const [x, y, r] of [[12, 20, 1.6], [17, 24, 1.2], [14, 17, 1], [16, 9, 1.6], [12, 4, 1.2]]) circ(g, x, y, r, 'L'); outline(g); };
  M.osmo = g => { rect(g, 4, 6, 6, 22, 'w'); rect(g, 22, 6, 6, 22, 'w'); rect(g, 4, 24, 24, 5, 'w'); rect(g, 4, 12, 6, 17, 'A'); rect(g, 22, 18, 6, 11, 'A'); rect(g, 10, 24, 12, 5, 'A'); rect(g, 15, 22, 1, 8, 'k'); shade(g, 'A', 'a', 1); outline(g); };
  M.syringe = g => { cap(g, 6, 26, 21, 11, 4, 4, 'w'); cap(g, 9, 23, 18, 14, 3, 3, 'A'); cap(g, 21, 11, 25, 7, 1.5, 1.5, 'K'); line(g, 25, 7, 30, 2, 'k'); cap(g, 3, 29, 6, 26, 2, 2, 'K'); line(g, 1, 25, 7, 31, 'k'); for (let i = 0; i < 4; i++) dots(g, [[11 + i * 3, 18 - i * 3 + 4]], 'K'); outline(g); };
  M.pill = g => { cap(g, 7, 25, 25, 7, 6, 6, 'A'); poly(g, [[16, 16], [30, 2], [32, 12], [22, 22]], '.'); cap(g, 7, 25, 25, 7, 6, 6, 'w', ['.']); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) if (g[y][x] === 'w' && x + y < 32) g[y][x] = 'A'; shade(g, 'A', 'a', 1); put(g, 6, 20, ['ww', 'w']); outline(g); };
  M.vial = g => { rect(g, 10, 2, 12, 5, 'A'); rect(g, 12, 7, 8, 2, 'K'); rect(g, 8, 9, 16, 21, 'w'); rect(g, 8, 15, 16, 15, 'L'); rect(g, 8, 18, 16, 7, 'C'); rect(g, 10, 20, 12, 1, 'k'); rect(g, 10, 22, 8, 1, 'q'); outline(g); };
  M.dropper = g => { cap(g, 16, 4, 16, 9, 4, 4, 'X'); rect(g, 11, 10, 10, 3, 'K'); poly(g, [[12, 13], [20, 13], [23, 30], [9, 30]], 'w'); poly(g, [[11, 20], [21, 20], [23, 30], [9, 30]], 'A'); shade(g, 'A', 'a', 1); rect(g, 12, 15, 1, 4, 'K'); outline(g); };
  M.petri = g => { ell(g, 16, 18, 15, 10, 'w'); ell(g, 16, 18, 13, 8, 'L'); for (const [x, y, r] of [[10, 17, 2.6], [17, 15, 2], [21, 21, 3], [13, 22, 1.6], [24, 16, 1.4]]) circ(g, x, y, r, 'A'); ell(g, 16, 17, 15, 10, 'k', ['.']); outline(g); for (let x = 3; x < 30; x++) { const y = Math.round(18 + Math.sqrt(Math.max(0, 1 - Math.pow((x - 16) / 15, 2))) * 10); if (inb(g, x, y + 1)) g[y + 1][x] = 'K'; } outline(g); };
  M.micro = g => { rect(g, 5, 27, 22, 3, 'X'); cap(g, 22, 27, 22, 14, 2.5, 2.5, 'A'); cap(g, 20, 15, 12, 5, 3, 3, 'A'); rect(g, 8, 2, 6, 3, 'K'); rect(g, 8, 19, 12, 2, 'K'); cap(g, 14, 12, 14, 17, 1.4, 1.4, 'K'); shade(g, 'A', 'a', 1); circ(g, 15, 24, 2, 'L'); outline(g); };
  M.magnify = g => { ring(g, 13, 13, 10, 'A', 3); circ(g, 13, 13, 7, 'L'); put(g, 9, 8, ['ww', 'w']); cap(g, 20, 20, 28, 28, 2.5, 2.5, 'X'); outline(g); };
  M.ball = g => { circ(g, 16, 14, 11, 'L'); circ(g, 16, 14, 11, 'A', ['x']); poly(g, [[8, 27], [24, 27], [27, 31], [5, 31]], 'N'); shade(g, 'N', 'n', 1); for (let y = 6; y < 23; y++) { const a = y * .6; dots(g, [[Math.round(16 + Math.sin(a) * 4), y], [Math.round(16 - Math.sin(a) * 4), y]], 'A'); } put(g, 10, 7, ['ww', 'w']); outline(g); };
  M.dice = (g, o) => { const one = (x, y, n, c) => { rect(g, x, y, 12, 12, c); const P = { 1: [[5, 5]], 2: [[2, 2], [8, 8]], 3: [[2, 2], [5, 5], [8, 8]], 4: [[2, 2], [8, 2], [2, 8], [8, 8]], 5: [[2, 2], [8, 2], [5, 5], [2, 8], [8, 8]], 6: [[2, 2], [8, 2], [2, 5], [8, 5], [2, 8], [8, 8]] }[n]; P.forEach(([a, b]) => rect(g, x + a, y + b, 2, 2, 'k')); };
    one(3, 5, 5, 'w'); outline(g); one(15, 15, 3, 'L'); outline(g); };
  M.clock = g => { circ(g, 16, 17, 13, 'A'); circ(g, 16, 17, 10.5, 'w'); for (let a = 0; a < 12; a++) { const t = a / 12 * 6.283; dots(g, [[Math.round(16 + Math.cos(t) * 9), Math.round(17 + Math.sin(t) * 9)]], 'K'); } line(g, 16, 17, 16, 10, 'k'); line(g, 16, 17, 21, 19, 'k'); rect(g, 13, 1, 6, 3, 'A'); outline(g); };
  M.hourglass = g => { rect(g, 6, 2, 20, 3, 'N'); rect(g, 6, 27, 20, 3, 'N'); poly(g, [[8, 5], [24, 5], [17, 16], [24, 27], [8, 27], [15, 16]], 'w'); poly(g, [[11, 9], [21, 9], [16.5, 15], [15.5, 15]], 'A'); poly(g, [[16, 18], [22, 27], [10, 27]], 'A'); outline(g); };
  M.rocket = g => { cap(g, 16, 6, 16, 22, 6, 6, 'w'); poly(g, [[10, 6], [22, 6], [16, -2]], 'A'); rect(g, 10, 6, 12, 3, '.'); cap(g, 16, 6, 16, 22, 6, 6, 'w', ['.']); poly(g, [[16, 0], [22, 8], [10, 8]], 'A'); circ(g, 16, 13, 3, 'U'); poly(g, [[10, 18], [4, 26], [10, 24]], 'A'); poly(g, [[22, 18], [28, 26], [22, 24]], 'A'); poly(g, [[12, 27], [20, 27], [16, 32]], 'O'); outline(g); };
  M.shield = g => { poly(g, [[4, 4], [28, 4], [28, 15], [16, 30], [4, 15]], 'A'); shade(g, 'A', 'a', 2); poly(g, [[8, 7], [24, 7], [24, 15], [16, 25], [8, 15]], 'L'); rect(g, 14, 9, 4, 12, 'A'); rect(g, 10, 12, 12, 4, 'A'); outline(g); };
  M.crown = g => { poly(g, [[4, 26], [28, 26], [30, 8], [23, 15], [16, 5], [9, 15], [2, 8]], 'A'); shade(g, 'A', 'a', 1); rect(g, 4, 22, 24, 4, 'a'); circ(g, 16, 16, 2.4, 'R'); circ(g, 9, 21, 1.4, 'U'); circ(g, 23, 21, 1.4, 'U'); outline(g); };
  M.bolt = g => { poly(g, [[19, 1], [6, 18], [14, 18], [11, 31], [26, 12], [17, 12]], 'A'); shade(g, 'A', 'a', 1); outline(g); };
  M.fire = g => { cap(g, 16, 22, 16, 6, 9, 1, 'A'); circ(g, 16, 22, 9, 'A'); cap(g, 9, 20, 6, 8, 3, 1, 'A'); cap(g, 23, 20, 26, 10, 3, 1, 'A'); cap(g, 16, 24, 16, 13, 5, 1, 'Y'); circ(g, 16, 24, 5, 'Y'); for (const [x1, x2] of [[6, 26], [10, 22]]) line(g, x1, 30, x2, 31, 'N'); outline(g); };
  M.skull = g => { ell(g, 16, 13, 12, 11, 'C'); rect(g, 10, 20, 12, 7, 'C'); shade(g, 'C', 'c', 1); circ(g, 11, 14, 3.2, 'k'); circ(g, 21, 14, 3.2, 'k'); poly(g, [[16, 17], [18, 21], [14, 21]], 'k'); for (const x of [12, 15, 18]) rect(g, x, 24, 1, 3, 'k'); dots(g, [[10, 13], [20, 13]], 'A'); outline(g); };
  M.mask = g => { poly(g, [[3, 9], [16, 6], [29, 9], [27, 20], [16, 26], [5, 20]], 'A'); shade(g, 'A', 'a', 1); ell(g, 10, 14, 3.5, 2.6, 'k'); ell(g, 22, 14, 3.5, 2.6, 'k'); poly(g, [[16, 6], [18, 10], [16, 22], [14, 10]], 'L'); put(g, 13, 21, ['kkkkkk']); outline(g); };
  M.star = g => { const P = []; for (let i = 0; i < 10; i++) { const t = -Math.PI / 2 + i / 10 * 6.283, r = i % 2 ? 6 : 14; P.push([16 + Math.cos(t) * r, 17 + Math.sin(t) * r]); } poly(g, P, 'A'); shade(g, 'A', 'a', 1); face(g, 16, 14, 'n', 's'); outline(g); };
  M.burst = g => { const P = []; for (let i = 0; i < 24; i++) { const t = i / 24 * 6.283, r = i % 2 ? 8 : 15; P.push([16 + Math.cos(t) * r, 16 + Math.sin(t) * r]); } poly(g, P, 'A'); circ(g, 16, 16, 7, 'Y'); circ(g, 16, 16, 3.5, 'w'); outline(g); };
  M.atom = g => { for (let a = 0; a < 3; a++) { const t = a * Math.PI / 3; for (let s = 0; s < 120; s++) { const u = s / 120 * 6.283, x = Math.cos(u) * 13, y = Math.sin(u) * 5; dots(g, [[Math.round(16 + x * Math.cos(t) - y * Math.sin(t)), Math.round(16 + x * Math.sin(t) + y * Math.cos(t))]], 'a'); } } circ(g, 16, 16, 4, 'A'); circ(g, 28, 13, 2, 'L'); circ(g, 9, 26, 2, 'L'); outline(g); };
  M.radiation = g => { circ(g, 16, 16, 14, 'Y'); for (let a = 0; a < 3; a++) { const t0 = -Math.PI / 2 + a * 2.094 - .5; poly(g, [[16, 16], [16 + Math.cos(t0) * 12, 16 + Math.sin(t0) * 12], [16 + Math.cos(t0 + 1) * 12, 16 + Math.sin(t0 + 1) * 12]], 'k'); } circ(g, 16, 16, 4, 'Y'); circ(g, 16, 16, 2.3, 'k'); outline(g); };
  M.atp = g => { circ(g, 16, 16, 13, 'Y'); shade(g, 'Y', 'y', 2); ring(g, 16, 16, 10, 'y', 1); outline(g); put(g, 7, 13, ['kk kkk kkk', 'kk  k  k k', 'kk  k  kk', 'kk  k  k']); put(g, 6, 13, ['k']); };
  M.battery = g => { rect(g, 5, 8, 21, 16, 'A'); rect(g, 26, 12, 3, 8, 'K'); rect(g, 7, 10, 6, 12, 'Y'); rect(g, 14, 10, 6, 12, 'Y'); rect(g, 21, 10, 3, 12, 'L'); outline(g); put(g, 13, 1, ['  k', ' k', 'kkk', ' k', 'k']); };
  M.coin = g => { for (const [x, y] of [[12, 24], [12, 20], [12, 16]]) { ell(g, x, y, 9, 3.5, 'Y'); outline(g); } circ(g, 22, 12, 8, 'Y'); outline(g); ring(g, 22, 12, 6, 'y'); put(g, 21, 8, [' k', 'kkk', 'k', ' kk', '  k', 'kkk', ' k']); };
  M.bag = g => { ell(g, 16, 20, 12, 10, 'N'); poly(g, [[10, 6], [22, 6], [19, 11], [13, 11]], 'N'); shade(g, 'N', 'n', 1); rect(g, 12, 10, 8, 2, 'Y'); put(g, 14, 15, [' kk', 'kk', ' kk', '  k', 'kk']); outline(g); };
  M.gift = g => { rect(g, 4, 12, 24, 17, 'A'); rect(g, 3, 9, 26, 4, 'A'); rect(g, 14, 9, 4, 20, 'Y'); rect(g, 3, 9, 26, 1, 'a'); poly(g, [[16, 9], [8, 3], [7, 8]], 'Y'); poly(g, [[16, 9], [24, 3], [25, 8]], 'Y'); shade(g, 'A', 'a', 1); outline(g); };
  M.ticket = g => { rect(g, 2, 8, 28, 16, 'A'); circ(g, 2, 16, 3, '.'); circ(g, 30, 16, 3, '.'); for (let y = 9; y < 24; y += 2) dots(g, [[22, y]], 'a'); rect(g, 6, 12, 12, 2, 'L'); rect(g, 6, 16, 9, 2, 'L'); outline(g); };
  M.scroll = g => { rect(g, 6, 6, 20, 20, 'C'); cap(g, 5, 6, 27, 6, 2.5, 2.5, 'c'); cap(g, 5, 26, 27, 26, 2.5, 2.5, 'c'); for (let y = 10; y < 22; y += 3) rect(g, 9, y, 14, 1, 'q'); circ(g, 21, 21, 3.5, 'R'); outline(g); };
  M.card = g => { rect(g, 4, 7, 15, 21, 'w'); outline(g); rect(g, 13, 3, 15, 21, 'C'); outline(g); put(g, 15, 5, ['kk']); circ(g, 20.5, 13.5, 3, 'A'); outline(g); };
  M.cards = M.card;
  M.idcard = g => { rect(g, 2, 7, 28, 19, 'C'); rect(g, 2, 7, 28, 4, 'A'); circ(g, 9, 18, 3.6, 'L'); rect(g, 15, 15, 11, 1, 'q'); rect(g, 15, 18, 8, 1, 'q'); rect(g, 15, 21, 10, 1, 'q'); outline(g); };
  M.castle = g => { rect(g, 4, 12, 24, 18, 'K'); for (let x = 4; x < 28; x += 5) rect(g, x, 8, 3, 4, 'K'); rect(g, 13, 20, 6, 10, 'X'); circ(g, 16, 20, 3, 'X'); for (let y = 14; y < 30; y += 4) for (let x = 4 + (y % 8 ? 0 : 2); x < 28; x += 5) dots(g, [[x, y]], 'q'); cap(g, 16, 2, 16, 8, .5, .5, 'k'); poly(g, [[17, 2], [23, 4], [17, 6]], 'A'); outline(g); };
  M.wall = g => { for (let r = 0; r < 6; r++) for (let c = -1; c < 4; c++) { const x = c * 9 + (r % 2 ? 4 : 0) + 1, y = 3 + r * 5; rect(g, x, y, 8, 4, (r + c) % 3 ? 'A' : 'L'); } outline(g); };
  M.bilayer = g => { for (const y0 of [6, 18]) for (let x = 1; x < 32; x += 4) { circ(g, x + 1, y0 + 1.5, 1.9, 'A'); line(g, x, y0 + 3, x, y0 + 7, 'Y'); line(g, x + 2, y0 + 3, x + 2, y0 + 7, 'Y'); } outline(g); };
  M.scales = g => { for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const x = 4 + c * 8 + (r % 2 ? 4 : 0), y = 6 + r * 6; circ(g, x, y, 4.6, (r + c) % 2 ? 'A' : 'L'); } outline(g); };
  M.chain = g => { for (let i = 0; i < 4; i++) { const x = 5 + i * 7.3, y = 7 + i * 6; circ(g, x, y, 4.2, i % 2 ? 'L' : 'A'); if (i < 3) cap(g, x, y, x + 7.3, y + 6, 1, 1, 'a'); } outline(g); };
  M.triple = g => { const P = [[16, 7], [7, 23], [25, 23]]; for (let i = 0; i < 3; i++) cap(g, P[i][0], P[i][1], P[(i + 1) % 3][0], P[(i + 1) % 3][1], 1.3, 1.3, 'a'); P.forEach(([x, y], i) => circ(g, x, y, 5.5, i ? 'L' : 'A')); outline(g); P.forEach(([x, y]) => dots(g, [[x - 2, y - 2]], 'w')); };
  M.vesicle = g => { circ(g, 16, 16, 13, 'A'); circ(g, 16, 16, 10.5, 'L'); circ(g, 16, 16, 8.5, 'A'); circ(g, 16, 16, 6.5, 'C'); put(g, 9, 9, ['ww']); outline(g); };
  M.enzyme = g => { circ(g, 16, 16, 13, 'A'); poly(g, [[16, 16], [32, 6], [32, 22]], '.'); clean(g, 'A'); shade(g, 'A', 'a', 2); circ(g, 14, 10, 2, 'w'); dots(g, [[14, 10]], 'k'); poly(g, [[25, 12], [30, 16], [25, 20]], 'L'); outline(g); };
  M.atpase = g => { rect(g, 0, 18, 32, 7, 'Y'); for (let x = 0; x < 32; x += 3) dots(g, [[x, 18], [x, 24]], 'y'); rect(g, 12, 13, 8, 15, 'A'); circ(g, 16, 8, 7, 'L'); for (let a = 0; a < 6; a++) { const t = a / 6 * 6.283; circ(g, 16 + Math.cos(t) * 4.6, 8 + Math.sin(t) * 4.6, 2, 'A'); } outline(g); };
  M.glucose = g => { const P = []; for (let i = 0; i < 6; i++) { const t = i / 6 * 6.283 + .52; P.push([16 + Math.cos(t) * 12, 16 + Math.sin(t) * 12]); } poly(g, P, 'A'); const Q = P.map(([x, y]) => [16 + (x - 16) * .6, 16 + (y - 16) * .6]); poly(g, Q, 'L'); P.forEach(([x, y]) => circ(g, x, y, 2.2, 'Y')); outline(g); };
  M.glyco = g => { const P = [[16, 16]]; for (let i = 0; i < 6; i++) { const t = i / 6 * 6.283; P.push([16 + Math.cos(t) * 8, 16 + Math.sin(t) * 8]); P.push([16 + Math.cos(t + .4) * 13.5, 16 + Math.sin(t + .4) * 13.5]); } for (let i = 1; i < P.length; i++) line(g, P[i % 2 ? 0 : i - 1][0], P[i % 2 ? 0 : i - 1][1], P[i][0], P[i][1], 'a'); P.forEach(([x, y], i) => circ(g, x, y, i ? 2.6 : 3.6, i % 2 ? 'A' : 'L')); outline(g); };
  M.bottle = g => { rect(g, 13, 2, 6, 3, 'R'); cap(g, 16, 6, 16, 12, 2.5, 6, 'A'); rect(g, 10, 12, 12, 18, 'A'); shade(g, 'A', 'a', 1); rect(g, 10, 16, 12, 6, 'C'); for (const [x, y] of [[14, 8], [17, 10], [13, 26]]) dots(g, [[x, y]], 'w'); outline(g); };
  M.can = g => { rect(g, 8, 6, 16, 22, 'A'); ell(g, 16, 6, 8, 2, 'K'); ell(g, 16, 28, 8, 2, 'A'); rect(g, 8, 13, 16, 7, 'C'); shade(g, 'A', 'a', 1); for (const [x, y, r] of [[22, 2, 1.4], [26, 4, 1], [5, 3, 1.2]]) circ(g, x, y, r, 'L'); outline(g); };
  M.soup = g => { ell(g, 16, 16, 15, 5, 'A'); ell(g, 16, 16, 13, 3.6, 'L'); poly(g, [[1, 16], [31, 16], [26, 28], [6, 28]], 'N'); ell(g, 16, 16, 13, 3.6, 'L'); shade(g, 'N', 'n', 1); for (const [x, y] of [[10, 15], [18, 16], [22, 15]]) circ(g, x, y, 1.3, 'A'); for (const x of [10, 16, 22]) { cap(g, x, 10, x + 1, 4, .5, .5, 'K'); } outline(g); };
  M.arrowup = g => { poly(g, [[16, 2], [29, 15], [21, 15], [21, 30], [11, 30], [11, 15], [3, 15]], 'A'); shade(g, 'A', 'a', 1); outline(g); };
  M.swaparrow = g => { poly(g, [[3, 10], [20, 10], [20, 5], [29, 12], [20, 19], [20, 14], [3, 14]], 'A'); poly(g, [[29, 22], [12, 22], [12, 17], [3, 24], [12, 31], [12, 26], [29, 26]], 'L'); outline(g); };
  M.target = g => { circ(g, 16, 16, 13, 'R'); circ(g, 16, 16, 10, 'w'); circ(g, 16, 16, 7, 'R'); circ(g, 16, 16, 4, 'w'); circ(g, 16, 16, 1.6, 'R'); outline(g); };
  M.knife = g => { poly(g, [[4, 28], [22, 6], [27, 3], [26, 9], [8, 31]], 'K'); line(g, 6, 29, 24, 7, 'w'); cap(g, 4, 28, 1, 31, 2, 2, 'A'); outline(g); };
  M.wave = g => { for (let i = 0; i < 3; i++) for (let x = 1; x < 31; x++) { const y = 9 + i * 7 + Math.round(Math.sin(x * .5 + i) * 2.5); rect(g, x, y, 1, 3, i % 2 ? 'L' : 'A'); } outline(g); };
  M.mirror = g => { ell(g, 16, 13, 10, 11, 'L'); ring(g, 16, 13, 11, 'A', 2); cap(g, 16, 24, 16, 30, 2, 2, 'A'); put(g, 11, 6, ['w', 'ww', ' w']); outline(g); };
  M.tent = g => { poly(g, [[16, 3], [30, 28], [2, 28]], 'A'); for (let i = 0; i < 4; i++) poly(g, [[16, 3], [2 + i * 7 + 3.5, 28], [2 + i * 7 + 7, 28]], i % 2 ? 'R' : 'w'); poly(g, [[16, 14], [21, 28], [11, 28]], 'X'); outline(g); };
  M.camera = g => { rect(g, 3, 10, 26, 17, 'A'); rect(g, 8, 6, 8, 4, 'A'); circ(g, 16, 18, 6.5, 'X'); circ(g, 16, 18, 4, 'L'); dots(g, [[14, 16]], 'w'); rect(g, 23, 12, 3, 2, 'Y'); outline(g); };
  M.squarecell = g => { rect(g, 3, 3, 26, 26, 'G'); rect(g, 6, 6, 20, 20, 'L'); circ(g, 12, 12, 3.5, 'V'); for (const [x, y] of [[19, 10], [21, 19], [10, 21], [16, 16]]) ell(g, x, y, 2, 1.4, 'g'); outline(g); };
  M.blank = g => {};

  /* =========================================================
     카드별 그림 배정  id=모티프,색[,배지]
     배지: @S/@H/@C/@D = 문양, 그 밖은 글자
     ========================================================= */
  const JSPEC = `cyto=cell,teal capsid=phage,orange,@D hemo=rbc,red,@H nucleolus=nucleus,blue,@S chlorophyll=chloro,green,@C
jolly=duo,red,2 zany=triple,red,3 mad=dna,red,22 crazy=chain,red,5 droll=colony,red
sly=wall,blue,2 wily=scales,blue,3 clever=bilayer,blue,22 devious=para,blue,5 crafty=flag,blue
half=mini,orange,3 credit=bact,red,$ banner=fat,yellow summit=muscle,red,0 eightball=chromo,violet,8 misprint=glitch,pink,? fist=fist,orange chaos=dice,purple
abstract=multi,green delayed=spore,brown gros=banana,yellow even=chromo,blue,2 odd=chromo,red,3 scholar=scholar,green,A business=secret,yellow,$ supernova=burst,orange
ridebus=ribo,teal egg=platelet,pink,$ runner=fiber,red icecream=glyco,pink splash=splash,blue bluej=tube,yellow faceless=mask,grey superpos=atom,purple todo=clock,navy
cavendish=banana,lime,! redcard=rbcs,red,+ square=squarecell,green,4 walkie=signal,teal photo=camera,lime mailin=receptor,purple hallu=mush,violet fortune=ball,purple
juggler=endo,pink,+ drunkard=beaker,teal golden=cyano,yellow,$ popcorn=glucose,orange smiley=smile,yellow scary=syringe,blue ticket=atpase,orange swash=pirate,brown
chad=divide,purple,x2 moon=bee,gold green=mush,green parking=sleep,navy riffraff=swarm,grey stencil=empty,grey fourfing=frog,green,4 mime=mirror,purple dagger=knife,red
marble=fossil,grey loyalty=shield,blue,6 dusk=sunset,orange fibo=nautilus,brown steelj=castle,grey hack=divide,teal pareid=eye,purple space=radiation,lime burglar=thief,navy
board=eyes2,navy sixth=eye3,purple,6 constell=tree,green hiker=walk,orange sharp=peas,green madness=tumor,red seance=ghost,purple vampire=bat,red shortcut=synapse,yellow
hologram=tcell,blue cloud=chromo,teal,9 rocket=rocket,orange midas=atp,gold luchador=mask,red giftcard=gift,pink turtle=seed,brown erosion=bonehole,grey tomoon=sprout,green
stonej=fossil,brown luckycat=cat,orange bull=coin,yellow dietcola=bottle,red trading=swaparrow,teal flash=brain,pink trousers=vesicle,blue ramen=enzyme,orange seltzer=can,teal
castle=castle,brown bones=bone,grey acrobat=heart,red sock=neuron,yellow troub=bird,blue cert=scroll,yellow smeared=splash,purple throwback=fish,teal
roughgem=gem,orange,@D bloodst=gem,red,@H arrow=pollen,blue,@S onyx=gem,green,@C glassj=sponge,cyan showman=tent,pink flower=flower,pink merry=chomp,orange oops=dice,green,x2
idol=receptor,gold seeing=eyes2,purple matador=antibody,red satellite=lyso,navy cartom=flask,purple astro=micro,navy bootstr=budding,yellow,$
dnaj=dna,purple,x2 vagabond=hobo,brown baron=king,gold obelisk=pill,red baseball=squad,green ancient=archaea,brown campfire=fire,orange blueprint=phage,blue wee=mini,teal,2
hitroad=walk,orange,J duo=chromoN2,purple trio=chromoN3,red family=chromoN4,blue order=bases,teal tribe=tree,lime stuntman=vent,orange invisible=ghostcell,grey brainstorm=brain,purple
license=idcard,blue burnt=fire,red canio=cell,violet triboulet=mito,pink yorick=petri,red chicot=tardi,teal perkeo=soup,green
ribosome=ribo,orange lysosome=lyso,purple golgi=golgi,orange vacuole=vacuole,cyan centriole=centri,yellow peroxisome=perox,violet cilia=cilia,teal mucus=mucus,lime saliva=drop,cyan
yeast=budding,brown neuron=neuron,yellow tear=teareye,blue pollen=pollen,yellow spore=spore,green napump=pump,teal osmo=osmo,blue villi=villi,pink platelet2=platelet,red
mitosis=divide,green meiosis=meiosis,pink antibody=antibody,blue catalyst=enzyme,purple insulin=vial,teal stemcell=stem,pink symbiont=symb,teal adrenaline=bolt,yellow telomere=telo,purple
apoptosis=apop,red photosyn=sunleaf,green macrophage=mac,purple heartbeat=ecg,red chromatid=chromo,pink plasmid=plasmid,teal neural=net,purple
crispr=scissors,purple prion=prion,red selection=bird,brown genome=genome,teal virion=virusface,red gaia=earth,green cambrian=trilo,brown`;
  const parseSpec = s => { const o = {}; s.split(/\s+/).filter(Boolean).forEach(e => { const [id, v] = e.split('='); const [m, c, b] = v.split(','); o[id] = { m, c, b }; }); return o; };
  const JMAP = parseSpec(JSPEC);
  const PMAP = { p_high: 'ribo', p_pair: 'lyso', p_two: 'golgi', p_three: 'er', p_straight: 'mito', p_flush: 'chloro', p_full: 'nucleus', p_four: 'centri', p_sflush: 'vacuole', p_five: 'perox', p_fhouse: 'cytosk', p_ffive: 'endo' };
  const TMAP = parseSpec(`t_bonus=flask,blue,+ t_mult=syringe,red,+ t_wild=stem,pink t_glass=beaker,cyan t_steel=castle,grey t_stone=fossil,brown t_gold=atp,gold t_lucky=glitch,green
t_S=dropper,#4b57c9,@S t_H=dropper,#e0303f,@H t_C=dropper,#2e9c48,@C t_D=dropper,#ef8a1f,@D t_kill=skull,purple t_copy=divide,violet t_up=sprout,orange t_money=sunleaf,yellow
t_sell=mito,orange,$ t_joker=blob,green t_fool=brain,violet t_planet=micro,blue t_tarot=petri,pink t_wheel=dice,mint`);
  const SMAP = parseSpec(`s_familiar=divide,teal s_grim=skull,violet s_incant=plasmid,purple s_talisman=crown,gold s_aura=vesicle,pink s_wraith=fire,red s_sigil=stem,teal s_ouija=dna,blue
s_ecto=ghostcell,grey s_immolate=burst,red s_ankh=duo,teal s_dejavu=target,red s_hex=star,violet s_trance=drop,blue s_medium=ball,purple s_cryptid=card,teal s_soul=sun,gold s_hole=atom,navy`);
  const VMAP = parseSpec(`overstock=petri,teal clearance=coin,yellow,% liquid=drop,cyan,% hone=magnify,purple glow=star,lime surplus=dice,orange glut=dice,red crystal=tube,violet omen=ball,purple
telescope=micro,navy observ=micro,violet grabber=hand,orange nacho=hand,red wasteful=mucus,brown recyclo=swaparrow,green tarotm=flask,purple tarott=flask,violet planetm=mito,blue planett=nucleus,navy
seed=seed,green moneytree=sprout,gold blank=empty,grey antimatter=ghostcell,violet magic=petri,pink illusion=stem,pink hiero=bases,brown petro=fossil,brown director=camera,red retcon=clock,teal
brush=drop,pink palette=splash,violet`);
  const PKMAP = { standard: 'card', arcana: 'flask', celestial: 'mito', buffoon: 'smile', spectral: 'dna' };
  const RARC = { 1: '#3a7ae0', 2: '#2fae58', 3: '#e0453f', 4: '#9a4ae8' };
  const SUITC = { S: '#4b57c9', H: '#e0303f', C: '#2e9c48', D: '#ef8a1f' };
  M.gem = g => { poly(g, [[8, 5], [24, 5], [30, 12], [16, 29], [2, 12]], 'A'); poly(g, [[8, 5], [24, 5], [20, 12], [12, 12]], 'L'); line(g, 2, 12, 30, 12, 'a'); line(g, 12, 12, 16, 29, 'a'); line(g, 20, 12, 16, 29, 'a'); put(g, 10, 7, ['ww']); outline(g); };
  /* 문양 픽셀 */
  const PIP9 = {
    S: ['..kkkkk..', '.kLAAAAk.', 'kLwAAAAAk', 'kAAAaaAAk', 'kAAakkaAk', 'kAAakkaAk', 'kAAAaaAak', '.kAAAAak.', '..kkkkk..'],
    H: ['..kkkkk..', '.kAAAAAk.', 'kAwaaaAAk', 'kAaLLLaAk', 'kAaLLLaAk', 'kAaLLLaAk', 'kAAaaaAak', '.kAAAAak.', '..kkkkk..'],
    C: ['....kkkkk', '..kkAAALk', '.kAAAALAk', 'kAAAALAAk', 'kAAALAAk.', 'kAALAAAk.', 'kALAAkk..', '.kkkk....', 'k........'],
    D: ['k...k...k', '.k.kkk.k.', '..kAAAk..', '.kAwAAak.', 'kkAAaAAkk', '.kAAAaak.', '..kAaak..', '.k.kkk.k.', 'k...k...k'] };
  const PIP5 = { S: ['.kkk.', 'kAAAk', 'kAkAk', 'kAAAk', '.kkk.'], H: ['.kkk.', 'kAaAk', 'kaLak', 'kAaAk', '.kkk.'], C: ['..kkk', '.kALk', 'kALk.', 'kLkk.', 'k....'], D: ['k.k.k', '.kAk.', 'kAAAk', '.kAk.', 'k.k.k'] };
  const asGrid = rows => rows.map(r => [...r]);


  /* 다듬은 모티프 (덮어쓰기) */
  M.banana = g => { for (let i = 0; i <= 60; i++) { const t = i / 60, a = Math.PI * (.12 + .76 * t), x = 16 - Math.cos(a) * 14, y = 6 + Math.sin(a) * 18; circ(g, x, y, 1.2 + 3.6 * Math.sin(t * Math.PI), 'A'); }
    shade(g, 'A', 'a', 1); for (let i = 8; i <= 52; i++) { const t = i / 60, a = Math.PI * (.12 + .76 * t); dots(g, [[Math.round(16 - Math.cos(a) * 14), Math.round(6 + Math.sin(a) * 18 - 1.5)]], 'L'); }
    rect(g, 2, 6, 3, 3, 'n'); rect(g, 27, 7, 2, 2, 'n'); outline(g); };
  M.dna = g => { const X = (y, s) => 16 + s * Math.sin(y * .3 + .6) * 8.5, front = (y, s) => s * Math.cos(y * .3 + .6) > 0;
    for (let y = 2; y < 30; y += 2) { const x1 = X(y, 1), x2 = X(y, -1); if (Math.abs(x1 - x2) > 3.5) line(g, Math.min(x1, x2) + 1.5, y, Math.max(x1, x2) - 1.5, y, (y >> 1) % 2 ? 'Y' : 'G'); }
    for (const s of [1, -1]) for (let y = 0; y < 31; y++) if (!front(y, s)) cap(g, X(y, s), y + .5, X(y + 1, s), y + 1.5, 1, 1, 'a');
    for (const s of [1, -1]) for (let y = 0; y < 31; y++) if (front(y, s)) cap(g, X(y, s), y + .5, X(y + 1, s), y + 1.5, 1.3, 1.3, 'A'); outline(g); };
  M.chromoN = (g, o) => { const n = o.n || 2; const P = n === 2 ? [[9, 16, 5, 12]] .concat([[23, 16, 5, 12]]) : n === 3 ? [[9, 9, 3.4, 7], [23, 9, 3.4, 7], [16, 23, 3.4, 7]] : [[9, 9, 3.4, 7], [23, 9, 3.4, 7], [9, 23, 3.4, 7], [23, 23, 3.4, 7]];
    P.forEach(([x, y, w, h], i) => { const c = i % 2 ? 'L' : 'A', r = n === 2 ? 1.9 : 1.6; cap(g, x - w, y - h, x + w, y + h, r, r, c); cap(g, x + w, y - h, x - w, y + h, r, r, c); }); outline(g);
    P.forEach(([x, y]) => dots(g, [[x - 1, y], [x, y]], 'k')); };
  M.neuron = g => { for (const [x, y, a, b] of [[4, 3, 1, 8], [2, 16, 0, 21], [12, 1, 17, 0], [21, 4, 25, 3], [3, 3, 8, 0]]) { cap(g, 11, 11, x, y, 1.8, .7, 'A'); cap(g, x, y, a, b, .7, .6, 'A'); }
    circ(g, 11, 11, 7, 'A'); line(g, 15, 15, 27, 27, 'a'); for (let i = 0; i < 3; i++) { const t = .2 + i * .27, x0 = 15 + 12 * t, y0 = 15 + 12 * t; cap(g, x0, y0, x0 + 2, y0 + 2, 1.7, 1.7, 'L'); }
    for (const [x, y] of [[31, 26], [27, 31], [30, 30]]) { line(g, 27, 27, x, y, 'a'); dots(g, [[x, y]], 'Y'); }
    shade(g, 'A', 'a', 1); circ(g, 11, 11, 3, 'V'); circ(g, 10.5, 10.5, 1.2, 'v'); put(g, 7, 7, ['ww', 'w']); outline(g); };
  M.trilo = g => { ell(g, 16, 9, 11, 6, 'A'); for (let i = 0; i < 8; i++) { const y = 14 + i * 2, w = 11 - i * 1.1; rect(g, Math.round(16 - w), y, Math.round(w * 2), 2, i % 2 ? 'A' : 'L'); }
    rect(g, 13, 4, 6, 26, 'a'); for (let i = 0; i < 8; i++) rect(g, 13, 14 + i * 2, 6, 1, 'A'); poly(g, [[13, 30], [19, 30], [16, 32]], 'a'); circ(g, 9, 8, 1.6, 'k'); circ(g, 23, 8, 1.6, 'k'); dots(g, [[9, 7], [23, 7]], 'w'); outline(g); };

  /* =========================================================
     카드 그리기
     ========================================================= */
  const hashStr = s => { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0); };
  const MOTIFS = () => Object.keys(M).filter(k => !['blank', 'blob'].includes(k));
  function art(m, o) {
    const g = grid(32); let n = 0; const mm = /^(\w+?)(\d)$/.exec(m); if (mm && M[mm[1]] && !M[m]) { m = mm[1]; n = +mm[2]; }
    (M[m] || M.cell)(g, Object.assign({ n }, o || {})); outline(g); return g;
  }
  const tint = (c, t) => mix(PAPER, h2r(c), t);
  /* 둥근 배지 (오른쪽 아래) */
  function badge(S, b, ink, col) {
    if (!b) return; const cx = 53, cy = 67, r = 7.5;
    for (let y = cy - 9; y <= cy + 9; y++) for (let x = cx - 9; x <= cx + 9; x++) { const d = Math.hypot(x + .5 - cx, y + .5 - cy); if (d <= r - 1) S.set(x, y, mix(PAPER, WHITE, .5)); else if (d <= r) S.set(x, y, ink); }
    if (b[0] === '@') { const s = b[1]; S.sprite(asGrid(PIP9[s]), palOf(SUITC[s]), cx - 4, cy - 4, 1, inkOf(SUITC[s]), { pale: .3 }); return; }
    const sc = b.length === 1 ? 2 : 1; const w = textW(b, sc); S.text(b, Math.round(cx - w / 2), Math.round(cy - 2.5 * sc), ink, sc);
  }
  function labels(S, str, ink) { S.text(str, 5, 4, ink, 1); S.text(str, 5, 4, ink, 1, true); }
  function gems(S, n, col, ink) { for (let i = 0; i < n; i++) { const x0 = 56 - i * 6, y0 = 3; const D5 = ['..k..', '.kAk.', 'kAwAk', '.kAk.', '..k..']; S.sprite(asGrid(D5), palOf(col), x0, y0, 1, ink, { pale: .15 }); } }
  function sparkle(S, list, c) { list.forEach(([x, y]) => { S.set(x, y, c); S.set(x - 1, y, c); S.set(x + 1, y, c); S.set(x, y - 1, c); S.set(x, y + 1, c); }); }

  function joker(id, rar) {
    const sp = JMAP[id] || (() => { const ms = MOTIFS(), h = hashStr(id); return { m: ms[h % ms.length], c: Object.keys(COL)[h % 16] }; })();
    const col = colOf(sp.c), ink = inkOf(col), leg = rar === 4;
    const S = surface(leg ? tint('#c8a0ff', .16) : PAPER);
    if (leg) sparkle(S, [[10, 18], [55, 22], [8, 70], [56, 52]], h2r('#e0b030'));
    S.sprite(art(sp.m), palOf(col), 0, 13, 2, ink);
    labels(S, 'JOKER', ink); gems(S, rar || 1, RARC[rar || 1], ink); badge(S, sp.b, ink, col);
    return S.done();
  }
  function consumable(d) {
    const kind = d.kind; let sp, label, bg, pale = .55;
    if (kind === 'planet') { sp = { m: PMAP[d.id] || 'cell', c: d.col }; label = 'ORGANELLE'; bg = tint('#9ab8f0', .2); }
    else if (kind === 'tarot') { sp = TMAP[d.id] || { m: 'flask', c: d.col }; label = 'REAGENT'; bg = tint('#c8a0e8', .2); }
    else { sp = SMAP[d.id] || { m: 'dna', c: d.col }; label = 'MUTATION'; bg = tint('#60d0c0', .22); }
    let col = colOf(sp.c); if (lum(col) > 175) col = mix(col, DARK, .25);
    const ink = inkOf(kind === 'spectral' ? '#1a7a80' : kind === 'planet' ? mix(col, h2r('#3050a0'), .4) : mix(col, h2r('#6a3a9a'), .35));
    const S = surface(bg); S.sprite(art(sp.m), palOf(col), 0, 13, 2, ink, { pale });
    if (kind === 'spectral') sparkle(S, [[9, 17], [56, 24], [54, 72]], WHITE);
    labels(S, label, ink); badge(S, sp.b, ink, col);
    return S.done();
  }
  function voucher(id) {
    const sp = VMAP[id] || { m: 'ticket', c: 'gold' }; const col = colOf(sp.c), ink = inkOf(mix(col, h2r('#8a5a10'), .5));
    const S = surface(tint('#f0c040', .26)); S.sprite(art(sp.m), palOf(col), 0, 13, 2, ink, { pale: .55 });
    for (let y = 12; y < 78; y += 3) { S.set(4, y, mix(ink, PAPER, .5)); S.set(59, y, mix(ink, PAPER, .5)); }
    labels(S, 'VOUCHER', ink); badge(S, sp.b, ink, col);
    const cv = S.done(), c2 = cv.getContext('2d'); c2.globalCompositeOperation = 'destination-out'; c2.beginPath(); c2.arc(0, 44, 4.5, 0, 7); c2.arc(64, 44, 4.5, 0, 7); c2.fill(); return cv;
  }
  function pack(kind, colHex) {
    const col = h2r(colHex || '#5a8ad0'), ink = inkOf(col); const S = surface(tint(colHex, .22));
    for (let x = 0; x < 64; x++) { S.set(x, 6, ink); S.set(x, 81, ink); }
    S.sprite(art(PKMAP[kind] || 'card'), palOf(col), 0, 16, 2, ink, { pale: .5 });
    S.text('PACK', 5, 9, ink); S.text('PACK', 5, 9, ink, 1, true);
    const cv = S.done(), c2 = cv.getContext('2d'); c2.globalCompositeOperation = 'destination-out';
    for (let x = 0; x < 64; x += 4) { c2.beginPath(); c2.moveTo(x, 0); c2.lineTo(x + 4, 0); c2.lineTo(x + 2, 4); c2.fill(); c2.beginPath(); c2.moveTo(x, 88); c2.lineTo(x + 4, 88); c2.lineTo(x + 2, 84); c2.fill(); }
    return cv;
  }
  function back(colHex) {
    const col = h2r(colHex || '#2f8f96'), ink = inkOf(col), bg = mix(col, PAPER, .78); const S = surface(bg, { noLines: true });
    const ln = mix(col, bg, .45);
    for (let y = 0; y < 88; y++) for (let x = 0; x < 64; x++) if ((x + y) % 8 === 0 || (x - y + 800) % 8 === 0) S.set(x, y, ln);
    for (let y = 8; y < 80; y++) for (let x = 14; x < 50; x++) S.set(x, y, bg);
    for (let y = 10; y < 78; y++) { const a = y * .21, x1 = 32 + Math.sin(a) * 12, x2 = 32 - Math.sin(a) * 12, fr = Math.cos(a) > 0;
      if (y % 6 === 0) for (let x = Math.min(x1, x2) | 0; x <= Math.max(x1, x2); x++) S.set(x, y, mix(col, bg, .3));
      for (const [xx, f] of [[x1, fr], [x2, !fr]]) { S.set(Math.round(xx) - 1, y, ink); S.set(Math.round(xx), y, f ? mix(col, WHITE, .3) : col); S.set(Math.round(xx) + 1, y, ink); } }
    return S.done();
  }
  /* 그림 카드 인물 (22×28) */
  function facer(r) {
    const g = grid(22, 28);
    ell(g, 11, 22, 9.5, 7, 'A'); rect(g, 2, 22, 19, 6, 'A'); shade(g, 'A', 'a', 1); rect(g, 9, 17, 4, 11, 'C');
    circ(g, 11, 12, 6.6, 'E'); shade(g, 'E', 'e', 1);
    if (r === 11) { ell(g, 11, 7, 7.5, 3.6, 'A'); rect(g, 3, 7, 16, 2, 'a'); put(g, 7, 11, ['kk  kk', '', '', ' kkkk']); put(g, 5, 14, ['PP', '      ', '']); put(g, 15, 14, ['PP']); cap(g, 20, 27, 20, 12, .7, .7, 'q'); poly(g, [[18, 12], [22, 12], [20, 7]], 'K'); }
    else if (r === 12) { for (let y = 6; y < 22; y++) { if (y > 9) { g[y][3] = 'Y'; g[y][4] = y % 2 ? 'Y' : 'y'; g[y][18] = 'Y'; g[y][17] = y % 2 ? 'Y' : 'y'; } } ell(g, 11, 7, 7, 3, 'Y'); put(g, 6, 2, ['Y  Y  Y', 'YYYYYYYY'.slice(0, 7)]); put(g, 10, 3, ['R']); put(g, 8, 11, ['k   k', 'k   k', '', ' kRk']); put(g, 6, 14, ['P       P']); }
    else { poly(g, [[4, 8], [18, 8], [19, 1], [15, 4], [11, 0], [7, 4], [3, 1]], 'Y'); dots(g, [[11, 5]], 'R'); put(g, 7, 10, ['kk  kk']); ell(g, 11, 17, 6, 3.6, 'w'); put(g, 9, 15, ['kkkk']); rect(g, 2, 22, 2, 6, 'Y'); rect(g, 18, 22, 2, 6, 'Y'); }
    outline(g); return g;
  }
  const PIPS = { 2: [['C', 16], ['C', 63]], 3: [['C', 16], ['C', 40], ['C', 63]], 4: [['L', 16], ['R', 16], ['L', 63], ['R', 63]], 5: [['L', 16], ['R', 16], ['C', 40], ['L', 63], ['R', 63]],
    6: [['L', 16], ['R', 16], ['L', 40], ['R', 40], ['L', 63], ['R', 63]], 7: [['L', 16], ['R', 16], ['C', 28], ['L', 40], ['R', 40], ['L', 63], ['R', 63]], 8: [['L', 16], ['R', 16], ['C', 28], ['L', 40], ['R', 40], ['C', 52], ['L', 63], ['R', 63]],
    9: [['L', 16], ['R', 16], ['L', 32], ['R', 32], ['C', 40], ['L', 47], ['R', 47], ['L', 63], ['R', 63]], 10: [['L', 16], ['R', 16], ['C', 24], ['L', 32], ['R', 32], ['L', 47], ['R', 47], ['C', 55], ['L', 63], ['R', 63]] };
  const XS = { L: 17, C: 27, R: 38 };
  const ENHP = { bonus: '#cfe2ff', mult: '#ffd8d0', glass: '#dcf4ff', steel: '#cdd4de', stone: '#b4aea6', gold: '#ffe48a', lucky: '#dcf2c8' };
  const SEALC = { gold: '#ffc83a', red: '#e0303f', blue: '#3a7ae0', purple: '#9a4ae8' };
  function enhBg(S, e) {
    if (e === 'wild') { const cs = ['#ffd0d0', '#ffe6c8', '#fff6c0', '#dcf6cc', '#cce8ff', '#e0d4ff']; for (let y = 0; y < 88; y++) for (let x = 0; x < 64; x++) S.set(x, y, h2r(cs[Math.floor((x + y * .6) / 10) % 6])); return; }
    const base = h2r(ENHP[e]); for (let y = 0; y < 88; y++) for (let x = 0; x < 64; x++) S.set(x, y, y % 4 === 0 && e !== 'stone' ? mix(base, DARK, .05) : base);
    const ln = mix(base, DARK, .25);
    if (e === 'bonus' || e === 'mult') { for (let i = 8; i < 60; i += 8) for (const y of [2, 84]) { if (e === 'bonus') { S.set(i, y, ln); S.set(i - 1, y + 1, ln); S.set(i, y + 1, ln); S.set(i + 1, y + 1, ln); S.set(i, y + 2, ln); } else { S.set(i - 1, y, ln); S.set(i + 1, y, ln); S.set(i, y + 1, ln); S.set(i - 1, y + 2, ln); S.set(i + 1, y + 2, ln); } } }
    else if (e === 'glass') { for (let y = 0; y < 88; y++) for (let x = 0; x < 64; x++) { const v = ((x - y * .6) % 40 + 40) % 40; if (v < 3) S.set(x, y, WHITE); else if (v < 4) S.set(x, y, mix(base, WHITE, .6)); } }
    else if (e === 'steel') { for (let y = 0; y < 88; y++) for (let x = 0; x < 64; x++) { const q = y % 12, o = (Math.floor(y / 12) % 2) * 7, xx = (x + o) % 14; if ((q === 0 && xx < 7) || (xx === 0 && q < 6) || (xx === 7 && q >= 6) || (q === 6 && xx >= 7)) S.set(x, y, mix(base, WHITE, .5)); } }
    else if (e === 'gold') { for (let y = 0; y < 88; y++) for (let x = 0; x < 64; x++) { const v = ((x + y * .5) % 36 + 36) % 36; if (v < 2) S.set(x, y, mix(base, WHITE, .7)); } }
    else if (e === 'lucky') { for (let y = 10; y < 84; y += 18) for (let x = 6 + (y % 36 ? 9 : 0); x < 60; x += 18) { const c = mix(base, h2r('#3a9a3a'), .45); [[0, -2], [-2, 0], [2, 0], [0, 2], [-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => S.set(x + a, y + b, c)); S.set(x + 1, y + 3, c); } }
    else if (e === 'stone') { for (let y = 0; y < 88; y++) for (let x = 0; x < 64; x++) { const h = hashStr((x >> 1) + ',' + (y >> 1)) % 100; if (h < 12) S.set(x, y, mix(base, DARK, .18)); else if (h > 93) S.set(x, y, mix(base, WHITE, .3)); } }
  }
  function seal(S, s) { if (!s) return; const c = h2r(SEALC[s] || '#ffc83a'), ink = inkOf(c); for (let y = 36; y < 53; y++) for (let x = 0; x < 15; x++) { const d = Math.hypot(x + .5 - 7.5, y + .5 - 44.5); if (d <= 5) S.set(x, y, d > 4 ? ink : d < 1.6 ? mix(c, WHITE, .6) : c); } S.set(6, 42, WHITE); }
  function playing(r, s, enh, sl) {
    const S = surface(PAPER, { noLines: !!enh }); if (enh) enhBg(S, enh);
    if (enh === 'stone') { const ink = h2r('#4a443e'); const g = art('fossil'); S.sprite(g, palOf('#8a8078'), 0, 12, 2, ink, { pale: .35, paper: h2r('#b4aea6') }); seal(S, sl); return S.done(); }
    const col = h2r(SUITC[s]), ink = inkOf(col), pal = palOf(col), lab = r === 14 ? 'A' : r === 13 ? 'K' : r === 12 ? 'Q' : r === 11 ? 'J' : String(r);
    S.text(lab, 3, 4, ink, 2); S.text(lab, 3, 4, ink, 2, true);
    const p5 = asGrid(PIP5[s]); S.sprite(p5, pal, 4, 16, 1, ink, { pale: .3 }); S.sprite(p5.map(rw => rw.slice().reverse()), pal, 55, 67, 1, ink, { pale: .3, flip: true });
    const p9 = asGrid(PIP9[s]);
    if (r <= 10) for (const [c, y] of PIPS[r]) S.sprite(y > 44 ? p9.map(rw => rw.slice().reverse()) : p9, pal, XS[c], y, 1, ink, { pale: .3, flip: y > 44 });
    else if (r === 14) { for (let a = 0; a < 24; a++) { const t = a / 24 * 6.283; S.set(Math.round(32 + Math.cos(t) * 20), Math.round(44 + Math.sin(t) * 20), mix(col, PAPER, .45)); } S.sprite(p9, pal, 23, 35, 2, ink, { pale: .3 }); }
    else { const fg = facer(r); S.sprite(fg, pal, 10, 16, 2, ink, { pale: .45 }); S.sprite(p5, pal, 29, 63, 1, ink, { pale: .2 }); }
    seal(S, sl); return S.done();
  }
  return { joker, consumable, voucher, pack, back, playing, art, M, JMAP };
})();
