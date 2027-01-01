// 바이오 카트 X 물리 엔진 (아케이드 카트 레이싱 방식)
//
// 핵심 생각: 카트 "몸통 방향(heading)" 과 "실제로 미끄러져 가는 방향(속도)" 을 따로 둠.
//   - 보통 주행: 속도가 몸통 방향을 거의 바로 따라감 (접지력 큼) → 깔끔한 그립 주행
//   - 드리프트: 몸통이 안쪽으로 먼저 돌고, 속도는 천천히 따라옴 → 차가 비스듬히 미끄러짐
//       · 드리프트 키 + 방향키 로 시작 (진입 순간 몸통이 휙 꺾임)
//       · 드리프트 중 같은 방향키 = 더 깊고 빠르게 돎 / 손 떼면 완만 / 반대키(카운터) = 얕게
//       · 드리프트 키를 떼면 접지력이 점점 돌아오며 미끄러짐이 풀림 (반대키를 누르면 더 빨리 풀림)
//       · 미끄러지는 동안 속도가 조금씩 줄어듦 (각이 클수록 더)
//   - 순간 부스터: 드리프트가 끝나 차가 똑바로 서는 순간 가속키(↑)를 다시 누르면 짧게 가속
//       · 정확한 순간(±0.12초)이면 "완벽" → 더 길고 강함
//       · 터치 자동가속일 때는 드리프트 버튼을 다시 톡 누르면 같은 효과 (instantByDrift)
//   - 니트로(부스터 아이템/게이지), 패드, 스타트 부스터는 activateNitro 로 들어옴
//
// 좌표: x = 옆(오른쪽 +), z = 앞, heading 0 = +z, heading 이 늘면 오른쪽으로 돎.
// race.js 가 매 스텝 도로 곡률만큼 heading/velocity 를 돌려서 곡선 도로를 표현함.

export const DEFAULT_KART_CONFIG = Object.freeze({
  maxForwardSpeed: 42,
  maxBoostSpeed: 56,
  maxReverseSpeed: 10,

  acceleration: 23,
  reverseAcceleration: 12,
  serviceBrake: 34,
  coastDrag: 1.25,
  aeroDrag: 0.0009,
  overSpeedDecay: 1.15,       // 최고속도 넘으면 부드럽게 줄어드는 정도

  // 그립 주행 조향 (rad/s)
  steeringRateLow: 2.75,
  steeringRateHigh: 1.18,
  steeringSpeedReference: 42,
  lateralGrip: 10.5,          // 속도가 몸통을 따라가는 빠르기 (보통)
  gripScrub: 0.05,            // 그립 주행 중 미끄러짐 손실

  // 드리프트
  driftMinEntrySpeed: 10,
  driftKick: 0.26,            // 진입 순간 몸통 꺾임 (rad) — 누르는 즉시 휙 꺾임
  driftYawIn: 2.2,            // 드리프트 + 같은 방향키: 몸통 회전 (rad/s)
  driftYawNeutral: 1.2,       // 방향키 뗌
  driftYawCounter: -1.15,     // 반대 방향키 (몸통을 되돌려 얕게)
  driftLateralGrip: 2.5,      // 드리프트 중 속도가 몸통을 따라오는 빠르기 → 미끄럼 각 ≈ 몸통회전/이 값
  driftMaxAngle: 0.85,        // 최대 미끄럼 각 (rad ≈ 49°)
  driftSlipDrag: 0.27,        // 미끄럼으로 인한 감속 (× sin각 × 속도)
  driftThrottle: 0.32,         // 드리프트 중 가속 비율
  driftRecover: 5.0,          // 키 뗀 뒤 몸통이 펴지는 빠르기
  driftRecoverCounter: 8.0,   // 카운터 조향 시
  driftRecoverHold: 1.2,      // 계속 같은 방향키를 누를 때 (꼬리 길게)
  recoverGrip: 8.5,           // 펴지는 동안 접지력
  driftEndAngle: 0.07,        // 이 각보다 작아지면 드리프트 끝
  driftChargePerSecond: 34,
  driftChargeMax: 100,
  driftMinChargeForMiniBoost: 14,

  // 순간 부스터
  instantMinDrift: 0.32,      // 이 시간 이상 드리프트 해야 기회가 생김
  instantEarly: 0.22,         // 끝나기 전 미리 눌러도 되는 각 (rad)
  instantWindow: 0.34,        // 끝난 뒤 기회 시간 (s)
  instantPerfect: 0.14,       // 완벽 판정 (끝 순간 ± s)
  miniBoostDuration: 0.6,
  miniBoostPerfectDuration: 0.95,
  miniBoostAcceleration: 36,
  miniBoostSpeedBonus: 8,
  miniBoostPerfectBonus: 11,
  miniBoostKick: 2.2,         // 터지는 순간 앞으로 툭 밀림

  // 니트로
  nitroDuration: 2.2,
  nitroAcceleration: 34,
  nitroSpeedBonus: 13,
  nitroKick: 3.5,
  // 익시드: 게이지를 꽉 채워 켜는 큰 부스터 (최고 속도·가속이 몇 초 동안 올라감)
  exceedDuration: 5,
  exceedAcceleration: 14,
  exceedSpeedBonus: 6,
  boostRearmDelay: 0.12,

  // 공중
  gravity: 27,
  jumpImpulse: 0,
  airSteeringMultiplier: 0.45,
  airLateralGrip: 0.25,

  // 수치 · 충돌
  fixedStep: 1 / 120,
  maxFrameDelta: 0.05,
  wallRestitution: 0.3,
  wallFriction: 0.36,         // 벽에 긁히는 마찰 계수: 세게(직각에 가깝게) 박을수록 앞으로 가는 속도도 많이 잃음
});

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const wrapA = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

