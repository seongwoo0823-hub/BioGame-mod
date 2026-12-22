/* MISFOLD : RESISTANCE — 소리 합성기 (WebAudio, 파일 없음)
   총소리·폭발·몬스터 울음·문·리프트·아이템·심장박동 + 전투 강도에 따라 커지는 배경음악 */
(function () {
'use strict';
class MFAudio {
  constructor() { this.ctx = null; this.muted = false; this.vol = 0.8; this.musicVol = 0.5; this.combat = 0; this.musicOn = false; }
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = this.ctx = new AC();
    this.master = c.createGain(); this.master.gain.value = this.muted ? 0 : this.vol;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5;
    this.master.connect(comp); comp.connect(c.destination);
    this.sfx = c.createGain(); this.sfx.connect(this.master);
    this.mus = c.createGain(); this.mus.gain.value = this.musicVol * 0.5; this.mus.connect(this.master);
    this.verb = c.createConvolver(); const len = c.sampleRate * 1.6, ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    this.verb.buffer = ir; this.verbIn = c.createGain(); this.verbIn.gain.value = 0.22; this.verbIn.connect(this.verb); this.verb.connect(this.master);
    const nl = c.sampleRate; this.noiseBuf = c.createBuffer(1, nl, c.sampleRate); const nd = this.noiseBuf.getChannelData(0); for (let i = 0; i < nl; i++) nd[i] = Math.random() * 2 - 1;
  }
  setMuted(m) { this.muted = m; if (this.master) this.master.gain.value = m ? 0 : this.vol; }
  setVolume(v) { this.vol = v; if (this.master && !this.muted) this.master.gain.value = v; }
  setMusic(v) { this.musicVol = v; if (this.mus) this.mus.gain.value = v * 0.5; }
  _out(pan, gain) {
    const c = this.ctx, g = c.createGain(); g.gain.value = gain;
    if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan || 0)); g.connect(p); p.connect(this.sfx); p.connect(this.verbIn); }
    else { g.connect(this.sfx); g.connect(this.verbIn); }
    return g;
  }
  _noise(out, t, dur, f0, f1, q, type, a0) {
    const c = this.ctx, s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
    const f = c.createBiquadFilter(); f.type = type || 'lowpass'; f.Q.value = q || 1;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(a0 || 1, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  }
  _tone(out, t, dur, f0, f1, type, a0, attack) {
    const c = this.ctx, o = c.createOscillator(); o.type = type || 'sine';
    o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(a0 || 0.5, t + (attack || 0.005)); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05);
  }
  // 이름으로 재생. pan -1..1, vol 0..1 (거리 반영)
  play(name, pan, vol, pitch) {
    if (!this.ctx || this.muted) return;
    const v = vol === undefined ? 1 : vol; if (v < 0.02) return;
    const c = this.ctx, t = c.currentTime, o = this._out(pan, v), p = pitch || 1;
    const N = (dur, f0, f1, q, type, a, dl) => this._noise(o, t + (dl || 0), dur, f0, f1, q, type, a);
    const Tn = (dur, f0, f1, type, a, dl) => this._tone(o, t + (dl || 0), dur, f0, f1, type, a);
    switch (name) {
      case 'pistol': N(0.18, 3000, 300, 1, 'lowpass', 1.0); Tn(0.08, 180, 60, 'square', 0.4); break;
      case 'shotgun': N(0.45, 2400, 120, 0.8, 'lowpass', 1.4); Tn(0.2, 120, 40, 'sawtooth', 0.6); N(0.12, 1800, 900, 2, 'bandpass', 0.4, 0.42); N(0.08, 1200, 700, 2, 'bandpass', 0.4, 0.55); break;
      case 'sshotgun': N(0.6, 2000, 80, 0.7, 'lowpass', 1.8); Tn(0.3, 100, 30, 'sawtooth', 0.8); N(0.1, 2500, 1500, 3, 'bandpass', 0.35, 0.5); N(0.1, 900, 600, 3, 'bandpass', 0.35, 0.8); break;
      case 'chaingun': N(0.12, 3500, 400, 1, 'lowpass', 0.9); Tn(0.06, 160, 70, 'square', 0.35); break;
      case 'rocket': N(0.5, 800, 200, 1, 'lowpass', 1.0); Tn(0.4, 90, 50, 'sawtooth', 0.4); break;
      case 'boom': N(1.3, 1200, 40, 0.7, 'lowpass', 2.2); Tn(0.9, 70, 25, 'sine', 1.2); N(0.4, 3000, 400, 0.5, 'lowpass', 0.6); break;
      case 'plasma': Tn(0.18, 1400 * p, 300, 'sawtooth', 0.25); Tn(0.12, 700, 1800, 'square', 0.15); break;
      case 'bfgcharge': Tn(0.9, 120, 900, 'sawtooth', 0.4); Tn(0.9, 180, 1300, 'square', 0.2); break;
      case 'bfg': N(1.6, 2500, 50, 0.5, 'lowpass', 2.0); Tn(1.2, 200, 40, 'sawtooth', 0.8); Tn(1.0, 600, 60, 'sine', 0.6); break;
      case 'swing': N(0.18, 600, 3000, 2, 'bandpass', 0.5); break;
      case 'zap': N(0.25, 6000, 2000, 1, 'highpass', 0.6); Tn(0.2, 900, 200, 'square', 0.3); Tn(0.15, 1300, 300, 'sawtooth', 0.2); break;
      case 'click': Tn(0.04, 1800, 0, 'square', 0.2); break;
      case 'pump': N(0.08, 1500, 600, 3, 'bandpass', 0.5); N(0.08, 1200, 500, 3, 'bandpass', 0.5, 0.16); break;
      case 'reload': N(0.06, 2000, 900, 4, 'bandpass', 0.5); N(0.1, 900, 400, 3, 'bandpass', 0.5, 0.25); N(0.06, 2500, 1200, 4, 'bandpass', 0.5, 0.45); break;
      case 'item': Tn(0.12, 900, 0, 'square', 0.18); Tn(0.15, 1350, 0, 'square', 0.18, 0.07); break;
      case 'health': Tn(0.25, 520, 1040, 'sine', 0.35); Tn(0.2, 780, 0, 'triangle', 0.25, 0.1); break;
      case 'weapon': Tn(0.1, 300, 0, 'square', 0.3); N(0.15, 1400, 500, 3, 'bandpass', 0.5, 0.08); Tn(0.2, 600, 0, 'square', 0.25, 0.18); break;
      case 'power': for (let k = 0; k < 5; k++) Tn(0.18, 400 * Math.pow(1.26, k), 0, 'square', 0.18, k * 0.07); break;
      case 'key': Tn(0.12, 1200, 0, 'triangle', 0.35); Tn(0.25, 1800, 0, 'triangle', 0.3, 0.1); break;
      case 'secret': [523, 659, 784, 1047].forEach((f, k) => Tn(0.35, f, 0, 'triangle', 0.3, k * 0.09)); break;
      case 'door': N(1.0, 300, 120, 2, 'lowpass', 0.8); Tn(0.9, 55, 70, 'sawtooth', 0.25); break;
      case 'doorclose': N(0.7, 260, 90, 2, 'lowpass', 0.7); N(0.2, 500, 60, 1, 'lowpass', 1.2, 0.62); break;
      case 'locked': Tn(0.15, 220, 0, 'square', 0.35); Tn(0.2, 165, 0, 'square', 0.35, 0.15); break;
      case 'lift': N(1.2, 200, 150, 3, 'bandpass', 0.5); Tn(1.2, 60, 62, 'sawtooth', 0.2); break;
      case 'switch': N(0.06, 3000, 1000, 2, 'bandpass', 0.8); Tn(0.08, 500, 0, 'square', 0.3); break;
      case 'glass': for (let k = 0; k < 6; k++) Tn(0.25 + Math.random() * 0.3, 2000 + Math.random() * 4000, 0, 'triangle', 0.15, k * 0.03); N(0.4, 8000, 2000, 1, 'highpass', 0.8); break;
      case 'grate': N(0.4, 1200, 200, 3, 'bandpass', 0.9); Tn(0.3, 300, 150, 'square', 0.2); break;
      case 'step': N(0.07, 500 * p, 150, 1, 'lowpass', 0.25); break;
      case 'land': N(0.15, 400, 80, 1, 'lowpass', 0.8); Tn(0.1, 90, 50, 'sine', 0.4); break;
      case 'jump': N(0.1, 700, 300, 1, 'lowpass', 0.25); break;
      case 'oof': Tn(0.2, 200, 110, 'sawtooth', 0.35); N(0.15, 800, 300, 2, 'bandpass', 0.3); break;
      case 'ppain': Tn(0.25, 330, 160, 'sawtooth', 0.45); N(0.2, 1200, 400, 2, 'bandpass', 0.4); break;
      case 'pdie': Tn(1.0, 300, 60, 'sawtooth', 0.55); N(0.9, 1500, 100, 1, 'bandpass', 0.5); break;
      case 'acid': N(0.25, 3000, 800, 2, 'bandpass', 0.35); break;
      case 'splat': N(0.3, 900, 120, 1, 'lowpass', 1.0); Tn(0.18, 150, 50, 'sine', 0.5); break;
      case 'gib': N(0.5, 1200, 80, 0.8, 'lowpass', 1.4); for (let k = 0; k < 4; k++) N(0.12, 700, 150, 2, 'lowpass', 0.6, 0.1 + k * 0.09); break;
      case 'fireball': N(0.4, 1500, 300, 1, 'bandpass', 0.6); Tn(0.3, 300 * p, 120, 'sawtooth', 0.25); break;
      case 'spit': N(0.3, 2000, 500, 3, 'bandpass', 0.6); Tn(0.2, 500 * p, 200, 'square', 0.2); break;
      case 'impact': N(0.35, 1500, 100, 1, 'lowpass', 0.9); break;
      case 'tele': Tn(0.6, 200, 1600, 'sine', 0.35); N(0.6, 4000, 1000, 2, 'bandpass', 0.3); break;
      case 'quake': N(1.2, 300, 30, 0.7, 'lowpass', 2.4); Tn(1.0, 45, 25, 'sine', 1.2); break;
      case 'laser': Tn(0.6, 1800, 1700, 'sawtooth', 0.25); Tn(0.6, 1810, 1690, 'square', 0.15); break;
      case 'heart': Tn(0.12, 60, 40, 'sine', 0.9); Tn(0.12, 55, 35, 'sine', 0.7, 0.18); break;
      case 'menu': Tn(0.06, 700, 0, 'square', 0.15); break;
      case 'exit': [392, 523, 659, 784, 1047].forEach((f, k) => Tn(0.4, f, 0, 'square', 0.18, k * 0.1)); break;
      default: this._mob(name, o, t, p);
    }
  }
  // 몬스터: '<종>_<sight|active|pain|die|atk>'
  _mob(name, o, t, p) {
    const [kind, ev] = name.split('_');
    const base = { husk: 140, guard: 170, trooper: 120, spitter: 220, crawler: 520, brute: 70, floater: 300, gunner: 100, knight: 60, mother: 90, stalker: 110, warden: 80, queen: 180, colossus: 45, overmind: 70, apex: 50 }[kind] || 140;
    const f = base * p * (0.92 + Math.random() * 0.16);
    const growl = (dur, a, f0, f1, shape) => { this._tone(o, t, dur, f0, f1, shape || 'sawtooth', a); this._noise(o, t, dur, f0 * 6, f1 * 3, 3, 'bandpass', a * 0.8); };
    if (ev === 'sight') growl(0.8, 0.5, f * 1.4, f * 0.7);
    else if (ev === 'active') growl(0.5, 0.25, f, f * 0.85, 'triangle');
    else if (ev === 'pain') growl(0.25, 0.45, f * 1.8, f * 1.1);
    else if (ev === 'die') { growl(1.1, 0.55, f * 1.3, f * 0.35); this._noise(o, t + 0.3, 0.4, 800, 100, 1, 'lowpass', 0.5); }
    else if (ev === 'atk') growl(0.3, 0.4, f * 2, f * 1.2, 'square');
  }
  // 배경음악: 어두운 드론 + 전투 강도(0..1)에 따라 박자
  startMusic(ch) {
    if (!this.ctx) return; this.stopMusic();
    const c = this.ctx, root = [55, 49, 46.25, 41.2, 36.7][ch % 5];
    const nodes = [];
    const drone = (f, type, a) => { const os = c.createOscillator(); os.type = type; os.frequency.value = f; const g = c.createGain(); g.gain.value = a; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500; os.connect(lp); lp.connect(g); g.connect(this.mus); os.start(); nodes.push(os); return { os, g, lp }; };
    const d1 = drone(root, 'sawtooth', 0.12), d2 = drone(root * 1.498, 'sawtooth', 0.05); drone(root * 0.5, 'sine', 0.25);
    const lfo = c.createOscillator(); lfo.frequency.value = 0.07; const lg = c.createGain(); lg.gain.value = 260; lfo.connect(lg); lg.connect(d1.lp.frequency); lg.connect(d2.lp.frequency); lfo.start(); nodes.push(lfo);
    this.musicNodes = nodes; this.musicOn = true; this.beat = 0; this.nextBeat = c.currentTime + 0.2;
    const scale = [0, 3, 5, 7, 10, 12, 15];
    this.musicTimer = setInterval(() => {
      if (!this.ctx || !this.musicOn) return;
      const now = c.currentTime;
      while (this.nextBeat < now + 0.25) {
        const bt = this.nextBeat, b = this.beat++, I = this.combat;
        const step = 60 / (100 + I * 60) / 2;
        const o = this.mus;
        if (I > 0.15) {
          if (b % 4 === 0 || (I > 0.6 && b % 8 === 6)) { this._tone(o, bt, 0.25, 120, 40, 'sine', 0.9 * I); this._noise(o, bt, 0.08, 400, 100, 1, 'lowpass', 0.5 * I); }
          if (b % 8 === 4) this._noise(o, bt, 0.18, 3000, 800, 1, 'bandpass', 0.5 * I);
          if (I > 0.4 && b % 2 === 1) this._noise(o, bt, 0.04, 8000, 6000, 1, 'highpass', 0.15 * I);
          if (b % 2 === 0) { const n = scale[[0, 0, 3, 0, 5, 0, 1, 2][(b >> 1) % 8]]; this._tone(o, bt, step * 1.8, root * 2 * Math.pow(2, n / 12), 0, 'sawtooth', 0.22 * I); }
        } else if (b % 16 === 0 && Math.random() < 0.6) {
          this._tone(o, bt, 2.5, root * 8 * Math.pow(2, scale[(Math.random() * 7) | 0] / 12), 0, 'triangle', 0.05, 0.4);
        }
        this.nextBeat += step;
      }
    }, 90);
  }
  stopMusic() { this.musicOn = false; if (this.musicTimer) clearInterval(this.musicTimer); if (this.musicNodes) this.musicNodes.forEach((n) => { try { n.stop(); } catch (e) { /* 이미 멈춤 */ } }); this.musicNodes = null; }
}
window.MFAudio = MFAudio;
})();
