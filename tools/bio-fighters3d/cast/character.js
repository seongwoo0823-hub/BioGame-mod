// The neutrophil. Every table below was read off the reference sheet, in its own pixels (1 px = 1.6 mm).
import * as THREE from 'three';
import { SOLE, lerp, clamp, step, melt, tab, curve, add3, sub, dot, unit, cross, grad, onto, rayZ, nets, loft, ring, plate, ribbon, sheet, mirror, move, Pile } from './geo.js';
import { makePaint } from './paint.js';
import { makeLook } from './toon.js';
import { FACES, paintFace, headShape } from './face.js';
export const UNIT = .0016;
const C = { white: [243, 245, 249], teal: [111, 202, 216], lining: [92, 178, 198], dark: [71, 76, 89], black: [54, 58, 70], skin: [246, 211, 182], hair: [236, 240, 245], metal: [186, 190, 198], steel: [150, 156, 166], one: [255, 255, 255], blade: [168, 238, 248], bladeLo: [105, 212, 235] };

// ---------- skeleton: joint places [x, y down, z] ----------
export const BONES = [], B = {};
const bone = (name, parent, at) => { B[name] = BONES.length; BONES.push({ name, parent: parent ? B[parent] : -1, at }); };
bone('hips', null, [0, 745, 5]); bone('spine', 'hips', [0, 670, 5]); bone('chest', 'spine', [0, 585, 2]); bone('neck', 'chest', [0, 428, -4]); bone('head', 'neck', [0, 388, 4]);
for (const [s, k] of [['L', 1], ['R', -1]]) {
  bone('arm' + s, 'chest', [k * 120, 472, -25]); bone('fore' + s, 'arm' + s, [k * 178, 645, -33]); bone('hand' + s, 'fore' + s, [k * 214, 765, -9]); bone('elbow' + s, 'arm' + s, [k * 178, 645, -33]); bone('cap' + s, 'chest', [k * 120, 472, -25]);
  bone('thigh' + s, 'hips', [k * 52, 775, 12]); bone('shin' + s, 'thigh' + s, [k * 94, 1030, 14]); bone('foot' + s, 'shin' + s, [k * 107, 1278, -16]); bone('knee' + s, 'thigh' + s, [k * 94, 1030, 14]); bone('toe' + s, 'foot' + s, [k * 137, 1328, 58]);
}
// ---------- tables ----------
const TORSO = tab([[418, 40, 30, 38], [428, 62, 38, 52], [436, 88, 46, 58], [446, 106, 56, 64], [460, 114, 66, 69], [480, 114, 76, 71], [520, 109, 86, 71], [565, 103, 89, 67], [620, 95, 87, 60], [655, 99, 85, 58], [690, 98, 84, 58], [720, 99, 85, 60]]); // half width, front, back
const NECK = tab([[340, 30, 6, 30], [385, 32, 8, 32], [408, 32, 5, 33], [425, 37, 0, 38], [440, 52, -2, 44], [460, 70, 0, 46]]); // half width, middle z, half depth
const ARM = tab([[437, 100, 5, -25, 8], [443, 109, 17, -25, 20], [452, 120, 25, -25, 33], [466, 127, 27.5, -26, 42], [490, 131, 29, -27, 46], [525, 134, 32, -29, 46], [565, 141, 33, -32, 42], [600, 154, 37, -34, 39], [630, 164, 37, -34, 38], [660, 173, 33, -33, 35], [675, 178, 30, -31, 33]]); // middle x, half width, middle z, half depth
const LEG = tab([[700, 50, 47, 11, 59], [760, 50, 51, 11, 61], [800, 56, 57, 12, 65], [840, 64, 60, 14, 65], [870, 70, 55, 16, 61], [900, 72, 52, 17, 57], [950, 77, 47, 18, 51], [1000, 83, 42, 17, 45], [1040, 88, 40, 11, 43], [1065, 92, 42, 3, 45], [1095, 94, 47, -6, 47], [1112, 95, 43, -7, 44], [1130, 98, 45, -8, 47], [1146, 101, 38, -9, 41], [1160, 102, 30, -9, 34]]);
const SHAFT = tab([[1136, 101, 40, -9, 44], [1150, 101, 38, -9, 42], [1190, 102, 34, -12, 40], [1230, 107, 27.5, -15, 34], [1250, 108, 27, -17, 34], [1280, 107, 30, -20, 34], [1318, 106, 31, -22, 33]]);
const HEAD0 = [[237, 6, 14, 4, 4], [240, 17, 24, -10, 6], [250, 34, 44, -30, 6], [264, 43, 58, -45, 4], [282, 48.5, 70, -55, 2], [302, 50, 75.5, -59, 1], [322, 49.5, 77.5, -58, 1], [340, 48, 77, -54, 3], [352, 46.6, 75, -44, 6], [362, 44, 73.5, -26, 12], [372, 39.5, 72, -4, 24], [382, 31.5, 70.5, 12, 34], [390, 24.5, 69, 25, 42], [396, 18, 67.5, 36, 48], [401, 10, 64.5, 47, 54], [403.5, 3, 60, 55, 57]], FC = FACES.neutrophil, HS = headShape(FC, HEAD0, [1, 1, 1], 0), HEAD = tab(HS.rows); // half width, front, back, z of the widest place