function normalizeInput(input = {}) {
  return {
    throttle: !!input.throttle, brake: !!input.brake, left: !!input.left, right: !!input.right,
    drift: !!input.drift, boost: !!input.boost, jump: !!input.jump,
  };
}

export class BioKartPhysics {
  constructor(config = {}) {
    this.config = { ...DEFAULT_KART_CONFIG, ...config };
    this.instantByDrift = false;   // 터치 자동가속: 드리프트 버튼 톡 = 순간 부스터
    this.reset();
  }

  reset(position = { x: 0, y: 0, z: 0 }, heading = 0) {
    this.position = { x: position.x || 0, y: position.y || 0, z: position.z || 0 };
    this.velocity = { x: 0, y: 0, z: 0 };
    this.heading = heading;
    this.verticalVelocity = 0;
    // phase: 'hold'(드리프트 키 누름) | 'recover'(뗀 뒤 펴지는 중)
    this.drift = { active: false, direction: 0, charge: 0, angle: 0, time: 0, phase: '', entryTime: 0, releaseReady: false };
    // inst: 순간 부스터 기회 (ready = 지금 누르면 됨, endT = 드리프트 끝난 뒤 지난 시간)
    this.boost = { nitroTime: 0, miniTime: 0, exceedTime: 0, exceedActive: false, rearmTime: 0, nitroActive: false, miniActive: false, miniBonus: 0,
      instReady: false, instT: 0, instEnded: false, lastInstant: '' };
    this.airborne = false;
    this.grounded = true;
    this.land = 0;                 // 착지 충격 0~1 (곧 사라짐): 카트가 눌리는 모양 · 소리 크기에 씀
    this.surface = { grip: 1, acceleration: 1, speedLimit: Infinity };
    this.controls = normalizeInput();
    this.previousInput = normalizeInput();
    this.state = 'idle';
    this.elapsed = 0;
    this.accumulator = 0;
    this.lastEvents = [];
  }

  setSurface({ grip = 1, acceleration = 1, speedLimit = Infinity } = {}) {
    this.surface.grip = clamp(grip, 0.12, 1.8);
    this.surface.acceleration = clamp(acceleration, 0.2, 1.8);
    this.surface.speedLimit = speedLimit > 0 ? speedLimit : Infinity;
  }

  get forward() { return { x: Math.sin(this.heading), z: Math.cos(this.heading) }; }
  get right() { return { x: Math.cos(this.heading), z: -Math.sin(this.heading) }; }
  get forwardSpeed() { const f = this.forward; return this.velocity.x * f.x + this.velocity.z * f.z; }
  get lateralSpeed() { const r = this.right; return this.velocity.x * r.x + this.velocity.z * r.z; }
  get speed() { return Math.hypot(this.velocity.x, this.velocity.z); }
  get moveHeading() { return this.speed > 0.5 ? Math.atan2(this.velocity.x, this.velocity.z) : this.heading; }
  get speedKphLike() { return this.speed * 4.6; }

