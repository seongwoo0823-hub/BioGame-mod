// 에피토프: 31관절 뼈대 · 모습(플레이어 갑옷/적 19종/보스 6/NPC) · 무기 모델 · 자세와 동작 재생
import * as THREE from 'three';
import { Kit, meshOf, toon } from '../bio-egg/models.js';

const D2R = Math.PI / 180;
export const SKEL = [
  ['hips', 'body', [0, 0, 0]], ['spine1', 'hips', [0, 0.1, 0]], ['spine2', 'spine1', [0, 0.13, 0]], ['chest', 'spine2', [0, 0.13, 0]],
  ['neck', 'chest', [0, 0.27, 0]], ['head', 'neck', [0, 0.09, 0]], ['jaw', 'head', [0, 0.04, 0.06]],
  ...[['L', 1], ['R', -1]].flatMap(([s, x]) => [
    [s + 'clav', 'chest', [x * 0.07, 0.22, 0]], [s + 'upper', s + 'clav', [x * 0.17, -0.01, 0]], [s + 'fore', s + 'upper', [0, -0.3, 0]],
    [s + 'hand', s + 'fore', [0, -0.27, 0]], [s + 'fing', s + 'hand', [0, -0.09, 0.01]], [s + 'thumb', s + 'hand', [x * 0.035, -0.03, 0.04]],
    [s + 'thigh', 'hips', [x * 0.12, -0.05, 0]], [s + 'shin', s + 'thigh', [0, -0.41, 0]], [s + 'foot', s + 'shin', [0, -0.4, 0]], [s + 'toe', s + 'foot', [0, -0.07, 0.13]],
  ]),
  ['cape1', 'chest', [0, 0.2, -0.17]], ['cape2', 'cape1', [0, -0.22, 0]], ['cape3', 'cape2', [0, -0.22, 0]], ['cape4', 'cape3', [0, -0.22, 0]],
];
const JN = SKEL.map((s) => s[0]).filter((n) => !n.startsWith('cape'));

const seg = (fn, mat, outline = 0.03) => { const k = new Kit({ outline }); fn(k); const m = meshOf(k.build(), mat); m.traverse((o) => { if (o.isMesh && o.material.type === 'MeshToonMaterial') o.castShadow = true; }); return m; };
const limb = (col, len, w, o = {}) => seg((k) => { k.add('cap', col, { p: [0, -len / 2, 0], s: [w, len, w * (o.d || 1)] }); o.extra && o.extra(k, len); }, undefined, o.ol ?? 0.03);

export function buildRig() {
  const root = new THREE.Group(), body = new THREE.Group(); body.position.y = 0.95; root.add(body);
  const J = { root, body };
  for (const [n, p, pos] of SKEL) { const g = new THREE.Group(); g.position.set(...pos); J[p].add(g); J[n] = g; }
  root.userData.J = J;
  return root;
}
export function clearLook(J) { for (const [n] of SKEL) { const g = J[n]; for (let i = g.children.length - 1; i >= 0; i--) if (!g.children[i].isGroup || g.children[i].userData.part) g.remove(g.children[i]); } }
const put = (J, n, m) => { m.userData.part = true; J[n].add(m); return m; };

// ---------------------------------------------------------------- 공용 몸 만들기
// sp: {skin, a, b, c, bulk, torso, head(k), helm, cape, pads, wings, tail}
function dress(J, sp) {
  const A = sp.a, B = sp.b || sp.a, C = sp.c || '#3a3048', W = sp.bulk || 1;
  // 골반·척추·가슴
  put(J, 'hips', seg((k) => { k.add('cap', B, { p: [0, 0, 0], s: [0.34 * W, 0.1, 0.24 * W], r: [0, 0, Math.PI / 2] }); if (sp.skirt !== false) for (const s of [-1, 1]) k.add('box', A, { p: [s * 0.13 * W, -0.1, 0.03], s: [0.13 * W, 0.18, 0.2 * W], r: [0, 0, s * 0.15] }); if (sp.belt) k.add('box', sp.belt, { p: [0, 0.04, 0.12 * W], s: [0.16, 0.08, 0.03], outline: false }); }));
  put(J, 'spine1', seg((k) => k.add('cap', C, { p: [0, 0.07, 0], s: [0.26 * W, 0.04, 0.2 * W], r: [0, 0, Math.PI / 2] })));
  put(J, 'spine2', seg((k) => k.add('cap', sp.torso === 'robe' ? B : A, { p: [0, 0.07, 0], s: [0.3 * W, 0.06, 0.22 * W], r: [0, 0, Math.PI / 2] })));
  put(J, 'chest', seg((k) => {
    if (sp.torso === 'grape') { for (let i = 0; i < 12; i++) { const a = i * 2.4, r = 0.08 + (i % 3) * 0.06; k.sph(i % 3 ? A : B, [Math.cos(a) * r * W, 0.05 + (i / 12) * 0.32, Math.sin(a) * r * 0.8 * W], 0.13 * W); } }
    else if (sp.torso === 'blob') { k.sph(A, [0, 0.12, 0], [0.3 * W, 0.26, 0.24 * W]); k.sph(B, [0.05, 0.16, 0.12 * W], [0.1, 0.08, 0.06], { outline: false }); }
    else { k.add('cap', A, { p: [0, 0.12, 0], s: [0.42 * W, 0.14, 0.27 * W], r: [0, 0, Math.PI / 2] }); k.add('box', B, { p: [0, 0.12, 0.13 * W], s: [0.26 * W, 0.2, 0.04], outline: false }); }
    if (sp.nuc) for (const [x, y] of [[-0.06, 0.17], [0.05, 0.15], [0, 0.08], [0.07, 0.07]]) k.sph(sp.nuc, [x, y, 0.16 * W], 0.035, { outline: false });
    if (sp.chestFx) sp.chestFx(k, W);
    if (sp.torso === 'robe') k.add('cone', B, { p: [0, -0.32, 0], s: [0.34 * W, 0.9, 0.3 * W], r: [Math.PI, 0, 0] });
  }));
  put(J, 'neck', seg((k) => k.add('cyl', sp.skin || C, { p: [0, 0.04, 0], s: [0.07, 0.1, 0.07] })));
  put(J, 'head', seg((k) => sp.head(k), sp.headMat));
  if (sp.eyes) put(J, 'head', seg((k) => { for (const s of [-1, 1]) k.sph(sp.eyes, [s * (sp.eyeGap || 0.06), sp.eyeY || 0.12, sp.eyeZ || 0.19], sp.eyeR || 0.026, { outline: false }); }, toon('eye' + sp.eyes, { emissive: sp.eyes, ei: 1 }), 0));
  for (const s of ['L', 'R']) {
    const sx = s === 'L' ? 1 : -1;
    put(J, s + 'clav', seg((k) => { k.add('sph', sp.pads || A, { p: [sx * 0.1 * W, 0, 0], s: [0.14 * W, 0.1, 0.14 * W] }); if (sp.spikes) for (let i = 0; i < 2; i++) k.add('cone', sp.spikes, { p: [sx * (0.12 + i * 0.06) * W, 0.08, (i - 0.5) * 0.08], s: [0.03, 0.14, 0.03], r: [0, 0, -sx * 0.5] }); }));
    put(J, s + 'upper', limb(sp.arm || A, 0.28, 0.12 * W)); put(J, s + 'fore', limb(sp.fore || B, 0.25, 0.11 * W, { extra: sp.cuff ? (k) => k.add('cyl', sp.cuff, { p: [0, -0.2, 0], s: [0.07 * W, 0.08, 0.07 * W], outline: false }) : null }));
    put(J, s + 'hand', seg((k) => k.add('box', sp.hand || C, { p: [0, -0.045, 0], s: [0.08 * W, 0.09, 0.06 * W] }))); put(J, s + 'fing', limb(sp.hand || C, 0.06, 0.07 * W, { d: 0.75, ol: 0 })); put(J, s + 'thumb', limb(sp.hand || C, 0.05, 0.035 * W, { ol: 0 }));
    put(J, s + 'thigh', limb(sp.leg || C, 0.38, 0.14 * W)); put(J, s + 'shin', limb(sp.shin || A, 0.36, 0.12 * W, { extra: (k) => k.sph(B, [0, 0, 0.03], [0.07 * W, 0.07, 0.06]) }));
    put(J, s + 'foot', seg((k) => k.add('box', sp.boot || '#3a3048', { p: [0, -0.04, 0.05], s: [0.11 * W, 0.08, 0.18 * W] }))); put(J, s + 'toe', seg((k) => k.add('box', sp.boot || '#3a3048', { p: [0, -0.01, 0.03], s: [0.11 * W, 0.06, 0.07 * W] }), undefined, 0));
  }
  if (sp.cape) for (let i = 1; i <= 4; i++) put(J, 'cape' + i, seg((k) => k.add('box', i % 2 ? sp.cape : shade(sp.cape, -0.06), { p: [0, -0.11, 0], s: [(0.4 + i * 0.03) * W, 0.23, 0.025] }), undefined, 0.02));
  if (sp.extra) sp.extra(J, W);
}
function shade(hex, d) { const c = new THREE.Color(hex); const h = {}; c.getHSL(h); return '#' + c.setHSL(h.h, h.s, Math.max(0, Math.min(1, h.l + d))).getHexString(); }

