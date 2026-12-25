// 배우는 AI: 작은 신경망(눈 → 생각 → 손) + 진화 학습. 화면 없이도 돌아감 (작업자 스레드 · 레이스 양쪽에서 씀)
//   사람이 "이렇게 달려라" 라고 정해 준 규칙은 없음. 보이는 것과 누를 수 있는 키만 주고, 멀리·빨리 간 운전사의 신경망을 물려줌.
import { Race } from './race.js';
import { buildLayout, moverAt } from './layout.js';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
// ---------------------------------------------------------------- 신경망
export const EYES = [7, 16, 28, 44, 66];            // 앞길을 보는 거리 (m)
export const IN_NAMES = ['앞길 7m', '앞길 16m', '앞길 28m', '앞길 44m', '앞길 66m', '왼쪽 벽', '오른쪽 벽', '속도', '차 방향', '미끄러짐', '드리프트 중', '난간 없음', '장애물 방향', '장애물 거리', '순간 부스터 기회', '부스터 있음'];
export const OUT_NAMES = ['핸들', '가속 · 브레이크', '드리프트', '부스터'];
export const NI = IN_NAMES.length, NH = 12, NO = OUT_NAMES.length, NW = (NI + 1) * NH + (NH + 1) * NO;

export function newBrain(rnd = Math.random) { const w = new Float32Array(NW); for (let i = 0; i < NW; i++) w[i] = gauss(rnd) * 0.7; return w; }
export function gauss(rnd) { return Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(6.283185 * rnd()); }
export const packBrain = w => [...w].map(v => Math.round(v * 1000) / 1000);
export const okBrain = w => !!w && w.length === NW && [...w].every(v => Number.isFinite(v));

// 앞을 보고(감각) → 신경망 → 키. r.io 에 마지막 값이 남아 화면에서 신경망을 그릴 수 있음
const F = {};
export function sense(race, r, x) {
  const p = r.phys, tr = race.track, d = p.position.x, v = p.forwardSpeed, h = p.heading;
  // 도로가 휘는 만큼 따라가며 앞길 가운데가 어느 쪽에 보이는지 (도로 좌표에서 펼쳐 봄)
  let a = 0, y = 0, open = 0, i = 0; const ST = 3.5;
  for (let q = ST; i < EYES.length; q += ST) {
    const f = tr.at(ahead(race, r, q), F);
    a += f.k * ST; y += Math.sin(clamp(a, -1.5, 1.5)) * ST; if (q < 30 && f.f & 1) open = 1;
    if (q >= EYES[i]) { x[i] = clamp((Math.atan2(y - d, q) - h) * 2, -2, 2); i++; }
  }
  const wR = tr.lim(r, 1), wL = tr.lim(r, -1);
  x[5] = clamp((d + wL) / 6, 0, 2) - 1; x[6] = clamp((wR - d) / 6, 0, 2) - 1;
  x[7] = v / 28 - 1; x[8] = clamp(h * 2, -2, 2); x[9] = clamp(p.slip * 2.5, -2, 2);
  x[10] = p.drift.active ? p.drift.direction : 0; x[11] = open;
  // 가장 가까운 장애물·다른 카트 (닿을 때쯤의 자리)
  let bd = 45, bo = 0;
  const see = (e, c, rad) => { if (e > 1 && e < bd && Math.abs(c - d) < rad + 5) { bd = e; bo = c; } };
  for (const m of tr.movers) {
    if (m.type === 'wind' || m.type === 'belt' && m.v > 0) continue;
    const e = race.rel(m, r); if (e < 1 || e > 45) continue;
    if (m.type === 'belt' || m.type === 'goo') { see(e, m.d, m.hw); continue; }
    moverAt(m, race.time + e / Math.max(12, v)); if (m.type === 'gate') { see(e, m.l > 0.2 ? -3 : m.rr > 0.2 ? 3 : 99, 6); continue; }
    see(e, m.d + (m.cd || 0), m.r);
  }
  for (const o of race.hazards) if (o.t <= 0) see(race.rel(o, r), o.d, o.r);
  for (const o of race.racers) if (o !== r && !o.fly) { const e = race.rel(o, r); if (e < 16 && o.speed < v + 1) see(e, o.d, 1.9); }
  x[13] = 1 - bd / 45; x[12] = x[13] > 0 ? clamp((bo - d) / 3, -2, 2) : 0;
  x[14] = p.boost.instReady ? 1 : 0; x[15] = r.nitro > 0 || r.exReady ? 1 : 0;
  return x;
}
const spot = { s: 0, bs: 0, br: null };
function ahead(race, r, q) {      // 갈림길 안이면 그 길을, 아니면 큰길을 따라 q 만큼 앞
  const b = r.br;
  if (!b) { spot.br = null; spot.s = r.s + q; } else if (r.bs + q < b.g1) { spot.br = b; spot.bs = r.bs + q; } else { spot.br = null; spot.s = b.m1 + r.bs + q - b.g1; }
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
  const io = r.io || (r.io = { x: new Float32Array(NI), h: new Float32Array(NH), o: new Float32Array(NO) }), I = r.input;
  sense(race, r, io.x); forward(r.brain, io.x, io.h, io.o);
  const [st, go, dr, bo] = io.o;
  // 핸들은 왼쪽·오른쪽 키뿐이라, 조금만 꺾고 싶을 때는 키를 톡톡 끊어 누름
  ai.pw = (ai.pw || 0) + Math.min(1, Math.abs(st) * 1.25); const on = ai.pw >= 1; if (on) ai.pw -= 1;
  I.left = on && st < 0; I.right = on && st > 0;
  I.throttle = go > -0.35; I.brake = go < -0.7; I.drift = dr > 0.3;
  if (bo > 0.3 && race.state === 'race') { if (r.exReady) race.useExceed(r); else race.useItem(r); }
  if (r.finished) { I.throttle = r.speed < 20; I.drift = false; }
  // 벽에 끼어 못 움직이면 사람의 '제자리 복귀' 키와 같은 것을 누름 (학습 중에는 그 자리에서 탈락)
  if (!race.lab && race.state === 'race' && !r.finished) { ai.stuck = r.speed < 5 ? (ai.stuck || 0) + 1 / 30 : 0; if (ai.stuck > 2 || r.wrongWay > 1.5) { ai.stuck = 0; r.wrongWay = 0; race.rescue(r); } }
}