  step(input, dt) {
    const c = this.config;
    const i = normalizeInput(input);
    dt = clamp(dt, 0, c.maxFrameDelta);
    if (dt <= 0) return this;
    this.lastEvents = [];
    this.elapsed += dt;
    this._timers(dt);
    this._drift(i, dt);
    this._instant(i, dt);
    this._steer(i, dt);
    this._longitudinal(i, dt);
    this._grip(dt);
    this._integrate(dt);
    if (this.land > 0) this.land = this.land < 0.01 ? 0 : this.land * Math.exp(-6 * dt);
    this._updateState();
    this.previousInput = i;
    this.controls = i;
    return this;
  }

  update(input, frameDt) {
    const fixed = this.config.fixedStep;
    this.accumulator += clamp(frameDt, 0, this.config.maxFrameDelta);
    let steps = 0;
    while (this.accumulator >= fixed && steps < 8) { this.step(input, fixed); this.accumulator -= fixed; steps++; }
    if (steps === 8) this.accumulator = 0;
    return this;
  }

  // 몸통과 속도 사이 각 (+ = 몸통이 오른쪽)
  get slip() {
    const sp = this.speed;
    if (sp < 0.8) return 0;
    return wrapA(this.heading - Math.atan2(this.velocity.x, this.velocity.z));
  }

  _timers(dt) {
    const b = this.boost;
    b.nitroTime = Math.max(0, b.nitroTime - dt);
    b.miniTime = Math.max(0, b.miniTime - dt);
    b.rearmTime = Math.max(0, b.rearmTime - dt);
    b.nitroActive = b.nitroTime > 0;
    b.exceedTime = Math.max(0, (b.exceedTime || 0) - dt);
    b.exceedActive = b.exceedTime > 0;
    b.miniActive = b.miniTime > 0;
  }

  _drift(i, dt) {
    const c = this.config, d = this.drift;
    const steer = (i.right ? 1 : 0) - (i.left ? 1 : 0);
    const v = this.forwardSpeed;
    // 시작
    if (i.drift && steer !== 0 && v > c.driftMinEntrySpeed && this.grounded && (!d.active || d.phase === 'recover')) {
      // 반대 방향으로 이어 드리프트(연속 드리프트)도 허용
      if (!d.active || steer !== d.direction || d.phase === 'recover') {
        const chained = d.active;
        d.active = true; d.direction = steer; d.phase = 'hold';
        if (!chained) { d.charge = 0; d.time = 0; }
        d.entryTime = this.elapsed;
        this.heading += steer * c.driftKick;
        this.boost.instReady = false; this.boost.instEnded = false;
        this.lastEvents.push('drift-start');
      }
    }
    if (!d.active) { d.angle = this.slip; return; }
    d.time += dt;
    const slip = this.slip;
    d.angle = slip;
    if (d.phase === 'hold' && (!i.drift || !this.grounded && d.time > 0.6)) d.phase = 'recover';
    // 공중에서는 유지만
    const align = steer * d.direction;
    if (d.phase === 'hold') {
      d.charge = clamp(d.charge + c.driftChargePerSecond * clamp(v / 28, 0.4, 1.4) * (align > 0 ? 1 : align < 0 ? 0.6 : 0.8) * dt, 0, c.driftChargeMax);
      if (d.charge >= c.driftMinChargeForMiniBoost) d.releaseReady = true;
    }
    // 끝: 펴짐 / 너무 느려짐
    if (d.phase === 'recover' && Math.abs(slip) < c.driftEndAngle) this._endDrift(true);
    else if (v < 5) this._endDrift(false);
    else if (d.phase === 'recover' && d.time > 6) this._endDrift(false);
  }

  _endDrift(clean) {
    const d = this.drift, b = this.boost;
    const ok = clean && d.time >= this.config.instantMinDrift;
    d.active = false; d.phase = ''; d.releaseReady = false;
    if (ok) { b.instReady = true; b.instEnded = true; b.instT = 0; }
    this.lastEvents.push('drift-end');
  }