const oval = (x, z, rx, rz, e = 2) => { const k = e == 2 ? Math.hypot(x / rx, z / rz) : Math.pow(Math.pow(Math.abs(x / rx), e) + Math.pow(Math.abs(z / rz), e), 1 / e); return k < .001 ? -Math.min(rx, rz) : Math.hypot(x, z) * (1 - 1 / k); };
const torso = (x, y, z) => Math.max(oval(x, z, TORSO.at(0, y), TORSO.at(z > 0 ? 1 : 2, y), 2.35), 416 - y, y - 716);
const neck = (x, y, z) => Math.max(oval(x, z - NECK.at(1, y), NECK.at(0, y), NECK.at(2, y)), 340 - y, y - 460);
const sleeve = (x, y, z) => { const a = Math.abs(x); return Math.max(oval(a - ARM.at(0, y), z - ARM.at(2, y), ARM.at(1, y), ARM.at(3, y), 2.15), 435 - y, y - 672); };
const coat = (x, y, z) => melt(torso(x, y, z), sleeve(x, y, z), 9);
const inner = (x, y, z) => melt(torso(x, y, z) + 4.5, neck(x, y, z), 12);
const leg = (x, y, z) => Math.max(oval(x - LEG.at(0, y), z - LEG.at(2, y), LEG.at(1, y), LEG.at(3, y), 2.2), 700 - y, y - 1156);
const legs = (x, y, z) => melt(leg(x, y, z), leg(-x, y, z), 9);
// foot, in its own turned frame: f forward from the ankle, s to the side
const TOEOUT = 20 * Math.PI / 180, AT = [107, 0, -16], fc = Math.cos(TOEOUT), fs = Math.sin(TOEOUT);
const toFoot = (x, z) => { const a = x - AT[0], b = z - AT[2]; return [a * fc - b * fs, a * fs + b * fc]; }, fromFoot = (s, f) => [AT[0] + s * fc + f * fs, AT[2] - s * fs + f * fc];
const FOOT = tab([[-42, 6, 1300], [-38, 20, 1286], [-28, 27, 1276], [0, 29, 1264], [30, 31, 1268], [55, 35, 1282], [80, 37, 1293], [102, 35, 1298], [114, 29, 1303], [122, 18, 1311]]); // half width, top
const shoe = (x, y, z) => { const [s, f] = toFoot(x, z), w = FOOT.at(0, f), t = FOOT.at(1, f), h = 1328 - t; return Math.max(oval(s, 1328 - y, w, h, 2.3), y - 1328, -42 - f, f - 122); };
const shaft = (x, y, z) => Math.max(oval(x - SHAFT.at(0, y), z - SHAFT.at(2, y), SHAFT.at(1, y), SHAFT.at(3, y)), 1138 - y, y - 1318);
const boot = (x, y, z) => melt(shaft(x, y, z), shoe(x, y, z), 14);
// coat tails: [x, z] at angle a from the front, for a height on the sheet
const TAIL = tab([[690, 103, 94, 64], [712, 106, 94, 67], [757, 126, 89, 80], [800, 145, 74, 90], [850, 164, 65, 99], [900, 181, 58, 107], [950, 199, 52, 115], [1000, 215, 47, 122], [1062, 228, 42, 129], [1140, 236, 38, 134]]);
const EDGE = tab([[690, 66], [760, 87], [800, 100], [900, 134], [1000, 163], [1080, 183], [1140, 193]]);
const tailAt = (a, y, off = 0) => [(TAIL.at(0, y) + off) * Math.sin(a), Math.cos(a) * (TAIL.at(Math.cos(a) > 0 ? 1 : 2, y) + off)];

// ---------- which bones carry a place ----------
const W = {
  only: n => { const w = [[B[n], 1]]; return () => w; },
  trunk: (x, y) => { const a = step(745, 670, y), b = step(645, 560, y); return [[B.hips, 1 - a], [B.spine, a * (1 - b)], [B.chest, a * b]]; },
  neck: (x, y) => { const t = step(440, 405, y), h = step(398, 376, y); return t <= 0 ? W.trunk(x, y) : [[B.chest, 1 - t], [B.neck, t * (1 - h)], [B.head, t * h]]; },
  arm: (x, y, z) => { const s = x > 0 ? 'L' : 'R', a = Math.abs(x), q = (a - 120) * .318 + (y - 472) * .948, f0 = step(160, 183, q), f = step(181, 206, q), h = step(745, 775, y); const c = step(-6, 62, q); return [[B['cap' + s], 1 - c], [B['arm' + s], c * (1 - f0)], [B['elbow' + s], c * (f0 - f)], [B['fore' + s], f * (1 - h)], [B['hand' + s], f * h]]; },
  coat: (x, y, z) => { const k = step(-13, 17, y < 565 ? torso(x, y, z) - sleeve(x, y, z) + (y < 480 ? 4 : 0) : (torso(x, y, z) - sleeve(x, y, z)) * 1.5); return [...W.trunk(x, y).map(e => [e[0], e[1] * (1 - k)]), ...W.arm(x, y, z).map(e => [e[0], e[1] * k])]; },
  leg: (x, y, z) => { const s = x > 0 ? 'L' : 'R', o = x > 0 ? 'R' : 'L', a = step(745, 835, y + (z < 0 ? -12 : 0)), k0 = step(1002, 1031, y), k = step(1029, 1058, y), m = y < 860 ? .5 + .5 * step(0, 14, Math.abs(x)) : 1, f = step(1262, 1296, y); return [[B.hips, 1 - a], [B['thigh' + s], a * (1 - k0) * m], [B['knee' + s], a * (k0 - k) * m], [B['thigh' + o], a * (1 - m)], [B['shin' + s], a * k * (1 - f)], [B['foot' + s], a * k * f]].sort((p, q) => q[1] - p[1]); },
  boot: (x, y, z) => { const s = x > 0 ? 'L' : 'R', f = step(1255, 1290, y), t = step(38, 62, toFoot(Math.abs(x), z)[1]) * f; return [[B['shin' + s], 1 - f], [B['foot' + s], f * (1 - t)], [B['toe' + s], t]]; },
};
// chains of the coat: four to each side, three bones long
const CH = 4, SEG = 3; export const CHAINS = [];
const HEM = tab([[0, 1134], [10, 1092], [22, 1064], [45, 1046], [75, 1026], [100, 1018]]), hemY = t => HEM.at(0, t * 100);
const tailPoint = (t, v, off = 0) => { const y = lerp(702, hemY(t), v), r = TAIL.at(0, y) + off, a0 = Math.asin(clamp(EDGE.at(0, y) / r)), gap = y > 890 ? (y - 890) * .155 : 0, a1 = Math.PI - Math.asin(clamp((gap + .3) / r)), a = lerp(a0, a1, t), [x, z] = tailAt(a, y, off), wave = v * v * 7 * Math.sin(t * 15 + .6) * step(0, .1, t) * step(1, .9, t); return [x + wave * Math.sin(a), y, z + wave * Math.cos(a)]; };
for (const [s, k] of [['L', 1], ['R', -1]]) for (let c = 0; c < CH; c++) {
  const pts = []; for (let i = 0; i <= SEG; i++) { const p = tailPoint(c / (CH - 1), i / SEG); pts.push([p[0] * k, p[1], p[2]]); }
  const ids = []; for (let i = 0; i < SEG; i++) { bone(`tail${s}${c}${i}`, i ? `tail${s}${c}${i - 1}` : 'hips', pts[i]); ids.push(BONES.length - 1); }
  CHAINS.push({ side: k, c, pts, ids });
}
const tailW = (s, t, v) => { const c = clamp(t * (CH - 1), 0, CH - 1.0001), i = c | 0, f = c - i, q = v * SEG, w = []; if (v < .05) return [[B.hips, 1]]; for (const [ch, cw] of [[i, 1 - f], [i + 1, f]]) for (let j = 0; j < SEG; j++) { const a = j ? step(j - .3, j + .3, q) : 1, b = j < SEG - 1 ? step(j + .7, j + 1.3, q) : 0; w.push([B[`tail${s}${ch}${j}`], cw * (a - b)]); } return w; };

