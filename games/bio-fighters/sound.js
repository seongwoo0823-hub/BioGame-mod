/* 바이오 파이터즈 3D — 소리: 공명 거르개로 살·뼈·옷·나무·쇠·전기·물의 울림을 겹쳐 만든 타격음, 바람 가르는 소리, 무기 꺼내는 소리, 배경음악 6곡. 모두 직접 합성 */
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
  /* 공명 거르개(2극 대역): 살·뼈·나무·쇠처럼 울리는 물체의 음색을 만듦 */
  const reso = (a, n, f, bw, g, src) => { const r = Math.exp(-Math.PI * bw / SR), c1 = 2 * r * Math.cos(6.2832 * f / SR), c2 = -r * r, k = (1 - r) * g * 2; let y1 = 0, y2 = 0; for (let i = 0; i < n; i++) { const y = c1 * y1 + c2 * y2 + src[i] * k; y2 = y1; y1 = y; a[i] += y; } };
  const burst = (n, dec, at, att) => { const b = new Float32Array(n), s = (at || 0) * SR | 0; for (let i = s; i < n; i++) { const t = (i - s) / SR; b[i] = (Math.random() * 2 - 1) * (att && t < att ? t / att : Math.exp(-(t - (att || 0)) / dec)); } return b; };
  /* 바람 가르기: 대역이 올라갔다 내려오며 빠르게 지나감 */
  const swish = (a, n, f0, f1, q, pow, g, at) => { let b1 = 0, l1 = 0; const s = (at || 0) * SR | 0, N = n - s; for (let i = 0; i < N; i++) { const u = i / N, w = Math.pow(Math.sin(Math.PI * Math.pow(u, 0.8)), pow), f = f0 + (f1 - f0) * w, F = 2 * Math.sin(Math.PI * Math.min(f, SR / 6) / SR), x = Math.random() * 2 - 1; l1 += F * b1; const h = x - l1 - q * b1; b1 += F * h; a[s + i] += b1 * w * g; } };
  /* 옷 스치는 소리: 잘게 떨리는 고음 잡음 */
  const cloth = (a, n, dec, g, at) => { let l = 0, m = 0; const s = (at || 0) * SR | 0; for (let i = s; i < n; i++) { const t = (i - s) / SR; if (((i - s) & 255) === 0) m = 0.3 + Math.random() * 0.7; const x = Math.random() * 2 - 1; l += (x - l) * 0.5; a[i] += (x - l) * 0.5 * m * Math.exp(-t / dec) * Math.min(1, t * 300) * g; } };
  /* 몸에 맞는 소리: 순간 딱 + 살의 철썩(중음) + 가슴통 울림(저음) + 옷 */
  const body = (a, n, o) => { reso(a, n, o.slap || 1150, 700, 6 * (o.s === undefined ? 1 : o.s), burst(n, 0.014)); reso(a, n, 2300, 1500, 4 * (o.s === undefined ? 1 : o.s), burst(n, 0.008)); reso(a, n, 420, 260, 5, burst(n, 0.026, 0.002)); reso(a, n, o.low || 150, 70, 2 * (o.b || 1), burst(n, 0.03, 0.003)); thud(a, n, (o.low || 150) * 1.35, (o.low || 150) * 0.42, o.dec || 0.08, 0.5 * (o.b || 1), 0.001); if (o.bone) for (let q = 0; q < o.bone; q++) { const at = 0.004 + Math.random() * 0.03; reso(a, n, 1500 + Math.random() * 1900, 160, 2.2, burst(n, 0.0025, at)); } cloth(a, n, 0.05, 0.22, 0.01); };
  const metal = (a, n, F, dec, g, at) => { for (const f of F) { const d = dec * (0.5 + Math.random() * 0.8), ph = Math.random() * 6; for (let i = (at || 0) * SR | 0, k = 0; i < n; i++, k++) { const t = k / SR; a[i] += (Math.sin(6.2832 * f * t + ph) + 0.5 * Math.sin(6.2832 * f * 1.0045 * t)) * Math.exp(-t / d) * g / F.length; } } };
  const crackle = (a, n, rate, dec, g) => { let e = 0, f = 1; for (let i = 0; i < n; i++) { const t = i / SR; if (Math.random() < rate / SR) { e = Math.random(); f = 0.9 + Math.random() * 0.08; } a[i] += (Math.random() * 2 - 1) * e * Math.exp(-t / dec) * g; e *= f; } };
  const drip = (a, n, c, g, lo, hi, span) => { for (let q = 0; q < c; q++) { const s = (Math.random() * span * SR) | 0, f = lo + Math.random() * (hi - lo), d = 0.012 + Math.random() * 0.03; let p = 0; for (let k = 0; k < d * 6 * SR && s + k < n; k++) { const t = k / SR; p += f * (1 + t * 9) / SR; a[s + k] += Math.sin(6.2832 * p) * Math.exp(-t / d) * g * Math.min(1, t * 900); } } };
  const MK = {
    // 맨손 타격: 가벼움·보통·묵직·결정타
    hL: () => sm(0.24, (a, n) => { body(a, n, { slap: 1450, low: 190, dec: 0.045, b: 0.7 }); drive(a, n, 1.5); }),
    hM: () => sm(0.36, (a, n) => { body(a, n, { slap: 1100, low: 150, dec: 0.08, bone: 2 }); drive(a, n, 1.8); }),
    hH: () => sm(0.62, (a, n) => { body(a, n, { slap: 850, low: 112, dec: 0.15, b: 1.5, bone: 5 }); noise(a, n, 500, 40, 0.1, 1.6, 0.006); drive(a, n, 2.2); }),
    hX: () => sm(1.2, (a, n) => { body(a, n, { slap: 780, low: 84, dec: 0.32, b: 2.1, bone: 11 }); noise(a, n, 380, 28, 0.3, 2.6, 0.008); noise(a, n, 5200, 1600, 0.24, 0.35, 0.03); drive(a, n, 2.6); }),
    ch: () => sm(0.5, (a, n) => { reso(a, n, 1900, 120, 4, burst(n, 0.004)); reso(a, n, 2850, 160, 3, burst(n, 0.004, 0.012)); metal(a, n, [1860, 2790, 4120], 0.12, 0.5); noise(a, n, 9000, 3000, 0.08, 0.6); drive(a, n, 1.4); }),
    kick: () => sm(0.4, (a, n) => { reso(a, n, 760, 420, 4, burst(n, 0.016)); reso(a, n, 1700, 900, 2.2, burst(n, 0.006)); body(a, n, { s: 0.5, low: 120, dec: 0.12, b: 1.25, bone: 2 }); drive(a, n, 1.9); }),
    slap: () => sm(0.3, (a, n) => { reso(a, n, 1750, 900, 5, burst(n, 0.01)); reso(a, n, 3100, 1600, 3, burst(n, 0.006, 0.001)); reso(a, n, 620, 300, 2, burst(n, 0.02)); thud(a, n, 220, 90, 0.04, 0.6); drive(a, n, 1.5); }),
    head: () => sm(0.4, (a, n) => { reso(a, n, 980, 90, 5, burst(n, 0.004)); reso(a, n, 1540, 140, 3, burst(n, 0.004)); body(a, n, { s: 0.4, low: 130, dec: 0.1, bone: 3 }); drive(a, n, 1.7); }),
    // 무기 타격: 베기·쇠·나무·총·채찍·전기·물·포자·생명·뒤틀림·불·뼈
    slash: () => sm(0.5, (a, n) => { swish(a, n, 3000, 7600, 0.6, 2, 0.16); reso(a, n, 5200, 700, 3, burst(n, 0.03)); metal(a, n, [3310, 4720, 6130, 7480], 0.09, 0.4, 0.004); reso(a, n, 900, 500, 3.4, burst(n, 0.03, 0.016)); thud(a, n, 170, 80, 0.05, 0.6, 0.012); drive(a, n, 1.5); }),
    clang: () => sm(0.7, (a, n) => { metal(a, n, [1240, 1967, 2741, 3370, 4590, 6020], 0.2, 1); reso(a, n, 2600, 900, 4, burst(n, 0.004)); thud(a, n, 240, 120, 0.04, 0.6); drive(a, n, 1.4); }),
    wood: () => sm(0.4, (a, n) => { reso(a, n, 540, 60, 6, burst(n, 0.004)); reso(a, n, 1270, 110, 4, burst(n, 0.003)); reso(a, n, 2240, 200, 2, burst(n, 0.002)); body(a, n, { s: 0.6, low: 140, dec: 0.08, b: 0.9 }); drive(a, n, 1.6); }),
    smash: () => sm(0.9, (a, n) => { metal(a, n, [310, 523, 871, 1420], 0.16, 0.8); body(a, n, { slap: 620, low: 74, dec: 0.26, b: 2, bone: 7 }); noise(a, n, 460, 30, 0.2, 2.2, 0.01); drive(a, n, 2.3); }),
    gun: () => sm(0.9, (a, n) => { noise(a, n, 9000, 200, 0.012, 3); thud(a, n, 170, 40, 0.14, 2.2); noise(a, n, 1500, 60, 0.12, 2.4, 0.003); noise(a, n, 3200, 500, 0.34, 0.5, 0.03); drive(a, n, 2.4); }),
    whipc: () => sm(0.4, (a, n) => { swish(a, n, 500, 5200, 0.6, 2.6, 0.5); reso(a, n, 3800, 2200, 6, burst(n, 0.006, 0.12)); noise(a, n, 12000, 2600, 0.014, 2.4, 0.12); drive(a, n, 1.9); }),
    volt: () => sm(0.55, (a, n) => { crackle(a, n, 260, 0.17, 1.1); let p = 0; for (let i = 0; i < n; i++) { const t = i / SR; p += (118 + (Math.random() < 0.02 ? 240 : 0)) / SR; a[i] += ((p % 1) * 2 - 1) * Math.exp(-t / 0.13) * 0.5; } reso(a, n, 4300, 900, 3, burst(n, 0.01)); thud(a, n, 150, 60, 0.06, 0.8); drive(a, n, 1.7); }),
    water: () => sm(0.8, (a, n) => { noise(a, n, 2600, 300, 0.1, 1.8, 0, 0.012); noise(a, n, 6500, 1700, 0.2, 0.6, 0.02, 0.02); thud(a, n, 130, 60, 0.07, 0.9); drip(a, n, 14, 0.22, 380, 1500, 0.5); drive(a, n, 1.3); }),
    spore: () => sm(0.7, (a, n) => { noise(a, n, 900, 90, 0.11, 2.4, 0, 0.012); noise(a, n, 5000, 1700, 0.24, 0.35, 0.03, 0.04); thud(a, n, 105, 50, 0.09, 1.1); drip(a, n, 6, 0.16, 170, 420, 0.25); drive(a, n, 1.4); }),
    root: () => sm(0.8, (a, n) => { for (let q = 0; q < 16; q++) reso(a, n, 500 + Math.random() * 1700, 150, 1.6, burst(n, 0.004, Math.pow(Math.random(), 1.5) * 0.35)); noise(a, n, 700, 60, 0.16, 1.8, 0, 0.02); cloth(a, n, 0.3, 0.4, 0.03); drive(a, n, 1.5); }),
    warpS: () => sm(0.8, (a, n) => { let p = 0, q = 0; for (let i = 0; i < n; i++) { const t = i / SR, f = 90 + 700 * Math.pow(t / 0.8, 2); p += f / SR; q += f * 1.498 / SR; a[i] = (Math.sin(6.28 * p + 3 * Math.sin(6.28 * q)) * 0.6) * Math.sin(Math.PI * Math.min(1, t / 0.8)) ** 0.7; } swish(a, n, 300, 2600, 0.4, 1, 0.5); drive(a, n, 1.3); }),
    boneS: () => sm(0.7, (a, n) => { for (let q = 0; q < 9; q++) reso(a, n, 900 + Math.random() * 1500, 120, 3, burst(n, 0.003, q * 0.022 + Math.random() * 0.012)); thud(a, n, 120, 46, 0.14, 1.6); noise(a, n, 700, 50, 0.1, 1.8); drive(a, n, 1.8); }),
    fire: () => sm(0.9, (a, n) => { noise(a, n, 1100, 60, 0.26, 2.8, 0, 0.04); crackle(a, n, 90, 0.4, 0.5); noise(a, n, 4600, 1500, 0.14, 0.4, 0.02); thud(a, n, 110, 46, 0.16, 1); drive(a, n, 1.7); }),
    beam: () => sm(0.8, (a, n) => { let p = 0, q = 0; for (let i = 0; i < n; i++) { const t = i / SR; p += (1100 * Math.exp(-t * 6) + 180) / SR; q += (1104 * Math.exp(-t * 6) + 271) / SR; a[i] = (Math.sin(6.28 * p) + Math.sin(6.28 * q) * 0.7) * Math.exp(-t / 0.24) * 0.7; } swish(a, n, 900, 6500, 0.5, 1.4, 0.8); drive(a, n, 1.4); }),
    chime: () => sm(1, (a, n) => { metal(a, n, [1046, 1568, 2093, 3136], 0.34, 0.8); noise(a, n, 8000, 3500, 0.2, 0.15, 0, 0.05); }),
    // 무기 꺼내기·넣기
    drawB: () => sm(0.75, (a, n) => { swish(a, n, 2600, 7000, 0.35, 1.2, 0.7); metal(a, n, [2870, 4310, 5890, 7340], 0.28, 0.5, 0.06); reso(a, n, 1200, 300, 2.4, burst(n, 0.006)); }),
    drawW: () => sm(0.45, (a, n) => { swish(a, n, 400, 1500, 0.5, 1.4, 0.8); reso(a, n, 620, 80, 5, burst(n, 0.004, 0.14)); reso(a, n, 1430, 130, 3, burst(n, 0.003, 0.14)); cloth(a, n, 0.2, 0.3); }),
    drawM: () => sm(0.4, (a, n) => { for (const at of [0, 0.09, 0.15]) { reso(a, n, 2300 + at * 4000, 260, 4, burst(n, 0.003, at)); reso(a, n, 980, 160, 3, burst(n, 0.004, at)); } metal(a, n, [1730, 3120], 0.06, 0.3, 0.15); }),
    // 막기: 팔뚝끼리 부딪히는 둔한 소리
    blk: () => sm(0.26, (a, n) => { reso(a, n, 520, 240, 4.6, burst(n, 0.012)); reso(a, n, 1250, 500, 1.8, burst(n, 0.006)); thud(a, n, 230, 120, 0.04, 0.9); cloth(a, n, 0.05, 0.4, 0.006); drive(a, n, 1.5); }),
    blkH: () => sm(0.44, (a, n) => { reso(a, n, 380, 180, 5.4, burst(n, 0.022)); reso(a, n, 940, 400, 2.4, burst(n, 0.01)); thud(a, n, 180, 72, 0.09, 1.6); cloth(a, n, 0.09, 0.45, 0.01); drive(a, n, 1.9); }),
    // 휘두르기: 주먹·발·무기
    wL: () => sm(0.2, (a, n) => { swish(a, n, 500, 2100, 0.45, 2, 1); cloth(a, n, 0.05, 0.16, 0.03); }),
    wH: () => sm(0.34, (a, n) => { swish(a, n, 180, 1150, 0.4, 1.8, 1); cloth(a, n, 0.12, 0.24, 0.05); }),
    wK: () => sm(0.3, (a, n) => { swish(a, n, 260, 1500, 0.35, 2.2, 1); cloth(a, n, 0.1, 0.4, 0.04); }),
    wS: () => sm(0.3, (a, n) => { swish(a, n, 1500, 7000, 0.3, 2, 1); metal(a, n, [3900, 5200], 0.05, 0.05, 0.05); }),
    wP: () => sm(0.34, (a, n) => { swish(a, n, 220, 900, 0.16, 2, 1); swish(a, n, 900, 2600, 0.5, 2.4, 0.4); }),
    fall: () => sm(0.6, (a, n) => { reso(a, n, 110, 50, 6, burst(n, 0.04)); thud(a, n, 125, 42, 0.12, 1.8); reso(a, n, 420, 260, 2.4, burst(n, 0.03, 0.03)); cloth(a, n, 0.16, 0.5, 0.02); reso(a, n, 260, 120, 2, burst(n, 0.03, 0.13)); drive(a, n, 1.6); }),
    wall: () => sm(1.1, (a, n) => { body(a, n, { slap: 500, low: 80, dec: 0.24, b: 1.8, bone: 4 }); for (let q = 0; q < 26; q++) reso(a, n, 500 + Math.random() * 3000, 260, 1.6, burst(n, 0.005, 0.03 + Math.pow(Math.random(), 1.6) * 0.6)); noise(a, n, 900, 50, 0.2, 2); drive(a, n, 2); }),
    step: () => sm(0.12, (a, n) => { reso(a, n, 240, 160, 4, burst(n, 0.01)); reso(a, n, 1500, 1100, 1, burst(n, 0.006, 0.004)); cloth(a, n, 0.03, 0.12, 0.02); }),
    dash: () => sm(0.26, (a, n) => { swish(a, n, 260, 900, 0.5, 1.2, 0.8); noise(a, n, 2600, 700, 0.05, 0.7, 0, 0.02); reso(a, n, 210, 130, 2.6, burst(n, 0.012)); }),
    grab: () => sm(0.32, (a, n) => { cloth(a, n, 0.12, 1.2); reso(a, n, 700, 400, 3, burst(n, 0.02)); reso(a, n, 280, 140, 3, burst(n, 0.02, 0.05)); }),
    brk: () => sm(0.4, (a, n) => { reso(a, n, 1300, 500, 4, burst(n, 0.01)); reso(a, n, 520, 220, 4, burst(n, 0.018)); cloth(a, n, 0.12, 0.8, 0.02); drive(a, n, 1.4); }),
    launch: () => sm(0.6, (a, n) => { swish(a, n, 240, 2300, 0.3, 1, 1); cloth(a, n, 0.3, 0.5, 0.02); thud(a, n, 120, 60, 0.06, 0.8); }),
    heat: () => sm(1.5, (a, n) => { thud(a, n, 150, 32, 0.42, 2.2); noise(a, n, 1900, 70, 0.4, 1.8, 0.02, 0.03); swish(a, n, 300, 3600, 0.3, 0.8, 0.6); metal(a, n, [392, 587, 784, 1175], 0.6, 0.4); drive(a, n, 1.8); }),
    rage: () => sm(1.6, (a, n) => { let p = 0; for (let i = 0; i < n; i++) { const t = i / SR; p += (48 + 190 * t * t) / SR; a[i] = Math.sin(6.28 * p) * Math.min(1, t * 3) * Math.exp(-Math.max(0, t - 0.55) * 5); } noise(a, n, 3000, 160, 0.4, 2, 0, 0.55); reso(a, n, 90, 30, 8, burst(n, 0.05, 0.55)); metal(a, n, [740, 1110, 1480], 0.5, 0.4, 0.55); drive(a, n, 1.7); }),
    ko: () => sm(2.6, (a, n) => { body(a, n, { slap: 640, low: 62, dec: 0.7, b: 2.6, bone: 14 }); noise(a, n, 620, 26, 0.7, 2.6); noise(a, n, 6000, 1400, 0.5, 0.35, 0.02); metal(a, n, [98, 147, 196, 294], 1.2, 0.6, 0.05); drive(a, n, 2.2); }),
    gong: () => sm(2, (a, n) => { metal(a, n, [196, 293, 441, 587, 911, 1320, 1873], 1, 1.3); noise(a, n, 5200, 900, 0.10, 0.6); thud(a, n, 160, 60, 0.12, 1); }),
    ok: () => sm(0.16, (a, n) => { tone(a, n, [[880, 0.5], [1320, 0.4]], 0.05, 1); noise(a, n, 4000, 900, 0.01, 0.8); }), sel: () => sm(0.07, (a, n) => { tone(a, n, [[1180, 0.5], [2360, 0.2]], 0.02, 1); }),
    pickd: () => sm(0.9, (a, n) => { thud(a, n, 180, 50, 0.16, 1.5); noise(a, n, 3000, 200, 0.08, 1.5); tone(a, n, [[523, 0.4], [784, 0.4], [1046, 0.3]], 0.3, 0.6, 0.03); drive(a, n, 1.6); }),
    win: () => sm(2, (a, n) => { [[523, 0], [659, 0.12], [784, 0.24], [1046, 0.38]].forEach(([f, t]) => { tone(a, n, [[f, 0.4], [f * 2, 0.2], [f * 1.5, 0.15], [f * 3, 0.08]], t > 0.3 ? 0.7 : 0.2, 0.8, t); }); drive(a, n, 1.3); }),
    // 드럼
    kd: () => sm(0.3, (a, n) => { thud(a, n, 190, 46, 0.12, 1.6); noise(a, n, 5000, 900, 0.004, 1); drive(a, n, 1.8); }), sd: () => sm(0.24, (a, n) => { noise(a, n, 7000, 900, 0.07, 1.6); thud(a, n, 260, 170, 0.06, 0.8); drive(a, n, 1.5); }), hh: () => sm(0.06, (a, n) => { noise(a, n, 14000, 7000, 0.016, 1.4); }), oh: () => sm(0.24, (a, n) => { noise(a, n, 13000, 6500, 0.08, 1.2); })
  };
  /* 자주 나는 소리는 세 벌씩 만들어 번갈아 냄 */
  const TAKES = { hL: 3, hM: 3, hH: 3, kick: 3, slap: 2, blk: 3, wL: 3, wH: 2, wK: 2, wS: 2, step: 3, slash: 2 }; let turn = 0;
  const buf = (k, i) => { const q = k + (i || 0); return B[q] || (B[q] = MK[k]()); };
  const last = {};
  function play(k, v, r, pan) { if (!S.on || !init()) return; const t = ac.currentTime; if (last[k] && t - last[k] < 0.028) return; last[k] = t; const s = ac.createBufferSource(), g = ac.createGain(); if (!MK[k]) return; s.buffer = buf(k, TAKES[k] ? turn++ % TAKES[k] : 0); s.playbackRate.value = (r || 1) * (0.95 + Math.random() * 0.1); g.gain.value = v === undefined ? 0.7 : v; s.connect(g); if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = Math.max(-0.7, Math.min(0.7, pan)); g.connect(p); p.connect(fxBus); } else g.connect(fxBus); s.start(); }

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
  const warm = () => { if (!init()) return; const L = []; for (const k in MK) for (let t = 0; t < (TAKES[k] || 1); t++) L.push([k, t]); let i = 0; const go = () => { if (i < L.length) { buf(...L[i++]); setTimeout(go, 12); } }; go(); };
  window.BF_SND = { S, init, play, bgmStart, bgmStop, duck, warm, MK, _buf: buf, save() { try { localStorage.setItem('bf_snd', S.on ? '1' : '0'); localStorage.setItem('bf_bgm', S.bgm ? '1' : '0'); } catch (e) { /* 무시 */ } } };
})();
