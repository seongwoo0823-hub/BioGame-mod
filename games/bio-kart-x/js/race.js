// 레이스 진행: 물리(도로 곡선 좌표) · 랩 · 순위 · AI · 아이템 · 충돌 · 부스터 게이지 · 드래프트
// 좌표: 물리 엔진의 x = 도로 중심에서 옆 거리 d (오른쪽 +), z = 도로를 따라간 거리 s.
// 도로가 휘면(곡률 k) 매 스텝 카트의 방향·속도를 -k·Δs 만큼 돌려서 실제 3D 커브를 그대로 느끼게 함.
import { BioKartPhysics } from './physics.js';
import { combinedStats, physicsConfig, gaugeRate, rollItem, KARTS, STAT_KEYS, STAT_MAX } from './data.js';
import { gearAbility } from './shopdata.js';
import { moverAt } from './layout.js';
import { surf } from './path.js';
import { drive } from './brain.js';

export const FIXED = 1 / 120;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// 각도를 -π~π로 (한 바퀴 돈 뒤 방향 계산이 반대로 되던 문제 방지)
const wrapA = a => { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; };
const HALF_W = 0.95;            // 카트 반폭
const BOX_W = 1.02, BOX_L = 1.32;     // 카트끼리 부딪힐 때의 반폭 · 반길이 (보이는 차체 2.0 x 2.6m)
// 비탈 중력: 앞뒤로는 GS, 옆으로는 GL (실제 중력 27 중 타이어가 버티는 만큼을 뺀 값)
const GS = 9, GL = 18, SF = {}, SF2 = {};

const w8 = r => (r._f ? r._f.w : 8) + 1.5;
let uid = 1;
export class Racer {
  constructor(race, o) {
    this.race = race;
    this.id = o.id || 'r' + (uid++);
    this.name = o.name || 'AI';
    this.kart = o.kart; this.char = o.char; this.paint = o.paint | 0;
    this.isPlayer = !!o.player; this.isRemote = !!o.remote; this.isAI = !o.player && !o.remote;
    this.team = o.team || 0;
    this.parts = o.parts || {}; this.gear = o.gear || {};
    this.stats = combinedStats(o.kart, o.char, this.parts, race.fair);
    if (o.boost) for (const k of STAT_KEYS) this.stats[k] = Math.min(STAT_MAX, this.stats[k] + o.boost);   // AI: 플레이어 차가 좋아진 만큼 따라 올림
    this.ab = gearAbility(race.mode === 'item' && !race.fair ? this.gear : null);                          // 펫·풍선·고글 능력은 아이템전에서만
    const kd = KARTS.find(k => k.id === o.kart);
    this.stats.bike = kd && kd.bike;
    this.cfg = physicsConfig(this.stats);
    this.phys = new BioKartPhysics(this.cfg); this.phys.extGround = true;   // 땅 높이는 도로 모양을 아는 레이스가 따짐
    this.baseMax = this.cfg.maxForwardSpeed;
    this.weight = this.stats.w;
    this.skill = o.skill ?? 1;
    this.brain = o.brain || null;           // 배운 AI 의 신경망 (있으면 정해진 규칙 대신 이것이 운전)
    this.lap = -1; this.s = 0; this.prevS = 0; this.progress = 0; this.place = 1;
    this.finished = false; this.finishTime = 0; this.dnf = false;
    this.items = []; this.maxItems = 2;
    this.gauge = 0; this.nitro = 0;
    this.ex = 0; this.exReady = false;   // 익시드 게이지 (0~100) · 다 차면 켤 수 있음
    this.fx = { spin: 0, spinDir: 1, bubble: 0, shrink: 0, shield: 0, fog: 0, magnet: 0, fall: 0, invuln: 0, flip: 0, draft: 0, draftT: 0, boostVis: 0, hitT: 0 };
    this.respawnS = 0; this.lapTimes = []; this.lapStart = 0; this.bestLap = 0;
    this.input = { throttle: false, brake: false, left: false, right: false, drift: false };
    this.events = [];
    this.ai = { offset: (Math.random() - 0.5) * 0.5, driftT: 0, think: 0, useT: 1 + Math.random() * 2, target: 0 };
    this.visual = null;   // rider.js 결과
    this.wrongWay = 0;
    this.remote = null;   // 온라인: 받은 상태
    this.lastWall = 0;
    this.br = null; this.bs = 0; this.fly = null; this.carry = 0; this.slide = 0;   // 갈림길(지름길) 안에 있으면 그 길과 거리 · 대포로 날아가는 중
    this.turn = a => this.phys.turnFrame(a);
  }
  get d() { return this.phys.position.x; }
  set d(v) { this.phys.position.x = v; }
  get y() { return this.phys.position.y; }
  get speed() { return this.phys.forwardSpeed; }
  get ground() { return this.phys.forwardSpeed + this.carry; }      // 땅 기준 빠르기 (기차 지붕 위에서는 기차 속도를 더함)
  get heading() { return this.phys.heading; }
  get airborne() { return this.phys.airborne; }
  place0(s, d) {
    this.phys.reset({ x: d, y: 0, z: 0 }, 0);
    this.s = this.prevS = s; this.br = null; this.early = false; this.bs = 0; this.fly = null; this.carry = this.slide = 0;
    this.progress = (this.lap) * this.race.L + s;
  }
}

export class Race {
  constructor(track, opts) {
    this.track = track; this.L = track.L;
    this.mode = opts.mode || 'item';     // 'item' | 'speed' | 'time'
    this.laps = opts.laps || track.map.laps;
    this.racers = [];
    this.time = -3.5;                     // 출발 전 카운트다운 (음수)
    this.state = 'count';                 // count → race → finish
    this.finishCountdown = -1;
    this.projectiles = []; this.drops = [];
    this.items = track.items.map(b => ({ ...b, alive: true, t: 0 }));
    this.hazards = track.hazards.map(h => ({ ...h, t: 0 }));
    this.events = [];
    this.online = !!opts.online; this.fair = !!opts.fair;   // fair: 카트·파츠·장비 성능을 모두 같게 (온라인 방 설정)
    this.difficulty = opts.difficulty ?? 1;   // 0 쉬움 1 보통 2 어려움
    this.acc = 0;
    this.player = null;
  }
  add(o) {
    const r = new Racer(this, o); this.racers.push(r); if (r.isPlayer) this.player = r;
    if (!r.isRemote) for (const it of r.ab.start) if (r.items.length < r.maxItems) r.items.push(it);
    r.feedT = r.ab.feed; r.guardT = r.ab.guard * 0.5;
    return r;
  }
  grid() {
    // 출발선 뒤로 2열 정렬
    this.racers.forEach((r, i) => {
      const row = Math.floor(i / 2), col = i % 2;
      const s = this.L - 11 - row * 6.5;
      const w = this.track.frame(s).w;
      r.lap = -1; r.place0(s, (col ? 1 : -1) * Math.min(3.2, w * 0.4) + (row % 2 ? 0.6 : -0.6) * 0);
      r.respawnS = s;
    });
    this.rank();
  }
  startBoost(r, perfect) {
    r.startDone = true;
    r.phys.activateNitro(perfect ? 1.7 : 0.9);
    if (perfect) r.phys.velocity.z += 6;
    this.addExceed(r, perfect ? 10 : 4);
    this.ev('startboost', r, perfect ? 'perfect' : 'good');
  }
  rel(o, a) { return this.track.rel(o, a); }
  wrapDelta(a, b) { let d = a - b; const L = this.L; if (d > L / 2) d -= L; if (d < -L / 2) d += L; return d; }

