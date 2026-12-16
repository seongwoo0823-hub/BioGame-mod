// 잔상 결투 · 세포 전쟁 — 게임 엔진
// 셀 셰이딩 + 외곽선 + 스텝 애니메이션으로 3D 모델을 2D 애니메처럼 그리는 1:1 격투.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { ROSTER, SIDE, ARCH, KIND_NAME } from './roster.js';
import { STAGES, buildStage } from './stages.js';

const $ = id => document.getElementById(id);
const R = Math.PI / 180;
const asset = p => new URL('../' + p, import.meta.url).href;

/* ---------- 렌더러 · 카메라 ---------- */
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, preserveDrawingBuffer: !!window.__shot });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 300);
function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

/* ---------- 셀 셰이딩 재료 ---------- */
const grad = new THREE.DataTexture(new Uint8Array([90, 90, 90, 255, 255, 255, 255, 255]), 2, 1, THREE.RGBAFormat);
grad.minFilter = grad.magFilter = THREE.NearestFilter; grad.needsUpdate = true;
const RIM = { value: new THREE.Color(0xffe6c8) };
const toon = (color, extra = {}, rim = false) => {
  const m = new THREE.MeshToonMaterial({ color, gradientMap: grad, ...extra });
  if (rim) {
    m.onBeforeCompile = sh => {
      sh.uniforms.rimC = RIM;
      sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform vec3 rimC;\nvoid main() {').replace('#include <opaque_fragment>',
        'float rimF = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition)));\noutgoingLight += rimC * diffuseColor.rgb * step(0.7, rimF) * 0.45;\n#include <opaque_fragment>');
    };
    m.customProgramCacheKey = () => 'rimtoon';
  }
  return m;
};
const outlineMat = new THREE.ShaderMaterial({
  uniforms: { w: { value: 0.022 } },
  vertexShader: 'uniform float w; void main(){ vec3 p = position + normal * w; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
  fragmentShader: 'void main(){ gl_FragColor = vec4(0.07, 0.04, 0.11, 1.0); }',
  side: THREE.BackSide
});
const outlineSkin = w => new THREE.ShaderMaterial({
  uniforms: { w: { value: w } },
  vertexShader: `#include <common>
#include <skinning_pars_vertex>
uniform float w;
void main(){
#include <beginnormal_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <begin_vertex>
#include <skinning_vertex>
transformed += normalize(objectNormal) * w;
#include <project_vertex>
}`,
  fragmentShader: outlineMat.fragmentShader, side: THREE.BackSide
});
const outlineBasic = new THREE.MeshBasicMaterial({ color: 0x120a1c, side: THREE.BackSide });
const isOutline = m => m === outlineMat || m === outlineBasic || m?.userData.outline;
function part(geo, mat, box = false) {
  const m = new THREE.Mesh(geo, mat);
  if (box) {
    geo.computeBoundingBox(); const s = new THREE.Vector3(); geo.boundingBox.getSize(s);
    const o = new THREE.Mesh(geo, outlineBasic); o.scale.set(1 + 0.05 / Math.max(s.x, 0.01), 1 + 0.05 / Math.max(s.y, 0.01), 1 + 0.05 / Math.max(s.z, 0.01)); m.add(o);
  } else m.add(new THREE.Mesh(geo, outlineMat));
  return m;
}
function tex(draw, s = 128) { const c = document.createElement('canvas'); c.width = c.height = s; draw(c.getContext('2d'), s); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const hex = c => '#' + c.toString(16).padStart(6, '0');

/* ---------- 대체 캐릭터 (모델을 못 불러왔을 때 · 관절 뼈대) ---------- */
const GRIP = -0.35;
function buildRig(ch) {
  const c = ch.col, rei = ch.side === 0;
  const pal = { coat: c[0], coat2: c[1], shirt: 0xe9eef2, pants: 0x2a2433, skin: c[4], hair: c[2], boot: 0x2b1f24, sole: 0x120d12, acc: c[3], metal: 0xc9ccd8, iris: c[3], blade: 0xe9f2ff };
  const mats = [], cache = {};
  const M = k => { if (!cache[k]) { cache[k] = toon(pal[k], {}, true); mats.push(cache[k]); } return cache[k]; };
  const root = new THREE.Group(), turn = new THREE.Group(), body = new THREE.Group();
  root.add(turn); turn.add(body); turn.rotation.y = Math.PI / 2 - 0.55;
  const j = {};
  const G = (p, x, y, z, n) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); if (n) j[n] = g; return g; };
  const add = (p, m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); p.add(m); return m; };
  const cap = (p, r, len, mat) => add(p, part(new THREE.CapsuleGeometry(r, len, 4, 10), mat), 0, -len / 2, 0);
  const ball = (p, r, mat, x, y, z) => add(p, part(new THREE.SphereGeometry(r, 18, 14), mat), x, y, z);
  const box = (p, w, h, d, mat, x, y, z) => add(p, part(new THREE.BoxGeometry(w, h, d), mat, true), x, y, z);
  const cyl = (p, rt, rb, h, mat, x, y, z) => add(p, part(new THREE.CylinderGeometry(rt, rb, h, 14), mat), x, y, z);
  const cone = (p, r, h, mat, x, y, z, rx, ry, rz) => { const k = add(p, part(new THREE.ConeGeometry(r, h, 6), mat), x, y, z); k.rotation.set(rx, ry, rz); return k; };
  const hips = G(body, 0, 1, 0, 'hips');
  ball(hips, 0.165, M('pants'), 0, -0.01, 0).scale.set(1.05, 0.8, 0.85);
  add(hips, part(new THREE.TorusGeometry(0.16, 0.03, 6, 20), M('acc')), 0, 0.05, 0).rotation.x = Math.PI / 2;
  const spine = G(hips, 0, 0.04, 0, 'spine');
  cyl(spine, 0.15, 0.14, 0.24, M('coat2'), 0, 0.12, 0).scale.z = 0.8;
  const chest = G(spine, 0, 0.22, 0, 'chest');
  add(chest, part(new THREE.CapsuleGeometry(0.17, 0.1, 4, 14), M('coat')), 0, 0.12, -0.01).scale.set(1.18, 1, 0.78);
  box(chest, 0.14, 0.24, 0.05, M('shirt'), 0, 0.1, 0.12);
  const head = G(chest, 0, 0.3, 0, 'head');
  cyl(head, 0.055, 0.065, 0.12, M('skin'), 0, 0.04, 0);
  const HC = new THREE.Vector3(0, 0.16, 0.01);
  ball(head, 0.15, M('skin'), HC.x, HC.y, HC.z).scale.set(0.95, 1.05, 1);
  const flat = k => new THREE.MeshBasicMaterial({ color: k });
  const onFace = (m, az, el, r) => { const d = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)); m.position.copy(HC).addScaledVector(d, r); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d); head.add(m); return m; };
  for (const s of [-1, 1]) {
    onFace(new THREE.Mesh(new THREE.CircleGeometry(0.038, 14), flat(0xffffff)), s * 0.42, 0.02, 0.149).scale.set(0.9, 1.15, 1);
    onFace(new THREE.Mesh(new THREE.CircleGeometry(0.026, 14), flat(pal.iris)), s * 0.4, 0.0, 0.151).scale.set(0.8, 1.2, 1);
  }
  ball(head, 0.163, M('hair'), 0, 0.2, -0.035).scale.set(1.04, 0.9, 1.05);
  for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 2.4, up = Math.cos(a); cone(head, 0.06, 0.3, M('hair'), Math.sin(a) * 0.13, 0.23 + up * 0.05, -0.1 - up * 0.05, -1.95 + up * 0.5, 0, -a * 0.5); }
  for (const [K, s] of [['F', -1], ['B', 1]]) {
    const sh = G(chest, s * 0.25, 0.2, 0);
    const ua = G(sh, 0, 0, 0, 'ua' + K); cap(ua, 0.075, 0.28, M('coat'));
    const fa = G(ua, 0, -0.3, 0, 'fa' + K); cap(fa, 0.066, 0.24, M('coat2'));
    const hand = G(fa, 0, -0.29, 0); ball(hand, 0.075, M('boot'), 0, 0, 0);
    if (K === 'F') {
      const w = G(hand, 0, 0, 0); w.rotation.x = GRIP; j.handF = hand; j.weapon = w;
      box(w, 0.05, 0.24, 0.05, M('sole'), 0, 0.07, 0); box(w, 0.14, 0.035, 0.14, M('acc'), 0, -0.06, 0);
      add(w, part(new THREE.BoxGeometry(0.03, 1.0, 0.09), toon(pal.blade, {}, true), true), 0, -0.58, 0);
      if (ch.arch === 'fist' || ch.arch === 'claw') w.visible = false;
    }
  }
  for (const [K, s] of [['F', -1], ['B', 1]]) {
    const th = G(hips, s * 0.105, -0.04, 0, 'th' + K); cap(th, 0.097, 0.42, M('pants'));
    const sn = G(th, 0, -0.48, 0, 'sh' + K); cap(sn, 0.078, 0.4, M('pants'));
    cyl(sn, 0.095, 0.085, 0.26, M('boot'), 0, -0.33, 0);
    const ft = G(sn, 0, -0.48, 0); j['ft' + K] = ft;
    box(ft, 0.14, 0.12, 0.26, M('boot'), 0, 0.0, 0.05);
  }
  const coat = G(hips, 0, 0.04, -0.12, 'coat');
  for (const s of [-1, 1]) box(coat, 0.17, 0.7, 0.025, M('coat'), s * 0.09, -0.35, 0).rotation.z = s * 0.07;
  const tail = []; let tp = G(head, 0, 0.27, -0.15);
  for (let i = 0; i < 3; i++) { const g = G(tp, 0, i ? -0.2 : 0, 0); box(g, 0.1, 0.22, 0.06, M(rei ? 'acc' : 'hair'), 0, -0.1, 0); tail.push(g); tp = g; }
  j.tail = tail;
  const proxy = [], inWeapon = new Set(); j.weapon.traverse(o => inWeapon.add(o));
  body.traverse(o => { if (o.isMesh && o.parent && !inWeapon.has(o) && !isOutline(o.material)) proxy.push(o); });
  return { root, body, j, mats, proxy, modelMats: [] };
}

/* ---------- 포즈 (도 단위) ---------- */
const JN = ['hips', 'spine', 'chest', 'head', 'uaF', 'faF', 'uaB', 'faB', 'thF', 'shF', 'thB', 'shB'];
const P = o => { const p = {}; for (const k of JN) p[k] = (o[k] || [0, 0, 0]).map(v => v * R); p.coat = (o.coat || 15) * R; return p; };
const mix = (a, b, t) => { const p = {}; for (const k of JN) p[k] = a[k].map((v, i) => v + (b[k][i] - v) * t); p.coat = a.coat + (b.coat - a.coat) * t; return p; };
const ST = { hips: [0, -25, 0], spine: [5, 0, 0], chest: [5, 25, 0], uaF: [-45, 0, -15], faF: [-80, 0, 0], uaB: [-25, 0, 20], faB: [-95, 0, 0], thF: [-30, 0, -5], shF: [30, 0, 0], thB: [20, 0, 5], shB: [25, 0, 0] };
const STANCE = {
  blade: {},
  fist: { spine: [8, 0, 0], chest: [5, 32, 0], uaF: [-72, 0, -12], faF: [-125, 0, 0], uaB: [-58, 0, 18], faB: [-130, 0, 0], thF: [-32, 0, -6], shF: [36, 0, 0], thB: [24, 0, 6], shB: [30, 0, 0] },
  heavy: { hips: [0, -15, 0], spine: [12, 0, 0], chest: [8, 15, 0], uaF: [-40, 0, -28], faF: [-58, 0, 0], uaB: [-25, 0, 32], faB: [-65, 0, 0], thF: [-38, 0, -12], shF: [42, 0, 0], thB: [26, 0, 12], shB: [36, 0, 0] },
  claw: { spine: [24, 0, 0], chest: [10, 30, 0], head: [-18, 0, 0], uaF: [-62, 0, -30], faF: [-55, 0, 0], uaB: [-35, 0, 38], faB: [-75, 0, 0], thF: [-55, 0, -8], shF: [75, 0, 0], thB: [12, 0, 8], shB: [70, 0, 0] },
  spear: { hips: [0, -35, 0], chest: [5, 30, 0], uaF: [-50, 0, -10], faF: [-45, 0, 0], uaB: [-68, 0, 22], faB: [-62, 0, 0], thF: [-35, 0, -5], shF: [28, 0, 0], thB: [28, 0, 5], shB: [22, 0, 0] },
  whip: { spine: [3, 0, 0], chest: [0, 20, 0], uaF: [-25, 0, -30], faF: [-70, 0, 0], uaB: [-15, 0, 25], faB: [-80, 0, 0] },
  caster: { spine: [0, 0, 0], chest: [0, 15, 0], head: [-3, 0, 0], uaF: [-35, 0, -12], faF: [-60, 0, 0], uaB: [-10, 0, 28], faB: [-45, 0, 0], thF: [-16, 0, -4], shF: [16, 0, 0], thB: [12, 0, 4], shB: [16, 0, 0] }
};
const AIRL = { thF: [-80, 0, 0], shF: [100, 0, 0], thB: [-40, 0, 0], shB: [110, 0, 0] };
const G0 = {   // 캐릭터와 상관없는 공통 포즈
  hurt: P({ hips: [0, -20, 0], spine: [-25, 0, 0], chest: [-15, 10, 0], head: [-25, 0, 0], uaF: [-20, 0, -45], faF: [-30, 0, 0], uaB: [30, 0, 35], faB: [-20, 0, 0], thF: [-15, 0, 0], shF: [25, 0, 0], thB: [25, 0, 0], shB: [25, 0, 0], coat: 40 }),
  hurt2: P({ hips: [0, -20, 0], spine: [-10, 0, 0], chest: [-5, 15, 0], head: [-10, 0, 0], uaF: [-30, 0, -30], faF: [-50, 0, 0], uaB: [10, 0, 25], faB: [-40, 0, 0], thF: [-20, 0, 0], shF: [30, 0, 0], thB: [20, 0, 0], shB: [25, 0, 0] }),
  hurtAir: P({ hips: [-35, 0, 0], spine: [-30, 0, 0], head: [-30, 0, 0], uaF: [-150, 0, -30], faF: [-20, 0, 0], uaB: [-120, 0, 40], faB: [-10, 0, 0], thF: [-30, 0, 0], shF: [50, 0, 0], thB: [-10, 0, 0], shB: [60, 0, 0], coat: 70 }),
  down: P({ hips: [-90, 0, 0], head: [10, 0, 0], uaF: [-170, 0, -20], uaB: [-160, 0, 30], thF: [-10, 0, 0], shF: [30, 0, 0], shB: [10, 0, 0], coat: 0 }),
  bdash: P({ ...ST, spine: [-15, 0, 0], head: [10, 0, 0], uaF: [-30, 0, -40], uaB: [0, 0, 40], thF: [-50, 0, 0], shF: [60, 0, 0], thB: [-10, 0, 0], shB: [70, 0, 0], coat: 5 }),
  dash: P({ ...ST, spine: [38, 0, 0], chest: [10, 25, 0], head: [-25, 0, 0], uaF: [45, 0, -20], faF: [-20, 0, 0], uaB: [55, 0, 25], faB: [-10, 0, 0], thF: [-65, 0, 0], shF: [70, 0, 0], thB: [35, 0, 0], shB: [70, 0, 0], coat: 75 }),
  dash2: P({ ...ST, spine: [38, 0, 0], chest: [10, 25, 0], head: [-25, 0, 0], uaF: [45, 0, -20], faF: [-20, 0, 0], uaB: [55, 0, 25], faB: [-10, 0, 0], thF: [10, 0, 0], shF: [80, 0, 0], thB: [-50, 0, 0], shB: [40, 0, 0], coat: 65 }),
  win: P({ ...ST, chest: [-8, 30, 0], head: [-10, 0, 0], uaF: [-175, 0, 10], faF: [-15, 0, 0], uaB: [10, 0, 25], faB: [-30, 0, 0], thF: [-20, 0, 0], shF: [10, 0, 0], thB: [10, 0, 0], shB: [10, 0, 0] }),
  lose: P({ ...ST, spine: [55, 0, 0], head: [30, 0, 0], uaF: [10, 0, -10], faF: [-10, 0, 0], uaB: [0, 0, 10], thF: [-90, 0, 0], shF: [90, 0, 0], thB: [10, 0, 0], shB: [140, 0, 0] })
};
const lerpSeq = (a, b, n) => Array.from({ length: n }, (_, i) => mix(a, b, i / (n - 1)));
const plus = (a, d) => a.map((v, i) => v + (d[i] || 0));

