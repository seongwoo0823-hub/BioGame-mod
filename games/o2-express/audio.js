/* O₂ 익스프레스 · 소리 (엔진 · 심장 박동 · 경적 · 깜빡이 · 브레이크 · 연결음) — 모두 즉석 합성 */
(function () {
  'use strict';
  const O2 = window.O2;
  const A = O2.AU = {ctx: null, on: true, vol: 0.7};
  let master, eng1, eng2, engF, engG, noiseBuf, horn = null, hissG = null;
  A.init = function () {
    if (A.ctx) { if (A.ctx.state === 'suspended') A.ctx.resume(); return; }
    try { A.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    const c = A.ctx; master = c.createGain(); master.gain.value = A.on ? A.vol : 0; master.connect(c.destination);
    engF = c.createBiquadFilter(); engF.type = 'lowpass'; engF.frequency.value = 500; engF.Q.value = 2;
    engG = c.createGain(); engG.gain.value = 0; engF.connect(engG); engG.connect(master);
    eng1 = c.createOscillator(); eng1.type = 'sawtooth'; eng2 = c.createOscillator(); eng2.type = 'square';
    const g2 = c.createGain(); g2.gain.value = 0.35; eng1.connect(engF); eng2.connect(g2); g2.connect(engF); eng1.start(); eng2.start();
    noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  };
  A.out = () => master;
  A.setOn = function (on) { A.on = on; if (master) master.gain.value = on ? A.vol : 0; };
  A.engine = function (rpm, thr, running) {
    if (!A.ctx) return; const t = A.ctx.currentTime, f = 22 + rpm / 34;
    eng1.frequency.setTargetAtTime(f, t, 0.05); eng2.frequency.setTargetAtTime(f * 0.5, t, 0.05);
    engF.frequency.setTargetAtTime(260 + thr * 900 + rpm * 0.15, t, 0.08);
    engG.gain.setTargetAtTime(running ? 0.05 + thr * 0.07 : 0, t, 0.1);
  };
  function noise(dur, type, freq, vol, when) {
    if (!A.ctx) return; const c = A.ctx, t = when || c.currentTime, s = c.createBufferSource(); s.buffer = noiseBuf;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; const g = c.createGain();
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + dur + 0.05);
  }
  function tone(freq, dur, type, vol, when, slide) {
    if (!A.ctx) return; const c = A.ctx, t = when || c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
  }
  A.beat = function (k) { if (!A.ctx) return; const t = A.ctx.currentTime; tone(58, 0.16, 'sine', 0.22 * k, t, 38); tone(52, 0.14, 'sine', 0.16 * k, t + 0.22, 34); };
  A.tick = function (on) { tone(on ? 1800 : 1400, 0.03, 'square', 0.04); };
  A.horn = function (down) {
    if (!A.ctx) return; const c = A.ctx;
    if (down && !horn) { const g = c.createGain(); g.gain.value = 0.12; g.connect(master); const o1 = c.createOscillator(), o2 = c.createOscillator(); o1.type = o2.type = 'square'; o1.frequency.value = 277; o2.frequency.value = 349; o1.connect(g); o2.connect(g); o1.start(); o2.start(); horn = {g, o1, o2}; }
    else if (!down && horn) { const h = horn; horn = null; h.g.gain.setTargetAtTime(0, c.currentTime, 0.03); setTimeout(() => { h.o1.stop(); h.o2.stop(); }, 200); }
  };
  A.hiss = function () { noise(0.5, 'highpass', 2500, 0.12); };
  A.clunk = function () { noise(0.18, 'lowpass', 300, 0.5); tone(90, 0.2, 'triangle', 0.3); };
  A.thud = function (k) { noise(0.25, 'lowpass', 200, Math.min(0.6, 0.15 + k * 0.05)); };
  A.chime = function () { if (!A.ctx) return; const t = A.ctx.currentTime; [784, 988, 1319].forEach((f, i) => tone(f, 0.25, 'triangle', 0.12, t + i * 0.09)); };
  A.click = function () { tone(900, 0.05, 'square', 0.05); };
  A.warn = function () { if (!A.ctx) return; const t = A.ctx.currentTime; tone(660, 0.12, 'square', 0.07, t); tone(660, 0.12, 'square', 0.07, t + 0.2); };
  A.pump = function () { tone(220, 0.3, 'sawtooth', 0.04, undefined, 440); };
})();
