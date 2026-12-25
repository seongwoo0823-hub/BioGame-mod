// 생물의 번제 — 도트 애니메이션 생성기
// 캐릭터·병원체·보스 모두 상태별(대기·걷기·공격·피격·스킬·죽음) 4장 이상의 프레임을 만들고,
// 프레임마다 크기를 찌그러뜨리고 늘여서(스쿼시·스트레치) 젤리 같은 탄력을 준다.
(function () {
  'use strict';
  const CR = window.CR, Grid = CR.Grid, sh = CR.shade, mix = CR.mix;

  // 상태별 프레임 수 · 초당 프레임 · 반복 여부 (모두 4장 이상)
  const ST = CR.ANIM = {
    idle:   { n: 4, fps: 5,  loop: true },
    walk:   { n: 6, fps: 12, loop: true },
    attack: { n: 4, fps: 14, loop: false },
    hit:    { n: 4, fps: 16, loop: false },
    skill:  { n: 6, fps: 10, loop: true },
    death:  { n: 8, fps: 15, loop: false },
  };

  // 프레임별 변형: sx·sy 배율, dy 들림(아래가 +), k 기울기(위쪽이 앞으로), w 흰색 번쩍임, b 밝기
  function pose(state, i, n) {
    const TAU = Math.PI * 2, ph = i / n * TAU;
    switch (state) {
      case 'idle': return { sx: 1 - 0.05 * Math.sin(ph), sy: 1 + 0.06 * Math.sin(ph), dy: 0, k: 0 };
      case 'walk': { const c = Math.cos(ph * 2); return { sx: 1 + 0.1 * c, sy: 1 - 0.11 * c, dy: -(1 - c) * 1.1, k: 0.1, f: i < n / 2 ? 0 : 1 }; }
      case 'attack': return [{ sx: 1.16, sy: 0.85, dy: 0, k: -0.06 }, { sx: 1.26, sy: 0.76, dy: 0, k: -0.1 }, { sx: 0.8, sy: 1.25, dy: -2, k: 0.16 }, { sx: 1.06, sy: 0.96, dy: 0, k: 0.03 }][i];
      case 'hit': return [{ sx: 1.3, sy: 0.76, dy: 0, k: -0.18, w: 0.85 }, { sx: 0.84, sy: 1.18, dy: -1, k: -0.08, w: 0.35 }, { sx: 1.09, sy: 0.93, dy: 0, k: 0.04 }, { sx: 0.97, sy: 1.03, dy: 0, k: 0 }][i];
      case 'skill': return [{ sx: 1, sy: 1 }, { sx: 1.1, sy: 0.9 }, { sx: 0.88, sy: 1.16, dy: -2 }, { sx: 1.14, sy: 0.88 }, { sx: 0.93, sy: 1.09, dy: -1 }, { sx: 1.03, sy: 0.98 }][i];
      case 'death': return [{ sx: 1.32, sy: 0.7, w: 0.9 }, { sx: 0.78, sy: 1.28, dy: -2, w: 0.3 }, { sx: 1.2, sy: 1.2, b: 0.15 }, { sx: 1.34, sy: 1.34, b: 0.28, crack: 1 }, { burst: 0.35 }, { burst: 0.75 }, { burst: 1.2 }, { burst: 1.7 }][i];
    }
    return { sx: 1, sy: 1 };
  }

  // 아래 가운데를 기준으로 늘이고 줄이기 (최근접 이웃 → 도트가 뭉개지지 않음)
  function warp(src, p, W, H) {
    const out = new Grid(W, H); let bot = 0;
    for (let y = src.h - 1; y >= 0 && !bot; y--) for (let x = 0; x < src.w; x++) if (src.get(x, y)) { bot = y + 1; break; }
    const ax = W / 2, ay = H - 2, sx = p.sx || 1, sy = p.sy || 1, k = p.k || 0, dy = p.dy || 0;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const vy = (Y + 0.5 - ay - dy) / sy, ux = (X + 0.5 - ax + k * vy * sy) / sx;
      const c = src.get(Math.floor(src.w / 2 + ux), Math.floor(bot + vy));
      if (!c) continue;
      let col = c; if (p.w) col = mix(col, '#ffffff', p.w); else if (p.b) col = sh(col, p.b);
      out.set(X, Y, col);
    }
    return out;
  }
  // 죽음: 몸이 픽셀 조각으로 터져 흩어짐
  function burst(src, p, W, H, seed) {
    const out = new Grid(W, H), r = CR.rng(seed), cx = src.w / 2, cy = src.h * 0.55, K = p.burst, R = Math.max(src.w, src.h);
    const ox = W / 2 - src.w / 2, oy = H - 2 - src.h;
    for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) {
      const c = src.get(x, y), q = r(), q2 = r(); if (!c) continue;
      if (q < Math.min(0.92, K * 0.42)) continue;                      // 점점 사라짐
      const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy) + 0.5, sp = (0.5 + q2) * K * R * 0.32;
      const nx = x + dx / d * sp + dx * K * 0.25, ny = y + dy / d * sp * 0.75 + K * K * 2.2;
      out.set(ox + nx, oy + ny, K > 1 ? sh(c, -0.15) : c);
    }
    return out;
  }
  function crack(g, seed) {
    const r = CR.rng(seed); let x = g.w / 2, y = g.h * 0.4;
    for (let k = 0; k < 3; k++) { x = g.w * (0.35 + r() * 0.3); y = g.h * (0.35 + r() * 0.3); const a0 = r() * 6.28; for (let s = 0; s < g.w * 0.3; s++) { x += Math.cos(a0 + Math.sin(s) * 0.6); y += Math.sin(a0 + Math.sin(s) * 0.6); if (g.get(x, y)) g.set(x, y, '#2a0a14'); } }
  }
  function aura(g, i, col) {   // 스킬: 몸 주위를 도는 빛 알갱이
    const cx = g.w / 2, cy = g.h * 0.55, R = Math.min(g.w, g.h) * 0.46;
    for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28 + i * 0.55, rr = R * (0.88 + 0.12 * Math.sin(i + k)); const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr * 0.8; if (!g.get(x, y)) g.set(x, y, k % 2 ? col : '#ffffff'); }
  }

  const cache = new Map();
  function makeFrame(key, base, state, i, glow) {
    const ck = key + '|' + state + '|' + i; if (cache.has(ck)) return cache.get(ck);
    const n = ST[state].n, p = pose(state, i, n), src = base(p.f != null ? p.f : (i % 2), state, i);
    const W = Math.ceil(src.w * 1.55) + 2, H = Math.ceil(src.h * 1.5) + 4;
    let g;
    if (p.burst) g = burst(src, p, W, H, CR.hashStr(key) + i);
    else { g = warp(src, p, W, H); if (p.crack) crack(g, CR.hashStr(key)); g.outline(); }
    if (state === 'skill') aura(g, i, glow || '#9effe0');
    const cv = g.toCanvas2(); cv.ax = W / 2; cv.ay = H - 2; cache.set(ck, cv); return cv;
  }
  // 그리드 하나 그리기 (음영까지, 외곽선은 변형 뒤에)
  function shaded(w, h, fn, str) { const g = new Grid(w, h); fn(g); if (CR.volumeOn !== false) g.volume(str == null ? 1 : str); return g; }

  /* ───────── 병원체 · 보스 ───────── */
  CR.mobFrame = function (shape, S, col, opt, state, i) {
    opt = opt || {}; state = ST[state] ? state : 'idle';
    if (opt.id && CR.artMob) { const a = CR.artMob(opt.id, state, Math.min(i, ST[state].n - 1), opt); if (a) return a; }   // 고해상 도트가 준비됐으면 그쪽을 씀
    const key = 'am|' + shape + '|' + S + '|' + col + '|' + (opt.c2 || '') + '|' + (opt.open ? 1 : 0) + '|' + (opt.angry ? 1 : 0) + '|' + (opt.crown ? 1 : 0) + '|' + (opt.look || '');
    return makeFrame(key, (f, st, fi) => shaded(S, S, g => {
      CR.POSE = { s: st, i: fi, glow: opt.glow };
      try { (CR.SH[shape] || CR.SH.coccus)(g, S, col, Object.assign({ f }, opt)); } finally { CR.POSE = null; }
      if (opt.crown) { const cx = S / 2, y = 2; g.rect(cx - 5, y + 2, 11, 3, '#f5c542', true); [-5, -1, 3].forEach((dx, k) => g.rect(cx + dx, y + (k === 1 ? -1 : 0), 3, 3, '#f5c542')); g.set(cx - 1, y + 3, '#e2406a'); g.set(cx + 3, y + 3, '#4ac0ff'); }
    }), state, Math.min(i, ST[state].n - 1), opt.glow);
  };

  /* ───────── 플레이어 캐릭터 (몸통 + 머리를 한 장으로) ───────── */
  CR.charFrame = function (ch, dir, tint, state, i, shootHead) {
    state = ST[state] ? state : 'idle';
    if (CR.artChar) { const a = CR.artChar(ch.id, dir, state, Math.min(i, ST[state].n - 1), tint, shootHead); if (a) return a; }
    const key = 'ac|' + ch.id + '|' + dir + '|' + (tint || '') + '|' + (shootHead ? 1 : 0);
    return makeFrame(key, (f, st, fi) => {
      const shoot = st === 'attack' ? fi >= 1 && fi <= 2 : !!shootHead;
      CR.POSE = st === 'idle' || st === 'walk' || st === 'attack' ? null : { s: st, i: fi };
      let head, body;
      try { head = shaded(18, 16, g => CR.charHeadDraw(g, ch, dir, shoot, tint)); body = shaded(14, 9, g => CR.charBodyDraw(g, ch, dir, st === 'walk' ? f : 0, tint)); } finally { CR.POSE = null; }
      const g = new Grid(18, 20);
      for (let y = 0; y < 9; y++) for (let x = 0; x < 14; x++) { const c = body.get(x, y); if (c) g.set(x + 2, y + 11, c); }
      for (let y = 0; y < 16; y++) for (let x = 0; x < 18; x++) { const c = head.get(x, y); if (c) g.set(x, y, c); }
      return g;
    }, state, Math.min(i, ST[state].n - 1), '#ffe066');
  };

  /* ───────── 상태 기계 + 젤리 스프링 ───────── */
  // o.anim = { s: 상태, t: 그 상태가 된 뒤 흐른 시간 }
  CR.animStep = function (o, want, dt) {
    const a = o.anim || (o.anim = { s: 'idle', t: Math.random() });
    if (a.s !== want) { a.s = want; a.t = 0; } else a.t += dt;
    const d = ST[a.s], k = Math.floor(a.t * d.fps);
    return d.loop ? k % d.n : Math.min(d.n - 1, k);
  };
  CR.animRestart = function (o, s) { const a = o.anim || (o.anim = { s, t: 0 }); a.s = s; a.t = 0; };
  // 스프링: j > 0 이면 납작, < 0 이면 길쭉
  CR.jelly = function (o, dt) { const j = o.jy || 0, v = o.jv || 0, acc = -190 * j - 12 * v; o.jv = v + acc * dt; o.jy = j + o.jv * dt; if (Math.abs(o.jy) < 0.002 && Math.abs(o.jv) < 0.01) { o.jy = 0; o.jv = 0; } };
  CR.jkick = function (o, amt) { o.jv = (o.jv || 0) + amt * 9; };
  // 프레임 그리기: 발밑(ax, ay)을 (x, y)에 맞춤, 젤리 스프링 배율 적용
  CR.drawFrame = function (c, img, x, y, o) {
    o = o || {}; const s = o.s || 1, j = o.j || 0, sx = s * (1 + j), sy = s * (1 - j), k = img.k || 1;
    c.save(); c.translate(Math.round(x * 2) / 2, Math.round(y * 2) / 2); if (o.flip) c.scale(-1, 1); if (o.alpha != null) c.globalAlpha = o.alpha;
    c.drawImage(o.white ? CR.whiteOf(img) : img, Math.round(-img.ax * sx * 2) / 2, Math.round(-img.ay * sy * 2) / 2, Math.round(img.width / k * sx * 2) / 2, Math.round(img.height / k * sy * 2) / 2);
    c.restore();
  };
})();
