// 레이스 화면: 트랙·카트 그리기 · 카메라 · 효과 · 소리 · HUD · 미니맵
import { labStart } from './brain.js';
import * as Look from './look.js';
import { toonU } from './toon.js';
import * as THREE from 'three';
import { buildTrack } from './track.js';
import { Race } from './race.js';
import { buildRacer } from './rider.js';
import { surf } from './path.js';
import { ITEMS } from './data.js';
import { FX, FLAME, Particles, Waves, Skids, Trails, Shadows, Bolts, setFxLight, makeFlames, makeMine, makeShield, makeExceedAura, makeDizzy, makeSpeedLines, makeTarget, itemBoxParts, themeFx, makeThemedMissile, makeThemedBubble, makeThemedPeel } from './fx.js';
import { audio } from './audio.js';
import { input } from './input.js';
import { pictoSvg, ITEM_HELP } from './icons.js';

const $ = id => document.getElementById(id);
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const wrapA = a => { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; };
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const rnd = k => (Math.random() - 0.5) * k;
const fmt = t => { if (!(t > 0)) t = 0; const m = Math.floor(t / 60), s = t - m * 60; return String(m).padStart(2, '0') + ':' + s.toFixed(2).padStart(5, '0'); };
export { fmt };
// 맵 분위기에 맞는 배경음악
export const bgmOf = m => /neuron|cave|space|retina|abyss/.test(m.theme) ? 'night' : /immune|canyon|factory|kidney|acid|brain|gut/.test(m.theme) ? 'funk' : 'race';

// 아이템 그림 (icons.js)
export const itemSvg = k => pictoSvg(k);

const RACER_COL = ['#f2b53a', '#35c8b4', '#e86aa6', '#4f94f0', '#8cc63f', '#f08442', '#a673ea', '#e85d5d'];
const SPARK = ['#ffb347', '#4fb4ff', '#e45cff'], PAPER = ['#e8405a', '#f2b830', '#2f9be8', '#56b848', '#9a63e0', '#f4f6fa'];
// 바닥마다 다른 타이어 자국 색 · 먼지
const FLOOR = { asphalt: ['#14141a', 0.6], dirt: ['#3a281a', 0.55], snow: ['#8fa6ba', 0.5], wet: ['#101820', 0.38] };

// 매 프레임 쓰는 계산용 그릇 (새로 만들지 않음)
const _f = {}, _f2 = {}, _sf = {}, _o = { s: 0, d: 0, bs: 0, br: null, y: 0 };
const pos = V3(), F = V3(), U = V3(), TT = V3(), R = V3(), X = V3(), w0 = V3(), w1 = V3(), w2 = V3(), fc = V3(), s1 = V3(1, 1, 1);
const M = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), eul = new THREE.Euler(), YAX = V3(0, 1, 0), XAX = V3(1, 0, 0);

export class RaceView {
  constructor(renderer, scene, camera) {
    this.renderer = renderer; this.scene = scene; this.camera = camera;
    this.root = new THREE.Group(); scene.add(this.root);
    this.tmpF = {}; this.tmpF2 = {};
    this.paused = false; this.camDist = 1; this.shake = 0; this.time = 0;
    this.cam = { pos: V3(), up: V3(0, 1, 0), h: 0, init: false, look: V3(), want: V3(), last: V3(), dip: 0, dipV: 0, side: 0, roll: 0, back: 0, tun: 0, gore: 0 };
    this.hudCache = {}; this.timers = new Set();
    this.labels = [];
  }

  // cfg: {map, mode, laps, difficulty, online, racers:[{id,name,kart,char,paint,player,remote,skill}], quality, face(racer) → 얼굴 그림 주소}
  async load(cfg, progress = () => {}) {
    this.cfg = cfg;
    progress(0.05, '트랙 만드는 중…');
    const track = this.track = await buildTrack(cfg.map, { quality: cfg.quality });
    this.root.add(track.group);
    this.scene.fog = track.fog;
    this.scene.environment = Look.envFor(this.renderer, track.theme.sky, track.theme.ground, track.map.theme); this.scene.environmentIntensity = track.theme.night ? 0.6 : 0.75;
    this.scene.background = new THREE.Color(track.theme.fog);
    { const th = track.theme; toonU.sky.value.set(th.night ? '#c9c4ff' : '#ffffff').lerp(new THREE.Color(th.sky[1]), 0.35); toonU.low.value.set(th.ground).lerp(new THREE.Color('#ffffff'), 0.15); toonU.amb.value = th.night ? 0.75 : 0.42; }
    setFxLight(track);
    progress(0.55, '레이서 준비 중…');
    const race = this.race = new Race(track, { mode: cfg.mode, laps: cfg.laps, online: cfg.online, difficulty: cfg.difficulty, fair: cfg.fair });
    cfg.racers.forEach(o => race.add(o));
    race.grid();
    // 카트 모델
    let n = 0;
    await Promise.all(race.racers.map(async (r, i) => {
      const vis = await buildRacer(r.kart, r.char, r.paint, { race: true, parts: r.parts, gear: r.gear });
      r.visual = vis; r.color = RACER_COL[i % RACER_COL.length]; r._pos = null;
      vis.fl = makeFlames(vis);
      Object.assign(vis, { idx: i, spin: 0, flip: 0, skid: [null, null], skidN: 0, lv: 0, tr: null, tilt: 0, vv: 0, place: 0, used: '', land: 0, passed: 0, look: 0 });
      vis.root.traverse(o => { if (o.isMesh && o !== vis.fl.mesh) { o.castShadow = false; o.receiveShadow = cfg.quality !== 'low'; } });
      if (vis.lod) { vis.lod.body.castShadow = cfg.quality !== 'low'; vis.lod.setFar(false, true); }
      this.root.add(vis.root);
      progress(0.55 + 0.35 * (++n / race.racers.length), '레이서 준비 중…');
    }));
    // 효과 (기기 등급마다 양을 다르게)
    const low = this.low = cfg.quality === 'low'; this.rate = low ? 0.4 : cfg.quality === 'mid' ? 0.7 : 1;
    const themeKey = this.themeKey = track.map.theme; this.tfx = themeFx(themeKey);
    const fl = FLOOR[this.tfx.floor] || FLOOR.asphalt;
    this.parts = new Particles(low ? 380 : cfg.quality === 'mid' ? 800 : 1300); this.root.add(this.parts.points);
    this.skids = new Skids(low ? 500 : 1500, fl[0], fl[1]); this.root.add(this.skids.mesh);
    this.waves = new Waves(low ? 6 : 14); this.root.add(this.waves.g);
    this.trails = new Trails(race.racers.length * 2, low ? 10 : 18); this.root.add(this.trails.mesh);
    this.lines = makeSpeedLines(low ? 36 : 64); this.root.add(this.lines.mesh);
    this.shadows = new Shadows(race.racers.length, low ? 0.62 : 0.5); this.root.add(this.shadows.g);
    this.bolts = new Bolts(4); this.root.add(this.bolts.mesh);
    this.target = makeTarget(); this.target.visible = false; this.root.add(this.target);
    // 아이템 캡슐 (한 번에 그리기, 맵 주제 색)
    const bp = itemBoxParts(themeKey, low), nB = Math.max(1, race.items.length);
    const body = new THREE.InstancedMesh(bp.body, bp.bodyMat, nB), ground = new THREE.InstancedMesh(bp.ground, bp.groundMat, nB);
    race.items.forEach((b, i) => { b.col = bp.T.cols[i % bp.T.cols.length]; const c = new THREE.Color(b.col); body.setColorAt(i, c); ground.setColorAt(i, c); });
    for (const m of [ground, body]) { m.frustumCulled = false; this.root.add(m); m.visible = cfg.mode === 'item' && race.items.length > 0; }
    ground.renderOrder = 2; body.renderOrder = 3;
    this.boxes = { ground, body, u: bp.u, pop: new Float32Array(nB).fill(1) };
    this.projMeshes = new Map();
    this.passing = [0, 1, 2].map(() => ({ r: null, d: 99, v: 0, dv: 0, pan: 0 }));
    this.makeLabels();
    this.prepMini();
    this.setHudMode();
    this.cam.init = false;
    this.endFired = false;
    this.sendT = 0; this.propN = 0;
    progress(1, '출발 준비!');
    return race;
  }

  later(f, ms) { const id = setTimeout(() => { this.timers.delete(id); if (!this.gone) f(); }, ms); this.timers.add(id); }
  dispose() {
    this.gone = true; for (const t of this.timers) clearTimeout(t); this.timers.clear(); clearTimeout(this._fl);
    audio.stopLoops();
    if (this.track && this.track.sun && this.track.sun.shadow) this.track.sun.shadow.dispose();
    this.scene.environment = null;
    this.scene.remove(this.root);
    this.root.traverse(o => {
      if (o.isInstancedMesh) o.dispose();
      if (o.geometry && !o.geometry.userData.cached) o.geometry.dispose();
      const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      for (const m of ms) if (m && !m.userData.cached && !m.name) { if (m.map && !m.map.userData.cached) m.map.dispose(); m.dispose(); }
    });
    for (const l of this.labels) l.el.remove();
    this.labels = [];
    this.scene.fog = null;
  }

  // ---------- 매 프레임
  update(dt) {
    const race = this.race, pl = race.player;
    // 입력
    if (pl && !this.paused && !this.autopilot) {
      const st = input.state();
      pl.input.throttle = st.throttle; pl.input.brake = st.brake; pl.input.left = st.left; pl.input.right = st.right; pl.input.drift = st.drift;
      // 터치 자동가속: 출발 전에는 드리프트(또는 가속) 버튼이 스타트 키, 달리는 중엔 드리프트 버튼 톡 = 순간 부스터
      const auto = input.touchUsed && input.autoAccel;
      if (auto && race.state === 'count') pl.input.throttle = st.drift || !!input.t.accel;
      pl.phys.instantByDrift = auto;
      for (const a of input.take()) {
        if (a === 'item') race.useItem(pl, 0);
        else if (a === 'exceed') race.useExceed(pl);
        else if (a === 'item2') race.useItem(pl, 1);
        else if (a === 'rescue') race.rescue(pl);
        else if (a === 'pause' && this.onPause) this.onPause();
      }
    } else for (const a of input.take()) if (a === 'pause' && this.onPause) this.onPause();
    if (!this.paused || race.online) { const ff = window.BKX_FF || 1; for (let k = 0; k < ff; k++) race.update(dt); }
    const fdt = this.paused && !race.online ? 0 : dt; this.time += fdt;   // 멈춤 중에는 효과도 멈춤
    this.handleEvents();
    this.updateVisuals(fdt);
    this.updateCamera(dt);
    this.camera.updateMatrixWorld(); this.track.field.update(this.camera, !dt); this.track.moversFx.update(race.time, this.camera.position); this.track.land.update(race.time + 20, this.camera.position);
    this.updateFx(fdt);
    this.updateSound(dt);
    this.updateHud(dt);
    // 온라인: 내 상태 보내기 (초당 15번)
    if (this.onSend) { this.sendT -= dt; if (this.sendT <= 0) { this.sendT = 1 / 15; this.onSend(); } }
  }

