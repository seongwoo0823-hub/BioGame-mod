// 레이스 진행: 물리(도로 곡선 좌표) · 랩 · 순위 · AI · 아이템 · 충돌 · 부스터 게이지 · 드래프트
// 좌표: 물리 엔진의 x = 도로 중심에서 옆 거리 d (오른쪽 +), z = 도로를 따라간 거리 s.
// 도로가 휘면(곡률 k) 매 스텝 카트의 방향·속도를 -k·Δs 만큼 돌려서 실제 3D 커브를 그대로 느끼게 함.
import { BioKartPhysics } from './physics.js';
import { combinedStats, physicsConfig, gaugeRate, rollItem, KARTS, STAT_KEYS, STAT_MAX } from './data.js';
import { gearAbility } from './shopdata.js';
import { moverAt } from './layout.js';
import { drive } from './brain.js';

export const FIXED = 1 / 120;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// 각도를 -π~π로 (한 바퀴 돈 뒤 방향 계산이 반대로 되던 문제 방지)
const wrapA = a => { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; };
const HALF_W = 0.95;            // 카트 반폭
const KART_LEN = 2.3;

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
    this.phys = new BioKartPhysics(this.cfg);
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
    this.br = null; this.bs = 0; this.fly = null;   // 갈림길(지름길) 안에 있으면 그 길과 거리 · 대포로 날아가는 중
    this.turn = a => this.phys.turnFrame(a);
  }
  get d() { return this.phys.position.x; }
  set d(v) { this.phys.position.x = v; }
  get y() { return this.phys.position.y; }
  get speed() { return this.phys.forwardSpeed; }
  get heading() { return this.phys.heading; }
  get airborne() { return this.phys.airborne; }
  place0(s, d) {
    this.phys.reset({ x: d, y: 0, z: 0 }, 0);
    this.s = this.prevS = s; this.br = null; this.early = false; this.bs = 0; this.fly = null;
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
    { const b = r.ai.road; if (r.isAI && b && !r.br && !b.fly) { const e = this.wrapDelta(r.s, b.sa); if (e > 3 && this.wrapDelta(b.m0, r.s) > 1 && tr.enter(r, b, r.turn)) { r.prevS = r.s; r.events.push(['fork', b]); } } }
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
    p.config.maxForwardSpeed = maxV;
    const prevZ = p.position.z = 0;
    p.step(inp, dt);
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
    tr.travel(r, dsC, r.turn);
    if (r.br !== b00 && r.br && !r.early) r.events.push(['fork', r.br]);
    p.position.z = 0;
    // 경사 (오르막 감속 · 내리막 가속), 루프는 약하게
    if (!p.airborne) {
      const g = (f.f & 8) ? 6 : 9;
      const fwd = p.forward, ax = -g * f.ty;
      p.velocity.x += fwd.x * ax * dt; p.velocity.z += fwd.z * ax * dt;
    }
    // 스핀 · 버블: 감속
    if (fx.spin > 0 || fx.flip > 0) { p.velocity.x *= Math.exp(-2.6 * dt); p.velocity.z *= Math.exp(-2.6 * dt); }
    if (fx.bubble > 0) { p.velocity.x *= Math.exp(-1.2 * dt); }
    // 자석: 앞 카트 쪽으로
    if (fx.magnet > 0 && r.magTarget && !r.magTarget.finished && (r.magTarget.br || null) === r.br) {
      const dd = r.magTarget.d - p.position.x; p.velocity.x += clamp(dd, -3, 3) * 2.5 * dt;
      if (p.boost.miniTime < 0.1) p.boost.miniTime = 0.2;
    }
    // 랩 계산
    const ds = this.wrapDelta(r.s, r.prevS);
    if (r.prevS > this.L * 0.75 && r.s < this.L * 0.25 && ds > 0) this.crossLine(r, 1);
    else if (r.prevS < this.L * 0.25 && r.s > this.L * 0.75 && ds < 0) this.crossLine(r, -1);
    r.progress = r.lap * this.L + r.s;
    // 역주행 감지
    r.wrongWay = (Math.cos(p.heading) < -0.3 && p.forwardSpeed > 3) ? r.wrongWay + dt : Math.max(0, r.wrongWay - dt * 2);
    // ---- 벽 / 낭떠러지
    const w = tr.lim(r, Math.sign(p.position.x) || 1), open = (f.f & 1) !== 0, gap = tr.gapAt(r);
    const ad = Math.abs(p.position.x);
    if (!open && !(f.f & 2)) {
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
        if (v > 6) { p.airborne = true; p.grounded = false; p.verticalVelocity = Math.min(15, 3 + v * 0.24); r.events.push(['jump']); }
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
    for (const sp of tr.springs) if (!p.airborne && fx.flip <= 0 && Math.abs(this.rel(r, sp)) < sp.r && Math.abs(p.position.x - sp.d) < sp.r) { p.airborne = true; p.grounded = false; p.verticalVelocity = 13.5; p.velocity.z = Math.max(p.velocity.z, 24); r.events.push(['spring', sp]); }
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

  // 대포: 정해진 하늘길을 따라 날아감 (조작 없음)
  stepFly(r, dt, tr) {
    const p = r.phys, b = r.br, s0 = r.s; r.fly.v = Math.min(b.fv ??= Math.max(38, Math.min(66, b.S.L / Math.max(1, b.mainLen / 47 - 3.2))), r.fly.v + 60 * dt);   // 긴 구간을 건너뛰는 대포는 천천히 날아 이득이 3~4초쯤
    p.airborne = true; p.grounded = false; p.position.y = 0; p.verticalVelocity = 0; p.heading *= Math.exp(-5 * dt); p.position.x *= Math.exp(-1.6 * dt); p.velocity.x = 0; p.velocity.z = r.fly.v; p.position.z = 0;
    r.bs += r.fly.v * dt; r.prevS = s0;
    if (r.bs >= b.g1) { const d = r.d; r.br = null; r.bs = 0; r.s = b.m1; r.d = d; r.fly = null; p.airborne = false; p.grounded = true; p.velocity.z = 46; p.activateNitro(0.9); r.fx.invuln = Math.max(r.fx.invuln, 0.8); r.events.push(['cannonland']); } else r.s = b.sOf(r.bs);
    r.progress = r.lap * this.L + r.s;
  }
  // 움직이는 장치와 바닥 장치
  stepMovers(r, dt) {
    const p = r.phys, fx = r.fx, d = p.position.x, y = p.position.y, vz = p.velocity.z; r.belt = 0; r.goo = Math.max(0, (r.goo || 0) - dt); r.wind = 0;
    for (const m of this.track.movers) {
      const e = this.rel(r, m); if (e > 60 || e < -60) continue;
      if (m.type === 'wind') { if (Math.abs(e) < m.len / 2 && !p.airborne) { moverAt(m, this.time); p.velocity.x += m.a * m.f * dt; r.wind = m.a; } continue; }
      if (m.type === 'belt') { if (Math.abs(e) < m.len / 2 && Math.abs(d - m.d) < m.hw && !p.airborne) { r.belt = m.v; p.velocity.z += (m.v > 0 ? 22 : -16) * dt; } continue; }
      if (m.type === 'goo') { if (Math.abs(e) < m.len / 2 && Math.abs(d - m.d) < m.hw && !p.airborne && !r.goo) r.events.push(['goo']); if (Math.abs(e) < m.len / 2 && Math.abs(d - m.d) < m.hw && !p.airborne) r.goo = 0.35; continue; }
      if (r.finished || (r.mvT || 0) > this.time || fx.invuln > 0) continue;
      moverAt(m, this.time); if (!m.on) continue;
      const de = e - m.cs, dd = d - m.d - m.cd;
      if (m.type === 'geyser') { if (Math.hypot(de, dd) < m.r && !p.airborne) { p.airborne = true; p.grounded = false; p.verticalVelocity = 14; r.mvT = this.time + 0.8; r.events.push(['geyser']); } continue; }
      if (m.type === 'gate') { if (Math.abs(de) < 1.4 && y < 3) { const left = d < 0; if ((left ? m.l : m.rr) > 0.35) this.knock(r, left ? 1 : -1, 0.4, m); } continue; }
      if (m.type === 'spin') { const c = Math.cos(m.a), s = Math.sin(m.a), R = m.w * 0.94, u = de * c + dd * s, q = -de * s + dd * c; if (Math.abs(q) < 1.25 && Math.abs(u) < R && y < 1.5) this.knock(r, Math.sign(dd) || 1, 0.5, m); else if (Math.hypot(de, dd) < 1.9 && y < 2) this.knock(r, Math.sign(dd) || 1, 0.5, m); continue; }
      if (m.type === 'pend' && m.cy > 2.4) continue;
      if (Math.abs(de) < m.r * 0.8 + 1 && Math.abs(dd) < m.r + 0.6 && y < 2) {
        if (m.type === 'press') { r.mvT = this.time + 1.6; if (this.hit(r, 'shock', null, 'press')) { p.velocity.z *= 0.35; r.events.push(['squash']); } } else this.knock(r, Math.sign(dd) || 1, m.type === 'walk' ? 0.6 : 0.5, m);
      }
    }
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

  crossLine(r, dir) {
    if (dir > 0) {
      r.lap++;
      if (r.lap >= 1 && !r.finished) {
        const lt = this.time - r.lapStart; r.lapTimes.push(lt); r.lapStart = this.time;
        if (!r.bestLap || lt < r.bestLap) r.bestLap = lt;
      }
      if (r.lap === 0) r.lapStart = Math.max(0, this.time);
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
    r.fx.fall = 1.2; r.events.push(['fall']);
    // 다시 나올 곳: 구덩이면 그 끝, 아니면 지금 자리
    let s = r.s; r.respB = null;
    if (r.br) { r.respB = r.br; const j = r.br.jump; r.respBs = j && r.bs > j[0] - 40 && r.bs < j[1] + 6 ? j[1] + 5 : r.bs; return; }
    for (const [a, b] of this.track.gaps) if (this.wrapDelta(s, a) > -40 && this.wrapDelta(s, b) < 6) s = b + 5;
    r.respawnS = s;
  }
  respawn(r) {
    const p = r.phys, B = r.respB, s = B ? B.sOf(r.respBs) : r.respawnS; r.respB = null; r.fly = null; r.goo = 0;
    const crossed = this.wrapDelta(s, r.s) > 0 && r.s > this.L * 0.75 && s < this.L * 0.25;
    if (crossed) this.crossLine(r, 1);
    r.prevS = r.s = this.track.wrap(s); r.br = B; r.bs = B ? r.respBs : 0;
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
    else if (kind === 'flip') { r.fx.flip = 1.4 * cut('flip'); p.airborne = true; p.grounded = false; p.verticalVelocity = 8; }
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
  stepProjectiles(dt) {
    for (const pr of this.projectiles) {
      pr.life -= dt;
      if (pr.type === 'missile') {
        const t = pr.target;
        if (t && !t.finished) {
          const same = (t.br || null) === (pr.br || null), ds = same ? this.rel(t, pr) : 60;
          pr.v = Math.max(pr.v, t.speed + 18);
          if (same) pr.d += clamp(t.d - pr.d, -1, 1) * Math.min(1, dt * 6) * (ds < 25 ? 3 : 1);
          if (Math.abs(ds) < 2.2 && Math.abs(t.d - pr.d) < 2.2) { this.hit(t, 'spin', pr.owner, 'missile'); pr.life = 0; this.ev('explode', t); }
        }
        this.track.travel(pr, pr.v * dt, null, t && t.br);
      } else if (pr.type === 'bubble') {
        this.track.travel(pr, pr.v * dt);
        for (const o of this.racers) {
          if (o === pr.owner || o.finished) continue;
          if (Math.abs(this.rel(o, pr)) < 2.2 && Math.abs(o.d - pr.d) < 2.4) { this.hit(o, 'bubble', pr.owner); pr.life = 0; break; }
        }
      }
    }
    if (this.projectiles.length) this.projectiles = this.projectiles.filter(p => p.life > 0);
    for (const dr of this.drops) {
      dr.life -= dt; dr.t += dt;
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

  // ---------- 카트끼리 부딪힘
  // 부딪혀 앞뒤로 밀림: 결승선을 넘나들면 바퀴 수도 맞춤 (안 하면 한 바퀴를 두 번 세게 됨)
  shove(r, ds) {
    const s0 = r.s; this.track.travel(r, ds, r.turn);
    if (!r.br && ds > 0 && r.s < s0 - 9) this.crossLine(r, 1); else if (!r.br && ds < 0 && r.s > s0 + 9) this.crossLine(r, -1);
    r.prevS = r.s; r.progress = r.lap * this.L + r.s;
  }
  collide() {
    const rs = this.racers;
    for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) {
      const a = rs[i], b = rs[j];
      if (a.fx.fall > 0 || b.fx.fall > 0 || a.fly || b.fly) continue;
      if (Math.abs(a.y - b.y) > 1.6) continue;
      const ds = this.rel(b, a), dd = b.d - a.d;
      if (Math.abs(ds) > KART_LEN || Math.abs(dd) > HALF_W * 2) continue;
      const ps = KART_LEN - Math.abs(ds), pd = HALF_W * 2 - Math.abs(dd);
      const wa = b.weight / (a.weight + b.weight), wb = 1 - wa;
      const A = a.phys, B = b.phys;
      if (pd < ps) {
        const sg = Math.sign(dd) || 1;
        if (!a.isRemote) A.position.x -= sg * pd * wa; if (!b.isRemote) B.position.x += sg * pd * wb;
        const va = A.velocity.x, vb = B.velocity.x, imp = (va - vb) * sg;
        if (imp > 0) { if (!a.isRemote) A.velocity.x -= sg * imp * wa * 1.3; if (!b.isRemote) B.velocity.x += sg * imp * wb * 1.3; }
        if (!a.isRemote) A.velocity.x -= sg * 2.2 * wa; if (!b.isRemote) B.velocity.x += sg * 2.2 * wb;
      } else {
        const sg = Math.sign(ds) || 1;   // b 가 앞
        if (!a.isRemote) this.shove(a, -sg * ps * wa); if (!b.isRemote) this.shove(b, sg * ps * wb);
        const va = A.velocity.z, vb = B.velocity.z, imp = (va - vb) * sg;
        if (imp > 0) { if (!a.isRemote) A.velocity.z -= sg * imp * wa * 0.9; if (!b.isRemote) B.velocity.z += sg * imp * wb * 0.9; }
      }
      if ((Math.abs(A.speed - B.speed) > 6 || pd > 0.5) && this.time - (a.bumpT ?? -9) > 0.4) { a.bumpT = b.bumpT = this.time; a.events.push(['bump']); b.events.push(['bump']); }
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
    for (const b of this.track.branches) { const e = this.wrapDelta(b.sa, r.s), key = b.i + ':' + r.lap; if (e > 8 && e < 70 && ai.dec !== key && !(ai.road && ai.road !== b)) { ai.dec = key; ai.road = Math.random() < b.ai * (0.55 + 0.45 * r.skill) + 0.08 * (this.difficulty - 1) && !r.finished ? b : null; } }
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
      if (m.type === 'goo') { if (Math.abs(target - m.d) < m.hw + 1) target = m.d > 0 ? m.d - m.hw - 1.6 : m.d + m.hw + 1.6; continue; }
      const t = this.time + e / Math.max(12, v); moverAt(m, t); const c = m.d + m.cd, k = m.r + 1.7;
      if (m.type === 'gate') { target = m.l > 0.2 ? w * 0.5 : m.rr > 0.2 ? -w * 0.5 : target; continue; }
      if (m.type === 'spin') { continue; }
      if ((m.on || m.type === 'press' || m.type === 'geyser') && Math.abs(target - c) < k) target = c > 0 ? c - k : c + k;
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
    const go = this.aimRoad(r); if (go !== null) target = go;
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
    return { q: r.br ? r.br.i + 1 : 0, u: +r.bs.toFixed(2), s: +r.s.toFixed(2), d: +p.position.x.toFixed(2), y: +p.position.y.toFixed(2), h: +p.heading.toFixed(3), v: +p.forwardSpeed.toFixed(1), lap: r.lap,
      dr: p.drift.active ? p.drift.direction : 0, b: p.boost.nitroActive || p.boost.miniActive ? 1 : 0, fin: r.finished ? 1 : 0, ft: r.finishTime, dnf: r.dnf ? 1 : 0,
      fx: (fx.spin > 0 ? 1 : 0) | (fx.bubble > 0 ? 2 : 0) | (fx.shrink > 0 ? 4 : 0) | (fx.shield > 0 ? 8 : 0) | (fx.flip > 0 ? 16 : 0) | (p.boost.exceedActive ? 32 : 0) };
  }

  ev(type, r, v) { this.events.push([type, r, v]); }
}