/* ---------- 기술 데이터 ---------- */
// s 발생, a 지속, r 회복 (프레임), hb 판정 [앞 x, 높이 y, 폭, 높이], g 가드 방향, kb 넉백 [x, y]
const NORMAL = {
  '5P': { lv: 1, s: 4, a: 3, r: 8, dmg: 28, hb: [0.7, 1.45, 0.6, 0.35], hs: 12, bs: 9, kb: [0.06, 0], stop: 6 },
  '2P': { lv: 1, s: 4, a: 3, r: 8, dmg: 24, hb: [0.65, 0.85, 0.6, 0.3], hs: 12, bs: 9, kb: [0.06, 0], stop: 6, cr: 1 },
  '5K': { lv: 2, s: 7, a: 4, r: 13, dmg: 40, hb: [0.95, 1.05, 0.8, 0.4], hs: 16, bs: 12, kb: [0.09, 0], stop: 8 },
  '2K': { lv: 2, s: 6, a: 4, r: 12, dmg: 32, hb: [0.95, 0.25, 0.85, 0.3], hs: 15, bs: 11, kb: [0.08, 0], stop: 7, g: 'low', cr: 1 },
  jP: { lv: 1, s: 4, a: 4, r: 8, dmg: 26, hb: [0.65, 1.2, 0.6, 0.45], hs: 12, bs: 9, kb: [0.05, 0.05], stop: 6, air: 1, g: 'high' },
  jK: { lv: 2, s: 6, a: 6, r: 10, dmg: 38, hb: [0.7, 0.6, 0.7, 0.55], hs: 15, bs: 11, kb: [0.07, 0.06], stop: 8, air: 1, g: 'high' }
};
// 무기 계열별 베기(S) 기술: 포즈 [준비, 공격, 회복] + 수치
function archS(arch, M, CRb) {
  const A = { ...AIRL };
  const T = {
    blade: {
      '5S': [[M({ uaF: [-178, 0, 10], faF: [-40, 0, 0], chest: [-10, 50, 0], spine: [-5, 0, 0], thF: [-20, 0, 0] }), M({ uaF: [-40, 0, -10], faF: [-5, 0, 0], chest: [22, -25, 0], spine: [22, 0, 0], thF: [-55, 0, 0], shF: [45, 0, 0], thB: [35, 0, 0], coat: 55 }), M({ uaF: [-25, 0, -10], faF: [-40, 0, 0], chest: [15, 0, 0], spine: [15, 0, 0] })],
        { lv: 3, s: 9, a: 5, r: 18, dmg: 60, hb: [1.25, 1.25, 1.4, 1.3], hs: 20, bs: 15, kb: [0.12, 0], stop: 10, fx: [1.35, 160, -40, 1.3] }],
      '2S': [[M({ uaF: [40, 0, -10], faF: [-30, 0, 0], spine: [35, 0, 0], chest: [10, 40, 0] }, CRb), M({ uaF: [-178, 0, 0], faF: [-10, 0, 0], spine: [-12, 0, 0], chest: [-10, -10, 0], thF: [-40, 0, 0], shF: [20, 0, 0], coat: 60 }), M({ uaF: [-140, 0, 0], faF: [-40, 0, 0], spine: [-5, 0, 0] })],
        { lv: 3, s: 8, a: 5, r: 20, dmg: 52, hb: [0.95, 1.6, 1.1, 1.7], hs: 24, bs: 14, kb: [0.04, 0.24], stop: 10, launch: 1, cr: 1, fx: [1.25, -60, 130, 1.0] }],
      jS: [[M({ ...A, uaF: [-185, 0, 10], faF: [-50, 0, 0], spine: [-15, 0, 0], chest: [-10, 40, 0] }), M({ ...A, uaF: [-20, 0, -10], faF: [-5, 0, 0], spine: [30, 0, 0], chest: [20, -20, 0], coat: 60 }), M({ ...A, uaF: [-30, 0, 0], faF: [-40, 0, 0], spine: [10, 0, 0] })],
        { lv: 3, s: 8, a: 5, r: 14, dmg: 58, hb: [0.95, 0.75, 1.3, 1.2], hs: 18, bs: 13, kb: [0.09, 0.08], stop: 10, air: 1, g: 'high', fx: [1.25, 150, -50, 1.1] }]
    },
    fist: {
      '5S': [[M({ uaF: [-55, 0, -10], faF: [-135, 0, 0], chest: [5, 60, 0], spine: [0, 0, 0], thF: [-20, 0, 0] }), M({ uaF: [-92, 0, 0], faF: [-4, 0, 0], uaB: [-30, 0, 30], faB: [-120, 0, 0], chest: [12, -30, 0], spine: [16, 0, 0], thF: [-58, 0, 0], shF: [48, 0, 0], thB: [38, 0, 0], shB: [10, 0, 0], coat: 50 }), M({ uaF: [-75, 0, -10], faF: [-70, 0, 0], chest: [8, 10, 0] })],
        { lv: 3, s: 9, a: 4, r: 17, dmg: 62, hb: [1.0, 1.35, 0.9, 0.55], hs: 21, bs: 15, kb: [0.15, 0], stop: 11 }],
      '2S': [[M({ uaF: [10, 0, -10], faF: [-100, 0, 0], spine: [35, 0, 0], chest: [10, 40, 0] }, CRb), M({ uaF: [-170, 0, 0], faF: [-60, 0, 0], spine: [-15, 0, 0], chest: [-8, -15, 0], head: [-15, 0, 0], thF: [-50, 0, 0], shF: [40, 0, 0], thB: [10, 0, 0], shB: [10, 0, 0], coat: 60 }), M({ uaF: [-130, 0, 0], faF: [-70, 0, 0] })],
        { lv: 3, s: 7, a: 5, r: 20, dmg: 54, hb: [0.7, 1.7, 0.8, 1.6], hs: 24, bs: 14, kb: [0.04, 0.25], stop: 10, launch: 1, cr: 1 }],
      jS: [[M({ ...A, uaF: [-160, 0, -10], faF: [-90, 0, 0], uaB: [-160, 0, 10], faB: [-90, 0, 0], spine: [-15, 0, 0] }), M({ ...A, uaF: [-60, 0, -5], faF: [-20, 0, 0], uaB: [-60, 0, 5], faB: [-20, 0, 0], spine: [35, 0, 0], chest: [15, 0, 0] }), M({ ...A, uaF: [-50, 0, 0], faF: [-60, 0, 0], spine: [10, 0, 0] })],
        { lv: 3, s: 8, a: 5, r: 14, dmg: 60, hb: [0.75, 0.7, 1.0, 1.0], hs: 18, bs: 13, kb: [0.09, 0.08], stop: 11, air: 1, g: 'high' }]
    },
    heavy: {
      '5S': [[M({ uaF: [-185, 0, -5], faF: [-35, 0, 0], uaB: [-175, 0, 10], faB: [-35, 0, 0], spine: [-12, 0, 0], chest: [-10, 30, 0], head: [-10, 0, 0] }), M({ uaF: [-55, 0, -5], faF: [-8, 0, 0], uaB: [-60, 0, 10], faB: [-15, 0, 0], spine: [38, 0, 0], chest: [15, -10, 0], head: [-28, 0, 0], thF: [-65, 0, 0], shF: [70, 0, 0], thB: [32, 0, 0], shB: [45, 0, 0], coat: 60 }), M({ spine: [28, 0, 0], uaF: [-45, 0, -10], faF: [-20, 0, 0] })],
        { lv: 3, s: 14, a: 5, r: 20, dmg: 82, hb: [1.3, 0.9, 1.4, 1.7], hs: 24, bs: 17, kb: [0.13, 0], stop: 13, g: 'high', fx: [1.5, 175, 10, 1.1] }],
      '2S': [[M({ uaF: [35, 0, -10], faF: [-20, 0, 0], uaB: [30, 0, 10], spine: [38, 0, 0], chest: [10, 40, 0] }, CRb), M({ uaF: [-175, 0, 0], faF: [-10, 0, 0], uaB: [-165, 0, 10], spine: [-12, 0, 0], chest: [-10, -10, 0], thF: [-45, 0, 0], shF: [25, 0, 0], coat: 60 }), M({ uaF: [-140, 0, 0], faF: [-40, 0, 0], spine: [-5, 0, 0] })],
        { lv: 3, s: 10, a: 6, r: 22, dmg: 62, hb: [1.05, 1.7, 1.3, 1.9], hs: 26, bs: 15, kb: [0.05, 0.25], stop: 12, launch: 1, cr: 1, fx: [1.4, -60, 130, 1.0] }],
      jS: [[M({ ...A, uaF: [-185, 0, 10], faF: [-50, 0, 0], uaB: [-180, 0, 10], spine: [-15, 0, 0] }), M({ ...A, uaF: [-30, 0, -10], faF: [-5, 0, 0], uaB: [-35, 0, 10], spine: [35, 0, 0], chest: [20, -10, 0], coat: 60 }), M({ ...A, uaF: [-30, 0, 0], faF: [-40, 0, 0], spine: [10, 0, 0] })],
        { lv: 3, s: 10, a: 5, r: 16, dmg: 70, hb: [1.05, 0.7, 1.4, 1.3], hs: 20, bs: 14, kb: [0.1, 0.08], stop: 12, air: 1, g: 'high', fx: [1.35, 160, -40, 1.0] }]
    },
    claw: {
      '5S': [[M({ uaF: [-150, 0, -40], faF: [-30, 0, 0], uaB: [-140, 0, 40], faB: [-30, 0, 0], chest: [-5, 40, 0], spine: [5, 0, 0] }), M({ uaF: [-35, 0, -10], faF: [-10, 0, 0], uaB: [-45, 0, 10], faB: [-20, 0, 0], spine: [35, 0, 0], chest: [15, -15, 0], thF: [-65, 0, 0], shF: [60, 0, 0], thB: [30, 0, 0], shB: [40, 0, 0], coat: 55 }), M({ uaF: [-50, 0, -20], faF: [-40, 0, 0], spine: [25, 0, 0] })],
        { lv: 3, s: 7, a: 6, r: 15, dmg: 30, multi: 3, hb: [1.0, 1.2, 1.0, 1.0], hs: 18, bs: 12, kb: [0.08, 0], stop: 7, fx: [1.1, 140, -30, 1.25], claw: 1 }],
      '2S': [[M({ uaF: [30, 0, -30], faF: [-40, 0, 0], spine: [40, 0, 0] }, CRb), M({ uaF: [-175, 0, -20], faF: [-15, 0, 0], uaB: [-150, 0, 20], spine: [-15, 0, 0], head: [-15, 0, 0], thF: [-45, 0, 0], shF: [30, 0, 0], coat: 60 }), M({ uaF: [-130, 0, -10], faF: [-40, 0, 0] })],
        { lv: 3, s: 6, a: 5, r: 19, dmg: 50, hb: [0.85, 1.6, 1.0, 1.7], hs: 23, bs: 13, kb: [0.04, 0.24], stop: 10, launch: 1, cr: 1, fx: [1.1, -60, 130, 1.0], claw: 1 }],
      jS: [[M({ ...A, uaF: [-170, 0, -30], uaB: [-160, 0, 30], spine: [-15, 0, 0] }), M({ ...A, uaF: [-30, 0, -10], uaB: [-40, 0, 10], spine: [35, 0, 0], coat: 60 }), M({ ...A, uaF: [-40, 0, 0], faF: [-40, 0, 0] })],
        { lv: 3, s: 7, a: 6, r: 13, dmg: 28, multi: 3, hb: [0.85, 0.75, 1.2, 1.2], hs: 17, bs: 12, kb: [0.08, 0.08], stop: 7, air: 1, g: 'high', fx: [1.1, 150, -50, 1.0], claw: 1 }]
    },
    spear: {
      '5S': [[M({ uaF: [-60, 0, -10], faF: [-95, 0, 0], uaB: [-70, 0, 20], faB: [-100, 0, 0], chest: [5, 50, 0], spine: [-5, 0, 0], thF: [-20, 0, 0] }), M({ uaF: [-88, 0, 0], faF: [-2, 0, 0], uaB: [-85, 0, 10], faB: [-20, 0, 0], chest: [10, -15, 0], spine: [16, 0, 0], thF: [-58, 0, 0], shF: [42, 0, 0], thB: [42, 0, 0], shB: [8, 0, 0], coat: 50 }), M({ uaF: [-60, 0, -5], faF: [-50, 0, 0], uaB: [-65, 0, 15], faB: [-60, 0, 0] })],
        { lv: 3, s: 10, a: 5, r: 18, dmg: 56, hb: [1.65, 1.35, 1.2, 0.45], hs: 20, bs: 15, kb: [0.13, 0], stop: 10, thrust: 1 }],
      '2S': [[M({ uaF: [-20, 0, -10], faF: [-60, 0, 0], uaB: [-30, 0, 20], spine: [35, 0, 0] }, CRb), M({ uaF: [-160, 0, 0], faF: [-5, 0, 0], uaB: [-150, 0, 10], faB: [-20, 0, 0], spine: [-12, 0, 0], head: [-15, 0, 0], thF: [-40, 0, 0], shF: [25, 0, 0], coat: 60 }), M({ uaF: [-130, 0, 0], faF: [-40, 0, 0] })],
        { lv: 3, s: 9, a: 5, r: 20, dmg: 52, hb: [1.15, 1.9, 0.9, 1.9], hs: 24, bs: 14, kb: [0.04, 0.25], stop: 10, launch: 1, cr: 1 }],
      jS: [[M({ ...A, uaF: [-120, 0, -10], faF: [-60, 0, 0], uaB: [-110, 0, 20], spine: [-10, 0, 0] }), M({ ...A, uaF: [-55, 0, 0], faF: [-5, 0, 0], uaB: [-60, 0, 10], spine: [25, 0, 0], coat: 55 }), M({ ...A, uaF: [-60, 0, 0], faF: [-40, 0, 0] })],
        { lv: 3, s: 9, a: 6, r: 14, dmg: 54, hb: [1.2, 0.55, 1.2, 0.6], hs: 18, bs: 13, kb: [0.09, 0.06], stop: 10, air: 1, g: 'high' }]
    },
    whip: {
      '5S': [[M({ uaF: [-165, 0, -25], faF: [-40, 0, 0], chest: [-5, 55, 0], spine: [-5, 0, 0] }), M({ uaF: [-82, 0, 0], faF: [0, 0, 0], chest: [10, -25, 0], spine: [14, 0, 0], thF: [-50, 0, 0], shF: [40, 0, 0], thB: [35, 0, 0], coat: 50 }), M({ uaF: [-50, 0, -15], faF: [-40, 0, 0], chest: [5, 5, 0] })],
        { lv: 3, s: 11, a: 4, r: 19, dmg: 52, hb: [1.95, 1.2, 1.7, 0.5], hs: 20, bs: 14, kb: [0.1, 0], stop: 10, fx: [2.0, 150, 10, 1.25] }],
      '2S': [[M({ uaF: [20, 0, -20], faF: [-50, 0, 0], spine: [35, 0, 0] }, CRb), M({ uaF: [-170, 0, 0], faF: [-5, 0, 0], spine: [-12, 0, 0], thF: [-40, 0, 0], shF: [25, 0, 0], coat: 60 }), M({ uaF: [-130, 0, 0], faF: [-40, 0, 0] })],
        { lv: 3, s: 9, a: 5, r: 20, dmg: 48, hb: [1.2, 1.8, 1.4, 1.8], hs: 23, bs: 13, kb: [0.04, 0.24], stop: 10, launch: 1, cr: 1, fx: [1.6, -60, 120, 0.8] }],
      jS: [[M({ ...A, uaF: [-175, 0, -20], faF: [-40, 0, 0], spine: [-12, 0, 0] }), M({ ...A, uaF: [-40, 0, 0], faF: [0, 0, 0], spine: [25, 0, 0], coat: 55 }), M({ ...A, uaF: [-40, 0, 0], faF: [-40, 0, 0] })],
        { lv: 3, s: 9, a: 5, r: 15, dmg: 50, hb: [1.45, 0.6, 1.6, 0.9], hs: 18, bs: 13, kb: [0.09, 0.07], stop: 10, air: 1, g: 'high', fx: [1.7, 150, -40, 0.9] }]
    },
    caster: {
      '5S': [[M({ uaF: [-170, 0, -10], faF: [-45, 0, 0], chest: [-8, 45, 0], spine: [-5, 0, 0] }), M({ uaF: [-55, 0, -10], faF: [-5, 0, 0], uaB: [-40, 0, 20], chest: [15, -20, 0], spine: [16, 0, 0], thF: [-45, 0, 0], shF: [40, 0, 0], thB: [30, 0, 0], coat: 50 }), M({ uaF: [-40, 0, -10], faF: [-50, 0, 0], chest: [8, 5, 0] })],
        { lv: 3, s: 9, a: 5, r: 18, dmg: 54, hb: [1.2, 1.25, 1.3, 1.2], hs: 20, bs: 14, kb: [0.12, 0], stop: 10, fx: [1.3, 160, -30, 1.25] }],
      '2S': [[M({ uaF: [30, 0, -10], faF: [-30, 0, 0], spine: [35, 0, 0], chest: [10, 40, 0] }, CRb), M({ uaF: [-178, 0, 0], faF: [-10, 0, 0], uaB: [-120, 0, 20], spine: [-12, 0, 0], thF: [-40, 0, 0], shF: [20, 0, 0], coat: 60 }), M({ uaF: [-140, 0, 0], faF: [-40, 0, 0] })],
        { lv: 3, s: 8, a: 5, r: 21, dmg: 50, hb: [0.95, 1.7, 1.2, 1.8], hs: 24, bs: 14, kb: [0.04, 0.24], stop: 10, launch: 1, cr: 1, fx: [1.3, -60, 130, 1.0] }],
      jS: [[M({ ...A, uaF: [-185, 0, 10], faF: [-50, 0, 0], spine: [-15, 0, 0] }), M({ ...A, uaF: [-25, 0, -10], faF: [-5, 0, 0], spine: [28, 0, 0], coat: 60 }), M({ ...A, uaF: [-30, 0, 0], faF: [-40, 0, 0] })],
        { lv: 3, s: 8, a: 5, r: 15, dmg: 54, hb: [1.0, 0.75, 1.3, 1.2], hs: 18, bs: 13, kb: [0.09, 0.08], stop: 10, air: 1, g: 'high', fx: [1.3, 150, -50, 1.1] }]
    }
  };
  return T[arch];
}

