// 자원과 지형 장식
import { mat } from './bake.mjs';
const S = Math.sin, K = Math.cos, PI = Math.PI;
const cr = mat('#6fc4f4', { c2: '#b9ecff', tex: 'grain', ts: 5, sp: 1.2, glow: .18 }), cr2 = mat('#4f9be0', { c2: '#8fd0ff', tex: 'grain', ts: 5, sp: 1.2, glow: .12 }), rk = mat('#5a5e78', { c2: '#3f4258', tex: 'spot', ts: 5, sp: .2 });
const xt = (m, x, y, h, r, tx, ty, A) => m.at(x, y, 0, 0, () => m.oct(0, 0, h * .5, r, h * .62, A), { ry: tx, rx: ty });
const vil = mat('#d98a86', { c2: '#b8606c', tex: 'spot', ts: 4, sp: .6 }), ves = mat('#a8323c', { c2: '#701f30', tex: 'spot', ts: 5, sp: .6 }), vsb = mat('#4a5fa0', { c2: '#33407a', tex: 'spot', ts: 5, sp: .6 }), st = mat('#8a8078', { c2: '#665c58', tex: 'grain', ts: 5, sp: .15 }), st2 = mat('#a3917a', { c2: '#77685a', tex: 'grain', ts: 5, sp: .15 }), wood = mat('#6d4c34', { c2: '#4a3222', tex: 'vein', ts: 5, sp: .15 }), gr = mat('#6fa23e', { c2: '#47782c', tex: 'spot', ts: 3 }), mush = mat('#d0604a', { c2: '#f4e2c8', tex: 'spot', ts: 6, th: .66, sp: .5 }), pale = mat('#e6d5b8', { sp: .3 }), gel = mat('#e9c46a', { c2: '#f6e3a0', tex: 'spot', ts: 6, sp: 1 }), cy = mat('#5fb7a8', { c2: '#3f8f8a', tex: 'spot', ts: 4, sp: .8 }), pk = mat('#e080a8', { c2: '#b95588', tex: 'spot', ts: 4, sp: .8 }), wh = mat('#f0efe4', { c2: '#cfcab4', tex: 'spot', ts: 4, sp: .7 }), fat = mat('#ecd08a', { c2: '#cfa95e', tex: 'spot', ts: 5, sp: .7 });
export const MN = {
  min0(m) { m.ell(0, 2, 0, 27, 16, 4, rk); xt(m, -14, 4, 30, 8, -.25, .1, cr); xt(m, 2, 8, 38, 9, .05, -.1, cr); xt(m, 16, 3, 28, 8, .35, 0, cr2); xt(m, -5, -8, 20, 6, -.2, .3, cr2); xt(m, 9, -8, 18, 6, .3, .3, cr); xt(m, -22, -4, 14, 5, -.5, .2, cr2); xt(m, 23, -5, 13, 4.6, .5, .2, cr); },
  min1(m) { m.ell(0, 2, 0, 26, 15, 4, rk); xt(m, -13, 4, 24, 7, -.3, .1, cr); xt(m, 4, 7, 29, 8, .1, -.1, cr); xt(m, 17, 1, 18, 6, .4, 0, cr2); xt(m, -3, -8, 14, 5, -.2, .3, cr2); },
  min2(m) { m.ell(0, 2, 0, 24, 13, 3.6, rk); xt(m, -9, 3, 15, 5, -.3, .1, cr); xt(m, 5, 5, 18, 5.6, .15, -.1, cr); xt(m, 14, -4, 10, 4, .4, .2, cr2); },
  gey0(m) { const g = mat('#a7f05a', { c2: '#d6ff8a', tex: 'spot', ts: 6, glow: .7, sp: .6 }); m.k = 4; m.ell(0, 0, 0, 56, 32, 9, rk); for (let i = 0; i < 11; i++) { const a = i * .571; m.ell(K(a) * 34, S(a) * 20, 5, 13, 10, 9 + (i % 3) * 3, rk); } m.k = 0; m.ell(0, 0, 9, 22, 14, 3, g).ell(-3, 1, 11, 7, 5, 2, mat('#f0ffc0', { glow: .8 })); m.sph(-34, -10, 12, 4, g).sph(36, 4, 13, 3.4, g).sph(26, -16, 10, 2.6, g); },
  gey1(m) { const g = mat('#6f8f3a', { c2: '#566f2c', tex: 'spot', ts: 6, sp: .4 }); m.k = 4; m.ell(0, 0, 0, 56, 32, 9, rk); for (let i = 0; i < 11; i++) { const a = i * .571; m.ell(K(a) * 34, S(a) * 20, 5, 13, 10, 9 + (i % 3) * 3, rk); } m.k = 0; m.ell(0, 0, 8, 22, 14, 3, g); },
  flesh0(m) { for (let i = 0; i < 8; i++) { const a = i * 2.4, r = 2 + i * 1.9; m.cap(K(a) * r, S(a) * r, 0, K(a) * r * 1.15, S(a) * r * 1.15, 13 + (i * 5) % 9, 3.6, 3, vil); } },
  flesh1(m) { m.k = 2; m.cap(-22, 4, 1, -6, -3, 7, 4, 4.4, ves).cap(-6, -3, 7, 10, 4, 6, 4.4, 4, ves).cap(10, 4, 6, 24, -2, 0, 4, 3, ves); m.k = 0; m.k = 1.4; m.cap(-18, -8, 0, 4, -7, 4, 2.6, 2.8, vsb).cap(4, -7, 4, 20, -11, 0, 2.8, 2, vsb); m.k = 0; },
  flesh2(m) { m.k = 2; for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i * 2.1; m.sph(K(a) * r, S(a) * r, 5 + (9 - i) * .7, 6 - i * .15, fat); } m.k = 0; },
  flesh3(m) { m.k = 3; m.cap(0, 0, 0, 1, 0, 14, 6, 4.4, vil).ell(2, 0, 20, 10, 9, 8, vil); m.k = 0; m.sph(-9, -7, 4, 4.4, vil).sph(9, -8, 3, 3.4, vil); },
  soil0(m) { m.k = 2; m.box(-3, 2, 6, 14, 10, 7, 4, st, { rz: .4, ry: .12 }).box(12, -5, 3, 7, 6, 4, 2.4, st2, { rz: -.5 }); m.k = 0; m.sph(-16, -8, 2, 3.6, st2); },
  soil1(m) { m.k = 0; for (const [x, y, h, r] of [[-7, 3, 18, 9], [7, 0, 12, 7], [-1, -8, 7, 4.6]]) m.cap(x, y, 0, x + 1, y, h, r * .32, r * .26, pale).dome(x + 1, y, h - 1, r, r * .8, mush); },
  soil2(m) { m.k = 2; m.cap(-24, 3, -1, -8, 0, 8, 3, 4.4, wood).cap(-8, 0, 8, 8, 3, 6, 4.4, 4, wood).cap(8, 3, 6, 24, -5, -1, 4, 2, wood).cap(-4, 0, 8, 2, -13, 0, 3, 1.4, wood).cap(6, 2, 6, 14, 13, 0, 3, 1.4, wood); m.k = 0; },
  soil3(m) { for (let i = 0; i < 15; i++) { const a = i * 2.4, r = 1 + i * .55; m.cap(K(a) * r, S(a) * r, 0, K(a) * r * 2.2, S(a) * r * 2.2, 11 + (i * 7) % 8, 1.5, .4, gr); } },
  agar0(m) { for (let i = 0; i < 12; i++) { const a = i * 2.4, r = i * 1.7; m.dome(K(a) * r, S(a) * r, 0, 6 - i * .25, 5.4 - i * .2, i % 3 ? cy : wh); } },
  agar1(m) { m.dome(0, 0, 0, 15, 8, pk).dome(0, 0, 5, 9, 6, wh).dome(-17, -5, 0, 5, 3.4, pk).dome(15, -9, 0, 6, 4, pk).sph(0, 0, 11, 3, pk); },
  agar2(m) { m.dome(0, 0, 0, 13, 12, gel).dome(15, -6, 0, 6, 6, gel).dome(-14, -7, 0, 5, 5, gel); },
  agar3(m) { for (let i = 0; i < 9; i++) { const a = i * .7 + .2; m.k = 1; m.cap(0, 0, 2, K(a) * 11, S(a) * 11, 3, 2, 1.7, wh).cap(K(a) * 11, S(a) * 11, 3, K(a + .5) * 20, S(a + .5) * 17, 1, 1.7, 1.2, wh); m.k = 0; m.sph(K(a + .5) * 20, S(a + .5) * 17, 2, 2.6, cy); } },
};
