// 바이오 오빗: 화면 그리기 · 발사 조작 · 반응형 배치 · 도감 · 설정 · 게임 오버 · 사이트 연동(목표·랭킹·토너먼트)
import { World, CFG, LEVELS, radiusOf, launchK } from './physics.js';
import { CELLS, sprite, prepareAll, PX } from './cells.js';

const GAME_ID = 'bio-orbit';
const cv = document.getElementById('cv'), g = cv.getContext('2d');
const $ = id => document.getElementById(id);
const Q = new URLSearchParams(location.search);
const world = new World();
let W = 0, H = 0, dpr = 1, S = 1, portrait = false, fieldX = 0, fieldY = 0;   // 화면 배치
let launch = { x: -720, y: 0 };                                                // 발사대 (접시 기준)
let firstNow = new Set();   // 이번 판에 도감에 처음 오른 단계
let loaded = null, nextLv = 1, reloadT = 0, aim = null, swapLeft = 1, shake = 0, flash = 0;
const MAXPULL = 170, POWER = 6.5;
const fx = [], stars = [];

// ---------- 저장 (기기 안)
const load = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
let best = +load('bioOrbitBest', 0) || 0;
const stat = Object.assign({ best: 0, top: 0, games: 0, births: 0 }, load('bioOrbitStat', {}));
const book = new Set(load('bioOrbitBook', []));                      // 도감에 등록된 단계
const SET = Object.assign({ sfx: 1, bgm: 1, vib: 1, guide: 1 }, load('bioOrbitSet', {}));

// ---------- 배치: 가로 1600×900 / 세로 900×1600 기준으로 비율 맞춤
function layout() {
  dpr = Math.min(2, devicePixelRatio || 1);
  W = innerWidth; H = innerHeight;
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  cv.style.width = W + 'px'; cv.style.height = H + 'px';
  portrait = H > W * 1.05;
  const bw = portrait ? 900 : 1600, bh = portrait ? 1600 : 900;
  S = Math.min(W / bw, H / bh);
  const ox = (W - bw * S) / 2, oy = (H - bh * S) / 2;
  if (portrait) { fieldX = ox + 450 * S; fieldY = oy + 600 * S; launch = { x: 0, y: 580 }; }
  else { fieldX = ox + 1020 * S; fieldY = oy + 450 * S; launch = { x: -580, y: 0 }; }
  document.body.classList.toggle('portrait', portrait);
  if (loaded) { loaded.x = launch.x; loaded.y = launch.y; }
  stars.length = 0;
  for (let i = 0; i < 90; i++) stars.push({ x: Math.random() * W, y: Math.random() * H, s: Math.random() < 0.15 ? 2 : 1, p: Math.random() * 6.28 });
}
const sx = x => fieldX + x * S, sy = y => fieldY + y * S;

// ---------- 소리: 짧은 효과음 + 8비트 배경음악
let ac = null, master = null, bgmGain = null;
function audio() {
  if (!ac) {
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = ac.createGain(); master.gain.value = 1; master.connect(ac.destination);
      bgmGain = ac.createGain(); bgmGain.gain.value = SET.bgm ? 0.5 : 0; bgmGain.connect(master);
    } catch (e) { return null; }
  }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}
function tone(f, d = 0.12, type = 'square', vol = 0.06, slide = 0, when = 0, out = null) {
  if (!out && !SET.sfx) return;
  const a = audio(); if (!a) return;
  try {
    const o = a.createOscillator(), v = a.createGain(), t = a.currentTime + when;
    o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, f * slide), t + d);
    v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(v).connect(out || master); o.start(t); o.stop(t + d + 0.02);
  } catch (e) {}
}
// 배경음악: 느긋한 4마디 반복 (베이스 + 아르페지오), 미리 0.3초씩 예약
const BGM = { step: 0, next: 0, timer: 0 };
const CH = [[57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 67], [52, 55, 59, 64]];   // Am7 · Fmaj7 · G · Em
const mf = n => 440 * Math.pow(2, (n - 69) / 12);
function bgmTick() {
  if (!ac || !SET.bgm || document.hidden) return;
  const spb = 0.2;   // 8분음표 길이
  if (BGM.next < ac.currentTime) BGM.next = ac.currentTime + 0.05;
  while (BGM.next < ac.currentTime + 0.3) {
    const s = BGM.step, ch = CH[Math.floor(s / 16) % 4], w = BGM.next - ac.currentTime;
    if (s % 4 === 0) tone(mf(ch[0] - 24), 0.36, 'triangle', 0.09, 0, w, bgmGain);
    const ar = [0, 1, 2, 3, 2, 1, 2, 3][s % 8];
    tone(mf(ch[ar] + (s % 16 >= 8 ? 12 : 0)), 0.14, 'square', 0.018, 0, w, bgmGain);
    if (s % 32 === 30) tone(mf(ch[3] + 12), 0.3, 'triangle', 0.03, 0, w, bgmGain);
    BGM.step++; BGM.next += spb;
  }
}
function startBgm() { if (!BGM.timer) BGM.timer = setInterval(bgmTick, 90); }
const vib = ms => { if (SET.vib && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) {} };