  // 길 위의 한 점: 기운 벽(하프파이프)까지 따라감. h = 노면에서 띄우는 높이, tilt = 기울기를 직접 줄 때. P 자리 · u 위쪽 · x 오른쪽
  spot(f, d, h, P, u, x, tilt) {
    const o = surf(f, d, _sf), a = tilt === undefined ? o.a : tilt, c = Math.cos(a), s = Math.sin(a);
    u.set(f.ux * c - f.rx * s, f.uy * c - f.ry * s, f.uz * c - f.rz * s); x.set(f.rx * c + f.ux * s, f.ry * c + f.uy * s, f.rz * c + f.uz * s);
    P.set(f.px + f.rx * d + f.ux * o.y + u.x * h, f.py + f.ry * d + f.uy * o.y + u.y * h, f.pz + f.rz * d + f.uz * o.y + u.z * h);
    return f;
  }
  // 카트 위치 · 방향 (도로 틀 기준)
  placeOf(r, pos, F, U, T, R) {
    const f = this.track.at(r, this.tmpF), h = r.heading;
    this.spot(f, r.d, 0, pos, U, R, r.visual && r._pos ? r.visual.tilt : undefined);
    T.set(f.tx, f.ty, f.tz); pos.x += f.ux * r.y; pos.y += f.uy * r.y; pos.z += f.uz * r.y;
    F.copy(T).multiplyScalar(Math.cos(h)).addScaledVector(R, Math.sin(h));
    return f;
  }

  shell(vis, key, on, make, t, a) { const o = vis[key]; if (on) { if (!o) { vis[key] = make(); vis.root.add(vis[key]); } vis[key].visible = true; vis[key].userData.tick(t, a); } else if (o) o.visible = false; }

  updateVisuals(dt) {
    const race = this.race, t = this.time, P = this.parts, camPos = this.camera.position, tfx = this.tfx, rate = this.rate, fogFar = 58 * 58;
    const at = (x, y, z, o = w0) => o.set(x, y, z).applyQuaternion(q).add(pos);
    for (const r of race.racers) {
      const vis = r.visual; if (!vis) continue;
      const p = r.phys, fx = r.fx, me = r === race.player, air = !!p.airborne;
      { const f = this.track.at(r, this.tmpF), a = f.pipe && !air ? surf(f, r.d, _sf).a : 0; vis.tilt = f.pipe || Math.abs(vis.tilt) > 1e-4 ? vis.tilt + (a - vis.tilt) * (r._pos && dt ? 1 - Math.exp(-dt * (air ? 3 : 18)) : 1) : 0; }
      const f = this.placeOf(r, pos, F, U, TT, R);
      X.crossVectors(U, F).normalize(); M.makeBasis(X, U, F); q.setFromRotationMatrix(M);
      const grounded = q2.copy(q);
      // 그늘 (도로 위)
      if (fx.fall > 0 || r.fly) this.shadows.hide(vis.idx); else { this.spot(f, r.d, 0.05, w0, w1, w2, vis.tilt); const k = Math.min(1, r.y / 7); this.shadows.set(vis.idx, w0, grounded, 1 - k * 0.8, (1 + k * 0.35) * (fx.shrink > 0 ? 0.62 : 1)); }
      // 스핀 · 뒤집힘
      if (fx.spin > 0) vis.spin += dt * 13 * fx.spinDir; else { const k = Math.round(vis.spin / (Math.PI * 2)) * Math.PI * 2; vis.spin += (k - vis.spin) * Math.min(1, dt * 8); }
      vis.flip = fx.flip > 0 ? (1 - fx.flip / 1.4) * Math.PI * 2 : 0;
      if (vis.spin) q.multiply(q2.setFromAxisAngle(YAX, vis.spin));
      if (vis.flip) q.multiply(q2.setFromAxisAngle(XAX, -vis.flip));
      const sc = fx.shrink > 0 ? 0.62 : 1; vis.scale = (vis.scale ?? 1) + (sc - (vis.scale ?? 1)) * Math.min(1, dt * 10);
      vis.root.position.copy(pos); vis.root.quaternion.copy(q); vis.root.scale.setScalar(vis.scale);
      // 카메라 바로 앞을 가로막는 다른 카트는 잠깐 감춤 (내 카트가 보이게)
      const cd = me || r === this.focus || this.film ? 99 : camPos.distanceTo(pos); vis.close = cd < (vis.close ? 3.7 : 3.2);
      vis.root.visible = !vis.close && !(fx.invuln > 0 && fx.invuln < 1.8 && !fx.hitT && Math.floor(t * 12) % 2 === 0);
      // 옆 카트를 쳐다봄 · 추월
      let look = 0; for (const o of race.racers) if (o !== r) { const ds = this.track.rel(o, r); if (ds > -3 && ds < 7) { const dd = o.d - r.d; if (Math.abs(dd) < 5 && Math.abs(dd) > 1) { look = clamp(dd / 2.5, -1, 1); break; } } }
      vis.look += (look - vis.look) * Math.min(1, dt * 5);
      if (vis.place && vis.place !== r.place && race.state === 'race' && !r.finished) vis.passed = r.place < vis.place ? 1 : -1; vis.place = r.place;
      const steer = r.isRemote ? 0 : (r.input.right ? 1 : 0) - (r.input.left ? 1 : 0);
      vis.update({ speed: p.forwardSpeed, steer, drift: p.drift.active ? p.drift.direction : 0, boost: p.boost.nitroActive || p.boost.miniActive || p.boost.exceedActive,
        hit: fx.spin > 0 || fx.flip > 0, bubble: fx.bubble > 0, win: r.finished && !r.dnf && r.place <= 3, lose: !!r.finished && (r.dnf || r.place > 3), accel: r.input.throttle ? 1 : r.input.brake ? -1 : 0, dt,
        air, item: vis.used, passed: vis.passed, look: vis.look, landing: vis.land });
      vis.used = ''; vis.passed = 0; vis.land = 0; if (air) vis.vv = p.verticalVelocity || 0;
      const b = p.boost, kind = b.exceedActive ? 'exceed' : b.nitroActive || fx.magnet > 0 ? 'nitro' : b.miniActive ? 'mini' : fx.draft > 0 ? 'draft' : '';
      const bk = kind === 'exceed' ? 1.3 : kind === 'nitro' ? 1.05 : kind === 'mini' ? 0.75 : kind === 'draft' ? 0.35 : 0;
      vis.fl.set(bk, t, kind, dt);
      // 카트를 감싸는 효과
      this.shell(vis, 'sh', fx.shield > 0, makeShield, t, fx.shield < 1 ? 0.55 + 0.45 * Math.sin(t * 24) : 1);
      this.shell(vis, 'bb', fx.bubble > 0, () => { const o = makeThemedBubble(this.themeKey); o.position.y = 0.85; return o; }, t);
      this.shell(vis, 'ex', b.exceedActive, makeExceedAura, t);
      this.shell(vis, 'dz', !air && (fx.spin > 0 || fx.shrink > 0 || (fx.hitT > 0 && fx.flip <= 0 && fx.bubble <= 0)), makeDizzy, t);
      // 정밀도
      const d2 = pos.distanceToSquared(camPos), fr = this.low ? 17 : 24; if (vis.lod) { vis.isFar = !me && d2 > (vis.isFar ? fr * fr : (fr + 3) * (fr + 3)); vis.lod.setFar(vis.isFar, d2 < fogFar); }
      if (!r._pos) r._pos = V3(); r._pos.copy(pos);
      if (!dt) continue;

      // ---- 가까운 카트만 연기 · 불똥 · 자국
      const near = d2 < 75 * 75, cnt = n => Math.floor(n * dt * rate * (me ? 1 : d2 < 900 ? 0.6 : 0.3) + Math.random());
      const v = p.forwardSpeed, vx = F.x * v, vy = F.y * v, vz = F.z * v, onRoad = !air && fx.fall <= 0 && !r.fly;
      const drifting = near && onRoad && p.drift.active, floor = tfx.floor, slip = Math.min(1, Math.abs(p.lateralSpeed || 0) / 14);
      const launch = near && onRoad && !drifting && r.input.throttle && v < 9 && race.state === 'race', brake = near && onRoad && r.input.brake && v > 14;
      if (drifting) {
        const c = p.drift.charge, lv = c < 28 ? 0 : c < 70 ? 1 : 2, cols = vis.sparkCol || SPARK, col = cols[lv], out = -p.drift.direction;
        if (lv > vis.lv) for (const sx of [-0.8, 0.8]) { at(sx, 0.25, -0.95); P.pop(w0, FX.flare, col, 1.5, 0.24, 0); P.burst(w0, col, me ? 12 : 5, 7, 0.07, 0.3, FX.spark, 0, 0.4); if (me && sx > 0) audio.play('charge', { rate: 1 + lv * 0.18, vol: 0.4 }); }
        vis.lv = lv;
        for (let s = 0; s < 2; s++) {
          const sx = s ? 0.78 : -0.78; at(sx, 0.1, -1.0);
          // 바닥에 맞는 연기·흙먼지·눈가루·물보라
          for (let k = cnt(15 + 13 * slip); k > 0; k--) P.emit(w0.x + rnd(0.3), w0.y + 0.16, w0.z + rnd(0.3), vx * 0.3 + R.x * out * 2.4 + rnd(1.5), vy * 0.3 + U.y * (0.5 + Math.random() * 0.8), vz * 0.3 + R.z * out * 2.4 + rnd(1.5), floor === 'asphalt' ? '#dfe2e8' : tfx.dust, 0.5 + Math.random() * 0.4, 0.55 + Math.random() * 0.5, floor === 'asphalt' ? FX.tyre : floor === 'wet' ? FX.spray : FX.dust);
          if (floor === 'snow') for (let k = cnt(26); k > 0; k--) P.emit(w0.x, w0.y, w0.z, vx * 0.3 + R.x * out * 4 + rnd(3), 2 + Math.random() * 3, vz * 0.3 + R.z * out * 4 + rnd(3), '#f4f9ff', 0.07 + Math.random() * 0.08, 0.6, FX.snow);
          if (floor === 'wet') for (let k = cnt(24); k > 0; k--) P.emit(w0.x, w0.y, w0.z, vx * 0.35 + R.x * out * 4 + rnd(3), 2 + Math.random() * 3, vz * 0.35 + R.z * out * 4 + rnd(3), '#eaf4fa', 0.09, 0.45, FX.drop);
          if (floor === 'dirt') for (let k = cnt(9); k > 0; k--) P.emit(w0.x, w0.y, w0.z, vx * 0.3 + R.x * out * 4 + rnd(3), 2 + Math.random() * 3, vz * 0.3 + R.z * out * 4 + rnd(3), tfx.dust, 0.05 + Math.random() * 0.05, 0.6, FX.chunk);
          // 충전이 쌓일수록 불똥이 많고 밝게
          for (let k = cnt(16 + lv * 20); k > 0; k--) P.emit(w0.x, w0.y, w0.z, vx * 0.45 + R.x * out * (2 + Math.random() * 4) - F.x * 3 + rnd(2.4), 1.2 + Math.random() * 2.8, vz * 0.45 + R.z * out * (2 + Math.random() * 4) - F.z * 3 + rnd(2.4), Math.random() < 0.35 ? '#fff3d0' : col, 0.045 + lv * 0.012, 0.18 + Math.random() * 0.2, FX.spark);
          if (Math.random() < 0.6) P.emit(w0.x, w0.y + 0.05, w0.z, vx, vy, vz, col, 0.6 + lv * 0.25, 0.05, FX.glow, 0.5 + lv * 0.18);
        }
      } else { vis.lv = 0; if (launch || brake) for (let k = cnt(launch ? 16 : 10); k > 0; k--) { at(Math.random() < 0.5 ? -0.78 : 0.78, 0.15, -1); P.emit(w0.x, w0.y, w0.z, vx * 0.4 + rnd(1.5), 0.5, vz * 0.4 + rnd(1.5), floor === 'asphalt' ? '#dfe2e8' : tfx.dust, 0.45, 0.6, floor === 'wet' ? FX.spray : FX.tyre, 0.7); } }
      // 타이어 자국
      if (drifting || brake || (near && onRoad && fx.spin > 0 && v > 4)) {
        const kk = drifting ? 0.45 + slip * 0.55 : 0.5;
        for (let s = 0; s < 2; s++) {
          const S = vis.skid[s] || (vis.skid[s] = { a: V3(), b: V3(), s: 0, k: 0, on: false }); at(s ? 0.78 : -0.78, 0.05, -0.95); w1.copy(w0).addScaledVector(R, -0.13); w2.copy(w0).addScaledVector(R, 0.13);
          const l2 = S.a.distanceToSquared(w1); if (!S.on || l2 > 16) { S.a.copy(w1); S.b.copy(w2); S.k = 0; S.on = true; } else if (l2 > 0.12) { const l = Math.sqrt(l2); this.skids.add(S.a, S.b, w1, w2, S.s, S.s + l, S.k, kk); S.s += l; S.k = kk; S.a.copy(w1); S.b.copy(w2); }
        }
      } else for (const S of vis.skid) if (S) S.on = false;
      // 꼬리등 궤적
      if (!vis.tr) vis.tr = [this.trails.get(), this.trails.get()];
      const FC = kind === 'nitro' && vis.flameCol || FLAME[kind], rib = near && fx.fall <= 0 && (kind === 'nitro' || kind === 'mini' || kind === 'exceed') && v > 12;
      for (let s = 0; s < 2; s++) this.trails.push(vis.tr[s], at(s ? 0.66 : -0.66, 0.5, -1.25), R, rib, rib ? FC[1] : '#ffffff', kind === 'exceed' ? 0.3 : 0.2, dt);
      if (near && bk > 0.6) {
        const o = vis.fl.pts[Math.floor(Math.random() * vis.fl.pts.length)]; at(o.x, o.y, o.z - 1.1 * bk);
        for (let k = cnt(26); k > 0; k--) P.emit(w0.x + rnd(0.2), w0.y + rnd(0.2), w0.z + rnd(0.2), vx * 0.7 - F.x * 4 + rnd(2), vy * 0.7 + rnd(1.4), vz * 0.7 - F.z * 4 + rnd(2), FC[Math.random() < 0.5 ? 1 : 2], 0.05, 0.22 + Math.random() * 0.15, FX.ember);
        for (let k = cnt(9); k > 0; k--) P.emit(w0.x, w0.y, w0.z, vx * 0.45 + rnd(1), 0.4, vz * 0.45 + rnd(1), '#cfd4de', 0.4, 0.6, FX.wisp);
        if (me || d2 < 900) for (const e of vis.fl.pts) { at(e.x, e.y, e.z - 0.35); P.emit(w0.x, w0.y, w0.z, vx, vy, vz, FC[1], 1.5 * bk, 0.04, FX.glow, 0.42); }
      }
      // 빨리 달릴 때 바닥 가루 · 드래프트 바람결 · 쇼크 불꽃 · 자석 · 시상대 색종이
      if (near && onRoad && v > 26 && !drifting) { const wet = floor === 'wet'; for (let k = cnt(wet || floor === 'snow' ? 16 : floor === 'dirt' ? 12 : 4); k > 0; k--) { at(Math.random() < 0.5 ? -0.8 : 0.8, 0.12, -1.15); P.emit(w0.x, w0.y, w0.z, vx * 0.4 + rnd(1.2), 0.9, vz * 0.4 + rnd(1.2), floor === 'asphalt' ? '#c9ccd4' : tfx.dust, 0.34, 0.5, wet ? FX.spray : FX.dust, floor === 'asphalt' ? 0.4 : 0.75); if (wet && k % 2) P.emit(w0.x, w0.y, w0.z, vx * 0.4 + rnd(2), 2 + Math.random() * 2, vz * 0.4 + rnd(2), '#eaf4fa', 0.07, 0.4, FX.drop); } }
      if (near && fx.draft > 0) for (let k = cnt(26); k > 0; k--) { const a = Math.random() * 6.283; at(Math.cos(a) * 1.3, 0.8 + Math.sin(a) * 0.8, 1.6); P.emit(w0.x, w0.y, w0.z, -F.x * 12 + vx * 0.5, -F.y * 12 + vy * 0.5, -F.z * 12 + vz * 0.5, '#e8f4ff', 0.03, 0.28, FX.spark, 0.5); }
      if (near && fx.shrink > 0) for (let k = cnt(16); k > 0; k--) { at(rnd(1.7), 0.3 + Math.random() * 1.2, rnd(2)); P.emit(w0.x, w0.y, w0.z, vx, vy, vz, '#9cc4ff', 0.7, 0.09, FX.arc); }
      if (near && fx.magnet > 0 && r.magTarget && r.magTarget._pos) { const a = r.magTarget._pos; for (let k = cnt(50); k > 0; k--) { const u = Math.random(), sw = Math.sin(u * 14 - t * 9) * 0.5; P.emit(a.x + (pos.x - a.x) * u + R.x * sw, a.y + (pos.y - a.y) * u + 0.7 + Math.cos(u * 14 - t * 9) * 0.4, a.z + (pos.z - a.z) * u + R.z * sw, vx + (pos.x - a.x) * 1.2, vy, vz + (pos.z - a.z) * 1.2, k % 2 ? '#ff5468' : '#5a9bff', 0.1, 0.16, FX.ember); } }
      if (r.finished && !r.dnf && r.place <= 3 && near) for (let k = cnt(14); k > 0; k--) { at(rnd(4), 3.4, rnd(4)); P.emit(w0.x, w0.y, w0.z, vx * 0.9 + rnd(2), 1 + rnd(2), vz * 0.9 + rnd(2), PAPER[Math.floor(Math.random() * 6)], 0.2, 1.6, FX.paper); }
    }
    this.shadows.flush();
    this.updateProps(dt, t);
  }

