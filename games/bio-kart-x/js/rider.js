// 카트 + 캐릭터 조립 · 탑승 자세 · 서스펜션/바퀴/핸들 움직임 (캐릭터의 모양과 몸짓은 chars.js)
// 결과물(root)은 +Z 를 앞으로 보고, 바퀴 바닥이 y=0 에 닿습니다.
import * as THREE from 'three';
import { instance } from './assets.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { bakeToon, bakeGeo, toonMat } from './toon.js';
import { lighter, lodReady } from './lod.js';
import { KMETA } from './kartmeta.js';
import * as KM from './kartmodels.js';
import { KARTS, PAINTS } from './data.js';
import { dressWheels, addEngine, swapWheel, makeGoggles, attachGear } from './gear3d.js';
import { partById } from './shopdata.js';
import { addEyes, charShape, charLight, charMaterial, frozenGeo, DROP, putBone, Rig, CHAR_BONES } from './chars.js';

const V = a => new THREE.Vector3(a[0], a[1], a[2]), clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const BODY = CHAR_BONES, WHEEL = BODY + 1, STEER = BODY + 5, HEAD = 4;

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

// ---------- 핸들·발판 찾기 (카트마다 다른 자리를 모양에서 직접 읽음)
function shown(o, root) { for (let p = o; p && p !== root.parent; p = p.parent) if (!p.visible) return false; return true; }
function verts(root, f) { const v = new THREE.Vector3(); root.updateMatrixWorld(true); root.traverse(o => { if (!o.isMesh || !shown(o, root)) return; const P = o.geometry.attributes.position; if (P) for (let i = 0; i < P.count; i++) f(v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld)); }); }
function holdOf(sw, c, bike) {
  const h = { bike, c, ax: new THREE.Vector3(0, Math.sin(0.5), Math.cos(0.5)), r: 0.155, half: 0.3, gy: 0, gz: 0 }; if (!sw) return h;
  const pts = []; verts(sw, v => pts.push(v.x - c.x, v.y - c.y, v.z - c.z)); if (pts.length < 30) return h;
  let hx = 0; for (let i = 0; i < pts.length; i += 3) hx = Math.max(hx, Math.abs(pts[i]));
  if (bike) { let n = 0, y = 0, z = 0; for (let i = 0; i < pts.length; i += 3) if (Math.abs(pts[i]) > hx * 0.72) { y += pts[i + 1]; z += pts[i + 2]; n++; } h.ax.set(0, Math.cos(0.4), Math.sin(0.4)); if (hx < 0.22) { h.half = 0.25; h.gy = -0.02; h.fixed = true; } else { h.half = hx * 0.84; h.gy = y / n; h.gz = z / n; } return h; }      // 손잡이가 차체 쪽에 붙은 오토바이는 손을 거의 고정
  // 테두리 점들이 놓인 면 → 도는 축
  let R = 0; for (let i = 0; i < pts.length; i += 3) R = Math.max(R, Math.hypot(pts[i], pts[i + 1], pts[i + 2]));
  let yy = 0, yz = 0, zz = 0, n = 0, r = 0; for (let i = 0; i < pts.length; i += 3) { const l = Math.hypot(pts[i], pts[i + 1], pts[i + 2]); if (l < R * 0.72) continue; const y = pts[i + 1], z = pts[i + 2]; yy += y * y; yz += y * z; zz += z * z; r += l; n++; }
  const t = 0.5 * Math.atan2(2 * yz, yy - zz); h.ax.set(0, -Math.sin(t), Math.cos(t)); if (h.ax.z < 0) h.ax.negate(); if (h.ax.y < -0.1 || h.ax.z < 0.3) h.ax.set(0, Math.sin(0.5), Math.cos(0.5)); h.r = r / n; return h;
}
// 발이 닿을 바닥: 발목 아래로 내려가며 처음 만나는 차체 면
function floorAt(root, x, z, top) {
  let best = -1; const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); root.updateMatrixWorld(true);
  root.traverse(o => {
    if (!o.isMesh || !shown(o, root) || o.material.transparent) return; const P = o.geometry.attributes.position, I = o.geometry.index; if (!P) return; const n = I ? I.count : P.count;
    for (let i = 0; i < n; i += 3) {
      const q = k => I ? I.getX(i + k) : i + k; a.fromBufferAttribute(P, q(0)).applyMatrix4(o.matrixWorld); b.fromBufferAttribute(P, q(1)).applyMatrix4(o.matrixWorld); c.fromBufferAttribute(P, q(2)).applyMatrix4(o.matrixWorld);
      const d = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z); if (Math.abs(d) < 1e-9) continue; const u = ((b.z - c.z) * (x - c.x) + (c.x - b.x) * (z - c.z)) / d, v = ((c.z - a.z) * (x - c.x) + (a.x - c.x) * (z - c.z)) / d; if (u < 0 || v < 0 || u + v > 1) continue;
      const y = u * a.y + v * b.y + (1 - u - v) * c.y; if (y < top && y > best) best = y;
    }
  });
  return best;
}