// 필살기 종류 → 실제 기술 (p = 로스터의 기술 설정)
const KIND = {
  proj: p => ({ s: 13, a: 2, r: 24, pose: 'throw', spawn: { t: 'proj', speed: p.speed || 0.12, look: p.look || 'ring', hits: p.hits || 1, dmg: p.dmg || 50, count: p.count || 1, arc: p.arc, back: p.back } }),
  pull: p => ({ s: 12, a: 2, r: 26, pose: 'throw', spawn: { t: 'proj', speed: 0.22, look: 'hook', dmg: 32, life: 22, pull: 1 } }),
  rise: p => ({ s: 4, a: 12, r: 24, pose: 'rise', dmg: p.multi ? 26 : 90, multi: p.multi ? 3 : 0, hb: [0.6, 1.6, 1.0, 2.0], hs: 30, bs: 18, kb: [0.05, 0.27], stop: p.multi ? 6 : 12, launch: 1, kd: 1, inv: p.armor ? 0 : 9, armor: p.armor, jump: [5, 0.05, 0.24], ghost: 1, fx: [1.2, -80, 120, 1.4] }),
  rush: p => ({ s: 10, a: 10, r: 18, pose: 'rush', dmg: p.multi ? 20 : 66, multi: p.multi ? 3 : 0, hb: [0.9, 1.1, 0.9, 0.9], hs: 22, bs: 14, kb: [0.2, 0.12], stop: p.multi ? 5 : 11, kd: 1, launch: 1, armor: p.armor, vel: [[6, 20, p.speed || 0.2]], ghost: 1 }),
  spin: p => ({ s: 8, a: 24, r: 16, pose: 'spin', alt: 1, dmg: 20, multi: 5, hb: [0, 1.1, 2.4, 1.5], hs: 16, bs: 10, kb: [0.05, 0.06], stop: 5, vel: [[8, 32, 0.04]], fx: [1.2, 0, 300, 1.1], fxEvery: 6, final: { kb: [0.14, 0.2], launch: 1, kd: 1, stop: 10 } }),
  grab: p => ({ s: 5, a: 3, r: 30, pose: 'grab', dmg: p.dmg || 120, hb: [0.75, 1.0, 0.7, 1.7], hs: 40, kb: [0.1, 0.22], stop: 22, grab: 1, launch: 1, kd: 1 }),
  counter: p => ({ s: 3, a: 24, r: 16, pose: 'counter', counter: [2, 27], reflect: p.reflect }),
  teleport: p => p.strike
    ? { s: 18, a: 4, r: 16, pose: 'tele', tp: { t: 12, to: p.to }, hide: [3, 12], dmg: 72, hb: [0.9, 1.2, 1.1, 1.4], hs: 26, bs: 15, kb: [0.12, 0.2], stop: 12, launch: 1, kd: 1, fx: [1.2, 150, -40, 1.2], claw: 1 }
    : { s: 12, a: 1, r: 14, pose: 'tele', tp: { t: 12, to: p.to }, hide: [3, 12] },
  buff: p => ({ s: 22, a: 1, r: 12, pose: 'buff', buff: 480 }),
  trap: p => ({ s: 14, a: 1, r: 18, pose: 'slam', spawn: { t: 'trap', dmg: 64 } }),
  wave: p => ({ s: 16, a: 2, r: 24, pose: 'slam', spawn: { t: 'wave', speed: 0.11, dmg: 52 } }),
  pillar: p => ({ s: 14, a: 2, r: 24, pose: 'raise', spawn: { t: 'pillar', dmg: 70, n: p.n2 || 1 } }),
  dive: p => ({ s: 12, a: 40, r: 12, pose: 'dive', dmg: 70, hb: [0.5, 0.35, 0.9, 0.9], g: 'high', hs: 24, bs: 14, kb: [0.1, 0.15], stop: 11, kd: 1, launch: 1, jump: [2, 0.04, 0.21], dive: [12, 0.2, -0.27], ghost: 1 }),
  rain: p => ({ s: 16, a: 2, r: 24, pose: 'raise', spawn: { t: 'rain', n: p.n2 || 4, dmg: p.big ? 48 : 30, big: p.big } }),
  beam: p => ({ s: 14, a: 32, r: 24, pose: 'beam', dmg: 20, multi: 4, hb: [3.4, 1.25, 6.4, 0.9], hs: 18, bs: 8, kb: [0.03, 0.02], stop: 3, beam: 1, final: { kb: [0.16, 0.18], launch: 1, kd: 1, stop: 12 } }),
  barrage: p => ({ s: 6, a: 26, r: 18, pose: 'barrage', alt: 1, dmg: 16, multi: 3, hb: [0.95, 1.2, 1.1, 0.9], hs: 16, bs: 8, kb: [0.03, 0], stop: 4, vel: [[6, 32, 0.035]], final: { dmg: 50, kb: [0.18, 0.2], launch: 1, kd: 1, stop: 14 } }),
  whip: p => ({ s: 13, a: 4, r: 20, pose: 'whip', dmg: 60, hb: [(p.reach || 2) * 0.85, p.low ? 0.25 : 1.15, (p.reach || 2) * 0.9, 0.5], g: p.low ? 'low' : undefined, hs: 20, bs: 12, kb: [0.1, 0], stop: 10, kd: p.low ? 1 : 0, fx: [(p.reach || 2) * 0.95, 150, 10, p.low ? 0.35 : 1.15] }),
  burst: p => ({ s: 12, a: 8, r: 26, pose: 'burst', dmg: 120, hb: [0, 1.1, 3.6, 2.8], hs: 40, bs: 16, kb: [0.18, 0.25], stop: 14, launch: 1, kd: 1, burst: 1 })
};
function superize(m, p) {
  const k = p.k;
  Object.assign(m, { lv: 5, sp: 1, cost: 50, inv: 12, ghost: 1 });
  if (k === 'rush') Object.assign(m, { s: 8, a: 26, r: 26, pose: 'super', dmg: 54, multi: 5, hb: [0.9, 1.1, 1.5, 1.6], hs: 26, bs: 10, kb: [0.05, 0.02], stop: 6, vel: [[9, 34, 0.17]], fx: [1.4, 170, -60, 1.2], fxEvery: 8, final: { kb: [0.16, 0.22], launch: 1, kd: 1, stop: 14 } });
  if (k === 'beam') Object.assign(m, { a: 44, dmg: 24, multi: 3 });
  if (k === 'barrage') Object.assign(m, { a: 38, dmg: 18, final: { dmg: 90, kb: [0.2, 0.26], launch: 1, kd: 1, stop: 18 } });
  if (k === 'burst') Object.assign(m, { dmg: 230, hb: [0, 1.2, 5.0, 3.4], s: 10 });
  if (k === 'grab') Object.assign(m, { dmg: p.dmg || 280, hb: [0.9, 1.0, 1.0, 1.8], stop: 40, inv: 6 });
  if (k === 'rain') m.spawn = { ...m.spawn, n: p.n2 || 7, dmg: p.big ? 52 : 36, sup: 1 };
  if (k === 'pillar') m.spawn = { ...m.spawn, n: p.n2 || 4, dmg: 75 };
  return m;
}
// 필살기 포즈 (캐릭터 자세에서 출발)
function specialPoses(M, CRb, base) {
  const A = { ...AIRL };
  return {
    throw: [M({ uaF: [30, 0, -10], faF: [-60, 0, 0], chest: [5, 60, 0], spine: [-5, 0, 0] }), M({ uaF: [-90, 0, 0], faF: [0, 0, 0], uaB: [-70, 0, 10], faB: [-20, 0, 0], chest: [10, -20, 0], spine: [15, 0, 0], thF: [-55, 0, 0], shF: [50, 0, 0], thB: [40, 0, 0], shB: [10, 0, 0], coat: 50 }), M({ uaF: [-60, 0, 0], faF: [-40, 0, 0], chest: [10, 0, 0] })],
    cast: [M({ uaF: [-150, 0, -20], faF: [-30, 0, 0], uaB: [-140, 0, 20], faB: [-30, 0, 0], spine: [-10, 0, 0], chest: [-8, 10, 0], head: [-10, 0, 0] }), M({ uaF: [-95, 0, -5], faF: [-5, 0, 0], uaB: [-92, 0, 5], faB: [-5, 0, 0], spine: [12, 0, 0], chest: [8, 0, 0], thF: [-45, 0, 0], shF: [40, 0, 0], thB: [35, 0, 0], shB: [15, 0, 0], coat: 40 }), M({ uaF: [-60, 0, -10], faF: [-40, 0, 0], uaB: [-50, 0, 10], faB: [-40, 0, 0] })],
    rise: [M({ uaF: [40, 0, -10], faF: [-30, 0, 0] }, CRb), M({ uaF: [-185, 0, 0], faF: [0, 0, 0], spine: [-15, 0, 0], chest: [-10, 0, 0], thF: [-90, 0, 0], shF: [110, 0, 0], thB: [10, 0, 0], shB: [20, 0, 0], coat: 80 }), M({ uaF: [-120, 0, 0], faF: [-40, 0, 0], ...A })],
    rush: [M({ spine: [20, 0, 0], chest: [10, 50, 0], uaF: [20, 0, -20], faF: [-60, 0, 0], thF: [-60, 0, 0], shF: [90, 0, 0], thB: [20, 0, 0], shB: [60, 0, 0] }), M({ spine: [35, 0, 0], chest: [10, -10, 0], head: [-25, 0, 0], uaF: [-92, 0, 0], faF: [-3, 0, 0], uaB: [40, 0, 25], faB: [-20, 0, 0], thF: [-70, 0, 0], shF: [60, 0, 0], thB: [45, 0, 0], shB: [30, 0, 0], coat: 75 }), M({ spine: [15, 0, 0], uaF: [-60, 0, 0], faF: [-40, 0, 0] })],
    spin: [M({ chest: [5, 70, 0], uaF: [-80, 0, -40], faF: [-20, 0, 0], uaB: [-60, 0, 40] }), M({ chest: [5, -70, 0], hips: [0, 30, 0], uaF: [-90, 0, -70], faF: [-5, 0, 0], uaB: [-90, 0, 70], faB: [-5, 0, 0], coat: 70 }), M({ chest: [5, 10, 0], hips: [0, -30, 0] }), M({ chest: [5, 90, 0], hips: [0, -80, 0], uaF: [-90, 0, -70], faF: [-5, 0, 0], uaB: [-90, 0, 70], coat: 70 })],
    grab: [M({ uaF: [-80, 0, -50], faF: [-30, 0, 0], uaB: [-80, 0, 50], faB: [-30, 0, 0], spine: [15, 0, 0] }), M({ uaF: [-90, 0, 0], faF: [-60, 0, 0], uaB: [-90, 0, 0], faB: [-60, 0, 0], spine: [25, 0, 0], chest: [10, 0, 0], thF: [-50, 0, 0], shF: [45, 0, 0], thB: [30, 0, 0] }), M({ uaF: [-175, 0, -10], faF: [-20, 0, 0], uaB: [-175, 0, 10], faB: [-20, 0, 0], spine: [-20, 0, 0], chest: [-15, 0, 0], head: [-20, 0, 0] })],
    counter: [M({ uaF: [-100, 0, -30], faF: [-110, 0, 0], uaB: [-70, 0, 10], faB: [-115, 0, 0], spine: [-5, 0, 0], chest: [5, 40, 0], thF: [-25, 0, 0], shF: [45, 0, 0], thB: [35, 0, 0], shB: [30, 0, 0] }), M({ uaF: [-105, 0, -30], faF: [-115, 0, 0], uaB: [-72, 0, 10], faB: [-118, 0, 0], spine: [-3, 0, 0], chest: [5, 42, 0], thF: [-27, 0, 0], shF: [47, 0, 0], thB: [36, 0, 0], shB: [32, 0, 0] }), P(base)],
    tele: [M({ spine: [40, 0, 0], uaF: [10, 0, -30], uaB: [10, 0, 30] }, CRb), M({ spine: [30, 0, 0], chest: [10, -10, 0], uaF: [-60, 0, -10], faF: [-5, 0, 0], uaB: [-40, 0, 30], thF: [-60, 0, 0], shF: [60, 0, 0], thB: [35, 0, 0], coat: 60 }), P(base)],
    buff: [M({ uaF: [-20, 0, -60], uaB: [-20, 0, 60], faF: [-90, 0, 0], faB: [-90, 0, 0], spine: [15, 0, 0], head: [15, 0, 0] }), M({ uaF: [-170, 0, -30], faF: [-10, 0, 0], uaB: [-170, 0, 30], faB: [-10, 0, 0], chest: [-10, 0, 0], spine: [-10, 0, 0], head: [-20, 0, 0], thF: [-20, 0, 0], thB: [20, 0, 0], coat: 50 }), M({ uaF: [-60, 0, -30], uaB: [-40, 0, 30] })],
    slam: [M({ uaF: [-185, 0, -5], faF: [-30, 0, 0], uaB: [-180, 0, 10], faB: [-30, 0, 0], spine: [-12, 0, 0], chest: [-10, 30, 0], head: [-10, 0, 0] }), M({ uaF: [-40, 0, -5], faF: [-5, 0, 0], uaB: [-45, 0, 10], faB: [-10, 0, 0], spine: [45, 0, 0], chest: [15, -10, 0], head: [-30, 0, 0], thF: [-70, 0, 0], shF: [75, 0, 0], thB: [30, 0, 0], shB: [60, 0, 0], coat: 60 }), M({ spine: [30, 0, 0], uaF: [-50, 0, 0], faF: [-20, 0, 0] })],
    raise: [M({ uaF: [-60, 0, -20], faF: [-90, 0, 0], uaB: [-40, 0, 20], spine: [20, 0, 0] }), M({ uaF: [-170, 0, -10], faF: [-5, 0, 0], uaB: [-140, 0, 40], faB: [-10, 0, 0], spine: [-10, 0, 0], chest: [-8, 0, 0], head: [-18, 0, 0], thF: [-25, 0, 0], thB: [20, 0, 0], coat: 50 }), M({ uaF: [-100, 0, -10], faF: [-30, 0, 0] })],
    dive: [P({ ...ST, spine: [15, 0, 0], uaF: [-70, 0, -20], uaB: [-40, 0, 30], ...A, coat: 40 }), M({ spine: [25, 0, 0], head: [-15, 0, 0], uaF: [-60, 0, -30], faF: [-10, 0, 0], uaB: [10, 0, 40], thF: [-15, 0, 0], shF: [5, 0, 0], thB: [-95, 0, 0], shB: [110, 0, 0], coat: 80 }), M({ spine: [30, 0, 0] }, CRb)],
    beam: [M({ uaF: [10, 0, -10], faF: [-110, 0, 0], uaB: [0, 0, 10], faB: [-110, 0, 0], spine: [10, 0, 0], chest: [5, 70, 0] }), M({ uaF: [-90, 0, 0], faF: [0, 0, 0], uaB: [-88, 0, 0], faB: [-5, 0, 0], spine: [8, 0, 0], chest: [5, 0, 0], thF: [-50, 0, -10], shF: [40, 0, 0], thB: [40, 0, 10], shB: [20, 0, 0], coat: 60 }), M({ uaF: [-60, 0, -10], faF: [-40, 0, 0] })],
    barrage: [M({ uaF: [-60, 0, -10], faF: [-120, 0, 0], spine: [10, 0, 0] }), M({ uaF: [-92, 0, 0], faF: [-5, 0, 0], uaB: [-50, 0, 20], faB: [-120, 0, 0], chest: [10, -25, 0], spine: [18, 0, 0], thF: [-55, 0, 0], shF: [45, 0, 0], thB: [35, 0, 0], coat: 50 }), M({ uaF: [-60, 0, -10], faF: [-60, 0, 0] }), M({ uaB: [-92, 0, 0], faB: [-5, 0, 0], uaF: [-50, 0, -20], faF: [-120, 0, 0], chest: [10, 45, 0], spine: [18, 0, 0], thF: [-55, 0, 0], shF: [45, 0, 0], thB: [35, 0, 0], coat: 50 })],
    whip: [M({ uaF: [-170, 0, -20], faF: [-40, 0, 0], chest: [-8, 60, 0], spine: [-8, 0, 0] }), M({ uaF: [-85, 0, 0], faF: [0, 0, 0], chest: [12, -30, 0], spine: [16, 0, 0], thF: [-55, 0, 0], shF: [45, 0, 0], thB: [38, 0, 0], coat: 55 }), M({ uaF: [-50, 0, -10], faF: [-40, 0, 0] })],
    burst: [M({ uaF: [-30, 0, 40], faF: [-130, 0, 0], uaB: [-30, 0, -40], faB: [-130, 0, 0], spine: [35, 0, 0], head: [20, 0, 0] }, CRb), M({ uaF: [-150, 0, -70], faF: [-5, 0, 0], uaB: [-150, 0, 70], faB: [-5, 0, 0], spine: [-15, 0, 0], chest: [-12, 0, 0], head: [-25, 0, 0], thF: [-30, 0, -20], shF: [20, 0, 0], thB: [25, 0, 20], coat: 85 }), M({ uaF: [-80, 0, -30], uaB: [-80, 0, 30] })],
    super: [M({ uaF: [40, 0, -10], faF: [-30, 0, 0], spine: [40, 0, 0], chest: [10, 40, 0] }, CRb), G0.dash2, M({ uaF: [-20, 0, -20], faF: [0, 0, 0], spine: [30, 0, 0], chest: [20, -30, 0], thF: [-70, 0, 0], shF: [70, 0, 0], thB: [50, 0, 0], shB: [20, 0, 0], coat: 60 })]
  };
}

// 캐릭터 한 명의 기술·애니메이션 세트
function buildKit(ch) {
  const base = { ...ST, ...STANCE[ch.arch] };
  const M = (o, b = base) => P({ ...b, ...o });
  const CRb = { ...base, spine: [base.spine[0] + 20, 0, 0], chest: [10, 25, 0], thF: [-85, 0, -10], shF: [110, 0, 0], thB: [-30, 0, 10], shB: [120, 0, 0] };
  const lz = (k, x) => [x, 0, (base[k] || [0, 0, 0])[2]];
  const st = P(base);
  const st2 = M({ spine: plus(base.spine, [4]), thF: plus(base.thF, [-5]), shF: plus(base.shF, [10]), thB: plus(base.thB, [4]), shB: plus(base.shB, [9]), uaF: plus(base.uaF, [6]), uaB: plus(base.uaB, [5]), faF: plus(base.faF, [-5]) });
  const sp = plus(base.spine, [7]);
  const w = [M({ spine: sp, thF: lz('thF', -50), shF: [25, 0, 0], thB: lz('thB', 25), shB: [40, 0, 0] }), M({ spine: plus(sp, [-2]), thF: lz('thF', -20), shF: [55, 0, 0], thB: lz('thB', 0), shB: [15, 0, 0] }),
    M({ spine: sp, thF: lz('thF', 0), shF: [20, 0, 0], thB: lz('thB', -35), shB: [35, 0, 0] }), M({ spine: plus(sp, [-2]), thF: lz('thF', -25), shF: [10, 0, 0], thB: lz('thB', 10), shB: [60, 0, 0] })];
  const wk = []; for (let i = 0; i < 4; i++) wk.push(w[i], mix(w[i], w[(i + 1) % 4], 0.5));
  const cr = P(CRb), idleSeq = lerpSeq(st, st2, 4);
  const block = M({ chest: [10, 10, 0], head: [10, 0, 0], uaF: [-85, 0, -35], faF: [-115, 0, 0], uaB: [-60, 0, 10], faB: [-120, 0, 0], thF: [-35, 0, 0], shF: [40, 0, 0], thB: [30, 0, 0], shB: [20, 0, 0] });
  const cblock = M({ chest: [10, 10, 0], uaF: [-85, 0, -35], faF: [-115, 0, 0], uaB: [-60, 0, 10], faB: [-120, 0, 0] }, CRb);
  const jump = M({ spine: [15, 0, 0], uaF: plus(base.uaF, [-25, 0, -5]), uaB: plus(base.uaB, [-15, 0, 10]), ...AIRL, coat: 40 });
  const fall = M({ spine: [5, 0, 0], uaF: [-90, 0, -40], uaB: [-30, 0, 50], thF: [-40, 0, 0], shF: [40, 0, 0], thB: [0, 0, 0], shB: [30, 0, 0], coat: -10 });
  const clips = {
    idle: { loop: 1, keys: [...idleSeq, ...idleSeq.slice(1, 3).reverse()].map(p => [7, p]) },
    walkF: { loop: 1, keys: wk.map(p => [3, p]) },
    walkB: { loop: 1, keys: [...wk].reverse().map(p => [4, p]) },
    crouch: { keys: [[2, mix(st, cr, 0.4)], [2, mix(st, cr, 0.8)], [1, cr]] },
    jump: { keys: [[1, jump]] }, fall: { keys: [[1, fall]] },
    hurt: { keys: [[5, G0.hurt], [1, G0.hurt2]] }, hurtAir: { keys: [[1, G0.hurtAir]] },
    down: { keys: [[1, G0.down]] }, wake: { keys: [[1, M({ spine: [40, 0, 0], uaF: [10, 0, -20], uaB: [10, 0, 20] }, CRb)]] },
    block: { keys: [[1, block]] }, cblock: { keys: [[1, cblock]] },
    dash: { loop: 1, keys: [[5, G0.dash], [5, G0.dash2]] }, bdash: { keys: [[1, G0.bdash]] },
    win: { keys: [[6, mix(st, G0.win, 0.5)], [1, G0.win]] }, lose: { keys: [[6, mix(st, G0.lose, 0.5)], [1, G0.lose]] }, land: { keys: [[1, mix(st, cr, 0.6)]] }
  };
  const A = { ...AIRL };
  const pose = {
    '5P': [M({ uaF: [-60, 0, -10], faF: [-110, 0, 0], chest: [5, 45, 0] }), M({ uaF: [-92, 0, 0], faF: [-5, 0, 0], chest: [5, -10, 0], spine: [12, 0, 0] }), M({ uaF: [-70, 0, -10], faF: [-60, 0, 0], chest: [5, 15, 0] })],
    '5K': [M({ thF: [-70, 0, 0], shF: [110, 0, 0], spine: [-5, 0, 0] }), M({ hips: [0, -45, 0], thF: [-100, 0, 0], shF: [5, 0, 0], spine: [-18, 0, 0], uaF: [-20, 0, -30], uaB: [-10, 0, 40], coat: 45 }), M({ thF: [-55, 0, 0], shF: [80, 0, 0] })],
    '2P': [M({ uaF: [-50, 0, -10], faF: [-110, 0, 0] }, CRb), M({ uaF: [-85, 0, 0], faF: [-5, 0, 0], chest: [10, -5, 0] }, CRb), M({ uaF: [-60, 0, -10], faF: [-80, 0, 0] }, CRb)],
    '2K': [M({ thF: [-60, 0, -10], shF: [120, 0, 0] }, CRb), M({ spine: [10, 0, 0], thF: [-82, 0, -10], shF: [0, 0, 0], thB: [-10, 0, 10], shB: [125, 0, 0] }, CRb), M({ thF: [-75, 0, -10], shF: [80, 0, 0] }, CRb)],
    jP: [M({ uaF: [-60, 0, -10], faF: [-110, 0, 0], ...A }), M({ uaF: [-80, 0, 0], faF: [-5, 0, 0], ...A }), M({ uaF: [-70, 0, 0], faF: [-60, 0, 0], ...A })],
    jK: [M({ ...A, thF: [-90, 0, 0], shF: [120, 0, 0] }), M({ ...A, spine: [-15, 0, 0], thF: [-60, 0, 0], shF: [0, 0, 0] }), M({ ...A, thF: [-70, 0, 0], shF: [60, 0, 0] })]
  };
  const H = ch.h, pw = ch.st.pow, moves = {};
  const scaleHb = hb => hb && [hb[0] * (0.85 + H * 0.15), hb[1] * H, hb[2], hb[3] * H];
  for (const k in NORMAL) moves[k] = { ...NORMAL[k], hb: scaleHb(NORMAL[k].hb) };
  const S = archS(ch.arch, M, CRb);
  for (const k in S) { pose[k] = S[k][0]; moves[k] = { ...S[k][1], hb: scaleHb(S[k][1].hb) }; }
  const SPP = specialPoses(M, CRb, base);
  const caster = ch.arch === 'caster';
  ['s1', 's2', 's3', 'su'].forEach((key, i) => {
    const p = i < 3 ? ch.sp[i] : ch.su;
    let m = { lv: 4, sp: 1, ...KIND[p.k](p), name: p.n, kind: p.k };
    if (m.pose === 'throw' && (caster || p.k === 'pull' && ch.arch === 'whip')) m.pose = 'cast';
    if (key === 'su') m = superize(m, p);
    if (m.hb) m.hb = scaleHb(m.hb);
    pose[key] = SPP[m.pose];
    moves[key] = m;
  });
  // 반격 성공 시 나가는 일격
  if (moves.s1.counter || moves.s2.counter || moves.s3.counter) {
    moves.cf = { lv: 4, sp: 1, s: 2, a: 5, r: 18, dmg: 85, hb: scaleHb([1.05, 1.2, 1.3, 1.6]), hs: 30, bs: 15, kb: [0.15, 0.22], stop: 14, launch: 1, kd: 1, fx: S['5S'][1].fx, name: '반격', claw: S['5S'][1].claw };
    pose.cf = [pose['5S'][1], pose['5S'][1], pose['5S'][2]];
  }
  for (const k in moves) {
    const m = moves[k]; m.dmg = Math.round((m.dmg || 0) * pw); if (m.final?.dmg) m.final = { ...m.final, dmg: Math.round(m.final.dmg * pw) };
    const [wp, ap, rp, ap2] = pose[k];
    const keys = [[Math.max(1, m.s - 2), wp], [2, mix(wp, ap, 0.5)]];
    if (m.alt && ap2) { for (let t = 0; t < m.a; t += 3) keys.push([Math.min(3, m.a - t), (t / 3) % 2 ? ap2 : ap]); }
    else keys.push([m.a, ap]);
    keys.push([Math.ceil(m.r / 2), mix(ap, rp, 0.5)], [Math.max(1, Math.floor(m.r / 2)), rp]);
    clips['mv' + k] = { keys };
  }
  return { moves, clips, spd: ch.st.spd, jmp: ch.st.jmp, kinds: [ch.sp[0].k, ch.sp[1].k, ch.sp[2].k, ch.su.k] };
}

