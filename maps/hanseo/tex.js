// 재질: 벽돌·석재·콘크리트·지붕·모래 등을 그 자리에서 그려 쓰는 무늬 (그림 파일 없음)
import * as THREE from 'three';
export function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const cv = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
// 이어 붙는 부드러운 잡음
export function noise(S, cell, seed, oct = 4) {
  const out = new Float32Array(S * S); let amp = 1, tot = 0;
  for (let o = 0; o < oct; o++, cell = Math.max(1, cell >> 1), amp *= .5) {
    const n = Math.max(1, Math.round(S / cell)), r = rng(seed + o * 77), g = Float32Array.from({ length: n * n }, r); tot += amp;
    for (let y = 0; y < S; y++) { const fy = y / S * n, y0 = fy | 0, ty = fy - y0, sy = ty * ty * (3 - 2 * ty), a = y0 % n * n, b = (y0 + 1) % n * n;
      for (let x = 0; x < S; x++) { const fx = x / S * n, x0 = fx | 0, tx = fx - x0, sx = tx * tx * (3 - 2 * tx), p = x0 % n, q = (x0 + 1) % n, u = g[a + p] + (g[a + q] - g[a + p]) * sx, v = g[b + p] + (g[b + q] - g[b + p]) * sx; out[y * S + x] += (u + (v - u) * sy) * amp; } }
  }
  for (let i = 0; i < out.length; i++) out[i] /= tot; return out;
}
// f(x,y) → [r,g,b,높이]
function build(S, f, bump, an) {
  const c = cv(S), x = c.getContext('2d'), im = x.createImageData(S, S), H = new Float32Array(S * S);
  for (let j = 0, i = 0; j < S; j++) for (let k = 0; k < S; k++, i++) { const v = f(k, j, i); im.data[i * 4] = v[0]; im.data[i * 4 + 1] = v[1]; im.data[i * 4 + 2] = v[2]; im.data[i * 4 + 3] = 255; H[i] = v[3]; }
  x.putImageData(im, 0, 0); const map = tx(c, true, an); if (!bump) return { map };
  const n = cv(S), y = n.getContext('2d'), m = y.createImageData(S, S);
  for (let j = 0, i = 0; j < S; j++) for (let k = 0; k < S; k++, i++) { const l = H[j * S + (k + S - 1) % S], r = H[j * S + (k + 1) % S], u = H[(j + S - 1) % S * S + k], d = H[(j + 1) % S * S + k], a = (l - r) * bump, b = (d - u) * bump, q = 1 / Math.sqrt(a * a + b * b + 1); m.data[i * 4] = (a * q * .5 + .5) * 255; m.data[i * 4 + 1] = (b * q * .5 + .5) * 255; m.data[i * 4 + 2] = (q * .5 + .5) * 255; m.data[i * 4 + 3] = 255; }
  y.putImageData(m, 0, 0); return { map, normalMap: tx(n, false, an) };
}
export function tx(c, srgb, an = 8) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = an; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }

