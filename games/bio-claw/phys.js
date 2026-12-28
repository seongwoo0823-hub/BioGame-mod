/* 인형뽑기 기계 물리 (Rapier 강체). 단위: 길이 1 = 10cm, 질량 kg, 시간 초 → 중력 98.1 (9.81 m/s²)
 * - 집게 머리는 케이블에 매달린 강체. 케이블은 당기는 힘만 내므로(늘어지면 힘 0) 이동하면 진자처럼 흔들리고 인형에 닿으면 기울어요.
 * - 발가락은 경첩으로 이어진 강체. 솔레노이드는 정해진 돌림힘까지만 냄 → 마찰·무게·무게중심으로 잡힘과 떨어짐이 정해져요.
 * - 결과를 정하는 확률 조작은 없음 */
(function () {
'use strict';
const G = 98.1, DT = 1 / 120, W = 4.2, D = 3.3, TOP = 8.9, REST = 1, MAXL = 6.45;   // 안쪽 반너비·반깊이, 레일 높이, 감은 줄·푼 줄 길이
const CH = { x0: -W, x1: -1.45, z0: 0.55, z1: D, h: 1.6 }, CX = (CH.x0 + CH.x1) / 2, CZ = (CH.z0 + CH.z1) / 2;   // 출구
const GF = 0x0001ffff, GD = 0x0002ffff, GC = 0x0004fffb, HUBY = 0.3, HIN = -0.25, J = 0.36;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), hypot = Math.hypot;
function create(R, claw, stick) {
  const w = new R.World({ x: 0, y: -G, z: 0 }); w.timestep = DT; w.numSolverIterations = 5;
  const M = { w, dolls: [], ev: [], t: 0, st: 'idle', in: { x: 0, z: 0 }, left: 0, touch: new Map(), stick, clawT: claw };
  const fix = w.createRigidBody(R.RigidBodyDesc.fixed());
  const box = (x, y, z, a, b, c, f = 0.6) => w.createCollider(R.ColliderDesc.cuboid(a, b, c).setTranslation(x, y, z).setFriction(f).setRestitution(0.05).setCollisionGroups(GF), fix);
  const cw = CH.x1 - CH.x0, cd = CH.z1 - CH.z0;
  box((CH.x1 + W) / 2, -0.5, 0, (W - CH.x1) / 2, 0.5, D); box(CX, -0.5, (CH.z0 - D) / 2, cw / 2, 0.5, (CH.z0 + D) / 2);
  box(W + 1, 4, 0, 1, 10, D + 2, 0.25); box(-W - 1, 4, 0, 1, 10, D + 2, 0.25); box(0, 4, D + 1, W + 2, 10, 1, 0.25); box(0, 4, -D - 1, W + 2, 10, 1, 0.25);
  box(CH.x1 + 0.05, CH.h / 2 - 2, CZ, 0.05, CH.h / 2 + 2, cd / 2, 0.15); box(CX, CH.h / 2 - 2, CH.z0 - 0.05, cw / 2 + 0.05, CH.h / 2 + 2, 0.05, 0.15); box(CX, -5, CZ, 2.5, 0.5, 2.5);

  M.add = (id, v, hulls, x, y, z, q) => {
    const b = w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x, y, z).setRotation(q || { x: 0, y: 0, z: 0, w: 1 }).setLinearDamping(0.3).setAngularDamping(1.2)), cs = [];
    for (const h of hulls) { const d = R.ColliderDesc.roundConvexHull(new Float32Array(h.map((e) => e * 0.93)), 0.05); if (d) cs.push(w.createCollider(d.setFriction(0.6).setRestitution(0.06).setDensity(0.05).setCollisionGroups(GD), b)); }
    b.recomputeMassPropertiesFromColliders(); const m = b.mass(), t = clamp(m * 1.35, 0.1, 0.22); for (const c of cs) c.setDensity(0.05 * t / m);
    const d = { id, v, b, m: t, sq: 0, sn: [0, 1, 0] }; for (const c of cs) M.touch.set(c.handle, d); d.cs = cs.map((c) => c.handle); M.dolls.push(d); return d;
  };
  M.remove = (d) => { const i = M.dolls.indexOf(d); if (i < 0) return; M.dolls.splice(i, 1); for (const h of d.cs) M.touch.delete(h); w.removeRigidBody(d.b); };

  // ── 집게 ──
  const C = M.claw = { x: CX, z: CZ, vx: 0, vz: 0, L: REST, vL: 0, ten: 0, f: [], tq: 0 }, y0 = TOP - REST - HUBY;
  let clawBodies = [];
  M.setClaw = (cl) => {
    for (const b of clawBodies) w.removeRigidBody(b); clawBodies = []; C.f = []; M.clawT = cl; const L = cl.len, N = cl.fingers;
    const hub = C.hub = w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(C.x, y0, C.z).setLinearDamping(0.2).setAngularDamping(3).setCanSleep(false).setAdditionalSolverIterations(6)); clawBodies.push(hub);
    w.createCollider(R.ColliderDesc.cylinder(0.3, 0.42).setMass(0.5).setFriction(0.3).setCollisionGroups(GC), hub);
    // 닫힌 자세의 발가락 꺾은선 (바깥 거리, 높이) — 경첩이 원점
    const PT = C.PT = [[0, 0], [0.64 * L, -0.6 * L], [0.6 * L, -1.2 * L], [-0.06, -1.74 * L]];
    for (let i = 0; i < N; i++) {
      const a = i / N * 2 * Math.PI + (N === 4 ? Math.PI / 4 : Math.PI / 2), c = Math.cos(a), s = Math.sin(a), qy = [Math.sin(-a / 2), Math.cos(-a / 2)];
      const b = w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(C.x + c * J, y0 + HIN, C.z + s * J).setAngularDamping(1).setCanSleep(false).setAdditionalSolverIterations(6)); clawBodies.push(b); let tip = null;
      for (let k = 0; k < 3; k++) {
        const p = PT[k], q = PT[k + 1], l = hypot(q[0] - p[0], q[1] - p[1]), an = Math.atan2(q[1] - p[1], q[0] - p[0]) - Math.PI / 2, zs = Math.sin(an / 2), zc = Math.cos(an / 2), mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
        const cd2 = k === 2 ? R.ColliderDesc.roundCuboid(0.015, l / 2 - 0.03, cl.tip - 0.04, 0.04) : R.ColliderDesc.capsule(l / 2 - 0.02, 0.07);
        const col = w.createCollider(cd2.setTranslation(mx * c, my, mx * s).setRotation({ x: qy[0] * zs, y: qy[0] * zc, z: qy[1] * zs, w: qy[1] * zc }).setMass(k === 2 ? 0.03 : 0.02).setFriction(k === 2 ? cl.mu : 0.3).setCollisionGroups(GC), b); if (k === 2) tip = col;
      }
      const jt = w.createImpulseJoint(R.JointData.revolute({ x: c * J, y: HIN, z: s * J }, { x: 0, y: 0, z: 0 }, { x: -s, y: 0, z: c }), hub, b, true); jt.setLimits(-0.06, cl.open); C.f.push({ b, a, c, s, ang: 0, tip });
    }
  };
  M.setClaw(claw);

  const rotv = (q, x, y, z) => { const tx = 2 * (q.y * z - q.z * y), ty = 2 * (q.z * x - q.x * z), tz = 2 * (q.x * y - q.y * x); return [x + q.w * tx + q.y * tz - q.z * ty, y + q.w * ty + q.z * tx - q.x * tz, z + q.w * tz + q.x * ty - q.y * tx]; };
  M.rotv = rotv;
  const go = (s) => { M.st = s; M.pt = 0; M.ev.push(s); };
  M.start = () => { if (M.st !== 'idle') return false; M.left = M.stick.t; M.got = 0; M.peak = null; go('move'); return true; };
  M.drop = () => { if (M.st === 'move') { go('down'); return true; } if (M.st === 'down' && M.pt > 0.25) { go('close'); return true; } return false; };
  M.shake = (p = 1) => { for (const d of M.dolls) { d.b.applyImpulse({ x: (Math.random() - 0.5) * 9 * d.m * p, y: (4 + Math.random() * 6) * d.m * p, z: (Math.random() - 0.5) * 9 * d.m * p }, true); d.b.applyTorqueImpulse({ x: (Math.random() - 0.5) * d.m * 5, y: 0, z: (Math.random() - 0.5) * d.m * 5 }, true); } };

  M.step = () => {
    const S = M.stick, cl = M.clawT; M.t += DT; M.pt = (M.pt || 0) + DT;
    // 레일(이동차)
    let tx = 0, tz = 0, acc = S.a, open = 1; const LX = W - 1.3, LZ = D - 1.3;
    if (M.st === 'move') { const l = Math.max(1, hypot(M.in.x, M.in.z)); tx = M.in.x / l * S.v; tz = M.in.z / l * S.v; M.left -= DT; if (M.left <= 0) go('down'); }
    if (M.st === 'back') { const dx = CX - C.x, dz = CZ - C.z, l = hypot(dx, dz), v = Math.min(2.8, l * 3.2) / (l || 1); tx = dx * v; tz = dz * v; acc = 5; if (l < 0.04 && M.pt > 0.45) go('open'); }
    C.vx += (tx - C.vx) * Math.min(1, acc * DT); C.vz += (tz - C.vz) * Math.min(1, acc * DT); C.x += C.vx * DT; C.z += C.vz * DT;
    if (C.x < -LX) { C.x = -LX; C.vx = 0; } if (C.x > LX) { C.x = LX; C.vx = 0; } if (C.z < -LZ) { C.z = -LZ; C.vz = 0; } if (C.z > LZ) { C.z = LZ; C.vz = 0; }
    // 줄 감기
    let vL = 0; if (M.st === 'down') { vL = 4.2; if (C.L >= MAXL - (cl.len - 1) * 1.74 || (M.pt > 0.35 && C.ten < 26 && (M.slack = (M.slack || 0) + DT) > 0.13)) { go('close'); vL = 0; } else if (C.ten >= 26) M.slack = 0; }
    if (M.st === 'close') { open = 0; if (M.pt > 1) go('up'); } if (M.st === 'up') { open = 0; vL = -3; if (C.L <= REST) { C.L = REST; vL = 0; go('back'); } } if (M.st === 'back') open = 0;
    if (M.st === 'open' && M.pt > 1.5) go('idle');
    C.vL += (vL - C.vL) * Math.min(1, 14 * DT); C.L = Math.max(REST, C.L + C.vL * DT);
    // 솔레노이드 돌림힘: 닫을 때 최대, 들어 올린 뒤에는 유지 전류로 약해짐
    const full = cl.tq, lift = M.st === 'up' ? clamp((M.pt - 0.35) / 0.8, 0, 1) : M.st === 'back' ? 1 : 0, goal = open ? 0 : full * (1 - (1 - cl.hold) * lift); C.tq += (goal - C.tq) * Math.min(1, 16 * DT);
    const hub = C.hub, hq = hub.rotation(), hw = hub.angvel(), hp = hub.translation(), hv = hub.linvel(); hub.resetForces(true); hub.resetTorques(true);
    let sx = 0, sy = 0, sz = 0;
    for (const f of C.f) {
      const ax = rotv(hq, -f.s, 0, f.c), fq = f.b.rotation(), fw = f.b.angvel(); const o = rotv(fq, f.c, 0, f.s), o0 = rotv(hq, f.c, 0, f.s), u0 = rotv(hq, 0, 1, 0);
      f.ang = Math.atan2(o[0] * u0[0] + o[1] * u0[1] + o[2] * u0[2], o[0] * o0[0] + o[1] * o0[1] + o[2] * o0[2]); const rel = (fw.x - hw.x) * ax[0] + (fw.y - hw.y) * ax[1] + (fw.z - hw.z) * ax[2];
      // 열기: 용수철이 벌림 각도까지 밀어냄 / 닫기: 일정한 힘 + 속도 제한
      const T = open ? clamp((cl.open - f.ang) * 60 - rel * 3, -14, 14) : clamp(-C.tq - rel * 3.2, -full * 1.1, 6);
      f.b.resetTorques(true); f.b.addTorque({ x: ax[0] * T, y: ax[1] * T, z: ax[2] * T }, true); sx -= ax[0] * T; sy -= ax[1] * T; sz -= ax[2] * T;
    }
    hub.addTorque({ x: sx, y: sy - hw.y * 1.2 - 2 * Math.asin(clamp(hq.y * Math.sign(hq.w || 1), -1, 1)) * 5, z: sz }, true);
    // 케이블: 당김만 (용수철+감쇠)
    const at = rotv(hq, 0, HUBY, 0), px = hp.x + at[0], py = hp.y + at[1], pz = hp.z + at[2], dx = C.x - px, dy = TOP - py, dz = C.z - pz, l = hypot(dx, dy, dz), nx = dx / l, ny = dy / l, nz = dz / l;
    const vx = hv.x + hw.y * at[2] - hw.z * at[1], vy = hv.y + hw.z * at[0] - hw.x * at[2], vz = hv.z + hw.x * at[1] - hw.y * at[0], ld = (C.vx - vx) * nx - vy * ny + (C.vz - vz) * nz - C.vL; const F = l > C.L ? Math.max(0, (l - C.L) * 2600 + ld * 55) : 0;
    C.ten += (F - C.ten) * 0.25; const da = S.damp * 0.7; hub.addForceAtPoint({ x: nx * F, y: ny * F, z: nz * F }, { x: px, y: py, z: pz }, true); hub.addForce({ x: (C.vx - hv.x) * da, y: 0, z: (C.vz - hv.z) * da }, true);
    w.step();
    // 눌림(발톱이 닿은 곳) — 그림용
    for (const d of M.dolls) d.sq *= 0.94;
    if (!open) for (const f of C.f) w.contactPairsWith(f.tip, (o) => { const d = M.touch.get(o.handle); if (d) { d.sq = Math.min(1, d.sq + 0.1); const q = d.b.rotation(), v = rotv({ x: -q.x, y: -q.y, z: -q.z, w: q.w }, f.c, 0, f.s); d.sn = v; } });
    if (M.st === 'up' || M.st === 'back') { let best = null; for (const d of M.dolls) { const p = d.b.translation(); if (p.y > 2.6 && hypot(p.x - hp.x, p.z - hp.z) < 1.6 && hp.y - p.y < 3.4) best = d; } if (best && !M.held) { M.ev.push('hold'); M.peak = best; } if (!best && M.held) M.ev.push('slip'); M.held = best; } else M.held = null;
    for (let i = M.dolls.length - 1; i >= 0; i--) { const d = M.dolls[i], p = d.b.translation(); if (p.y < -3 || hypot(p.x, p.z) > 9) { M.remove(d); if (p.y < -1 && p.y > -12) { M.got++; M.ev.push({ win: d }); } } }
    return M.st;
  };
  M.under = () => { const p = C.hub.translation(), h = w.castRay(new R.Ray({ x: p.x, y: p.y - 0.4, z: p.z }, { x: 0, y: -1, z: 0 }), 12, true, undefined, GC); return h ? { y: p.y - 0.4 - (h.timeOfImpact !== undefined ? h.timeOfImpact : h.toi), d: M.touch.get(h.collider.handle) || null } : { y: 0, d: null }; };
  M.free = () => w.free(); M.home = [CX, CZ]; return M;
}
/* 인형 채우기: 위에서 떨어뜨려 쌓음 */
/* 얼굴이 되도록 앞·위를 보게 놓음 */
const fq = (r) => { const a = (r() - 0.5) * 1.7, b = -0.35 - r() * 0.9, c = (r() - 0.5) * 2.2, m = (p, q) => ({ x: p.w * q.x + p.x * q.w + p.y * q.z - p.z * q.y, y: p.w * q.y - p.x * q.z + p.y * q.w + p.z * q.x, z: p.w * q.z + p.x * q.y - p.y * q.x + p.z * q.w, w: p.w * q.w - p.x * q.x - p.y * q.y - p.z * q.z }); return m(m({ x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) }, { x: Math.sin(b / 2), y: 0, z: 0, w: Math.cos(b / 2) }), { x: 0, y: 0, z: Math.sin(c / 2), w: Math.cos(c / 2) }); };
function spot(r) { for (;;) { const x = (r() * 2 - 1) * (W - 1.2), z = (r() * 2 - 1) * (D - 1.2); if (x > CH.x1 + 1.05 || z < CH.z0 - 1.05) return [x, z]; } }
function fill(M, picks, hullOf, r = Math.random, o = {}) { picks.forEach((p, i) => { const [x, z] = spot(r); M.add(p.id, p.v, hullOf(p.id), x, (o.y || 1.6) + i * 1.05, z, fq(r)); }); }
window.BC_PHYS = { create, fill, spot, fq, CH, CX, CZ, W, D, TOP, HUBY, HIN, J, DT };
})();
