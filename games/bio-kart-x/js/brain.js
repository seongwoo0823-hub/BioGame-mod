// 배우는 AI: 작은 신경망(눈 → 생각 → 손) + 진화 학습. 화면 없이도 돌아감 (작업자 스레드 · 레이스 양쪽에서 씀)
//   사람이 "이렇게 달려라" 라고 정해 준 규칙은 없음. 보이는 것과 누를 수 있는 키만 주고, 멀리·빨리 간 운전사의 신경망을 물려줌.
import { Race } from './race.js';
import { buildLayout, moverAt } from './layout.js';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
// ---------------------------------------------------------------- 신경망
export const EYES = [7, 16, 28, 44, 66];            // 앞길을 보는 거리 (m)
export const IN_NAMES = ['앞길 7m', '앞길 16m', '앞길 28m', '앞길 44m', '앞길 66m', '왼쪽 벽', '오른쪽 벽', '속도', '차 방향', '미끄러짐', '드리프트 중', '난간 없음', '장애물 방향', '장애물 거리', '순간 부스터 기회', '부스터 있음', '벽 충돌 예감', '부스터 켜짐', '곧은 길 길이', '가속 발판 쪽', '급커브'];
export const OUT_NAMES = ['핸들', '가속 · 브레이크', '드리프트', '부스터', '순간 부스터'];
export const NI = IN_NAMES.length, NH = 12, NO = OUT_NAMES.length, NN = (NI + 1) * NH + (NH + 1) * NO;
// 맵 빌드 유전자: 한 바퀴를 32구간으로 나눠 구간마다 [달릴 자리 · 부스터 · 드리프트 · 가속] 버릇, 그리고 지름길을 탈지 말지
export const SEC = 32, NG = 4, NF = 4, NW = NN + SEC * NG + NF;
const LINE = NN, BOOST = NN + SEC, DRIFT = NN + SEC * 2, GAS = NN + SEC * 3, FORK = NN + SEC * NG;
const q3 = v => Math.round(v * 1000) / 1000;        // 저장한 뒤에도 똑같이 달리도록 늘 소수 셋째 자리까지만

export function newBrain(rnd = Math.random) { const w = new Float32Array(NW); for (let i = 0; i < NN; i++) w[i] = q3(gauss(rnd) * 0.7); for (let i = FORK; i < NW; i++) w[i] = q3(gauss(rnd) * 0.5); return w; }
export function gauss(rnd) { return Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(6.283185 * rnd()); }
export const packBrain = w => [...w].map(q3);
export const okBrain = w => !!w && w.length === NW && [...w].every(v => Number.isFinite(v));

// 예전 신경망(입력 16 · 출력 4, 맵 빌드 없음)을 지금 모양으로 옮김. 새 연결은 0 에서 시작함. 보는 법이 조금 달라져서 기록은 다시 시험해 매김
export function upBrain(w) {
  if (!w || w.length !== 256) return w; const o = new Array(NW).fill(0); let a = 0, b = 0;
  for (let j = 0; j < NH; j++) { for (let i = 0; i < 17; i++) o[b + i] = w[a++]; b += NI + 1; }
  for (let j = 0; j < 4; j++) for (let i = 0; i <= NH; i++) o[b++] = w[a++];
  return o;
}
// 앞길 훑어보기용: 가장 가까운 길 조각의 휨·폭·표시만 (빠르게)
function look(tr, o, f) { const Q = o.br ? o.br.S : tr.S, i = o.br ? Math.min(Q.N - 1, Math.max(0, Math.round(o.bs / Q.ds))) : Math.round(o.s / Q.ds) % Q.N; f.k = Q.k[i]; f.w = Q.w[i]; f.f = Q.f[i]; return f; }
function gene(w, at, u) { const i = Math.floor(u), t = u - i; return w[at + i % SEC] * (1 - t) + w[at + (i + 1) % SEC] * t; }