// ---------- 다음 세포 · 바꾸기
function pick() { const w = [5, 4, 3, 2, 1], s = Math.random() * 15; let a = 0; for (let i = 0; i < 5; i++) { a += w[i]; if (s < a) return i + 1; } return 1; }
function reload() { loaded = { lv: nextLv, x: launch.x, y: launch.y }; meet(loaded.lv, false); nextLv = pick(); drawNext(); }
function paintTo(c, lv, fill = 0.8, maxK = 4) {
  const x = c.getContext('2d'), sp = sprite(lv).canvas;
  x.clearRect(0, 0, c.width, c.height); x.imageSmoothingEnabled = false;
  const k = Math.min(c.width * fill / sp.width, maxK); x.drawImage(sp, (c.width - sp.width * k) / 2, (c.height - sp.height * k) / 2, sp.width * k, sp.height * k);
}
function drawNext() { paintTo($('nextCv'), nextLv); $('nextName').textContent = CELLS[nextLv].name; $('swapTag').hidden = !swapLeft; }
function swap() {
  if (!swapLeft || !loaded || world.over || aim) return;
  [loaded.lv, nextLv] = [nextLv, loaded.lv]; swapLeft = 0; drawNext();
  tone(660, 0.08, 'square', 0.05, 1.5); tone(880, 0.1, 'square', 0.04, 0.7, 0.06);
}
$('nextBox').addEventListener('click', swap);

// ---------- 도감 · 알림
function meet(lv, loud) {
  if (book.has(lv)) return;
  book.add(lv); save('bioOrbitBook', [...book].sort((a, b) => a - b));
  if (loud) firstNow.add(lv);
  if (loud) toast(lv, '처음 만든 세포! ' + CELLS[lv].name, CELLS[lv].info);
}
let toastT = 0;
function toast(lv, t, d) {
  paintTo($('toastCv'), lv, 0.9, 6); $('toastT').textContent = t; $('toastD').textContent = d;
  $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), 3200);
}
function openBook() {
  $('bookCnt').textContent = `${book.size}/${LEVELS}`;
  $('bookGrid').innerHTML = CELLS.slice(1).map((c, i) => { const lv = i + 1, on = book.has(lv);
    return `<div class="bk ${on ? '' : 'lock'}"><canvas width="46" height="46" data-lv="${lv}"></canvas><div><b>${lv}. ${on ? c.name : '???'}</b><small>${on ? c.info : '아직 만나지 못한 세포예요'}</small></div></div>`; }).join('');
  $('bookGrid').querySelectorAll('canvas').forEach(c => paintTo(c, +c.dataset.lv, 0.95, 6));
  $('book').hidden = false;
}

// ---------- 설정
function syncSet() {
  document.querySelectorAll('.sw').forEach(b => b.setAttribute('aria-pressed', SET[b.dataset.k] ? 'true' : 'false'));
  if (bgmGain) bgmGain.gain.value = SET.bgm ? 0.5 : 0;
}
document.querySelectorAll('.sw').forEach(b => b.addEventListener('click', () => {
  SET[b.dataset.k] = SET[b.dataset.k] ? 0 : 1; save('bioOrbitSet', SET); syncSet();
  if (b.dataset.k === 'bgm' && SET.bgm) { audio(); startBgm(); }
  if (b.dataset.k === 'vib' && SET.vib) vib(30);
  if (b.dataset.k === 'sfx' && SET.sfx) tone(660, 0.08);
}));
const anyOpen = () => !$('book').hidden || !$('set').hidden;
document.querySelectorAll('.md [data-close]').forEach(b => b.addEventListener('click', () => { b.closest('.md').hidden = true; }));
document.querySelectorAll('.md').forEach(m => m.addEventListener('click', e => { if (e.target === m && m.id !== 'over') m.hidden = true; }));

