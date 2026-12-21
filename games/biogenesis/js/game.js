/* BIOGENESIS — 게임 본체: 상태·전투·적 AI·보스 패턴·구역 진행·그리기 */
(() => {
  'use strict';
  const BG = window.BG, D = BG.DATA, WD = BG.World, SPR = BG.SPR, AU = BG.Audio, IN = BG.Input, T = BG.TILE, VW = BG.VW, VH = BG.VH, TAU = BG.TAU;
  const clamp = BG.clamp, rnd = Math.random;

  // ───────── 저장 ─────────
  const SAVE_KEY = 'biogenesisSave';
  const Save = BG.Save = {
    data: null,
    def: () => ({v: 1, genes: 0, lab: {}, codex: {e: {}, i: {}}, ach: {}, unlock: {}, set: {music: .6, sfx: .8, auto: true, shake: true, nums: true}, stats: {runs: 0, clears: 0, kills: 0, best: 0, mid: 0}}),
    load() { let d = null; try { d = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) {} const b = Save.def(); Save.data = d && d.v === 1 ? {...b, ...d, set: {...b.set, ...(d.set || {})}, stats: {...b.stats, ...(d.stats || {})}, codex: {e: {}, i: {}, ...(d.codex || {})}, unlock: {...(d.unlock || {})}} : b; return Save.data; },
    save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(Save.data)); } catch (e) {} },
  };
  Save.load();

  // ───────── 상태 ─────────
  const G = BG.G = {state: 'title', time: 0, shake: 0, flash: 0, slow: 1, slowT: 0, cam: {x: 0, y: 0}, R: null, ui: null};
  let cv, ctx, vign, mini;
  const parts = new BG.Pool(() => ({})), texts = new BG.Pool(() => ({})), pbul = new BG.Pool(() => ({hit: []})), ebul = new BG.Pool(() => ({})), picks = new BG.Pool(() => ({}));
  let enemies = [], fx = [], spawns = [], ghosts = [], props = [], portals = [], eid = 1;

  // ───────── 능력치 계산 ─────────
  // 캐릭터 고유 기술(챕터 파일에서 BG.SKILLS[id]로 등록)
  function skOf(R) { return BG.SKILLS && R && R.char && BG.SKILLS[R.char.id]; }
  // 아이템 특수 효과 확장(extra.js 등): BG.ITEMFX = [{flag, stat, dmg, onKill, onHurt, tick, draw}] — 해당 flag 아이템을 가졌을 때만 부른다
  function ifx(R, name) { const out = []; if (!BG.ITEMFX || !R || !R.flags) return out; for (const h of BG.ITEMFX) { const n = R.flags[h.flag]; if (n && h[name]) out.push([h, n]); } return out; }
  function kit() {
    const R = G.R; return {R, p: R.p, st: R.st, enemies, ebul, pbul, fx, props, aim: aimInfo().a, time: G.time, rnd,
      fire, hurtEnemy, ring, burst, part, shake, num, healP, explodeAt, nearestEnemy, recalc, play: AU.play, toast: (m, k) => BG.UI.toast(m, k),
      pool: (x, y, r, life, dps, col) => fx.push({k: 'pool', x, y, r, t: 0, life, dps, col}),
      solid: (x, y) => WD.solidAt(R.map, x, y),
      zap: (a, b) => fx.push({k: 'zap', a: {x: a.x, y: a.y}, b: {x: b.x, y: b.y}, t: 0, life: .18}),
      bullet: o => pbul.get(Object.assign({r: 3, pierce: 0, life: .8, src: "p", hit: [], col: 0, mut: 0, mark: 0, zapN: 0}, o))};
  }
  function recalc() {
    const R = G.R, p = R.p, ch = R.char, s = ch.stat, lab = Save.data.lab;
    const add = {}, mul = {}; const flags = {};
    const mods = [];
    for (const id of R.items) { const it = D.ITEM[id]; mods.push(it.m); if (it.f) flags[it.f] = (flags[it.f] || 0) + 1; }
    for (const sid of R.syn) { const sy = D.SYNERGIES.find(x => x.id === sid); mods.push(sy.m); flags['syn_' + sid] = 1; }
    for (const u of R.ups) { if (u.m) mods.push(u.m); if (u.mul) for (const k in u.mul) mul[k] = (mul[k] || 0) + u.mul[k]; }
    for (const m of mods) for (const k in m) add[k] = (add[k] || 0) + m[k];
    const a = k => add[k] || 0;
    const st = {
      maxHp: s.hp + a('hp') + (lab.hp || 0),
      spd: s.spd * 22 * (1 + a('spd') + (lab.spd || 0) * .04),
      dmg: (s.dmg + a('dmg')) * (1 + (mul.dmg || 0) + (lab.dmg || 0) * .06),
      rate: (1 / s.interval) * (1 + a('rate')),
      range: s.range / 2 * (1 + a('range')),
      shotSpd: 190 * (1 + a('shotSpd')),
      shots: 1 + a('shots'), pierce: a('pierce'),
      crit: .05 + a('crit'), critMul: 2 + a('critMul'),
      dashCd: Math.max(.5, s.dash * (1 + a('dash'))),
      magnet: 30 * (1 + a('magnet') + (lab.magnet || 0) * .25),
      skill: 1 + a('skill'), size: 1 + a('size'), knock: 1 + a('knock'),
      xp: 1 + a('xp') + (lab.xp || 0) * .08, charge: 1 + a('charge'), dodge: a('dodge'), cdr: Math.min(.5, a('cdr')),
    };
    { const SK = skOf(R); if (SK && SK.stat) SK.stat(st, R); }
    R.flags = flags; for (const [h, n] of ifx(R, 'stat')) h.stat(st, R, n);
    st.maxHp = Math.max(1, st.maxHp);
    R.st = st; R.flags = flags;
    p.hp = Math.min(p.hp, st.maxHp);
  }
  function checkSynergy() {
    const R = G.R;
    for (const sy of D.SYNERGIES) {
      if (R.syn.includes(sy.id)) continue;
      if (sy.need.every(n => R.items.includes(n))) {
        R.syn.push(sy.id); AU.play('synergy'); BG.UI.toast('시너지 완성! 「' + sy.name + '」 — ' + sy.desc, 'syn');
        ach('syn1'); if (R.syn.length >= 3) ach('syn3');
        ring(R.p.x, R.p.y, 4, 70, .6, '#ffe070');
      }
    }
  }
  function giveItem(id) {
    const R = G.R, it = D.ITEM[id]; if (!it || R.items.includes(id)) return;
    R.items.push(id); Save.data.codex.i[id] = 1;
    if (it.m.hp) R.p.hp += it.m.hp;
    if (it.f === 'reroll2') R.rerolls += 2;
    recalc(); checkSynergy(); recalc();
    if (R.items.length >= 8) ach('items8');
    AU.play('pick');
  }
  function applyUpgrade(u) {
    const R = G.R;
    if (u.skill) { R.sk[u.skill] = Math.min(3, R.sk[u.skill] + 1); }
    else R.ups.push(u);
    if (u.m && u.m.hp) R.p.hp += u.m.hp;
    recalc();
    if (u.heal) R.p.hp = Math.min(R.st.maxHp, R.p.hp + u.heal);
  }
  function ach(id) { if (Save.data.ach[id]) return; Save.data.ach[id] = Date.now(); Save.save(); const a = D.ACH.find(x => x.id === id); if (a && BG.UI) BG.UI.toast('업적 달성: ' + a.name, 'ach'); }
  G.ach = ach;

  // ───────── 새 탐험 ─────────
  function newRun(charId = 'cell01', seed) {
    seed = seed || ((Math.random() * 1e9) | 0);
    const char = D.CHARS.find(c => c.id === charId) || D.CHARS[0];
    const lab = Save.data.lab;
    const R = G.R = {seed, rng: BG.rng(seed), char, hard: Save.data.mode === 'hard', chi: 0, ch: D.CHAPTERS[0], step: 0, over: 0, flame: null, crReady: false, zone: null, kills: 0, time: 0, coins: (lab.coin || 0) * 15, level: 1, xp: 0, xpNeed: 6,
      items: [], syn: [], ups: [], sk: {q: 0, e: 0, r: 0}, cd: {q: 0, e: 0, dash: 0, fire: 0}, charge: 0, rerolls: 1 + (lab.reroll || 0), pendingLv: 0,
      dashes: 0, bosses: 0, hurtInBoss: false, eatCount: 0, ringT: 0, shieldT: 0, shield: false, revived: false, clone: null, events: [], genesBonus: 0, path: [],
      p: {x: 0, y: 0, vx: 0, vy: 0, r: 5, hp: 0, inv: 0, dash: 0, dx: 0, dy: 0, face: 0, aim: 0, anim: 'idle', af: 0, atkT: 0, hurtT: 0, orbA: 0}};
    recalc(); R.p.hp = R.st.maxHp;
    Save.data.stats.runs++; Save.save(); ach('first');
    enterZone(R.ch.path[0][0]);
    G.state = 'play'; BG.paused = false;
    AU.music(R.ch.music);
  }

  // ───────── 난이도: 구역을 지날수록·챕터가 깊을수록 몬스터가 강해진다 ─────────
  function calcDif(R) {
    const H = R.hard, L = R.step + (R.ch.diff || 0) + (H ? 6 : 0);
    R.dif = {L, hp: (1 + L * .12) * (H ? 1.2 : 1), spd: 1 + Math.min(.4, L * .009) + (H ? .08 : 0), agg: 1 + Math.min(.55, L * .011) + (H ? .15 : 0),
      bsp: 1 + Math.min(.35, L * .008) + (H ? .08 : 0), cnt: (H ? 1.3 : 1), hit2: H ? L >= 14 : L >= 28, boss: (1 + R.chi * .1) * (H ? 1.5 : 1)};
    return R.dif;
  }
  G.calcDif = calcDif;
  // ───────── 구역 ─────────
  function clearWorld() { enemies = []; fx = []; spawns = []; ghosts = []; props = []; portals = []; parts.clear(); texts.clear(); pbul.clear(); ebul.clear(); picks.clear(); }
  function enterZone(type) {
    const R = G.R; clearWorld();
    R.path.push(type); calcDif(R);
    const seed = (R.seed + R.step * 1013 + R.chi * 77777) | 0;
    const m = WD.gen(type, seed, R.ch.deco); WD.render(m, R.ch.theme); R.map = m;
    mini = makeMini(m);
    const z = R.zone = {type, cleared: false, wave: 0, waves: [], waveT: 0, t: 0, boss: null, bossIntro: 0, used: false};
    R.p.x = m.start.x; R.p.y = m.start.y; R.p.vx = R.p.vy = 0;
    G.cam.x = R.p.x - VW / 2; G.cam.y = R.p.y - VH / 2; clampCam();
    const s = R.step, c = m && WD.centerOpen(m);
    if (type === 'combat' || type === 'elite') {
      const n = type === 'elite' ? 2 : 3;
      for (let w = 0; w < n; w++) {
        const list = [], cnt = Math.round(((type === 'elite' ? 4 : 5) + s * 1.1 + w * 1.3 + R.chi * .8) * R.dif.cnt);
        for (let i = 0; i < cnt; i++) list.push({id: BG.weighted(R.ch.pool, R.rng), elite: false});
        if (s >= 1 && (w === n - 1 || R.rng() < .4)) list.push({id: BG.weighted(R.ch.special, R.rng), elite: false});
        if (type === 'elite') { const ne = 1 + (w === n - 1 ? 1 : 0) + (s >= 6 ? 1 : 0); for (let i = 0; i < ne; i++) list.push({id: BG.pick(R.ch.elites || ['prot', 'slime', 'mbreak', 'mbac'], R.rng), elite: true}); }
        z.waves.push(list);
      }
      z.waveT = 1.2;
      if (R.ch.vents) { const nv = 4 + Math.floor(s / 2); for (let i = 0; i < nv; i++) { const pt = WD.spawnPoint(m, m.start.x, m.start.y, 70, R.rng); props.push({k: 'vent', x: pt.x, y: pt.y, t: 1 + R.rng() * 3, st: 'idle'}); } }
    } else if (type === 'treasure') { props.push({k: 'chest', x: c.x, y: c.y, open: false}); clearZone(true); }
    else if (type === 'event') { props.push({k: 'altar', x: c.x, y: c.y - 6, used: false}); clearZone(true); }
    else if (type === 'heal') { props.push({k: 'pool', x: c.x, y: c.y, used: false}); clearZone(true); }
    else if (type === 'shop') {
      const owned = new Set(R.items), pool = availItems().filter(i => !owned.has(i.id) && i.id !== 'telo');
      const chosen = BG.shuffle(pool, R.rng).slice(0, 3);
      chosen.forEach((it, i) => props.push({k: 'ped', x: c.x + (i - 1.5) * 40, y: c.y, item: it.id, price: [0, 14, 24, 36][it.r]}));
      props.push({k: 'ped', x: c.x + 1.5 * 40, y: c.y, heal: true, price: 8});
      clearZone(true);
    } else if (type === 'midboss' || type === 'boss') { z.bossIntro = 1.4; }
    BG.UI && BG.UI.zoneBanner(R.step, type);
    AU.music(type === 'boss' || type === 'midboss' ? 'boss' : (type === 'heal' || type === 'shop' || type === 'treasure' ? 'calm' : R.ch.music));
  }
  function clearZone(quiet) {
    const R = G.R, z = R.zone; if (z.cleared) return; z.cleared = true;
    if (!quiet) {
      AU.play('clear'); BG.UI.toast('구역 정화 완료!', 'ok');
      const bonus = 2 + Math.floor(R.step / 2);
      for (let i = 0; i < bonus; i++) dropCoin(R.p.x + (rnd() - .5) * 30, R.p.y + (rnd() - .5) * 30);
      if (z.type === 'elite') { const c = nearFloor(R.p.x, R.p.y, 30, 70); props.push({k: 'chest', x: c.x, y: c.y, open: false}); }
      for (const b of ebul.live) b.dead = true;
    }
    if (R.step >= R.ch.path.length - 1 && z.type === 'boss') return; // 최종 보스는 따로 처리
    // 다음 단계 문 만들기
    const opts = R.ch.path[R.step + 1]; if (!opts) return;
    const base = quiet ? WD.centerOpen(R.map) : {x: R.p.x, y: R.p.y};
    opts.forEach((t, i) => {
      let pt;
      if (quiet) { pt = nearFloor(base.x + (opts.length > 1 ? (i ? 70 : -70) : 0), base.y - 44, 0, 40); }
      else pt = nearFloor(base.x + (opts.length > 1 ? (i ? 60 : -60) : 0), base.y - 30, 20, 90);
      portals.push({x: pt.x, y: pt.y, type: t, t: 0});
    });
    if (!quiet) AU.play('portal');
  }
  function nearFloor(x, y, minD, maxD) {
    const m = G.R.map; let best = null, bs = 1e9;
    for (let k = 0; k < 160; k++) {
      const a = rnd() * TAU, d = minD + rnd() * (maxD - minD + 1), px = x + Math.cos(a) * d, py = y + Math.sin(a) * d;
      const tx = Math.floor(px / T), ty = Math.floor(py / T); let ok = true;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (WD.solid(m, tx + dx, ty + dy)) ok = false;
      if (!ok) continue; const sc = Math.hypot(px - x, py - y); if (sc < bs) { bs = sc; best = {x: tx * T + T / 2, y: ty * T + T / 2}; }
      if (k > 40 && best) break;
    }
    return best || WD.centerOpen(m);
  }
  function nextZone(type) {
    const R = G.R; R.step++;
    Save.data.stats.best = Math.max(Save.data.stats.best, R.step); Save.save();
    AU.play('portal'); G.flash = .6; G.flashCol = '#ffffff';
    enterZone(type);
  }

  // ───────── 적 ─────────
  function spawnEnemy(id, x, y, elite, opt = {}) {
    const R = G.R, d = D.ENEMIES[id], DF = R.dif || calcDif(R), hm = DF.hp;
    const e = {uid: eid++, id, d, x, y, vx: 0, vy: 0, kx: 0, ky: 0, r: d.r * (elite ? 1.4 : 1), hp: d.hp * hm * (elite ? 2.8 : 1), spd: d.spd * DF.spd * (elite ? .9 : 1), elite: !!elite,
      spr: elite ? SPR.scaled(d.spr, 1.4) : d.spr, t: rnd() * 1.5, st: 'move', st_t: 0, flash: 0, slow: 0, acid: 0, poison: 0, look: 0, af: rnd() * 4, orbCd: 0, cytCd: 0, appear: .25, ...opt};
    e.maxHp = e.hp; enemies.push(e);
    if (!Save.data.codex.e[id]) Save.data.codex.e[id] = 0.5; // 발견
    return e;
  }
  function availItems() { const c = G.R.ch.id; return D.ITEMS.filter(i => !i.ch || i.ch <= c); }
  function queueSpawn(id, elite) {
    const R = G.R, pt = WD.spawnPoint(R.map, R.p.x, R.p.y, 90, R.rng);
    spawns.push({id, elite, x: pt.x, y: pt.y, t: .9});
  }
  // 챕터마다 보스 후보가 여럿이면(midbossAlt / bossAlt) 달리기마다 한 번 골라 고정한다
  function pickBoss(k) {
    const R = G.R, key = R.chi + k; R.bossPick = R.bossPick || {};
    if (!R.bossPick[key]) { const alt = (R.ch[k + 'Alt'] || []).filter(id => D.BOSSES[id]); const all = [R.ch[k], ...alt]; R.bossPick[key] = all[Math.floor(R.rng() * all.length)]; }
    return R.bossPick[key];
  }
  G.pickBoss = pickBoss;
  function spawnBoss(id) {
    const R = G.R, B = D.BOSSES[id], c = WD.centerOpen(R.map);
    const e = {uid: eid++, id, boss: true, B, x: c.x, y: c.y - 30, vx: 0, vy: 0, kx: 0, ky: 0, r: B.r, hp: B.hp * (1 + Math.max(0, R.step - 4) * .05) * (R.dif || calcDif(R)).boss, spr: B.spr, phase: 1, t: 1.2, pat: null, pt: 0, q: [], flash: 0, slow: 0, acid: 0, poison: 0, look: 0, af: 0, orbCd: 0, cytCd: 0, appear: 0, d: {r: B.r, dmg: 1, xp: B.xp}, inv: 0, spin: 0};
    e.maxHp = e.hp; enemies.push(e); R.zone.boss = e; R.hurtInBoss = false;
    AU.play('bossIn'); G.shake = 10; BG.UI.bossIntro(B);
    if (!Save.data.codex.e[id]) Save.data.codex.e[id] = 0.5;
    return e;
  }

  // ───────── 효과 ─────────
  function part(x, y, vx, vy, col, life = .5, size = 1, grav = 0, drag = .9) { if (parts.live.length > 700) return; parts.get({x, y, vx, vy, col, life, max: life, size, grav, drag}); }
  function burst(x, y, n, col, spd = 60, life = .45, size = 1) { for (let i = 0; i < n; i++) { const a = rnd() * TAU, s = spd * (.3 + rnd()); part(x, y, Math.cos(a) * s, Math.sin(a) * s, Array.isArray(col) ? BG.pick(col) : col, life * (.6 + rnd() * .6), size); } }
  function ring(x, y, r0, r1, life, col, w = 2) { fx.push({k: 'ring', x, y, r0, r1, t: 0, life, col, w}); }
  function num(x, y, v, col, scale = 1) { if (!Save.data.set.nums) return; const s = v >= 10 ? String(Math.round(v)) : String(Math.round(v * 10) / 10); texts.get({x, y, vy: -26, str: s, col, life: .7, max: .7, scale}); }
  const imgCache = new Map();
  function spriteBurst(img, x, y) {
    let d = imgCache.get(img); if (!d) { d = img.getContext('2d').getImageData(0, 0, img.width, img.height); imgCache.set(img, d); }
    const w = img.width, h = img.height, step = w > 40 ? 3 : 2;
    for (let yy = 0; yy < h; yy += step) for (let xx = 0; xx < w; xx += step) {
      const i = (yy * w + xx) * 4; if (d.data[i + 3] < 128) continue;
      const col = `rgb(${d.data[i]},${d.data[i + 1]},${d.data[i + 2]})`, dx = xx - w / 2, dy = yy - h / 2, a = Math.atan2(dy, dx), s = 20 + rnd() * 70;
      part(x + dx, y + dy, Math.cos(a) * s, Math.sin(a) * s - 20, col, .5 + rnd() * .5, step, 120, .92);
    }
  }
  function shake(v) { if (Save.data.set.shake) G.shake = Math.max(G.shake, v); }

  // ───────── 피해 처리 ─────────
  function hurtEnemy(e, dmg, o = {}) {
    if (e.dead || e.appear > 0 || (e.inv > 0) || e.hide || e.z > 10) return;
    const R = G.R, st = R.st, F = R.flags;
    let crit = false;
    if (!o.noCrit && rnd() < st.crit) { crit = true; dmg *= st.critMul; }
    if ((e.elite || e.boss) && F.elite) dmg *= F.syn_target ? 1.8 : 1.4;
    if (F.rage && R.p.hp <= 2) dmg *= 1.5;
    if (e.id === 'mbreak' && e.st === 'guard') dmg *= .4;
    if (e.guard > 0) dmg *= .3;
    { const SK = skOf(R); if (SK && SK.dmg) dmg = SK.dmg(kit(), e, dmg, o); }
    { const L = ifx(R, 'dmg'); if (L.length) { const K = kit(); for (const [h, n] of L) dmg = h.dmg(K, e, dmg, o, n); } }
    e.hp -= dmg; e.flash = .09;
    if (o.kx !== undefined && !e.boss) { const k = (o.knock || 70) * st.knock * (e.elite ? .4 : 1); e.kx += o.kx * k; e.ky += o.ky * k; }
    if (o.status !== false) {
      if (F.acid) e.acid = Math.max(e.acid, 2.5);
      if (F.poison && rnd() < .25) e.poison = 3.5;
      if (F.slow) e.slow = 1.2;
      if (F.burn || F.syn_etc && o.zap) e.burn = Math.max(e.burn || 0, 2.5);
    }
    num(e.x + (rnd() - .5) * 6, e.y - e.r - 4, dmg, crit ? '#ffe04a' : (o.col || '#ffffff'), crit ? 2 : 1);
    AU.play(e.boss ? 'bossHit' : crit ? 'crit' : 'hit');
    if (crit) { burst(e.x, e.y, 6, ['#ffe04a', '#ffffff'], 70, .3); shake(2); }
    // 전류 연쇄
    if (o.chain !== false && F.chain) {
      const ch = (F.syn_action ? .5 : .2) + (F.chainUp ? .15 : 0), n = F.syn_etc ? 3 : F.syn_action ? 2 : 1, zd = F.chainUp ? .9 : .6;
      if (rnd() < ch) { let from = e; const hitSet = [e]; for (let k = 0; k < n; k++) { const t = nearestEnemy(from.x, from.y, 75, hitSet); if (!t) break; hitSet.push(t); fx.push({k: 'zap', a: {x: from.x, y: from.y}, b: {x: t.x, y: t.y}, t: 0, life: .18}); hurtEnemy(t, st.dmg * zd, {chain: false, col: '#ffe04a', noCrit: true, zap: true}); from = t; } }
    }
    if (R.clone === null && !e.boss) R.charge = Math.min(1, R.charge + .004 * st.charge);
    if (e.boss) { R.charge = Math.min(1, R.charge + .002 * st.charge); checkBossPhase(e); }
    if (e.hp <= 0) killEnemy(e);
  }
  function nearestEnemy(x, y, maxD, excl, needLos) {
    let best = null, bd = maxD * maxD;
    for (const e of enemies) {
      if (e.dead || e.appear > 0 || e.hide || e.z > 10 || (excl && excl.includes(e))) continue;
      const d = (e.x - x) ** 2 + (e.y - y) ** 2;
      if (d < bd && (!needLos || WD.los(G.R.map, x, y, e.x, e.y))) { bd = d; best = e; }
    }
    return best;
  }
  function killEnemy(e) {
    if (e.dead) return; e.dead = true;
    const R = G.R, F = R.flags;
    R.kills++; Save.data.stats.kills++;
    if (!e.boss) Save.data.codex.e[e.id] = Math.max(1, (Save.data.codex.e[e.id] | 0) + 1);
    spriteBurst(SPR.get(e.spr, animOf(e), Math.floor(e.af)), e.x, e.y - 2);
    AU.play('kill'); shake(e.boss ? 14 : e.elite ? 5 : 1.5);
    // 보상
    const xp = (e.d.xp || 1) * (e.elite ? 4 : 1);
    dropXP(e.x, e.y, xp);
    if (e.boss) { for (let i = 0; i < 8 + R.step; i++) dropCoin(e.x + (rnd() - .5) * 40, e.y + (rnd() - .5) * 40); }
    else if (e.elite) { for (let i = 0; i < 3; i++) dropCoin(e.x, e.y); if (rnd() < (G.R.hard ? .2 : .35)) picks.get({k: 'heart', x: e.x, y: e.y, vx: 0, vy: 0, t: 0}); }
    else { if (rnd() < (e.d.coin || .2)) dropCoin(e.x, e.y); if (rnd() < (G.R.hard ? .012 : .025)) picks.get({k: 'heart', x: e.x, y: e.y, vx: 0, vy: 0, t: 0}); }
    if (!e.boss) R.charge = Math.min(1, R.charge + (R.clone ? 0 : .035 * R.st.charge * (e.elite ? 3 : 1)));
    // 특수 효과
    if (F.boom && (rnd() < .15 || (F.syn_digest && e.acid > 0))) explodeAt(e.x, e.y, 26, R.st.dmg * 1.5, '#c8ff7a');
    if (F.eat) { R.eatCount++; if (R.eatCount % 40 === 0) healP(1); }
    if (F.syn_energy && R.kills % 30 === 0) healP(1);
    if (e.d.split) { const sn = e.d.splitN || 2; for (let i = 0; i < sn; i++) { const a = i / sn * TAU, c = spawnEnemy(e.d.split, e.x + Math.cos(a) * 5, e.y + Math.sin(a) * 5, false); c.appear = 0; c.kx = Math.cos(a) * 60; c.ky = Math.sin(a) * 60; } }
    if (e.stolen) { for (let i = 0; i < e.stolen * 2; i++) dropCoin(e.x, e.y); ach('thief'); BG.UI.toast('훔친 단백질을 두 배로 되찾았다!', 'ok'); }
    if (F.krebs && (R.kills % 8 === 0 || (F.syn_tca && rnd() < .08))) { R.coins++; num(e.x, e.y - 10, 1, '#ffb070'); }
    if (e.id === 'vesi' && e.st === 'fuse') explodeEnemy(e);
    if (R.kills >= 100) ach('kill100');
    { const SK = skOf(R); if (SK && SK.onKill) SK.onKill(kit(), e); }
    { const L = ifx(R, 'onKill'); if (L.length) { const K = kit(); for (const [h, n] of L) h.onKill(K, e, n); } }
    if (e.boss) bossDefeated(e);
  }
  function healP(n) { const R = G.R; if (R.p.hp >= R.st.maxHp) return; R.p.hp = Math.min(R.st.maxHp, R.p.hp + n); burst(R.p.x, R.p.y, 10, ['#ff7a98', '#ffe0e8'], 40); AU.play('pick'); num(R.p.x, R.p.y - 12, n, '#ff7a98'); }
  function dropXP(x, y, v) { while (v > 0) { const big = v >= 5; picks.get({k: big ? 'xpBig' : 'xp', v: big ? 5 : 1, x: x + (rnd() - .5) * 10, y: y + (rnd() - .5) * 10, vx: (rnd() - .5) * 80, vy: (rnd() - .5) * 80, t: 0}); v -= big ? 5 : 1; } }
  function dropCoin(x, y) { picks.get({k: 'coin', x, y, vx: (rnd() - .5) * 90, vy: (rnd() - .5) * 90, t: 0}); }
  function explodeAt(x, y, r, dmg, col) {
    ring(x, y, 2, r, .3, col, 3); burst(x, y, 14, [col, '#ffffff'], 90, .35);
    AU.play('boom');
    for (const e of enemies) if (!e.dead && Math.hypot(e.x - x, e.y - y) < r + e.r) hurtEnemy(e, dmg, {noCrit: true, status: false, chain: false, kx: Math.sign(e.x - x), ky: Math.sign(e.y - y)});
  }
  function explodeEnemy(e) {
    const R = G.R; ring(e.x, e.y, 2, 32, .35, '#ff6a3a', 3); burst(e.x, e.y, 22, ['#ff6a3a', '#ffe070', '#ffffff'], 110, .45); AU.play('boom'); shake(5);
    if (Math.hypot(R.p.x - e.x, R.p.y - e.y) < 30) hurtPlayer(1, e.x, e.y);
    if (e.d.pool) fx.push({k: 'epool', x: e.x, y: e.y, r: 18, t: 0, life: 3.5, col: '#ff8a2a'});
    for (const o of enemies) if (o !== e && !o.dead && !o.boss && Math.hypot(o.x - e.x, o.y - e.y) < 30) hurtEnemy(o, 2, {noCrit: true, status: false, chain: false});
  }
  function hurtPlayer(n, sx, sy) {
    const R = G.R, p = R.p;
    if (p.inv > 0 || G.state !== 'play' || G.god) return;
    if (R.shield) { R.shield = false; R.shieldT = 20; AU.play('shield'); ring(p.x, p.y, 4, 22, .3, '#8ad0ff'); p.inv = .6; return; }
    if (R.st.dodge && rnd() < R.st.dodge) { AU.play('shield'); texts.get({x: p.x, y: p.y - 14, vy: -20, str: 'MISS', col: '#d8ccff', life: .6, max: .6, scale: 1}); p.inv = .4; return; }
    p.hp -= n; p.inv = R.hard ? .85 : 1.1; p.hurtT = .25; { const SK = skOf(R); if (SK && SK.onHurt) SK.onHurt(kit(), n); } { const L = ifx(R, 'onHurt'); if (L.length) { const K = kit(); for (const [h, c] of L) h.onHurt(K, n, c); } } AU.play('hurt'); shake(7); G.flash = .3; G.flashCol = '#ff2a4a';
    if (R.zone.boss) R.hurtInBoss = true;
    if (sx !== undefined) { const a = Math.atan2(p.y - sy, p.x - sx); p.vx += Math.cos(a) * 140; p.vy += Math.sin(a) * 140; }
    burst(p.x, p.y, 10, ['#ff5a7a', '#ffffff'], 70);
    if (p.hp <= 0) {
      if (R.flags.revive && !R.revived) { R.revived = true; p.hp = 2; p.inv = 2.5; ring(p.x, p.y, 4, 90, .8, '#ffd0e0', 3); BG.UI.toast('텔로머레이스가 세포를 되살렸다!', 'syn'); AU.play('level'); for (const b of ebul.live) b.dead = true; return; }
      p.hp = 0; die();
    }
  }
  function die() {
    const R = G.R; G.state = 'dying'; G.slowT = 1.4; AU.play('over');
    spriteBurst(SPR.get(R.char.spr, 'hit', 0), R.p.x, R.p.y);
    setTimeout(() => endRun(false), 1500);
  }
  function endRun(win) {
    const R = G.R; if (!R || R.ended) return; R.ended = true;
    const genes = Math.round((Math.floor(R.kills / 8) + (R.step + R.chi * 10) * 2 + R.bosses * 10 + R.genesBonus + (win ? 20 : 0)) * (R.hard ? 1.5 : 1));
    Save.data.genes += genes; if (win) Save.data.stats.clears++;
    Save.save();
    G.state = win ? 'clear' : 'over'; BG.paused = true; AU.music(win ? 'calm' : null); if (!win) AU.track = null;
    BG.UI.result(win, {hard: R.hard, ch: R.ch.id, chName: R.ch.name, genes, kills: R.kills, time: R.time, level: R.level, step: R.step, items: R.items.slice(), syn: R.syn.slice(), seed: R.seed});
    rankRecord(R, win);
  }
  // 사이트 랭킹: 깨끗하게 만든 챕터 수 → 도달 칸 → 시간이 짧은 순
  function rankRecord(R, win) {
    const reach = R.ch.id * 100 + R.step + 1;
    Save.data.stats.reach = Math.max(Save.data.stats.reach || 0, win ? 999 : reach); Save.save();
    if (!window.BioGoal) return;
    const cleared = win ? R.ch.id : R.ch.id - 1, sec = Math.min(35999, Math.floor(R.time));
    const where = (R.hard ? '하드 · ' : '') + (win ? '모든 챕터 클리어' : '챕터 ' + R.ch.id + '-' + (R.step + 1));
    setTimeout(() => BioGoal.result('biogenesis', win ? R.ch.id + 1 : R.ch.id, {
      text: where + ' · ' + R.kills + '마리 처치',
      rank: {v: BioGoal.key([[cleared, 10, 1], [R.step, 60, 1], [sec, 36000, -1]]), f: {reach: where, time: sec, kills: R.kills, char: R.char.name}}
    }), win ? 1800 : 600);
  }

  // ───────── 보스 ─────────
  function checkBossPhase(e) {
    if (e.phase === 1 && e.hp <= e.maxHp * .5) {
      e.phase = 2; e.spr = e.B.spr2; e.inv = 1.2; e.pat = null; e.t = 1.2; e.hide = false; e.z = 0; e.s = {};
      for (const b of ebul.live) b.dead = true;
      shake(12); AU.play('bossIn'); ring(e.x, e.y, 10, 120, .7, '#ff4a6a', 3); burst(e.x, e.y, 40, ['#ff4a6a', '#ffe04a'], 120, .6);
      BG.UI.toast('「' + e.B.name + '」이(가) 폭주한다!', 'warn');
    }
  }
  function bossDefeated(e) {
    const R = G.R; R.bosses++; G.slowT = .9; G.flash = .8; G.flashCol = '#ffffff';
    for (const b of ebul.live) b.dead = true; fx = fx.filter(f => f.k !== 'beam' && f.k !== 'tele');
    for (const o of enemies) if (!o.dead && o !== e) { o.dead = true; burst(o.x, o.y, 8, '#ffffff', 50); }
    burst(e.x, e.y, 80, ['#ff4ab0', '#ffe04a', '#ffffff', '#9ff3ff'], 160, 1, 2);
    if (!R.hurtInBoss) ach('nohit'); if (e.B && e.B.alt) ach('altboss');
    BG.UI.bossOut();
    if (R.zone.type === 'midboss') { Save.data.stats.mid++; ach(R.chi ? 'mid' + (R.chi + 1) : 'mid'); const c = nearFloor(e.x, e.y, 0, 20); props.push({k: 'chest', x: c.x, y: c.y, open: false, rare: true}); healP(1); clearZone(); }
    else {
      ach('ch' + R.ch.id); if (!R.chi && R.char.id === 'mito') ach('mitoWin'); if (R.ch.onClear) R.ch.onClear(R, Save, ach); R.zone.cleared = true;
      const nxt = D.CHAPTERS[R.chi + 1];
      BG.UI.toast(R.ch.name + ' 정화 완료!', 'ok');
      const finish = () => { if (G.R !== R || R.ended || G.state === 'dying' || G.state === 'over') return; if (G.state !== 'play') { setTimeout(finish, 300); return; } if (nxt && nxt.ready) BG.UI.chapterClear(R, nextChapter); else endRun(true); };
      setTimeout(finish, 2600);
    }
    Save.save();
  }
  function nextChapter() {
    const R = G.R; R.chi++; R.ch = D.CHAPTERS[R.chi]; R.step = 0; R.path = []; R.p.hp = R.st.maxHp; R.clone = null; R.over = 0;
    if (R.chi === 1) { ach('ch2in'); if (!Save.data.unlock.mito) { Save.data.unlock.mito = true; BG.UI.toast('새 세포 해금: MITO', 'syn'); } }
    if (R.ch.unlockChar && !Save.data.unlock[R.ch.unlockChar]) { Save.data.unlock[R.ch.unlockChar] = true; const c = D.CHARS.find(x => x.unlockKey === R.ch.unlockChar); BG.UI.toast('새 세포 해금: ' + (c ? c.name : R.ch.unlockChar), 'syn'); }
    if (R.chi >= 2) ach('ch' + R.ch.id + 'in');
    Save.save(); enterZone(R.ch.path[0][0]); G.resume(); AU.music(R.ch.music);
  }
  G.nextChapter = nextChapter;
  function chaseDir(e) { const R = G.R, p = R.p, m = R.map, dx = p.x - e.x, dy = p.y - e.y, dP = Math.hypot(dx, dy) || 1; if (dP < 40 || WD.los(m, e.x, e.y, p.x, p.y)) return [dx / dP, dy / dP]; const f = WD.flowDir(m, e.x, e.y); return f ? [f.x, f.y] : [0, 0]; }
  // 챕터 확장 파일(ch2.js 등)이 쓰는 도구 묶음
  function mkK(e) {
    const R = G.R, p = R.p, dx = p.x - e.x, dy = p.y - e.y, dP = Math.hypot(dx, dy) || .01;
    return {R, p, dx, dy, dP, toP: Math.atan2(dy, dx), time: G.time,
      chase: o => chaseDir(o), los: o => WD.los(R.map, o.x, o.y, p.x, p.y), eshot, play: AU.play, shake, burst, ring, toast: (m, k) => BG.UI.toast(m, k),
      epool: (x, y, r, life, col) => fx.push({k: 'epool', x, y, r, t: 0, life, col}),
      tele: (x, y, a, len, w, life, beam) => fx.push({k: 'tele', x, y, a, len, w, t: 0, life, beam}),
      beam: (x, y, a, len, w, life) => fx.push({k: 'beam', x, y, a, len, w, t: 0, life}),
      teleSeg: (x1, y1, x2, y2, w, life) => fx.push({k: 'tele', x: x1, y: y1, a: Math.atan2(y2 - y1, x2 - x1), len: Math.hypot(x2 - x1, y2 - y1), w, t: 0, life, beam: true}),
      beamSeg: (x1, y1, x2, y2, w, life) => fx.push({k: 'beam', x: x1, y: y1, a: Math.atan2(y2 - y1, x2 - x1), len: Math.hypot(x2 - x1, y2 - y1), w, t: 0, life}),
      warn: (x, y, r, life, strike) => fx.push({k: 'warn', x, y, r, t: 0, life, strike}),
      spawn: (id, x, y, t) => spawns.push({id, elite: false, x, y, t, safe: true}),
      endPat, count: () => enemies.length, nearFloor: (x, y) => nearFloor(x, y, 0, 30),
      fx: o => { o.t = o.t || 0; fx.push(o); return o; }, hurt: hurtPlayer, part, e, ebul: ebul.live, solid: (x, y) => WD.solidAt(R.map, x, y)};
  }
  function eshot(x, y, a, spd, o = {}) { if (G.R && G.R.dif) spd *= G.R.dif.bsp; ebul.get({x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, r: o.r || 3, life: o.life || 5, big: !!o.big, acc: o.acc || 0, ghost: !!o.ghost, fuse: o.fuse || 0, fuseN: o.fuseN || 0, ft: 0, fn: o.fn || null, d: o.d || null, col: o.col || null}); }
  function bossUpdate(e, dt) {
    const R = G.R, p = R.p, P2 = e.phase === 2, toP = Math.atan2(p.y - e.y, p.x - e.x), dP = Math.hypot(p.x - e.x, p.y - e.y);
    e.look = toP; if (e.inv > 0) e.inv -= dt;
    e.t -= dt * (R.hard ? 1.15 : 1);
    if (BG.BOSSAI && BG.BOSSAI[e.id]) { const v = BG.BOSSAI[e.id](e, dt, mkK(e)); e.vx = v[0]; e.vy = v[1]; }
    else if (e.id === 'boss1') {
      if (!e.pat && e.t <= 0) { e.pat = BG.pick(P2 ? ['burst', 'charge', 'spiral', 'summon', 'burst', 'charge'] : ['burst', 'charge', 'summon', 'burst', 'charge']); e.pt = 0; e.n = 0; if (e.pat === 'summon' && enemies.length > 12) e.pat = 'burst'; }
      if (!e.pat) { const sp = P2 ? 34 : 24; e.vx = Math.cos(toP) * sp; e.vy = Math.sin(toP) * sp; }
      else {
        e.pt += dt; e.vx *= .8; e.vy *= .8;
        if (e.pat === 'burst') { if (e.pt > .3 * e.n && e.n < 2 + (P2 ? 1 : 0)) { const N = P2 ? 20 : 14; for (let i = 0; i < N; i++) eshot(e.x, e.y, i / N * TAU + e.n * .22, 70 + e.n * 8); AU.play('enemyShot'); e.n++; } if (e.pt > 1.2) endPat(e, P2 ? 1 : 1.5); }
        else if (e.pat === 'charge') {
          if (e.n === 0) { e.ca = toP; fx.push({k: 'tele', x: e.x, y: e.y, a: e.ca, len: 220, w: e.r * 1.4, t: 0, life: .7}); AU.play('charge'); e.n = 1; }
          if (e.pt > .7 && e.n === 1) { e.n = 2; e.vx = Math.cos(e.ca) * 230; e.vy = Math.sin(e.ca) * 230; }
          if (e.n === 2) { e.vx = Math.cos(e.ca) * 230; e.vy = Math.sin(e.ca) * 230; if (e.wallHit || e.pt > 1.45) { e.n = 3; shake(8); AU.play('boom'); const N = P2 ? 12 : 8; for (let i = 0; i < N; i++) eshot(e.x, e.y, i / N * TAU, 60); e.vx = e.vy = 0; } }
          if (e.n === 3 && e.pt > 1.8) endPat(e, P2 ? .8 : 1.2);
        } else if (e.pat === 'summon') { if (e.n === 0) { e.n = 1; AU.play('charge'); for (let i = 0; i < (P2 ? 4 : 3); i++) { const a = i / 3 * TAU; spawns.push({id: P2 && i === 3 ? 'vesi' : 'mbac', elite: false, x: e.x + Math.cos(a) * 40, y: e.y + Math.sin(a) * 40, t: .7, safe: true}); } } if (e.pt > 1) endPat(e, 1.2); }
        else if (e.pat === 'spiral') { e.spin += dt * 3.2; if (e.pt > e.n * .09) { for (let k = 0; k < 3; k++) eshot(e.x, e.y, e.spin + k * TAU / 3, 75); e.n++; if (e.n % 3 === 0) AU.play('enemyShot'); } if (e.pt > 2.4) endPat(e, 1.2); }
      }
    } else { // boss2
      if (!e.pat && e.t <= 0) { e.pat = BG.pick(P2 ? ['spiral', 'beams', 'fan', 'slam', 'mitosis', 'beams', 'fan'] : ['spiral', 'beams', 'slam', 'mitosis', 'beams']); e.pt = 0; e.n = 0; if (e.pat === 'mitosis' && enemies.length > 10) e.pat = 'spiral'; }
      if (!e.pat) { const sp = 18; e.vx = Math.cos(toP) * sp * (dP > 70 ? 1 : -.5); e.vy = Math.sin(toP) * sp * (dP > 70 ? 1 : -.5); }
      else {
        e.pt += dt; e.vx *= .85; e.vy *= .85;
        if (e.pat === 'spiral') { e.spin += dt * (P2 ? 1.6 : 1.2); const arms = P2 ? 6 : 4; if (e.pt > e.n * .13) { for (let k = 0; k < arms; k++) eshot(e.x, e.y, e.spin + k * TAU / arms, 62, {r: 3}); e.n++; if (e.n % 3 === 0) AU.play('enemyShot'); } if (e.pt > 3) endPat(e, 1); }
        else if (e.pat === 'beams') {
          if (e.n === 0) { e.n = 1; const k = P2 ? 5 : 3; for (let i = 0; i < k; i++) { const a = toP + (i - (k - 1) / 2) * (P2 ? .5 : .62); fx.push({k: 'tele', x: e.x, y: e.y, a, len: 420, w: 10, t: 0, life: 1.0, beam: true}); } AU.play('charge'); }
          if (e.pt > 1.0 && e.n === 1) { e.n = 2; AU.play('beam'); shake(6); for (const f of fx) if (f.k === 'tele' && f.beam && f.t >= f.life - .05) fx.push({k: 'beam', x: f.x, y: f.y, a: f.a, len: f.len, w: 9, t: 0, life: .45}); }
          if (e.pt > 1.8) endPat(e, 1.1);
        } else if (e.pat === 'slam') {
          if (e.n === 0) { e.n = 1; fx.push({k: 'warn', x: e.x, y: e.y, r: 46, t: 0, life: .8}); AU.play('charge'); }
          if (e.pt > .8 && e.n === 1) { e.n = 2; shake(10); AU.play('boom'); ring(e.x, e.y, 4, 50, .35, '#ff4ab0', 3); if (dP < 46 + p.r) hurtPlayer(1, e.x, e.y); const N = 30, gap = toP + Math.PI + (rnd() - .5); for (let i = 0; i < N; i++) { const a = i / N * TAU; if (Math.abs(BG.angDiff(a, gap)) < .38) continue; eshot(e.x, e.y, a, 58, {r: 4, big: true}); } }
          if (e.pt > 1.6) endPat(e, 1);
        } else if (e.pat === 'mitosis') { if (e.n === 0) { e.n = 1; AU.play('skillR'); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .4; spawns.push({id: i % 2 ? 'vesi' : 'slime', elite: false, x: e.x + Math.cos(a) * 50, y: e.y + Math.sin(a) * 50, t: .8, safe: true}); } } if (e.pt > 1.2) endPat(e, 1.4); }
        else if (e.pat === 'fan') { if (e.pt > e.n * .35 && e.n < 3) { for (let i = -2; i <= 2; i++) eshot(e.x, e.y, toP + i * .2, 95); AU.play('enemyShot'); e.n++; } if (e.pt > 1.3) endPat(e, .9); }
      }
    }
    // 접촉 피해
    if (dP < e.r + p.r - 2 && !e.hide && !(e.z > 6)) hurtPlayer(R.hard && e.phase === 2 ? 2 : 1, e.x, e.y);
  }
  function endPat(e, rest) { e.pat = null; e.t = rest; }

  // ───────── 적 AI ─────────
  function enemyUpdate(e, dt) {
    const R = G.R, p = R.p, m = R.map, dx = p.x - e.x, dy = p.y - e.y, dP = Math.hypot(dx, dy), toP = Math.atan2(dy, dx);
    e.look = toP; e.t -= dt * R.dif.agg; e.st_t += dt;
    const sp = e.spd * (e.slow > 0 ? .55 : 1);
    let mx = 0, my = 0;
    const chase = () => { if (dP < 40 || WD.los(m, e.x, e.y, p.x, p.y)) { mx = dx / (dP || 1); my = dy / (dP || 1); } else { const f = WD.flowDir(m, e.x, e.y); if (f) { mx = f.x; my = f.y; } } };
    switch (e.d.ai) {
      case 'chase': case 'split': chase(); if (e.d.ai === 'chase') { mx += Math.sin(G.time * 3 + e.uid) * .25; my += Math.cos(G.time * 2.6 + e.uid) * .25; } break;
      case 'charger':
        if (e.st === 'move') { chase(); if (dP < 95 && e.t <= 0 && WD.los(m, e.x, e.y, p.x, p.y)) { e.st = 'aim'; e.st_t = 0; e.ca = toP; fx.push({k: 'tele', x: e.x, y: e.y, a: e.ca, len: 110, w: e.r * 1.2, t: 0, life: .55, follow: e}); AU.play('charge'); } }
        else if (e.st === 'aim') { e.ca = toP; if (e.st_t > .55) { e.st = 'dash'; e.st_t = 0; } }
        else if (e.st === 'dash') { const cs = e.d.chargeSpd || 4.6; mx = Math.cos(e.ca) * cs; my = Math.sin(e.ca) * cs; if (e.st_t > .45 || e.wallHit) { e.st = 'rest'; e.st_t = 0; } }
        else if (e.st === 'rest') { if (e.st_t > .8) { e.st = 'move'; e.t = 1 + rnd(); } }
        break;
      case 'exploder':
        if (e.st === 'move') { chase(); if (dP < 24) { e.st = 'fuse'; e.st_t = 0; AU.play('charge'); } }
        else if (e.st === 'fuse') { if (e.st_t > .65) { e.dead = true; explodeEnemy(e); burst(e.x, e.y, 6, '#ecd868'); } }
        break;
      case 'ranged':
        if (e.st === 'guard') { if (e.st_t > 1.1) { e.st = 'move'; e.st_t = 0; } break; }
        if (dP > 115 || !WD.los(m, e.x, e.y, p.x, p.y)) chase(); else if (dP < 75) { mx = -dx / dP; my = -dy / dP; } else { mx = -dy / dP * .5; my = dx / dP * .5; }
        if (e.t <= 0 && dP < 160 && WD.los(m, e.x, e.y, p.x, p.y)) {
          e.n = (e.n || 0) + 1; e.atkT = .3;
          for (let i = -1; i <= 1; i++) eshot(e.x, e.y, toP + i * .2, 82 + (e.elite ? 15 : 0));
          AU.play('enemyShot'); e.t = 2.3; e.st = 'guard'; e.st_t = 0;
        }
        break;
      case 'summoner':
        if (dP < 90) { mx = -dx / dP; my = -dy / dP; } else if (dP > 150) chase(); else { mx = Math.cos(G.time + e.uid); my = Math.sin(G.time * .8 + e.uid); }
        if (e.t <= 0) { e.t = 4.2; e.atkT = .4; if (enemies.length < 22) { AU.play('charge'); for (let i = 0; i < 2; i++) { const a = rnd() * TAU; spawns.push({id: e.d.spawn || 'mbac', elite: false, x: e.x + Math.cos(a) * 16, y: e.y + Math.sin(a) * 16, t: .5, safe: true}); } } }
        break;
      default: { const f = BG.ENEMYAI && BG.ENEMYAI[e.d.ai]; if (f) { const v = f(e, dt, mkK(e)); mx = v[0]; my = v[1]; } }
    }
    const l = Math.hypot(mx, my); if (l > 1.2 && e.st !== 'dash') { mx /= l; my /= l; }
    if (e.st === 'fuse' || e.st === 'aim' || e.st === 'guard' && e.d.ai === 'ranged') { mx *= 0; my *= 0; }
    e.vx = BG.lerp(e.vx, mx * sp, .2); e.vy = BG.lerp(e.vy, my * sp, .2);
    if (e.atkT > 0) e.atkT -= dt;
    if (e.d.dmg > 0 && dP < e.r + p.r - 1 && e.st !== 'fuse' && e.st !== 'fade') hurtPlayer(e.d.dmg + (e.elite && R.dif.hit2 ? 1 : 0), e.x, e.y);
  }
  function animOf(e) {
    if (e.boss) return e.pat ? 'atk' : 'walk';
    const id = e.spr.split('@')[0];
    if (e.st === 'fuse' && SPR.has(id, 'fuse')) return 'fuse';
    if ((e.st === 'aim' || e.st === 'dash') && SPR.has(id, 'charge')) return 'charge';
    if (e.st === 'appear' && SPR.has(id, 'atk')) return 'atk';
    if (e.st === 'guard' && SPR.has(id, 'guard')) return 'guard';
    if (e.atkT > 0 && SPR.has(id, 'atk')) return 'atk';
    return 'walk';
  }

  // ───────── 플레이어 ─────────
  function aimInfo() {
    const R = G.R, p = R.p, st = R.st;
    // 우선순위: 마우스 누름 > 게임패드 > 공격 버튼/자동 조준
    if (IN.mouseDown && !IN.usingTouch) { const wx = IN.mx + G.cam.x, wy = IN.my + G.cam.y; return {a: Math.atan2(wy - p.y, wx - p.x), fire: true, manual: true}; }
    if (IN.padAim !== null && IN.padAim !== undefined) return {a: IN.padAim, fire: IN.padAttack};
    const wantAuto = Save.data.set.auto || IN.touchAttack || IN.keys.attack || IN.padAttack;
    const t = nearestEnemy(p.x, p.y, st.range * 1.05, null, true);
    if (t) {
      // 이동 예측 조준(살짝)
      const tt = Math.hypot(t.x - p.x, t.y - p.y) / st.shotSpd;
      return {a: Math.atan2(t.y + t.vy * tt * .6 - p.y, t.x + t.vx * tt * .6 - p.x), fire: wantAuto, target: t};
    }
    if (IN.touchAttack || IN.keys.attack) return {a: p.face, fire: true};
    if (IN.mouseOn && IN.mouseMoved > 0 && !IN.usingTouch) { const wx = IN.mx + G.cam.x, wy = IN.my + G.cam.y; return {a: Math.atan2(wy - p.y, wx - p.x), fire: false}; }
    return {a: p.face, fire: false};
  }
  function fire(a, src = 'p', ox, oy, dmgMul = 1) {
    const R = G.R, st = R.st, p = R.p, n = st.shots, spread = .16;
    let pierceAdd = 0; if (src === 'p' && R.crReady) { R.crReady = false; dmgMul *= 3; burst(p.x, p.y, 8, '#ffe070', 50, .3); }
    if (R.over > 0 && (src === 'p' || src === 'clone')) pierceAdd = 1 + R.sk.r;
    const x = ox !== undefined ? ox : p.x, y = oy !== undefined ? oy : p.y - 2;
    for (let i = 0; i < n; i++) {
      const aa = a + (i - (n - 1) / 2) * spread;
      pbul.get({x: x + Math.cos(aa) * 6, y: y + Math.sin(aa) * 6, vx: Math.cos(aa) * st.shotSpd, vy: Math.sin(aa) * st.shotSpd, r: 2.5 * st.size, dmg: st.dmg * dmgMul, pierce: st.pierce + pierceAdd, life: st.range / st.shotSpd, src, hit: [], col: R.over > 0 ? 1 : 0, mut: 0, mark: 0, zapN: 0});
    }
    if (src === 'p') { AU.play('shot'); p.atkT = .14; part(x + Math.cos(a) * 8, y + Math.sin(a) * 8, Math.cos(a) * 30, Math.sin(a) * 30, '#c6f8ff', .12, 2); }
  }
  function useQ() {
    const R = G.R, p = R.p, lv = R.sk.q; if (R.cd.q > 0) return AU.play('deny');
    R.cd.q = 6 * (1 - R.st.cdr);
    { const SK = skOf(R); if (SK && SK.q) { R.cd.q = (SK.cdQ || 6) * (1 - R.st.cdr); SK.q(kit(), lv); p.atkT = .2; return; } }
    if (R.char.id === 'mito') { const N = 12 + lv * 4, dm = R.st.dmg * 1.2 * R.st.skill * (1 + lv * .3); for (let i = 0; i < N; i++) { const a = i / N * TAU; pbul.get({x: p.x, y: p.y - 2, vx: Math.cos(a) * 200, vy: Math.sin(a) * 200, r: 3, dmg: dm, pierce: 1, life: .6, src: 'p', hit: [], col: 2, mut: 0, mark: 0, zapN: 0}); } AU.play('skillQ'); shake(5); ring(p.x, p.y, 4, 40, .3, '#ffb040', 3); burst(p.x, p.y, 20, ['#ffb040', '#fff0a0'], 90); return; } const r = 52 * (1 + lv * .2), dmg = 2.6 * R.st.skill * (1 + lv * .4) * Math.max(1, R.st.dmg * .7);
    AU.play('skillQ'); shake(5); ring(p.x, p.y, 4, r, .35, '#9ff3ff', 3); ring(p.x, p.y, 2, r * .7, .3, '#4fc6e4', 2);
    for (const e of enemies) if (!e.dead && e.appear <= 0 && Math.hypot(e.x - p.x, e.y - p.y) < r + e.r) { const a = Math.atan2(e.y - p.y, e.x - p.x); hurtEnemy(e, dmg, {kx: Math.cos(a), ky: Math.sin(a), knock: 220, status: false}); }
    for (const b of ebul.live) if (Math.hypot(b.x - p.x, b.y - p.y) < r) { b.dead = true; burst(b.x, b.y, 2, '#9ff3ff', 20, .2); }
  }
  function useE(a) {
    const R = G.R, p = R.p, lv = R.sk.e; if (R.cd.e > 0) return AU.play('deny');
    R.cd.e = 9 * (1 - R.st.cdr);
    { const SK = skOf(R); if (SK && SK.e) { R.cd.e = (SK.cdE || 9) * (1 - R.st.cdr); SK.e(kit(), lv, a); p.atkT = .2; return; } }
    if (R.char.id === 'mito') { R.cd.e = 8 * (1 - R.st.cdr); R.flame = {t: .9, lv, tick: 0}; AU.play('skillE'); return; }
    const t = nearestEnemy(p.x, p.y, 130, null, true);
    let tx, ty; if (t) { tx = t.x; ty = t.y; } else { tx = p.x + Math.cos(a) * 80; ty = p.y + Math.sin(a) * 80; }
    fx.push({k: 'bomb', sx: p.x, sy: p.y, x: tx, y: ty, t: 0, life: .45, lv});
    AU.play('skillE');
  }
  function useR() {
    const R = G.R, p = R.p; if (R.charge < 1 || R.clone || R.over > 0) return AU.play('deny');
    { const SK = skOf(R); if (SK && SK.r) { if (SK.r(kit(), R.sk.r) === false) return AU.play('deny'); R.charge = 0; ach('clone'); return; } }
    if (R.char.id === 'mito') { if (R.over > 0) return AU.play('deny'); R.charge = 0; R.over = 7 + R.sk.r * 2; AU.play('skillR'); ring(p.x, p.y, 4, 46, .5, '#ffe070', 3); burst(p.x, p.y, 24, ['#ffe070', '#ffb040', '#ffffff'], 80); ach('clone'); return; }
    R.charge = 0; R.clone = {x: p.x + 12, y: p.y, t: 9 + R.sk.r * 3 + (R.flags.cloneUp ? 4 : 0), ft: 0, af: 0, twin: !!R.flags.syn_network};
    AU.play('skillR'); ring(p.x, p.y, 4, 40, .5, '#de6e9e', 3); burst(p.x, p.y, 24, ['#de6e9e', '#9ff3ff', '#ffffff'], 80);
    ach('clone');
  }
  function doDash() {
    const R = G.R, p = R.p; if (R.cd.dash > 0 || p.dash > 0) return;
    let dx = IN.move.x, dy = IN.move.y; if (!dx && !dy) { dx = Math.cos(p.face); dy = Math.sin(p.face); }
    const l = Math.hypot(dx, dy); p.dx = dx / l; p.dy = dy / l; p.dash = .17; p.inv = Math.max(p.inv, .3); R.cd.dash = R.st.dashCd; R.dashes++;
    AU.play('dash'); burst(p.x, p.y, 8, '#9ff3ff', 40, .3); if (R.flags.creatine) R.crReady = true;
    if (R.dashes >= 50) ach('dash50');
  }
  function playerUpdate(dt) {
    const R = G.R, p = R.p, st = R.st, m = R.map;
    for (const k of ['q', 'e', 'dash', 'fire']) if (R.cd[k] > 0) R.cd[k] -= dt;
    if (p.inv > 0) p.inv -= dt; if (p.hurtT > 0) p.hurtT -= dt; if (p.atkT > 0) p.atkT -= dt;
    if (IN.take('dash')) doDash();
    const ai = aimInfo();
    if (IN.take('q')) useQ();
    if (IN.take('e')) useE(ai.a);
    if (IN.take('r')) useR();
    // 이동
    if (p.dash > 0) {
      p.dash -= dt; p.vx = p.dx * 240; p.vy = p.dy * 240;
      if (((G.time * 60) | 0) % 2 === 0) ghosts.push({x: p.x, y: p.y, t: .25, f: Math.floor(p.af)});
      if (R.flags.syn_osmorun && ((G.time * 60) | 0) % 3 === 0) fx.push({k: 'pool', x: p.x, y: p.y, r: 9, t: 0, life: 2, dps: st.dmg * 1.2, col: '#5ab0c8'});
    } else {
      const tx = IN.move.x * st.spd, ty = IN.move.y * st.spd;
      p.vx = BG.lerp(p.vx, tx, .28); p.vy = BG.lerp(p.vy, ty, .28);
    }
    p.x += p.vx * dt; p.y += p.vy * dt; WD.collide(m, p, p.r);
    const moving = Math.hypot(IN.move.x, IN.move.y) > .1;
    if (moving) p.face = Math.atan2(IN.move.y, IN.move.x);
    p.aim = ai.fire || ai.manual || ai.target ? ai.a : p.face;
    // 공격
    if (ai.fire && R.cd.fire <= 0 && p.dash <= 0) { fire(ai.a); R.cd.fire = 1 / (st.rate * (R.over > 0 ? 2 : 1)); }
    // 애니메이션
    p.anim = p.dash > 0 ? 'dash' : p.hurtT > 0 ? 'hit' : p.atkT > 0 ? 'atk' : moving ? 'walk' : 'idle';
    p.af += dt * (p.anim === 'walk' ? 9 : 5);
    // 부가 효과
    const F = R.flags;
    if (F.shield) { if (!R.shield) { R.shieldT -= dt; if (R.shieldT <= 0) { R.shield = true; AU.play('shield'); } } }
    if (F.ring) { R.ringT -= dt; if (R.ringT <= 0) { R.ringT = F.syn_inflame ? 2.5 : 4; const rr = F.syn_target ? 60 : 42; ring(p.x, p.y, 4, rr, .4, '#ff6a3a', 2); for (const e of enemies) if (!e.dead && Math.hypot(e.x - p.x, e.y - p.y) < rr + e.r) hurtEnemy(e, 1.4 * st.skill * Math.max(1, st.dmg * .8), {noCrit: true, chain: false, col: '#ff9a6a'}); } }
    if (F.orbit) { p.orbA += dt * 3.2; const n = F.syn_spindle ? 4 : 2; for (let i = 0; i < n; i++) { const a = p.orbA + i * TAU / n, ox = p.x + Math.cos(a) * 24, oy = p.y + Math.sin(a) * 24; for (const e of enemies) if (!e.dead && e.appear <= 0 && e.orbCd <= 0 && Math.hypot(e.x - ox, e.y - oy) < e.r + 4) { e.orbCd = .35; hurtEnemy(e, st.dmg * .7, {noCrit: true, chain: false, col: '#9ff0c0', kx: Math.cos(a), ky: Math.sin(a), knock: 40}); } for (const b of ebul.live) if (!b.big && Math.hypot(b.x - ox, b.y - oy) < 5) b.dead = true; } }
    if (F.pet) { R.pets = R.pets || []; const n = F.syn_lysogen ? 2 : 1; while (R.pets.length < n) R.pets.push({x: p.x, y: p.y, ft: 0, af: 0}); R.pets.forEach((pt, i) => { const a = G.time * 1.3 + i * Math.PI, tx = p.x + Math.cos(a) * 18, ty = p.y - 10 + Math.sin(a) * 6; pt.x = BG.lerp(pt.x, tx, .08); pt.y = BG.lerp(pt.y, ty, .08); pt.af += dt * 6; pt.ft -= dt; if (pt.ft <= 0) { const t = nearestEnemy(pt.x, pt.y, 110, null, true); if (t) { pt.ft = 1.1; const a2 = Math.atan2(t.y - pt.y, t.x - pt.x); pbul.get({x: pt.x, y: pt.y, vx: Math.cos(a2) * 170, vy: Math.sin(a2) * 170, r: 2, dmg: st.dmg * .6, pierce: 0, life: .8, src: 'pet', hit: []}); } } }); }
    if (R.over > 0) { R.over -= dt; if (rnd() < .3) part(p.x + (rnd() - .5) * 14, p.y, 0, -30, '#ffe070', .4); }
    if (R.flame) {
      const fl = R.flame; fl.t -= dt; fl.tick -= dt; const rng = 58 * (1 + fl.lv * .2), a0 = p.aim;
      for (let i = 0; i < 3; i++) { const a = a0 + (rnd() - .5) * .9, s = 90 + rnd() * 80; part(p.x + Math.cos(a) * 8, p.y - 2 + Math.sin(a) * 8, Math.cos(a) * s, Math.sin(a) * s, BG.pick(['#ff6a2a', '#ffb040', '#fff0a0']), .35, 2, 0, .9); }
      if (fl.tick <= 0) { fl.tick = .09; for (const e of enemies) { if (e.dead || e.appear > 0) continue; const d = Math.hypot(e.x - p.x, e.y - p.y); if (d < rng + e.r && Math.abs(BG.angDiff(a0, Math.atan2(e.y - p.y, e.x - p.x))) < .55) { e.burn = Math.max(e.burn || 0, 2.5 + fl.lv); hurtEnemy(e, .5 * st.skill * Math.max(1, st.dmg * .6), {noCrit: true, chain: false, status: false, col: '#ffb040'}); } } for (const b of ebul.live) if (!b.big && Math.hypot(b.x - p.x, b.y - p.y) < rng && Math.abs(BG.angDiff(a0, Math.atan2(b.y - p.y, b.x - p.x))) < .55) b.dead = true; }
      if (fl.t <= 0) R.flame = null;
    }
    if (F.aura) { R.auraT = (R.auraT || 0) - dt; if (R.auraT <= 0) { R.auraT = .5; const ar = F.syn_heat ? 46 : 32; for (const e of enemies) if (!e.dead && e.appear <= 0 && Math.hypot(e.x - p.x, e.y - p.y) < ar + e.r) { e.burn = Math.max(e.burn || 0, 1.5); } if (rnd() < .5) ring(p.x, p.y, ar * .6, ar, .4, '#ff6a2a', 1); } }
    { const SK = skOf(R); if (SK && SK.tick) SK.tick(dt, kit()); }
    { const L = ifx(R, 'tick'); if (L.length) { const K = kit(); for (const [h, n] of L) h.tick(dt, K, n); } }
    // 분신
    const C = R.clone;
    if (C) {
      C.t -= dt; C.af += dt * 8; const ta = G.time * 2; C.x = BG.lerp(C.x, p.x + Math.cos(ta) * 16, .1); C.y = BG.lerp(C.y, p.y + Math.sin(ta) * 10, .1);
      C.ft -= dt; if (C.ft <= 0) { const t = nearestEnemy(C.x, C.y, st.range, null, true); if (t) { C.ft = 1 / (st.rate * 1.1); fire(Math.atan2(t.y - C.y, t.x - C.x), 'clone', C.x, C.y, .7 + R.sk.r * .15); if (C.twin) fire(Math.atan2(t.y - (2 * p.y - C.y), t.x - (2 * p.x - C.x)), 'clone', 2 * p.x - C.x, 2 * p.y - C.y, .7 + R.sk.r * .15); } }
      if (C.t <= 0) { burst(C.x, C.y, 16, ['#de6e9e', '#9ff3ff'], 50); R.clone = null; }
    }
  }

  // ───────── 한 틱 ─────────
  function step(dt) {
    const R = G.R, p = R.p, m = R.map, z = R.zone;
    G.time += dt; R.time += dt; z.t += dt;
    IN.poll();
    if (IN.take('pause')) { BG.UI.pause(); return; }
    if (IN.take('interact') && G.promptAct) { G.promptAct(); }
    playerUpdate(dt);
    // 길찾기 갱신
    if (((G.time * 60) | 0) % 15 === 0) WD.flow(m, p.x, p.y);
    // 웨이브
    if (z.waves.length && !z.cleared) {
      const alive = enemies.filter(e => !e.dead).length + spawns.length;
      z.waveT -= dt;
      if (z.wave < z.waves.length && (z.waveT <= 0 && (alive <= 2 || z.waveT < -14))) {
        for (const s of z.waves[z.wave]) queueSpawn(s.id, s.elite);
        z.wave++; z.waveT = 1.5;
        if (z.wave > 1) BG.UI.toast('세포 반응 ' + z.wave + '/' + z.waves.length, 'wave');
      }
      if (z.wave >= z.waves.length && alive === 0) clearZone();
    }
    if (z.bossIntro > 0) { z.bossIntro -= dt; if (z.bossIntro <= 0) spawnBoss(pickBoss(z.type === 'boss' ? 'boss' : 'midboss')); }
    // 소환 예고
    for (const s of spawns) { s.t -= dt; if (s.t <= 0) { if (!s.safe || !WD.solidAt(m, s.x, s.y)) { const e = spawnEnemy(s.id, s.x, s.y, s.elite); burst(s.x, s.y, 8, s.elite ? '#ffb040' : '#b080ff', 40, .3); } s.done = true; } }
    spawns = spawns.filter(s => !s.done);
    // 적
    for (const e of enemies) {
      if (e.dead) continue;
      if (e.appear > 0) { e.appear -= dt; continue; }
      if (e.flash > 0) e.flash -= dt; if (e.slow > 0) e.slow -= dt; if (e.orbCd > 0) e.orbCd -= dt;
      if (e.acid > 0) { e.acid -= dt; e.dotT = (e.dotT || 0) + dt; }
      if (e.poison > 0) { e.poison -= dt; e.dotT = (e.dotT || 0) + dt; }
      if (e.burn > 0) { e.burn -= dt; e.dotT = (e.dotT || 0) + dt; }
      if ((e.acid > 0 || e.poison > 0 || e.burn > 0) && e.dotT >= .5) { e.dotT = 0; const dd = (e.acid > 0 ? .35 : 0) + (e.poison > 0 ? .3 : 0) + (e.burn > 0 ? (R.flags.syn_heat ? .8 : .4) : 0); hurtEnemy(e, dd * Math.max(1, R.st.dmg), {noCrit: true, status: false, chain: false, col: '#9dff6a'}); if (e.dead) continue; }
      if (e.boss) bossUpdate(e, dt); else enemyUpdate(e, dt);
      if (e.d.spd === 0 && !e.boss) { e.vx = e.vy = 0; e.kx = e.ky = 0; }
      e.af += dt * 7;
    }
    // 서로 밀어내기
    for (let i = 0; i < enemies.length; i++) { const a = enemies[i]; if (a.dead || a.appear > 0) continue;
      for (let j = i + 1; j < enemies.length; j++) { const b = enemies[j]; if (b.dead || b.appear > 0) continue;
        const dx = b.x - a.x, dy = b.y - a.y, rr = a.r + b.r; if (Math.abs(dx) > rr || Math.abs(dy) > rr) continue; const d = Math.hypot(dx, dy) || .01;
        if (d < rr) { const push = (rr - d) * .5, wa = a.boss ? 0 : b.boss ? 1 : .5, nx = dx / d, ny = dy / d; a.x -= nx * push * (a.boss ? 0 : b.boss ? 2 : 1); a.y -= ny * push * (a.boss ? 0 : b.boss ? 2 : 1); b.x += nx * push * (b.boss ? 0 : a.boss ? 2 : 1); b.y += ny * push * (b.boss ? 0 : a.boss ? 2 : 1); void wa; } } }
    for (const e of enemies) {
      if (e.dead || e.appear > 0) continue;
      e.x += (e.vx + e.kx) * dt; e.y += (e.vy + e.ky) * dt; e.kx *= .86; e.ky *= .86;
      e.wallHit = WD.collide(m, e, Math.min(e.r, 12));
    }
    enemies = enemies.filter(e => !e.dead);
    // 플레이어 탄
    for (const b of pbul.live) {
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      if (b.life <= 0) { b.dead = true; continue; }
      if (WD.solidAt(m, b.x, b.y)) { b.dead = true; burst(b.x, b.y, 3, '#9ff3ff', 30, .2); continue; }
      for (const e of enemies) {
        if (e.dead || e.appear > 0 || e.hide || e.z > 10 || b.hit.includes(e.uid)) continue;
        if (Math.abs(e.x - b.x) > e.r + b.r + 2 || Math.abs(e.y - b.y) > e.r + b.r + 2) continue;
        if (Math.hypot(e.x - b.x, e.y - b.y) < e.r + b.r) {
          const l = Math.hypot(b.vx, b.vy) || 1;
          hurtEnemy(e, b.dmg, {kx: b.vx / l, ky: b.vy / l, col: b.src === 'clone' ? '#ffb0d8' : '#ffffff'});
          burst(b.x, b.y, 3, '#c6f8ff', 30, .15);
          if (BG.onBulletHit) for (const f of BG.onBulletHit) f(b, e);
          b.hit.push(e.uid); if (b.pierce-- <= 0) { b.dead = true; break; }
        }
      }
    }
    pbul.sweep();
    // 적 탄
    for (const b of ebul.live) {
      if (b.fn) { b.ft += dt; b.fn(b, dt, p, eshot); if (b.dead) continue; }
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      if (b.fuse) { b.ft += dt; if (b.ft >= b.fuse) { b.dead = true; for (let i = 0; i < b.fuseN; i++) eshot(b.x, b.y, i / b.fuseN * TAU, 70); burst(b.x, b.y, 10, '#ff8ac0', 60, .3); AU.play('enemyShot'); continue; } }
      if (b.life <= 0 || (!b.ghost && WD.solidAt(m, b.x, b.y))) { b.dead = true; burst(b.x, b.y, 2, '#ff8ac0', 20, .15); continue; }
      if (Math.hypot(p.x - b.x, p.y - b.y) < b.r + p.r - 1.5) { if (p.inv <= 0) { b.dead = true; hurtPlayer(1, b.x - b.vx, b.y - b.vy); } }
    }
    ebul.sweep();
    // 효과
    const FXK = BG.FXK || {}, FXC = {R, p, hurt: hurtPlayer, eshot, burst, ring, shake, play: AU.play, part, enemies, collideP: r => WD.collide(m, p, r || 4), solid: (x, y) => WD.solidAt(m, x, y)};
    for (const f of fx) {
      f.t += dt;
      { const X = FXK[f.k]; if (X && X.up) X.up(f, dt, FXC); }
      if (f.k === 'tele' && f.follow) { f.x = f.follow.x; f.y = f.follow.y; f.a = f.follow.ca; if (f.follow.dead) f.t = f.life; }
      if (f.k === 'beam') { const ca = Math.cos(f.a), sa = Math.sin(f.a), px = p.x - f.x, py = p.y - f.y, along = px * ca + py * sa, perp = Math.abs(-px * sa + py * ca); if (along > 0 && along < f.len && perp < f.w / 2 + p.r - 1) hurtPlayer(1, p.x - ca * 5, p.y - sa * 5); }
      if (f.k === 'bomb' && f.t >= f.life && !f.done) { f.done = true; const lv = f.lv, r = 30 * (1 + lv * .2); explodeAt(f.x, f.y, r, 3.2 * R.st.skill * (1 + lv * .35) * Math.max(1, R.st.dmg * .7), '#9dff6a'); fx.push({k: 'pool', x: f.x, y: f.y, r: r * .8, t: 0, life: 3 + lv, dps: 1.2 * R.st.skill * (1 + lv * .5), col: '#9dff6a'}); }
      if (f.k === 'warn' && f.strike && !f.done && f.t >= f.life) { f.done = true; ring(f.x, f.y, 2, f.r, .3, '#ffb040', 2); burst(f.x, f.y, 10, ['#ffb040', '#ffffff'], 70, .3); AU.play('hit'); if (Math.hypot(p.x - f.x, p.y - f.y) < f.r + p.r) hurtPlayer(1, f.x, f.y); }
      if (f.k === 'epool' && !R.flags.sod && E2(p.x - f.x, p.y - f.y, f.r, f.r * .6) < 1) hurtPlayer(1);
      if (f.k === 'pool') { f.tick = (f.tick || 0) + dt; if (f.tick > .4) { f.tick = 0; for (const e of enemies) if (!e.dead && e.appear <= 0 && Math.hypot(e.x - f.x, e.y - f.y) < f.r + e.r) hurtEnemy(e, f.dps * .4, {noCrit: true, chain: false, status: false, col: '#9dff6a'}); } }
    }
    fx = fx.filter(f => f.t < f.life);
    // 줍기
    for (const k of picks.live) {
      k.t += dt; const d = Math.hypot(p.x - k.x, p.y - k.y);
      if (k.t > .35 && (d < R.st.magnet || k.mag)) { k.mag = true; const a = Math.atan2(p.y - k.y, p.x - k.x), s = 60 + k.t * 120; k.vx = BG.lerp(k.vx, Math.cos(a) * s, .2); k.vy = BG.lerp(k.vy, Math.sin(a) * s, .2); }
      else { k.vx *= .9; k.vy *= .9; }
      if (k.k === 'heart' && R.p.hp >= R.st.maxHp) { k.mag = false; }
      k.x += k.vx * dt; k.y += k.vy * dt; WD.collide(m, k, 2);
      if (d < 8 && k.t > .2) {
        if (k.k === 'xp' || k.k === 'xpBig') { gainXP(k.v); AU.play('xp'); k.dead = true; }
        else if (k.k === 'coin') { R.coins++; AU.play('pick'); k.dead = true; if (R.coins >= 60) ach('rich'); }
        else if (k.k === 'heart' && p.hp < R.st.maxHp) { healP(1); k.dead = true; }
      }
    }
    picks.sweep();
    // 구조물
    G.promptAct = null; let prompt = null;
    for (const o of props) {
      const d = Math.hypot(p.x - o.x, p.y - o.y);
      if (o.k === 'vent') {
        o.t -= dt;
        if (o.t <= 0) { if (o.st === 'idle') { o.st = 'warn'; o.t = .8; } else if (o.st === 'warn') { o.st = 'fire'; o.t = .5; o.hitP = false; AU.play('boom'); ring(o.x, o.y, 2, 16, .3, '#ff9a2a', 2); for (const e of enemies) if (!e.dead && !e.boss && Math.hypot(e.x - o.x, e.y - o.y) < 16 + e.r) hurtEnemy(e, 2, {noCrit: true, chain: false, status: false, col: '#ff9a2a'}); } else { o.st = 'idle'; o.t = 2.4 + rnd() * 2; } }
        if (o.st === 'fire') { for (let i = 0; i < 2; i++) part(o.x + (rnd() - .5) * 10, o.y, (rnd() - .5) * 20, -60 - rnd() * 60, BG.pick(['#ff6a2a', '#ffb040', '#fff0a0']), .5, 2); if (!o.hitP && !R.flags.sod && d < 14 + p.r) { o.hitP = true; hurtPlayer(1, o.x, o.y); } }
        continue;
      }
      if (o.k === 'chest' && !o.open && d < 14) { o.open = true; AU.play('pick'); burst(o.x, o.y, 20, ['#ffe070', '#9ff3ff'], 60); BG.UI.chooseItems(rollItems(3, o.rare), '보물 상자', '세 가지 중 하나를 고르세요'); }
      if (o.k === 'altar' && !o.used && d < 20) { o.used = true; BG.UI.event(pickEvent()); }
      if (o.k === 'pool' && !o.used && d < 18) { o.used = true; const before = p.hp; p.hp = R.st.maxHp; AU.play('level'); ring(o.x, o.y, 4, 40, .6, '#ff8ab8', 3); burst(p.x, p.y, 30, ['#ff8ab8', '#ffffff'], 60); BG.UI.toast(before < p.hp ? '체력이 모두 회복되었다' : '이미 건강하다 — 막이 단단해졌다 (최대 체력 +1)', 'ok'); if (before >= R.st.maxHp) { R.ups.push({m: {hp: 1}}); recalc(); p.hp = R.st.maxHp; } }
      if (o.k === 'ped' && !o.sold && d < 13) {
        const name = o.heal ? '세포 재생액 (체력 2 회복)' : D.ITEM[o.item].name;
        prompt = {text: name + ' — 단백질 ' + o.price, sub: o.heal ? '' : D.ITEM[o.item].desc, ok: R.coins >= o.price};
        G.promptAct = () => {
          if (R.coins < o.price) { AU.play('deny'); BG.UI.toast('단백질이 부족하다', 'warn'); return; }
          R.coins -= o.price; o.sold = true; if (o.heal) { healP(2); } else giveItem(o.item); burst(o.x, o.y, 14, '#ffb070', 50);
        };
      }
    }
    for (const pt of portals) {
      pt.t += dt; const d = Math.hypot(p.x - pt.x, p.y - pt.y);
      if (d < 40 && !prompt) prompt = {text: '다음: ' + D.ZONE[pt.type].name, sub: '안으로 들어가면 이동합니다', portal: true};
      if (d < 9) { nextZone(pt.type); return; }
    }
    BG.UI.prompt(prompt);
    // 연출 객체
    for (const q of parts.live) { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += q.grav * dt; q.vx *= q.drag; q.vy *= q.drag; q.life -= dt; if (q.life <= 0) q.dead = true; }
    parts.sweep();
    for (const t of texts.live) { t.y += t.vy * dt; t.vy *= .92; t.life -= dt; if (t.life <= 0) t.dead = true; }
    texts.sweep();
    for (const g of ghosts) g.t -= dt; ghosts = ghosts.filter(g => g.t > 0);
    if (R.pendingLv > 0 && G.state === 'play') { R.pendingLv--; BG.UI.levelUp(rollCards()); }
    IN.clearPressed();
  }
  function E2(x, y, rx, ry) { return (x * x) / (rx * rx) + (y * y) / (ry * ry); }
  function gainXP(v) {
    const R = G.R; R.xp += v * R.st.xp;
    while (R.xp >= R.xpNeed) { R.xp -= R.xpNeed; R.level++; R.xpNeed = Math.round(6 + R.level * 3.6 + R.level * R.level * .25); R.pendingLv++; AU.play('level'); ring(R.p.x, R.p.y, 4, 34, .5, '#e8ff8a', 2); if (R.level >= 10) ach('lv10'); }
  }
  function rollItems(n, rare) {
    const R = G.R, owned = new Set(R.items), pool = availItems().filter(i => !owned.has(i.id));
    const w = pool.map(i => [i, rare ? [0, 3, 4, 3][i.r] : [0, 6, 3, 1][i.r]]);
    const out = []; while (out.length < n && w.length) { const it = BG.weighted(w); out.push({type: 'item', it}); w.splice(w.findIndex(x => x[0] === it), 1); }
    return out;
  }
  function rollCards() {
    const R = G.R, owned = new Set(R.items), out = [];
    const items = availItems().filter(i => !owned.has(i.id)).map(i => [i, [0, 6, 3, 1][i.r]]);
    const ups = D.UPGRADES.filter(u => !(u.only && u.only !== R.char.id) && !(u.skill && R.sk[u.skill] >= 3) && !(u.id === 'u_heal' && R.p.hp >= R.st.maxHp)).map(u => [u, u.skill ? 3 : 4]);
    while (out.length < 3) {
      const useItem = items.length && (rnd() < .5 || !ups.length);
      if (useItem) { const it = BG.weighted(items); items.splice(items.findIndex(x => x[0] === it), 1); out.push({type: 'item', it}); }
      else if (ups.length) { const u = BG.weighted(ups); ups.splice(ups.findIndex(x => x[0] === u), 1); out.push({type: 'up', u}); }
      else break;
    }
    return out;
  }
  function pickEvent() {
    const R = G.R, left = D.EVENTS.filter(e => !R.events.includes(e.id) && (!e.ch || e.ch === R.ch.id)); const ev = BG.pick(left.length ? left : D.EVENTS); R.events.push(ev.id); return ev;
  }
  function eventChoice(k) {
    const R = G.R, p = R.p;
    if (k === 'blood') { if (p.hp <= 1) { BG.UI.toast('체력이 너무 낮아 바칠 수 없다', 'warn'); return false; } p.hp -= 1; const c = rollItems(3, true); BG.UI.chooseItems(c, '변이 제단', '희귀 소기관 하나를 고르세요'); return 'chain'; }
    if (k === 'pay') { if (R.coins < 15) { BG.UI.toast('단백질이 부족하다', 'warn'); return false; } R.coins -= 15; const it = rollItems(1)[0]; if (it) { giveItem(it.it.id); BG.UI.toast('「' + it.it.name + '」을(를) 얻었다', 'ok'); } }
    if (k === 'atk') { R.ups.push({mul: {dmg: .2}, m: {hp: -1}}); recalc(); BG.UI.toast('공격 가닥을 받아들였다', 'ok'); }
    if (k === 'def') { R.ups.push({m: {hp: 2, spd: -.05}}); p.hp += 2; recalc(); BG.UI.toast('방어 가닥을 받아들였다', 'ok'); }
    if (k === 'leak') { R.ups.push({m: {rate: .2, hp: -1}}); recalc(); BG.UI.toast('양성자 흐름이 몸을 달군다', 'ok'); }
    if (k === 'seal') { R.ups.push({m: {hp: 1}}); p.hp += 1; recalc(); BG.UI.toast('막이 단단해졌다', 'ok'); }
    if (k === 'apop') { if (p.hp <= 1) { BG.UI.toast('체력이 너무 낮다', 'warn'); return false; } p.hp -= 1; let id = null; for (const sy of D.SYNERGIES) { if (R.syn.includes(sy.id)) continue; const miss = sy.need.filter(n => !R.items.includes(n)); if (miss.length === 1 && D.ITEM[miss[0]] && (!D.ITEM[miss[0]].ch || D.ITEM[miss[0]].ch <= R.ch.id)) { id = miss[0]; break; } } if (!id) { const c = rollItems(1, true)[0]; id = c && c.it.id; } if (id) { giveItem(id); BG.UI.toast('「' + D.ITEM[id].name + '」을(를) 얻었다', 'ok'); } }
    if (k === 'xp') { dropXP(p.x, p.y - 20, 18 + (R.step + (R.ch.diff || 0)) * 3); }
    if (k === 'gene') { R.genesBonus += 8; BG.UI.toast('유전자 조각 +8 (탐험 종료 시 지급)', 'ok'); }
    if (k === 'fight') { R.zone.cleared = false; portals = []; R.zone.waves = [[{id: 'mbac', elite: true}, {id: 'prot', elite: true}, {id: 'vesi'}, {id: 'vesi'}, {id: 'mbac'}, {id: 'mbac'}]]; R.zone.wave = 0; R.zone.waveT = .5; R.zone.type = 'elite'; }
    return true;
  }

  // ───────── 카메라 ─────────
  function clampCam() { const m = G.R.map; G.cam.x = clamp(G.cam.x, -16, m.W * T - VW + 16); G.cam.y = clamp(G.cam.y, -16, m.H * T - VH + 16); if (m.W * T < VW) G.cam.x = (m.W * T - VW) / 2; if (m.H * T < VH) G.cam.y = (m.H * T - VH) / 2; }
  function updateCam(dt) {
    const p = G.R.p, la = 18; const tx = p.x - VW / 2 + Math.cos(p.aim) * la * .5, ty = p.y - VH / 2 + Math.sin(p.aim) * la * .4;
    G.cam.x = BG.lerp(G.cam.x, tx, 1 - Math.pow(.001, dt)); G.cam.y = BG.lerp(G.cam.y, ty, 1 - Math.pow(.001, dt)); clampCam();
  }

  // ───────── 그리기 ─────────
  function makeMini(m) { const c = document.createElement('canvas'); c.width = m.W; c.height = m.H; const x = c.getContext('2d'); const img = x.createImageData(m.W, m.H); for (let i = 0; i < m.W * m.H; i++) { const f = !m.g[i]; img.data[i * 4] = f ? 70 : 0; img.data[i * 4 + 1] = f ? 50 : 0; img.data[i * 4 + 2] = f ? 110 : 0; img.data[i * 4 + 3] = f ? 200 : 0; } x.putImageData(img, 0, 0); return c; }
  function makeVignette() { const c = document.createElement('canvas'); c.width = VW; c.height = VH; const x = c.getContext('2d'); const g = x.createRadialGradient(VW / 2, VH / 2, VH * .32, VW / 2, VH / 2, VW * .62); g.addColorStop(0, 'rgba(8,2,20,0)'); g.addColorStop(1, 'rgba(8,2,20,0.72)'); x.fillStyle = g; x.fillRect(0, 0, VW, VH); return c; }
  const dust = Array.from({length: 40}, () => ({x: rnd() * VW, y: rnd() * VH, z: .3 + rnd() * .5, s: rnd() < .2 ? 2 : 1}));
  function drawSpr(img, x, y, flip) {
    const w = img.width, h = img.height;
    if (flip) { ctx.save(); ctx.translate(Math.round(x), 0); ctx.scale(-1, 1); ctx.drawImage(img, -Math.round(w / 2), Math.round(y - h / 2)); ctx.restore(); }
    else ctx.drawImage(img, Math.round(x - w / 2), Math.round(y - h / 2));
  }
  function shadow(x, y, r) { ctx.fillStyle = 'rgba(5,0,14,0.45)'; ctx.beginPath(); ctx.ellipse(Math.round(x), Math.round(y), r, r * .38, 0, 0, TAU); ctx.fill(); }
  function render() {
    const R = G.R; ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (!R || !R.map) { ctx.fillStyle = '#0b0714'; ctx.fillRect(0, 0, VW, VH); return; }
    const p = R.p, m = R.map;
    let sx = 0, sy = 0; if (G.shake > 0) { sx = (rnd() - .5) * G.shake; sy = (rnd() - .5) * G.shake; }
    const cx = Math.round(G.cam.x + sx), cy = Math.round(G.cam.y + sy);
    ctx.fillStyle = R.ch.theme.bg; ctx.fillRect(0, 0, VW, VH);
    // 먼 배경 소포(시차)
    for (const d of dust) { const x = ((d.x - G.cam.x * d.z * .3) % VW + VW) % VW, y = ((d.y - G.cam.y * d.z * .3) % VH + VH) % VH; ctx.fillStyle = d.s > 1 ? '#2a1a48' : '#1e1236'; ctx.fillRect(x | 0, y | 0, d.s, d.s); }
    ctx.drawImage(m.canvas, cx, cy, VW, VH, 0, 0, VW, VH);
    ctx.translate(-cx, -cy);
    const t = G.time;
    // 바닥 효과
    const FXK = BG.FXK || {};
    for (const f of fx) {
      const k = f.t / f.life;
      { const X = FXK[f.k]; if (X && X.floor) X.floor(ctx, f, k, t); }
      if (f.k === 'epool') { const fl = .3 + .1 * Math.sin(t * 12 + f.x); ctx.globalAlpha = fl * Math.min(1, (1 - k) * 3); ctx.fillStyle = f.col; ctx.beginPath(); ctx.ellipse(f.x, f.y, f.r, f.r * .6, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; if (rnd() < .15) part(f.x + (rnd() - .5) * f.r * 1.4, f.y + (rnd() - .5) * f.r * .7, 0, -25, '#ffb040', .4); }
      if (f.k === 'pool') { ctx.globalAlpha = .35 * (1 - k * .6); ctx.fillStyle = f.col; ctx.beginPath(); ctx.ellipse(f.x, f.y, f.r, f.r * .6, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; if (rnd() < .2) part(f.x + (rnd() - .5) * f.r * 1.4, f.y + (rnd() - .5) * f.r * .8, 0, -12, f.col, .5); }
      if (f.k === 'tele') { const blink = ((t * 14) | 0) % 2; ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.a); ctx.globalAlpha = .18 + k * .3; ctx.fillStyle = f.beam ? '#ff2a6a' : '#ff6a3a'; ctx.fillRect(0, -f.w / 2, f.len, f.w); ctx.globalAlpha = blink ? .9 : .5; ctx.fillRect(0, -.5, f.len * Math.min(1, k * 1.4), 1); ctx.restore(); ctx.globalAlpha = 1; }
      if (f.k === 'warn') { ctx.globalAlpha = .2 + .25 * k; ctx.fillStyle = '#ff2a6a'; ctx.beginPath(); ctx.ellipse(f.x, f.y, f.r * k, f.r * k * .6, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = .7; ctx.strokeStyle = '#ff6a9a'; ctx.beginPath(); ctx.ellipse(f.x, f.y, f.r, f.r * .6, 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
    }
    // 소환 예고
    for (const s of spawns) { const k = 1 - s.t / .9, r = 3 + k * 7; ctx.globalAlpha = .5 + .5 * Math.sin(t * 20); ctx.strokeStyle = s.elite ? '#ffb040' : '#b080ff'; ctx.beginPath(); ctx.ellipse(s.x, s.y + 4, r, r * .5, 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
    // 문
    for (const pt of portals) {
      const Z = D.ZONE[pt.type], pulse = Math.sin(pt.t * 4);
      ctx.globalAlpha = .35; ctx.fillStyle = Z.color; ctx.beginPath(); ctx.ellipse(pt.x, pt.y + 2, 14 + pulse, 7 + pulse * .5, 0, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1; ctx.strokeStyle = Z.color; ctx.lineWidth = 1; for (let i = 0; i < 3; i++) { const rr = ((pt.t * 10 + i * 5) % 15); ctx.globalAlpha = 1 - rr / 15; ctx.beginPath(); ctx.ellipse(pt.x, pt.y + 2, rr, rr * .5, 0, 0, TAU); ctx.stroke(); }
      ctx.globalAlpha = 1; const ic = SPR.icon(Z.icon, Z.color); ctx.drawImage(ic, Math.round(pt.x - 8), Math.round(pt.y - 26 + Math.sin(pt.t * 3) * 2));
      if (rnd() < .3) part(pt.x + (rnd() - .5) * 20, pt.y, 0, -30, Z.color, .6);
    }
    // 구조물
    for (const o of props) {
      if (o.k === 'vent') { drawSpr(SPR.get('vent', o.st, Math.floor(t * 12)), o.x, o.y, false); if (o.st === 'warn') { ctx.globalAlpha = .35 + .3 * Math.sin(t * 30); ctx.strokeStyle = '#ff6a2a'; ctx.beginPath(); ctx.ellipse(o.x, o.y, 14, 8, 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; } }
      if (o.k === 'chest') { shadow(o.x, o.y + 6, 9); drawSpr(SPR.get('chest', o.open ? 'open' : 'shut', 0), o.x, o.y - (o.open ? 0 : Math.abs(Math.sin(t * 3)) * 2), false); if (o.rare && !o.open) { ctx.globalAlpha = .5 + .3 * Math.sin(t * 5); ctx.strokeStyle = '#ffe070'; ctx.beginPath(); ctx.ellipse(o.x, o.y + 6, 13, 5, 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; } }
      if (o.k === 'altar') { shadow(o.x, o.y + 10, 10); drawSpr(SPR.get('altar', 'i', Math.floor(t * 4)), o.x, o.y, false); if (!o.used && rnd() < .3) part(o.x + (rnd() - .5) * 6, o.y - 10, (rnd() - .5) * 10, -25, '#ff4ab0', .7); }
      if (o.k === 'pool') { drawSpr(SPR.get('pool', 'i', 0), o.x, o.y, false); if (!o.used && rnd() < .4) part(o.x + (rnd() - .5) * 30, o.y + (rnd() - .5) * 12, 0, -20, '#ff8ab8', .7); }
      if (o.k === 'ped') { drawSpr(SPR.get('ped', 'i', 0), o.x, o.y + 6, false); if (!o.sold) { const ic = o.heal ? SPR.get('heart', 'i', Math.floor(t * 3)) : SPR.icon(D.ITEM[o.item].shape, D.ITEM[o.item].color); ctx.drawImage(ic, Math.round(o.x - ic.width / 2), Math.round(o.y - 12 + Math.sin(t * 3 + o.x) * 1.5)); BG.pixText(ctx, String(o.price), o.x - BG.pixTextW(String(o.price)) / 2, o.y + 12, R.coins >= o.price ? '#ffb070' : '#7a5a6a'); } }
    }
    // 줍기 아이템
    for (const k of picks.live) { const img = SPR.get(k.k === 'heart' ? 'heart' : k.k, 'i', Math.floor(t * 8 + k.x)); drawSpr(img, k.x, k.y - 2 - Math.abs(Math.sin(t * 4 + k.x)) * 2, false); }
    // 개체 정렬 그리기
    const list = [];
    for (const e of enemies) list.push(e);
    list.push({isP: true, y: p.y});
    if (R.clone) list.push({isC: true, y: R.clone.y});
    for (const pt of (R.flags.pet ? R.pets || [] : [])) list.push({isPet: true, o: pt, y: pt.y});
    list.sort((a, b) => a.y - b.y);
    for (const g of ghosts) { ctx.globalAlpha = g.t * 2.4; drawSpr(SPR.white(R.char.spr, 'dash', 0, '#9ff3ff'), g.x, g.y - 3, Math.cos(p.face) < 0); }
    ctx.globalAlpha = 1;
    for (const o of list) {
      if (o.isP) { drawPlayer(); continue; }
      if (o.isC) { const C = R.clone; shadow(C.x, C.y + 7, 7); ctx.globalAlpha = .75 + .2 * Math.sin(t * 10); drawSpr(SPR.get(R.char.spr, 'walk', Math.floor(C.af)), C.x, C.y - 3, false); ctx.globalAlpha = 1; BG.drawEyes(ctx, SPR.DEF[R.char.spr].eyes, Math.round(C.x), Math.round(C.y - 3), p.aim, false, false, false, '#ffd0e8'); if (C.twin) { const tx = 2 * p.x - C.x, ty = 2 * p.y - C.y; ctx.globalAlpha = .7; drawSpr(SPR.get(R.char.spr, 'walk', Math.floor(C.af) + 2), tx, ty - 3, false); ctx.globalAlpha = 1; } continue; }
      if (o.isPet) { const pt = o.o; shadow(pt.x, pt.y + 12, 4); const ic = SPR.icon('phage', '#b0a0e0'); ctx.drawImage(ic, Math.round(pt.x - 8), Math.round(pt.y - 8 + Math.sin(pt.af) * 1.5)); continue; }
      drawEnemy(o);
    }
    { const SK = skOf(R); if (SK && SK.draw) SK.draw(ctx, R, t, SPR, drawSpr); }
    for (const [h, n] of ifx(R, 'draw')) h.draw(ctx, R, t, n);
    // 위성
    if (R.flags.orbit) { const n = R.flags.syn_spindle ? 4 : 2; for (let i = 0; i < n; i++) { const a = p.orbA + i * TAU / n; drawSpr(SPR.get('orbG', 'i', Math.floor(t * 8)), p.x + Math.cos(a) * 24, p.y + Math.sin(a) * 24, false); } }
    // 탄
    for (const b of pbul.live) { const img = SPR.get(b.src === 'clone' ? 'orbE' : b.src === 'pet' ? 'orbG' : b.col ? 'orbF' : 'orbP', 'i', Math.floor(t * 12)); if (b.r > 3) { ctx.drawImage(img, Math.round(b.x - b.r - 1), Math.round(b.y - b.r - 1), Math.round(b.r * 2 + 2), Math.round(b.r * 2 + 2)); } else drawSpr(img, b.x, b.y, false); }
    for (const b of ebul.live) { if (b.col) { const r = b.r + 1; ctx.fillStyle = '#0b0714'; ctx.fillRect(Math.round(b.x - r - 1), Math.round(b.y - r), r * 2 + 2, r * 2); ctx.fillRect(Math.round(b.x - r), Math.round(b.y - r - 1), r * 2, r * 2 + 2); ctx.fillStyle = b.col; ctx.fillRect(Math.round(b.x - r), Math.round(b.y - r + 1), r * 2, r * 2 - 2); ctx.fillRect(Math.round(b.x - r + 1), Math.round(b.y - r), r * 2 - 2, r * 2); ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(b.x - r + 1), Math.round(b.y - r + 1), 2, 2); } else drawSpr(SPR.get(b.big ? 'orbBig' : 'orbE', 'i', Math.floor(t * 10)), b.x, b.y, false); }
    // 공중 효과
    for (const f of fx) {
      const k = f.t / f.life;
      { const X = FXK[f.k]; if (X && X.air) X.air(ctx, f, k, t); }
      if (f.k === 'ring') { const r = BG.lerp(f.r0, f.r1, 1 - Math.pow(1 - k, 3)); ctx.globalAlpha = 1 - k; ctx.strokeStyle = f.col; ctx.lineWidth = f.w; ctx.beginPath(); ctx.ellipse(f.x, f.y, r, r * .7, 0, 0, TAU); ctx.stroke(); ctx.lineWidth = 1; ctx.globalAlpha = 1; }
      if (f.k === 'zap') { ctx.strokeStyle = '#ffe04a'; ctx.globalAlpha = 1 - k; ctx.beginPath(); ctx.moveTo(f.a.x, f.a.y); for (let i = 1; i < 5; i++) { const q = i / 5; ctx.lineTo(BG.lerp(f.a.x, f.b.x, q) + (rnd() - .5) * 8, BG.lerp(f.a.y, f.b.y, q) + (rnd() - .5) * 8); } ctx.lineTo(f.b.x, f.b.y); ctx.stroke(); ctx.globalAlpha = 1; }
      if (f.k === 'beam') { ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.a); const w = f.w * (1 - k * .5); ctx.globalAlpha = .9; ctx.fillStyle = '#ff2a6a'; ctx.fillRect(0, -w / 2 - 2, f.len, w + 4); ctx.fillStyle = '#ffd0e0'; ctx.fillRect(0, -w / 2, f.len, w); ctx.fillStyle = '#ffffff'; ctx.fillRect(0, -1, f.len, 2); ctx.restore(); ctx.globalAlpha = 1; }
      if (f.k === 'bomb') { const x = BG.lerp(f.sx, f.x, k), y = BG.lerp(f.sy, f.y, k) - Math.sin(k * Math.PI) * 26; shadow(BG.lerp(f.sx, f.x, k), BG.lerp(f.sy, f.y, k), 3); drawSpr(SPR.get('orbG', 'i', 0), x, y, false); }
    }
    for (const q of parts.live) { ctx.globalAlpha = Math.min(1, q.life / q.max * 1.5); ctx.fillStyle = q.col; ctx.fillRect(Math.round(q.x), Math.round(q.y), q.size, q.size); }
    ctx.globalAlpha = 1;
    for (const tx of texts.live) { ctx.globalAlpha = Math.min(1, tx.life / tx.max * 2); const w = BG.pixTextW(tx.str, tx.scale); BG.pixText(ctx, tx.str, tx.x - w / 2, tx.y, tx.col, tx.scale); if (tx.scale > 1) BG.pixText(ctx, '!', tx.x + w / 2, tx.y, tx.col, tx.scale); }
    ctx.globalAlpha = 1;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // 조명
    ctx.drawImage(vign, 0, 0);
    if (G.flash > 0) { ctx.globalAlpha = Math.min(.5, G.flash); ctx.fillStyle = G.flashCol || '#fff'; ctx.fillRect(0, 0, VW, VH); ctx.globalAlpha = 1; }
    if (p.hp <= 1 && G.state === 'play') { ctx.globalAlpha = .15 + .1 * Math.sin(t * 6); ctx.strokeStyle = '#ff2a4a'; ctx.lineWidth = 6; ctx.strokeRect(0, 0, VW, VH); ctx.lineWidth = 1; ctx.globalAlpha = 1; }
    drawHUD();
  }
  function drawPlayer() {
    const R = G.R, p = R.p, t = G.time, d = SPR.DEF[R.char.spr];
    if (p.inv > 0 && p.dash <= 0 && ((t * 20) | 0) % 2 === 0) return shadow(p.x, p.y + 8, 7);
    shadow(p.x, p.y + 8, 7);
    const img = p.hurtT > 0 ? SPR.white(R.char.spr, 'hit', 0) : SPR.get(R.char.spr, p.anim, Math.floor(p.af));
    const flip = Math.cos(p.aim) < 0, bob = p.anim === 'idle' ? Math.round(Math.sin(t * 3)) * .5 : 0;
    drawSpr(img, p.x, p.y - 3 + bob, false);
    if (p.hurtT <= 0) BG.drawEyes(ctx, d.eyes, Math.round(p.x), Math.round(p.y - 3 + bob), p.aim, false, (t % 3.4) < .12, false);
    void flip;
    // 조준 표시
    const ax = p.x + Math.cos(p.aim) * 13, ay = p.y - 2 + Math.sin(p.aim) * 13; ctx.fillStyle = '#c6f8ff'; ctx.globalAlpha = .7; ctx.fillRect(Math.round(ax), Math.round(ay), 2, 2); ctx.globalAlpha = 1;
    if (R.shield) { ctx.globalAlpha = .45 + .2 * Math.sin(t * 6); ctx.strokeStyle = '#8ad0ff'; ctx.beginPath(); ctx.arc(Math.round(p.x), Math.round(p.y - 3), 12, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
  }
  function drawEnemy(e) {
    const t = G.time;
    if (e.appear > 0) { ctx.globalAlpha = 1 - e.appear * 3; }
    if (e.st === 'fade') ctx.globalAlpha = Math.max(.1, 1 - e.st_t * 1.8);
    const sid = e.spr, def = SPR.DEF[sid], anim = animOf(e), f = Math.floor(e.af);
    const img = e.flash > 0 ? SPR.white(sid, anim, f) : SPR.get(sid, anim, f);
    const shake2 = (e.st === 'aim' || e.st === 'fuse') ? (rnd() - .5) * 2 : 0;
    const zz = e.z || 0; if (e.hide) { ctx.globalAlpha = 1; return; }
    shadow(e.x, e.y + img.height * .36, (def.shadow || 6) * .8 * Math.max(.35, 1 - zz / 160));
    if (e.elite) { ctx.globalAlpha = .35 + .2 * Math.sin(t * 6); ctx.strokeStyle = '#ffb040'; ctx.beginPath(); ctx.ellipse(Math.round(e.x), Math.round(e.y + img.height * .36), e.r + 3, (e.r + 3) * .4, 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; if (rnd() < .15) part(e.x + (rnd() - .5) * e.r * 2, e.y, 0, -20, '#ffb040', .5); }
    const flip = Math.cos(e.look) < 0 && !e.boss && (sid.startsWith('mbac'));
    const yy = e.y - 2 - zz;
    drawSpr(img, e.x + shake2, yy, flip);
    if (e.acid > 0 && rnd() < .2) part(e.x + (rnd() - .5) * e.r, e.y - e.r, 0, -15, '#9dff6a', .4);
    if (e.burn > 0 && rnd() < .25) part(e.x + (rnd() - .5) * e.r, e.y - e.r * .5, 0, -22, BG.pick(['#ff6a2a', '#ffb040']), .4);
    if (e.poison > 0 && rnd() < .2) part(e.x + (rnd() - .5) * e.r, e.y - e.r, 0, -15, '#b050ff', .4);
    if (e.slow > 0 && rnd() < .1) part(e.x + (rnd() - .5) * e.r, e.y, 0, -8, '#a8d0ff', .4);
    if (e.flash <= 0 && def.eyes) BG.drawEyes(ctx, def.eyes, Math.round(e.x + shake2), Math.round(yy), e.look, flip, ((t + e.uid * .7) % 3) < .1, def.eyes.angry || e.elite, e.elite ? '#ffd080' : '#ffffff');
    if (e.boss && def.bigEye && e.flash <= 0) { // 가운데 큰 눈
      const ex = Math.round(e.x), ey = Math.round(yy + 0), lx = Math.round(Math.cos(e.look) * 4), ly = Math.round(Math.sin(e.look) * 3);
      ctx.fillStyle = e.phase === 2 ? '#ffe04a' : '#ff4ab0'; ctx.fillRect(ex - 6, ey - 4, 13, 9); ctx.fillStyle = '#0b0714'; ctx.fillRect(ex - 2 + lx, ey - 3 + ly, 5, 7); ctx.fillStyle = '#ffffff'; ctx.fillRect(ex - 1 + lx, ey - 2 + ly, 1, 1);
    }
    // 정예·특수 체력 막대
    if (!e.boss && (e.elite || e.d.special) && e.hp < e.maxHp) { const w = 16, x = Math.round(e.x - w / 2), y = Math.round(e.y - img.height / 2 - 6); ctx.fillStyle = '#0b0714'; ctx.fillRect(x - 1, y - 1, w + 2, 4); ctx.fillStyle = '#5a1a2a'; ctx.fillRect(x, y, w, 2); ctx.fillStyle = e.elite ? '#ffb040' : '#ff5a7a'; ctx.fillRect(x, y, Math.max(0, w * e.hp / e.maxHp), 2); }
    if (e.id === 'mbreak' && e.st === 'guard') { ctx.globalAlpha = .5; ctx.strokeStyle = '#9dff6a'; ctx.beginPath(); ctx.arc(Math.round(e.x), Math.round(e.y - 2), e.r + 3, 0, TAU); ctx.stroke(); }
    ctx.globalAlpha = 1;
  }
  function drawHUD() {
    const R = G.R, p = R.p, st = R.st, t = G.time;
    // 체력
    for (let i = 0; i < st.maxHp; i++) { const img = SPR.get('hp', i < p.hp ? 'full' : 'empty', 0); const bump = (i < p.hp && p.hp <= 2) ? Math.round(Math.sin(t * 10 + i)) : 0; ctx.drawImage(img, 6 + (i % 10) * 12, 6 + Math.floor(i / 10) * 12 + bump); }
    if (R.shield) { ctx.drawImage(SPR.icon('hexa', '#8ad0ff'), 6 + Math.min(10, st.maxHp) * 12, 4); }
    // 경험치
    const bw = 120, by = 6 + Math.ceil(st.maxHp / 10) * 12 + 2;
    if (R.hard) BG.pixText(ctx, 'HARD', 6 + bw + 6, by - 1, '#ff6a85');
    ctx.fillStyle = '#0b0714'; ctx.fillRect(5, by - 1, bw + 2, 5); ctx.fillStyle = '#2a2040'; ctx.fillRect(6, by, bw, 3); ctx.fillStyle = '#c8ff7a'; ctx.fillRect(6, by, Math.round(bw * R.xp / R.xpNeed), 3);
    BG.pixText(ctx, 'LV' + R.level, 6, by + 6, '#e8ff8a');
    // 단백질
    const ci = SPR.get('coin', 'i', 0); ctx.drawImage(ci, 40, by + 4); BG.pixText(ctx, String(R.coins), 52, by + 6, '#ffb070');
    // 유사분열 게이지
    const gx = 76, gy = by + 6; ctx.fillStyle = '#0b0714'; ctx.fillRect(gx - 1, gy - 1, 42, 7); ctx.fillStyle = '#2a1030'; ctx.fillRect(gx, gy, 40, 5); ctx.fillStyle = R.charge >= 1 ? (((t * 6) | 0) % 2 ? '#ff8ac0' : '#ffffff') : '#de6e9e'; ctx.fillRect(gx, gy, Math.round(40 * clamp(R.clone ? R.clone.t / (9 + R.sk.r * 3) : R.over > 0 ? R.over / (7 + R.sk.r * 2) : R.charge, 0, 1)), 5);
    BG.pixText(ctx, 'R', gx + 43, gy, R.charge >= 1 ? '#ffffff' : '#9a6a8a');
    // 오른쪽 위: 경로 진행도 + 미니맵
    const path = R.ch.path, px0 = VW - 8 - path.length * 9;
    for (let i = 0; i < path.length; i++) {
      const x = px0 + i * 9, y = 8, done = i < R.step, cur = i === R.step, type = (i <= R.step && R.path[i]) || path[i][0];
      ctx.fillStyle = '#0b0714'; ctx.fillRect(x - 1, y - 1, 8, 8);
      ctx.fillStyle = cur ? D.ZONE[type].color : done ? '#5a4a7a' : (path[i].length > 1 ? '#2a2044' : (type === 'boss' || type === 'midboss' ? '#5a1a2a' : '#2a2044'));
      ctx.fillRect(x, y, 6, 6);
      if (cur && ((t * 3) | 0) % 2) { ctx.fillStyle = '#ffffff'; ctx.fillRect(x + 2, y + 2, 2, 2); }
      if (!done && !cur && (type === 'boss' || type === 'midboss')) { ctx.fillStyle = '#ff4a6a'; ctx.fillRect(x + 2, y + 2, 2, 2); }
    }
    if (mini) {
      const mw = R.map.W, mh = R.map.H, mx = VW - 6 - mw, my = 20; ctx.globalAlpha = .8; ctx.fillStyle = '#0b0714'; ctx.fillRect(mx - 1, my - 1, mw + 2, mh + 2); ctx.drawImage(mini, mx, my); ctx.globalAlpha = 1;
      ctx.fillStyle = '#ff5a7a'; for (const e of enemies) if (!e.dead) ctx.fillRect(mx + Math.floor(e.x / T), my + Math.floor(e.y / T), 1, 1);
      for (const pt of portals) { ctx.fillStyle = D.ZONE[pt.type].color; ctx.fillRect(mx + Math.floor(pt.x / T) - 1, my + Math.floor(pt.y / T) - 1, 3, 3); }
      for (const o of props) { if (o.open || o.used || o.sold) continue; ctx.fillStyle = '#ffe070'; ctx.fillRect(mx + Math.floor(o.x / T), my + Math.floor(o.y / T), 2, 2); }
      ctx.fillStyle = ((t * 4) | 0) % 2 ? '#ffffff' : '#9ff3ff'; ctx.fillRect(mx + Math.floor(p.x / T) - 1, my + Math.floor(p.y / T) - 1, 2, 2);
    }
    // 보스 체력
    const B = R.zone.boss;
    if (B && !B.dead) { const w = 200, x = (VW - w) / 2, y = VH - 16; ctx.fillStyle = '#0b0714'; ctx.fillRect(x - 2, y - 2, w + 4, 8); ctx.fillStyle = '#3a0a1a'; ctx.fillRect(x, y, w, 4); ctx.fillStyle = B.phase === 2 ? '#ff4a6a' : '#ff4ab0'; ctx.fillRect(x, y, Math.round(w * Math.max(0, B.hp) / B.maxHp), 4); ctx.fillStyle = '#ffd0e0'; ctx.fillRect(x, y, Math.round(w * Math.max(0, B.hp) / B.maxHp), 1); ctx.fillStyle = '#ffffff'; ctx.fillRect(x + w / 2, y - 1, 1, 6); }
    // 기술 (PC에서만 캔버스에 표시)
    if (!IN.usingTouch && !document.body.classList.contains('touch')) {
      const MI = R.char.id === 'mito', SKh = skOf(R) && skOf(R).hud, sk = SKh ? [['q', SKh.q[0], SKh.q[1], R.cd.q / (skOf(R).cdQ || 6)], ['e', SKh.e[0], SKh.e[1], R.cd.e / (skOf(R).cdE || 9)], ['r', SKh.r[0], SKh.r[1], (SKh.rBusy && SKh.rBusy(R)) ? 1 : 1 - R.charge], ['dash', 'tail', '#9ff3ff', R.cd.dash / st.dashCd]] : [['q', MI ? 'burst' : 'ring', MI ? '#ffb040' : '#4fc6e4', R.cd.q / 6], ['e', MI ? 'spike' : 'drop', MI ? '#ff6a2a' : '#9dff6a', R.cd.e / (MI ? 8 : 9)], ['r', MI ? 'pump' : 'split', MI ? '#ffe070' : '#de6e9e', R.clone || R.over > 0 ? 1 : 1 - R.charge], ['dash', 'tail', '#9ff3ff', R.cd.dash / st.dashCd]];
      sk.forEach(([k, sh, col, cd], i) => {
        const x = VW - 6 - (4 - i) * 22, y = VH - 26;
        ctx.fillStyle = '#0b0714'; ctx.fillRect(x - 1, y - 1, 22, 22); ctx.fillStyle = '#1e1636'; ctx.fillRect(x, y, 20, 20);
        ctx.drawImage(SPR.icon(sh, col), x + 2, y + 2);
        if (cd > 0) { ctx.globalAlpha = .7; ctx.fillStyle = '#0b0714'; ctx.fillRect(x, y, 20, Math.round(20 * clamp(cd, 0, 1))); ctx.globalAlpha = 1; }
        BG.pixText(ctx, k === 'dash' ? '' : k.toUpperCase(), x + 1, y + 14, '#ffffff');
        if (k !== 'dash' && k !== 'r' && R.sk[k] > 0) for (let j = 0; j < R.sk[k]; j++) { ctx.fillStyle = '#ffe070'; ctx.fillRect(x + 15, y + 2 + j * 3, 2, 2); }
      });
    }
    // 마우스 조준점
    if (IN.mouseOn && !IN.usingTouch && G.state === 'play') { const x = Math.round(IN.mx), y = Math.round(IN.my); ctx.fillStyle = IN.mouseDown ? '#ffe04a' : '#c6f8ff'; ctx.fillRect(x - 4, y, 3, 1); ctx.fillRect(x + 2, y, 3, 1); ctx.fillRect(x, y - 4, 1, 3); ctx.fillRect(x, y + 2, 1, 3); }
  }

  // ───────── 루프 ─────────
  let last = 0, acc = 0; const DT = 1 / 60;
  function frame(now) {
    requestAnimationFrame(frame);
    const el = Math.min(.25, (now - last) / 1000 || 0); last = now;
    if (G.state === 'play' || G.state === 'dying') {
      let scale = 1; if (G.slowT > 0) { G.slowT -= el; scale = .3; }
      acc += el * scale;
      let n = 0;
      while (acc >= DT && n < 8) {
        acc -= DT; n++;
        if (G.state === 'play') step(DT);
        else { for (const q of parts.live) { q.x += q.vx * DT; q.y += q.vy * DT; q.vy += q.grav * DT; q.vx *= q.drag; q.vy *= q.drag; q.life -= DT; if (q.life <= 0) q.dead = true; } parts.sweep(); }
        if (G.state !== 'play' && G.state !== 'dying') break;
      }
      if (G.R && G.R.map) updateCam(el);
      if (G.shake > 0) G.shake = Math.max(0, G.shake - el * 30);
      if (G.flash > 0) G.flash -= el * 1.6;
    }
    if (G.state !== 'title') render(); else renderTitleBg(now / 1000);
    BG.UI && BG.UI.frame && BG.UI.frame();
  }
  // 타이틀 배경: 떠다니는 세포
  const tCells = Array.from({length: 14}, (_, i) => ({x: rnd() * VW, y: rnd() * VH, vx: (rnd() - .5) * 8, vy: (rnd() - .5) * 6, id: ['cell01', 'mbac', 'slime', 'vesi', 'prot', 'dMito', 'dGolgi', 'dRibo'][i % 8]}));
  function renderTitleBg(t) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const g = ctx.createLinearGradient(0, 0, 0, VH); g.addColorStop(0, '#120a24'); g.addColorStop(1, '#1e0c30'); ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
    for (const d of dust) { const x = (d.x + t * 6 * d.z) % VW, y = (d.y + Math.sin(t + d.x) * 4 + VH) % VH; ctx.fillStyle = d.s > 1 ? '#3a2660' : '#2a1a48'; ctx.fillRect(x | 0, y | 0, d.s, d.s); }
    for (const c of tCells) {
      c.x = (c.x + c.vx * .016 + VW + 40) % (VW + 40); c.y = (c.y + c.vy * .016 + VH + 40) % (VH + 40);
      const d = SPR.DEF[c.id]; const anim = Object.keys(d.anims)[0] === 'i' ? 'i' : (d.anims.walk ? 'walk' : 'idle');
      ctx.globalAlpha = .55; drawSpr(SPR.get(c.id, anim, Math.floor(t * 6)), c.x - 20, c.y - 20, false); ctx.globalAlpha = 1;
      if (d.eyes) { ctx.globalAlpha = .55; BG.drawEyes(ctx, d.eyes, Math.round(c.x - 20), Math.round(c.y - 22), t + c.x, false, (t + c.x) % 4 < .12, d.eyes.angry); ctx.globalAlpha = 1; }
    }
    ctx.drawImage(vign, 0, 0);
  }

  // ───────── 시작 ─────────
  G.init = () => {
    cv = document.getElementById('game'); cv.width = VW; cv.height = VH; ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false;
    vign = makeVignette();
    IN.bindCanvas(cv); IN.bindTouch();
    AU.vol.music = Save.data.set.music; AU.vol.sfx = Save.data.set.sfx;
    BG.onBlur = () => { if (G.state === 'play') BG.UI.pause(); };
    requestAnimationFrame(frame);
  };
  G.newRun = newRun; G.giveItem = giveItem; G.applyUpgrade = applyUpgrade; G.eventChoice = eventChoice; G.recalc = recalc; G.rollCards = rollCards;
  G.enemies = () => enemies; G.portals = () => portals; G.props = () => props;
  G.resume = () => { G.state = 'play'; BG.paused = false; IN.clearPressed(); last = performance.now(); };
  G.endRun = endRun;

  // 시험용 연결(자동 테스트에서 사용)
  window.BGT = {
    G, start: (seed) => newRun('cell01', seed),
    killAll: () => { for (const e of enemies.slice()) if (!e.dead) { e.inv = 0; e.appear = 0; e.hp = 0.0001; hurtEnemy(e, 99, {noCrit: true, chain: false, status: false}); } spawns = []; },
    clearWaves: () => { const z = G.R.zone; z.wave = z.waves.length; spawns = []; window.BGT.killAll(); },
    god: (v = true) => { G.god = v; },
    give: id => giveItem(id), portals: () => portals.map(p => ({x: p.x, y: p.y, type: p.type})),
    enter: type => nextZone(type), nextChapter: () => nextChapter(), startAs: (id, seed) => newRun(id, seed), step: () => G.R.step, state: () => G.state,
    player: () => G.R.p, enemiesN: () => enemies.length, boss: () => G.R.zone.boss,
    tp: (x, y) => { G.R.p.x = x; G.R.p.y = y; },
  };
})();