// ---------------------------------------------------------------- 진화 학습
export const POP = 30;
const KART = { kart: 'k01', char: 'c01', skill: 1 };       // 모두 같은 성능(fair)으로 배움
export function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export class Lab {
  constructor(map, o = {}) {
    this.map = map; this.track = { ...buildLayout(map), map }; this.L = this.track.L;
    this.rnd = mulberry(o.seed ?? (Math.random() * 1e9 | 0));
    this.gen = o.gen | 0; this.hist = o.hist ? o.hist.slice() : []; this.laps = 1;
    this.best = o.best ? { ...o.best, w: Float32Array.from(o.best.w) } : null;      // 지금까지 가장 잘 달린 운전사 {w, time, dist, gen}
    this.marks = (o.marks || []).slice();        // 세대별 1등 (비교 레이스용)
    this.sigma = 0.35; this.stale = 0;
    this.pop = [];
    for (let i = 0; i < POP; i++) this.pop.push(this.best ? (i ? this.mutate(this.best.w, i < POP / 2 ? 0.08 : 0.25) : this.best.w) : newBrain(this.rnd));
    this.begin();
  }
  mutate(w, s) { const o = Float32Array.from(w), rate = 0.3 + this.rnd() * 0.5; for (let i = 0; i < NW; i++) if (this.rnd() < rate) o[i] += gauss(this.rnd) * s; if (this.rnd() < 0.1) o[this.rnd() * NW | 0] = gauss(this.rnd); return o; }
  cross(a, b) {       // 신경세포 단위로 섞기 (한 세포의 연결은 통째로 물려받음)
    const o = Float32Array.from(a), n1 = NI + 1, n2 = NH + 1, B = NH * n1;
    for (let j = 0; j < NH; j++) if (this.rnd() < 0.5) for (let i = 0; i < n1; i++) o[j * n1 + i] = b[j * n1 + i];
    for (let j = 0; j < NO; j++) if (this.rnd() < 0.5) for (let i = 0; i < n2; i++) o[B + j * n2 + i] = b[B + j * n2 + i];
    return o;
  }
  // 한 세대 시작: 같은 출발 조건에서 저마다 혼자 달림 (서로 부딪히지 않게)
  begin() {
    const d = (this.rnd() - 0.5) * 5, t0 = this.rnd() * 12;
    this.cars = this.pop.map((w, i) => makeCar(this.track, w, this.laps, d, t0, i));
    this.t = 0; this.alive = POP; this.lead = 0;
    this.gen++;
  }
  // 1/60초 진행. 세대가 끝나면 결과를 돌려줌
  tick() {
    this.t += 1 / 60; let n = 0;
    for (const c of this.cars) if (c.on) { runCar(c, this.L, this.laps); if (c.on) n++; }
    this.alive = n;
    return n ? null : this.next();
  }
  next() {
    const C = this.cars.slice().sort((a, b) => b.fit - a.fit), top = C[0];
    const done = C.filter(c => c.lapT > 0), avg = C.reduce((a, c) => a + Math.min(c.dist, this.L), 0) / POP;
    const lap = done.length ? Math.min(...done.map(c => c.lapT)) : 0;
    const res = { gen: this.gen, best: Math.min(1, Math.max(...C.map(c => c.dist)) / this.L), avg: avg / this.L, done: done.length, lap };
    this.hist.push(res); if (this.hist.length > 400) this.hist.splice(0, this.hist.length - 400);
    // 기록은 여러 출발 조건에서 다시 달려 본 평균으로 비교 (운 좋은 한 번을 걸러냄)
    let imp = false;
    for (const c of C.slice(0, 2)) { const e = this.exam(c.w); if (!this.best || e.score > this.best.score) { this.best = { w: c.w, gen: this.gen, ...e }; imp = true; } }
    if (imp) this.stale = 0; else this.stale++;
    res.imp = imp; res.time = this.best.time;
    if (this.gen === 1) { const m = C[POP >> 1]; this.marks = [{ gen: 1, mid: 1, w: m.w, time: 0, dist: m.dist / this.L }]; }   // 비교용: 갓 태어난 보통 운전사
    if (imp) this.mark();
    // 완주하는 운전사가 늘면 두 바퀴로 (이미 빠른 상태로 출발선을 지나는 연습)
    if (this.laps === 1 && done.length >= POP * 0.2) this.laps = 2;
    // 한동안 나아지지 않으면 돌연변이를 키워 새 방법을 찾게 함
    this.sigma = clamp(this.best.time ? 0.08 + Math.min(0.2, this.stale * 0.01) : 0.35, 0.05, 0.4);
    const elite = [this.best.w, ...C.slice(0, 3).map(c => c.w)], P = elite.slice(), pick = () => { let b = this.rnd() * POP | 0; for (let k = 0; k < 2; k++) b = Math.min(b, this.rnd() * POP | 0); return C[b].w; };
    while (P.length < POP - 1) { const a = this.rnd() < 0.4 ? this.best.w : pick(); P.push(this.mutate(this.rnd() < 0.2 ? this.cross(a, pick()) : a, this.sigma * (0.4 + this.rnd()))); }
    P.push(this.best.time ? this.mutate(this.best.w, 0.5) : newBrain(this.rnd));
    this.pop = P; this.begin();
    return res;
  }
  mark() { const l = this.marks[this.marks.length - 1], m = { gen: this.best.gen, w: this.best.w, time: this.best.time, dist: this.best.dist }; if (l && !l.mid && l.gen === m.gen) this.marks.pop(); this.marks.push(m); if (this.marks.length > 9) this.marks.splice(1 + (this.rnd() * 6 | 0), 1); }
  // 시험: 늘 같은 세 가지 출발 조건으로 두 바퀴 → 완주했으면 한 바퀴 평균 시간
  //   w 가 없으면 사람이 규칙을 짜 넣은 기본 AI 를 같은 조건에서 시험 (비교 기준)
  exam(w) {
    let score = 0, time = 0, dist = 0, ok = 0;
    const E = [[-2.4, 0], [2.4, 4.3], [0.5, 8.1]], N = w ? 3 : 9;      // 기본 AI 는 주사위를 굴리는 부분이 있어 여러 번
    for (let i = 0; i < N; i++) { const [d, t0] = E[i % 3]; const c = makeCar(this.track, w, 2, d, t0, 0); while (c.on) runCar(c, this.L, 2); score += c.fit; dist += Math.min(c.dist, this.L * 2); if (c.end) { ok++; time += c.end / 2; } }
    return { score: score / N, time: w ? ok === N ? time / N : 0 : ok ? time / ok : 0, dist: dist / N / this.L, ok };
  }
  save() { const p = b => ({ ...b, w: packBrain(b.w) }); return { v: 1, gen: this.gen - 1, best: this.best && p(this.best), hist: this.hist.slice(-200), marks: this.marks.map(p) }; }
}