// ---------- 조작: 아무 데나 누르고 당겼다 놓기 (새총)
cv.addEventListener('pointerdown', e => {
  audio(); startBgm();
  if (world.over || !loaded || reloadT > 0 || anyOpen()) return;
  cv.setPointerCapture(e.pointerId);
  aim = { id: e.pointerId, x0: e.clientX, y0: e.clientY, dx: 0, dy: 0 };
});
cv.addEventListener('pointermove', e => {
  if (!aim || e.pointerId !== aim.id) return;
  let dx = (e.clientX - aim.x0) / S, dy = (e.clientY - aim.y0) / S;
  const d = Math.hypot(dx, dy); if (d > MAXPULL) { dx *= MAXPULL / d; dy *= MAXPULL / d; }
  aim.dx = dx; aim.dy = dy;
});
const release = e => {
  if (!aim || e.pointerId !== aim.id) return;
  const { dx, dy } = aim; aim = null;
  if (Math.hypot(dx, dy) < 14 || world.over) return;          // 살짝 누른 건 취소
  const pw = POWER * launchK(loaded.lv);
  world.add(loaded.lv, launch.x, launch.y, -dx * pw, -dy * pw, true);
  tone(520, 0.1, 'square', 0.05, 1.8); tone(260, 0.14, 'triangle', 0.05, 0.6);
  loaded = null; reloadT = 0.55;
};
cv.addEventListener('pointerup', release); cv.addEventListener('pointercancel', e => { if (aim && e.pointerId === aim.id) aim = null; });
addEventListener('keydown', e => {
  if (e.code === 'Space') { e.preventDefault(); if (!anyOpen()) swap(); }
  else if (e.code === 'Escape') { $('book').hidden = true; $('set').hidden = true; }
  else if (e.code === 'KeyR' && !anyOpen() && !e.ctrlKey && !e.metaKey) restart();
});

// ---------- 효과
function burst(x, y, lv, n = 18) {
  const pal = CELLS[lv].pal, r = radiusOf(lv);
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = 80 + Math.random() * 220; fx.push({ k: 'p', x: x + Math.cos(a) * r * 0.5, y: y + Math.sin(a) * r * 0.5, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: pal[1 + (i % 3)], t: 0, life: 0.5 + Math.random() * 0.4, s: PX * (1 + (Math.random() < 0.3)) }); }
  fx.push({ k: 'ring', x, y, r: r, t: 0, life: 0.45, c: pal[3] });
}
function popText(x, y, txt, c) { fx.push({ k: 'txt', x, y, txt, c, t: 0, life: 0.9 }); }

