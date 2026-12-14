/**
 * BIO KART — High-level arcade kart physics core
 * Stage 1: acceleration, steering, drift, mini-boost, nitro, grip, jump.
 *
 * Coordinate convention:
 *   world +X = right, world +Z = forward
 *   heading = 0 faces +Z; positive heading rotates toward +X
 *
 * This is an original, tunable arcade model inspired by kart-racing feel.
 * It is not source code or a parameter dump from KartRider.
 */

export const DEFAULT_KART_CONFIG = Object.freeze({
  // Speed is measured in world units per second.
  maxForwardSpeed: 42,
  maxBoostSpeed: 54,
  maxReverseSpeed: 10,

  acceleration: 23,
  reverseAcceleration: 12,
  serviceBrake: 34,
  coastDrag: 1.25,
  aeroDrag: 0.0009,

  // Steering is speed-sensitive. Values are radians / second at full input.
  steeringRateLow: 2.75,
  steeringRateHigh: 1.12,
  steeringSpeedReference: 42,
  counterSteerMultiplier: 0.78,

  // Velocity response.
  lateralGrip: 10.5,
  driftLateralGrip: 2.0,
  airLateralGrip: 0.18,
  forwardGrip: 5.5,
  driftForwardGrip: 1.0,
  driftEntryImpulse: 2.8,

  // Drift state / charge.
  driftMinEntrySpeed: 8,
  driftChargePerSecond: 34,
  driftChargeMax: 100,
  driftMinChargeForMiniBoost: 28,
  driftMinAngle: 0.10,
  driftMaxAngle: 0.82,
  driftExitRecovery: 7.5,
  driftYawAssist: 0.42,

  // Boosts.
  nitroDuration: 1.65,
  nitroAcceleration: 29,
  nitroSpeedBonus: 12,
  miniBoostDuration: 0.72,
  miniBoostAcceleration: 18,
  miniBoostSpeedBonus: 6,
  boostRearmDelay: 0.12,

  // Jump / air.
  gravity: 25,
  jumpImpulse: 9.2,
  airSteeringMultiplier: 0.48,
  landingRecovery: 0.16,

  // Numerical / collision defaults.
  fixedStep: 1 / 120,
  maxFrameDelta: 0.05,
  wallRestitution: 0.18,
  wallFriction: 0.72,
});

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const expApproach = (current, target, rate, dt) =>
  target + (current - target) * Math.exp(-rate * dt);

function normalizeInput(input = {}) {
  return {
    throttle: !!input.throttle,
    brake: !!input.brake,
    left: !!input.left,
    right: !!input.right,
    drift: !!input.drift,
    boost: !!input.boost,
    jump: !!input.jump,
  };
}

export class BioKartPhysics {
  constructor(config = {}) {
    this.config = { ...DEFAULT_KART_CONFIG, ...config };
    this.reset();
  }

  reset(position = { x: 0, y: 0, z: 0 }, heading = 0) {
    this.position = { x: position.x || 0, y: position.y || 0, z: position.z || 0 };
    this.velocity = { x: 0, y: 0, z: 0 };
    this.heading = heading;
    this.verticalVelocity = 0;

    this.drift = {
      active: false,
      direction: 0,
      charge: 0,
      angle: 0,
      entryTime: 0,
      releaseReady: false,
    };

    this.boost = {
      nitroTime: 0,
      miniTime: 0,
      rearmTime: 0,
      nitroActive: false,
      miniActive: false,
    };

    this.airborne = false;
    this.grounded = true;
    this.surface = { grip: 1, acceleration: 1, speedLimit: Infinity };
    this.controls = normalizeInput();
    this.previousInput = normalizeInput();
    this.state = "idle";
    this.elapsed = 0;
    this.accumulator = 0;
    this.lastEvents = [];
  }

  setSurface({ grip = 1, acceleration = 1, speedLimit = Infinity } = {}) {
    this.surface.grip = clamp(grip, 0.12, 1.8);
    this.surface.acceleration = clamp(acceleration, 0.2, 1.8);
    this.surface.speedLimit = speedLimit > 0 ? speedLimit : Infinity;
  }

  get forward() {
    return { x: Math.sin(this.heading), z: Math.cos(this.heading) };
  }

  get right() {
    return { x: Math.cos(this.heading), z: -Math.sin(this.heading) };
  }

  get forwardSpeed() {
    const f = this.forward;
    return this.velocity.x * f.x + this.velocity.z * f.z;
  }

  get lateralSpeed() {
    const r = this.right;
    return this.velocity.x * r.x + this.velocity.z * r.z;
  }

  get speed() {
    return Math.hypot(this.velocity.x, this.velocity.z);
  }

  get speedKphLike() {
    // Convenient display scale; tune the conversion for your track units.
    return this.speed * 3.6;
  }

