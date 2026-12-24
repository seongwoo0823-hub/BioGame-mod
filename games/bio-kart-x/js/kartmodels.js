// 레어 · 히든 카트 8대의 입체 모양 (코드로 만듦, 내려받는 파일 없음)
// 앞쪽이 -Z, 바퀴 바닥 y=0. 부품 이름은 다른 카트 모델과 같음 (Wheel_FL … Steering_Wheel) → rider.js 가 그대로 씀
import * as THREE from 'three';

const PI = Math.PI, mats = new Map();
// 재질: 이름이 Kart_Primary/Secondary/Accent 면 색칠이 적용됨
function M(name, color, o = {}) {
  const k = name + color + JSON.stringify(o); if (mats.has(k)) return mats.get(k);
  const m = new THREE.MeshStandardMaterial({ color, roughness: o.r ?? 0.24, metalness: o.m ?? 0, side: o.side ?? THREE.FrontSide });
  if (o.glow) { m.emissive.set(o.glow === true ? color : o.glow); m.emissiveIntensity = o.ei ?? 1.6; }
  if (o.op) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  m.name = name; m.userData.cached = true; mats.set(k, m); return m;
}
const mesh = (g, m) => { g.userData.cached = true; return new THREE.Mesh(g, m); };
const BLACK = () => M('Kart_Black', '#20242e', { r: 0.42 }), CHROME = () => M('Kart_Chrome', '#dfe7ef', { r: 0.14, m: 1 }), DARK = () => M('Kart_Dark', '#3a4060', { r: 0.3 });
const WHITE = () => M('White', '#ffffff', { r: 0.3 }), PUPIL = () => M('Eye_Dark', '#1b1a2e', { r: 0.25 });
// ---------- 도형 도우미
export const sph = (r, x, y, z, sx = 1, sy = 1, sz = 1, n = 18) => new THREE.SphereGeometry(r, n, Math.round(n * 0.7)).scale(sx, sy, sz).translate(x, y, z);
export const cyl = (r1, r2, h, x, y, z, ax = 'y', n = 16) => { const g = new THREE.CylinderGeometry(r1, r2, h, n); if (ax === 'x') g.rotateZ(PI / 2); if (ax === 'z') g.rotateX(PI / 2); return g.translate(x, y, z); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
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
export class Kit {
  constructor() { this.root = new THREE.Group(); this.body = new THREE.Group(); this.body.name = 'Body'; this.root.add(this.body); }
  add(m, ...gs) { for (const g of gs) this.body.add(mesh(g, m)); return this; }
  both(m, ...gs) { for (const g of gs) { this.add(m, g, mir(g)); } return this; }
  // 바퀴: st 0 살 휠, 1 원반, 2 별, 3 떠 있는 빛 고리
  wheel(name, x, z, r, w, c1, c2, st = 0, glow) {
    const G = new THREE.Group(); G.name = name; const out = Math.sign(x), W = w / 2, y = r;
    const put = (m, g) => G.add(mesh(g.translate(x, y, z), m));
    const lat = pts => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), 30).rotateZ(-PI / 2);
    if (st === 3) {
      const gm = M('Ring_Glow', glow || c1, { glow: true, ei: 2 });
      put(M('Kart_Rubber', '#262a3c', { r: 0.4 }), new THREE.TorusGeometry(r * 0.84, r * 0.16, 12, 34).rotateY(PI / 2).scale(w / (r * 0.34), 1, 1));
      for (const s of [-1, 1]) put(gm, new THREE.TorusGeometry(r * 0.72, 0.028, 8, 34).rotateY(PI / 2).translate(s * W * 0.9, 0, 0));
      for (let k = 0; k < 6; k++) put(M('Kart_Accent', c2), new THREE.BoxGeometry(w * 1.02, 0.07, 0.13).translate(0, r * 0.86, 0).rotateX(k * PI / 3));
      put(M('Kart_Rim', '#ffffff', { r: 0.2 }), sph(r * 0.2, 0, 0, 0)); return this.root.add(G), this;
    }
    put(M('Kart_Rubber', '#333847', { r: 0.72 }), lat([[r * 0.62, -W], [r * 0.9, -W], [r * 0.985, -W * 0.72], [r, 0], [r * 0.985, W * 0.72], [r * 0.9, W], [r * 0.62, W]]));
    for (const k of [-0.42, 0, 0.42]) put(M('Rubber_Groove', '#0c0e14', { r: 0.9 }), new THREE.TorusGeometry(r * 0.985, 0.02, 6, 30).rotateY(PI / 2).translate(k * w * 0.8, 0, 0));
    const f = out * W, rim = M('Kart_Rim', c1, { r: 0.2 }), ac = M('Kart_Accent', c2);
    put(ac, new THREE.TorusGeometry(r * 0.7, 0.035, 8, 30).rotateY(PI / 2).translate(f, 0, 0));
    put(M('Kart_Black', '#20242e', { r: 0.42 }), new THREE.CylinderGeometry(r * 0.66, r * 0.66, 0.05, 28).rotateZ(PI / 2).translate(f * 0.75, 0, 0));
    if (st === 1) { put(rim, lat([[0, f + out * 0.06], [r * 0.2, f + out * 0.055], [r * 0.5, f + out * 0.01], [r * 0.64, f * 0.92]].map(p => p))); for (let k = 0; k < 5; k++) put(ac, sph(r * 0.09, f + out * 0.03, r * 0.4, 0, 0.6).rotateX(k * PI * 0.4)); }
    else for (let k = 0, n = st === 2 ? 5 : 7; k < n; k++) { const sp = st === 2 ? new THREE.CylinderGeometry(r * 0.05, r * 0.17, r * 0.62, 10) : new THREE.BoxGeometry(0.06, r * 0.62, r * 0.12); put(rim, sp.translate(0, r * 0.36, 0).scale(st === 2 ? 0.5 : 1, 1, 1).translate(f, 0, 0).rotateX(k * PI * 2 / n)); }
    put(glow ? M('Hub_Glow', glow, { glow: true }) : ac, sph(r * 0.17, f + out * 0.02, 0, 0, 0.6));
    this.root.add(G); return this;
  }
  wheels(c1, c2, st = 0, o = {}) {
    const f = o.f || 0.37, r = o.r || 0.44, xf = o.xf || 0.9, xr = o.xr || 0.94, zf = o.zf ?? -0.74, zr = o.zr ?? 0.76;
    this.wheel('Wheel_FL', xf, zf, f, o.wf || 0.32, c1, c2, st, o.glow).wheel('Wheel_FR', -xf, zf, f, o.wf || 0.32, c1, c2, st, o.glow);
    this.wheel('Wheel_RL', xr, zr, r, o.wr || 0.42, c1, c2, st, o.glow).wheel('Wheel_RR', -xr, zr, r, o.wr || 0.42, c1, c2, st, o.glow);
    this.add(DARK(), cyl(0.05, 0.05, xf * 2 - 0.2, 0, f, zf, 'x'), cyl(0.06, 0.06, xr * 2 - 0.2, 0, r, zr, 'x')); return this;
  }
  // 의자 · 핸들 · 바닥
  cockpit(seat, trim) {
    this.add(M('Kart_Seat', seat, { r: 0.55 }), loft([[0.0, 0.2, 0.42, 0.5, 0.6], [0.04, 0.26, 0.4, 0.55, 0.6], [0.4, 0.27, 0.4, 0.56, 0.6], [0.48, 0.24, 0.42, 0.54, 0.6]], 20, 4), new THREE.CapsuleGeometry(0.2, 0.28, 6, 16).scale(1.25, 1, 0.5).rotateX(0.22).translate(0, 0.78, 0.5));
    this.add(M('Kart_Accent', trim), new THREE.TorusGeometry(0.235, 0.035, 8, 22, PI).scale(1.1, 1.35, 1).rotateX(0.22).translate(0, 0.82, 0.5));
    const col = mesh(cyl(0.03, 0.035, 0.34, 0, 0, 0, 'z').rotateX(-0.55).translate(0, 0.8, -0.32), BLACK()); col.name = 'Column'; this.root.add(col);
    const S = new THREE.Group(); S.name = 'Steering_Wheel'; const tl = g => g.rotateX(-0.5).translate(0, 0.9, -0.17);
    S.add(mesh(tl(new THREE.TorusGeometry(0.155, 0.032, 8, 24)), BLACK()), mesh(tl(sph(0.055, 0, 0, 0, 1, 1, 0.6)), M('Kart_Accent', trim)), mesh(tl(new THREE.BoxGeometry(0.28, 0.035, 0.025)), CHROME())); this.root.add(S); return this;
  }
  // 만화 눈: 위 눈꺼풀 각도로 표정
  eyes(x, y, z, r, iris, lid, ang = 0.35, yaw = 0.35) {
    for (const s of [-1, 1]) {
      const T = g => g.rotateY(-s * yaw).translate(s * x, y, z);
      this.add(WHITE(), T(sph(r, 0, 0, 0, 1, 1.12, 0.62))); this.add(M('Iris', iris, { r: 0.3 }), T(sph(r * 0.62, -s * r * 0.12, -r * 0.05, -r * 0.34, 1, 1.1, 0.5)));
      this.add(PUPIL(), T(sph(r * 0.4, -s * r * 0.14, -r * 0.05, -r * 0.52, 1, 1.15, 0.45))); this.add(WHITE(), T(sph(r * 0.15, -s * r * 0.02, r * 0.18, -r * 0.7)));
      if (lid) this.add(M('Kart_Primary', lid), T(new THREE.SphereGeometry(r * 1.1, 18, 10, 0, PI * 2, 0, PI * 0.36).scale(1, 1.12, 0.72).rotateZ(-s * ang)));
    } return this;
  }
  boost(x, y, z, c, ring) { for (const s of x ? [-1, 1] : [0]) { this.add(CHROME(), new THREE.CylinderGeometry(0.12, 0.09, 0.26, 18, 1, true).rotateX(PI / 2).translate(s * x, y, z)); this.add(M('Kart_Accent', ring), new THREE.TorusGeometry(0.12, 0.028, 8, 20).translate(s * x, y, z + 0.13)); this.add(M('Kart_Glow', c, { glow: true, ei: 2.2 }), new THREE.CircleGeometry(0.105, 18).translate(s * x, y, z + 0.08)); } return this; }
  lamps(x, y, z) { this.both(M('Kart_Light', '#fff3c4', { r: 0.12 }), sph(0.075, x, y, z, 1, 0.8, 0.6)); return this; }
}

