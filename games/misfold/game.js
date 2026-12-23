/* MISFOLD : RESISTANCE — 게임 본체
   플레이어(달리기·점프·앉기)·무기 8종·몬스터 11종·보스 5종·투사체·폭발·아이템·열쇠·비밀·문·리프트·스위치·
   챕터 진행·결산·엔딩·저장·조작(PC/터치/패드)·랭킹 */
import { World, THREE } from './engine.js';

const LV = window.MF_LEVELS, SPR = window.MF_SPR, TEXM = window.MF_TEX, DATA = window.MF_DATA;
const S = LV.S;
const $ = (id) => document.getElementById(id);
const rnd = (a, b) => a + Math.random() * (b - a);
const rint = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const DEBUG = /[?&]debug/.test(location.search);

// ---------------------------------------------------------------------------
// 자료
// ---------------------------------------------------------------------------
const DIFFS = {
  easy: { name: '쉬움', dmg: 0.5, ammo: 2, spd: 1, cd: 1.3, mul: 0.6, hp: 0.85 },
  normal: { name: '보통', dmg: 1, ammo: 1, spd: 1, cd: 1, mul: 1, hp: 1 },
  hard: { name: '어려움', dmg: 1.3, ammo: 1, spd: 1.1, cd: 0.85, mul: 1.4, hp: 1.1 },
  nightmare: { name: '악몽', dmg: 1.7, ammo: 1.6, spd: 1.45, cd: 0.6, mul: 1.9, hp: 1.15 }
};
const WEAPONS = {
  baton: { slot: 1, name: '전기 진압봉', ammo: null, cd: 0.45, melee: [12, 30], anim: [[1, 0.07], [2, 0.12], [3, 0.14], [0, 0.12]], snd: 'swing' },
  pistol: { slot: 2, name: '권총', ammo: 'bullets', use: 1, cd: 0.36, pellets: 1, dmg: [5, 15], spread: 0.01, anim: [[1, 0.06], [2, 0.1], [0, 0.2]], snd: 'pistol' },
  shotgun: { slot: 3, name: '펌프 산탄총', ammo: 'shells', use: 1, cd: 0.95, pellets: 7, dmg: [5, 15], spread: 0.08, anim: [[1, 0.07], [2, 0.1], [0, 0.12], [3, 0.24], [4, 0.2], [0, 0.2]], snd: 'shotgun', post: 'pump' },
  sshotgun: { slot: 3, name: '2연발 산탄총', ammo: 'shells', use: 2, cd: 1.5, pellets: 20, dmg: [5, 15], spread: 0.17, vspread: 0.07, anim: [[1, 0.07], [2, 0.12], [0, 0.1], [3, 0.35], [4, 0.4], [5, 0.3], [0, 0.15]], snd: 'sshotgun', post: 'reload' },
  chaingun: { slot: 4, name: '회전 기관총', ammo: 'bullets', use: 1, cd: 0.105, pellets: 1, dmg: [5, 15], spread: 0.045, anim: [[1, 0.052], [2, 0.052]], snd: 'chaingun', auto: 1 },
  launcher: { slot: 5, name: '로켓 발사기', ammo: 'rockets', use: 1, cd: 0.8, proj: 'rocket', anim: [[1, 0.08], [2, 0.25], [0, 0.3]], snd: 'rocket' },
  plasma: { slot: 6, name: '플라스마 소총', ammo: 'cells', use: 1, cd: 0.085, proj: 'plasma', anim: [[1, 0.04], [2, 0.045]], snd: 'plasma', auto: 1 },
  sterilizer: { slot: 7, name: '멸균포', ammo: 'cells', use: 40, cd: 1.6, proj: 'bfg', charge: 0.8, anim: [[1, 0.4], [2, 0.42], [3, 0.4], [0, 0.4]], snd: 'bfg' }
};
const WORDER = ['baton', 'pistol', 'shotgun', 'sshotgun', 'chaingun', 'launcher', 'plasma', 'sterilizer'];
const W_PICK = { shotgun: ['shells', 8], sshotgun: ['shells', 8], chaingun: ['bullets', 20], launcher: ['rockets', 2], plasma: ['cells', 40], sterilizer: ['cells', 40] };
const MAXAMMO = { bullets: 200, shells: 50, rockets: 50, cells: 300 };

const MOBS = {
  husk: { name: '감염 연구원', hp: 50, spd: 3.1, r: 0.42, h: 1.85, pain: 0.75, atk: ['melee'], mdmg: [6, 18], mrange: 1.6, score: 10, adur: 0.55 },
  guard: { name: '감염 경비원', hp: 30, spd: 2.7, r: 0.42, h: 1.85, pain: 0.78, atk: ['hit'], hdmg: [3, 12], pellets: 1, spread: 0.07, score: 10, drop: 'clip', adur: 0.55 },
  trooper: { name: '변이 보안대', hp: 45, spd: 2.7, r: 0.44, h: 1.9, pain: 0.67, atk: ['hit'], hdmg: [3, 12], pellets: 3, spread: 0.1, score: 15, drop: 'shells', adur: 0.6 },
  spitter: { name: '포자 투척체', hp: 70, spd: 3.0, r: 0.48, h: 1.95, pain: 0.78, atk: ['miss', 'melee'], proj: 'acidball', pdmg: [5, 20], mdmg: [5, 18], mrange: 1.6, score: 20, adur: 0.6 },
  crawler: { name: '기생 포식체', hp: 40, spd: 6.2, r: 0.5, h: 0.9, pain: 0.7, atk: ['leap'], mdmg: [6, 22], mrange: 1.4, score: 15, adur: 0.5 },
  brute: { name: '근육 변이체', hp: 170, spd: 4.7, r: 0.7, h: 2.1, pain: 0.7, atk: ['melee'], mdmg: [10, 36], mrange: 2.0, score: 40, adur: 0.55 },
  floater: { name: '부유 포낭', hp: 380, spd: 2.7, r: 0.8, h: 1.9, fly: 1, pain: 0.5, atk: ['miss', 'melee'], proj: 'bolt', pdmg: [8, 32], mdmg: [10, 30], mrange: 1.9, score: 60, adur: 0.65, tall: 2.4 },
  gunner: { name: '융합 사수', hp: 80, spd: 2.7, r: 0.5, h: 2.0, pain: 0.67, atk: ['burst'], hdmg: [3, 12], pellets: 1, spread: 0.08, score: 50, drop: 'chaingun', adur: 0.32 },
  knight: { name: '프리온 기사', hp: 700, spd: 3.0, r: 0.7, h: 2.8, pain: 0.2, atk: ['miss', 'melee'], proj: 'gball', pdmg: [10, 48], mdmg: [12, 60], mrange: 2.2, score: 120, adur: 0.7 },
  mother: { name: '번식 낭종', hp: 400, spd: 2.4, r: 0.9, h: 2.2, fly: 1, pain: 0.5, atk: ['spawn'], score: 100, adur: 0.8, tall: 2.6 },
  stalker: { name: 'Specimen-09B', hp: 900, spd: 5.4, r: 0.6, h: 2.4, pain: 0.12, atk: ['melee', 'leap'], mdmg: [14, 40], mrange: 2.0, score: 300, adur: 0.5, flee: 0.35 },
  warden: { name: '경비대장 — 철갑 변이체', hp: 2600, spd: 2.5, r: 1.2, h: 3.6, pain: 0.06, boss: 1, score: 1500, adur: 0.8, mdmg: [20, 45], mrange: 2.8 },
  queen: { name: '여왕 번식체', hp: 3600, spd: 3.0, r: 1.7, h: 3.2, pain: 0.05, boss: 1, score: 2000, adur: 0.8, mdmg: [20, 45], mrange: 3.2 },
  colossus: { name: '빙결 거인', hp: 4600, spd: 2.7, r: 1.5, h: 4.2, pain: 0.04, boss: 1, score: 2500, adur: 0.9, mdmg: [25, 50], mrange: 3.4 },
  overmind: { name: '통제 뇌 — 오버마인드', hp: 5000, spd: 2.0, r: 1.6, h: 3.8, fly: 1, pain: 0.04, boss: 1, score: 3000, adur: 0.9 },
  apex: { name: '최종체 APEX', hp: 7500, spd: 3.3, r: 1.6, h: 4.4, pain: 0.03, boss: 1, score: 5000, adur: 0.8, mdmg: [25, 60], mrange: 3.4 }
};
const PROJ = {
  rocket: { fx: 'rocket', spd: 22, size: 0.7, dmg: [20, 160], splash: [128, 4.2], light: 0xffa040, smoke: 1, add: 1 },
  plasma: { fx: 'plasma', spd: 27, size: 0.6, dmg: [5, 40], light: 0x60e0ff, add: 1 },
  bfg: { fx: 'bfg', spd: 19, size: 1.6, dmg: [100, 800], light: 0xc070ff, add: 1, bfg: 1 },
  acidball: { fx: 'acidball', spd: 13, size: 0.65, light: 0x9aff40, add: 1 },
  bolt: { fx: 'bolt', spd: 11, size: 0.75, light: 0xff60ff, add: 1 },
  gball: { fx: 'gball', spd: 14, size: 0.85, light: 0x60ff90, add: 1 },
  flame: { fx: 'flame', spd: 16, size: 0.9, splash: [40, 2.6], light: 0xff8030, add: 1 },
  shard: { fx: 'shard', spd: 18, size: 0.7, light: 0x9ff0ff, add: 1 },
  homing: { fx: 'homing', spd: 10, size: 0.7, homing: 2.4, splash: [30, 2.2], light: 0xff3030, add: 1 }
};
const ADD_FX = { spark: 1, boom: 1, plasma: 1, bolt: 1, gball: 1, rocket: 1, homing: 1, tfog: 1, bfg: 1, flame: 1, acidball: 1, shard: 1 };
const PAR = [300, 420, 480, 540, 600];
const ITEM_SPECIAL = { vial: 1, medkit: 1, armor1: 1, armor2: 1, mega: 1, berserk: 1, invis: 1, suit: 1, backpack: 1 };
const KEYNAME = { B: '파란', Y: '노란', R: '빨간' };

// ---------------------------------------------------------------------------
// 설정·저장
// ---------------------------------------------------------------------------
const SET_KEY = 'misfold_settings_v2', SAVE_KEY = 'misfold_save_v2', END_KEY = 'misfold_endings_v3';
const OPT = Object.assign({ sens: 1, fov: 80, quality: 1, bar: true, autoaim: true, cross: true, vol: 0.8, music: 0.5, light: true, invert: false, bob: true }, (() => { try { return JSON.parse(localStorage.getItem(SET_KEY) || '{}'); } catch (e) { return {}; } })());
const saveOpt = () => { try { localStorage.setItem(SET_KEY, JSON.stringify(OPT)); } catch (e) { /* 저장 불가 */ } };

// ---------------------------------------------------------------------------
// 렌더러·세계
// ---------------------------------------------------------------------------
const glc = $('gl');
const renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: false, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.SRGBColorSpace;
const world = new World(renderer);
const audio = new window.MFAudio();
const hud = new window.MF_HUD($('hud'), {});
const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;

const G = {
  state: 'title', time: 0, opt: OPT, touch: isTouch, world, weapons: WEAPONS,
  player: null, L: null, mobs: [], items: [], barrels: [], decos: [], proj: [], fx: [], waves: [], beams: [],
  stats: null, total: null, logs: [], chIdx: 0, diff: 'normal', mapOpen: false, mapZoom: 7, seen: null,
  bossBar: null, hitMarkT: 0, firingT: 0, aimMob: null, playerLight: 0.6, chData: null,
  slotOwned(s) { const P = G.player; return WORDER.some((w) => WEAPONS[w].slot === s && P.owned[w]); }
};
window.MF_GAME = G;

const IMG = {};
const SPRC = { mobs: {}, items: null, fx: null };
function loadImg(k, src) { return new Promise((res) => { const im = new Image(); im.onload = () => { IMG[k] = im; res(); }; im.onerror = () => res(); im.src = src; }); }
let spritesReady = null;
function prepBase() {
  if (spritesReady) return spritesReady;
  const mobs = ['husk','guard','trooper','spitter','brute','gunner','knight','crawler','floater','mother','warden','queen','colossus','overmind'];
  const wps = ['baton','pistol','shotgun','sshotgun','chaingun','launcher','plasma','sterilizer'];
  const jobs = [
    loadImg('mob', 'misfold/mob.webp'),
    loadImg('apex', 'misfold/apex.webp'),
    loadImg('items', 'misfold/assets/items.webp'),
    loadImg('faces', 'misfold/assets/faces.webp'),
    loadImg('tiles', 'misfold/assets/tiles.webp'),
    loadImg('fx_boom', 'misfold/assets/fx_boom.webp'),
    loadImg('fx_flash', 'misfold/assets/fx_flash.webp'),
    loadImg('fx_splash', 'misfold/assets/fx_splash.webp'),
    ...mobs.map((m) => loadImg(m, `misfold/assets/mobs/${m}.webp`)),
    ...wps.map((w) => loadImg('wp_' + w, `misfold/assets/weapons/${w}.webp`))
  ];
  spritesReady = Promise.all(jobs).then(() => {
    SPRC.items = SPR.buildItems(IMG); SPRC.fx = SPR.buildFx(IMG);
    hud.spr = { weapons: SPR.buildWeapons(IMG), faces: SPR.buildFaces(IMG) };
  });
  return spritesReady;
}
function mobAtlas(type) { if (!SPRC.mobs[type]) SPRC.mobs[type] = SPR.buildMob(type, IMG); return SPRC.mobs[type]; }

// ---------------------------------------------------------------------------
// 플레이어
// ---------------------------------------------------------------------------
function newInventory() {
  return { hp: 100, armor: 0, armorType: 0, ammo: { bullets: 50, shells: 0, rockets: 0, cells: 0 }, maxAmmo: Object.assign({}, MAXAMMO), owned: { baton: true, pistol: true }, weapon: 'pistol', backpack: false };
}
function makePlayer(inv, st) {
  return {
    x: st.x, z: st.z, y: st.y, vx: 0, vz: 0, vy: 0, r: 0.4, h: 1.75, eyeH: 1.62, yaw: st.ang, pitch: 0,
    hp: inv.hp, armor: inv.armor, armorType: inv.armorType, ammo: Object.assign({}, inv.ammo), maxAmmo: Object.assign({}, inv.maxAmmo), owned: Object.assign({}, inv.owned), backpack: inv.backpack,
    weapon: inv.owned[inv.weapon] ? inv.weapon : 'pistol', lastW: 'baton', pendW: null, wSwap: 0, wFrame: 0, wAnim: null, wAnimT: 0, wAnimI: 0, cd: 0, charging: 0,
    keys: {}, pw: { berserk: 0, invis: 0, suit: 0, invul: 0 }, onGround: true, crouch: false, dead: false, deadT: 0,
    dmgFlash: 0, bonusFlash: 0, acidFlash: 0, acidT: 0, hurtDir: 0, hurtDirT: 0, bob: 0, bobAmt: 0, stepT: 0, flashT: 0, spreadKick: 0, refireT: 0, shake: 0
  };
}
function invOf(P) { return { hp: Math.max(1, Math.round(P.hp)), armor: P.armor, armorType: P.armorType, ammo: Object.assign({}, P.ammo), maxAmmo: Object.assign({}, P.maxAmmo), owned: Object.assign({}, P.owned), weapon: P.weapon, backpack: P.backpack }; }

