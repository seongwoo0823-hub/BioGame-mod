// 트랙 중심선 만들기 (거북이 그리기 방식) — 순수 계산, three.js 없이도 돌아감
// 구간(seg) 속성:
//   len  : 길이 (수평 기준)          turn : 좌우 회전 각도(도, +오른쪽)
//   rise : 높이 변화 (부드럽게)       bank : 기울기(도, +오른쪽으로 기움). 구간에 들어선 뒤 50m 안에 그 각이 됨
//   w    : 끝에서의 도로 반폭         roll : 몸통 비틀기(도, 360 = 배럴롤)
//   loop : 세로 루프 반지름 (len 대신) shift: 루프 동안 옆으로 비켜 가는 거리
//   ramp : 점프대 (len, h) — 끝에서 직선으로 솟아 오름 → 다음 구간이 gap 이면 날아감
//   gap  : 도로 없음 (점프 구간)       open : 벽 없음 (떨어질 수 있음)
//   pipe : 하프파이프 — 가장자리의 벽 각도(도, 0 평지 ~ 65). 구간 앞뒤 18m 안에서 평지와 부드럽게 이어짐
//   ease : false 면 일정한 원으로 길게 돎 (들고 나는 16m 만 서서히) · spiral : 끝의 휨이 처음의 몇 배인지 (달팽이처럼 점점 좁아짐)
//   tag  : 표시 이름 (꾸미기/장치 배치용)
const DEG = Math.PI / 180;
const sstep = t => t * t * (3 - 2 * t);
// 긴 회전(ease:false): 휨이 0 에서 서서히 커져 가운데는 일정한 원, 끝에서 다시 0 (Q = 앞뒤로 휘어지는 데 쓰는 비율)
const arcF = (t, Q) => { const k = 1 / (1 - Q), F = u => u < Q ? k * u * u / (2 * Q) : k * (u - Q / 2); return t <= 1 - Q ? F(t) : 1 - F(1 - t); };
// 점프대 높이 곡선: 처음 30%는 기울기가 0에서 서서히 커지고 그 뒤는 일정 (입구에서 도로가 꺾여 보이지 않게)
const RQ = 0.3, RM = 1 / (1 - RQ / 2);
const rampF = t => t < RQ ? RM * t * t / (2 * RQ) : RM * (t - RQ / 2);

const spiralF = (e, Q) => {
  const M = 400, c = [0]; for (let i = 0; i < M; i++) { const t = (i + 0.5) / M; c.push(c[i] + (1 + (e - 1) * t) * sstep(Math.min(1, t / Q, (1 - t) / Q))); }
  return t => { const u = Math.min(M - 1e-6, Math.max(0, t * M)), i = Math.floor(u); return t >= 1 ? 1 : (c[i] + (c[i + 1] - c[i]) * (u - i)) / c[M]; };
};