/* ---------- 효과 ---------- */
const starTex = tex((g, s) => { g.translate(s / 2, s / 2); g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2, r = i % 2 ? s * 0.12 : s * (0.3 + (i % 4 ? 0.1 : 0.18)); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); });
const ringTex = tex((g, s) => { g.strokeStyle = '#fff'; g.lineWidth = s * 0.07; g.beginPath(); g.arc(s / 2, s / 2, s * 0.4, 0, 7); g.stroke(); });
const glowTex = tex((g, s) => { const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, s, s); });
const fx = [];
function addFx(obj, life, upd) { scene.add(obj); fx.push({ obj, life, t: 0, upd }); }
const add2 = (m, extra = {}) => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, ...extra, color: m });
function spark(x, y, color, big) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex, color, blending: THREE.AdditiveBlending, depthTest: false, transparent: true }));
  s.position.set(x, y, 0.8); s.material.rotation = Math.random() * 6;
  const r = new THREE.Sprite(new THREE.SpriteMaterial({ map: ringTex, color: 0xffffff, depthTest: false, transparent: true })); r.position.copy(s.position);
  const k = big ? 1.6 : 1;
  addFx(s, 12, (o, t) => { const st = Math.floor(t / 2); o.scale.setScalar(k * [1.2, 1.8, 1.6, 1.2, 0.8, 0.4][st]); o.material.opacity = 1 - st / 6; });
  addFx(r, 10, (o, t) => { const st = Math.floor(t / 2); o.scale.setScalar(k * (0.6 + st * 0.5)); o.material.opacity = 1 - st / 5; });
}
function guardFx(x, y) { const g = new THREE.Mesh(new THREE.CircleGeometry(0.55, 6), add2(0x7ad7ff, { opacity: 0.7, depthTest: false })); g.position.set(x, y, 0.8); addFx(g, 10, (o, t) => { const st = Math.floor(t / 2); o.scale.setScalar(1 + st * 0.15); o.material.opacity = 0.7 - st * 0.14; }); }
function slash(f, [rad, a0, a1, y], thin) {
  const len = (a1 - a0) * R, g = new THREE.Group(), col = f.ch.fx;
  const n = thin ? 3 : 1;
  for (let i = 0; i < n; i++) {
    const r0 = thin ? rad * (0.75 + i * 0.1) : rad * 0.55, r1 = thin ? r0 + rad * 0.05 : rad;
    g.add(new THREE.Mesh(new THREE.RingGeometry(r0, r1, 24, 1, Math.min(a0, a1) * R, Math.abs(len)), add2(col)));
    if (!thin) g.add(new THREE.Mesh(new THREE.RingGeometry(rad * 0.8, rad * 0.97, 24, 1, Math.min(a0, a1) * R, Math.abs(len)), add2(0xffffff)));
  }
  g.position.set(f.x + f.face * 0.25, f.y + y * f.ch.h, 0.5); g.scale.set(f.face * f.ch.h, f.ch.h, 1);
  addFx(g, 9, (o, t) => { const st = Math.floor(t / 3); g.children.forEach((c, i) => c.material.opacity = ([0.95, 0.6, 0.25][st] ?? 0) * (i % 2 && !thin ? 1.05 : 1)); o.scale.y = f.ch.h * (1 + st * 0.06); });
}
function ghost(f, color) {
  const g = SkeletonUtils.clone(f.rig.root);
  const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.5, depthWrite: false });
  g.traverse(o => { if (o.isMesh) { if (isOutline(o.material)) o.visible = false; else o.material = m; } });
  addFx(g, 15, (o, t) => { m.opacity = 0.5 - Math.floor(t / 3) * 0.1; });
}
function burstFx(x, y, col, r) {
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.6, 1, 32), add2(col, { opacity: 0.9 }));
  ring.position.set(x, y, 0.6);
  const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: col, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); gl.position.set(x, y, 0.7);
  addFx(ring, 18, (o, t) => { const st = Math.floor(t / 2); o.scale.setScalar(r * (0.3 + st * 0.13)); o.material.opacity = 0.9 - st * 0.1; });
  addFx(gl, 18, (o, t) => { const st = Math.floor(t / 2); o.scale.setScalar(r * 2.2 * (0.5 + st * 0.1)); o.material.opacity = 1 - st * 0.11; });
}
function tag(text, x, y) {
  const v = new THREE.Vector3(x, y, 0).project(camera), d = document.createElement('div');
  d.className = 'tag'; d.textContent = text; d.style.left = (v.x + 1) / 2 * innerWidth + 'px'; d.style.top = (1 - v.y) / 2 * innerHeight + 'px';
  $('hud').appendChild(d); setTimeout(() => d.remove(), 700);
}

/* ---------- 소리 ---------- */
let ac = null, noiseBuf = null;
function au() { if (!ac) { try { ac = new AudioContext(); } catch (e) { ac = false; } } if (ac && ac.state === 'suspended') ac.resume(); return ac || null; }
function sfx(type) {
  const a = au(); if (!a) return; const t = a.currentTime;
  if (!noiseBuf) { noiseBuf = a.createBuffer(1, a.sampleRate * 0.4, a.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const out = a.createGain(); out.gain.value = 0.8; out.connect(a.destination);
  const noise = (dur, f0, f1, q = 1, vol = 0.4) => { const n = a.createBufferSource(); n.buffer = noiseBuf; const bq = a.createBiquadFilter(); bq.type = 'bandpass'; bq.Q.value = q; bq.frequency.setValueAtTime(f0, t); bq.frequency.exponentialRampToValueAtTime(f1, t + dur); const g = a.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); n.connect(bq).connect(g).connect(out); n.start(t); n.stop(t + dur); };
  const tone = (dur, f0, f1, typ = 'sine', vol = 0.4) => { const o = a.createOscillator(); o.type = typ; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); const g = a.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g).connect(out); o.start(t); o.stop(t + dur); };
  if (type === 'hit') { noise(0.14, 2500, 300, 0.8, 0.5); tone(0.16, 160, 45, 'sine', 0.6); }
  else if (type === 'heavy') { noise(0.25, 3000, 200, 0.6, 0.6); tone(0.3, 120, 30, 'triangle', 0.7); }
  else if (type === 'block') { tone(0.08, 1400, 900, 'square', 0.12); noise(0.06, 5000, 3000, 2, 0.25); }
  else if (type === 'swing') noise(0.14, 800, 4000, 1.5, 0.18);
  else if (type === 'shot') { tone(0.18, 900, 300, 'square', 0.1); noise(0.12, 2000, 6000, 2, 0.15); }
  else if (type === 'super') { tone(0.6, 220, 880, 'sawtooth', 0.15); tone(0.6, 330, 1320, 'square', 0.08); }
  else if (type === 'ko') { tone(0.9, 90, 25, 'triangle', 0.8); noise(0.6, 1500, 100, 0.5, 0.5); }
  else if (type === 'ui') tone(0.06, 700, 900, 'square', 0.08);
  else if (type === 'ok') { tone(0.12, 600, 1200, 'square', 0.1); }
}

/* ---------- 입력 ---------- */
const keys = {}, KM = [
  { l: ['KeyA'], r: ['KeyD'], u: ['KeyW'], d: ['KeyS'], P: ['KeyJ'], K: ['KeyK'], S: ['KeyL'] },
  { l: ['ArrowLeft'], r: ['ArrowRight'], u: ['ArrowUp'], d: ['ArrowDown'], P: ['Numpad1', 'Comma'], K: ['Numpad2', 'Period'], S: ['Numpad3', 'Slash'] }
];
const touch = { l: 0, r: 0, u: 0, d: 0, P: 0, K: 0, S: 0, X: 0 };
function readKeys(i) { const m = KM[i], o = {}; for (const k in m) o[k] = m[k].some(c => keys[c]) ? 1 : 0; if (i === 0) for (const k in touch) o[k] = (o[k] || 0) | touch[k]; return o; }
addEventListener('keydown', e => {
  if (e.repeat) { if (/Arrow|Space/.test(e.code)) e.preventDefault(); return; }
  keys[e.code] = 1; if (/Arrow|Space|Slash|Tab/.test(e.code)) e.preventDefault();
  au(); uiKey(e.code);
});
addEventListener('keyup', e => { keys[e.code] = 0; });
addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });
if ('ontouchstart' in window || navigator.maxTouchPoints > 0) document.body.classList.add('touch');
{
  const st = $('stick'), kn = $('knob'); let id = null;
  const mv = e => { for (const t of e.changedTouches) if (t.identifier === id) { const r = st.getBoundingClientRect(); let dx = t.clientX - r.left - r.width / 2, dy = t.clientY - r.top - r.height / 2; const L = Math.hypot(dx, dy), m = Math.min(L, 50); if (L > 0) { dx = dx / L * m; dy = dy / L * m; } kn.style.transform = `translate(${dx}px,${dy}px)`; touch.l = dx < -18 ? 1 : 0; touch.r = dx > 18 ? 1 : 0; touch.u = dy < -22 ? 1 : 0; touch.d = dy > 22 ? 1 : 0; } e.preventDefault(); };
  st.addEventListener('touchstart', e => { id = e.changedTouches[0].identifier; mv(e); au(); }, { passive: false });
  st.addEventListener('touchmove', mv, { passive: false });
  const end = e => { for (const t of e.changedTouches) if (t.identifier === id) { id = null; kn.style.transform = ''; touch.l = touch.r = touch.u = touch.d = 0; } };
  st.addEventListener('touchend', end); st.addEventListener('touchcancel', end);
  for (const b of document.querySelectorAll('#tb b')) {
    b.addEventListener('touchstart', e => { touch[b.dataset.k] = 1; e.preventDefault(); au(); }, { passive: false });
    b.addEventListener('touchend', () => { touch[b.dataset.k] = 0; });
  }
}

/* ---------- 스테이지 ---------- */
scene.add(new THREE.AmbientLight(0xffffff, 1)); const amb = scene.children[scene.children.length - 1];
const sunL = new THREE.DirectionalLight(0xffffff, 2.2); sunL.position.set(-4, 7, 9); scene.add(sunL);
const shadowM = new THREE.MeshBasicMaterial({ color: 0x2a1530, transparent: true, opacity: 0.45, depthWrite: false });
let stage = null;
function setStage(i) {
  if (stage) { scene.remove(stage.group); stage.group.traverse(o => { o.geometry?.dispose(); }); }
  const S = STAGES[i];
  stage = buildStage(i, { THREE, toon, part, tex, glowTex, outlineMat }); stage.i = i; scene.add(stage.group);
  scene.background = tex((g, s) => { const gr = g.createLinearGradient(0, 0, 0, s); S.sky.forEach((c, k) => gr.addColorStop([0, 0.45, 0.78, 1][k], c)); g.fillStyle = gr; g.fillRect(0, 0, s, s); }, 256);
  scene.fog = new THREE.Fog(S.fog, 24, 90);
  amb.color.setHex(S.amb[0]); amb.intensity = S.amb[1]; sunL.color.setHex(S.sun[0]); sunL.intensity = S.sun[1]; RIM.value.setHex(S.rim);
}

