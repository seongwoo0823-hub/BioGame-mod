// 소리: 주행음(엔진·타이어·바람·노면·관중, 옆을 지나는 카트) · 효과음 · 상황별 배경음악 — 모두 직접 합성한 소리
//  주행음과 부딪힘·부스터·폭발은 synth.js 가 계산으로 만들고, 신호음·멜로디는 sfx.mp3 한 파일에 모아 둠
import { LOOP, SHOT, SR, impulse, shot } from './synth.js';
const BASE = new URL('../sfx/', import.meta.url).href;
// 효과음 모음 안의 위치 [시작, 길이] (초)
const CLIP = {"count":[0.09,0.852],"go":[1.032,1.662],"lap":[2.784,1.612],"final":[4.4859,1.912],"finish":[6.4879,3.612],"lose":[10.1899,2.512],"nitro":[12.7919,1.35],"mini":[14.2319,0.55],"miniP":[14.8719,1.0],"exceed":[15.9619,3.412],"pad":[19.4639,0.8],"charge":[20.3539,0.32],"gauge":[20.7639,1.362],"exready":[22.2159,2.212],"box":[24.5178,0.25],"item":[24.8578,1.162],"missile":[26.1098,0.8],"lock":[26.9998,0.07],"shoot":[27.1598,0.32],"drop":[27.5698,0.3],"shield":[27.9598,2.112],"shieldbreak":[30.1618,1.312],"shock":[31.5638,1.5],"fog":[33.1538,0.95],"magnet":[34.1938,0.7],"explode":[34.9838,2.162],"hit":[37.2358,0.5],"spin":[37.8258,0.95],"wall":[38.8658,0.4],"bump":[39.3558,0.24],"land":[39.6858,0.3],"jump":[40.0758,0.3],"fall":[40.4658,0.9],"respawn":[41.4558,1.512],"draft":[43.0578,0.65],"drift":[43.7978,0.16],"slip":[44.0478,0.55],"bubble":[44.6878,0.7],"ui":[45.4777,0.1],"uiback":[45.6677,0.08],"uiok":[45.8377,0.912],"horn":[46.8397,0.38]};
// 배경음악: 되풀이 길이(초). 파일 앞에 0.25초 여유가 있어 끊김 없이 이어짐
const TRACK = { race: 48, night: 51.2, funk: 52.6027, lobby: 64, result: 14.3284 };
const LEAD = 0.25;
const store = (k, v) => { try { if (v === undefined) return localStorage.getItem('biokartx_' + k); localStorage.setItem('biokartx_' + k, v); } catch (e) { return null; } };
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
// 배경음악을 잠깐 낮추는 소리와 정도
const DUCK = { explode: 0.45, shock: 0.5, final: 0.4, go: 0.5, exceed: 0.5, finish: 0.3, hit: 0.6, wall3: 0.65, nitro: 0.75 };
// 같은 소리가 한꺼번에 쏟아지지 않게: 최소 간격(초)
const GAP = { bump: 0.07, wall: 0.07, land: 0.08, hit: 0.06, explode: 0.05, box: 0.05, lock: 0.05 };
// 기어: 이 속력(최고 속력 대비)에서 윗단으로 바뀜
const GEAR = [0, 0.2, 0.4, 0.62, 0.84, 1.5];

