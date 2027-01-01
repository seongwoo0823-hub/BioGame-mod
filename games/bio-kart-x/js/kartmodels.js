// 카트 28대의 입체 모양 (모두 코드로 만듦, 내려받는 파일 없음). 공구함은 kartkit.js, 자리 값은 kartmeta.js
// 앞쪽이 -Z, 바퀴 바닥 y=0. 부품 이름: Body · Engine · Wheel_FL/FR/RL/RR(오토바이 Wheel_F/R) · Steering_Wheel
import * as THREE from 'three';
import { Loft, ball, box, rod, ring, pipe, lathe, bar, horn, slab, cbox, mir as mirG, SH, digits, fender, shock, wheelGeos, engineList, wheelList, packGeo, shadeGeos, INK, STEEL, IRON, GUN } from './kartkit.js';
import { mountsOf, setMount } from './kartmeta.js';
import { glassMat } from './toon.js';

const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z);
// ---------- 다른 파일(소품·아이템·상자 연출)이 쓰는 옛 도형 도우미
export const sph = (r, x, y, z, sx = 1, sy = 1, sz = 1, n = 18) => new THREE.SphereGeometry(r, n, Math.round(n * 0.7)).scale(sx, sy, sz).translate(x, y, z);
export const cyl = (r1, r2, h, x, y, z, ax = 'y', n = 16) => { const g = new THREE.CylinderGeometry(r1, r2, h, n); if (ax === 'x') g.rotateZ(PI / 2); if (ax === 'z') g.rotateX(PI / 2); return g.translate(x, y, z); };
export const tube = (pts, r, n = 20, seg = 8) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), n, r, seg, false);
// 굵기가 변하는 관 (꼬리 · 뿔 · 수염)
export function taper(pts, r0, r1, n = 18, seg = 10, f = t => t) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => V(...p))), fr = c.computeFrenetFrames(n, false), P = [], I = [];
  for (let i = 0; i <= n; i++) { const t = i / n, p = c.getPointAt(t), r = Math.max(0.002, r0 + (r1 - r0) * f(t)); for (let k = 0; k < seg; k++) { const a = k / seg * PI * 2, x = Math.cos(a) * r, y = Math.sin(a) * r; P.push(p.x + fr.normals[i].x * x + fr.binormals[i].x * y, p.y + fr.normals[i].y * x + fr.binormals[i].y * y, p.z + fr.normals[i].z * x + fr.binormals[i].z * y); } }
  for (let i = 0; i < n; i++) for (let k = 0; k < seg; k++) { const a = i * seg + k, b = i * seg + (k + 1) % seg, c2 = a + seg, d = b + seg; I.push(a, b, c2, b, d, c2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
// 둥근 네모 단면을 이어 만든 차체: [z, 반폭, 아래, 위, 각짐(0.5=상자, 1=타원)]
export function loft(secs, seg = 28, sub = 7, x0 = 0) {
  const P = [], I = [], n = (secs.length - 1) * sub, cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  const at = (i, c) => secs[Math.max(0, Math.min(secs.length - 1, i))][c] ?? 0.75;
  for (let i = 0; i <= n; i++) {
    const u = i / sub, j = Math.min(secs.length - 2, Math.floor(u)), t = u - j, q = c => cr(at(j - 1, c), at(j, c), at(j + 1, c), at(j + 2, c), t);
    const z = q(0), w = Math.max(0.004, q(1)), lo = q(2), hi = Math.max(lo + 0.006, q(3)), e = q(4), my = (lo + hi) / 2, hh = (hi - lo) / 2;
    for (let k = 0; k < seg; k++) { const a = k / seg * PI * 2, c = Math.cos(a), s = Math.sin(a); P.push(x0 + Math.sign(c) * Math.abs(c) ** e * w, my + Math.sign(s) * Math.abs(s) ** e * hh, z); }
  }
  for (let i = 0; i < n; i++) for (let k = 0; k < seg; k++) { const a = i * seg + k, b = i * seg + (k + 1) % seg, c = a + seg, d = b + seg; I.push(a, b, c, b, d, c); }
  for (const [r, f] of [[0, 1], [n, 0]]) { const c = P.length / 3; let x = 0, y = 0, z = 0; for (let k = 0; k < seg; k++) { const q = (r * seg + k) * 3; x += P[q]; y += P[q + 1]; z += P[q + 2]; } P.push(x / seg, y / seg, z / seg); for (let k = 0; k < seg; k++) { const a = r * seg + k, b = r * seg + (k + 1) % seg; f ? I.push(c, b, a) : I.push(c, a, b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
// 납작한 판(날개 · 칼날): 점 목록을 부드럽게 잇고 두께를 줌. 그린 면은 XY 평면
export function plate(pts, d = 0.05, smooth = true, bev = 0.02) {
  const s = new THREE.Shape(); if (smooth) { const c = new THREE.CatmullRomCurve3(pts.map(p => V(p[0], p[1], 0)), true, 'catmullrom', 0.5).getPoints(pts.length * 6); c.forEach((p, i) => i ? s.lineTo(p.x, p.y) : s.moveTo(p.x, p.y)); } else pts.forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1]));
  return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 2, curveSegments: 6 }).translate(0, 0, -d / 2);
}
export const mir = g => { const h = g.clone().scale(-1, 1, 1); if (h.index) { const a = h.index.array; for (let i = 0; i < a.length; i += 3) { const t = a[i]; a[i] = a[i + 1]; a[i + 1] = t; } } else for (const k of ['position', 'normal', 'uv']) { const A = h.attributes[k]; if (!A) continue; const n = A.itemSize, r = A.array; for (let i = 0; i < A.count; i += 3) for (let c = 0; c < n; c++) { const t = r[i * n + c]; r[i * n + c] = r[(i + 1) * n + c]; r[(i + 1) * n + c] = t; } } h.computeVertexNormals(); return h; };
// ---------------------------------------------------------------- 조립대
const mats = new Map(), SLOT = { P: 'Kart_Primary', S: 'Kart_Secondary', A: 'Kart_Accent', F: 'Kart_Fixed' };
function mat(slot, color) { const k = slot + color; if (!mats.has(k)) { const m = new THREE.MeshStandardMaterial({ color, roughness: 0.4, vertexColors: true }); m.name = SLOT[slot]; m.userData.cached = true; mats.set(k, m); } return mats.get(k); }
const HEAD = '#fff0cc', TAIL = '#ff2414', CU = '#b98a5e';
// 단면 한 줄: z, 반폭, 아래, 위, 가운데x, {y 허리높이, t 윗폭비, b 바닥폭비, r 둥글기, c 지붕배}
const q = (z, w, lo, hi, cx = 0, o = {}) => [z, w, lo, hi, o.y, o.t, o.b, o.r, o.c, cx];
const Q = (o, rows) => rows.map(r => q(r[0], r[1], r[2], r[3], r[4] || 0, { ...o, ...r[5] }));

const rows = s => s[0].length > 6 ? s : Q({}, s);

class Bench {
  constructor(id, P, S, A) { this.id = id; this.col = { P, S, A, F: '#ffffff' }; this.l = { P: [], S: [], A: [], F: [] }; this.m = mountsOf(id); this.w = []; this.g = []; this.eng = null; this.sw = { shape: 0, c1: INK, c2: STEEL }; }
  a(c, k, ...gs) { const s = /^[PSA]/.test(c) ? c[0] : 'F'; for (const g of gs) this.l[s].push([g, c, k]); return this; }
  b(c, k, ...gs) { for (const g of gs) this.a(c, k, g, mirG(g)); return this; }
  // 차체 판 하나 / 양쪽
  body(c, secs, o = {}, k = 0.6) { const L = new Loft(rows(secs), { under: 1, ...o }); this.a(c, k, L.geo()); return L; }
  pods(c, secs, o = {}, k = 0.6) { const L = new Loft(rows(secs), { sub: secs.length > 4 ? 1 : 2, under: 1, ...o }); this.b(c, k, L.geo()); return L; }
  // 등: 테두리(검정) + 빛나는 렌즈. pts 는 XY 모양, r = [x회전, y회전, z회전]
  lamp(pts, p, r = [0, 0, 0], c = HEAD, both = true, d = 0.045, grow = 1.22) {
    const e = p[2] < 0 ? -1 : 1, T = g => g.rotateZ(r[2] || 0).rotateX(e * (r[0] || 0)).rotateY(e * (r[1] || 0)).translate(...p), f = both ? 'b' : 'a';      // 앞쪽 등은 바깥·위를 보도록 방향을 뒤집음
    const cx = pts.reduce((a, v) => a + v[0], 0) / pts.length, cy = pts.reduce((a, v) => a + v[1], 0) / pts.length;
    this[f](INK, 0.5, T(slab(pts.map(v => [cx + (v[0] - cx) * grow, cy + (v[1] - cy) * grow]), d, 0.008))); const z = (s, dd) => slab(pts.map(v => [cx + (v[0] - cx) * s, cy + (v[1] - cy) * s]), dd, 0); this[f](c === TAIL || c[1] === 'f' && c[3] < '5' ? '#7c0f0a' : '#b9c4cc', 0.5, T(z(1, d + 0.012))); this[f](c, 2, T(z(0.66, d + 0.018))); return this;
  }
  glass(tint, ...gs) { for (const g of gs) { const m = new THREE.Mesh(g, glassMat(tint)); g.userData.cached = true; m.name = 'Glass'; this.g.push(m); } return this; }
  // 바퀴 넷 + 차축 · 서스펜션 · 브레이크
  wheels(L, o = {}) {
    const d = { rf: 0.27, rr: 0.34, wf: 0.23, wr: 0.32, xf: 0.8, xr: 0.81, zf: -0.84, zr: 0.8, ...o }; this.wd = d;
    for (const [nm, x, z, r, w] of [['Wheel_FL', d.xf, d.zf, d.rf, d.wf], ['Wheel_FR', -d.xf, d.zf, d.rf, d.wf], ['Wheel_RL', d.xr, d.zr, d.rr, d.wr], ['Wheel_RR', -d.xr, d.zr, d.rr, d.wr]]) this.w.push({ nm, x, y: r, z, r, w, L: nm[6] === 'F' && L.front ? { ...L, ...L.front } : L });
    for (const [x, z, r, w, f] of [[d.xf, d.zf, d.rf, d.wf, 1], [d.xr, d.zr, d.rr, d.wr, 0]]) {
      const h = x - w * 0.42, i = d.in || 0.27, y = r - 0.02;
      this.b(IRON, 0.9, bar([i, y - 0.06, z - 0.13], [h, y - 0.06, z], 0.016, 6), bar([i, y - 0.06, z + 0.13], [h, y - 0.06, z], 0.016, 6), bar([i, y + 0.09, z - 0.1], [h, y + 0.07, z], 0.013, 5), bar([i, y + 0.09, z + 0.1], [h, y + 0.07, z], 0.013, 5), rod(r * 0.24, r * 0.24, 0.05, h, r, z, 'x', 12), rod(0.02, 0.02, h - 0.1, h / 2 + 0.02, r, z, 'x', 6));
      this.b(o.spring || 'A', 0.5, shock([h - 0.06, y - 0.03, z + 0.03], [i + 0.02, y + (f ? 0.17 : 0.22), z + 0.02], 0.034)).b(o.cal || '#d8261c', 0.5, cbox(0.06, 0.09, 0.07, h + 0.03, r + r * 0.34, z + (f ? 0.05 : -0.06), 0.01));
    }
    return this;
  }
  // 바닥 · 뼈대 · 의자 · 계기판 · 핸들대 · 거울 · 펫 받침 · 풍선 고리
  frame(o = {}) {
    const fl = o.floor || [-1.05, 1.08, 0.42]; this.a(GUN, 0.3, cbox(fl[2] * 2, 0.05, fl[1] - fl[0], 0, 0.125, (fl[0] + fl[1]) / 2)); this.b(IRON, 0.9, bar([0.3, 0.19, -1.0], [0.3, 0.19, 1.06], 0.022, 6), bar([0.3, 0.19, 0.5], [0.24, 0.36, 1.0], 0.016, 5));
    const sc = o.seat || '#23262e', sh = o.shell || 'S', cush = new Loft(Q({ t: 0.9, b: 0.9, r: 0.35 }, [[0.0, 0.2, 0.28, 0.36], [0.06, 0.235, 0.27, 0.4], [0.34, 0.24, 0.27, 0.395], [0.44, 0.22, 0.28, 0.38]]), { sub: 1 });
    this.a(sc, 0, cush.geo()).a('#0e1014', 0, cush.ribbon([[-0.1, 0.02], [-0.1, 0.42]], 0.008, 0, 5), cush.ribbon([[0.1, 0.02], [0.1, 0.42]], 0.008, 0, 5));
    const T = g => g.rotateX(-PI / 2 + 0.2).translate(0, 0.34, 0.45), bk = (w, a, b) => new Loft(Q({ t: 0.86, b: 0.8, r: 0.35, c: 0.02 }, [[0, w * 0.86, a, b], [0.16, w, a, b], [0.36, w * 0.98, a, b], [0.47, w * 0.7, a, b], [0.52, w * 0.45, a + 0.01, b - 0.01]]), { sub: 1 });
    this.a(sc, 0, T(bk(0.215, 0, 0.07).geo())).a(sh, sh[0] === '#' ? 0.5 : 0.6, T(bk(0.25, -0.05, 0.035).geo())); this.b(sc, 0, pipe([[0.2, 0.4, 0.1], [0.225, 0.43, 0.3], [0.21, 0.56, 0.43], [0.19, 0.74, 0.475]], 0.034, 7, 6)); if (o.belt) this.b(o.belt, 0, cbox(0.04, 0.34, 0.012, 0.09, 0.6, 0.437, 0.003).rotateX(0));
    const [, wy, wz] = this.m.wheel, dz = o.dash ?? -0.47; this.a(INK, 0.3, cbox(0.5, 0.11, 0.07, 0, wy - 0.13, dz, 0.02), bar([0, wy - 0.14, dz], [0, wy, wz], 0.022, 8)); this.a(o.gauge || '#9fe8ff', 2, rod(0.032, 0.032, 0.01, 0.1, wy - 0.115, dz + 0.036, 'z', 12), rod(0.032, 0.032, 0.01, -0.1, wy - 0.115, dz + 0.036, 'z', 12)).b(STEEL, 0.9, cbox(0.07, 0.09, 0.015, 0.1, 0.27, -0.56, 0.004));
    if (o.mirror !== 0) { const [x, y, z] = o.mirror || [0.47, 0.66, -0.44]; this.b(INK, 0.3, bar([x - 0.19, y - 0.13, z - 0.03], [x, y, z], 0.01, 5)).b(o.mc || 'P', 0.5, ball(0.055, x + 0.02, y + 0.01, z, 1.2, 0.72, 0.6, 9)).b('#cfe2ee', 1, rod(0.04, 0.04, 0.008, 0, 0, 0, 'z', 10).scale(1.15, 0.7, 1).translate(x + 0.02, y + 0.01, z + 0.03)); }
    const p = this.m.pet, h = this.m.hook; if (p) this.a(STEEL, 0.9, rod(0.1, 0.11, 0.022, p[0], p[1], p[2], 'y', 14)).a(INK, 0.1, rod(0.082, 0.082, 0.012, p[0], p[1] + 0.014, p[2], 'y', 14));
    this.a(STEEL, 1, ring(0.03, 0.009, 12, 5).translate(h[0], h[1] + 0.03, h[2]), rod(0.02, 0.026, 0.024, h[0], h[1] - 0.008, h[2], 'y', 7)); return this;
  }
  engine(L, own) { this.eng = own ? { raw: own } : { L }; return this; }
  // 배기구: st 0 둥근 통 · 1 두 줄 · 2 네모 · 3 분사구 · 4 나팔
  pipes(st = 0, c = STEEL, glow = '#ff9a4a', o = {}) {
    const r = o.r || 0.062, l = o.l || 0.3; for (const [x, y, z] of this.m.tips) {
      const t = (g, cc, k) => this.a(cc, k, g.translate(x, y, z));
      if (st === 0) { t(rod(r, r, l - 0.05, 0, 0, -l / 2 - 0.02, 'z', 12), c, 0.9); t(lathe([[r * 0.82, -0.1], [r * 0.95, 0], [r * 0.8, 0.004], [r * 0.72, -0.05]], 12).rotateX(PI / 2), STEEL, 1); t(rod(r * 1.08, r * 1.08, 0.02, 0, 0, -0.1, 'z', 12), IRON, 0.9); }
      if (st === 1) for (const s of [-1, 1]) { t(rod(r * 0.62, r * 0.62, l, s * r * 0.75, 0, -l / 2, 'z', 10), c, 0.9); t(ring(r * 0.62, 0.009, 12, 5).translate(s * r * 0.75, 0, 0), STEEL, 1); }
      if (st === 2) { t(cbox(r * 2.6, r * 1.5, l, 0, 0, -l / 2 - 0.01, 0.014), c, 0.9); t(cbox(r * 2.8, r * 1.7, 0.03, 0, 0, -0.016, 0.01), STEEL, 1); }
      if (st === 3) { t(lathe([[r * 0.7, -l], [r * 0.8, -l * 0.6], [r * 0.62, -l * 0.4], [r * 1.25, 0], [r * 1.12, 0], [r * 0.5, -l * 0.38]], 16).rotateX(PI / 2), c, 1); for (const k of [0.3, 0.55]) t(ring(r * (1.25 - k), 0.008, 14, 4).translate(0, 0, -l * k * 0.7), IRON, 0.9); }
      if (st === 4) t(lathe([[r * 0.5, -l], [r * 0.62, -l * 0.5], [r * 1.2, -0.01], [r * 1.1, 0], [r * 0.5, -l * 0.4]], 14).rotateX(PI / 2), c, 0.5);
      if (st === 1) for (const s of [-1, 1]) t(rod(r * 0.5, r * 0.5, 0.006, s * r * 0.75, 0, -0.004, 'z', 9), '#15110f', 0), t(rod(r * 0.28, r * 0.28, 0.006, s * r * 0.75, 0, 0, 'z', 8), glow, 2); else if (st === 2) { t(box(r * 2.3, r * 1.2, 0.006, 0, 0, 0), '#15110f', 0); t(box(r * 1.3, r * 0.4, 0.006, 0, 0, 0.003), glow, 2); } else t( rod(r * 0.42, r * 0.42, 0.008, 0, 0, -0.02, 'z', 9), glow, 2); if (st !== 1 && st !== 2) t(rod(r * (st === 3 ? 0.95 : 0.7), r * (st === 3 ? 0.95 : 0.7), 0.006, 0, 0, -0.024, 'z', 12), '#15110f', 0); t(rod(r * (st === 1 ? 1.5 : 1.25), r * (st === 1 ? 1.5 : 1.25), 0.02, 0, 0, -0.05, 'z', 12).scale(st === 2 ? 1.6 : 1, 1, 1), INK, 0.3);
    } return this;
  }
  // 번호판 (카트 번호)
  plate(y = 0.4, z = 1.24, s = 1, c = '#eef1ea', ink = '#1b2430') { s *= 0.8; const n = this.id.slice(1); this.a(INK, 0.3, cbox(0.27 * s, 0.115 * s, 0.016, 0, y, z, 0.006)).a(c, 0.3, cbox(0.25 * s, 0.096 * s, 0.018, 0, y, z + 0.003, 0.005)); for (const [x, yy, w, h] of digits(n, 0.058 * s)) { const g = box(w, h, 0.004, x, y + yy, z + 0.0135); g.userData.keep = 2; this.a(ink, 0, g); } return this; }
  // 보닛 번호 (표면을 따라 붙음)
  num(L, x, z, h, c = '#ffffff', disc) { if (disc) this.a(disc, 0.5, L.decal(SH.circle(h * 0.92, 18), x, z, 0, 0.006)); for (const [a, b, w, hh] of digits(this.id.slice(1), h)) this.a(c, 0.5, L.decal([[-w / 2, -hh / 2], [w / 2, -hh / 2], [w / 2, hh / 2], [-w / 2, hh / 2]], x - a, z + b, 0, 0.011)); return this; }
  // 앞 범퍼 관
  bull(x, y, z, r = 0.024, c = STEEL, k = 1, back = 0.25) { return this.a(c, k, pipe([[x, y, z + back], [x * 0.94, y, z + 0.06], [x * 0.5, y, z], [0, y, z - 0.01], [-x * 0.5, y, z], [-x * 0.94, y, z + 0.06], [-x, y, z + back]], r, 18, 7)); }
  // 공기 구멍 (살이 있는 검은 창). 방향 rx, ry
  grille(w, h, p, n = 4, r = [0, 0], c = STEEL, both) { const T = g => g.rotateX(-r[0]).rotateY(-r[1]).translate(...p), f = both ? 'b' : 'a'; this[f]('#07080b', 0, T(slab(SH.rect(w, h), 0.02, 0.005))); for (let i = 0; i < n; i++) this[f](c, 0.9, T(box(w * 0.94, h * 0.1, 0.026, 0, (i - (n - 1) / 2) * h * 0.86 / n, 0))); return this; }
  diffuser(w = 0.42, n = 5, y = 0.17, z = 1.12) { this.a(GUN, 0.3, cbox(w * 2, 0.022, 0.24, 0, y, z - 0.02, 0.006)); for (let i = 0; i < n; i++) this.a(INK, 0.3, slab([[-0.11, 0], [0.11, 0], [0.11, 0.06], [-0.06, 0.03]], 0.014, 0.003).rotateY(-PI / 2).translate((i - (n - 1) / 2) * w * 1.8 / n, y - 0.06, z)); return this; }
  bolts(list, r = 0.013, ax = 'y') { for (const [x, y, z] of list) this.b(STEEL, 1, rod(r, r, 0.012, x, y, z, ax, 6)); return this; }
  done() {
    const root = new THREE.Group(), body = new THREE.Group(); body.name = 'Body'; root.add(body); root.name = this.id;
    const geos = [], put = (par, g, m) => { g.userData.cached = true; const o = new THREE.Mesh(g, m); par.add(o); return o; };
    for (const s of 'PSAF') if (this.l[s].length) { const g = packGeo(this.l[s]); geos.push(g); put(body, g, mat(s, this.col[s])); }
    for (const m of this.g) body.add(m); if (this.w.length > 2) fitBox([...geos, ...this.g.filter(m => m.isMesh).map(m => m.geometry)]);
    if (this.eng) { const E = new THREE.Group(); E.name = 'Engine'; root.add(E); const M = this.m, ls = this.eng.raw || [...engineList(this.eng.L).map(([g, c, k]) => [g.scale(M.es, M.es, M.es).translate(...M.engine), c, k]), ...headers(this.id)], g = packGeo(ls); geos.push(g); put(E, g, mat('F', '#ffffff')); }
    const wg = []; for (const w of this.w) { const G = new THREE.Group(); G.name = w.nm; root.add(G); const g = wheelGeo(w); wg.push(g); put(G, g, mat('F', '#ffffff')); G.userData.wheel = { x: w.x, y: w.y, z: w.z, r: w.r, w: w.w }; }
    shadeGeos(geos, wg);
    const S = new THREE.Group(); S.name = 'Steering_Wheel'; root.add(S); const g = packGeo(wheelList(this.sw)); g.rotateX(-0.5).translate(...this.m.wheel); put(S, g, mat('F', '#ffffff'));
    root.updateMatrixWorld(true); return root;
  }
}
// 충돌 상자(폭 2.0 · 길이 2.6m)에 맞게 차체의 앞뒤 끝만 살짝 눌러 담음
function fitBox(gs) {
  let a = 0, b = 0; for (const g of gs) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i); if (z < a) a = z; if (z > b) b = z; } }
  const A = a < -1.32 ? 0.27 / (-1.05 - a) : 1, B = b > 1.28 ? 0.13 / (b - 1.15) : 1;
  for (const g of gs) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), x = p.getX(i); if (z < -1.05) p.setZ(i, -1.05 + (z + 1.05) * A); else if (z > 1.15) p.setZ(i, 1.15 + (z - 1.15) * B); if (Math.abs(x) > 0.995) p.setX(i, Math.sign(x) * 0.995); } g.boundingBox = g.boundingSphere = null; }
}
// 바퀴 하나의 형태 (가운데 바퀴는 양쪽 모두 겉면)
export function wheelGeo(w) { const ls = wheelGeos(w.r, w.w, w.L, w.x < 0 ? -1 : 1); if (!w.x) ls.splice(2, 1, ...wheelGeos(w.r, w.w, w.L, -1).filter((_, i) => i && i !== 2)); return packGeo(ls).translate(w.x, w.y, w.z); }
// 엔진 옆구리 → 배기구로 가는 관
export function headers(id, c = CU) {
  const M = mountsOf(id), [ex, ey, ez] = M.engine, s = M.es, o = [];
  for (const [x, y, z] of M.tips) { const d = Math.sign(x), b = [x, y, z - 0.3]; for (const k of [-0.07, 0.05]) o.push([pipe([[ex + d * 0.15 * s, ey + 0.13 * s, ez + k], [d ? ex + d * Math.max(0.2, Math.abs(x) * 0.75) : 0.03 * Math.sign(k), ey + 0.1 * s, ez + k + 0.03], [x, y + (k < 0 ? 0.02 : 0), z - 0.22], [x, y, z - 0.12]], 0.02, 6, 5), c, 1]); void b; }
  return o;
}
// ---------- 자주 쓰는 차체 조각
const POD = [[-0.5, 0.1, 0.13, 0.34, 0.5], [-0.34, 0.15, 0.12, 0.42, 0.52], [0.1, 0.16, 0.12, 0.43, 0.53], [0.34, 0.13, 0.13, 0.42, 0.5], [0.44, 0.09, 0.15, 0.36, 0.47]];
const HAU = [[0.44, 0.1, 0.2, 0.46, 0.42], [0.6, 0.16, 0.18, 0.57, 0.44], [0.95, 0.17, 0.2, 0.57, 0.44], [1.14, 0.14, 0.24, 0.5, 0.43]];
const TAILP = [[1.04, 0.52, 0.28, 0.5], [1.1, 0.58, 0.26, 0.54], [1.18, 0.58, 0.26, 0.54], [1.225, 0.54, 0.29, 0.51]];
const grow = (R, w = 1, h = 0, cx = 0) => R.map(r => [r[0], r[1] * w, r[2], r[3] + h, (r[4] || 0) + cx, r[5]]);
// 펫 받침과 풍선 고리를 차체 윗면에 맞춤
function seatOn(k, pod, hau, hx = -0.46, hz = 1.0, px = 0.54, pz = 0.02) { const o = { pet: pod ? [px, pod.top(pz, px) + 0.008, pz] : k.m.pet, hook: hau ? [hx, hau.top(hz, -hx) + 0.008, hz] : k.m.hook }; setMount(k.id, o); Object.assign(k.m, o); }
// 네 바퀴 덮개
function guards(k, c, o = {}) { const d = k.wd, F = o.f || {}, R = o.r || {}; if (F !== 0 && o.f !== 0) k.b(c, 0.6, fender(d.xf, d.rf, d.zf, d.rf + 0.05, d.wf + 0.05, F.a || 25, F.b || 150, F)).b(IRON, 0.9, bar([0.42, 0.3, d.zf + 0.1], [d.xf - 0.1, d.rf * 2 + 0.045, d.zf + 0.04], 0.012, 5)); if (o.r !== 0) k.b(R.col || c, 0.6, fender(d.xr, d.rr, d.zr, d.rr + 0.05, d.wr + 0.05, R.a || 30, R.b || 148, R)); }
const spiral = (x, y0, y1, z, r, p, turns = 1.5, n = 12) => [...Array(n + 1)].map((_, i) => { const t = i / n, a = t * PI * 2 * turns + p; return [x + Math.cos(a) * r, y0 + (y1 - y0) * t, z + Math.sin(a) * r]; });

