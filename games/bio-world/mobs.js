// 바이오 월드 · 3단계 생물: 모델(블록으로 조립)·AI(길찾기)·생성·전투·투사체
import * as THREE from 'three';
import {BLOCKS, isSolid, isLiquid} from './blocks.js';
import {SEA} from './world.js';

/* ── 질감·부품 ── */
const texCache = {};
function tex(base, spot, kind = 'dots') {
  const k = base + spot + kind; if (texCache[k]) return texCache[k];
  const c = document.createElement('canvas'); c.width = c.height = 16; const x = c.getContext('2d');
  x.fillStyle = base; x.fillRect(0, 0, 16, 16);
  let s = 0; for (const ch of k) s = (s * 31 + ch.charCodeAt(0)) >>> 0; const r = () => ((s = (s * 1103515245 + 12345) >>> 0) / 4294967296);
  for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(${r() < .5 ? '255,255,255' : '0,0,0'},${.05 + r() * .08})`; x.fillRect(Math.floor(r() * 16), Math.floor(r() * 16), 1 + Math.floor(r() * 2), 1); }
  if (kind === 'dots') for (let i = 0; i < 6; i++) { x.fillStyle = spot; x.fillRect(Math.floor(r() * 14), Math.floor(r() * 14), 2, 2); }
  if (kind === 'rings') { x.fillStyle = spot; for (let y = 2; y < 16; y += 4) x.fillRect(0, y, 16, 1); }
  if (kind === 'stripe') { x.fillStyle = spot; x.fillRect(0, 7, 16, 2); }
  const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; return (texCache[k] = t);
}
function mat(base, spot = base, kind = 'dots', o = {}) { return new THREE.MeshBasicMaterial(Object.assign({map: tex(base, spot, kind)}, o)); }
const plain = (c, o = {}) => new THREE.MeshBasicMaterial(Object.assign({color: c}, o));
function box(p, w, h, d, m, x = 0, y = 0, z = 0) { const me = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); me.position.set(x, y, z); p.add(me); return me; }
function pivot(p, x, y, z) { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; }
function eyes(p, y, z, sep, size = .09, col = '#1a0a20', glow) { const m = plain(col); box(p, size, size, .02, m, -sep, y, z); box(p, size, size, .02, m, sep, y, z); if (glow) { const g = plain('#ffffff'); box(p, size * .4, size * .4, .022, g, -sep + size * .2, y + size * .2, z + .001); box(p, size * .4, size * .4, .022, g, sep + size * .2, y + size * .2, z + .001); } }
const legs4 = (p, m, w, d, y, lw, lh) => [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => { const g = pivot(p, sx * w, y, sz * d); box(g, lw, lh, lw, m, 0, -lh / 2, 0); return g; });

/* ── 모델 (앞쪽 = +z) ── */
const MODELS = {
  paramecium(g) { // 짚신이
    const b = mat('#d8eaa0', '#a8c870'), body = pivot(g, 0, .32, 0);
    box(body, .62, .46, 1.05, b); box(body, .5, .38, .3, b, 0, 0, .6); box(body, .5, .36, .25, b, 0, .02, -.6);
    box(body, .16, .05, .5, plain('#7a9a40'), .22, .1, .25); box(body, .22, .22, .22, plain('#b89ad0', {transparent: true, opacity: .8}), 0, .2, -.1);
    eyes(body, .08, .76, .14);
    const cil = []; const cm = plain('#f4ffd8'); for (let i = 0; i < 12; i++) { const side = i % 2 ? 1 : -1, z = -.5 + Math.floor(i / 2) * .2; const c = pivot(body, side * .32, .05, z); box(c, .03, .03, .2, cm, side * .06, 0, 0); c.rotation.y = side * .6; cil.push(c); }
    return {body, cil, anim(t, m) { body.position.y = .32 + Math.sin(t * 4) * .03; cil.forEach((c, i) => c.rotation.x = Math.sin(t * 18 + i) * .6); }};
  },
  euglena(g) { // 유글레나 새
    const b = mat('#5ac85a', '#3a9a3a'), body = pivot(g, 0, .3, 0);
    box(body, .32, .32, .7, b); box(body, .22, .22, .2, b, 0, 0, .42); box(body, .18, .18, .18, b, 0, 0, -.42);
    box(body, .08, .08, .02, plain('#ff3a3a'), .1, .08, .53); eyes(body, .04, .53, .06, .06);
    const fl = []; let par = pivot(body, 0, .02, .52); for (let i = 0; i < 4; i++) { box(par, .04, .04, .18, plain('#9be08a'), 0, 0, .09); const n = pivot(par, 0, 0, .18); fl.push(par); par = n; }
    const wm = mat('#7cd86a', '#a8f09a'); const wl = pivot(body, -.16, .1, 0), wr = pivot(body, .16, .1, 0); box(wl, .45, .03, .3, wm, -.22, 0, 0); box(wr, .45, .03, .3, wm, .22, 0, 0);
    return {body, anim(t, m) { const flap = m.onGround ? .2 : Math.sin(t * 22) * .7; wl.rotation.z = flap; wr.rotation.z = -flap; fl.forEach((f, i) => f.rotation.y = Math.sin(t * 10 + i * .9) * .5); body.position.y = .3 + (m.onGround ? 0 : Math.sin(t * 3) * .05); }};
  },
  tardigrade(g) { // 물곰
    const b = mat('#e2cba8', '#c8ad88', 'rings'), body = pivot(g, 0, .45, 0);
    box(body, .72, .56, 1.15, b); box(body, .5, .44, .3, b, 0, -.02, .7); box(body, .14, .14, .1, plain('#a88a6a'), 0, -.04, .88); eyes(body, .08, .86, .14, .07);
    const lm = mat('#d8bf98', '#c8ad88'), legs = [];
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const lg = pivot(body, s * .3, -.22, -.42 + i * .28); box(lg, .16, .24, .16, lm, 0, -.12, 0); box(lg, .18, .04, .04, plain('#6a5040'), 0, -.25, .06); legs.push(lg); }
    return {body, anim(t, m) { const w = m.moving ? 1 : 0; legs.forEach((l, i) => l.rotation.x = Math.sin(t * 9 + i * 1.3) * .5 * w); body.position.y = .45 + Math.sin(t * 9) * .02 * w; }};
  },
  jelly(g) { // 해파리 플랑크톤
    const bm = plain('#ff9ad8', {transparent: true, opacity: .72}), body = pivot(g, 0, .45, 0);
    box(body, .72, .34, .72, bm); box(body, .52, .14, .52, bm, 0, .22, 0); box(body, .3, .1, .3, plain('#ff5ab8'), 0, -.1, 0);
    const ten = []; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, tt = pivot(body, Math.cos(a) * .24, -.17, Math.sin(a) * .24); box(tt, .05, .5, .05, plain('#ffc8ec', {transparent: true, opacity: .8}), 0, -.25, 0); ten.push(tt); }
    return {body, anim(t, m) { const p = Math.sin(t * 4); body.scale.set(1 + p * .08, 1 - p * .1, 1 + p * .08); ten.forEach((x, i) => { x.rotation.x = Math.sin(t * 4 + i) * .3; x.rotation.z = Math.cos(t * 3 + i) * .3; }); }};
  },
  yeastcow(g) { // 효모 버섯소
    const b = mat('#f2e2c0', '#d8c098'), body = pivot(g, 0, .7, 0);
    box(body, .8, .62, 1.2, b);
    for (const [x, y, z, s] of [[.3, .32, .3, .26], [-.25, .34, -.2, .3], [.1, .3, -.45, .2]]) box(body, s, s, s, mat('#fff4dc', '#e8d4a8'), x, y, z);
    const cap = mat('#a8407a', '#f2d6ea'); box(body, .12, .3, .12, plain('#efe0d0'), 0, .45, 0); box(body, .6, .16, .6, cap, 0, .64, 0); box(body, .4, .1, .4, cap, 0, .76, 0);
    const head = pivot(body, 0, .12, .6); box(head, .5, .46, .4, b, 0, 0, .18); box(head, .3, .18, .08, plain('#e8b8a8'), 0, -.1, .4); eyes(head, .1, .385, .14);
    box(head, .1, .14, .1, cap, -.2, .28, .15); box(head, .1, .14, .1, cap, .2, .28, .15);
    const lg = legs4(body, mat('#e8d4b0', '#c8b088'), .26, .42, -.3, .2, .42);
    return {body, head, anim(t, m) { const w = m.moving ? 1 : 0; lg.forEach((l, i) => l.rotation.x = Math.sin(t * 8 + (i === 0 || i === 3 ? 0 : Math.PI)) * .6 * w); head.rotation.x = m.eat ? .5 : Math.sin(t * .7) * .1; }};
  },
  infected(g) { // 감염 세포
    const b = mat('#9a5ab8', '#6a3a8a'), body = pivot(g, 0, .75, 0);
    box(body, .64, .72, .5, b, 0, .2, 0);
    box(body, .34, .3, .06, plain('#3a1a4a'), 0, .3, .26); box(body, .16, .12, .02, plain('#c8ff5a'), -.07, .32, .3); box(body, .1, .1, .02, plain('#c8ff5a'), .1, .3, .3);
    const sp = plain('#e04a7a'); for (const [x, y, z] of [[.36, .4, 0], [-.36, .3, .1], [0, .6, 0], [.2, .58, -.2], [-.2, .1, -.28], [.3, 0, .2]]) { box(body, .1, .1, .1, sp, x, y, z); box(body, .05, .05, .05, plain('#ffd0e0'), x * 1.2, y + .06, z * 1.2); }
    const am = mat('#8a4aa8', '#6a3a8a'); const al = pivot(body, -.38, .42, 0), ar = pivot(body, .38, .42, 0); box(al, .16, .16, .55, am, 0, 0, .27); box(ar, .16, .16, .55, am, 0, 0, .27);
    const lm = mat('#7a3a98', '#5a2a78'); const ll = pivot(body, -.16, -.16, 0), lr = pivot(body, .16, -.16, 0); box(ll, .2, .6, .2, lm, 0, -.3, 0); box(lr, .2, .6, .2, lm, 0, -.3, 0);
    return {body, anim(t, m) { const w = m.moving ? 1 : 0; ll.rotation.x = Math.sin(t * 6) * .6 * w; lr.rotation.x = -Math.sin(t * 6) * .6 * w; al.rotation.x = -.2 + Math.sin(t * 3) * .1 - (m.atk > 0 ? .8 : 0); ar.rotation.x = -.2 - Math.sin(t * 3) * .1 - (m.atk > 0 ? .8 : 0); }};
  },
  radiolarian(g) { // 바늘 방산충
    const body = pivot(g, 0, .55, 0); const gm = plain('#d8f4ff', {transparent: true, opacity: .85});
    box(body, .56, .56, .56, gm); box(body, .3, .3, .3, plain('#ffb84a'), 0, 0, 0); eyes(body, .08, .285, .12, .08, '#1a0a20');
    const sm = plain('#f4f0e8'), spines = [];
    for (let i = 0; i < 10; i++) { const a = i * 2.4, e = Math.acos(1 - 2 * (i + .5) / 10); const s = pivot(body, 0, 0, 0); s.rotation.set(e, a, 0); box(s, .04, .7, .04, sm, 0, .5, 0); spines.push(s); }
    const lm = plain('#c8e0ea'); const legs = [-1, 1].map(sx => { const l = pivot(body, sx * .16, -.28, 0); box(l, .08, .3, .08, lm, 0, -.15, 0); return l; });
    return {body, anim(t, m) { body.rotation.y = t * .6; body.position.y = .55 + Math.abs(Math.sin(t * (m.moving ? 7 : 2))) * .06; legs.forEach((l, i) => l.rotation.x = Math.sin(t * 7 + i * Math.PI) * .5 * (m.moving ? 1 : 0)); spines.forEach((s, i) => s.scale.y = 1 + (m.atk > 0 ? .25 : 0) + Math.sin(t * 5 + i) * .05); }};
  },
  amoeba(g) { // 용해 아메바
    const bm = mat('#9ae84a', '#c8ff7a', 'dots', {transparent: true, opacity: .88}), body = pivot(g, 0, .5, 0);
    box(body, .7, .9, .7, bm, 0, .1, 0); box(body, .9, .4, .5, bm, 0, -.15, 0); box(body, .5, .4, .9, bm, 0, -.15, 0);
    const lumps = []; for (const [x, z] of [[.45, .2], [-.45, -.1], [.1, .45], [-.15, -.45]]) lumps.push(box(body, .25, .25, .25, bm, x, -.25, z));
    box(body, .26, .26, .26, plain('#3a6a1a'), 0, .25, 0); eyes(body, .3, .36, .14, .1, '#1a2a0a');
    return {body, anim(t, m) { const sw = m.fuse > 0 ? m.fuse / 1.5 : 0; const s = 1 + sw * .45 + Math.sin(t * 5) * .03; body.scale.set(s, 1 + sw * .3 - Math.sin(t * 5) * .03, s); lumps.forEach((l, i) => l.position.y = -.25 + Math.sin(t * 6 + i * 1.7) * .06 * (m.moving ? 1 : .3)); }};
  },
  mite(g) { // 진드기 집게
    const b = mat('#8a2a2a', '#5a1a1a'), body = pivot(g, 0, .38, 0);
    box(body, .9, .36, .8, b); box(body, .5, .3, .34, b, 0, 0, .52); box(body, .7, .2, .5, mat('#a83a3a', '#7a2a2a'), 0, .18, -.15);
    eyes(body, .06, .7, .1, .08, '#ff2a2a'); box(body, .05, .05, .02, plain('#ff2a2a'), -.2, .1, .7); box(body, .05, .05, .02, plain('#ff2a2a'), .2, .1, .7);
    const cm = plain('#5a1010'); const cl = pivot(body, -.18, -.05, .68), cr = pivot(body, .18, -.05, .68); box(cl, .08, .08, .3, cm, 0, 0, .15); box(cr, .08, .08, .3, cm, 0, 0, .15); box(cl, .12, .06, .08, cm, -.03, 0, .3); box(cr, .12, .06, .08, cm, .03, 0, .3);
    const legs = []; const lm = plain('#4a1414');
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const l = pivot(body, s * .45, 0, .3 - i * .22); l.rotation.z = s * -.5; box(l, .55, .06, .06, lm, s * .28, 0, 0); legs.push([l, s, i]); }
    return {body, anim(t, m) { const w = m.moving ? 1 : 0; legs.forEach(([l, s, i]) => { l.rotation.y = Math.sin(t * 14 + i * 1.6 + (s > 0 ? Math.PI : 0)) * .35 * w; }); cl.rotation.y = .3 + Math.sin(t * 4) * .2 + (m.atk > 0 ? .5 : 0); cr.rotation.y = -cl.rotation.y; }};
  },
  wraith(g) { // 포자 망령
    const body = pivot(g, 0, .9, 0); const cap = mat('#7a6a9a', '#b8a8d8');
    box(body, 1.0, .36, 1.0, cap, 0, .55, 0); box(body, .7, .2, .7, cap, 0, .78, 0);
    box(body, .42, .9, .42, mat('#e8e0f0', '#c8b8d8', 'dots', {transparent: true, opacity: .85}), 0, 0, 0);
    eyes(body, .15, .215, .1, .1, '#c8ff5a');
    const rags = []; const rm = plain('#b8a8d0', {transparent: true, opacity: .75}); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, r = pivot(body, Math.cos(a) * .42, .38, Math.sin(a) * .42); box(r, .12, .4, .04, rm, 0, -.2, 0); r.rotation.y = -a; rags.push(r); }
    return {body, anim(t, m) { body.position.y = .9 + Math.sin(t * 2) * .12; rags.forEach((r, i) => r.rotation.x = Math.sin(t * 3 + i) * .3); }};
  },
  tapeworm(g) { // 기생 촌충
    const body = pivot(g, 0, .2, 0); const segs = []; const sm = mat('#f2ead8', '#d8c8a8', 'stripe');
    const head = box(body, .28, .24, .26, mat('#e8d8c0', '#c8a888'), 0, 0, .35); eyes(head, .04, .135, .07, .05, '#8a1a2a');
    for (let i = 0; i < 6; i++) segs.push(box(body, .32 - i * .03, .14, .26, sm, 0, 0, .08 - i * .27));
    return {body, anim(t, m) { segs.forEach((s, i) => s.position.x = Math.sin(t * 8 - i * .9) * .12 * (i + 1) / 6); head.position.x = Math.sin(t * 8 + .9) * .04; }};
  }
};

/* ── 4단계: 세포 군락 주민 (직업별 모자·소품) ── */
function villager(hat) { return g => {
  const body = pivot(g, 0, .2, 0), skin = mat('#f8d0dc', '#f0b0c4');
  box(body, .82, .98, .7, skin, 0, .78, 0); box(body, .7, .14, .6, skin, 0, 1.33, 0);
  box(body, .34, .34, .04, plain('#a86ad8'), 0, .72, .36); box(body, .14, .14, .05, plain('#6a2a9a'), .04, .74, .37); // 핵
  eyes(body, 1.08, .36, .17, .1, '#2a1030', true); box(body, .16, .04, .02, plain('#c0507a'), 0, .93, .36);
  const al = pivot(body, -.48, 1.05, 0), ar = pivot(body, .48, 1.05, 0); box(al, .16, .5, .16, skin, 0, -.22, 0); box(ar, .16, .5, .16, skin, 0, -.22, 0);
  const ll = pivot(body, -.2, .3, 0), lr = pivot(body, .2, .3, 0); box(ll, .2, .4, .2, mat('#d890b0'), 0, -.2, 0); box(lr, .2, .4, .2, mat('#d890b0'), 0, -.2, 0);
  hat(body, ar);
  return {body, anim(t, m) { const w = m.moving ? 1 : 0; ll.rotation.x = Math.sin(t * 7) * .6 * w; lr.rotation.x = -Math.sin(t * 7) * .6 * w; al.rotation.x = -Math.sin(t * 7) * .4 * w; ar.rotation.x = Math.sin(t * 7) * .4 * w - (m.greet > 0 ? 1.2 : 0); body.position.y = .2 + Math.abs(Math.sin(t * 7)) * .03 * w; }};
}; }
Object.assign(MODELS, {
  vribo: villager((b) => { box(b, .9, .16, .8, mat('#a8503a', '#e8a070'), 0, 1.48, 0); for (const [x, z] of [[-.25, .2], [.2, -.15], [.1, .3]]) box(b, .12, .12, .12, plain('#f2d08a'), x, 1.6, z); box(b, .6, .5, .05, mat('#e8d8b8'), 0, .55, .37); }),
  venzyme: villager((b) => { box(b, .88, .12, .74, plain('#2a6a8a'), 0, 1.1, 0); box(b, .2, .16, .05, plain('#7af2ff'), -.17, 1.1, .38); box(b, .2, .16, .05, plain('#7af2ff'), .17, 1.1, .38); box(b, .5, .3, .5, mat('#5ef2ff', '#ffffff'), 0, 1.55, 0); }),
  vbuilder: villager((b, ar) => { box(b, .92, .3, .82, mat('#ffd23a', '#c8a020'), 0, 1.5, 0); box(b, 1.02, .06, .92, plain('#e8b820'), 0, 1.36, 0); box(ar, .1, .5, .1, plain('#7a8f3e'), 0, -.5, .15); box(ar, .3, .16, .16, plain('#9a9aa8'), 0, -.75, .15); }),
  varchivist: villager((b, ar) => { box(b, .9, .5, .8, mat('#4f9e5a', '#3a7a44'), 0, 1.5, -.05); box(b, .9, .9, .1, mat('#4f9e5a', '#3a7a44'), 0, .9, -.38); box(ar, .34, .42, .12, mat('#6aa8d0'), 0, -.5, .18); box(ar, .3, .38, .02, plain('#f2eee2'), 0, -.5, .25); }),
  fguard(g) { // 균류 수호자
    const body = pivot(g, 0, 0, 0), stem = mat('#efe0d0', '#d6c2ae', 'rings'), capM = mat('#7a3aa8', '#f2d6ea');
    box(body, 1.25, 1.9, 1, stem, 0, 1.85, 0);
    const cap = pivot(body, 0, 2.9, 0); box(cap, 3.1, .9, 3.1, capM, 0, .35, 0); box(cap, 2.3, .5, 2.3, capM, 0, 1, 0); box(cap, 2.9, .08, 2.9, plain('#d8b0c8'), 0, -.12, 0);
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; box(cap, .14, .5, .14, plain('#c8a0b8'), Math.cos(a) * 1.3, -.4, Math.sin(a) * 1.3); }
    eyes(body, 2.45, .51, .28, .2, '#b8ff7a', false);
    const al = pivot(body, -.85, 2.55, 0), ar = pivot(body, .85, 2.55, 0); for (const a of [al, ar]) { box(a, .45, 1.5, .45, stem, 0, -.7, 0); box(a, .6, .35, .6, capM, 0, -1.45, 0); }
    const ll = pivot(body, -.35, .9, 0), lr = pivot(body, .35, .9, 0); for (const l of [ll, lr]) { box(l, .5, .9, .5, mat('#c8b8a8', '#a89888'), 0, -.45, 0); box(l, .7, .15, .7, mat('#c8b8a8'), 0, -.85, .1); }
    return {body, anim(t, m) { const w = m.moving ? 1 : 0; ll.rotation.x = Math.sin(t * 4) * .45 * w; lr.rotation.x = -Math.sin(t * 4) * .45 * w; const up = m.wind > 0 ? 2.6 : m.atk > 0 ? -.4 : Math.sin(t * 2) * .1; al.rotation.x = -up; ar.rotation.x = -up; cap.rotation.z = Math.sin(t * 1.5) * .05; cap.position.y = 2.9 + (m.wind > 0 ? .15 : 0); }};
  },
  fgiant(g) { // 화석 거인
    const body = pivot(g, 0, 0, 0), bone = mat('#f2ece0', '#d8ccb4'), crust = mat('#dcd2b8', '#bfb396', 'stripe');
    box(body, 1.3, .45, .7, crust, 0, 1.75, 0); box(body, .28, 1.3, .28, bone, 0, 2.45, -.1);
    for (let i = 0; i < 4; i++) box(body, 1.35 - i * .1, .14, .75, bone, 0, 2.2 + i * .25, .05);
    const head = pivot(body, 0, 3.25, .05); box(head, .95, .8, .9, bone, 0, .2, 0); box(head, .22, .2, .05, plain('#1a0a20'), -.22, .25, .46); box(head, .22, .2, .05, plain('#1a0a20'), .22, .25, .46); box(head, .08, .08, .06, plain('#ffb03a'), -.22, .25, .48); box(head, .08, .08, .06, plain('#ffb03a'), .22, .25, .48);
    const jaw = pivot(head, 0, -.2, .05); box(jaw, .75, .2, .7, bone, 0, -.1, 0); for (let i = -2; i <= 2; i++) box(jaw, .08, .1, .05, plain('#ffffff'), i * .14, 0, .36);
    const al = pivot(body, -.9, 3, 0), ar = pivot(body, .9, 3, 0); for (const a of [al, ar]) { box(a, .3, 1.9, .3, bone, 0, -.9, 0); box(a, .5, .35, .5, crust, 0, -1.9, 0); }
    const ll = pivot(body, -.42, 1.6, 0), lr = pivot(body, .42, 1.6, 0); for (const l of [ll, lr]) { box(l, .36, 1.6, .36, bone, 0, -.8, 0); box(l, .55, .2, .7, crust, 0, -1.55, .1); }
    return {body, anim(t, m) { const run = m.charge > 0 ? 2.2 : 1, w = m.moving || m.charge > 0 ? 1 : 0; ll.rotation.x = Math.sin(t * 5 * run) * .55 * w; lr.rotation.x = -Math.sin(t * 5 * run) * .55 * w; al.rotation.x = m.charge > 0 ? -1.2 : m.atk > 0 ? -2.2 : -Math.sin(t * 5) * .3 * w; ar.rotation.x = m.throwT > 0 ? -2.6 : al.rotation.x; body.rotation.x = m.charge > 0 ? .35 : m.stun > 0 ? Math.sin(t * 9) * .08 : 0; jaw.rotation.x = m.wind > 0 || m.stun > 0 ? .5 : Math.max(0, Math.sin(t * 2)) * .15; head.rotation.z = m.stun > 0 ? Math.sin(t * 6) * .25 : 0; }};
  },
  veel(g) { // 열수구 해룡 (장어 모양)
    const body = pivot(g, 0, .6, 0), skin = mat('#2a8a80', '#9af2e2'), belly = mat('#ffb07a', '#ff7a3a');
    const head = pivot(body, 0, 0, 0); box(head, 1.1, .8, 1.5, skin, 0, 0, .2); box(head, .9, .25, 1.2, belly, 0, -.4, .25); eyes(head, .18, .96, .32, .16, '#fff6c0', false);
    const jaw = pivot(head, 0, -.25, .3); box(jaw, .9, .2, 1.1, belly, 0, -.1, .35); for (let i = -2; i <= 2; i++) box(jaw, .07, .14, .05, plain('#ffffff'), i * .16, .05, .9);
    for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) box(head, .05, .3, .12, plain('#ff6a2a'), sx * .56, .05, -.15 - k * .2);
    const segs = []; for (let i = 0; i < 9; i++) { const sz = 1 - i * .08, sg = pivot(body, 0, 0, -1.05 - i * .78); box(sg, .9 * sz, .7 * sz, .85, skin, 0, 0, 0); box(sg, .7 * sz, .2, .7, belly, 0, -.33 * sz, 0); box(sg, .08, .35 * sz, .5, plain('#ff8a4a'), 0, .5 * sz, 0); segs.push(sg); }
    return {body, segs, anim(t, m) { const sp = m.lunge > 0 ? 9 : 5; segs.forEach((sg, i) => { sg.position.x = Math.sin(t * sp - i * .7) * .22 * (i + 1) / 4; sg.rotation.y = Math.cos(t * sp - i * .7) * .25; }); head.rotation.y = Math.sin(t * sp + .7) * .1; jaw.rotation.x = m.lunge > 0 || m.wind > 0 ? .6 : Math.max(0, Math.sin(t * 1.5)) * .2; }};
  }
});

/* ── 5단계: 혈류 차원 생물 ── */
Object.assign(MODELS, {
  leuko(g) { // 거대 백혈구: 둥근 몸 + 여러 갈래 핵 + 위족
    const body = pivot(g, 0, 0, 0), cyto = mat('#f4eef8', '#dcd0e8'), nuc = mat('#8a4ac8', '#b07ae8');
    const core = pivot(body, 0, 1.15, 0); box(core, 1.9, 1.7, 1.9, cyto, 0, 0, 0); box(core, 1.5, .3, 1.5, cyto, 0, .95, 0); box(core, 2.1, 1.1, 1.5, cyto, 0, -.1, 0);
    for (const [x, y, z, s] of [[-.4, .2, .5, .55], [.35, .35, .55, .5], [0, -.25, .62, .45], [.45, -.2, .45, .4]]) box(core, s, s, .3, nuc, x, y, z);
    eyes(core, .45, .96, .38, .16, '#3a1050', true);
    const pods = []; for (let i = 0; i < 4; i++) { const a = i / 4 * 6.28 + .4, pd = pivot(body, Math.cos(a) * .85, .5, Math.sin(a) * .85); box(pd, .45, .7, .45, cyto, 0, -.2, 0); pods.push(pd); }
    return {body, anim(t, m) { const w = m.moving ? 1 : .3; core.scale.set(1 + Math.sin(t * 3) * .04, 1 - Math.sin(t * 3) * .04, 1 + Math.cos(t * 3) * .04); pods.forEach((pd, i) => { pd.rotation.x = Math.sin(t * 5 + i * 1.6) * .5 * w; pd.rotation.z = Math.cos(t * 5 + i) * .3 * w; }); core.position.y = 1.15 + (m.atk > 0 ? -.15 : 0); }};
  },
  phage(g) { // 박테리오파지: 정이십면체 머리 + 꼬리 관 + 다리 6개
    const body = pivot(g, 0, 0, 0), shell = mat('#7ad8f2', '#c8f4ff', 'rings'), tube = plain('#4a6a8a');
    const head = pivot(body, 0, 1.25, 0); box(head, .7, .7, .7, shell, 0, .2, 0); const h2 = box(head, .7, .7, .7, shell, 0, .2, 0); h2.rotation.set(.6, .6, 0); box(head, .2, .2, .05, plain('#ffe46a'), 0, .2, .42);
    box(body, .16, .7, .16, tube, 0, .75, 0); box(body, .5, .08, .5, tube, 0, .4, 0);
    const legs = []; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28, l = pivot(body, Math.cos(a) * .22, .4, Math.sin(a) * .22); l.rotation.y = -a; const up = box(l, .5, .05, .05, tube, .25, 0, 0); const dn = box(l, .05, .45, .05, tube, .5, -.2, 0); legs.push(l); }
    return {body, anim(t, m) { const w = m.moving ? 1 : 0; legs.forEach((l, i) => { l.position.y = .4 + Math.max(0, Math.sin(t * 10 + i * 2.1)) * .12 * w; }); head.rotation.y = t * .8; head.position.y = 1.25 + (m.atk > 0 ? -.2 : 0); }};
  },
  pyro(g) { // 열 원충: 떠다니는 불꽃 원생생물
    const body = pivot(g, 0, .9, 0), core = mat('#ffb04a', '#fff0a0'), flame = plain('#ff6a2a', {transparent: true, opacity: .8});
    box(body, .8, .8, .8, core, 0, 0, 0); eyes(body, .05, .41, .18, .14, '#4a1000', false);
    const fl = []; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28, f = box(body, .18, .5, .18, flame, Math.cos(a) * .55, 0, Math.sin(a) * .55); fl.push(f); }
    const crown = []; for (let i = 0; i < 3; i++) crown.push(box(body, .2, .4, .2, flame, (i - 1) * .25, .55, 0));
    return {body, anim(t, m) { body.position.y = .9 + Math.sin(t * 2.5) * .15; body.rotation.y = t * 1.4; fl.forEach((f, i) => { f.position.y = Math.sin(t * 8 + i) * .25; f.scale.y = 1 + Math.sin(t * 11 + i * 2) * .4; }); crown.forEach((c, i) => c.scale.y = 1 + Math.sin(t * 9 + i) * .5); }};
  },
  rtgolem(g) { // 역전사 효소 골렘: 요새 벽돌 몸 + 빛나는 이중 나선 척추 + RNA 사슬 팔
    const body = pivot(g, 0, 0, 0), brick = mat('#4a1420', '#24080e', 'stripe'), glow = plain('#c87aff'), glow2 = plain('#7af2c8');
    box(body, 2.1, 1.7, 1.3, brick, 0, 2.55, 0); box(body, 1.5, .8, 1.1, brick, 0, 1.55, 0);
    for (let i = 0; i < 7; i++) { const y = 1.5 + i * .3, o = Math.sin(i * .9) * .35; box(body, .14, .14, .1, glow, o, y, .68); box(body, .14, .14, .1, glow2, -o, y, .68); if (i % 2 === 0) box(body, Math.abs(o * 2) + .1, .05, .06, plain('#ffffff'), 0, y, .7); }
    const head = pivot(body, 0, 3.55, 0); box(head, 1, .8, .9, brick, 0, .3, 0); box(head, .7, .14, .05, plain('#ff4aa0'), 0, .38, .46);
    const al = pivot(body, -1.3, 3.2, 0), ar = pivot(body, 1.3, 3.2, 0);
    box(al, .6, 1.5, .6, brick, 0, -.65, 0); box(al, .75, .6, .75, brick, 0, -1.6, 0);
    const chain = []; for (let i = 0; i < 6; i++) chain.push(box(ar, .22, .22, .22, i % 2 ? glow : glow2, 0, -.35 - i * .38, 0)); box(ar, .55, .5, .55, brick, 0, 0, 0);
    const ll = pivot(body, -.5, 1.2, 0), lr = pivot(body, .5, 1.2, 0); for (const l of [ll, lr]) { box(l, .65, 1.2, .65, brick, 0, -.6, 0); box(l, .8, .2, .9, brick, 0, -1.15, .08); }
    return {body, anim(t, m) { const w = m.moving ? 1 : 0; ll.rotation.x = Math.sin(t * 4) * .45 * w; lr.rotation.x = -Math.sin(t * 4) * .45 * w;
      al.rotation.x = m.wind > 0 && m.move2 === 'slam' ? -2.7 : m.atk > 0 ? -.3 : -Math.sin(t * 4) * .3 * w;
      ar.rotation.x = m.wind > 0 && m.move2 === 'whip' ? -2.2 : m.lunge > 0 ? -1.4 : Math.sin(t * 4) * .3 * w; ar.rotation.z = m.lunge > 0 ? Math.sin(t * 20) * .3 : 0;
      chain.forEach((c, i) => { c.position.x = Math.sin(t * 6 + i) * .08 * (i + 1) / 3; }); head.rotation.y = Math.sin(t * .7) * .25; }};
  }
});

/* ── 6단계: 원형질 심연 ── */
Object.assign(MODELS, {
  virion(g) { // 떠도는 바이러스: 작은 정이십면체 + 꼬리
    const body = pivot(g, 0, .45, 0), shell = mat('#d8b0ff', '#8a5ac8', 'rings');
    const head = new THREE.Mesh(new THREE.IcosahedronGeometry(.32), shell); head.position.y = .2; body.add(head);
    box(body, .08, .3, .08, plain('#5a3a7a'), 0, -.15, 0); eyes(body, .24, .3, .1, .08, '#ff4aa0', false);
    const fib = []; for (let i = 0; i < 4; i++) { const a = i / 4 * 6.28, f = box(body, .04, .22, .04, plain('#c8a0ff'), Math.cos(a) * .12, -.35, Math.sin(a) * .12); f.rotation.z = Math.cos(a) * .6; f.rotation.x = -Math.sin(a) * .6; fib.push(f); }
    return {body, anim(t) { body.position.y = .45 + Math.sin(t * 3) * .1; head.rotation.y = t * 2; head.rotation.x = t; }};
  },
  capsid(g) { // 캡시드 여왕: 거대 정이십면체 머리 + 목 고리 + 꼬리 관 + 꼬리 섬유 6개
    const body = pivot(g, 0, 0, 0), shellM = mat('#c8a0ff', '#6a3aa8', 'rings'), inner = plain('#ff8ad0'), dark = plain('#3a1a5a'), fibM = plain('#e8d8ff');
    const head = pivot(body, 0, 4.4, 0);
    const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(2.3), shellM); head.add(shell);
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(1.4), inner); core.visible = false; head.add(core);
    const spikes = []; const pos = new THREE.IcosahedronGeometry(2.3).attributes.position, seen = new Set();
    for (let i = 0; i < pos.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(pos, i), k = v.toArray().map(n => n.toFixed(2)).join(); if (seen.has(k)) continue; seen.add(k); const sp = box(head, .18, .18, .5, plain('#ffe46a'), v.x * 1.08, v.y * 1.08, v.z * 1.08); sp.lookAt(v.clone().multiplyScalar(3)); spikes.push(sp); }
    eyes(head, .2, 2.05, .55, .32, '#ff4aa0', true);
    box(body, 1.4, .35, 1.4, dark, 0, 2.05, 0); // 목 고리
    const tail = pivot(body, 0, 1.9, 0); box(tail, .55, 1.6, .55, mat('#8a6ab8', '#5a3a7a', 'stripe'), 0, -.8, 0); box(tail, 1.6, .2, 1.6, dark, 0, -1.65, 0);
    const fibers = []; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28, f = pivot(tail, Math.cos(a) * .75, -1.65, Math.sin(a) * .75); f.rotation.y = -a; box(f, 1.3, .12, .12, fibM, .65, 0, 0); box(f, .12, 1.1, .12, fibM, 1.3, -.55, 0); fibers.push(f); }
    return {body, anim(t, m) { head.rotation.y = t * .35; shell.visible = !m.bare; core.visible = !!m.bare; spikes.forEach(s => s.visible = !m.bare);
      core.scale.setScalar(1 + Math.sin(t * 8) * .08); const land = m.landed ? 1 : 0;
      fibers.forEach((f, i) => { f.rotation.z = land ? -.25 : .35 + Math.sin(t * 4 + i) * .25; });
      body.rotation.z = m.st === 'charge' ? Math.sin(t * 20) * .1 : 0; }};
  }
});

/* ── 생물 정보 ── */
// w: 폭, h: 키, hp, sp: 속도, kind: passive/hostile, move: walk/fly/swim/float
export const MOBS = {
  paramecium: {name: '짚신이', w: .7, h: .65, hp: 8, sp: 1.4, kind: 'passive', move: 'walk', food: 265, drops: [[269, 1, 2], [264, 0, 2]], xp: [1, 3], fact: '섬모를 흔들어 헤엄치는 단세포 생물'},
  euglena: {name: '유글레나 새', w: .5, h: .55, hp: 4, sp: 2.2, kind: 'passive', move: 'fly', food: 264, drops: [[271, 0, 2], [269, 0, 1]], xp: [1, 2], fact: '광합성도 하고 먹이도 먹는 특이한 생물'},
  tardigrade: {name: '물곰', w: .8, h: .85, hp: 16, sp: .9, kind: 'passive', move: 'walk', food: 266, drops: [[272, 1, 2], [269, 1, 1]], xp: [1, 3], fact: '얼음·건조·우주에서도 살아남는 완보동물'},
  jelly: {name: '해파리 플랑크톤', w: .8, h: .8, hp: 6, sp: 1.2, kind: 'passive', move: 'swim', drops: [[273, 1, 2]], xp: [1, 2], fact: '몸의 95%가 물인 자포동물'},
  yeastcow: {name: '효모 버섯소', w: .9, h: 1.35, hp: 10, sp: 1.1, kind: 'passive', move: 'walk', food: 265, drops: [[269, 1, 3], [266, 1, 2]], xp: [1, 3], fact: '몸에서 효모가 출아법으로 자라는 균사 습지 동물'},
  infected: {name: '감염 세포', w: .6, h: 1.75, hp: 20, sp: 1.6, kind: 'hostile', move: 'walk', dmg: 3, drops: [[278, 0, 2], [259, 0, 1, .03]], xp: [5, 5], burns: true, fact: '바이러스에 감염되어 다른 세포를 공격하는 세포'},
  radiolarian: {name: '바늘 방산충', w: .7, h: 1.05, hp: 16, sp: 1.8, kind: 'hostile', move: 'walk', ranged: true, dmg: 3, drops: [[274, 0, 2], [258, 0, 1]], xp: [5, 5], fact: '유리 같은 규산질 가시를 가진 원생생물'},
  amoeba: {name: '용해 아메바', w: .7, h: 1.4, hp: 14, sp: 1.7, kind: 'hostile', move: 'walk', blast: 3, drops: [[276, 0, 2]], xp: [5, 5], fact: '헛발로 기어가 몸 안의 리소좀 효소를 터뜨려요'},
  mite: {name: '진드기 집게', w: 1.2, h: .7, hp: 16, sp: 2.6, kind: 'hostile', move: 'walk', climb: true, dmg: 2, dayNeutral: true, drops: [[264, 0, 2], [272, 0, 1]], xp: [5, 5], fact: '다리가 8개인 거미류. 벽도 기어올라요.'},
  wraith: {name: '포자 망령', w: .7, h: 1.8, hp: 20, sp: 1.8, kind: 'hostile', move: 'float', dmg: 3, spores: true, drops: [[277, 0, 2], [262, 0, 1, .1]], xp: [5, 5], fact: '포자를 뿌려 앞을 흐리게 하는 균류 유령'},
  vribo: {name: '리보솜 상인', w: .8, h: 1.7, hp: 20, sp: .9, kind: 'npc', move: 'walk', prof: 'ribo', drops: [], xp: [0, 0], fact: '단백질을 만드는 리보솜처럼 먹을거리를 만들어 파는 주민'},
  venzyme: {name: '효소 장인', w: .8, h: 1.7, hp: 20, sp: .9, kind: 'npc', move: 'walk', prof: 'enzyme', drops: [], xp: [0, 0], fact: '효소로 도구와 방어구를 다듬는 장인'},
  vbuilder: {name: '막 건축가', w: .8, h: 1.7, hp: 20, sp: .9, kind: 'npc', move: 'walk', prof: 'builder', drops: [], xp: [0, 0], fact: '세포막처럼 집과 회로 부품을 짓는 건축가'},
  varchivist: {name: '기록 세포', w: .8, h: 1.7, hp: 20, sp: .9, kind: 'npc', move: 'walk', prof: 'archivist', drops: [], xp: [0, 0], fact: 'DNA처럼 정보를 모아 두는 기록 담당. 탐사 나침반을 팔아요.'},
  fguard: {name: '균류 수호자', w: 1.8, h: 3.4, hp: 160, sp: 1.3, kind: 'boss', boss: 'fguard', move: 'walk', drops: [[331, 1, 1], [263, 2, 4], [330, 4, 8]], xp: [50, 50], fact: '균류 탑 꼭대기를 지키는 거대 버섯. 땅을 내려치고 포자를 뿌려요.'},
  fgiant: {name: '화석 거인', w: 1.8, h: 3.9, hp: 220, sp: 1.5, kind: 'boss', boss: 'fgiant', move: 'walk', drops: [[332, 1, 1], [258, 6, 10], [259, 3, 6], [330, 4, 8]], xp: [60, 60], fact: '화석 갱도 끝에서 깨어난 뼈 거인. 돌진하다 벽에 부딪히면 잠시 멈춰요 — 그때가 기회!'},
  veel: {name: '열수구 해룡', w: 1.6, h: 1.4, hp: 180, sp: 3.2, kind: 'boss', boss: 'veel', move: 'swim', drops: [[333, 1, 1], [262, 3, 5], [263, 2, 3], [330, 5, 9]], xp: [60, 60], fact: '열수구 신전의 거대한 장어. 물어뜯고 뜨거운 물을 뿜어요. 천장 아래 공기층에서 숨을 쉬어요!'},
  leuko: {name: '거대 백혈구', w: 2, h: 2.2, hp: 40, sp: 1.7, kind: 'hostile', move: 'walk', dmg: 6, neutral: true, dim: 1, drops: [[273, 1, 3], [337, 0, 1, .4]], xp: [8, 8], fact: '몸을 지키는 면역 세포. 먼저 건드리지 않으면 공격하지 않지만, 한 마리를 때리면 주변 백혈구가 모두 몰려와요.'},
  phage: {name: '박테리오파지', w: .9, h: 1.7, hp: 18, sp: 2.7, kind: 'hostile', move: 'walk', climb: true, dmg: 4, dim: 1, drops: [[336, 0, 1, .12], [261, 0, 2]], xp: [6, 6], fact: '세균에 유전 물질을 주입하는 바이러스. 다리로 뛰어올라 덮쳐요.'},
  pyro: {name: '열 원충', w: .9, h: 1.3, hp: 20, sp: 2.2, kind: 'hostile', move: 'float', dmg: 4, heat: true, dim: 1, drops: [[262, 0, 2], [257, 0, 2]], xp: [8, 8], fact: '열을 머금고 떠다니는 원생생물. 멀리서 뜨거운 물방울을 쏴요.'},
  rtgolem: {name: '역전사 효소 골렘', w: 2.4, h: 4.3, hp: 320, sp: 1.6, kind: 'boss', boss: 'rtgolem', move: 'walk', dim: 1, drops: [[338, 1, 1], [336, 3, 6], [337, 4, 8], [330, 8, 14]], xp: [80, 80], fact: 'RNA를 DNA로 거꾸로 옮겨 쓰는 역전사 효소가 요새를 지키는 골렘이 되었어요. RNA 사슬 팔을 휘둘러요.'},
  virion: {name: '떠도는 바이러스', w: .7, h: .9, hp: 6, sp: 3.4, kind: 'hostile', move: 'float', dmg: 3, dim: 2, drops: [[336, 0, 1, .15]], xp: [3, 3], fact: '숙주 세포를 찾아 떠도는 바이러스 입자. 혼자서는 자라지도 늘어나지도 못해요.'},
  capsid: {name: '캡시드 여왕', w: 4.6, h: 7, hp: 400, sp: 7, kind: 'boss', boss: 'capsid', move: 'fly', keep: true, dim: 2, drops: [[347, 1, 1], [330, 20, 30], [336, 6, 10]], xp: [220, 220], fact: '정이십면체 단백질 껍질(캡시드)과 꼬리 섬유를 가진 거대한 바이러스. 복제 공장이 남아 있으면 보호막이 생겨요.'},
  tapeworm: {name: '기생 촌충', w: .5, h: .4, hp: 10, sp: 2.4, kind: 'hostile', move: 'swim', dmg: 2, drops: [[273, 0, 1], [269, 0, 1]], xp: [3, 5], fact: '마디마디 길게 이어진 기생충'}
};
const PASSIVE_BIOME = {0: ['paramecium', 'paramecium', 'euglena', 'tardigrade'], 1: ['paramecium', 'euglena', 'euglena'], 2: ['yeastcow', 'yeastcow', 'paramecium'], 3: ['tardigrade'], 5: ['tardigrade', 'tardigrade'], 6: ['tardigrade', 'euglena'], 7: ['paramecium', 'euglena']};
const BLOOD_W = [['leuko', 30], ['phage', 30], ['pyro', 14]];
const HOSTILE_W = [['infected', 40], ['radiolarian', 25], ['amoeba', 20], ['mite', 20]];
export const DIFF = [{name: '평화로움', mult: 0, cap: 0, starveMin: 20}, {name: '쉬움', mult: .5, cap: 8, starveMin: 10}, {name: '보통', mult: 1, cap: 14, starveMin: 1}, {name: '어려움', mult: 1.5, cap: 20, starveMin: 0}];

/* ── 길찾기 (서 있을 수 있는 칸을 따라 A*) ── */
function standable(W, x, y, z, H) {
  const f = W.get(x, y, z); if (isSolid(f) || f === 11) return false;
  for (let k = 1; k < H; k++) if (isSolid(W.get(x, y + k, z))) return false;
  const b = W.get(x, y - 1, z); return (isSolid(b) || isLiquid(f)) && b !== 11;
}
export function findPath(W, s, g, H, maxN = 260) {
  const key = (x, y, z) => x + ',' + y + ',' + z, open = [[s[0], s[1], s[2], 0, Math.abs(s[0] - g[0]) + Math.abs(s[2] - g[2]) + Math.abs(s[1] - g[1])]], came = new Map([[key(...s), null]]), cost = new Map([[key(...s), 0]]);
  let n = 0, best = null, bestH = 1e9;
  while (open.length && n++ < maxN) {
    let bi = 0; for (let i = 1; i < open.length; i++) if (open[i][4] < open[bi][4]) bi = i;
    const [x, y, z, c] = open.splice(bi, 1)[0]; const h = Math.abs(x - g[0]) + Math.abs(z - g[2]) + Math.abs(y - g[1]);
    if (h < bestH) { bestH = h; best = [x, y, z]; } if (h <= 1) { best = [x, y, z]; break; }
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, nz = z + dz;
      for (const dy of [0, 1, -1, -2, -3]) {
        const ny = y + dy; if (dy === 1 && isSolid(W.get(x, y + H, z))) continue;
        if (!standable(W, nx, ny, nz, H)) { if (dy <= 0 && isSolid(W.get(nx, y, nz))) break; continue; }
        const k = key(nx, ny, nz), nc = c + 1 + (dy > 0 ? .5 : 0) + (dy < -1 ? .5 : 0);
        if (!cost.has(k) || nc < cost.get(k)) { cost.set(k, nc); came.set(k, [x, y, z]); open.push([nx, ny, nz, nc, nc + Math.abs(nx - g[0]) + Math.abs(nz - g[2]) + Math.abs(ny - g[1])]); }
        break;
      }
    }
  }
  if (!best) return null; const path = []; let cur = best; while (cur) { path.push(cur); cur = came.get(key(...cur)); } path.reverse(); path.shift(); return path;
}
function los(W, a, b) { const d = b.clone().sub(a), L = d.length(); d.normalize(); for (let t = .5; t < L; t += .5) { const p = a.clone().addScaledVector(d, t); if (BLOCKS[W.get(Math.floor(p.x), Math.floor(p.y), Math.floor(p.z))]?.kind === 'solid') return false; } return true; }

/* ── 관리자 ── */
export function makeMobs(scene) {
  const list = [], shots = [], puffs = [], api = {};
  let spawnT = 2, passT = 1, uid = 1;
  const puffGeo = new THREE.BoxGeometry(.14, .14, .14);
  function puff(x, y, z, col, n = 8, sp = 2) { for (let i = 0; i < n; i++) { const m = new THREE.Mesh(puffGeo, plain(col, {transparent: true, opacity: .9})); m.position.set(x + (Math.random() - .5) * .5, y + Math.random() * .5, z + (Math.random() - .5) * .5); scene.add(m); puffs.push({m, v: new THREE.Vector3((Math.random() - .5) * sp, Math.random() * sp, (Math.random() - .5) * sp), t: .5 + Math.random() * .5}); } }

  function spawn(type, x, y, z, o = {}) {
    const def = MOBS[type], g = new THREE.Group(), model = MODELS[type](g); scene.add(g);
    const mats = []; g.traverse(o2 => { if (o2.material) { if (!o2.material._own) { o2.material = o2.material.clone(); o2.material._own = true; o2.material._base = o2.material.color.clone(); } mats.push(o2.material); } });
    const m = {id: uid++, type, def, g, model, mats, pos: new THREE.Vector3(x, y, z), v: new THREE.Vector3(), yaw: Math.random() * 6.28, hp: o.hp ?? def.hp, t: Math.random() * 10,
      onGround: false, moving: false, mode: 'idle', modeT: 0, dir: null, path: null, pathT: 0, atk: 0, atkCD: 1, fuse: 0, hurtT: 0, invuln: 0, dead: 0, age: o.age ?? 0, love: 0, loveCD: 0, panic: 0, aggro: 0, burnT: 0, light: 1, lightT: 0, outT: 0, seen: 0, scale: 1};
    if (m.age < 0) g.scale.setScalar(.55);
    list.push(m); return m;
  }
  function remove(m) { scene.remove(m.g); const i = list.indexOf(m); if (i >= 0) list.splice(i, 1); }

  function lightAt(C, x, y, z) {
    const W = C.world, s = W.surface(Math.floor(x), Math.floor(z)), sky = y >= s ? 1 : Math.max(0, 1 - (s - y + 1) * .2);
    const blk = W.blockLight(Math.floor(x), Math.floor(y), Math.floor(z)) / 15;
    return {sky, blk, v: Math.max(sky * C.day, blk)};
  }

  // 충돌 이동
  function hits(W, m, p) { const hw = m.def.w * m.scale / 2 * .9, h = m.def.h * m.scale; for (let y = Math.floor(p.y); y <= Math.floor(p.y + h - 1e-3); y++) for (let z = Math.floor(p.z - hw); z <= Math.floor(p.z + hw - 1e-3); z++) for (let x = Math.floor(p.x - hw); x <= Math.floor(p.x + hw - 1e-3); x++) if (isSolid(W.get(x, y, z))) return [x, y, z]; return null; }
  function moveAx(W, m, ax, d) { if (!d) return false; const p = m.pos; p[ax] += d; const h = hits(W, m, p); if (!h) return false; const hw = m.def.w * m.scale / 2 * .9; let np; if (ax === 'y') np = d > 0 ? h[1] - m.def.h * m.scale - 1e-3 : h[1] + 1; else { const c = ax === 'x' ? h[0] : h[2]; np = d > 0 ? c - hw - 1e-3 : c + 1 + hw + 1e-3; } const back = p[ax] - d; p[ax] = (d > 0 ? np < back : np > back) ? back : np; return true; }
  const fallAt = (W, x, y, z) => { let d = 0; while (d < 6 && !isSolid(W.get(Math.floor(x), Math.floor(y) - 1 - d, Math.floor(z))) && !isLiquid(W.get(Math.floor(x), Math.floor(y) - d, Math.floor(z)))) d++; return d; };

  function hurt(m, dmg, from, C, cause) {
    if (m.rep) return C.hitRep ? C.hitRep(m, dmg, from, cause) : false; // 온라인: 다른 사람이 움직이는 생물
    if (m.dead || m.invuln > 0) return false;
    if (m.def.kind === 'boss') { if (C.crowd > 1) dmg /= 1 + (C.crowd - 1) * .35; if (m.stun > 0) dmg *= 2; }
    if (m.def.boss === 'capsid') { if (m.shield > 0) dmg *= .3; if (m.landed) dmg *= 1.6; }
    m.hp -= dmg; m.invuln = .45; m.hurtT = .3;
    if (from && m.def.kind === 'boss') { m.engagedT = 15; }
    else if (from) { const k = new THREE.Vector3(m.pos.x - from.x, 0, m.pos.z - from.z).normalize().multiplyScalar(cause === 'blast' ? 9 : 5.5); m.v.x = k.x; m.v.z = k.z; m.v.y = Math.max(m.v.y, 4.5); }
    if (m.def.kind === 'passive' || m.def.kind === 'npc') { m.panic = 4; m.dir = null; }
    else { m.aggro = 12; if (m.def.dayNeutral || m.def.neutral) m.provoked = true; if (m.def.neutral && from) for (const o of list) if (o.type === m.type && !o.dead && o.pos.distanceTo(m.pos) < 24) { o.provoked = true; o.aggro = 20; } }
    C.sfx('mobHurt', m.def.kind === 'hostile');
    if (m.hp <= 0) { m.dead = .6; C.sfx('mobDie'); }
    return true;
  }
  function die(m, C) {
    if (m.rep) { puff(m.pos.x, m.pos.y + .3, m.pos.z, '#f4f0ff', 12, 2.5); remove(m); return; }
    puff(m.pos.x, m.pos.y + .3, m.pos.z, '#f4f0ff', 12, 2.5);
    if (m.age >= 0) {
      for (const [id, a, b, ch] of m.def.drops) { if (ch && Math.random() > ch) continue; const n = a + Math.floor(Math.random() * (b - a + 1)); if (n > 0) C.drop({id, n}, m.pos.x, m.pos.y + .4, m.pos.z); }
      if (m.def.kind === 'boss' && C.bossDown) C.bossDown(m);
      if ((m.killedByPlayer || m.def.kind === 'boss') && C.killed) C.killed(m.type, m.killer);
      if (m.killedByPlayer || m.def.kind === 'boss') C.xp(m.def.xp[0] + Math.floor(Math.random() * (m.def.xp[1] - m.def.xp[0] + 1)));
    }
    remove(m);
  }

  // 터지기
  function explode(m, C) {
    const r = m.def.blast, cx = m.pos.x, cy = m.pos.y + .5, cz = m.pos.z; C.sfx('boom'); C.shake(.6);
    puff(cx, cy, cz, '#c8ff5a', 30, 6); puff(cx, cy, cz, '#ffffff', 14, 4);
    if (C.blockGrief) for (let x = -r; x <= r; x++) for (let y = -r; y <= r; y++) for (let z = -r; z <= r; z++) {
      const d = Math.hypot(x, y, z); if (d > r - Math.random() * .8) continue;
      const bx = Math.floor(cx + x), by = Math.floor(cy + y), bz = Math.floor(cz + z), id = C.world.get(bx, by, bz);
      if (!id || isLiquid(id) || BLOCKS[id].h === Infinity) continue; C.breakBlock(bx, by, bz, Math.random() < .3);
    }
    for (const Q of C.everyone ? C.everyone() : [C]) { const pd = Math.hypot(Q.P.pos.x - cx, Q.P.pos.y + .9 - cy, Q.P.pos.z - cz);
    if (pd < r * 2) Q.hurtPlayer(Math.round((1 - pd / (r * 2)) * 16), 'blast', new THREE.Vector3(cx, cy, cz), m); }
    for (const o of list) if (o !== m && !o.dead) { const d = o.pos.distanceTo(m.pos); if (d < r * 2) hurt(o, Math.round((1 - d / (r * 2)) * 14), m.pos, C, 'blast'); }
    remove(m);
  }

  // 투사체: 바늘 가시(방산충·주사총), 포자 덩어리
  const spikeGeo = new THREE.BoxGeometry(.05, .05, .5), sporeGeo = new THREE.BoxGeometry(.3, .3, .3), rockGeo = new THREE.BoxGeometry(.5, .5, .5);
  const SHOT_LOOK = {spore: [sporeGeo, '#b8a8d8'], heat: [sporeGeo, '#ff8a3a'], virus: [sporeGeo, '#ff4aa0'], rock: [rockGeo, '#dcd2b8'], spike: [spikeGeo, '#f4f0e8']};
  function shoot(kind, from, vel, owner, dmg) {
    if (owner !== 'ghost' && api.onShoot) api.onShoot(kind, from, vel);
    const [geo, col] = SHOT_LOOK[kind] || SHOT_LOOK.spike, soft = kind === 'spore' || kind === 'heat' || kind === 'virus';
    const mesh = new THREE.Mesh(geo, plain(col, soft ? {transparent: true, opacity: .85} : {})); mesh.position.copy(from); scene.add(mesh);
    shots.push({kind, pos: from.clone(), v: vel.clone(), owner, dmg, mesh, life: soft ? 4 : kind === 'rock' ? 6 : 60, stuck: false});
  }
  function updateShots(dt, C) {
    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i]; s.life -= dt;
      if (s.life <= 0) { scene.remove(s.mesh); shots.splice(i, 1); continue; }
      if (s.stuck) { // 박힌 가시는 주워요
        if (s.owner === 'player' && s.pos.distanceTo(new THREE.Vector3(C.P.pos.x, C.P.pos.y + .5, C.P.pos.z)) < 1.6) { if (!C.give({id: 274, n: 1})) { C.sfx('pop'); scene.remove(s.mesh); shots.splice(i, 1); } }
        continue;
      }
      if (s.kind !== 'spore' && s.kind !== 'heat' && s.kind !== 'virus') s.v.y -= (s.kind === 'rock' ? 18 : 14) * dt; else if (s.owner !== 'player') { const Q = C.targetFor ? C.targetFor(s.pos) : C, to = new THREE.Vector3(Q.P.pos.x, Q.P.pos.y + 1.4, Q.P.pos.z).sub(s.pos).normalize().multiplyScalar(5); s.v.lerp(to, dt * .8); }
      const steps = Math.ceil(s.v.length() * dt / .25); let done = false;
      for (let k = 0; k < steps && !done; k++) {
        s.pos.addScaledVector(s.v, dt / steps);
        const id = C.world.get(Math.floor(s.pos.x), Math.floor(s.pos.y), Math.floor(s.pos.z));
        if (id === 87 && s.owner === 'player' && C.coreHit) { C.coreHit(Math.floor(s.pos.x), Math.floor(s.pos.y), Math.floor(s.pos.z)); scene.remove(s.mesh); shots.splice(i, 1); done = true; break; }
        if (isSolid(id)) { if (s.kind === 'rock') { puff(s.pos.x, s.pos.y, s.pos.z, '#dcd2b8', 10, 3); C.sfx('hit'); scene.remove(s.mesh); shots.splice(i, 1); } else if (s.kind === 'spore' || s.kind === 'heat' || s.kind === 'virus') { puff(s.pos.x, s.pos.y, s.pos.z, s.kind === 'virus' ? '#ff4aa0' : '#b8a8d8', 6); scene.remove(s.mesh); shots.splice(i, 1); } else { s.stuck = true; s.life = s.owner === 'player' ? 60 : 5; s.pos.addScaledVector(s.v, -dt / steps * .5); } done = true; break; }
        if (s.owner === 'player' || s.owner === 'trap') { let hitM = false; for (const m of list) { if (m.dead) continue; const hw = m.def.w * m.scale / 2 + .1; if (Math.abs(s.pos.x - m.pos.x) < hw && Math.abs(s.pos.z - m.pos.z) < hw && s.pos.y > m.pos.y && s.pos.y < m.pos.y + m.def.h * m.scale) { if (s.owner === 'player') m.killedByPlayer = true; hurt(m, s.dmg, s.pos.clone().sub(s.v.clone().normalize()), C); scene.remove(s.mesh); shots.splice(i, 1); done = true; hitM = true; break; } } if (hitM || s.owner === 'player') continue; }
        if (s.owner !== 'ghost') for (const Q of C.everyone ? C.everyone() : [C]) { const P = Q.P.pos; if (Math.abs(s.pos.x - P.x) < .4 && Math.abs(s.pos.z - P.z) < .4 && s.pos.y > P.y && s.pos.y < P.y + 1.8) { if (s.kind === 'spore') { Q.blind(6); puff(s.pos.x, s.pos.y, s.pos.z, '#b8a8d8', 12, 3); } else Q.hurtPlayer(s.dmg, s.kind === 'rock' || s.kind === 'heat' || s.kind === 'virus' ? 'boss' : s.owner === 'trap' ? 'trap' : 'spike', s.pos.clone().sub(s.v.clone().normalize()), s.boss || null); if (s.kind === 'heat' || s.kind === 'virus') puff(s.pos.x, s.pos.y, s.pos.z, s.kind === 'virus' ? '#ff4aa0' : '#ff8a3a', 10, 3); scene.remove(s.mesh); shots.splice(i, 1); done = true; break; } }
      }
      if (!done || s.stuck) { s.mesh.position.copy(s.pos); if (!s.stuck || s.kind !== 'spore') s.mesh.lookAt(s.pos.clone().add(s.v)); }
    }
  }

  // 한 생물 생각·움직임
  function think(m, dt, C) {
    const W = C.world, P = C.P, def = m.def, pp = new THREE.Vector3(P.pos.x, P.pos.y, P.pos.z);
    const dist = Math.hypot(pp.x - m.pos.x, pp.z - m.pos.z), dy = pp.y - m.pos.y;
    let want = null, speed = def.sp, face = null;
    const inWater = isLiquid(W.get(Math.floor(m.pos.x), Math.floor(m.pos.y + .3), Math.floor(m.pos.z)));
    m.atk = Math.max(0, m.atk - dt); m.atkCD -= dt; m.panic = Math.max(0, m.panic - dt); m.aggro = Math.max(0, m.aggro - dt); m.love = Math.max(0, m.love - dt); m.loveCD = Math.max(0, m.loveCD - dt);
    const hostile = def.kind === 'hostile' && !P.dead && C.survival && C.diff > 0;
    let chasing = false;
    if (hostile) {
      const neutral = (def.dayNeutral && !m.provoked && C.day > .6 && m.light > .5) || (def.neutral && !m.provoked);
      if (!neutral && dist < 18 && Math.abs(dy) < 10) { m.seen -= dt; if (m.seen <= 0) { m.seen = .5; if (los(W, new THREE.Vector3(m.pos.x, m.pos.y + def.h * .8, m.pos.z), new THREE.Vector3(pp.x, pp.y + 1.5, pp.z))) m.aggro = Math.max(m.aggro, 8); } }
      chasing = m.aggro > 0 && !neutral;
    }
    if (def.move === 'swim') {
      if (!inWater) { m.outT += dt; if (m.onGround && Math.random() < dt * 2) { m.v.y = 4; m.v.x = (Math.random() - .5) * 3; m.v.z = (Math.random() - .5) * 3; } if (m.outT > 4) { m.outT = 3; hurt(m, 1, null, C); } }
      else {
        m.outT = 0; let tgt;
        const pIn = isLiquid(W.get(Math.floor(pp.x), Math.floor(pp.y + .5), Math.floor(pp.z)));
        if (chasing && pIn) tgt = new THREE.Vector3(pp.x, pp.y + .6, pp.z);
        else { if (!m.dir || m.modeT <= 0) { m.modeT = 2 + Math.random() * 4; m.dir = new THREE.Vector3(Math.random() - .5, (Math.random() - .5) * .6, Math.random() - .5).normalize(); } m.modeT -= dt; tgt = m.pos.clone().addScaledVector(m.dir, 3); if (!isLiquid(W.get(Math.floor(tgt.x), Math.floor(tgt.y), Math.floor(tgt.z)))) m.dir.multiplyScalar(-1); }
        const d = tgt.sub(m.pos); const L = d.length(); if (L > .1) { d.multiplyScalar(speed / L); m.v.lerp(d, Math.min(1, dt * 2)); face = d; }
        m.moving = true;
      }
    } else if (def.move === 'fly' || def.move === 'float') {
      if (def.move === 'float' && chasing) {
        const tgt = new THREE.Vector3(pp.x, pp.y + 1.6, pp.z), d = tgt.clone().sub(m.pos); const L = d.length();
        const keep = def.spores ? 4.5 : def.heat ? 6.5 : 0; const k = L > keep + 1 ? 1 : L < keep - 1 ? -1 : 0; d.normalize().multiplyScalar(speed * k);
        m.v.lerp(d, Math.min(1, dt * 2)); face = tgt.clone().sub(m.pos);
        if (def.heat && m.atkCD <= 0 && L < 16) { m.atkCD = 3; m.atk = .4; shoot('heat', m.pos.clone().add(new THREE.Vector3(0, 1, 0)), tgt.clone().sub(m.pos).normalize().multiplyScalar(7), 'mob', def.dmg); shots[shots.length - 1].boss = m; C.sfx('spore'); }
        if (def.spores && m.atkCD <= 0 && L < 14) { m.atkCD = 5; m.atk = .4; shoot('spore', m.pos.clone().add(new THREE.Vector3(0, 1.3, 0)), tgt.clone().sub(m.pos).normalize().multiplyScalar(5), 'mob', 0); C.sfx('spore'); }
        if (L < 1.6 && m.atkCD < 4) { C.hurtPlayer(def.dmg, 'mob', m.pos, m); m.atkCD = 5; }
      } else {
        if (!m.dir || m.modeT <= 0) { m.modeT = 1.5 + Math.random() * 3; const a = Math.random() * 6.28; m.dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)); m.alt = 1 + Math.random() * 4; m.perch = def.move === 'fly' && Math.random() < .35; if (m.panic > 0) m.perch = false; }
        m.modeT -= dt * (m.panic > 0 ? 2 : 1);
        const ground = W.surface(Math.floor(m.pos.x), Math.floor(m.pos.z)) + 1;
        const ty = m.perch ? ground : Math.max(ground + m.alt, (W.sea ?? SEA) + 1);
        const sp = speed * (m.panic > 0 ? 1.8 : 1) * (m.perch && m.onGround ? 0 : 1);
        m.v.x += (m.dir.x * sp - m.v.x) * Math.min(1, dt * 3); m.v.z += (m.dir.z * sp - m.v.z) * Math.min(1, dt * 3); m.v.y += ((ty - m.pos.y) * 2 - m.v.y) * Math.min(1, dt * 3);
        face = m.dir; m.moving = sp > 0;
      }
    } else { // 걷기
      if (chasing) {
        m.pathT -= dt;
        if (m.pathT <= 0) { m.pathT = .8 + Math.random() * .4; m.path = findPath(W, [Math.floor(m.pos.x), Math.floor(m.pos.y + .01), Math.floor(m.pos.z)], [Math.floor(pp.x), Math.floor(pp.y + .01), Math.floor(pp.z)], Math.ceil(def.h * m.scale)); }
        let tx = pp.x, tz = pp.z, wpY = null;
        if (m.path && m.path.length && dist > 1.6) { const wp = m.path[0]; tx = wp[0] + .5; tz = wp[2] + .5; wpY = wp[1]; if (Math.hypot(tx - m.pos.x, tz - m.pos.z) < .35) m.path.shift(); }
        want = new THREE.Vector3(tx - m.pos.x, 0, tz - m.pos.z); face = new THREE.Vector3(pp.x - m.pos.x, 0, pp.z - m.pos.z);
        if (wpY !== null && wpY > m.pos.y + .5 && m.onGround) m.v.y = 8;
        if (def.ranged) { // 거리 두고 쏘기
          if (dist < 5) want.multiplyScalar(-1); else if (dist < 13 && m.seen > 0 && los(W, new THREE.Vector3(m.pos.x, m.pos.y + .6, m.pos.z), new THREE.Vector3(pp.x, pp.y + 1.5, pp.z))) want.set(0, 0, 0);
          if (dist < 15 && m.atkCD <= 0) { m.atkCD = 2.2; m.atk = .5; const from = new THREE.Vector3(m.pos.x, m.pos.y + .7, m.pos.z), to = new THREE.Vector3(pp.x, pp.y + 1.3, pp.z), d = to.clone().sub(from); const L = d.length(); d.normalize().multiplyScalar(16); d.y += L * .45; shoot('spike', from, d, 'mob', def.dmg); C.sfx('shoot'); }
        } else if (def.blast) {
          m.close = dist < 2.4 && Math.abs(dy) < 2.5;
          if (m.close) { if (m.fuse <= 0) C.sfx('hiss'); m.fuse += dt; want.set(0, 0, 0); }
          else if (dist > 4) m.fuse = Math.max(0, m.fuse - dt); else m.fuse = Math.max(0, m.fuse - dt * .25);
          if (m.fuse >= 1.5) { explode(m, C); return 'gone'; }
        } else if (dist < (def.w * m.scale / 2 + .7) && Math.abs(dy) < 1.6 && m.atkCD <= 0) { m.atkCD = 1; m.atk = .35; C.hurtPlayer(def.dmg, 'mob', m.pos, m); }
        else if (def.climb && dist < 3.5 && dist > 1.4 && m.onGround && m.atkCD <= 0) { m.v.y = 5.5; const k = new THREE.Vector3(pp.x - m.pos.x, 0, pp.z - m.pos.z).normalize().multiplyScalar(6); m.v.x = k.x; m.v.z = k.z; m.atkCD = .3; }
        speed *= def.blast && m.close ? 0 : 1.15;
      } else if (def.kind === 'passive' && m.love > 0) {
        const mate = list.find(o => o !== m && o.type === m.type && o.love > 0 && !o.dead && o.age >= 0 && o.pos.distanceTo(m.pos) < 10);
        if (mate) { want = mate.pos.clone().sub(m.pos).setY(0); face = want.clone(); if (want.length() < 1.2 && m.id < mate.id) { m.love = mate.love = 0; m.loveCD = mate.loveCD = 300; const b = spawn(m.type, m.pos.x, m.pos.y + .2, m.pos.z, {age: -300}); puff(b.pos.x, b.pos.y + .6, b.pos.z, '#ff6a9a', 10); C.xp(1 + Math.floor(Math.random() * 3)); C.sfx('love'); } }
      } else if (def.kind === 'passive' && C.holding === def.food && dist < 7 && !P.dead) { want = new THREE.Vector3(pp.x - m.pos.x, 0, pp.z - m.pos.z); if (dist < 2) want.set(0, 0, 0); face = new THREE.Vector3(pp.x - m.pos.x, 0, pp.z - m.pos.z); speed *= .8; }
      else if (def.kind === 'npc' && m.panic <= 0 && dist < 3.5 && !P.dead) { face = new THREE.Vector3(pp.x - m.pos.x, 0, pp.z - m.pos.z); m.greet = Math.max(0, (m.greet || 0) - dt); }
      else if (def.kind === 'npc' && m.home && Math.hypot(m.home.x - m.pos.x, m.home.z - m.pos.z) > 9) { want = new THREE.Vector3(m.home.x - m.pos.x, 0, m.home.z - m.pos.z); face = want.clone(); speed *= .8; }
      else { // 돌아다니기
        m.modeT -= dt * (m.panic > 0 ? 3 : 1);
        if (m.modeT <= 0) { m.modeT = m.panic > 0 ? .8 : 2 + Math.random() * 5; if (m.panic > 0 || Math.random() < .55) { const a = Math.random() * 6.28; m.dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)); } else m.dir = null; }
        if (m.dir) { want = m.dir.clone(); face = m.dir; }
        if (m.panic > 0) speed *= 2;
      }
      if (want && want.lengthSq() > 1e-4) {
        want.normalize();
        // 낭떠러지 피하기 (쫓는 중이 아니면)
        const ax = m.pos.x + want.x * .8, az = m.pos.z + want.z * .8;
        if (!chasing && fallAt(W, ax, m.pos.y, az) > 2) { m.dir = null; want = null; m.modeT = .5; }
        else if (W.get(Math.floor(ax), Math.floor(m.pos.y), Math.floor(az)) === 11) { m.dir = null; want = null; }
      }
      const tvx = want ? want.x * speed : 0, tvz = want ? want.z * speed : 0;
      const acc = m.onGround || inWater ? 10 : 2; m.v.x += (tvx - m.v.x) * Math.min(1, acc * dt); m.v.z += (tvz - m.v.z) * Math.min(1, acc * dt);
      m.moving = !!want && (Math.abs(m.v.x) + Math.abs(m.v.z) > .2);
      if (inWater) { m.v.y += 16 * dt; if (m.v.y > 2) m.v.y = 2; }
    }
    if (face && face.lengthSq() > 1e-4) { const a = Math.atan2(face.x, face.z); let d = a - m.yaw; while (d > Math.PI) d -= 6.283; while (d < -Math.PI) d += 6.283; m.yaw += d * Math.min(1, dt * 8); }
    // 물리
    const grav = def.move === 'fly' || def.move === 'float' ? 0 : def.move === 'swim' && inWater ? 0 : 28;
    m.v.y -= grav * dt; if (m.v.y < -40) m.v.y = -40;
    if (def.move === 'swim' && inWater) m.v.multiplyScalar(Math.pow(.6, dt));
    const bx = moveAx(W, m, 'x', m.v.x * dt), bz = moveAx(W, m, 'z', m.v.z * dt);
    if ((bx || bz) && def.move === 'walk') { if (def.climb && (chasing || m.moving)) m.v.y = 3; else if (m.onGround) m.v.y = 8; }
    if (bx) m.v.x = 0; if (bz) m.v.z = 0;
    const vy = m.v.y; if (moveAx(W, m, 'y', m.v.y * dt)) { m.onGround = vy < 0; if (vy < -14 && def.move === 'walk') hurt(m, Math.floor((-vy - 12) / 2), null, C); m.v.y = 0; } else m.onGround = false;
    if (m.pos.y < -10) { remove(m); return 'gone'; }
    // 용해액·햇빛
    if (W.get(Math.floor(m.pos.x), Math.floor(m.pos.y + .2), Math.floor(m.pos.z)) === 11) { if (Math.random() < dt * 4) puff(m.pos.x, m.pos.y + .3, m.pos.z, '#c8ff5a', 2); hurt(m, 4, null, C); }
    if (def.burns && C.day > .65 && m.light >= 1 && !inWater) { m.burnT -= dt; if (Math.random() < dt * 8) puff(m.pos.x, m.pos.y + def.h * .7, m.pos.z, '#ffd27a', 1, 1); if (m.burnT <= 0) { m.burnT = 1; m.invuln = 0; hurt(m, 2, null, C); } }
  }

  // ── 미니 보스
  function bossThink(m, dt, C) {
    const W = C.world, P = C.P, def = m.def, pp = P.pos, V = THREE.Vector3;
    const inWater = isLiquid(W.get(Math.floor(m.pos.x), Math.floor(m.pos.y + .5), Math.floor(m.pos.z)));
    const dx = pp.x - m.pos.x, dz = pp.z - m.pos.z, dist = Math.hypot(dx, dz), dy = pp.y - m.pos.y, d3 = Math.hypot(dx, dy + .5, dz);
    for (const k of ['atk', 'wind', 'stun', 'charge', 'lunge', 'throwT']) m[k] = Math.max(0, (m[k] || 0) - dt);
    m.atkCD -= dt; m.skill = (m.skill ?? 3) - dt; m.throwCD = (m.throwCD ?? 2) - dt; m.engagedT = Math.max(0, (m.engagedT || 0) - dt);
    const sees = !P.dead && C.survival && d3 < 26;
    if (sees) m.engagedT = Math.max(m.engagedT, 6);
    const engaged = m.engagedT > 0 && !P.dead && C.survival;
    if (!engaged) { m.idleT = (m.idleT || 0) + dt; if (m.idleT > 8 && m.hp < def.hp) m.hp = Math.min(def.hp, m.hp + dt * 10); } else m.idleT = 0;
    let want = null, face = engaged ? new V(dx, 0, dz) : null, speed = def.sp;
    const hit = (n, from) => C.hurtPlayer(n, 'boss', from || m.pos, m);
    const walkTo = () => { m.pathT -= dt; if (m.pathT <= 0) { m.pathT = .7; m.path = findPath(W, [Math.floor(m.pos.x), Math.floor(m.pos.y + .01), Math.floor(m.pos.z)], [Math.floor(pp.x), Math.floor(pp.y + .01), Math.floor(pp.z)], 3, 200); }
      let tx = pp.x, tz = pp.z; if (m.path && m.path.length && dist > 2.5) { const wp = m.path[0]; tx = wp[0] + .5; tz = wp[2] + .5; if (Math.hypot(tx - m.pos.x, tz - m.pos.z) < .5) m.path.shift(); if (wp[1] > m.pos.y + .5 && m.onGround) m.v.y = 8.5; }
      want = new V(tx - m.pos.x, 0, tz - m.pos.z); };
    if (def.boss === 'fguard') {
      if (m.wind > 0) { if (m.wind <= dt * 1.01) { C.sfx('boom'); C.shake(.55); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28; puff(m.pos.x + Math.cos(a) * 2.5, m.pos.y + .2, m.pos.z + Math.sin(a) * 2.5, '#c49ae0', 2, 2); } if (d3 < 4.2 && Math.abs(dy) < 2.5) hit(7); } }
      else if (engaged) {
        if (dist < 3.2 && m.atkCD <= 0) { m.wind = .85; m.atkCD = 2.4; C.sfx('hiss'); }
        else if (m.skill <= 0 && d3 < 18) { m.skill = m.hp < def.hp / 2 ? 5 : 7.5; m.atk = .6;
          for (let k = -1; k <= 1; k++) { const dir = new V(dx, 0, dz).normalize().applyAxisAngle(new V(0, 1, 0), k * .35).multiplyScalar(5); shoot('spore', m.pos.clone().add(new V(0, 3, 0)), dir, 'mob', 0); } C.sfx('spore');
          if (m.hp < def.hp / 2 && list.filter(o => o.minionOf === m.id).length < 4) for (let k = 0; k < 2; k++) { const a = Math.random() * 6.28, o = spawn('infected', m.pos.x + Math.cos(a) * 2.5, m.pos.y + .5, m.pos.z + Math.sin(a) * 2.5); o.minionOf = m.id; o.aggro = 20; puff(o.pos.x, o.pos.y + .5, o.pos.z, '#8a5bb0', 10); } }
        else walkTo();
      }
    } else if (def.boss === 'fgiant') {
      if (m.stun > 0) { if (Math.random() < dt * 6) puff(m.pos.x, m.pos.y + 4.2, m.pos.z, '#ffe27a', 1, 1); face = null; }
      else if (m.charge > 0) { want = m.cdir.clone(); speed = 9; face = m.cdir.clone(); if (!m.chit && d3 < 2.2) { m.chit = true; hit(9); } }
      else if (m.wind > 0) { face = new V(dx, 0, dz); if (m.wind <= dt * 1.01) { m.charge = 1.2; m.cdir = new V(dx, 0, dz).normalize(); m.chit = false; C.sfx('boom'); } }
      else if (engaged) {
        if (dist < 3.2 && m.atkCD <= 0 && Math.abs(dy) < 2.5) { m.atkCD = 1.8; m.atk = .5; hit(6); C.shake(.35); C.sfx('boom'); }
        else if (dist > 5 && dist < 16 && m.skill <= 0) { m.skill = 5.5; m.wind = .75; C.sfx('hiss'); }
        else if (m.throwCD <= 0 && dist > 4 && dist < 20) { m.throwCD = 3.4; m.throwT = .4; const from = m.pos.clone().add(new V(0, 3.6, 0)), to = new V(pp.x, pp.y + 1, pp.z), d = to.clone().sub(from), L = d.length(); d.normalize().multiplyScalar(15); d.y += L * .55; shoot('rock', from, d, 'mob', 5); shots[shots.length - 1].boss = m; C.sfx('shoot'); }
        else walkTo();
      }
    } else if (def.boss === 'veel') {
      if (!m.home) m.home = m.pos.clone();
      const pIn = isLiquid(W.get(Math.floor(pp.x), Math.floor(pp.y + .9), Math.floor(pp.z)));
      let tgt;
      if (m.wind > 0) { tgt = m.pos.clone(); if (m.wind <= dt * 1.01) { C.sfx('boom'); for (let i = 0; i < 20; i++) { const a = i / 20 * 6.28; puff(m.pos.x + Math.cos(a) * 3, m.pos.y + 1, m.pos.z + Math.sin(a) * 3, '#ff8a3a', 2, 3); } if (d3 < 6.5) hit(5); } }
      else if (engaged && pIn && m.home.distanceTo(pp) < 22) {
        tgt = new V(pp.x, pp.y + .6, pp.z);
        if (d3 < 6 && m.atkCD <= 0) { m.atkCD = 2; m.lunge = .55; m.chit = false; m.v.copy(tgt.clone().sub(m.pos).normalize().multiplyScalar(13)); C.sfx('hiss'); }
        if (m.lunge > 0 && !m.chit && d3 < 2.3) { m.chit = true; hit(7); }
        if (m.skill <= 0 && d3 < 7) { m.skill = 7; m.wind = 1; }
      } else if (engaged) { // 물 밖이면 맴돌며 뜨거운 물방울
        const a = m.t * .6; tgt = m.home.clone().add(new V(Math.cos(a) * 5, 1 + Math.sin(m.t) * .5, Math.sin(a) * 5));
        if (m.throwCD <= 0 && d3 < 20) { m.throwCD = 3; shoot('heat', m.pos.clone().add(new V(0, .8, 0)), new V(pp.x, pp.y + 1.4, pp.z).sub(m.pos).normalize().multiplyScalar(6), 'mob', 4); shots[shots.length - 1].boss = m; C.sfx('spore'); }
      } else { const a = m.t * .4; tgt = m.home.clone().add(new V(Math.cos(a) * 4, Math.sin(m.t * .7), Math.sin(a) * 4)); }
      if (inWater) { if (m.lunge <= 0) { const d = tgt.clone().sub(m.pos); const L = d.length(); if (L > .2) m.v.lerp(d.multiplyScalar(speed / L), Math.min(1, dt * 2.5)); } face = m.v.clone(); m.pitch = Math.atan2(-m.v.y, Math.hypot(m.v.x, m.v.z)) * .6; }
      else { m.v.y -= 20 * dt; }
      m.moving = true;
    }
    else if (def.boss === 'rtgolem') {
      if (m.wind > 0) { face = new V(dx, 0, dz);
        if (m.wind <= dt * 1.01) {
          if (m.move2 === 'slam') { C.sfx('boom'); C.shake(.7); for (let i = 0; i < 20; i++) { const a = i / 20 * 6.28; puff(m.pos.x + Math.cos(a) * 3.5, m.pos.y + .2, m.pos.z + Math.sin(a) * 3.5, '#ff4a6a', 2, 3); } if (d3 < 4.8 && Math.abs(dy) < 3) hit(8); }
          else { m.lunge = .5; C.sfx('hiss'); const f = new V(Math.sin(m.yaw), 0, Math.cos(m.yaw)); for (let k = 1; k <= 7; k++) puff(m.pos.x + f.x * k, m.pos.y + 2.4, m.pos.z + f.z * k, k % 2 ? '#c87aff' : '#7af2c8', 3, 1.5);
            const to = new V(dx, 0, dz); if (dist < 7.5 && Math.abs(dy) < 3 && to.normalize().dot(f) > .6) hit(7); }
        } }
      else if (engaged) {
        if (dist < 3.6 && m.atkCD <= 0) { m.wind = .9; m.move2 = 'slam'; m.atkCD = 2.6; C.sfx('hiss'); }
        else if (dist >= 3.6 && dist < 7 && m.skill <= 0) { m.skill = m.hp < def.hp / 2 ? 3.5 : 5; m.wind = .7; m.move2 = 'whip'; }
        else if (m.throwCD <= 0 && m.hp < def.hp / 2 && list.filter(o => o.minionOf === m.id && !o.dead).length < 4) { m.throwCD = 9; m.atk = .6; for (let k = 0; k < 2; k++) { const a = Math.random() * 6.28, o = spawn('phage', m.pos.x + Math.cos(a) * 3, m.pos.y + .5, m.pos.z + Math.sin(a) * 3); o.minionOf = m.id; o.aggro = 20; puff(o.pos.x, o.pos.y + .5, o.pos.z, '#7ad8f2', 10); } C.sfx('spore'); }
        else walkTo();
      }
    }
    else if (def.boss === 'capsid') {
      const A = C.abyss || {y: 64, cores: []}, home = new V(0, A.y, 0); m.shield = A.cores.length; if (!P.dead && C.survival) m.engagedT = 10;
      const ph3 = m.hp < def.hp * .3; if (ph3 && !m.bare) { m.bare = true; C.sfx('boom'); C.shake(.7); puff(m.pos.x, m.pos.y + 4.4, m.pos.z, '#c8a0ff', 30, 6); C.toast && C.toast('캡시드 껍질이 깨졌어요! 여왕이 빠르게 돌진해요'); }
      if (m.shield && m.hp < def.hp) m.hp = Math.min(def.hp, m.hp + dt * .4 * m.shield);
      m.label = def.name + (m.shield ? ` · 보호막 ${m.shield}` : ph3 ? ' · 껍질 벗겨짐' : '');
      m.st = m.st || 'orbit'; m.stT = (m.stT ?? 10) - dt; m.ang = (m.ang || 0) + dt * (ph3 ? .55 : .35); m.landed = false;
      let tgt, sp = ph3 ? 11 : 7;
      if (m.st === 'orbit') {
        tgt = home.clone().add(new V(Math.cos(m.ang) * 32, 22 + Math.sin(m.t * .8) * 3, Math.sin(m.ang) * 32));
        if (engaged && m.throwCD <= 0 && d3 < 70) { m.throwCD = ph3 ? 1.6 : 2.6; shoot('virus', m.pos.clone().add(new V(0, 4, 0)), new V(pp.x, pp.y + 1, pp.z).sub(m.pos).normalize().multiplyScalar(9), 'mob', 5); shots[shots.length - 1].boss = m; C.sfx('spore'); }
        if (engaged && m.skill <= 0 && m.shield && list.filter(o => o.minionOf === m.id && !o.dead).length < 6) { m.skill = 9; for (const q of A.cores.slice(0, 2)) { const o = spawn('virion', q.x + .5, q.y + 1.5, q.z + .5); o.minionOf = m.id; o.aggro = 20; puff(o.pos.x, o.pos.y, o.pos.z, '#ff8ad0', 8); } }
        if (m.stT <= 0 && engaged) { if (ph3 && Math.random() < .7) { m.st = 'charge'; m.stT = 1.5; m.cdir = new V(pp.x, pp.y + 1, pp.z).sub(m.pos).normalize(); m.chit = false; C.sfx('hiss'); } else { m.st = 'dive'; m.stT = 9; } }
      } else if (m.st === 'dive') {
        tgt = home.clone().add(new V(0, 1.1, 0)); sp = 12;
        if (m.pos.distanceTo(tgt) < 1.6) { m.st = 'land'; m.stT = 7; m.atkCD = 1.2; C.sfx('boom'); C.shake(.5); C.toast && C.toast('여왕이 내려앉았어요! 꼬리 섬유를 공격하세요'); }
        if (m.stT <= 0) { m.st = 'orbit'; m.stT = 12; }
      } else if (m.st === 'land') {
        tgt = home.clone().add(new V(0, 1.1, 0)); m.landed = true; sp = 3;
        if (m.atkCD <= 0) { m.atkCD = 2.3; const R = 7; for (let i = 0; i < 28; i++) { const a = i / 28 * 6.28; puff(m.pos.x + Math.cos(a) * R, A.y + 1.2, m.pos.z + Math.sin(a) * R, '#ff4aa0', 2, 2); }
          if (dist < R && Math.abs(pp.y - A.y - 1) < 2.5 && P.onGround) hit(6);
          for (let k = 0; k < 4; k++) shoot('virus', new V(pp.x + (Math.random() - .5) * 9, pp.y + 14, pp.z + (Math.random() - .5) * 9), new V(0, -7, 0), 'mob', 4); C.sfx('hiss'); }
        if (m.stT <= 0) { m.st = 'orbit'; m.stT = 11 + Math.random() * 5; }
      } else {
        tgt = m.pos.clone().addScaledVector(m.cdir, 10); sp = 18;
        if (!m.chit && d3 < 3.8) { m.chit = true; hit(8); }
        if (m.stT <= 0) { m.st = 'orbit'; m.stT = 3 + Math.random() * 2; }
      }
      const dv = tgt.clone().sub(m.pos), L = dv.length(); if (L > .05) m.v.lerp(dv.multiplyScalar(Math.min(sp, L * 2.5) / L), Math.min(1, dt * (m.st === 'charge' ? 6 : 2.5)));
      m.pos.addScaledVector(m.v, dt); m.moving = true; m.onGround = m.landed;
      const fa = m.st === 'charge' || m.st === 'dive' ? m.v.clone() : new V(dx, 0, dz); fa.y = 0;
      if (fa.lengthSq() > 1e-4) { const a = Math.atan2(fa.x, fa.z); let d = a - m.yaw; while (d > Math.PI) d -= 6.283; while (d < -Math.PI) d += 6.283; m.yaw += d * Math.min(1, dt * 3); }
      return;
    }
    if (def.move === 'walk') {
      if (want && want.lengthSq() > 1e-4) want.normalize(); const tvx = want ? want.x * speed : 0, tvz = want ? want.z * speed : 0;
      const acc = m.charge > 0 ? 20 : m.onGround ? 8 : 2; m.v.x += (tvx - m.v.x) * Math.min(1, acc * dt); m.v.z += (tvz - m.v.z) * Math.min(1, acc * dt);
      m.moving = !!want && Math.hypot(m.v.x, m.v.z) > .3;
      m.v.y -= 28 * dt; if (m.v.y < -40) m.v.y = -40;
    }
    if (face && face.lengthSq() > 1e-4) { const a = Math.atan2(face.x, face.z); let d = a - m.yaw; while (d > Math.PI) d -= 6.283; while (d < -Math.PI) d += 6.283; m.yaw += d * Math.min(1, dt * (m.charge > 0 ? 2 : 5)); }
    const bx = moveAx(W, m, 'x', m.v.x * dt), bz = moveAx(W, m, 'z', m.v.z * dt);
    if (bx || bz) { if (m.charge > 0) { m.charge = 0; m.stun = 2.4; C.shake(.6); C.sfx('boom'); puff(m.pos.x, m.pos.y + 2, m.pos.z, '#dcd2b8', 18, 4); } else if (def.move === 'walk' && m.onGround) m.v.y = 8.5; }
    if (bx) m.v.x = 0; if (bz) m.v.z = 0;
    const vy = m.v.y; if (moveAx(W, m, 'y', m.v.y * dt)) { m.onGround = vy < 0; m.v.y = 0; } else m.onGround = false;
    if (def.move === 'swim' && inWater) m.v.multiplyScalar(Math.pow(.7, dt));
    if (W.get(Math.floor(m.pos.x), Math.floor(m.pos.y + .2), Math.floor(m.pos.z)) === 11) hurt(m, 2, null, C);
    if (m.pos.y < -10) { remove(m); return 'gone'; }
  }
  function boss(p) { let b = null, bd = 1e9; for (const m of list) if (m.def.kind === 'boss' && !m.dead && m.engagedT > 0) { const d = m.pos.distanceTo(p); if (d < bd) { b = m; bd = d; } } return b; }

  function trySpawn(C) {
    const W = C.world, P = C.P.pos;
    const hostiles = list.filter(m => m.def.kind === 'hostile').length, passives = list.filter(m => m.def.kind === 'passive').length;
    // 적대
    if (C.diff > 0 && hostiles < DIFF[C.diff].cap) {
      const a = Math.random() * 6.28, r = 22 + Math.random() * 20, x = Math.floor(P.x + Math.cos(a) * r), z = Math.floor(P.z + Math.sin(a) * r);
      if (W.chunk(x, z)) {
        const top = W.surface(x, z) + 1, cands = [];
        for (let y = Math.min(top, 120); y > 3 && cands.length < 30; y--) if (standable(W, x, y, z, 2)) cands.push(y);
        if (cands.length) {
          const y = cands[Math.floor(Math.random() * cands.length)], L = lightAt(C, x + .5, y + .5, z + .5);
          if (C.dim === 2) { if (Math.hypot(x - P.x, y - P.y, z - P.z) > 20 && Math.random() < .35) spawn('virion', x + .5, y + 1, z + .5); }
          else if (C.dim === 1) { if (Math.hypot(x - P.x, y - P.y, z - P.z) > 20 && !isLiquid(W.get(x, y, z))) { const pool = BLOOD_W; let t = Math.random() * pool.reduce((s, p) => s + p[1], 0), type; for (const [n, w] of pool) { t -= w; if (t <= 0) { type = n; break; } } const k = type === 'leuko' ? 1 + Math.floor(Math.random() * 3) : 1; for (let i = 0; i < k; i++) spawn(type, x + .5 + (i ? Math.random() * 2 - 1 : 0), y + (type === 'pyro' ? 1.5 : 0), z + .5 + (i ? Math.random() * 2 - 1 : 0)); } }
          else if (L.v < .32 && Math.hypot(x - P.x, y - P.y, z - P.z) > 20) {
            const water = isLiquid(W.get(x, y, z));
            let type;
            if (water) type = W.get(x, y, z) === 10 ? 'tapeworm' : null;
            else { const pool = y < 36 ? [...HOSTILE_W, ['wraith', 14]] : HOSTILE_W; let t = Math.random() * pool.reduce((s, p) => s + p[1], 0); for (const [n, w] of pool) { t -= w; if (t <= 0) { type = n; break; } } }
            if (type) { const k = type === 'tapeworm' || type === 'wraith' ? 1 : 1 + Math.floor(Math.random() * 2); for (let i = 0; i < k; i++) spawn(type, x + .5 + (i ? Math.random() - .5 : 0), y + (MOBS[type].move === 'float' ? .5 : 0), z + .5 + (i ? Math.random() - .5 : 0)); }
          }
        }
      }
    }
    // 우호 (낮·밤 상관없이 잔디 위, 수가 적을 때)
    if (C.dim) return;
    passT -= .5;
    if (passT <= 0 && passives < 12) {
      passT = 3;
      const a = Math.random() * 6.28, r = 24 + Math.random() * 24, x = Math.floor(P.x + Math.cos(a) * r), z = Math.floor(P.z + Math.sin(a) * r);
      if (!W.chunk(x, z)) return;
      const bi = W.biomeAt(x, z), s = W.surface(x, z);
      if (bi === 4) { // 바다: 해파리
        if (W.get(x, SEA, z) === 10 && s < SEA - 4) for (let i = 0; i < 2 + Math.floor(Math.random() * 2); i++) spawn('jelly', x + .5 + Math.random(), SEA - 3 - Math.random() * 2, z + .5 + Math.random());
        return;
      }
      const pool = PASSIVE_BIOME[bi]; if (!pool || !standable(W, x, s + 1, z, 2)) return;
      const type = pool[Math.floor(Math.random() * pool.length)];
      for (let i = 0; i < 2 + Math.floor(Math.random() * 2); i++) { const ox = x + Math.floor(Math.random() * 3) - 1, oz = z + Math.floor(Math.random() * 3) - 1, os = W.surface(ox, oz); if (standable(W, ox, os + 1, oz, 2)) spawn(type, ox + .5, os + 1, oz + .5); }
    }
  }

  // 온라인: 다른 사람이 움직이는 생물을 따라 그리기만 함
  function replica(m, dt, C) {
    const k = Math.min(1, dt * 9); m.g.visible = !!C.world.chunk(Math.floor(m.pos.x), Math.floor(m.pos.z)); m.t += dt; m.invuln = Math.max(0, m.invuln - dt); m.hurtT = Math.max(0, m.hurtT - dt);
    if (m.dead) { m.dead -= dt; m.g.rotation.z = Math.min(1.57, (.6 - m.dead) * 4); if (m.dead <= 0) { die(m, C); return; } tint(m); return; }
    if (Math.hypot(m.nx - m.pos.x, m.ny - m.pos.y, m.nz - m.pos.z) > 8) m.pos.set(m.nx, m.ny, m.nz); else { m.pos.x += (m.nx - m.pos.x) * k; m.pos.y += (m.ny - m.pos.y) * k; m.pos.z += (m.nz - m.pos.z) * k; }
    m.yaw += Math.atan2(Math.sin(m.nyaw - m.yaw), Math.cos(m.nyaw - m.yaw)) * k; for (const q of ['atk', 'wind', 'charge', 'lunge', 'throwT', 'fuse', 'engagedT']) if (m[q] > 0) m[q] = Math.max(0, m[q] - dt);
    m.lightT -= dt; if (m.lightT <= 0) { m.lightT = .3; const L = lightAt(C, m.pos.x, m.pos.y + m.def.h * .6, m.pos.z); m.light = L.sky; m.bright = Math.max(.1, L.v); }
    m.g.position.copy(m.pos); m.g.rotation.set(m.pitch || 0, m.yaw, 0, 'YXZ'); m.model.anim(m.t, m); tint(m);
    if (m.love > 0 && Math.random() < dt * 3) puff(m.pos.x, m.pos.y + m.def.h + .2, m.pos.z, '#ff6a9a', 1, .6);
  }

  function update(dt, C) {
    const P = C.P.pos;
    spawnT -= dt; if (spawnT <= 0) { spawnT = .5; trySpawn(C); }
    if (C.diff === 0) for (const m of [...list]) if (m.def.kind === 'hostile') { puff(m.pos.x, m.pos.y + .5, m.pos.z, '#ffffff', 6); remove(m); }
    const C0 = C; for (const m of [...list]) {
      if (m.rep) { replica(m, dt, C0); continue; }
      const C = C0.targetFor ? C0.targetFor(m.pos) : C0, d = C0.nearest ? C0.nearest(m.pos) : Math.hypot(m.pos.x - P.x, m.pos.z - P.z);
      if (m.def.kind === 'hostile' && !m.nest && !m.minionOf && (d > 72 || (d > 36 && Math.random() < dt * .03))) { remove(m); continue; }
      if (((m.def.kind === 'boss' && !m.def.keep) || m.nest) && d > 64) { remove(m); continue; }
      if (d > 110 && !m.def.keep) { remove(m); continue; }
      const loaded = C0.world.chunk(Math.floor(m.pos.x), Math.floor(m.pos.z)); m.g.visible = !!loaded; if (!loaded) continue;
      m.t += dt; m.invuln = Math.max(0, m.invuln - dt); m.hurtT = Math.max(0, m.hurtT - dt);
      if (m.age < 0) { m.age += dt; m.g.scale.setScalar(m.age < 0 ? .55 : 1); }
      m.lightT -= dt; if (m.lightT <= 0) { m.lightT = .3; const L = lightAt(C, m.pos.x, m.pos.y + m.def.h * .6, m.pos.z); m.light = L.sky; m.bright = Math.max(.1, L.v); }
      if (m.dead) { m.dead -= dt; m.g.rotation.z = Math.min(1.57, (0.6 - m.dead) * 4); if (m.dead <= 0) die(m, m.killer && C0.ctxOf ? C0.ctxOf(m.killer) || C0 : C0); else { m.g.position.copy(m.pos); tint(m); } continue; }
      if ((m.def.kind === 'boss' ? bossThink(m, dt, C) : think(m, dt, C)) === 'gone') continue;
      m.g.position.copy(m.pos); m.g.rotation.set(m.pitch || 0, m.yaw, 0, 'YXZ');
      m.model.anim(m.t, m); tint(m);
      if (m.love > 0 && Math.random() < dt * 3) puff(m.pos.x, m.pos.y + m.def.h + .2, m.pos.z, '#ff6a9a', 1, .6);
      if (m.def.kind === 'hostile' && Math.random() < dt * .08) C.sfx('mobIdle', m);
    }
    updateShots(dt, C);
    for (let i = puffs.length - 1; i >= 0; i--) { const p = puffs[i]; p.t -= dt; p.v.y -= 4 * dt; p.m.position.addScaledVector(p.v, dt); p.m.material.opacity = Math.max(0, p.t * 1.6); if (p.t <= 0) { scene.remove(p.m); p.m.material.dispose(); puffs.splice(i, 1); } }
  }
  function tint(m) {
    const b = m.bright ?? 1, h = m.hurtT > 0, w = m.fuse > 0 && Math.floor(m.fuse * 8) % 2 === 0;
    for (const mt of m.mats) { const c = mt._base; if (w) mt.color.setRGB(2, 2, 2); else if (h) mt.color.setRGB(Math.min(1.4, b * 1.6 + .3) * (c ? Math.max(.5, c.r) : 1), b * .35 * (c ? c.g : 1), b * .35 * (c ? c.b : 1)); else { const k = Math.min(1, b * 1.05 + .02); if (c) mt.color.copy(c).multiplyScalar(k); else mt.color.setScalar(k); } }
  }

  // 광선으로 생물 고르기
  function pick(origin, dir, maxD) {
    let best = null, bd = maxD;
    for (const m of list) {
      if (m.dead || !m.g.visible) continue; const hw = m.def.w * m.scale / 2 + .08, h = m.def.h * m.scale;
      const mn = [m.pos.x - hw, m.pos.y, m.pos.z - hw], mx = [m.pos.x + hw, m.pos.y + h, m.pos.z + hw]; let t0 = 0, t1 = bd;
      const o = [origin.x, origin.y, origin.z], d = [dir.x, dir.y, dir.z]; let ok = true;
      for (let a = 0; a < 3; a++) { if (Math.abs(d[a]) < 1e-6) { if (o[a] < mn[a] || o[a] > mx[a]) { ok = false; break; } continue; } let ta = (mn[a] - o[a]) / d[a], tb = (mx[a] - o[a]) / d[a]; if (ta > tb) [ta, tb] = [tb, ta]; t0 = Math.max(t0, ta); t1 = Math.min(t1, tb); if (t0 > t1) { ok = false; break; } }
      if (ok && t0 < bd) { bd = t0; best = m; }
    }
    return best ? {m: best, d: bd} : null;
  }
  function save() { return list.filter(m => m.def.kind === 'passive' && !m.dead).slice(0, 60).map(m => [m.type, +m.pos.x.toFixed(2), +m.pos.y.toFixed(2), +m.pos.z.toFixed(2), m.hp, Math.round(m.age)]); }
  function load(arr) { clear(); for (const [t, x, y, z, hp, age] of arr || []) if (MOBS[t]) spawn(t, x, y, z, {hp, age}); }
  function clear() { for (const m of [...list]) remove(m); for (const s of shots) scene.remove(s.mesh); shots.length = 0; }
  Object.assign(api, {list, spawn, update, hurt, pick, shoot, save, load, clear, puff, remove, boss, MOBS, bright: (C, x, y, z) => Math.min(1, Math.max(.12, lightAt(C, x, y, z).v))}); return api;
}
