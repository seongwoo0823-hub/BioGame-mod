// 보기 좋게: 표면 무늬(색+울퉁불퉁) · 하늘과 구름 · 해와 그늘 · 반사 환경 · 길/땅/소품/잎 재질
// 무늬는 tex/*.webp (언리얼에서 구운 것)를 쓰고, 없으면 코드로 그린 것을 씀. 재질과 무늬는 한 번만 만들어 모든 맵이 함께 씀
import * as THREE from 'three';

export function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, sm = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C3 = c => new THREE.Color(c);

// ================================================================ 코드로 그리는 이음매 없는 무늬
function layer(N, per, seed) {
  const r = rng(seed * 7919 + per), g = new Float32Array(per * per).map(() => r()), o = new Float32Array(N * N), ia = new Int32Array(N), ib = new Int32Array(N), t = new Float32Array(N);
  for (let i = 0; i < N; i++) { const x = i * per / N, a = Math.floor(x), f = x - a; ia[i] = a % per; ib[i] = (a + 1) % per; t[i] = f * f * (3 - 2 * f); }
  for (let y = 0; y < N; y++) { const A = ia[y] * per, B = ib[y] * per, v = t[y]; for (let x = 0; x < N; x++) { const a = ia[x], b = ib[x], u = t[x], p = g[A + a] + (g[A + b] - g[A + a]) * u, q = g[B + a] + (g[B + b] - g[B + a]) * u; o[y * N + x] = p + (q - p) * v; } }
  return o;
}
function fbm(N, per, oct, seed, gain = 0.5) { const o = new Float32Array(N * N); let a = 1, s = 0; for (let k = 0; k < oct && per <= N; k++, per *= 2, a *= gain) { const l = layer(N, per, seed + k); for (let i = 0; i < o.length; i++) o[i] += l[i] * a; s += a; } for (let i = 0; i < o.length; i++) o[i] /= s; return o; }
// 세포 모양(가장 가까운 점까지의 거리, 경계까지의 거리, 번호)
function cells(N, n, seed, jit = 0.9) {
  const r = rng(seed), px = [], py = []; for (let i = 0; i < n * n; i++) { px.push(0.5 + (r() - 0.5) * jit); py.push(0.5 + (r() - 0.5) * jit); }
  const E = new Float32Array(N * N), ID = new Uint16Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x * n / N, v = y * n / N, cx = Math.floor(u), cy = Math.floor(v); let a = 9, b = 9, id = 0;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const k = ((cy + j + n) % n) * n + (cx + i + n) % n, dx = cx + i + px[k] - u, dy = cy + j + py[k] - v, d = dx * dx + dy * dy; if (d < a) { b = a; a = d; id = k; } else if (d < b) b = d; }
    E[y * N + x] = Math.sqrt(b) - Math.sqrt(a); ID[y * N + x] = id;
  }
  return { E, ID };
}
// 벽돌 줄눈: 가로 nx, 세로 ny 칸
function bricks(N, nx, ny, seed) {
  const r = rng(seed), E = new Float32Array(N * N), T = new Float32Array(N * N), tone = new Float32Array(nx * ny).map(() => r());
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const v = y * ny / N, j = Math.floor(v), u = (x * nx / N + (j % 2) * 0.5) % nx, i = Math.floor(u), fx = Math.min(u - i, 1 - u + i) * N / nx, fy = Math.min(v - j, 1 - v + j) * N / ny; E[y * N + x] = Math.min(fx, fy); T[y * N + x] = tone[j * nx + i]; }
  return { E, T };
}
// 종류마다 h 높이(0~1) · c 밝기 · w 따뜻함(+노랑/-파랑)
const PROC = {
  asphalt(N) { const g = layer(N, N >> 1, 3), g2 = layer(N, N >> 2, 4), b = fbm(N, 4, 4, 5); return (i) => { const s = g[i] > 0.86 ? 1 : 0, h = g[i] * 0.5 + g2[i] * 0.5; return [h, 0.72 + h * 0.3 + s * 0.22 + (b[i] - 0.5) * 0.3, s * 0.05]; }; },
  concrete(N) { const g = layer(N, N >> 1, 13), b = fbm(N, 3, 6, 15), s = fbm(N, 8, 4, 16); return i => { const pit = s[i] > 0.66 ? (s[i] - 0.66) * 3 : 0; return [0.6 + g[i] * 0.12 - pit, 0.82 + (b[i] - 0.5) * 0.5 + g[i] * 0.08 - pit * 0.5, (b[i] - 0.5) * 0.12]; }; },
  cobble(N) { const { E, T } = bricks(N, 6, 10, 21), b = fbm(N, 16, 4, 22), k = N / 512; return i => { const e = sm(1 * k, 11 * k, E[i]); return [e * 0.8 + b[i] * 0.25, 0.45 + e * 0.45 + (T[i] - 0.5) * 0.3 + (b[i] - 0.5) * 0.3, (T[i] - 0.5) * 0.22]; }; },
  brick(N) { const { E, T } = bricks(N, 5, 14, 31), b = fbm(N, 16, 4, 32), k = N / 512; return i => { const e = sm(1 * k, 5 * k, E[i]); return [e * 0.8 + b[i] * 0.2, 0.55 + e * 0.35 + (T[i] - 0.5) * 0.35 + (b[i] - 0.5) * 0.3, (T[i] - 0.5) * 0.15]; }; },
  dirt(N) { const b = fbm(N, 4, 6, 41), { E, ID } = cells(N, 22, 42), g = layer(N, N >> 1, 43); return i => { const p = ID[i] % 5 === 0 ? sm(0.1, 0.35, E[i]) : 0; return [b[i] * 0.7 + p * 0.5 + g[i] * 0.08, 0.7 + (b[i] - 0.5) * 0.9 + p * 0.18 + (g[i] - 0.5) * 0.14, (b[i] - 0.5) * 0.25 - p * 0.1]; }; },
  sand(N) { const b = fbm(N, 3, 4, 51), g = layer(N, N >> 1, 52); return (i, x, y) => { const r = Math.sin((y / N * 14 + b[i] * 2.2) * 6.2832) * 0.5 + 0.5; return [r * 0.5 + g[i] * 0.16, 0.84 + r * 0.08 + (b[i] - 0.5) * 0.35 + (g[i] - 0.5) * 0.12, (b[i] - 0.5) * 0.1]; }; },
  rock(N) { const a = fbm(N, 3, 6, 61), b = fbm(N, 6, 5, 62), { E } = cells(N, 7, 63); return (i) => { const r = 1 - Math.abs(a[i] - 0.5) * 3.2, c = sm(0, 0.14, E[i]); return [b[i] * 0.6 + r * 0.25 + c * 0.25, 0.5 + b[i] * 0.45 + c * 0.16 + (a[i] - 0.5) * 0.4, (a[i] - 0.5) * 0.25]; }; },
  snow(N) { const a = fbm(N, 3, 5, 71), g = layer(N, N >> 1, 72); return i => [a[i] * 0.8 + g[i] * 0.05, 0.9 + (a[i] - 0.5) * 0.22 + (g[i] > 0.94 ? 0.1 : 0), (a[i] - 0.5) * 0.12]; },
  ice(N) { const a = fbm(N, 3, 5, 81), { E } = cells(N, 5, 82), b = fbm(N, 8, 4, 83); return i => { const c = 1 - sm(0.0, 0.035 + b[i] * 0.03, E[i]); return [0.6 + a[i] * 0.25 - c * 0.3, 0.78 + (a[i] - 0.5) * 0.5 + c * 0.22 + (b[i] - 0.5) * 0.2, (a[i] - 0.5) * 0.15 - 0.03]; }; },
  metal(N) { const { E, T } = bricks(N, 2, 4, 91), b = fbm(N, 4, 5, 92), s = layer(N, N >> 1, 93), k = N / 512; return (i, x, y) => { const e = sm(0.5 * k, 4 * k, E[i]), qx = Math.abs((x / N * 16) % 1 - 0.5), qy = Math.abs((y / N * 16) % 1 - 0.5), t = Math.max(0, 1 - Math.hypot(qx - 0.25, qy - 0.25) * 9) * 0.5; return [e * 0.7 + t, 0.62 + e * 0.2 + (T[i] - 0.5) * 0.14 + (b[i] - 0.5) * 0.3 + t * 0.2 + (s[i] - 0.5) * 0.05, (b[i] - 0.5) * 0.08]; }; },
  flesh(N) { const { E, ID } = cells(N, 9, 101, 0.8), b = fbm(N, 4, 5, 102); return i => { const e = sm(0.02, 0.4, E[i]); return [e * 0.8 + b[i] * 0.2, 0.66 + e * 0.24 + (b[i] - 0.5) * 0.4 + (ID[i] % 7) * 0.012, (e - 0.5) * 0.12]; }; },
  wood(N) { const a = fbm(N, 4, 5, 111); return (i, x, y) => { const p = y / N * 5, j = Math.floor(p), f = p - j, e = sm(0.01, 0.05, Math.min(f, 1 - f)), w = Math.sin((f * 9 + a[i] * 2.5 + j * 1.7) * 3.1) * 0.5 + 0.5; return [e * 0.7 + w * 0.2, 0.55 + e * 0.22 + w * 0.16 + (a[i] - 0.5) * 0.35 + (j % 3) * 0.03, w * 0.08]; }; },
  grass(N) {
    const cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d', { willReadFrequently: true }), r = rng(121), k = N / 512; g.fillStyle = '#5a5a5a'; g.fillRect(0, 0, N, N); g.lineCap = 'round';
    for (let i = 0; i < 5200; i++) { const x = r() * N, y = r() * N, l = (7 + r() * 13) * k, a = -1.57 + (r() - 0.5) * 2.2, v = Math.round(60 + (i / 5200) * 120 + r() * 50); g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = (1.1 + r() * 1.3) * k; for (const dx of [0, x < 24 * k ? N : x > N - 24 * k ? -N : 0]) for (const dy of [0, y < 24 * k ? N : y > N - 24 * k ? -N : 0]) { g.beginPath(); g.moveTo(x + dx, y + dy); g.lineTo(x + dx + Math.cos(a) * l, y + dy + Math.sin(a) * l); g.stroke(); } }
    const d = g.getImageData(0, 0, N, N).data, b = fbm(N, 4, 4, 122); return i => { const v = d[i * 4] / 255; return [v, 0.4 + v * 0.7 + (b[i] - 0.5) * 0.35, (b[i] - 0.5) * 0.3 + (v - 0.5) * 0.12]; };
  },
};
const dataTex = (d, N, M, srgb) => { const t = new THREE.DataTexture(d, N, M, THREE.RGBAFormat); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; t.userData.cached = true; return t; };
const NSTR = { asphalt: 1.6, concrete: 1.2, cobble: 4, brick: 3, dirt: 4, sand: 2, rock: 7, snow: 4, ice: 1.6, metal: 2, flesh: 4, wood: 2.5, grass: 2.2 };
function proc(kind, N) {
  const f = PROC[kind](N), H = new Float32Array(N * N), c = new Uint8Array(N * N * 4), n = new Uint8Array(N * N * 4), mean = [0, 0, 0];
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) { const q = f(i, x, y), b = clamp(q[1]) * 205, w = q[2] * 90; H[i] = q[0]; c[i * 4] = clamp(b + w, 0, 255); c[i * 4 + 1] = clamp(b + w * 0.2, 0, 255); c[i * 4 + 2] = clamp(b - w, 0, 255); c[i * 4 + 3] = 255; }
  const S = NSTR[kind] * N / 256;
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) { const a = (H[y * N + (x + 1) % N] - H[y * N + (x + N - 1) % N]) * S, b = (H[((y + 1) % N) * N + x] - H[((y + N - 1) % N) * N + x]) * S, l = 1 / Math.sqrt(a * a + b * b + 1); n[i * 4] = (-a * l * 0.5 + 0.5) * 255; n[i * 4 + 1] = (-b * l * 0.5 + 0.5) * 255; n[i * 4 + 2] = (l * 0.5 + 0.5) * 255; n[i * 4 + 3] = clamp(H[i]) * 255; }
  for (let i = 0; i < c.length; i += 4) for (let k = 0; k < 3; k++) mean[k] += (c[i + k] / 255) ** 2.2; for (let k = 0; k < 3; k++) mean[k] /= N * N;
  return { map: dataTex(c, N, N, true), nor: dataTex(n, N, N, false), mean: V3(...mean) };
}
// ---------- 파일이 있으면 파일, 없으면 코드
const TEX = new URL('../tex/', import.meta.url).href, FILES = new Set(['asphalt', 'concrete', 'grass', 'dirt', 'rock', 'sand', 'snow', 'ice', 'brick', 'wood']), imgs = new Map();
function img(name) {
  if (!imgs.has(name)) imgs.set(name, new Promise(ok => { const i = new Image(), end = v => ok(v); i.onload = () => end(i); i.onerror = () => end(null); setTimeout(() => end(i.complete && i.naturalWidth ? i : null), 4000); i.src = TEX + name + '.webp'; }));
  return imgs.get(name);
}
const fileTex = (i, srgb) => { const t = new THREE.Texture(i); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.needsUpdate = true; t.userData.cached = true; return t; };
function meanOf(i) { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0, 32, 32); const d = g.getImageData(0, 0, 32, 32).data, m = [0, 0, 0]; for (let k = 0; k < d.length; k += 4) for (let j = 0; j < 3; j++) m[j] += (d[k + j] / 255) ** 2.2 / 1024; return V3(...m.map(v => Math.max(0.01, v))); }
const sets = new Map();
export function texSet(kind, low) {
  const key = kind + (low ? 'L' : '');
  if (!sets.has(key)) sets.set(key, (async () => {
    if (FILES.has(kind)) { const [c, n] = await Promise.all([img(kind + '_c'), low ? null : img(kind + '_n')]); if (c && (low || n)) return { map: fileTex(c, true), nor: n ? fileTex(n, false) : null, mean: meanOf(c) }; }
    return proc(kind, low ? 256 : 512);
  })());
  return sets.get(key);
}
// 여러 곳에서 쓰는 잡음 한 장 (R 큰 얼룩 · G 중간 · B 고운 알갱이 · A 줄기)
let noiseT = null;
export function noiseTex() {
  if (noiseT) return noiseT;
  const N = 256, a = fbm(N, 4, 5, 201), b = fbm(N, 8, 5, 202), c = fbm(N, 32, 3, 203), e = fbm(N, 5, 5, 204), d = new Uint8Array(N * N * 4);
  for (let i = 0; i < N * N; i++) { d[i * 4] = a[i] * 255; d[i * 4 + 1] = b[i] * 255; d[i * 4 + 2] = c[i] * 255; d[i * 4 + 3] = clamp(1 - Math.abs(e[i] - 0.5) * 4) * 255; }
  return noiseT = dataTex(d, N, N, false);
}
// 소품 표면 (R 회벽 · G 벽돌 · B 나무 · A 기와) 밝기 0.5 = 그대로
let detailT = null;
function detailTex() {
  if (detailT) return detailT;
  const N = 256, a = fbm(N, 6, 5, 301), g = layer(N, N >> 1, 302), b = bricks(N, 4, 10, 303), w = fbm(N, 4, 5, 304), d = new Uint8Array(N * N * 4);
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) {
    const u = y / N * 6 + 0.0, j = Math.floor(u), f = u - j, col = ((x / N * 8 + (j % 2) * 0.5) % 1) - 0.5, edge = 0.18 + 0.5 * col * col * 4 * 0.5;
    d[i * 4] = (0.5 + (a[i] - 0.5) * 0.5 + (g[i] - 0.5) * 0.12) * 255; d[i * 4 + 1] = (0.28 + sm(0.5, 3.5, b.E[i]) * 0.2 + (b.T[i] - 0.5) * 0.18 + (a[i] - 0.5) * 0.2) * 255;
    d[i * 4 + 2] = clamp(0.5 + (Math.sin((y / N * 16 + w[i] * 3) * 6.28) * 0.1) + (w[i] - 0.5) * 0.4 - (Math.abs((y / N * 4) % 1 - 0.5) > 0.47 ? 0.22 : 0)) * 255;
    d[i * 4 + 3] = clamp(0.24 + sm(0, edge, f) * 0.34 - f * 0.1 + (a[i] - 0.5) * 0.2) * 255;
  }
  return detailT = dataTex(d, N, N, false);
}
// ================================================================ 잎 그림 모음 (가로 4 · 세로 2 칸)
// 0 넓은잎 1 꽃송이 2 바늘잎 3 풀 4 들꽃 5 고사리/해초 6 긴잎 7 덤불잎
let leafT = null;
export function leafTex() {
  if (leafT) return leafT;
  const K = 256, cv = document.createElement('canvas'); cv.width = K * 4; cv.height = K * 2; const g = cv.getContext('2d', { willReadFrequently: true }), r = rng(77);
  const leaf = (x, y, l, w, a, v) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * 0.45, -w, l, 0); g.quadraticCurveTo(l * 0.45, w, 0, 0); g.fill(); g.strokeStyle = `rgba(${v - 50},${v - 50},${v - 50},.55)`; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(l * 0.9, 0); g.stroke(); g.restore(); };
  const cell = (k, f) => { g.save(); g.beginPath(); g.rect((k % 4) * K + 2, (k >> 2) * K + 2, K - 4, K - 4); g.clip(); g.translate((k % 4) * K, (k >> 2) * K); f(); g.restore(); };
  const tuft = (n, L, W, sp) => { for (let i = 0; i < n; i++) { const x0 = K / 2 + (r() - 0.5) * K * sp, a = -1.57 + (x0 - K / 2) / K * 1.7 + (r() - 0.5) * 0.5, l = L * (0.55 + r() * 0.45), v = 120 + r() * 120, w = W * (0.6 + r() * 0.6), x1 = x0 + Math.cos(a) * l, y1 = K - 3 + Math.sin(a) * l, xm = x0 + Math.cos(a + 0.18) * l * 0.5, ym = K - 3 + Math.sin(a + 0.18) * l * 0.5; const q = g.createLinearGradient(0, K, 0, K - l); q.addColorStop(0, `rgb(${v * 0.45},${v * 0.45},${v * 0.45})`); q.addColorStop(1, `rgb(${v},${v},${v})`); g.fillStyle = q; g.beginPath(); g.moveTo(x0 - w, K); g.quadraticCurveTo(xm - w * 0.7, ym, x1, y1); g.quadraticCurveTo(xm + w * 0.7, ym, x0 + w, K); g.fill(); } };
  const clump = (n, L, W) => { for (let i = 0; i < n; i++) { const q = i / n, a = r() * 6.28, d = (1 - q) * K * 0.4 * Math.sqrt(r() * 0.6 + 0.4), v = 105 + q * 110 + r() * 40; leaf(K / 2 + Math.cos(a) * d * 0.95, K / 2 + Math.sin(a) * d * 0.95, L * (0.7 + r() * 0.5), W * (0.8 + r() * 0.4), a + (r() - 0.5) * 2, v); } };
  cell(0, () => clump(150, 40, 13));
  cell(1, () => { for (let i = 0; i < 130; i++) { const q = i / 130, a = r() * 6.28, d = (1 - q * 0.8) * K * 0.42 * Math.sqrt(r()), x = K / 2 + Math.cos(a) * d, y = K / 2 + Math.sin(a) * d, s = 9 + r() * 7, v = 150 + q * 70 + r() * 35; g.fillStyle = `rgb(${v},${v},${v})`; for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(x + Math.cos(k * 1.257 + i) * s * 0.62, y + Math.sin(k * 1.257 + i) * s * 0.62, s * 0.62, s * 0.44, k * 1.257 + i, 0, 7); g.fill(); } g.fillStyle = `rgb(${v * 0.62},${v * 0.55},${v * 0.55})`; g.beginPath(); g.arc(x, y, s * 0.2, 0, 7); g.fill(); } });
  cell(2, () => { g.lineCap = 'round'; for (let b = 0; b < 9; b++) { const a0 = 1.57 + (b - 4) * 0.27, L = K * 0.93 * (1 - Math.abs(b - 4) * 0.055); for (let i = 0; i < 46; i++) { const t = i / 46, x = K / 2 + Math.cos(a0) * L * t, y = 4 + Math.sin(a0) * L * t, l = 24 * (1 - t * 0.55); for (const s of [-1, 1]) { const v = 90 + t * 95 + r() * 50; g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a0 + s * 0.75) * l, y + Math.sin(a0 + s * 0.75) * l); g.stroke(); } } } });
  cell(3, () => tuft(46, K * 0.93, 4.6, 0.72));
  cell(4, () => { tuft(20, K * 0.6, 3.6, 0.7); for (let i = 0; i < 13; i++) { const x = K * (0.14 + r() * 0.72), y = K * (0.12 + r() * 0.42), s = 13 + r() * 9; g.strokeStyle = 'rgb(110,110,110)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, y); g.lineTo(K / 2 + (x - K / 2) * 0.6, K); g.stroke(); for (let k = 0; k < 6; k++) { const a = k * 1.047 + i; g.fillStyle = k % 2 ? 'rgb(255,252,255)' : 'rgb(232,228,236)'; g.beginPath(); g.ellipse(x + Math.cos(a) * s * 0.62, y + Math.sin(a) * s * 0.55, s * 0.55, s * 0.32, a, 0, 7); g.fill(); } g.fillStyle = 'rgb(160,140,90)'; g.beginPath(); g.arc(x, y, s * 0.28, 0, 7); g.fill(); } });
  cell(5, () => { for (const [a0, L] of [[-1.57, 0.95], [-2.05, 0.82], [-1.1, 0.82], [-2.5, 0.62], [-0.65, 0.62]]) for (let i = 2; i < 30; i++) { const t = i / 30, x = K / 2 + Math.cos(a0 + t * (a0 + 1.57) * 0.5) * L * K * t, y = K - 2 + Math.sin(a0) * L * K * t + t * t * Math.abs(a0 + 1.57) * 60, l = 30 * Math.sin((1 - t * 0.9) * 1.6) + 4; for (const s of [-1, 1]) leaf(x, y, l, 5.5, a0 + s * 1.05, 110 + t * 110); } });
  cell(6, () => { const q = g.createLinearGradient(0, 0, K, 0); q.addColorStop(0, 'rgb(120,120,120)'); q.addColorStop(0.5, 'rgb(235,235,235)'); q.addColorStop(1, 'rgb(130,130,130)'); g.fillStyle = q; g.beginPath(); g.moveTo(K * 0.4, K); g.bezierCurveTo(K * 0.02, K * 0.6, K * 0.1, K * 0.2, K * 0.5, 3); g.bezierCurveTo(K * 0.9, K * 0.2, K * 0.98, K * 0.6, K * 0.6, K); g.fill(); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 16; i++) { const y = K * (0.15 + i * 0.05), s = i % 2 ? 1 : -1; g.beginPath(); g.moveTo(K / 2 + s * K * 0.5, y - 9); g.lineTo(K / 2 + s * K * 0.14, y + 16); g.lineTo(K / 2 + s * K * 0.5, y + 3); g.fill(); } g.globalCompositeOperation = 'source-over'; });
  cell(7, () => clump(300, 24, 8));
  // 빈 곳의 색을 둘레 색으로 채움 (멀리서 검은 테두리가 생기지 않게)
  const W = K * 4, im = g.getImageData(0, 0, W, K * 2), d = im.data, out = new Uint8Array(d.length); for (let i = 0; i < d.length; i += 4) { const a = d[i + 3]; for (let k = 0; k < 3; k++) out[i + k] = a < 8 ? 168 : d[i + k]; out[i + 3] = a; }
  const fl = new Uint8Array(d.length); for (let y = 0; y < K * 2; y++) fl.set(out.subarray((K * 2 - 1 - y) * W * 4, (K * 2 - y) * W * 4), y * W * 4);
  leafT = dataTex(fl, W, K * 2, true); leafT.wrapS = leafT.wrapT = THREE.ClampToEdgeWrapping; leafT.anisotropy = 2; return leafT;
}
// ================================================================ 방호벽 그림 모음 (8줄: 아래부터 0 화살 1 현수막 2 타이어 3 나무 4 그물 5 돌 6 가드레일 7 민무늬)
let barT = null;
export function barrierTex() {
  if (barT) return barT;
  const W = 1024, H = 128, cv = document.createElement('canvas'); cv.width = W; cv.height = H * 8; const g = cv.getContext('2d', { willReadFrequently: true }), r = rng(55);
  const row = (k, f) => { g.save(); g.beginPath(); g.rect(0, (7 - k) * H, W, H); g.clip(); g.translate(0, (7 - k) * H); f(); g.restore(); };
  const dirty = (n, a) => { for (let i = 0; i < n; i++) { const x = r() * W, y = r() * H, s = 6 + r() * 40; g.fillStyle = `rgba(40,34,26,${r() * a})`; g.fillRect(x, y, 2 + r() * 3, s); } const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, 'rgba(255,255,255,.08)'); q.addColorStop(0.5, 'rgba(0,0,0,0)'); q.addColorStop(1, 'rgba(30,24,18,.42)'); g.fillStyle = q; g.fillRect(0, 0, W, H); };
  row(0, () => { g.fillStyle = '#17181c'; g.fillRect(0, 0, W, H); g.fillStyle = '#f4f2ec'; for (let i = 0; i < 8; i++) { const x = i * 128 + 20; g.beginPath(); g.moveTo(x, 12); g.lineTo(x + 52, 12); g.lineTo(x + 104, 64); g.lineTo(x + 52, 116); g.lineTo(x, 116); g.lineTo(x + 52, 64); g.fill(); } dirty(150, 0.2); });
  row(1, () => { const P = [['#1d4f9e', 'BIO KART X'], ['#e8e6df', 'ATP POWER'], ['#c23b2c', 'MITO TURBO'], ['#f0b429', 'GENOME GP']]; P.forEach(([c, t], i) => { const x = i * 256; g.fillStyle = c; g.fillRect(x, 0, 256, H); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x, 0, 3, H); g.fillStyle = i === 1 ? '#23406e' : i === 3 ? '#2b2417' : '#fff'; g.font = 'italic 900 38px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x + 128, 58, 220); g.fillRect(x + 36, 86, 184, 5); }); dirty(120, 0.16); });
  row(2, () => { g.fillStyle = '#0b0b0c'; g.fillRect(0, 0, W, H); for (let i = 0; i < 8; i++) { const x = i * 128, q = g.createLinearGradient(x, 0, x + 128, 0); q.addColorStop(0, '#050505'); q.addColorStop(0.5, '#4a4a4d'); q.addColorStop(1, '#050505'); g.fillStyle = q; g.fillRect(x, 0, 128, H); g.fillStyle = 'rgba(0,0,0,.6)'; for (let k = 0; k < 15; k++) for (let y = 4; y < H; y += 10) g.fillRect(x + 4 + k * 8.2 + (y % 20 ? 3 : 0), y, 2, 6); } dirty(60, 0.3); });
  row(3, () => { for (let y = 0; y < H; y++) { const v = 150 + Math.sin(y * 0.5 + Math.sin(y * 0.13) * 4) * 18 + r() * 18; g.fillStyle = `rgb(${v + 20},${v},${v - 22})`; g.fillRect(0, y, W, 1); } for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(60,38,20,${0.1 + r() * 0.25})`; g.fillRect(r() * W, r() * H, 20 + r() * 120, 1 + r()); } for (let i = 0; i < 14; i++) { g.fillStyle = 'rgba(50,30,16,.55)'; g.beginPath(); g.ellipse(r() * W, r() * H, 7, 3.5, 0, 0, 7); g.fill(); } for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(30,18,10,.7)'; g.fillRect(i * 256, 0, 3, H); } });
  row(4, () => { g.strokeStyle = '#ffffff'; g.lineWidth = 5; for (let i = -4; i < 36; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32 + 128, H); g.stroke(); g.beginPath(); g.moveTo(i * 32 + 128, 0); g.lineTo(i * 32, H); g.stroke(); } });
  row(5, () => { g.fillStyle = '#4e4a44'; g.fillRect(0, 0, W, H); let y = 2, j = 0; for (const h of [40, 44, 38]) { let x = -((j++ % 2) * 40); while (x < W) { let w = 62 + r() * 52; if (x + w > W - 30) w = W - x + (j % 2 ? 0 : 0); const v = 128 + r() * 74; const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, `rgb(${v + 30},${v + 26},${v + 18})`); q.addColorStop(1, `rgb(${v - 30},${v - 34},${v - 40})`); g.fillStyle = q; g.beginPath(); g.roundRect(x + 2, y + 1, w - 4, h - 3, 9); g.fill(); for (let k = 0; k < 14; k++) { g.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '20,16,12'},.12)`; g.fillRect(x + 6 + r() * (w - 14), y + 3 + r() * (h - 8), 3 + r() * 9, 2 + r() * 4); } x += w; } y += h + 1; } });
  row(6, () => { for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#f2f0ea' : '#c8382c'; g.fillRect(i * 256, 0, 256, H); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(i * 256, 0, 3, H); for (const y of [24, 100]) { g.fillStyle = '#6a6f78'; g.beginPath(); g.arc(i * 256 + 18, y, 5, 0, 7); g.arc(i * 256 + 238, y, 5, 0, 7); g.fill(); } } dirty(160, 0.2); });
  row(7, () => { g.fillStyle = '#e9e6e0'; g.fillRect(0, 0, W, H); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '70,60,50'},${r() * 0.14})`; const s = 2 + r() * 12; g.fillRect(r() * W, r() * H, s, s * 0.6); } });
  const d = g.getImageData(0, 0, W, H * 8).data, o = new Uint8Array(d.length); for (let y = 0; y < H * 8; y++) { const s = (H * 8 - 1 - y) * W * 4; for (let x = 0; x < W * 4; x += 4) { const a = d[s + x + 3], e = y * W * 4 + x; for (let k = 0; k < 3; k++) o[e + k] = a < 8 ? 235 : d[s + x + k]; o[e + 3] = a; } }
  barT = dataTex(o, W, H * 8, true); barT.wrapT = THREE.ClampToEdgeWrapping; return barT;
}

// ================================================================ 재질 (모든 맵이 함께 씀. 색은 공용 값 U 로 바뀜)
export const U = {
  uSkyA: { value: C3('#9fb8d8') }, uLowA: { value: C3('#6a6a55') }, uZen: { value: C3('#3f78c8') }, uHor: { value: C3('#cfe2f2') }, uTime: { value: 0 }, uWind: { value: 1 }, uGlow: { value: 1 }, uLit: { value: 0 }, uNoise: { value: null }, uDet: { value: null }, uGrass: { value: 62 },
  // 도로
  uRoad: { value: null }, uRoadN: { value: null }, uRoadM: { value: V3(1, 1, 1) }, uRoadC: { value: C3('#777') }, uRoad2: { value: C3('#777') }, uTile: { value: 4 }, uLine: { value: C3('#fff') }, uMid: { value: C3('#fff') }, uCa: { value: C3('#b33') }, uCb: { value: C3('#eee') }, uCg: { value: C3('#888') },
  uSty: { value: new THREE.Vector4(1, 1, 1, 0.1) }, uSt2: { value: new THREE.Vector4(0, 0, 0, 1) },   // (칠 진하기, 고무 자국, 판 얼룩, 번들거림) (가장자리 섞임, 빛나는 선, 가운데 선, 울퉁불퉁)
  // 땅
  uG1: { value: null }, uG2: { value: null }, uG3: { value: null }, uN1: { value: null }, uN2: { value: null }, uN3: { value: null }, uM1: { value: V3(1, 1, 1) }, uM2: { value: V3(1, 1, 1) }, uM3: { value: V3(1, 1, 1) }, uGt: { value: new THREE.Vector3(5, 6, 9) }, uC2: { value: C3('#987') }, uC3: { value: C3('#888') },
};
const COMMON = `uniform vec3 uSkyA, uLowA, uZen, uHor; uniform float uTime, uGlow, uLit; uniform sampler2D uNoise;
vec3 bkPerturb(vec3 N, vec2 uv, vec3 m){ vec3 e=-vViewPosition, q0=dFdx(e), q1=dFdy(e); vec2 s0=dFdx(uv), s1=dFdy(uv); vec3 a=cross(q1,N), b=cross(N,q0), T=a*s0.x+b*s1.x, B=a*s0.y+b*s1.y; float d=max(dot(T,T),dot(B,B)), k=d==0.?0.:inversesqrt(d); return normalize(T*(m.x*k)+B*(m.y*k)+N*m.z); }`;
// 하늘빛/땅빛 더하기 + 햇빛 반짝임 + 하늘 비침 (gl 번들거림 0~1, pw 날카로움)
const LIGHT = (gloss, pw) => `
  { vec3 bkU = normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz), bkV = normalize(vViewPosition); float bkH = dot(normal,bkU)*.5+.5;
    outgoingLight += diffuseColor.rgb*mix(uLowA,uSkyA,bkH*bkH)*bkAO;
    float glz = ${gloss};
    if (glz > .004) { vec3 R = reflect(-bkV, normal); float up = dot(R,bkU), fr = pow(1.-saturate(dot(normal,bkV)),5.);
      vec3 sk = mix(uLowA*.7, mix(uHor,uZen,smoothstep(.05,.7,up)), smoothstep(-.12,.1,up));
      outgoingLight = mix(outgoingLight, outgoingLight*(1.-bkMetal)+sk*mix(vec3(1.),diffuseColor.rgb*1.3,bkMetal), clamp(glz*(.05+.75*fr)+bkMetal*.75,0.,1.));
      #if NUM_DIR_LIGHTS > 0
      vec3 L0 = directionalLights[0].direction; float nl = saturate(dot(normal,L0)); vec3 mx = diffuseColor.rgb*directionalLights[0].color*nl*RECIPROCAL_PI; float li = clamp(dot(reflectedLight.directDiffuse,vec3(1.))/max(.001,dot(mx,vec3(1.))),0.,1.);
      outgoingLight += directionalLights[0].color*(glz*li*nl*pow(saturate(dot(normal,normalize(L0+bkV))),${pw})*${(0.05).toFixed(2)}*${pw}*.12);
      #endif
    } }`;
function patch(m, key, o) {
  m.name = 'bk-' + key; m.userData.cached = true;
  m.onBeforeCompile = sh => {
    U.uNoise.value = U.uNoise.value || noiseTex(); if (o.det) U.uDet.value = detailTex();
    for (const k in U) sh.uniforms[k] = U[k];
    let v = sh.vertexShader, f = sh.fragmentShader;
    v = v.replace('#include <common>', '#include <common>\n' + (o.vp || '')).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (o.v || ''));
    if (o.vn) v = v.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + o.vn);
    f = f.replace('#include <normal_pars_fragment>', '#include <normal_pars_fragment>\nvarying vec3 vViewPosition;\n' + COMMON + '\n' + (o.fp || ''));
    f = f.replace('#include <lights_lambert_pars_fragment>', THREE.ShaderChunk.lights_lambert_pars_fragment.replace('varying vec3 vViewPosition;', ''));
    if (o.map) f = f.replace('#include <map_fragment>', o.map);
    if (o.alpha) f = f.replace('#include <alphatest_fragment>', o.alpha);
    f = f.replace('#include <normal_fragment_maps>', 'float bkAO = 1., bkMetal = 0., bkGloss = 0.; vec3 bkEm = vec3(0.);\n' + (o.f || '')).replace('#include <opaque_fragment>', LIGHT(o.gloss || '0.', o.pw || '40.') + '\n' + (o.end || '') + '\noutgoingLight += bkEm;\n#include <opaque_fragment>');
    sh.vertexShader = v; sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'bk-' + key; return m;
}
const MT = {};
const once = (k, f) => MT[k] || (MT[k] = f());

// ---------- 도로: aRd = (옆 위치, 왼쪽 끝까지, 오른쪽 끝까지, 앞 거리) · aRk = (연석 0~1, 달리는 줄 위치, 굽음, 갈림길 0/1)
export const roadMat = low => once('road' + low, () => patch(new THREE.MeshLambertMaterial({ polygonOffset: false }), 'road' + low, {
  vp: 'attribute vec4 aRd, aRk; varying vec4 vRd, vRk;', v: 'vRd = aRd; vRk = aRk;',
  fp: `varying vec4 vRd, vRk; uniform sampler2D uRoad, uRoadN; uniform vec3 uRoadM, uRoadC, uRoad2, uLine, uMid, uCa, uCb, uCg; uniform float uTile; uniform vec4 uSty, uSt2;
    float bkBand(float x, float c, float h, float w){ return 1.-smoothstep(h-w, h+w, abs(x-c)); }
    float bkHash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }`,
  f: `
    float s = vRd.w, d = vRd.x, e = min(vRd.y, vRd.z), pxx = max(fwidth(d), .004), pxs = max(fwidth(s), .004);
    vec2 ruv = vec2(d, s)/uTile; vec3 tx = texture2D(uRoad, ruv).rgb/uRoadM; vec4 n1 = texture2D(uNoise, vec2(d, s)/37.), n2 = texture2D(uNoise, vec2(d, s)/9.3);
    float tx2 = dot(texture2D(uRoad, ruv*.27).rgb/uRoadM, vec3(.333)); tx *= mix(1., tx2, .55);
    vec3 col = mix(uRoadC, uRoad2, smoothstep(.35,.65,n1.r))*mix(vec3(1.),tx,.72)*(.86+.28*n1.g);
    // 색이 조금씩 다른 포장 판과 이음 줄
    vec2 pc = vec2(floor((d+40.)/5.2), floor(s/11.+floor((d+40.)/5.2)*.37)); float ph = bkHash(pc); col *= 1.+(ph-.5)*.34*uSty.z;
    float seam = max(bkBand(fract(s/11.+pc.x*.37)*11., 0., .035, pxs), bkBand(fract((d+40.)/5.2)*5.2, 0., .03, pxx)); col *= 1.-.35*seam*min(1.,uSty.z)*step(.3,n2.g+.1);
    // 고무 자국: 자주 달리는 줄 두 가닥 + 굽은 길의 미끄러진 자국
    float q = d-vRk.y, rub = (bkBand(q,-.72,.16,.3)+bkBand(q,.72,.16,.3))*.55+bkBand(q,0.,1.2,1.3)*.4; rub *= .55+.9*n1.b;
    float sk = texture2D(uNoise, vec2(d*.43+s*.004, s/160.)).a, sk2 = smoothstep(.72,.95,sk)*smoothstep(.4,.65,texture2D(uNoise,vec2(s/90.,d*.02+.3)).r)*(.35+min(1.,abs(vRk.z)*55.));
    col *= 1.-clamp(rub*.3+sk2*.55,0.,.72)*uSty.y;
    #if ${low ? 0 : 1}
    vec3 nm = texture2D(uRoadN, ruv).xyz*2.-1.; nm.xy *= uSt2.w; normal = bkPerturb(normal, vec2(-d, s)/uTile, normalize(nm));
    #endif
    bkGloss = uSty.w*(.5+n1.g)*(1.+rub*.5);
    // 칠: 가장자리 줄, 가운데 점선 (닳아서 군데군데 벗겨짐)
    float worn = smoothstep(.28,.6,n2.g*.6+n2.b*.55)*.92, en = bkBand(e, .98, .075, pxx)*(1.-vRk.w*0.);
    vec3 lc = uLine; float ln = en*worn*uSty.x;
    float md = bkBand(d, 0., .07, pxx)*smoothstep(0.,pxs*2.+.02,fract(s/8.)-.02)*(1.-smoothstep(.42-pxs*2.-.02,.42,fract(s/8.)))*(1.-vRk.w)*uSt2.z*worn;
    col = mix(col, lc, ln); col = mix(col, uMid, md*.9);
    bkEm += (uLine*en+uMid*md)*uSt2.y;
    // 가장자리로 흙·눈이 밀려든 자국
    float ed = smoothstep(1.5, .1, e+(n2.r-.5)*2.2); col = mix(col, uCg*mix(vec3(1.),tx,.6), ed*uSt2.x);
    // 연석
    float kb = step(e, .63); if (kb > .5) { float b = fract(s/3.2), g = min(abs(b-.5), min(b,1.-b))*3.2, bl = smoothstep(.5-pxs/3.2, .5+pxs/3.2, b);
      vec3 cu = mix(uCa, uCb, bl)*(.8+.3*n2.g)*(.9+.1*tx.g); cu *= 1.-.5*(1.-smoothstep(.0,.05+pxs,g)); cu = mix(cu, uRoadC*.4, smoothstep(.62,.9,n2.b*.5+n1.b*.55)*.5);
      vec3 gu = uCg*(.8+.35*n2.g)*mix(vec3(1.),tx,.4); gu *= 1.-.4*bkBand(fract(s/2.)*2.,0.,.02,pxs); col = mix(gu, cu, smoothstep(.35,.65,vRk.x)); bkGloss = .25*smoothstep(.35,.65,vRk.x); col *= 1.-.45*bkBand(e,.6,.03,pxx); }
    bkAO = .72+.28*smoothstep(0.,1.1,e);
    diffuseColor.rgb = col;`, gloss: 'bkGloss', pw: '38.' }));

// ---------- 땅: 색 = 꼭짓점 색, aMx = (두 번째 무늬 섞기, 길가 어둡기)
export const groundMat = low => once('ground' + low, () => patch(new THREE.MeshLambertMaterial({ vertexColors: true }), 'ground' + low, {
  vp: 'attribute vec2 aMx; varying vec2 vMx; varying vec3 vWp, vWn;', v: 'vMx = aMx; vWp = position; vWn = normal;',
  fp: 'varying vec2 vMx; varying vec3 vWp, vWn; uniform sampler2D uG1,uG2,uG3,uN1,uN2,uN3; uniform vec3 uM1,uM2,uM3,uGt,uC2,uC3;',
  f: `
    vec2 p = vWp.xz; vec4 n1 = texture2D(uNoise, p/61.), n2 = texture2D(uNoise, p/17.); vec2 u1 = p/uGt.x, u2 = p/uGt.y; vec3 an = abs(vWn); vec2 u3 = (an.x > an.z ? vWp.zy : vWp.xy)/uGt.z;
    vec3 a = texture2D(uG1, u1).rgb/uM1; a *= mix(1., dot(texture2D(uG1, u1*.21).rgb/uM1, vec3(.333)), .5); a = mix(vec3(1.), a, .62);
    vec3 b = texture2D(uG2, u2).rgb/uM2, c = texture2D(uG3, u3).rgb/uM3; float cl = dot(texture2D(uG3, u3*.23).rgb/uM3, vec3(.333)); c *= cl;
    float k2 = smoothstep(.42,.58, vMx.x+(n2.g-.5)*.7+(dot(a,vec3(.333))-1.)*.12), k3 = smoothstep(.30,.46, (1.-vWn.y)*1.25+(n2.r-.5)*.3);
    vec3 ca = diffuseColor.rgb*a*(.78+.44*n1.r)*mix(vec3(1.),vec3(1.12,1.02,.8),(n1.g-.5)*.9), cb = uC2*b*(.85+.3*n1.g), cc = uC3*c*(.8+.4*n1.r);
    diffuseColor.rgb = mix(mix(ca, cb, k2), cc, k3)*vMx.y;
    #if ${low ? 0 : 1}
    vec3 m1 = mix(texture2D(uN1,u1).xyz, texture2D(uN2,u2).xyz, k2)*2.-1., m3 = texture2D(uN3,u3).xyz*2.-1.; if (k3 > .5) normal = bkPerturb(normal, u3, normalize(m3*vec3(1.2,1.2,1.))); else normal = bkPerturb(normal, vec2(-u1.x,u1.y), normalize(m1));
    #endif` }));

// ---------- 소품: 꼭짓점 색 + kind (0 회벽 .5 도장 1 금속 2 벽돌 3 나무 4 바위 5 기와 7 유리 8 빛남 9 창문 벽 10 눈·얼음)
export const propMat = low => once('prop' + low, () => patch(new THREE.MeshLambertMaterial({ vertexColors: true }), 'prop' + low, {
  det: 1, vp: 'attribute float kind; uniform float uTime; varying float vK; varying vec3 vOp, vOn; flat varying float vIn;',
  v: `vK = kind; vOn = normal; vOp = position;
    #ifdef USE_INSTANCING
    vIn = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898,78.233)))*43758.5453); vOp *= length(instanceMatrix[1].xyz);
    #else
    vIn = .5;
    #endif
    if (kind > 11.95) { float q = position.x; transformed.z += (sin(uTime*3.4+position.y*1.9-q*3.2+vIn*20.)*.1+sin(uTime*5.3-position.y*2.7-q*2.)*.04)*min(1.,q*1.5); }
    else if (kind > 10.95) { float c = kind-11.; transformed.y += step(.3,c)*pow(abs(sin(uTime*(2.6+c*2.4)+c*37.+vIn*9.)),1.5)*(.05+.16*c); transformed.x += sin(uTime*(1.4+c)+c*53.)*.05*smoothstep(0.,.6,c); }`,
  vn: 'if (kind > 11.95) objectNormal.x -= cos(uTime*3.4+position.y*1.9-position.x*3.2)*.4*objectNormal.z;',
  fp: 'varying float vK; flat varying float vIn; varying vec3 vOp, vOn; uniform sampler2D uDet;',
  f: `
    vec3 an = abs(vOn); vec2 ou = an.y > max(an.x,an.z) ? vOp.xz : an.x > an.z ? vOp.zy : vOp.xy; float K = vK; vec3 col = diffuseColor.rgb; float t = .5, hs = 1.;
    if (K < .25) t = texture2D(uDet, ou/3.).r; else if (K < 1.5) { t = .5+(texture2D(uDet, ou/5.).r-.5)*.35; bkGloss = K > .75 ? .6 : .55; bkMetal = K > .75 ? .55 : 0.; }
    else if (K < 2.5) { t = texture2D(uDet, ou/2.4).g+.06; hs = 2.; } else if (K < 3.5) { t = texture2D(uDet, an.x > an.z ? vOp.zy/vec2(3.,1.8) : vOp.xy/vec2(3.,1.8)).b; hs = 2.; }
    else if (K < 4.5) { vec2 uq = ou+vOp.y*.13; float a = texture2D(uNoise, uq/7.).r, b = texture2D(uDet, uq/2.7).r; t = .1+a*.5+b*.32+(texture2D(uNoise, vec2(vOp.y/5.+a*.2, .3+uq.x*.01)).g-.5)*.35; hs = 2.; }
    else if (K < 5.5) { t = texture2D(uDet, vec2(an.x > an.z ? vOp.z : vOp.x, vOp.y*1.35)/2.6).a+.07; hs = 2.; }
    else if (K < 7.5) { bkGloss = 1.; bkMetal = .25; t = .5; }
    else if (K < 8.5) { bkEm += col*uGlow; }
    else if (K < 9.5) { vec2 g = vec2(an.x > an.z ? vOp.z : vOp.x, vOp.y)/vec2(1.9,2.6)+100., c = floor(g), q = fract(g); vec2 w = fwidth(g); float in1 = an.y > .7 ? 0. : smoothstep(.16-w.x,.16+w.x,q.x)*smoothstep(.16-w.x,.16+w.x,1.-q.x)*smoothstep(.2-w.y,.2+w.y,q.y)*smoothstep(.16-w.y,.16+w.y,1.-q.y);
      in1 = mix(in1, .42, clamp(max(w.x,w.y)*1.6-.3,0.,1.)*step(an.y,.7)); float h = fract(sin(dot(c, vec2(127.1,311.7))+vIn*91.)*43758.5), on = smoothstep(.45,.5,h)*uLit; t = .5+(texture2D(uDet, ou/4.).r-.5)*.6;
      col = mix(col, vec3(.09,.13,.18), in1); bkGloss = in1*.9; bkEm += in1*on*mix(mix(vec3(1.,.72,.38),vec3(.5,.85,1.),step(.78,h)),vec3(1.,.45,.8),step(.93,h))*uGlow*.9; }
    else if (K < 10.5) { t = .5+(texture2D(uNoise, ou/6.).r-.5)*.4; bkGloss = .35; }
    else t = .5;
    diffuseColor.rgb = col*(.24+1.52*t)*(.9+.2*vIn);
    #if ${low ? 0 : 1}
    if (hs > 1.5) { float dd = clamp(length(vViewPosition)/40.,0.,1.); vec3 e=-vViewPosition, q0=dFdx(e), q1=dFdy(e), r1=cross(q1,normal), r2=cross(normal,q0); float dt=dot(q0,r1), hx=dFdx(t), hy=dFdy(t); vec3 gr = sign(dt)*(hx*r1+hy*r2)*(.22*(1.-dd)); normal = normalize(abs(dt)*normal-gr); }
    #endif
    if (K > 7.6 && K < 8.4) diffuseColor.rgb = vec3(.02);`, gloss: 'bkGloss', pw: '60.' }));

// ---------- 잎: 여러 장의 잎 그림 카드. 법선은 나무 바깥쪽을 봄 → 부드럽게 둥근 그늘. aSw = (흔들림, 안쪽 그늘)
const leaf = (low, grass) => once('leaf' + low + grass, () => patch(new THREE.MeshLambertMaterial({ vertexColors: true, map: leafTex(), side: THREE.DoubleSide, alphaTest: 0.5 }), 'leaf' + low + grass, {
  vp: 'attribute vec2 aSw; varying vec2 vSw; varying float vIn; uniform float uTime, uWind, uGrass;',
  v: `vSw = aSw; vec3 ip = vec3(0.);
    #ifdef USE_INSTANCING
    ip = instanceMatrix[3].xyz;
    #endif
    vIn = fract(sin(dot(ip.xz, vec2(12.9898,78.233)))*43758.5453);
    ${grass ? 'float gd = distance(ip, cameraPosition); transformed *= 1.-smoothstep(uGrass*.7, uGrass, gd);' : ''}
    ${low ? '' : 'float ph = uTime*1.5+ip.x*.13+ip.z*.11; transformed.xz += aSw.x*uWind*(vec2(sin(ph), cos(ph*.83))*.16+vec2(sin(ph*3.1+position.x*2.+position.y), cos(ph*2.7+position.z*2.))*.05);'}`,
  fp: 'varying vec2 vSw; varying float vIn;',
  alpha: `{ vec2 tq = vMapUv*vec2(1024.,512.); float ml = .5*log2(max(1.,max(dot(dFdx(tq),dFdx(tq)),dot(dFdy(tq),dFdy(tq))))); diffuseColor.a *= 1.+ml*.28; if (diffuseColor.a < .5) discard; diffuseColor.a = 1.; }`,
  f: `normal = normalize(vNormal); bkAO = vSw.y; diffuseColor.rgb *= mix(vec3(.84,.9,.86), vec3(1.14,1.06,1.), vIn);`,
  end: `
    #if NUM_DIR_LIGHTS > 0
    { vec3 L0 = directionalLights[0].direction; float w = saturate(dot(normal,L0)*.5+.5); outgoingLight += diffuseColor.rgb*directionalLights[0].color*RECIPROCAL_PI*vSw.y*(w*w*.42+pow(saturate(dot(-normalize(vViewPosition),L0)),3.)*.5); }
    #endif` }));
export const leafMat = low => leaf(!!low, false), grassMat = low => leaf(!!low, true);

// ---------- 방호벽(그림 모음) · 유리
export const barrierMat = low => once('bar' + low, () => patch(new THREE.MeshLambertMaterial({ vertexColors: true, map: barrierTex(), alphaTest: 0.5 }), 'bar' + low, {
  vp: 'attribute float aEm; varying float vEm; varying vec2 vWq;', v: 'vEm = aEm; vWq = position.xz+position.y;', fp: 'varying float vEm; varying vec2 vWq;',
  f: `vec4 nn = texture2D(uNoise, vWq/8.); diffuseColor.rgb *= .84+.32*nn.g; bkGloss = .35*step(vEm,1.5)*step(-.5,vEm); if (vEm > .01) bkEm += diffuseColor.rgb*vEm*uGlow;`, gloss: 'bkGloss', pw: '46.' }));
export const glassMat = () => once('glass', () => patch(new THREE.MeshLambertMaterial({ color: '#bfe3f2', transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false }), 'glass', { f: 'bkGloss = 1.;', gloss: 'bkGloss', pw: '90.', end: 'diffuseColor.a += .35*pow(1.-saturate(abs(dot(normal,normalize(vViewPosition)))),3.);' }));
// ---------- 물 · 산성 호수 · 용암
export const waterMat = key => once('water' + key, () => patch(new THREE.MeshLambertMaterial({ transparent: key !== 'lava', opacity: key === 'lava' ? 1 : 0.86 }), 'water' + (key === 'lava'), {
  vp: 'varying vec3 vWp;', v: 'vWp = (modelMatrix*vec4(position,1.)).xyz;', fp: 'varying vec3 vWp;',
  f: key === 'lava' ? `vec2 p = vWp.xz; float a = texture2D(uNoise, p/23.+uTime*.006).a, b = texture2D(uNoise, p/9.-uTime*.01).g; float h = smoothstep(.5,.95,a*.75+b*.4); diffuseColor.rgb = vec3(.07,.03,.025); bkEm = mix(vec3(.35,.03,.0), vec3(1.5,.62,.12), h)*h*1.2;`
    : `vec2 p = vWp.xz; vec2 a = texture2D(uNoise, p/11.+uTime*.021).rg-.5, b = texture2D(uNoise, p/5.3-uTime*.03).gr-.5; normal = normalize(normal+(viewMatrix*vec4((a.x+b.x)*.5,0.,(a.y+b.y)*.5,0.)).xyz); diffuseColor.rgb *= .75+a.x+.35; bkGloss = 1.;`, gloss: 'bkGloss', pw: '120.' }));

// ================================================================ 분위기 한꺼번에 바꾸기
export const sunDir = th => { const [az, el] = th.sun || [0.9, 0.75]; return V3(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)).normalize(); };
export async function applyTheme(th, low) {
  const R = th.rd, G = th.gnd, [r, a, b, c] = await Promise.all([texSet(R.tex, low), texSet(G.tex[0], low), texSet(G.tex[1], low), texSet(G.tex[2], low)]);
  const S = (k, v) => { const u = U[k]; if (v && v.isTexture) u.value = v; else if (u.value && u.value.isColor) u.value.set(v); else if (v && v.isVector3) u.value.copy(v); else if (Array.isArray(v)) u.value.set(...v); else u.value = v; };
  S('uRoad', r.map); S('uRoadN', r.nor); S('uRoadM', r.mean); S('uRoadC', R.col); S('uRoad2', R.col2 || R.col); S('uTile', R.tile || 4); S('uLine', R.line || '#e9e6df'); S('uMid', R.mid || '#e9e6df'); S('uCa', th.curb[0]); S('uCb', th.curb[1]); S('uCg', R.edge || '#8b8880');
  S('uSty', R.sty || [1, 1, 1, 0.12]); S('uSt2', R.st2 || [0.4, 0, 1, 1]);
  S('uG1', a.map); S('uG2', b.map); S('uG3', c.map); S('uN1', a.nor); S('uN2', b.nor); S('uN3', c.nor); S('uM1', a.mean); S('uM2', b.mean); S('uM3', c.mean); S('uGt', G.tile || [4.5, 6, 11]); S('uC2', G.c2); S('uC3', G.c3);
  const A = th.amb || {}; S('uSkyA', A.sky || '#8fa9cc'); U.uSkyA.value.lerp(new THREE.Color('#c4c4c0'), th.night ? 0.1 : 0.42).multiplyScalar(A.k ?? 0.62); S('uLowA', A.low || '#77705c'); U.uLowA.value.multiplyScalar((A.k ?? 0.62) * 0.75);
  S('uZen', th.sky[0]); S('uHor', th.sky[1]); S('uGlow', th.glowK ?? (th.night ? 1.25 : 0.75)); S('uLit', th.night || th.lit ? 1 : 0); S('uWind', th.wind ?? 1); S('uGrass', low ? 38 : 66);
}