// 앞을 보고(감각) → 신경망 → 키. r.io 에 마지막 값이 남아 화면에서 신경망을 그릴 수 있음
const F = {};
export function sense(race, r, x) {
  const w = r.brain, KS = SEC / race.L, road = !r.br && r.ai.road;
  const p = r.phys, tr = race.track, d = p.position.x, v = p.forwardSpeed, h = p.heading, go = p.drift.active ? p.moveHeading : h;     // 드리프트 중에는 몸통이 아니라 미끄러져 가는 쪽을 기준으로 봄
  // 도로가 휘는 만큼 따라가며 앞길 가운데가 어느 쪽에 보이는지 (도로 좌표에서 펼쳐 봄)
  let a = 0, y = 0, open = 0, i = 0; const ST = 3.5;
  for (let q = ST; i < EYES.length; q += ST) {
    const o = ahead(race, r, q), f = look(tr, o, F);
    a += f.k * ST; y += Math.sin(clamp(a, -1.5, 1.5)) * ST; if (q < 30 && f.f & 1) open = 1;
    if (q >= EYES[i]) { const aim = o.br ? 0 : road && road.fly ? road.d0 : clamp(gene(w, LINE, o.s * KS), -1, 1) * Math.max(0, f.w - 2); x[i] = clamp((Math.atan2(y + aim - d, q) - go) * 2, -2, 2); i++; }
  }
  const wR = tr.lim(r, 1), wL = tr.lim(r, -1);
  x[5] = clamp((d + wL) / 6, 0, 2) - 1; x[6] = clamp((wR - d) / 6, 0, 2) - 1;
  x[7] = v / 28 - 1; x[8] = clamp(h * 2, -2, 2); x[9] = clamp(p.slip * 2.5, -2, 2);
  x[10] = p.drift.active ? p.drift.direction : 0; x[11] = open;
  // 가장 가까운 장애물·다른 카트 (닿을 때쯤의 자리)
  let bd = 45, bo = 0;
  const see = (e, c, rad) => { if (e > 1 && e < bd && Math.abs(c - d) < rad + 5) { bd = e; bo = c; } };
  for (const m of tr.movers) {
    if (m.type === 'wind' || m.type === 'train' || m.type === 'belt' && m.v > 0) continue;
    const e = race.rel(m, r); if (e < 1 || e > 45) continue;
    if (m.type === 'belt' || m.type === 'goo') { see(e, m.d, m.hw); continue; }
    moverAt(m, race.time + e / Math.max(12, v)); if (m.type === 'cross') { if (m.on) see(e, d, 6); continue; } if (m.type === 'gate') { see(e, m.l > 0.2 ? -3 : m.rr > 0.2 ? 3 : 99, 6); continue; }
    see(e, m.d + (m.cd || 0), m.r);
  }
  for (const o of race.hazards) if (o.t <= 0) see(race.rel(o, r), o.d, o.r);
  for (const o of race.racers) if (o !== r && !o.fly) { const e = race.rel(o, r); if (e < 16 && o.speed < v + 1) see(e, o.d, 1.9); }
  x[13] = 1 - bd / 45; x[12] = x[13] > 0 ? clamp((bo - d) / 3, -2, 2) : 0;
  x[14] = canTap(p) ? 1 : 0; x[15] = r.nitro > 0 || r.exReady ? 1 : 0;
  // 0.45초 뒤에 벽을 넘어가 있을지: 왼쪽 벽이면 -, 오른쪽 벽이면 +
  const f0 = look(tr, r, F), T = 0.45, pd = d + p.velocity.x * T - 0.5 * f0.k * v * v * T * T;
  x[16] = clamp((pd - wR + 1.6) / 3, 0, 1.5) - clamp((-pd - wL + 1.6) / 3, 0, 1.5);
  x[17] = p.boost.nitroActive || p.boost.exceedActive || p.boost.miniActive ? 1 : 0;
  let st = 0; while (st < 96 && Math.abs(look(tr, ahead(race, r, st), F).k) < 0.012) st += 6; x[18] = st / 48 - 1;
  // 0.2~0.7초 뒤 커브를 핸들만으로 돌 수 있나: 0 을 넘으면 드리프트가 필요한 커브
  let kA = 0; for (let q = v * 0.2; q <= v * 0.7; q += 4) kA = Math.max(kA, Math.abs(look(tr, ahead(race, r, q), F).k)); x[20] = v > 12 ? clamp((kA * v / (2.75 - 1.57 * v / 42 + 0.3) - 0.8) * 1.6, -1, 2) : -1;
  let pb = 48, po = 0; for (const o of tr.pads) { const e = race.rel(o, r); if (e > 1 && e < pb) { pb = e; po = o.d; } }
  for (const m of tr.movers) if (m.type === 'belt' && m.v > 0) { const e = race.rel(m, r) + m.len / 2; if (e > 1 && e < pb) { pb = e; po = m.d; } }
  x[19] = pb < 48 ? clamp((po - d) / 4, -1.5, 1.5) : 0;
  return x;
}
const canTap = p => p.boost.instReady && p.boost.instEnded || p.drift.active && p.drift.phase === 'recover' && p.drift.time >= p.config.instantMinDrift && Math.abs(p.slip) < 0.13;
const spot = { s: 0, bs: 0, br: null };
function ahead(race, r, q) {      // 갈림길 안이면 그 길을, 아니면 큰길을 따라 q 만큼 앞
  const b = r.br, g = !b && r.ai.road;
  if (b) { if (r.bs + q < b.g1) { spot.br = b; spot.bs = r.bs + q; } else { spot.br = null; spot.s = b.m1 + r.bs + q - b.g1; } return spot; }
  if (g && !g.fly) { const e = race.wrapDelta(g.m0, r.s); if (e > -1 && q > e && g.g0 + q - e < g.g1) { spot.br = g; spot.bs = g.g0 + q - e; return spot; } }
  spot.br = null; spot.s = race.track.wrap(r.s + q);
  return spot;
}
export function forward(w, x, H, O) {
  let k = 0;
  for (let j = 0; j < NH; j++) { let a = w[k++]; for (let i = 0; i < NI; i++) a += w[k++] * x[i]; H[j] = Math.tanh(a); }
  for (let j = 0; j < NO; j++) { let a = w[k++]; for (let i = 0; i < NH; i++) a += w[k++] * H[i]; O[j] = Math.tanh(a); }
}
// 레이스가 1/120초마다 부름. 생각은 초당 30번
export function drive(race, r, dt) {
  const ai = r.ai; ai.think -= dt; if (ai.think > 0) return; ai.think += 1 / 30; if (ai.think < 0) ai.think = 0;
  if (r.fly) return;
  const io = r.io || (r.io = { x: new Float32Array(NI), h: new Float32Array(NH), o: new Float32Array(NO) }), I = r.input, w = r.brain;
  // 지름길: 유전자가 + 면 입구 70m 앞부터 그 길을 보고 달림
  ai.road = null; if (!r.br && !r.finished) for (const b of race.track.branches) { const e = race.wrapDelta(b.fly ? b.sa : b.m0, r.s); if (e > -4 && e < 70 && w[FORK + b.i % NF] > 0 && (!b.deck || (ai.dk === b.i + ':' + r.lap ? ai.dkOn : (ai.dk = b.i + ':' + r.lap, ai.dkOn = race.deckOk(r, b))))) ai.road = b; }
  sense(race, r, io.x); forward(w, io.x, io.h, io.o);
  const u = race.track.wrap(r.s) * SEC / race.L, clip = v => clamp(v, -1.5, 1.5), o = io.o;
  o[1] = clip(o[1] + gene(w, GAS, u)); o[2] = clip(o[2] + gene(w, DRIFT, u)); o[3] = clip(o[3] + gene(w, BOOST, u));
  const [st, go, dr, bo, tap] = o;
  // 핸들은 왼쪽·오른쪽 키뿐이라, 조금만 꺾고 싶을 때는 키를 톡톡 끊어 누름
  ai.pw = (ai.pw || 0) + Math.min(1, Math.abs(st) * 1.25); const on = ai.pw >= 1; if (on) ai.pw -= 1;
  I.left = on && st < 0; I.right = on && st > 0;
  I.throttle = go > -0.35; I.brake = go < -0.7; I.drift = dr > 0.3;
  // 순간 부스터: 가속 키를 한 번 떼었다가 다시 밟음
  if (ai.tap) ai.tap = 0; else if (tap > 0.3 && canTap(r.phys) && I.throttle) { I.throttle = false; ai.tap = 1; }
  if (bo > 0.3 && race.state === 'race') { if (r.exReady) race.useExceed(r); else race.useItem(r); }
  if (r.finished) { I.throttle = r.speed < 20; I.drift = false; }
  // 벽에 끼어 못 움직이면 사람의 '제자리 복귀' 키와 같은 것을 누름 (학습 중에는 그 자리에서 탈락)
  if (!race.lab && race.state === 'race' && !r.finished) { ai.stuck = r.speed < 5 ? (ai.stuck || 0) + 1 / 30 : 0; if (ai.stuck > 2 || r.wrongWay > 1.5) { ai.stuck = 0; r.wrongWay = 0; race.rescue(r); } }
}

