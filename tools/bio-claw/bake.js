/* node tools/bio-claw/bake.js → games/bio-claw/dolls.bin
 * [u32 머리글 길이][JSON 머리글][정점 i16×3][법선 i8×4: xyz+색 번호][색인 u16] (인형마다 이어 붙임, 4바이트 맞춤) */
'use strict';
const fs = require('fs'), path = require('path'); const { Doll } = require('./sdf.js'), X = require('./dolls.js');
const only = process.argv[2]; const head = [], bufs = []; let off = 0, tv = 0, tt = 0;
const push = (b) => { const p = (4 - b.length % 4) % 4; bufs.push(b, Buffer.alloc(p)); const o = off; off += b.length + p; return o; };
const dirs = []; for (let i = 0; i < 46; i++) { const y = 1 - 2 * (i + 0.5) / 46, r = Math.sqrt(1 - y * y), a = i * 2.399963; dirs.push([Math.cos(a) * r, y, Math.sin(a) * r]); }
for (const id in X) {
  if (only && only !== id) continue; const d = new Doll(); X[id].fn(d); const custom = Object.keys(d.hull).length > 0 && { ...d.hull }; d.hull = {}; d.build(); let hull = { ...d.hull }; if (custom) hull = { ...hull, ...custom }; if (d.fixHull) d.fixHull(hull);
  if (id === 'slime') hull = { 1: hull[1].filter((p) => p[1] > -0.62 && p[1] < 0.24 && Math.abs(p[0]) < 0.62), 2: hull[1].filter((p) => p[1] < -0.34), 3: hull[1].filter((p) => p[1] > 0.1 && p[0] < -0.05), 4: hull[1].filter((p) => p[1] > 0.0 && p[0] > 0.2) };
  if (id === 'atp') { const h = hull[2]; delete hull[2]; [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([a, b], i) => { hull[i + 2] = h.filter((p) => p[0] * a > 0.1 && p[1] * b > 0); }); }
  if (id === 'fly') { const h = hull[3]; hull[3] = h.filter((p) => p[0] > 0.2); hull[4] = h.filter((p) => p[0] < -0.2); }
  if (id === 'heart') { hull[2] = hull[2].concat(hull[3]); delete hull[3]; }
  if (id === 'zebra') hull[2] = hull[2].filter((p) => p[0] > 0.45);
  if (id === 'mouse') { const h = hull[3]; hull[3] = h.filter((p) => p[0] > 0); hull[4] = h.filter((p) => p[0] < 0); }
  if (id === 'lungs') { const h = hull[1]; hull[1] = h.filter((p) => p[0] > 0.1); hull[3] = h.filter((p) => p[0] < -0.1); hull[4] = [[-0.24, -0.45, -0.2], [0.24, -0.45, -0.2], [-0.24, -0.1, 0.05], [0.24, -0.1, 0.05], [0, -0.3, 0.05], [0, -0.3, -0.24]]; }
  if (id === 'stomach') { const h = hull[1]; hull = { 1: h.filter((p) => p[0] > -0.25 && p[1] < 0.6), 2: h.filter((p) => p[1] > 0.4), 3: h.filter((p) => p[0] < 0.0 && p[1] < -0.2) }; }
  if (id === 'axolotl') { const h = hull[2]; hull[2] = h.filter((p) => p[0] < 0.6); hull[4] = h.filter((p) => p[0] > 0.4); }
  if (id === 'dna') { const v = []; for (let i = 0; i < d.pos.length; i += 3) v.push(d.pos.slice(i, i + 3)); hull = {}; for (let s = 0; s < 4; s++) hull[s + 1] = v.filter((p) => p[1] > -1.25 + s * 0.62 && p[1] < -1.25 + (s + 1) * 0.64); }
  const lo = [9, 9, 9], hi = [-9, -9, -9]; for (let i = 0; i < d.pos.length; i++) { const k = i % 3; lo[k] = Math.min(lo[k], d.pos[i]); hi[k] = Math.max(hi[k], d.pos[i]); }
  const ct = lo.map((v, i) => (v + hi[i]) / 2), sc = X[id].size / Math.max(...hi.map((v, i) => v - lo[i])); const n = d.pos.length / 3, Q = 32767 / 1.5;
  const fix = d.didx; for (let i = 0; i < fix.length; i += 3) { const [a, b, c] = [fix[i], fix[i + 1], fix[i + 2]], g = (q) => d.pos.slice(q * 3, q * 3 + 3), A = g(a), B = g(b), C = g(c), u = B.map((v, j) => v - A[j]), w = C.map((v, j) => v - A[j]), N = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], m = d.nor.slice(a * 3, a * 3 + 3); if (N[0] * m[0] + N[1] * m[1] + N[2] * m[2] < 0) { fix[i + 1] = c; fix[i + 2] = b; } }
  // 안 쓰는 정점 버리기
  const all = d.idx.concat(fix), map = new Int32Array(n).fill(-1), keep = []; for (const i of all) if (map[i] < 0) { map[i] = keep.length; keep.push(i); } if (keep.length > 65535) throw id;
  const p = Buffer.alloc(keep.length * 6), nb = Buffer.alloc(keep.length * 4), ib = Buffer.alloc(all.length * 2); keep.forEach((i, j) => { for (let k = 0; k < 3; k++) { p.writeInt16LE(Math.round((d.pos[i * 3 + k] - ct[k]) * sc * Q), j * 6 + k * 2); nb.writeInt8(Math.round(Math.max(-1, Math.min(1, d.nor[i * 3 + k])) * 127), j * 4 + k); } nb[j * 4 + 3] = d.col[i]; }); all.forEach((i, j) => ib.writeUInt16LE(map[i], j * 2));
  const hs = Object.values(hull).filter((h) => h && h.length > 3).map((h) => { const s = new Set(); for (const e of dirs) { let b = 0, bv = -9; h.forEach((q, i) => { const v = q[0] * e[0] + q[1] * e[1] + q[2] * e[2]; if (v > bv) { bv = v; b = i; } }); s.add(b); } return [...s].flatMap((i) => h[i].map((v, k) => +((v - ct[k]) * sc).toFixed(3))); });
  head.push({ id, n: keep.length, i: all.length, b: d.nBody, p: push(p), q: push(nb), x: push(ib), pal: d.pal, hull: hs, ext: hi.map((v, i) => +((v - lo[i]) * sc / 2).toFixed(3)) }); tv += keep.length; tt += all.length / 3; console.log(id.padEnd(11), keep.length, all.length / 3, 'hull', hs.length, hs.map((h) => h.length / 3).join(','));
}
const j = Buffer.from(JSON.stringify(head)), pad = (4 - (j.length + 4) % 4) % 4, h = Buffer.alloc(4); h.writeUInt32LE(j.length + pad); const out = Buffer.concat([h, j, Buffer.alloc(pad, 32), ...bufs]);
if (!only) fs.writeFileSync(path.join(__dirname, '../../games/bio-claw/dolls.bin'), out); console.log('정점', tv, '삼각형', tt, (out.length / 1e6).toFixed(2) + 'MB');