  // ---------- 매 프레임
  update(dt) {
    dt = Math.min(dt, 0.05);
    const prevTime = this.time;
    this.time += dt;
    // ---- 스타트 부스터: 가속키를 GO 순간에 맞춰 "새로" 누르기
    //   완벽 [-0.12, +0.06]초 · 좋음 [-0.3, +0.15]초 · 너무 일찍 누르고 계속 누르고 있으면 실패
    for (const r of this.racers) {
      if (r.isRemote || r.startDone) continue;
      const thr = !!r.input.throttle;
      if (r.isPlayer && thr && !r._thrPrev) r.startPress = this.time;
      r._thrPrev = thr;
      if (r.isAI && (r.brain || this.noBand)) r.aiStart = 9;   // 연구소 레이스: 배운 AI 는 스타트 부스터를 배우지 않았으니 기본 AI 도 안 씀
      if (r.isAI && r.aiStart == null) {
        const sk = 0.35 + 0.25 * this.difficulty + 0.2 * (r.skill || 1);
        r.aiStart = Math.random() < sk ? -0.1 + Math.random() * 0.14 : -0.32 + Math.random() * 0.45;
      }
      if (r.isAI && r.startPress == null && this.time >= r.aiStart) r.startPress = this.time;
    }
    if (this.state === 'count' && this.time >= 0) {
      this.state = 'race'; this.ev('go');
      for (const r of this.racers) {
        r.lapStart = 0;
        if (r.isRemote) continue;
        const t = r.startPress;
        if (t != null && t >= -0.3 && t <= 0) this.startBoost(r, t >= -0.12);
        else if (t != null && t < -0.3 && r.input.throttle && r.isPlayer) { r.startDone = true; this.ev('startfail', r); }
      }
    }
    if (this.state === 'race' && this.time < 0.2) for (const r of this.racers) {
      if (r.startDone || r.isRemote) continue;
      const t = r.startPress;
      if (t != null && t > 0 && t <= 0.15) this.startBoost(r, t <= 0.06);
      else if (this.time >= 0.15) r.startDone = true;
    }
    if (this.state === 'count') {
      if (Math.floor(prevTime) !== Math.floor(this.time) && this.time < 0) this.ev('count', null, Math.ceil(-this.time));
      for (const r of this.racers) r.visualDt = dt;
      return;
    }
    this.acc += dt;
    let steps = 0;
    while (this.acc >= FIXED && steps < 8) { this.step(FIXED); this.acc -= FIXED; steps++; }
    if (steps === 8) this.acc = 0;
    this.rank();
    // 결승 카운트다운
    if (this.finishCountdown > 0) {
      this.finishCountdown -= dt;
      if (this.finishCountdown <= 0) {
        for (const r of this.racers) if (!r.finished && !r.isRemote) { r.finished = true; r.dnf = true; r.finishTime = 0; if (r.isPlayer) this.ev('retire', r); }
        this.state = 'finish'; this.ev('end');
      }
    }
    if (this.state === 'race' && this.racers.every(r => r.finished || (r.isRemote && r.remote && r.remote.fin))) { this.state = 'finish'; this.ev('end'); }
  }

  step(dt) {
    const tr = this.track;
    for (const r of this.racers) {
      if (r.isRemote) { this.stepRemote(r, dt); continue; }
      if (r.isAI && !r.finished) this.think(r, dt);
      if (r.finished && !r.isAI) this.finishedDrive(r);
      if (r.finished && r.isAI) this.think(r, dt);
      this.stepRacer(r, dt, tr);
    }
    this.collide();
    this.stepProjectiles(dt);
  }

  // 결승선 통과 뒤 자동 운전: 길 가운데로, 커브를 따라 천천히
  finishedDrive(r) {
    const la = 14, tr = this.track; let k = 0; for (let x = 2; x <= la; x += 3) k += tr.frame(r.s + x).k; k /= 5;
    const desired = Math.atan2(-r.d, la) + k * la * 0.5, p = r.phys;
    const err = wrapA(desired - (p.drift.active ? p.moveHeading : p.heading));
    r.input = { throttle: r.speed < 22, brake: false, left: err < -0.04, right: err > 0.04, drift: false };
  }

