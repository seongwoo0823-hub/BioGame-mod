'use strict';
/* ===================== 아레나 (봇전 · 온라인) ===================== */
const BOT_NAMES = ['항원헌터', '사이토카인', '인터루킨', '보체단백', '호중구', '히스타민', '펩타이드', '리보솜', '골지', '미토콘', '소포체', '센트리올'];
const BOT_GUNS = ['rifle', 'rifle', 'smg', 'smg', 'shotgun', 'sniper', 'burner', 'cryo'];
const BOT_SKILL = [ { err: 0.085, react: 0.75, turn: 4 }, { err: 0.05, react: 0.45, turn: 6 }, { err: 0.028, react: 0.28, turn: 9 } ];
/* 대원마다 실제로 쓰는 총 수치: 내 총은 WEAPONS(개조 반영), 나머지는 그 대원의 파츠로 계산해 기억해 둠 */
const gunOf = (P, w) => !P || P.ctrl === 'local' ? WEAPONS[w] || WBASE[w] : P.guns[w] || (P.guns[w] = WBASE[w] ? SHOP.gun(w, P.kit[w]) : null);
// 봇의 파츠와 장비: 솜씨에 어울리게 몇 개만
function botKit(w) { const o = {}; for (const s of ['optic', 'muzzle', 'grip', 'mag', 'camo']) { if (Math.random() > .4) continue; const c = SHOP.mods().list.filter(m => m.slot === s && SHOP.fits(m, w)); if (c.length) o[s] = pick(c).id; } return { [w]: SHOP.cleanKits({ [w]: o }).kit[w] || {} }; }
function botGear() { const o = {}; for (const s in GSLOT_KO) { if (Math.random() > .6) continue; const c = SHOP.gears().filter(g => g.slot === s); if (c.length) o[s] = pick(c).id; } return o; }
async function startArena(cfg){
  for (const pl of cfg.players) if (pl.bot && !pl.gear) { pl.gun = pick(BOT_GUNS); pl.kit = botKit(pl.gun); pl.gear = botGear(); }
  const L = cfg.loaded || await openMap(cfg.map, cfg.seed || 7, [...new Set(cfg.players.map(p => p.ch))].slice(0, 4), { s: cfg.net === 'off' ? '봇 훈련' : '온라인 대전', t: (MAPS[cfg.map] || MAPS.seoul).name }); if (!L) return false;
  if (cfg.alive && !cfg.alive()) { LOAD.hide(L.k); return false; }
  const A = G.arena = { mode: cfg.mode, players: new Map(), me: cfg.me, timeLeft: cfg.dur, dur: cfg.dur, killLimit: cfg.killLimit, net: cfg.net, teamScore: [0, 0], seed: cfg.seed || 7,
    over: false, snapT: 0, stT: 0, botSkill: BOT_SKILL[cfg.botDiff == null ? 1 : cfg.botDiff], botDiff: cfg.botDiff == null ? 1 : cfg.botDiff, map: cfg.map, streak: 0 };
  const meCfg = cfg.players.find(p => p.id === cfg.me) || { ch: 'tcell', spectator: true }, mine = CHARS[meCfg.ch] ? meCfg.ch : 'tcell';
  G.player = makePlayer(mine, WEAPON_IDS); SHOP.equip(G.player);
  if (meCfg.spectator){ G.player.alive = false; G.player.deadT = 0; G.player.spectator = true; }   // 교실 서버 방장: 판정만 하고 직접 뛰지 않음
  buildViewmodels(mine, G.player.kits, G.player.gear);
  for (const pl of cfg.players) addArenaPlayer(pl);
  for (const [x, z, y] of G.W.pickSpots) spawnPickup(x, (y || 0) + 0.6, z, true);
  if (A.net !== 'guest') for (const P of A.players.values()) arenaRespawn(P, true);
  G.mode = 'arena';
  if (A.net !== 'off') G.netFire = (f) => netFireOut(f);
  setupHud('arena');
  beginPlay();
  const me = A.players.get(A.me), intro = () => { if (!me || G.arena !== A) return; if (A.mode === 'tdm') banner('팀전', `당신은 ${me.team ? '빨강' : '파랑'} 팀입니다`, me.team ? 'red' : '', 3); else banner('개인전', `${A.killLimit}킬을 먼저 달성하면 승리`, '', 3); };
  if (A.net === 'off') { G.frozen = true; await LOAD.hide(L.k); if (G.arena !== A) return false; G.frozen = false; if (!IS_TOUCH && G.state === 'play') lockPointer(); intro(); } else { LOAD.hide(L.k); intro(); }   // 온라인은 바로 이어서 진행
  return true;
}
function addArenaPlayer(pl){
  const A = G.arena; if (A.players.has(pl.id)) return A.players.get(pl.id);
  const ch = CHARS[pl.ch] ? pl.ch : 'tcell', kit = SHOP.cleanKits(pl.kit).kit, gear = SHOP.cleanGear(pl.gear).gear, C = SHOP.soldier(ch, gear);
  const ctrl = pl.id === A.me ? 'local' : A.net === 'guest' ? 'remote' : pl.bot ? 'bot' : 'net';
  const P = { id: pl.id, name: pl.name, ch, kit, gear, C, guns: {}, team: pl.team || 0, isBot: !!pl.bot, ctrl, hp: C.hp, maxHp: C.hp, alive: true, k: pl.k || 0, d: pl.d || 0,
    pos: new V3(), dpos: new V3(), vel: new V3(), yaw: 0, pitch: 0, w: pl.w || pl.gun || 'rifle', gun: pl.gun, mv: 0, air: false, respawnT: 0, lastHurt: -99, life: 0, model: null, tag: null };
  if (ctrl === 'net') { P.wait = true; P.waitT = G.time + 20; }   // 전장을 아직 불러오는 중: 첫 위치를 보내올 때까지 맞지 않음
  if (ctrl === 'bot'){
    P.w = P.gun || (P.gun = pick(BOT_GUNS)); P.ammo = gunOf(P, P.w).mag; P.fireCd = 0; P.reload = 0;
    P.e = { pos: P.pos, vel: P.vel, r: 0.34, h: 1.6, ground: true };
    P.bot = { think: 0, target: null, vis: false, react: 0.5, side: 1, err: new V3(), roam: null, stuck: 0 };
  }
  if (ctrl !== 'local'){
    loadModel(P.ch).then(() => { if (A.players.get(P.id) !== P || G.arena !== A || P.model) return; P.model = manModel(P.ch, P.gear); setHumanWeapon(P.model, P.w, P.kit[P.w]); P.model.root.position.copy(P.dpos); scene.add(P.model.root); }).catch(() => {});
    const t = document.createElement('div'); t.className = 'ntag'; t.innerHTML = `<span></span><i><b></b></i>`; $('#tags').appendChild(t); P.tag = t;
  }
  A.players.set(P.id, P);
  return P;
}
function removeArenaModel(P){ if (P.model){ scene.remove(P.model.root); P.model.dispose(); P.model = null; } if (P.tag){ P.tag.remove(); P.tag = null; } }
function arenaRemovePlayer(id){ const A = G.arena; if (!A) return; const P = A.players.get(id); if (!P) return; removeArenaModel(P); A.players.delete(id); }
function pickSpawn(P){
  const A = G.arena, W = G.W;
  let list = W.spawns;
  if (A.mode === 'tdm'){ const f = W.spawns.filter(s => (P.team ? s[0] > 0 : s[0] <= 0)); if (f.length) list = f; }
  let best = list[0], bs = -1;
  for (const s of list){
    let md = 99;
    for (const Q of A.players.values()){ if (Q === P || !Q.alive) continue; if (A.mode === 'tdm' && Q.team === P.team) continue; md = Math.min(md, Math.hypot(Q.pos.x - s[0], Q.pos.z - s[1])); }
    const sc = md + Math.random() * 6;
    if (sc > bs){ bs = sc; best = s; }
  }
  return best;
}
function arenaRespawn(P, first){
  const A = G.arena, sp = pickSpawn(P);
  const y = sp[2] != null ? sp[2] : PHYS.floorAt(G.W, sp[0], sp[1], 0.4, 50);
  P.pos.set(sp[0] + rand(-0.5, 0.5), y + 0.02, sp[1] + rand(-0.5, 0.5)); P.dpos.copy(P.pos); P.vel.set(0, 0, 0);
  P.yaw = P.ctrl === 'bot' ? Math.atan2(P.pos.x, P.pos.z) : openYaw(P.pos, 24, 1.5, 30) + Math.PI; P.pitch = 0; P.alive = true; P.hp = P.maxHp; P.life++; P.lastHurt = -99;
  if (P.ctrl === 'local'){ const p = G.player; p.pos.copy(P.pos); p.vel.set(0, 0, 0); p.yaw = P.yaw; p.pitch = 0; p.alive = true; p.hp = P.hp; p.deadT = 0; for (const w of WEAPON_IDS) p.ammo[w] = WEAPONS[w].mag; p.reloadT = 0; p.gCd = Math.min(p.gCd, 2); if (!first) centerMsg('', '다시 투입되었습니다', 1.2); }
  if (P.ctrl === 'net') NET.sendTo(P.id, { t: 'spawn', p: [P.pos.x, P.pos.y, P.pos.z], ry: P.yaw, life: P.life });
  if (P.ctrl === 'bot'){ P.w = P.gun; P.ammo = gunOf(P, P.w).mag; P.reload = 0; P.bot.target = null; }
  if (P.model) P.model.reset(); P.slowT = 0;
  if (P.ctrl === 'local'){ const p = G.player; p.zip = p.mantle = null; p.slideT = 0; p.camY = null; p.crouch = false; }
}
function damageArena(vid, dmg, aid, wid, head, from){
  const A = G.arena; if (!A || A.over) return false;
  const V = A.players.get(vid), K = A.players.get(aid);
  if (!V || !V.alive || V.wait) return false;
  if (A.mode === 'tdm' && K && K !== V && K.team === V.team) return false;
  // 맞은 쪽의 장비를 판정하는 쪽에서 적용 (헬멧 · 폭발 방어)
  if (head) dmg *= V.C.headRes || 1; if (wid === 'gren' || wid === 'launcher') dmg *= V.C.blast || 1; else if (wid === 'barrel') dmg *= (V.C.blast || 1) / (CHARS[V.ch].blast || 1);
  dmg = Math.max(1, Math.round(dmg));
  V.hp -= dmg; V.lastHurt = G.time;
  const fp = from || (K && K.pos), cold = wid === 'cryo' ? 1 : 0;
  if (cold){ if (V.ctrl === 'local') G.player.slowT = 0.8; else V.slowT = 0.8; }
  if (V.model && fp) hitBody(V, fp, dmg);
  if (V.ctrl === 'local'){ G.player.hp = Math.max(0, V.hp); hurtFx(fp, dmg); }
  else if (V.ctrl === 'net' && fp) NET.sendTo(V.id, { t: 'dmg', f: [fp.x, fp.z], d: dmg, s: cold });
  if (V.ctrl === 'bot' && K && K !== V && (!V.bot.target || !V.bot.vis)){ V.bot.target = K; V.bot.think = 0; }
  if (V.hp <= 0){ arenaKill(V, K, wid, head); return true; }
  return false;
}
function arenaKill(V, K, wid, head){
  const A = G.arena;
  V.alive = false; V.hp = 0; V.d++; V.respawnT = 3.5;
  if (K && K !== V){ K.k++; if (A.mode === 'tdm') A.teamScore[K.team]++; }
  const msg = { t: 'kill', k: K ? K.id : '', v: V.id, w: wid, h: head ? 1 : 0 };
  onKillMsg(msg);
  if (A.net === 'host') NET.sendAll(msg);
  const lim = A.mode === 'tdm' ? A.teamScore.some(s => s >= A.killLimit) : (K && K.k >= A.killLimit);
  if (lim) setTimeout(() => endArena(), 600);
}
function weaponName(w){ return w === 'barrel' ? '폭발 드럼통' : w === 'acid' ? '산성 웅덩이' : w === 'gren' ? GEAR.grenade.name : w === 'melee' ? GEAR.melee.name : WEAPONS[w] ? WEAPONS[w].name : ''; }
function weaponLabel(w){ return w === 'barrel' ? ic('bomb') : w === 'acid' ? ic('drop') : pic(w); }
function hitBody(P, fp, dmg){ const dx = P.dpos.x - fp.x, dz = P.dpos.z - fp.z, L = Math.hypot(dx, dz) || 1; P.model.hit(dx / L, dz / L, clamp(dmg / 40, 0.25, 1)); P.fl = 1; }
function onKillMsg(m){
  const A = G.arena; if (!A) return;
  const K = A.players.get(m.k), V = A.players.get(m.v);
  if (A.net === 'guest'){ if (V){ V.alive = false; V.hp = 0; } }
  killfeed(K ? K.name : '사고', weaponLabel(m.w), V ? V.name : '?', m.k === A.me || m.v === A.me);
  if (m.k === A.me && m.v !== A.me){
    A.streak++; G.player.kills++; SFX.play('kill');
    const st = A.streak >= 3 ? ` · ${A.streak}연속 처치` : '';
    killpop(m.h ? '머리 명중' : '처치', (V ? V.name : '') + st);
  }
  if (m.v === A.me){
    A.streak = 0; const p = G.player; p.alive = false; p.deadT = 0; p.hp = 0; p.zip = p.mantle = null;
    centerMsg('쓰러짐', K && K.id !== A.me ? `${K.name}의 ${weaponName(m.w)}` : '', 3.3);
    SFX.play('lose', 0.5);
  }
  if (V && V.model){ const a = K && K !== V ? K.dpos : V.dpos, dx = V.dpos.x - a.x, dz = V.dpos.z - a.z, L = Math.hypot(dx, dz) || 1; V.model.die(dx / L, dz / L); V.deadT = 0; FX.burst(_u.set(V.dpos.x, V.dpos.y + 1, V.dpos.z), CHARS[V.ch].col, 16, 6, 0.18, 12, 0.9); }
}
function updateArena(dt){
  const A = G.arena, p = G.player, me = A.players.get(A.me);
  if (!A.over) A.timeLeft = Math.max(0, A.timeLeft - dt);
  if (A.net !== 'guest' && A.timeLeft <= 0 && !A.over) endArena();
  if (me){ me.pos.copy(p.pos); me.dpos.copy(p.pos); me.yaw = p.yaw; me.pitch = p.pitch; me.w = p.cur; me.mv = Math.hypot(p.vel.x, p.vel.z); me.air = !p.ground; me.cr = p.crouch; me.sl = p.slideT > 0; me.sp = p.sprint; me.ad = p.adsK > 0.5; }
  if (A.net !== 'guest'){
    for (const P of A.players.values()){
      if (P.wait && G.time > P.waitT) P.wait = false;
      if (!P.alive){ P.respawnT -= dt; if (P.respawnT <= 0 && !A.over) arenaRespawn(P); continue; }
      if (G.time - P.lastHurt > 5 && P.hp < P.maxHp){ P.hp = Math.min(P.maxHp, P.hp + 14 * dt); }
      if (P.ctrl === 'bot') updateBot(P, dt);
    }
    if (me && me.alive) p.hp = me.hp;
    if (A.net === 'host'){ A.snapT -= dt; if (A.snapT <= 0){ A.snapT = 0.04; NET.sendAll(makeSnap(), null, true); } }
  } else {
    A.stT -= dt;
    if (A.stT <= 0){ A.stT = 0.033; NET.toHost({ t: 'st', ts: Math.round(performance.now()), p: [r2(p.pos.x), r2(p.pos.y), r2(p.pos.z)], ry: r2(p.yaw), rx: r2(p.pitch), w: p.cur, mv: r2(me.mv), a: me.air ? 1 : 0, c: poseBits(me), life: me.life }, true); }
  }
  // 다른 요원 그리기
  for (const P of A.players.values()){
    if (P.ctrl === 'local' || !P.model) continue;
    const H = P.model;
    let ryaw = P.yaw, rpitch = P.pitch;
    if (P.ctrl === 'bot' || !sampleNetState(P)){ P.dpos.lerp(P.pos, Math.min(1, dt * (P.ctrl === 'bot' ? 30 : 14))); }
    else { ryaw = P.dyaw; rpitch = P.dpitch; }
    if (P.slowT > 0) P.slowT -= dt;
    H.root.position.copy(P.dpos);
    H.root.rotation.y = lerpAng(H.root.rotation.y, ryaw + Math.PI, Math.min(1, dt * 20));
    if (P.alive) setHumanWeapon(H, P.w, P.kit[P.w]); else P.deadT = (P.deadT || 0) + dt;
    if (P.fl > 0){ P.fl = Math.max(0, P.fl - dt * 6); H.flash(P.fl * 0.5); }
    P.adt = (P.adt || 0) + dt;   // 화면 밖이거나 아주 멀면 가끔만 관절 계산
    const near = cam.position.distanceTo(P.dpos), vis = inView(_u.set(P.dpos.x, P.dpos.y + 1, P.dpos.z), 1.6);
    if (P.deadT < 3 || P.alive){ if (P.alive) P.deadT = 0; if ((vis && (near < 30 || G.fr & 1)) || P.adt > 0.12){ H.update(P.adt, { pitch: rpitch, ground: !P.air, crouch: !!P.cr, slide: !!P.sl, sprint: !!P.sp, ads: !!P.ad }); P.adt = 0; } }
    H.root.visible = P.alive || P.deadT < 3;
    // 이름표
    const tg = P.tag; const hp = _w.set(P.dpos.x, P.dpos.y + HMAN[P.ch] + (P.cr ? 0 : 0.35), P.dpos.z);
    const ally = A.mode === 'tdm' && !!me && P.team === me.team;
    const s = P.alive && toScreen(hp);
    const dist = cam.position.distanceTo(hp);
    let show = !!s && (ally || dist < 40);
    if (show && !ally){ P.tagLos = (P.tagLosT = (P.tagLosT || 0) - dt) > 0 ? P.tagLos : (P.tagLosT = 0.2, PHYS.los(G.W, cam.position, hp)); show = P.tagLos; }
    tg.style.display = show ? '' : 'none';
    if (show){
      tg.style.transform = `translate(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px) translate(-50%,-100%)`; tg.style.left = tg.style.top = '0';
      if (tg.firstChild.textContent !== P.name) tg.firstChild.textContent = P.name; tg.style.color = A.mode === 'tdm' ? (P.team ? '#d5867b' : '#8fb6d2') : '#fff';
      tg.querySelector('b').style.width = clamp(P.hp / P.maxHp * 100, 0, 100) + '%';
      tg.style.opacity = clamp(1.4 - dist / 40, 0.4, 1);
    }
  }
}
function lerpAng(a, b, t){ return a + angDiff(a, b) * t; }
// 원격 요원 보간: 보낸 쪽 시각(ts)을 내 시계로 맞춰 쌓아 두고, 약간 과거(INTERP)를 부드럽게 재생한다.
// 패킷이 몰려 오거나 늦게 와도 움직임이 튀지 않는다.
const INTERP = 100;
function netTime(holder, ts){
  const now = performance.now();
  if (typeof ts !== 'number') return now;
  const off = now - ts;
  if (holder.off == null || off < holder.off) holder.off = off; else holder.off += (off - holder.off) * 0.01;
  return ts + holder.off;
}
function pushNetState(P, t, x, y, z, yaw, pitch){
  const b = P.buf || (P.buf = []);
  const last = b[b.length - 1];
  if (last && Math.hypot(x - last.x, z - last.z) > 7) b.length = 0;   // 순간이동(재배치)
  if (last && t <= last.t){ if (t < b[0].t) return; let i = b.length - 1; while (i > 0 && b[i - 1].t > t) i--; b.splice(i, 0, { t, x, y, z, yaw, pitch }); }
  else b.push({ t, x, y, z, yaw, pitch });
  if (b.length > 40) b.shift();
}
function sampleNetState(P){
  const b = P.buf; if (!b || !b.length) return false;
  const rt = performance.now() - INTERP;
  while (b.length > 2 && b[1].t <= rt) b.shift();
  const a = b[0], c = b[1];
  let k = 0;
  if (c && c.t > a.t) k = clamp((rt - a.t) / (c.t - a.t), 0, 1.25);   // 다음 패킷이 늦으면 살짝 예측
  const e = c || a;
  P.dpos.set(lerp(a.x, e.x, k), lerp(a.y, e.y, k), lerp(a.z, e.z, k));
  P.dyaw = a.yaw + angDiff(a.yaw, e.yaw) * Math.min(k, 1); P.dpitch = lerp(a.pitch, e.pitch, Math.min(k, 1));
  return true;
}
function r2(v){ return Math.round(v * 100) / 100; }
function poseBits(P){ return (P.cr ? 1 : 0) | (P.sl ? 2 : 0) | (P.sp ? 4 : 0) | (P.ad ? 8 : 0); }
function setPose(P, b){ b |= 0; P.cr = !!(b & 1); P.sl = !!(b & 2); P.sp = !!(b & 4); P.ad = !!(b & 8); }
function updateBot(P, dt){
  const A = G.arena, B = P.bot, S = A.botSkill, W = G.W;
  const eye = new V3(P.pos.x, P.pos.y + 1.45, P.pos.z);
  B.think -= dt;
  if (B.think <= 0){
    B.think = rand(0.18, 0.32);
    let best = null, bs = 1e9, bv = false;
    for (const Q of A.players.values()){
      if (Q === P || !Q.alive || Q.wait || (A.mode === 'tdm' && Q.team === P.team)) continue;
      const d = P.pos.distanceTo(Q.pos); const v = d < 70 && PHYS.los(W, eye, new V3(Q.pos.x, Q.pos.y + (Q.cr ? 0.8 : 1.15), Q.pos.z));
      const sc = d - (v ? 30 : 0) + (Q === B.target ? -5 : 0);
      if (sc < bs){ bs = sc; best = Q; bv = v; }
    }
    if (bv && (!B.vis || B.target !== best)) B.react = S.react * rand(0.7, 1.3);
    B.target = best; B.vis = bv;
    if (Math.random() < 0.25) B.side *= -1;
    B.err.set(rand(-1, 1), rand(-1, 1), 0).multiplyScalar(S.err);
    if (!best && (!B.roam || Math.random() < 0.05)){ const s = pick(W.spawns); B.roam = new V3(s[0], 0, s[1]); }
  }
  const T = B.target;
  let mx = 0, mz = 0;
  const goal = T ? T.pos : B.roam;
  if (goal){
    const dx = goal.x - P.pos.x, dz = goal.z - P.pos.z, dist = Math.hypot(dx, dz) || 0.01;
    if (T && B.vis){
      const pref = { shotgun: 5, smg: 9, rifle: 15, sniper: 26, launcher: 14, burner: 5, cryo: 6 }[P.w] || 14;
      const f = dist > pref + 3 ? 1 : dist < pref - 3 ? -0.7 : 0;
      mx = dx / dist * f + (-dz / dist) * B.side * 0.85; mz = dz / dist * f + (dx / dist) * B.side * 0.85;
    } else {
      const fl = G.nav.field(goal, G.time);
      if (G.nav.dir(fl, P.pos, _md)){ mx = _md.x; mz = _md.z; } else { mx = dx / dist; mz = dz / dist; }
    }
  }
  const L = Math.hypot(mx, mz); if (L > 1){ mx /= L; mz /= L; }
  const ar = areaFx(P.e, dt, false); if (ar.burn){ damageArena(P.id, ar.burn, P.id, 'acid', false, P.pos); if (!P.alive) return; }
  const spd = 6.6 * P.C.spd * (gunOf(P, P.w).move || 1) * ar.sl * (P.slowT > 0 ? 0.55 : 1);
  B.crT = (B.crT || 0) - dt; if (B.crT < -4 && T && B.vis && P.w !== 'shotgun' && Math.random() < dt * 0.5) B.crT = rand(0.8, 1.6); P.cr = B.crT > 0 && P.e.ground; P.sp = !(T && B.vis); P.ad = !!(T && B.vis);
  const k = P.e.ground ? Math.min(1, dt * 10) : Math.min(1, dt * 2);
  const bs = P.cr ? spd * 0.5 : spd; P.vel.x = lerp(P.vel.x, mx * bs, k); P.vel.z = lerp(P.vel.z, mz * bs, k); P.vel.y -= 24 * dt;
  if (P.e.ground && (P.e.hitWall || Math.random() < dt * 0.15)){ P.vel.y = 8.4; }
  P.vel.x += ar.fx; P.vel.z += ar.fz; PHYS.move(W, P.e, dt, 0.45); P.vel.x -= ar.fx; P.vel.z -= ar.fz;
  P.air = !P.e.ground; P.mv = Math.hypot(P.vel.x, P.vel.z);
  if (P.pos.y < -20) arenaRespawn(P, true);
  // 조준 · 사격
  P.fireCd -= dt; if (P.reload > 0){ P.reload -= dt; if (P.reload <= 0) P.ammo = gunOf(P, P.w).mag; }
  if (T && B.vis && T.alive){
    const tp = new V3(T.pos.x, T.pos.y + (Math.random() < 0.2 ? 1.35 : 0.8) * (T.cr ? 0.7 : 1), T.pos.z);
    const dx = tp.x - eye.x, dy = tp.y - eye.y, dz = tp.z - eye.z, hd = Math.hypot(dx, dz);
    const ty = Math.atan2(-dx, -dz) + B.err.x, tpch = Math.atan2(dy, hd) + B.err.y;
    P.yaw += clamp(angDiff(P.yaw, ty), -S.turn * dt, S.turn * dt); P.pitch = lerp(P.pitch, tpch, Math.min(1, dt * S.turn));
    B.react -= dt;
    if (B.react <= 0 && Math.abs(angDiff(P.yaw, ty)) < 0.12 && P.fireCd <= 0 && P.reload <= 0 && P.ammo > 0 && (!gunOf(P, P.w).flame || eye.distanceTo(tp) < gunOf(P, P.w).range)) botFire(P);
  } else {
    if (P.mv > 1) P.yaw = lerpAng(P.yaw, Math.atan2(-P.vel.x, -P.vel.z), Math.min(1, dt * 6));
    P.pitch = lerp(P.pitch, 0, dt * 3);
    if (P.ammo < gunOf(P, P.w).mag && P.reload <= 0){ P.reload = gunOf(P, P.w).reload; if (P.model) P.model.play('reload', P.reload); }
  }
}
function botFire(P){
  const W = gunOf(P, P.w);
  P.fireCd = W.rate * (W.auto ? rand(1, 1.25) : rand(1.1, 1.6)); P.ammo--;
  if (P.ammo <= 0){ P.reload = W.reload; if (P.model) P.model.play('reload', W.reload); }
  if (W.auto && Math.random() < 0.08) P.fireCd += rand(0.3, 0.7);
  const o = new V3(P.pos.x, P.pos.y + (P.cr ? 1 : 1.45), P.pos.z), base = fwdVec(P.yaw, P.pitch);
  const muz = muzzleOf(P);
  if (W.flame){
    const end = [o.clone().addScaledVector(base, W.range)]; showRemoteShot(P, P.w, muz, end);
    for (const h of coneHit(o, base, W, P.id).hits) if (h.tg.kind === 'pl') damageArena(h.tg.id, W.dmg * h.k * 0.6, P.id, P.w, false, P.pos); else if (h.tg.kind === 'prop') damageProp(h.tg.ref, W.dmg * 0.5, P.id);
    if (G.arena.net === 'host' && P.ammo % 2) NET.sendAll({ t: 'fx', id: P.id, w: P.w, o: v2a(muz), e: end.map(v2a) }, null, true);
    return;
  }
  const ends = [], agg = new Map();
  for (let i = 0; i < W.pellets; i++){
    const d = base.clone(); const sp = W.spread * 0.7 + (P.mv > 2 ? 0.01 : 0);
    const a = rand(0, TAU), m = Math.sqrt(Math.random()) * sp; d.x += Math.cos(a) * m; d.y += Math.sin(a) * m; d.normalize();
    const h = hitscan(o, d, W.range, P.id);
    if (h.target && h.target.kind === 'pl'){ let dmg = W.dmg; if (W.falloff && h.t > W.falloff) dmg *= Math.max(0.4, 1 - (h.t - W.falloff) / (W.falloff * 1.5)); const g = agg.get(h.target.id) || { dmg: 0, head: false }; g.dmg += dmg * (h.head ? W.head : 1); g.head = g.head || h.head; agg.set(h.target.id, g); FX.burst(h.point, h.target.col, 3, 3, 0.1, 10, 0.3); }
    else if (h.target && h.target.kind === 'prop') damageProp(h.target.ref, W.dmg, P.id);
    else if (h.t < W.range) FX.decal(h.point, h.axis, d, W.tracer);
    ends.push(h.point);
  }
  showRemoteShot(P, P.w, muz, ends);
  for (const [id, g] of agg) damageArena(id, g.dmg, P.id, P.w, g.head, P.pos);
  if (G.arena.net === 'host') NET.sendAll({ t: 'fx', id: P.id, w: P.w, o: v2a(muz), e: ends.map(v2a) }, null, true);
}
function muzzleOf(P){
  const f = fwdVec(P.yaw, P.pitch), rgt = new V3(Math.cos(P.yaw), 0, -Math.sin(P.yaw));
  return new V3(P.dpos.x, P.dpos.y + (P.cr ? 0.72 : 1.02), P.dpos.z).addScaledVector(f, 0.8).addScaledVector(rgt, 0.12);
}
function v2a(v){ return [r2(v.x), r2(v.y), r2(v.z)]; }
function a2v(a){ return new V3(a[0], a[1], a[2]); }
function showRemoteShot(P, w, muz, ends){
  const W = gunOf(P, w), H = P.model;
  if (w === 'melee'){ SFX.play('melee', 0.8, P.pos); if (H) H.play('melee', 0.45); return; }
  if (!W) return;
  if (H) H.fire(W.flame ? 0.15 : W.pellets > 1 || W.scope ? 1 : 0.5);
  if (W.flame){ if ((P.fsn = (P.fsn || 0) + 1) % 2) SFX.play(W.snd, 0.7, muz); if (ends[0]) FX.flame(muz, _t.subVectors(ends[0], muz).normalize(), W.flame, 3, W.range); return; }
  SFX.play(W.snd, W.sil ? 0.4 : 0.85, muz);
  for (let i = 0; i < Math.min(4, ends.length); i++) FX.tracer(muz, ends[i], W.tracer, W.pellets > 1 ? 0.03 : 0.045);
  FX.burst(muz, W.tracer, 2, 2, 0.12, 4, 0.2); flashLight.position.copy(muz); flashLight.color.set(W.tracer); flashLight.intensity = 1.2 * (W.flash == null ? 1 : W.flash); flashLight.distance = 6;
}
// 내 사격을 네트워크로 알리기 (+ 게스트는 맞힌 결과도 방장에게)
function netFireOut(f){
  const A = G.arena; if (!A) return;
  const msg = { t: 'fx', id: A.me, w: f.w, o: v2a(f.o), e: f.ends.map(v2a) };
  if (f.proj) msg.pj = v2a(f.proj);
  if (f.gv) msg.gv = v2a(f.gv);
  const fast = !msg.gv && !msg.pj;
  if (A.net === 'host') NET.sendAll(msg, null, fast); else NET.toHost(msg, fast);
}
function onFxMsg(m){
  const A = G.arena; if (!A || m.id === A.me) return;
  const P = A.players.get(m.id); if (!P) return;
  const o = a2v(m.o);
  if (m.w === 'gren' && m.gv){ spawnGrenade(m.id, o, a2v(m.gv), false); SFX.play('throw', 0.8, o); if (P.model) P.model.play('throw', 0.5); return; }
  if (m.pj){ spawnShell(m.id, o, a2v(m.pj).normalize(), false); SFX.play('launcher', 0.85, o); if (P.model) P.model.fire(1); return; }
  const muz = P.model ? muzzleOf(P) : o;
  showRemoteShot(P, m.w, muz, (m.e || []).map(a2v));
}
G.arenaHit = (vid, dmg, head, wid) => {
  const A = G.arena; if (!A) return false;
  if (A.net === 'guest'){ NET.toHost({ t: 'hit', v: vid, d: Math.round(dmg), h: head ? 1 : 0, w: wid, life: A.players.get(A.me).life }); const V = A.players.get(vid); return V ? V.hp - dmg <= 0 : false; }
  return damageArena(vid, dmg, A.me, wid, head, G.player.pos);
};
G.arenaHeal = (amt) => {
  const A = G.arena, me = A.players.get(A.me);
  if (A.net === 'guest'){ NET.toHost({ t: 'heal', a: amt }); G.player.hp = Math.min(G.player.maxHp, G.player.hp + amt); }
  else { me.hp = Math.min(me.maxHp, me.hp + amt); G.player.hp = me.hp; }
};
const WIDX = WEAPON_IDS;
function makeSnap(){
  const A = G.arena, ps = [];
  for (const P of A.players.values()) ps.push([P.id, r2(P.pos.x), r2(P.pos.y), r2(P.pos.z), r2(P.yaw), r2(P.pitch), Math.max(0, WIDX.indexOf(P.w)), Math.max(0, Math.round(P.hp)), P.alive ? 1 : 0, P.k, P.d, r2(P.mv), P.air ? 1 : 0, P.team, poseBits(P)]);
  A.snapN = (A.snapN || 0) + 1;
  const m = { t: 'snap', tl: r2(A.timeLeft), ts: A.teamScore, ps, now: Math.round(performance.now()) };
  if (A.snapN % 25 === 0) m.pg = NET.pings();
  return m;
}
function onSnap(m){
  const A = G.arena; if (!A) return;
  if (typeof m.now === 'number'){ if (A.lastSnap && m.now <= A.lastSnap) return; A.lastSnap = m.now; }   // 늦게 도착한 옛 스냅샷 무시
  const tt = netTime(A, m.now);
  if (m.pg) A.pings = m.pg;
  A.timeLeft = m.tl; A.teamScore = m.ts || A.teamScore;
  for (const s of m.ps){
    const P = A.players.get(s[0]); if (!P) continue;
    P.k = s[9]; P.d = s[10]; P.team = s[13] || 0;
    if (P.ctrl === 'local'){
      const p = G.player;
      if (s[7] < p.hp - 0.5 && p.alive && s[8]){ /* 피해 표시는 dmg 메시지가 담당 */ }
      P.hp = s[7];
      if (s[8]) p.hp = s[7];
      continue;
    }
    P.pos.set(s[1], s[2], s[3]); P.yaw = s[4]; P.pitch = s[5]; P.w = WIDX[s[6]] || 'rifle'; P.hp = s[7];
    const wasAlive = P.alive; P.alive = !!s[8]; P.mv = s[11]; P.air = !!s[12]; setPose(P, s[14]);
    if (P.model && P.alive && s[7] < (P.phe == null ? s[7] : P.phe) - 1) hitBody(P, cam.position, P.phe - s[7]); P.phe = s[7];
    if (!wasAlive && P.alive){ P.dpos.copy(P.pos); P.buf = []; if (P.model) P.model.reset(); }
    pushNetState(P, tt, P.pos.x, P.pos.y, P.pos.z, P.yaw, P.pitch);
  }
}
// 판이 끝나거나 그만둘 때 받는 코인
function arenaCoins(win) { const A = G.arena, me = A && A.players.get(A.me); if (!me || A.paid) return null; A.paid = true; const on = A.net !== 'off', k = on ? 1 : (DIFFS[A.botDiff] || DIFFS[1]).coin; return SHOP.earn([['처치', me.k * (on ? SHOP.pay.netKill : SHOP.pay.kill * k)], ['승리', win ? (on ? SHOP.pay.netWin : SHOP.pay.win * k) : 0]]); }
function endArena(fromNet){
  const A = G.arena; if (!A || A.over) return;
  A.over = true;
  if (A.net === 'host') NET.sendAll({ t: 'end', ts: A.teamScore, ps: [...A.players.values()].map(P => [P.id, P.k, P.d]) });
  if (fromNet && fromNet.ps) for (const [id, k, d] of fromNet.ps){ const P = A.players.get(id); if (P){ P.k = k; P.d = d; } }
  if (fromNet && fromNet.ts) A.teamScore = fromNet.ts;
  const list = ranking(A), me = A.players.get(A.me), T = A.teamScore, tdm = A.mode === 'tdm';
  if (!me){ G.state = 'result'; G.frozen = true; setTimeout(() => { if (G.arena === A){ toMenu('online'); NET.afterMatch(); } }, 4000); return; }   // 교실 서버 방장: 결과 화면 없이 잠시 뒤 대기실로
  const win = tdm ? T[me.team] > T[1 - me.team] : list[0] === me;
  if (A.net !== 'off'){ const M = SET.v3.mp; M.k += me.k; M.d += me.d; M.games++; if (win) M.wins++; store.save();
    if (window.BioGoal) BioGoal.result('bio-strike', me.k, {rankOnly: true, title: '온라인 대전 기록', text: `${me.k}킬 · ${me.d}데스`, rank: {v: BioGoal.key([[me.k, 1e5, 1], [me.d, 1e4, -1]]), cat: '온라인 · 새 전장', f: {kills: me.k, deaths: me.d}}}); }
  SFX.play(win ? 'win' : 'lose'); const lobby = () => { toMenu('online'); NET.afterMatch(); };
  showResult({ sub: `${tdm ? '팀전' : '개인전'} · ${(MAPS[A.map] || MAPS.seoul).name}`, title: tdm ? (T[0] === T[1] ? '무승부' : win ? '승리' : '패배') : win ? '1위' : `${list.indexOf(me) + 1}위`, head: tdm ? `파랑 ${T[0]} : ${T[1]} 빨강` : '',
    html: '<table><tr><th></th><th>대원</th><th>킬</th><th>데스</th></tr>' + list.map((P, i) => `<tr class="${P === me ? 'me' : ''}"><td>${i + 1}</td><td class="${tdm ? 't' + P.team : ''}">${pic(P.ch)}${esc(P.name)}${P.isBot ? '<small>봇</small>' : ''}</td><td>${P.k}</td><td>${P.d}</td></tr>`).join('') + '</table>',
    coins: arenaCoins(win), btns: A.net === 'off' ? [['다시 하기', () => startBots(G.lastBotCfg), 1], ['보급소', () => { toMenu('title'); openShop('title'); }], ['처음으로', () => toMenu('title')]] : [['대기실로', lobby, 1]] });
  if (A.net !== 'off') setTimeout(() => { if (G.state === 'result' && G.arena === A) lobby(); }, 15000);
}
