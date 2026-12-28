/* 3D 화면: 만화풍 인형뽑기 기계, 집게, 조이스틱, 정면·좌우로 도는 시점 */
(function () {
'use strict';
const T3 = window.THREE, R = window.BC_DOLLS, D = window.BC_DATA, P = window.BC_PHYS; const V = {}; const PI = Math.PI;
const INK = 0x3a2230; const lin = (c) => new T3.Color(c).convertSRGBToLinear(); const tm = (c, o = {}) => new T3.MeshToonMaterial({ color: lin(c), gradientMap: R.grad(), ...o }); const bm = (c, o = {}) => new T3.MeshBasicMaterial({ color: lin(c), ...o }); const line = (w = 0.035) => R.line(w, INK, 1);
const M3 = (g, c, o = {}) => { const q = new T3.Group(), m = new T3.Mesh(g, c.isMaterial ? c : tm(c)); m.castShadow = o.cast !== false; m.receiveShadow = o.recv !== false; q.add(m); if (o.line !== 0) q.add(new T3.Mesh(g, line(o.line))); if (o.at) q.position.set(...o.at); return q; };
const LA = lin(0xfff2a8), LB = lin(0xff5f95), LC = lin(0xff9a2e); const rbox = (a, b, c, r = 0.15, s = 3) => { const h = new T3.Shape(), x = a / 2 - r, y = b / 2 - r; h.absarc(x, y, r, 0, PI / 2); h.absarc(-x, y, r, PI / 2, PI); h.absarc(-x, -y, r, PI, PI * 1.5); h.absarc(x, -y, r, PI * 1.5, PI * 2); const g = new T3.ExtrudeGeometry(h, { depth: c - r * 0.8, bevelEnabled: true, bevelThickness: r * 0.4, bevelSize: r * 0.4, bevelOffset: -r * 0.4, bevelSegments: 2, curveSegments: s }); g.translate(0, 0, -(c - r * 0.8) / 2); return g; };
const lathe = (p, n = 24) => new T3.LatheGeometry((p[0][1] > p[p.length - 1][1] ? p.slice().reverse() : p).map((q) => new T3.Vector2(...q)), n); const cyl = (r, h, n = 24, r2 = r) => new T3.CylinderGeometry(r2, r, h, n), sph = (r, a = 20, b = 14) => new T3.SphereGeometry(r, a, b);
/* ── 집게 모형: {hub, fing[]} (몸 기준 좌표) ── */
V.clawModel = (c, lv = 0) => {
  const [c1, c2] = c.col, hub = new T3.Group(), L = c.len, F = []; const body = tm(c1), tr = tm(c2), ln = line(0.028);
  const add = (g, m, x = 0, y = 0, z = 0) => { const a = new T3.Mesh(g, m); a.castShadow = true; a.position.set(x, y, z); const b = new T3.Mesh(g, ln); b.position.copy(a.position); hub.add(a, b); return a; };
  add(lathe([[0, 0.42], [0.13, 0.42], [0.16, 0.34], [0.2, 0.3], [0.38, 0.24], [0.46, 0.1], [0.46, -0.16], [0.4, -0.26], [0.18, -0.32], [0, -0.32]]), body); add(new T3.TorusGeometry(0.455, 0.055, 8, 28).rotateX(PI / 2), tr, 0, 0.0); add(cyl(0.09, 0.5, 12), tr, 0, -0.5); add(sph(0.14, 14, 10), body, 0, -0.76);
  if (c.id === 'phage') add(new T3.IcosahedronGeometry(0.3, 0), tr, 0, 0.62); if (c.id === 'antibody') for (const s of [-1, 1]) { const m = add(cyl(0.075, 0.5, 10), tr, s * 0.2, 0.55); m.rotation.z = -s * 0.7; hub.children[hub.children.length - 1].rotation.z = -s * 0.7; }
  const PT = [[0, 0], [0.64 * L, -0.6 * L], [0.6 * L, -1.2 * L], [-0.06, -1.74 * L]]; const cv = new T3.CatmullRomCurve3([[0, 0.02], [0.36 * L, -0.2 * L], [0.66 * L, -0.62 * L], [0.63 * L, -1.16 * L], [0.32 * L, -1.52 * L]].map((q) => new T3.Vector3(q[0], q[1], 0)));
  const arm = new T3.TubeGeometry(cv, 22, 0.075, 8), n = c.fingers; const p = PT[2], q = PT[3], l = Math.hypot(q[0] - p[0], q[1] - p[1]), an = Math.atan2(q[1] - p[1], q[0] - p[0]) - PI / 2; const tip = rbox(0.09, l * 0.86, c.tip * 2, 0.045, 2); tip.translate(0, 0.04, 0);
  for (let i = 0; i < n; i++) { const a = i / n * 2 * PI + (n === 4 ? PI / 4 : PI / 2), g = new T3.Group(), k = new T3.Group(); k.rotation.y = -a; const put = (ge, m, f) => { for (const mm of [m, ln]) { const e = new T3.Mesh(ge, mm); e.castShadow = mm === m; if (f) f(e); k.add(e); } }; put(arm, body); put(tip, c.id === 'rubber' || c.id === 'antibody' || c.id === 'phage' || c.id === 'wide' ? tr : body, (e) => { e.position.set((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0); e.rotation.z = an; }); put(sph(0.115, 12, 8), tr); g.add(k); F.push(g); }
  if (lv >= 10) { const s = new T3.Mesh(new T3.TorusGeometry(0.62, 0.03, 6, 30).rotateX(PI / 2), bm(0xffe27a)); hub.add(s); hub.halo = s; }
  return { hub, F };
};
/* 아이콘용: 살짝 벌린 전체 모습 */
V.clawIcon = (c) => { const m = V.clawModel(c), g = new T3.Group(); g.add(m.hub); m.F.forEach((f, i) => { const n = c.fingers, a = i / n * 2 * PI + (n === 4 ? PI / 4 : PI / 2); f.position.set(Math.cos(a) * P.J, P.HIN, Math.sin(a) * P.J); f.quaternion.setFromAxisAngle(new T3.Vector3(-Math.sin(a), 0, Math.cos(a)), 0.4); g.add(f); }); g.position.y = 0.72; const w = new T3.Group(); w.add(g); w.rotation.y = 0.35; w.scale.setScalar(0.76); return w; };
/* ── 조이스틱 모형 ── */
V.stickModel = (s) => {
  const [a, b] = s.col, g = new T3.Group(); const m = (ge, c, x = 0, y = 0, z = 0, w = 0.025) => { const q = M3(ge, c, { line: w, at: [x, y, z] }); g.add(q); return q; }; m(cyl(0.085, 1.1, 12), '#cfd6de', 0, 0.55); m(lathe([[0.32, 0], [0.3, 0.1], [0.16, 0.2], [0.1, 0.3], [0, 0.3]], 20), b, 0, 0);
  if (s.id === 'ball') m(sph(0.34), a, 0, 1.25);
  if (s.id === 'shroom') { m(lathe([[0, 0.42], [0.2, 0.39], [0.4, 0.24], [0.46, 0.04], [0.38, -0.06], [0.14, -0.05], [0, -0.05]]), a, 0, 1.15); for (const [x, y, z] of [[0, 1.56, 0.04], [0.26, 1.42, 0.18], [-0.24, 1.42, 0.2], [0.05, 1.38, 0.34], [-0.1, 1.44, -0.28]]) m(sph(0.075, 10, 8), b, x, y, z, 0.012); }
  if (s.id === 'dna') { for (let i = 0; i < 15; i++) { const t = i / 14, an = t * PI * 2.4, x = Math.cos(an) * 0.2, z = Math.sin(an) * 0.2, y = 0.72 + t * 1.0; m(sph(0.085, 10, 8), a, x, y, z, 0.015); m(sph(0.085, 10, 8), b, -x, y, -z, 0.015); if (i % 2) { const r = m(cyl(0.03, 0.36, 6), '#ffffff', 0, y, 0, 0.008); r.rotation.set(0, -an, PI / 2); } } }
  if (s.id === 'gyro') { m(sph(0.2), a, 0, 1.25); const r1 = m(new T3.TorusGeometry(0.36, 0.045, 8, 30), b, 0, 1.25), r2 = m(new T3.TorusGeometry(0.45, 0.04, 8, 30), a, 0, 1.25); r1.rotation.x = 1.1; r2.rotation.set(0.5, 0.9, 0); g.spin = [r1, r2]; }
  if (s.id === 'laser') { m(rbox(0.5, 0.72, 0.42, 0.14), b, 0, 1.2); m(cyl(0.12, 0.12, 14), a, 0, 1.62); const e = m(cyl(0.1, 0.1, 14), a, 0, 1.28, 0.24); e.rotation.x = PI / 2; m(rbox(0.12, 0.3, 0.1, 0.04), a, 0, 1.0, 0.22); }
  if (s.id === 'crystal') { m(new T3.OctahedronGeometry(0.4, 0).scale(0.85, 1.25, 0.85), a, 0, 1.36); m(new T3.TorusGeometry(0.24, 0.06, 8, 22).rotateX(PI / 2), b, 0, 0.94); }
  return g;
};
V.stickIcon = (s) => { const g = V.stickModel(s); g.position.y = -0.85; const w = new T3.Group(); w.add(g); w.rotation.y = 0.3; w.scale.setScalar(1.25); return w; };
/* ── 그림 텍스처 ── */
const tex = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T3.CanvasTexture(c); t.encoding = T3.sRGBEncoding; t.anisotropy = 4; return t; };
const TH = { mix: ['#ffd1e3', '#ffb0cf', '#ff6f9f'], 0: ['#cdeffd', '#a5dff7', '#2f9fd0'], 1: ['#ffe1c4', '#ffcb9b', '#f0853a'], 2: ['#ddf3c7', '#c2e79f', '#62a83a'], 3: ['#e5d8fb', '#cfbbf5', '#8258cf'], 4: ['#fff0b5', '#ffe07d', '#d99a12'] };
const wall = (th) => { const [a, b, c] = TH[th]; return tex(1024, 1024, (g) => { g.fillStyle = a; g.fillRect(0, 0, 1024, 1024); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; g.fillStyle = b; for (let i = 0; i < 9; i++) { g.save(); g.translate(512, 1050); g.rotate((i - 4) * 0.36 - 0.07); g.beginPath(); g.moveTo(0, 0); g.lineTo(-95, -1500); g.lineTo(95, -1500); g.fill(); g.restore(); }
  for (let i = 0; i < 26; i++) { const x = r() * 1024, y = r() * 900, q = 18 + r() * 34, k = i % 4; g.save(); g.translate(x, y); g.rotate(r() * 6); g.globalAlpha = 0.5; g.strokeStyle = g.fillStyle = '#ffffff'; g.lineWidth = 7; g.lineCap = 'round'; if (k === 0) { g.beginPath(); g.arc(0, 0, q, 0, 7); g.stroke(); g.beginPath(); g.arc(q * 0.2, -q * 0.1, q * 0.32, 0, 7); g.fill(); } if (k === 1) { g.beginPath(); for (let t = 0; t <= 20; t++) g.lineTo((t / 10 - 1) * q * 1.7, Math.sin(t * 0.6) * q * 0.45); g.stroke(); g.beginPath(); for (let t = 0; t <= 20; t++) g.lineTo((t / 10 - 1) * q * 1.7, -Math.sin(t * 0.6) * q * 0.45); g.stroke(); } if (k === 2) { for (let t = 0; t < 6; t++) { g.rotate(PI / 3); g.beginPath(); g.moveTo(q * 0.5, 0); g.lineTo(q, 0); g.stroke(); } g.beginPath(); g.arc(0, 0, q * 0.5, 0, 7); g.stroke(); } if (k === 3) { g.beginPath(); g.moveTo(0, -q * 0.7); g.quadraticCurveTo(q * 0.15, -q * 0.15, q * 0.7, 0); g.quadraticCurveTo(q * 0.15, q * 0.15, 0, q * 0.7); g.quadraticCurveTo(-q * 0.15, q * 0.15, -q * 0.7, 0); g.quadraticCurveTo(-q * 0.15, -q * 0.15, 0, -q * 0.7); g.fill(); } g.restore(); } void c; }); };
const sign = (th) => tex(1024, 220, (g, w, h) => { const c = TH[th][2]; g.fillStyle = c; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.16)'; for (let i = -2; i < 14; i++) { g.beginPath(); g.moveTo(i * 90, h); g.lineTo(i * 90 + 45, h); g.lineTo(i * 90 + 145, 0); g.lineTo(i * 90 + 100, 0); g.fill(); } g.font = '150px "Black Han Sans",Jua,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 26; g.strokeStyle = '#3a2230'; g.strokeText('바이오 인형뽑기', w / 2, h / 2 + 8, 900); g.fillStyle = '#fff'; g.fillText('바이오 인형뽑기', w / 2, h / 2 + 8, 900); });
/* ── 장면 ── */
V.init = (canvas) => {
  const r = V.r = new T3.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); r.outputEncoding = T3.sRGBEncoding; r.shadowMap.enabled = true; r.shadowMap.type = T3.PCFSoftShadowMap; const s = V.s = new T3.Scene(); s.background = new T3.Color('#ffe9d6');
  V.cam = new T3.PerspectiveCamera(30, 1, 1, 160); s.add(new T3.HemisphereLight(0xfffaf4, 0xc4a9d2, 0.6)); const d = V.sun = new T3.DirectionalLight(0xfff2dd, 0.78); d.position.set(-3.5, 16, 8); d.target.position.set(0, 0, 0); d.castShadow = true; d.shadow.mapSize.set(1024, 1024); const sc = d.shadow.camera; sc.left = -7; sc.right = 7; sc.top = 8; sc.bottom = -7; sc.near = 2; sc.far = 30; d.shadow.bias = -0.0012; d.shadow.normalBias = 0.03; s.add(d, d.target);
  V.q = 1; V.view = 0; V.vt = 0; V.cab = new T3.Group(); s.add(V.cab); V.dg = new T3.Group(); s.add(V.dg); V.cg = new T3.Group(); s.add(V.cg); V.map = new Map(); V.th = null; V.fx = []; V.build('mix'); V.resize();
};
V.build = (th) => {
  if (V.th === th) return; V.th = th; const g = V.cab; while (g.children.length) g.remove(g.children[0]); const [a, b, c] = TH[th], W = P.W, Z = P.D, H = P.TOP + 0.7, w2 = '#fffaf3'; const add = (o) => (g.add(o), o); const box = (x, y, z, q, e, f, col, r = 0.12, l = 0.035) => add(M3(rbox(q, e, f, r), col, { at: [x, y, z], line: l })); const CH = P.CH, cx = P.CX, cz = P.CZ;
  // 바닥(ㄱ자)·출구
  const fl = tm('#ffe9cf'), pl = (x, z, q, f) => { const m = new T3.Mesh(new T3.PlaneGeometry(q, f).rotateX(-PI / 2), fl); m.position.set(x, 0, z); m.receiveShadow = true; add(m); }; pl((CH.x1 + W) / 2, 0, W - CH.x1, Z * 2); pl(cx, (CH.z0 - Z) / 2, CH.x1 - CH.x0, CH.z0 + Z);
  const hole = new T3.Mesh(new T3.BoxGeometry(CH.x1 - CH.x0, 4, CH.z1 - CH.z0), bm(0x5b3350, { side: T3.BackSide })); hole.position.set(cx, -2.02, cz); add(hole);
  const gl = bm(c, { transparent: true, opacity: 0.3, depthWrite: false, side: T3.DoubleSide }); const gw = (x, z, q, f) => { const m = new T3.Mesh(new T3.BoxGeometry(q, CH.h, f), gl); m.position.set(x, CH.h / 2, z); m.renderOrder = 3; add(m); add(M3(new T3.BoxGeometry(q + 0.06, 0.1, f + 0.06), c, { at: [x, CH.h, z], line: 0.02 })); }; gw(CH.x1 + 0.05, cz, 0.08, CH.z1 - CH.z0); gw(cx, CH.z0 - 0.05, CH.x1 - CH.x0 + 0.1, 0.08);
  // 뒷벽·옆벽
  const bw = new T3.Mesh(new T3.PlaneGeometry(W * 2, H), new T3.MeshBasicMaterial({ map: wall(th) })); bw.position.set(0, H / 2, -Z - 0.02); bw.receiveShadow = true; V.bw = add(bw); for (const m of [-1, 1]) { const q = new T3.Mesh(new T3.PlaneGeometry(Z * 2, H).rotateY(-m * PI / 2), bm(a, { transparent: true, opacity: 0.8 })); q.position.set(m * W, H / 2, 0); add(q); }
  // 기둥·받침·머리
  for (const x of [-1, 1]) for (const z of [-1, 1]) box(x * (W + 0.22), H / 2 - 0.3, z * (Z + 0.2), 0.42, H + 0.8, 0.42, w2, 0.14); V.lights = [];
  box(0, -2.1, -0.2, W * 2 + 1.1, 4, Z * 2 + 0.2, c, 0.3); box(0, -0.22, Z + 0.24, W * 2 + 0.9, 0.36, 0.44, w2); V.top = [box(0, H + 0.1, Z + 0.2, W * 2 + 0.9, 0.4, 0.44, w2), box(0, H + 0.1, -Z - 0.2, W * 2 + 0.9, 0.4, 0.44, w2), box(-W - 0.22, H + 0.1, 0, 0.42, 0.4, Z * 2, w2), box(W + 0.22, H + 0.1, 0, 0.42, 0.4, Z * 2, w2)];
  const hd = box(0, H + 1.25, Z + 0.05, W * 2 + 1, 1.9, 0.9, c, 0.45); V.top.push(hd); const sg = new T3.Mesh(new T3.PlaneGeometry(7.6, 1.63), new T3.MeshBasicMaterial({ map: sign(th) })); sg.position.set(0, H + 1.25, Z + 0.56); V.top.push(add(sg)); const bg = sph(0.13, 10, 8); for (let i = 0; i < 26; i++) { const top = i < 13, m = new T3.Mesh(bg, bm(0xfff2a8)); m.position.set(-4.3 + (i % 13) * 0.717, H + (top ? 2.12 : 0.38), Z + 0.54); add(m); V.lights.push(m); V.top.push(m); }
  // 조작대
  const pn = new T3.Group(); pn.position.set(0, -1.05, Z + 1.45); pn.rotation.x = 0.16; add(pn); const pa = (o) => (pn.add(o), o); pa(M3(rbox(W * 2 + 1, 0.55, 2.3, 0.2), w2, { line: 0.04 })); pa(M3(rbox(W * 2 + 0.5, 0.1, 1.9, 0.05), b, { at: [0, 0.29, 0], line: 0.02 })); V.stickBase = new T3.Group(); V.stickBase.position.set(-1.9, 0.32, 0.1); pa(M3(cyl(0.72, 0.12), '#4a3550', { at: [-1.9, 0.34, 0.1], line: 0.02 })); pn.add(V.stickBase); pa(M3(cyl(0.78, 0.2), '#4a3550', { at: [1.9, 0.36, 0.1], line: 0.025 })); V.btn = pa(M3(lathe([[0.6, 0], [0.6, 0.22], [0.48, 0.34], [0, 0.4]]), '#ff4b5c', { at: [1.9, 0.44, 0.1], line: 0.03 })); pa(M3(rbox(0.9, 0.12, 1.1, 0.06), '#ffcf3f', { at: [3.7, 0.36, 0.1], line: 0.025 })); pa(M3(rbox(0.5, 0.1, 0.09, 0.03), '#4a3550', { at: [3.7, 0.44, 0.1], line: 0 }));
  box(0, -3.1, Z + 0.35, W * 2 + 1.1, 3.4, 0.6, c, 0.3); box(cx, -2.9, Z + 0.72, 2.6, 1.9, 0.2, w2, 0.25); box(cx, -2.95, Z + 0.84, 2.1, 1.35, 0.12, '#5b3350', 0.18, 0.02);
  // 오락실 바닥과 뒤
  const f2 = new T3.Mesh(new T3.PlaneGeometry(80, 60).rotateX(-PI / 2), tm('#e3b896')); f2.position.y = -4.6; add(f2); const bk = new T3.Mesh(new T3.PlaneGeometry(90, 50), new T3.MeshBasicMaterial({ map: tex(512, 256, (g2, w, h) => { const k = g2.createLinearGradient(0, 0, 0, h); k.addColorStop(0, '#ffe3cf'); k.addColorStop(1, '#ffd0c2'); g2.fillStyle = k; g2.fillRect(0, 0, w, h); g2.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 60; i++) { g2.beginPath(); g2.arc((i * 97) % w, (i * 53) % h, 3 + (i % 5) * 2, 0, 7); g2.fill(); } }) })); bk.position.set(0, 12, -14); V.bk = add(bk);
  // 레일
  V.rail = new T3.Group(); V.rail.add(M3(rbox(W * 2, 0.24, 0.34, 0.06), '#c9d0da', { line: 0.025 })); V.car = new T3.Group(); V.car.add(M3(rbox(1.0, 0.42, 0.86, 0.12), c, { line: 0.03 }), M3(cyl(0.2, 0.3, 14), '#fffaf3', { at: [0, -0.28, 0], line: 0.02 })); g.add(V.rail, V.car); for (const m of [-1, 1]) box(m * (W - 0.12), H - 0.55, 0, 0.18, 0.2, Z * 2, '#c9d0da', 0.05, 0.02);
  // 케이블(돌돌 말린 선)
  const pts = []; for (let i = 0; i <= 260; i++) { const t = i / 260, an = t * 26 * 2 * PI; pts.push(new T3.Vector3(Math.cos(an) * 0.085, -t, Math.sin(an) * 0.085)); } V.coil = new T3.Mesh(new T3.TubeGeometry(new T3.CatmullRomCurve3(pts), 420, 0.024, 5), tm('#4a4458')); V.core = new T3.Mesh(cyl(0.022, 1, 6).translate(0, -0.5, 0), tm('#2f2a38')); g.add(V.coil, V.core);
  V.aim = new T3.Mesh(new T3.RingGeometry(0.42, 0.56, 32).rotateX(-PI / 2), bm(0xff3b6b, { transparent: true, opacity: 0.75, depthTest: false })); V.aim.renderOrder = 9; V.beam = new T3.Mesh(cyl(0.025, 1, 6).translate(0, -0.5, 0), bm(0xff3b6b, { transparent: true, opacity: 0.6, depthWrite: false })); g.add(V.aim, V.beam);
  if (V.stick) V.setStick(V.stick);
};
V.setClaw = (c, lv) => { while (V.cg.children.length) V.cg.remove(V.cg.children[0]); V.claw = V.clawModel(c, lv); V.cg.add(V.claw.hub, ...V.claw.F); };
V.setStick = (s) => { V.stick = s; while (V.stickBase.children.length) V.stickBase.remove(V.stickBase.children[0]); V.sm = V.stickModel(s); V.stickBase.add(V.sm); };
/* 시점: V.view = 기계를 도는 각도(0 정면, - 왼쪽, + 오른쪽). 위에서는 볼 수 없음 */
V.SIDE = 1.4; const sm0 = (v) => Math.max(-V.SIDE, Math.min(V.SIDE, v));
V.fit = (dst, y) => {
  const c = V.cam, a = c.aspect, tv = Math.tan(30 * PI / 360), th = tv * a, p = V.pad || { t: 0, b: 0, l: 0, r: 0 }; // 가려진 테두리 비율
  const uh = Math.max(0.3, 1 - p.t - p.b), uw = Math.max(0.3, 1 - p.l - p.r), cs = Math.cos(y), sn = Math.sin(y), as = Math.abs(sn);
  const y0 = a < 0.8 ? -2.2 : -1.75, y1 = a < 0.8 ? 11.8 : 9.7, half = 5 * cs + (P.D + 0.6) * as, d = Math.max((y1 - y0) / 2 / (tv * uh), half / (th * uw)), cy = (y0 + y1) / 2 - (p.b - p.t) * tv * d;
  const r = P.D * cs + P.W * as + d, l = P.D * 0.5 * cs, x = (p.r - p.l) * th * Math.hypot(r - l, d * 0.19);
  dst.p.set(x * cs + r * sn, cy + d * 0.19, r * cs - x * sn); dst.l.set(x * cs + l * sn, cy, l * cs - x * sn);
};
const A = { p: new T3.Vector3(), l: new T3.Vector3() };
V.camera = (dt) => { V.view = sm0(V.view); V.vt += (V.view - V.vt) * Math.min(1, dt * (V.drag ? 22 : 8)); if (Math.abs(V.view - V.vt) < 0.0005) V.vt = V.view; V.fit(A, V.vt); if (V.shk) { V.shk = Math.max(0, V.shk - dt * 2.5); A.p.x += Math.sin(V.now * 60) * V.shk * 0.12; } V.cam.position.copy(A.p); V.cam.lookAt(A.l); if (V.bk) { V.bk.position.set(-14 * Math.sin(V.vt), 12, -14 * Math.cos(V.vt)); V.bk.rotation.y = V.vt; } };
V.resize = () => { const w = innerWidth, h = innerHeight; V.r.setPixelRatio(Math.min(devicePixelRatio || 1, V.q > 0.9 ? 2 : V.q > 0.6 ? 1.35 : 1)); V.r.setSize(w, h, false); V.cam.aspect = w / h; V.cam.updateProjectionMatrix(); if (V.now) V.r.render(V.s, V.cam); };
V.quality = (q) => { V.q = q; V.r.shadowMap.enabled = q > 0.6; V.sun.castShadow = q > 0.6; V.s.traverse((o) => { if (o.material) o.material.needsUpdate = true; }); V.resize(); };
/* 별 조각 */
V.burst = (x, y, z, cs = ['#ffd84a', '#ff7aa8', '#6fd4ff', '#9be27a'], n = 26) => { const g = V.starG || (V.starG = new T3.OctahedronGeometry(0.13, 0)); for (let i = 0; i < n; i++) { const m = new T3.Mesh(g, bm(cs[i % cs.length])); m.position.set(x, y, z); V.s.add(m); V.fx.push({ m, v: [(Math.random() - 0.5) * 9, 4 + Math.random() * 8, (Math.random() - 0.3) * 7], t: 1.1 }); } };
const q0 = new T3.Quaternion(), dn = new T3.Vector3(0, -1, 0), v3 = new T3.Vector3();
V.sync = (M, dt, o = {}) => {
  V.now = (V.now || 0) + dt; const C = M.claw, live = new Set();
  for (const d of M.dolls) { let m = V.map.get(d); if (!m) { m = R.make(d.id, d.v); V.map.set(d, m); V.dg.add(m); } live.add(d); const p = d.b.translation(), q = d.b.rotation(); m.position.set(p.x, p.y, p.z); m.quaternion.set(q.x, q.y, q.z, q.w); m.sq.set(d.sn[0], d.sn[1], d.sn[2], d.sq * 0.12); }
  for (const [d, m] of V.map) if (!live.has(d)) { V.dg.remove(m); m.free(); V.map.delete(d); }
  const put = (g, b) => { const p = b.translation(), q = b.rotation(); g.position.set(p.x, p.y, p.z); g.quaternion.set(q.x, q.y, q.z, q.w); }; put(V.claw.hub, C.hub); C.f.forEach((f, i) => put(V.claw.F[i], f.b));
  const H = P.TOP; V.rail.position.set(0, H + 0.42, C.z); V.car.position.set(C.x, H + 0.3, C.z); v3.set(0, 0.42, 0).applyQuaternion(V.claw.hub.quaternion).add(V.claw.hub.position); const e = v3.clone().sub(new T3.Vector3(C.x, H, C.z)), l = e.length(); q0.setFromUnitVectors(dn, e.normalize()); for (const c of [V.coil, V.core]) { c.position.set(C.x, H, C.z); c.quaternion.copy(q0); c.scale.set(1, l, 1); }
  if (V.claw.hub.halo) V.claw.hub.halo.scale.setScalar(1 + Math.sin(V.now * 5) * 0.05);
  const on = o.aim && (M.st === 'move' || M.st === 'down'); V.aim.visible = !!on; V.beam.visible = on && o.aim === 2; if (on) { const h = V.claw.hub.position; V.aim.position.set(h.x, o.aimY + 0.06, h.z); V.aim.material.opacity = 0.55 + Math.sin(V.now * 7) * 0.2; V.beam.position.set(h.x, h.y - 0.8, h.z); V.beam.scale.y = Math.max(0.1, h.y - 0.8 - o.aimY); }
  if (V.sm) { const k = 0.34; V.stickBase.rotation.z += (-M.in.x * k - V.stickBase.rotation.z) * Math.min(1, dt * 16); V.stickBase.rotation.x += (M.in.z * k - V.stickBase.rotation.x) * Math.min(1, dt * 16); if (V.sm.spin) { V.sm.spin[0].rotation.y += dt * 2; V.sm.spin[1].rotation.y -= dt * 1.4; } } V.btn.position.y += ((o.press ? 0.3 : 0.44) - V.btn.position.y) * Math.min(1, dt * 20);
  V.lights.forEach((m, i) => { const k = (Math.floor(V.now * (o.party ? 9 : 3)) + i) % 3; m.material.color.copy(k ? LA : o.party ? LB : LC); });
  for (let i = V.fx.length - 1; i >= 0; i--) { const f = V.fx[i]; f.t -= dt; f.v[1] -= 18 * dt; f.m.position.x += f.v[0] * dt; f.m.position.y += f.v[1] * dt; f.m.position.z += f.v[2] * dt; f.m.rotation.x += dt * 8; f.m.scale.setScalar(Math.max(0.01, Math.min(1, f.t * 2))); if (f.t <= 0) { V.s.remove(f.m); f.m.material.dispose(); V.fx.splice(i, 1); } }
  V.camera(dt); V.r.render(V.s, V.cam);
};
window.BC_VIEW = V;
})();