  stepRacer(r, dt, tr) {
    const p = r.phys, fx = r.fx;
    for (const k of ['spin', 'bubble', 'shrink', 'shield', 'fog', 'magnet', 'invuln', 'flip', 'boostVis', 'hitT']) if (fx[k] > 0) fx[k] = Math.max(0, fx[k] - dt);
    this.gearTick(r, dt);
    // 추락 중
    if (fx.fall > 0) {
      fx.fall -= dt;
      p.position.y -= (10 + (1.2 - fx.fall) * 25) * dt;
      if (fx.fall <= 0) this.respawn(r);
      return;
    }
    if (r.fly) { this.stepFly(r, dt, tr); return; }
    { const b = r.ai.road, s1 = r.s; if (r.isAI && b && !r.br && !b.fly) { const e = this.wrapDelta(r.s, b.sa); if (e > 3 && this.wrapDelta(b.m0, r.s) > 1 && tr.enter(r, b, r.turn)) { this.countLap(r, s1); r.events.push(['fork', b]); } } }
    const f = tr.at(r, r._f || (r._f = {})), s00 = r.s, b00 = r.br, bs00 = r.bs;
    // 입력 가공 (상태이상)
    const inp = { ...r.input };
    if (fx.spin > 0 || fx.bubble > 0 || fx.flip > 0) { inp.throttle = false; inp.left = inp.right = false; inp.drift = false; }
    if (r.finished && !r.isAI) inp.drift = false;
    // 최고 속도 (축소 · 버블 · 드래프트 · AI 보정)
    let maxV = r.baseMax * (fx.shrink > 0 ? 0.72 : 1) * (fx.bubble > 0 ? 0.35 : 1);
    if (r.isAI) maxV *= r.aiSpeedMul || 1;
    if (fx.draft > 0) maxV += 4;
    if (fx.magnet > 0) maxV += 6;
    if (r.goo > 0) maxV *= p.boost.nitroActive || p.boost.exceedActive ? 0.92 : 0.62;
    if (r.belt) maxV += r.belt * 0.7;
    // 비탈: 오르막에서는 최고 속도가 낮아지고 내리막에서는 높아짐
    if (!(f.f & 8) && f.uy > 0.5) maxV *= clamp(1 - 0.3 * f.ty, 0.9, 1.12);
    p.config.maxForwardSpeed = maxV;
    const prevZ = p.position.z = 0, x0 = p.position.x, air0 = p.airborne, h0 = air0 ? tr.high(r) : 0;
    const sf = surf(f, x0, SF), a0 = p.airborne ? 0 : sf.a;
    p.step(inp, dt);
    if (a0) p.position.x = x0 + (p.position.x - x0) * Math.cos(a0);      // 벽을 타는 중: 옆으로 간 거리는 벽면을 따라 잼
    // ---- 곡선 좌표 보정
    const dz = p.position.z - prevZ;
    const k = f.k, denom = clamp(1 - k * p.position.x, 0.35, 1.8);
    const dsC = dz / denom;
    const rot = -k * dsC;
    p.heading = wrapA(p.heading);
    if (rot) {
      p.heading += rot;
      const c = Math.cos(rot), s = Math.sin(rot), vx = p.velocity.x, vz = p.velocity.z;
      p.velocity.x = vx * c + vz * s; p.velocity.z = -vx * s + vz * c;
    }
    r.prevS = r.s;
    tr.travel(r, dsC + r.carry * dt, r.turn);
    if (r.br !== b00 && r.br && !r.early) r.events.push(['fork', r.br]);
    p.position.z = 0;
    // 경사 (오르막 감속 · 내리막 가속), 루프는 약하게
    if (!p.airborne) {
      const g = (f.f & 8) ? 6 : 9;
      const fwd = p.forward, ax = -g * f.ty;
      p.velocity.x += fwd.x * ax * dt; p.velocity.z += fwd.z * ax * dt;
      // 기울어진 길 · 하프파이프: 중력이 낮은 쪽으로 끌어당김. 커브에서는 원심력과 맞서므로 기운 커브를 더 쉽게 돎
      const side = GL * ((f.ry ? f.ry * clamp((f.uy - 0.5) * 5, 0, 1) : 0) + Math.sin(a0));
      if (side && !(f.f & 8)) {
        p.pull(-side, dt);
        // 벽에서 느려지면 타이어가 못 버티고 바닥으로 미끄러짐
        if (a0) { const v = p.speed, hold = clamp((v - 7) / 9, 0, 1); r.slide = (r.slide - side * (1 - hold) * dt) * Math.exp(-(1 + hold * 9) * dt); p.position.x += r.slide * Math.cos(a0) * dt; }
      }
      if (!a0) r.slide = 0;
      // 빠르게 언덕 꼭대기를 넘으면 붕 뜸 (도로가 아래로 휘는 정도가 중력보다 셀 때)
      if (f.kv > 0.008 && !(f.f & 15) && f.uy > 0.8 && !f.pipe && p.forwardSpeed ** 2 * f.kv > 1.6 * p.config.gravity) p.launch(p.forwardSpeed * f.ty);
    }
    if (air0 && p.airborne) this.glide(r, p, h0);
    // 스핀 · 버블: 감속
    if (fx.spin > 0 || fx.flip > 0) { p.velocity.x *= Math.exp(-2.6 * dt); p.velocity.z *= Math.exp(-2.6 * dt); }
    if (fx.bubble > 0) { p.velocity.x *= Math.exp(-1.2 * dt); }
    // 자석: 앞 카트 쪽으로
    if (fx.magnet > 0 && r.magTarget && !r.magTarget.finished && (r.magTarget.br || null) === r.br) {
      const dd = r.magTarget.d - p.position.x; p.velocity.x += clamp(dd, -3, 3) * 2.5 * dt;
      if (p.boost.miniTime < 0.1) p.boost.miniTime = 0.2;
    }
    this.countLap(r, r.prevS);
    r.progress = r.lap * this.L + r.s;
    // 역주행 감지
    r.wrongWay = (Math.cos(p.heading) < -0.3 && p.forwardSpeed > 3) ? r.wrongWay + dt : Math.max(0, r.wrongWay - dt * 2);
    // ---- 기차 지붕: 지붕에 있는 동안에는 기차와 함께 움직임 (올라타고 내릴 때 땅 기준 속도는 그대로)
    const on = r.br && r.br.deck && !p.airborne && tr.gapAt(r) && tr.deckRoom(r.br, r.bs, this.time) >= 0;
    if (on && !r.carry) { r.carry = r.br.deck.rail.v; p.velocity.z -= r.carry; r.events.push(['ride']); } else if (!on && r.carry) { p.velocity.z += r.carry; r.carry = 0; }
    // ---- 벽 / 낭떠러지
    const w = tr.lim(r, Math.sign(p.position.x) || 1), open = (f.f & 1) !== 0, gap = tr.gapAt(r) && !on;
    const ad = Math.abs(p.position.x);
    const fp = f.pipe ? tr.at(r, SF2).pipe : 0;
    if (fp && !open) {
      // 하프파이프 입술: 빠르게 벽을 타고 오르면 위로 솟았다가 벽 안쪽으로 다시 내려앉음
      const lip = w - HALF_W * 0.6;
      if (ad > lip) {
        const sgn = Math.sign(p.position.x), out = p.velocity.x * sgn; p.position.x = sgn * lip;
        if (!p.airborne && out > 5) { const a = Math.abs(surf(f, lip, SF).a); p.launch(out * Math.sin(a) + p.forwardSpeed * f.ty); p.position.x = sgn * (lip - 0.05); p.velocity.x = -sgn * 1.6; p.heading *= 0.35; p.drift.active = false; r.events.push(['jump']); r.events.push(['lip']); }
        else if (out > 0) { p.velocity.x = 0; if (Math.sin(p.heading) * sgn > 0) p.heading *= 0.9; }
      }
    } else if (!open && (!(f.f & 2) || on)) {
      if (ad > w - HALF_W) {
        const pen = ad - (w - HALF_W), sgn = Math.sign(p.position.x);
        const vn = -p.velocity.x * sgn;      // 벽 쪽으로 들어가는 속도는 음수
        if (vn < -2.5) p.resolveWallCollision(-sgn, 0, pen);    // 세게 박음: 튕김 + 마찰
        else { p.position.x -= sgn * pen; if (vn < 0) p.velocity.x = 0; }   // 스치듯: 미끄러짐
        if (vn < -4 && this.time - r.lastWall > 0.25) { r.lastWall = this.time; r.events.push(['wall', Math.min(1, -vn / 20)]); }
        // 벽을 따라 방향이 정렬됨
        if (Math.sin(p.heading) * sgn > 0) p.heading *= 0.9;
      }
    } else if (open && !p.airborne && ad > w - HALF_W) {
      // 난간 없는 길: 천천히 밀리면 가장자리에서 버팀, 빠르게 튀어 나가면 떨어짐
      const sgn = Math.sign(p.position.x), out = p.velocity.x * sgn;
      if (out < 7 && ad < w + 0.6) { p.position.x = sgn * Math.min(ad, w - HALF_W + 0.25); if (out > 0) p.velocity.x *= 0.3; }
      else if (ad > w + 0.4) { this.fall(r); return; }
    }
    // 점프대
    for (const rp of tr.ramps) {
      if (rp.br ? r.br === rp.br && b00 === rp.br && bs00 < rp.bs && r.bs >= rp.bs && !p.airborne : !r.br && !b00 && this.wrapDelta(r.s, rp.s) >= 0 && this.wrapDelta(r.prevS, rp.s) < 0 && !p.airborne) {
        const v = Math.max(0, p.forwardSpeed);
        if (v > 6) { p.launch(v * rp.up); r.events.push(['jump']); }      // 점프대 기울기 그대로 쏘아져 포물선을 그림
      }
    }
    // 착지 / 구덩이
    const evs = p.lastEvents;
    if (evs.includes('land')) { r.events.push(['land']); if (gap) { this.fall(r); return; } }
    if (!p.airborne && gap) { this.fall(r); return; }
    if (evs.includes('mini-boost')) r.events.push(['miniboost', p.boost.lastInstant]);
    if (evs.includes('drift-start')) r.events.push(['driftstart']);
    // ---- 스피드전 게이지
    if (this.mode === 'speed' && p.drift.active && !r.finished) {
      const lat = Math.abs(p.lateralSpeed);
      r.gauge += (lat * 1.25 + 4) * 1.4 * gaugeRate(r.stats) * dt;   // 게이지 1.4배 빠르게
    }
    if (this.mode === 'speed' && evs.includes('mini-boost')) r.gauge += p.boost.lastInstant === 'perfect' ? 12 : 7;
    if (r.gauge >= 100) { r.gauge -= 100; if (r.nitro < 2) { r.nitro++; r.events.push(['gauge']); } else r.gauge = 99; }
    // ---- 익시드 게이지: 드리프트 · 순간 부스터 · 부스터 쓰기로 참 (켜져 있는 동안은 안 참)
    if (!r.finished && !p.boost.exceedActive) {
      if (p.drift.active && !p.airborne) this.addExceed(r, 4.5 * dt);
      if (evs.includes('mini-boost')) this.addExceed(r, p.boost.lastInstant === 'perfect' ? 7 : 4);
      if (evs.includes('nitro')) this.addExceed(r, 3);
    }
    // ---- 부스터 패드 / 링
    for (const pd of tr.pads) if (Math.abs(this.rel(r, pd)) < 2.2 && Math.abs(p.position.x - pd.d) < 1.9 && !p.airborne) { if (p.boost.nitroTime < 0.5) { p.activateNitro(0.9); r.events.push(['pad']); } }
    for (const sp of tr.springs) if (!p.airborne && fx.flip <= 0 && Math.abs(this.rel(r, sp)) < sp.r && Math.abs(p.position.x - sp.d) < sp.r) { p.launch(13.5 + p.forwardSpeed * f.ty); p.velocity.z = Math.max(p.velocity.z, 24); r.events.push(['spring', sp]); }
    if (!r.br) for (const b of tr.branches) if (b.fly && !p.airborne && !r.finished && this.wrapDelta(r.s, b.sa) >= 0 && this.wrapDelta(s00, b.sa) < 0 && Math.abs(p.position.x - b.d0) < 2.4) { r.br = b; r.bs = 0; r.d -= b.d0; r.fly = { v: 34 }; p.drift.active = false; r.events.push(['cannon', b]); return; }
    this.stepMovers(r, dt);
    if (fx.fall > 0) return;
    for (const rg of tr.rings) if (!r.br && !rg.br && this.wrapDelta(r.s, rg.s) >= 0 && this.wrapDelta(r.prevS, rg.s) < 0) { p.activateNitro(1.4); r.events.push(['pad']); }
    // ---- 아이템 캡슐
    if (this.mode === 'item') for (const b of this.items) {
      if (!b.alive) continue;
      if (Math.abs(this.rel(r, b)) < 1.8 + r.ab.reach && Math.abs(p.position.x - b.d) < 1.8 + r.ab.reach && (b.y ? Math.abs(p.position.y - b.y + 0.9) < 1.9 : p.position.y < 2.5)) {
        b.alive = false; b.t = 3; r.events.push(['box']);
        if (r.items.length < r.maxItems && !r.finished) { const it = rollItem(r.place, this.racers.length, Math.random, r.ab.luck); r.items.push(it); r.events.push(['getitem', it]); }
      }
    }
    // ---- 장애물
    for (const h of this.hazards) {
      if (h.t > 0) continue;
      if (Math.abs(this.rel(r, h)) < h.r && Math.abs(p.position.x - h.d) < h.r && p.position.y < 1.5) {
        if (h.type === 'bumper') {
          const sgn = Math.sign(p.position.x - h.d) || 1;
          p.velocity.x = sgn * 9; p.velocity.z *= 0.55; p.position.x = h.d + sgn * (h.r + 0.05);
          r.events.push(['bump']);
        } else if (h.type === 'mine') { if (this.hit(r, 'flip', null, 'mine')) { h.t = 5; r.events.push(['boom']); } }
      }
    }
    // 드래프트 (앞 카트 바로 뒤에서 1초 → 가속)
    let behind = false;
    if (p.forwardSpeed > 25 && !r.finished) for (const o of this.racers) {
      if (o === r) continue; const dsx = this.rel(o, r);
      if (dsx > 3 && dsx < 16 && Math.abs(o.d - p.position.x) < 1.8) { behind = true; break; }
    }
    if (behind) { fx.draftT += dt * r.ab.draft; if (fx.draftT > 1.0 && fx.draft <= 0) { fx.draft = 1.6; r.events.push(['draft']); } } else fx.draftT = Math.max(0, fx.draftT - dt * 2);
    if (fx.draft > 0) fx.draft -= dt;
    // 부스터 표시용
    fx.boostVis = Math.max(fx.boostVis, p.boost.nitroActive ? 0.25 : p.boost.miniActive ? 0.15 : 0);
  }