/* ---------- 모델 (.glb) ---------- */
const ALIAS = { hips: ['hips', 'pelvis'], spine: ['spine', 'abdomen', 'spine01'], chest: ['chest', 'upperchest', 'spine2', 'spine1', 'spine02'], head: ['head'] };
for (const [K, s, w] of [['F', 'r', 'right'], ['B', 'l', 'left']]) Object.assign(ALIAS, {
  ['ua' + K]: ['upperarm' + s, w + 'arm', w + 'upperarm', 'arm' + s, 'upperarm' + w], ['fa' + K]: ['forearm' + s, w + 'forearm', 'lowerarm' + s, w + 'lowerarm'], ['hd' + K]: ['hand' + s, w + 'hand'],
  ['th' + K]: ['thigh' + s, w + 'upleg', 'upleg' + s, 'upperleg' + s, w + 'upperleg', 'thigh' + w], ['sh' + K]: ['shin' + s, w + 'leg', 'lowerleg' + s, 'calf' + s, w + 'lowerleg', 'leg' + s], ['ft' + K]: ['foot' + s, w + 'foot']
});
const CHAIN = { hips: 'spine', spine: 'chest', chest: 'head', uaF: 'faF', faF: 'hdF', uaB: 'faB', faB: 'hdB', thF: 'shF', shF: 'ftF', thB: 'shB', shB: 'ftB' };
const UP = new THREE.Vector3(0, 1, 0), DOWN = new THREE.Vector3(0, -1, 0);
const m4 = new THREE.Matrix4(), invB = new THREE.Matrix4(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), qW = new THREE.Quaternion().setFromEuler(new THREE.Euler(GRIP, 0, 0)), eu = new THREE.Euler();
const norm = n => n.toLowerCase().replace(/^mixamorig\d*[:_]?/, '').replace(/[^a-z0-9]/g, '');
const bodyQ = (o, out) => { m4.multiplyMatrices(invB, o.matrixWorld).decompose(v2, out, v1); return out; };
const bodyP = (o, out) => o.getWorldPosition(out).applyMatrix4(invB);
const loader = new GLTFLoader(), modelCache = {};
function fetchModel(id) {
  if (!modelCache[id]) modelCache[id] = (async () => {
    let buf = null;
    try { const r = await fetch(asset('models/' + id + '.glb')); if (r.ok) buf = await r.arrayBuffer(); } catch (e) { }
    if (!buf) { const r = await fetch(asset('models/' + id + '.json')); if (!r.ok) throw new Error('모델 없음'); const j = await r.json(); buf = Uint8Array.from(atob(j.glb), c => c.charCodeAt(0)).buffer; }
    return await new Promise((ok, no) => loader.parse(buf, '', ok, no));
  })();
  return modelCache[id];
}
function detachModel(f) {
  const r = f.rig; if (!f.model) return;
  r.body.remove(f.model.scene); r.proxy.forEach(m => m.visible = true);
  const w = r.j.weapon; w.visible = !(f.ch.arch === 'fist' || f.ch.arch === 'claw'); r.j.handF.add(w); w.position.set(0, 0, 0); w.quaternion.copy(qW);
  r.modelMats = []; f.model = null;
}
function attachModel(f, gltf, ownWeapon) {
  const r = f.rig, model = SkeletonUtils.clone(gltf.scene), found = {}, map = {};
  model.traverse(o => { const n = norm(o.name || ''); if (n && !(n in found)) found[n] = o; });
  for (const k in ALIAS) { const a = ALIAS[k].find(n => found[n]); if (a) map[k] = found[a]; }
  const need = ['hips', 'uaF', 'faF', 'uaB', 'faB', 'thF', 'shF', 'thB', 'shB'].filter(k => !map[k]);
  if (need.length) throw new Error('뼈를 찾지 못함: ' + need.join(', '));
  map.spine ||= map.chest; map.chest ||= map.spine;
  detachModel(f);
  model.updateMatrixWorld(true);
  // 키는 몸만으로 잼 (무기 · 장비 메쉬 '*gear*' 는 빼야 긴 창을 든 캐릭터가 작아지지 않음)
  const box = new THREE.Box3(); let bodyN = 0;
  model.traverse(o => { if (o.isMesh && !/gear/i.test(o.name || '') && !/gear/i.test(o.parent?.name || '')) { box.expandByObject(o); bodyN++; } });
  if (!bodyN) box.setFromObject(model);
  const size = box.getSize(v1), s = 1.85 / size.y;
  model.scale.setScalar(s); model.position.set(-(box.min.x + box.max.x) / 2 * s, -box.min.y * s, -(box.min.z + box.max.z) / 2 * s);
  const mats = [], meshes = [], cache = new Map(); let hasWeapon = !!ownWeapon;
  model.traverse(o => { if (o.isMesh) meshes.push(o); if (/weapon|sword|katana|blade/i.test(o.name || '')) hasWeapon = true; });
  const W = 0.017 / s;
  for (const o of meshes) {
    const src = Array.isArray(o.material) ? o.material[0] : o.material, nm = src.name || '';
    const decal = nm.startsWith('decal'), glowM = nm.startsWith('glow');
    if (!cache.has(src)) {
      const col = src.color ? src.color.getHex() : 0xffffff;
      const t = decal ? new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 })
        : glowM ? new THREE.MeshBasicMaterial({ color: col })
          : toon(col, { map: src.map || null, transparent: src.transparent, alphaTest: src.alphaTest || 0, side: src.side }, true);
      cache.set(src, t); if (t.isMeshToonMaterial) mats.push(t);
    }
    o.material = cache.get(src); o.frustumCulled = false;
    if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals();
    if (decal) continue;
    if (o.isSkinnedMesh) {
      const ol = new THREE.SkinnedMesh(o.geometry, outlineSkin(W)); ol.material.userData.outline = 1;
      ol.position.copy(o.position); ol.quaternion.copy(o.quaternion); ol.scale.copy(o.scale); ol.frustumCulled = false;
      o.parent.add(ol); ol.bind(o.skeleton, o.bindMatrix); ol.bindMode = o.bindMode;
    } else { const om = outlineMat.clone(); om.uniforms.w.value = W; om.userData.outline = 1; o.add(new THREE.Mesh(o.geometry, om)); }
  }
  r.root.updateMatrixWorld(true); r.body.add(model); model.updateMatrixWorld(true);
  invB.copy(r.body.matrixWorld).invert();
  const rest = {};
  for (const k of JN) {
    const b = map[k]; if (!b || (k === 'spine' && b === map.chest)) continue;
    const base = bodyQ(b, new THREE.Quaternion()), c = map[CHAIN[k]];
    if (c && c !== b) { const d = bodyP(c, new THREE.Vector3()).sub(bodyP(b, new THREE.Vector3())).normalize(); base.premultiply(q1.setFromUnitVectors(d, /^(hips|spine|chest)$/.test(k) ? UP : DOWN)); }
    rest[k] = { bone: b, base };
  }
  const sway = []; model.traverse(o => { const m = /^sway_(.+)_(\d+)$/.exec(o.name || ''); if (o.isBone && m) sway.push({ b: o, i: +m[2], ph: (m[1].length * 1.7) % 6, q: o.quaternion.clone() }); });
  r.proxy.forEach(m => m.visible = false);
  if (hasWeapon) r.j.weapon.visible = false; else { r.body.add(r.j.weapon); r.j.weapon.visible = true; }
  r.modelMats = mats;
  f.model = { scene: model, map, rest, hasWeapon, sway, ground: [map.ftF || map.shF, map.ftB || map.shB, map.head || map.chest, map.hips] };
}
function retarget(f) {
  const r = f.rig, M = f.model;
  r.root.updateMatrixWorld(true); invB.copy(r.body.matrixWorld).invert();
  for (const k of JN) {
    const e = M.rest[k]; if (!e) continue;
    bodyQ(r.j[k], q1).multiply(e.base);
    e.bone.parent.updateWorldMatrix(true, false);
    e.bone.quaternion.copy(bodyQ(e.bone.parent, q2).invert().multiply(q1));
  }
  // 흔들리는 뼈 (망토 · 편모 · 머리채): 2프레임마다 바뀌는 스텝 흔들림 + 이동 반동
  const step = Math.floor(game.F / 4), lag = Math.max(-0.5, Math.min(0.5, -f.vx * f.face * 5)) + (f.air ? 0.25 : 0);
  for (const s of M.sway) {
    const a = (Math.sin(step * 0.8 + s.ph + s.i * 0.9) * 0.1 + lag * 0.35) * (1 + s.i * 0.35);
    s.b.quaternion.copy(s.q).multiply(q2.setFromEuler(eu.set(a, 0, a * 0.4)));
  }
  if (!M.hasWeapon) {
    const hand = M.map.hdF || M.map.faF; hand.updateWorldMatrix(true, false);
    bodyP(hand, r.j.weapon.position); bodyQ(r.j.handF, r.j.weapon.quaternion).multiply(qW);
  }
}

/* ---------- 파이터 ---------- */
const GRAV = 0.0115, WALL = 7.6, tv = new THREE.Vector3();
class Fighter {
  constructor(i, ci) {
    this.i = i; this.meter = 0;
    this.shadow = new THREE.Mesh(new THREE.CircleGeometry(0.5, 20), shadowM); this.shadow.rotation.x = -Math.PI / 2; this.shadow.position.y = 0.01; scene.add(this.shadow);
    this.setChar(ci);
  }
  setChar(ci) {
    if (this.rig) { scene.remove(this.rig.root); }
    this.ci = ci; this.ch = ROSTER[ci]; this.kit = buildKit(this.ch); this.model = null; this.loadId = (this.loadId || 0) + 1;
    this.rig = buildRig(this.ch); scene.add(this.rig.root);
    this.maxHp = this.ch.st.hp; this.reset();
  }
  reset() {
    Object.assign(this, { x: this.i ? 2.3 : -2.3, y: 0, vx: 0, vy: 0, face: this.i ? -1 : 1, hp: this.maxHp, lag: this.maxHp, lagWait: 0, st: 'idle', t: 0, mv: null, mk: '', stun: 0, kd: 0, inv: 0, combo: 0, scale: 1, juggle: 0, hist: [], buf: { P: 0, K: 0, S: 0 }, prev: {}, dir: 5, flash: 0, hitDone: 0, lastHit: -99, connected: 0, clip: null, ct: 0, buff: 0, hidden: 0, armorUsed: 0 });
    this.setClip('idle');
  }
  get air() { return this.y > 0.001 || this.vy > 0; }
  setClip(n, force) { if (this.clip !== n || force) { this.clip = n; this.ct = 0; } }
  hurt() {
    const w = 0.36 * (0.7 + this.ch.h * 0.3), H = this.ch.h;
    if (this.st === 'down' || this.hidden) return null;
    if (this.air) return [this.x - w, this.x + w, this.y + 0.3, this.y + 1.8 * H];
    const low = this.st === 'crouch' || (this.st === 'block' && this.clip === 'cblock') || (this.mv && this.mv.cr);
    return [this.x - w, this.x + w, 0, (low ? 1.2 : 1.9) * H];
  }
}
async function loadModel(f) {
  const id = f.loadId;
  try { const g = await fetchModel(f.ch.id); if (id === f.loadId) attachModel(f, g, true); return true; }
  catch (e) { console.warn(e); return false; }
}

/* ---------- 게임 상태 ---------- */
const game = { mode: 'menu', screen: 'menu', vs: 'cpu', F: 0, stop: 0, round: 1, wins: [0, 0], timer: 99, phase: 'intro', pt: 0, shake: 0, flashT: 0, slow: 0, paused: false, pick: [0, 10], stageI: 0, cdmg: 0, maxc: 0, lastDmg: 0 };
const fs = [new Fighter(0, 0), new Fighter(1, 10)];
const ents = [];
setStage(0);

function motion(f, seq, win) {
  let i = seq.length - 1;
  for (let k = f.hist.length - 1; k >= 0; k--) { const h = f.hist[k]; if (game.F - h.t > win) break; if (h.d === seq[i] && --i < 0) return true; }
  return false;
}
function readInput(f, inp) {
  const h = inp.r - inp.l, v = inp.u - inp.d, dir = 5 + h * f.face + v * 3;
  if (!f.hist.length || f.hist[f.hist.length - 1].d !== dir) { f.hist.push({ d: dir, t: game.F }); if (f.hist.length > 32) f.hist.shift(); }
  for (const b of 'PKS') { if (inp[b] && !f.prev[b]) f.buf[b] = 6; else if (f.buf[b] > 0) f.buf[b]--; f.prev[b] = inp[b]; }
  if (inp.X && !f.prev.X) { const t = game.F - 3; f.hist.push({ d: 2, t }, { d: 3, t }, { d: 6, t: game.F }); if (f.meter >= 50) f.hist.push({ d: 2, t: game.F }, { d: 3, t: game.F }, { d: 6, t: game.F }); f.buf.S = 6; }
  f.prev.X = inp.X; f.dir = dir;
}
function pick(f) {
  const b = f.buf, air = f.air, cr = f.dir <= 3;
  if (b.S && !air) {
    if (f.meter >= 50 && motion(f, [2, 3, 6, 2, 3, 6], 36)) return 'su';
    if (motion(f, [6, 2, 3], 18)) return 's2';
    if (motion(f, [2, 3, 6], 16)) return 's1';
  }
  if (b.K && !air && motion(f, [2, 1, 4], 16)) return 's3';
  if (b.S) return air ? 'jS' : cr ? '2S' : '5S';
  if (b.K) return air ? 'jK' : cr ? '2K' : '5K';
  if (b.P) return air ? 'jP' : cr ? '2P' : '5P';
  return null;
}
function startMove(f, k) {
  const m = f.kit.moves[k]; f.buf = { P: 0, K: 0, S: 0 };
  f.st = 'attack'; f.mv = m; f.mk = k; f.t = 0; f.hitDone = 0; f.connected = 0; f.lastHit = -99; f.armorUsed = 0;
  f.setClip('mv' + k, true);
  if (m.inv) f.inv = m.inv;
  if (!m.air) f.vx = 0;
  if (m.cost) { f.meter -= m.cost; game.stop = 34; game.flashT = 34; $('cutt').textContent = f.ch.name + ' · ' + m.name; $('cut').style.setProperty('--cc', hex(f.ch.fx)); sfx('super'); }
  else if (m.fx || m.lv >= 3) sfx('swing');
  tutEvent('move', f, k);
}
function toIdle(f) { f.st = 'idle'; f.mv = null; f.stun = 0; f.kd = 0; f.juggle = 0; f.hidden = 0; f.setClip('idle'); }
function neutral(f) {
  const K = f.kit;
  if (!f.air) {
    if (game.phase === 'fight') { const k = pick(f); if (k) return startMove(f, k); }
    const h = f.hist, n = h.length;
    if (n >= 3 && h[n - 1].t === game.F && h[n - 2].d === 5 && game.F - h[n - 3].t < 14) {
      if (h[n - 1].d === 6 && h[n - 3].d === 6) { f.st = 'dash'; f.t = 0; f.setClip('dash'); tutEvent('dash', f); return; }
      if (h[n - 1].d === 4 && h[n - 3].d === 4) { f.st = 'bdash'; f.t = 0; f.vy = 0.1; f.vx = -0.13 * f.face; f.inv = 7; f.setClip('bdash'); tutEvent('bdash', f); return; }
    }
    const d = f.dir;
    if (d >= 7) { f.st = 'jump'; f.vy = 0.235 * Math.sqrt(K.jmp); f.vx = d === 9 ? 0.075 * f.face * K.spd : d === 7 ? -0.065 * f.face : 0; f.setClip('jump'); tutEvent('jump', f); return; }
    if (d <= 3) { f.st = 'crouch'; f.vx = 0; f.setClip('crouch'); tutEvent('crouch', f); return; }
    if (d === 6) { f.st = 'walk'; f.vx = 0.055 * f.face * K.spd * (f.buff ? 1.12 : 1); f.setClip('walkF'); f.meter = Math.min(100, f.meter + 0.03); tutEvent('walkF', f); return; }
    if (d === 4) { f.st = 'walk'; f.vx = -0.042 * f.face * K.spd; f.setClip('walkB'); tutEvent('walkB', f); return; }
    f.st = 'idle'; f.vx = 0; f.setClip('idle');
  } else {
    if (game.phase === 'fight') { const k = pick(f); if (k) return startMove(f, k); }
    f.setClip(f.vy > 0 ? 'jump' : 'fall');
  }
}
function rectOf(f, hb) { const cx = f.x + f.face * hb[0]; return [cx - hb[2] / 2, cx + hb[2] / 2, f.y + hb[1] - hb[3] / 2, f.y + hb[1] + hb[3] / 2]; }
const overlap = (a, b) => a && b && a[0] < b[1] && a[1] > b[0] && a[2] < b[3] && a[3] > b[2];
function canBlock(o, g) {
  if (!['idle', 'walk', 'crouch', 'block', 'jump'].includes(o.st)) return false;
  if (o.autoGuard) { if (g === 'low' && !o.air) o.dir = 1; else if (g === 'high' || o.air) o.dir = 4; else o.dir = o.dir === 1 ? 1 : 4; return true; }
  const back = o.dir === 4 || o.dir === 1 || o.dir === 7;
  if (!back) return false;
  if (o.air) return true;
  if (g === 'low') return o.dir === 1;
  if (g === 'high') return o.dir !== 1;
  return true;
}
// 반환: 'block' | 'hit' | 'armor' | 'counter' | 'reflect'
function applyHit(face, o, m, rect, attacker, opt = {}) {
  const hr = o.hurt(); if (!hr) return null;
  const px = (Math.max(rect[0], hr[0]) + Math.min(rect[1], hr[1])) / 2, py = (Math.max(rect[2], hr[2]) + Math.min(rect[3], hr[3])) / 2;
  // 반격 자세
  const om = o.st === 'attack' && o.mv;
  if (om && om.counter && o.t >= om.counter[0] && o.t <= om.counter[1] && !m.grab && !(m.cost && !opt.proj)) {
    if (opt.proj && om.reflect) return 'reflect';
    spark(px, py, 0xffffff, true); sfx('heavy'); tag('반격!', px, py + 0.6); game.stop = Math.max(game.stop, 10);
    if (attacker && !opt.proj) { attacker.st = 'hit'; attacker.stun = 26; attacker.mv = null; attacker.setClip('hurt', true); attacker.vx = 0; }
    if (o.kit.moves.cf && !opt.proj) startMove(o, 'cf'); else if (om.reflect) { o.t = om.counter[1]; }
    return 'counter';
  }
  if (!m.grab && !m.unb && canBlock(o, m.g)) {
    o.st = 'block'; o.stun = m.bs || 10; o.vx = face * m.kb[0] * 0.8; o.mv = null; o.setClip(o.dir === 1 && !o.air ? 'cblock' : 'block', true);
    if (Math.abs(o.x) > WALL - 0.3 && attacker && !opt.proj) attacker.vx = -face * 0.08;
    guardFx(px, py); sfx('block'); game.stop = Math.max(game.stop, (m.stop || 6) - 3);
    if (m.lv >= 4) { const chip = Math.round(m.dmg * 0.12); o.hp = Math.max(1, o.hp - chip); }
    if (attacker) attacker.meter = Math.min(100, attacker.meter + 2); o.meter = Math.min(100, o.meter + 3);
    tutEvent('block', o, m.g);
    return 'block';
  }
  const powK = attacker?.buff ? 1.2 : 1;
  // 장갑 (한 번은 맞아도 버팀)
  if (om && om.armor && o.t <= om.s + om.a && !o.armorUsed && !m.grab && !m.cost) {
    o.armorUsed = 1; const d = Math.round(m.dmg * 0.5 * powK); o.hp = Math.max(1, o.hp - d); o.flash = 3; o.lagWait = 30;
    spark(px, py, 0xffd23f, false); sfx('block'); tag('아머', px, py + 0.5); game.stop = Math.max(game.stop, 6); return 'armor';
  }
  const counter = o.st === 'attack' && o.mv && o.t <= o.mv.s + o.mv.a;
  const dmg = Math.max(1, Math.round(m.dmg * o.scale * (counter ? 1.25 : 1) * powK));
  if (o.combo === 0) game.cdmg = 0;
  o.hp = Math.max(0, o.hp - dmg); o.lagWait = 30; o.scale = Math.max(0.3, o.scale - (m.multi ? 0.04 : 0.09));
  game.cdmg += dmg; game.lastDmg = dmg; game.maxc = Math.max(game.maxc, game.cdmg);
  o.combo++; o.st = 'hit'; o.stun = (m.hs || 14) + (counter ? 8 : 0); o.mv = null; o.flash = 4; o.hidden = 0;
  o.kd = o.kd || m.kd || o.hp <= 0 ? 1 : 0;
  o.vx = face * m.kb[0];
  if (m.launch || o.air || o.hp <= 0) { o.juggle++; o.vy = Math.max(0.09, (m.kb[1] || 0.1) * Math.max(0.55, 1 - o.juggle * 0.08)); o.y = Math.max(o.y, 0.01); }
  o.setClip(o.air ? 'hurtAir' : 'hurt', true);
  const col = attacker ? attacker.ch.fx : 0xffaa33;
  spark(px, py, col, m.lv >= 3 || counter);
  if (m.grab) { burstFx(px, py, col, 1.6); for (let k = 0; k < 3; k++) setTimeout(() => spark(px + (Math.random() - 0.5), py + (Math.random() - 0.5), col, true), k * 120); }
  sfx(m.dmg >= 55 || counter ? 'heavy' : 'hit');
  game.stop = Math.max(game.stop, (m.stop || 6) + (counter ? 5 : 0)); game.shake = m.dmg >= 55 ? 0.18 : 0.08;
  if (attacker) attacker.meter = Math.min(100, attacker.meter + (m.multi ? 2 : 4));
  o.meter = Math.min(100, o.meter + 2);
  if (counter) tag('카운터!', px, py + 0.6);
  if (attacker) tutEvent('hit', attacker, attacker.mk, o);
  if (o.hp <= 0 && game.phase === 'fight') { if (game.mode === 'play') ko(o); else o.hp = 1; }
  return 'hit';
}
function teleport(f, o, to) {
  ghost(f, f.ch.fx);
  let x = to === 'behind' ? o.x + Math.sign(o.x - f.x || f.face) * 1.0 : to === 'back' ? f.x - f.face * 3.2 : o.x - Math.sign(o.x - f.x || f.face) * 1.0;
  if (Math.abs(x) > WALL) x = to === 'behind' ? o.x - Math.sign(o.x - f.x || f.face) * 1.0 : Math.sign(x) * WALL;
  f.x = Math.max(-WALL, Math.min(WALL, x)); f.y = 0; f.vy = 0; f.vx = 0;
  if (Math.abs(o.x - f.x) > 0.05) f.face = Math.sign(o.x - f.x);
  spark(f.x, 1.1, f.ch.fx, true);
}
function runMove(f, o) {
  const m = f.mv, t = f.t;
  if (m.vel) for (const [t0, t1, vx] of m.vel) { if (t === t0 || (t > t0 && t <= t1)) f.vx = vx * f.face; else if (t === t1 + 1) f.vx *= 0.4; }
  if (m.jump && t === m.jump[0]) { f.vx = m.jump[1] * f.face; f.vy = m.jump[2]; f.y = Math.max(f.y, 0.01); }
  if (m.dive && t === m.dive[0]) { f.vx = m.dive[1] * f.face; f.vy = m.dive[2]; }
  if (m.hide) f.hidden = t >= m.hide[0] && t < m.hide[1] ? 1 : 0;
  if (m.hide && t === m.hide[0]) f.inv = Math.max(f.inv, m.hide[1] - m.hide[0] + 2);
  if (m.tp && t === m.tp.t) teleport(f, o, m.tp.to);
  if (m.ghost && t % 3 === 0 && t >= m.s - 2 && t <= m.s + m.a && !f.hidden) ghost(f, f.ch.fx);
  if (m.fx && (t === m.s + 1 || (m.fxEvery && t > m.s && (t - m.s) % m.fxEvery === 1 && t <= m.s + m.a))) slash(f, m.fx, m.claw);
  if (m.spawn && t === m.s + 1) spawn(f, o, m.spawn);
  if (m.buff && t === m.s + 1) { f.buff = m.buff; burstFx(f.x, 1.2, f.ch.fx, 1.2); tag('강화!', f.x, 2.4); sfx('super'); }
  if (m.beam && t === m.s + 1) beamFx(f, m);
  if (m.burst && t === m.s + 1) { burstFx(f.x, f.y + 1.1, f.ch.fx, m.hb[2] / 2); game.shake = 0.25; }
  if (m.hb && t > m.s && t <= m.s + m.a) {
    const ready = !f.hitDone || (m.multi && t - f.lastHit >= m.multi);
    const r = m.hb[0] === 0 ? [f.x - m.hb[2] / 2, f.x + m.hb[2] / 2, f.y + m.hb[1] - m.hb[3] / 2, f.y + m.hb[1] + m.hb[3] / 2] : rectOf(f, m.hb);
    const grabOk = !m.grab || (!o.air && !['hit', 'down', 'wake'].includes(o.st));
    if (ready && grabOk && o.inv <= 0 && !o.hidden && overlap(r, o.hurt())) {
      const last = m.final && (t + m.multi > m.s + m.a);
      const spec = last ? { ...m, ...m.final } : m;
      f.hitDone = 1; f.lastHit = t; f.connected = 1;
      const face = m.hb[0] === 0 ? Math.sign(o.x - f.x) || f.face : f.face;
      const res = applyHit(face, o, spec, r, f);
      if (res === 'counter') return;
    }
  }
  if (m.dive && t > m.dive[0] && !f.air) { f.vx = 0; f.t = Math.max(f.t, m.s + m.a); f.st = 'attack'; game.shake = 0.1; }
  // 캔슬 (개틀링 · 필살기)
  if (f.connected && t > m.s && game.phase === 'fight') {
    const k = pick(f);
    if (k) { const n = f.kit.moves[k]; if (n.lv > m.lv && !!n.air === !!m.air && (n.sp || m.lv < 3)) return startMove(f, k); }
  }
  if (m.air && !f.air && t > 2) { f.st = 'land'; f.t = 0; f.mv = null; f.setClip('land'); return; }
  if (t > m.s + m.a + m.r) { f.hidden = 0; if (f.air) { f.st = 'jump'; f.mv = null; f.setClip('fall'); } else toIdle(f); }
}

