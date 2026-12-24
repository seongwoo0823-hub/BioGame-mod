/* MISFOLD — 격자 맵, 벽·바닥·소품 만들기, 재질, 문, 길찾기 */
import * as T from '../../vendor/three-r187/three.module.js';
const V = (x, y, z) => new T.Vector3(x, y, z);
export function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ── 손으로 그린 듯한 재질: 색 + 높이를 함께 그리고 높이에서 법선을 뽑음 ── */
const THEME = {
  med: { w: '#6d726e', w2: '#4d524f', f: '#4a4c4a', c: '#333634', ac: '#b86a1e', st: 'BSL-4', li: 0xcfe4e6, fog: 0x0a0d0e, amb: 0x5d7a86 },
  bio: { w: '#5a6353', w2: '#3c4438', f: '#3f443a', c: '#2b2f28', ac: '#7f9a2a', st: 'CULTURE', li: 0xb8e08a, fog: 0x080c07, amb: 0x5d7a4a },
  ice: { w: '#7d8b94', w2: '#5a6872', f: '#5d686f', c: '#3c464c', ac: '#3d7fa8', st: 'CRYO', li: 0x9ad4ff, fog: 0x0b1117, amb: 0x5a86b0 },
  srv: { w: '#43464c', w2: '#2b2d32', f: '#33353a', c: '#212327', ac: '#a02620', st: 'CORE', li: 0xff8a6a, fog: 0x0b0707, amb: 0x7a4a4a },
  flesh: { w: '#5a2f2a', w2: '#3a1a18', f: '#4a2723', c: '#33191a', ac: '#8a2018', st: '', li: 0xff9a70, fog: 0x0c0505, amb: 0x7a3a34 }
};
export { THEME };
function canv(n) { const c = document.createElement('canvas'); c.width = c.height = n; return c; }
function normalOf(h, k, n) {
  const d = h.getContext('2d').getImageData(0, 0, n, n).data, o = canv(n), g = o.getContext('2d'), im = g.createImageData(n, n), D = im.data, H = new Float32Array(n * n); for (let i = 0; i < n * n; i++) H[i] = d[i * 4] / 255;
  for (let y = 0; y < n; y++) { const y0 = ((y - 1 + n) % n) * n, y1 = ((y + 1) % n) * n, yy = y * n; for (let x = 0; x < n; x++) { const x0 = (x - 1 + n) % n, x1 = (x + 1) % n; let a = (H[yy + x0] - H[yy + x1]) * k, b = (H[y1 + x] - H[y0 + x]) * k; const l = 1 / Math.sqrt(a * a + b * b + 1), i = (yy + x) * 4; D[i] = (a * l * 0.5 + 0.5) * 255; D[i + 1] = (b * l * 0.5 + 0.5) * 255; D[i + 2] = (l * 0.5 + 0.5) * 255; D[i + 3] = 255; } }
  g.putImageData(im, 0, 0); return o;
}
function noiseLayer(n, R, cells, a) { const s = canv(cells), g = s.getContext('2d'), im = g.createImageData(cells, cells); for (let i = 0; i < cells * cells; i++) { const v = R() * 255; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = a * 255; } g.putImageData(im, 0, 0); return s; }
function mkTex(c, n, srgb) { const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = T.SRGBColorSpace; return t; }
function surf(kind, th, seed, n) {
  const R = rng(seed), C = canv(n), H = canv(n), c = C.getContext('2d'), h = H.getContext('2d'), M = THEME[th], u = n / 1024; c.scale(u, u); h.scale(u, u); const flesh = th === 'flesh';
  const hx = (v) => `rgb(${v},${v},${v})`; h.fillStyle = hx(128); h.fillRect(0, 0, 1024, 1024);
  const plate = (x, y, w, hh, col, lv, bev = 7) => { c.fillStyle = col; c.fillRect(x, y, w, hh); h.fillStyle = hx(lv - 34); h.fillRect(x, y, w, hh); for (let i = 0; i < bev; i++) { h.fillStyle = hx(lv - 34 + 34 * (i + 1) / bev | 0); h.fillRect(x + i, y + i, w - i * 2, hh - i * 2); } c.strokeStyle = 'rgba(0,0,0,.75)'; c.lineWidth = 4; c.strokeRect(x, y, w, hh); c.strokeStyle = 'rgba(255,255,255,.10)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 5, y + hh - 5); c.lineTo(x + 5, y + 5); c.lineTo(x + w - 5, y + 5); c.stroke(); };
  const bolt = (x, y, r = 6) => { c.fillStyle = 'rgba(0,0,0,.55)'; c.beginPath(); c.arc(x + 1, y + 2, r + 2, 0, 7); c.fill(); c.fillStyle = 'rgba(190,190,185,.45)'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); h.fillStyle = hx(200); h.beginPath(); h.arc(x, y, r, 0, 7); h.fill(); };
  if (kind === 'wall') {
    c.fillStyle = M.w2; c.fillRect(0, 0, 1024, 1024);
    if (flesh) { /* 아래에서 살을 덮음 */ }
    // 위 띠, 가운데 큰 판, 아래 걸레받이
    plate(0, 0, 1024, 130, M.w2, 120); plate(0, 150, 340, 520, M.w, 170, 10); plate(348, 150, 328, 520, M.w, 160, 10); plate(684, 150, 340, 520, M.w, 170, 10); plate(0, 690, 1024, 150, M.w2, 130); plate(0, 856, 1024, 168, '#26282a', 105);
    for (const x of [22, 318, 370, 654, 706, 1002]) for (const y of [174, 420, 646]) bolt(x, y);
    // 환기 틈
    for (let i = 0; i < 7; i++) { c.fillStyle = '#0a0b0c'; c.fillRect(400, 470 + i * 22, 224, 11); h.fillStyle = hx(20); h.fillRect(400, 470 + i * 22, 224, 11); }
    // 관
    for (const [y, r, k] of [[60, 20, 1], [104, 12, 0]]) { const g = c.createLinearGradient(0, y - r, 0, y + r); g.addColorStop(0, '#8a8d8a'); g.addColorStop(0.3, '#a9aaa4'); g.addColorStop(1, '#1b1c1c'); c.fillStyle = k ? g : '#3a2a20'; c.fillRect(0, y - r, 1024, r * 2); const q = h.createLinearGradient(0, y - r, 0, y + r); q.addColorStop(0, hx(70)); q.addColorStop(0.5, hx(255)); q.addColorStop(1, hx(70)); h.fillStyle = q; h.fillRect(0, y - r, 1024, r * 2); for (let x = 100; x < 1024; x += 256) { c.fillStyle = 'rgba(20,20,20,.8)'; c.fillRect(x, y - r - 5, 26, r * 2 + 10); h.fillStyle = hx(235); h.fillRect(x, y - r - 5, 26, r * 2 + 10); } }
    // 위험 줄무늬와 글자
    c.save(); c.beginPath(); c.rect(0, 716, 1024, 40); c.clip(); c.fillStyle = M.ac; c.globalAlpha = 0.8; c.fillRect(0, 716, 1024, 40); c.fillStyle = '#121212'; for (let x = -60; x < 1100; x += 80) { c.beginPath(); c.moveTo(x, 756); c.lineTo(x + 40, 756); c.lineTo(x + 80, 716); c.lineTo(x + 40, 716); c.fill(); } c.restore();
    c.fillStyle = 'rgba(225,220,205,.55)'; c.font = '900 78px Arial'; c.fillText(M.st, 30, 280); c.font = '700 26px Arial'; c.fillText('SECTOR 04 · CONTAINMENT', 36, 318); c.font = '900 120px Arial'; c.fillStyle = 'rgba(225,220,205,.20)'; c.fillText('04', 800, 300);
  } else if (kind === 'floor') {
    c.fillStyle = '#17181a'; c.fillRect(0, 0, 1024, 1024); h.fillStyle = hx(40); h.fillRect(0, 0, 1024, 1024);
    for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { const X = x * 512 + 6, Y = y * 512 + 6; if ((x + y) % 2) { c.fillStyle = '#0b0c0d'; c.fillRect(X, Y, 500, 500); for (let i = 0; i < 16; i++) { const g = c.createLinearGradient(0, Y + i * 31, 0, Y + i * 31 + 18); g.addColorStop(0, '#6a6c6a'); g.addColorStop(1, '#2a2b2b'); c.fillStyle = g; c.fillRect(X + 8, Y + 6 + i * 31, 484, 17); h.fillStyle = hx(180); h.fillRect(X + 8, Y + 6 + i * 31, 484, 17); } for (const q of [8, 244, 474]) { c.fillStyle = '#4b4d4c'; c.fillRect(X + q, Y + 4, 18, 492); h.fillStyle = hx(215); h.fillRect(X + q, Y + 4, 18, 492); } } else { plate(X, Y, 500, 500, M.f, 165, 9); for (const a of [30, 470]) for (const b of [30, 470]) bolt(X + a, Y + b, 8); c.fillStyle = 'rgba(255,255,255,.055)'; for (let j = 0; j < 12; j++) for (let i = 0; i < 12; i++) { const px = X + 62 + i * 33, py = Y + 62 + j * 33; c.save(); c.translate(px, py); c.rotate((i + j) % 2 ? 0.78 : -0.78); c.fillRect(-10, -3, 20, 6); c.restore(); h.save(); h.translate(px, py); h.rotate((i + j) % 2 ? 0.78 : -0.78); h.fillStyle = hx(205); h.fillRect(-10, -3, 20, 6); h.restore(); } } }
  } else {
    plate(0, 0, 1024, 1024, M.c, 110, 4); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) plate(i * 512 + 24, j * 512 + 24, 464, 464, M.c, 150, 8); for (const [y, r] of [[250, 34], [330, 18], [760, 26]]) { const g = c.createLinearGradient(0, y - r, 0, y + r); g.addColorStop(0, '#5b5d5b'); g.addColorStop(1, '#0e0f0f'); c.fillStyle = g; c.fillRect(0, y - r, 1024, r * 2); const q = h.createLinearGradient(0, y - r, 0, y + r); q.addColorStop(0, hx(60)); q.addColorStop(0.5, hx(250)); q.addColorStop(1, hx(60)); h.fillStyle = q; h.fillRect(0, y - r, 1024, r * 2); }
  }
  if (flesh) {   // 살덩이가 벽을 덮음
    const bl = (x, y, r) => { for (const ox of [-1024, 0, 1024]) for (const oy of [-1024, 0, 1024]) { const X = x + ox, Y = y + oy; if (X < -r || Y < -r || X > 1024 + r || Y > 1024 + r) continue; const g = c.createRadialGradient(X - r * 0.25, Y - r * 0.3, r * 0.05, X, Y, r); g.addColorStop(0, '#a8584a'); g.addColorStop(0.5, '#6c2a26'); g.addColorStop(0.9, '#35100f'); g.addColorStop(1, 'rgba(30,8,8,0)'); c.fillStyle = g; c.beginPath(); c.arc(X, Y, r, 0, 7); c.fill(); const q = h.createRadialGradient(X, Y, 0, X, Y, r); q.addColorStop(0, hx(245)); q.addColorStop(0.75, hx(120)); q.addColorStop(1, 'rgba(60,60,60,0)'); h.fillStyle = q; h.beginPath(); h.arc(X, Y, r, 0, 7); h.fill(); } };
    for (let i = 0; i < 210; i++) bl(R() * 1024, R() * 1024, 26 + R() * R() * 130); c.lineCap = h.lineCap = 'round';
    for (let i = 0; i < 26; i++) { let x = R() * 1024, y = R() * 1024, a = R() * 6.3; for (let k = 0; k < 24; k++) { const nx = x + Math.cos(a) * 20, ny = y + Math.sin(a) * 20, w = 13 * (1 - k / 25) + 2; c.strokeStyle = '#2a070a'; c.lineWidth = w + 4; c.beginPath(); c.moveTo(x, y); c.lineTo(nx, ny); c.stroke(); c.strokeStyle = '#8a2f34'; c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(nx, ny); c.stroke(); h.strokeStyle = hx(250); h.lineWidth = w; h.beginPath(); h.moveTo(x, y); h.lineTo(nx, ny); h.stroke(); x = nx; y = ny; a += (R() - 0.5) * 0.9; } }
  }
  // 때, 긁힘, 흘러내린 녹과 핏자국
  c.globalCompositeOperation = 'multiply'; c.imageSmoothingEnabled = true; for (const [k, a] of [[8, 0.55], [32, 0.4], [128, 0.32]]) c.drawImage(noiseLayer(n, R, k, a), 0, 0, 1024, 1024); c.globalCompositeOperation = 'source-over';
  if (kind === 'wall') { for (let i = 0; i < 46; i++) { const x = R() * 1024, y = [140, 670, 690, 840][i % 4] + R() * 20, l = 40 + R() * 230, g = c.createLinearGradient(0, y, 0, y + l); g.addColorStop(0, i % 5 ? 'rgba(58,34,18,.6)' : 'rgba(70,8,6,.75)'); g.addColorStop(1, 'rgba(30,14,8,0)'); c.fillStyle = g; c.fillRect(x, y, 3 + R() * 12, l); } const g = c.createLinearGradient(0, 720, 0, 1024); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.55)'); c.fillStyle = g; c.fillRect(0, 720, 1024, 304); }
  for (let i = 0; i < 120; i++) { const x = R() * 1024, y = R() * 1024, a = R() * 6.3, l = 10 + R() * 70; c.strokeStyle = i % 2 ? 'rgba(210,205,195,.16)' : 'rgba(0,0,0,.35)'; c.lineWidth = 1 + R() * 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
  if (th === 'ice') { for (let i = 0; i < 90; i++) { const x = R() * 1024, y = kind === 'wall' ? (i % 2 ? R() * 160 : 1024 - R() * 260) : R() * 1024, r = 30 + R() * 120, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(215,238,252,.55)'); g.addColorStop(1, 'rgba(200,230,250,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); } }
  // 번들거림: 어두운 곳(물기)은 매끈하게
  const RO = canv(n / 2), r = RO.getContext('2d'); r.fillStyle = '#b4b4b4'; r.fillRect(0, 0, n, n); for (let i = 0; i < 34; i++) { const x = R() * n / 2, y = R() * n / 2, q = (20 + R() * 90) * u, g = r.createRadialGradient(x, y, 0, x, y, q); g.addColorStop(0, flesh ? '#303030' : '#3c3c3c'); g.addColorStop(1, 'rgba(120,120,120,0)'); r.fillStyle = g; r.fillRect(x - q, y - q, q * 2, q * 2); }
  return new T.MeshStandardMaterial({ map: mkTex(C, n, 1), normalMap: mkTex(normalOf(H, flesh ? 5 : 3.4, n), n), roughnessMap: mkTex(RO, n), roughness: flesh ? 0.75 : 1, metalness: flesh ? 0 : 0.25, normalScale: new T.Vector2(1, 1) });
}
/* ── 합치기 도구: 여러 상자·원통을 꼭짓점 색 하나로 ── */
export class Bag {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  add(geo, m, col, k = 1) { const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv, b = this.p.length / 3, nm = new T.Matrix3().getNormalMatrix(m), v = V(), c = new T.Color(col); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z); this.u.push(U ? U.getX(i) * k : 0, U ? U.getY(i) * k : 0); this.c.push(c.r, c.g, c.b); } if (geo.index) for (const q of geo.index.array) this.i.push(q + b); else for (let i = 0; i < P.count; i++) this.i.push(b + i); return this; }
  box(x, y, z, w, h, d, col, ry = 0, rx = 0, rz = 0) { return this.add(BOX, new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), V(w, h, d)), col, 0.5); }
  cyl(x, y, z, r, h, col, r2 = r, rx = 0, rz = 0, seg = 14) { return this.add(new T.CylinderGeometry(r2, r, h, seg), new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, 0, rz)), V(1, 1, 1)), col, 0.5); }
  ball(x, y, z, r, col, sy = 1, seg = 12) { return this.add(new T.SphereGeometry(r, seg, seg * 0.7 | 0), new T.Matrix4().makeTranslation(x, y, z).scale(V(1, sy, 1)), col, 0.5); }
  tube(pts, r, col, seg = 20) { return this.add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((q) => V(...q))), seg, r, 8), new T.Matrix4(), col, 0.5); }
  quad(a, b, c, d, n, uv) { const o = this.p.length / 3; for (const q of [a, b, c, d]) { this.p.push(...q); this.n.push(...n); this.c.push(1, 1, 1); } this.u.push(...uv); this.i.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  geo() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); return g; }
  get empty() { return !this.i.length; }
}
const BOX = new T.BoxGeometry(1, 1, 1);