  // 아이템 캡슐 · 투사체 · 설치물
  updateProps(dt, t) {
    const race = this.race, P = this.parts, cp = this.camera.position;
    if (this.boxes.body.visible) {
      const { ground, body, pop, u } = this.boxes; u.t.value = t; let n = 0;
      for (let i = 0; i < race.items.length; i++) {
        const b = race.items[i], f = this.track.at(b, this.tmpF2);
        pop[i] = b.alive ? Math.min(1, pop[i] + dt * 2.6) : 0;
        const k = pop[i], far = (f.px - cp.x) ** 2 + (f.pz - cp.z) ** 2 > 140 * 140, sc = k <= 0 || far ? 0 : k >= 1 ? 1 : 1 + 2.1 * (k - 1) ** 3 + 1.1 * (k - 1) ** 2, h = Math.sin(t * 2.1 + i * 0.9);
        this.spot(f, b.d, 1.2 + h * 0.1 + (b.y ? b.y - 0.9 : 0), pos, U, X); TT.crossVectors(X, U); M.makeBasis(X, U, TT); q.setFromRotationMatrix(M);
        w0.copy(pos); this.spot(f, b.d, 0.08, pos, U, X); s1.setScalar(sc * 2.4); ground.setMatrixAt(i, M.compose(pos, q, s1));
        q.multiply(q2.setFromEuler(eul.set(Math.sin(t * 1.1 + i) * 0.14, t * 0.9 + i * 0.7, Math.cos(t * 0.9 + i) * 0.12))); s1.setScalar(sc); body.setMatrixAt(i, M.compose(w0, q, s1)); n++;
      }
      ground.instanceMatrix.needsUpdate = body.instanceMatrix.needsUpdate = true;
    }
    for (const pr of race.projectiles) {
      const m = this.put(pr, pr.y || 1, t), mp = m.position; if (!dt) continue;
      const fast = pr.v || 50; TT.set(0, 0, 1).applyQuaternion(m.quaternion);
      if (pr.type === 'missile') {
        for (let k = Math.floor(dt * 70 * this.rate + Math.random()); k > 0; k--) { const u = Math.random() * fast * dt; w0.copy(mp).addScaledVector(TT, -1 - u); P.emit(w0.x, w0.y, w0.z, rnd(0.9), 0.3 + rnd(0.6), rnd(0.9), '#d9dce3', 0.34, 0.9, FX.tyre, 1.2); P.emit(w0.x, w0.y, w0.z, TT.x * fast * 0.75 + rnd(1), rnd(1), TT.z * fast * 0.75 + rnd(1), '#ffb057', 0.42, 0.1, FX.jet); }
        P.emit(mp.x - TT.x * 1.1, mp.y - TT.y * 1.1, mp.z - TT.z * 1.1, TT.x * fast, TT.y * fast, TT.z * fast, '#ff8a3a', 1.6, 0.04, FX.glow, 0.6);
      } else for (let k = Math.floor(dt * 24 * this.rate + Math.random()); k > 0; k--) P.emit(mp.x + rnd(2), mp.y + rnd(2), mp.z + rnd(2), TT.x * fast * 0.3, 0.6, TT.z * fast * 0.3, this.tfx.bub, 0.2 + Math.random() * 0.15, 0.6, FX.bubble);
    }
    for (const dr of race.drops) { const m = this.put(dr, dr.type === 'mine' ? 0.42 : 0.03, t); if (!m.userData.pop) m.userData.pop = 0.01; if (m.userData.pop < 1) { m.userData.pop = Math.min(1, m.userData.pop + dt * 4); const k = m.userData.pop; m.scale.setScalar((m.userData.sc ??= m.scale.x) * (1 - (1 - k) ** 3)); } if (dr.type === 'mine' && dt && Math.sin(t * 7) > 0 && Math.random() < 0.3) P.emit(m.position.x, m.position.y + 0.1, m.position.z, 0, 0, 0, '#ff3020', 1.5, 0.05, FX.glow, 0.4); }
    for (const [o, m] of this.projMeshes) if (m.userData.seen !== this.propN) {
      this.root.remove(m); this.projMeshes.delete(o);
      m.traverse(x => { if (x.geometry && !x.geometry.userData.cached) x.geometry.dispose(); if (x.material && !x.material.userData.cached && !x.material.name) x.material.dispose(); });
    }
    this.propN = (this.propN | 0) + 1;
  }
  put(o, y, t) {
    let m = this.projMeshes.get(o);
    if (!m) { m = o.type === 'missile' ? makeThemedMissile(this.themeKey) : o.type === 'bubble' ? makeThemedBubble(this.themeKey) : o.type === 'mine' ? makeMine() : makeThemedPeel(this.themeKey); this.projMeshes.set(o, m); this.root.add(m); if (o.type === 'peel') m.userData.yaw = Math.random() * 6; }
    m.userData.seen = this.propN | 0;
    const f = this.track.at(o, this.tmpF2); this.spot(f, o.d, y, m.position, U, X); TT.crossVectors(X, U).negate(); TT.set(f.tx, f.ty, f.tz); X.crossVectors(U, TT).normalize(); M.makeBasis(X, U, TT); m.quaternion.setFromRotationMatrix(M);
    if (m.userData.yaw) m.quaternion.multiply(q2.setFromAxisAngle(YAX, m.userData.yaw));
    m.userData.tick(t); return m;
  }