  _instant(i, dt) {
    const c = this.config, b = this.boost, d = this.drift;
    // 펴지는 중 각이 충분히 작아지면 미리 기회 열림
    const early = d.active && d.phase === 'recover' && d.time >= c.instantMinDrift && Math.abs(this.slip) < c.instantEarly;
    if (b.instEnded) { b.instT += dt; if (b.instT > c.instantWindow) { b.instReady = false; b.instEnded = false; } }
    const open = early || (b.instReady && b.instEnded);
    const pressed = (i.throttle && !this.previousInput.throttle) || (this.instantByDrift && i.drift && !this.previousInput.drift);
    if (open && pressed && this.grounded) {
      // 완벽: 끝나기 직전 짧은 순간 또는 끝난 직후 instantPerfect 안
      let perfect;
      if (early) perfect = Math.log(Math.max(1, Math.abs(this.slip) / c.driftEndAngle)) / c.driftRecover < c.instantPerfect;
      else perfect = b.instT < c.instantPerfect;
      if (early) this._endDrift(false);
      b.instReady = false; b.instEnded = false;
      this.activateMiniBoost(perfect);
    }
  }

  _steer(i, dt) {
    const c = this.config, d = this.drift;
    const steer = (i.right ? 1 : 0) - (i.left ? 1 : 0);
    const air = this.airborne ? c.airSteeringMultiplier : 1;
    if (d.active) {
      const slip = this.slip, dir = d.direction, align = steer * dir;
      if (d.phase === 'hold') {
        let yaw = align > 0 ? c.driftYawIn : align < 0 ? c.driftYawCounter : c.driftYawNeutral;
        if (yaw < 0 && slip * dir < 0.12) yaw = 0;          // 카운터로 다 폈으면 그 이상 돌지 않음
        this.heading += dir * yaw * air * dt;
        // 너무 깊어지면 더 돌지 않음
        const over = slip * dir - c.driftMaxAngle;
        if (over > 0) this.heading -= dir * over;
      } else {
        // 펴지는 중: 몸통이 진행 방향으로 돌아옴
        // + 보통 조향도 됨 (펴지는 중에도 커브를 계속 탈 수 있게)
        const rate = align < 0 ? c.driftRecoverCounter : align > 0 ? c.driftRecoverHold : c.driftRecover;
        this.heading -= slip * (1 - Math.exp(-rate * dt));
        this.heading += steer * this._gripRate() * air * dt;
      }
      return;
    }
    if (!steer) return;
    const rate = this._gripRate();
    const back = this.forwardSpeed < -0.5 ? -1 : 1;     // 후진은 반대로
    this.heading += steer * rate * air * back * dt;
  }

  _gripRate() {
    const c = this.config, s01 = clamp(Math.abs(this.forwardSpeed) / c.steeringSpeedReference, 0, 1);
    return c.steeringRateLow + (c.steeringRateHigh - c.steeringRateLow) * s01;
  }

