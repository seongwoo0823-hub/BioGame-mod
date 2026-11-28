// 에피토프: 캐릭터(플레이어·적·보스·NPC) · 전투 판정 · 적 AI · 투사체 · 범위 공격 · 입자
import * as THREE from 'three';
import { buildRig, lookPlayer, lookById, weaponMesh, enemyWeapon, shieldMesh, Animator, POSE, locoPose, twoHand } from './rig.js';
import { WEAPONS, SHIELDS, ARMOR, ENEMIES, BOSSES, GRADE, statBonus } from './data.js';
import { Kit, meshOf, toon } from '../bio-egg/models.js';

const rnd = Math.random, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const angDiff = (a, b) => ((a - b + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
export const GRAV = 22;

// ---------------------------------------------------------------- 동작 정의
// pose: 자세 이름 앞부분(_w 준비, _h 판정), w 준비 시간, h 판정 시간, r 회복, range, arc(도), dmg 배율, st 스태미나, root 앞으로 이동
const M = (pose, w, h, r, range, arc, dmg, o = {}) => ({ pose, w, h, r, range, arc, dmg, ...o });
export const MOVES = {
  dagger: { light: [M('thrust', 0.1, 0.08, 0.2, 1.7, 40, 0.85, { st: 12, root: 0.4 }), M('slashR', 0.1, 0.1, 0.22, 1.7, 100, 0.9, { st: 12 })], heavy: M('thrust', 0.28, 0.1, 0.35, 1.9, 40, 1.5, { st: 22, root: 0.8 }), crit: 4.2 },
  sword: { light: [M('slashR', 0.16, 0.12, 0.3, 2.3, 110, 1, { st: 18, root: 0.35 }), M('slashL', 0.14, 0.12, 0.3, 2.3, 110, 1, { st: 18, root: 0.35 })], heavy: M('over', 0.4, 0.12, 0.45, 2.4, 60, 1.55, { st: 30, root: 0.6, armor: 1 }), crit: 3 },
  greatsword: { light: [M('slashR', 0.3, 0.16, 0.45, 2.9, 130, 1, { st: 26, root: 0.4, two: 1, armor: 1 }), M('slashL', 0.28, 0.16, 0.45, 2.9, 130, 1, { st: 26, root: 0.4, two: 1, armor: 1 })], heavy: M('over', 0.6, 0.16, 0.6, 3, 60, 1.6, { st: 38, root: 0.7, two: 1, armor: 1 }), crit: 2.6 },
  ultra: { light: [M('over', 0.55, 0.16, 0.6, 3.2, 60, 1, { st: 34, root: 0.5, two: 1, armor: 1 }), M('sweep', 0.5, 0.2, 0.6, 3.3, 200, 0.95, { st: 34, two: 1, armor: 1 })], heavy: M('over', 0.85, 0.18, 0.7, 3.3, 70, 1.65, { st: 46, root: 0.8, two: 1, armor: 1, shock: 2.6 }), crit: 2.2 },
  curved: { light: [M('slashR', 0.12, 0.1, 0.24, 2.1, 120, 0.9, { st: 15, root: 0.3 }), M('slashL', 0.11, 0.1, 0.24, 2.1, 120, 0.9, { st: 15, root: 0.3 }), M('slashR', 0.11, 0.1, 0.26, 2.1, 120, 0.95, { st: 15, root: 0.3 })], heavy: M('sweep', 0.36, 0.16, 0.4, 2.4, 220, 1.35, { st: 28 }), crit: 2.8 },
  spear: { light: [M('thrust', 0.18, 0.12, 0.3, 3.3, 30, 1, { st: 18, root: 0.3 }), M('thrust', 0.16, 0.12, 0.3, 3.3, 30, 1, { st: 18, root: 0.3 })], heavy: M('thrust', 0.42, 0.14, 0.45, 3.6, 30, 1.55, { st: 30, root: 1.2, armor: 1 }), crit: 2.8 },
  axe: { light: [M('over', 0.28, 0.12, 0.38, 2.3, 70, 1.05, { st: 22, root: 0.3 }), M('slashR', 0.24, 0.12, 0.36, 2.3, 110, 1, { st: 22, root: 0.3 })], heavy: M('over', 0.5, 0.14, 0.5, 2.4, 60, 1.6, { st: 34, root: 0.6, armor: 1, two: 1 }), crit: 2.7 },
  hammer: { light: [M('over', 0.3, 0.12, 0.4, 2.3, 70, 1.05, { st: 22, root: 0.3 }), M('slashR', 0.26, 0.12, 0.38, 2.3, 110, 1, { st: 22 })], heavy: M('over', 0.55, 0.14, 0.55, 2.4, 60, 1.7, { st: 36, root: 0.6, armor: 1, two: 1, shock: 2 }), crit: 2.6 },
  scythe: { light: [M('sweep', 0.26, 0.16, 0.38, 2.9, 200, 1, { st: 24, two: 1 }), M('slashL', 0.22, 0.14, 0.36, 2.8, 140, 0.95, { st: 22, two: 1 })], heavy: M('sweep', 0.5, 0.2, 0.5, 3.1, 260, 1.5, { st: 34, two: 1, armor: 1 }), crit: 2.5 },
  fist: { light: [M('jab', 0.06, 0.08, 0.16, 1.5, 50, 0.85, { st: 10, root: 0.3 }), M('jab', 0.06, 0.08, 0.18, 1.5, 50, 0.85, { st: 10, root: 0.3 })], heavy: M('over', 0.26, 0.1, 0.3, 1.6, 60, 1.5, { st: 20, root: 0.5 }), crit: 3.2 },
  staff: { light: [M('slashR', 0.2, 0.12, 0.34, 2.2, 100, 0.8, { st: 18 })], heavy: M('over', 0.4, 0.12, 0.45, 2.2, 60, 1.2, { st: 26 }), crit: 2 },
};
// 적 동작 (몸 크기 배율 s를 곱함)
export const ATK = {
  swing: M('slashR', 0.48, 0.14, 0.5, 2.1, 110, 1), swing2: M('slashL', 0.36, 0.14, 0.5, 2.1, 110, 1), thrust: M('thrust', 0.5, 0.14, 0.5, 3.1, 36, 1.05, { root: 0.5 }), thrust2: M('thrust', 0.32, 0.12, 0.5, 3.1, 36, 0.95, { root: 0.4 }),
  slam: M('over', 0.75, 0.14, 0.8, 2.5, 70, 1.45, { shock: 1.6 }), sweep: M('sweep', 0.6, 0.2, 0.6, 2.8, 220, 1.1), lunge: M('thrust', 0.55, 0.2, 0.6, 2.4, 50, 1.1, { root: 3 }),
  grab: M('grab', 0.6, 0.2, 0.9, 2.0, 60, 1.6, { unblock: 1 }), sporebolt: M('cast', 0.6, 0.1, 0.5, 14, 60, 1, { proj: 'spore', ranged: 1 }), staffhit: M('over', 0.4, 0.12, 0.5, 2, 60, 0.8),
  curved: M('slashR', 0.26, 0.12, 0.36, 2.1, 120, 0.9), curved2: M('slashL', 0.22, 0.12, 0.36, 2.1, 120, 0.9), throwspore: M('cast', 0.45, 0.1, 0.5, 10, 60, 0.7, { proj: 'cloud', ranged: 1 }),
  leapstab: M('thrust', 0.6, 0.2, 0.7, 2.6, 40, 1.3, { root: 5, leap: 1 }), palm: M('jab', 0.35, 0.12, 0.5, 2, 50, 1.2, { knock: 1 }), claw: M('slashR', 0.22, 0.1, 0.32, 1.8, 110, 0.85), claw2: M('slashL', 0.2, 0.1, 0.32, 1.8, 110, 0.85),
  overhead: M('over', 0.55, 0.14, 0.6, 2.4, 70, 1.3), gasbomb: M('cast', 0.6, 0.1, 0.6, 12, 60, 1, { proj: 'bomb', ranged: 1 }), vinewhip: M('sweep', 0.5, 0.2, 0.6, 4.5, 140, 1.0), chomp: M('grab', 0.4, 0.2, 0.7, 2.0, 70, 1.4), kick: M('stomp', 0.3, 0.12, 0.4, 1.8, 70, 0.8, { knock: 1 }),
  b_sweep: M('sweep', 0.8, 0.25, 0.75, 3.0, 230, 1.0), b_overhead: M('over', 0.9, 0.2, 0.9, 2.6, 70, 1.45, { shock: 1.6 }), b_thrust: M('thrust', 0.65, 0.2, 0.65, 3.6, 40, 1.05, { root: 2.2 }),
  b_combo: { chain: ['b_c1', 'b_c2', 'b_c3'] }, b_c1: M('slashR', 0.55, 0.16, 0.2, 2.8, 120, 0.85, { root: 0.8 }), b_c2: M('slashL', 0.35, 0.16, 0.2, 2.8, 120, 0.85, { root: 0.8 }), b_c3: M('over', 0.55, 0.18, 0.9, 2.8, 70, 1.2, { root: 0.6, shock: 1.4 }),
  b_tentacle: M('thrust', 0.7, 0.25, 0.7, 6, 30, 1.15, { tent: 1 }), b_grabslam: M('grab', 0.7, 0.2, 1.0, 2.2, 70, 1.9, { unblock: 1 }),
  b_sporerain: M('raise', 1.0, 0.1, 0.8, 30, 360, 0.7, { special: 'rain', ranged: 1 }), b_rootspike: M('over', 0.8, 0.15, 0.9, 20, 60, 0.9, { special: 'line', ranged: 1 }),
  b_orbs: M('cast', 0.8, 0.1, 0.7, 20, 60, 0.6, { special: 'orbs', ranged: 1 }), b_leapslam: M('over', 0.9, 0.2, 1.0, 14, 70, 1.4, { special: 'leap', ranged: 1 }),
  b_stomp: M('stomp', 0.65, 0.15, 0.7, 4, 360, 1.0, { special: 'ring' }), b_geyser: M('over', 0.8, 0.15, 0.8, 20, 60, 1.0, { special: 'geyser', ranged: 1 }), b_clones: M('raise', 1.1, 0.1, 0.8, 30, 360, 0, { special: 'clones', ranged: 1 }),
};
const ENEMY_CLS = { spear: 'spear', staff: 'staff', greatsword: 'greatsword', halberd: 'spear', hammer: 'hammer', scythe: 'scythe', axe: 'axe', pick: 'axe', club: 'hammer' };

// ---------------------------------------------------------------- 입자
export class FX {
  constructor(scene) {
    this.N = 360; const geo = new THREE.IcosahedronGeometry(1, 0); geo.userData.keep = true;
    this.mesh = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: '#fff' }), this.N); this.mesh.frustumCulled = false; this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(this.mesh);
    this.p = []; for (let i = 0; i < this.N; i++) { this.p.push({ life: 0 }); this.mesh.setColorAt(i, new THREE.Color('#fff')); }
    this.i = 0; this.m4 = new THREE.Matrix4(); this.v = new THREE.Vector3(); this.q = new THREE.Quaternion(); this.s = new THREE.Vector3(); this.c = new THREE.Color();
    this.trails = []; this.scene = scene;
  }
  emit(x, y, z, col, o = {}) {
    const p = this.p[this.i]; Object.assign(p, { x, y, z, vx: o.vx ?? (rnd() - 0.5) * (o.sp ?? 4), vy: o.vy ?? rnd() * (o.up ?? 4), vz: o.vz ?? (rnd() - 0.5) * (o.sp ?? 4), life: o.life ?? 0.7, max: o.life ?? 0.7, size: o.size ?? 0.07, g: o.g ?? 8, drag: o.drag ?? 0 });
    this.mesh.setColorAt(this.i, this.c.set(col)); this.mesh.instanceColor.needsUpdate = true; this.i = (this.i + 1) % this.N;
  }
  burst(x, y, z, cols, n, o = {}) { for (let k = 0; k < n; k++) this.emit(x, y, z, cols[k % cols.length], o); }
  /** 칼자국: 무기 끝을 따라가는 리본 */
  slash(col) { const geo = new THREE.BufferGeometry(); const pos = new Float32Array(24 * 6 * 3); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false })); m.frustumCulled = false; this.scene.add(m); const t = { m, pts: [], life: 1, fade: 0 }; this.trails.push(t); return t; }
  step(dt) {
    for (let i = 0; i < this.N; i++) {
      const p = this.p[i];
      if (p.life > 0) { p.life -= dt; p.vy -= p.g * dt; if (p.drag) { p.vx *= 1 - p.drag * dt; p.vz *= 1 - p.drag * dt; } p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; }
      const s = p.life > 0 ? p.size * Math.min(1, (p.life / p.max) * 2) : 0;
      this.m4.compose(this.v.set(p.x || 0, p.y || 0, p.z || 0), this.q, this.s.set(s, s, s)); this.mesh.setMatrixAt(i, this.m4);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    for (let i = this.trails.length - 1; i >= 0; i--) {
      const t = this.trails[i]; if (t.fade) { t.life -= dt * 4; t.m.material.opacity = 0.55 * Math.max(0, t.life); if (t.life <= 0) { this.scene.remove(t.m); t.m.geometry.dispose(); this.trails.splice(i, 1); } }
    }
  }
  trailPush(t, a, b) {
    t.pts.push([a.clone(), b.clone()]); if (t.pts.length > 24) t.pts.shift();
    const pos = t.m.geometry.attributes.position.array; let k = 0;
    for (let i = 1; i < t.pts.length; i++) { const [a0, b0] = t.pts[i - 1], [a1, b1] = t.pts[i]; for (const v of [a0, b0, a1, b0, b1, a1]) { pos[k++] = v.x; pos[k++] = v.y; pos[k++] = v.z; } }
    for (; k < pos.length; k++) pos[k] = 0; t.m.geometry.attributes.position.needsUpdate = true;
  }
}