function qmul(a, b) {
  return [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
}
const qax = (x, y, z, ang) => { const s = Math.sin(ang / 2); return [x * s, y * s, z * s, Math.cos(ang / 2)]; };
function qrot(q, v) {
  const [x, y, z, w] = q, [vx, vy, vz] = v;
  const ix = w * vx + y * vz - z * vy, iy = w * vy + z * vx - x * vz, iz = w * vz + x * vy - y * vx, iw = -x * vx - y * vy - z * vz;
  return [ix * w + iw * -x + iy * -z - iz * -y, iy * w + iw * -y + iz * -x - ix * -z, iz * w + iw * -z + ix * -y - iy * -x];
}
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// heading h(+오른쪽 회전), pitch(+위), roll(+오른쪽으로 기움) → 앞 T, 위 U
function frameOf(h, pitch, roll) {
  const q = qmul(qmul(qax(0, 1, 0, -h), qax(1, 0, 0, -pitch)), qax(0, 0, 1, roll));
  return { T: qrot(q, [0, 0, 1]), U: qrot(q, [0, 1, 0]) };
}

export function buildPath(def) {
  // 'fit' 표시된 직선 2개의 길이를 자동으로 조절해 끝이 출발점으로 돌아오게 함
  const fits = def.segs.map((g, i) => g.fit ? i : -1).filter(i => i >= 0);
  if (fits.length === 2 && !def._fitted) {
    const probe = buildCore(def, true);
    const ex = probe.end.x, ez = probe.end.z;
    const d = fits.map(i => [-Math.sin(probe.heads[i]), Math.cos(probe.heads[i])]);
    const det = d[0][0] * d[1][1] - d[1][0] * d[0][1];
    if (Math.abs(det) > 0.2) {
      const a = (-ex * d[1][1] + ez * d[1][0]) / det, b = (-ez * d[0][0] + ex * d[0][1]) / det;
      const segs = def.segs.map(g => Object.assign({}, g));
      const sc = def.scale || 1.3; segs[fits[0]].len = Math.max(8, segs[fits[0]].len + a / sc); segs[fits[1]].len = Math.max(8, segs[fits[1]].len + b / sc);
      const S = buildCore(Object.assign({}, def, { segs, _fitted: true })); S.fit = fits.map((i, k) => def.segs[i].len + (k ? b : a) / sc); return S;
    }
  }
  return buildCore(def);
}

function buildCore(def, probeOnly) {
  const heads = [];
  const raw = [];             // {p:[x,y,z], T, U, w, f(flags), tag}
  let x = 0, y = def.y0 || 0, z = 0, h = 0, roll = 0, w = def.w || 7, pp = 0;
  const STEP = 0.5;
  const push = (pitch, rollNow, flags, tag) => {
    const fr = frameOf(h, pitch, rollNow);
    raw.push({ p: [x, y, z], T: fr.T, U: fr.U, w, f: flags, tag, pp });
  };
  const segMarks = [];
  for (const seg of def.segs) {
    heads.push(h);
    const flags = (seg.open ? 1 : 0) | (seg.gap ? 2 : 0) | (seg.ramp ? 4 : 0) | (seg.loop ? 8 : 0) | (seg.tunnel ? 16 : 0), pipe = seg.pipe || 0;
    const startIdx = raw.length; pp = pipe;
    if (seg.loop) {
      const R = seg.loop, Ltot = 2 * Math.PI * R, n = Math.ceil(Ltot / STEP), sh = seg.shift != null ? seg.shift : w * 2.3;
      const rx = -Math.cos(h), rz = -Math.sin(h);   // 수평 오른쪽 (h=0 → -X)
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 2 * Math.PI;
        push(a, roll, flags, seg.tag);
        const fr = frameOf(h, a, 0);
        x += fr.T[0] * STEP; y += fr.T[1] * STEP; z += fr.T[2] * STEP;
        const k = STEP / Ltot * sh * (1 - Math.cos(a)) ;   // 옆으로 비켜 가기 (부드럽게)
        x += rx * k; z += rz * k;
      }
      segMarks.push({ seg, a: startIdx, b: raw.length });
      continue;
    }
    const len = seg.len * (seg.ramp || seg.gap ? 1 : (def.scale || 1.3)), n = Math.max(1, Math.round(len / STEP));
    const turn = (seg.turn || 0) * DEG, rise = seg.rise || 0, y0 = y, w0 = w, w1 = seg.w || w;
    const r0 = roll, bank1 = seg.bank != null ? seg.bank * DEG : (seg.turn ? 0 : 0), twist = (seg.roll || 0) * DEG;
    const h0 = h, Q = Math.min(0.3, 16 / len), hf = seg.spiral ? spiralF(seg.spiral, Q) : seg.ease === false ? t => arcF(t, Q) : sstep;
    for (let i = 0; i < n; i++) {
      const t = i / n, t1 = (i + 1) / n;
      let dy;
      if (seg.ramp) dy = rise * (rampF(t1) - rampF(t));   // 오르막: 입구는 부드럽게 꺾이고 끝은 곧게
      else dy = rise * (sstep(t1) - sstep(t));
      const pitch = Math.atan2(dy, STEP);
      const hb = h0 + turn * hf(t);
      h = hb;
      const rollNow = r0 + (bank1 - r0) * sstep(Math.min(1, i * STEP / Math.min(len, 50))) + twist * sstep(t);
      w = w0 + (w1 - w0) * sstep(t);
      push(pitch, rollNow, flags, seg.tag);
      const hn = h0 + turn * hf(t1);
      const hm = (hb + hn) / 2;
      // 수평 이동: 앞 방향 (h=0 → +Z, h>0 → 오른쪽(-X))
      x += -Math.sin(hm) * STEP; z += Math.cos(hm) * STEP; y += dy;
      h = hn;
    }
    roll = bank1 + twist; if (Math.abs(twist) > 0) roll = bank1;
    w = w1;
    segMarks.push({ seg, a: startIdx, b: raw.length });
  }
  pp = 0; const end = { x, y, z, h, roll };
  if (probeOnly) return { end, heads };
  // ---- 이음매 다듬기: 끝이 출발점과 거의 맞으면(닫는 곡선 없음) 남은 위치 오차·기울기·폭을 마지막 30m에 고루 나눔
  {
    const P1 = [0, def.y0 || 0, 0], gap0 = [P1[0] - x, P1[1] - y, P1[2] - z];
    const dist0 = Math.hypot(gap0[0], gap0[1], gap0[2]);
    if (dist0 <= 0.6 && raw.length > 10) {
      let n = Math.min(raw.length - 1, Math.round(30 / STEP));
      for (let k = 1; k <= n; k++) if (raw[raw.length - k].f & 10) { n = k - 1; break; }   // 루프·점프 구간은 건드리지 않음
      const last = raw[raw.length - 1], U0 = raw[0].U, w0 = raw[0].w;
      // 마지막 점 위(U)를 첫 점 위로 돌리는 각 (앞 방향 축 기준)
      const phi = Math.atan2(dot(cross(last.U, U0), last.T), dot(last.U, U0));
      const wEnd = last.w;
      for (let k = 0; k < n; k++) {
        const r = raw[raw.length - n + k], u = sstep((k + 1) / n);
        r.p = [r.p[0] + gap0[0] * u, r.p[1] + gap0[1] * u, r.p[2] + gap0[2] * u];
        const a = phi * u, c = Math.cos(a), sn = Math.sin(a), T = r.T, U = r.U, tu = dot(T, U), tc = cross(T, U);
        r.U = norm([U[0] * c + tc[0] * sn + T[0] * tu * (1 - c), U[1] * c + tc[1] * sn + T[1] * tu * (1 - c), U[2] * c + tc[2] * sn + T[2] * tu * (1 - c)]);
        r.w = r.w + (w0 - wEnd) * u;
      }
      x = P1[0]; y = P1[1]; z = P1[2]; roll = 0; w = w0;
    }
  }
  // ---- 닫기: 끝점 → 시작점 3차 에르미트 곡선
  const P0 = [x, y, z], P1 = [0, def.y0 || 0, 0];
  const T0 = [-Math.sin(h), 0, Math.cos(h)], T1 = [0, 0, 1];
  const dist = Math.hypot(P1[0] - P0[0], P1[1] - P0[1], P1[2] - P0[2]);
  const m = dist * (def.closeTension || 1.0);
  const cStart = raw.length;
  if (dist > 0.6) {
    const n = Math.ceil(dist * 1.6 / STEP);
    const pt = t => { const t2 = t * t, t3 = t2 * t, a = 2 * t3 - 3 * t2 + 1, b = t3 - 2 * t2 + t, c = -2 * t3 + 3 * t2, d = t3 - t2;
      return [0, 1, 2].map(i => a * P0[i] + b * m * T0[i] + c * P1[i] + d * m * T1[i]); };
    const r0 = roll, w0 = w, w1 = def.w || 7;
    for (let i = 0; i < n; i++) {
      const t = i / n, p = pt(t), q = pt(Math.min(1, t + 1e-3)), dx = q[0] - p[0], dyv = q[1] - p[1], dz = q[2] - p[2];
      const hh = Math.atan2(-dx, dz), pitch = Math.atan2(dyv, Math.hypot(dx, dz));
      const fr = frameOf(hh, pitch, r0 * (1 - sstep(t)));
      raw.push({ p, T: fr.T, U: fr.U, w: w0 + (w1 - w0) * sstep(t), f: 0, tag: 'close', pp: 0 });
    }
  }
  // ---- 실제 길이로 1단위 간격 다시 뽑기
  const cum = [0];
  for (let i = 1; i <= raw.length; i++) { const a = raw[i - 1].p, b = raw[i % raw.length].p; cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])); }
  const L = cum[raw.length];
  const N = Math.round(L);
  const ds = L / N;
  const A = n => new Float32Array(n);
  const S = { N, L, ds, px: A(N), py: A(N), pz: A(N), tx: A(N), ty: A(N), tz: A(N), ux: A(N), uy: A(N), uz: A(N), rx: A(N), ry: A(N), rz: A(N), w: A(N), k: A(N), kv: A(N), pipe: A(N), f: new Uint8Array(N), tag: new Array(N), end, closeLen: L - cum[cStart] };
  let j = 0;
  for (let i = 0; i < N; i++) {
    const s = i * ds;
    while (j < raw.length - 1 && cum[j + 1] <= s) j++;
    const a = raw[j], b = raw[(j + 1) % raw.length], segLen = cum[j + 1] - cum[j], t = segLen > 0 ? (s - cum[j]) / segLen : 0;
    const p = [0, 1, 2].map(c => a.p[c] + (b.p[c] - a.p[c]) * t);
    let T = norm([0, 1, 2].map(c => a.T[c] + (b.T[c] - a.T[c]) * t));
    let U = [0, 1, 2].map(c => a.U[c] + (b.U[c] - a.U[c]) * t);
    // U 를 T 에 수직으로
    const d = dot(U, T); U = norm([U[0] - T[0] * d, U[1] - T[1] * d, U[2] - T[2] * d]);
    const R = cross(T, U);
    S.px[i] = p[0]; S.py[i] = p[1]; S.pz[i] = p[2]; S.tx[i] = T[0]; S.ty[i] = T[1]; S.tz[i] = T[2];
    S.ux[i] = U[0]; S.uy[i] = U[1]; S.uz[i] = U[2]; S.rx[i] = R[0]; S.ry[i] = R[1]; S.rz[i] = R[2];
    S.w[i] = a.w + (b.w - a.w) * t; S.f[i] = t < 0.5 ? a.f : b.f; S.tag[i] = a.tag;
  }
  // 하프파이프: 구간의 벽 각도를 앞뒤로 매끈하게 번지게 한 뒤, 단면 원호의 휨(1/반지름)으로 바꿔 둠
  if (raw.some(r => r.pp)) {
    let a = new Float32Array(N), jj = 0;
    for (let i = 0; i < N; i++) { const s = i * ds; while (jj < raw.length - 1 && cum[jj + 1] <= s) jj++; a[i] = raw[jj].pp * DEG; }
    const m = Math.round(9 / ds);
    for (let pass = 0; pass < 2; pass++) { const b = new Float32Array(N); let sum = 0; for (let q = -m; q <= m; q++) sum += a[(q + N) % N]; for (let i = 0; i < N; i++) { b[i] = sum / (2 * m + 1); sum += a[(i + m + 1) % N] - a[(i - m + N) % N]; } a = b; }
    for (let i = 0; i < N; i++) S.pipe[i] = a[i] < 1e-4 ? 0 : pipeK(a[i], S.w[i]);
  }
  // 도로 평면 안에서의 휘어짐 (오른쪽 +)
  for (let i = 0; i < N; i++) {
    const a = (i - 1 + N) % N, b = (i + 1) % N;
    const dT = [(S.tx[b] - S.tx[a]) / (2 * ds), (S.ty[b] - S.ty[a]) / (2 * ds), (S.tz[b] - S.tz[a]) / (2 * ds)];
    S.k[i] = dT[0] * S.rx[i] + dT[1] * S.ry[i] + dT[2] * S.rz[i];
    S.kv[i] = -(dT[0] * S.ux[i] + dT[1] * S.uy[i] + dT[2] * S.uz[i]);      // 세로로 휜 정도 (+ 언덕 꼭대기)
  }
  // 구간 위치(실제 거리)
  S.marks = segMarks.map(m => ({ seg: m.seg, s0: cum[m.a], s1: cum[Math.min(m.b, raw.length)] }));
  // ---- 출발선 옮기기: 첫 직선 구간 안쪽으로 → 출발 그리드가 평평한 직선 위에 놓임
  const m0 = S.marks[0], firstLen = m0 ? m0.s1 - m0.s0 : 0;
  const off = def.startAt != null ? def.startAt : Math.min(48, Math.max(0, firstLen - 22));
  const k0 = Math.round(off / ds);
  if (k0 > 0) {
    for (const key of ['px', 'py', 'pz', 'tx', 'ty', 'tz', 'ux', 'uy', 'uz', 'rx', 'ry', 'rz', 'w', 'k', 'kv', 'pipe', 'f', 'tag']) {
      const a = S[key], c = a.slice ? a.slice() : [...a];
      for (let i = 0; i < N; i++) a[i] = c[(i + k0) % N];
    }
    const sh = k0 * ds;
    for (const m of S.marks) { m.s0 -= sh; m.s1 -= sh; }
  }
  S.startShift = k0 * ds;
  return S;
}

