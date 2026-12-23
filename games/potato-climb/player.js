/* 비커 감자 탈출기 · 감자 인간: 팔이 집게를 따라 움직임 */
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {glassMat} from './props.js';
import {C} from './physics.js';
const RIG = {"L":{"sh":[0.18817,0.92798,-0.1026],"el":[0.35529,0.74146,-0.14656],"wr":[0.48825,0.57712,0.00893],"mid":[0.42177,0.65929,-0.06881],"U":[-0.46373,0.38032,0.80019],"D":[0.45551,-0.67232,0.58352],"N":[-0.75991,-0.6351,-0.13854],"off":[0.02289,-0.07858,0.05061]},"R":{"sh":[-0.18817,0.92798,-0.1026],"el":[-0.35529,0.74146,-0.14656],"wr":[-0.48825,0.57712,0.00893],"mid":[-0.42177,0.65929,-0.06881],"U":[0.46373,0.38032,0.80019],"D":[-0.45551,-0.67232,0.58352],"N":[0.75991,-0.6351,-0.13854],"off":[-0.02289,-0.07858,0.05061]},"head":[0.0,1.08895,-0.06589]};
const V = (a) => new T.Vector3(a[0], a[1], a[2]);
const K = 1.35, XT = (.255 + .16 + .25 + .045) * K, ZR = .3;      // 집게 배율, 자루 원점에서 갈고리 중심까지
const HD = .088 * K;                                              // 갈고리 중심이 자루 축보다 내려온 정도
const cl = (v, a, b) => v < a ? a : v > b ? b : v;
function frame(d, p, m) { const x = d.clone().normalize(), z = x.clone().cross(p).normalize(), y = z.clone().cross(x); return (m || new T.Matrix4()).makeBasis(x, y, z); }
const rotFrom = (a, b) => new T.Quaternion().setFromRotationMatrix(b.clone().multiply(a.clone().transpose()));
export async function loadPlayer(url) {
  const g = typeof url === 'string' ? await new GLTFLoader().loadAsync(url) : await new GLTFLoader().parseAsync(url, ''), src = g.scene, by = n => src.getObjectByName(n);
  const root = new T.Group(), man = new T.Group(), tong = new T.Group(), pot = new T.Group(), head = new T.Group();
  root.add(pot, man); man.add(head);
  const rig = by('Rig'), bones = {}; man.add(rig);
  src.updateMatrixWorld(true); rig.updateMatrixWorld(true);
  const inv = rig.matrixWorld.clone().invert();
  rig.traverse(o => { if (o.isBone) { bones[o.name.replace('.', '')] = o; o.userData.rest = inv.clone().multiply(o.matrixWorld); } if (o.isMesh) { o.frustumCulled = false; o.castShadow = true; o.receiveShadow = true; } });
  man.add(by('Shoes'));
  const po = by('Potato'); head.add(po); head.position.set(0, 1.089 + .02, -.066); po.position.set(0, .06, .03);
  po.rotation.set(.03, .1, -.05);
  const beaker = by('Beaker'), water = by('Water'), marks = by('Marks'); pot.add(water, marks, beaker);
  beaker.material = glassMat(0x9fb4bc); beaker.renderOrder = 4; marks.renderOrder = 5;
  const uW = {value: new T.Vector3()}; water.material = new T.MeshPhysicalMaterial({color: 0x3f9ab8, transparent: true, opacity: .34, roughness: .05, depthWrite: false}); water.renderOrder = 2;
  water.material.onBeforeCompile = q => { q.uniforms.uW = uW; q.vertexShader = 'uniform vec3 uW;\n' + q.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=position; float wk=smoothstep(.05,.29,position.y); transformed.y+=wk*(position.x*uW.x+position.z*uW.y+sin(position.x*14.+uW.z)*.006);'); };
  for (const n of ['TongA', 'TongB', 'TongAHandle', 'TongBHandle', 'TongARing', 'TongBRing', 'Rivet']) { const o = by(n); tong.add(o); o.castShadow = true; }
  man.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  const qa = by2(tong, 'TongA').quaternion.clone(), qb = by2(tong, 'TongB').quaternion.clone(), A = by2(tong, 'TongA'), B = by2(tong, 'TongB'), Y = new T.Vector3(0, 1, 0);
  root.add(tong); tong.scale.setScalar(K);
  const arms = ['L', 'R'].map((s, i) => {
    const r = RIG[s], sh = V(r.sh), el = V(r.el), wr = V(r.wr), U = V(r.U), D = V(r.D), N = V(r.N), pl = el.clone().sub(sh).cross(wr.clone().sub(el));
    return {s, sg: i ? -1 : 1, sh, el, wr, off: V(r.off), la: el.distanceTo(sh), lb: wr.distanceTo(el), fu: frame(el.clone().sub(sh), pl), ff: frame(wr.clone().sub(el), pl), fh: new T.Matrix4().makeBasis(U, D, N), chir: Math.sign(U.clone().cross(D).dot(N)), q: null};
  });
  const tm = new T.Matrix4(), one = new T.Vector3(1, 1, 1);
  const setBone = (n, rest, q, pos) => { const b = bones[n]; if (!b) return; tm.makeRotationFromQuaternion(q); const p = pos.clone().sub(rest.clone().applyQuaternion(q)); tm.setPosition(p); b.matrix.copy(tm).multiply(b.userData.rest); b.matrixAutoUpdate = false; b.matrix.decompose(b.position, b.quaternion, b.scale); b.matrixWorldNeedsUpdate = true; };
  let open = 0, yaw = 0, tilt = 0, hw = 0, hwv = 0, sl = 0, slv = 0, pvx = 0, pvy = 0, hy = 0;
  function update(s, x, y, tx, ty, dt, t) {
    root.position.set(x, y, 0);
    const ax = (s.vx - pvx) / Math.max(dt, .004), ay = (s.vy - pvy) / Math.max(dt, .004); pvx = s.vx; pvy = s.vy;
    // 기울기·출렁임 (보기용)
    const want = s.ground ? Math.atan2(-s.gn[0], s.gn[1]) * .7 : cl(-s.vx * .035, -.22, .22); tilt += (want - tilt) * Math.min(1, dt * 9); root.rotation.z = tilt;
    slv += (-sl * 60 - slv * 2.6 - cl(ax, -60, 60) * .35) * dt; sl = cl(sl + slv * dt, -.5, .5); uW.value.set(-tilt * .9 + sl, sl * .25, t * 5);
    hwv += (-hw * 130 - hwv * 9 - cl(ax, -90, 90) * .45) * dt; hw = cl(hw + hwv * dt, -.3, .3);
    // 집게 놓기 (root 좌표)
    const c = Math.cos(-tilt), sn = Math.sin(-tilt), wx = tx - x, wy = ty - y, lx = wx * c - wy * sn, ly = wx * sn + wy * c;
    const px = C.sx, py = C.sy - .06; let dx = lx - px, dy = ly - py; const r = Math.hypot(dx, dy) || 1e-5; dx /= r; dy /= r;
    const pull = cl((r - .4) / .9, 0, 1) * .3, pv = new T.Vector3(px + dx * pull, py + dy * pull, ZR), roll = Math.asin(cl(s.roll, -1, 1));
    // 자루 축은 갈고리 중심보다 HD만큼 위 → 방향 보정
    const tip = new T.Vector3(lx, ly, .03), down = new T.Vector3(dy * s.roll, -dx * s.roll, Math.sqrt(Math.max(0, 1 - s.roll * s.roll)));
    const axis = tip.clone().addScaledVector(down, -HD).sub(pv).normalize(), dn = down.addScaledVector(axis, -down.dot(axis)).normalize(), nn = axis.clone().cross(dn).negate();
    tm.makeBasis(axis, dn.clone().negate(), nn); tong.quaternion.setFromRotationMatrix(tm);
    tong.position.copy(tip).addScaledVector(dn, -HD).addScaledVector(axis, -XT);
    const near = pv.clone().sub(tong.position).dot(axis);
    open += ((s.bite > 0 ? -.01 : s.wantBite || s.opening ? .17 : .05) - open) * Math.min(1, dt * 22); const q1 = new T.Quaternion(); A.quaternion.copy(qa).multiply(q1.setFromAxisAngle(Y, open)); B.quaternion.copy(qb).multiply(q1.setFromAxisAngle(Y, -open));
    // 몸 돌리기
    yaw += (cl(dx * .75, -.6, .6) - yaw) * Math.min(1, dt * 10); man.rotation.y = yaw; hy += (cl(dx * .5, -.5, .5) - hy) * Math.min(1, dt * 7);
    head.rotation.set(cl(-dy * .16, -.16, .16), hy, hw - tilt * .5);
    man.updateMatrix(); const mi = man.matrix.clone().invert(), qi = man.quaternion.clone().invert();
    const ux = axis.clone().applyQuaternion(qi), swap = cl(dx * 3, -1, 1);
    for (const a of arms) {
      const at = cl(near, -.02, .4 * K) + a.sg * swap * .1 + (a.sg > 0 ? .02 : -.02), gp = tong.position.clone().addScaledVector(axis, at).applyMatrix4(mi);
      const U = ux.clone(); if (U.y < -.35 && a.flip !== 1) a.flip = 1; else if (U.y > -.15) a.flip = 0; if (a.flip) U.negate();
      const D = gp.clone().sub(a.sh).multiplyScalar(.6).add(new T.Vector3(-a.sg * .12, .05, .25)); D.addScaledVector(U, -D.dot(U)).normalize(); const N = U.clone().cross(D).multiplyScalar(a.chir);
      const qh = rotFrom(a.fh, new T.Matrix4().makeBasis(U, D, N)); if (!a.q) a.q = qh.clone(); else a.q.slerp(qh, Math.min(1, dt * 20));
      const w = gp.sub(a.off.clone().applyQuaternion(a.q)), d = w.clone().sub(a.sh); let L = d.length(); const mx = (a.la + a.lb) * .985; if (L > mx) { d.multiplyScalar(mx / L); L = mx; w.copy(a.sh).add(d); }
      const u = d.clone().multiplyScalar(1 / L), pole = new T.Vector3(a.sg * .8, -1, -.25); pole.addScaledVector(u, -pole.dot(u)).normalize(); const k = (a.la * a.la - a.lb * a.lb + L * L) / (2 * L), h = Math.sqrt(Math.max(0, a.la * a.la - k * k)), e = a.sh.clone().addScaledVector(u, k).addScaledVector(pole, h);
      const pl = e.clone().sub(a.sh).cross(w.clone().sub(e)); if (pl.lengthSq() < 1e-9) pl.copy(pole).cross(u);
      const q0 = rotFrom(a.fu, frame(e.clone().sub(a.sh), pl)), qf = rotFrom(a.ff, frame(w.clone().sub(e), pl));
      // 아래팔 비틀림
      const f = w.clone().sub(e).normalize(), rel = a.q.clone().multiply(qf.clone().invert()); if (rel.w < 0) rel.set(-rel.x, -rel.y, -rel.z, -rel.w); const tw = 2 * Math.atan2(rel.x * f.x + rel.y * f.y + rel.z * f.z, rel.w), qt = new T.Quaternion().setFromAxisAngle(f, tw * .55).multiply(qf), ql = new T.Quaternion().setFromAxisAngle(f, tw * .15).multiply(qf);
      setBone('UA_' + a.s, a.sh, q0, a.sh); setBone('LA_' + a.s, a.el, ql, e); setBone('LT_' + a.s, a.el, qt, e); setBone('HA_' + a.s, a.wr, a.q, w);
    }
  }
  return {root, update};
}
function by2(g, n) { return g.children.find(o => o.name === n); }
