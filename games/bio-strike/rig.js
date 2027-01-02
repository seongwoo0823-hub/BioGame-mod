/* 바이오 스트라이크 뼈대·군인 (three r187 전역 THREE)
   BSRig.load(ids, 진행) · BSRig.human(id, gear) — gear={helmet,vest,pack,pads,patch,camo} (men/gear.js 의 물건 id)
   군인: men/<id>.glb(몸) + men/gear.glb(장비) 를 합쳐 그리기 2번. 애니메이션 파일 없이 계산으로 움직인다:
   발은 땅(세계 좌표)에 붙어 한 발씩 옮기고, 총은 어깨에 견착, 두 손은 총을 잡고, 쓰러질 때는 관절 한계가 있는 물리 인형이 된다.
   뼈의 기본 회전은 모두 0 이라 '뿌리 기준 회전'(W)과 '뿌리 기준 위치'(P)만 계산해 뼈에 옮겨 적음 */
(function () {
  'use strict';
  const V = THREE.Vector3, Q = THREE.Quaternion, PI = Math.PI, D = PI / 180, TAU = PI * 2;
  const cl = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t, sm = t => { t = cl(t, 0, 1); return t * t * (3 - 2 * t); };
  const wrap = a => { while (a > PI) a -= TAU; while (a < -PI) a += TAU; return a; };
  const X = new V(1, 0, 0), Y = new V(0, 1, 0), Z = new V(0, 0, 1);
  const t1 = new V(), t2 = new V(), t3 = new V(), t4 = new V(), t5 = new V(), t6 = new V(), t7 = new V(), q1 = new Q(), q2 = new Q(), q3 = new Q(), m1 = new THREE.Matrix4(), eu = new THREE.Euler();
  const MEN = { tcell: 1, bcell: 1, macro: 1, nk: 1, dend: 1, helix: 1 }, BASE = new URL('men/', document.currentScript ? document.currentScript.src : location.href).href; let MENLOAD = null;
  async function load(ids, prog) {
    let n = 0; await Promise.all(ids.map(async id => {
      if (MEN[id]) { await MENLOAD(id); prog && prog(++n / ids.length); return; }
      throw new Error('모르는 사람: ' + id);
    }));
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
      const dx = q.x - o.x, dz = q.z - o.z; q.lx = dx * c - dz * s; q.lz = dx * s + dz * c; if (q.u < 0) q.pt = cl((-.16 * leg - q.lz) / leg * 100, 0, 52) * cl(vr / 3, 0, 1);
    }
  }
  function lift(q, t) { q.u = 0; q.sx = q.x; q.sz = q.z; q.sw = q.w; q.t = t; }

  const E = (x, y, z, o) => o.setFromEuler(eu.set(x * D, y * D, z * D, 'YXZ'));

  /* ====================== 군인: 모델 ====================== */
  const men = {}, TILE = .8; let gearP = null, GR = null;
  const TINT = { grey: '#4c5051', digi: '#4a4f38', night: '#26282b', khaki: '#6f6046', autumn: '#4a4130', hazmat: '#46463a' };
  const DEFCAMO = { tcell: 'grey', bcell: 'digi', macro: 'hazmat', nk: 'night', dend: 'khaki', helix: 'autumn' };
  const q = () => typeof GFX !== 'undefined' ? GFX.q : 'high', lim = () => ({ low: 512, mid: 1024, high: 2048 })[q()] || 1024;
  const pic = url => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(url)); i.src = url; });
  const px = (im, n) => { const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, n, n); return x.getImageData(0, 0, n, n); };
  const nap = () => new Promise(r => setTimeout(r, 0));
  function dq(at, off, sc) { const n = at.count, o = new Float32Array(n * 3); for (let i = 0; i < n; i++) { o[i * 3] = at.getX(i) * sc + off[0]; o[i * 3 + 1] = at.getY(i) * sc + off[1]; o[i * 3 + 2] = at.getZ(i) * sc + off[2]; } return o; }
  function readRig(g) { const B = {}; g.scene.traverse(o => { if (o.isBone) B[o.name] = o; }); const sk = []; g.scene.traverse(o => { if (o.isSkinnedMesh) sk.push(o); }); const bones = sk[0].skeleton.bones, names = bones.map(b => b.name), par = bones.map(b => bones.indexOf(b.parent)), off = bones.map(b => b.position.clone()), rest = []; names.forEach((n, i) => { rest[i] = off[i].clone(); if (par[i] >= 0) rest[i].add(rest[par[i]]); }); return { names, par, off, rest, meshes: sk }; }
  MENLOAD = id => men[id] && men[id].p || (men[id] = { p: (async () => {
    const [g] = await Promise.all([GFX.load(BASE + id + '.glb'), loadGear()]), R = readRig(g), X = g.scene.userData, M = men[id]; Object.assign(M, R, { id, S: X.S, dens: X.dens, height: X.height, src: R.meshes[0].material, camo: {} });
    const a = R.meshes[0].geometry, J = {}; R.names.forEach((n, i) => { J[n] = i; }); M.J = J; M.geo = R.meshes.map(m => { const G = new THREE.BufferGeometry(); for (const k of ['normal', 'uv', 'skinIndex', 'skinWeight']) G.setAttribute(k, a.attributes[k]); G.setAttribute('position', M.posA || (M.posA = new THREE.BufferAttribute(dq(a.attributes.position, X.dq[0], X.dq[1]), 3))); G.setIndex(m.geometry.index); G.userData.shared = true; return G; });
    M.inv = R.rest.map(v => new THREE.Matrix4().makeTranslation(-v.x, -v.y, -v.z)); M.gcache = new Map(); await camoTex(M, DEFCAMO[id]); return M;
  })().catch(e => { delete men[id]; throw e; }) }).p;
  function loadGear() {
    return gearP || (gearP = GFX.load(BASE + 'gear.glb').then(async g => {
      const R = readRig(g), X = g.scene.userData, P = {}; for (const m of R.meshes) { const [nm, l] = m.name.split('__'), e = P[nm] || (P[nm] = {}), a = m.geometry.attributes; e['i' + l] = m.geometry.index.array; if (l === '0') { const d = X.dq[nm]; Object.assign(e, { pos: dq(a.position, d[0], d[1]), nor: a.normal, uv: a.uv, si: a.skinIndex, sw: a.skinWeight, n: a.position.count, tint: X.tint[nm], arm: X.arm && X.arm[nm] }); } }
      GR = { rest: R.rest, parts: P, mat: R.meshes[0].material, X }; if (q() === 'high') hiTex('gear', GR.mat); return GR;
    }).catch(e => { gearP = null; console.warn('장비 모델 없음', e.message || e); GR = null; return null; }));
  }
  // 좋은 화질에서만 2048 그림으로 바꿈
  function hiTex(n, mat, skipC) { const ld = (k, s) => { const t = GFX.texture ? null : null, L = new THREE.TextureLoader(); return new Promise(ok => L.load(BASE + n + k, x => { x.flipY = false; x.anisotropy = 8; if (s) x.colorSpace = THREE.SRGBColorSpace; ok(x); }, undefined, () => ok(null))); }; return Promise.all([skipC ? null : ld('_c.webp', 1), ld('_n.webp')]).then(([c, k]) => { const up = m => { if (c) m.map = c; if (k) { m.normalMap = k; if (m.userData.bsP) m.userData.bsP.nm = k; } m.needsUpdate = true; }; up(mat); mat.userData.hi = { c, k }; for (const m of mat.userData.kids || []) up(m); }); }
  /* 위장 무늬 입히기: 천(가리개 1)은 무늬를 실제 크기로, 장구류(가리개 .5)는 한 색으로 */
  async function camoTex(M, camo) {
    if (M.camo[camo]) return M.camo[camo].p; const e = M.camo[camo] = {}; return e.p = (async () => {
      const n = lim(), [tile, hi] = await Promise.all([pic(BASE + 'camo_' + camo + '.webp'), n > 1024 ? pic(BASE + M.id + '_c.webp').catch(() => null) : null]), B = px(hi || M.src.map.image, n); await nap(); const K = px(M.src.roughnessMap.image, n); await nap(); const T = px(tile, 512).data, b = B.data, k = K.data, s = 512 / (M.dens * TILE) * 1, f = new Int32Array(n), tc = new THREE.Color(TINT[camo]).getHex(THREE.SRGBColorSpace), tr = tc >> 16 & 255, tg = tc >> 8 & 255, tb = tc & 255, G = 1.3704 / 255;
      for (let i = 0; i < n; i++) f[i] = Math.floor((i + .5) / n * s) & 511;
      for (let y = 0, o = 0; y < n; y++) { const r = f[y] * 512; if ((y & 255) === 255) await nap(); for (let x = 0; x < n; x++, o += 4) { const m = k[o + 2]; if (m < 40) continue; if (m > 190) { const t = (r + f[x]) * 4; b[o] *= T[t] * G; b[o + 1] *= T[t + 1] * G; b[o + 2] *= T[t + 2] * G; } else { b[o] *= tr * G; b[o + 1] *= tg * G; b[o + 2] *= tb * G; } } }
      const t = new THREE.DataTexture(new Uint8Array(b.buffer), n, n, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; if (!M.hiN && n > 1024) { M.hiN = true; await hiTex(M.id, M.src, true); } e.t = t; return t;
    })();
  }
  // 장비 모양을 그 사람 체형에 맞춰 늘리고 한 덩어리로 합침
  /* 팔꿈치·무릎 보호대: 그 사람 소매·바지의 실제 면을 찾아 그 위에 붙이고, 천과 똑같이 휘도록 뼈 무게도 옮겨 옴 */
  function sleeveHit(M, side, leg) {
    const k = side > 0 ? 'L' : 'R', E = M.rest[M.J[(leg ? 'll' : 'la') + k]], A = M.rest[M.J[(leg ? 'ul' : 'ua') + k]], B = M.rest[M.J[(leg ? 'ft' : 'ha') + k]], far = leg ? .34 : .17, P = M.posA.array, I = M.geo[0].index.array, T = [], up = new V().subVectors(A, B); for (let i = 0; i < I.length; i += 3) { let n = 0; for (let j = 0; j < 3; j++) { const v = I[i + j] * 3; if (Math.hypot(P[v] - E.x, P[v + 1] - E.y, P[v + 2] - E.z) < far && P[v] * side > -.004) n++; } if (n === 3) T.push(I[i], I[i + 1], I[i + 2]); }
    const o = new V(), d = new V(), a = new V(), b = new V(), c = new V(), ax = new V(), hit = new V(), ray = new THREE.Ray(), SI = M.geo[0].attributes.skinIndex, SW = M.geo[0].attributes.skinWeight;
    return v => { const S = d.subVectors(v, E).dot(up) > 0 ? A : B; ax.subVectors(S, E).normalize(); o.copy(E).addScaledVector(ax, Math.max(0, d.dot(ax))); /* 굽은 관절 바깥쪽은 공처럼 */ d.subVectors(v, o).normalize(); ray.origin.copy(o).addScaledVector(d, .3); ray.direction.copy(d).negate(); let best = -1, bi = 0; const w3 = new V(), t3 = new V(); for (let i = 0; i < T.length; i += 3) { a.fromArray(P, T[i] * 3); b.fromArray(P, T[i + 1] * 3); c.fromArray(P, T[i + 2] * 3); if (ray.intersectTriangle(a, b, c, false, hit)) { const r = hit.distanceTo(o); if (r < (leg ? .15 : .12) && r > best && t3.subVectors(hit, o).dot(d) > 0) { best = r; bi = i; THREE.Triangle.getBarycoord(hit, a, b, c, w3); } } }
      if (best < 0) return null; const m = new Map(), ws = [w3.x, w3.y, w3.z]; for (let j = 0; j < 3; j++) for (let q2 = 0; q2 < 4; q2++) { const w = SW.getComponent(T[bi + j], q2) * ws[j]; if (w > 0) { const n = SI.getComponent(T[bi + j], q2); m.set(n, (m.get(n) || 0) + w); } } const L = [...m].sort((x, y) => y[1] - x[1]).slice(0, 4), t = L.reduce((x, y) => x + y[1], 0); return { o: o.clone(), d: d.clone(), r: best, w: L.map(x => [x[0], x[1] / t]) }; };
  }
  function gearGeo(M, list, camo) {
    if (!GR) return null; const key = list.join('+') + '|' + camo; if (M.gcache.has(key)) return M.gcache.get(key); const Ps = list.map(n => GR.parts[n]).filter(Boolean); if (!Ps.length) return null;
    let nv = 0; const ni = [0, 0]; for (const p of Ps) { nv += p.n; ni[0] += p.i0.length; ni[1] += (p.i1 || p.i0).length; } const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), si = new Uint8Array(nv * 4), sw = new Float32Array(nv * 4), col = new Uint8Array(nv * 4), I = [new Uint16Array(ni[0]), new Uint16Array(ni[1])]; let v = 0; const c = [0, 0], tc = new THREE.Color(TINT[camo] || TINT.grey), S = M.S, R0 = GR.rest, R1 = M.rest;
    const LEGB = M.names.map(n => /^(ul|ll)/.test(n)), THIN = { nk: .9, helix: .9 }[M.id] || 1, SH = {}, va0 = new V(); // 통 좁은 바지를 입은 대원은 무릎 보호대를 다리에 더 붙인다
    for (let pi = 0; pi < Ps.length; pi++) { const p = Ps[pi], pad = /^pads/.test(list.filter(n => GR.parts[n])[pi]);
      const tk = p.tint === 'none' ? [1, 1, 1] : [tc.r * 2, tc.g * 2, tc.b * 2].map(x => Math.min(1, x));
      for (let i = 0; i < p.n; i++) {
        let x = p.pos[i * 3], z = p.pos[i * 3 + 2]; const y = p.pos[i * 3 + 1], a = (v + i) * 3;
        // 두꺼운 목도리에 마이크가 묻히지 않게 밖으로
        if (M.id === 'helix' && x > .018 && z > .07 && y > 1.566 && y < 1.64) { const k = .024 * Math.min(1, (z - .07) / .03) / Math.hypot(x, z); x += x * k; z += z * k; }
        let ox = 0, oy = 0, oz = 0; for (let k = 0; k < 4; k++) { const w = p.sw.getComponent(i, k), j = p.si.getComponent(i, k); si[(v + i) * 4 + k] = j; sw[(v + i) * 4 + k] = w; if (!w) continue; const s = S[j], r = R0[j], t = R1[j], th = pad && LEGB[j] ? THIN : 1, dx = (x - r.x) * th, dy = y - r.y, dz = (z - r.z) * th; ox += w * (s[0] * dx + s[1] * dy + s[2] * dz + t.x); oy += w * (s[3] * dx + s[4] * dy + s[5] * dz + t.y); oz += w * (s[6] * dx + s[7] * dy + s[8] * dz + t.z); }
        if (p.arm && p.arm.length === p.n && p.arm[i] > -9000) { const sd = x > 0 ? 1 : -1, leg = y < .95, sk = sd + (leg ? 10 : 0), fn = SH[sk] || (SH[sk] = sleeveHit(M, sd, leg)), t = fn(va0.set(ox, oy, oz)); if (t) { let h = p.arm[i] > 450 ? .006 : Math.max(leg ? .002 : -.002, p.arm[i] / 1e4 - .003), tw = t.w; if (!leg && h > .0045) { if (!fn.tip) { const E = R1[M.J[sd > 0 ? 'laL' : 'laR']]; fn.tip = (fn(va0.copy(E).add(new V(sd * .0223, -.0313, -.0894))) || t).w; } tw = fn.tip; } /* 딱딱한 판은 팔꿈치 끝과 한 덩어리로 */ if (h > .014) h = .014 + (h - .014) * .45; const o = t.o.addScaledVector(t.d, t.r + h); ox = o.x; oy = o.y; oz = o.z; for (let k = 0; k < 4; k++) { si[(v + i) * 4 + k] = tw[k] ? tw[k][0] : 0; sw[(v + i) * 4 + k] = tw[k] ? tw[k][1] : 0; } } }
        pos[a] = ox; pos[a + 1] = oy; pos[a + 2] = oz; nor[a] = p.nor.getX(i); nor[a + 1] = p.nor.getY(i); nor[a + 2] = p.nor.getZ(i); uv[(v + i) * 2] = p.uv.getX(i); uv[(v + i) * 2 + 1] = p.uv.getY(i); for (let k = 0; k < 3; k++) col[(v + i) * 4 + k] = tk[k] * 255; col[(v + i) * 4 + 3] = 255;
      }
      for (let l = 0; l < 2; l++) { const src = l && p.i1 || p.i0; for (let i = 0; i < src.length; i++) I[l][c[l] + i] = src[i] + v; c[l] += src.length; } v += p.n;
    }
    const at = { position: new THREE.BufferAttribute(pos, 3), normal: new THREE.BufferAttribute(nor, 3), uv: new THREE.BufferAttribute(uv, 2), skinIndex: new THREE.BufferAttribute(si, 4), skinWeight: new THREE.BufferAttribute(sw, 4), color: new THREE.BufferAttribute(col, 4, true) }, out = I.map(i => { const g = new THREE.BufferGeometry(); for (const k in at) g.setAttribute(k, at[k]); g.setIndex(new THREE.BufferAttribute(i, 1)); g.userData.shared = true; return g; }); M.gcache.set(key, out); return out;
  }
  const strip = s => s ? String(s).replace(/^camo_/, '') : s;
  function outfit(id, gear) { const D = (window.BSMen && BSMen.def[id]) || {}, g = gear || {}; const pick = k => g[k] === 'none' || g[k] === '' ? null : g[k] || D[k] || null; const camo = strip(g.camo) || DEFCAMO[id], L = []; for (const k of ['helmet', 'vest', 'pack', 'pads', 'patch']) { const v = pick(k); if (v && !/_none$/.test(v)) L.push(k === 'patch' ? v + '@' + ((BSMen.suit || {})[id] || 'shirt') : v); } const vst = L.find(v => /^vest/.test(v)); if (vst && !L.some(v => /^pack/.test(v))) L.push(vst + '_b'); /* 배낭이 없을 때만 등 주머니 */ return { camo: TINT[camo] ? camo : DEFCAMO[id], list: L }; }
  function kid(src, gear) { const m = new THREE.MeshStandardMaterial({ map: src.map, normalMap: src.normalMap, roughnessMap: src.roughnessMap, aoMap: src.aoMap || src.roughnessMap, metalness: 0, roughness: 1, vertexColors: !!gear }); m.normalScale.copy(src.normalScale); m.emissive.set(0); GFX.patch(m, { keepNormal: false, key: gear ? 'bsg' : 'bsm' }); (src.userData.kids = src.userData.kids || new Set()).add(m); m.addEventListener('dispose', () => src.userData.kids.delete(m)); return m; }

  /* 뼈대 계산기 (군인용: 꼬임 뼈 포함) */
  function manSkel(id, gear) {
    const M = men[id]; if (!M || !M.geo) throw new Error('모델 없음: ' + id);
    const root = new THREE.Group(), B = M.names.map((n, i) => { const b = new THREE.Bone(); b.name = n; b.position.copy(M.off[i]); return b; }); M.par.forEach((p, i) => (p < 0 ? root : B[p]).add(B[i])); const sk = new THREE.Skeleton(B, M.inv.map(m => m.clone())), N = B.length, F = outfit(id, gear), sph = new THREE.Sphere(new V(0, .9, 0), 1.6), mat = kid(M.src, false), LOD = [[], []];
    camoTex(M, F.camo).then(t => { mat.map = t; mat.needsUpdate = true; }).catch(() => {}); mat.map = (M.camo[F.camo] && M.camo[F.camo].t) || M.camo[DEFCAMO[id]].t || M.src.map;
    const add = (g, m, l) => { const o = new THREE.SkinnedMesh(g, m); o.bind(sk, new THREE.Matrix4()); o.boundingSphere = sph; o.castShadow = true; o.receiveShadow = q() !== 'low'; o.userData.shared = true; o.visible = l === 0; root.add(o); LOD[l].push(o); return o; };
    add(M.geo[0], mat, 0); add(M.geo[1] || M.geo[0], mat, 1); let gm = null; const gg = gearGeo(M, F.list, F.camo); if (gg) { gm = kid(GR.mat, true); for (const l of [0, 1]) add(gg[l], gm, l).castShadow = q() !== 'low'; }
    const W = B.map(() => new Q()), P = B.map(() => new V()), par = M.par, off = M.off, s = { id, M, root, B, J: M.J, par, off, W, P, N, mat, gm, skin: LOD[0], LOD, height: M.height, wear: F.list, rest: (a, b) => M.rest[b].clone().sub(M.rest[a]) };
    s.fk = j => { const k = par[j]; if (k < 0) return P[j]; return P[j].copy(off[j]).applyQuaternion(W[k]).add(P[k]); };
    s.write = () => { for (let i = 0; i < N; i++) { const k = par[i]; if (k < 0) { B[i].quaternion.copy(W[i]); B[i].position.copy(P[i]); } else B[i].quaternion.copy(W[k]).invert().multiply(W[i]); } };
    return s;
  }

  /* ====================== 군인: 움직임 ====================== */
  const FING = { // 손가락 마디별 굽힘(도): 엄지 t, 검지 i, 중지 m, 약지+새끼 g
    grip: { t: [14, 26, 24], i: [18, 30, 14], m: [52, 66, 34], g: [58, 70, 36], ty: 24 }, trig: { t: [14, 26, 24], i: [26, 46, 24], m: [52, 66, 34], g: [58, 70, 36], ty: 24 },
    hold: { t: [4, 16, 16], i: [30, 44, 24], m: [36, 46, 26], g: [42, 48, 26], ty: 6 }, mag: { t: [8, 20, 22], i: [36, 48, 26], m: [40, 52, 28], g: [44, 54, 28], ty: 20 }, open: { t: [0, 6, 6], i: [6, 10, 6], m: [8, 14, 8], g: [12, 18, 10], ty: 0 }, fist: { t: [20, 34, 30], i: [66, 82, 46], m: [70, 84, 46], g: [72, 84, 46], ty: 30 }, limp: { t: [6, 12, 10], i: [14, 24, 14], m: [20, 30, 18], g: [26, 34, 20], ty: 4 }
  };
  /* 1인칭 손뼈(guns/hands.glb)의 쉬는 방향, 왼손 [엄지, 검지, 중지, 약지, 새끼] x 마디 3. 오른손은 y·z 부호만 반대. 마디 앞은 -Z, 살 쪽은 -Y */
  const FR = [[[.1378, -.426, -.6001, .6628], [-.1154, -.0133, -.0015, .9932], [-.0356, -.0071, .0003, .9993]], [[-.0434, -.136, -.081, .9864], [-.0989, .0144, .0092, .9949], [-.0167, -.0018, .0013, .9999]], [[-.0252, .0078, .0535, .9982], [-.0996, -.0134, .0008, .9949], [.0026, .0129, 0, .9999]], [[-.0132, .0889, .0491, .9947], [-.1076, -.021, -.0053, .994], [.0063, .0264, .0003, .9996]], [[-.1065, .1182, -.026, .9869], [-.0682, -.0068, -.0061, .9976], [-.0142, .0134, -.0014, .9998]]], HANDF = .1046;
  const FAX = new V(1, 0, 0), FAY = new V(0, 1, 0), FAZ = new V(0, 0, 1);
  /* 손목 기준 마디 방향: f = [마디1, 2, 3 굽힘, 벌림, 비틀림] x 5 (없으면 쉬는 손) → [5][3] 쿼터니언 */
  function fchain(f, sg) { return FR.map((R, i) => { const q = new Q(), t = new Q(), c = f ? f[i] : [0, 0, 0, 0, 0]; return R.map((r, k) => { q.multiply(t.set(r[0], r[1] * sg, r[2] * sg, r[3]).normalize()); if (!k) q.multiply(t.setFromAxisAngle(FAY, c[3] * sg)).multiply(t.setFromAxisAngle(FAZ, c[4] * sg)); q.multiply(t.setFromAxisAngle(FAX, -c[k])); return q.clone(); }); }); }
  const TYPE = { rifle: 'mag', smg: 'mag', sniper: 'sniper', shotgun: 'shell', launcher: 'break', burner: 'tank', cryo: 'tank' };
  const ease = (u, a, b) => sm((u - a) / (b - a)), pulse = (u, a, b, c, d) => ease(u, a, b) * (1 - ease(u, c, d));
  const qa = new Q(), qb = new Q(), qc = new Q(), qd = new Q(), va = new V(), vb = new V(), vc = new V(), vd = new V(), ve = new V(), vf = new V(), vf0 = new V(), box3 = new THREE.Box3();

  function human(id, gear) {
    if (!MEN[id]) throw new Error('군인이 아님: ' + id);
    const s = manSkel(id, gear), J = s.J, P = s.P, W = s.W, R = s.M.rest, SD = ['L', 'R'], sg = { L: 1, R: -1 }, j = {}; for (const k of SD) { j[k] = {}; for (const n of ['cl', 'ua', 'ut', 'la', 'lt', 'ha', 't1', 't2', 't3', 'i1', 'i2', 'i3', 'm1', 'm2', 'm3', 'g1', 'g2', 'g3', 'ul', 'll', 'ft', 'to']) j[k][n] = J[n + k]; }
    const LEG = R[J.ulL].distanceTo(R[J.llL]) + R[J.llL].distanceTo(R[J.ftL]), HIP = R[J.hip], fx = .115 * LEG / .87, fy = R[J.ftL].y;
    /* 마디 기본값: 방향 v, 굽힘면 법선 n */
    const arm = {}, leg = {}, hand = {}; for (const k of SD) {
      const q_ = j[k], lim2 = (a, m, b, c, pole) => { const v1 = R[b].clone().sub(R[a]), v2 = R[c].clone().sub(R[b]), n = new V().crossVectors(v1, pole); return { a, m, b, c, l1: v1.length(), l2: v2.length(), v1: v1.clone().normalize(), i1: basis(v1, n, new Q()).invert(), i2: basis(v2, n, new Q()).invert() }; };
      arm[k] = lim2(q_.ua, q_.ut, q_.la, q_.ha, new V(sg[k] * .25, -.35, -1)); leg[k] = lim2(q_.ul, -1, q_.ll, q_.ft, Z);
      const f = R[q_.m1].clone().sub(R[q_.ha]).normalize(), u = R[q_.i1].clone().sub(R[q_.g1]), side = u.addScaledVector(f, -u.dot(f)).normalize(), pn = new V().crossVectors(f, side); if (pn.x * sg[k] > 0) pn.negate(); hand[k] = { f, side, pn, len: R[q_.ha].distanceTo(R[q_.m1]), q: {}, inv: basis(f, pn, new Q()).invert(), c: f.clone().multiplyScalar(R[q_.ha].distanceTo(R[q_.m1]) * .80).addScaledVector(pn, .030), ax: new V().crossVectors(f, pn).normalize(), sp: {} }; { const fl = n => { const v = R[q_[n + 2]].clone().sub(R[q_[n + 1]]); return v.addScaledVector(pn, -v.dot(pn)).normalize(); }, m = fl('m'); for (const n of ['i', 'm', 'g']) { const v = fl(n), a = Math.atan2(vf0.crossVectors(v, m).dot(pn), v.dot(m)); hand[k].sp[n] = new Q().setFromAxisAngle(pn, a * .8); } } // 기본 자세의 벌어진 손가락을 모음
    }
    const mount = new THREE.Group(), gunRot = new THREE.Group(); mount.add(gunRot); gunRot.rotation.y = PI; s.root.add(mount);
    const sp = Springs({ hy: [17, .72], hx: [13, .8], hz: [13, .8], hw: [12, .9], hp: [13, .8], hr: [13, .8], sp: [14, .62], sw: [13, .75], sr: [13, .65], nw: [12, .8], np: [13, .7], nr: [12, .6], gx: [20, .7], gy: [19, .62], gz: [26, .55], gp: [18, .55], gw: [18, .62], gr: [17, .6], lf: [17, 1], rf: [17, 1], aim: [13, 1], low: [9, 1], cr: [11, .9], run: [9, 1], air: [13, 1], sl: [12, .95], idle: [3.2, 1] });
    const st = Steps(2, [0, .5]), pocket = R[J.uaR].clone().multiplyScalar(.58).addScaledVector(R[J.clR], .42).add(new V(0, -.030, .098)).sub(R[J.chest]), eye = new V(-.030, .088, .110).multiplyScalar(s.M.height / 1.79);
    const H = { id, root: s.root, s, st, sp, mount, gunMount: gunRot, gun: null, gunId: null, grip: null, dead: 0, act: null, actT: 0, actD: 1, T: Math.random() * 9, mx: 0, my: 0, ads: 0, crouch: 0, calm: 9, fing: { L: 'hold', R: 'grip' } };
    const cur = { L: {}, R: {} }; for (const k of SD) for (const f of ['t', 'i', 'm', 'g']) cur[k][f] = FING.grip[f].slice(); cur.L.ty = cur.R.ty = 10;
    let py = NaN, vy = 0, wasG = true, trig = 0, seed = Math.random() * 99, fid = null, fidT = 3 + Math.random() * 5; const gp = new V(), gq = new Q(), tg = { L: new V(), R: new V() }, hq = { L: new Q(), R: new Q() };
    const GI = { id: null, zb: .22, by: .02, sy: .1, mag: null, m0: new V(), mc: new V(), mp: new V(0, -.1, -.08) };
    /* 총 치수 읽기(개머리판 끝·조준점·탄창). 총 모형은 나중에 채워질 수 있어 준비되면 다시 읽음 */
    function gunInfo() {
      const u = H.gun && H.gun.userData || {}; if (GI.g === H.gun && GI.rd === u.ready) return; GI.g = H.gun; GI.rd = u.ready; if (GI.mag) { GI.mag.removeFromParent(); GI.mag = null; } if (!H.gun) return; if (u.grip) H.grip = u.grip;
      H.gun.updateMatrixWorld(true); const inv = H.gun.matrixWorld.clone().invert(); box3.makeEmpty(); H.gun.traverse(o => { if (o.isMesh && o.geometry) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); box3.union(o.geometry.boundingBox.clone().applyMatrix4(m1.multiplyMatrices(inv, o.matrixWorld))); } });
      if (box3.isEmpty()) return; GI.zb = cl(box3.max.z, .10, .40); GI.sy = u.sight && u.sight.isObject3D && u.sight.position.y || Math.min(.13, box3.max.y); GI.by = .015; GI.mp.set(0, -.09, -.09);
      const A = window.BSTools && BSTools.N && BSTools.N[u.id], ND = A && A.N; if (ND && BSTools.geo) { const k = [u.kit && u.kit.mag, 'mg_std', 'cn_std', ...Object.keys(ND).filter(n => /^(mg|cn)_/.test(n))].find(n => n && ND[n]), g = k && (BSTools.geo(u.id, 'w_' + k) || BSTools.geo(u.id, k)); if (g) { if (!g.boundingBox) g.computeBoundingBox(); g.boundingBox.getCenter(GI.mc); GI.mp.copy(GI.mc).add(ND[k].p); const m = new THREE.Mesh(g, BSTools.material(u.id, 'world', u.kit && u.kit.camo)); m.castShadow = true; m.visible = false; m.userData.shared = true; gunRot.add(m); GI.mag = m; GI.mk = k; GI.m0.copy(ND[k].p); } }
    }
    /* F 가 총마다 풀어 둔 손목 자리·손 방향·손가락 굽힘(손가락 -Z, 손등 +Y) → 내 손 기준으로 바꿈 */
    const HP = new Map(); function handPose(key, k) {
      const A = window.BSTools && BSTools.pose, u = H.gun && H.gun.userData, kit = u && u.kit || {}; let d = A && u && A[u.id] && A[u.id][key], off = null; if (!d) return null;
      const id = u.id + key + k + (key === 'fore' ? (kit.grip || '') + (kit.barrel || '') : ''); let h = HP.get(id); if (h) return h;
      // 앞손: 달아 둔 손잡이가 있으면 그것을, 산탄총은 펌프를 기준으로 잡음(1인칭과 같은 규칙)
      if (key === 'fore') { const e = A.parts && A.parts[kit.grip], so = u.so; if (e && so && so.sk_grip) { d = e; off = so.sk_grip; } else if (d.n && d.n !== 'body') { const as = BSTools.N && BSTools.N[u.id], nd = as && as.N && as.N[d.n]; if (!nd) return null; off = nd.p; } }
      const qq = new Q(...d.q).normalize(), g = v => new V(-v.x, v.y, -v.z), F = g(new V(0, 0, -1).applyQuaternion(qq)), N2 = g(new V(0, -1, 0).applyQuaternion(qq)), R2 = 180 / PI, f = d.f.map(a => a.slice(0, 3).map(x => x * R2)), P2 = FING[key === 'fore' ? 'hold' : key.startsWith('hold') ? 'mag' : 'grip'];
      h = { p: new V(-d.p[0], d.p[1], -d.p[2]).add(off ? g(off) : new V()), F, N: N2, hc: hand[k].c.clone().applyQuaternion(basis(F, N2, new Q()).multiply(hand[k].inv)), fing: { t: P2.t, ty: P2.ty, i: f[1], m: f[2], g: f[3].map((x, i) => (x + f[4][i]) / 2), D: fdelta(k, d.f) } }; const sc = 1 - hand[k].len / HANDF; h.p.addScaledVector(F, .072 * sc).addScaledVector(N2, .0215 * sc); /* 손 크기가 달라도 손바닥이 닿는 자리는 같게 */ HP.set(id, h); return h;
    }
    /* 1인칭 손 모양 → 내 손뼈를 쉬는 자세에서 돌릴 양. 약지와 새끼는 한 뼈라 둘의 중간 */
    function fdelta(k, f) {
      const h = hand[k], q_ = j[k], T = fchain(f, sg[k]), R1 = fchain(null, sg[k]), C = basis(h.f, h.pn, new Q()).multiply(basis(new V(0, 0, -1), new V(0, -1, 0), new Q()).invert()), D = {}; if (f.length < 5) return null;
      [['t', 0, 0], ['i', 1, 1], ['m', 2, 2], ['g', 3, 4]].forEach(([n, a, b]) => { D[n] = [0, 1, 2].map(i => { const t = T[a][i].clone(), r = R1[a][i].clone(); if (b !== a) { t.slerp(T[b][i], .5); r.slerp(R1[b][i], .5); } const dir = (w, x, y, z) => new V(x, y, z).applyQuaternion(w).applyQuaternion(C), rf = i < 2 ? R[q_[n + (i + 2)]].clone().sub(R[q_[n + (i + 1)]]).normalize() : dir(r, 0, 0, -1), rn = dir(r, 0, -1, 0); rn.addScaledVector(rf, -rn.dot(rf)).normalize(); return basis(dir(t, 0, 0, -1), dir(t, 0, -1, 0), new Q()).multiply(basis(rf, rn, new Q()).invert()); }); }); return D;
    }
    const gunHand = (h, c, F, N2) => { c.copy(h.p).add(h.hc).applyQuaternion(gq).add(gp); F.copy(h.F).applyQuaternion(gq); N2.copy(h.N).applyQuaternion(gq); };
    H.reset = () => { H.dead = 0; H.act = null; st.pw = 0; st.px = NaN; py = NaN; mount.visible = true; sp.snap(); s.root.visible = true; H.calm = 9; H.fade = 0; H.rag = null; };
    H.play = (n, dur) => { if (H.dead) return; magBack(); H.act = n; H.actT = 0; H.actD = dur || .5; H.ev = 0; H.calm = 0; };
    H.fire = k => { H.calm = 0; trig = .12; sp.v.gz -= 1.0 * k; sp.v.gp -= 130 * k; sp.v.gy += .12 * k; sp.v.sp -= 46 * k; sp.v.sw -= (20 + Math.random() * 26) * k; sp.v.hz -= .16 * k; sp.v.np -= 26 * k; sp.v.gw += (Math.random() - .5) * 50 * k; };
    H.hit = (dx, dz, p) => { H.calm = 0; const c = Math.cos(s.root.rotation.y), n = Math.sin(s.root.rotation.y), lx = dx * c - dz * n, lz = dx * n + dz * c; p = Math.min(p, 1); sp.v.sp += lz * 430 * p; sp.v.sr -= lx * 400 * p; sp.v.sw += (lx > 0 ? 1 : -1) * (.4 + Math.random() * .6) * 340 * p; sp.v.np += lz * 460 * p; sp.v.nr -= lx * 400 * p; sp.v.hz += lz * 1.5 * p; sp.v.hx += lx * 1.3 * p; sp.v.hy -= 1.1 * p; sp.v.gp += 190 * p; sp.v.gy -= .7 * p; H.lx = lx; H.lz = lz; };
    function magBack() { if (GI.mag) GI.mag.visible = false; }

    /* 손: 가운데 c, 손가락 방향 F, 손바닥 방향 N (모두 뿌리 기준) */
    function setHand(k, c, F, N2) { const h = hand[k]; basis(vd.copy(F), ve.copy(N2), hq[k]).multiply(h.inv); tg[k].copy(c).addScaledVector(vf.copy(h.c).applyQuaternion(hq[k]), -1); }
    const gunPt = (v, o) => o.set(-v[0], v[1], -v[2]).applyQuaternion(gq).add(gp);
    /* 팔·다리 두 마디 풀이. 윗마디 꼬임은 절반만 어깨에 */
    function ik(L, tgt, pole, soft) {
      const root = s.fk(L.a), d = t1.copy(tgt).sub(root); let D2 = d.length(); const mx = (L.l1 + L.l2) * .999, soft0 = mx * .94; if (D2 < 1e-5) { d.set(0, -1, 0); D2 = .01; } d.normalize(); D2 = Math.max(D2, Math.abs(L.l1 - L.l2) + .02, soft ? .30 * mx : .24 * mx); if (D2 > soft0) D2 = soft0 + (mx - soft0) * (1 - Math.exp(-(D2 - soft0) / (mx - soft0)));
      const a = (L.l1 * L.l1 - L.l2 * L.l2 + D2 * D2) / (2 * D2), h = Math.sqrt(Math.max(0, L.l1 * L.l1 - a * a)), p = t2.copy(pole).addScaledVector(d, -pole.dot(d)); if (p.lengthSq() < 1e-6) p.set(0, 0, 1).addScaledVector(d, -d.z); p.normalize();
      const n = t3.crossVectors(d, p), kn = t4.copy(root).addScaledVector(d, a).addScaledVector(p, h), e = va.copy(root).addScaledVector(d, D2);
      vb.copy(kn).sub(root).normalize(); basis(vb, n, qa).multiply(L.i1); if (L.m >= 0) { qb.copy(W[s.par[L.a]]); vc.copy(L.v1).applyQuaternion(qb); qc.setFromUnitVectors(vc, vb).multiply(qb); W[L.a].copy(qc).slerp(qa, .45); s.fk(L.m); W[L.m].copy(qa); } else W[L.a].copy(qa);
      s.P[L.b].copy(kn); vc.copy(e).sub(kn).normalize(); basis(vc, n, W[L.b]).multiply(L.i2); s.P[L.c].copy(e);
    }
    /* 손목과 손가락 */
    function fingers(k, pose, dt) {
      const q_ = j[k], h = hand[k], hw = W[q_.ha], c = cur[k], u = 1 - Math.exp(-16 * dt), T = pose && pose.t ? pose : FING[pose] || FING.grip, sd = h.ax; s.fk(q_.ha); c.ty += (T.ty - c.ty) * u; const DD = T.D || null;
      for (const f of ['t', 'i', 'm', 'g']) { let a = 0; for (let i = 0; i < 3; i++) { c[f][i] += (T[f][i] - c[f][i]) * u; a += c[f][i]; const b = q_[f + (i + 1)]; s.fk(b); if (f === 't') { qa.setFromAxisAngle(vd.copy(h.pn).addScaledVector(sd, 0).normalize(), (k === 'L' ? 1 : -1) * -a * .35 * D); qb.setFromAxisAngle(ve.copy(h.f), (k === 'L' ? 1 : -1) * c.ty * D); qc.setFromAxisAngle(sd, -a * .55 * D); qd.copy(qb).multiply(qc).multiply(qa); } else { qa.setFromAxisAngle(sd, a * D * H.cs[k]); qd.copy(qa).multiply(h.sp[f]); } if (DD) qd.copy(DD[f][i]); const cq = h.q[f + i] || (h.q[f + i] = qd.clone()); cq.slerp(qd, DD ? u : Math.max(u, .6)); W[b].copy(hw).multiply(cq); } }
    }
    H.cs = {}; for (const k of SD) { qa.setFromAxisAngle(hand[k].ax, .3); H.cs[k] = vd.copy(hand[k].f).applyQuaternion(qa).dot(hand[k].pn) > 0 ? 1 : -1; }

    /* ---------- 쓰러짐: 관절 한계가 있는 물리 인형 ---------- */
    const RN = ['ulL', 'ulR', 'uaL', 'uaR', 'head', 'llL', 'llR', 'ftL', 'ftR', 'laL', 'laR', 'haL', 'haR', 'top'], RI = {}; RN.forEach((n, i) => { RI[n] = i; }); const RR = [.13, .13, .11, .11, .10, .075, .075, .05, .05, .055, .055, .045, .045, .10], RM = [4, 4, 4, 4, 2, 2, 2, 1, 1, 1, 1, .6, .6, 2];
    function startRag(dx, dz) {
      const c = Math.cos(s.root.rotation.y), n = Math.sin(s.root.rotation.y), lx = dx * c - dz * n, lz = dx * n + dz * c, vx = st.vx * c - st.vz * n, vz = st.vx * n + st.vz * c, kind = Math.floor(Math.random() * 4), R2 = H.rag = { p: [], o: [], kind, t: 0, c: [], tone: [.55, .9, .35, .7][kind] };
      P.top = P.top || new V(); P.top.copy(va.set(0, .17, .02).applyQuaternion(W[J.head]).add(P[J.head])); RN.forEach((nm, i) => { const p = (nm === 'top' ? P.top : P[J[nm]]).clone(), o = p.clone(), hgt = p.y / 1.5, push = [1.5, .5, 2.3, 1.1][kind] * hgt; const sp1 = kind === 3 ? (nm.endsWith('L') ? 1.1 : nm.endsWith('R') ? -1.1 : 0) : 0; o.x -= (vx * .8 + lx * push) / 60; o.z -= (vz * .8 + lz * push + sp1) / 60; o.y -= (vy * .5) / 60; if (/^ll/.test(nm)) o.z -= [1.2, 1.9, .5, 1.3][kind] / 60; R2.p.push(p); R2.o.push(o); });
      const D0 = (a, b) => a === 'top' || b === 'top' ? P.top.distanceTo(P[J[a === 'top' ? b : a]]) : R[J[a]].distanceTo(R[J[b]]), C = (a, b, lo, hi, w) => { const d = D0(a, b); R2.c.push([RI[a], RI[b], d * lo, d * hi, w || 1]); };
      C('ulL', 'ulR', 1, 1); C('uaL', 'uaR', .9, 1.02); for (const a of SD) for (const b of SD) C('ul' + a, 'ua' + b, .84, 1.01); C('head', 'uaL', .88, 1.06); C('head', 'uaR', .88, 1.06); R2.c.push([RI.head, RI.top, .17, .17, 1]); C('head', 'ulL', .82, 1.02); C('head', 'ulR', .82, 1.02);
      const hd = R[J.head].distanceTo(R[J.ulL]) + .13; for (const k of SD) { R2.c.push([RI.top, RI['ul' + k], hd * .78, hd * 1.03, 1]); C('ul' + k, 'll' + k, 1, 1); C('ll' + k, 'ft' + k, 1, 1); C('ua' + k, 'la' + k, 1, 1); C('la' + k, 'ha' + k, 1, 1); const L = leg[k].l1 + leg[k].l2; R2.c.push([RI['ul' + k], RI['ft' + k], L * .42, L * .995, 1]); const A = arm[k].l1 + arm[k].l2; R2.c.push([RI['ua' + k], RI['ha' + k], A * .35, A * .99, 1]); R2.c.push([RI['ha' + k], RI['ul' + (k === 'L' ? 'R' : 'L')], .24, 9, 1]); R2.c.push([RI['la' + k], RI['ul' + k], .20, 9, 1]); R2.c.push([RI['ll' + k], RI['ua' + k], .46, 9, .5]); }
      R2.c.push([RI.llL, RI.llR, .15, .95, .6]); R2.c.push([RI.ftL, RI.ftR, .13, 1.1, .6]);
    }
    function ragStep(dt) {
      const r = H.rag, p = r.p, o = r.o; let n = Math.max(1, Math.round(dt * 120)); const h = dt / n, k = h * 60 > 0 ? h * 60 : 1;
      for (let z = 0; z < n; z++) {
        r.t += h; const last = r.h || 1 / 60, rt = h / last; r.h = h; if (z === 0 && !r.ini) { r.ini = 1; }
        for (let i = 0; i < p.length; i++) { const a = p[i], b = o[i], f = .996, vx = (a.x - b.x) * f * rt, vy2 = (a.y - b.y) * f * rt, vz = (a.z - b.z) * f * rt; b.copy(a); a.x += vx; a.y += vy2 - 9.8 * h * h; a.z += vz; }
        // 처음에는 다리에 힘이 조금 남아 무릎부터 꺾인다
        const hold = Math.max(0, 1 - r.t / r.tone); if (hold > 0) { const f = 9.8 * h * h * hold * .9; for (const i of [0, 1, 2, 3, 4, 13]) p[i].y += f; }
        for (let it = 0; it < 7; it++) {
          for (const c of r.c) { const a = p[c[0]], b = p[c[1]], dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-5, w = d < c[2] ? c[2] : d > c[3] ? c[3] : 0; if (!w) continue; const g = (d - w) / d * c[4], ma = RM[c[0]], mb = RM[c[1]], u = mb / (ma + mb), v = 1 - u; a.x += dx * g * u; a.y += dy * g * u; a.z += dz * g * u; b.x -= dx * g * v; b.y -= dy * g * v; b.z -= dz * g * v; }
          // 무릎은 앞으로만, 팔꿈치는 뒤로만
          ragFrame(r); for (let y = 0; y < 2; y++) { const L = y ? 'R' : 'L'; for (const [a, b, c, g, sgn] of [['ul', 'll', 'ft', r.fw, 1], ['ua', 'la', 'ha', r.fc, -1]]) { const A = p[RI[a + L]], B2 = p[RI[b + L]], C2 = p[RI[c + L]], m = va.copy(A).add(C2).multiplyScalar(.5), e = vb.copy(B2).sub(m).dot(g) * sgn; if (e < .004) { const x = (.004 - e) * sgn; B2.addScaledVector(g, x * .6); A.addScaledVector(g, -x * .2); C2.addScaledVector(g, -x * .2); } } }
          const face = r.fc.y; for (let i = 0; i < p.length; i++) { const rr = RR[i] + (i === 2 || i === 3 ? (face > 0 ? .02 + (H.packD || 0) * face : -.045 * face) : i === 4 || i === 13 ? .03 : 0); if (p[i].y < rr) { p[i].y = rr; const a = p[i], b = o[i], fr = .55; b.x += (a.x - b.x) * fr * .3; b.z += (a.z - b.z) * fr * .3; if (b.y < a.y - .02) b.y = a.y - .004; } }
        }
        if (r.t > 1.6) { const g = Math.min(.25, (r.t - 1.6) * .3); for (let i = 0; i < p.length; i++) o[i].lerp(p[i], g); }
      }
    }
    function ragFrame(r) { const p = r.p, up = vd.copy(p[2]).add(p[3]).sub(p[0]).sub(p[1]).normalize(); (r.fw = r.fw || new V()).crossVectors(vc.copy(p[0]).sub(p[1]), up).normalize(); (r.fc = r.fc || new V()).crossVectors(vc.copy(p[2]).sub(p[3]), up).normalize(); }
    // 몸통과 장비의 바깥 점(뼈마다 14방향): 쓰러졌을 때 실제 겉모양이 바닥에 닿게 함
    function hull() {
      const D14 = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1],[1,1,1],[-1,1,1],[1,-1,1],[-1,-1,1],[1,1,-1],[-1,1,-1],[1,-1,-1],[-1,-1,-1]], best = {}, want = new Set([J.hip, J.spine, J.chest, J.head]);
      for (const m of s.LOD[0]) { const g = m && m.geometry; if (!g || !g.attributes.skinIndex) continue; const a = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, B = m.skeleton.bones; for (let i = 0; i < a.count; i++) { let k = 0; for (let n = 1; n < 4; n++) if (sw.getComponent(i, n) > sw.getComponent(i, k)) k = n; const b = J[B[si.getComponent(i, k)].name]; if (!want.has(b)) continue; const x = a.getX(i), y = a.getY(i), z = a.getZ(i), L = best[b] || (best[b] = D14.map(() => [-1e9])); D14.forEach((d, n) => { const v = x * d[0] + y * d[1] + z * d[2]; if (v > L[n][0]) L[n] = [v, x, y, z]; }); } }
      return Object.keys(best).map(b => [+b, best[b].map(v => new V(v[1], v[2], v[3]).sub(R[b]))]);
    }
    function sunk() { let y = 0; for (const [b, L] of H.hull || (H.hull = hull())) for (const v of L) y = Math.min(y, va.copy(v).applyQuaternion(W[b]).y + P[b].y); return -y; }
    function ragPose(dt) {
      const r = H.rag, p = r.p; ragFrame(r); const m = new THREE.Matrix4(), up = new V().copy(p[2]).add(p[3]).sub(p[0]).sub(p[1]).normalize(), set = (o, x, y) => { const X2 = vb.copy(x).normalize(), Z2 = vc.crossVectors(X2, y).normalize(), Y2 = vd.crossVectors(Z2, X2); m.makeBasis(X2, Y2, Z2); o.setFromRotationMatrix(m); };
      set(W[J.hip], va.copy(p[0]).sub(p[1]), up); set(qa, ve.copy(p[2]).sub(p[3]), up); const c0 = va.copy(R[J.ulL]).add(R[J.ulR]).multiplyScalar(.5).sub(HIP).applyQuaternion(W[J.hip]); P[J.hip].copy(p[0]).add(p[1]).multiplyScalar(.5).sub(c0); W[J.chest].copy(qa); W[J.spine].copy(W[J.hip]).slerp(W[J.chest], .5); s.fk(J.spine); s.fk(J.chest); s.fk(J.neck); s.fk(J.pk); W[J.pk].copy(W[J.chest]);
      const hu = new V().copy(p[13]).sub(p[4]).normalize(); qb.copy(W[J.chest]); vc.set(0, 1, .05).normalize().applyQuaternion(qb); qc.setFromUnitVectors(vc, hu); W[J.head].copy(qc).multiply(qb); W[J.neck].copy(W[J.chest]).slerp(W[J.head], .5); s.fk(J.head); if (P[J.head].y < .105) { const up2 = .105 - P[J.head].y; P[J.hip].y += up2 * .5; s.fk(J.spine); s.fk(J.chest); s.fk(J.neck); s.fk(J.head); s.fk(J.pk); }
      { const d = sunk(); if (d > 0) { P[J.hip].y += d; s.fk(J.spine); s.fk(J.chest); s.fk(J.neck); s.fk(J.head); s.fk(J.pk); } }
      for (const k of SD) {
        const q_ = j[k]; s.fk(q_.cl); W[q_.cl].copy(W[J.chest]); const e = new V().copy(p[RI['la' + k]]), hh = new V().copy(p[RI['ha' + k]]), a0 = s.fk(q_.ua), pole = new V().copy(e).sub(va.copy(a0).add(hh).multiplyScalar(.5)); if (pole.lengthSq() < 1e-4) pole.copy(r.fc).negate(); hh.add(vf.copy(a0).sub(p[RI['ua' + k]])); hh.y = Math.max(hh.y, .05); ik(arm[k], hh, pole); W[q_.lt].copy(W[q_.la]); s.fk(q_.lt); W[q_.ha].copy(W[q_.la]);
        { const t3 = J['m3' + k]; vd.copy(R[t3]).sub(R[q_.ha]); const l = vd.length() + .02; ve.copy(vd).normalize().applyQuaternion(W[q_.ha]); const need = (.045 - P[q_.ha].y) / l; if (ve.y < need) { const w = new V(ve.x, 0, ve.z); if (w.lengthSq() < .01) w.copy(r.fw).setY(0); w.normalize().multiplyScalar(Math.sqrt(Math.max(.02, 1 - need * need))); w.y = need; qb.setFromUnitVectors(ve, w.normalize()); W[q_.ha].premultiply(qb); } } // 손가락이 바닥을 뚫지 않게 손목을 젖힘
        fingers(k, 'limp', dt);
        const fo = new V().copy(p[RI['ft' + k]]), b0 = s.fk(q_.ul), pl = new V().copy(p[RI['ll' + k]]).sub(va.copy(b0).add(fo).multiplyScalar(.5)); if (pl.lengthSq() < 1e-4) pl.copy(r.fw); fo.add(vf.copy(b0).sub(p[RI['ul' + k]])); fo.y = Math.max(fo.y, .075); ik(leg[k], fo, pl); qa.setFromAxisAngle(X, 24 * D * Math.min(1, r.t * 2)); W[q_.ft].copy(W[q_.ll]).multiply(qa); s.fk(q_.to); // 발끝이 땅을 뚫지 않게
        vd.copy(R[q_.to]).sub(R[q_.ft]).normalize(); ve.copy(vd).applyQuaternion(W[q_.ft]); const ty = P[q_.ft].y + ve.y * .2; if (ty < .035) { const w = new V(ve.x, 0, ve.z); if (w.lengthSq() < .02) w.set(r.fw.x, 0, r.fw.z); w.normalize().multiplyScalar(Math.sqrt(Math.max(.02, 1 - Math.pow((.035 - P[q_.ft].y) / .2, 2)))); w.y = Math.max(-1, (.035 - P[q_.ft].y) / .2); qb.setFromUnitVectors(ve, w.normalize()); W[q_.ft].premultiply(qb); s.fk(q_.to); } W[q_.to].copy(W[q_.ft]);
      }
    }
    H.packD = (s.wear || []).some(v => /^pack_/.test(v)) ? .17 : .03; // 등에 멘 것의 두께(쓰러질 때 바닥에 묻히지 않게)
    H.die = (dx, dz) => { magBack(); H.dead = .0001; H.act = null; dx = dx || 0; dz = dz || 0; s.fk(J.spine); startRag(dx, dz); H.gv = new V((Math.random() - .5) * .8, .9, .5); H.ga = new V(Math.random() - .5, Math.random() - .5, 1).normalize(); H.gs = (Math.random() < .5 ? -1 : 1) * (3 + Math.random() * 3); };

    /* ---------- 장전 등 손 동작 (u=0~1) : 왼손 목표·손가락·총 기울기 ---------- */
    const KEY = { c: new V(), F: new V(), N: new V(), w: 0, pose: 'hold' }, belt = new V(.215, -.02, .10), bag = new V(.20, .02, .12);
    const pouchPt = (o, v) => o.copy(v).applyQuaternion(W[J.hip]).add(P[J.hip]);
    // 새 탄창: 주머니에서 꺼낸 뒤 총에 끼울 때까지 왼손에 보임
    function magHand(show) { const m = GI.mag; if (!m) return; m.visible = show; if (!show) return; if (KEY.ci) { va.copy(KEY.c).sub(KEY.ci).applyQuaternion(qa.copy(gq).invert()); m.position.set(-va.x, va.y, -va.z).add(GI.m0); } else { va.copy(KEY.c).sub(gp).applyQuaternion(qa.copy(gq).invert()); m.position.set(-va.x, va.y, -va.z).sub(GI.mc); } }
    function actPose(t, dt) {
      const a = H.act, u = H.actT / H.actD, K = KEY; K.w = 0; K.rw = 0; if (!a) return; const MH = H.act === 'reload' && GI.mag ? handPose('hold_' + GI.mk, 'L') : null, mp = gunPt([GI.mp.x, GI.mp.y, GI.mp.z], ve.clone()); if (MH) { mp.copy(MH.p).add(va.set(-GI.m0.x, GI.m0.y, -GI.m0.z)).add(MH.hc).applyQuaternion(gq).add(gp); K.ci = (K.ci || new V()).copy(mp); } const MP = MH ? MH.fing : 'mag', G = H.grip || DG;
      const toF = (x, y, z) => K.F.set(-x, y, -z).applyQuaternion(gq), toN = (x, y, z) => K.N.set(-x, y, -z).applyQuaternion(gq);
      if (a === 'reload') {
        const ty = TYPE[H.gunId] || 'mag'; K.w = pulse(u, 0, .07, .90, 1); pouchPt(vb, belt);
        if (ty === 'mag' || ty === 'sniper') { // 탄창 빼서 버리고 → 주머니 → 끼우고 툭 치고 → 노리쇠
          const out = ease(u, .12, .20), go = ease(u, .22, .36), back = ease(u, .42, .58), up = ease(u, .58, .64), slap = pulse(u, .66, .69, .70, .74), bolt = ease(u, .74, .82); va.copy(mp); vc.set(0, -.09, 0).applyQuaternion(gq); va.addScaledVector(vc, out * (1 - back) + (back > 0 && up < 1 ? (1 - up) * back : 0)); K.c.copy(va).lerp(vb, go * (1 - back)); if (slap) K.c.addScaledVector(vc, .45 * slap); K.pose = MP; if (MH) { K.F.copy(MH.F).applyQuaternion(gq); K.N.copy(MH.N).applyQuaternion(gq); } else { toF(.35, .55, -.75); toN(.92, .1, .1); }
          if (bolt > 0) { const h = ty === 'sniper' ? [-.05, .05, .02] : [-.035, .055, -.03 + .05 * pulse(u, .82, .85, .86, .90)]; gunPt(h, vc); K.c.lerp(vc, bolt); K.pose = 'fist'; toF(.5, .3, -.8); toN(.8, -.5, 0); }
          t.gp -= 14 * pulse(u, .04, .14, .72, .86); t.gr -= 20 * pulse(u, .04, .14, .70, .84); t.gw += 6 * pulse(u, .04, .14, .7, .84); t.gy += .03 * pulse(u, .04, .14, .7, .84); t.np += 15 * pulse(u, .06, .16, .62, .76); t.nw += 6 * pulse(u, .2, .3, .4, .5); if (u > .60 && u < .64) sp.v.gy += dt * 9; if (u > .69 && u < .72) sp.v.gy += dt * 12; if (u > .85 && u < .89) sp.v.gz -= dt * 9;
          magHand(u > .36 && u < .645);
        } else if (ty === 'shell') { const n = 4, v = cl((u - .08) / .80, 0, .9999) * n, f = v % 1; gunPt([0, -.005, -.10], va); K.c.copy(va).lerp(vb, pulse(f, .05, .42, .55, .92)); K.pose = 'mag'; toF(.3, .5, -.8); toN(.3, .95, 0); t.gp -= 10 * K.w; t.gr -= 26 * K.w; t.gy += .02 * K.w; t.np += 12 * K.w; if (f > .93) sp.v.gy += dt * 7; if (u > .9 && u < .94) sp.v.gz -= dt * 10; }
        else if (ty === 'break') { const go = pulse(u, .24, .40, .50, .64); gunPt([0, .03, -.12], va); K.c.copy(va).lerp(vb, go); K.pose = 'mag'; toF(.5, .2, -.8); toN(.7, .6, 0); t.gp += 26 * pulse(u, .08, .2, .68, .8); t.gr -= 12 * K.w; t.gy -= .02 * K.w; t.np += 16 * K.w; if (u > .70 && u < .74) sp.v.gp -= dt * 900; }
        else { const go = pulse(u, .20, .36, .46, .62); va.copy(mp); K.c.copy(va).lerp(vb, go); K.pose = MP; if (MH) { K.F.copy(MH.F).applyQuaternion(gq); K.N.copy(MH.N).applyQuaternion(gq); } else { toF(.4, .5, -.7); toN(.9, .3, 0); } t.gp -= 8 * K.w; t.gr -= 24 * K.w; t.np += 14 * K.w; magHand(u > .42 && u < .66); }
      } else if (a === 'melee') { const w = ease(u, 0, .28) * (1 - ease(u, .30, .42)), h = pulse(u, .30, .44, .58, 1); t.gz += -.07 * w + .24 * h; t.gy += .02 * w + .03 * h; t.gw += 24 * w - 10 * h; t.gr += 30 * w - 24 * h; t.sw += 26 * w - 34 * h; t.sp += 10 * h - 3 * w; t.hz += .09 * h - .03 * w; t.gp += 6 * h; }
      else if (a === 'throw') { // 오른손으로 던지고 왼손은 총을 든 채 내림
        K.rw = pulse(u, 0, .10, .80, .98); const w = ease(u, .12, .40), h = ease(u, .44, .62), f = ease(u, .62, .8); va.set(-.20, -.12, .22); va.lerp(vc.set(-.34, .20, -.20), w); va.lerp(vc.set(-.20, .30, .30), h); va.lerp(vc.set(.05, -.18, .42), f); va.applyAxisAngle(Y, t.sw * D * .5); K.rc = (K.rc || new V()).copy(va).add(P[J.uaR]).add(vc.set(.06, 0, 0)); K.rF = (K.rF || new V()).set(.1, 1 - 1.3 * h, -.4 * w + 1.2 * h).normalize(); K.rN = (K.rN || new V()).set(.25, .1, 1 - .9 * f).normalize(); K.rp = u < .56 ? 'mag' : 'open'; t.gy -= .12 * K.rw; t.gp += 34 * K.rw; t.gw += 20 * K.rw; t.gz -= .02 * K.rw; t.sw += -30 * w * (1 - h) + 34 * h * (1 - f * .6); t.sp += -8 * w * (1 - h) + 18 * h * (1 - f * .5); t.hz += -.04 * w + .11 * h; t.hw += -12 * w * (1 - h); }
      else if (a === 'swap') { const k = Math.sin(PI * cl(u, 0, 1)); t.gp += 58 * k; t.gy -= .16 * k; t.gw += 24 * k; t.np += 10 * k; t.sp += 4 * k; }
      else if (a === 'check') { K.w = pulse(u, .05, .2, .75, .95); gunPt([-.03, .05, -.02], K.c); K.pose = 'mag'; toF(.5, .2, -.8); toN(.8, -.3, 0); t.gr -= 32 * K.w; t.gp -= 22 * K.w; t.gy += .05 * K.w; t.np += 14 * K.w; }
      else if (a === 'strap') { K.w = pulse(u, .08, .28, .74, .95); va.set(-.01, .06 + Math.sin(H.T * 9) * .006, .15).applyQuaternion(W[J.chest]).add(P[J.chest]); K.c.copy(va); K.pose = 'mag'; K.F.set(-.85, .35, -.2); K.N.set(-.1, .1, -1); t.np += 20 * K.w; t.nw += 8 * K.w; }
    }
    const DG = { r: [0, -.05, 0], l: [0, -.03, -.24] };

    /* o:{pitch, ground, crouch, slide, sprint, ads, yawRate, menu} — root.position/rotation.y 는 부르는 쪽이 정함 */
    H.update = (dt, o) => {
      dt = Math.min(dt, .05); H.T += dt; o = o || {}; const r = s.root, T = H.T, yaw = r.rotation.y, t = sp.t, x = sp.x; for (const k in t) t[k] = 0; gunInfo();
      if (Math.abs(r.position.y - py) < 2 && dt > 0) vy = mix(vy, (r.position.y - py) / dt, Math.min(1, dt * 18)); else vy = 0; py = r.position.y; lod();
      if (H.dead > 0) { H.dead += dt; ragStep(dt); ragPose(dt); dropGun(dt); s.write(); const e = H.dead - 5; if (e > 0) s.B[J.hip].position.y -= e * .25; r.visible = e < 1.4; return 0; }
      track(st, dt, r.position.x, r.position.z); const gnd = o.ground !== false;
      if (!wasG && gnd) { const k = cl(-vy * .2, .25, 1.5); sp.v.hy -= k * 1.3; sp.v.sp += 70 * k; sp.v.gy -= .5 * k; sp.v.np += 40 * k; } wasG = gnd;
      const c = Math.cos(yaw), n = Math.sin(yaw), vf0 = st.vx * n + st.vz * c, vs = st.vx * c - st.vz * n, v0 = Math.hypot(vf0, vs), mk = cl(v0 / 2, 0, 1), pitch = cl(o.pitch || 0, -1.35, 1.35) / D;
      H.calm = o.ads || v0 > .5 || H.act === 'reload' ? 0 : H.calm + dt; trig -= dt;
      let ma = v0 > .5 ? Math.atan2(vs, vf0) : 0; const back = Math.abs(ma) > 1.75; if (back) ma = wrap(ma + PI); ma = cl(ma, -1.05, 1.05) * mk;
      t.run = o.sprint && v0 > 2 ? 1 : 0; t.cr = o.crouch && !o.slide ? 1 : 0; t.sl = o.slide ? 1 : 0; t.air = gnd ? 0 : 1; t.aim = o.ads ? 1 : 0; t.idle = H.calm > 3.2 ? 1 : 0;
      const la = cl(st.ax * n + st.az * c, -26, 26), ls = cl(st.ax * c - st.az * n, -26, 26), run = cl(x.run, 0, 1), cr = cl(x.cr, 0, 1), sl = cl(x.sl, 0, 1), air = cl(x.air, 0, 1), aim = cl(x.aim, 0, 1), idle = cl(x.idle, 0, 1), jog = cl((v0 - 2.2) / 3.5, 0, 1), br = Math.sin(T * (1.7 + jog * 2.2)), sway = Math.sin(T * .47 + seed), sway2 = Math.sin(T * .31 + seed * 2);
      /* 몸통: 무릎 살짝 굽히고 앞으로 기댄 사격 자세 */
      const bl = (1 - mk * .75) * (1 - run), BL = -20 * (1 - run * .7) * (1 - idle * .35); // 왼어깨가 앞
      t.hy = LEG * (-.030 - .012 * jog - .25 * cr - .56 * sl + idle * .018) + br * .002; t.hw = ma / D * .8 + BL * .55 * bl; t.hp = la * .35 + cl(vf0, -6, 8) * .75 + run * 5 + cr * 8 - sl * 30 + 2; t.hr = -ls * .35 - vs * .35 + idle * sway2 * 1.6; t.hz = -cr * .03 - sl * .05 + .012; t.hx = idle * sway * .018;
      t.sp = 9 - idle * 5 + cr * 8 + run * 9 + jog * 3 + la * .55 - pitch * .30 + br * .9 - sl * 22 + aim * 2; t.sw = BL + br * .4; t.sr = -ls * .55 + aim * 1; t.np = -pitch * .62 + 1 + aim * 5 + run * -4 + idle * 1; t.nr = aim * -7 - 1; t.nw = (1 - idle) * 0 + idle * (Math.sin(T * .43 + seed) * 16 + Math.sin(T * .19) * 12) * .8;
      /* 총: 쏠 때는 수평, 뛸 때는 가슴에 비스듬히, 쉴 때는 총구를 아래로 */
      const pk = run * (1 - sl); t.gp = pk * -24 + idle * 34 * (1 - aim); t.gw = pk * 52 + idle * 16 + Math.sin(T * 1.1) * .5; t.gr = pk * 8 - 2 - idle * 6; t.gx = pk * .055 + idle * .02; t.gy = -.045 * (1 - aim) + br * .002 - pk * .075 - idle * .055; t.gz = -pk * .03;
      if (air) { t.sp += air * (vy > 0 ? -3 : 8); t.gp -= air * 5; t.gy += air * .015; }
      // 메뉴에서 쉴 때 가끔 하는 행동
      if (idle > .9 && !H.act) { fidT -= dt; if (fidT < 0) { const A = ['check', 'strap', 'roll', 'look']; H.act = A[Math.floor(Math.random() * 4)]; H.actT = 0; H.actD = { check: 2.6, strap: 2.4, roll: 1.6, look: 3 }[H.act]; fidT = 5 + Math.random() * 7; } }
      if (H.act) { H.actT += dt; const u = H.actT / H.actD; if (u >= 1) { H.act = null; magBack(); } else if (H.act === 'roll') { const k = Math.sin(PI * u); t.nr += 13 * Math.sin(TAU * u); t.sr += 3 * Math.sin(TAU * u); t.gy += .012 * k; } else if (H.act === 'look') { const k = pulse(u, 0, .25, .75, 1); t.nw += 46 * Math.sin(TAU * u) * k; t.sw += 12 * Math.sin(TAU * u) * k; } }
      actPose(t, dt); t.lf = KEY.w ? KEY.w : 0; t.rf = KEY.rw || 0;
      sp.step(dt, 1);
      /* 발 디디기 */
      H.want = gnd && x.sl < .35; const hm = H.hm || (H.hm = [[0, 0], [0, 0]]), sq = 1 + cr * .25; hm[0][0] = fx * sq * (1 - .25 * jog); hm[0][1] = (.13 * (1 - idle * .5) + cr * .16) * LEG / .87; hm[1][0] = -fx * sq * (1 - .25 * jog) * (1 + idle * .1); hm[1][1] = (-.13 * (1 - idle * .5) - cr * .20) * LEG / .87;
      plant(st, dt, { x: r.position.x, z: r.position.z, yaw: yaw + (BL * .5 * bl + ma / D * .55) * D, leg: LEG, home: hm.map(h => { const a = -(BL * .5 * bl + ma / D * .55) * D, ca = Math.cos(a), sa = Math.sin(a); return [h[0] * ca + h[1] * sa, -h[0] * sa + h[1] * ca]; }), want: H.want, reach: (1.02 + .12 * run) * (1 - .28 * cl(Math.abs(vs) / (v0 + .01), 0, 1) * mk), slow: 1 + mk * (.12 + .75 * cl((v0 / LEG - 3.5) / 4, 0, 1)) });
      const w = st.pw; for (const f of st.f) { const dx = f.x - r.position.x, dz = f.z - r.position.z; f.lx = dx * c - dz * n; f.lz = dx * n + dz * c; }
      const dz = (st.f[0].lz - st.f[1].lz) / LEG * w * mk * (back ? -1 : 1), up = (st.f[0].up - st.f[1].up) / LEG * w, bob = (Math.sin((st.ph * 2 + .28) * TAU) * (.010 + .020 * jog)) * mk * w, swx = Math.sin(st.ph * TAU) * .016 * mk * (1 - jog * .6) * w;
      const hp = P[J.hip]; hp.set(HIP.x + x.hx + swx, HIP.y + x.hy + bob, HIP.z + x.hz);
      /* 다리 목표 */
      let need = 0; const ft = H.ft || (H.ft = [new V(), new V()]);
      for (let i = 0; i < 2; i++) {
        const q2 = st.f[i], g = i ? -1 : 1, a = ft[i], uv = cl(vy / 6, -1, 1); let ax = g * fx * 1.05, ay = fy + .10 + air * (uv > 0 ? .10 : .03) + (i ? .08 : 0), az = i ? -.20 : .16; if (x.sl > .05) { ax = mix(ax, g * fx * (i ? 1.5 : 1.0), sl); ay = mix(ay, i ? fy + .05 : fy + .05, sl); az = mix(az, i ? -.22 : .74, sl); }
        const pt = Math.max(0, q2.pt), heel = (cr * (i ? 1 : 0) * 44) * (q2.u < 0 ? 1 : 0) * (1 - mk), lift2 = Math.sin(Math.max(pt, heel) * D) * .135; a.set(mix(ax, q2.lx, w), mix(ay, fy + q2.up + lift2, w), mix(az, q2.lz + Math.sin(Math.max(pt, heel) * D) * .03, w)); a.pt = mix(sl > .3 ? (i ? 74 : -24) : 30 - air * 8, Math.max(q2.pt, heel), w);
        if (w > .5) { const L = LEG * .992, r2 = Math.hypot(a.x - hp.x - g * R[J.ulL].x, a.z - hp.z); need = Math.max(need, hp.y + (R[J.ulL].y - HIP.y) - (a.y + Math.sqrt(Math.max(.02, L * L - r2 * r2)))); }
      }
      H.cor = mix(H.cor || 0, cl(need, 0, .15 + .07 * run), Math.min(1, dt * 22)); hp.y -= H.cor * w;
      /* 골반 → 허리 → 가슴 → 머리 */
      E(x.hp, x.hw - dz * 11, x.hr + up * 9, W[J.hip]); const cy = x.sw + dz * 9 * (1 + run), a = x.sp; E(mix(x.hp, a, .5), mix(x.hw - dz * 11, cy, .5), mix(x.hr, x.sr, .5) * .8, W[J.spine]); E(a, cy, x.sr, W[J.chest]); W[J.pk].copy(W[J.chest]);
      E(a * .5 + x.np * .45, cy * .4 + x.nw * .45, x.nr * .5 + x.sr * .4, W[J.neck]); E(x.np + run * 2, x.nw, x.nr, W[J.head]); s.fk(J.spine); s.fk(J.chest); s.fk(J.neck); s.fk(J.head); s.fk(J.pk);
      for (const k of SD) { const g = sg[k], C = j[k].cl; s.fk(C); E(a, cy + (k === 'L' ? -11 : 7) * (1 - run * .5) * (1 - idle * .4), x.sr + g * (4 + aim * 5 + air * 4 + (k === 'R' ? 3 : 0)), W[C]); s.fk(j[k].ua); }
      /* 총 자리: 개머리판이 오른 어깨 홈에 */
      const dn = pitch * (1 - pk * .8) * (1 - idle * .6); E(-dn + x.gp, x.gw, x.gr + aim * -2, gq); va.copy(pocket).applyQuaternion(W[J.chest]).add(P[J.chest]); vb.set(0, GI.by, -GI.zb).applyQuaternion(gq); gp.copy(va).sub(vb);
      E(-dn, 0, 0, qa); vc.set(x.gx, x.gy, x.gz).applyQuaternion(qa); gp.add(vc); if (aim > .01) { vd.copy(eye).applyQuaternion(W[J.head]).add(P[J.head]); ve.set(0, GI.sy, 0).applyQuaternion(gq).add(gp); vd.sub(ve); vf.set(0, 1, 0).applyQuaternion(gq); gp.addScaledVector(vf, vd.dot(vf) * aim * .8); vf.set(1, 0, 0).applyQuaternion(gq); gp.addScaledVector(vf, vd.dot(vf) * aim * .7); }
      mount.position.copy(gp); mount.quaternion.copy(gq);
      /* 다리 */
      for (let i = 0; i < 2; i++) { const k = i ? 'R' : 'L', q2 = st.f[i], f = j[k].ft, fw = wrap(q2.w - yaw), pl = H.pq || (H.pq = new V()); pl.set(sg[k] * (.10 + cr * .30 + sl * .2), i && sl > .3 ? .5 * sl : 0, 1).applyAxisAngle(Y, mix(x.hw * D * .5, fw, .5 * w)); ik(leg[k], ft[i], pl, true); E(ft[i].pt, fw / D * w + sg[k] * 7, 0, W[f]); s.fk(j[k].to); E(ft[i].pt > 0 && w > .5 && q2.u < 0 ? ft[i].pt * .12 : ft[i].pt * .8, fw / D * w + sg[k] * 7, 0, W[j[k].to]); }
      /* 손 */
      const G = H.grip || DG, F1 = H.F1 || (H.F1 = new V()), N1 = H.N1 || (H.N1 = new V()), C1 = H.C1 || (H.C1 = new V()); const hr = handPose(trig > 0 || aim > .5 ? 'grip' : 'safe', 'R'), hl = handPose('fore', 'L'); if (hr) gunHand(hr, C1, F1, N1); else { gunPt(G.r, C1); F1.set(.10, -.24, 1).normalize().applyQuaternion(gq); N1.set(1, -.05, .22).applyQuaternion(gq); } const rf = cl(x.rf, 0, 1); if (rf > 0 && KEY.rc) { C1.lerp(KEY.rc, rf); F1.lerp(KEY.rF, rf).normalize(); N1.lerp(KEY.rN, rf).normalize(); } setHand('R', C1, F1, N1); H.fing.R = rf > .5 ? KEY.rp : hr ? hr.fing : trig > 0 ? 'trig' : 'grip';
      const lf = cl(x.lf, 0, 1); if (hl) gunHand(hl, C1, F1, N1); else { gunPt(G.l, C1); F1.set(-.62, .12, .78).normalize().applyQuaternion(gq); N1.set(-.30, .95, 0).applyQuaternion(gq); } if (lf > 0) { C1.lerp(KEY.c, lf); F1.lerp(KEY.F, lf).normalize(); N1.lerp(KEY.N, lf).normalize(); } setHand('L', C1, F1, N1); H.fing.L = lf > .5 ? KEY.pose : hl ? hl.fing : 'hold';
      for (const k of SD) { const q_ = j[k], pl = H.pq2 || (H.pq2 = new V()); pl.set(sg[k] * (k === 'R' ? .62 + run * .2 : .42), -1, k === 'R' ? -.45 : -.1).applyAxisAngle(Y, cy * D * .7); if (k === 'R' && rf > .01) pl.lerp(vd.set(-1, .15, -.3), rf); W[q_.ha].copy(hq[k]); ik(arm[k], tg[k], pl); // 손목: 아래팔 꼬임 뼈가 절반을 나눔
        const fa = W[q_.la]; vd.copy(R[q_.ha]).sub(R[q_.la]).normalize(); ve.copy(vd).applyQuaternion(fa); qa.copy(fa).invert().premultiply(hq[k]); /* hand*inv(fa) */ const dd = qa.x * ve.x + qa.y * ve.y + qa.z * ve.z; let tw = 2 * Math.atan2(dd, qa.w); tw = wrap(tw); qb.setFromAxisAngle(ve, tw * .55); W[q_.lt].copy(qb).multiply(fa); qb.setFromAxisAngle(ve, tw * .12); fa.premultiply(qb); s.fk(q_.lt); W[q_.ha].copy(hq[k]); fingers(k, H.fing[k], dt); }
      s.write(); r.visible = true; return st.ev;
    };
    function dropGun(dt) { if (!H.gv) return; H.gv.y -= 9.8 * dt; const p = mount.position; p.addScaledVector(H.gv, dt); const fl = .045; if (p.y < fl) { p.y = fl; if (H.gv.y < -1.2) { H.gv.y *= -.22; H.gv.x *= .5; H.gv.z *= .5; H.gs *= .5; } else { H.gv.set(0, 0, 0); H.gs = 0; H.flat = 1; } } if (H.gs) { qa.setFromAxisAngle(H.ga, H.gs * dt); mount.quaternion.premultiply(qa); } if (p.y < .3) { // 옆으로 눕힘
        va.set(1, 0, 0).applyQuaternion(mount.quaternion); vb.set(0, va.y < 0 ? -1 : 1, 0); qa.setFromUnitVectors(va, vb); qb.identity().slerp(qa, 1 - Math.exp(-9 * dt)); mount.quaternion.premultiply(qb); } }
    let lv = 0; function lod() { const cm = H.cam || (typeof cam !== 'undefined' ? cam : null); let l = 0, top = s.root; while (top.parent) top = top.parent; if (cm && (typeof scene === 'undefined' || top === scene || H.cam)) { /* 상점 미리보기 장면은 늘 자세히 */ s.root.getWorldPosition(va); const d = va.distanceTo(cm.position) * Math.tan((cm.fov || 60) * .5 * D) / .577, n = typeof G !== 'undefined' && G.mode === 'menu' ? 12 : { low: 0, mid: 10, high: 24 }[q()] ?? 10; /* low 는 전투에서 늘 가벼운 모양 */ l = d > n * (lv ? .92 : 1.05) ? 1 : 0; } if (H.forceLod != null) l = H.forceLod; if (l !== lv) { lv = l; s.LOD[0].forEach(o => { o.visible = !l; }); s.LOD[1].forEach(o => { o.visible = !!l; }); } }
    H.flash = v => { s.mat.emissive.setRGB(v * .5, v * .42, v * .36); if (s.gm) s.gm.emissive.copy(s.mat.emissive); };
    H.update(1 / 60, { ground: true }); H.reset(); // 처음 한 번 자세를 잡아, 아직 움직이지 않은 대원이 팔 벌린 모양으로 보이지 않게
    H.dispose = () => { s.mat.dispose(); if (s.gm) s.gm.dispose(); s.skin[0].skeleton.dispose(); };
    return H;
  }
  window.BSRig = { load, human, limb, solve, Springs, Steps, track, plant, basis, E, men, util: { cl, mix, sm, wrap, D, PI, TAU } };
})();
