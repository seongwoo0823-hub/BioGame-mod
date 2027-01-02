/* 바이오 스트라이크 감염체: 등장·움직임·공격·쓰러짐·보스
   알아챔(눈·총소리·맞음·동료) → 둘러싸기·옆으로 돌기 → 준비 동작이 보이는 공격. 숫자는 data.js 의 MON */
'use strict';
/* ===================== 공용 ===================== */
const monCenter = m => m.c;
function setMonC(m) { m.c.set(m.foot.x, m.foot.y + (m.type === 'boss' ? 2.5 : Math.min(m.def.cy, m.g.h * .62)), m.foot.z); }
const _tg = new V3(), _ma = new V3(), _mb = new V3(), MONF = (x, z, y) => G.W ? PHYS.floorAt(G.W, x, z, .06, y + .45) : 0, _sl = [];
const MONS = (x, y, z) => { if (!G.W) return false; for (const b of GRID.near(G.W, x, z, x, z, _sl)) if (x > b.minx && x < b.maxx && y > b.miny && y < b.maxy && z > b.minz && z < b.maxz) return b; return false; };
const voice = (m, ev, v) => SFX.play('mon_' + m.type + '_' + ev, v == null ? 1 : v, m.c.clone());
// 넘을 수 있는 높이와 걸음 간격 배수
const VAULT = { phage: 2.4, prion: 1.7, tb: .8, staph: 1, amoeba: .7, boss: 1.3 };
const SPORE = { candida: '#a8a08c', virus: '#8f9488', tb: '#9a8f76' };
/* ===================== 등장 ===================== */
function spawnMonster(type, x, z, o) {
  o = o || {}; const def = MON[type], D = DIFFS[SET.diff] || DIFFS[1], hp = def.hp * (o.hpMul || 1) * D.hp, boss = type === 'boss', W = G.W; if (boss) { x = W.bossPos.x; z = W.bossPos.z; o.y = PHYS.floorAt(W, x, z, .6, W.bossPos.y + .6); }
  if (o.y == null) { const bad = (a, b) => Math.abs(a) > W.S - 1 || Math.abs(b) > W.S - 1 || W.boxes.some(q => q.miny < 1.5 && q.maxy > .3 && a + def.r > q.minx && a - def.r < q.maxx && b + def.r > q.minz && b - def.r < q.maxz); const x0 = x, z0 = z; for (let k = 0; k < 40 && bad(x, z); k++) { const a = k * 2.4, r = .6 + k * .3; x = x0 + Math.cos(a) * r; z = z0 + Math.sin(a) * r; } }
  const g = BSGerm.make(type), y = o.y != null ? o.y : PHYS.floorAt(W, x, z, .2, .6), P = G.player, m = { type, def, g, alive: true, hp, maxHp: hp, r: def.r, c: new V3(), foot: new V3(x, y, z), vel: new V3(), yaw: P ? Math.atan2(P.pos.x - x, P.pos.z - z) + rand(-.5, .5) : 0, t: rand(0, 10), cd: rand(.8, 1.8), grow: o.quick ? .6 : 0, flash: 0, side: Math.random() < .5 ? -1 : 1, losT: rand(0, .3), los: false, wind: null, dashT: 0, dashCd: rand(2, 4), leapCd: rand(1, 3), burn: 0, slow: 0, ice: 0, frz: 0, q: [], ground: true, dmgMul: D.dmg * (o.dmgMul || 1), acc: 0,
    aware: boss || o.aware ? 1 : 0, lazy: rand(6, 11), idleT: rand(2, 7), pace: rand(.9, 1.1), flank: !def.ranged && !def.slam && Math.random() < .45 ? rand(.45, .95) : 0, slotA: null, stag: 0, pain: 0, mvx: 0, mvz: 0, blk: 0, id: ++MONN };
  m.e = { pos: m.foot, vel: m.vel, r: boss ? .95 : Math.min(def.r * .7, .48), h: boss ? 3 : Math.min(1.6, g.h * .85), ground: true }; if (boss) { m.phase = 1; m.atk = { volley: 5, burst: 3, summon: 9, charge: 11 }; m.tele = 0; }
  g.root.position.copy(m.foot); g.root.rotation.y = m.yaw; g.update(.01, { ground: true, grow: .02 }); scene.add(g.root); setMonC(m); G.monsters.push(m); _ma.copy(m.foot); _ma.y += .15; FX.smoke(_ma, '#6d685c', boss ? 10 : 4, boss ? 1.4 : .6, boss ? 1.4 : .45); return m;
}
let MONN = 0;
/* ===================== 맞기 ===================== */
function damageMonster(m, dmg, head, point, wid) {
  if (!m.alive) return false; const F = WEAPONS[wid] && WEAPONS[wid].flame, boss = m.type === 'boss'; if (m.def.armor && !head && F !== 'fire' && wid !== 'burn') dmg *= m.def.armor; if (F === 'fire') m.burn = 3; if (F === 'ice') { m.slow = 1.2; m.ice += boss ? 1 : 260 / m.maxHp + 1.2; if (m.ice > 26 && m.frz <= 0 && !boss) { m.frz = 2.2; m.ice = 0; FX.burst(m.c, '#c5d2d4', 12, 4, .12, 8, .7); SFX.play('ice', 1, m.c); } } if (m.frz > 0 && !F) dmg *= 1.3; m.hp -= dmg; rouse(m, 1);
  m.acc += dmg; if (!F && wid !== 'burn' || m.acc > 22) { dmgNum(point, m.acc, head); m.acc = 0; m.flash = 1; }
  if (wid !== 'burn' && !F) {
    const p = G.player, dx = m.c.x - p.pos.x, dz = m.c.z - p.pos.z, L = Math.hypot(dx, dz) || 1, k = clamp(dmg / m.maxHp * 2.4, .12, 1) * (boss ? .15 : 1), heavy = boss || m.def.slam; m.g.hit(dx / L, dz / L, k, point ? clamp((point.y - m.foot.y) / m.g.h, 0, 1) : .6); if (!heavy) { m.vel.x += dx / L * k * 2.6; m.vel.z += dz / L * k * 2.6; }
    _mb.set(dx / L, .1, dz / L); if (point) FX.fluid(point, _mb, Math.min(1.6, .5 + k), m.def.col); m.pain += dmg / m.maxHp * (head ? 1.5 : 1); if (G.time - (m.hurtS || 0) > .5) { m.hurtS = G.time; voice(m, 'hurt', .9); }
    if (!boss && m.hp > 0 && m.stag <= 0 && m.pain > (heavy ? .45 : .34) && m.dashT <= 0 && m.ground && !m.vault && m.frz <= 0) { m.pain = 0; m.stag = heavy ? .75 : .6; m.wind = null; m.cd = Math.max(m.cd, .5); m.g.play('stagger', m.stag + .25); }
  }
  if (m.hp <= 0) { m.lastW = wid; m.lastHead = head; m.lastPt = point && point.clone(); killMonster(m); return true; } return false;
}
/* 알아챔. why 1=맞음·소리 */
function rouse(m, why) { if (m.aware || !m.alive) return; m.aware = 1; m.turnT = .35; if (m.grow >= 1 && !m.wind && why !== 2) { m.g.play('alert', .8); m.halt = m.type === 'prion' ? .15 : .4; } voice(m, 'alert'); for (const o of G.monsters) if (o !== m && !o.aware && o.c.distanceToSquared(m.c) < 64) { o.lazy = Math.min(o.lazy, rand(.2, .9)); } }
function killMonster(m) {
  if (!m.alive) return; m.alive = false; const c = m.c.clone(), big = m.type === 'boss', p = G.player, dx = c.x - p.pos.x, dz = c.z - p.pos.z, L = Math.hypot(dx, dz) || 1; m.g.flash(0);
  if (m.frz > 0) { FX.burst(c, '#c5d2d4', 26, 6, .16, 13, 1); SFX.play('glass', .8, c); scene.remove(m.g.root); m.g.dispose(); }
  else { const w = m.lastW, blast = /gren|barrel|boom|rocket/.test(w || '') || w === 'nade', low = m.lastPt && m.lastPt.y - m.foot.y < m.g.h * .38, sp = Math.hypot(m.vel.x, m.vel.z), kind = blast ? 'blast' : big || m.def.slam ? 'knees' : sp > 3 && (low || Math.random() < .5) ? 'trip' : w === 'shotgun' || w === 'sniper' ? 'back' : m.lastHead ? 'drop' : pick(['back', 'twist', 'knees', 'drop']); m.g.tint(1, 1, 1); m.g.die(dx / L, dz / L, big || blast, kind); G.dying.push({ g: m.g, m, vy: m.ground ? 0 : m.vel.y, vx: m.vel.x, vz: m.vel.z, t: 0 }); voice(m, 'die'); }
  _mb.set(dx / L, .3, dz / L); FX.fluid(m.lastPt || c, _mb, big ? 3 : 1.5, m.def.col); if (SPORE[m.type] || big) FX.spore(c, big ? 14 : 4, SPORE[m.type] || '#8b8674', big ? 2 : .8); p.kills++; const sc = m.def.score; if (G.story) G.story.score += sc; if (G.surv) G.surv.score += sc; killpop('+' + sc, m.def.name + ' 처치');
  if (m.def.split && !BSGerm.has(m.def.split)) BSGerm.load(m.def.split).catch(() => {}); else if (m.def.split) for (const s of [-1, 1]) { const n = spawnMonster(m.def.split, m.foot.x + s * .5, m.foot.z + rand(-.3, .3), { y: m.foot.y + .5, quick: 1, aware: 1 }); n.vel.set(s * 3 + dx / L * 1.5, 4.2, rand(-1.5, 1.5) + dz / L * 1.5); n.leaping = 1; n.ground = n.e.ground = false; }
  if (Math.random() < (G.surv ? .16 : .12) || m.def.slam) spawnPickup(c.x, PHYS.floorAt(G.W, c.x, c.z, .2, m.foot.y + .5) + .5, c.z, false); if (big && G.story) G.story.bossDead = true;
}
function updateDying(dt) {
  const max = SET.q === 'low' ? 5 : 10; for (let i = G.dying.length - 1; i >= 0; i--) { const d = G.dying[i], r = d.g.root; d.t += dt; const vis = inView(r.position, d.g.h); d.ad = (d.ad || 0) + dt; if (vis || d.ad > .1 || d.t < .5) { const ev = d.g.update(d.ad, { ground: true, floor: MONF, solid: MONS }); d.ad = 0; if (ev) for (const e of ev) if (e === 'fall') { SFX.play('land', .8, r.position); _ma.copy(r.position); _ma.y += .1; FX.smoke(_ma, '#7a7466', 3, .6, .5); } } if (d.g.done() || G.dying.length > max && !i && d.t > 1.5) { scene.remove(r); d.g.dispose(); G.dying.splice(i, 1); } }
}
/* ===================== 공격 ===================== */
function strike(m, k) {
  const P = G.player, d = m.def; if (!P.alive) return; const dx = P.pos.x - m.foot.x, dz = P.pos.z - m.foot.z, L = Math.hypot(dx, dz) || 1, dy = Math.abs(P.pos.y + .8 - m.c.y), face = (dx * Math.sin(m.yaw) + dz * Math.cos(m.yaw)) / L;
  if (L < d.reach + P.r + k && dy < 1.4 + m.r && (face > .35 || L < 1)) { hurtPlayer(d.dmg * m.dmgMul, m.c); SFX.play('bite', 1, m.c); if (d.slam) { P.vel.y = Math.max(P.vel.y, 3); P.vel.x += dx / L * 4; P.vel.z += dz / L * 4; } }
  if (d.slam) slamFx(m, 1.2, 1); if (m.type === 'phage' || m.type === 'hpylori') FX.fluid(_ma.set(m.c.x + Math.sin(m.yaw) * .6, m.c.y, m.c.z + Math.cos(m.yaw) * .6), null, .4, d.col);
}
function slamFx(m, r, k) { _ma.set(m.foot.x + Math.sin(m.yaw) * r, m.foot.y + .1, m.foot.z + Math.cos(m.yaw) * r); FX.smoke(_ma, '#7a7466', 8 * k, .7 * k, .7 * k); SFX.play('land', 1, m.c); G.shake = Math.max(G.shake, .5 * k - cam.position.distanceTo(m.c) / 30); }
// 준비 동작을 시작하고, 때리는 순간(w.t=0)에 kind 를 실행
function windup(m, anim, dur, kind) { const hit = m.g.play(anim, dur); m.wind = { t: hit || dur * .45, d: hit || dur * .45, kind, end: dur }; voice(m, 'attack', .9); return m.wind; }
function shootFrom(m) { return new V3(m.c.x + Math.sin(m.yaw) * m.r * .9 + Math.cos(m.yaw) * .18, m.foot.y + m.g.h * .78, m.c.z + Math.cos(m.yaw) * m.r * .9 - Math.sin(m.yaw) * .18); }
function shootOne(m) {
  const d = m.def, a = shootFrom(m), v = new V3().subVectors(_tg, a); if (d.lob) { const hd = Math.hypot(v.x, v.z), t = Math.max(.35, hd / d.pspd); v.set(v.x / t, (v.y + 9 * t * t) / t, v.z / t); spawnEProj(a, v, d.dmg * m.dmgMul, d.pcol, 18, d.spore ? .17 : .15, d.spore, d.spore ? 'sac' : 'glob'); } else { v.x += rand(-.5, .5); v.y += rand(-.3, .3); v.normalize().multiplyScalar(d.pspd); spawnEProj(a, v, d.dmg * m.dmgMul, d.pcol, 0, d.chain ? .085 : .07, false, d.chain ? 'bead' : 'spine'); } SFX.play('spit', .8, a);
}
function monsterShoot(m) { shootOne(m); if (m.def.chain) for (let i = 1; i < m.def.chain; i++) m.q.push({ t: .13 }); }
function spikeBurst(m) { const d = m.def, a = shootFrom(m), b = Math.atan2(_tg.x - a.x, _tg.z - a.z), hd = Math.hypot(_tg.x - a.x, _tg.z - a.z) || 1, y = (_tg.y - a.y) / hd; for (let i = 0; i < d.burst; i++) { const q = b + (i - (d.burst - 1) / 2) * .15, v = new V3(Math.sin(q), y, Math.cos(q)).normalize().multiplyScalar(d.pspd); spawnEProj(a, v, d.dmg * m.dmgMul, d.pcol, 0, .08, false, 'club'); } FX.spore(a, 3, '#7c675c', .6); SFX.play('spit', 1, a); }
/* 날아오는 것: 가시·곤봉·점액·포자 주머니·구슬. 그늘진 곳에서도 보이게 옅은 뿌연 꼬리를 남김 */
const EPool = [], EMat = new Map(); let EGeo = null;
function eGeo() {
  const V2 = THREE.Vector2, L = a => new THREE.LatheGeometry(a.map(p => new V2(...p)), 9).rotateX(Math.PI / 2), rough = (g, k) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = 1 + k * Math.sin(x * 5.1 + y * 3.7) * Math.sin(z * 4.3 + x * 2.9); p.setXYZ(i, x * q, y * q, z * q); } g.computeVertexNormals(); return g; };
  // 말라붙은 껍질처럼: 울퉁불퉁한 겉, 골은 어둡고 끝은 바랜 색
  const skin = (g, k, f) => { const p = g.attributes.position, c = new Float32Array(p.count * 3), h = (x, y, z) => Math.sin(x * f + y * 1.7) * Math.sin(y * f * 1.3 + z * 2.1) * Math.sin(z * f + x * 1.3); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = h(x, y, z) + .5 * h(y * 2.3, z * 2.3, x * 2.3), w = 1 + n * k; p.setXYZ(i, x * w, y * w, z * w); const t = clamp(.5 + n * 1.5, .1, 1.3); c[i * 3] = t; c[i * 3 + 1] = t * .95; c[i * 3 + 2] = t * .88; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); return g; };
  // 면이 이어져 보이게: 같은 자리 점끼리 방향을 평균
  const soft = g => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, M = new Map(), key = i => p.getX(i).toFixed(3) + p.getY(i).toFixed(3) + p.getZ(i).toFixed(3); for (let i = 0; i < p.count; i++) { const k = key(i), v = M.get(k) || [0, 0, 0]; v[0] += n.getX(i); v[1] += n.getY(i); v[2] += n.getZ(i); M.set(k, v); } for (let i = 0; i < p.count; i++) { const v = M.get(key(i)), l = Math.hypot(...v) || 1; n.setXYZ(i, v[0] / l, v[1] / l, v[2] / l); } return g; };
  // 껍질 조각 무리: 작은 심 둘레로 얇은 조각이 흩어져 뒤로 꼬리를 끈다
  const flakes = () => { const P = [], N = [], C = [], h = i => { const q = Math.sin(i * 127.1 + 3.7) * 43758.5; return q - Math.floor(q); }, put = (g, c) => { for (let i = 0; i < g.attributes.position.count; i++) { const a = g.attributes; P.push(a.position.getX(i), a.position.getY(i), a.position.getZ(i)); N.push(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i)); C.push(c, c * .94, c * .86); } }, m = new THREE.Matrix4(), q = new THREE.Quaternion(); for (let i = 0; i < 20; i++) { const b = i * 7, t = h(b), a = h(b + 1) * TAU, r = (.15 + .75 * h(b + 2)) * (1 - t * .55), s = (i < 4 ? .42 : .13 + .2 * h(b + 3)) * (1 - t * .4), g = soft(new THREE.IcosahedronGeometry(1, i < 4 ? 1 : 0)); q.setFromEuler(new THREE.Euler(h(b + 4) * 6, h(b + 5) * 6, h(b + 6) * 6)); m.compose(new V3(Math.cos(a) * r * (i < 4 ? .45 : 1), Math.sin(a) * r * (i < 4 ? .45 : 1), .8 - t * 3.4), q, new V3(s, s * (i < 4 ? .8 : .32), s * .75)); g.applyMatrix4(m); put(g, .45 + .7 * h(b + 2)); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g; };
  const all = { spine: L([[0, -4], [.34, -3.6], [.24, -2.6], [.2, 0], [.16, 2.4], [0, 4]]), glob: rough(new THREE.IcosahedronGeometry(1, 2), .28), sac: rough(new THREE.IcosahedronGeometry(1, 2), .14), bead: new THREE.IcosahedronGeometry(1, 3) }; for (const k in all) { all[k] = soft(skin(all[k], k === 'glob' ? .1 : .3, k === 'spine' ? 4.5 : 3.6)); } all.club = flakes(); return all;
}
function spawnEProj(pos, vel, dmg, col, grav, r, spore, kind) {
  kind = kind || 'bead'; EGeo = EGeo || eGeo(); let i = EPool.findIndex(q => q.userData.k === kind), m; if (i >= 0) m = EPool.splice(i, 1)[0]; else { m = new THREE.Mesh(EGeo[kind]); m.userData.k = kind; } const key = col + kind; if (!EMat.has(key)) { const k = new THREE.Color(col), l = (k.r + k.g + k.b) / 3, q = GFX.mat({ color: new THREE.Color(k.r * .3 + l * .7, k.g * .3 + l * .68, k.b * .3 + l * .62).multiplyScalar(kind === 'glob' ? .5 : .3), rough: kind === 'glob' ? .2 : .85 }); q.vertexColors = true; GFX.patch(q, { key: 'eproj', shader: s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n { float d = length( vViewPosition ); if ( d < 1.6 && fract( 52.9829 * fract( dot( gl_FragCoord.xy, vec2( .06711, .00584 ) ) ) ) > smoothstep( .55, 1.6, d ) ) discard; }'); } }); EMat.set(key, q); } m.material = EMat.get(key); m.castShadow = false; m.scale.setScalar(r); m.position.copy(pos); scene.add(m);
  const q = { m, pos: pos.clone(), vel, dmg, col, g: grav, r, life: 6, spore, kind, tr: 0 }; eAim(q); G.eprojs.push(q);
}
function eAim(q) { if (q.kind === 'spine' || q.kind === 'club') q.m.lookAt(_mb.copy(q.pos).add(q.vel)); else { q.m.rotation.x += .12; q.m.rotation.y += .07; if (q.kind === 'glob') { const w = 1 + Math.sin(q.life * 20) * .14; q.m.scale.set(q.r * w, q.r / w, q.r * w); } } }
function updateEProjs(dt) {
  const P = G.player; for (let i = G.eprojs.length - 1; i >= 0; i--) {
    const q = G.eprojs[i]; q.life -= dt; q.vel.y -= q.g * dt; const step = q.vel.length() * dt; _d.copy(q.vel).normalize(); const t = PHYS.ray(G.W, q.pos, _d, step), nx = t < step ? PHYS.lastN.clone() : null, hr = Math.max(q.r, .16); q.pos.addScaledVector(q.vel, Math.min(dt, t < step ? dt * t / step : dt)); q.m.position.copy(q.pos); eAim(q); let hit = false;
    q.tr -= dt; if (q.tr <= 0) { q.tr = SET.q === 'low' ? .09 : .045; if (q.kind === 'glob') FX.fluid(q.pos, null, .15, q.col); else FX.spore(q.pos, 1, q.col, q.kind === 'sac' ? .3 : .13, .45); }
    if (P.alive) { const dx = q.pos.x - P.pos.x, dz = q.pos.z - P.pos.z, hh = P.h * .5; if (dx * dx + dz * dz < (.4 + hr) ** 2 && Math.abs(q.pos.y - P.pos.y - hh) < hh + hr) { hurtPlayer(q.dmg, q.pos); hit = true; } }
    if (hit || nx || q.life <= 0) { if (q.kind === 'glob') { FX.fluid(q.pos, nx || _u.set(0, .5, 0), 1.6, q.col); SFX.play('splat', .8, q.pos); } else { FX.burst(q.pos, q.col, 5, 3, .05, 10, .5); SFX.play(q.kind === 'sac' ? 'splat_s' : 'casing_concrete', .5, q.pos); } scene.remove(q.m); EPool.push(q.m); if (q.spore) addCloud(q.pos.x, PHYS.floorAt(G.W, q.pos.x, q.pos.z, .1, q.pos.y + .3), q.pos.z); G.eprojs.splice(i, 1); }
  }
  for (let i = G.clouds.length - 1; i >= 0; i--) { const c = G.clouds[i]; c.t -= dt; c.n -= dt; if (c.n <= 0) { c.n = SET.q === 'low' ? .22 : .13; const a = rand(0, TAU), r = Math.sqrt(Math.random()) * c.r; FX.spore(_u.set(c.x + Math.cos(a) * r, c.y + .4, c.z + Math.sin(a) * r), 1, '#a39b85', 1.2, 2); } if (P.alive && Math.hypot(P.pos.x - c.x, P.pos.z - c.z) < c.r && Math.abs(P.pos.y - c.y) < 1.6) { c.h -= dt; if (c.h <= 0) { c.h = .5; hurtPlayer(3, null); } } if (c.t <= 0) G.clouds.splice(i, 1); }
}
function addCloud(x, y, z) { G.clouds.push({ x, y, z, r: 2.4, t: 4.5, n: 0, h: .4 }); FX.spore(_u.set(x, y + .4, z), 8, '#a39b85', 1.6, 2.4); SFX.play('gas', .7, _u.set(x, y, z)); }
/* ===================== 떼의 머리: 소리·자리·때릴 차례 ===================== */
const PACK = { shots: 0, n: 0, t: 0, list: [], near: [], gate: [0, 0] };
/* 떼로 몰려도 한꺼번에 때리지 않게: 공격마다 세기만큼 뜸을 들인다(보통 난이도에서 1초에 약 10). k 0 가까이서, 1 멀리서 */
const PACE = .1;
function claim(k, dmg) { const g = PACK.gate, t = G.time; if (g[k] > t + 8) g[k] = 0; if (t < g[k]) return false; g[k] = t + dmg * PACE * (k ? 1.6 : 1); return true; }
function packThink(dt) {
  const P = G.player, L = G.monsters; if (P.shots !== PACK.shots) { const W = WEAPONS[P.cur], R = P.shots > PACK.shots ? (W.flame ? 12 : 38) * (W.sil ? .35 : 1) : 0; PACK.shots = P.shots; if (R) for (const m of L) if (!m.aware && m.c.distanceToSquared(P.pos) < R * R) m.lazy = Math.min(m.lazy, rand(.15, .7)); }
  PACK.t -= dt; if (PACK.t > 0) return; PACK.t = .22; const A = PACK.list; A.length = 0; { const S = PACK.near; S.length = 0; for (const m of L) { m.nd = m.c.distanceToSquared(P.pos); if (m.type !== 'boss') S.push(m); } S.sort((a, b) => a.nd - b.nd); S.forEach((m, i) => { m.rank = i; }); } for (const m of L) { m.slotA = null; if (!m.alive || m.def.ranged || m.type === 'boss' || !m.aware) continue; const d = Math.hypot(m.foot.x - P.pos.x, m.foot.z - P.pos.z); if (d < 9) { m.pd = d; m.pa = Math.atan2(m.foot.x - P.pos.x, m.foot.z - P.pos.z); A.push(m); } }
  // 가까운 차례로 자리를 잡고, 이미 찬 쪽이면 옆으로 벌림
  A.sort((a, b) => a.pd - b.pd); for (let i = 0; i < A.length; i++) { let a = A[i].pa, w = 0; for (let k = 0; k < 3; k++) for (let j = 0; j < i; j++) { const q = angDiff(A[j].slotA, a), need = clamp(.5 + A[i].r * .5, .6, 1); if (Math.abs(q) < need) { a += (q >= 0 ? 1 : -1) * (need - Math.abs(q)); w++; } } A[i].slotA = a; A[i].turn = i < 3; }
}
/* ===================== 움직임 ===================== */
function updateMonsters(dt) {
  const P = G.player, W = G.W; _tg.set(P.pos.x, P.pos.y + Math.min(1.1, P.h * .62), P.pos.z); let f = null, fd = false; const list = G.monsters; packThink(dt); const Q = SET.q === 'low' ? 0 : SET.q === 'mid' ? 1 : 2;
  for (const m of list) {
    if (!m.alive) continue; const d = m.def, g = m.g; m.t += dt; if (m.grow < 1) m.grow = Math.min(1, m.grow + dt / (m.type === 'boss' ? 2.4 : m.type === 'prion' || m.type === 'phage' ? 1 : 1.5)); m.pain = Math.max(0, m.pain - dt * .25); if (m.stag > 0) m.stag -= dt;
    // 불·얼음
    if (m.burn > 0) { m.burn -= dt; m.bT = (m.bT || 0) - dt; if (m.bT <= 0) { m.bT = .25; FX.flame(m.c, _u.set(0, .5, 0), 'fire', 2, .8); if (damageMonster(m, 5, false, m.c, 'burn')) continue; } } if (m.slow > 0) m.slow -= dt; else m.ice = Math.max(0, m.ice - dt * 12); if (m.frz > 0) m.frz -= dt; const cold = m.frz > 0 ? 1 : m.slow > 0 ? .5 : 0, fk = m.frz > 0 ? 0 : m.slow > 0 ? .5 : 1; if (cold !== m.cold) { m.cold = cold; g.tint(1 + cold * .2, 1 + cold * .3, 1 + cold * .4); } if (m.flash > 0) { m.flash = Math.max(0, m.flash - dt * 9); g.flash(m.flash * .18); }
    if (m.type === 'boss') { updateBoss(m, dt); continue; }
    const dx = P.pos.x - m.foot.x, dz = P.pos.z - m.foot.z, dist = Math.hypot(dx, dz) || .01, up = P.pos.y - m.foot.y; m.losT -= dt; if (m.losT <= 0) { m.losT = rand(.2, .35); _ma.copy(m.c); _ma.y = m.foot.y + g.h * .85; m.los = P.alive && PHYS.los(W, _ma, _tg); }
    if (!m.aware && m.grow >= 1) { m.lazy -= dt; const see = m.los && dist < 24 && (dx * Math.sin(m.yaw) + dz * Math.cos(m.yaw)) / dist > (dist < 6 ? -.6 : .3); if (see || m.lazy <= 0) rouse(m); }
    // 오래 못 다가오면 길을 다시 찾고, 보이지 않는 곳에서만 자리를 옮김
    m.progT = (m.progT || 2) - dt; if (m.progT <= 0) { m.progT = 2; const far = !m.los || dist > (d.ranged ? d.range * .9 : (d.reach || 1.5) + 2.2); let left = dist, way = false; if (!m.los || Math.abs(up) > .9) { const F = G.nav.field(P.pos, G.time), c = F ? G.nav.node(m.foot.x, m.foot.y, m.foot.z) : -1; if (c >= 0 && F[c] < 60000) { left = F[c]; way = true; } } if (way !== m.lastWay) { m.lastWay = way; m.lastDist = null; } if (far && m.lastDist != null && m.lastDist - left < .6 && m.frz <= 0) { m.stuck = (m.stuck || 0) + 1; m.navT = 3; } else if (!far || m.lastDist != null && m.lastDist - left > 1.5) m.stuck = 0; m.lastDist = left; if (m.stuck >= 5 && !inView(m.c, 2) || m.stuck >= 14) { const [sx, sz, sy] = pickMSpawn(); m.foot.set(sx, PHYS.floorAt(W, sx, sz, .2, (sy || 0) + .6), sz); g.root.position.copy(m.foot); m.vel.set(0, 0, 0); m.stuck = 0; m.lastDist = null; m.grow = 0; m.vault = null; } } if (m.navT > 0) m.navT -= dt;
    let wx = dx / dist, wz = dz / dist, spd = d.spd * m.pace * fk * (m.aware ? 1 : .5), spin = 0, tele = 0, face = null; const nx = wx, nz = wz;
    const nav = !m.los || m.navT > 0 || Math.abs(up) > .9 && dist < 16; m.way = false; if (nav && (dist > 1.4 || Math.abs(up) > 1.6)) { if (!fd) { fd = true; f = G.nav.field(P.pos, G.time); } if (G.nav.dir(f, m.foot, _md)) { wx = _md.x; wz = _md.z; m.way = true; } }
    if (m.halt > 0) { m.halt -= dt; spd = 0; } if (m.grow < 1) spd = 0;
    if (m.frz > 0) { m.wind = null; m.dashT = 0; spd = 0; } else if (m.stag > 0) spd *= .08; else if (!P.alive) { wx *= -.2; wz *= -.2; spd *= .3; } else if (m.grow >= 1 && m.aware) {
      m.cd -= dt * fk; const reach = (d.reach || 1.4) + P.r, yOk = Math.abs(_tg.y - m.c.y) < 1.3 + m.r;
      if (m.wind) {
        const w = m.wind; w.t -= dt * fk; face = 1; if (w.t > 0) { spd *= w.kind === 'hit' ? (d.slam ? .15 : dist > reach * .8 ? .75 : .1) : .05; if (w.kind === 'dash') tele = clamp(1 - w.t / w.d, 0, 1); }
        else { if (w.kind === 'hit') strike(m, .3); else if (w.kind === 'shot') monsterShoot(m); else if (w.kind === 'burst') spikeBurst(m); else if (w.kind === 'dash') { m.dashT = d.spin ? 1.3 : .95; m.dx = nx; m.dz = nz; m.dHit = false; voice(m, 'attack'); } else if (w.kind === 'leap') { const s = Math.min(9.5, dist * 1.25); m.vel.set(nx * s, clamp(6.6 + up, 5.5, 11), nz * s); m.leaping = 1; m.lHit = false; m.ground = m.e.ground = false; SFX.play('jump', .8, m.c); } m.wind = null; m.rec = w.kind === 'hit' ? Math.max(.1, w.end - w.d) * .8 : w.kind === 'dash' || w.kind === 'leap' ? 0 : .35; if (!spd) spd = 0; }
      } else if (m.dashT > 0) {
        m.dashT -= dt; const k = Math.min(1, dt * (d.spin ? 1.6 : .7)); m.dx = lerp(m.dx, nx, k); m.dz = lerp(m.dz, nz, k); const q = Math.hypot(m.dx, m.dz) || 1; wx = m.dx / q; wz = m.dz / q; spd = (d.charge || 8) * fk * clamp(m.dashT * 5, .3, 1); if (d.spin) spin = 17; if (!m.dHit && dist < m.r + .75 && yOk) { m.dHit = true; hurtPlayer(d.dmg * m.dmgMul, m.c); P.vel.x += wx * 6; P.vel.z += wz * 6; P.vel.y = Math.max(P.vel.y, 2.4); SFX.play('bite', 1, m.c); if (!d.spin) m.dashT = 0; }
        if (m.e.hitWall && !d.spin && m.dashT < .8) { m.dashT = 0; m.stag = .8; g.play('stagger', 1); SFX.play('land', 1, m.c); _ma.set(m.c.x + wx * .5, m.c.y, m.c.z + wz * .5); FX.smoke(_ma, '#8a8272', 5, .6, .4); } if (m.dashT <= 0) m.rec = .5; if (Math.random() < dt * 14) FX.smoke(_u.set(m.foot.x, m.foot.y + .1, m.foot.z), '#7a7466', 1, .5, .2);
      } else if (m.rec > 0) { m.rec -= dt; spd *= .12; face = 1; }
      else if (d.ranged) {
        if (m.los) { if (dist < d.range * .6) { const q = dist < d.range * .3 ? -.8 : .1, sx = -nz * m.side, sz = nx * m.side; wx = sx * .8 + nx * q; wz = sz * .8 + nz * q; spd *= .7; face = 1; if (Math.random() < dt * .4 || m.blk > .25) { m.side *= -1; m.blk = 0; } } if (m.cd <= 0 && dist < d.range && claim(1, d.dmg * (d.burst ? 2 : 1))) { m.cd = d.cd * rand(.85, 1.25); windup(m, d.burst ? 'burst' : 'throw', d.burst ? 1.5 : 1, d.burst ? 'burst' : 'shot'); } }
      } else {
        // 둘러싸기: 내 자리 쪽으로, 차례가 아니면 한 걸음 밖에서 맴돎
        if (m.slotA != null && !nav && Math.abs(up) < 1) { const R = m.turn ? reach * .72 : reach + 1.3 + (m.id % 3) * .35, ax = P.pos.x + Math.sin(m.slotA) * R - m.foot.x, az = P.pos.z + Math.cos(m.slotA) * R - m.foot.z, al = Math.hypot(ax, az); if (al > .22) { wx = ax / al; wz = az / al; spd *= clamp(al / .8, .2, 1); } else spd = 0; if (!m.turn) spd *= .75; face = dist < 5 ? 1 : null; }
        else if (m.flank && m.los && !nav && dist > 7 && dist < 24 && m.blk < .2) { const a = m.flank * m.side * clamp((dist - 6) / 8, 0, 1), s = Math.sin(a), c = Math.cos(a); wx = nx * c - nz * s; wz = nz * c + nx * s; }
        if (dist < reach && yOk && m.los) { if (dist < reach * .7) spd *= .15; face = 1; if (m.cd <= 0 && m.turn !== false && claim(0, d.dmg)) { m.cd = d.cd * rand(1, 1.25) + .35; windup(m, d.slam ? 'slam' : 'bite', d.slam ? 1.5 : m.type === 'prion' ? .62 : .85, 'hit'); } }
        else if (d.charge || d.spin) { m.dashCd -= dt; if (m.los && dist < 13 && dist > 3.4 && m.dashCd <= 0 && Math.abs(up) < 1 && m.ground && claim(0, d.dmg)) { m.dashCd = rand(3.6, 5.4); m.wind = { t: .75, d: .75, kind: 'dash' }; SFX.play('charge', .5, m.c); } }
        if (d.leap && !m.wind) { m.leapCd -= dt; if (m.los && m.ground && dist < 9 && dist > 2.8 && m.leapCd <= 0 && claim(0, d.dmg)) { m.leapCd = rand(3, 4.6); m.wind = { t: .5, d: .5, kind: 'leap' }; g.play('stab', 1.05); voice(m, 'attack'); } }
        if (m.type === 'prion' && dist > 3) { const w = Math.sin(m.t * 3.2 + m.id) * .55, a = -wz * w; wz += wx * w; wx += a; if ((m.jk = (m.jk || 1) - dt) < 0) { m.jk = rand(.7, 2.2); m.halt = rand(.05, .14); } }
      }
    }
    if (m.leaping && !m.lHit && d.leap && P.alive && dist < m.r + .75 && Math.abs(_tg.y - m.c.y) < 1.3) { m.lHit = true; hurtPlayer(d.dmg * m.dmgMul, m.c); SFX.play('bite', 1, m.c); m.vel.x *= -.25; m.vel.z *= -.25; }
    if (m.q.length) { m.q[0].t -= dt; if (m.q[0].t <= 0) { m.q.shift(); shootOne(m); } }
    // 서로 비켜 서기: 미는 힘은 부드럽게, 겹치면 자리를 직접 벌림
    const jam = m.way && m.hw && m.dashT <= 0;   // 문처럼 좁은 곳: 밀지 않고 뒤에 선 쪽이 기다림
    for (const o of list) { if (o === m || !o.alive) continue; const ex = m.foot.x - o.foot.x, ez = m.foot.z - o.foot.z, e2 = ex * ex + ez * ez, rr = (m.r + o.r) * .95 + .25; if (e2 > rr * rr || Math.abs(m.foot.y - o.foot.y) > 1.6) continue; const e = Math.sqrt(e2) || .01, q = (rr - e) / rr; if (jam && o.way) { const a = -(ex * wx + ez * wz); if (a > .05 || a > -.05 && m.id > o.id) spd *= .3; } else if (spd > .1 && m.dashT <= 0) { wx += ex / e * q * 1.3; wz += ez / e * q * 1.3; } const hard = (m.r + o.r) * .62; if (e < hard && m.ground && !m.vault) { const s = (hard - e) * Math.min(1, dt * 6) * (o.type === 'boss' ? 1 : .5); m.psx = (m.psx || 0) + (e > .02 ? ex / e : m.side) * s; m.psz = (m.psz || 0) + (e > .02 ? ez / e : 0) * s; } }
    if (m.sideT > 0) { m.sideT -= dt; const q = m.id % 2 ? 1.5 : -1.5, x = wx; wx = wx * .3 - wz * q; wz = wz * .3 + x * q; }   // 기둥은 옆으로 비켜 감
    const ml = Math.hypot(wx, wz); if (ml > 1) { wx /= ml; wz /= ml; } { const k = 1 - Math.exp(-dt * (m.dashT > 0 ? 14 : 7)); m.mvx = lerp(m.mvx, wx, k); m.mvz = lerp(m.mvz, wz, k); } // 방향이 떨리지 않게 천천히 바꿈
    // 낮은 것은 손을 짚고 넘음
    if (m.vault) {
      const q = m.vault; q.t += dt * fk; const k = clamp(q.t / q.d, 0, 1), pk = Math.max(q.a.y, q.b.y, q.top - Math.min(.42, (q.top - Math.min(q.a.y, q.b.y)) * .45)), s = smooth(clamp((k - .1) / .84, 0, 1)), y = k < .55 ? lerp(q.a.y, pk, smooth(clamp((k - .06) / .42, 0, 1))) : lerp(pk, q.b.y, smooth(clamp((k - .58) / .38, 0, 1))); m.foot.set(lerp(q.a.x, q.b.x, s), y, lerp(q.a.z, q.b.z, s)); { const L = Math.hypot(q.b.x - q.a.x, q.b.z - q.a.z), v = m.vq || (m.vq = {}); v.k = k; v.y0 = q.a.y - y; v.y1 = q.b.y - y; v.yt = q.top - y; v.z0 = -L * s; v.z1 = L * (1 - s); } m.vel.set((q.b.x - q.a.x) / q.d, 0, (q.b.z - q.a.z) / q.d); m.ground = m.e.ground = true; if (k >= 1) m.vault = null;
    } else {
      const air = !m.e.ground; if (!air || !m.leaping) { const k = 1 - Math.exp(-dt * (m.dashT > 0 ? 12 : air ? 1.5 : 7)); m.vel.x = lerp(m.vel.x, m.mvx * spd, k); m.vel.z = lerp(m.vel.z, m.mvz * spd, k); }
      const higher = P.alive && up > .7 && m.frz <= 0; if (higher && m.e.hitWall && dist < 14 && m.stuck && (!m.way || up < 2.6 && dist < 4 || m.stuck > 3) && !PHYS.blockedAbove(W, { pos: m.foot, r: m.e.r * .8 }, m.foot.y + .5, m.e.h)) m.climbT = .25;   // 계단으로 갈 수 있으면 벽을 타지 않고, 천장 밑에서는 오르지 않음
      if (m.climbT > 0) { m.climbT -= dt; m.climbing = true; m.vel.y = 2.4; m.vel.x = m.mvx * spd * .55; m.vel.z = m.mvz * spd * .55; } else { if (m.climbing && !m.e.hitWall) { m.climbing = false; m.vel.y = Math.max(m.vel.y, 2); } m.vel.y -= (m.leaping ? 16 : 22) * dt; } if (m.e.ground && !(m.climbT > 0)) { if (m.leaping) { m.leaping = 0; m.rec = .35; } m.climbing = false; }
      const A = areaFlow(m.foot, m.e.ground), px = m.foot.x, pz = m.foot.z; let vx = m.vel.x, vz = m.vel.z; if (A) { m.vel.x += A.vx * .7; m.vel.z += A.vz * .7; } if (m.psx || m.psz) { m.vel.x += clamp(m.psx / dt, -2, 2); m.vel.z += clamp(m.psz / dt, -2, 2); m.psx = m.psz = 0; } m.e.ground = m.ground; moveMon(W, m, dt, .46); m.ground = m.e.ground; const hw = m.hw = m.e.hitWall; if (A || 1) { m.vel.x = vx; m.vel.z = vz; }
      // 사람과 겹치지 않게
      { const qx = m.foot.x - P.pos.x, qz = m.foot.z - P.pos.z, n = Math.hypot(qx, qz) || .01, md = m.r * .8 + .62; if (P.alive && n < md && Math.abs(_tg.y - m.c.y) < 1 + m.r) { const k = (md - n) * Math.min(1, dt * 14) / dt / n, vy = m.vel.y; vx = m.vel.x; vz = m.vel.z; m.vel.set(qx * k, 0, qz * k); const g0 = m.e.ground; moveMon(W, m, dt, .46); m.vel.set(vx, vy, vz); m.e.ground = g0; } }
      // 벽에 막힘: 실제로 간 거리로 속도를 맞춰 제자리걸음을 없애고, 낮으면 넘고, 아니면 길찾기로
      if (hw && m.ground && spd > .4) {
        const rx = (m.foot.x - px) / dt, rz = (m.foot.z - pz) / dt, want = Math.hypot(vx, vz), got = Math.hypot(rx, rz), k = Math.min(1, dt * 10); m.vel.x = lerp(m.vel.x, rx, k); m.vel.z = lerp(m.vel.z, rz, k); m.blk = got < want * .4 ? m.blk + dt : Math.max(0, m.blk - dt);
        if (m.blk > .08 && !m.wind && m.dashT <= 0) { const L = Math.hypot(m.mvx, m.mvz) || 1, ux = m.mvx / L, uz = m.mvz / L, hx = m.foot.x + ux * (m.e.r + .35), hz = m.foot.z + uz * (m.e.r + .35), lim = VAULT[m.type] || 1.3, top = PHYS.floorAt(W, hx, hz, .12, m.foot.y + lim), hh = top - m.foot.y, side = q => PHYS.floorAt(W, hx - uz * q, hz + ux * q, .05, m.foot.y + lim) - m.foot.y > .4, post = hh > .46 && !(side(.65) || side(-.65)); if (post) m.sideT = Math.max(m.sideT || 0, .35); if (hh > .46 && hh <= lim && !post) { let bx, bz, by; for (let e = .5; e < 1.5; e += .3) { bx = m.foot.x + ux * (m.e.r * 2 + e); bz = m.foot.z + uz * (m.e.r * 2 + e); by = PHYS.floorAt(W, bx, bz, m.e.r, top + .1); if (by < top - .3 || PHYS.floorAt(W, bx, bz, .1, top + .1) > top - .1) break; }  /* 얇은 담은 넘어가서 내려섬 */ _ma.set(bx, Math.max(top, by) + .25, bz); _mb.set(0, 1, 0); if (PHYS.ray(W, _ma, _mb, 1.3) >= 1.2 && !MONS(bx, top + .3, bz) && clearPath(m.foot, bx, by, bz, top)) { m.vault = { t: 0, d: .55 + hh * .35, a: m.foot.clone(), b: new V3(bx, by, bz), top }; m.blk = 0; } } }
        if (m.blk > .45) { m.navT = 2.5; m.blk = 0; m.flank = 0; }
      } else m.blk = Math.max(0, m.blk - dt * .5);
    }
    // 몸 돌리기: 무거울수록 천천히
    const mv = Math.hypot(m.vel.x, m.vel.z), fy = m.dashT > 0 ? Math.atan2(m.dx, m.dz) : face || m.aware && mv < .3 ? Math.atan2(dx, dz) : mv > .25 ? Math.atan2(m.vel.x, m.vel.z) : m.yaw; if (m.frz <= 0 && m.grow >= 1) { const q = angDiff(m.yaw, fy), lim = (d.slam ? 2.6 : m.type === 'prion' ? 9 : 5.5) * dt; m.yaw += clamp(q * Math.min(1, dt * 8), -lim, lim); }
    const r = g.root, oy = r.position.y; r.position.set(m.foot.x, m.vault || !m.ground || Math.abs(oy - m.foot.y) > 1 ? m.foot.y : lerp(oy, m.foot.y, Math.min(1, dt * 14)), m.foot.z); r.rotation.y = m.yaw; setMonC(m);
    if (m.aware ? (m.idleT -= dt) <= 0 : (m.idleT -= dt * .6) <= 0) { m.idleT = rand(4, 10); if (dist < 30 && m.grow >= 1) voice(m, 'idle', .8); }
    animate(m, dt, dist, Q, { tele, spin, climb: m.climbing || !!m.vault, vault: m.vault ? m.vault.t / m.vault.d : undefined, vq: m.vq, busy: !!m.wind || m.dashT > 0 || m.stag > 0 }); if (m.foot.y < -10) killMonster(m);
  }
  if (list.some(m => !m.alive)) G.monsters = G.monsters.filter(m => m.alive);
}
/* 충돌 계산이 몸을 큰 상자의 먼 끝으로 밀어내면(바닥판보다 살짝 낮을 때) 제자리로 되돌림 */
function moveMon(W, m, dt, step) {
  const p = m.foot, x = p.x, z = p.z, y = p.y, v = Math.hypot(m.vel.x, m.vel.z); PHYS.move(W, m.e, dt, step);
  if (Math.hypot(p.x - x, p.z - z) > v * dt * 1.5 + .5) { p.set(x, Math.max(y, PHYS.floorAt(W, x, z, m.e.r, y + .6)), z); m.e.hitWall = true; }
}
/* 넘어가는 길에 가로막는 것(기둥·벽)이 없는지 */
function clearPath(f, x, y, z, top) { for (let k = .3; k <= 1.01; k += .1) { const px = lerp(f.x, x, k), pz = lerp(f.z, z, k); if (MONS(px, top + .9, pz) || k > .55 && (MONS(px, y + .9, pz) && y + .9 > top || MONS(px, Math.max(top, y) + .2, pz))) return false; } return true; }
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
/* 동작 계산: 멀거나 안 보이면 드물게 */
// 화질마다 [자세한 모델: 몇 마리, 몇 m 안] [중간 모델]. 나머지는 먼 거리용
const LODS = [[[0, 0], [3, 9]], [[3, 9], [8, 16]], [[6, 14], [14, 26]]];
function animate(m, dt, dist, Q, o) {
  const g = m.g; m.ad = (m.ad || 0) + dt; const vis = inView(m.c, g.h * .8); const ev = dist > 30 ? 3 : dist > (Q ? 18 : 11) ? 2 : 1; { const b = m.type === 'boss', r = m.rank == null ? 99 : m.rank, h = m.lv != null ? 1 : 0, L = LODS[Q]; let v = 2; for (let i = 1; i >= 0; i--) if (r < L[i][0] && dist < L[i][1] + (m.lv <= i ? h : 0)) v = i; if (b) v = Q ? dist < 30 ? 0 : 1 : 1; if (v !== m.lv) { m.lv = v; g.lod(v); } if (g.shadow) g.shadow(Q > 0 && (b || r < (Q === 1 ? 4 : 10) && dist < 24)); }
  if (m.frz <= 0 && (vis && (G.fr + m.id) % ev === 0 || m.ad > .14)) {
    const hy = m.foot.y + g.h * .9, dx = _tg.x - m.foot.x, dz = _tg.z - m.foot.z, near = dist < 16; o.ground = m.ground || o.climb; o.grow = m.grow; if (m.aware && m.grow >= 1) { o.look = clamp(Math.atan2(_tg.y + .5 - hy, Math.max(.6, dist)), -.7, .7); o.lookYaw = clamp(angDiff(m.yaw, Math.atan2(dx, dz)), -1.1, 1.1); } if (near) { o.floor = MONF; }
    const E = g.update(m.ad, o); m.ad = 0; if (E) for (const e of E) { if (e === 'step') { if (dist < 14) SFX.play(m.def.slam || m.type === 'boss' ? 'land' : 'step', m.type === 'boss' ? 1 : m.def.slam ? .45 : .35, m.c); if (m.type === 'boss') { G.shake = Math.max(G.shake, .22 - dist / 60); _ma.copy(m.foot); _ma.y += .1; FX.smoke(_ma, '#7a7466', 2, .7, .9); } } else if (e === 'land') { SFX.play('land', .7, m.c); _ma.copy(m.foot); _ma.y += .1; if (dist < 20) FX.smoke(_ma, '#7a7466', 2, .5, .3); } else if (e === 'cough' && dist < 22) { _ma.set(m.c.x + Math.sin(m.yaw) * .5, m.foot.y + g.h * .8, m.c.z + Math.cos(m.yaw) * .5); FX.spore(_ma, 4, SPORE[m.type] || '#8f9488', .5, 1.2); voice(m, 'idle', .8); } }
  }
  g.root.visible = vis || sun.castShadow && dist < 25;
}
function areaFlow(p, gnd) { if (!gnd || p.y > .25) return null; for (const a of G.W.areas) if (a.kind === 'flow' && Math.abs(p.x - a.x) < a.w / 2 && Math.abs(p.z - a.z) < a.d / 2) return a; return null; }
/* ===================== 보스: 땅을 딛는 거대 감염체 ===================== */
/* 보스 길: 몸(폭 1.9m, 키 3m)이 들어가는 칸을 먼저 고르고, 다른 길이 없을 때만 좁은 칸을 지남 */
const BN = { nav: null, f: null, fit: null, k: -1, t: -9, ft: -9, b: [], n: [] };
function bossFits(W, x, y, z, r, h) {
  for (const b of GRID.near(W, x - r, z - r, x + r, z + r, BN.n)) if (b.maxy > y + .8 && b.miny < y + h && b.maxx > x - r && b.minx < x + r && b.maxz > z - r && b.minz < z + r) return false;
  for (const q of W.ramps || []) { if (x + r <= q.minx || x - r >= q.maxx || z + r <= q.minz || z - r >= q.maxz) continue; const v = PHYS.rampY(q, x, z); if (v - y > .8 && y + h > (q.under ? v - .35 : q.y0)) return false; }
  return true;
}
function bossField(p, now) {
  const A = G.nav, N = A.N, lv = A.lv, c = A.node(p.x, p.y, p.z); if (c < 0) return null; if (BN.nav !== A) { BN.nav = A; BN.f = new Uint16Array(N * N * 3); BN.fit = new Uint8Array(N * N * 3); BN.k = -1; BN.ft = -9; }
  if (c === BN.k && now >= BN.t && now - BN.t < 1.2 || now >= BN.t && now - BN.t < .4 && BN.k >= 0) return BN.f; if (now - BN.ft > 5 || now < BN.ft) { BN.fit.fill(0); BN.ft = now; } BN.k = c; BN.t = now;
  const f = BN.f, fit = BN.fit, B = BN.b, K = 9; f.fill(65535); f[c] = 0; for (let i = 0; i < K; i++) (B[i] = B[i] || []).length = 0; B[0].push(c); let left = 1;
  for (let d = 0; left > 0 && d < 65000; d++) { const Q = B[d % K]; for (let e = 0; e < Q.length; e++) { const i = Q[e]; left--; if (f[i] !== d) continue; const cell = (i / 3) | 0, ix = cell % N, iz = (cell / N) | 0, y = lv[i];
    for (let s = 0; s < 4; s++) { const nx = ix + (s === 0) - (s === 1), nz = iz + (s === 2) - (s === 3); if (nx < 0 || nz < 0 || nx >= N || nz >= N) continue; const j = (nz * N + nx) * 3; for (let m = 0; m < 3; m++) { const q = j + m, u = lv[q]; if (u < -50) break; const up = y - u; if (up > .78 || up < -5 || f[q] <= d + 1 || A.shut(i, q, s)) continue; if (!fit[q]) fit[q] = bossFits(G.W, nx - A.S + .5, u, nz - A.S + .5, .93, 3) ? 1 : 2; const g = d + (fit[q] === 1 ? 1 : 8); if (g < f[q]) { f[q] = g; B[g % K].push(q); left++; } } } } Q.length = 0; }
  return f;
}
function updateBoss(m, dt) {
  const P = G.player, W = G.W, A = m.atk, hk = m.hp / m.maxHp, ph = hk > .66 ? 1 : hk > .33 ? 2 : 3, g = m.g, c = m.c, tgt = _tg, dx = P.pos.x - m.foot.x, dz = P.pos.z - m.foot.z, dist = Math.hypot(dx, dz) || .01, nx = dx / dist, nz = dz / dist;
  if (ph !== m.phase) { m.phase = ph; voice(m, 'rage'); g.play('roar', 1.9); m.halt = 1.9; m.wind = null; m.dashT = m.tele = 0; G.shake = 1; FX.spore(c, 12, '#8b8674', 2.6, 3); centerMsg('PHASE ' + ph, ph === 2 ? '페이션트 제로가 분노한다!' : '최후의 발악! 프리온 떼가 몰려온다!', 2.5); }
  const k = (ph === 3 ? 1.35 : 1) * (m.slow > 0 ? .8 : 1); for (const q in A) A[q] -= dt * k; { const q = .55 + .2 * Math.sin(m.t * (1.6 + ph)) + .2 * (ph - 1) + (m.vol > 0 || m.tele > 0 ? .8 : 0); g.glow(q, q, q); }
  let wx = nx, wz = nz, spd = m.def.spd * k * (m.grow < 1 ? 0 : 1), tele = 0; m.losT -= dt; if (m.losT <= 0) { m.losT = .3; m.los = P.alive && PHYS.los(W, c, tgt); }
  if (!m.los || m.navT > 0) { m.navT = (m.navT || 0) - dt; if (G.nav.dir(bossField(P.pos, G.time), m.foot, _md)) { wx = _md.x; wz = _md.z; } } if (m.halt > 0) { m.halt -= dt; spd = 0; } if (dist < 3.4 && (m.los || Math.abs(P.pos.y - m.foot.y) < 1.2)) spd *= .1; if (!P.alive) spd *= .2;
  const act = P.alive && m.grow >= 1 && !(m.halt > 0);
  if (m.dashT > 0) { m.dashT -= dt; wx = m.dx; wz = m.dz; spd = 11 * clamp(m.dashT * 4, .3, 1); if (P.alive && dist < 2.4 && Math.abs(P.pos.y - m.foot.y) < 3 && !m.dashHit) { m.dashHit = true; hurtPlayer(32 * m.dmgMul, c); P.vel.x += wx * 9; P.vel.z += wz * 9; P.vel.y = 5; G.shake = 1.1; } if (m.e.hitWall && m.dashT < 1) { m.dashT = 0; m.halt = 1.5; g.play('stagger', 1.5); G.shake = 1; slamFx(m, 1.8, 1.6); } }
  else if (m.tele > 0) { m.tele -= dt; spd = 0; tele = 1 - m.tele / 1.1; if (m.tele <= 0) { m.dashT = 1.3; m.dashHit = false; m.dx = nx; m.dz = nz; voice(m, 'attack'); } }
  else if (m.wind) { const w = m.wind; w.t -= dt; spd *= .05; if (w.t <= 0) { m.wind = null; m.halt = .5; if (w.kind === 'slam') { slamFx(m, 2.2, 2); const q = clamp(1 - (dist - 2.5) / 4, 0, 1); if (q > 0 && P.pos.y - m.foot.y < 1.1) { hurtPlayer(m.def.dmg * (dist < m.def.reach ? 1 : q * .6) * m.dmgMul, c); P.vel.x += nx * 5 * q; P.vel.z += nz * 5 * q; P.vel.y = Math.max(P.vel.y, 4 * q); } } else if (w.kind === 'ring') { const n = ph === 1 ? 14 : 20; for (let i = 0; i < n; i++) { const a = i / n * TAU + m.t, s = Math.sin(a), q = Math.cos(a); spawnEProj(new V3(c.x + s * 1.3, c.y, c.z + q * 1.3), new V3(s * 12, (tgt.y - c.y) / Math.max(4, dist) * 12, q * 12), 13 * m.dmgMul, '#a8705c', 0, .1, false, 'club'); } FX.spore(c, 8, '#8b8674', 2); SFX.play('spit', 1, c); } else if (w.kind === 'vol') for (let i = 0; i < 5; i++) m.q.push({ t: i ? .15 : .01 }); } }
  else if (act) {
    if (dist < 4.6 && m.los && (m.cd -= dt) <= 0) { m.cd = m.def.cd + .6; windup(m, 'slam', 1.7, 'slam'); }
    else if (A.volley <= 0 && m.los) { A.volley = ph === 1 ? 7 : 5.5; windup(m, 'burst', 1.8, 'ring'); m.vol = 1; }
    else if (A.burst <= 0 && m.los) { A.burst = ph === 3 ? 2.6 : 3.8; windup(m, 'throw', 1.2, 'vol'); }
    else if (A.summon <= 0) { A.summon = ph === 3 ? 9 : 13; if (G.monsters.length < 12) { g.play('roar', 1.5); m.halt = 1.5; voice(m, 'summon'); (ph === 3 ? ['prion', 'prion', 'prion', 'prion'] : ph === 2 ? ['virus', 'virus', 'phage'] : ['virus', 'virus', 'virus']).filter(t => BSGerm.has(t)).forEach(t => { const a = rand(0, TAU); spawnMonster(t, m.foot.x + Math.cos(a) * 3.2, m.foot.z + Math.sin(a) * 3.2, { aware: 1 }); }); radio('helix', '놈이 병원체를 뿜어낸다! 주변을 정리하게!', 3); } }
    else if (ph >= 2 && A.charge <= 0 && m.los && dist > 4) { A.charge = ph === 3 ? 7 : 10; m.tele = 1.1; voice(m, 'alert'); centerMsg('', '돌진 준비! 옆으로 피하세요', 1.2); }
  }
  if (m.vol > 0) m.vol -= dt; if (m.q.length) { m.q[0].t -= dt; if (m.q[0].t <= 0) { m.q.shift(); const f = new V3(c.x + Math.sin(m.yaw) * 1.4, m.foot.y + 3, c.z + Math.cos(m.yaw) * 1.4), v = new V3().subVectors(tgt, f).normalize(); v.x += rand(-.05, .05); v.y += rand(-.03, .03); spawnEProj(f, v.normalize().multiplyScalar(18), 10 * m.dmgMul, '#b39a52', 0, .09, false, 'bead'); SFX.play('spit', .6, f); } }
  const q = 1 - Math.exp(-dt * (m.dashT > 0 ? 7 : 3)); m.mvx = lerp(m.mvx, wx, Math.min(1, dt * 5)); m.mvz = lerp(m.mvz, wz, Math.min(1, dt * 5)); m.vel.x = lerp(m.vel.x, m.mvx * spd, q); m.vel.z = lerp(m.vel.z, m.mvz * spd, q); m.vel.y -= 22 * dt; m.e.ground = m.ground; const px = m.foot.x, pz = m.foot.z; moveMon(W, m, dt, .8); m.ground = m.e.ground; if (m.e.hitWall) { const a = Math.min(1, dt * 8); m.vel.x = lerp(m.vel.x, (m.foot.x - px) / dt, a); m.vel.z = lerp(m.vel.z, (m.foot.z - pz) / dt, a); if (spd > .5 && Math.hypot(m.foot.x - px, m.foot.z - pz) < spd * dt * .3 && (m.blk += dt) > .5) { if (m.navT > 0 || !m.los) m.thin = 1.2; m.navT = 3; m.blk = 0; } }
  /* 좁은 곳에 걸리면 몸을 움츠려 지나가고, 온몸이 들어가는 자리에 나오면 되돌림 */ if (m.thin > 0) { m.thin -= dt; m.e.r = .45; m.e.h = 2; } else if (m.e.r < .9 && bossFits(W, m.foot.x, m.foot.y, m.foot.z, .96, 3)) { m.e.r = .95; m.e.h = 3; } { if (!m.sc0) { m.sc0 = g.root.scale.x; m.sq = 1; } m.sq = lerp(m.sq, m.e.r < .9 ? .7 : 1, Math.min(1, dt * 5)); g.root.scale.setScalar(m.sc0 * m.sq); }
  { const n = Math.hypot(P.pos.x - m.foot.x, P.pos.z - m.foot.z) || .01, md = 1.75; if (P.alive && n < md && P.pos.y - m.foot.y < 3) { P.vel.x += nx * (md - n) * 30 * dt; P.vel.z += nz * (md - n) * 30 * dt; } }
  const fy = m.dashT > 0 ? Math.atan2(m.dx, m.dz) : m.los || Math.hypot(m.vel.x, m.vel.z) < .3 ? Math.atan2(dx, dz) : Math.atan2(m.vel.x, m.vel.z); if (m.grow >= 1) m.yaw += clamp(angDiff(m.yaw, fy) * Math.min(1, dt * 4), -1.9 * dt, 1.9 * dt);
  g.root.position.set(m.foot.x, lerp(g.root.position.y, m.foot.y, Math.min(1, dt * 9)), m.foot.z); g.root.rotation.y = m.yaw; setMonC(m); if ((m.idleT -= dt) <= 0) { m.idleT = rand(5, 9); voice(m, 'idle'); }
  animate(m, dt, dist, SET.q === 'low' ? 0 : 2, { tele, busy: !!m.wind || m.halt > 0 }); if (m.foot.y < -10) { m.foot.copy(W.bossPos); m.vel.set(0, 0, 0); }
}