export const audio = {
  ctx: null, buf: {}, wait: {}, master: null, sfxG: null, bgmG: null, loops: {}, bgmSrc: null, bgmName: '', want: '', last: {}, eng: null,
  vol: { sfx: +(store('vsfx') ?? 0.8), bgm: +(store('vbgm') ?? 0.45) },
  init() {
    if (this.ctx) { if (this.ctx.state !== 'running' && !document.hidden) this.ctx.resume().catch(() => {}); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    this.ctx = new C(); this.build(this.ctx, this.ctx.destination);
    // 아이폰: 첫 손길에서 아무 소리도 없는 조각을 한 번 틀어야 그 뒤로 소리가 남
    try { const s = this.ctx.createBufferSource(); s.buffer = this.ctx.createBuffer(1, 1, 22050); s.connect(this.ctx.destination); s.start(0); this.ctx.resume && this.ctx.resume().catch(() => {}); } catch (e) {}
    this.load('sfx', 'sfx.mp3'); this.bake();
    document.addEventListener('visibilitychange', () => { if (!this.ctx) return; if (document.hidden) this.ctx.suspend(); else this.ctx.resume().catch(() => {}); });
    if (this.want) this.bgm(this.want);
  },
  // 소리 길: 효과음 · 주행음 · 배경음악 → 눌러 주기 → 마지막 안전장치 (시험 도구는 OfflineAudioContext 로 같은 길을 만듦)
  build(c, dest) {
    const G = (v, to) => { const g = c.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -3; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.08; lim.connect(G(0.89, dest));
    this.master = c.createDynamicsCompressor(); this.master.threshold.value = -14; this.master.knee.value = 10; this.master.ratio.value = 4; this.master.attack.value = 0.006; this.master.release.value = 0.18; this.master.connect(lim);
    this.sfxG = G(this.vol.sfx, this.master); this.shotG = G(1, this.sfxG); this.driveG = G(1, this.sfxG);
    this.duckG = G(1, this.master); this.bgmG = G(this.vol.bgm * 0.8, this.duckG);
    // 터널 울림
    try { const I = impulse(), b = c.createBuffer(2, I[0].length, SR); b.copyToChannel(I[0], 0); b.copyToChannel(I[1], 1); const v = c.createConvolver(); v.normalize = false; v.buffer = b; this.wet = G(0); this.driveG.connect(this.wet); this.shotG.connect(this.wet); this.wet.connect(v); v.connect(G(0.55, this.sfxG)); } catch (e) { this.wet = null; }
  },
  put(k, a) { const b = this.ctx.createBuffer(1, a.length, SR); b.copyToChannel(a, 0); this.buf[k] = b; },
  // 합성: 쉬는 시간에 하나씩 (화면이 멈칫하지 않게). 주행음부터
  bake() {
    const q = [...Object.keys(LOOP).map(k => ['~' + k, LOOP[k]]), ...Object.keys(SHOT).map(k => ['!' + k, () => shot(k)])], idle = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 250 }) : f => setTimeout(f, 24);
    const step = () => { const j = q.shift(); if (!j) return; if (!this.buf[j[0]]) try { this.put(j[0], j[1]()); } catch (e) { console.warn(e); } idle(step); }; idle(step);
  },
  load(k, file) {
    return this.wait[k] || (this.wait[k] = (async () => {
      try { const r = await fetch(BASE + file); const a = await r.arrayBuffer(); this.buf[k] = await new Promise((ok, no) => this.ctx.decodeAudioData(a, ok, no)); return this.buf[k]; }
      catch (e) { delete this.wait[k]; return null; /* 소리 파일이 없어도 게임은 계속 */ }
    })());
  },
  setVol(kind, v) { this.vol[kind] = v; store(kind === 'sfx' ? 'vsfx' : 'vbgm', v); if (this.ctx) (kind === 'sfx' ? this.sfxG : this.bgmG).gain.value = kind === 'sfx' ? v : v * 0.8; },
  play(k, o = {}) {
    if (!this.ctx || o.vol === 0) return; if (k === 'wall') { this.crash(o.vol ?? 0.6, 1); return; }
    const syn = this.buf['!' + k], c = CLIP[k], b = syn || (c && this.buf.sfx); if (!b) return;
    const now = this.ctx.currentTime, gap = GAP[k]; if (gap) { if (now - (this.last[k] ?? -9) < gap) return; this.last[k] = now; }
    const s = this.ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = (o.rate || 1) * (syn ? 0.96 + Math.random() * 0.08 : 1);
    const g = this.ctx.createGain(); g.gain.value = o.vol ?? 1; s.connect(g); g.connect(this.shotG); if (syn) s.start(); else s.start(0, c[0], c[1] + 0.04);
    s.onended = () => g.disconnect(); this.duck(k, o.vol ?? 1);
  },
  duck(k, v) { const d = DUCK[k]; if (!d || v < 0.35 || !this.duckG) return; const t = this.ctx.currentTime, p = this.duckG.gain; p.cancelScheduledValues(t); p.setTargetAtTime(d, t, 0.02); p.setTargetAtTime(1, t + 0.35, 0.3); },
  // 벽에 부딪힌 세기(0~1)에 따라 다른 소리
  crash(v, soft) { const k = v < 0.3 ? 'wall1' : v < 0.65 ? 'wall2' : 'wall3'; if (!this.ctx) return; const now = this.ctx.currentTime; if (now - (this.last.wall ?? -9) < 0.07) return; this.last.wall = now; this.play(k, { vol: soft ? v : 0.55 + v * 0.45 }); },
  cheer(v = 1) { this.play('cheer', { vol: v * 0.8 }); },

  // ---------- 주행음: 한 번 만들어 두고 세기·빠르기만 바꿈
  node(key, pan) {
    const b = this.buf['~' + key]; if (!b) return null; const c = this.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; s.connect(g);
    let p = null; if (pan && c.createStereoPanner) { p = c.createStereoPanner(); g.connect(p); p.connect(this.driveG); } else g.connect(this.driveG); s.start(0, Math.random() * b.duration); return { s, g, p };
  },
  // D: 내 카트 {on,bike,v(m/s),load,rev,air,boost,slip,floor,tunnel,crowd,fin} · near: 가까운 카트 셋 {r,d,v,dv,pan,boost}
  drive(D, near, dt = 0.016) {
    const c = this.ctx; if (!c) return; let E = this.eng; const t = c.currentTime;
    if (!E || E.bike !== D.bike) { if (!this.buf['~bikeHi'] || !this.buf['~crowd']) return; if (E) this.stopLoops(); const p = D.bike ? 'bike' : 'eng'; E = this.eng = { bike: D.bike, gear: 0, rpm: 0.2, shift: 0, load: 0, lo: this.node(p + 'Lo'), hi: this.node(p + 'Hi'), sq: this.node('squeal'), sc: this.node('scrub'), wi: this.node('wind'), gr: this.node('gravel'), cr: this.node('crowd'), o: near.map((_, i) => this.node(i % 2 ? 'bikeHi' : 'engHi', true)) }; }
    const on = D.on ? 1 : 0, k = clamp(D.v / 46, 0, 1.4), set = (n, vol, rate, pan) => { if (!n) return; n.g.gain.setTargetAtTime(vol * on, t, 0.045); if (rate) n.s.playbackRate.setTargetAtTime(rate, t, 0.04); if (n.p && pan !== undefined) n.p.pan.setTargetAtTime(pan, t, 0.06); };
    // 기어: 단이 바뀌는 순간 회전수가 뚝 떨어졌다가 다시 올라감
    let g = E.gear; if (k > GEAR[g + 1] + 0.015 && g < 4) { E.gear = ++g; E.shift = 0.16; } else if (g > 0 && k < GEAR[g] - 0.05) E.gear = --g;
    const u = clamp((k - GEAR[g]) / (GEAR[g + 1] - GEAR[g]), 0, 1), idle = k < 0.03 ? 0.16 : 0; let want = D.rev ? 0.86 + 0.06 * Math.sin(t * 21) : Math.max(idle, 0.36 + g * 0.045 + u * (0.5 - g * 0.03)) * Math.min(1, 0.35 + k * 6); if (D.air) want = Math.min(1.15, want + 0.2);
    want += D.boost * 0.16; E.shift = Math.max(0, E.shift - dt); E.rpm += (want - E.rpm) * (1 - Math.exp(-dt * (E.shift > 0 ? 22 : 9)));
    E.load += ((E.shift > 0 ? 0.25 : Math.max(D.load || D.rev ? 1 : 0.18, D.boost ? 1 : 0)) - E.load) * (1 - Math.exp(-dt * 12));
    const fq = 34 + E.rpm * 132, x = clamp((E.rpm - 0.3) / 0.45, 0, 1), L = E.load, dim = D.fin ? 0.5 : 1;
    set(E.lo, (0.30 * (1 - x * 0.72) + 0.10 * (1 - L)) * dim, fq / 46); set(E.hi, (0.05 + 0.24 * x) * (0.4 + 0.6 * L) * dim, fq / 96);
    // 타이어: 옆으로 밀리는 만큼 · 바닥 종류에 따라 끼익(포장) 또는 쓸리는 소리
    const hard = D.floor === 'asphalt' ? 1 : D.floor === 'wet' ? 0.45 : 0.12, sl = D.slip; set(E.sq, sl * sl * 0.20 * hard, 0.88 + sl * 0.24 + Math.min(0.1, k * 0.06)); set(E.sc, sl * (0.13 + (1 - hard) * 0.2), 0.85 + sl * 0.3);
    set(E.wi, Math.min(0.42, Math.max(0, k - 0.45) ** 1.3 * 0.5) + D.boost * 0.14 + (D.air ? 0.08 * k : 0), 0.75 + k * 0.45);
    set(E.gr, D.air ? 0 : Math.min(1, k * 1.3) * (hard === 1 ? 0.055 : D.floor === 'wet' ? 0.1 : 0.2), 0.55 + k * 0.6); set(E.cr, D.crowd * D.crowd * 0.20, 1);
    // 지나가는 카트: 다가오면 높고 멀어지면 낮게
    near.forEach((n, i) => { const a = n.r ? clamp(1 - n.d / 48, 0, 1) ** 2 * 0.2 : 0; set(E.o[i], a, clamp((0.62 + Math.min(1.3, n.v / 46) * 0.62 + (n.boost ? 0.14 : 0)) * 340 / (340 + (n.dv || 0) * 1.6), 0.4, 2.2), n.pan || 0); });
    if (this.wet) this.wet.gain.setTargetAtTime(D.tunnel ? 0.5 : 0, t, 0.18);
  },
  stopLoops() {
    const E = this.eng; this.eng = null; if (this.wet) this.wet.gain.setTargetAtTime(0, this.ctx.currentTime, 0.1); if (!E) return; const t = this.ctx.currentTime;
    for (const n of [E.lo, E.hi, E.sq, E.sc, E.wi, E.gr, E.cr, ...E.o]) if (n) { n.g.gain.cancelScheduledValues(t); n.g.gain.setTargetAtTime(0, t, 0.02); n.s.onended = () => { n.g.disconnect(); if (n.p) n.p.disconnect(); }; try { n.s.stop(t + 0.15); } catch (e) {} }
  },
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