// ================================================================ 하늘: 구운 하늘 그림이 있으면 그것, 없으면 코드로 구름까지 그림
const SKYF = { day: 'sky_day', dusk: 'sky_dusk', night: 'sky_night', snow: 'sky_snow', storm: 'sky_storm', space: 'sky_space' };
const skyT = new Map();
export async function skyTex(kind) { const n = SKYF[kind]; if (!n) return null; const i = await img(n); if (!i) return null; if (!skyT.has(n)) { const t = fileTex(i, true); t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = 1; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; skyT.set(n, t); } return skyT.get(n); }
export function skyMat(th, tex = null) {
  const K = th.skyK || {}, mode = { day: 0, dusk: 0, snow: 0, storm: 0, night: 1, space: 2, sea: 3, cave: 4 }[th.skyMode || 'day'] || 0;
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, defines: { MODE: mode, TEX: tex ? 1 : 0 },
    uniforms: { top: { value: C3(th.sky[0]) }, bot: { value: C3(th.sky[1]) }, fogc: { value: C3(th.fog) }, sunc: { value: C3(K.sun || '#fff0d0') }, clo: { value: C3(K.cloud || '#ffffff') }, cld: { value: C3(K.shade || '#9fb4cc') }, sun: { value: sunDir(th) }, cov: { value: K.cov ?? 0.5 }, uNoise: { value: noiseTex() }, uTime: U.uTime, tx: { value: tex }, rot: { value: K.rot || 0 }, mixT: { value: K.mixT ?? 0.35 } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 top, bot, sun, fogc, sunc, clo, cld; uniform float cov, uTime, rot, mixT; uniform sampler2D uNoise, tx; varying vec3 vP;
      float h31(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,45.164)))*43758.5453); }
      float cl(vec2 p){ vec4 a = texture2D(uNoise, p*.11+uTime*.0006), b = texture2D(uNoise, p*.41+uTime*.0011); return a.r*.62+b.g*.3+texture2D(uNoise, p*1.7).b*.1; }
      void main(){ vec3 d = normalize(vP); float y = d.y, s = max(0., dot(d, sun));
        vec3 c = mix(bot, top, pow(smoothstep(-.04,.75,y), .62));
        #if MODE == 0
          #if TEX == 1
            vec2 uv = vec2(fract(atan(d.x,-d.z)/6.2831853+.5+rot), .5+asin(clamp(d.y,-1.,1.))/3.1415927); vec3 tc = texture2D(tx, uv).rgb; float l = dot(tc, vec3(.3,.59,.11)); c = mix(tc, c*(.35+l*1.15), mixT);
          #else
            c += sunc*(pow(s,7.)*.16+pow(s,80.)*.35);
            if (y > .005) { vec2 p = d.xz/(y+.16)*1.25; float k = cl(p), lit = cl(p+sun.xz*.17); float a = smoothstep(1.-cov*.9, 1.-cov*.9+.13, k+.28*(1.-smoothstep(0.,.5,y)))*smoothstep(.0,.09,y);
              vec3 w = mix(clo, cld, clamp((lit-k)*-2.2+.35+(k-.6)*1.1,0.,1.)); w += sunc*pow(s,12.)*.35; c = mix(c, mix(w, bot, .35*(1.-smoothstep(0.,.35,y))), a*.94); }
          #endif
          c += sunc*(smoothstep(.9988,.9994,s)*2.+pow(s,300.)*.7);
        #elif MODE == 1 || MODE == 2
          #if TEX == 1
            vec2 uv = vec2(fract(atan(d.x,-d.z)/6.2831853+.5+rot), .5+asin(clamp(d.y,-1.,1.))/3.1415927); vec3 tc = texture2D(tx, uv).rgb; c = mix(tc, c+tc*.5, mixT);
          #else
            vec3 q = d*210., f = floor(q); float r = h31(f), st = step(.9965, r)*smoothstep(.5,.1,length(fract(q)-.5)); c += vec3(.8,.9,1.)*st*(.5+1.5*fract(r*917.))*smoothstep(${mode === 2 ? '-1.,-.9' : '.02,.3'},y);
            vec2 p = d.xz/(abs(y)+.35); float n = texture2D(uNoise,p*.17).r*.65+texture2D(uNoise,p*.5).g*.35; c += clo*smoothstep(.48,.8,n)*${mode === 2 ? '.5' : '.22*smoothstep(0.,.25,y)'};
          #endif
          c += sunc*(smoothstep(.9975,.9982,s)*.9+pow(s,60.)*.16);
        #elif MODE == 3
          vec2 p = d.xz/(max(y,.02)+.1); float a = texture2D(uNoise, p*.12+uTime*.004).a, b = texture2D(uNoise, p*.19-uTime*.005).a; c += clo*pow(a*b,2.)*.55*smoothstep(.12,.8,y); float ray = texture2D(uNoise, vec2(atan(d.x,d.z)*.8, uTime*.006)).r; c += clo*smoothstep(.5,.8,ray)*.1*smoothstep(-.1,.5,y); c += sunc*pow(s,14.)*.35;
        #else
          vec3 e = d*1.7; float a = texture2D(uNoise, e.xz*.55+e.y*.2).r, b = texture2D(uNoise, e.xy*.7+e.z*.3).a; c = mix(bot, top, smoothstep(-.05,.6,y))*(.45+a*.9)*(.75+b*.4); c += sunc*pow(s,9.)*.5;
        #endif
        c = mix(fogc, c, smoothstep(-.01, ${mode === 3 || mode === 4 ? '.45' : '.16'}, y));
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  m.toneMapped = true; return m;
}
// ---------- 반사용 환경: 그 맵의 하늘을 그대로 둘러싸고 해와 땅을 넣음
const envCache = new Map(), thOf = new Map();
export const regTheme = (key, th) => thOf.set(key, th);
export function envFor(renderer, sky, ground, key) {
  if (envCache.has(key)) return envCache.get(key);
  const sc = new THREE.Scene(), th = thOf.get(key), sph = new THREE.SphereGeometry(20, 48, 24);
  const sm0 = th ? skyMat(th, skyT.get(SKYF[th.skyMode || 'day']) || null) : new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { a: { value: C3(sky[0]) }, b: { value: C3(sky[1]) } }, vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform vec3 a,b; varying vec3 p; void main(){ gl_FragColor = vec4(mix(b,a,smoothstep(0.,.7,normalize(p).y)),1.); }' });
  sm0.toneMapped = false; const so = new THREE.Mesh(sph, sm0); sc.add(so);
  const gr = new THREE.Mesh(new THREE.CircleGeometry(19, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: C3(ground).multiplyScalar(0.55) })); gr.position.y = -1.2; sc.add(gr);
  const night = th && th.night, D = th ? sunDir(th) : V3(0.5, 0.75, 0.4).normalize(), pan = (dir, w, h, i, c = '#fff6e6') => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: C3(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.copy(dir).multiplyScalar(15); m.lookAt(0, 0, 0); sc.add(m); };
  pan(D, 4, 4, night ? 5 : 11); if (!th || night) { pan(V3(-0.6, 0.5, -0.5).normalize(), 3, 7, 2.5, night ? th.glow : '#fff'); pan(V3(0.1, 0.9, -0.5).normalize(), 9, 2, 2.2); }
  const pm = new THREE.PMREMGenerator(renderer), t = pm.fromScene(sc, 0.015).texture; pm.dispose(); sc.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  envCache.set(key, t); return t;
}
// ---------- 로비에서 쓰는 뭉게구름 그림 3장 (부드러운 솜 모양)
let cloudT = null;
export function cloudTextures() {
  if (cloudT) return cloudT;
  return cloudT = [3, 17, 29].map(seed => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'), r = rng(seed);
    for (let i = 0; i < 150; i++) { const u = r(), x = 70 + u * 372, top = Math.sin(u * Math.PI), y = 186 - r() * top * 110, s = 16 + top * 34 * r() + 8, k = clamp((196 - y) / 120), a = 0.16 + 0.2 * r(); const q = g.createRadialGradient(x, y - s * 0.3, 0, x, y, s), v = Math.round(206 + 49 * k); q.addColorStop(0, `rgba(${v},${Math.min(255, v + 5)},255,${a})`); q.addColorStop(1, `rgba(${v},${v},255,0)`); g.fillStyle = q; g.fillRect(x - s, y - s, s * 2, s * 2); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.userData = { keep: true, cached: true }; return t;
  });
}
// ================================================================ 먼 산 · 도시 그림자 세 겹 (미리 햇빛을 계산해 구움, 그리기 1번)
export function farRing(th, cx, cz, rad, base, low) {
  const F = th.far || {}, P = [], C = [], I = [], D = sunDir(th), hz = C3(th.fog), r = rng(91), city = F.type === 'city', k2 = low ? 1 : 2;
  const wave = (a, s) => { let v = 0, A = 1, f = 3 + s; for (let k = 0; k < 5; k++) { v += A * (1 - Math.abs(Math.sin(a * f + s * 7.1 + k * 1.9) * 0.9 + Math.sin(a * f * 0.53 + k) * 0.1)); A *= 0.5; f = Math.round(f * 2.1) + k; } return v / 1.94; };
  (F.layers || [[120, 46, 0.38], [330, 90, 0.6], [640, 170, 0.78]]).forEach(([d, h, mix], L) => {
    const n = (city ? 150 : 110) * k2, m = city ? 2 : 7, b0 = P.length / 3, H = [], R0 = rad + d, col = C3((F.cols || ['#6d8a6a', '#7d95a3', '#93a9bd'])[L]), top = C3((F.tops || F.cols || ['#6d8a6a', '#7d95a3', '#93a9bd'])[L]);
    let bh = 0; for (let i = 0; i < n; i++) { if (city) { if (i % (2 + (i * 7 % 3)) === 0) bh = r() ** 2.2 * 0.85 + 0.15; H.push(bh); } else H.push(Math.max(0.12, (F.type === 'dome' ? Math.abs(Math.sin(i / n * 6.283 * (4 + L) + L)) ** 0.7 * 0.8 + 0.2 * wave(i / n * 6.283, L + 2) : F.type === 'mesa' ? sm(0.42, 0.56, wave(i / n * 6.283, L + 1)) * 0.8 + 0.2 * wave(i / n * 6.283, L + 4) : wave(i / n * 6.283, L + 1) ** 1.6 * 1.25))); }
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
      const a = i / n * 6.2832, t = j / m, hh = H[i % n] * h * (1 + (L === 0 ? 0.25 : 0.1) * Math.sin(i * 1.3)), rr = city ? R0 : R0 - (1 - t) * h * 1.1 + Math.sin(i * 2.1 + j * 1.7) * h * 0.06, y = base - 6 + (city ? t : Math.pow(t, 1.25)) * hh + (city || j === 0 || j === m ? 0 : Math.sin(i * 1.7 + j * 2.9) * h * 0.035);
      P.push(cx + Math.cos(a) * rr, y, cz + Math.sin(a) * rr);
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = b0 + i * (m + 1) + j, b = a + m + 1; I.push(a, a + 1, b + 1, a, b + 1, b); }
    const q = V3(), s = V3(), t = V3(), N0 = V3();
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
      const id = b0 + i * (m + 1) + j, ia = b0 + ((i + 1) % (n + 1)) * (m + 1) + j, ib = b0 + ((i + n) % (n + 1)) * (m + 1) + j, ja = j < m ? id + 1 : id, jb = j ? id - 1 : id; q.fromArray(P, ia * 3).sub(t.fromArray(P, ib * 3)); s.fromArray(P, ja * 3).sub(t.fromArray(P, jb * 3)); N0.crossVectors(s, q).normalize(); if (N0.x * (P[id * 3] - cx) + N0.z * (P[id * 3 + 2] - cz) > 0 && !city) N0.negate();
      const li = city ? 0.5 + 0.3 * ((i * 13 % 5) / 5) : 0.42 + 0.75 * Math.max(0, N0.dot(D)), v = j / m, c = col.clone().lerp(top, sm(0.45, 0.85, v + Math.sin(i * 3.3) * 0.12)).multiplyScalar(li * (th.night ? 0.7 : 1.05)).lerp(hz, Math.min(1, mix + (1 - v) * 0.45)); C.push(c.r, c.g, c.b);
    }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide })); m.matrixAutoUpdate = false; m.renderOrder = -0.5; return m;
}
// ================================================================ 해 (그림자는 카메라 앞쪽만 따라다님)
export function makeSun(th, quality) {
  const d = sunDir(th), sun = new THREE.DirectionalLight(th.sunCol || (th.night ? '#b8c8ff' : '#ffedcf'), th.sunK ?? (th.night ? 1.6 : 3.3)); sun.position.copy(d).multiplyScalar(140); sun.userData.dir = d;
  if (quality !== 'low') { sun.castShadow = true; const R = quality === 'mid' ? 34 : 48; sun.shadow.mapSize.setScalar(quality === 'mid' ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 20, far: 280 }); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.06; sun.shadow.radius = quality === 'mid' ? 2 : 3; sun.userData.texel = 2 * R / sun.shadow.mapSize.x; }
  return sun;
}
const _r = V3(), _u = V3(), _p = V3();
export function followSun(sun, x, y, z) {
  if (!sun || !sun.castShadow) return;
  const k = sun.userData.texel, _d = sun.userData.dir; _r.set(0, 1, 0).cross(_d).normalize(); _u.copy(_d).cross(_r); _p.set(x, y, z);
  const a = Math.round(_p.dot(_r) / k) * k, b = Math.round(_p.dot(_u) / k) * k, c = _p.dot(_d); _p.set(0, 0, 0).addScaledVector(_r, a).addScaledVector(_u, b).addScaledVector(_d, c);   // 그림자 떨림 방지
  sun.target.position.copy(_p); sun.position.copy(_p).addScaledVector(_d, 140); sun.target.updateMatrixWorld(); sun.updateMatrixWorld();
}
// ================================================================ 길 위에 얹는 그림: 출발선 · 출발 칸 · 부스터 판
export const decalMat = () => once('decal', () => patch(new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, transparent: true }), 'decal', { vp: 'varying vec2 vWq;', v: 'vWq = position.xz;', fp: 'varying vec2 vWq;', f: 'float wn = texture2D(uNoise, vWq/5.).g*.6+texture2D(uNoise, vWq/1.3).b*.55; diffuseColor.a *= smoothstep(.26,.5,wn)*.94;' }));
// aPd = (옆 -1~1, 앞으로 m, 길이)
export const padMat = () => once('pad', () => patch(new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), 'pad', { vp: 'attribute vec3 aPd; varying vec3 vPd;', v: 'vPd = aPd;', fp: 'varying vec3 vPd;',
  f: `float ax = abs(vPd.x), q = vPd.y+ax*.95; vec2 w2 = vec2(fwidth(ax), max(fwidth(q),.01)); float fr = smoothstep(.9-w2.x,.9+w2.x,ax)+smoothstep(.16+w2.y,.16-w2.y,min(vPd.y,vPd.z-vPd.y)); fr = clamp(fr,0.,1.);
    float c = abs(fract(q/1.25-uTime*1.1)-.5), ch = smoothstep(.2+w2.y*.8,.2-w2.y*.8,c)*(1.-fr)*step(ax,.9); vec3 g = diffuseColor.rgb; float run = .6+.4*sin(vPd.y*1.6-uTime*7.);
    diffuseColor.rgb = mix(mix(vec3(.035,.04,.055), g*.5, ch), vec3(.32,.34,.38), fr); bkEm = g*ch*(.55+.75*run)+g*fr*.12; bkGloss = .5;`, gloss: 'bkGloss', pw: '50.' }));