// ---------- 그리기
function drawSprite(lv, x, y, a, scale = 1) {
  const sp = sprite(lv), sz = sp.size * S * scale;
  g.save(); g.translate(sx(x), sy(y)); g.rotate(a); g.drawImage(sp.canvas, -sz / 2, -sz / 2, sz, sz); g.restore();
}
function pixelRing(cx, cy, r, color, step, size, phase = 0) {   // 점선 픽셀 고리
  const n = Math.max(12, Math.round(2 * Math.PI * r / step));
  g.fillStyle = color;
  for (let i = 0; i < n; i++) { const t = i / n * 6.283 + phase; g.fillRect(Math.round(cx + Math.cos(t) * r - size / 2), Math.round(cy + Math.sin(t) * r - size / 2), size, size); }
}
let T = 0;
function render() {
  const kx = shake ? (Math.random() - 0.5) * shake * 14 * S : 0, ky = shake ? (Math.random() - 0.5) * shake * 14 * S : 0;
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.imageSmoothingEnabled = false;
  // 배경
  g.fillStyle = '#12131c'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#171927'; g.beginPath(); g.arc(W * 0.92 + Math.sin(T * 0.05) * 40, H * 0.08, Math.max(W, H) * 0.55, 0, 6.283); g.fill();
  for (const s of stars) { g.globalAlpha = 0.35 + 0.35 * Math.sin(T * 1.3 + s.p); g.fillStyle = '#cfe8ff'; g.fillRect(Math.round(s.x), Math.round(s.y), s.s, s.s); }
  g.globalAlpha = 1;
  g.setTransform(dpr, 0, 0, dpr, kx * dpr, ky * dpr);
  // 배양 접시 (중력장): 바깥 경계 + 안쪽 영역
  const R = CFG.R * S, cx = fieldX, cy = fieldY, dg = world.danger;
  const grd = g.createRadialGradient(cx, cy, R * 0.25, cx, cy, R * 1.12);
  grd.addColorStop(0, 'rgba(46,190,170,0.04)'); grd.addColorStop(0.75, 'rgba(46,190,170,0.10)'); grd.addColorStop(0.93, `rgba(${80 + dg * 170},${190 - dg * 140},${170 - dg * 120},0.30)`); grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd; g.beginPath(); g.arc(cx, cy, R * 1.12, 0, 6.283); g.fill();
  const ps = Math.max(2, Math.round(PX * S));
  pixelRing(cx, cy, R, dg > 0.05 ? `rgba(255,${120 - dg * 80},${110 - dg * 80},${0.5 + 0.5 * Math.abs(Math.sin(T * (4 + dg * 10)))})` : 'rgba(120,235,210,0.55)', ps * 3, ps, T * 0.05);
  pixelRing(cx, cy, R * 0.55, 'rgba(120,235,210,0.12)', ps * 5, ps, -T * 0.08);
  // 핵 (숨 쉬는 흰 고리)
  const cr = CFG.coreR * S * (1 + 0.05 * Math.sin(T * 2.2));
  g.fillStyle = '#0c0d14'; g.beginPath(); g.arc(cx, cy, cr, 0, 6.283); g.fill();
  pixelRing(cx, cy, cr, '#f4fbff', ps * 1.2, ps); pixelRing(cx, cy, cr - ps, 'rgba(244,251,255,0.35)', ps * 2, ps);
  // 세포들
  for (const b of world.bodies) {
    const sc = 1 + b.pop * 0.18;
    drawSprite(b.lv, b.x, b.y, b.a, sc);
    if (b.out > 0.05) {   // 밖에서 버티는 중: 남은 시간 고리
      const k = 1 - b.out / CFG.outLimit; g.strokeStyle = `rgba(255,90,90,${0.6 + 0.4 * Math.sin(T * 14)})`; g.lineWidth = ps;
      g.beginPath(); g.arc(sx(b.x), sy(b.y), (b.r + 6) * S, -Math.PI / 2, -Math.PI / 2 + k * 6.283); g.stroke();
    }
  }
  // 발사대
  const lx = sx(launch.x), ly = sy(launch.y);
  g.fillStyle = 'rgba(46,190,170,0.10)'; g.beginPath(); g.arc(lx, ly, 70 * S, 0, 6.283); g.fill();
  pixelRing(lx, ly, MAXPULL * 0.55 * S, 'rgba(200,240,235,0.45)', ps * 4, ps, T * 0.4);
  if (loaded) {
    let ox = 0, oy = 0;
    if (aim) {
      ox = aim.dx; oy = aim.dy;
      if (SET.guide) {   // 길잡이 점선 (중력 반영)
        const pts = world.predict(launch.x, launch.y, -aim.dx * POWER * launchK(loaded.lv), -aim.dy * POWER * launchK(loaded.lv), 10, 0.07);
        pts.forEach(([x, y], i) => { const s = Math.max(2, Math.round((4.5 - i * 0.28) * S * 1.4)); g.globalAlpha = 1 - i * 0.07; g.fillStyle = '#e8f4ff'; g.fillRect(Math.round(sx(x) - s / 2), Math.round(sy(y) - s / 2), s, s); });
        g.globalAlpha = 1;
      }
      // 줄 + 손잡이
      const hx = sx(launch.x + ox), hy = sy(launch.y + oy);
      g.strokeStyle = '#e8f4ff'; g.lineWidth = Math.max(2, ps * 0.8); g.beginPath(); g.moveTo(lx, ly); g.lineTo(hx, hy); g.stroke();
      g.lineWidth = Math.max(2, ps); g.beginPath(); g.arc(hx, hy, 16 * S, 0, 6.283); g.stroke();
    }
    const t = reloadT > 0 ? 0 : 1;
    drawSprite(loaded.lv, launch.x + ox * 0.15, launch.y + oy * 0.15, Math.sin(T * 1.5) * 0.08, 0.6 + 0.4 * t);
  }
  // 효과
  for (const f of fx) {
    const k = f.t / f.life;
    if (f.k === 'p') { g.globalAlpha = 1 - k; g.fillStyle = f.c; const s = Math.max(2, f.s * S); g.fillRect(Math.round(sx(f.x) - s / 2), Math.round(sy(f.y) - s / 2), s, s); }
    else if (f.k === 'ring') { g.globalAlpha = 1 - k; pixelRing(sx(f.x), sy(f.y), (f.r + k * 60) * S, f.c, ps * 2, ps); }
    else if (f.k === 'txt') { g.globalAlpha = 1 - k * k; g.fillStyle = f.c; g.font = `900 ${Math.round(Math.max(14, 30 * S))}px system-ui,sans-serif`; g.textAlign = 'center'; g.strokeStyle = '#000'; g.lineWidth = 4; g.strokeText(f.txt, sx(f.x), sy(f.y) - k * 40 * S); g.fillText(f.txt, sx(f.x), sy(f.y) - k * 40 * S); }
  }
  g.globalAlpha = 1;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (flash > 0) { g.globalAlpha = Math.min(0.7, flash); g.fillStyle = '#fff6d0'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
}

// ---------- 진행
function handleEvents() {
  for (const e of world.events) {
    if (e.type === 'merge') {
      burst(e.x, e.y, e.lv, 12 + e.lv * 2); popText(e.x, e.y, '+' + e.pts + (e.combo ? ` ×${(1 + 0.5 * Math.min(4, e.combo)).toFixed(1)}` : ''), CELLS[e.lv].pal[3]);
      tone(220 * Math.pow(1.122, e.lv), 0.16, 'square', 0.05, 1.5); if (e.lv >= 8) tone(110 * Math.pow(1.122, e.lv), 0.35, 'triangle', 0.06, 1.2);
      if (e.lv >= 6) { shake = Math.max(shake, 0.25 + (e.lv - 6) * 0.12); vib(e.lv >= 9 ? 40 : 18); }
      meet(e.lv, true);
    } else if (e.type === 'birth') {
      burst(e.x, e.y, 11, 60); popText(e.x, e.y, '생명 탄생! +' + e.pts, '#ffe08a'); [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.25, 'square', 0.05, 0, i * 0.09));
      flash = 0.9; shake = 1; vib([40, 40, 80]);
      toast(11, '생명 탄생!', '수정란 두 개가 만나 새로운 생명이 시작됐어요. 큰 보너스!');
    } else if (e.type === 'over') gameOver();
  }
  world.events.length = 0;
}
const topLevel = () => { let t = 0; for (let lv = 1; lv <= LEVELS; lv++) if (world.made[lv]) t = lv; return t; };
function gameOver() {
  aim = null; loaded = null;
  tone(300, 0.5, 'sawtooth', 0.06, 0.3); vib([60, 50, 120]);
  render();   // 끝난 순간의 접시를 한 장 찍어 둠
  const snap = $('goSnap'), sg = snap.getContext('2d'), half = CFG.R * 1.12 * S;
  sg.fillStyle = '#0d0e16'; sg.fillRect(0, 0, snap.width, snap.height);
  sg.drawImage(cv, (fieldX - half) * dpr, (fieldY - half) * dpr, half * 2 * dpr, half * 2 * dpr, 0, 0, snap.width, snap.height);
  const sc = world.score, isBest = sc > best && sc > 0, top = topLevel();
  if (isBest) { best = sc; save('bioOrbitBest', best); }
  stat.games++; stat.best = Math.max(stat.best, sc); stat.top = Math.max(stat.top, top); stat.births += world.births; save('bioOrbitStat', stat);
  $('goScore').textContent = sc.toLocaleString('ko-KR'); $('goBest').textContent = best.toLocaleString('ko-KR'); $('goNew').hidden = !isBest;
  $('goMade').innerHTML = CELLS.slice(1).map((c, i) => { const lv = i + 1, n = world.made[lv];
    return `<span class="${n ? '' : 'zero'}" title="${c.name}"><canvas data-lv="${lv}" width="34" height="34"></canvas>×${String(n).padStart(2, '0')}${firstNow.has(lv) ? '<i>NEW</i>' : ''}</span>`; }).join('')
    + `<span title="생명 탄생"><b style="font-size:20px;line-height:34px">✦</b>×${String(world.births).padStart(2, '0')}</span>`;
  $('goMade').querySelectorAll('canvas').forEach(c => paintTo(c, +c.dataset.lv, 0.95, 6));
  const msg = [];
  if (isBest) msg.push('새 최고 기록!');
  if (firstNow.size) msg.push('처음 만든 세포: ' + [...firstNow].map(l => CELLS[l].name).join(', '));
  if (top) msg.push('이번 판 최고 단계: ' + CELLS[top].name);
  $('goMsg').textContent = msg.join(' · ');
  $('over').hidden = false;
  // 사이트 목표 · 랭킹 · 토너먼트 (goal.js / rank.js)
  setTimeout(() => {
    if (!window.BioGoal || Q.get('gallery')) return;
    const rec = `${sc.toLocaleString('ko-KR')}점`;
    BioGoal.result(GAME_ID, sc, { text: `${rec} · 최고 ${top ? CELLS[top].name : '없음'}`,
      rank: { v: BioGoal.key([[sc, 1e7, 1], [top, 12, 1]]), f: { score: sc, top: top ? `${top}. ${CELLS[top].name}` : '-', eggs: world.made[LEVELS] + world.births * 2, rec } } });
  }, 900);
}
function restart() {
  world.reset(); fx.length = 0; aim = null; swapLeft = 1; shake = 0; flash = 0; firstNow = new Set();
  nextLv = pick(); reload(); reloadT = 0; $('over').hidden = true;
  document.querySelectorAll('.bg-res').forEach(el => el.remove());   // 목표 결과 카드가 남아 있으면 닫기
}

