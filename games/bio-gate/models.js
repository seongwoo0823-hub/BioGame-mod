// 바이오 게이트: 카툰 소품 모델. 도형을 색과 함께 한 덩어리로 합치고, 잉크 외곽선을 두른다
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const PI = Math.PI, V = (x, y, z) => new T.Vector3(x, y, z);
export const hex = h => { if (h.length === 4) h = '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3]; const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
export const G0 = { uTime: { value: 0 }, uCam: { value: V(0, 0, 0) }, uFog: { value: V(0, 0, 0) }, uAmb: { value: V(1, 1, 1) }, uPx: { value: 700 } };

// ───────── 도형
export const box = (w, h, d) => new T.BoxGeometry(w, h, d);
export const cyl = (a, b, h, n = 20, open = false) => new T.CylinderGeometry(a, b, h, n, 1, open);
export const sph = (r, n = 18, a = 0, b = PI) => new T.SphereGeometry(r, n, Math.max(6, n * .6 | 0), 0, PI * 2, a, b);
export const tor = (r, t, n = 26, m = 8) => new T.TorusGeometry(r, t, m, n);
export const cap = (r, l, n = 14) => new T.CapsuleGeometry(r, l, 6, n);
export const cone = (r, h, n = 18) => new T.ConeGeometry(r, h, n);
export const lathe = (pts, n = 24) => new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), n);
export const tube = (pts, r, n = 40, m = 8, closed = false) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => V(...p)), closed), n, r, m, closed);
// 모서리가 둥근 상자
export function rbox(w, h, d, r, m = 3) {
  const N = 2 * m + 1, g = new T.BoxGeometry(2, 2, 2, N, N, N), P = g.attributes.position, Q = g.attributes.normal, H = [w / 2 - r, h / 2 - r, d / 2 - r];
  for (let i = 0; i < P.count; i++) { const c = [P.getX(i), P.getY(i), P.getZ(i)], o = [], b = []; for (let k = 0; k < 3; k++) { const j = Math.round((c[k] + 1) / 2 * N), lo = j <= m, u = lo ? -1 + j / m : (j - m - 1) / m; b[k] = lo ? -H[k] : H[k]; o[k] = Math.tan(u * PI / 4); } const L = Math.hypot(...o) || 1; P.setXYZ(i, b[0] + o[0] / L * r, b[1] + o[1] / L * r, b[2] + o[2] / L * r); Q.setXYZ(i, o[0] / L, o[1] / L, o[2] / L); }
  return g;
}
export class Kit {
  constructor() { this.L = []; }
  // o: p 위치, r 회전, s 크기, e 스스로 빛나는 정도(0~1), f 색 섞기 (위쪽 색)
  add(g, color, o = {}) {
    g = g.index ? g : g.toNonIndexed(); const m = new T.Matrix4().compose(V(...(o.p || [0, 0, 0])), new T.Quaternion().setFromEuler(new T.Euler(...(o.r || [0, 0, 0]))), typeof o.s === 'number' ? V(o.s, o.s, o.s) : V(...(o.s || [1, 1, 1])));
    const c = hex(color), f = o.f && hex(o.f); let lo = 1e9, hi = -1e9; const P = g.attributes.position; if (f) for (let i = 0; i < P.count; i++) { lo = Math.min(lo, P.getY(i)); hi = Math.max(hi, P.getY(i)); }
    const C = new Float32Array(P.count * 4); for (let i = 0; i < P.count; i++) { const k = f ? (P.getY(i) - lo) / (hi - lo || 1) : 0; for (let j = 0; j < 3; j++) C[i * 4 + j] = f ? c[j] + (f[j] - c[j]) * k : c[j]; C[i * 4 + 3] = o.e || 0; }
    g.applyMatrix4(m); if (o.m) g.applyMatrix4(o.m); for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k); g.setAttribute('color', new T.BufferAttribute(C, 4)); if (!g.index) { g.setIndex([...Array(P.count).keys()]); } this.L.push(g); return this;
  }
  geo() {
    const g = mergeGeometries(this.L, false), P = g.attributes.position, N = g.attributes.normal, S = new Float32Array(P.count * 3), M = new Map(); // 외곽선용으로 매끈하게 평균낸 법선
    const key = i => `${P.getX(i).toFixed(3)},${P.getY(i).toFixed(3)},${P.getZ(i).toFixed(3)}`; for (let i = 0; i < P.count; i++) { const k = key(i); let v = M.get(k); if (!v) M.set(k, v = [0, 0, 0]); v[0] += N.getX(i); v[1] += N.getY(i); v[2] += N.getZ(i); } for (let i = 0; i < P.count; i++) { const v = M.get(key(i)), l = Math.hypot(...v) || 1; S.set([v[0] / l, v[1] / l, v[2] / l], i * 3); } g.setAttribute('sn', new T.BufferAttribute(S, 3)); return g;
  }
}
// ───────── 재질
const VS = `attribute vec4 color;varying vec3 vN,vW;varying vec4 vC;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);vC=color;gl_Position=projectionMatrix*viewMatrix*w;}`;
const FS = `precision highp float;uniform vec3 uCam,uFog,uAmb,uL,uTint;uniform float uGlow,uFlash,uTime;varying vec3 vN,vW;varying vec4 vC;
void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 v=normalize(uCam-vW);float d=dot(n,normalize(vec3(.38,.86,.3)))*.5+.5;
float r=.60+.24*smoothstep(.40,.44,d)+.22*smoothstep(.70,.74,d);vec3 c=vC.rgb*uTint;vec3 h=normalize(v+normalize(vec3(.38,.86,.3)));float s=smoothstep(.965,.975,dot(n,h));float rim=smoothstep(.70,.78,1.-max(dot(n,v),0.))*.16;
vec3 lit=c*r*uL*mix(vec3(1.),uAmb,.5)+s*.22+rim*uAmb;lit=mix(lit,c*(1.05+.25*uGlow),clamp(vC.a*(.35+.65*uGlow),0.,1.));lit+=uFlash;
float f=smoothstep(18.,70.,distance(uCam,vW))*.55;gl_FragColor=vec4(mix(lit,uFog,f),1.);}`;
export const toon = (o = {}) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { ...G0, uL: { value: V(1, 1, 1) }, uTint: { value: V(1, 1, 1) }, uGlow: { value: 1 }, uFlash: { value: 0 } }, side: o.side || T.FrontSide });
const INK = new T.ShaderMaterial({ side: T.BackSide, uniforms: { ...G0, uInk: { value: V(.1, .06, .16) } }, vertexShader: `attribute vec3 sn;uniform vec3 uCam;uniform float uPx;void main(){vec4 w=modelMatrix*vec4(position,1.);vec3 n=normalize(mat3(modelMatrix)*sn);float d=distance(uCam,w.xyz);w.xyz+=n*(min(.008,d*.004)+d*1.7/uPx);gl_Position=projectionMatrix*viewMatrix*w;}`, fragmentShader: `precision highp float;uniform vec3 uInk;void main(){gl_FragColor=vec4(uInk,1.);}` });
export const inkMat = INK;
const cache = new Map();
// 이름으로 도형을 한 번만 만들고, 재질은 물체마다 따로
export function make(name, fn, o = {}) { let g = cache.get(name); if (!g) { const k = new Kit(); fn(k); g = k.geo(); cache.set(name, g); } const m = new T.Mesh(g, toon(o)); m.name = name; if (o.ink !== false) { const i = new T.Mesh(g, INK); i.name = 'ink'; m.add(i); } return m; }

