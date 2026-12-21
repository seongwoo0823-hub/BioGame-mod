/* MISFOLD — 공포 효과음 엔진 (Web Audio, 파일 없이 합성) */
(function () {
'use strict';
class HorrorAudioEngine {
  constructor() {
    this.ctx = null; this.master = null; this.helmetFilter = null;
    this.noiseBuffer = null; this.muted = false; this.initialized = false;
    this.tinnitusOsc = null; this.tinnitusGain = null;
  }

  init() {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();

    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.88;
    this.master.connect(this.ctx.destination);

    this.helmetFilter = this.ctx.createBiquadFilter();
    this.helmetFilter.type = 'lowpass';
    this.helmetFilter.frequency.value = 1400;
    this.helmetFilter.Q.value = 1.1;
    this.helmetFilter.connect(this.master);

    const sr = this.ctx.sampleRate;
    this.noiseBuffer = this.ctx.createBuffer(1, sr * 3, sr);
    const data = this.noiseBuffer.getChannelData(0);
    let b0=0,b1=0,b2=0,b3=0,b4=0,b5=0,b6=0;
    for (let i = 0; i < data.length; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99886*b0 + w*0.0555179; b1 = 0.99332*b1 + w*0.0750759;
      b2 = 0.96900*b2 + w*0.1538520; b3 = 0.86650*b3 + w*0.3104856;
      b4 = 0.55000*b4 + w*0.5329522; b5 = -0.7616*b5 - w*0.0168980;
      data[i] = (b0+b1+b2+b3+b4+b5+b6 + w*0.5362) * 0.05;
      b6 = w*0.115926;
    }

    const droneGain = this.ctx.createGain();
    droneGain.gain.value = 0.13;
    droneGain.connect(this.helmetFilter);
    const o1 = this.ctx.createOscillator(), o2 = this.ctx.createOscillator();
    o1.type = 'sawtooth'; o2.type = 'triangle';
    o1.frequency.value = 44; o2.frequency.value = 44.8;
    const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 120;
    o1.connect(lp); o2.connect(lp); lp.connect(droneGain);
    o1.start(); o2.start();

    this.tinnitusOsc = this.ctx.createOscillator();
    this.tinnitusOsc.type = 'sine'; this.tinnitusOsc.frequency.value = 3980;
    this.tinnitusGain = this.ctx.createGain(); this.tinnitusGain.gain.value = 0.0001;
    this.tinnitusOsc.connect(this.tinnitusGain); this.tinnitusGain.connect(this.master);
    this.tinnitusOsc.start();

    this.initialized = true;
  }

  setMuted(m) {
    this.muted = m;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.88, this.ctx.currentTime, 0.04);
  }

  setTinnitus(level) {
    if (!this.initialized || !this.tinnitusGain) return;
    this.tinnitusGain.gain.setTargetAtTime(Math.max(0.0001, Math.min(0.055, level)), this.ctx.currentTime, 0.2);
  }

  playHeartbeat(intensity = 0.5) {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    const vol = 0.12 + intensity * 0.42;
    const thump = (off, f, gs) => {
      const osc = this.ctx.createOscillator(), g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + off);
      osc.frequency.exponentialRampToValueAtTime(28, now + off + 0.13);
      g.gain.setValueAtTime(0.001, now + off);
      g.gain.linearRampToValueAtTime(vol * gs, now + off + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.16);
      osc.connect(g); g.connect(this.master);
      osc.start(now + off); osc.stop(now + off + 0.18);
    };
    thump(0, 68, 1.0); thump(0.16, 56, 0.72);
  }

  playBreath(isInhale, intensity = 0.5) {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource(); src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass';
    bp.frequency.setValueAtTime(isInhale ? 680 : 420, now); bp.Q.value = isInhale ? 2.4 : 1.6;
    const g = this.ctx.createGain(); const dur = isInhale ? 0.5 : 0.62;
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.07 + intensity * 0.2, now + dur * 0.35);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(bp); bp.connect(g); g.connect(this.master);
    src.start(now, Math.random() * 1.4, dur + 0.05);
  }

  playGasp() {
    if (!this.initialized || this.muted) return;
    this.playBreath(true, 1.0);
    setTimeout(() => this.playBreath(false, 0.85), 320);
  }

  playPlayerStep() {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator(), g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(108 + Math.random() * 25, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.07);
    g.gain.setValueAtTime(0.09, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(g); g.connect(this.helmetFilter);
    osc.start(now); osc.stop(now + 0.09);
  }

  playSpatialMonsterStep(pan, dist) {
    if (!this.initialized || this.muted || dist > 13) return;
    const now = this.ctx.currentTime;
    const prox = Math.max(0.04, 1 - dist / 13);
    const panner = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    const dest = panner || this.helmetFilter;
    if (panner) { panner.pan.value = Math.max(-1, Math.min(1, pan)); panner.connect(this.helmetFilter); }
    const osc = this.ctx.createOscillator(), g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(86 + Math.random() * 34, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.22);
    g.gain.setValueAtTime(0.04 + prox * prox * 0.38, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 240 + prox * 740;
    osc.connect(lp); lp.connect(g); g.connect(dest);
    osc.start(now); osc.stop(now + 0.26);
  }

  playHallucination() {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    const panner = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    const dest = panner || this.master;
    if (panner) { panner.pan.value = Math.random() > 0.5 ? 0.9 : -0.9; panner.connect(this.master); }
    const osc = this.ctx.createOscillator(), lfo = this.ctx.createOscillator();
    const lfoG = this.ctx.createGain(), g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(300 + Math.random() * 240, now);
    osc.frequency.exponentialRampToValueAtTime(135, now + 1.1);
    lfo.frequency.value = 17; lfoG.gain.value = 45;
    lfo.connect(lfoG); lfoG.connect(osc.frequency);
    g.gain.setValueAtTime(0.001, now); g.gain.linearRampToValueAtTime(0.11, now + 0.35);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.15);
    osc.connect(g); g.connect(dest);
    osc.start(now); lfo.start(now); osc.stop(now + 1.2); lfo.stop(now + 1.2);
  }

  playUVFlash() {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator(), g = this.ctx.createGain();
    osc.type = 'sawtooth'; osc.frequency.setValueAtTime(2400, now); osc.frequency.exponentialRampToValueAtTime(420, now + 0.35);
    g.gain.setValueAtTime(0.28, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    osc.connect(g); g.connect(this.master); osc.start(now); osc.stop(now + 0.4);
  }

  playThermalFlare() {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource(); src.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter(); lp.type = 'bandpass';
    lp.frequency.setValueAtTime(520, now); lp.frequency.linearRampToValueAtTime(180, now + 0.85);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.01, now); g.gain.linearRampToValueAtTime(0.55, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
    src.connect(lp); lp.connect(g); g.connect(this.helmetFilter);
    src.start(now, 0.2, 0.95);
  }

  playSonicPulse() {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    [620, 658, 1240].forEach((f) => {
      const osc = this.ctx.createOscillator(), g = this.ctx.createGain();
      osc.type = 'square'; osc.frequency.setValueAtTime(f, now); osc.frequency.exponentialRampToValueAtTime(f * 0.45, now + 0.55);
      g.gain.setValueAtTime(0.11, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
      osc.connect(g); g.connect(this.master); osc.start(now); osc.stop(now + 0.6);
    });
  }

  playMonsterShriek(isApex = false, pan = 0) {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    const panner = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    const dest = panner || this.helmetFilter;
    if (panner) { panner.pan.value = Math.max(-1, Math.min(1, pan)); panner.connect(this.helmetFilter); }
    const carrier = this.ctx.createOscillator(), mod = this.ctx.createOscillator();
    const modGain = this.ctx.createGain(), g = this.ctx.createGain();
    carrier.type = 'sawtooth';
    carrier.frequency.setValueAtTime(isApex ? 190 : 340, now);
    carrier.frequency.exponentialRampToValueAtTime(isApex ? 72 : 125, now + 0.85);
    mod.type = 'square'; mod.frequency.value = isApex ? 44 : 68;
    modGain.gain.value = isApex ? 280 : 190;
    mod.connect(modGain); modGain.connect(carrier.frequency);
    g.gain.setValueAtTime(0.01, now); g.gain.linearRampToValueAtTime(0.36, now + 0.06);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
    carrier.connect(g); g.connect(dest);
    carrier.start(now); mod.start(now); carrier.stop(now + 0.92); mod.stop(now + 0.92);
  }

  playInject() {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource(); src.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2600;
    const g = this.ctx.createGain(); g.gain.setValueAtTime(0.24, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    src.connect(hp); hp.connect(g); g.connect(this.master); src.start(now, 0.5, 0.28);
  }

  playBeep(freq = 880, dur = 0.09) {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator(), g = this.ctx.createGain();
    osc.type = 'sine'; osc.frequency.value = freq;
    g.gain.setValueAtTime(0.14, now); g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g); g.connect(this.master); osc.start(now); osc.stop(now + dur + 0.02);
  }

  playAlarmKlaxon() {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const t = now + i * 0.42;
      const osc = this.ctx.createOscillator(), g = this.ctx.createGain();
      osc.type = 'sawtooth'; osc.frequency.setValueAtTime(520, t); osc.frequency.linearRampToValueAtTime(380, t + 0.3);
      g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.33);
      osc.connect(g); g.connect(this.helmetFilter); osc.start(t); osc.stop(t + 0.34);
    }
  }
}
// ---- 개편판에 더한 소리 ----
HorrorAudioEngine.prototype.setVolume = function (v) {
  this.vol = Math.max(0, Math.min(1, v));
  if (this.master && this.ctx && !this.muted) this.master.gain.setTargetAtTime(0.88 * this.vol, this.ctx.currentTime, 0.05);
};
(function () {
  const base = HorrorAudioEngine.prototype.setMuted;
  HorrorAudioEngine.prototype.setMuted = function (m) {
    base.call(this, m);
    if (!m && this.master && this.ctx) this.master.gain.setTargetAtTime(0.88 * (this.vol == null ? 1 : this.vol), this.ctx.currentTime, 0.04);
  };
})();
HorrorAudioEngine.prototype.tone = function (freq, dur, type, vol, slide, dest) {
  if (!this.initialized || this.muted) return;
  const now = this.ctx.currentTime, o = this.ctx.createOscillator(), g = this.ctx.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(freq, now);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, now + dur);
  g.gain.setValueAtTime(vol || 0.1, now); g.gain.exponentialRampToValueAtTime(0.001, now + dur);
  o.connect(g); g.connect(dest || this.master); o.start(now); o.stop(now + dur + 0.02);
};
HorrorAudioEngine.prototype.playClick = function () { this.tone(1500, 0.04, 'square', 0.035); };
HorrorAudioEngine.prototype.playHover = function () { this.tone(900, 0.03, 'sine', 0.025); };
HorrorAudioEngine.prototype.playPickup = function () {
  this.tone(660, 0.09, 'triangle', 0.12); const t = this;
  setTimeout(function () { t.tone(990, 0.14, 'triangle', 0.11); }, 70);
};
HorrorAudioEngine.prototype.playFlashlight = function (on) { this.tone(on ? 2200 : 1400, 0.035, 'square', 0.06); };
HorrorAudioEngine.prototype.playDeny = function () { this.tone(180, 0.18, 'sawtooth', 0.09, 120); };
HorrorAudioEngine.prototype.playDoor = function () {
  if (!this.initialized || this.muted) return;
  const now = this.ctx.currentTime, src = this.ctx.createBufferSource(); src.buffer = this.noiseBuffer;
  const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass';
  lp.frequency.setValueAtTime(900, now); lp.frequency.exponentialRampToValueAtTime(120, now + 1.4);
  const g = this.ctx.createGain(); g.gain.setValueAtTime(0.001, now);
  g.gain.linearRampToValueAtTime(0.5, now + 0.1); g.gain.exponentialRampToValueAtTime(0.001, now + 1.5);
  src.connect(lp); lp.connect(g); g.connect(this.helmetFilter); src.start(now, 0.3, 1.55);
  this.tone(70, 1.2, 'sawtooth', 0.12, 40, this.helmetFilter);
};
HorrorAudioEngine.prototype.playStinger = function () {
  if (!this.initialized || this.muted) return;
  [233, 247, 466].forEach((f, i) => this.tone(f, 1.6, i === 2 ? 'sine' : 'sawtooth', 0.07, f * 0.94, this.helmetFilter));
};

window.HorrorAudioEngine = HorrorAudioEngine;
})();