// ---------------------------------------------------------------- 진화 학습
export const POP = 30;
const KART = { kart: 'k01', char: 'c01', skill: 1 };       // 모두 같은 성능(fair)으로 배움
export function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// 벽을 싫어하게: 부딪히거나 긁은 만큼 "초" 로 벌을 줌. 순위는 늘 [기록 + 벌점] 으로 매김
export const PAIN = { hit: 0.9, hard: 1.5, rub: 1.5, fall: 1.0 };
// 부스터를 모아 쓰면 칭찬(초). 부모를 고를 때만 쓰고 세대가 지나면 줄임. 최고 AI 는 언제나 진짜 기록으로 뽑음
const NICE = { nitro: 0.9, exceed: 1.3, miniboost: 0.3, gauge: 0.4 };
const EXAM = [[-2.4, 0], [2.4, 4.3], [0.5, 8.1]];

export class Lab {
  constructor(map, o = {}) {
    this.map = map; this.track = { ...buildLayout(map), map }; this.L = this.track.L;
    this.rnd = mulberry(o.seed ?? (Math.random() * 1e9 | 0));
    this.gen = o.gen | 0; this.hist = o.hist ? o.hist.slice() : []; this.laps = 1;
    this.best = o.best ? { ...o.best, w: Float32Array.from(o.best.w) } : null;      // 지금까지 가장 잘 달린 운전사 {w, time, dist, gen, hits, run}
    if (this.best && !this.best.run) Object.assign(this.best, this.exam(this.best.w));       // 예전 저장: 새 채점으로 다시 시험
    this.marks = (o.marks || []).slice();        // 세대별 1등 (비교 레이스용)
    this.stale = 0; this.step = { net: 0.1, map: 0.35 };      // 돌연변이 크기: 잘 먹히면 키우고 안 먹히면 줄임
    this.pop = [];
    for (let i = 0; i < POP; i++) this.pop.push(this.best ? (i ? this.child(this.best.w, this.best.w, i) : { w: this.best.w }) : { w: newBrain(this.rnd) });
    this.begin();
  }
  // 신경망 돌연변이: 숫자 여럿을 조금씩
  mutate(w, s) { const o = Float32Array.from(w), rate = 0.3 + this.rnd() * 0.5; for (let i = 0; i < NN; i++) if (this.rnd() < rate) o[i] = q3(o[i] + gauss(this.rnd) * s); if (this.rnd() < 0.1) o[this.rnd() * NN | 0] = q3(gauss(this.rnd)); return o; }
  // 맵 빌드 돌연변이: 이어진 몇 구간의 버릇 한 가지를 바꿈 · 가끔 지름길 선택을 뒤집음
  rebuild(w, s) {
    const o = Float32Array.from(w), n = 1 + (this.rnd() * 3 | 0);
    for (let k = 0; k < n; k++) {
      const g = [0, 0, 0, 1, 1, 2, 2, 3][this.rnd() * 8 | 0], c = this.rnd() * SEC, wd = 0.8 + this.rnd() * 3, v = gauss(this.rnd) * s * (g ? 1.6 : 1);
      for (let i = 0; i < SEC; i++) { let e = Math.abs(i - c); e = Math.min(e, SEC - e); if (e < wd) { const a = NN + g * SEC + i; o[a] = q3(clamp(o[a] + v * (1 - e / wd * 0.6), -1.5, 1.5)); } }
    }
    const B = this.track.branches.length; if (B && this.rnd() < 0.12) { const a = FORK + (this.rnd() * B | 0) % NF; o[a] = q3(o[a] > 0 ? -0.5 : 0.5); }
    return o;
  }
  cross(a, b) {       // 신경세포 단위로 섞기 (한 세포의 연결은 통째로) + 맵 빌드는 이어진 구간째로
    const o = Float32Array.from(a), n1 = NI + 1, n2 = NH + 1, B = NH * n1;
    for (let j = 0; j < NH; j++) if (this.rnd() < 0.5) for (let i = 0; i < n1; i++) o[j * n1 + i] = b[j * n1 + i];
    for (let j = 0; j < NO; j++) if (this.rnd() < 0.5) for (let i = 0; i < n2; i++) o[B + j * n2 + i] = b[B + j * n2 + i];
    const c = this.rnd() * SEC | 0, len = this.rnd() * SEC | 0; for (let k = 0; k < len; k++) for (let g = 0; g < NG; g++) { const i = NN + g * SEC + (c + k) % SEC; o[i] = b[i]; }
    return o;
  }
  // 자손 하나. 완주 전에는 신경망 위주, 완주하고 나면 맵 빌드도 함께 찾음
  child(a, b, i) {
    const fin = this.best && this.best.time, s = this.step, amp = 0.4 + this.rnd() * 1.2;
    let w = b !== a && this.rnd() < 0.25 ? this.cross(a, b) : a, kind = '';
    if (!fin) { w = this.mutate(w, 0.35 * amp); if (this.rnd() < 0.3) w = this.rebuild(w, 0.4); }
    else { kind = ['both', 'both', 'map', 'net'][i % 4]; if (kind !== 'map') w = this.mutate(w, s.net * amp); if (kind !== 'net') w = this.rebuild(w, s.map * amp); }
    return { w, kind };
  }
  // 한 세대 시작: 같은 출발 조건에서 저마다 혼자 달림 (서로 부딪히지 않게)
  begin() {
    const d = (this.rnd() - 0.5) * 5, t0 = this.rnd() * 12;
    this.cars = this.pop.map((p, i) => { const c = makeCar(this.track, p.w, this.laps, d, t0, i); c.kind = p.kind || ''; return c; });
    this.t = 0; this.alive = POP; this.pace = [];
    this.gen++;
  }
  // 1/60초 진행. 세대가 끝나면 결과를 돌려줌
  tick() {
    this.t += 1 / 60; let n = 0; const P = this.best && this.best.time ? this.pace : null;
    for (const c of this.cars) if (c.on) {
      runCar(c, this.L, this.laps);
      // 40m 마다 가장 빨랐던 시간과 견줘 너무 뒤처지면 그만 (다음 세대를 빨리 시작)
      if (P && c.on) { const k = c.top / 40 | 0; if (k > c.mk) { c.mk = k; if (P[k] == null) P[k] = c.t; else if (c.t + c.pain > P[k] * 1.06 + 1.8) { c.why = 'slow'; c.on = false; score(c, this.L, this.laps); } } }
      if (c.on) n++;
    }
    this.alive = n;
    return n ? null : this.next();
  }
  next() {
    const nw = 1.5 * Math.max(0.25, 1 - this.gen / 60) * 5 / this.laps, val = c => c.fit + c.nice * nw * (c.end ? 1 : 0.4), C = this.cars.slice().sort((a, b) => val(b) - val(a)), pure = this.cars.slice().sort((a, b) => b.fit - a.fit);
    const done = C.filter(c => c.lapT > 0), avg = C.reduce((a, c) => a + Math.min(c.dist, this.L), 0) / POP;
    const lap = done.length ? Math.min(...done.map(c => c.lapT)) : 0;
    const res = { gen: this.gen, best: Math.min(1, Math.max(...C.map(c => c.dist)) / this.L), avg: avg / this.L, done: done.length, lap, hits: q3(C.reduce((a, c) => a + c.hits, 0) / Math.max(0.1, C.reduce((a, c) => a + c.dist, 0) / this.L)) };
    this.hist.push(res); if (this.hist.length > 400) this.hist.splice(0, this.hist.length - 400);
    // 기록은 여러 출발 조건에서 다시 달려 본 평균으로 비교 (운 좋은 한 번을 걸러냄)
    let imp = false;
    for (const c of new Set([pure[0], pure[1], C[0]])) { if (this.best && c.w === this.best.w) continue; const e = this.exam(c.w); if (!this.best || e.score > this.best.score) { this.best = { w: c.w, gen: this.gen, ...e }; imp = true; this.luck(c.kind, 1.25); } }
    if (imp) this.stale = 0; else { this.stale++; this.luck('both', 0.97); if (this.stale % 24 === 0) this.step = { net: 0.16, map: 0.6 }; }      // 오래 막히면 크게 흔들어 새 길을 찾음
    res.imp = imp; res.time = this.best.time; res.bh = this.best.hits;
    if (this.gen === 1) { const m = C[POP >> 1]; this.marks = [{ gen: 1, mid: 1, w: m.w, time: 0, dist: m.dist / this.L }]; }   // 비교용: 갓 태어난 보통 운전사
    if (imp) this.mark();
    // 완주하는 운전사가 늘면 두 바퀴로 (이미 빠른 상태로 출발선을 지나는 연습)
    if (this.laps === 1 && done.length >= POP * 0.2) this.laps = 2;
    const top = () => { let b = this.rnd() * POP | 0; for (let k = 0; k < 2; k++) b = Math.min(b, this.rnd() * POP | 0); return C[b].w; };
    // 부스터 챔피언: 1등보다 조금 느려도 부스터를 가장 잘 모아 쓰는 카트를 따로 남겨 부모로 씀 (안전하지만 느린 길에 갇히지 않게)
    const A = this.ace; if (A) A.v -= 0.4;
    for (const c of C) if (c.nice > 0.5 && (c.end || !this.best.time)) { const v = (c.end ? c.fit : c.fit - 60) + Math.min(c.nice, 12) * 5 / this.laps; if (!this.ace || v > this.ace.v) this.ace = { w: c.w, v }; }
    const ace = this.ace ? this.ace.w : this.best.w;
    const P = [{ w: this.best.w }, ...C.slice(0, 3).filter(c => c.w !== this.best.w).map(c => ({ w: c.w }))];
    // 구간 챔피언: 구간마다 가장 빨랐던 카트의 맵 빌드를 이어 붙인 자손
    if (this.best.time && done.length > 3) P.push({ w: this.splice(C), kind: 'map' });
    while (P.length < POP - 1) P.push(this.child((k => k < 0.35 ? this.best.w : k < 0.65 ? ace : top())(this.rnd()), top(), P.length));
    P.push(this.best.time ? { w: this.mutate(this.rebuild(this.best.w, 0.7), 0.3) } : { w: newBrain(this.rnd) });
    this.pop = P; this.begin();
    return res;
  }
  luck(kind, k) { const s = this.step; if (kind !== 'map') s.net = clamp(s.net * k, 0.03, 0.3); if (kind !== 'net') s.map = clamp(s.map * k, 0.1, 0.8); }
  splice(C) {
    const o = Float32Array.from(this.best.w), F = C.filter(c => c.end);
    for (let i = 0; i < SEC; i++) { let b = null, t = 1e9; for (const c of F) { const j = c.sec[i]; if (j && j < t) { t = j; b = c; } } if (b) for (let g = 0; g < NG; g++) o[NN + g * SEC + i] = b.w[NN + g * SEC + i]; }
    return o;
  }
  mark() { const l = this.marks[this.marks.length - 1], m = { gen: this.best.gen, w: this.best.w, time: this.best.time, dist: this.best.dist }; if (l && !l.mid && l.gen === m.gen) this.marks.pop(); this.marks.push(m); if (this.marks.length > 7) this.marks.splice(1 + (this.rnd() * 4 | 0), 1); }
  // 시험: 늘 같은 세 가지 출발 조건으로 두 바퀴 → 완주했으면 한 바퀴 평균 시간
  //   w 가 없으면 사람이 규칙을 짜 넣은 기본 AI 를 같은 조건에서 시험 (비교 기준)
  exam(w) {
    let score = 0, time = 0, dist = 0, ok = 0, hits = 0, run = null; const N = w ? 3 : 9;      // 기본 AI 는 주사위를 굴리는 부분이 있어 여러 번
    for (let i = 0; i < N; i++) { const [d, t0] = EXAM[i % 3], c = makeCar(this.track, w, 2, d, t0, 0); while (c.on) runCar(c, this.L, 2); score += c.fit; hits += c.hits; dist += Math.min(c.dist, this.L * 2); if (c.end) { ok++; time += c.end / 2; if (!run || c.end < run.t) run = { d, t0, t: c.end, hits: c.hits }; } }
    return { score: score / N, time: w ? ok === N ? time / N : 0 : ok ? time / ok : 0, dist: dist / N / this.L, ok, hits: hits / N / 2, run };
  }
  save() { const p = b => ({ ...b, w: packBrain(b.w) }); return { v: 2, gen: this.gen - 1, best: this.best && p(this.best), hist: this.hist.slice(-200), marks: this.marks.map(p) }; }
}

