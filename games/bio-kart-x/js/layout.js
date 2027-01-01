// 맵 배치 계산 (three.js 없이도 돌아감): 큰길 + 갈림길(지름길) + 대포 길 + 아이템 · 패드 · 장치 자리
//   forks: [{ a:['구간 id', 비율], b:['구간 id', 비율], side: 1 오른쪽 | -1 왼쪽, w, bow: 옆으로 불룩, up: 위로 솟음, bank,
//             fly: 대포(길 없이 날아감), open: 난간 없음, jump:{at,len,h}, pipe: 하프파이프 각도, flat: 가운데를 평평하게(0~0.5 = 앞뒤로 벌어지는 비율, 높이만 따로면 upFlat),
//             deck:{rail, at, len} 달리는 기차 지붕을 타고 건넘, items, pads, air, mv, name, ai: AI 가 고를 확률 }]
//   rails: [{ a:['구간 id', 비율], b:['구간 id', 비율], d 옆 거리, low 큰길보다 낮은 정도, v 기차 빠르기, cars 칸 수, gap 기차 사이 빈 칸 수 }] 도로 옆을 달리는 급행열차
//   구간의 장치 mv: [[비율, 종류, {옵션}]] · spring: [[비율, 옆]] 튀어 오르는 버섯 · air: [비율] 공중 아이템 줄
import { buildPath, frameAt, surf, pipeK } from './path.js';
const sstep = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
const KEYS = ['px', 'py', 'pz', 'tx', 'ty', 'tz', 'ux', 'uy', 'uz', 'rx', 'ry', 'rz', 'w', 'k', 'kv', 'pipe'];
export const yawOf = f => Math.atan2(-f.tx, f.tz);
const norm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export function buildLayout(map) {
  const S = buildPath(map), L = S.L, N = S.N, tmp = {}, sq = {};
  const wrap = s => ((s % L) + L) % L;
  S.extR = new Float32Array(N); S.extL = new Float32Array(N);
  const O = { S, L, N, items: [], pads: [], hazards: [], rings: [], ramps: [], gaps: [], branches: [], springs: [], movers: [], rails: [], wrap };
  const mark = id => { const m = S.marks.find(m => m.seg.id === id); if (!m) throw new Error(map.id + ': 구간 없음 ' + id); return m; };
  const posOf = ([id, fr]) => { const m = mark(id); return m.s0 + (m.s1 - m.s0) * fr; };
  for (const def of map.forks || []) O.branches.push(buildBranch(S, O, def, posOf(def.a), posOf(def.b), wrap));
  for (const def of map.rails || []) buildRail(S, O, def, posOf(def.a), posOf(def.b), wrap);

  const row = (add, s, w, br, y, only) => { const n = w > 8 ? 5 : w > 5.5 ? 4 : 3; for (let k = 0; k < n; k++) { if (only && (k === 0 || k === n - 1)) continue; O.items.push({ s: br ? br.sOf(s) : wrap(s), bs: br ? s : 0, br: br || null, d: (-0.72 + 1.44 * k / (n - 1)) * w, y: y || 0, t: 0, alive: true }); } };
  const place = (src, s0, len, fr, br, zone) => {      // 구간 또는 갈림길 하나의 물건들
    const at = u => s0 + len * u, obj = u => { const x = at(u); return br ? { s: br.sOf(x), bs: x, br } : { s: wrap(x), bs: 0, br: null }; };
    for (const u of src.items || []) row(0, at(u), fr(at(u)).w, br);
    for (const u of src.air || []) row(0, at(u), fr(at(u)).w, br, 3.6, true);
    for (const [u, dl] of src.pads || []) O.pads.push({ ...obj(u), d: dl * fr(at(u)).w * 0.7, zone });
    for (const u of src.ring || []) O.rings.push({ ...obj(u), d: 0 });
    for (const [u, dl, type] of src.hz || []) O.hazards.push({ ...obj(u), d: dl * fr(at(u)).w, type, r: type === 'bumper' ? 2.3 : 1.5 });
    for (const [u, dl] of src.spring || []) O.springs.push({ ...obj(u), d: dl * fr(at(u)).w * 0.8, r: 1.9 });
    for (const [u, type, o = {}] of src.mv || []) { const q = obj(u), w = fr(at(u)).w; O.movers.push({ ...q, type, w, d: (o.d || 0) * w, o, ph: o.ph ?? O.movers.length * 1.37, cs: 0, cd: 0, cy: 0, on: true }); }
  };
  for (const mk of S.marks) {
    const seg = mk.seg;
    if (seg.gap) O.gaps.push([mk.s0, mk.s1]);
    if (seg.ramp) O.ramps.push({ s: wrap(mk.s1), br: null, h: seg.rise, len: seg.len, up: frameAt(S, mk.s1 - 1.6, tmp).ty });
    place(seg, mk.s0, mk.s1 - mk.s0, s => frameAt(S, s, tmp), null, seg.zone);
  }
  for (const b of O.branches) { if (b.jump && !b.deck) O.ramps.push({ s: b.sOf(b.jump[0]), bs: b.jump[0], br: b, up: b.frame(b.jump[0] - 1.6, tmp).ty }); place(b.def, b.g0, b.g1 - b.g0, s => b.frame(s, tmp), b); }
  for (const r of O.rails) { const f = r.frame(r.L / 2); O.movers.push({ s: f.s, bs: 0, br: null, type: 'train', w: 8, d: 0, o: {}, ph: r.ph, cs: 0, cd: 0, cy: 0, on: true, rail: r }); }
  for (const m of O.movers) initMover(m);

  O.frame = (s, out) => frameAt(S, s, out);
  O.at = (o, out) => o.br ? o.br.frame(o.bs, out) : frameAt(S, o.s, out);
  // 옆으로 달릴 수 있는 한계 (갈림길 입구·출구에서는 넓어짐)
  O.lim = (o, sgn) => { if (o.br) return o.br.frame(o.bs, tmp).w; const i = Math.round(wrap(o.s) / S.ds) % N; return S.w[i] + (sgn > 0 ? S.extR[i] : S.extL[i]); };
  // o 가 a 보다 얼마나 앞인가 (서로 다른 길이면 999)
  O.rel = (o, a) => { if ((o.br || null) !== (a.br || null)) return 999; if (o.br) return o.bs - a.bs; let d = o.s - a.s; if (d > L / 2) d -= L; if (d < -L / 2) d += L; return d; };
  O.isGap = s => { s = wrap(s); for (const [a, b] of O.gaps) if (s >= a && s < b) return true; return false; };
  // 그 자리 노면의 실제 높이 (공중에 떴을 때 포물선을 그리게 하는 데 씀)
  O.high = o => { const f = O.at(o, tmp), q = surf(f, o.d, sq); return f.py + f.ry * o.d + f.uy * q.y; };
  // 기차 지붕 구간: bs 자리가 시각 t 에 기차 칸 위인가 · 앞으로 남은 칸 길이(m)
  O.deckRoom = (b, bs, t) => { const [a, e] = b.jump, r = b.deck, u = r.u0 + (r.u1 - r.u0) * (bs - a) / (e - a); return r.rail.room(u, t); };
  O.gapAt = o => o.br ? !!o.br.jump && o.bs >= o.br.jump[0] && o.bs < o.br.jump[1] : O.isGap(o.s);
  // 앞으로 ds 이동. 갈림길 입구/출구를 넘으면 길을 갈아탐. turn(각도 차이) 은 방향을 돌려야 할 때 부름
  O.travel = (o, ds, turn, force) => {
    if (o.br) {
      const b = o.br; o.bs += ds;
      if (o.bs >= b.g1) { const over = o.bs - b.g1; swap(o, b, b.g1, true, turn); o.s = wrap(o.s + over); }
      else if (o.bs < (o.early ? 0 : b.g0)) { const over = o.bs - b.g0; swap(o, b, b.g0, true, turn); o.s = wrap(o.s + over); }
      else { o.s = wrap(b.sOf(o.bs)); if (o.early && o.bs > b.g0) o.early = false; }
      return;
    }
    const s0 = o.s; let s = s0 + ds;
    for (const b of O.branches) {
      if (b.fly) continue;
      for (const [m, g, dir] of [[b.m0, b.g0, 1], [b.m1, b.g1, -1]]) {
        let a = s0 - m; if (a > L / 2) a -= L; if (a < -L / 2) a += L; const c = a + ds;
        if (dir > 0 ? a < 0 && c >= 0 : a >= 0 && c < 0) { const f = frameAt(S, m, tmp); if (o.d * b.side > f.w - 0.1 || force === b) { o.s = wrap(m); swap(o, b, g, false, turn); o.bs = Math.max(b.g0, Math.min(b.g1 - 0.01, o.bs + c)); o.s = wrap(b.sOf(o.bs)); return; } }
      }
    }
    o.s = wrap(s);
  };
  // AI: 입구가 갈라지기 전에 미리 갈림길 차선을 탐 (차선 안에 있을 때만)
  O.enter = (o, b, turn) => {
    const fm = frameAt(S, o.s, {}), x = fm.px + fm.rx * o.d, z = fm.pz + fm.rz * o.d; let best = 0, bd = 1e9;
    for (let q = 0; q < b.g0; q += 1) { const f = b.frame(q, tmp), e = Math.hypot(f.px - x, f.pz - z); if (e < bd) { bd = e; best = q; } }
    const f = b.frame(best, {}), d = ((x - f.px) * f.rx + (z - f.pz) * f.rz) / (Math.hypot(f.rx, f.rz) || 1); if (best < 1 || Math.abs(d) > b.wb - 1) return false;
    o.br = b; o.bs = best; o.d = d; o.early = true; o.s = wrap(b.sOf(best)); if (turn) turn(yawOf(fm) - yawOf(f)); return true;
  };
  // 큰길 ↔ 갈림길: 세계 좌표가 그대로 이어지게 옮김
  function swap(o, b, g, toMain, turn) {
    const fb = b.frame(g, {}), ms = g === b.g0 ? b.m0 : b.m1, fm = frameAt(S, ms, {});
    const A = toMain ? fb : fm, B = toMain ? fm : fb, x = A.px + A.rx * o.d, z = A.pz + A.rz * o.d, dx = x - B.px, dz = z - B.pz;
    o.d = (dx * B.rx + dz * B.rz) / (Math.hypot(B.rx, B.rz) || 1);
    const along = (dx * B.tx + dz * B.tz) / (Math.hypot(B.tx, B.tz) || 1);
    if (toMain) { o.br = null; o.bs = 0; o.s = wrap(ms + along); } else { o.br = b; o.bs = g + along; }
    if (turn) turn(yawOf(A) - yawOf(B));
  }
  return O;
}

