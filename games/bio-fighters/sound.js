/* 바이오 파이터즈 3D — 소리: 겹겹이 만든 타격음(저음 울림+살 때리는 소리+갈라지는 소리), 막기·벽·잡기, 배경음악 6곡. 모두 직접 합성 */
(function () {
  'use strict';
  let ac = null, master, fxBus, bgBus, SR = 44100; const B = {}, S = { on: true, bgm: true };
  try { S.on = localStorage.getItem('bf_snd') !== '0'; S.bgm = localStorage.getItem('bf_bgm') !== '0'; } catch (e) { /* 무시 */ }
  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return ac; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; ac = new AC(); SR = ac.sampleRate;
    const cp = ac.createDynamicsCompressor(); cp.threshold.value = -14; cp.ratio.value = 5; cp.attack.value = 0.002; cp.release.value = 0.14; cp.connect(ac.destination); master = ac.createGain(); master.gain.value = 0.9; master.connect(cp); fxBus = ac.createGain(); fxBus.connect(master); bgBus = ac.createGain(); bgBus.gain.value = 0.34; bgBus.connect(master);
    const rv = ac.createConvolver(), n = (SR * 0.9) | 0, b = ac.createBuffer(2, n, SR); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.4); } rv.buffer = b; const rg = ac.createGain(); rg.gain.value = 0.16; fxBus.connect(rv); rv.connect(rg); rg.connect(master); return ac;
  }
  /* 파형 만들기 도구 */
  const sm = (d, f) => { const n = (d * SR) | 0, a = new Float32Array(n); f(a, n); let m = 0; for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(a[i])); if (m > 0) for (let i = 0; i < n; i++) a[i] *= 0.95 / m; const fade = Math.min(n, 300); for (let i = 0; i < fade; i++) a[n - 1 - i] *= i / fade; const b = ac.createBuffer(1, n, SR); b.copyToChannel(a, 0); return b; };
  const sat = (x, k) => Math.tanh(x * k);
  const thud = (a, n, f0, f1, dec, g, at) => { let p = 0; for (let i = (at || 0) * SR | 0, k = 0; i < n; i++, k++) { const t = k / SR; p += (f1 + (f0 - f1) * Math.exp(-t * 34)) / SR; a[i] += Math.sin(p * 6.2832) * Math.exp(-t / dec) * g; } };
  const noise = (a, n, lp, hp, dec, g, at, att) => { let l = 0, l2 = 0, h = 0; const kl = 1 - Math.exp(-6.2832 * lp / SR), kh = 1 - Math.exp(-6.2832 * hp / SR); for (let i = (at || 0) * SR | 0, k = 0; i < n; i++, k++) { const t = k / SR, x = Math.random() * 2 - 1; l += (x - l) * kl; l2 += (l - l2) * kl; h += (l2 - h) * kh; const e = att && t < att ? t / att : Math.exp(-(t - (att || 0)) / dec); a[i] += (l2 - h) * e * g; } };
  const crack = (a, n, g, at, c) => { for (let q = 0; q < c; q++) { const s = ((at + Math.random() * 0.035) * SR) | 0, f = 900 + Math.random() * 2600, d = 0.003 + Math.random() * 0.008; for (let k = 0; k < d * 6 * SR && s + k < n; k++) { const t = k / SR; a[s + k] += Math.sin(6.2832 * f * t) * Math.exp(-t / d) * g * (Math.random() * 0.5 + 0.5); } } };
  const tone = (a, n, L, dec, g, at) => { for (const [f, w] of L) for (let i = (at || 0) * SR | 0, k = 0; i < n; i++, k++) { const t = k / SR; a[i] += Math.sin(6.2832 * f * t) * Math.exp(-t / (dec * (1 - w * 0.3))) * w * g; } };
  const drive = (a, n, k) => { for (let i = 0; i < n; i++) a[i] = sat(a[i], k); };
  const zap = (a, n, f, dec, g) => { let p = 0; for (let i = 0; i < n; i++) { const t = i / SR; p += (f + Math.random() * f * 1.2 * (Math.sin(t * 900) > 0 ? 1 : 0.2)) / SR; a[i] += ((p % 1) * 2 - 1) * Math.exp(-t / dec) * g; } };
  const MK = {
    // 때리는 소리: 가벼움·보통·묵직·결정타
    hL: () => sm(0.22, (a, n) => { noise(a, n, 5200, 500, 0.022, 1.6); thud(a, n, 300, 120, 0.05, 0.9); crack(a, n, 0.25, 0, 3); drive(a, n, 1.8); }),
    hM: () => sm(0.34, (a, n) => { noise(a, n, 3800, 260, 0.036, 2); thud(a, n, 250, 78, 0.09, 1.4); noise(a, n, 900, 60, 0.07, 2.4, 0.004); crack(a, n, 0.35, 0.002, 6); drive(a, n, 2.2); }),
    hH: () => sm(0.6, (a, n) => { noise(a, n, 3000, 150, 0.05, 2.4); thud(a, n, 230, 50, 0.17, 2); noise(a, n, 700, 40, 0.12, 3.2, 0.006); crack(a, n, 0.55, 0.004, 12); drive(a, n, 2.6); }),
    hX: () => sm(1.1, (a, n) => { noise(a, n, 5200, 150, 0.05, 2.6); thud(a, n, 260, 38, 0.36, 2.6); noise(a, n, 520, 30, 0.3, 3.4, 0.008); crack(a, n, 0.7, 0.004, 22); noise(a, n, 6000, 1800, 0.3, 0.5, 0.03); drive(a, n, 3); }),
    ch: () => sm(0.5, (a, n) => { zap(a, n, 240, 0.11, 0.8); noise(a, n, 9000, 3000, 0.10, 0.9); tone(a, n, [[1860, 0.4], [2790, 0.25]], 0.16, 0.5); drive(a, n, 1.6); }),
    kick: () => sm(0.32, (a, n) => { noise(a, n, 2600, 300, 0.03, 2.4); thud(a, n, 210, 66, 0.10, 1.6); noise(a, n, 7000, 2400, 0.012, 1.2); drive(a, n, 2.2); }),
    slash: () => sm(0.42, (a, n) => { noise(a, n, 9000, 2800, 0.07, 1.6); tone(a, n, [[3300, 0.35], [4700, 0.28], [6100, 0.16]], 0.10, 0.7); noise(a, n, 1600, 200, 0.05, 1.6, 0.012); thud(a, n, 180, 80, 0.06, 0.7, 0.01); drive(a, n, 1.7); }),
    whipc: () => sm(0.3, (a, n) => { noise(a, n, 12000, 2600, 0.016, 2.6); noise(a, n, 5000, 900, 0.05, 0.9, 0.006); thud(a, n, 420, 160, 0.03, 0.7); drive(a, n, 2.4); }),
    blk: () => sm(0.26, (a, n) => { noise(a, n, 2200, 300, 0.028, 1.8); thud(a, n, 340, 180, 0.05, 1.1); tone(a, n, [[980, 0.3], [1510, 0.2]], 0.05, 0.6); drive(a, n, 1.7); }),
    blkH: () => sm(0.42, (a, n) => { noise(a, n, 1800, 160, 0.05, 2.2); thud(a, n, 260, 96, 0.10, 1.5); tone(a, n, [[720, 0.4], [1130, 0.25], [1790, 0.15]], 0.09, 0.8); drive(a, n, 2); }),
    clang: () => sm(0.5, (a, n) => { tone(a, n, [[1240, 0.5], [2080, 0.4], [3370, 0.35], [4590, 0.22]], 0.16, 0.8); noise(a, n, 8000, 2600, 0.02, 1.4); thud(a, n, 260, 120, 0.05, 0.7); drive(a, n, 1.5); }),
    wL: () => sm(0.2, (a, n) => { let l = 0, h = 0; for (let i = 0; i < n; i++) { const u = i / n, f = 700 + 2100 * Math.sin(u * 3.14), k = 1 - Math.exp(-6.28 * f / SR), x = Math.random() * 2 - 1; l += (x - l) * k; h += (l - h) * k * 0.5; a[i] = (l - h) * Math.sin(u * 3.14) ** 2; } }),
    wH: () => sm(0.34, (a, n) => { let l = 0, h = 0; for (let i = 0; i < n; i++) { const u = i / n, f = 260 + 1300 * Math.sin(u * 3.14) ** 2, k = 1 - Math.exp(-6.28 * f / SR), x = Math.random() * 2 - 1; l += (x - l) * k; h += (l - h) * k * 0.4; a[i] = (l - h) * Math.sin(u * 3.14) ** 1.6; } }),
    wS: () => sm(0.26, (a, n) => { let l = 0, h = 0; for (let i = 0; i < n; i++) { const u = i / n, f = 2200 + 4200 * u, k = 1 - Math.exp(-6.28 * f / SR), x = Math.random() * 2 - 1; l += (x - l) * k; h += (l - h) * 0.32; a[i] = (l - h) * Math.sin(Math.pow(u, 0.7) * 3.14) + Math.sin(6.28 * 2600 * u * n / SR) * 0.03 * Math.sin(u * 3.14); } }),
    fall: () => sm(0.5, (a, n) => { thud(a, n, 130, 44, 0.13, 2); noise(a, n, 700, 50, 0.09, 2.6); noise(a, n, 3000, 700, 0.10, 0.4, 0.02); drive(a, n, 1.8); }),
    wall: () => sm(0.9, (a, n) => { thud(a, n, 170, 40, 0.26, 2.2); noise(a, n, 1100, 60, 0.18, 3); crack(a, n, 0.5, 0.01, 18); tone(a, n, [[310, 0.4], [470, 0.3]], 0.3, 0.5); noise(a, n, 5000, 1500, 0.35, 0.4, 0.05); drive(a, n, 2.2); }),
    step: () => sm(0.09, (a, n) => { noise(a, n, 900, 120, 0.02, 1.6); thud(a, n, 130, 70, 0.02, 0.6); }),
    dash: () => sm(0.2, (a, n) => { noise(a, n, 1500, 300, 0.06, 1.2, 0, 0.02); }),
    grab: () => sm(0.24, (a, n) => { noise(a, n, 1300, 200, 0.04, 2); thud(a, n, 200, 120, 0.05, 0.9); noise(a, n, 2600, 700, 0.03, 0.9, 0.07); }),
    brk: () => sm(0.4, (a, n) => { noise(a, n, 6000, 900, 0.04, 1.5); tone(a, n, [[880, 0.4], [1320, 0.4], [1760, 0.3]], 0.12, 0.7); drive(a, n, 1.4); }),
    launch: () => sm(0.6, (a, n) => { let p = 0; for (let i = 0; i < n; i++) { const t = i / SR; p += (140 + 900 * t) / SR; a[i] = Math.sin(6.28 * p) * Math.exp(-t / 0.2) * 0.5; } noise(a, n, 2400, 300, 0.2, 1.2, 0, 0.05); }),
    heat: () => sm(1.3, (a, n) => { thud(a, n, 180, 34, 0.4, 2.2); noise(a, n, 2600, 90, 0.45, 2, 0.02, 0.03); zap(a, n, 90, 0.4, 0.35); tone(a, n, [[392, 0.3], [588, 0.3], [784, 0.25], [1176, 0.2]], 0.5, 0.6); drive(a, n, 2); }),
    rage: () => sm(1.5, (a, n) => { for (let i = 0; i < n; i++) { const t = i / SR; a[i] = Math.sin(6.28 * (60 + 340 * t * t) * t) * Math.min(1, t * 3) * Math.exp(-Math.max(0, t - 0.5) * 5); } noise(a, n, 3600, 200, 0.4, 2.2, 0, 0.5); tone(a, n, [[1480, 0.4], [2220, 0.3], [2960, 0.25]], 0.45, 0.8, 0.02); drive(a, n, 1.8); }),
    ko: () => sm(2.4, (a, n) => { thud(a, n, 200, 28, 0.8, 3); noise(a, n, 900, 30, 0.7, 3); noise(a, n, 7000, 1500, 0.5, 0.7, 0.02); crack(a, n, 0.8, 0.004, 30); tone(a, n, [[98, 0.6], [147, 0.5], [196, 0.4], [294, 0.3]], 1.1, 0.8, 0.05); drive(a, n, 2.4); }),
    gong: () => sm(1.7, (a, n) => { tone(a, n, [[196, 0.5], [293, 0.5], [441, 0.4], [587, 0.35], [911, 0.2], [1320, 0.16]], 0.8, 1); noise(a, n, 5200, 900, 0.10, 0.8); thud(a, n, 160, 60, 0.12, 1); }),
    beam: () => sm(0.7, (a, n) => { let p = 0, q = 0; for (let i = 0; i < n; i++) { const t = i / SR; p += (1500 * Math.exp(-t * 5) + 160) / SR; q += (752 * Math.exp(-t * 5) + 82) / SR; a[i] = (((p % 1) * 2 - 1) * 0.5 + ((q % 1) * 2 - 1) * 0.5) * Math.exp(-t / 0.24); } noise(a, n, 6000, 900, 0.16, 0.9); drive(a, n, 1.6); }),
    fire: () => sm(0.7, (a, n) => { noise(a, n, 1300, 70, 0.22, 3, 0, 0.03); noise(a, n, 5000, 1800, 0.12, 0.5, 0.02); thud(a, n, 120, 50, 0.14, 1); drive(a, n, 1.8); }),
    ok: () => sm(0.16, (a, n) => { tone(a, n, [[880, 0.5], [1320, 0.4]], 0.05, 1); noise(a, n, 4000, 900, 0.01, 0.8); }), sel: () => sm(0.07, (a, n) => { tone(a, n, [[1180, 0.5], [2360, 0.2]], 0.02, 1); }),
    pickd: () => sm(0.9, (a, n) => { thud(a, n, 180, 50, 0.16, 1.5); noise(a, n, 3000, 200, 0.08, 1.5); tone(a, n, [[523, 0.4], [784, 0.4], [1046, 0.3]], 0.3, 0.6, 0.03); drive(a, n, 1.6); }),
    win: () => sm(2, (a, n) => { [[523, 0], [659, 0.12], [784, 0.24], [1046, 0.38]].forEach(([f, t]) => { tone(a, n, [[f, 0.4], [f * 2, 0.2], [f * 1.5, 0.15], [f * 3, 0.08]], t > 0.3 ? 0.7 : 0.2, 0.8, t); }); drive(a, n, 1.3); }),
    // 드럼
    kd: () => sm(0.3, (a, n) => { thud(a, n, 190, 46, 0.12, 1.6); noise(a, n, 5000, 900, 0.004, 1); drive(a, n, 1.8); }), sd: () => sm(0.24, (a, n) => { noise(a, n, 7000, 900, 0.07, 1.6); thud(a, n, 260, 170, 0.06, 0.8); drive(a, n, 1.5); }), hh: () => sm(0.06, (a, n) => { noise(a, n, 14000, 7000, 0.016, 1.4); }), oh: () => sm(0.24, (a, n) => { noise(a, n, 13000, 6500, 0.08, 1.2); })
  };
  const buf = (k) => B[k] || (B[k] = MK[k]());
  const last = {};
  function play(k, v, r, pan) { if (!S.on || !init()) return; const t = ac.currentTime; if (last[k] && t - last[k] < 0.028) return; last[k] = t; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf(k); s.playbackRate.value = (r || 1) * (0.95 + Math.random() * 0.1); g.gain.value = v === undefined ? 0.7 : v; s.connect(g); if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = Math.max(-0.7, Math.min(0.7, pan)); g.connect(p); p.connect(fxBus); } else g.connect(fxBus); s.start(); }

  /* 배경음악: 저음 리프 + 드럼 + 선율 */
  const TR = [
    { bpm: 142, root: 40, sc: [0, 3, 5, 6, 7, 10], b: '0.00.0.30.00.5.6', l: '7..a.7..5.3.0...7..a.c..a.7.5...', ch: [0, 0, -4, -2] },
    { bpm: 128, root: 43, sc: [0, 2, 3, 7, 9], b: '0..0..0.0..0.3.5', l: 'c.a.7...a.7.5...7.5.3.5.7.......', ch: [0, -4, 3, -2] },
    { bpm: 136, root: 38, sc: [0, 2, 3, 5, 7, 10], b: '0.0.0.0.0.0.a.7.', l: '0.3.7.a.c...a.7.5.7.3...2.0.....', ch: [0, 3, -4, -5] },
    { bpm: 146, root: 41, sc: [0, 1, 4, 5, 7, 8, 10], b: '0.0.1.0.4.0.1.0.', l: '7.8.7.5.4...5.7.8.a.8.7.5.4.1...', ch: [0, 1, 0, -2] },
    { bpm: 150, root: 36, sc: [0, 3, 5, 6, 7, 10], b: '000.0.0.000.5.6.', l: 'c...a.7.c...f.c.a...7.6.7.......', ch: [0, 0, 3, 1] },
    { bpm: 112, root: 40, sc: [0, 3, 5, 7, 10], b: '0...0.0.....3.5.', l: '7...a...c...a.7.5...7...3.......', ch: [0, -4, -2, 0], soft: 1 }];
  let M = null; const HX = '0123456789abcdef';
  function bgmStop() { if (M) { clearInterval(M.t); const g = M.g; try { g.gain.setTargetAtTime(0, ac.currentTime, 0.12); setTimeout(() => g.disconnect(), 700); } catch (e) { /* 무시 */ } M = null; } }
  function bgmStart(i) {
    if (!S.on || !S.bgm || !init()) return; if (M && M.i === i) return; bgmStop(); const tr = TR[i], g = ac.createGain(); g.connect(bgBus); const st = { i, g, n: 0, at: ac.currentTime + 0.08, dy: 1 }; M = st; const s16 = 60 / tr.bpm / 4;
    const hit = (k, t, v, r) => { const s = ac.createBufferSource(), q = ac.createGain(); s.buffer = buf(k); s.playbackRate.value = r || 1; q.gain.value = v; s.connect(q); q.connect(g); s.start(t); }, f = (m) => 440 * Math.pow(2, (m - 69) / 12);
    const osc = (ty, m, t, d, v, cut, dt) => { const o = ac.createOscillator(), q = ac.createGain(), fl = ac.createBiquadFilter(); o.type = ty; o.frequency.value = f(m); o.detune.value = dt || 0; fl.type = 'lowpass'; fl.Q.value = 5; fl.frequency.setValueAtTime(cut, t); fl.frequency.exponentialRampToValueAtTime(Math.max(120, cut * 0.25), t + d); q.gain.setValueAtTime(0, t); q.gain.linearRampToValueAtTime(v, t + 0.006); q.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(fl); fl.connect(q); q.connect(g); o.start(t); o.stop(t + d + 0.02); };
    st.t = setInterval(() => {
      if (M !== st) return; if (st.at < ac.currentTime - 0.3) st.at = ac.currentTime + 0.05; while (st.at < ac.currentTime + 0.22) {
        const n = st.n++, t = st.at, bar = (n >> 4) % 16, q = n & 15, ch = tr.ch[(bar >> 1) & 3], full = bar >= 2; st.at += s16; const c = tr.b[q]; if (c !== '.') { osc('sawtooth', tr.root + ch + HX.indexOf(c), t, s16 * 1.7, 0.36, tr.soft ? 500 : 1100); osc('square', tr.root - 12 + ch + HX.indexOf(c), t, s16 * 1.7, 0.22, 380); }
        if (!tr.soft) { if (q === 0 || q === 8 || (q === 10 && bar & 1) || (q === 6 && bar % 4 === 3)) hit('kd', t, 0.9); if (q === 4 || q === 12) hit('sd', t, 0.55); if (full && !(q & 1)) hit(q % 4 === 2 ? 'oh' : 'hh', t, q % 4 === 2 ? 0.16 : 0.2); if (bar % 8 === 7 && q > 11) hit('sd', t, 0.3 + (q - 12) * 0.08); } else { if (q === 0 || q === 10) hit('kd', t, 0.55); if (q === 8) hit('sd', t, 0.24, 0.9); if (!(q & 1)) hit('hh', t, 0.1); }
        if (bar >= 4) { const L = tr.l[(n & 31)]; if (L !== '.') { const m = tr.root + 24 + HX.indexOf(L) + (bar >= 12 ? 12 : 0) + (ch === -4 || ch === -5 ? 0 : 0); osc('sawtooth', m, t, s16 * 3.4, 0.13, 3200, -7); osc('sawtooth', m, t, s16 * 3.4, 0.13, 3200, 7); } }
        if (q === 0 && (bar & 1) === 0) for (const k of [0, 7, 12]) osc('triangle', tr.root + 12 + ch + k, t, s16 * 28, 0.07, 1500);
      }
    }, 60);
  }
  function duck(v) { if (bgBus) bgBus.gain.setTargetAtTime(0.34 * v, ac.currentTime, 0.05); }
  const warm = () => { if (!init()) return; const L = Object.keys(MK); let i = 0; const go = () => { if (i < L.length) { buf(L[i++]); setTimeout(go, 12); } }; go(); };
  window.BF_SND = { S, init, play, bgmStart, bgmStop, duck, warm, MK, _buf: buf, save() { try { localStorage.setItem('bf_snd', S.on ? '1' : '0'); localStorage.setItem('bf_bgm', S.bgm ? '1' : '0'); } catch (e) { /* 무시 */ } } };
})();
