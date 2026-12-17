/* 바이오 오디세이 — 엔진 (방 탐험 + 쌍스틱 슈팅 + 아이템 + 서식지 보스) */
(() => {
  'use strict';
  const D = window.BO_DATA, A = window.BOArt;
  const $ = id => document.getElementById(id);
  const cv = $('game'), ctx = cv.getContext('2d');
  const W = 960, H = 540, TS = 60, COLS = 13, ROWS = 7, OX = 90, OY = 60;
  const RX0 = OX, RY0 = OY, RX1 = OX + COLS * TS, RY1 = OY + ROWS * TS;
  const DOOR = {u: [480, RY0], d: [480, RY1], l: [RX0, 270], r: [RX1, 270]};
  const DIRV = {u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0]};
  const OPP = {u: 'd', d: 'u', l: 'r', r: 'l'};
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const dist = (a, b, c, d) => Math.hypot(c - a, d - b);
  const rnd = Math.random;
  const pick = (arr, r = rnd) => arr[(r() * arr.length) | 0];
  function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function shuffle(arr, r) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const ITEM = Object.fromEntries(D.ITEMS.map(i => [i.id, i]));
  const ACT = Object.fromEntries(D.ACTIVES.map(i => [i.id, i]));

  // ───────── 저장 ─────────
  const SKEY = 'bioOdysseySave';
  function loadSave() {
    const def = {runs: 0, wins: 0, best: 0, cleared: 0, kills: 0, items: {}, foes: {}, bosses: {}, bestTime: 0, music: true, sfx: true};
    try { return Object.assign(def, JSON.parse(localStorage.getItem(SKEY) || '{}')); } catch (e) { return def; }
  }
  const SAVE = loadSave();
  function save() { try { localStorage.setItem(SKEY, JSON.stringify(SAVE)); } catch (e) {} }
  const isUnlocked = c => !c.unlock || SAVE.cleared >= c.unlock.floor;

  // ───────── 소리 ─────────
  const AU = {ctx: null, master: null, mus: null, last: {}};
  function auInit() {
    if (AU.ctx) { if (AU.ctx.state === 'suspended') AU.ctx.resume(); return; }
    try {
      const C = window.AudioContext || window.webkitAudioContext; AU.ctx = new C();
      AU.master = AU.ctx.createGain(); AU.master.gain.value = .5; AU.master.connect(AU.ctx.destination);
      AU.mus = AU.ctx.createGain(); AU.mus.gain.value = .16; AU.mus.connect(AU.master);
      AU.nbuf = AU.ctx.createBuffer(1, AU.ctx.sampleRate * .6, AU.ctx.sampleRate);
      const d = AU.nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      bgmStart();
    } catch (e) { AU.ctx = null; }
  }
  function note(f, t, dur, type = 'square', vol = .2, slide = 0, dest) {
    const a = AU.ctx; if (!a) return;
    const o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g); g.connect(dest || AU.master); o.start(t); o.stop(t + dur + .03);
  }
  function noise(t, dur, vol = .3, freq = 1200, dest) {
    const a = AU.ctx; if (!a) return;
    const s = a.createBufferSource(); s.buffer = AU.nbuf; const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq;
    const g = a.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    s.connect(f); f.connect(g); g.connect(dest || AU.master); s.start(t); s.stop(t + dur + .02);
  }
  const SFX = {
    shoot: t => note(560 + rnd() * 80, t, .07, 'triangle', .07, .55),
    hit: t => note(240, t, .05, 'square', .05, .5),
    die: t => { note(320, t, .16, 'sawtooth', .08, .3); noise(t, .12, .1, 900); },
    hurt: t => { note(200, t, .3, 'sawtooth', .18, .35); noise(t, .2, .12, 500); },
    pick: t => { note(700, t, .07, 'square', .08); note(1050, t + .06, .09, 'square', .08); },
    coin: t => { note(1250, t, .05, 'square', .06); note(1700, t + .05, .08, 'square', .06); },
    item: t => [523, 659, 784, 1046].forEach((f, i) => note(f, t + i * .09, .2, 'triangle', .13)),
    door: t => note(150, t, .22, 'triangle', .14, 1.7),
    bomb: t => { noise(t, .55, .4, 260); note(80, t, .45, 'sine', .35, .3); },
    boss: t => { note(90, t, .9, 'sawtooth', .18, .5); noise(t, .7, .12, 200); },
    ebul: t => note(340, t, .05, 'sine', .035, .8),
    act: t => note(300, t, .35, 'sine', .15, 3),
    deny: t => note(120, t, .14, 'square', .09),
    evo: t => [392, 523, 659, 784, 1046, 1318].forEach((f, i) => note(f, t + i * .07, .25, 'triangle', .12)),
    fall: t => note(600, t, .7, 'sine', .15, .2),
    shield: t => note(900, t, .2, 'sine', .12, .5),
  };
  function sfx(n) {
    if (!AU.ctx || !SAVE.sfx) return; const now = performance.now();
    if (AU.last[n] && now - AU.last[n] < 45) return; AU.last[n] = now;
    try { SFX[n] && SFX[n](AU.ctx.currentTime); } catch (e) {}
  }
  const BGM = {step: 0, next: 0, timer: null};
  function bgmStart() { if (!AU.ctx || BGM.timer) return; BGM.next = AU.ctx.currentTime + .1; BGM.timer = setInterval(bgmTick, 70); }
  function bgmTick() {
    const a = AU.ctx; if (!a) return;
    if (!SAVE.music || state !== 'play' || !G) { BGM.next = a.currentTime + .1; return; }
    const boss = G.room && G.room.type === 'boss' && !G.room.cleared;
    const dt = boss ? .14 : .19;
    while (BGM.next < a.currentTime + .3) { playStep(BGM.step++, BGM.next, boss); BGM.next += dt; }
  }
  function playStep(s, t, boss) {
    const fl = D.FLOORS[G.floor - 1], sc = fl.music;
    const bar = (s >> 4) % 4, prog = boss ? [0, 1, 0, -2] : [0, 5, 3, 7];
    const root = 110 * Math.pow(2, prog[bar] / 12);
    if (s % 4 === 0) note(root, t, boss ? .2 : .3, 'triangle', .5, 0, AU.mus);
    if (s % 8 === 6 && !boss) note(root * 1.5, t, .15, 'triangle', .25, 0, AU.mus);
    const pat = [0, 2, 1, 3, 2, 1, 3, 2];
    if (s % 2 === 1 || boss) note(root * 2 * Math.pow(2, sc[pat[s % 8]] / 12), t, .16, boss ? 'square' : 'sine', boss ? .07 : .12, 0, AU.mus);
    if (boss && s % 2 === 0) noise(t, .05, .12, 6000, AU.mus);
    if (s % 8 === 4) noise(t, .08, .15, boss ? 1800 : 3000, AU.mus);
  }

  // ───────── 입력 ─────────
  const K = {};
  const TOUCH = {mx: 0, my: 0, ax: 0, ay: 0, aim: false};
  let padPrev = [];
  addEventListener('keydown', e => {
    auInit();
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code)) e.preventDefault();
    if (e.repeat) { K[e.code] = true; return; }
    K[e.code] = true;
    if (state === 'play') {
      if (e.code === 'Escape' || e.code === 'KeyP') pause();
      else if (e.code === 'KeyE' || e.code === 'ShiftLeft') G.wantBomb = true;
      else if (e.code === 'Space' || e.code === 'KeyQ') G.wantAct = true;
      else if (e.code === 'KeyM') toggleMusic();
    } else if (state === 'pause' && (e.code === 'Escape' || e.code === 'KeyP')) resume();
  });
  addEventListener('keyup', e => { K[e.code] = false; });
  addEventListener('blur', () => { for (const k in K) K[k] = false; if (state === 'play') pause(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') pause(); });

  function setupTouch() {
    const zones = [['tL', 'm'], ['tR', 'a']];
    for (const [id, kind] of zones) {
      const el = $(id); if (!el) continue;
      const knob = el.querySelector('.knob'), base = el.querySelector('.base');
      let pid = null, ox = 0, oy = 0;
      const set = (x, y) => {
        const dx = x - ox, dy = y - oy, m = Math.hypot(dx, dy), R = 52 * (window.innerHeight < 500 ? .8 : 1);
        const k = m > R ? R / m : 1;
        knob.style.transform = `translate(${dx * k}px,${dy * k}px)`;
        const vx = dx * k / R, vy = dy * k / R;
        if (kind === 'm') { const dz = Math.hypot(vx, vy) < .18; TOUCH.mx = dz ? 0 : vx; TOUCH.my = dz ? 0 : vy; }
        else { TOUCH.aim = m > 10; if (m > 4) { TOUCH.ax = dx / m; TOUCH.ay = dy / m; } }
      };
      el.addEventListener('pointerdown', e => {
        auInit(); if (pid !== null) return; pid = e.pointerId; el.setPointerCapture(pid);
        const r = el.getBoundingClientRect(); ox = e.clientX; oy = e.clientY;
        base.style.left = (ox - r.left) + 'px'; base.style.top = (oy - r.top) + 'px'; base.classList.add('on');
        set(e.clientX, e.clientY); e.preventDefault();
      });
      el.addEventListener('pointermove', e => { if (e.pointerId === pid) set(e.clientX, e.clientY); });
      const end = e => { if (e.pointerId !== pid) return; pid = null; base.classList.remove('on'); knob.style.transform = '';
        if (kind === 'm') { TOUCH.mx = TOUCH.my = 0; } else TOUCH.aim = false; };
      el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
    }
    const btn = (id, fn) => { const b = $(id); if (b) b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); auInit(); fn(); }); };
    btn('bBomb', () => { if (G && state === 'play') G.wantBomb = true; });
    btn('bAct', () => { if (G && state === 'play') G.wantAct = true; });
    btn('bPause', () => { if (state === 'play') pause(); });
    btn('bMap', () => { if (G && state === 'play') G.bigMap = !G.bigMap; });
  }

  function readInput() {
    if (window.BO_INPUT) { G.map = false; return window.BO_INPUT(); }
    let mx = (K.KeyD ? 1 : 0) - (K.KeyA ? 1 : 0), my = (K.KeyS ? 1 : 0) - (K.KeyW ? 1 : 0);
    let ax = (K.ArrowRight ? 1 : 0) - (K.ArrowLeft ? 1 : 0), ay = (K.ArrowDown ? 1 : 0) - (K.ArrowUp ? 1 : 0);
    if (TOUCH.mx || TOUCH.my) { mx = TOUCH.mx; my = TOUCH.my; }
    if (TOUCH.aim) { ax = TOUCH.ax; ay = TOUCH.ay; }
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const gp of pads) {
      if (!gp) continue;
      const dz = v => Math.abs(v) < .25 ? 0 : v;
      if (dz(gp.axes[0]) || dz(gp.axes[1])) { mx = dz(gp.axes[0]); my = dz(gp.axes[1]); }
      if (Math.hypot(gp.axes[2] || 0, gp.axes[3] || 0) > .4) { ax = gp.axes[2]; ay = gp.axes[3]; }
      const b = gp.buttons.map(x => x.pressed);
      if (b[12]) my = -1; if (b[13]) my = 1; if (b[14]) mx = -1; if (b[15]) mx = 1;
      if (b[0] && !padPrev[0]) G.wantAct = true;
      if ((b[1] || b[5]) && !(padPrev[1] || padPrev[5])) G.wantBomb = true;
      if (b[9] && !padPrev[9]) pause();
      padPrev = b; break;
    }
    const m = Math.hypot(mx, my); if (m > 1) { mx /= m; my /= m; }
    G.map = !!K.Tab;
    return {mx, my, ax, ay};
  }

  // ───────── 상태 ─────────
  let state = 'title', G = null, tick = 0;
  const MOD0 = () => ({dmg: 0, dmgMul: 1, rate: 0, rateMul: 1, spd: 0, range: 0, sspd: 0, size: 0, luck: 0});

  function newRun(charId, seed) {
    const c = D.CHARS.find(x => x.id === charId) || D.CHARS[0];
    seed = seed == null ? (Math.random() * 1e9) | 0 : seed;
    const srng = mulberry(seed);
    G = {
      c, seed, srng, floor: 1, time: 0, kills: 0, lifeK: 0, mod: MOD0(), flags: {}, items: [], active: null, charge: 0,
      atp: 0, keys: c.keys, bombs: c.bombs, hp: c.hp, maxHp: c.hp,
      p: {x: 480, y: 270, vx: 0, vy: 0, r: 13, inv: 0, face: -Math.PI / 2, cool: 0, moving: false},
      shots: [], ebul: [], foes: [], fx: [], parts: [], bombsLive: [], zones: [], texts: [],
      orbitA: 0, fam: [], trail: [], shake: 0, trans: 0, title: null, banner: null, clone: 0, cyst: 0, sporeT: 0,
      pool: shuffle(D.ITEMS.map(i => i.id), srng), apool: shuffle(D.ACTIVES.map(i => i.id), srng),
      guardUsed: false, revived: false, flowT: 0, flow: null, dmgTaken: 0, roomsCleared: 0, winT: 0, deadT: 0,
      wantBomb: false, wantAct: false, map: false, bigMap: false,
    };
    recompute();
    SAVE.runs++; save();
    genFloor();
  }

  function recompute() {
    const c = G.c, m = G.mod;
    G.st = {
      dmg: Math.max(.5, (c.dmg + m.dmg) * m.dmgMul),
      rate: Math.max(5, (c.rate + m.rate) * m.rateMul),
      spd: clamp(c.spd + m.spd, 1.6, 5.4),
      range: Math.max(140, c.range + m.range),
      sspd: Math.max(4, c.sspd + m.sspd),
      size: Math.max(4, c.size + m.size),
      luck: m.luck,
    };
  }

  // ───────── 층 만들기 ─────────
  const key = (x, y) => x + ',' + y;
  const N4 = [[0, -1, 'u'], [0, 1, 'd'], [-1, 0, 'l'], [1, 0, 'r']];
  function genFloor() {
    const r = G.srng, f = G.floor;
    const n = 6 + f * 2 + ((r() * 2) | 0);
    let map, list, rooms;
    for (let tries = 0; tries < 400; tries++) {
      map = {}; list = [[4, 4]]; map[key(4, 4)] = 1;
      let guard = 0;
      while (list.length < n && guard++ < 3000) {
        const [bx, by] = pick(list, r), d = pick(N4, r), nx = bx + d[0], ny = by + d[1];
        if (nx < 0 || ny < 0 || nx > 8 || ny > 7 || map[key(nx, ny)]) continue;
        let nc = 0; for (const e of N4) if (map[key(nx + e[0], ny + e[1])]) nc++;
        if (nc > 1) continue;
        map[key(nx, ny)] = 1; list.push([nx, ny]);
      }
      if (list.length < n) continue;
      // 거리
      const distm = {[key(4, 4)]: 0}, q = [[4, 4]];
      while (q.length) { const [x, y] = q.shift(); for (const e of N4) { const k = key(x + e[0], y + e[1]); if (map[k] && distm[k] == null) { distm[k] = distm[key(x, y)] + 1; q.push([x + e[0], y + e[1]]); } } }
      const nb = (x, y) => N4.filter(e => map[key(x + e[0], y + e[1])]).length;
      const dead = list.filter(([x, y]) => !(x === 4 && y === 4) && nb(x, y) === 1).sort((a, b) => distm[key(b[0], b[1])] - distm[key(a[0], a[1])]);
      if (dead.length < 3) continue;
      if (distm[key(dead[0][0], dead[0][1])] < 3) continue;
      rooms = {};
      for (const [x, y] of list) rooms[key(x, y)] = {x, y, type: 'normal', dist: distm[key(x, y)]};
      rooms[key(4, 4)].type = 'start';
      rooms[key(dead[0][0], dead[0][1])].type = 'boss';
      const rest = shuffle(dead.slice(1), r);
      rooms[key(rest[0][0], rest[0][1])].type = 'item';
      rooms[key(rest[1][0], rest[1][1])].type = 'shop';
      break;
    }
    // 방 내용
    const fl = D.FLOORS[f - 1];
    const pool = Object.entries(D.ENEMIES).filter(([, e]) => e.f === f && !e.hide).map(([k]) => k);
    for (const k in rooms) {
      const rm = rooms[k];
      rm.doors = {}; for (const e of N4) if (rooms[key(rm.x + e[0], rm.y + e[1])]) rm.doors[e[2]] = true;
      rm.cleared = rm.type !== 'normal' && rm.type !== 'boss';
      rm.visited = false; rm.seen = false; rm.picks = []; rm.peds = []; rm.specs = []; rm.deco = [];
      let tpl = D.ROOMS[0];
      if (rm.type === 'normal') tpl = D.ROOMS[1 + ((r() * (D.ROOMS.length - 1)) | 0)];
      rm.grid = tpl.map(row => row.replace(/e/g, '.').split(''));
      if (rm.type === 'normal') {
        const spots = []; tpl.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === 'e') spots.push([x, y]); }));
        const free = []; rm.grid.forEach((row, y) => row.forEach((ch, x) => { if (ch === '.' && !(y === 3 && (x < 2 || x > 10)) && !(x === 6 && (y < 1 || y > 5))) free.push([x, y]); }));
        const cnt = clamp(2 + ((f + 1) / 2 | 0) + ((r() * 3) | 0), 3, 7);
        const sp = shuffle(spots, r).concat(shuffle(free, r));
        for (let i = 0; i < cnt && i < sp.length; i++) {
          const id = pick(pool, r), d = D.ENEMIES[id];
          const [gx, gy] = sp[i];
          const n2 = d.group || 1;
          for (let j = 0; j < n2; j++) rm.specs.push({id, x: OX + gx * TS + 30 + (j ? (r() - .5) * 40 : 0), y: OY + gy * TS + 30 + (j ? (r() - .5) * 40 : 0)});
          if (n2 > 1) i++;
        }
      }
      if (rm.type === 'item') {
        rm.locked = f >= 2;
        rm.peds.push(makePed(480, 270, r() < .22 ? 'active' : 'item'));
      }
      if (rm.type === 'shop') {
        rm.peds.push(makePed(360, 290, 'item', true));
        rm.peds.push(makePed(480, 290, 'pick', true, pick(['heart2', 'heart2', 'key', 'bomb'], r)));
        rm.peds.push(makePed(600, 290, r() < .35 ? 'active' : 'pick', true, pick(['bomb', 'key', 'charge', 'heart2'], r)));
      }
      if (rm.type === 'boss') rm.bossId = D.BOSSES[f - 1].id;
    }
    G.rooms = rooms; G.bg = A.roomBG(fl, f - 1, G.seed % 100000 + f * 977);
    if (G.flags.map) for (const k in rooms) rooms[k].seen = true;
    enterRoom(rooms[key(4, 4)], null);
    G.title = {t: 210, a: `${f}번째 서식지 · ${fl.name}`, b: fl.sub};
  }

  function makePed(x, y, kind, shop, sub) {
    const ped = {x, y, kind, price: 0, taken: false, block: 0, t: rnd() * 6};
    if (kind === 'item') { ped.id = drawItem(); if (!ped.id) { ped.kind = 'pick'; ped.id = 'heart2'; } }
    else if (kind === 'active') { ped.id = drawActive(); if (!ped.id) { ped.kind = 'item'; ped.id = drawItem(); } }
    else ped.id = sub;
    if (shop) ped.price = ped.kind === 'item' ? (ITEM[ped.id] && ITEM[ped.id].q >= 3 ? 20 : 15) : ped.kind === 'active' ? 15 : ped.id === 'heart2' ? 4 : ped.id === 'charge' ? 6 : 5;
    return ped;
  }
  function drawItem() {
    while (G.pool.length) { const id = G.pool.shift(); if (!G.items.includes(id)) return id; }
    return null;
  }
  function drawActive() {
    while (G.apool.length) { const id = G.apool.shift(); if (!G.active || G.active.id !== id) return id; }
    return null;
  }

  // ───────── 방 들어가기 ─────────
  function enterRoom(rm, from) {
    G.room = rm; rm.visited = true; rm.seen = true;
    for (const e of N4) { const n = G.rooms[key(rm.x + e[0], rm.y + e[1])]; if (n) n.seen = true; }
    G.shots = []; G.ebul = []; G.bombsLive = []; G.zones = []; G.parts = []; G.foes = []; G.texts = [];
    G.guardUsed = false; G.flowT = 0;
    const p = G.p;
    if (from) {
      const d = OPP[from], [dx, dy] = DOOR[d];
      p.x = dx - DIRV[d][0] * 46; p.y = dy - DIRV[d][1] * 46; p.vx *= .3; p.vy *= .3;
    } else { p.x = 480; p.y = 300; }
    G.fam = []; G.trail = [];
    if (!rm.cleared) {
      if (rm.type === 'boss') spawnBoss(rm.bossId);
      else for (const s of rm.specs) spawnFoe(s.id, s.x, s.y, 40 + ((rnd() * 20) | 0));
    }
  }

  function spawnFoe(id, x, y, appear = 30) {
    const d = D.ENEMIES[id]; if (!d) return null;
    const hpMul = 1 + (G.floor - 1) * .12;
    const f = {id, def: d, x, y, r: d.r, hp: d.hp * hpMul, maxHp: d.hp * hpMul, vx: 0, vy: 0, kx: 0, ky: 0, t: (rnd() * 60) | 0, st: 0, stT: 40 + rnd() * 60,
      appear, flash: 0, face: rnd() * TAU, z: 0, poison: 0, stun: 0, fly: !!d.fly, ang: rnd() * TAU};
    if (d.ai === 'bounce') { const a = (rnd() * 4 | 0) * Math.PI / 2 + Math.PI / 4; f.vx = Math.cos(a) * d.spd; f.vy = Math.sin(a) * d.spd; }
    if (d.ai === 'snake') { f.segs = []; for (let i = 0; i < d.seg; i++) f.segs.push({x, y}); f.hist = []; }
    G.foes.push(f);
    SAVE.foes[id] = 1;
    return f;
  }
  function spawnBoss(bid) {
    const d = D.BOSSES.find(b => b.id === bid);
    const b = {id: bid, boss: true, def: d, x: 480, y: 180, r: d.r, hp: d.hp, maxHp: d.hp, vx: 0, vy: 0, kx: 0, ky: 0, t: 0, st: 'intro', stT: 80,
      appear: 0, flash: 0, face: Math.PI / 2, z: 0, poison: 0, stun: 0, phase: 1, cyc: 0, fly: true};
    if (d.shape === 'bossWorm') { b.segs = []; b.hist = []; for (let i = 0; i < d.seg; i++) b.segs.push({x: 480, y: 180}); b.ang = Math.PI / 2; }
    if (d.shape === 'bossHydra') { b.y = 160; b.buds = 0; }
    G.foes.push(b); G.boss = b;
    SAVE.bosses[bid] = 1; save();
    G.bossIntro = 130; sfx('boss'); G.shake = 12;
  }

  // ───────── 타일 ─────────
  function tileAt(c, r) { if (c < 0 || r < 0 || c >= COLS || r >= ROWS) return '#'; return G.room.grid[r][c]; }
  function solidAt(c, r) { const t = tileAt(c, r); return t === 'R' || t === 'M'; }
  function tileOfPt(x, y) { return tileAt(Math.floor((x - OX) / TS), Math.floor((y - OY) / TS)); }
  function resolveTiles(e, r) {
    let hit = false;
    const c0 = Math.floor((e.x - r - OX) / TS), c1 = Math.floor((e.x + r - OX) / TS), r0 = Math.floor((e.y - r - OY) / TS), r1 = Math.floor((e.y + r - OY) / TS);
    for (let rr = r0; rr <= r1; rr++) for (let cc = c0; cc <= c1; cc++) {
      if (!solidAt(cc, rr)) continue;
      const tx = OX + cc * TS + 4, ty = OY + rr * TS + 4, tw = TS - 8;
      const nx = clamp(e.x, tx, tx + tw), ny = clamp(e.y, ty, ty + tw);
      let dx = e.x - nx, dy = e.y - ny; const d2 = dx * dx + dy * dy;
      if (d2 < r * r) {
        hit = true;
        if (d2 < 1e-6) { // 중심이 안에 들어옴: 가장 가까운 면으로
          const l = e.x - tx, rt = tx + tw - e.x, u = e.y - ty, dn = ty + tw - e.y, m = Math.min(l, rt, u, dn);
          if (m === l) e.x = tx - r; else if (m === rt) e.x = tx + tw + r; else if (m === u) e.y = ty - r; else e.y = ty + tw + r;
        } else { const d = Math.sqrt(d2); e.x = nx + dx / d * r; e.y = ny + dy / d * r; }
      }
    }
    return hit;
  }
  function clampRoom(e, r) {
    let hit = false;
    if (e.x < RX0 + r) { e.x = RX0 + r; hit = 'x'; } if (e.x > RX1 - r) { e.x = RX1 - r; hit = 'x'; }
    if (e.y < RY0 + r) { e.y = RY0 + r; hit = 'y'; } if (e.y > RY1 - r) { e.y = RY1 - r; hit = 'y'; }
    return hit;
  }
  function lineClear(x0, y0, x1, y1) {
    const n = Math.ceil(dist(x0, y0, x1, y1) / 20);
    for (let i = 1; i < n; i++) { const t = i / n; if (solidAt(Math.floor((x0 + (x1 - x0) * t - OX) / TS), Math.floor((y0 + (y1 - y0) * t - OY) / TS))) return false; }
    return true;
  }
  function freeSpot(x, y) { // 가까운 빈 칸 중심
    let best = null, bd = 1e9;
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      if (tileAt(c, r) !== '.') continue; const cx = OX + c * TS + 30, cy = OY + r * TS + 30, d = dist(x, y, cx, cy);
      if (d < bd) { bd = d; best = [cx, cy]; }
    }
    if (best && tileOfPt(x, y) === '.') return [x, y];
    return best || [x, y];
  }
  function buildFlow() {
    const p = G.p, pc = clamp(Math.floor((p.x - OX) / TS), 0, 12), pr = clamp(Math.floor((p.y - OY) / TS), 0, 6);
    const d = new Int16Array(COLS * ROWS).fill(999), q = [pr * COLS + pc]; d[q[0]] = 0;
    while (q.length) {
      const i = q.shift(), r = (i / COLS) | 0, c = i % COLS;
      for (const [dc, dr] of N4) { const nc = c + dc, nr = r + dr; if (nc < 0 || nr < 0 || nc >= COLS || nr >= ROWS) continue; const j = nr * COLS + nc; if (d[j] < 999 || solidAt(nc, nr)) continue; d[j] = d[i] + 1; q.push(j); }
    }
    G.flow = d;
  }
  function chaseAngle(f) {
    const p = G.p;
    if (f.fly || !G.flow) return Math.atan2(p.y - f.y, p.x - f.x);
    const c = clamp(Math.floor((f.x - OX) / TS), 0, 12), r = clamp(Math.floor((f.y - OY) / TS), 0, 6), d = G.flow, here = d[r * COLS + c];
    if (here <= 1 || here >= 999) return Math.atan2(p.y - f.y, p.x - f.x);
    let best = here, bx = c, by = r;
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue; const nc = c + dc, nr = r + dr; if (nc < 0 || nr < 0 || nc >= COLS || nr >= ROWS) continue;
      if (dr && dc && (solidAt(c + dc, r) || solidAt(c, r + dr))) continue;
      const v = d[nr * COLS + nc]; if (v < best) { best = v; bx = nc; by = nr; }
    }
    return Math.atan2(OY + by * TS + 30 - f.y, OX + bx * TS + 30 - f.x);
  }

  // ───────── 탄 ─────────
  function fire(ang, ox, oy, mirror) {
    const s = G.st, p = G.p, F = G.flags;
    const sx = ox == null ? p.x : ox, sy = oy == null ? p.y : oy;
    const angs = F.spread ? [-.2, 0, .2] : [0];
    for (const da of angs) {
      const a = ang + da, offs = F.multi ? [-8, 8] : [0];
      for (const off of offs) {
        const px = -Math.sin(a) * off, py = Math.cos(a) * off;
        const inh = mirror ? -.2 : .2;
        const vx = Math.cos(a) * s.sspd + p.vx * inh, vy = Math.sin(a) * s.sspd + p.vy * inh;
        const life = s.range / s.sspd;
        G.shots.push({x: sx + Math.cos(a) * 12 + px, y: sy + Math.sin(a) * 12 + py, vx, vy, r: s.size, dmg: s.dmg, life, max: life,
          pierce: !!F.pierce, homing: !!F.homing, bounce: F.bounce ? 2 : 0, poison: !!F.poison, split: !!F.split, hit: [], col: G.c.shot});
      }
    }
    sfx('shoot');
  }
  function eshot(x, y, a, spd, r = 7, col = '#ff5a7a', extra) {
    const b = {x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, r, life: 400, col};
    if (extra) Object.assign(b, extra);
    G.ebul.push(b); return b;
  }
  function ring(x, y, n, spd, off = 0, col, r) { for (let i = 0; i < n; i++) eshot(x, y, off + i / n * TAU, spd, r, col); sfx('ebul'); }
  const toP = f => Math.atan2(G.p.y - f.y, G.p.x - f.x);

  // ───────── 플레이어 ─────────
  function hurt(n = 1, src) {
    const p = G.p;
    if (p.inv > 0 || G.cyst > 0 || state !== 'play' || G.winT) return;
    if (G.c.id === 'tard' && !G.guardUsed) { G.guardUsed = true; p.inv = 45; floatText(p.x, p.y - 28, '휴면 방어!', '#ffd08a'); sfx('shield'); burst(p.x, p.y, '#ffd08a', 14); return; }
    if (G.flags.dodge && rnd() < .25) { p.inv = 30; floatText(p.x, p.y - 28, '인터페론 회피!', '#a0c0ff'); sfx('shield'); return; }
    G.hp -= n; G.dmgTaken += n;
    p.inv = G.flags.iframes ? 100 : 66; G.shake = 10; sfx('hurt'); burst(p.x, p.y, '#ff6080', 18);
    if (G.hp <= 0) {
      if (G.flags.revive && !G.revived) {
        G.revived = true; G.flags.revive = 0; G.hp = Math.max(1, Math.ceil(G.maxHp / 2)); p.inv = 150;
        showBanner('텔로미어가 짧아지며 되살아났어요!', '한 번 더 기회가 생겼어요', '세포는 분열할 때마다 텔로미어가 조금씩 짧아져요.');
        sfx('evo'); return;
      }
      G.hp = 0; die();
    }
  }
  function heal(n) { const before = G.hp; G.hp = Math.min(G.maxHp, G.hp + n); return G.hp > before; }
  function floatText(x, y, s, col) { G.texts.push({x, y, s, col, t: 60}); }
  function burst(x, y, col, n = 10, spd = 3) {
    for (let i = 0; i < n; i++) { const a = rnd() * TAU, v = rnd() * spd + .5; G.parts.push({x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 20 + rnd() * 20, max: 40, col, r: 2 + rnd() * 3}); }
  }

  function updPlayer(inp) {
    const p = G.p, s = G.st;
    p.vx += (inp.mx * s.spd - p.vx) * .28; p.vy += (inp.my * s.spd - p.vy) * .28;
    if (G.pull) { const b = G.pull, a = Math.atan2(b.y - p.y, b.x - p.x); p.vx += Math.cos(a) * b.f; p.vy += Math.sin(a) * b.f; }
    p.x += p.vx; p.y += p.vy;
    p.moving = Math.hypot(p.vx, p.vy) > .6;
    resolveTiles(p, p.r);
    clampPlayer(p);
    if (p.inv > 0) p.inv--;
    // 웅덩이
    if (tileOfPt(p.x, p.y) === 'S' && !G.flags.spikeProof) hurt(1);
    for (const z of G.zones) if (z.hurt && dist(p.x, p.y, z.x, z.y) < z.r * .8 && !(z.kind === 'acid' && G.flags.spikeProof)) hurt(1);
    // 조준·발사
    const aiming = Math.abs(inp.ax) > .1 || Math.abs(inp.ay) > .1;
    if (aiming) p.face = Math.atan2(inp.ay, inp.ax); else if (p.moving) p.face = Math.atan2(p.vy, p.vx);
    if (p.cool > 0) p.cool--;
    if (aiming && p.cool <= 0) {
      const a = Math.atan2(inp.ay, inp.ax);
      fire(a);
      if (G.clone > 0) fire(a + Math.PI, W - p.x, H - p.y, true);
      p.cool = s.rate;
    }
    if (G.wantBomb) { G.wantBomb = false; placeBomb(); }
    if (G.wantAct) { G.wantAct = false; useActive(); }
    // 꼬리(파지 친구 경로)
    G.trail.unshift([p.x, p.y]); if (G.trail.length > 60) G.trail.length = 60;
  }

  function clampPlayer(p) {
    const r = p.r, rm = G.room, open = rm.cleared;
    const dirs = [['u', p.y < RY0 + r, 'x'], ['d', p.y > RY1 - r, 'x'], ['l', p.x < RX0 + r, 'y'], ['r', p.x > RX1 - r, 'y']];
    for (const [d, out, ax] of dirs) {
      if (!out) continue;
      const [dx, dy] = DOOR[d];
      const off = ax === 'x' ? p.x - dx : p.y - dy;
      const can = rm.doors[d] && open;
      const nb = can && G.rooms[key(rm.x + DIRV[d][0], rm.y + DIRV[d][1])];
      if (nb && nb.locked && Math.abs(off) < 34) {
        if (G.keys > 0) { G.keys--; nb.locked = false; sfx('door'); floatText(p.x, p.y - 30, '효소 열쇠로 열었어요', '#ffe060'); }
        else if (!G.lockMsg) { G.lockMsg = 60; floatText(p.x, p.y - 30, '효소 열쇠가 필요해요', '#ffb0b0'); sfx('deny'); }
      }
      if (nb && !nb.locked && Math.abs(off) < 46) {
        // 문 쪽으로 밀면 가운데로 끌어당겨 맞춤 (조금 어긋나도 들어가짐)
        if (ax === 'x') p.x += (dx - p.x) * .3; else p.y += (dy - p.y) * .3;
        const off2 = ax === 'x' ? p.x - dx : p.y - dy;
        if (Math.abs(off2) > 30 - r * .7) { if (d === 'u') p.y = RY0 + r; else if (d === 'd') p.y = RY1 - r; else if (d === 'l') p.x = RX0 + r; else p.x = RX1 - r; continue; }
        const past = d === 'u' ? RY0 - p.y : d === 'd' ? p.y - RY1 : d === 'l' ? RX0 - p.x : p.x - RX1;
        if (past > 6) { goRoom(d); return; }
      } else {
        if (d === 'u') p.y = RY0 + r; else if (d === 'd') p.y = RY1 - r; else if (d === 'l') p.x = RX0 + r; else p.x = RX1 - r;
      }
    }
  }
  function goRoom(d) {
    const rm = G.room, nb = G.rooms[key(rm.x + DIRV[d][0], rm.y + DIRV[d][1])];
    if (!nb) return;
    G.trans = 14; sfx('door');
    enterRoom(nb, d);
  }

  function placeBomb() {
    if (G.bombs <= 0) { sfx('deny'); floatText(G.p.x, G.p.y - 26, '폭탄이 없어요', '#ffb0b0'); return; }
    G.bombs--; G.bombsLive.push({x: G.p.x, y: G.p.y, t: 80});
  }
  function explode(b) {
    const R = 95;
    sfx('bomb'); G.shake = 14;
    for (let i = 0; i < 40; i++) { const a = rnd() * TAU, v = rnd() * 6 + 1; G.parts.push({x: b.x, y: b.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 30, max: 30, col: i % 2 ? '#fff6c0' : '#ff9a40', r: 3 + rnd() * 5}); }
    G.fx.push({kind: 'ring', x: b.x, y: b.y, r: 10, R, t: 18, max: 18, col: '#fff2b0'});
    for (const f of G.foes.slice()) { if (dist(b.x, b.y, f.x, f.y) < R + f.r) dmgFoe(f, 40, (f.x - b.x) / R * 4, (f.y - b.y) / R * 4); }
    if (dist(b.x, b.y, G.p.x, G.p.y) < R * .8) hurt(1);
    G.ebul = G.ebul.filter(e => dist(e.x, e.y, b.x, b.y) > R);
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      if (G.room.grid[r][c] !== 'R') continue;
      const cx = OX + c * TS + 30, cy = OY + r * TS + 30;
      if (dist(cx, cy, b.x, b.y) < R + 22) {
        G.room.grid[r][c] = '.'; burst(cx, cy, D.FLOORS[G.floor - 1].rock, 12, 4);
        G.room.deco.push({x: cx, y: cy, k: rnd()});
        if (rnd() < .12 + G.st.luck * .02) dropPick(cx, cy, pick(['atp', 'atp', 'bomb', 'key', 'heart']));
      }
    }
    G.flowT = 0;
  }

  function useActive() {
    const a = G.active; if (!a) return;
    const def = ACT[a.id];
    if (G.charge < def.charge) { sfx('deny'); floatText(G.p.x, G.p.y - 26, '충전이 부족해요', '#ffb0b0'); return; }
    G.charge = 0; sfx('act');
    const p = G.p;
    switch (a.id) {
      case 'fission': G.clone = 480; burst(p.x, p.y, '#9ad0ff', 20); break;
      case 'oxburst':
        G.fx.push({kind: 'flash', t: 14, max: 14, col: '#ffb070'}); G.shake = 12;
        for (const f of G.foes.slice()) dmgFoe(f, 28 + G.floor * 6, 0, 0);
        break;
      case 'cyst': G.cyst = 240; heal(1); break;
      case 'phago':
        for (const e of G.ebul) burst(e.x, e.y, '#ffb0e0', 3, 1.5);
        G.ebul = []; for (const f of G.foes) f.stun = 120; G.fx.push({kind: 'ring', x: p.x, y: p.y, r: 20, R: 600, t: 24, max: 24, col: '#ffb0e0'});
        break;
      case 'sporebomb': G.sporeT = 46; break;
      case 'mutagen': {
        let did = false;
        for (const ped of G.room.peds) if (!ped.taken && (ped.kind === 'item' || ped.kind === 'active')) { const id = drawItem(); if (id) { ped.kind = 'item'; ped.id = id; did = true; burst(ped.x, ped.y, '#ff5a2a', 16); } }
        if (!did) { const e = pick(D.EVOS.filter(x => !x.fx.bombs)); applyFx(e.fx); recompute(); floatText(p.x, p.y - 30, e.name + '! ' + e.desc, '#ffb080'); }
        break;
      }
    }
  }

  // ───────── 아이템 적용 ─────────
  function applyFx(fx) {
    if (!fx) return;
    for (const k in fx) {
      const v = fx[k];
      if (k in G.mod) { if (k.endsWith('Mul')) G.mod[k] *= v; else G.mod[k] += v; }
      else if (k === 'maxHp') { G.maxHp = clamp(G.maxHp + v, 1, 14); G.hp = Math.min(G.hp, G.maxHp); }
      else if (k === 'heal') heal(v);
      else if (k === 'bombs') G.bombs = Math.min(99, G.bombs + v);
      else if (k === 'keys') G.keys = Math.min(99, G.keys + v);
      else if (k === 'atp') G.atp = Math.min(999, G.atp + v);
    }
  }
  function giveItem(id) {
    const it = ITEM[id]; if (!it) return;
    G.items.push(id); SAVE.items[id] = 1; save();
    applyFx(it.fx);
    for (const fl of it.flags || []) G.flags[fl] = (G.flags[fl] || 0) + 1;
    if (G.flags.random2 && (it.flags || []).includes('random2')) { for (let i = 0; i < 2; i++) applyFx(pick(D.EVOS.slice(0, 5)).fx); }
    if (it.flags && it.flags.includes('map')) for (const k in G.rooms) G.rooms[k].seen = true;
    recompute(); sfx('item');
    showBanner(it.name, it.desc, it.fact, it);
  }
  function giveActive(id, ped) {
    const old = G.active;
    G.active = {id}; G.charge = ACT[id].charge; SAVE.items['a_' + id] = 1; save();
    const it = ACT[id]; sfx('item');
    showBanner(it.name + ' (액티브)', it.desc + ` · ${it.charge}칸 충전`, it.fact, it);
    if (old && ped) { ped.taken = false; ped.kind = 'active'; ped.id = old.id; ped.price = 0; ped.block = 1; }
  }

  // ───────── 줍기·받침대 ─────────
  function dropPick(x, y, type) {
    const [fx, fy] = freeSpot(x, y);
    G.room.picks.push({x: fx, y: fy, type, t: 0, vx: (rnd() - .5) * 3, vy: (rnd() - .5) * 3});
  }
  function updPicks() {
    const p = G.p;
    for (const k of G.room.picks) {
      k.t++; k.x += k.vx; k.y += k.vy; k.vx *= .88; k.vy *= .88;
      resolveTiles(k, 10); clampRoom(k, 12);
      if (k.t < 20 || dist(p.x, p.y, k.x, k.y) > p.r + 13) continue;
      let ok = true;
      switch (k.type) {
        case 'atp': G.atp = Math.min(999, G.atp + 1); sfx('coin'); break;
        case 'atp5': G.atp = Math.min(999, G.atp + 5); sfx('coin'); floatText(k.x, k.y - 16, '+5 ATP', '#ffe060'); break;
        case 'heart': ok = heal(1); if (ok) sfx('pick'); break;
        case 'heart2': ok = heal(2); if (ok) sfx('pick'); break;
        case 'key': G.keys = Math.min(99, G.keys + 1); sfx('pick'); break;
        case 'bomb': G.bombs = Math.min(99, G.bombs + 1); sfx('pick'); break;
        case 'charge': if (G.active) { ok = G.charge < ACT[G.active.id].charge; if (ok) { G.charge = ACT[G.active.id].charge; sfx('pick'); } } else ok = false; break;
      }
      if (ok) { k.dead = true; burst(k.x, k.y, '#fff', 6, 2); }
    }
    G.room.picks = G.room.picks.filter(k => !k.dead);
    for (const ped of G.room.peds) {
      if (ped.taken) continue;
      const d = dist(p.x, p.y, ped.x, ped.y);
      if (ped.block) { if (d > 40) ped.block = 0; continue; }
      if (d > p.r + 18) continue;
      if (ped.price) {
        if (G.atp < ped.price) { if (!G.lockMsg) { G.lockMsg = 50; floatText(ped.x, ped.y - 46, `ATP ${ped.price}개가 필요해요`, '#ffb0b0'); sfx('deny'); } continue; }
        if (ped.kind === 'pick' && ped.id === 'heart2' && G.hp >= G.maxHp) { if (!G.lockMsg) { G.lockMsg = 50; floatText(ped.x, ped.y - 46, '체력이 가득해요', '#ffd0d0'); } continue; }
        G.atp -= ped.price;
      }
      if (ped.kind === 'evo') {
        const e = D.EVOS.find(x => x.id === ped.id); applyFx(e.fx); recompute(); sfx('evo');
        showBanner('진화: ' + e.name, e.desc, '환경에 맞는 변이를 가진 개체가 살아남아 자손을 남겨요 — 자연 선택!');
        for (const o of G.room.peds) if (o.kind === 'evo') o.taken = true;
        burst(ped.x, ped.y, '#c0ff90', 26, 4);
        continue;
      }
      ped.taken = true;
      if (ped.kind === 'item') giveItem(ped.id);
      else if (ped.kind === 'active') giveActive(ped.id, ped);
      else {
        if (ped.id === 'heart2') heal(2); else if (ped.id === 'key') G.keys++; else if (ped.id === 'bomb') G.bombs++;
        else if (ped.id === 'charge') { if (G.active) G.charge = ACT[G.active.id].charge; else G.atp += ped.price; }
        sfx('pick');
      }
    }
    if (G.room.trap && !G.room.trap.used && dist(p.x, p.y, G.room.trap.x, G.room.trap.y) < 26 && !G.room.peds.some(o => o.kind === 'evo' && !o.taken)) {
      G.room.trap.used = true; nextFloor();
    } else if (G.room.trap && dist(p.x, p.y, G.room.trap.x, G.room.trap.y) < 26 && !G.lockMsg) { G.lockMsg = 70; floatText(p.x, p.y - 30, '먼저 진화를 하나 고르세요', '#d0ffb0'); }
  }

  function nextFloor() {
    sfx('fall');
    G.floor++;
    G.fadeOut = 40;
  }

  // ───────── 방 비우기 ─────────
  function onClear() {
    const rm = G.room; rm.cleared = true; G.roomsCleared++;
    sfx('door');
    if (G.active) G.charge = Math.min(ACT[G.active.id].charge, G.charge + 1);
    if (G.c.id === 'eugl' && rnd() < .35 && heal(1)) floatText(G.p.x, G.p.y - 30, '광합성 +1', '#a0ff90');
    if (G.flags.regen && rnd() < .25 * G.flags.regen && heal(1)) floatText(G.p.x, G.p.y - 44, '엽록체 +1', '#a0ff90');
    if (G.flags.clearAtp) G.atp += G.flags.clearAtp;
    if (rm.type === 'normal') {
      const ch = .5 + G.st.luck * .05;
      if (rnd() < ch) {
        const tbl = [['atp', 30], ['heart', 18], ['key', 13], ['bomb', 14], ['atp5', 7], ['heart2', 6], ['charge', G.active ? 7 : 0]];
        let tot = tbl.reduce((a, b) => a + b[1], 0), v = rnd() * tot, t = 'atp';
        for (const [k, w] of tbl) { v -= w; if (v <= 0) { t = k; break; } }
        dropPick(480, 270, t);
      }
    }
  }
  function onBossDown(b) {
    G.boss = null; G.shake = 26; sfx('boss');
    for (let i = 0; i < 80; i++) { const a = rnd() * TAU, v = rnd() * 8 + 1; G.parts.push({x: b.x, y: b.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 50, max: 50, col: i % 3 ? b.def.col : '#fff', r: 3 + rnd() * 6}); }
    G.fx.push({kind: 'flash', t: 20, max: 20, col: '#fff'});
    for (const f of G.foes) if (f !== b && !f.dead) { f.dead = true; burst(f.x, f.y, f.def.col, 10); }
    G.ebul = [];
    SAVE.cleared = Math.max(SAVE.cleared, G.floor); SAVE.best = Math.max(SAVE.best, G.floor); save();
    if (G.floor >= D.FLOORS.length) { G.winT = 150; return; }
    // 진화 3택 + 다음 서식지 구멍
    const evs = shuffle(D.EVOS, rnd).slice(0, 3);
    evs.forEach((e, i) => G.room.peds.push({x: 360 + i * 120, y: 330, kind: 'evo', id: e.id, taken: false, block: 0, t: i}));
    G.room.trap = {x: 480, y: 170, used: false};
    dropPick(480, 230, 'heart2');
    const nf = D.FLOORS[G.floor];
    G.title = {t: 200, a: `${D.FLOORS[G.floor - 1].name} 돌파!`, b: `진화를 고르고 구멍으로 내려가 ${nf.name}(으)로`};
  }

  // ───────── 적 피해 ─────────
  function dmgFoe(f, d, kx, ky) {
    const o = f.parent || f;
    if (o.dead || o.appear > 0 || o.hidden) return;
    o.hp -= d; o.flash = 5;
    if (!o.boss && (kx || ky)) { const kb = G.c.id === 'amoe' ? 2.6 : 1; o.kx += kx * kb; o.ky += ky * kb; }
    sfx('hit');
    if (o.hp <= 0) killFoe(o);
  }
  function killFoe(f) {
    if (f.dead) return; f.dead = true;
    if (f.boss) { onBossDown(f); return; }
    G.kills++; SAVE.kills = (SAVE.kills || 0) + 1;
    burst(f.x, f.y, f.def.col, 14, 3.5); sfx('die');
    if (f.segs) for (const s of f.segs) burst(s.x, s.y, f.def.col, 4, 2);
    if (f.def.into) for (let i = 0; i < 2; i++) { const m = spawnFoe(f.def.into, f.x + (i ? 12 : -12), f.y, 0); if (m) { m.kx = (i ? 3 : -3); } }
    if (G.flags.burst) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; G.shots.push({x: f.x, y: f.y, vx: Math.cos(a) * 6, vy: Math.sin(a) * 6, r: 5, dmg: G.st.dmg * .5, life: 30, max: 30, hit: [f], col: '#d0a0ff'}); }
    if (G.flags.lifesteal) { G.lifeK++; if (G.lifeK >= 18) { G.lifeK = 0; if (heal(1)) floatText(G.p.x, G.p.y - 30, '리소좀 +1', '#ffb090'); } }
    if (rnd() < .05 + G.st.luck * .01) dropPick(f.x, f.y, 'atp');
  }

  // ───────── 적 AI ─────────
  function moveFoe(f, vx, vy) {
    f.x += vx + f.kx; f.y += vy + f.ky; f.kx *= .8; f.ky *= .8;
    let hit = false;
    if (!f.fly) hit = resolveTiles(f, f.r * .85) || hit;
    hit = clampRoom(f, f.r) || hit;
    return hit;
  }
  function updFoe(f) {
    const d = f.def, p = G.p;
    if (f.flash > 0) f.flash--;
    if (f.appear > 0) { f.appear--; return; }
    if (f.poison > 0) { f.poison--; if (f.poison % 20 === 0) { dmgFoe(f, Math.max(.6, G.st.dmg * .2), 0, 0); burst(f.x, f.y, '#a0ff60', 3, 1); } if (f.dead) return; }
    if (f.stun > 0) { f.stun--; moveFoe(f, 0, 0); return; }
    f.t++;
    const spd = d.spd;
    switch (d.ai) {
      case 'chase': case 'swarm': {
        const a = chaseAngle(f) + (d.ai === 'swarm' ? Math.sin(f.t * .1 + f.ang) * .7 : Math.sin(f.t * .05 + f.ang) * .2);
        f.face = a; let vx = Math.cos(a) * spd, vy = Math.sin(a) * spd;
        if (d.ai === 'swarm') for (const o of G.foes) if (o !== f && o.def === d) { const dd = dist(f.x, f.y, o.x, o.y); if (dd < 22 && dd > 0) { vx += (f.x - o.x) / dd * .6; vy += (f.y - o.y) / dd * .6; } }
        moveFoe(f, vx, vy); break;
      }
      case 'split': case 'wander': {
        if (--f.stT <= 0) { f.ang = rnd() < .6 ? toP(f) + (rnd() - .5) : rnd() * TAU; f.stT = 50 + rnd() * 60; }
        f.face = f.ang; moveFoe(f, Math.cos(f.ang) * spd, Math.sin(f.ang) * spd); break;
      }
      case 'bounce': {
        f.x += f.vx; f.y += f.vy;
        if (f.x < RX0 + f.r || f.x > RX1 - f.r) f.vx *= -1;
        if (f.y < RY0 + f.r || f.y > RY1 - f.r) f.vy *= -1;
        const ox = f.x, oy = f.y;
        if (resolveTiles(f, f.r * .9)) { if (Math.abs(f.x - ox) > Math.abs(f.y - oy)) f.vx *= -1; else f.vy *= -1; }
        clampRoom(f, f.r); f.face = toP(f);
        f.x += f.kx; f.y += f.ky; f.kx *= .8; f.ky *= .8;
        if (d.trail && f.t % 34 === 0) G.zones.push({x: f.x, y: f.y, r: 22, t: 160, max: 160, kind: 'acid', hurt: true});
        break;
      }
      case 'turret': {
        f.face = toP(f); moveFoe(f, 0, 0);
        if (f.t % d.fire === 0 && lineClear(f.x, f.y, p.x, p.y)) { const n = d.n || 1; for (let i = 0; i < n; i++) eshot(f.x, f.y, toP(f) + (i - (n - 1) / 2) * .14, d.bspd); sfx('ebul'); }
        break;
      }
      case 'spread': {
        if (--f.stT <= 0) { f.ang = rnd() * TAU; f.stT = 60 + rnd() * 60; }
        f.face = toP(f); moveFoe(f, Math.cos(f.ang) * spd, Math.sin(f.ang) * spd);
        if (f.t % d.fire === 0) { for (let i = -1; i <= 1; i++) eshot(f.x, f.y, toP(f) + i * .26, d.bspd, 6, '#ffd040'); sfx('ebul'); }
        break;
      }
      case 'burst': {
        moveFoe(f, 0, 0); f.face = toP(f);
        if (f.t % d.fire === 0) { ring(f.x, f.y, d.n, d.bspd, d.rot ? f.t * .013 : 0, '#c090ff'); f.flash = 3; }
        break;
      }
      case 'hop': {
        if (f.st === 0) { moveFoe(f, 0, 0); if (--f.stT <= 0) { f.st = 1; f.stT = 30; const a = toP(f) + (rnd() - .5) * .8, L = Math.min(dist(f.x, f.y, p.x, p.y), 160 + rnd() * 60); f.tx = f.x + Math.cos(a) * L; f.ty = f.y + Math.sin(a) * L; f.sx = f.x; f.sy = f.y; f.face = a; } }
        else { const k = 1 - f.stT / 30; f.x = f.sx + (f.tx - f.sx) * k; f.y = f.sy + (f.ty - f.sy) * k; f.z = Math.sin(k * Math.PI) * 26; moveFoe(f, 0, 0);
          if (--f.stT <= 0) { f.st = 0; f.z = 0; f.stT = 50 + rnd() * 50; } }
        break;
      }
      case 'charge': {
        if (f.st === 0) {
          if (--f.stT <= 0) { f.ang = rnd() * TAU; f.stT = 40 + rnd() * 40; }
          f.face = f.ang; moveFoe(f, Math.cos(f.ang) * .8, Math.sin(f.ang) * .8);
          const dx = p.x - f.x, dy = p.y - f.y;
          if ((Math.abs(dx) < 24 || Math.abs(dy) < 24) && f.t > 40 && dist(f.x, f.y, p.x, p.y) < 420) { f.st = 1; f.stT = 22; f.ca = Math.abs(dx) < 24 ? (dy > 0 ? Math.PI / 2 : -Math.PI / 2) : (dx > 0 ? 0 : Math.PI); f.face = f.ca; }
        } else if (f.st === 1) { f.x += (rnd() - .5) * 2; if (--f.stT <= 0) { f.st = 2; f.stT = 70; } }
        else if (f.st === 2) { const hit = moveFoe(f, Math.cos(f.ca) * spd, Math.sin(f.ca) * spd); if (hit || --f.stT <= 0) { f.st = 3; f.stT = 40; G.shake = Math.max(G.shake, 3); } }
        else { moveFoe(f, 0, 0); if (--f.stT <= 0) { f.st = 0; f.t = 0; } }
        break;
      }
      case 'dash': {
        if (f.st === 0) { f.face = toP(f); moveFoe(f, Math.cos(f.face) * .5, Math.sin(f.face) * .5); if (--f.stT <= 0) { f.st = 1; f.stT = 18; } }
        else if (f.st === 1) { f.face = toP(f); moveFoe(f, 0, 0); if (--f.stT <= 0) { f.st = 2; f.stT = 18; f.ca = f.face; } }
        else { const k = f.stT / 18; moveFoe(f, Math.cos(f.ca) * spd * k, Math.sin(f.ca) * spd * k); if (--f.stT <= 0) { f.st = 0; f.stT = 50 + rnd() * 40; } }
        break;
      }
      case 'snake': {
        const a = chaseAngle(f) + Math.sin(f.t * .09) * .6; f.face = a;
        moveFoe(f, Math.cos(a) * spd, Math.sin(a) * spd);
        updSegs(f, 15);
        break;
      }
      case 'spinner': {
        if (--f.stT <= 0) { f.ang = toP(f) + (rnd() - .5) * 2; f.stT = 70 + rnd() * 50; }
        moveFoe(f, Math.cos(f.ang) * spd, Math.sin(f.ang) * spd); f.face = toP(f);
        if (f.t % d.fire === 0) { eshot(f.x, f.y, f.t * .11, d.bspd, 5, '#e0ff70'); }
        break;
      }
      case 'tele': {
        if (f.st === 0) { f.face = toP(f); moveFoe(f, 0, 0); if (f.t % d.fire === 0) { for (let i = 0; i < 3; i++) eshot(f.x, f.y, toP(f) + (i - 1) * .1, d.bspd - i * .4, 6, '#d090ff'); sfx('ebul'); }
          if (f.t > d.fire * 2 + 20) { f.st = 1; f.stT = 24; f.hidden = true; } }
        else if (f.st === 1) { if (--f.stT <= 0) { for (let k = 0; k < 20; k++) { const x = RX0 + 60 + rnd() * 660, y = RY0 + 60 + rnd() * 300; if (dist(x, y, p.x, p.y) > 170 && tileOfPt(x, y) === '.') { f.x = x; f.y = y; break; } } f.st = 2; f.stT = 24; } }
        else { if (--f.stT <= 0) { f.st = 0; f.hidden = false; f.t = 10; } }
        break;
      }
    }
  }
  function updSegs(f, gap) {
    f.hist.unshift([f.x, f.y]); const need = f.segs.length * gap / 1.2 + 4; if (f.hist.length > need) f.hist.length = need;
    let acc = 0, hi = 0;
    for (let i = 0; i < f.segs.length; i++) {
      const target = (i + 1) * gap;
      while (hi < f.hist.length - 1) { const [x0, y0] = f.hist[hi], [x1, y1] = f.hist[hi + 1]; const L = dist(x0, y0, x1, y1); if (acc + L >= target) { const k = (target - acc) / (L || 1); f.segs[i].x = x0 + (x1 - x0) * k; f.segs[i].y = y0 + (y1 - y0) * k; break; } acc += L; hi++; }
      if (hi >= f.hist.length - 1) { const [x, y] = f.hist[f.hist.length - 1]; f.segs[i].x = x; f.segs[i].y = y; }
    }
  }

  // ───────── 보스 AI ─────────
  function bossCount(id) { return G.foes.filter(f => !f.boss && !f.dead && f.id === id).length; }
  function updBoss(b) {
    const p = G.p, d = b.def, ph2 = b.phase === 2;
    if (b.flash > 0) b.flash--;
    if (b.poison > 0) { b.poison--; if (b.poison % 20 === 0) dmgFoe(b, Math.max(.6, G.st.dmg * .2)); if (b.dead) return; }
    b.t++;
    if (b.phase === 1 && b.hp < b.maxHp / 2) { b.phase = 2; G.shake = 16; sfx('boss'); burst(b.x, b.y, '#fff', 30, 5); floatText(b.x, b.y - b.r - 20, '분노!', '#ff8080'); }
    if (b.st === 'intro') { b.face = toP(b); if (--b.stT <= 0) { b.st = 'idle'; b.stT = 40; } return; }
    if (b.stun > 0) { b.stun--; return; }
    const next = (list) => { b.st = list[b.cyc++ % list.length]; b.sub = 0; b.stT = 0; };
    switch (d.shape) {
      case 'bossColony': {
        if (b.st === 'idle') { b.face = toP(b); const s = ph2 ? .8 : .55; b.x += Math.cos(b.face) * s; b.y += Math.sin(b.face) * s; clampRoom(b, b.r); if (++b.stT > (ph2 ? 55 : 80)) next(['ring', 'spawn', 'jump', 'ring']); }
        else if (b.st === 'ring') { b.stT++; if (b.stT === 1) ring(b.x, b.y, ph2 ? 16 : 12, 3, 0, '#ffd060', 7); if (b.stT === 22 && ph2) ring(b.x, b.y, 16, 2.4, Math.PI / 16, '#ffd060', 7); if (b.stT > 30) { b.st = 'idle'; b.stT = 0; } }
        else if (b.st === 'spawn') { if (bossCount('mini') < 6) for (let i = 0; i < 2; i++) spawnFoe('mini', b.x + (i ? 50 : -50), b.y + 20, 10); b.st = 'idle'; b.stT = 20; }
        else if (b.st === 'jump') { b.stT++;
          if (b.stT === 1) { b.sx = b.x; b.sy = b.y; b.tx = clamp(p.x, RX0 + b.r, RX1 - b.r); b.ty = clamp(p.y, RY0 + b.r, RY1 - b.r); }
          const k = Math.min(1, b.stT / 44); b.x = b.sx + (b.tx - b.sx) * k; b.y = b.sy + (b.ty - b.sy) * k; b.z = Math.sin(k * Math.PI) * 110;
          if (b.stT === 44) { b.z = 0; G.shake = 14; ring(b.x, b.y, ph2 ? 12 : 8, 3.4, rnd(), '#ffd060', 7); sfx('bomb'); }
          if (b.stT > 64) { b.st = 'idle'; b.stT = 0; } }
        break;
      }
      case 'bossHydra': {
        b.x = 480 + Math.sin(b.t * .012) * 230; b.y = 160 + Math.sin(b.t * .03) * 30; b.face = toP(b);
        if (b.st === 'idle') { if (++b.stT > (ph2 ? 45 : 70)) next(['fan', 'spiral', 'bud', 'fan']); }
        else if (b.st === 'fan') { b.stT++; if (b.stT % 18 === 1) { const n = ph2 ? 7 : 5; for (let i = 0; i < n; i++) eshot(b.x, b.y + 20, toP(b) + (i - (n - 1) / 2) * .17, 3.3, 6, '#80ffd0'); sfx('ebul'); } if (b.stT > 54) { b.st = 'idle'; b.stT = 0; } }
        else if (b.st === 'spiral') { b.stT++; if (b.stT % 4 === 0) { eshot(b.x, b.y, b.stT * .23, 2.8, 6, '#80ffd0'); if (ph2) eshot(b.x, b.y, b.stT * .23 + Math.PI, 2.8, 6, '#80ffd0'); } if (b.stT > 80) { b.st = 'idle'; b.stT = 0; } }
        else if (b.st === 'bud') { b.stT++; b.buds = Math.min(3, (b.stT / 12) | 0); if (b.stT === 36) { b.buds = 0; if (bossCount('rotifer') < (ph2 ? 4 : 3)) { spawnFoe('rotifer', b.x - 40, b.y + 50, 10); spawnFoe('rotifer', b.x + 40, b.y + 50, 10); } } if (b.stT > 50) { b.st = 'idle'; b.stT = 0; } }
        break;
      }
      case 'bossFungus': {
        if (b.st === 'idle') { b.face = toP(b); b.x += Math.cos(b.face) * .4; b.y += Math.sin(b.face) * .4; clampRoom(b, b.r); if (++b.stT > (ph2 ? 50 : 75)) next(['puff', 'burrow', 'spawn', 'puff', 'burrow']); }
        else if (b.st === 'puff') { b.stT++;
          if (b.stT === 10) { const n = ph2 ? 6 : 4; for (let i = 0; i < n; i++) { const tx = clamp(p.x + (rnd() - .5) * 260, RX0 + 40, RX1 - 40), ty = clamp(p.y + (rnd() - .5) * 200, RY0 + 40, RY1 - 40); G.ebul.push({x: b.x, y: b.y, sx: b.x, sy: b.y, tx, ty, lob: 50, lt: 0, r: 9, col: '#c0a0ff', life: 60}); } sfx('ebul'); }
          if (b.stT > 40) { b.st = 'idle'; b.stT = 0; } }
        else if (b.st === 'burrow') { b.stT++;
          if (b.stT === 1) { b.hidden = true; burst(b.x, b.y, '#8a6040', 20); }
          if (b.stT === 40) { for (let k = 0; k < 30; k++) { const x = RX0 + 80 + rnd() * 620, y = RY0 + 70 + rnd() * 280; if (dist(x, y, p.x, p.y) > 200) { b.x = x; b.y = y; break; } } }
          if (b.stT === 60) { b.hidden = false; ring(b.x, b.y, ph2 ? 14 : 10, 3, rnd(), '#c0a0ff', 7); if (ph2) ring(b.x, b.y, 14, 2.2, rnd(), '#c0a0ff', 6); G.shake = 8; }
          if (b.stT > 80) { b.st = 'idle'; b.stT = 0; } }
        else if (b.st === 'spawn') { if (bossCount('sporang') < 2) spawnFoe('sporang', clamp(b.x + (rnd() - .5) * 200, RX0 + 40, RX1 - 40), clamp(b.y + 80, RY0 + 40, RY1 - 40), 20); b.st = 'idle'; b.stT = 30; }
        break;
      }
      case 'bossVirus': {
        b.spin = (b.spin || 0) + (b.st === 'spin' ? .12 : .02);
        if (b.st === 'idle') { b.face = toP(b); b.x += Math.cos(b.face) * .6; b.y += Math.sin(b.face) * .6; clampRoom(b, b.r); if (++b.stT > (ph2 ? 40 : 65)) next(['spin', 'charge', 'swarm', 'charge']); }
        else if (b.st === 'spin') { b.stT++; if (b.stT % 5 === 0) { const arms = ph2 ? 4 : 3; for (let i = 0; i < arms; i++) eshot(b.x, b.y, b.spin + i * TAU / arms, 2.7, 6, '#e0ff70'); } if (b.stT > 100) { b.st = 'idle'; b.stT = 0; } }
        else if (b.st === 'charge') { b.stT++;
          if (b.sub === 0) { b.face = toP(b); b.x += (rnd() - .5) * 3; if (b.stT > 26) { b.sub = 1; b.ca = toP(b); b.stT = 0; } }
          else { const sp = ph2 ? 8.5 : 7; b.x += Math.cos(b.ca) * sp; b.y += Math.sin(b.ca) * sp; if (clampRoom(b, b.r) || b.stT > 80) { G.shake = 10; ring(b.x, b.y, 8, 2.8, rnd(), '#e0ff70'); b.cnt = (b.cnt || 0) + 1; b.sub = 0; b.stT = 0; if (b.cnt >= (ph2 ? 3 : 2)) { b.cnt = 0; b.st = 'idle'; } } } }
        else if (b.st === 'swarm') { if (bossCount('aphid') < 8) for (let i = 0; i < 4; i++) spawnFoe('aphid', b.x + Math.cos(i * 1.6) * 50, b.y + Math.sin(i * 1.6) * 50, 10); b.st = 'idle'; b.stT = 20; }
        break;
      }
      case 'bossWorm': {
        const sp = b.st === 'lunge' ? (ph2 ? 5.2 : 4.4) : (ph2 ? 2.3 : 1.8);
        let ta = toP(b) + Math.sin(b.t * .05) * .8;
        let da = ((ta - b.ang + Math.PI * 3) % TAU) - Math.PI; b.ang += clamp(da, -.06, .06);
        b.x += Math.cos(b.ang) * sp; b.y += Math.sin(b.ang) * sp; b.face = b.ang;
        if (b.x < RX0 + b.r || b.x > RX1 - b.r) b.ang = Math.PI - b.ang; if (b.y < RY0 + b.r || b.y > RY1 - b.r) b.ang = -b.ang;
        clampRoom(b, b.r); updSegs(b, 26);
        if (b.st === 'idle') { if (++b.stT > (ph2 ? 70 : 100)) next(['segfire', 'lunge', 'spawn', 'segfire']); }
        else if (b.st === 'segfire') { b.stT++; const i = (b.stT / 3) | 0; if (b.stT % 3 === 0 && i < b.segs.length) { const s = b.segs[i]; eshot(s.x, s.y, i % 2 ? Math.atan2(p.y - s.y, p.x - s.x) : rnd() * TAU, 2.8, 6, '#ffe0b0'); } if (b.stT > b.segs.length * 3 + 20) { b.st = 'idle'; b.stT = 0; } }
        else if (b.st === 'lunge') { if (++b.stT > 50) { b.st = 'idle'; b.stT = 0; } }
        else if (b.st === 'spawn') { if (bossCount('badbac') < 4) { const s = b.segs[b.segs.length - 1]; spawnFoe('badbac', s.x, s.y, 10); spawnFoe('badbac', s.x + 20, s.y, 10); } b.st = 'idle'; b.stT = 0; }
        break;
      }
      case 'bossMacro': {
        G.pull = null; b.pull = false;
        if (b.st === 'idle') { b.face = toP(b); const s = ph2 ? .9 : .6; b.x += Math.cos(b.face) * s; b.y += Math.sin(b.face) * s; clampRoom(b, b.r); if (++b.stT > (ph2 ? 40 : 60)) next(ph2 ? ['gapring', 'lunge', 'engulf', 'spawn', 'volley', 'gapring'] : ['volley', 'lunge', 'engulf', 'volley']); }
        else if (b.st === 'volley') { b.stT++; if (b.stT % 16 === 1) { for (let i = -2; i <= 2; i++) eshot(b.x, b.y, toP(b) + i * .2, 3.4, 7, '#ffe066'); sfx('ebul'); } if (b.stT > 48) { b.st = 'idle'; b.stT = 0; } }
        else if (b.st === 'lunge') { b.stT++;
          if (b.sub === 0) { b.face = toP(b); b.x += (rnd() - .5) * 4; if (b.stT > 30) { b.sub = 1; b.ca = toP(b); b.stT = 0; } }
          else { b.x += Math.cos(b.ca) * 9; b.y += Math.sin(b.ca) * 9; if (clampRoom(b, b.r) || b.stT > 26) { G.shake = 12; ring(b.x, b.y, 10, 3, 0, '#ffe066'); b.st = 'idle'; b.stT = 0; } } }
        else if (b.st === 'engulf') { b.stT++; b.pull = true; G.pull = {x: b.x, y: b.y, f: ph2 ? .55 : .4}; if (b.stT % 30 === 15) ring(b.x, b.y, 10, 2.2, b.stT * .1, '#ffd0ff'); if (b.stT > 110) { b.st = 'idle'; b.stT = 0; G.pull = null; } }
        else if (b.st === 'gapring') { b.stT++; if (b.stT % 24 === 1) { const a0 = toP(b); for (let i = 0; i < 24; i++) { const a = a0 + i / 24 * TAU; if (Math.abs(((a - a0 - Math.PI + TAU * 2) % TAU) - Math.PI) < .4 && false) continue; const off = ((i + (b.stT / 24 | 0) * 3) % 24); if (off < 3) continue; eshot(b.x, b.y, a, 2.6, 6, '#ff9090'); } sfx('ebul'); } if (b.stT > 96) { b.st = 'idle'; b.stT = 0; } }
        else if (b.st === 'spawn') { if (bossCount('neutro') < 3) { spawnFoe('neutro', b.x - 60, b.y, 10); spawnFoe('neutro', b.x + 60, b.y, 10); } b.st = 'idle'; b.stT = 0; }
        break;
      }
    }
  }

  // ───────── 갱신 ─────────
  function update() {
    tick++;
    if (state === 'title' || state === 'chars') return;
    if (state !== 'play') return;
    G.time++;
    if (G.fadeOut) { if (--G.fadeOut === 0) { genFloor(); G.trans = 30; } return; }
    if (G.winT) {
      if (--G.winT === 0) { win(); return; }
      for (const q of G.parts) { q.x += q.vx; q.y += q.vy; q.vx *= .93; q.vy *= .93; q.t--; }
      G.parts = G.parts.filter(q => q.t > 0); for (const f of G.fx) f.t--; G.fx = G.fx.filter(f => f.t > 0);
      if (G.shake > 0) G.shake *= .9;
      if (G.winT === 140) G.title = {t: 150, a: '최종 보스 격파!', b: '면역계를 통과했어요 — 자연으로 돌아갈 시간'};
      if (G.title) G.title.t--;
      return;
    }
    const inp = readInput();
    if (G.lockMsg) G.lockMsg--;
    if (G.trans > 0) G.trans--;
    if (G.title && --G.title.t <= 0) G.title = null;
    if (G.bossIntro > 0) G.bossIntro--;
    if (G.banner && --G.banner.t <= 0) { G.banner = null; hideBanner(); }
    if (G.clone > 0) G.clone--;
    if (G.cyst > 0) G.cyst--;
    if (G.shake > 0) G.shake *= .86, G.shake < .3 && (G.shake = 0);
    if (--G.flowT <= 0) { buildFlow(); G.flowT = 12; }
    updPlayer(inp);
    if (state !== 'play' || G.fadeOut) return;
    if (G.sporeT > 0) { if (G.sporeT % 15 === 1) for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + G.sporeT; G.shots.push({x: G.p.x, y: G.p.y, vx: Math.cos(a) * 6, vy: Math.sin(a) * 6, r: 6, dmg: G.st.dmg * .8, life: 50, max: 50, hit: [], col: '#d0a0ff'}); } G.sporeT--; }
    // 적
    for (const f of G.foes) { if (f.dead) continue; if (f.boss) updBoss(f); else updFoe(f); }
    // 접촉 피해
    const p = G.p;
    for (const f of G.foes) {
      if (f.dead || f.appear > 0 || f.hidden || (f.z || 0) > 14) continue;
      if (dist(p.x, p.y, f.x, f.y) < p.r * .8 + f.r * .85) hurt(1);
      if (f.segs) for (const s of f.segs) if (dist(p.x, p.y, s.x, s.y) < p.r * .8 + (f.boss ? f.r * .75 : f.r * .75)) hurt(1);
    }
    updShots(); updEbul(); updOrbit(); updFam(); updPicks();
    // 폭탄
    for (const b of G.bombsLive) if (--b.t <= 0) { b.dead = true; explode(b); }
    G.bombsLive = G.bombsLive.filter(b => !b.dead);
    G.zones = G.zones.filter(z => --z.t > 0);
    G.foes = G.foes.filter(f => !f.dead);
    for (const q of G.parts) { q.x += q.vx; q.y += q.vy; q.vx *= .93; q.vy *= .93; q.t--; }
    G.parts = G.parts.filter(q => q.t > 0);
    for (const t of G.texts) { t.y -= .5; t.t--; } G.texts = G.texts.filter(t => t.t > 0);
    for (const f of G.fx) f.t--; G.fx = G.fx.filter(f => f.t > 0);
    if (!G.room.cleared && G.foes.length === 0) onClear();
    G.orbitA += .05;
  }

  function updShots() {
    for (const s of G.shots) {
      if (s.homing) {
        let best = null, bd = 280;
        for (const f of G.foes) { if (f.dead || f.appear > 0 || f.hidden) continue; const dd = dist(s.x, s.y, f.x, f.y); if (dd < bd && !s.hit.includes(f)) { bd = dd; best = f; } }
        if (best) { const sp = Math.hypot(s.vx, s.vy), a = Math.atan2(s.vy, s.vx), ta = Math.atan2(best.y - s.y, best.x - s.x); let da = ((ta - a + Math.PI * 3) % TAU) - Math.PI; const na = a + clamp(da, -.09, .09); s.vx = Math.cos(na) * sp; s.vy = Math.sin(na) * sp; }
      }
      s.x += s.vx; s.y += s.vy; s.life--;
      if (s.x < RX0 || s.x > RX1) { if (s.bounce > 0) { s.bounce--; s.vx *= -1; s.x = clamp(s.x, RX0, RX1); } else s.life = 0; }
      if (s.y < RY0 || s.y > RY1) { if (s.bounce > 0) { s.bounce--; s.vy *= -1; s.y = clamp(s.y, RY0, RY1); } else s.life = 0; }
      const t = tileOfPt(s.x, s.y);
      if (t === 'R' || t === 'M') { if (s.bounce > 0) { s.bounce--; s.vx *= -1; s.vy *= -1; } else s.life = 0; }
      if (s.life <= 0) { burst(s.x, s.y, s.col, 4, 1.5); continue; }
      for (const f of G.foes) {
        if (f.dead || f.appear > 0 || f.hidden || s.hit.includes(f)) continue;
        let hitR = dist(s.x, s.y, f.x, f.y - (f.z || 0)) < s.r + f.r, mult = 1;
        if (!hitR && f.segs) for (const sg of f.segs) if (dist(s.x, s.y, sg.x, sg.y) < s.r + f.r * (f.boss ? .78 : .8)) { hitR = true; mult = f.boss ? .8 : 1; break; }
        if (!hitR) continue;
        let dmg = s.dmg * mult;
        if (G.flags.crit && rnd() < .15) { dmg *= 3; floatText(f.x, f.y - f.r - 8, '치명타!', '#7affd0'); burst(s.x, s.y, '#7affd0', 8, 3); }
        const sp = Math.hypot(s.vx, s.vy) || 1;
        dmgFoe(f, dmg, s.vx / sp * 1.6, s.vy / sp * 1.6);
        if (s.poison) f.poison = 180;
        if (s.split) for (const da of [-.5, 0, .5]) { const a = Math.atan2(s.vy, s.vx) + da; G.shots.push({x: s.x, y: s.y, vx: Math.cos(a) * 5.5, vy: Math.sin(a) * 5.5, r: Math.max(3, s.r * .6), dmg: s.dmg * .4, life: 28, max: 28, hit: [f], col: s.col}); }
        burst(s.x, s.y, s.col, 5, 2);
        s.hit.push(f);
        if (!s.pierce) { s.life = 0; break; }
      }
    }
    G.shots = G.shots.filter(s => s.life > 0);
  }
  function updEbul() {
    const p = G.p;
    for (const e of G.ebul) {
      if (e.lob) { // 포자 덩어리: 날아가 떨어지면 독 구름
        e.lt++; const k = e.lt / e.lob; e.x = e.sx + (e.tx - e.sx) * k; e.y = e.sy + (e.ty - e.sy) * k; e.z = Math.sin(k * Math.PI) * 80;
        if (e.lt >= e.lob) { e.life = 0; G.zones.push({x: e.tx, y: e.ty, r: 44, t: 230, max: 230, kind: 'spore', hurt: true}); burst(e.tx, e.ty, '#c0a0ff', 10, 2); }
        continue;
      }
      e.x += e.vx; e.y += e.vy; e.life--;
      if (e.x < RX0 - 10 || e.x > RX1 + 10 || e.y < RY0 - 10 || e.y > RY1 + 10) e.life = 0;
      const t = tileOfPt(e.x, e.y); if (t === 'R' || t === 'M') { e.life = 0; burst(e.x, e.y, e.col, 3, 1); }
      if (e.life > 0 && dist(e.x, e.y, p.x, p.y) < e.r + p.r * .6) { e.life = 0; hurt(1); }
      if (e.life > 0 && G.clone > 0 && dist(e.x, e.y, W - p.x, H - p.y) < e.r + 10) e.life = 0;
    }
    G.ebul = G.ebul.filter(e => e.life > 0);
  }
  function orbitPos(i, n) { const a = G.orbitA + i / n * TAU; return [G.p.x + Math.cos(a) * 44, G.p.y + Math.sin(a) * 44]; }
  function updOrbit() {
    const n = G.flags.orbit || 0; if (!n) return;
    for (let i = 0; i < n; i++) {
      const [x, y] = orbitPos(i, n);
      for (const e of G.ebul) if (!e.lob && dist(x, y, e.x, e.y) < e.r + 9) { e.life = 0; burst(e.x, e.y, '#ffd0a0', 3, 1); }
      if (G.time % 8 === 0) for (const f of G.foes) if (!f.dead && !f.appear && dist(x, y, f.x, f.y) < f.r + 10) dmgFoe(f, 1.5 + G.floor * .3, 0, 0);
    }
  }
  function updFam() {
    const n = G.flags.familiar || 0; if (!n) return;
    for (let i = 0; i < n; i++) {
      const tr = G.trail[Math.min(G.trail.length - 1, 14 + i * 12)] || [G.p.x, G.p.y];
      const fm = G.fam[i] || (G.fam[i] = {x: tr[0], y: tr[1], cool: 30 + i * 10});
      fm.x += (tr[0] - fm.x) * .2; fm.y += (tr[1] - fm.y) * .2;
      if (--fm.cool <= 0) {
        let best = null, bd = 380; for (const f of G.foes) { if (f.dead || f.appear || f.hidden) continue; const dd = dist(fm.x, fm.y, f.x, f.y); if (dd < bd) { bd = dd; best = f; } }
        if (best) { const a = Math.atan2(best.y - fm.y, best.x - fm.x); G.shots.push({x: fm.x, y: fm.y, vx: Math.cos(a) * 6.5, vy: Math.sin(a) * 6.5, r: 5, dmg: 2 + G.floor * .4, life: 55, max: 55, hit: [], col: '#b0c8ff'}); fm.cool = 34; }
        else fm.cool = 10;
      }
    }
  }

  // ───────── 그리기 ─────────
  let VIG = null;
  function vignette() {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    const g = x.createRadialGradient(480, 270, 260, 480, 270, 620); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.55)');
    x.fillStyle = g; x.fillRect(0, 0, W, H); return c;
  }

  function render() {
    const c = ctx;
    c.setTransform(SC, 0, 0, SC, 0, 0);
    if (state === 'title' || state === 'chars' || !G) { renderTitleBG(c); return; }
    c.save();
    if (G.shake) c.translate((rnd() - .5) * G.shake, (rnd() - .5) * G.shake);
    c.drawImage(G.bg, 0, 0);
    const fl = D.FLOORS[G.floor - 1], rm = G.room, t = tick / 60;
    drawDoors(c, rm, fl);
    // 바닥 장식(부서진 바위 자국)
    c.fillStyle = 'rgba(0,0,0,.12)'; for (const d of rm.deco) { A.ell(c, d.x, d.y + 6, 20, 9); c.fill(); }
    if (rm.type === 'start' && G.floor === 1) drawTutorial(c);
    for (const z of G.zones) {
      const a = Math.min(1, z.t / 30) * (z.kind === 'spore' ? .55 : .5);
      c.fillStyle = z.kind === 'spore' ? `rgba(180,140,255,${a})` : `rgba(200,240,60,${a})`;
      A.blob(c, z.x, z.y, z.r, t * 2 + z.x, .1, 5); c.fill();
    }
    for (let r = 0; r < ROWS; r++) for (let cc = 0; cc < COLS; cc++) { const ch = rm.grid[r][cc]; if (ch !== '.') A.tile(c, ch, OX + cc * TS, OY + r * TS, fl, t, (r * 13 + cc) % 7); }
    if (rm.trap) drawTrap(c, rm.trap, t);
    for (const ped of rm.peds) drawPed(c, ped, t);
    for (const k of rm.picks) drawPick(c, k, t);
    for (const b of G.bombsLive) drawBomb(c, b, t);
    // 그림자
    c.fillStyle = 'rgba(0,0,0,.25)';
    for (const f of G.foes) { if (f.hidden) continue; A.ell(c, f.x, f.y + f.r * .75, f.r * (f.z ? .7 : .9), f.r * .3); c.fill(); }
    A.ell(c, G.p.x, G.p.y + 13, 13, 4.5); c.fill();
    // 적
    const sorted = G.foes.slice().sort((a, b) => a.y - b.y);
    for (const f of sorted) {
      if (f.appear > 0) { c.globalAlpha = 1 - f.appear / 60; const s = 1 - f.appear / 70; c.save(); c.translate(f.x, f.y); c.scale(s, s); c.translate(-f.x, -f.y); }
      if (f.segs) for (let i = f.segs.length - 1; i >= 0; i--) { const sg = f.segs[i]; A.wormSeg(c, sg.x, sg.y, f.r * (f.boss ? .8 - i * .015 : .85 - i * .04), f.def.col, f.flash > 0, i); }
      if (f.hidden && !f.boss) { c.globalAlpha = .2; }
      if (f.boss) A.boss(c, f, t, f.flash > 0); else A.foe(c, f, t, f.flash > 0);
      if (f.st === 1 && (f.def.ai === 'charge' || f.def.ai === 'dash')) { c.strokeStyle = 'rgba(255,60,60,.7)'; c.lineWidth = 3; A.circ(c, f.x, f.y, f.r + 5 + Math.sin(tick * .5) * 2); c.stroke(); }
      if (f.boss && f.sub === 0 && (f.st === 'charge' || f.st === 'lunge') && f.stT > 0) { c.strokeStyle = 'rgba(255,60,60,.8)'; c.lineWidth = 4; A.circ(c, f.x, f.y, f.r + 8 + Math.sin(tick * .5) * 3); c.stroke(); }
      if (f.poison > 0) { c.fillStyle = 'rgba(160,255,96,.8)'; A.circ(c, f.x + Math.sin(tick * .2) * f.r * .5, f.y - f.r - 4, 3); c.fill(); }
      if (f.stun > 0) { c.fillStyle = '#ffe0f0'; for (let i = 0; i < 3; i++) { const a = tick * .1 + i * 2.1; A.circ(c, f.x + Math.cos(a) * f.r * .7, f.y - f.r - 6 + Math.sin(a) * 3, 2.5); c.fill(); } }
      c.globalAlpha = 1; if (f.appear > 0) c.restore();
    }
    // 위성·친구·분신
    const n = G.flags.orbit || 0;
    for (let i = 0; i < n; i++) { const [x, y] = orbitPos(i, n); A.icon(c, i % 2 ? 'coccus' : 'centro', i % 2 ? '#ffb070' : '#ffd0a0', x, y, .6, t); }
    for (const fm of G.fam) A.icon(c, 'phage', '#b0c8ff', fm.x, fm.y + Math.sin(tick * .1) * 2, .8, t);
    if (G.clone > 0) { c.globalAlpha = .55 + Math.sin(tick * .3) * .1; A.player(c, G.c.id, W - G.p.x, H - G.p.y, G.p.face + Math.PI, t, G.p.moving); c.globalAlpha = 1; }
    // 플레이어
    if (!(G.p.inv > 0 && (tick >> 2) % 2) || G.cyst > 0) A.player(c, G.c.id, G.p.x, G.p.y, G.p.face, t, G.p.moving);
    if (G.cyst > 0) { c.strokeStyle = `rgba(255,210,128,${.5 + Math.sin(tick * .3) * .3})`; c.lineWidth = 4; A.circ(c, G.p.x, G.p.y, 24); c.stroke(); }
    if (G.c.id === 'tard' && !G.guardUsed) { c.strokeStyle = 'rgba(255,208,138,.35)'; c.lineWidth = 2; A.circ(c, G.p.x, G.p.y, 21); c.stroke(); }
    // 탄
    for (const s of G.shots) {
      const a = Math.min(1, s.life / 8);
      c.globalAlpha = a; c.fillStyle = s.col; A.circ(c, s.x, s.y, s.r); c.fill();
      c.strokeStyle = 'rgba(0,30,60,.45)'; c.lineWidth = 1.5; c.stroke();
      c.fillStyle = 'rgba(255,255,255,.7)'; A.circ(c, s.x - s.r * .3, s.y - s.r * .3, s.r * .35); c.fill();
    }
    c.globalAlpha = 1;
    for (const e of G.ebul) {
      const z = e.z || 0;
      if (e.lob) { c.fillStyle = 'rgba(0,0,0,.25)'; A.ell(c, e.x, e.y, 8, 3); c.fill(); }
      c.fillStyle = e.col; A.circ(c, e.x, e.y - z, e.r); c.fill(); c.strokeStyle = 'rgba(40,0,10,.7)'; c.lineWidth = 2; c.stroke();
      c.fillStyle = 'rgba(255,255,255,.6)'; A.circ(c, e.x - e.r * .3, e.y - z - e.r * .3, e.r * .3); c.fill();
    }
    for (const q of G.parts) { c.globalAlpha = q.t / q.max; c.fillStyle = q.col; A.circ(c, q.x, q.y, q.r * (q.t / q.max + .3)); c.fill(); }
    c.globalAlpha = 1;
    for (const f of G.fx) {
      const k = 1 - f.t / f.max;
      if (f.kind === 'ring') { c.strokeStyle = f.col; c.globalAlpha = 1 - k; c.lineWidth = 6 * (1 - k) + 1; A.circ(c, f.x, f.y, f.r + (f.R - f.r) * k); c.stroke(); c.globalAlpha = 1; }
    }
    c.font = '800 14px "Noto Sans KR",sans-serif'; c.textAlign = 'center';
    for (const tx of G.texts) { c.globalAlpha = Math.min(1, tx.t / 20); c.lineWidth = 4; c.strokeStyle = 'rgba(0,0,0,.7)'; c.strokeText(tx.s, tx.x, tx.y); c.fillStyle = tx.col; c.fillText(tx.s, tx.x, tx.y); }
    c.globalAlpha = 1;
    drawPeek(c);
    c.restore();
    c.drawImage(VIG, 0, 0);
    for (const f of G.fx) if (f.kind === 'flash') { c.globalAlpha = f.t / f.max * .6; c.fillStyle = f.col; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    drawHUD(c, fl);
    if (G.map || G.bigMap) drawBigMap(c);
    if (G.title) drawTitleCard(c);
    if (G.bossIntro > 0 && G.boss) drawBossIntro(c);
    if (G.trans > 0) { c.fillStyle = `rgba(0,0,0,${G.trans / 16})`; c.fillRect(0, 0, W, H); }
    if (G.fadeOut) { c.fillStyle = `rgba(0,0,0,${1 - G.fadeOut / 40})`; c.fillRect(0, 0, W, H); }
  }

  function drawDoors(c, rm, fl) {
    for (const d of ['u', 'd', 'l', 'r']) {
      if (!rm.doors[d]) continue;
      const nb = G.rooms[key(rm.x + DIRV[d][0], rm.y + DIRV[d][1])];
      const [x, y] = DOOR[d];
      const open = rm.cleared && !(nb && nb.locked);
      const horiz = d === 'u' || d === 'd';
      const w = horiz ? 64 : 48, h = horiz ? 48 : 64;
      const bx = x - w / 2 + (d === 'l' ? -18 : d === 'r' ? 18 : 0), by = y - h / 2 + (d === 'u' ? -18 : d === 'd' ? 18 : 0);
      let trim = A.shade(fl.wall, .35);
      if (nb.type === 'boss') trim = '#ff4060'; else if (nb.type === 'item') trim = '#ffd84a'; else if (nb.type === 'shop') trim = '#60e0a0';
      if (rm.type === 'boss' || rm.type === 'item' || rm.type === 'shop') trim = rm.type === 'boss' ? '#ff4060' : rm.type === 'item' ? '#ffd84a' : '#60e0a0';
      c.fillStyle = trim; c.beginPath(); c.roundRect(bx - 6, by - 6, w + 12, h + 12, 18); c.fill();
      c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 2.5; c.stroke();
      c.fillStyle = open ? '#140a10' : A.shade(fl.wall, -.3); c.beginPath(); c.roundRect(bx, by, w, h, 14); c.fill();
      if (!open) {
        c.strokeStyle = nb && nb.locked ? '#ffe060' : 'rgba(255,255,255,.25)'; c.lineWidth = 3;
        for (let i = 1; i < 4; i++) { c.beginPath(); if (horiz) { c.moveTo(bx + i * w / 4, by + 6); c.lineTo(bx + i * w / 4, by + h - 6); } else { c.moveTo(bx + 6, by + i * h / 4); c.lineTo(bx + w - 6, by + i * h / 4); } c.stroke(); }
        if (nb && nb.locked) drawKey(c, x + (d === 'l' ? -14 : d === 'r' ? 14 : 0), y + (d === 'u' ? -14 : d === 'd' ? 14 : 0), 1);
      }
      if (nb.type === 'boss' && rm.type !== 'boss') { c.fillStyle = '#ff4060'; c.font = '900 16px sans-serif'; c.textAlign = 'center'; c.fillText('☠', x + (d === 'l' ? -40 : d === 'r' ? 40 : 0), y + 6 + (d === 'u' ? -40 : d === 'd' ? 40 : 0)); }
    }
  }
  function drawKey(c, x, y, s) {
    c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = '#ffe060'; c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 1.5;
    A.circ(c, -5, 0, 5); c.fill(); c.stroke(); c.fillRect(-1, -2, 12, 4); c.strokeRect(-1, -2, 12, 4); c.fillRect(7, 2, 3, 4); c.fillStyle = '#7a5a00'; A.circ(c, -5, 0, 2); c.fill(); c.restore();
  }
  function drawTutorial(c) {
    c.save(); c.globalAlpha = .55; c.fillStyle = '#3a2800'; c.font = '800 17px "Noto Sans KR",sans-serif'; c.textAlign = 'center';
    const touch = window.BioDevice && window.BioDevice.touch;
    const lines = touch ? ['왼손 스틱: 이동  ·  오른손 스틱: 조준·발사', '폭탄 버튼: 과산화수소 폭탄  ·  액티브 버튼: 특수 능력'] : ['W A S D: 이동  ·  ← ↑ → ↓: 발사', 'E: 과산화수소 폭탄  ·  Space: 액티브  ·  Tab: 지도'];
    c.fillText(lines[0], 480, 150); c.fillText(lines[1], 480, 178);
    c.font = '700 14px "Noto Sans KR",sans-serif'; c.fillText('방의 병원체를 모두 물리치면 문이 열려요. ☠ 표시 방의 보스를 쓰러뜨리면 다음 서식지로!', 480, 420);
    c.restore();
  }
  function drawTrap(c, tr, t) {
    c.fillStyle = '#05020a'; A.blob(c, tr.x, tr.y, 30, t * 2, .08, 6); c.fill();
    c.strokeStyle = 'rgba(200,255,160,.7)'; c.lineWidth = 3; A.blob(c, tr.x, tr.y, 30, t * 2, .08, 6); c.stroke();
    for (let i = 0; i < 3; i++) { c.strokeStyle = `rgba(200,255,160,${.4 - i * .12})`; A.circ(c, tr.x, tr.y, 10 + ((t * 20 + i * 8) % 22)); c.stroke(); }
    c.fillStyle = '#e8ffd0'; c.font = '800 13px "Noto Sans KR",sans-serif'; c.textAlign = 'center'; c.fillText('다음 서식지 ▼', tr.x, tr.y - 38);
  }
  function drawPed(c, ped, t) {
    if (ped.taken && ped.kind !== 'evo') { c.fillStyle = 'rgba(255,255,255,.12)'; A.ell(c, ped.x, ped.y + 14, 22, 8); c.fill(); return; }
    if (ped.taken) return;
    // 받침 = 작은 배양 접시
    c.fillStyle = 'rgba(0,0,0,.3)'; A.ell(c, ped.x, ped.y + 18, 26, 9); c.fill();
    c.fillStyle = 'rgba(220,240,255,.55)'; A.ell(c, ped.x, ped.y + 14, 24, 9); c.fill(); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2; c.stroke();
    const by = ped.y - 8 + Math.sin(t * 2.4 + ped.t) * 4;
    if (ped.kind === 'evo') {
      const g = c.createRadialGradient(ped.x, by, 2, ped.x, by, 26); g.addColorStop(0, 'rgba(200,255,150,.6)'); g.addColorStop(1, 'rgba(200,255,150,0)'); c.fillStyle = g; A.circ(c, ped.x, by, 26); c.fill();
      A.icon(c, 'dna', '#a0ff70', ped.x, by, 1.1, t);
      const e = D.EVOS.find(x => x.id === ped.id);
      c.font = '800 14px "Noto Sans KR",sans-serif'; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = 'rgba(0,0,0,.7)';
      c.strokeText(e.name, ped.x, ped.y + 44); c.fillStyle = '#e8ffd0'; c.fillText(e.name, ped.x, ped.y + 44);
      c.font = '700 12px "Noto Sans KR",sans-serif'; c.strokeText(e.desc, ped.x, ped.y + 61); c.fillStyle = '#fff'; c.fillText(e.desc, ped.x, ped.y + 61);
      return;
    }
    if (ped.kind === 'item') { const it = ITEM[ped.id]; const g = c.createRadialGradient(ped.x, by, 2, ped.x, by, 26); g.addColorStop(0, it.q >= 3 ? 'rgba(255,230,120,.55)' : 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; A.circ(c, ped.x, by, 26); c.fill(); A.icon(c, it.s, it.c, ped.x, by, 1.05, t); }
    else if (ped.kind === 'active') { const it = ACT[ped.id]; c.strokeStyle = 'rgba(255,240,160,.8)'; c.lineWidth = 2; c.beginPath(); c.roundRect(ped.x - 20, by - 20, 40, 40, 10); c.stroke(); A.icon(c, it.s, it.c, ped.x, by, 1, t); }
    else drawPickIcon(c, ped.id, ped.x, by, t);
    if (ped.price) {
      c.font = '900 15px "Noto Sans KR",sans-serif'; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = 'rgba(0,0,0,.7)';
      const s = ped.price + ' ATP'; c.strokeText(s, ped.x, ped.y + 42); c.fillStyle = G.atp >= ped.price ? '#ffe060' : '#ff9a9a'; c.fillText(s, ped.x, ped.y + 42);
    }
  }
  function drawPeek(c) { // 가까운 받침대 설명
    const p = G.p; let best = null, bd = 90;
    for (const ped of G.room.peds) { if (ped.taken || ped.kind === 'evo' || ped.kind === 'pick') continue; const d = dist(p.x, p.y, ped.x, ped.y); if (d < bd) { bd = d; best = ped; } }
    if (!best) return;
    const it = best.kind === 'item' ? ITEM[best.id] : ACT[best.id];
    const a = it.name + (best.kind === 'active' ? ' (액티브)' : ''), b = it.desc;
    c.font = '900 15px "Noto Sans KR",sans-serif'; const w1 = c.measureText(a).width; c.font = '700 12px "Noto Sans KR",sans-serif'; const w2 = c.measureText(b).width;
    const w = Math.max(w1, w2) + 24, x = clamp(best.x, RX0 + w / 2, RX1 - w / 2), y = best.y - 78;
    c.fillStyle = 'rgba(10,6,20,.85)'; c.beginPath(); c.roundRect(x - w / 2, y - 18, w, 42, 9); c.fill(); c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 1.5; c.stroke();
    c.textAlign = 'center'; c.fillStyle = '#ffe9a0'; c.font = '900 15px "Noto Sans KR",sans-serif'; c.fillText(a, x, y);
    c.fillStyle = '#e8e0ff'; c.font = '700 12px "Noto Sans KR",sans-serif'; c.fillText(b, x, y + 17);
  }
  function drawPickIcon(c, type, x, y, t) {
    if (type === 'atp' || type === 'atp5') {
      const s = type === 'atp5' ? 1.25 : 1; c.save(); c.translate(x, y); c.scale(s, s);
      c.fillStyle = type === 'atp5' ? '#ffb020' : '#ffe040'; c.strokeStyle = 'rgba(80,50,0,.8)'; c.lineWidth = 2; A.circ(c, 0, 0, 8); c.fill(); c.stroke();
      c.fillStyle = '#7a4a00'; c.font = '900 8px sans-serif'; c.textAlign = 'center'; c.fillText(type === 'atp5' ? '5' : 'A', 0, 3); c.restore();
    } else if (type === 'heart' || type === 'heart2') { drawCell(c, x, y, type === 'heart2' ? 11 : 8.5, 1); if (type === 'heart2') { c.fillStyle = '#fff'; c.font = '900 9px sans-serif'; c.textAlign = 'center'; c.fillText('2', x, y + 3); } }
    else if (type === 'key') drawKey(c, x - 3, y, 1.1);
    else if (type === 'bomb') drawBombIcon(c, x, y, 1);
    else if (type === 'charge') { c.fillStyle = '#80e0ff'; c.strokeStyle = 'rgba(0,40,60,.8)'; c.lineWidth = 2; c.beginPath(); c.roundRect(x - 6, y - 10, 12, 20, 3); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.fillRect(x - 2, y - 13, 4, 3); A.icon(c, 'bolt', '#fff', x, y, .45, t); }
  }
  function drawPick(c, k, t) { const b = Math.sin(t * 4 + k.x) * 2; c.fillStyle = 'rgba(0,0,0,.25)'; A.ell(c, k.x, k.y + 9, 9, 3); c.fill(); drawPickIcon(c, k.type, k.x, k.y + b, t); }
  function drawCell(c, x, y, r, full) {
    if (full === 1) { c.fillStyle = '#ff6a8a'; A.circ(c, x, y, r); c.fill(); c.strokeStyle = 'rgba(60,0,20,.8)'; c.lineWidth = 2; c.stroke(); c.fillStyle = '#c8305a'; A.circ(c, x + r * .15, y + r * .1, r * .38); c.fill(); c.fillStyle = 'rgba(255,255,255,.55)'; A.circ(c, x - r * .4, y - r * .4, r * .22); c.fill(); }
    else { c.fillStyle = 'rgba(0,0,0,.35)'; A.circ(c, x, y, r); c.fill(); c.strokeStyle = 'rgba(255,150,170,.6)'; c.lineWidth = 2; c.stroke(); }
  }
  function drawBombIcon(c, x, y, s) {
    c.save(); c.translate(x, y); c.scale(s, s);
    c.fillStyle = '#8ad8ff'; c.strokeStyle = 'rgba(0,30,50,.8)'; c.lineWidth = 2; c.beginPath(); c.roundRect(-7, -6, 14, 15, 5); c.fill(); c.stroke();
    c.fillStyle = '#fff'; c.fillRect(-3, -10, 6, 4); c.fillStyle = '#0a4a70'; c.font = '900 7px sans-serif'; c.textAlign = 'center'; c.fillText('H₂O₂', 0, 4); c.restore();
  }
  function drawBomb(c, b, t) {
    const s = 1.4 + (b.t < 25 ? Math.sin(b.t * .9) * .15 : 0);
    drawBombIcon(c, b.x, b.y, s);
    if ((b.t >> 2) % 2) { c.fillStyle = 'rgba(255,80,80,.5)'; A.circ(c, b.x, b.y, 14); c.fill(); }
  }

  function drawHUD(c, fl) {
    c.save(); c.font = '800 14px "Noto Sans KR",sans-serif'; c.textBaseline = 'middle';
    // 액티브
    const a = G.active;
    c.fillStyle = 'rgba(0,0,0,.45)'; c.beginPath(); c.roundRect(10, 6, 48, 48, 10); c.fill();
    if (a) { const d = ACT[a.id], ready = G.charge >= d.charge; A.icon(c, d.s, d.c, 30, 30, .95, tick / 60);
      for (let i = 0; i < d.charge; i++) { c.fillStyle = i < G.charge ? (ready ? '#80ffb0' : '#80d0ff') : 'rgba(255,255,255,.15)'; c.fillRect(52, 50 - (i + 1) * (42 / d.charge) + 1, 5, 42 / d.charge - 2); }
      if (ready && (tick >> 4) % 2) { c.strokeStyle = '#80ffb0'; c.lineWidth = 2; c.beginPath(); c.roundRect(10, 6, 48, 48, 10); c.stroke(); } }
    else { c.fillStyle = 'rgba(255,255,255,.25)'; c.font = '700 11px "Noto Sans KR",sans-serif'; c.textAlign = 'center'; c.fillText('액티브', 34, 30); }
    // 체력
    c.textAlign = 'left';
    for (let i = 0; i < G.maxHp; i++) drawCell(c, 76 + i * 22, 20, 8.5, i < G.hp ? 1 : 0);
    // 자원
    let x = 70;
    const res = [['atp', G.atp], ['key', G.keys], ['bomb', G.bombs]];
    for (const [k, v] of res) { drawPickIcon(c, k, x + 6, 44, 0); c.fillStyle = '#fff'; c.font = '800 14px "Noto Sans KR",sans-serif'; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.6)'; const s = String(v).padStart(2, '0'); c.strokeText(s, x + 17, 45); c.fillText(s, x + 17, 45); x += 58; }
    // 능력치 (왼쪽 벽)
    const st = G.st, rows = [['공격', st.dmg.toFixed(1)], ['연사', (60 / st.rate).toFixed(1)], ['속도', st.spd.toFixed(1)], ['사거리', (st.range / 60).toFixed(1)], ['탄속', st.sspd.toFixed(1)], ['행운', String(st.luck)]];
    c.font = '700 11px "Noto Sans KR",sans-serif';
    rows.forEach(([k, v], i) => { const y = 92 + i * 22; c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.roundRect(6, y - 9, 78, 18, 6); c.fill(); c.fillStyle = 'rgba(255,255,255,.65)'; c.textAlign = 'left'; c.fillText(k, 12, y); c.fillStyle = '#fff'; c.textAlign = 'right'; c.font = '800 12px "Noto Sans KR",sans-serif'; c.fillText(v, 80, y); c.font = '700 11px "Noto Sans KR",sans-serif'; });
    // 가진 아이템 (왼쪽 벽 아래)
    const its = G.items.slice(-12);
    its.forEach((id, i) => { const it = ITEM[id]; A.icon(c, it.s, it.c, 22 + (i % 3) * 25, 330 + ((i / 3) | 0) * 26, .55, tick / 60); });
    // 지도 (오른쪽 벽)
    drawMiniMap(c, 878, 72, 9, 8);
    c.textAlign = 'center'; c.fillStyle = fl.glow; c.font = '800 12px "Noto Sans KR",sans-serif';
    c.fillText(`${G.floor}. ${fl.name}`, 918, 150);
    c.fillStyle = 'rgba(255,255,255,.5)'; c.font = '700 11px "Noto Sans KR",sans-serif'; c.fillText(fmtTime(G.time), 918, 168);
    // 보스 체력
    if (G.boss && !G.boss.dead) {
      const b = G.boss, w = 420, bx = 480 - w / 2, by = 500;
      c.fillStyle = 'rgba(0,0,0,.6)'; c.beginPath(); c.roundRect(bx - 4, by - 4, w + 8, 22, 8); c.fill();
      c.fillStyle = b.phase === 2 ? '#ff4a6a' : '#ff8aa0'; c.beginPath(); c.roundRect(bx, by, w * Math.max(0, b.hp / b.maxHp), 14, 6); c.fill();
      c.fillStyle = '#fff'; c.font = '800 12px "Noto Sans KR",sans-serif'; c.textAlign = 'center'; c.fillText(b.def.name, 480, by + 7);
    }
    c.restore();
  }
  function fmtTime(t) { const s = (t / 60) | 0; return `${(s / 60) | 0}:${String(s % 60).padStart(2, '0')}`; }
  function drawMiniMap(c, x0, y0, cw, ch) {
    for (const k in G.rooms) {
      const r = G.rooms[k]; if (!r.seen) continue;
      const x = x0 + r.x * cw, y = y0 + r.y * ch;
      c.fillStyle = r === G.room ? '#ffffff' : r.visited ? 'rgba(220,220,240,.7)' : 'rgba(120,120,150,.55)';
      c.fillRect(x, y, cw - 1.5, ch - 1.5);
      const col = r.type === 'boss' ? '#ff4060' : r.type === 'item' ? '#ffd84a' : r.type === 'shop' ? '#60e0a0' : null;
      if (col) { c.fillStyle = col; c.fillRect(x + 2, y + 2, cw - 5.5, ch - 5.5); }
    }
  }
  function drawBigMap(c) {
    c.fillStyle = 'rgba(5,3,12,.75)'; c.fillRect(0, 0, W, H);
    const cw = 46, ch = 36, x0 = 480 - 4.5 * cw, y0 = 270 - 4 * ch;
    for (const k in G.rooms) {
      const r = G.rooms[k]; if (!r.seen) continue;
      const x = x0 + r.x * cw, y = y0 + r.y * ch;
      c.fillStyle = r === G.room ? '#fff' : r.visited ? '#b8b8d0' : '#55557a'; c.beginPath(); c.roundRect(x + 3, y + 3, cw - 6, ch - 6, 6); c.fill();
      const lab = {boss: ['☠', '#ff4060'], item: ['★', '#c89a00'], shop: ['$', '#1a8a50'], start: ['●', '#7a7aa0']}[r.type];
      if (lab) { c.fillStyle = lab[1]; c.font = '900 16px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(lab[0], x + cw / 2, y + ch / 2 + 1); }
    }
    c.fillStyle = '#fff'; c.font = '800 16px "Noto Sans KR",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    c.fillText(`${G.floor}번째 서식지 · ${D.FLOORS[G.floor - 1].name} 지도`, 480, 70);
    c.font = '700 12px "Noto Sans KR",sans-serif'; c.fillStyle = '#cfc6ea'; c.fillText('☠ 보스  ★ 아이템 방(2번째 서식지부터 효소 열쇠 필요)  $ 상점', 480, 490);
  }
  function drawTitleCard(c) {
    const tc = G.title, a = Math.min(1, tc.t / 30, (210 - tc.t + 30) / 30);
    c.save(); c.globalAlpha = Math.max(0, a); c.textAlign = 'center';
    c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(0, 196, W, 82);
    c.fillStyle = '#fff'; c.font = '900 32px "Noto Sans KR",sans-serif'; c.fillText(tc.a, 480, 236);
    c.fillStyle = D.FLOORS[Math.min(G.floor, 6) - 1].glow; c.font = '700 16px "Noto Sans KR",sans-serif'; c.fillText(tc.b, 480, 264);
    c.restore();
  }
  function drawBossIntro(c) {
    const t = G.bossIntro, a = Math.min(1, t / 20, (130 - t) / 15), b = G.boss.def;
    c.save(); c.globalAlpha = Math.max(0, a); c.textAlign = 'center';
    c.fillStyle = 'rgba(40,0,10,.6)'; c.fillRect(0, 380, W, 70);
    c.fillStyle = '#ffb0c0'; c.font = '700 14px "Noto Sans KR",sans-serif'; c.fillText(b.title, 480, 404);
    c.fillStyle = '#fff'; c.font = '900 30px "Noto Sans KR",sans-serif'; c.fillText(b.name, 480, 436);
    c.restore();
  }

  // ───────── 시작 화면 배경 ─────────
  const TB = Array.from({length: 18}, (_, i) => ({x: Math.random() * W, y: Math.random() * H, s: .6 + Math.random() * 1.2, vx: (Math.random() - .5) * .4, vy: (Math.random() - .5) * .3, k: i, col: ['#9fd8ff', '#7be07a', '#e9a8ff', '#ffc98a', '#ff9a9a', '#ffe07a'][i % 6]}));
  function renderTitleBG(c) {
    const t = tick / 60;
    const g = c.createRadialGradient(480, 270, 40, 480, 270, 560); g.addColorStop(0, '#1d3a4a'); g.addColorStop(1, '#070a14'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (const m of TB) { m.x = (m.x + m.vx + W + 60) % (W + 60); m.y = (m.y + m.vy + H + 60) % (H + 60); A.microbe(c, m.k, m.x - 30, m.y - 30, m.s, t + m.k, m.col); }
    if (titleChar) { A.player(c, titleChar, 480, 300, Math.sin(t) * .5 - Math.PI / 2, t, true, 0); }
    c.strokeStyle = 'rgba(255,255,255,.05)'; c.lineWidth = 1; for (let x = 0; x < W; x += 40) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); } for (let y = 0; y < H; y += 40) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
    c.drawImage(VIG, 0, 0);
    const g2 = c.createRadialGradient(480, 270, 300, 480, 270, 560); g2.addColorStop(0, 'rgba(0,0,0,0)'); g2.addColorStop(1, 'rgba(0,0,0,.85)'); c.fillStyle = g2; c.fillRect(0, 0, W, H);
  }
  let titleChar = null;

  // ───────── 화면 전환 / DOM ─────────
  function show(id) { document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === id)); document.body.classList.toggle('playing', !id); }
  function showBanner(a, b, f, it) {
    const el = $('banner'); if (!el) return;
    $('bnA').textContent = a; $('bnB').textContent = b; $('bnF').textContent = f || '';
    const ic = $('bnIc'); const x = ic.getContext('2d'); x.setTransform(2, 0, 0, 2, 0, 0); x.clearRect(0, 0, 40, 40);
    if (it) A.icon(x, it.s, it.c, 20, 20, .95, 0); else A.icon(x, 'dna', '#a0ff70', 20, 20, .95, 0);
    el.classList.add('on'); if (G) G.banner = {t: 270};
  }
  function hideBanner() { const el = $('banner'); if (el) el.classList.remove('on'); }

  function startRun(cid) { auInit(); newRun(cid); state = 'play'; show(null); hideBanner(); }
  function pause() { if (state !== 'play') return; state = 'pause'; show('pause'); syncToggles(); }
  function resume() { state = 'play'; show(null); }
  function die() {
    state = 'over'; G.deadT = 1;
    SAVE.best = Math.max(SAVE.best, G.floor); save();
    setTimeout(() => showOver(false), 700);
  }
  function win() {
    state = 'over'; SAVE.wins++; SAVE.cleared = 7;
    if (!SAVE.bestTime || G.time < SAVE.bestTime) SAVE.bestTime = G.time;
    save(); showOver(true);
  }
  function showOver(won) {
    $('overTitle').innerHTML = won ? '<b class="win">여정 완주!</b><small>배양 접시를 탈출해 자연으로 돌아왔어요</small>' : `<b>세포가 분해되었어요</b><small>${G.floor}번째 서식지 · ${D.FLOORS[G.floor - 1].name}에서 멈췄어요</small>`;
    const rows = [['캐릭터', G.c.name], ['도달 서식지', `${G.floor} / 6`], ['처치한 적', G.kills], ['비운 방', G.roomsCleared], ['모은 아이템', G.items.length + '개'], ['걸린 시간', fmtTime(G.time)], ['씨앗 번호', G.seed]];
    $('overStats').innerHTML = rows.map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('');
    const box = $('overItems'); box.innerHTML = '';
    for (const id of G.items) { const it = ITEM[id]; box.appendChild(iconCanvas(it.s, it.c, it.name)); }
    const un = D.CHARS.filter(c => c.unlock && isUnlocked(c) && !SAVE['seen_' + c.id]);
    $('overUnlock').textContent = un.length ? `새 캐릭터 해금: ${un.map(c => c.name).join(', ')}!` : '';
    un.forEach(c => SAVE['seen_' + c.id] = 1); save();
    show('over');
  }
  function iconCanvas(s, col, title, size = 36) {
    const cvs = document.createElement('canvas'); cvs.width = size * 2; cvs.height = size * 2; cvs.style.width = cvs.style.height = size + 'px'; cvs.title = title || '';
    const x = cvs.getContext('2d'); x.setTransform(2, 0, 0, 2, 0, 0); A.icon(x, s, col, size / 2, size / 2, size / 40, 0); return cvs;
  }

  // 캐릭터 선택
  let selChar = 'para';
  function buildChars() {
    const grid = $('charGrid'); grid.innerHTML = '';
    for (const ch of D.CHARS) {
      const ok = isUnlocked(ch);
      const b = document.createElement('button'); b.type = 'button'; b.className = 'cc' + (ok ? '' : ' lock') + (ch.id === selChar ? ' sel' : '');
      const cvs = document.createElement('canvas'); cvs.width = 140; cvs.height = 140; const x = cvs.getContext('2d'); x.setTransform(2, 0, 0, 2, 0, 0);
      if (ok) A.player(x, ch.id, 35, 37, -Math.PI / 2, .3, false, 1.25); else { x.fillStyle = 'rgba(255,255,255,.15)'; A.circ(x, 35, 35, 22); x.fill(); x.fillStyle = 'rgba(255,255,255,.5)'; x.font = '900 26px sans-serif'; x.textAlign = 'center'; x.fillText('?', 35, 45); }
      b.appendChild(cvs);
      const n = document.createElement('b'); n.textContent = ok ? ch.name : '잠김'; b.appendChild(n);
      b.onclick = () => { if (!ok) { selChar = ch.id; buildChars(); return; } selChar = ch.id; buildChars(); };
      b.ondblclick = () => { if (ok) startRun(ch.id); };
      grid.appendChild(b);
    }
    const ch = D.CHARS.find(c => c.id === selChar), ok = isUnlocked(ch);
    const bar = (v, max) => `<i><u style="width:${Math.min(100, v / max * 100)}%"></u></i>`;
    $('charInfo').innerHTML = ok ? `<h4>${ch.name} <small>${ch.en}</small></h4>
      <div class="stats"><span>체력</span>${bar(ch.hp, 8)}<span>공격</span>${bar(ch.dmg, 5.5)}<span>연사</span>${bar(60 / ch.rate, 4.6)}<span>속도</span>${bar(ch.spd, 3.4)}<span>사거리</span>${bar(ch.range, 340)}</div>
      <p class="perk"><b>${ch.perk}</b> ${ch.perkDesc}</p><p class="fact">${ch.fact}</p>`
      : `<h4>잠긴 세포</h4><p class="perk">해금 조건: <b>${ch.unlock.text}</b></p><p class="fact">여정을 더 진행하면 새로운 미생물을 고를 수 있어요.</p>`;
    $('charGo').disabled = !ok;
    titleChar = null;
  }

  // 도감
  let codexTab = 'items';
  function buildCodex() {
    document.querySelectorAll('#codexTabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === codexTab));
    const list = $('codexList'); list.innerHTML = '';
    let entries = [];
    if (codexTab === 'items') entries = D.ITEMS.map(it => ({seen: SAVE.items[it.id], s: it.s, c: it.c, name: it.name, sub: it.desc, fact: it.fact}))
      .concat(D.ACTIVES.map(it => ({seen: SAVE.items['a_' + it.id], s: it.s, c: it.c, name: it.name + ' (액티브)', sub: it.desc, fact: it.fact})));
    else if (codexTab === 'foes') entries = Object.entries(D.ENEMIES).map(([id, e]) => ({seen: SAVE.foes[id], foe: e, name: e.name, sub: D.FLOORS[e.f - 1].name, fact: e.fact}));
    else if (codexTab === 'bosses') entries = D.BOSSES.map((b, i) => ({seen: SAVE.bosses[b.id], boss: b, name: b.name, sub: `${i + 1}. ${D.FLOORS[i].name} · ${b.title}`, fact: b.fact}));
    else entries = D.CHARS.map(ch => ({seen: isUnlocked(ch), pl: ch.id, name: ch.name, sub: ch.perk, fact: ch.fact}));
    let n = 0;
    for (const e of entries) {
      const row = document.createElement('div'); row.className = 'cx' + (e.seen ? '' : ' no');
      const cvs = document.createElement('canvas'); cvs.width = 96; cvs.height = 96; const x = cvs.getContext('2d'); x.setTransform(2, 0, 0, 2, 0, 0);
      if (e.seen) {
        n++;
        if (e.s) A.icon(x, e.s, e.c, 24, 24, 1, 0);
        else if (e.foe) { const z = Math.min(1, 17 / e.foe.r); x.translate(24, 24); x.scale(z, z); A.foe(x, {def: e.foe, x: 0, y: 0, r: e.foe.r, face: Math.PI / 2}, 0, false); }
        else if (e.boss) { const z = 17 / (e.boss.r * 1.2); x.translate(24, 26); x.scale(z, z); A.boss(x, {def: e.boss, x: 0, y: 0, r: e.boss.r, face: Math.PI / 2, phase: 1}, 0, false); }
        else if (e.pl) A.player(x, e.pl, 24, 24, -Math.PI / 2, 0, false, .9);
      } else { x.fillStyle = 'rgba(255,255,255,.12)'; A.circ(x, 24, 24, 15); x.fill(); x.fillStyle = 'rgba(255,255,255,.4)'; x.font = '900 16px sans-serif'; x.textAlign = 'center'; x.fillText('?', 24, 30); }
      row.appendChild(cvs);
      const tx = document.createElement('div');
      tx.innerHTML = e.seen ? `<b>${e.name}</b><em>${e.sub}</em><span>${e.fact}</span>` : `<b>???</b><em>아직 만나지 못했어요</em>`;
      row.appendChild(tx); list.appendChild(row);
    }
    $('codexNote').textContent = `발견 ${n} / ${entries.length}`;
  }

  function syncToggles() {
    const m = $('btnMusic'), s = $('btnSfx');
    if (m) m.textContent = '배경 음악: ' + (SAVE.music ? '켜짐' : '꺼짐');
    if (s) s.textContent = '효과음: ' + (SAVE.sfx ? '켜짐' : '꺼짐');
  }
  function toggleMusic() { SAVE.music = !SAVE.music; save(); syncToggles(); if (G) floatText(G.p.x, G.p.y - 30, '배경 음악 ' + (SAVE.music ? '켜짐' : '꺼짐'), '#fff'); }
  function titleRec() {
    const el = $('titleRec'); if (!el) return;
    el.textContent = SAVE.runs ? `최고 기록: ${SAVE.best}번째 서식지 · 완주 ${SAVE.wins}회${SAVE.bestTime ? ' · 최단 ' + fmtTime(SAVE.bestTime) : ''}` : '실험실 배양 접시에서 깨어난 작은 미생물의 귀향 여정';
  }

  let backTo = 'title';
  function bindUI() {
    const on = (id, fn) => { const el = $(id); if (el) el.addEventListener('click', () => { auInit(); fn(); }); };
    on('btnStart', () => { state = 'chars'; buildChars(); show('chars'); });
    on('charBack', () => { state = 'title'; titleRec(); show('title'); });
    on('charGo', () => { if (isUnlocked(D.CHARS.find(c => c.id === selChar))) startRun(selChar); });
    on('btnCodexT', () => { backTo = 'title'; buildCodex(); show('codex'); });
    on('btnCodexP', () => { backTo = 'pause'; buildCodex(); show('codex'); });
    on('codexClose', () => show(backTo));
    on('btnHelpT', () => { backTo = 'title'; show('help'); });
    on('btnHelpP', () => { backTo = 'pause'; show('help'); });
    on('helpBack', () => show(backTo));
    on('btnResume', resume);
    on('btnMusic', toggleMusic);
    on('btnSfx', () => { SAVE.sfx = !SAVE.sfx; save(); syncToggles(); });
    on('btnQuit', () => { state = 'title'; G = null; titleRec(); show('title'); });
    on('btnAgain', () => startRun(G ? G.c.id : selChar));
    on('btnOverTitle', () => { state = 'title'; G = null; titleRec(); show('title'); });
    document.querySelectorAll('#codexTabs button').forEach(b => b.addEventListener('click', () => { codexTab = b.dataset.tab; buildCodex(); }));
    syncToggles(); titleRec();
  }

  // ───────── 화면 크기 ─────────
  let SC = 1;
  function resize() {
    const box = $('box');
    const vw = innerWidth, vh = (window.visualViewport ? visualViewport.height : innerHeight);
    const s = Math.min(vw / W, vh / H);
    const w = Math.floor(W * s), h = Math.floor(H * s);
    box.style.width = w + 'px'; box.style.height = h + 'px'; box.style.left = ((vw - w) / 2) + 'px'; box.style.top = ((vh - h) / 2) + 'px';
    const dpr = Math.min(window.devicePixelRatio || 1, (window.BioDevice && BioDevice.maxDpr) || 2);
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    SC = cv.width / W;
    document.documentElement.style.setProperty('--s', (w / W).toFixed(4));
  }

  // ───────── 루프 ─────────
  let last = performance.now(), acc = 0;
  function loop(now) {
    acc += Math.min(100, now - last); last = now;
    while (acc >= 1000 / 60) { update(); acc -= 1000 / 60; }
    render();
    requestAnimationFrame(loop);
  }

  function boot() {
    VIG = vignette();
    resize(); addEventListener('resize', resize); if (window.visualViewport) visualViewport.addEventListener('resize', resize);
    setupTouch(); bindUI(); show('title');
    requestAnimationFrame(loop);
  }

  // 시험용 손잡이
  window.BO = {
    get G() { return G; }, get state() { return state; }, D, SAVE,
    startRun, newRun: (c, s) => { newRun(c, s); state = 'play'; show(null); }, update, render, giveItem, giveActive, enterRoom, spawnFoe, key,
    setFloor(n) { G.floor = n; genFloor(); },
    goBoss() { const b = Object.values(G.rooms).find(r => r.type === 'boss'); enterRoom(b, null); },
    killAll() { for (const f of G.foes.slice()) { if (f.boss) { f.hp = 1; dmgFoe(f, 5); } else killFoe(f); } },
    setState(s) { state = s; }, pause, resume, show, buildCodex, buildChars,
  };
  boot();
})();