/* ---------- 날아가는 것들 (투사체 · 설치 · 기둥 · 낙하) ---------- */
const HIT = (f, dmg, extra = {}) => ({ lv: 4, dmg: Math.round(dmg * f.ch.st.pow), hs: 20, bs: 14, kb: [0.11, 0], stop: 9, ...extra });
function projMesh(look, col, f) {
  const g = new THREE.Group();
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: col, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); glow.scale.setScalar(1.4); g.add(glow);
  const solid = c => toon(c, {}, true);
  if (look === 'ring') { g.add(new THREE.Mesh(new THREE.RingGeometry(0.35, 0.62, 20, 1, -1.2, 2.4), add2(col))); g.add(new THREE.Mesh(new THREE.RingGeometry(0.45, 0.56, 20, 1, -1.1, 2.2), add2(0xffffff))); }
  else if (look === 'orb') { g.add(part(new THREE.SphereGeometry(0.26, 16, 12), solid(col))); const c = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })); c.position.set(0.05, 0.06, 0.2); g.add(c); }
  else if (look === 'spike' || look === 'hook') { const c = part(new THREE.ConeGeometry(0.12, 0.62, 8), solid(look === 'hook' ? 0xd8dcef : col)); c.rotation.z = -Math.PI / 2; g.add(c); if (look === 'hook') { const h = part(new THREE.TorusGeometry(0.14, 0.035, 6, 12, Math.PI), solid(0xd8dcef)); h.position.x = -0.15; g.add(h); } }
  else if (look === 'y') { for (const [a, l] of [[0, 0.42], [0.6, 0.3], [-0.6, 0.3]]) { const b = part(new THREE.CylinderGeometry(0.045, 0.045, l, 6), solid(col)); b.rotation.z = Math.PI / 2 + a; b.position.set(a ? 0.3 : 0.05, a * 0.13, 0); g.add(b); } glow.scale.setScalar(0.9); }
  else if (look === 'disc') { const d = part(new THREE.TorusGeometry(0.3, 0.07, 6, 16), solid(col)); g.add(d); for (let k = 0; k < 8; k++) { const s = part(new THREE.ConeGeometry(0.05, 0.16, 5), solid(0xffd34d)); const a = k / 8 * Math.PI * 2; s.position.set(Math.cos(a) * 0.4, Math.sin(a) * 0.4, 0); s.rotation.z = a - Math.PI / 2; d.add(s); } g.userData.spin = d; }
  return g;
}
function spawn(f, o, s) {
  const col = f.ch.fx, face = f.face; sfx('shot');
  if (s.t === 'proj') {
    for (let k = 0; k < (s.count || 1); k++) {
      const g = projMesh(s.look, col, f); g.scale.x = face; scene.add(g);
      const e = { t: 'proj', f, g, x: f.x + face * 0.8, y: f.y + 1.25 * f.ch.h + (s.count > 1 ? (k - (s.count - 1) / 2) * 0.35 : 0), vx: s.speed * face * (s.count > 1 ? 1 - k * 0.12 : 1), vy: s.arc ? 0.13 + k * 0.03 : 0, grav: s.arc ? 0.0065 : 0, w: 0.7, h: 0.6, life: s.life || (s.back ? 90 : 160), hits: s.hits || 1, gap: 10, last: -99, age: 0, m: HIT(f, s.dmg, s.pull ? { kb: [-0.2, 0], hs: 34 } : {}), back: s.back, pull: s.pull, clash: 1 };
      if (s.pull) { e.line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: 0x1a1020 })); scene.add(e.line); }
      ents.push(e);
    }
  } else if (s.t === 'trap') {
    for (let k = ents.length - 1; k >= 0; k--) if (ents[k].t === 'trap' && ents[k].f === f) killEnt(k);
    const g = new THREE.Group(); const base = part(new THREE.CylinderGeometry(0.35, 0.45, 0.12, 12), toon(0x2a1a30)); g.add(base);
    for (let k = 0; k < 5; k++) { const sp = part(new THREE.ConeGeometry(0.07, 0.25, 6), toon(col)); const a = k / 5 * Math.PI * 2; sp.position.set(Math.cos(a) * 0.22, 0.15, Math.sin(a) * 0.22); g.add(sp); }
    const lamp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: col, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); lamp.position.y = 0.3; g.add(lamp); g.userData.lamp = lamp;
    scene.add(g); ents.push({ t: 'trap', f, g, x: Math.max(-WALL, Math.min(WALL, f.x + face * 2.4)), y: 0.06, vx: 0, vy: 0, grav: 0, w: 1.0, h: 0.7, life: 420, hits: 1, gap: 0, last: -99, age: 0, arm: 20, m: HIT(f, s.dmg, { launch: 1, kd: 1, kb: [0.05, 0.24], hs: 30, g: 'low' }) });
  } else if (s.t === 'wave') {
    const g = new THREE.Group(); for (let k = 0; k < 3; k++) { const c = part(new THREE.ConeGeometry(0.16, 0.6 + k * 0.15, 6), toon(col)); c.position.set(-k * 0.28, (0.6 + k * 0.15) / 2, 0); g.add(c); } g.scale.x = face; scene.add(g);
    ents.push({ t: 'wave', f, g, x: f.x + face * 0.8, y: 0, vx: s.speed * face, vy: 0, grav: 0, w: 0.8, h: 0.8, life: 120, hits: 1, gap: 0, last: -99, age: 0, m: HIT(f, s.dmg, { g: 'low', kd: 1, launch: 1, kb: [0.06, 0.16] }), clash: 1 });
  } else if (s.t === 'pillar') {
    for (let k = 0; k < s.n; k++) {
      const x = Math.max(-WALL, Math.min(WALL, o.x + (k - (s.n - 1) / 2) * 1.3 + (s.n > 1 ? o.vx * 10 : 0)));
      const g = new THREE.Group(); const warn = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.5, 20), add2(col, { opacity: 0.8 })); warn.rotation.x = -Math.PI / 2; warn.position.y = 0.03; g.add(warn);
      const col2 = part(new THREE.CylinderGeometry(0.28, 0.42, 2.6, 10), toon(col, {}, true)); col2.position.y = 1.3; col2.visible = false; g.add(col2);
      for (let j = 0; j < 4; j++) { const sp = part(new THREE.ConeGeometry(0.1, 0.4, 6), toon(0xffffff)); sp.position.set(Math.cos(j * 1.6) * 0.3, 2.6, Math.sin(j * 1.6) * 0.3); col2.add(sp); }
      g.userData.col = col2; g.userData.warn = warn; scene.add(g);
      ents.push({ t: 'pillar', f, g, x, y: 0, vx: 0, vy: 0, grav: 0, w: 0.8, h: 2.6, life: 46 + k * 6, delay: 22 + k * 6, hits: 1, gap: 0, last: -99, age: 0, m: HIT(f, s.dmg, { launch: 1, kd: 1, kb: [0.02, 0.27], hs: 30, stop: 11 }) });
    }
  } else if (s.t === 'rain') {
    for (let k = 0; k < s.n; k++) {
      const g = projMesh(s.big ? 'orb' : 'spike', col, f); if (!s.big) g.rotation.z = -Math.PI / 2; else g.scale.setScalar(1.5); scene.add(g);
      const x = Math.max(-WALL, Math.min(WALL, o.x + (k - (s.n - 1) / 2) * (s.sup ? 0.6 : 1.0) + (Math.random() - 0.5) * 0.3));
      ents.push({ t: 'rain', f, g, x, y: 8 + k * 0.8, vx: 0, vy: -0.2, grav: 0, w: 0.9, h: 0.7, life: 120, delay: k * 5, hits: 1, gap: 0, last: -99, age: 0, m: HIT(f, s.dmg, { g: 'high', kb: [0.04, 0.05], hs: 18 }) });
    }
  }
}
function killEnt(i) { const e = ents[i]; scene.remove(e.g); if (e.line) scene.remove(e.line); ents.splice(i, 1); }
function stepEnts() {
  for (let i = ents.length - 1; i >= 0; i--) {
    const e = ents[i], o = fs[1 - e.f.i]; e.age++; e.life--;
    if (e.delay && e.age < e.delay) { e.g.position.set(e.x, e.t === 'rain' ? 30 : 0, 0); if (e.g.userData.warn) e.g.userData.warn.scale.setScalar(1 + (Math.floor(e.age / 3) % 2) * 0.3); if (e.life <= 0) killEnt(i); continue; }
    if (e.t === 'pillar' && e.age === (e.delay || 0)) { e.g.userData.col.visible = true; e.g.userData.warn.visible = false; sfx('heavy'); game.shake = 0.1; }
    e.x += e.vx; e.y += e.vy; e.vy -= e.grav;
    if (e.back && e.age === 45) e.vx = -e.vx;
    e.g.position.set(e.x, e.y, e.t === 'trap' || e.t === 'wave' || e.t === 'pillar' ? 0 : 0.3);
    if (e.g.userData.spin) e.g.userData.spin.rotation.z -= 0.35;
    if (e.t === 'proj') e.g.children[0].scale.setScalar(1.3 + (Math.floor(e.age / 4) % 2) * 0.3);
    if (e.t === 'trap') { e.g.userData.lamp.material.opacity = (Math.floor(e.age / 10) % 2) ? 1 : 0.3; e.g.userData.lamp.scale.setScalar(0.6); }
    if (e.t === 'wave') e.g.scale.y = 0.8 + (Math.floor(e.age / 3) % 3) * 0.2;
    if (e.t === 'pillar') { const k = e.age - e.delay; e.g.userData.col.scale.y = Math.min(1, 0.3 + k * 0.25) * (e.life < 8 ? e.life / 8 : 1); }
    if (e.line) { const pos = e.line.geometry.attributes.position; pos.setXYZ(0, e.f.x + e.f.face * 0.5, e.f.y + 1.3 * e.f.ch.h, 0.3); pos.setXYZ(1, e.x, e.y, 0.3); pos.needsUpdate = true; }
    let dead = e.life <= 0 || Math.abs(e.x) > WALL + 4 || (e.t === 'rain' && e.y < 0) || (e.t === 'proj' && e.grav && e.y < 0.1);
    if (e.back && e.age > 50 && Math.abs(e.x - e.f.x) < 0.5) dead = true;
    if ((e.t === 'rain' && e.y < 0) || (e.t === 'proj' && e.grav && e.y < 0.1)) spark(e.x, 0.2, e.f.ch.fx, false);
    const r = e.t === 'trap' ? [e.x - 0.5, e.x + 0.5, 0, 0.6] : e.t === 'wave' || e.t === 'pillar' ? [e.x - e.w / 2, e.x + e.w / 2, 0, e.h] : [e.x - e.w / 2, e.x + e.w / 2, e.y - e.h / 2, e.y + e.h / 2];
    e.rect = r;
    const live = e.t !== 'trap' || e.age > e.arm;
    if (!dead && live && o.inv <= 0 && !o.hidden && e.age - e.last >= e.gap && overlap(r, o.hurt())) {
      const face = e.t === 'trap' || e.t === 'pillar' || e.t === 'rain' ? Math.sign(o.x - e.x) || 1 : Math.sign(e.vx) || e.f.face;
      const res = applyHit(face, o, e.m, r, e.f, { proj: 1 });
      if (res === 'reflect') { e.f = o; e.vx = -e.vx * 1.2; e.g.scale.x *= -1; e.age = 0; e.life = 120; tag('반사!', e.x, e.y + 0.5); }
      else { e.last = e.age; e.hits--; if (res === 'hit') e.f.connected = 1; if (e.hits <= 0) dead = true; }
    }
    if (e.clash) for (const q of ents) if (!dead && q !== e && q.clash && q.f !== e.f && Math.abs(q.x - e.x) < 0.6 && Math.abs(q.y - e.y) < 0.8) { spark((e.x + q.x) / 2, e.y, 0xffffff, true); q.life = 0; dead = true; }
    if (dead) killEnt(i);
  }
}
function beamFx(f, m) {
  const g = new THREE.Group(), col = f.ch.fx, len = m.hb[2];
  const outer = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, len, 16, 1, true), add2(col, { opacity: 0.85 })); outer.rotation.z = Math.PI / 2; outer.position.x = len / 2;
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, len, 12), add2(0xffffff)); core.rotation.z = Math.PI / 2; core.position.x = len / 2;
  const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: col, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); gl.scale.setScalar(2.2);
  g.add(outer, core, gl); g.scale.x = f.face;
  const x0 = m.hb[0] - len / 2;
  addFx(g, m.a, (o, t) => { o.position.set(f.x + f.face * x0, f.y + m.hb[1], 0.4); const st = Math.floor(t / 2) % 2; outer.scale.set(1 + st * 0.25, 1, 1 + st * 0.25); if (t > m.a - 6) { const k = (m.a - t) / 6; outer.scale.x = core.scale.x = k; outer.scale.z = core.scale.z = k; } });
}

/* ---------- CPU ---------- */
const ai = { q: [], wait: 0, lv: 0.8 };
function cpuInput(f, o) {
  const out = { l: 0, r: 0, u: 0, d: 0, P: 0, K: 0, S: 0 };
  const setDir = d => { const h = d % 3 === 0 ? 1 : d % 3 === 1 ? -1 : 0, v = d >= 7 ? 1 : d <= 3 ? -1 : 0, x = h * f.face; if (x > 0) out.r = 1; if (x < 0) out.l = 1; if (v > 0) out.u = 1; if (v < 0) out.d = 1; };
  if (game.phase !== 'fight') return out;
  const dist = Math.abs(o.x - f.x), K = f.kit.kinds, Q = (...a) => ai.q.push(...a), lv = ai.lv;
  const S1 = () => Q([2, ''], [3, ''], [6, 'S']), S2 = () => Q([6, ''], [2, ''], [3, 'S']), S3 = () => Q([2, ''], [1, ''], [4, 'K']), SU = () => Q([2, ''], [3, ''], [6, ''], [2, ''], [3, ''], [6, 'S']);
  if (o.st === 'attack' && dist < 2.6 && f.st !== 'attack' && Math.random() < lv && !ai.q.length) { setDir(o.mv.g === 'low' || (o.mv.cr && Math.random() < 0.6) ? 1 : 4); return out; }
  if (f.st === 'block' || f.st === 'hit') { ai.q = []; setDir(Math.random() < 0.5 ? 1 : 4); return out; }
  if (ents.some(e => e.f === o && e.t !== 'trap' && Math.abs(e.x - f.x) < 3) && !ai.q.length) { setDir(Math.random() < 0.3 ? 9 : 4); return out; }
  if (!ai.q.length && --ai.wait <= 0) {
    const r = Math.random(), far = ['proj', 'pull', 'pillar', 'rain', 'trap', 'wave'];
    if (o.air && dist < 2.6 && r < 0.45) { if (K[1] === 'rise') S2(); else Q([2, 'S']); }
    else if (dist > 4.2) {
      if (f.meter >= 50 && ['beam', 'rain', 'pillar'].includes(K[3]) && r < 0.3) SU();
      else if (far.includes(K[0]) && r < 0.4) S1();
      else if (far.includes(K[2]) && r < 0.5) S3();
      else if (['teleport', 'dive', 'rush'].includes(K[2]) && r < 0.6) S3();
      else if (r < 0.7) { Q([6, ''], [5, ''], [6, '']); for (let i = 0; i < 14; i++) Q([6, '']); }
      else for (let i = 0; i < 18; i++) Q([6, '']);
    } else if (dist > 1.8) {
      if (r < 0.2) { Q([9, '']); for (let i = 0; i < 14; i++) Q([5, '']); Q([5, 'S']); }
      else if (r < 0.35 && ['rush', 'dive', 'teleport'].includes(K[2])) S3();
      else if (r < 0.45 && ['whip', 'proj', 'pull'].includes(K[0])) S1();
      else if (r < 0.55) Q([5, 'S']);
      else for (let i = 0; i < 10; i++) Q([6, '']);
    } else {
      const ender = () => { const c = Math.random(); if (c < 0.35 && K[0] !== 'counter') S1(); else if (c < 0.65 && ['rush', 'spin', 'grab', 'rise'].includes(K[1])) S2(); else if (K[2] !== 'counter' && K[2] !== 'trap' && K[2] !== 'buff') S3(); else Q([5, 'S']); };
      if (f.meter >= 50 && r < 0.22 && !['rain', 'pillar'].includes(K[3])) { Q([5, 'K']); for (let i = 0; i < 9; i++) Q([5, '']); SU(); }
      else if (r < 0.12 && K.includes('grab')) { K[0] === 'grab' ? S1() : K[1] === 'grab' ? S2() : S3(); }
      else if (r < 0.2 && K.includes('counter')) { K[0] === 'counter' ? S1() : K[1] === 'counter' ? S2() : S3(); }
      else {
        const strings = [[[5, 'P'], 7, [5, 'K'], 9, [5, 'S']], [[2, 'K'], 9, [2, 'S']], [[2, 'P'], 7, [5, 'K'], 10], [[5, 'K'], 10], [[4, '']]];
        for (const s of strings[Math.floor(Math.random() * strings.length)]) { if (typeof s === 'number') for (let i = 0; i < s; i++) Q([5, '']); else Q(s, [s[0], '']); }
        if (Math.random() < 0.6) ender();
      }
    }
    ai.wait = 5 + Math.random() * 14 * (1.4 - lv);
  }
  const s = ai.q.shift();
  if (s) { setDir(s[0]); if (s[1]) out[s[1]] = 1; }
  return out;
}

