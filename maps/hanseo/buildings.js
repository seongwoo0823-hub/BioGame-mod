// 건물: 본관·별관·서관·지산관(체육관)·이웃 아파트와 집
import * as THREE from 'three'; import { TOP, ground } from './site.js'; import { rng } from './tex.js'; import { plateQ } from './detail.js';
const R = rng(31), PI = Math.PI;
// 창 하나: 유리 + 틀 + 세로대 + 아래 안전대
export function win(K, u0, u1, v0, v1, z, o = {}) {
  const f = o.f || 'frame', t = o.t || .06, n = o.n ?? 1, k = R() * 8 | 0, w = u1 - u0; K.quad('glass', [u0, v0, z], [u1, v0, z], [u1, v1, z], [u0, v1, z], [k / 8 + .003, .01, (k + 1) / 8 - .003, .01, (k + 1) / 8 - .003, .99, k / 8 + .003, .99], .8 + R() * .3);
  K.box(f, u0, v0, z, u1, v0 + t, z + .07, 'b'); K.box(f, u0, v1 - t, z, u1, v1, z + .07, 'b'); K.box(f, u0, v0, z, u0 + t, v1, z + .07, 'b'); K.box(f, u1 - t, v0, z, u1, v1, z + .07, 'b');
  for (let i = 1; i <= n; i++) { const x = u0 + w * i / (n + 1); K.box(f, x - t * .45, v0, z, x + t * .45, v1, z + .055, 'bud'); }
  if (o.tr) K.box(f, u0, v0 + (v1 - v0) * o.tr - t * .4, z, u1, v0 + (v1 - v0) * o.tr + t * .4, z + .055, 'b');
  if (o.rail) for (let i = 1; i <= 3; i++) K.box(f, u0, v0 + i * .22, z + .1, u1, v0 + i * .22 + .025, z + .125, 'lr');
}
// 창이 줄지어 난 벽. 지금 위치에서 x가 오른쪽, z가 바깥쪽.
export function facade(K, o) {
  const { W, floors, bays, wall, depth = .28, pier = .7, top = 0 } = o, bw = W / bays; let y = 0;
  floors.forEach((f, fi) => { const s = y + f.sill, e = s + f.wh, h = y + f.h; if (o.cut && !fi) { K.box(wall, 0, y, -depth, o.cut[0], s, 0, 'b'); K.box(wall, o.cut[1], y, -depth, W, s, 0, 'b'); } else K.box(wall, 0, y, -depth, W, s, 0, 'b' + (fi ? 'd' : '')); K.box(wall, 0, e, -depth, W, h, 0, 'b');
    for (let b = 0; b <= bays; b++) { const x = b * bw, a = Math.max(0, x - pier / 2), c = Math.min(W, x + pier / 2); if (o.cut && !fi && x > o.cut[0] - .2 && x < o.cut[1]) continue; K.box(wall, a, s, -depth, c, e, 0, 'bud'); }
    for (let b = 0; b < bays; b++) { const a = b * bw + pier / 2, c = (b + 1) * bw - pier / 2, q = o.skip && o.skip(b, fi); if (q === 3) continue; if (q) { K.box(wall, a, s, -depth, c, e, q === 2 ? 0 : -.02, 'budlr'); } else win(K, a, c, s, e, -depth + .02, f.win || o.win); }
    if (o.lintel) K.box(o.lintel, 0, e, 0, W, e + .16, .07, 'b'); if (o.sillB) K.box(o.sillB, 0, s - .12, 0, W, s, .09, 'b'); if (o.band) K.box(o.band, 0, y - .12, 0, W, y + .12, .05, 'b'); y = h; });
  if (top) K.box(wall, 0, y, -depth, W, y + top, 0, 'b'); if (o.joint) for (let b = 1; b < bays; b++) K.box(o.joint, b * bw - .04, 0, 0, b * bw + .04, y + top, .035, 'b');
  return y + top;
}
const rep = (n, f) => Array.from({ length: n }, () => f);
// 지붕 둘레 턱
function rim(K, P, y, h, t, k) { P.forEach((p, i) => { const q = P[(i + 1) % P.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); K.push(p[0], y, p[1], -Math.atan2(q[1] - p[1], q[0] - p[0])); K.box(k, -t / 2, 0, -t / 2, l + t / 2, h, t / 2); K.pop(); }); }
const letters = (K, k, u0, v0, w, h, r, z, layers = 4) => { const [x, y, a, b] = r, U = [x / 2048, 1 - (y + b) / 1024, (x + a) / 2048, 1 - y / 1024]; for (let i = 0; i < layers; i++) K.quad(k, [u0, v0, z + i * .035], [u0 + w, v0, z + i * .035], [u0 + w, v0 + h, z + i * .035], [u0, v0 + h, z + i * .035], [U[0], U[1], U[2], U[1], U[2], U[3], U[0], U[3]], i === layers - 1 ? 1 : .55); };
const LET = [294, 579, 877, 1169, 1462, 1753]; // 글자 그림에서 각 글자의 가운데
const acs = (K, u, y, z) => { K.box('white2', u, y, z, u + .9, y + .75, z + .34); K.cyl('dark', 0, 0, 0, 0, .001, .001, 3, false); K.push(u + .4, y + .37, z + .345); K.geo('dark', new THREE.CircleGeometry(.27, 14)); K.pop(); };