  // 공중: 도로가 오르내리거나 벽이 솟은 만큼 '노면에서 잰 높이' 를 고쳐, 세계 좌표로는 늘 같은 중력의 포물선이 되게 함
  glide(r, p, h0) {
    const f = this.track.at(r, SF2); if (f.uy < 0.6) { p.touch(0); return; }        // 뒤집힌 길에서는 길 기준으로
    p.position.y -= (this.track.high(r) - h0) / f.uy;
    const a = surf(f, p.position.x, SF).a, slope = p.forwardSpeed * f.ty + p.velocity.x * Math.sin(a);
    if (p.position.y <= 0 && p.verticalVelocity > slope) p.position.y = 0.01; else if (p.touch(slope) && a) p.velocity.x *= Math.cos(a);
  }
  // 대포: 정해진 하늘길을 따라 날아감 (조작 없음)
  stepFly(r, dt, tr) {
    const p = r.phys, b = r.br, s0 = r.s; r.fly.v = Math.min(b.fv ??= Math.max(38, Math.min(66, b.S.L / Math.max(1, b.mainLen / 47 - 3.2))), r.fly.v + 60 * dt);   // 긴 구간을 건너뛰는 대포는 천천히 날아 이득이 3~4초쯤
    p.airborne = true; p.grounded = false; p.position.y = 0; p.verticalVelocity = 0; p.heading *= Math.exp(-5 * dt); p.position.x *= Math.exp(-1.6 * dt); p.velocity.x = 0; p.velocity.z = r.fly.v; p.position.z = 0;
    r.bs += r.fly.v * dt;
    if (r.bs >= b.g1) { const d = r.d; r.br = null; r.bs = 0; r.s = b.m1; r.d = d; r.fly = null; p.airborne = false; p.grounded = true; p.velocity.z = 46; p.activateNitro(0.9); r.fx.invuln = Math.max(r.fx.invuln, 0.8); r.events.push(['cannonland']); } else r.s = b.sOf(r.bs);
    r.prevS = s0; this.countLap(r, s0);
    r.progress = r.lap * this.L + r.s;
  }
  // 움직이는 장치와 바닥 장치
  stepMovers(r, dt) {
    const p = r.phys, fx = r.fx, d = p.position.x, y = p.position.y, vz = p.velocity.z; r.belt = 0; r.goo = Math.max(0, (r.goo || 0) - dt); r.wind = 0;
    for (const m of this.track.movers) {
      const e = this.rel(r, m); if (e > 60 || e < -60) continue;
      if (m.type === 'train') continue;
      if (m.type === 'cross') { this.stepCross(r, m, e, d, y, vz); continue; }
      if (m.type === 'wind') { if (Math.abs(e) < m.len / 2 && !p.airborne) { moverAt(m, this.time); p.velocity.x += m.a * m.f * dt; r.wind = m.a; } continue; }
      if (m.type === 'belt') { if (Math.abs(e) < m.len / 2 && Math.abs(d - m.d) < m.hw && !p.airborne) { r.belt = m.v; p.velocity.z += (m.v > 0 ? 22 : -16) * dt; } continue; }
      if (m.type === 'goo') { if (Math.abs(e) < m.len / 2 && Math.abs(d - m.d) < m.hw && !p.airborne && !r.goo) r.events.push(['goo']); if (Math.abs(e) < m.len / 2 && Math.abs(d - m.d) < m.hw && !p.airborne) r.goo = 0.35; continue; }
      if (r.finished || (r.mvT || 0) > this.time || fx.invuln > 0) continue;
      moverAt(m, this.time); if (!m.on) continue;
      const de = e - m.cs, dd = d - m.d - m.cd;
      if (m.type === 'geyser') { if (Math.hypot(de, dd) < m.r && !p.airborne) { p.launch(14); r.mvT = this.time + 0.8; r.events.push(['geyser']); } continue; }
      if (m.type === 'gate') { if (Math.abs(de) < 1.4 && y < 3) { const left = d < 0; if ((left ? m.l : m.rr) > 0.35) this.knock(r, left ? 1 : -1, 0.4, m); } continue; }
      if (m.type === 'spin') { const c = Math.cos(m.a), s = Math.sin(m.a), R = m.w * 0.94, u = de * c + dd * s, q = -de * s + dd * c; if (Math.abs(q) < 1.25 && Math.abs(u) < R && y < 1.5) this.knock(r, Math.sign(dd) || 1, 0.5, m); else if (Math.hypot(de, dd) < 1.9 && y < 2) this.knock(r, Math.sign(dd) || 1, 0.5, m); continue; }
      if (m.type === 'pend' && m.cy > 2.4) continue;
      if (Math.abs(de) < m.r * 0.8 + 1 && Math.abs(dd) < m.r + 0.6 && y < 2) {
        if (m.type === 'press') { r.mvT = this.time + 1.6; if (this.hit(r, 'shock', null, 'press')) { p.velocity.z *= 0.35; r.events.push(['squash']); } } else this.knock(r, Math.sign(dd) || 1, m.type === 'walk' ? 0.6 : 0.5, m);
      }
    }
  }
  // 건널목 기차: 옆구리는 단단한 벽(앞뒤로 튕김), 기관차 앞에 있으면 기차 속도로 옆으로 밀려남
  stepCross(r, m, e, d, y, vz) {
    moverAt(m, this.time); if (!m.on || y > 3.4 || Math.abs(e) > m.hl + 1.2) return;
    const p = r.phys, x = d * m.dir; if (x > m.h + 1 || x < m.h - m.tl - 1) return;
    const nose = x > m.h - 2.2; if (this.time < (r.mvT || 0) && nose) return;
    const sg = Math.sign(e) || -1, pen = m.hl + 1.2 - Math.abs(e);
    if (!nose) { this.shove(r, sg * pen); if (vz * sg < 0) { p.velocity.z = -0.3 * vz; p.velocity.x += m.dir * m.v * 0.12; if (Math.abs(vz) > 8) { p.drift.active = false; r.fx.hitT = 0.5; r.events.push(['knock', 'cross']); } } return; }
    r.mvT = this.time + 1.2; if (this.hit(r, 'flip', null, 'train')) { p.velocity.x = m.dir * m.v * 0.6; p.velocity.z *= 0.4; r.events.push(['knock', 'cross']); }
  }
  knock(r, dir, keep, m) {
    const p = r.phys; r.mvT = this.time + 1.1; r.fx.hitT = 0.5;
    if (r.fx.shield > 0) { r.fx.shield = 0; r.events.push(['shieldbreak']); return; }
    p.drift.active = false; p.velocity.x = dir * 10; p.velocity.z *= keep; r.events.push(['knock', m.type]);
  }

  // 펫·풍선 능력: 자동 실드 · 아이템 채우기 · 맞은 뒤 부스터
  gearTick(r, dt) {
    const ab = r.ab, fx = r.fx; if (this.state !== 'race' || r.finished) return;
    if (ab.guard && (r.guardT -= dt) <= 0) { r.guardT = ab.guard; if (fx.shield <= 0) { fx.shield = 4 * ab.shT; r.events.push(['pet', 'guard']); } }
    if (ab.feed) { if (r.items.length) r.feedT = ab.feed; else if ((r.feedT -= dt) <= 0) { r.feedT = ab.feed; const it = rollItem(r.place, this.racers.length, Math.random, ab.luck); r.items.push(it); r.events.push(['pet', 'feed']); r.events.push(['getitem', it]); } }
    if (r.afterHit && fx.spin <= 0 && fx.flip <= 0 && fx.bubble <= 0 && fx.shrink <= 0 && fx.fall <= 0 && !r.phys.airborne) { r.afterHit = 0; r.phys.activateNitro(ab.after); r.events.push(['pet', 'after']); }
  }

  // 결승선을 넘었나: s 가 s0 에서 지금 자리로 바뀔 때마다 부름. 한 번에 반 바퀴 넘게 바뀌면 선을 지난 것
  //   (달리기 · 밀려남 · 갈림길 드나듦 · 대포 · 다시 나오기가 모두 이것 하나로 셈. 뒤로 넘으면 바퀴를 되돌림)
  countLap(r, s0) { const d = r.s - s0; if (d < -this.L / 2) this.crossLine(r, 1); else if (d > this.L / 2) this.crossLine(r, -1); }
  crossLine(r, dir) {
    if (dir > 0) {
      r.lap++;
      if (r.lap > r.lapTimes.length && !r.finished) {      // 뒤로 밀려 선을 다시 넘은 것은 새 바퀴로 세지 않음
        const lt = this.time - r.lapStart; r.lapTimes.push(lt); r.lapStart = this.time;
        if (!r.bestLap || lt < r.bestLap) r.bestLap = lt;
      }
      if (r.lap === 0 && !r.lapStart) r.lapStart = Math.max(0, this.time);      // 출발 뒤 처음 넘은 때만
      if (r.lap >= this.laps && !r.finished) {
        r.finished = true; r.finishTime = this.time - (this.t0 || 0);
        this.ev('finish', r);
        if (this.finishCountdown < 0 && this.mode !== 'time') { this.finishCountdown = (this.mode === 'item' ? 24 : 18) + (this.online ? 3 : 0); this.ev('firstfinish', r); }
      } else if (r.lap === this.laps - 1 && r.isPlayer) this.ev('finallap', r);
      else if (r.lap > 0 && r.isPlayer) this.ev('lap', r);
    } else r.lap--;
  }