/* ── 소품 모양 ── 원점은 바닥 가운데. e = 스스로 빛나는 부분 */
export const PROP = {
  crate(b, e) { b.box(0, 0.42, 0, 0.92, 0.84, 0.92, 0x5a5648); for (const s of [-1, 1]) { b.box(s * 0.44, 0.42, 0, 0.08, 0.9, 0.98, 0x2f302c); b.box(0, 0.42 + s * 0.4, 0, 0.98, 0.08, 0.98, 0x2f302c); } b.box(0, 0.5, 0.47, 0.3, 0.16, 0.03, 0x8a5a1c); e.box(0, 0.68, 0.475, 0.22, 0.03, 0.02, 0x59d8ff); },
  locker(b, e) { b.box(0, 0.95, 0, 0.92, 1.9, 0.5, 0x4c5456); for (const s of [-1, 1]) { b.box(s * 0.22, 0.95, 0.26, 0.42, 1.8, 0.03, 0x606a6c); for (let i = 0; i < 4; i++) b.box(s * 0.22, 1.5 + i * 0.07, 0.28, 0.28, 0.025, 0.02, 0x1a1c1d); b.box(s * 0.06, 0.95, 0.29, 0.03, 0.2, 0.04, 0x9a9c98); } },
  bench(b, e, R) { b.box(0, 0.86, 0, 1.9, 0.08, 0.86, 0x8b9092); b.box(0, 0.42, -0.1, 1.8, 0.8, 0.6, 0x3e4446); for (let i = 0; i < 3; i++) b.box(-0.6 + i * 0.6, 0.55, 0.22, 0.52, 0.42, 0.03, 0x565e60); b.box(-0.55, 1.12, -0.2, 0.5, 0.42, 0.1, 0x1c1e20); e.box(-0.55, 1.12, -0.145, 0.44, 0.34, 0.01, 0x2a8a9a); for (let i = 0; i < 6; i++) b.cyl(0.05 + i * 0.13, 0.98, 0.1 + (R() - 0.5) * 0.4, 0.035, 0.16, [0x9ab0a8, 0x6a8a5a, 0x8a2a22][i % 3], 0.02); b.box(0.62, 1.05, -0.2, 0.34, 0.3, 0.34, 0x9a9688); },
  bed(b) { b.box(0, 0.62, 0, 0.8, 0.1, 1.95, 0x8a8f90); b.box(0, 0.74, 0, 0.74, 0.16, 1.85, 0x6e716a); b.box(0, 0.86, -0.72, 0.5, 0.1, 0.34, 0x9a988a); for (const x of [-1, 1]) for (const z of [-1, 1]) b.cyl(x * 0.34, 0.3, z * 0.85, 0.03, 0.6, 0x55585a); b.box(0.05, 0.84, 0.3, 0.6, 0.04, 0.9, 0x5a1512, 0.1); b.box(0.42, 0.95, 0, 0.03, 0.34, 1.5, 0x777a7a); },
  tank(b, e, R) { b.cyl(0, 0.18, 0, 0.56, 0.36, 0x3a3f42, 0.52, 0, 0, 20); b.cyl(0, 2.35, 0, 0.5, 0.4, 0x3a3f42, 0.56, 0, 0, 20); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.78; b.cyl(Math.cos(a) * 0.5, 1.28, Math.sin(a) * 0.5, 0.035, 1.9, 0x5c6266); } b.ball(0, 1.75, 0, 0.13, 0x7a5a4a); b.ball(0, 1.35, 0.02, 0.17, 0x7a5a4a, 1.6); b.tube([[0.12, 1.5, 0], [0.22, 1.25, 0.1], [0.12, 1.05, 0.18]], 0.045, 0x7a5a4a); b.tube([[-0.12, 1.5, 0], [-0.22, 1.25, 0.1], [-0.1, 1.05, 0.18]], 0.045, 0x7a5a4a); b.tube([[0.07, 1.1, 0], [0.1, 0.8, 0.12], [0.06, 0.55, 0]], 0.06, 0x7a5a4a); b.tube([[-0.07, 1.1, 0], [-0.1, 0.85, 0.16], [-0.06, 0.6, 0]], 0.06, 0x7a5a4a); b.tube([[0, 1.85, 0], [0.1, 2.05, 0], [0, 2.2, 0]], 0.02, 0x22282a); },
  server(b, e, R) { b.box(0, 1.1, 0, 0.94, 2.2, 0.8, 0x1b1d20); b.box(0, 1.1, 0.41, 0.84, 2.08, 0.03, 0x26292d); for (let i = 0; i < 13; i++) { b.box(0, 0.2 + i * 0.15, 0.43, 0.78, 0.11, 0.02, 0x32363b); for (let k = 0; k < 6; k++) if (R() < 0.6) e.box(-0.3 + k * 0.07 + (R() < 0.3 ? 0.3 : 0), 0.2 + i * 0.15, 0.445, 0.03, 0.02, 0.01, [0xff3a20, 0xff8a20, 0x38e07a][R() * 3 | 0]); } },
  barrel(b, e) { b.cyl(0, 0.5, 0, 0.32, 1.0, 0x8a3a1a, 0.32, 0, 0, 18); for (const y of [0.04, 0.34, 0.66, 0.96]) b.cyl(0, y, 0, 0.345, 0.05, 0x4a1c0c, 0.345, 0, 0, 18); b.box(0, 0.5, 0.32, 0.26, 0.26, 0.02, 0xd8a42a); e.cyl(0, 1.0, 0, 0.09, 0.03, 0xff7a20); },
  canister(b, e) { b.cyl(0, 0.3, 0, 0.17, 0.6, 0x6a7478, 0.17, 0, 0, 14); b.cyl(0, 0.64, 0, 0.17, 0.1, 0x3a4044, 0.08); e.cyl(0, 0.34, 0, 0.176, 0.09, 0x6adfff); },
  gurney(b) { PROP.bed(b); },
  pipes(b) { for (let i = 0; i < 4; i++) b.cyl(-0.36 + i * 0.24, 1.6, 0, 0.08 + (i % 2) * 0.03, 3.2, [0x5a5d5a, 0x5a3a22, 0x3f4a50, 0x64645a][i]); for (const y of [0.6, 1.7, 2.7]) b.box(0, y, 0, 1.0, 0.1, 0.3, 0x2c2e2e); b.cyl(0.12, 1.25, 0.2, 0.16, 0.05, 0x9a2a1a, 0.16, 1.57); },
  console(b, e) { b.box(0, 0.45, 0, 1.6, 0.9, 0.6, 0x2c3034); b.box(0, 0.95, 0.12, 1.6, 0.08, 0.5, 0x484e52, 0, 0.35); for (let i = 0; i < 9; i++) e.box(-0.65 + i * 0.16, 1.0, 0.14 + (i % 3) * 0.08, 0.07, 0.02, 0.05, [0xff5a2a, 0x3ad0ff, 0xffc03a][i % 3], 0, 0.35); b.box(0, 1.45, -0.2, 1.5, 0.7, 0.07, 0x17191b); e.box(0, 1.45, -0.16, 1.4, 0.6, 0.01, 0x1c6a78); },
  growth(b, e, R) { for (let i = 0; i < 15; i++) { const a = R() * 6.3, r = R() * 0.55, q = 0.13 + R() * 0.24; b.ball(Math.cos(a) * r, q * 0.55, Math.sin(a) * r, q, [0x5a1e1a, 0x7a3428, 0x3e1412][i % 3], 0.9, 8); } for (let i = 0; i < 4; i++) { const a = R() * 6.3; b.tube([[Math.cos(a) * 0.3, 0.1, Math.sin(a) * 0.3], [Math.cos(a) * 0.55, 0.5 + R() * 0.4, Math.sin(a) * 0.55], [Math.cos(a + 0.6) * 0.8, 0.02, Math.sin(a + 0.6) * 0.8]], 0.05, 0x4a1614, 10); } for (let i = 0; i < 4; i++) { const a = R() * 6.3, r = R() * 0.4; e.ball(Math.cos(a) * r, 0.32 + R() * 0.12, Math.sin(a) * r, 0.05, 0xff6a2a, 1, 6); } },
  body(b, e, R) { b.ball(0, 0.13, -0.62, 0.13, 0x8a6a5a); b.ball(0, 0.15, -0.2, 0.22, 0x9a9c92, 0.75); b.ball(0.02, 0.14, 0.12, 0.2, 0x8f9188, 0.75); b.tube([[0.2, 0.15, -0.35], [0.45, 0.1, -0.15], [0.5, 0.06, 0.15]], 0.06, 0x9a9c92, 10); b.tube([[-0.2, 0.15, -0.35], [-0.5, 0.1, -0.5], [-0.6, 0.06, -0.85]], 0.06, 0x9a9c92, 10); b.tube([[0.1, 0.13, 0.25], [0.2, 0.16, 0.62], [0.12, 0.08, 1.0]], 0.085, 0x34383c, 10); b.tube([[-0.1, 0.13, 0.25], [-0.28, 0.12, 0.55], [-0.5, 0.08, 0.75]], 0.085, 0x34383c, 10); },
  genset(b, e) { b.box(0, 0.6, 0, 1.8, 1.2, 1.0, 0x4a4438); b.box(0, 1.25, 0, 1.6, 0.12, 0.8, 0x2a2a28); b.cyl(-0.5, 1.5, 0, 0.14, 0.5, 0x3a3a36); for (let i = 0; i < 6; i++) b.box(0.2 + i * 0.11, 0.7, 0.51, 0.05, 0.6, 0.02, 0x151515); e.box(-0.55, 0.8, 0.51, 0.3, 0.16, 0.02, 0xffa03a); }
};
/* 화면·계기판: 글줄 무늬가 천천히 흐름 */
const scrT = { value: 0 }, SCR = (q) => { q.uniforms.st = scrT; q.vertexShader = q.vertexShader.replace('void main() {', 'varying vec3 sw; void main() { sw = (modelMatrix * vec4(position, 1.)).xyz;'); q.fragmentShader = q.fragmentShader.replace('void main() {', 'varying vec3 sw; uniform float st; float sh(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } void main() {').replace('#include <color_fragment>', '#include <color_fragment>\n float ay = sw.y * 24. + floor(st * 1.5) * .0, ry = floor(ay), ax = sw.x + sw.z; float ln = sh(vec2(ry, floor(st * .4 + sh(vec2(ry, 1.))))); float on = step(fract(ax * .9 + ln), .25 + .6 * ln) * step(.35, fract(ax * 14. + ln * 7.)) * step(.42, fract(ay)); diffuseColor.rgb *= .30 + .85 * on;'); };
const TALL = { locker: 1, tank: 1, server: 1, pipes: 1, genset: 1 };
export const SOLID = { crate: [1, 1], locker: [1, 1], bench: [2, 1], bed: [1, 2], tank: [1, 1], server: [1, 1], barrel: [1, 1], pipes: [1, 1], console: [2, 1], genset: [2, 1], growth: 0, body: 0, canister: 0, gurney: [1, 2] };