// s 위치의 틀 (보간)
export function frameAt(S, s, out) {
  const L = S.L; s = ((s % L) + L) % L;
  const fi = s / S.ds, i = Math.floor(fi) % S.N, j = (i + 1) % S.N, t = fi - Math.floor(fi);
  const l = (arr) => arr[i] + (arr[j] - arr[i]) * t;
  out = out || {};
  out.px = l(S.px); out.py = l(S.py); out.pz = l(S.pz);
  out.tx = l(S.tx); out.ty = l(S.ty); out.tz = l(S.tz);
  out.ux = l(S.ux); out.uy = l(S.uy); out.uz = l(S.uz);
  out.rx = l(S.rx); out.ry = l(S.ry); out.rz = l(S.rz);
  out.w = l(S.w); out.k = l(S.k); out.kv = l(S.kv); out.pipe = l(S.pipe); out.f = t < 0.5 ? S.f[i] : S.f[j]; out.i = t < 0.5 ? i : j;
  return out;
}
// 노면 단면: 도로 가운데에서 옆으로 d 만큼 간 자리의 높이 o.y 와 기울기 o.a (평지는 0)
//   f.pipe 가 0 이 아니면 하프파이프 = 원호의 휨(1/반지름). 가운데 바닥(폭의 28%)은 평평하고 그 바깥이 둥글게 솟음
//   자리 = f.p + f.r·d + f.u·(o.y + 카트 높이) · 바닥의 위쪽 = f.u·cos(o.a) - f.r·sin(o.a) · 바닥의 오른쪽 = f.r·cos(o.a) + f.u·sin(o.a)
export const PIPE_FLAT = 0.28;
const PIPE_MAX = 0.94;
export const pipeK = (ang, w) => Math.sin(ang) / (w * (1 - PIPE_FLAT));
export function surf(f, d, o = {}) {
  const k = f.pipe, e = k ? Math.abs(d) - f.w * PIPE_FLAT : 0;
  if (!(e > 0)) { o.y = 0; o.a = 0; return o; }
  const s = Math.min(PIPE_MAX, e * k), c = Math.sqrt(1 - s * s);
  o.y = (1 - c) / k + Math.max(0, e - PIPE_MAX / k) * s / c; o.a = (d < 0 ? -1 : 1) * Math.asin(s);
  return o;
}