/* ---------- 연습 · 튜토리얼 ---------- */
const train = { act: 'stand', guard: 'none', hpFill: 1, meter: 1, boxes: 0, idleT: 0 };
const TUT = [
  { t: '→ 로 앞으로, ← 로 뒤로 걸어 보세요', need: { walkF: 40, walkB: 30 } },
  { t: '↑ 로 점프, ↓ 로 앉아 보세요', need: { jump: 2, crouch: 1 } },
  { t: '→→ 빠르게 두 번 = 대시, ←← = 백스텝', need: { dash: 1, bdash: 1 } },
  { t: '펀치 J · 킥 K · 베기 L 로 상대를 때려 보세요', need: { 'hit5P': 1, 'hit5K': 1, 'hit5S': 1 } },
  { t: '상대가 공격합니다. 반대쪽 ← 를 누르고 있으면 가드!', need: { blockMid: 3 }, dummy: 'mid' },
  { t: '하단 공격은 ↙ 로 앉아서 막아야 합니다', need: { blockLow: 2 }, dummy: 'low' },
  { t: '콤보: 펀치 → 킥 → 베기를 이어서 3히트를 만드세요', need: { combo3: 1 } },
  { t: '필살기 1: ↓↘→ + 베기 — {s1}', need: { s1: 1 } },
  { t: '필살기 2: →↓↘ + 베기 — {s2}', need: { s2: 1 } },
  { t: '필살기 3: ↓↙← + 킥 — {s3}', need: { s3: 1 } },
  { t: '초필살기: 텐션 50% 이상에서 ↓↘→↓↘→ + 베기 — {su}', need: { su: 1 }, meter: 1 }
];
const tut = { i: 0, cnt: {}, timer: 0, done: false };
function tutEvent(type, f, a, o) {
  if (game.mode !== 'tutorial' || tut.done) return;
  const st = TUT[tut.i]; if (!st) return;
  const c = tut.cnt;
  if (f.i === 0) {
    if (type === 'move' && /^s[123]$|^su$/.test(a)) c[a] = (c[a] || 0) + 1;
    else if (type === 'hit') { c['hit' + a] = (c['hit' + a] || 0) + 1; if (o.combo >= 3) c.combo3 = 1; }
    else if (type === 'walkF' || type === 'walkB') c[type] = (c[type] || 0) + 1;
    else if (type !== 'block') { if (type === 'jump' && f.vy > 0.2) c.jump = (c.jump || 0) + 1; else if (type !== 'jump') c[type] = 1; }
  }
  if (type === 'block' && f.i === 0) { const k = a === 'low' ? 'blockLow' : 'blockMid'; c[k] = (c[k] || 0) + 1; }
  renderTut();
}
function tutProgress() { const st = TUT[tut.i]; let have = 0, all = 0; for (const k in st.need) { all += st.need[k]; have += Math.min(st.need[k], tut.cnt[k] || 0); } return [have, all]; }
function renderTut() {
  if (game.mode !== 'tutorial') return;
  const st = TUT[tut.i];
  if (!st) { $('tutT').textContent = '튜토리얼 완료! 기술 연습 모드에서 콤보를 더 연습해 보세요.'; $('tutN').textContent = '완료'; $('tutP').style.width = '100%'; return; }
  const mv = fs[0].kit.moves, [h, a] = tutProgress();
  $('tutN').textContent = `튜토리얼 ${tut.i + 1} / ${TUT.length}`;
  $('tutT').textContent = st.t.replace('{s1}', mv.s1.name).replace('{s2}', mv.s2.name).replace('{s3}', mv.s3.name).replace('{su}', mv.su.name);
  $('tutP').style.width = (h / a * 100) + '%';
  if (h >= a && !tut.timer) { tut.timer = 50; sfx('ok'); tag('좋아요!', fs[0].x, 2.6); }
}
function dummyInput(f, o) {
  const out = { l: 0, r: 0, u: 0, d: 0, P: 0, K: 0, S: 0 };
  if (game.mode === 'tutorial') {
    const st = TUT[tut.i]; if (!st || !st.dummy || game.phase !== 'fight') return out;
    if (f.st === 'idle' && game.F % 70 === 0 && Math.abs(o.x - f.x) < 2.2) { if (st.dummy === 'low') { out.d = 1; out.K = 1; } else out[game.F % 140 ? 'P' : 'K'] = 1; }
    else if (f.st === 'idle' && Math.abs(o.x - f.x) > 1.6) { if (f.face > 0) out.r = 1; else out.l = 1; }
    return out;
  }
  if (train.act === 'cpu') return cpuInput(f, o);
  if (train.act === 'crouch') out.d = 1;
  if (train.act === 'jump') out.u = 1;
  return out;
}

/* ---------- 라운드 · 화면 흐름 ---------- */
function announce(text, gold) { const a = $('ann'); a.textContent = text; a.className = ''; void a.offsetWidth; a.className = 'show' + (gold ? ' gold' : ''); }
function hideAnn() { $('ann').className = ''; }
function clearField() { for (let i = ents.length - 1; i >= 0; i--) killEnt(i); }
function startRound() {
  for (const f of fs) f.reset(); clearField();
  game.timer = 99; game.phase = 'intro'; game.pt = 0; game.slow = 0; ai.q = [];
  announce(game.round === 3 ? '파이널 라운드' : '라운드 ' + game.round);
}
function ko(loser) { game.phase = 'ko'; game.pt = 0; game.slow = 50; announce('일격 필살!', true); sfx('ko'); game.shake = 0.3; game.koLoser = loser; }
function timeUp() { game.phase = 'ko'; game.pt = 0; announce('시간 종료'); const [a, b] = fs; const ra = a.hp / a.maxHp, rb = b.hp / b.maxHp; game.koLoser = ra === rb ? null : ra < rb ? a : b; }
function stepRound() {
  game.pt++;
  if (game.mode !== 'play') { if (game.phase === 'intro' && game.pt > 30) { game.phase = 'fight'; hideAnn(); } return; }
  if (game.phase === 'intro') { if (game.pt === 70) announce('결투!', true); if (game.pt === 110) { hideAnn(); game.phase = 'fight'; } }
  else if (game.phase === 'fight') { if (game.F % 60 === 0 && --game.timer <= 0) { game.timer = 0; timeUp(); } }
  else if (game.phase === 'ko') {
    if (game.pt === 100) {
      const L = game.koLoser; if (L) { const W = fs[1 - L.i]; game.wins[W.i]++; W.st = 'pose'; W.setClip('win'); if (!L.air && L.st !== 'down') { L.st = 'pose'; L.setClip('lose'); } announce(W.ch.name + ' 승리', true); } else announce('무승부');
    }
    if (game.pt === 220) {
      if (game.wins[0] >= 2 || game.wins[1] >= 2) {
        game.phase = 'end'; game.pt = 0; const w = game.wins[0] >= 2 ? 0 : 1; announce((game.vs === 'cpu' && w === 1 ? 'CPU' : (w + 1) + 'P') + ' 최종 승리', true); setTimeout(() => showScreen('sel'), 2800);
        if (game.vs === 'cpu' && window.BioGoal) BioGoal.result('afterimage-duel', game.wins[0], { text: game.wins[0] + ' : ' + game.wins[1] + (w === 0 ? ' 승리' : ' 패배'), rank: { v: BioGoal.key([[game.wins[0], 10, 1], [fs[0].hp, 1201, 1]]), f: { win: game.wins[0], hp: fs[0].hp } } });
      } else { game.round++; startRound(); }
    }
  }
}

// 화면: menu → sel(캐릭터) → stg(맵) → 로딩 → play/tutorial/training
const screens = ['menu', 'sel', 'stg', 'load', 'pause'];
function showScreen(n) {
  game.screen = n;
  for (const s of screens) $(s).classList.toggle('hide', s !== n);
  const inGame = n === 'play';
  $('hud').classList.toggle('hide', !inGame && n !== 'pause');
  $('touch').classList.toggle('hide', !inGame);
  $('train').classList.toggle('hide', !(inGame || n === 'pause') || game.mode !== 'training');
  $('tut').classList.toggle('hide', !(inGame || n === 'pause') || game.mode !== 'tutorial');
  if (n !== 'play' && n !== 'pause') hideAnn();
  if (n === 'menu') { game.mode = 'menu'; $('m0').focus(); }
  if (n === 'sel') openSelect();
  if (n === 'stg') openStage();
}
const MODES = { cpu: ['아케이드', 'CPU와 3판 2선승'], pvp: ['2인 대전', '한 키보드로 둘이서'], tutorial: ['튜토리얼', '기본 조작부터 필살기까지'], training: ['기술 연습', '더미 상대로 콤보 연습'] };
let selMode = 'cpu';
function chooseMode(m) { selMode = m; game.vs = m === 'pvp' ? 'pvp' : 'cpu'; sfx('ok'); showScreen('sel'); }
document.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => chooseMode(b.dataset.mode));

/* 캐릭터 선택 */
const sel = { cur: [0, 10], done: [false, false], turn: 0 };
const SHEET = asset('portraits.jpg');
function portraitStyle(i, el) {
  const c = ROSTER[i].col;
  el.style.backgroundImage = `url(${SHEET}), linear-gradient(160deg, ${hex(c[0])}, ${hex(c[1])})`;
  el.style.backgroundSize = '500% 400%, 100% 100%';
  el.style.backgroundPosition = `${(i % 5) * 25}% ${Math.floor(i / 5) * 33.333}%, 0 0`;
}
{
  for (const side of [0, 1]) {
    const g = $('g' + side);
    ROSTER.forEach((ch, i) => {
      if (ch.side !== side) return;
      const b = document.createElement('button'); b.className = 'cell'; b.dataset.i = i; b.setAttribute('aria-label', ch.name + ' (' + ch.cell + ')');
      const im = document.createElement('i'); portraitStyle(i, im); b.appendChild(im);
      const nm = document.createElement('span'); nm.textContent = ch.name; b.appendChild(nm);
      b.onmouseenter = () => { if (!sel.done[sel.turn]) { sel.cur[sel.turn] = i; drawSel(); } };
      b.onclick = () => { sel.cur[sel.turn] = i; confirmSel(sel.turn); };
      g.appendChild(b);
    });
  }
}
function openSelect() {
  sel.done = [false, false]; sel.turn = 0; sel.cur = [...game.pick];
  $('selT').textContent = MODES[selMode][0] + ' · 캐릭터 선택';
  drawSel();
}
function pvHTML(i, who) {
  const c = ROSTER[i], K = buildKit(c).moves, st = c.st;
  const bar = (l, v, min, max) => `<div class="sb"><b>${l}</b><i><u style="width:${Math.round((v - min) / (max - min) * 80 + 20)}%"></u></i></div>`;
  return `<div class="who">${who}</div><div class="big"></div>
  <div class="pn"><small>${SIDE[c.side]} · ${c.cell} · ${ARCH[c.arch]}</small><b>${c.name}</b><em>${c.title}</em></div>
  <p class="pd">${c.desc}</p>
  ${bar('체력', st.hp, 900, 1150)}${bar('속도', st.spd, 0.8, 1.2)}${bar('점프', st.jmp, 0.9, 1.2)}${bar('공격', st.pow, 0.95, 1.18)}
  <ul class="sk"><li><kbd>↓↘→+S</kbd>${K.s1.name}<small>${KIND_NAME[K.s1.kind]}</small></li><li><kbd>→↓↘+S</kbd>${K.s2.name}<small>${KIND_NAME[K.s2.kind]}</small></li><li><kbd>↓↙←+K</kbd>${K.s3.name}<small>${KIND_NAME[K.s3.kind]}</small></li><li class="su"><kbd>↓↘→×2+S</kbd>${K.su.name}<small>초필살</small></li></ul>`;
}
function drawSel() {
  const solo = selMode === 'tutorial';
  for (const p of [0, 1]) {
    const pv = $('pv' + (p + 1));
    pv.classList.toggle('hide', p === 1 && solo);
    const who = p === 0 ? '1P' : game.vs === 'cpu' ? (selMode === 'training' ? '연습 상대' : 'CPU') : '2P';
    pv.innerHTML = pvHTML(sel.cur[p], who + (sel.done[p] ? ' ✔' : ''));
    portraitStyle(sel.cur[p], pv.querySelector('.big'));
    pv.style.setProperty('--pc', hex(ROSTER[sel.cur[p]].fx));
    pv.classList.toggle('on', !sel.done[p] && (game.vs === 'pvp' || sel.turn === p));
  }
  document.querySelectorAll('.cell').forEach(b => { const i = +b.dataset.i; b.classList.toggle('c1', sel.cur[0] === i); b.classList.toggle('c2', !solo && sel.cur[1] === i); });
  const hint = game.vs === 'pvp' ? '1P: WASD 이동 · J 결정 · K 취소 / 2P: 방향키 · 1 결정 · 2 취소' : sel.turn === 0 ? '내 캐릭터를 고르세요 (WASD/방향키 · J/Enter 결정)' : (selMode === 'training' ? '연습 상대를 고르세요' : '상대 CPU를 고르세요');
  $('selHint').textContent = hint;
}
function confirmSel(p) {
  if (sel.done[p]) return;
  sel.done[p] = true; sfx('ok');
  fetchModel(ROSTER[sel.cur[p]].id).catch(() => { });
  if (game.vs !== 'pvp' && p === 0) sel.turn = 1;
  if (selMode === 'tutorial') { const opp = ROSTER.findIndex(c => c.id === (ROSTER[sel.cur[0]].side ? 'macrophage' : 'staph')); sel.cur[1] = opp; sel.done[1] = true; }
  drawSel();
  if (sel.done[0] && sel.done[1]) {
    game.pick = [...sel.cur];
    setTimeout(() => { if (selMode === 'tutorial') { game.stageI = 3; showScreen('load'); beginLoad(); } else showScreen('stg'); }, 250);
  }
}
function cancelSel(p) {
  if (game.vs !== 'pvp') { if (sel.done[1] && selMode !== 'tutorial') { sel.done[1] = false; sel.turn = 1; } else if (sel.done[0]) { sel.done[0] = false; sel.turn = 0; } else return showScreen('menu'); }
  else { if (sel.done[p]) sel.done[p] = false; else return showScreen('menu'); }
  sfx('ui'); drawSel();
}
function navSel(p, d) {
  if (sel.done[p]) return;
  const i = sel.cur[p], side = ROSTER[i].side, inSide = ROSTER.filter(c => c.side === side).indexOf(ROSTER[i]);
  let col = side * 5 + inSide % 5, row = Math.floor(inSide / 5);
  if (d === 'l') col = (col + 9) % 10; if (d === 'r') col = (col + 1) % 10; if (d === 'u' || d === 'd') row = 1 - row;
  const ns = col >= 5 ? 1 : 0, list = ROSTER.map((c, k) => c.side === ns ? k : -1).filter(k => k >= 0);
  sel.cur[p] = list[row * 5 + col % 5]; sfx('ui'); drawSel();
}
$('selRand').onclick = () => { const p = sel.done[0] ? 1 : 0; sel.cur[p] = Math.floor(Math.random() * ROSTER.length); confirmSel(p); };
$('selBack').onclick = () => cancelSel(sel.done[0] ? 1 : 0);

/* 맵 선택 */
let stgCur = 0;
{
  const g = $('stgs'), SS = asset('stages.jpg');
  STAGES.forEach((s, i) => {
    const b = document.createElement('button'); b.className = 'sc'; b.dataset.i = i;
    b.innerHTML = `<i style="background-image:url(${SS}),linear-gradient(${s.sky.join(',')});background-size:500% 100%,100% 100%;background-position:${i * 25}% 0,0 0"></i><b>${s.name}</b><small>${s.sub}</small>`;
    b.onmouseenter = () => { stgCur = i; drawStg(); };
    b.onclick = () => { stgCur = i; confirmStg(); };
    g.appendChild(b);
  });
}
function openStage() { drawStg(); }
function drawStg() { document.querySelectorAll('.sc').forEach(b => b.classList.toggle('on', +b.dataset.i === stgCur)); }
function confirmStg() { game.stageI = stgCur; sfx('ok'); showScreen('load'); beginLoad(); }
$('stgRand').onclick = () => { stgCur = Math.floor(Math.random() * STAGES.length); confirmStg(); };
$('stgBack').onclick = () => showScreen('sel');

/* 로딩 → 시작 */
async function beginLoad() {
  $('loadT').textContent = '세포를 깨우는 중…';
  if (!stage || stage.i !== game.stageI) setStage(game.stageI);
  fs.forEach((f, i) => { if (f.ci !== game.pick[i] || !f.model) f.setChar(game.pick[i]); });
  const ok = await Promise.all(fs.map(f => f.model ? true : loadModel(f)));
  if (ok.includes(false)) { $('loadT').textContent = '모델을 불러오지 못해 간이 모델로 싸웁니다'; await new Promise(r => setTimeout(r, 900)); }
  startMode();
}
function startMode() {
  au(); game.mode = selMode === 'tutorial' ? 'tutorial' : selMode === 'training' ? 'training' : 'play';
  game.round = 1; game.wins = [0, 0]; fs[0].meter = fs[1].meter = 0; game.cdmg = game.maxc = game.lastDmg = 0;
  fs[1].autoGuard = false;
  for (const f of fs) { const n = f.i + 1; $('n' + n).innerHTML = f.ch.name + '<small>' + f.ch.cell + '</small>'; }
  $('timer').classList.toggle('inf', game.mode !== 'play');
  if (game.mode === 'tutorial') { tut.i = 0; tut.cnt = {}; tut.timer = 0; tut.done = false; }
  showScreen('play'); startRound();
  if (game.mode !== 'play') { hideAnn(); announce(game.mode === 'tutorial' ? '튜토리얼' : '기술 연습'); }
  renderTut(); drawTrain();
  $('train').classList.toggle('mini', innerHeight < 620);
}