  fall(r) {
    if (r.fx.fall > 0) return;
    r.fx.fall = 1.2; r.events.push(['fall']); if (r.carry) { r.phys.velocity.z += r.carry; r.carry = 0; }
    // 다시 나올 곳: 구덩이면 그 끝, 아니면 지금 자리
    let s = r.s; r.respB = null;
    if (r.br) { r.respB = r.br; const j = r.br.jump; r.respBs = j && r.bs > j[0] - 40 && r.bs < j[1] + 6 ? j[1] + 5 : r.bs; return; }
    for (const [a, b] of this.track.gaps) if (this.wrapDelta(s, a) > -40 && this.wrapDelta(s, b) < 6) s = b + 5;
    r.respawnS = s;
  }
  respawn(r) {
    const p = r.phys, B = r.respB, s = B ? B.sOf(r.respBs) : r.respawnS; r.respB = null; r.fly = null; r.goo = 0; r.carry = r.slide = 0;
    const s0 = r.s;
    r.prevS = r.s = this.track.wrap(s); r.br = B; r.bs = B ? r.respBs : 0; this.countLap(r, s0);
    p.reset({ x: 0, y: 0, z: 0 }, 0);
    p.velocity.z = 14; r.fx.invuln = 1.8; r.events.push(['respawn']);
    r.progress = r.lap * this.L + r.s;
  }
  rescue(r) { if (r.fx.fall > 0 || r.finished || r.fly) return; r.respawnS = r.s; r.respB = r.br; r.respBs = r.bs; r.fx.fall = 0.35; }

  // ---------- 아이템
  useItem(r, idx = 0) {
    if (this.state !== 'race' || r.finished) return false;
    if (this.mode === 'speed' || this.mode === 'time') {
      if (r.nitro > 0 && r.phys.boost.rearmTime <= 0) { r.nitro--; r.phys.activateNitro(); r.events.push(['nitro']); this.netItem(r, 'nitro'); return true; }
      return false;
    }
    const it = r.items[idx]; if (!it) return false;
    if (r.ab.keep && Math.random() < r.ab.keep) r.events.push(['pet', 'keep']); else r.items.splice(idx, 1);
    this.applyItem(r, it);
    this.netItem(r, it);
    return true;
  }
  addExceed(r, v) {
    if (r.exReady || r.phys.boost.exceedActive) return;
    r.ex = Math.min(100, r.ex + v * r.ab.ex);
    if (r.ex >= 100) { r.exReady = true; r.events.push(['exready']); }
  }
  // 익시드 켜기: 5초 동안 최고 속도·가속 ↑, 작아짐·버블 풀림
  useExceed(r) {
    if (this.state !== 'race' || r.finished || !r.exReady || r.fx.fall > 0) return false;
    r.exReady = false; r.ex = 0;
    this.applyItem(r, 'exceed');
    this.netItem(r, 'exceed');
    return true;
  }
  netItem(r, it) { if (this.onItemUse) this.onItemUse(r, it); }
  ahead(r, max = 9) { return this.racers.filter(o => o !== r && o.place < r.place && !o.finished && o.place >= r.place - max).sort((a, b) => b.place - a.place); }
  spot(r, ds) { const o = { s: r.s, bs: r.bs, br: r.br, d: r.d }; if (!r.fly) this.track.travel(o, ds); return o; }
  applyItem(r, it, remoteSeed) {
    const p = r.phys;
    if (it !== 'exceed' && it !== 'revenge') r.events.push(['use', it]);
    switch (it) {
      case 'atp': p.activateNitro(1.7 * r.ab.atpT); r.events.push(['nitro']); break;
      case 'exceed': p.activateExceed(); r.fx.shrink = 0; r.fx.bubble = 0; r.events.push(['exceed']); break;
      case 'missile': { const t = this.ahead(r, 1)[0] || this.ahead(r)[0]; this.projectiles.push({ type: 'missile', owner: r, target: t, ...this.spot(r, 2), y: 1, v: Math.max(60, r.speed + 30), life: 6 }); break; }
      case 'bubble': this.projectiles.push({ type: 'bubble', owner: r, ...this.spot(r, 3), y: 0.8, v: Math.max(50, r.speed + 22), life: 4 }); break;
      case 'peel': this.drops.push({ type: 'peel', owner: r, ...this.spot(r, -3), life: 40, t: 0 }); break;
      case 'mine': this.drops.push({ type: 'mine', owner: r, ...this.spot(r, -3.5), life: 40, t: 0 }); break;
      case 'shield': r.fx.shield = 5 * r.ab.shT; break;
      case 'shock': for (const o of this.racers) if (o !== r && o.place < r.place) this.hit(o, 'shock', r, 'shock'); this.ev('shock', r); break;
      case 'fog': for (const o of this.racers) if (o !== r && o.place < r.place) { if (o.fx.shield > 0) { o.fx.shield = 0; continue; } if (o.isRemote) continue; if (o.ab.clear || Math.random() < (o.ab.blk.fog || 0)) { o.events.push(['block', 'fog']); continue; } o.fx.fog = 3.5; } this.ev('fog', r); break;
      case 'magnet': { const t = this.ahead(r, 1)[0]; r.magTarget = t; r.fx.magnet = t ? 2.6 * r.ab.magT : 0; if (!t) p.activateNitro(1.0); break; }
    }
    if (it === 'revenge') { const o = this.racers.find(x => x.id === remoteSeed); if (o) { this.hit(o, 'shock', null, 'shock'); this.ev('zap', o); } }
  }
  // 맞음 처리 (실드가 막으면 false)
  hit(r, kind, by, src = kind) {
    if (r.finished || r.fx.fall > 0 || r.fly) return false;
    if (r.isRemote) return false;                // 원격 카트는 자기 기기에서 판정
    if (r.fx.invuln > 0 && kind !== 'shock') return false;
    if (r.fx.shield > 0) { r.fx.shield = 0; r.events.push(['shieldbreak']); return false; }
    if (Math.random() < (r.ab.blk[src] || 0)) { r.fx.invuln = Math.max(r.fx.invuln, 0.6); r.events.push(['block', src]); return false; }
    const p = r.phys, cut = k => r.ab.cut[k] || 1;
    if (kind === 'spin') { r.fx.spin = 1.3 * cut('spin'); r.fx.spinDir = Math.random() < 0.5 ? -1 : 1; }
    else if (kind === 'flip') { r.fx.flip = 1.4 * cut('flip'); p.launch(8); }
    else if (kind === 'bubble') { r.fx.bubble = 1.7 * cut('bubble'); }
    else if (kind === 'shock') { r.fx.shrink = 3.2 * cut('shock'); p.boost.nitroTime = 0; p.boost.miniTime = 0; }
    r.fx.hitT = 1.2; r.fx.invuln = Math.max(r.fx.invuln, kind === 'shock' ? 0 : 1.5);
    p.drift.active = false;
    r.events.push(['hit', kind]);
    if (r.ab.after) r.afterHit = 1;
    if (by && by !== r && r.ab.back && Math.random() < r.ab.back) { r.events.push(['pet', 'back']); this.applyItem(r, 'revenge', by.id); this.netItem(r, 'revenge:' + by.id); }
    if (this.onHit) this.onHit(r, kind, by);
    return true;
  }
  // 하프파이프 벽에 놓인 것은 바닥 쪽으로 굴러 내려옴 (drag 가 크면 금방 멈춤)
  roll(o, dt, drag) {
    const f = this.track.at(o, SF2); if (!f.pipe) { o.vd = 0; return; }
    const a = surf(f, o.d, SF).a; o.vd = ((o.vd || 0) - GL * Math.sin(a) * dt) * Math.exp(-drag * dt); o.d = clamp(o.d + o.vd * Math.cos(a) * dt, -f.w + 1, f.w - 1);
  }
  stepProjectiles(dt) {
    for (const pr of this.projectiles) {
      pr.life -= dt;
      if (pr.type === 'missile') {
        const t = pr.target;
        if (t && !t.finished) {
          const same = (t.br || null) === (pr.br || null), ds = same ? this.rel(t, pr) : 60;
          pr.v = Math.max(pr.v, t.ground + 18);
          if (same) pr.d += clamp(t.d - pr.d, -1, 1) * Math.min(1, dt * 6) * (ds < 25 ? 3 : 1);
          if (Math.abs(ds) < 2.2 && Math.abs(t.d - pr.d) < 2.2) { this.hit(t, 'spin', pr.owner, 'missile'); pr.life = 0; this.ev('explode', t); }
        }
        this.track.travel(pr, pr.v * dt, null, t && t.br);
      } else if (pr.type === 'bubble') {
        this.track.travel(pr, pr.v * dt); this.roll(pr, dt, 0.8);
        for (const o of this.racers) {
          if (o === pr.owner || o.finished) continue;
          if (Math.abs(this.rel(o, pr)) < 2.2 && Math.abs(o.d - pr.d) < 2.4) { this.hit(o, 'bubble', pr.owner); pr.life = 0; break; }
        }
      }
    }
    if (this.projectiles.length) this.projectiles = this.projectiles.filter(p => p.life > 0);
    for (const dr of this.drops) {
      dr.life -= dt; dr.t += dt; this.roll(dr, dt, 3);
      if (dr.t < 0.6) continue;
      for (const o of this.racers) {
        if (o.finished || o.y > 1.4) continue;
        if (Math.abs(this.rel(o, dr)) < 1.6 && Math.abs(o.d - dr.d) < 1.6) {
          if (o.isRemote) { dr.life = 0; break; }
          this.hit(o, dr.type === 'mine' ? 'flip' : 'spin', dr.owner, dr.type); dr.life = 0; this.ev(dr.type === 'mine' ? 'explode' : 'slip', o); break;
        }
      }
    }
    if (this.drops.length) this.drops = this.drops.filter(d => d.life > 0);
    if (this.mode === 'item') for (const b of this.items) if (!b.alive) { b.t -= dt; if (b.t <= 0) b.alive = true; }
    for (const h of this.hazards) if (h.t > 0) h.t -= dt;
  }