function makeCar(track, w, laps, d, t0, i) {
  const race = new Race(track, { mode: 'speed', laps, fair: true, difficulty: 2 });
  const r = race.add({ ...KART, id: 'L' + i, brain: w }); if (!w) r.aiStart = 9;
  labStart(race, r, d, t0);
  return { race, r, w, i, t0, on: true, t: 0, top: 0, topT: 0, dist: 0, fit: 0, lapT: 0, end: 0, hits: 0, pain: 0, nice: 0, rub: 0, mk: 0, sec: new Float32Array(SEC), ps: -1, why: '' };
}
// 연습장 출발: 카운트다운 없이 정해진 자리·시각에서. 3D 영상도 이것으로 시작해 똑같이 달림
export function labStart(race, r, d, t0) { race.lab = true; race.grid(); r.phys.position.x = d; race.state = 'race'; race.time = race.t0 = t0; r.lapStart = t0; r.startDone = true; }
export function labStep(race) { race.step(1 / 120); race.step(1 / 120); race.time += 1 / 60; }
// 최고 AI 의 달린 자국 (맵 빌드 보기): 0.1초마다 [x, z, 0 보통 · 1 드리프트 · 2 부스터 · 3 순간 부스터]
export function traceRun(map, w, run) {
  const track = { ...buildLayout(map), map }, L = track.L, c = makeCar(track, Float32Array.from(w), 2, run.d, run.t0, 0), out = [], f = {}; let n = 0;
  while (c.on) { runCar(c, L, 2); const r = c.r, b = r.phys.boost; if (r.lap === 1 && n++ % 6 === 0) { track.at(r, f); out.push([f.px + f.rx * r.d, f.pz + f.rz * r.d, r.phys.drift.active ? 1 : b.nitroActive || b.exceedActive ? 2 : b.miniActive ? 3 : 0]); } }
  return { pts: out, t: c.end, hits: c.hits };
}
function runCar(c, L, laps) {
  const { race, r } = c; labStep(race); c.t += 1 / 60;
  for (const e of r.events) {
    if (e[0] === 'wall') { c.hits++; c.pain += PAIN.hit + PAIN.hard * e[1]; }
    else if (e[0] === 'fall' || e[0] === 'knock' || e[0] === 'bump' || e[0] === 'squash') c.pain += PAIN.fall;
    else if (NICE[e[0]]) c.nice += NICE[e[0]];
  }
  r.events.length = 0; race.events.length = 0;
  // 벽을 긁으며 달리는 시간도 벌점 (물리로는 손해가 거의 없어서 그냥 두면 벽에 기대 달리는 버릇이 듦)
  const d = r.d; if (!r.fly && !r.airborne && r.fx.fall <= 0 && Math.abs(d) > race.track.lim(r, Math.sign(d) || 1) - 0.98) { c.pain += PAIN.rub / 60; c.rub += 1 / 60; }
  const g = r.progress + 11;                 // 출발한 자리부터 간 거리
  if (g > c.top + 1.5) { c.top = g; c.topT = c.t; }
  c.dist = Math.max(0, c.top); if (r.lap >= 1 && !c.lapT) c.lapT = r.lapTimes[0];
  if (r.lap === laps - 1) { const k = Math.min(SEC - 1, r.s / L * SEC | 0); c.sec[k] += 1 / 60; }
  if (r.lap >= laps) { c.end = r.finishTime || c.t; c.why = 'goal'; c.on = false; }
  else if (c.t - c.topT > (c.t < 4 ? 2.5 : 1.8)) { c.why = 'stuck'; c.on = false; }
  else if (c.t > laps * L / 14) { c.why = 'time'; c.on = false; }
  if (!c.on) score(c, L, laps);
}
// 점수: 완주 전 = 간 거리와 빠르기 - 벌점, 완주 = 100 넘게 + (기록 + 벌점)이 짧을수록
function score(c, L, laps) {
  const T = laps * L / 20;
  c.fit = c.end ? 200 + (T - c.end - c.pain) * 5 / laps : c.dist / (L * laps) * 100 + c.dist / Math.max(4, c.t) * 0.5 - Math.min(12, c.pain);
}