function buildBranch(S, O, def, sa, sb, wrap) {
  const f0 = frameAt(S, sa, {}), f1 = frameAt(S, sb, {}), side = def.side || 1, wb = def.w || 4.6, fly = !!def.fly;
  const d0 = fly ? (def.d || 0) * f0.w * 0.7 : side * (f0.w - wb), d1 = fly ? 0 : side * (f1.w - wb);
  const P0 = [f0.px + f0.rx * d0, f0.pz + f0.rz * d0], P1 = [f1.px + f1.rx * d1, f1.pz + f1.rz * d1];
  const hT = f => { const l = Math.hypot(f.tx, f.tz) || 1; return [f.tx / l, f.tz / l]; }, T0 = hT(f0), T1 = hT(f1);
  const dist = Math.hypot(P1[0] - P0[0], P1[1] - P0[1]), bent = !fly && (Math.abs(f0.k) > 0.004 || Math.abs(f1.k) > 0.004), m = dist * (def.tension || (bent ? 0.82 : 1)), ch = [(P1[0] - P0[0]) / dist, (P1[1] - P0[1]) / dist], rt = [-ch[1], ch[0]];   // 오른쪽
  const bow = (def.bow || 0) * side, FL = (t, q) => sstep(t / q) * sstep((1 - t) / q), B = t => def.flat ? FL(t, def.flat) : Math.sin(Math.PI * t) ** 2;
  // 큰길이 휘는 곳에서 갈라지면 그 휨을 이어받음
  const acc = (f, T, d) => { const k = f.k / Math.max(0.4, 1 - f.k * d) * m * m; return [-T[1] * k, T[0] * k]; }, A0 = acc(f0, T0, d0), A1 = acc(f1, T1, d1);
  const plan = t => { const t2 = t * t, t3 = t2 * t, a = 2 * t3 - 3 * t2 + 1, b = t3 - 2 * t2 + t, c = -2 * t3 + 3 * t2, d = t3 - t2, q = bow * B(t);
    if (bent) { const t4 = t3 * t, t5 = t4 * t, h0 = 1 - 10 * t3 + 15 * t4 - 6 * t5, h1 = t - 6 * t3 + 8 * t4 - 3 * t5, h2 = (t2 - 3 * t3 + 3 * t4 - t5) / 2, h3 = (t3 - 2 * t4 + t5) / 2, h4 = -4 * t3 + 7 * t4 - 3 * t5; return [0, 1].map(i => h0 * P0[i] + h1 * m * T0[i] + h2 * A0[i] + h3 * A1[i] + h4 * m * T1[i] + (1 - h0) * P1[i] + rt[i] * q); }
    return [0, 1].map(i => a * P0[i] + b * m * T0[i] + c * P1[i] + d * m * T1[i] + rt[i] * q); };
  // 1m 간격으로 다시 뽑기
  const M = Math.ceil(dist * 6), pts = [...Array(M + 1)].map((_, i) => plan(i / M)), cum = [0];
  for (let i = 1; i <= M; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const n = Math.max(8, Math.round(cum[M])), X = [], Z = [];
  for (let i = 0, j = 0; i <= n; i++) { const c = cum[M] * i / n; while (j < M - 1 && cum[j + 1] < c) j++; const t = (c - cum[j]) / (cum[j + 1] - cum[j] || 1); X.push(pts[j][0] + (pts[j + 1][0] - pts[j][0]) * t); Z.push(pts[j][1] + (pts[j + 1][1] - pts[j][1]) * t); }
  // 큰길에 비춰 본 위치 (입구·출구에서만 필요)
  const proj = (x, z, s) => { let best = s, bd = 1e9; for (let q = -5; q <= 5; q += 0.5) { const f = frameAt(S, s + q, {}), e = Math.abs((x - f.px) * f.tx + (z - f.pz) * f.tz); if (e < bd) { bd = e; best = s + q; } } const f = frameAt(S, best, {}), l = Math.hypot(f.rx, f.rz) || 1; return { s: best, d: ((x - f.px) * f.rx + (z - f.pz) * f.rz) / l, f }; };
  const Y = new Array(n + 1).fill(null), UP = new Array(n + 1).fill(null); let ga = 0, gb = n, m0 = sa, m1 = sb;
  const len0 = Math.hypot(X[1] - X[0], Z[1] - Z[0]);
  if (!fly) for (const dir of [1, -1]) {
    let s = dir > 0 ? sa : sb, ok = false; const E = side > 0 ? S.extR : S.extL, W = [];
    for (let i = dir > 0 ? 0 : n; i >= 0 && i <= n; i += dir) {
      const q = proj(X[i], Z[i], s); s = q.s + dir * len0;
      Y[i] = q.f.py + q.f.ry * q.d; UP[i] = [q.f.ux, q.f.uy, q.f.uz];
      W.push([q.s * dir, Math.max(0, q.d * side + wb - q.f.w)]);
      if (q.d * side - wb >= q.f.w + 0.35) { ok = true; if (dir > 0) { ga = i; m0 = q.s; } else { gb = i; m1 = q.s; } break; }
    }
    // 넓어진 폭을 큰길 점마다 매끈하게 이어 넣음
    for (let g = Math.ceil(W[0][0] / S.ds), k = 0; g * S.ds <= W[W.length - 1][0]; g++) { const x = g * S.ds; while (k < W.length - 2 && W[k + 1][0] < x) k++; const [a, u] = W[k], [b, v] = W[k + 1]; const e = ((g * dir) % S.N + S.N) % S.N; E[e] = Math.max(E[e], u + (v - u) * Math.max(0, Math.min(1, (x - a) / (b - a || 1)))); }
    if (!ok) throw new Error(`갈림길이 큰길에서 떨어지지 않음 (${dir > 0 ? '입구' : '출구'})`);
  } else { Y[0] = f0.py; Y[n] = f1.py; UP[0] = [f0.ux, f0.uy, f0.uz]; UP[n] = [f1.ux, f1.uy, f1.uz]; }
  // 높이: 입구 뒤부터 출구 앞까지 부드럽게 + 솟음 + 점프대
  const ya = Y[ga], yb = Y[gb], sl0 = fly ? 0.9 : ga > 1 ? Y[ga] - Y[ga - 1] : f0.ty, sl1 = fly ? -0.7 : gb < n - 1 ? Y[gb + 1] - Y[gb] : f1.ty, G = gb - ga, U0 = UP[ga], U1 = UP[gb];
  let jump = null; if (def.jump) { const a = ga + Math.round(G * def.jump.at); jump = [a, a + def.jump.len, def.jump.h || 3]; } else if (def.deck) { const a = ga + Math.round(G * def.deck.at); jump = [a, a + def.deck.len, 0]; }
  for (let i = ga; i <= gb; i++) {
    const t = (i - ga) / G, t2 = t * t, t3 = t2 * t;
    let y = (2 * t3 - 3 * t2 + 1) * ya + (t3 - 2 * t2 + t) * G * sl0 + (-2 * t3 + 3 * t2) * yb + (t3 - t2) * G * sl1 + (def.up || 0) * (def.flat ? FL(t, def.upFlat || def.flat) : Math.sin(Math.PI * t) ** (fly ? 1 : 2));
    if (def.jump) { const e = i - jump[0]; if (e > -16 && e <= 0) { const u = (e + 16) / 16; y += jump[2] * (u < 0.3 ? 1.176 * u * u / 0.6 : 1.176 * (u - 0.15)); } else if (e > 0 && i < jump[1]) y += jump[2] * (1 - e / def.jump.len); }
    Y[i] = y; const e0 = sstep((i - ga) / 14), e1 = sstep((gb - i) / 14), up = [0, 1, 0]; UP[i] = norm([0, 1, 2].map(c => up[c] * e0 * e1 + U0[c] * (1 - e0) + U1[c] * (1 - e1)));
  }
  const Q = { N: n + 1, f: new Uint8Array(n + 1), tag: new Array(n + 1).fill(def.bridge ? 'bridge' : 'side') }; for (const k of KEYS) Q[k] = new Float32Array(n + 1);
  let L = 0; const pos = [];
  for (let i = 0; i <= n; i++) {
    if (i) L += Math.hypot(X[i] - X[i - 1], Y[i] - Y[i - 1], Z[i] - Z[i - 1]); pos.push(L);
    const a = Math.max(0, i - 1), b = Math.min(n, i + 1), T = norm([X[b] - X[a], Y[b] - Y[a], Z[b] - Z[a]]); let U = UP[i]; const e = dot(U, T); U = norm([0, 1, 2].map(c => U[c] - T[c] * e)); const R = cross(T, U);
    [Q.px[i], Q.py[i], Q.pz[i]] = [X[i], Y[i], Z[i]]; [Q.tx[i], Q.ty[i], Q.tz[i]] = T; [Q.ux[i], Q.uy[i], Q.uz[i]] = U; [Q.rx[i], Q.ry[i], Q.rz[i]] = R; Q.w[i] = wb; if (def.pipe) { const a = def.pipe * Math.PI / 180 * sstep((i - ga - 3) / 18) * sstep((gb - 3 - i) / 18); Q.pipe[i] = a > 1e-4 ? pipeK(a, wb) : 0; }
    Q.f[i] = (def.open && i > ga + 8 && i < gb - 8 ? 1 : 0) | (jump && i >= jump[0] && i < jump[1] ? 2 : 0) | (fly ? 2 : 0) | (jump && !def.deck && i >= jump[0] - 16 && i < jump[0] ? 4 : 0);
  }
  Q.ds = L / n; Q.L = L;
  for (let i = 0; i <= n; i++) { const a = Math.max(0, i - 1), b = Math.min(n, i + 1), q = (b - a) * Q.ds; Q.k[i] = ((Q.tx[b] - Q.tx[a]) * Q.rx[i] + (Q.ty[b] - Q.ty[a]) * Q.ry[i] + (Q.tz[b] - Q.tz[a]) * Q.rz[i]) / q; Q.kv[i] = -((Q.tx[b] - Q.tx[a]) * Q.ux[i] + (Q.ty[b] - Q.ty[a]) * Q.uy[i] + (Q.tz[b] - Q.tz[a]) * Q.uz[i]) / q; }
  const g0 = ga * Q.ds, g1 = gb * Q.ds; m1 = m1 < m0 ? m1 + S.L : m1;
  const frame = (bs, out = {}) => {
    const fi = Math.max(0, Math.min(n - 1e-4, bs / Q.ds)), i = Math.floor(fi), t = fi - i; for (const k of KEYS) out[k] = Q[k][i] + (Q[k][i + 1] - Q[k][i]) * t; out.f = Q.f[t < 0.5 ? i : i + 1]; out.i = i; return out;
  };
  const inv = s => { let e = wrap(s) - wrap(m0); if (e < -S.L / 2) e += S.L; return e; };
  return { i: O.branches.length, def, side, wb, fly, S: Q, frame, sa: wrap(sa), sb: wrap(sb), d0, g0, g1, m0: wrap(m0), m1: wrap(m1), mainLen: m1 - m0, len: g1 - g0, ga, gb, jump: jump && [jump[0] * Q.ds, jump[1] * Q.ds], deck: null,
    sOf: bs => wrap(bs < g0 ? m0 + bs - g0 : bs > g1 ? m1 + bs - g1 : m0 + (bs - g0) / (g1 - g0) * (m1 - m0)), into: inv, name: def.name || '', ai: def.ai ?? 0.5 };
}

// 급행열차 선로: 큰길과 나란히 놓이고, 지붕을 타는 갈림길이 있으면 그 구간에서 지붕이 길 높이에 오도록 솟아오름
//   기차는 칸(CAR m)이 이어진 끝없는 줄로 계산: 칸 번호 0 = 기관차, 1..cars-1 = 객차, 그 뒤 gap 칸은 비어 있음
export const CAR = 15, CAR_H = 4.6;
function buildRail(S, O, def, sa, sb, wrap) {
  if (sb < sa) sb += S.L;
  const n = Math.round(sb - sa), P = [], low = def.low ?? 1.5, decks = O.branches.filter(b => b.def.deck && b.def.deck.rail === (O.rails.length)), q = {};
  const proj = (x, z, s0, r) => { let best = s0, bd = 1e9; for (let s = s0 - r; s <= s0 + r; s += 0.5) { const f = frameAt(S, s, q), e = Math.hypot(x - f.px, z - f.pz); if (e < bd) { bd = e; best = s; } } const f = frameAt(S, best, q); return [best, ((x - f.px) * f.rx + (z - f.pz) * f.rz) / (Math.hypot(f.rx, f.rz) || 1)]; };
  // 지붕 구간의 큰길 기준 자리
  const D = decks.map(b => { const mid = (b.jump[0] + b.jump[1]) / 2, f = b.frame(mid, {}), g0 = b.sOf(mid), base = g0 < sa ? g0 + S.L : g0, [s, d] = proj(f.px, f.pz, base, 40), h = (b.jump[1] - b.jump[0]) / 2; return { b, a: s - h, e: s + h, d, y: f.py - CAR_H }; });
  const d0 = D.length ? D[0].d : def.d;
  for (let i = 0; i <= n; i++) {
    const s = sa + i, f = frameAt(S, s, q), l = Math.hypot(f.rx, f.rz) || 1; let y = f.py - low;
    for (const k of D) { const u = sstep(1 - Math.max(0, k.a - s, s - k.e) / 44); y += (k.y - y) * u; }
    P.push([f.px + f.rx / l * d0, y, f.pz + f.rz / l * d0, wrap(s)]);
  }
  const cum = [0]; for (let i = 1; i <= n; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2]));
  const L = cum[n], cyc = (def.cars + def.gap) * CAR, v = def.v;
  const at = u => { u = Math.max(0, Math.min(L - 1e-3, u)); let a = 0, b = n; while (b - a > 1) { const m = (a + b) >> 1; if (cum[m] <= u) a = m; else b = m; } return [a, (u - cum[a]) / (cum[a + 1] - cum[a] || 1)]; };
  const rail = { i: O.rails.length, def, L, v, cars: def.cars, cyc, d: d0, ph: def.ph || 0, CAR,
    frame: u => { const [i, t] = at(u), a = P[i], b = P[i + 1], [j] = at(u - 4), [k] = at(u + 4), T = norm([0, 1, 2].map(c => P[k + 1][c] - P[j][c])); return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, z: a[2] + (b[2] - a[2]) * t, t: T, s: a[3] }; },
    // u 자리에서 앞으로 이어진 칸이 몇 m 남았나 (기차가 없으면 -1)
    room: (u, t) => { let e = ((t + rail.ph) * v - u) % cyc; if (e < 0) e += cyc; return e < def.cars * CAR ? e : -1; } };
  const near = (x, z) => { let bi = 0, bd = 1e9; for (let i = 0; i <= n; i++) { const e = Math.hypot(P[i][0] - x, P[i][2] - z); if (e < bd) { bd = e; bi = i; } } return [cum[bi], bd]; };
  for (const k of D) { const b = k.b, f0 = b.frame(b.jump[0], {}), f1 = b.frame(b.jump[1], {}), [u0, e0] = near(f0.px, f0.pz), [u1, e1] = near(f1.px, f1.pz); b.deck = { rail, u0, u1, off: Math.max(e0, e1) }; }
  O.rails.push(rail);
}

