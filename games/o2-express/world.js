/* O₂ 익스프레스 · 세계: 혈관 터널(일방통행 도로) · 장기 광장 · 충돌 · 길찾기 */
(function () {
  'use strict';
  const O2 = window.O2, T = O2.TUBE;
  const W = O2.W = {lanes: [], plazas: [], segs: [], grid: new Map(), GS: 32, bays: [], svc: [], openings: {}, chunks: [], monuments: [], lights: []};

  function rng(seed) { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  W.rng = rng;

  /* ───────── 1. 길 만들기 ───────── */
  function basePath(A, B, amp, seed) {
    const r = rng(seed * 97 + 5), dx = B.x - A.x, dz = B.z - A.z, len = Math.hypot(dx, dz);
    const ux = dx / len, uz = dz / len, nx = -uz, nz = ux, ph = r() * 6.28, k = 1 + Math.floor(r() * 2);
    const N = Math.ceil(len / 3), pts = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N, s = Math.sin(Math.PI * t), off = amp * s * s * Math.sin(Math.PI * k * t + ph);
      pts.push([A.x + dx * t + nx * off, A.z + dz * t + nz * off]);
    }
    return pts;
  }
  function offsetPath(pts, o) {
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      let tx = b[0] - a[0], tz = b[1] - a[1]; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
      out.push([pts[i][0] + (-tz) * o, pts[i][1] + tx * o]);   // 진행 방향의 오른쪽 = (-tz, tx)
    }
    return out;
  }
  function clipResample(pts, A, B, step) {
    const keep = pts.filter(p => Math.hypot(p[0] - A.x, p[1] - A.z) > A.r - 3 && Math.hypot(p[0] - B.x, p[1] - B.z) > B.r - 3);
    const cum = [0]; for (let i = 1; i < keep.length; i++) cum.push(cum[i - 1] + Math.hypot(keep[i][0] - keep[i - 1][0], keep[i][1] - keep[i - 1][1]));
    const total = cum[cum.length - 1], n = Math.max(2, Math.round(total / step)), out = []; let j = 0;
    for (let k = 0; k <= n; k++) {
      const s = total * k / n; while (j < cum.length - 2 && cum[j + 1] < s) j++;
      const t = (s - cum[j]) / ((cum[j + 1] - cum[j]) || 1);
      out.push([keep[j][0] + (keep[j + 1][0] - keep[j][0]) * t, keep[j][1] + (keep[j + 1][1] - keep[j][1]) * t]);
    }
    return out;
  }
  function addLane(from, to, name, type, pts) {
    const A = O2.CITY[from], B = O2.CITY[to], rd = O2.ROAD[type];
    const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const lane = {id: W.lanes.length, from, to, A, B, name, type, limit: rd.limit, pts, cum, len: cum[cum.length - 1]};
    W.lanes.push(lane); return lane;
  }
  O2.PAIRS.forEach(([a, b, nAB, nBA, tAB, tBA, amp, seed]) => {
    const A = O2.CITY[a], B = O2.CITY[b], base = basePath(A, B, amp, seed);
    addLane(a, b, nAB, tAB, clipResample(offsetPath(base, 8.5), A, B, 3));
    addLane(b, a, nBA, tBA, clipResample(offsetPath(base, -8.5), A, B, 3).reverse());
  });
  O2.SINGLES.forEach(([a, b, n, t, amp, seed]) => {
    const A = O2.CITY[a], B = O2.CITY[b];
    addLane(a, b, n, t, clipResample(basePath(A, B, amp, seed), A, B, 3));
  });

  /* ───────── 2. 충돌 지역 (터널 도로 + 광장) ───────── */
  const key = (cx, cz) => cx + ',' + cz;
  function gridAdd(minx, minz, maxx, maxz, item) {
    for (let cx = Math.floor(minx / W.GS); cx <= Math.floor(maxx / W.GS); cx++)
      for (let cz = Math.floor(minz / W.GS); cz <= Math.floor(maxz / W.GS); cz++) {
        const k = key(cx, cz); let c = W.grid.get(k); if (!c) W.grid.set(k, c = []); c.push(item);
      }
  }
  W.lanes.forEach(L => {
    for (let i = 0; i < L.pts.length - 1; i++) {
      const [ax, az] = L.pts[i], [bx, bz] = L.pts[i + 1];
      const s = {k: 's', ax, az, bx, bz, lane: L, i, len: Math.hypot(bx - ax, bz - az)};
      W.segs.push(s); const m = T.half + 3;
      gridAdd(Math.min(ax, bx) - m, Math.min(az, bz) - m, Math.max(ax, bx) + m, Math.max(az, bz) + m, s);
    }
  });
  O2.CITIES.forEach(c => {
    const p = {k: 'p', city: c, x: c.x, z: c.z, r: c.r};
    W.plazas.push(p); gridAdd(c.x - c.r - 3, c.z - c.r - 3, c.x + c.r + 3, c.z + c.r + 3, p);
    // 가운데 섬(회전 교차로) = 장애물
    const o = {k: 'o', x: c.x, z: c.z, r: 11};
    gridAdd(c.x - 12, c.z - 12, c.x + 12, c.z + 12, o);
  });
  function segInfo(s, x, z) {
    const vx = s.bx - s.ax, vz = s.bz - s.az, l2 = vx * vx + vz * vz;
    let t = l2 ? ((x - s.ax) * vx + (z - s.az) * vz) / l2 : 0; t = Math.max(0, Math.min(1, t));
    const cx = s.ax + vx * t, cz = s.az + vz * t;
    return {t, cx, cz, d: Math.hypot(x - cx, z - cz)};
  }
  // 점이 길(터널·광장) 안쪽이면 음수. 장애물(가운데 섬)은 따로 처리
  W.sd = function (x, z) {
    const c = W.grid.get(key(Math.floor(x / W.GS), Math.floor(z / W.GS)));
    let best = 1e9;
    if (c) for (const it of c) {
      if (it.k === 's') { const si = segInfo(it, x, z); best = Math.min(best, si.d - T.half); }
      else if (it.k === 'p') best = Math.min(best, Math.hypot(x - it.x, z - it.z) - it.r);
    }
    return best;
  };
  // 점을 길 안쪽으로 밀어 넣기. 반환: [x, z, 밀린 거리]
  W.resolve = function (x, z, m) {
    m = m || 0;
    const c = W.grid.get(key(Math.floor(x / W.GS), Math.floor(z / W.GS))) || [];
    let best = 1e9, bi = null, bsi = null;
    for (const it of c) {
      if (it.k === 's') { const si = segInfo(it, x, z); const d = si.d - T.half; if (d < best) { best = d; bi = it; bsi = si; } }
      else if (it.k === 'p') { const d = Math.hypot(x - it.x, z - it.z) - it.r; if (d < best) { best = d; bi = it; bsi = null; } }
    }
    let px = x, pz = z;
    if (!bi) {  // 완전히 벗어남: 가장 가까운 광장으로
      let bd = 1e9; for (const p of W.plazas) { const d = Math.hypot(x - p.x, z - p.z) - p.r; if (d < bd) { bd = d; bi = p; } }
      best = bd;
    }
    if (best > -m) {
      if (bi.k === 's') { const k = (T.half - m) / (bsi.d || 1); px = bsi.cx + (x - bsi.cx) * k; pz = bsi.cz + (z - bsi.cz) * k; }
      else { const d = Math.hypot(x - bi.x, z - bi.z) || 1, k = (bi.r - m) / d; px = bi.x + (x - bi.x) * k; pz = bi.z + (z - bi.z) * k; }
    }
    // 가운데 섬
    for (const it of c) if (it.k === 'o') {
      const d = Math.hypot(px - it.x, pz - it.z);
      if (d < it.r + m) { const k = (it.r + m) / (d || 1); px = it.x + (px - it.x) * k; pz = it.z + (pz - it.z) * k; }
    }
    return [px, pz, Math.hypot(px - x, pz - z)];
  };
  // 지금 어디에 있는지: 광장이면 {city}, 터널이면 {lane, s(진행 거리), lat(가로 위치), dir(진행 방향)}
  W.locate = function (x, z) {
    for (const p of W.plazas) if (Math.hypot(x - p.x, z - p.z) < p.r - 1) return {city: p.city};
    const c = W.grid.get(key(Math.floor(x / W.GS), Math.floor(z / W.GS)));
    let best = 1e9, bs = null, bsi = null;
    if (c) for (const it of c) if (it.k === 's') { const si = segInfo(it, x, z); if (si.d < best) { best = si.d; bs = it; bsi = si; } }
    if (!bs) return {};
    const L = bs.lane, s = L.cum[bs.i] + bsi.t * bs.len, dx = (bs.bx - bs.ax) / (bs.len || 1), dz = (bs.bz - bs.az) / (bs.len || 1);
    return {lane: L, s, left: L.len - s, dx, dz, lat: (x - bsi.cx) * (-dz) + (z - bsi.cz) * dx};
  };
  W.cityAt = function (x, z) { for (const p of W.plazas) if (Math.hypot(x - p.x, z - p.z) < p.r - 1) return p.city; return null; };
  W.lanePoint = function (L, s) {   // 길 위 s 지점의 좌표와 방향
    s = Math.max(0, Math.min(L.len, s)); let lo = 0, hi = L.cum.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (L.cum[m] <= s) lo = m; else hi = m; }
    const a = L.pts[lo], b = L.pts[hi], sl = (L.cum[hi] - L.cum[lo]) || 1, t = (s - L.cum[lo]) / sl;
    const dx = (b[0] - a[0]) / sl, dz = (b[1] - a[1]) / sl;
    return {x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, dx, dz};
  };

  /* ───────── 3. 길찾기 (일방통행 그래프) ───────── */
  W.out = {}; O2.CITIES.forEach(c => W.out[c.id] = []);
  W.lanes.forEach(L => W.out[L.from].push(L));
  W.slow = {};   // 사고(혈전) 난 길: 길찾기 가중치
  W.route = function (from, to) {   // 도시 → 도시, 지나가는 길 목록
    if (from === to) return {lanes: [], dist: 0};
    const dist = {}, prev = {}, done = {};
    O2.CITIES.forEach(c => dist[c.id] = 1e12); dist[from] = 0;
    for (;;) {
      let u = null, bd = 1e12; for (const id in dist) if (!done[id] && dist[id] < bd) { bd = dist[id]; u = id; }
      if (!u || u === to) break; done[u] = true;
      for (const L of W.out[u]) { const nd = dist[u] + L.len * (W.slow[L.id] || 1) + L.B.r * 1.2; if (nd < dist[L.to]) { dist[L.to] = nd; prev[L.to] = L; } }
    }
    const lanes = []; let c = to; while (prev[c]) { lanes.unshift(prev[c]); c = prev[c].from; }
    return {lanes, dist: dist[to]};
  };

  /* ───────── 4. 광장 배치: 입구, 짐 싣는 곳, 충전소, 정비소 ───────── */
  O2.CITIES.forEach(c => {
    const ops = [];
    W.lanes.forEach(L => {
      if (L.from === c.id) { const p = L.pts[0], q = L.pts[1]; ops.push({lane: L, out: true, x: p[0], z: p[1], dx: q[0] - p[0], dz: q[1] - p[1], ang: Math.atan2(p[1] - c.z, p[0] - c.x)}); }
      if (L.to === c.id) { const n = L.pts.length, p = L.pts[n - 1], q = L.pts[n - 2]; ops.push({lane: L, out: false, x: p[0], z: p[1], dx: p[0] - q[0], dz: p[1] - q[1], ang: Math.atan2(p[1] - c.z, p[0] - c.x)}); }
    });
    ops.forEach(o => { const l = Math.hypot(o.dx, o.dz) || 1; o.dx /= l; o.dz /= l; });
    W.openings[c.id] = ops;
    const used = ops.map(o => [o.ang, (T.R + 7) / c.r]);
    const free = (a, half) => used.every(([b, h]) => { let d = Math.abs(a - b) % (Math.PI * 2); if (d > Math.PI) d = Math.PI * 2 - d; return d > h + half; });
    const place = (half, start) => {
      let bestA = null, bestD = -1;
      for (let a = -Math.PI; a < Math.PI; a += 0.02) {
        if (!free(a, half)) continue;
        let md = 9; used.forEach(([b, h]) => { let d = Math.abs(a - b) % (Math.PI * 2); if (d > Math.PI) d = Math.PI * 2 - d; md = Math.min(md, d - h); });
        const score = Math.min(md, 0.5) - Math.abs(Math.atan2(Math.sin(a - start), Math.cos(a - start))) * 0.05;
        if (score > bestD) { bestD = score; bestA = a; }
      }
      if (bestA === null) return null; used.push([bestA, half]); return bestA;
    };
    const r0 = rng(c.i + 11);
    if (c.svc.includes('cargo')) for (let b = 0; b < 3; b++) {
      const a = place(7.5 / c.r, r0() * 6.28); if (a === null) continue;
      const dist = c.r - 11, x = c.x + Math.cos(a) * dist, z = c.z + Math.sin(a) * dist;
      const fx = -Math.cos(a), fz = -Math.sin(a);   // 트레일러 앞이 광장 가운데를 보게
      W.bays.push({city: c, i: b, x, z, h: Math.atan2(fx, fz), fx, fz, ang: a, busy: null});
    }
    [['atp', 10], ['repair', 11]].forEach(([k, w]) => {
      if (!c.svc.includes(k)) return;
      const a = place(w / c.r, r0() * 6.28); if (a === null) return;
      const dist = c.r - 13; W.svc.push({k, city: c, x: c.x + Math.cos(a) * dist, z: c.z + Math.sin(a) * dist, r: 8.5, ang: a});
    });
  });

  /* ───────── 5. 3D 모습 ───────── */
  const tmpC = new THREE.Color();
  function shade(hex, k) { tmpC.setHex(hex); return [Math.min(1, tmpC.r * k), Math.min(1, tmpC.g * k), Math.min(1, tmpC.b * k)]; }
  function mix(a, b, t) { const A = new THREE.Color(a), B = new THREE.Color(b); return [A.r + (B.r - A.r) * t, A.g + (B.g - A.g) * t, A.b + (B.b - A.b) * t]; }
  function hash(i) { const s = Math.sin(i * 12.9898) * 43758.5453; return s - Math.floor(s); }

  // 여러 도형을 꼭짓점 색으로 칠해 한 덩어리로 합치기 (그리기 횟수 줄이기)
  function Merger() { this.p = []; this.n = []; this.c = []; }
  Merger.prototype.add = function (geo, m, col, colFn) {
    const g = geo.index ? geo.toNonIndexed() : geo; g.applyMatrix4(m);
    const P = g.attributes.position.array, N = g.attributes.normal.array;
    for (let i = 0; i < P.length; i += 3) {
      this.p.push(P[i], P[i + 1], P[i + 2]); this.n.push(N[i], N[i + 1], N[i + 2]);
      const cc = colFn ? colFn(P[i], P[i + 1], P[i + 2]) : col; this.c.push(cc[0], cc[1], cc[2]);
    }
    if (g !== geo) g.dispose(); geo.dispose();
  };
  Merger.prototype.mesh = function (mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.computeBoundingSphere(); return new THREE.Mesh(g, mat);
  };
  const M4 = (x, y, z, ry, sx, sy, sz, rx, rz) => { const m = new THREE.Matrix4(); m.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)), new THREE.Vector3(sx || 1, sy || sx || 1, sz || sx || 1)); return m; };
  W.Merger = Merger; W.M4 = M4;

  function textTex(lines, bg, fg, w, h) {
    const cv = document.createElement('canvas'); cv.width = w || 512; cv.height = h || 128; const g = cv.getContext('2d');
    g.fillStyle = bg; g.fillRect(0, 0, cv.width, cv.height);
    g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 8; g.strokeRect(6, 6, cv.width - 12, cv.height - 12);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    lines.forEach((ln, i) => { g.font = (i ? '600 ' + Math.round(cv.height * 0.22) : '900 ' + Math.round(cv.height * (lines.length > 1 ? 0.4 : 0.55))) + 'px "Noto Sans KR",sans-serif';
      g.fillText(ln, cv.width / 2, cv.height * (lines.length > 1 ? (i ? 0.76 : 0.36) : 0.52)); });
    const t = new THREE.CanvasTexture(cv); t.anisotropy = 4; return t;
  }
  W.textTex = textTex;

  W.build = function (scene) {
    const tubeMat = new THREE.MeshLambertMaterial({vertexColors: true});
    const roadMat = new THREE.MeshLambertMaterial({vertexColors: true});
    W.tubeMat = tubeMat; W.roadMat = roadMat;
    const R = T.R, cy = T.cy, phiMax = Math.acos(-cy / R) + 0.06, NS = 14;
    // 터널: 길마다 120m 덩어리로 잘라 만들기 (보이는 덩어리만 그림)
    W.lanes.forEach(L => {
      const rd = O2.ROAD[L.type], step = T.ring;
      const rings = []; for (let s = 0; s <= L.len + 0.01; s += step) rings.push(W.lanePoint(L, s));
      if (L.len % step > 0.5) rings.push(W.lanePoint(L, L.len));
      const per = 20;
      for (let c0 = 0; c0 < rings.length - 1; c0 += per) {
        const c1 = Math.min(rings.length - 1, c0 + per);
        const pos = [], nor = [], col = [], rp = [], rn = [], rc = [];
        const push = (arr, a) => { for (const v of a) arr.push(v); };
        for (let i = c0; i < c1; i++) {
          const A = rings[i], B = rings[i + 1], sA = i * step, sB = (i + 1) * step;
          const band = (s) => (s % 36 < 4 ? 1.25 : 1) * (0.92 + 0.08 * Math.sin(s * 0.05));
          for (let j = 0; j < NS; j++) {
            const p0 = -phiMax + (2 * phiMax) * j / NS, p1 = -phiMax + (2 * phiMax) * (j + 1) / NS;
            const V = (P, phi, s) => {
              const rx = -P.dz, rz = P.dx, cu = Math.cos(phi), su = Math.sin(phi);
              const x = P.x + rx * R * su, y = cy + R * cu, z = P.z + rz * R * su;
              const nx = -(rx * su), ny = -cu, nz = -(rz * su);
              const k = (0.55 + 0.45 * (cu * 0.5 + 0.5)) * band(s) * (0.9 + 0.2 * hash(Math.round(s / 6) * 31 + j));
              const cc = mix(rd.wall[0], rd.wall[1], Math.max(0, cu)); return [x, y, z, nx, ny, nz, cc[0] * k, cc[1] * k, cc[2] * k];
            };
            const a = V(A, p0, sA), b = V(B, p0, sB), c = V(B, p1, sB), d = V(A, p1, sA);
            for (const v of [a, b, c, a, c, d]) { push(pos, [v[0], v[1], v[2]]); push(nor, [v[3], v[4], v[5]]); push(col, [v[6], v[7], v[8]]); }
          }
          // 도로면 + 차선
          const roadC = L.type === 'vein' || L.type === 'pa' ? [0.16, 0.12, 0.24] : L.type === 'portal' ? [0.22, 0.12, 0.16] : [0.26, 0.09, 0.12];
          const quad = (P0, P1, l0, l1, y, cc) => {
            const r0x = -P0.dz, r0z = P0.dx, r1x = -P1.dz, r1z = P1.dx;
            const q = [[P0.x + r0x * l0, P0.z + r0z * l0], [P1.x + r1x * l0, P1.z + r1z * l0], [P1.x + r1x * l1, P1.z + r1z * l1], [P0.x + r0x * l1, P0.z + r0z * l1]];
            for (const k of [0, 2, 1, 0, 3, 2]) { push(rp, [q[k][0], y, q[k][1]]); push(rn, [0, 1, 0]); push(rc, cc); }
          };
          quad(A, B, -T.half - 0.3, T.half + 0.3, 0.02, roadC);
          quad(A, B, -T.half + 0.25, -T.half + 0.5, 0.04, [0.9, 0.85, 0.8]);
          quad(A, B, T.half - 0.5, T.half - 0.25, 0.04, [0.9, 0.85, 0.8]);
          if ((i % 2) === 0) quad(A, B, -0.12, 0.12, 0.04, [0.95, 0.92, 0.85]);
          if (i % 15 === 7) {   // 흐름 방향 화살표
            const P = rings[i], fw = 2.4;
            const tip = [P.x + P.dx * fw, P.z + P.dz * fw];
            [[-1.2, -1.6], [1.2, -1.6]].forEach(([lx, back]) => {
              const bx = P.x + (-P.dz) * lx + P.dx * back, bz = P.z + P.dx * lx + P.dz * back;
              const ox = (tip[0] - bx), oz = (tip[1] - bz), ol = Math.hypot(ox, oz), wx = -oz / ol * 0.22, wz = ox / ol * 0.22;
              const qq = [[bx - wx, bz - wz], [tip[0] - wx, tip[1] - wz], [tip[0] + wx, tip[1] + wz], [bx + wx, bz + wz]];
              for (const k of [0, 2, 1, 0, 3, 2]) { push(rp, [qq[k][0], 0.045, qq[k][1]]); push(rn, [0, 1, 0]); push(rc, [1, 0.85, 0.5]); }
            });
          }
        }
        const mk = (p, n, c, mat) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; scene.add(m); return m; };
        W.chunks.push(mk(pos, nor, col, tubeMat), mk(rp, rn, rc, roadMat));
      }
    });
    O2.CITIES.forEach(c => buildPlaza(scene, c));
  };

  function buildPlaza(scene, c) {
    const R = T.R, cy = T.cy, H = 20, ops = W.openings[c.id];
    const mat = new THREE.MeshLambertMaterial({vertexColors: true});
    const M = new Merger();
    // 벽: 터널 입구 모양대로 구멍을 남김
    const wallA = shade(c.col, 0.55), wallB = shade(c.col, 0.95), steps = Math.round(c.r * 4);
    const pos = [], nor = [], col = [];
    for (let i = 0; i < steps; i++) {
      const a0 = i / steps * Math.PI * 2, a1 = (i + 1) / steps * Math.PI * 2, am = (a0 + a1) / 2;
      const wx = c.x + Math.cos(am) * c.r, wz = c.z + Math.sin(am) * c.r;
      let cuts = [];
      for (const o of ops) {
        const u = (wx - o.x) * (-o.dz) + (wz - o.z) * o.dx, along = (wx - o.x) * o.dx + (wz - o.z) * o.dz;
        if (Math.abs(u) < R && Math.abs(along) < 12) { const h = Math.sqrt(R * R - u * u); cuts.push([cy - h, cy + h]); }
      }
      let iv = [[0, H]];
      cuts.forEach(([lo, hi]) => { const n = []; iv.forEach(([a, b]) => { if (hi <= a || lo >= b) n.push([a, b]); else { if (lo > a) n.push([a, lo]); if (hi < b) n.push([hi, b]); } }); iv = n; });
      const x0 = c.x + Math.cos(a0) * c.r, z0 = c.z + Math.sin(a0) * c.r, x1 = c.x + Math.cos(a1) * c.r, z1 = c.z + Math.sin(a1) * c.r;
      const n0 = [-Math.cos(a0), 0, -Math.sin(a0)], n1 = [-Math.cos(a1), 0, -Math.sin(a1)];
      iv.forEach(([y0, y1]) => {
        if (y1 - y0 < 0.05) return;
        const cc = (y) => { const t = y / H; const k = 0.85 + 0.15 * Math.sin(am * 18 + y * 0.4); return [(wallA[0] + (wallB[0] - wallA[0]) * t) * k, (wallA[1] + (wallB[1] - wallA[1]) * t) * k, (wallA[2] + (wallB[2] - wallA[2]) * t) * k]; };
        const v = [[x0, y0, z0, n0], [x1, y0, z1, n1], [x1, y1, z1, n1], [x0, y1, z0, n0]];
        for (const k of [0, 1, 2, 0, 2, 3]) { const q = v[k]; pos.push(q[0], q[1], q[2]); nor.push(q[3][0], q[3][1], q[3][2]); const cc2 = cc(q[1]); col.push(cc2[0], cc2[1], cc2[2]); }
      });
    }
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); wg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); wg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const wall = new THREE.Mesh(wg, mat); scene.add(wall);
    // 천장(돔)
    const dome = new THREE.Mesh(new THREE.SphereGeometry(c.r, 40, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({color: new THREE.Color(c.col).multiplyScalar(0.45), side: THREE.BackSide}));
    dome.scale.set(1, 0.32, 1); dome.position.set(c.x, H, c.z); scene.add(dome);
    // 바닥: 무늬 + 회전 교차로 선
    const fl = shade(c.col, 0.32), fl2 = shade(c.col, 0.42), rr = c.r * 0.5;
    M.add(new THREE.CircleGeometry(c.r + 0.5, 64, 0, Math.PI * 2), M4(c.x, 0.015, c.z, 0, 1, 1, 1, -Math.PI / 2), null, (x, y, z) => {
      const d = Math.hypot(x - c.x, z - c.z); if (Math.abs(d - rr) < 0.35 || Math.abs(d - rr - 9) < 0.25) return [0.92, 0.88, 0.8];
      return (Math.floor(d / 6) % 2) ? fl : fl2;
    });
    // 가운데 섬 + 기념물
    M.add(new THREE.CylinderGeometry(11, 11.5, 0.7, 32), M4(c.x, 0.35, c.z), shade(c.col, 0.7));
    M.add(new THREE.TorusGeometry(11.1, 0.35, 6, 32), M4(c.x, 0.7, c.z, 0, 1, 1, 1, Math.PI / 2), [1, 0.95, 0.85]);
    decor(M, c);
    // 짐 싣는 곳 표시 (흰 사각형 + 번호)
    W.bays.filter(b => b.city === c).forEach(b => {
      const rx = -b.fz, rz = b.fx;
      [[-1.9, 0, 0.18, 13.5], [1.9, 0, 0.18, 13.5]].forEach(([lx, _, w, l]) => M.add(new THREE.PlaneGeometry(w, l), M4(b.x + rx * lx, 0.03, b.z + rz * lx, b.h, 1, 1, 1, -Math.PI / 2), [0.95, 0.9, 0.8]));
      M.add(new THREE.PlaneGeometry(4, 0.18), M4(b.x - b.fx * 6.75, 0.03, b.z - b.fz * 6.75, b.h, 1, 1, 1, -Math.PI / 2), [0.95, 0.9, 0.8]);
      M.add(new THREE.BoxGeometry(5.5, 4, 0.6), M4(b.x - b.fx * 8.6, 2, b.z - b.fz * 8.6, b.h), shade(c.col, 0.6));
      const sg = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.6), new THREE.MeshBasicMaterial({map: textTex(['짐칸 ' + (b.i + 1)], '#1d2a4a', '#ffffff', 256, 90)}));
      sg.position.set(b.x - b.fx * 8.25, 3.2, b.z - b.fz * 8.25); sg.rotation.y = b.h; scene.add(sg);
    });
    // 충전소 · 정비소
    W.svc.filter(s => s.city === c).forEach(s => {
      const fx = -Math.cos(s.ang), fz = -Math.sin(s.ang), h = Math.atan2(fx, fz);
      M.add(new THREE.RingGeometry(s.r - 0.4, s.r, 40), M4(s.x, 0.035, s.z, 0, 1, 1, 1, -Math.PI / 2), s.k === 'atp' ? [0.4, 1, 0.6] : [0.6, 0.8, 1]);
      if (s.k === 'atp') {
        [-3, 3].forEach(lx => { const px = s.x + (-fz) * lx - fx * 4.5, pz = s.z + fx * lx - fz * 4.5;
          M.add(new THREE.BoxGeometry(1.2, 2.6, 1), M4(px, 1.3, pz, h), [0.25, 0.75, 0.45]);
          M.add(new THREE.SphereGeometry(0.5, 10, 8), M4(px, 2.9, pz), [1, 0.95, 0.4]); });
        M.add(new THREE.BoxGeometry(11, 0.5, 5), M4(s.x - fx * 4.5, 6, s.z - fz * 4.5, h), [0.3, 0.85, 0.5]);
        [-5, 5].forEach(lx => M.add(new THREE.CylinderGeometry(0.25, 0.25, 6, 8), M4(s.x + (-fz) * lx - fx * 4.5, 3, s.z + fx * lx - fz * 4.5), [0.85, 0.85, 0.8]));
      } else {
        M.add(new THREE.BoxGeometry(12, 7, 9), M4(s.x - fx * 9, 3.5, s.z - fz * 9, h), [0.45, 0.4, 0.6]);
        M.add(new THREE.BoxGeometry(8, 5.6, 0.3), M4(s.x - fx * 4.4, 2.8, s.z - fz * 4.4, h), [0.15, 0.15, 0.22]);
      }
      const sg = new THREE.Mesh(new THREE.PlaneGeometry(7, 2), new THREE.MeshBasicMaterial({map: textTex([s.k === 'atp' ? '⚡ ATP 충전소' : '🔧 적혈구 정비소'], s.k === 'atp' ? '#1f7a44' : '#3a3a8a', '#fff', 360, 100)}));
      sg.position.set(s.x - fx * (s.k === 'atp' ? 2.1 : 4.2), s.k === 'atp' ? 7.6 : 8.2, s.z - fz * (s.k === 'atp' ? 2.1 : 4.2)); sg.rotation.y = h; scene.add(sg);
    });
    // 입구 표지판: 나가는 길(초록) / 들어오는 길(빨강, 진입 금지)
    ops.forEach(o => {
      const L = o.lane, inward = Math.atan2(c.x - o.x, c.z - o.z);
      const txt = o.out ? ['▲ ' + L.B.name, L.name + ' · ' + O2.ROAD[L.type].name + ' ' + L.limit + 'km/h'] : ['⛔ 진입 금지', L.name + '에서 나오는 길'];
      const sg = new THREE.Mesh(new THREE.PlaneGeometry(13, 3.4), new THREE.MeshBasicMaterial({map: textTex(txt, o.out ? '#1d7a4a' : '#9a1e2e', '#fff', 512, 134)}));
      sg.position.set(o.x - o.dx * (o.out ? -0.5 : 0.5) + (c.x - o.x) * 0.02, cy + R + 1.9, o.z - o.dz * (o.out ? -0.5 : 0.5) + (c.z - o.z) * 0.02);
      sg.rotation.y = inward; scene.add(sg); o.sign = sg;
    });
    // 광장 이름
    const nm = new THREE.Mesh(new THREE.PlaneGeometry(16, 4), new THREE.MeshBasicMaterial({map: textTex([c.name, c.en], '#000000aa', '#fff', 512, 128), transparent: true, side: THREE.DoubleSide}));
    nm.position.set(c.x, 16, c.z); scene.add(nm); c.label = nm;
    const dm = M.mesh(mat); scene.add(dm);
    const mon = monument(c); mon.position.set(c.x, 0.7, c.z); scene.add(mon); W.monuments.push(mon);
    // 광장 조명(점광원 대신 밝기만 올림): 바닥에 빛 원
    const glow = new THREE.Mesh(new THREE.CircleGeometry(c.r * 0.9, 40), new THREE.MeshBasicMaterial({color: c.col, transparent: true, opacity: 0.06, blending: THREE.AdditiveBlending, depthWrite: false}));
    glow.rotation.x = -Math.PI / 2; glow.position.set(c.x, 0.06, c.z); scene.add(glow);
  }

  // 장기마다 다른 장식 (벽을 따라)
  function decor(M, c) {
    const r = rng(c.i * 13 + 7), ops = W.openings[c.id];
    const blocked = (a, w) => ops.some(o => { let d = Math.abs(a - o.ang) % (Math.PI * 2); if (d > Math.PI) d = Math.PI * 2 - d; return d < (T.R + 4 + w) / c.r; }) ||
      W.bays.some(b => b.city === c && angD(a, b.ang) < (9 + w) / c.r) || W.svc.some(s => s.city === c && angD(a, s.ang) < (13 + w) / c.r);
    const angD = (a, b) => { let d = Math.abs(a - b) % (Math.PI * 2); return d > Math.PI ? Math.PI * 2 - d : d; };
    const n = Math.round(c.r * 0.7);
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2 + r() * 0.05; if (blocked(a, 2)) continue;
      const d = c.r - 2.5 - r() * 2, x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d, s = 0.7 + r() * 0.7;
      switch (c.id) {
        case 'lung': for (let k = 0; k < 4; k++) M.add(new THREE.SphereGeometry(1.6 * s, 10, 8), M4(x + (r() - 0.5) * 3, 1.4 + k * 2.4 + r(), z + (r() - 0.5) * 3), shade(0xff9fb4, 0.8 + r() * 0.4)); break;
        case 'brain': M.add(new THREE.CylinderGeometry(0.25, 0.4, 7 * s, 6), M4(x, 3.5 * s, z), [0.6, 0.65, 0.95]);
          M.add(new THREE.SphereGeometry(1.2 * s, 10, 8), M4(x, 7 * s, z), [0.7, 0.85, 1]);
          for (let k = 0; k < 3; k++) M.add(new THREE.CylinderGeometry(0.12, 0.2, 3, 5), M4(x, 7 * s + 1.2, z, r() * 6, 1, 1, 1, 0.9, k * 2.1), [0.55, 0.9, 1]); break;
        case 'liver': M.add(new THREE.CylinderGeometry(2 * s, 2 * s, 5 + r() * 6, 6), M4(x, 4, z, r()), shade(0xc0603a, 0.8 + r() * 0.3)); break;
        case 'gut': for (let k = 0; k < 3; k++) { const h = 4 + r() * 4, px = x + (r() - 0.5) * 3, pz = z + (r() - 0.5) * 3;
          M.add(new THREE.CylinderGeometry(0.8, 0.9, h, 8), M4(px, h / 2, pz), shade(0xffb08a, 0.85 + r() * 0.3)); M.add(new THREE.SphereGeometry(0.8, 8, 6), M4(px, h, pz), shade(0xffc8a8, 1)); } break;
        case 'kidney': M.add(new THREE.TorusGeometry(2.2 * s, 0.5, 6, 14, Math.PI), M4(x, 1, z, a + Math.PI / 2), shade(0xd86a7a, 0.9 + r() * 0.3)); break;
        case 'spleen': M.add(new THREE.SphereGeometry(2.2 * s, 9, 7), M4(x, 2 * s, z), shade(0xb07ad8, 0.7 + r() * 0.4)); break;
        case 'arm': case 'leg': if (i % 3 === 0) for (let k = 0; k < 4; k++) M.add(new THREE.CylinderGeometry(0.9, 0.9, 10, 8), M4(x, 1.2 + k * 1.9, z, a, 1, 1, 1, 0, Math.PI / 2), shade(0xff8a6a, k % 2 ? 0.8 : 1.05)); break;
        case 'heart': M.add(new THREE.ConeGeometry(1.6 * s, 6 * s, 6), M4(x, 3 * s, z), shade(0xff4a62, 0.7 + r() * 0.4)); break;
        default: if (i % 2) M.add(new THREE.CylinderGeometry(0.5, 0.5, 8, 8), M4(x, 4, z), [0.9, 0.75, 0.4]);
      }
    }
  }
  function monument(c) {
    const g = new THREE.Group(), mat = (h, e) => new THREE.MeshLambertMaterial({color: h, emissive: e || 0x000000});
    switch (c.id) {
      case 'heart': { const a = new THREE.Mesh(new THREE.SphereGeometry(5, 18, 14), mat(0xff3050, 0x401018)); a.position.set(-2.4, 7, 0); const b = a.clone(); b.position.x = 2.4;
        const t = new THREE.Mesh(new THREE.ConeGeometry(6.6, 8, 18), mat(0xff3050, 0x401018)); t.rotation.x = Math.PI; t.position.y = 3.2; g.add(a, b, t); g.userData.beat = true; break; }
      case 'lung': { for (let k = -1; k <= 1; k += 2) { const l = new THREE.Mesh(new THREE.SphereGeometry(4, 14, 10), mat(0xffa8bc, 0x301018)); l.scale.set(0.8, 1.4, 0.8); l.position.set(k * 4, 6, 0); g.add(l); }
        const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1, 8, 10), mat(0xf0e0e8)); tr.position.y = 8; g.add(tr); g.userData.breathe = true; break; }
      case 'brain': { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(6, 1), mat(0xf0a8c0, 0x201020)); b.scale.set(1.2, 0.85, 1); b.position.y = 6; g.add(b); break; }
      case 'liver': { const b = new THREE.Mesh(new THREE.SphereGeometry(6, 16, 10), mat(0xa04a2a)); b.scale.set(1.6, 0.6, 1); b.position.y = 3.5; g.add(b); break; }
      case 'kidney': { const b = new THREE.Mesh(new THREE.TorusGeometry(4, 2.6, 10, 18, Math.PI * 1.4), mat(0xb84a5a)); b.position.y = 5; b.rotation.y = 0.4; g.add(b); break; }
      case 'gut': { const b = new THREE.Mesh(new THREE.TorusKnotGeometry(4, 1.3, 64, 8, 2, 3), mat(0xff9a7a)); b.position.y = 6; g.add(b); break; }
      case 'spleen': { const b = new THREE.Mesh(new THREE.SphereGeometry(5, 14, 10), mat(0x8a5ab8)); b.scale.set(1.3, 0.8, 0.9); b.position.y = 4; g.add(b); break; }
      case 'arm': case 'leg': { for (let k = 0; k < 7; k++) { const f = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 12, 8), mat(k % 2 ? 0xe86a5a : 0xff9a7a)); const a = k / 7 * 6.28; f.position.set(Math.cos(a) * 2.2, 6, Math.sin(a) * 2.2); g.add(f); } g.userData.flex = true; break; }
      default: { const p = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 3.4, 12, 10), mat(0xd84050)); p.position.y = 6; g.add(p);
        for (let k = 0; k < 5; k++) { const br = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.4, 8, 8), mat(0xd84050)); br.position.set(Math.cos(k * 1.26) * 3.2, 2.5, Math.sin(k * 1.26) * 3.2); br.rotation.z = Math.cos(k * 1.26) * 0.7; br.rotation.x = -Math.sin(k * 1.26) * 0.7; g.add(br); } }
    }
    return g;
  }
})();