  // 입자 · 충격파 · 리본 · 번개 · 속도선 · 표적
  updateFx(dt) {
    const race = this.race, pl = race.player, t = this.time;
    if (dt) { this.parts.update(dt); this.waves.update(dt); this.skids.update(dt); this.bolts.update(dt); } this.trails.update();
    let k = 0, col = '#ffffff', warn = null;
    if (pl && pl.phys) { const b = pl.phys.boost, v = pl.speed; k = b.exceedActive ? 1 : b.nitroActive ? 0.85 : b.miniActive ? 0.55 : clamp((v - 40) / 36, 0, 0.5); if (b.exceedActive) col = '#ffd9fb'; else if (b.nitroActive) col = '#e2f3ff'; if (pl.fx.fall > 0) k = 0; }
    this.lines.set(this.paused ? 0 : k, t, col, this.camera.aspect);
    if (pl) for (const pr of race.projectiles) if (pr.type === 'missile' && pr.target === pl && pr.owner !== pl) { const d = this.track.rel(pl, pr); if (d > -4 && d < 130 && (warn === null || d < warn)) warn = d; }
    this.target.visible = warn !== null && !!pl._pos;
    if (this.target.visible) { this.target.position.copy(pl._pos).addScaledVector(this.cam.up, 0.9); this.target.quaternion.copy(this.camera.quaternion); this.target.userData.tick(t, warn < 35); this.warnT = (this.warnT || 0) - dt; if (this.warnT <= 0) { this.warnT = warn < 35 ? 0.14 : 0.34; audio.play('lock', { vol: 0.6 }); } }
    const wn = warn !== null; if (this.hudCache.warn !== wn) { this.hudCache.warn = wn; $('hud').classList.toggle('danger', wn); }
  }
  confetti(p, n = 60, R) {
    for (const sd of [-1, 1]) for (let k = n * this.rate; k > 0; k--) { const x = R ? sd * 6 : rnd(3); this.parts.emit(p.x + (R ? R.x * x : x), p.y + 1.5 + rnd(1), p.z + (R ? R.z * x : rnd(3)), rnd(7) - (R ? R.x * sd * 5 : 0), 7 + Math.random() * 9, rnd(7) - (R ? R.z * sd * 5 : 0), PAPER[Math.floor(k) % 6], 0.2 + Math.random() * 0.08, 2 + Math.random() * 1.4, FX.paper); }
  }
  // 폭발: 번쩍임 → 불덩이 → 검은 연기 + 파편 · 불똥 + 바닥을 훑는 충격파와 먼지
  boom(p, q, big = 1) {
    const P = this.parts, k = this.rate; P.pop(p, FX.flare, '#fff0d0', 7 * big, 0.16); P.pop(p, FX.glow, '#ff9a40', 10 * big, 0.3, 0.8, 0.7);
    P.burst(p, '#3a3230', 11 * k, 6.5 * big, 1.5 * big, 0.62, FX.fire, 0.6, 0.35); P.burst(p, '#2b2826', 9 * k, 4.2 * big, 1.25 * big, 1.5, FX.black, 0.9, 0.5);
    P.burst(p, '#ffb45a', 26 * k, 19 * big, 0.06, 0.6, FX.spark, 0.5, 0.3); P.burst(p, ['#33363d', '#55504a', this.tfx.dust], 12 * k, 12 * big, 0.14, 1.0, FX.chunk, 0.5, 0.5); P.burst(p, '#ff7a2a', 14 * k, 8 * big, 0.09, 0.9, FX.ember, 0.6, 0.6);
    P.burst(p, this.tfx.dust, 10 * k, 11 * big, 1.1 * big, 0.9, FX.ground, 0.25, 0, true); this.waves.add(p, q, '#ffd9a8', 9 * big, 0.32); this.waves.add(p, q, this.tfx.dust, 13 * big, 0.7, 0);
  }