// ---------------------------------------------------------------- 움직이는 장치: 자리는 레이스 시간으로만 정해짐 (온라인에서도 모두 같음)
//  roll 굴러오는 공 · walk 길을 가로지르는 병원균 · pend 흔들리는 추 · press 내려찍기 · spin 도는 막대 · gate 판막 문
//  train 도로 옆 급행열차 (지붕을 탈 수 있음) · cross 건널목을 가로지르는 기차 · geyser 솟구치는 간헐천 · wind 옆바람 · belt 컨베이어 · goo 끈끈이
export const MV = {
  roll: { r: 1.35, len: 70, v: 9 }, walk: { r: 1.1, w: 0.9 }, pend: { r: 1.7, w: 1.6 }, press: { r: 2.7, per: 3.2 }, spin: { r: 0.8, w: 1.5 }, gate: { r: 0.9, per: 5 },
  geyser: { r: 2.0, per: 4.2 }, wind: { len: 40, f: 13 }, belt: { len: 34, hw: 2.4, v: 16 }, goo: { len: 9, hw: 2.6 }, train: {}, cross: { per: 11, v: 30, cars: 3, span: 30, hl: 2 },
};
function initMover(m) { const o = { ...MV[m.type], ...m.o }; Object.assign(m, { r: o.r, per: o.per, len: o.len, w0: o.w, hw: o.hw, v: o.v, f: o.f, skin: o.skin, amp: (o.amp ?? 0.8) * m.w }); if (m.type === 'cross') Object.assign(m, { cars: o.cars, span: o.span, hl: o.hl, dir: o.dir || 1, tl: o.cars * 9 }); if (m.type === 'train') m.v = m.rail.v; }
const fr = x => x - Math.floor(x);
export function moverAt(m, t) {
  const T = Math.max(0, t) + m.ph;
  switch (m.type) {
    case 'roll': { const u = fr(T * m.v / m.len); m.u = u; m.cs = (0.5 - u) * m.len; m.cd = Math.sin(T * 0.9) * m.amp * 0.8; m.cy = 0; m.on = u > 0.05 && u < 0.95; break; }
    case 'walk': m.a = T * m.w0; m.cd = Math.sin(m.a) * m.amp; m.on = true; break;
    case 'pend': m.a = Math.sin(T * m.w0) * 1.05; m.cd = Math.sin(m.a) * 8; m.cy = (1 - Math.cos(m.a)) * 8; m.on = true; break;
    case 'press': { const u = fr(T / m.per); m.h = u < 0.52 ? 1 : u < 0.6 ? 1 - ((u - 0.52) / 0.08) ** 2 : u < 0.74 ? 0 : (u - 0.74) / 0.26; m.warn = u > 0.34 && u < 0.6; m.on = u > 0.56 && u < 0.76; break; }
    case 'spin': m.a = T * m.w0 * (m.o.dir || 1); m.on = true; break;
    case 'gate': { const u = fr(T / m.per); m.l = sstep(Math.min(u / 0.1, (0.5 - u) / 0.1)); m.rr = sstep(Math.min((u - 0.5) / 0.1, (1 - u) / 0.1)); m.on = true; break; }
    case 'geyser': { const u = fr(T / m.per); m.h = u < 0.62 ? 0 : Math.min(1, (u - 0.62) / 0.05, (0.98 - u) / 0.08); m.warn = u > 0.4 && u < 0.62; m.on = m.h > 0.4; break; }
    // 건널목 기차: 머리 m.h 에서 꼬리 m.h-m.tl 까지 (도로 오른쪽이 +, dir 이 -1 이면 거꾸로)
    case 'cross': { const u = fr(T / m.per) * m.per, go = (2 * m.span + m.tl) / m.v, t0 = 2; m.h = -m.span + (u - t0) * m.v; m.on = u > t0 && u < t0 + go; m.warn = u > 0.2 && u < t0 + go - m.span / m.v; break; }
    case 'wind': m.a = Math.sin(T * 0.9); m.on = true; break;
  }
  return m;
}