// ---------- 그리기 줄이기: 달릴 때는 차체·바퀴·핸들·캐릭터를 메시 하나로 (움직임은 뼈가 맡음)
const NONE = new THREE.BufferGeometry(); NONE.userData.cached = true;
const tag = (g, bone) => { const n = g.attributes.position.count, b = new Uint8Array(n * 4); for (let i = 0; i < n; i++) b[i * 4] = b[i * 4 + 1] = bone; for (const k in g.attributes) if (!/^(position|normal|color|kind)$/.test(k)) g.deleteAttribute(k); g.setAttribute('bn', new THREE.BufferAttribute(b, 4)); g.setAttribute('fc', new THREE.BufferAttribute(new Int16Array(n * 2), 2, true)); return g; };
function pull(m) { if (m.children.length) { m.geometry = NONE; m.layers.disableAll(); m.userData.baked = false; } else m.removeFromParent(); }
// 멀리서 보는 모습: 통째로 한 덩어리 + 단순화. 그림자도 이것 하나로 만듦
const ghost = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); ghost.userData.cached = true; ghost.name = 'ghost';
const inset = new THREE.MeshDepthMaterial(); inset.name = 'inset'; inset.userData.cached = true;      // 그림자용은 살짝 안쪽으로 (제 몸에 얼룩지지 않게)
inset.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed -= normal * 0.035;'); };

