// 길가의 움직이는 볼거리: 관람차 · 회전목마 · 고래 · 뛰는 심장 · 문어 뉴런 · DNA 탑 · 화산 … (길을 막지 않는 곳에만 세움)
import * as THREE from 'three';
import { frameAt } from './path.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { propMat } from './look.js';
import { sph, cyl, taper, tube, plate, mir } from './kartmodels.js';

const PI = Math.PI, W = '#ffffff', INK = '#1b1a2e', TAU = PI * 2;
const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const cone = (r, h, x = 0, y = 0, z = 0, n = 14) => new THREE.ConeGeometry(r, h, n).translate(x, y, z);
const ring = (r, t, seg = 40, arc = TAU) => new THREE.TorusGeometry(r, t, 8, seg, arc);
const pair = (g, c, k) => [[g, c, k], [mir(g), c, k]];
const N = (n, f) => [...Array(n)].map((_, i) => f(i, i / n * TAU));
const PAL = ['#ff5f8f', '#ffb52e', '#ffe25a', '#5fd36a', '#4fd1c5', '#4fa8ff', '#a889f2', '#ff8fd0'];
const G = () => new THREE.Group(), put = (g, o, x, y, z) => { o.position.set(x, y, z); g.add(o); return o; };
// 한 덩어리로 합친 모양 (같은 것은 다시 만들지 않음). 색은 조금 가라앉혀 실제 칠한 구조물처럼 보이게. 세 번째 값 = 표면 종류(look.js propMat)
const made = new Map(), calm = c => { const q = new THREE.Color(c), h = {}; q.getHSL(h); return q.setHSL(h.h, h.s * 0.66, Math.min(0.86, h.l * 0.9)); }; let LOW = false;
const mk = (k, f) => {
  if (!made.has(k)) { const gs = f().map(([g0, c, kind = 0]) => { const g = g0.index ? g0.toNonIndexed() : g0, n = g.attributes.position.count, q = calm(c), C = new Float32Array(n * 3), K = new Float32Array(n).fill(kind); for (let i = 0; i < n; i++) { C[i * 3] = q.r; C[i * 3 + 1] = q.g; C[i * 3 + 2] = q.b; } const o = new THREE.BufferGeometry(); o.setAttribute('position', g.attributes.position); o.setAttribute('normal', g.attributes.normal); o.setAttribute('color', new THREE.BufferAttribute(C, 3)); o.setAttribute('kind', new THREE.BufferAttribute(K, 1)); return o; }); const g = mergeGeometries(gs); g.userData.cached = true; g.computeBoundingSphere(); made.set(k, g); }
  return new THREE.Mesh(made.get(k), propMat(LOW));
};
// 생물에게만 눈을 달아 줌 (건물에는 얼굴을 그리지 않음)
const eyes = (x, y, z, s) => [-1, 1].flatMap(k => [[sph(0.36 * s, x + k * 0.55 * s, y, z + 0.12 * s, 1, 1.1, 0.55), W, 0.5], [sph(0.2 * s, x + k * 0.55 * s, y, z - 0.06 * s, 1, 1.1, 0.5), INK, 0.5]]);

