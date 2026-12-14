// 바이오 오빗: 화면 그리기 · 발사 조작 · 반응형 배치 (1~2단계 시제품)
import { World, CFG, LEVELS, radiusOf } from './physics.js';
import { CELLS, sprite, prepareAll, PX } from './cells.js';

const cv = document.getElementById('cv'), g = cv.getContext('2d');
const $ = id => document.getElementById(id);
const Q = new URLSearchParams(location.search);
const world = new World();
let W = 0, H = 0, dpr = 1, S = 1, portrait = false, fieldX = 0, fieldY = 0;   // 화면 배치
let launch = { x: -720, y: 0 };                                                // 발사대 (접시 기준)
let loaded = null, nextLv = 1, reloadT = 0, aim = null, best = +(localStorage.getItem('bioOrbitBest') || 0);
const MAXPULL = 170, POWER = 5.4;
const fx = [], stars = [];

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
  if (portrait) { fieldX = ox + 450 * S; fieldY = oy + 600 * S; launch = { x: 0, y: 760 }; }
  else { fieldX = ox + 1060 * S; fieldY = oy + 450 * S; launch = { x: -730, y: 0 }; }
  document.body.classList.toggle('portrait', portrait);
  if (loaded) { loaded.x = launch.x; loaded.y = launch.y; }
  stars.length = 0;
  for (let i = 0; i < 90; i++) stars.push({ x: Math.random() * W, y: Math.random() * H, s: Math.random() < 0.15 ? 2 : 1, p: Math.random() * 6.28 });
}
const sx = x => fieldX + x * S, sy = y => fieldY + y * S;
const wx = px => (px - fieldX) / S, wy = py => (py - fieldY) / S;

// ---------- 소리 (짧은 신시사이저)
let ac = null;
function tone(f, d = 0.12, type = 'square', vol = 0.06, slide = 0) {
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime;
    o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, f * slide), t + d);
    v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(v).connect(ac.destination); o.start(t); o.stop(t + d + 0.02);
  } catch (e) {}
}

// ---------- 다음 세포
function pick() { const w = [5, 4, 3, 2, 1], s = Math.random() * 15; let a = 0; for (let i = 0; i < 5; i++) { a += w[i]; if (s < a) return i + 1; } return 1; }
function reload() { loaded = { lv: nextLv, x: launch.x, y: launch.y }; nextLv = pick(); drawNext(); }
function drawNext() {
  const c = $('nextCv'), x = c.getContext('2d'), sp = sprite(nextLv).canvas;
  x.clearRect(0, 0, c.width, c.height); x.imageSmoothingEnabled = false;
  const k = Math.min(c.width * 0.8 / sp.width, 4); x.drawImage(sp, (c.width - sp.width * k) / 2, (c.height - sp.height * k) / 2, sp.width * k, sp.height * k);
  $('nextName').textContent = CELLS[nextLv].name;
}

// ---------- 조작: 아무 데나 누르고 당겼다 놓기 (새총)
cv.addEventListener('pointerdown', e => {
  if (world.over || !loaded || reloadT > 0) return;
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
  if (Math.hypot(dx, dy) < 14) return;                     // 살짝 누른 건 취소
  world.add(loaded.lv, launch.x, launch.y, -dx * POWER, -dy * POWER, true);
  tone(520, 0.1, 'square', 0.05, 1.8); tone(260, 0.14, 'triangle', 0.05, 0.6);
  loaded = null; reloadT = 0.55;
};
cv.addEventListener('pointerup', release); cv.addEventListener('pointercancel', e => { if (aim && e.pointerId === aim.id) aim = null; });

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
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.imageSmoothingEnabled = false;
  // 배경
  g.fillStyle = '#12131c'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#171927'; g.beginPath(); g.arc(W * 0.92, H * 0.08, Math.max(W, H) * 0.55, 0, 6.283); g.fill();
  for (const s of stars) { g.globalAlpha = 0.35 + 0.35 * Math.sin(T * 1.3 + s.p); g.fillStyle = '#cfe8ff'; g.fillRect(Math.round(s.x), Math.round(s.y), s.s, s.s); }
  g.globalAlpha = 1;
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
      // 길잡이 점선 (중력 반영)
      const pts = world.predict(launch.x, launch.y, -aim.dx * POWER, -aim.dy * POWER, 10, 0.07);
      pts.forEach(([x, y], i) => { const s = Math.max(2, Math.round((4.5 - i * 0.28) * S * 1.4)); g.globalAlpha = 1 - i * 0.07; g.fillStyle = '#e8f4ff'; g.fillRect(Math.round(sx(x) - s / 2), Math.round(sy(y) - s / 2), s, s); });
      g.globalAlpha = 1;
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
}