/* 일시 정지 */
function pause(on) { if (game.screen !== 'play' && game.screen !== 'pause') return; game.paused = on; showScreen(on ? 'pause' : 'play'); if (on) $('p0').focus(); }
$('p0').onclick = () => pause(false);
$('p1').onclick = () => { game.paused = false; clearField(); showScreen('sel'); };
$('p2').onclick = () => { game.paused = false; clearField(); showScreen('menu'); };
$('pauseBtn').onclick = () => pause(true);

/* 연습 설정 */
const TRAIN_OPTS = [
  ['act', '상대 동작', [['stand', '서기'], ['crouch', '앉기'], ['jump', '점프'], ['cpu', 'CPU']]],
  ['guard', '상대 가드', [['none', '안 함'], ['all', '모두'], ['after', '첫 타 후']]],
  ['hpFill', '체력 회복', [[1, '켜기'], [0, '끄기']]],
  ['meter', '텐션 무한', [[1, '켜기'], [0, '끄기']]],
  ['boxes', '판정 표시', [[0, '끄기'], [1, '켜기']]]
];
function drawTrain() {
  if (game.mode !== 'training') return;
  const box = $('trOpts'); box.innerHTML = '';
  for (const [k, label, opts] of TRAIN_OPTS) {
    const row = document.createElement('div'); row.className = 'tr'; row.innerHTML = `<b>${label}</b>`;
    for (const [v, t] of opts) { const b = document.createElement('button'); b.textContent = t; b.className = train[k] === v ? 'on' : ''; b.onclick = () => { train[k] = v; drawTrain(); b.blur(); }; row.appendChild(b); }
    box.appendChild(row);
  }
  const mv = fs[0].kit.moves;
  $('trMoves').innerHTML = [['↓↘→+S', mv.s1.name], ['→↓↘+S', mv.s2.name], ['↓↙←+K', mv.s3.name], ['↓↘→×2+S', mv.su.name]].map(([c, n]) => `<li><kbd>${c}</kbd>${n}</li>`).join('');
}
$('trReset').onclick = () => { for (const f of fs) f.reset(); clearField(); $('trReset').blur(); };
$('trHide').onclick = () => $('train').classList.toggle('mini');

/* 메뉴 키보드 */
function uiKey(code) {
  const s = game.screen;
  const ok = code === 'Enter' || code === 'Space', back = code === 'Escape' || code === 'Backspace';
  if (s === 'play') { if (code === 'Escape') pause(true); if (code === 'KeyR' && game.mode === 'training') $('trReset').click(); return; }
  if (s === 'pause') { if (code === 'Escape') pause(false); return; }
  if (s === 'menu') { if (ok && document.activeElement?.dataset?.mode) return; if (ok) chooseMode('cpu'); return; }
  if (s === 'sel') {
    const map = [[['KeyA', 'l'], ['KeyD', 'r'], ['KeyW', 'u'], ['KeyS', 'd']], [['ArrowLeft', 'l'], ['ArrowRight', 'r'], ['ArrowUp', 'u'], ['ArrowDown', 'd']]];
    const pvp = game.vs === 'pvp';
    for (const p of [0, 1]) for (const [c, d] of map[p]) if (code === c) navSel(pvp ? p : sel.turn, d);
    if (code === 'KeyJ' || ok) confirmSel(pvp ? 0 : sel.turn);
    if (code === 'KeyK' || back) cancelSel(pvp ? 0 : sel.turn);
    if (pvp && (code === 'Numpad1' || code === 'Comma')) confirmSel(1);
    if (pvp && (code === 'Numpad2' || code === 'Period')) cancelSel(1);
    return;
  }
  if (s === 'stg') {
    if (code === 'KeyA' || code === 'ArrowLeft') { stgCur = (stgCur + 4) % 5; drawStg(); sfx('ui'); }
    if (code === 'KeyD' || code === 'ArrowRight') { stgCur = (stgCur + 1) % 5; drawStg(); sfx('ui'); }
    if (ok || code === 'KeyJ') confirmStg();
    if (back || code === 'KeyK') showScreen('sel');
  }
}
if (window.BioGoal) { $('hub').hidden = false; $('hub').onclick = () => { location.href = '../index.html'; }; if (BioGoal.show) BioGoal.show('afterimage-duel'); }

/* ---------- 커스텀 Blender 모델 ---------- */
function setMs(t) { $('ms').textContent = t; }
function loadBuf(i, buf, label) {
  loader.parse(buf, '', g => { try { attachModel(fs[i], g, false); setMs((i + 1) + 'P: ' + label + ' 적용됨 (다음 대전에서 캐릭터를 고르면 원래 모델로 돌아갑니다)'); fs[i].custom = 1; } catch (e) { setMs((i + 1) + 'P: ' + e.message); } }, e => setMs((i + 1) + 'P: 파일을 읽지 못했습니다 (' + (e.message || e) + ')'));
}
for (const i of [0, 1]) $('f' + (i + 1)).onchange = e => { const file = e.target.files[0]; if (file) file.arrayBuffer().then(b => loadBuf(i, b, file.name)); e.target.value = ''; };
addEventListener('dragover', e => e.preventDefault());
addEventListener('drop', e => { e.preventDefault(); const file = e.dataTransfer.files[0]; if (file) file.arrayBuffer().then(b => loadBuf(e.clientX < innerWidth / 2 ? 0 : 1, b, file.name)); });

/* ---------- 메인 루프 ---------- */
function tick() {
  game.F++;
  if (stage) stage.update(game.F);
  if (game.screen !== 'play') { for (const f of fs) f.ct++; return; }
  stepRound();
  if (game.slow > 0 && game.F % 3) { game.slow--; return; }
  if (game.stop > 0) { game.stop--; if (game.flashT > 0) game.flashT--; return; }
  const practice = game.mode !== 'play';
  const inp = [readKeys(0), practice ? dummyInput(fs[1], fs[0]) : game.vs === 'cpu' ? cpuInput(fs[1], fs[0]) : readKeys(1)];
  for (const f of fs) if (f.st !== 'pose') readInput(f, inp[f.i]);
  for (const f of fs) {
    const o = fs[1 - f.i]; f.t++; if (f.inv > 0) f.inv--; if (f.flash > 0) f.flash--; if (f.buff > 0) f.buff--;
    switch (f.st) {
      case 'hit': if (--f.stun <= 0 && !f.air) { if (f.kd) { f.st = 'down'; f.t = 0; f.setClip('down'); } else { f.combo = 0; f.scale = 1; toIdle(f); } } else if (f.stun <= 0 && f.air && !f.kd && f.vy < 0) { f.st = 'jump'; f.combo = 0; f.scale = 1; f.juggle = 0; ghost(f, 0xffffff); f.setClip('fall'); } else if (f.air) f.setClip('hurtAir'); break;
      case 'block': if (--f.stun <= 0) toIdle(f); break;
      case 'down': if (f.t > 40 && game.phase === 'fight') { f.st = 'wake'; f.t = 0; f.inv = 16; f.combo = 0; f.scale = 1; f.setClip('wake'); } break;
      case 'wake': if (f.t > 12) toIdle(f); break;
      case 'land': if (f.t > 4) toIdle(f); break;
      case 'dash': f.vx = 0.14 * f.face * f.kit.spd; if (f.t % 4 === 0) ghost(f, f.ch.fx); if (f.dir !== 6 && f.t > 8) toIdle(f); else if (game.phase === 'fight') { const k = pick(f); if (k) startMove(f, k); } break;
      case 'bdash': if (f.t > 16 && !f.air) toIdle(f); break;
      case 'attack': runMove(f, o); break;
      case 'pose': f.vx *= 0.8; break;
      default: neutral(f);
    }
  }
  for (const f of fs) {
    f.x += f.vx; f.y += f.vy;
    if (f.air) f.vy -= GRAV;
    if (f.y <= 0) {
      f.y = 0;
      if (f.vy < 0) {
        f.vy = 0;
        if (f.st === 'jump') { f.st = 'land'; f.t = 0; f.setClip('land'); }
        else if (f.st === 'bdash') f.vx = 0;
        else if (f.st === 'hit' && f.kd) { f.st = 'down'; f.t = 0; f.setClip('down'); game.shake = 0.12; }
      }
    }
    const moving = f.st === 'attack' && (f.mv.vel || f.mv.dive || f.mv.jump || f.mv.air);
    const fr = ['hit', 'block', 'down', 'wake', 'land', 'pose'].includes(f.st) || (f.st === 'attack' && !moving);
    if (fr && !f.air) f.vx *= 0.82;
    f.x = Math.max(-WALL, Math.min(WALL, f.x));
  }
  const [a, b] = fs, dx = b.x - a.x;
  if (Math.abs(dx) < 0.62 && Math.abs(a.y - b.y) < 1.5 && a.st !== 'down' && b.st !== 'down' && !a.hidden && !b.hidden) {
    const push = (0.62 - Math.abs(dx)) / 2 * (dx >= 0 ? 1 : -1);
    a.x -= push; b.x += push;
    for (const f of fs) if (Math.abs(f.x) > WALL) { const o = fs[1 - f.i], ov = Math.abs(f.x) - WALL; f.x = Math.sign(f.x) * WALL; o.x -= Math.sign(f.x) * ov; }
  }
  if (Math.abs(b.x - a.x) > 6.6) { const ov = (Math.abs(b.x - a.x) - 6.6) / 2, s = Math.sign(b.x - a.x); a.x += ov * s; b.x -= ov * s; }
  for (const f of fs) { const o = fs[1 - f.i]; if (['idle', 'walk', 'crouch', 'land'].includes(f.st) && Math.abs(o.x - f.x) > 0.05) f.face = Math.sign(o.x - f.x); }
  stepEnts();
  for (const f of fs) { f.ct++; if (f.lagWait > 0) f.lagWait--; else if (f.lag > f.hp && f.st !== 'hit') f.lag = Math.max(f.hp, f.lag - 8); }
  // 연습 · 튜토리얼 보조
  if (practice) {
    const d = fs[1];
    if (game.mode === 'training') {
      if (d.st === 'hit') d.lastHurtF = game.F;
      d.autoGuard = train.guard === 'all' || (train.guard === 'after' && game.F - (d.lastHurtF ?? -999) < 60);
      if (train.meter) fs[0].meter = 100;
    } else if (TUT[tut.i]?.meter) fs[0].meter = 100;
    if (d.st === 'hit' || d.st === 'down') train.idleT = 0; else train.idleT++;
    if ((game.mode === 'tutorial' || train.hpFill) && train.idleT > 50) { d.hp = d.lag = d.maxHp; }
    if (fs[0].hp < fs[0].maxHp * 0.3) fs[0].hp = fs[0].lag = fs[0].maxHp;
    if (game.mode === 'tutorial' && tut.timer > 0 && --tut.timer === 0) { tut.i++; tut.cnt = {}; if (tut.i >= TUT.length) { tut.done = true; announce('튜토리얼 완료!', true); } renderTut(); }
  }
}

const camPos = new THREE.Vector3(0, 2, 11), camLook = new THREE.Vector3(0, 1.3, 0);
function samplePose(f) {
  const c = f.kit.clips[f.clip] || f.kit.clips.idle; let total = 0; for (const k of c.keys) total += k[0];
  let t = c.loop ? f.ct % total : Math.min(f.ct, total - 1);
  for (const k of c.keys) { if (t < k[0]) return k[1]; t -= k[0]; }
  return c.keys[c.keys.length - 1][1];
}
// 판정 표시용 상자
const boxPool = [];
function drawBoxes(list) {
  while (boxPool.length < list.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(15), 3)); const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true })); l.renderOrder = 10; scene.add(l); boxPool.push(l); }
  boxPool.forEach((l, i) => {
    const b = list[i]; l.visible = !!b; if (!b) return;
    const [x0, x1, y0, y1] = b[0], p = l.geometry.attributes.position;
    [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]].forEach(([x, y], k) => p.setXYZ(k, x, y, 0.9)); p.needsUpdate = true; l.material.color.setHex(b[1]);
  });
}
function render() {
  const showModels = game.screen === 'play' || game.screen === 'pause';
  for (const f of fs) {
    const r = f.rig, p = samplePose(f), H = f.ch.h;
    r.root.visible = showModels && !f.hidden; f.shadow.visible = showModels;
    for (const k of JN) { const v = p[k]; r.j[k].rotation.set(v[0], v[1], v[2]); }
    const step = Math.floor(game.F / 5);
    r.j.coat.rotation.x = p.coat + (f.st === 'walk' || f.st === 'dash' ? 0.3 : 0) + Math.sin(step) * 0.05;
    r.j.tail.forEach((g, i) => { g.rotation.x = (i ? 0.25 : 1.25 + Math.min(0.4, Math.abs(f.vx) * 4)) + Math.sin(step * 0.9 + i * 1.3) * 0.18; });
    r.root.position.set(f.x, f.y, 0); r.root.scale.set(f.face * H, H, H); r.body.position.y = 0;
    if (f.model) retarget(f);
    if (!f.air) {
      r.root.updateMatrixWorld(true);
      const pts = f.model ? f.model.ground : ['ftF', 'ftB', 'head', 'hips'].map(n => r.j[n]);
      let mn = 9; pts.forEach((o, k) => { o.getWorldPosition(tv); mn = Math.min(mn, tv.y - (k === 2 ? 0.15 : 0)); });
      r.body.position.y = (0.07 - mn) / H;
    }
    if (game.stop > 0 && f.st === 'hit') r.root.position.x += (game.F % 2 ? 0.04 : -0.04);
    const fl = f.flash > 0 ? 0.5 : f.inv > 0 && f.st === 'wake' && game.F % 4 < 2 ? 0.4 : 0;
    const bu = f.buff > 0 && Math.floor(game.F / 6) % 2 ? 0.18 : 0;
    for (const m of [...r.mats, ...r.modelMats]) { if (fl) m.emissive.setScalar(fl); else if (bu) m.emissive.setHex(f.ch.fx).multiplyScalar(bu); else m.emissive.setScalar(0); }
    f.shadow.position.x = f.x; f.shadow.scale.set(Math.max(0.5, 1 - f.y * 0.2) * H, Math.max(0.5, 1 - f.y * 0.2) * 0.45 * H, 1);
  }
  for (let i = fx.length - 1; i >= 0; i--) {
    const e = fx[i]; e.upd(e.obj, e.t);
    if (game.stop <= 0 || game.flashT <= 0) e.t++;
    if (e.t >= e.life) { scene.remove(e.obj); fx.splice(i, 1); }
  }
  const [a, b] = fs;
  if (showModels) {
    const mid = (a.x + b.x) / 2, dist = Math.abs(a.x - b.x);
    const view = Math.max(0, Math.min(WALL - 3.4, Math.abs(mid))) * Math.sign(mid);
    const z = 10.5 + Math.max(0, dist - 3) * 0.75, hy = Math.max(a.y, b.y);
    camPos.lerp(new THREE.Vector3(view, 2.1 + hy * 0.35, z), 0.15);
    camLook.lerp(new THREE.Vector3(view, 1.35 + hy * 0.3, 0), 0.15);
  } else {   // 메뉴 배경: 천천히 흔들리는 카메라
    const t = game.F * 0.004;
    camPos.set(Math.sin(t) * 4, 3.2, 13); camLook.set(Math.sin(t) * 2, 3, -6);
  }
  camera.position.copy(camPos); camera.lookAt(camLook);
  if (window.__cam) { camera.position.set(...window.__cam[0]); camera.lookAt(...window.__cam[1]); }
  if (game.shake > 0) { camera.position.x += (Math.random() - 0.5) * game.shake; camera.position.y += (Math.random() - 0.5) * game.shake; game.shake = Math.max(0, game.shake - 0.012); }
  // 판정 표시
  if (game.mode === 'training' && train.boxes && showModels) {
    const L = [];
    for (const f of fs) { const h = f.hurt(); if (h) L.push([h, 0x3aff7a]); const m = f.mv; if (f.st === 'attack' && m?.hb && f.t > m.s && f.t <= m.s + m.a) L.push([m.hb[0] === 0 ? [f.x - m.hb[2] / 2, f.x + m.hb[2] / 2, f.y + m.hb[1] - m.hb[3] / 2, f.y + m.hb[1] + m.hb[3] / 2] : rectOf(f, m.hb), 0xff3a4a]); }
    for (const e of ents) if (e.rect) L.push([e.rect, 0xffd23f]);
    drawBoxes(L);
  } else drawBoxes([]);
  renderer.render(scene, camera);
  if (!showModels) return;
  for (const f of fs) {
    const n = f.i + 1, h = $('h' + n);
    h.querySelector('.cur').style.width = f.hp / f.maxHp * 100 + '%'; h.querySelector('.lag').style.width = f.lag / f.maxHp * 100 + '%'; h.classList.toggle('low', f.hp < f.maxHp * 0.3);
    $('t' + n).querySelector('i').style.width = f.meter + '%'; $('t' + n).classList.toggle('full', f.meter >= 50); $('tv' + n).textContent = Math.floor(f.meter);
    $('w' + n).querySelectorAll('b').forEach((p, k) => p.classList.toggle('on', game.wins[f.i] > k));
    const o = fs[1 - f.i], c = $('c' + n);
    if (o.combo >= 2) { c.innerHTML = o.combo + ' 히트<small>' + (game.mode !== 'play' ? game.cdmg + ' 데미지' : o.st === 'hit' ? '콤보 중' : '') + '</small>'; c.classList.add('show'); } else if (o.st !== 'hit') c.classList.remove('show');
  }
  $('timer').textContent = game.mode === 'play' ? game.timer : '∞';
  $('cut').classList.toggle('show', game.flashT > 0);
  if (game.mode === 'training') $('trInfo').textContent = `데미지 ${game.lastDmg} · 콤보 ${game.cdmg} · 최고 ${game.maxc}`;
}
let acc = 0, last = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  acc += Math.min(0.1, (now - last) / 1000); last = now;
  if (!game.paused) { let n = 0; while (acc >= 1 / 60 && n++ < 5) { tick(); acc -= 1 / 60; } } else acc = 0;
  render();
}
requestAnimationFrame(loop);
showScreen('menu');
window.__duel = { tick, render, game, fs, ROSTER, STAGES, setStage, startMove, chooseMode, confirmSel, confirmStg, showScreen, fetchModel, attachModel, tut, train, sel, beginLoad, get stgCur() { return stgCur; }, set stgCur(v) { stgCur = v; } };
