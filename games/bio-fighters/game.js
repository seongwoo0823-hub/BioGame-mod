/* 바이오 파이터즈 — 대전 격투 시험장
   캔버스 논리 크기 960×540, 게임 논리는 1초 60틱. 스프라이트 원본은 초당 12프레임(=5틱)으로 그려져 있다. */
(function () {
'use strict';
const W = 960, H = 540, GROUND = 474, STAGE_W = 1560, S = 1.0;
const A = window.BF_ATLAS, SUBS = window.BF_SUBS;
const $ = (s) => document.querySelector(s);
const rnd = Math.random, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const F = (k, f) => 4 + (k - 1) * 12 + (f - 1);          // 시트 k(1~8)의 f번째(1~12) 프레임 → 전체 번호
const FR = (k, a, b) => { const r = []; for (let f = a; f <= b; f++) r.push(F(k, f)); return r; };

/* ───────── 캐릭터 정의 ───────── */
const CH = {
  cv: {
    key: 'cv', name: '코로나 바이러스', en: 'CORONAVIRUS', col: '#ff4d6d', col2: '#ffb3c1', hp: 1000,
    hw: 56, walk: 2.5, back: 2.1, run: 6.6, jv: 15.2, jx: 3.6, dmg: 1.12, weight: 1.15,
    spName: '스파이크 배러지', hyName: '사이토카인 스톰', ovName: '중단 내려찍기', thName: '초크 슬램',
    special: 'proj', hyper: 'vortex', blurb: '느리지만 한 방이 무거운 병원체. 가시 탄막으로 멀리서 압박해요.'
  },
  nk: {
    key: 'nk', name: 'NK 세포', en: 'NATURAL KILLER', col: '#5ee0ff', col2: '#c9f6ff', hp: 1000,
    hw: 46, walk: 3.1, back: 2.6, run: 7.8, jv: 15.8, jx: 4.0, dmg: 1.0, weight: 1.0,
    spName: '퍼포린 토네이도', hyName: '퍼포린 노바', ovName: '중단 내려베기', thName: '슬램',
    special: 'tornado', hyper: 'beam', blurb: '빠른 면역 세포. 돌진 연타와 긴 빔으로 몰아붙여요.'
  }
};

/* ───────── 기술 표 ─────────
   fr: 프레임, d: 각 프레임 틱, act: 판정이 나오는 프레임 번호(0부터), box: [앞x0, 앞x1, 높이0, 높이1] */
const MV = {
  A:  { ko: '약 펀치', fr: FR(4, 1, 4), d: [3, 3, 3, 6], act: [1, 2], box: [30, 168, 118, 176], dmg: 30, lv: 'high', hs: 15, bs: 11, push: 5, cancel: 1, chain: 1 },
  C:  { ko: '강 펀치', fr: FR(4, 5, 8), d: [5, 4, 5, 10], act: [1, 2], box: [30, 196, 112, 178], dmg: 72, lv: 'high', hs: 20, bs: 15, push: 7, cancel: 1, heavy: 1 },
  dC: { ko: '강 어퍼컷 (대공)', fr: FR(4, 9, 12), d: [4, 5, 6, 12], act: [1, 2], box: [10, 120, 40, 270], dmg: 82, lv: 'mid', hs: 22, bs: 15, push: 4, cancel: 1, heavy: 1, launch: [3, 13], aa: 1 },
  B:  { ko: '약 킥', fr: FR(5, 1, 4), d: [3, 3, 4, 6], act: [1, 2], box: [30, 172, 70, 140], dmg: 34, lv: 'mid', hs: 15, bs: 11, push: 5, cancel: 1, chain: 1 },
  D:  { ko: '강 킥', fr: FR(5, 5, 8), d: [5, 4, 6, 11], act: [1, 2], box: [30, 210, 95, 185], dmg: 76, lv: 'high', hs: 20, bs: 15, push: 8, cancel: 1, heavy: 1 },
  dD: { ko: '하단 털기', fr: FR(5, 9, 12), d: [5, 4, 5, 14], act: [1, 2], box: [30, 218, 0, 48], dmg: 66, lv: 'low', hs: 20, bs: 15, push: 6, cancel: 1, heavy: 1, launch: [2.5, 6], sweep: 1 },
  fB: { ko: '특수기 (중단)', fr: FR(8, 1, 4), d: [8, 5, 5, 10], act: [1, 2], box: [30, 188, 60, 200], dmg: 62, lv: 'over', hs: 20, bs: 13, push: 6, cancel: 1, heavy: 1 },
  jA: { ko: '점프 공격 (역가드)', fr: FR(7, 5, 8), d: [3, 4, 30, 30], act: [1, 2], box: [-30, 150, -10, 120], dmg: 58, lv: 'over', hs: 18, bs: 12, push: 4, air: 1 },
  grab: { ko: '잡기', fr: FR(6, 1, 4), d: [3, 4, 6, 10], act: [], dmg: 0, lv: 'throw' },
  thF: { ko: '앞잡기', fr: FR(6, 5, 8), d: [6, 6, 8, 12], act: [], dmg: 110, lv: 'throw' },
  thB: { ko: '뒤잡기', fr: FR(6, 9, 12), d: [6, 6, 8, 12], act: [], dmg: 110, lv: 'throw' },
  sp: { ko: '필살기', fr: FR(8, 5, 8), d: [7, 6, 9, 13], act: [], dmg: 80, lv: 'mid', hs: 22, bs: 16, push: 7, special: 1 },
  hy: { ko: '초필살기', fr: FR(8, 9, 12), d: [12, 10, 34, 16], act: [], dmg: 0, lv: 'mid', hyper: 1 },
  roll: { ko: '긴급 회피', fr: FR(2, 5, 8), d: [5, 6, 6, 6], act: [], inv: [0, 17] },
  bstep: { ko: '백 스텝', fr: FR(2, 9, 12), d: [4, 5, 5, 5], act: [], inv: [0, 9] },
  gc: { ko: '가드 캔슬 날려 보내기', fr: FR(3, 9, 12), d: [4, 4, 6, 10], act: [1, 2], box: [10, 170, 20, 210], dmg: 20, lv: 'mid', hs: 20, bs: 14, push: 10, launch: [4, 9], inv: [0, 9], nokill: 1 },
  max: { ko: 'MAX 발동', fr: FR(3, 9, 12), d: [5, 6, 10, 8], act: [], inv: [0, 18] }
};
for (const k in MV) { const m = MV[k]; m.id = k; m.total = m.d.reduce((a, b) => a + b, 0); m.st = []; let t = 0; for (const x of m.d) { m.st.push(t); t += x; } }
// 캐릭터별 필살기 세부
const SPEC = {
  cv: { sp: { d: [7, 6, 9, 14], shoot: 2 }, hy: { d: [12, 10, 36, 16] } },
  nk: { sp: { d: [6, 9, 9, 12], act: [1, 2], box: [0, 150, 20, 200], hits: 4, every: 4, dmg: 24, move: 7.5 }, hy: { d: [12, 8, 36, 16] } }
};
const ANIM = {
  idle: { fr: [0, 1, 2, 3], d: 8, loop: 1 },
  walk: { fr: FR(1, 1, 12), d: 5, loop: 1 },
  run: { fr: [F(2, 2), F(2, 3)], d: 5, loop: 1 },
  runStart: { fr: [F(2, 1)], d: 4 },
  guard: [F(3, 2)], guardHit: [F(3, 3)],
  crouch: [F(3, 6)], crouchIn: [F(3, 5)], cguard: [F(3, 7)], cguardHit: [F(3, 8)],
  jumpSq: [F(7, 1)], rise: [F(7, 2), F(7, 3)], apex: [F(7, 4)], fall: [F(7, 9), F(7, 10)], land: [F(7, 11), F(7, 12)],
  hurt: F(3, 1), tumble: F(2, 6), wake: [F(2, 7), F(2, 8)], win: [F(3, 10), F(3, 11)]
};

/* ───────── 이미지 불러오기 ───────── */
const IMG = { cv: [], nk: [] }, ALT = { cv: [], nk: [] };
function loadImages(base, done, prog) {
  const list = []; for (const c of ['cv', 'nk']) A[c].pages.forEach((p, i) => list.push([c, i, p[0]]));
  let n = 0;
  list.forEach(([c, i, fn]) => {
    const im = new Image(); im.decoding = 'async';
    im.onload = () => { IMG[c][i] = im; n++; prog(n / list.length); if (n === list.length) done(); };
    im.onerror = () => { prog(-1, fn); };
    im.src = base + fn;
  });
}
// 같은 캐릭터끼리 붙을 때 2P 색 바꾸기 (빨강↔파랑 채널 교환)
function makeAlt(c) {
  if (ALT[c].length) return;
  IMG[c].forEach((im, i) => {
    const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height;
    const x = cv.getContext('2d'); x.drawImage(im, 0, 0);
    try {
      const d = x.getImageData(0, 0, cv.width, cv.height), p = d.data;
      for (let j = 0; j < p.length; j += 4) { const r = p[j], g = p[j + 1], b = p[j + 2]; if (c === 'cv') { p[j] = g; p[j + 1] = b * .9; p[j + 2] = r; } else { p[j] = b; p[j + 1] = g * .82; p[j + 2] = r * .7; } }
      x.putImageData(d, 0, 0);
    } catch (e) { /* 로컬 파일로 열면 픽셀을 못 읽음 → 원본 색 그대로 */ }
    ALT[c][i] = cv;
  });
}

/* ───────── 소리 (웹오디오 합성) ───────── */
const SND = { ctx: null, on: true, vol: .5 };
function actx() { if (!SND.ctx) { try { SND.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { SND.on = false; } } if (SND.ctx && SND.ctx.state === 'suspended') SND.ctx.resume(); return SND.ctx; }
function tone(f0, f1, dur, type, vol, delay) {
  if (!SND.on) return; const c = actx(); if (!c) return; const t = c.currentTime + (delay || 0);
  const o = c.createOscillator(), g = c.createGain(); o.type = type || 'square';
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime((vol || .3) * SND.vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + .02);
}
let NOISE = null;
function noise(dur, vol, hp, delay) {
  if (!SND.on) return; const c = actx(); if (!c) return; const t = c.currentTime + (delay || 0);
  if (!NOISE) { NOISE = c.createBuffer(1, c.sampleRate * .6, c.sampleRate); const d = NOISE.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1; }
  const s = c.createBufferSource(); s.buffer = NOISE; const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp || 800;
  const g = c.createGain(); g.gain.setValueAtTime((vol || .3) * SND.vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  s.connect(f).connect(g).connect(c.destination); s.start(t); s.stop(t + dur + .02);
}
const sfx = {
  whiff: () => noise(.08, .12, 2500),
  hitL: () => { noise(.08, .35, 900); tone(220, 90, .08, 'square', .18); },
  hitH: () => { noise(.16, .5, 500); tone(160, 45, .18, 'sawtooth', .28); },
  block: () => { tone(1400, 900, .05, 'square', .12); noise(.05, .15, 3000); },
  jump: () => tone(300, 520, .1, 'triangle', .12),
  land: () => noise(.06, .12, 400),
  throw: () => { tone(120, 50, .25, 'sawtooth', .3); noise(.25, .3, 300); },
  special: () => { tone(500, 1200, .18, 'sawtooth', .16); noise(.2, .18, 1500); },
  shot: () => { tone(900, 300, .14, 'square', .14); },
  flash: () => { tone(200, 1600, .5, 'sawtooth', .22); tone(300, 2400, .5, 'square', .1, .05); },
  max: () => { tone(150, 900, .4, 'sawtooth', .25); noise(.4, .2, 600); },
  ko: () => { tone(400, 60, 1.1, 'sawtooth', .35); noise(.8, .3, 200); },
  round: () => { tone(660, 660, .12, 'square', .18); tone(880, 880, .2, 'square', .18, .14); },
  go: () => { tone(523, 523, .1, 'square', .2); tone(784, 784, .1, 'square', .2, .1); tone(1046, 1046, .3, 'square', .2, .2); },
  sel: () => tone(700, 1000, .06, 'square', .12), ok: () => { tone(600, 600, .07, 'square', .15); tone(900, 900, .12, 'square', .15, .07); }
};

/* ───────── 입력 ───────── */
const KEYMAP = {
  p1: { u: ['KeyW'], d: ['KeyS'], l: ['KeyA'], r: ['KeyD'], A: ['KeyJ'], B: ['KeyK'], C: ['KeyU'], D: ['KeyI'], ev: ['KeyH'], sp: ['KeyL'], hy: ['KeyO'] },
  p2: { u: ['ArrowUp'], d: ['ArrowDown'], l: ['ArrowLeft'], r: ['ArrowRight'], A: ['Numpad1', 'Comma'], B: ['Numpad2', 'Period'], C: ['Numpad4', 'Semicolon'], D: ['Numpad5', 'Slash'], ev: ['Numpad3', 'Quote'], sp: ['Numpad6', 'BracketRight'], hy: ['Numpad9', 'BracketLeft'] }
};
const keys = {}, keyHit = {}, touchHit = {};
addEventListener('keydown', (e) => {
  if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
  if (!keys[e.code]) keyHit[e.code] = true; keys[e.code] = true;
  if (game && game.running && /^(Arrow|Space)/.test(e.code)) e.preventDefault();
  if (e.code === 'Escape' || e.code === 'KeyP') { if (game && game.running) togglePause(); }
  if (e.code === 'F2' || e.code === 'KeyR' && e.shiftKey) { if (game && game.mode === 'train') resetPositions(); }
});
addEventListener('keyup', (e) => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
const touch = { u: 0, d: 0, l: 0, r: 0, A: 0, B: 0, C: 0, D: 0, ev: 0, sp: 0, hy: 0 };
function readPad(i) {
  const o = {}; const pads = navigator.getGamepads ? navigator.getGamepads() : []; const p = pads && pads[i]; if (!p) return o;
  const b = (n) => p.buttons[n] && p.buttons[n].pressed; const ax = p.axes || [];
  o.l = b(14) || ax[0] < -.45; o.r = b(15) || ax[0] > .45; o.u = b(12) || ax[1] < -.5; o.d = b(13) || ax[1] > .5;
  o.A = b(2); o.B = b(0); o.C = b(3); o.D = b(1); o.ev = b(4); o.sp = b(5); o.hy = b(7) || b(6);
  return o;
}
function readInput(side) {
  const m = KEYMAP[side], o = {};
  for (const k in m) o[k] = m[k].some((c) => keys[c] || keyHit[c]);
  for (const k in m) for (const c of m[k]) keyHit[c] = false;
  const pd = readPad(side === 'p1' ? 0 : 1); for (const k in pd) o[k] = o[k] || pd[k];
  if (side === 'p1') for (const k in touch) { o[k] = o[k] || !!touch[k] || !!touchHit[k]; touchHit[k] = false; }
  return o;
}
const BTN = ['A', 'B', 'C', 'D', 'ev', 'sp', 'hy'];

/* ───────── 화면 ───────── */
const cvs = $('#game'), ctx = cvs.getContext('2d');
let DPR = 1, view = { s: 1, ox: 0, oy: 0 };
function resize() {
  const vw = innerWidth, vh = innerHeight; DPR = Math.min(2, devicePixelRatio || 1);
  const s = Math.min(vw / W, vh / H); view.s = s;
  const cw = Math.round(W * s), ch = Math.round(H * s);
  cvs.style.width = cw + 'px'; cvs.style.height = ch + 'px';
  cvs.width = Math.round(cw * DPR); cvs.height = Math.round(ch * DPR);
  const rs = document.documentElement.style; rs.setProperty('--cs', s.toFixed(4)); rs.setProperty('--ctop', ((vh - ch) / 2).toFixed(1) + 'px');
  document.body.classList.toggle('portrait', vh > vw * 1.05);
  const vc = $('#viewCanvas'); if (vc) { const r = vc.getBoundingClientRect(); vc.width = Math.round(r.width * DPR); vc.height = Math.round(r.height * DPR); }
}
addEventListener('resize', resize);

/* ───────── 스프라이트 그리기 ───────── */
const tmp = document.createElement('canvas'); tmp.width = tmp.height = 400; const tctx = tmp.getContext('2d');
function frameImg(c, alt, page) { return (alt && ALT[c][page]) || IMG[c][page]; }
function drawFrame(g, c, idx, x, y, face, o) {
  o = o || {}; const fr = A[c].f[idx]; if (!fr) return; const im = frameImg(c, o.alt, fr[0]); if (!im) return;
  const sc = (o.scale || 1) * S;
  g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot * face); g.scale(face * sc, sc);
  if (o.alpha != null) g.globalAlpha = o.alpha;
  if (o.comp) g.globalCompositeOperation = o.comp;
  if (o.tint) {
    tctx.clearRect(0, 0, 400, 400); tctx.globalCompositeOperation = 'source-over';
    tctx.drawImage(im, fr[1], fr[2], fr[3], fr[4], 0, 0, fr[3], fr[4]);
    tctx.globalCompositeOperation = 'source-atop'; tctx.fillStyle = o.tint; tctx.globalAlpha = o.tintA || .8; tctx.fillRect(0, 0, fr[3], fr[4]); tctx.globalAlpha = 1;
    g.drawImage(tmp, 0, 0, fr[3], fr[4], fr[5] - 192, fr[6] - 370, fr[3], fr[4]);
  } else g.drawImage(im, fr[1], fr[2], fr[3], fr[4], fr[5] - 192, fr[6] - 370, fr[3], fr[4]);
  g.restore();
}

/* ───────── 파이터 ───────── */
function Fighter(side, c, alt) {
  const ch = CH[c];
  return {
    side, c, ch, alt, x: side === 'p1' ? STAGE_W / 2 - 170 : STAGE_W / 2 + 170, y: 0, vx: 0, vy: 0, face: side === 'p1' ? 1 : -1,
    hp: ch.hp, hpShow: ch.hp, power: 0, maxT: 0, st: 'idle', t: 0, mv: null, mt: 0, hitDone: 0, hitCount: 0, nextHit: 0,
    stun: 0, slide: 0, freeze: 0, flash: 0, juggle: 0, inv: 0, hist: [], buf: {}, prev: {}, inp: {}, tapF: -99, tapB: -99, lastDir: 5,
    airAtk: 0, combo: 0, comboDmg: 0, wins: 0, cancelOk: 0, crouching: 0, guardPose: 0, afterimg: [], grabbed: null, holder: null,
    shake: 0, label: '', dummy: null, ai: null, cpu: false
  };
}
let game = null;
const fx = [];       // 이펙트
const shots = [];    // 발사체
const floatTxt = [];

function opp(f) { return f === game.p1 ? game.p2 : game.p1; }
function dirOf(f, i) {
  const h = (f.face > 0 ? i.r : i.l) ? 1 : (f.face > 0 ? i.l : i.r) ? -1 : 0;
  const v = i.u ? 1 : i.d ? -1 : 0; return 5 + h + v * 3;
}
function motion(hist, seq, win) { let k = seq.length - 1; for (let i = hist.length - 1; i >= Math.max(0, hist.length - win) && k >= 0; i--) if (hist[i] === seq[k]) k--; return k < 0; }
const isQCF = (h) => motion(h, [2, 3, 6], 18) || motion(h, [2, 6], 12);
const isQCFx2 = (h) => motion(h, [2, 3, 6, 2, 3, 6], 40) || motion(h, [2, 6, 2, 6], 32);

function setState(f, st) { f.st = st; f.t = 0; }
function startMove(f, id) {
  const base = MV[id]; let m = base; const sp = SPEC[f.c][id];
  if (sp) { m = Object.assign({}, base, sp); m.total = m.d.reduce((a, b) => a + b, 0); m.st = []; let t = 0; for (const x of m.d) { m.st.push(t); t += x; } }
  f.mv = m; f.mt = 0; f.hitDone = 0; f.hitCount = 0; f.nextHit = 0; f.cancelOk = 0; f.st = 'move'; f.t = 0; f.shot = 0;
  f.label = labelOf(f, id); game.lastMove[f.side] = f.label;
  if (!m.air) f.vx = 0;
  if (id === 'roll') { f.vx = 0; sfx.whiff(); }
  if (id === 'bstep') { f.vx = -5.2 * f.face; f.vy = 4; f.y = .1; }
  if (m.hyper) startHyper(f);
  else if (m.special) { sfx.special(); gain(f, 4); }
  else if (id === 'max') { f.power -= 100; f.maxT = 600; sfx.max(); addFx('ring', f.x, 110, { col: f.ch.col, life: 30, r: 40 }); }
  else if (id === 'gc') { f.power -= 100; sfx.max(); }
  else if (m.box) sfx.whiff();
}
function labelOf(f, id) { const c = f.ch; if (id === 'sp') return c.spName; if (id === 'hy') return c.hyName; if (id === 'fB') return c.ovName; if (id === 'thF') return '앞잡기 ' + c.thName; return MV[id].ko; }
function moveFrame(f) { const m = f.mv; let i = 0; while (i < m.d.length - 1 && f.mt >= m.st[i + 1]) i++; return i; }
function gain(f, v) { if (game.opt.infPower && game.mode === 'train') { f.power = 300; return; } f.power = clamp(f.power + v, 0, 300); }

function startHyper(f) {
  f.power -= 100; gain(f, 0);
  game.superT = 34; game.superBy = f; sfx.flash();
  addFx('superflash', f.x, 120, { life: 34, col: f.ch.col });
}

/* 행동 가능? */
function actionable(f) {
  return f.st === 'idle' || f.st === 'walk' || f.st === 'crouch' || f.st === 'run' || f.st === 'guardIdle' || (f.st === 'land' && f.t > 3);
}
function pressed(f, b) { return f.buf[b] > 0; }
function consume(f, ...bs) { for (const b of bs) f.buf[b] = 0; }

function tryActions(f, o, d, inCancel) {
  const dist = Math.abs(o.x - f.x), down = d <= 3, fwd = d === 6 || d === 3 || d === 9, back = d === 4 || d === 1 || d === 7;
  const anyP = pressed(f, 'A') || pressed(f, 'C');
  // 초필살기
  if (f.power >= 100 || (game.mode === 'train' && game.opt.infPower)) {
    if (pressed(f, 'hy') || (anyP && isQCFx2(f.hist)) || (pressed(f, 'A') && pressed(f, 'C') && isQCF(f.hist))) { consume(f, 'hy', 'A', 'C'); if (game.mode === 'train' && game.opt.infPower) f.power = 300; startMove(f, 'hy'); return true; }
  }
  // 필살기
  if (pressed(f, 'sp') || (anyP && isQCF(f.hist))) { const heavy = pressed(f, 'C'); consume(f, 'sp', 'A', 'C'); startMove(f, 'sp'); f.spHeavy = heavy; return true; }
  if (inCancel) {
    if (f.mv && f.mv.chain && (pressed(f, 'A') || pressed(f, 'B'))) { const id = pressed(f, 'A') ? 'A' : 'B'; consume(f, 'A', 'B'); startMove(f, id); return true; }
    return false;
  }
  // 회피 (A+B 또는 회피 버튼)
  if (pressed(f, 'ev') || (pressed(f, 'A') && pressed(f, 'B'))) { consume(f, 'ev', 'A', 'B'); startMove(f, 'roll'); f.rollDir = back ? -1 : 1; return true; }
  // C+D: 가드 중이면 가드 캔슬, 아니면 MAX 발동
  if (pressed(f, 'C') && pressed(f, 'D')) {
    if (f.power >= 100 || (game.mode === 'train' && game.opt.infPower)) { consume(f, 'C', 'D'); if (game.mode === 'train' && game.opt.infPower) f.power = 400; startMove(f, 'max'); return true; }
  }
  // 잡기
  if ((pressed(f, 'C') || pressed(f, 'D')) && (fwd || back) && !down && dist < a_thr(f, o) && throwable(o)) { consume(f, 'C', 'D'); startMove(f, 'grab'); f.grabBack = back; return true; }
  if (pressed(f, 'B') && fwd && !down) { consume(f, 'B'); startMove(f, 'fB'); return true; }
  if (pressed(f, 'C')) { consume(f, 'C'); startMove(f, down ? 'dC' : 'C'); return true; }
  if (pressed(f, 'D')) { consume(f, 'D'); startMove(f, down ? 'dD' : 'D'); return true; }
  if (pressed(f, 'A')) { consume(f, 'A'); startMove(f, 'A'); return true; }
  if (pressed(f, 'B')) { consume(f, 'B'); startMove(f, 'B'); return true; }
  return false;
}
function a_thr(f, o) { return f.ch.hw + o.ch.hw + 26; }
function throwable(o) { return o.y <= 0 && (o.st === 'idle' || o.st === 'walk' || o.st === 'crouch' || o.st === 'guardIdle' || o.st === 'run' || (o.st === 'move' && o.mv && !o.mv.inv && moveFrame(o) === 0) || o.st === 'land') && o.inv <= 0; }

function updateFighter(f, dt) {
  const o = opp(f);
  if (f.freeze > 0) { f.freeze--; return; }
  if (f.flash > 0) f.flash--;
  if (f.inv > 0) f.inv--;
  if (f.maxT > 0) f.maxT--;
  f.t++;
  const i = f.inp;
  for (const b of BTN) { if (i[b] && !f.prev[b]) f.buf[b] = 6; else if (f.buf[b] > 0) f.buf[b]--; }
  f.prev = Object.assign({}, i);
  const d = dirOf(f, i);
  f.hist.push(d); if (f.hist.length > 60) f.hist.shift();
  // 두 번 톡톡 (대시 / 백스텝)
  let dashF = false, dashB = false;
  if (d === 6 && f.lastDir !== 6) { if (game.tick - f.tapF < 13) dashF = true; f.tapF = game.tick; }
  if (d === 4 && f.lastDir !== 4) { if (game.tick - f.tapB < 13) dashB = true; f.tapB = game.tick; }
  f.lastDir = d;

  // 얼굴 방향은 바닥에서 행동 가능할 때만 돌림
  const wantFace = o.x >= f.x ? 1 : -1;

  switch (f.st) {
    case 'idle': case 'walk': case 'crouch': case 'guardIdle': case 'run': {
      if (wantFace !== f.face && f.st !== 'run') f.face = wantFace;
      if (tryActions(f, o, d, false)) break;
      if (d >= 7) { setState(f, 'jumpSq'); f.jdir = d === 9 ? 1 : d === 7 ? -1 : 0; if (f.st === 'run') f.jdir = 1.4; break; }
      if (dashB && f.st !== 'run') { startMove(f, 'bstep'); break; }
      if (f.st === 'run') {
        if (d === 6 || d === 3 || d === 9) { f.vx = f.ch.run * f.face; if (d === 9) { setState(f, 'jumpSq'); f.jdir = 1.5; } break; }
        setState(f, 'idle'); f.vx = 0; break;
      }
      if (dashF) { setState(f, 'run'); f.vx = f.ch.run * f.face; addFx('dust', f.x - 30 * f.face, 0, { life: 14 }); break; }
      if (d <= 3) { if (f.st !== 'crouch') setState(f, 'crouch'); f.vx = 0; break; }
      if (d === 6) { if (f.st !== 'walk') setState(f, 'walk'); f.vx = f.ch.walk * f.face; f.walkDir = 1; break; }
      if (d === 4) {
        // 근처에서 상대가 공격 중이면 미리 가드 자세
        if (o.st === 'move' && o.mv && (o.mv.box || o.mv.special || o.mv.hyper) && Math.abs(o.x - f.x) < 330) { if (f.st !== 'guardIdle') setState(f, 'guardIdle'); f.vx = 0; break; }
        if (shots.some((s) => s.owner === o && Math.abs(s.x - f.x) < 300)) { if (f.st !== 'guardIdle') setState(f, 'guardIdle'); f.vx = 0; break; }
        if (f.st !== 'walk') setState(f, 'walk'); f.vx = -f.ch.back * f.face; f.walkDir = -1; break;
      }
      if (f.st !== 'idle') setState(f, 'idle'); f.vx = 0;
      break;
    }
    case 'jumpSq':
      f.vx = 0;
      if (f.t >= 4) { f.st = 'air'; f.t = 0; f.vy = f.ch.jv; f.y = .1; f.vx = f.ch.jx * f.jdir * f.face; f.airAtk = 0; sfx.jump(); }
      break;
    case 'air':
      if (!f.airAtk && (pressed(f, 'A') || pressed(f, 'B') || pressed(f, 'C') || pressed(f, 'D'))) {
        const hv = pressed(f, 'C') || pressed(f, 'D'); consume(f, 'A', 'B', 'C', 'D'); f.airAtk = 1;
        const vx = f.vx, vy = f.vy; startMove(f, 'jA'); f.vx = vx; f.vy = vy; f.jHeavy = hv;
      }
      break;
    case 'land':
      f.vx = 0;
      if (f.t >= 8) setState(f, 'idle'); else if (f.t > 3 && actionable(f)) tryActions(f, o, d, false);
      break;
    case 'move': updateMove(f, o, d); break;
    case 'hit': case 'block':
      if (f.st === 'block') f.guardPose = 1;
      f.stun--; if (f.slide) { f.x -= f.slide * (o.x >= f.x ? 1 : -1); f.slide *= .82; if (Math.abs(f.slide) < .2) f.slide = 0; }
      if (f.stun <= 0) { setState(f, d <= 3 ? 'crouch' : 'idle'); f.slide = 0; }
      break;
    case 'fall':
      if (f.y <= 0 && f.vy <= 0 && f.t > 2) {
        f.y = 0; f.vy = 0; f.vx = 0; setState(f, f.hp <= 0 ? 'ko' : 'down'); sfx.land(); addFx('dust', f.x, 0, { life: 18, big: 1 }); game.shake = Math.max(game.shake, 6);
      }
      break;
    case 'down':
      if (f.t >= 34) { setState(f, 'wake'); f.inv = 18; }
      break;
    case 'wake':
      if (f.t >= 14) { setState(f, 'idle'); f.juggle = 0; f.face = wantFace; }
      break;
    case 'held': break;
    case 'ko': break;
    case 'win': break;
  }

  // 물리
  if (f.st === 'air' || (f.st === 'move' && f.y > 0) || f.st === 'fall' || (f.st === 'hit' && f.y > 0)) {
    f.vy -= f.st === 'fall' ? .62 : .72; f.y += f.vy; f.x += f.vx;
    if (f.y <= 0) {
      f.y = 0;
      if (f.st === 'air' || (f.st === 'move' && f.mv && (f.mv.air || f.mv.id === 'bstep'))) { const wasAtk = f.mv && f.mv.air; setState(f, 'land'); f.mv = null; f.vx = 0; f.vy = 0; sfx.land(); if (wasAtk) f.t = -2; }
      else if (f.st === 'hit') { f.vy = 0; f.vx = 0; }
    }
  } else if (f.st !== 'held') f.x += f.vx;
  if (f.st === 'move' && f.mv && !f.mv.air && f.mv.id !== 'bstep' && f.mv.id !== 'roll' && !(f.mv.move) && f.mv.id !== 'hy') f.vx *= .7;
}

function updateMove(f, o, d) {
  const m = f.mv; f.mt++;
  const fi = moveFrame(f);
  // 무적
  if (m.inv) f.inv = (f.mt >= m.inv[0] && f.mt <= m.inv[1]) ? 2 : 0;
  // 개별 동작
  if (m.id === 'roll') f.vx = (f.rollDir || 1) * f.face * (f.mt < 20 ? 8.2 : 2);
  if (m.id === 'bstep' && f.y <= 0 && f.mt > 4) f.vx *= .6;
  if (m.id === 'sp') {
    if (f.c === 'cv' && fi === m.shoot && !f.shot) { f.shot = 1; fireSpike(f); }
    if (f.c === 'nk' && fi >= 1 && fi <= 2) f.vx = (f.spHeavy ? 9 : m.move) * f.face; else if (f.c === 'nk') f.vx *= .6;
  }
  if (m.id === 'hy' && fi === 2 && f.c === 'cv') f.vx = 3.2 * f.face;
  if (m.id === 'hy' && fi === 2) { if (f.c === 'cv' && f.mt % 4 === 0) addFx('vortex', f.x, 0, { life: 26, col: f.ch.col, owner: f }); if (f.c === 'nk' && f.mt % 3 === 0) addFx('beam', f.x + 60 * f.face, 140, { life: 8, face: f.face, col: f.ch.col }); }
  if (m.id === 'grab' && fi === 2 && !f.grabTried) {
    f.grabTried = 1; const dist = Math.abs(o.x - f.x);
    if (dist < a_thr(f, o) + 6 && throwable(o)) { doThrow(f, o, f.grabBack); return; }
  }
  if (m.id === 'thF' || m.id === 'thB') updateThrow(f, o, fi);
  // 캔슬 창
  if (m.cancel && f.cancelOk && f.mt < m.total - 1) { if (tryActions(f, o, d, true)) return; }
  // 끝
  if (m.air) { if (f.mt >= m.st[2]) f.mt = Math.min(f.mt, m.st[2] + 1); return; }
  if (f.mt >= m.total) {
    f.mv = null; f.grabTried = 0;
    if (f.y > 0) { f.st = 'air'; f.airAtk = 1; } else setState(f, d <= 3 ? 'crouch' : 'idle');
  }
}

/* 잡기 */
function doThrow(f, o, back) {
  startMove(f, back ? 'thB' : 'thF'); o.st = 'held'; o.holder = f; o.t = 0; o.vx = o.vy = 0; f.grabbed = o; sfx.throw();
  o.combo = 0; resetCombo(f);
}
function updateThrow(f, o, fi) {
  if (!f.grabbed) return;
  const back = f.mv.id === 'thB';
  if (!back) { o.x = f.x + 78 * f.face; o.y = fi >= 1 ? (fi === 1 ? 70 : 20) : 0; }
  else { const k = clamp(f.mt / f.mv.st[3], 0, 1); o.x = f.x + f.face * (78 * Math.cos(k * Math.PI)); o.y = Math.sin(k * Math.PI) * 120; }
  if (fi === 3 && !f.hitDone) {
    f.hitDone = 1; const dmg = Math.round(MV[f.mv.id].dmg * f.ch.dmg * (f.maxT > 0 ? 1.25 : 1));
    o.st = 'hit'; o.holder = null; f.grabbed = null;
    if (back) { o.x = f.x - 60 * f.face; }
    applyDamage(f, o, dmg, { launch: [4, back ? 5 : 7], dirFrom: back ? -f.face : f.face, heavy: 1, label: true });
    game.shake = 12; addFx('spark', o.x, 40, { big: 1, col: '#fff' });
  }
}

/* 발사체 */
function fireSpike(f) {
  sfx.shot();
  const heavy = f.spHeavy;
  shots.push({ owner: f, x: f.x + 110 * f.face, y: 130, vx: (heavy ? 9.5 : 6.5) * f.face, life: 200, r: 26, dmg: Math.round(78 * f.ch.dmg), t: 0, hits: 1 });
}
function updateShots() {
  for (let i = shots.length - 1; i >= 0; i--) {
    const s = shots[i]; s.t++; s.x += s.vx; s.life--;
    if (s.t % 2 === 0) addFx('trail', s.x - s.vx * 2, s.y, { life: 12, col: s.owner.ch.col });
    // 발사체끼리 상쇄
    for (let j = shots.length - 1; j >= 0; j--) { const q = shots[j]; if (q !== s && q.owner !== s.owner && Math.abs(q.x - s.x) < 40) { addFx('spark', (q.x + s.x) / 2, s.y, { big: 1 }); s.life = 0; q.life = 0; } }
    const o = opp(s.owner);
    if (s.life > 0 && hurtTest(o, s.x - s.r, s.x + s.r, s.y - s.r, s.y + s.r)) {
      resolveHit(s.owner, o, { dmg: s.dmg, lv: 'mid', hs: 22, bs: 16, push: 6, special: 1, heavy: 1 }, s.x, s.y, true);
      s.life = 0;
    }
    if (s.life <= 0 || s.x < -100 || s.x > STAGE_W + 100) shots.splice(i, 1);
  }
}

/* 판정 상자 */
function hurtBoxes(f) {
  if (f.st === 'down' || f.st === 'ko' || f.st === 'held') return [];
  if (f.st === 'fall') return f.juggle < 3 ? [[f.x - 60, f.x + 60, f.y + 10, f.y + 90]] : [];
  const crouch = f.st === 'crouch' || (f.st === 'block' && f.crouching) || (f.st === 'hit' && f.crouching) || (f.st === 'move' && f.mv && (f.mv.id === 'dD' || f.mv.id === 'roll'));
  const hw = f.ch.hw;
  if (f.st === 'move' && f.mv && f.mv.id === 'roll') return [[f.x - hw, f.x + hw, 0, 100]];
  if (crouch) return [[f.x - hw - 4, f.x + hw + 4, 0, 128]];
  const y0 = f.y;
  return [[f.x - hw, f.x + hw, y0, y0 + (f.y > 0 ? 170 : 198)]];
}
function hurtTest(o, x0, x1, y0, y1) {
  if (o.inv > 0) return false;
  return hurtBoxes(o).some((b) => x0 < b[1] && x1 > b[0] && y0 < b[3] && y1 > b[2]);
}
function moveHitbox(f) {
  const m = f.mv; if (!m || f.hitDone && !m.hits) return null;
  const fi = moveFrame(f);
  let box = m.box, act = m.act;
  if (m.id === 'hy') {
    if (fi !== 2) return null;
    box = f.c === 'cv' ? [-230, 230, 0, 260] : [40, 760, 85, 190]; act = [2];
  }
  if (m.id === 'sp' && f.c === 'cv') return null;
  if (!box || !act || act.indexOf(fi) < 0) return null;
  let x0 = f.x + box[0] * f.face, x1 = f.x + box[1] * f.face; if (x0 > x1) { const t = x0; x0 = x1; x1 = t; }
  return [x0, x1, f.y + box[2], f.y + box[3]];
}
function checkHits(f) {
  if (f.st !== 'move' || !f.mv) return;
  const m = f.mv, o = opp(f), hb = moveHitbox(f); if (!hb) return;
  const multi = m.id === 'hy' || (m.id === 'sp' && f.c === 'nk');
  if (multi) {
    const maxHits = m.id === 'hy' ? 7 : m.hits;
    if (f.hitCount >= maxHits || f.mt < f.nextHit) return;
  } else if (f.hitDone) return;
  if (!hurtTest(o, hb[0], hb[1], hb[2], hb[3])) return;
  let spec = m;
  if (m.id === 'hy') { const last = f.hitCount === 6; spec = { dmg: Math.round((last ? 70 : 34) * f.ch.dmg), lv: 'mid', hs: 26, bs: 14, push: last ? 10 : 2, special: 1, heavy: 1, launch: last ? [5, 11] : null, chip: 1 }; }
  else if (m.id === 'sp' && f.c === 'nk') { const last = f.hitCount === m.hits - 1; spec = { dmg: Math.round(m.dmg * f.ch.dmg), lv: 'mid', hs: 24, bs: 14, push: last ? 8 : 1.5, special: 1, launch: last ? [3, 9] : null }; }
  else spec = Object.assign({}, m, { dmg: Math.round(m.dmg * f.ch.dmg * (m.air && f.jHeavy ? 1.25 : 1)) });
  const cx = (Math.max(hb[0], o.x - o.ch.hw) + Math.min(hb[1], o.x + o.ch.hw)) / 2, cy = clamp((hb[2] + hb[3]) / 2, o.y + 20, o.y + 180);
  // 역가드: 공중 공격이 상대를 넘어가면 가드 방향이 뒤집힘
  const fromDir = o.x >= f.x ? 1 : -1;
  resolveHit(f, o, spec, cx, cy, false, fromDir);
  f.hitDone = 1; f.hitCount++; f.nextHit = f.mt + (m.id === 'hy' ? 5 : (m.every || 4)); f.cancelOk = 1;
}

/* 맞음/막음 처리 */
function wantsBlock(o, from) {
  // from: 공격이 오는 방향 (+1이면 오른쪽으로 밀려남)
  if (o.dummy && game.mode === 'train') {
    const g = game.opt.guard;
    if (g === 'all') return 'auto';
    if (g === 'after' && o.wasHitT > 0) return 'auto';
    if (g === 'none') return null;
  }
  const i = o.inp; const backHeld = from > 0 ? i.r : i.l;
  if (!backHeld) return null;
  return i.d ? 'low' : 'high';
}
function resolveHit(f, o, spec, cx, cy, isShot, fromDir) {
  fromDir = fromDir || (o.x >= f.x ? 1 : -1);
  const canAct = o.y <= 0 && (o.st === 'idle' || o.st === 'walk' || o.st === 'crouch' || o.st === 'guardIdle' || o.st === 'block' || o.st === 'land' || (o.st === 'run' && false));
  let bl = canAct ? wantsBlock(o, fromDir) : null;
  // 막기 판정
  let blocked = false, crouchB = false;
  if (bl) {
    if (bl === 'auto') { blocked = true; crouchB = spec.lv === 'low' || (spec.lv !== 'over' && o.st === 'crouch'); }
    else if (bl === 'low') { blocked = spec.lv !== 'over'; crouchB = true; }
    else { blocked = spec.lv !== 'low'; crouchB = false; }
  }
  const mult = f.maxT > 0 ? 1.25 : 1;
  if (blocked) {
    o.st = 'block'; o.t = 0; o.stun = spec.bs || 12; o.crouching = crouchB; o.slide = (spec.push || 5) * .9; o.flash = 0;
    const chip = spec.special || spec.chip ? Math.max(1, Math.round(spec.dmg * .12 * mult)) : 0;
    if (chip) { o.hp = Math.max(o.hp > 1 ? 1 : 0, o.hp - chip); }
    f.freeze = o.freeze = isShot ? 4 : 7; sfx.block();
    addFx('guard', cx, cy, { col: '#9fe8ff', life: 12 });
    gain(f, 1); gain(o, 2);
    if (f.st === 'move' && f.mv && !isShot && Math.abs(f.x - o.x) < 140 && o.slide && atWall(o)) f.vx = -3 * f.face;
    game.lastHit = { side: f.side, blocked: true, dmg: chip, label: f.label };
    // 가드 캔슬 (막는 중 C+D 입력)
    o.gcReady = 14;
    return;
  }
  // 맞음
  if (f.combo === 0 || !comboAlive(o)) { resetCombo(f); }
  f.combo++;
  const scale = Math.max(.35, 1 - .1 * (f.combo - 1));
  let dmg = Math.max(1, Math.round(spec.dmg * mult * scale));
  if (spec.nokill && o.hp - dmg <= 0) dmg = Math.max(0, o.hp - 1);
  f.comboDmg += dmg;
  applyDamage(f, o, dmg, spec, cx, cy, fromDir);
  f.freeze = o.freeze = isShot ? 6 : spec.heavy ? 11 : 7;
  gain(f, spec.special ? 4 : 3);
  game.lastHit = { side: f.side, blocked: false, dmg, label: f.label };
  o.wasHitT = 50;
}
function comboAlive(o) { return o.st === 'hit' || o.st === 'fall' || o.st === 'held'; }
function resetCombo(f) { f.combo = 0; f.comboDmg = 0; }
function atWall(o) { return o.x <= game.camL + 50 || o.x >= game.camR - 50; }
function applyDamage(f, o, dmg, spec, cx, cy, fromDir) {
  fromDir = fromDir || spec.dirFrom || (o.x >= f.x ? 1 : -1);
  if (spec.dirFrom) fromDir = spec.dirFrom;
  o.hp = Math.max(0, o.hp - dmg); o.flash = 6; gain(o, 3);
  const air = o.y > 0 || o.st === 'fall';
  const heavy = spec.heavy || dmg >= 60;
  heavy ? sfx.hitH() : sfx.hitL();
  if (cx != null) addFx('spark', cx, cy, { big: heavy, col: f.ch.col });
  if (heavy) game.shake = Math.max(game.shake, 7);
  floatTxt.push({ x: o.x, y: o.y + 220, txt: String(dmg), t: 0, col: f.ch.col2 });
  o.mv = null; o.grabTried = 0;
  if (o.hp <= 0) {
    o.st = 'fall'; o.t = 0; o.vy = 8; o.vx = 4.5 * fromDir; o.y = Math.max(o.y, 1); o.juggle = 9;
    return;
  }
  if (spec.launch || air) {
    const L = spec.launch || [2.5, 6.5];
    o.st = 'fall'; o.t = 0; o.vx = L[0] * fromDir / (o.ch.weight); o.vy = L[1]; o.y = Math.max(o.y, 1); o.juggle = (o.juggle || 0) + 1;
    if (o.juggle > 3) { o.vy = Math.min(o.vy, 3); }
    return;
  }
  o.st = 'hit'; o.t = 0; o.stun = spec.hs || 16; o.slide = (spec.push || 5) * (fromDir === (o.x >= f.x ? 1 : -1) ? 1 : -1);
  o.crouching = o.inp && o.inp.d && o.y <= 0;
  if (o.x <= game.camL + 50 || o.x >= game.camR - 50) { f.x -= (spec.push || 5) * 2.2 * fromDir; }
}

/* 이펙트 */
function addFx(type, x, y, o) { fx.push(Object.assign({ type, x, y, t: 0, life: 16 }, o || {})); }
function updateFx() {
  for (let i = fx.length - 1; i >= 0; i--) { const e = fx[i]; e.t++; if (e.t >= e.life) fx.splice(i, 1); }
  for (let i = floatTxt.length - 1; i >= 0; i--) { const e = floatTxt[i]; e.t++; e.y += 1.2; if (e.t > 40) floatTxt.splice(i, 1); }
}

/* ───────── 컴퓨터(AI)와 허수아비 ───────── */
function cpuInput(f) {
  const o = opp(f), i = {}; const lv = f.cpuLv || 2;
  const dist = Math.abs(o.x - f.x), fw = o.x >= f.x ? 'r' : 'l', bk = fw === 'r' ? 'l' : 'r';
  const ai = f.ai || (f.ai = { plan: 'idle', t: 0, react: 0, press: null, hold: 0 });
  const react = [0, 16, 9, 4][lv];
  ai.t--;
  // 위협 감지
  const threat = (o.st === 'move' && o.mv && (o.mv.box || o.mv.special || o.mv.hyper) && dist < 300 && o.mv.id !== 'roll') || shots.some((s) => s.owner === o && Math.abs(s.x - f.x) < 260 && Math.sign(s.vx) === Math.sign(f.x - s.x));
  if (threat && ai.react <= 0) ai.react = react + (rnd() * 6 | 0);
  if (threat && ai.react > 0) { ai.react--; if (ai.react === 0 && rnd() < [0, .35, .65, .88][lv]) { ai.plan = 'guard'; ai.t = 18; ai.low = o.mv && o.mv.lv === 'low'; } }
  if (o.st === 'air' && o.vy > 0 && dist < 240 && rnd() < [0, .02, .06, .14][lv] && f.st !== 'move') { ai.press = 'C'; ai.dn = 1; ai.plan = 'idle'; ai.t = 6; }
  // 콤보 이어가기: 맞혔으면 필살기로 캔슬
  if (f.st === 'move' && f.cancelOk && f.mv && f.mv.cancel && rnd() < [0, .1, .4, .8][lv]) { if (f.power >= 100 && rnd() < .25) i.hy = 1; else i.sp = 1; if (rnd() < .5) i.C = 1; return i; }
  if (ai.t <= 0) {
    const r = rnd();
    if (dist > 420) ai.plan = r < .45 ? 'fwd' : r < .65 ? 'run' : r < .8 && f.c === 'cv' ? 'special' : r < .9 ? 'jumpIn' : 'idle';
    else if (dist > 220) ai.plan = r < .3 ? 'fwd' : r < .45 ? 'poke' : r < .55 ? 'jumpIn' : r < .7 ? 'special' : r < .8 ? 'back' : r < .88 ? 'run' : 'idle';
    else if (dist > 110) ai.plan = r < .35 ? 'poke' : r < .5 ? 'sweep' : r < .62 ? 'fwd' : r < .72 ? 'special' : r < .8 ? 'back' : r < .87 ? 'overhead' : 'guard';
    else ai.plan = r < .3 ? 'combo' : r < .48 ? 'throw' : r < .6 ? 'sweep' : r < .7 ? 'backstep' : r < .8 ? 'guard' : r < .88 ? 'roll' : 'poke';
    if (f.power >= 100 && dist < 300 && rnd() < .06 * lv) ai.plan = 'hyper';
    ai.t = 10 + (rnd() * 30 | 0); ai.step = 0;
  }
  ai.step = (ai.step || 0) + 1;
  switch (ai.plan) {
    case 'fwd': i[fw] = 1; break;
    case 'back': i[bk] = 1; break;
    case 'run': if (ai.step === 1 || ai.step === 3) i[fw] = 1; else if (ai.step > 3) i[fw] = 1; break;
    case 'guard': i[bk] = 1; if (ai.low || (o.mv && o.mv.lv === 'low')) i.d = 1; break;
    case 'jumpIn': if (ai.step < 3) { i.u = 1; i[fw] = 1; } else if (f.st === 'air' && f.vy < 2 && dist < 170) i[rnd() < .5 ? 'D' : 'B'] = 1; break;
    case 'poke': if (ai.step === 1) i[rnd() < .5 ? 'D' : rnd() < .5 ? 'B' : 'C'] = 1; break;
    case 'sweep': if (ai.step === 1) { i.d = 1; i.D = 1; } else if (ai.step < 4) i.d = 1; break;
    case 'overhead': if (ai.step === 1) { i[fw] = 1; i.B = 1; } break;
    case 'throw': if (dist < 110) { i[fw] = 1; if (ai.step % 2 === 0) i.C = 1; } else i[fw] = 1; break;
    case 'combo': { const seq = ['A', '', '', '', 'A', '', '', '', 'C']; const k = seq[ai.step - 1]; if (k) i[k] = 1; if (ai.step > 10) ai.t = 0; break; }
    case 'special': if (ai.step === 1) { i.sp = 1; if (rnd() < .5) i.C = 1; } break;
    case 'hyper': if (ai.step === 1) i.hy = 1; break;
    case 'backstep': if (ai.step === 1 || ai.step === 3) i[bk] = 1; break;
    case 'roll': if (ai.step === 1) i.ev = 1; break;
  }
  if (ai.press) { i[ai.press] = 1; if (ai.dn) i.d = 1; ai.press = null; ai.dn = 0; }
  return i;
}
function dummyInput(f) {
  const o = opp(f), i = {}, mode = game.opt.dummy;
  if (mode === 'crouch') i.d = 1;
  else if (mode === 'jump') { if (f.st === 'idle' || f.st === 'land') i.u = 1; }
  else if (mode === 'cpu') return cpuInput(f);
  else if (mode === 'record' && game.rec.play) { const r = game.rec.data[game.rec.i++ % Math.max(1, game.rec.data.length)] || {}; return mirrorInput(r); }
  // 가드 설정이 '모두 막기'면 하단은 앉아서 막도록 자세만 맞춰 둠
  if (game.opt.guard === 'all' || (game.opt.guard === 'after' && f.wasHitT > 0)) { if (o.mv && o.mv.lv === 'low' && o.st === 'move') i.d = 1; }
  if (f.wasHitT > 0) f.wasHitT--;
  return i;
}
function mirrorInput(r) { return Object.assign({}, r, { l: r.r, r: r.l }); }

/* ───────── 게임 흐름 ───────── */
function newGame(opt) {
  const p1c = opt.p1, p2c = opt.p2, mirror = p1c === p2c;
  if (mirror) makeAlt(p2c);
  game = {
    mode: opt.mode, opt: Object.assign({ dummy: 'stand', guard: 'none', infPower: true, regen: true, boxes: false, frameInfo: true, cpuLv: 2 }, opt),
    p1: Fighter('p1', p1c, false), p2: Fighter('p2', p2c, mirror), tick: 0, running: true, paused: false, round: 1, roundT: 60 * 60, phase: 'intro', phaseT: 0,
    camX: STAGE_W / 2, camL: 0, camR: W, shake: 0, superT: 0, superBy: null, lastMove: {}, lastHit: null, inputLog: [], adv: null, rec: { on: false, play: false, data: [], i: 0 }, slow: 0
  };
  game.p2.cpu = opt.mode === 'cpu' || opt.mode === 'watch'; game.p2.cpuLv = game.p1.cpuLv = game.opt.cpuLv;
  game.p2.dummy = opt.mode === 'train';
  if (opt.mode === 'train') { game.phase = 'fight'; game.p1.power = game.p2.power = 300; }
  fx.length = 0; shots.length = 0; floatTxt.length = 0;
  resetPositions(true);
  document.body.classList.toggle('tbOpen', opt.mode === 'train' && !isTouch);
  showScreen('play');
  updateTrainUI();
  if (opt.mode !== 'train') { banner('ROUND 1', '라운드 1', 80); sfx.round(); }
}
function resetPositions(keepHp) {
  if (!game) return;
  for (const f of [game.p1, game.p2]) {
    const cvSide = f.side === 'p1' ? -1 : 1;
    Object.assign(f, { x: STAGE_W / 2 + cvSide * 170, y: 0, vx: 0, vy: 0, face: -cvSide, st: 'idle', t: 0, mv: null, stun: 0, slide: 0, freeze: 0, juggle: 0, inv: 0, combo: 0, comboDmg: 0, grabbed: null, holder: null, maxT: 0 });
    if (game.mode === 'train' || !keepHp || true) { f.hp = f.ch.hp; f.hpShow = f.hp; }
    if (game.mode === 'train') f.power = 300;
  }
  shots.length = 0; game.camX = STAGE_W / 2; game.roundT = 60 * 60;
}
let bannerEl = null, bannerT = 0;
function banner(big, small, t) { const b = $('#banner'); b.innerHTML = '<b>' + big + '</b>' + (small ? '<small>' + small + '</small>' : ''); b.classList.remove('hidden'); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); bannerT = t || 70; }

function step() {
  const g = game; if (!g || !g.running || g.paused) return;
  g.tick++;
  if (bannerT > 0 && --bannerT === 0) $('#banner').classList.add('hidden');
  const p1 = g.p1, p2 = g.p2;
  // 입력
  const fighting = g.phase === 'fight';
  p1.inp = fighting ? (g.mode === 'watch' ? cpuInput(p1) : readInput('p1')) : {};
  if (g.mode === 'versus') p2.inp = fighting ? readInput('p2') : {};
  else if (g.mode === 'cpu' || g.mode === 'watch') p2.inp = fighting ? cpuInput(p2) : {};
  else p2.inp = fighting ? dummyInput(p2) : {};
  if (g.mode === 'train' && g.rec.on) { g.rec.data.push(Object.assign({}, p1.inp)); if (g.rec.data.length > 600) g.rec.data.shift(); }
  logInput(p1);
  if (g.phase === 'intro') { g.phaseT++; if (g.phaseT === 80) { banner('FIGHT!', '시작!', 50); sfx.go(); } if (g.phaseT >= 100) { g.phase = 'fight'; g.phaseT = 0; } }
  // 초필살기 암전: 모두 멈춤
  if (g.superT > 0) { g.superT--; updateFx(); return; }
  if (g.slow > 0) { g.slow--; if (g.tick % 3) return; }
  updateFighter(p1); updateFighter(p2);
  // 서로 밀어내기
  pushApart(p1, p2);
  // 판정
  checkHits(p1); checkHits(p2);
  updateShots();
  updateFx();
  // 가드 캔슬
  for (const f of [p1, p2]) {
    if (f.gcReady > 0) { f.gcReady--; if (f.st === 'block' && pressed(f, 'C') && pressed(f, 'D') && (f.power >= 100 || g.mode === 'train' && g.opt.infPower)) { consume(f, 'C', 'D'); f.face = opp(f).x >= f.x ? 1 : -1; startMove(f, 'gc'); f.gcReady = 0; } }
  }
  // 카메라
  const mid = (p1.x + p2.x) / 2; g.camX += (clamp(mid, W / 2, STAGE_W - W / 2) - g.camX) * .2;
  g.camL = g.camX - W / 2; g.camR = g.camX + W / 2;
  for (const f of [p1, p2]) { f.x = clamp(f.x, Math.max(40, g.camL + 34), Math.min(STAGE_W - 40, g.camR - 34)); }
  if (g.shake > 0) g.shake *= .85, g.shake < .4 && (g.shake = 0);
  // 체력바 애니메이션
  for (const f of [p1, p2]) { if (f.hpShow > f.hp) f.hpShow = Math.max(f.hp, f.hpShow - (comboAlive(f) ? 0 : 6)); else f.hpShow = f.hp; }
  // 콤보 끝남 확인
  for (const f of [p1, p2]) { const o = opp(f); if (f.combo && !comboAlive(o) && o.st !== 'held') { if (f.combo >= 2) showCombo(f); g.lastCombo = { side: f.side, n: f.combo, dmg: f.comboDmg }; resetCombo(f); } }
  // 이득 프레임 측정 (연습 모드)
  measureAdv();
  // 연습: 체력 회복
  if (g.mode === 'train') {
    for (const f of [p1, p2]) { if (g.opt.regen && f.st !== 'hit' && f.st !== 'fall' && f.st !== 'down' && f.st !== 'block' && f.combo === 0 && opp(f).combo === 0) { if (!f.regenWait) f.regenWait = 60; if (--f.regenWait <= 0) f.hp = Math.min(f.ch.hp, f.hp + 25); } else f.regenWait = 60; if (f.hp <= 0) { f.hp = f.ch.hp; } if (g.opt.infPower) f.power = 300; }
    if (p2.st === 'ko') { setState(p2, 'wake'); p2.hp = p2.ch.hp; }
    if (p1.st === 'ko') { setState(p1, 'wake'); p1.hp = p1.ch.hp; }
    return;
  }
  // 라운드 진행
  if (g.phase === 'fight') {
    if (g.tick % 60 === 0) g.roundT -= 60;
    if (p1.hp <= 0 || p2.hp <= 0 || g.roundT <= 0) {
      g.phase = 'ko'; g.phaseT = 0;
      if (g.roundT <= 0 && p1.hp > 0 && p2.hp > 0) { banner('TIME UP', '시간 종료', 90); }
      else { banner('K.O.', '', 100); sfx.ko(); g.slow = 50; }
    }
  } else if (g.phase === 'ko') {
    g.phaseT++;
    if (g.phaseT === 120) {
      const r1 = p1.hp / p1.ch.hp, r2 = p2.hp / p2.ch.hp;
      let w = null; if (r1 > r2) w = p1; else if (r2 > r1) w = p2;
      if (w) { w.wins++; if (w.st !== 'move') setState(w, 'win'); }
      g.roundWinner = w;
      banner(w ? (w.side === 'p1' ? '1P' : g.mode === 'cpu' ? 'CPU' : '2P') + ' WIN' : 'DRAW', w ? w.ch.name + ' 승리' : '무승부', 110);
    }
    if (g.phaseT === 240) {
      if (p1.wins >= 2 || p2.wins >= 2 || g.round >= 5) return endMatch();
      g.round++; resetPositions(); g.phase = 'intro'; g.phaseT = 0; banner(g.round === 5 ? 'FINAL ROUND' : 'ROUND ' + g.round, '라운드 ' + g.round, 80); sfx.round();
    }
  }
}
function pushApart(a, b) {
  if (a.st === 'held' || b.st === 'held') return;
  const thru = (f) => f.st === 'move' && f.mv && f.mv.id === 'roll';
  if (thru(a) || thru(b)) return;
  const ya = a.y, yb = b.y; if (Math.abs(ya - yb) > 150) return;
  const dx = b.x - a.x, minD = a.ch.hw + b.ch.hw;
  if (Math.abs(dx) < minD) {
    const push = (minD - Math.abs(dx)) / 2 * (dx >= 0 ? 1 : -1) || (a.face > 0 ? 1 : -1) * 2;
    a.x -= push; b.x += push;
  }
}
function measureAdv() {
  const g = game, p1 = g.p1, p2 = g.p2;
  const busy = (f) => !(actionable(f) || f.st === 'air' || f.st === 'jumpSq');
  if (!g.advM) g.advM = { on: false };
  const M = g.advM;
  if (!M.on && (p2.st === 'hit' || p2.st === 'block') && p1.st === 'move') { M.on = true; M.a = null; M.b = null; M.t = 0; M.blocked = p2.st === 'block'; }
  if (M.on) {
    M.t++;
    if (M.a == null && !busy(p1)) M.a = M.t;
    if (M.b == null && !busy(p2)) M.b = M.t;
    if (M.a != null && M.b != null) { g.adv = { v: M.b - M.a, blocked: M.blocked }; M.on = false; }
    if (M.t > 180) M.on = false;
  }
}
function showCombo(f) {
  const el = $('#combo' + (f.side === 'p1' ? 1 : 2)); el.innerHTML = '<b>' + f.combo + '</b> HITS<small>' + f.comboDmg + ' 피해</small>';
  el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
}
function endMatch() {
  const g = game; g.running = false;
  const w = g.p1.wins > g.p2.wins ? g.p1 : g.p2.wins > g.p1.wins ? g.p2 : null;
  $('#resTitle').textContent = w ? (w.side === 'p1' ? '1P 승리!' : g.mode === 'cpu' ? '컴퓨터 승리' : '2P 승리!') : '무승부';
  $('#resSub').textContent = w ? w.ch.name + ' · ' + g.p1.wins + ' : ' + g.p2.wins : g.p1.wins + ' : ' + g.p2.wins;
  showScreen('result');
}
function logInput(f) {
  const i = f.inp; const d = dirOf(f, i); const bs = BTN.filter((b) => i[b] && !f.prev[b]);
  const L = game.inputLog, last = L[L.length - 1];
  const key = d + bs.join('');
  if (!last || last.d !== d || bs.length) { if (last && last.d === d && !bs.length) return; L.push({ d, b: bs, t: game.tick }); if (L.length > 14) L.shift(); }
}

/* ───────── 그리기 ───────── */
const bgCells = []; for (let i = 0; i < 40; i++) bgCells.push({ x: rnd() * STAGE_W * 1.4, y: rnd() * 330 + 30, r: 6 + rnd() * 18, s: .2 + rnd() * .5, z: .2 + rnd() * .5, ph: rnd() * 6 });
function drawStage(g2, camX, t) {
  // 하늘 (혈관 속)
  const grd = g2.createLinearGradient(0, 0, 0, H); grd.addColorStop(0, '#1a0623'); grd.addColorStop(.55, '#4a0d2e'); grd.addColorStop(1, '#1b0712');
  g2.fillStyle = grd; g2.fillRect(0, 0, W, H);
  // 먼 혈관 벽 (시차)
  for (let layer = 0; layer < 3; layer++) {
    const par = .15 + layer * .2, ox = -camX * par;
    g2.fillStyle = ['rgba(120,20,60,.35)', 'rgba(160,30,70,.35)', 'rgba(90,10,40,.6)'][layer];
    g2.beginPath(); g2.moveTo(0, H);
    for (let x = -40; x <= W + 40; x += 20) { const wx = x - ox; const y = 300 + layer * 38 + Math.sin(wx * .006 + layer) * 26 + Math.sin(wx * .017 + t * .01) * 8; g2.lineTo(x, y); }
    g2.lineTo(W, H); g2.closePath(); g2.fill();
  }
  // 떠다니는 적혈구
  for (const c of bgCells) {
    const x = ((c.x - camX * c.z + t * c.s) % (W + 80) + W + 80) % (W + 80) - 40, y = c.y + Math.sin(t * .02 + c.ph) * 8;
    g2.save(); g2.translate(x, y); g2.scale(1, .55 + .1 * Math.sin(t * .03 + c.ph)); g2.globalAlpha = .25 + c.z * .5;
    g2.fillStyle = '#c21d45'; g2.beginPath(); g2.arc(0, 0, c.r, 0, 7); g2.fill();
    g2.fillStyle = '#7d0f2c'; g2.beginPath(); g2.arc(0, 0, c.r * .45, 0, 7); g2.fill(); g2.restore();
  }
  // 바닥
  const fy = GROUND;
  const fg = g2.createLinearGradient(0, fy - 6, 0, H); fg.addColorStop(0, '#5b1838'); fg.addColorStop(.25, '#3b0f26'); fg.addColorStop(1, '#14050c');
  g2.fillStyle = fg; g2.fillRect(0, fy - 4, W, H - fy + 4);
  g2.strokeStyle = 'rgba(255,120,170,.18)'; g2.lineWidth = 1;
  for (let k = -20; k <= 20; k++) { const bx = (k * 120 - camX) ; g2.beginPath(); g2.moveTo(W / 2 + (bx - 0) * .5 + W * 0, fy); g2.lineTo(W / 2 + bx * 1.8, H); g2.stroke(); }
  for (let r = 0; r < 4; r++) { const y = fy + 8 + r * r * 7; g2.beginPath(); g2.moveTo(0, y); g2.lineTo(W, y); g2.stroke(); }
  g2.fillStyle = 'rgba(255,150,190,.35)'; g2.fillRect(0, fy - 4, W, 2);
}
function drawShadow(g2, f, sx) {
  const k = clamp(1 - f.y / 300, .3, 1);
  g2.fillStyle = 'rgba(0,0,0,' + (.38 * k) + ')'; g2.beginPath(); g2.ellipse(sx, GROUND + 2, 62 * k, 11 * k, 0, 0, 7); g2.fill();
}
function fighterFrame(f) {
  const t = f.t;
  switch (f.st) {
    case 'idle': return ANIM.idle.fr[(game.tick / 8 | 0) % 4];
    case 'walk': { const n = ((t / 5) | 0) % 12; return ANIM.walk.fr[f.walkDir < 0 ? 11 - n : n]; }
    case 'run': return t < 4 ? ANIM.runStart.fr[0] : ANIM.run.fr[((t / 5) | 0) % 2];
    case 'crouch': return t < 3 ? ANIM.crouchIn[0] : ANIM.crouch[0];
    case 'guardIdle': return ANIM.guard[0];
    case 'block': return f.crouching ? (t < 6 ? ANIM.cguardHit[0] : ANIM.cguard[0]) : (t < 6 ? ANIM.guardHit[0] : ANIM.guard[0]);
    case 'jumpSq': return ANIM.jumpSq[0];
    case 'air': return f.vy > 6 ? ANIM.rise[0] : f.vy > 1 ? ANIM.rise[1] : f.vy > -3 ? ANIM.apex[0] : f.vy > -9 ? ANIM.fall[0] : ANIM.fall[1];
    case 'land': return ANIM.land[t < 4 ? 0 : 1];
    case 'move': { const m = f.mv; if (!m) return 0; let fi = moveFrame(f); if (m.air && f.mt >= m.st[2]) fi = f.vy > 0 ? 2 : 3; return m.fr[fi]; }
    case 'hit': return f.crouching ? ANIM.crouch[0] : ANIM.hurt;
    case 'fall': return ANIM.tumble;
    case 'held': return ANIM.hurt;
    case 'down': case 'ko': return ANIM.hurt;
    case 'wake': return ANIM.wake[t < 7 ? 0 : 1];
    case 'win': return ANIM.win[((t / 10) | 0) % 2];
  }
  return 0;
}
function drawFighter(g2, f) {
  const sx = f.x - game.camL, sy = GROUND - f.y;
  const idx = fighterFrame(f);
  let rot = 0, ox = 0, oy = 0;
  if (f.st === 'hit') { rot = -.1 * Math.min(1, f.stun / 10); ox = (f.t < 4 ? -6 : 0) * f.face; }
  if (f.st === 'fall') rot = -(f.t * .12);
  if (f.st === 'down' || f.st === 'ko') { rot = -Math.PI / 2 + .05; oy = 0; ox = -60 * f.face; }
  if (f.st === 'held') rot = -.4;
  if (f.freeze > 0 && f.st === 'hit') ox += (game.tick % 2 ? 3 : -3);
  const o = { alt: f.alt, rot };
  // 잔상
  if ((f.st === 'run' || (f.st === 'move' && f.mv && (f.mv.id === 'roll' || f.mv.id === 'bstep' || f.mv.special || f.mv.hyper)) || f.maxT > 0) && game.tick % 3 === 0) f.afterimg.push({ x: f.x, y: f.y, idx, face: f.face, t: 0 });
  for (let k = f.afterimg.length - 1; k >= 0; k--) { const a = f.afterimg[k]; a.t++; if (a.t > 12) { f.afterimg.splice(k, 1); continue; } drawFrame(g2, f.c, a.idx, a.x - game.camL, GROUND - a.y, a.face, { alt: f.alt, alpha: .35 * (1 - a.t / 12), tint: f.ch.col, tintA: .9, comp: 'lighter' }); }
  if (f.maxT > 0) { const p = .5 + .5 * Math.sin(game.tick * .3); g2.save(); g2.globalCompositeOperation = 'lighter'; const rg = g2.createRadialGradient(sx, sy - 100, 10, sx, sy - 100, 150); rg.addColorStop(0, hexA(f.ch.col, .45 * p + .3)); rg.addColorStop(.55, hexA(f.ch.col, .18)); rg.addColorStop(1, 'rgba(0,0,0,0)'); g2.fillStyle = rg; g2.fillRect(sx - 160, sy - 260, 320, 280); g2.restore(); }
  if (f.inv > 0 && f.st === 'wake' && game.tick % 4 < 2) o.alpha = .6;
  drawFrame(g2, f.c, idx, sx + ox, sy + oy, f.face, o);
  if (f.flash > 0) drawFrame(g2, f.c, idx, sx + ox, sy + oy, f.face, Object.assign({}, o, { tint: '#ffffff', tintA: .7, alpha: f.flash / 8 }));
}
function hexA(h, a) { const n = parseInt(h.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')'; }
function drawShots(g2) {
  for (const s of shots) {
    const x = s.x - game.camL, y = GROUND - s.y;
    g2.save(); g2.translate(x, y); g2.rotate(s.t * .25 * Math.sign(s.vx));
    g2.globalCompositeOperation = 'lighter';
    const rg = g2.createRadialGradient(0, 0, 4, 0, 0, s.r * 1.8); rg.addColorStop(0, 'rgba(255,220,230,.9)'); rg.addColorStop(.4, hexA(s.owner.ch.col, .7)); rg.addColorStop(1, 'rgba(0,0,0,0)');
    g2.fillStyle = rg; g2.beginPath(); g2.arc(0, 0, s.r * 1.8, 0, 7); g2.fill();
    g2.globalCompositeOperation = 'source-over';
    g2.fillStyle = '#b3123c'; g2.beginPath(); g2.arc(0, 0, s.r * .62, 0, 7); g2.fill();
    g2.fillStyle = '#ff8fab';
    for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; g2.save(); g2.rotate(a); g2.fillRect(s.r * .5, -2.5, s.r * .55, 5); g2.beginPath(); g2.arc(s.r * 1.08, 0, 5, 0, 7); g2.fill(); g2.restore(); }
    g2.restore();
  }
}
function drawFx(g2, under) {
  for (const e of fx) {
    if (!!e.under !== under) continue;
    const k = e.t / e.life, x = e.x - game.camL, y = GROUND - e.y;
    g2.save();
    switch (e.type) {
      case 'spark': {
        g2.globalCompositeOperation = 'lighter'; const r = (e.big ? 70 : 42) * (0.4 + k);
        g2.globalAlpha = 1 - k; g2.strokeStyle = '#fff'; g2.lineWidth = e.big ? 5 : 3;
        for (let j = 0; j < 8; j++) { const a = j / 8 * Math.PI * 2 + e.x; g2.beginPath(); g2.moveTo(x + Math.cos(a) * r * .3, y + Math.sin(a) * r * .3); g2.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g2.stroke(); }
        g2.fillStyle = hexA(e.col || '#ffffff', .8); g2.beginPath(); g2.arc(x, y, r * .35 * (1 - k), 0, 7); g2.fill(); break;
      }
      case 'guard': { g2.globalAlpha = 1 - k; g2.strokeStyle = e.col; g2.lineWidth = 4; g2.beginPath(); g2.arc(x, y, 18 + k * 34, -1.2, 1.2); g2.stroke(); g2.beginPath(); g2.arc(x, y, 10 + k * 20, -1.2, 1.2); g2.stroke(); break; }
      case 'dust': { g2.globalAlpha = .6 * (1 - k); g2.fillStyle = '#d9b3c4'; for (let j = 0; j < (e.big ? 7 : 4); j++) { g2.beginPath(); g2.arc(x + (j - 3) * 14 * (1 + k), y - 6 - k * 14 - (j % 2) * 6, 8 + k * 14, 0, 7); g2.fill(); } break; }
      case 'trail': { g2.globalCompositeOperation = 'lighter'; g2.globalAlpha = .5 * (1 - k); g2.fillStyle = e.col; g2.beginPath(); g2.arc(x, y, 14 * (1 - k) + 2, 0, 7); g2.fill(); break; }
      case 'ring': { g2.globalCompositeOperation = 'lighter'; g2.globalAlpha = 1 - k; g2.strokeStyle = e.col; g2.lineWidth = 8 * (1 - k) + 1; g2.beginPath(); g2.ellipse(x, y, e.r + k * 220, (e.r + k * 220) * .6, 0, 0, 7); g2.stroke(); break; }
      case 'vortex': { const f = e.owner; const cx = f.x - game.camL; g2.globalCompositeOperation = 'lighter'; g2.globalAlpha = .55 * (1 - k); g2.strokeStyle = e.col; g2.lineWidth = 10 * (1 - k) + 2; for (let j = 0; j < 3; j++) { g2.beginPath(); g2.ellipse(cx, GROUND - 40 - j * 70 - k * 30, 80 + k * 160 + j * 20, 26 + k * 40, 0, e.t * .3 + j, e.t * .3 + j + 4.2); g2.stroke(); } break; }
      case 'beam': { g2.globalCompositeOperation = 'lighter'; const len = 720; const dir = e.face; g2.globalAlpha = .65 * (1 - k * .6); const lg = g2.createLinearGradient(0, y - 50, 0, y + 50); lg.addColorStop(0, 'rgba(0,0,0,0)'); lg.addColorStop(.5, hexA(e.col, 1)); lg.addColorStop(1, 'rgba(0,0,0,0)'); g2.fillStyle = lg; const x0 = dir > 0 ? x : x - len; g2.fillRect(x0, y - 50 + k * 10, len, 100 - k * 20); g2.fillStyle = 'rgba(255,255,255,.75)'; g2.fillRect(x0, y - 9, len, 18); break; }
      case 'superflash': break;
    }
    g2.restore();
  }
}
function drawBoxes(g2) {
  for (const f of [game.p1, game.p2]) {
    g2.lineWidth = 2;
    for (const b of hurtBoxes(f)) { g2.strokeStyle = f.inv > 0 ? 'rgba(255,255,255,.6)' : 'rgba(80,170,255,.95)'; g2.fillStyle = 'rgba(80,170,255,.12)'; rectW(g2, b, true); }
    const hb = f.st === 'move' ? moveHitbox(f) : null;
    if (hb) { g2.strokeStyle = 'rgba(255,60,80,1)'; g2.fillStyle = 'rgba(255,60,80,.25)'; rectW(g2, hb, true); }
    g2.strokeStyle = 'rgba(255,255,120,.7)'; g2.beginPath(); g2.moveTo(f.x - game.camL, GROUND - f.y - 6); g2.lineTo(f.x - game.camL, GROUND - f.y + 6); g2.stroke();
  }
  for (const s of shots) { g2.strokeStyle = 'rgba(255,60,80,1)'; rectW(g2, [s.x - s.r, s.x + s.r, s.y - s.r, s.y + s.r]); }
}
function rectW(g2, b, fill) { const x = b[0] - game.camL, y = GROUND - b[3], w = b[1] - b[0], h = b[3] - b[2]; if (fill) g2.fillRect(x, y, w, h); g2.strokeRect(x, y, w, h); }

function drawHUD(g2) {
  const g = game, p1 = g.p1, p2 = g.p2;
  const bw = 360, bh = 20, top = 26;
  for (const f of [p1, p2]) {
    const left = f.side === 'p1', x = left ? 40 : W - 40 - bw;
    // 틀
    g2.fillStyle = 'rgba(10,4,14,.85)'; g2.fillRect(x - 4, top - 4, bw + 8, bh + 8);
    g2.fillStyle = '#3a1020'; g2.fillRect(x, top, bw, bh);
    const r = f.hp / f.ch.hp, rs = f.hpShow / f.ch.hp;
    g2.fillStyle = '#ff2d4a'; if (left) g2.fillRect(x + bw * (1 - rs), top, bw * rs, bh); else g2.fillRect(x, top, bw * rs, bh);
    const hg = g2.createLinearGradient(0, top, 0, top + bh); const low = r < .3;
    hg.addColorStop(0, low ? '#ff9a4d' : '#ffe96b'); hg.addColorStop(1, low ? '#e0471f' : '#f2a516');
    g2.fillStyle = hg; if (left) g2.fillRect(x + bw * (1 - r), top, bw * r, bh); else g2.fillRect(x, top, bw * r, bh);
    g2.fillStyle = 'rgba(255,255,255,.35)'; if (left) g2.fillRect(x + bw * (1 - r), top + 2, bw * r, 3); else g2.fillRect(x, top + 2, bw * r, 3);
    // 이름
    g2.font = '17px "Black Han Sans", sans-serif'; g2.textBaseline = 'top'; g2.fillStyle = '#fff'; g2.strokeStyle = '#1a0610'; g2.lineWidth = 4;
    const nm = (f.side === 'p1' ? (g.mode === 'watch' ? 'CPU ' : '1P ') : (g.mode === 'cpu' || g.mode === 'watch' ? 'CPU ' : g.mode === 'train' ? '연습 ' : '2P ')) + f.ch.name;
    g2.textAlign = left ? 'left' : 'right'; const nx = left ? x : x + bw;
    g2.strokeText(nm, nx, top + bh + 6); g2.fillText(nm, nx, top + bh + 6);
    // 라운드 승리 표시
    if (g.mode !== 'train') for (let k = 0; k < 2; k++) { const cx = left ? x + bw - 12 - k * 22 : x + 12 + k * 22; g2.beginPath(); g2.arc(cx, top + bh + 16, 7, 0, 7); g2.fillStyle = f.wins > k ? '#ffd23f' : 'rgba(255,255,255,.15)'; g2.fill(); g2.strokeStyle = '#1a0610'; g2.lineWidth = 2; g2.stroke(); }
    // 파워 게이지 (아래)
    const pw = 230, ph = 14, py = H - 34, px = left ? 30 : W - 30 - pw;
    g2.fillStyle = 'rgba(10,4,14,.85)'; g2.fillRect(px - 3, py - 3, pw + 6, ph + 6);
    const stocks = Math.floor(f.power / 100), part = (f.power % 100) / 100;
    g2.fillStyle = '#1d2440'; g2.fillRect(px, py, pw, ph);
    const pg = g2.createLinearGradient(px, 0, px + pw, 0); pg.addColorStop(0, '#36c5ff'); pg.addColorStop(1, '#8cf0ff');
    g2.fillStyle = stocks >= 3 ? '#ffd23f' : pg; const fillW = stocks >= 3 ? pw : pw * part;
    if (left) g2.fillRect(px, py, fillW, ph); else g2.fillRect(px + pw - fillW, py, fillW, ph);
    if (f.maxT > 0) { g2.fillStyle = 'rgba(255,60,120,.85)'; const mw = pw * f.maxT / 600; if (left) g2.fillRect(px, py + ph - 4, mw, 4); else g2.fillRect(px + pw - mw, py + ph - 4, mw, 4); }
    g2.font = '20px "Black Han Sans", sans-serif'; g2.textBaseline = 'middle'; g2.textAlign = left ? 'left' : 'right';
    const sx = left ? px + pw + 12 : px - 12; const txt = (f.maxT > 0 ? 'MAX ' : '') + stocks;
    g2.lineWidth = 4; g2.strokeStyle = '#1a0610'; g2.strokeText(txt, sx, py + ph / 2); g2.fillStyle = stocks ? '#ffd23f' : '#8a90a8'; g2.fillText(txt, sx, py + ph / 2);
    g2.font = '12px "Jua", sans-serif'; g2.fillStyle = '#cfe9ff'; g2.textAlign = left ? 'left' : 'right'; g2.fillText('파워', left ? px : px + pw, py - 11);
  }
  // 시계
  g2.fillStyle = 'rgba(10,4,14,.9)'; g2.fillRect(W / 2 - 34, 14, 68, 50);
  g2.strokeStyle = '#ffd23f'; g2.lineWidth = 2; g2.strokeRect(W / 2 - 34, 14, 68, 50);
  g2.font = '36px "Black Han Sans", sans-serif'; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.fillStyle = '#fff';
  g2.fillText(g.mode === 'train' ? '∞' : String(Math.max(0, Math.ceil(g.roundT / 60))), W / 2, 41);
  // 연습 정보
  if (g.mode === 'train' && g.opt.frameInfo) drawTrainInfo(g2);
}
const ARROW = { 1: '↙', 2: '↓', 3: '↘', 4: '←', 5: '·', 6: '→', 7: '↖', 8: '↑', 9: '↗' };
const BNAME = { A: 'A', B: 'B', C: 'C', D: 'D', ev: '회피', sp: '필살', hy: '초필' };
function drawTrainInfo(g2) {
  const g = game;
  // 입력 기록
  g2.textAlign = 'left'; g2.textBaseline = 'middle';
  const L = g.inputLog; let y = 104;
  g2.fillStyle = 'rgba(10,4,14,.55)'; g2.fillRect(8, 92, 98, Math.min(L.length, 12) * 20 + 10);
  for (let k = L.length - 1, n = 0; k >= 0 && n < 12; k--, n++) {
    const e = L[k]; g2.font = '17px "Black Han Sans", sans-serif'; g2.fillStyle = '#fff'; g2.fillText(ARROW[e.d], 16, y);
    let bx = 38; for (const b of e.b) { const c = { A: '#ff5b6e', B: '#ffd23f', C: '#4dd6ff', D: '#7cff8a' }[b] || '#e7c6ff'; g2.fillStyle = c; g2.font = (b.length > 1 ? 12 : 16) + 'px "Black Han Sans", sans-serif'; g2.fillText(BNAME[b], bx, y); bx += b.length > 1 ? 26 : 14; }
    y += 20;
  }
  // 오른쪽: 마지막 기술·피해·이득
  const lines = [];
  lines.push(['기술', g.lastMove.p1 || '-']);
  if (g.lastHit && g.lastHit.side === 'p1') lines.push([g.lastHit.blocked ? '막힘' : '적중', g.lastHit.dmg + ' 피해']);
  if (g.lastCombo && g.lastCombo.side === 'p1') lines.push(['콤보', g.lastCombo.n + '타 · ' + g.lastCombo.dmg]);
  if (g.adv) lines.push([(g.adv.blocked ? '가드 시 ' : '적중 시 ') + '이득', (g.adv.v > 0 ? '+' : '') + g.adv.v + 'F']);
  const bx = W - 196; g2.fillStyle = 'rgba(10,4,14,.55)'; g2.fillRect(bx - 8, 92, 196, lines.length * 22 + 10);
  let yy = 104; for (const [a, b] of lines) { g2.font = '13px "Jua", sans-serif'; g2.fillStyle = '#ffb3c1'; g2.fillText(a, bx, yy); g2.font = '15px "Jua", sans-serif'; g2.fillStyle = '#fff'; g2.fillText(b, bx + 68, yy); yy += 22; }
}

function render() {
  if (!game) return;
  const g = game;
  ctx.setTransform(cvs.width / W, 0, 0, cvs.height / H, 0, 0);
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  const sh = g.shake ? (rnd() - .5) * g.shake * 2 : 0;
  ctx.save(); ctx.translate(sh, sh * .5);
  drawStage(ctx, g.camX - W / 2, g.tick);
  // 초필살기 암전
  if (g.superT > 0) { ctx.fillStyle = 'rgba(5,0,10,' + (.75 * Math.min(1, (34 - g.superT) / 6 + .3)) + ')'; ctx.fillRect(-20, -20, W + 40, H + 40); const by = g.superBy; if (by) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const rx = by.x - g.camL, ry = GROUND - 110; const rg = ctx.createRadialGradient(rx, ry, 5, rx, ry, 260); rg.addColorStop(0, hexA(by.ch.col, .7)); rg.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = rg; ctx.fillRect(rx - 270, ry - 270, 540, 540); ctx.restore(); } }
  else if (g.p1.mv && g.p1.mv.hyper || g.p2.mv && g.p2.mv.hyper) { ctx.fillStyle = 'rgba(5,0,10,.35)'; ctx.fillRect(-20, -20, W + 40, H + 40); }
  drawShadow(ctx, g.p1, g.p1.x - g.camL); drawShadow(ctx, g.p2, g.p2.x - g.camL);
  drawFx(ctx, true);
  // 공격 중인 쪽을 앞에 그림
  const order = (g.p1.st === 'move' && g.p2.st !== 'move') || g.p2.st === 'hit' || g.p2.st === 'fall' ? [g.p2, g.p1] : [g.p1, g.p2];
  for (const f of order) drawFighter(ctx, f);
  drawShots(ctx);
  drawFx(ctx, false);
  if (g.opt.boxes && g.mode === 'train') drawBoxes(ctx);
  for (const e of floatTxt) { ctx.globalAlpha = 1 - e.t / 40; ctx.font = '22px "Black Han Sans", sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = '#1a0610'; ctx.strokeText(e.txt, e.x - g.camL, GROUND - e.y); ctx.fillStyle = e.col; ctx.fillText(e.txt, e.x - g.camL, GROUND - e.y); ctx.globalAlpha = 1; }
  ctx.restore();
  if (g.superT > 0 && g.superBy) { const by = g.superBy; const k = 1 - g.superT / 34; ctx.save(); ctx.globalAlpha = Math.min(1, k * 4) * (g.superT > 6 ? 1 : g.superT / 6); ctx.font = '44px "Black Han Sans", sans-serif'; ctx.textAlign = by.side === 'p1' ? 'left' : 'right'; ctx.textBaseline = 'middle'; const tx = by.side === 'p1' ? 40 + (1 - Math.min(1, k * 3)) * -120 : W - 40 + (1 - Math.min(1, k * 3)) * 120; ctx.lineWidth = 7; ctx.strokeStyle = '#1a0610'; ctx.strokeText(by.ch.hyName, tx, 150); ctx.fillStyle = by.ch.col2; ctx.fillText(by.ch.hyName, tx, 150); ctx.restore(); }
  drawHUD(ctx);
}

/* 고정 60틱 루프 */
let acc = 0, lastT = 0;
function loop(ts) {
  requestAnimationFrame(loop);
  if (screen === 'viewer') { viewerTick(ts); return; }
  if (!game || screen !== 'play') return;
  if (!lastT) lastT = ts; let dt = Math.min(100, ts - lastT); lastT = ts;
  acc += dt; let n = 0;
  while (acc >= 1000 / 60 && n < 5) { step(); acc -= 1000 / 60; n++; }
  if (n >= 5) acc = 0;
  render();
}

/* ───────── 메뉴/화면 ───────── */
let screen = 'title';
function showScreen(s) {
  screen = s;
  for (const el of document.querySelectorAll('.screen')) el.classList.toggle('hidden', el.id !== 'sc-' + s);
  document.body.dataset.screen = s;
  $('#touchPad').classList.toggle('hidden', !(s === 'play' && (isTouch || touchForced)));
  $('#trainBar').classList.toggle('hidden', !(s === 'play' && game && game.mode === 'train'));
  $('#playBar').classList.toggle('hidden', s !== 'play');
  $('#tbBtn').classList.toggle('hidden', !(game && game.mode === 'train'));
  if (s === 'play') { lastT = 0; acc = 0; resize(); }
  if (s === 'viewer') { resize(); }
}
function togglePause() {
  if (!game) return; game.paused = !game.paused;
  $('#sc-pause').classList.toggle('hidden', !game.paused);
}
const sel = { mode: 'train', p1: 'nk', p2: 'cv', cpuLv: 2 };
function portrait(c, el, flip) {
  const cv = document.createElement('canvas'); cv.width = 240; cv.height = 240; const g2 = cv.getContext('2d');
  g2.imageSmoothingQuality = 'high';
  drawFrame(g2, c, 0, 120, 232, flip ? -1 : 1, { scale: 1.08 });
  el.innerHTML = ''; el.appendChild(cv);
}
function buildSelect() {
  for (const side of ['p1', 'p2']) {
    const box = $('#pick-' + side); box.innerHTML = '';
    for (const c of ['nk', 'cv']) {
      const b = document.createElement('button'); b.className = 'pick' + (sel[side] === c ? ' on' : ''); b.type = 'button';
      b.innerHTML = '<span class="pf"></span><b>' + CH[c].name + '</b><small>' + CH[c].en + '</small>';
      b.style.setProperty('--cc', CH[c].col);
      portrait(c, b.querySelector('.pf'), side === 'p2');
      b.onclick = () => { sel[side] = c; sfx.sel(); buildSelect(); };
      box.appendChild(b);
    }
    $('#info-' + side).textContent = CH[sel[side]].blurb + (side === 'p2' && sel.p1 === sel.p2 ? ' (같은 캐릭터라 2P는 색이 바뀌어요)' : '');
  }
  $('#p2Title').textContent = sel.mode === 'cpu' || sel.mode === 'watch' ? '컴퓨터' : sel.mode === 'train' ? '연습 상대' : '2P';
  $('#cpuRow').classList.toggle('hidden', sel.mode !== 'cpu' && sel.mode !== 'watch');
  for (const b of document.querySelectorAll('[data-lv]')) b.classList.toggle('on', +b.dataset.lv === sel.cpuLv);
  $('#modeName').textContent = { train: '연습 모드', cpu: '컴퓨터와 대전', versus: '2인 대전', watch: '컴퓨터끼리 관전' }[sel.mode];
}
function updateTrainUI() {
  if (!game) return;
  for (const s of document.querySelectorAll('#trainBar select')) s.value = String(game.opt[s.dataset.opt]);
  for (const c of document.querySelectorAll('#trainBar input[type=checkbox]')) c.checked = !!game.opt[c.dataset.opt];
}

/* 기술표 */
function moveListHTML(c) {
  const ch = CH[c];
  const rows = [
    ['이동', '← → 걷기 · →→ 달리기 · ←← 백 스텝 · ↑ 점프 · ↓ 앉기'],
    ['가드', '← 누르고 있기 (서서 가드) · ↙ (앉아 가드)'],
    ['약 펀치 A', 'A'], ['약 킥 B', 'B'], ['강 펀치 C', 'C'], ['강 킥 D', 'D'],
    ['강 어퍼컷 (대공)', '↓ + C'], ['하단 털기 (넘어뜨림)', '↓ + D'], [ch.ovName + ' (중단)', '→ + B'],
    ['역가드 점프 공격', '점프 중 아무 버튼'],
    ['잡기 (' + ch.thName + ')', '가까이서 → + C · 뒤잡기는 ← + C'],
    ['긴급 회피 (구르기)', 'A + B 동시 또는 [회피]'],
    ['필살기 · ' + ch.spName, '↓↘→ + A 또는 C · 또는 [필살] 버튼'],
    ['초필살기 · ' + ch.hyName, '↓↘→↓↘→ + A/C · 또는 [초필] (파워 1칸)'],
    ['MAX 발동', 'C + D (파워 1칸, 10초 동안 공격력 25%↑)'],
    ['가드 캔슬 날려 보내기', '막는 순간 C + D (파워 1칸)'],
    ['콤보 캔슬', '기본기가 맞거나 막힐 때 필살기·초필살기 입력']
  ];
  return '<h3 style="color:' + ch.col + '">' + ch.name + '</h3><table>' + rows.map((r) => '<tr><th>' + r[0] + '</th><td>' + r[1] + '</td></tr>').join('') + '</table>';
}

/* ───────── 동작 보기(뷰어) ───────── */
const VW = { c: 'nk', sub: 0, playing: true, fps: 12, flip: false, frame: 0, last: 0, acc: 0, grid: true, all: false };
function buildViewer() {
  const list = $('#vList'); list.innerHTML = '';
  for (const c of ['nk', 'cv']) { const b = $('#vc-' + c); b.classList.toggle('on', VW.c === c); }
  SUBS[VW.c].subs.forEach((s, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'vitem' + (i === VW.sub ? ' on' : '');
    b.innerHTML = '<b>' + s.ko + '</b><small>' + lvKo(s.lv) + ' · ' + s.fr.length + '프레임</small>';
    b.onclick = () => { VW.sub = i; VW.frame = 0; buildViewer(); };
    list.appendChild(b);
  });
  $('#vFps').value = VW.fps; $('#vFpsT').textContent = VW.fps + ' FPS';
  $('#vPlay').textContent = VW.playing ? '⏸ 멈춤' : '▶ 재생';
}
function lvKo(lv) {
  return { loop: '반복', movement: '이동', invulnerable_strike: '타격 무적', invulnerable_startup: '시작 무적', defense_high_mid: '상단·중단 가드', defense_low_mid: '하단·중단 가드', cancel_burst: '캔슬 발동', high: '상단', mid: '중단', mid_anti_air: '중단·대공', low_knockdown: '하단·다운', unblockable_throw: '가드 불능 잡기', unblockable_back_throw: '가드 불능 뒤잡기', airborne: '공중', overhead_crossup: '중단·역가드', landing: '착지', overhead: '중단', mid_projectile: '장풍', mid_super_vortex: '초필살 소용돌이', mid_multi_hit: '다단 히트', mid_super_beam: '초필살 빔' }[lv] || lv;
}
function viewerTick(ts) {
  const vc = $('#viewCanvas'); const g2 = vc.getContext('2d');
  if (!VW.last) VW.last = ts; const dt = Math.min(200, ts - VW.last); VW.last = ts;
  const s = SUBS[VW.c].subs[VW.sub];
  if (VW.playing) { VW.acc += dt; const per = 1000 / VW.fps; while (VW.acc >= per) { VW.acc -= per; VW.frame = (VW.frame + 1) % s.fr.length; } }
  const w = vc.width, h = vc.height; g2.setTransform(1, 0, 0, 1, 0, 0);
  g2.fillStyle = '#1b0a24'; g2.fillRect(0, 0, w, h);
  const sc = Math.min(w / 440, h / 420); const gx = w / 2, gy = h * .86;
  if (VW.grid) { g2.strokeStyle = 'rgba(255,255,255,.07)'; g2.lineWidth = 1; for (let x = gx % (32 * sc); x < w; x += 32 * sc) { g2.beginPath(); g2.moveTo(x, 0); g2.lineTo(x, h); g2.stroke(); } for (let y = gy % (32 * sc); y < h; y += 32 * sc) { g2.beginPath(); g2.moveTo(0, y); g2.lineTo(w, y); g2.stroke(); } }
  g2.strokeStyle = 'rgba(255,180,200,.6)'; g2.lineWidth = 2; g2.beginPath(); g2.moveTo(0, gy); g2.lineTo(w, gy); g2.stroke();
  g2.fillStyle = 'rgba(0,0,0,.35)'; g2.beginPath(); g2.ellipse(gx, gy + 2, 70 * sc, 12 * sc, 0, 0, 7); g2.fill();
  g2.imageSmoothingQuality = 'high';
  drawFrame(g2, VW.c, s.fr[VW.frame], gx, gy, VW.flip ? -1 : 1, { scale: sc });
  g2.strokeStyle = '#ffd23f'; g2.beginPath(); g2.moveTo(gx - 8, gy); g2.lineTo(gx + 8, gy); g2.moveTo(gx, gy - 8); g2.lineTo(gx, gy + 8); g2.stroke();
  // 프레임 띠
  const strip = $('#vStrip'); if (strip.dataset.key !== VW.c + VW.sub) { strip.dataset.key = VW.c + VW.sub; strip.innerHTML = ''; s.fr.forEach((fi, k) => { const cvv = document.createElement('canvas'); cvv.width = 96; cvv.height = 96; const gg = cvv.getContext('2d'); gg.imageSmoothingQuality = 'high'; drawFrame(gg, VW.c, fi, 48, 95, 1, { scale: .4 }); const b = document.createElement('button'); b.type = 'button'; b.className = 'vf'; b.appendChild(cvv); const n = document.createElement('i'); n.textContent = k + 1; b.appendChild(n); b.onclick = () => { VW.frame = k; VW.playing = false; buildViewer(); }; strip.appendChild(b); }); }
  [...strip.children].forEach((b, k) => b.classList.toggle('on', k === VW.frame));
  $('#vInfo').textContent = SUBS[VW.c].name + ' · ' + s.ko + ' · ' + (VW.frame + 1) + ' / ' + s.fr.length + ' 프레임' + (s.sheet ? ' · ' + s.sheet : '');
}

/* ───────── 터치 조작 ───────── */
const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
let touchForced = false;
function setupTouch() {
  const stick = $('#stick'), knob = $('#knob'); let sid = null, cx = 0, cy = 0;
  const setDir = (dx, dy) => {
    const r = Math.hypot(dx, dy), max = stick.offsetWidth * .42;
    const k = r > max ? max / r : 1; knob.style.transform = 'translate(' + (dx * k) + 'px,' + (dy * k) + 'px)';
    const dead = max * .3; touch.l = dx < -dead ? 1 : 0; touch.r = dx > dead ? 1 : 0; touch.u = dy < -dead * 1.3 ? 1 : 0; touch.d = dy > dead ? 1 : 0;
  };
  stick.addEventListener('pointerdown', (e) => { sid = e.pointerId; stick.setPointerCapture(sid); const r = stick.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; setDir(e.clientX - cx, e.clientY - cy); actx(); });
  stick.addEventListener('pointermove', (e) => { if (e.pointerId === sid) setDir(e.clientX - cx, e.clientY - cy); });
  const end = (e) => { if (e.pointerId !== sid) return; sid = null; knob.style.transform = ''; touch.l = touch.r = touch.u = touch.d = 0; };
  stick.addEventListener('pointerup', end); stick.addEventListener('pointercancel', end);
  for (const b of document.querySelectorAll('[data-k]')) {
    const k = b.dataset.k;
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); touch[k] = 1; touchHit[k] = true; b.classList.add('down'); actx(); });
    const up = () => { touch[k] = 0; b.classList.remove('down'); };
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up);
  }
}