  updateCamera(dt) {
    const pl = this.race.player || this.focus || this.race.order[0]; if (!pl || !pl.visual) return;
    const cam = this.camera, C = this.cam, ph = pl.phys, b = ph.boost, v = Math.max(0, pl.speed);
    this.placeOf(pl, pos, F, U, TT, R); const f = this.tmpF;
    // 드리프트 중엔 진행 방향 쪽을 보며 카트가 비스듬히 미끄러지는 모습이 보이게
    const dr = ph.drift.active && !pl.isRemote, h = dr ? ph.moveHeading + ph.slip * 0.3 : pl.heading;
    if (!C.init) { C.h = h; C.side = C.roll = C.dip = C.dipV = C.tun = 0; C.back = C.gore = 0; }
    C.h = wrapA(C.h + wrapA(h - C.h) * Math.min(1, dt * (dr ? 4 : 5)));   // 가까운 쪽으로 돎 (한 바퀴 휙 도는 화면 방지)
    fc.copy(TT).multiplyScalar(Math.cos(C.h)).addScaledVector(R, Math.sin(C.h)).normalize();
    const tun = (f.f & 16) ? 1 : 0, boost = b.nitroActive || b.exceedActive; C.tun += (tun - C.tun) * Math.min(1, dt * 3);
    const big = boost ? 0.9 : b.miniActive ? 0.45 : 0; C.back += (big - C.back) * Math.min(1, dt * (big > C.back ? 6 : 2.2));
    const dist = ([4.6, 5.6, 7.8][this.camDist] ?? 5.6) * (1 - C.tun * 0.1) + v * 0.012 + C.back, ht = ([2.1, 2.6, 3.9][this.camDist] ?? 2.6) * (1 - C.tun * 0.2);
    // 드리프트: 카메라가 바깥으로 살짝 비켜나고 기움
    { let near = 0; for (const o of this.track.branches || []) if (!o.fly) for (const e of [o.m0, o.m1]) { const g = e - pl.s, a = Math.abs(g - Math.round(g / this.track.L) * this.track.L); near = Math.max(near, 1 - a / 16); } C.gore += ((near > 0 ? Math.min(1, near * 2) : 0) - C.gore) * Math.min(1, dt * 4); }
    const sd = dr ? -ph.drift.direction * 0.75 : 0; C.side += (sd - C.side) * Math.min(1, dt * 3.2); C.roll += ((dr ? ph.drift.direction * 0.028 : 0) - C.roll) * Math.min(1, dt * 4);
    // 착지 출렁임 (용수철)
    C.dipV += (-C.dip * 170 - C.dipV * 17) * Math.min(dt, 0.033); C.dip += C.dipV * Math.min(dt, 0.033);
    const want = C.want.copy(pos).addScaledVector(fc, -dist).addScaledVector(U, ht + C.gore * 1.3).addScaledVector(R, C.side);
    const falling = pl.fx.fall > 0;
    // 카메라가 있는 자리의 길: 굽이치는 길·루프에서 노면 아래로 내려가거나 벽을 뚫지 않게
    if (!pl.fly) {
      _o.s = pl.s; _o.bs = pl.bs; _o.br = pl.br; _o.d = pl.d; _o.early = pl.early;
      const back = dist * Math.cos(C.h);
      if (pl.br) { _o.bs -= back; if (_o.bs < pl.br.g0) { _o.s = pl.br.m0 + (_o.bs - pl.br.g0); _o.br = null; } } else _o.s = this.track.wrap(pl.s - back);
      const g = this.track.at(_o, this.tmpF2), dx = want.x - g.px, dy = want.y - g.py, dz = want.z - g.pz;
      let d = dx * g.rx + dy * g.ry + dz * g.rz, y = dx * g.ux + dy * g.uy + dz * g.uz; const along = Math.abs(dx * g.tx + dy * g.ty + dz * g.tz);
      if (along < 6 && Math.abs(d) < g.w + 9) {
        const lim = (g.f & 1) ? 99 : g.w + ((g.f & 16) ? -0.8 : 1.2), d1 = clamp(d, -lim, lim), o = surf(g, clamp(d1, -g.w, g.w), _sf), lo = ph.airborne && y < o.y - 2 ? -1e9 : o.y + ht * 0.62, hi = (g.f & 16) || (g.f & 8) ? o.y + ht * 1.5 : 1e9, y1 = clamp(y, lo, hi);
        want.x += g.rx * (d1 - d) + g.ux * (y1 - y); want.y += g.ry * (d1 - d) + g.uy * (y1 - y); want.z += g.rz * (d1 - d) + g.uz * (y1 - y);
      }
    }
    if (f.uy > 0.5) { const gy = this.track.groundAt(want.x, want.z); if (Number.isFinite(gy) && gy < pos.y + 7 && want.y < gy + 0.9) want.y = gy + 0.9; }
    if (!C.init) { C.pos.copy(want); C.up.copy(U); C.last.copy(pos); C.init = true; }
    // 카트가 움직인 만큼은 그대로 따라가고(빠를수록 멀어지지 않게), 나머지 차이만 부드럽게
    if (!falling) { if (C.last.distanceToSquared(pos) < 64) C.pos.add(pos).sub(C.last); C.pos.lerp(want, 1 - Math.exp(-dt * 10)); }
    C.last.copy(pos);
    C.up.lerp(U, 1 - Math.exp(-dt * (5 + 90 * Math.max(0, 1 - C.up.dot(U))))).normalize();   // 루프에서는 빨리 따라 돌아 카트가 옆으로 눕지 않게
    cam.position.copy(C.pos).addScaledVector(C.up, C.dip);
    if (this.shake > 0) { this.shake = Math.max(0, this.shake - dt * 2.5); const s = this.shake * this.shake * 0.34, t = performance.now() / 1000; cam.position.addScaledVector(R, Math.sin(t * 61) * s).addScaledVector(C.up, Math.sin(t * 73 + 1) * s * 0.8); }
    else if (boost && dt) { const t = performance.now() / 1000; cam.position.addScaledVector(C.up, Math.sin(t * 47) * 0.012); }
    cam.up.copy(C.up).addScaledVector(R, C.roll).normalize();
    C.look.copy(pos).addScaledVector(U, 1.2).addScaledVector(fc, (6.5 + v * 0.03) * (1 - 0.62 * clamp(1 - f.uy, 0, 1))).addScaledVector(R, C.side * 0.35);
    cam.lookAt(C.look);
    Look.followSun(this.track.sun, pos.x + fc.x * 24, pos.y, pos.z + fc.z * 24);
    // 화면 비율 · 속도에 따른 시야각
    const asp = cam.aspect;
    let fov = 57 + Math.min(11, v / 5.2) + (b.exceedActive ? 10 : boost ? 8 : b.miniActive ? 4 : 0);
    if (asp < 1.2) fov = Math.min(92, 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(fov) / 2) * Math.min(1.55, 1.25 / asp)) * 180 / Math.PI);
    if (this.film && this.film.cam && !falling) fov = this.filmCam(pl, pos, F, U, TT, R, dt, asp);
    if (Math.abs(cam.fov - fov) > 0.05) { cam.fov += (fov - cam.fov) * Math.min(1, dt ? dt * 4 : 1); cam.updateProjectionMatrix(); }
  }

  // ---------- 1등 AI 영상: 연습장에서 가장 빨랐던 그 판을 같은 조건으로 그대로 다시 달림
  startFilm(run) {
    const race = this.race, r = race.racers[0], M = this.film = { cam: 0, sp: 1, acc: 0, half: false, end: 0, hits: 0, nitro: 0, mini: 0, spot: null };
    labStart(race, r, run.d, run.t0); this.focus = r;
    race.update = dt => {
      if (race.state === 'finish') return; M.acc += Math.min(dt, 0.05) * M.sp;
      while (M.acc >= 1 / 120) {
        M.acc -= 1 / 120; const n = r.events.length; race.step(1 / 120); if (M.half) race.time += 1 / 60; M.half = !M.half;
        for (let i = n; i < r.events.length; i++) { const e = r.events[i][0]; if (r.finished) continue; if (e === 'wall') M.hits++; else if (e === 'nitro' || e === 'exceed') M.nitro++; else if (e === 'miniboost') M.mini++; }
        if (r.finished && (M.end += 1 / 120) > 2.4) { race.state = 'finish'; race.ev('end'); break; }
      }
      race.rank();
    };
  }
  // 영상 카메라: 1 중계(길가 카메라가 차례로) · 2 옆 · 3 위. 시야각을 돌려줌
  filmCam(pl, pos, F, U, T, R, dt, asp) {
    const G = this.film, cam = this.camera, C = this.cam, wide = asp < 1.2 ? 1.35 : 1, look = pos.clone().addScaledVector(U, 0.9);
    if (G.cam === 1) {
      const far = G.spot && pos.distanceTo(G.spot.p), gone = G.spot && G.spot.p.clone().sub(pos).dot(F) < -16;
      if (!G.spot || gone || far > 95) {
        const o = this.race.spot(pl, 46), f = this.track.at(o, {}), side = G.spot ? -G.spot.side : 1, d = side * (f.w - 0.6);
        G.spot = { side, p: new THREE.Vector3(f.px + f.rx * d + f.ux * 2.3, f.py + f.ry * d + f.uy * 2.3, f.pz + f.rz * d + f.uz * 2.3), u: new THREE.Vector3(f.ux, f.uy, f.uz) };
      }
      cam.position.copy(G.spot.p); cam.up.copy(G.spot.u); cam.lookAt(look);
      return Math.max(16, Math.min(70, 2 * Math.atan(5.2 / Math.max(4, cam.position.distanceTo(pos))) * 180 / Math.PI)) * wide;
    }
    const want = pos.clone(); if (G.cam === 2) want.addScaledVector(R, pl.d > 0 ? -5.4 : 5.4).addScaledVector(U, 1.7).addScaledVector(T, 1.6); else want.addScaledVector(U, 24).addScaledVector(T, -9);
    if (!G.p || G.k !== G.cam) { G.p = want.clone(); G.k = G.cam; } G.p.lerp(want, 1 - Math.exp(-dt * (G.cam === 2 ? 9 : 7)));
    cam.position.copy(G.p); cam.up.copy(G.cam === 3 ? T : C.up); cam.lookAt(G.cam === 3 ? look.addScaledVector(T, 6) : look); return (G.cam === 2 ? 62 : 58) * wide;
  }

  // ---------- 이벤트 → 소리 · 글자 · 효과
  handleEvents() {
    const race = this.race, pl = race.player, P = this.parts, k = this.rate, tfx = this.tfx;
    for (const [type, r, v] of race.events) {
      switch (type) {
        case 'count': this.msg(String(v), v <= 2 ? (input.touchUsed && input.autoAccel ? 'GO 순간 드리프트 버튼을 톡! = 스타트 부스터' : `GO 순간 ${input.keyLabel('accel')} 키를 눌러 스타트 부스터`) : '', 'cnt pop'); this.lamps(v); audio.play('count'); break;
        case 'go': this.msg('GO!', '', 'go pop'); this.lamps(0); audio.play('go'); audio.bgm(bgmOf(this.track.map)); audio.cheer(0.9); { const f = this.track.frame(0, this.tmpF2); this.confetti(V3(f.px, f.py + 2, f.pz), 40, V3(f.rx, f.ry, f.rz)); } this.later(() => { this.msg(''); this.lamps(-1); }, 900); break;
        case 'startboost': if (r === pl) { if (v === 'perfect') { this.msg('PERFECT!', '스타트 부스터', 'go pop'); this.later(() => this.msg(''), 900); } else this.note('스타트 부스터!'); audio.play(v === 'perfect' ? 'miniP' : 'mini'); audio.play('nitro'); this.flash(); }
          if (r && r._pos && r.visual) { this.waves.add(r._pos, r.visual.root.quaternion, tfx.dust, 7, 0.6, 0); P.burst(r._pos, '#dfe2e8', 9 * k, 5, 0.7, 0.8, FX.ground, 0.2, 0, true); } break;
        case 'startfail': if (r === pl) this.note('너무 빨리 눌렀어요! (GO 순간에 누르세요)'); break;
        case 'lap': this.msg(`${r.lap + 1}바퀴째`, r.lapTimes && r.lapTimes.length ? '지난 바퀴 ' + fmt(r.lapTimes[r.lapTimes.length - 1]) : '', 'lapm pop'); audio.play('lap'); this.later(() => this.msg(''), 1500); break;
        case 'finallap': this.msg('마지막 바퀴!', r.lapTimes && r.lapTimes.length ? '지난 바퀴 ' + fmt(r.lapTimes[r.lapTimes.length - 1]) : '', 'warn pop'); audio.play('final'); audio.bgmRate(1.1); this.later(() => this.msg(''), 1700); break;
        case 'finish': if (r._pos) this.confetti(r._pos, r === pl ? 70 : 22); if (r === pl) { this.msg('완주!', (race.racers.length > 1 ? r.place + '위 · ' : '') + fmt(r.finishTime), 'fin pop'); audio.bgm(false); audio.play('finish'); audio.cheer(1); } break;
        case 'firstfinish': if (r !== pl && pl && !pl.finished) this.note(`${r.name} 완주! ${Math.max(1, Math.round(race.finishCountdown))}초 안에 들어오세요`); break;
        case 'retire': this.msg('시간이 다 됐어요', '', 'warn pop'); audio.play('lose'); break;
        case 'shock': this.flash('#a9c8ff'); audio.play('shock'); this.shake = Math.max(this.shake, 0.5); if (r !== pl) this.note(`${r.name}의 신경 쇼크!`); break;
        case 'fog': audio.play('fog'); if (r !== pl && pl && pl.fx.fog > 0) this.note('앞이 안 보여요!'); break;
        case 'explode': if (r && r._pos) this.boom(r._pos, r.visual && r.visual.root.quaternion, 1); if (r === pl) this.shake = 1; audio.play('explode', { vol: this.volAt(r) }); break;
        case 'slip': if (r && r._pos) { P.burst(r._pos, [tfx.drop, '#ffffff'], 12 * k, 6, 0.12, 0.6, FX.drop, 0.2); this.waves.add(r._pos, r.visual && r.visual.root.quaternion, tfx.drop, 4.5, 0.4); } if (r === pl) audio.play('slip'); break;
        case 'end': if (!this.endFired) { this.endFired = true; if (!pl || !pl.finished) audio.bgm(false); this.later(() => this.onEnd && this.onEnd(), 1800); } break;
      }
    }
    race.events.length = 0;
    for (const r of race.racers) {
      if (!r.events.length) continue;
      const me = r === pl, pos = r._pos, q = r.visual && r.visual.root.quaternion, seen = pos && q && pos.distanceToSquared(this.camera.position) < 90 * 90;
      for (const [type, v] of r.events) {
        if (type === 'use') r.visual && (r.visual.used = v);
        if (type === 'land' && r.visual) r.visual.land = clamp(-(r.visual.vv || 0) / 16, 0.15, 1);
        if (me) switch (type) {
          case 'wall': audio.crash(v); this.shake = Math.max(this.shake, v * 0.85); break;
          case 'bump': audio.play('bump', { vol: 0.8 }); this.shake = Math.max(this.shake, 0.35); break;
          case 'driftstart': audio.play('drift', { vol: 0.35 }); break;
          case 'miniboost': audio.play(v === 'perfect' ? 'miniP' : 'mini'); this.flash(v === 'perfect' ? '#ffc46a' : '#ffffff'); this.boostCue(v === 'perfect'); break;
          case 'nitro': audio.play('nitro'); this.flash('#6fb8ff'); this.shake = Math.max(this.shake, 0.4); break;
          case 'pad': audio.play('pad'); this.flash('#ffd08a'); break;
          case 'gauge': audio.play('gauge'); this.note('부스터 +1'); this.pulse(r.nitro > 1 ? 'hI1' : 'hI0'); break;
          case 'exready': audio.play('exready'); this.note(input.touchUsed ? '익시드 준비! 보라 버튼을 누르세요' : `익시드 준비! ${input.keyLabel('exceed')} 키를 누르세요`); break;
          case 'exceed': audio.play('exceed'); audio.play('nitro'); this.flash('#c084fc'); this.exceedCue(); this.shake = Math.max(this.shake, 0.6); break;
          case 'box': audio.play('box'); break;
          case 'getitem': audio.play('item'); this.pulse(r.items.length > 1 ? 'hI1' : 'hI0'); this.helpT = 0; break;
          case 'draft': this.note('드래프트! 앞 카트 뒤에서 빨라져요'); audio.play('draft'); break;
          case 'fall': this.note('떨어졌어요! 돌아가는 중…'); audio.play('fall'); break;
          case 'respawn': audio.play('respawn'); break;
          case 'jump': audio.play('jump', { vol: 0.8 }); break;
          case 'land': { const s = r.visual ? r.visual.land : 0.4; audio.play('land', { vol: 0.45 + s * 0.55 }); this.shake = Math.max(this.shake, 0.2 + s * 0.35); this.cam.dipV -= 1.2 + s * 3.4; break; }
          case 'hit': if (v === 'bubble') audio.play('bubble'); else if (v === 'spin' || v === 'flip') { audio.play('hit'); audio.play('spin'); } else audio.play('hit'); this.shake = 0.8; this.note(v === 'bubble' ? '버블에 갇혔어요!' : v === 'shock' ? '몸이 작아졌어요!' : '맞았어요!'); break;
          case 'block': audio.play('shieldbreak', { vol: 0.7 }); this.note({ missile: '미사일', bubble: '버블', peel: '세포막 조각', mine: '지뢰', shock: '쇼크', fog: '안개' }[v] + ' 막기 성공!'); break;
          case 'pet': { const w = { guard: ['shield', '펫이 실드를 씌워 줬어요!'], feed: ['item', '펫이 아이템을 가져왔어요!'], after: ['nitro', '다시 튀어 나가요!'], keep: ['gauge', '아이템이 그대로 남았어요!'], back: ['shock', '되갚기 성공!'] }[v]; if (w) { audio.play(w[0], { vol: 0.8 }); this.note(w[1]); } break; }
          case 'shieldbreak': audio.play('shieldbreak'); this.note('실드가 막았어요!'); break;
          case 'fork': this.note((v.name || '지름길') + '!'); audio.play('gauge', { vol: 0.7 }); break;
          case 'cannon': this.note((v.name || '대포') + ' 발사!'); audio.play('explode', { vol: 0.8 }); audio.play('nitro'); this.flash('#ffffff'); this.shake = 0.9; break;
          case 'cannonland': audio.play('land'); audio.play('pad'); this.flash('#ffd08a'); this.shake = 0.5; this.cam.dipV -= 4; break;
          case 'spring': audio.play('jump', { rate: 1.35 }); audio.play('bubble', { vol: 0.5, rate: 1.4 }); break;
          case 'geyser': audio.play('jump', { rate: 0.8 }); audio.play('bubble', { vol: 0.8 }); this.note('솟아올랐어요!'); this.shake = 0.5; break;
          case 'knock': audio.play('hit'); audio.play('bump'); this.shake = 0.8; this.note({ gate: '문에 부딪혔어요!', pend: '추에 맞았어요!', walk: '앞을 보고 달려요!', roll: '굴러온 공에 부딪혔어요!', spin: '막대에 걸렸어요!', cross: '기차가 지나가요!' }[v] || '부딪혔어요!'); break;
          case 'squash': audio.play('land'); this.note('납작해졌어요!'); break;
          case 'goo': audio.play('slip', { vol: 0.6 }); this.note('끈끈이! 부스터로 뚫고 나가요'); break;
          case 'lip': audio.play('jump', { vol: 0.8 }); break;
          case 'ride': audio.play('land', { vol: 0.5 }); this.note('기차에 올라탔어요!'); break;
          case 'use': audio.play({ missile: 'missile', bubble: 'shoot', peel: 'drop', mine: 'drop', shield: 'shield', magnet: 'magnet' }[v] || 'ui'); break;
        }
        else if (seen && (type === 'hit' || type === 'nitro' || type === 'wall')) audio.play(type, { vol: this.volAt(r) * 0.45 });
        if (type === 'boom') { if (pos) this.boom(pos, q, 1.05); audio.play('explode', { vol: this.volAt(r) }); if (me) this.shake = 1; }
        if (type === 'hit' && v === 'shock' && pos && (!this.low || me)) this.bolts.add(pos);
        if (!seen) continue;
        if (type === 'pet' && r.visual.extra && r.visual.extra.cheer) r.visual.extra.cheer();
        const tail = () => w0.set(0, 0.6, -1.5).applyQuaternion(q).add(pos), front = () => w1.set(0, 0.6, 1.3).applyQuaternion(q).add(pos), W = this.waves, D = tfx.dust, sp = r.speed || 0, fx3 = F.set(0, 0, 1).applyQuaternion(q);
        switch (type) {
          case 'miniboost': { const w = tail(), pf = v === 'perfect'; P.pop(w, FX.flare, pf ? '#ffd28a' : '#ffb36a', pf ? 3.4 : 2.4, 0.2, 0); P.burst(w, pf ? ['#ffd28a', '#ff8a2a'] : '#ffa65a', (pf ? 22 : 12) * k, 9, 0.055, 0.34, FX.spark, 0, 0.2); if (pf) W.add(pos, q, '#ffb45a', 3.2, 0.26); break; }
          case 'nitro': case 'pad': { const w = tail(), c = type === 'pad' ? FLAME.mini : r.visual.flameCol || FLAME.nitro; P.pop(w, FX.flare, c[0], 4, 0.2, 0); P.pop(w, FX.glow, c[1], 5.5, 0.28, 0, 0.7); P.burst(w, '#dfe3ea', 8 * k, 5, 0.6, 0.7, FX.puff, 0); P.burst(w, [c[0], c[1]], 16 * k, 9, 0.055, 0.35, FX.spark, 0, 0.1); W.add(pos, q, c[1], 4, 0.3); break; }
          case 'exceed': P.pop(pos, FX.flare, '#f0b0ff', 7, 0.28); P.pop(pos, FX.glow, '#b637ff', 9, 0.4, 0.8, 0.7); P.burst(pos, ['#f0b0ff', '#b637ff', '#ff9a5c'], 34 * k, 13, 0.06, 0.5, FX.spark); W.add(pos, q, '#c85cff', 11, 0.5); W.add(pos, q, D, 9, 0.6, 0); break;
          case 'exready': P.burst(pos, ['#e0a0ff', '#ffb98a'], 16 * k, 3, 0.14, 0.9, FX.mote, 0.5, 0.6); break;
          case 'box': { const w = front(), c = tfx.cols[Math.floor(Math.random() * tfx.cols.length)]; P.pop(w, FX.flare, '#ffffff', 2.4, 0.16, 0.5); P.burst(w, [c, '#ffffff', '#dff2ff'], 18 * k, 8, 0.26, 0.6, FX.shard, 0.6, 0.35); P.burst(w, c, 10 * k, 4, 0.14, 0.6, FX.mote, 0.6, 0.4); break; }
          case 'getitem': if (me) P.burst(pos, '#ffffff', 8 * k, 2.5, 0.12, 0.7, FX.mote, 0.9, 0.6); break;
          case 'hit': if (v === 'spin' || v === 'flip') { P.pop(pos, FX.flare, '#fff0d8', 3, 0.16); P.burst(pos, '#ffc878', 18 * k, 10, 0.055, 0.4, FX.spark); P.burst(pos, D, 8 * k, 5, 0.7, 0.8, FX.ground, 0.2, 0, true); } else if (v === 'bubble') P.burst(pos, tfx.bub, 14 * k, 4, 0.25, 0.9, FX.bubble); else { P.pop(pos, FX.flare, '#cfe0ff', 4.5, 0.2); P.burst(pos, '#a8c8ff', 10 * k, 3, 1.1, 0.16, FX.arc); P.burst(pos, '#cfe0ff', 16 * k, 11, 0.05, 0.4, FX.spark); } W.add(pos, q, v === 'shock' ? '#8ab4ff' : D, 5, 0.4, v === 'shock' ? 1 : 0); break;
          case 'block': case 'shieldbreak': P.burst(pos, ['#8fdcff', '#ffffff'], 22 * k, 9, 0.34, 0.7, FX.shard, 0.8, 0.2); P.pop(pos, FX.ring, '#7fd4ff', 2.2, 0.35, 0.8, 0.7); P.pop(pos, FX.glow, '#4fb8ff', 5, 0.25, 0.8, 0.5); break;
          case 'pet': P.burst(pos, ['#ffb0cc', '#ffe0a0', '#ffffff'], 14 * k, 3, 0.13, 0.9, FX.mote, 1, 0.5); break;
          case 'use': if (v === 'missile') { const w = front(); P.pop(w, FX.flare, '#ffd9a0', 2.4, 0.14, 0.4); P.burst(w, '#dfe2e8', 8 * k, 4, 0.55, 0.7, FX.puff, 0.3); } else if (v === 'shield') { P.pop(pos, FX.ring, '#6fd0ff', 1.5, 0.35, 0.7, 0.8); P.burst(pos, '#9fe0ff', 12 * k, 3, 0.11, 0.7, FX.mote, 0.4, 0.5); } else if (v === 'shock') { P.pop(pos, FX.flare, '#cfe0ff', 5, 0.25); W.add(pos, q, '#8ab4ff', 18, 0.6); } else if (v === 'fog') P.burst(pos, ['#5a5266', '#6e6480'], 16 * k, 8, 1.1, 1.4, FX.black, 0.8, 0.2); else if (v === 'magnet') { W.add(pos, q, '#ff6a7a', 8, 0.45); W.add(pos, q, '#5a9bff', 3.8, 0.32); } else if (v === 'peel' || v === 'mine') P.burst(tail(), D, 5 * k, 2.5, 0.5, 0.6, FX.dust, 0); break;
          case 'wall': { const sd = Math.sign(r.d) || 1, w = w2.set(sd * Math.cos(r.heading) * 0.95, 0.45, 0.5 + sd * Math.sin(r.heading) * 0.5).applyQuaternion(q).add(pos); for (let i = (8 + v * 26) * k; i > 0; i--) P.emit(w.x, w.y + rnd(0.4), w.z, fx3.x * sp * 0.55 + rnd(7), fx3.y * sp * 0.55 + 1 + Math.random() * 4, fx3.z * sp * 0.55 + rnd(7), Math.random() < 0.4 ? '#fff2d0' : '#ffb04a', 0.05, 0.25 + Math.random() * 0.25, FX.spark); P.burst(w, '#c9c6c0', (2 + v * 5) * k, 3, 0.45, 0.7, FX.puff, 0); if (v > 0.35) { P.pop(w, FX.flare, '#ffe2b0', 1 + v * 1.6, 0.12, 0); P.burst(w, '#8a8f98', v * 7 * k, 7, 0.07, 0.8, FX.chunk, 0); } break; }
          case 'bump': P.burst(pos, '#ffc878', 10 * k, 7, 0.05, 0.3, FX.spark, 0.4); P.burst(pos, '#d5d7dd', 3 * k, 2.5, 0.5, 0.5, FX.puff, 0.3); break;
          case 'driftstart': P.burst(tail(), tfx.floor === 'asphalt' ? '#dfe2e8' : D, 4 * k, 2.5, 0.5, 0.6, FX.tyre, -0.4); break;
          case 'jump': W.add(pos, q, D, 6, 0.5, 0); P.burst(pos, D, 6 * k, 4, 0.5, 0.6, FX.ground, 0.1, 0, true); break;
          case 'cannon': v.hitT = race.time; this.boom(pos, q, 1); P.burst(pos, '#e6e9f0', 16 * k, 8, 1, 1.1, FX.puff); break;
          case 'cannonland': W.add(pos, q, '#ffd08a', 10, 0.45); W.add(pos, q, D, 11, 0.7, 0); P.burst(pos, D, 14 * k, 9, 0.9, 0.9, FX.ground, 0.1, 0, true); P.burst(pos, PAPER, 16 * k, 9, 0.2, 1.3, FX.paper, 0.4, 0.5); break;
          case 'spring': v.hitT = race.time; W.add(pos, q, '#ffb0cc', 6, 0.35); P.burst(pos, D, 8 * k, 5, 0.5, 0.6, FX.ground, 0.1, 0, true); break;
          case 'geyser': P.burst(pos, ['#dff2fa', tfx.drop], 24 * k, 9, 0.13, 0.9, FX.drop, 0.2, 0.9); P.burst(pos, '#eef6fa', 10 * k, 6, 0.9, 1, FX.spray, 0.2, 0.7); break;
          case 'knock': P.pop(pos, FX.flare, '#fff0d8', 2.6, 0.15); P.burst(pos, '#ffc878', 16 * k, 9, 0.055, 0.4, FX.spark); P.burst(pos, D, 6 * k, 4, 0.6, 0.7, FX.puff); W.add(pos, q, D, 5, 0.45, 0); break;
          case 'squash': W.add(pos, q, D, 9, 0.6, 0); P.burst(pos, D, 12 * k, 8, 0.7, 0.7, FX.ground, 0.1, 0, true); break;
          case 'goo': P.burst(pos, [tfx.drop, '#e6f8b8'], 14 * k, 5, 0.12, 0.6, FX.drop, 0.1, 0.4); break;
          case 'land': { const s = r.visual.land; W.add(pos, q, D, 4.5 + s * 4.5, 0.55, 0); P.burst(pos, D, (6 + s * 12) * k, 4 + s * 5, 0.5 + s * 0.35, 0.8, FX.ground, 0.1, 0, true); if (s > 0.5) for (const sx of [-0.75, 0.75]) { w0.set(sx, 0.08, -1).applyQuaternion(q).add(pos); P.burst(w0, '#ffc878', 9 * k, 6, 0.05, 0.3, FX.spark, 0, 0.1); } break; }
          case 'respawn': P.pop(pos, FX.glow, '#9fdcff', 4.5, 0.5, 0.8, 0.5); P.burst(pos, ['#9fdcff', '#ffffff'], 20 * k, 3, 0.13, 0.9, FX.mote, 0.3, 0.7); break;
        }
      }
      r.events.length = 0;
    }
  }
  // 구경할 때: 다음 카트로 시점 옮기기
  nextFocus() { const L = this.race.order; this.focus = L[(L.indexOf(this.focus) + 1) % L.length]; this.cam.init = false; this.note(this.focus.name + ' 시점'); this.hudCache.rank = ''; }
  volAt(r) { const pl = this.race.player; if (!r || r === pl) return 1; if (!r._pos) return 0; return Math.max(0, 1 - r._pos.distanceTo(this.camera.position) / 90) * 0.7; }
  pulse(id) { const e = $(id); e.classList.remove('pulse'); void e.offsetWidth; e.classList.add('pulse'); }

  // 내 카트 소리 + 옆을 지나가는 카트 셋 (가까워지면 높게, 멀어지면 낮게)
  updateSound(dt) {
    const race = this.race, pl = race.player || this.focus; if (!audio.ctx || !pl || !pl.phys) return;
    const ph = pl.phys, b = ph.boost, f = this.tmpF, D = this.snd || (this.snd = { on: false }), v = Math.max(0, pl.speed || 0);
    D.on = !this.paused; D.bike = !!(pl.visual && pl.visual.bike); D.v = v; D.load = pl.input.throttle ? 1 : 0; D.rev = race.state === 'count' && pl.input.throttle ? 1 : 0; D.air = !!ph.airborne || pl.fx.fall > 0;
    D.boost = b.exceedActive ? 1.2 : b.nitroActive ? 1 : b.miniActive ? 0.5 : 0; D.slip = ph.drift.active && !D.air ? clamp(0.35 + Math.abs(ph.lateralSpeed || 0) / 18, 0, 1) : pl.input.brake && v > 14 && !D.air ? 0.3 : 0;
    D.floor = this.tfx.floor; D.tunnel = (f.f & 16) ? 1 : 0; D.fin = !!pl.finished;
    const L = this.track.L, s = ((pl.s % L) + L) % L; D.crowd = clamp(1 - Math.min(s, L - s) / 75, 0, 1);
    const A = this.passing; for (const o of A) { o.r = null; o.d = 60; }
    X.set(1, 0, 0).applyQuaternion(this.camera.quaternion);
    for (const r of race.racers) { if (r === pl || !r._pos || r.fx.fall > 0) continue; const d = r._pos.distanceTo(this.camera.position); for (let i = 0; i < 3; i++) if (d < A[i].d) { for (let j = 2; j > i; j--) { A[j].r = A[j - 1].r; A[j].d = A[j - 1].d; } A[i].r = r; A[i].d = d; break; } }
    for (const o of A) if (o.r) { const r = o.r, rate = r._ld !== undefined && dt > 0 ? (o.d - r._ld) / dt : 0; r._dv = (r._dv || 0) * 0.85 + clamp(rate, -40, 40) * 0.15; o.dv = r._dv; o.v = Math.max(0, r.speed || 0); o.boost = r.phys.boost.nitroActive ? 1 : 0; o.pan = clamp(w0.copy(r._pos).sub(this.camera.position).dot(X) / Math.max(4, o.d), -0.85, 0.85); }
    for (const r of race.racers) r._ld = r._pos ? r._pos.distanceTo(this.camera.position) : undefined;
    audio.drive(D, A, dt);
  }

  // ---------- HUD
  setHudMode() {
    const race = this.race, item = race.mode === 'item', hud = $('hud');
    hud.classList.toggle('m-item', item); hud.classList.toggle('m-solo', race.racers.length === 1); hud.classList.remove('danger');
    $('hGauge').classList.toggle('off', item);
    $('hI0').classList.remove('nitro'); $('hI1').classList.remove('nitro');
    document.querySelector('[data-k=item] span').textContent = item ? '아이템' : '부스터';
    $('hPlaceOf').textContent = '/' + race.racers.length;
    document.querySelector('.hplace').style.visibility = race.racers.length === 1 ? 'hidden' : '';
    this.hudCache = {}; this.rows = null; $('hRank').textContent = '';
    $('hExIc').innerHTML = pictoSvg('exceed'); $('hHelp').classList.remove('on'); this.lamps(-1);
    this.msg(''); $('hNote').classList.remove('on');
    const bs = this.cfg.best; $('hBest').textContent = bs > 0 ? fmt(bs) : '--:--.--';
  }
  // 출발 신호등: 3 → 2 → 1 로 빨간 불이 차고 GO 에서 초록
  lamps(v) { const e = $('hLamps'); if (!e) return; e.className = v < 0 ? '' : v ? 'on n' + (4 - v) : 'on go'; }
  set(id, val, prop = 'textContent') { const k = id + prop; if (this.hudCache[k] === val) return false; this.hudCache[k] = val; $(id)[prop] = val; return true; }
  updateHud(dt) {
    const race = this.race, pl = race.player || this.focus, H = this.hudCache; if (!pl) return;
    if (H.pl !== pl.place) { const e = $('hPlace').parentNode; e.dataset.p = pl.place <= 3 ? pl.place : 'n'; if (H.pl) { e.classList.remove('chg', 'up', 'dn'); void e.offsetWidth; e.classList.add('chg', pl.place < H.pl ? 'up' : 'dn'); } H.pl = pl.place; }
    this.set('hPlace', String(pl.place));
    this.set('hLap', Math.min(race.laps, Math.max(1, pl.lap + 1)) + '/' + race.laps);
    const tNow = pl.finished ? pl.finishTime : Math.max(0, race.time - (race.t0 || 0));
    if (!dt || (H.tick = (H.tick | 0) + 1) % 2 === 0) this.set('hTime', fmt(tNow));
    if (H.bl !== pl.bestLap) { H.bl = pl.bestLap; this.set('hLapBest', pl.bestLap > 0 && pl.bestLap < 1e5 ? fmt(pl.bestLap) : '--:--.--'); }
    this.set('hSpd', String(Math.round(Math.max(0, pl.speed) * 4.6)));
    this.speedBar(pl);
    // 아이템 / 부스터 칸
    if (race.mode === 'item') {
      const a = pl.items[0] || '', b = pl.items[1] || '';
      if (H.i0 !== a) { H.i0 = a; $('hI0').innerHTML = a ? itemSvg(a) : ''; }
      if (H.i1 !== b) { H.i1 = b; $('hI1').innerHTML = b ? itemSvg(b) : ''; }
      // 지금 쓸 수 있는 아이템이 무엇을 하는지 작은 글씨로 (들고 있는 동안 계속)
      if (H.help !== a) { H.help = a; const e = $('hHelp'); if (a) { const h = ITEM_HELP[a] || ['', '']; e.innerHTML = `<b>${esc((ITEMS[a] || {}).name || a)}</b><span class="l">${esc(h[0])}</span><span class="s">${esc(h[1] || h[0])}</span>`; e.classList.remove('on'); void e.offsetWidth; } e.classList.toggle('on', !!a); }
    } else {
      const k0 = pl.nitro > 0, k1 = pl.nitro > 1;
      if (H.n0 !== k0) { H.n0 = k0; $('hI0').innerHTML = k0 ? itemSvg('nitro') : ''; $('hI0').classList.toggle('nitro', k0); }
      if (H.n1 !== k1) { H.n1 = k1; $('hI1').innerHTML = k1 ? itemSvg('nitro') : ''; $('hI1').classList.toggle('nitro', k1); }
      const g = Math.round(pl.gauge); if (H.gw !== g) { H.gw = g; $('hGaugeBar').style.transform = `scaleX(${g / 100})`; }
    }
    // 익시드 게이지 (둥근 칸이 차오름)
    const exOn = pl.phys.boost.exceedActive, exP = exOn ? Math.round(pl.phys.boost.exceedTime / pl.cfg.exceedDuration * 100) : Math.round(pl.ex);
    const exCls = exOn ? 'act' : pl.exReady ? 'rdy' : '';
    if (H.exP !== exP) { H.exP = exP; $('hEx').style.setProperty('--p', exP); }
    if (H.exC !== exCls) { H.exC = exCls; $('hEx').className = 'exslot ' + exCls; $('tc').classList.toggle('exrdy', exCls === 'rdy'); }
    if (this.film) { const I = pl.input, b = pl.phys.boost, on = { left: I.left, right: I.right, drift: pl.phys.drift.active, nitro: b.nitroActive || b.exceedActive, mini: b.miniActive }; for (const k in on) if (H['fk' + k] !== !!on[k]) { H['fk' + k] = !!on[k]; $('fk_' + k).classList.toggle('on', !!on[k]); } }
    this.standings(pl);
    // 역주행 · 남은 시간
    let sub = '';
    if (pl.wrongWay > 1.2 && !pl.finished) sub = '반대로 가고 있어요!';
    if (race.finishCountdown > 0 && !pl.finished) sub = `남은 시간 ${Math.ceil(race.finishCountdown)}초`;
    if (sub || H.sub) { H.sub = sub; this.set('hSub', sub); }
    const fog = pl.fx.fog > 0 ? Math.round(Math.min(1, pl.fx.fog) * 92) : 0; if (H.fog !== fog) { H.fog = fog; $('fogfx').style.opacity = fog / 100; }
    // 이름표
    this.updateLabels();
    if (!dt || (this.miniN = (this.miniN | 0) + 1) % 3 === 0) this.drawMini();
    if (this.noteT > 0) { this.noteT -= dt; if (this.noteT <= 0) $('hNote').classList.remove('on'); }
  }
  // 순위표: 줄이 미끄러지듯 자리를 바꿈
  standings(pl) {
    const race = this.race, N = race.order.length;
    if (!this.rows) {
      const ul = $('hRank'); ul.textContent = ''; ul.style.setProperty('--n', N); this.rows = new Map();
      for (const r of race.order) { const li = document.createElement('li'), face = this.cfg.face && this.cfg.face(r); li.innerHTML = `<i></i><em style="background:${r.color}">${face ? `<img src="${face}" alt="">` : ''}</em><span>${esc(r.name)}</span>`; ul.appendChild(li); this.rows.set(r, { li, n: li.firstChild, p: 0, c: '' }); }
    }
    for (let i = 0; i < N; i++) {
      const r = race.order[i], w = this.rows.get(r); if (!w) { this.rows = null; return; }
      if (w.p !== i + 1) { if (w.p) { w.li.classList.remove('mv'); if (i + 1 < w.p) { void w.li.offsetWidth; w.li.classList.add('mv'); } } w.p = i + 1; w.n.textContent = i + 1; w.li.style.setProperty('--i', i); w.li.dataset.p = i + 1; }
      const c = (r === pl ? 'me ' : '') + (r.finished ? r.dnf ? 'out' : 'fin' : ''); if (w.c !== c) { w.c = c; w.li.classList.toggle('me', r === pl); w.li.classList.toggle('fin', !!r.finished && !r.dnf); w.li.classList.toggle('out', !!r.dnf); }
    }
  }
  msg(text, sub = '', cls = '') { const b = $('hMsg'); b.textContent = text; b.className = ''; void b.offsetWidth; b.className = cls; if (sub !== undefined) { $('hSub').textContent = sub; this.hudCache.hSubtextContent = sub; this.hudCache.sub = ''; } }
  exceedCue() { this.cue('익시드!', 'ex'); }
  boostCue(perfect) { this.cue(perfect ? '완벽한 순간 부스터!' : '순간 부스터!', perfect ? 'pf' : ''); }
  cue(t, c) { const e = $('hCue'); if (!e) return; e.textContent = t; e.className = 'hcue ' + c; void e.offsetWidth; e.classList.add('on'); }
  note(t) { const n = $('hNote'); n.textContent = t; n.classList.add('on'); this.noteT = 1.7; }
  flash(col) { const f = $('flash'); f.style.background = `radial-gradient(ellipse at 50% 55%,transparent 48%,${col || '#ffffff'}66)`; f.style.opacity = 1; clearTimeout(this._fl); this._fl = setTimeout(() => f.style.opacity = 0, 180); }

  // 속도계: 속도만큼 눈금이 차고 부스터 종류에 따라 색이 바뀜
  speedBar(pl) {
    const H = this.hudCache, v = Math.round(clamp(pl.speed / 62, 0, 1) * 100), b = pl.phys.boost;
    const c = b.exceedActive ? 'ex' : b.nitroActive ? 'ni' : b.miniActive ? 'mi' : '';
    if (H.sv !== v) { H.sv = v; const e = $('hArc'); e.style.strokeDashoffset = 100 - v; $('hNeedle').style.transform = `rotate(${(-120 + v * 2.4).toFixed(1)}deg)`; }
    if (H.sc !== c) { H.sc = c; $('hSpdBox').dataset.b = c; }
  }
  makeLabels() {
    for (const r of this.race.racers) {
      if (r === this.race.player) continue;
      const el = document.createElement('div'); el.className = 'rlabel' + (r.isRemote ? ' rem' : ''); el.innerHTML = `<i style="background:${r.color}"></i>${esc(r.name)}`; el.style.display = 'none';
      $('hud').insertBefore(el, $('hud').firstChild); this.labels.push({ r, el, vis: false, t: '', o: 0 });
    }
  }
  updateLabels() {
    const cam = this.camera, w = innerWidth, h = innerHeight, v = w0, B = this.lbXY ||= new Float32Array(32); let nb = 0;
    // 가까운 카트의 이름부터. 이미 놓인 이름이나 왼쪽 순위표와 겹치면 숨김
    for (const L of this.labels) L.d = L.r._pos ? L.r._pos.distanceToSquared(cam.position) : 1e9; this.labels.sort((a, b) => a.d - b.d);
    for (const L of this.labels) {
      const r = L.r; let show = false;
      if (r._pos && r.fx.fall <= 0 && !(this.film && r === this.focus)) {
        const d = r._pos.distanceTo(cam.position);
        if (d < 62 && r !== this.focus) { v.copy(r._pos).addScaledVector(cam.up, 2.25).project(cam); if (v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05) { const lx = (v.x + 1) / 2 * w, ly = (1 - v.y) / 2 * h; let free = !(lx < (w > 700 ? 225 : 150) && ly < (h < 500 ? 225 : 345)); for (let i = 0; i < nb; i += 2) if (Math.abs(B[i] - lx) < 82 && Math.abs(B[i + 1] - ly) < 17) free = false; if (!free) { if (L.vis) { L.vis = false; L.el.style.display = 'none'; } continue; } B[nb++] = lx; B[nb++] = ly; show = true; const t = `translate(${((v.x + 1) / 2 * w).toFixed(0)}px,${((1 - v.y) / 2 * h).toFixed(0)}px) translate(-50%,-100%)`, o = d > 40 ? Math.round((62 - d) / 2.2) / 10 : 1; if (L.t !== t) L.el.style.transform = L.t = t; if (L.o !== o) L.el.style.opacity = L.o = o; } }
      }
      if (show !== L.vis) { L.vis = show; L.el.style.display = show ? 'block' : 'none'; }
    }
  }

  // ---------- 미니맵 (높이를 밝기로)
  prepMini() {
    const tr = this.track, pts = tr.mini;
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const P of [pts, ...tr.miniB]) for (const [x, z, y] of P) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const S = 180, pad = 14, sc = (S - pad * 2) / Math.max(x1 - x0, z1 - z0);
    const ox = (S - (x1 - x0) * sc) / 2, oz = (S - (z1 - z0) * sc) / 2;
    this.mini = { map: (x, z) => [ox + (x - x0) * sc, oz + (z - z0) * sc] };
    const c = document.createElement('canvas'); c.width = c.height = S * 2; const g = c.getContext('2d'); g.scale(2, 2);
    for (const b of tr.miniB) drawTrackPath(g, b, this.mini.map, y0, y1, 3, true);
    drawTrackPath(g, pts, this.mini.map, y0, y1, 5.5);
    this.miniBg = c; const m = $('hMini'); if (m.width !== S * 2) m.width = m.height = S * 2; this.miniOrd = this.race.racers.slice().sort((a, b) => (a === this.race.player) - (b === this.race.player));
  }
  drawMini() {
    const g = $('hMini').getContext('2d'), race = this.race, mine = race.player || this.focus; g.setTransform(2, 0, 0, 2, 0, 0);
    g.clearRect(0, 0, 180, 180); g.drawImage(this.miniBg, 0, 0, 180, 180);
    for (const pass of [0, 1]) for (const r of this.miniOrd) {
      const me = r === mine; if (+me !== pass) continue;
      const f = this.track.at(r, this.tmpF2), [x, y] = this.mini.map(f.px + f.rx * r.d, f.pz + f.rz * r.d);
      if (me) { const a = Math.atan2(f.tz, f.tx) + (r.heading || 0); g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(10, 0); g.lineTo(-7, 7); g.lineTo(-3.5, 0); g.lineTo(-7, -7); g.closePath(); g.fillStyle = '#ffffff'; g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = 6; g.fill(); g.restore(); }
      else { g.beginPath(); g.arc(x, y, 4.6, 0, 6.2832); g.fillStyle = r.color; g.fill(); g.lineWidth = 1.5; g.strokeStyle = 'rgba(8,12,22,.85)'; g.stroke(); }
    }
  }
}

