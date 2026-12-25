// 생물의 번제 — 고해상 사실 도트: 묶음 그림 불러오기 · 프레임 꺼내기 · 2배 밀도 그리기
// 그림은 논리 크기의 2배(k=2)로 저장돼 있고, 불러오기 전에는 예전 도트가 대신 보인다.
(function () {
  'use strict';
  const CR = window.CR, MAP = window.CR_ATLAS || {}, IMG = {}, WAIT = {}, WHERE = {}, cache = new Map();
  for (const g in MAP) for (const id in MAP[g]) WHERE[id] = g;
  const T = CR.T, COLS = CR.COLS, ROWS = CR.ROWS, RW = CR.RW, RH = CR.RH;
  CR.K = 2;
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  // 밀도(k)를 감안한 그리기
  CR.dw = i => i.width / (i.k || 1); CR.dh = i => i.height / (i.k || 1);
  CR.dimg = (c, i, x, y) => c.drawImage(i, x, y, CR.dw(i), CR.dh(i));

  /* ───────── 불러오기 ───────── */
  const url = n => 'cell-raid/art/' + n + '.webp';
  function load(n) {
    return WAIT[n] || (WAIT[n] = new Promise(ok => { const im = new Image(); im.decoding = 'async'; im.onload = () => { const done = () => { IMG[n] = im; ok(true); }; im.decode ? im.decode().then(done, done) : done(); }; im.onerror = () => { delete WAIT[n]; ok(false); }; im.src = url(n); }));
  }
  const zone = z => Promise.all([load('z' + z), load('room' + z + '_0'), load('room' + z + '_1'), load('room' + z + '_2')]);
  CR.artLoad = zone; CR.artHas = g => !!IMG[g];
  CR.artAll = (async () => { await load('common'); for (let z = 1; z <= 6; z++) await zone(z); return true; })();

  /* ───────── 프레임 ───────── */
  CR.art = function (id, i) {
    const g = WHERE[id]; if (!g || !IMG[g]) return null;
    const key = id + '|' + (i || 0); let cv = cache.get(key); if (cv) return cv;
    const m = MAP[g][id], f = m.f, o = Math.min(i || 0, f.length / 6 - 1) * 6;
    cv = canvas(m.w * 2, m.h * 2); cv.k = 2; cv.ax = m.w / 2; cv.ay = m.h / 2 + m.b; cv.b = m.b;
    cv.getContext('2d').drawImage(IMG[g], f[o], f[o + 1], f[o + 2], f[o + 3], f[o + 4], f[o + 5], f[o + 2], f[o + 3]);
    cache.set(key, cv); return cv;
  };
  // 상태 → 프레임 번호 (대기 4 · 걷기 6 · 공격 4 · 피격 2 · 스킬 4)
  const full = (s, i) => s === 'walk' ? 4 + i % 6 : s === 'attack' ? 10 + Math.min(i, 3) : s === 'hit' ? 14 + Math.min(1, i >> 1) : s === 'skill' ? 16 + i % 4 : i % 4;
  const copy = (src, w, h) => { const c = canvas(w || src.width, h || src.height); c.k = 2; c.ax = src.ax; c.ay = src.ay; c.b = src.b; return c; };
  // 정예·변이·백신: 명암은 두고 색만 바꿈
  function tinted(src, col, key) {
    if (!col) return src; const k = key + '|' + col; let c = cache.get(k); if (c) return c;
    c = copy(src); const x = c.getContext('2d'); x.drawImage(src, 0, 0); x.globalCompositeOperation = 'color'; x.globalAlpha = 0.72; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height);
    x.globalAlpha = 1; x.globalCompositeOperation = 'destination-in'; x.drawImage(src, 0, 0); cache.set(k, c); return c;
  }
  // 죽음 8프레임: 번쩍이며 부풀다가 도트 조각으로 터짐
  const SW = [[1.22, .78, .8], [.82, 1.22, .3], [1.14, 1.12, 0], [1.26, 1.22, 0]], BU = [.35, .75, 1.2, 1.7];
  function death(src, i, key) {
    const k = key + '|x' + i; let c = cache.get(k); if (c) return c;
    const w = src.width, h = src.height, W = Math.ceil(w * 1.6), H = Math.ceil(h * 1.6), ax = W / 2, ay = src.ay * 2 + (H - h) / 2;
    c = copy(src, W, H); c.ax = ax / 2; c.ay = ay / 2; const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
    if (i < 4) { const [sx, sy, f] = SW[i]; x.drawImage(src, Math.round(ax - src.ax * 2 * sx), Math.round(ay - src.ay * 2 * sy), Math.round(w * sx), Math.round(h * sy)); if (f) { x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(255,255,255,' + f + ')'; x.fillRect(0, 0, W, H); } }
    else {
      const d = src.getContext('2d').getImageData(0, 0, w, h).data, o = x.createImageData(W, H), O = o.data, K = BU[i - 4], r = CR.rng(CR.hashStr(key)), R = src.ay * 1.1, cx = w / 2, cy = h / 2;
      for (let y = 0; y < h; y += 2) for (let X = 0; X < w; X += 2) {          // 2×2 덩이로 흩어짐
        const q = r(), q2 = r(), q3 = r(); if (q < Math.min(.93, K * .42)) continue;
        const dx = X - cx, dy = y - cy, D = Math.hypot(dx, dy) + 1, sp = (.4 + q2) * K * R * .4, nx = Math.round(ax - w / 2 + X + dx / D * sp + dx * K * .2), ny = Math.round((H - h) / 2 + y + dy / D * sp * .75 + K * K * (2 + q3 * 5));
        for (let b = 0; b < 4; b++) { const s = ((y + (b >> 1)) * w + X + (b & 1)) * 4, px = nx + (b & 1), py = ny + (b >> 1); if (!d[s + 3] || px < 0 || py < 0 || px >= W || py >= H) continue; const t = (py * W + px) * 4, m = K > 1 ? .8 : 1; O[t] = d[s] * m; O[t + 1] = d[s + 1] * m; O[t + 2] = d[s + 2] * m; O[t + 3] = 255; }
      }
      x.putImageData(o, 0, 0);
    }
    cache.set(k, c); return c;
  }
  const LK = (x, y) => (Math.round(Math.atan2(y, x) / (Math.PI / 4)) + 8) % 8;
  // 병원균·보스 한 장. opt: open(포자 열림) · look(눈 방향) · tint
  CR.artMob = function (id, state, i, opt) {
    if (!WHERE[id]) return null; opt = opt || {}; let n;
    if (id === 'B20') n = (opt.look ? LK(opt.look[0], opt.look[1]) : 8) * 8 + (state === 'attack' || state === 'skill' || state === 'hit' || state === 'death' ? 4 + i % 4 : i % 4);
    else if (id === 'seg') n = i % 4;
    else if (id[0] === 'F') n = state === 'attack' ? 4 + i % 4 : i % 4;
    else n = (state === 'death' ? 15 : full(state, i)) + (id === 'E06' && opt.open ? 20 : 0);
    let img = CR.art(id, n); if (!img) return null; const key = id + '|' + n;
    img = tinted(img, opt.tint, key);
    return state === 'death' ? death(img, i, key + '|' + (opt.tint || '')) : img;
  };
  CR.artChar = function (id, dir, state, i, tint, shoot) {
    const o = dir === 'up' ? 20 : dir === 'down' ? 0 : 40, n = o + (state === 'death' ? 15 : shoot && state === 'walk' ? 12 : full(state, i));
    let img = CR.art(id, n); if (!img) return null; const key = id + '|' + n; img = tinted(img, tint, key);
    if (state === 'death') img = death(img, i, key + '|' + (tint || ''));
    if (dir !== 'left') return img;
    const k = key + '|L|' + state + (state === 'death' ? i : '') + (tint || ''); let c = cache.get(k); if (c) return c;
    c = copy(img); const x = c.getContext('2d'); x.translate(c.width, 0); x.scale(-1, 1); x.drawImage(img, 0, 0); cache.set(k, c); return c;
  };
  // 몸만 딱 맞게 오린 초상 (도감·캐릭터 선택·보스 소개)
  CR.artCrop = function (id, i, W, H) {
    const s = CR.art(id, i); if (!s) return null; const d = s.getContext('2d').getImageData(0, 0, s.width, s.height).data; let a = s.width, b = 0, t = s.height, e = 0;
    for (let y = 0; y < s.height; y++) for (let x = 0; x < s.width; x++) if (d[(y * s.width + x) * 4 + 3]) { a = Math.min(a, x); b = Math.max(b, x + 1); t = Math.min(t, y); e = Math.max(e, y + 1); }
    const w = b - a, h = e - t; if (!W) { W = H = Math.max(w, h) + 2; }
    const z = Math.max(1, Math.floor(Math.min(W / w, H / h))), c = canvas(W, H), x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(s, a, t, w, h, Math.round((W - w * z) / 2), Math.round(H - h * z - (H - h * z) * .4), w * z, h * z); return c;
  };

  const urls = new Map();
  CR.artUrl = function (id, i, W, H) { const k = id + i + '|' + W; let u = urls.get(k); if (!u) { const c = CR.artCrop(id, i, W, H); if (!c) return null; urls.set(k, u = c.toDataURL()); } return u; };

  /* ───────── 방: 구역 바닥 그림 + 장애물 ───────── */
  const oldBg = CR.roomBg;
  const sh = (c, x, y, rx, ry) => { c.fillStyle = 'rgba(8,2,8,0.42)'; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); };
  const put = (c, id, i, cx, cy) => { const s = CR.art(id, i); if (s) c.drawImage(s, cx - CR.dw(s) / 2, cy - CR.dh(s) / 2, CR.dw(s), CR.dh(s)); };
  CR.roomBg = function (room, st) {
    const v = CR.hashStr(room.key + 'v' + st) % 3, im = IMG['room' + st + '_' + v];
    if (!im || !IMG['z' + st]) { zone(st); return oldBg(room, st); }
    if (room.art && !room.bgDirty) return room.art;
    const cv = room.art || canvas(RW * 2, RH * 2), c = cv.getContext('2d'); cv.k = 2; c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = false; c.drawImage(im, 0, 0); c.setTransform(2, 0, 0, 2, 0, 0);
    const each = f => { for (let y = 1; y < ROWS - 1; y++) for (let x = 1; x < COLS - 1; x++) f(room.tiles[y * COLS + x], x * T + 8, y * T + 8, x, y); };
    c.globalAlpha = 0.62; each((t, x, y) => { if (t === 7) put(c, 'pud' + st, 0, x, y); }); c.globalAlpha = 1;
    each((t, x, y, tx, ty) => { if (t === 2 || t === 3) { sh(c, x + 1.5, y + 5.5, 9, 4.5); put(c, t === 2 ? 'rock' + st : 'blk' + st, t === 2 ? (tx * 7 + ty * 13) % 4 : 0, x, y - 1); } else if (t === 4) { sh(c, x + 1, y + 3, 7.5, 5); put(c, 'spk' + st, 0, x, y - 1); } });
    room.art = cv; room.bgDirty = false; return cv;
  };
  const oldOver = CR.roomOverlay;
  CR.roomOverlay = (c, t, st) => oldOver(c, t, st, !!IMG['room' + st + '_0']);

  /* ───────── 문 ───────── */
  const oldDoor = CR.drawDoor;
  CR.drawDoor = function (c, room, d, st, open, t) {
    const door = room.doors[d]; if (!door || (door.kind === 'secret' && door.hidden)) return;
    const hor = d === 'u' || d === 'd', kind = door.kind === 'secret' ? 'secret' : door.kind === 'normal' || !door.kind ? 'z' + st : door.kind;
    const s = CR.art(kind === 'secret' ? 'd_secret_' + (hor ? 'h' : 'v') : 'd_' + kind + '_' + (hor ? 'h' : 'v') + (open && !door.locked ? 'o' : 'c')) || (WHERE['d_' + kind + '_ho'] ? null : CR.art('d_z' + st + '_' + (hor ? 'h' : 'v') + (open && !door.locked ? 'o' : 'c')));
    if (!s) return oldDoor(c, room, d, st, open, t);
    const [tx, ty] = CR.DOOR_TILE[d], x = tx * T + 8 + (d === 'l' ? 3 : d === 'r' ? -3 : 0), y = ty * T + 8 + (d === 'u' ? 4 : d === 'd' ? -3 : 0);
    if (door.kind === 'lab' || door.kind === 'sanct') { c.globalAlpha = 0.28 + Math.sin(t * 4) * 0.14; c.fillStyle = door.kind === 'lab' ? '#ff2050' : '#fff6c0'; c.beginPath(); c.ellipse(x, y, hor ? 19 : 15, hor ? 15 : 19, 0, 0, 7); c.fill(); c.globalAlpha = 1; }
    c.drawImage(s, x - CR.dw(s) / 2, y - CR.dh(s) / 2, CR.dw(s), CR.dh(s));
    if (door.locked) put(c, 'p_lock', 0, x, y);
  };

  /* ───────── 줍는 물건 · 하트 · 받침대 ───────── */
  const oldPick = CR.pickup;
  CR.pickup = (kind, f) => CR.art(kind === 'coin' || kind === 'bomb' ? 'p_' + kind + (f ? 1 : 0) : 'p_' + kind) || oldPick(kind, f);
  CR.artHeart = (v, blue) => CR.art(v ? 'h_' + (blue ? 'b' : 'r') + v : 'h_0');

  /* ───────── 탄환: 도트 구슬 (빛 방향에 맞춘 단계 명암) ───────── */
  const orbs = new Map();
  CR.orb = function (col, r, enemy) {
    const key = col + r + (enemy ? 'e' : 'p'); let cv = orbs.get(key); if (cv) return cv;
    const R = r * 2 + .5, m = R + 5, S = Math.ceil(m * 2); cv = canvas(S, S); cv.k = 2; const x = cv.getContext('2d'), im = x.createImageData(S, S), D = im.data, [cr, cg, cb] = CR.rgb(col), B = [0, .5, .75, .25];
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const dx = (i + .5 - S / 2) / R, dy = (j + .5 - S / 2) / R, d = Math.hypot(dx, dy), o = (j * S + i) * 4; let q;
      if (d <= 1) {
        const nz = Math.sqrt(1 - d * d), l = Math.max(0, -dx * .5 - dy * .62 + nz * .6), rim = Math.pow(1 - nz, 2) * (dx + dy > 0 ? .5 : .1); let k = .42 + l * .72 + rim; k = Math.round(k * 6 + (B[(j & 1) * 2 + (i & 1)] - .4) * .6) / 6;
        const w = Math.pow(l, 14) > .55 ? 1 : k > 1 ? (k - 1) * 1.2 : 0; q = [cr * Math.min(k, 1) + 255 * w, cg * Math.min(k, 1) + 255 * w, cb * Math.min(k, 1) + 255 * w, 255];
      } else if (d <= 1 + 1.35 / R) q = enemy ? [44, 6, 18, 255] : [cr * .22, cg * .22, cb * .28, 255];
      else if (enemy && d <= 1 + 4.2 / R) q = [cr * .6 + 100, cg * .7 + 20, cb * .7 + 20, d < 1 + 2.7 / R ? 120 : (i + j) % 2 ? 80 : 0];
      if (q) for (let k = 0; k < 4; k++) D[o + k] = q[k];
    }
    x.putImageData(im, 0, 0); orbs.set(key, cv); return cv;
  };

  /* ───────── 장판: 가장자리가 울퉁불퉁한 점액 ───────── */
  const goo = new Map(), GC = { acid: [190, 226, 50, 150], cloud: [200, 180, 240, 120], web: [240, 230, 200, 110], pacid: [120, 210, 255, 120], pweb: [255, 240, 200, 100], radio: [170, 255, 90, 60] };
  CR.goo = function (kind, r, col) {
    r = Math.max(4, Math.round(r / 2) * 2); const key = kind + r + (col || ''); let cv = goo.get(key); if (cv) return cv;
    if (goo.size > 160) goo.clear();
    const S = r * 4 + 8, c = GC[kind] || [255, 255, 255, 60], [cr, cg, cb] = col && kind === 'cloud' ? CR.rgb(col) : c, A = c[3], soft = kind === 'cloud' || kind === 'radio', rn = CR.rng(CR.hashStr(key)), ph = [rn() * 6, rn() * 6, rn() * 6], bub = [];
    for (let k = 0; k < r / 2; k++) { const a = rn() * 6.28, q = Math.sqrt(rn()) * r * 1.6; bub.push([S / 2 + Math.cos(a) * q, S / 2 + Math.sin(a) * q, 1.5 + rn() * 3]); }
    cv = canvas(S, S); cv.k = 2; const x = cv.getContext('2d'), im = x.createImageData(S, S), D = im.data;
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const dx = i + .5 - S / 2, dy = j + .5 - S / 2, a = Math.atan2(dy, dx), R = r * 2 * (1 + .05 * Math.sin(a * 5 + ph[0]) + .04 * Math.sin(a * 9 + ph[1]) - .04), d = Math.hypot(dx, dy) / R; if (d > 1) continue;
      let k = 1, al = A; if (soft) { al = A * (1.1 - d * .8); if (d > .8 && (i + j) % 2) al = 0; k = .9 + .15 * Math.sin(dx * .3 + ph[0]) * Math.sin(dy * .35 + ph[1]); }
      else { const e = (1 - d) * R; if (e < 1.6) { k = .5; al = Math.min(255, A * 1.5); } else if (e < 4 && dx + dy < 0) k = 1.3; else if (e < 4) k = .75; for (const b of bub) { const q = Math.hypot(i - b[0], j - b[1]); if (q < b[2]) { k = q > b[2] - 1.1 ? .65 : i - b[0] + j - b[1] < -b[2] * .5 ? 1.5 : 1.12; } } }
      const o = (j * S + i) * 4; D[o] = Math.min(255, cr * k); D[o + 1] = Math.min(255, cg * k); D[o + 2] = Math.min(255, cb * k); D[o + 3] = al;
    }
    x.putImageData(im, 0, 0); goo.set(key, cv); return cv;
  };

  /* ───────── 처치 자국: 가운데 웅덩이 + 사방으로 튄 방울 ───────── */
  CR.splat = function (col, r, v) {
    r = Math.max(3, Math.round(r)); const key = 's' + col + r + v; let cv = goo.get(key); if (cv) return cv;
    const W = r * 6, H = r * 4, rn = CR.rng(CR.hashStr(key)), B = [[W / 2, H / 2, r * .95]]; cv = canvas(W, H); cv.k = 2;
    for (let k = 0; k < 9; k++) { const a = rn() * 6.28, d = r * (.7 + rn() * 1.7); B.push([W / 2 + Math.cos(a) * d, H / 2 + Math.sin(a) * d * .55, r * (.5 - d / r * .14) * (.6 + rn() * .6)]); }
    const m = /rgba?\(([^)]+)\)/.exec(col), [cr, cg, cb] = m ? m[1].split(',').map(Number) : CR.rgb(col), x = cv.getContext('2d'), im = x.createImageData(W, H), D = im.data;
    const f = (i, j) => { let s = 0; for (const b of B) { const dx = i - b[0], dy = (j - b[1]) * 1.7; s += b[2] * b[2] / (dx * dx + dy * dy + 1); } return s; };
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const q = f(i, j); if (q < 1) continue; const g = f(i + 1.5, j + 1.5) - q, k = q < 1.35 ? .38 : g > .12 ? .85 : g < -.35 ? .5 : .62, o = (j * W + i) * 4; D[o] = cr * k; D[o + 1] = cg * k; D[o + 2] = cb * k; D[o + 3] = q < 1.15 ? 150 : 215; }
    x.putImageData(im, 0, 0); goo.set(key, cv); return cv;
  };
})();
