// 큐브 갤럭시: 소리 — 합성 효과음(층을 쌓은 소리) + 환경마다 다른 배경음악(실시간 작곡)
const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12);
const MODES = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], lydian: [0, 2, 4, 6, 7, 9, 11], phrygian: [0, 1, 3, 5, 7, 8, 10], mixo: [0, 2, 4, 5, 7, 9, 10] };
// 환경별 곡 성격
const THEMES = {
  title: { root: 50, mode: 'lydian', bpm: 84, prog: [0, 4, 5, 3], drums: 0, arp: 'up', pad: 0.9, bell: 1 },
  space: { root: 45, mode: 'dorian', bpm: 92, prog: [0, 6, 5, 4], drums: 1, arp: 'updown', pad: 1, bell: 1 },
  ice: { root: 52, mode: 'lydian', bpm: 88, prog: [0, 3, 4, 1], drums: 0, arp: 'up', pad: 0.8, bell: 1.2 }, jungle: { root: 48, mode: 'dorian', bpm: 104, prog: [0, 3, 6, 4], drums: 2, arp: 'rand', pad: 0.6, bell: 0.6, perc: 1 },
  volcano: { root: 40, mode: 'phrygian', bpm: 96, prog: [0, 1, 5, 6], drums: 2, arp: 'down', pad: 1, bell: 0.3 }, desert: { root: 47, mode: 'phrygian', bpm: 90, prog: [0, 1, 0, 6], drums: 1, arp: 'rand', pad: 0.7, bell: 0.8, perc: 1 },
  tundra: { root: 45, mode: 'minor', bpm: 80, prog: [0, 5, 3, 4], drums: 0, arp: 'up', pad: 1, bell: 0.8 }, glacier: { root: 54, mode: 'lydian', bpm: 76, prog: [0, 1, 4, 3], drums: 0, arp: 'updown', pad: 1, bell: 1.3 },
  ocean: { root: 50, mode: 'mixo', bpm: 100, prog: [0, 6, 3, 4], drums: 1, arp: 'updown', pad: 0.7, bell: 1 }, fire: { root: 43, mode: 'phrygian', bpm: 112, prog: [0, 6, 5, 6], drums: 2, arp: 'down', pad: 0.8, bell: 0.4 },
  wind: { root: 55, mode: 'lydian', bpm: 96, prog: [0, 4, 1, 5], drums: 1, arp: 'up', pad: 0.9, bell: 1 }, storm: { root: 44, mode: 'minor', bpm: 116, prog: [0, 5, 6, 4], drums: 2, arp: 'down', pad: 0.9, bell: 0.4 },
  wave: { root: 49, mode: 'mixo', bpm: 98, prog: [0, 4, 5, 3], drums: 1, arp: 'updown', pad: 0.7, bell: 1 }, temperate: { root: 53, mode: 'major', bpm: 100, prog: [0, 4, 5, 3], drums: 1, arp: 'up', pad: 0.6, bell: 1 },
  evergreen: { root: 50, mode: 'dorian', bpm: 92, prog: [0, 3, 4, 6], drums: 1, arp: 'rand', pad: 0.8, bell: 0.8 }, crystal: { root: 56, mode: 'lydian', bpm: 90, prog: [0, 2, 4, 1], drums: 0, arp: 'updown', pad: 0.8, bell: 1.5 },
  mushroom: { root: 46, mode: 'dorian', bpm: 94, prog: [0, 5, 2, 6], drums: 1, arp: 'rand', pad: 0.8, bell: 0.9, perc: 1 }, swamp: { root: 42, mode: 'minor', bpm: 86, prog: [0, 1, 5, 4], drums: 1, arp: 'down', pad: 1, bell: 0.5 },
  aurora: { root: 51, mode: 'lydian', bpm: 80, prog: [0, 6, 4, 5], drums: 0, arp: 'updown', pad: 1.2, bell: 1.4 }, metal: { root: 45, mode: 'mixo', bpm: 118, prog: [0, 6, 3, 4], drums: 2, arp: 'up', pad: 0.6, bell: 0.4 },
  candy: { root: 57, mode: 'major', bpm: 120, prog: [0, 5, 3, 4], drums: 2, arp: 'up', pad: 0.5, bell: 1.2 }, abyss: { root: 38, mode: 'phrygian', bpm: 72, prog: [0, 1, 6, 5], drums: 0, arp: 'down', pad: 1.3, bell: 0.7 },
  died: { root: 38, mode: 'minor', bpm: 60, prog: [0, 5], drums: 0, arp: 'none', pad: 1.4, bell: 0 },
};

