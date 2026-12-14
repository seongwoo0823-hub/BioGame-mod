// 소리: 엔진(속도에 따라 음높이) · 드리프트 · 효과음 · 배경음악 · 합성 효과음(카운트다운 등)
const BASE = new URL('../sfx/', import.meta.url).href;
const FILES = {
  engine: '01_engine_kart_loop.wav', engineBike: '01_engine_bike_loop.wav', skid: '03_drift_skid.wav', bgm: '06_bgm.wav',
  nitro: '02_booster_nitro.mp3', atp: '02_booster_atp_bio.mp3', crash: '04_impact_crash.mp3', wall: '04_impact_wall_bump.mp3',
  horn: '05_horn_beep_beep.mp3', chime: '05_item_get_chime.mp3',
};
const store = (k, v) => { try { if (v === undefined) return localStorage.getItem('biokartx_' + k); localStorage.setItem('biokartx_' + k, v); } catch (e) { return null; } };

export const audio = {
  ctx: null, buf: {}, master: null, sfxG: null, bgmG: null, loops: {}, bgmSrc: null,
  vol: { sfx: +(store('vsfx') ?? 0.8), bgm: +(store('vbgm') ?? 0.45) },
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    this.ctx = new C();
    this.master = this.ctx.createGain(); this.master.connect(this.ctx.destination);
    this.sfxG = this.ctx.createGain(); this.sfxG.gain.value = this.vol.sfx; this.sfxG.connect(this.master);
    this.bgmG = this.ctx.createGain(); this.bgmG.gain.value = this.vol.bgm; this.bgmG.connect(this.master);
    for (const k in FILES) this.load(k);
    document.addEventListener('visibilitychange', () => { if (!this.ctx) return; if (document.hidden) this.ctx.suspend(); else this.ctx.resume(); });
  },
  async load(k) {
    try { const r = await fetch(BASE + FILES[k]); const a = await r.arrayBuffer(); this.buf[k] = await new Promise((ok, no) => this.ctx.decodeAudioData(a, ok, no)); }
    catch (e) { /* 소리 파일이 없어도 게임은 계속 */ }
  },
  setVol(kind, v) { this.vol[kind] = v; store(kind === 'sfx' ? 'vsfx' : 'vbgm', v); if (this.ctx) (kind === 'sfx' ? this.sfxG : this.bgmG).gain.value = v; },
  play(k, o = {}) {
    if (!this.ctx || !this.buf[k]) return;
    const s = this.ctx.createBufferSource(); s.buffer = this.buf[k]; s.playbackRate.value = o.rate || 1;
    const g = this.ctx.createGain(); g.gain.value = o.vol ?? 1; s.connect(g); g.connect(this.sfxG); s.start();
  },
  // 계속 도는 소리 (엔진·스키드)
  loop(name, k, vol, rate) {
    if (!this.ctx) return;
    let L = this.loops[name];
    if (!L) {
      if (!this.buf[k]) return;
      const s = this.ctx.createBufferSource(); s.buffer = this.buf[k]; s.loop = true;
      const g = this.ctx.createGain(); g.gain.value = 0; s.connect(g); g.connect(this.sfxG); s.start();
      L = this.loops[name] = { s, g };
    }
    const t = this.ctx.currentTime;
    L.g.gain.setTargetAtTime(vol, t, 0.05); L.s.playbackRate.setTargetAtTime(rate, t, 0.05);
  },
  stopLoops() { for (const k in this.loops) { try { this.loops[k].s.stop(); } catch (e) {} } this.loops = {}; },
  bgm(on) {
    if (!this.ctx) return;
    if (on && !this.bgmSrc && this.buf.bgm) { const s = this.ctx.createBufferSource(); s.buffer = this.buf.bgm; s.loop = true; s.connect(this.bgmG); s.start(); this.bgmSrc = s; }
    if (!on && this.bgmSrc) { try { this.bgmSrc.stop(); } catch (e) {} this.bgmSrc = null; }
  },
  // 합성음: 카운트다운 삐 · 버튼 · 랩 · 결승
  beep(freq = 660, dur = 0.12, type = 'square', vol = 0.18, slide = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.sfxG); o.start(t); o.stop(t + dur + 0.02);
  },
  ui() { this.beep(880, 0.05, 'triangle', 0.12); },
  fanfare() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.beep(f, 0.22, 'triangle', 0.16), i * 120)); },
};