  step(input, dt) {
    const c = this.config;
    const i = normalizeInput(input);
    dt = clamp(dt, 0, c.maxFrameDelta);
    if (dt <= 0) return this.getState();

    this.lastEvents = [];
    this.elapsed += dt;

    this._updateBoostTimers(dt);
    this._handleJump(i);
    this._updateDriftState(i, dt);
    this._applyLongitudinalForces(i, dt);
    this._applySteering(i, dt);
    this._applyLateralGrip(dt);
    this._integrate(dt);
    this._updateState();

    this.previousInput = i;
    this.controls = i;
    return this.getState();
  }

  /**
   * Accumulator wrapper for render loops. Call once per rendered frame.
   * The physics itself advances at a fixed timestep for stable handling.
   */
  update(input, frameDt) {
    const fixed = this.config.fixedStep;
    this.accumulator += clamp(frameDt, 0, this.config.maxFrameDelta);
    let steps = 0;
    while (this.accumulator >= fixed && steps < 8) {
      this.step(input, fixed);
      this.accumulator -= fixed;
      steps++;
    }
    if (steps === 8) this.accumulator = 0;
    return this.getState();
  }

  _updateBoostTimers(dt) {
    const b = this.boost;
    b.nitroTime = Math.max(0, b.nitroTime - dt);
    b.miniTime = Math.max(0, b.miniTime - dt);
    b.rearmTime = Math.max(0, b.rearmTime - dt);
    b.nitroActive = b.nitroTime > 0;
    b.miniActive = b.miniTime > 0;
  }

  _handleJump(i) {
    const pressed = i.jump && !this.previousInput.jump;
    if (pressed && this.grounded) {
      this.verticalVelocity = this.config.jumpImpulse;
      this.airborne = true;
      this.grounded = false;
      this.lastEvents.push("jump");
    }
  }

  _updateDriftState(i, dt) {
    const c = this.config;
    const steer = (i.right ? 1 : 0) - (i.left ? 1 : 0);
    const forwardSpeed = this.forwardSpeed;
    const driftPressed = i.drift;

    if (!this.drift.active &&
        driftPressed &&
        steer !== 0 &&
        forwardSpeed > c.driftMinEntrySpeed &&
        this.grounded) {
      this.drift.active = true;
      this.drift.direction = steer;
      this.drift.charge = 0;
      this.drift.entryTime = this.elapsed;
      this.drift.releaseReady = false;

      // A small lateral kick makes the rear step outward on entry.
      const r = this.right;
      this.velocity.x += r.x * steer * c.driftEntryImpulse;
      this.velocity.z += r.z * steer * c.driftEntryImpulse;
      this.lastEvents.push("drift-start");
    }

    if (!this.drift.active) return;

    // Let go of the drift key to exit and cash out the charge.
    if (!driftPressed) {
      const charge = this.drift.charge;
      this.drift.active = false;
      this.drift.releaseReady = false;
      if (charge >= c.driftMinChargeForMiniBoost &&
          this.boost.rearmTime <= 0) {
        this.activateMiniBoost();
      } else {
        this.lastEvents.push("drift-end");
      }
      return;
    }

    // Steering the opposite way is counter-steer, not a new drift direction.
    const alignment = steer === 0 ? 0 : steer * this.drift.direction;
    const chargeFactor = clamp(forwardSpeed / 28, 0.45, 1.35);
    const steeringFactor = steer === 0 ? 0.55 : (alignment < 0 ? 0.7 : 1);
    this.drift.charge = clamp(
      this.drift.charge +
      c.driftChargePerSecond * chargeFactor * steeringFactor * dt,
      0,
      c.driftChargeMax
    );

    if (this.drift.charge >= c.driftMinChargeForMiniBoost) {
      this.drift.releaseReady = true;
    }
  }

  _applyLongitudinalForces(i, dt) {
    const c = this.config;
    let v = this.forwardSpeed;
    const boostActive = this.boost.nitroActive || this.boost.miniActive;

    if (i.throttle) {
      let accel = c.acceleration * this.surface.acceleration;
      if (this.boost.nitroActive) accel += c.nitroAcceleration;
      if (this.boost.miniActive) accel += c.miniBoostAcceleration;
      v += accel * dt;
    } else if (i.brake) {
      if (v > 0.25) v = Math.max(0, v - c.serviceBrake * dt);
      else v = Math.max(-c.maxReverseSpeed, v - c.reverseAcceleration * dt);
    } else {
      const drag = c.coastDrag + c.aeroDrag * v * v;
      v = expApproach(v, 0, drag, dt);
    }

    let limit = c.maxForwardSpeed;
    if (this.boost.nitroActive) limit += c.nitroSpeedBonus;
    if (this.boost.miniActive) limit += c.miniBoostSpeedBonus;
    limit = Math.min(limit, this.surface.speedLimit);

    v = clamp(v, -c.maxReverseSpeed, limit);

    const f = this.forward;
    const lateral = this.lateralSpeed;
    this.velocity.x = f.x * v + this.right.x * lateral;
    this.velocity.z = f.z * v + this.right.z * lateral;
  }

