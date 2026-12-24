/* 바이오 스트라이크 병원균 동작. BSGerm.make(type) → {root, update(dt,o), act(이름,길이), hit, die, flash, weak}
   팔다리형(걷기·날기), 파지(여섯 다리), 꼬리·편모·사슬은 몸 움직임보다 늦게 따라오는 스프링 */
(function () {
  'use strict';
  const R = BSRig, { cl, mix, sm, wrap, D, PI, TAU } = R.util, V = THREE.Vector3, Q = THREE.Quaternion, Y = new V(0, 1, 0), Z = new V(0, 0, 1);
  const a1 = new V(), a2 = new V(), a3 = new V(), a4 = new V(), qa = new Q(), qb = new Q(), qc = new Q();
  /* h: 게임 안 키(m), fly, style: 팔 기본자세, sq: 물렁함, step: 걸음 느림 */
  const CFG = {
    virus: { h: 1.45, fly: 1, sq: 1, arms: 'claw' }, corona: { h: 1.55, fly: 1, sq: .8, arms: 'out' }, adeno: { h: 1.6, fly: 1, sq: .3, arms: 'cross' },
    bacteria: { h: 1.75, sq: .7, arms: 'run' }, phage: { h: 1.75, hexa: 1, sq: .3 }, amoeba: { h: 1.85, sq: 1.8, arms: 'heavy', slow: 1.25 }, staph: { h: 2.35, sq: 1, arms: 'heavy', slow: 1.3 }, ministaph: { h: 1.15, sq: 1.2, arms: 'run' },
    prion: { h: 1.15, sq: .5, arms: 'run' }, hpylori: { h: 1.85, sq: .8, arms: 'out' }, tb: { h: 2.3, sq: .4, arms: 'heavy', slow: 1.35 }, candida: { h: 1.95, sq: 1, arms: 'out', slow: 1.1 }, strep: { h: 1.8, sq: .9, arms: 'run' }, boss: { h: 5.4, fly: 1, sq: .7, arms: 'boss' }
  };
  /* 팔 방향 [위팔 x,y,z 아래팔 x,y,z] x=바깥 */
  const ARM = { claw: [.62, -.45, .6, .1, .25, .95], out: [.75, -.62, .15, .5, -.35, .75], cross: [.45, -.75, .45, -.55, .05, .8], run: [.55, -.8, .05, .3, -.3, .9], heavy: [.7, -.7, .1, .35, -.85, .4], boss: [.85, -.35, .35, .45, .35, .8] };
  function make(type) {
    const s = R.Skel(type), J = s.J, P = s.P, W = s.W, C = CFG[type], sc = C.h / s.height; s.root.scale.setScalar(sc);
    const sp = R.Springs({ py: [17, .4], pz: [17, .6], px: [17, .6], bp: [12, .42], bw: [12, .5], br: [11, .42], sq: [19, .28], hp: [13, .6], hw: [12, .7], air: [12, 1], cl: [9, 1], spin: [6, 1], op: [14, .5] });
    const rh = s.off[J.hip], limbs = J.uaL !== undefined, G = { root: s.root, s, sp, type, T: Math.random() * 9, dead: 0, act: null, h: C.h, sc, C };
    const chains = []; const chain = (l, k, wob, sp2) => { l = l.filter(n => J[n] !== undefined).map(n => J[n]); if (l.length) chains.push({ l, x: l.map(() => [0, 0, 0, 0]), k: k || 1, wob: wob || 0, sp: sp2 || 3, ph: Math.random() * 6 }); };
    if (type === 'virus') chain(['x0', 'x1'], 1.6, 14, 5); if (type === 'bacteria') { chain(['x0', 'x1', 'x2'], 1.1, 30, 15); chain(['x3', 'x4', 'x5'], 1.1, 30, 15); chain(['x6', 'x7', 'x8'], 1.1, 30, 15); }
    if (type === 'strep') chain(['c0', 'c1', 'c2', 'c3', 'c4'], 1.1, 9, 5); if (type === 'boss') for (let i = 0; i < 4; i++) chain(['t' + i * 3, 't' + (i * 3 + 1), 't' + (i * 3 + 2)], .7, 17, 2.2);
    if (type === 'hpylori') { chain(['b0', 'b1', 'b2', 'b3'], .8, 9, 3.4); chain(['x0'], 1, 26, 13); chain(['x1'], 1, 26, 13); chain(['x2'], 1, 26, 13); }
    if (type === 'candida') { chain(['x0'], 1, 9, 3); chain(['x1'], 1, 9, 2.6); } if (type === 'prion') chain(['x0', 'x1'], 1, 11, 7); if (type === 'corona' || type === 'amoeba' || type === 'staph' || type === 'tb') chain(['x0', 'x1'], .8, 4, 2.4); if (type === 'boss') chain(['x0'], .5, 3, 1.6);
    const inChain = new Set(); chains.forEach(c => c.l.forEach(i => inChain.add(i)));
    const arms = limbs ? ['L', 'R'].map(k => ({ k, g: k === 'L' ? 1 : -1, a: J['ua' + k], b: J['la' + k], c: J['ha' + k], x: ARM[C.arms].slice(), v: [0, 0, 0, 0, 0, 0] })) : [];
    let legs = [], st, legLen, home; const thr = [];
    if (C.hexa) { for (let i = 0; i < 6; i++) { const r = s.rest(J.hip, J['r' + i]).add(rh); legs.push({ ik: R.limb(s, J['p' + i], J['q' + i], J['r' + i], new V(r.x * .3, 1, r.z * .3)), f: J['r' + i], r, pole: new V(r.x * .6, 1.2, r.z * .6) }); } st = R.Steps(6, [0, .5, 0, .5, 0, .5]); }
    else if (limbs) { for (const k of ['L', 'R']) { const r = s.rest(J.hip, J['ft' + k]).add(rh); legs.push({ ik: R.limb(s, J['ul' + k], J['ll' + k], J['ft' + k], Z), f: J['ft' + k], r, g: k === 'L' ? 1 : -1, pole: new V(k === 'L' ? .25 : -.25, 0, 1) }); } st = R.Steps(2, [0, .5]); }
    legLen = (legs[0].ik.l1 + legs[0].ik.l2) * (C.hexa ? .55 : 1); home = legs.map(l => [l.r.x * sc * 1.05, l.r.z * sc]);
    const tgt = legs.map(() => new V()); let py = NaN, vy = 0, was = true, cor = 0; const pole = new V(); G.leg = legLen * sc;
    G.play = (n, d) => { G.act = n; G.at = 0; G.ad = d || .5; };
    G.hit = (dx, dz, p) => { const y = s.root.rotation.y, c = Math.cos(y), n = Math.sin(y), lx = dx * c - dz * n, lz = dx * n + dz * c; sp.v.bp += lz * 230 * p; sp.v.br -= lx * 230 * p; sp.v.bw += (Math.random() - .5) * 260 * p; sp.v.sq -= 2.6 * p; sp.v.pz += lz * .9 * p; sp.v.px += lx * .9 * p; for (const a of arms) for (let i = 0; i < 6; i++) a.v[i] += (Math.random() - .5) * 9 * p; };
    G.die = (dx, dz, big) => { G.dead = .0001; const y = s.root.rotation.y, lz = dx * Math.sin(y) + dz * Math.cos(y); G.fd = lz >= 0 ? 1 : -1; if (lz < .1 && Math.random() < .8) G.fd = -1; G.big = big; sp.v.sq += 5; sp.v.bp += G.fd * 260; sp.v.py += .8; };
    G.flash = v => { s.mat.emissive.setRGB(v, v * .95, v * .9); }; G.tint = (r, g, b) => s.mat.color.setRGB(r, g, b);
    /* o: {ground, tele(0~1 준비), look(라디안 상하), climb, spin(라디안/초)} */
    G.update = (dt, o) => {
      dt = Math.min(dt, .05); G.T += dt; const T = G.T, r = s.root, t = sp.t, x = sp.x, yaw = r.rotation.y; for (const k in t) t[k] = 0; if (dt > 0) vy = Math.abs(r.position.y - py) < 3 ? mix(vy, (r.position.y - py) / dt, Math.min(1, dt * 14)) : 0; py = r.position.y; const dead = G.dead > 0;
      R.track(st, dt, r.position.x, r.position.z); const c = Math.cos(yaw), n = Math.sin(yaw), vf = (st.vx * n + st.vz * c), vs = (st.vx * c - st.vz * n), v = Math.hypot(vf, vs), la = cl(st.ax * n + st.az * c, -20, 20), ls = cl(st.ax * c - st.az * n, -20, 20), k = 1 / sc, slow = C.h > 3;
      const gnd = o.ground && !C.fly; if (!was && gnd) { sp.v.sq -= 4.5; sp.v.py -= .8; } was = gnd; t.air = gnd ? 0 : 1; t.cl = o.climb ? 1 : 0; const air = x.air, mv = cl(v / 2.2, 0, 1);
      if (C.fly) { t.py = Math.sin(T * (slow ? 1.2 : 2.6)) * .05 * s.height * .35; t.hp = cl(vf * (slow ? 1.4 : 4.2), -22, 30) + la * .5; t.br = -cl(vs * 4, -24, 24) + Math.sin(T * 1.7) * 3; t.bp = -t.hp * .4 + Math.sin(T * 2.6 + 1) * 3; }
      else { t.hp = vf * 1.6 + la * .7 + air * 10; t.bp = 4 + vf * 1.2 + la * .8 + Math.sin(T * 2.3) * 1.5; t.br = -ls * .6; t.py = Math.sin(T * 2.3) * .008 * s.height; t.sq = Math.sin(T * 2.3) * .015 * C.sq; }
      t.sq += cl(vy * .02, -.12, .14) * C.sq * air; t.bw = Math.sin(T * .9) * 4;
      let A = null; if (dead) { G.dead += dt; }
      else if (G.act) {
        G.at += dt; const u = G.at / G.ad; if (u >= 1) G.act = null; else {
          const w = u < .38 ? sm(u / .38) : 1 - sm((u - .38) / .14), h = sm((u - .36) / .14) * (1 - sm((u - .68) / .32));
          if (G.act === 'bite') { t.bp += -26 * w + 34 * h; t.sq += (-.14 * w + .16 * h) * C.sq; t.pz += (-.06 * w + .16 * h) * s.height; t.bw += -26 * w + 30 * h; A = [mixA([.75, .55, -.4, .2, .95, .1], [.25, -.15, 1, -.35, -.4, .85], h / (w + h + .001)), mixA([.75, -.3, -.5, .5, .2, .6], [.6, -.4, -.4, .5, -.1, .6], h / (w + h + .001)), Math.max(w, h)]; }
          else if (G.act === 'slam') { t.bp += -30 * w + 46 * h; t.py += (.07 * w - .12 * h) * s.height; t.sq += (.16 * w - .2 * h) * C.sq; const q = h / (w + h + .001), m = mixA([.45, .9, -.1, .05, .95, -.35], [.3, -.6, .8, .0, -.85, .55], q); A = [m, m, Math.max(w, h)]; }
          else if (G.act === 'throw') { t.bp += -20 * w + 26 * h; t.bw += 34 * w - 30 * h; t.sq += (.05 * w - .1 * h) * C.sq; const q = h / (w + h + .001); A = [mixA([.6, .55, -.6, .1, .95, -.2], [.1, .1, 1, -.2, -.25, .95], q), mixA([.35, 0, .95, .1, .15, 1], [.6, -.5, -.4, .4, -.4, .3], q), Math.max(w, h)]; }
          else if (G.act === 'burst') { t.sq += (-.24 * w + .3 * h) * C.sq; t.bp += 14 * w - 16 * h; const q = h / (w + h + .001), m = mixA([.3, -.3, .85, -.85, .1, .5], [.95, .4, -.1, .9, .5, .1], q); A = [m, m, Math.max(w, h)]; }
          else if (G.act === 'roar') { const e = sm(u / .2) * (1 - sm((u - .75) / .25)); t.bp += -20 * e; t.sq += (.12 + Math.sin(T * 50) * .035) * e; const m = [.8, .5, .2, .55, .8, .25]; A = [m, m, e]; }
        }
      }
      if (o.tele) { t.sq -= .12 * o.tele * C.sq; t.bp += 12 * o.tele; t.pz -= .05 * s.height * o.tele; sp.v.br += (Math.random() - .5) * 90 * o.tele; }
      let fall = 0, melt = 0; if (dead) { const u = G.dead, bg = G.big ? 2 : 1; fall = sm(u / (.42 * bg)); melt = sm((u - .75 * bg) / (.65 * bg)); t.hp = G.fd * 78 * fall; t.bp = G.fd * (u < .3 * bg ? 14 : -4); t.py = -(rh.y - s.height * .13) * fall; t.pz = G.fd * s.height * .12 * fall; t.sq = -.12 * fall; }
      sp.step(dt, slow ? .62 : 1); const q = cl(x.sq, -.45, .5), sy = (1 + q) * (1 - melt * .93), sx = Math.sqrt(1 / (1 + q)) * (1 + melt * .55); r.scale.set(sc * sx, sc * sy, sc * sx);
      if (!dead) { r.scale.multiplyScalar(o.grow === undefined ? 1 : Math.max(.02, o.grow)); }
      // 발
      R.plant(st, dt, { x: r.position.x, z: r.position.z, yaw, leg: legLen * sc, home, want: gnd && !dead && !o.climb && !(o.spin > 0) && (o.grow === undefined || o.grow > .8), slow: C.slow || 1, reach: 1.5 });
      const w = st.pw, hp = P[J.hip]; hp.set(rh.x + x.px, rh.y + x.py, rh.z + x.pz); const dz = C.hexa ? 0 : (st.f[0].lz - st.f[1].lz) / (legLen * sc) * w, up = C.hexa ? 0 : (st.f[0].up - st.f[1].up) / (legLen * sc) * w; let need = 0;
      const run = st.run || 0, ph = T * (slow ? 1.1 : 2.4);
      legs.forEach((l, i) => {
        const f = st.f[i], a = tgt[i], ay = l.r.y, sg = i % 2 ? -1 : 1; let ex, ey, ez;
        if (C.hexa) { const j = air * cl(-vy * .06, -.3, .4); ex = l.r.x * (1 - air * .25 + j * .4); ey = ay + air * (.12 - j * .15); ez = l.r.z * (1 - air * .25) - air * .12; if (dead) { ex = l.r.x * (.75 - fall * .25); ey = mix(ay, rh.y * .55 + .15 * Math.sin(T * 24 + i) * (1 - sm(G.dead)), fall); } if (o.climb) { ey += Math.sin(T * 13 + i * 2.1) * .12; } }
        else { ex = l.r.x; ey = ay + (C.fly ? .05 : .08) * s.height * .4 + Math.sin(ph + i * 2) * .03; ez = l.r.z - vf * (C.fly ? .035 : 0) + (i ? -.05 : .03) + Math.sin(ph * .8 + i * 2.5) * .03; if (!C.fly) { ez += air * (i ? -.16 : .14); ey += air * .05; } if (o.climb) { ey += Math.max(0, Math.sin(T * 12 + i * PI)) * .2; ez += .12; } if (dead) { ex = l.r.x * 1.25; ey = ay * .6 + .06 * (i ? 1 : .2); ez = -G.fd * legLen * .85 + (i ? .05 : 0) + x.pz; ex = mix(l.r.x, ex, fall); ey = mix(ay, ey, fall); ez = mix(l.r.z, ez, fall); } }
        a.set(mix(ex, f.lx * k, w), mix(ey, ay + f.up * k, w), mix(ez, f.lz * k, w)); l.pt = mix(dead ? 0 : 26, f.pt, w);
        if (w > .5 && !C.hexa) { const L = legLen * .985, r2 = Math.hypot(a.x - l.r.x * .8 - hp.x, a.z - hp.z); need = Math.max(need, hp.y - (rh.y - (s.off[l.ik.a].y + rh.y)) - (a.y + Math.sqrt(Math.max(.004, L * L - r2 * r2)))); }
      });
      cor = mix(cor, cl(need, 0, legLen * .4), Math.min(1, dt * 22)); hp.y -= cor * w; hp.y += Math.sin((st.ph * 2 + .3) * TAU) * .03 * run * w * s.height * .4;
      const spin = o.spin ? (G.sa = (G.sa || 0) + o.spin * dt) : (G.sa = 0); R.E(x.hp - (o.climb ? 0 : 0), x.hw - dz * 14 + spin / D, up * 12 * (C.slow ? 1.5 : 1) + (dead ? 0 : x.br * .35), W[J.hip]);
      R.E(x.bp, x.bw + dz * 22, x.br, qa); if (J.body !== undefined) { W[J.body].copy(W[J.hip]).multiply(qa); s.fk(J.body); }
      // 꼬리·편모·사슬
      const wx = -(st.vx * c - st.vz * n) , wy = -vy, wz = -vf;
      for (const ch of chains) { ch.l.forEach((j, i) => { const e = ch.x[i], ta = cl(wx * 5 * ch.k, -45, 45) + Math.sin(T * ch.sp + ch.ph - i * 1.0) * ch.wob * (1 - fall * .8), tb = cl(wy * 4 * ch.k + wz * (type === 'boss' ? 2 : 0), -40, 40) + Math.cos(T * ch.sp * .83 + ch.ph - i * 1.0) * ch.wob * .7 * (1 - fall * .8), o2 = 13 - i * 1.6; for (let z = 0; z < 2; z++) { const h = dt / 2; e[2] = (e[2] + h * o2 * o2 * (ta - e[0])) / (1 + 2 * .4 * o2 * h + o2 * o2 * h * h); e[0] += e[2] * h; e[3] = (e[3] + h * o2 * o2 * (tb - e[1])) / (1 + 2 * .4 * o2 * h + o2 * o2 * h * h); e[1] += e[3] * h; } const up2 = /^[xb]/.test(s.B[j].name) && s.off[j].y > Math.abs(s.off[j].z); if (up2) R.E(e[1] * .6 + (wz ? cl(wz * 2.2 * ch.k, -20, 20) : 0), e[0] * .3, e[0] * .6, qb); else R.E(-e[1], -e[0], 0, qb); W[j].copy(W[s.par[j]]).multiply(qb); s.fk(j); }); }
      for (let j = 0; j < s.N; j++) if (s.par[j] >= 0 && !inChain.has(j) && !/^(ul|ll|ft|ua|la|ha|p\d|q\d|r\d)/.test(s.B[j].name) && j !== J.body) { s.follow(j); s.fk(j); }
      // 팔
      const base = ARM[C.arms]; for (const a of arms) {
        const i = a.k === 'R' ? 0 : 1; let m = base; const sw = dz * a.g * -.55, tt = thr; for (let j = 0; j < 6; j++) tt[j] = m[j]; tt[2] += sw; tt[5] += sw * .4; tt[4] += Math.abs(sw) * .5 + Math.sin(T * 2.3 + i) * .05; tt[1] += Math.sin(T * 1.9 + i * 2) * .05;
        if (C.fly) { tt[2] -= vf * .05; tt[5] -= vf * .04; tt[1] += Math.sin(T * 2.6 + .8) * .1; tt[0] += .06 * Math.sin(T * 2.6); } if (air > .3 && !C.fly) { tt[1] += air * .9; tt[0] += .3; } if (o.climb) { tt[0] = .35; tt[1] = .75 + Math.sin(T * 12 + i * PI) * .4; tt[2] = .55; tt[3] = .1; tt[4] = .85; tt[5] = .5; } if (o.spin) { tt[0] = 1; tt[1] = .1; tt[2] = 0; tt[3] = 1; tt[4] = .1; tt[5] = 0; }
        if (A) for (let j = 0; j < 6; j++) tt[j] = mix(tt[j], A[i][j], A[2]); if (dead) { tt[0] = .9; tt[1] = .3 - fall * .2; tt[2] = -G.fd * -.4; tt[3] = .8; tt[4] = .25; tt[5] = .3; }
        const oo = slow ? 9 : 17; for (let j = 0; j < 6; j++) { const w2 = j < 3 ? oo : oo * .82, z2 = j < 3 ? .6 : .48; a.v[j] = (a.v[j] + dt * w2 * w2 * (tt[j] - a.x[j])) / (1 + 2 * z2 * w2 * dt + w2 * w2 * dt * dt); a.x[j] += a.v[j] * dt; }
        s.fk(a.a); const B = W[s.par[a.a]]; a1.set(a.g, 0, 0); a2.set(a.x[0] * a.g, a.x[1], a.x[2]).normalize(); qa.setFromUnitVectors(a1, a2); W[a.a].copy(B).multiply(qa); s.fk(a.b); a3.set(a.x[3] * a.g, a.x[4], a.x[5]).normalize(); qb.setFromUnitVectors(a2, a3).multiply(qa); W[a.b].copy(B).multiply(qb); s.fk(a.c); a4.copy(a3).multiplyScalar(1).addScaledVector(a2, .0); qc.setFromAxisAngle(Y, -a.g * (.25 + a.v[3] * .02)); W[a.c].copy(W[a.b]).multiply(qc);
      }
      // 다리
      legs.forEach((l, i) => { pole.copy(l.pole); if (dead && !C.hexa) pole.set(l.g * .5, 1, .2); R.solve(s, l.ik, tgt[i], pole); if (!C.hexa) R.E(l.pt, wrap(st.f[i].w - yaw) / D * w + l.g * 6, 0, W[l.f]); else W[l.f].identity(); });
      s.write(); r.visible = !dead || melt < 1; return st.ev;
    };
    // 약점(머리·핵) 위치: 뿌리 기준
    const wj = type === 'boss' ? J.core : J.body; G.weakAt = out => out.copy(P[wj]); G.done = () => G.dead > (G.big ? 3 : 1.45);
    G.dispose = () => { s.mat.dispose(); s.skin[0].skeleton.dispose(); }; return G;
  }
  const mixA = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
  window.BSGerm = { make, CFG };
})();