// 각 볼거리: r 차지하는 반지름, make() → {o, tick(t)}. air: 땅에 서지 않음. 앞(얼굴)은 +Z = 길 쪽
const L = {
  ferris: { r: 9, make() {
    const o = G(); o.add(mk('ferrisB', () => [...[-1.7, 1.7].flatMap(z => pair(tube([[0, 13, z], [3.6, 6, z], [6.6, 0, z]], 0.38, 10, 8), '#4fa8ff', 0.5)), [cyl(0.8, 0.8, 4.6, 0, 13, 0, 'z', 20), '#ffd23f', 0.5], [cyl(8, 8.4, 0.7, 0, 0.35, 0, 'y', 36), '#ffe6f0', 0.3], ...N(12, (i, a) => [sph(0.35, Math.cos(a) * 7.8, 0.85, Math.sin(a) * 7.8), PAL[i % 8], 0.5])]));
    const w = put(o, G(), 0, 13, 0); w.add(mk('ferrisW', () => [...[-1.2, 1.2].flatMap(z => [[ring(10, 0.24, 60).translate(0, 0, z), '#ff5f8f', 0.5], [ring(5.5, 0.16, 40).translate(0, 0, z), W, 0.5], ...N(8, (i, a) => [cyl(0.13, 0.13, 10, 0, 5, 0, 'y', 8).rotateZ(a).translate(0, 0, z), W, 0.5])]), ...N(16, (i, a) => [sph(0.3, Math.cos(a) * 10, Math.sin(a) * 10, 1.55), PAL[i % 8], 0.5])]));
    const cs = N(8, (i, a) => { const c = mk('cab' + i, () => [[sph(1.35, 0, -1.3, 0, 1, 0.85, 1), PAL[i], 0.5], [cyl(1.4, 1.4, 0.2, 0, -0.95, 0, 'y', 20), W, 0.3], [cyl(0.09, 0.09, 1.2, 0, -0.4, 0), W, 0.5], [cone(1.5, 0.7, 0, 0.35, 0, 18), PAL[(i + 3) % 8], 0.5], [sph(0.55, 0, -0.45, 0), PAL[(i + 5) % 8], 0.5]], 0.04); w.add(c); return [c, a]; });
    return { o, tick: t => { w.rotation.z = t * 0.22; for (const [c, a] of cs) { c.position.set(Math.cos(a) * 10, Math.sin(a) * 10, 0); c.rotation.z = -w.rotation.z + Math.sin(t * 1.3 + a) * 0.1; } } };
  } },
  carousel: { r: 7.5, make() {
    const o = G(); o.add(mk('carB', () => [[cyl(6.8, 7.2, 0.9, 0, 0.45, 0, 'y', 36), '#ff8fb8', 0.5], [cyl(6.9, 6.9, 0.25, 0, 0.95, 0, 'y', 36), '#fff3c8', 0.3], [cyl(1.4, 1.6, 6.5, 0, 4, 0, 'y', 20), '#fff3c8', 0.5]]));
    const s = put(o, G(), 0, 0, 0); s.add(mk('carT', () => [...N(12, (i, a) => [new THREE.ConeGeometry(7.4, 3.4, 3, 1, false, a, TAU / 12).translate(0, 8.6, 0), i % 2 ? '#ff5f8f' : W, 0.3]), [ring(7.3, 0.3, 48).rotateX(PI / 2).translate(0, 6.9, 0), '#ffd23f', 0.5], [sph(0.7, 0, 10.6, 0), '#ffd23f', 0.5], ...N(12, (i, a) => [sph(0.33, Math.cos(a) * 7.3, 6.6, Math.sin(a) * 7.3), PAL[i % 8], 0.5])]));
    const hs = N(6, (i, a) => { const h = G(); h.add(mk('carH' + i, () => [[cyl(0.1, 0.1, 5.6, 0, 1.4, 0), '#ffd23f', 1], [sph(1.0, 0, 0, 0, 0.8, 0.85, 1.35), PAL[(i * 3) % 8], 0.5], [sph(0.62, 0, 0.75, -1.25), PAL[(i * 3) % 8], 0.5], ...eyes(0, 0.95, -1.72, 0.45), ...pair(cyl(0.16, 0.14, 0.9, 0.42, -0.95, -0.6), W, 0.3), ...pair(cyl(0.16, 0.14, 0.9, 0.42, -0.95, 0.7), W, 0.3), [taper([[0, 0.3, 1.2], [0, 0.6, 1.8], [0, 0.1, 2.2]], 0.22, 0.05), PAL[(i * 3 + 2) % 8], 0.5]], 0.035)); s.add(h); h.position.set(Math.cos(a) * 5.1, 3, Math.sin(a) * 5.1); h.rotation.y = -a + PI; return h; });
    return { o, tick: t => { s.rotation.y = t * 0.55; hs.forEach((h, i) => { h.position.y = 3 + Math.sin(t * 2.6 + i * 1.7) * 0.75; }); } };
  } },
  train: { r: 13, make() {
    const o = G(), R = 11, H = a => 5.2 + Math.sin(a * 2) * 1.8, P = a => [Math.cos(a) * R, H(a), Math.sin(a) * R]; const pts = N(48, (i, a) => P(a));
    const closed = (r, y, rad) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0] * r / R, p[1] + y, p[2] * r / R)), true), 96, rad, 7, true);
    o.add(mk('railT', () => [[closed(R - 0.7, 0, 0.17), '#ff7a2f', 0.5], [closed(R + 0.7, 0, 0.17), '#ff7a2f', 0.5], ...N(48, (i, a) => [box(1.9, 0.14, 0.36).rotateY(-a).translate(...P(a).map((v, k) => k === 1 ? v - 0.15 : v)), '#8c5a30', 3]), ...N(8, (i, a) => [cyl(0.26, 0.36, H(a), Math.cos(a) * R, H(a) / 2 - 0.1, Math.sin(a) * R), '#c9d2ea', 0.5])]));
    const cars = [0, 1, 2, 3, 4].map(i => { const c = mk('car' + i, () => i ? [[sph(1.15, 0, 1.05, 0, 0.95, 0.9, 1.1), PAL[(i * 2 + 3) % 8], 0.5], ...N(6, (k, a) => [sph(0.24, Math.cos(a) * 0.75, 1.9, Math.sin(a) * 0.75), PAL[(k + i) % 8], 0.5])] : [[sph(1.3, 0, 1.15, 0, 0.95, 0.95, 1.15), '#ff4f6e', 0.5], [cyl(0.3, 0.45, 0.8, 0, 2.5, 0), '#ffd23f', 0.5], ...pair(cyl(0.42, 0.42, 0.2, 0.95, 0.35, 0, 'x', 16), INK, 0.5)], 0.04); o.add(c); return c; });
    return { o, tick: t => cars.forEach((c, i) => { const a = -t * 0.62 + i * 0.24; c.position.set(...P(a)); c.rotation.y = -a + PI; c.rotation.x = 0; }) };
  } },
  mill: { r: 5.5, make() {
    const o = G(); o.add(mk('millB', () => [[cyl(2.2, 3.2, 9, 0, 4.5, 0, 'y', 22), '#fff3dc', 0.3], ...[2.2, 5].map(y => [cyl(3.05 - y * 0.1, 3.1 - y * 0.1, 0.4, 0, y, 0, 'y', 22), '#ff8f5a', 0.3]), [cone(2.9, 3.2, 0, 10.5, 0, 22), '#4fae5a', 0.5], [sph(0.4, 0, 12.2, 0), '#ffd23f', 0.5], [box(1.5, 2.4, 0.4, 0, 1.2, 3.0), '#8c5a30', 3]]));
    const b = put(o, G(), 0, 8.8, 3.1); b.add(mk('millS', () => [[sph(0.7, 0, 0, 0), '#ffd23f', 0.5], ...[0, 1, 2, 3].flatMap(i => [[cyl(0.14, 0.14, 6.4, 0, 3.2, 0).rotateZ(i * PI / 2), '#8c5a30', 3], [sph(1.3, 0.55, 3.9, 0, 0.72, 1.85, 0.12).rotateZ(i * PI / 2), i % 2 ? '#7ee08a' : '#b7f28f', 0.3]])]));
    return { o, tick: t => { b.rotation.z = -t * 0.8; } };
  } },
  whale: { r: 0, air: 1, make(X) {     // 길 위를 뛰어넘는 고래(짚신벌레)
    const o = G(), c = { space: '#7f6bff', sky: '#6fb8ff', abyss: '#2f9fd0', acid: '#9be04f', frost: '#8fd0ff' }[X.map.theme] || '#ff8fb8', b = put(o, G(), 0, 0, 0);
    b.add(mk('whale' + c, () => [[sph(3.4, 0, 0, 0, 1, 0.86, 1.7, 30), c, 0.5], [sph(3.15, 0, -0.75, -0.3, 0.95, 0.72, 1.6, 26), '#fff6e8', 0.3], ...pair(sph(0.5, 2.2, 0.35, -3.9), W, 0.5), ...pair(sph(0.32, 2.3, 0.35, -4.2), INK, 0.5), ...pair(sph(0.5, 2.55, -0.5, -3.5, 0.5, 0.6, 1), '#ff9fb8', 0), ...pair(sph(1.6, 3.6, -1.0, -0.6, 1.1, 0.2, 0.55).rotateZ(-0.12), c, 0.5), ...N(18, (i, a) => [taper([[Math.cos(a) * 3.2, Math.sin(a) * 2.7, 1.2], [Math.cos(a) * 4.0, Math.sin(a) * 3.5, 2.2]], 0.12, 0.05, 6, 6), W, 0.3]), [sph(0.9, 0.9, 1.9, 0.4, 1, 0.6, 1), '#ffe25a', 0.5], [sph(0.7, -1.0, 2.1, 1.6, 1, 0.6, 1), '#4fd1c5', 0.5]], 0.07));
    const tl = put(b, G(), 0, 0, 5.2); tl.add(mk('whaleT' + c, () => [[taper([[0, 0, -0.6], [0, 0.4, 1.6], [0, 0.9, 2.8]], 1.5, 0.5), c, 0.5], ...pair(sph(1.6, 1.5, 1.0, 3.2, 1.05, 0.18, 0.65).rotateZ(0.12), c, 0.5)], 0.07));
    const f = X.f, D = 30, up = f.py; return { o, tick: t => { const u = (t * 0.085 + X.k * 0.37) % 1, a = u * 1.6 - 0.3, d = (a * 2 - 1) * D * X.side, y = Math.sin(Math.min(1, Math.max(0, a)) * PI) * 24 - 9; o.visible = a > -0.05 && a < 1.05; o.position.set(f.px + f.rx * d, up + y, f.pz + f.rz * d); const v = Math.cos(a * PI) * 24 * PI / (2 * D); o.rotation.set(0, Math.atan2(-f.rx * X.side, -f.rz * X.side), 0); b.rotation.x = Math.atan(v); tl.rotation.x = Math.sin(t * 5) * 0.35; } };
  } },
  jelly: { r: 6, make() {
    const o = G(), js = [[0, 13, 0, 1.35, '#ff8fd0'], [-5, 9, 2.5, 0.85, '#8fd8ff'], [5, 10.5, -1.5, 1.0, '#ffd78f']].map(([x, y, z, s, c], i) => { const g = put(o, G(), x, y, z); g.scale.setScalar(s); const cap = mk('jelC' + c, () => [[new THREE.SphereGeometry(2.6, 28, 14, 0, TAU, 0, PI * 0.55).scale(1, 0.9, 1), c, 0.5], [cyl(2.55, 2.2, 0.4, 0, -0.35, 0, 'y', 28), W, 0.3], ...N(5, (k, a) => [sph(0.42, Math.cos(a) * 1.5, 1.75, Math.sin(a) * 1.5, 1, 0.5, 1), W, 0.3]), ...eyes(0, 0.5, -2.35, 1)], 0.05), tn = mk('jelT' + c, () => N(8, (k, a) => { const x = Math.cos(a) * 1.6, z = Math.sin(a) * 1.6; return [taper([[x, 0, z], [x * 1.2, -2, z * 1.1], [x * 0.8, -4, z * 0.9], [x * 1.2, -6, z * 1.2]], 0.24, 0.05, 14, 6), k % 2 ? c : W, 0.3]; }), 0.035); g.add(cap, tn); return { g, cap, tn, y, i }; });
    return { o, tick: t => { for (const j of js) { const p = Math.sin(t * 2 + j.i * 2); j.g.position.y = j.y + Math.sin(t * 0.8 + j.i * 2) * 1.6; j.cap.scale.set(1 + p * 0.07, 1 - p * 0.1, 1 + p * 0.07); j.tn.scale.y = 1 + p * 0.12; j.g.rotation.y = Math.sin(t * 0.4 + j.i) * 0.4; } } };
  } },
  heart: { r: 7.5, make() {
    const o = G(), h = put(o, G(), 0, 8.5, 0); o.add(mk('heartB', () => [[cyl(5.6, 6.4, 1.4, 0, 0.7, 0, 'y', 32), '#fff1e6', 0.3], [ring(5.7, 0.35, 44).rotateX(PI / 2).translate(0, 1.4, 0), '#ffd23f', 0.5]]));
    h.add(mk('heart', () => [[sph(3.9, -2.0, 1.4, 0, 1, 1, 0.85, 28), '#ff4f5e', 0.5], [sph(3.9, 2.0, 1.4, 0, 1, 1, 0.85, 28), '#ff4f5e', 0.5], [new THREE.SphereGeometry(5.3, 30, 20).scale(1, 1.15, 0.72).translate(0, -1.2, 0), '#ff4f5e', 0.5], [taper([[0, 3.5, 0], [0.4, 6.2, 0], [2.4, 7.2, 0], [4.0, 5.6, 0]], 1.15, 0.95), '#ff7a86', 0.5], [taper([[-1.6, 4, 0.4], [-2.2, 6.4, 0.4], [-4.2, 7.0, 0.4]], 0.95, 0.75), '#4f8dff', 0.5], [taper([[3.0, 4.2, 2.4], [3.9, 2.0, 2.9], [3.3, -0.4, 3.0], [1.6, -3.2, 3.2]], 0.3, 0.14), '#4f8dff', 0.5], [taper([[-3.0, 4.2, 2.4], [-4.1, 1.8, 2.8], [-3.2, -1.0, 2.9]], 0.3, 0.14), '#ffb0b8', 0.5]], 0.07));
    return { o, tick: t => { const u = (t * 1.15) % 1, k = Math.exp(-u * 9) * 0.13 + Math.exp(-Math.abs(u - 0.28) * 16) * 0.08; h.scale.set(1 + k, 1 + k * 0.8, 1 + k); h.rotation.y = Math.sin(t * 0.5) * 0.2; } };
  } },
  octo: { r: 8, make() {
    const o = G(), h = put(o, G(), 0, 8, 0); h.add(mk('octoH', () => [[sph(4.4, 0, 1.6, 0, 1, 0.96, 1, 30), '#a889f2', 0.5], [sph(1.1, 2.0, 5.0, 0.4), '#c9b6ff', 0.5], [sph(0.8, -1.4, 5.4, 0.8), '#c9b6ff', 0.5], ...eyes(0, 1.8, -4.05, 2.2), ...N(7, (i, a) => [taper([[Math.cos(a) * 3, 4.2, Math.sin(a) * 3], [Math.cos(a) * 5, 6.4, Math.sin(a) * 5], [Math.cos(a + 0.4) * 6.2, 7.6, Math.sin(a + 0.4) * 6.2]], 0.4, 0.08), '#8a63e6', 0.5])], 0.06));
    const lg = N(8, (i, a) => { const g = put(o, G(), Math.cos(a) * 2.4, 7.4, Math.sin(a) * 2.4); g.rotation.y = -a; g.add(mk('octoL', () => [[taper([[0, 0, 0], [3.2, 0.6, 0], [5.2, -3, 0], [4.8, -6.4, 0], [6.6, -7.0, 0]], 0.95, 0.28, 24, 10), '#8a63e6', 0.5], ...[[3.4, 1.0], [5.6, -2.4], [5.7, -5]].map(p => [sph(0.42, p[0], p[1], 0), '#ffe25a', 0.5])], 0.05)); return g; });
    return { o, tick: t => { h.position.y = 8 + Math.sin(t * 1.6) * 0.5; h.rotation.y = Math.sin(t * 0.6) * 0.35; lg.forEach((g, i) => { g.rotation.z = Math.sin(t * 1.6 + i * 1.3) * 0.13 + (i % 2 ? 0.06 : 0); g.position.y = 7.4 + Math.sin(t * 1.6) * 0.4; }); } };
  } },
  dna: { r: 5, make() {
    const o = G(), s = put(o, G(), 0, 1, 0); o.add(mk('dnaB', () => [[cyl(3.8, 4.4, 1.3, 0, 0.65, 0, 'y', 30), '#5a5f86', 0.5], [ring(3.7, 0.3, 40).rotateX(PI / 2).translate(0, 1.3, 0), '#4fd1c5', 0.5]]));
    s.add(mk('dna', () => { const n = 40, h = 20, P = k => [...Array(n + 1)].map((_, i) => { const a = i / n * PI * 4.4 + k * PI; return [Math.cos(a) * 3, i / n * h, Math.sin(a) * 3]; }), A = P(0), B = P(1), out = [[tube(A, 0.42, 120, 8), '#ff5f8f', 0.5], [tube(B, 0.42, 120, 8), '#4fa8ff', 0.5]]; for (let i = 1; i < n; i += 2) { const a = Math.atan2(A[i][2], A[i][0]); for (const k of [-1, 1]) out.push([cyl(0.24, 0.24, 2.9, k * 1.45, 0, 0, 'x', 8).rotateY(-a).translate(0, A[i][1], 0), ['#ffe25a', '#5fd36a', '#ffb52e', '#a889f2'][((i >> 1) + (k > 0 ? 1 : 0)) % 4], 0.5]); } return out; }, 0.045));
    return { o, tick: t => { s.rotation.y = t * 0.7; } };
  } },
  eye: { r: 7, make() {
    const o = G(), e = put(o, G(), 0, 10, 0), lid = []; o.add(mk('eyeB', () => [[cyl(1.1, 2.4, 6, 0, 3, 0, 'y', 20), '#ff7aa8', 0.5], ...N(6, (i, a) => [taper([[Math.cos(a) * 1.4, 3, Math.sin(a) * 1.4], [Math.cos(a) * 3.2, 1.2, Math.sin(a) * 3.2], [Math.cos(a) * 5, 0.1, Math.sin(a) * 5]], 0.5, 0.2), '#ff5f8f', 0.5])]));
    e.add(mk('eye', () => [[sph(5, 0, 0, 0, 1, 1, 1, 34), '#fffaf4', 0.5], [sph(2.7, 0, 0, 3.05, 1, 1, 0.85, 28), '#2fb4ff', 0.5], [sph(1.55, 0, 0, 4.35, 1, 1, 0.75, 22), INK, 0.5], [sph(0.62, 0.95, 1.05, 5.15), W, 0], ...N(7, (i, a) => [taper([[Math.cos(a) * 4.9, Math.sin(a) * 4.9, -0.8], [Math.cos(a) * 4.5, Math.sin(a) * 4.5, 1.6], [Math.cos(a + 0.2) * 3.8, Math.sin(a + 0.2) * 3.8, 3.0]], 0.16, 0.05, 10, 6), '#ff6a7a', 0.3])], 0.06));
    for (const k of [1, -1]) { const g = G(); g.add(mk('lid' + k, () => [[new THREE.SphereGeometry(5.35, 30, 12, 0, TAU, 0, PI / 2).scale(1, k, 1), '#ff8fb8', 0.5]], 0)); g.children[0].material = Object.assign(propMat(LOW).clone(), { side: THREE.DoubleSide, name: '', onBeforeCompile: propMat(LOW).onBeforeCompile, customProgramCacheKey: propMat(LOW).customProgramCacheKey }); g.children[0].material.userData = {}; o.add(g); g.position.y = 10; lid.push([g, k]); }
    return { o, tick: t => { e.rotation.y = Math.sin(t * 0.7) * 0.7; e.rotation.x = Math.sin(t * 0.43) * 0.25; const u = t % 4.2, bl = u < 0.3 ? Math.sin(u / 0.3 * PI) : 0; for (const [g, k] of lid) g.rotation.x = -k * (1.05 - bl * 1.0); } };
  } },
  sat: { r: 6, air: 2, make() {
    const o = G(), s = put(o, G(), 0, 12, 0); s.add(mk('sat', () => [[new THREE.IcosahedronGeometry(2.6, 1), '#c9d2ea', 1], ...N(6, (i, a) => [sph(0.55, Math.cos(a) * 2.5, Math.sin(a) * 2.5, 0), '#ffb52e', 0.5]), ...pair(cyl(0.2, 0.2, 2.4, 3.6, 0, 0, 'x'), W, 1), ...pair(box(5.4, 3.2, 0.18, 7.4, 0, 0), '#3f6bff', 0.5), ...[5.6, 7.4, 9.2].flatMap(x => pair(box(0.12, 3.3, 0.26, x, 0, 0), W, 0.5)), [sph(1.7, 0, 3.6, 0, 1, 0.4, 1), W, 0.5], [cyl(0.08, 0.08, 1.4, 0, 4.4, 0), '#ff4f6e', 0.5], [sph(0.3, 0, 5.2, 0), '#ff4f6e', 0.5]], 0.05));
    return { o, tick: t => { s.rotation.y = Math.sin(t * 0.3) * 0.9; s.rotation.z = Math.sin(t * 0.5) * 0.25; s.position.y = 12 + Math.sin(t * 0.7) * 1.6; } };
  } },
  volcano: { r: 11, make(X) {
    const o = G(), hot = X.map.theme === 'acid' ? ['#b6ff3f', '#e8ffb0'] : ['#ff7a2f', '#ffd23f'], dk = X.map.theme === 'acid' ? '#7a6a4a' : '#6a4f6a'; o.add(mk('vol' + hot[0], () => { const g = new THREE.CylinderGeometry(3.2, 10.5, 12, 22, 5), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.09 * Math.sin(a * 5 + p.getY(i)) + 0.05 * Math.sin(a * 9); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals(); return [[g.translate(0, 6, 0), dk, 4], [cyl(2.9, 2.9, 0.4, 0, 12.0, 0, 'y', 22), hot[0], 0.5], ...N(5, (i, a) => [taper([[Math.cos(a) * 3.0, 12, Math.sin(a) * 3.0], [Math.cos(a + 0.1) * 5.2, 8.6, Math.sin(a + 0.1) * 5.2], [Math.cos(a) * 7.4, 5 - i % 2 * 2, Math.sin(a) * 7.4]], 0.85, 0.3), hot[i % 2], 0.5])]; }, 0.07));
    const bs = N(9, i => { const b = mk('lava' + hot[i % 2], () => [[sph(0.75, 0, 0, 0), hot[i % 2], 0.5]], 0.04); o.add(b); return b; });
    return { o, tick: t => bs.forEach((b, i) => { const u = (t * 0.42 + i * 0.111) % 1, a = i * 2.4; b.position.set(Math.cos(a) * u * 9, 12 + u * 26 - u * u * 36, Math.sin(a) * u * 9); b.scale.setScalar(1.2 - u * 0.5); }) };
  } },
  crystal: { r: 6.5, make(X) {
    const c = X.map.theme === 'frost' ? ['#bfe9ff', '#7fd0ff', '#eaf9ff'] : X.map.theme === 'abyss' ? ['#4fffd8', '#38b0ff', '#c9fff2'] : ['#ff7ae0', '#a45cff', '#7fe0ff'], o = G(), hv = put(o, G(), 0, 13, 0); o.add(mk('cry' + c[0], () => N(9, (i, a) => { const h = 5 + (i * 37 % 5) * 1.7, r = i ? 3.4 : 0, g = new THREE.CylinderGeometry(0.05, 1.3, h, 6).translate(0, h / 2, 0); g.rotateZ(i ? -0.38 : 0).rotateY(-a).translate(Math.cos(a) * r, 0, Math.sin(a) * r); return [g, c[i % 3], 0.5]; })));
    hv.add(mk('cryH' + c[0], () => [[new THREE.OctahedronGeometry(1.9).scale(0.8, 1.5, 0.8), c[1], 0.5], ...N(6, (i, a) => [new THREE.OctahedronGeometry(0.55).scale(0.7, 1.4, 0.7).translate(Math.cos(a) * 4, Math.sin(a * 2), Math.sin(a) * 4), c[i % 3], 0.5])]));
    return { o, tick: t => { hv.rotation.y = t * 0.8; hv.position.y = 13 + Math.sin(t * 1.2) * 0.9; } };
  } },
  light: { r: 5, make() {
    const o = G(), b = put(o, G(), 0, 14.6, 0); o.add(mk('lightB', () => [[cyl(4.0, 4.6, 1.2, 0, 0.6, 0, 'y', 26), '#8f9bbd', 0], ...N(6, i => [cyl(1.75 + (5 - i) * 0.2, 1.95 + (5 - i) * 0.2, 2.1, 0, 2.2 + i * 2.05, 0, 'y', 24), i % 2 ? W : '#ff4f5e', 0.3]), [cyl(2.5, 2.5, 0.4, 0, 13.6, 0, 'y', 24), '#5a5f86', 0.5], [cyl(1.3, 1.3, 2, 0, 14.7, 0, 'y', 18), '#ffe98a', 0.5], [cone(2.1, 1.8, 0, 16.5, 0, 20), '#ff4f5e', 0.5]]));
    const m = new THREE.MeshBasicMaterial({ color: '#fff3a8', transparent: true, opacity: 0.3, vertexColors: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }); for (const k of [-1, 1]) { const g = new THREE.CylinderGeometry(3.4, 0.7, 26, 16, 6, true), A = g.attributes.position, c = new Float32Array(A.count * 3); for (let i = 0; i < A.count; i++) c.fill(Math.pow(Math.max(0, 0.5 - A.getY(i) / 26), 1.6), i * 3, i * 3 + 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); b.add(new THREE.Mesh(g.rotateZ(-PI / 2 * k).translate(k * 13.5, 0, 0), m)); }
    return { o, tick: t => { b.rotation.y = t * 0.9; } };
  } },
  phage: { r: 7, make() {
    const o = G(), b = put(o, G(), 0, 0, 0); b.add(mk('phage', () => [[new THREE.IcosahedronGeometry(3.4, 0).scale(1, 1.25, 1).translate(0, 14, 0), '#4fd1c5', 0.5], [cyl(1.0, 1.0, 5.4, 0, 8, 0, 'y', 16), '#ffb52e', 0.5], ...[6, 7.2, 8.4, 9.6].map(y => [ring(1.05, 0.24).rotateX(PI / 2).translate(0, y, 0), '#ff7a2f', 0.5]), [cyl(1.8, 1.8, 0.6, 0, 5.2, 0, 'y', 6), '#5a5f86', 0.5]], 0.06));
    const lg = N(6, (i, a) => { const g = put(b, G(), 0, 5.2, 0); g.rotation.y = -a; g.add(mk('phL', () => [[taper([[1.4, 0, 0], [4.2, 3.2, 0], [5.8, -5.0, 0]], 0.42, 0.2), '#ff7a2f', 0.5], [sph(0.55, 4.2, 3.1, 0), '#ffe25a', 0.5]], 0.05)); return g; });
    return { o, tick: t => { b.position.y = Math.abs(Math.sin(t * 1.8)) * 0.8; b.rotation.z = Math.sin(t * 1.8) * 0.05; lg.forEach((g, i) => { g.rotation.z = Math.sin(t * 3.6 + i * PI) * 0.1; }); } };
  } },
  snowman: { r: 6, make() {
    const o = G(), h = put(o, G(), 0, 7.6, 0), arm = []; o.add(mk('bigsnow', () => [[sph(4.6, 0, 3.8, 0, 1, 0.9, 1, 28), '#f6fbff', 10], ...[5.6, 4.2, 2.8].map(y => [sph(0.4, 0, y, 4.35 - Math.abs(y - 4) * 0.1), INK, 0.5]), [ring(2.8, 0.7).rotateX(PI / 2).translate(0, 7.5, 0), '#ff3f5e', 0.2], [box(1.1, 3.0, 0.5).rotateZ(-0.2).translate(-1.6, 5.9, 3.4), '#ff3f5e', 0.2]]));
    h.add(mk('bigsnowH', () => [[sph(3.1, 0, 2.2, 0, 1, 1, 1, 26), W, 10], [cone(0.45, 2.4, 0, 0, 0, 12).rotateX(PI / 2).translate(0, 2.0, 3.9), '#ff8a2a', 0.5], ...pair(sph(0.4, 1.05, 3.0, 2.8), INK, 0.5), ...pair(sph(0.5, 1.8, 1.9, 2.5, 1, 0.6, 0.4), '#ffb0c0', 0), [cyl(3.3, 3.3, 0.4, 0, 4.6, 0, 'y', 26), INK, 0.2], [cyl(2.0, 2.2, 2.8, 0, 6.1, 0, 'y', 26), INK, 0.2], [cyl(2.25, 2.25, 0.7, 0, 5.1, 0, 'y', 26), '#27c4f5', 0.5]]));
    for (const k of [-1, 1]) { const g = put(o, G(), k * 4, 5.4, 0); g.add(mk('snA' + k, () => [[taper([[0, 0, 0], [k * 2.2, 1.6, 0], [k * 3.8, 3.4, 0]], 0.28, 0.16), '#8a5a35', 0], [sph(0.7, k * 3.9, 3.7, 0), '#ff3f5e', 0.3]])); arm.push([g, k]); }
    return { o, tick: t => { h.rotation.y = Math.sin(t * 0.8) * 0.4; h.rotation.z = Math.sin(t * 1.6) * 0.05; for (const [g, k] of arm) g.rotation.z = k > 0 ? Math.sin(t * 5) * 0.3 : Math.sin(t * 1.6) * 0.1; } };
  } },
};
export function buildLandmarks(X) {
  LOW = X.quality === 'low';
  const { map, S, groundAt, roadClear, base, quality } = X, group = new THREE.Group(), spots = [], list = [], keys = quality === 'low' ? (map.land || []).slice(0, 3) : map.land || [], n = keys.length;
  keys.forEach((key, k) => {
    const D = L[key]; if (!D) return; let best = null;
    // 볼 수 있는 자리: 트랙을 n 등분한 곳 근처에서 길을 막지 않는 가장 가까운 옆자리
    for (let q = 0; q < 30 && !best; q++) for (const side of k % 2 ? [1, -1] : [-1, 1]) {
      const s = ((((k + 0.55) / n + (q % 2 ? 1 : -1) * Math.ceil(q / 2) * 0.017) % 1 + 1) % 1) * S.L, f = frameAt(S, s, {}); if (f.f & 10 || f.uy < 0.85) continue;
      if (D.air === 1) { if (roadClearAbove(X, f)) best = { x: f.px, z: f.pz, f, side, r: 0 }; if (best) break; continue; }
      for (const g of [4, 9, 15, 24]) { const d = side * (f.w + D.r + g), x = f.px + f.rx * d, z = f.pz + f.rz * d; if (roadClear(x, z, D.r) && (map.float || q > 18 || Math.abs(groundAt(x, z) - f.py) < 6) && spots.every(p => Math.hypot(p.x - x, p.z - z) > p.r + D.r + 4)) { best = { x, z, f, side, r: D.r }; break; } }
      if (best) break;
    }
    if (!best) return; const it = D.make({ map, f: best.f, side: best.side, k }), o = it.o, f = best.f; group.add(o);
    if (D.air !== 1) {
      const y = map.float ? f.py - 7 : groundAt(best.x, best.z) - 0.4; o.position.set(best.x, y, best.z); o.rotation.y = Math.atan2(f.px - best.x, f.pz - best.z);
      if (map.float && D.air !== 2) o.add(mk('isle' + Math.round(D.r), () => [[cyl(D.r + 1.5, D.r + 1, 1.2, 0, -0.6, 0, 'y', 26), '#8fe07f', 0.2], [cone(D.r + 1, D.r * 1.1, 0, 0, 0, 12).rotateX(PI).translate(0, -1.2 - D.r * 0.55, 0), '#a88a6a', 4]]));
      spots.push({ x: best.x, z: best.z, r: D.r });
    }
    o.traverse(m => { if (m.isMesh && quality !== 'low' && !m.material.transparent) m.castShadow = true; });
    list.push({ o, tick: it.tick, p: new THREE.Vector3(best.x, f.py, best.z), air: D.air === 1 });
  });
  const update = (t, cam) => { for (const l of list) { const d = l.p.distanceToSquared(cam), v = d < 330 * 330; if (!v) { l.o.visible = false; continue; } l.o.visible = true; if (d < 230 * 230 || l.air) l.tick(t); } };
  update(1, new THREE.Vector3()); for (const l of list) l.tick(1);
  return { group, spots, update };
}
// 고래가 뛰어넘을 만큼 위가 비어 있는가
function roadClearAbove(X, f) { let ok = true; X.near(f.px, f.pz, 30, i => { if (X.C.py[i] > f.py + 4 && Math.hypot(X.C.px[i] - f.px, X.C.pz[i] - f.pz) < 32) ok = false; }); return ok; }
