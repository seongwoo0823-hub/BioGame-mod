// 카트 + 캐릭터 조립 · 탑승 자세 · 바퀴/핸들/몸짓 움직임
// 결과물(root)은 +Z 를 앞으로 보고, 바퀴 바닥이 y=0 에 닿습니다.
import * as THREE from 'three';
import { instance } from './assets.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { bakeToon, lineMat, toonMat, toonCfg } from './toon.js';
import { lighter, lodReady } from './lod.js';
import { KMETA } from './kartmeta.js';
import { KMETA2 } from './kartmodels.js';
import { KARTS, PAINTS } from './data.js';
import { dressWheels, addEngine, swapWheel, makeGoggles, attachGear } from './gear3d.js';
import { partById } from './shopdata.js';

const V = (a) => new THREE.Vector3(a[0], a[1], a[2]);

function paintKart(obj, paint) {
  const p = PAINTS[paint | 0];
  if (!p || !p.hue && p.hue !== 0) return;
  const done = new Map();
  obj.traverse(o => {
    if (!o.isMesh) return;
    const m = o.material;
    if (!m || !/^Kart_(Primary|Secondary|Accent)/.test(m.name || '')) return;
    if (!done.has(m)) {
      const n = m.clone(); const hsl = {}; n.color.getHSL(hsl);
      const shift = /Secondary/.test(m.name) ? 0.08 : /Accent/.test(m.name) ? -0.1 : 0;
      n.color.setHSL((p.hue + shift + 1) % 1, Math.min(1, hsl.s * p.sat + 0.05), Math.min(0.85, hsl.l * p.light));
      done.set(m, n);
    }
    o.material = done.get(m);
  });
}

// 캐릭터 관절 만들기 (모델은 부위별 덩어리라 관절 위치에 빈 축을 세워 붙임)
function rigCharacter(ch) {
  ch.updateMatrixWorld(true);
  const part = n => ch.getObjectByName(n);
  const pivot = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); g.updateMatrixWorld(true); return g; };
  const R = {};
  const torso = part('Torso'), head = part('Head');
  R.waist = pivot(ch, 0, 0.30, 0);
  R.neck = pivot(R.waist, 0, 0.32, 0);
  R.hipL = pivot(ch, 0.11, 0.38, -0.05); R.hipR = pivot(ch, -0.11, 0.38, -0.05);
  R.shL = pivot(R.waist, 0.2, 0.29, -0.02); R.shR = pivot(R.waist, -0.2, 0.29, -0.02);
  if (torso) R.waist.attach(torso);
  if (head) R.neck.attach(head);
  const a = part('Arm_L'), b = part('Arm_R'), l = part('Leg_L'), r = part('Leg_R');
  if (a) R.shL.attach(a); if (b) R.shR.attach(b); if (l) R.hipL.attach(l); if (r) R.hipR.attach(r);
  return R;
}

// ---------- 그리기 줄이기
// 안 움직이는 차체 부품을 한 덩어리로 (부품마다 따로 그리지 않음)
function fuse(root, lines, w) {
  const inv = root.matrixWorld.clone().invert(), ms = [];
  root.traverse(o => { if (o.isMesh && o.userData.baked) ms.push(o); });
  if (ms.length < 2) return;
  const g = mergeGeometries(ms.map(m => m.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld))), false); if (!g) return;
  for (const m of ms) {
    const l = m.parent && [...m.children, ...m.parent.children].find(c => c.userData.line && c.geometry === m.geometry);
    if (l) { l.removeFromParent(); lines.splice(lines.indexOf(l), 1); }
    m.geometry.dispose(); m.geometry = NONE; m.layers.disableAll(); m.userData.baked = false;       // 자식(유리·불빛)은 남김
  }
  const b = new THREE.Mesh(g, toonMat()); b.userData.baked = true; root.add(b);
  if (!toonCfg.low) { const l = new THREE.Mesh(g, lineMat(w)); l.userData.line = true; root.add(l); lines.push(l); }
}
const NONE = new THREE.BufferGeometry(); NONE.userData.cached = true;
// 멀리서 보는 모습: 카트와 캐릭터를 통째로 한 덩어리 + 단순화. 그림자도 이것 하나로 만듦
const ghost = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); ghost.userData.cached = true; ghost.name = 'ghost';
const inset = new THREE.MeshDepthMaterial(); inset.name = 'inset'; inset.userData.cached = true;      // 그림자용은 살짝 안쪽으로 (제 몸에 얼룩지지 않게)
inset.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed -= normal * 0.035;'); };
function farModel(holder, lines) {
  holder.updateMatrixWorld(true);
  const inv = holder.matrixWorld.clone().invert(), near = [];
  holder.traverse(o => { if (o.isMesh && o.userData.baked) near.push(o); });
  const full = mergeGeometries(near.map(m => m.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld))), false);
  full.computeBoundingSphere();
  const g = lighter(full, 0.009), body = new THREE.Mesh(g, ghost); body.userData.baked = true; body.customDepthMaterial = inset; body.name = 'far';
  holder.add(body);
  let line = null; if (!toonCfg.low) { line = new THREE.Mesh(g, lineMat(0.017)); line.userData.line = true; line.visible = false; holder.add(line); }
  let far = null, ln = null;
  return { body, setFar(f, showLine) {
    if (far !== f) {
      far = f; body.material = f ? toonMat() : ghost; body.visible = f || body.castShadow; body.receiveShadow = false;
      for (const m of near) if (f) m.layers.disableAll(); else m.layers.enable(0);
      ln = null;
    }
    if (ln !== showLine) { ln = showLine; for (const l of lines) l.visible = showLine && !f; if (line) line.visible = showLine && f; }
  } };
}

