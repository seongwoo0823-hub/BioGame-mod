/* O₂ 익스프레스 · 적혈구 트럭 · 트레일러 (모델 + 운전 물리) */
(function () {
  'use strict';
  const O2 = window.O2, P = O2.TRUCK, TR = O2.TRAILER;

  /* ───────── 모양 ───────── */
  // 적혈구 단면(가운데가 오목한 원반)
  function rbcGeo(R, th, seg) {
    const pts = [], n = 14;
    const h = (p) => Math.sqrt(Math.max(0, 1 - p * p)) * (0.207 + 2.003 * p * p - 1.123 * p * p * p * p) * th;
    for (let i = 0; i <= n; i++) { const p = i / n; pts.push(new THREE.Vector2(p * R, h(p))); }
    for (let i = n; i >= 0; i--) { const p = i / n; pts.push(new THREE.Vector2(p * R, -h(p))); }
    const g = new THREE.LatheGeometry(pts, seg || 24); g.computeVertexNormals(); return g;
  }
  O2.rbcGeo = rbcGeo;
  const lam = (c, e) => new THREE.MeshLambertMaterial({color: c, emissive: e || 0});
  function box(w, h, l, m, x, y, z) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), m); b.position.set(x, y, z); return b; }
  function wheel(r, w, m, hub) {
    const g = new THREE.Group(), t = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 14), m); t.rotation.z = Math.PI / 2; g.add(t);
    const hb = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.5, r * 0.5, w + 0.04, 10), hub); hb.rotation.z = Math.PI / 2; g.add(hb);
    return g;
  }

  O2.makeTruckModel = function (paint) {
    const g = new THREE.Group(), body = lam(paint || 0xe8283e), dark = lam(0x2a2430), chrome = lam(0xd8d8e0), glass = lam(0x1a2a44, 0x0a1430);
    const tire = lam(0x1a161c), hub = lam(0xc8c8d0);
    g.add(box(2.1, 0.45, 7.2, dark, 0, 0.95, 2.1));                         // 차대
    const cab = box(2.5, 2.7, 2.5, body, 0, 2.55, 4.35); g.add(cab);
    g.add(box(2.4, 0.6, 2.2, body, 0, 4.15, 4.2));                          // 지붕
    g.add(box(2.42, 0.25, 0.15, chrome, 0, 1.25, 5.62));                     // 범퍼
    const ws = box(2.2, 1.1, 0.06, glass, 0, 3.15, 5.61); g.add(ws);
    [-1.26, 1.26].forEach(x => g.add(box(0.06, 0.9, 1.4, glass, x, 3.15, 4.6)));
    const emb = new THREE.Mesh(rbcGeo(0.75, 0.55), lam(0xff4a5a, 0x401018)); emb.rotation.x = Math.PI / 2; emb.position.set(0, 2.05, 5.64); g.add(emb);
    const bea = new THREE.Mesh(rbcGeo(0.55, 0.4), lam(0xff6070, 0x501020)); bea.position.set(0, 4.65, 4.2); bea.rotation.x = Math.PI / 2; g.add(bea); g.userData.beacon = bea;
    [-1.1, 1.1].forEach(x => { const ex = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.6, 8), chrome); ex.position.set(x, 3.6, 2.95); g.add(ex); });
    g.add(box(2.2, 0.15, 1.6, chrome, 0, 1.28, 0.35));                      // 연결판(오륜)
    const hl = [], tl = [], bl = {L: [], R: []}, rv = [];
    [-0.85, 0.85].forEach(x => { const l = box(0.5, 0.32, 0.08, lam(0xfff4d0, 0x000000), x, 1.55, 5.64); g.add(l); hl.push(l); });
    [-0.9, 0.9].forEach(x => { const l = box(0.35, 0.25, 0.08, lam(0x801018, 0x200000), x, 1.25, -1.48); g.add(l); tl.push(l); const r = box(0.2, 0.2, 0.08, lam(0xdddddd, 0), x * 0.6, 1.25, -1.48); g.add(r); rv.push(r); });
    // 깜빡이: 왼쪽 = 로컬 +x (차가 +z를 볼 때)
    [[1.2, 5.5, 'L'], [-1.2, 5.5, 'R'], [1.15, -1.46, 'L'], [-1.15, -1.46, 'R']].forEach(([x, z, s]) => { const l = box(0.22, 0.2, 0.12, lam(0x7a4a10, 0), x, 1.55, z); g.add(l); bl[s].push(l); });
    const wheels = [], front = [];
    [[4.2, 1.15, true], [0.65, 1.12], [-0.65, 1.12]].forEach(([z, x, f]) => [-x, x].forEach(xx => {
      const w = wheel(0.56, 0.45, tire, hub); w.position.set(xx, 0.56, z); g.add(w); wheels.push(w); if (f) front.push(w);
    }));
    [[4.2], [0]].forEach(([z]) => [-1.15, 1.15].forEach(x => g.add(box(0.55, 0.12, z ? 1.3 : 2.6, dark, x, 1.25, z))));
    // 전조등 빛(가짜 조명: 원뿔 + 바닥 빛)
    const beamM = new THREE.MeshBasicMaterial({color: 0xfff0c0, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide});
    const beam = new THREE.Mesh(new THREE.ConeGeometry(3.2, 22, 16, 1, true), beamM); beam.rotation.x = -Math.PI / 2 - 0.06; beam.position.set(0, 1.6, 16.5); g.add(beam);
    const pool = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({color: 0xfff0c0, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false}));
    pool.scale.set(4.2, 11, 1); pool.rotation.x = -Math.PI / 2; pool.position.set(0, 0.07, 15); g.add(pool);
    // 그림자 원
    const sh = new THREE.Mesh(new THREE.CircleGeometry(1, 20), new THREE.MeshBasicMaterial({color: 0, transparent: true, opacity: 0.35, depthWrite: false})); sh.scale.set(1.7, 4.4, 1); sh.rotation.x = -Math.PI / 2; sh.position.set(0, 0.06, 2.1); g.add(sh);
    // 운전석 시점용 계기판·핸들 (운전석 시점에서만 보임)
    const cabIn = new THREE.Group(); cabIn.visible = false;
    cabIn.add(box(2.3, 0.5, 0.6, lam(0x2a2030), 0, 2.35, 5.15));
    const sw = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.04, 6, 20), lam(0x181418)); sw.position.set(0.5, 2.75, 4.8); sw.rotation.x = -0.5; cabIn.add(sw);
    [-1.18, 1.18].forEach(x => cabIn.add(box(0.12, 1.3, 0.12, body, x, 3.1, 5.55)));
    cabIn.add(box(2.4, 0.18, 0.12, body, 0, 3.78, 5.55));
    g.add(cabIn);
    g.userData = Object.assign(g.userData, {wheels, front, hl, tl, bl, rv, beam, pool, cabIn, sw, cab, roof: [cab, ws]});
    return g;
  };

  O2.makeTrailerModel = function (cargoKey) {
    const C = O2.CARGO[cargoKey], g = new THREE.Group(), dark = lam(0x2a2430), frame = lam(0xc8c0d0), tire = lam(0x1a161c), hub = lam(0xc8c8d0);
    // 로컬: 원점 = 뒤차축, +z = 킹핀 쪽(앞)
    const len = TR.L + TR.back + TR.front, zc = TR.L + TR.front - len / 2;
    g.add(box(2.4, 0.35, len, frame, 0, 1.3, zc));
    g.add(box(2.5, 0.12, len, dark, 0, 1.52, zc));
    [-1.3, 0, 1.3].forEach(z => [-1.05, 1.05].forEach(x => { const w = wheel(0.5, 0.42, tire, hub); w.position.set(x, 0.5, z); g.add(w); }));
    const legs = []; [-0.9, 0.9].forEach(x => { const l = box(0.18, 1.2, 0.18, dark, x, 0.6, TR.L - 1.6); g.add(l); legs.push(l); });
    const col = C.col, cl = new THREE.Color(col);
    if (C.model === 'tank') {
      const tm = new THREE.MeshLambertMaterial({color: 0xd8e8ff, transparent: true, opacity: 0.38, depthWrite: false});
      const t = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, len - 1.6, 20, 1, true), tm); t.rotation.x = Math.PI / 2; t.position.set(0, 2.85, zc); g.add(t);
      [zc - (len - 1.6) / 2, zc + (len - 1.6) / 2].forEach((z, i) => { const c = new THREE.Mesh(new THREE.SphereGeometry(1.2, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), tm); c.position.set(0, 2.85, z); c.rotation.x = i ? Math.PI / 2 : -Math.PI / 2; g.add(c); });
      const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.34, 8, 6), lam(col, cl.clone().multiplyScalar(0.35).getHex()), 46);
      const m = new THREE.Matrix4(), rr = O2.W.rng(cargoKey.length * 7);
      for (let i = 0; i < 46; i++) { const a = rr() * 6.28, rad = rr() * 0.8; m.makeTranslation(Math.cos(a) * rad, 2.85 + Math.sin(a) * rad, zc + (rr() - 0.5) * (len - 2.6)); im.setMatrixAt(i, m); }
      g.add(im);
      [zc - 3, zc, zc + 3].forEach(z => { const b = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.08, 6, 20), frame); b.position.set(0, 2.85, z); g.add(b); });
    } else if (C.model === 'crate') {
      const m1 = lam(col), m2 = lam(cl.clone().multiplyScalar(0.75).getHex());
      for (let k = 0; k < 5; k++) for (let y = 0; y < 2; y++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 1.2, 6), (k + y) % 2 ? m1 : m2); c.position.set(0, 2.2 + y * 1.25, zc - len / 2 + 1.6 + k * 2.4); g.add(c); }
    } else {
      const m1 = lam(col);
      for (let k = 0; k < 5; k++) [-0.6, 0.6].forEach(x => { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.6, 12), m1); c.position.set(x, 2.4, zc - len / 2 + 1.5 + k * 2.4); g.add(c); });
    }
    // 화물 이름표
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.1), new THREE.MeshBasicMaterial({map: O2.W.textTex([C.icon + ' ' + C.name], '#' + cl.getHexString(), '#fff', 256, 120)}));
    sg.position.set(0, 2.5, zc - len / 2 - 0.02); sg.rotation.y = Math.PI; g.add(sg);
    const tl = []; [-0.95, 0.95].forEach(x => { const l = box(0.4, 0.25, 0.08, lam(0x801018, 0x200000), x, 1.1, -TR.back - 0.02); g.add(l); tl.push(l); });
    const sh = new THREE.Mesh(new THREE.CircleGeometry(1, 20), new THREE.MeshBasicMaterial({color: 0, transparent: true, opacity: 0.3, depthWrite: false})); sh.scale.set(1.5, len / 2, 1); sh.rotation.x = -Math.PI / 2; sh.position.set(0, 0.05, zc); g.add(sh);
    g.userData = {legs, tl};
    return g;
  };

  /* ───────── 트레일러 (분리돼 있거나 연결됨) ───────── */
  O2.Trailer = function (cargoKey, job) {
    this.cargo = cargoKey; this.job = job; this.Kx = 0; this.Kz = 0; this.Ax = 0; this.Az = 0; this.dmg = 0; this.attached = false;
    this.model = O2.makeTrailerModel(cargoKey);
  };
  O2.Trailer.prototype.placeAt = function (x, z, h) {   // 차체 가운데 (x,z), 앞 방향 h
    const fx = Math.sin(h), fz = Math.cos(h), len = TR.L + TR.back + TR.front, toK = len / 2 - TR.front;
    this.Kx = x + fx * toK; this.Kz = z + fz * toK; this.Ax = this.Kx - fx * TR.L; this.Az = this.Kz - fz * TR.L; this.sync();
  };
  O2.Trailer.prototype.heading = function () { return Math.atan2(this.Kx - this.Ax, this.Kz - this.Az); };
  O2.Trailer.prototype.center = function () { const h = this.heading(), len = TR.L + TR.back + TR.front, toK = len / 2 - TR.front; return [this.Kx - Math.sin(h) * toK, this.Kz - Math.cos(h) * toK, h]; };
  O2.Trailer.prototype.sync = function () {
    const m = this.model; m.position.set(this.Ax, 0, this.Az); m.rotation.y = this.heading();
    m.userData.legs.forEach(l => l.visible = !this.attached);
  };
  // 점이 트레일러 몸통(앞 3m 제외) 안에 있으면 밀어낼 벡터
  O2.Trailer.prototype.pushOut = function (x, z) {
    const h = this.heading(), fx = Math.sin(h), fz = Math.cos(h), rx = -fz, rz = fx;
    const dx = x - this.Ax, dz = z - this.Az, lz = dx * fx + dz * fz, lx = dx * rx + dz * rz;
    const z0 = -TR.back, z1 = TR.L - 1.8, hw = TR.W / 2 + 0.1;
    if (lz < z0 || lz > z1 || Math.abs(lx) > hw) return null;
    const pen = [[lz - z0, -1, 'z'], [z1 - lz, 1, 'z'], [hw - lx, 1, 'x'], [lx + hw, -1, 'x']].sort((a, b) => a[0] - b[0])[0];
    if (pen[2] === 'z') return [fx * pen[0] * pen[1], fz * pen[0] * pen[1]];
    return [rx * pen[0] * pen[1], rz * pen[0] * pen[1]];
  };

  /* ───────── 트럭 물리 ───────── */
  O2.Truck = function () {
    this.x = 0; this.z = 0; this.h = 0; this.v = 0; this.steer = 0; this.gear = 1; this.auto = true; this.rpm = 700;
    this.thr = 0; this.brk = 0; this.park = false; this.fuel = 100; this.dmg = 0; this.trailer = null;
    this.revT = 0; this.fwdT = 0; this.lights = false; this.blink = 0; this.hazard = false; this.cruise = 0; this.odo = 0;
    this.model = O2.makeTruckModel(); this.lastHit = 0;
    this.spec = {force: 1, fuel: 1, armor: 1, top: 1, care: 1};   // 차종·튜닝·기술 배율
  };
  const TP = O2.Truck.prototype;
  TP.f = function () { return [Math.sin(this.h), Math.cos(this.h)]; };
  TP.mass = function () { return P.mass + (this.trailer ? P.trailerMass + this.trailer.job.w * 1000 : 0); };
  TP.hitch = function () { const [fx, fz] = this.f(); return [this.x + fx * 0.35, this.z + fz * 0.35]; };
  TP.points = function () {   // 충돌 검사 점 (로컬: 오른쪽 lx, 앞 lz)
    const [fx, fz] = this.f(), rx = -fz, rz = fx, hw = P.W / 2;
    return [[hw, 5.6], [-hw, 5.6], [hw, -1.4], [-hw, -1.4], [hw, 2.1], [-hw, 2.1], [0, 5.7]].map(([lx, lz]) => [this.x + rx * lx + fx * lz, this.z + rz * lx + fz * lz, lx, lz]);
  };
  TP.update = function (dt, inp, env) {
    env = env || {};
    const mass = this.mass(), top = P.top;
    // 조향: 빠를수록 덜 꺾임
    const sMax = P.steerMax / (1 + this.v * this.v / 160);
    const tgt = inp.steer * sMax, rate = inp.analog ? 3 : 1.5;
    this.steer += Math.max(-rate * dt, Math.min(rate * dt, tgt - this.steer));
    // 크루즈
    if (this.cruise && (inp.brk > 0 || this.gear <= 0)) this.cruise = 0;
    let thr = inp.thr, brk = inp.brk;
    if (this.cruise && thr < 0.05) thr = Math.max(0, Math.min(1, (this.cruise - this.v) * 0.6));
    // 기어
    if (this.auto) {
      if (this.gear > 0 && brk > 0 && Math.abs(this.v) < 0.4) { this.revT += dt; if (this.revT > 0.4) { this.gear = -1; this.revT = 0; } } else this.revT = 0;
      if (this.gear === -1) {
        if (thr > 0 && Math.abs(this.v) < 0.4) { this.fwdT += dt; if (this.fwdT > 0.25) { this.gear = 1; this.fwdT = 0; } } else this.fwdT = 0;
        const t = thr; thr = brk; brk = t;   // 후진 중: 브레이크 페달 = 뒤로, 가속 페달 = 브레이크
      } else if (this.gear > 0) {
        const g = this.gear;
        const tk = this.spec.top;
        if (g < 8 && this.v > top[g - 1] * tk * 0.9 && thr > 0.1) this.gear++;
        else if (g > 1 && this.v < top[g - 2] * tk * 0.62) this.gear--;
      }
      if (this.gear === 0) this.gear = 1;
    }
    this.thr = thr; this.brk = brk;
    // 엔진 회전수
    const g = this.gear, sp = Math.abs(this.v);
    if (g > 0) this.rpm = 650 + Math.min(1.15, sp / (top[g - 1] * this.spec.top)) * 1550;
    else if (g === -1) this.rpm = 650 + Math.min(1.15, sp / P.reverseTop) * 1550;
    else this.rpm += ((650 + thr * 1500) - this.rpm) * Math.min(1, dt * 4);
    let F = 0;
    if (g !== 0 && thr > 0 && this.fuel > 0) {
      const ratio = g > 0 ? P.gears[g - 1] : 0.9;
      const curve = this.rpm > 2150 ? 0 : 1 - Math.pow((this.rpm - 1300) / 1400, 2) * 0.45;
      F = thr * P.force * this.spec.force * ratio * curve * (this.dmg > 50 ? 0.8 : 1);
      if (g > 0 && sp > Math.min((env.governor || 25) * this.spec.top, top[g - 1] * 1.04 * this.spec.top)) F = 0;
      if (g === -1 && sp > P.reverseTop) F = 0;
    } else if (this.fuel <= 0 && thr > 0 && g !== 0) F = thr * P.force * 0.12;   // ATP 바닥: 겨우 기어감
    const dir = g === -1 ? -1 : 1;
    let a = dir * F / mass;
    const sgn = Math.sign(this.v);
    const resist = (22 * this.v * this.v + 0.007 * mass * 9.8) / mass + (thr < 0.05 && g !== 0 ? 0.45 : 0) + (env.resist || 0);
    const brakeA = brk * P.brake + (this.park ? 9 : 0);
    let v = this.v + a * dt;
    const dec = (resist + brakeA) * dt;
    if (Math.abs(v) <= dec && Math.abs(a) * dt < dec) v = 0; else if (v !== 0) v -= Math.sign(v) * Math.min(Math.abs(v), dec);
    if (this.park && Math.abs(v) < 0.5) v = 0;
    this.v = v;
    // ATP 소모
    this.fuel = Math.max(0, this.fuel - (0.006 + 0.085 * thr * (g !== 0 ? 1 : 0)) * (mass / 24000) * this.spec.fuel * dt);
    // 이동 (자전거 모형, 기준점 = 뒤차축)
    this.h += this.v / P.wheelbase * Math.tan(this.steer) * dt;
    const [fx, fz] = this.f(); this.x += fx * this.v * dt; this.z += fz * this.v * dt; this.odo += Math.abs(this.v) * dt;
    // 벽 충돌
    let hit = 0;
    for (let it = 0; it < 3; it++) {
      let bx = 0, bz = 0, bd = 0;
      for (const [px, pz] of this.points()) { const r = O2.W.resolve(px, pz, 0.1); if (r[2] > bd) { bd = r[2]; bx = r[0] - px; bz = r[1] - pz; } }
      if (this.trailer === null && env.trailers) for (const t of env.trailers) for (const [px, pz] of this.points()) { const p = t.pushOut(px, pz); if (p) { const d = Math.hypot(p[0], p[1]); if (d > bd) { bd = d; bx = p[0]; bz = p[1]; } } }
      if (bd < 0.001) break;
      this.x += bx; this.z += bz;
      const nx = bx / bd, nz = bz / bd, into = -(fx * nx + fz * nz) * this.v;
      if (into > 0) { hit = Math.max(hit, into); this.v *= 1 - 0.75 * Math.min(1, Math.abs(fx * nx + fz * nz)); }
    }
    if (hit > 2.2) { this.dmg = Math.min(100, this.dmg + (hit - 2.2) * 0.9 * this.spec.armor); if (this.trailer) this.trailer.dmg = Math.min(100, this.trailer.dmg + (hit - 2.2) * 1.4 * this.spec.care * (0.5 + O2.CARGO[this.trailer.cargo].frag)); }
    // 트레일러 끌기
    let thit = 0;
    if (this.trailer) {
      const t = this.trailer, [hx, hz] = this.hitch();
      t.Kx = hx; t.Kz = hz;
      let dx = hx - t.Ax, dz = hz - t.Az, l = Math.hypot(dx, dz) || 1;
      // 꺾임 한계 (잭나이프 방지)
      let th = Math.atan2(dx, dz), diff = Math.atan2(Math.sin(th - this.h), Math.cos(th - this.h));
      if (Math.abs(diff) > 1.5) { th = this.h + Math.sign(diff) * 1.5; dx = Math.sin(th); dz = Math.cos(th); l = 1; this.jack = true; } else this.jack = false;
      t.Ax = hx - dx / l * TR.L; t.Az = hz - dz / l * TR.L;
      // 트레일러 뒤쪽 벽 충돌
      for (let it = 0; it < 2; it++) {
        const h2 = t.heading(), tfx = Math.sin(h2), tfz = Math.cos(h2), rx = -tfz, rz = tfx, hw = TR.W / 2;
        let bx = 0, bz = 0, bd = 0;
        for (const [lx, lz] of [[hw, -TR.back], [-hw, -TR.back], [hw, 3.5], [-hw, 3.5]]) {
          const px = t.Ax + rx * lx + tfx * lz, pz = t.Az + rz * lx + tfz * lz, r = O2.W.resolve(px, pz, 0.1);
          if (r[2] > bd) { bd = r[2]; bx = r[0] - px; bz = r[1] - pz; }
        }
        if (bd < 0.001) break;
        t.Ax += bx; t.Az += bz; const d2x = hx - t.Ax, d2z = hz - t.Az, l2 = Math.hypot(d2x, d2z) || 1; t.Ax = hx - d2x / l2 * TR.L; t.Az = hz - d2z / l2 * TR.L;
        thit = Math.max(thit, bd * Math.abs(this.v));
      }
      if (thit > 0.6) { t.dmg = Math.min(100, t.dmg + thit * 0.8 * this.spec.care * (0.5 + O2.CARGO[t.cargo].frag)); this.v *= 0.97; }
      t.sync();
    }
    return {hit, thit};
  };
  TP.canCouple = function (t, easy) {
    const [hx, hz] = this.hitch(), d = Math.hypot(hx - t.Kx, hz - t.Kz);
    let da = Math.abs(Math.atan2(Math.sin(this.h - t.heading()), Math.cos(this.h - t.heading())));
    return {ok: d < (easy ? 3.2 : 1.6) && da < (easy ? 0.8 : 0.45) && Math.abs(this.v) < 1.2, d, da};
  };
  TP.syncModel = function (dt, time) {
    const m = this.model, u = m.userData;
    m.position.set(this.x, 0, this.z); m.rotation.y = this.h;
    const spin = this.v * dt / 0.56; u.wheels.forEach(w => w.children.forEach(c => c.rotation.x += spin));
    u.front.forEach(w => w.rotation.y = this.steer);
    u.sw.rotation.z = -this.steer * 4;
    u.beacon.rotation.z += dt * 1.5;
    const on = this.lights;
    u.hl.forEach(l => l.material.emissive.setHex(on ? 0xfff0c0 : 0x000000)); u.beam.visible = on; u.pool.visible = on;
    const brake = this.brk > 0.05 || this.park, rev = this.gear === -1;
    u.tl.forEach(l => l.material.emissive.setHex(brake ? 0xff1020 : on ? 0x600008 : 0x200000));
    u.rv.forEach(l => l.material.emissive.setHex(rev ? 0xffffff : 0));
    const bOn = (Math.floor(time * 2.6) % 2) === 0;
    ['L', 'R'].forEach(s => { const act = this.hazard || this.blink === (s === 'L' ? -1 : 1); u.bl[s].forEach(l => l.material.emissive.setHex(act && bOn ? 0xffa020 : 0)); });
    if (this.trailer) this.trailer.model.userData.tl.forEach(l => l.material.emissive.setHex(brake ? 0xff1020 : on ? 0x600008 : 0x200000));
  };
})();