// ---------------------------------------------------------------- 카트별 모양
const DEF = {
  // 크리스퍼 커터: 뒤에 벌어진 가위 날, 보닛에 이중나선
  k21(k) {
    const P = M('Kart_Primary', '#13b8c9'), S = M('Kart_Secondary', '#ffffff'), A = M('Kart_Accent', '#ff8a1f');
    k.add(P, loft([[-1.36, 0.1, 0.24, 0.32, 0.8], [-1.2, 0.3, 0.2, 0.46, 0.8], [-0.8, 0.42, 0.18, 0.68, 0.8], [-0.4, 0.46, 0.18, 0.72, 0.75], [-0.18, 0.5, 0.18, 0.5, 0.6], [0.4, 0.52, 0.18, 0.5, 0.6], [0.66, 0.48, 0.2, 0.78, 0.7], [1.05, 0.36, 0.26, 0.74, 0.8], [1.16, 0.24, 0.32, 0.62, 0.8]]));
    k.both(S, loft([[-0.42, 0.1, 0.2, 0.4, 0.7], [-0.2, 0.16, 0.18, 0.5, 0.7], [0.3, 0.17, 0.18, 0.54, 0.7], [0.5, 0.1, 0.24, 0.48, 0.7]], 18, 6, 0.62)).both(A, tube([[0.62, 0.55, -0.36], [0.64, 0.57, 0.05], [0.6, 0.54, 0.44]], 0.03));
    for (const p of [0, PI]) k.add(p ? A : S, tube([...Array(13)].map((_, i) => { const t = i / 12, a = t * PI * 3 + p; return [Math.cos(a) * 0.13, 0.69 + Math.sin(a) * 0.05 + (t < 0.3 ? (t - 0.3) * 0.42 : 0), -1.08 + t * 0.7]; }), 0.026, 40, 7));
    for (let i = 0; i < 6; i++) k.add(CHROME(), new THREE.BoxGeometry(0.2, 0.02, 0.025).translate(0, 0.72 - Math.max(0, 0.32 - i * 0.18) * 0.38, -1.0 + i * 0.115));
    // 앞 날개 (칼날)
    k.both(CHROME(), plate([[0, 0], [0.86, 0.1], [0.92, 0.2], [0, 0.26]], 0.035, false).rotateX(PI / 2).translate(0.12, 0.24, -1.42)).both(A, sph(0.07, 0.98, 0.24, -1.27));
    // 가위: 날 + 손잡이 고리
    for (const s of [-1, 1]) {
      const T = g => g.rotateZ(-s * 0.62).translate(s * 0.05, 0.98, 1.0);
      k.add(CHROME(), T(plate([[-0.06, -0.1], [0.08, -0.1], [0.11, 0.45], [0.02, 1.0], [-0.05, 0.5]], 0.05, false))); k.add(A, T(new THREE.TorusGeometry(0.15, 0.045, 10, 22).scale(0.85, 1.2, 1).translate(0, -0.27, 0)));
    }
    k.add(S, sph(0.075, 0, 0.98, 0.95), cyl(0.05, 0.06, 0.3, 0, 0.84, 1.0)); k.add(A, sph(0.04, 0, 0.98, 0.88));
    k.both(S, loft([[-1.12, 0.1, 0.62, 0.7, 0.8], [-0.95, 0.17, 0.72, 0.8, 0.8], [-0.6, 0.17, 0.74, 0.81, 0.8], [-0.36, 0.1, 0.6, 0.68, 0.8]], 16, 5, 0.86));
    return k.eyes(0.22, 0.6, -0.98, 0.135, '#ff8a1f', '#13b8c9', 0.4).cockpit('#2d3445', '#ff8a1f').boost(0.26, 0.52, 1.14, '#7df3ff', '#ff8a1f').wheels('#ffffff', '#ff8a1f', 0);
  },
  // 티라노: 벌린 턱이 앞머리, 등 돌기와 꼬리
  k22(k) {
    const P = M('Kart_Primary', '#4fae3a'), S = M('Kart_Secondary', '#ffe9b0'), A = M('Kart_Accent', '#ff5a2f'), T = M('Tooth', '#fffdf0', { r: 0.3 });
    k.add(P, loft([[-1.42, 0.2, 0.5, 0.62, 0.7], [-1.3, 0.32, 0.46, 0.76, 0.7], [-1.0, 0.4, 0.46, 0.86, 0.75], [-0.62, 0.46, 0.4, 0.94, 0.8], [-0.3, 0.48, 0.2, 0.66, 0.7], [0.1, 0.52, 0.18, 0.5, 0.6], [0.45, 0.52, 0.18, 0.52, 0.6], [0.7, 0.46, 0.2, 0.86, 0.8], [1.05, 0.34, 0.3, 0.84, 0.85], [1.2, 0.22, 0.4, 0.72, 0.9]]));
    k.add(S, loft([[-1.34, 0.16, 0.16, 0.22, 0.7], [-1.2, 0.3, 0.13, 0.26, 0.7], [-0.8, 0.38, 0.13, 0.3, 0.7], [-0.4, 0.4, 0.15, 0.34, 0.7]]), loft([[-0.3, 0.54, 0.16, 0.26, 0.6], [0.5, 0.56, 0.16, 0.26, 0.6]], 20, 3));
    k.add(M('Mouth', '#8f2038', { r: 0.5 }), loft([[-1.24, 0.2, 0.25, 0.48, 0.7], [-0.7, 0.36, 0.26, 0.5, 0.7], [-0.5, 0.36, 0.28, 0.5, 0.7]], 20, 4)); k.add(M('Tongue', '#ff7f8f', { r: 0.5 }), sph(0.2, 0, 0.27, -1.05, 0.8, 0.3, 1.3));
    for (let i = 0; i < 9; i++) { const a = -1.15 + i * 0.2875, x = Math.sin(a) * 0.33, z = -1.02 - Math.cos(a) * 0.33; k.add(T, new THREE.ConeGeometry(0.05, 0.15, 8).rotateX(PI).translate(x, 0.44, z), new THREE.ConeGeometry(0.045, 0.12, 8).translate(x * 0.9, 0.29, z + 0.04)); }
    k.add(PUPIL(), sph(0.03, 0.09, 0.68, -1.4), sph(0.03, -0.09, 0.68, -1.4));
    for (let i = 0; i < 4; i++) k.add(A, new THREE.ConeGeometry(0.09 + i * 0.012, 0.2 + i * 0.03, 4).scale(0.45, 1, 1).translate(0, 0.98 - i * 0.02 - (i === 3 ? 0.03 : 0), 0.72 + i * 0.16));
    k.add(P, taper([[0, 0.62, 1.1], [0, 0.7, 1.4], [0.08, 0.95, 1.62], [0.16, 1.25, 1.66]], 0.24, 0.03, 18, 12)); for (let i = 0; i < 4; i++) k.add(A, new THREE.ConeGeometry(0.06, 0.15, 4).scale(0.45, 1, 1).rotateX(0.5 + i * 0.28).translate(i * 0.035, 0.93 + i * 0.1 + (i > 1 ? 0.06 : 0), 1.3 + i * 0.13));
    k.both(P, taper([[0.4, 0.62, -0.42], [0.6, 0.6, -0.55], [0.62, 0.48, -0.72]], 0.075, 0.05, 12, 10)); for (const j of [-0.05, 0.05]) k.both(T, new THREE.ConeGeometry(0.03, 0.09, 6).rotateX(PI).translate(0.62 + j, 0.42, -0.75));
    k.both(A, plate([[-0.3, 0], [0.3, 0], [0.26, 0.1], [0, 0.17], [-0.26, 0.1]], 0.3, true).rotateY(PI / 2).translate(0.95, 0.9, 0.76)).both(S, sph(0.055, 0.4, 0.62, -0.18), sph(0.07, 0.44, 0.66, 0.8), sph(0.045, 0.4, 0.78, 0.92));
    return k.eyes(0.27, 0.88, -0.86, 0.13, '#ffb01f', '#4fae3a', 0.5, 0.6).cockpit('#4a2f22', '#ff5a2f').boost(0.27, 0.5, 1.2, '#ffb87d', '#ff5a2f').wheels('#ffe9b0', '#ff5a2f', 2, { r: 0.48, wr: 0.48, f: 0.36, xf: 0.88 });
  },
  // 만타: 넓고 얇은 날개 몸통, 긴 꼬리
  k23(k) {
    const P = M('Kart_Primary', '#4a5bff'), S = M('Kart_Secondary', '#e8f2ff'), A = M('Kart_Accent', '#ff6fd0'), G = M('Kart_Glow', '#7fe9ff', { glow: true, ei: 1.8 });
    k.add(P, loft([[-1.32, 0.34, 0.3, 0.42, 0.9], [-1.1, 0.46, 0.24, 0.6, 0.85], [-0.7, 0.5, 0.2, 0.74, 0.85], [-0.36, 0.5, 0.18, 0.66, 0.8], [-0.1, 0.5, 0.18, 0.5, 0.65], [0.42, 0.5, 0.18, 0.5, 0.65], [0.68, 0.44, 0.2, 0.76, 0.8], [1.0, 0.28, 0.3, 0.7, 0.9], [1.14, 0.16, 0.38, 0.62, 0.9]]));
    // 가슴지느러미 날개
    const wing = plate([[0.3, -0.55], [0.75, -0.62], [1.2, -0.3], [1.52, 0.35], [1.2, 0.22], [0.8, 0.45], [0.35, 0.7]], 0.05).rotateX(PI / 2);
    { const a = wing.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i); a.setY(i, a.getY(i) + 0.76 + Math.max(0, x - 0.35) ** 1.5 * 0.34 + (x < 0.7 ? (x - 0.7) * 0.45 : 0)); } wing.computeVertexNormals(); }
    k.both(P, wing); for (const [x, z] of [[0.72, -0.3], [0.95, -0.12], [1.18, 0.08], [0.8, 0.12]]) k.both(G, sph(0.05, x, 0.83 + Math.max(0, x - 0.35) ** 1.5 * 0.34, z, 1, 0.3, 1.6, 10));
    k.both(A, taper([[0.36, 0.42, -1.22], [0.46, 0.44, -1.5], [0.34, 0.4, -1.72]], 0.1, 0.045, 14, 10)).add(S, loft([[-1.26, 0.3, 0.2, 0.3, 0.8], [-0.7, 0.42, 0.16, 0.26, 0.7], [0.6, 0.46, 0.16, 0.26, 0.7], [1.0, 0.24, 0.24, 0.34, 0.8]], 22, 5));
    k.add(P, taper([[0, 0.6, 1.06], [0, 0.72, 1.45], [0, 1.0, 1.85], [0, 1.34, 2.0]], 0.13, 0.02, 22, 10)); k.add(G, sph(0.075, 0, 1.38, 2.01)); k.add(A, plate([[0, 0], [0.36, 0.02], [0.3, 0.3], [0.12, 0.42]], 0.05).rotateY(-PI / 2).translate(0, 0.72, 0.74));
    for (let i = 0; i < 3; i++) k.both(M('Gill', '#2a36c0'), new THREE.CapsuleGeometry(0.018, 0.12, 4, 8).rotateZ(PI / 2 - 0.5).translate(0.42, 0.64 - i * 0.012, -0.62 + i * 0.1));
    return k.eyes(0.4, 0.62, -1.0, 0.12, '#ff6fd0', '#4a5bff', 0.25, 0.75).cockpit('#2a2f5a', '#ff6fd0').boost(0.24, 0.5, 1.1, '#7fe9ff', '#ff6fd0').wheels('#e8f2ff', '#ff6fd0', 1);
  },
  // 킬러 비: 줄무늬 배(뒤 엔진), 투명 날개, 침
  k24(k) {
    const P = M('Kart_Primary', '#ffc81f'), B = M('Kart_Secondary', '#2a2438'), A = M('Kart_Accent', '#ff7a1f'), W = M('Kart_Glass', '#d8f6ff', { r: 0.05, op: 0.55, side: THREE.DoubleSide });
    k.add(P, loft([[-1.36, 0.14, 0.26, 0.4, 0.9], [-1.2, 0.34, 0.2, 0.6, 0.9], [-0.85, 0.46, 0.18, 0.78, 0.9], [-0.5, 0.45, 0.18, 0.76, 0.85], [-0.2, 0.46, 0.18, 0.5, 0.65], [0.45, 0.46, 0.18, 0.5, 0.65], [0.62, 0.4, 0.2, 0.64, 0.8]]));
    // 배: 노랑·검정 마디
    const R = [0.36, 0.44, 0.46, 0.42, 0.33, 0.2]; for (let i = 0; i < 6; i++) k.add(i % 2 ? B : P, sph(R[i], 0, 0.78 + i * 0.03, 0.72 + i * 0.17, 1, 0.92, 0.42, 22));
    k.add(CHROME(), new THREE.ConeGeometry(0.07, 0.34, 10).rotateX(PI / 2).translate(0, 0.94, 1.84)); k.add(B, loft([[-1.0, 0.475, 0.3, 0.6, 0.85], [-0.86, 0.485, 0.3, 0.6, 0.85]], 24, 2));
    for (const [l, a, z, r] of [[1.0, 0.5, 0.72, 0.25], [0.72, 0.18, 0.95, 0.0]]) { const g = plate([[0, 0], [0.3, 0.22], [0.8, 0.26], [1, 0.05], [0.75, -0.14], [0.3, -0.12]], 0.02).scale(l, l, 1).rotateX(-PI / 2 + r).rotateZ(a).translate(0.22, 1.12, z); k.both(W, g); k.both(A, tube([[0.22, 1.12, z], [0.22 + l * 0.42, 1.12 + l * Math.sin(a) * 0.5, z - 0.12], [0.2 + l * 0.86, 1.12 + l * Math.sin(a) * 0.95, z - 0.1]], 0.022)); }
    k.both(B, tube([[0.16, 0.72, -0.98], [0.26, 0.98, -1.16], [0.4, 1.06, -1.36]], 0.024)).both(A, sph(0.07, 0.41, 1.06, -1.38));
    k.both(B, loft([[-0.35, 0.1, 0.2, 0.42, 0.8], [0.0, 0.15, 0.18, 0.5, 0.8], [0.4, 0.1, 0.2, 0.44, 0.8]], 18, 5, 0.6)).both(P, sph(0.2, 0.9, 0.72, -0.74, 0.95, 0.45, 1.25), sph(0.22, 0.95, 0.88, 0.76, 1, 0.4, 1.3));
    k.add(B, tube([[-0.13, 0.42, -1.33], [0, 0.37, -1.37], [0.13, 0.42, -1.33]], 0.018));
    return k.eyes(0.24, 0.64, -1.06, 0.16, '#ff7a1f', '#ffc81f', 0.42, 0.45).cockpit('#2a2438', '#ff7a1f').boost(0.3, 0.46, 1.1, '#ffe27a', '#ff7a1f').wheels('#ffc81f', '#2a2438', 2);
  },
  // 삼엽충: 겹겹이 마디 등갑
  k25(k) {
    const P = M('Kart_Primary', '#c8743a'), S = M('Kart_Secondary', '#ffdf9a'), A = M('Kart_Accent', '#12a89a'), D = M('Shell_Dark', '#8a4420');
    k.add(P, loft([[-1.34, 0.3, 0.2, 0.36, 0.8], [-1.16, 0.6, 0.18, 0.54, 0.9], [-0.86, 0.72, 0.18, 0.66, 0.95], [-0.52, 0.66, 0.2, 0.68, 0.9], [-0.28, 0.54, 0.18, 0.54, 0.7], [0.42, 0.52, 0.18, 0.5, 0.65], [0.62, 0.44, 0.2, 0.68, 0.8], [1.0, 0.34, 0.26, 0.62, 0.9]]));
    k.add(S, tube([[-0.74, 0.3, -0.72], [-0.6, 0.27, -1.16], [0, 0.25, -1.42], [0.6, 0.27, -1.16], [0.74, 0.3, -0.72]], 0.055, 34, 9)); k.add(D, sph(0.2, 0, 0.67, -0.82, 1, 0.5, 1.5));
    // 등갑 마디: 가운데 고리 + 양옆 갈비
    for (let i = 0; i < 6; i++) { const z = 0.62 + i * 0.13, r = 0.5 - i * 0.045, y = 0.5 - i * 0.012; k.add(i % 2 ? S : P, new THREE.TorusGeometry(r, 0.085, 10, 26, PI).scale(1, 0.92, 1).translate(0, y, z)); k.both(i % 2 ? A : D, new THREE.ConeGeometry(0.05, 0.2, 8).rotateZ(-1.9).translate(r + 0.08, y - 0.02, z)); }
    k.add(P, sph(0.3, 0, 0.52, 1.32, 1, 0.8, 0.7)); k.both(D, taper([[0.12, 0.5, 1.42], [0.3, 0.52, 1.66], [0.34, 0.66, 1.86]], 0.05, 0.012, 12, 8));
    k.both(S, tube([[0.3, 0.42, -1.24], [0.5, 0.62, -1.6], [0.86, 0.78, -1.72]], 0.022)).both(A, sph(0.05, 0.87, 0.78, -1.72));
    k.both(P, loft([[-1.0, 0.1, 0.66, 0.74, 0.9], [-0.74, 0.2, 0.74, 0.84, 0.9], [-0.44, 0.1, 0.66, 0.74, 0.9]], 16, 6, 0.9)).both(A, sph(0.045, 0.58, 0.62, -0.5), sph(0.04, 0.46, 0.68, -0.4));
    // 겹눈
    for (const s of [-1, 1]) for (let a = 0; a < 9; a++) k.add(A, sph(0.032, s * (0.44 + Math.sin(a * 0.7) * 0.02), 0.78 + (a % 3) * 0.035, -0.76 + Math.floor(a / 3) * 0.05, 1, 1, 1, 8));
    return k.eyes(0.3, 0.6, -1.06, 0.125, '#12a89a', '#c8743a', 0.2, 0.4).cockpit('#3a2a22', '#12a89a').boost(0.24, 0.42, 1.44, '#7dffe8', '#12a89a').wheels('#ffdf9a', '#12a89a', 1, { r: 0.45 });
  },
  // 오로라 드래곤: 뿔·수염·접은 날개·비늘 등줄기·꼬리
  k26(k) {
    const P = M('Kart_Primary', '#17c9b8'), S = M('Kart_Secondary', '#f6f0ff'), A = M('Kart_Accent', '#c04fff'), G = M('Kart_Glow', '#7fffd8', { glow: true, ei: 2 }), G2 = M('Aura_Glow', '#ff8af0', { glow: true, ei: 1.8 }), Y = M('Horn', '#ffd86a', { r: 0.2, m: 0.7 });
    k.add(P, loft([[-1.6, 0.16, 0.36, 0.5, 0.8], [-1.46, 0.27, 0.32, 0.6, 0.8], [-1.2, 0.3, 0.3, 0.68, 0.8], [-0.9, 0.42, 0.24, 0.84, 0.85], [-0.6, 0.46, 0.18, 0.84, 0.85], [-0.28, 0.48, 0.16, 0.56, 0.7], [0.1, 0.52, 0.16, 0.5, 0.6], [0.44, 0.52, 0.16, 0.52, 0.6], [0.7, 0.48, 0.18, 0.88, 0.8], [1.05, 0.34, 0.26, 0.84, 0.85], [1.18, 0.2, 0.36, 0.72, 0.9]]));
    k.add(S, loft([[-1.52, 0.18, 0.26, 0.36, 0.8], [-1.1, 0.3, 0.2, 0.32, 0.8], [-0.5, 0.42, 0.14, 0.26, 0.7], [0.6, 0.48, 0.14, 0.26, 0.7], [1.0, 0.3, 0.2, 0.34, 0.8]], 22, 5));
    k.both(PUPIL(), sph(0.026, 0.09, 0.56, -1.585)).both(Y, taper([[0.24, 0.84, -0.66], [0.36, 1.04, -0.5], [0.5, 1.2, -0.2], [0.5, 1.34, 0.02]], 0.085, 0.012, 18, 10), taper([[0.34, 0.74, -0.6], [0.52, 0.8, -0.44], [0.66, 0.84, -0.2]], 0.055, 0.01, 12, 8));
    k.both(G2, taper([[0.2, 0.46, -1.5], [0.46, 0.4, -1.62], [0.7, 0.54, -1.46], [0.92, 0.74, -1.34]], 0.03, 0.008, 20, 7));
    for (let i = 0; i < 5; i++) { const z = [-0.72, -0.5, 0.74, 0.94, 1.12][i]; k.add(i % 2 ? G2 : G, plate([[-0.1, 0], [0.12, 0], [0.16, 0.14], [0.26, 0.3], [0.02, 0.2]], 0.03).rotateY(-PI / 2).translate(0, [0.84, 0.76, 0.86, 0.85, 0.74][i], z)); }
    // 날개: 뼈대 3줄 + 막
    const mem = plate([[0, 0], [0.42, 0.5], [0.95, 0.86], [0.88, 0.42], [0.98, 0.14], [0.66, 0.06], [0.62, -0.18], [0.3, -0.08]], 0.03); k.both(A, mem.clone().rotateY(-0.55).rotateX(-0.25).translate(0.34, 0.8, 0.82));
    for (const e of [[0.95, 0.86], [0.98, 0.14], [0.62, -0.18]]) k.both(P, tube([[0, 0, 0.0], [e[0] * 0.5, e[1] * 0.5 + 0.08, 0.02], [e[0], e[1], 0]], 0.032).rotateY(-0.55).rotateX(-0.25).translate(0.34, 0.8, 0.8));
    k.add(P, taper([[0, 0.64, 1.08], [0, 0.66, 1.45], [0.1, 0.9, 1.78], [-0.02, 1.2, 1.92]], 0.18, 0.04, 22, 12)); k.add(G, plate([[0, 0], [0.16, 0.18], [0.06, 0.44], [0, 0.3], [-0.06, 0.44], [-0.16, 0.18]], 0.04).translate(-0.02, 1.18, 1.93));
    for (let i = 0; i < 3; i++) k.both(i % 2 ? A : S, sph(0.16 - i * 0.02, 0.5, 0.42, -0.1 + i * 0.24, 0.5, 0.8, 0.9, 12)); k.both(S, sph(0.2, 0.92, 0.72, -0.74, 0.95, 0.42, 1.3)).both(A, sph(0.24, 0.96, 0.92, 0.76, 1, 0.38, 1.3));
    return k.eyes(0.27, 0.74, -1.02, 0.125, '#ffd21f', '#17c9b8', 0.55, 0.5).cockpit('#2a1f4a', '#c04fff').boost(0.27, 0.5, 1.18, '#ff9af0', '#ffd86a').wheels('#f6f0ff', '#c04fff', 0, { r: 0.46, glow: '#7fffd8' });
  },
  // 제로 싱귤래리티: 고리 바퀴 + 뒤쪽 검은 구슬과 빛 원반
  k27(k) {
    const P = M('Kart_Primary', '#f2f5ff'), S = M('Kart_Secondary', '#23264a'), A = M('Kart_Accent', '#7a3fff'), G = M('Kart_Glow', '#3fd8ff', { glow: true, ei: 2.2 }), O = M('Disk_Glow', '#ffa83f', { glow: true, ei: 2 });
    k.add(P, loft([[-1.62, 0.06, 0.26, 0.31, 0.9], [-1.35, 0.26, 0.22, 0.42, 0.85], [-0.95, 0.38, 0.18, 0.58, 0.8], [-0.5, 0.44, 0.16, 0.7, 0.75], [-0.2, 0.46, 0.16, 0.5, 0.6], [0.44, 0.48, 0.16, 0.5, 0.6], [0.64, 0.42, 0.18, 0.7, 0.7], [0.92, 0.3, 0.24, 0.5, 0.8], [1.02, 0.2, 0.28, 0.46, 0.8]]));
    k.both(S, plate([[0, -0.95], [0.34, -0.5], [0.42, 0.5], [0.3, 0.86], [0, 0.7]], 0.12, false, 0.04).rotateX(PI / 2).translate(0.36, 0.28, 0.02)).both(G, tube([[0.4, 0.37, -0.92], [0.74, 0.37, -0.48], [0.82, 0.37, 0.48], [0.7, 0.37, 0.84]], 0.022, 26, 7));
    k.add(S, plate([[-0.16, 0], [0.16, 0], [0.1, 0.72], [0, 0.96], [-0.1, 0.72]], 0.02, false, 0.012).rotateX(-PI / 2 - 0.27).translate(0, 0.71, -0.42)); k.add(G, tube([[0, 0.72, -0.5], [0, 0.6, -0.94], [0, 0.45, -1.34]], 0.02));
    // 특이점
    k.add(M('Void', '#07060f', { r: 0.1 }), sph(0.27, 0, 1.0, 0.98, 1, 1, 1, 24)); const disk = (r, w, m, rx, rz) => k.add(m, new THREE.TorusGeometry(r, w, 8, 44).scale(1, 1, 0.35).rotateX(PI / 2 + rx).rotateZ(rz).translate(0, 1.0, 0.98));
    disk(0.42, 0.055, O, 0.32, 0.14); disk(0.53, 0.026, G, 0.32, 0.14); disk(0.32, 0.018, M('White_Glow', '#ffffff', { glow: true }), PI / 2 - 0.1, 0); k.both(A, taper([[0.36, 0.5, 0.74], [0.6, 0.72, 0.98], [0.56, 1.04, 1.2]], 0.075, 0.03, 16, 9)).both(P, plate([[0, 0], [0.34, 0.06], [0.4, 0.3], [0.1, 0.52]], 0.05).rotateY(PI / 2).translate(0.6, 1.0, 1.4));
    k.both(A, loft([[-1.05, 0.05, 0.72, 0.77, 0.8], [-0.78, 0.13, 0.76, 0.82, 0.8], [-0.44, 0.05, 0.66, 0.72, 0.8]], 14, 5, 0.9));
    // 불빛 눈 (가늘고 날카롭게)
    k.both(S, plate([[0.05, 0], [0.33, 0.09], [0.34, 0.2], [0.05, 0.1]], 0.02, false).rotateX(-0.9).translate(0.02, 0.5, -1.12)).both(G, plate([[0.09, 0.03], [0.3, 0.1], [0.3, 0.16], [0.09, 0.085]], 0.03, false, 0.006).rotateX(-0.9).translate(0.02, 0.515, -1.13));
    return k.cockpit('#23264a', '#7a3fff').boost(0.3, 0.42, 1.0, '#ffd0a0', '#7a3fff').wheels('#3fd8ff', '#7a3fff', 3, { f: 0.38, r: 0.46, glow: '#3fd8ff', wf: 0.26, wr: 0.32 });
  },
  // 피닉스: 불꽃 깃 날개·부리·꽁지깃
  k28(k) {
    const P = M('Kart_Primary', '#ff3f4f'), S = M('Kart_Secondary', '#ffd23f'), A = M('Kart_Accent', '#ff8a1f'), G = M('Kart_Glow', '#fff0a0', { glow: true, ei: 1.8 }), F = M('Flame_Glow', '#ffb01f', { glow: '#ff7a1f', ei: 1.2 }), F2 = M('Flame_Glow2', '#ff5f6f', { glow: '#ff2f4f', ei: 1.0 });
    k.add(P, loft([[-1.3, 0.2, 0.28, 0.56, 0.95], [-1.14, 0.36, 0.22, 0.74, 0.95], [-0.82, 0.45, 0.18, 0.84, 0.95], [-0.5, 0.46, 0.17, 0.78, 0.9], [-0.22, 0.5, 0.16, 0.5, 0.65], [0.44, 0.52, 0.16, 0.5, 0.65], [0.68, 0.48, 0.18, 0.86, 0.85], [1.02, 0.34, 0.26, 0.82, 0.9], [1.16, 0.2, 0.36, 0.7, 0.9]]));
    k.add(S, loft([[-1.68, 0.025, 0.3, 0.34, 0.9], [-1.5, 0.12, 0.33, 0.46, 0.9], [-1.3, 0.21, 0.36, 0.55, 0.9], [-1.16, 0.22, 0.36, 0.56, 0.9]], 18, 5), loft([[-1.2, 0.3, 0.17, 0.28, 0.8], [-0.4, 0.46, 0.14, 0.25, 0.7], [0.6, 0.5, 0.14, 0.25, 0.7], [1.0, 0.3, 0.2, 0.32, 0.8]], 22, 5));
    const fe = (l, w) => plate([[0, -w * 0.4], [l * 0.45, -w], [l, -w * 0.1], [l * 0.55, w * 0.75], [0.02, w * 0.5]], 0.035);
    // 날개 깃: 뿌리에서 부채꼴로
    [[1.2, 0.62, F2, 0], [1.16, 0.36, P, 0.03], [1.04, 0.1, A, 0.06], [0.88, -0.14, F, 0.09], [0.66, -0.36, S, 0.12]].forEach(([l, a, m, z]) => k.both(m, fe(l, 0.13).rotateZ(a + 0.35).rotateY(-0.62).translate(0.36, 0.86, 0.78 + z)));
    k.both(S, sph(0.17, 0.4, 0.88, 0.82, 1, 1, 1.1));
    // 볏과 꽁지
    [[0.52, 1.9, F], [0.44, 2.25, F2], [0.36, 2.6, S]].forEach(([l, a, m]) => k.add(m, fe(l, 0.085).rotateZ(a - PI / 2 - 0.35).rotateY(-PI / 2).translate(0, 0.8, -0.72 + (a - 1.9) * 0.24)));
    for (const [x, r, l, m] of [[0, 0, 0.95, F], [0.16, 0.32, 0.86, F2], [0.3, 0.62, 0.72, S]]) { const t = fe(l, 0.11).rotateY(-PI / 2).rotateX(-0.45).rotateY(r).translate(x, 0.6, 1.08); x ? k.both(m, t) : k.add(m, t); }
    k.both(G, sph(0.06, x_(0.36), 0.46, -0.1), sph(0.05, 0.53, 0.44, 0.14), sph(0.04, 0.53, 0.42, 0.34)).both(S, sph(0.21, 0.92, 0.72, -0.74, 0.95, 0.42, 1.3)).both(A, sph(0.24, 0.96, 0.92, 0.76, 1, 0.38, 1.3));
    return k.eyes(0.29, 0.7, -0.98, 0.135, '#ff8a1f', '#ff3f4f', 0.55, 0.55).cockpit('#5a1424', '#ffd23f').boost(0.28, 0.5, 1.16, '#fff0a0', '#ffd23f').wheels('#ffd23f', '#ff3f4f', 2, { r: 0.46, glow: '#fff0a0' });
  },
};
const x_ = v => v + 0.17;
const seat = { Seat_Cushion: [0, 0.6, 0.24], Steering_Wheel: [0, 0.9, -0.17] };
const bl = (x, y, z) => ({ ...seat, Booster_L_Glow: [x, y, z], Booster_R_Glow: [-x, y, z] });
export const KMETA2 = { k21: bl(0.26, 0.52, 1.27), k22: bl(0.27, 0.5, 1.33), k23: bl(0.24, 0.5, 1.23), k24: bl(0.3, 0.46, 1.23), k25: bl(0.24, 0.42, 1.57), k26: bl(0.27, 0.5, 1.31), k27: bl(0.3, 0.42, 1.13), k28: bl(0.28, 0.5, 1.29) };
export const hasModel = id => !!DEF[id];
export function buildKart(id) { const k = DEF[id](new Kit()); k.root.name = id; k.root.updateMatrixWorld(true); return k.root; }