export async function buildRacer(kartId, charId, paint = 0, opts = {}) {
  const meta = KMETA[kartId] || (KM.KMETA2 || {})[kartId] || KMETA.k01;
  const kdef = KARTS.find(k => k.id === kartId) || KARTS[0];
  const bike = !!kdef.bike;
  const kart = await instance('karts/' + kartId + '.glb');
  paintKart(kart, paint);
  const eq = opts.parts || {}, gear = opts.gear || {}, none = [];
  if (eq.tire) dressWheels(kart, eq.tire);
  bakeToon(kart);
  const holder = new THREE.Group();        // 모델 좌표(앞 -Z)
  const bodyG = new THREE.Group();         // 서스펜션 위의 차체 (바퀴 빼고 모두)
  bodyG.add(kart); holder.add(bodyG); holder.updateMatrixWorld(true);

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
    wheels.push({ steerP, spin, r, c, j: [c.x, c.y, c.z], front: /F/.test(nm.slice(6)), y: 0, ph: wheels.length * 1.7 });
    ground = Math.min(ground, bb.min.y); rad = r;
  }
  if (!wheels.length) { const bb = new THREE.Box3().setFromObject(kart); ground = bb.min.y; }

  // 핸들
  const sw = kart.getObjectByName('Steering_Wheel'), wc = V(meta.Steering_Wheel || [0, 0.9, -0.17]);
  if (sw && eq.wheel) swapWheel(sw, eq.wheel, wc.clone(), none);
  if (eq.engine) { const b = V(meta.Booster_L_Glow || [0, 0.55, 1.1]); addEngine(kart, eq.engine, new THREE.Vector3(0, b.y + 0.1, b.z - 0.06), none, kartId); }
  const hold = holdOf(sw, wc, bike), seat = V(meta.Seat_Cushion || meta.Rider_Seat || [0, 0.5, 0.18]);
  let steerWheel = null;
  if (sw) { const p = new THREE.Group(); p.position.copy(wc); bodyG.add(p); p.updateMatrixWorld(true); p.attach(sw); steerWheel = p; }

  // 발 자리
  hold.seat = seat;
  { const ft = meta.Foot || meta.Pedal, x = bike ? 0.285 : 0.1, z = bike ? seat.z - 0.075 : seat.z - 0.41; if (ft) hold.feet = V(ft); else if (bike) hold.feet = new THREE.Vector3(x, seat.y - 0.3, z); else { const y = floorAt(kart, x, z - 0.03, seat.y + 0.03); hold.feet = new THREE.Vector3(x, clamp(y < 0 ? seat.y - 0.04 : y + 0.055, seat.y - 0.16, seat.y + 0.03), z); } }

  // 캐릭터
  const ch = new THREE.Group(); ch.name = 'Rider'; bodyG.add(ch);
  const shape = charShape(charId), { mat, depth, U } = charMaterial(charId), rig = new Rig(charId, hold, U);
  const headG = new THREE.Group(); headG.matrixAutoUpdate = false; ch.add(headG);
  const gog = gear.gog && makeGoggles(gear.gog, none); if (gog) { const k = 0.56; gog.scale.setScalar(k); gog.position.set(0, 0.677 - DROP - 0.985 * k, -0.012); headG.add(gog); }
  headG.matrix.copy(rig.headM);

  holder.rotation.y = Math.PI;              // 앞을 +Z 로
  holder.position.y = -ground;
  const root = new THREE.Group(); root.add(holder);
  const q = new THREE.Quaternion(), qs = new THREE.Quaternion(), p = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), I = new THREE.Quaternion(), O = [0, 0, 0], Z0 = new THREE.Vector3(), sj = [wc.x, wc.y, wc.z];
  let lod = null, body = null;
  if (!opts.race) { body = new THREE.Mesh(shape.geo, mat); body.customDepthMaterial = depth; body.frustumCulled = false; ch.add(body); }
  else {
    await lodReady; holder.updateMatrixWorld(true);
    const inv = holder.matrixWorld.clone().invert(), list = [], put = (m, bone, glow) => {
      const g = glow ? bakeGeo(m) : m.geometry.clone(), mt = new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld); g.applyMatrix4(mt);
      if (glow) { const c = g.attributes.color.array, e = m.material.emissive, n = c.length / 3; if (e && e.getHex()) for (let i = 0; i < n; i++) { c[i * 3] = e.r; c[i * 3 + 1] = e.g; c[i * 3 + 2] = e.b; } g.attributes.kind.array.fill(2); }
      if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); list.push(tag(g, bone)); pull(m);
    };
    const boneOf = o => { for (let p = o; p; p = p.parent) { if (p === steerWheel) return STEER; if (p === headG) return HEAD; const i = wheels.findIndex(w => w.steerP === p); if (i >= 0) return WHEEL + i; } return BODY; };
    const ms = []; holder.traverse(o => { if (o.isMesh && o.geometry !== NONE && shown(o, holder)) ms.push(o); });
    const hg = headG.matrix.clone().invert(), rt = rig.shift();
    for (const m of ms) { const b = boneOf(m); if (b === HEAD) { if (!m.userData.baked) continue; const g = m.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld)).applyMatrix4(hg).translate(rt.x, rt.y, rt.z); list.push(tag(g, HEAD)); pull(m); } else if (m.userData.baked) put(m, b); else if (!m.material.transparent && m.material.visible !== false) put(m, b, true); }
    holder.traverse(o => { if (o.isMesh && !o.visible) o.layers.disableAll(); });
    const kartGeo = mergeGeometries(list, false); list.forEach(g => g.dispose());
    const cg = charLight(charId).clone().translate(rt.x, rt.y, rt.z), all = mergeGeometries([cg, kartGeo], false); cg.dispose();
    all.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.6, 0), 2.1);
    rig.solve(); setBones(0, 0);
    // 먼 모습: 지금 자세로 굳혀 단순화
    const froz = frozenGeo(all, U, shape.D, rt.toArray()); froz.computeBoundingSphere(); froz.boundingSphere.radius += 0.1; const fg = addEyes(lighter(froz, 0.0065), froz.userData.eyes), fb = new THREE.Mesh(fg, ghost); fb.userData.baked = true; fb.customDepthMaterial = inset; fb.name = 'far';
    kartGeo.dispose();
    body = new THREE.Mesh(all, mat); body.userData.baked = true; body.name = 'near'; holder.add(body, fb);
    const near = [body]; holder.traverse(o => { if (o.isMesh && o !== body && o !== fb && o.geometry !== NONE && o.visible) near.push(o); });
    const fmat = toonMat(); let isFar = null;
    lod = { body: fb, near: body, setFar(f) {
      if (isFar === f) { return; } isFar = f; fb.material = f ? fmat : ghost; fb.visible = f || fb.castShadow; fb.receiveShadow = false;
      for (const m of near) if (f) m.layers.disableAll(); else m.layers.enable(0);
    }, get far() { return !!isFar; } };
    rig.pre = bodyG.matrix.elements;
  }
  const extra = attachGear(root, gear, kartId);
  // 부스터 불꽃 위치 (root 좌표) · 오일: 부스터 불꽃 색 · 드리프트 불꽃 색
  const flames = []; for (const nm of ['Booster_L_Glow', 'Booster_R_Glow']) if (meta[nm]) flames.push(new THREE.Vector3(-meta[nm][0], meta[nm][1] - ground, -meta[nm][2]));
  const eo = partById(eq.eoil), mo = partById(eq.moil);

  // ---------- 움직임
  function setBones(ang, th) {          // 한 덩어리일 때 차체·바퀴·핸들 뼈
    const out = U.uB.value, B = bodyG.matrix.elements; putBone(out, BODY, I, Z0, O, B);
    for (let i = 0; i < wheels.length; i++) { const w = wheels[i]; q.setFromAxisAngle(Y, w.steerP.rotation.y).multiply(qs.setFromAxisAngle(X, w.spin.rotation.x)); p.copy(w.c); p.y += w.y; putBone(out, WHEEL + i, q, p, w.j, null); }
    putBone(out, STEER, q.setFromAxisAngle(hold.ax, -th), wc, sj, B);
  }
  let spinAng = 0, t0 = Math.random() * 10, dist = 0, v0 = null, wasAir = false, jolt = 0;
  const st = { steer: 0, drift: 0, lat: 0, lon: 0, y: 0, vy: 0, roll: 0, vr: 0, pitch: 0, vp: 0, lean: 0, drop: 0 }, inp = { speed: 0, steer: 0, drift: 0, boost: false, accel: 0, air: false, hit: false, bubble: false, win: false, lose: false, item: null, passed: 0, look: 0, lat: 0, lon: 0, tilt: 0 };
  // s: {speed, steer(-1~1 오른쪽 +), drift(-1/0/1), boost, accel, hit, win, dt} + 있으면 쓰는 값 {air, bubble, item, passed, look, lose}
  function update(s) {
    const dt = Math.min(0.05, s.dt ?? 0.016), v = s.speed || 0, air = !!s.air; t0 += dt;
    st.steer += ((s.steer || 0) - st.steer) * Math.min(1, dt * 10); st.drift += ((s.drift || 0) - st.drift) * Math.min(1, dt * 8);
    const sp = Math.min(1, Math.abs(v) / 40), acc = v0 === null || dt <= 0 ? 0 : clamp((v - v0) / dt / 22, -1.6, 1.6); v0 = v;
    st.lat += (clamp(st.steer * sp * 0.75 + st.drift * 0.75, -1.2, 1.2) - st.lat) * Math.min(1, dt * 7); st.lon += (acc - st.lon) * Math.min(1, dt * 6);
    // 서스펜션: 바퀴는 노면을 따라 잔잔히 튀고, 차체는 용수철로 늦게 따라옴
    dist += v * dt; const rough = sp * 0.008, rev = Math.abs(v) < 1.5 && (s.accel || 0) > 0 ? Math.sin(t0 * 73) * 0.0022 : 0;
    st.drop += ((air ? 1 : 0) - st.drop) * Math.min(1, dt * (air ? 9 : 24)); let hit = 0; if (wasAir && !air) hit = -1.15; wasAir = air; st.vy += hit; jolt += ((hit ? -2.4 : 0) - jolt) * Math.min(1, hit ? 1 : dt * 7);
    let avg = 0, tl = 0, tp = 0; for (let i = 0; i < wheels.length; i++) { const w = wheels[i]; w.y = rough * (Math.sin(dist * 1.9 + w.ph) * 0.6 + Math.sin(dist * 4.3 + w.ph * 2.3) * 0.4) - st.drop * 0.055; avg += w.y; tl += w.y * Math.sign(w.c.x); tp += w.y * Math.sign(w.c.z); }
    avg /= wheels.length || 1; const n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n;
    for (let k = 0; k < n; k++) { st.vy += ((avg * 0.6 - st.y) * 260 - st.vy * 15) * h; st.y = clamp(st.y + st.vy * h, -0.075, 0.07); st.vr += ((-st.lat * 0.06 + tl * 0.5 - st.roll) * 190 - st.vr * 14) * h; st.roll += st.vr * h; st.vp += ((st.lon * 0.045 - (s.boost ? -0.02 : 0) + tp * 0.25 - st.pitch) * 170 - st.vp * 13) * h; st.pitch += st.vp * h; }
    // 차체: 커브 바깥으로 기울고, 가속하면 앞이 들리고, 멈추면 숙음. 두 바퀴 카트는 통째로 안쪽으로 눕힘
    bodyG.position.y = st.y + rev; bodyG.rotation.set(st.pitch, 0, -st.roll * (bike ? 0.4 : 1));
    if (bike) { st.lean += (clamp(st.steer * (0.08 + sp * 0.27) + st.drift * 0.16, -0.42, 0.42) - st.lean) * Math.min(1, dt * 7); holder.rotation.z = -st.lean; }
    spinAng = (spinAng + v * dt / rad) % (Math.PI * 200);
    const ang = -(st.steer * 0.42 - st.drift * 0.5), th = -ang * (hold.fixed ? 0.2 : bike ? 1 : 1.9), far = lod && lod.far;
    for (const w of wheels) { w.spin.rotation.x = -spinAng * rad / w.r; if (w.front) w.steerP.rotation.y = ang; w.steerP.position.y = w.c.y + w.y; }
    if (steerWheel) steerWheel.quaternion.setFromAxisAngle(hold.ax, -th);
    if (!far && ch.visible) {
      bodyG.updateMatrix(); if (lod) setBones(ang, th);
      inp.speed = v; inp.steer = st.steer; inp.drift = s.drift || 0; inp.boost = !!s.boost; inp.accel = s.accel || 0; inp.air = air; inp.hit = !!s.hit; inp.bubble = !!s.bubble; inp.win = !!s.win; inp.lose = !!s.lose; inp.item = s.item || null; inp.passed = s.passed || 0; inp.look = s.look || 0; inp.lat = st.lat; inp.lon = st.lon; inp.tilt = bike ? st.lean : 0;
      rig.update(dt, inp, th, jolt); headG.matrix.copy(rig.headM); headG.matrixWorldNeedsUpdate = true;
    }
    if (extra) extra.update(dt, { speed: v, steer: st.steer });
  }
  if (!opts.race) update({ dt: 0 });
  return { root, holder, kart, ch, rig, wheels, lines: none, flames, update, lod, bike, extra, flameCol: eo && eo.look.flame, sparkCol: mo && mo.look.spark, length: 2.6 };
}
// 캐릭터만 (그림 굽기용): 앞 -Z, 방석 윗면이 y=0
export function buildChar(id) {
  const g = new THREE.Group(), { mat, depth, U } = charMaterial(id), hold = { bike: false, c: new THREE.Vector3(0, 0.3, -0.42), ax: new THREE.Vector3(0, Math.sin(0.5), Math.cos(0.5)), r: 0.155, half: 0.3, seat: new THREE.Vector3(), feet: new THREE.Vector3(0.1, -0.03, -0.41) };
  const rig = new Rig(id, hold, U), m = new THREE.Mesh(charShape(id).geo, mat); m.customDepthMaterial = depth; m.frustumCulled = false; g.add(m); g.userData.rig = rig; return g;
}
