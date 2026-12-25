// 레이스 화면: 트랙·카트 그리기 · 카메라 · 효과 · 소리 · HUD · 미니맵
import { labStart } from './brain.js';
import * as Look from './look.js';
import { toonU } from './toon.js';
import * as THREE from 'three';
import { buildTrack } from './track.js';
import { Race } from './race.js';
import { buildRacer } from './rider.js';
import { ITEMS } from './data.js';
import { T, Particles, Waves, Skids, Trails, FLAME, makeFlames, makeShadow, makeMine, makeShield, makeExceedAura, makeDizzy, makeBolt, makeSpeedLines, makeTarget, itemBoxParts, themeFx, makeThemedMissile, makeThemedBubble, makeThemedPeel } from './fx.js';
import { audio } from './audio.js';
import { input } from './input.js';
import { pictoSvg } from './icons.js';

const $ = id => document.getElementById(id);
const wrapA = a => { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; };
const V3 = () => new THREE.Vector3();
const rnd3 = k => (Math.random() - 0.5) * k;
const fmt = t => { if (!(t > 0)) t = 0; const m = Math.floor(t / 60), s = t - m * 60; return String(m).padStart(2, '0') + ':' + s.toFixed(2).padStart(5, '0'); };
export { fmt };
// 맵 분위기에 맞는 배경음악
export const bgmOf = m => /neuron|cave|space|retina|abyss/.test(m.theme) ? 'night' : /immune|canyon|factory|kidney|acid|brain|gut/.test(m.theme) ? 'funk' : 'race';

// 아이템 그림: 픽토그램 (icons.js)
export const itemSvg = k => pictoSvg(k);

const RACER_COL = ['#ffd34d', '#38f2d0', '#f472b6', '#60a5fa', '#a3e635', '#fb923c', '#c084fc', '#f87171'];

export class RaceView {
  constructor(renderer, scene, camera) {
    this.renderer = renderer; this.scene = scene; this.camera = camera;
    this.root = new THREE.Group(); scene.add(this.root);
    this.tmpF = {}; this.tmpF2 = {};
    this.paused = false; this.camDist = 1; this.shake = 0;
    this.cam = { pos: V3(), up: new THREE.Vector3(0, 1, 0), h: 0, init: false, look: V3() };
    this.hudCache = {};
    this.labels = [];
  }