let last = 0, acc = 0;
function frame(t) {
  const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t; T += dt;
  if (!anyOpen()) { acc += dt; while (acc >= CFG.dt) { world.step(CFG.dt); acc -= CFG.dt; } }
  if (reloadT > 0) { reloadT -= dt; if (reloadT <= 0 && !world.over) reload(); }
  for (const f of fx) { f.t += dt; if (f.k === 'p') { f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= 0.92; f.vy *= 0.92; } }
  for (let i = fx.length - 1; i >= 0; i--) if (fx[i].t >= fx[i].life) fx.splice(i, 1);
  shake = Math.max(0, shake - dt * 2.5); flash = Math.max(0, flash - dt * 1.6);
  handleEvents();
  $('score').textContent = world.score.toLocaleString('ko-KR'); $('best').textContent = Math.max(best, world.score).toLocaleString('ko-KR');
  if (!world.over) render();
  requestAnimationFrame(frame);
}

// ---------- 시작
addEventListener('resize', layout);
const goHub = () => { location.href = '../index.html'; };
$('btnRe').onclick = restart; $('goRe').onclick = restart;
$('btnExit').onclick = goHub; $('goExit').onclick = goHub;
$('btnBook').onclick = openBook;
$('btnSet').onclick = $('goSet').onclick = () => { syncSet(); $('set').hidden = false; };
$('goRank').onclick = () => { location.href = '../index.html?rank=' + GAME_ID; };
document.addEventListener('visibilitychange', () => { if (document.hidden && ac) ac.suspend(); else if (ac) ac.resume(); });
prepareAll(); layout(); syncSet(); nextLv = pick(); reload();
// 시험용: ?dev=1 이면 숫자 키(1~9, 0=10, -=11)로 세포를 바로 넣음 · ?gallery=1 이면 11종 전시
if (Q.get('dev')) addEventListener('keydown', e => { const m = { Digit0: 10, Minus: 11 }; const lv = m[e.code] || (/^Digit[1-9]$/.test(e.code) ? +e.code.slice(5) : 0); if (lv) { const a = Math.random() * 6.28; world.add(lv, Math.cos(a) * 280, Math.sin(a) * 280); } });
if (Q.get('gallery')) { reloadT = 1e9; loaded = null; for (let lv = 1; lv <= LEVELS; lv++) { const a = (lv - 1) / LEVELS * 6.283; world.add(lv, Math.cos(a) * 210, Math.sin(a) * 210); } CFG.G = 0; }
window.BO = { world, CFG, restart, gameOver };
requestAnimationFrame(frame);