/* ── 맵 ── */
export class World {
  constructor(def, scene, opt) {
    this.def = def; this.W = def.W; this.H = def.H; this.g = new Uint8Array(this.W * this.H); this.rm = new Int16Array(this.W * this.H).fill(-1); this.blk = new Uint8Array(this.W * this.H); this.dist = new Int16Array(this.W * this.H); this.root = new T.Group(); scene.add(this.root); this.scene = scene; this.R = rng(def.seed || 7); this.doors = []; this.lights = []; this.mats = {}; this.opt = opt; this.fans = [];
    def.rooms.forEach((r, i) => { r.i = i; r.H = r.H || 3.3; r.th = r.th || def.th; for (let z = r.z; z < r.z + r.h; z++) for (let x = r.x; x < r.x + r.w; x++) { const k = this.k(x, z); this.g[k] = 1; this.rm[k] = i; } });
    for (const d of def.doors) { const w = d.w || 2; for (let i = 0; i < w; i++) { const k = d.d === 'x' ? this.k(d.x, d.z + i) : this.k(d.x + i, d.z); this.g[k] = 2; } }
  }
  k(x, z) { return z * this.W + x; }
  free(x, z) { x = Math.floor(x); z = Math.floor(z); if (x < 0 || z < 0 || x >= this.W || z >= this.H) return false; const k = z * this.W + x; return this.g[k] > 0 && !this.blk[k]; }
  room(x, z) { const k = Math.floor(z) * this.W + Math.floor(x); const r = this.rm[k]; return r >= 0 ? this.def.rooms[r] : null; }
  ceil(x, z) { const r = this.room(x, z); return r ? r.H : 2.5; }
  mat(kind, th) { const k = kind + th; return this.mats[k] || (this.mats[k] = surf(kind, th, (this.def.seed || 1) * 31 + kind.length * 7, this.opt.low ? 512 : 1024)); }
  build() {
    const { W, H } = this, B = {}, bag = (r, k) => { const q = r + '|' + k; return B[q] || (B[q] = new Bag()); };
    const solid = (x, z) => x < 0 || z < 0 || x >= W || z >= H || !this.g[this.k(x, z)];
    const hAt = (x, z) => { const i = this.rm[this.k(x, z)]; return i < 0 ? 2.5 : this.def.rooms[i].H; }; const own = (x, z) => { let i = this.rm[this.k(x, z)]; if (i < 0) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (x + a >= 0 && z + b >= 0 && x + a < W && z + b < H && this.rm[this.k(x + a, z + b)] >= 0) { i = this.rm[this.k(x + a, z + b)]; break; } } return i; };
    // 바닥·천장
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) if (!solid(x, z)) {
      const i = own(x, z), th = this.def.rooms[i].th, h = hAt(x, z), s = 0.25, u0 = x * s, v0 = z * s;
      bag(i, 'floor' + '|' + th).quad([x, 0, z + 1], [x + 1, 0, z + 1], [x + 1, 0, z], [x, 0, z], [0, 1, 0], [u0, -v0 - s, u0 + s, -v0 - s, u0 + s, -v0, u0, -v0]);
      bag(i, 'ceil' + '|' + th).quad([x, h, z], [x + 1, h, z], [x + 1, h, z + 1], [x, h, z + 1], [0, -1, 0], [u0, v0, u0 + s, v0, u0 + s, v0 + s, u0, v0 + s]);
      // 벽: 막힌 이웃 쪽(천장 높이가 다르면 위쪽 이음 벽)
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + a, nz = z + b; let y0 = 0; if (!solid(nx, nz)) { const h2 = hAt(nx, nz); if (h2 >= h - 0.01) continue; y0 = h2; } const w = bag(i, 'wall' + '|' + th), t = (a ? z : x) * 0.25, k = 1 / 3.3, v1 = h * k; const N = [-a, 0, -b]; let P; if (a === 1) P = [[nx, y0, z], [nx, y0, z + 1]]; else if (a === -1) P = [[x, y0, z + 1], [x, y0, z]]; else if (b === 1) P = [[x + 1, y0, nz], [x, y0, nz]]; else P = [[x, y0, z], [x + 1, y0, z]]; const f = a === 1 || b === -1 ? 0 : 1, uA = f ? -(t + 0.25) : t, uB = f ? -t : t + 0.25; w.quad(P[0], P[1], [P[1][0], h, P[1][2]], [P[0][0], h, P[0][2]], N, [uA, y0 * k, uB, y0 * k, uB, v1, uA, v1]); }
    }
    this.groups = this.def.rooms.map(() => { const g = new T.Group(); this.root.add(g); return g; });
    for (const q in B) { const [i, k, th] = q.split('|'), m = new T.Mesh(B[q].geo(), this.mat(k, th)); m.receiveShadow = true; m.castShadow = k === 'wall'; this.groups[i].add(m); }
    // 기둥·들보·소품
    this.pm = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.35, normalMap: this.mat('ceil', this.def.th).normalMap, normalScale: new T.Vector2(0.35, 0.35), roughnessMap: this.mat('floor', this.def.th).roughnessMap }); this.em = new T.MeshBasicMaterial({ vertexColors: true }); this.em.onBeforeCompile = SCR; this.em.color.setScalar(1.7);
    this.glass = new T.MeshStandardMaterial({ color: 0x5fae6a, transparent: true, opacity: 0.3, roughness: 0.08, metalness: 0, emissive: 0x2a7a3a, emissiveIntensity: 0.55, depthWrite: false }); if (this.def.th === 'ice') { this.glass.color.set(0x7ac0ff); this.glass.emissive.set(0x2a6aa0); } if (this.def.th === 'flesh') { this.glass.color.set(0xff8a4a); this.glass.emissive.set(0x8a2a10); }
    this.def.rooms.forEach((r, i) => {
      const b = new Bag(), e = new Bag(), R = this.R, fl = r.th === 'flesh', C1 = fl ? 0x4a201c : 0x3c4042, C2 = fl ? 0x6a2f28 : 0x55595a;
      const rib = (x, z, a, bb) => { b.box(x, r.H / 2, z, a ? 0.24 : 0.42, r.H, a ? 0.42 : 0.24, C1); b.box(x - a * 0.1, r.H * 0.5, z - bb * 0.1, a ? 0.16 : 0.2, r.H * 0.86, a ? 0.2 : 0.16, C2); b.box(x, 0.16, z, a ? 0.4 : 0.56, 0.32, a ? 0.56 : 0.4, C1); };
      for (let z = r.z; z < r.z + r.h; z++) for (const [x, a] of [[r.x, -1], [r.x + r.w - 1, 1]]) if ((z - r.z) % 4 === 2 && solid(x + a, z) && solid(x + a, z - 1)) rib(a < 0 ? x + 0.08 : x + 0.92, z, a, 0);
      for (let x = r.x; x < r.x + r.w; x++) for (const [z, a] of [[r.z, -1], [r.z + r.h - 1, 1]]) if ((x - r.x) % 4 === 2 && solid(x, z + a) && solid(x - 1, z + a)) rib(x, a < 0 ? z + 0.08 : z + 0.92, 0, a);
      const lx = r.w >= r.h; for (let q = 2; q < (lx ? r.w : r.h); q += 4) { if (lx) b.box(r.x + q, r.H - 0.12, r.z + r.h / 2, 0.3, 0.24, r.h, C1); else b.box(r.x + r.w / 2, r.H - 0.12, r.z + q, r.w, 0.24, 0.3, C1); }
      if (fl) for (let q = 0; q < r.w * r.h / 9; q++) { const x = r.x + R() * r.w, z = r.z + R() * r.h, s = 0.2 + R() * 0.35; b.ball(x, R() < 0.5 ? 0 : r.H, z, s, [0x5a1e1a, 0x7a3428, 0x3e1412][q % 3], 0.45, 8); }
      // 등
      const n = r.li || (r.w * r.h > 90 ? 4 : r.w * r.h > 36 ? 2 : 1), M = THEME[r.th]; for (let q = 0; q < n; q++) { const t = (q + 0.5) / n, x = lx ? r.x + r.w * t : r.x + r.w / 2 + (n > 2 ? (q % 2 ? 1 : -1) * r.w * 0.22 : 0), z = lx ? r.z + r.h / 2 + (n > 2 ? (q % 2 ? 1 : -1) * r.h * 0.22 : 0) : r.z + r.h * t; const st = r.lt || ['on', 'flick', 'dim', 'on', 'off'][R() * 5 | 0], col = r.lc || M.li; const g = new T.Mesh(LAMP, new T.MeshBasicMaterial({ color: col })); g.position.set(x, r.H - 0.27, z); if (!lx) g.rotation.y = 1.571; this.groups[i].add(g); b.box(x, r.H - 0.2, z, lx ? 1.3 : 0.4, 0.12, lx ? 0.4 : 1.3, 0x2a2c2c); this.lights.push({ x, y: r.H - 0.45, z, col: new T.Color(col), st, m: g.material, base: g.material.color.clone(), r: i, k: 1, t: R() * 9, I: (r.lI || 1) * (r.H > 4 ? 1.7 : 1) }); }
      for (const p of r.props || []) this.prop(r, p, b, e);
      if (!b.empty) { const m = new T.Mesh(b.geo(), this.pm); m.castShadow = m.receiveShadow = true; this.groups[i].add(m); } if (!e.empty) this.groups[i].add(new T.Mesh(e.geo(), this.em));
    });
    for (const d of this.def.doors) this.mkDoor(d);
    return this;
  }
  /* 소품 [종류, 방 안 x, z, 회전(0~3)] — 자리는 막힌 칸이 됨 */
  prop(r, p, b, e) {
    const [n, px, pz, ro = 0] = p, x = r.x + px, z = r.z + pz, s = SOLID[n], tb = new Bag(), te = new Bag(); PROP[n](tb, te, this.R);
    let cx = x + 0.5, cz = z + 0.5; if (s) { const w = ro % 2 ? s[1] : s[0], h = ro % 2 ? s[0] : s[1]; cx = x + w / 2; cz = z + h / 2; for (let i = 0; i < w; i++) for (let k = 0; k < h; k++) this.blk[this.k(x + i, z + k)] = TALL[n] ? 3 : 1; }
    const m = new T.Matrix4().makeRotationY(ro * Math.PI / 2 + (s ? 0 : this.R() * 6)).setPosition(cx, 0, cz), put = (a, o) => { if (a.empty) return; const g = a.geo(), c = a.c; const o0 = o.p.length / 3; o.add(g, m, 0xffffff); for (let i = 0; i < c.length; i++) o.c[o0 * 3 + i] = c[i]; }; put(tb, b); put(te, e);
    if (n === 'tank') { const g = new T.Mesh(TANK, this.glass); g.position.set(cx, 1.26, cz); this.groups[r.i].add(g); (this.tanks = this.tanks || []).push({ g, x: cx, z: cz, i: r.i }); }
    p.c = [cx, cz];
  }
  mkDoor(d) {
    const w = d.w || 2, g = new T.Group(), H = 2.5, b = new Bag(), ax = d.d === 'x'; const cx = ax ? d.x + 0.5 : d.x + w / 2, cz = ax ? d.z + w / 2 : d.z + 0.5; g.position.set(cx, 0, cz); if (ax) g.rotation.y = Math.PI / 2;
    b.box(-w / 2 - 0.02, H / 2, 0, 0.26, H, 0.9, 0x2c2f31).box(w / 2 + 0.02, H / 2, 0, 0.26, H, 0.9, 0x2c2f31).box(0, H - 0.08, 0, w + 0.2, 0.3, 0.9, 0x2c2f31); for (const s of [-1, 1]) b.box(s * (w / 2 - 0.1), 1.2, 0, 0.1, 2.2, 0.98, 0x7a5a1e); const fr = new T.Mesh(b.geo(), this.pm); fr.castShadow = fr.receiveShadow = true; g.add(fr); d.pan = [];
    for (const s of [-1, 1]) { const q = new Bag(), pw = w / 2; q.box(0, 1.18, 0, pw - 0.02, 2.34, 0.22, 0x5a5f60); q.box(0, 1.75, 0.02, pw * 0.72, 0.62, 0.24, 0x3d4244); q.box(0, 0.6, 0.02, pw * 0.72, 0.8, 0.24, 0x3d4244); q.box(-s * (pw / 2 - 0.08), 1.18, 0, 0.12, 2.3, 0.27, 0x8a6a22); q.box(0, 1.2, 0, pw - 0.04, 0.1, 0.26, 0x26292a); const m = new T.Mesh(q.geo(), this.pm); m.position.x = s * pw / 2; m.castShadow = m.receiveShadow = true; m.userData.s = s; g.add(m); d.pan.push(m); }
    d.lm = new T.MeshBasicMaterial({ color: 0xffffff }); for (const s of [-1, 1]) { const m = new T.Mesh(BOX, d.lm); m.scale.set(0.5, 0.07, 0.02); m.position.set(0, H - 0.06, s * 0.46); g.add(m); const p = new T.Mesh(BOX, d.lm); p.scale.set(0.16, 0.16, 0.02); p.position.set(0, 1.25, s * 0.15); g.add(p); }
    this.root.add(g); d.g = g; d.cx = cx; d.cz = cz; d.open = 0; d.want = 0; d.id = this.doors.length; d.cells = []; for (let i = 0; i < w; i++) { const k = ax ? this.k(d.x, d.z + i) : this.k(d.x + i, d.z); d.cells.push(k); this.blk[k] = 2; } this.doors.push(d); this.doorCol(d);
  }
  doorCol(d) { d.lm.color.set(d.dead ? 0x331111 : d.lock ? 0xff2a18 : 0x39d8ff).multiplyScalar(1.6); }
  /* 문 여닫기: 잠기지 않은 문은 가까이 가면 열림 */
  stepDoors(dt, who, snd) { for (const d of this.doors) { let n = 0; if (!d.lock) for (const p of who) if (Math.abs(p.x - d.cx) < 2.1 && Math.abs(p.z - d.cz) < 2.1) { n = 1; break; } if (n !== d.want) { d.want = n; if (snd) snd(n ? 'door' : 'doorc', d); } const v = d.open; d.open += Math.sign(d.want - d.open) * Math.min(Math.abs(d.want - d.open), dt * 2.6); if (v !== d.open) { const u = d.open * d.open * (3 - 2 * d.open), w = (d.w || 2) / 2; for (const m of d.pan) m.position.x = m.userData.s * (w / 2 + u * (w - 0.06)); for (const k of d.cells) this.blk[k] = d.open > 0.55 ? 0 : 2; } } }
  /* 원 충돌: 칸 경계로 밀어냄 */
  slide(p, r) { const x0 = Math.floor(p.x - r), x1 = Math.floor(p.x + r), z0 = Math.floor(p.z - r), z1 = Math.floor(p.z + r); let hit = false; for (let k = 0; k < 2; k++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (!this.free(x, z)) { const nx = Math.max(x, Math.min(p.x, x + 1)), nz = Math.max(z, Math.min(p.z, z + 1)); let dx = p.x - nx, dz = p.z - nz, d = dx * dx + dz * dz; if (d < r * r) { hit = true; if (d < 1e-8) { const a = p.x - x, b = p.z - z, m = Math.min(a, 1 - a, b, 1 - b); if (m === a) p.x = x - r; else if (m === 1 - a) p.x = x + 1 + r; else if (m === b) p.z = z - r; else p.z = z + 1 + r; } else { d = Math.sqrt(d); p.x += dx / d * (r - d); p.z += dz / d * (r - d); } } } return hit; }
  /* 광선: 벽·천장·바닥까지 거리. low 이면 소품은 1.0m 위로 넘어감 */
  ray(o, d, max, prop = true) {
    let t = max, n = 0; let nx = 0, ny = 0, nz = 0; let x = Math.floor(o.x), z = Math.floor(o.z); const sx = d.x > 0 ? 1 : -1, sz = d.z > 0 ? 1 : -1, tx = Math.abs(1 / (d.x || 1e-9)), tz = Math.abs(1 / (d.z || 1e-9)); let mx = (d.x > 0 ? x + 1 - o.x : o.x - x) * tx, mz = (d.z > 0 ? z + 1 - o.z : o.z - z) * tz, s = 0;
    const stop = (X, Z, tt) => { if (X < 0 || Z < 0 || X >= this.W || Z >= this.H) return true; const k = this.k(X, Z); if (!this.g[k]) return true; const b = this.blk[k]; if (b >= 2) return true; if (b === 1 && prop) { const y = o.y + d.y * tt; return y < 1.0; } return false; };
    let ax = 0; while (s < max && n++ < 400) { if (mx < mz) { s = mx; mx += tx; x += sx; ax = 1; } else { s = mz; mz += tz; z += sz; ax = 2; } if (s >= max) break; if (stop(x, z, s)) { t = s; if (ax === 1) nx = -sx; else nz = -sz; break; } }
    if (d.y < -1e-5) { const q = -o.y / d.y; if (q < t) { t = q; nx = nz = 0; ny = 1; } } else if (d.y > 1e-5) { const c = this.ceil(o.x + d.x * Math.min(t, max), o.z + d.z * Math.min(t, max)) || 3.3, q = (c - o.y) / d.y; if (q < t && q > 0) { t = q; nx = nz = 0; ny = -1; } }
    return { t, nx, ny, nz, hit: t < max };
  }
  los(ax, az, bx, bz) { const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz), n = Math.ceil(l * 2.5); for (let i = 1; i < n; i++) { const x = Math.floor(ax + dx * i / n), z = Math.floor(az + dz * i / n), k = this.k(x, z); if (!this.g[k] || this.blk[k] >= 2) return false; } return true; }
  /* 플레이어에서 퍼지는 거리 지도(적 길찾기). 잠기지 않은 문은 지나감 */
  flood(px, pz, out, all) { const D = out || this.dist, { W, H } = this, Qx = this.q || (this.q = new Int32Array(W * H)); D.fill(-1); let a = 0, b = 0; const s = this.k(Math.floor(px), Math.floor(pz)); if (s < 0 || s >= D.length) return D; D[s] = 0; Qx[b++] = s; const dk = this.dk || (this.dk = {}); if (!this.dkN) { this.dkN = 1; for (const d of this.doors) for (const k of d.cells) dk[k] = d; } while (a < b) { const k = Qx[a++], v = D[k] + 1; for (const n of [k + 1, k - 1, k + W, k - W]) { if (n < 0 || n >= D.length || D[n] >= 0 || !this.g[n]) continue; const q = this.blk[n]; if (q === 1 || q === 3) continue; if (q === 2 || dk[n]) { const d = dk[n]; if (d && d.lock && !all) continue; } D[n] = v; Qx[b++] = n; } } return D; }
  step(x, z, o) { const cx = Math.floor(x), cz = Math.floor(z), D = this.dist, W = this.W; let best = D[this.k(cx, cz)], bx = 0, bz = 0; if (best < 0) best = 9999; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { if (!a && !b) continue; const k = this.k(cx + a, cz + b), v = D[k]; if (v < 0 || v === undefined) continue; if (a && b && (D[this.k(cx + a, cz)] < 0 || D[this.k(cx, cz + b)] < 0)) continue; if (v < best) { best = v; bx = a; bz = b; } } if (!bx && !bz) return false; const tx = cx + bx + 0.5 - x, tz = cz + bz + 0.5 - z, l = Math.hypot(tx, tz) || 1; o.x = tx / l; o.z = tz / l; return true; }
  path(ax, az, bx, bz) { const D = this.pd || (this.pd = new Int16Array(this.W * this.H)); this.flood(bx, bz, D, true); const out = []; let x = Math.floor(ax), z = Math.floor(az), v = D[this.k(x, z)]; if (v < 0) return out; while (v > 0 && out.length < 400) { let nx = x, nz = z; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = D[this.k(x + a, z + b)]; if (q >= 0 && q < v) { v = q; nx = x + a; nz = z + b; } } if (nx === x && nz === z) break; x = nx; z = nz; out.push([x + 0.5, z + 0.5]); } return out; }
  /* 빛 깜빡임, 먼 방 숨기기 */
  stepLights(dt, t, px, pz, pool, far, alarm) {
    scrT.value = t;    const c = this.lights; for (const l of c) { l.t += dt; let k = 1; if (l.st === 'flick') { const q = Math.sin(l.t * 11) + Math.sin(l.t * 27.3) + Math.sin(l.t * 3.1); k = q > 0.9 ? 0.12 : q < -1.8 ? 0.02 : 0.9; } else if (l.st === 'off') k = 0.02; else if (l.st === 'dim') k = 0.5; else if (l.st === 'red') k = 0.55 + 0.45 * Math.sin(l.t * 4); if (this.dark) k *= 0.03; l.k = k; l.m.color.copy(alarm && l.st !== 'off' ? RED : l.base).multiplyScalar(0.12 + k * 1.7); l.d = (l.x - px) ** 2 + (l.z - pz) ** 2 + (l.k < 0.05 ? 400 : 0); }
    if (!this.ls || t - this.lt > 0.25) { this.lt = t; this.ls = c.slice().sort((a, b) => a.d - b.d).slice(0, pool.length); }
    pool.forEach((p, i) => { const l = this.ls[i]; if (!l) { p.intensity = 0; return; } p.position.set(l.x, l.y, l.z); p.color.copy(alarm ? RED : l.col); p.intensity = l.k * l.I * 13; });
    this.def.rooms.forEach((r, i) => { const dx = Math.max(r.x - px, 0, px - r.x - r.w), dz = Math.max(r.z - pz, 0, pz - r.z - r.h); this.groups[i].visible = dx * dx + dz * dz < far * far; });
  }
  dispose() { this.scene.remove(this.root); this.root.traverse((o) => { if (o.geometry && o.geometry !== BOX && o.geometry !== LAMP && o.geometry !== TANK) o.geometry.dispose(); }); for (const k in this.mats) { const m = this.mats[k]; m.map.dispose(); m.normalMap.dispose(); m.roughnessMap.dispose(); m.dispose(); } this.pm.dispose(); this.em.dispose(); this.glass.dispose(); }
}
const LAMP = new T.BoxGeometry(1.15, 0.05, 0.22), TANK = new T.CylinderGeometry(0.46, 0.46, 1.8, 20, 1, true), RED = new T.Color(1, 0.12, 0.06);
export { BOX };
