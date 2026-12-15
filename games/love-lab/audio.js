// 러브 랩 — 합성 배경음악 · 효과음 (WebAudio, 파일 없음)
let ctx = null, master = null, bgmBus = null, seBus = null, vol = 0.7, bgmOn = true, cur = null, timer = null, step = 0;
const N = n => 440 * Math.pow(2, (n - 69) / 12);
// 분위기별 [템포, 화성(근음 미디 4개씩), 선율 음계, 음색, 아르페지오 모양]
const MOODS = {
  title:    [76, [[65, 69, 72, 76], [62, 65, 69, 72], [70, 74, 77, 81], [67, 71, 74, 77]], 'triangle', 0.9],
  spring:   [92, [[60, 64, 67, 71], [57, 60, 64, 67], [65, 69, 72, 76], [67, 71, 74, 77]], 'triangle', 1],
  summer:   [104, [[62, 66, 69, 73], [59, 62, 66, 69], [67, 71, 74, 78], [69, 73, 76, 79]], 'square', 0.6],
  autumn:   [80, [[57, 60, 64, 67], [65, 69, 72, 76], [60, 64, 67, 71], [64, 67, 71, 74]], 'triangle', 0.9],
  winter:   [70, [[64, 67, 71, 74], [60, 64, 67, 71], [62, 65, 69, 72], [59, 62, 66, 69]], 'sine', 1],
  daily:    [96, [[60, 64, 67, 72], [65, 69, 72, 77], [62, 65, 69, 74], [67, 71, 74, 79]], 'triangle', 1],
  fun:      [122, [[60, 64, 67, 72], [62, 65, 69, 74], [64, 67, 71, 76], [65, 69, 72, 77]], 'square', 0.5],
  romance:  [72, [[65, 69, 72, 76], [64, 67, 71, 74], [62, 65, 69, 72], [67, 70, 74, 77]], 'sine', 1],
  night:    [66, [[57, 60, 64, 69], [53, 57, 60, 64], [55, 59, 62, 67], [52, 55, 59, 64]], 'sine', 1],
  tension:  [118, [[57, 60, 63, 66], [57, 60, 63, 66], [56, 59, 62, 65], [58, 61, 64, 67]], 'sawtooth', 0.35],
  sad:      [62, [[57, 60, 64, 67], [53, 57, 60, 64], [50, 53, 57, 60], [52, 56, 59, 64]], 'sine', 1],
  mystery:  [84, [[50, 53, 56, 60], [49, 52, 56, 59], [50, 53, 57, 61], [48, 51, 55, 58]], 'triangle', 0.7],
  ending:   [70, [[60, 64, 67, 72], [55, 59, 62, 67], [57, 60, 64, 69], [53, 57, 60, 65]], 'triangle', 1],
};
function init() {
  if (ctx) return;
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  master = ctx.createGain(); master.gain.value = vol; master.connect(ctx.destination);
  bgmBus = ctx.createGain(); bgmBus.gain.value = bgmOn ? 0.32 : 0; bgmBus.connect(master);
  seBus = ctx.createGain(); seBus.gain.value = 0.6; seBus.connect(master);
}
function tone(f, t, d, type = 'sine', g = 0.2, bus = seBus, slide = 0) {
  if (!ctx) return;
  const o = ctx.createOscillator(), a = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t + d);
  a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(g, t + 0.015); a.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(a); a.connect(bus); o.start(t); o.stop(t + d + 0.05);
}
function noise(t, d, g = 0.2, hp = 800) {
  if (!ctx) return;
  const b = ctx.createBuffer(1, ctx.sampleRate * d, ctx.sampleRate), x = b.getChannelData(0);
  for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / x.length);
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), a = ctx.createGain();
  s.buffer = b; f.type = 'highpass'; f.frequency.value = hp; a.gain.value = g; s.connect(f); f.connect(a); a.connect(seBus); s.start(t);
}
function tick() {
  if (!ctx || !cur) return;
  const M = MOODS[cur], spb = 60 / M[0] / 2, t = ctx.currentTime + 0.05;
  const bar = Math.floor(step / 8) % 4, chord = M[1][bar], k = step % 8;
  // 패드 (마디 첫 박)
  if (k === 0) for (const n of chord.slice(0, 3)) tone(N(n - 12), t, spb * 8 * 0.95, 'sine', 0.05, bgmBus);
  // 베이스
  if (k === 0 || k === 4) tone(N(chord[0] - 24), t, spb * 3.5, 'triangle', 0.11, bgmBus);
  // 아르페지오
  const pat = [0, 1, 2, 3, 2, 1, 2, 3][k];
  if (cur !== 'tension' || k % 2 === 0) tone(N(chord[pat] + (cur === 'night' || cur === 'sad' ? 0 : 12)), t, spb * 1.6, M[2], 0.05 * M[3], bgmBus);
  // 선율 (가끔)
  if ((k === 2 || k === 6) && Math.random() < 0.45) tone(N(chord[(step * 7) % 4] + 12), t, spb * 2.8, 'sine', 0.04, bgmBus);
  if (cur === 'fun' && k % 2 === 1) noise(t, 0.04, 0.05, 6000);
  if (cur === 'tension' && k % 4 === 0) tone(60, t, 0.25, 'sine', 0.18, bgmBus, 0.5);
  step++;
  timer = setTimeout(tick, spb * 1000);
}
export const Audio = {
  unlock() { init(); if (ctx && ctx.state === 'suspended') ctx.resume(); if (ctx && cur && !timer) tick(); },
  bgm(m) {
    if (m === 'none' || m === 'stop') { cur = null; clearTimeout(timer); timer = null; return; }
    if (!m || !MOODS[m] || m === cur) return;
    cur = m; step = 0; clearTimeout(timer); timer = null;
    if (ctx && ctx.state === 'running') tick();
  },
  se(k) {
    init(); if (!ctx) return; const t = ctx.currentTime + 0.01;
    switch (k) {
      case 'click': tone(1200, t, 0.04, 'sine', 0.05); break;
      case 'choice': tone(880, t, 0.08, 'triangle', 0.12); tone(1320, t + 0.06, 0.12, 'triangle', 0.1); break;
      case 'heart': tone(988, t, 0.12, 'sine', 0.12); tone(1319, t + 0.09, 0.2, 'sine', 0.12); break;
      case 'chime': [72, 76, 79, 84].forEach((n, i) => tone(N(n), t + i * 0.09, 0.8, 'sine', 0.1)); break;
      case 'gloom': [64, 60, 57, 52].forEach((n, i) => tone(N(n), t + i * 0.22, 0.9, 'triangle', 0.1)); break;
      case 'alarm': for (let i = 0; i < 6; i++) tone(i % 2 ? 660 : 880, t + i * 0.22, 0.2, 'square', 0.07); break;
      case 'door': noise(t, 0.25, 0.25, 300); tone(140, t, 0.2, 'sine', 0.2, seBus, 0.6); break;
      case 'glass': tone(2400, t, 0.4, 'sine', 0.1); tone(3100, t + 0.03, 0.35, 'sine', 0.08); noise(t, 0.3, 0.12, 4000); break;
      case 'pop': tone(500, t, 0.12, 'sine', 0.2, seBus, 2.5); break;
      case 'thunder': noise(t, 1.6, 0.5, 60); tone(55, t, 1.2, 'sine', 0.3, seBus, 0.6); break;
      case 'phone': for (let i = 0; i < 4; i++) tone(1400, t + i * 0.12, 0.08, 'square', 0.05); break;
      case 'step': noise(t, 0.08, 0.15, 500); noise(t + 0.3, 0.08, 0.12, 500); break;
      case 'beep': tone(1760, t, 0.15, 'square', 0.06); break;
      case 'slap': noise(t, 0.12, 0.4, 1200); break;
      case 'fall': tone(800, t, 0.6, 'triangle', 0.12, seBus, 0.3); break;
      case 'bubble': for (let i = 0; i < 5; i++) tone(400 + Math.random() * 600, t + i * 0.07, 0.08, 'sine', 0.08, seBus, 1.8); break;
      case 'power': tone(220, t, 1.2, 'sawtooth', 0.12, seBus, 0.2); break;
    }
  },
  blip(f) { if (!ctx || ctx.state !== 'running') return; tone(f * (0.95 + Math.random() * 0.1), ctx.currentTime, 0.035, 'square', 0.018); },
  setVol(v, on) { vol = v; bgmOn = on; if (master) master.gain.value = v; if (bgmBus) bgmBus.gain.value = on ? 0.32 : 0; },
  pause(h) { if (!ctx) return; if (h) ctx.suspend(); else ctx.resume(); },
};