// 투구 모양
const HELM = {
  none: (k, L) => { k.sph('#f2d0b0', [0, 0.13, 0], [0.17, 0.19, 0.18]); k.add('sph', '#6a4a3a', { p: [0, 0.22, -0.03], s: [0.18, 0.12, 0.17] }); },
  knight: (k, L) => { k.sph(L.a, [0, 0.13, 0], [0.19, 0.2, 0.2]); k.add('box', '#241e3a', { p: [0, 0.12, 0.16], s: [0.24, 0.08, 0.06], outline: false }); k.add('cone', L.crest || '#ff6a8a', { p: [0, 0.38, -0.03], s: [0.04, 0.22, 0.1], r: [-0.4, 0, 0] }); },
  horned: (k, L) => { k.sph(L.a, [0, 0.13, 0], [0.2, 0.19, 0.2]); k.add('box', '#1a1010', { p: [0, 0.1, 0.17], s: [0.22, 0.06, 0.05], outline: false }); for (const s of [-1, 1]) k.add('cone', '#f0e0c0', { p: [s * 0.2, 0.26, 0], s: [0.05, 0.22, 0.05], r: [0, 0, -s * 0.9] }); },
  hood: (k, L) => { k.sph(L.c, [0, 0.12, 0], [0.18, 0.19, 0.19]); k.add('cone', L.a, { p: [0, 0.2, -0.04], s: [0.22, 0.42, 0.22], r: [-0.25, 0, 0] }); k.add('box', '#0a0a10', { p: [0, 0.09, 0.15], s: [0.2, 0.1, 0.06], outline: false }); },
  sallet: (k, L) => { k.sph(L.a, [0, 0.14, -0.01], [0.19, 0.18, 0.21]); k.add('cyl', L.b, { p: [0, 0.07, -0.02], s: [0.21, 0.04, 0.23], outline: false }); k.add('box', '#2a1a1a', { p: [0, 0.12, 0.17], s: [0.22, 0.04, 0.05], outline: false }); },
  hat: (k, L) => { k.sph('#e8d0b0', [0, 0.12, 0], [0.17, 0.18, 0.18]); k.add('cyl', L.a, { p: [0, 0.25, 0], s: [0.34, 0.03, 0.34] }); k.add('cone', L.a, { p: [0, 0.42, -0.04], s: [0.17, 0.36, 0.17], r: [-0.3, 0, 0] }); },
  mush: (k, L) => { k.sph('#d8c8b0', [0, 0.12, 0], [0.17, 0.18, 0.18]); k.add('sph', L.a, { p: [0, 0.28, 0], s: [0.34, 0.16, 0.34] }); for (let i = 0; i < 5; i++) k.sph(L.b, [Math.cos(i * 1.3) * 0.2, 0.36, Math.sin(i * 1.3) * 0.2], 0.035, { outline: false }); },
  capsid: (k, L) => { k.add('ico', L.a, { p: [0, 0.15, 0], s: 0.2 }); k.add('box', '#1a1a2a', { p: [0, 0.13, 0.15], s: [0.2, 0.05, 0.06], outline: false }); k.add('cyl', L.b, { p: [0, 0.38, 0], s: [0.04, 0.16, 0.04] }); },
  crystal: (k, L) => { k.add('dode', L.a, { p: [0, 0.14, 0], s: 0.19 }); for (let i = 0; i < 3; i++) k.add('cone', L.b, { p: [(i - 1) * 0.08, 0.34, -0.02], s: [0.04, 0.18 - Math.abs(i - 1) * 0.05, 0.04] }); k.add('box', '#1a2a3a', { p: [0, 0.12, 0.17], s: [0.2, 0.05, 0.04], outline: false }); },
  royal: (k, L) => { k.sph(L.b, [0, 0.13, 0], [0.18, 0.19, 0.19]); k.add('cyl', L.a, { p: [0, 0.27, 0], s: [0.16, 0.08, 0.16] }); for (let i = 0; i < 5; i++) k.add('cone', '#ffd27a', { p: [Math.cos(i * 1.26) * 0.14, 0.34, Math.sin(i * 1.26) * 0.14], s: [0.03, 0.08, 0.03] }); k.add('box', '#3a1a2a', { p: [0, 0.12, 0.17], s: [0.22, 0.05, 0.04], outline: false }); },
  crown: (k, L) => { k.sph(L.a, [0, 0.13, 0], [0.19, 0.2, 0.2]); k.add('tor', L.b, { p: [0, 0.3, 0], s: [0.16, 0.16, 0.2], r: [Math.PI / 2, 0, 0] }); for (let i = 0; i < 7; i++) k.add('cone', L.b, { p: [Math.cos(i * 0.9) * 0.16, 0.38, Math.sin(i * 0.9) * 0.16], s: [0.025, 0.12, 0.025] }); k.add('box', '#2a1a10', { p: [0, 0.12, 0.17], s: [0.24, 0.06, 0.05], outline: false }); },
};

/** 플레이어 모습: 갑옷 세트(부위별)에 따라 */
export function lookPlayer(J, armor, ARMOR) {
  clearLook(J);
  const L = (slot) => ARMOR[armor[slot] || 'stem'].look;
  const h = L('head'), b = L('body'), a = L('arms'), l = L('legs');
  dress(J, { a: b.a, b: b.b, c: b.c, nuc: b.nuc, cape: b.cape, arm: a.a, fore: a.b, hand: a.c, cuff: '#c8a860', leg: l.c, shin: l.a, boot: shade(l.c, -0.08), belt: '#c8a860',
    head: (k) => (HELM[h.helm] || HELM.none)(k, h), eyes: h.helm === 'none' || h.helm === 'hat' || h.helm === 'mush' ? null : '#9af0ff' });
}