// ---------------------------------------------------------------- 진행 담당: 작업자 스레드와 (안 되면) 화면 스레드에서 똑같이 씀
export class LabHost {
  constructor(post) { this.post = post; this.lab = null; this.on = false; this.speed = 4; this.last = 0; this.debt = 0; this.snapT = 0; }
  msg(m, MAPS) {
    if (m.t === 'init') {
      this.lab = new Lab(MAPS.find(x => x.id === m.id), m.save ? { gen: m.save.gen, best: m.save.best && { ...m.save.best, w: upBrain(m.save.best.w) }, hist: m.save.hist, marks: (m.save.marks || []).map(k => ({ ...k, w: Float32Array.from(upBrain(k.w)) })) } : {});
      { const b = this.lab.exam(null); this.base = b.time; this.baseHits = b.hits; } this.on = false; this.debt = 0;
      this.post({ t: 'ready', id: m.id, base: this.base, baseHits: this.baseHits, hist: this.lab.hist, save: this.lab.best ? this.lab.save() : null }); this.snap();
    } else if (m.t === 'run') { this.on = m.on; this.debt = 0; this.last = 0; if (!m.on && this.lab) this.snap(); }
    else if (m.t === 'speed') { this.speed = m.v; this.debt = 0; }
  }
  // now: ms, budget: 한 번에 쓸 시간(ms)
  pump(now, budget, clock) {
    const L = this.lab; if (!L || !this.on) return;
    const dt = this.last ? Math.min(100, now - this.last) : 16; this.last = now;
    this.debt = this.speed >= 99 ? 1e9 : Math.min(this.debt + dt * 0.06 * this.speed, 40 * this.speed);
    const end = clock() + budget;
    while (this.debt >= 1) { this.debt--; const r = L.tick(); if (r) this.post({ t: 'gen', res: r, save: r.imp || r.gen === 1 || r.gen % 10 === 0 ? L.save() : null }); if (clock() > end) { if (this.speed < 99) this.debt = Math.min(this.debt, 6 * this.speed); break; } }
    if (now - this.snapT > 30) { this.snapT = now; this.snap(); }
  }
  snap() {
    const L = this.lab, n = L.cars.length, a = new Float32Array(n * 6); let lead = -1, ld = -1; const f = {};
    L.cars.forEach((c, i) => {
      const r = c.r; L.track.at(r, f); const h = r.heading, d = r.d;
      a.set([f.px + f.rx * d, f.pz + f.rz * d, Math.atan2(f.tz * Math.cos(h) + f.rz * Math.sin(h), f.tx * Math.cos(h) + f.rx * Math.sin(h)), c.on ? r.phys.drift.active ? 2 : r.phys.boost.nitroActive || r.phys.boost.miniActive || r.phys.boost.exceedActive ? 3 : 1 : c.end ? 4 : 0, f.py, c.dist], i * 6);
      const v = c.on ? c.dist : -0.5; if (v > ld) { ld = v; lead = i; }
    });
    const c = L.cars[lead], io = c.r.io;
    this.post({ t: 'snap', gen: L.gen, alive: L.alive, time: c.race.time, sec: L.t, laps: L.laps, cars: a, lead, w: c.w, hits: c.hits, io: io && { x: io.x, h: io.h, o: io.o }, v: c.r.speed, s: c.r.s, dist: c.dist / L.L });
  }
}
