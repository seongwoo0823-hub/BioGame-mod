/* 바이오 월드 · 온라인 규칙
 * 블록: world.set → 모아서 0.08초마다 전송. 생물·떨어진 물건: 만든 사람이 움직이고(주인) 나머지는 따라 그림.
 * 상자·배양기: 한 번에 한 명만 열기(잠금), 바뀔 때마다 통째로 전송. 회로·새싹·둥지: 그 자리에 가까운 한 명만 계산(mine). */
import * as THREE from 'three';
import {N, MAXP} from './net.js';
import {makeAvatar, textSprite, trimOf} from './avatar.js';
import {BLOCKS} from './blocks.js';
export const SAY = ['여기로 와 줘!', '도와줘!', '좋아!', '잠깐만', '같이 캐자', '밤이야, 자자!', '이거 가져가', '고마워!'];
const FAM = {36: 25, 44: 43, 46: 45, 51: 50, 38: 37, 40: 39, 42: 41, 49: 48}; const fam = id => FAM[id] || id;
const r2 = v => Math.round(v * 100) / 100;

export function makeOnline(G) {
  const {P, scene, mobs, drops} = G, others = new Map(), locks = new Map(), blk = new Map(); let bT = 0, pT = 0, mT = 0, tT = 0, hudT = 0, iT = 0, sayN = 0, uid = 1, sleepers = new Set(), swung = false, initBuf = null;
  const on = () => !!N.role, isHost = () => N.role === 'host', isGuest = () => N.role === 'guest';
  const nameOf = id => (N.players.find(p => p.id === id) || {}).name || '친구', idxOf = id => Math.max(0, N.players.findIndex(p => p.id === id));
  const here = () => [...others.values()].filter(o => o.d === G.dim && o.ready);
  const V = a => new THREE.Vector3(a[0], a[1], a[2]);

  /* ── 누가 계산할지 ── */
  function mine(x, z) { // 48칸 안에 있는 사람 중 방 순서가 가장 앞선 사람. 아무도 없으면 가장 가까운 사람
    if (!on() || !others.size) return true; let best = N.me, bi = 1e9, bd = 1e9;
    const look = (id, p) => { const d = Math.hypot(p.x - x, p.z - z), i = idxOf(id), q = d < 48 ? i : 1000 + d; if (q < bi) { bi = q; best = id; bd = d; } }; look(N.me, P.pos); for (const o of here()) look(o.id, o.to); return best === N.me;
  }
  // 생물이 노리는 사람: 가장 가까운 살아 있는 사람. 남이면 피해를 그 사람에게 보냄
  const ctxOf = o => o.ctx || (o.ctx = Object.create(G.MC, {P: {value: o.pp}, holding: {get: () => o.h}, hurtPlayer: {value: (n, cause, from, mob) => N.to(o.id, {t: 'ph', n: r2(n), c: cause, f: from ? [r2(from.x), r2(from.y), r2(from.z)] : 0, m: mob ? mob.def.name : 0})}, blind: {value: s => N.to(o.id, {t: 'bl', s})}, xp: {value: n => N.to(o.id, {t: 'xp', n})}}));
  function targetFor(pos) { if (!on() || !others.size) return G.MC; let b = G.MC, bd = P.dead ? 1e9 : P.pos.distanceTo(pos); for (const o of here()) { if (o.pp.dead) continue; const d = o.pp.pos.distanceTo(pos); if (d < bd) { bd = d; b = ctxOf(o); } } return b; }
  const everyone = () => on() ? [G.MC, ...here().map(ctxOf)] : [G.MC];
  const nearest = pos => { let d = Math.hypot(P.pos.x - pos.x, P.pos.z - pos.z); for (const o of here()) d = Math.min(d, Math.hypot(o.to.x - pos.x, o.to.z - pos.z)); return d; };
  const anyNear = (b, r) => (!P.dead && Math.hypot(b.x - P.pos.x, b.y - P.pos.y, b.z - P.pos.z) < r) || here().some(o => !o.pp.dead && o.to.distanceTo(b) < r);

  /* ── 블록·상자 ── */
  function onSet(d, x, y, z, id) { if (on()) blk.set(d + ',' + x + ',' + y + ',' + z, id); }
  function flush() { if (!blk.size) return; const by = {}; for (const [k, id] of blk) { const [d, x, y, z] = k.split(',').map(Number), f = G.worlds[d].facing[x + ',' + y + ',' + z]; (by[d] || (by[d] = [])).push(x, y, z, id, f === undefined ? -1 : f); } blk.clear(); for (const d in by) for (let i = 0; i < by[d].length; i += 2500) N.all({t: 'b', d: +d, l: by[d].slice(i, i + 2500)}); }
  N.on('b', m => { const w = G.worlds && G.worlds[m.d]; if (!w) return; const T = G.tilesBy[m.d]; let fx = 0;
    for (let i = 0; i < m.l.length; i += 5) { const [x, y, z, id, f] = m.l.slice(i, i + 5), k = x + ',' + y + ',' + z, old = m.d === G.dim ? w.get(x, y, z) : 0; if (f >= 0) w.facing[k] = f; else delete w.facing[k];
      w.setRemote(x, y, z, id); if (T[k] && (m.d !== G.dim || fam(old) !== fam(id)) && !(T[k].type === 'box' && id === 26) && !(T[k].type === 'inc' && fam(id) === 25)) { G.tileGone(T[k]); delete T[k]; }
      if (m.d === G.dim && fx < 3 && old !== id && Math.hypot(x - P.pos.x, y - P.pos.y, z - P.pos.z) < 20) { fx++; if (!id && old) { G.burst(x, y, z, old); G.AU.brk(old); } else if (id && !old && BLOCKS[id].kind !== 'liquid') G.AU.place(); } }
    G.markSave(); });
  const lastTile = new Map();
  function sendTile(k, tile, d = G.dim) { if (!on() || !tile) return; flush(); const s = JSON.stringify(tile); if (lastTile.get(d + k) === s) return; lastTile.set(d + k, s); N.all({t: 'tl', d, k, v: s}); }
  N.on('tl', m => { const T = G.tilesBy[m.d], v = JSON.parse(m.v), cur = T[m.k]; if (cur && cur.type === v.type) { for (const q in cur) delete cur[q]; Object.assign(cur, v); G.tileChanged(cur); } else T[m.k] = v; lastTile.set(m.d + m.k, m.v); G.markSave(); });
  function lockedBy(k) { const id = locks.get(G.dim + k); return id && others.has(id) ? nameOf(id) : null; }
  let myLock = null;
  function lock(k) { if (!on()) return; myLock = G.dim + k; N.all({t: 'lk', k: myLock, on: 1}); }
  function unlock() { if (!myLock) return; if (on()) N.all({t: 'lk', k: myLock, on: 0}); myLock = null; }
  N.on('lk', m => { if (m.on) { locks.set(m.k, m.from); const d = +m.k[0], k = m.k.slice(1), t = G.tilesBy[d][k]; if (t && t.type === 'inc' && d === G.dim && ticks(k, true)) { lastTile.delete(m.k); sendTile(k, t); } } else if (locks.get(m.k) === m.from) locks.delete(m.k); });
  // 배양기 시간: 연 사람 > 가까운 사람
  function ticks(k, ignoreLock) { if (!on()) return true; if (myLock === G.dim + k) return true; if (!ignoreLock && locks.has(G.dim + k) && others.has(locks.get(G.dim + k))) return false; const c = k.split(','); return mine(+c[0], +c[2]); }

  /* ── 떨어진 물건 ── */
  function dropNew(d) { d.id = N.me + uid++; d.own = N.me; if (on()) N.all({t: 'd', d: G.dim, id: d.id, st: d.st, p: [r2(d.pos.x), r2(d.pos.y), r2(d.pos.z)], v: [r2(d.v.x), r2(d.v.y), r2(d.v.z)], k: d.pick}); }
  N.on('d', m => { if (m.d !== G.dim || !G.world) return; const d = G.spawnDrop(m.st, m.p[0], m.p[1], m.p[2], false, V(m.v), true); if (d) { d.id = m.id; d.own = m.from; d.pick = m.k; } });
  const dropOf = id => drops.findIndex(d => d.id === id);
  function dropWant(d) { const t = performance.now(); if (d.ask && t - d.ask < 900) return; d.ask = t; N.to(others.has(d.own) ? d.own : N.players[0].id, {t: 'dq', id: d.id}); }
  function dropGone(d) { if (on() && d.own === N.me) N.all({t: 'dx', id: d.id}); }
  N.on('dq', m => { const i = dropOf(m.id); if (i < 0 || drops[i].own !== N.me) return; const st = drops[i].st; dropGone(drops[i]); G.killDrop(i); N.to(m.from, {t: 'dg', st}); });
  N.on('dg', m => { const left = G.addItem(m.st); if (left < m.st.n) G.AU.pop(); G.uiRefresh(); if (left) G.spawnDrop({...m.st, n: left}, P.pos.x, P.pos.y + 1, P.pos.z, false, null); });
  N.on('dx', m => { const i = dropOf(m.id); if (i >= 0) G.killDrop(i); });

  /* ── 생물 ── */
  const gid = m => m.gid || (m.gid = N.me + '.' + m.id), ANIM = ['atk', 'wind', 'stun', 'charge', 'lunge', 'throwT', 'bare', 'eat', 'greet', 'fuse', 'st', 'shield', 'landed', 'engagedT', 'label', 'village', 'vi', 'sid', 'nest', 'minionOf'];
  function snap() { const o = here(); if (!o.length) return; const L = [];
    for (const m of mobs.list) { if (m.rep) continue; if (!o.some(q => Math.hypot(q.to.x - m.pos.x, q.to.z - m.pos.z) < 84)) continue; const x = {}; for (const k of ANIM) if (m[k]) x[k] = typeof m[k] === 'number' ? r2(m[k]) : typeof m[k] === 'object' ? 1 : m[k]; L.push([gid(m), m.type, r2(m.pos.x), r2(m.pos.y), r2(m.pos.z), r2(m.yaw), r2(m.hp), (m.moving ? 1 : 0) | (m.hurtT > 0 ? 2 : 0) | (m.dead ? 4 : 0) | (m.age < 0 ? 8 : 0) | (m.love > 0 ? 16 : 0) | (m.onGround ? 32 : 0), m.scale === 1 ? 0 : m.scale, r2(m.pitch || 0), x]); }
    N.all({t: 'm', d: G.dim, l: L}); }
  N.on('m', m => { if (m.d !== G.dim || !G.world) { for (const q of [...mobs.list]) if (q.rep === m.from) mobs.remove(q); return; } const seen = new Set();
    for (const [id, type, x, y, z, yaw, hp, f, sc, pitch, ex] of m.l) { seen.add(id); let q = mobs.list.find(a => gid(a) === id);
      if (!q) { if (f & 4 || !mobs.MOBS[type]) continue; const twin = ex.sid || ex.village ? mobs.list.find(a => !a.rep && (ex.sid ? a.sid === ex.sid : a.village === ex.village && a.vi === ex.vi)) : type === 'capsid' ? mobs.list.find(a => !a.rep && a.type === type) : null; if (twin) { if (idxOf(m.from) > idxOf(N.me)) continue; mobs.remove(twin); } // 둘이 같은 주민·보스를 만들면 앞사람 것만 남김
        q = mobs.spawn(type, x, y, z, {hp, age: f & 8 ? -60 : 0}); q.gid = id; if (sc) { q.scale = sc; q.g.scale.setScalar(sc); } q.yaw = yaw; }
      else if (!q.rep) continue;
      q.rep = m.from; q.nx = x; q.ny = y; q.nz = z; q.nyaw = yaw; q.pitch = pitch; q.hp = hp; q.moving = !!(f & 1); if (f & 2) q.hurtT = Math.max(q.hurtT, .15); if (f & 4 && !q.dead) q.dead = .6; q.love = f & 16 ? 1 : 0; q.onGround = !!(f & 32); if (!(f & 8) && q.age < 0) { q.age = 0; q.g.scale.setScalar(1); }
      for (const k of ANIM) q[k] = ex[k] ?? (typeof q[k] === 'string' ? undefined : 0); }
    for (const q of [...mobs.list]) if (q.rep === m.from && !seen.has(gid(q)) && !q.dead) mobs.remove(q); });
  function hitRep(m, dmg, from, cause) { if (m.dead || m.invuln > 0) return false; m.invuln = .4; m.hurtT = .3; N.to(m.rep, {t: 'mh', id: gid(m), n: r2(dmg), f: from ? [r2(from.x), r2(from.y), r2(from.z)] : 0, c: cause || 0, k: m.killedByPlayer ? 1 : 0}); return true; }
  N.on('mh', m => { const q = mobs.list.find(a => gid(a) === m.id); if (!q || q.rep) return; const o = others.get(m.from); if (m.k) q.killedByPlayer = true; q.killer = m.from; mobs.hurt(q, m.n, m.f ? V(m.f) : null, o ? ctxOf(o) : G.MC, m.c || undefined); });
  function feed(m) { N.to(m.rep, {t: 'fd', id: gid(m)}); } N.on('fd', m => { const q = mobs.list.find(a => gid(a) === m.id); if (q && !q.rep) q.love = 30; });
  // 주인이 멀어지면 가까운 사람에게 넘김
  function give(m, id) { N.to(id, {t: 'mg', id: gid(m)}); m.rep = id; m.nx = m.pos.x; m.ny = m.pos.y; m.nz = m.pos.z; m.nyaw = m.yaw; }
  N.on('mg', m => { const q = mobs.list.find(a => gid(a) === m.id); if (q) q.rep = null; });
  function handover(all) { const o = here(); if (!o.length) return; for (const m of mobs.list) { if (m.rep || m.dead) continue; const d = Math.hypot(P.pos.x - m.pos.x, P.pos.z - m.pos.z); if (!all && d < 56) continue; let b = null, bd = all ? 84 : 44; for (const q of o) { const e = Math.hypot(q.to.x - m.pos.x, q.to.z - m.pos.z); if (e < bd) { bd = e; b = q; } } if (b) give(m, b.id); }
    if (all) for (const d of drops) if (d.own === N.me) { d.own = o[0].id; N.all({t: 'dh', id: d.id, to: o[0].id}); } }
  N.on('dh', m => { const i = dropOf(m.id); if (i >= 0) drops[i].own = m.to; });
  function shot(kind, from, vel) { if (on() && here().length) N.all({t: 'sh', d: G.dim, k: kind, f: [r2(from.x), r2(from.y), r2(from.z)], v: [r2(vel.x), r2(vel.y), r2(vel.z)]}); }
  N.on('sh', m => { if (m.d === G.dim && G.world) { mobs.shoot(m.k, V(m.f), V(m.v), 'ghost', 0); G.AU.shoot(); } });
  N.on('ph', m => G.hurtPlayer(m.n, m.c, m.f ? V(m.f) : null, m.m ? {def: {name: m.m}} : null)); N.on('bl', m => G.MC.blind(m.s)); N.on('xp', m => G.giveXp(m.n));
  N.on('mk', m => G.MC.killed(m.k));

  /* ── 모두에게 알릴 일 ── */
  const event = (k, v) => { if (on()) { flush(); N.all({t: 'ev', k, v}); } };
  N.on('ev', m => G.event(m.k, m.v, nameOf(m.from)));
  function say(i) { const t = SAY[i]; if (!t || performance.now() - sayN < 700) return; sayN = performance.now(); if (on()) N.all({t: 'sy', i}); G.toast(`나: ${t}`); }
  N.on('sy', m => { const o = others.get(m.from), t = SAY[m.i | 0]; if (!o || !t) return; if (o.bub) { o.av.g.remove(o.bub); o.bub.material.map.dispose(); } o.bub = textSprite(t, {bg: 'rgba(255,255,255,.95)', color: '#2a1430', line: trimOf(idxOf(m.from)), h: .36, over: true}); o.bub.position.y = 2.5; o.bubT = 4; o.av.g.add(o.bub); G.toast(`${nameOf(m.from)}: ${t}`); G.AU.pop(); });

  /* ── 잠 ── */
  function sleep() { const m = {t: 'sl', on: 1}; if (isHost()) sleepOn(N.me, 1); else N.toHost(m); } function wake() { if (isHost()) sleepOn(N.me, 0); else if (isGuest()) N.toHost({t: 'sl', on: 0}); }
  function sleepOn(id, v) { v ? sleepers.add(id) : sleepers.delete(id); const all = N.players.filter(p => p.id === N.me ? !P.dead : others.get(p.id) && !others.get(p.id).pp.dead).length, need = Math.max(1, Math.ceil(all / 2)); for (const s of [...sleepers]) if (!N.players.some(p => p.id === s)) sleepers.delete(s);
    if (sleepers.size >= need) { sleepers.clear(); setTimeout(() => { N.all({t: 'ev', k: 'wake'}); G.event('wake'); }, 1500); } else if (v) { const s = `${nameOf(id)}님이 잠들었어요 (${sleepers.size}/${need})`; G.toast(s); N.all({t: 'ev', k: 'toast', v: s}); } }
  N.on('sl', m => { if (isHost()) sleepOn(m.from, m.on); });

  /* ── 사람 ── */
  function person(id) { let o = others.get(id); if (o) return o; const i = idxOf(id); o = {id, d: -1, to: new THREE.Vector3(), yaw: 0, ny: 0, pitch: 0, h: 0, ready: false, pp: {pos: new THREE.Vector3(), dead: false, sneak: false}, sp: 0, f: 0, hurt: 0, lt: 0, b: 1, av: makeAvatar(i, G.itemMesh)}; o.tag = textSprite(nameOf(id), {line: trimOf(i)}); o.tag.position.y = 2.12; o.av.g.add(o.tag); o.av.g.visible = false; scene.add(o.av.g); others.set(id, o); return o; }
  function away(id) { const o = others.get(id); if (!o) return; scene.remove(o.av.g); o.av.dispose(); o.tag.material.map.dispose(); others.delete(id); sleepers.delete(id); for (const [k, v] of locks) if (v === id) locks.delete(k);
    const host = N.players[0] && N.players[0].id; for (const m of [...mobs.list]) if (m.rep === id) { if (isHost() && m.def.kind !== 'boss') m.rep = null; else mobs.remove(m); } for (const d of drops) if (d.own === id) d.own = host; }
  function sendMe() { const sw = swung; swung = false; N.all({t: 'p', d: G.dim, a: [r2(P.pos.x), r2(P.pos.y), r2(P.pos.z), r2(P.yaw), r2(P.pitch)], f: (P.sneak ? 1 : 0) | (P.onGround ? 2 : 0) | (sw ? 4 : 0) | (P.dead ? 8 : 0) | (G.state === 'sleep' ? 16 : 0) | (G.state === 'title' ? 32 : 0), h: G.held(), q: P.hp}); }
  N.on('p', m => { if (!N.players.some(p => p.id === m.from)) return; const o = person(m.from), a = m.a, first = !o.ready || o.d !== m.d; o.to.set(a[0], a[1], a[2]); o.ny = a[3]; o.pitch = a[4]; o.pp.dead = !!(m.f & 8); o.pp.sneak = !!(m.f & 1); if (m.f & 4) o.sw = true; if (m.q < o.hp) o.hurt = .3; o.hp = m.q; o.f = m.f; o.h = m.h; o.d = m.d; o.ready = !(m.f & 32); o.pt = performance.now(); if (first || o.pp.pos.distanceTo(o.to) > 8) { o.pp.pos.copy(o.to); o.yaw = o.ny; } });

  function update(dt) {
    if (!on()) return; const w = G.world;
    if (w) { bT += dt; if (bT > .08) { bT = 0; flush(); } pT += dt; if (pT > .08) { pT = 0; sendMe(); } mT += dt; if (mT > .13) { mT = 0; snap(); }
      tT += dt; if (tT > 2) { tT = 0; handover(false); if (isHost()) N.all({t: 'tm', v: G.time, d: G.days}); for (const k in G.tiles) { const t = G.tiles[k]; if (t.type === 'inc' && (t.burn > 0 || t.prog > 0 || t.dirty) && ticks(k) && myLock !== G.dim + k) sendTile(k, t); } }
      if (isGuest()) { iT += dt; if (iT > 15) { iT = 0; saveMe(); } } }
    for (const o of others.values()) {
      const vis = o.ready && o.d === G.dim && !o.pp.dead && !!w; o.av.g.visible = vis; if (!vis) continue;
      const p = o.pp.pos, k = Math.min(1, dt * 11), ox = p.x, oz = p.z; p.lerp(o.to, k); const v = Math.hypot(p.x - ox, p.z - oz) / Math.max(dt, .001); o.sp += (v - o.sp) * Math.min(1, dt * 8); let dy = o.ny - o.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); o.yaw += dy * k;
      o.body = o.body ?? o.yaw; let db = Math.atan2(Math.sin(o.yaw - o.body), Math.cos(o.yaw - o.body)); if (o.sp > .4 || Math.abs(db) > .7) o.body += db * Math.min(1, dt * 7); db = Math.atan2(Math.sin(o.yaw - o.body), Math.cos(o.yaw - o.body));
      o.av.g.position.copy(p); o.av.g.rotation.y = o.body; o.av.hold(o.h || 0); o.av.pose(dt, {speed: o.sp, pitch: o.pitch, headYaw: db, sneak: o.f & 1, ground: o.f & 2, swing: o.sw, sleep: o.f & 16}); o.sw = false; o.hurt = Math.max(0, o.hurt - dt);
      o.lt -= dt; if (o.lt <= 0) { o.lt = .25; o.b = mobs.bright(G.MC, p.x, p.y + 1.2, p.z); } o.av.light(o.b, o.hurt > 0); if (o.bub && (o.bubT -= dt) <= 0) { o.av.g.remove(o.bub); o.bub.material.map.dispose(); o.bub = null; }
    }
    hudT -= dt; if (hudT <= 0) { hudT = .25; G.hud(N, others, trimOf); }
  }

  /* ── 들어오기·나가기 ── */
  N.on('lobby', () => { for (const id of [...others.keys()]) if (!N.players.some(p => p.id === id)) away(id); G.lobby(N); });
  N.on('joined', ({id}) => { const s = JSON.stringify(G.pack(id)); flush(); const L = 14000, n = Math.ceil(s.length / L); for (let i = 0; i < n; i++) N.to(id, {t: 'in', i, n, s: s.slice(i * L, i * L + L)}); G.toast(`${nameOf(id)}님이 들어왔어요!`); G.AU.level(); });
  N.on('in', m => { if (!isGuest()) return; if (!initBuf || initBuf.length !== m.n) initBuf = Array(m.n).fill(null); initBuf[m.i] = m.s; const got = initBuf.filter(x => x !== null).length; G.progress(got / m.n); if (got === m.n) { const s = initBuf.join(''); initBuf = null; G.enter(JSON.parse(s)); } });
  N.on('left', m => { G.toast(`${m.name || '친구'}님이 나갔어요`); if (m.id) away(m.id); });
  N.on('tm', m => { if (isGuest()) G.setTime(m.v, m.d); });
  N.on('closed', m => { for (const id of [...others.keys()]) away(id); G.closed(m.why); }); N.on('fail', m => G.fail(m.why)); N.on('welcome', () => G.progress(0));
  function saveMe() { if (isGuest() && G.world) { flush(); N.toHost({t: 'me', v: G.packMe()}); } } N.on('me', m => { if (isHost()) G.keepGuest(m.from, m.v); });
  function leave() { handover(true); saveMe(); flush(); setTimeout(() => N.leave(), 60); }
  document.addEventListener('visibilitychange', () => { if (on() && document.hidden) { handover(true); saveMe(); } });
  mobs.onShoot = shot;
  return {N, MAXP, SAY, on, isHost, isGuest, others, here, mine, targetFor, everyone, nearest, anyNear, onSet, flush, sendTile, lockedBy, lock, unlock, ticks, dropNew, dropWant, dropGone, hitRep, feed, handover, event, say, sleep, wake, update, leave, saveMe, nameOf, killed: (id, k) => N.to(id, {t: 'mk', k}), swing: () => { swung = true; }};
}
