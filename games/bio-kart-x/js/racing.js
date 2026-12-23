// 레이스 화면: 트랙·카트 그리기 · 카메라 · 효과 · 소리 · HUD · 미니맵
import * as Look from './look.js';
import { toonU } from './toon.js';
import * as THREE from 'three';
import { buildTrack } from './track.js';
import { Race } from './race.js';
import { buildRacer } from './rider.js';
import { ITEMS } from './data.js';
import { Particles, Skids, makeFlames, makeShadow, makeMine, makeShield, makeExceedAura, themedBoxParts, themeFx, makeThemedMissile, makeThemedBubble, makeThemedPeel } from './fx.js';
import { audio } from './audio.js';
import { input } from './input.js';
import { pictoSvg } from './icons.js';

const $ = id => document.getElementById(id);
const wrapA = a => { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; };
const V3 = () => new THREE.Vector3();
const fmt = t => { if (!(t > 0)) t = 0; const m = Math.floor(t / 60), s = t - m * 60; return String(m).padStart(2, '0') + ':' + s.toFixed(2).padStart(5, '0'); };
export { fmt };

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
    const race = this.race = new Race(track, { mode: cfg.mode, laps: cfg.laps, online: cfg.online, difficulty: cfg.difficulty });
    cfg.racers.forEach(o => race.add(o));
    race.grid();
    // 카트 모델
    let n = 0;
    await Promise.all(race.racers.map(async (r, i) => {
      const vis = await buildRacer(r.kart, r.char, r.paint);
      r.visual = vis; r.color = RACER_COL[i % RACER_COL.length];
      vis.fl = makeFlames(vis);
      vis.shadow = makeShadow(); this.root.add(vis.shadow);
      vis.spin = 0; vis.flip = 0; vis.skid = null;
      vis.root.traverse(o => { if (o.isMesh) { o.castShadow = cfg.quality !== 'low'; o.receiveShadow = cfg.quality !== 'low'; } });
      this.root.add(vis.root);
      progress(0.55 + 0.35 * (++n / race.racers.length), '레이서 준비 중…');
    }));
    // 효과
    this.parts = new Particles(cfg.quality === 'low' ? 700 : 1500); this.root.add(this.parts.points);
    this.skids = new Skids(cfg.quality === 'low' ? 500 : 1200); this.root.add(this.skids.mesh);
    // 아이템 캡슐 (한 번에 그리기)
    // 맵 주제에 맞는 캡슐 (혈관=적혈구, 심장=하트, 공장=상자, 우주=캡시드 …)
    const themeKey = this.themeKey = track.map.theme;
    this.tfx = themeFx(themeKey);
    const bp = themedBoxParts(themeKey);
    const nB = Math.max(1, race.items.length);
    const shell = new THREE.InstancedMesh(bp.shellGeo, bp.shellMat, nB);
    const core = new THREE.InstancedMesh(bp.coreGeo, bp.coreMat, nB);
    const ring = new THREE.InstancedMesh(bp.ringGeo, bp.ringMat, nB);
    const cols = bp.T.cols;
    race.items.forEach((b, i) => core.setColorAt(i, new THREE.Color(cols[i % cols.length])));
    const parts = [shell, core, ring];
    let edge = null;
    if (bp.edge) { edge = new THREE.InstancedMesh(bp.edge, new THREE.MeshBasicMaterial({ color: bp.T.ring, transparent: true, opacity: 0.8 }), nB); parts.push(edge); }
    for (const m of parts) { m.frustumCulled = false; this.root.add(m); m.visible = cfg.mode === 'item' && race.items.length > 0; }
    this.boxes = { shell, core, ring, edge };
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
    this.parts.update(dt);
    this.updateSound();
    this.updateHud(dt);
    // 온라인: 내 상태 보내기 (초당 15번)
    if (this.onSend) { this.sendT -= dt; if (this.sendT <= 0) { this.sendT = 1 / 15; this.onSend(); } }
  }

  // 카트 위치 · 방향 (도로 틀 기준)
  placeOf(r, pos, F, U, T, R) {
    const f = this.track.frame(r.s, this.tmpF);
    const d = r.d, y = r.y, h = r.heading;
    U.set(f.ux, f.uy, f.uz); T.set(f.tx, f.ty, f.tz); R.set(f.rx, f.ry, f.rz);
    pos.set(f.px + f.rx * d + f.ux * y, f.py + f.ry * d + f.uy * y, f.pz + f.rz * d + f.uz * y);
    F.copy(T).multiplyScalar(Math.cos(h)).addScaledVector(R, Math.sin(h));
    return f;
  }

  updateVisuals(dt) {
    const race = this.race, t = performance.now() / 1000;
    const pos = V3(), F = V3(), U = V3(), T = V3(), R = V3(), X = V3(), M = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion();
    const camPos = this.camera.position;
    for (const r of race.racers) {
      const vis = r.visual; if (!vis) continue;
      const f = this.placeOf(r, pos, F, U, T, R);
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
      const bk = p.boost.nitroActive || p.boost.exceedActive ? 1 : p.boost.miniActive ? 0.65 : fx.draft > 0 ? 0.35 : fx.magnet > 0 ? 0.5 : 0;
      vis.fl.set(bk, t);
      // 그림자 (도로 위)
      const sh = vis.shadow;
      if (fx.fall > 0) sh.visible = false; else {
        sh.visible = true;
        sh.position.set(f.px + f.rx * r.d + f.ux * 0.04, f.py + f.ry * r.d + f.uy * 0.04, f.pz + f.rz * r.d + f.uz * 0.04);
        sh.quaternion.copy(q).multiply(q2.setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2));
        const air = Math.min(1, r.y / 6); sh.material.opacity = 1 - air * 0.7; sh.scale.setScalar(1 + air * 0.4);
      }
      // 실드 · 버블
      if (fx.shield > 0) { if (!vis.sh) { vis.sh = makeShield(); vis.sh.position.y = 0.9; vis.root.add(vis.sh); } vis.sh.visible = true; vis.sh.material.opacity = 0.16 + 0.08 * Math.sin(t * 10); }
      else if (vis.sh) vis.sh.visible = false;
      if (fx.bubble > 0) { if (!vis.bb) { vis.bb = makeThemedBubble(this.themeKey); vis.bb.position.y = 0.9; vis.root.add(vis.bb); } vis.bb.visible = true; vis.bb.scale.setScalar(1 + 0.06 * Math.sin(t * 8)); }
      else if (vis.bb) vis.bb.visible = false;
      // 익시드 오라
      if (p.boost.exceedActive) { if (!vis.ex) { vis.ex = makeExceedAura(); vis.root.add(vis.ex); } vis.ex.visible = true; vis.ex.userData.tick(t); }
      else if (vis.ex) vis.ex.visible = false;
      // 가까운 카트만 불꽃·자국
      const near = pos.distanceToSquared(camPos) < 90 * 90;
      if (near && p.drift.active && !p.airborne && fx.fall <= 0) {
        const c = p.drift.charge, col = c < 28 ? '#ffb347' : c < 70 ? '#38bdf8' : '#d8b4fe';
        for (const sx of [-0.75, 0.75]) {
          const wp = new THREE.Vector3(sx, 0.1, -0.95).applyQuaternion(q).add(pos);
          if (Math.random() < 0.8) this.parts.emit(wp.x, wp.y, wp.z, (Math.random() - 0.5) * 3 + U.x * 2, U.y * 2.5 + Math.random(), (Math.random() - 0.5) * 3 + U.z * 2, col, 0.35 + Math.random() * 0.25, 0.3, 8);
        }
        // 타이어 자국
        const a = this.wheelEdges(q, pos, R, -0.75), b = this.wheelEdges(q, pos, R, 0.75);
        if (vis.skid && vis.skid.a[0].distanceToSquared(a[0]) > 0.25 && vis.skid.a[0].distanceToSquared(a[0]) < 16) { this.skids.add(vis.skid.a[0], vis.skid.a[1], a[0], a[1]); this.skids.add(vis.skid.b[0], vis.skid.b[1], b[0], b[1]); vis.skid = { a, b }; }
        else if (!vis.skid || vis.skid.a[0].distanceToSquared(a[0]) >= 16) vis.skid = { a, b };
      } else vis.skid = null;
      if (near && bk > 0.5 && Math.random() < 0.5) {
        const bp = new THREE.Vector3(0, 0.6, -1.5).applyQuaternion(q).add(pos);
        this.parts.emit(bp.x, bp.y, bp.z, -F.x * 6 + (Math.random() - 0.5) * 2, -F.y * 6 + Math.random(), -F.z * 6 + (Math.random() - 0.5) * 2, p.boost.exceedActive ? (Math.random() < 0.5 ? '#e879f9' : '#fde047') : p.boost.nitroActive ? '#7dd3fc' : '#fde68a', 0.5, 0.25, 0);
      }
      r._pos = r._pos || V3(); r._pos.copy(pos);
    }
    // 아이템 캡슐
    if (this.boxes.shell.visible) {
      const { shell, core, ring, edge } = this.boxes, m = new THREE.Matrix4(), s1 = new THREE.Vector3();
      race.items.forEach((b, i) => {
        const f = this.track.frame(b.s, this.tmpF2);
        const sc = b.alive ? 1 : Math.max(0, 1 - b.t) * 0;
        const y = 1.25 + Math.sin(t * 2.5 + i) * 0.15;
        pos.set(f.px + f.rx * b.d + f.ux * y, f.py + f.ry * b.d + f.uy * y, f.pz + f.rz * b.d + f.uz * y);
        s1.setScalar(sc);
        m.compose(pos, q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), t * 0.8 + i), s1); shell.setMatrixAt(i, m); if (edge) edge.setMatrixAt(i, m);
        m.compose(pos, q.setFromEuler(new THREE.Euler(t * 1.3 + i, t * 2 + i, 0)), s1); core.setMatrixAt(i, m);
        m.compose(pos, q.setFromEuler(new THREE.Euler(Math.PI / 2 + Math.sin(t + i) * 0.4, t * 1.6, 0)), s1); ring.setMatrixAt(i, m);
      });
      shell.instanceMatrix.needsUpdate = core.instanceMatrix.needsUpdate = ring.instanceMatrix.needsUpdate = true;
      if (edge) edge.instanceMatrix.needsUpdate = true;
    }
    // 투사체 · 설치물
    const live = new Set();
    const put = (o, make, y, spinY) => {
      let m = this.projMeshes.get(o);
      if (!m) { m = make(); this.projMeshes.set(o, m); this.root.add(m); }
      live.add(o);
      const f = this.track.frame(o.s, this.tmpF2);
      m.position.set(f.px + f.rx * o.d + f.ux * y, f.py + f.ry * o.d + f.uy * y, f.pz + f.rz * o.d + f.uz * y);
      U.set(f.ux, f.uy, f.uz); T.set(f.tx, f.ty, f.tz); X.crossVectors(U, T);
      M.makeBasis(X, U, T); m.quaternion.setFromRotationMatrix(M);
      if (spinY) m.rotateY(t * spinY);
    };
    const tk = this.themeKey;
    for (const pr of race.projectiles) put(pr, pr.type === 'missile' ? () => makeThemedMissile(tk) : () => makeThemedBubble(tk), pr.y || 1, 0);
    for (const dr of race.drops) put(dr, dr.type === 'mine' ? () => this.mineProto.clone() : () => makeThemedPeel(tk), dr.type === 'mine' ? 0.35 : 0.05, dr.type === 'mine' ? 1.5 : 0);
    for (const [o, m] of this.projMeshes) if (!live.has(o)) {
      this.root.remove(m); this.projMeshes.delete(o);
      // 다 쓴 투사체 모양은 바로 정리 (지뢰는 공용 모델이라 그대로)
      if (o.type !== 'mine') m.traverse(x => { if (x.geometry) x.geometry.dispose(); if (x.material) x.material.dispose(); });
    }
  }
  wheelEdges(q, pos, R, sx) {
    const c = new THREE.Vector3(sx, 0.03, -0.95).applyQuaternion(q).add(pos);
    return [c.clone().addScaledVector(R, -0.14), c.clone().addScaledVector(R, 0.14)];
  }

  updateCamera(dt) {
    const pl = this.race.player || this.race.order[0]; if (!pl || !pl.visual) return;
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
    const back = dist + v * 0.02 + (boost ? 0.8 : 0);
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
    let fov = 66 + Math.min(10, v / 6) + (boost ? 5 : 0);
    if (asp < 1.2) fov = Math.min(100, 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(fov * 1.25) / 2) / asp) * 180 / Math.PI);
    if (Math.abs(cam.fov - fov) > 0.05) { cam.fov += (fov - cam.fov) * Math.min(1, dt * 4); cam.updateProjectionMatrix(); }
  }

  // ---------- 이벤트 → 소리 · 글자 · 효과
  handleEvents() {
    const race = this.race, pl = race.player;
    for (const [type, r, v] of race.events) {
      switch (type) {
        case 'count': this.msg(String(v), v <= 2 ? (input.touchUsed && input.autoAccel ? 'GO 순간 드리프트 버튼을 톡! = 스타트 부스터' : `GO 순간 ${input.keyLabel('accel')} 키를 눌러 스타트 부스터`) : '', 'pop'); audio.beep(520, 0.18, 'square', 0.2); break;
        case 'go': this.msg('GO!', '', 'go pop'); audio.beep(1040, 0.4, 'square', 0.22); audio.bgm(true); setTimeout(() => this.msg(''), 900); break;
        case 'startboost': if (r === pl) { if (v === 'perfect') { this.msg('PERFECT', '스타트 부스터!', 'go pop'); setTimeout(() => this.msg(''), 900); } else this.note('스타트 부스터!'); audio.play('nitro'); this.flash(); } break;
        case 'startfail': if (r === pl) this.note('너무 빨리 눌렀어요! (GO 순간에 누르세요)'); break;
        case 'lap': this.msg('LAP ' + (r.lap + 1), '', 'pop'); audio.beep(880, 0.15, 'triangle'); setTimeout(() => this.msg(''), 1300); break;
        case 'finallap': this.msg('최종 랩!', '', 'warn pop'); audio.beep(988, 0.12, 'triangle'); audio.beep(1318, 0.2, 'triangle'); setTimeout(() => this.msg(''), 1600); break;
        case 'finish': if (r === pl) { this.msg('FINISH!', r.place + '위 · ' + fmt(r.finishTime), 'go pop'); audio.fanfare(); } break;
        case 'firstfinish': if (r !== pl && pl && !pl.finished) this.note(`${r.name} 완주! ${race.online ? 15 : 12}초 안에 들어오세요`); break;
        case 'retire': this.msg('리타이어', '', 'warn pop'); break;
        case 'shock': this.flash('#fde047'); audio.beep(220, 0.5, 'sawtooth', 0.2, 0.5); if (r !== pl) this.note(`${r.name}의 신경 쇼크!`); break;
        case 'fog': if (r !== pl) this.note('앞이 안 보여요!'); break;
        case 'explode': if (r && r._pos) { const bc = this.tfx.boom; this.parts.burst(r._pos, bc[0], 30, 9, 0.8); this.parts.burst(r._pos, bc[1], 16, 6, 0.5); } if (r === pl) { this.shake = 1; } audio.play('crash', { vol: r === pl ? 1 : 0.35 }); break;
        case 'slip': if (r === pl) audio.play('wall', { rate: 0.7 }); break;
        case 'end': if (!this.endFired) { this.endFired = true; audio.bgm(false); setTimeout(() => this.onEnd && this.onEnd(), 1800); } break;
      }
    }
    race.events.length = 0;
    for (const r of race.racers) {
      const me = r === pl;
      for (const [type, v] of r.events) {
        if (me) switch (type) {
          case 'wall': audio.play('wall', { vol: 0.4 + v * 0.6 }); this.shake = Math.max(this.shake, v * 0.8); break;
          case 'bump': audio.play('wall', { vol: 0.35, rate: 1.2 }); break;
          case 'miniboost': audio.play('atp', { vol: v === 'perfect' ? 0.9 : 0.6, rate: v === 'perfect' ? 1.15 : 1 }); this.flash(); this.boostCue(v === "perfect"); break;
          case 'nitro': audio.play('nitro'); this.flash(); break;
          case 'pad': audio.play('atp'); this.flash(); break;
          case 'gauge': audio.play('chime', { rate: 1.3 }); this.note('부스터 +1'); break;
          case 'exready': audio.play('chime', { rate: 1.6 }); this.note(input.touchUsed ? '익시드 준비! 보라 버튼을 누르세요' : `익시드 준비! ${input.keyLabel('exceed')} 키를 누르세요`); break;
          case 'exceed': audio.play('nitro', { rate: 0.8 }); audio.play('atp', { rate: 1.3 }); this.flash('#c084fc'); this.exceedCue(); this.shake = Math.max(this.shake, 0.4); break;
          case 'getitem': audio.play('chime'); break;
          case 'draft': this.note('드래프트!'); audio.beep(660, 0.25, 'sine', 0.15, 1.6); break;
          case 'fall': this.note('추락! 복귀 중…'); audio.beep(440, 0.5, 'sine', 0.15, 0.4); break;
          case 'jump': audio.beep(300, 0.25, 'sine', 0.12, 2); break;
          case 'land': audio.play('wall', { vol: 0.3, rate: 0.8 }); break;
          case 'hit': audio.play('crash'); this.shake = 0.8; this.note(v === 'bubble' ? '버블에 갇혔어요!' : v === 'shock' ? '몸이 작아졌어요!' : '맞았어요!'); break;
          case 'shieldbreak': audio.play('chime', { rate: 0.7 }); this.note('실드가 막았어요!'); break;
          case 'boom': this.shake = 1; break;
          case 'use': if (v === 'missile' || v === 'bubble') audio.beep(400, 0.3, 'sawtooth', 0.12, 2.2); if (v === 'shield') audio.play('chime', { rate: 0.8 }); break;
        }
        else if (type === 'hit' && r._pos && r._pos.distanceTo(this.camera.position) < 60) audio.play('crash', { vol: 0.3 });
        if (type === 'miniboost' && r._pos && r.visual) this.parts.burst(r._pos, '#38bdf8', 10, 3, 0.4, 0.4);
        if (type === 'exceed' && r._pos) { this.parts.burst(r._pos, '#e879f9', 30, 9, 0.7, 0.6); this.parts.burst(r._pos, '#fde047', 14, 6, 0.5, 0.5); }
        if (type === 'hit' && v === 'flip' && r._pos) this.parts.burst(r._pos, this.tfx.boom[0], 24, 8, 0.7);
        if (type === 'hit' && v !== 'flip' && r._pos) this.parts.burst(r._pos, this.tfx.boom[1], 12, 5, 0.5, 0.5);
        if (type === 'box' && r._pos) { const cs = this.tfx.cols; this.parts.burst(r._pos, cs[0], 10, 5, 0.45, 0.45); this.parts.burst(r._pos, cs[1 % cs.length], 8, 4, 0.4, 0.4); }
      }
      r.events.length = 0;
    }
  }

  updateSound() {
    const pl = this.race.player; if (!pl || !audio.ctx) return;
    const v = Math.max(0, pl.speed), racing = this.race.state !== 'count' || true;
    const bike = pl.visual && pl.visual.bike;
    audio.loop('engine', bike ? 'engineBike' : 'engine', racing && !this.paused ? 0.32 : 0, 0.6 + Math.min(1.3, v / 38) + (pl.phys.boost.nitroActive ? 0.15 : 0));
    audio.loop('skid', 'skid', pl.phys.drift.active && !pl.phys.airborne && !this.paused ? 0.4 : 0, 1);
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
    const race = this.race, pl = race.player; if (!pl) return;
    this.set('hPlace', String(pl.place));
    this.set('hLap', Math.min(race.laps, Math.max(1, pl.lap + 1)) + '/' + race.laps);
    const tNow = pl.finished ? pl.finishTime : Math.max(0, race.time);
    this.set('hTime', fmt(tNow));
    this.set('hSpd', String(Math.round(Math.max(0, pl.speed) * 4.6)));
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
    // 순위표
    const key = race.order.map(r => r.id + (r.finished ? 'f' : '')).join();
    if (this.hudCache.rank !== key) {
      this.hudCache.rank = key;
      $('hRank').innerHTML = race.order.map(r => `<li class="${r === pl ? 'me' : ''} ${r.finished && !r.dnf ? 'fin' : ''}"><i>${r.place}</i><span>${esc(r.name)}</span></li>`).join('');
    }
    // 역주행 · 안개 · 리타이어 카운트다운
    let sub = '';
    if (pl.wrongWay > 1.2 && !pl.finished) sub = '⚠ 역주행 중이에요!';
    if (race.finishCountdown > 0 && !pl.finished) sub = `남은 시간 ${Math.ceil(race.finishCountdown)}초`;
    this.set('hSub', sub);
    $('fogfx').style.opacity = pl.fx.fog > 0 ? Math.min(1, pl.fx.fog) * 0.92 : 0;
    // 이름표
    this.updateLabels();
    this.drawMini();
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
  flash(col) { const f = $('flash'); f.style.background = col ? `radial-gradient(circle,transparent 30%,${col}66)` : ''; f.style.opacity = 1; clearTimeout(this._fl); this._fl = setTimeout(() => f.style.opacity = 0, 220); }

  makeLabels() {
    for (const r of this.race.racers) {
      if (r === this.race.player) continue;
      const el = document.createElement('div'); el.className = 'rlabel'; el.textContent = r.name;
      el.style.cssText = `position:absolute;left:0;top:0;pointer-events:none;font:800 12px/1 "Noto Sans KR",sans-serif;color:#fff;background:${r.isRemote ? 'rgba(59,130,246,.75)' : 'rgba(10,16,36,.6)'};padding:3px 7px;border-radius:6px;white-space:nowrap;will-change:transform;z-index:3;display:none`;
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
    drawTrackPath(g, pts, this.mini.map, y0, y1, 5);
    this.miniBg = c;
  }
  drawMini() {
    const c = $('hMini'), g = c.getContext('2d');
    g.clearRect(0, 0, 180, 180); g.drawImage(this.miniBg, 0, 0);
    const race = this.race;
    for (const r of race.racers.slice().sort((a, b) => (a === race.player) - (b === race.player))) {
      const f = this.track.frame(r.s, this.tmpF2);
      const [x, y] = this.mini.map(f.px + f.rx * r.d, f.pz + f.rz * r.d);
      const me = r === race.player;
      g.beginPath(); g.arc(x, y, me ? 6 : 4, 0, Math.PI * 2);
      g.fillStyle = me ? '#ffd34d' : r.isRemote ? '#60a5fa' : '#e2e8f0'; g.fill();
      g.lineWidth = 2; g.strokeStyle = me ? '#2a1300' : 'rgba(0,0,0,.6)'; g.stroke();
    }
  }
}

export function esc(t) { return String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

// 맵 모양 그리기 (높을수록 따뜻한 색, 위에 지나가는 길이 위로 그려짐)
export function drawTrackPath(g, pts, map, y0, y1, lw) {
  // 몇 점씩 묶어 높이 순서로 그림 → 위로 지나가는 다리가 위에 보임
  const n = pts.length, CH = 10, chunks = [];
  for (let i = 0; i < n; i += CH) {
    const c = []; for (let k = 0; k <= CH && i + k <= n; k++) c.push(pts[(i + k) % n]);
    chunks.push({ c, y: c.reduce((a, p) => a + p[2], 0) / c.length });
  }
  chunks.sort((a, b) => a.y - b.y);
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (const ch of chunks) {
    g.beginPath(); ch.c.forEach((p, k) => { const [x, y] = map(p[0], p[1]); k ? g.lineTo(x, y) : g.moveTo(x, y); });
    const tt = y1 > y0 ? (ch.y - y0) / (y1 - y0) : 0.5;
    g.strokeStyle = 'rgba(0,0,0,.75)'; g.lineWidth = lw + 3; g.stroke();
    g.strokeStyle = `hsl(${200 - tt * 170},90%,${58 + tt * 8}%)`; g.lineWidth = lw; g.stroke();
  }
  // 출발선
  const [sx, sy] = map(pts[0][0], pts[0][1]);
  g.fillStyle = '#fff'; g.fillRect(sx - 4, sy - 4, 8, 8); g.strokeStyle = '#000'; g.lineWidth = 1.5; g.strokeRect(sx - 4, sy - 4, 8, 8);
}
