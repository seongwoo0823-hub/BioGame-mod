/* 바이오 칼바람 영웅 동작 (hero.js 모델용)
   대기 동작 위에 달리기·평타·스킬·피격·기절·사망 동작을 얹음.
   팔은 '어느 쪽을 가리키는지'(가슴 기준 방향), 다리는 '발이 어디 있는지'(IK)로 정해 팔다리가 구겨지지 않음.
   BioAnim.make(BioHero.make(proto), id) → { update(dt, st), play(name, {dur, hit}), stop() , hand('R', v3) } */
(function () {
  'use strict';
  const V = THREE.Vector3, Q = THREE.Quaternion, D = Math.PI / 180;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t;
  const ease = { io: t => t * t * (3 - 2 * t), in: t => t * t, out: t => 1 - (1 - t) * (1 - t), snap: t => 1 - Math.pow(1 - t, 4), lin: t => t,
    back: t => { const c = 1.6; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); } };

  /* 자세 표기 (한 장면 = 한 묶음)
     R/L : [위팔 x,y,z, 아래팔 x,y,z]  x=바깥, y=위, z=앞
     s: 허리·가슴 [숙임, 비틂, 기울임]  h: 고개  p: 골반 이동 [x,y,z] (0.1 = 키의 약 1/13)
     fR/fL: 발 이동 [바깥, 위, 앞, 발끝각]  y: 몸통 회전(도)  t: 몸 전체 앞기울임(도)  hr/hl: 손목 */
  const K = {
    // ---- 평타 ----
    slash: [[0], [.42, 'io', { R: [.5, .75, -.45, -.1, .9, -.4], L: [.6, -.3, .7, -.2, .1, 1], s: [-6, -48, 4], h: [0, 34, 0], p: [0, -.35, -.5], fR: [.1, 0, -.9, 0], fL: [0, 0, .3, 0] }],
      [.56, 'snap', { R: [-.35, -.2, .95, -.75, -.35, .65], L: [.7, -.4, -.5, .5, -.4, .3], s: [18, 46, -4], h: [-6, -28, 0], p: [0, -.7, .9], fR: [.1, 0, -.7, 25], fL: [0, 0, 1.5, 0] }],
      [.74, 'out', { R: [-.55, -.5, .7, -.9, -.5, .1], L: [.7, -.4, -.5, .5, -.4, .3], s: [20, 58, -4], h: [-6, -34, 0], p: [0, -.75, 1], fR: [.1, 0, -.7, 25], fL: [0, 0, 1.5, 0] }], [1, 'io', 0]],
    slash2: [[0], [.4, 'io', { R: [-.8, .1, .6, -.95, .2, .1], L: [.6, -.5, -.2, .3, -.4, .6], s: [6, 52, 0], h: [0, -34, 0], p: [0, -.4, -.2], fR: [0, 0, .3, 0], fL: [0, 0, -.6, 0] }],
      [.55, 'snap', { R: [.85, .1, .6, .7, .1, .75], L: [.6, -.2, -.7, .7, -.3, -.2], s: [12, -44, 4], h: [-4, 28, 0], p: [0, -.7, .8], fR: [0, 0, 1.4, 0], fL: [0, 0, -.8, 25] }],
      [.75, 'out', { R: [.95, .15, -.1, .95, .1, -.2], L: [.6, -.2, -.7, .7, -.3, -.2], s: [12, -58, 4], h: [-4, 36, 0], p: [0, -.7, .9], fR: [0, 0, 1.4, 0], fL: [0, 0, -.8, 25] }], [1, 'io', 0]],
    thrust: [[0], [.42, 'io', { R: [.45, -.2, -.85, .1, -.1, .9], L: [.3, 0, .95, 0, .1, 1], s: [0, -46, 0], h: [0, 36, 0], p: [0, -.6, -.6], fR: [.1, 0, -.9, 0], fL: [0, 0, .5, 0] }],
      [.54, 'snap', { R: [.05, .05, 1, -.05, .05, 1], L: [.5, -.2, -.85, .4, -.4, -.7], s: [22, 34, 0], h: [-14, -26, 0], p: [0, -.95, 1.5], fR: [.1, 0, -1, 30], fL: [0, 0, 2.2, 0] }],
      [.7, 'lin', { R: [.05, .05, 1, -.05, .05, 1], L: [.5, -.2, -.85, .4, -.4, -.7], s: [22, 36, 0], h: [-14, -26, 0], p: [0, -.95, 1.55], fR: [.1, 0, -1, 30], fL: [0, 0, 2.2, 0] }], [1, 'io', 0]],
    hammer: [[0], [.46, 'io', { R: [.35, .9, -.2, -.25, .75, -.7], L: [.05, .85, .3, -.45, .75, -.4], s: [-20, -14, 0], h: [6, 8, 0], p: [0, .15, -.6], fR: [.1, 0, -.6, 20], fL: [0, .1, .5, 0] }],
      [.58, 'in', { R: [-.05, -.15, 1, -.15, -.55, .85], L: [-.2, -.2, 1, -.35, -.5, .8], s: [44, 8, 0], h: [-24, 0, 0], p: [0, -1.3, 1], fR: [.1, 0, -.7, 25], fL: [0, 0, 1.4, 0] }],
      [.76, 'lin', { R: [-.05, -.2, 1, -.15, -.6, .8], L: [-.2, -.25, 1, -.35, -.55, .75], s: [46, 8, 0], h: [-24, 0, 0], p: [0, -1.35, 1], fR: [.1, 0, -.7, 25], fL: [0, 0, 1.4, 0] }], [1, 'io', 0]],
    punchR: [[0], [.4, 'io', { R: [.55, -.35, -.75, .2, .5, .8], L: [.35, -.3, .85, -.2, .75, .6], s: [4, -50, 0], h: [0, 40, 0], p: [0, -.5, -.4], fR: [.1, 0, -.7, 0], fL: [0, 0, .5, 0] }],
      [.52, 'snap', { R: [-.05, .1, 1, -.15, .05, 1], L: [.55, -.5, -.3, .1, .4, .8], s: [16, 48, 0], h: [-8, -34, 0], p: [0, -.8, 1.3], fR: [.1, 0, -.8, 30], fL: [0, 0, 1.7, 0] }],
      [.68, 'lin', { R: [-.05, .1, 1, -.15, .05, 1], L: [.55, -.5, -.3, .1, .4, .8], s: [16, 50, 0], h: [-8, -34, 0], p: [0, -.8, 1.35], fR: [.1, 0, -.8, 30], fL: [0, 0, 1.7, 0] }], [1, 'io', 0]],
    toss: [[0], [.45, 'io', { R: [.5, .5, -.7, .1, .95, -.3], L: [.3, .1, .95, .1, .2, 1], s: [-10, -40, 0], h: [0, 32, 0], p: [0, -.3, -.6], fR: [.1, 0, -.8, 0], fL: [0, .25, .6, -15] }],
      [.58, 'snap', { R: [-.05, .2, 1, -.3, -.2, .95], L: [.6, -.5, -.5, .4, -.5, .3], s: [22, 36, 0], h: [-10, -26, 0], p: [0, -.6, .9], fR: [.1, 0, -.5, 30], fL: [0, 0, 1.3, 0] }], [1, 'io', 0]],
    staff: [[0], [.42, 'io', { R: [.45, .15, -.5, .25, .7, .2], L: [.35, -.1, .7, .1, .4, .9], s: [-8, -24, 0], h: [0, 18, 0], p: [0, .1, -.4], fL: [0, 0, .3, 0] }],
      [.56, 'snap', { R: [.05, .15, 1, .05, .55, .85], L: [.75, .1, .4, .65, .35, .6], s: [12, 20, 0], h: [-6, -14, 0], p: [0, -.35, .6], fR: [0, 0, -.4, 20], fL: [0, 0, .9, 0] }],
      [.72, 'lin', { R: [.05, .15, 1, .05, .5, .87], L: [.75, .1, .4, .65, .35, .6], s: [12, 20, 0], h: [-6, -14, 0], p: [0, -.35, .6], fR: [0, 0, -.4, 20], fL: [0, 0, .9, 0] }], [1, 'io', 0]],
    // ---- 스킬 ----
    guard: [[0], [.22, 'out', { R: [.35, .1, .9, -.75, .5, .45], L: [.35, .1, .9, -.75, .5, .45], s: [16, 0, 0], h: [6, 0, 0], p: [0, -1.1, 0], fR: [.5, 0, -.2, 0], fL: [.5, 0, .3, 0] }],
      [.5, 'back', { R: [.9, -.05, .2, .75, .6, .3], L: [.9, -.05, .2, .75, .6, .3], s: [-12, 0, 0], h: [-6, 0, 0], p: [0, -.4, 0], fR: [.5, 0, -.1, 0], fL: [.5, 0, .2, 0] }],
      [.72, 'lin', { R: [.9, -.1, .2, .75, .55, .3], L: [.9, -.1, .2, .75, .55, .3], s: [-10, 0, 0], h: [-6, 0, 0], p: [0, -.4, 0], fR: [.5, 0, -.1, 0], fL: [.5, 0, .2, 0] }], [1, 'io', 0]],
    raise: [[0], [.3, 'io', { R: [.3, -.5, .7, -.3, -.2, .9], L: [.3, -.5, .7, -.3, -.2, .9], s: [18, 0, 0], h: [12, 0, 0], p: [0, -.8, 0], fR: [.2, 0, 0, 0], fL: [.2, 0, 0, 0] }],
      [.55, 'back', { R: [.45, .88, .15, .25, .95, .15], L: [.45, .88, .15, .25, .95, .15], s: [-14, 0, 0], h: [-16, 0, 0], p: [0, .35, 0], fR: [.2, 0, 0, 20], fL: [.2, 0, 0, 20] }],
      [.75, 'lin', { R: [.5, .85, .15, .3, .93, .15], L: [.5, .85, .15, .3, .93, .15], s: [-12, 0, 0], h: [-14, 0, 0], p: [0, .3, 0], fR: [.2, 0, 0, 18], fL: [.2, 0, 0, 18] }], [1, 'io', 0]],
    slam: [[0], [.36, 'io', { R: [.35, .92, .05, -.1, .9, -.4], L: [.35, .92, .05, -.1, .9, -.4], s: [-18, 0, 0], h: [6, 0, 0], p: [0, 1.6, .2], fR: [.2, 1.6, -.4, 45], fL: [.2, 1.9, .1, 35] }],
      [.5, 'in', { R: [.1, -.55, .85, -.05, -.95, .3], L: [.1, -.55, .85, -.05, -.95, .3], s: [48, 0, 0], h: [-30, 0, 0], p: [0, -2, .5], fR: [.6, 0, -.5, 20], fL: [.6, 0, .7, 0] }],
      [.72, 'lin', { R: [.1, -.55, .85, -.05, -.95, .3], L: [.1, -.55, .85, -.05, -.95, .3], s: [46, 0, 0], h: [-30, 0, 0], p: [0, -1.9, .5], fR: [.6, 0, -.5, 20], fL: [.6, 0, .7, 0] }], [1, 'io', 0]],
    stomp: [[0], [.4, 'io', { R: [.8, .25, -.2, .3, .9, .1], L: [.8, .1, .1, .5, .7, .3], s: [-8, -10, 8], h: [0, 0, 0], p: [.3, .3, 0], fR: [.5, 2.5, 1, 0], fL: [.2, 0, 0, 0] }],
      [.52, 'in', { R: [.75, -.55, .3, .4, -.5, .75], L: [.75, -.55, .3, .4, -.5, .75], s: [24, 0, 0], h: [-14, 0, 0], p: [0, -1.4, .3], fR: [.7, 0, .7, 0], fL: [.4, 0, -.3, 0] }],
      [.72, 'lin', { R: [.75, -.55, .3, .4, -.5, .75], L: [.75, -.55, .3, .4, -.5, .75], s: [24, 0, 0], h: [-14, 0, 0], p: [0, -1.3, .3], fR: [.7, 0, .7, 0], fL: [.4, 0, -.3, 0] }], [1, 'io', 0]],
    burst: [[0], [.4, 'io', { R: [.25, -.2, .9, -.95, .15, .35], L: [.25, -.2, .9, -.95, .15, .35], s: [30, 0, 0], h: [16, 0, 0], p: [0, -1.4, 0], fR: [.2, 0, -.2, 0], fL: [.2, 0, .2, 0] }],
      [.52, 'snap', { R: [.88, .4, -.15, .85, .5, .1], L: [.88, .4, -.15, .85, .5, .1], s: [-24, 0, 0], h: [-14, 0, 0], p: [0, .5, 0], fR: [.4, .1, -.3, 25], fL: [.4, .1, .3, 25] }],
      [.76, 'lin', { R: [.9, .32, -.15, .87, .45, .1], L: [.9, .32, -.15, .87, .45, .1], s: [-20, 0, 0], h: [-12, 0, 0], p: [0, .3, 0], fR: [.4, 0, -.3, 15], fL: [.4, 0, .3, 15] }], [1, 'io', 0]],
    ult: [[0], [.26, 'io', { R: [.3, -.4, .8, -.8, .1, .6], L: [.3, -.4, .8, -.8, .1, .6], s: [34, 0, 0], h: [18, 0, 0], p: [0, -1.9, 0], fR: [.4, 0, -.2, 0], fL: [.4, 0, .2, 0] }],
      [.5, 'out', { R: [.55, .82, 0, .35, .93, 0], L: [.55, .82, 0, .35, .93, 0], s: [-20, 0, 0], h: [-18, 0, 0], p: [0, 3.6, 0], fR: [.1, 3.4, -.7, 55], fL: [.1, 3.6, .2, 45] }],
      [.6, 'in', { R: [.85, -.3, .4, .6, -.7, .35], L: [.85, -.3, .4, .6, -.7, .35], s: [40, 0, 0], h: [-24, 0, 0], p: [0, -2.1, .2], fR: [.8, 0, -.6, 25], fL: [.8, 0, .7, 0] }],
      [.8, 'lin', { R: [.85, -.3, .4, .6, -.7, .35], L: [.85, -.3, .4, .6, -.7, .35], s: [36, 0, 0], h: [-24, 0, 0], p: [0, -1.8, .2], fR: [.8, 0, -.6, 25], fL: [.8, 0, .7, 0] }], [1, 'io', 0]],
    beam: [[0], [.3, 'io', { R: [.5, -.2, -.6, .2, 0, .5], L: [.2, 0, .9, -.4, 0, .9], s: [4, -40, 0], h: [0, 34, 0], p: [0, -1, -.6], fR: [.3, 0, -1, 0], fL: [.1, 0, .5, 0] }],
      [.4, 'snap', { R: [-.15, .12, 1, -.25, .08, 1], L: [-.15, .1, 1, -.25, .06, 1], s: [14, 0, 0], h: [-10, 0, 0], p: [0, -1.2, .5], fR: [.3, 0, -1.3, 25], fL: [.1, 0, 1.2, 0] }],
      [.84, 'lin', { R: [-.15, .16, 1, -.25, .12, 1], L: [-.15, .14, 1, -.25, .1, 1], s: [6, 0, 0], h: [-4, 0, 0], p: [0, -1.2, .1], fR: [.3, 0, -1.3, 25], fL: [.1, 0, 1.2, 0] }], [1, 'io', 0]],
    cross: [[0], [.26, 'io', { R: [.5, .75, -.4, 0, .95, -.3], L: [.6, -.3, .6, -.2, .1, 1], s: [-8, -50, 6], h: [0, 40, 0], p: [0, -.6, -.6], fR: [.1, 0, -.9, 0], fL: [0, 0, .3, 0] }],
      [.38, 'snap', { R: [-.6, -.3, .8, -.9, -.45, .3], L: [.7, -.4, -.5, .5, -.4, .3], s: [18, 56, 0], h: [-6, -36, 0], p: [0, -1.1, 1], fR: [.1, 0, -.8, 25], fL: [0, 0, 1.6, 0] }],
      [.52, 'io', { R: [-.7, .4, .55, -.9, .5, 0], L: [.6, -.5, -.3, .5, -.4, .3], s: [0, 60, 0], h: [0, -40, 0], p: [0, -.8, .8], fR: [.1, 0, -.5, 25], fL: [0, 0, 1.6, 0] }],
      [.62, 'snap', { R: [.9, -.25, .4, .9, -.35, .25], L: [.7, -.3, -.6, .6, -.3, 0], s: [20, -50, 0], h: [-8, 34, 0], p: [0, -1.4, 1.5], fR: [.1, 0, 1.8, 0], fL: [0, 0, -.4, 25] }],
      [.82, 'lin', { R: [.95, -.3, .1, .95, -.35, 0], L: [.7, -.3, -.6, .6, -.3, 0], s: [20, -56, 0], h: [-8, 38, 0], p: [0, -1.4, 1.5], fR: [.1, 0, 1.8, 0], fL: [0, 0, -.4, 25] }], [1, 'io', 0]],
    spin: [[0], [.16, 'io', { R: [.8, -.2, -.5, .7, -.1, -.3], L: [.2, 0, .9, -.6, .1, .7], s: [6, -40, 0], p: [0, -1, 0], y: -30 }],
      [.8, 'io', { R: [.98, .08, .1, .98, .1, .1], L: [.98, .08, .1, .98, .1, .1], s: [6, 0, 0], p: [0, -.8, 0], fR: [.3, .2, -.2, 15], fL: [.3, .2, .2, 15], y: 1080 }], [1, 'out', { y: 1080 }]],
    flex: [[0], [.25, 'io', { R: [.4, -.7, .5, -.4, -.4, .8], L: [.4, -.7, .5, -.4, -.4, .8], s: [22, 0, 0], h: [10, 0, 0], p: [0, -.8, 0], fR: [.4, 0, 0, 0], fL: [.4, 0, 0, 0] }],
      [.45, 'back', { R: [.97, .15, .05, -.05, .98, .15], L: [.97, .15, .05, -.05, .98, .15], s: [-14, 0, 0], h: [-8, 0, 0], p: [0, -.3, 0], fR: [.5, 0, 0, 0], fL: [.5, 0, 0, 0] }],
      [.8, 'lin', { R: [.97, .22, .05, -.15, .98, .1], L: [.97, .22, .05, -.15, .98, .1], s: [-12, 0, 0], h: [-6, 14, 0], p: [0, -.3, 0], fR: [.5, 0, 0, 0], fL: [.5, 0, 0, 0] }], [1, 'io', 0]],
    // 돌진: 팔을 뒤로 뻗고 몸을 앞으로 (dash 중 유지)
    dash: [[0], [.12, 'out', { R: [.55, -.35, -.8, .4, -.2, -.9], L: [.55, -.35, -.8, .4, -.2, -.9], s: [26, 0, 0], h: [-30, 0, 0], p: [0, -.8, .4], fR: [0, .7, -2, 60], fL: [0, .4, 1, 0], t: 14 }],
      [.7, 'lin', { R: [.55, -.35, -.8, .4, -.2, -.9], L: [.55, -.35, -.8, .4, -.2, -.9], s: [26, 0, 0], h: [-30, 0, 0], p: [0, -.8, .4], fR: [0, .9, -2.2, 65], fL: [0, .5, 1.2, 0], t: 18 }], [1, 'io', 0]],
    lunge: [[0], [.12, 'out', { R: [.1, .05, 1, 0, .1, 1], L: [.55, -.3, -.8, .5, -.2, -.8], s: [24, 30, 0], h: [-22, -26, 0], p: [0, -1, .8], fR: [0, .5, -2.2, 60], fL: [0, .3, 1.5, 0], t: 12 }],
      [.7, 'lin', { R: [.05, .08, 1, 0, .1, 1], L: [.55, -.3, -.8, .5, -.2, -.8], s: [24, 32, 0], h: [-22, -26, 0], p: [0, -1, .9], fR: [0, .7, -2.4, 62], fL: [0, .4, 1.7, 0], t: 15 }], [1, 'io', 0]],
    shoulder: [[0], [.12, 'out', { R: [.4, -.4, -.7, .2, -.3, .5], L: [.45, -.1, .85, -.7, .3, .6], s: [30, -44, 0], h: [-20, 36, 0], p: [0, -1.2, .6], fR: [0, .5, -1.8, 50], fL: [.1, .3, 1.2, 0], t: 12 }],
      [.7, 'lin', { R: [.4, -.4, -.7, .2, -.3, .5], L: [.45, -.1, .85, -.7, .3, .6], s: [30, -48, 0], h: [-20, 38, 0], p: [0, -1.2, .6], fR: [0, .6, -2, 50], fL: [.1, .4, 1.4, 0], t: 15 }], [1, 'io', 0]],
    leap: [[0], [.18, 'out', { R: [.5, .8, .2, .2, .95, .2], L: [.5, .8, .2, .2, .95, .2], s: [10, 0, 0], h: [-14, 0, 0], p: [0, 2.6, .4], fR: [.5, 3, -.6, 40], fL: [.5, 3.2, .4, 30], t: 10 }],
      [.7, 'io', { R: [.75, .4, .5, .55, .1, .85], L: [.75, .4, .5, .55, .1, .85], s: [28, 0, 0], h: [-18, 0, 0], p: [0, 1, .6], fR: [.6, 1.4, .3, 0], fL: [.6, 1.6, .6, 0], t: 14 }], [1, 'io', 0]],
    // ---- 상태 ----
    hit: [[0], [.25, 'snap', { s: [-16, 12, 0], h: [-14, -8, 6], p: [0, -.3, -.5] }], [1, 'io', 0]],
    win: [[0], [.2, 'back', { R: [.4, .9, .1, .1, 1, 0], L: [.85, -.3, .3, -.2, -.3, .8], s: [-10, 0, 0], h: [-12, 0, 0], p: [0, 1.2, 0], fR: [.1, 1.2, 0, 30], fL: [.1, 1.2, 0, 30] }],
      [.5, 'in', { R: [.45, .88, .1, .2, .98, 0], L: [.85, -.3, .3, -.2, -.3, .8], s: [-4, 0, 0], h: [-8, 0, 0], p: [0, -.5, 0], fR: [.2, 0, 0, 0], fL: [.2, 0, 0, 0] }], [1, 'io', { R: [.4, .9, .1, .1, 1, 0], L: [.85, -.3, .3, -.2, -.3, .8], s: [-8, 0, 0], h: [-10, 0, 0], p: [0, 0, 0] }]]
  };
  const HITAT = { slash: .52, slash2: .52, thrust: .52, hammer: .57, punchR: .5, punchL: .5, toss: .54, staff: .52 };
  // 반대 손 동작은 좌우를 뒤집어 만듦
  function mirror(k) {
    return k.map(f => {
      if (!f[2]) return f;
      const o = f[2], m = {};
      for (const n in o) {
        const v = o[n];
        if (n === 'R') m.L = v; else if (n === 'L') m.R = v; else if (n === 'fR') m.fL = v; else if (n === 'fL') m.fR = v;
        else if (n === 's' || n === 'h') m[n] = [v[0], -v[1], -v[2]]; else if (n === 'p') m.p = [-v[0], v[1], v[2]]; else if (n === 'y') m.y = -v; else m[n] = v;
      }
      return [f[0], f[1], m];
    });
  }
  K.punchL = mirror(K.punchR); K.tossL = mirror(K.toss);
  HITAT.tossL = HITAT.toss;

  // 영웅별 성격: 달리기 방식, 평타 순서, 스킬 동작
  //  run: st 보폭 · up 발 들기 · ar 팔 흔들기 · ln 앞기울임 · bob 출렁임 · sway 좌우 · hz 걸음 빠르기 · back 팔을 뒤로(닌자)
  const RUN = {
    norm: { st: 1.9, up: 1.3, ar: 34, ln: 12, bob: .42, sway: 3, hz: 1 }, sprint: { st: 2.5, up: 1.7, ar: 46, ln: 20, bob: .5, sway: 3, hz: 1.08 },
    ninja: { st: 2.6, up: 1.4, ar: 0, ln: 30, bob: .25, sway: 2, hz: 1.15, back: 1 }, heavy: { st: 1.7, up: 1.3, ar: 24, ln: 9, bob: .6, sway: 9, hz: .84 },
    glide: { st: 1.2, up: .55, ar: 9, ln: 9, bob: .18, sway: 2, hz: .95, keep: .75 }, skip: { st: 1.8, up: 1.7, ar: 38, ln: 7, bob: .95, sway: 5, hz: .92 },
    march: { st: 1.9, up: 1.5, ar: 22, ln: 6, bob: .45, sway: 4, hz: .95, keep: .5 }, waddle: { st: 1.3, up: 1.0, ar: 16, ln: 4, bob: .5, sway: 13, hz: .98, wide: .4 }
  };
  const H = {
    rbc: { run: 'sprint', atk: ['punchR', 'punchL'], q: 'dash', w: 'guard', e: 'burst', r: 'spin' },
    neutrophil: { run: 'march', atk: ['slash', 'slash2'], q: 'punchL', w: 'guard', e: 'shoulder', r: 'slam' },
    macrophage: { run: 'heavy', atk: ['punchR', 'punchL'], q: 'burst', w: 'raise', e: 'leap', r: 'ult' },
    tcell: { run: 'ninja', atk: ['slash', 'slash2'], q: 'slash2', w: 'guard', e: 'lunge', r: 'cross' },
    bcell: { run: 'glide', atk: ['staff'], q: 'staff', w: 'raise', e: 'raise', r: 'ult' },
    platelet: { run: 'skip', atk: ['hammer'], q: 'tossL', w: 'raise', e: 'dash', r: 'hammer' },
    neuron: { run: 'glide', atk: ['tossL', 'staff'], q: 'tossL', w: 'guard', e: 'raise', r: 'beam' },
    stemcell: { run: 'skip', atk: ['staff'], q: 'staff', w: 'raise', e: 'spin', r: 'ult' },
    muscle: { run: 'sprint', atk: ['punchR', 'punchL'], q: 'stomp', w: 'flex', e: 'shoulder', r: 'slam' },
    fatcell: { run: 'waddle', atk: ['punchR', 'punchL'], q: 'leap', w: 'flex', e: 'stomp', r: 'ult' },
    influenza: { run: 'ninja', atk: ['slash', 'slash2'], q: 'thrust', w: 'guard', e: 'lunge', r: 'spin' },
    corona: { run: 'glide', atk: ['staff'], q: 'staff', w: 'guard', e: 'burst', r: 'ult' },
    ecoli: { run: 'sprint', atk: ['toss', 'tossL'], q: 'toss', w: 'dash', e: 'burst', r: 'beam' },
    staph: { run: 'march', atk: ['punchR', 'punchL'], q: 'shoulder', w: 'flex', e: 'stomp', r: 'slam' },
    strep: { run: 'skip', atk: ['staff', 'tossL'], q: 'staff', w: 'raise', e: 'spin', r: 'beam' },
    salmonella: { run: 'ninja', atk: ['thrust', 'slash'], q: 'toss', w: 'spin', e: 'lunge', r: 'ult' },
    tb: { run: 'heavy', atk: ['hammer', 'slash'], q: 'hammer', w: 'guard', e: 'shoulder', r: 'slam' },
    hpylori: { run: 'norm', atk: ['thrust', 'slash'], q: 'lunge', w: 'guard', e: 'spin', r: 'beam' },
    noro: { run: 'heavy', atk: ['punchR', 'punchL'], q: 'toss', w: 'flex', e: 'stomp', r: 'burst' },
    candida: { run: 'glide', atk: ['staff'], q: 'staff', w: 'raise', e: 'raise', r: 'ult' }
  };

  const J = {}; // 관절 번호 (모든 영웅 공통)
  const _a = new V(), _b = new V(), _c = new V(), _d = new V(), _e = new V(), _q = new Q(), _q2 = new Q(), _q3 = new Q(), _eu = new THREE.Euler();
  const X = new V(1, 0, 0);

  function make(inst, id) {
    const B = inst.bones, N = B.length, cfg = H[id] || H.neutrophil, run = RUN[cfg.run];
    if (J.hip === undefined) B.forEach((b, i) => { J[b.name] = i; });
    const par = B.map(b => B.indexOf(b.parent));
    const W = B.map(() => new Q()), off = B.map(b => b.position.clone());        // 대기 자세의 모델 기준 회전 · 관절 간격
    const cur = { R: new Float32Array(6), L: new Float32Array(6), wR: 0, wL: 0, s: [0, 0, 0], h: [0, 0, 0], p: [0, 0, 0], fR: [0, 0, 0, 0], fL: [0, 0, 0, 0], y: 0, t: 0 };
    const S = 0.1;                       // 자세 단위 → 모델 단위
    let clip = null, ct = 0, cdur = 1, atkN = 0, T = Math.random() * 9, runW = 0, ph = Math.random() * 6.28, stunW = 0, deadT = -1, lean = 0, hop = 0;
    const thigh = off[J.llL].length(), shin = off[J.ftL].length();

    function sampleClip() {
      cur.wR = cur.wL = 0; cur.y = cur.t = 0;
      for (const k of ['s', 'h', 'p']) cur[k][0] = cur[k][1] = cur[k][2] = 0;
      for (const k of ['fR', 'fL']) cur[k][0] = cur[k][1] = cur[k][2] = cur[k][3] = 0;
      if (!clip) return;
      const u = clamp(ct / cdur, 0, 1), k = clip.keys;
      let i = 1; while (i < k.length - 1 && u > k[i].w) i++;
      const A = k[i - 1], Z = k[i], f = ease[Z.e || 'io'](clamp((u - A.w) / Math.max(1e-4, Z.w - A.w), 0, 1));
      const pa = A.o || 0, pz = Z.o || 0;
      for (const s of ['R', 'L']) {
        const a = pa && pa[s], z = pz && pz[s];
        cur['w' + s] = mix(a ? 1 : 0, z ? 1 : 0, f);
        for (let j = 0; j < 6; j++) cur[s][j] = a && z ? mix(a[j], z[j], f) : a ? a[j] : z ? z[j] : 0;
      }
      for (const n of ['s', 'h', 'p', 'fR', 'fL']) { const a = pa && pa[n], z = pz && pz[n]; for (let j = 0; j < cur[n].length; j++) cur[n][j] = mix(a ? a[j] : 0, z ? z[j] : 0, f); }
      cur.y = mix((pa && pa.y) || 0, (pz && pz.y) || 0, f); cur.t = mix((pa && pa.t) || 0, (pz && pz.t) || 0, f);
      if (ct >= cdur) { if (clip.loop) { ct = 0; } else if (!clip.hold) clip = null; }
    }

    // 뼈 하나를 '지금 방향'에서 '바라는 방향'으로 최소한만 돌림 → 손에 쥔 무기 방향이 그대로 유지됨
    const dirQ = (from, to, w, out) => { if (w < 1) { to.lerp(from, 1 - w); if (to.lengthSq() < 1e-4) to.copy(from); to.normalize(); } return out.setFromUnitVectors(from, to); };

    function arm(side, chestW, chestNew, dir, w, swing) {
      const ua = J['ua' + side], la = J['la' + side], cl = J['cl' + side], sx = side === 'L' ? 1 : -1;
      // 가슴 기준으로 본 대기 자세의 위팔·아래팔 방향
      _q.copy(chestW).invert();
      const ruA = _q2.copy(_q).multiply(W[ua]), ruL = _q3.copy(_q).multiply(W[la]);
      const uFrom = _a.copy(off[la]).applyQuaternion(ruA).normalize(), lFrom = _b.copy(off[J['lt' + side]]).applyQuaternion(ruL).normalize();
      const uTo = _c.copy(uFrom), lTo = _d.copy(lFrom);
      if (swing) { uTo.applyAxisAngle(X, swing[0]); lTo.applyAxisAngle(X, swing[1]); if (swing[2]) { uTo.lerp(_e.set(sx * .5, -.35, -.8).normalize(), swing[2]).normalize(); lTo.lerp(_e.set(sx * .35, -.15, -.92).normalize(), swing[2]).normalize(); } }
      if (w > 0) {
        _e.set(dir[0] * sx, dir[1], dir[2]).normalize(); uTo.lerp(_e, w).normalize();
        _e.set(dir[3] * sx, dir[4], dir[5]).normalize(); lTo.lerp(_e, w).normalize();
      }
      const nU = new Q().setFromUnitVectors(uFrom, uTo).multiply(ruA), nL = new Q().setFromUnitVectors(lFrom, lTo).multiply(ruL);
      // 가슴 → 빗장뼈(대기 그대로) → 위팔 → 아래팔
      const clLocal = B[cl].quaternion;
      B[ua].quaternion.copy(clLocal).invert().multiply(nU);
      B[la].quaternion.copy(nU).invert().multiply(nL);
    }

    const legTmp = { hip: new V(), ank: new V(), knee: new V() };
    function legPos(side) { // 대기 자세에서 발목·무릎 위치
      const u = J['ul' + side], l = J['ll' + side];
      _a.copy(B[J.hip].position).add(_b.copy(off[u]).applyQuaternion(W[J.hip]));
      legTmp.hip.copy(_a); legTmp.knee.copy(_a).add(_b.copy(off[l]).applyQuaternion(W[u]));
      legTmp.ank.copy(legTmp.knee).add(_b.copy(off[J['ft' + side]]).applyQuaternion(W[l]));
    }
    const IK = { R: { ank: new V(), pole: new V() }, L: { ank: new V(), pole: new V() } };
    function leg(side, hipPos, hipQ, foot, pitch) {
      const u = J['ul' + side], l = J['ll' + side], f = J['ft' + side], ik = IK[side], sx = side === 'L' ? 1 : -1;
      const root = _a.copy(off[u]).applyQuaternion(hipQ).add(hipPos);
      const tgt = _b.copy(ik.ank); tgt.x += foot[0] * sx * S; tgt.y += foot[1] * S; tgt.z += foot[2] * S;
      const d = _c.copy(tgt).sub(root); let L = d.length(); const max = (thigh + shin) * 0.995;
      if (L > max) { d.multiplyScalar(max / L); L = max; }
      L = Math.max(L, Math.abs(thigh - shin) + .02);
      d.normalize();
      const a = (thigh * thigh - shin * shin + L * L) / (2 * L), h = Math.sqrt(Math.max(0, thigh * thigh - a * a));
      const pole = _d.copy(ik.pole); pole.addScaledVector(d, -pole.dot(d)); if (pole.lengthSq() < 1e-6) pole.set(0, 0, 1); pole.normalize();
      const knee = _e.copy(root).addScaledVector(d, a).addScaledVector(pole, h);
      const dT = knee.clone().sub(root).normalize(), end = root.clone().addScaledVector(d, L), dS = end.sub(knee).normalize();
      const fT = _a.copy(off[l]).applyQuaternion(W[u]).normalize(), nU = new Q().setFromUnitVectors(fT, dT).multiply(W[u]);
      const fS = _a.copy(off[f]).applyQuaternion(W[l]).normalize(), nL = new Q().setFromUnitVectors(fS, dS).multiply(W[l]);
      _q.copy(hipQ).invert(); B[u].quaternion.copy(_q).multiply(nU);
      B[l].quaternion.copy(nU).invert().multiply(nL);
      _q2.setFromAxisAngle(X, pitch * D).multiply(W[f]);
      B[f].quaternion.copy(nL).invert().multiply(_q2);
    }

    // st: { move: 실제 속도/기본 속도(0~1.4), stun, turn(회전 속도), dead }
    function update(dt, st) {
      T += dt;
      inst.tick(T);
      for (let i = 0; i < N; i++) { if (par[i] < 0) W[i].copy(B[i].quaternion); else W[i].copy(W[par[i]]).multiply(B[i].quaternion); }
      for (const s of ['R', 'L']) {
        legPos(s); const ik = IK[s]; ik.ank.copy(legTmp.ank);
        ik.pole.copy(legTmp.knee).addScaledVector(legTmp.hip, -.5).addScaledVector(legTmp.ank, -.5); ik.pole.z += .06; ik.pole.normalize();
      }
      if (clip) ct += dt;
      sampleClip();
      const mv = st.move || 0, busy = clip ? Math.max(cur.wR, cur.wL) : 0;
      runW += ((mv > .05 ? 1 : 0) - runW) * Math.min(1, dt * 12);
      ph += dt * (8.2 * run.hz) * Math.max(.75, mv);
      stunW += ((st.stun ? 1 : 0) - stunW) * Math.min(1, dt * 12);
      lean += (clamp(st.turn || 0, -6, 6) * 2.2 * runW - lean) * Math.min(1, dt * 8);
      const sn = Math.sin(ph), cs = Math.cos(ph), rw = runW;

      // 골반
      const hip = B[J.hip], bob = Math.abs(Math.cos(ph)) * run.bob - run.bob * .5;
      hip.position.x += (cur.p[0] + sn * run.sway * .03 * rw) * S;
      hip.position.y += (cur.p[1] + (bob - .35) * rw - stunW * .5) * S;
      hip.position.z += cur.p[2] * S;
      _eu.set((run.ln * .35 * rw) * D, (-sn * 9 * rw) * D, (sn * run.sway * .5 * rw + Math.sin(T * 9) * 4 * stunW) * D);
      const hipD = new Q().setFromEuler(_eu), hipN = hipD.multiply(W[J.hip]);
      hip.quaternion.copy(hipN);
      // 허리·가슴·고개: 모델 축 기준으로 조금씩 나눠 돌림
      const add = (j, rx, ry, rz) => {
        if (!rx && !ry && !rz) return;
        _eu.set(rx * D, ry * D, rz * D); _q.setFromEuler(_eu); const P = W[par[j]];
        _q2.copy(P).invert().multiply(_q).multiply(P); B[j].quaternion.premultiply(_q2);
      };
      const sx = cur.s[0] + run.ln * .65 * rw + stunW * 16, sy = cur.s[1] + sn * 14 * rw * (1 - busy), sz = cur.s[2] - sn * run.sway * .6 * rw + Math.sin(T * 7) * 7 * stunW;
      add(J.spine, sx * .5, sy * .4, sz * .5); add(J.chest, sx * .5, sy * .6, sz * .5);
      add(J.neck, cur.h[0] * .4 - run.ln * .4 * rw + stunW * 4, cur.h[1] * .4, cur.h[2] * .4);
      add(J.head, cur.h[0] * .6 - run.ln * .3 * rw + stunW * 6, cur.h[1] * .6 - sn * 8 * rw * (1 - busy), cur.h[2] * .6 + Math.sin(T * 8 + 1) * 12 * stunW);
      // 팔
      const keep = run.keep ? 1 - run.keep : 1, arA = run.ar * D * rw;
      const swR = [-sn * arA, (-sn * arA * .8 - .45 * rw * keep * (run.back ? 0 : 1)), run.back ? rw * .85 : 0], swL = [sn * arA, (sn * arA * .8 - .45 * rw * keep * (run.back ? 0 : 1)), run.back ? rw * .85 : 0];
      if (rw > .01 || cur.wR > 0) arm('R', W[J.chest], null, cur.R, cur.wR, rw > .01 ? swR : null);
      if (rw > .01 || cur.wL > 0) arm('L', W[J.chest], null, cur.L, cur.wL, rw > .01 ? swL : null);
      // 다리: 발 궤적을 따라 IK
      for (const s of ['R', 'L']) {
        const f = cur['f' + s], p = s === 'L' ? ph : ph + Math.PI, a = Math.sin(p), b = Math.cos(p);
        const k = rw * (1 - Math.min(1, Math.abs(f[2]) * .5));
        const lift = Math.max(0, b) * run.up, fz = a * run.st;
        const ikx = -Math.max(0, Math.abs(IK[s].ank.x) / S - 1.0 - (run.wide || 0)) * .7;   // 달릴 때는 발을 몸 아래로 모음
        const homeZ = -IK[s].ank.z / S * .8;
        leg(s, hip.position, hipN, [f[0] + ikx * k, f[1] + lift * k, f[2] + (fz + homeZ) * k], f[3] + (b > 0 ? 28 * b * (a < 0 ? 1.4 : -.3) : 0) * k);
      }
      // 몸 전체
      const g = inst.root;
      g.rotation.set(cur.t * D, cur.y * D, -lean * D, 'YXZ'); g.position.set(0, 0, 0);
      if (st.dead) {
        if (deadT < 0) deadT = 0; deadT += dt;
        const u = clamp(deadT / .55, 0, 1), k = u < 1 ? u * u : 1, bnc = u >= 1 ? Math.max(0, .06 * Math.sin(Math.min(1, (deadT - .55) / .18) * Math.PI)) : 0;
        g.rotation.set(-k * 88 * D, 0, 0); g.position.y = (.16 * k + bnc + Math.sin(u * Math.PI) * .25) - clamp((deadT - 1.5) * .5, 0, 1.2); g.position.z = -.25 * k;
      } else deadT = -1;
      if (stunW > .02) g.rotation.z += Math.sin(T * 6) * .05 * stunW;
    }

    function play(name, o) {
      o = o || {}; let key = name;
      if (name === 'atk') key = cfg.atk[atkN++ % cfg.atk.length];
      else if (cfg[name] && name !== 'run' && name !== 'atk') key = cfg[name];
      const src = K[key]; if (!src) return key;
      const base = HITAT[key], hit = o.hit;
      // 맞는 순간(hit)이 게임의 선딜과 정확히 겹치도록 시간 비율을 다시 맞춤
      const keys = src.map(f => { let w = f[0]; if (hit !== undefined && base) w = w <= base ? w / base * hit : hit + (w - base) / (1 - base) * (1 - hit); return { w, e: f[1], o: f[2] || null }; });
      clip = { keys, name: key, hold: !!o.hold, loop: !!o.loop }; ct = 0; cdur = o.dur || .6;
      return key;
    }
    return {
      update, play, cfg, stop(n) { if (!n || (clip && clip.name === n)) clip = null; }, get clip() { return clip && clip.name; },
      hand(s, v) { return B[J['ha' + s]].getWorldPosition(v); }, chest(v) { return B[J.chest].getWorldPosition(v); }, head(v) { return B[J.head].getWorldPosition(v); },
      get phase() { return ph; }
    };
  }
  window.BioAnim = { make, K, H, RUN };
})();