function makeCar(track, w, laps, d, t0, i) {
  const race = new Race(track, { mode: 'speed', laps, fair: true, difficulty: 2 }); race.lab = true;
  const r = race.add({ ...KART, id: 'L' + i, brain: w }); if (!w) r.aiStart = 9;
  race.grid(); r.phys.position.x = d; race.state = 'race'; race.time = t0; r.lapStart = t0; r.startDone = true;
  return { race, r, w, i, t0, on: true, t: 0, top: 0, topT: 0, dist: 0, fit: 0, lapT: 0, end: 0, hits: 0, why: '' };
}
function runCar(c, L, laps) {
  const { race, r } = c; race.step(1 / 120); race.step(1 / 120); race.time += 1 / 60; c.t += 1 / 60;
  for (const e of r.events) if (e[0] === 'wall') c.hits += e[1]; else if (e[0] === 'fall') c.hits += 1;
  r.events.length = 0; race.events.length = 0;
  const g = r.progress + 11;                 // 출발한 자리부터 간 거리
  if (g > c.top + 1.5) { c.top = g; c.topT = c.t; }
  c.dist = Math.max(0, c.top); if (r.lap >= 1 && !c.lapT) c.lapT = r.lapTimes[0];
  if (r.lap >= laps) { c.end = c.t; c.why = 'goal'; c.on = false; }
  else if (c.t - c.topT > (c.t < 4 ? 2.5 : 1.8)) { c.why = 'stuck'; c.on = false; }
  else if (c.t > laps * L / 14) { c.why = 'time'; c.on = false; }
  // 점수: 간 거리가 먼저, 완주하면 빠를수록, 벽에 부딪힌 만큼 조금 깎음
  if (!c.on) c.fit = c.dist / L * 100 + c.dist / Math.max(4, c.t) * 0.6 + (c.end ? 60 + (laps * L / 20 - c.end) * 4 / laps : 0) - Math.min(8, c.hits * 0.4);
}

// ---------------------------------------------------------------- 진행 담당: 작업자 스레드와 (안 되면) 화면 스레드에서 똑같이 씀
export class LabHost {
  constructor(post) { this.post = post; this.lab = null; this.on = false; this.speed = 4; this.last = 0; this.debt = 0; this.snapT = 0; }
  msg(m, MAPS) {
    if (m.t === 'init') {
      this.lab = new Lab(MAPS.find(x => x.id === m.id), m.save ? { gen: m.save.gen, best: m.save.best, hist: m.save.hist, marks: m.save.marks } : {});
      this.base = this.lab.exam(null).time; this.on = false; this.debt = 0;
      this.post({ t: 'ready', id: m.id, base: this.base, hist: this.lab.hist, save: m.save || null }); this.snap();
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
    this.post({ t: 'snap', gen: L.gen, alive: L.alive, time: c.race.time, sec: L.t, laps: L.laps, cars: a, lead, w: c.w, io: io && { x: io.x, h: io.h, o: io.o }, v: c.r.speed, s: c.r.s, dist: c.dist / L.L });
  }
}