  // cfg: {map, mode, laps, difficulty, online, racers:[{id,name,kart,char,paint,player,remote,skill}], quality}
  async load(cfg, progress = () => {}) {
    this.cfg = cfg;
    progress(0.05, '트랙 만드는 중…');
    const track = this.track = await buildTrack(cfg.map, { quality: cfg.quality });
    this.root.add(track.group);
    this.scene.fog = track.fog;
    this.scene.environment = Look.envFor(this.renderer, track.theme.sky, track.theme.ground, track.map.theme); this.scene.environmentIntensity = track.theme.night ? 0.6 : 0.75;
    this.scene.background = new THREE.Color(track.theme.fog);
    { const th = track.theme; toonU.sky.value.set(th.night ? '#c9c4ff' : '#ffffff').lerp(new THREE.Color(th.sky[1]), 0.35); toonU.low.value.set(th.ground).lerp(new THREE.Color('#ffffff'), 0.15); toonU.amb.value = th.night ? 0.75 : 0.42; }
    progress(0.55, '레이서 준비 중…');
    const race = this.race = new Race(track, { mode: cfg.mode, laps: cfg.laps, online: cfg.online, difficulty: cfg.difficulty, fair: cfg.fair });
    cfg.racers.forEach(o => race.add(o));
    race.grid();
    // 카트 모델
    let n = 0;
    await Promise.all(race.racers.map(async (r, i) => {
      const vis = await buildRacer(r.kart, r.char, r.paint, { race: true, parts: r.parts, gear: r.gear });
      r.visual = vis; r.color = RACER_COL[i % RACER_COL.length];
      vis.fl = makeFlames(vis);
      vis.shadow = makeShadow(); this.root.add(vis.shadow);
      vis.spin = 0; vis.flip = 0; vis.skid = null; vis.lv = 0; vis.tr = null;
      vis.root.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = cfg.quality !== 'low'; } });
      vis.lod.body.castShadow = cfg.quality !== 'low'; vis.lod.setFar(false, true);
      this.root.add(vis.root);
      progress(0.55 + 0.35 * (++n / race.racers.length), '레이서 준비 중…');
    }));
    // 효과
    const low = this.low = cfg.quality === 'low';
    this.parts = new Particles(low ? 420 : 1100); this.root.add(this.parts.points);
    this.skids = new Skids(low ? 500 : 1200); this.root.add(this.skids.mesh);
    this.waves = new Waves(low ? 6 : 14); this.root.add(this.waves.g);
    this.trails = new Trails(race.racers.length * 2, low ? 12 : 20); this.root.add(this.trails.mesh);
    this.lines = makeSpeedLines(low ? 36 : 70); this.root.add(this.lines.mesh);
    this.bolts = []; this.target = makeTarget(); this.target.visible = false; this.root.add(this.target);
    // 아이템 상자 (한 번에 그리기, 맵 주제 색)
    const themeKey = this.themeKey = track.map.theme;
    this.tfx = themeFx(themeKey);
    const bp = itemBoxParts(themeKey), nB = Math.max(1, race.items.length);
    const body = new THREE.InstancedMesh(bp.body, bp.bodyMat, nB), face = new THREE.InstancedMesh(bp.face, bp.faceMat, nB), ground = new THREE.InstancedMesh(bp.ground, bp.groundMat, nB);
    const list = [ground, body, face]; if (!low) list.push(new THREE.InstancedMesh(bp.body, bp.line, nB));
    race.items.forEach((b, i) => { b.col = bp.T.cols[i % bp.T.cols.length]; const c = new THREE.Color(b.col); body.setColorAt(i, c); ground.setColorAt(i, c); });
    for (const m of list) { m.frustumCulled = false; this.root.add(m); m.visible = cfg.mode === 'item' && race.items.length > 0; }
    this.boxes = { ground, body, solid: list.slice(1), pop: new Float32Array(nB).fill(1) };
    this.projMeshes = new Map();
    this.mineProto = await makeMine();
    this.makeLabels();
    this.prepMini();
    this.setHudMode();
    this.cam.init = false;
    this.endFired = false;
    this.sendT = 0;
    progress(1, '출발 준비!');
    return race;
  }

  dispose() {
    audio.stopLoops();
    if (this.track && this.track.sun && this.track.sun.shadow) this.track.sun.shadow.dispose();
    this.scene.environment = null;
    this.scene.remove(this.root);
    this.root.traverse(o => {
      if (o.isInstancedMesh) o.dispose();
      if (o.geometry && !o.geometry.userData.cached) o.geometry.dispose();
      const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      for (const m of ms) if (m && !m.userData.cached && !m.name) { if (m.map) m.map.dispose(); m.dispose(); }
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
    this.handleEvents();
    this.updateVisuals(dt);
    this.updateCamera(dt);
    this.camera.updateMatrixWorld(); this.track.field.update(this.camera, !dt); this.track.moversFx.update(race.time, this.camera.position); this.track.land.update(race.time + 20, this.camera.position);
    this.updateFx(dt);
    this.updateSound();
    this.updateHud(dt);
    // 온라인: 내 상태 보내기 (초당 15번)
    if (this.onSend) { this.sendT -= dt; if (this.sendT <= 0) { this.sendT = 1 / 15; this.onSend(); } }
  }

  // 카트 위치 · 방향 (도로 틀 기준)
  placeOf(r, pos, F, U, T, R) {
    const f = this.track.at(r, this.tmpF);
    const d = r.d, y = r.y, h = r.heading;
    U.set(f.ux, f.uy, f.uz); T.set(f.tx, f.ty, f.tz); R.set(f.rx, f.ry, f.rz);
    pos.set(f.px + f.rx * d + f.ux * y, f.py + f.ry * d + f.uy * y, f.pz + f.rz * d + f.uz * y);
    F.copy(T).multiplyScalar(Math.cos(h)).addScaledVector(R, Math.sin(h));
    return f;
  }

  updateVisuals(dt) {
    const race = this.race, t = performance.now() / 1000;
    const pos = V3(), F = V3(), U = V3(), T3 = V3(), R = V3(), X = V3(), M = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion();
    const camPos = this.camera.position;
    for (const r of race.racers) {
      const vis = r.visual; if (!vis) continue;
      const f = this.placeOf(r, pos, F, U, T3, R);
      X.crossVectors(U, F).normalize();
      M.makeBasis(X, U, F); q.setFromRotationMatrix(M);
      // 스핀 · 뒤집힘
      const fx = r.fx;
      if (fx.spin > 0) vis.spin += dt * 13 * fx.spinDir; else { const k = Math.round(vis.spin / (Math.PI * 2)) * Math.PI * 2; vis.spin += (k - vis.spin) * Math.min(1, dt * 8); }
      vis.flip = fx.flip > 0 ? (1 - fx.flip / 1.4) * Math.PI * 2 : 0;
      if (vis.spin) q.multiply(q2.setFromAxisAngle(new THREE.Vector3(0, 1, 0), vis.spin));
      if (vis.flip) q.multiply(q2.setFromAxisAngle(new THREE.Vector3(1, 0, 0), -vis.flip));
      vis.root.position.copy(pos); vis.root.quaternion.copy(q);
      vis.root.scale.setScalar(fx.shrink > 0 ? 0.62 : 1);
      vis.root.visible = !(fx.invuln > 0 && fx.invuln < 1.8 && !fx.hitT && Math.floor(t * 12) % 2 === 0);
      const p = r.phys;
      const steer = (r.input.right ? 1 : 0) - (r.input.left ? 1 : 0);
      vis.update({ speed: p.forwardSpeed, steer: r.isRemote ? 0 : steer, drift: p.drift.active ? p.drift.direction : 0, boost: p.boost.nitroActive || p.boost.miniActive,
        hit: fx.spin > 0 || fx.flip > 0 || fx.bubble > 0, win: r.finished && !r.dnf && r.place <= 3, accel: r.input.throttle ? 1 : r.input.brake ? -1 : 0, dt });
      const kind = p.boost.exceedActive ? 'exceed' : p.boost.nitroActive || fx.magnet > 0 ? 'nitro' : p.boost.miniActive ? 'mini' : fx.draft > 0 ? 'draft' : '';
      const bk = { exceed: 1.35, nitro: 1.1, mini: 0.8, draft: 0.45 }[kind] || 0;
      vis.fl.set(bk, t, kind, dt);
      // 그림자 (도로 위)
      const sh = vis.shadow;
      if (fx.fall > 0 || r.fly) sh.visible = false; else {
        sh.visible = true;
        sh.position.set(f.px + f.rx * r.d + f.ux * 0.04, f.py + f.ry * r.d + f.uy * 0.04, f.pz + f.rz * r.d + f.uz * 0.04);
        sh.quaternion.copy(q).multiply(q2.setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2));
        const air = Math.min(1, r.y / 6); sh.material.opacity = 1 - air * 0.7; sh.scale.setScalar(1 + air * 0.4);
      }
      // 카트를 감싸는 효과: 실드 · 버블 · 익시드 기운 · 어질어질 별
      const shellOn = (key, on, make, ...a) => { if (on) { if (!vis[key]) { vis[key] = make(); vis.root.add(vis[key]); } vis[key].visible = true; vis[key].userData.tick(t, ...a); } else if (vis[key]) vis[key].visible = false; };
      shellOn('sh', fx.shield > 0, makeShield, fx.shield < 1 ? 0.5 + 0.5 * Math.sin(t * 30) : 1);
      shellOn('bb', fx.bubble > 0, () => { const b = makeThemedBubble(this.themeKey); b.position.y = 0.9; return b; });
      shellOn('ex', p.boost.exceedActive, makeExceedAura);
      shellOn('dz', fx.spin > 0 || fx.shrink > 0 || (fx.hitT > 0 && fx.flip <= 0 && fx.bubble <= 0), makeDizzy);
      if (vis.dz) vis.dz.visible = vis.dz.visible && !p.airborne;
      // 가까운 카트만 연기·불꽃·자국·리본
      const near = pos.distanceToSquared(camPos) < 85 * 85, P = this.parts, me = r === race.player;
      const cnt = n => Math.floor(n * dt * (this.low ? 0.45 : me ? 1 : 0.55) + Math.random());
      const at = (x, y, z) => new THREE.Vector3(x, y, z).applyQuaternion(q).add(pos), rnd = k => (Math.random() - 0.5) * k;
      const drifting = near && p.drift.active && !p.airborne && fx.fall <= 0;
      const vx = F.x * p.forwardSpeed, vy = F.y * p.forwardSpeed, vz = F.z * p.forwardSpeed;
      if (!vis.tr) vis.tr = [this.trails.get(), this.trails.get()];
      if (drifting) {
        const c = p.drift.charge, lv = c < 28 ? 0 : c < 70 ? 1 : 2, col = (vis.sparkCol || ['#ffc21f', '#2fb4ff', '#ff4fe0'])[lv];
        // 단계가 오르면 바퀴에서 별이 터짐
        if (lv > vis.lv) for (const sx of [-0.8, 0.8]) { const w = at(sx, 0.35, -0.95); P.pop(w, T.TWINKLE, col, 1.5, 0.3, { up: 0, add: 1 }); P.burst(w, [col, '#ffffff'], me ? 7 : 3, 5, 0.34, 0.45, { tile: T.STAR, up: 0 }); if (me && sx > 0) audio.play('charge', { rate: 1 + lv * 0.18, vol: 0.5 }); }
        vis.lv = lv;
        const out = -p.drift.direction;
        for (const sx of [-0.78, 0.78]) {
          const w = at(sx, 0.12, -1.0);
          for (let k = cnt(26); k > 0; k--) P.emit(w.x + rnd(0.3), w.y + 0.12, w.z + rnd(0.3), vx * 0.12 + R.x * out * 2.2 + rnd(1.6), vy * 0.12 + U.y * (0.9 + Math.random()), vz * 0.12 + R.z * out * 2.2 + rnd(1.6), Math.random() < 0.75 ? '#ffffff' : '#dfe6f5', 0.5 + Math.random() * 0.35, 0.42 + Math.random() * 0.2, -1, { tile: T.PUFF, grow: 2.3, rot: Math.random() * 6, vr: rnd(3), drag: 2, alpha: 0.88 });
          for (let k = cnt(34 + lv * 16); k > 0; k--) P.emit(w.x, w.y, w.z, vx * 0.35 + R.x * out * (3 + Math.random() * 5) + rnd(3), 2.4 + Math.random() * 3.4, vz * 0.35 + R.z * out * (3 + Math.random() * 5) + rnd(3), Math.random() < 0.3 ? '#fff6c8' : col, 0.13 + lv * 0.035, 0.24 + Math.random() * 0.14, 14, { tile: T.STREAK, add: 1, stretch: 0.42 });
          if (Math.random() < 0.7) P.emit(w.x, w.y + 0.1, w.z, vx, vy, vz, col, 0.85 + lv * 0.25, 0.06, 0, { tile: T.GLOW, add: 1 });
        }
        const a = this.wheelEdges(q, pos, R, -0.78), b = this.wheelEdges(q, pos, R, 0.78);
        if (vis.skid && vis.skid.a[0].distanceToSquared(a[0]) > 0.2 && vis.skid.a[0].distanceToSquared(a[0]) < 16) { this.skids.add(vis.skid.a[0], vis.skid.a[1], a[0], a[1]); this.skids.add(vis.skid.b[0], vis.skid.b[1], b[0], b[1]); vis.skid = { a, b }; }
        else if (!vis.skid || vis.skid.a[0].distanceToSquared(a[0]) >= 16) vis.skid = { a, b };
      } else { vis.skid = null; vis.lv = 0; }
      const FC = kind === 'nitro' && vis.flameCol || FLAME[kind];
      // 리본: 부스터 = 뒤 끝 양쪽에서, 색은 부스터 종류
      const rib = near && fx.fall <= 0 && (kind === 'nitro' || kind === 'mini' || kind === 'exceed');
      vis.tr.forEach((tr, k) => this.trails.push(tr, at(k ? 0.72 : -0.72, 0.52, -1.35), R, rib, rib ? FC[0] : '#fff', kind === 'exceed' ? 0.2 : 0.13, dt));
      if (near && bk > 0.6) for (const o of vis.fl.pts) {
        const w = at(o.x, o.y, o.z - 0.7);
        for (let k = cnt(kind === 'exceed' ? 26 : 16); k > 0; k--) P.emit(w.x, w.y, w.z, vx * 0.55 - F.x * 5 + rnd(3), vy * 0.55 + 0.8 + rnd(2), vz * 0.55 - F.z * 5 + rnd(3), FC[Math.random() < 0.6 ? 0 : 1], 0.36 + Math.random() * 0.24, 0.26, -2, { tile: Math.random() < 0.3 ? T.TWINKLE : T.FLAME, add: 0.75, grow: 0.4, rot: rnd(1), vr: rnd(6) });
        if (Math.random() < 0.8) P.emit(w.x, w.y, w.z, vx, vy, vz, FC[0], 1.7 * bk, 0.05, 0, { tile: T.GLOW, add: 1, alpha: 0.65 });
        for (let k = cnt(kind === 'mini' ? 5 : 9); k > 0; k--) { const z = at(o.x, 0.2, -1.9); P.emit(z.x, z.y, z.z, vx * 0.1 + rnd(2), 0.8, vz * 0.1 + rnd(2), '#ffffff', 0.55, 0.42, -1, { tile: T.PUFF, grow: 2.1, rot: Math.random() * 6, vr: rnd(2), alpha: 0.75 }); }
      }
      // 최고 속도 가까이에서 바퀴 흙먼지 · 쇼크로 작아졌을 때 찌릿찌릿 · 자석에 끌릴 때
      if (near && !p.airborne && fx.fall <= 0 && p.forwardSpeed > 30 && !drifting) for (let k = cnt(5); k > 0; k--) { const w = at(Math.random() < 0.5 ? -0.8 : 0.8, 0.12, -1.1); P.emit(w.x, w.y, w.z, vx * 0.3 + rnd(1), 0.7, vz * 0.3 + rnd(1), '#f2f4fa', 0.22, 0.32, 0, { tile: T.SMOKE, grow: 2.2, rot: Math.random() * 6, alpha: 0.5 }); }
      if (near && fx.shrink > 0) for (let k = cnt(14); k > 0; k--) { const w = at(rnd(1.8), 0.3 + Math.random() * 1.4, rnd(2.2)); P.emit(w.x, w.y, w.z, vx, vy, vz, '#ffe23f', 0.42, 0.13, 0, { tile: T.BOLT, rot: Math.random() * 6 }); }
      if (near && fx.magnet > 0 && r.magTarget && r.magTarget._pos) for (let k = cnt(40); k > 0; k--) { const u = Math.random(), a = r.magTarget._pos; P.emit(a.x + (pos.x - a.x) * u + rnd(0.8), a.y + (pos.y - a.y) * u + 0.8 + rnd(0.6), a.z + (pos.z - a.z) * u + rnd(0.8), (pos.x - a.x) * 1.5, 0, (pos.z - a.z) * 1.5, k % 2 ? '#ff4f6e' : '#4f9bff', 0.2, 0.2, 0, { tile: T.STREAK, add: 0.8, stretch: 0.12 }); }
      if (r.finished && !r.dnf && r.place <= 3 && near) for (let k = cnt(16); k > 0; k--) { const w = at(rnd(4), 3.4, rnd(4)); P.emit(w.x, w.y, w.z, vx * 0.9 + rnd(2), 1 + rnd(2), vz * 0.9 + rnd(2), ['#ff4f6e', '#ffd21f', '#3fc0ff', '#6fe05a', '#c07bff'][k % 5 ? Math.floor(Math.random() * 5) : 0], 0.26, 1.3, 4, { tile: T.PAPER, rot: Math.random() * 6, vr: rnd(14), drag: 0.8 }); }
      // 테두리 선은 가까운 카트만 (멀면 안 보이므로 그리지 않음)
      const d2 = pos.distanceToSquared(camPos), fr = this.low ? 17 : 24; vis.isFar = r !== race.player && d2 > (vis.isFar ? fr * fr : (fr + 3) * (fr + 3)); vis.lod.setFar(vis.isFar, d2 < 58 * 58);
      r._pos = r._pos || V3(); r._pos.copy(pos);
    }
    // 아이템 상자: 통통 튀며 돌고, 다시 나올 때 뿅 커짐
    if (this.boxes.body.visible) {
      const { ground, solid, pop } = this.boxes, m = new THREE.Matrix4(), s1 = new THREE.Vector3(), qf = new THREE.Quaternion();
      race.items.forEach((b, i) => {
        const f = this.track.at(b, this.tmpF2);
        pop[i] = b.alive ? Math.min(1, pop[i] + dt * 2.6) : 0;
        const k = pop[i], sc = k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.1 * (k - 1) ** 3 + 1.1 * (k - 1) ** 2, h = Math.sin(t * 3 + i * 0.9), y = 1.3 + h * 0.13 + (b.y ? b.y - 0.9 : 0);
        X.set(f.rx, f.ry, f.rz); U.set(f.ux, f.uy, f.uz); T3.crossVectors(X, U); M.makeBasis(X, U, T3); qf.setFromRotationMatrix(M);
        pos.set(f.px + f.rx * b.d + f.ux * y, f.py + f.ry * b.d + f.uy * y, f.pz + f.rz * b.d + f.uz * y);
        q.copy(qf).multiply(q2.setFromEuler(new THREE.Euler(Math.sin(t * 1.7 + i) * 0.18, t * 1.5 + i * 0.7, Math.cos(t * 1.4 + i) * 0.16)));
        s1.set(sc * (1 - h * 0.04), sc * (1 + h * 0.05), sc * (1 - h * 0.04)); m.compose(pos, q, s1); for (const o of solid) o.setMatrixAt(i, m);
        pos.set(f.px + f.rx * b.d + f.ux * 0.09, f.py + f.ry * b.d + f.uy * 0.09, f.pz + f.rz * b.d + f.uz * 0.09); s1.setScalar(sc * (2.5 - h * 0.15)); m.compose(pos, qf, s1); ground.setMatrixAt(i, m);
      });
      ground.instanceMatrix.needsUpdate = true; for (const o of solid) o.instanceMatrix.needsUpdate = true;
    }
    // 투사체 · 설치물
    const live = new Set();
    const put = (o, make, y, spinY) => {
      let m = this.projMeshes.get(o);
      if (!m) { m = make(); this.projMeshes.set(o, m); this.root.add(m); }
      live.add(o);
      const f = this.track.at(o, this.tmpF2);
      m.position.set(f.px + f.rx * o.d + f.ux * y, f.py + f.ry * o.d + f.uy * y, f.pz + f.rz * o.d + f.uz * y);
      U.set(f.ux, f.uy, f.uz); T3.set(f.tx, f.ty, f.tz); X.crossVectors(U, T3);
      M.makeBasis(X, U, T3); m.quaternion.setFromRotationMatrix(M);
      if (spinY) m.rotateY(t * spinY);
      if (m.userData.tick) m.userData.tick(t);
      if (o.type === 'missile' || o.type === 'bubble') {
        const P = this.parts, mp = m.position, n = Math.floor(dt * (this.low ? 25 : 60) + Math.random());
        for (let k = 0; k < n; k++) o.type === 'missile'
          ? (P.emit(mp.x - T3.x * 1.1, mp.y - T3.y * 1.1, mp.z - T3.z * 1.1, rnd3(1.5), 0.6 + rnd3(1), rnd3(1.5), k % 2 ? '#ffffff' : '#e3e6f2', 0.42, 0.55, -0.5, { tile: T.PUFF, grow: 2.4, rot: Math.random() * 6 }), P.emit(mp.x - T3.x, mp.y, mp.z - T3.z, -T3.x * 4 + rnd3(2), rnd3(2), -T3.z * 4 + rnd3(2), k % 2 ? '#ffb01f' : '#ff5a1f', 0.5, 0.18, 0, { tile: T.FLAME, add: 0.8, grow: 0.5 }))
          : P.emit(mp.x + rnd3(1.6), mp.y + rnd3(1.6), mp.z + rnd3(1.6), rnd3(1), 0.6, rnd3(1), k % 2 ? '#ffffff' : this.tfx.bub, 0.26, 0.5, -1, { tile: T.BUBBLE, grow: 1.5 });
      }
    };
    const tk = this.themeKey;
    for (const pr of race.projectiles) put(pr, pr.type === 'missile' ? () => makeThemedMissile(tk) : () => makeThemedBubble(tk), pr.y || 1, 0);
    for (const dr of race.drops) put(dr, dr.type === 'mine' ? () => this.mineProto.clone() : () => makeThemedPeel(tk), dr.type === 'mine' ? 0.35 : 0.05, dr.type === 'mine' ? 1.5 : 0);
    for (const [o, m] of this.projMeshes) if (!live.has(o)) {
      this.root.remove(m); this.projMeshes.delete(o);
      // 다 쓴 투사체 모양은 바로 정리 (지뢰는 공용 모델이라 그대로)
      if (o.type !== 'mine') m.traverse(x => { if (x.geometry && !x.geometry.userData.cached) x.geometry.dispose(); if (x.material && !x.material.userData.cached) x.material.dispose(); });
    }
  }
  // 입자 · 충격파 · 리본 · 번개 · 속도선 · 표적
  updateFx(dt) {
    const race = this.race, pl = race.player, t = performance.now() / 1000;
    this.parts.update(dt); this.waves.update(dt); this.trails.update();
    this.bolts = this.bolts.filter(b => { if (b.userData.tick(dt)) return true; this.root.remove(b); b.geometry.dispose(); b.material.dispose(); return false; });
    let k = 0, col = '#ffffff', warn = null;
    if (pl && pl.phys) { const b = pl.phys.boost, v = pl.speed; k = b.exceedActive ? 1 : b.nitroActive ? 0.85 : b.miniActive ? 0.6 : Math.max(0, (v - 38) / 30); if (b.exceedActive) col = '#ffd6fb'; else if (b.nitroActive) col = '#dff4ff'; if (pl.fx.fall > 0) k = 0; }
    this.lines.set(this.paused ? 0 : k, t, col);
    if (pl) for (const pr of race.projectiles) if (pr.type === 'missile' && pr.target === pl && pr.owner !== pl) { const d = this.track.rel(pl, pr); if (d > -4 && d < 130 && (!warn || d < warn)) warn = d; }
    this.target.visible = warn !== null && !!pl._pos;
    if (this.target.visible) { this.target.position.copy(pl._pos).addScaledVector(this.cam.up, 0.9); this.target.quaternion.copy(this.camera.quaternion); this.target.userData.tick(t, warn < 35); this.warnT = (this.warnT || 0) - dt; if (this.warnT <= 0) { this.warnT = warn < 35 ? 0.14 : 0.34; audio.play('lock', { vol: 0.6 }); } }
  }
  confetti(p, n = 60, R) {
    const cs = ['#ff4f6e', '#ffd21f', '#3fc0ff', '#6fe05a', '#c07bff', '#ffffff'];
    for (const sd of [-1, 1]) for (let k = 0; k < (this.low ? n / 3 : n); k++) { const x = R ? sd * 5.5 : rnd3(3); this.parts.emit(p.x + (R ? R.x * x : x), p.y + 3.5 + rnd3(2), p.z + (R ? R.z * x : rnd3(3)), rnd3(9) - (R ? R.x * sd * 4 : 0), 5 + Math.random() * 8, rnd3(9) - (R ? R.z * sd * 4 : 0), cs[k % 6], 0.3, 1.6 + Math.random() * 1.2, 7, { tile: k % 7 ? T.PAPER : T.STAR, rot: Math.random() * 6, vr: rnd3(16), drag: 1.2 }); }
  }
  // 폭발: 만화 폭발 그림 + 별 + 연기 + 바닥 고리
  boom(p, q, cols, big = 1) {
    const P = this.parts; P.pop(p, T.POW, cols[0], 3.4 * big, 0.3, { grow: 1.9 }); P.pop(p, T.POW, '#ffffff', 2.0 * big, 0.2, { grow: 1.7 }); P.pop(p, T.GLOW, cols[1], 7 * big, 0.22, { add: 1 });
    P.burst(p, [cols[0], cols[1], '#ffffff'], this.low ? 6 : 14, 11 * big, 0.55, 0.7, { tile: T.STAR }); P.burst(p, ['#ffffff', '#dcd8ea', cols[1]], this.low ? 6 : 13, 5 * big, 1.0, 0.75, { tile: T.PUFF, grow: 2.2, grav: -1, drag: 2.4, vr: 1 });
    P.burst(p, [cols[1], '#fff4c0'], this.low ? 6 : 18, 17 * big, 0.2, 0.34, { tile: T.STREAK, add: 1, stretch: 0.12, vr: 0 }); this.waves.add(p, q, cols[1], 9 * big, 0.5);
  }
  wheelEdges(q, pos, R, sx) {
    const c = new THREE.Vector3(sx, 0.03, -0.95).applyQuaternion(q).add(pos);
    return [c.clone().addScaledVector(R, -0.2), c.clone().addScaledVector(R, 0.2)];
  }

  updateCamera(dt) {
    const pl = this.race.player || this.focus || this.race.order[0]; if (!pl || !pl.visual) return;
    const cam = this.camera, C = this.cam;
    const pos = V3(), F = V3(), U = V3(), T = V3(), R = V3();
    this.placeOf(pl, pos, F, U, T, R);
    // 카메라 방향은 카트 방향을 천천히 따라감 (드리프트 각도가 보이게)
    // 드리프트 중엔 진행 방향 쪽을 보며 카트가 비스듬히 미끄러지는 모습이 보이게
    const ph = pl.phys, dr = ph.drift.active && !pl.isRemote;
    const h = dr ? ph.moveHeading + ph.slip * 0.3 : pl.heading;
    if (!C.init) { C.h = h; }
    C.h = wrapA(C.h + wrapA(h - C.h) * Math.min(1, dt * (dr ? 4 : 5)));   // 가까운 쪽으로 돎 (한 바퀴 휙 도는 화면 방지)
    const Fc = T.clone().multiplyScalar(Math.cos(C.h)).addScaledVector(R, Math.sin(C.h)).normalize();
    const dist = [5.2, 6.4, 8][this.camDist] ?? 6.4, ht = [1.9, 2.4, 3.1][this.camDist] ?? 2.4;
    const v = Math.max(0, pl.speed), boost = pl.phys.boost.nitroActive || pl.phys.boost.exceedActive;
    const back = dist + v * 0.02 + (boost ? 1.1 : pl.phys.boost.miniActive ? 0.5 : 0);
    const want = pos.clone().addScaledVector(Fc, -back).addScaledVector(U, ht);
    const falling = pl.fx.fall > 0;
    if (!C.init) { C.pos.copy(want); C.up.copy(U); C.init = true; }
    if (!falling) C.pos.lerp(want, 1 - Math.exp(-dt * 16));
    C.up.lerp(U, 1 - Math.exp(-dt * 6)).normalize();
    cam.position.copy(C.pos);
    if (this.shake > 0) { this.shake = Math.max(0, this.shake - dt * 2.5); const s = this.shake * 0.25; cam.position.x += (Math.random() - 0.5) * s; cam.position.y += (Math.random() - 0.5) * s; }
    cam.up.copy(C.up);
    const look = pos.clone().addScaledVector(U, 1.1).addScaledVector(Fc, 3.2);
    cam.lookAt(look);
    Look.followSun(this.track.sun, pos.x + Fc.x * 24, pos.y, pos.z + Fc.z * 24);
    // 화면 비율 · 속도에 따른 시야각
    const asp = cam.aspect;
    let fov = 66 + Math.min(11, v / 5.5) + (pl.phys.boost.exceedActive ? 10 : boost ? 8 : pl.phys.boost.miniActive ? 4 : 0);
    if (asp < 1.2) fov = Math.min(100, 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(fov * 1.25) / 2) / asp) * 180 / Math.PI);
    if (this.film && this.film.cam && !falling) fov = this.filmCam(pl, pos, F, U, T, R, dt, asp);
    if (Math.abs(cam.fov - fov) > 0.05) { cam.fov += (fov - cam.fov) * Math.min(1, dt * 4); cam.updateProjectionMatrix(); }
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
    const M = this.film, cam = this.camera, C = this.cam, wide = asp < 1.2 ? 1.35 : 1, look = pos.clone().addScaledVector(U, 0.9);
    if (M.cam === 1) {
      const far = M.spot && pos.distanceTo(M.spot.p), gone = M.spot && M.spot.p.clone().sub(pos).dot(F) < -16;
      if (!M.spot || gone || far > 95) {
        const o = this.race.spot(pl, 46), f = this.track.at(o, {}), side = M.spot ? -M.spot.side : 1, d = side * (f.w - 0.6);
        M.spot = { side, p: new THREE.Vector3(f.px + f.rx * d + f.ux * 2.3, f.py + f.ry * d + f.uy * 2.3, f.pz + f.rz * d + f.uz * 2.3), u: new THREE.Vector3(f.ux, f.uy, f.uz) };
      }
      cam.position.copy(M.spot.p); cam.up.copy(M.spot.u); cam.lookAt(look);
      return Math.max(16, Math.min(70, 2 * Math.atan(5.2 / Math.max(4, cam.position.distanceTo(pos))) * 180 / Math.PI)) * wide;
    }
    const want = pos.clone(); if (M.cam === 2) want.addScaledVector(R, pl.d > 0 ? -5.4 : 5.4).addScaledVector(U, 1.7).addScaledVector(T, 1.6); else want.addScaledVector(U, 24).addScaledVector(T, -9);
    if (!M.p || M.k !== M.cam) { M.p = want.clone(); M.k = M.cam; } M.p.lerp(want, 1 - Math.exp(-dt * (M.cam === 2 ? 9 : 7)));
    cam.position.copy(M.p); cam.up.copy(M.cam === 3 ? T : C.up); cam.lookAt(M.cam === 3 ? look.addScaledVector(T, 6) : look); return (M.cam === 2 ? 62 : 58) * wide;
  }

  // ---------- 이벤트 → 소리 · 글자 · 효과
  handleEvents() {
    const race = this.race, pl = race.player;
    for (const [type, r, v] of race.events) {
      switch (type) {
        case 'count': this.msg(String(v), v <= 2 ? (input.touchUsed && input.autoAccel ? 'GO 순간 드리프트 버튼을 톡! = 스타트 부스터' : `GO 순간 ${input.keyLabel('accel')} 키를 눌러 스타트 부스터`) : '', 'cnt pop'); audio.play('count'); break;
        case 'go': this.msg('GO!', '', 'go pop'); audio.play('go'); audio.bgm(bgmOf(this.track.map)); { const f = this.track.frame(0, this.tmpF2); this.confetti(new THREE.Vector3(f.px, f.py + 2, f.pz), 45, new THREE.Vector3(f.rx, f.ry, f.rz)); } setTimeout(() => this.msg(''), 900); break;
        case 'startboost': if (r === pl) { if (v === 'perfect') { this.msg('PERFECT!', '스타트 부스터', 'go pop'); setTimeout(() => this.msg(''), 900); } else this.note('스타트 부스터!'); audio.play(v === 'perfect' ? 'miniP' : 'mini'); audio.play('nitro'); this.flash(); }
          if (r && r._pos && r.visual) { this.waves.add(r._pos, r.visual.root.quaternion, '#3fc0ff', 6); this.parts.burst(r._pos, '#ffffff', 8, 5, 0.8, 0.6, { tile: T.PUFF, grow: 2.2, grav: -1, drag: 2, up: 0.2 }); } break;
        case 'startfail': if (r === pl) this.note('너무 빨리 눌렀어요! (GO 순간에 누르세요)'); break;
        case 'lap': this.msg('LAP ' + (r.lap + 1), '', 'pop'); audio.play('lap'); setTimeout(() => this.msg(''), 1300); break;
        case 'finallap': this.msg('마지막 바퀴!', '', 'warn pop'); audio.play('final'); audio.bgmRate(1.1); setTimeout(() => this.msg(''), 1600); break;
        case 'finish': if (r._pos) this.confetti(r._pos, r === pl ? 80 : 24); if (r === pl) { this.msg('FINISH!', r.place + '위 · ' + fmt(r.finishTime), 'go pop'); audio.bgm(false); audio.play('finish'); } break;
        case 'firstfinish': if (r !== pl && pl && !pl.finished) this.note(`${r.name} 완주! ${race.online ? 15 : 12}초 안에 들어오세요`); break;
        case 'retire': this.msg('리타이어', '', 'warn pop'); audio.play('lose'); break;
        case 'shock': this.flash('#fde047'); audio.play('shock'); this.shake = Math.max(this.shake, 0.5); if (r !== pl) this.note(`${r.name}의 신경 쇼크!`); break;
        case 'fog': audio.play('fog'); if (r !== pl && pl && pl.fx.fog > 0) this.note('앞이 안 보여요!'); break;
        case 'explode': if (r && r._pos) this.boom(r._pos, r.visual && r.visual.root.quaternion, this.tfx.boom, 1.15); if (r === pl) this.shake = 1; audio.play('explode', { vol: this.volAt(r) }); break;
        case 'slip': if (r && r._pos) { this.parts.burst(r._pos, [this.tfx.drop, '#ffffff'], 12, 6, 0.4, 0.6, { tile: T.DROP, up: 0.2 }); } if (r === pl) audio.play('slip'); break;
        case 'end': if (!this.endFired) { this.endFired = true; if (!pl || !pl.finished) audio.bgm(false); setTimeout(() => this.onEnd && this.onEnd(), 1800); } break;
      }
    }
    race.events.length = 0;
    const P = this.parts;
    for (const r of race.racers) {
      const me = r === pl, pos = r._pos, q = r.visual && r.visual.root.quaternion, seen = pos && pos.distanceToSquared(this.camera.position) < 90 * 90;
      for (const [type, v] of r.events) {
        if (me) switch (type) {
          case 'wall': audio.play('wall', { vol: 0.4 + v * 0.6 }); this.shake = Math.max(this.shake, v * 0.8); break;
          case 'bump': audio.play('bump', { vol: 0.8 }); this.shake = Math.max(this.shake, 0.3); break;
          case 'driftstart': audio.play('drift', { vol: 0.5 }); break;
          case 'miniboost': audio.play(v === 'perfect' ? 'miniP' : 'mini'); this.flash(v === 'perfect' ? '#ffd21f' : '#ffffff'); this.boostCue(v === 'perfect'); break;
          case 'nitro': audio.play('nitro'); this.flash('#6fd0ff'); this.shake = Math.max(this.shake, 0.35); break;
          case 'pad': audio.play('pad'); this.flash('#ffe27a'); break;
          case 'gauge': audio.play('gauge'); this.note('부스터 +1'); this.pulse('hI0'); break;
          case 'exready': audio.play('exready'); this.note(input.touchUsed ? '익시드 준비! 보라 버튼을 누르세요' : `익시드 준비! ${input.keyLabel('exceed')} 키를 누르세요`); break;
          case 'exceed': audio.play('exceed'); audio.play('nitro'); this.flash('#c084fc'); this.exceedCue(); this.shake = Math.max(this.shake, 0.6); break;
          case 'box': audio.play('box'); break;
          case 'getitem': audio.play('item'); this.pulse(r.items.length > 1 ? 'hI1' : 'hI0'); break;
          case 'draft': this.note('드래프트!'); audio.play('draft'); break;
          case 'fall': this.note('추락! 복귀 중…'); audio.play('fall'); break;
          case 'respawn': audio.play('respawn'); break;
          case 'jump': audio.play('jump'); break;
          case 'land': audio.play('land'); this.shake = Math.max(this.shake, 0.35); break;
          case 'hit': if (v === 'bubble') audio.play('bubble'); else if (v === 'spin' || v === 'flip') { audio.play('hit'); audio.play('spin'); } else audio.play('hit'); this.shake = 0.8; this.note(v === 'bubble' ? '버블에 갇혔어요!' : v === 'shock' ? '몸이 작아졌어요!' : '맞았어요!'); break;
          case 'block': audio.play('shieldbreak', { vol: 0.7 }); this.note({ missile: '미사일', bubble: '버블', peel: '바닥 조각', mine: '지뢰', shock: '쇼크', fog: '안개' }[v] + ' 막기 성공!'); break;
          case 'pet': { const w = { guard: ['shield', '펫이 실드를 씌워 줬어요!'], feed: ['item', '펫이 아이템을 가져왔어요!'], after: ['nitro', '다시 튀어 나가요!'], keep: ['gauge', '아이템이 그대로 남았어요!'], back: ['shock', '되갚기 성공!'] }[v]; audio.play(w[0], { vol: 0.8 }); this.note(w[1]); break; }
          case 'shieldbreak': audio.play('shieldbreak'); this.note('실드가 막았어요!'); break;
          case 'fork': this.note((v.name || '지름길') + '!'); audio.play('gauge', { vol: 0.7 }); break;
          case 'cannon': this.note((v.name || '대포') + ' 발사!'); audio.play('explode', { vol: 0.8 }); audio.play('nitro'); this.flash('#ffffff'); this.shake = 0.9; break;
          case 'cannonland': audio.play('land'); audio.play('pad'); this.flash('#ffe27a'); this.shake = 0.5; break;
          case 'spring': audio.play('jump', { rate: 1.35 }); audio.play('bubble', { vol: 0.5, rate: 1.4 }); break;
          case 'geyser': audio.play('jump', { rate: 0.8 }); audio.play('bubble', { vol: 0.8 }); this.note('솟아올랐어요!'); this.shake = 0.5; break;
          case 'knock': audio.play('hit'); audio.play('bump'); this.shake = 0.8; this.note({ gate: '문에 부딪혔어요!', pend: '추에 맞았어요!', walk: '앞을 보고 달려요!', roll: '굴러온 공에 부딪혔어요!', spin: '막대에 걸렸어요!' }[v] || '부딪혔어요!'); break;
          case 'squash': audio.play('land'); this.note('납작해졌어요!'); break;
          case 'goo': audio.play('slip', { vol: 0.6 }); this.note('끈끈이! 부스터로 뚫고 나가요'); break;
          case 'use': audio.play({ missile: 'missile', bubble: 'shoot', peel: 'drop', mine: 'drop', shield: 'shield', magnet: 'magnet' }[v] || 'ui'); break;
        }
        else if (seen && (type === 'hit' || type === 'nitro')) audio.play(type === 'hit' ? 'hit' : 'nitro', { vol: this.volAt(r) * 0.5 });
        if (type === 'boom') { if (pos) this.boom(pos, q, this.tfx.boom, 1.2); audio.play('explode', { vol: this.volAt(r) }); if (me) this.shake = 1; }
        if (type === 'hit' && v === 'shock' && pos && !this.low || type === 'hit' && v === 'shock' && me) { const b = makeBolt(pos, new THREE.Vector3(0, 1, 0)); this.bolts.push(b); this.root.add(b); }
        if (!seen) continue;
        if (type === 'pet' && r.visual.extra) r.visual.extra.cheer();
        const tail = () => new THREE.Vector3(0, 0.6, -1.6).applyQuaternion(q).add(pos), front = () => new THREE.Vector3(0, 0.6, 1.3).applyQuaternion(q).add(pos);
        switch (type) {
          case 'miniboost': { const w = tail(), pf = v === 'perfect'; P.pop(w, T.TWINKLE, pf ? '#ffe23f' : '#ffffff', pf ? 4.2 : 3, 0.26, { up: 0, add: 1 }); P.burst(w, pf ? ['#ffd21f', '#ff7a1f', '#ffffff'] : ['#ffb01f', '#ffffff'], pf ? 12 : 7, 7, 0.42, 0.5, { tile: T.STAR, up: 0 }); this.waves.add(pos, q, pf ? '#ffd21f' : '#ff9a2f', pf ? 6.5 : 5, 0.35); break; }
          case 'nitro': case 'pad': { const w = tail(), c = type === 'pad' ? ['#ffd21f', '#ff8a1f'] : FLAME.nitro; P.pop(w, T.GLOW, c[0], 6, 0.25, { up: 0, add: 1 }); P.pop(w, T.RING, c[0], 2.2, 0.32, { up: 0, add: 0.6, grow: 2.6 }); P.burst(w, ['#ffffff', c[0]], 9, 6, 0.8, 0.55, { tile: T.PUFF, up: 0, grow: 2.2, grav: -1, drag: 2 }); this.waves.add(pos, q, c[0], 7, 0.4); break; }
          case 'exceed': P.pop(pos, T.GLOW, '#ff5fe0', 9, 0.35, { add: 1 }); P.pop(pos, T.RING, '#ffd83f', 3, 0.45, { add: 0.6, grow: 3 }); P.burst(pos, ['#ff5fe0', '#ffd83f', '#ffffff'], this.low ? 10 : 24, 11, 0.5, 0.7, { tile: T.STAR }); this.waves.add(pos, q, '#ff5fe0', 11, 0.55); this.waves.add(pos, q, '#ffd83f', 7, 0.4); break;
          case 'exready': P.burst(pos, ['#ff5fe0', '#ffd83f'], 10, 4, 0.4, 0.7, { tile: T.TWINKLE, add: 0.8, grav: -2, up: 1 }); break;
          case 'box': { const cs = this.tfx.cols; P.pop(front(), T.POW, '#ffffff', 2.2, 0.22, { up: 0.5 }); P.burst(front(), cs, this.low ? 6 : 14, 8, 0.42, 0.6, { tile: T.PAPER, up: 0.6 }); P.burst(front(), ['#ffe23f', '#ffffff'], 6, 6, 0.45, 0.55, { tile: T.STAR, up: 0.6 }); break; }
          case 'hit': if (v === 'spin' || v === 'flip') { P.pop(pos, T.POW, '#ffd21f', 3, 0.28); P.burst(pos, ['#ffd21f', '#ffffff'], 10, 8, 0.45, 0.6, { tile: T.STAR }); } else if (v === 'bubble') P.burst(pos, [this.tfx.bub, '#ffffff'], 12, 5, 0.5, 0.7, { tile: T.BUBBLE, grav: -2 }); else P.burst(pos, ['#ffe23f', '#ffffff'], 10, 9, 0.6, 0.4, { tile: T.BOLT }); this.waves.add(pos, q, '#ffd21f', 5, 0.35); break;
          case 'block': P.burst(pos, ['#ffffff', '#ffe23f', '#7fffd8'], 12, 8, 0.45, 0.5, { tile: T.STAR }); P.pop(pos, T.RING, '#ffffff', 3, 0.3, { add: 0.6, grow: 2 }); break;
          case 'pet': P.burst(pos, ['#ff8ab8', '#ffe23f', '#ffffff'], 10, 5, 0.4, 0.7, { tile: T.TWINKLE, add: 0.8, grav: -2, up: 1 }); break;
          case 'shieldbreak': P.burst(pos, ['#4fd8ff', '#ffffff'], 16, 9, 0.42, 0.6, { tile: T.HEX }); P.pop(pos, T.RING, '#4fd8ff', 3, 0.35, { add: 0.6, grow: 2 }); break;
          case 'use': if (v === 'missile') P.burst(front(), ['#ffffff', '#dcd8ea'], 8, 4, 0.7, 0.5, { tile: T.PUFF, grow: 2, grav: -1, drag: 2 }); else if (v === 'shield') { P.pop(pos, T.RING, '#4fd8ff', 4, 0.35, { add: 0.6, grow: 0.7 }); P.burst(pos, '#bff0ff', 10, 4, 0.35, 0.5, { tile: T.CROSS, grav: -3 }); } else if (v === 'shock') this.waves.add(pos, q, '#ffe23f', 16, 0.7); else if (v === 'fog') P.burst(pos, ['#6a5a8a', '#8f7fb0'], 16, 9, 1.3, 0.9, { tile: T.PUFF, grow: 2.4, grav: -1, drag: 1.5 }); else if (v === 'magnet') this.waves.add(pos, q, '#ff4f6e', 9, 0.5); break;
          case 'wall': { const sd = Math.sign(r.d) || 1, w = new THREE.Vector3(sd * Math.cos(r.heading) * 0.95, 0.5, 0.5 + sd * Math.sin(r.heading) * 0.5).applyQuaternion(q).add(pos); P.burst(w, ['#ffd21f', '#fff4c0', '#ff9a2f'], Math.round(6 + v * 14), 9, 0.17, 0.34, { tile: T.STREAK, add: 1, stretch: 0.2, up: 0, vr: 0 }); P.burst(w, '#ffffff', 3 + Math.round(v * 5), 3, 0.5, 0.45, { tile: T.PUFF, up: 0, grow: 2, grav: -1 }); if (v > 0.35) { P.pop(w, T.POW, '#ffffff', 1.4 + v * 1.6, 0.2, { up: 0.2 }); P.burst(w, '#ffd21f', 4, 6, 0.36, 0.5, { tile: T.STAR, up: 0 }); } break; }
          case 'bump': P.pop(pos, T.POW, '#ffd21f', 1.8, 0.2, { up: 0.6 }); P.burst(pos, ['#ffffff', '#ffd21f'], 5, 6, 0.34, 0.45, { tile: T.STAR }); break;
          case 'driftstart': P.burst(tail(), '#ffffff', 5, 3, 0.6, 0.45, { tile: T.PUFF, up: -0.4, grow: 2, grav: -1, drag: 2 }); break;
          case 'jump': this.waves.add(pos, q, '#ffffff', 6, 0.4); P.burst(pos, '#ffffff', 8, 5, 0.7, 0.5, { tile: T.PUFF, up: 0.1, lift: 0, grow: 2, grav: 0, drag: 3 }); break;
          case 'cannon': v.hitT = race.time; this.boom(pos, q, ['#ffffff', '#ffe25a'], 1.2); P.burst(pos, ['#ffffff', '#e6e9f5'], this.low ? 8 : 20, 9, 1.1, 0.8, { tile: T.PUFF, grow: 2.4, grav: -1, drag: 2 }); break;
          case 'cannonland': this.waves.add(pos, q, '#ffe25a', 11, 0.5); P.burst(pos, ['#ff5f8f', '#ffd23f', '#4fd1c5', '#ffffff'], this.low ? 8 : 20, 10, 0.4, 0.8, { tile: T.PAPER, up: 0.4 }); break;
          case 'spring': v.hitT = race.time; this.waves.add(pos, q, '#ff8fb8', 7, 0.4); P.burst(pos, ['#ff8fb8', '#ffffff', '#ffe25a'], this.low ? 6 : 14, 7, 0.4, 0.6, { tile: T.STAR, up: 0.2 }); break;
          case 'geyser': P.burst(pos, ['#bff0ff', '#ffffff', this.tfx.drop], this.low ? 8 : 20, 10, 0.4, 0.8, { tile: T.DROP, up: 0.2 }); break;
          case 'knock': P.pop(pos, T.POW, '#ffd21f', 3, 0.28, { up: 0.6 }); P.burst(pos, ['#ffd21f', '#ffffff'], 10, 8, 0.42, 0.6, { tile: T.STAR }); this.waves.add(pos, q, '#ffd21f', 5, 0.35); break;
          case 'squash': this.waves.add(pos, q, '#ffffff', 9, 0.45); P.burst(pos, ['#ffffff', '#dcd8ea'], this.low ? 6 : 14, 8, 0.8, 0.6, { tile: T.PUFF, up: 0.1, grow: 2, drag: 3 }); break;
          case 'goo': P.burst(pos, [this.tfx.drop, '#d8ff9a'], 10, 5, 0.4, 0.5, { tile: T.DROP, up: 0.1 }); break;
          case 'land': this.waves.add(pos, q, '#ffffff', 7, 0.4); P.burst(pos, ['#ffffff', '#e6e9f5'], this.low ? 6 : 14, 7, 0.75, 0.5, { tile: T.PUFF, up: 0.1, lift: 0, grow: 2.2, grav: 0, drag: 3.5 }); break;
          case 'respawn': P.pop(pos, T.RING, '#8fe9ff', 3, 0.4, { add: 0.6, grow: 2 }); P.burst(pos, ['#8fe9ff', '#ffffff'], 12, 5, 0.4, 0.6, { tile: T.TWINKLE, add: 0.7, grav: -2 }); break;
          case 'draft': P.burst(pos, '#e8fbff', 8, 5, 0.18, 0.35, { tile: T.STREAK, add: 1, stretch: 0.2 }); break;
        }
      }
      r.events.length = 0;
    }
  }
  // 구경할 때: 다음 카트로 시점 옮기기
  nextFocus() { const L = this.race.order; this.focus = L[(L.indexOf(this.focus) + 1) % L.length]; this.cam.init = false; this.note(this.focus.name + ' 시점'); this.hudCache.rank = ''; }
  volAt(r) { const pl = this.race.player; if (!r || r === pl) return 1; if (!r._pos) return 0; return Math.max(0, 1 - r._pos.distanceTo(this.camera.position) / 90) * 0.7; }
  pulse(id) { const e = $(id); e.classList.remove('pulse'); void e.offsetWidth; e.classList.add('pulse'); }

  updateSound() {
    const pl = this.race.player; if (!pl || !audio.ctx) return;
    const v = Math.max(0, pl.speed), racing = this.race.state !== 'count' || true;
    const bike = pl.visual && pl.visual.bike;
    const b = pl.phys.boost, on = racing && !this.paused, k = v / 42, gear = k < 0.98 ? (k * 3.2) % 1 * 0.16 : 0;
    audio.loop('engine', bike ? 'engineBike' : 'engine', on ? 0.2 + (pl.input.throttle ? 0.1 : 0) : 0, 0.62 + Math.min(1.35, k) * 0.85 + gear + (b.nitroActive || b.exceedActive ? 0.18 : b.miniActive ? 0.1 : 0) + (this.race.state === 'count' && pl.input.throttle ? 0.35 : 0));
    const dr = pl.phys.drift.active && !pl.phys.airborne && on;
    audio.loop('skid', 'skid', dr ? 0.3 + Math.min(0.25, Math.abs(pl.phys.slip) * 0.4) : 0, 0.92 + Math.min(0.25, Math.abs(pl.phys.slip) * 0.3));
    audio.loop('wind', 'wind', on ? Math.min(0.55, Math.max(0, k - 0.75) * 0.7) + (b.nitroActive || b.exceedActive ? 0.3 : 0) : 0, 0.8 + k * 0.3);
  }

  // ---------- HUD
  setHudMode() {
    const item = this.race.mode === 'item';
    $('hGauge').classList.toggle('off', item);
    $('hI0').classList.remove('nitro'); $('hI1').classList.remove('nitro');
    document.querySelector('[data-k=item]').textContent = item ? '아이템' : '부스터';
    $('hPlaceOf').textContent = '/' + this.race.racers.length;
    if (this.race.racers.length === 1) document.querySelector('.hplace').style.visibility = 'hidden'; else document.querySelector('.hplace').style.visibility = '';
    this.hudCache = {};
    if (!this.hudCache.exIcon) { $('hExIc').innerHTML = pictoSvg('exceed'); this.hudCache.exIcon = 1; }
    this.msg(''); $('hNote').classList.remove('on');
  }
  set(id, val, prop = 'textContent') { if (this.hudCache[id + prop] === val) return; this.hudCache[id + prop] = val; $(id)[prop] = val; }
  updateHud(dt) {
    const race = this.race, pl = race.player || this.focus; if (!pl) return;
    if (this.hudCache.pl !== pl.place) { const e = $('hPlace').parentNode; e.dataset.p = pl.place <= 3 ? pl.place : 'n'; if (this.hudCache.pl) { e.classList.remove('chg'); void e.offsetWidth; e.classList.add('chg'); } this.hudCache.pl = pl.place; }
    this.set('hPlace', String(pl.place));
    this.set('hLap', Math.min(race.laps, Math.max(1, pl.lap + 1)) + '/' + race.laps);
    const tNow = pl.finished ? pl.finishTime : Math.max(0, race.time - (race.t0 || 0));
    this.set('hTime', fmt(tNow));
    this.set('hSpd', String(Math.round(Math.max(0, pl.speed) * 4.6)));
    this.speedBar(pl);
    // 아이템 / 부스터 칸
    if (race.mode === 'item') {
      this.set('hI0', pl.items[0] ? itemSvg(pl.items[0]) : '', 'innerHTML');
      this.set('hI1', pl.items[1] ? itemSvg(pl.items[1]) : '', 'innerHTML');
    } else {
      this.set('hI0', pl.nitro > 0 ? itemSvg('nitro') : '', 'innerHTML');
      this.set('hI1', pl.nitro > 1 ? itemSvg('nitro') : '', 'innerHTML');
      const k0 = pl.nitro > 0, k1 = pl.nitro > 1;
      if (this.hudCache.n0 !== k0) { this.hudCache.n0 = k0; $('hI0').classList.toggle('nitro', k0); }
      if (this.hudCache.n1 !== k1) { this.hudCache.n1 = k1; $('hI1').classList.toggle('nitro', k1); }
      const gw = Math.round(pl.gauge) + '%'; if (this.hudCache.gw !== gw) { this.hudCache.gw = gw; $('hGaugeBar').style.width = gw; }
    }
    // 익시드 게이지 (둥근 칸이 차오름)
    const exOn = pl.phys.boost.exceedActive, exP = exOn ? Math.round(pl.phys.boost.exceedTime / pl.cfg.exceedDuration * 100) : Math.round(pl.ex);
    const exCls = exOn ? 'act' : pl.exReady ? 'rdy' : '';
    if (this.hudCache.exP !== exP) { this.hudCache.exP = exP; $('hEx').style.setProperty('--p', exP); }
    if (this.hudCache.exC !== exCls) { this.hudCache.exC = exCls; $('hEx').className = 'exslot ' + exCls; $('tc').classList.toggle('exrdy', exCls === 'rdy'); }
    if (this.film) { const I = pl.input, b = pl.phys.boost, on = { left: I.left, right: I.right, drift: pl.phys.drift.active, nitro: b.nitroActive || b.exceedActive, mini: b.miniActive }; for (const k in on) if (this.hudCache['fk' + k] !== !!on[k]) { this.hudCache['fk' + k] = !!on[k]; $('fk_' + k).classList.toggle('on', !!on[k]); } }
    // 순위표
    const key = race.order.map(r => r.id + (r.finished ? 'f' : '')).join();
    if (this.hudCache.rank !== key) {
      this.hudCache.rank = key;
      $('hRank').innerHTML = race.order.map(r => `<li class="${r === pl ? 'me' : ''} ${r.finished && !r.dnf ? 'fin' : ''}"><i>${r.place}</i><span>${esc(r.name)}</span></li>`).join('');
    }
    // 역주행 · 안개 · 리타이어 카운트다운
    let sub = '';
    if (pl.wrongWay > 1.2 && !pl.finished) sub = '역주행 중이에요!';
    if (race.finishCountdown > 0 && !pl.finished) sub = `남은 시간 ${Math.ceil(race.finishCountdown)}초`;
    this.set('hSub', sub);
    $('fogfx').style.opacity = pl.fx.fog > 0 ? Math.min(1, pl.fx.fog) * 0.92 : 0;
    // 이름표
    this.updateLabels();
    if (!dt || (this.miniN = (this.miniN | 0) + 1) % 3 === 0) this.drawMini();
    if (this.noteT > 0) { this.noteT -= dt; if (this.noteT <= 0) $('hNote').classList.remove('on'); }
  }
  msg(text, sub = '', cls = '') { const b = $('hMsg'); b.textContent = text; b.className = ''; void b.offsetWidth; b.className = cls; if (sub !== undefined) { $('hSub').textContent = sub; this.hudCache.hSubtextContent = sub; } }
  exceedCue() {
    const e = $('hCue'); if (!e) return;
    e.textContent = 'EXCEED!'; e.classList.remove('pf'); e.classList.add('ex');
    e.classList.remove('on'); void e.offsetWidth; e.classList.add('on');
  }
  boostCue(perfect) {
    const e = $('hCue'); if (!e) return;
    e.textContent = perfect ? 'PERFECT 순간 부스터!' : '순간 부스터!'; e.classList.toggle('pf', perfect); e.classList.remove('ex');
    e.classList.remove('on'); void e.offsetWidth; e.classList.add('on');
  }
  note(t) { const n = $('hNote'); n.textContent = t; n.classList.add('on'); this.noteT = 1.6; }
  flash(col) { const f = $('flash'); f.style.background = col ? `radial-gradient(circle,transparent 42%,${col}88)` : ''; f.style.opacity = 1; clearTimeout(this._fl); this._fl = setTimeout(() => f.style.opacity = 0, 220); }

  // 속도계: 속도만큼 채워지고 부스터 종류에 따라 색이 바뀜
  speedBar(pl) {
    const H = this.hudCache, v = Math.round(Math.min(100, Math.max(0, pl.speed) / 58 * 100)), b = pl.phys.boost, e = $('hSpdBox');
    const c = b.exceedActive ? '#e05fff' : b.nitroActive ? '#2f9bff' : b.miniActive ? '#ff9a1f' : '#3fc98a';
    if (H.sv !== v) { H.sv = v; e.style.setProperty('--v', v); }
    if (H.sc !== c) { H.sc = c; e.style.setProperty('--vc', c); }
  }
  makeLabels() {
    for (const r of this.race.racers) {
      if (r === this.race.player) continue;
      const el = document.createElement('div'); el.className = 'rlabel' + (r.isRemote ? ' rem' : ''); el.textContent = r.name;
      $('hud').appendChild(el); this.labels.push({ r, el, vis: false });
    }
  }
  updateLabels() {
    const cam = this.camera, w = innerWidth, h = innerHeight, v = new THREE.Vector3();
    for (const L of this.labels) {
      const r = L.r; let show = false;
      if (r._pos && r.fx.fall <= 0) {
        v.copy(r._pos); const d = v.distanceTo(cam.position);
        if (d < 70) { v.y += 2.2; v.project(cam); if (v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1) { show = true; L.el.style.transform = `translate(${((v.x + 1) / 2 * w).toFixed(0)}px,${((1 - v.y) / 2 * h).toFixed(0)}px) translate(-50%,-100%)`; L.el.style.opacity = d > 45 ? (70 - d) / 25 : 1; } }
      }
      if (show !== L.vis) { L.vis = show; L.el.style.display = show ? 'block' : 'none'; }
    }
  }

  // ---------- 미니맵 (높이를 색으로)
  prepMini() {
    const tr = this.track, pts = tr.mini;
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const [x, z, y] of pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const S = 180, pad = 14, sc = (S - pad * 2) / Math.max(x1 - x0, z1 - z0);
    const ox = (S - (x1 - x0) * sc) / 2, oz = (S - (z1 - z0) * sc) / 2;
    this.mini = { map: (x, z) => [ox + (x - x0) * sc, oz + (z - z0) * sc] };
    const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
    for (const b of tr.miniB) drawTrackPath(g, b, this.mini.map, y0, y1, 4, true);
    drawTrackPath(g, pts, this.mini.map, y0, y1, 7);
    this.miniBg = c;
  }
  drawMini() {
    const c = $('hMini'), g = c.getContext('2d');
    g.clearRect(0, 0, 180, 180); g.drawImage(this.miniBg, 0, 0);
    const race = this.race;
    for (const r of race.racers.slice().sort((a, b) => (a === race.player) - (b === race.player))) {
      const f = this.track.at(r, this.tmpF2);
      const [x, y] = this.mini.map(f.px + f.rx * r.d, f.pz + f.rz * r.d);
      const me = r === (race.player || this.focus);
      g.beginPath(); g.arc(x, y, me ? 8 : 5, 0, Math.PI * 2);
      g.fillStyle = me ? '#ff4f7f' : r.isRemote ? '#2f8dff' : '#ffd83f'; g.fill();
      g.lineWidth = 2; g.strokeStyle = me ? '#fff' : '#22306b'; g.stroke();
    }
  }
}

export function esc(t) { return String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

// 맵 모양 그리기 (높을수록 따뜻한 색, 위에 지나가는 길이 위로 그려짐)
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
    g.strokeStyle = '#22306b'; g.lineWidth = lw + 4.5; g.stroke();
    g.strokeStyle = `hsl(${205 - tt * 165},${60 + tt * 40}%,${90 - tt * 22}%)`; g.lineWidth = lw; g.stroke();
  }
  if (open) return;
  // 출발선
  const [sx, sy] = map(pts[0][0], pts[0][1]);
  g.fillStyle = '#fff'; g.fillRect(sx - 4, sy - 4, 8, 8); g.strokeStyle = '#000'; g.lineWidth = 1.5; g.strokeRect(sx - 4, sy - 4, 8, 8);
}