// ───────── 소품
export const P = {
  cube: k => { k.add(rbox(.88, .88, .88, .13), '#f3efff'); for (const [x, y, z, r] of [[.42, 0, 0, [0, PI / 2, 0]], [-.42, 0, 0, [0, -PI / 2, 0]], [0, .42, 0, [-PI / 2, 0, 0]], [0, -.42, 0, [PI / 2, 0, 0]], [0, 0, .42, [0, 0, 0]], [0, 0, -.42, [0, PI, 0]]]) { k.add(tor(.23, .045, 24, 8), '#8d7be0', { p: [x * 1.02, y * 1.02, z * 1.02], r }); k.add(sph(.2, 16), '#6fd9ff', { p: [x * .93, y * .93, z * .93], e: .75, s: .98 }); } for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) k.add(sph(.11, 12), '#ff9fc4', { p: [x * .37, y * .37, z * .37] }); },
  prism: k => { k.add(rbox(.86, .86, .8, .1), '#cfeef6'); k.add(cyl(.3, .36, .14, 24), '#2c5d78', { p: [0, 0, .42], r: [PI / 2, 0, 0] }); k.add(sph(.24, 18), '#ff7b6b', { p: [0, 0, .42], s: [1, 1, .6], e: 1 }); k.add(cone(.16, .24, 3), '#ff7b6b', { p: [0, .46, .12], r: [PI / 2, 0, 0], s: [1, 1, .35], e: .7 }); k.add(box(.09, .05, .34), '#ff7b6b', { p: [0, .45, -.14], e: .7 }); for (const x of [-1, 1]) k.add(tor(.22, .04), '#5bb6d6', { p: [x * .44, 0, 0], r: [0, PI / 2, 0] }); k.add(tor(.22, .04), '#5bb6d6', { p: [0, 0, -.42] }); },
  popo: k => { k.add(rbox(.88, .88, .88, .2), '#ffd9e8', { f: '#ff9dc2' }); k.add(sph(.1, 12), '#ff7fae', { p: [.27, -.08, .4], s: [1, .7, .5] }); k.add(sph(.1, 12), '#ff7fae', { p: [-.27, -.08, .4], s: [1, .7, .5] }); k.add(tor(.075, .018, 14, 6), '#5a2743', { p: [0, -.06, .445], r: [0, 0, 0], s: [1, .8, 1] }); k.add(sph(.075, 10), '#ff9dc2', { p: [0, -.03, .435], s: [1.25, .9, .5] }); for (const x of [-1, 1]) { k.add(cap(.07, .12), '#ffb7d3', { p: [x * .22, .5, 0], r: [0, 0, -x * .3] }); k.add(sph(.09, 12), '#fff3a8', { p: [x * .28, .62, 0], e: .6 }); k.add(rbox(.1, .3, .4, .05), '#ff8fb8', { p: [x * .45, -.05, 0] }); } },
  eye: k => { k.add(sph(.085, 14), '#2b1530', { s: [1, 1.25, .45] }); k.add(sph(.03, 8), '#ffffff', { p: [.025, .045, .035], e: 1 }); },
  btn: k => { k.add(cyl(.78, .86, .1, 32), '#4b3b6e', { p: [0, .05, 0] }); k.add(tor(.72, .06, 32), '#cbbcf2', { p: [0, .1, 0], r: [PI / 2, 0, 0] }); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; k.add(sph(.07, 10), '#cbbcf2', { p: [Math.cos(a) * .8, .08, Math.sin(a) * .8] }); } },
  btnTop: k => { k.add(cyl(.58, .62, .12, 32), '#ff6f91', { p: [0, .12, 0], f: '#ff9db3' }); k.add(cyl(.34, .34, .02, 28), '#ffe3ea', { p: [0, .185, 0], e: .6 }); k.add(tor(.44, .025, 30, 6), '#ffd1dc', { p: [0, .18, 0], r: [PI / 2, 0, 0], e: .6 }); },
  ped: k => { k.add(cyl(.2, .34, .14, 20), '#5a4a86', { p: [0, .07, 0] }); k.add(cyl(.1, .15, .78, 16), '#d9cdf6', { p: [0, .5, 0] }); for (const y of [.3, .5, .7]) k.add(tor(.14, .03, 18, 6), '#a895dd', { p: [0, y, 0], r: [PI / 2, 0, 0] }); k.add(cyl(.22, .14, .1, 20), '#5a4a86', { p: [0, .92, 0] }); },
  pedTop: k => { k.add(sph(.15, 18), '#ffd24a', { p: [0, 1.0, 0], s: [1, .8, 1], e: .7 }); },
  door: k => { k.add(rbox(1.0, 3, .26, .06), '#e9e2ff', { f: '#cabdf0' }); for (let y = 0; y < 5; y++) for (const s of [-1, 1]) { k.add(sph(.13, 12), '#9d8ae0', { p: [-.42 + .02, -1.2 + y * .6, s * .12], s: [1, 1, .5] }); } for (const s of [-1, 1]) { k.add(rbox(.5, 2.2, .06, .03), '#b6a5ec', { p: [.1, 0, s * .13] }); k.add(rbox(.34, .5, .06, .03), '#7be3ff', { p: [.1, .55, s * .155], e: .8 }); } },
  frame: k => { for (const x of [-1, 1]) { k.add(rbox(.24, 3.24, .5, .08), '#6a58ab', { p: [x * 1.1, 1.55, 0] }); for (let i = 0; i < 6; i++) k.add(sph(.1, 10), '#a895ee', { p: [x * 1.1, .3 + i * .5, .22] }); for (let i = 0; i < 6; i++) k.add(sph(.1, 10), '#a895ee', { p: [x * 1.1, .3 + i * .5, -.22] }); } k.add(rbox(2.5, .26, .52, .08), '#6a58ab', { p: [0, 3.1, 0] }); },
  sign: k => { k.add(rbox(.62, .34, .08, .06), '#fff', { p: [0, 0, 0], e: 1 }); },
  las: k => { k.add(cyl(.34, .42, .2, 24), '#5b4a63', { r: [PI / 2, 0, 0], p: [0, 0, .08] }); k.add(tor(.3, .06, 24), '#d6c5da', { p: [0, 0, .18] }); k.add(sph(.22, 18), '#ff5a5a', { p: [0, 0, .16], s: [1, 1, .7], e: 1 }); for (let i = 0; i < 3; i++) { const a = i / 3 * PI * 2 + .5; k.add(cap(.05, .16), '#d6c5da', { p: [Math.cos(a) * .36, Math.sin(a) * .36, .14], r: [PI / 2 - .3, 0, 0] }); } },
  rec: k => { k.add(cyl(.5, .58, .16, 28), '#44505f', { r: [PI / 2, 0, 0], p: [0, 0, .06] }); for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2; k.add(sph(.17, 14), '#c9d6e4', { p: [Math.cos(a) * .42, Math.sin(a) * .42, .14], s: [1, 1, .55] }); } },
  recEye: k => { k.add(sph(.26, 20), '#ff9b8a', { p: [0, 0, .12], s: [1, 1, .6], e: 1 }); k.add(tor(.3, .035, 24), '#fff1ec', { p: [0, 0, .16], e: .5 }); },
  emit: k => { k.add(rbox(2.3, .3, .34, .08), '#4a5a72', { p: [0, 0, .1] }); for (let i = 0; i < 6; i++) k.add(sph(.12, 12), '#8fd8ff', { p: [-.9 + i * .36, 0, .27], e: .9 }); },
  funE: k => { k.add(tor(1.06, .13, 40, 10), '#4f6480', { p: [0, 0, .1] }); for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; k.add(cap(.09, .14), '#a9c6e6', { p: [Math.cos(a) * 1.06, Math.sin(a) * 1.06, .2], r: [PI / 2, 0, 0] }); } k.add(cyl(.95, .95, .04, 36), '#24354d', { p: [0, 0, .04], r: [PI / 2, 0, 0] }); for (let i = 0; i < 3; i++) k.add(cap(.1, .5), '#7fd0ff', { p: [Math.cos(i * 2.09) * .4, Math.sin(i * 2.09) * .4, .1], r: [0, 0, i * 2.09 + PI / 2], e: .7 }); },
  pad: k => { k.add(cyl(.78, .9, .1, 30), '#39506b', { p: [0, .05, 0] }); for (let i = 0; i < 3; i++) k.add(tor(.5 - i * .02, .05, 26), '#8fb2d4', { p: [0, .1 + i * .035, 0], r: [PI / 2, 0, 0] }); },
  padTop: k => { k.add(cyl(.66, .7, .09, 30), '#ffd257', { p: [0, .2, 0], f: '#ffe48e' }); for (const i of [0, 1]) { for (const s of [-1, 1]) k.add(rbox(.34, .03, .1, .015), '#e0672f', { p: [s * .11, .25, -.12 + i * .28], r: [0, s * .75, 0], e: .3 }); } },
  gel: k => { k.add(cyl(.42, .55, .34, 24), '#53606b', { p: [0, .02, 0] }); k.add(tor(.42, .08, 24), '#c4d0d8', { p: [0, -.16, 0], r: [PI / 2, 0, 0] }); k.add(cyl(.2, .2, .3, 18), '#a7b5bf', { p: [0, -.2, 0] }); },
  tur: k => { k.add(sph(.3, 24), '#fff6f0', { p: [0, .08, 0], s: [1, 1.45, .92], f: '#ffffff' }); k.add(cyl(.2, .2, .05, 24), '#5a3040', { p: [0, .25, .255], r: [PI / 2 - .12, 0, 0] }); for (const x of [-1, 1]) { k.add(rbox(.1, .5, .3, .05), '#ffd9d2', { p: [x * .31, .06, 0] }); k.add(cyl(.03, .03, .2, 8), '#5a3040', { p: [x * .31, .12, .2], r: [PI / 2, 0, 0] }); k.add(cap(.035, .36), '#b98b8b', { p: [x * .16, -.45, .14], r: [-.35, 0, x * .25] }); } k.add(cap(.035, .38), '#b98b8b', { p: [0, -.45, -.18], r: [.45, 0, 0] }); k.add(cone(.09, .18, 10), '#ff8f8f', { p: [.0, .56, 0] }); },
  turEye: k => { k.add(sph(.14, 18), '#ff3b3b', { p: [0, .25, .27], s: [1, 1, .45], e: 1 }); k.add(sph(.04, 8), '#fff', { p: [.05, .3, .33], e: 1 }); },
  plat: k => { k.add(rbox(1, 1, 1, .08), '#dfe8ff'); },
  note: k => { k.add(box(.34, .46, .02), '#fff6d8', { e: .5 }); for (let i = 0; i < 4; i++) k.add(box(.22 - (i % 2) * .06, .025, .03), '#b0713c', { p: [-.02, .13 - i * .085, 0] }); k.add(sph(.05, 10), '#ff6f91', { p: [.11, -.17, .01], e: .6 }); },
  gunStand: k => { k.add(cyl(.34, .46, .12, 24), '#5a4a86', { p: [0, .06, 0] }); k.add(cyl(.08, .12, .7, 14), '#d9cdf6', { p: [0, .45, 0] }); k.add(tor(.22, .04, 24), '#a895dd', { p: [0, .82, 0], r: [PI / 2, 0, 0] }); },
  gun: k => { k.add(lathe([[0, -.34], [.1, -.33], [.15, -.22], [.16, -.02], [.13, .12], [.09, .17], [0, .17]], 24), '#ece4ff', { r: [PI / 2, 0, 0], s: [1, 1, .92] }); for (const q of [-1, 1]) k.add(rbox(.02, .09, .24, .01), '#6fd9ff', { p: [q * .148, .01, -.12], e: .7 }); k.add(tor(.158, .012, 26, 6), '#c9b9f7', { p: [0, 0, -.16] }); k.add(tor(.145, .022, 26, 8), '#8d7be0', { p: [0, 0, -.06] }); k.add(tor(.125, .02, 26, 8), '#8d7be0', { p: [0, 0, .1] }); for (let i = 0; i < 3; i++) { const a = i / 3 * PI * 2 + PI / 2, c = Math.cos(a), s = Math.sin(a); k.add(tube([[c * .1, s * .1, .1], [c * .17, s * .17, .2], [c * .15, s * .15, .32], [c * .07, s * .07, .4]], .026, 14, 8), '#4b3b6e'); k.add(sph(.034, 10), '#ff9fc4', { p: [c * .065, s * .065, .405] }); } k.add(cap(.05, .16), '#4b3b6e', { p: [0, -.19, -.14], r: [.35, 0, 0] }); k.add(rbox(.07, .05, .2, .02), '#ff9fc4', { p: [0, .15, -.1] }); },
  gunCore: k => { k.add(sph(.062, 16), '#ffffff', { p: [0, 0, .24], e: 1 }); k.add(rbox(.045, .02, .12, .01), '#ffffff', { p: [0, .18, -.1], e: 1 }); },
  lamp: k => { k.add(cyl(.05, .05, .34, 8), '#5a4a86', { p: [0, .12, 0] }); k.add(sph(.2, 16, 0, PI / 2), '#6a58ab', { p: [0, -.08, 0], s: [1.15, .7, 1.15] }); k.add(sph(.21, 18), '#fffbe6', { p: [0, -.13, 0], e: 1 }); },
  // 전령 RNA: 5′ 캡 모자, 염기 줄무늬 몸, 폴리A 꼬리 목도리
  mrna: k => { k.add(lathe([[0, -.8], [.16, -.8], [.22, -.68], [.24, -.4], [.2, -.05], [.14, .1], [0, .14]], 24), '#7d6bff', { f: '#b9a8ff' }); ['#ff7fae', '#ffd257', '#6fe0c0', '#6fc4ff'].forEach((c, i) => k.add(tor(.235 - i * .012 - (i === 3 ? .02 : 0), .03, 28, 8), c, { p: [0, -.62 + i * .15, 0], r: [PI / 2, 0, 0], e: .3 })); k.add(sph(.25, 24), '#efe9ff', { p: [0, .32, 0], s: [1, .95, 1] }); k.add(sph(.27, 24, 0, PI * .46), '#ff8fb8', { p: [0, .37, 0] }); k.add(tor(.255, .035, 28, 8), '#fff', { p: [0, .37, 0], r: [PI / 2, 0, 0] }); k.add(sph(.075, 12), '#fff3a8', { p: [0, .67, 0], e: .6 }); for (const x of [-1, 1]) { k.add(sph(.036, 10), '#2b1530', { p: [x * .09, .28, .225], s: [1, 1.5, .5] }); k.add(sph(.035, 8), '#ff9fc4', { p: [x * .15, .21, .2], s: [1, .6, .5] }); k.add(cap(.05, .24), '#b9a8ff', { p: [x * .26, -.2, .08], r: [-.5, 0, x * .3] }); } k.add(tor(.17, .055, 24, 8), '#ff5f7e', { p: [0, .09, 0], r: [PI / 2, 0, 0] }); k.add(tube([[.1, .08, -.14], [.18, 0, -.3], [.1, -.14, -.42], [.2, -.3, -.5]], .05, 18, 8), '#ff5f7e'); },
};
// 막별 장식 (천장에 매달림). 위가 0
export const DECO = [
  k => { const a = [], b = []; for (let i = 0; i <= 24; i++) { const t = i / 24 * 7, y = -i * .075; a.push([Math.cos(t) * .3, y, Math.sin(t) * .3]); b.push([-Math.cos(t) * .3, y, -Math.sin(t) * .3]); if (i % 2 === 0) k.add(cyl(.028, .028, .6, 6), ['#ff7fae', '#ffd257', '#6fe0c0', '#6fc4ff'][i / 2 % 4], { p: [0, y, 0], r: [0, -t, PI / 2], e: .2 }); } k.add(tube(a, .06, 60), '#a99bff'); k.add(tube(b, .06, 60), '#ff9fc4'); },
  k => { for (let i = 0; i < 4; i++) { k.add(rbox(1.5 - i * .22, .16, .8 - i * .08, .075), ['#ff9d8a', '#ffb39a', '#ffc7ae', '#ffd9c4'][i], { p: [i * .05, -.16 - i * .24, 0], r: [0, i * .1, .05] }); } for (let i = 0; i < 5; i++) k.add(sph(.09 + i % 2 * .05, 12), '#ffe9a8', { p: [Math.cos(i * 1.9) * .85, -.4 - i * .16, Math.sin(i * 1.9) * .5], e: .3 }); },
  k => { for (let i = 0; i < 6; i++) { const r = .14 + (i * 37 % 5) * .045; k.add(sph(r, 14), ['#c6d95a', '#9ebf4a', '#e3e08a'][i % 3], { p: [Math.cos(i * 2.2) * .42, -.1 - i % 3 * .2, Math.sin(i * 2.2) * .42], e: .25 }); } k.add(cap(.07, .5), '#c6d95a', { p: [.1, -.5, 0], e: .3 }); k.add(sph(.1, 12), '#e9f57a', { p: [.1, -.86, 0], s: [1, 1.3, 1], e: .7 }); },
  k => { k.add(cyl(.42, .42, .22, 24), '#e07b3a', { p: [0, -.12, 0] }); for (let i = 0; i < 10; i++) k.add(cap(.06, .16), '#ffb066', { p: [Math.cos(i * .628) * .42, -.12, Math.sin(i * .628) * .42] }); k.add(cyl(.07, .1, .5, 12), '#ffd9a8', { p: [0, -.48, 0] }); for (let i = 0; i < 6; i++) k.add(sph(.21, 16), i % 2 ? '#ff8b5a' : '#ffc45a', { p: [Math.cos(i * 1.047) * .25, -.86, Math.sin(i * 1.047) * .25], s: [1, 1.25, 1] }); },
  k => { k.add(sph(.5, 20), '#58c9b0', { p: [0, -.32, 0], s: [1.15, .72, .9] }); k.add(sph(.36, 18), '#9cecd2', { p: [.05, -.78, .04], s: [1.2, .66, .95] }); k.add(tube([[-.9, -.55, .1], [-.4, -.58, .2], [.3, -.6, .15], [.95, -.72, 0]], .045, 24), '#7d6bff'); for (let i = 0; i < 5; i++) k.add(sph(.1, 12), ['#ffd257', '#ff8fb8', '#6fc4ff', '#ffd257', '#ff9d6b'][i], { p: [.3 + i * .13, -.12 + i * .08 - (i > 2 ? .1 : 0), .5], e: .3 }); },
];