  _applySteering(i, dt) {
    const c = this.config;
    const steer = (i.right ? 1 : 0) - (i.left ? 1 : 0);
    if (!steer) return;

    const speed01 = clamp(Math.abs(this.forwardSpeed) / c.steeringSpeedReference, 0, 1);
    const steeringRate = c.steeringRateLow +
      (c.steeringRateHigh - c.steeringRateLow) * speed01;

    let multiplier = this.airborne ? c.airSteeringMultiplier : 1;

    if (this.drift.active) {
      const opposite = steer * this.drift.direction < 0;
      multiplier *= opposite ? c.counterSteerMultiplier : 1;
      const driftAssist = c.driftYawAssist * this.drift.direction;
      this.heading += (steer * steeringRate + driftAssist) * multiplier * dt;
    } else {
      this.heading += steer * steeringRate * multiplier * dt;
    }
  }

  _applyLateralGrip(dt) {
    const c = this.config;
    const r = this.right;
    const lateral = this.lateralSpeed;
    const gripBase = this.airborne
      ? c.airLateralGrip
      : (this.drift.active ? c.driftLateralGrip : c.lateralGrip);
    const grip = gripBase * this.surface.grip;

    const dampedLateral = lateral * Math.exp(-grip * dt);
    const delta = dampedLateral - lateral;
    this.velocity.x += r.x * delta;
    this.velocity.z += r.z * delta;

    // Drift angle is diagnostic and useful for visual chassis animation.
    const f = this.forward;
    const forward = this.velocity.x * f.x + this.velocity.z * f.z;
    const side = this.velocity.x * r.x + this.velocity.z * r.z;
    this.drift.angle = Math.atan2(side, Math.max(0.5, Math.abs(forward)));
  }

  _integrate(dt) {
    this.position.x += this.velocity.x * dt;
    this.position.z += this.velocity.z * dt;

    if (this.airborne) {
      this.verticalVelocity -= this.config.gravity * dt;
      this.position.y += this.verticalVelocity * dt;
      if (this.position.y <= 0) {
        this.position.y = 0;
        this.verticalVelocity = 0;
        this.airborne = false;
        this.grounded = true;
        this.lastEvents.push("land");
      }
    }
  }

  _updateState() {
    if (this.airborne) this.state = "airborne";
    else if (this.drift.active) this.state = "drift";
    else if (this.boost.nitroActive || this.boost.miniActive) this.state = "boost";
    else if (this.speed < 0.25) this.state = "idle";
    else this.state = "driving";
  }

  activateNitro(duration = this.config.nitroDuration) {
    this.boost.nitroTime = Math.max(this.boost.nitroTime, duration);
    this.boost.rearmTime = this.config.boostRearmDelay;
    this.lastEvents.push("nitro");
  }

  activateMiniBoost() {
    this.boost.miniTime = Math.max(
      this.boost.miniTime,
      this.config.miniBoostDuration
    );
    this.boost.rearmTime = this.config.boostRearmDelay;
    this.drift.charge = 0;
    this.lastEvents.push("mini-boost");
  }

  /**
   * Basic arcade wall response. Supply a normalized wall normal pointing
   * from the wall into the drivable area. Full track collision belongs
   * in the track/collision layer, not in the kart's core physics.
   */
  resolveWallCollision(normalX, normalZ, penetration = 0) {
    const nLen = Math.hypot(normalX, normalZ) || 1;
    const nx = normalX / nLen;
    const nz = normalZ / nLen;
    const vn = this.velocity.x * nx + this.velocity.z * nz;

    if (vn < 0) {
      const e = this.config.wallRestitution;
      this.velocity.x -= (1 + e) * vn * nx;
      this.velocity.z -= (1 + e) * vn * nz;

      const tangentX = -nz;
      const tangentZ = nx;
      const vt = this.velocity.x * tangentX + this.velocity.z * tangentZ;
      this.velocity.x -= vt * (1 - this.config.wallFriction) * tangentX;
      this.velocity.z -= vt * (1 - this.config.wallFriction) * tangentZ;
    }

    this.position.x += nx * penetration;
    this.position.z += nz * penetration;
    this.lastEvents.push("wall-hit");
  }

  getState() {
    return {
      position: { ...this.position },
      velocity: { ...this.velocity },
      heading: this.heading,
      speed: this.speed,
      forwardSpeed: this.forwardSpeed,
      lateralSpeed: this.lateralSpeed,
      drift: {
        ...this.drift,
        angleDegrees: this.drift.angle * 180 / Math.PI,
      },
      boost: { ...this.boost },
      airborne: this.airborne,
      grounded: this.grounded,
      state: this.state,
      events: [...this.lastEvents],
    };
  }
}
