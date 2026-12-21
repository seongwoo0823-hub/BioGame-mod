/* BIOGENESIS — 엔진 기반: 수학·난수·입력(키보드/마우스/터치/게임패드 통합)·소리·픽셀 글꼴·객체 풀 */
window.BG = window.BG || {};
(() => {
  'use strict';
  const BG = window.BG;
  // 화면: 저해상도 픽셀 버퍼(480×270)를 정수 배율로 키워서 그린다
  BG.VW = 480; BG.VH = 270; BG.TILE = 16;
  BG.TAU = Math.PI * 2;
  BG.clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  BG.lerp = (a, b, t) => a + (b - a) * t;
  BG.dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
  BG.angDiff = (a, b) => ((b - a + Math.PI * 3) % BG.TAU) - Math.PI;
  BG.rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  BG.pick = (a, r = Math.random) => a[(r() * a.length) | 0];
  BG.shuffle = (a, r = Math.random) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  BG.weighted = (list, r = Math.random) => { let s = 0; for (const [, w] of list) s += w; let v = r() * s; for (const [k, w] of list) { v -= w; if (v <= 0) return k; } return list[list.length - 1][0]; };

  // ───────── 객체 풀 ─────────
  BG.Pool = class {
    constructor(make) { this.make = make; this.free = []; this.live = []; }
    get(init) { const o = this.free.pop() || this.make(); Object.assign(o, init); o.dead = false; this.live.push(o); return o; }
    sweep() { const L = this.live; let j = 0; for (let i = 0; i < L.length; i++) { const o = L[i]; if (o.dead) this.free.push(o); else L[j++] = o; } L.length = j; }
    clear() { for (const o of this.live) this.free.push(o); this.live.length = 0; }
  };

  // ───────── 입력: 모든 장치를 같은 '행동'으로 모음 ─────────
  const IN = BG.Input = {
    keys: {}, mx: 0, my: 0, aimX: 0, aimY: 0, mouseOn: false, mouseDown: false, mouseMoved: 0,
    move: {x: 0, y: 0}, touchMove: {x: 0, y: 0}, touchAttack: false, touchAim: null,
    pressed: {}, // 이번 틱에 눌린 행동(한 번만)
    usingTouch: false, usingPad: false, padPrev: [],
  };
  const KEYMAP = {KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
    Space: 'dash', ShiftLeft: 'dash', KeyQ: 'q', KeyE: 'e', KeyR: 'r', Escape: 'pause', KeyP: 'pause', KeyJ: 'attack', KeyF: 'interact', Enter: 'interact', Tab: 'map'};
  IN.press = a => { IN.pressed[a] = true; };
  IN.take = a => { const v = IN.pressed[a]; IN.pressed[a] = false; return !!v; };
  IN.clearPressed = () => { for (const k in IN.pressed) IN.pressed[k] = false; };
  addEventListener('keydown', e => {
    if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    BG.Audio.unlock();
    const a = KEYMAP[e.code]; if (!a) return;
    if (!IN.keys[a]) IN.press(a);
    IN.keys[a] = true; IN.usingTouch = false;
  });
  addEventListener('keyup', e => { const a = KEYMAP[e.code]; if (a) IN.keys[a] = false; });
  addEventListener('blur', () => { for (const k in IN.keys) IN.keys[k] = false; IN.mouseDown = false; BG.onBlur && BG.onBlur(); });
  IN.bindCanvas = (cv, toWorld) => {
    const upd = e => { const r = cv.getBoundingClientRect(); IN.mx = (e.clientX - r.left) / r.width * BG.VW; IN.my = (e.clientY - r.top) / r.height * BG.VH; IN.mouseOn = true; IN.mouseMoved = 90; };
    cv.addEventListener('mousemove', upd);
    cv.addEventListener('mousedown', e => { BG.Audio.unlock(); upd(e); if (e.button === 0) IN.mouseDown = true; IN.usingTouch = false; });
    addEventListener('mouseup', e => { if (e.button === 0) IN.mouseDown = false; });
    cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('mouseleave', () => { IN.mouseOn = false; });
  };
  // 터치: 왼쪽 가상 조이스틱 + 오른쪽 버튼들 (멀티터치)
  IN.bindTouch = () => {
    const zone = document.getElementById('tStick'); if (!zone) return;
    const base = zone.querySelector('.base'), knob = zone.querySelector('.knob');
    let id = null, ox = 0, oy = 0;
    const R = () => Math.max(38, Math.min(60, innerHeight * .11));
    zone.addEventListener('pointerdown', e => {
      BG.Audio.unlock(); if (id !== null) return; id = e.pointerId; zone.setPointerCapture(id); IN.usingTouch = true;
      const r = zone.getBoundingClientRect(); ox = e.clientX; oy = e.clientY;
      base.style.left = (ox - r.left) + 'px'; base.style.top = (oy - r.top) + 'px'; base.classList.add('on'); e.preventDefault();
    });
    zone.addEventListener('pointermove', e => {
      if (e.pointerId !== id) return; let dx = e.clientX - ox, dy = e.clientY - oy; const m = Math.hypot(dx, dy), rr = R();
      if (m > rr) { dx *= rr / m; dy *= rr / m; }
      knob.style.transform = `translate(${dx}px,${dy}px)`;
      const k = Math.hypot(dx, dy) / rr; IN.touchMove.x = k < .15 ? 0 : dx / rr; IN.touchMove.y = k < .15 ? 0 : dy / rr;
    });
    const end = e => { if (e.pointerId !== id) return; id = null; base.classList.remove('on'); knob.style.transform = ''; IN.touchMove.x = IN.touchMove.y = 0; };
    zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end);
    document.querySelectorAll('[data-act]').forEach(b => {
      const a = b.dataset.act;
      b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); BG.Audio.unlock(); IN.usingTouch = true; b.classList.add('down');
        if (a === 'attack') IN.touchAttack = true; else IN.press(a); });
      const up = () => { b.classList.remove('down'); if (a === 'attack') IN.touchAttack = false; };
      b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up);
    });
  };
  IN.poll = () => {
    let x = (IN.keys.right ? 1 : 0) - (IN.keys.left ? 1 : 0), y = (IN.keys.down ? 1 : 0) - (IN.keys.up ? 1 : 0);
    if (IN.touchMove.x || IN.touchMove.y) { x = IN.touchMove.x; y = IN.touchMove.y; }
    IN.padAim = null; IN.padAttack = false;
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const gp of pads) {
      if (!gp) continue; const dz = v => Math.abs(v) < .2 ? 0 : v;
      if (dz(gp.axes[0]) || dz(gp.axes[1])) { x = dz(gp.axes[0]); y = dz(gp.axes[1]); IN.usingPad = true; }
      if (Math.hypot(gp.axes[2] || 0, gp.axes[3] || 0) > .35) { IN.padAim = Math.atan2(gp.axes[3], gp.axes[2]); IN.padAttack = true; }
      const b = gp.buttons.map(v => v.pressed), P = IN.padPrev;
      const map = [[0, 'dash'], [2, 'q'], [3, 'e'], [1, 'r'], [9, 'pause'], [5, 'dash']];
      for (const [i, a] of map) if (b[i] && !P[i]) IN.press(a);
      if (b[7] || b[6]) IN.padAttack = true;
      IN.padPrev = b; break;
    }
    const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; }
    IN.move.x = x; IN.move.y = y;
    if (IN.mouseMoved > 0) IN.mouseMoved--;
  };

  // ───────── 소리: Web Audio로 만든 고유 효과음과 챕터 음악 ─────────
  const AU = BG.Audio = {ctx: null, sfxGain: null, musGain: null, vol: {music: .6, sfx: .8}, last: {}, track: null, step: 0, next: 0, timer: null};
  AU.unlock = () => {
    if (AU.ctx) { if (AU.ctx.state === 'suspended') AU.ctx.resume(); return; }
    try {
      const C = window.AudioContext || window.webkitAudioContext; AU.ctx = new C();
      const m = AU.ctx.createGain(); m.gain.value = .55; m.connect(AU.ctx.destination);
      AU.sfxGain = AU.ctx.createGain(); AU.sfxGain.connect(m); AU.musGain = AU.ctx.createGain(); AU.musGain.connect(m);
      AU.applyVol();
      const len = AU.ctx.sampleRate * .8; AU.nbuf = AU.ctx.createBuffer(1, len, AU.ctx.sampleRate); const d = AU.nbuf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      AU.timer = setInterval(AU.tick, 60);
    } catch (e) { AU.ctx = null; }
  };
  AU.applyVol = () => { if (!AU.ctx) return; AU.sfxGain.gain.value = AU.vol.sfx; AU.musGain.gain.value = AU.vol.music * .32; };
  const osc = (f, t, dur, type, vol, slide, dest, attack = .005) => {
    const a = AU.ctx, o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + .05);
  };
  const nz = (t, dur, vol, f, dest, type = 'bandpass', q = 1) => {
    const a = AU.ctx, s = a.createBufferSource(); s.buffer = AU.nbuf; const fl = a.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
    const g = a.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(fl); fl.connect(g); g.connect(dest); s.start(t); s.stop(t + dur + .05);
  };
  AU.SFX = {
    shot: (t, d) => { osc(880 + Math.random() * 120, t, .08, 'square', .05, .45, d); osc(440, t, .06, 'triangle', .05, .7, d); },
    hit: (t, d) => { nz(t, .05, .12, 2400, d); osc(180, t, .06, 'square', .05, .6, d); },
    crit: (t, d) => { nz(t, .08, .18, 3200, d); osc(1200, t, .12, 'square', .07, .4, d); },
    kill: (t, d) => { nz(t, .16, .16, 900, d); osc(320, t, .18, 'sawtooth', .06, .25, d); },
    hurt: (t, d) => { osc(220, t, .3, 'sawtooth', .16, .3, d); nz(t, .2, .14, 500, d); },
    dash: (t, d) => { nz(t, .18, .1, 1800, d, 'highpass'); osc(300, t, .15, 'sine', .06, 2.2, d); },
    xp: (t, d) => osc(1400 + Math.random() * 400, t, .05, 'sine', .04, 1.3, d),
    level: (t, d) => [523, 659, 784, 1046, 1318].forEach((f, i) => osc(f, t + i * .07, .25, 'triangle', .1, 0, d)),
    pick: (t, d) => { osc(660, t, .08, 'square', .06, 0, d); osc(990, t + .07, .12, 'square', .06, 0, d); },
    skillQ: (t, d) => { osc(140, t, .4, 'sine', .2, .5, d); nz(t, .3, .12, 400, d); },
    skillE: (t, d) => { osc(500, t, .25, 'triangle', .1, .3, d); nz(t + .05, .3, .12, 700, d); },
    skillR: (t, d) => [262, 330, 392, 523, 659].forEach((f, i) => osc(f, t + i * .04, .5, 'sawtooth', .05, 1.01, d)),
    beam: (t, d) => { osc(110, t, .9, 'sawtooth', .07, 1.5, d); nz(t, .9, .06, 2200, d); },
    boom: (t, d) => { nz(t, .5, .35, 200, d, 'lowpass'); osc(70, t, .45, 'sine', .3, .4, d); },
    enemyShot: (t, d) => osc(300, t, .08, 'triangle', .04, .7, d),
    charge: (t, d) => osc(200, t, .35, 'square', .04, 2.5, d),
    bossIn: (t, d) => { osc(55, t, 1.6, 'sawtooth', .18, .8, d); nz(t, 1.4, .1, 160, d, 'lowpass'); osc(82, t + .3, 1.2, 'square', .06, .9, d); },
    bossHit: (t, d) => { nz(t, .4, .25, 300, d, 'lowpass'); osc(90, t, .4, 'square', .1, .5, d); },
    clear: (t, d) => [392, 523, 659, 784, 1046].forEach((f, i) => osc(f, t + i * .11, .5, 'triangle', .12, 0, d)),
    over: (t, d) => [392, 330, 262, 196].forEach((f, i) => osc(f, t + i * .22, .5, 'triangle', .12, 0, d)),
    ui: (t, d) => osc(760, t, .05, 'square', .04, 1.2, d),
    portal: (t, d) => { osc(300, t, .6, 'sine', .1, 3, d); nz(t, .6, .06, 1200, d); },
    synergy: (t, d) => [523, 784, 659, 1046, 1568].forEach((f, i) => osc(f, t + i * .06, .4, 'sine', .1, 0, d)),
    deny: (t, d) => osc(130, t, .15, 'square', .07, 0, d),
    shield: (t, d) => osc(1000, t, .2, 'sine', .08, .5, d),
  };
  AU.play = (n) => {
    if (!AU.ctx || !AU.SFX[n]) return; const now = performance.now();
    if (AU.last[n] && now - AU.last[n] < 40) return; AU.last[n] = now;
    try { AU.SFX[n](AU.ctx.currentTime, AU.sfxGain); } catch (e) {}
  };
  // 음악: 단계별 패턴(챕터·보스마다 다름)
  AU.TRACKS = {
    title: {bpm: 76, root: 110, scale: [0, 3, 7, 10, 12, 15], prog: [0, -4, -2, -5], arp: [0, 2, 1, 3, 4, 3, 2, 1], pad: true},
    ch1: {bpm: 92, root: 98, scale: [0, 2, 3, 7, 10, 12], prog: [0, 0, -4, -2], arp: [0, 3, 1, 4, 2, 3, 5, 3], pad: true, perc: 1},
    boss: {bpm: 140, root: 82, scale: [0, 1, 3, 6, 7, 10], prog: [0, 1, 0, -2], arp: [0, 2, 0, 3, 0, 4, 5, 3], perc: 2},
    calm: {bpm: 70, root: 131, scale: [0, 4, 7, 11, 12, 14], prog: [0, 5, 3, 4], arp: [0, 2, 4, 2, 1, 3, 5, 3], pad: true},
  };
  AU.music = (name) => { if (AU.track === name) return; AU.track = name; AU.step = 0; if (AU.ctx) AU.next = AU.ctx.currentTime + .15; };
  AU.tick = () => {
    const a = AU.ctx; if (!a || !AU.track || BG.paused) { if (a) AU.next = a.currentTime + .1; return; }
    const T = AU.TRACKS[AU.track], dt = 60 / T.bpm / 2;
    if (AU.next < a.currentTime) AU.next = a.currentTime + .05;
    while (AU.next < a.currentTime + .25) {
      const s = AU.step++, t = AU.next, bar = (s >> 4) % 4, root = T.root * Math.pow(2, T.prog[bar] / 12), d = AU.musGain;
      if (s % 4 === 0) osc(root, t, dt * 3.5, 'triangle', .5, 0, d, .01);
      if (T.pad && s % 16 === 0) { for (const k of [0, 7, 12]) osc(root * 2 * Math.pow(2, k / 12), t, dt * 15, 'sine', .08, 0, d, .4); }
      const n = T.scale[T.arp[s % 8] % T.scale.length];
      if (s % 2 === 1 || T.perc === 2) osc(root * 4 * Math.pow(2, n / 12), t, dt * 1.6, T.perc === 2 ? 'square' : 'sine', T.perc === 2 ? .05 : .09, 0, d);
      if (T.perc) { if (s % 8 === 4) nz(t, .09, .2, 2600, d); if (s % 4 === 0 && T.perc === 2) nz(t, .12, .35, 120, d, 'lowpass'); if (s % 2 === 0) nz(t, .03, .06, 7000, d, 'highpass'); }
      AU.next += dt;
    }
  };

  // ───────── 픽셀 글꼴 (숫자·기호, 3×5) ─────────
  const GLYPH = {
    '0': '111101101101111', '1': '010110010010111', '2': '111001111100111', '3': '111001111001111', '4': '101101111001001',
    '5': '111100111001111', '6': '111100111101111', '7': '111001010010010', '8': '111101111101111', '9': '111101111001111',
    '+': '000010111010000', '-': '000000111000000', 'x': '000101010101000', '/': '001001010100100', '!': '010010010000010',
    'L': '100100100100111', 'V': '101101101101010', '%': '101001010100101', ':': '000010000010000', '.': '000000000000010',
    'Q': '111101101111001', 'E': '111100111100111', 'R': '110101110101101', 'S': '111100111001111', 'P': '111101111100100',
    'A': '111101111101101', 'C': '111100100100111', 'T': '111010010010010', 'M': '101111111101101', 'X': '101101010101101', 'H': '101101111101101', 'D': '110101101101110', ' ': '000000000000000',
  };
  BG.pixText = (c, str, x, y, col, scale = 1, shadow = '#0b0714') => {
    str = String(str).toUpperCase(); const w = 4 * scale;
    const draw = (ox, oy, cc) => {
      c.fillStyle = cc;
      for (let i = 0; i < str.length; i++) { const g = GLYPH[str[i]]; if (!g) continue;
        for (let k = 0; k < 15; k++) if (g[k] === '1') c.fillRect(ox + i * w + (k % 3) * scale, oy + ((k / 3) | 0) * scale, scale, scale); }
    };
    if (shadow) draw(Math.round(x) + scale, Math.round(y) + scale, shadow);
    draw(Math.round(x), Math.round(y), col);
    return str.length * w;
  };
  BG.pixTextW = (str, scale = 1) => String(str).length * 4 * scale;
})();