// 구름 바다 (떠 있는 맵)
export const cloudSea = (th, low) => { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { uNoise: { value: noiseTex() }, uTime: U.uTime, a: { value: C3('#ffffff') }, b: { value: C3('#8fabc9') }, h: { value: C3(th.fog) }, sun: { value: sunDir(th) } },
  vertexShader: 'varying vec3 w; void main(){ vec4 p = modelMatrix*vec4(position,1.); w = p.xyz; gl_Position = projectionMatrix*viewMatrix*p; }',
  fragmentShader: `uniform sampler2D uNoise; uniform float uTime; uniform vec3 a,b,h,sun; varying vec3 w; float f(vec2 p){ return texture2D(uNoise,p/620.+uTime*.0009).r*.6+texture2D(uNoise,p/210.-uTime*.0013).g*.3${low ? '' : '+texture2D(uNoise,p/71.).g*.14'}; }
    void main(){ float k = f(w.xz), l = f(w.xz+sun.xz*26.), d = distance(w.xz,cameraPosition.xz); float li = clamp(.55+(k-l)*3.4,0.,1.); vec3 c = mix(b,a,li*.75+smoothstep(.4,.65,k)*.3); gl_FragColor = vec4(mix(c,h,smoothstep(250.,1500.,d)), smoothstep(.2,.42,k+smoothstep(300.,900.,d)*.3)); 
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` }); m.toneMapped = true; return m; };
// 행성 (우주 맵)
export const planetMat = th => new THREE.ShaderMaterial({ fog: false, uniforms: { uNoise: { value: noiseTex() }, sun: { value: sunDir(th) }, a: { value: C3('#b8705c') }, b: { value: C3('#5a3c6c') }, c: { value: C3('#8fb8ff') } },
  vertexShader: 'varying vec3 n, e, o; void main(){ o = normal; n = normalize(mat3(modelMatrix)*normal); vec4 p = modelMatrix*vec4(position,1.); e = normalize(cameraPosition-p.xyz); gl_Position = projectionMatrix*viewMatrix*p; }',
  fragmentShader: `uniform sampler2D uNoise; uniform vec3 sun,a,b,c; varying vec3 n,e,o; void main(){ vec2 u = vec2(atan(o.x,o.z)*.32, o.y*1.1); float q = texture2D(uNoise,u*vec2(.5,1.6)).r, r = texture2D(uNoise,u*vec2(1.4,3.1)+q*.2).g; vec3 k = mix(a,b,smoothstep(.35,.65,q*.6+r*.4+sin(o.y*16.+q*6.)*.12)); float l = smoothstep(-.12,.7,dot(n,sun)); float f = pow(1.-max(0.,dot(n,e)),2.6); gl_FragColor = vec4(k*l*1.15+c*f*(.12+l*.9), 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` });