export function mainHall(K) { // 사진 기준: 현관 층 + 위 세 층, 창 20칸, 글자는 창 한 칸에 하나씩
  const F = 3.6, N = 4, fl = { h: F, sill: 1, wh: 1.8, win: { n: 3, rail: 1 } }, H = N * F + 2.1; K.push(0, TOP, 0);
  K.push(-50, 0, 0); facade(K, { W: 100, floors: rep(N, fl), bays: 20, wall: 'brick', pier: .66, top: 2.1, lintel: 'white', joint: 'frame2', skip: (b, f) => f === 0 && (b === 8 || b === 9) && 3, cut: [39.1, 49.1] }); K.pop();
  for (let b = 0; b < 20; b++) { if (b === 8 || b === 9) continue; const x = -50 + b * 5; const e = b === 7 ? 3.7 : 4.7; for (let u = .45; u < e; u += .17) K.box('frame', x + u - .012, .85, .1, x + u + .012, 2.9, .125, 'ud'); for (const y of [.9, 1.85, 2.8]) K.box('frame', x + .4, y, .09, x + e - .08, y + .035, .135, 'lr'); } // 1층 방범창
  for (let i = 0; i < 6; i++) { const cx = -22.5 + i * 5; K.push(cx - 1.1, 0, 0); letters(K, 'sign', 0, N * F + .32, 2.2, 1.42, [LET[i] - 118, 0, 236, 200], .05, 6); K.pop(); }
  K.box('navy', -27.6, N * F + .4, .02, -25.9, N * F + 1.7, .12); K.box('gold', -27.45, N * F + .55, .12, -26.75, N * F + 1.1, .15); K.box('green', -26.8, N * F + 1, .12, -26.1, N * F + 1.55, .16);
  // 동쪽 끝: 은색 금속판 벽과 학교 이름
  K.push(50, 0, 0, PI / 2); K.box('panelW', 0, 0, -.3, 10.5, H, .12, 'b'); letters(K, 'signDark', 2, N * F + .5, 7.6, .74, [70, 0, 1910, 200], .14, 2); K.pop();
  K.push(-50, 0, -16.5, -PI / 2); K.box('panel', 0, 0, -.3, 16.5, H, .05, 'b'); for (const f of [2, 3]) win(K, 7.4, 9.8, f * F + .9, f * F + 2.4, .08, { n: 1 }); win(K, 2.2, 6, 1, 2.7, .08, { n: 2 }); win(K, 11.4, 14.4, 1, 2.6, .08, { n: 2 }); K.box('dark', 8, 0, .06, 10.4, 2.3, .1); for (let i = 0; i < 8; i++) { const a = PI * i / 8, c = PI * (i + 1) / 8; K.quad('skyl', [9.2 + Math.cos(a) * 1.4, 2.5 + Math.sin(a) * .9, 1.5], [9.2 + Math.cos(a) * 1.4, 2.5 + Math.sin(a) * .9, 0], [9.2 + Math.cos(c) * 1.4, 2.5 + Math.sin(c) * .9, 0], [9.2 + Math.cos(c) * 1.4, 2.5 + Math.sin(c) * .9, 1.5]); } K.pop();
  // 북쪽 (뒤쪽) 벽들
  const back = (x0, x1, z, b) => { K.push(x1, 0, z, PI); facade(K, { W: x1 - x0, floors: rep(N, { h: F, sill: 1, wh: 1.7, win: { n: 2 } }), bays: b, wall: 'panel', pier: 1.7, depth: .2, top: 2.1, skip: (i, f) => f === 0 && i % 5 === 2 }); K.pop(); };
  back(-50, -10, -16.5, 10); back(-10, 10, -11, 5); back(10, 46, -16, 9); back(46, 50, -10.5, 1); K.push(-10, 0, -11, PI / 2); K.box('panel', 0, 0, -.2, 5.5, H, 0, 'b'); K.pop(); K.push(10, 0, -16, -PI / 2); K.box('panel', 0, 0, -.2, 5, H, 0, 'b'); K.pop(); K.push(46, 0, -10.5, PI / 2); K.box('panel', 0, 0, -.2, 5.5, H, 0, 'b'); K.pop();
  const P = [[-50, 0], [50, 0], [50, -10.5], [46, -10.5], [46, -16], [10, -16], [10, -11], [-10, -11], [-10, -16.5], [-50, -16.5]]; K.poly('panel', P.map(p => [p[0] * .998, p[1] * .985 - .1]), H - 1, H - .75, 'roofTeal', H - .75); rim(K, P, H - .4, .62, .42, 'white2'); K.box('white', -30.3, H - .75, -16.3, -29.7, H - .3, -.3); K.box('white', 10, H - .75, -10.9, 45.8, H + .4, -10.6);
  // 옥상: 둥근 천창, 물탱크, 실외기
  { const g = new THREE.CylinderGeometry(2.3, 2.3, 15, 20, 1, false, 0, PI); g.rotateZ(PI / 2); g.rotateX(-PI / 2 + PI / 2); K.push(20.5, H - .2, -8); K.box('white2', -7.6, -.6, -2.5, 7.6, .05, 2.5); for (let i = 0; i < 12; i++) { const a = PI * i / 12, b = PI * (i + 1) / 12; K.quad('skyl', [-7.5, Math.sin(a) * 2.3, Math.cos(a) * 2.3], [7.5, Math.sin(a) * 2.3, Math.cos(a) * 2.3], [7.5, Math.sin(b) * 2.3, Math.cos(b) * 2.3], [-7.5, Math.sin(b) * 2.3, Math.cos(b) * 2.3]); } for (const s of [-7.5, 7.5]) { const c = new THREE.CircleGeometry(2.3, 20, 0, PI); K.push(s, 0, 0, s > 0 ? PI / 2 : -PI / 2); K.geo('skyl', c); K.pop(); } for (let x = -7.5; x <= 7.6; x += 1.5) for (let i = 0; i < 12; i++) { const a = PI * i / 12, b = PI * (i + 1) / 12; K.rod('frame', [x, Math.sin(a) * 2.33, Math.cos(a) * 2.33], [x, Math.sin(b) * 2.33, Math.cos(b) * 2.33], .04, 4); } K.pop(); }
  K.box('blue', 4.4, 0, -14, 8.8, H - 1, -11); K.box('roofTeal', 4.3, H - 1, -14.1, 8.9, H - .8, -11); for (let i = 0; i < 16; i++) acs(K, -46 + i * 2.2 + (i > 7 ? 24 : 0), H - .75, -2.2 - (i % 2) * .8); for (const x of [-38, -33, 34, 41]) K.cyl('steel', x, H - .75, H + .5, -13, .28, .28, 12);
  // 현관: 벽돌 이마에 흰 갓, 흰 보가 드러난 천장, 거친 회색 돌기둥
  K.push(-5.8, 0, 0); K.box('brick', -6, 3.75, 0, 6, 4.75, 7.2); K.box('white', -6.15, 4.75, -.1, 6.15, 4.95, 7.35); K.box('roofW', -5.8, 4.95, .1, 5.8, 5, 7); K.box('white2', -5.9, 3.5, 0, 5.9, 3.76, 7.1, 'u'); for (let i = 0; i < 4; i++) K.box('white', -5.8 + i * 3.77, 3.2, 0, -5.5 + i * 3.77, 3.5, 7.05); K.box('white', -5.8, 3.2, 6.75, 5.8, 3.5, 7.05);
  for (const x of [-6.15, 5.05]) { K.box('blockG', x, 0, 5.7, x + 1.1, 3.75, 7.1); K.box('blockG', x + .2, 0, .02, x + .9, 3.5, .7); } K.box('stepG', -5.6, -.02, .02, 5.6, .1, 7.2, 'd');
  K.box('dark', -4.9, 2.85, .02, 4.9, 3.5, .06); for (const [a, b] of [[-4.9, -.35], [.35, 4.9]]) { K.box('white2', a - .1, .1, .02, a, 3.5, .16); K.box('white2', b, .1, .02, b + .1, 3.5, .16); for (let i = 0; i < 3; i++) { const w = (b - a) / 3, u = a + i * w; if (i === 1) { win(K, u + .02, u + w - .02, 2.3, 2.85, .05, { n: 0, f: 'steel', t: .06 }); continue; } win(K, u + .02, u + w - .02, .12, 2.85, .05, { n: 0, f: 'steel', t: .06, tr: .8 }); K.box('steel', u + w * .5, .95, .13, u + w * .5 + .05, 1.6, .18); } } K.pop();
  for (const x of [-49.4, -30, 15, 35]) K.rod('pipe', [x, 0, .12], [x, H - .5, .12], .07, 8);
  K.hit(-12, 5.7, -10.8, 7.1); K.hit(-.8, 5.7, .4, 7.1); K.pop();
}
export function annex(K) {
  K.push(-7.5, 0, 0);
  const F = 3.3, H = 5 * F + 1, fl = { h: F, sill: .95, wh: 1.55, win: { n: 2, rail: 1 } };
  // 별관 몸통
  K.push(-30, 0, 41, PI / 2); facade(K, { W: 24, floors: rep(5, fl), bays: 6, wall: 'brick', pier: .9, top: 1, lintel: 'white', band: 'bandO' }); K.pop();
  K.push(-42, 0, 17, -PI / 2); facade(K, { W: 24, floors: rep(5, fl), bays: 6, wall: 'brick', pier: .9, top: 1, lintel: 'white' }); K.pop();
  K.push(-42, 0, 41); K.box('brick', 0, 0, -.3, 12, H, 0, 'b'); for (const x of [1, 3.8, 8.2, 11]) K.box('pipe', x - .22, 0, 0, x + .22, H + .1, .35, 'b'); for (let f = 0; f < 5; f++) win(K, 5.2, 6.8, f * F + 1, f * F + 2.4, .02, { n: 1 }); K.pop();
  K.poly('brick', [[-42, 17], [-30, 17], [-30, 41], [-42, 41]].map(p => [p[0] + (p[0] < -36 ? .3 : -.3), p[1] + (p[1] < 20 ? 0 : -.3)]), H - .8, H - .6, 'roof', H - .6); rim(K, [[-42, 17], [-30, 17], [-30, 41], [-42, 41]], H - .3, .5, .35, 'white2');
  for (let i = 0; i < 5; i++) acs(K, -38 + i * 1.3, H - .6, 36 + (i % 2)); for (let i = 0; i < 3; i++) K.box('steel', -39, H - .6, 27 + i * 2, -33.5, H + .3, 27.6 + i * 2);
  // 계단탑
  const h = 21; K.push(-26.6, 0, 17, PI / 2); K.box('brick', 0, 0, -.3, 10.5, h, 0, 'b'); for (let f = 1; f < 6; f++) { K.box('bandO', 0, f * F - .3, 0, 10.5, f * F - .1, .05, 'b'); for (const u of [1.4, 6.8]) { K.box('white', u - .15, f * F + 2.05, 0, u + 1.55, f * F + 2.22, .14, 'b'); win(K, u, u + 1.4, f * F + .85, f * F + 2.05, .02, { n: 1, rail: 1 }); } } K.pop();
  K.push(-26.6, 0, 6.5, PI); K.box('brick', 0, 0, -.3, 15.6, h, 0, 'b'); K.pop(); K.push(-42.2, 0, 6.5, -PI / 2); K.box('brick', 0, 0, -.3, 10.5, h, 0, 'b'); for (let f = 2; f < 6; f++) win(K, 1.4, 8.6, f * F + .9, f * F + 2.2, .02, { n: 1 }); K.pop(); K.push(-42.2, 0, 17); K.box('brick', 0, 0, -.3, 15.6, h, 0, 'b'); K.pop();
  const T = [[-42.2, 6.5], [-26.6, 6.5], [-26.6, 17], [-42.2, 17]]; K.poly('brick', T.map(p => [p[0] * .995, p[1] * 1.0]), h - .8, h - .6, 'roof', h - .6); rim(K, T, h - .3, .5, .35, 'white2'); K.box('white', -40, h - .6, 8, -35, h + 1.8, 12); K.box('roof', -40.2, h + 1.8, 7.8, -34.8, h + 1.95, 12.2);
  // 본관으로 건너가는 초록 지붕 계단
  { const y0 = 13.3, y1 = 15.3, z0 = 2, z1 = -7.4, x0 = -34.4, x1 = -32; K.quad('conc', [x1, y0, z0], [x1, y1, z1], [x1, y1 + 1.1, z1], [x1, y0 + 1.1, z0]); K.quad('conc', [x0, y1, z1], [x0, y0, z0], [x0, y0 + 1.1, z0], [x0, y1 + 1.1, z1]); K.quad('conc', [x0, y0 - .3, z0], [x0, y1 - .3, z1], [x1, y1 - .3, z1], [x1, y0 - .3, z0]); for (let i = 0; i < 8; i++) { const a = PI * i / 8, c = PI * (i + 1) / 8, m = (x0 + x1) / 2, p = (t, y) => [m + Math.cos(t) * 1.3, y + 2.2 + Math.sin(t) * .8], [ax, ay] = p(a, y0), [bx, by] = p(c, y0), d = y1 - y0; K.quad('skyl', [ax, ay, z0], [ax, ay + d, z1], [bx, by + d, z1], [bx, by, z0]); K.quad('skyl', [bx, by, z0], [bx, by + d, z1], [ax, ay + d, z1], [ax, ay, z0]); } for (const x of [x0, x1]) for (let i = 0; i <= 5; i++) { const t = i / 5, z = z0 + (z1 - z0) * t, y = y0 + (y1 - y0) * t; K.rod('frame', [x, y + 1, z], [x, y + 2.3, z], .04, 5); } }
  K.hit(-42.2, 6.5, -26.6, 17); K.hit(-42, 17, -30, 41);
  // 남쪽 끝 작은 창고
  K.push(-39, 0, 41.2); K.box('brick', 0, 0, 0, 6, 3, 5); K.box('metal', -.4, 3, -.4, 6.4, 3.25, 5.5); K.box('dark', 1.6, 0, 5, 4.4, 2.3, 5.06); K.hit(0, 0, 6, 5); K.pop();
  K.push(-30, 0, 41, PI / 2); plateQ(K, 'clock', 17.6, 15.6, 18.7, 16.7, .1); K.box('greenD', 20.6, 0, .02, 23.4, 2.5, .08); win(K, 20.8, 23.2, .05, 2.35, .09, { n: 1, f: 'steel', t: .07 }); K.box('white2', 18, 1.1, .02, 20, 2.4, .06); K.pop();
  for (let i = 0; i < 10; i++) { const a = PI * .5 * i / 10, c = PI * .5 * (i + 1) / 10, p = t => [-29.9 + Math.sin(t) * 2.6, 2.6 + Math.cos(t) * .7]; const [ax, ay] = p(a), [cx, cy] = p(c); K.quad('awn2', [ax, ay, 23], [cx, cy, 23], [cx, cy, 17.2], [ax, ay, 17.2]); K.quad('under', [ax, ay - .02, 17.2], [cx, cy - .02, 17.2], [cx, cy - .02, 23], [ax, ay - .02, 23]); } for (const z of [17.4, 20.1, 22.8]) K.rod('steel', [-27.4, 0, z], [-27.4, 2.65, z], .045, 8);
  for (let z = 24; z < 40.8; z += .22) K.box('white2', -29.55, .1, z, -29.5, 1.1, z + .1); for (const y of [.3, .85]) K.box('white2', -29.52, y, 24, -29.47, y + .07, 40.9); K.pop();
}
export function westHall(K) { // 은색 패널에 띠창이 난 서쪽 건물 (영상의 후문 옆 건물)
  const F = 3.5, n = 5, y0 = -.8, H = n * F + 1.2, x0 = -70, x1 = -59.6, z0 = 19, z1 = 38.6; K.push(0, y0, 0);
  const side = (x, z, r, W, b) => { K.push(x, 0, z, r); let y = 0; for (let f = 0; f < n; f++) { const s = f * F + 1.35, e = s + 1.3; K.box('silver', 0, y, -.25, W, s, 0, 'b'); K.box('slate', 0, s - .35, 0, W, s - .12, .03, 'b'); K.box('silver', 0, s, -.25, .8, e, 0, 'bud'); K.box('silver', W - .8, s, -.25, W, e, 0, 'bud'); for (let i = 0; i < b; i++) { const a = .8 + (W - 1.6) * i / b; win(K, a, a + (W - 1.6) / b, s, e, -.14, { n: 1, f: 'slate', t: .05, tr: .3 }); K.quad('teal', [a, s, -.1], [a + (W - 1.6) / b, s, -.1], [a + (W - 1.6) / b, e, -.1], [a, e, -.1]); } y = e; } K.box('silver', 0, y, -.25, W, H, 0, 'b'); K.pop(); };
  side(x1, z1, PI / 2, z1 - z0, 6); side(x0, z0, -PI / 2, z1 - z0, 6); side(x0, z1, 0, x1 - x0, 3); K.box('silver', x0, 0, z0 - .1, x1, H, z0, 'f'); const P = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; K.poly('silver', P.map(p => [p[0] + (p[0] < -65 ? .3 : -.3), p[1] + (p[1] < 25 ? .3 : -.3)]), H - .8, H - .6, 'roof', H - .6); rim(K, P, H - .2, .45, .3, 'white2'); for (const z of [22, 28.5, 35]) for (const s of [-1, 1]) K.rod('steel', [s < 0 ? x0 - .12 : x1 + .12, 0, z], [s < 0 ? x0 - .12 : x1 + .12, H, z], .08, 8);
  // 북쪽 계단탑: 창 없는 패널 벽이 비스듬히 솟음
  K.poly('silver', [[-66.4, 15.4], [-59.4, 16], [-59.4, 19.2], [-66.4, 19.2]], 0, H + 3.6, 'roof'); K.box('silver', -70, 0, 16.6, -66.4, H - 4, 19.2); K.push(-63, 0, 15.6, PI); K.box('dark', -1, 5.2, -.2, 1.2, 7.6, .16, 'b'); K.box('silver', -1.6, 7.7, 0, 1.8, 8, 1.5); K.pop();
  K.box('silver', -74, 0, 28, -70, 5.6, 41.2); K.box('roof', -74.1, 5.6, 27.9, -69.9, 5.8, 41.3); K.box('silver', -70, 0, 38.6, -62, 4.6, 41.2); K.box('concD', -70, 4.6, 38.6, -62, 4.8, 41.2); K.push(-74, 0, 41.2); win(K, .5, 4, 1.1, 2.7, .03, { n: 1, f: 'slate' }); K.box('white', 5, 0, .01, 10, 3, .06); for (let i = 1; i < 12; i++) K.box('steel', 5, i * .25, .06, 10, i * .25 + .02, .08); K.pop();
  for (let i = 0; i < 11; i++) K.box('steel', -59.2, H - 1, 20 + i * 1.7, -57.6, H - .2, 20.6 + i * 1.7); K.rod('steel', [-57.6, H - .6, 20], [-57.6, H - .6, 38], .06); K.pop(); K.hit(x0, 15.4, x1, z1); K.hit(-74, 28, -62, 41.2);
}
export function gym(K) {
  const x0 = 76, x1 = 103, z0 = 12, z1 = 46.5, E = 12.2, C = 16.6, n = 28, cx = 89.5;
  const prof = Array.from({ length: n + 1 }, (_, i) => { const t = i / n * 2 - 1; return [cx + t * 14.2, C - (C - E) * t * t]; });
  for (let i = 0; i < n; i++) { const [a, ya] = prof[i], [b, yb] = prof[i + 1]; K.quad('metal', [a, ya, z1 + .7], [b, yb, z1 + .7], [b, yb, z0 - .5], [a, ya, z0 - .5], [35.7, i * 1.06, 35.7, i * 1.06 + 1.06, 0, i * 1.06 + 1.06, 0, i * 1.06]); K.quad('pipe', [a, ya - .55, z1 + .7], [b, yb - .55, z1 + .7], [b, yb, z1 + .7], [a, ya, z1 + .7]); K.quad('pipe', [b, yb - .55, z0 - .5], [a, ya - .55, z0 - .5], [a, ya, z0 - .5], [b, yb, z0 - .5]);
    const q = v => Math.min(x1, Math.max(x0, v)); K.quad('stone', [q(a), 0, z1], [q(b), 0, z1], [q(b), yb - .3, z1], [q(a), ya - .3, z1], [a, 0, b, 0, b, yb, a, ya]); const y0 = a > 88.4 && b < 93.7 ? 8.33 : 0; K.quad('stone', [q(b), y0, z0], [q(a), y0, z0], [q(a), ya - .3, z0], [q(b), yb - .3, z0], [-b, y0, -a, y0, -a, ya, -b, yb]); }
  for (const s of [-1, 1]) K.box('pipe', cx + s * 14.2 - .15, E - .6, z0 - .5, cx + s * 14.2 + .15, E + .05, z1 + .7);
  for (const z of [15.6, 28.6, 41.2]) { K.box('dark', cx - .5, C - .1, z - .7, cx + .5, C + .55, z + .7); }
  // 양옆: 큰 석판 기둥이 위층을 받치고 아래 두 층은 안으로 들어감, 맨 위에 짙은 틀의 띠창. 운동장(서쪽)은 회색 판, 동쪽은 둥근 기둥
  const side = (x, z, r, D, k, west) => { const W = z1 - z0, b = W / 5; K.push(x, 0, z, r); K.box(k, 0, 0, D - .2, W, .9, D, 'b'); K.box(k, 0, 2.55, D - .2, W, 3.7, D, 'b'); K.box(k, 0, 5.4, D - .2, W, 6, D, 'b'); K.box('conc', 0, .02, D, W, .08, .3, 'd'); K.box('under', 0, 5.9, D, W, 6, .02, 'u');
    if (west) { K.box('white', 0, 5.86, -.2, W, 6.06, .5); for (let v = 0; v < W - .1; v += .46) K.quad('white', [v, 5.74, .5], [v + .23, 5.86, .5], [v + .46, 5.74, .5], [v + .23, 6, .5]); } else K.box('split', 0, 6, -.2, W, 6.6, .14, 'b');
    K.box(k, 0, west ? 6.06 : 6.6, -.2, W, 9.1, 0, 'b'); K.box(west ? 'white' : 'split', 0, west ? 9.25 : 9.1, -.2, W, 9.45, .12, 'b'); if (west) K.box(k, 0, 9.1, -.2, W, 9.25, 0, 'b'); K.box(k, 0, 11.75, -.2, W, E, 0, 'b'); for (const u of [0, W]) K.box(k, u ? W - .3 : 0, 0, D, u ? W : .3, 6, 0, 'ud');
    for (let i = 0; i < 5; i++) { const u = i * b; for (const [y0, y1] of [[.9, 2.55], [3.7, 5.4]]) { for (const [p, q] of [[0, .55], [b / 2 - .3, b / 2 + .3], [b - .55, b]]) K.box(k, u + p, y0, D - .2, u + q, y1, D, 'bud'); for (const [p, q] of [[.55, b / 2 - .3], [b / 2 + .3, b - .55]]) { win(K, u + p, u + q, y0, y1, D - .14, { n: 1, f: 'dark', t: .05 }); if (west ? y0 > 2 : y0 < 2) { for (let v = p + .1; v < q; v += .16) K.box('dark', u + v, y0 - .05, D + .06, u + v + .025, y1 + .05, D + .085, 'ud'); for (const y of [.2, .85, 1.45]) K.box('dark', u + p, y0 + y, D + .04, u + q, y0 + y + .035, D + .1); } } }
      for (const [p, q] of [[0, .5], [b / 2 - .28, b / 2 + .28], [b - .5, b]]) K.box(k, u + p, 9.45, -.2, u + q, 11.75, 0, 'bud'); for (const [p, q] of [[.5, b / 2 - .28], [b / 2 + .28, b - .5]]) { win(K, u + p, u + q, 9.45, 11.75, -.14, { n: 3, f: 'dark', t: .07, tr: .5 }); K.box(k, u + p - .1, 11.72, 0, u + q + .1, 11.85, .14, 'b'); } }
    for (let i = 0; i <= 5; i++) { const u = Math.min(W - .6, Math.max(.6, i * b)); west ? K.box(k, u - .55, 0, -.8, u + .55, 5.86, .2) : K.cyl(k, u, 0, 6, -.55, .5, .5, 20); K.rod('pipe', [u + .2, west ? 6 : 0, .1], [u + .2, E - .3, .16], .06, 8); K.hit(u - .55, -1.05, u + .55, west ? .2 : -.05, 0, 6); } K.pop(); };
  side(x1, z1, PI / 2, -2.2, 'stone'); side(x0, z0, -PI / 2, -1.6, 'panel', true);
  K.hit(x0 + 1.4, z0, x1 - 2.1, z1, -5, 5.5); K.hit(x0, z0, x0 + .4, z1, 5.6, 60); K.hit(x1 - .3, z0, x1, z1, 5.6, 60);
  // 남쪽 붉은 벽돌 부속동 + 둥근 기둥이 받친 석재 모서리
  const s0 = 46.5, s1 = 53.4, a0 = 77, a1 = 100, h = 11; const fl = { h: 3.4, sill: .9, wh: 1.7, win: { n: 1 } }; K.push(a0, 0, s1); facade(K, { W: a1 - a0, floors: rep(3, fl), bays: 5, wall: 'brickRed', pier: 1.4, top: .8, band: 'white', skip: (b, f) => f === 0 && b === 2 }); K.box('stone', 8, 0, 0, 11, 3, .5); win(K, 8.4, 10.6, .05, 2.6, .52, { n: 1, f: 'dark' }); for (const y of [3.4, 6.8]) { K.box('white', 0, y - .14, 0, 7, y + .14, 1.5); for (let i = 0; i <= 14; i++) K.box('frame', i * .5 - .02, y + .14, 1.4, i * .5 + .02, y + 1.1, 1.44); K.box('frame', 0, y + 1.08, 1.38, 7, y + 1.14, 1.46); } K.pop();
  K.push(a1, 0, s1, PI / 2); facade(K, { W: 6.9, floors: rep(3, fl), bays: 2, wall: 'brickRed', pier: 1.4, top: .8, band: 'white' }); K.pop(); K.push(a0, 0, s0, -PI / 2); facade(K, { W: 6.9, floors: rep(3, fl), bays: 2, wall: 'brickRed', pier: 1.4, top: .8, band: 'white' }); K.pop();
  const P = [[a0, s0], [a1, s0], [a1, s1], [a0, s1]]; K.poly('brickRed', P.map(p => [p[0] + (p[0] < 90 ? .2 : -.2), p[1] + (p[1] > 50 ? -.2 : 0)]), h - .8, h - .6, 'roof', h - .6); rim(K, P, h - .25, .5, .35, 'white2'); K.box('white', 84, h - .6, 48, 90, h + 1, 50.4); K.hit(a0, s0, a1, s1, -5, 5.5);
  // 서쪽 벽 모서리의 분홍 돛 모양 판
  { const c = []; for (let i = 0; i <= 12; i++) { const t = i / 12, u = 1 - t; c.push([u * u * 54 + 2 * u * t * 51.4 + t * t * 51.8, u * u * 11 + 2 * u * t * 9.6 + t * t * 5.4]); } const P2 = [[50.6, 12.2], [54, 15], ...c], x = a0 - .5, C = [51.8, 11.4]; P2.forEach((p, i) => { const q = P2[(i + 1) % P2.length]; K.quad('pinkP', [x, p[1], p[0]], [x, q[1], q[0]], [x, C[1], C[0]], [x, C[1], C[0]]); }); for (const [y, z] of [[10, 51.6], [7.6, 51.7]]) K.rod('steel', [a0, y, z], [x, y, z], .05, 6); K.rod('steel', [x, 5.6, 53.9], [x, 15, 53.9], .07, 8); K.rod('steel', [a0, 9.5, 53.3], [x, 9.5, 53.9], .05, 6); }
  K.box('plaster', 80.6, 0, 53.4, 91, 3.6, 57.4); K.box('concD', 80.3, 3.6, 53.4, 91.3, 3.9, 57.8); K.hit(80.6, 53, 91, 57.4);
}
export function jisan(K) { // 정문을 바라보는 지산관 (북쪽 정면, 둥근 석재 벽)
  const H = 15.6, A = [], bz = (a, b, c, d, n) => { for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; A.push([0, 1].map(k => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k])); } };
  A.push([99.6, 12.4], [99.6, 4], [95.8, 4], [95.8, 5.8]); bz([88.4, 5.8], [87.4, 4.2], [85.6, 3.4], [83.4, 3.8], 12); bz([83.4, 3.8], [80.8, 4.4], [79.6, 6.4], [79.6, 9], 10); A.push([79.6, 12.4]); const P = A.filter((p, i) => !i || Math.hypot(p[0] - A[i - 1][0], p[1] - A[i - 1][1]) > .01);
  const rec = (p, q) => Math.abs(p[1] - 5.8) < .01 && Math.abs(q[1] - 5.8) < .01; const sou = (p, q) => p[1] > 12.3 && q[1] > 12.3; K.poly('stone', P, 0, 3.35, null, 0, (p, q) => rec(p, q) || sou(p, q)); K.poly('stone', P, 3.35, 12, null, 0, sou); K.poly('stone', P, 12, H, 'roof', H - .5); // 남쪽은 체육관과 이어짐 rim(K, P, H - .25, .45, .34, 'stone'); K.box('white', 82.6, H - .5, 6.4, 87, H + 1.6, 10.6); K.box('dark', 96.5, H - .5, 5, 98.6, H + 1.2, 7);
  K.push(95.8, 0, 5.8, PI); // 오목하게 들어간 창 부분: 오른쪽(서쪽)으로 갈수록 u가 커짐
  const strip = (y0, y1) => { K.box('dark', .2, y0 - .08, 0, 7.3, y1 + .08, .06, 'b'); for (let i = 0; i < 4; i++) { const u = .3 + [0, 1, 3.1, 5.2][i], w = [1, 2.1, 2.1, 1.7][i]; win(K, u, u + w - .06, y0, y1, .08, { n: i % 3 === 0 ? 0 : 0, f: 'dark', tr: i % 3 ? .7 : .4 }); } }; strip(5.1, 6.5); strip(8.4, 10.3); strip(11.7, 13.7);
  K.box('stone', -.02, 0, -.12, .3, 3.4, .01, 'b'); K.box('stone', 7.28, 0, -.12, 7.42, 3.4, .01, 'b'); K.box('stone', -.02, 3.28, -.12, 7.42, 3.4, .01, 'b');
  letters(K, 'signGold', 1.4, 7.02, 4.6, .86, [130, 200, 764, 190], .05, 5);
  K.box('rough', -1.6, 3.55, 0, 8.2, 4.75, 2.4); for (const u of [.3, 5.2]) win(K, u, u + 2.1, .8, 3.3, .05, { n: 1, f: 'steel', t: .08, tr: .8 }); K.box('rough', 2.45, .75, 0, 3.2, 3.5, .3, 'b'); win(K, 3.25, 5.1, 2.7, 3.3, .05, { n: 1, f: 'steel', t: .08 }); K.box('conc', -.5, 0, 0, 7.8, .75, 2.6); for (let i = 0; i < 4; i++) K.box('conc', -.5, 0, 2.6 + i * .34, 7.8, .6 - i * .15, 2.94 + i * .34);
  K.pop(); K.floors.push({ x0: 88, x1: 96.3, z0: 3.2, z1: 5.8, y: () => .75 }, { x0: 88, x1: 96.3, z0: 1.84, z1: 3.2, y: (x, z) => .15 * Math.min(4, Math.ceil((z - 1.84) / .34)) });
  // 둥근 벽의 창: 네모 창 두 줄 + 1층 방범창
  const at = (x, z, f) => { let b = 0, m = 9; P.forEach((p, i) => { const q = P[(i + 1) % P.length], d = Math.hypot((p[0] + q[0]) / 2 - x, (p[1] + q[1]) / 2 - z); if (d < m) { m = d; b = i; } }); const p = P[b], q = P[(b + 1) % P.length], a = Math.atan2(q[1] - p[1], q[0] - p[0]); K.push((p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2, -a); f(); K.pop(); };
  for (const y of [8.7, 12.1]) { at(86.6, 4, () => { K.box('dark', -.95, y - .1, -.3, .95, y + 1.5, .14, 'b'); win(K, -.85, .85, y, y + 1.4, .15, { n: 0, f: 'dark', tr: .35 }); }); at(82, 4.2, () => { K.box('dark', -.9, y - .1, -.3, .9, y + 1.5, .2, 'b'); win(K, -.8, .8, y, y + 1.4, .21, { n: 0, f: 'dark', tr: .35 }); }); at(79.7, 7.6, () => { K.box('dark', -.9, y - .1, -.3, .9, y + 1.5, .16, 'b'); win(K, -.8, .8, y, y + 1.4, .17, { n: 0, f: 'dark', tr: .35 }); }); }
  at(84.6, 3.6, () => { K.box('dark', -1.7, 1.3, -.4, 1.7, 2.75, .2, 'b'); win(K, -1.6, 1.6, 1.4, 2.65, .21, { n: 2, f: 'dark' }); for (let i = 0; i <= 16; i++) K.rod('frame', [-1.6 + i * .2, 1.35, .36], [-1.6 + i * .2, 2.7, .36], .018, 4); });
  // 경사로와 난간
  for (let i = 0; i <= 8; i++) { const x = 88 - i * .9, y = .7 - i * .08; K.rod('steel', [x, Math.max(0, y), 1.5], [x, y + .95, 1.5], .025); } K.rod('steel', [88, 1.65, 1.5], [80.8, 1, 1.5], .035); K.rod('steel', [88, 1.2, 1.5], [80.8, .55, 1.5], .02); K.quad('conc', [80.6, .02, 2.8], [88, .7, 2.8], [88, .7, 1.5], [80.6, .02, 1.5]); K.quad('conc', [88, 0, 1.5], [80.6, 0, 1.5], [80.6, .02, 1.5], [88, .7, 1.5]);
  K.floors.push({ x0: 80.6, x1: 88, z0: 1.5, z1: 2.8, y: x => (x - 80.6) / 7.4 * .7 });
  K.hit(95.8, 4, 99.6, 6.2); K.hit(80.8, 4, 88, 6.4); K.rod('pipe', [99.2, 0, 3.92], [99.2, H, 3.92], .07, 8);
}
// 아파트: 발코니가 줄지어 난 복도식 판상형
export function apt(K, x, z, ry, W, D, n, o = {}) {
  const F = 2.85, y0 = ground(x, z) - .3, H = n * F + 1.2, c = o.wall || 'plaster'; K.push(x, y0, z, ry); K.box(c, -W / 2, 0, -D / 2, W / 2, H, D / 2 - 1.3, 'ud'); const u = Math.round(W / 11), uw = W / u;
  K.poly(c, [[-W / 2, -D / 2], [W / 2, -D / 2], [W / 2, D / 2 - 1.3], [-W / 2, D / 2 - 1.3]], H - .3, H, o.roof || 'roofR', H);
  for (const s of [1, -1]) { K.push(0, 0, s > 0 ? D / 2 - 1.3 : -D / 2, s > 0 ? 0 : PI);
    for (let f = 0; f < n; f++) { const y = f * F + .4; if (s > 0) { K.box('white', -W / 2, y - .1, 0, W / 2, y + .08, 1.3, 'b'); K.box(o.rail || 'white', -W / 2, y + .08, 1.18, W / 2, y + .5, 1.26, 'dlr'); K.box('frame', -W / 2, y + 1.08, 1.17, W / 2, y + 1.14, 1.27, 'lr'); for (let i = 0; i < u; i++) { const a = -W / 2 + i * uw; for (const [p, q] of [[.4, .47], [.53, .97]]) win(K, a + uw * (p - .36), a + uw * q, y + .5, y + 2.35, 1.16, { n: p > .5 ? 2 : 1, t: .07 }); } } else for (let i = 0; i < u; i++) { const a = -W / 2 + i * uw; win(K, a + 1.2, a + 3.4, y + .9, y + 2.2, .02, { n: 1 }); win(K, a + 6.8, a + 8.6, y + .9, y + 2.2, .02, { n: 1 }); } }
    if (s > 0) for (let i = 0; i <= u; i++) { const a = -W / 2 + i * uw; K.box(c, a - .14, 0, 0, a + .14, H - .4, 1.32, 'bd'); } K.pop(); }
  for (let i = 0; i < u; i += 2) { const a = -W / 2 + (i + 1) * uw; K.box(c, a - 2.6, H, -D / 2 + .4, a + 2.6, H + 3.6, D / 2 - 3); K.box(o.roof || 'roofR', a - 2.7, H + 3.6, -D / 2 + .3, a + 2.7, H + 3.8, D / 2 - 2.9); } K.box('white', -W / 2 - .1, H - .1, -D / 2 - .1, W / 2 + .1, H + .5, -D / 2 + .2); K.box('white', -W / 2 - .1, H - .1, D / 2 - 1.6, W / 2 + .1, H + .5, D / 2 - 1.2);
  if (o.no) { for (const s of [1, -1]) { K.push(s * W / 2, 0, 0, s * PI / 2); letters(K, 'signDark', -2.6, H - 7.5, 5.2, 2.9, [1024 + 340 * o.no[0], 200, 340, 190], .03, 1); K.box(o.accent || 'awn2', -D / 2 + 1, 0, 0, -D / 2 + 1.6, H, .04, 'b'); K.pop(); } }
  K.hit(-W / 2, -D / 2, W / 2, D / 2); K.pop();
}
// 이웃 빌라
export function villa(K, x, z, ry, W, D, n, k, tile) {
  const F = 3, y0 = ground(x, z) - .2, w = ['brickTan', 'brickRed', 'stone', 'brick', 'plaster', 'panel'][k % 6], H = n * F + .9; K.push(x, y0, z, ry); const side = (a, b, r, L, bays) => { K.push(a, 0, b, r); facade(K, { W: L, floors: rep(n, { h: F, sill: .95, wh: 1.4, win: { n: 1 } }), bays, wall: w, pier: k % 2 ? 1.8 : 1.4, depth: .16, top: .9, band: k % 3 ? 'white' : 0, skip: (i, f) => f === 0 && (i + k) % 3 === 0 }); K.pop(); };
  side(-W / 2, D / 2, 0, W, Math.max(2, Math.round(W / 3.6))); side(W / 2, D / 2, PI / 2, D, Math.max(2, Math.round(D / 4))); side(W / 2, -D / 2, PI, W, Math.max(2, Math.round(W / 4))); side(-W / 2, -D / 2, -PI / 2, D, Math.max(2, Math.round(D / 4)));
  if (tile) { const h = 3.4, e = .8, r = Math.max(0, W / 2 - D / 2), a = W / 2 + e, b = D / 2 + e, l = Math.hypot(b, h); for (const s of [1, -1]) { K.quad('tile', [-a * s, H, b * s], [a * s, H, b * s], [r * s, H + h, 0], [-r * s, H + h, 0], [0, 0, 2 * a, 0, a + r, l, a - r, l]); const g = [[a * s, H, b * s], [a * s, H, -b * s], [r * s, H + h, 0]]; K.quad('tile', g[0], g[1], g[2], g[2], [0, 0, 2 * b, 0, b, l, b, l]); } K.box('white', -a, H - .2, -b, a, H, b); }
  else { const P = [[-W / 2, D / 2], [W / 2, D / 2], [W / 2, -D / 2], [-W / 2, -D / 2]]; K.poly(w, P.map(p => [p[0] * .97, p[1] * .97]), H - .8, H - .6, k % 4 === 3 ? 'concD' : k % 3 ? 'roof' : 'roofTeal', H - .6); rim(K, P, H - .2, .35, .25, 'white'); K.box(w, -W / 2 + 1, H - .6, -D / 2 + 1, -W / 2 + 4.4, H + 2.1, -D / 2 + 5); K.box('concD', -W / 2 + .9, H + 2.1, -D / 2 + .9, -W / 2 + 4.5, H + 2.3, -D / 2 + 5.1); if (k % 2) K.cyl('blue', W / 2 - 2, H - .6, H + 1, -D / 2 + 2, .8, .8, 14); }
  K.hit(-W / 2, -D / 2, W / 2, D / 2); K.pop();
}