// ---------------------------------------------------------------- 적 모습
const eyeHead = (col, glow) => (k) => { k.sph(col, [0, 0.13, 0], [0.18, 0.19, 0.19]); };
export const LOOKS = {
  rbchusk: { a: '#d84a4a', b: '#a83a3a', c: '#5a2a2a', skin: '#e07070', torso: 'blob', skirt: false, arm: '#e07070', fore: '#c85a5a', hand: '#a84a4a', leg: '#8a3a3a', shin: '#c85a5a', boot: '#4a2020', eyes: '#ffe04a',
    head: (k) => { k.add('cyl', '#e85a5a', { p: [0, 0.13, 0], s: [0.2, 0.12, 0.2], r: [Math.PI / 2, 0, 0] }); k.add('cyl', '#b83a3a', { p: [0, 0.13, 0.05], s: [0.1, 0.03, 0.1], r: [Math.PI / 2, 0, 0], outline: false }); }, eyeZ: 0.09, eyeY: 0.17, eyeGap: 0.07 },
  ecoli: { a: '#b8e07a', b: '#7a5a3a', c: '#6a8a3a', skin: '#c8ea8a', arm: '#a8d86a', fore: '#7a5a3a', hand: '#4a5a2a', leg: '#6a8a3a', shin: '#a8d86a', boot: '#3a4a20', belt: '#7a5a3a', eyes: '#ff4a4a',
    head: (k) => { k.add('cap', '#c8ea8a', { p: [0, 0.16, 0], s: [0.3, 0.2, 0.3] }); k.add('cyl', '#8a8a9a', { p: [0, 0.32, 0], s: [0.22, 0.1, 0.22] }); k.add('cone', '#8a8a9a', { p: [0, 0.44, 0], s: [0.05, 0.14, 0.05] }); },
    extra: (J) => { put(J, 'chest', seg((k) => { for (let i = 0; i < 6; i++) k.add('cap', '#e8f0a0', { p: [Math.sin(i) * 0.15, 0.05 - i * 0.02, -0.18 - i * 0.03], s: [0.025, 0.5, 0.025], r: [0.6 + i * 0.1, 0, Math.sin(i * 2) * 0.5] }); }, undefined, 0)); } },
  staph: { a: '#f2c84a', b: '#ffd86a', c: '#c8902a', torso: 'grape', skirt: false, arm: '#f0c040', fore: '#ffd060', hand: '#c8902a', leg: '#c8902a', shin: '#f0c040', boot: '#6a4a1a', bulk: 1.3, eyes: '#c81a1a',
    head: (k) => { k.sph('#ffd86a', [0, 0.14, 0], 0.2); k.sph('#f2c84a', [0.15, 0.26, -0.05], 0.11); k.sph('#f2c84a', [-0.15, 0.24, -0.03], 0.1); k.add('box', '#5a2a1a', { p: [0, 0.04, 0.18], s: [0.14, 0.03, 0.03], outline: false }); }, eyeZ: 0.17, eyeY: 0.15 },
  sporehusk: { a: '#7a8a5a', b: '#c8ff7a', c: '#4a4a3a', skin: '#a8a888', arm: '#8a8a6a', fore: '#6a7a4a', hand: '#4a4a3a', leg: '#4a4a3a', shin: '#7a8a5a', eyes: '#c8ff7a',
    head: (k) => { k.sph('#a8a888', [0, 0.12, 0], [0.17, 0.18, 0.18]); for (let i = 0; i < 6; i++) k.add('cap', i % 2 ? '#c8ff7a' : '#e8e0c8', { p: [Math.cos(i) * 0.13, 0.28 + (i % 3) * 0.04, Math.sin(i) * 0.1], s: [0.04, 0.12, 0.04], r: [Math.sin(i) * 0.5, 0, Math.cos(i) * 0.5] }); for (let i = 0; i < 3; i++) k.sph('#e8e0c8', [Math.cos(i * 2) * 0.14, 0.36, Math.sin(i * 2) * 0.1], 0.06); },
    chestFx: (k) => { for (let i = 0; i < 4; i++) k.sph('#c8ff7a', [Math.cos(i * 1.7) * 0.18, 0.1 + i * 0.05, 0.12], 0.04, { outline: false }); } },
  mushmage: { a: '#5a3a6a', b: '#7a5a8a', c: '#3a2a48', torso: 'robe', skin: '#e8dcc8', arm: '#6a4a7a', fore: '#6a4a7a', hand: '#e8dcc8', leg: '#3a2a48', shin: '#4a3058', eyes: '#8aff4a',
    head: (k) => { k.sph('#e8dcc8', [0, 0.11, 0], 0.17); k.add('sph', '#c84a3a', { p: [0, 0.3, 0], s: [0.42, 0.2, 0.42] }); for (let i = 0; i < 7; i++) k.sph('#fff', [Math.cos(i) * 0.25, 0.4, Math.sin(i) * 0.25], 0.04, { outline: false }); k.add('cyl', '#f0e8d8', { p: [0, 0.22, 0], s: [0.36, 0.03, 0.36], outline: false }); }, eyeY: 0.1, eyeZ: 0.15 },
  slimegiant: { a: '#e8c84a', b: '#f6e08a', c: '#c8a02a', torso: 'blob', skirt: false, skin: '#e8c84a', arm: '#e8c84a', fore: '#f0d05a', hand: '#d8b03a', leg: '#c8a02a', shin: '#e8c84a', boot: '#a8801a', bulk: 1.35, eyes: '#3a1a0a',
    head: (k) => { k.sph('#f0d05a', [0, 0.1, 0], [0.24, 0.2, 0.22]); k.sph('#e8c84a', [0.12, 0.22, -0.05], 0.1); }, eyeR: 0.035, eyeZ: 0.2,
    extra: (J, W) => { for (const n of ['Lfore', 'Rfore', 'Lshin', 'Rshin']) put(J, n, seg((k) => { for (let i = 0; i < 3; i++) k.sph('#f6e08a', [Math.cos(i * 2) * 0.07, -0.1 - i * 0.06, Math.sin(i * 2) * 0.07], 0.06, { outline: false }); }, undefined, 0)); } },
  moldhunter: { a: '#3a7a8a', b: '#7ad8c8', c: '#1a3a4a', skin: '#c8e8d8', arm: '#3a7a8a', fore: '#2a5a6a', hand: '#1a3a4a', leg: '#1a3a4a', shin: '#3a7a8a', cape: '#2a6a5a', eyes: '#aaffee',
    head: (k) => { k.sph('#c8e8d8', [0, 0.12, 0], [0.16, 0.18, 0.17]); k.add('cone', '#3a8a7a', { p: [0, 0.22, -0.03], s: [0.22, 0.4, 0.22], r: [-0.3, 0, 0] }); for (let i = 0; i < 6; i++) k.sph('#7ad8c8', [Math.cos(i) * 0.2, 0.26 + i * 0.02, Math.sin(i) * 0.15 - 0.05], 0.04, { outline: false }); k.add('box', '#0a2020', { p: [0, 0.1, 0.14], s: [0.2, 0.08, 0.05], outline: false }); } },
  phageknight: { a: '#c8d0e8', b: '#7a8ad8', c: '#3a4a6a', skin: '#a8b0c8', arm: '#a8b0c8', fore: '#c8d0e8', hand: '#3a4a6a', leg: '#3a4a6a', shin: '#c8d0e8', boot: '#2a3048', eyes: '#7af0ff',
    head: (k) => { k.add('ico', '#d8e0f0', { p: [0, 0.22, 0], s: 0.22 }); k.add('cyl', '#7a8ad8', { p: [0, 0.03, 0], s: [0.06, 0.12, 0.06] }); k.add('box', '#1a1a3a', { p: [0, 0.22, 0.17], s: [0.2, 0.06, 0.05], outline: false }); }, eyeY: 0.22, eyeZ: 0.19,
    extra: (J) => { put(J, 'hips', seg((k) => { for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; k.add('cyl', '#8a90a8', { p: [Math.cos(a) * 0.22, -0.18, Math.sin(a) * 0.18], s: [0.02, 0.4, 0.02], r: [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5] }); } }, undefined, 0)); } },
  coronamonk: { a: '#8a3a6a', b: '#d84aa8', c: '#3a1a30', torso: 'robe', skin: '#d8a0c0', arm: '#8a3a6a', fore: '#8a3a6a', hand: '#d8a0c0', leg: '#3a1a30', shin: '#5a2a4a', eyes: '#ffe04a',
    head: (k) => { k.sph('#d84aa8', [0, 0.14, 0], 0.18); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; k.add('cyl', '#f08ac8', { p: [Math.cos(a) * 0.22, 0.14 + Math.sin(a * 2) * 0.03, Math.sin(a) * 0.22], s: [0.02, 0.12, 0.02], r: [Math.sin(a) * 1.4, 0, -Math.cos(a) * 1.4] }); k.sph('#ffe07a', [Math.cos(a) * 0.29, 0.14, Math.sin(a) * 0.29], 0.035, { outline: false }); } }, eyeY: 0.14, eyeZ: 0.16 },
  prion: { a: '#b8a8d8', b: '#e8d8ff', c: '#4a3a6a', skirt: false, torso: 'robe', skin: '#c8b8e8', arm: '#a898c8', fore: '#c8b8e8', hand: '#e8d8ff', leg: '#4a3a6a', shin: '#6a5a8a', eyes: '#ff6aff',
    head: (k) => { for (let i = 0; i < 7; i++) { const t = i / 7; k.add('cap', i % 2 ? '#c8b8e8' : '#9a8ac8', { p: [Math.sin(t * 9) * 0.08, 0.05 + t * 0.32, Math.cos(t * 9) * 0.06], s: [0.12, 0.08, 0.12], r: [t * 3, t * 5, 0] }); } }, eyeY: 0.16, eyeZ: 0.11 },
  retropriest: { a: '#4a5a8a', b: '#e8c87a', c: '#2a2a4a', torso: 'robe', skin: '#c8c0e0', arm: '#4a5a8a', fore: '#4a5a8a', hand: '#c8c0e0', leg: '#2a2a4a', shin: '#3a4a6a', eyes: '#7affc8',
    head: (k) => { k.sph('#c8c0e0', [0, 0.12, 0], 0.17); k.add('cone', '#e8c87a', { p: [0, 0.36, 0], s: [0.14, 0.34, 0.14] }); for (let i = 0; i < 8; i++) k.sph(i % 2 ? '#ff4ab0' : '#7affc8', [Math.sin(i * 0.8) * 0.05, 0.25 + i * 0.03, 0.08 + Math.cos(i * 0.8) * 0.04], 0.025, { outline: false }); } },
  thermominer: { a: '#c86a3a', b: '#ffb04a', c: '#4a2a1a', skin: '#e8906a', arm: '#c86a3a', fore: '#8a4a2a', hand: '#4a2a1a', leg: '#4a2a1a', shin: '#c86a3a', boot: '#2a1a10', belt: '#ffb04a', eyes: '#ffe04a',
    head: (k) => { k.sph('#e8906a', [0, 0.12, 0], [0.17, 0.18, 0.18]); k.add('sph', '#ffb04a', { p: [0, 0.2, -0.01], s: [0.2, 0.13, 0.21] }); k.add('cyl', '#fff0a0', { p: [0, 0.24, 0.18], s: [0.05, 0.04, 0.05], r: [Math.PI / 2, 0, 0], outline: false }); } },
  tubeworm: { a: '#f0f0e8', b: '#e83a3a', c: '#8a3a3a', skin: '#f0f0e8', arm: '#e8e8e0', fore: '#f0f0e8', hand: '#8a3a3a', leg: '#c8c8c0', shin: '#f0f0e8', boot: '#5a2a2a', eyes: '#ffe04a',
    head: (k) => { k.add('cyl', '#f0f0e8', { p: [0, 0.12, 0], s: [0.15, 0.24, 0.15] }); for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; k.add('cap', '#e83a3a', { p: [Math.cos(a) * 0.1, 0.36, Math.sin(a) * 0.1], s: [0.06, 0.22, 0.06], r: [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5] }); } }, eyeY: 0.14, eyeZ: 0.15,
    chestFx: (k) => { for (let i = 0; i < 4; i++) k.add('tor', '#d8d8d0', { p: [0, 0.02 + i * 0.07, 0], s: [0.2, 0.2, 0.3], r: [Math.PI / 2, 0, 0] }); } },
  methane: { a: '#7a8a6a', b: '#c8f05a', c: '#3a3a2a', torso: 'blob', skirt: false, skin: '#a8b88a', arm: '#7a8a6a', fore: '#a8b88a', hand: '#3a3a2a', leg: '#3a3a2a', shin: '#7a8a6a', eyes: '#c8f05a',
    head: (k) => { k.sph('#a8b88a', [0, 0.13, 0], [0.19, 0.17, 0.19]); k.add('cyl', '#5a5a4a', { p: [0, 0.1, 0.17], s: [0.07, 0.1, 0.07], r: [Math.PI / 2, 0, 0] }); for (const s of [-1, 1]) k.add('cyl', '#5a5a4a', { p: [s * 0.16, 0.2, -0.08], s: [0.05, 0.25, 0.05], r: [0.4, 0, s * 0.3] }); }, eyeY: 0.19, eyeZ: 0.16,
    extra: (J) => { put(J, 'chest', seg((k) => { for (const s of [-1, 1]) k.add('cyl', '#c8f05a', { p: [s * 0.09, 0.15, -0.2], s: [0.08, 0.32, 0.08] }); })); } },
  halo: { a: '#ff8a8a', b: '#f0f4ff', c: '#8a3a4a', skin: '#ffb0b0', arm: '#ff8a8a', fore: '#f0f4ff', hand: '#8a3a4a', leg: '#8a3a4a', shin: '#f0f4ff', boot: '#5a2a3a', bulk: 1.15, eyes: '#ffffff', spikes: '#f0f4ff',
    head: (k) => { k.add('dode', '#ff9a9a', { p: [0, 0.14, 0], s: 0.19 }); for (let i = 0; i < 4; i++) k.add('box', '#f0f4ff', { p: [Math.cos(i * 1.6) * 0.12, 0.3, Math.sin(i * 1.6) * 0.1], s: [0.08, 0.12, 0.08], r: [i, i * 2, 0] }); } },
  cloneguard: { a: '#e8a0a8', b: '#f6e8d8', c: '#7a3a4a', skin: '#f0b8b8', arm: '#e8a0a8', fore: '#f6e8d8', hand: '#7a3a4a', leg: '#7a3a4a', shin: '#e8a0a8', boot: '#4a2030', belt: '#ffd27a', cape: '#a83a5a', eyes: '#ff3a5a',
    head: (k) => HELM.royal(k, { a: '#a83a5a', b: '#f0b8b8' }) },
  metassassin: { a: '#5a1a2a', b: '#e83a5a', c: '#2a0a14', skin: '#c87a8a', arm: '#5a1a2a', fore: '#7a2a3a', hand: '#2a0a14', leg: '#2a0a14', shin: '#5a1a2a', bulk: 0.9, eyes: '#ff6a8a',
    head: (k) => { k.sph('#7a2a3a', [0, 0.12, 0], [0.16, 0.18, 0.18]); for (let i = 0; i < 5; i++) k.add('cap', '#e83a5a', { p: [Math.cos(i * 1.3) * 0.12, 0.2 + i * 0.02, -0.1], s: [0.03, 0.26, 0.03], r: [-1.1, 0, (i - 2) * 0.3] }); k.add('box', '#1a0008', { p: [0, 0.06, 0.15], s: [0.2, 0.1, 0.05], outline: false }); } },
  angiovine: { a: '#8a2a3a', b: '#e85a6a', c: '#3a0a14', torso: 'robe', skin: '#d87a7a', arm: '#8a2a3a', fore: '#8a2a3a', hand: '#d87a7a', leg: '#3a0a14', shin: '#5a1a24', eyes: '#ffd27a',
    head: (k) => { k.sph('#d87a7a', [0, 0.12, 0], 0.17); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; k.add('cap', '#c83a4a', { p: [Math.cos(a) * 0.15, 0.22 + Math.sin(i * 3) * 0.04, Math.sin(a) * 0.15], s: [0.025, 0.3, 0.025], r: [Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9] }); } } },
  mutknight: { a: '#a87a8a', b: '#e8c8a0', c: '#4a2a3a', skin: '#c8a0a8', arm: '#a87a8a', fore: '#c89a9a', hand: '#4a2a3a', leg: '#4a2a3a', shin: '#a87a8a', boot: '#2a1420', bulk: 1.2, eyes: '#ff4a4a',
    head: (k) => { k.sph('#a87a8a', [0, 0.13, 0], [0.2, 0.19, 0.2]); k.sph('#c89a9a', [0.14, 0.24, 0.02], 0.11); k.sph('#c89a9a', [-0.1, 0.27, -0.06], 0.08); k.add('box', '#1a0a10', { p: [0, 0.11, 0.17], s: [0.22, 0.05, 0.05], outline: false }); },
    extra: (J) => { put(J, 'Lupper', seg((k) => { k.sph('#c89a9a', [0.06, -0.08, 0], 0.11); k.sph('#e8c8a0', [0.08, -0.16, 0.05], 0.07); })); } },
  mimic: { a: '#8a5a3a', b: '#c8a050', c: '#3a2010', torso: 'blob', skirt: false, skin: '#a84a4a', arm: '#a84a4a', fore: '#c85a5a', hand: '#5a2a1a', leg: '#a84a4a', shin: '#c85a5a', boot: '#3a1a10', eyes: '#ffe04a',
    head: (k) => { k.add('box', '#8a5a3a', { p: [0, 0.12, 0], s: [0.5, 0.26, 0.36] }); k.add('box', '#c8a050', { p: [0, 0.12, 0.185], s: [0.1, 0.12, 0.02], outline: false }); for (let i = 0; i < 6; i++) k.add('cone', '#fff8e8', { p: [-0.2 + i * 0.08, 0, 0.16], s: [0.03, 0.08, 0.03], r: [Math.PI, 0, 0], outline: false }); }, eyeY: 0.2, eyeZ: 0.18 },
};
// 보스 모습
export const BOSS_LOOKS = {
  macro: { a: '#a87a5a', b: '#7a5a4a', c: '#3a2a20', skin: '#c8a080', arm: '#a87a5a', fore: '#8a6a4a', hand: '#3a2a20', leg: '#4a3a2a', shin: '#a87a5a', boot: '#2a1a10', bulk: 1.2, cape: '#6a4a3a', eyes: '#ffb04a', pads: '#8a6a4a', spikes: '#5a4a3a',
    head: (k) => { k.sph('#a87a5a', [0, 0.14, 0], [0.21, 0.2, 0.21]); k.add('box', '#2a1a10', { p: [0, 0.12, 0.18], s: [0.26, 0.06, 0.05], outline: false }); for (const s of [-1, 1]) k.add('cone', '#5a4a3a', { p: [s * 0.15, 0.3, -0.02], s: [0.04, 0.16, 0.04], r: [0, 0, -s * 0.4] }); },
    chestFx: (k) => { for (let i = 0; i < 6; i++) k.sph('#d86a8a', [Math.cos(i) * 0.12, 0.05 + i * 0.04, 0.17], 0.035, { outline: false }); } },
  myco: { a: '#6a4a8a', b: '#c8ff7a', c: '#3a2a4a', torso: 'robe', skin: '#e8d8c8', arm: '#7a5a9a', fore: '#6a4a8a', hand: '#e8d8c8', leg: '#3a2a4a', shin: '#5a3a6a', cape: '#4a6a3a', eyes: '#c8ff7a',
    head: (k) => { k.sph('#e8d8c8', [0, 0.11, 0], 0.17); k.add('sph', '#e8c84a', { p: [0, 0.32, 0], s: [0.52, 0.18, 0.52] }); k.add('cyl', '#f6e8c8', { p: [0, 0.24, 0], s: [0.46, 0.04, 0.46], outline: false }); for (let i = 0; i < 10; i++) k.sph(i % 2 ? '#fff' : '#c8ff7a', [Math.cos(i * 0.63) * 0.34, 0.42, Math.sin(i * 0.63) * 0.34], 0.045, { outline: false }); for (let i = 0; i < 6; i++) k.add('cap', '#c8ff7a', { p: [Math.cos(i) * 0.3, 0.12, Math.sin(i) * 0.3], s: [0.02, 0.25, 0.02], outline: false }); },
    extra: (J) => { put(J, 'hips', seg((k) => { for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; k.add('cap', '#8a6aa8', { p: [Math.cos(a) * 0.3, -0.55, Math.sin(a) * 0.3], s: [0.05, 0.8, 0.05], r: [Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4] }); } })); } },
  viro: { a: '#5a2a7a', b: '#2a1438', c: '#1a0a20', skin: '#7a3a9a', arm: '#4a2a6a', fore: '#5a2a7a', hand: '#1a0a20', leg: '#3a2050', shin: '#5a2a7a', boot: '#1a1028', bulk: 1.15, cape: '#2a1438', eyes: '#ffee6a', pads: '#7a3a9a', spikes: '#ff4ab0',
    head: (k) => { k.add('ico', '#d84aa8', { p: [0, 0.2, 0], s: 0.24 }); for (let i = 0; i < 12; i++) { const t = Math.acos(1 - 2 * (i + 0.5) / 12), ph = i * 2.4, d = [Math.sin(t) * Math.cos(ph), Math.cos(t), Math.sin(t) * Math.sin(ph)]; if (d[1] < -0.3) continue; k.add('cyl', '#f08ac8', { p: [d[0] * 0.3, 0.2 + d[1] * 0.3, d[2] * 0.3], s: [0.02, 0.12, 0.02], r: [Math.atan2(Math.hypot(d[0], d[2]), d[1]) * (d[2] >= 0 ? 1 : -1), 0, -Math.atan2(d[0], Math.abs(d[2]) + 1e-3) * 0.7] }); k.sph('#ffe07a', [d[0] * 0.37, 0.2 + d[1] * 0.37, d[2] * 0.37], 0.04, { outline: false }); } k.add('box', '#1a0a20', { p: [0, 0.18, 0.2], s: [0.28, 0.08, 0.05], outline: false }); }, eyeY: 0.19, eyeZ: 0.22, eyeGap: 0.07,
    chestFx: (k) => { for (let i = 0; i < 5; i++) k.sph(i % 2 ? '#ff4ab0' : '#7affc8', [Math.sin(i * 1.3) * 0.08, 0.05 + i * 0.05, 0.17], 0.03, { outline: false }); } },
  arch: { a: '#5a3a3a', b: '#ff7a2a', c: '#2a1a1a', skin: '#7a4a3a', arm: '#5a3a3a', fore: '#7a4a3a', hand: '#ff7a2a', leg: '#2a1a1a', shin: '#5a3a3a', boot: '#1a0a0a', bulk: 1.4, eyes: '#ffd84a', pads: '#3a2a2a', spikes: '#ffb04a',
    head: (k) => { k.add('dode', '#5a3a3a', { p: [0, 0.14, 0], s: 0.22 }); for (let i = 0; i < 3; i++) k.add('cyl', '#2a1a1a', { p: [(i - 1) * 0.1, 0.36, -0.04], s: [0.05, 0.22 + (i === 1 ? 0.1 : 0), 0.05] }); k.add('box', '#ff7a2a', { p: [0, 0.1, 0.18], s: [0.24, 0.05, 0.03], outline: false }); },
    chestFx: (k) => { for (let i = 0; i < 6; i++) k.add('box', '#ff7a2a', { p: [Math.cos(i) * 0.15, 0.04 + i * 0.05, 0.16], s: [0.06, 0.02, 0.02], r: [0, 0, i], outline: false }); } },
  telo: { a: '#c87a8a', b: '#f6e8d8', c: '#5a2a3a', skin: '#e8a8b0', arm: '#c87a8a', fore: '#e8a8b0', hand: '#5a2a3a', leg: '#5a2a3a', shin: '#c87a8a', boot: '#3a1420', bulk: 1.15, cape: '#a83a5a', eyes: '#ff2a4a', pads: '#e8a8b0',
    head: (k) => { HELM.crown(k, { a: '#e8a8b0', b: '#ffd27a' }); k.sph('#c87a8a', [0.14, 0.2, 0.05], 0.08); },
    extra: (J) => { for (const n of ['chest', 'Lupper', 'Rthigh']) put(J, n, seg((k) => { for (let i = 0; i < 4; i++) k.sph(i % 2 ? '#e88a9a' : '#f6c8c8', [Math.cos(i * 1.7) * 0.12, 0.05 - i * 0.04, Math.sin(i * 1.7) * 0.12], 0.07); })); } },
  luca: { a: '#fff0c0', b: '#ffb04a', c: '#5a3a2a', skin: '#ffe8c0', arm: '#fff0c0', fore: '#ffd890', hand: '#5a3a2a', leg: '#5a3a2a', shin: '#fff0c0', boot: '#3a2010', bulk: 1.1, cape: '#ff7a3a', eyes: '#ffffff', pads: '#ffd890', headMat: toon('lucaglow', { emissive: '#ffb04a', ei: 0.3 }),
    head: (k) => { k.sph('#fff0c0', [0, 0.14, 0], 0.21); k.add('tor', '#ffb04a', { p: [0, 0.14, 0], s: [0.26, 0.26, 0.2], r: [0, Math.PI / 2, 0] }); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; k.add('cone', '#ffd27a', { p: [Math.cos(a) * 0.3, 0.14 + Math.sin(a) * 0.3, -0.05], s: [0.03, 0.14, 0.03], r: [0, 0, a - Math.PI / 2] }); } } },
};
export const NPC_LOOKS = {
  priest: { a: '#e8e0ff', b: '#a898d8', c: '#4a3a6a', torso: 'robe', skin: '#f0e0d0', arm: '#e8e0ff', fore: '#e8e0ff', hand: '#f0e0d0', leg: '#4a3a6a', shin: '#6a5a8a', head: (k) => { k.sph('#f0e0d0', [0, 0.12, 0], 0.17); k.add('cone', '#e8e0ff', { p: [0, 0.18, -0.03], s: [0.22, 0.44, 0.22], r: [-0.2, 0, 0] }); k.add('box', '#c8b8f0', { p: [0, 0.14, 0.14], s: [0.22, 0.05, 0.03], outline: false }); } },
  smith: { a: '#8a5a3a', b: '#ffb070', c: '#3a2a1a', skin: '#c8906a', arm: '#c8906a', fore: '#c8906a', hand: '#3a2a1a', leg: '#3a2a1a', shin: '#5a3a2a', bulk: 1.25, belt: '#ffb070', head: (k) => { k.sph('#c8906a', [0, 0.12, 0], 0.18); k.add('sph', '#e8e0d0', { p: [0, 0.02, 0.1], s: [0.14, 0.12, 0.1] }); k.add('box', '#2a2a2a', { p: [0, 0.16, 0.16], s: [0.2, 0.05, 0.04], outline: false }); } },
  merchant: { a: '#a8c8ff', b: '#5a6a9a', c: '#2a3048', skin: '#c8d0e8', arm: '#8a9ab8', fore: '#a8c8ff', hand: '#2a3048', leg: '#2a3048', shin: '#5a6a9a', head: (k) => { k.add('ico', '#c8d8ff', { p: [0, 0.18, 0], s: 0.2 }); k.add('cyl', '#5a6a9a', { p: [0, 0, 0], s: [0.05, 0.1, 0.05] }); k.eyes([0, 0.18, 0.17], 0.06, 0.035); },
    extra: (J) => { put(J, 'chest', seg((k) => { k.add('box', '#8a6a4a', { p: [0, 0.12, -0.2], s: [0.36, 0.42, 0.2] }); k.add('box', '#c8a050', { p: [0, 0.3, -0.2], s: [0.38, 0.06, 0.22] }); })); } },
  scholar: { a: '#3a6a5a', b: '#a8f0c8', c: '#1a3a2a', torso: 'robe', skin: '#e0d8c0', arm: '#3a6a5a', fore: '#3a6a5a', hand: '#e0d8c0', leg: '#1a3a2a', shin: '#2a4a3a', head: (k) => { k.sph('#e0d8c0', [0, 0.12, 0], 0.17); k.add('sph', '#f0f0f0', { p: [0, 0.0, 0.1], s: [0.12, 0.14, 0.08] }); for (const s of [-1, 1]) k.add('tor', '#3a3a3a', { p: [s * 0.06, 0.13, 0.16], s: [0.04, 0.04, 0.03], outline: false }); k.add('cyl', '#3a6a5a', { p: [0, 0.27, 0], s: [0.16, 0.08, 0.16] }); } },
  tknight: { a: '#ffd27a', b: '#c89a3a', c: '#4a3a1a', skin: '#e8c8a0', arm: '#ffd27a', fore: '#c89a3a', hand: '#4a3a1a', leg: '#4a3a1a', shin: '#ffd27a', cape: '#3a6aa8', eyes: '#7af0ff', head: (k) => HELM.sallet(k, { a: '#ffd27a', b: '#c89a3a' }) },
};
export function lookById(J, kind, id) {
  clearLook(J);
  const sp = kind === 'boss' ? BOSS_LOOKS[id] : kind === 'npc' ? NPC_LOOKS[id] : LOOKS[id];
  dress(J, sp);
}

