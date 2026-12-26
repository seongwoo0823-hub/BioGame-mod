// 터: 땅 높이, 운동장·길·코트 칠하기
import * as THREE from 'three'; import { rng, tx } from './tex.js';
export const AREA = { x0: -135, x1: 175, z0: -92, z1: 138 }, TOP = 4.5, EDGE = 8.5; // EDGE: 본관 단의 남쪽 끝
export const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }; const lerp = (a, b, t) => a + (b - a) * t;
// 위성 지도에서 읽은 학교 둘레 (정문 서쪽 기둥부터 시계 방향)
export const RIM = [[78.4, -7.2], [89.8, -2.2], [108, 5], [127, 12.4], [131.6, 17], [129.4, 25], [118, 39.6], [102, 54], [80, 67], [57, 78.6], [41, 85.6], [22, 88.6], [2, 89.8], [-20, 86.6], [-26, 83.4], [-31.4, 78], [-37, 64], [-46.4, 55], [-55.4, 47.8], [-57.4, 43.2], [-74.6, 42.4], [-76, 27], [-74, 13], [-69.6, 6], [-65.4, -18], [-61, -23.4], [-25, -25.6], [20, -33.8], [33, -31.6], [41, -25.4], [60, -15.6]];
export const inside = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [d, e] = P[j]; if (b > z !== e > z && x < (d - a) * (z - b) / (e - b) + a) c = !c; } return c; };
export const near = (x, z, P, r, open) => P.some((p, i) => { if (open && i === P.length - 1) return false; const q = P[(i + 1) % P.length], dx = q[0] - p[0], dz = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - p[0] - dx * t, z - p[1] - dz * t) < r; });
// 학교 밖 길 높이 (x, z, y)
const LV = [[-53, 53, -.7], [-35, 81, -2.4], [0, 94, -3], [42, 90, -3], [80, 72, -2.9], [105, 58, -2.5], [133, 27, -2], [137, 13, -1.6], [112, 3, -.7], [86, -8, .05], [74, -14, .6], [60, -20, 1.9], [45, -28, 3.3], [37, -40, 4.3], [0, -37, 5], [-50, -32, 5.3], [-68, -20, 5.2], [-75, 5, 4.6], [-85, 18, 3.6], [-115, 30, 1.6], [-120, 45, -1.4], [-82, 44, -1.1], [-70, 48, -1], [-60, 80, -3], [-100, 75, -2.6], [0, 122, -4.4], [60, 118, -4.2], [110, 100, -3.6], [150, 60, -2.6], [160, -20, -1.6], [110, -26, .4], [60, -40, 2.8], [0, -62, 5.6], [100, -60, 1.4], [-95, -20, 5.4], [-60, -70, 6]];
export function outer(x, z) { let s = 0, w = 0; for (const [a, b, h] of LV) { const d = (x - a) ** 2 + (z - b) ** 2 + 6, q = 1 / (d * d); s += h * q; w += q; } return s / w; }
// 본관 동쪽 아스팔트 마당(단 위)의 테두리. 바깥으로 4.8m에 걸쳐 돌 비탈로 내려감
export const PLAT = [[48, -30], [64, -16], [67.4, -9], [67.4, -1], [58, 5.2], [53.4, 8.5], [48, 8.5]]; const pd = (x, z) => { if (inside(x, z, PLAT)) return 0; let m = 1e9; PLAT.forEach((p, i) => { const q = PLAT[(i + 1) % PLAT.length], dx = q[0] - p[0], dz = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz))); m = Math.min(m, Math.hypot(x - p[0] - dx * t, z - p[1] - dz * t)); }); return m; };
// 학교 안: 본관이 선 단(4.5m)에서 운동장·정문으로 내려감
export function inner(x, z) { const w = sm(-39, -41, x), cut = lerp(z > EDGE + .05 ? 0 : 1, 1 - sm(14, 43, z), w), e = sm(53.5, 54.5, x); return TOP * (e ? lerp(cut, 1 - sm(0, 4.8, pd(x, z)), e) : cut); }
const RIM2 = shrink(RIM, 2.2); function shrink(P, d) { const n = P.length; return P.map((p, i) => { const a = P[(i + n - 1) % n], b = P[(i + 1) % n], u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]], lu = Math.hypot(...u), lv = Math.hypot(...v), m = [-(u[1] / lu + v[1] / lv), u[0] / lu + v[0] / lv], l = Math.hypot(...m) || 1; return [p[0] + m[0] / l * d, p[1] + m[1] / l * d]; }); }
const G1 = [[76, -9], [92, -3], [92, 4], [76, 4]], G2 = [[-58, 47], [-49, 46], [-44, 53], [-50, 60]]; // 정문·후문은 턱 없이 이어짐
export function ground(x, z) { let h; if (inside(x, z, RIM2)) { h = inner(x, z); if (x < -40 && z > 27) h = lerp(h, outer(x, z), Math.max(sm(43, 52, z + (x + 50) * .5), sm(-51, -56, x) * sm(28, 41, z))); if (x > 74 && x < 95 && z < 2) h = lerp(outer(x, z), h, sm(-6, 1, z)); } else h = outer(x, z); return h * (1 - sm(-78, -91, z)) * (1 - sm(-116, -132, x)); }
// 운동장 테두리
export const FIELD = [[-27, 17], [-27.6, 30], [-27.8, 44], [-29, 54], [-27, 62], [-21, 68], [-12, 71.4], [4, 73.4], [24, 73.4], [38, 71], [48, 66.4], [54, 58], [55.2, 40], [55, 17]];
export const COURT = { x0: 57.2, x1: 73.4, z0: 28.5, z1: 57.5 };
// 길: [점들, 폭]
export const ROADS = [
  [[[137, 13], [128, 8.5], [113, 3], [97, -3.4], [80, -10.8], [62, -19.2], [47, -26.4], [40, -31.4], [37, -37], [38, -44], [50, -66], [56, -92]], 6.6],
  [[[-138, 45], [-100, 45.8], [-66, 48.6], [-56, 52], [-49, 57.4], [-41, 67], [-35.4, 80], [-29, 87], [-20, 90.8], [3, 93.8], [25, 92.4], [42, 89.4], [58, 82.4], [82, 71], [104, 58], [121, 42.4], [132, 28], [137, 13]], 6],
  [[[37, -43], [30, -40.4], [0, -36.8], [-25, -34], [-53, -31], [-63, -27], [-68, -20], [-72, -3], [-77, 8], [-84, 15], [-105, 29.4], [-138, 31]], 7],
  [[[137, 13], [150, -2], [178, -26]], 7], [[[137, 13], [147, 34], [158, 56], [172, 84]], 6.5],
  [[[-35.4, 80], [-41, 97], [-46, 125], [-48, 140]], 5], [[[-138, 69], [-110, 67.4], [-88, 69], [-70, 75], [-58, 82], [-41, 96.6]], 4.6],
  [[[42, 89.4], [45, 113], [48, 140]], 5], [[[-46, 124], [-18, 127], [20, 118], [45, 117], [70, 115], [82, 112], [90, 102], [106, 98], [112, 112], [116, 140]], 4.8],
  [[[-6, -94], [14, -80], [30, -73], [50, -66], [115, -53], [178, -42]], 8]
];
// 주차 줄: x0, z0, x1, z1, 깊이
export const PARK = [[-22, -24.6, -50, -23.6, 5], [16, -27, -16, -21.6, 4.8], [-59.4, -18, -61, 2, 4.8], [-52, -36.4, -18, -39.6, -4.6], [-14, -40.4, 14, -43, -4.8], [-49, -28.6, -20, -30.6, -.01], [-134, 32.6, -96, 32.6, 5]];
export function curve(p) { return new THREE.CatmullRomCurve3(p.map(q => new THREE.Vector3(q[0], 0, q[1])), false, 'centripetal'); }
export function makeGround(M, hi) {
  const W = AREA.x1 - AREA.x0, D = AREA.z1 - AREA.z0, k = (hi ? 4096 : 2048) / W, c = document.createElement('canvas'); c.width = Math.round(W * k); c.height = Math.round(D * k); const g = c.getContext('2d'), R = rng(4);
  const X = x => (x - AREA.x0) * k, Z = z => (z - AREA.z0) * k, path = (P, sp) => { g.beginPath(); const L = sp ? new THREE.SplineCurve(P.concat([P[0]]).map(q => new THREE.Vector2(...q))).getPoints(160).map(v => [v.x, v.y]) : P; L.forEach((p, i) => i ? g.lineTo(X(p[0]), Z(p[1])) : g.moveTo(X(p[0]), Z(p[1]))); g.closePath(); };
  const rect = (col, x0, z0, x1, z1) => { g.fillStyle = col; g.fillRect(X(x0), Z(z0), (x1 - x0) * k, (z1 - z0) * k); };
  const blot = (n, col, x0, z0, x1, z1, r0, r1, a) => { for (let i = 0; i < n; i++) { const x = X(x0 + R() * (x1 - x0)), z = Z(z0 + R() * (z1 - z0)), r = (r0 + R() * (r1 - r0)) * k, q = g.createRadialGradient(x, z, 0, x, z, r); q.addColorStop(0, `rgba(${col},${a * (.4 + R() * .6)})`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.fillRect(x - r, z - r, r * 2, r * 2); } };
  g.fillStyle = '#5d6a41'; g.fillRect(0, 0, c.width, c.height); blot(500, '78,92,48', AREA.x0, AREA.z0, AREA.x1, AREA.z1, 3, 12, .6); blot(300, '118,108,72', AREA.x0, AREA.z0, AREA.x1, AREA.z1, 1, 6, .5);
  // 마을 바닥
  for (const P of [[[-135, 34], [-58, 46], [-46, 58], [-30, 84], [0, 90], [42, 87], [104, 56], [134, 20], [175, 20], [175, 138], [-135, 138]], [[36, -60], [150, -48], [160, -14], [138, 8], [60, -20], [40, -34]], [[-70, -40], [30, -64], [36, -44], [20, -34], [-62, -24], [-72, -2], [-104, 28], [-135, 30], [-110, -10]]]) { g.fillStyle = '#8d8b84'; path(P); g.fill(); } blot(420, '70,70,66', -135, 40, 175, 138, 1, 5, .3); blot(160, '66,84,50', -110, -90, 175, -30, 1, 6, .5);
  for (const [x0, z0, x1, z1] of [[50, -52, 140, -46], [-60, 78, -30, 80]]) rect('#5d6a41', x0, z0, x1, z1);
  // 학교 안 포장
  g.fillStyle = '#76746f'; path([[-65, -18], [-60, -23], [-25, -25.4], [20, -33.4], [33, -31.4], [41, -25], [58, -12], [58, 6], [-34, 8.4], [-37, 42], [-46, 54], [-57, 46], [-76, 42], [-76, 26], [-73, 12], [-69, 5]]); g.fill(); rect('#87857f', -50, 0, 52, 8.6); rect('#807e79', -50, 40, -36, 52);
  g.fillStyle = '#7a7873'; path([[67, 2], [80, -8], [92, -2.4], [100, 3], [100, 8], [78, 10], [75.4, 14], [75.4, 58], [56, 58], [56, 17], [67, 17]]); g.fill(); rect('#8a8983', 56.4, 16.4, 67, 28); rect('#7f7d78', 101, 6, 105, 46);
  g.fillStyle = '#6a4c49'; path([[-77.4, 47], [-69, 47], [-70, 14], [-67.6, 6], [-72.4, 5], [-75.4, 14]]); g.fill(); g.fillStyle = '#6b6b6c'; path([[-66, -20], [-61, -25], [-25, -28], [18, -36], [34, -34], [33, -31], [20, -32], [-25, -24], [-60, -22], [-65, -10]]); g.fill();
  // 본관 동쪽 아스팔트 마당, 붉은 보행로와 흰 선·노란 점자길 (비탈 바닥은 아래에서 칠함)
  const eastYard = () => { g.fillStyle = '#5c5a56'; path([[47, -20], [60, -16], [67.6, -9], [67.6, -1], [58, 5.4], [50, 7]]); g.fill(); blot(80, '40,40,40', 50, -14, 67, 4, .5, 3, .25); blot(40, '140,120,90', 60, -10, 66.5, -6, .4, 1.6, .5); g.fillStyle = '#a5553a'; path([[46.4, -16.6], [49, -15], [51.6, -11], [52.2, -4], [54, .6], [58.6, 4.4], [53.6, 8.4], [50, 8.4], [50.2, -10.6], [47, -14.4]]); g.fill(); blot(60, '70,34,24', 50, -10, 57, 8, .2, 1.2, .35); g.lineJoin = 'round'; g.strokeStyle = '#e4e2da'; g.lineWidth = .16 * k; g.beginPath(); [[46.6, -17], [49.2, -15.3], [51.8, -11.2], [52.4, -4], [54.3, .4], [58.6, 4]].forEach((p, i) => i ? g.lineTo(X(p[0]), Z(p[1])) : g.moveTo(X(p[0]), Z(p[1]))); g.stroke(); g.strokeStyle = '#c99a45'; g.lineWidth = .34 * k; g.beginPath(); [[50.9, -9], [51.2, -3], [52.4, 1.8], [54.6, 5.2]].forEach((p, i) => i ? g.lineTo(X(p[0]), Z(p[1])) : g.moveTo(X(p[0]), Z(p[1]))); g.stroke(); };
  // 화단·숲 바닥
  for (const r of [[-31, 2.2, -12, 5], [.6, 2.2, 49, 5], [-37, 17, -28.4, 46]]) rect('#5a5236', ...r); g.fillStyle = '#4f5a34'; path([[54, 8], [58, 5], [67, -1], [67, -12], [77, -8], [75.6, 0], [72, 7], [69, 14], [64, 16], [56, 14]]); g.fill(); blot(120, '92,74,52', 54, -9, 74, 15, .4, 2, .5); eastYard(); g.fillStyle = '#54603a'; path([[105, 47], [118, 38], [130, 24], [130, 16], [108, 6]]); g.fill(); blot(220, '150,134,92', 105, 8, 128, 44, .5, 2.6, .55); blot(120, '96,72,50', 105, 8, 128, 44, .3, 1.4, .4);
  for (let i = 0; i < 0; i++) for (const x of [109, 115.4]) if (x < 112 || i < 7) { rect('#5b4632', x, 11 + i * 3, x + 4.8, 13 + i * 3); for (let k2 = 0; k2 < 12; k2++) rect(R() < .5 ? '#4d7a38' : '#6a9448', x + k2 * .4, 11.5 + i * 3, x + k2 * .4 + .26, 12.5 + i * 3); } // 텃밭
  // 운동장 모래
  g.save(); path([[-31, 16], [-30.4, 40], [-32, 56], [-30, 64], [-23, 71], [-13, 74.4], [4, 76.4], [25, 76.4], [40, 74], [50.6, 69], [56.6, 60], [57, 40], [57, 16]], true); g.fillStyle = '#9a835f'; g.fill(); g.restore();
  g.save(); path(FIELD, true); g.clip(); g.fillStyle = '#c4a67c'; g.fillRect(X(-40), Z(10), 100 * k, 70 * k); blot(160, '232,212,176', -32, 16, 56, 75, 4, 16, .5); blot(130, '176,150,112', -32, 16, 56, 75, 2, 10, .34); blot(700, '150,126,94', -32, 16, 56, 75, .15, .8, .3); blot(60, '236,218,186', 0, 28, 32, 58, 6, 16, .45);
  g.lineCap = 'round'; for (let i = 0; i < 90; i++) { const x = -20 + R() * 70, z = 20 + R() * 48, a = R() * 6.28, l = 4 + R() * 16; g.strokeStyle = `rgba(${R() < .5 ? '240,224,194' : '160,136,102'},.14)`; g.lineWidth = (.1 + R() * .5) * k; g.beginPath(); g.moveTo(X(x), Z(z)); g.quadraticCurveTo(X(x + Math.cos(a) * l * .5 + R() * 4), Z(z + Math.sin(a) * l * .5), X(x + Math.cos(a) * l), Z(z + Math.sin(a) * l)); g.stroke(); }
  const ln = (...p) => { g.beginPath(); p.forEach((q, i) => i ? g.lineTo(X(q[0]), Z(q[1])) : g.moveTo(X(q[0]), Z(q[1]))); g.stroke(); }, arc = (x, z, r, a, b) => { g.beginPath(); g.arc(X(x), Z(z), r * k, a, b); g.stroke(); };
  g.strokeStyle = 'rgba(250,246,236,.5)'; g.lineWidth = .11 * k; arc(48, 19, 8, .6, 3.3); arc(13, 44, 7.5, 0, 6.3); ln([13, 26], [13, 62]); ln([-26, 34], [-14, 34], [-14, 54], [-26, 54]); ln([54, 34], [42, 34], [42, 54], [54, 54]); g.restore();
  // 길
  const lines = ROADS.map(([P, w]) => [curve(P).getPoints(260), w]), st = (L, col, lw, f, dash) => { g.strokeStyle = col; g.lineWidth = lw * k; g.lineCap = 'butt'; g.lineJoin = 'round'; g.setLineDash(dash ? dash.map(d => d * k) : []); g.beginPath(); let on = 0; for (const v of L) { if (f && !f(v)) { on = 0; continue; } on ? g.lineTo(X(v.x), Z(v.z)) : g.moveTo(X(v.x), Z(v.z)); on = 1; } g.stroke(); g.setLineDash([]); };
  const off = (L, d) => L.map((v, i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; return { x: v.x - (b.z - a.z) / l * d, z: v.z + (b.x - a.x) / l * d }; });
  for (const [L, w] of lines) st(L, '#96938c', w + 2.2); for (const [L, w] of lines) st(L, '#55544f', w); blot(260, '30,30,32', -80, -46, 140, 95, .5, 4, .2); blot(200, '150,150,150', -80, -46, 140, 95, .5, 4, .1);
  const [A, B2, C2] = lines.map(l => l[0]); st(A, '#863a40', 6.2, v => v.x > 73 && v.x < 99); st(B2, '#863a40', 5.6, v => v.x > 97 && v.x < 108 || v.x > 41 && v.x < 50); st(lines[4][0], '#863a40', 6, v => v.z > 26 && v.z < 46); // 어린이 보호 구역의 붉은 길
  for (const [L, w] of [lines[0], lines[1]]) for (const s of [-1, 1]) st(off(L, s * (w / 2 - .35)), '#d8a83a', .13, v => Math.hypot(v.x - 137, v.z - 13) > 13, [5, 1.6]); st(C2, '#d9d5c8', .12, v => v.x < 25, [3, 3]);
  const hump = (L, w, x, z) => { let b = 0, m = 1e9; L.forEach((v, i) => { const d = Math.hypot(v.x - x, v.z - z); if (d < m && i) { m = d; b = i; } }); const p = L[b], q = L[b - 1], a = Math.atan2(p.z - q.z, p.x - q.x); g.save(); g.translate(X(p.x), Z(p.z)); g.rotate(a); g.scale(k, k); g.fillStyle = '#e8e4d8'; g.fillRect(-1.6, -w / 2 + .5, 3.2, w - 1); g.fillStyle = '#d9a22e'; for (let i = 0; i < 6; i++) { g.save(); g.beginPath(); g.rect(-1.6, -w / 2 + .5 + i * (w - 1) / 6, 3.2, (w - 1) / 12); g.fill(); g.restore(); } g.restore(); };
  for (const [i, x, z] of [[0, 71, -15], [0, 124, 6.6], [1, -18, 91], [1, -44, 63], [1, 52, 85.6], [2, -22, -34], [2, 19, -39], [4, 146, 31], [1, -76, 47.6]]) hump(lines[i][0], lines[i][1], x, z);
  for (const [x, z, a] of [[134, 21.5, -.32], [142.4, 22.8, .35]]) { g.save(); g.translate(X(x), Z(z)); g.rotate(a); g.scale(k, k); g.fillStyle = '#e6e4da'; for (let i = -3; i <= 3; i++) g.fillRect(i * 1 - .26, -1.7, .52, 3.4); g.restore(); }
  // 주차선
  g.strokeStyle = 'rgba(236,236,230,.85)'; g.lineWidth = .12 * k; const bays = (x0, z0, x1, z1, d) => { const L = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L; for (let t = 0; t <= L; t += 2.55) ln([x0 + ux * t, z0 + uz * t], [x0 + ux * t - uz * d, z0 + uz * t + ux * d]); ln([x0, z0], [x1, z1]); }; for (const b of PARK) bays(...b); g.strokeStyle = 'rgba(236,236,230,.6)'; ln([58, 18], [66, 18], [66, 27], [58, 27], [58, 18]); ln([62, 18], [62, 27]);
  // 건물 발치의 그늘 (바닥에 스민 어둠)
  g.filter = `blur(${1.1 * k}px)`; g.fillStyle = 'rgba(16,16,14,.62)'; for (const [x0, z0, x1, z1] of [[-50, -16, 50, 0], [-49, 7, -37.6, 41], [-70, 16, -59, 39], [76, 6, 103, 53]]) g.fillRect(X(x0), Z(z0), (x1 - x0) * k, (z1 - z0) * k); g.filter = 'none';
  const map = tx(c, true, hi ? 12 : 4); map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
  const s = hi ? 1 : 1.5, nx = Math.round(W / s), nz = Math.round(D / s), P = new Float32Array((nx + 1) * (nz + 1) * 3), U = new Float32Array((nx + 1) * (nz + 1) * 2), I = []; let i = 0;
  // 단의 모서리(z=10)와 스탠드 끝이 어긋나지 않도록 격자 줄을 맞춤
  const zs = Array.from({ length: nz + 1 }, (_, j) => { const z = AREA.z0 + D * j / nz; return Math.abs(z - EDGE) < s * .51 ? EDGE : z; });
  for (let j = 0; j <= nz; j++) for (let a = 0; a <= nx; a++, i++) { const x = AREA.x0 + W * a / nx, z = zs[j]; P[i * 3] = x; P[i * 3 + 1] = ground(x, z); P[i * 3 + 2] = z; U[i * 2] = a / nx; U[i * 2 + 1] = 1 - (z - AREA.z0) / D; if (j < nz && a < nx) { const q = i + nx + 1; I.push(i, q, i + 1, i + 1, q, q + 1); } }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('uv', new THREE.BufferAttribute(U, 2)); G.setIndex(I); G.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ map, roughness: .96 }); mat.onBeforeCompile = sh => { sh.uniforms.dt = { value: M.detail }; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform sampler2D dt;').replace('#include <map_fragment>', `#include <map_fragment>
      vec3 d1=texture2D(dt,vW.xz*.42).rgb,d2=texture2D(dt,vW.zx*.071).rgb; float gr=(d1.g-.5)*.34+(d1.r-.5)*.5+(d2.r-.5)*.5; diffuseColor.rgb*=1.+gr*.62;`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      float e=.004; vec2 q=vW.xz*.42; float h0=texture2D(dt,q).g+texture2D(dt,q).r*2.; vec2 gd=vec2(texture2D(dt,q+vec2(e,0.)).g+texture2D(dt,q+vec2(e,0.)).r*2.-h0,texture2D(dt,q+vec2(0.,e)).g+texture2D(dt,q+vec2(0.,e)).r*2.-h0); float fd=clamp(1.-length(vViewPosition)/60.,0.,1.); normal=normalize(normal-mat3(viewMatrix)*vec3(gd.x,0.,gd.y)*.55*fd);`); };
  const m = new THREE.Mesh(G, mat); m.receiveShadow = true; m.name = 'ground'; return m;
}
// 초록 다목적 코트 (농구 + 풋살)
export function makeCourt(hi) {
  const { x0, x1, z0, z1 } = COURT, W = x1 - x0, D = z1 - z0, k = hi ? 68 : 40, c = document.createElement('canvas'); c.width = W * k; c.height = D * k; const g = c.getContext('2d'), R = rng(8); g.scale(k, k); g.fillStyle = '#2f8a62'; g.fillRect(0, 0, W, D);
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${R() < .5 ? '20,70,48' : '110,180,140'},.07)`; g.beginPath(); g.arc(R() * W, R() * D, R() * 1.8, 0, 7); g.fill(); }
  g.fillStyle = '#35966b'; g.fillRect(1, 1, W - 2, D - 2); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${R() < .5 ? '14,50,34' : '190,230,205'},.09)`; g.fillRect(R() * W, R() * D, .02 + R() * .3, .02); }
  const L = (col, w, f) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); f(); g.stroke(); }, wh = 'rgba(244,246,240,.92)';
  L(wh, .06, () => { g.rect(1, 1, W - 2, D - 2); g.moveTo(1, D / 2); g.lineTo(W - 1, D / 2); g.moveTo(W / 2 + 1.8, D / 2); g.arc(W / 2, D / 2, 1.8, 0, 7); });
  for (const s of [0, 1]) { g.save(); if (s) { g.translate(W, D); g.rotate(Math.PI); } g.fillStyle = 'rgba(30,110,76,.75)'; g.fillRect(W / 2 - 2.45, 1, 4.9, 5.8); L(wh, .06, () => { g.rect(W / 2 - 2.45, 1, 4.9, 5.8); g.moveTo(W / 2 + 1.8, 6.8); g.arc(W / 2, 6.8, 1.8, 0, Math.PI); g.moveTo(W / 2 + 6.6, 1); g.lineTo(W / 2 + 6.6, 2.6); g.moveTo(W / 2 + 6.6, 2.6); g.arc(W / 2, 2.6, 6.6, 0, Math.PI); g.lineTo(W / 2 - 6.6, 1); }); L('rgba(248,232,120,.8)', .05, () => { g.moveTo(W / 2 + 5, 1); g.arc(W / 2, 1, 5, 0, Math.PI); }); g.restore(); }
  L('rgba(248,232,120,.7)', .05, () => { g.rect(4, D / 2 - 9, W - 8, 18); g.moveTo(4, D / 2 - 3); g.lineTo(W - 4, D / 2 - 3); g.moveTo(4, D / 2 + 3); g.lineTo(W - 4, D / 2 + 3); });
  const t = tx(c, true, hi ? 12 : 4), m = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: t, roughness: .62 })); m.position.set((x0 + x1) / 2, .05, (z0 + z1) / 2); m.receiveShadow = true; m.name = 'court'; return m;
}
