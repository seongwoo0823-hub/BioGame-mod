// 소리: 엔진·드리프트·바람(계속 도는 소리) · 효과음 모음(한 파일) · 상황별 배경음악 — 모두 직접 합성한 소리
const BASE = new URL('../sfx/', import.meta.url).href;
const LOOPS = { engine: 'engine.wav', engineBike: 'enginebike.wav', skid: 'skid.wav', wind: 'wind.wav' };
// 효과음 모음 안의 위치 [시작, 길이] (초)
const CLIP = {"count":[0.09,0.852],"go":[1.032,1.662],"lap":[2.784,1.612],"final":[4.4859,1.912],"finish":[6.4879,3.612],"lose":[10.1899,2.512],"nitro":[12.7919,1.35],"mini":[14.2319,0.55],"miniP":[14.8719,1.0],"exceed":[15.9619,3.412],"pad":[19.4639,0.8],"charge":[20.3539,0.32],"gauge":[20.7639,1.362],"exready":[22.2159,2.212],"box":[24.5178,0.25],"item":[24.8578,1.162],"missile":[26.1098,0.8],"lock":[26.9998,0.07],"shoot":[27.1598,0.32],"drop":[27.5698,0.3],"shield":[27.9598,2.112],"shieldbreak":[30.1618,1.312],"shock":[31.5638,1.5],"fog":[33.1538,0.95],"magnet":[34.1938,0.7],"explode":[34.9838,2.162],"hit":[37.2358,0.5],"spin":[37.8258,0.95],"wall":[38.8658,0.4],"bump":[39.3558,0.24],"land":[39.6858,0.3],"jump":[40.0758,0.3],"fall":[40.4658,0.9],"respawn":[41.4558,1.512],"draft":[43.0578,0.65],"drift":[43.7978,0.16],"slip":[44.0478,0.55],"bubble":[44.6878,0.7],"ui":[45.4777,0.1],"uiback":[45.6677,0.08],"uiok":[45.8377,0.912],"horn":[46.8397,0.38]};
// 배경음악: 되풀이 길이(초). 파일 앞에 0.25초 여유가 있어 끊김 없이 이어짐
const TRACK = { race: 48, night: 51.2, funk: 52.6027, lobby: 64, result: 14.3284 };
const LEAD = 0.25;
const store = (k, v) => { try { if (v === undefined) return localStorage.getItem('biokartx_' + k); localStorage.setItem('biokartx_' + k, v); } catch (e) { return null; } };

export const audio = {
  ctx: null, buf: {}, wait: {}, master: null, sfxG: null, bgmG: null, loops: {}, bgmSrc: null, bgmName: '', want: '',
  vol: { sfx: +(store('vsfx') ?? 0.8), bgm: +(store('vbgm') ?? 0.45) },
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    this.ctx = new C();
    // 소리가 겹쳐도 찢어지지 않게 마지막에 눌러줌
    this.master = this.ctx.createDynamicsCompressor(); this.master.threshold.value = -10; this.master.ratio.value = 6; this.master.attack.value = 0.004; this.master.release.value = 0.16; this.master.connect(this.ctx.destination);
    this.sfxG = this.ctx.createGain(); this.sfxG.gain.value = this.vol.sfx; this.sfxG.connect(this.master);
    this.bgmG = this.ctx.createGain(); this.bgmG.gain.value = this.vol.bgm * 0.8; this.bgmG.connect(this.master);
    this.load('sfx', 'sfx.mp3'); for (const k in LOOPS) this.load(k, LOOPS[k]);
    document.addEventListener('visibilitychange', () => { if (!this.ctx) return; if (document.hidden) this.ctx.suspend(); else this.ctx.resume(); });
    if (this.want) this.bgm(this.want);
  },
  load(k, file) {
    return this.wait[k] || (this.wait[k] = (async () => {
      try { const r = await fetch(BASE + file); const a = await r.arrayBuffer(); this.buf[k] = await new Promise((ok, no) => this.ctx.decodeAudioData(a, ok, no)); return this.buf[k]; }
      catch (e) { delete this.wait[k]; return null; /* 소리 파일이 없어도 게임은 계속 */ }
    })());
  },
  setVol(kind, v) { this.vol[kind] = v; store(kind === 'sfx' ? 'vsfx' : 'vbgm', v); if (this.ctx) (kind === 'sfx' ? this.sfxG : this.bgmG).gain.value = kind === 'sfx' ? v : v * 0.8; },
  play(k, o = {}) {
    const c = CLIP[k], b = this.buf.sfx; if (!this.ctx || !b || !c || o.vol === 0) return;
    const s = this.ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = o.rate || 1;
    const g = this.ctx.createGain(); g.gain.value = o.vol ?? 1; s.connect(g); g.connect(this.sfxG); s.start(0, c[0], c[1] + 0.04);
    s.onended = () => g.disconnect();
  },
  // 계속 도는 소리 (엔진·타이어·바람)
  loop(name, k, vol, rate) {
    if (!this.ctx) return;
    let L = this.loops[name];
    if (!L) {
      if (!this.buf[k] || vol <= 0) return;
      const s = this.ctx.createBufferSource(); s.buffer = this.buf[k]; s.loop = true;
      const g = this.ctx.createGain(); g.gain.value = 0; s.connect(g); g.connect(this.sfxG); s.start();
      L = this.loops[name] = { s, g };
    }
    const t = this.ctx.currentTime;
    L.g.gain.setTargetAtTime(vol, t, 0.05); L.s.playbackRate.setTargetAtTime(rate, t, 0.05);
  },
  stopLoops() { for (const k in this.loops) { try { this.loops[k].s.stop(); } catch (e) {} } this.loops = {}; },
  // 배경음악: 이름(race·night·funk·lobby·result) 또는 false
  async bgm(name) {
    this.want = name || ''; if (!this.ctx) return;
    if (this.bgmSrc && (!name || this.bgmName !== name)) {
      const { s, g } = this.bgmSrc, t = this.ctx.currentTime; this.bgmSrc = null; this.bgmName = '';
      g.gain.setTargetAtTime(0, t, 0.12); try { s.stop(t + 0.6); } catch (e) {}
    }
    if (!name) return;
    if (this.bgmSrc) { this.bgmRate(1); return; }
    const b = await this.load('bgm_' + name, `bgm_${name}.mp3`);
    if (!b || this.want !== name || this.bgmSrc) return;
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = b; s.loop = true; s.loopStart = LEAD; s.loopEnd = Math.min(b.duration, LEAD + TRACK[name]);
    s.connect(g); g.connect(this.bgmG); s.start(0, LEAD); this.bgmSrc = { s, g }; this.bgmName = name;
  },
  // 미리 받아두기 (출발 신호에 맞춰 바로 나오게)
  preload(name) { if (this.ctx) this.load('bgm_' + name, `bgm_${name}.mp3`); },
  // 마지막 바퀴: 빠르게
  bgmRate(r) { if (this.bgmSrc) this.bgmSrc.s.playbackRate.setTargetAtTime(r, this.ctx.currentTime, 0.2); },
  ui() { this.play('ui'); },
};