// ---------------------------------------------------------------- 무기·방패 모델 (손 기준: 칼날 +z)
const WCOL = {
  scalpel: ['#e8eef8', '#4a4a5a'], toxsting: ['#9ad84a', '#3a4a2a'], neutsword: ['#d8e0f0', '#c8a860'], lysosword: ['#7af0ff', '#c8a860'], cilirapier: ['#f0f4ff', '#a8c8ff'],
  collagen: ['#f0e0d0', '#8a5a3a'], myosin: ['#e8707a', '#5a2a2a'], cartilage: ['#d8e8f0', '#6a7a8a'], flagellum: ['#e8f0a0', '#6a5a2a'], eospear: ['#ffb0a0', '#8a4a3a'],
  tubespear: ['#ff5a3a', '#f0f0e8'], phagaxe: ['#c8a080', '#5a3a2a'], saltaxe: ['#e8f4ff', '#7a9ab8'], calclub: ['#f0e8d8', '#c8b8a0'], marrowham: ['#e8d0c0', '#8a3a3a'],
  hyphascythe: ['#c8ff7a', '#6a4a7a'], chitinfist: ['#5a4a3a', '#a88a5a'], dendstaff: ['#7ad88a', '#6a4a2a'], memstaff: ['#c8b8ff', '#4a3a6a'],
  mycoscythe: ['#e8c84a', '#6a4a8a'], rnahalberd: ['#c8c0d8', '#2a1438'], ventham: ['#ff7a2a', '#3a2a2a'], telosword: ['#f0a0b0', '#7a3a4a'],
};
export function weaponMesh(id, cls) {
  const [c1, c2] = WCOL[id] || ['#c8c8d0', '#5a3a2a'];
  const glow = id === 'lysosword' || id === 'memstaff' || id === 'ventham' || id === 'rnahalberd' ? toon('wg' + id, { emissive: c1, ei: 0.45 }) : undefined;
  return seg((k) => {
    switch (cls) {
      case 'dagger': k.add('box', c1, { p: [0, 0, 0.2], s: [0.05, 0.015, 0.32] }); k.add('box', c2, { p: [0, 0, 0.02], s: [0.14, 0.03, 0.04] }); k.add('cyl', '#3a2a2a', { p: [0, 0, -0.06], s: [0.025, 0.12, 0.025], r: [Math.PI / 2, 0, 0] }); break;
      case 'sword': k.add('box', c1, { p: [0, 0, 0.5], s: [0.06, 0.02, 0.86] }); k.add('box', c2, { p: [0, 0, 0.05], s: [0.26, 0.04, 0.05] }); k.add('cyl', '#5a3a2a', { p: [0, 0, -0.06], s: [0.03, 0.16, 0.03], r: [Math.PI / 2, 0, 0] }); break;
      case 'greatsword': k.add('box', c1, { p: [0, 0, 0.72], s: [0.11, 0.03, 1.3] }); k.add('box', c2, { p: [0, 0, 0.05], s: [0.36, 0.05, 0.07] }); k.add('cyl', '#3a2a2a', { p: [0, 0, -0.12], s: [0.035, 0.3, 0.035], r: [Math.PI / 2, 0, 0] }); break;
      case 'ultra': k.add('box', c1, { p: [0, 0, 0.85], s: [0.2, 0.06, 1.55] }); k.add('box', c2, { p: [0, 0, 0.05], s: [0.42, 0.08, 0.09] }); k.add('cyl', '#3a2a2a', { p: [0, 0, -0.16], s: [0.04, 0.36, 0.04], r: [Math.PI / 2, 0, 0] }); break;
      case 'curved': for (let i = 0; i < 6; i++) k.add('box', c1, { p: [0, i * i * 0.006, 0.1 + i * 0.13], s: [0.06, 0.02, 0.15], r: [-i * 0.08, 0, 0] }); k.add('box', c2, { p: [0, 0, 0.03], s: [0.18, 0.04, 0.04] }); k.add('cyl', '#3a2a2a', { p: [0, 0, -0.06], s: [0.03, 0.14, 0.03], r: [Math.PI / 2, 0, 0] }); break;
      case 'spear': k.add('cyl', c2, { p: [0, 0, 0.45], s: [0.025, 1.7, 0.025], r: [Math.PI / 2, 0, 0] }); k.add('cone', c1, { p: [0, 0, 1.4], s: [0.06, 0.3, 0.06], r: [Math.PI / 2, 0, 0] }); if (id === 'rnahalberd') { k.add('box', c1, { p: [0, -0.12, 1.2], s: [0.03, 0.26, 0.2] }); for (let i = 0; i < 10; i++) k.sph(i % 2 ? '#ff4ab0' : '#7affc8', [Math.sin(i) * 0.04, Math.cos(i) * 0.04, -0.3 + i * 0.14], 0.03, { outline: false }); } break;
      case 'axe': k.add('cyl', c2, { p: [0, 0, 0.3], s: [0.03, 0.8, 0.03], r: [Math.PI / 2, 0, 0] }); k.add('box', c1, { p: [0, -0.12, 0.62], s: [0.04, 0.26, 0.2] }); k.add('cyl', c1, { p: [0, -0.24, 0.62], s: [0.1, 0.04, 0.1], r: [0, 0, Math.PI / 2] }); break;
      case 'hammer': k.add('cyl', c2, { p: [0, 0, 0.32], s: [0.035, 0.8, 0.035], r: [Math.PI / 2, 0, 0] }); k.add(id === 'calclub' ? 'sph' : 'box', c1, { p: [0, 0, 0.75], s: id === 'calclub' ? [0.13, 0.13, 0.16] : [0.18, 0.18, 0.3] }); if (id === 'ventham') k.add('box', '#ffb04a', { p: [0, 0.1, 0.75], s: [0.2, 0.02, 0.32], outline: false }); break;
      case 'scythe': k.add('cyl', c2, { p: [0, 0, 0.5], s: [0.025, 1.5, 0.025], r: [Math.PI / 2, 0, 0] }); for (let i = 0; i < 5; i++) k.add('box', c1, { p: [0, -0.06 - i * 0.07, 1.22 - i * i * 0.012], s: [0.025, 0.09, 0.1], r: [-0.3 - i * 0.12, 0, 0] }); break;
      case 'fist': for (let i = 0; i < 3; i++) k.add('cone', c1, { p: [(i - 1) * 0.03, -0.02, 0.1], s: [0.015, 0.14, 0.015], r: [Math.PI / 2, 0, 0] }); k.add('box', c2, { p: [0, 0, 0], s: [0.1, 0.05, 0.08] }); break;
      case 'staff': k.add('cyl', c2, { p: [0, 0, 0.4], s: [0.025, 1.2, 0.025], r: [Math.PI / 2, 0, 0] }); k.sph(c1, [0, 0, 1.05], 0.08); for (let i = 0; i < 4; i++) k.add('cyl', c2, { p: [Math.cos(i * 1.6) * 0.05, Math.sin(i * 1.6) * 0.05, 0.98], s: [0.012, 0.16, 0.012], r: [Math.PI / 2 + Math.sin(i * 1.6) * 0.5, Math.cos(i * 1.6) * 0.5, 0] }); break;
      case 'halberd': k.add('cyl', c2, { p: [0, 0, 0.5], s: [0.03, 2.1, 0.03], r: [Math.PI / 2, 0, 0] }); k.add('cone', c1, { p: [0, 0, 1.7], s: [0.07, 0.36, 0.07], r: [Math.PI / 2, 0, 0] }); k.add('box', c1, { p: [0, -0.16, 1.45], s: [0.03, 0.34, 0.26] }); break;
      case 'pick': k.add('cyl', c2, { p: [0, 0, 0.32], s: [0.03, 0.8, 0.03], r: [Math.PI / 2, 0, 0] }); k.add('cone', c1, { p: [0, -0.18, 0.7], s: [0.04, 0.34, 0.04], r: [Math.PI, 0, 0] }); k.add('cone', c1, { p: [0, 0.12, 0.7], s: [0.035, 0.22, 0.035] }); break;
      case 'club': k.add('cyl', c2, { p: [0, 0, 0.35], s: [0.05, 0.8, 0.05], r: [Math.PI / 2, 0, 0] }); for (let i = 0; i < 5; i++) k.sph(c1, [Math.cos(i * 1.3) * 0.07, Math.sin(i * 1.3) * 0.07, 0.75], 0.1); break;
      case 'shortsword': k.add('box', c1, { p: [0, 0, 0.32], s: [0.06, 0.02, 0.56] }); k.add('box', c2, { p: [0, 0, 0.03], s: [0.16, 0.03, 0.04] }); break;
    }
  }, glow);
}
const ENEMY_WPN = { shortsword: ['shortsword', '#b8b0a8', '#5a4a3a'], spear: ['spear', '#c8c8d0', '#7a5a3a'], club: ['club', '#c89a5a', '#8a5a3a'], staff: ['staff', '#b8ff6a', '#5a3a2a'], curved: ['curved', '#d8e8e0', '#3a5a5a'], hammer: ['hammer', '#c8c0d8', '#3a3a5a'], pick: ['pick', '#a8a8b0', '#6a3a2a'], axe: ['axe', '#f0f4ff', '#7a5a5a'], sword: ['sword', '#f6e8d8', '#c8a050'], dagger: ['dagger', '#e83a5a', '#2a0a14'], greatsword: ['greatsword', '#e8c8a0', '#4a2a3a'], halberd: ['halberd', '#c8c0b0', '#4a3a2a'], scythe: ['scythe', '#e8c84a', '#6a4a8a'] };
export function enemyWeapon(w, tint) {
  if (!w || w === 'none') return null;
  const [cls, a, b] = ENEMY_WPN[w]; WCOL['_e' + w + (tint || '')] = [tint || a, b];
  return weaponMesh('_e' + w + (tint || ''), cls);
}
export function shieldMesh(id, size) {
  const col = { wallround: ['#c8d8a0', '#7a8a5a'], chitinbuck: ['#5a4a3a', '#a88a5a'], antishield: ['#e8eef8', '#c8a860'], plateshield: ['#e8b0a0', '#a85a4a'], kite: ['#f0e0d0', '#8a5a3a'], mycoshield: ['#8a6a9a', '#c8ff7a'], capshield: ['#c8d0e8', '#7a8ad8'], cartgreat: ['#d8e8f0', '#6a7a8a'], saltgreat: ['#f0f4ff', '#7ab8d8'], _e: ['#8a7a6a', '#5a4a3a'] }[id] || ['#c8c8c8', '#5a5a5a'];
  return seg((k) => {
    if (size === 's') { k.add('cyl', col[0], { p: [0, 0, 0], s: [0.2, 0.04, 0.2], r: [0, 0, Math.PI / 2] }); k.add('sph', col[1], { p: [0.03, 0, 0], s: [0.05, 0.06, 0.06] }); }
    else if (size === 'l') { k.add('box', col[0], { p: [0, 0.02, 0], s: [0.06, 0.78, 0.46] }); k.add('box', col[1], { p: [0.035, 0.02, 0], s: [0.02, 0.6, 0.06], outline: false }); }
    else { k.add('cyl', col[0], { p: [0, 0, 0], s: [0.3, 0.05, 0.3], r: [0, 0, Math.PI / 2] }); k.add('tor', col[1], { p: [0, 0, 0], s: [0.3, 0.3, 0.25], r: [0, Math.PI / 2, 0] }); if (id === 'antishield') { k.add('box', '#5a8aff', { p: [0.03, -0.05, 0], s: [0.02, 0.2, 0.05], outline: false }); for (const s of [-1, 1]) k.add('box', '#5a8aff', { p: [0.03, 0.08, s * 0.06], s: [0.02, 0.16, 0.05], r: [s * 0.6, 0, 0], outline: false }); } }
  });
}