  _longitudinal(i, dt) {
    const c = this.config, b = this.boost, d = this.drift;
    const sp = this.speed;
    const fwd = this.forwardSpeed;
    // 진행 방향 기준 속력 (후진이면 음수)
    let v = fwd >= 0 ? sp : -sp;
    const slip = this.slip, cs = Math.cos(slip);
    if (i.throttle && !i.brake) {
      let a = c.acceleration * this.surface.acceleration;
      if (d.active && d.phase === 'hold') a *= c.driftThrottle;
      else if (d.active) a *= 0.6;
      if (b.nitroActive) a += c.nitroAcceleration;
      if (b.miniActive) a += c.miniBoostAcceleration;
      if (b.exceedActive) a += c.exceedAcceleration;
      // 저속에서 더 힘있게 (카트 출발 느낌)
      if (v < 15) a *= 1.25;
      v += a * Math.max(0.3, v < 0 ? -cs : cs) * dt;      // 뒤로 밀리는 중에도 바퀴가 제 힘으로 붙잡음
    } else if (i.brake) {
      if (v > 0.25) v = Math.max(0, v - c.serviceBrake * dt);
      else v = Math.max(-c.maxReverseSpeed, v - c.reverseAcceleration * dt);
    } else {
      const drag = c.coastDrag + c.aeroDrag * v * v;
      v = v > 0 ? Math.max(0, v - drag * dt) : Math.min(0, v + drag * dt);
    }
    // 부스터는 가속키 없이도 밀어줌 (조금)
    if (!i.throttle && (b.nitroActive || b.miniActive) && v > 0) v += (b.nitroActive ? c.nitroAcceleration : c.miniBoostAcceleration) * 0.6 * dt;
    // 미끄럼 감속
    if (!this.airborne) {
      const sl = Math.abs(Math.sin(slip));
      const k = d.active ? c.driftSlipDrag : c.gripScrub * 4;
      v -= Math.sign(v) * Math.min(Math.abs(v), k * sl * Math.abs(v) * dt);
    }
    // 최고 속도 (넘으면 부드럽게)
    let limit = c.maxForwardSpeed;
    if (b.nitroActive) limit += c.nitroSpeedBonus;
    if (b.miniActive) limit += b.miniBonus || c.miniBoostSpeedBonus;
    if (b.exceedActive) limit += c.exceedSpeedBonus;
    limit = Math.min(limit, this.surface.speedLimit, c.maxBoostSpeed + 8 + (b.exceedActive ? c.exceedSpeedBonus : 0));
    if (v > limit) {
      const vb = fwd >= 0 ? sp : -sp;     // 이번 스텝 전 속력
      v = vb > limit ? Math.min(v, limit + (vb - limit) * Math.exp(-c.overSpeedDecay * dt)) : limit;
    }
    if (v < -c.maxReverseSpeed) v = -c.maxReverseSpeed;
    // 방향 유지하며 크기만 바꿈 (0 을 지나면 몸통 방향 기준으로 다시)
    const v0 = fwd >= 0 ? 1 : -1;
    if (sp < 0.8 || Math.sign(v) !== v0) { this.velocity.x = Math.sin(this.heading) * v; this.velocity.z = Math.cos(this.heading) * v; }
    else { const k = Math.abs(v) / sp; this.velocity.x *= k; this.velocity.z *= k; }
  }

  // 속도 방향이 몸통 방향을 따라감 (크기는 거의 유지)
  _grip(dt) {
    const c = this.config, d = this.drift;
    const sp = this.speed;
    if (sp < 0.8) return;
    let k;
    if (this.airborne) k = c.airLateralGrip;
    else if (d.active) k = d.phase === 'hold' ? c.driftLateralGrip : c.recoverGrip;
    else k = c.lateralGrip;
    k *= this.surface.grip;
    // 후진: 반대 방향 기준
    let target = this.heading;
    if (this.forwardSpeed < -0.5) target = wrapA(this.heading + Math.PI);
    const mv = Math.atan2(this.velocity.x, this.velocity.z);
    const err = wrapA(target - mv);
    const turn = err * (1 - Math.exp(-k * dt));
    const nm = mv + turn;
    this.velocity.x = Math.sin(nm) * sp; this.velocity.z = Math.cos(nm) * sp;
  }

  _integrate(dt) {
    this.position.x += this.velocity.x * dt;
    this.position.z += this.velocity.z * dt;
    if (this.airborne) {
      this.verticalVelocity -= this.config.gravity * dt;
      this.position.y += this.verticalVelocity * dt;
      if (!this.extGround) this.touch(0);
    }
  }
  // 공중으로: up = 세로 속도(m/s, 위 +). 그 뒤로는 중력만 받는 포물선
  launch(up) { this.airborne = true; this.grounded = false; this.verticalVelocity = up; }
  // 바닥에 닿았으면 착지. slope = 바닥이 오르내리는 빠르기(m/s) → 내리막에 내려앉으면 충격이 작음
  touch(slope = 0) {
    if (!this.airborne || this.position.y > 0) return false;
    const hit = slope - this.verticalVelocity; if (hit < 0) return false;
    this.position.y = 0; this.verticalVelocity = 0;
    this.airborne = false; this.grounded = true;
    this.land = Math.max(this.land, Math.min(1, hit / 16));
    this.lastEvents.push('land');
    return true;
  }
  // 옆으로 a(m/s²) 만큼 끌림 (기울어진 길 · 하프파이프의 중력). 달리는 중이면 차 머리도 함께 돌아가 핸들을 덜 꺾어도 됨
  pull(a, dt) {
    const dv = a * dt, s = this.speed; this.velocity.x += dv;
    if (s > 2) this.heading += dv * Math.cos(this.moveHeading) / Math.max(7, s) * (this.forwardSpeed < 0 ? -1 : 1);
  }

