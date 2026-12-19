/* O₂ 익스프레스 · 라디오: 즉석 합성 음악 방송 3개 (저작권 걱정 없는 자체 작곡 패턴) */
(function () {
  'use strict';
  const O2 = window.O2, AU = O2.AU;
  const R = O2.RADIO = {st: -1, vol: 0.32};
  const midi = n => 440 * Math.pow(2, (n - 69) / 12);
  // 코드: 근음(midi) + 구성음
  const STATIONS = [
    {name: '심박 FM', tag: '로파이 · 72bpm', bpm: 72, swing: 0, prog: [[57, [0, 3, 7, 10]], [53, [0, 4, 7, 11]], [48, [0, 4, 7, 9]], [55, [0, 4, 7, 10]]],
      kick: 'heart', hat: 0.5, lead: [0, 3, 7, 10, 12, 10, 7, 3], leadEvery: 2, wave: 'triangle', padWave: 'sine'},
    {name: '혈장 재즈', tag: '스윙 · 100bpm', bpm: 100, swing: 0.18, prog: [[50, [0, 3, 7, 10]], [55, [0, 4, 7, 10]], [48, [0, 4, 7, 11]], [57, [0, 4, 7, 10]]],
      kick: 'soft', hat: 1, bass: 'walk', lead: [7, 9, 12, 14, 12, 9, 7, 4], leadEvery: 1, wave: 'sine', padWave: 'triangle'},
    {name: '뉴런 일렉트로', tag: '일렉트로 · 122bpm', bpm: 122, swing: 0, prog: [[45, [0, 3, 7, 12]], [41, [0, 4, 7, 12]], [48, [0, 4, 7, 12]], [43, [0, 4, 7, 12]]],
      kick: 'four', hat: 1, arp: true, lead: [12, 15, 19, 24, 19, 15, 12, 7], leadEvery: 1, wave: 'sawtooth', padWave: 'sawtooth'},
  ];
  R.STATIONS = STATIONS;
  let out = null, timer = null, nextT = 0, step = 0, noiseBuf = null;
  function ensure() {
    const c = AU.ctx; if (!c || out) return !!c;
    out = c.createGain(); out.gain.value = R.vol; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5200; out.connect(lp); lp.connect(AU.out());
    noiseBuf = c.createBuffer(1, c.sampleRate * 0.3, c.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return true;
  }
  function note(f, t, dur, type, vol, attack) {
    const c = AU.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + (attack || 0.01)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05);
  }
  function kick(t, v, f0) { const c = AU.ctx, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(f0 || 120, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.18);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.35); }
  function hat(t, v) { const c = AU.ctx, s = c.createBufferSource(); s.buffer = noiseBuf; const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7000;
    const g = c.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05); s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + 0.08); }
  function schedule() {
    const c = AU.ctx; if (!c || R.st < 0) return;
    const S = STATIONS[R.st], spb = 60 / S.bpm / 2;   // 8분음표
    while (nextT < c.currentTime + 0.25) {
      const bar = Math.floor(step / 8) % S.prog.length, i = step % 8, [root, ch] = S.prog[bar];
      const t = nextT + (i % 2 ? S.swing * spb : 0);
      // 드럼
      if (S.kick === 'heart') { if (i === 0 || i === 4) kick(t, 0.5, 90); if (i === 1 || i === 5) kick(t + 0.02, 0.32, 80); }
      else if (S.kick === 'four') { if (i % 2 === 0) kick(t, 0.55); }
      else if (S.kick === 'soft') { if (i === 0 || i === 5) kick(t, 0.3, 80); }
      if (S.hat && (S.hat === 1 || i % 2 === 1)) hat(t, i % 2 ? 0.05 : 0.03);
      // 패드 (마디 시작)
      if (i === 0) ch.forEach(n => note(midi(root + 12 + n), t, spb * 8, S.padWave, S.padWave === 'sawtooth' ? 0.018 : 0.04, 0.25));
      // 베이스
      if (S.bass === 'walk') note(midi(root - 12 + [0, 4, 7, 9, 12, 9, 7, 4][i]), t, spb * 0.9, 'triangle', 0.12);
      else if (i === 0 || i === 3 || i === 6) note(midi(root - 12), t, spb * 1.6, S.kick === 'four' ? 'square' : 'sine', S.kick === 'four' ? 0.05 : 0.13);
      // 아르페지오 · 선율
      if (S.arp) note(midi(root + 24 + ch[i % ch.length]), t, spb * 0.8, 'sawtooth', 0.02);
      if (step % (8 * S.leadEvery * 2) >= 8 * S.leadEvery && (i % 2 === 0 || S.swing)) note(midi(root + 24 + S.lead[(i + bar * 3) % S.lead.length]), t, spb * 1.5, S.wave, S.wave === 'sawtooth' ? 0.02 : 0.05);
      nextT += spb; step++;
    }
  }
  R.set = function (st) {
    if (!ensure()) return;
    R.st = st; step = 0; nextT = AU.ctx.currentTime + 0.1;
    if (timer) { clearInterval(timer); timer = null; }
    if (st >= 0) timer = setInterval(schedule, 80);
  };
  R.next = function () { R.set(R.st + 1 >= STATIONS.length ? -1 : R.st + 1); return R.st; };
  R.cur = () => R.st >= 0 ? STATIONS[R.st] : null;
})();
