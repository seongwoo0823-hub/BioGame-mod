/* 생물의 번제 — 도트 이펙트 프레임 (모두 직접 그린 세포풍 픽셀, 종류마다 최소 4프레임)
   splash: 눈물 탄이 터지는 막 / spark: 명중 불꽃 / boom: 세포 폭발 / poof: 소포 연기(등장·순간이동)
   heal: 회복 십자·거품 / shine: 획득 반짝임 / zap: 전기 고리 / gore: 세포질이 튀는 처치 효과 */
(function () {
  const CR = window.CR, Grid = CR.Grid, shade = CR.shade;
  const cache = new Map();
  function rng(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
  function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function cv(g, outline) { if (outline) g.outline(); return g.toCanvas2(); }
  // 고리(두께 th) — a0~a1 구간만 그리면 깨진 막
  function ring(g, cx, cy, r, col, th, a0, a1, gap) {
    const n = Math.max(12, Math.round(r * 7));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2; if (a0 != null && (a < a0 || a > a1)) continue;
      if (gap && Math.floor(i / gap) % 2) continue;
      for (let k = 0; k < (th || 1); k++) g.set(Math.round(cx + Math.cos(a) * (r - k)), Math.round(cy + Math.sin(a) * (r - k)), col);
    }
  }
  function star(g, cx, cy, r, col, core) {
    for (let i = -r; i <= r; i++) { g.set(cx + i, cy, col); g.set(cx, cy + i, col); }
    const d = Math.round(r * 0.55); for (let i = -d; i <= d; i++) { g.set(cx + i, cy + i, col); g.set(cx + i, cy - i, col); }
    if (core) { g.set(cx, cy, core); g.set(cx + 1, cy, core); g.set(cx - 1, cy, core); g.set(cx, cy + 1, core); g.set(cx, cy - 1, core); }
  }
  function plus(g, cx, cy, s, col, rim) {
    g.rect(cx - s, cy - 1, s * 2 + 1, 3, rim); g.rect(cx - 1, cy - s, 3, s * 2 + 1, rim);
    g.rect(cx - s + 1, cy, s * 2 - 1, 1, col); g.rect(cx, cy - s + 1, 1, s * 2 - 1, col);
  }
  // 세포질 방울(하이라이트 점이 있는 작은 덩어리)
  function drop(g, x, y, r, col) { if (r <= 0) { g.set(x, y, col); return; } g.disc(x, y, r, col); g.set(x - Math.ceil(r / 2), y - Math.ceil(r / 2), shade(col, 0.55)); }

  const MAKE = {
    // 눈물 탄 터짐: 납작 → 막 고리 → 깨진 고리+방울 → 흩어진 방울
    splash(col, S) {
      const N = S || 14, c = N >> 1, hi = shade(col, 0.5), lo = shade(col, -0.25), out = [];
      for (let f = 0; f < 5; f++) {
        const g = new Grid(N, N);
        if (f === 0) { g.blob(c, c, 3.6, 2.4, col); g.set(c - 1, c - 1, '#ffffff'); }
        else if (f === 1) { ring(g, c, c, 4, hi, 2); g.disc(c, c, 1, '#ffffff'); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.6; drop(g, Math.round(c + Math.cos(a) * 5), Math.round(c + Math.sin(a) * 5), 0, col); } }
        else if (f === 2) { ring(g, c, c, 5, col, 1, null, null, 2); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + 0.3; drop(g, Math.round(c + Math.cos(a) * 5), Math.round(c + Math.sin(a) * 5), 1, hi); } }
        else if (f === 3) { for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + 0.3; drop(g, Math.round(c + Math.cos(a) * 6), Math.round(c + Math.sin(a) * 6 + 1), 0, col); } ring(g, c, c + 1, 2, lo, 1, null, null, 2); }
        else { for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.9; g.set(Math.round(c + Math.cos(a) * 6), Math.round(c + Math.sin(a) * 6 + 2), lo); } }
        out.push(cv(g, f < 3));
      }
      return { frames: out, fps: 24 };
    },
    // 명중 불꽃: 흰 핵 → 십자 광선 → 가는 별 → 점
    spark(col, S) {
      const N = S || 15, c = N >> 1, out = [];
      const R = [2, 5, 6, 4, 2];
      for (let f = 0; f < 5; f++) {
        const g = new Grid(N, N);
        if (f === 0) { g.disc(c, c, 2, '#ffffff'); }
        else { star(g, c, c, R[f], f < 3 ? col : shade(col, -0.2), f < 3 ? '#ffffff' : null); if (f >= 2) { ring(g, c, c, R[f] + 1, shade(col, 0.4), 1, null, null, 3); } }
        out.push(cv(g, false));
      }
      return { frames: out, fps: 26 };
    },
    // 세포 폭발 8프레임: 섬광 → 불덩이 → 세포질 덩이 → 연기 → 흩어짐
    boom(col, S) {
      const N = S || 40, c = N >> 1, R = N / 2 - 2, r = rng(hash('boom' + col + N)), out = [];
      const lumps = []; for (let k = 0; k < 9; k++) { const a = r() * Math.PI * 2, d = R * (0.25 + r() * 0.45); lumps.push({ a, d, s: R * (0.22 + r() * 0.18) }); }
      const Y = '#fff2a8', O = '#ffb347', Rd = '#ff5b3a', D = '#6a2a3a', SM = '#4a3346', SM2 = '#6d5468';
      for (let f = 0; f < 8; f++) {
        const g = new Grid(N, N), k = f / 7;
        if (f === 0) { g.disc(c, c, Math.round(R * 0.35), '#ffffff'); star(g, c, c, Math.round(R * 0.8), Y); }
        else if (f === 1) { g.blob(c, c, R * 0.62, R * 0.58, O, 1); g.blob(c - 1, c - 1, R * 0.42, R * 0.4, Y, 1); g.disc(c - 2, c - 2, Math.max(1, Math.round(R * 0.15)), '#ffffff'); }
        else if (f <= 3) {
          const sc = f === 2 ? 0.85 : 1;
          for (const L of lumps) g.blob(c + Math.cos(L.a) * L.d * sc, c + Math.sin(L.a) * L.d * sc, L.s, L.s * 0.9, f === 2 ? O : Rd);
          g.blob(c, c, R * 0.45, R * 0.42, f === 2 ? Y : O);
          for (const L of lumps) g.set(Math.round(c + Math.cos(L.a) * L.d * sc - L.s * 0.3), Math.round(c + Math.sin(L.a) * L.d * sc - L.s * 0.3), Y);
          ring(g, c, c, Math.round(R * (f === 2 ? 0.8 : 0.95)), shade(col, 0.3), 1, null, null, 2);
        } else {
          const sp = 1 + (f - 3) * 0.12, sz = 1 - (f - 4) * 0.2;
          for (const L of lumps) { const x = c + Math.cos(L.a) * L.d * sp, y = c + Math.sin(L.a) * L.d * sp - (f - 3); if (sz > 0.15) g.blob(x, y, L.s * sz, L.s * sz * 0.9, f < 6 ? SM2 : SM); }
          if (f === 4) { g.blob(c, c - 1, R * 0.3, R * 0.28, Rd); g.blob(c, c - 1, R * 0.16, R * 0.15, O); }
          if (f >= 5) for (let q = 0; q < 6; q++) { const a = q * Math.PI / 3 + k, d = R * (0.6 + k * 0.4); g.set(Math.round(c + Math.cos(a) * d), Math.round(c + Math.sin(a) * d), f < 7 ? shade(col, 0.2) : D); }
        }
        out.push(cv(g, f >= 1 && f <= 5));
      }
      return { frames: out, fps: 20 };
    },
    // 소포 연기: 작은 거품 → 부풀기 → 터지며 사라짐 (등장·순간이동·분열)
    poof(col, S) {
      const N = S || 30, c = N >> 1, r = rng(hash('poof' + col)), out = [];
      const pf = []; for (let k = 0; k < 7; k++) { const a = k * Math.PI * 2 / 7 + r() * 0.4; pf.push({ a, d: 3 + r() * 3, s: 2 + r() * 1.6 }); }
      const lt = shade(col, 0.45), mid = shade(col, 0.15), dk = shade(col, -0.2);
      const SZ = [0.5, 1, 1.15, 0.95, 0.65, 0.35];
      for (let f = 0; f < 6; f++) {
        const g = new Grid(N, N), sp = 1 + f * 0.24, sz = SZ[f];
        for (const P of pf) { const x = c + Math.cos(P.a) * P.d * sp, y = c + Math.sin(P.a) * P.d * sp - f * 0.4; g.blob(x, y, P.s * sz + 0.5, P.s * sz + 0.3, f < 3 ? lt : f < 5 ? mid : dk); }
        if (f < 3) g.blob(c, c, 2.5 * sz + 1, 2.2 * sz + 1, '#ffffff');
        out.push(cv(g, f < 5));
      }
      return { frames: out, fps: 18 };
    },
    // 회복: 분홍 십자와 거품이 위로 떠오름
    heal(col, S) {
      const W = 18, H = 22, out = [], c = col || '#ff6b81', rim = shade(c, -0.45), hi = shade(c, 0.5);
      for (let f = 0; f < 6; f++) {
        const g = new Grid(W, H), y = H - 6 - f * 2.4, s = f < 1 ? 2 : f < 4 ? 3 : f < 5 ? 2 : 1;
        plus(g, 9, Math.round(y), s, f < 5 ? hi : c, rim);
        const bubbles = [[3, 16, 0], [14, 14, 1], [5, 9, 2], [13, 7, 3], [7, 4, 4], [11, 2, 5]];
        for (const [bx, by, st] of bubbles) { if (f < st || f > st + 2) continue; const yy = by + 4 - (f - st) * 2; ring(g, bx, yy, 1, '#c9fff0', 1); }
        if (f === 0) ring(g, 9, H - 5, 4, '#ffd0da', 1, null, null, 2);
        out.push(cv(g, false));
      }
      return { frames: out, fps: 12 };
    },
    // 획득 반짝임: 4각 별이 커졌다 작아짐 + 고리
    shine(col, S) {
      const N = S || 17, c = N >> 1, out = [], R = [2, 4, 7, 5, 3];
      for (let f = 0; f < 5; f++) {
        const g = new Grid(N, N);
        for (let i = -R[f]; i <= R[f]; i++) { const cc = Math.abs(i) < 2 ? '#ffffff' : col; g.set(c + i, c, cc); g.set(c, c + i, cc); }
        if (R[f] > 3) { g.set(c - 1, c - 1, '#ffffff'); g.set(c + 1, c + 1, '#ffffff'); g.set(c + 1, c - 1, '#ffffff'); g.set(c - 1, c + 1, '#ffffff'); }
        if (f >= 2) ring(g, c, c, R[f] + 1, shade(col, 0.2), 1, null, null, 2);
        out.push(cv(g, false));
      }
      return { frames: out, fps: 16 };
    },
    // 전기 고리: 지그재그 원이 퍼짐
    zap(col, S) {
      const N = S || 30, c = N >> 1, out = [], r = rng(hash('zap' + col));
      for (let f = 0; f < 5; f++) {
        const g = new Grid(N, N), R = 3 + f * (N / 2 - 4) / 4, n = 14;
        let px = null, py = null;
        for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, rr = R + (i % 2 ? 1.5 : -1.5) * (r() + 0.4), x = Math.round(c + Math.cos(a) * rr), y = Math.round(c + Math.sin(a) * rr); if (px != null) g.line(px, py, x, y, f < 3 ? '#ffffff' : col); px = x; py = y; }
        if (f < 2) g.disc(c, c, 2 - f, col);
        out.push(cv(g, f < 3));
      }
      return { frames: out, fps: 22 };
    },
    // 처치 효과: 세포질이 사방으로 튀고 바닥에 번짐
    gore(col, S) {
      const N = S || 26, c = N >> 1, r = rng(hash('gore' + col + N)), out = [], dk = shade(col, -0.3), hi = shade(col, 0.4);
      const ds = []; for (let k = 0; k < 10; k++) ds.push({ a: (k + r() * 0.7) / 10 * Math.PI * 2, v: 0.5 + r() * 0.6, s: r() < 0.5 ? 1 : 0 });
      for (let f = 0; f < 6; f++) {
        const g = new Grid(N, N), d = (N / 2 - 2) * Math.min(1, f / 3.5);
        for (const D of ds) { const x = c + Math.cos(D.a) * d * D.v, y = c + Math.sin(D.a) * d * D.v + (f > 2 ? (f - 2) * 0.8 : 0); drop(g, Math.round(x), Math.round(y), f < 4 ? D.s : 0, f < 3 ? hi : dk); }
        if (f < 2) g.blob(c, c, 3 - f, 3 - f, col);
        out.push(cv(g, f < 4));
      }
      return { frames: out, fps: 18 };
    },
  };
  CR.FXK = Object.keys(MAKE);
  CR.fxFrames = function (kind, col, S) {
    const key = kind + '|' + col + '|' + (S || 0);
    let v = cache.get(key); if (!v) { v = MAKE[kind](col, S); cache.set(key, v); }
    return v;
  };
  // 게임 이펙트 목록에 프레임 애니메이션 추가
  CR.fxAt = function (G, kind, x, y, col, opt) {
    opt = opt || {}; const v = CR.fxFrames(kind, col, opt.S);
    G.fx.push({ frames: v.frames, x, y, t: 0, life: v.frames.length / (opt.fps || v.fps), s: opt.s || 1, alpha: opt.alpha });
  };
})();
/* 혈구 광선 도트: 4프레임 반복 무늬(적혈구가 흘러가는 굵은 피 줄기) + 충전 구슬 6단계 */
(function () {
  const CR = window.CR, Grid = CR.Grid;
  const L = 16, H = 16;   // 무늬 한 칸: 길이 16 × 굵기 16
  const segs = [];
  function seg(f) {
    if (segs[f]) return segs[f];
    const g = new Grid(L, H), c = H / 2 - 0.5;
    for (let x = 0; x < L; x++) {
      const wob = Math.sin((x + f * 4) / L * Math.PI * 2) * 0.8;
      for (let y = 0; y < H; y++) {
        const d = Math.abs(y - c - wob * 0.5);
        const col = d < 1.3 ? '#fff1f3' : d < 3 ? '#ff8a9c' : d < 5 ? '#ff2f4f' : d < 6.6 ? '#b30d26' : d < 7.6 && ((x + f * 4) % 3) ? '#5a0414' : null;
        if (col) g.set(x, y, col);
      }
    }
    // 흐르는 적혈구(가운데가 오목한 원반) 2개
    for (const [bx, by] of [[3, 4], [11, 11]]) {
      const xx = (bx + f * 4) % L;
      for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) g.set((xx + dx + L) % L, by + dy, dx || dy ? '#ff6b81' : '#c8102e');
    }
    // 위아래 가장자리 튀는 방울
    g.set((f * 5 + 2) % L, 0, '#ff2f4f'); g.set((f * 5 + 9) % L, H - 1, '#ff2f4f');
    return (segs[f] = g.toCanvas2());
  }
  const pats = new WeakMap();
  CR.drawBeam = function (c, Lz, t) {
    const f = Math.floor(t * 16) % 4, k = (Lz.t - Lz.tele) / Lz.act;
    let pm = pats.get(c); if (!pm) { pm = []; pats.set(c, pm); }
    const pat = pm[f] || (pm[f] = c.createPattern(seg(f), 'repeat-x'));
    const w = Lz.w * (k < 0.12 ? 0.5 + k * 4 : k > 0.8 ? Math.max(0.15, (1 - k) * 5) : 1) * (1 + Math.sin(t * 50) * 0.06);
    const sc = w / H * 1.6;
    c.save(); c.translate(Math.round(Lz.x), Math.round(Lz.y)); c.rotate(Lz.a); c.scale(sc / 2, sc / 2);
    c.fillStyle = pat; c.fillRect(0, -H, Lz.len / sc * 2, H * 2);
    c.restore();
    // 시작점: 피 덩어리 구슬
    const o = orb(5, f);
    CR.dimg(c, o, Math.round(Lz.x - o.width / 4), Math.round(Lz.y - o.height / 4));
  };
  const orbs = {};
  function orb(lv, f) {
    const key = lv + '|' + f; if (orbs[key]) return orbs[key];
    const R = 2 + lv, N = R * 2 + 5, g = new Grid(N, N), cc = N >> 1;
    g.blob(cc, cc, R, R, '#d0142c'); g.blob(cc - 0.5, cc - 0.5, R * 0.6, R * 0.6, '#ff4d6d', true); g.set(cc - Math.ceil(R / 2), cc - Math.ceil(R / 2), '#ffffff');
    for (let q = 0; q < Math.min(6, lv + 1); q++) { const a = q / Math.min(6, lv + 1) * Math.PI * 2 + f * 0.7, d = R + 1.5; g.set(Math.round(cc + Math.cos(a) * d), Math.round(cc + Math.sin(a) * d), '#ff8a9c'); }
    g.outline(); return (orbs[key] = g.toCanvas2());
  }
  CR.drawCharge = function (c, x, y, k, t) {
    const lv = Math.min(5, Math.floor(k * 6)), f = Math.floor(t * 12) % 4, o = orb(lv, f);
    const full = k >= 1, s = full ? 1 + Math.sin(t * 30) * 0.12 : 1;
    c.save(); c.translate(Math.round(x), Math.round(y)); c.scale(s, s);
    if (full && Math.floor(t * 10) % 2) c.globalAlpha = 0.75;
    CR.dimg(c, o, -o.width / 4, -o.height / 4); c.restore();
  };
})();