// ---------------------------------------------------------------- 캐릭터 기본
export class Actor {
  constructor(scene, opt) {
    this.scene = scene; this.rig = buildRig(); this.J = this.rig.userData.J; this.anim = new Animator(this.J); scene.add(this.rig);
    this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3(); this.yaw = 0; this.ground = true; this.r = 0.42; this.h = 1.8; this.s = 1;
    this.act = null; this.phase = 0; this.hp = 100; this.maxhp = 100; this.dead = false; this.t = rnd() * 10; this.fallY = 0;
    Object.assign(this, opt);
  }
  setScale(s) { this.s = s; this.rig.scale.setScalar(s); this.r = 0.42 * s; this.h = 1.8 * s; }
  facing() { return new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw)); }
  turnTo(yaw, k) { this.yaw += angDiff(yaw, this.yaw) * Math.min(1, k); }
  start(name, def, o = {}) { this.act = { name, def, t: 0, hit: new Set(), ...o }; }
  physics(dt, world, opt = {}) {
    const p = this.pos;
    if (!opt.noGrav) { this.vel.y -= GRAV * dt; }
    p.x += this.vel.x * dt; p.z += this.vel.z * dt; p.y += this.vel.y * dt;
    world.push(p, this.r, this.h);
    const g = world.ground(p.x, p.z, p.y + 0.05, 0.6);
    if (g.y > -1e8 && p.y <= g.y + 0.001 && this.vel.y <= 0) {
      const fell = this.fallY - g.y; p.y = g.y; this.vel.y = 0; const was = this.ground; this.ground = true; this.on = g.c;
      if (!was && this.onLand) this.onLand(fell);
      this.fallY = p.y;
    } else {
      if (this.ground && g.y > -1e8 && p.y - g.y < 0.35 && this.vel.y <= 0) { p.y = g.y; this.vel.y = 0; this.fallY = p.y; this.on = g.c; }
      else { if (this.ground) this.fallY = Math.max(this.fallY, p.y); this.ground = false; this.on = null; }
    }
    if (this.on && this.on.lift) { p.y = this.on.y1; }
  }
  draw(dt) { this.rig.position.copy(this.pos); this.rig.rotation.y = this.yaw; }
  /** 무기 끝·밑동의 월드 위치 */
  bladePts(a, b) { if (!this.wpn) return false; this.wpn.updateWorldMatrix(true, false); a.set(0, 0, 0.1).applyMatrix4(this.wpn.matrixWorld); b.set(0, 0, this.wlen || 1).applyMatrix4(this.wpn.matrixWorld); return true; }
}