  _updateState() {
    if (this.airborne) this.state = 'airborne';
    else if (this.drift.active) this.state = 'drift';
    else if (this.boost.nitroActive || this.boost.miniActive) this.state = 'boost';
    else if (this.speed < 0.25) this.state = 'idle';
    else this.state = 'driving';
  }

  // 부스터가 터지는 순간 바로 튀어 나가는 힘 (달리던 방향으로)
  _kick(v) { const s = this.speed; if (s < 1 || this.forwardSpeed < 0) return; const k = Math.min(v, Math.max(0, this.config.maxBoostSpeed - s)) / s; this.velocity.x += this.velocity.x * k; this.velocity.z += this.velocity.z * k; }
  activateExceed(duration = this.config.exceedDuration) {
    this.boost.exceedTime = duration; this.boost.exceedActive = true;
    this.lastEvents.push('exceed');
  }
// 도로 틀이 a 만큼 돌았을 때 방향·속도도 같이 돌림 (갈림길을 드나들 때)
  turnFrame(a) {
    const c = Math.cos(a), s = Math.sin(a), vx = this.velocity.x, vz = this.velocity.z;
    this.velocity.x = vx * c + vz * s; this.velocity.z = -vx * s + vz * c; this.heading += a;
  }
    activateNitro(duration = this.config.nitroDuration) {
    if (!this.boost.nitroActive) this._kick(this.config.nitroKick);
    this.boost.nitroTime = Math.max(this.boost.nitroTime, duration);
    this.boost.rearmTime = this.config.boostRearmDelay;
    this.lastEvents.push('nitro');
  }

  // 순간 부스터 (perfect = 완벽 타이밍)
  activateMiniBoost(perfect = false) {
    const c = this.config;
    this._kick(perfect ? c.miniBoostKick * 1.5 : c.miniBoostKick);
    this.boost.miniTime = Math.max(this.boost.miniTime, perfect ? c.miniBoostPerfectDuration : c.miniBoostDuration);
    this.boost.miniBonus = perfect ? c.miniBoostPerfectBonus : c.miniBoostSpeedBonus;
    this.boost.rearmTime = c.boostRearmDelay;
    this.boost.lastInstant = perfect ? 'perfect' : 'good';
    this.drift.charge = 0;
    this.lastEvents.push('mini-boost');
  }

  // 벽 반응: 노멀은 벽 → 도로 쪽
  resolveWallCollision(normalX, normalZ, penetration = 0) {
    const nLen = Math.hypot(normalX, normalZ) || 1, nx = normalX / nLen, nz = normalZ / nLen;
    const vn = this.velocity.x * nx + this.velocity.z * nz;
    if (vn < 0) {
      const e = this.config.wallRestitution;
      this.velocity.x -= (1 + e) * vn * nx; this.velocity.z -= (1 + e) * vn * nz;
      // 마찰로 잃는 속도는 벽에 눌린 힘에 비례 (쿨롱 마찰): 비스듬히 스치면 조금, 정면으로 박으면 많이
      const tx = -nz, tz = nx, vt = this.velocity.x * tx + this.velocity.z * tz, lose = Math.sign(vt) * Math.min(Math.abs(vt), this.config.wallFriction * (1 + e) * -vn);
      this.velocity.x -= lose * tx; this.velocity.z -= lose * tz;
    }
    this.position.x += nx * penetration; this.position.z += nz * penetration;
    // 벽에 박으면 드리프트 풀림
    if (this.drift.active && vn < -3) { this.drift.active = false; this.drift.phase = ''; this.boost.instReady = false; this.lastEvents.push('drift-end'); }
    this.lastEvents.push('wall-hit');
  }

  getState() {
    return {
      position: { ...this.position }, velocity: { ...this.velocity }, heading: this.heading,
      speed: this.speed, forwardSpeed: this.forwardSpeed, lateralSpeed: this.lateralSpeed,
      drift: { ...this.drift, angleDegrees: this.drift.angle * 180 / Math.PI },
      boost: { ...this.boost }, airborne: this.airborne, grounded: this.grounded, state: this.state, events: [...this.lastEvents],
    };
  }
}