const DEF = {
  // 헬릭스 GT: 흰 줄이 들어간 청록 GT. 꼬인 이중나선 기둥이 낮은 뒷날개를 받침
  k01() {
    const k = new Bench('k01', '#0f8f8a', '#eef3f2', '#ff7a2a'); k.wheels({ tread: 0, hub: 0, c1: '#e6ebef', c2: '#ff7a2a' });
    const n = k.body('P', Q({ t: 0.66 }, [[-1.34, 0.32, 0.15, 0.24], [-1.24, 0.44, 0.13, 0.32], [-0.95, 0.46, 0.13, 0.44], [-0.6, 0.45, 0.13, 0.57], [-0.42, 0.42, 0.13, 0.61]]), { gaps: [-1.1, -0.56] }), p = k.pods('S', POD, { gaps: [-0.2, 0.3] }), h = k.pods('P', HAU, { gaps: [0.8] }); k.body('P', TAILP);
    for (const s of [-0.09, 0.09]) k.a('S', 0.5, n.ribbon([[s, -1.3], [s, -0.45]], 0.1, 0, 14));
    k.a('A', 0.5, ...[0, PI].map(t => n.ribbon([...Array(9)].map((_, i) => [Math.sin(i * 1.05 + t) * 0.05, -1.22 + i * 0.09]), 0.018, 0, 22, 0.008))); guards(k, 'P'); seatOn(k, p, h);
    k.b('P', 0.6, cbox(0.035, 0.1, 0.2, 0.6, 0.86, 1.1)).a('P', 0.6, cbox(1.2, 0.03, 0.2, 0, 0.84, 1.1, 0.012)).a('S', 0.5, cbox(1.1, 0.012, 0.04, 0, 0.862, 1.18, 0.004));
    for (const t of [0, PI]) k.b(t ? 'A' : 'S', 0.5, pipe(spiral(0.3, 0.52, 0.83, 1.12, 0.032, t), 0.013, 14, 6)); k.b(STEEL, 1, ...[0.15, 0.4, 0.65, 0.9].map(t => { const a = t * PI * 3; return box(0.06, 0.008, 0.008).rotateY(-a).translate(0.3, 0.52 + 0.31 * t, 1.12); }));
    k.lamp(SH.slit(0.2, 0.08), [0.32, 0.335, -1.2], [-0.5, 0.45, 0.12]).lamp(SH.circle(0.05), [0.44, 0.42, 1.225], [0, 0, 0], TAIL).lamp(SH.circle(0.05), [0.3, 0.42, 1.225], [0, 0, 0], TAIL);
    k.grille(0.44, 0.07, [0, 0.19, -1.33], 3).grille(0.13, 0.16, [0.53, 0.27, -0.49], 3, [0, 0.2], STEEL, 1).plate(0.42, 1.235).diffuser().a(INK, 0.3, cbox(0.98, 0.02, 0.16, 0, 0.12, -1.3, 0.006));
    return k.frame({ belt: 'A' }).engine({ kind: 1, n: 6, c1: '#dfe5ea', c2: '#0f8f8a' }).pipes(0);
  },
  // 미토 크루저: 주황 머슬카. 긴 보닛 위 크리스테(주름) 과급기, 가로로 긴 주름 후미등
  k02() {
    const k = new Bench('k02', '#d9541a', '#2a2320', '#f3b23c'); k.wheels({ tread: 1, hub: 1, c1: '#d8dce2', c2: '#f3b23c', band: '#f3efe6' }, { rr: 0.36, wr: 0.35, xr: 0.8 });
    const n = k.body('P', Q({ t: 0.84, b: 0.92, r: 0.22, y: 0.6 }, [[-1.34, 0.5, 0.17, 0.42], [-1.28, 0.53, 0.14, 0.47], [-0.9, 0.53, 0.14, 0.51], [-0.55, 0.5, 0.13, 0.57], [-0.42, 0.46, 0.13, 0.6]]), { gaps: [-1.2, -0.52] }), p = k.pods('P', grow(POD, 1.02, 0.03), { gaps: [0.2] }), h = k.pods('P', grow(HAU, 1.05, 0.03), { gaps: [0.72] }); k.body('P', Q({ t: 0.94, r: 0.2, y: 0.6 }, [[1.02, 0.56, 0.24, 0.56], [1.08, 0.6, 0.22, 0.61], [1.2, 0.6, 0.22, 0.6], [1.235, 0.57, 0.25, 0.57]]));
    k.a('S', 0.3, n.ribbon([[0, -1.24], [0, -0.45]], 0.3, 0, 12)); for (const s of [-0.19, 0.19]) k.a('A', 0.5, n.ribbon([[s, -1.24], [s, -0.45]], 0.022, 0, 12));
    // 과급기: 안쪽 막처럼 접힌 주름
    k.a(GUN, 0.9, cbox(0.26, 0.1, 0.34, 0, 0.54, -0.85)).a('A', 0.6, pipe([...Array(15)].map((_, i) => [(i % 4 < 2 ? 1 : -1) * 0.085, 0.63, -1.0 + i * 0.022]), 0.026, 44, 6)).a(STEEL, 0.9, cbox(0.24, 0.045, 0.32, 0, 0.6, -0.85)).a('P', 0.6, slab([[-0.13, 0], [0.13, 0], [0.11, 0.07], [-0.11, 0.07]], 0.06, 0.01).translate(0, 0.6, -1.03)).a('#07080b', 0, box(0.19, 0.045, 0.01, 0, 0.632, -1.063));
    k.grille(0.74, 0.14, [0, 0.31, -1.34], 5).lamp(SH.circle(0.055), [0.42, 0.32, -1.335]).lamp(SH.circle(0.055), [0.29, 0.32, -1.345]).bull(0.56, 0.2, -1.37, 0.028); guards(k, 'P', { r: { cr: 0.02, drop: 0.06 }, f: { drop: 0.05 } }); seatOn(k, p, h);
    k.a(INK, 0.5, cbox(1.1, 0.15, 0.03, 0, 0.47, 1.235)).b(TAIL, 2, pipe([...Array(13)].map((_, i) => [0.2 + i * 0.026, 0.47 + (i % 4 < 2 ? 0.04 : -0.04), 1.255]), 0.014, 36, 5)); k.plate(0.33, 1.25).b(STEEL, 1, pipe([[0.2, 0.22, 1.28], [0.5, 0.21, 1.27], [0.6, 0.23, 1.16]], 0.024, 8, 7)).a('P', 0.6, cbox(1.06, 0.03, 0.14, 0, 0.625, 1.14, 0.012));
    k.sw = { shape: 0, c1: '#5b2f1c', c2: STEEL }; return k.frame({ shell: 'S', seat: '#5b2f1c' }).engine({ kind: 1, n: 8, c1: '#dfe5ea', c2: '#f3b23c' }).pipes(1, STEEL, '#ff8a2a', { r: 0.07 });
  },
  // 클로로 러너: 틸라코이드를 쌓은 전지 기둥과 잎 모양 태양판
  k03() {
    const k = new Bench('k03', '#3f9a35', '#f0ecd6', '#a8d94a'); k.wheels({ tread: 1, hub: 3, c1: '#f0ecd6', c2: '#3f9a35' });
    const n = k.body('P', Q({ t: 0.5, r: 0.45 }, [[-1.33, 0.1, 0.17, 0.25], [-1.2, 0.28, 0.14, 0.34], [-0.9, 0.42, 0.13, 0.45], [-0.6, 0.45, 0.13, 0.55], [-0.42, 0.42, 0.13, 0.6]]), { gaps: [-0.58] }), h = k.pods('P', grow(HAU, 0.95)); k.body('S', grow(TAILP, 0.96, -0.02)); const p = k.pods('S', POD.map(r => [r[0], r[1], r[2], r[3] - 0.12, r[4]]));
    k.a('A', 0.5, n.ribbon([[0, -1.3], [0, -0.45]], 0.022, 0, 12, 0.009)); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) k.a('A', 0.5, n.ribbon([[0, -1.05 + i * 0.13], [s * (0.13 + i * 0.03), -1.16 + i * 0.13]], 0.012, 0, 4));
    // 틸라코이드 더미 (옆 전지)
    for (const z of [-0.3, 0.27]) for (let i = 0; i < 4; i++) k.b(i % 2 ? '#2f7d2c' : '#6cc24a', 0.5, lathe([[0, 0], [0.1, 0.004], [0.115, 0.02], [0.1, 0.036], [0, 0.04]], 14).translate(0.55, 0.3 + i * 0.043, z)); k.b(STEEL, 1, rod(0.014, 0.014, 0.22, 0.55, 0.39, -0.3), rod(0.014, 0.014, 0.22, 0.55, 0.39, 0.27), pipe([[0.55, 0.49, -0.3], [0.64, 0.48, -0.02], [0.55, 0.49, 0.27]], 0.012, 9, 5));
    // 잎 태양판: 뒤 펜더를 겸함
    for (const [x, z, ry, l] of [[0.5, 0.62, 0.35, 0.62], [0.28, 0.78, 0.08, 0.5]]) { const T = g => g.rotateX(PI / 2 - 0.06).rotateY(ry).translate(x, x > 0.4 ? 0.76 : 0.68, z - 0.02); k.b('P', 0.6, T(slab(SH.leaf(l, x > 0.4 ? 0.2 : 0.1), 0.022, 0.008, 2))); k.b('#16324a', 0.5, T(slab(SH.leaf(l * 0.84, x > 0.4 ? 0.155 : 0.07), 0.026, 0.004).translate(0, l * 0.07, 0))); k.b('A', 0.5, T(box(0.012, l * 0.9, 0.034, 0, l * 0.5, 0))); }
    k.b(IRON, 0.9, bar([0.45, 0.5, 0.75], [0.56, 0.75, 0.85], 0.014), bar([0.3, 0.45, 1.0], [0.34, 0.67, 1.0], 0.012)); guards(k, 'P', { r: 0, f: { f: u => 0.35 + Math.sin(u * PI) * 0.72 } }); seatOn(k, p, h, -0.46, 1.06);
    k.lamp(SH.leaf(0.2, 0.05), [0.18, 0.34, -1.18], [-0.75, 0.35, -1.05]).lamp(SH.leaf(0.26, 0.055), [0.24, 0.4, 1.225], [0, 0, -1.35], TAIL).plate(0.4, 1.235).diffuser(0.38, 4);
    k.sw = { shape: 0, c1: '#6b4a2c', c2: '#a8d94a' }; return k.frame({ shell: 'P', seat: '#6b4a2c', mc: 'A' }).engine({ kind: 5, n: 3, c1: '#a8d94a', c2: '#3f9a35', glow: '#b9ff6a' }).pipes(4, '#a8d94a', '#8fff6a');
  },
  // 파지 스파이더: 정이십면체 캡시드 덮개, 여섯 갈래 꼬리섬유가 서스펜션처럼 뻗음
  k04() {
    const k = new Bench('k04', '#5a3fa8', '#d9dde6', '#1fc4b2'); k.wheels({ tread: 2, hub: 4, c1: '#2b2f3a', c2: '#1fc4b2' }, { in: 0.22 });
    const n = k.body('P', Q({ t: 0.55, r: 0.12, y: 0.5 }, [[-1.34, 0.08, 0.19, 0.26], [-1.15, 0.2, 0.15, 0.36], [-0.85, 0.3, 0.13, 0.48], [-0.55, 0.38, 0.13, 0.58], [-0.42, 0.38, 0.13, 0.61]]), { sub: 1, gaps: [-0.7] }); const p = k.pods('S', Q({ r: 0.14, t: 0.7 }, grow(POD, 0.9, -0.04)), { sub: 1 }), h = k.pods('P', Q({ r: 0.14, t: 0.6 }, grow(HAU, 0.85, 0, -0.03)), { sub: 1 });
    k.b(INK, 0.5, slab(SH.hex(0.15, PI / 6), 0.04, 0.012).rotateY(0.3).translate(0.4, 0.45, 1.13)); k.a('P', 0.6, slab([[-0.5, 0], [0.5, 0], [0.36, 0.2], [-0.36, 0.2]], 0.07, 0.016).translate(0, 0.32, 1.15));
    // 코 위 캡시드
    const ico = new THREE.IcosahedronGeometry(0.17, 0), g = ico.index ? ico.toNonIndexed() : ico; g.computeVertexNormals(); g.setIndex([...Array(g.attributes.position.count).keys()]); g.scale(1, 0.75, 1.25).translate(0, 0.46, -0.84); k.a('A', 0.6, g); for (let i = 0; i < 3; i++) k.a(STEEL, 0.9, ring(0.1 - i * 0.02, 0.014, 12, 5).translate(0, 0.33 - i * 0.02, -1.07 - i * 0.07));
    // 꼬리 섬유 6개
    for (const [z0, z1, x1, y1] of [[-0.56, -0.84, 0.66, 0.44], [0.0, -0.1, 0.78, 0.2], [0.62, 0.74, 0.66, 0.74]]) { k.b('S', 0.9, bar([0.3, 0.4, z0], [(0.3 + x1) / 2, y1 + 0.2, (z0 + z1) / 2], 0.022, 6, 0.018), bar([(0.3 + x1) / 2, y1 + 0.2, (z0 + z1) / 2], [x1, y1, z1], 0.018, 6, 0.012)).b('A', 0.5, ball(0.034, (0.3 + x1) / 2, y1 + 0.2, (z0 + z1) / 2, 1, 1, 1, 8)); }
    k.b('S', 0.9, rod(0.035, 0.05, 0.03, 0.78, 0.17, -0.1, 'y', 6)); guards(k, 'P', { f: { a: 50, b: 130, n: 4, cr: 0.05 }, r: { a: 45, b: 140, n: 4, cr: 0.06 } }); seatOn(k, p, h, -0.4, 0.95, 0.5);
    k.lamp(SH.hex(0.05), [0.22, 0.34, -1.12], [-0.4, 0.5, 0]).lamp(SH.hex(0.062, PI / 6), [0.38, 0.43, 1.17], [0, 0, 0], '#ff2a50').lamp(SH.hex(0.04, PI / 6), [0.24, 0.43, 1.19], [0, 0, 0], '#ff2a50').plate(0.47, 1.19, 0.8).diffuser(0.36, 3);
    k.sw = { shape: 4, c1: INK, c2: '#1fc4b2' }; return k.frame({ shell: 'P', floor: [-1.0, 1.08, 0.36], gauge: '#5ff0dc' }).engine({ kind: 2, n: 3, c1: '#c9ced8', c2: '#1fc4b2' }).pipes(3, IRON, '#4fe8ff');
  },
  // 헤모 드리프터: 가운데가 오목한 적혈구 접시가 뒤 덮개인 빨간 로드스터
  k05() {
    const k = new Bench('k05', '#c0202c', '#f4ede6', '#7d0f1c'); k.wheels({ tread: 3, hub: 5, c1: '#e3e6ea', c2: '#c0202c', band: '#f4ede6' });
    const n = k.body('P', Q({ t: 0.62, r: 0.46, c: 0.12 }, [[-1.34, 0.2, 0.18, 0.3], [-1.24, 0.4, 0.14, 0.38], [-0.95, 0.5, 0.13, 0.47], [-0.6, 0.48, 0.13, 0.55], [-0.42, 0.43, 0.13, 0.59]]), { gaps: [-0.55] }), p = k.pods('P', Q({ r: 0.46, c: 0.1 }, grow(POD, 1.08, 0.02))), h = k.pods('P', Q({ r: 0.46 }, grow(HAU, 1, -0.04)));
    // 적혈구 접시 (엔진이 가운데 오목한 곳에서 보임)
    k.a('P', 0.6, lathe([[0.27, 0.02], [0.31, -0.02], [0.42, -0.04], [0.52, 0.0], [0.55, 0.06], [0.5, 0.115], [0.4, 0.12], [0.3, 0.085], [0.26, 0.04]], 30).scale(1, 1, 0.78).translate(0, 0.48, 0.82)).a('A', 0.5, ring(0.285, 0.014, 26, 5).rotateX(PI / 2).scale(1, 1, 0.78).translate(0, 0.565, 0.82));
    k.a('S', 0.5, n.ribbon([[-0.2, -1.2], [-0.17, -0.46]], 0.045, 0, 12)); k.num(n, 0.12, -0.86, 0.13, '#c0202c', '#f4ede6');
    guards(k, 'P', { f: { a: 15, b: 165, cr: 0.06 }, r: { a: 18, b: 165, cr: 0.07 } }); seatOn(k, p, h, -0.5, 1.02); k.body('P', Q({ r: 0.46, t: 0.85 }, grow(TAILP, 0.98, -0.07)));
    for (const s of [0.44]) k.b(INK, 0.5, rod(0.095, 0.095, 0.04, s, 0.4, 1.215, 'z', 18)).b(TAIL, 2, ring(0.066, 0.016, 18, 6).translate(s, 0.4, 1.235)).b('#ffd9a0', 2, rod(0.022, 0.022, 0.02, s, 0.4, 1.235, 'z', 8));
    k.lamp(SH.circle(0.075, 16), [0.34, 0.36, -1.22], [-0.45, 0.4, 0]).b(STEEL, 1, ring(0.088, 0.01, 18, 5).rotateX(-0.45).rotateY(0.4).translate(0.34, 0.36, -1.225)).grille(0.3, 0.075, [0, 0.235, -1.33], 2).plate(0.36, 1.235).bull(0.42, 0.17, -1.35, 0.02);
    k.glass('#cfe6ee', slab([[-0.33, 0], [0.33, 0], [0.27, 0.17], [-0.27, 0.17]], 0.01, 0.003).rotateX(0.55).translate(0, 0.6, -0.5)).a(STEEL, 1, pipe([[-0.34, 0.59, -0.5], [-0.27, 0.75, -0.41], [0.27, 0.75, -0.41], [0.34, 0.59, -0.5]], 0.011, 16, 5));
    k.sw = { shape: 0, c1: '#7d0f1c', c2: '#f4ede6' }; return k.frame({ shell: 'P', seat: '#e7dccb', mc: 'S' }).engine({ kind: 0, n: 4, c1: '#e7dccb', c2: '#7d0f1c' }).pipes(0, STEEL, '#ff5a3a');
  },
  // 뉴런 볼트: 말이집 마디가 이어진 총알 코, 번개 후미등, 전기차
  k06() {
    const k = new Bench('k06', '#f2c21a', '#1d2747', '#4fd8ff'); k.wheels({ tread: 2, hub: 4, c1: '#1d2747', c2: '#f2c21a', glow: '#4fd8ff' });
    const seg = z => 1 - 0.13 * Math.max(0, Math.cos((z + 1.36) * 27)) ** 8; const n = k.body('P', Q({ t: 0.62, r: 0.44, c: 0.1 }, [[-1.36, 0.06, 0.24, 0.31], [-1.26, 0.18, 0.18, 0.37], [-1.05, 0.28, 0.14, 0.44], [-0.7, 0.34, 0.13, 0.53], [-0.42, 0.37, 0.13, 0.61]]), { mod: seg, sub: 6 }); for (const z of [-0.895, -0.663, -1.127]) k.a('A', 2, n.ribbon([[-0.18, z], [0.18, z]], 0.014, 0, 8, 0.01));
    const p = k.pods('S', Q({ t: 0.6, r: 0.25 }, grow(POD, 1, -0.03)), { gaps: [0.0] }), h = k.pods('P', Q({ t: 0.5 }, [[0.44, 0.12, 0.2, 0.5, 0.38], [0.62, 0.17, 0.18, 0.64, 0.38], [0.95, 0.12, 0.22, 0.56, 0.35], [1.1, 0.05, 0.3, 0.46, 0.33]])); k.b('A', 2, p.ribbon([[-0.44, 0.26], [-0.1, 0.3], [0.0, 0.22], [0.4, 0.3]], 0.02, 1, 10, 0.008)).b('S', 0.5, h.ribbon([[0.5, 0.48], [0.8, 0.5], [1.1, 0.42]], 0.06, 1, 8));
    // 가지돌기: 앞바퀴 팔을 덮는 가지
    k.b('S', 0.5, horn([[0.25, 0.36, -0.9], [0.5, 0.5, -0.86], [0.8, 0.6, -0.84]], 0.05, 0.028, 8, 7), horn([[0.45, 0.47, -0.87], [0.62, 0.55, -1.0], [0.78, 0.5, -1.1]], 0.026, 0.01, 7, 6), horn([[0.45, 0.47, -0.87], [0.64, 0.55, -0.72], [0.78, 0.5, -0.58]], 0.026, 0.01, 7, 6)); guards(k, 'P', { f: 0, r: { a: 40, b: 130, f: u => 1 - u * 0.5 } }); seatOn(k, p, h, -0.36, 1.0);
    k.a('S', 0.5, slab([[-0.26, 0], [0.22, 0], [0.3, 0.16], [0.05, 0.2], [-0.16, 0.1]], 0.04, 0.012).rotateY(-PI / 2).translate(0, 0.72, 1.0)).a(IRON, 0.9, lathe([[0.1, -0.18], [0.13, -0.05], [0.12, 0.02], [0.085, 0.0], [0.08, -0.12]], 18).rotateX(PI / 2).translate(0, 0.42, 1.22)).a('#4fd8ff', 2, rod(0.08, 0.08, 0.01, 0, 0.42, 1.14, 'z', 14));
    k.b('S', 0.5, slab(SH.rect(0.42, 0.2), 0.06, 0.014).translate(0.4, 0.42, 1.12)); k.lamp(SH.bolt(0.085), [0.4, 0.42, 1.15], [0, 0, 1.25], TAIL).lamp(SH.slit(0.16, 0.06), [0.2, 0.34, -1.2], [-0.5, 0.75, 0.2], '#d8f6ff').plate(0.235, 1.2, 0.85).diffuser(0.44, 5);
    k.sw = { shape: 2, c1: INK, c2: '#f2c21a' }; return k.frame({ shell: 'P', gauge: '#4fd8ff' }).engine({ kind: 5, n: 3, c1: '#4fd8ff', c2: '#1d2747', glow: '#7fe8ff' });
  },
  // 매크로 탱커: 대식세포. 네모난 장갑차, 큰 범퍼, 짧은 굴뚝 두 개, 둥근 과립
  k07() {
    const k = new Bench('k07', '#3d6e9e', '#c9cfd4', '#e8a33a'); k.wheels({ tread: 1, hub: 7, c1: '#8b949e', c2: '#e8a33a' }, { rf: 0.33, rr: 0.38, wf: 0.28, wr: 0.34, xf: 0.79, xr: 0.8 });
    const n = k.body('P', Q({ t: 0.86, b: 0.9, r: 0.2, y: 0.55 }, [[-1.24, 0.44, 0.24, 0.5], [-1.16, 0.47, 0.2, 0.57], [-0.7, 0.47, 0.16, 0.62], [-0.42, 0.46, 0.14, 0.64]]), { gaps: [-0.62] }), p = k.pods('P', Q({ t: 0.9, r: 0.16 }, grow(POD, 1.05, 0.05)), { gaps: [-0.06] }), h = k.pods('P', Q({ t: 0.9, r: 0.16 }, grow(HAU, 1, 0.07)));
    k.body('P', Q({ t: 0.96, r: 0.14 }, [[1.04, 0.58, 0.26, 0.62], [1.18, 0.58, 0.26, 0.6]])); k.a('S', 0.9, cbox(1.3, 0.13, 0.1, 0, 0.3, 1.22, 0.03)); guards(k, 'S', { f: { a: 35, b: 140, n: 6, drop: 0.02, cr: 0.008 }, r: { a: 38, b: 140, n: 6, drop: 0.02, cr: 0.008 } }); seatOn(k, p, h, -0.46, 1.0);
    k.a('S', 0.9, cbox(1.16, 0.15, 0.11, 0, 0.31, -1.3, 0.035)).b('S', 0.9, cbox(0.14, 0.2, 0.1, 0.44, 0.33, -1.3, 0.03)).a('#1b1d22', 0.3, ...[-0.2, 0, 0.2].map(x => slab([[-0.045, -0.045], [0, -0.045], [0.045, 0.045], [0, 0.045]], 0.012, 0.002).translate(x, 0.31, -1.357))).a(STEEL, 0.9, rod(0.05, 0.05, 0.22, 0, 0.42, -1.26, 'x', 12)).a('#e8392f', 0.5, pipe([[0.03, 0.4, -1.3], [0.05, 0.33, -1.38], [0, 0.29, -1.38], [-0.03, 0.34, -1.38]], 0.012, 10, 5));
    k.lamp(SH.rect(0.12, 0.085), [0.34, 0.48, -1.235], [-0.1, 0, 0]).grille(0.36, 0.12, [0, 0.47, -1.24], 4); k.b('A', 0.5, ...[[0.3, -1.0, 0.07], [0.2, -0.8, 0.055], [0.34, -0.72, 0.045]].map(([x, z, r]) => ball(r, x, n.top(z, x) + 0.005, z, 1, 0.5, 1, 10)), ...[[-0.3, 0.05], [0.3, 0.04]].map(([z, r]) => ball(r, p.side(z, 0.32), 0.32, z, 0.5, 1, 1, 9)));
    for (const [x, y, z] of k.m.tips) k.a(STEEL, 0.9, rod(0.055, 0.055, 0.3, x, y - 0.13, z - 0.12, 'y', 12), rod(0.065, 0.065, 0.16, x, y - 0.12, z - 0.12, 'y', 12), rod(0.05, 0.055, 0.14, x, y, z - 0.07, 'z', 12)).a('#ff9a4a', 2, rod(0.038, 0.038, 0.006, x, y, z + 0.001, 'z', 10));
    k.lamp(SH.rect(0.16, 0.07), [0.46, 0.42, 1.19], [0, 0, 0], TAIL).lamp(SH.rect(0.06, 0.07), [0.3, 0.42, 1.19], [0, 0, 0], '#ffb03a').plate(0.44, 1.2).bolts([[0.5, 0.36, 1.275], [0.3, 0.36, 1.275], [0.5, 0.36, -1.36], [0.3, 0.36, -1.36]], 0.014, 'z');
    k.sw = { shape: 0, c1: INK, c2: '#e8a33a' }; return k.frame({ shell: 'P', floor: [-1.05, 1.1, 0.46], mirror: [0.52, 0.72, -0.5] }).engine({ kind: 0, n: 3, c1: '#9aa4ae', c2: '#e8a33a' });
  },
  // 항체 Y: 앞이 두 갈래로 갈라진 Y 자 차체 (결합 자리에 전조등)
  k08() {
    const k = new Bench('k08', '#1e3f8f', '#dfe8f2', '#35c6ea'); k.wheels({ tread: 0, hub: 2, c1: '#dfe8f2', c2: '#35c6ea' }, { in: 0.34 });
    const c = k.body('P', Q({ t: 0.6 }, [[-0.86, 0.1, 0.2, 0.34], [-0.72, 0.26, 0.15, 0.46], [-0.55, 0.38, 0.13, 0.56], [-0.42, 0.4, 0.13, 0.61]])), f = k.pods('P', Q({ t: 0.66, r: 0.34 }, [[-1.34, 0.07, 0.17, 0.28, 0.44], [-1.25, 0.12, 0.14, 0.36, 0.43], [-0.95, 0.13, 0.13, 0.44, 0.38], [-0.66, 0.14, 0.13, 0.52, 0.27], [-0.5, 0.12, 0.14, 0.54, 0.2]]), { gaps: [-1.08] });
    k.b('A', 0.6, f.ribbon([[0.44, -1.3], [0.4, -1.0], [0.3, -0.7], [0.2, -0.52]], 0.07, 0, 12)).b('S', 0.5, f.ribbon([[0.52, -1.26], [0.49, -1.0], [0.38, -0.68]], 0.02, 0, 10)); const p = k.pods('S', POD, { gaps: [0.2] }), h = k.pods('P', HAU, { gaps: [0.8] });
    // 이황화 결합 다리
    for (const z of [-0.98, -0.86]) k.a('A', 0.5, rod(0.022, 0.022, 0.64, 0, 0.3, z, 'x', 8)); k.a(STEEL, 0.9, cbox(0.5, 0.02, 0.3, 0, 0.16, -1.02, 0.006)); guards(k, 'P', { f: { a: 35, b: 150 } }); seatOn(k, p, h);
    k.lamp([[-0.05, -0.05], [0.0, -0.02], [0.05, -0.05], [0.05, 0.05], [-0.05, 0.05]], [0.445, 0.27, -1.325], [-0.15, 0.05, 0], '#dff6ff'); k.body('S', grow(TAILP, 1, -0.02));
    k.a(INK, 0.5, cbox(0.9, 0.17, 0.03, 0, 0.41, 1.225)); const y = [[-0.02, -0.07], [0.02, -0.07], [0.02, 0.0], [0.075, 0.07], [0.03, 0.07], [0, 0.03], [-0.03, 0.07], [-0.075, 0.07], [-0.02, 0.0]]; k.b(TAIL, 2, slab(y, 0.03, 0.004).scale(1.15, 1, 1).translate(0.33, 0.41, 1.235)).b(TAIL, 2, box(0.1, 0.018, 0.02, 0.17, 0.41, 1.238)); k.plate(0.3, 1.235, 0.8).diffuser();
    k.b('P', 0.6, slab([[-0.16, 0], [0.18, 0], [0.24, 0.16], [0.08, 0.14]], 0.03, 0.01).rotateY(-PI / 2).rotateZ(-0.5).translate(0.44, 0.57, 0.98));
    k.sw = { shape: 1, c1: INK, c2: '#35c6ea' }; return k.frame({ shell: 'P', belt: 'A' }).engine({ kind: 1, n: 6, c1: '#dfe8f2', c2: '#35c6ea' }).pipes(2);
  },
  // 스파이크 버기: 관 뼈대와 돌기 단백질 손잡이, 울퉁불퉁 타이어
  k09() {
    const k = new Bench('k09', '#a92a4b', '#e9dcc3', '#ef8a2e'); k.wheels({ tread: 4, hub: 7, c1: '#d5d9de', c2: '#ef8a2e' }, { rf: 0.33, rr: 0.38, wf: 0.24, wr: 0.32 });
    const n = k.body('P', Q({ t: 0.6 }, [[-1.1, 0.16, 0.28, 0.42], [-0.95, 0.28, 0.24, 0.5], [-0.65, 0.36, 0.18, 0.6], [-0.42, 0.4, 0.15, 0.63]]), { gaps: [-0.75] }), p = k.pods('P', Q({ t: 0.6 }, grow(POD, 0.72, -0.05)));
    const spike = (x, y, z, d, s = 1) => { const v = V(...d).normalize(), e = [x + v.x * 0.07 * s, y + v.y * 0.07 * s, z + v.z * 0.07 * s]; k.b('S', 0.5, bar([x, y, z], e, 0.012 * s, 5, 0.016 * s)).b('A', 0.5, ball(0.03 * s, ...e, 1, 1, 1, 7)); };
    const T = (r, ...p2) => k.b('S', 0.5, pipe(p2, r, 14, 7)); T(0.024, [0.3, 0.3, -1.2], [0.42, 0.46, -0.7], [0.5, 0.64, -0.4], [0.5, 0.5, 0.1], [0.46, 0.5, 0.5], [0.4, 0.55, 1.1]); T(0.022, [0.3, 0.22, -1.2], [0.5, 0.2, -0.5], [0.64, 0.2, -0.3], [0.64, 0.2, 0.34], [0.42, 0.26, 1.1]); k.a('S', 0.5, pipe([[-0.3, 0.4, 0.56], [-0.32, 0.86, 0.6], [-0.2, 1.0, 0.62], [0.2, 1.0, 0.62], [0.32, 0.86, 0.6], [0.3, 0.4, 0.56]], 0.026, 22, 7)).b('S', 0.5, bar([0.27, 0.94, 0.62], [0.38, 0.56, 1.08], 0.02)).a('S', 0.5, bar([-0.4, 0.55, 1.1], [0.4, 0.55, 1.1], 0.02), bar([-0.42, 0.28, 1.1], [0.42, 0.28, 1.1], 0.02));
    k.bull(0.34, 0.3, -1.3, 0.024, '#e9dcc3', 0.5, 0.12).a('S', 0.5, bar([-0.3, 0.42, -1.22], [0.3, 0.42, -1.22], 0.02), bar([0.16, 0.3, -1.29], [0.16, 0.42, -1.22], 0.014), bar([-0.16, 0.3, -1.29], [-0.16, 0.42, -1.22], 0.014)).a(STEEL, 0.9, slab([[-0.24, 0], [0.24, 0], [0.16, 0.2], [-0.16, 0.2]], 0.016, 0.004).rotateX(-0.9).translate(0, 0.16, -1.24));
    for (const [x, z] of [[0.2, -0.9], [0.14, -0.66], [0.3, -0.6]]) spike(x, n.top(z, x), z, [x, 0.6, -0.1]); for (const a of [55, 90, 125]) { const r = a * PI / 180; spike(0.81, 0.38 + Math.sin(r) * 0.44, 0.8 - Math.cos(r) * 0.44, [0.1, Math.sin(r), -Math.cos(r)], 1.1); spike(0.8, 0.33 + Math.sin(r) * 0.39, -0.84 - Math.cos(r) * 0.39, [0.1, Math.sin(r), -Math.cos(r)], 0.9); }
    guards(k, 'P', { f: { a: 45, b: 135, n: 6 }, r: { a: 42, b: 138, n: 7 } }); seatOn(k, p); k.m.hook = [-0.3, 0.57, 1.1]; setMount('k09', { hook: k.m.hook });
    k.lamp(SH.circle(0.06), [0.2, 0.47, -1.15], [-0.1, 0.1, 0]).lamp(SH.circle(0.05), [0.14, 1.045, 0.6], [0, 0, 0], HEAD).lamp(SH.circle(0.055), [0.36, 0.42, 1.12], [0, 0, 0], TAIL).plate(0.36, 1.12); k.a('S', 0.5, slab([[-0.3, 0], [0.3, 0], [0.26, 0.05], [-0.26, 0.05]], 0.12, 0.01).translate(0, 0.24, 1.1));
    k.sw = { shape: 0, c1: INK, c2: '#ef8a2e' }; return k.frame({ shell: 'P', seat: '#2e2a28', mirror: 0, belt: 'A' }).engine({ kind: 2, n: 3, c1: '#c9ced8', c2: '#a92a4b' }).pipes(0, IRON);
  },
  // 리보솜 R: 작은 소단위체 코 + 큰 소단위체 뒤, 그 사이를 지나는 mRNA 띠
  k10() {
    const k = new Bench('k10', '#c98a1e', '#33407a', '#e8e2d0'); k.wheels({ tread: 0, hub: 3, c1: '#e8e2d0', c2: '#33407a' });
    const n = k.body('S', Q({ t: 0.5, r: 0.48, c: 0.16, y: 0.5 }, [[-1.32, 0.16, 0.2, 0.34], [-1.2, 0.36, 0.14, 0.47], [-0.95, 0.47, 0.13, 0.54], [-0.72, 0.44, 0.13, 0.52], [-0.62, 0.38, 0.13, 0.5]])), c = k.body('P', Q({ t: 0.6, r: 0.4 }, [[-0.64, 0.36, 0.15, 0.5], [-0.56, 0.43, 0.13, 0.56], [-0.42, 0.42, 0.13, 0.61]])); const p = k.pods('P', Q({ r: 0.46 }, grow(POD, 1.05)));
    const h = k.pods('P', Q({ t: 0.5, r: 0.48, c: 0.15 }, [[0.4, 0.1, 0.2, 0.44, 0.42], [0.55, 0.2, 0.17, 0.62, 0.42], [0.8, 0.24, 0.17, 0.69, 0.42], [1.05, 0.2, 0.2, 0.62, 0.4], [1.2, 0.1, 0.28, 0.48, 0.36]]), { sub: 3 }); k.body('P', Q({ r: 0.46 }, grow(TAILP, 0.84, -0.06)));
    k.b('#b2771a', 0.5, ...[[0.52, 0.62, 0.07], [0.36, 0.95, 0.06], [0.56, 0.95, 0.06]].map(([x, z, r]) => ball(r, x, h.top(z, x) - r * 0.2, z, 1, 0.6, 1, 9))).b('#3f4e92', 0.5, ...[[0.24, -1.05, 0.06], [0.3, -0.8, 0.05], [0.1, -0.86, 0.045]].map(([x, z, r]) => ball(r, x, n.top(z, x) - r * 0.2, z, 1, 0.6, 1, 9)));
    // mRNA 띠: 염기 눈금이 달린 리본이 차를 세로로 지남
    k.a('A', 0.5, pipe([[0.05, 0.5, -1.27], [0, 0.57, -1.0], [0.03, 0.55, -0.74], [0, 0.59, -0.56]], 0.022, 12, 6)).b('A', 0.5, pipe([[0.66, 0.34, -0.42], [0.71, 0.31, 0], [0.64, 0.36, 0.38]], 0.018, 10, 6)); for (let i = 0; i < 6; i++) k.a(['#d8483a', '#3f9fd8', '#58b04a', '#e9c02c'][i % 4], 0.5, rod(0.011, 0.011, 0.06, 0.045, 0.57 - Math.abs(i - 3) * 0.008, -1.15 + i * 0.1, 'x', 6));
    guards(k, 'P', { f: { cr: 0.07, a: 20, b: 160 }, r: { cr: 0.08, a: 25, b: 155 } }); seatOn(k, p, h, -0.42, 1.0);
    k.lamp(SH.circle(0.07, 16), [0.3, 0.36, -1.235], [-0.25, 0.35, 0]).grille(0.24, 0.07, [0, 0.24, -1.31], 2).lamp(SH.circle(0.055), [0.4, 0.42, 1.205], [0, 0, 0], TAIL).lamp(SH.circle(0.038), [0.27, 0.39, 1.225], [0, 0, 0], '#ffb03a').plate(0.34, 1.232, 0.9).diffuser(0.3, 3);
    k.sw = { shape: 0, c1: '#33407a', c2: '#e8e2d0' }; return k.frame({ shell: 'S', seat: '#3a2f22', mc: 'S' }).engine({ kind: 2, n: 4, c1: '#d9c9a0', c2: '#33407a' }).pipes(4, '#e8e2d0', '#ffb04a');
  },
  // 골지 웨이브: 휘어진 주머니(시스터나)를 층층이 쌓은 뒤 차체, 소포 등
  k11() {
    const k = new Bench('k11', '#c2417f', '#f3d9e2', '#6a2c6e'); k.wheels({ tread: 5, hub: 2, c1: '#f3d9e2', c2: '#c2417f' });
    const n = k.body('P', Q({ t: 0.7, r: 0.4 }, [[-1.34, 0.36, 0.17, 0.25], [-1.22, 0.47, 0.14, 0.32], [-0.9, 0.48, 0.13, 0.42], [-0.6, 0.45, 0.13, 0.54], [-0.42, 0.42, 0.13, 0.6]])); k.a('S', 0.5, ...[0, 1, 2].map(i => n.ribbon([[-0.36 + i * 0.03, -0.72 - i * 0.16], [0, -0.84 - i * 0.17], [0.36 - i * 0.03, -0.72 - i * 0.16]], t => 0.05 * Math.sin(t * PI) + 0.008, 0, 14)));
    const p = k.pods('P', POD), h = k.pods('A', grow(HAU, 0.92, -0.06));
    // 쌓인 주머니: 뒤로 갈수록 좁은 휜 판
    for (let i = 0; i < 4; i++) { const w = 0.62 - i * 0.05, y = 0.34 + i * 0.085; k.b(i % 2 ? 'S' : 'P', 0.6, new Loft(Q({ t: 0.9, b: 0.9, r: 0.45, c: 0.02 }, [[0.5 + i * 0.03, 0.05, y + 0.02, y + 0.045, 0.3], [0.62, 0.13, y, y + 0.055, w - 0.16], [0.9, 0.15, y, y + 0.055, w - 0.16], [1.1, 0.12, y + 0.012, y + 0.06, w - 0.22], [1.2 - i * 0.02, 0.06, y + 0.03, y + 0.06, w - 0.3]]), { sub: 1 }).geo()); k.a(i % 2 ? 'S' : 'P', 0.6, pipe([[-w + 0.24, y + 0.03, 1.13 - i * 0.02], [-0.16, y + 0.035, 1.21 - i * 0.02], [0.16, y + 0.035, 1.21 - i * 0.02], [w - 0.24, y + 0.03, 1.13 - i * 0.02]], 0.028, 12, 6)); }
    k.b('S', 0.5, ball(0.06, 0.62, 0.7, 0.62), ball(0.042, 0.55, 0.76, 0.76), ball(0.034, 0.68, 0.76, 0.74)); guards(k, 'P', { r: { a: 20, b: 120, cr: 0.05 } }); seatOn(k, p, null); setMount('k11', { hook: k.m.hook = [-0.42, 0.67, 0.95] });
    k.lamp(SH.slit(0.22, 0.055), [0.32, 0.3, -1.235], [-0.55, 0.35, 0.08]); for (const [x, y, r] of [[0.44, 0.45, 0.05], [0.34, 0.5, 0.034], [0.37, 0.4, 0.028]]) k.b(INK, 0.5, rod(r * 1.25, r * 1.25, 0.06, x, y, 1.19, 'z', 12)).b(TAIL, 2, ball(r, x, y, 1.21, 1, 1, 0.45, 10)); k.plate(0.3, 1.235, 0.85).diffuser(0.4, 5).grille(0.5, 0.05, [0, 0.19, -1.345], 2);
    k.sw = { shape: 0, c1: '#6a2c6e', c2: '#f3d9e2' }; return k.frame({ shell: 'A', seat: '#3d2440' }).engine({ kind: 3, n: 2, c1: '#f3d9e2', c2: '#6a2c6e' }).pipes(0, STEEL, '#ff8ac0');
  },
  // 아메바 버기: 말랑한 연두 몸이 헛발로 바퀴를 감쌈, 코 속에 비치는 핵
  k12() {
    const k = new Bench('k12', '#8bbf2e', '#dff0c0', '#7a4bb0'); k.wheels({ tread: 5, hub: 5, c1: '#dff0c0', c2: '#7a4bb0' }, { rf: 0.3, rr: 0.35, wr: 0.33 }); const B = { t: 0.5, r: 0.48, c: 0.16, y: 0.5 };
    const n = k.body('P', Q(B, [[-1.3, 0.14, 0.2, 0.32], [-1.16, 0.34, 0.14, 0.42], [-0.9, 0.4, 0.13, 0.45], [-0.6, 0.47, 0.13, 0.55], [-0.42, 0.42, 0.13, 0.61]]), { sub: 3 }), p = k.pods('P', Q(B, grow(POD, 1.15, 0.04)), { sub: 3 }), h = k.pods('P', Q(B, grow(HAU, 1.25, 0.08)), { sub: 3 }); k.body('P', Q(B, grow(TAILP, 0.95)));
    k.glass('#d8f59a', ball(0.2, 0, 0.46, -0.9, 1.25, 0.72, 1.1, 18)).a('A', 0.5, ball(0.1, 0.05, 0.48, -0.88, 1, 0.85, 1, 12)).a('#c8a0f0', 0.5, ball(0.045, 0.08, 0.54, -0.92, 1, 1, 1, 8)).a('S', 0.5, ring(0.235, 0.022, 24, 6).rotateX(PI / 2).scale(1.05, 1, 0.95).translate(0, 0.455, -0.9));
    // 헛발 펜더
    for (const [x, z, r, s] of [[0.8, -0.84, 0.3, 1], [0.81, 0.8, 0.35, 1]]) { k.b('P', 0.6, fender(x, r, z, r + 0.05, 0.34, 15, 160, { cr: 0.09, n: 12, f: u => 0.8 + 0.25 * Math.sin(u * 9 + s), k: u => 1 + 0.03 * Math.sin(u * 14) })); k.b('P', 0.6, horn([[0.4, 0.4, z + 0.2], [0.62, r * 2 + 0.02, z + 0.16], [x + 0.02, r * 2 + 0.09, z + 0.03]], 0.12, 0.07, 8, 8)); }
    k.b('S', 0.5, ...[[0.24, -0.6, 0.04], [0.34, -0.72, 0.028]].map(([x, z, r]) => ball(r, x, n.top(z, x), z, 1, 0.4, 1, 8)), ...[[0.5, 0.66, 0.05], [0.42, 0.92, 0.036], [0.56, 0.88, 0.028]].map(([x, z, r]) => ball(r, x, h.top(z, x), z, 1, 0.4, 1, 8))); seatOn(k, p, h, -0.44, 1.02, 0.55);
    k.lamp(SH.circle(0.07, 12, 1.25), [0.24, 0.32, -1.19], [-0.2, 0.45, 0.2]).lamp(SH.circle(0.065, 12, 1.5), [0.4, 0.42, 1.225], [0, 0, -0.25], TAIL).plate(0.4, 1.24, 0.85).grille(0.2, 0.05, [0, 0.235, -1.285], 2);
    k.sw = { shape: 0, c1: '#7a4bb0', c2: '#dff0c0' }; return k.frame({ shell: 'P', seat: '#4a2f6e', mc: 'P' }).engine({ kind: 4, n: 1, c1: '#dff0c0', c2: '#7a4bb0', glow: '#c79bff' }).pipes(4, '#dff0c0', '#c8ff6a');
  },
  // 섬모 글라이더: 타원 몸통 가장자리를 따라 난 섬모 줄
  k13() {
    const k = new Bench('k13', '#2f9fc4', '#f2f0e4', '#f08a6a'); k.wheels({ tread: 3, hub: 2, c1: '#f2f0e4', c2: '#f08a6a' });
    const n = k.body('P', Q({ t: 0.5, r: 0.46, c: 0.14 }, [[-1.34, 0.12, 0.19, 0.27], [-1.24, 0.34, 0.15, 0.34], [-1.0, 0.5, 0.13, 0.42], [-0.66, 0.5, 0.13, 0.52], [-0.42, 0.43, 0.13, 0.6]])), p = k.pods('P', Q({ r: 0.46, c: 0.1 }, grow(POD, 1.1))), h = k.pods('P', Q({ r: 0.46, t: 0.6 }, [[0.42, 0.12, 0.2, 0.46, 0.44], [0.6, 0.18, 0.18, 0.56, 0.44], [0.95, 0.18, 0.2, 0.52, 0.42], [1.2, 0.08, 0.3, 0.42, 0.34]]));
    k.a('S', 0.5, n.ribbon([[0, -1.3], [0, -0.45]], t => 0.05 + t * 0.14, 0, 12)).a('A', 0.5, n.ribbon([[0, -1.3], [0, -0.45]], 0.02, 0, 12, 0.008));
    const cil = (x, y, z, d, l = 0.13) => k.b('S', 0.5, horn([[x, y, z], [x + d[0] * l * 0.5, y + d[1] * l * 0.5 + 0.02, z + d[2] * l * 0.5], [x + d[0] * l, y + d[1] * l, z + d[2] * l + 0.03]], 0.014, 0.005, 3, 5));
    for (let i = 0; i < 9; i++) cil(0.69, 0.3, -0.34 + i * 0.085, [0.9, 0.1, 0.3], 0.15); for (let i = 0; i < 7; i++) { const a = (35 + i * 19) * PI / 180; cil(0.97, 0.34 + Math.sin(a) * 0.38, 0.8 - Math.cos(a) * 0.38, [0.25, Math.sin(a) * 0.7, 0.6], 0.13); } for (let i = 0; i < 6; i++) cil(0.05 + i * 0.085, 0.5 - i * i * 0.003, 1.19 - i * 0.012, [0.1, 0.45, 0.8], 0.14);
    guards(k, 'P', { f: { a: 25, b: 150, cr: 0.05 }, r: { a: 25, b: 158, cr: 0.05 } }); seatOn(k, p, h, -0.42, 0.98, 0.55); k.body('P', Q({ r: 0.46 }, grow(TAILP, 0.9, -0.04))); k.a('A', 0.5, pipe([[-0.56, 0.47, 1.1], [-0.3, 0.5, 1.19], [0.3, 0.5, 1.19], [0.56, 0.47, 1.1]], 0.018, 14, 6));
    k.lamp(SH.slit(0.2, 0.07), [0.34, 0.33, -1.2], [-0.6, 0.6, 0.1]).a(INK, 0.5, slab(SH.rect(0.9, 0.09), 0.03, 0.008).translate(0, 0.4, 1.22)).b(TAIL, 2, ...[0, 1, 2, 3, 4].map(i => box(0.03, 0.055, 0.02, 0.2 + i * 0.052, 0.4, 1.235))).plate(0.3, 1.235, 0.8);
    k.sw = { shape: 2, c1: INK, c2: '#f2f0e4' }; return k.frame({ shell: 'P', seat: '#2b3b45' }).engine({ kind: 3, n: 1, c1: '#f2f0e4', c2: '#2f9fc4', glow: '#7fe8ff' }).pipes(3, STEEL, '#7fe8ff');
  },
  // 인지질 레이서: 머리(구슬)와 꼬리(살)로 된 이중막 두 판을 겹친 포뮬러
  k14() {
    const k = new Bench('k14', '#eceff2', '#2a62c8', '#f0b429'); k.wheels({ tread: 3, hub: 0, c1: '#f0b429', c2: '#2a62c8' }, { in: 0.2, wr: 0.36, xr: 0.79 });
    const n = k.body('P', Q({ t: 0.6, r: 0.36 }, [[-1.34, 0.09, 0.2, 0.28], [-1.1, 0.16, 0.16, 0.36], [-0.8, 0.24, 0.13, 0.48], [-0.55, 0.34, 0.13, 0.58], [-0.42, 0.38, 0.13, 0.62]]), { gaps: [-0.95] }); k.a('S', 0.5, n.ribbon([[0, -1.3], [0, -0.45]], t => 0.03 + t * 0.14, 0, 12));
    // 앞날개 + 옆 이중막
    k.a('S', 0.6, cbox(1.34, 0.025, 0.18, 0, 0.15, -1.27, 0.01)).b('P', 0.6, cbox(0.025, 0.13, 0.24, 0.67, 0.19, -1.25, 0.01)).a('A', 0.5, cbox(1.3, 0.018, 0.07, 0, 0.2, -1.2, 0.007).rotateX(0)).a(IRON, 0.9, bar([0, 0.16, -1.25], [0, 0.24, -1.2], 0.02));
    const lay = (y, up2) => { k.b('S', 0.5, slab([[0.34, -0.48], [0.62, -0.4], [0.68, 0.3], [0.58, 0.44], [0.34, 0.44]], 0.02, 0.006).rotateX(PI / 2).translate(0, y, 0)); for (let i = 0; i < 9; i++) k.b('P', 0.6, ball(0.046, 0.655 + Math.sin(i / 8 * PI) * 0.03, y + up2 * 0.014, -0.4 + i * 0.096, 1, 1, 1, 7)); }; lay(0.42, 1); lay(0.16, -1); for (let i = 0; i < 9; i++) k.b('A', 0.5, rod(0.009, 0.009, 0.24, 0.63, 0.29, -0.4 + i * 0.096, 'y', 4), rod(0.009, 0.009, 0.24, 0.66, 0.29, -0.38 + i * 0.096, 'y', 4)); k.b('#1b2a4a', 0.3, cbox(0.24, 0.2, 0.78, 0.48, 0.29, 0.0));
    const h = k.pods('P', Q({ t: 0.5 }, [[0.44, 0.1, 0.2, 0.5, 0.38], [0.6, 0.13, 0.18, 0.62, 0.34], [0.9, 0.1, 0.2, 0.56, 0.28], [1.16, 0.05, 0.28, 0.44, 0.22]])); setMount('k14', { pet: k.m.pet = [0.52, 0.438, 0.0], hook: k.m.hook = [-0.56, 0.63, 1.16] });
    // 낮은 뒷날개도 이중막
    for (const [y, c] of [[0.6, 'P'], [0.49, 'S']]) k.a(c, 0.6, cbox(1.18, 0.024, 0.17, 0, y, 1.14, 0.01)); k.b('P', 0.6, cbox(0.026, 0.25, 0.24, 0.6, 0.52, 1.13, 0.01)); for (let i = 0; i < 9; i++) k.a('A', 0.5, rod(0.009, 0.009, 0.1, -0.48 + i * 0.12, 0.545, 1.19, 'y', 4)); k.b('P', 0.6, ...[0, 1, 2, 3, 4].map(i => ball(0.03, 0.06 + i * 0.12, 0.6, 1.225, 1, 1, 1, 7)));
    k.lamp(SH.rect(0.09, 0.045), [0.13, 0.33, -1.13], [-0.35, 0.5, 0]).lamp(SH.rect(0.11, 0.05), [0.5, 0.35, 1.19], [0, 0, 0], TAIL).a(INK, 0.3, cbox(1.12, 0.06, 0.05, 0, 0.35, 1.15, 0.012)).lamp(SH.rect(0.06, 0.1), [0, 0.27, 1.2], [0, 0, 0], TAIL, false).plate(0.35, 1.19, 0.75).diffuser(0.44, 7);
    k.sw = { shape: 2, c1: INK, c2: '#f0b429' }; return k.frame({ shell: 'S', belt: 'A', mirror: [0.44, 0.68, -0.42] }).engine({ kind: 0, n: 4, c1: '#dfe5ea', c2: '#2a62c8' }).pipes(3, STEEL);
  },
  k15: () => bike('k15', '#5f9e2a', '#f0eede', '#e8582a'),
  k16: () => bike('k16', '#8a2f86', '#e6dff0', '#35b8c8'),
  // 혈소판 드리프트: 별 모양으로 펼쳐진 아주 납작한 판
  k17() {
    const k = new Bench('k17', '#d8b066', '#5a2a22', '#e2553c'); k.wheels({ tread: 3, hub: 1, c1: '#f0e4cc', c2: '#e2553c' });
    const n = k.body('P', Q({ t: 0.72, r: 0.16, y: 0.3, c: 0.02 }, [[-1.34, 0.5, 0.14, 0.19], [-1.0, 0.44, 0.13, 0.33], [-0.7, 0.44, 0.13, 0.45], [-0.42, 0.42, 0.13, 0.58]]), { gaps: [-0.9], sub: 2 }), p = k.pods('P', Q({ t: 0.5, r: 0.14, y: 0.25 }, grow(POD, 1.2, -0.05, 0.02)), { sub: 1 }), h = k.pods('P', Q({ t: 0.55, r: 0.14, y: 0.35 }, grow(HAU, 1, -0.07)), { sub: 1 });
    // 뾰족한 가장자리 (위에서 보면 별)
    for (const [x, z, a, l] of [[0.5, -1.16, 0.65, 0.2], [0.66, -0.3, 1.25, 0.2], [0.66, 0.24, 1.75, 0.2]]) k.b('P', 0.6, slab([[-0.11, 0], [0.11, 0], [0, l]], 0.05, 0.016).rotateX(-PI / 2).rotateY(-a).translate(x, 0.2, z)); k.a('S', 0.5, n.ribbon([[-0.3, -1.25], [0, -0.95], [0.3, -1.25]], 0.05, 0, 12), n.ribbon([[-0.3, -1.05], [0, -0.75], [0.3, -1.05]], 0.05, 0, 12)); k.b('A', 0.5, n.ribbon([[0.3, -1.25], [0.34, -0.5]], 0.02, 0, 8));
    // 피브린 그물이 덮인 낮은 뒤판
    k.a('P', 0.6, slab([[-0.56, 0], [0.56, 0], [0.64, 0.1], [0.3, 0.16], [-0.3, 0.16], [-0.64, 0.1]], 0.05, 0.014).rotateX(-0.25).translate(0, 0.36, 1.17)); for (let i = 0; i < 5; i++) k.b('S', 0.3, pipe([[0.2, 0.56 - i * 0.004, 0.6 + i * 0.11], [0.36, 0.545, 0.66 + i * 0.09], [0.58, 0.47, 0.6 + i * 0.11]], 0.009, 7, 4)); k.b('S', 0.3, pipe([[0.26, 0.555, 0.55], [0.32, 0.55, 0.8], [0.26, 0.535, 1.05]], 0.009, 7, 4), pipe([[0.46, 0.53, 0.55], [0.5, 0.52, 0.8], [0.46, 0.505, 1.05]], 0.009, 7, 4));
    guards(k, 'P', { f: { a: 40, b: 140, n: 4, cr: 0.0 }, r: { a: 40, b: 142, n: 4, cr: 0.0 } }); seatOn(k, p, h, -0.46, 0.98);
    k.lamp(SH.slit(0.26, 0.045), [0.32, 0.22, -1.26], [-0.6, 0.15, 0.06]); k.a(INK, 0.5, slab(SH.rect(1.12, 0.07), 0.03, 0.008).translate(0, 0.33, 1.225)).b(TAIL, 2, slab([[0, -0.02], [0.32, -0.02], [0.36, 0.02], [0.04, 0.02]], 0.02, 0.004).translate(0.17, 0.33, 1.238)).plate(0.25, 1.22, 0.85).diffuser(0.34, 4);
    k.sw = { shape: 1, c1: INK, c2: '#e2553c' }; return k.frame({ shell: 'S', seat: '#3a2420', mirror: [0.5, 0.62, -0.46] }).engine({ kind: 3, n: 1, c1: '#f0e4cc', c2: '#e2553c' }).pipes(2);
  },
  // 소포체 드래그스터: 길고 가는 코, 거대한 뒷바퀴, 접힌 막 옆판과 리보솜 점
  k18() {
    const k = new Bench('k18', '#1f5c4d', '#e2c08a', '#d96a2b'); k.wheels({ tread: 0, hub: 5, c1: '#e2c08a', c2: '#d96a2b', band: '#f3efe6', front: { tread: 3, hub: 2 } }, { rf: 0.25, wf: 0.13, xf: 0.62, zf: -1.06, rr: 0.44, wr: 0.4, xr: 0.78, zr: 0.74, in: 0.16 });
    const n = k.body('P', Q({ t: 0.6, r: 0.4 }, [[-1.38, 0.08, 0.2, 0.28], [-1.2, 0.15, 0.16, 0.36], [-0.8, 0.22, 0.13, 0.46], [-0.55, 0.32, 0.13, 0.56], [-0.42, 0.37, 0.13, 0.61]]), { gaps: [-1.0, -0.66] }); k.a('S', 0.5, n.ribbon([[0, -1.34], [0, -0.45]], t => 0.04 + t * 0.1, 0, 12)).num(n, 0, -0.74, 0.1, '#1f5c4d');
    const p = k.pods('P', grow(POD, 0.86, -0.06, -0.03)); for (let i = 0; i < 4; i++) { k.b(i % 2 ? 'S' : 'P', 0.5, pipe([...Array(8)].map((_, j) => [0.64 - i * 0.02 + (j % 2 ? 0.035 : -0.02), 0.19 + i * 0.055, -0.44 + j * 0.105]), 0.026, 24, 5)); if (i % 2) k.b('A', 0.5, ...[...Array(6)].map((_, j) => ball(0.018, 0.675 - i * 0.02, 0.215 + i * 0.055, -0.38 + j * 0.13, 1, 1, 1, 6))); }
    const h = k.pods('P', Q({ t: 0.6 }, [[0.42, 0.08, 0.2, 0.48, 0.36], [0.6, 0.12, 0.18, 0.56, 0.36], [0.95, 0.12, 0.2, 0.54, 0.36], [1.14, 0.1, 0.25, 0.48, 0.34]])); k.body('P', grow(TAILP, 0.76, -0.04)); seatOn(k, p, h, -0.36, 1.06, 0.5); k.a('#e9e4d8', 0, ball(0.13, 0, 0.53, 1.1, 1.3, 0.55, 0.7, 12)).a('#c8342c', 0, pipe([[-0.14, 0.55, 1.14], [0, 0.6, 1.17], [0.14, 0.55, 1.14]], 0.011, 8, 5));
    // 윌리바
    k.b(IRON, 0.9, bar([0.18, 0.22, 1.05], [0.14, 0.1, 1.3], 0.014)).a(IRON, 0.9, bar([-0.14, 0.1, 1.3], [0.14, 0.1, 1.3], 0.01)).b(INK, 0.1, rod(0.05, 0.05, 0.03, 0.14, 0.06, 1.3, 'x', 12)); k.b(IRON, 0.9, bar([0.1, 0.3, -1.06], [0.6, 0.27, -1.06], 0.018));
    k.lamp(SH.circle(0.05), [0.17, 0.34, -1.16], [-0.1, 0.1, 0]).lamp(SH.rect(0.1, 0.1), [0.31, 0.38, 1.215], [0, 0, 0], TAIL).plate(0.38, 1.235, 0.85);
    setMount('k18', { es: 1.2, engine: [0, 0.34, 0.78] }); k.m.es = 1.2; k.m.engine = [0, 0.34, 0.78];
    k.sw = { shape: 2, c1: INK, c2: '#e2c08a' }; return k.frame({ shell: 'P', floor: [-1.0, 1.05, 0.34], mirror: [0.42, 0.68, -0.44], belt: 'A' }).engine({ kind: 1, n: 8, c1: '#e6eaee', c2: '#d96a2b' }).pipes(1, CU);
  },
  // 킬러 T: 검붉은 각진 공격형. T 자 후미등, 퍼포린 포신 두 개
  k19() {
    const k = new Bench('k19', '#8f1620', '#23262d', '#c9ced6'); k.wheels({ tread: 2, hub: 1, c1: '#3a3f49', c2: '#8f1620', band: '#8f1620' }, { rr: 0.36, wr: 0.34 }); const E = { t: 0.55, r: 0.08, y: 0.35, c: 0.0 };
    const n = k.body('P', Q(E, [[-1.34, 0.2, 0.17, 0.24], [-1.1, 0.42, 0.14, 0.38], [-0.7, 0.46, 0.13, 0.53], [-0.42, 0.43, 0.13, 0.62]]), { sub: 1, gaps: [-0.86] }), p = k.pods('S', Q(E, grow(POD, 1.05, 0.02)), { sub: 1 }), h = k.pods('P', Q(E, grow(HAU, 1.1, 0.06)), { sub: 1 });
    k.a('S', 0.3, n.decal([[-0.1, -0.3], [0.1, -0.3], [0.2, 0.25], [-0.2, 0.25]], 0, -0.8)).b('A', 0.5, n.ribbon([[0.1, -1.26], [0.3, -0.5]], 0.02, 0, 8)); k.b('S', 0.5, slab([[0, 0], [0.34, 0.06], [0.3, 0.13], [0, 0.1]], 0.05, 0.012).rotateX(-0.3).translate(0.2, 0.15, -1.3));
    // 퍼포린 포신: 고리 모양 구멍
    k.b('S', 0.9, rod(0.05, 0.05, 0.5, 0.36, 0.52, -0.62, 'z', 10)).b('A', 1, ring(0.05, 0.014, 12, 5).translate(0.36, 0.52, -0.87), ring(0.052, 0.01, 12, 4).translate(0.36, 0.52, -0.72)).b('#ff3a2a', 2, rod(0.03, 0.03, 0.01, 0.36, 0.52, -0.866, 'z', 8));
    k.a('P', 0.6, slab([[-0.62, 0.02], [0.62, 0.02], [0.52, 0.3], [-0.52, 0.3]], 0.07, 0.016).translate(0, 0.26, 1.15)); k.a(INK, 0.5, slab([[-0.5, 0.06], [0.5, 0.06], [0.5, -0.02], [0.09, -0.02], [0.05, -0.2], [-0.05, -0.2], [-0.09, -0.02], [-0.5, -0.02]], 0.03, 0.008).translate(0, 0.475, 1.195)).a(TAIL, 2, slab([[-0.46, 0.035], [0.46, 0.035], [0.46, 0.005], [0.03, 0.005], [0.022, -0.16], [-0.022, -0.16], [-0.03, 0.005], [-0.46, 0.005]], 0.03, 0.004).translate(0, 0.475, 1.203));
    k.b('P', 0.6, slab([[-0.24, 0], [0.2, 0], [0.3, 0.19], [0.14, 0.17]], 0.035, 0.01).rotateY(-PI / 2).rotateZ(-0.35).translate(0.52, 0.6, 0.94)); guards(k, 'P', { f: { a: 38, b: 142, n: 3, cr: 0.0, drop: 0.05 }, r: { a: 35, b: 145, n: 4, cr: 0.0, drop: 0.05 } }); seatOn(k, p, h, -0.38, 1.05);
    k.lamp(SH.slit(0.26, 0.05), [0.3, 0.33, -1.15], [-0.5, 0.55, 0.2], '#ffd8c8').plate(0.24, 1.2, 0.8).diffuser(0.5, 7); k.grille(0.16, 0.13, [0.54, 0.28, -0.49], 3, [0, 0.25], '#8f1620', 1);
    k.sw = { shape: 1, c1: INK, c2: '#8f1620' }; return k.frame({ shell: 'S', belt: '#8f1620', gauge: '#ff5a4a', mc: 'S' }).engine({ kind: 1, n: 8, c1: '#9aa0aa', c2: '#8f1620' }).pipes(2, GUN, '#ff5a2a');
  },
  // 스템 제네시스: 진주빛 세포 덩어리(상실배)와 세 배엽 색 띠
  k20() {
    const k = new Bench('k20', '#e9e6f0', '#7d8fd6', '#f0a35a'); k.wheels({ tread: 0, hub: 3, c1: '#f4f2f8', c2: '#7d8fd6' }); const B = { t: 0.52, r: 0.48, c: 0.14 };
    const n = k.body('P', Q(B, [[-1.33, 0.14, 0.19, 0.29], [-1.2, 0.34, 0.14, 0.38], [-0.95, 0.45, 0.13, 0.46], [-0.6, 0.46, 0.13, 0.56], [-0.42, 0.42, 0.13, 0.61]])); [['#e0607a', -0.1], ['#f0a35a', 0], ['#58b8a0', 0.1]].forEach(([c, x]) => k.a(c, 0.6, n.ribbon([[x * 0.5, -1.27], [x * 1.2, -0.9], [x * 1.6, -0.45]], 0.07, 0, 14)));
    const p = k.pods('P', Q(B, grow(POD, 1.1))); p; const h = k.pods('S', Q(B, grow(HAU, 0.95, -0.06))); [['#e0607a', 0.25], ['#f0a35a', 0.3], ['#58b8a0', 0.35]].forEach(([c, y]) => k.b(c, 0.6, p.ribbon([[-0.42, y - 0.02], [0, y], [0.38, y - 0.01]], 0.035, 1, 10)));
    // 상실배 세포 덩어리 (엔진 양옆 뒤 차체)
    for (const [x, y, z, r, c] of [[0.42, 0.5, 0.64, 0.15, 'P'], [0.52, 0.46, 0.88, 0.15, 'P'], [0.34, 0.5, 0.9, 0.14, 'S'], [0.42, 0.46, 1.08, 0.14, 'P'], [0.22, 0.44, 1.1, 0.13, 'P'], [0.28, 0.56, 0.7, 0.1, 'S']]) k.b(c, 0.6, ball(r, x, y, z, 1, 0.9, 1, 11)); k.a('S', 0.6, ball(0.13, 0, 0.43, 1.13, 1, 0.85, 0.8, 12)); k.body('P', Q(B, grow(TAILP, 0.98, -0.16)));
    k.glass('#e6e0ff', ball(0.24, 0, 0.5, -0.6, 1.3, 0.5, 0.9, 16)); guards(k, 'P', { f: { cr: 0.07, a: 22, b: 158 }, r: { cr: 0.07, a: 22, b: 158 } }); seatOn(k, p, null, 0, 0, 0.55); setMount('k20', { hook: k.m.hook = [-0.42, 0.59, 1.08] });
    k.lamp(SH.circle(0.065, 14), [0.3, 0.33, -1.2], [-0.4, 0.45, 0], '#f2ecff').lamp(SH.circle(0.045), [0.45, 0.33, 1.235], [0, 0, 0], TAIL).lamp(SH.circle(0.045), [0.33, 0.35, 1.235], [0, 0, 0], TAIL).lamp(SH.circle(0.045), [0.21, 0.33, 1.235], [0, 0, 0], '#ffb03a').plate(0.25, 1.235, 0.85);
    k.sw = { shape: 0, c1: '#5b6bb0', c2: '#f4f2f8' }; return k.frame({ shell: 'P', seat: '#4a4f6e', gauge: '#d8c8ff' }).engine({ kind: 4, n: 3, c1: '#f4f2f8', c2: '#7d8fd6', glow: '#ffe0a0' }).pipes(4, '#7d8fd6', '#d8b8ff');
  },
  // 크리스퍼 커터: 보닛 유리창 속 이중나선, 접은 가위 날이 뒤 덮개
  k21() {
    const k = new Bench('k21', '#0b7f98', '#e9edf0', '#e8701a'); k.wheels({ tread: 2, hub: 0, c1: '#f0f3f5', c2: '#ff7f1f' }, { rr: 0.35 });
    const n = k.body('P', Q({ t: 0.62, r: 0.2 }, [[-1.34, 0.18, 0.18, 0.25], [-1.18, 0.34, 0.14, 0.34], [-0.9, 0.42, 0.13, 0.43], [-0.6, 0.45, 0.13, 0.54], [-0.42, 0.42, 0.13, 0.61]]), { gaps: [-1.1] }), p = k.pods('S', Q({ r: 0.2 }, POD), { gaps: [-0.1] }), h = k.pods('P', Q({ r: 0.2 }, HAU)); k.body('S', grow(TAILP, 1, -0.02));
    k.b('#dfe6ec', 1, slab([[0, 0], [0.62, 0.1], [0.66, 0.16], [0.1, 0.17]], 0.016, 0.006).rotateX(PI / 2).translate(0.08, 0.15, -1.36)); k.a('#0b1820', 0.5, n.decal([[-0.15, -0.28], [0.15, -0.28], [0.18, 0.26], [-0.18, 0.26]], 0, -0.82)); for (const t of [0, PI]) k.a(t ? 'A' : '#7df0ff', t ? 0.5 : 2, pipe([...Array(12)].map((_, i) => { const z = -1.06 + i * 0.044, a = i * 0.95 + t; return [Math.cos(a) * 0.075, n.top(z, 0) + 0.035 + Math.sin(a) * 0.022, z]; }), 0.012, 30, 5)); k.glass('#bfeaf6', slab([[-0.14, 0], [0.14, 0], [0.17, 0.5], [-0.17, 0.5]], 0.012, 0.004).rotateX(PI / 2 - 0.3).translate(0, 0.45, -1.09));
    // 가위: 뒤로 접혀 X 자로 겹친 날 + 손잡이 고리 = 펜더 받침
    for (const s of [-1, 1]) { const T = g => g.rotateX(-PI / 2).rotateY(s * 0.34).translate(0, 0.72 + (s > 0 ? 0.014 : 0), 0.86); k.a('#aeb7bf', 1, T(slab([[-0.022, -0.3], [0.022, -0.3], [0.036, 0], [0.032, 0.2], [0.0, 0.44], [-0.02, 0.2], [-0.03, 0]], 0.014, 0.005))); k.a('#8b949d', 0.9, T(ring(0.058, 0.013, 14, 5).scale(0.85, 1.25, 1).translate(s * 0.02, -0.36, 0))); } k.a('A', 0.6, rod(0.03, 0.034, 0.045, 0, 0.74, 0.86, 'y', 10)).a(STEEL, 1, rod(0.02, 0.02, 0.07, 0, 0.745, 0.86, 'y', 6));
    k.b(IRON, 0.9, bar([0.3, 0.52, 1.08], [0.2, 0.71, 1.2], 0.013), bar([0.3, 0.5, 0.6], [0.2, 0.71, 0.56], 0.013)); guards(k, 'P', { f: { cr: 0.045, drop: 0.06, f: u => 0.84 + 0.18 * Math.sin(PI * u) }, r: { cr: 0.055, drop: 0.08, n: 10, b: 158, f: u => 0.82 + 0.2 * Math.sin(PI * u) } }); seatOn(k, p, h); k.b('A', 0.5, h.ribbon([[0.5, 0.46], [1.1, 0.4]], 0.03, 1, 7));
    k.lamp(SH.slit(0.2, 0.055), [0.28, 0.32, -1.18], [-0.55, 0.55, 0.15], '#dff8ff').lamp([[-0.13, -0.05], [0.13, 0.02], [0.13, 0.05], [-0.13, 0.05]], [0.4, 0.42, 1.225], [0, 0, 0], TAIL).plate(0.4, 1.235).diffuser(0.46, 6);
    k.sw = { shape: 1, c1: INK, c2: '#ff7f1f' }; return k.frame({ shell: 'P', belt: 'A', gauge: '#7df0ff' }).engine({ kind: 3, n: 2, c1: '#f0f3f5', c2: '#12a0b8', glow: '#7df0ff' }).pipes(3, STEEL, '#7df3ff');
  },
  // 티라노 렉스: 뼈 범퍼(이빨)와 갈비뼈 지붕 틀을 가진 오프로드
  k22() {
    const k = new Bench('k22', '#5c6b2f', '#e9dfc4', '#b5482a'); k.wheels({ tread: 4, hub: 7, c1: '#a9a28e', c2: '#b5482a' }, { rf: 0.34, rr: 0.4, wf: 0.28, wr: 0.36, xf: 0.79, xr: 0.79 }); const B = { t: 0.74, r: 0.34, y: 0.5 };
    const n = k.body('P', Q(B, [[-1.24, 0.28, 0.36, 0.52], [-1.1, 0.38, 0.34, 0.62], [-0.8, 0.42, 0.28, 0.63], [-0.55, 0.44, 0.18, 0.62], [-0.42, 0.44, 0.14, 0.64]]), { gaps: [-0.66] }), p = k.pods('P', grow(POD, 1, 0.04)), h = k.pods('P', grow(HAU, 0.95, 0.07)); k.body('P', grow(TAILP, 0.95, 0.04));
    // 턱 범퍼
    k.a('S', 0.3, pipe([[-0.42, 0.3, -1.0], [-0.34, 0.24, -1.26], [0, 0.22, -1.36], [0.34, 0.24, -1.26], [0.42, 0.3, -1.0]], 0.05, 18, 8)).a('#4a2018', 0, cbox(0.56, 0.14, 0.2, 0, 0.31, -1.14)); for (let i = 0; i < 7; i++) { const x = (i - 3) * 0.095, z = -1.325 + x * x * 0.7; k.a('#f5eedb', 0.5, new THREE.ConeGeometry(0.026, 0.085, 6).translate(x, 0.3, z), new THREE.ConeGeometry(0.03, 0.1, 6).rotateX(PI).translate(x * 0.8, 0.35, z + 0.07)); }
    for (const [x, z] of [[0.12, -1.02], [0.3, -0.98], [0.2, -0.82], [0.32, -0.74], [0.1, -0.68]]) k.b('#4b5826', 0.3, ball(0.05, x, n.top(z, x) - 0.008, z, 1, 0.35, 1.2, 7)); k.b('S', 0.3, ...[0, 1, 2].map(i => horn([[0.34 - i * 0.02, 0.38, 0.56 + i * 0.2], [0.44 - i * 0.05, 0.74 - i * 0.05, 0.6 + i * 0.2], [0.22 - i * 0.03, 0.93 - i * 0.08, 0.6 + i * 0.2], [0.03, 0.95 - i * 0.09, 0.58 + i * 0.2]], 0.032, 0.02, 10, 6))); k.a('S', 0.3, pipe([[0, 0.96, 0.54], [0, 0.88, 0.8], [0, 0.76, 1.04]], 0.03, 8, 7)); k.a('A', 0.5, ...[0, 1, 2].map(i => slab([[-0.05, 0], [0.07, 0], [0.05, 0.1]], 0.024, 0.006).rotateY(-PI / 2).translate(0, 0.96 - i * 0.07, 0.6 + i * 0.2)));
    k.a('P', 0.6, horn([[0, 0.45, 1.14], [0, 0.46, 1.24], [0.04, 0.52, 1.36]], 0.11, 0.03, 7, 9)); guards(k, 'P', { f: { cr: 0.04, a: 30, b: 145 }, r: { cr: 0.05, a: 32, b: 145 } }); k.b('S', 0.5, ...[0, 1, 2].map(i => horn([[0.7 + i * 0.1, 0.7, -1.02], [0.7 + i * 0.1, 0.67, -1.12], [0.7 + i * 0.1, 0.6, -1.17]], 0.028, 0.004, 4, 6)));
    k.lamp([[-0.07, -0.02], [0.06, -0.035], [0.08, 0.02], [-0.05, 0.03]], [0.3, 0.545, -1.14], [-0.35, 0.55, 0.15], '#ffd24a').lamp([[-0.06, 0.06], [0.06, 0.06], [0.0, -0.07]], [0.43, 0.43, 1.23], [0, 0, 0], TAIL).lamp([[-0.04, 0.05], [0.04, 0.05], [0.0, -0.05]], [0.29, 0.44, 1.23], [0, 0, 0], TAIL).plate(0.31, 1.245, 0.85); seatOn(k, p, h, -0.44, 1.04);
    k.sw = { shape: 0, c1: '#4a2f22', c2: '#e9dfc4' }; return k.frame({ shell: 'P', seat: '#4a2f22', mirror: [0.5, 0.72, -0.5] }).engine({ kind: 1, n: 6, c1: '#b9b6a8', c2: '#b5482a' }).pipes(4, '#e9dfc4');
  },
  // 만타 글라이더: 바퀴까지 덮는 넓고 얇은 가오리 몸, 짧은 꼬리
  k23() {
    const k = new Bench('k23', '#27408f', '#dbe6f2', '#e86fb4'); k.wheels({ tread: 3, hub: 4, c1: '#dbe6f2', c2: '#27408f', glow: '#6fe0ff' });
    const n = k.body('P', Q({ t: 0.6, r: 0.46, c: 0.14 }, [[-1.24, 0.3, 0.2, 0.3], [-1.1, 0.44, 0.15, 0.39], [-0.8, 0.5, 0.13, 0.48], [-0.55, 0.47, 0.13, 0.56], [-0.42, 0.43, 0.13, 0.61]])), p = k.pods('P', Q({ r: 0.46 }, grow(POD, 1.05, -0.03)));
    // 지느러미 날개: 앞바퀴에서 뒤까지 한 장
    const wing = new Loft(Q({ t: 0.9, b: 0.9, r: 0.45, c: 0.5, y: 0.3 }, [[-1.2, 0.08, 0.5, 0.55, 0.72], [-1.0, 0.2, 0.55, 0.625, 0.76], [-0.7, 0.22, 0.55, 0.63, 0.74], [-0.45, 0.16, 0.44, 0.53, 0.64]])), rear = new Loft(Q({ t: 0.8, b: 0.95, r: 0.45, c: 0.3, y: 0.3 }, [[0.3, 0.2, 0.42, 0.52, 0.52], [0.55, 0.32, 0.64, 0.76, 0.66], [0.85, 0.34, 0.68, 0.78, 0.66], [1.1, 0.28, 0.6, 0.68, 0.64], [1.24, 0.12, 0.5, 0.55, 0.78]])); k.b('P', 0.6, wing.geo(), rear.geo()).b('S', 0.5, rear.ribbon([[0.9, 0.5], [0.96, 0.85], [0.86, 1.14]], 0.03, 0, 10));
    for (const [x, z, r] of [[0.72, 0.6, 0.045], [0.6, 0.74, 0.035], [0.82, 0.84, 0.035], [0.66, 0.96, 0.028]]) k.b('#6fe0ff', 2, rear.decal(SH.circle(r, 10, 1.4), x, z)); const h = k.pods('S', grow(HAU, 0.9, -0.02)); k.body('P', Q({ r: 0.46 }, grow(TAILP, 0.94, -0.06)));
    k.b('A', 0.5, horn([[0.3, 0.3, -1.14], [0.36, 0.3, -1.3], [0.26, 0.25, -1.38]], 0.06, 0.02, 7, 8)).a('#101a3a', 0, cbox(0.42, 0.07, 0.03, 0, 0.245, -1.235)); k.a('P', 0.6, horn([[0, 0.44, 1.15], [0, 0.46, 1.28], [0, 0.56, 1.42]], 0.055, 0.008, 8, 7)).b('#1a2c6a', 0.3, ...[0, 1, 2].map(i => n.ribbon([[0.26, -0.72 + i * 0.07], [0.4, -0.78 + i * 0.07]], 0.016, 0, 4)));
    seatOn(k, p, null, 0, 0, 0.53, -0.06); setMount('k23', { hook: k.m.hook = [-0.6, rear.top(1.0, 0.6) + 0.008, 1.0] });
    k.lamp(SH.circle(0.05, 12, 1.5), [0.38, 0.38, -1.1], [-0.4, 0.75, 0], '#d8f4ff').a(INK, 0.5, slab([[-0.46, 0.05], [-0.4, -0.05], [0.4, -0.05], [0.46, 0.05], [0, 0.02]], 0.03, 0.006).translate(0, 0.42, 1.215)).b(TAIL, 2, slab([[0.12, -0.015], [0.38, 0.0], [0.42, 0.03], [0.12, 0.008]], 0.02, 0.003).translate(0, 0.415, 1.23)).plate(0.3, 1.23, 0.8).diffuser(0.4, 4);
    k.sw = { shape: 2, c1: INK, c2: '#e86fb4' }; return k.frame({ shell: 'P', gauge: '#6fe0ff', mc: 'S' }).engine({ kind: 3, n: 1, c1: '#dbe6f2', c2: '#e86fb4', glow: '#6fe0ff' }).pipes(3, STEEL, '#7fe9ff');
  },
  // 킬러 비 터보: 노랑·검정 마디 배, 눕혀 접은 유리 날개, 침 모양 꼬리
  k24() {
    const k = new Bench('k24', '#eeb111', '#1e1c22', '#d9601a'); k.wheels({ tread: 2, hub: 1, c1: '#2a2830', c2: '#eeb111', band: '#eeb111' }); const B = { t: 0.52, r: 0.47, c: 0.14 };
    const n = k.body('P', Q(B, [[-1.3, 0.16, 0.19, 0.33], [-1.17, 0.35, 0.14, 0.44], [-0.9, 0.44, 0.13, 0.5], [-0.6, 0.45, 0.13, 0.56], [-0.42, 0.42, 0.13, 0.61]])), p = k.pods('S', Q(B, POD)); for (const z of [-1.0, -0.8, -0.6]) k.a('S', 0.5, n.ribbon([[-0.3, z + 0.03], [0, z - 0.02], [0.3, z + 0.03]], 0.07, 0, 12));
    // 마디 배: 엔진을 감싸는 반쪽 고리들
    for (let i = 0; i < 6; i++) { const z = 0.58 + i * 0.105, s = [0.95, 1, 1, 0.93, 0.8, 0.62][i], c = i % 2 ? 'S' : 'P'; k.b(c, 0.6, new Loft(Q({ t: 0.5, r: 0.47 }, [[z - 0.058, 0.17 * s, 0.22, 0.24 + 0.33 * s, 0.4 * s], [z - 0.03, 0.195 * s, 0.19, 0.24 + 0.37 * s, 0.4 * s], [z + 0.03, 0.195 * s, 0.19, 0.24 + 0.37 * s, 0.4 * s], [z + 0.058, 0.17 * s, 0.22, 0.24 + 0.33 * s, 0.4 * s]]), { sub: 1 }).geo()); }
    k.a('P', 0.6, ball(0.16, 0, 0.4, 1.08, 1.1, 0.8, 0.7, 12)).a(STEEL, 1, new THREE.ConeGeometry(0.03, 0.2, 9).rotateX(PI / 2).translate(0, 0.4, 1.27)); guards(k, 'P', { f: { a: 25, b: 155, cr: 0.05 }, r: { a: 25, b: 150, cr: 0.05 } }); k.b('S', 0.5, fender(0.81, 0.34, 0.8, 0.396, 0.38, 70, 90, { n: 2, cr: 0.05 }), fender(0.81, 0.34, 0.8, 0.396, 0.38, 110, 130, { n: 2, cr: 0.05 }));
    const wg = (l, w, x, y, z, a) => slab([[0, 0], [w * 0.7, l * 0.25], [w, l * 0.6], [w * 0.55, l], [0, l * 0.92], [-w * 0.15, l * 0.4]], 0.008, 0.002, 2).rotateX(PI / 2 - 0.1).rotateY(a).translate(x, y, z); const g1 = [wg(0.66, 0.2, 0.3, 0.7, 0.56, 0.42), wg(0.5, 0.15, 0.24, 0.66, 0.6, 0.1)]; k.glass('#f4e6b0', ...[packOne([...g1, ...g1.map(mirG)])]); k.b('A', 0.5, pipe([[0.3, 0.7, 0.56], [0.46, 0.745, 0.8], [0.62, 0.77, 1.12]], 0.009, 8, 4), pipe([[0.24, 0.66, 0.6], [0.28, 0.7, 0.85], [0.34, 0.715, 1.08]], 0.008, 8, 4), ball(0.045, 0.27, 0.66, 0.58, 1, 0.8, 1, 8));
    k.b('S', 0.5, horn([[0.14, 0.47, -1.08], [0.22, 0.58, -1.2], [0.34, 0.6, -1.3]], 0.016, 0.01, 7, 5)).b('A', 0.5, ball(0.026, 0.35, 0.6, -1.31, 1, 1, 1, 7)); seatOn(k, p, null); setMount('k24', { hook: k.m.hook = [-0.42, 0.6, 0.9] });
    k.lamp(SH.circle(0.08, 14, 0.8), [0.28, 0.38, -1.18], [-0.35, 0.6, -0.3]).lamp(SH.hex(0.05), [0.42, 0.42, 1.17], [0, 0.2, 0], TAIL).lamp(SH.hex(0.05), [0.325, 0.475, 1.19], [0, 0.2, 0], TAIL).lamp(SH.hex(0.05), [0.325, 0.365, 1.19], [0, 0.2, 0], TAIL); k.plate(0.27, 1.21, 0.8).diffuser(0.36, 3);
    k.sw = { shape: 0, c1: INK, c2: '#eeb111' }; return k.frame({ shell: 'S', seat: '#2b2622', mc: 'P' }).engine({ kind: 2, n: 4, c1: '#d8dce2', c2: '#d9601a' }).pipes(1, IRON);
  },
  // 트릴로바이트 GT: 갑옷처럼 겹친 마디판, 겹눈 전조등
  k25() {
    const k = new Bench('k25', '#9a6233', '#d9bd8b', '#2f8f88'); k.wheels({ tread: 0, hub: 4, c1: '#d9bd8b', c2: '#2f8f88' });
    const n = k.body('P', Q({ t: 0.7, r: 0.4, c: 0.16 }, [[-1.32, 0.36, 0.15, 0.24], [-1.18, 0.55, 0.13, 0.34], [-0.95, 0.56, 0.13, 0.45], [-0.62, 0.46, 0.13, 0.55], [-0.42, 0.42, 0.13, 0.61]])); k.a('S', 0.6, pipe([[-0.6, 0.2, -0.86], [-0.52, 0.18, -1.22], [0, 0.17, -1.375], [0.52, 0.18, -1.22], [0.6, 0.2, -0.86]], 0.035, 20, 7)).a('P', 0.6, ball(0.17, 0, 0.47, -0.84, 0.9, 0.5, 1.7, 14)); k.b('S', 0.6, ...[0, 1, 2].map(i => ball(0.03, 0.17, 0.48 + i * 0.02, -0.98 + i * 0.14, 0.7, 0.8, 1.5, 7)));
    // 옆·뒤 갈비판
    const p = k.pods('S', grow(POD, 0.8, -0.06, -0.03)); for (let i = 0; i < 5; i++) k.b(i % 2 ? 'S' : 'P', 0.6, slab([[0, -0.07], [0.34, -0.06], [0.42, 0.0], [0.34, 0.07], [0, 0.07]], 0.028, 0.009).rotateX(PI / 2).rotateZ(-0.35).translate(0.36, 0.45 - (i === 2 ? 0 : 0.004), -0.36 + i * 0.145 + 0.02));
    const h = k.pods('P', grow(HAU, 0.9, -0.06)); for (let i = 0; i < 6; i++) { const z = 0.52 + i * 0.125, s = 1 - i * 0.07; k.b(i % 2 ? 'S' : 'P', 0.6, slab([[0, -0.075], [0.4 * s, -0.05], [0.56 * s, 0.04], [0.4 * s, 0.06], [0, 0.07]], 0.03, 0.01).rotateX(PI / 2).rotateZ(0.16).translate(0.24, 0.655 - i * 0.02, z)); k.b(i % 2 ? 'A' : 'S', 0.6, horn([[0.225, 0.69 - i * 0.022, z - 0.05], [0.25, 0.7 - i * 0.022, z], [0.24, 0.69 - i * 0.022, z + 0.055]], 0.032, 0.026, 3, 6)); }
    k.b('P', 0.6, bar([0.28, 0.45, 0.7], [0.3, 0.65, 0.7], 0.03), bar([0.28, 0.4, 1.0], [0.3, 0.58, 1.0], 0.03)); k.body('P', Q({ r: 0.4 }, grow(TAILP, 0.94, -0.05))); k.b('S', 0.6, horn([[0.3, 0.3, 1.18], [0.34, 0.28, 1.3], [0.33, 0.3, 1.38]], 0.022, 0.005, 5, 6)); guards(k, 'P', { r: 0, f: { a: 30, b: 150, cr: 0.05 } });
    setMount('k25', { pet: k.m.pet = [0.5, 0.45, 0.02], hook: k.m.hook = [-0.4, 0.62, 1.0] });
    for (const s of [0, 1, 2, 3, 4, 5, 6]) k.b(HEAD, 2, ball(0.022, 0.37 + Math.cos(s * PI / 3) * (s === 6 ? 0 : 0.045), 0.415 + Math.sin(s * PI / 3) * (s === 6 ? 0 : 0.035), -1.06 - (s === 6 ? 0.02 : 0), 1, 1, 1, 7)); k.b(INK, 0.5, ball(0.085, 0.37, 0.405, -1.03, 1, 0.85, 0.6, 12)); for (let i = 0; i < 4; i++) k.lamp(SH.circle(0.032, 9), [0.2 + i * 0.085, 0.4, 1.222], [0, 0, 0], i === 3 ? '#ffb03a' : TAIL); k.plate(0.33, 1.238, 0.85).diffuser(0.36, 5);
    k.sw = { shape: 4, c1: '#3a2a22', c2: '#2f8f88' }; return k.frame({ shell: 'P', seat: '#3a2a22', mc: 'A' }).engine({ kind: 1, n: 6, c1: '#d9bd8b', c2: '#2f8f88' }).pipes(0, CU, '#7dffe8');
  },
  // 오로라 드래곤: 비늘 등판, 뿔처럼 휜 흡기관, 접어 눕힌 막 날개 펜더
  k26() {
    const k = new Bench('k26', '#138a80', '#efe6d2', '#8b3fc0'); k.wheels({ tread: 2, hub: 1, c1: '#d8b25a', c2: '#8b3fc0', glow: '#7fffd8' }, { rr: 0.36, wr: 0.34 });
    const n = k.body('P', Q({ t: 0.56, r: 0.3, c: 0.1 }, [[-1.38, 0.13, 0.22, 0.32], [-1.26, 0.24, 0.16, 0.39], [-1.02, 0.34, 0.13, 0.47], [-0.68, 0.45, 0.13, 0.57], [-0.42, 0.43, 0.13, 0.63]])), p = k.pods('P', Q({ r: 0.3 }, POD)), h = k.pods('P', Q({ t: 0.5 }, grow(HAU, 1.05, 0.04))); k.body('P', Q({ r: 0.3 }, grow(TAILP, 0.94, -0.03)));
    for (let r = 0; r < 5; r++) for (let j = -2; j <= 2; j++) { const x = (j + (r % 2) * 0.5) * 0.095, z = -0.52 - r * 0.1; if (Math.abs(x) < 0.3 - r * 0.02) k.a(r % 2 ? 'P.82' : 'P', 0.6, slab([[-0.045, 0.03], [0, -0.065], [0.045, 0.03], [0, 0.05]], 0.012, 0.005).rotateX(PI / 2 - 0.32).translate(x, n.top(z, x) + 0.008, z)); } k.b('S', 0.5, p.ribbon([[-0.42, 0.22], [0, 0.2], [0.4, 0.22]], 0.1, 1, 8));
    // 뿔 = 공기 흡입관, 수염 = 앞날개
    k.b('#d8b25a', 1, horn([[0.26, 0.5, -0.78], [0.38, 0.64, -0.66], [0.5, 0.72, -0.48], [0.56, 0.84, -0.32]], 0.055, 0.008, 12, 8), horn([[0.33, 0.45, -0.84], [0.46, 0.52, -0.74], [0.56, 0.54, -0.6]], 0.034, 0.006, 8, 7)).b('#7fffd8', 2, horn([[0.18, 0.28, -1.28], [0.4, 0.24, -1.34], [0.62, 0.3, -1.2]], 0.016, 0.005, 10, 5));
    // 접은 날개: 펜더를 덮는 막 + 뼈
    for (const [a, b] of [[20, 52], [56, 88], [92, 124], [128, 156]]) k.b('A', 0.6, fender(0.79, 0.36, 0.8, 0.42, 0.42, a, b, { n: 3, cr: 0.03, f: u => 0.86 + 0.14 * Math.sin(u * PI) })); for (const a of [20, 54, 90, 126, 157]) { const r = a * PI / 180, c = Math.cos(r), s = Math.sin(r); k.b('P', 0.6, horn([[0.5, 0.36 + s * 0.3, 0.8 - c * 0.3], [0.7, 0.36 + s * 0.46, 0.8 - c * 0.46], [1.0, 0.36 + s * 0.42, 0.8 - c * 0.42]], 0.03, 0.01, 6, 6)); } k.b('P', 0.6, fender(0.8, 0.27, -0.84, 0.32, 0.28, 30, 145, { cr: 0.04, f: u => 1 - 0.3 * u }));
    k.a('#7fffd8', 2, ...[0, 1, 2].map(i => slab([[-0.05, 0], [0.06, 0], [0.08, 0.1 - i * 0.02]], 0.02, 0.004).rotateY(-PI / 2).translate(0, 0.53 + 0.0 * i, 1.1 + i * 0.05))); k.a('P', 0.6, horn([[0, 0.44, 1.16], [0.02, 0.46, 1.28], [0.06, 0.56, 1.4]], 0.07, 0.012, 8, 8)); seatOn(k, p, h, -0.4, 1.04);
    k.lamp([[-0.08, -0.03], [0.07, 0.0], [0.09, 0.04], [-0.05, 0.02]], [0.25, 0.41, -1.15], [-0.5, 0.7, 0.2], '#ffe06a').lamp([[-0.12, -0.05], [0.1, 0.0], [0.14, 0.07], [-0.06, 0.03]], [0.39, 0.41, 1.215], [0, 0, 0.1], '#ff3a6a').plate(0.31, 1.235, 0.8).diffuser(0.44, 5).a('S', 0.5, slab([[-0.16, -0.03], [0.16, -0.03], [0.12, 0.03], [-0.12, 0.03]], 0.03, 0.008).translate(0, 0.21, -1.35));
    k.sw = { shape: 5, c1: '#d8b25a', c2: '#138a80' }; return k.frame({ shell: 'P', seat: '#2a1f3a', gauge: '#7fffd8', mc: 'A' }).engine({ kind: 1, n: 8, c1: '#d8b25a', c2: '#8b3fc0' }).pipes(4, '#d8b25a', '#ff9af0');
  },
  // 제로 싱귤래리티: 속이 빈 고리 바퀴, 낮은 쐐기 몸, 뒤에 검은 구슬과 빛 원반
  k27() {
    const k = new Bench('k27', '#e4e8ee', '#1a1e34', '#6a46e0'); k.wheels({ tread: 3, hub: 6, c1: '#e4e8ee', c2: '#1a1e34', glow: '#3fd0ff', band: '#3fd0ff' }, { wf: 0.2, wr: 0.28, rr: 0.35 }); const E = { t: 0.62, r: 0.12, y: 0.35, c: 0.01 };
    const n = k.body('P', Q(E, [[-1.4, 0.06, 0.17, 0.2], [-1.1, 0.3, 0.14, 0.32], [-0.75, 0.42, 0.13, 0.46], [-0.42, 0.43, 0.13, 0.6]]), { sub: 2 }), p = k.pods('S', Q(E, grow(POD, 1.1, -0.04)), { sub: 1 }), h = k.pods('P', Q(E, grow(HAU, 1, 0)), { sub: 1 });
    k.a('S', 0.5, n.decal([[-0.05, -0.42], [0.05, -0.42], [0.2, 0.3], [-0.2, 0.3]], 0, -0.78)).a('#3fd0ff', 2, n.ribbon([[0, -1.3], [0, -0.48]], 0.014, 0, 10, 0.012)).b('#3fd0ff', 2, p.ribbon([[-0.44, 0.2], [0.4, 0.2]], 0.02, 1, 6, 0.008), h.ribbon([[0.3, 0.56], [0.34, 1.08]], 0.014, 0, 5, 0.008)).b('S', 0.5, slab([[0, 0], [0.42, 0.14], [0.4, 0.24], [0.02, 0.2]], 0.022, 0.006).rotateX(PI / 2).translate(0.28, 0.16, -1.32));
    // 사건의 지평선: 엔진 자리의 노심
    const M = k.m.engine; k.engine(null, [[ball(0.13, M[0], M[1] + 0.2, M[2], 1, 1, 1, 18), '#050409', 0.5], [ring(0.19, 0.018, 30, 5).scale(1, 1, 0.5).rotateX(PI / 2 - 0.3).translate(M[0], M[1] + 0.2, M[2]), '#ffa23a', 2], [ring(0.235, 0.008, 30, 4).rotateX(PI / 2 - 0.3).translate(M[0], M[1] + 0.2, M[2]), '#3fd0ff', 2], [ring(0.145, 0.007, 24, 4).translate(M[0], M[1] + 0.2, M[2] + 0.02), '#fff2dc', 2], [rod(0.16, 0.2, 0.05, M[0], M[1] + 0.02, M[2], 'y', 14), GUN, 0.9], ...[0, 1, 2].flatMap(i => [[horn([[0.18, 0.02, 0], [0.24, 0.16, 0], [0.16, 0.3, 0]], 0.026, 0.01, 7, 6).rotateY(i * 2.094 + 0.5).translate(...M), '#6a46e0', 0.6]])]);
    k.a('P', 0.6, slab([[-0.6, 0.06], [-0.5, -0.06], [0.5, -0.06], [0.6, 0.06], [0.44, 0.13], [-0.44, 0.13]], 0.08, 0.016).translate(0, 0.4, 1.14)).a(INK, 0.5, slab(SH.rect(1.0, 0.06), 0.03, 0.006).translate(0, 0.42, 1.19)).a(TAIL, 2, box(0.92, 0.018, 0.02, 0, 0.42, 1.204)); guards(k, 'P', { f: { a: 48, b: 132, n: 4, cr: 0, f: u => 0.8 }, r: { a: 40, b: 140, n: 4, cr: 0 } }); seatOn(k, p, h, -0.44, 0.98);
    k.lamp(SH.slit(0.24, 0.03), [0.26, 0.27, -1.16], [-0.7, 0.45, 0.06], '#bff2ff').plate(0.3, 1.19, 0.8).diffuser(0.44, 7).glass('#9fd8ff', slab([[-0.36, 0], [0.36, 0], [0.26, 0.2], [-0.26, 0.2]], 0.01, 0.003).rotateX(0.85).translate(0, 0.6, -0.56));
    k.sw = { shape: 2, c1: INK, c2: '#6a46e0', glow: '#3fd0ff' }; return k.frame({ shell: 'P', gauge: '#3fd0ff', mirror: 0 }).pipes(2, GUN, '#ffb06a');
  },
  // 피닉스 제네시스: 겹겹이 누운 불꽃 깃이 펜더와 꽁지를 이룸, 금빛 부리
  k28() {
    const k = new Bench('k28', '#c4201f', '#e3a42c', '#f0641a'); k.wheels({ tread: 5, hub: 1, c1: '#e3a42c', c2: '#c4201f', glow: '#ffb43a' }, { rr: 0.35 });
    const n = k.body('P', Q({ t: 0.54, r: 0.44, c: 0.14 }, [[-1.24, 0.22, 0.17, 0.4], [-1.1, 0.35, 0.14, 0.48], [-0.85, 0.43, 0.13, 0.52], [-0.6, 0.46, 0.13, 0.57], [-0.42, 0.43, 0.13, 0.62]])), p = k.pods('P', Q({ r: 0.44 }, POD)), h = k.pods('P', Q({ r: 0.44 }, grow(HAU, 1, 0))); k.a('S', 1, horn([[0, 0.36, -1.18], [0, 0.34, -1.3], [0, 0.25, -1.4]], 0.11, 0.008, 9, 10, t => t ** 1.3));
    const fe = (l, w) => slab([[0, -w * 0.5], [l * 0.5, -w], [l, 0], [l * 0.55, w * 0.7], [0, w * 0.5]], 0.018, 0.006, 2), FC = ['P', 'A', 'S'];
    for (let i = 0; i < 3; i++) k.b(FC[i], 0.6, fe(0.34 - i * 0.05, 0.06).rotateX(-PI / 2).rotateY(-1.95 - i * 0.16).translate(0.1 + i * 0.07, n.top(-0.9, 0.1 + i * 0.07) + 0.012, -0.98 + i * 0.05));
    // 날개 펜더: 깃 다섯 장이 바퀴 위로 누움
    for (let r = 0; r < 2; r++) for (let i = 0; i < 4 - r; i++) { const a = (48 + i * 23 + r * 11) * PI / 180, R = 0.41 + r * 0.02; k.b(FC[(i + r) % 3], 0.6, fe(0.34, 0.085).rotateX(PI / 2).rotateY(-PI / 2 + 0.25).rotateX(a - PI / 2 + 0.14).translate(0.72 + r * 0.12, 0.35 + Math.sin(a) * R, 0.8 - Math.cos(a) * R)); } k.b('P', 0.6, fender(0.81, 0.35, 0.8, 0.39, 0.34, 32, 150, { cr: 0.04 })); guards(k, 'P', { r: 0, f: { a: 30, b: 150, cr: 0.05, f: u => 1.1 - u * 0.5 } });
    // 짧은 꽁지깃 (아래로 누운 부채)
    k.body('P', Q({ r: 0.44 }, grow(TAILP, 0.96, -0.06))); for (let i = -2; i <= 2; i++) k.a(FC[(i + 4) % 3], 0.6, fe(0.3 - Math.abs(i) * 0.03, 0.065).rotateX(PI / 2).rotateY(-PI / 2 - i * 0.28).rotateX(-0.22).translate(i * 0.09, 0.49, 1.1)); k.b('S', 0.5, p.ribbon([[-0.42, 0.24], [0, 0.3], [0.38, 0.24]], t => 0.03 + 0.04 * Math.sin(t * PI), 1, 10)); seatOn(k, p, h, -0.5, 0.95);
    k.lamp([[-0.09, -0.03], [0.05, -0.02], [0.1, 0.05], [-0.04, 0.03]], [0.27, 0.42, -1.135], [-0.35, 0.6, 0.15], '#ffe9a0').lamp([[-0.14, -0.04], [0.02, -0.05], [0.15, 0.06], [0.02, 0.03], [-0.1, 0.02]], [0.4, 0.39, 1.222], [0, 0, 0], '#ff3a1a').plate(0.3, 1.235, 0.8).diffuser(0.42, 5);
    k.sw = { shape: 1, c1: '#5a1420', c2: '#e3a42c' }; return k.frame({ shell: 'P', seat: '#4a1620', gauge: '#ffd06a', mc: 'S' }).engine({ kind: 4, n: 2, c1: '#e3a42c', c2: '#c4201f', glow: '#ffb43a' }).pipes(3, '#e3a42c', '#fff0a0');
  },
};
// 유리 여러 장 → 하나
function packOne(gs) { const g = packGeo(gs.map(x => [x, '#ffffff', 0])); g.deleteAttribute('color'); g.deleteAttribute('kind'); return g; }
// 오토바이 두 대: 효소(기질이 끼는 홈이 있는 둥근 앞덮개) · 염색체(X 자 뼈대)
function bike(id, P, S, A) {
  const k = new Bench(id, P, S, A), X = id === 'k16'; k.sw = { shape: 3, c1: A, c2: INK };
  const L = X ? { tread: 2, hub: 4, c1: S, c2: P } : { tread: 0, hub: 0, c1: S, c2: A }; k.w.push({ nm: 'Wheel_F', x: 0, y: 0.34, z: -0.8, r: 0.34, w: 0.19, L }, { nm: 'Wheel_R', x: 0, y: 0.36, z: 0.76, r: 0.36, w: 0.26, L });
  k.b(STEEL, 1, bar([0.13, 0.34, -0.8], [0.12, 0.66, -0.62], 0.026, 9), bar([0.12, 0.66, -0.62], [0.11, 0.88, -0.5], 0.018, 8)).b(A, 0.5, rod(0.05, 0.05, 0.03, 0.14, 0.34, -0.8, 'x', 10)).a(INK, 0.3, cbox(0.3, 0.05, 0.1, 0, 0.84, -0.5), bar([0, 0.84, -0.5], [0, 0.92, -0.37], 0.022)).b(INK, 0.1, rod(0.022, 0.022, 0.12, 0.25, 0.9, -0.36, 'x', 8)).b(IRON, 0.9, bar([0.17, 0.36, 0.76], [0.15, 0.34, 0.2], 0.03, 8)).a(IRON, 0.9, shock([0, 0.38, 0.44], [0, 0.62, 0.36], 0.045)).b('A', 0.5, cbox(0.03, 0.1, 0.07, 0.13, 0.44, -0.72, 0.008));
  k.a('#23262e', 0, new Loft(Q({ t: 0.8, r: 0.44 }, [[0.06, 0.1, 0.52, 0.6], [0.2, 0.15, 0.5, 0.62], [0.42, 0.16, 0.51, 0.64], [0.56, 0.1, 0.54, 0.7]])).geo()); k.a('P', 0.6, fender(0, 0.34, -0.8, 0.385, 0.25, 40, 150, { cr: 0.04 })); k.b(STEEL, 0.9, bar([0.16, 0.26, 0.12], [0.3, 0.25, 0.14], 0.018)).b(INK, 0.1, rod(0.022, 0.022, 0.1, 0.3, 0.25, 0.14, 'x', 7));
  if (!X) {
    const t = k.body('P', Q({ t: 0.5, r: 0.46, c: 0.12 }, [[-0.46, 0.1, 0.56, 0.74], [-0.3, 0.2, 0.5, 0.8], [-0.1, 0.22, 0.5, 0.78], [0.08, 0.14, 0.52, 0.66]])), tail = k.body('P', Q({ t: 0.6, r: 0.4 }, [[0.5, 0.13, 0.52, 0.68], [0.7, 0.17, 0.54, 0.72], [0.95, 0.13, 0.58, 0.7], [1.08, 0.06, 0.62, 0.68]])); k.a('S', 0.5, t.ribbon([[0, -0.42], [0, 0.04]], t2 => 0.05 + 0.08 * Math.sin(t2 * PI), 0, 10), tail.ribbon([[0, 0.55], [0, 1.02]], 0.07, 0, 8));
    // 활성 자리 홈이 파인 앞덮개 (위에서 보면 입 벌린 모양)
    k.b('P', 0.6, new Loft(Q({ t: 0.6, r: 0.46 }, [[-1.04, 0.045, 0.69, 0.77, 0.15], [-0.94, 0.08, 0.64, 0.82, 0.15], [-0.74, 0.11, 0.6, 0.86, 0.14], [-0.52, 0.1, 0.62, 0.84, 0.15], [-0.36, 0.05, 0.64, 0.78, 0.16]])).geo(), new Loft(Q({ t: 0.6, r: 0.44 }, [[-0.5, 0.05, 0.36, 0.56, 0.18], [-0.3, 0.08, 0.22, 0.56, 0.19], [0.1, 0.08, 0.2, 0.44, 0.19], [0.34, 0.04, 0.26, 0.36, 0.17]])).geo()).a('A', 0.5, ball(0.09, 0, 0.7, -0.88, 1, 1, 1, 12), ball(0.05, 0.04, 0.78, -0.8, 1, 1, 1, 8)); k.lamp(SH.circle(0.05, 12, 0.8), [0.15, 0.735, -1.03], [-0.2, 0.2, 0]);
    k.lamp(SH.leaf(0.16, 0.045), [0.02, 0.645, 1.075], [0, 0, -1.3], TAIL).plate(0.53, 1.135, 0.75);
  } else {
    // X 자 염색체 뼈대: 두 팔이 동원체에서 만나 앞뒤 바퀴로 뻗음
    const arm = (pts, r0, r1) => k.b('P', 0.6, horn(pts, r0, r1, 12, 9)); arm([[0.17, 0.5, 0.0], [0.19, 0.66, -0.25], [0.15, 0.84, -0.58]], 0.085, 0.07); arm([[0.17, 0.5, 0.0], [0.2, 0.62, 0.3], [0.17, 0.72, 0.72], [0.12, 0.76, 1.02]], 0.085, 0.06); arm([[0.17, 0.5, 0.0], [0.2, 0.34, -0.2], [0.18, 0.26, -0.42]], 0.085, 0.055); arm([[0.17, 0.5, 0.0], [0.2, 0.36, 0.25], [0.19, 0.35, 0.5]], 0.08, 0.05);
    for (const [y, z, rx, r] of [[0.58, -0.13, 0.8, 0.088], [0.72, -0.36, 0.95, 0.085], [0.57, 0.16, 2.1, 0.086], [0.67, 0.5, 1.75, 0.08], [0.735, 0.85, 1.65, 0.074], [0.38, -0.15, 2.3, 0.085], [0.41, 0.17, 0.85, 0.082]]) k.b('S', 0.5, ring(r, 0.018, 14, 5).rotateX(rx + PI / 2).translate(0.19, y, z)); k.b('A', 0.6, ball(0.11, 0.18, 0.5, 0, 0.8, 1, 1, 12)); k.a('P', 0.6, new Loft(Q({ t: 0.6, r: 0.4 }, [[-0.44, 0.12, 0.64, 0.78], [-0.25, 0.17, 0.56, 0.79], [0.05, 0.12, 0.54, 0.64]])).geo());
    k.a('S', 0.6, slab([[-0.17, -0.12], [0.17, -0.12], [0.14, 0.1], [0, 0.16], [-0.14, 0.1]], 0.05, 0.016).rotateX(-0.3).translate(0, 0.8, -0.72)).lamp(SH.slit(0.12, 0.05), [0.075, 0.79, -0.755], [-0.3, 0, 0.15], '#dff8ff'); k.a('P', 0.6, new Loft(Q({ t: 0.7, r: 0.4 }, [[0.54, 0.13, 0.6, 0.7], [0.75, 0.14, 0.64, 0.72], [1.06, 0.08, 0.68, 0.74]])).geo()); const bar2 = PI / 4; k.a(INK, 0.5, cbox(0.24, 0.13, 0.03, 0, 0.66, 1.07, 0.02)); for (const s of [-1, 1]) k.a(TAIL, 2, box(0.15, 0.022, 0.02, 0, 0, 0).rotateZ(s * bar2 * 0.8).translate(0, 0.66, 1.088)); k.plate(0.54, 1.14, 0.7);
  }
  k.a('P', 0.6, fender(0, 0.36, 0.76, 0.41, 0.3, 60, 150, { cr: 0.04 })).a(IRON, 0.9, bar([0, 0.5, 1.07], [0, 0.66, 1.0], 0.02)); setMount(id, { pet: k.m.pet = [0, 0.735, 0.8], hook: k.m.hook = [-0.12, 0.72, 0.98] }); k.a(STEEL, 0.9, rod(0.09, 0.1, 0.022, 0, 0.735, 0.8, 'y', 14)).a(INK, 0.1, rod(0.075, 0.075, 0.012, 0, 0.75, 0.8, 'y', 12)).a(STEEL, 1, ring(0.026, 0.008, 12, 5).translate(-0.12, 0.75, 0.98));
  k.engine({ kind: X ? 5 : 1, n: X ? 3 : 2, c1: X ? '#7fe8f5' : '#dfe5ea', c2: X ? A : P, glow: X ? '#7ff0ff' : 0 }); k.pipes(X ? 3 : 0, STEEL, X ? '#7ff0ff' : '#ffb04a', { l: 0.34, r: 0.05 }); return k;
}

// 만들어 둔 것을 계속 씀 (카트 하나 = 형태 한 벌)
const CACHE = new Map();
export const KMETA2 = {};
export const hasModel = id => !!DEF[id];
export const buildMs = {};
export function buildKart(id) { if (!CACHE.has(id)) { const t = performance.now(); CACHE.set(id, DEF[id]().done()); buildMs[id] = performance.now() - t; } return CACHE.get(id); }