// ---------------------------------------------------------------------------
// 레벨 불러오기
// ---------------------------------------------------------------------------
let batches = {};
async function loadChapter(chIdx, inv) {
  G.state = 'loading'; showScreen('loading');
  G.bossDead = false; G.bossWarned = false; G.exiting = false;
  await prepBase();
  await new Promise((r) => setTimeout(r, 30));
  const L = LV.generate(chIdx, G.diff);
  G.L = L; G.chIdx = chIdx; G.chData = DATA.CHAPTERS[chIdx];
  world.build(L, TEXM.buildTheme(L.theme, IMG));
  world.scene.fog.density = [0.05, 0.055, 0.045, 0.06, 0.05][chIdx];
  world.scene.fog.color.set([0x050607, 0x040604, 0x0a1016, 0x060408, 0x0c0404][chIdx]);
  world.scene.background = world.scene.fog.color.clone();
  batches = {};
  G.mobs = []; G.items = []; G.barrels = []; G.decos = []; G.proj = []; G.fx = []; clearWaves(); G.bossBar = null; G.boss = null; G.spawnedAlive = 0;
  G.seen = new Uint8Array(L.W * L.H);
  G.stats = { kills: 0, killsTotal: 0, items: 0, itemsTotal: 0, secrets: 0, secretsTotal: L.secrets.length, time: 0, score: 0 };
  for (const t of L.things) {
    if (t.t === 'mob' || t.t === 'boss') {
      const m = makeMob(t.m, t.x, t.z, t.y, { ambush: t.ambush, closet: t.closet, ang: t.ang, room: t.room });
      if (!(t.m === 'stalker' && chIdx !== 3)) G.stats.killsTotal++;
      if (t.t === 'boss') G.boss = m;
    } else if (t.t === 'item') { G.items.push({ kind: 'item', it: t.it, x: t.x, z: t.z, y: t.y, spr: t.it }); if (ITEM_SPECIAL[t.it]) G.stats.itemsTotal++; }
    else if (t.t === 'weapon') G.items.push({ kind: 'weapon', w: t.w, x: t.x, z: t.z, y: t.y, spr: 'w_' + t.w });
    else if (t.t === 'key') G.items.push({ kind: 'key', key: t.key, trap: t.trap, x: t.x, z: t.z, y: t.y, spr: 'key' + t.key });
    else if (t.t === 'log') { G.items.push({ kind: 'log', log: t.log, x: t.x, z: t.z, y: t.y, spr: 'log' }); G.stats.itemsTotal++; }
    else if (t.t === 'barrel') G.barrels.push({ barrel: 1, x: t.x, z: t.z, y: t.y, hp: 20, r: 0.42, h: 1.1, dead: false, boomT: -1 });
    else if (t.t === 'deco') { const info = SPR.ITEM_INFO['d_' + t.d] || [0.6, 0.6]; G.decos.push({ d: t.d, x: t.x, z: t.z, y: t.y, solid: !!info[2], r: 0.35 }); }
  }
  const types = new Set(G.mobs.map((m) => m.type));
  if (types.has('mother') || ['queen', 'apex'].includes(L.boss)) types.add('crawler');
  if (L.boss === 'warden') { types.add('guard'); types.add('trooper'); }
  if (L.boss === 'colossus') { types.add('brute'); types.add('spitter'); }
  if (L.boss === 'overmind') { types.add('floater'); types.add('gunner'); }
  if (L.boss === 'apex') { types.add('knight'); types.add('brute'); }
  for (const t of types) { const a = mobAtlas(t); batches[t] = world.makeSprites(a.canvas, t === L.boss ? 4 : 220); }
  batches._items = world.makeSprites(SPRC.items.canvas, 900);
  batches._fx = world.makeSprites(SPRC.fx.canvas, 500);
  batches._fxAdd = world.makeSprites(SPRC.fx.canvas, 500, true);
  G.player = makePlayer(inv, L.start);
  G.chStartInv = inv;
  saveGame();
  showIntro();
}

// ---------------------------------------------------------------------------
// 몬스터
// ---------------------------------------------------------------------------
function makeMob(type, x, z, y, o) {
  const D = MOBS[type], dm = DIFFS[G.diff];
  const L = G.L, ci = world.cellOf(x, z);
  const fy = D.fly ? Math.max(L.fl[ci], Math.min(L.fl[ci] + 1.2, world.ceilAt(ci) - D.h - 0.1)) : y;
  const hp = Math.round(D.hp * (D.boss ? dm.hp : 1));
  const m = {
    type, D, x, z, y: fy, vx: 0, vz: 0, vy: 0, r: D.r, h: D.h, hp, maxhp: hp, state: 'idle', ambush: !!o.ambush, closet: o.closet || null, room: o.room,
    yaw: o.ang || 0, animT: Math.random() * 4, atkT: 0, atkKind: '', fired: 0, cdAtk: rnd(0.5, 1.5), lookT: Math.random() * 0.5, losT: 0, see: false,
    dirT: 0, dir: Math.random() * 6.28, dead: false, gib: false, dieT: 0, fly: !!D.fly, target: null, targetT: 0, flash: 0, boss: !!D.boss, spawned: !!o.spawned,
    painT: 0, leapT: 0, burstN: 0, flip: Math.random() < 0.5, hpPhase: 0, laser: null, chargeT: 0, actT: rnd(3, 9), fleeing: false
  };
  if (m.closet) m.ambush = true;
  G.mobs.push(m);
  return m;
}
function wake(m, by) {
  if (m.dead || m.state !== 'idle') return;
  if (m.closet && !m.closetOpen) return;
  m.state = 'chase'; m.cdAtk = rnd(0.3, 1.2) * DIFFS[G.diff].cd;
  if (by && by !== G.player) { m.target = by; m.targetT = 8; }
  sndAt(m.type + '_sight', m.x, m.z, 1);
  if (m.boss && !G.bossBar) { G.bossBar = { name: m.D.name, hp: m.hp, max: m.maxhp, m }; hud.bigMsg(m.D.name, '보스 등장', 3); }
}
function mobTarget(m) {
  if (m.target && (m.target.dead || m.targetT <= 0)) m.target = null;
  return m.target || G.player;
}
function eyeOf(e) { return e === G.player ? e.y + e.eyeH : e.y + e.h * 0.8; }
function midOf(e) { return e.y + e.h * 0.55; }

