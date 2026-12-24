/* 바이오 스트라이크 모델·관절 (three r128 전역 THREE, bio-aram/hero.js 형식의 모델 사용)
   BSRig.load(ids, 진행) · BSRig.human(id) · BSRig.germ(type)
   모든 뼈의 기본 회전이 0이라 '뿌리 기준 회전'(W)과 '뿌리 기준 위치'(P)만 계산해 뼈에 옮겨 적음.
   관절마다 다른 스프링으로 따라가게 해 멈추면 넘쳤다 돌아오고, 발은 바닥(세계 좌표)에 붙어 한 발씩 옮김 */
(function () {
  'use strict';
  const V = THREE.Vector3, Q = THREE.Quaternion, PI = Math.PI, D = PI / 180, TAU = PI * 2;
  const cl = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t, sm = t => { t = cl(t, 0, 1); return t * t * (3 - 2 * t); };
  const wrap = a => { while (a > PI) a -= TAU; while (a < -PI) a += TAU; return a; };
  const X = new V(1, 0, 0), Y = new V(0, 1, 0), Z = new V(0, 0, 1);
  const t1 = new V(), t2 = new V(), t3 = new V(), t4 = new V(), t5 = new V(), t6 = new V(), t7 = new V(), q1 = new Q(), q2 = new Q(), q3 = new Q(), m1 = new THREE.Matrix4(), eu = new THREE.Euler();
  const proto = {};
  let ramp = null;
  function gradient() {
    if (ramp) return ramp; const d = new Uint8Array(24 * 4); // 끝이 부드러운 3단 음영
    for (let i = 0; i < 24; i++) { const u = i / 23, v = 0.55 + 0.2 * sm((u - .36) / .07) + 0.25 * sm((u - .62) / .07); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = Math.round(255 * v); d[i * 4 + 3] = 255; }
    ramp = new THREE.DataTexture(d, 24, 1, THREE.RGBAFormat); ramp.minFilter = ramp.magFilter = THREE.LinearFilter; ramp.needsUpdate = true; return ramp;
  }
  // 가장자리 빛(카툰 림)
  function rim(m) {
    m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n float rm = 1.0 - max(dot(normalize(vViewPosition), normal), 0.0); gl_FragColor.rgb += diffuseColor.rgb * smoothstep(0.62, 0.78, rm) * 0.32;'); };
    m.customProgramCacheKey = () => 'bsrim'; return m;
  }
  // 실험복 자락 안의 허벅지를 가늘게 해 달릴 때 옷을 뚫고 나오지 않게 함 (옷과 다리는 떨어진 조각이라 구분됨)
  const COAT = { tcell: 3.3, bcell: 3.6, nk: 3.4, dend: 3.4, helix: 2.6 };
  function slim(p, y0) {
    const g = p.geos[0], P = g.attributes.position.array, SI = g.attributes.skinIndex.array, I = g.index.array, n = P.length / 3, up = new Int32Array(n), W = new Map(), J = p.meta.joints; for (let i = 0; i < n; i++) up[i] = i;
    const f = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
    for (let i = 0; i < n; i++) { const k = Math.round(P[i * 3] * 2e3) + '_' + Math.round(P[i * 3 + 1] * 2e3) + '_' + Math.round(P[i * 3 + 2] * 2e3), r = W.get(k); if (r === undefined) W.set(k, i); else up[f(i)] = f(r); }
    const N = p.meta.mesh[0].nt * 3; for (let i = 0; i < N; i += 3) { const a = f(I[i]); up[f(I[i + 1])] = a; up[f(I[i + 2])] = a; }
    const leg = new Set(); for (let i = 0; i < n; i++) { const j = J[SI[i * 4]]; if (/^ll|^ft/.test(j)) leg.add(f(i)); }
    for (let i = 0; i < n; i++) if (leg.has(f(i))) { const y = P[i * 3 + 1] * 10; if (y < y0) continue; const s = P[i * 3] > 0 ? 'L' : 'R', a = p.meta.rest[J.indexOf('ul' + s)], b = p.meta.rest[J.indexOf('ll' + s)], u = cl((y - b[1]) / (a[1] - b[1]), 0, 1), k = 1 - .3 * sm((y - y0) / .5); P[i * 3] = mix(mix(b[0], a[0], u) * .1, P[i * 3], k); P[i * 3 + 2] = mix(mix(b[2], a[2], u) * .1, P[i * 3 + 2], k); }
  }
  async function load(ids, prog) {
    let n = 0; await Promise.all(ids.map(async id => {
      if (!proto[id]) { const p = await BioHero.load(id); const t = p.mats[0].map; p.mats[0] = rim(new THREE.MeshToonMaterial({ map: t, gradientMap: gradient(), skinning: true, side: THREE.DoubleSide })); if (COAT[id]) slim(p, COAT[id]); proto[id] = p; }
      prog && prog(++n / ids.length);
    }));
  }

  /* 뼈대 계산기 */
  function Skel(id) {
    const p = proto[id]; if (!p) throw new Error('모델 없음: ' + id);
    const inst = BioHero.make(p), B = inst.bones, J = {}; B.forEach((b, i) => { J[b.name] = i; });
    const par = B.map(b => B.indexOf(b.parent)), off = B.map(b => b.position.clone()), W = B.map(() => new Q()), P = B.map(() => new V()), N = B.length;
    const skin = inst.root.children.filter(o => o.isSkinnedMesh), mat = skin[0].material = skin[0].material.clone(); rim(mat);
    skin.forEach((o, i) => { o.castShadow = i === 0; o.receiveShadow = i === 0; });
    const s = { id, inst, root: inst.root, B, J, par, off, W, P, N, mat, skin, height: inst.height };
    s.fk = j => { const k = par[j]; if (k < 0) return P[j]; return P[j].copy(off[j]).applyQuaternion(W[k]).add(P[k]); };
    s.follow = j => { W[j].copy(W[par[j]]); };
    s.write = () => { for (let i = 0; i < N; i++) { const k = par[i]; if (k < 0) { B[i].quaternion.copy(W[i]); B[i].position.copy(P[i]); } else B[i].quaternion.copy(W[k]).invert().multiply(W[i]); } };
    s.rest = (a, b) => { const v = new V(); let j = b; while (j !== a) { v.add(off[j]); j = par[j]; } return v; };
    return s;
  }
  // 방향 d와 기준 n(직교화)으로 회전 만들기
  function basis(d, n, out) {
    t6.copy(d).normalize(); t7.copy(n).addScaledVector(t6, -n.dot(t6)); if (t7.lengthSq() < 1e-8) t7.set(t6.y, t6.z, t6.x).addScaledVector(t6, -(t6.y * t6.x + t6.z * t6.y + t6.x * t6.z)); t7.normalize();
    t5.crossVectors(t7, t6); m1.makeBasis(t6, t5, t7); return out.setFromRotationMatrix(m1);
  }
  // 두 마디 IK. ik = {a,b(관절), v1,v2(기본 마디 벡터), n(기본 굽힘면), i1,i2(기본 회전 역)}
  function limb(s, a, b, c, pole) {
    const v1 = s.rest(a, b), v2 = s.rest(b, c), n = new V().crossVectors(v1, pole); const k = { a, b, c, v1, v2, l1: v1.length(), l2: v2.length(), i1: basis(v1, n, new Q()).invert(), i2: basis(v2, n, new Q()).invert(), mid: [] };
    let j = c; while (s.par[j] !== b) { j = s.par[j]; k.mid.push(j); } return k;
  }
  function solve(s, k, tgt, pole) {
    const root = s.fk(k.a), d = t1.copy(tgt).sub(root); let L = d.length(); const mx = (k.l1 + k.l2) * 0.998, mn = Math.abs(k.l1 - k.l2) + 0.012; if (L < 1e-5) { d.set(0, -1, 0); L = mn; } d.normalize(); L = cl(L, mn, mx);
    const a = (k.l1 * k.l1 - k.l2 * k.l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, k.l1 * k.l1 - a * a));
    const p = t2.copy(pole).addScaledVector(d, -pole.dot(d)); if (p.lengthSq() < 1e-6) p.set(0, 0, 1).addScaledVector(d, -d.z); p.normalize();
    const n = t3.crossVectors(d, p), kn = t4.copy(root).addScaledVector(d, a).addScaledVector(p, h);
    const e = s.P[k.c].copy(root).addScaledVector(d, L); // 끝점
    t1.copy(kn).sub(root); basis(t1, n, s.W[k.a]).multiply(k.i1); s.P[k.b].copy(kn); t2.copy(e).sub(kn); basis(t2, n, s.W[k.b]).multiply(k.i2);
    for (let i = k.mid.length - 1; i >= 0; i--) { s.W[k.mid[i]].copy(s.W[k.b]); s.fk(k.mid[i]); }
  }
  /* 스프링 묶음 */
  function Springs(def) {
    const names = Object.keys(def), n = names.length, x = {}, v = {}, t = {}; names.forEach(k => { x[k] = v[k] = t[k] = 0; });
    return { x, v, t, step(dt, k) { const m = dt > 0.02 ? 2 : 1, h = dt / m; for (let i = 0; i < n; i++) { const a = names[i], o = def[a][0] * (k || 1), z = def[a][1]; for (let s = 0; s < m; s++) { v[a] = (v[a] + h * o * o * (t[a] - x[a])) / (1 + 2 * z * o * h + o * o * h * h); x[a] += v[a] * h; } } }, snap() { for (const a of names) { x[a] = t[a]; v[a] = 0; } } };
  }
  /* 발 디디기 (세계 좌표). feet: [{x,z,home}] */
  function Steps(n, offs) {
    const f = []; for (let i = 0; i < n; i++) f.push({ x: 0, z: 0, w: 0, u: -1, sx: 0, sz: 0, sw: 0, t: .3, hx: 0, hz: 0, up: 0, pt: 0, lz: 0 });
    return { f, offs, ph: Math.random(), pw: 0, vx: 0, vz: 0, ax: 0, az: 0, px: NaN, pz: 0, mv: false, need: 0, ev: 0 };
  }
  function track(st, dt, x, z) {
    if (!(Math.hypot(x - st.px, z - st.pz) < 2)) { st.px = x; st.pz = z; st.vx = st.vz = st.ax = st.az = 0; st.pw = 0; }
    if (dt > 0) { const u = 1 - Math.exp(-16 * dt), a = st.vx, b = st.vz; st.vx += ((x - st.px) / dt - a) * u; st.vz += ((z - st.pz) / dt - b) * u; const q = 1 - Math.exp(-8 * dt); st.ax += ((st.vx - a) / dt - st.ax) * q; st.az += ((st.vz - b) / dt - st.az) * q; st.px = x; st.pz = z; }
  }
  // o:{x,z,yaw,leg(세계 길이),home:[[x,z]..](세계),want}
  function plant(st, dt, o) {
    const s = Math.sin(o.yaw), c = Math.cos(o.yaw), f = st.f, leg = o.leg, v = Math.hypot(st.vx, st.vz), vr = v / leg, mv = vr > (st.mv ? .5 : .9); st.ev = 0;
    if (o.want && st.pw < .02) { f.forEach((q, i) => { const h = o.home[i]; q.x = o.x + h[0] * c + h[1] * s; q.z = o.z - h[0] * s + h[1] * c; q.w = o.yaw; q.u = -1; }); st.pw = .02; }
    st.pw = cl(st.pw + (o.want ? dt * 9 : -dt * 10), 0, 1); if (st.pw <= 0) return;
    const run = cl((vr - 4) / 5, 0, 1), tsw = cl(.33 - .016 * vr, .15, .33) * (o.slow || 1), Ls = leg * cl(.5 + .11 * vr, .5, o.reach || 1.4), tst = Math.max(.07, Ls / Math.max(v, .3)), T = tsw + tst;
    if (mv && !st.mv) { let b = 0, m = 9; f.forEach((q, i) => { const e = (q.x - o.x) * st.vx + (q.z - o.z) * st.vz; if (e < m) { m = e; b = st.offs[i]; } }); st.ph = b - .001; } st.mv = mv;
    const p0 = st.ph; if (mv) st.ph += dt / T; let busy = 0; for (const q of f) if (q.u >= 0) busy++;
    let worst = null, we = 0; st.run = run;
    for (let i = 0; i < f.length; i++) {
      const q = f[i], h = o.home[i], hx = h[0] * (mv ? 1 - run * .35 : 1), hz = h[1] * (mv ? .3 : 1); q.hx = o.x + hx * c + hz * s; q.hz = o.z - hx * s + hz * c;
      const er = Math.hypot(q.x - q.hx, q.z - q.hz) / leg, tw = Math.abs(wrap(q.w - o.yaw));
      if (q.u < 0) { if (mv) { if (Math.floor(st.ph - st.offs[i]) !== Math.floor(p0 - st.offs[i]) || er > (busy ? 1.25 : .95)) { lift(q, tsw); busy++; } } else { const e = er + tw * .3; if (e > (busy > f.length / 3 ? .6 : .16) && e > we) { we = e; worst = q; } } }
    }
    if (worst) lift(worst, .24 * (o.slow || 1));
    for (let i = 0; i < f.length; i++) {
      const q = f[i]; q.up = 0; q.pt = 0;
      if (q.u >= 0) {
        q.u += dt / q.t; const u = Math.min(1, q.u), e = sm(u), rem = mv ? (1 - u) * q.t + tst * .5 : 0, tx = q.hx + st.vx * rem, tz = q.hz + st.vz * rem; q.x = q.sx + (tx - q.sx) * e; q.z = q.sz + (tz - q.sz) * e; q.w = q.sw + wrap(o.yaw - q.sw) * e;
        q.up = Math.sin(PI * Math.pow(u, .8)) * leg * (cl(.12 + .035 * vr, .12, .3) + run * .16); q.pt = u < .5 ? (1 - u * 2) * (20 + 34 * run) * cl(vr / 3, .3, 1) : -Math.sin((u - .5) * TAU) * 16 * cl(vr / 3, 0, 1);
        if (q.u >= 1) { q.u = -1; st.ev = i + 1; }
      }
      const dx = q.x - o.x, dz = q.z - o.z; q.lx = dx * c - dz * s; q.lz = dx * s + dz * c; if (q.u < 0) q.pt = cl((-.35 * leg - q.lz) / leg * 80, 0, 42) * cl(vr / 3, 0, 1);
    }
  }
  function lift(q, t) { q.u = 0; q.sx = q.x; q.sz = q.z; q.sw = q.w; q.t = t; }

  const E = (x, y, z, o) => o.setFromEuler(eu.set(x * D, y * D, z * D, 'YXZ'));

  /* ====================== 사람(연구원) ====================== */
  function human(id, scale) {
    const s = Skel(id), J = s.J, P = s.P, W = s.W, sc = scale || 1.3; s.root.scale.setScalar(sc);
    const pole = { L: new V(.25, -.2, -1), R: new V(-.25, -.2, -1) };
    const arm = { L: limb(s, J.uaL, J.laL, J.haL, new V(.6, 0, -1)), R: limb(s, J.uaR, J.laR, J.haR, new V(-.6, 0, -1)) };
    const legs = { L: limb(s, J.ulL, J.llL, J.ftL, Z), R: limb(s, J.ulR, J.llR, J.ftR, Z) };
    const rh = s.off[J.hip], legLen = legs.L.l1 + legs.L.l2, ank = (() => { const v = s.rest(J.hip, J.ftL).add(rh); return v; })(), fx = ank.x, fy = ank.y;
    const hand = {}; for (const k of ['L', 'R']) { const f = s.rest(J['ha' + k], J['f1' + k]).normalize(), t = s.rest(J['ha' + k], J['t1' + k]).normalize(); hand[k] = { inv: basis(f, t, new Q()).invert(), f, t: t.clone().addScaledVector(f, -t.dot(f)).normalize(), grip: f.clone().multiplyScalar(.055) }; }
    const sp = Springs({ hy: [20, .62], hx: [16, .7], hz: [16, .7], hw: [13, .8], hp: [15, .7], hr: [15, .7], sp: [13, .5], sw: [12, .62], sr: [12, .5], nw: [13, .55], np: [12, .5], nr: [11, .45], gx: [22, .6], gy: [20, .55], gz: [26, .5], gp: [19, .45], gw: [18, .55], gr: [17, .5], lx: [20, .75], ly: [20, .75], lz: [20, .75], lf: [16, 1], aim: [14, 1], cr: [13, .8], run: [9, 1], air: [14, 1], sl: [12, .9] });
    const st = Steps(2, [0, .5]), mount = new THREE.Group(), gunRot = new THREE.Group(); s.root.add(mount); gunRot.rotation.y = PI; gunRot.scale.setScalar((id === 'macro' ? 1.3 : 1.08) / sc); mount.add(gunRot);
    const H = { id, root: s.root, s, st, sp, mount, gunMount: gunRot, gun: null, gunId: null, dead: 0, act: null, actT: 0, T: Math.random() * 9, fallDir: 1, gv: new V() };
    const tg = { L: new V(), R: new V() }, gq = new Q(), gp = new V(), hipQ = new Q(), cq = new Q(), sx = { L: 1, R: -1 };
    let py = NaN, vy = 0, wasG = true;
    H.reset = () => { H.dead = 0; H.act = null; st.pw = 0; st.px = NaN; py = NaN; mount.visible = true; sp.snap(); s.root.visible = true; H.dropped = false; };
    H.play = (n, dur) => { H.act = n; H.actT = 0; H.actD = dur || .5; };
    H.fire = k => { sp.v.gz -= .9 * k; sp.v.gp -= 190 * k; sp.v.gy += .25 * k; sp.v.sp -= 60 * k; sp.v.sw += (Math.random() - .3) * 50 * k; sp.v.hz -= .25 * k; sp.v.np -= 40 * k; };
    H.hit = (dx, dz, p) => { const c = Math.cos(H.root.rotation.y), n = Math.sin(H.root.rotation.y), lx = dx * c - dz * n, lz = dx * n + dz * c; sp.v.sp += lz * 170 * p; sp.v.sr -= lx * 150 * p; sp.v.sw += (Math.random() - .5) * 220 * p; sp.v.np += lz * 260 * p; sp.v.nr -= lx * 240 * p; sp.v.hz += lz * .5 * p; sp.v.hx += lx * .4 * p; sp.v.hy -= .5 * p; sp.v.gp += 90 * p; };
    H.die = (dx, dz) => { const lz = dx * Math.sin(H.root.rotation.y) + dz * Math.cos(H.root.rotation.y); H.fallDir = lz > .15 ? 1 : -1; H.dead = .0001; H.side = Math.random() < .5 ? 1 : -1; H.act = null; H.gv.set((Math.random() - .5) * .6, 1.1, H.fallDir * .7); H.gw = (Math.random() - .5) * 9; };
    /* o:{pitch, ground, crouch, slide, sprint, ads, yawRate} — root.position/rotation.y는 부르는 쪽이 정함 */
    H.update = (dt, o) => {
      dt = Math.min(dt, .05); H.T += dt; const r = s.root, T = H.T, yaw = r.rotation.y, t = sp.t, x = sp.x; for (const k in t) t[k] = 0;
      if (Math.abs(r.position.y - py) < 2 && dt > 0) vy = mix(vy, (r.position.y - py) / dt, Math.min(1, dt * 18)); else vy = 0; py = r.position.y;
      const dead = H.dead > 0, gnd = o.ground && !dead || dead; track(st, dt, r.position.x, r.position.z);
      if (!wasG && o.ground && !dead) { sp.v.hy -= cl(-vy * .16, .3, 1.6); sp.v.sp += 60; sp.v.gy -= .7; } wasG = o.ground;
      const c = Math.cos(yaw), n = Math.sin(yaw), vf = st.vx * n + st.vz * c, vs = st.vx * c - st.vz * n, sp0 = Math.hypot(vf, vs), mvk = cl(sp0 / 2.5, 0, 1);
      // 엉덩이를 움직이는 쪽으로 돌림 (뒤로 걸을 때는 반대로)
      let ma = sp0 > .6 ? Math.atan2(vs, vf) : 0; if (Math.abs(ma) > 1.75) ma = wrap(ma + PI); ma = cl(ma, -1.0, 1.0) * mvk;
      t.run = o.sprint ? 1 : 0; t.cr = o.crouch ? 1 : 0; t.sl = o.slide ? 1 : 0; t.air = o.ground || dead ? 0 : 1; t.aim = o.ads ? 1 : 0;
      const la = cl(st.ax * n + st.az * c, -26, 26), ls = cl(st.ax * c - st.az * n, -26, 26), run = cl(x.run, 0, 1), cr = cl(x.cr, 0, 1), sl = cl(x.sl, 0, 1), air = cl(x.air, 0, 1);
      const pitch = cl(o.pitch || 0, -1.3, 1.3) / D, br = Math.sin(T * 2.1);
      t.hy = -.035 - cr * .15 - sl * .30 + br * .003 - run * .01; t.hw = ma / D * .75 - 14 * (1 - mvk) * (1 - sl); t.hp = la * .5 + vf * .9 + run * 6 + cr * 10 - sl * 34; t.hr = -ls * .45 - vs * .5;
      t.hz = -cr * .05 - sl * .04; t.sp = 5 + cr * 14 + run * 12 + la * .8 - pitch * .32 + br * .8 + sl * 8; t.sw = -26 * (1 - run * .5) + br * .6; t.sr = -ls * .7; t.np = -pitch * .5 - 3 * run; t.nw = Math.sin(T * .7) * 2; t.nr = 3;
      // 총 위치 (어깨 가운데 기준)
      const aim = cl(x.aim, 0, 1), low = run * (1 - sl); t.gx = -.055 + low * .05; t.gy = -.085 + aim * .045 + br * .002 - low * .035; t.gz = .135 - low * .025; t.gp = low * 32; t.gw = low * 48 + Math.sin(T * 1.3) * .8; t.gr = low * -14 - 3;
      if (air) { t.sp += air * (vy > 0 ? -4 : 9); t.gy += air * .02; t.gp -= air * 6; }
      // 동작
      let lw = 0, swing = null; if (H.act) {
        H.actT += dt; const u = H.actT / H.actD; if (u >= 1) H.act = null; else {
          const pk = Math.sin(PI * cl(u, 0, 1));
          if (H.act === 'reload') { t.gp -= 16 * pk; t.gr += 34 * pk; t.gy += .02 * pk; t.gz -= .02 * pk; t.np += 14 * pk; t.nw -= 8 * pk; const a = sm(u / .18) * (1 - sm((u - .82) / .16)); lw = a; const k = sm((u - .15) / .25) * (1 - sm((u - .5) / .25)); t.lx = mix(.03, .14, k); t.ly = mix(-.13, -.34, k); t.lz = mix(.12, .03, k); if (u > .74 && u < .8) sp.v.gy += dt * 14; }
          if (H.act === 'melee') { const w = u < .32 ? sm(u / .32) : 1, h = u < .32 ? 0 : sm((u - .32) / .2); t.sw += mix(38 * w, -48, h); t.sp += h * 16; t.hz += h * .07; swing = [mix(.27, -.14, h), mix(.02, -.10, h), mix(-.02, .27, h) + Math.sin(PI * h) * .06]; lw = sm(u / .15) * (1 - sm((u - .72) / .25)); t.gz -= .04 * pk; t.gx -= .03 * pk; }
          if (H.act === 'throw') { const h = sm((u - .35) / .2); t.sw += mix(44 * sm(u / .3), -36, h); t.sp += mix(-12, 20, h); t.hz += h * .06; swing = [mix(.21, .06, h), mix(.15, .0, h) + Math.sin(PI * h) * .12, mix(-.16, .27, h)]; lw = sm(u / .15) * (1 - sm((u - .7) / .28)); t.gz -= .04 * pk; t.gy -= .03 * pk; }
          if (H.act === 'swap') { t.gp += 60 * pk; t.gy -= .10 * pk; }
        }
      }
      if (swing) { t.lx = swing[0]; t.ly = swing[1]; t.lz = swing[2]; } t.lf = lw; if (lw > 0 && x.lf < .05) { sp.x.lx = .02; sp.x.ly = -.1; sp.x.lz = .2; }
      let fall = 0; if (dead) { H.dead += dt; const u = H.dead, a = sm(u / .5); fall = a; t.hy = mix(t.hy, -rh.y + .13, a); t.hz = H.fallDir * .16 * a; t.hp = H.fallDir * 84 * sm((u - .06) / .46); t.sp = H.fallDir * (u < .4 ? -18 : 3); t.sw = 0; t.hw = H.side * 12; t.hr = H.side * 8; t.np = H.fallDir * (u < .4 ? -26 : 4); t.nr = H.side * 16; t.nw = H.side * 22; }
      sp.step(dt, dead ? 1.05 : 1);
      // 발
      const leg = legLen * sc, crw = 1 + cr * .25; H.want = gnd && !dead && x.sl < .3; const hm = H.hm || (H.hm = [[0, 0], [0, 0]]); hm[0][0] = fx * sc * crw; hm[0][1] = .075 * sc * crw; hm[1][0] = -fx * sc * crw; hm[1][1] = -.07 * sc * crw;
      plant(st, dt, { x: r.position.x, z: r.position.z, yaw, leg, home: hm, want: H.want, reach: 1.45 });
      const w = st.pw, dz = (st.f[0].lz - st.f[1].lz) / leg * w * mvk, bob = Math.sin((st.ph * 2 + .3) * TAU) * .018 * (st.run || 0) * w;
      // 골반 → 척추 → 머리
      const hp = P[J.hip]; hp.set(rh.x + x.hx, rh.y + x.hy + bob, rh.z + x.hz + .02);
      // 다리가 닿게 골반 낮춤
      let need = 0; const ft = H.ft || (H.ft = [new V(), new V()]); for (let i = 0; i < 2; i++) {
        const q = st.f[i], k = i ? 'R' : 'L', g = sx[k], a = ft[i];
        // 공중/미끄러짐/쓰러짐 자세
        const u = cl(vy / 6, -1, 1); let ax = g * fx * 1.05, ay = .10 + air * (u > 0 ? .07 : .02) + (i ? .06 : 0), az = i ? -.17 : .13; if (x.sl > .05) { ax = mix(ax, g * fx * 1.1, sl); ay = mix(ay, i ? fy + .02 : fy + .03, sl); az = mix(az, i ? .17 : .42, sl); }
        if (dead) { const fz = H.fallDir < 0 ? .30 : -.32; ax = mix(q.lx / sc || ax, g * fx * (i ? 1.5 : 1.15), fall); ay = fy * .8 + (i ? .05 : .0) * fall; az = mix((q.lz || 0) / sc, fz + (i ? -.06 : .03), fall) + H.fallDir * .16 * fall; }
        const f = dead ? 0 : w; a.set(mix(ax, (q.lx || 0) / sc, f), mix(ay, fy + q.up / sc + Math.sin(Math.max(0, q.pt) * D) * .11, f), mix(az, (q.lz || 0) / sc, f)); a.pt = mix(sl > .3 ? -30 : dead ? (H.fallDir < 0 ? -20 : 60) * fall : 34, q.pt, f);
        if (f > .5) { const L = legLen * .985, r2 = Math.hypot(a.x - g * .108 - hp.x, a.z - hp.z); need = Math.max(need, hp.y - (a.y + Math.sqrt(Math.max(.02, L * L - r2 * r2)))); }
      }
      H.cor = mix(H.cor || 0, cl(need, 0, .2), Math.min(1, dt * 24)); hp.y -= H.cor * w;
      E(x.hp, x.hw - dz * 16, x.hr + (st.f[0].up - st.f[1].up) / leg * 14 * w, hipQ); W[J.hip].copy(hipQ);
      const cy = x.sw + dz * 14, a = x.sp; E(mix(x.hp, a, dead ? .3 : .55) + (dead ? x.hp * .3 : 0), mix(x.hw, cy, .5), x.sr * .5 + x.hr * .4, W[J.spine]); E(dead ? x.hp + a : a, cy, x.sr, W[J.chest]);
      if (dead) E(x.hp + x.np * .4, x.nw * .5, x.nr * .5, W[J.neck]), E(x.hp + x.np, x.nw, x.nr, W[J.head]); else { E(a * .45 + x.np * .5, cy * .3 + x.nw * .5, x.nr * .5, W[J.neck]); E(x.np + (1 - run) * 1, x.nw, x.nr, W[J.head]); }
      s.fk(J.spine); s.fk(J.chest); s.fk(J.neck); s.fk(J.head);
      // 다리
      for (let i = 0; i < 2; i++) { const k = i ? 'R' : 'L', q = st.f[i], f = J['ft' + k], pl = t5.set(sx[k] * (.12 + cr * .22), 0, 1); if (dead) pl.set(sx[k] * .5, H.fallDir < 0 ? 1 : .1, H.fallDir < 0 ? .3 : -.2); pl.applyAxisAngle(Y, x.hw * D * .6); const pq = H.pq || (H.pq = new V()); pq.copy(pl); solve(s, legs[k], ft[i], pq); E(ft[i].pt, wrap(q.w - yaw) / D * w + sx[k] * 6, 0, W[f]); const to = J['to' + k]; s.fk(to); E(ft[i].pt > 0 && w > .5 && q.u < 0 ? 0 : ft[i].pt, wrap(q.w - yaw) / D * w + sx[k] * 6, 0, W[to]); }
      // 총
      for (const k of ['L', 'R']) { const j = J['cl' + k]; s.fk(j); E(dead ? x.hp + a : a, cy + sx[k] * -6, x.sr + sx[k] * (air * 5 + run * 3), W[j]); s.fk(J['ua' + k]); }
      gp.copy(P[J.clL]).add(P[J.clR]).multiplyScalar(.5);
      E(-pitch * (1 - run * .7) + x.gp, x.gw, x.gr, gq); t1.set(x.gx * (s.wide || 1), x.gy, x.gz); E(-pitch * .85 * (1 - run * .7), 0, 0, q1); gp.add(t1.applyQuaternion(q1));
      if (!dead) { mount.position.copy(gp); mount.quaternion.copy(gq); }
      else { H.gv.y -= 5.5 * dt; mount.position.addScaledVector(H.gv, dt); if (mount.position.y < .05) { mount.position.y = .05; H.gv.multiplyScalar(.2); H.gw *= .5; } else { E(0, 0, H.gw * dt / D, q1); mount.quaternion.multiply(q1); } }
      // 손: 오른손은 손잡이, 왼손은 앞받침(동작 중이면 떨어짐)
      const G = H.grip || { r: [0, -.05, 0], l: [0, -.03, -.24] }, is = gunRot.scale.x;
      const setHand = (k, px, py2, pz, F, Tb, curl) => { const h = hand[k], w2 = W[J['ha' + k]]; basis(t1.copy(F), t2.copy(Tb), w2).multiply(h.inv); tg[k].set(px, py2, pz).addScaledVector(t3.copy(h.grip).applyQuaternion(w2), -1); const kk = H['c' + k] || (H['c' + k] = [new V(), 0]); kk[1] = curl; };
      const F = H.F || (H.F = [new V(), new V(), new V(), new V()]);
      if (!dead) {
        t4.set(-G.r[0] * is, G.r[1] * is, -G.r[2] * is).applyQuaternion(gq).add(gp); F[0].set(.42, -.28, .85).applyQuaternion(gq); F[1].set(.2, 1, .1).applyQuaternion(gq); setHand('R', t4.x, t4.y, t4.z, F[0], F[1], 62);
        t4.set(-G.l[0] * is, G.l[1] * is, -G.l[2] * is).applyQuaternion(gq).add(gp); const lf = cl(x.lf, 0, 1); t5.copy(P[J.clL]).add(P[J.clR]).multiplyScalar(.5); t5.x += x.lx; t5.y += x.ly; t5.z += x.lz; t4.lerp(t5, lf);
        F[2].set(-.8, .25, .5).applyQuaternion(gq).lerp(t6.set(-.2, .1, 1), lf).normalize(); F[3].set(.2, .55, .8).applyQuaternion(gq).lerp(t6.set(-.3, 1, 0), lf).normalize(); const lx = t4.x, ly = t4.y, lz = t4.z; setHand('L', lx, ly, lz, F[2], F[3], 74);
      } else for (const k of ['L', 'R']) { const g = sx[k], u = fall; F[0].set(g * .9, .1, -H.fallDir * -.3); F[1].set(0, .3, 1); t4.copy(P[J['ua' + k]]).add(t5.set(g * .2, -.02 + (1 - u) * .16, H.fallDir * (k === 'L' ? .12 : -.02))); if (t4.y < .05) t4.y = .05; setHand(k, t4.x, t4.y, t4.z, F[0], F[1], 20); }
      for (const k of ['L', 'R']) {
        const pl = pole[k]; const pq = H.pq2 || (H.pq2 = new V()); if (dead) pq.set(sx[k] * .3, .5, H.fallDir * -.6); else pq.set(sx[k] * (.75 - run * .2), -1, -.35).applyAxisAngle(Y, cy * D * .6); solve(s, arm[k], tg[k], pq);
        const hw = W[J['ha' + k]], lt = J['lt' + k]; q1.copy(W[J['la' + k]]); W[lt].copy(q1).slerp(hw, .5); s.fk(J['ha' + k]);
        const cv = H['c' + k][1], f1 = J['f1' + k], f2 = J['f2' + k], a1 = J['t1' + k], a2 = J['t2' + k], ax = hand[k].t; q2.setFromAxisAngle(ax, sx[k] * -cv * D); W[f1].copy(hw).multiply(q2); q2.setFromAxisAngle(ax, sx[k] * -cv * 1.9 * D); W[f2].copy(hw).multiply(q2); q2.setFromAxisAngle(hand[k].f, sx[k] * -18 * D); W[a1].copy(hw).multiply(q2); W[a2].copy(W[a1]);
      }
      s.write(); r.visible = !dead || H.dead < 3.2;
      if (dead && H.dead > 2.4) hp.y -= (H.dead - 2.4) * .6, s.B[J.hip].position.y = hp.y;
      return st.ev;
    };
    H.flash = v => { s.mat.emissive.setRGB(v, v, v); };
    H.dispose = () => { s.mat.dispose(); s.skin[0].skeleton.dispose(); };
    return H;
  }
  window.BSRig = { load, human, Skel, limb, solve, Springs, Steps, track, plant, basis, E, rim, gradient, proto, util: { cl, mix, sm, wrap, D, PI, TAU } };
})();