// ---------------------------------------------------------------- 공용 동작 자세 계산
export function actionPose(act, base) {
  const d = act.def, t = act.t;
  if (d.pose === 'roll') return null;
  const ready = POSE.ready, w = POSE[d.pose + '_w'] || POSE.ready, h = POSE[d.pose + '_h'] || POSE.ready;
  if (t < d.w) return [ready, w, t / d.w, 22];
  if (t < d.w + d.h) return [w, h, (t - d.w) / d.h, 40];
  const rr = (t - d.w - d.h) / d.r; if (rr < 0.55) return [h, h, 1, 30];
  return [h, base, (rr - 0.55) / 0.45, 12];
}

// ---------------------------------------------------------------- 적
export class Enemy extends Actor {
  constructor(scene, kind, id, spawn, hard = 1) {
    super(scene, {});
    this.kind = kind; this.id = id; const D = kind === 'boss' ? BOSSES[id] : ENEMIES[id]; this.D = D;
    lookById(this.J, kind, id);
    this.setScale(D.scale || 1);
    const w = kind === 'boss' ? D.wpn : D.wpn; this.wcls = ENEMY_CLS[w] || 'sword';
    const wm = enemyWeapon(w); if (wm) { wm.userData.part = true; wm.position.set(0, -0.06, 0.01); this.J.Rhand.add(wm); this.wpn = wm; this.wlen = w === 'halberd' ? 1.9 : w === 'spear' ? 1.5 : w === 'greatsword' ? 1.4 : 0.9; }
    if (D.shield) { const sm = shieldMesh('_e', 'm'); sm.userData.part = true; sm.position.set(0.09, -0.14, 0.02); this.J.Lfore.add(sm); this.shield = true; }
    this.maxhp = this.hp = Math.round(D.hp * hard); this.dmgMul = hard; this.poiseMax = D.poise; this.poise = D.poise;
    this.home = new THREE.Vector3(spawn.x, spawn.y, spawn.z); this.homeYaw = spawn.yaw || 0; this.pos.copy(this.home); this.yaw = this.homeYaw; this.fallY = spawn.y;
    this.st = 'idle'; this.cd = 1 + rnd(); this.alert = 0; this.phase2 = false; this.onTop = spawn.onTop; this.spd = D.spd || 2.5; this.strafe = 0; this.status = {};
    this.boss = kind === 'boss';
    if (D.float) this.float = true;
  }
  respawn() { this.dead = false; this.hp = this.maxhp; this.pos.copy(this.home); this.yaw = this.homeYaw; this.st = 'idle'; this.act = null; this.vel.set(0, 0, 0); this.rig.visible = true; this.poise = this.poiseMax; this.phase2 = false; this.status = {}; this.alert = 0; this.cd = 1; }
}