export function buildCharacter() {
  const look = makeLook(), shared = look.u, { toon, outline, flat } = look, { texture, L } = makePaint(); shared.uPaint.value = texture; shared.uUnit.value = UNIT; { const f = paintFace(FC), rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255); shared.uArt.value = f.texture; shared.uCell.value.set(f.R, f.y0, 0, 0); shared.uEye.value.set(...FC.iris); shared.uMap.value.set(1, 334.5, 0, 334.5); ['uI1', 'uI2', 'uI3'].forEach((n, i) => shared[n].value.set(...rgb(FC.c[i]))); }
  const body = new Pile(), hair = new Pile(), hands = { open: new Pile(), grip: new Pile(), openL: new Pile(), gripL: new Pile() }, swords = { hand: new Pile(), back: new Pile() };
  const shell = (x, y, z) => Math.min(coat(x, y, z), legs(x, y, z)), both = (m, fn) => { fn(m, 'L', 1); fn(mirror(m), 'R', -1); };
  const ao = (reach = 15, f = shell) => (x, y, z, n) => { const d = f(x + n[0] * reach, y + n[1] * reach, z + n[2] * reach) / reach; return .5 - .42 * clamp(.85 - d, 0, 1); };
  const frontC = rayZ(coat), backC = rayZ(coat, -1), frontL = rayZ(legs);

  // ----- shirt and neck, coat, trousers -----
  body.add(nets(inner, [-112, 366, -82], [112, 712, 98], 5), { color: (x, y, z, side) => side ? C.skin : C.one, front: L.shirt, back: null, w: W.neck, open: (x, y, z, n) => y < 470 && Math.abs(x) < 50 ? .72 : .6 });
  body.add(nets(coat, [-212, 412, -92], [212, 722, 104], 4.6), { color: C.one, front: L.coatF, back: L.coatB, w: W.coat, open: ao(16) });
  body.add(nets(legs, [-150, 696, -74], [150, 1162, 98], 5), { color: C.one, front: L.legF, back: L.legB, w: W.leg, open: ao(14) });
  // ----- boots -----
  both(nets(boot, [58, 1132, -66], [200, 1334, 122], 3.6), m => body.add(m, { color: C.white, w: W.boot, open: .58 }));
  { // sole with a heel
    const out = []; for (let i = 0; i < 44; i++) { const a = i / 44 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), f = 40 + 82 * Math.sign(c) * Math.pow(Math.abs(c), .8); out.push([FOOT.at(0, clamp(f, -38, 118)) * Math.sign(s) * Math.pow(Math.abs(s), .55) * 1.05, f]); }
    const lay = (g, y0) => out.map(([s, f]) => { const [x, z] = fromFoot(s * g, 40 + (f - 40) * (.985 + (g - 1) * .5)); return [x, y0(f), z]; }), low = f => f > -4 && f < 14 ? 1339 : 1348 - (f > 104 ? (f - 104) * .22 : 0);
    both(loft([lay(1.06, () => 1321), lay(1.13, () => 1323), lay(1.12, f => low(f) - 2), lay(1, low)]), m => body.add(m, { color: C.dark, w: W.boot, crease: 50 }));
  }
  const around = (T, off, tilt = 0) => (a, [o, y]) => { const s = Math.sin(a), c = Math.cos(a), yy = y + tilt * c; return [T.at(0, y) + (T.at(1, y) + off + o) * s, yy, T.at(2, y) + (T.at(3, y) + off + o) * c]; };
  const band = (y0, y1, t = 3) => [[-2, y0], [t, y0], [t + .4, (y0 + y1) / 2], [t, y1], [-2, y1]];
  both(ring(band(1160, 1190, 3.5), around(SHAFT, 1), 40), m => body.add(m, { color: C.dark, w: W.boot }));
  both(ring(band(1133, 1150, 2), around(SHAFT, 2, 4), 40), m => body.add(m, { color: C.white, w: W.boot, open: .6 }));
  const frontB = rayZ(boot);
  both(plate([[85, 1236], [130, 1236], [129, 1251], [87, 1251]], frontB, 7), m => body.add(m, { color: C.white, w: W.boot, open: .6 }));
  both(plate([[90, 1141], [120, 1138], [122, 1158], [88, 1158]], frontB, 7), m => body.add(m, { color: C.white, w: W.boot, open: .6 }));
  for (const dx of [87, 93, 122, 128]) both(ribbon(boot, [[dx, 1190, 24], [dx + 1, 1220, 18], [dx + 2, 1262, 28]], .5, 0, .8, 14), m => body.add(m, { color: [120, 124, 142], w: W.boot }));
  { const p = []; for (const [s, y] of [[-33, 1322], [-30, 1296], [-18, 1275], [0, 1268], [18, 1275], [30, 1296], [33, 1322]]) { const f = 34 - (y - 1268) * .32, [x, z] = fromFoot(s, f); p.push([x, y, z]); } both(ribbon(boot, p, 8.5, 1, 3.4, 26), m => body.add(m, { color: C.dark, w: W.boot })); }
  { const p = []; for (const s of [-34, -26, -12, 0, 12, 26, 34]) { const [x, z] = fromFoot(s, 72 - Math.abs(s) * .42); p.push([x, 1290 + Math.abs(s) * .9, z]); } both(ribbon(boot, p, .45, 0, .7, 24), m => body.add(m, { color: [120, 124, 142], w: W.boot })); }
  // ----- knee pads and the strap round the thigh -----
  const kneeC = [94, 1022], KNEE = [[78, 978], [111, 973], [126, 1027], [113, 1065], [88, 1070], [64, 1032]];
  both(plate(KNEE, frontL, 5, { bevel: .08, dome: 1 }), m => body.add(m, { color: C.black, w: W.leg, open: .62 }));
  both(plate(KNEE.map(p => [lerp(kneeC[0], p[0], .8), lerp(kneeC[1], p[1], .8)]), frontL, 7.5, { bevel: .16, dome: 3, base: 3 }), m => body.add(m, { color: [92, 97, 109], w: W.leg, open: .62 }));
  body.add(ring(band(888, 912, 3), around(LEG, 1), 48), { color: C.black, w: W.leg });
  body.add(plate([[104, 874], [121, 872], [123, 904], [107, 908]], frontL, 7), { color: C.dark, w: W.leg });
  // ----- shirt tails -----
  const tailZ = (x, y) => Math.max(frontL(x, Math.max(y, 712)) + .5, 88 * Math.sqrt(Math.max(.02, 1 - (x / 101) ** 2)) - (y - 700) * .04);
  for (const k of [-1, 1]) body.add(plate([[k * 93, 704], [k * -20, 704], [k * -13, 728], [k * 4, 748], [k * 37, 791], [k * 92, 768]], tailZ, k > 0 ? 3 : 1.4, { bevel: .05 }), { color: C.white, w: (x, y) => { const a = step(745, 850, y) * .5; return [[B.hips, 1 - a], [x > 0 ? B.thighL : B.thighR, a]]; }, open: .62 });
  // ----- coat tails -----
  { const [o, i, r] = sheet(56, 30, (t, v) => tailPoint(t, v), 3.2);
    for (const [s, k] of [['L', 1], ['R', -1]]) [o, i, r].forEach((m, q) => {
      const g = k > 0 ? m : mirror(m), n = [], w = (x, y, z) => { const a = Math.abs(x); // back from the place to (t, v)
        const ang = Math.atan2(a / TAIL.at(0, y), z / TAIL.at(z > 0 ? 1 : 2, y)), a0 = Math.asin(clamp(EDGE.at(0, y) / TAIL.at(0, y))), t = clamp((ang - a0) / (Math.PI - a0)); return tailW(s, t, clamp((y - 702) / (hemY(t) - 702))); };
      body.add(g, q == 0 ? { color: C.one, layer: { uv: (u, v) => L.tail.uv(u * 1000, v * 1000) }, useUV: true, w, open: (x, y) => .56 - .25 * step(730, 706, y) } : { color: q == 1 ? C.lining : C.white, w, open: q == 1 ? .30 : .6 });
    }); }
  // ----- belt -----
  const waist = (off = 0) => (a, [o, y]) => { const s = Math.sin(a), c = Math.cos(a), e = 2 / 2.35, rx = 100, rz = c > 0 ? 88 : 66, x = Math.sign(s) * Math.pow(Math.abs(s), e) * rx, z = Math.sign(c) * Math.pow(Math.abs(c), e) * rz, n = unit([x / rx / rx, 0, z / rz / rz]); return [x + n[0] * (o + off), y, z + n[2] * (o + off)]; };
  body.add(ring(band(670, 706, 6), waist(1), 72), { color: C.dark, w: W.trunk, open: .5 });
  const beltZ = (x, y) => { const u = clamp(Math.abs(x) / 100); return 88 * Math.pow(1 - Math.pow(u, 2.35), 1 / 2.35) + 1; }, beltB = (x, y) => -beltZ(x, y) * 66 / 88;
  for (const k of [-1, 1]) { body.add(plate([[k * 65, 668], [k * 76, 668], [k * 77, 712], [k * 66, 712]], beltZ, 9), { color: C.white, w: W.trunk, open: .6 }); body.add(plate([[k * 56, 666], [k * 66, 666], [k * 67, 710], [k * 57, 710]], beltB, 9, { dir: -1 }), { color: C.white, w: W.trunk, open: .6 }); }
  { const r = [], X = 36, Y = 23, q = 5; for (const [cx, cy, a0] of [[X - q, 694 - Y + q, -90], [X - q, 694 + Y - q, 0], [-X + q, 694 + Y - q, 90], [-X + q, 694 - Y + q, 180]]) for (let i = 0; i <= 4; i++) { const a = (a0 + i * 22.5) * Math.PI / 180; r.push([cx + q * Math.cos(a), cy + q * Math.sin(a)]); }
    body.add(plate(r, (x) => 89 - x * x * .003, 16, { bevel: .05, sub: 9 }), { color: C.one, layer: L.buckle, w: W.trunk, kind: 'cloth', open: .7 }); }
  // strap and pouch on his left hip
  const hipS = (x, y, z) => { if (z > 15 && Math.abs(x) < 84) return (z - tailZ(x, y) - 1.5) * Math.sqrt(Math.max(.1, 1 - (x / 101) ** 2)); const a = Math.atan2(x, z), r = Math.hypot(x, z), q = tailAt(a, y); return r - Math.max(Math.hypot(...q), Math.cos(a) > .45 ? 96 : 0); };
  const hipW = () => [[B.hips, 1]];
  body.add(ribbon(hipS, [[10, 708, 95], [42, 731, 88], [82, 752, 68], [112, 764, 40], [128, 762, 0], [96, 742, -58], [50, 718, -72], [6, 697, -72]], 11, 2, 2.6, 56), { color: C.dark, w: hipW });
  { const at = (sx, sy, sz) => { const t = .16, yaw = 1.05, u = sx * Math.cos(t) - sy * Math.sin(t), v = sx * Math.sin(t) + sy * Math.cos(t); return [131 + u * Math.cos(yaw) + sz * Math.sin(yaw), 760 + v, 46 - u * Math.sin(yaw) + sz * Math.cos(yaw)]; };
    const box = (x, y, z, cx = 0, cy = 0, cz = 0, r = 4) => { const q = (s, d) => [[-x + r, -y], [x - r, -y], [x, -y + r], [x, y - r], [x - r, y], [-x + r, y], [-x, y - r], [-x, -y + r]].map(p => at(cx + p[0] * s, cy + p[1] * s, cz + d)); return loft([q(.92, -z), q(1, -z + 2.5), q(1, z - 2.5), q(.92, z)]); };
    body.add(box(25, 44, 14, 0, 0, 0, 7), { color: C.black, w: hipW }); body.add(box(27, 20, 17, 0, -26, 0, 7), { color: C.dark, w: hipW }); body.add(box(5, 15, 3, 0, -8, 18, 2), { color: C.steel, kind: 'metal', w: hipW }); }
  body.add(plate([[52, 722], [63, 725], [55, 752], [44, 747]], (x, y) => tailZ(x, y), 11), { color: C.metal, kind: 'metal', w: hipW });
  // ----- lapels and collar -----
  for (const k of [-1, 1]) {
    const q = p => [k * p[0], p[1]], z = (x, y) => frontC(x, y) + clamp((Math.abs(x) - 52) * .05, 0, 4);
    body.add(plate([[52, 466], [68, 459], [109, 479], [53, 606]].map(q), z, 5, { bevel: .03 }), { color: C.white, w: W.coat, open: .66 });
    body.add(plate([[53.5, 471], [68, 466], [98, 483.5], [54, 590]].map(q), z, 7, { bevel: .02, base: 3 }), { color: C.teal, w: W.coat, open: .60 });
    const sx = k * 87, sy = 490, zz = z(sx, sy) + 7, dome = []; for (const [r, h] of [[6.5, -1], [6.5, 1.5], [4.5, 3.6], [1, 4.4]]) dome.push(Array.from({ length: 16 }, (_, i) => [sx + r * Math.cos(i * Math.PI / 8), sy + r * Math.sin(i * Math.PI / 8), zz + h])); body.add(loft(dome), { color: C.metal, kind: 'metal', w: W.coat });
  }
  const topC = [[0, 372, -66], [40, 375, -60], [76, 383, -38], [96, 391, 4], [106, 398, 44], [109, 400, 74]], lowC = [[0, 432, -56], [34, 434, -50], [60, 438, -28], [68, 444, 8], [66, 452, 40], [52, 466, 74]];
  const collar = (u, v, grow = 0) => { const s = u * 2 - 1, t = Math.abs(s), k = s < 0 ? -1 : 1, a = curve(topC, t), b = curve(lowC, t), p = add3(b, sub(a, b), 1 - v), bow = Math.sin(v * Math.PI) * -5 * (1 - t * .6); return [k * (p[0] + bow * t), p[1], p[2] - bow * (1 - t)]; };
  const chestW = (x, y, z) => [[B.chest, 1]];
  { const [o, i, r] = sheet(72, 12, (u, v) => collar(u, v), 3.4); const inn = o.nor[2] > 0; // which side looks at the neck
    for (const [m, isIn] of [[o, inn], [i, !inn], [r, false]]) body.add(m, { color: C.white, w: chestW, open: isIn ? .42 : (x, y) => y > 415 ? .46 : .58 });
    // teal inside, short of the edge
    const [a, b, c] = sheet(64, 10, (u, v) => { const s = lerp(.055, .945, u), p = collar(s, lerp(.13, 1, v)), q = collar(s, lerp(.13, 1, v) + .01), e = collar(s + .005, lerp(.13, 1, v)), n = unit(cross(sub(e, p), sub(q, p))), side = Math.sign(dot(n, sub([0, p[1], 10], p))) || 1; return add3(p, n, side * 5); }, 1.2);
    for (const m of [a, b, c]) body.add(m, { color: C.teal, w: chestW, open: (x, y, z) => z < 30 ? .12 : .52 }); }
  for (const k of [-1, 1]) { const p = collar(.5 + k * .37, .42), c = unit([p[0], 0, p[2] * .3]), d = []; const u = unit(cross(c, [0, 1, 0])); for (const [r, h] of [[5, 2], [5, 6], [3, 7.4]]) d.push(Array.from({ length: 14 }, (_, i) => { const a = i * Math.PI / 7; return add3(add3(add3(p, c, h), u, r * Math.cos(a)), [0, 1, 0], r * Math.sin(a)); })); body.add(loft(d), { color: C.metal, kind: 'metal', w: chestW }); }
  // ----- harness -----
  for (const k of [-1, 1]) body.add(ribbon(coat, [[-86, 480, 60], [-87, 456, 46], [-86, 436, 14], [-83, 435, -20], [-64, 462, -62], [-32, 497, -74], [0, 525, -74], [40, 556, -73], [82, 580, -56], [103, 588, -18]].map(p => [p[0] * k, p[1], p[2]]), 13, k > 0 ? 2 : 3.5, 3.2, 70), { color: C.dark, w: W.trunk, open: .5 });
  { const d = r => [[0, 525 - 27 * r], [27 * r, 525], [0, 525 + 27 * r], [-27 * r, 525]]; body.add(plate(d(1), backC, 10, { dir: -1, bevel: .12 }), { color: C.metal, kind: 'metal', w: chestW }); body.add(plate(d(.66), backC, 13, { dir: -1, bevel: .3, base: 8 }), { color: [208, 211, 217], kind: 'metal', w: chestW }); }
  // ----- turned-up sleeves, forearm, wristband -----
  const tilted = (c, axis, rx, rz) => { const u = unit(cross(axis, [0, 0, 1])), v = unit(cross(u, axis)); return (a, [o, h, g = 1]) => add3(add3(add3(c, axis, h), u, (rx * g + o) * Math.cos(a)), v, (rz * g + o) * Math.sin(a)); };
  const cuff = tilted([177, 652, -33], unit([.40, .92, .04]), 40, 42), wrist = tilted([213, 762, -10], unit([.28, .96, .12]), 24.5, 24);
  const W2 = (x, y, z) => W.arm(x, y, z);
  both(ring([[-5, -4], [1, -6], [3.5, -3], [3.5, 7], [-4, 7]], cuff, 44), m => body.add(m, { color: C.white, w: W2, open: .58 }));
  both(ring([[-4, 2], [2.5, 3], [1.5, 20], [-1, 39], [-3, 41], [-8, 40], [-9, 10]], cuff, 44), m => body.add(m, { color: C.teal, w: W2, open: .54 }));
  both(ring([[-4, -13], [0, -14], [1.5, -11], [0, 10], [-1, 13], [-5, 13]], wrist, 36), m => body.add(m, { color: C.teal, w: W2, open: .54 }));
  { const R = [[655, 176, 27, -32, 29], [690, 187, 26, -27, 27], [715, 197, 24, -21, 24], [745, 208, 20, -13, 20], [772, 216, 17, -7, 18]].map(([y, x, rx, z, rz]) => Array.from({ length: 28 }, (_, i) => { const a = i / 28 * Math.PI * 2; return [x + rx * Math.cos(a), y, z + rz * Math.sin(a)]; })); both(loft(R), m => body.add(m, { color: C.skin, kind: 'skin', w: W2, open: (x, y) => lerp(.25, .62, step(690, 712, y)) })); }

  // ----- hands: u across toward the thumb, n out of the back, d down -----
  const handAt = [[214, 768, -8]], yaw = 1.0, U = [-Math.sin(yaw) * .82, .02, Math.cos(yaw) * 1], Uu = unit([-.62, 0, .785]), Nn = unit([.785, 0, .62]), Dd = [.10, .99, .10];
  const place = (u, n, d) => [214 + Uu[0] * u + Nn[0] * n + Dd[0] * d, 766 + Dd[1] * d, -8 + Uu[2] * u + Nn[2] * n + Dd[2] * d];
  const cap = (p, a, b, r0, r1) => { const ab = sub(b, a), t = clamp(dot(sub(p, a), ab) / dot(ab, ab)); return Math.hypot(...sub(p, add3(a, ab, t))) - lerp(r0, r1, t); };
  const makeHand = (pile, curls, thumb) => {
    const fingers = [[-20, 68, 22, 13, 11, 6.2], [-7, 73, 26, 16, 12, 6.8], [7, 74, 28, 18, 13, 7], [20.5, 71, 26, 16, 12, 6.9]].map(([u, d, a, b, c, r], i) => { let p = [u, 0, d], an = 0, out = (u) * .0045, S = []; [a, b, c].forEach((l, j) => { an += curls[j] * (1.12 - i * .06); const q = [p[0] + out * l, p[1] - Math.sin(an) * l, p[2] + Math.cos(an) * l]; S.push([p, q, r - j * .5, r - .5 - j * .5]); p = q; }); return S; });
    { let p = [20, -3, 18]; const S = []; [[26, 0], [17, 1], [13, 2]].forEach(([l, j]) => { const v = unit(thumb[j]), q = add3(p, v, l); S.push([p, q, 9.5 - j * 1.3, 8 - j * 1.1]); p = q; }); fingers.push(S); }
    const palm = p => { const w = lerp(19, 28.5, step(0, 58, p[2])), t = lerp(14, 11.5, step(0, 60, p[2])), q = [Math.abs(p[0]) - w + 7, Math.abs(p[1]) - t + 7, Math.abs(p[2] - 34) - 41 + 7]; return Math.hypot(Math.max(q[0], 0), Math.max(q[1], 0), Math.max(q[2], 0)) + Math.min(0, Math.max(...q)) - 7; };
    const glove = (a, b, c) => { const p = [a, b, c]; let d = palm(p); fingers.forEach((S, i) => { const s = S[0], cut = add3(s[0], sub(s[1], s[0]), i == 4 ? .95 : .80), ax = unit(sub(s[1], s[0])); d = melt(d, Math.max(cap(p, s[0], s[1], s[2] + 1.6, s[3] + 1.6), dot(sub(p, cut), ax)), i == 4 ? 7 : 2.4); }); return d; };
    const skinF = S => (a, b, c) => { const p = [a, b, c]; let d = 99; for (const s of S) d = melt(d, cap(p, s[0], s[1], s[2], s[3]), 2); return d; };
    const put = m => { const pos = []; for (let i = 0; i < m.pos.length; i += 3) pos.push(...place(m.pos[i], m.pos[i + 1], m.pos[i + 2])); const nor = []; for (let i = 0; i < m.nor.length; i += 3) nor.push(...unit([0, 1, 2].map(k => Uu[k] * m.nor[i] + Nn[k] * m.nor[i + 1] + Dd[k] * m.nor[i + 2]))); return { ...m, pos, nor }; };
    const g = put(nets(glove, [-42, -46, -12], [56, 22, 104], 2.6)), F = fingers.map(S => { const all = S.flatMap(s => [s[0], s[1]]), lo = [0, 1, 2].map(k => Math.min(...all.map(p => p[k])) - 10), hi = [0, 1, 2].map(k => Math.max(...all.map(p => p[k])) + 10); return put(nets(skinF(S), lo, hi, 2.1)); });
    const out = []; const win = plate([[-12, 20], [14, 18], [15, 42], [-13, 44]], () => 11.6, 1.6, { sub: 9 }); const wp = []; for (let i = 0; i < win.pos.length; i += 3) wp.push(...place(win.pos[i], win.pos[i + 2], win.pos[i + 1]));
    for (const s of pile.sides) { const q = s == 'L' ? m => m : mirror, w = W.only('hand' + s); pile.add(q(g), { color: C.black, w, open: .55 }); F.forEach(m => pile.add(q(m), { color: C.skin, kind: 'skin', w, open: .58 })); pile.add(q({ pos: wp, idx: win.idx }), { color: C.skin, kind: 'skin', w, open: .66 }); }
  };
  const relaxed = [.16, .34, .26], th = [[.62, -.42, .75], [.28, -.40, .95], [.05, -.34, 1]];
  hands.openL.sides = ['L']; makeHand(hands.openL, relaxed, th); hands.gripL.sides = ['L']; makeHand(hands.gripL, [1.25, 1.55, .85], [[.50, -.75, .55], [-.45, -.85, .5], [-.95, -.35, .25]]); hands.open.sides = ['R']; makeHand(hands.open, relaxed, th);
  hands.grip.sides = ['R']; makeHand(hands.grip, [1.25, 1.55, .85], [[.50, -.75, .55], [-.45, -.85, .5], [-.95, -.35, .25]]);

  // ----- head -----
  const sect = (y, grow = 0) => { const hw = HEAD.at(0, y) + grow, zf = HEAD.at(1, y) + grow, zb = HEAD.at(2, y) - grow, zc = HEAD.at(3, y); return a => { const s = Math.sin(a), c = Math.cos(a), e = 2 / (c > 0 ? 2.3 : 2.1); return [Math.sign(s) * Math.pow(Math.abs(s), e) * hw, y, zc + (c > 0 ? zf - zc : zc - zb) * Math.sign(c) * Math.pow(Math.abs(c), e)]; }; };
  { const ys = []; for (let y = 237; y < 325; y += 5) ys.push(y); for (let y = 325; y < 400; y += 1.8) ys.push(y); ys.push(400, 401.8, 403.2);
    const A = []; for (let i = -70; i <= 70; i++) { const t = i / 70; A.push((Math.abs(t) * .35 + .65 * t * t) * Math.sign(t) * Math.PI * .62); } for (let i = 1; i < 26; i++) A.push(Math.PI * .62 + i / 26 * Math.PI * .76);
    const R = ys.map(y => { const f = sect(y); return A.map(a => { const p = f(a); if (Math.abs(a) < 1.2) { const k = clamp(1 - Math.abs(p[0]) / HS.wide(y)); p[2] += HS.bump(y) * k * k * (3 - 2 * k); } return p; }); });
    body.add(loft(R), { color: C.skin, kind: 'face', w: W.only('head'), crease: 70, open: (x, y, z, n) => lerp(lerp(.5, .98, step(2, 24, z)), .12, step(.45, .85, n[1])) });
    const ear = (x, y, z) => { const e = [(x - 53 - (z < 2 ? (2 - z) * .22 : 0)), (y - 341) * .96 + (z - 0) * .2, z + 2]; const d = oval(Math.hypot(e[1] / 20.5, e[2] / 12.5) * 20, e[0], 20, 5), h = Math.hypot(x - 60, (y - 336) * .62, (z - 0) * 1.1) - 8.5; return Math.max(d, -h); };
    both(nets(ear, [38, 312, -24], [72, 368, 20], 2.2), m => body.add(m, { color: C.skin, kind: 'skin', w: W.only('head'), open: (x, y, z) => Math.abs(Math.abs(x) - 56) < 3.4 && Math.hypot((y - 336) * .62, z * 1.1) < 8 ? .2 : .6 })); }

  // ----- hair: a cap over the skull, then locks traced from the front, side and back drawings -----
  const HC = [4, 300, 0], HW = W.only('head');
  { const open = y => y < 292 ? 0 : lerp(0, 1.95, step(290, 322, y)), R = [], ys = []; for (let y = 230; y <= 376; y += 6) ys.push(y);
    const at = (u, v) => { const y = lerp(231, 377, v), g = y < 345 ? 9.5 : lerp(9.5, 5, (y - 345) / 32), o = open(y), a = lerp(o, Math.PI * 2 - o, u); if (y < 262) { const t = (262 - y) / 31, q = sect(262, g)(a), k = Math.sqrt(Math.max(0, 1 - t * t)); return [q[0] * k + 5 * (1 - k), y + 1, q[2] * k + 5 * (1 - k)]; } const p = sect(Math.min(y, 350), g)(a); if (y > 340) { const s = step(340, 377, y); p[0] *= 1 - .24 * s; p[2] = lerp(p[2], p[2] * .62 - 3, s); p[1] = y; } return p; };
    for (const m of sheet(64, 30, at, 3)) hair.add({ ...m, uv: undefined }, { color: C.hair, kind: 'hair', w: HW, open: (x, y, z) => lerp(.60, .10, step(318, 346, y)) }); }
  const lock = (pts, w, th, { open = .56, sway = 1, root = .22, n = 16, flatten = 1 } = {}) => {
    const R = [], S = [];
    for (let i = 0; i <= n; i++) { const t = i / n, sink = Math.pow(Math.max(0, 1 - t / .3), 2) * 11, p0 = curve(pts, t), p = add3(p0, unit(sub(p0, HC)), -sink), d = unit(sub(curve(pts, Math.min(1, t + .03)), curve(pts, Math.max(0, t - .03)))); let o = sub(p, HC); o = unit(add3(o, d, -dot(o, d))); const s = unit(cross(d, o)), k = Math.max(.012, (root + (1 - root) * Math.sin(Math.min(1, t / .38) * Math.PI / 2)) * (t < .38 ? 1 : Math.pow(1 - (t - .38) / .62, .92))), W = w / 2 * k, T = th * Math.max(.04, Math.pow(1 - t * t, .7));
      R.push([[1, 0], [.62, .58], [.22, .95], [-.22, .95], [-.62, .58], [-1, 0], [-.4, -.5], [.4, -.5]].map(([a, b]) => add3(add3(p, s, a * W), o, b * T))); for (let j = 0; j < 8; j++) S.push(sway * t); }
    const m = loft(R); m.sway = [...S, 0, sway]; hair.add(m, { color: C.hair, kind: 'hair', w: HW, crease: 62, open: (x, y, z) => open - (z < -6 ? .34 * step(312, 338, y) : 0) });
  };
  const O = [25, 243, 52]; // the whorl
  // crest
  lock([[24, 246, 50], [6, 229, 44], [-16, 223, 32], [-32, 206, 26]], 38, 9, { open: .62 });
  lock([[27, 250, 58], [36, 236, 60], [32, 222, 60], [19, 210, 56]], 20, 6, { root: .4 });
  lock([[14, 240, 30], [-14, 229, 6], [-38, 230, -22], [-52, 226, -46]], 46, 9, { open: .62 });
  // page-left spikes
  lock([[10, 243, 30], [-34, 238, 12], [-66, 251, -14], [-91, 254, -42]], 44, 10, { open: .60 });
  lock([[2, 246, 30], [-46, 256, 26], [-74, 288, 2], [-97, 304, -28]], 48, 11, { open: .57 });
  lock([[-30, 268, 20], [-62, 292, 10], [-73, 318, -2], [-86, 333, -8]], 40, 10, { open: .50 });
  lock([[-46, 290, 0], [-62, 316, -8], [-66, 334, -14], [-69, 352, -16]], 32, 8, { open: .40 });
  // page-right spikes
  lock([[28, 245, 40], [50, 243, 22], [66, 256, 2], [82, 268, -22]], 40, 10, { open: .58 });
  lock([[30, 248, 40], [58, 260, 24], [74, 284, 4], [93, 294, -24]], 42, 10, { open: .57 });
  lock([[34, 262, 26], [62, 284, 12], [74, 308, 0], [91, 320, -6]], 40, 10, { open: .52 });
  lock([[48, 284, 6], [64, 308, -6], [70, 324, -12], [82, 337, -16]], 34, 8, { open: .44 });
  lock([[50, 300, -4], [60, 322, -14], [64, 338, -16], [70, 351, -18]], 28, 7, { open: .36 });
  // back of the head, as the side and back drawings have it
  lock([[10, 240, 14], [2, 238, -28], [-10, 247, -58], [-22, 258, -80]], 50, 9, { open: .60 });
  lock([[16, 241, 10], [32, 244, -28], [40, 258, -54], [48, 272, -76]], 46, 9, { open: .58 });
  lock([[0, 250, -44], [-6, 268, -62], [-12, 284, -74], [-14, 296, -88]], 52, 10, { open: .56 });
  lock([[-26, 250, -34], [-44, 272, -50], [-54, 290, -58], [-66, 304, -66]], 46, 10, { open: .56 });
  lock([[24, 252, -44], [30, 274, -60], [34, 292, -70], [36, 308, -82]], 48, 10, { open: .55 });
  lock([[40, 254, -24], [56, 276, -38], [66, 294, -46], [78, 308, -52]], 44, 10, { open: .54 });
  lock([[-8, 274, -66], [-14, 298, -72], [-24, 314, -76], [-30, 326, -84]], 42, 9, { open: .50 });
  lock([[16, 274, -66], [14, 298, -73], [10, 316, -77], [8, 330, -85]], 42, 9, { open: .50 });
  lock([[-46, 282, -44], [-56, 304, -50], [-62, 322, -52], [-70, 336, -56]], 38, 9, { open: .44 });
  lock([[50, 284, -42], [56, 306, -48], [60, 324, -52], [66, 338, -56]], 38, 9, { open: .44 });
  for (const [x, z, e, y] of [[-46, -34, -54, 356], [-30, -50, -36, 362], [-12, -58, -14, 368], [8, -59, 10, 372], [26, -53, 30, 364], [44, -36, 50, 357]]) lock([[x * .95, 306, z * 1.18], [x, 326, z * 1.16], [x * 1.05, 344, z * 1.08], [e, y, z * 1.02]], 30, 6, { open: .18 });
  // fringe
  lock([[22, 246, 52], [-6, 258, 70], [-36, 280, 62], [-60, 297, 44]], 40, 8, { open: .60, sway: .5 }); // over everything, to page left
  lock([[23, 247, 54], [2, 266, 79], [-24, 292, 83], [-38, 330, 72]], 36, 7, { open: .57, sway: .6 });
  lock([[24, 248, 56], [16, 268, 84], [1, 300, 96], [-15, 349, 88]], 34, 8, { open: .60, sway: .7 }); // the long one between the eyes
  lock([[24, 252, 60], [18, 278, 88], [10, 306, 93], [2, 337, 87]], 20, 5, { open: .55, sway: .7 });
  lock([[20, 250, 60], [10, 262, 88], [6, 280, 102], [8, 299, 112]], 24, 6, { open: .57, sway: .6 }); // the one that points forward in profile
  lock([[-14, 262, 60], [-38, 286, 60], [-49, 318, 48], [-46, 362, 40]], 32, 8, { open: .55, sway: .5 });
  lock([[-30, 272, 44], [-54, 300, 34], [-59, 328, 24], [-55, 354, 18]], 28, 7, { open: .48, sway: .5 });
  lock([[26, 249, 56], [36, 270, 74], [42, 302, 68], [43, 350, 54]], 32, 8, { open: .59, sway: .5});
  lock([[28, 249, 50], [46, 268, 58], [55, 306, 40], [48, 364, 30]], 34, 8, { open: .57, sway: .5 });
  lock([[34, 254, 40], [58, 280, 36], [64, 304, 22], [70, 322, 14]], 30, 8, { open: .52, sway: .5 });
  lock([[-46, 344, -10], [-45, 360, -8], [-41, 376, -6], [-36, 392, -4]], 15, 4, { open: .12, sway: .5 }); lock([[46, 344, -10], [45, 360, -8], [41, 376, -6], [36, 392, -4]], 15, 4, { open: .12, sway: .5 });

  // ----- the phagocyte blade: a along it from the pommel, b across -----
  const sword = (pile, put, w) => {
    const K = 1.62, bar = (rows, half) => loft(rows.map(([a, b, t]) => [[b, 0], [half ? b * half : b * .45, t], [half ? -b * half : -b * .45, t], [-b, 0], [half ? -b * half : -b * .45, -t], [half ? b * half : b * .45, -t]].map(([u, v]) => put(a * K, u * K, v * K))));
    const add = (m, o) => pile.add(m, { w, ...o });
    for (const k of [-1, 1]) add(loft([[126, 19, 2.6], [147, 34, 2.6], [150, 33, 2.8], [160, 25, 3], [178, 22, 3], [325, 22, 2.7], [345, 18, 2.2], [381, .4, .3]].map(([a, b, t]) => [[b, 0], [b * .45, t], [-.6, t], [-.6, -t], [b * .45, -t]].map(([u, v]) => put(a * K, u * k * K, v * K)))), { color: k > 0 ? C.blade : C.bladeLo, kind: 'glow', crease: 30, open: .8 });
    add(bar([[140, 13, 3.4], [326, 13, 3.4], [352, .4, 3]], .7), { color: [198, 203, 210], crease: 20, open: .7 });
    add(bar([[124, 19, 4.6], [146, 21, 4.6], [150, 14, 4.6], [178, 12, 4.4], [206, .4, 3.8]], .4), { color: C.dark, crease: 20, open: .6 });
    const poly = (pts, t, o) => add(loft([pts.map(p => put(p[0] * K, p[1] * K, -t * K * .8)), pts.map(p => put(p[0] * K, p[1] * K, t * K))]), { crease: 35, ...o });
    const circ = (r, c = 115, n = 24) => Array.from({ length: n }, (_, i) => [c + r * Math.cos(i / n * Math.PI * 2), r * Math.sin(i / n * Math.PI * 2)]);
    for (const k of [-1, 1]) add(loft([[14, 116, 10], [26, 114, 7.5], [38, 109, 6.5], [46, 104, 8.5], [53, 98, 11.5], [58, 95, 7]].map(([b, a, h]) => [[a - h, 0], [a - h * .5, 4.4], [a + h * .5, 4.4], [a + h, 0], [a + h * .5, -4.4], [a - h * .5, -4.4]].map(([p, t]) => put(p * K, b * k * K, t * K)))), { color: C.steel, kind: 'metal', crease: 30 });
    poly(circ(22), 6.2, { color: C.steel, kind: 'metal' });
    { const m = loft([circ(17).map(p => put(p[0] * K, p[1] * K, -7.4 * K)), circ(17).map(p => put(p[0] * K, p[1] * K, 7.4 * K))]); add(m, { color: C.teal, kind: 'glow', open: .8 }); }
    for (const side of [1, -1]) { const m = plate(circ(15.5, 0, 24).map(p => p), () => 0, 0, { sub: 9 }), uv = [], pos = []; for (let i = 0; i < m.pos.length; i += 3) { uv.push(m.pos[i], m.pos[i + 1]); pos.push(...put((115 + m.pos[i]) * K, m.pos[i + 1] * K, side * (7.7 + (m.pos[i + 2] > -1 ? .3 : 0)) * K)); } add({ pos, idx: m.idx, uv }, { color: C.one, kind: 'glow', layer: L.core, useUV: true, open: .9 }); }
    const rod = rows => loft(rows.map(([a, r]) => Array.from({ length: 16 }, (_, i) => put(a * K, r * K * Math.cos(i * Math.PI / 8), r * K * .85 * Math.sin(i * Math.PI / 8)))));
    { const r = []; for (let i = 0; i <= 14; i++) { r.push([14 + i * 5.7, 6.6], [14 + i * 5.7 + 1, 7.6], [14 + i * 5.7 + 4.6, 7.6]); } add(rod(r), { color: C.black, crease: 40 }); }
    add(rod([[88, 9], [96, 9.5]]), { color: C.steel, kind: 'metal' });
    poly(circ(13.5, 2, 6), 6, { color: C.steel, kind: 'metal' }); poly(circ(6, 2, 16), 7.6, { color: [214, 222, 230], kind: 'metal' });
  };
  // held: the grip runs through the closed right hand
  { const c0 = place(0, -23, 66), al = unit(add3(add3([0, 0, 0], Uu, 1), Dd, .55)), nn = unit(add3(Nn, al, -dot(Nn, al))), ac = unit(cross(al, nn)); const put = (a, b, t) => { const p = add3(add3(add3(c0, al, a - 54 * 1.62), nn, t), ac, b); return [-p[0], p[1], p[2]]; }; sword(swords.hand, put, W.only('handR')); }
  { const o = [62, 474, -101], al = unit([-.55, 1, -.03]), ac = unit(cross(al, [0, 0, 1])); const nn = unit(cross(ac, al)); const put = (a, b, t) => add3(add3(add3(o, al, a - 60), ac, b), nn, t); sword(swords.back, put, W.only('chest')); }

  // ---------- put together ----------
  const root = new THREE.Group(), bones = BONES.map(b => { const o = new THREE.Bone(); o.name = b.name; return o; });
  BONES.forEach((b, i) => { const p = b.parent < 0 ? [0, SOLE, 0] : BONES[b.parent].at; bones[i].position.set(b.at[0] - p[0], p[1] - b.at[1], b.at[2] - p[2]); if (b.parent >= 0) bones[b.parent].add(bones[i]); });
  const rig = new THREE.Group(); rig.scale.setScalar(UNIT); rig.add(bones[0]); root.add(rig); root.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones), parts = {}; let tris = 0;
  for (const [name, pile] of [['body', body], ['hair', hair], ['handOpen', hands.open], ['handGrip', hands.grip], ['openL', hands.openL], ['gripL', hands.gripL], ['swordHand', swords.hand], ['swordBack', swords.back]]) {
    const g = pile.build(THREE), pair = new THREE.Group(); tris += g.index.count / 3;
    for (const m of [toon, outline]) { const s = new THREE.SkinnedMesh(g, m); s.frustumCulled = false; rig.add(s); s.updateMatrixWorld(true); s.bind(skeleton, s.matrixWorld); parts[name] = parts[name] || []; parts[name].push(s); }
  }
  const show = (n, v) => parts[n].forEach(m => m.visible = v);
  // the fringe's shadow on the face: the hair seen flat from the front, once
  const castFringe = renderer => {
    const rt = new THREE.WebGLRenderTarget(640, 720, { depthBuffer: false }), cam = new THREE.OrthographicCamera(-80, 80, SOLE - 230, SOLE - 410, -400, -16), sc = new THREE.Scene(), m = new THREE.Mesh(hairGeo, flat); m.frustumCulled = false; sc.add(m); cam.position.z = 0; cam.updateMatrixWorld();
    const old = renderer.getClearColor(new THREE.Color()).clone(), oa = renderer.getClearAlpha(); renderer.setClearColor(0, 1); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(sc, cam); renderer.setRenderTarget(null); renderer.setClearColor(old, oa); shared.uFringe.value = rt.texture;
  };
  const hairGeo = parts.hair[0].geometry;
  const by = Object.fromEntries(BONES.map((b, i) => [b.name, bones[i]]));
  return { axis: { D: Dd, N: Nn, U: Uu, w: [214, 766, -8] }, root, rig, bones, by, show, castFringe, tris: Math.round(tris), look, BONES, B, CHAINS, tall: 1.83, texture, pose: { hand: { R: 'low' }, back: {}, none: {} }, fist(v) { this.run = v; const g = this.held || v; show('handGrip', g); show('handOpen', !g); show('gripL', v); show('openL', !v); }, setWeapon(v) { this.held = v == 'hand'; this.fist(this.run); show('swordHand', v == 'hand'); show('swordBack', v == 'back'); } };
}