  // ---------- 카트끼리 부딪힘: 보이는 차체와 같은 크기의 상자(2.0 x 2.6m, 보는 방향으로 돌림)를 도로면 위의 실제 자리에서 견줌
  //   겹친 깊이는 무게에 따라 나눠 밀어내고, 다가오던 속도만 운동량을 지키며 주고받음. 갈림길 드나드는 곳처럼 길이 달라도 같음
  shove(r, ds) { const s0 = r.s; this.track.travel(r, ds, r.turn); this.countLap(r, s0); r.prevS = r.s; r.progress = r.lap * this.L + r.s; }
  hull(r) {
    const f = this.track.at(r, r._cf || (r._cf = {})), h = r._h || (r._h = { f }), d = r.d, y = (f.pipe ? surf(f, d, SF).y : 0) + r.y, c = Math.cos(r.heading), s = Math.sin(r.heading), k = r.fx.shrink > 0 ? 0.62 : 1;
    h.L = BOX_L * k; h.W = BOX_W * k;
    h.x = f.px + f.rx * d + f.ux * y; h.y = f.py + f.ry * d + f.uy * y; h.z = f.pz + f.rz * d + f.uz * y;
    h.fx = f.tx * c + f.rx * s; h.fy = f.ty * c + f.ry * s; h.fz = f.tz * c + f.rz * s; h.sx = f.rx * c - f.tx * s; h.sy = f.ry * c - f.ty * s; h.sz = f.rz * c - f.tz * s;
    return h;
  }
  // 카트 r 을 법선 쪽으로 m 만큼 옮김. 벽에 막혀 못 간 만큼을 돌려줌
  nudge(r, nx, ny, nz, m) {
    const f = r._cf, along = (f.tx * nx + f.ty * ny + f.tz * nz) * m, side = (f.rx * nx + f.ry * ny + f.rz * nz) * m;
    let left = 0; if (Math.abs(along) > 1e-4) this.shove(r, along / clamp(1 - f.k * r.d, 0.35, 1.8));
    let d = r.d + side; const sg = Math.sign(d) || 1, w = this.track.lim(r, sg) - HALF_W;
    if (!(f.f & 1) && !r.y && Math.abs(d) > w && side * sg > 0) { const e = Math.min(Math.abs(d) - w, Math.abs(side)); d -= sg * e; left = Math.abs(side) > 1e-6 ? e / Math.abs(side) * Math.abs(m) : 0; }
    r.d = d; this.hull(r); return left;
  }
  collide() {
    const rs = this.racers, on = this._on || (this._on = []); on.length = 0;
    for (const r of rs) if (r.fx.fall <= 0 && !r.fly) { this.hull(r); on.push(r); }
    for (let it = 0; it < 4; it++) {
      let any = false;
      for (let i = 0; i < on.length; i++) for (let j = i + 1; j < on.length; j++) {
        const a = on[i], b = on[j]; if (a.isRemote && b.isRemote) continue;
        const P = a._h, Q = b._h, x = Q.x - P.x, y = Q.y - P.y, z = Q.z - P.z; if (x * x + y * y + z * z > 12) continue;
        const F = P.f; if (Math.abs(x * F.ux + y * F.uy + z * F.uz) > 1.3) continue;
        // 분리축 4개 가운데 가장 얕게 겹친 쪽
        let pen = 9, nx = 0, ny = 0, nz = 0;
        for (let q = 0; q < 4; q++) {
          const h = q < 2 ? P : Q, g = q & 1, ax = g ? h.sx : h.fx, ay = g ? h.sy : h.fy, az = g ? h.sz : h.fz, e = x * ax + y * ay + z * az;
          const o = P.L * Math.abs(P.fx * ax + P.fy * ay + P.fz * az) + P.W * Math.abs(P.sx * ax + P.sy * ay + P.sz * az) + Q.L * Math.abs(Q.fx * ax + Q.fy * ay + Q.fz * az) + Q.W * Math.abs(Q.sx * ax + Q.sy * ay + Q.sz * az) - Math.abs(e);
          if (o < pen) { pen = o; const sg = e < 0 ? -1 : 1; nx = ax * sg; ny = ay * sg; nz = az * sg; if (o <= 0) break; }
        }
        if (pen <= 0) continue; any = true;
        const wa = b.weight / (a.weight + b.weight), wb = 1 - wa, A = a.phys, B = b.phys;
        if (it === 0) {
          const f = P.f, g = Q.f, ta = f.tx * nx + f.ty * ny + f.tz * nz, ra = f.rx * nx + f.ry * ny + f.rz * nz, tb = g.tx * nx + g.ty * ny + g.tz * nz, rb = g.rx * nx + g.ry * ny + g.rz * nz;
          const imp = (A.velocity.z + a.carry) * ta + A.velocity.x * ra - (B.velocity.z + b.carry) * tb - B.velocity.x * rb;
          if (imp > 0) { const J = imp * (Math.abs(ra) > 0.7 ? 1.25 : 1.1); if (!a.isRemote) { A.velocity.z -= J * wa * ta; A.velocity.x -= J * wa * ra; } if (!b.isRemote) { B.velocity.z += J * wb * tb; B.velocity.x += J * wb * rb; } }
          if (imp > 3 && this.time - (a.bumpT ?? -9) > 0.4) { a.bumpT = b.bumpT = this.time; a.events.push(['bump']); b.events.push(['bump']); }
        }
        // 한 걸음에 밀어내는 양은 정해 둠 (겹쳐서 나타나도 튀지 않고 스르르 벌어짐)
        const m = Math.min(pen, 0.12); let la = 0, lb = 0;
        if (!a.isRemote) la = this.nudge(a, nx, ny, nz, -m * wa); if (!b.isRemote) lb = this.nudge(b, nx, ny, nz, m * wb);
        if (la && !b.isRemote) this.nudge(b, nx, ny, nz, la); else if (lb && !a.isRemote) this.nudge(a, nx, ny, nz, -lb);
      }
      if (!any) break;
    }
  }

  // ---------- 순위
  rank() {
    const live = this.racers.slice().sort((a, b) => {
      if (a.finished && b.finished) { if (a.dnf !== b.dnf) return a.dnf ? 1 : -1; return a.finishTime - b.finishTime; }
      if (a.finished !== b.finished) return a.finished ? -1 : 1;
      return b.progress - a.progress;
    });
    live.forEach((r, i) => r.place = i + 1);
    this.order = live;
  }

