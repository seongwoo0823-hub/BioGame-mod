/* BIOGENESIS — 픽셀 아트 생성기
 * 모든 그림은 이 파일이 실제 픽셀 단위로 만든다(외부 이미지 없음).
 * 모양 함수(픽셀 좌표 → 재질) + 3~4단 명암 + 경계 디더링 + 1px 외곽선 → 저해상도 캔버스.
 * 같은 크기 규칙(1 픽셀 = 화면 1 픽셀 × 정수 배율)으로 일관된 밀도를 유지한다.
 */
(() => {
  'use strict';
  const BG = window.BG;
  const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const toHex = (r, g, b) => '#' + [r, g, b].map(v => Math.max(0, Math.min(255, v | 0)).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, t) => { const A = hex(a), B = hex(b); return toHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); };
  // 기본 색 하나로 어두움→밝음 4단 색 만들기 (그림자는 보라 쪽으로 기울여 Cute-Dark 톤 통일)
  const ramp = base => [mix(mix(base, '#000000', .55), '#2a0a4a', .25), mix(base, '#1a0a2a', .22), base, mix(base, '#fffbe8', .55)];
  BG.ramp = ramp; BG.mix = mix;
  const OUT = '#0b0714';

  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  // 픽셀 스프라이트 만들기
  function build(w, h, fn, pal, opt = {}) {
    const N = w * h, mat = new Array(N).fill(0), cx = opt.cx != null ? opt.cx : w / 2, cy = opt.cy != null ? opt.cy : h / 2;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const m = fn(x + .5 - cx, y + .5 - cy, x, y); if (m) mat[y * w + x] = m; }
    // 가장자리까지 거리(명암용)
    const depth = new Int16Array(N).fill(0), q = [];
    for (let i = 0; i < N; i++) if (mat[i]) { const x = i % w, y = (i / w) | 0; if (x === 0 || y === 0 || x === w - 1 || y === h - 1 || !mat[i - 1] || !mat[i + 1] || !mat[i - w] || !mat[i + w]) { depth[i] = 1; q.push(i); } }
    for (let k = 0; k < q.length; k++) { const i = q[k], x = i % w, y = (i / w) | 0; for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1]) if (j >= 0 && mat[j] && !depth[j]) { depth[j] = depth[i] + 1; q.push(j); } }
    const c = canvas(w, h), x2 = c.getContext('2d'), img = x2.createImageData(w, h), d = img.data;
    const R = Math.max(w, h) / 2, light = opt.light || [-.55, -.8];
    const set = (i, col) => { const [r, g, b] = hex(col); d[i * 4] = r; d[i * 4 + 1] = g; d[i * 4 + 2] = b; d[i * 4 + 3] = 255; };
    for (let i = 0; i < N; i++) {
      const m = mat[i]; if (!m) continue; const p = pal[m]; if (!p) continue;
      if (typeof p === 'string') { set(i, p); continue; }
      const x = i % w, y = (i / w) | 0, nx = (x + .5 - cx) / R, ny = (y + .5 - cy) / R;
      const dir = (nx * light[0] + ny * light[1]); // -1..1
      const dep = Math.min(1, (depth[i] - 1) / (opt.soft || 3));
      let v = .5 + dir * .55 + dep * .35 - (depth[i] === 1 ? .25 : 0);
      const n = p.length - 1;
      let fi = v * n; if (((x + y) & 1) && fi % 1 > .42 && fi % 1 < .58) fi += .5; // 경계 디더
      let ti = Math.max(0, Math.min(n, Math.floor(fi)));
      if (ti === n && !(dir > .55 && depth[i] >= 2)) ti = n - 1; // 가장 밝은 색은 빛 받는 곳만
      set(i, p[ti]);
    }
    if (!opt.noOutline) {
      const oc = opt.outline || OUT;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (mat[i]) continue;
        if ((x > 0 && mat[i - 1]) || (x < w - 1 && mat[i + 1]) || (y > 0 && mat[i - w]) || (y < h - 1 && mat[i + w])) set(i, oc); }
    }
    x2.putImageData(img, 0, 0);
    return c;
  }
  function whiteOf(src, col = '#ffffff') { const c = canvas(src.width, src.height), x = c.getContext('2d'); x.drawImage(src, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); return c; }
  const E = (x, y, rx, ry) => (x * x) / (rx * rx) + (y * y) / (ry * ry);

  // ───────── 스프라이트 정의 ─────────
  // anims: {이름: 프레임 수}, fn(x, y, anim, f, n) → 재질 문자
  const DEF = {};
  // CELL-01: 기본 세포
  DEF.cell01 = {w: 26, h: 26, anims: {idle: 4, walk: 4, atk: 2, dash: 2, hit: 1}, eyes: {x: 0, y: -2, gap: 3.5, s: 1}, shadow: 9,
    pal: {b: ['#16506a', '#2186a6', '#4fc6e4', '#c6f8ff'], n: ['#2a1d66', '#4a36a6', '#7e6ae0'], k: '#d8ccff', s: '#ffd36e', f: '#9ff3ff', r: '#ff9ac0'},
    fn(x, y, a, f, n) {
      const ph = f / n * BG.TAU;
      let rx = 9, ry = 9;
      if (a === 'idle') { rx += Math.sin(ph) * .5; ry -= Math.sin(ph) * .5; }
      if (a === 'walk') { rx += Math.sin(ph) * 1; ry -= Math.sin(ph) * 1; }
      if (a === 'atk') { rx += f ? .5 : 1.5; ry += f ? .5 : 1.5; }
      if (a === 'dash') { rx = 11.5; ry = 6.5; }
      if (a === 'hit') { rx = 10; ry = 8; }
      const ang = Math.atan2(y, x), wob = 1 + Math.sin(ang * 3 + ph) * .04;
      const e = E(x, y, rx * wob, ry * wob);
      if (e <= 1) {
        if (E(x - 2.5, y - 2.5, 3.4, 2.8) <= 1) return E(x - 1.5, y - 2, 1.1, 1.1) <= 1 ? 'k' : 'n';
        if ((Math.round(x) === 5 && Math.round(y) === -2) || (Math.round(x) === -5 && Math.round(y) === 3) || (Math.round(x) === 4 && Math.round(y) === 4)) return 's';
        if (Math.abs(Math.round(x) + 6) <= 0 && Math.round(y) === 1) return 'r';
        return 'b';
      }
      // 섬모: 몸 둘레 바깥 1~2px, 프레임마다 깜빡이며 흔들림
      if (e <= 1.45 && a !== 'dash') { const k = Math.round((ang + Math.PI) / BG.TAU * 16); if ((k + f) % 2 === 0 && e > 1.12) return 'f'; }
      return 0;
    }};
  // 변이 세균 (추적형)
  DEF.mbac = {w: 24, h: 16, anims: {walk: 4, atk: 2}, eyes: {x: 4, y: -1, gap: 2.5, s: 1}, shadow: 7,
    pal: {b: ['#244a22', '#3f8a36', '#7fcc4e', '#d8ff9a'], s: '#c050a0', f: '#8fd45a', m: '#1a0a12'},
    fn(x, y, a, f, n) {
      const ph = f / n * BG.TAU;
      const L = 7, T = 4.2 + (a === 'atk' && f === 0 ? .8 : 0);
      const ax = Math.max(-L, Math.min(L, x)) ; const d = Math.hypot(x - ax, y);
      if (x > -L - T && d <= T) {
        if ((Math.round(x) === -2 && Math.round(y) === -2) || (Math.round(x) === 1 && Math.round(y) === 2) || (Math.round(x) === -5 && Math.round(y) === 1)) return 's';
        if (a === 'atk' && f === 0 && x > 7 && Math.abs(y - 1) < 1.2) return 'm';
        return 'b';
      }
      if (x < -L - 2 && x > -12) { const wy = Math.sin(x * .9 + ph) * 2; if (Math.abs(y - wy) < .8) return 'f'; }
      return 0;
    }};
  // 단백질 포식체 (돌진형)
  DEF.prot = {w: 26, h: 26, anims: {walk: 4, atk: 2, charge: 2}, eyes: {x: 0, y: -3, gap: 3, s: 1, angry: true}, shadow: 9,
    pal: {b: ['#5e1e14', '#a8402a', '#ea8448', '#ffd0a0'], p: ['#3a120c', '#7a2a1a', '#c0583a'], m: '#1a0508', t: '#fff4e0'},
    fn(x, y, a, f, n) {
      const ph = f / n * BG.TAU, r = 7.5 + (a === 'charge' ? (f ? 1 : -.5) : Math.sin(ph) * .4);
      const d = Math.hypot(x, y), ang = Math.atan2(y, x);
      const spike = Math.pow(Math.max(0, Math.cos(ang * 8 + (a === 'walk' ? ph * .25 : 0))), 6) * 4;
      if (d <= r) {
        const open = a === 'atk' ? (f ? 1.5 : 3.2) : 1;
        if (y > 1 && y < 2 + open && Math.abs(x) < 4.5 - (y - 1) * .4) return (Math.abs(x) % 2 < 1 && (y < 2.2 || y > 1 + open)) ? 't' : 'm';
        return 'b';
      }
      if (d <= r + spike) return 'p';
      return 0;
    }};
  // 점액 괴물 (분열형)
  DEF.slime = {w: 24, h: 20, anims: {walk: 4}, eyes: {x: 0, y: -1, gap: 3, s: 1}, shadow: 9, cy: 11,
    pal: {b: ['#341648', '#622a80', '#a255cc', '#ecc4ff'], s: '#ecc4ff', d: '#4a1e64'},
    fn(x, y, a, f, n) {
      const ph = f / n * BG.TAU, sq = Math.sin(ph);
      const rx = 9 + sq * 1.2, ry = 7.5 - sq * 1.2;
      if (y <= 5 && E(x, y - 1, rx, ry) <= 1) { if (E(x + 4, y + 2, 1.3, 1.3) <= 1 || E(x - 3, y + 4, .9, .9) <= 1) return 's'; return 'b'; }
      if (y > 5 && y < 7 && Math.abs(x) < rx - .5) return 'b';
      if (y >= 7 && y < 8.5 && (Math.abs(x + 5) < 1 || Math.abs(x - 3 - (f % 2)) < 1)) return 'd';
      return 0;
    }};
  DEF.slimeS = {w: 16, h: 14, anims: {walk: 4}, eyes: {x: 0, y: 0, gap: 2, s: 1}, shadow: 6, cy: 7.5,
    pal: DEF.slime.pal,
    fn(x, y, a, f, n) { const sq = Math.sin(f / n * BG.TAU); if (y <= 3.5 && E(x, y, 6 + sq, 4.8 - sq) <= 1) return E(x + 2.5, y + 1.5, .9, .9) <= 1 ? 's' : 'b'; if (y > 3.5 && y < 5 && Math.abs(x) < 5) return 'b'; return 0; }};
  // 폭발 소포 (자폭형)
  DEF.vesi = {w: 18, h: 18, anims: {walk: 4, fuse: 2}, eyes: {x: 0, y: -1, gap: 2.5, s: 1}, shadow: 6,
    pal: {b: ['#5a4c1a', '#a89034', '#ecd868', '#fffbd0'], c: '#ff6a3a', w: '#ffffff', r: '#ff2a2a'},
    fn(x, y, a, f, n) {
      const ph = f / n * BG.TAU, r = 6 + (a === 'fuse' ? f * .8 : Math.sin(ph) * .4);
      const d = Math.hypot(x, y);
      if (d <= r) { if (Math.hypot(x - 1, y - 2.5) <= (a === 'fuse' ? 2.4 : 1.6 + Math.sin(ph) * .4)) return a === 'fuse' ? (f ? 'w' : 'r') : 'c'; return 'b'; }
      return 0;
    }};
  // 세포막 파괴자 (원거리·방어형, 특수)
  DEF.mbreak = {w: 30, h: 26, anims: {walk: 4, atk: 2, guard: 1}, eyes: {x: 0, y: -2, gap: 3, s: 1, angry: true}, shadow: 10,
    pal: {b: ['#1a343e', '#2a6470', '#55a6a6', '#c0f2e8'], p: ['#341a2a', '#74345a', '#c06690'], c: '#9dff6a', a: ['#0e1e26', '#1e3e48', '#3a6a74']},
    fn(x, y, a, f, n) {
      const ph = f / n * BG.TAU;
      const hx = Math.max(Math.abs(x) * .87 + Math.abs(y) * .5, Math.abs(y));
      if (hx <= 8) { if (hx >= 6.6) return 'a'; if (Math.hypot(x + 3, y - 3) <= 1.3 || Math.hypot(x - 3.5, y - 2) <= 1) return 'c'; return 'b'; }
      const open = a === 'atk' ? (f ? 3 : 1.5) : (a === 'guard' ? 0 : 1 + Math.sin(ph) * .5);
      for (const k of [-1, 1]) {
        const px = x * k - 11, py = y + 1;
        if (Math.hypot(px, py - open) <= 2.6 && py < open + 1) return 'p';
        if (Math.hypot(px, py + open) <= 2.6 && py > -open - 1) return 'p';
        if (x * k > 7 && x * k < 10 && Math.abs(y + 1) < 1.2) return 'p';
      }
      return 0;
    }};
  // 비정상 분열체 (소환형, 특수)
  DEF.adiv = {w: 34, h: 26, anims: {walk: 4, atk: 2}, eyes: {x: 0, y: -2, gap: 4, s: 1}, shadow: 11,
    pal: {b: ['#521838', '#983666', '#de6e9e', '#ffc8e0'], n: ['#2a1050', '#4a2a8a', '#7a5ac0'], s: '#fff0a0'},
    fn(x, y, a, f, n) {
      const ph = f / n * BG.TAU, sep = 5 + Math.sin(ph) * 1 + (a === 'atk' ? 2 : 0), r = 8;
      const dl = Math.hypot(x + sep, y), dr = Math.hypot(x - sep, y);
      if (dl <= r || dr <= r) {
        if (Math.hypot(x + sep + 1, y + 2) <= 2.6 || Math.hypot(x - sep - 1, y + 2) <= 2.6) return 'n';
        if (Math.abs(x) < .8 && Math.abs(y) < 5 && (Math.round(y) % 2 === 0)) return 's';
        return 'b';
      }
      return 0;
    }};
  // 중간 보스: 세포 분열 폭주체
  const boss1pal = {b: ['#113228', '#1a6048', '#36a272', '#9ff0c0'], x: '#ff5a8a', f: '#e8fff0', n: ['#18204a', '#2c3c8a', '#5a72d0']};
  const boss1fn = (x, y, a, f, n) => {
    const ph = f / n * BG.TAU, sep = 11 + Math.sin(ph) * 1.5 + (a === 'atk' ? 3 : 0), r = 17 + Math.sin(ph * 2) * .4;
    const dl = Math.hypot(x + sep, y), dr = Math.hypot(x - sep, y);
    if (dl <= r || dr <= r) {
      if (Math.hypot(x + sep + 3, y + 4) <= 5 || Math.hypot(x - sep - 3, y + 4) <= 5) return 'n';
      // 가운데 염색체 X
      if (Math.abs(x) < 4 && Math.abs(y) < 12) { const yy = ((y + 12) % 8) - 4; if (Math.abs(Math.abs(x) - Math.abs(yy) * .6) < .8) return 'x'; }
      // 방추사
      if (Math.abs(y) < 14 && Math.abs(Math.abs(y) - (Math.abs(x) - 4) * .45) < .5 && Math.abs(x) > 4 && Math.abs(x) < sep + 8 && f % 2 === 0) return 'f';
      return 'b';
    }
    return 0;
  };
  DEF.boss1 = {w: 64, h: 52, anims: {walk: 4, atk: 2}, eyes: {x: 0, y: -8, gap: 6, s: 2, angry: true}, shadow: 26, pal: boss1pal, fn: boss1fn};
  DEF.boss1r = {w: 64, h: 52, anims: {walk: 4, atk: 2}, eyes: DEF.boss1.eyes, shadow: 26, pal: {...boss1pal, b: ['#3a0e1a', '#7a1a36', '#d04060', '#ffb0c0']}, fn: boss1fn};
  // 챕터 보스: 비정상 분열 세포
  const boss2pal = {b: ['#140a22', '#2e1c48', '#553a7e', '#9a78c8'], v: '#ff4ab0', p: ['#280c1c', '#661c3c', '#b03a6a'], f: ['#140a22', '#341e4e', '#6a4a90'], e: '#0b0714'};
  const boss2fn = (x, y, a, f, n) => {
    const ph = f / n * BG.TAU, ang = Math.atan2(y, x), d = Math.hypot(x, y + 2);
    const r = 23 + Math.sin(ang * 5 + ph) * 1.5 + (a === 'atk' ? 2 : 0);
    if (d <= r) {
      // 핏줄처럼 빛나는 무늬
      const vv = Math.sin(ang * 7 + d * .5 + ph) ; if (d > 12 && d < r - 2 && Math.abs(vv) < .08) return 'v';
      if (Math.hypot(x, y + 2) <= 11) return 'e';
      return 'b';
    }
    // 왕관 가시
    if (y < -10) { const sp = Math.pow(Math.max(0, Math.cos(ang * 6)), 8) * 9; if (d <= r + sp && ang < -.4 && ang > -2.75) return 'p'; }
    // 아래 촉수
    if (y > 12) for (let i = -3; i <= 3; i++) { const tx = i * 6.5 + Math.sin(y * .35 + ph + i) * 2; if (Math.abs(x - tx) < 1.8 - (y - 12) * .05 && y < 31 - Math.abs(i) * 2) return 'f'; }
    return 0;
  };
  DEF.boss2 = {w: 80, h: 72, cy: 34, anims: {walk: 4, atk: 2}, eyes: null, bigEye: true, shadow: 30, pal: boss2pal, fn: boss2fn};
  DEF.boss2r = {w: 80, h: 72, cy: 34, anims: {walk: 4, atk: 2}, eyes: null, shadow: 30, pal: {...boss2pal, b: ['#2a0610', '#5a1022', '#a02a44', '#ff8aa0'], v: '#ffe04a'}, fn: boss2fn};

  // 작은 물체
  const orb = (cols) => ({anims: {i: 2}, pal: {b: cols, h: '#ffffff'}, fn(x, y, a, f) { const d = Math.hypot(x, y); return d <= this.r - f * .3 ? 'b' : 0; }});
  DEF.orbP = {w: 7, h: 7, r: 3, ...orb(['#1a6a8a', '#3ac8e8', '#a8f4ff', '#ffffff'])}; DEF.orbP.fn = function (x, y, a, f) { return Math.hypot(x, y) <= 2.8 - f * .3 ? 'b' : 0; };
  DEF.orbE = {w: 7, h: 7, anims: {i: 2}, pal: {b: ['#6a1240', '#d0306e', '#ff8ac0', '#ffffff']}, fn: (x, y, a, f) => Math.hypot(x, y) <= 2.8 - f * .3 ? 'b' : 0};
  DEF.orbG = {w: 7, h: 7, anims: {i: 2}, pal: {b: ['#2a5a10', '#6ac030', '#c8ff7a', '#ffffff']}, fn: (x, y, a, f) => Math.hypot(x, y) <= 2.8 - f * .3 ? 'b' : 0};
  DEF.orbF = {w: 7, h: 7, anims: {i: 2}, pal: {b: ['#7a2a08', '#e06a1a', '#ffc060', '#ffffff']}, fn: (x, y, a, f) => Math.hypot(x, y) <= 2.8 - f * .3 ? 'b' : 0};
  DEF.orbBig = {w: 11, h: 11, anims: {i: 2}, pal: {b: ['#4a0e3a', '#a02a70', '#f070b0', '#ffe0f0']}, fn: (x, y, a, f) => Math.hypot(x, y) <= 4.6 - f * .4 ? 'b' : 0};
  DEF.xp = {w: 7, h: 7, anims: {i: 4}, pal: {b: ['#4a6a10', '#9ad030', '#e8ff8a', '#ffffff']}, fn: (x, y, a, f) => (Math.abs(x) + Math.abs(y) <= 2.6 + (f === 1 ? .5 : 0)) ? 'b' : 0};
  DEF.xpBig = {w: 9, h: 9, anims: {i: 4}, pal: {b: ['#6a4a10', '#d0a030', '#ffe88a', '#ffffff']}, fn: (x, y, a, f) => (Math.abs(x) + Math.abs(y) <= 3.6 + (f === 1 ? .5 : 0)) ? 'b' : 0};
  DEF.coin = {w: 9, h: 9, anims: {i: 4}, pal: {b: ['#6a2e10', '#d06a2a', '#ffb070', '#fff0d8'], s: '#5a1e08'},
    fn(x, y, a, f) { const sx = [1, .6, .2, .6][f]; const h = Math.max(Math.abs(x / sx) * .87 + Math.abs(y) * .5, Math.abs(y)); return h <= 3.4 ? (h < 1.2 && sx > .5 ? 's' : 'b') : 0; }};
  DEF.heart = {w: 11, h: 10, anims: {i: 2}, pal: {b: ['#6a0e2a', '#d02a50', '#ff7a98', '#ffe0e8'], n: '#ffd0e0'},
    fn(x, y, a, f) { const r = 4 + f * .3; return Math.hypot(x, y) <= r ? (Math.hypot(x - 1, y - .5) <= 1.3 ? 'n' : 'b') : 0; }};
  // HUD 체력 세포
  DEF.hp = {w: 11, h: 11, anims: {full: 1, half: 1, empty: 1}, pal: {b: ['#7a0e30', '#e0305a', '#ff8aa8', '#ffe8ee'], e: ['#1a0e22', '#2a1a36', '#3a2a4a'], n: '#ffd0e0'},
    fn(x, y, a) { const d = Math.hypot(x, y); if (d > 4.5) return 0; if (a === 'empty') return 'e'; if (a === 'half' && x > 0) return 'e'; return Math.hypot(x + 1, y + 1) <= 1.2 ? 'n' : 'b'; }};
  // 상자·포탈받침·제단·우물
  DEF.chest = {w: 20, h: 16, anims: {shut: 1, open: 1}, shadow: 9, pal: {b: ['#2a1a40', '#4a3070', '#7a58b0', '#c8b0f0'], g: ['#6a4a10', '#d0a030', '#ffe070', '#fff8c0'], k: '#ffffff', i: '#9ff3ff'},
    fn(x, y, a) { if (a === 'open' && y < -2) return (Math.abs(x) < 8 && y > -7 && y < -3) ? 'b' : 0; if (Math.abs(x) <= 8.5 && y >= -6 && y <= 6) { if (Math.abs(y + 1) < 1 || Math.abs(x) > 7.5) return 'g'; if (Math.abs(x) < 1.5 && Math.abs(y - 1) < 1.5) return 'k'; if (a === 'open' && y < 0 && Math.abs(x) < 6) return 'i'; return 'b'; } return 0; }};
  DEF.ped = {w: 22, h: 12, anims: {i: 1}, shadow: 0, pal: {b: ['#1e1a38', '#3a3466', '#6a62a8', '#b8b0ee']}, fn: (x, y) => (E(x, y, 10, 5) <= 1 ? 'b' : 0)};
  DEF.pool = {w: 44, h: 26, anims: {i: 4}, shadow: 0, pal: {b: ['#2a1046', '#4a2070', '#6a3a9a', '#a070d0'], w: ['#7a1a4a', '#d0407a', '#ff8ab8', '#ffe0f0']},
    fn(x, y, a, f) { const e = E(x, y, 20, 11); if (e > 1) return 0; if (e > .7) return 'b'; return 'w'; }};
  DEF.altar = {w: 24, h: 24, anims: {i: 4}, shadow: 10, pal: {b: ['#1a1428', '#3a2e56', '#625290', '#b0a0e0'], v: '#7affd0', g: '#ff4ab0'},
    fn(x, y, a, f) { if (y > 2 && Math.abs(x) < 9 && y < 10) return Math.abs(y - 6) < .7 ? 'v' : 'b'; if (y <= 2 && Math.abs(x) < 3 && y > -8) return 'b'; if (Math.hypot(x, y + 10) < 3 + (f % 2) * .4) return 'g'; return 0; }};

  // 장식 소기관 (바닥 위, 충돌 없음)
  DEF.dMito = {w: 22, h: 14, anims: {i: 1}, pal: {b: ['#5a1e10', '#a8442a', '#e88050', '#ffd0a8'], c: '#5a1e10'},
    fn(x, y) { if (E(x, y, 9.5, 5) > 1) return 0; if (E(x, y, 7.5, 3.2) <= 1 && Math.abs(Math.sin(x * .9)) < .25) return 'c'; return 'b'; }};
  DEF.dRibo = {w: 14, h: 12, anims: {i: 1}, pal: {b: ['#3a2a10', '#8a6a2a', '#d8b060', '#fff0c0']},
    fn(x, y) { for (const [a, b] of [[-3, -2], [2, -3], [3, 2], [-2, 3], [0, 0]]) if (Math.hypot(x - a, y - b) <= 1.8) return 'b'; return 0; }};
  DEF.dGolgi = {w: 22, h: 14, anims: {i: 1}, pal: {b: ['#2a1a50', '#4a3490', '#7a62d0', '#c8b8ff']},
    fn(x, y) { for (let i = 0; i < 3; i++) { const yy = y + 4 - i * 3.5 + x * x * .03; if (Math.abs(yy) < 1.1 && Math.abs(x) < 9 - i) return 'b'; } return 0; }};
  DEF.dVes = {w: 10, h: 10, anims: {i: 1}, pal: {b: ['#1a3a4a', '#2a6a80', '#5ab0c8', '#d0f4ff']}, fn: (x, y) => (Math.hypot(x, y) <= 3.6 ? 'b' : 0)};
  DEF.dER = {w: 28, h: 12, anims: {i: 1}, pal: {b: ['#1a2a40', '#2a4a70', '#4a7ab0', '#a8d0ff'], r: '#d8b060'},
    fn(x, y) { const yy = Math.sin(x * .45) * 2.2; if (Math.abs(y - yy) < 1.4 && Math.abs(x) < 12) return (Math.round(x) % 3 === 0 && y < yy) ? 'r' : 'b'; return 0; }};

  // ───────── 아이템 아이콘 (16×16) ─────────
  const ICON = {
    oval: (x, y) => { const e = E(x, y, 6.5, 4); if (e > 1) return 0; return (E(x, y, 4.5, 2) <= 1 && Math.abs(Math.sin(x * 1.1)) < .3) ? 'd' : 'b'; },
    dots: (x, y) => { for (const [a, b] of [[-3, -2], [2, -3], [3, 2], [-2, 3]]) if (Math.hypot(x - a, y - b) <= 2) return 'b'; return 0; },
    ring: (x, y) => { const d = Math.hypot(x, y); return d <= 6.5 && d >= 4 ? 'b' : (d < 2 ? 'd' : 0); },
    drop: (x, y) => { const d = Math.hypot(x, y - 1.5); return (d <= 4.5 || (y < -1 && Math.abs(x) < (y + 7) * .6)) && y > -7 ? 'b' : 0; },
    leaf: (x, y) => { const e = E(x, y, 6.5, 4); if (e > 1) return 0; return Math.abs(y) < .6 ? 'd' : (Math.round(x) % 3 === 0 && Math.abs(y) < 3 ? 'd' : 'b'); },
    bolt: (x, y) => { const t = Math.abs(x + y * .4 - (y < 0 ? 1.5 : -1.5)); return Math.abs(y) < 7 && t < 1.6 ? 'b' : 0; },
    yshape: (x, y) => { if (y > 0 && Math.abs(x) < 1.3 && y < 7) return 'b'; if (y <= 0 && y > -7 && (Math.abs(x - y * .8) < 1.3 || Math.abs(x + y * .8) < 1.3)) return 'b'; return 0; },
    helix: (x, y) => { if (Math.abs(y) > 7) return 0; const a = Math.sin(y * .7) * 4.5; if (Math.abs(x - a) < 1.2) return 'b'; if (Math.abs(x + a) < 1.2) return 'd'; if (Math.round(y) % 3 === 0 && Math.abs(x) < Math.abs(a)) return 'd'; return 0; },
    tail: (x, y) => { if (Math.hypot(x + 3, y) <= 3.5) return 'b'; if (x > 0 && x < 7 && Math.abs(y - Math.sin(x * 1.2) * 2) < .9) return 'd'; return 0; },
    hair: (x, y) => { const e = E(x, y, 5, 3.5); if (e <= 1) return 'b'; const a = Math.atan2(y, x); if (e < 2 && Math.round((a + 4) * 3) % 2 === 0) return 'd'; return 0; },
    wave: (x, y) => { for (let i = -1; i <= 1; i++) { if (Math.abs(y - i * 4 - Math.sin(x * .7) * 1.5) < 1 && Math.abs(x) < 7) return i ? 'b' : 'd'; } return 0; },
    stack: (x, y) => { for (let i = 0; i < 3; i++) { const yy = y + 4 - i * 4 + x * x * .04; if (Math.abs(yy) < 1.2 && Math.abs(x) < 7 - i) return 'b'; } return 0; },
    burst: (x, y) => { const d = Math.hypot(x, y), a = Math.atan2(y, x); return d <= 2.5 ? 'd' : (d <= 3 + Math.pow(Math.max(0, Math.cos(a * 4)), 4) * 4 ? 'b' : 0); },
    cross: (x, y) => ((Math.abs(x) < 1.6 && Math.abs(y) < 6.5) || (Math.abs(y) < 1.6 && Math.abs(x) < 6.5)) ? 'b' : (Math.hypot(x, y) < 2.5 ? 'd' : 0),
    orbit: (x, y) => { const d = Math.hypot(x, y); if (d < 2.4) return 'd'; for (const [a, b] of [[5, 0], [-2.5, 4.3], [-2.5, -4.3]]) if (Math.hypot(x - a, y - b) < 1.8) return 'b'; return (Math.abs(d - 5) < .4) ? 'd' : 0; },
    phage: (x, y) => { const h = Math.max(Math.abs(x) * .87 + Math.abs(y + 3) * .5, Math.abs(y + 3)); if (h <= 3.5) return 'b'; if (Math.abs(x) < .8 && y > 0 && y < 4) return 'd'; if (y >= 4 && y < 7 && Math.abs(Math.abs(x) - (y - 3)) < .9) return 'd'; return 0; },
    scissor: (x, y) => { if (Math.abs(x - y) < 1.2 && Math.abs(x) < 6) return 'b'; if (Math.abs(x + y) < 1.2 && Math.abs(x) < 6) return 'b'; if (Math.hypot(x + 4, y - 4) < 2 || Math.hypot(x - 4, y - 4) < 2) return 'd'; return 0; },
    chrom: (x, y) => { if (Math.abs(y) > 7) return 0; const w = 1.4; return (Math.abs(x - y * .5) < w || Math.abs(x + y * .5) < w) ? (Math.abs(y) < 1 ? 'd' : 'b') : 0; },
    shield: (x, y) => { if (y < -6 || y > 6) return 0; const half = y < 0 ? 6 : 6 - y; return Math.abs(x) <= half ? (Math.abs(x) <= half - 2 && y > -4 && y < 4 ? 'd' : 'b') : 0; },
    hexa: (x, y) => { const h = Math.max(Math.abs(x) * .87 + Math.abs(y) * .5, Math.abs(y)); return h <= 6 ? (h > 4 ? 'b' : (h < 2 ? 'd' : 'b')) : 0; },
    spike: (x, y) => { const d = Math.hypot(x, y), a = Math.atan2(y, x); if (d <= 3.5) return 'b'; return d <= 3.5 + Math.pow(Math.max(0, Math.cos(a * 6)), 6) * 3.5 ? 'd' : 0; },
    pump: (x, y) => { if (Math.abs(x) < 2.5 && Math.abs(y) < 7) return 'b'; if (Math.abs(y) < 1 && Math.abs(x) < 7) return 'd'; return 0; },
    star: (x, y) => { const d = Math.hypot(x, y), a = Math.atan2(y, x); return d <= 3 + Math.pow(Math.abs(Math.cos(a * 2.5)), 2) * 4 ? (d < 2 ? 'd' : 'b') : 0; },
    beam: (x, y) => (Math.abs(y) < 1.6 + Math.abs(x) * .1 && Math.abs(x) < 7) ? (Math.abs(y) < .6 ? 'd' : 'b') : (Math.hypot(x + 6, y) < 2.5 ? 'b' : 0),
    mouth: (x, y) => { const d = Math.hypot(x, y); if (d > 6.5) return 0; if (x > 0 && Math.abs(y) < x * .7) return 0; return d < 2 ? 'd' : 'b'; },
    swirl: (x, y) => { const d = Math.hypot(x, y), a = Math.atan2(y, x); if (d > 7) return 0; return Math.abs(((a + d * .55) % 1.57 + 1.57) % 1.57 - .78) < .3 ? 'b' : (d < 1.5 ? 'd' : 0); },
    split: (x, y) => (Math.hypot(x + 3, y) <= 3.5 || Math.hypot(x - 3, y) <= 3.5) ? (Math.hypot(x + 3, y) < 1.2 || Math.hypot(x - 3, y) < 1.2 ? 'd' : 'b') : 0,
  };
  function iconCanvas(shape, color) {
    const r = ramp(color);
    return build(16, 16, ICON[shape] || ICON.ring, {b: r, d: mix(color, '#0b0714', .55)}, {soft: 2});
  }

  // ───────── 타일 (챕터별) ─────────
  function tileset(theme, seed) {
    const r = BG.rng(seed), T = BG.TILE;
    const floors = [], walls = [], faces = [];
    for (let v = 0; v < 4; v++) {
      const c = canvas(T, T), x = c.getContext('2d');
      x.fillStyle = theme.floor; x.fillRect(0, 0, T, T);
      for (let i = 0; i < 26; i++) { x.fillStyle = r() < .5 ? theme.floor2 : theme.floor3; x.fillRect((r() * T) | 0, (r() * T) | 0, 1 + (r() < .3), 1); }
      if (v === 1) { x.fillStyle = theme.gran; x.fillRect(5, 6, 2, 2); x.fillRect(10, 11, 1, 1); }
      if (v === 2) { x.fillStyle = theme.floor3; x.fillRect(2, 3, 3, 1); x.fillRect(9, 12, 4, 1); x.fillStyle = theme.gran; x.fillRect(12, 4, 1, 1); }
      floors.push(c);
    }
    for (let v = 0; v < 3; v++) {
      const c = canvas(T, T), x = c.getContext('2d');
      x.fillStyle = theme.wall; x.fillRect(0, 0, T, T);
      for (let i = 0; i < 10; i++) { const cx = r() * T, cy = r() * T, rr = 1 + r() * 2.5; x.fillStyle = r() < .5 ? theme.wall2 : theme.wallHi; for (let yy = -3; yy <= 3; yy++) for (let xx = -3; xx <= 3; xx++) if (xx * xx + yy * yy <= rr * rr) x.fillRect(((cx + xx) | 0 + T) % T, ((cy + yy) | 0 + T) % T, 1, 1); }
      walls.push(c);
    }
    for (let v = 0; v < 2; v++) {
      const c = canvas(T, T), x = c.getContext('2d');
      for (let yy = 0; yy < T; yy++) { x.fillStyle = mix(theme.face, theme.faceDk, yy / T); x.fillRect(0, yy, T, 1); }
      x.fillStyle = theme.wallHi; x.fillRect(0, 0, T, 1);
      for (let i = 0; i < 5; i++) { x.fillStyle = theme.faceDk; x.fillRect((r() * T) | 0, 3 + ((r() * 10) | 0), 1, 2 + ((r() * 3) | 0)); }
      faces.push(c);
    }
    return {floors, walls, faces};
  }

  // ───────── 캐시 ─────────
  const cache = {}, wcache = {}, icache = {};
  const SPR = BG.SPR = {
    DEF, build, whiteOf, ramp, mix, tileset,
    frames(id, anim) {
      const k = id + ':' + anim; if (cache[k]) return cache[k];
      const d = DEF[id]; const n = (d.anims && d.anims[anim]) || 1;
      const arr = []; for (let f = 0; f < n; f++) arr.push(build(d.w, d.h, (x, y, px, py) => d.fn.call(d, x, y, anim, f, n, px, py), d.pal, {cx: d.cx, cy: d.cy}));
      return (cache[k] = arr);
    },
    get(id, anim, f) { const fr = SPR.frames(id, anim); return fr[((f % fr.length) + fr.length) % fr.length]; },
    white(id, anim, f) { const k = id + ':' + anim + ':' + f; return wcache[k] || (wcache[k] = whiteOf(SPR.get(id, anim, f))); },
    has(id, anim) { const d = DEF[id]; return !!(d && d.anims && d.anims[anim]); },
    icon(shape, color) { const k = shape + color; return icache[k] || (icache[k] = iconCanvas(shape, color)); },
    // 큰 정예 몬스터: 같은 모양을 1.4배 크기로 다시 그림(픽셀 밀도 유지)
    scaled(id, s) {
      const nid = id + '@' + s; if (DEF[nid]) return nid; const d = DEF[id];
      DEF[nid] = {...d, w: Math.ceil(d.w * s), h: Math.ceil(d.h * s), cx: d.cx != null ? d.cx * s : undefined, cy: d.cy != null ? d.cy * s : undefined, shadow: (d.shadow || 6) * s,
        eyes: d.eyes ? {...d.eyes, x: d.eyes.x * s, y: d.eyes.y * s, gap: d.eyes.gap * s, s: Math.max(1, Math.round(d.eyes.s * s * .8))} : null,
        fn(x, y, a, f, n) { return d.fn.call(d, x / s, y / s, a, f, n); }};
      return nid;
    },
  };

  // 픽셀 눈 (8방향으로 바라봄·깜빡임·화남)
  BG.drawEyes = (c, e, cx, cy, look, flip, blink, angry, col = '#ffffff') => {
    if (!e) return;
    const s = e.s || 1, ex = (flip ? -e.x : e.x), lx = Math.round(Math.cos(look) * s), ly = Math.round(Math.sin(look) * s);
    for (const k of [-1, 1]) {
      const x0 = Math.round(cx + ex + k * e.gap - s), y0 = Math.round(cy + e.y - s);
      if (blink) { c.fillStyle = '#0b0714'; c.fillRect(x0, y0 + s, 2 * s + 1, s); continue; }
      c.fillStyle = '#0b0714'; c.fillRect(x0 - 1, y0 - 1, 2 * s + 3, 3 * s + 2);
      c.fillStyle = col; c.fillRect(x0, y0, 2 * s + 1, 3 * s);
      c.fillStyle = '#0b0714'; c.fillRect(x0 + s + lx - (s > 1 ? 1 : 0), y0 + s + ly, Math.max(1, s), Math.max(1, s + (s > 1 ? 1 : 0)));
      if (angry) { c.fillStyle = '#0b0714'; c.fillRect(k < 0 ? x0 : x0 + s, y0 - 1 - (k < 0 ? 0 : 0), s + 1, 1); c.fillRect(k < 0 ? x0 + s : x0, y0 - 2, s + 1, 1); }
    }
  };
})();