// ---------------------------------------------------------------- 플레이어 장비 모습
export function dressPlayer(P, S) {
  const rid = S.weapons[S.eq.rh]?.id || 'calclub'; const W = WEAPONS[rid];
  lookPlayer(P.J, S.eq.armor, ARMOR);
  for (const n of ['Rhand', 'Lfore', 'Lhand']) for (let i = P.J[n].children.length - 1; i >= 0; i--) if (P.J[n].children[i].userData.equip) P.J[n].remove(P.J[n].children[i]);
  const wm = weaponMesh(rid, W.cls); wm.userData.equip = true; wm.position.set(0, -0.06, 0.01); P.J.Rhand.add(wm); P.wpn = wm; P.wcls = W.cls;
  P.wlen = { dagger: 0.38, sword: 0.92, greatsword: 1.38, ultra: 1.62, curved: 0.85, spear: 1.55, axe: 0.75, hammer: 0.85, scythe: 1.3, fist: 0.2, staff: 1.1 }[W.cls];
  if (S.eq.lh) { const SH = SHIELDS[S.eq.lh]; const sm = shieldMesh(S.eq.lh, SH.size); sm.userData.equip = true; sm.position.set(0.09, SH.size === 'l' ? -0.18 : -0.14, 0.02); P.J.Lfore.add(sm); P.shieldM = sm; } else P.shieldM = null;
}
/** 무기 공격력 */
export function weaponAR(S, wi) {
  const w = S.weapons[wi]; if (!w) return 30; const W = WEAPONS[w.id];
  const [gs, gd, gi] = W.sc.split('/').map((g) => GRADE[g] || 0), up = w.up || 0, upK = 1 + up * 0.12;
  let ar = W.dmg * upK * (1 + gs * statBonus(S.st.str) + gd * statBonus(S.st.dex) + gi * statBonus(S.st.imm) * 0.6);
  if (S.st.str < W.req[0] || S.st.dex < W.req[1] || S.st.imm < W.req[2]) ar *= 0.55;
  return Math.round(ar);
}
export function spellPower(S) { const w = S.weapons[S.eq.rh]; const W = w && WEAPONS[w.id]; if (!W || !W.cat) return 0; return Math.round(60 * W.cat * (1 + (w.up || 0) * 0.08) * (1 + statBonus(S.st.imm) * 1.4)); }

// ---------------------------------------------------------------- 투사체 · 범위 공격
export class Hazards {
  constructor(scene, fx) { this.scene = scene; this.fx = fx; this.proj = []; this.aoe = []; }
  clear() { for (const p of this.proj) this.scene.remove(p.m); for (const a of this.aoe) { this.scene.remove(a.m); if (a.jet) this.scene.remove(a.jet); } this.proj = []; this.aoe = []; }
  shoot(o) {
    const col = o.col || '#b8ff6a';
    const m = new THREE.Mesh(new THREE.SphereGeometry(o.r || 0.22, 10, 8), new THREE.MeshBasicMaterial({ color: col })); m.position.copy(o.pos); this.scene.add(m);
    this.proj.push({ life: o.life || 4, grav: 0, ...o, m, col });
  }
  zone(o) {
    const m = new THREE.Mesh(new THREE.RingGeometry(Math.max(0.05, o.r - 0.15), o.r, 32), new THREE.MeshBasicMaterial({ color: o.col || '#ff6a3a', transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(o.x, o.y + 0.08, o.z); this.scene.add(m);
    this.aoe.push({ t: 0, delay: 1, dur: 0.25, ...o, m, done: false });
  }
}
export { clamp, angDiff, rnd };
