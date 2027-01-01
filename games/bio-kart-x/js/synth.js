// 소리 합성: 엔진 · 타이어 · 바람 · 노면 · 관중 · 터널 울림 · 부딪힘 · 아이템 소리를 계산으로 만듦 (내려받는 파일 없음)
// 모든 소리는 Float32Array 로 만들고 최고 세기를 맞춘 뒤 AudioBuffer 에 담음. 숫자만 쓰는 함수라 시험 도구에서도 그대로 검사할 수 있음
export const SR = 24000;
const TAU = Math.PI * 2;
// 늘 같은 소리가 나오도록 씨앗이 있는 난수
function rng(s) { s = s >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const noise = (n, s) => { const r = rng(s), a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = r() * 2 - 1; return a; };
// 2차 필터 (RBJ): lp · hp · bp. f 는 숫자 또는 시각(초)→주파수
function filt(a, type, f, q = 0.7, pre = 0) {
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0, b0, b1, b2, a1, a2; const fn = typeof f === 'function', out = new Float32Array(a.length);
  const set = fr => { const w = TAU * Math.min(SR * 0.47, Math.max(20, fr)) / SR, c = Math.cos(w), al = Math.sin(w) / (2 * q), n = 1 + al; if (type === 'lp') { b1 = (1 - c) / n; b0 = b2 = b1 / 2; } else if (type === 'hp') { b1 = -(1 + c) / n; b0 = b2 = -b1 / 2; } else { b0 = al / n; b1 = 0; b2 = -b0; } a1 = -2 * c / n; a2 = (1 - al) / n; };
  if (!fn) set(f);
  for (let i = -pre; i < a.length; i++) { const k = i < 0 ? a.length + i : i; if (fn && (i & 31) === 0) set(f(Math.max(0, i) / SR)); const x = a[k], y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; if (i >= 0) out[i] = y; }   // pre: 반복 소리의 이음새가 튀지 않게 끝부분을 먼저 흘려 둠
  return out;
}
const mix = (o, a, g = 1, at = 0) => { const s = Math.round(at * SR); for (let i = 0; i < a.length && i + s < o.length; i++) o[i + s] += a[i] * g; return o; };
const env = (a, f) => { for (let i = 0; i < a.length; i++) a[i] *= f(i / SR); return a; };
const decay = (t, k, at = 0.002) => Math.min(1, t / at) * Math.exp(-t * k);
const norm = (a, peak, fade = 0.012) => { let m = 1e-9, dc = 0; for (const v of a) dc += v; dc /= a.length; for (let i = 0; i < a.length; i++) { a[i] -= dc; m = Math.max(m, Math.abs(a[i])); } const g = peak / m, F = Math.round(fade * SR); for (let i = 0; i < a.length; i++) a[i] *= g * (F ? Math.min(1, i / 24, (a.length - 1 - i) / F) : 1); return a; };
const sweep = (d, f, w = 'sin', am) => { const n = Math.round(d * SR), a = new Float32Array(n); let p = 0; for (let i = 0; i < n; i++) { const t = i / SR; p += f(t) / SR; p -= Math.floor(p); const v = w === 'sin' ? Math.sin(p * TAU) : w === 'saw' ? 1 - 2 * p : w === 'tri' ? 4 * Math.abs(p - 0.5) - 1 : p < 0.5 ? 1 : -1; a[i] = am ? v * am(t) : v; } return a; };
const sat = (a, k) => { for (let i = 0; i < a.length; i++) a[i] = Math.tanh(a[i] * k); return a; };

// ---------- 반복 소리
// 엔진: 폭발 하나하나가 배기관을 울리는 소리. cyl 기통 수, f 폭발 주파수(Hz), open 밟은 정도
function engine(f, cyl, open, seed) {
  const n = SR * 2, cyc = Math.round(f * 2 / cyl), a = new Float32Array(n), r = rng(seed), per = n / (cyc * cyl), amp = [];
  for (let k = 0; k < cyl; k++) amp.push(0.72 + r() * 0.5);      // 기통마다 세기가 조금씩 달라 그르렁거림
  for (let k = 0; k < cyc * cyl; k++) { const c = k % cyl, at = k * per + (c % 2 ? per * 0.05 : 0), A = amp[c] * (0.93 + r() * 0.14), L = Math.round(per * 1.6); for (let i = 0; i < L; i++) { const t = i / SR, v = (Math.exp(-t * (150 + open * 90)) * Math.sin(TAU * t * (70 + open * 26)) + Math.exp(-t * 420) * (r() * 2 - 1) * (0.16 + open * 0.28)) * A; a[(Math.round(at) + i) % n] += v; } }
  // 높이대별로 크기를 맞춘 뒤 섞음: 휴대폰·크롬북 작은 스피커는 200Hz 아래를 거의 못 내므로 가운데 소리를 넉넉히
  const o = new Float32Array(n), P = 2400, unit = (b, g) => { let e = 1e-9; for (const v of b) e += v * v; return mix(o, b, g / Math.sqrt(e / n)); };
  const H = filt(filt(a, 'hp', 280, 0.7, P), 'hp', 280, 0.7, P);
  unit(filt(filt(a, 'lp', 190, 0.8, P), 'hp', 45, 0.7, P), 0.62); unit(filt(H, 'bp', 340, 1.4, P), 0.44); unit(filt(H, 'bp', 680, 1.6, P), 0.26 + open * 0.18); unit(filt(H, 'bp', 1400, 1.4, P), 0.08 + open * 0.16); unit(filt(H, 'hp', 2600, 0.7, P), 0.02 + open * 0.04);
  let m = 0; for (const v of o) m = Math.max(m, Math.abs(v)); return norm(sat(o, 1.6 / m), 0.8, 0);
}
// 타이어: 고무가 떨며 나는 여러 높이의 소리 + 쓸리는 소리
function squeal(n = SR * 2) { const o = new Float32Array(n), P = 4000, w = noise(n, 91); for (const [f, q, g] of [[760, 22, 1], [1130, 26, 0.75], [1560, 24, 0.42], [2280, 18, 0.2]]) mix(o, filt(w, 'bp', f, q, P), g * 3); for (let i = 0; i < n; i++) o[i] *= 0.72 + 0.28 * Math.sin(TAU * 31 * i / n * 2) * Math.sin(TAU * 7 * i / n); return norm(o, 0.8, 0); }
const scrub = (n = SR * 2) => { const w = noise(n, 37), o = filt(w, 'bp', 900, 0.7, 2000); mix(o, filt(w, 'bp', 320, 0.9, 2000), 0.8); return norm(o, 0.8, 0); };
const wind = (n = SR * 3) => { const w = noise(n, 11), o = filt(w, 'lp', 700, 0.6, 2000); mix(o, filt(w, 'bp', 1700, 0.8, 2000), 0.35); for (let i = 0; i < n; i++) o[i] *= 0.78 + 0.22 * Math.sin(TAU * 3 * i / n) * Math.sin(TAU * 5 * i / n + 1); return norm(o, 0.8, 0); };
// 노면: 낮은 울림 + 자잘한 알갱이
function gravel(n = SR * 2) { const r = rng(53), a = filt(noise(n, 5), 'lp', 190, 0.8, 2000), g = new Float32Array(n); for (let k = 0; k < 420; k++) { const s = Math.floor(r() * n), A = r() ** 2; for (let i = 0; i < 90; i++) g[(s + i) % n] += (r() * 2 - 1) * A * Math.exp(-i / 16); } const o = new Float32Array(n); mix(o, a, 1.6); mix(o, filt(g, 'bp', 1900, 0.8, 2000), 0.8); return norm(o, 0.8, 0); }
function crowd(n = SR * 4) { const o = new Float32Array(n), r = rng(77), P = 3000; for (let v = 0; v < 26; v++) { const f = 170 + r() * 260, a = new Float32Array(n), ph = r() * 9; const cy = Math.round(f * n / SR), vib = 2 + Math.floor(r() * 9); for (let i = 0; i < n; i++) { const p = (i / n * cy + 0.25 * Math.sin(TAU * vib * i / n + ph)) % 1; a[i] = (1 - 2 * p) * Math.max(0, Math.sin(TAU * (1 + v % 3) * i / n + ph)) ** 0.6; } mix(o, a, 0.1); } const w = noise(n, 3), x = new Float32Array(n); mix(x, filt(o, 'bp', 780, 1.1, P), 1); mix(x, filt(o, 'bp', 1250, 1.6, P), 0.7); mix(x, filt(w, 'bp', 1500, 0.8, P), 0.16); return norm(x, 0.8, 0); }
export const LOOP = { engLo: () => engine(46, 4, 0.1, 3), engHi: () => engine(96, 4, 1, 4), bikeLo: () => engine(40, 2, 0.15, 8), bikeHi: () => engine(88, 2, 1, 9), squeal: () => squeal(), scrub: () => scrub(), wind: () => wind(), gravel: () => gravel(), crowd: () => crowd() };
// 터널 울림 (짧은 반사음 + 잔향), 좌우 두 줄
export function impulse() { const n = Math.round(SR * 1.1), out = []; for (const s of [21, 22]) { let a = noise(n, s); a = filt(a, 'lp', t => 4200 * Math.exp(-t * 2.4) + 500, 0.7); env(a, t => Math.exp(-t * 4.6) * Math.min(1, t / 0.004)); const r = rng(s); for (let k = 0; k < 9; k++) a[Math.floor((0.008 + r() * 0.07) * SR)] += (r() - 0.3) * 1.5 * Math.exp(-k * 0.2); let e = 0; for (const v of a) e += v * v; const g = 1 / Math.sqrt(e); for (let i = 0; i < n; i++) a[i] *= g; out.push(a); } return out; }

// ---------- 한 번 나는 소리 [만드는 함수, 세기]
const buf = d => new Float32Array(Math.round(d * SR));
const N = (d, seed) => noise(Math.round(d * SR), seed);
const thud = (f0, f1, d, k) => { const s = (m, g, q) => sweep(d, t => m * (f1 + (f0 - f1) * Math.exp(-t * 34)), 'sin', t => g * decay(t, k * q)); return mix(mix(s(1, 0.72, 1), s(2.6, 0.42, 1.3)), s(4.3, 0.22, 1.8)); };   // 윗소리를 얹어 작은 스피커에서도 들리게
const ring = (d, fs, k, seed = 1) => { const o = buf(d), r = rng(seed); fs.forEach((f, i) => mix(o, sweep(d, () => f, 'sin', t => decay(t, k * (0.7 + i * 0.25))), (0.6 + r() * 0.5) / (1 + i * 0.35))); return o; };
export const SHOT = {
  // 부스터: 점화되는 펑 + 뿜어 나가는 바람 + 터빈
  nitro() { const d = 1.5, o = buf(d); mix(o, thud(150, 46, 0.4, 9), 1.1); mix(o, env(filt(N(d, 2), 'bp', t => 500 + 2600 * Math.exp(-((t - 0.16) ** 2) * 18) + 300 * t, 0.8), t => Math.min(1, t / 0.05) * Math.exp(-t * 2.5)), 2.6); mix(o, env(filt(N(d, 6), 'lp', 260, 0.9), t => Math.min(1, t / 0.03) * Math.exp(-t * 2.2)), 2.8); mix(o, sweep(d, t => 260 + 900 * (1 - Math.exp(-t * 4)), 'tri', t => 0.09 * Math.min(1, t / 0.1) * Math.exp(-t * 2.4))); return sat(o, 1.1); },
  mini() { const d = 0.55, o = buf(d); mix(o, thud(170, 70, 0.25, 14), 0.8); mix(o, env(filt(N(d, 3), 'bp', t => 900 + 2600 * t, 0.9), t => Math.min(1, t / 0.02) * Math.exp(-t * 7)), 2.2); return o; },
  miniP() { const d = 0.9, o = buf(d); mix(o, SHOT.mini(), 1); mix(o, ring(d, [1318, 1975, 2637], 7), 0.28, 0.02); return o; },
  pad() { const d = 0.8, o = buf(d); mix(o, env(filt(N(d, 4), 'bp', t => 600 + 3600 * t, 1), t => Math.min(1, t / 0.04) * Math.exp(-t * 5)), 2); mix(o, sweep(d, t => 330 + 700 * t, 'tri', t => 0.3 * Math.min(1, t / 0.03) * Math.exp(-t * 5))); return o; },
  // 폭발: 터지는 순간 · 낮은 울림 · 흩어지는 파편
  explode() { const d = 2.0, o = buf(d); mix(o, thud(120, 34, 0.9, 5), 1.5); mix(o, env(filt(N(d, 7), 'lp', t => 5200 * Math.exp(-t * 7) + 180, 0.7), t => decay(t, 3.1, 0.001)), 2.1); mix(o, env(filt(N(d, 8), 'lp', 120, 1), t => Math.exp(-t * 1.9)), 2.6); const r = rng(5); for (let k = 0; k < 26; k++) { const at = 0.12 + r() * 1.1; mix(o, env(filt(N(0.05, 40 + k), 'bp', 1400 + r() * 3000, 2.5), t => decay(t, 90)), 1.1 * (1.3 - at) * r(), at); } return sat(o, 1.5); },
  // 부딪힘 셋: 살짝 · 보통 · 세게
  wall1() { const o = buf(0.3); mix(o, thud(150, 80, 0.2, 22), 0.8); mix(o, env(filt(N(0.3, 9), 'bp', 1300, 0.8), t => decay(t, 26)), 1.4); return o; },
  wall2() { const o = buf(0.5); mix(o, thud(140, 58, 0.35, 13), 1.1); mix(o, env(filt(N(0.5, 10), 'bp', 1000, 0.7), t => decay(t, 17)), 1.6); mix(o, ring(0.45, [412, 683, 1107, 1730], 13, 4), 0.22); return o; },
  wall3() { const o = buf(0.85); mix(o, thud(130, 42, 0.5, 8), 1.4); mix(o, env(filt(N(0.85, 12), 'lp', t => 4200 * Math.exp(-t * 14) + 300, 0.8), t => decay(t, 9)), 1.7); mix(o, ring(0.8, [318, 547, 861, 1420, 2210], 8, 6), 0.26); const r = rng(8); for (let k = 0; k < 9; k++) mix(o, ring(0.1, [1500 + r() * 2600], 50), 0.12, 0.08 + r() * 0.4); return sat(o, 1.3); },
  bump() { const o = buf(0.28); mix(o, thud(190, 90, 0.2, 20), 1); mix(o, env(filt(N(0.28, 13), 'bp', 800, 0.9), t => decay(t, 30)), 1.2); return o; },
  land() { const o = buf(0.5); mix(o, thud(105, 44, 0.35, 12), 1.3); mix(o, env(filt(N(0.5, 14), 'lp', 900, 0.7), t => decay(t, 15)), 1.3); mix(o, sweep(0.16, t => 620 - 900 * t, 'tri', t => 0.12 * decay(t, 20)), 1, 0.05); return o; },
  jump() { const o = buf(0.5); mix(o, env(filt(N(0.5, 15), 'bp', t => 500 + 1900 * t, 0.9), t => Math.sin(Math.min(1, t / 0.5) * Math.PI) ** 1.4), 1); mix(o, thud(150, 90, 0.16, 24), 0.5); return o; },
  // 아이템
  missile() { const d = 1.1, o = buf(d); mix(o, thud(190, 70, 0.3, 12), 0.9); mix(o, env(filt(N(d, 16), 'bp', t => 2600 - 1500 * t, 0.8), t => Math.min(1, t / 0.03) * Math.exp(-t * 3.4)), 2.2); mix(o, env(filt(N(d, 17), 'lp', 300, 1), t => Math.exp(-t * 3.6)), 2); return sat(o, 1.2); },
  shock() { const d = 1.5, o = buf(d), r = rng(31); for (let k = 0; k < 46; k++) { const at = (k / 46) ** 1.6 * 0.9; mix(o, env(filt(N(0.03 + r() * 0.03, 200 + k), 'hp', 1100 + r() * 1800, 0.8), t => decay(t, 90, 0.0008)), 1.3 * Math.exp(-at * 2.3) * (0.4 + r()), at); } mix(o, env(filt(N(d, 18), 'lp', t => 2600 * Math.exp(-t * 6) + 130, 0.8), t => decay(t, 2.8, 0.001)), 1.9); mix(o, sweep(d, () => 118, 'saw', t => 0.16 * Math.exp(-t * 4))); return sat(o, 1.4); },
  shield() { const d = 1.1, o = buf(d); mix(o, ring(d, [392, 588, 784, 1176], 3.4, 2), 0.42); mix(o, env(filt(N(d, 19), 'bp', t => 800 + 3000 * t, 2), t => Math.sin(Math.min(1, t / 0.6) * Math.PI) * 0.8), 0.9); return env(o, t => Math.min(1, t / 0.05)); },
  shieldbreak() { const d = 1.0, o = buf(d), r = rng(41); mix(o, env(filt(N(d, 20), 'hp', 2400, 0.7), t => decay(t, 13, 0.0008)), 1.1); for (let k = 0; k < 20; k++) mix(o, ring(0.28, [1700 + r() * 3600], 22, k + 2), 0.2, r() * r() * 0.5); mix(o, thud(240, 110, 0.2, 18), 0.5); return o; },
  box() { const d = 0.6, o = buf(d), r = rng(43); mix(o, env(filt(N(d, 23), 'hp', 2800, 0.7), t => decay(t, 24, 0.0008)), 0.7); for (let k = 0; k < 8; k++) mix(o, ring(0.22, [2000 + r() * 2600], 26, k + 9), 0.2, r() * 0.14); return o; },
  hit() { const o = buf(0.55); mix(o, thud(170, 55, 0.35, 13), 1.3); mix(o, env(filt(N(0.55, 24), 'bp', 1100, 0.7), t => decay(t, 18)), 1.7); return sat(o, 1.2); },
  spin() { const d = 0.9, o = buf(d); mix(o, env(squeal(Math.round(d * SR)), t => Math.min(1, t / 0.04) * Math.exp(-t * 3.2) * (0.65 + 0.35 * Math.sin(t * 40))), 1); return o; },
  drift() { const d = 0.28; return env(squeal(Math.round(d * SR)), t => Math.min(1, t / 0.02) * Math.exp(-t * 9)); },
  // 환호 (출발 · 완주)
  cheer() { const d = 3.2, n = Math.round(d * SR), o = crowd(n), r = rng(61); env(o, t => Math.min(1, t / 0.35) * Math.exp(-Math.max(0, t - 0.9) * 1.15)); for (let k = 0; k < 90; k++) { const at = 0.2 + r() * 2.3; mix(o, env(filt(N(0.025, 300 + k), 'bp', 1300 + r() * 1300, 1.3), t => decay(t, 130)), 0.5 * Math.exp(-Math.max(0, at - 0.9)), at); } return o; },
};
export const LEVEL = { nitro: 0.72, mini: 0.55, miniP: 0.6, pad: 0.5, explode: 0.9, wall1: 0.55, wall2: 0.7, wall3: 0.86, bump: 0.6, land: 0.62, jump: 0.4, missile: 0.62, shock: 0.74, shield: 0.5, shieldbreak: 0.55, box: 0.42, hit: 0.72, spin: 0.4, drift: 0.34, cheer: 0.5 };
export const shot = k => norm(SHOT[k](), LEVEL[k]);