// 엔진 자리를 따로 정한 카트 (뒤쪽 모양이 큰 것)
const ENGINE_AT = {};
export async function buildRacer(kartId, charId, paint = 0, opts = {}) {
  const meta = KMETA[kartId] || KMETA2[kartId] || KMETA.k01;
  const kdef = KARTS.find(k => k.id === kartId) || KARTS[0];
  const bike = !!kdef.bike;
  const [kart, ch] = await Promise.all([instance('karts/' + kartId + '.glb'), instance('chars/' + charId + '.glb')]);
  paintKart(kart, paint);
  const eq = opts.parts || {}, gear = opts.gear || {};
  if (eq.tire) dressWheels(kart, eq.tire);
  const lines = [...bakeToon(kart, 0.017), ...bakeToon(ch, 0.013)];
  const holder = new THREE.Group();        // 모델 좌표(앞 -Z)
  holder.add(kart);
  kart.updateMatrixWorld(true);

  // 바퀴: 조향 축 → 회전 축 → 바퀴
  const wheels = [];
  let ground = 0, rad = 0.4;
  for (const nm of ['Wheel_FL', 'Wheel_FR', 'Wheel_RL', 'Wheel_RR', 'Wheel_F', 'Wheel_R']) {
    const w = kart.getObjectByName(nm);
    if (!w) continue;
    const bb = new THREE.Box3().setFromObject(w);
    const r = Math.max(0.15, (bb.max.y - bb.min.y) / 2);
    const c = bb.getCenter(new THREE.Vector3());
    const steerP = new THREE.Group(); steerP.position.copy(c); holder.add(steerP);
    const spin = new THREE.Group(); steerP.add(spin); steerP.updateMatrixWorld(true);
    spin.attach(w);
    wheels.push({ steerP, spin, r, front: /F/.test(nm.slice(6)) });
    ground = Math.min(ground, bb.min.y); rad = r;
  }
  if (!wheels.length) { const bb = new THREE.Box3().setFromObject(kart); ground = bb.min.y; }

  // 핸들
  let steerWheel = null;
  const sw = kart.getObjectByName('Steering_Wheel');
  if (sw && eq.wheel) swapWheel(sw, eq.wheel, V(meta.Steering_Wheel), lines);
  if (eq.engine) { const b = V(meta.Booster_L_Glow || [0, 0.55, 1.1]), top = ENGINE_AT[kartId]; addEngine(kart, eq.engine, top ? V(top) : new THREE.Vector3(0, b.y + 0.1, b.z - 0.06), lines); }
  if (sw) { const p = new THREE.Group(); p.position.copy(V(meta.Steering_Wheel)); holder.add(p); p.updateMatrixWorld(true); p.attach(sw); steerWheel = p; }

  if (opts.race) fuse(kart, lines, 0.017);

  // 캐릭터 탑승
  const rig = rigCharacter(ch);
  const seat = V(meta.Seat_Cushion || meta.Rider_Seat || [0, 0.5, 0.18]);
  const S = opts.charScale || 1.12;
  ch.scale.setScalar(S);
  if (bike) {
    ch.position.set(0, seat.y + 0.05 - 0.38 * S, seat.z + 0.05);
    rig.hipL.rotation.set(0.95, 0, 0.38); rig.hipR.rotation.set(0.95, 0, -0.38);
    rig.waist.rotation.x = -0.42;
    rig.shL.rotation.set(1.2, 0, 0.12); rig.shR.rotation.set(1.2, 0, -0.12);
    rig.neck.rotation.x = 0.3;
  } else {
    ch.position.set(0, seat.y + 0.09 - 0.38 * S, seat.z - 0.04);
    rig.hipL.rotation.set(1.42, 0, 0.06); rig.hipR.rotation.set(1.42, 0, -0.06);
    rig.waist.rotation.x = -0.06;
    rig.shL.rotation.set(1.42, 0, -0.2); rig.shR.rotation.set(1.42, 0, 0.2);
    rig.neck.rotation.x = -0.04;
  }
  const base = {};
  for (const k in rig) base[k] = rig[k].rotation.clone();
  const gog = gear.gog && makeGoggles(gear.gog, lines); if (gog) { gog.position.set(0, -0.62, 0); rig.neck.add(gog); }
  holder.add(ch);

  // 부스터 불꽃 위치
  const flames = [];
  for (const nm of ['Booster_L_Glow', 'Booster_R_Glow']) if (meta[nm]) flames.push(V(meta[nm]));

  holder.rotation.y = Math.PI;              // 앞을 +Z 로
  holder.position.y = -ground;
  const root = new THREE.Group();
  let lod = null; if (opts.race) { await lodReady; lod = farModel(holder, lines); }
  root.add(holder);
  const extra = attachGear(root, gear);
  // 오일: 부스터 불꽃 색 · 드리프트 불꽃 색
  const eo = partById(eq.eoil), mo = partById(eq.moil);
  // 불꽃 위치를 root 좌표로
  const flameRoot = flames.map(p => new THREE.Vector3(-p.x, p.y - ground, -p.z));

  let spinAng = 0, t0 = Math.random() * 10;
  const st = { steer: 0, lean: 0 };
  // s: {speed, steer(-1~1), drift(-1/0/1), boost, air, hit, win, dt}
  function update(s) {
    const dt = s.dt || 0.016;
    t0 += dt;
    st.steer += ((s.steer || 0) - st.steer) * Math.min(1, dt * 10);
    const lean = (s.drift ? -s.drift * 0.32 : 0) + st.steer * 0.22;
    st.lean += (lean - st.lean) * Math.min(1, dt * 8);
    spinAng += (s.speed || 0) * dt / rad;
    for (const w of wheels) { w.spin.rotation.x = -spinAng; if (w.front) w.steerP.rotation.y = -st.steer * 0.42; }
    if (steerWheel) steerWheel.rotation.z = st.steer * 0.9;
    // 몸짓 (모델은 -Z 가 앞: 오른쪽 조향은 모델 x- 방향)
    const L = st.lean;
    rig.waist.rotation.z = base.waist.z + L * 0.55;
    rig.waist.rotation.x = base.waist.x + (s.boost ? 0.16 : 0) + Math.sin(t0 * 18) * 0.012 * Math.min(1, (s.speed || 0) / 20);
    rig.neck.rotation.z = base.neck.z + L * 0.35;
    rig.neck.rotation.y = base.neck.y - st.steer * 0.35;
    if (s.win) {
      const wv = Math.sin(t0 * 9) * 0.25;
      rig.shL.rotation.set(Math.PI - 0.2, 0, -0.35 + wv); rig.shR.rotation.set(Math.PI - 0.2, 0, 0.35 - wv);
    } else if (s.hit) {
      rig.shL.rotation.set(2.4 + Math.sin(t0 * 25) * 0.5, 0, -0.6); rig.shR.rotation.set(2.4 + Math.cos(t0 * 25) * 0.5, 0, 0.6);
    } else {
      // 손은 핸들을 잡은 채 핸들과 같이 돌아감
      rig.shL.rotation.set(base.shL.x + st.steer * 0.12, 0, base.shL.z - st.steer * 0.1);
      rig.shR.rotation.set(base.shR.x - st.steer * 0.12, 0, base.shR.z - st.steer * 0.1);
    }
    if (extra) extra.update(dt, { speed: s.speed, steer: st.steer });
    // 차체 기울기 (서스펜션 느낌)
    holder.rotation.z = -L * 0.12;
    holder.rotation.x = (s.accel || 0) * -0.03;
  }
  return { root, holder, kart, ch, rig, wheels, lines, flames: flameRoot, update, lod, bike, extra, flameCol: eo && eo.look.flame, sparkCol: mo && mo.look.spark, length: 2.6 };
}