// ---------------------------------------------------------------- 자세
const P = (o) => o;
const lockL = { Lupper: [-45, 0, 25], Lfore: [-75, 0, 0], Lfing: [-50, 0, 0] };
export const POSE = {
  idle: P({ hips: [0, -10, 0], chest: [4, 10, 0], head: [-4, -6, 0], Lupper: [-20, 0, 12], Lfore: [-40, 0, 0], Rupper: [-12, 0, -10], Rfore: [-30, 0, 0], Rfing: [-60, 0, 0], Rthumb: [-30, 0, 0], Lfing: [-40, 0, 0], Lthigh: [-10, 0, 3], Lshin: [14, 0, 0], Lfoot: [-4, 0, 0], Rthigh: [6, 0, -3], Rshin: [12, 0, 0], Rfoot: [-10, 0, 0], _b: [0, -0.03, 0] }),
  guard: P({ hips: [0, -15, 0], spine2: [5, 5, 0], chest: [8, 15, 0], head: [-5, -5, 0], Lupper: [-60, 20, 20], Lfore: [-85, 0, 0], Lhand: [0, 0, 0], Rupper: [-25, 0, -20], Rfore: [-55, 0, 0], Rhand: [-20, 0, 0], Rfing: [-60, 0, 0], Rthumb: [-30, 0, 0], Lfing: [-50, 0, 0], Lthigh: [-28, 0, 4], Lshin: [35, 0, 0], Lfoot: [-8, 0, 0], Rthigh: [12, 0, -4], Rshin: [28, 0, 0], Rfoot: [-20, 0, 0], _b: [0, -0.07, 0] }),
  ready: P({ hips: [0, -15, 0], spine2: [5, 5, 0], chest: [8, 15, 0], neck: [0, -8, 0], head: [-5, -5, 0], ...lockL, Rupper: [-25, 0, -20], Rfore: [-55, 0, 0], Rhand: [-20, 0, 0], Rfing: [-60, 0, 0], Rthumb: [-30, 0, 0], Lthigh: [-28, 0, 4], Lshin: [35, 0, 0], Lfoot: [-8, 0, 0], Rthigh: [12, 0, -4], Rshin: [28, 0, 0], Rfoot: [-20, 0, 0], _b: [0, -0.06, 0] }),
  // 가로 베기 (오른→왼)
  slashR_w: P({ hips: [0, 25, 0], spine2: [0, 15, 0], chest: [5, 35, -5], head: [0, -40, 0], ...lockL, Rclav: [0, 0, -10], Rupper: [-95, 40, -70], Rfore: [-60, 0, 0], Rhand: [10, 20, 0], Rfing: [-70, 0, 0], Rthumb: [-30, 0, 0], Lthigh: [-20, 10, 4], Lshin: [30, 0, 0], Lfoot: [-8, 0, 0], Rthigh: [15, 10, -4], Rshin: [30, 0, 0], Rfoot: [-20, 0, 0], _b: [0, -0.08, 0] }),
  slashR_h: P({ hips: [0, -25, 0], spine2: [8, -20, 0], chest: [12, -40, 8], head: [0, 45, 0], ...lockL, Rclav: [0, 0, 10], Rupper: [-80, -40, 10], Rfore: [-10, 0, 0], Rhand: [-10, -20, 0], Rfing: [-70, 0, 0], Rthumb: [-30, 0, 0], Lthigh: [-45, -10, 4], Lshin: [40, 0, 0], Lfoot: [5, 0, 0], Rthigh: [25, -10, -4], Rshin: [20, 0, 0], Rfoot: [-25, 0, 0], Rtoe: [25, 0, 0], _b: [0, -0.14, 0.3] }),
  slashR_f: P({ hips: [0, -35, 0], spine2: [10, -25, 0], chest: [15, -45, 10], head: [0, 50, 0], ...lockL, Rupper: [-50, -60, 40], Rfore: [-20, 0, 0], Rhand: [0, -30, 20], Rfing: [-70, 0, 0], Rthumb: [-30, 0, 0], Lthigh: [-45, -10, 4], Lshin: [42, 0, 0], Lfoot: [5, 0, 0], Rthigh: [28, -10, -4], Rshin: [22, 0, 0], Rfoot: [-25, 0, 0], Rtoe: [25, 0, 0], _b: [0, -0.15, 0.35] }),
  // 되돌려 베기 (왼→오른)
  slashL_w: P({ hips: [0, -30, 0], spine2: [5, -20, 0], chest: [8, -40, 5], head: [0, 40, 0], ...lockL, Rclav: [0, 0, 15], Rupper: [-70, -60, 60], Rfore: [-70, 0, 0], Rhand: [0, -40, 0], Rfing: [-70, 0, 0], Rthumb: [-30, 0, 0], Lthigh: [-30, -5, 4], Lshin: [35, 0, 0], Rthigh: [18, -5, -4], Rshin: [28, 0, 0], Rfoot: [-20, 0, 0], _b: [0, -0.1, 0] }),
  slashL_h: P({ hips: [0, 30, 0], spine2: [8, 20, 0], chest: [10, 40, -8], head: [0, -40, 0], ...lockL, Rclav: [0, 0, -10], Rupper: [-85, 30, -60], Rfore: [-15, 0, 0], Rhand: [0, 30, 0], Rfing: [-70, 0, 0], Rthumb: [-30, 0, 0], Lthigh: [-40, 10, 4], Lshin: [38, 0, 0], Lfoot: [5, 0, 0], Rthigh: [25, 10, -4], Rshin: [20, 0, 0], Rfoot: [-25, 0, 0], Rtoe: [25, 0, 0], _b: [0, -0.13, 0.3] }),
  // 내려찍기
  over_w: P({ hips: [0, 0, 0], spine1: [-5, 0, 0], spine2: [-10, 0, 0], chest: [-15, 5, 0], neck: [10, 0, 0], head: [5, 0, 0], Lclav: [0, 0, -10], Lupper: [-190, -10, 15], Lfore: [-40, 0, 0], Lfing: [-60, 0, 0], Rclav: [0, 0, 15], Rupper: [-200, 10, -10], Rfore: [-50, 0, 0], Rhand: [30, 0, 0], Rfing: [-70, 0, 0], Rthumb: [-30, 0, 0], Lthigh: [-35, 0, 4], Lshin: [35, 0, 0], Rthigh: [20, 0, -4], Rshin: [25, 0, 0], Rfoot: [-20, 0, 0], _b: [0, -0.02, 0.1] }),
  over_h: P({ hips: [15, 0, 0], spine1: [12, 0, 0], spine2: [15, 0, 0], chest: [18, 0, 0], neck: [-15, 0, 0], head: [-15, 0, 0], Lupper: [-70, -15, 10], Lfore: [-20, 0, 0], Lfing: [-60, 0, 0], Rupper: [-60, 10, -5], Rfore: [-15, 0, 0], Rhand: [-35, 0, 0], Rfing: [-70, 0, 0], Rthumb: [-30, 0, 0], Lthigh: [-70, 0, 6], Lshin: [70, 0, 0], Lfoot: [0, 0, 0], Rthigh: [30, 0, -4], Rshin: [55, 0, 0], Rfoot: [-30, 0, 0], Rtoe: [40, 0, 0], _b: [0, -0.3, 0.55] }),
  // 찌르기
  thrust_w: P({ hips: [0, 30, 0], spine2: [0, 15, 0], chest: [0, 30, 0], head: [0, -30, 0], ...lockL, Rclav: [0, 0, -5], Rupper: [-60, 50, -40], Rfore: [-100, 0, 0], Rhand: [0, 0, 0], Rfing: [-70, 0, 0], Lthigh: [-25, 15, 4], Lshin: [35, 0, 0], Rthigh: [20, 15, -4], Rshin: [35, 0, 0], Rfoot: [-20, 0, 0], _b: [0, -0.1, -0.1] }),
  thrust_h: P({ hips: [5, -15, 0], spine2: [8, -10, 0], chest: [10, -20, 0], head: [0, 25, 0], ...lockL, Rclav: [0, 0, 5], Rupper: [-95, 10, -5], Rfore: [-5, 0, 0], Rhand: [-5, 0, 0], Rfing: [-70, 0, 0], Lthigh: [-55, -5, 4], Lshin: [50, 0, 0], Lfoot: [5, 0, 0], Rthigh: [30, -5, -4], Rshin: [20, 0, 0], Rfoot: [-25, 0, 0], Rtoe: [25, 0, 0], _b: [0, -0.18, 0.45] }),
  // 크게 휘두르기(낫·미늘창)
  sweep_w: P({ hips: [0, 50, 0], spine2: [0, 25, 0], chest: [5, 45, 0], head: [0, -60, 0], Lupper: [-70, 50, -20], Lfore: [-60, 0, 0], Lfing: [-60, 0, 0], Rupper: [-60, 60, -60], Rfore: [-40, 0, 0], Rfing: [-70, 0, 0], Lthigh: [-25, 20, 6], Lshin: [40, 0, 0], Rthigh: [20, 20, -6], Rshin: [40, 0, 0], Rfoot: [-20, 0, 0], _b: [0, -0.18, 0] }),
  sweep_h: P({ hips: [0, -50, 0], spine2: [5, -30, 0], chest: [10, -50, 0], head: [0, 60, 0], Lupper: [-80, -30, 30], Lfore: [-40, 0, 0], Lfing: [-60, 0, 0], Rupper: [-80, -50, 30], Rfore: [-10, 0, 0], Rfing: [-70, 0, 0], Lthigh: [-40, -20, 6], Lshin: [40, 0, 0], Rthigh: [25, -20, -6], Rshin: [30, 0, 0], Rfoot: [-25, 0, 0], _b: [0, -0.2, 0.25] }),
  jab_h: P({ hips: [0, -20, 0], chest: [8, -30, 0], head: [0, 30, 0], Lupper: [-40, 0, 30], Lfore: [-110, 0, 0], Lfing: [-90, 0, 0], Rupper: [-90, 0, -5], Rfore: [-5, 0, 0], Rfing: [-90, 0, 0], Lthigh: [-35, 0, 4], Lshin: [35, 0, 0], Rthigh: [18, 0, -4], Rshin: [25, 0, 0], Rfoot: [-20, 0, 0], _b: [0, -0.1, 0.25] }),
  cast_w: P({ hips: [0, 15, 0], chest: [-5, 20, 0], head: [0, -15, 0], Lupper: [-30, 0, 30], Lfore: [-60, 0, 0], Rupper: [-120, 30, -30], Rfore: [-60, 0, 0], Rfing: [-70, 0, 0], Lthigh: [-20, 0, 4], Lshin: [25, 0, 0], Rthigh: [12, 0, -4], Rshin: [20, 0, 0], _b: [0, -0.05, 0] }),
  cast_h: P({ hips: [0, -10, 0], chest: [8, -15, 0], head: [-5, 15, 0], Lupper: [-30, 0, 30], Lfore: [-60, 0, 0], Rupper: [-95, 0, -10], Rfore: [-5, 0, 0], Rhand: [-30, 0, 0], Rfing: [-30, 0, 0], Lthigh: [-35, 0, 4], Lshin: [35, 0, 0], Rthigh: [18, 0, -4], Rshin: [25, 0, 0], _b: [0, -0.08, 0.15] }),
  raise: P({ chest: [-15, 0, 0], neck: [-15, 0, 0], head: [-20, 0, 0], Lupper: [-170, 0, 30], Lfore: [-10, 0, 0], Rupper: [-170, 0, -30], Rfore: [-10, 0, 0], Lthigh: [-10, 0, 8], Lshin: [10, 0, 0], Rthigh: [5, 0, -8], Rshin: [10, 0, 0], _b: [0, 0.02, 0] }),
  stomp_w: P({ chest: [-10, 0, 0], Lupper: [-40, 0, 40], Lfore: [-50, 0, 0], Rupper: [-40, 0, -40], Rfore: [-50, 0, 0], Lthigh: [-80, 0, 6], Lshin: [60, 0, 0], Rthigh: [10, 0, -4], Rshin: [15, 0, 0], _b: [0, 0.05, 0] }),
  stomp_h: P({ chest: [15, 0, 0], Lupper: [-30, 0, 50], Lfore: [-40, 0, 0], Rupper: [-30, 0, -50], Rfore: [-40, 0, 0], Lthigh: [-30, 0, 6], Lshin: [30, 0, 0], Rthigh: [25, 0, -4], Rshin: [40, 0, 0], _b: [0, -0.2, 0.2] }),
  grab_w: P({ chest: [-10, 0, 0], Lupper: [-100, -30, 40], Lfore: [-30, 0, 0], Rupper: [-100, 30, -40], Rfore: [-30, 0, 0], Lfing: [0, 0, 0], Rfing: [0, 0, 0], Lthigh: [-25, 0, 4], Lshin: [30, 0, 0], Rthigh: [15, 0, -4], Rshin: [25, 0, 0], _b: [0, -0.05, -0.05] }),
  grab_h: P({ hips: [20, 0, 0], chest: [25, 0, 0], head: [-20, 0, 0], Lupper: [-90, 20, 10], Lfore: [-20, 0, 0], Rupper: [-90, -20, -10], Rfore: [-20, 0, 0], Lfing: [-90, 0, 0], Rfing: [-90, 0, 0], Lthigh: [-55, 0, 4], Lshin: [50, 0, 0], Rthigh: [25, 0, -4], Rshin: [30, 0, 0], _b: [0, -0.22, 0.5] }),
  drink: P({ hips: [0, -10, 0], chest: [-10, 0, 0], head: [-35, 0, 0], ...lockL, Rupper: [-120, 30, -10], Rfore: [-120, 0, 0], Rhand: [0, 0, 0], Lthigh: [-15, 0, 4], Lshin: [20, 0, 0], Rthigh: [8, 0, -4], Rshin: [15, 0, 0], _b: [0, -0.03, 0] }),
  hit: P({ hips: [-10, 0, 0], spine2: [-15, 0, 0], chest: [-20, 0, 8], head: [-25, 10, 0], Lupper: [-30, 0, 50], Lfore: [-40, 0, 0], Rupper: [-30, 0, -50], Rfore: [-40, 0, 0], Lthigh: [10, 0, 4], Lshin: [20, 0, 0], Rthigh: [-25, 0, -4], Rshin: [35, 0, 0], _b: [0, -0.05, -0.15] }),
  stagger: P({ hips: [-20, 0, 0], spine2: [-20, 0, 0], chest: [-25, 0, 0], head: [-30, 0, 0], Lupper: [-20, 0, 70], Lfore: [-20, 0, 0], Rupper: [-20, 0, -70], Rfore: [-20, 0, 0], Lthigh: [15, 0, 8], Lshin: [30, 0, 0], Rthigh: [-30, 0, -8], Rshin: [40, 0, 0], _b: [0, -0.12, -0.25] }),
  kneel: P({ hips: [10, 0, 0], spine2: [25, 0, 0], chest: [25, 0, 0], head: [20, 0, 0], Lupper: [-20, 0, 15], Lfore: [-60, 0, 0], Rupper: [-50, 0, -15], Rfore: [-30, 0, 0], Lthigh: [-90, 0, 4], Lshin: [90, 0, 0], Lfoot: [0, 0, 0], Rthigh: [0, 0, -4], Rshin: [110, 0, 0], Rfoot: [60, 0, 0], _b: [0, -0.42, 0] }),
  dead: P({ hips: [-90, 0, 0], chest: [10, 0, 0], head: [20, 30, 0], Lupper: [0, 0, 80], Lfore: [-20, 0, 0], Rupper: [-10, 0, -70], Rfore: [-30, 0, 0], Lthigh: [10, 0, 10], Lshin: [20, 0, 0], Rthigh: [-15, 0, -10], Rshin: [40, 0, 0], _b: [0, -0.78, -0.3] }),
  tuck: P({ spine1: [25, 0, 0], spine2: [30, 0, 0], chest: [30, 0, 0], neck: [20, 0, 0], head: [20, 0, 0], Lupper: [-60, 0, 20], Lfore: [-110, 0, 0], Rupper: [-60, 0, -20], Rfore: [-110, 0, 0], Rhand: [-30, 0, 0], Rfing: [-70, 0, 0], Lfing: [-50, 0, 0], Lthigh: [-120, 0, 8], Lshin: [140, 0, 0], Lfoot: [20, 0, 0], Rthigh: [-115, 0, -8], Rshin: [140, 0, 0], Rfoot: [20, 0, 0] }),
  backstep: P({ hips: [-10, 0, 0], chest: [-12, 0, 0], head: [-10, 0, 0], ...lockL, Rupper: [-30, 0, -30], Rfore: [-50, 0, 0], Lthigh: [20, 0, 4], Lshin: [30, 0, 0], Rthigh: [-30, 0, -4], Rshin: [50, 0, 0], _b: [0, -0.1, -0.1] }),
  parry: P({ hips: [0, 30, 0], chest: [0, 40, 0], head: [0, -35, 0], Lupper: [-80, -60, 60], Lfore: [-30, 0, 0], Lfing: [-60, 0, 0], Rupper: [-25, 0, -20], Rfore: [-55, 0, 0], Rfing: [-60, 0, 0], Lthigh: [-25, 10, 4], Lshin: [30, 0, 0], Rthigh: [15, 10, -4], Rshin: [28, 0, 0], _b: [0, -0.08, 0] }),
  riposte: P({ hips: [10, -10, 0], chest: [15, -15, 0], ...lockL, Rupper: [-90, 0, -5], Rfore: [0, 0, 0], Rhand: [-10, 0, 0], Rfing: [-70, 0, 0], Lthigh: [-60, 0, 4], Lshin: [60, 0, 0], Rthigh: [30, 0, -4], Rshin: [30, 0, 0], Rtoe: [30, 0, 0], _b: [0, -0.25, 0.4] }),
  rest: P({ hips: [-10, 0, 0], chest: [10, 0, 0], head: [15, 0, 0], Lupper: [-40, 0, 20], Lfore: [-70, 0, 0], Rupper: [-40, 0, -20], Rfore: [-70, 0, 0], Lthigh: [-90, 0, 25], Lshin: [120, 0, 0], Rthigh: [-90, 0, -25], Rshin: [120, 0, 0], _b: [0, -0.55, 0] }),
  fall: P({ chest: [-10, 0, 0], head: [-10, 0, 0], Lupper: [-60, 0, 60], Lfore: [-40, 0, 0], Rupper: [-60, 0, -60], Rfore: [-40, 0, 0], Lthigh: [-40, 0, 6], Lshin: [60, 0, 0], Rthigh: [-10, 0, -6], Rshin: [40, 0, 0] }),
  plunge: P({ chest: [30, 0, 0], head: [-20, 0, 0], Lupper: [-120, -20, 10], Lfore: [-40, 0, 0], Rupper: [-150, 10, -10], Rfore: [-20, 0, 0], Rhand: [80, 0, 0], Lthigh: [-50, 0, 6], Lshin: [70, 0, 0], Rthigh: [-30, 0, -6], Rshin: [60, 0, 0] }),
};
// 양손 무기용 왼팔 보정
const TWOH = { Lclav: [0, 0, -12], Lupper: null };
export function twoHand(pose) { // 오른손 근처로 왼팔을 붙임
  const o = { ...pose }; const r = pose.Rupper || [0, 0, 0], f = pose.Rfore || [0, 0, 0];
  o.Lupper = [r[0], -r[1] * 0.7, -r[2] * 0.6 + 25]; o.Lfore = [f[0] - 20, 0, 0]; o.Lfing = [-80, 0, 0]; return o;
}