export class Sound {
  constructor(prefs) { this.p = prefs; this.ctx = null; this.theme = null; this.step = 0; this.loops = {}; }
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return true; }
    try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return false; }
    const c = this.ctx; this.master = c.createGain(); this.master.gain.value = 0.9;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; this.master.connect(comp).connect(c.destination);
    this.sfxG = c.createGain(); this.sfxG.gain.value = this.p.snd ? 0.9 : 0; this.sfxG.connect(this.master);
    this.musG = c.createGain(); this.musG.gain.value = this.p.bgm ? 0.32 : 0; this.musG.connect(this.master);
    // 잔향
    const len = c.sampleRate * 2.2, ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    this.verb = c.createConvolver(); this.verb.buffer = ir; this.verbG = c.createGain(); this.verbG.gain.value = 0.35; this.verb.connect(this.verbG).connect(this.master);
    this.noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate); const nd = this.noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    setInterval(() => this.tick(), 40);
    return true;
  }
  setVol() { if (!this.ctx) return; this.sfxG.gain.value = this.p.snd ? 0.9 : 0; this.musG.gain.value = this.p.bgm ? 0.32 : 0; }
  // ------------------------------------------------------------ 기본 소리 조각
  o(f, t0, d, { type = 'sine', v = 0.1, f2, a = 0.006, dest, verb = 0.15, det = 0, q } = {}) {
    const c = this.ctx; if (!c) return; const t = c.currentTime + t0, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + d); if (det) o.detune.value = det;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    let node = o; if (q) { const bf = c.createBiquadFilter(); bf.type = q[0]; bf.frequency.value = q[1]; bf.Q.value = q[2] || 1; o.connect(bf); node = bf; }
    node.connect(g); g.connect(dest || this.sfxG); if (verb) { const s = c.createGain(); s.gain.value = verb; g.connect(s).connect(this.verb); }
    o.start(t); o.stop(t + d + 0.05);
  }
  n(t0, d, { v = 0.1, type = 'bandpass', f = 1000, f2, q = 1, dest, verb = 0.1, a = 0.004 } = {}) {
    const c = this.ctx; if (!c) return; const t = c.currentTime + t0, s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
    const bf = c.createBiquadFilter(); bf.type = type; bf.frequency.setValueAtTime(f, t); if (f2) bf.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t + d); bf.Q.value = q;
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(bf).connect(g).connect(dest || this.sfxG); if (verb) { const sg = c.createGain(); sg.gain.value = verb; g.connect(sg).connect(this.verb); }
    s.start(t, Math.random()); s.stop(t + d + 0.05);
  }
  // ------------------------------------------------------------ 효과음
  play(k, x = {}) {
    if (!this.ctx || !this.p.snd) return; const r = Math.random, p = x.pitch || 1;
    switch (k) {
      // 채집 반응
      case 'mine': this.n(0, 0.12, { v: 0.22, type: 'lowpass', f: 1800 * p, f2: 300 }); this.o(160 * p, 0, 0.09, { type: 'square', v: 0.05, f2: 70 }); this.n(0.02, 0.05, { v: 0.12, f: 4200, q: 4 }); break;
      case 'crystal': this.o(1800 * p + r() * 400, 0, 0.35, { type: 'sine', v: 0.06, verb: 0.5 }); this.o(2700 * p + r() * 400, 0.01, 0.25, { type: 'triangle', v: 0.04, verb: 0.5 }); this.n(0, 0.06, { v: 0.1, type: 'highpass', f: 5000 }); break;
      case 'chop': this.o(180 * p, 0, 0.12, { type: 'triangle', v: 0.12, f2: 90 }); this.n(0, 0.1, { v: 0.18, f: 900, q: 2 }); this.n(0.03, 0.06, { v: 0.08, type: 'highpass', f: 3000 }); break;
      case 'pick': this.o(500 * p, 0, 0.12, { type: 'sine', v: 0.08, f2: 900 }); this.n(0, 0.05, { v: 0.06, f: 2500, q: 3 }); break;
      case 'pluck': this.o(300 * p, 0, 0.22, { type: 'triangle', v: 0.08, f2: 1100 }); this.n(0.15, 0.05, { v: 0.08, f: 3000, q: 2 }); break;
      case 'catch': this.o(400 * p, 0, 0.18, { type: 'sine', v: 0.09, f2: 220 }); this.o(800 * p, 0.05, 0.12, { type: 'sine', v: 0.05, f2: 1400 }); break;
      case 'scoop': this.n(0, 0.25, { v: 0.14, type: 'lowpass', f: 700, f2: 1800, q: 3 }); this.o(260 * p, 0.04, 0.12, { v: 0.05, f2: 520 }); break;
      case 'suck': this.n(0, 0.3, { v: 0.12, type: 'bandpass', f: 400, f2: 2400, q: 2 }); break;
      case 'melt': this.n(0, 0.3, { v: 0.1, type: 'highpass', f: 3000, f2: 6000 }); this.o(900 * p, 0, 0.2, { v: 0.02, f2: 600 }); break;
      case 'orb': this.o(1200 * p, 0, 0.3, { v: 0.05, verb: 0.6 }); this.o(1800 * p, 0.04, 0.3, { v: 0.04, verb: 0.6 }); break;
      case 'dig': this.n(0, 0.18, { v: 0.2, type: 'lowpass', f: 600, f2: 200 }); this.n(0.06, 0.1, { v: 0.1, type: 'lowpass', f: 1200 }); break;
      case 'charge': this.o(1500 * p, 0, 0.1, { type: 'sawtooth', v: 0.04, f2: 400, q: ['bandpass', 1800, 4] }); this.n(0, 0.08, { v: 0.08, type: 'highpass', f: 4000 }); break;
      case 'break': this.n(0, 0.4, { v: 0.25, type: 'lowpass', f: 2400, f2: 150, verb: 0.3 }); this.o(110, 0, 0.3, { type: 'sine', v: 0.15, f2: 45 }); this.o(700 * p, 0.02, 0.25, { type: 'triangle', v: 0.05, f2: 300 }); for (let i = 0; i < 3; i++) this.n(0.05 + i * 0.05, 0.05, { v: 0.06, f: 2000 + r() * 3000, q: 5 }); break;
      case 'rare': [0, 4, 7, 12, 16].forEach((s, i) => this.o(NOTE(72 + s), i * 0.05, 0.6, { type: 'triangle', v: 0.05, verb: 0.7 })); break;
      case 'pickup': this.o(NOTE(84 + Math.floor(r() * 5) * 2), 0, 0.12, { type: 'sine', v: 0.035, verb: 0.3 }); break;
      // 도구 발사
      case 'swing': this.n(0, 0.16, { v: 0.12, type: 'bandpass', f: 600, f2: 2500, q: 1.2, verb: 0.05 }); break;
      case 'heavy': this.n(0, 0.3, { v: 0.16, type: 'bandpass', f: 300, f2: 1500, q: 1 }); break;
      case 'slam': this.o(80, 0, 0.45, { v: 0.25, f2: 35 }); this.n(0, 0.4, { v: 0.25, type: 'lowpass', f: 900, f2: 100, verb: 0.4 }); break;
      case 'pew': this.o(1600, 0, 0.12, { type: 'square', v: 0.035, f2: 300, q: ['lowpass', 3000, 1] }); this.n(0, 0.05, { v: 0.05, type: 'highpass', f: 3000 }); break;
      case 'net': this.n(0, 0.15, { v: 0.12, type: 'bandpass', f: 1200, f2: 400, q: 2 }); this.o(300, 0, 0.1, { v: 0.05, f2: 600 }); break;
      case 'whirr': this.o(220, 0, 0.5, { type: 'sawtooth', v: 0.03, f2: 440, q: ['bandpass', 800, 3] }); break;
      case 'whip': this.n(0, 0.08, { v: 0.15, type: 'highpass', f: 2500 }); this.o(1800, 0, 0.06, { type: 'square', v: 0.03, f2: 600 }); break;
      case 'sonic': this.o(200, 0, 0.5, { type: 'sine', v: 0.12, f2: 60, verb: 0.4 }); this.o(400, 0, 0.4, { type: 'triangle', v: 0.05, f2: 120 }); break;
      case 'zap': for (let i = 0; i < 4; i++) this.o(800 + r() * 2000, i * 0.025, 0.04, { type: 'square', v: 0.035 }); this.n(0, 0.15, { v: 0.1, type: 'highpass', f: 3000 }); break;
      case 'throw': this.n(0, 0.2, { v: 0.08, type: 'bandpass', f: 500, f2: 1400 }); break;
      case 'boom': this.o(70, 0, 0.6, { v: 0.3, f2: 30 }); this.n(0, 0.7, { v: 0.3, type: 'lowpass', f: 1500, f2: 80, verb: 0.5 }); this.n(0.05, 0.3, { v: 0.1, type: 'highpass', f: 3000, f2: 800 }); break;
      case 'drone': this.o(600, 0, 0.06, { type: 'square', v: 0.02, f2: 300 }); break;
      case 'place': this.o(300, 0, 0.3, { v: 0.1, f2: 150 }); this.o(900, 0.05, 0.4, { v: 0.04, verb: 0.6 }); break;
      case 'hook': this.n(0, 0.1, { v: 0.1, type: 'highpass', f: 2000 }); this.o(500, 0, 0.15, { type: 'square', v: 0.03, f2: 1500 }); break;
      // 위험·피해
      case 'hurt': this.o(180, 0, 0.25, { type: 'sawtooth', v: 0.09, f2: 80 }); this.n(0, 0.2, { v: 0.15, type: 'lowpass', f: 1200 }); break;
      case 'warn': this.o(880, 0, 0.12, { type: 'square', v: 0.035 }); this.o(660, 0.14, 0.12, { type: 'square', v: 0.035 }); this.o(880, 0.28, 0.12, { type: 'square', v: 0.035 }); break;
      case 'meteor': this.n(0, 1.1, { v: 0.1, type: 'bandpass', f: 3000, f2: 300, q: 1.5 }); break;
      case 'thunder': this.n(0, 0.08, { v: 0.3, type: 'highpass', f: 2000 }); this.n(0.05, 1.4, { v: 0.25, type: 'lowpass', f: 600, f2: 60, verb: 0.6 }); break;
      case 'lava': this.n(0, 0.8, { v: 0.18, type: 'lowpass', f: 300, f2: 900 }); this.o(55, 0, 0.8, { v: 0.12 }); break;
      case 'wind': this.n(0, 2.5, { v: 0.06, type: 'bandpass', f: 500, f2: 1200, q: 0.8, a: 0.8 }); break;
      // 화면·진행
      case 'ui': this.o(900, 0, 0.05, { type: 'triangle', v: 0.04, verb: 0 }); break;
      case 'open': this.o(500, 0, 0.12, { type: 'sine', v: 0.06, f2: 900 }); this.n(0, 0.1, { v: 0.04, type: 'highpass', f: 4000 }); break;
      case 'close': this.o(800, 0, 0.12, { type: 'sine', v: 0.05, f2: 400 }); break;
      case 'equip': this.n(0, 0.08, { v: 0.15, type: 'lowpass', f: 1400 }); this.o(220, 0, 0.1, { type: 'square', v: 0.05, f2: 110 }); this.o(1300, 0.06, 0.15, { type: 'triangle', v: 0.04, verb: 0.4 }); break;
      case 'suit': this.n(0, 0.35, { v: 0.12, type: 'bandpass', f: 1500, f2: 400, q: 1 }); [0, 7, 12].forEach((s, i) => this.o(NOTE(67 + s), 0.1 + i * 0.06, 0.3, { type: 'triangle', v: 0.05, verb: 0.5 })); break;
      case 'buy': this.o(NOTE(76), 0, 0.12, { type: 'triangle', v: 0.07 }); this.o(NOTE(83), 0.08, 0.2, { type: 'triangle', v: 0.07 }); this.n(0, 0.05, { v: 0.05, type: 'highpass', f: 6000 }); break;
      case 'success': [60, 64, 67, 72, 76].forEach((m, i) => this.o(NOTE(m + 12), i * 0.06, 0.4, { type: 'triangle', v: 0.06, verb: 0.5 })); break;
      case 'fail': this.o(300, 0, 0.35, { type: 'sawtooth', v: 0.05, f2: 110, q: ['lowpass', 1200, 1] }); this.o(220, 0.12, 0.35, { type: 'sawtooth', v: 0.04, f2: 90, q: ['lowpass', 900, 1] }); break;
      case 'tick': this.o(1800 + r() * 200, 0, 0.025, { type: 'square', v: 0.025, verb: 0 }); break;
      case 'reel': this.n(0, 0.06, { v: 0.2, type: 'lowpass', f: 900 }); this.o(160, 0, 0.08, { type: 'square', v: 0.06, f2: 80 }); break;
      case 'win1': [72, 76, 79].forEach((m, i) => this.o(NOTE(m), i * 0.07, 0.3, { type: 'triangle', v: 0.06, verb: 0.4 })); break;
      case 'win2': [72, 76, 79, 84, 88].forEach((m, i) => this.o(NOTE(m), i * 0.07, 0.5, { type: 'triangle', v: 0.07, verb: 0.5 })); break;
      case 'jackpot': for (let i = 0; i < 12; i++) this.o(NOTE(72 + [0, 4, 7, 12, 16, 19, 24][i % 7]), i * 0.08, 0.6, { type: i % 2 ? 'triangle' : 'square', v: 0.05, verb: 0.6 }); this.n(0, 1.2, { v: 0.08, type: 'highpass', f: 6000 }); break;
      case 'build': this.o(NOTE(60 + (x.i || 0) * 2), 0, 0.18, { type: 'square', v: 0.04, q: ['lowpass', 2400, 1] }); this.n(0, 0.08, { v: 0.1, type: 'lowpass', f: 1000 }); break;
      case 'conquer': [60, 64, 67, 72, 67, 72, 76, 84].forEach((m, i) => this.o(NOTE(m), i * 0.11, 0.6, { type: 'triangle', v: 0.07, verb: 0.6 })); this.o(NOTE(36), 0, 1.6, { type: 'sawtooth', v: 0.05, q: ['lowpass', 500, 1] }); break;
      case 'launch': this.n(0, 3, { v: 0.25, type: 'lowpass', f: 200, f2: 1600, a: 0.3, verb: 0.3 }); this.o(50, 0, 3, { type: 'sawtooth', v: 0.08, f2: 220, q: ['lowpass', 400, 1] }); break;
      case 'land': this.n(0, 1.2, { v: 0.2, type: 'lowpass', f: 1600, f2: 200 }); this.o(60, 0.6, 0.6, { v: 0.2, f2: 30 }); break;
      case 'warp': this.o(200, 0, 1.4, { type: 'sawtooth', v: 0.05, f2: 2400, q: ['bandpass', 1200, 2] }); this.n(0, 1.4, { v: 0.1, type: 'bandpass', f: 400, f2: 6000 }); break;
      case 'died': this.o(NOTE(38), 0, 3.5, { type: 'sawtooth', v: 0.08, q: ['lowpass', 500, 1], a: 0.3, verb: 0.6 }); this.o(NOTE(45), 0.2, 3.3, { type: 'sawtooth', v: 0.05, q: ['lowpass', 600, 1], a: 0.3, verb: 0.6 }); this.o(NOTE(50), 0.4, 3.1, { type: 'sine', v: 0.06, a: 0.4, verb: 0.8 }); this.n(0, 0.4, { v: 0.2, type: 'lowpass', f: 300, verb: 0.6 }); break;
      case 'recover': [67, 71, 74, 79, 83].forEach((m, i) => this.o(NOTE(m), i * 0.05, 0.5, { type: 'sine', v: 0.06, verb: 0.6 })); break;
      case 'step': this.n(0, 0.04, { v: 0.03, type: 'lowpass', f: 700 + r() * 300, verb: 0 }); break;
    }
  }
  /** 계속 나는 소리(레이저·흡입기 등) */
  loop(id, on, kind) {
    if (!this.ctx) return; const L = this.loops[id];
    if (on && !L && this.p.snd) {
      const c = this.ctx, o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), bf = c.createBiquadFilter();
      const cfg = { beam: [880, 'sawtooth', 2400, 0.03], cone: [120, 'sawtooth', 600, 0.05], pull: [440, 'triangle', 1800, 0.035], grind: [180, 'square', 1200, 0.03], drone: [300, 'triangle', 1400, 0.012] }[kind] || [440, 'sine', 2000, 0.03];
      o.type = cfg[1]; o.frequency.value = cfg[0]; o2.type = 'sine'; o2.frequency.value = 6; const lg = c.createGain(); lg.gain.value = cfg[0] * 0.04; o2.connect(lg).connect(o.frequency);
      bf.type = 'lowpass'; bf.frequency.value = cfg[2]; g.gain.value = 0; g.gain.linearRampToValueAtTime(cfg[3], c.currentTime + 0.08);
      o.connect(bf).connect(g).connect(this.sfxG); o.start(); o2.start(); this.loops[id] = { o, o2, g };
    } else if (!on && L) { L.g.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.1); setTimeout(() => { try { L.o.stop(); L.o2.stop(); } catch {} }, 150); delete this.loops[id]; }
  }
  // ------------------------------------------------------------ 배경음악
  music(name) { if (this.theme && this.theme.name === name) return; const T = THEMES[name] || THEMES.temperate; this.theme = { name, ...T, scale: MODES[T.mode] }; this.step = 0; this.next = this.ctx ? this.ctx.currentTime + 0.1 : 0; this.mel = 0; }
  tick() {
    const c = this.ctx, th = this.theme; if (!c || !th || !this.p.bgm) { if (c && th) this.next = c.currentTime + 0.1; return; }
    const spb = 60 / th.bpm / 4; // 16분음표
    while (this.next < c.currentTime + 0.25) { this.beat(this.step, this.next - c.currentTime, spb, th); this.step++; this.next += spb; }
  }
  beat(s, t0, spb, th) {
    if (t0 < 0) t0 = 0; const bar = Math.floor(s / 16), st = s % 16, deg = th.prog[bar % th.prog.length], sc = th.scale, r = Math.random, M = this.musG;
    const nt = (d, oct = 0) => th.root + sc[((d % 7) + 7) % 7] + 12 * (Math.floor(d / 7) + oct);
    const chord = [nt(deg), nt(deg + 2), nt(deg + 4), nt(deg + 6)];
    // 패드
    if (st === 0 && th.pad) for (let i = 0; i < 3; i++) { this.o(NOTE(chord[i] + 12), t0, spb * 16 * 1.05, { type: 'sawtooth', v: 0.016 * th.pad, a: spb * 4, dest: M, verb: 0.5, det: (i - 1) * 9, q: ['lowpass', 900, 0.7] }); }
    // 베이스
    if (th.arp !== 'none' && (st === 0 || st === 8 || (st === 11 && r() < 0.5) || (st === 14 && th.drums === 2))) this.o(NOTE(chord[0] - 12), t0, spb * 3, { type: 'triangle', v: 0.08, dest: M, verb: 0.05 });
    // 아르페지오
    if (th.arp !== 'none' && st % 2 === 0) {
      const i = st / 2; let k = th.arp === 'up' ? i % 4 : th.arp === 'down' ? 3 - (i % 4) : th.arp === 'updown' ? [0, 1, 2, 3, 2, 1, 0, 1][i % 8] : Math.floor(r() * 4);
      if (r() > 0.12) this.o(NOTE(chord[k] + 12 + (i >= 4 && th.arp !== 'down' ? 12 : 0)), t0, spb * 1.8, { type: 'square', v: 0.016, dest: M, verb: 0.35, q: ['lowpass', 2200, 1] });
    }
    // 종소리 선율
    if (th.bell && (st === 0 || st === 6 || st === 10) && r() < 0.45 * th.bell) { this.mel += Math.floor(r() * 5) - 2; this.mel = Math.max(-2, Math.min(9, this.mel)); this.o(NOTE(nt(deg + this.mel, 2)), t0, 1.1, { type: 'sine', v: 0.03 * th.bell, dest: M, verb: 0.7 }); }
    // 드럼
    if (th.drums) {
      if (st === 0 || (th.drums === 2 && st === 8) || (st === 10 && r() < 0.3)) this.o(110, t0, 0.18, { type: 'sine', v: 0.14, f2: 40, dest: M, verb: 0 });
      if (st % 2 === 0) this.n(t0, 0.035, { v: st % 4 === 2 ? 0.035 : 0.018, type: 'highpass', f: 7000, dest: M, verb: 0 });
      if (th.drums === 2 && (st === 4 || st === 12)) this.n(t0, 0.12, { v: 0.06, type: 'bandpass', f: 1800, q: 0.8, dest: M, verb: 0.3 });
      if (th.perc && (st === 3 || st === 7 || st === 13) && r() < 0.6) this.o(700 + r() * 300, t0, 0.06, { type: 'triangle', v: 0.03, f2: 300, dest: M, verb: 0.2 });
    }
  }
}