function canSee(m, t, full) {
  const dx = t.x - m.x, dz = t.z - m.z, d = Math.hypot(dx, dz);
  if (d > 48) return false;
  if (!full) { const fwd = Math.atan2(dx, dz); const da = Math.abs(((fwd - m.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI); if (da > Math.PI * 0.55 && d > 3) return false; }
  if (t === G.player && t.pw.invis > 0 && d > 6 && Math.random() < 0.6) return false;
  return world.los(m.x, eyeOf(m), m.z, t.x, eyeOf(t), t.z);
}

function thinkMob(m, dt) {
  const D = m.D, P = G.player, dm = DIFFS[G.diff];
  m.flash = Math.max(0, m.flash - dt * 6);
  if (m.dead) { m.dieT += dt; if (m.fly) groundMob(m, dt); return; }
  m.targetT -= dt;
  const L = G.L;
  if (m.state === 'idle') {
    m.lookT -= dt;
    if (m.lookT <= 0) {
      m.lookT = 0.25 + Math.random() * 0.25;
      if (!P.dead && canSee(m, P, m.boss)) wake(m, P);
      else if (m.boss && L.rm[world.cellOf(P.x, P.z)] === m.room) wake(m, P);
    }
    groundMob(m, dt);
    return;
  }
  const T = mobTarget(m);
  if (m.state === 'pain') { m.painT -= dt; if (m.painT <= 0) m.state = 'chase'; groundMob(m, dt); return; }
  if (m.state === 'atk') {
    m.atkT += dt;
    const dur = m.atkDur;
    if (m.atkKind === 'leap') {
      m.leapT -= dt;
      for (let s = 0; s < 4; s++) world.slide(m, m.vx * dt / 4, m.vz * dt / 4, { step: 0.9 });
      if (!m.fired && Math.hypot(T.x - m.x, T.z - m.z) < m.r + (T.r || 0.4) + 0.5 && Math.abs(midOf(T) - midOf(m)) < 1.5) { m.fired = 1; damageEnt(T, rint(...D.mdmg), m, 'melee'); sndAt('punch', m.x, m.z, 0.8); }
      if (m.leapT <= 0) { m.state = 'chase'; m.vx = m.vz = 0; m.cdAtk = rnd(0.6, 1.4) * dm.cd; }
      groundMob(m, dt);
      return;
    }
    faceTo(m, T, dt * 8);
    const shots = m.shots || 1;
    if (m.fired < shots && m.atkT >= dur * (0.4 + m.fired * (0.5 / shots))) { doMobAttack(m, T); m.fired++; }
    if (m.laser) updateLaser(m, dt);
    if (m.atkT >= dur) {
      if (m.atkKind === 'burst' && m.burstN > 0 && m.see && !T.dead) { m.burstN--; m.atkT = dur * 0.35; m.fired = 0; }
      else { m.state = 'chase'; m.cdAtk = (m.boss ? rnd(0.9, 1.8) * (1 - m.hpPhase * 0.2) : rnd(0.8, 2.2)) * dm.cd; if (m.laser) endLaser(m); }
    }
    groundMob(m, dt);
    return;
  }
  if (m.state === 'flee') { m.fleeT -= dt; moveMob(m, dt, true); if (m.fleeT <= 0) vanish(m); groundMob(m, dt); return; }
  if (T.dead && T === P) { m.state = 'idle'; return; }
  m.losT -= dt;
  const dist = Math.hypot(T.x - m.x, T.z - m.z);
  if (m.losT <= 0) {
    m.losT = 0.2;
    m.see = world.los(m.x, eyeOf(m), m.z, T.x, eyeOf(T), T.z);
    m.cdAtk -= 0.2;
    if (m.see && m.cdAtk <= 0 && !T.dead) chooseAttack(m, T, dist);
  }
  m.actT -= dt; if (m.actT <= 0) { m.actT = rnd(4, 10); if (dist < 30) sndAt(m.type + '_active', m.x, m.z, 0.6); }
  if (m.boss) bossTick(m, T, dt, dist);
  if (m.state === 'chase') moveMob(m, dt, false);
  groundMob(m, dt);
}
function faceTo(m, T, k) {
  const want = Math.atan2(T.x - m.x, T.z - m.z);
  const d = ((want - m.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  m.yaw += clamp(d, -k, k);
}
function chooseAttack(m, T, dist) {
  const D = m.D;
  if (m.boss) return bossAttack(m, T, dist);
  if (D.atk.includes('melee') && dist < (D.mrange || 1.6) + m.r && Math.abs(T.y - m.y) < 1.4) return startAtk(m, 'melee');
  if (D.atk.includes('leap') && dist < 9 && dist > 2 && Math.abs(T.y - m.y) < 1 && Math.random() < 0.55) return startAtk(m, 'leap');
  const ranged = D.atk.find((a) => a === 'hit' || a === 'miss' || a === 'burst' || a === 'spawn');
  if (!ranged) return;
  const p = clamp(1.1 - dist / 26, 0.12, 0.85) * (G.diff === 'nightmare' ? 1.4 : 1);
  if (Math.random() < p) startAtk(m, ranged);
}
function startAtk(m, kind) {
  m.state = 'atk'; m.atkKind = kind; m.atkT = 0; m.fired = 0; m.shots = 1; m.alt = false;
  m.atkDur = m.D.adur * (G.diff === 'nightmare' ? 0.75 : 1);
  if (kind === 'burst') m.burstN = rint(3, 6);
  if (kind === 'leap') {
    const T = mobTarget(m), dx = T.x - m.x, dz = T.z - m.z, d = Math.hypot(dx, dz) || 1, sp = m.type === 'stalker' ? 13 : 11;
    m.vx = dx / d * sp; m.vz = dz / d * sp; m.vy = 4; m.leapT = Math.min(0.8, d / sp + 0.1);
    sndAt(m.type + '_atk', m.x, m.z, 1);
  }
  if (kind === 'melee') sndAt(m.type + '_atk', m.x, m.z, 0.7);
}
function doMobAttack(m, T) {
  const D = m.D, k = m.atkKind;
  if (m.boss) return bossFire(m, T);
  if (k === 'melee') {
    if (Math.hypot(T.x - m.x, T.z - m.z) < (D.mrange || 1.6) + m.r + 0.4 && Math.abs(T.y - m.y) < 1.6) { damageEnt(T, rint(...D.mdmg), m, 'melee'); sndAt('punch', m.x, m.z, 0.9); }
    else sndAt('swing', m.x, m.z, 0.5);
  } else if (k === 'hit' || k === 'burst') {
    sndAt(m.type === 'trooper' ? 'shotgun' : m.type === 'gunner' ? 'chaingun' : 'pistol', m.x, m.z, 0.9);
    for (let i = 0; i < (D.pellets || 1); i++) mobHitscan(m, T, D.spread * (T === G.player && G.player.pw.invis > 0 ? 4 : 1), D.hdmg);
    muzzle(m);
  } else if (k === 'miss') {
    fireProj(m, D.proj, T, D.pdmg);
    sndAt(D.proj === 'acidball' ? 'spit' : 'fireball', m.x, m.z, 0.9);
  } else if (k === 'spawn') {
    for (let i = 0; i < 2; i++) spawnMinion(m, 'crawler');
  }
}
function muzzle(m) { world.pulseLight(m.x, m.y + m.h * 0.7, m.z, 0xffc070, 3, 0.08, 9); }
function mobHitscan(m, T, spread, dmg) {
  const ox = m.x, oy = m.y + m.h * 0.7, oz = m.z;
  let dx = T.x + rnd(-0.3, 0.3) - ox, dy = midOf(T) - oy, dz = T.z + rnd(-0.3, 0.3) - oz;
  const d = Math.hypot(dx, dy, dz); dx /= d; dy /= d; dz /= d;
  const a = rnd(-spread, spread) * 2, cs = Math.cos(a), sn = Math.sin(a);
  const ndx = dx * cs - dz * sn, ndz = dx * sn + dz * cs;
  shootRay(ox, oy, oz, ndx, dy + rnd(-spread, spread), ndz, 60, rint(...dmg), m);
}
function spawnMinion(m, type) {
  if (G.spawnedAlive >= 14) return;
  const a = m.yaw + rnd(-0.9, 0.9), d = m.r + MOBS[type].r + 0.8;
  const x = m.x + Math.sin(a) * d, z = m.z + Math.cos(a) * d;
  const fy = G.L.fl[world.cellOf(x, z)];
  if (!world.fits(x, z, MOBS[type].r, fy, MOBS[type].h, { step: 3 })) return;
  const n = makeMob(type, x, z, fy, { spawned: true }); n.state = 'chase'; n.cdAtk = 0.6; G.spawnedAlive++;
  addFx('tfog', x, fy, z, 1.8, 0.5);
  sndAt('tele', x, z, 0.6);
}
function vanish(m) {
  m.dead = true; m.gone = true; addFx('tfog', m.x, m.y, m.z, 2.4, 0.6); sndAt('tele', m.x, m.z, 1);
  hud.msg('Specimen-09B가 어둠 속으로 사라졌다…', '#ff9a9a');
}
function moveMob(m, dt, flee) {
  const D = m.D, T = mobTarget(m), L = G.L, W = L.W;
  const spd = D.spd * DIFFS[G.diff].spd * (m.chargeT > 0 ? 2.2 : 1);
  m.dirT -= dt;
  const dx = T.x - m.x, dz = T.z - m.z, dist = Math.hypot(dx, dz);
  if (m.dirT <= 0) {
    m.dirT = rnd(0.25, 0.6);
    const ci = world.cellOf(m.x, m.z);
    const direct = m.see && dist < 14 && (m.fly || Math.abs(T.y - m.y) < 0.6);
    const nbs = [1, -1, W, -W, W + 1, W - 1, -W + 1, -W - 1];
    if (flee) {
      const fl = world.flow(world.cellOf(T.x, T.z), m.fly);
      let best = -1, bv = -1;
      for (const o of nbs) { const j = ci + o; if (fl[j] !== 65535 && fl[j] > bv) { bv = fl[j]; best = j; } }
      if (best >= 0) m.dir = Math.atan2(((best % W) + 0.5) * S - m.x, (((best / W) | 0) + 0.5) * S - m.z);
    } else if (direct) m.dir = Math.atan2(dx, dz) + rnd(-0.5, 0.5) * (dist > 4 ? 1 : 0.2);
    else {
      const fl = world.flow(world.cellOf(T.x, T.z), m.fly);
      let best = -1, bv = fl[ci];
      for (const o of nbs) { const j = ci + o; if (fl[j] < bv) { bv = fl[j]; best = j; } }
      if (best >= 0) {
        const dI = L.door[best]; if (dI >= 0) { const Dd = L.doors[dI]; if (!Dd.key && !Dd.secret && Dd.state === 'closed') openDoor(dI, true); }
        m.dir = Math.atan2(((best % W) + 0.5) * S - m.x, (((best / W) | 0) + 0.5) * S - m.z) + rnd(-0.25, 0.25);
      } else m.dir = Math.atan2(dx, dz) + rnd(-1.2, 1.2);
    }
  }
  if (!flee && dist < m.r + (T.r || 0.4) + 0.15) { faceTo(m, T, dt * 6); return; }
  const vx = Math.sin(m.dir) * spd * dt, vz = Math.cos(m.dir) * spd * dt;
  m.hitX = m.hitZ = false;
  const moved = world.slide(m, vx, vz, m.fly ? { fly: true } : { noDrop: m.boss ? 0.6 : 1.6 });
  if (!moved || (m.hitX && m.hitZ)) { m.dirT = 0; m.dir += rnd(1, 2.5) * (Math.random() < 0.5 ? 1 : -1); }
  else m.animT += dt * spd * 1.4;
  const d = ((Math.atan2(vx, vz) - m.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI; m.yaw += clamp(d, -dt * 10, dt * 10);
  m.flip = Math.sin(m.yaw - G.player.yaw) > 0;
}
function groundMob(m, dt) {
  const sp = world.span(m.x, m.z, m.r * 0.6);
  if (m.fly) {
    if (m.dead) { m.vy -= 16 * dt; m.y += m.vy * dt; if (m.y < sp.f) { m.y = sp.f; m.vy = 0; } return; }
    const T = mobTarget(m);
    const want = clamp(T.y + (m.boss ? 1.5 : 0.8), sp.f + 0.2, sp.c - m.h - 0.1);
    m.y += clamp(want - m.y, -2.5 * dt, 2.5 * dt);
    if (m.y < sp.f) m.y = sp.f;
    return;
  }
  if (m.y > sp.f + 0.001 || m.vy > 0) { m.vy -= 18 * dt; m.y += m.vy * dt; if (m.y <= sp.f) { m.y = sp.f; m.vy = 0; } }
  else { m.y += (sp.f - m.y) * Math.min(1, dt * 14); if (Math.abs(sp.f - m.y) < 0.01) m.y = sp.f; m.vy = 0; }
}

// ---------------------------------------------------------------------------
// 보스
// ---------------------------------------------------------------------------
function bossTick(m, T, dt, dist) {
  const f = m.hp / m.maxhp;
  if (G.bossBar && G.bossBar.m === m) G.bossBar.hp = m.hp;
  const phase = f < 0.34 ? 2 : f < 0.67 ? 1 : 0;
  if (phase > m.hpPhase) {
    m.hpPhase = phase;
    const adds = { warden: ['guard', 'guard', 'trooper'], queen: ['crawler', 'crawler', 'crawler', 'crawler'], colossus: ['brute', 'spitter'], overmind: ['floater', 'gunner', 'gunner'], apex: ['knight', 'brute', 'brute'] }[m.type] || [];
    for (const t of adds) spawnMinion(m, t);
    hud.msg(phase === 1 ? `${m.D.name} — 분노한다!` : `${m.D.name} — 폭주한다!`, '#ff7a5a');
    world.pulseLight(m.x, m.y + 2, m.z, 0xff3020, 6, 0.6, 20);
  }
  if (m.type === 'queen' && m.chargeT <= 0 && dist > 9 && Math.random() < dt * 0.25) { m.chargeT = 1.4; sndAt('queen_sight', m.x, m.z, 1); }
  m.chargeT -= dt;
}
function bossAttack(m, T, dist) {
  const ty = m.type, ph = m.hpPhase, r = Math.random();
  if (dist < (m.D.mrange || 0) + m.r && Math.abs(T.y - m.y) < 2 && ty !== 'overmind') return startBoss(m, 'melee', false, 1);
  if (ty === 'warden') return r < 0.6 ? startBoss(m, 'cannon', false, 3 + ph) : startBoss(m, 'pods', true, 1);
  if (ty === 'queen') return r < 0.55 ? startBoss(m, 'spray', false, 1 + ph) : r < 0.8 ? startBoss(m, 'brood', true, 1) : startBoss(m, 'spray', false, 2);
  if (ty === 'colossus') return r < 0.5 ? startBoss(m, 'slam', false, 1 + (ph > 1 ? 1 : 0)) : startBoss(m, 'shards', true, 2 + ph);
  if (ty === 'overmind') return r < 0.45 ? startBoss(m, 'laser', true, 1) : r < 0.85 ? startBoss(m, 'orbs', false, 2 + ph) : startBoss(m, 'summon', false, 1);
  if (ty === 'apex') { const opts = ['fan', 'slam', 'laser', 'fan', 'laserLow', 'summon']; return startBoss(m, opts[(Math.random() * (ph >= 1 ? 6 : 4)) | 0], r < 0.5, 1 + ph); }
}
function startBoss(m, kind, alt, shots) {
  m.state = 'atk'; m.atkKind = kind; m.atkT = 0; m.fired = 0; m.shots = shots || 1; m.alt = alt;
  m.atkDur = m.D.adur * (kind === 'laser' || kind === 'laserLow' ? 3.2 : kind === 'cannon' ? 1.6 : 1) * (1 - m.hpPhase * 0.12);
  if (kind === 'laser' || kind === 'laserLow') startLaser(m, kind === 'laserLow');
  sndAt(m.type + '_atk', m.x, m.z, 1);
}
function bossFire(m, T) {
  const k = m.atkKind;
  if (k === 'melee') { if (Math.hypot(T.x - m.x, T.z - m.z) < (m.D.mrange || 3) + m.r + 0.5) { damageEnt(T, rint(...m.D.mdmg), m, 'melee'); sndAt('punch', m.x, m.z, 1); } return; }
  if (k === 'cannon') { fireProj(m, 'flame', T, [15, 40], rnd(-0.06, 0.06)); sndAt('rocket', m.x, m.z, 1); muzzle(m); }
  if (k === 'pods') { for (let i = 0; i < 4; i++) fireProj(m, 'homing', T, [15, 35], (i - 1.5) * 0.35, 1.2); sndAt('rocket', m.x, m.z, 1); }
  if (k === 'spray') { for (let i = -3; i <= 3; i++) fireProj(m, 'acidball', T, [6, 22], i * 0.13); sndAt('spit', m.x, m.z, 1, 0.7); }
  if (k === 'brood') { for (let i = 0; i < 3; i++) spawnMinion(m, 'crawler'); }
  if (k === 'slam') { addWave(m, 11 + m.hpPhase * 2, 26, 30); sndAt('quake', m.x, m.z, 1); G.player.shake = 0.6; }
  if (k === 'shards') { for (let i = -3; i <= 3; i++) fireProj(m, 'shard', T, [8, 24], i * 0.09); sndAt('glass', m.x, m.z, 0.8); }
  if (k === 'orbs') { for (let i = 0; i < 2; i++) fireProj(m, 'homing', T, [15, 30], (i - 0.5) * 0.6, 0.6); sndAt('fireball', m.x, m.z, 1, 0.6); }
  if (k === 'summon') { const t = m.type === 'apex' ? ['knight', 'brute'] : ['floater', 'gunner']; for (const s of t) spawnMinion(m, s); }
  if (k === 'fan') { for (let i = -4; i <= 4; i++) fireProj(m, 'gball', T, [10, 40], i * 0.11); sndAt('fireball', m.x, m.z, 1, 0.5); }
}
// 충격파: 점프로 넘는다
const waveGeo = new THREE.CylinderGeometry(1, 1, 1, 48, 1, true);
function addWave(m, spd, maxR, dmg) {
  const mat = new THREE.MeshBasicMaterial({ color: m.type === 'apex' ? 0xff5030 : 0x9ff0ff, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false, fog: false });
  const mesh = new THREE.Mesh(waveGeo, mat); mesh.renderOrder = 6; world.scene.add(mesh);
  G.waves.push({ x: m.x, z: m.z, y: m.y, r: m.r, spd, maxR, dmg, hit: false, mesh });
}
function clearWaves() {
  for (const w of G.waves) { world.scene.remove(w.mesh); w.mesh.material.dispose(); } G.waves = [];
  for (const b of G.beams) { world.scene.remove(b.mesh); b.mesh.material.dispose(); } G.beams = [];
}
function updateWaves(dt) {
  const P = G.player;
  for (const w of G.waves) {
    w.r += w.spd * dt;
    w.mesh.position.set(w.x, w.y + 0.28, w.z); w.mesh.scale.set(w.r, 0.55, w.r); w.mesh.material.opacity = 0.8 * (1 - w.r / w.maxR);
    if (!w.hit && !P.dead) {
      const d = Math.hypot(P.x - w.x, P.z - w.z);
      if (Math.abs(d - w.r) < 0.6 && P.y < w.y + 0.45 && P.y > w.y - 1.5) { w.hit = true; damageEnt(P, w.dmg, null, 'wave'); P.vy = 4; P.onGround = false; }
    }
  }
  G.waves = G.waves.filter((w) => { if (w.r >= w.maxR) { world.scene.remove(w.mesh); w.mesh.material.dispose(); return false; } return true; });
}
// 레이저: 높은 레이저는 앉아서, 낮은 레이저는 점프로 피한다
function startLaser(m, low) {
  const T = mobTarget(m);
  const base = Math.atan2(T.x - m.x, T.z - m.z), dir = Math.random() < 0.5 ? 1 : -1;
  const mat = new THREE.MeshBasicMaterial({ color: 0xff2a1a, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 1), mat); mesh.renderOrder = 6; world.scene.add(mesh);
  const floorY = G.L.fl[world.cellOf(T.x, T.z)];
  m.laser = { a0: base - 1.3 * dir, a1: base + 1.3 * dir, t: 0, y: floorY + (low ? 0.32 : 1.3), low, mesh, tick: 0, warn: 0.7 };
  G.beams.push(m.laser);
  sndAt('laser', m.x, m.z, 1);
  hud.msg(low ? '낮은 레이저 — 점프!' : '레이저 — 앉아서 피하라!', '#ff8a7a');
}
function updateLaser(m, dt) {
  const B = m.laser, P = G.player;
  B.t += dt;
  const dur = m.atkDur - 0.2;
  const k = clamp((B.t - B.warn) / Math.max(0.1, dur - B.warn), 0, 1);
  const a = B.a0 + (B.a1 - B.a0) * k;
  const dx = Math.sin(a), dz = Math.cos(a);
  const ox = m.x + dx * m.r, oz = m.z + dz * m.r;
  const hit = world.ray(ox, B.y, oz, dx, 0, dz, 60);
  const len = hit ? hit.t : 60;
  const thick = B.t < B.warn ? 0.4 : 1.6;
  B.mesh.scale.set(thick, thick, len);
  B.mesh.position.set(ox + dx * len / 2, B.y, oz + dz * len / 2); B.mesh.rotation.set(0, a, 0);
  B.mesh.material.opacity = B.t < B.warn ? 0.35 + 0.3 * Math.sin(B.t * 40) : 0.95;
  if (B.t < B.warn || P.dead) return;
  const px = P.x - ox, pz = P.z - oz, along = px * dx + pz * dz;
  if (along > 0 && along < len) {
    const perp = Math.abs(px * dz - pz * dx);
    if (perp < P.r + 0.15 && B.y > P.y && B.y < P.y + P.h) { B.tick -= dt; if (B.tick <= 0) { B.tick = 0.12; damageEnt(P, 9, m, 'laser'); } }
  }
  if (Math.random() < 0.5) addFx('spark', ox + dx * len, B.y, oz + dz * len, 0.6, 0.15);
}
function endLaser(m) { if (!m.laser) return; world.scene.remove(m.laser.mesh); m.laser.mesh.material.dispose(); G.beams = G.beams.filter((b) => b !== m.laser); m.laser = null; }

// ---------------------------------------------------------------------------
// 피해·죽음
// ---------------------------------------------------------------------------
function damageEnt(e, dmg, src, kind) {
  if (!e || e.dead) return;
  if (e === G.player) return hurtPlayer(dmg, src, kind);
  if (e.barrel) return hurtBarrel(e, dmg, src);
  hurtMob(e, dmg, src, kind);
}
function hurtMob(m, dmg, src, kind) {
  if (m.dead) return;
  m.hp -= dmg; m.flash = 1;
  if (m.boss && G.bossBar && G.bossBar.m === m) G.bossBar.hp = m.hp;
  if (src === G.player) G.hitMarkT = 0.18;
  if (m.state === 'idle') { m.closetOpen = true; wake(m, src && src.D ? src : G.player); }
  // 내분: 다른 종이 때리면 그놈을 노린다 (둠처럼)
  if (src && src.D && src !== m && src.type !== m.type && !src.dead) { m.target = src; m.targetT = 8; }
  if (m.hp <= 0) return killMob(m, dmg, kind);
  if (m.type === 'stalker' && G.chIdx !== 3 && m.hp < m.maxhp * m.D.flee && !m.fleeing) { m.fleeing = true; m.state = 'flee'; m.fleeT = 2.2; sndAt('stalker_pain', m.x, m.z, 1); return; }
  if (Math.random() < m.D.pain && m.state !== 'flee') {
    if (m.laser) endLaser(m);
    m.state = 'pain'; m.painT = m.boss ? 0.15 : 0.24; m.vx = m.vz = 0;
    sndAt(m.type + '_pain', m.x, m.z, 0.9);
  }
}
function killMob(m, dmg, kind) {
  m.dead = true; m.dieT = 0; m.state = 'dead';
  if (m.laser) endLaser(m);
  m.gib = !m.boss && (m.hp < -m.maxhp * 0.6 || (kind === 'splash' && m.hp < -m.maxhp * 0.3) || dmg > m.maxhp * 1.8);
  sndAt(m.gib ? 'gib' : m.type + '_die', m.x, m.z, 1);
  if (m.spawned) G.spawnedAlive = Math.max(0, G.spawnedAlive - 1);
  if (!m.spawned && !(m.type === 'stalker' && G.chIdx !== 3)) G.stats.kills++;
  G.stats.score += Math.round(m.D.score * (m.spawned ? 0.5 : 1));
  if (m.gib) for (let i = 0; i < 5; i++) addFx('gib', m.x + rnd(-0.5, 0.5), m.y + rnd(0.2, m.h * 0.7), m.z + rnd(-0.5, 0.5), 0.6, 0.8, { vy: rnd(2, 5), vx: rnd(-2, 2), vz: rnd(-2, 2), grav: 1 });
  const drop = m.D.drop;
  if (drop) {
    if (drop === 'chaingun' && !G.player.owned.chaingun) G.items.push({ kind: 'weapon', w: 'chaingun', x: m.x, z: m.z, y: m.y, spr: 'w_chaingun', dropped: 1 });
    else { const it = drop === 'shells' ? 'shells' : 'clip'; G.items.push({ kind: 'item', it, x: m.x + rnd(-0.3, 0.3), z: m.z + rnd(-0.3, 0.3), y: m.y, spr: it, dropped: 1 }); }
  }
  if (m.boss) {
    G.bossDead = true; if (G.bossBar) G.bossBar.hp = 0;
    hud.bigMsg(`${m.D.name} 처치!`, G.chIdx === 4 ? '에어록 단말기가 열렸다 — 출구 패드로' : '출구 패드가 활성화됐다', 4);
    world.pulseLight(m.x, m.y + 2, m.z, 0xffa040, 8, 1.2, 26);
    for (let i = 0; i < 6; i++) setTimeout(() => { addFx('boom', m.x + rnd(-1.5, 1.5), m.y + rnd(0.5, m.h), m.z + rnd(-1.5, 1.5), 3, 0.5); sndAt('boom', m.x, m.z, 0.7); }, i * 220);
    hud.mood('grin', 2);
  }
}
function hurtPlayer(dmg, src) {
  const P = G.player; if (P.dead || G.state !== 'play') return;
  if (DEBUG && G.god) return;
  dmg *= DIFFS[G.diff].dmg;
  if (P.pw.invul > 0) return;
  if (P.armor > 0) { let save = P.armorType === 2 ? dmg / 2 : dmg / 3; if (save > P.armor) save = P.armor; P.armor -= save; dmg -= save; if (P.armor <= 0) { P.armor = 0; P.armorType = 0; } }
  P.hp -= dmg;
  P.dmgFlash = Math.min(1.2, P.dmgFlash + dmg / 30 + 0.15);
  if (src && src.x !== undefined) {
    const dx = src.x - P.x, dz = src.z - P.z;
    const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw);
    P.hurtDir = Math.atan2(dx * rx + dz * rz, dx * fx + dz * fz); P.hurtDirT = 1;
    const d = Math.hypot(dx, dz) || 1, push = Math.min(6, dmg * 0.12);
    P.vx -= dx / d * push; P.vz -= dz / d * push;
  }
  if (dmg > 20) hud.mood('ouch', 0.8);
  if (P.hp <= 0) { P.hp = 0; P.dead = true; P.deadT = 0; audio.play('pdie', 0, 1); }
  else if (!P.painSnd || G.time - P.painSnd > 0.35) { audio.play('ppain', 0, 0.8); P.painSnd = G.time; }
}

// ---------------------------------------------------------------------------
// 사격
// ---------------------------------------------------------------------------
function shootRay(ox, oy, oz, dx, dy, dz, maxT, dmg, src, noFx) {
  const wh = world.ray(ox, oy, oz, dx, dy, dz, maxT);
  let bestT = wh ? wh.t : maxT, best = null;
  const a = dx * dx + dz * dz;
  const test = (e) => {
    if (e === src || e.dead || a < 1e-6) return;
    const fx = ox - e.x, fz = oz - e.z;
    const b = 2 * (fx * dx + fz * dz), c = fx * fx + fz * fz - e.r * e.r;
    const disc = b * b - 4 * a * c; if (disc < 0) return;
    const t = (-b - Math.sqrt(disc)) / (2 * a);
    if (t < 0 || t >= bestT) return;
    const y = oy + dy * t; if (y < e.y || y > e.y + e.h) return;
    bestT = t; best = e;
  };
  for (const m of G.mobs) test(m);
  for (const b of G.barrels) test(b);
  if (src !== G.player) test(G.player);
  const hx = ox + dx * bestT, hy = oy + dy * bestT, hz = oz + dz * bestT;
  if (best) {
    damageEnt(best, dmg, src, 'bullet');
    if (!noFx && best !== G.player) {
      const bl = best.barrel ? 'puff' : (best.type === 'spitter' || best.type === 'queen') ? 'gblood' : (best.type === 'colossus' || best.type === 'overmind') ? 'spark' : 'blood';
      addFx(bl, hx - dx * 0.2, hy, hz - dz * 0.2, 0.7, 0.35);
    }
    return best;
  }
  if (wh) {
    if (wh.kind === 'glass' && wh.idx >= 0) hitGlass(wh.idx, dmg);
    if (!noFx) {
      addFx(wh.kind === 'liquid' ? 'splash' : 'puff', wh.x + wh.nx * 0.05 - dx * 0.05, wh.y + (wh.ny || 0) * 0.05, wh.z + wh.nz * 0.05 - dz * 0.05, wh.kind === 'liquid' ? 0.8 : 0.45, 0.28);
      if (Math.random() < 0.3 && wh.kind !== 'liquid') addFx('spark', wh.x - dx * 0.05, wh.y, wh.z - dz * 0.05, 0.35, 0.12);
    }
  }
  return null;
}
function hitGlass(k, dmg) {
  const gl = G.L.glass[k]; if (!gl || gl.hp <= -999) return;
  gl.hp -= dmg;
  if (gl.hp <= 0) {
    const i = gl.cell, x = ((i % G.L.W) + 0.5) * S, z = (((i / G.L.W) | 0) + 0.5) * S, y = G.L.fl[i];
    world.breakGlass(k);
    sndAt(gl.kind === 'grate' ? 'grate' : 'glass', x, z, 1);
    for (let n = 0; n < 8; n++) addFx(gl.kind === 'grate' ? 'puff' : 'shard', x + rnd(-0.8, 0.8), y + rnd(0.3, 2.2), z + rnd(-0.8, 0.8), 0.4, 0.7, { vy: rnd(0, 3), vx: rnd(-2, 2), vz: rnd(-2, 2), grav: 1 });
    if (gl.spawn) { const m = makeMob(gl.spawn, x, z, y, {}); m.state = 'chase'; G.stats.killsTotal++; sndAt(gl.spawn + '_sight', x, z, 1); }
  }
}
function viewDir(yaw, pit, da, db) {
  const y = yaw + (da || 0), p = pit + (db || 0);
  return [-Math.sin(y) * Math.cos(p), Math.sin(p), -Math.cos(y) * Math.cos(p)];
}
// 조준점 색 표시용: 자동 조준이 꺼져 있어도 조준선 위의 적을 찾음
function autoAimSight(P) { const o = OPT.autoaim; OPT.autoaim = true; autoAim(P); OPT.autoaim = o; }
// 수직 자동 조준
function autoAim(P) {
  if (!OPT.autoaim) { G.aimMob = null; return null; }
  let best = null, bd = 1e9;
  const ex = P.x, ey = P.y + P.eyeH, ez = P.z;
  for (const m of G.mobs) {
    if (m.dead) continue;
    const dx = m.x - ex, dz = m.z - ez, d = Math.hypot(dx, dz); if (d > 40 || d < 0.3 || d >= bd) continue;
    const da = Math.abs(((Math.atan2(-dx, -dz) - P.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
    if (da > Math.max(0.06, Math.atan2(m.r, d) * 1.2)) continue;
    if (!world.los(ex, ey, ez, m.x, m.y + m.h * 0.55, m.z)) continue;
    best = m; bd = d;
  }
  G.aimMob = best;
  if (!best) return null;
  return Math.atan2(best.y + best.h * 0.55 - ey, bd);
}
function fireWeapon() {
  const P = G.player, w = WEAPONS[P.weapon];
  if (w.ammo && P.ammo[w.ammo] < w.use) { audio.play('click', 0, 0.6); P.cd = 0.3; autoSwitch(); return; }
  if (w.ammo) P.ammo[w.ammo] -= w.use;
  P.cd = w.cd; P.wAnim = w.anim; P.wAnimI = 0; P.wAnimT = 0;
  soundWake();
  const ex = P.x, ey = P.y + P.eyeH, ez = P.z;
  const aimPitch = autoAim(P);
  const pitch = aimPitch !== null && Math.abs(aimPitch - P.pitch) < 0.5 ? aimPitch : P.pitch;
  if (w.melee) {
    audio.play('swing', 0, 0.7);
    setTimeout(() => {
      if (P.dead || G.player !== P) return;
      const dmg = rint(...w.melee) * (P.pw.berserk > 0 ? 6 : 1);
      const d = viewDir(P.yaw, pitch);
      const hit = shootRay(ex, ey, ez, d[0], d[1], d[2], 2.1, dmg, P, true);
      if (hit) { audio.play('zap', 0, 0.9); audio.play('punch', 0, 0.8); addFx('spark', ex + d[0] * 1.2, ey + d[1] * 1.2 - 0.2, ez + d[2] * 1.2, 0.8, 0.2); }
      else { const wh = world.ray(ex, ey, ez, d[0], d[1], d[2], 2.1); if (wh) { audio.play('zap', 0, 0.5); addFx('spark', wh.x, wh.y, wh.z, 0.5, 0.15); if (wh.kind === 'glass') hitGlass(wh.idx, dmg); } }
    }, 110);
    return;
  }
  if (w.charge) { audio.play('bfgcharge', 0, 0.9); P.charging = w.charge; return; }
  audio.play(w.snd, 0, 0.9);
  P.flashT = 0.07;
  world.pulseLight(ex - Math.sin(P.yaw) * 0.8, ey, ez - Math.cos(P.yaw) * 0.8, w.proj === 'plasma' ? 0x60d0ff : 0xffc070, w.proj === 'plasma' ? 2.2 : 4, 0.08, 12);
  if (w.proj) fireProjPlayer(w.proj, pitch);
  else {
    const first = P.weapon === 'pistol' && P.refireT <= 0;
    for (let i = 0; i < w.pellets; i++) {
      const sp = first ? 0 : w.spread, vs = w.vspread || sp * 0.35;
      const d = viewDir(P.yaw, pitch, rnd(-sp, sp), rnd(-vs, vs));
      shootRay(ex, ey - 0.05, ez, d[0], d[1], d[2], 80, rint(...w.dmg), P);
    }
    P.spreadKick = Math.min(0.06, P.spreadKick + 0.02);
  }
  P.refireT = 0.5;
  if (w.post) setTimeout(() => audio.play(w.post, 0, 0.6), w.post === 'pump' ? 380 : 450);
  P.pitch += 0.012 * (P.weapon === 'sshotgun' ? 3 : P.weapon === 'shotgun' ? 2 : 1);
}
function fireProjPlayer(kind, pitch) {
  const P = G.player, d = viewDir(P.yaw, pitch), D = PROJ[kind];
  G.proj.push({ kind, D, x: P.x + d[0] * 0.6, y: P.y + P.eyeH - 0.25, z: P.z + d[2] * 0.6, vx: d[0] * D.spd, vy: d[1] * D.spd, vz: d[2] * D.spd, owner: P, dmg: D.dmg, life: 6, age: 0, yaw: P.yaw });
}
function fireProj(m, kind, T, dmg, ang, arc) {
  const D = PROJ[kind];
  const ox = m.x + Math.sin(m.yaw) * m.r * 0.8, oy = m.y + m.h * 0.65, oz = m.z + Math.cos(m.yaw) * m.r * 0.8;
  let dx = T.x - ox, dy = midOf(T) - oy, dz = T.z - oz; const d = Math.hypot(dx, dy, dz) || 1;
  dx /= d; dy /= d; dz /= d;
  if (ang) { const c = Math.cos(ang), s = Math.sin(ang); const nx = dx * c + dz * s, nz = -dx * s + dz * c; dx = nx; dz = nz; }
  const sp = D.spd * (G.diff === 'nightmare' ? 1.3 : 1);
  G.proj.push({ kind, D, x: ox, y: oy, z: oz, vx: dx * sp, vy: dy * sp + (arc || 0), vz: dz * sp, owner: m, dmg, life: 8, age: 0 });
}
function updateProj(dt) {
  const P = G.player;
  for (const p of G.proj) {
    if (p.dead) continue;
    p.age += dt; p.life -= dt; if (p.life <= 0) { p.dead = true; continue; }
    if (p.D.homing && p.age > 0.25 && !P.dead) {
      const dx = P.x - p.x, dy = midOf(P) - p.y, dz = P.z - p.z, d = Math.hypot(dx, dy, dz) || 1;
      const sp = Math.hypot(p.vx, p.vy, p.vz), k = Math.min(1, p.D.homing * dt);
      p.vx += (dx / d * sp - p.vx) * k; p.vy += (dy / d * sp - p.vy) * k; p.vz += (dz / d * sp - p.vz) * k;
      const ns = Math.hypot(p.vx, p.vy, p.vz) || 1; p.vx *= sp / ns; p.vy *= sp / ns; p.vz *= sp / ns;
    }
    const sp = Math.hypot(p.vx, p.vy, p.vz) || 1, step = sp * dt;
    const dx = p.vx / sp, dy = p.vy / sp, dz = p.vz / sp;
    const wh = world.ray(p.x, p.y, p.z, dx, dy, dz, step);
    let hitE = null, hitT = wh ? wh.t : step;
    const check = (e) => {
      if (e === p.owner || e.dead) return;
      for (let s = 0; s <= 4; s++) {
        const t = hitT * s / 4, x = p.x + dx * t, y = p.y + dy * t, z = p.z + dz * t;
        if (Math.hypot(x - e.x, z - e.z) < e.r + p.D.size * 0.35 && y > e.y - 0.1 && y < e.y + e.h + 0.1) { hitT = t; hitE = e; return; }
      }
    };
    if (p.owner !== P) check(P);
    for (const m of G.mobs) check(m);
    for (const b of G.barrels) check(b);
    if (hitE) { p.x += dx * hitT; p.y += dy * hitT; p.z += dz * hitT; impact(p, hitE); continue; }
    if (wh) { p.x = wh.x - dx * 0.1; p.y = wh.y - dy * 0.1; p.z = wh.z - dz * 0.1; if (wh.kind === 'glass') hitGlass(wh.idx, 40); impact(p, null); continue; }
    p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    if (p.D.smoke && Math.random() < 0.6) addFx('smoke', p.x - dx * 0.4, p.y, p.z - dz * 0.4, 0.5, 0.6, { vy: 0.4 });
  }
  G.proj = G.proj.filter((p) => !p.dead);
}
function impact(p, e) {
  p.dead = true;
  const D = p.D, own = p.owner;
  if (e) {
    const same = own && own.type && e.type && own.type === e.type;
    if (!same) damageEnt(e, D.bfg ? rint(100, 800) : Array.isArray(p.dmg) ? rint(...p.dmg) : (p.dmg || 10), own, 'proj');
  }
  if (D.splash) explode(p.x, p.y, p.z, D.splash[0], D.splash[1], own);
  else if (D.bfg) bfgBurst(p);
  else { addFx(p.kind === 'acidball' ? 'splash' : D.fx, p.x, p.y, p.z, D.size * 1.4, 0.3); sndAt(p.kind === 'plasma' ? 'impact' : 'splat', p.x, p.z, 0.6); }
  world.pulseLight(p.x, p.y, p.z, D.light || 0xffa040, D.splash ? 5 : 2, D.splash ? 0.35 : 0.15, D.splash ? 14 : 7);
}
function explode(x, y, z, maxDmg, R, src) {
  addFx('boom', x, y - 0.6, z, R * 0.85, 0.55);
  for (let i = 0; i < 3; i++) addFx('smoke', x + rnd(-0.5, 0.5), y, z + rnd(-0.5, 0.5), R * 0.5, 1.1, { vy: 0.8 });
  sndAt('boom', x, z, 1);
  const P = G.player;
  const hitE = (e) => {
    if (e.dead) return;
    const dx = e.x - x, dz = e.z - z, dy = midOf(e) - y, d = Math.max(0, Math.hypot(dx, dz, dy * 0.6) - (e.r || 0.4));
    if (d > R) return;
    if (!world.los(x, y, z, e.x, midOf(e), e.z)) return;
    if (e.boss && src && src.boss) return;
    const dmg = maxDmg * (1 - d / R);
    const k = dmg * 0.11 / (e.boss ? 6 : 1), n = Math.hypot(dx, dz) || 1;
    if (e === P) { P.vx += dx / n * k; P.vz += dz / n * k; if (dy > -1.2) { P.vy = Math.max(P.vy, k * 0.9); P.onGround = false; } }
    damageEnt(e, dmg, src, 'splash');
  };
  hitE(P);
  for (const m of G.mobs) hitE(m);
  for (const b of G.barrels) hitE(b);
  if (Math.hypot(P.x - x, P.z - z) < R * 3) P.shake = Math.max(P.shake || 0, 0.4);
}
function bfgBurst(p) {
  addFx('bfg', p.x, p.y - 1, p.z, 4, 0.6); sndAt('boom', p.x, p.z, 1);
  const P = G.player; if (p.owner !== P) return;
  const yaw = p.yaw;
  for (let i = 0; i < 40; i++) {
    const a = yaw - Math.PI / 4 + (Math.PI / 2) * (i / 39);
    const dx = -Math.sin(a), dz = -Math.cos(a);
    let best = null, bt = 60;
    for (const m of G.mobs) {
      if (m.dead) continue;
      const fx = P.x - m.x, fz = P.z - m.z, b = 2 * (fx * dx + fz * dz), c = fx * fx + fz * fz - m.r * m.r, disc = b * b - 4 * c; if (disc < 0) continue;
      const t = (-b - Math.sqrt(disc)) / 2; if (t < 0 || t > bt) continue;
      if (!world.los(P.x, P.y + P.eyeH, P.z, m.x, m.y + m.h * 0.5, m.z)) continue;
      best = m; bt = t;
    }
    if (best) { let dmg = 0; for (let k = 0; k < 15; k++) dmg += rint(1, 8); damageEnt(best, dmg, P, 'bfg'); addFx('bfg', best.x, best.y + best.h * 0.3, best.z, 1.6, 0.4); }
  }
}
function hurtBarrel(b, dmg, src) {
  if (b.dead || b.boomT >= 0) return;
  b.hp -= dmg; if (b.hp <= 0) { b.boomT = 0.15 + Math.random() * 0.1; b.src = src; }
}

// ---------------------------------------------------------------------------
// 효과
// ---------------------------------------------------------------------------
function addFx(name, x, y, z, size, dur, phys) {
  if (G.fx.length > 450) G.fx.shift();
  const f = { name, x, y, z, size, dur, t: 0, add: !!ADD_FX[name] };
  if (phys) Object.assign(f, phys);
  G.fx.push(f);
}
function updateFx(dt) {
  for (const f of G.fx) {
    f.t += dt;
    if (f.vy !== undefined || f.vx !== undefined) {
      f.x += (f.vx || 0) * dt; f.z += (f.vz || 0) * dt; f.y += (f.vy || 0) * dt;
      if (f.grav) { f.vy -= 14 * dt; const fl = G.L.fl[world.cellOf(f.x, f.z)]; if (f.y < fl) { f.y = fl; f.vy = 0; f.vx = (f.vx || 0) * 0.5; f.vz = (f.vz || 0) * 0.5; } }
    }
  }
  G.fx = G.fx.filter((f) => f.t < f.dur);
}

// ---------------------------------------------------------------------------
// 소리
// ---------------------------------------------------------------------------
function sndAt(name, x, z, vol, pitch) {
  const P = G.player; if (!P) return audio.play(name, 0, vol, pitch);
  const dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz);
  const rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw);
  const pan = d > 0.5 ? (dx * rx + dz * rz) / d * 0.85 : 0;
  audio.play(name, pan, (vol === undefined ? 1 : vol) * Math.pow(clamp(1 - d / 45, 0, 1), 1.4), pitch);
}
let lastSoundWake = -9;
function soundWake() {
  if (G.time - lastSoundWake < 0.6) return; lastSoundWake = G.time;
  const P = G.player, d = world.sound(world.cellOf(P.x, P.z), 26);
  for (const m of G.mobs) { if (m.dead || m.state !== 'idle' || m.ambush) continue; if (d[world.cellOf(m.x, m.z)]) wake(m, P); }
}

// ---------------------------------------------------------------------------
// 문·스위치·리프트·사용
// ---------------------------------------------------------------------------
function openDoor(k, byMob) {
  const d = G.L.doors[k];
  if (d.state === 'opening' || d.state === 'open') { if (d.state === 'open') d.wait = 4.5; return; }
  d.state = 'opening';
  const u = world.doorMeshes[k].userData;
  sndAt('door', u.cx, u.cz, byMob ? 0.7 : 1);
  world.invalidateFlow();
}
function useAction() {
  const P = G.player; if (!P || P.dead || G.state !== 'play') return;
  const d = viewDir(P.yaw, clamp(P.pitch, -0.4, 0.4));
  const hit = world.ray(P.x, P.y + P.eyeH - 0.2, P.z, d[0], d[1] * 0.3, d[2], 2.4);
  const L = G.L;
  if (hit && hit.kind === 'door' && hit.idx >= 0) {
    const D = L.doors[hit.idx];
    if (D.key && !P.keys[D.key]) { audio.play('locked', 0, 0.9); hud.msg(`${KEYNAME[D.key]} 보안 카드가 필요하다`, { B: '#7ab0ff', Y: '#ffe07a', R: '#ff8a8a' }[D.key]); return; }
    if (D.boss && !G.bossWarned) { G.bossWarned = true; hud.msg('묵직한 숨소리가 문 너머에서 들린다…', '#ff9a7a'); }
    openDoor(hit.idx); return;
  }
  if (hit && hit.kind === 'wall') {
    const swk = L.switches.findIndex((s) => s.cell === hit.cell && !s.used);
    if (swk >= 0) {
      const sw = L.switches[swk]; sw.used = true; world.setSwitch(swk, true); audio.play('switch', 0, 1);
      const mv = L.movers[sw.m]; if (mv) { mv.target = mv.hi; mv.speed = mv.speed || 1.2; sndAt('lift', P.x, P.z, 0.8); hud.msg('어딘가에서 기계가 움직인다 — 다리가 올라온다'); }
      return;
    }
  }
  if (hit && (hit.kind === 'mover' || hit.kind === 'step')) {
    const mi = L.mov[hit.cell]; if (mi >= 0) { const mv = L.movers[mi]; if (mv.kind === 'lift' && mv.state === 'top') { mv.state = 'down'; sndAt('lift', P.x, P.z, 0.9); return; } }
  }
  audio.play('oof', 0, 0.4);
}
function springTrap(tag) {
  const L = G.L; let any = false;
  L.movers.forEach((mv) => { if (mv.tag === tag) { mv.target = mv.lo; mv.speed = 3; any = true; } });
  if (!any) return;
  sndAt('door', G.player.x, G.player.z, 1);
  hud.msg('벽이 열린다 — 함정이다!', '#ff8a6a');
  for (const m of G.mobs) if (m.closet === tag && !m.dead) { m.closetOpen = true; m.ambush = false; setTimeout(() => wake(m, G.player), 500 + Math.random() * 500); }
  world.invalidateFlow();
}

// ---------------------------------------------------------------------------
// 아이템
// ---------------------------------------------------------------------------
function giveAmmo(type, n) {
  const P = G.player; if (P.ammo[type] >= P.maxAmmo[type]) return false;
  const had = P.ammo[type];
  P.ammo[type] = Math.min(P.maxAmmo[type], P.ammo[type] + Math.round(n * DIFFS[G.diff].ammo));
  if (had === 0) autoSwitchTo(type);
  return true;
}
function autoSwitchTo(type) {
  const P = G.player, cur = WEAPONS[P.weapon];
  if (cur.ammo && P.ammo[cur.ammo] > 0 && P.weapon !== 'pistol') return;
  const cand = WORDER.filter((w) => P.owned[w] && WEAPONS[w].ammo === type).pop();
  if (cand && WORDER.indexOf(cand) > WORDER.indexOf(P.weapon)) selectWeapon(cand);
}
function pickup(it) {
  const P = G.player; let msg = '', snd = 'item';
  if (it.kind === 'weapon') {
    const had = P.owned[it.w]; const [am, n] = W_PICK[it.w];
    if (had && !giveAmmo(am, it.dropped ? n / 2 : n)) return false;
    if (!had) { P.owned[it.w] = true; giveAmmo(am, it.dropped ? n / 2 : n); selectWeapon(it.w); hud.mood('grin', 1.6); }
    msg = `${WEAPONS[it.w].name}을(를) 얻었다!`; snd = 'weapon';
  } else if (it.kind === 'key') {
    P.keys[it.key] = true; msg = `${KEYNAME[it.key]} 보안 카드를 얻었다`; snd = 'key';
    if (it.trap) setTimeout(() => springTrap(it.trap), 350);
  } else if (it.kind === 'log') {
    if (!G.logs.includes(it.log)) G.logs.push(it.log);
    msg = `블랙박스 로그를 회수했다 (${G.logs.length}/5)`; snd = 'secret';
    G.stats.items++; showLog(DATA.TRUTH_LOGS[it.log]);
  } else {
    const t = it.it; let ok = true;
    switch (t) {
      case 'vial': if (P.hp >= 200) return false; P.hp = Math.min(200, P.hp + 5); msg = '안정제 앰플 (+5)'; snd = 'health'; break;
      case 'medkit': if (P.hp >= 100) return false; P.hp = Math.min(100, P.hp + 25); msg = P.hp < 50 ? '응급 키트 — 정말 필요했다' : '응급 키트 (+25)'; snd = 'health'; break;
      case 'armor1': if (P.armor >= 100) return false; P.armor = 100; P.armorType = 1; msg = '경량 방호 조끼'; break;
      case 'armor2': if (P.armor >= 200) return false; P.armor = 200; P.armorType = 2; msg = '중장갑 방호복!'; break;
      case 'mega': P.hp = 200; P.armor = 200; P.armorType = 2; msg = '나노 재생 캡슐!'; snd = 'power'; break;
      case 'berserk': P.pw.berserk = 9999; P.hp = Math.max(P.hp, 100); selectWeapon('baton'); msg = '아드레날린 폭주! 진압봉이 강해졌다'; snd = 'power'; break;
      case 'invis': P.pw.invis = 30; msg = '광학 위장막 (30초)'; snd = 'power'; break;
      case 'suit': P.pw.suit = 40; msg = '산성 차단 슈트 (40초)'; snd = 'power'; break;
      case 'backpack': if (!P.backpack) { P.backpack = true; for (const k in P.maxAmmo) P.maxAmmo[k] = MAXAMMO[k] * 2; } giveAmmo('bullets', 10); giveAmmo('shells', 4); giveAmmo('rockets', 1); giveAmmo('cells', 20); msg = '탄약 배낭!'; break;
      case 'clip': ok = giveAmmo('bullets', it.dropped ? 5 : 10); msg = '탄창'; break;
      case 'clipbox': ok = giveAmmo('bullets', 50); msg = '탄환 상자'; break;
      case 'shells': ok = giveAmmo('shells', 4); msg = '산탄 4발'; break;
      case 'shells4': ok = giveAmmo('shells', 20); msg = '산탄 상자'; break;
      case 'rocket': ok = giveAmmo('rockets', 1); msg = '로켓 1발'; break;
      case 'rocketbox': ok = giveAmmo('rockets', 5); msg = '로켓 상자'; break;
      case 'cells': ok = giveAmmo('cells', 20); msg = '에너지 셀'; break;
      case 'cellpack': ok = giveAmmo('cells', 100); msg = '대형 셀 팩'; break;
      case 'ammobox': { const a = giveAmmo('bullets', 20), b = giveAmmo('shells', 4), c = P.owned.launcher ? giveAmmo('rockets', 1) : false, e = (P.owned.plasma || P.owned.sterilizer) ? giveAmmo('cells', 20) : false; ok = a || b || c || e; msg = '보급 상자'; break; }
      default: ok = false;
    }
    if (!ok) return false;
    if (ITEM_SPECIAL[t]) G.stats.items++;
  }
  audio.play(snd, 0, 0.9); hud.msg(msg, it.kind === 'weapon' ? '#ffe07a' : '#d8ffd0');
  P.bonusFlash = 0.5;
  return true;
}
function showLog(L0) {
  if (!L0) return;
  $('logTitle').textContent = L0.title; $('logBody').textContent = L0.body; $('logBox').classList.add('on');
  clearTimeout(showLog.t); showLog.t = setTimeout(() => $('logBox').classList.remove('on'), 9000);
}

// ---------------------------------------------------------------------------
// 무기 바꾸기
// ---------------------------------------------------------------------------
function selectWeapon(w) { const P = G.player; if (!P.owned[w] || P.weapon === w || P.pendW === w) return; P.pendW = w; }
function autoSwitch() {
  const P = G.player;
  for (const w of ['plasma', 'chaingun', 'sshotgun', 'shotgun', 'launcher', 'pistol', 'baton']) {
    const W = WEAPONS[w]; if (!P.owned[w]) continue;
    if (!W.ammo || P.ammo[W.ammo] >= W.use) { if (w !== P.weapon) selectWeapon(w); return; }
  }
}
function cycleWeapon(dir) {
  const P = G.player; if (!P) return; const own = WORDER.filter((w) => P.owned[w]);
  let i = own.indexOf(P.pendW || P.weapon); i = (i + dir + own.length) % own.length; selectWeapon(own[i]);
}
function slotWeapon(s) {
  const P = G.player; const opts = WORDER.filter((w) => WEAPONS[w].slot === s && P.owned[w]);
  if (!opts.length) return;
  const i = opts.indexOf(P.pendW || P.weapon); selectWeapon(opts[(i + 1) % opts.length]);
}

// ---------------------------------------------------------------------------
// 입력
// ---------------------------------------------------------------------------
const keys = {};
const IN = { lookX: 0, lookY: 0, fire: false, jumpTap: false, crouchToggle: false };
let pointerLocked = false;
addEventListener('keydown', (e) => {
  if (e.target && e.target.tagName === 'INPUT') return;
  keys[e.code] = true;
  if (G.state === 'play') {
    if (/^Digit[1-7]$/.test(e.code)) slotWeapon(+e.code.slice(5));
    if (e.code === 'KeyQ') { const P = G.player; if (P.owned[P.lastW]) selectWeapon(P.lastW); }
    if (e.code === 'Tab' || e.code === 'KeyM') G.mapOpen = !G.mapOpen;
    if (e.code === 'KeyE') useAction();
    if (e.code === 'KeyF') { OPT.light = !OPT.light; saveOpt(); hud.msg(OPT.light ? '손전등 켬' : '손전등 끔'); }
    if (e.code === 'Equal' || e.code === 'NumpadAdd') G.mapZoom = Math.min(20, G.mapZoom + 1);
    if (e.code === 'Minus' || e.code === 'NumpadSubtract') G.mapZoom = Math.max(3, G.mapZoom - 1);
    if (e.code === 'Escape' || e.code === 'KeyP') pause();
    if (DEBUG && e.code === 'KeyG') { G.god = !G.god; hud.msg('god ' + G.god); }
    if (DEBUG && e.code === 'KeyK') { for (const m of G.mobs) if (!m.dead && Math.hypot(m.x - G.player.x, m.z - G.player.z) < 30) killMob(m, 999, 'debug'); }
    if (DEBUG && e.code === 'KeyI') { const P = G.player; WORDER.forEach((w) => { P.owned[w] = true; }); for (const k in P.ammo) P.ammo[k] = P.maxAmmo[k]; P.keys = { B: 1, Y: 1, R: 1 }; }
    if (['Space', 'Tab', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
  } else if (G.state === 'pause' && (e.code === 'Escape' || e.code === 'KeyP')) resume();
  else if (G.state === 'intro' && (e.code === 'Enter' || e.code === 'Space')) startPlay();
});
addEventListener('keyup', (e) => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; IN.fire = false; });
glc.addEventListener('mousedown', (e) => {
  if (G.state !== 'play' || isTouch) return;
  if (!pointerLocked && glc.requestPointerLock) { glc.requestPointerLock(); return; }
  if (e.button === 0) IN.fire = true;
  if (e.button === 2) useAction();
});
addEventListener('mouseup', (e) => { if (e.button === 0) IN.fire = false; });
glc.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('pointerlockchange', () => { pointerLocked = document.pointerLockElement === glc; if (!pointerLocked && G.state === 'play' && !isTouch) pause(); });
addEventListener('mousemove', (e) => { if (pointerLocked && G.state === 'play') { IN.lookX += e.movementX; IN.lookY += e.movementY; } });
addEventListener('wheel', (e) => { if (G.state === 'play') cycleWeapon(e.deltaY > 0 ? 1 : -1); }, { passive: true });

const touch = { stick: null, look: null, sx: 0, sy: 0, vx: 0, vy: 0 };
function setupTouch() {
  const tz = $('touch'); if (!isTouch) { tz.remove(); return; }
  tz.classList.add('on');
  const stick = $('stick'), knob = $('knob'), lookZ = $('lookZone');
  const moveStick = (t) => { const R = stick.offsetWidth * 0.42; let dx = t.clientX - touch.sx, dy = t.clientY - touch.sy; const d = Math.hypot(dx, dy); if (d > R) { dx *= R / d; dy *= R / d; } touch.vx = dx / R; touch.vy = dy / R; knob.style.transform = `translate(${dx}px,${dy}px)`; };
  stick.addEventListener('touchstart', (e) => { const t = e.changedTouches[0]; touch.stick = t.identifier; const r = stick.getBoundingClientRect(); touch.sx = r.left + r.width / 2; touch.sy = r.top + r.height / 2; moveStick(t); e.preventDefault(); }, { passive: false });
  lookZ.addEventListener('touchstart', (e) => { const t = e.changedTouches[0]; if (touch.look === null) { touch.look = t.identifier; touch.lx = t.clientX; touch.ly = t.clientY; } e.preventDefault(); }, { passive: false });
  addEventListener('touchmove', (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === touch.stick) moveStick(t);
      if (t.identifier === touch.look) { IN.lookX += (t.clientX - touch.lx) * 1.6; IN.lookY += (t.clientY - touch.ly) * 1.6; touch.lx = t.clientX; touch.ly = t.clientY; }
    }
    if (G.state === 'play') e.preventDefault();
  }, { passive: false });
  const end = (e) => { for (const t of e.changedTouches) { if (t.identifier === touch.stick) { touch.stick = null; touch.vx = touch.vy = 0; knob.style.transform = ''; } if (t.identifier === touch.look) touch.look = null; } };
  addEventListener('touchend', end); addEventListener('touchcancel', end);
  tz.querySelectorAll('[data-b]').forEach((b) => {
    const k = b.dataset.b;
    b.addEventListener('touchstart', (e) => {
      e.preventDefault(); e.stopPropagation(); b.classList.add('dn'); audio.init();
      if (k === 'fire') { IN.fire = true; const t = e.changedTouches[0]; b._id = t.identifier; b._x = t.clientX; b._y = t.clientY; }
      if (k === 'jump') IN.jumpTap = true;
      if (k === 'crouch') { IN.crouchToggle = !IN.crouchToggle; b.classList.toggle('lit', IN.crouchToggle); }
      if (k === 'use') useAction();
      if (k === 'next') cycleWeapon(1);
      if (k === 'map') G.mapOpen = !G.mapOpen;
      if (k === 'pause') pause();
    }, { passive: false });
    // 발사 버튼을 누른 채 끌면 시점도 돈다
    b.addEventListener('touchmove', (e) => { if (k !== 'fire') return; for (const t of e.changedTouches) if (t.identifier === b._id) { IN.lookX += (t.clientX - b._x) * 1.4; IN.lookY += (t.clientY - b._y) * 1.4; b._x = t.clientX; b._y = t.clientY; } e.preventDefault(); e.stopPropagation(); }, { passive: false });
    const up = (e) => { b.classList.remove('dn'); if (k === 'fire') IN.fire = false; e.preventDefault(); };
    b.addEventListener('touchend', up); b.addEventListener('touchcancel', up);
  });
}

const padPrev = {};
function readPad() {
  const pads = navigator.getGamepads ? navigator.getGamepads() : []; const p = pads && pads[0]; if (!p) return null;
  const dz = (v) => (Math.abs(v) < 0.18 ? 0 : v);
  const btn = (i) => !!(p.buttons[i] && p.buttons[i].pressed);
  const tap = (i) => { const v = btn(i), was = padPrev[i]; padPrev[i] = v; return v && !was; };
  if (G.state === 'play') { if (tap(2)) useAction(); if (tap(3) || tap(5)) cycleWeapon(1); if (tap(4)) cycleWeapon(-1); if (tap(8)) G.mapOpen = !G.mapOpen; if (tap(9)) pause(); }
  return { mx: dz(p.axes[0]), mz: dz(p.axes[1]), lx: dz(p.axes[2] || 0), ly: dz(p.axes[3] || 0), fire: btn(7) || btn(6), jump: btn(0), crouch: btn(1) || btn(10) };
}

// ---------------------------------------------------------------------------
// 플레이어 갱신
// ---------------------------------------------------------------------------
function updatePlayer(dt) {
  const P = G.player, L = G.L, pad = readPad();
  const sens = 0.0022 * OPT.sens;
  P.yaw -= IN.lookX * sens; P.pitch -= IN.lookY * sens * (OPT.invert ? -1 : 1);
  IN.lookX = IN.lookY = 0;
  if (pad) { P.yaw -= pad.lx * dt * 2.8 * OPT.sens; P.pitch -= pad.ly * dt * 2.0 * OPT.sens; }
  if (keys.ArrowLeft) P.yaw += dt * 2.4; if (keys.ArrowRight) P.yaw -= dt * 2.4;
  P.pitch = clamp(P.pitch, -1.25, 1.25);
  if (P.dead) {
    P.deadT += dt; P.eyeH = Math.max(0.25, P.eyeH - dt * 2.2); P.pitch = Math.min(0.3, P.pitch + dt * 0.4);
    P.vx *= 0.9; P.vz *= 0.9; groundPlayer(dt);
    if (P.deadT > 2.2 && G.state === 'play') showDead();
    return;
  }
  let ix = 0, iz = 0;
  if (keys.KeyW || keys.ArrowUp) iz -= 1; if (keys.KeyS || keys.ArrowDown) iz += 1;
  if (keys.KeyA) ix -= 1; if (keys.KeyD) ix += 1;
  if (touch.stick !== null) { ix += touch.vx; iz += touch.vy; }
  if (pad) { ix += pad.mx; iz += pad.mz; }
  const il = Math.hypot(ix, iz); if (il > 1) { ix /= il; iz /= il; }
  const wantCrouch = keys.KeyC || keys.ControlLeft || IN.crouchToggle || (pad && pad.crouch);
  const sp0 = world.span(P.x, P.z, P.r);
  if (wantCrouch) P.crouch = true;
  else if (P.crouch && sp0.c - P.y >= 1.76) P.crouch = false;
  P.h = P.crouch ? 1.0 : 1.75;
  const walk = keys.ShiftLeft || keys.ShiftRight;
  const maxSp = P.crouch ? 3.0 : walk ? 3.8 : 7.0;
  const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw);
  const tx = (fx * -iz + rx * ix) * maxSp, tz = (fz * -iz + rz * ix) * maxSp;
  const ice = L.haz[sp0.cell] === 2 && P.onGround;
  const k = P.onGround ? (ice ? 1.6 : 11) : 2.2;
  P.vx += (tx - P.vx) * Math.min(1, k * dt); P.vz += (tz - P.vz) * Math.min(1, k * dt);
  const steps = Math.ceil(Math.hypot(P.vx, P.vz) * dt / 0.25) || 1;
  for (let s = 0; s < steps; s++) {
    P.hitX = P.hitZ = false;
    world.slide(P, P.vx * dt / steps, P.vz * dt / steps, { step: P.onGround ? LV.STEP : LV.STEP + 0.1 });
    if (P.hitX) P.vx *= 0.3; if (P.hitZ) P.vz *= 0.3;
    pushOut(P);
  }
  const jump = keys.Space || IN.jumpTap || (pad && pad.jump);
  IN.jumpTap = false;
  if (jump && P.onGround && !P.jumpHeld && sp0.c - P.y > P.h + 0.3) { P.vy = 5.7; P.onGround = false; audio.play('jump', 0, 0.5); }
  P.jumpHeld = !!jump;
  groundPlayer(dt);
  P.eyeH += ((P.crouch ? 0.88 : 1.62) - P.eyeH) * Math.min(1, dt * 12);
  const hs = Math.hypot(P.vx, P.vz);
  P.bobAmt += ((P.onGround ? Math.min(1, hs / 7) : 0) - P.bobAmt) * Math.min(1, dt * 8);
  P.bob += dt * hs * 1.35;
  if (P.onGround && hs > 1.5) { P.stepT -= dt * hs; if (P.stepT <= 0) { P.stepT = 2.4; audio.play('step', 0, 0.35, rnd(0.8, 1.2)); } }
  const cell = world.cellOf(P.x, P.z);
  if (L.haz[cell] === 1 && P.y <= L.fl[cell] + 0.05) {
    P.acidT -= dt;
    if (P.acidT <= 0) { P.acidT = 1; if (P.pw.suit <= 0) { hurtPlayer(G.diff === 'easy' ? 8 : 10, null); P.acidFlash = 1; audio.play('acid', 0, 0.7); } }
  } else P.acidT = Math.min(P.acidT, 0.3);
  const sid = L.sec[cell];
  if (sid >= 0 && !L.secrets[sid].found) { L.secrets[sid].found = true; G.stats.secrets++; audio.play('secret', 0, 1); hud.bigMsg('비밀 구역을 찾았다!', `${G.stats.secrets} / ${G.stats.secretsTotal}`, 2.5); G.stats.score += 250; }
  const mi = L.mov[cell];
  if (mi >= 0) { const mv = L.movers[mi]; if (mv.kind === 'lift' && mv.state === 'top' && Math.abs(P.y - mv.cur) < 0.05) { P.liftT = (P.liftT || 0) + dt; if (P.liftT > 0.5) { mv.state = 'down'; sndAt('lift', P.x, P.z, 0.9); P.liftT = 0; } } else P.liftT = 0; }
  if (L.exitc[cell] && P.onGround) tryExit();
  for (const d of L.doors) d.blocked = false;
  const markBlock = (e) => { const di = L.door[world.cellOf(e.x, e.z)]; if (di >= 0) L.doors[di].blocked = true; };
  markBlock(P); for (const m of G.mobs) if (!m.dead) markBlock(m);
  updateWeapon(dt, pad);
  for (const it of G.items) {
    if (it.gone) continue;
    if (Math.abs(it.x - P.x) < 0.9 && Math.abs(it.z - P.z) < 0.9 && Math.abs(it.y - P.y) < 1.3 && pickup(it)) it.gone = true;
  }
  for (const k2 of ['invis', 'suit', 'invul']) if (P.pw[k2] > 0) { P.pw[k2] -= dt; if (P.pw[k2] <= 0) hud.msg({ invis: '위장막이 꺼졌다', suit: '산성 차단 슈트가 다 됐다', invul: '무적이 끝났다' }[k2], '#ffb0a0'); }
  P.dmgFlash = Math.max(0, P.dmgFlash - dt * 1.6); P.bonusFlash = Math.max(0, P.bonusFlash - dt * 2.5); P.acidFlash = Math.max(0, P.acidFlash - dt * 2); P.hurtDirT -= dt;
  P.spreadKick = Math.max(0, P.spreadKick - dt * 0.2); P.flashT -= dt; P.refireT -= dt;
}
function groundPlayer(dt) {
  const P = G.player, sp = world.span(P.x, P.z, P.r);
  const was = P.onGround;
  if (P.y > sp.f + 0.001 || P.vy > 0) {
    P.vy -= 16 * dt; P.y += P.vy * dt; P.onGround = false;
    if (P.y + P.h > sp.c && P.vy > 0) { P.vy = 0; P.y = Math.max(sp.f, sp.c - P.h); }
    if (P.y <= sp.f) { const v = P.vy; P.y = sp.f; P.vy = 0; P.onGround = true; if (!was && v < -6) { audio.play('land', 0, Math.min(1, -v / 12)); if (v < -9) audio.play('oof', 0, 0.6); P.landKick = Math.min(0.25, -v * 0.02); } }
  } else {
    if (sp.f - P.y > 0) P.viewOff = (P.viewOff || 0) - (sp.f - P.y);
    P.y = sp.f; P.vy = 0; P.onGround = true;
  }
}
function pushOut(P) {
  const push = (e, r2, h) => {
    const dx = P.x - e.x, dz = P.z - e.z, d = Math.hypot(dx, dz), min = P.r + r2;
    if (d >= min || d < 1e-4) return;
    if (e.y > P.y + P.h - 0.1 || e.y + h < P.y + 0.3) return;
    const k = (min - d) / d, nx = P.x + dx * k, nz = P.z + dz * k;
    if (world.fits(nx, nz, P.r, P.y, P.h, { step: LV.STEP })) { P.x = nx; P.z = nz; }
  };
  for (const m of G.mobs) if (!m.dead && Math.abs(m.x - P.x) < 3 && Math.abs(m.z - P.z) < 3) push(m, m.r, m.h);
  for (const b of G.barrels) if (!b.dead) push(b, b.r, b.h);
  for (const d of G.decos) if (d.solid && Math.abs(d.x - P.x) < 2 && Math.abs(d.z - P.z) < 2) push(d, d.r, 2);
}
function updateWeapon(dt, pad) {
  const P = G.player;
  if (P.pendW) {
    P.wSwap = Math.min(1, P.wSwap + dt * 5);
    if (P.wSwap >= 1) { P.lastW = P.weapon; P.weapon = P.pendW; P.pendW = null; P.wAnim = null; P.wFrame = 0; P.cd = Math.max(P.cd, 0.1); }
    return;
  }
  if (P.wSwap > 0) { P.wSwap = Math.max(0, P.wSwap - dt * 5); return; }
  P.cd -= dt;
  if (P.wAnim) {
    P.wAnimT += dt;
    while (P.wAnim && P.wAnimT >= P.wAnim[P.wAnimI][1]) { P.wAnimT -= P.wAnim[P.wAnimI][1]; P.wAnimI++; if (P.wAnimI >= P.wAnim.length) { P.wAnim = null; P.wFrame = 0; } }
    if (P.wAnim) P.wFrame = P.wAnim[P.wAnimI][0];
  }
  if (P.charging > 0) {
    P.charging -= dt;
    if (P.charging <= 0) {
      P.charging = 0; audio.play('bfg', 0, 1); P.flashT = 0.12; world.pulseLight(P.x, P.y + 1.5, P.z, 0xc070ff, 6, 0.3, 16);
      const aim = autoAim(P); fireProjPlayer('bfg', aim !== null ? aim : P.pitch);
    }
    return;
  }
  const fire = IN.fire || (pad && pad.fire);
  G.firingT = fire ? Math.min(3, G.firingT + dt) : Math.max(0, G.firingT - dt * 2);
  if (fire && P.cd <= 0) fireWeapon();
}
function tryExit() {
  if (G.exiting) return;
  if (!G.bossDead) { if (!G.exitWarnT || G.time - G.exitWarnT > 4) { G.exitWarnT = G.time; hud.msg(`${MOBS[G.L.boss].name}을(를) 처치해야 출구가 작동한다`, '#ff9a7a'); } return; }
  G.exiting = true; audio.play('exit', 0, 1);
  setTimeout(() => { if (G.chIdx >= 4) showTerminal(); else showInter(); }, 700);
}

// ---------------------------------------------------------------------------
// 프레임
// ---------------------------------------------------------------------------
const right = new THREE.Vector3();
let seenT = 0;
function updateSeen() {
  const P = G.player, L = G.L, W = L.W;
  for (let k = 0; k < 64; k++) {
    const a = k / 64 * Math.PI * 2, dx = Math.sin(a), dz = Math.cos(a);
    let x = P.x, z = P.z;
    for (let s = 0; s < 40; s++) {
      x += dx * 0.9; z += dz * 0.9;
      const i = Math.floor(z / S) * W + Math.floor(x / S); if (i < 0 || i >= L.solid.length) break;
      G.seen[i] = 1;
      if (L.solid[i] === 1 || (L.door[i] >= 0 && L.doors[L.door[i]].open < 0.5)) break;
    }
  }
}
function lightOf(i) { const L = G.L; return (0.06 + Math.pow(L.lt[i], 1.35) * 1.05) * (L.lch[i] ? world.flick[L.lch[i]] : 1); }
function drawSprites() {
  const P = G.player;
  right.set(Math.cos(P.yaw), 0, -Math.sin(P.yaw));
  const fog = world.scene.fog;
  for (const k in batches) batches[k].begin();
  const fx = -Math.sin(P.yaw) * Math.cos(P.pitch), fy = Math.sin(P.pitch), fz = -Math.cos(P.yaw) * Math.cos(P.pitch);
  const flashOn = OPT.light;
  const lightAt = (x, y, z) => {
    let v = lightOf(world.cellOf(x, z));
    if (flashOn) { const dx = x - P.x, dy = y - (P.y + P.eyeH), dz = z - P.z, d = Math.hypot(dx, dy, dz) || 1; const c = (dx * fx + dy * fy + dz * fz) / d; if (c > 0.82 && d < 24) v += (c - 0.82) / 0.18 * (1 - d / 24) * 0.9; }
    if (P.flashT > 0) v += 0.35;
    return Math.min(1.3, v);
  };
  for (const m of G.mobs) {
    if (m.gone) continue;
    const A = SPRC.mobs[m.type], b = batches[m.type]; if (!A || !b) continue;
    let anim = 'walk', f;
    if (m.dead) { anim = m.gib ? 'gib' : 'die'; f = Math.min(5, Math.floor(m.dieT / (m.boss ? 0.22 : 0.12))); }
    else if (m.state === 'pain') { anim = 'pain'; f = 0; }
    else if (m.state === 'atk') { anim = m.alt ? 'atk2' : 'atk'; f = m.atkKind === 'leap' ? 1 : Math.min(2, Math.floor(m.atkT / m.atkDur * 3)); }
    else f = Math.floor(m.animT) % 4;
    const fr = A.frames[anim][f];
    const tall = m.D.tall || m.h;
    const wh = tall * A.fh / A.H, ww = wh * A.aspect;
    const v = lightAt(m.x, m.y + 1, m.z);
    b.add(m.x, m.y - tall * 6 / A.H, m.z, ww, wh, fr, v, v, v, m.flash * 0.8, m.flip);
  }
  const IB = batches._items, M = SPRC.items.map;
  for (const it of G.items) {
    if (it.gone) continue;
    const e = M[it.spr]; if (!e) continue;
    const s = Math.max(e.info[0], e.info[1]) * 1.05, v = lightAt(it.x, it.y + 0.5, it.z);
    const glow = (it.kind === 'key' || it.kind === 'log' || it.it === 'mega' || it.it === 'invis') ? 0.25 + 0.15 * Math.sin(G.time * 5) : 0;
    IB.add(it.x, it.y + (it.kind === 'key' ? 0.15 + 0.08 * Math.sin(G.time * 3) : 0), it.z, s, s, e, v + glow, v + glow, v + glow, 0);
  }
  for (const d of G.decos) { const e = M['d_' + d.d]; if (!e) continue; const s = Math.max(e.info[0], e.info[1]), v = lightAt(d.x, d.y + 0.5, d.z); IB.add(d.x, d.y, d.z, s, s, e, v, v, v, 0); }
  for (const b of G.barrels) { const e = M[b.dead ? 'barrel3' : 'barrel']; const s = b.dead ? 1.0 : 1.15, v = lightAt(b.x, b.y + 0.5, b.z); IB.add(b.x, b.y, b.z, s, s, e, v, v, v, b.boomT >= 0 ? 0.6 : 0); }
  const FM = SPRC.fx.map;
  for (const p of G.proj) {
    const frs = FM[p.D.fx]; const fr = frs[Math.floor(G.time * 12) % frs.length];
    (p.D.add ? batches._fxAdd : batches._fx).add(p.x, p.y - p.D.size / 2, p.z, p.D.size, p.D.size, fr, 1, 1, 1, 0);
  }
  for (const f of G.fx) {
    const frs = FM[f.name]; if (!frs) continue;
    const fr = frs[Math.min(frs.length - 1, Math.floor(f.t / f.dur * frs.length))];
    const v = f.add ? 1 : Math.max(0.35, lightAt(f.x, f.y, f.z));
    (f.add ? batches._fxAdd : batches._fx).add(f.x, f.y - f.size / 2, f.z, f.size, f.size, fr, v, v, v, 0);
  }
  for (const k in batches) batches[k].end(right, fog);
}
function updateCamera(dt) {
  const P = G.player, cam = world.camera;
  P.viewOff = (P.viewOff || 0) * Math.max(0, 1 - dt * 12);
  P.landKick = Math.max(0, (P.landKick || 0) - dt * 1.2);
  const bob = OPT.bob ? Math.sin(P.bob * 2) * 0.05 * P.bobAmt : 0;
  const sh = P.shake || 0; P.shake = Math.max(0, sh - dt);
  cam.position.set(P.x + (sh ? rnd(-1, 1) * sh * 0.08 : 0), P.y + P.eyeH + P.viewOff + bob - P.landKick + (sh ? rnd(-1, 1) * sh * 0.08 : 0), P.z);
  cam.rotation.order = 'YXZ'; cam.rotation.y = P.yaw; cam.rotation.x = P.pitch; cam.rotation.z = P.dead ? Math.min(0.5, P.deadT * 0.4) : 0;
  if (cam.fov !== OPT.fov) { cam.fov = OPT.fov; cam.updateProjectionMatrix(); }
  world.flash.intensity = OPT.light ? 26 : 0;
  G.playerLight = lightOf(world.cellOf(P.x, P.z)) + (OPT.light ? 0.15 : 0);
}
function update(dt) {
  G.time += dt; G.stats.time += dt;
  G.hitMarkT = Math.max(0, G.hitMarkT - dt);
  updatePlayer(dt);
  G.aimT = (G.aimT || 0) - dt; if (G.aimT <= 0) { G.aimT = 0.1; if (!G.player.dead) autoAimSight(G.player); }
  world.tickFlow(dt);
  const P = G.player;
  let awake = 0;
  for (const m of G.mobs) {
    if (!m.dead && m.state === 'idle' && (Math.abs(m.x - P.x) > 60 || Math.abs(m.z - P.z) > 60)) continue;
    thinkMob(m, dt);
    if (!m.dead && m.state !== 'idle' && Math.hypot(m.x - P.x, m.z - P.z) < 30) awake++;
  }
  const live = G.mobs.filter((m) => !m.dead && m.state !== 'idle');
  for (let a = 0; a < live.length; a++) for (let b = a + 1; b < live.length; b++) {
    const A = live[a], B = live[b]; const dx = B.x - A.x, dz = B.z - A.z, d = Math.hypot(dx, dz), min = A.r + B.r;
    if (d >= min || d < 1e-4) continue; if (A.y > B.y + B.h || B.y > A.y + A.h) continue;
    const k = (min - d) / d * 0.5;
    if (!A.boss) world.slide(A, -dx * k, -dz * k, A.fly ? { fly: true } : { step: 0.6 });
    if (!B.boss) world.slide(B, dx * k, dz * k, B.fly ? { fly: true } : { step: 0.6 });
  }
  for (const b of G.barrels) if (!b.dead && b.boomT >= 0) { b.boomT -= dt; if (b.boomT < 0) { b.dead = true; explode(b.x, b.y + 0.6, b.z, 128, 4.2, b.src || null); } }
  updateProj(dt); updateFx(dt); updateWaves(dt);
  world.update(dt, G.time);
  audio.combat = clamp(audio.combat + ((Math.min(1, awake / 5) + (G.bossBar && G.bossBar.hp > 0 ? 0.6 : 0)) - audio.combat) * Math.min(1, dt * 0.8), 0, 1);
  seenT -= dt; if (seenT <= 0) { seenT = 0.25; updateSeen(); }
  G.L.doors.forEach((d, k) => { if (d.state === 'closing' && !d._cs) { d._cs = 1; const u = world.doorMeshes[k].userData; sndAt('doorclose', u.cx, u.cz, 0.8); } if (d.state !== 'closing') d._cs = 0; });
}
let last = performance.now(), fpsAcc = 0, fpsN = 0, qScale = 1;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000; last = now;
  if (dt > 0.1) dt = 0.1;
  if (G.state === 'play') {
    const sub = dt > 0.034 ? 2 : 1;
    for (let s = 0; s < sub; s++) update(dt / sub);
    updateCamera(dt); drawSprites(); world.render();
    hud.draw(G, dt);
    fpsAcc += dt; fpsN++;
    if (fpsAcc > 2) { const fps = fpsN / fpsAcc; fpsAcc = 0; fpsN = 0; if (fps < 40 && qScale > 0.55) { qScale -= 0.12; resize(); } else if (fps > 57 && qScale < 1) { qScale = Math.min(1, qScale + 0.06); resize(); } }
  } else if ((G.state === 'pause' || G.state === 'dead') && G.player) {
    world.render(); hud.draw(G, 0);
  } else if (G.state === 'intro' && G.player) {
    G.time += dt; updateCamera(dt); G.player.yaw += dt * 0.06; drawSprites(); world.update(dt, G.time); world.render(); hud.g.clearRect(0, 0, hud.W, hud.H);
  }
}
function barCss() { return OPT.bar ? Math.round(Math.max(54, Math.min(innerHeight * 0.13, 104))) : 0; }
function resize() {
  const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, 2);
  renderer.setPixelRatio(Math.min(dpr, 1.5) * OPT.quality * qScale);
  renderer.setSize(w, h, false); glc.style.width = w + 'px'; glc.style.height = h + 'px';
  const bh = barCss();
  world.camera.aspect = w / Math.max(1, h - bh); world.camera.updateProjectionMatrix();
  renderer.setViewport(0, bh, w, h - bh); renderer.setScissor(0, bh, w, h - bh); renderer.setScissorTest(true);
  hud.resize(w, h, dpr);
  document.documentElement.style.setProperty('--bar', bh + 'px');
}
addEventListener('resize', resize);

// ---------------------------------------------------------------------------
// 화면 (메뉴)
// ---------------------------------------------------------------------------
const SCREENS = ['scTitle', 'scDiff', 'scIntro', 'scPause', 'scDead', 'scInter', 'scTerm', 'scEnd', 'scSet', 'scHelp', 'scEnds', 'loading'];
function showScreen(id) { for (const s of SCREENS) { const e = $(s); if (e) e.classList.toggle('on', s === id); } document.body.classList.toggle('ingame', id === null); document.body.classList.toggle('title', id === 'scTitle'); }
function clearHud() { hud.g.clearRect(0, 0, hud.W, hud.H); }
function exitLock() { if (document.exitPointerLock && pointerLocked) document.exitPointerLock(); }
function showIntro() {
  const C = G.chData;
  $('inCh').textContent = C.short; $('inTitle').textContent = C.title; $('inText').textContent = C.intro; $('inGoal').textContent = '목표 · ' + C.goal;
  $('inDiff').textContent = '난이도 · ' + DIFFS[G.diff].name + ' · 몬스터 ' + G.stats.killsTotal + ' · 비밀 ' + G.stats.secretsTotal;
  G.state = 'intro'; showScreen('scIntro'); resize();
}
function startPlay() {
  if (G.state !== 'intro') return;
  audio.init(); audio.startMusic(G.chIdx);
  G.state = 'play'; showScreen(null); resize();
  if (!isTouch && glc.requestPointerLock) glc.requestPointerLock();
  hud.bigMsg(G.chData.short, G.chData.goal, 3.5);
  last = performance.now();
}
function pause() { if (G.state !== 'play') return; G.state = 'pause'; showScreen('scPause'); IN.fire = false; exitLock(); $('pzInfo').textContent = `${G.chData.short} · 처치 ${G.stats.kills}/${G.stats.killsTotal} · 비밀 ${G.stats.secrets}/${G.stats.secretsTotal} · 로그 ${G.logs.length}/5`; }
function resume() { G.state = 'play'; showScreen(null); last = performance.now(); if (!isTouch && glc.requestPointerLock) glc.requestPointerLock(); }
function showDead() {
  G.state = 'dead'; showScreen('scDead'); exitLock(); IN.fire = false;
  $('dInfo').textContent = `${G.chData.short} · 처치 ${G.stats.kills}/${G.stats.killsTotal} · 지금까지 점수 ${(G.total.score + chapterScore(false)).toLocaleString()}`;
}
function chapterScore(clear) {
  const st = G.stats; let s = st.score;
  if (clear) { s += Math.round(500 * (st.itemsTotal ? st.items / st.itemsTotal : 1)); s += Math.max(0, Math.round((PAR[G.chIdx] - st.time) * 3)); s += 1000; }
  return Math.round(s * DIFFS[G.diff].mul);
}
function addTotals(clear) {
  const st = G.stats, sc = chapterScore(clear);
  G.total.score += sc; G.total.kills += st.kills; G.total.time += st.time; G.total.secrets += st.secrets; G.total.ch = G.chIdx + 1;
  return sc;
}
function showInter() {
  G.state = 'inter'; showScreen('scInter'); clearHud(); exitLock(); audio.combat = 0;
  const st = G.stats, sc = addTotals(true);
  const pct = (a, b) => (b ? Math.round(a / b * 100) : 100) + '%';
  const tm = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
  $('itTitle').textContent = `${G.chData.short} 돌파`;
  const rows = [['처치', pct(st.kills, st.killsTotal)], ['아이템', pct(st.items, st.itemsTotal)], ['비밀', pct(st.secrets, st.secretsTotal)], ['시간', tm(st.time)], ['기준 시간', tm(PAR[G.chIdx])], ['챕터 점수', sc.toLocaleString()], ['누적 점수', G.total.score.toLocaleString()]];
  const box = $('itRows'); box.innerHTML = '';
  rows.forEach(([a, b], n) => { const r = document.createElement('div'); r.className = 'itRow'; r.style.animationDelay = (n * 0.3) + 's'; r.innerHTML = `<span>${a}</span><b>${b}</b>`; box.appendChild(r); });
}
function nextChapter() { loadChapter(G.chIdx + 1, invOf(G.player)); }
function showTerminal() {
  G.state = 'term'; showScreen('scTerm'); clearHud(); exitLock();
  addTotals(true);
  $('tmLogs').textContent = `회수한 블랙박스 로그 ${G.logs.length}/5`;
  $('cTrue').disabled = G.logs.length < 3; $('cTrue').querySelector('small').textContent = G.logs.length < 3 ? `로그 3개 이상 필요 (지금 ${G.logs.length}개)` : '모든 진실을 세상에 알린다';
}
const END_BONUS = { true: 6000, happy: 3500, normal: 1500, bad: 500 };
function triggerEnding(type) {
  const E = DATA.ENDINGS[type];
  G.total.score += Math.round((END_BONUS[type] || 0) * DIFFS[G.diff].mul);
  try { const e = JSON.parse(localStorage.getItem(END_KEY) || '{}') || {}; if (END_BONUS[type]) { e[type] = 1; localStorage.setItem(END_KEY, JSON.stringify(e)); } } catch (x) { /* */ }
  G.state = 'end'; showScreen('scEnd'); clearHud(); audio.stopMusic(); exitLock();
  $('enBadge').textContent = E ? E.badge : 'MISSION FAILED';
  $('enTitle').textContent = E ? E.title : '임무 실패';
  $('enDesc').textContent = E ? E.desc : `${G.chData.short}에서 쓰러졌다. 제4격리동의 어둠이 당신을 삼켰다.`;
  const tm = (t) => `${Math.floor(t / 60)}분 ${Math.floor(t % 60)}초`;
  $('enScore').innerHTML = `점수 <b>${G.total.score.toLocaleString()}</b> · 처치 ${G.total.kills} · 비밀 ${G.total.secrets} · 로그 ${G.logs.length}/5 · ${tm(G.total.time)} · ${DIFFS[G.diff].name}`;
  try { const s = JSON.parse(localStorage.getItem('misfoldStats') || '{}') || {}; s.games = (s.games || 0) + 1; if (E) s.clears = (s.clears || 0) + 1; s.best = Math.max(s.best || 0, G.total.score); localStorage.setItem('misfoldStats', JSON.stringify(s)); } catch (x) { /* */ }
  try { localStorage.removeItem(SAVE_KEY); } catch (x) { /* */ }
  submitResult(E ? ({ true: '진 엔딩', happy: '해피 엔딩', normal: '일반 엔딩', bad: '배드 엔딩' }[type]) : `CH.${G.chIdx + 1} 사망`);
}
function submitResult(endTxt) {
  const score = G.total.score, kills = G.total.kills, time = Math.round(G.total.time);
  if (DEBUG || !window.BioGoal) return;
  setTimeout(() => {
    window.BioGoal.result('misfold', score, { text: `${score.toLocaleString()}점 · ${endTxt}`, rank: { v: window.BioGoal.key([[score, 1000000, 1], [kills, 3000, 1], [time, 36000, -1]]), f: { score, end: endTxt, ch: `CH.${Math.min(5, G.total.ch || G.chIdx + 1)}`, kills, diff: DIFFS[G.diff].name, time } } });
  }, 1200);
}
function giveUp() { addTotals(false); triggerEnding('quit'); }

function saveGame() { try { localStorage.setItem(SAVE_KEY, JSON.stringify({ ch: G.chIdx, diff: G.diff, inv: G.chStartInv, total: G.total, logs: G.logs, t: Date.now() })); } catch (e) { /* */ } }
function loadSave() { try { return JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (e) { return null; } }
function newGame(diff) {
  G.diff = diff; G.logs = []; G.total = { score: 0, kills: 0, time: 0, secrets: 0, ch: 1 };
  const m = DEBUG && location.search.match(/ch=(\d)/);
  loadChapter(m ? +m[1] : 0, newInventory());
}
function continueGame() {
  const s = loadSave(); if (!s) return;
  G.diff = DIFFS[s.diff] ? s.diff : 'normal'; G.logs = s.logs || []; G.total = s.total || { score: 0, kills: 0, time: 0, secrets: 0, ch: s.ch + 1 };
  loadChapter(s.ch, s.inv || newInventory());
}
function retryChapter() { loadChapter(G.chIdx, G.chStartInv); }
function toTitle() { audio.stopMusic(); G.state = 'title'; G.player = null; showScreen('scTitle'); refreshTitle(); exitLock(); hud.g.clearRect(0, 0, hud.W, hud.H); }
function refreshTitle() {
  const s = loadSave();
  $('btCont').hidden = !s; if (s) $('btCont').textContent = `이어하기 · CH.${s.ch + 1} (${DIFFS[s.diff] ? DIFFS[s.diff].name : ''})`;
  let e = {}; try { e = JSON.parse(localStorage.getItem(END_KEY) || '{}') || {}; } catch (x) { /* */ }
  $('btEnds').textContent = `엔딩 기록 ${['normal', 'happy', 'true', 'bad'].filter((k) => e[k]).length}/4`;
}
function bind() {
  const on = (id, f) => { const e = $(id); if (e) e.addEventListener('click', (ev) => { audio.init(); audio.play('menu', 0, 0.6); f(ev); }); };
  on('btNew', () => showScreen('scDiff'));
  on('btCont', continueGame);
  on('btSet', () => { G.setBack = 'scTitle'; openSettings(); });
  on('btHelp', () => { G.helpBack = 'scTitle'; showScreen('scHelp'); });
  on('btEnds', showEnds);
  document.querySelectorAll('[data-diff]').forEach((b) => b.addEventListener('click', () => { audio.init(); newGame(b.dataset.diff); }));
  on('diffBack', () => showScreen('scTitle'));
  on('inGo', startPlay);
  on('pzResume', resume); on('pzSet', () => { G.setBack = 'scPause'; openSettings(); }); on('pzHelp', () => { G.helpBack = 'scPause'; showScreen('scHelp'); });
  on('pzRetry', retryChapter); on('pzTitle', () => { saveGame(); toTitle(); });
  on('dRetry', retryChapter); on('dQuit', giveUp);
  on('itNext', nextChapter);
  on('cNormal', () => triggerEnding('normal')); on('cHappy', () => triggerEnding('happy')); on('cTrue', () => { if (G.logs.length >= 3) triggerEnding('true'); }); on('cBad', () => triggerEnding('bad'));
  on('enTitleBtn', toTitle);
  on('helpBack', () => showScreen(G.helpBack || 'scTitle'));
  on('endsBack', () => showScreen('scTitle'));
  on('setBack', () => { saveOpt(); resize(); showScreen(G.setBack || 'scTitle'); });
  $('logBox').addEventListener('click', () => $('logBox').classList.remove('on'));
}
function showEnds() {
  let e = {}; try { e = JSON.parse(localStorage.getItem(END_KEY) || '{}') || {}; } catch (x) { /* */ }
  const box = $('endsList'); box.innerHTML = '';
  for (const k of ['normal', 'happy', 'true', 'bad']) { const E = DATA.ENDINGS[k]; const d = document.createElement('div'); d.className = 'endRow' + (e[k] ? ' got' : ''); d.innerHTML = `<b>${e[k] ? E.title : '??? — 아직 보지 못한 결말'}</b><small>${e[k] ? E.badge : ''}</small>`; box.appendChild(d); }
  showScreen('scEnds');
}
function openSettings() {
  const box = $('setList'); box.innerHTML = '';
  const add = (label, key, type, a, b, step, fmt) => {
    const r = document.createElement('label'); r.className = 'setRow';
    if (type === 'range') {
      r.innerHTML = `<span>${label}</span><input type="range" min="${a}" max="${b}" step="${step}" value="${OPT[key]}"><em>${fmt(OPT[key])}</em>`;
      const i = r.querySelector('input'), em = r.querySelector('em');
      i.oninput = () => { OPT[key] = +i.value; em.textContent = fmt(OPT[key]); if (key === 'vol') audio.setVolume(OPT.vol); if (key === 'music') audio.setMusic(OPT.music); };
    } else { r.innerHTML = `<span>${label}</span><input type="checkbox" ${OPT[key] ? 'checked' : ''}>`; const i = r.querySelector('input'); i.onchange = () => { OPT[key] = i.checked; }; }
    box.appendChild(r);
  };
  add('마우스·터치 감도', 'sens', 'range', 0.3, 3, 0.05, (v) => v.toFixed(2));
  add('시야각', 'fov', 'range', 60, 105, 1, (v) => v + '°');
  add('화질', 'quality', 'range', 0.5, 1.5, 0.05, (v) => Math.round(v * 100) + '%');
  add('효과음', 'vol', 'range', 0, 1, 0.05, (v) => Math.round(v * 100) + '%');
  add('배경음악', 'music', 'range', 0, 1, 0.05, (v) => Math.round(v * 100) + '%');
  add('하단 상태바', 'bar', 'check');
  add('자동 조준(위아래)', 'autoaim', 'check');
  add('조준점', 'cross', 'check');
  add('손전등', 'light', 'check');
  add('화면 흔들림', 'bob', 'check');
  add('상하 반전', 'invert', 'check');
  showScreen('scSet');
}

bind(); setupTouch(); resize(); refreshTitle(); showScreen('scTitle');
audio.setVolume(OPT.vol); audio.setMusic(OPT.music);
requestAnimationFrame(frame);
prepBase();
window.MF = { G, world, newGame, startPlay, pause, resume, killMob, useAction, triggerEnding, showInter, showTerminal, retryChapter, toTitle, nextChapter, hurtPlayer, MOBS, WEAPONS, IN, keys };