export function makeMaterials(hi) {
  const S = hi ? 1024 : 512, an = hi ? 12 : 4, M = {}, n1 = noise(S, S >> 3, 1, 6), n2 = noise(S, S >> 5, 9, 4), n3 = noise(S, 4, 5, 2);
  const std = (o, meters, extra) => { for (const t of [o.map, o.normalMap]) if (t) t.repeat.set(1 / meters, 1 / meters); return new THREE.MeshStandardMaterial({ roughness: .9, ...o, ...extra }); };
  // 벽돌: 가로 8장 × 세로 24단 = 1.76m
  const brick = (base, spread, mort) => { const R = rng(7), cols = Array.from({ length: 24 * 8 }, () => { const v = R(), k = R(); return [1 + (v - .5) * spread, k]; }), bw = S / 8, bh = S / 24, g = S / 1024 * 5; return build(S, (x, y, i) => { const row = y / bh | 0, sx = (x + (row & 1 ? bw / 2 : 0)) % S, col = sx / bw | 0, u = sx - col * bw, v = y - row * bh, e = Math.min(u, bw - u, v, bh - v), c = cols[row * 8 + col], nz = (n3[i] - .5) * 26 + (n1[i] - .5) * 34; if (e < g * .55) { const q = nz * .6; return [mort[0] + q, mort[1] + q, mort[2] + q, .1]; } const k = c[0] * (e < g ? .86 : 1), w = c[1] > .86 ? 14 : 0; return [base[0] * k + nz + w, base[1] * k + nz * .8, base[2] * k + nz * .7, Math.min(1, .55 + (e - g * .55) / g * .5) + n3[i] * .14]; }, S / 1024 * 3.2, an); };
  M.brick = std(brick([86, 66, 59], .34, [72, 65, 61]), 1.76); // 본관·별관
  M.brickRed = std(brick([124, 62, 50], .3, [112, 98, 90]), 1.76); // 지산관 남쪽
  M.brickTan = std(brick([158, 124, 98], .24, [150, 138, 124]), 1.76); // 이웃 집
  // 석재 타일 (1.2 × 0.6m, 한 장 2.4m)
  const R = rng(3), tint = Array.from({ length: 8 }, () => (R() - .5) * 13);
  M.stone = std(build(S, (x, y, i) => { const w = S / 2, h = S / 4, a = x % w, b = y % h, e = Math.min(a, w - a, b, h - b), t = tint[(y / h | 0) * 2 + (x / w | 0)], sp = n3[i] > .7 ? -16 : n3[i] < .27 ? 12 : 0, q = (n1[i] - .5) * 18 + t + sp * .7; if (e < S / 1024 * 3) return [116, 111, 104, .1]; return [212 + q, 205 + q, 193 + q, .8 + n3[i] * .05]; }, S / 1024 * 3, an), 2.4, { roughness: .62 });
  M.panel = std(build(S, (x, y, i) => { const w = S / 2, h = S / 4, a = x % w, b = y % h, e = Math.min(a, w - a, b, h - b), t = tint[(y / h | 0) * 2 + (x / w | 0)], st = (n1[(y >> 3) * S % (S * S) + x] - .5) * 24, q = t + st + (n2[i] - .5) * 14; if (e < S / 1024 * 3) return [120, 122, 124, .1]; return [176 + q, 179 + q, 181 + q, .8]; }, S / 1024 * 2, an), 3, { roughness: .7 });
  // 대문 기둥의 거친 돌
  { const rows = 5, R2 = rng(12), cells = []; for (let r = 0; r < rows; r++) { let a = 0; const L = []; while (a < .9) { const w = .22 + R2() * .22; L.push([a, Math.min(1, a + w), R2()]); a += w; } L[L.length - 1][1] = 1; cells.push(L); }
    M.rough = std(build(S, (x, y, i) => { const r = y / S * rows | 0, u = x / S, c = cells[r].find(q => u >= q[0] && u < q[1]) || cells[r][0], v = y / S * rows - r, e = Math.min((u - c[0]) * rows, (c[1] - u) * rows, v, 1 - v), q = (n1[i] - .5) * 70 + (n3[i] - .5) * 26 + (c[2] - .5) * 26; if (e < .035) return [112, 106, 98, 0]; return [208 + q, 199 + q, 184 + q, Math.min(1, e * 4) * .8 + n1[i] * 2.4 + n2[i] * .5]; }, S / 1024 * 5, an), 2.2); }
  M.conc = std(build(S, (x, y, i) => { const st = (n1[(y >> 4) * S % (S * S) + x] - .5) * 30, q = (n1[i] - .5) * 40 + (n3[i] - .5) * 14 + st * .6; return [176 + q, 173 + q, 166 + q, n3[i] * .5 + n1[i]]; }, 1, an), 4);
  M.concD = M.conc.clone(); M.concD.color.set(0x8f8c88);
  M.white = std(build(S >> 1, (x, y) => { const i = y * 2 * S + x * 2, q = (n1[i] - .5) * 22; return [232 + q, 231 + q, 226 + q, 0]; }, 0, an), 4, { roughness: .75 });
  M.plaster = M.white.clone(); M.plaster.color.set(0xd9d3c8);
  // 옥상 방수 페인트
  M.roof = std(build(S, (x, y, i) => { const q = (n1[i] - .5) * 60 + (n2[i] - .5) * 24, d = n1[(i * 7) % (S * S)] > .68 ? -10 : 0; return [58 + q * .6 + d, 158 + q + d, 112 + q * .8 + d, n2[i]]; }, 1.2, an), 9, { roughness: .7 });
  M.roofTeal = M.roof.clone(); M.roofTeal.color.set(0x9fdcd8);
  // 체육관 지붕: 이음선이 선 흰 금속판
  M.metal = std(build(S >> 1, (x, y) => { const s = S >> 1, p = x % (s / 4), i = y * 2 * S + x * 2, q = (n1[i] - .5) * 16, r = p < s / 90 ? 1 : 0; return [214 + q - r * 22, 218 + q - r * 22, 222 + q - r * 20, r]; }, 4, an), 2.4, { roughness: .42, metalness: .35 });
  M.tile = std(build(S >> 1, (x, y) => { const s = S >> 1, w = s / 8, h = s / 6, a = (x % w) / w, b = (y % h) / h, k = Math.sin(a * Math.PI), i = y * 2 * S + x * 2, q = (n1[i] - .5) * 40; return [178 * (.6 + k * .4) + q - b * 26, 84 * (.6 + k * .4) + q * .6 - b * 12, 50 * (.6 + k * .4) + q * .4, k * 1.2 + b * .8]; }, 4, an), 2.4);
  M.wood = std(build(S >> 1, (x, y) => { const s = S >> 1, w = s / 6, a = x % w, i = ((y >> 2) * S + x * 2) % (S * S), q = (n1[i] - .5) * 60; return a < 3 ? [56, 42, 32, 0] : [150 + q, 108 + q * .8, 78 + q * .6, .8]; }, 3, an), 1.2);
  // 붉은 화단 벽돌
  M.planter = std(brick([146, 44, 38], .22, [120, 52, 46]), 1.76);
  const plain = (c, r = .6, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
  M.frame = plain(0xf0f0ec, .45, .1); M.dark = plain(0x23282c, .5, .3); M.steel = plain(0xb9bfc4, .32, .85); M.green = plain(0x1f6b46, .5, .3); M.black = plain(0x17181a, .6); M.rub = plain(0x1b1b1d, .9);
  M.pole = plain(0x9b9890, .85); M.white2 = plain(0xf6f6f4, .4); M.orange = plain(0xe0562a, .5); M.blue = plain(0x2456a8, .5); M.gold = plain(0xd8a838, .3, .85); M.pipe = plain(0xbdd3e6, .5, .1); M.rock = std(build(S >> 1, (x, y) => { const i = y * 2 * S + x * 2, q = (n1[i] - .5) * 110 + (n3[i] - .5) * 30; return [132 + q, 127 + q, 118 + q, n1[i] * 3]; }, 3, an), 2);
  M.soil = std(build(S >> 1, (x, y) => { const i = y * 2 * S + x * 2, q = (n1[i] - .5) * 60 + (n3[i] - .5) * 40; return [92 + q, 76 + q, 56 + q, n3[i]]; }, 2, an), 2);
  M.skyl = new THREE.MeshStandardMaterial({ color: 0x4fae98, roughness: .12, metalness: .2 });
  // 유리: 커튼·블라인드·어두운 교실 8가지, 밤에는 일부에 불이 켜짐
  { const w = 128, h = 128, c = cv(w * 8, h), e = cv(w * 8, h), g = c.getContext('2d'), q = e.getContext('2d'), R3 = rng(5); q.fillStyle = '#000'; q.fillRect(0, 0, w * 8, h);
    for (let k = 0; k < 8; k++) { const x = k * w, gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#39464c'); gr.addColorStop(1, '#1b2428'); g.fillStyle = gr; g.fillRect(x, 0, w, h);
      if (k === 1 || k === 5) { for (let a = 0; a < w; a += 6) { g.fillStyle = `rgba(${200 + R3() * 30 | 0},${204 + R3() * 26 | 0},196,.82)`; g.fillRect(x + a, 0, 6, h); } } // 커튼
      if (k === 2 || k === 6) { const t = h * (.35 + R3() * .4); for (let a = 0; a < t; a += 5) { g.fillStyle = a % 10 ? '#b9c0bc' : '#8f9894'; g.fillRect(x, a, w, 5); } } // 블라인드
      if (k === 3) { for (let a = 0; a < w * .36; a += 6) { g.fillStyle = a % 12 ? '#c2c9bf' : '#a4aca4'; g.fillRect(x + a, 0, 6, h); } }
      if (k === 0 || k === 4 || k === 7) { g.fillStyle = 'rgba(190,205,205,.35)'; g.fillRect(x + 14, 16, 44, 5); g.fillRect(x + 74, 24, 38, 4); g.fillStyle = 'rgba(10,14,16,.5)'; g.fillRect(x, h * .72, w, h * .28); }
      if (k === 4 || k === 5 || k === 7) { const lg = q.createLinearGradient(0, 0, 0, h); lg.addColorStop(0, '#fff2d2'); lg.addColorStop(1, k === 5 ? '#d8a868' : '#8a6a3e'); q.fillStyle = lg; q.fillRect(x, 0, w, h); if (k !== 5) { q.fillStyle = '#ffffff'; q.fillRect(x + 14, 16, 44, 6); q.fillRect(x + 74, 24, 38, 5); q.fillStyle = 'rgba(30,20,12,.55)'; q.fillRect(x, h * .74, w, h * .26); } } }
    const m = tx(c, true, an), em = tx(e, true, an); M.glass = new THREE.MeshStandardMaterial({ map: m, emissiveMap: em, emissive: 0xffffff, emissiveIntensity: 0, roughness: .06, metalness: .25, envMapIntensity: 1.25 }); }
  // 초록·흰 차양 줄무늬 대신 파랑·흰·하늘 (사진의 천막)
  { const c = cv(384, 64), g = c.getContext('2d'); ['#2f63b0', '#f3f6f8', '#58b4dc'].forEach((k, i) => { g.fillStyle = k; g.fillRect(i * 128, 0, 128, 64); }); for (let i = 1; i < 6; i++) { g.fillStyle = 'rgba(40,60,90,.22)'; g.fillRect(i * 64 - 1, 0, 2, 64); } g.fillStyle = 'rgba(20,30,40,.05)'; for (let i = 0; i < 300; i++) g.fillRect(Math.random() * 384, Math.random() * 64, 8, 1); const t = tx(c, true, an); t.wrapS = THREE.ClampToEdgeWrapping; M.awn = new THREE.MeshStandardMaterial({ map: t, roughness: .7, side: THREE.DoubleSide }); }
  // 철망·골망
  { const c = cv(64), g = c.getContext('2d'); g.strokeStyle = '#2f8a5c'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 0); g.lineTo(64, 64); g.moveTo(64, 0); g.lineTo(0, 64); g.stroke(); const t = tx(c, true, an); t.repeat.set(8, 8); M.mesh = new THREE.MeshStandardMaterial({ map: t, alphaTest: .32, transparent: false, side: THREE.DoubleSide, roughness: .5, metalness: .3 });
    const d = cv(64), k = d.getContext('2d'); k.strokeStyle = '#ffffff'; k.lineWidth = 7; k.strokeRect(0, 0, 64, 64); const u = tx(d, true, an); u.repeat.set(7, 7); M.net = new THREE.MeshStandardMaterial({ map: u, alphaTest: .4, side: THREE.DoubleSide, roughness: .9 }); }
  const sg = new THREE.TextureLoader().load(new URL('./signs.webp', import.meta.url).href, t => { t.needsUpdate = true; M.onload && M.onload(); }); sg.colorSpace = THREE.SRGBColorSpace; sg.anisotropy = an;
  const sign = (c, o = {}) => new THREE.MeshStandardMaterial({ map: sg, color: c, alphaTest: .5, roughness: .5, side: THREE.DoubleSide, ...o }); M.sign = sign(0xffffff); M.signGold = sign(0xe6b23c, { metalness: .7, roughness: .3 }); M.signDark = sign(0x5a6068);
  M.leafTex = leafTex(an); M.detail = detail(n1, n2, n3, S);
  return M;
}
// 땅 세부 무늬: R 거친 얼룩, G 알갱이, B 자갈
function detail(n1, n2, n3, S) { const c = cv(S), g = c.getContext('2d'), m = g.createImageData(S, S); for (let i = 0; i < S * S; i++) { m.data[i * 4] = n1[i] * 255; m.data[i * 4 + 1] = n3[i] * 255; m.data[i * 4 + 2] = n2[i] * 255; m.data[i * 4 + 3] = 255; } g.putImageData(m, 0, 0); return tx(c, false, 8); }
// 잎 뭉치 (2×2: 넓은잎 / 작은잎 / 뾰족잎 / 떨기나무)
function leafTex(an) {
  const s = 512, c = cv(s * 2), g = c.getContext('2d'), R = rng(21);
  for (let q = 0; q < 4; q++) { const ox = q % 2 * s + s / 2, oy = (q >> 1) * s + s / 2, n = [150, 260, 300, 240][q], L = [40, 27, 34, 24][q];
    for (let i = 0; i < n; i++) { const a = R() * 6.283, d = Math.sqrt(R()) * (s / 2 - L * 1.1), x = ox + Math.cos(a) * d, y = oy + Math.sin(a) * d, r = R() * 6.283, l = L * (.7 + R() * .5), w = l * [.5, .5, .16, .55][q], v = 60 + i / n * 115 + R() * 35; g.save(); g.translate(x, y); g.rotate(r); g.fillStyle = `rgb(${v * .92 | 0},${v * 1.06 | 0},${v * .7 | 0})`; g.beginPath(); g.moveTo(-l / 2, 0); g.quadraticCurveTo(0, -w, l / 2, 0); g.quadraticCurveTo(0, w, -l / 2, 0); g.fill(); if (q !== 2) { g.strokeStyle = 'rgba(255,255,220,.22)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-l / 2, 0); g.lineTo(l / 2, 0); g.stroke(); } g.restore(); } }
  // 투명한 곳의 색이 가장자리에 번지지 않게 잎 색으로 채움
  const m = g.getImageData(0, 0, s * 2, s * 2); for (let i = 0; i < m.data.length; i += 4) if (m.data[i + 3] < 8) { m.data[i] = 92; m.data[i + 1] = 108; m.data[i + 2] = 66; m.data[i + 3] = 1; } g.putImageData(m, 0, 0); return tx(c, true, an);
}