// ---------- 진행
function handleEvents() {
  for (const e of world.events) {
    if (e.type === 'merge') {
      burst(e.x, e.y, e.lv, 12 + e.lv * 2); popText(e.x, e.y, '+' + e.pts + (e.combo ? ` ×${(1 + 0.5 * Math.min(4, e.combo)).toFixed(1)}` : ''), CELLS[e.lv].pal[3]);
      tone(220 * Math.pow(1.122, e.lv), 0.16, 'square', 0.05, 1.5); if (e.lv >= 8) tone(110 * Math.pow(1.122, e.lv), 0.35, 'triangle', 0.06, 1.2);
    } else if (e.type === 'birth') {
      burst(e.x, e.y, 11, 60); popText(e.x, e.y, '생명 탄생! +' + e.pts, '#ffe08a'); [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.25, 'square', 0.05), i * 90));
    } else if (e.type === 'over') gameOver();
  }
  world.events.length = 0;
}
function gameOver() {
  tone(300, 0.5, 'sawtooth', 0.06, 0.3);
  if (world.score > best) { best = world.score; try { localStorage.setItem('bioOrbitBest', best); } catch (e) {} }
  $('goScore').textContent = world.score; $('goBest').textContent = best;
  $('goMade').innerHTML = CELLS.slice(1).map((c, i) => `<span title="${c.name}"><canvas data-lv="${i + 1}" width="40" height="40"></canvas>×${String(world.made[i + 1]).padStart(2, '0')}</span>`).join('');
  $('goMade').querySelectorAll('canvas').forEach(c => { const x = c.getContext('2d'), sp = sprite(+c.dataset.lv).canvas; x.imageSmoothingEnabled = false; const k = Math.min(36 / sp.width, 3); x.drawImage(sp, (40 - sp.width * k) / 2, (40 - sp.height * k) / 2, sp.width * k, sp.height * k); });
  $('over').hidden = false;
}
function restart() { world.reset(); fx.length = 0; aim = null; nextLv = pick(); reload(); reloadT = 0; $('over').hidden = true; }

let last = 0, acc = 0;
function frame(t) {
  const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t; T += dt;
  acc += dt; while (acc >= CFG.dt) { world.step(CFG.dt); acc -= CFG.dt; }
  if (reloadT > 0) { reloadT -= dt; if (reloadT <= 0 && !world.over) reload(); }
  for (const f of fx) { f.t += dt; if (f.k === 'p') { f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= 0.92; f.vy *= 0.92; } }
  for (let i = fx.length - 1; i >= 0; i--) if (fx[i].t >= fx[i].life) fx.splice(i, 1);
  handleEvents();
  $('score').textContent = world.score; $('best').textContent = Math.max(best, world.score);
  render();
  requestAnimationFrame(frame);
}

// ---------- 시작
addEventListener('resize', layout);
$('btnRe').onclick = restart; $('goRe').onclick = restart;
$('btnExit').onclick = () => { location.href = '../index.html'; };
prepareAll(); layout(); nextLv = pick(); reload();
// 시험용: ?dev=1 이면 숫자 키(1~9, 0=10, -=11)로 세포를 바로 넣음 · ?gallery=1 이면 11종 전시
if (Q.get('dev')) addEventListener('keydown', e => { const m = { Digit0: 10, Minus: 11 }; const lv = m[e.code] || (/^Digit[1-9]$/.test(e.code) ? +e.code.slice(5) : 0); if (lv) { const a = Math.random() * 6.28; world.add(lv, Math.cos(a) * 280, Math.sin(a) * 280); } });
if (Q.get('gallery')) { reloadT = 1e9; loaded = null; let k = 0; for (let lv = 1; lv <= LEVELS; lv++) { const a = (lv - 1) / LEVELS * 6.283; world.add(lv, Math.cos(a) * 210, Math.sin(a) * 210); k++; } CFG.G = 0; }
window.BO = { world, CFG, restart };
requestAnimationFrame(frame);