// ---------------------------------------------------------------- 애니메이터
const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qc = new THREE.Quaternion(), ea = new THREE.Euler();
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
function poseQ(pose, n, out) { const r = pose[n]; if (!r) return out.identity(); return out.setFromEuler(ea.set(r[0] * D2R, r[1] * D2R, r[2] * D2R)); }
export class Animator {
  constructor(J) { this.J = J; this.cur = {}; for (const n of JN) this.cur[n] = new THREE.Quaternion(); this.body = new THREE.Vector3(0, 0.95, 0); this.cape = { sw: 0, sv: 0, p: null }; }
  /** 자세 A→B 를 u 만큼 섞은 것을 목표로, k 속도로 다가감. mask(n) false면 base 사용 */
  apply(A, B, u, k, base, mask, bodyY = 0.95) {
    u = ease(Math.max(0, Math.min(1, u)));
    for (const n of JN) {
      if (mask && base && !mask(n)) { poseQ(base, n, qa); qb.copy(qa); }
      else { poseQ(A, n, qa); poseQ(B, n, qb); qa.slerp(qb, u); }
      this.cur[n].slerp(qa, k); this.J[n].quaternion.copy(this.cur[n]);
    }
    const ba = A._b || [0, 0, 0], bb = B._b || [0, 0, 0];
    const tx = ba[0] + (bb[0] - ba[0]) * u, ty = bodyY + ba[1] + (bb[1] - ba[1]) * u, tz = ba[2] + (bb[2] - ba[2]) * u;
    this.body.x += (tx - this.body.x) * k; this.body.y += (ty - this.body.y) * k; this.body.z += (tz - this.body.z) * k;
    this.J.body.position.copy(this.body);
  }
  capeStep(dt, speed, t) {
    const S = this.cape, target = Math.min(75, speed * 9 + 6);
    S.sv += ((target - S.sw) * 50 - S.sv * 9) * dt; S.sw += S.sv * dt;
    for (let i = 1; i <= 4; i++) this.J['cape' + i].rotation.set(-(S.sw * D2R) * (i === 1 ? 0.6 : 0.25) - 0.05, 0, Math.sin(t * 6 + i) * 0.05);
  }
}
// 이동 자세 (걷기·달리기 주기)
export function locoPose(phase, spd, opt = {}) {
  const k = Math.min(1, spd / 4.5), run = Math.min(1, Math.max(0, (spd - 4.5) / 3)), s = Math.sin(phase), c = Math.cos(phase);
  const amp = 32 + run * 18, guard = opt.guard;
  const p = {
    hips: [0, s * 8 * k, 0], spine1: [run * 6, 0, 0], spine2: [k * 4 + run * 6, -s * 6 * k, 0], chest: [k * 3, -s * 8 * k + (guard ? 15 : 8), 0], head: [-k * 4 - run * 6, s * 5 * k - 5, 0],
    Lthigh: [-s * amp * k - 4, 0, 3], Lshin: [Math.max(0, c) * 55 * k + 10, 0, 0], Lfoot: [-s * 10 * k, 0, 0],
    Rthigh: [s * amp * k - 4, 0, -3], Rshin: [Math.max(0, -c) * 55 * k + 10, 0, 0], Rfoot: [s * 10 * k, 0, 0],
    Rupper: [-12 - s * 30 * k * (opt.heavyR ? 0.3 : 1), 0, -10], Rfore: [-30 - run * 50, 0, 0], Rfing: [-60, 0, 0], Rthumb: [-30, 0, 0],
    Lupper: guard ? [-60, 20, 20] : [-20 + s * 30 * k, 0, 12], Lfore: guard ? [-85, 0, 0] : [-40 - run * 50, 0, 0], Lfing: [-40, 0, 0],
    _b: [0, -0.03 - Math.abs(c) * 0.05 * k - run * 0.04, 0],
  };
  if (opt.idleT !== undefined && k < 0.05) { const b = Math.sin(opt.idleT * 2) * 2; p.chest[0] += b; p.Lupper[2] += b * 0.5; p.Rupper[2] -= b * 0.5; }
  return p;
}
export { ease };