/* ───────── 시작 ───────── */
function init() {
  resize(); setupTouch();
  const base = (document.querySelector('meta[name=bf-assets]') || {}).content || 'bio-fighters/img/';
  loadImages(base, () => {
    $('#loading').classList.add('hidden'); showScreen('title'); buildSelect(); titleArt();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(titleArt);
  }, (p, fn) => { if (p < 0) { $('#loadTxt').textContent = '그림을 불러오지 못했어요: ' + fn; return; } $('#loadBar').style.width = (p * 100) + '%'; });
  requestAnimationFrame(loop);
  // 버튼 연결
  document.querySelectorAll('[data-mode]').forEach((b) => b.onclick = () => { sel.mode = b.dataset.mode; sfx.ok(); actx(); showScreen('select'); buildSelect(); });
  document.querySelectorAll('[data-lv]').forEach((b) => b.onclick = () => { sel.cpuLv = +b.dataset.lv; sfx.sel(); buildSelect(); });
  $('#goViewer').onclick = () => { sfx.ok(); actx(); showScreen('viewer'); buildViewer(); };
  $('#selBack').onclick = () => showScreen('title');
  $('#selGo').onclick = () => { sfx.ok(); newGame({ mode: sel.mode, p1: sel.p1, p2: sel.p2, cpuLv: sel.cpuLv }); };
  $('#pauseBtn').onclick = togglePause;
  $('#resume').onclick = togglePause;
  $('#toSelect').onclick = () => { game.running = false; game.paused = false; $('#sc-pause').classList.add('hidden'); showScreen('select'); buildSelect(); };
  $('#toTitle').onclick = () => { game.running = false; game.paused = false; $('#sc-pause').classList.add('hidden'); showScreen('title'); };
  $('#resAgain').onclick = () => newGame({ mode: game.mode, p1: game.p1.c, p2: game.p2.c, cpuLv: game.opt.cpuLv });
  $('#resSelect').onclick = () => { showScreen('select'); buildSelect(); };
  $('#resTitle2').onclick = () => showScreen('title');
  const openMoves = (c) => { $('#mlBody').innerHTML = moveListHTML(c || (game ? game.p1.c : sel.p1)) + '<div class="ml-sep"></div>' + moveListHTML((game ? game.p2.c : sel.p2) === (c || (game ? game.p1.c : sel.p1)) ? (c === 'nk' ? 'cv' : 'nk') : (game ? game.p2.c : sel.p2)); $('#sc-moves').classList.remove('hidden'); };
  $('#movesBtn').onclick = () => { if (game && game.running && !game.paused) togglePause(); openMoves(); };
  $('#movesBtn2').onclick = () => openMoves('nk');
  $('#mlClose').onclick = () => $('#sc-moves').classList.add('hidden');
  $('#keysBtn').onclick = () => $('#sc-keys').classList.remove('hidden');
  $('#keysClose').onclick = () => $('#sc-keys').classList.add('hidden');
  $('#tbBtn').onclick = () => document.body.classList.toggle('tbOpen');
  $('#touchToggle').onclick = () => { touchForced = !touchForced; showScreen(screen); };
  $('#sndBtn').onclick = () => { SND.on = !SND.on; $('#sndBtn').textContent = SND.on ? '🔊' : '🔇'; };
  // 연습 설정
  document.querySelectorAll('#trainBar select').forEach((s) => s.onchange = () => { game.opt[s.dataset.opt] = s.value; if (s.dataset.opt === 'dummy') { game.p2.ai = null; game.p2.cpuLv = 2; } s.blur(); });
  document.querySelectorAll('#trainBar input[type=checkbox]').forEach((c) => c.onchange = () => { game.opt[c.dataset.opt] = c.checked; c.blur(); });
  $('#tReset').onclick = () => { resetPositions(); game.adv = null; game.lastHit = null; game.lastCombo = null; };
  $('#tRec').onclick = () => { const r = game.rec; if (!r.on) { r.on = true; r.play = false; r.data = []; $('#tRec').textContent = '■ 녹화 끝'; } else { r.on = false; $('#tRec').textContent = '● 녹화'; } };
  $('#tPlay').onclick = () => { const r = game.rec; if (!r.data.length) return; r.on = false; r.play = !r.play; r.i = 0; game.opt.dummy = r.play ? 'record' : 'stand'; $('#tRec').textContent = '● 녹화'; $('#tPlay').textContent = r.play ? '■ 재생 끝' : '▶ 재생'; updateTrainUI(); };
  // 뷰어
  $('#vc-nk').onclick = () => { VW.c = 'nk'; VW.sub = 0; VW.frame = 0; buildViewer(); };
  $('#vc-cv').onclick = () => { VW.c = 'cv'; VW.sub = 0; VW.frame = 0; buildViewer(); };
  $('#vPlay').onclick = () => { VW.playing = !VW.playing; buildViewer(); };
  $('#vPrev').onclick = () => { const s = SUBS[VW.c].subs[VW.sub]; VW.playing = false; VW.frame = (VW.frame + s.fr.length - 1) % s.fr.length; buildViewer(); };
  $('#vNext').onclick = () => { const s = SUBS[VW.c].subs[VW.sub]; VW.playing = false; VW.frame = (VW.frame + 1) % s.fr.length; buildViewer(); };
  $('#vFlip').onclick = () => { VW.flip = !VW.flip; };
  $('#vFps').oninput = (e) => { VW.fps = +e.target.value; $('#vFpsT').textContent = VW.fps + ' FPS'; };
  $('#vBack').onclick = () => showScreen('title');
  $('#vTry').onclick = () => { sel.mode = 'train'; sel.p1 = VW.c; sel.p2 = VW.c === 'nk' ? 'cv' : 'nk'; newGame({ mode: 'train', p1: sel.p1, p2: sel.p2 }); };
}
function titleArt() {
  const el = $('#titleArt'); if (!el) return; el.innerHTML = '';
  const cv = document.createElement('canvas'); cv.width = 760; cv.height = 300; const g2 = cv.getContext('2d'); g2.imageSmoothingQuality = 'high';
  drawFrame(g2, 'nk', F(4, 7), 250, 292, 1, { scale: .78 });
  drawFrame(g2, 'cv', F(4, 7), 510, 292, -1, { scale: .78 });
  g2.font = '64px "Black Han Sans", sans-serif'; g2.textAlign = 'center'; g2.textBaseline = 'middle';
  g2.lineWidth = 8; g2.strokeStyle = '#3b0018'; g2.strokeText('VS', 380, 70); g2.fillStyle = '#ffd23f'; g2.fillText('VS', 380, 70);
  el.appendChild(cv);
}
window.BF = { get game() { return game; }, MV, CH, newGame, step, render, showScreen, sel, resetPositions, F };
init();
})();
