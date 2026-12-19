/* O₂ 익스프레스 · 교통: 다른 혈구들 (적혈구 차 · 백혈구 버스 · 혈소판 스쿠터) */
(function () {
  'use strict';
  const O2 = window.O2, W = O2.W, T = O2.TUBE;
  const TY = {
    rbc: {r: 1.7, len: 3.4, spd: [0.75, 0.95], col: 0xe0303e},
    wbc: {r: 2.3, len: 4.6, spd: [0.55, 0.7], col: 0xe8e0f4},
    plt: {r: 1.0, len: 2.0, spd: [0.85, 1.0], col: 0xffd060},
  };
  const TF = O2.TF = {list: [], meshes: {}};

  function plazaPath(c, inLane, outLane, latIn, latOut) {
    const e = inLane.pts[inLane.pts.length - 1], q = inLane.pts[inLane.pts.length - 2];
    let dx = e[0] - q[0], dz = e[1] - q[1], l = Math.hypot(dx, dz); dx /= l; dz /= l;
    const E = [e[0] + (-dz) * latIn, e[1] + dx * latIn];
    const s0 = outLane.pts[0], s1 = outLane.pts[1];
    let ox = s1[0] - s0[0], oz = s1[1] - s0[1], ol = Math.hypot(ox, oz); ox /= ol; oz /= ol;
    const X = [s0[0] + (-oz) * latOut, s0[1] + ox * latOut];
    const rr = c.r * 0.5 + 4.5, aE = Math.atan2(E[1] - c.z, E[0] - c.x), aX = Math.atan2(X[1] - c.z, X[0] - c.x);
    let d = aE - aX; while (d <= 0.25) d += Math.PI * 2; while (d > Math.PI * 2 + 0.25) d -= Math.PI * 2;
    const pts = [E];
    for (let a = 0; a <= d; a += 0.09) pts.push([c.x + Math.cos(aE - a) * rr, c.z + Math.sin(aE - a) * rr]);
    pts.push([c.x + Math.cos(aX) * rr, c.z + Math.sin(aX) * rr]); pts.push(X);
    const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    return {pts, cum, len: cum[cum.length - 1]};
  }
  function pathPoint(P, s) {
    s = Math.max(0, Math.min(P.len, s)); let i = 1; while (i < P.cum.length - 1 && P.cum[i] < s) i++;
    const a = P.pts[i - 1], b = P.pts[i], sl = (P.cum[i] - P.cum[i - 1]) || 1, t = (s - P.cum[i - 1]) / sl;
    return {x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, dx: (b[0] - a[0]) / sl, dz: (b[1] - a[1]) / sl};
  }
  function nextLane(city, from) {
    const opts = W.out[city]; let c = opts.filter(L => L.to !== from); if (!c.length || Math.random() < 0.15) c = opts;
    return c[Math.floor(Math.random() * c.length)];
  }

  TF.init = function (scene, n) {
    const r = W.rng(77), tot = W.lanes.reduce((a, L) => a + L.len, 0);
    const geo = {rbc: O2.rbcGeo(1.7, 1.2, 20), wbc: new THREE.IcosahedronGeometry(2.3, 1), plt: new THREE.SphereGeometry(1, 10, 6)};
    const cnt = {rbc: 0, wbc: 0, plt: 0}, list = [];
    for (let i = 0; i < n; i++) {
      const k = r() < 0.6 ? 'rbc' : r() < 0.4 ? 'wbc' : 'plt';
      let pick = r() * tot, L = W.lanes[0]; for (const l of W.lanes) { if (pick < l.len) { L = l; break; } pick -= l.len; }
      const a = {k, idx: cnt[k]++, lane: L, s: 10 + r() * (L.len - 20), lat: r() < 0.5 ? -2.2 : 2.2, plaza: null, v: 8, vmax: 0, x: 0, z: 0, h: 0, roll: r() * 6, wait: 0, ghost: 0};
      a.vmax = L.limit / 3.6 * (TY[k].spd[0] + r() * (TY[k].spd[1] - TY[k].spd[0]));
      list.push(a);
    }
    TF.list = list;
    for (const k in TY) {
      const m = new THREE.InstancedMesh(geo[k], new THREE.MeshLambertMaterial({color: TY[k].col, emissive: k === 'wbc' ? 0x202028 : 0x200408}), Math.max(1, cnt[k]));
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; scene.add(m); TF.meshes[k] = m;
    }
    TF.update(0, null);
  };

  const Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), Q3 = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), M = new THREE.Matrix4();
  const AX = new THREE.Vector3(1, 0, 0), AY = new THREE.Vector3(0, 1, 0), AZ = new THREE.Vector3(0, 0, 1);
  // obst: 플레이어 트럭·트레일러의 점들 [[x,z,r], ...]
  TF.update = function (dt, obst, time) {
    const list = TF.list, grid = new Map(), GS = 20;
    for (const a of list) { const k = Math.floor(a.x / GS) + ',' + Math.floor(a.z / GS); let c = grid.get(k); if (!c) grid.set(k, c = []); c.push(a); }
    for (const a of list) {
      // 앞을 막는 것 찾기
      let gap = 99; const hx = Math.sin(a.h), hz = Math.cos(a.h), ty = TY[a.k];
      const look = (bx, bz, br) => { const dx = bx - a.x, dz = bz - a.z, fwd = dx * hx + dz * hz; if (fwd <= 0 || fwd > 18) return; const lat = Math.abs(dx * hz - dz * hx); if (lat < ty.r + br + 0.4) gap = Math.min(gap, fwd - ty.len / 2 - br); };
      if (a.ghost <= 0) {
        const cx = Math.floor(a.x / GS), cz = Math.floor(a.z / GS);
        for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const c = grid.get((cx + i) + ',' + (cz + j)); if (c) for (const b of c) if (b !== a) look(b.x, b.z, TY[b.k].len / 2); }
      }
      if (obst) for (const o of obst) look(o[0], o[1], o[2]);
      const base = a.plaza ? 8 : a.vmax, tgt = gap < 2 ? 0 : gap < 12 ? base * (gap - 2) / 10 : base;
      a.v += Math.max(-9 * dt, Math.min(3 * dt, tgt - a.v));
      if (a.v < 0.4) { a.wait += dt; if (a.wait > 5) { a.ghost = 2.5; a.wait = 0; } } else a.wait = 0;
      if (a.ghost > 0) a.ghost -= dt;
      // 이동
      if (a.plaza) {
        a.ps += a.v * dt;
        if (a.ps >= a.plaza.len) { a.lane = a.next; a.s = 0; a.plaza = null; a.vmax = a.lane.limit / 3.6 * (ty.spd[0] + Math.random() * (ty.spd[1] - ty.spd[0])); }
      } else {
        a.s += a.v * dt;
        if (a.s >= a.lane.len) {
          const c = a.lane.B, nx = nextLane(c.id, a.lane.from), lo = Math.random() < 0.5 ? -2.2 : 2.2;
          a.plaza = plazaPath(c, a.lane, nx, a.lat, lo); a.ps = 0; a.next = nx; a.lat = lo;
        }
      }
      let p;
      if (a.plaza) p = pathPoint(a.plaza, a.ps);
      else { p = W.lanePoint(a.lane, a.s); p = {x: p.x + (-p.dz) * a.lat, z: p.z + p.dx * a.lat, dx: p.dx, dz: p.dz}; }
      const nh = Math.atan2(p.dx, p.dz); let dh = Math.atan2(Math.sin(nh - a.h), Math.cos(nh - a.h));
      a.h += dh * Math.min(1, dt * 8 + (dt === 0 ? 1 : 0)); a.x = p.x; a.z = p.z;
      a.roll += a.v * dt / ty.r;
    }
    // 그리기
    const cnt = {rbc: 0, wbc: 0, plt: 0};
    for (const a of list) {
      Q.setFromAxisAngle(AY, a.h);
      if (a.k === 'rbc') { Q2.setFromAxisAngle(AX, a.roll); Q3.setFromAxisAngle(AZ, Math.PI / 2); Q.multiply(Q2).multiply(Q3); V.set(a.x, 1.72, a.z); S.set(1, 1, 1); }
      else if (a.k === 'wbc') { Q2.setFromAxisAngle(AX, a.roll * 0.3); Q.multiply(Q2); V.set(a.x, 2.5 + Math.sin((time || 0) * 2 + a.idx) * 0.25, a.z); S.set(1, 1, 1); }
      else { V.set(a.x, 0.9 + Math.sin((time || 0) * 5 + a.idx) * 0.1, a.z); S.set(1, 0.38, 1.4); }
      M.compose(V, Q, S); TF.meshes[a.k].setMatrixAt(a.idx, M); cnt[a.k]++;
    }
    for (const k in TF.meshes) TF.meshes[k].instanceMatrix.needsUpdate = true;
  };
  // 트럭과 부딪힌 혈구 찾기: 트럭 로컬 상자 안으로 들어온 만큼 밀어낼 값 반환
  TF.collide = function (truck) {
    let px = 0, pz = 0, hit = 0;
    const boxes = [{x: truck.x, z: truck.z, h: truck.h, z0: -1.4, z1: 5.6, hw: 1.25}];
    if (truck.trailer) { const t = truck.trailer; boxes.push({x: t.Ax, z: t.Az, h: t.heading(), z0: -2.4, z1: 8.5, hw: 1.25, tr: true}); }
    for (const a of TF.list) {
      const ty = TY[a.k];
      for (const b of boxes) {
        const dx = a.x - b.x, dz = a.z - b.z; if (dx * dx + dz * dz > 200) continue;
        const fx = Math.sin(b.h), fz = Math.cos(b.h), lz = dx * fx + dz * fz, lx = dx * (-fz) + dz * fx;
        const cz = Math.max(b.z0, Math.min(b.z1, lz)), cx = Math.max(-b.hw, Math.min(b.hw, lx));
        const ex = lx - cx, ez = lz - cz, d = Math.hypot(ex, ez), pen = ty.r * 0.85 - d;
        if (pen > 0) {
          const nx = d > 0.01 ? (ex * (-fz) + ez * fx) / d : -fx, nz = d > 0.01 ? (ex * fx + ez * fz) / d : -fz;
          px -= nx * pen; pz -= nz * pen; a.v = 0; a.wait += 0.05;
          hit = Math.max(hit, Math.abs(truck.v));
        }
      }
    }
    return {px, pz, hit};
  };
  TF.obstacles = function (truck) {
    const o = []; const [fx, fz] = truck.f();
    for (const k of [-1, 1.5, 4.2]) o.push([truck.x + fx * k, truck.z + fz * k, 1.5]);
    if (truck.trailer) { const t = truck.trailer, h = t.heading(), tx = Math.sin(h), tz = Math.cos(h); for (const k of [-2, 1.5, 5, 8]) o.push([t.Ax + tx * k, t.Az + tz * k, 1.5]); }
    return o;
  };
})();
