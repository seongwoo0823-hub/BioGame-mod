/* 바이오 메카 아레나 · 전투 · AI · 리그 · 차고 */
(function () {
  'use strict';
  const BM = window.BM, BY = BM.BY, TAU = Math.PI * 2;
  const $ = s => document.querySelector(s);
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, rnd = (a, b) => a + Math.random() * (b - a);
  const W = 400, H = 240, AB = {x0: 24, x1: 376, y0: 80, y1: 228};
  const GID = 'bio-mech';

  // ================================================================ 저장
  const SKEY = 'bioMechSave';
  const fresh = () => ({money: 300, owned: {membrane: 1, nucleus: 1, punch: 1, gatling: 1, biped: 1, mitoGen: 1, p_blue: 1, p_plain: 1},
    eq: {core: 'membrane', head: 'nucleus', armL: 'punch', armR: 'gatling', legs: 'biped', back: 'mitoGen', mod1: '', mod2: '', paint: 'p_blue'},
    best: 0, wins: 0, losses: 0, beat: {}, help: 0, auto: 0});
  let S = null;
  try { S = JSON.parse(localStorage.getItem(SKEY)); } catch (e) {}
  if (!S || !S.eq || !S.owned) S = fresh();
  BM.SLOTS.forEach(sl => { const v = S.eq[sl.k]; if (v && !BY[v]) S.eq[sl.k] = fresh().eq[sl.k]; });
  const save = () => { try { localStorage.setItem(SKEY, JSON.stringify(S)); } catch (e) {} };

  // ================================================================ 상대 (리그)
  const FOES = [
    {name: '아메바 말랑이', lv: 1, arena: 'dish', reward: 150, bio: '위족을 꿈틀꿈틀 뻗어 다가와 주먹을 휘둘러요.',
      eq: {core: 'membrane', head: 'nucleus', armL: 'punch', armR: 'punch', legs: 'pseudo', back: '', paint: 'p_safra'}},
    {name: '짚신벌레 실키', lv: 1.6, arena: 'dish', reward: 200, bio: '섬모로 빠르게 미끄러지며 총알을 뿌려요.',
      eq: {core: 'membrane', head: 'stigma', armL: 'gatling', armR: 'gatling', legs: 'cilia', back: 'mitoGen', paint: 'p_mala'}},
    {name: '유글레나 초록불', lv: 2.2, arena: 'dish', reward: 260, bio: '편모로 떠다니며 독을 뿌리고, 광합성으로 회복해요.',
      eq: {core: 'cellwall', head: 'stigma', armL: 'sprayer', armR: 'gatling', legs: 'flagella', back: 'solar', paint: 'p_gfp'}},
    {name: '히드라 쏘기', lv: 2.8, arena: 'vessel', reward: 330, bio: '자포 작살로 끌어당긴 뒤 독을 쏟아부어요.',
      eq: {core: 'muscle', head: 'antenna', armL: 'harpoon', armR: 'sprayer', legs: 'tube', back: 'bubble', paint: 'p_eosin'}},
    {name: '물곰 버티기', lv: 3.3, arena: 'vessel', reward: 400, bio: '단단한 껍데기와 집게 두 개로 버티며 조여 와요.',
      eq: {core: 'chitin', head: 'nucleus', armL: 'claw', armR: 'claw', legs: 'hexa', back: 'bubble', mod1: 'hsp', paint: 'p_plain'}},
    {name: '방산충 가시별', lv: 3.8, arena: 'vessel', reward: 480, bio: '가시 산탄과 하늘에서 떨어지는 박격포를 섞어 써요.',
      eq: {core: 'radio', head: 'compound', armL: 'spine', armR: 'mortar', legs: 'cilia', back: 'vesicle', paint: 'p_sudan'}},
    {name: '대식세포 먹보', lv: 4.3, arena: 'neuron', reward: 570, bio: '끌어당겨 집게로 삼키고, 부서진 몸은 다시 고쳐요.',
      eq: {core: 'muscle', head: 'antenna', armL: 'harpoon', armR: 'claw', legs: 'pseudo', back: 'ribo', mod1: 'autoph', paint: 'p_violet'}},
    {name: '전기세포 찌릿', lv: 4.8, arena: 'neuron', reward: 660, bio: '번개 코일을 쉴 새 없이 쏘는 빠른 상대예요.',
      eq: {core: 'mito', head: 'ganglion', armL: 'coil', armR: 'coil', legs: 'flagella', back: 'mitoGen', mod1: 'battery', paint: 'p_sudan'}},
    {name: '박테리오파지 T4', lv: 5.3, arena: 'neuron', reward: 770, bio: '드론을 풀고 미사일을 쏘다가 하늘에서 내려찍어요.',
      eq: {core: 'diatom', head: 'capsid', armL: 'phage', armR: 'missile', legs: 'hexa', back: 'vacuole', paint: 'p_hema'}},
    {name: '킬러 T 헌터', lv: 5.8, arena: 'tumor', reward: 880, bio: '모습을 감추고 미사일과 레이저로 정확히 노려요.',
      eq: {core: 'chitin', head: 'compound', armL: 'missile', armR: 'laser', legs: 'biped', back: 'chromato', mod1: 'catalyst', mod2: 'fiber', paint: 'p_blue'}},
    {name: '암세포 메타스', lv: 6.3, arena: 'tumor', reward: 1000, bio: '무한궤도로 밀고 들어오며 땅에서 가시를 솟구치게 해요.',
      eq: {core: 'muscle', head: 'ganglion', armL: 'mortar', armR: 'claw', legs: 'tread', back: 'root', mod1: 'hsp', mod2: 'autoph', paint: 'p_dark'}},
    {name: '챔피언 오리진', lv: 7, arena: 'tumor', reward: 1600, bio: '모든 생명의 기원을 자처하는 최강의 세포 로봇.',
      eq: {core: 'diatom', head: 'ganglion', armL: 'laser', armR: 'phage', legs: 'tread', back: 'vesicle', mod1: 'catalyst', mod2: 'neuro', paint: 'p_gfp'}},
  ];
  FOES.forEach(f => { f.eq = Object.assign({mod1: '', mod2: ''}, f.eq); });

  // ================================================================ 경기장
  const ARENAS = {
    dish: {name: '배양 접시', floor: ['#fff1cc', '#ffe8b8', '#fff8e2'], wall: '#ffcfe2', rim: '#ffffff',
      obst: [[150, 112, 11, 'agar'], [252, 196, 11, 'agar'], [205, 152, 7, 'colony'], [118, 204, 6, 'colony'], [290, 110, 6, 'colony']], haz: ''},
    vessel: {name: '혈관 경기장', floor: ['#ffbcc6', '#ffaebb', '#ffccd4'], wall: '#ff9db4', rim: '#fff2f5',
      obst: [[200, 104, 8, 'plt'], [200, 206, 8, 'plt']], haz: 'rbc'},
    neuron: {name: '시냅스 경기장', floor: ['#cfdaff', '#c3d0ff', '#dce4ff'], wall: '#a9b2f4', rim: '#ffffff',
      obst: [[146, 150, 10, 'soma'], [256, 150, 10, 'soma'], [200, 102, 6, 'node'], [200, 204, 6, 'node']], haz: 'spark'},
    tumor: {name: '종양 조직', floor: ['#ecd0f3', '#e3c3ec', '#f3dcf7'], wall: '#cfa4e2', rim: '#ffffff',
      obst: [[168, 118, 12, 'tumor'], [236, 190, 12, 'tumor'], [304, 116, 7, 'node'], [100, 194, 7, 'node']], haz: 'acid'},
  };
  const HAZ_TXT = {rbc: '적혈구가 흘러 다녀요', spark: '하늘에서 신경 방전이 떨어져요', acid: '땅에서 산성 거품이 솟아요', '': ''};

  // ================================================================ 소리
  const AU = {c: null, on: true,
    init() { if (this.c) return; try { this.c = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} },
    t(f, d, type, v, f2) {
      const c = this.c; if (!c || !this.on) return;
      const o = c.createOscillator(), g = c.createGain(), n = c.currentTime;
      o.type = type || 'square'; o.frequency.setValueAtTime(f, n); if (f2) o.frequency.exponentialRampToValueAtTime(f2, n + d);
      g.gain.setValueAtTime(v || .05, n); g.gain.exponentialRampToValueAtTime(.0001, n + d);
      o.connect(g); g.connect(c.destination); o.start(n); o.stop(n + d + .02);
    },
    noise(d, v, f) {
      const c = this.c; if (!c || !this.on) return;
      const b = c.createBuffer(1, Math.floor(c.sampleRate * d), c.sampleRate), a = b.getChannelData(0);
      for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / a.length);
      const s = c.createBufferSource(), g = c.createGain(), fl = c.createBiquadFilter();
      fl.type = 'lowpass'; fl.frequency.value = f || 1200; s.buffer = b; g.gain.value = v || .1;
      s.connect(fl); fl.connect(g); g.connect(c.destination); s.start();
    },
  };
  const SFX = {
    pew: () => AU.t(900, .05, 'square', .025, 500), spine: () => AU.t(600, .08, 'sawtooth', .03, 300),
    swing: () => AU.t(220, .08, 'triangle', .05, 120), hit: () => { AU.t(160, .08, 'square', .05, 70); AU.noise(.06, .06, 1800); },
    boom: () => { AU.noise(.35, .16, 700); AU.t(90, .3, 'sine', .1, 40); }, zap: () => AU.t(1400, .12, 'sawtooth', .03, 200),
    beam: () => AU.t(300, .3, 'sawtooth', .04, 1200), charge: () => AU.t(200, .3, 'sine', .04, 800),
    skill: () => { AU.t(500, .1, 'triangle', .05, 900); AU.t(750, .14, 'triangle', .04, 1300); }, dash: () => AU.noise(.12, .05, 3000),
    break: () => { AU.noise(.3, .14, 1200); AU.t(300, .25, 'square', .05, 60); }, buy: () => { AU.t(660, .08, 'square', .04); setTimeout(() => AU.t(990, .12, 'square', .04), 70); },
    win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => AU.t(f, .18, 'square', .05), i * 120)),
    lose: () => [392, 330, 262].forEach((f, i) => setTimeout(() => AU.t(f, .25, 'triangle', .06), i * 180)),
    go: () => AU.t(880, .25, 'square', .06), tick: () => AU.t(660, .06, 'square', .04), deny: () => AU.t(140, .08, 'square', .04),
  };
  const sfx = n => { try { SFX[n] && SFX[n](); } catch (e) {} };

  // ================================================================ 능력치
  function stats(eq) {
    const g = k => eq[k] ? BY[eq[k]] : null;
    const core = g('core'), head = g('head'), legs = g('legs'), back = g('back'), armL = g('armL'), armR = g('armR');
    const mods = [g('mod1'), g('mod2')].filter(Boolean), has = id => mods.some(m => m.id === id);
    let w = core.w + (head ? head.w : 0) + (armL ? armL.w : 0) + (armR ? armR.w : 0) + (back ? back.w : 0) + mods.reduce((a, m) => a + m.w, 0);
    if (has('light')) w *= .85;
    const over = w > legs.load ? Math.max(.45, legs.load / w) : 1;
    const s = {core, head, legs, back, armL, armR, mods, w: Math.round(w), load: legs.load, over: over < 1,
      hp: core.hp, armor: core.armor + ((armL && armL.armor) || 0) + ((armR && armR.armor) || 0) + (has('hsp') ? 3 : 0),
      atpMax: 100 + (has('battery') ? 35 : 0), gen: core.gen * ((back && back.genM) || 1),
      spd: legs.spd * (has('fiber') ? 1.1 : 1) * over, dmgM: 1 + (has('catalyst') ? .12 : 0),
      cdM: ((head && head.cdm) || 1) * (has('neuro') ? .88 : 1), partM: 1 + (has('antiox') ? .25 : 0), steal: has('autoph') ? .06 : 0,
      crit: (head && head.crit) || 0, dodge: (head && head.dodge) || 0, spreadM: (head && head.spread) || 1,
      regen: (back && back.regen) || 0, thorns: core.thorns || 0, kbRes: core.kbRes || 0, dotM: has('antiox') ? .5 : 1};
    s.dps = [armL, armR].reduce((a, d) => a + (d && d.dmg ? d.dmg * (d.n || 1) / d.cd : 0), 0) * s.dmgM / s.cdM;
    return s;
  }

  // ================================================================ 화면/입력
  const cv = $('#cv'), ctx = cv.getContext('2d');
  cv.width = W; cv.height = H; ctx.imageSmoothingEnabled = false;
  const TOUCH = ('ontouchstart' in window) || (window.matchMedia && matchMedia('(pointer:coarse)').matches);
  const K = {}, mouse = {x: 200, y: 150, l: 0, r: 0, moved: 0};
  const edge = {q: 0, e: 0, dash: 0};
  addEventListener('keydown', e => {
    const k = e.key.toLowerCase(); if (e.repeat) return;
    K[k] = 1; AU.init();
    if (k === 'q') edge.q = 1; if (k === 'e') edge.e = 1; if (k === ' ' || k === 'shift') { edge.dash = 1; e.preventDefault(); }
    if (k === 't' && G.mode === 'battle') { S.auto = S.auto ? 0 : 1; save(); toast(S.auto ? '자동 조준 켜짐' : '마우스 조준'); }
    if (k === 'escape' && G.mode === 'battle' && B && B.phase !== 'end') togglePause();
  });
  addEventListener('keyup', e => { K[e.key.toLowerCase()] = 0; });
  addEventListener('blur', () => { for (const k in K) K[k] = 0; mouse.l = mouse.r = 0; });
  const toCanvas = (cx, cy) => { const r = cv.getBoundingClientRect(); return {x: (cx - r.left) / r.width * W, y: (cy - r.top) / r.height * H}; };
  cv.addEventListener('mousemove', e => { const p = toCanvas(e.clientX, e.clientY); mouse.x = p.x; mouse.y = p.y; mouse.moved = 1; });
  cv.addEventListener('mousedown', e => { AU.init(); if (e.button === 0) mouse.l = 1; if (e.button === 2) mouse.r = 1; const p = toCanvas(e.clientX, e.clientY); mouse.x = p.x; mouse.y = p.y; });
  addEventListener('mouseup', e => { if (e.button === 0) mouse.l = 0; if (e.button === 2) mouse.r = 0; });
  cv.addEventListener('contextmenu', e => e.preventDefault());

  // 터치: 왼쪽 조이스틱 + 오른쪽 버튼
  const joy = {on: 0, id: null, sx: 0, sy: 0, x: 0, y: 0}, tbtn = {L: 0, R: 0};
  const jz = $('#joyZone'), jb = $('#joyBase'), jk = $('#joyKnob');
  if (jz) {
    jz.addEventListener('pointerdown', e => { AU.init(); joy.on = 1; joy.id = e.pointerId; joy.sx = e.clientX; joy.sy = e.clientY; joy.x = joy.y = 0; jz.setPointerCapture(e.pointerId);
      jb.style.left = e.clientX + 'px'; jb.style.top = e.clientY + 'px'; jb.classList.add('on'); jk.style.transform = 'translate(-50%,-50%)'; });
    jz.addEventListener('pointermove', e => { if (!joy.on || e.pointerId !== joy.id) return;
      let dx = e.clientX - joy.sx, dy = e.clientY - joy.sy; const m = Math.hypot(dx, dy), R = 46;
      if (m > R) { dx = dx / m * R; dy = dy / m * R; } joy.x = dx / R; joy.y = dy / R;
      jk.style.transform = `translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px))`; });
    const end = e => { if (e.pointerId !== joy.id) return; joy.on = 0; joy.x = joy.y = 0; jb.classList.remove('on'); };
    jz.addEventListener('pointerup', end); jz.addEventListener('pointercancel', end);
  }
  document.querySelectorAll('[data-tb]').forEach(b => {
    const k = b.dataset.tb;
    const on = e => { e.preventDefault(); AU.init(); b.classList.add('down'); if (k === 'L' || k === 'R') tbtn[k] = 1; else edge[k] = 1; };
    const off = () => { b.classList.remove('down'); if (k === 'L' || k === 'R') tbtn[k] = 0; };
    b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('pointerleave', off);
  });

  // ================================================================ 픽셀 도우미
  const ECACHE = new Map();
  function ellSpr(rx, ry, fill, stroke) {
    rx = Math.max(1, Math.round(rx)); ry = Math.max(1, Math.round(ry));
    const key = rx + ',' + ry + fill + stroke; let c = ECACHE.get(key); if (c) return c;
    c = document.createElement('canvas'); c.width = rx * 2 + 1; c.height = ry * 2 + 1;
    const g = c.getContext('2d');
    for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) {
      const v = (x / rx) ** 2 + (y / ry) ** 2; if (v > 1) continue;
      const inner = ((Math.abs(x) + 1) / rx) ** 2 + (y / ry) ** 2 > 1 || (x / rx) ** 2 + ((Math.abs(y) + 1) / ry) ** 2 > 1;
      if (inner && stroke) { g.fillStyle = stroke; g.fillRect(x + rx, y + ry, 1, 1); } else if (fill) { g.fillStyle = fill; g.fillRect(x + rx, y + ry, 1, 1); }
    }
    if (ECACHE.size > 600) ECACHE.clear();
    ECACHE.set(key, c); return c;
  }
  const ell = (x, y, rx, ry, fill, stroke, a) => { const c = ellSpr(rx, ry, fill, stroke); if (a != null) ctx.globalAlpha = a; ctx.drawImage(c, Math.round(x - (c.width - 1) / 2), Math.round(y - (c.height - 1) / 2)); ctx.globalAlpha = 1; };
  const px = (x, y, c, s) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), s || 1, s || 1); };
  function pline(x1, y1, x2, y2, c) { const n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1); ctx.fillStyle = c; for (let i = 0; i <= n; i += 1) ctx.fillRect(Math.round(x1 + (x2 - x1) * i / n), Math.round(y1 + (y2 - y1) * i / n), 1, 1); }

  // 장애물 스프라이트
  const OCOL = {agar: '#ffe7a8', colony: '#ffffff', plt: '#ffc8d8', rbc: '#ff7a8e', soma: '#bba4ff', node: '#8ad8ff', tumor: '#e4a4ec'};
  const OSPR = {};
  function obstSpr(kind, r) {
    const key = kind + r; if (OSPR[key]) return OSPR[key];
    const P = new BM.Pt(r * 2 + 6, r * 2 + 6, r + 3, r + 3), C = BM.pal(OCOL[kind]);
    if (kind === 'rbc') { P.blob(0, 0, r, r * .62, C); P.blob(0, 0, r * .5, r * .28, BM.pal(BM.shade(OCOL.rbc, -.25)), {noOut: 1}); }
    else if (kind === 'soma') { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; P.seg(0, 0, Math.cos(a) * (r + 2), Math.sin(a) * (r + 2), 2, C); } P.blob(0, 0, r * .8, r * .8, C); P.blob(1, -1, r * .3, r * .3, BM.pal('#4a2a9a'), {noOut: 1}); }
    else if (kind === 'tumor') { P.blob(-r * .3, r * .1, r * .7, r * .6, C); P.blob(r * .35, -r * .1, r * .65, r * .7, C); P.blob(0, -r * .4, r * .5, r * .5, C); P.px(-2, -2, C.h); }
    else if (kind === 'colony') { P.blob(0, 0, r, r * .8, C); P.blob(-1, -1, r * .5, r * .35, BM.pal('#ffffff'), {noOut: 1}); }
    else { P.blob(0, 0, r, r * .9, C); P.px(-r * .4, -r * .4, C.h); }
    if (r >= 7 && kind !== 'soma') BM.face(P, -2, kind === 'rbc' ? -2 : -1, {noBlush: r < 9});
    else if (kind === 'soma') BM.face(P, -2, -1, {noBlush: 1});
    return (OSPR[key] = {c: P.canvas(), o: r + 3});
  }

  // 관중(뒤쪽 벽 위의 세포들)
  const CROWD = [];
  (function () {
    const cs = ['#ff9ab0', '#9ad0ff', '#b0f0a0', '#ffe08a', '#d0a8ff', '#ffb880'];
    cs.forEach((c, i) => { const P = new BM.Pt(14, 14, 7, 7), C = BM.pal(c); P.blob(0, 0, 5, 4.5, C); P.px(-2, -1, BM.pack('#1a1030')); P.px(1, -1, BM.pack('#1a1030')); P.px(-1, 1, C.d); CROWD.push(P.canvas()); });
  })();

  // 경기장 바닥
  function makeBG(ar) {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'), A = ARENAS[ar];
    // 뒤쪽 벽
    g.fillStyle = A.wall; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 90; i++) { g.fillStyle = BM.shade(A.wall, .35); const x = Math.random() * W | 0, y = Math.random() * 70 | 0; g.fillRect(x, y, 1, 1); if (i % 5 === 0) { g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); } }
    // 관중석 단
    for (let y = 30; y < 70; y += 10) { g.fillStyle = BM.shade(A.wall, .25 + (y - 30) / 160); g.fillRect(0, y, W, 2); }
    // 알록달록 깃발 줄
    const FL = ['#ff8fb8', '#ffd36a', '#8fe0b0', '#9fd0ff', '#c8a8ff'];
    for (let x = 0; x < W; x += 12) { const sag = Math.sin(x / W * Math.PI * 4) * 2 + 9; g.fillStyle = '#ffffff'; g.fillRect(x, sag | 0, 12, 1); g.fillStyle = FL[(x / 12) % FL.length]; for (let j = 0; j < 6; j++) g.fillRect(x + 3 + (j >> 1), (sag + 1 + j) | 0, 6 - j, 1); }
    // 바닥 (둥근 사각형)
    const fx0 = AB.x0 - 14, fx1 = AB.x1 + 14, fy0 = AB.y0 - 16, fy1 = AB.y1 + 10, R = 18;
    const inside = (x, y) => {
      if (x < fx0 || x > fx1 || y < fy0 || y > fy1) return false;
      const qx = Math.min(x - fx0, fx1 - x), qy = Math.min(y - fy0, fy1 - y);
      return !(qx < R && qy < R && (R - qx) ** 2 + (R - qy) ** 2 > R * R);
    };
    const im = g.getImageData(0, 0, W, H), d = new Uint32Array(im.data.buffer);
    const f0 = BM.pack(A.floor[0]), f1 = BM.pack(A.floor[1]), f2 = BM.pack(A.floor[2]), rim = BM.pack(A.rim), rimD = BM.pack(BM.shade(A.rim, -.45)), out = BM.pack(BM.mix(A.wall, '#8a4a8a', .45));
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (!inside(x, y)) { if (inside(x, y - 3) || inside(x - 1, y - 2) || inside(x + 1, y - 2)) d[y * W + x] = out; continue; }
      const e = !inside(x - 2, y) || !inside(x + 2, y) || !inside(x, y - 2) || !inside(x, y + 2);
      if (e) { d[y * W + x] = y < fy0 + 4 ? rim : rimD; continue; }
      const n = (Math.sin(x * .21 + y * .13) + Math.sin(x * .07 - y * .19) + Math.random() * .8);
      d[y * W + x] = n > 1.1 ? f2 : n < -.9 ? f1 : f0;
    }
    g.putImageData(im, 0, 0);
    // 테마 무늬
    if (ar === 'dish') { for (let i = 0; i < 26; i++) { const x = rnd(fx0 + 10, fx1 - 10), y = rnd(fy0 + 8, fy1 - 8); g.drawImage(ellSpr(rnd(1, 3), rnd(1, 2), '#fffaf0', '#f2d496'), x | 0, y | 0); } }
    if (ar === 'vessel') { for (let y = fy0 + 10; y < fy1; y += 22) for (let x = fx0 + (y % 44 ? 0 : 16); x < fx1; x += 32) g.drawImage(ellSpr(13, 7, null, '#ff97ab'), x | 0, y | 0); }
    if (ar === 'neuron') { g.fillStyle = '#aab8ff'; for (let i = 0; i < 9; i++) { let x = rnd(fx0, fx1), y = rnd(fy0, fy1); for (let k = 0; k < 40; k++) { g.fillRect(x | 0, y | 0, 1, 1); x += rnd(-1, 2); y += rnd(-1, 1); } } }
    if (ar === 'tumor') { for (let i = 0; i < 18; i++) g.drawImage(ellSpr(rnd(3, 8), rnd(2, 5), '#dcb2e8', null), rnd(fx0, fx1) | 0, rnd(fy0, fy1) | 0); }
    // 바닥의 작은 별·하트 무늬
    for (let i = 0; i < 14; i++) { const x = rnd(fx0 + 12, fx1 - 12) | 0, y = rnd(fy0 + 10, fy1 - 8) | 0; g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); }
    // 이름판
    return c;
  }

  // ================================================================ 전투
  let B = null;
  const G = {mode: 'home'};
  const chestZ = r => r.s.legs.lh + r.s.core.h * .6;

  function mkMech(eq, x, team, foe) {
    const s = stats(eq), hm = foe ? .85 + foe.lv * .06 : 1;
    const part = (d, base) => d ? {hp: base * s.partM * hm, max: base * s.partM * hm, broken: false} : null;
    const r = {eq, s, x, y: 154, vx: 0, vy: 0, z: 0, vz: 0, team, face: team ? -1 : 1, aim: team ? Math.PI : 0,
      hp: s.hp * hm, hpMax: s.hp * hm, atp: s.atpMax, bub: 0,
      parts: {head: part(s.head, s.head && s.head.hp), armL: part(s.armL, s.armL && s.armL.hp), armR: part(s.armR, s.armR && s.armR.hp), legs: part(s.legs, s.legs.hp), back: part(s.back, s.back && s.back.hp)},
      cd: {armL: .4, armR: .4, q: 3, e: 3, dash: 0}, st: {}, ext: {armL: 0, armR: 0}, fa: 0, mv: false, flash: 0, dead: false, dmgDone: 0, broken: {},
      ctl: {mx: 0, my: 0, aim: team ? Math.PI : 0, fireL: 0, fireR: 0, q: 0, e: 0, dash: 0, tx: 0, ty: 0}, dashT: 0, dashV: null, ram: 0, smoke: 0};
    if (foe) r.ai = {lv: foe.lv, think: 0, strafe: 1, off: 0, react: .6, skT: 1.5, dodgeT: 0};
    return r;
  }

  function startBattle(fi) {
    const foe = FOES[fi], ar = ARENAS[foe.arena];
    B = {fi, foe, ar, arKey: foe.arena, bg: makeBG(foe.arena), bul: [], fx: [], zones: [], timers: [], t: 0, time: 99, phase: 'intro', pt: 0, shake: 0, hz: 3,
      obst: ar.obst.map(o => ({x: o[0], y: o[1], r: o[2], k: o[3]})), cheer: 0};
    if (ar.haz === 'rbc') for (let i = 0; i < 3; i++) B.obst.push({x: rnd(AB.x0, AB.x1), y: 122 + i * 34, r: 10, k: 'rbc', vx: (i % 2 ? -1 : 1) * rnd(16, 26), mov: 1});
    B.me = mkMech(S.eq, 70, 0, null); B.en = mkMech(foe.eq, 330, 1, foe);
    G.mode = 'battle'; show('scrBattle');
    $('#nmMe').textContent = '내 로봇'; $('#nmEn').textContent = foe.name;
    $('#arenaName').textContent = ar.name;
    buildPartChips('#ptMe', B.me); buildPartChips('#ptEn', B.en);
    setSkillBtns();
    $('#result').classList.add('hidden'); $('#pause').classList.add('hidden');
    banner(`${fi + 1}번째 상대 · ${foe.name}`, HAZ_TXT[ar.haz] || ar.name, 1.6);
    if (!S.help) { S.help = 1; save(); openHelp(); }
  }

  const timer = (t, fn) => B.timers.push({t, fn});
  const fx = o => { o.t = 0; B.fx.push(o); return o; };
  const txt = (x, y, s, col, big) => fx({k: 'txt', x, y, s, col: col || '#fff', life: big ? 1.3 : .7, big});
  const spark = (x, y, col, n, sp) => { for (let i = 0; i < (n || 6); i++) { const a = rnd(0, TAU), v = rnd(30, sp || 110); fx({k: 'p', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, life: rnd(.25, .5), col, star: i % 3 === 0}); } };
  const hearts = (x, y, n) => { for (let i = 0; i < (n || 4); i++) fx({k: 'heart', x: x + rnd(-8, 8), y: y + rnd(-4, 4), vy: -rnd(18, 30), life: rnd(.7, 1.1)}); };
  const confetti = (x, y, n) => { const cs = ['#ff8fb8', '#ffd36a', '#8fe0b0', '#9fd0ff', '#c8a8ff', '#ffffff']; for (let i = 0; i < n; i++) { const a = rnd(-Math.PI, 0), v = rnd(60, 180); fx({k: 'p', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(.8, 1.6), col: cs[i % cs.length], big: i % 4 === 0, conf: 1}); } };
  const ring = (x, y, r, col, life) => fx({k: 'ring', x, y, r, col, life: life || .35});
  const shake = v => { B.shake = Math.max(B.shake, v); };
  const foeOf = r => r === B.me ? B.en : B.me;

  // 맞히기 · 피해
  function hurt(t, amt, src, o) {
    o = o || {};
    if (t.dead || B.phase === 'end') return 0;
    if (t.st.inv > 0 && !o.sure) return 0;
    if (!o.sure && !o.dot) { const dg = t.s.dodge + (t.st.dodge > 0 ? .6 : 0); if (dg && Math.random() < dg) { txt(t.x, t.y - chestZ(t) - 10, '회피', '#9ff'); return 0; } }
    let crit = false;
    if (src && !o.dot) { amt *= src.s.dmgM; if (src.s.crit && Math.random() < src.s.crit) { amt *= 1.6; crit = true; } }
    if (t.st.scan > 0) amt *= 1.3;
    if (t.st.anchor > 0) amt *= .5;
    if (o.dot) amt *= t.s.dotM; else amt *= 1 - Math.min(.45, t.s.armor * .035);
    if (t.bub > 0 && !o.dot) {
      const ab = Math.min(t.bub, amt); t.bub -= ab; amt -= ab;
      if (t.bub <= 0) { t.st.bubble = 0; spark(t.x, t.y - chestZ(t), '#b0e8ff', 10); }
      if (amt <= 0) { ring(t.x, t.y - chestZ(t), 12, '#b0e8ff', .2); return 0; }
    }
    t.hp -= amt;
    if (src) { src.dmgDone += amt; if (src.s.steal) src.hp = Math.min(src.hpMax, src.hp + amt * src.s.steal); }
    if (!o.noPart && !o.dot) partHit(t, amt * .9, o.front);
    if (!o.dot) {
      if (amt >= 4 || !t.flash) t.flash = .07;
      txt(t.x + rnd(-6, 6), t.y - chestZ(t) - 14, (crit ? '치명 ' : '') + Math.round(amt), crit ? '#ffe36a' : t === B.me ? '#ffb0c4' : '#ffffff');
      if (amt > 6) B.cheer = .5;
    }
    if (o.stun && !(t.st.anchor > 0)) t.st.stun = Math.max(t.st.stun || 0, o.stun);
    if (o.kx || o.ky) { const f = (1 - t.s.kbRes) * (t.st.anchor > 0 ? 0 : 1); t.vx += (o.kx || 0) * f; t.vy += (o.ky || 0) * f; }
    if (!o.dot) shake(amt > 15 ? 3 : 1.5);
    if (t.hp <= 0) ko(t);
    return amt;
  }
  const PNAME = {head: '머리', armL: '왼팔', armR: '오른팔', legs: '다리', back: '등 장비'};
  function partHit(t, amt, front) {
    const W_ = {armL: front ? 30 : 22, armR: front ? 30 : 22, legs: 20, head: 10, back: 12};
    const ks = Object.keys(W_).filter(k => t.parts[k] && !t.parts[k].broken);
    if (!ks.length) return;
    let sum = ks.reduce((a, k) => a + W_[k], 0), pick = Math.random() * sum, k = ks[0];
    for (const kk of ks) { pick -= W_[kk]; if (pick <= 0) { k = kk; break; } }
    const p = t.parts[k]; p.hp -= amt;
    if (p.hp <= 0) breakPart(t, k);
  }
  function breakPart(t, k) {
    const p = t.parts[k]; if (!p || p.broken) return;
    p.broken = true; p.hp = 0; t.broken[k] = (k === 'armL' || k === 'armR') ? 'gone' : true;
    if (k === 'armL') t.st.shieldL = 0; if (k === 'armR') t.st.shieldR = 0;
    const y = t.y - chestZ(t);
    if (t.broken[k] === 'gone') fx({k: 'debris', x: t.x, y, z: 0, vx: rnd(-60, 60) - t.face * 40, vy: rnd(-90, -60), rot: 0, vr: rnd(-12, 12), spr: BM.armSpr(t.s[k], BY[t.eq.paint] || BY.p_blue, 2), life: 1.4});
    spark(t.x, y, '#ffb040', 14, 140); spark(t.x, y, '#666', 8, 60);
    txt(t.x, y - 22, PNAME[k] + ' 파괴!', '#ff6a4a', 1); sfx('break'); shake(4);
    updatePartChips();
  }
  function ko(t) {
    if (t.dead) return;
    t.dead = true; t.hp = 0; B.winner = foeOf(t); B.phase = 'ko'; B.pt = 0;
    const y = t.y - chestZ(t);
    for (let i = 0; i < 5; i++) timer(i * .12, () => { spark(t.x + rnd(-10, 10), y + rnd(-10, 10), i % 2 ? '#ffd24a' : '#ff6a3a', 16, 160); ring(t.x, y, 10 + i * 5, '#fff2a0', .4); sfx('boom'); shake(6); });
    ['armL', 'armR', 'head', 'back', 'legs'].forEach(k => { if (t.parts[k] && !t.parts[k].broken) { if (k === 'armL' || k === 'armR') breakPartQuiet(t, k); else { t.parts[k].broken = true; t.broken[k] = true; } } });
    timer(.5, () => confetti(W / 2, 60, 60));
    banner(t === B.me ? '기능 정지…' : 'K.O.!', t === B.me ? '내 로봇이 멈췄어요' : B.foe.name + ' 기능 정지', 1.6);
  }
  function breakPartQuiet(t, k) { const p = t.parts[k]; p.broken = true; p.hp = 0; t.broken[k] = 'gone'; fx({k: 'debris', x: t.x, y: t.y - chestZ(t), z: 0, vx: rnd(-80, 80), vy: rnd(-120, -60), rot: 0, vr: rnd(-12, 12), spr: BM.armSpr(t.s[k], BY[t.eq.paint] || BY.p_blue, 2), life: 1.6}); }

  // 무기
  const cdM = r => r.s.cdM * (r.st.over > 0 ? .55 : 1) * (r.st.anchor > 0 ? .77 : 1);
  function muzzle(r, k, a) {
    const d = r.s[k], sx = r.x + r.face * (k === 'armL' ? -2 : 2), cz = chestZ(r) + r.z;
    return {x: sx + Math.cos(a) * d.len, y: r.y + Math.sin(a) * d.len * .5, z: cz - Math.sin(a) * d.len * .5 * 0};
  }
  function bullet(r, o) { o.own = r; o.t = 0; o.z = o.z != null ? o.z : chestZ(r) + r.z; if (r.st.lock > 0 && !o.home && o.kind !== 'gas') { o.home = 2.2; } B.bul.push(o); return o; }
  function fire(r, k) {
    const d = r.s[k], P = r.parts[k];
    if (!d || !P || P.broken || r.st.stun > 0 || r.cd[k] > 0 || r.charge || r.dead) return;
    if (r.atp < d.atp) { if (r === B.me && !r.noAtpT) { r.noAtpT = .6; txt(r.x, r.y - chestZ(r) - 20, 'ATP 부족', '#ffd24a'); sfx('deny'); } return; }
    r.atp -= d.atp; r.cd[k] = d.cd * cdM(r);
    const sm = r.s.spreadM * (r.parts.head && r.parts.head.broken ? 2.2 : 1);
    const a = r.aim, m = muzzle(r, k, a), t = foeOf(r);
    switch (d.kind) {
      case 'melee': r.ext[k] = 9; sfx('swing'); timer(.07, () => meleeHit(r, d, k)); break;
      case 'gun': bullet(r, {x: m.x, y: m.y, a: a + rnd(-1, 1) * d.spread * sm, v: d.spd, dmg: d.dmg, life: d.range / d.spd, kind: 'dot', rr: 2}); r.ext[k] = -2; sfx('pew'); break;
      case 'shot': for (let i = 0; i < d.n; i++) bullet(r, {x: m.x, y: m.y, a: a + (i / (d.n - 1) - .5) * d.spread * Math.max(.6, sm) + rnd(-.04, .04), v: d.spd * rnd(.9, 1.05), dmg: d.dmg, life: d.range / d.spd, kind: 'spine', rr: 2}); r.ext[k] = -3; sfx('spine'); break;
      case 'harpoon': bullet(r, {x: m.x, y: m.y, a: a + rnd(-.03, .03) * sm, v: d.spd, dmg: d.dmg, life: d.range / d.spd, kind: 'harpoon', rr: 3, pull: 1, arm: k}); r.ext[k] = 6; sfx('spine'); break;
      case 'spray': for (let i = 0; i < d.n; i++) bullet(r, {x: m.x, y: m.y, a: a + rnd(-.38, .38), v: rnd(100, 140), dmg: d.dmg, life: d.range / 120, kind: 'gas', rr: 5, poison: d.poison, pierce: 1, hit: new Set()}); AU.noise(.12, .04, 2500); break;
      case 'missile': for (let i = 0; i < d.n; i++) bullet(r, {x: m.x, y: m.y, a: a + (i ? .6 : -.6), v: d.spd, dmg: d.dmg, life: 2.4, kind: 'ab', rr: 3, home: 3.4}); sfx('pew'); break;
      case 'lob': {
        let tx = t.x + rnd(-14, 14) * sm, ty = t.y + rnd(-10, 10) * sm;
        if (r === B.me && !useAuto()) { tx = mouse.x; ty = mouse.y + 6; }
        const dd = Math.hypot(tx - r.x, ty - r.y); if (dd > d.range) { tx = r.x + (tx - r.x) / dd * d.range; ty = r.y + (ty - r.y) / dd * d.range; }
        tx = clamp(tx, AB.x0, AB.x1); ty = clamp(ty, AB.y0, AB.y1);
        const T = .55 + dd / 400;
        bullet(r, {x: m.x, y: m.y, kind: 'acid', rr: 4, dmg: d.dmg, splash: d.splash, lob: {sx: m.x, sy: m.y, tx, ty, T, h: 60 + dd * .15}, life: T + .1, sky: 1});
        B.zones.push({k: 'warn', x: tx, y: ty, r: d.splash, t: 0, T, col: '#ff5a9a'});
        r.ext[k] = -3; AU.t(220, .2, 'sine', .06, 520); break;
      }
      case 'zap': {
        const dx = t.x - r.x, dy = t.y - r.y, dd = Math.hypot(dx, dy), ang = Math.abs(angDiff(Math.atan2(dy, dx), a));
        let ex, ey, hit = false;
        if (dd < d.range && ang < .55 && los(r, t) && !t.dead) { ex = t.x; ey = t.y - chestZ(t) + rnd(-4, 4); hit = true; }
        else { const L = rayLen(m.x, m.y, a, d.range); ex = m.x + Math.cos(a) * L; ey = m.y + Math.sin(a) * L - chestZ(r); }
        fx({k: 'bolt', x1: m.x, y1: m.y - chestZ(r) - r.z, x2: ex, y2: ey, life: .14, col: '#9ff4ff'});
        if (hit) { hurt(t, d.dmg, r); t.st.slow = Math.max(t.st.slow || 0, d.slow); spark(ex, ey, '#9ff4ff', 6); }
        sfx('zap'); break;
      }
      case 'beam': r.charge = {t: d.charge, k}; sfx('charge'); break;
      case 'drone': for (let i = 0; i < d.n; i++) bullet(r, {x: m.x, y: m.y, a: a + (i ? 1.3 : -1.3), v: 120, dmg: d.dmg, life: 4.5, kind: 'drone', rr: 4, home: 4, delay: .35}); AU.t(400, .15, 'square', .04, 700); break;
      case 'shield': r.st[k === 'armL' ? 'shieldL' : 'shieldR'] = 1.2; r.ext[k] = 4; AU.t(500, .1, 'sine', .05, 300); break;
    }
  }
  function meleeHit(r, d, k) {
    if (r.dead) return; const t = foeOf(r);
    const dx = t.x - r.x, dy = t.y - r.y, dd = Math.hypot(dx, dy);
    if (t.dead || dd > d.range + 10 || Math.abs((t.z) - (r.z)) > 16) return;
    if (dx * Math.cos(r.aim) + dy * Math.sin(r.aim) < -4) return;
    const n = dd || 1;
    if (hurt(t, d.dmg, r, {stun: d.stun, kx: dx / n * d.knock, ky: dy / n * d.knock, front: 1}) > 0) { spark(t.x - dx / n * 6, t.y - chestZ(t), '#ffd890', 9, 120); sfx('hit'); }
    if (t.s.thorns && !r.dead) hurt(r, t.s.thorns, t, {noPart: 1, sure: 1});
  }
  function fireBeam(r, k) {
    if (r.dead || !r.parts[k] || r.parts[k].broken || r.st.stun > 0) return;
    const d = r.s[k], a = r.aim, m = muzzle(r, k, a), t = foeOf(r);
    const L = rayLen(m.x, m.y, a, d.range), ex = m.x + Math.cos(a) * L, ey = m.y + Math.sin(a) * L;
    fx({k: 'beam', x1: m.x, y1: m.y - chestZ(r) - r.z, x2: ex, y2: ey - chestZ(r), life: .22, col: '#7affa0'});
    // 선분과 상대 사이 거리
    const ux = Math.cos(a), uy = Math.sin(a), wx = t.x - m.x, wy = t.y - m.y, along = wx * ux + wy * uy, perp = Math.abs(wx * uy - wy * ux);
    if (!t.dead && along > 0 && along < L + 6 && perp < 12 && t.z < 18) { hurt(t, d.dmg, r, {front: 1}); spark(t.x, t.y - chestZ(t), '#7affa0', 10); }
    r.ext[k] = -4; sfx('beam'); shake(2);
  }
  const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return d; };
  function segCircle(x1, y1, x2, y2, cx, cy, r) {
    const dx = x2 - x1, dy = y2 - y1, L2 = dx * dx + dy * dy || 1; let t = ((cx - x1) * dx + (cy - y1) * dy) / L2; t = clamp(t, 0, 1);
    const ex = x1 + dx * t - cx, ey = y1 + dy * t - cy; return ex * ex + ey * ey < r * r;
  }
  const los = (a, b) => !B.obst.some(o => segCircle(a.x, a.y, b.x, b.y, o.x, o.y, o.r * .9));
  function rayLen(x, y, a, max) {
    const ux = Math.cos(a), uy = Math.sin(a); let best = max;
    B.obst.forEach(o => { const wx = o.x - x, wy = o.y - y, al = wx * ux + wy * uy; if (al <= 0) return; const pp = wx * uy - wy * ux; if (Math.abs(pp) < o.r) { const h = al - Math.sqrt(o.r * o.r - pp * pp); if (h < best) best = Math.max(0, h); } });
    return best;
  }

  // 기술
  function canSkill(r, k, part) { return !r.dead && r.cd[k] <= 0 && !(r.st.stun > 0) && (!part || (r.parts[part] && !r.parts[part].broken)); }
  function skillQ(r) {
    const d = r.s.back; if (!d || !canSkill(r, 'q', 'back')) return;
    r.cd.q = d.skill.cd * cdM(r) / (r.st.over > 0 ? .55 : 1) * (r.st.anchor > 0 ? 1.3 : 1);
    const t = foeOf(r), cz = chestZ(r);
    txt(r.x, r.y - cz - 26, d.skill.name, '#ffe08a', 1); sfx('skill');
    switch (d.skill.id) {
      case 'atp': r.atp = Math.min(r.s.atpMax, r.atp + 60); spark(r.x, r.y - cz, '#ffd24a', 14, 90); ring(r.x, r.y - cz, 16, '#ffd24a'); break;
      case 'photo': r.st.photo = 2; spark(r.x, r.y - cz, '#8fe07a', 10); hearts(r.x, r.y - cz, 5); break;
      case 'leap': {
        const tx = clamp(t.x + rnd(-8, 8), AB.x0, AB.x1), ty = clamp(t.y + rnd(-6, 6), AB.y0, AB.y1), T = 1.05;
        r.vz = 520 * T / 2; r.z = 1; r.dashT = T; r.dashV = {x: (tx - r.x) / T, y: (ty - r.y) / T}; r.land = {dmg: 18, r: 34, ground: 1};
        B.zones.push({k: 'warn', x: tx, y: ty, r: 34, t: 0, T, col: '#ffb040'}); AU.t(300, .3, 'sine', .06, 900); break;
      }
      case 'barrage':
        for (let i = 0; i < 6; i++) {
          const tx = clamp(t.x + rnd(-36, 36), AB.x0, AB.x1), ty = clamp(t.y + rnd(-22, 22), AB.y0, AB.y1), T = .7 + i * .14;
          B.zones.push({k: 'warn', x: tx, y: ty, r: 16, t: 0, T, col: '#ff7ad0', fall: 'ves'});
          timer(T, () => blast(r, tx, ty, 16, 10, '#ff9ad8', {ground: 0}));
        }
        for (let i = 0; i < 6; i++) fx({k: 'p', x: r.x - r.face * 6, y: r.y - cz - 10, vx: rnd(-20, 20), vy: -220, life: .5, col: '#f0a0d0', big: 1});
        break;
      case 'repair':
        ['head', 'armL', 'armR', 'legs'].forEach(k => { const p = r.parts[k]; if (p && p.broken) { p.broken = false; p.hp = p.max * .5; r.broken[k] = false; } });
        r.hp = Math.min(r.hpMax, r.hp + r.hpMax * .1); spark(r.x, r.y - cz, '#ffd890', 12); hearts(r.x, r.y - cz, 4); ring(r.x, r.y - cz, 18, '#ffe0a0'); updatePartChips(); break;
      case 'bubble': r.bub = 35; r.st.bubble = 5; break;
      case 'cloak': r.st.cloak = 3; spark(r.x, r.y - cz, '#c0a0ff', 10); break;
      case 'erupt': {
        const dx = t.x - r.x, dy = t.y - r.y, n = Math.hypot(dx, dy) || 1;
        for (let i = 1; i <= 8; i++) {
          const sx = r.x + dx / n * i * 17, sy = r.y + dy / n * i * 17; if (sx < AB.x0 - 4 || sx > AB.x1 + 4 || sy < AB.y0 - 4 || sy > AB.y1 + 4) break;
          const T = .3 + i * .07;
          B.zones.push({k: 'crack', x: sx, y: sy, t: 0, T, col: '#8a6a3a'});
          timer(T, () => {
            fx({k: 'spike', x: sx, y: sy, life: .55, col: '#b08a50'}); spark(sx, sy, '#6a4a2a', 4, 50);
            if (!t.dead && !t.s.legs.hover && t.z < 6 && Math.hypot(t.x - sx, t.y - sy) < 13 && !t.hitErupt) { t.hitErupt = 1; hurt(t, 20, r, {stun: .6}); t.vz = 200; t.z = 1; timer(.6, () => { t.hitErupt = 0; }); }
          });
        }
        AU.t(120, .4, 'sawtooth', .05, 60); break;
      }
    }
  }
  function skillE(r) {
    const d = r.s.head; if (!d || !canSkill(r, 'e', 'head')) return;
    r.cd.e = d.skill.cd * r.s.cdM;
    const t = foeOf(r), cz = chestZ(r);
    txt(r.x, r.y - cz - 26, d.skill.name, '#9fe8ff', 1); sfx('skill');
    switch (d.skill.id) {
      case 'regen': r.hp = Math.min(r.hpMax, r.hp + r.hpMax * .12); hearts(r.x, r.y - cz, 6); break;
      case 'lock': r.st.lock = 4; ring(t.x, t.y - chestZ(t), 12, '#ff5a5a', .5); break;
      case 'scan': t.st.scan = 5; t.st.cloak = 0; ring(t.x, t.y - chestZ(t), 14, '#ffd24a', .5); break;
      case 'dodge': r.st.dodge = 3; break;
      case 'over': r.st.over = 4; spark(r.x, r.y - cz - 10, '#ff80c0', 10); break;
      case 'hack': t.atp = Math.max(0, t.atp - 40); t.st.hack = 4; fx({k: 'bolt', x1: r.x, y1: r.y - cz - 8, x2: t.x, y2: t.y - chestZ(t), life: .3, col: '#c0a0ff'}); break;
    }
  }
  function dash(r) {
    const L = r.s.legs, d = L.dash; if (!canSkill(r, 'dash', 'legs') || r.z > 2 || r.dashT > 0) return;
    const cost = d.id === 'anchor' ? 0 : 10; if (r.atp < cost) return;
    r.atp -= cost;
    let dx = r.ctl.mx, dy = r.ctl.my; const m = Math.hypot(dx, dy);
    if (m < .2) { dx = Math.cos(r.aim); dy = Math.sin(r.aim); } else { dx /= m; dy /= m; }
    const go = (v, T, inv) => { r.dashV = {x: dx * v, y: dy * v}; r.dashT = T; r.st.inv = inv || 0; };
    sfx('dash');
    switch (d.id) {
      case 'dash': go(260, .16, .12); r.cd.dash = 1.2; break;
      case 'glide': go(300, .3, .15); r.cd.dash = 1.4; break;
      case 'thrust': go(350, .25, .2); r.cd.dash = 1.5; break;
      case 'blob': go(220, .2, .1); r.hp = Math.min(r.hpMax, r.hp + 6); r.cd.dash = 1.8; break;
      case 'hop': r.vz = 250; r.z = 1; go(110, .96, 0); r.land = {dmg: 8, r: 22, ground: 1}; r.cd.dash = 2.2; break;
      case 'ram': go(300, .32, 0); r.ram = .32; r.cd.dash = 2.4; break;
      case 'anchor': r.st.anchor = 2.5; r.cd.dash = 6; ring(r.x, r.y, 14, '#e08a50', .4); txt(r.x, r.y - chestZ(r) - 26, '흡착 고정', '#ffc890', 1); break;
    }
    for (let i = 0; i < 5; i++) fx({k: 'p', x: r.x - dx * 6, y: r.y - 2, vx: -dx * rnd(30, 70) + rnd(-15, 15), vy: rnd(-25, 0), life: .3, col: '#e8e0f8'});
  }
  // 폭발 (ground: 땅을 타고 퍼지는 충격 → 떠 있는 다리는 무시)
  function blast(src, x, y, r, dmg, col, o) {
    o = o || {};
    spark(x, y - 4, col, 12, 130); ring(x, y, r, col, .35); sfx('boom'); shake(3);
    [B.me, B.en].forEach(t => {
      if (t === src && !o.self) return; if (t.dead) return;
      if (o.ground && (t.s.legs.hover || t.z > 6)) return;
      const dd = Math.hypot(t.x - x, (t.y - y) * 1.3); if (dd > r + 8) return;
      const n = dd || 1; hurt(t, dmg, src, {kx: (t.x - x) / n * 90, ky: (t.y - y) / n * 60});
    });
  }

  // ================================================================ 조종
  const useAuto = () => TOUCH || S.auto || !mouse.moved;
  function playerCtl(r) {
    const c = r.ctl;
    c.fireL = c.fireR = 0;
    if (B.phase !== 'fight' || r.dead) { c.mx = c.my = 0; edge.q = edge.e = edge.dash = 0; return; }
    let mx = (K.d || K.arrowright ? 1 : 0) - (K.a || K.arrowleft ? 1 : 0), my = (K.s || K.arrowdown ? 1 : 0) - (K.w || K.arrowup ? 1 : 0);
    if (joy.on) { mx = joy.x; my = joy.y; }
    const m = Math.hypot(mx, my); if (m > 1) { mx /= m; my /= m; }
    c.mx = mx; c.my = my;
    const t = B.en;
    if (useAuto()) { const lead = Math.min(.35, Math.hypot(t.x - r.x, t.y - r.y) / 300); c.aim = Math.atan2(t.y + t.vy * lead - r.y, t.x + t.vx * lead - r.x); }
    else c.aim = Math.atan2(mouse.y + chestZ(r) - r.y, mouse.x - r.x);
    c.fireL = mouse.l || K.j || tbtn.L ? 1 : 0; c.fireR = mouse.r || K.k || tbtn.R ? 1 : 0;
    if (edge.q) skillQ(r); if (edge.e) skillE(r); if (edge.dash) dash(r);
    edge.q = edge.e = edge.dash = 0;
  }
  function aiCtl(r, t, dt) {
    const A = r.ai, c = r.ctl;
    c.fireL = c.fireR = 0;
    if (B.phase !== 'fight' || r.dead) { c.mx = c.my = 0; return; }
    A.think -= dt; A.skT -= dt; A.dodgeT -= dt;
    const dx = t.x - r.x, dy = t.y - r.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
    if (A.think <= 0) { A.think = rnd(.6, 1.4); A.strafe = Math.random() < .5 ? -1 : 1; A.offT = rnd(-1, 1); }
    const wp = ['armL', 'armR'].filter(k => r.s[k] && !r.parts[k].broken && r.s[k].kind !== 'shield');
    let pref = wp.length ? Math.min(...wp.map(k => r.s[k].range)) * .65 : 18;
    if (wp.length && wp.every(k => r.s[k].kind === 'melee')) pref = 16;
    if (!wp.length && r.s.legs.dash.id === 'ram') pref = 10;
    const low = r.hp / r.hpMax < .3;
    if (low && A.lv > 3 && pref > 40) pref *= 1.3;
    let mx = ux * clamp((d - pref) / 26, -1, 1), my = uy * clamp((d - pref) / 26, -1, 1);
    const sf = d < pref * 1.4 ? .8 : .35; mx += -uy * A.strafe * sf; my += ux * A.strafe * sf;
    B.obst.forEach(o => { const ox = r.x - o.x, oy = r.y - o.y, od = Math.hypot(ox, oy); if (od < o.r + 20) { mx += ox / od * 1.2; my += oy / od * 1.2; } });
    if (r.x < AB.x0 + 20) mx += 1; if (r.x > AB.x1 - 20) mx -= 1; if (r.y < AB.y0 + 14) my += 1; if (r.y > AB.y1 - 14) my -= 1;
    // 피하기
    let threat = null;
    for (const b of B.bul) {
      if (b.own !== t || b.lob) continue;
      const bx = r.x - b.x, by = r.y - b.y, bd = Math.hypot(bx, by); if (bd > 80) continue;
      const vx = Math.cos(b.a), vy = Math.sin(b.a); if ((bx * vx + by * vy) / bd > .85) { threat = {vx, vy}; break; }
    }
    B.zones.forEach(z => { if ((z.k === 'warn' || z.k === 'crack') && Math.hypot(r.x - z.x, r.y - z.y) < (z.r || 14) + 10) { const ox = r.x - z.x, oy = r.y - z.y, od = Math.hypot(ox, oy) || 1; mx += ox / od * 2.2; my += oy / od * 2.2; } });
    if (threat) { mx += -threat.vy * A.strafe * 1.5; my += threat.vx * A.strafe * 1.5; }
    const mm = Math.hypot(mx, my); if (mm > 1) { mx /= mm; my /= mm; }
    c.mx = mx; c.my = my;
    // 조준
    const cloak = t.st.cloak > 0;
    const err = (.42 / A.lv + (cloak ? .8 : 0)) * (r.parts.head && r.parts.head.broken ? 2 : 1);
    A.off += (A.offT * err - A.off) * Math.min(1, dt * 3);
    const lead = A.lv > 2 ? Math.min(.4, d / 260) * Math.min(1, A.lv / 6) : 0;
    c.aim = Math.atan2(t.y + t.vy * lead - r.y, t.x + t.vx * lead - r.x) + A.off;
    // 쏘기 (반응 지연)
    const see = los(r, t);
    if (see) A.react -= dt; else A.react = Math.max(A.react, .7 - A.lv * .08);
    if (A.react <= 0 && !t.dead) {
      wp.forEach(k => {
        const w = r.s[k], inR = d < w.range * (w.kind === 'melee' ? 1 : 1.05);
        const reserve = r.atp < 20 && w.atp > 0 && Math.random() < .6;
        if (inR && !reserve && (see || w.kind === 'lob' || w.kind === 'drone' || w.kind === 'missile')) c[k === 'armL' ? 'fireL' : 'fireR'] = 1;
      });
    }
    ['armL', 'armR'].forEach(k => { if (r.s[k] && r.s[k].kind === 'shield' && threat && Math.random() < .3 + A.lv * .08) fire(r, k); });
    if (c.fireL) fire(r, 'armL'); if (c.fireR) fire(r, 'armR');
    // 대시
    const dd = r.s.legs.dash.id;
    if (threat && A.dodgeT <= 0 && Math.random() < .05 + A.lv * .06) { A.dodgeT = 1.2; if (dd !== 'anchor' && dd !== 'ram') dash(r); }
    else if (dd === 'ram' && d < 90 && d > 20 && Math.random() < dt * (.4 + A.lv * .15)) { c.mx = ux; c.my = uy; dash(r); }
    else if (pref < 30 && d > 70 && Math.random() < dt * (.3 + A.lv * .1) && dd !== 'anchor') { c.mx = ux; c.my = uy; dash(r); }
    else if (dd === 'anchor' && d < pref * 1.3 && d > 30 && Math.random() < dt * .2 * A.lv) dash(r);
    // 기술
    if (A.skT <= 0) {
      A.skT = rnd(.6, 1.6) - A.lv * .05;
      const q = r.s.back && r.s.back.skill.id, hpR = r.hp / r.hpMax, anyBroken = ['armL', 'armR', 'legs', 'head'].some(k => r.parts[k] && r.parts[k].broken);
      const want = {atp: r.atp < 35, photo: hpR < .6, leap: d > 60, barrage: d < 230, repair: anyBroken || hpR < .4, bubble: !!threat || hpR < .65, cloak: hpR < .7 && Math.random() < .5, erupt: d < 150}[q];
      if (q && want && Math.random() < .35 + A.lv * .09) skillQ(r);
      const e = r.s.head && r.s.head.skill.id;
      const wantE = {regen: hpR < .7, lock: d < 200 && see, scan: d < 180, dodge: !!threat, over: d < pref * 1.6, hack: t.atp > 40}[e];
      if (e && wantE && Math.random() < .3 + A.lv * .09) skillE(r);
    }
  }

  // ================================================================ 갱신
  const TIMERS = ['stun', 'slow', 'poison', 'cloak', 'bubble', 'lock', 'scan', 'dodge', 'over', 'anchor', 'hack', 'shieldL', 'shieldR', 'inv', 'photo'];
  function mechUpdate(r, dt) {
    const s = r.s, st = r.st;
    TIMERS.forEach(k => { if (st[k] > 0) st[k] = Math.max(0, st[k] - dt); });
    if (!(st.bubble > 0)) r.bub = 0;
    for (const k in r.cd) r.cd[k] = Math.max(0, r.cd[k] - dt);
    if (r.noAtpT) r.noAtpT = Math.max(0, r.noAtpT - dt);
    r.flash = Math.max(0, r.flash - dt);
    if (!r.dead) {
      if (!(st.hack > 0)) r.atp = Math.min(s.atpMax, r.atp + s.gen * dt);
      if (s.regen && r.parts.back && !r.parts.back.broken) r.hp = Math.min(r.hpMax, r.hp + s.regen * dt);
      if (st.photo > 0) r.hp = Math.min(r.hpMax, r.hp + r.hpMax * .11 * dt);
      if (st.poison > 0) hurt(r, (r.poisonDps || 4) * dt, r.poisonSrc, {dot: 1, sure: 1});
    }
    // 이동
    if (r.dashT > 0 && r.dashV) {
      r.dashT -= dt; r.vx = r.dashV.x; r.vy = r.dashV.y;
      if (r.ram > 0) { r.ram -= dt; const t = foeOf(r); if (!t.dead && Math.hypot(t.x - r.x, t.y - r.y) < 22) { r.ram = 0; const n = Math.hypot(r.dashV.x, r.dashV.y) || 1; hurt(t, 14, r, {kx: r.dashV.x / n * 220, ky: r.dashV.y / n * 220, stun: .3, front: 1}); sfx('hit'); r.dashT = 0; } }
      if (r.dashT <= 0) { r.dashV = null; if (r.z <= 0) { r.vx *= .3; r.vy *= .3; } }
    } else {
      let spd = s.spd * (r.parts.legs.broken ? .5 : 1) * (st.slow > 0 ? .55 : 1) * (r.charge ? .35 : 1);
      if (st.stun > 0 || st.anchor > 0 || r.dead) spd = 0;
      const k = Math.min(1, dt * (r.z > 0 ? 2 : 9));
      r.vx += (r.ctl.mx * spd - r.vx) * k; r.vy += (r.ctl.my * spd - r.vy) * k;
    }
    r.x += r.vx * dt; r.y += r.vy * dt;
    if (r.x < AB.x0) { r.x = AB.x0; r.vx = Math.abs(r.vx) * .3; } if (r.x > AB.x1) { r.x = AB.x1; r.vx = -Math.abs(r.vx) * .3; }
    if (r.y < AB.y0) { r.y = AB.y0; r.vy = Math.abs(r.vy) * .3; } if (r.y > AB.y1) { r.y = AB.y1; r.vy = -Math.abs(r.vy) * .3; }
    if (r.z < 10) B.obst.forEach(o => { const ox = r.x - o.x, oy = r.y - o.y, od = Math.hypot(ox, oy), R = o.r + 8; if (od < R && od > .01) { r.x = o.x + ox / od * R; r.y = o.y + oy / od * R; if (o.mov) { r.vx += o.vx * .5; } } });
    // 높이
    if (r.z > 0 || r.vz > 0) {
      r.vz -= 520 * dt; r.z += r.vz * dt;
      if (r.z <= 0) { r.z = 0; r.vz = 0; landing(r); }
    }
    // 조준·모습
    if (!r.dead) { r.aim = r.ctl.aim; r.face = Math.cos(r.aim) >= 0 ? 1 : -1; }
    r.mv = Math.hypot(r.vx, r.vy) > 10 && r.z <= 0;
    r.fa += dt * (r.mv ? Math.max(8, s.spd / 7) : 5);
    r.ext.armL += (0 - r.ext.armL) * Math.min(1, dt * 14); r.ext.armR += (0 - r.ext.armR) * Math.min(1, dt * 14);
    if (r.charge) { r.charge.t -= dt; if (r.charge.t <= 0) { const k = r.charge.k; r.charge = null; fireBeam(r, k); } }
    // 부서진 곳 연기
    r.smoke -= dt;
    if (r.smoke <= 0 && (Object.values(r.broken).some(Boolean) || r.hp / r.hpMax < .3)) { r.smoke = .12; fx({k: 'smoke', x: r.x + rnd(-6, 6), y: r.y - chestZ(r) - r.z + rnd(-8, 4), vx: rnd(-6, 6), vy: -18, life: .8}); }
  }
  function landing(r) {
    if (r.land) {
      const L = r.land; r.land = null;
      ring(r.x, r.y, L.r, '#ffd890', .4); spark(r.x, r.y, '#c8b080', 12, 120); sfx('boom'); shake(4);
      const t = foeOf(r);
      if (!t.dead && !(L.ground && (t.s.legs.hover || t.z > 6)) && Math.hypot(t.x - r.x, (t.y - r.y) * 1.3) < L.r + 8) { const n = Math.hypot(t.x - r.x, t.y - r.y) || 1; hurt(t, L.dmg, r, {kx: (t.x - r.x) / n * 160, ky: (t.y - r.y) / n * 110, stun: .25}); }
    } else if (r.vz === 0) { spark(r.x, r.y, '#c8b080', 4, 40); }
  }
  function updateBullets(dt) {
    for (let i = B.bul.length - 1; i >= 0; i--) {
      const b = B.bul[i], own = b.own, t = foeOf(own);
      b.t += dt; b.life -= dt;
      let dead = b.life <= 0;
      if (b.lob) {
        const L = b.lob, u = Math.min(1, b.t / L.T);
        b.x = L.sx + (L.tx - L.sx) * u; b.y = L.sy + (L.ty - L.sy) * u; b.z = chestZ(own) * (1 - u) + Math.sin(u * Math.PI) * L.h;
        if (u >= 1) {
          blast(own, b.x, b.y, b.splash, b.dmg, '#ff7ab0', {});
          if (b.kind === 'acid') B.zones.push({k: 'acid', x: b.x, y: b.y, r: 14, life: 2.6, t: 0, dps: 5, own});
          B.bul.splice(i, 1); continue;
        }
        if (dead) B.bul.splice(i, 1);
        continue;
      }
      if (b.delay > 0) { b.delay -= dt; b.v *= .96; }
      else if (b.home && !t.dead && !(t.st.cloak > 0)) {
        const ta = Math.atan2(t.y - b.y, t.x - b.x); b.a += clamp(angDiff(ta, b.a), -b.home * dt, b.home * dt);
        if (b.kind === 'drone') b.v = Math.min(170, b.v + 80 * dt);
      }
      b.x += Math.cos(b.a) * b.v * dt; b.y += Math.sin(b.a) * b.v * dt;
      if (b.kind === 'gas') { b.v *= Math.pow(.2, dt); b.rr += dt * 6; }
      if (b.kind === 'ab' && Math.random() < .5) fx({k: 'p', x: b.x, y: b.y - b.z, vx: 0, vy: 0, life: .2, col: '#e8f0ff'});
      if (b.x < AB.x0 - 16 || b.x > AB.x1 + 16 || b.y < AB.y0 - 24 || b.y > AB.y1 + 12) dead = true;
      if (!dead && b.kind !== 'gas') for (const o of B.obst) if (Math.hypot(b.x - o.x, b.y - o.y) < o.r + 1) { dead = true; spark(b.x, b.y - b.z, '#ffffff', 3, 50); break; }
      if (!dead && !t.dead && t.z < 16 && Math.hypot(b.x - t.x, b.y - t.y) < 9 + b.rr * .5) {
        if (!(b.hit && b.hit.has(t))) {
          // 방패
          const blockK = ['shieldL', 'shieldR'].find(k => t.st[k] > 0 && Math.abs(angDiff(Math.atan2(b.y - t.y, b.x - t.x), t.aim)) < 1.25);
          if (blockK && b.kind !== 'gas') { spark(b.x, b.y - b.z, '#a8dcff', 6, 70); AU.t(1200, .05, 'square', .03); dead = true; }
          else {
            const n = Math.hypot(Math.cos(b.a), Math.sin(b.a));
            const got = hurt(t, b.dmg, own, {kx: Math.cos(b.a) / n * (b.kind === 'spine' ? 20 : 12), ky: Math.sin(b.a) / n * 10});
            if (b.poison && got >= 0) { t.st.poison = 2; t.poisonDps = b.poison; t.poisonSrc = own; }
            if (b.pull && got > 0) { const dx = own.x - t.x, dy = own.y - t.y, dd = Math.hypot(dx, dy) || 1; t.vx += dx / dd * 260 * (1 - t.s.kbRes); t.vy += dy / dd * 180 * (1 - t.s.kbRes); t.st.stun = Math.max(t.st.stun || 0, .3); }
            if (b.kind !== 'gas') { spark(b.x, b.y - b.z, b.kind === 'drone' ? '#c0b0ff' : '#ffe8a0', 5); sfx('hit'); }
            if (b.hit) b.hit.add(t);
            if (!b.pierce) dead = true;
          }
        }
      }
      if (dead) B.bul.splice(i, 1);
    }
  }
  function updateZones(dt) {
    for (let i = B.zones.length - 1; i >= 0; i--) {
      const z = B.zones[i]; z.t += dt;
      if (z.k === 'acid') {
        z.life -= dt;
        [B.me, B.en].forEach(t => { if (!t.dead && !t.s.legs.hover && t.z < 3 && Math.hypot(t.x - z.x, (t.y - z.y) * 1.4) < z.r + 6) { t.st.slow = Math.max(t.st.slow || 0, .15); hurt(t, z.dps * dt, z.own, {dot: 1, sure: 1}); } });
        if (z.life <= 0) B.zones.splice(i, 1);
      } else if (z.t >= z.T) B.zones.splice(i, 1);
    }
    for (let i = B.timers.length - 1; i >= 0; i--) { const t = B.timers[i]; t.t -= dt; if (t.t <= 0) { B.timers.splice(i, 1); t.fn(); } }
  }
  function updateHazard(dt) {
    const hz = B.ar.haz;
    B.obst.forEach(o => { if (o.mov) { o.x += o.vx * dt; if (o.x > AB.x1 + 24) o.x = AB.x0 - 24; if (o.x < AB.x0 - 24) o.x = AB.x1 + 24; } });
    if (B.phase !== 'fight' || !hz || hz === 'rbc') return;
    B.hz -= dt;
    if (B.hz > 0) return;
    if (hz === 'spark') {
      B.hz = rnd(4, 6);
      [B.me, B.en, null].forEach(t => {
        const x = clamp(t ? t.x + rnd(-24, 24) : rnd(AB.x0, AB.x1), AB.x0, AB.x1), y = clamp(t ? t.y + rnd(-16, 16) : rnd(AB.y0, AB.y1), AB.y0, AB.y1);
        B.zones.push({k: 'warn', x, y, r: 18, t: 0, T: 1.1, col: '#7ad0ff'});
        timer(1.1, () => { fx({k: 'bolt', x1: x + rnd(-10, 10), y1: 0, x2: x, y2: y, life: .2, col: '#c8f0ff'}); blast(null, x, y, 18, 10, '#9fe8ff', {}); });
      });
    } else if (hz === 'acid') {
      B.hz = rnd(4.5, 6);
      for (let i = 0; i < 2; i++) {
        const t = i ? B.en : B.me, x = clamp(t.x + rnd(-40, 40), AB.x0, AB.x1), y = clamp(t.y + rnd(-26, 26), AB.y0, AB.y1);
        B.zones.push({k: 'crack', x, y, t: 0, T: .9, col: '#c06ac0', big: 1});
        timer(.9, () => { spark(x, y, '#e0a0e0', 10, 90); B.zones.push({k: 'acid', x, y, r: 16, life: 4, t: 0, dps: 6, own: null}); });
      }
    }
  }
  function updateFx(dt) {
    for (let i = B.fx.length - 1; i >= 0; i--) {
      const f = B.fx[i]; f.t += dt;
      if (f.k === 'p') { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += (f.conf ? 120 : 160) * dt; if (f.conf) f.vx *= Math.pow(.4, dt); }
      if (f.k === 'heart') f.y += f.vy * dt;
      if (f.k === 'smoke') { f.x += f.vx * dt; f.y += f.vy * dt; }
      if (f.k === 'debris') { f.x += f.vx * dt; f.z = (f.z || 0); f.vy += 300 * dt; f.y += f.vy * dt; f.rot += f.vr * dt; if (f.t > .5 && f.vy > 0 && !f.stop) { f.stop = 1; f.vy = -f.vy * .3; f.vx *= .5; f.vr *= .4; } }
      if (f.k === 'txt') f.y -= dt * 18;
      if (f.t >= f.life) B.fx.splice(i, 1);
    }
    B.shake = Math.max(0, B.shake - dt * 14);
    B.cheer = Math.max(0, B.cheer - dt);
  }
  function collideMechs() {
    const a = B.me, b = B.en; if (a.z > 10 || b.z > 10) return;
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), R = 18;
    if (d < R && d > .01) { const p = (R - d) / 2; a.x -= dx / d * p; a.y -= dy / d * p; b.x += dx / d * p; b.y += dy / d * p; }
  }

  function update(dt) {
    B.pt += dt;
    if (B.paused) return;
    if (B.phase === 'intro') { if (B.pt > 1.8) { B.phase = 'fight'; B.pt = 0; banner('FIGHT!', '', .7); sfx('go'); } }
    else if (B.phase === 'fight') {
      const before = Math.ceil(B.time); B.time -= dt;
      if (Math.ceil(B.time) !== before && B.time < 10 && B.time > 0) sfx('tick');
      if (B.time <= 0) timeUp();
    }
    const sd = B.phase === 'ko' ? dt * .35 : B.phase === 'end' ? dt * .5 : dt;
    playerCtl(B.me);
    aiCtl(B.en, B.me, sd);
    const r = B.me, c = r.ctl;
    if (c.fireL) fire(r, 'armL'); if (c.fireR) fire(r, 'armR');
    mechUpdate(B.me, sd); mechUpdate(B.en, sd); collideMechs();
    updateBullets(sd); updateZones(sd); updateHazard(sd); updateFx(sd);
    if (B.phase === 'ko' && B.pt > 1.9) finish();
  }
  function timeUp() {
    if (B.phase !== 'fight') return;
    const a = B.me.hp / B.me.hpMax, b = B.en.hp / B.en.hpMax;
    B.winner = a > b ? B.me : B.en; B.phase = 'ko'; B.pt = 0; B.timeout = 1;
    banner('TIME UP', a > b ? '남은 체력이 더 많아 승리!' : '남은 체력이 적어 패배', 1.6);
  }

  // ================================================================ 그리기
  function render() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const sk = B.shake, ox = sk ? Math.round(rnd(-sk, sk)) : 0, oy = sk ? Math.round(rnd(-sk, sk)) : 0;
    ctx.fillStyle = '#ffe9f2'; ctx.fillRect(0, 0, W, H);
    ctx.translate(ox, oy);
    ctx.drawImage(B.bg, 0, 0);
    // 관중
    const tt = performance.now() / 1000;
    for (let i = 0; i < 26; i++) { const x = 8 + i * 15.2, row = i % 2, j = B.cheer > 0 ? Math.abs(Math.sin(tt * 14 + i)) * 4 : Math.abs(Math.sin(tt * 2 + i * 1.7)) * 1.2; ctx.drawImage(CROWD[i % CROWD.length], Math.round(x - 7), Math.round(40 + row * 10 - j - 7)); }
    // 땅 위 표시
    B.zones.forEach(z => {
      if (z.k === 'acid') { ell(z.x, z.y, z.r, z.r * .5, '#9a3a9a', '#e07ae0', .75); for (let i = 0; i < 3; i++) px(z.x + Math.sin(tt * 3 + i * 2) * z.r * .6, z.y + Math.cos(tt * 2 + i) * z.r * .25, '#ffb0ff'); }
      else if (z.k === 'warn') {
        const u = z.t / z.T, on = Math.floor(z.t * (u > .6 ? 16 : 8)) % 2;
        ell(z.x, z.y, z.r, z.r * .5, null, z.col, on ? .9 : .45); ell(z.x, z.y, z.r * u, z.r * .5 * u, z.col, null, .25);
      } else if (z.k === 'crack') {
        const u = Math.min(1, z.t / z.T), L = (z.big ? 9 : 6) * u; ctx.fillStyle = z.col;
        for (let i = 0; i < 4; i++) { const a = i * 1.7 + z.x; pline(z.x, z.y, z.x + Math.cos(a) * L, z.y + Math.sin(a) * L * .5, z.col); }
      }
    });
    // 그림자
    [B.me, B.en].forEach(r => { const s = Math.max(.4, 1 - r.z / 90); ell(r.x, r.y + 1, 11 * s, 3.5 * s, 'rgba(120,60,120,.25)', null); });
    B.obst.forEach(o => ell(o.x, o.y + o.r * .3, o.r, o.r * .35, 'rgba(120,60,120,.22)', null));
    // 깊이 순서
    const ents = [];
    B.obst.forEach(o => ents.push({y: o.y, o}));
    [B.me, B.en].forEach(r => ents.push({y: r.y, r}));
    ents.sort((a, b) => a.y - b.y);
    ents.forEach(e => {
      if (e.o) { const s = obstSpr(e.o.k, e.o.r); ctx.drawImage(s.c, Math.round(e.o.x - s.o), Math.round(e.o.y - e.o.r * .7 - s.o)); }
      else drawMechIn(e.r, tt);
    });
    // 탄
    B.bul.forEach(b => {
      const x = b.x, y = b.y - b.z;
      if (b.lob) { ell(b.x, b.y, 3, 1.2, 'rgba(0,0,0,.35)', null); ell(x, y, 3, 3, '#ff7ab0', '#5a1030'); px(x - 1, y - 1, '#fff'); return; }
      if (b.kind === 'dot') { px(x - 1, y - 1, '#fff6c0', 2); px(x - Math.cos(b.a) * 3, y - Math.sin(b.a) * 3, '#ffd24a'); }
      else if (b.kind === 'spine') pline(x, y, x - Math.cos(b.a) * 4, y - Math.sin(b.a) * 4, '#f0e0ff');
      else if (b.kind === 'harpoon') { const o = b.own, m = muzzle(o, b.arm, o.aim); pline(m.x, m.y - chestZ(o) - o.z, x, y, '#e8e8c0'); px(x - 1, y - 1, '#ffffff', 3); }
      else if (b.kind === 'gas') ell(x, y, b.rr, b.rr * .7, 'rgba(150,230,80,.35)', null);
      else if (b.kind === 'ab') { px(x, y, '#ffffff'); px(x - 1, y - 1, '#a8dcff'); px(x + 1, y - 1, '#a8dcff'); px(x, y + 1, '#a8dcff'); }
      else if (b.kind === 'drone') { ell(x, y, 3, 3, '#a898e8', '#2a2050'); const l = Math.floor(b.t * 20) % 2; px(x - 2, y + 3 + l, '#2a2050'); px(x + 2, y + 4 - l, '#2a2050'); }
    });
    // 효과
    B.fx.forEach(f => {
      const u = f.t / f.life;
      if (f.k === 'p') { if (f.star && u < .7) { px(f.x - 1, f.y, f.col); px(f.x + 1, f.y, f.col); px(f.x, f.y - 1, f.col); px(f.x, f.y + 1, f.col); px(f.x, f.y, '#ffffff'); } else px(f.x, f.y, f.col, f.big ? 3 : u < .5 ? 2 : 1); }
      else if (f.k === 'heart') { ctx.globalAlpha = Math.min(1, (1 - u) * 2.5); const X = Math.round(f.x), Y = Math.round(f.y); ctx.fillStyle = '#ff6f9f'; ctx.fillRect(X - 2, Y - 1, 2, 2); ctx.fillRect(X + 1, Y - 1, 2, 2); ctx.fillRect(X - 2, Y, 5, 1); ctx.fillRect(X - 1, Y + 1, 3, 1); ctx.fillRect(X, Y + 2, 1, 1); ctx.fillStyle = '#fff'; ctx.fillRect(X - 1, Y - 1, 1, 1); ctx.globalAlpha = 1; }
      else if (f.k === 'smoke') { ell(f.x, f.y, 2 + u * 4, 2 + u * 3, 'rgba(70,64,80,' + (.6 * (1 - u)).toFixed(2) + ')', null); }
      else if (f.k === 'ring') ell(f.x, f.y, f.r * (.4 + u * .8), f.r * (.4 + u * .8) * .5, null, f.col, 1 - u);
      else if (f.k === 'bolt' || f.k === 'beam') {
        if (f.k === 'beam') { ctx.globalAlpha = 1 - u; ctx.fillStyle = f.col; const n = Math.hypot(f.x2 - f.x1, f.y2 - f.y1); for (let i = 0; i < n; i++) { const x = f.x1 + (f.x2 - f.x1) * i / n, y = f.y1 + (f.y2 - f.y1) * i / n; ctx.fillRect(Math.round(x), Math.round(y) - 1, 1, 3); } ctx.fillStyle = '#ffffff'; pline(f.x1, f.y1, f.x2, f.y2, '#f0fff0'); ctx.globalAlpha = 1; }
        else { let x = f.x1, y = f.y1; const n = 7; for (let i = 1; i <= n; i++) { const nx = f.x1 + (f.x2 - f.x1) * i / n + (i < n ? rnd(-5, 5) : 0), ny = f.y1 + (f.y2 - f.y1) * i / n + (i < n ? rnd(-5, 5) : 0); pline(x, y, nx, ny, f.col); x = nx; y = ny; } }
      }
      else if (f.k === 'spike') { const h = Math.round(Math.sin(Math.min(1, u * 2.2) * Math.PI * .5) * 16 * (1 - Math.max(0, u - .7) * 3)); for (let i = 0; i < h; i++) { const w = Math.max(1, Math.round((h - i) / 4)); ctx.fillStyle = i < 2 ? '#5a3a1a' : '#c8a060'; ctx.fillRect(Math.round(f.x - w / 2), Math.round(f.y - i), w, 1); } }
      else if (f.k === 'debris') { const s = f.spr; ctx.save(); ctx.translate(Math.round(f.x), Math.round(f.y)); ctx.rotate(f.rot); ctx.globalAlpha = Math.min(1, (1 - u) * 3); ctx.drawImage(s.c, -s.ox - 6, -s.oy); ctx.restore(); ctx.globalAlpha = 1; }
    });
    // 하늘에서 떨어지는 소포 (경고 위)
    B.zones.forEach(z => { if (z.k === 'warn' && z.fall) { const u = z.t / z.T, y = z.y - (1 - u) * 170; ell(z.x, y, 3, 4, '#f0a0d0', '#5a1a40'); } });
    B.fx.forEach(f => { if (f.k === 'txt') drawTxt(f.s, f.x, f.y, f.col, f.big, 1 - Math.max(0, f.t / f.life - .6) * 2.5); });
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    hudUpdate();
  }
  function drawMechIn(r, tt) {
    const y = r.y - r.z;
    let a = 1;
    if (r.st.cloak > 0) a = r === B.me ? .35 : (Math.floor(tt * 10) % 7 === 0 ? .3 : .08);
    if (r.dead && B.phase === 'end') a = .8;
    ctx.globalAlpha = a;
    BM.drawMech(ctx, r.eq, r.x, y, {aim: r.aim, face: r.face, f: Math.floor(r.fa), mv: r.mv, broken: r.broken, ext: r.ext, flash: r.flash > 0 ? .55 : 0, t: tt});
    ctx.globalAlpha = 1;
    const cz = chestZ(r);
    if (r.st.bubble > 0) ell(r.x, y - cz + 2, 15, 17, null, '#b0e8ff', .55 + Math.sin(tt * 10) * .2);
    ['shieldL', 'shieldR'].forEach(k => { if (r.st[k] > 0) { const sx = r.x + Math.cos(r.aim) * 16, sy = y - cz + Math.sin(r.aim) * 6; ell(sx, sy, 4, 11, 'rgba(160,210,255,.35)', '#d8f0ff'); } });
    if (r.charge) { const d = r.s[r.charge.k], m = muzzle(r, r.charge.k, r.aim), u = 1 - r.charge.t / d.charge; ell(m.x, m.y - cz - r.z, 1 + u * 4, 1 + u * 4, '#b0ffc0', '#40d060', .8); }
    if (r.st.stun > 0) for (let i = 0; i < 3; i++) { const a2 = tt * 6 + i * 2.1; px(r.x + Math.cos(a2) * 8, y - cz - 16 + Math.sin(a2) * 2, '#ffe060', 2); }
    if (r.st.poison > 0 && Math.floor(tt * 8) % 2) px(r.x + rnd(-6, 6), y - cz + rnd(-8, 6), '#9ad04a', 2);
    if (r.st.anchor > 0) { ell(r.x, r.y + 1, 14, 4, null, '#e08a50', .7); }
    if (r.st.over > 0 && Math.floor(tt * 12) % 2) px(r.x + rnd(-6, 6), y - cz - 12, '#ff80c0', 2);
    if (r.st.scan > 0) { ell(r.x, y - cz, 12, 12, null, '#ffd24a', .5); }
    if (r.dashT > 0 && r.z <= 0) { ctx.globalAlpha = .3; BM.drawMech(ctx, r.eq, r.x - r.dashV.x * .04, y - r.dashV.y * .04, {aim: r.aim, face: r.face, f: Math.floor(r.fa), mv: 1, broken: r.broken, ext: r.ext, t: tt}); ctx.globalAlpha = 1; }
    // 적 위의 작은 체력선
    if (r === B.en && !r.dead) { const w = 20, hp = r.hp / r.hpMax; ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(r.x - w / 2) - 1, Math.round(y - cz - 24), w + 2, 3); ctx.fillStyle = hp > .5 ? '#4cd87a' : hp > .25 ? '#ffb830' : '#ff5a7e'; ctx.fillRect(Math.round(r.x - w / 2), Math.round(y - cz - 23), Math.round(w * hp), 1); }
  }
  // 작은 픽셀 글씨 대신 캔버스 글씨 (가독성)
  function drawTxt(s, x, y, col, big, a) {
    ctx.globalAlpha = Math.max(0, Math.min(1, a));
    ctx.font = (big ? '10px' : '8px') + ' Jua,"Noto Sans KR",sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = '#9a3a7a'; for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1]]) ctx.fillText(s, Math.round(x) + ox, Math.round(y) + oy);
    ctx.fillStyle = col; ctx.fillText(s, Math.round(x), Math.round(y)); ctx.globalAlpha = 1;
  }

  // ================================================================ HUD
  function buildPartChips(sel, r) {
    const el = $(sel); el.innerHTML = '';
    ['head', 'armL', 'armR', 'legs', 'back'].forEach(k => { if (!r.parts[k]) return; const s = document.createElement('span'); s.dataset.k = k; s.textContent = PNAME[k].replace(' 장비', ''); el.appendChild(s); });
  }
  function updatePartChips() {
    [['#ptMe', B.me], ['#ptEn', B.en]].forEach(([sel, r]) => {
      $(sel).querySelectorAll('span').forEach(s => { const p = r.parts[s.dataset.k], v = p.broken ? 0 : p.hp / p.max; s.className = p.broken ? 'x' : v < .35 ? 'r' : v < .7 ? 'y' : 'g'; });
    });
  }
  let hudT = 0;
  function hudUpdate() {
    if ((hudT = (hudT + 1) % 2)) return;
    const me = B.me, en = B.en;
    $('#hpMe').style.transform = `scaleX(${clamp(me.hp / me.hpMax, 0, 1)})`; $('#hpEn').style.transform = `scaleX(${clamp(en.hp / en.hpMax, 0, 1)})`;
    $('#atpMe').style.transform = `scaleX(${clamp(me.atp / me.s.atpMax, 0, 1)})`; $('#atpEn').style.transform = `scaleX(${clamp(en.atp / en.s.atpMax, 0, 1)})`;
    $('#hpMeT').textContent = Math.ceil(me.hp); $('#hpEnT').textContent = Math.ceil(en.hp);
    $('#clock').textContent = Math.max(0, Math.ceil(B.time));
    $('#clock').classList.toggle('low', B.time < 10);
    updatePartChips();
    // 기술 버튼 재사용 대기
    [['q', 'back'], ['e', 'head'], ['dash', 'legs']].forEach(([k, p]) => {
      const els = document.querySelectorAll(`[data-cd="${k}"]`); if (!els.length) return;
      const d = k === 'q' ? me.s.back && me.s.back.skill : k === 'e' ? me.s.head && me.s.head.skill : me.s.legs.dash;
      const total = k === 'dash' ? ({dash: 1.2, glide: 1.4, thrust: 1.5, blob: 1.8, hop: 2.2, ram: 2.4, anchor: 6}[d && d.id] || 1) : (d ? d.cd : 1);
      const broken = !me.parts[p] || me.parts[p].broken;
      els.forEach(el => { el.style.setProperty('--cd', broken ? 1 : clamp(me.cd[k] / total, 0, 1)); el.classList.toggle('off', broken || !d); });
    });
    ['L', 'R'].forEach(s => { const el = document.querySelector(`[data-tb="${s}"]`); if (!el) return; const k = 'arm' + s, w = me.s[k]; el.classList.toggle('off', !w || me.parts[k].broken); });
  }
  function setSkillBtns() {
    const me = B.me;
    const set = (k, name) => document.querySelectorAll(`[data-nm="${k}"]`).forEach(e => e.textContent = name);
    set('L', me.s.armL ? me.s.armL.name : '-'); set('R', me.s.armR ? me.s.armR.name : '-');
    set('q', me.s.back ? me.s.back.skill.name : '없음'); set('e', me.s.head ? me.s.head.skill.name : '없음'); set('dash', me.s.legs.dash.name);
    $('#touch').classList.toggle('hidden', !TOUCH); $('#keys').classList.toggle('hidden', TOUCH);
  }
  let bannerT = null;
  function banner(a, b, t) {
    const el = $('#banner'); el.innerHTML = `<b>${a}</b>${b ? `<small>${b}</small>` : ''}`; el.classList.remove('hidden'); el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
    clearTimeout(bannerT); bannerT = setTimeout(() => el.classList.add('hidden'), (t || 1.2) * 1000);
  }
  let toastT = null;
  function toast(s) { const el = $('#toast'); el.textContent = s; el.classList.remove('hidden'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.add('hidden'), 1600); }

  // ================================================================ 결과
  function finish() {
    if (B.phase === 'end') return;
    B.phase = 'end';
    const win = B.winner === B.me, f = B.foe, fi = B.fi, first = !S.beat[fi];
    const hpR = clamp(B.me.hp / B.me.hpMax, 0, 1);
    let money;
    if (win) { money = Math.round(f.reward * (first ? 1 : .5) * (1 + .3 * hpR)); S.wins++; S.beat[fi] = (S.beat[fi] || 0) + 1; S.best = Math.max(S.best || 0, fi + 1); }
    else { money = Math.round(f.reward * .15); S.losses++; }
    S.money += money; save();
    win ? sfx('win') : sfx('lose');
    const broken = ['head', 'armL', 'armR', 'legs', 'back'].filter(k => B.me.parts[k] && B.me.parts[k].broken && !B.me.dead).map(k => PNAME[k]);
    const el = $('#result');
    el.innerHTML = `<div class="rbox ${win ? 'win' : 'lose'}">
      <h2>${win ? '승리!' : '패배'}</h2>
      <p class="sub">${f.name} · ${B.timeout ? '시간 종료' : win ? '상대 기능 정지' : '내 로봇 기능 정지'}</p>
      <div class="rgrid"><span>준 피해</span><b>${Math.round(B.me.dmgDone)}</b><span>남은 체력</span><b>${Math.round(hpR * 100)}%</b><span>받은 양분</span><b class="gold">+${money}</b></div>
      ${win && first ? `<p class="new">처음 이긴 상대! ${fi + 1 < FOES.length ? `다음 상대 <b>${FOES[fi + 1].name}</b>에 도전할 수 있어요` : '챔피언이 되었어요!'}</p>` : ''}
      ${broken.length ? `<p class="hint">이번 판에서 부서진 파츠: ${broken.join(', ')} · 다음 판에는 새것처럼 고쳐져요</p>` : ''}
      ${!win ? `<p class="hint">차고에서 파츠를 바꾸면 더 강해져요 · 상대의 약점: ${weakTip(f)}</p>` : ''}
      <div class="rbtn"><button id="rAgain">다시 도전</button>${win && fi + 1 < FOES.length ? '<button id="rNext" class="pri">다음 상대</button>' : ''}<button id="rGarage">차고</button><button id="rHome">리그</button></div>
    </div>`;
    el.classList.remove('hidden');
    $('#rAgain').onclick = () => startBattle(fi);
    if ($('#rNext')) $('#rNext').onclick = () => startBattle(fi + 1);
    $('#rGarage').onclick = () => openGarage();
    $('#rHome').onclick = () => openHome();
    report();
  }
  function weakTip(f) {
    const s = stats(f.eq);
    if (s.legs.hover) return '떠다녀서 땅 공격은 안 통하지만 체력이 낮아요';
    if (s.spd < 55) return '느려요 · 멀리서 쏘거나 하늘에서 떨어뜨리세요';
    if (s.armor >= 6) return '장갑이 두꺼워요 · 한 방이 센 무기가 좋아요';
    if ([s.armL, s.armR].every(a => a && a.kind === 'melee')) return '가까이서만 때려요 · 거리를 벌리세요';
    return '부서진 팔은 다시 못 써요 · 팔을 노려 보세요';
  }
  function report() {
    if (!window.BioGoal) return;
    const best = S.best || 0, core = BY[S.eq.core], legs = BY[S.eq.legs];
    try {
      BioGoal.result(GID, best, {text: `${best}번째 상대까지 격파 · ${S.wins}승`,
        rank: {v: BioGoal.key([[best, 20, 1], [S.wins, 1e5, 1]]), f: {best: `${best}/${FOES.length}`, wins: S.wins, mech: `${core.name}+${legs.name}`}}});
    } catch (e) {}
  }

  // ================================================================ 멈춤·도움말
  function togglePause() { B.paused = !B.paused; $('#pause').classList.toggle('hidden', !B.paused); }
  $('#btnPause').onclick = () => { if (B && B.phase !== 'end') togglePause(); };
  $('#pResume').onclick = () => togglePause();
  $('#pQuit').onclick = () => { B.paused = false; $('#pause').classList.add('hidden'); openHome(); };
  $('#pSound').onclick = () => { AU.on = !AU.on; $('#pSound').textContent = AU.on ? '소리 켜짐' : '소리 꺼짐'; };
  function openHelp() { $('#help').classList.remove('hidden'); if (B) B.paused = true; }
  $('#helpClose').onclick = () => { $('#help').classList.add('hidden'); if (B && G.mode === 'battle') B.paused = false; };
  document.querySelectorAll('[data-help]').forEach(b => b.onclick = openHelp);

  // ================================================================ 화면 전환
  function show(id) { ['scrHome', 'scrGarage', 'scrBattle'].forEach(s => $('#' + s).classList.toggle('hidden', s !== id)); }
  function moneyTxt() { document.querySelectorAll('.money b').forEach(e => e.textContent = S.money.toLocaleString('ko-KR')); }

  // 작은 캔버스에 로봇 그리기
  function mechCanvas(eq, w, h, scale, face) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; c.className = 'pix';
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    g.fillStyle = 'rgba(200,120,170,.3)'; g.beginPath(); g.ellipse(w / 2, h - 5, 11, 3, 0, 0, TAU); g.fill();
    BM.drawMech(g, eq, w / 2, h - 5, {aim: face < 0 ? Math.PI : 0, face: face || 1, f: 0, t: 0});
    return c;
  }

  // ---- 리그 화면
  function openHome() {
    G.mode = 'home'; show('scrHome'); moneyTxt();
    const me = $('#homeMech'); me.innerHTML = ''; me.appendChild(mechCanvas(S.eq, 64, 56, 1, 1));
    const st = stats(S.eq);
    $('#homeInfo').innerHTML = `<b>${BY[S.eq.core].name}</b> · ${BY[S.eq.legs].name}<br>체력 ${st.hp} · 장갑 ${st.armor} · 속도 ${Math.round(st.spd)}<br>전적 <b>${S.wins}</b>승 ${S.losses}패 · 격파 <b>${S.best || 0}</b>/${FOES.length}`;
    const list = $('#ladder'); list.innerHTML = '';
    FOES.forEach((f, i) => {
      const lock = i > (S.best || 0), beat = S.beat[i] || 0;
      const d = document.createElement('button'); d.className = 'foe' + (lock ? ' lock' : '') + (beat ? ' beat' : '') + (i === (S.best || 0) ? ' next' : '');
      const pic = document.createElement('div'); pic.className = 'pic';
      if (lock) pic.innerHTML = '<span class="q">?</span>'; else pic.appendChild(mechCanvas(f.eq, 64, 56, 1, -1));
      d.appendChild(pic);
      const info = document.createElement('div'); info.className = 'fi';
      info.innerHTML = `<small>${i + 1}번째 · ${ARENAS[f.arena].name}</small><b>${lock ? '???' : f.name}</b><span>${lock ? '앞 상대를 이기면 열려요' : f.bio}</span><em>${beat ? `격파 ${beat}회 · 다시 이기면 +${Math.round(f.reward * .5)}~` : `첫 승리 +${f.reward}~`}</em>`;
      d.appendChild(info);
      if (!lock) d.onclick = () => { AU.init(); startBattle(i); };
      list.appendChild(d);
    });
    if (window.BioGoal && BioGoal.show && !openHome.shown) { openHome.shown = 1; try { BioGoal.show(GID); } catch (e) {} }
  }
  $('#toGarage').onclick = () => openGarage();
  $('#gBack').onclick = () => openHome();

  // ---- 차고
  const gs = {slot: 'core', prev: null};
  const pv = $('#pv'), pg = pv.getContext('2d');
  pv.width = 76; pv.height = 66; pg.imageSmoothingEnabled = false;
  function openGarage() { G.mode = 'garage'; show('scrGarage'); gs.prev = null; moneyTxt(); renderSlots(); renderItems(); renderStats(); }
  function curEq() { if (!gs.prev) return S.eq; const e = Object.assign({}, S.eq); e[gs.prevSlot] = gs.prev; return e; }
  function renderSlots() {
    const el = $('#slots'); el.innerHTML = '';
    BM.SLOTS.forEach(sl => {
      const b = document.createElement('button'); b.className = 'slot' + (gs.slot === sl.k ? ' on' : '');
      const v = S.eq[sl.k]; b.innerHTML = `<small>${sl.name}</small><b>${v ? BY[v].name : '비어 있음'}</b>`;
      b.onclick = () => { gs.slot = sl.k; gs.prev = null; renderSlots(); renderItems(); renderStats(); };
      el.appendChild(b);
    });
  }
  const ICON = new Map();
  function iconOf(d) {
    const key = d.id + (d.slot === 'paint' ? '' : S.eq.paint);
    let c = ICON.get(key); if (c) return c;
    c = document.createElement('canvas'); c.width = 40; c.height = 32; c.className = 'pix';
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    const paint = BY[S.eq.paint] || BY.p_blue;
    if (d.slot === 'core') { const s = BM.coreSpr(d, paint, [], 0); g.drawImage(s.c, 20 - s.ox, 30 - s.oy); }
    else if (d.slot === 'head') { const s = BM.headSpr(d, paint, 0); g.drawImage(s.c, 18 - s.ox, 24 - s.oy); }
    else if (d.slot === 'arm') { const s = BM.armSpr(d, paint, 0); g.drawImage(s.c, 8 - s.ox, 16 - s.oy); }
    else if (d.slot === 'legs') { const s = BM.legSpr(d, paint, 0, 0, 0); g.drawImage(s.c, 22 - s.ox, 12 - s.oy); }
    else if (d.slot === 'back') { const s = BM.backSpr(d, paint, 0); g.drawImage(s.c, 28 - s.ox, 18 - s.oy); }
    else if (d.slot === 'mod') { const P = new BM.Pt(40, 32, 20, 16), C = BM.pal(d.col); P.box(-9, -7, 18, 14, BM.pal('#3a3050'), {r: 2}); P.blob(0, 0, 5, 5, C); P.line(-7, 0, -5, 0, C.l); P.line(5, 0, 7, 0, C.l); g.drawImage(P.canvas(), 0, 0); }
    else if (d.slot === 'paint') { const P = new BM.Pt(40, 32, 20, 16); P.blob(-4, 2, 7, 7, BM.pal(d.main)); P.blob(6, -3, 5, 5, BM.pal(d.acc)); g.drawImage(P.canvas(), 0, 0); }
    ICON.set(key, c);
    return c;
  }
  const cloneC = c => { const n = document.createElement('canvas'); n.width = c.width; n.height = c.height; n.className = c.className; n.getContext('2d').drawImage(c, 0, 0); return n; };
  function renderItems() {
    const sl = BM.SLOTS.find(s => s.k === gs.slot), el = $('#items'); el.innerHTML = '';
    let list = BM.PARTS.filter(p => p.slot === sl.slot);
    list.sort((a, b) => (S.owned[b.id] ? 1 : 0) - (S.owned[a.id] ? 1 : 0) || a.price - b.price);
    if (sl.slot === 'back' || sl.slot === 'mod') list = [{id: '', name: '비우기', desc: '이 칸을 비워 무게를 줄여요', price: 0, slot: sl.slot, empty: 1}].concat(list);
    list.forEach(d => {
      const own = d.empty || S.owned[d.id], eqd = S.eq[gs.slot] === d.id, otherArm = (gs.slot === 'armL' && S.eq.armR === d.id) || (gs.slot === 'armR' && S.eq.armL === d.id);
      const dup = (gs.slot === 'mod1' && S.eq.mod2 === d.id && d.id) || (gs.slot === 'mod2' && S.eq.mod1 === d.id && d.id);
      const card = document.createElement('div'); card.className = 'item' + (eqd ? ' eq' : '') + (gs.prev === d.id && gs.prevSlot === gs.slot ? ' pv' : '');
      const ic = document.createElement('div'); ic.className = 'ic'; if (!d.empty) ic.appendChild(cloneC(iconOf(d))); card.appendChild(ic);
      const info = document.createElement('div'); info.className = 'ii';
      const extra = d.slot === 'arm' ? `피해 ${d.dmg}${d.n ? '×' + d.n : ''} · ${d.range ? '사거리 ' + d.range : '방어'} · ATP ${d.atp}` :
        d.slot === 'legs' ? `속도 ${d.spd} · 적재 ${d.load} · Space: ${d.dash.name}` : d.slot === 'core' ? `체력 ${d.hp} · 장갑 ${d.armor} · ATP ${d.gen}/초` :
        (d.slot === 'head' || d.slot === 'back') && d.skill ? `${d.slot === 'head' ? 'E' : 'Q'}: ${d.skill.name} — ${d.skill.desc}` : '';
      info.innerHTML = `<b>${d.name}</b>${d.w != null && !d.empty ? `<i>무게 ${d.w}</i>` : ''}<span>${d.desc || d.bio || ''}</span>${extra ? `<span class="ex">${extra}</span>` : ''}${d.bio && d.desc ? `<span class="bio">${d.bio}</span>` : ''}`;
      card.appendChild(info);
      const btn = document.createElement('button'); btn.className = 'act';
      if (eqd) { btn.textContent = '장착 중'; btn.disabled = true; }
      else if (dup) { btn.textContent = '다른 칸에 장착'; btn.disabled = true; }
      else if (own) { btn.textContent = otherArm ? '양팔 장착' : '장착'; btn.onclick = e => { e.stopPropagation(); equip(d.id); }; }
      else { btn.innerHTML = `구매 <b>${d.price}</b>`; btn.classList.add('buy'); if (S.money < d.price) btn.classList.add('poor'); btn.onclick = e => { e.stopPropagation(); buy(d); }; }
      card.appendChild(btn);
      card.onclick = () => { if (eqd) { gs.prev = null; } else { gs.prev = d.id; gs.prevSlot = gs.slot; } renderItems(); renderStats(); };
      el.appendChild(card);
    });
  }
  function equip(id) {
    if (gs.slot === 'armL' || gs.slot === 'armR') { /* 같은 팔 무기를 양쪽에 쓰려면 2개 필요 없이 허용 */ }
    S.eq[gs.slot] = id; gs.prev = null; save(); sfx('tick'); ICON.clear(); renderSlots(); renderItems(); renderStats();
  }
  function buy(d) {
    if (S.money < d.price) { sfx('deny'); toast('양분이 부족해요 · 리그에서 이겨서 모으세요'); return; }
    S.money -= d.price; S.owned[d.id] = 1; sfx('buy'); toast(`${d.name} 구매!`);
    equip(d.id); moneyTxt();
  }
  function renderStats() {
    const cur = stats(S.eq), nx = stats(curEq());
    const row = (n, a, b, fmt, inv) => { const d = b - a, cls = Math.abs(d) < .05 ? '' : (d > 0) !== !!inv ? 'up' : 'dn'; return `<div class="st"><span>${n}</span><b>${fmt(b)}</b>${cls ? `<em class="${cls}">${d > 0 ? '+' : ''}${fmt(d)}</em>` : ''}</div>`; };
    const i = v => Math.round(v);
    $('#stats').innerHTML = row('체력', cur.hp, nx.hp, i) + row('장갑', cur.armor, nx.armor, i) + row('속도', cur.spd, nx.spd, i) + row('ATP 생산', cur.gen, nx.gen, v => (Math.round(v * 10) / 10)) +
      row('화력', cur.dps, nx.dps, i) + `<div class="st ${nx.over ? 'warn' : ''}"><span>무게</span><b>${nx.w} / ${nx.load}</b>${nx.over ? '<em class="dn">무거워서 느려짐</em>' : ''}</div>`;
    const sk = [nx.armL && `좌클릭 ${nx.armL.name}`, nx.armR && `우클릭 ${nx.armR.name}`, nx.back && `Q ${nx.back.skill.name}`, nx.head && `E ${nx.head.skill.name}`, `Space ${nx.legs.dash.name}`].filter(Boolean);
    $('#pvSkills').innerHTML = sk.map(s => `<span>${s}</span>`).join('');
    $('#pvName').textContent = gs.prev ? '미리보기: ' + (BY[gs.prev] ? BY[gs.prev].name : '비우기') : '내 세포 로봇';
  }
  let pvT = 0;
  function drawPreview(dt) {
    pvT += dt;
    pg.clearRect(0, 0, 76, 66);
    pg.fillStyle = 'rgba(200,120,170,.3)'; pg.beginPath(); pg.ellipse(38, 60, 14, 3.5, 0, 0, TAU); pg.fill();
    const aim = Math.sin(pvT * 1.3) * .5, walk = Math.floor(pvT * 3) % 4 === 0;
    BM.drawMech(pg, curEq(), 38, 60, {aim, face: 1, f: Math.floor(pvT * 9), mv: !walk, t: pvT});
  }

  // ================================================================ 루프
  let last = performance.now();
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (G.mode === 'battle' && B) { update(dt); render(); }
    else if (G.mode === 'garage') drawPreview(dt);
  }
  requestAnimationFrame(loop);
  openHome();

  // 시험용
  window.BMT = {S: () => S, B: () => B, start: startBattle, stats, FOES, god() { B.me.hpMax = B.me.hp = 99999; }, kill() { hurt(B.en, 99999, B.me, {sure: 1}); }, money(v) { S.money = v; save(); moneyTxt(); }, fire, skillQ, skillE, dash};
})();