export function esc(t) { return String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

// 맵 모양 그리기 (높을수록 밝고, 위로 지나가는 길이 위에 그려짐)
export function drawTrackPath(g, pts, map, y0, y1, lw, open) {
  // 몇 점씩 묶어 높이 순서로 그림 → 위로 지나가는 다리가 위에 보임
  const n = pts.length, CH = 10, chunks = [];
  for (let i = 0; i < n; i += CH) {
    const c = []; for (let k = 0; k <= CH && i + k <= (open ? n - 1 : n); k++) c.push(pts[(i + k) % n]);
    chunks.push({ c, y: c.reduce((a, p) => a + p[2], 0) / c.length });
  }
  chunks.sort((a, b) => a.y - b.y);
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (const ch of chunks) {
    g.beginPath(); ch.c.forEach((p, k) => { const [x, y] = map(p[0], p[1]); k ? g.lineTo(x, y) : g.moveTo(x, y); });
    const tt = y1 > y0 ? (ch.y - y0) / (y1 - y0) : 0.5;
    g.strokeStyle = 'rgba(8,12,22,.62)'; g.lineWidth = lw + 3; g.stroke();
    g.strokeStyle = open ? `rgba(255,196,92,${0.75 + tt * 0.25})` : `hsl(${212 - tt * 14},${34 - tt * 20}%,${66 + tt * 30}%)`; g.lineWidth = lw; g.stroke();
  }
  if (open) return;
  // 출발선 (바둑무늬)
  const [sx, sy] = map(pts[0][0], pts[0][1]);
  g.fillStyle = '#fff'; g.fillRect(sx - 5, sy - 5, 10, 10); g.fillStyle = '#11151f'; g.fillRect(sx - 5, sy - 5, 5, 5); g.fillRect(sx, sy, 5, 5);
}