  // ---------- AI
  // 앞쪽 x 만큼 간 곳의 도로 틀 (갈림길로 갈 예정이면 그 길을 따라)
  fwd(r, x) {
    const tr = this.track, b = r.br; if (b) return r.bs + x < b.g1 ? b.frame(r.bs + x) : tr.frame(b.m1 + r.bs + x - b.g1);
    const w = r.ai.road; if (w && !w.fly) { const e = this.wrapDelta(w.m0, r.s); if (e > -1 && x > e && e < 120) return w.frame(w.g0 + x - e); }
    return tr.frame(r.s + x);
  }
  // 갈림길 고르기: 입구 70m 앞에서 한 번 정함
  pickRoad(r) {
    const ai = r.ai; if (r.br) { ai.road = null; return; }
    if (ai.road) { const e = this.wrapDelta(ai.road.fly ? ai.road.sa : ai.road.m0, r.s); if (e < -4 || e > 140) ai.road = null; }
    for (const b of this.track.branches) { const e = this.wrapDelta(b.sa, r.s), key = b.i + ':' + r.lap; if (e > 8 && e < 70 && ai.dec !== key && !(ai.road && ai.road !== b)) { ai.dec = key; ai.road = Math.random() < b.ai * (0.55 + 0.45 * r.skill) + 0.08 * (this.difficulty - 1) && !r.finished && this.deckOk(r, b) ? b : null; } }
  }
  // 기차 지붕 길: 도착할 때 기차가 있고, 건너는 동안 기차 앞머리로 떨어지지 않을 만큼 칸이 남았나
  deckOk(r, b) {
    if (!b.deck) return true;
    const v = Math.max(30, r.ground), t = this.time + (this.wrapDelta(b.m0, r.s) + b.jump[0] - b.g0) / v, R = b.deck.rail, len = b.jump[1] - b.jump[0];
    return this.track.deckRoom(b, b.jump[0], t) > Math.max(40, len * 0.75) && this.track.deckRoom(b, b.jump[1], t + len / 45) > 20 && this.track.deckRoom(b, b.jump[0], t + 0.8) >= 0;
  }
  aimRoad(r) {
    const b = r.ai.road; if (!b || r.br) return null; const e = this.wrapDelta(b.sa, r.s); if (e > 60) return null;
    if (b.fly) return b.d0; const f = this.track.frame(r.s); return b.side * (this.track.lim(r, b.side) - b.wb * 0.9);
  }
  // 움직이는 장치 피하기: 닿을 때쯤의 자리를 보고 비켜 감
  dodge(r, target, v, w) {
    const sk = [0.55, 0.8, 0.95][this.difficulty] ?? 0.8; if (((r.ai.offset * 997 + r.lap * 0.37) % 1 + 1) % 1 > sk) return target;
    for (const m of this.track.movers) {
      const e = this.rel(m, r); if (e < 1 || e > 46 || m.type === 'wind') continue;
      if (m.type === 'belt') { if (m.v > 0) { if (e < 30) target = target * 0.4 + m.d * 0.6; } else if (Math.abs(target - m.d) < m.hw + 1) target = m.d > 0 ? m.d - m.hw - 1.6 : m.d + m.hw + 1.6; continue; }
      if (m.type === 'train' || m.type === 'cross') continue;
      if (m.type === 'goo') { if (Math.abs(target - m.d) < m.hw + 1) target = m.d > 0 ? m.d - m.hw - 1.6 : m.d + m.hw + 1.6; continue; }
      const t = this.time + e / Math.max(12, v); moverAt(m, t); const c = m.d + m.cd, k = m.r + 1.7;
      if (m.type === 'gate') { target = m.l > 0.2 ? w * 0.5 : m.rr > 0.2 ? -w * 0.5 : target; continue; }
      if (m.type === 'spin') { continue; }
      if ((m.on || m.type === 'press' || m.type === 'geyser') && Math.abs(target - c) < k) target = c > 0 ? c - k : c + k;
    }
    return target;
  }
  // 다른 카트와 간격 두기: 곁에 있으면 옆으로 벌리고, 앞에 있으면 빈 쪽으로 비켜 가고, 비킬 틈이 없으면 속도를 맞춰 뒤따름
  spread(r, target, v, w) {
    const lim = Math.max(0.3, w - 1.5), x = r.d; r.ai.hold = 99;
    for (const o of this.racers) {
      if (o === r || o.fly || o.fx.fall > 0 || Math.abs(o.y - r.y) > 1.5) continue;
      const e = this.rel(o, r); if (e < -3.4 || e > 20) continue;
      const near = e < 3.4, need = 2.5, dd = target - o.d; if (Math.abs(dd) >= need) continue;
      if (!near && v - o.speed < (e - 3) * 0.12) continue;            // 가까워지지 않는 앞차
      let sg = Math.sign(x - o.d) || (r.ai.offset > 0 ? 1 : -1); if (!near && o.d + sg * need > lim !== (sg < 0) && Math.abs(o.d + sg * need) > lim && Math.abs(o.d - sg * need) <= lim) sg = -sg;
      const t = o.d + sg * need; if (Math.abs(t) <= lim + 0.3) target = clamp(t, -lim, lim);
      else if (!near || Math.abs(x - o.d) < 1.6) { if (e > 0 && o.speed > 12) r.ai.hold = Math.min(r.ai.hold, o.ground - r.carry + Math.max(0, e - 3.2) * 2.2); }
      else target = clamp(t, -lim, lim);
    }
    return target;
  }
  think(r, dt) {
    if (r.brain) { r.aiSpeedMul = 1; drive(this, r, dt); return; }
    const ai = r.ai, tr = this.track, p = r.phys;
    ai.think -= dt;
    if (ai.think > 0) return;
    ai.think = 1 / 30;
    if (r.fly) return;
    this.pickRoad(r);
    const v = Math.max(0, p.forwardSpeed), FW = x => this.fwd(r, x);
    let la = 7 + v * 0.42;
    // 앞쪽 최대 곡률 → 목표 속도
    let kmax = 0, kAvg = 0, n = 0;
    for (let x = 4; x < 12 + v * 1.25; x += 3) { const f = FW(x); kmax = Math.max(kmax, Math.abs(f.k)); }
    for (let x = la * 0.6; x < la * 2.2; x += 3) { kAvg += FW(x).k; n++; }
    kAvg /= Math.max(1, n);
    la = Math.min(la, 0.55 / (Math.abs(kAvg) + 1e-3) + 5);
    const hnd = 1 + (r.stats.hnd - 3) * 0.06;
    const drifting = p.drift.active;
    const vGrip = (2.75 * hnd * 1.05) / (kmax + 1.63 / 42 + 1e-4);
    const vDrift = (r.cfg.driftYawIn || 1.75) * 0.95 / (kmax + 1e-4);
    const vTurn = drifting ? Math.max(vGrip, vDrift) : vGrip;
    const skill = r.skill;
    let vTarget = Math.min(vTurn * (0.92 + 0.1 * skill), 99);
    // 난간 없는 길: 드리프트 금지 + 그립으로 돌 수 있는 속도의 90%
    let openNear = false; for (let x = 0; x < 20 + v * 1.2; x += 6) if (FW(x).f & 1) { openNear = true; break; }
    if (openNear) { vTarget = Math.min(vTarget, vGrip * 0.9); if (kmax > 0.02) vTarget *= 0.85; }
    // 건널목: 기차가 지나가는 때면 지나간 뒤에 닿도록 늦춤
    if (!r.br) for (const m of tr.movers) if (m.type === 'cross') { const e = this.rel(m, r); if (e < 2 || e > 62) continue; for (let q = 0, t = e / Math.max(10, v); q < 4; q += 0.25) { moverAt(m, this.time + t + q); const c = m.h - m.tl * 0.5; if (!m.on || Math.abs(c) > m.tl * 0.5 + w8(r)) { if (q) vTarget = Math.min(vTarget, Math.max(5, (e - 5) / (t + q + 0.15))); break; } } }
    // 레이싱 라인 + 피하기
    const fA = FW(la);
    const inner = p.drift.active || ai.driftT > 0 ? 0.3 : 0.5;
    let target = clamp(kAvg * 120, -inner, inner) * fA.w + ai.offset * fA.w;
    const dangers = [...this.drops, ...this.hazards.filter(h => h.t <= 0 && h.type === 'mine'), ...this.projectiles.filter(q => q.type === 'bubble' && q.owner !== r)];
    for (const h of dangers) {
      const dsx = this.rel(h, r);
      if (dsx > 2 && dsx < 30 && Math.abs(h.d - target) < 2.6) target = h.d + (h.d > 0 ? -3 : 3);
    }
    for (const h of this.hazards) if (h.type === 'bumper') { const dsx = this.rel(h, r); if (dsx > 2 && dsx < 30 && Math.abs(h.d - target) < 3.2) target = h.d + (h.d > 0 ? -3.6 : 3.6); }
    // 아이템 캡슐 쪽으로 (아이템이 없을 때)
    if (this.mode === 'item' && r.items.length < 2 && skill > 0.9) for (const b of this.items) { if (!b.alive) continue; const dsx = this.rel(b, r); if (dsx > 6 && dsx < 35) { target = target * 0.5 + b.d * 0.5; break; } }
    if (this.time > 0) target = this.dodge(r, target, v, fA.w);
    target = clamp(target, -fA.w + 1.6, fA.w - 1.6);
    const openAhead = (FW(10).f & 1) || (FW(25).f & 1) || (FW(0).f & 1);
    if (openAhead) target *= 0.25;
    target = this.spread(r, target, v, fA.w);
    const go = this.aimRoad(r); if (go !== null) target = go;
    if (r.ai.hold < vTarget) vTarget = r.ai.hold;
    ai.target = target;
    // 목표점 방향 (도로가 la 동안 휘는 만큼 절반을 더함) + 벽 가까우면 벗어나기
    const w0 = FW(0).w, wR = tr.lim(r, 1), wL = tr.lim(r, -1);
    let kNear = 0, nn = 0; for (let x = 2; x <= la; x += 3) { kNear += FW(x).k; nn++; } kNear /= Math.max(1, nn);
    let desired = Math.atan2(target - p.position.x, la) + kNear * la * 0.5;
    if (p.position.x > wR - Math.min(2.2, w0 * 0.4)) desired = Math.min(desired, -0.08);
    if (p.position.x < -wL + Math.min(2.2, w0 * 0.4)) desired = Math.max(desired, 0.08);
    // 드리프트 중에는 "진행 방향" 으로 판단 (몸통은 미끄럼 각만큼 앞서 있음)
    const err = wrapA(desired - (drifting ? p.moveHeading : p.heading));
    const dead = drifting ? 0.06 : 0.025;
    r.input.left = err < -dead; r.input.right = err > dead;
    // 부딪혀서 거꾸로 섰을 때: 헤매지 않고 제자리에서 바로 돌아섬
    if (Math.abs(p.heading) > 1.35 && !p.airborne && r.fx.spin <= 0) { const h = p.heading; p.heading = h - Math.sign(h) * Math.min(Math.abs(h), 0.16); if (p.velocity.z < 4) p.velocity.z += 0.8; r.input.left = r.input.right = false; ai.driftT = 0; }
    // 속도
    r.input.throttle = v < vTarget;
    r.input.brake = v > vTarget * 1.12 && !drifting;
    // 드리프트: 그립으로 못 도는 커브 → 커브 길이만큼 드리프트 키 누름
    if (openNear) ai.driftT = Math.min(ai.driftT, 0);
    if (!drifting && ai.driftT <= 0 && skill > 0.7 && v > 24 && !openNear) {
      // 0.25~0.6초 뒤 지나갈 곳의 휘어짐
      let kA = 0; for (let x = v * 0.25; x <= v * 0.6; x += 2) { const kk = FW(x).k; if (Math.abs(kk) > Math.abs(kA)) kA = kk; }
      const need = Math.abs(kA) * v;          // 필요한 회전 속도 (rad/s)
      const gripCap = 2.75 * hnd - 1.63 * v / 42;
      if (need > gripCap * 0.85 && Math.abs(kA) > 0.014) {
        let len = 0; for (let x = v * 0.25; x < 160; x += 4) { const kk = FW(x).k; if (Math.abs(kk) > 0.012 && Math.sign(kk) === Math.sign(kA)) len = x; else if (len) break; }
        ai.driftT = clamp((len - v * 0.25) / Math.max(20, v) * 0.6, 0.3, 1.5);
        ai.driftDir = Math.sign(kA);
      }
    }
    // 방향이 틀린 드리프트(부딪힘·S자)는 바로 놓음
    if (drifting && p.drift.phase === 'hold' && err * p.drift.direction < -0.25) ai.driftT = 0;
    if (ai.driftT > 0) {
      ai.driftT -= 1 / 30; r.input.drift = true;
      if (!drifting) { r.input.right = ai.driftDir > 0; r.input.left = ai.driftDir < 0; }
    } else r.input.drift = false;
    // 순간 부스터: 드리프트가 끝나는 순간 가속키를 떼었다 다시 누름 (실력에 따라 성공률)
    if (p.boost.instReady && !ai.instTried) {
      ai.instTried = true;
      if (Math.random() < 0.35 + 0.2 * this.difficulty + 0.25 * skill) { r.input.throttle = false; ai.instPress = true; }
    } else if (ai.instPress) { ai.instPress = false; r.input.throttle = true; }
    if (!p.boost.instReady) ai.instTried = false;
    if (r.finished) { r.input.throttle = v < 20; r.input.drift = false; }
    // 고무줄 보정 (단일 플레이 재미용)
    const pl = this.player;
    if (pl && !this.online && !this.noBand) {
      const gap = r.progress - pl.progress;
      const dif = [0.9, 0.97, 1.02][this.difficulty] ?? 0.97;
      r.aiSpeedMul = dif * (0.97 + 0.03 * skill) * (gap > 60 ? 0.97 : gap < -60 ? 1.05 : 1);
    } else r.aiSpeedMul = 0.97 + 0.03 * skill;
    // 아이템 쓰기
    ai.useT -= 1 / 30;
    if (r.exReady && this.state === 'race' && Math.abs(kmax) < 0.03 && v > 20 && !openNear && Math.random() < 0.08) this.useExceed(r);
    if (ai.useT <= 0 && this.state === 'race') {
      ai.useT = 0.6 + Math.random() * 1.2;
      if (this.mode === 'speed') { if (r.nitro > 0 && Math.abs(kmax) < 0.02 && v > 25 && !openNear) this.useItem(r); }
      else if (r.items.length) {
        const it = r.items[0];
        const behindNear = this.racers.some(o => o !== r && this.rel(r, o) > 2 && this.rel(r, o) < 25);
        const aheadNear = this.racers.some(o => o !== r && this.rel(o, r) > 4 && this.rel(o, r) < 70);
        const incoming = this.projectiles.some(q => q.type === 'missile' && q.target === r);
        let use = false;
        if (it === 'atp' || it === 'magnet') use = Math.abs(kmax) < 0.025;
        else if (it === 'missile') use = r.place > 1;
        else if (it === 'bubble') use = aheadNear;
        else if (it === 'peel' || it === 'mine') use = behindNear || Math.random() < 0.15;
        else if (it === 'shield') use = incoming || Math.random() < 0.1;
        else use = true;
        if (use) this.useItem(r, 0);
      }
    }
  }

  // ---------- 온라인 카트 (받은 상태로 따라감)
  stepRemote(r, dt) {
    const m = r.remote; if (!m) return;
    const age = Math.min(0.25, (performance.now() - m.at) / 1000);
    const B = m.q ? this.track.branches[m.q - 1] || null : null;
    if (r.br !== B) { r.br = B; r.bs = B ? m.u : 0; r.s = m.s; r.phys.position.x = m.d; r.phys.heading = m.h; }
    r.fly = B && B.fly ? r.fly || {} : null;
    if (B) { const to = Math.min(B.g1, m.u + m.v * age); r.bs += (to - r.bs) * Math.min(1, dt * 10); r.s = B.sOf(r.bs); } else {
      const sTarget = this.track.wrap(m.s + m.v * age), ds = this.wrapDelta(sTarget, r.s);
      if (Math.abs(ds) > 25) r.s = sTarget; else r.s = this.track.wrap(r.s + ds * Math.min(1, dt * 10));
    }
    r.phys.position.x += (m.d - r.phys.position.x) * Math.min(1, dt * 10);
    r.phys.position.y += (m.y - r.phys.position.y) * Math.min(1, dt * 12);
    let dh = wrapA(m.h - r.phys.heading); r.phys.heading += dh * Math.min(1, dt * 10);
    r.phys.velocity.z = m.v; r.phys.velocity.x = 0;
    r.phys.drift.active = !!m.dr; r.phys.drift.direction = m.dr || 0;
    r.phys.boost.nitroActive = !!m.b;
    r.phys.boost.exceedActive = !!(m.fx & 32); if (!(m.fx & 32)) r.phys.boost.exceedTime = 0;
    r.lap = m.lap; r.progress = r.lap * this.L + r.s;
    if (m.fin && !r.finished) { r.finished = true; r.finishTime = m.ft; r.dnf = !!m.dnf; }
    Object.assign(r.fx, { spin: m.fx & 1 ? 0.3 : 0, bubble: m.fx & 2 ? 0.3 : 0, shrink: m.fx & 4 ? 0.3 : 0, shield: m.fx & 8 ? 0.3 : 0, flip: m.fx & 16 ? 0.3 : 0 });
  }
  netState(r) {
    const p = r.phys, fx = r.fx;
    return { q: r.br ? r.br.i + 1 : 0, u: +r.bs.toFixed(2), s: +r.s.toFixed(2), d: +p.position.x.toFixed(2), y: +p.position.y.toFixed(2), h: +p.heading.toFixed(3), v: +r.ground.toFixed(1), lap: r.lap,
      dr: p.drift.active ? p.drift.direction : 0, b: p.boost.nitroActive || p.boost.miniActive ? 1 : 0, fin: r.finished ? 1 : 0, ft: r.finishTime, dnf: r.dnf ? 1 : 0,
      fx: (fx.spin > 0 ? 1 : 0) | (fx.bubble > 0 ? 2 : 0) | (fx.shrink > 0 ? 4 : 0) | (fx.shield > 0 ? 8 : 0) | (fx.flip > 0 ? 16 : 0) | (p.boost.exceedActive ? 32 : 0) };
  }

  ev(type, r, v) { this.events.push([type, r, v]); }
}
