/* MISFOLD : RESISTANCE — 개편판 본체
 * 픽셀 버퍼 레이캐스터(바닥·천장·조명·손전등·안개) + 생존 시뮬레이션 + 메뉴/HUD + 모든 입력(키보드·마우스·터치·게임패드)
 */
(() => {
  'use strict';
  const { TRUTH_LOGS, CHAPTERS, ENDINGS, parseMap } = window.MF_DATA;
  const TEXM = window.MF_TEX;
  const DEBUG = /[?&]debug/.test(location.search);
  const $ = (id) => document.getElementById(id);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const audio = new window.HorrorAudioEngine();
  const isTouchDev = !!(window.BioDevice ? window.BioDevice.touch : ('ontouchstart' in window));
  const devType = window.BioDevice ? window.BioDevice.type : 'pc';

  // =========================================================================
  // 1. 설정 · 저장
  // =========================================================================
  const CFG_KEY = 'misfold_settings_v1', SAVE_KEY = 'misfold_save_v1', END_KEY = 'misfold_endings_v3', STAT_KEY = 'misfoldStats';
  const CFG_DEF = { sens: 1, tsens: 1, invertY: false, scheme: 'modern', quality: 'auto', bright: 1, vol: 0.85, shake: true, reduceFlash: false, scan: true, guide: true, subSize: 'm', muted: false };
  const jget = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  const jset = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const cfg = Object.assign({}, CFG_DEF, jget(CFG_KEY, {}));
  const saveCfg = () => { jset(CFG_KEY, cfg); applyCfg(); };

  const DIFF = {
    easy:   { name: '쉬움', mf: 0.65, o2: 0.7, mob: 0.85, sense: 0.85, items: 3, score: 0.7, radarMob: true, col: 'var(--gr)' },
    normal: { name: '보통', mf: 1.0, o2: 1.0, mob: 1.0, sense: 1.0, items: 2, score: 1.0, radarMob: true, col: 'var(--cy)' },
    hard:   { name: '어려움', mf: 1.25, o2: 1.2, mob: 1.12, sense: 1.18, items: 1, score: 1.4, radarMob: false, col: 'var(--rd)' }
  };

  // =========================================================================
  // 2. 텍스처 → 픽셀 배열
  // =========================================================================
  const TS = 64;
  const WALL = {};          // id → Uint8ClampedArray(64*64*4)
  const ITEM = {};          // name → {w,h,d}
  const MOB = { base: null, apex: null };
  let FLOOR = null, CEIL = null, LAMP = null;

  function canvasPix(c) { return c.getContext('2d').getImageData(0, 0, c.width, c.height).data; }
  function mkCanvas(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; fn(g, w, h); return c; }
  function rnd(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

  function buildTextures() {
    TEXM.buildWallTextures(); TEXM.buildItemSprites();
    for (const k in TEXM.WALL_TEX) WALL[k] = canvasPix(TEXM.WALL_TEX[k]);
    for (const k in TEXM.ITEM_TEX) { const c = TEXM.ITEM_TEX[k]; ITEM[k] = { w: c.width, h: c.height, d: canvasPix(c) }; }
  }

  // 챕터별 바닥·천장 (코드로 그림)
  function buildSurfaces(theme) {
    const r = rnd(theme.seed);
    FLOOR = canvasPix(mkCanvas(TS, TS, (g, S) => {
      g.fillStyle = theme.floor[0]; g.fillRect(0, 0, S, S);
      g.fillStyle = theme.floor[1];
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) g.fillRect(i * 32 + 1, j * 32 + 1, 30, 30);
      g.fillStyle = theme.floor[2];
      for (let y = 4; y < S; y += 4) { g.fillRect(3, y, 26, 1); g.fillRect(35, y + 2 > 63 ? 63 : y + 2, 26, 1); }
      for (let i = 0; i < 90; i++) { g.fillStyle = r() < 0.5 ? theme.floor[3] : theme.floor[0]; g.fillRect((r() * S) | 0, (r() * S) | 0, 1 + (r() * 2 | 0), 1); }
      if (theme.stain) { g.fillStyle = theme.stain; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(r() * S, r() * S, 2 + r() * 6, 0, 7); g.fill(); } }
      g.fillStyle = '#5a6a70'; [[4, 4], [59, 4], [4, 59], [59, 59], [36, 4], [27, 59]].forEach(([x, y]) => g.fillRect(x, y, 1, 1));
    }));
    CEIL = canvasPix(mkCanvas(TS, TS, (g, S) => {
      g.fillStyle = theme.ceil[0]; g.fillRect(0, 0, S, S);
      g.fillStyle = theme.ceil[1]; g.fillRect(2, 2, 28, 28); g.fillRect(34, 2, 28, 28); g.fillRect(2, 34, 28, 28); g.fillRect(34, 34, 28, 28);
      g.fillStyle = theme.ceil[2]; g.fillRect(0, 31, S, 2); g.fillRect(31, 0, 2, S);
      for (let i = 0; i < 40; i++) { g.fillStyle = theme.ceil[0]; g.fillRect((r() * S) | 0, (r() * S) | 0, 2, 1); }
      g.fillStyle = '#0b1114'; g.fillRect(12, 46, 12, 3); g.fillRect(44, 14, 3, 10);
    }));
    LAMP = canvasPix(mkCanvas(TS, TS, (g, S) => {
      g.fillStyle = theme.ceil[1]; g.fillRect(0, 0, S, S);
      g.fillStyle = '#2b3438'; g.fillRect(14, 6, 36, 52);
      g.fillStyle = '#ffffff'; g.fillRect(18, 10, 28, 44);
      g.fillStyle = 'rgba(0,0,0,.25)'; for (let y = 12; y < 54; y += 6) g.fillRect(18, y, 28, 1);
    }));
  }

  function loadMobImages() {
    const load = (src, key) => {
      const im = new Image();
      im.onload = () => {
        const c = mkCanvas(128, 128, (g) => { g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, 128, 128); });
        MOB[key] = { w: 128, h: 128, d: canvasPix(c) };
      };
      im.src = src;
    };
    load('misfold/mob.webp', 'base'); load('misfold/apex.webp', 'apex');
  }

  // 챕터 분위기 (조명색·안개·바닥)
  const THEMES = {
    darkness: { seed: 11, amb: 0.035, lamp: [1.0, 0.86, 0.66], emer: [0.95, 0.12, 0.1], fog: [2, 5, 6], fogK: 0.2,
      floor: ['#141c1f', '#1c272b', '#11181b', '#26343a'], ceil: ['#0d1417', '#151f23', '#0a1012'], stain: 'rgba(60,20,20,.5)' },
    spores: { seed: 23, amb: 0.06, lamp: [0.55, 1.0, 0.62], fog: [6, 22, 12], fogK: 0.17,
      floor: ['#101c16', '#17271e', '#0c1611', '#244034'], ceil: ['#0c1512', '#13211a', '#09110d'], stain: 'rgba(60,200,90,.35)' },
    cryo: { seed: 37, amb: 0.1, lamp: [0.65, 0.9, 1.0], fog: [40, 62, 76], fogK: 0.2,
      floor: ['#1a2a33', '#22394a', '#15232b', '#5d8296'], ceil: ['#14232c', '#1c3240', '#0f1b22'], stain: 'rgba(200,240,255,.35)' },
    sensors: { seed: 41, amb: 0.06, lamp: [0.8, 0.95, 1.0], fog: [3, 9, 8], fogK: 0.17,
      floor: ['#13191c', '#1b2428', '#0f1416', '#2c3a40'], ceil: ['#0e1316', '#161e22', '#0a0e10'], stain: 'rgba(20,80,50,.35)' },
    gauntlet: { seed: 59, amb: 0.05, lamp: [1.0, 0.25, 0.22], fog: [14, 3, 4], fogK: 0.17,
      floor: ['#1c1214', '#281a1d', '#150d0f', '#3d2427'], ceil: ['#140c0e', '#1e1215', '#0e0809'], stain: 'rgba(130,10,20,.55)' }
  };

  // =========================================================================
  // 3. 상태
  // =========================================================================
  let state = null;
  let theme = THEMES.darkness;
  let lamps = [], lampContrib = [];  // {x,y,phase}, [cellIdx, lampIdx, w]
  let lampLv = null, lightR = null, lightG = null, lightB = null, explored = null, zoneGrid = null;
  const ZS = 4; // 존 격자 세분
  let particles = [];

  function newState(diff) {
    const D = DIFF[diff] || DIFF.normal;
    return {
      diff, running: false, paused: false, ended: false, elapsed: 0, chapterIdx: 0,
      map: [], mapW: 22, mapH: 22,
      px: 10.5, py: 19.5, angle: -Math.PI / 2, pitch: 0, walkPhase: 0, stepAccum: 0, moving: false, sprinting: false,
      o2: 100, misfold: 10, bpm: 72, peakBpm: 72, suitBreached: false, adrenalineTimer: 0,
      holdingBreath: false, breathHoldTime: 0, suppressants: D.items, tapes: D.items,
      light: true, battery: 100,
      collectedLogs: [], goalsDone: 0, exitUnlocked: false, worldObjs: [], zones: [], nearbyObj: null, nearExit: false,
      weaponMode: 'idle', weaponTimer: 0, cd: { uv: 0, heat: 0, sonic: 0 },
      monster: { x: 10.5, y: 5.5, stunTimer: 0, stunMax: 1, attackCooldown: 0, stepAccum: 0, alertTimer: 0, patrolTarget: { x: 10.5, y: 11.5 }, path: [], pathTimer: 0,
        evolved: false, resist: { uv: 0, heat: 0, sonic: 0 }, mutationsCount: 0, dist: 12, visible: false, danger: 0, relAng: 0, los: false, hitFlash: 0 },
      hbAccum: 0, breathAccum: 0, breathPhaseInhale: true, hallucinationTimer: 9, shakeTimer: 0, glitchTimer: 0, sensorCooldown: 0,
      ecg: new Array(140).fill(15), ecgPulse: 0,
      guide: { path: [], timer: 0, target: null, dist: 0 },
      radio: [], deaths: 0
    };
  }

  function buildLighting() {
    const W = state.mapW, H = state.mapH;
    lightR = new Float32Array(W * H); lightG = new Float32Array(W * H); lightB = new Float32Array(W * H);
    lamps = []; lampContrib = [];
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      if (state.map[y][x] !== 0) continue;
      const h = (x * 73856093 ^ y * 19349663 ^ (state.chapterIdx + 1) * 83492791) >>> 0;
      const near = lamps.some((l) => Math.abs(l.x - x) + Math.abs(l.y - y) < 4);
      if (!near && h % 5 === 0) lamps.push({ x, y, phase: (h % 1000) / 159, flick: h % 7 === 0 });
    }
    lamps.forEach((l, li) => {
      for (let y = l.y - 4; y <= l.y + 4; y++) for (let x = l.x - 4; x <= l.x + 4; x++) {
        if (x < 0 || y < 0 || x >= W || y >= H || state.map[y][x] !== 0) continue;
        const d = Math.hypot(x - l.x, y - l.y);
        if (d > 4.2) continue;
        if (d > 0.5 && !hasLineOfSight(l.x + 0.5, l.y + 0.5, x + 0.5, y + 0.5)) continue;
        lampContrib.push(y * W + x, li, 1 / (1 + d * d * 0.32));
      }
    });
    explored = new Uint8Array(W * H);
    lampLv = new Float32Array(W * H);
    lampSet.clear(); lamps.forEach((l) => lampSet.add(l.y * 64 + l.x));
  }

  function buildZoneGrid() {
    const W = state.mapW * ZS, H = state.mapH * ZS;
    zoneGrid = new Uint8Array(W * H);
    for (const z of state.zones) {
      const t = z.type === 'spore' ? 1 : z.type === 'sensor' ? 2 : 0;
      if (!t) continue;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        if (Math.hypot((x + 0.5) / ZS - z.x, (y + 0.5) / ZS - z.y) < z.r) zoneGrid[y * W + x] = t;
      }
    }
    particles = [];
    const R = rnd(state.chapterIdx * 97 + 5);
    for (const z of state.zones) {
      if (z.type !== 'spore') continue;
      for (let i = 0; i < 26; i++) {
        const a = R() * 6.283, d = Math.sqrt(R()) * z.r;
        particles.push({ x: z.x + Math.cos(a) * d, y: z.y + Math.sin(a) * d, h: R(), sp: 0.05 + R() * 0.12, ph: R() * 6, col: [120, 255, 150] });
      }
    }
  }

  function updateLights(t) {
    const W = state.mapW, th = theme;
    const a = th.amb * (state.chapterIdx === 0 && !state.exitUnlocked ? 1 : 1.4);
    lightR.fill(a); lightG.fill(a * 1.05); lightB.fill(a * 1.12);
    const g = state.chapterIdx === 4;
    const dark = state.chapterIdx === 0 && !state.exitUnlocked;
    const lv = lamps.map((l, i) => {
      let v = 1;
      if (dark) v = i % 3 === 0 ? 0.42 * (0.75 + 0.25 * Math.sin(t * 3 + l.phase)) : 0;
      else if (g) v = 0.25 + 0.75 * Math.max(0, Math.sin(t * 2.6 + l.phase * 2));
      else if (l.flick) v = Math.sin(t * 23 + l.phase) * Math.sin(t * 7.1 + l.phase) > 0.75 ? 0.15 : 1;
      lampLv[l.y * W + l.x] = v;
      return v;
    });
    for (let k = 0; k < lampContrib.length; k += 3) {
      const ci = lampContrib[k], li = lampContrib[k + 1], w = lampContrib[k + 2] * lv[li];
      if (w <= 0) continue;
      const c = dark ? th.emer : th.lamp;
      lightR[ci] += w * c[0] * 1.05; lightG[ci] += w * c[1] * 1.05; lightB[ci] += w * c[2] * 1.05;
    }
  }

  // =========================================================================
  // 4. 지도 · 시야 · 길찾기
  // =========================================================================
  function isWall(x, y) {
    const gx = Math.floor(x), gy = Math.floor(y);
    if (gx < 0 || gy < 0 || gx >= state.mapW || gy >= state.mapH) return 1;
    return state.map[gy][gx];
  }
  function hasLineOfSight(x1, y1, x2, y2) {
    const dx = x2 - x1, dy = y2 - y1, dist = Math.hypot(dx, dy), steps = Math.ceil(dist * 5);
    for (let i = 1; i < steps; i++) { const t = i / steps; if (isWall(x1 + dx * t, y1 + dy * t) !== 0) return false; }
    return true;
  }
  function findGridPath(sx, sy, tx, ty) {
    const W = state.mapW, H = state.mapH;
    const s = Math.floor(sy) * W + Math.floor(sx), goal = Math.floor(ty) * W + Math.floor(tx);
    if (s === goal) return [];
    const par = new Int32Array(W * H).fill(-2); par[s] = -1;
    const q = [s]; let qi = 0;
    while (qi < q.length) {
      const c = q[qi++]; if (c === goal) break;
      const cx = c % W, cy = (c / W) | 0;
      const nb = [[cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]];
      for (const [nx, ny] of nb) {
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const ni = ny * W + nx;
        if (par[ni] !== -2 || (state.map[ny][nx] !== 0 && ni !== goal)) continue;
        par[ni] = c; q.push(ni);
      }
    }
    if (par[goal] === -2) return [];
    const path = []; let c = goal;
    while (c !== -1 && c !== s) { path.push({ x: (c % W) + 0.5, y: ((c / W) | 0) + 0.5 }); c = par[c]; }
    return path.reverse();
  }
  const wrapAng = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };

  // =========================================================================
  // 5. 챕터 불러오기 · 저장
  // =========================================================================
  function loadChapter(idx) {
    const ch = CHAPTERS[idx];
    state.chapterIdx = idx;
    state.map = parseMap(ch.mapRows, ch.wallMain, ch.wallAccent);
    state.mapH = state.map.length; state.mapW = state.map[0].length;
    state.px = ch.start.x; state.py = ch.start.y; state.angle = ch.start.angle; state.pitch = 0;
    state.goalsDone = 0; state.exitUnlocked = false;
    state.zones = ch.zones.map((z) => ({ ...z }));
    state.worldObjs = ch.objects.filter((o) => !(o.kind === 'log' && state.collectedLogs.includes(o.id))).map((o) => ({ ...o, active: true }));
    if (state.diff === 'hard') state.worldObjs = state.worldObjs.filter((o, i) => !((o.kind === 'tape' || o.kind === 'sup') && i % 2 === 1));
    state.nearbyObj = null;
    const m = state.monster;
    m.x = ch.mobStart.x; m.y = ch.mobStart.y; m.stunTimer = 3.5; m.stunMax = 3.5; m.alertTimer = idx === 4 ? 10 : 0;
    m.path = []; m.pathTimer = 0; m.danger = 0; m.attackCooldown = 2;
    if (idx === 4) m.evolved = true;
    state.cd = { uv: 0, heat: 0, sonic: 0 };
    state.guide = { path: [], timer: 0, target: null, dist: 0 };
    theme = THEMES[ch.gimmick] || THEMES.darkness;
    buildSurfaces(theme);
    buildLighting();
    buildZoneGrid();
    setSubtitle(ch.radioStart, 'radio');
  }

  function snapshot() {
    return { v: 1, diff: state.diff, chapterIdx: state.chapterIdx, collectedLogs: state.collectedLogs.slice(), misfold: state.misfold, o2: state.o2,
      suppressants: state.suppressants, tapes: state.tapes, battery: state.battery, elapsed: state.elapsed, peakBpm: state.peakBpm, deaths: state.deaths,
      monster: { evolved: state.monster.evolved, resist: { ...state.monster.resist }, mutationsCount: state.monster.mutationsCount } };
  }
  function restore(sn) {
    state = newState(sn.diff);
    Object.assign(state, { collectedLogs: sn.collectedLogs.slice(), misfold: sn.misfold, o2: sn.o2, suppressants: sn.suppressants, tapes: sn.tapes,
      battery: sn.battery == null ? 100 : sn.battery, elapsed: sn.elapsed, peakBpm: sn.peakBpm, deaths: sn.deaths || 0 });
    Object.assign(state.monster, { evolved: sn.monster.evolved, resist: { ...sn.monster.resist }, mutationsCount: sn.monster.mutationsCount });
    state.chapterIdx = sn.chapterIdx;
  }
  const writeSave = () => { if (state && !state.ended) jset(SAVE_KEY, snapshot()); };
  const readSave = () => { const s = jget(SAVE_KEY, null); return s && s.v === 1 && CHAPTERS[s.chapterIdx] ? s : null; };

  // =========================================================================
  // 6. DOM
  // =========================================================================
  const el = {};
  ['app', 'scene', 'hud', 'cross', 'threat', 'threatArc', 'objCh', 'objText', 'objPips', 'tagLogs', 'tagTime', 'tagDiff', 'tagZone', 'compass', 'cmpArrow', 'cmpText',
    'danger', 'dangerText', 'dangerFill', 'btnJournal', 'btnMute', 'btnPause', 'radarWrap', 'radar', 'ecg', 'bpm', 'o2Bar', 'o2Txt', 'mfBar', 'mfTxt', 'suit', 'lobe', 'bat',
    'subs', 'subWho', 'subText', 'interact', 'interactKey', 'interactText', 'hotbar', 'tUV', 'tHeat', 'tSonic', 'tSup', 'tPatch', 'tBreath', 'tLight', 'rUV', 'rHeat', 'rSonic',
    'cSup', 'cPatch', 'stickZone', 'stick', 'knob', 'lookZone', 'tbBreath', 'tbUse', 'tbLight', 'tbRun', 'toast', 'toast1', 'toast2', 'lockHint', 'rotHint', 'bigmap', 'bigmapCv',
    'fxFog', 'fxLowO2', 'fxCrack', 'fxBlood', 'fxFlash',
    'title', 'mContinue', 'mContinueSub', 'mNew', 'mHelp', 'mSettings', 'mGallery', 'mGalleryR', 'tFoot', 'diffPick', 'chapter', 'chEyebrow', 'chNum', 'chTitle', 'chStory', 'chGim', 'chObj', 'chGo',
    'pause', 'pauseTitle', 'pauseInfo', 'pResume', 'pJournal', 'pHelp', 'pSettings', 'pRetry', 'pTitle', 'settings', 'setList', 'help', 'helpTabs', 'helpBody',
    'journal', 'jCount', 'jTabs', 'jBody', 'choice', 'cNormal', 'cHappy', 'cTrue', 'cTrueT', 'cBad',
    'ending', 'eBadge', 'eTitle', 'eDesc', 'eScore', 'eDiff', 'sCh', 'sTime', 'sLogs', 'sBpm', 'eGal', 'eRetry', 'eRestart', 'eTitleBtn'
  ].forEach((k) => { el[k] = $(k); });
  const ctx = el.scene.getContext('2d', { alpha: false });
  const ecgCtx = el.ecg.getContext('2d');
  const radarCtx = el.radar.getContext('2d');
  const setT = (node, v) => { v = String(v); if (node._t !== v) { node._t = v; node.textContent = v; } };
  const setW = (node, pct) => { const v = Math.round(clamp(pct, 0, 100)) + '%'; if (node._w !== v) { node._w = v; node.style.width = v; } };
  const setC = (node, cls, on) => { on = !!on; const k = '_c' + cls; if (node[k] !== on) { node[k] = on; node.classList.toggle(cls, on); } };
  const fmtTime = (s) => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(Math.floor(s % 60)).padStart(2, '0');

  // =========================================================================
  // 7. 화면 크기 · 해상도
  // =========================================================================
  const ROWS = [180, 230, 290, 350];
  let qLevel = devType === 'phone' ? 1 : devType === 'tablet' ? 2 : 3;
  const qMax = devType === 'phone' ? 2 : 3;
  let RW = 480, RH = 270, focal = 300, planeLen = 0.8;
  let img = null, buf32 = null, zBuf = null, flashMask = null;

  function resize() {
    const vw = Math.max(1, innerWidth), vh = Math.max(1, innerHeight), asp = vw / vh;
    const lvl = cfg.quality === 'auto' ? qLevel : { low: 0, mid: 1, high: 3 }[cfg.quality];
    let h = ROWS[lvl], w = Math.round(h * asp);
    if (w > 720) { w = 720; h = Math.round(w / asp); }
    if (w < 150) { w = 150; h = Math.round(w / asp); }
    h = Math.min(h, 520);
    RW = w; RH = h;
    el.scene.width = RW; el.scene.height = RH;
    focal = RH * 1.12;
    let half = Math.atan(RW / 2 / focal);
    if (half < 0.6) { half = 0.6; focal = RW / 2 / Math.tan(half); }
    if (half > 0.95) { half = 0.95; focal = RW / 2 / Math.tan(half); }
    planeLen = RW / 2 / focal;
    img = ctx.createImageData(RW, RH);
    buf32 = new Uint32Array(img.data.buffer);
    zBuf = new Float32Array(RW);
    flashMask = new Float32Array(RW * RH);
    const sx = RW * 0.36, sy = RH * 0.42;
    for (let y = 0; y < RH; y++) for (let x = 0; x < RW; x++) {
      const dx = (x - RW / 2) / sx, dy = (y - RH * 0.52) / sy, r2 = dx * dx + dy * dy;
      flashMask[y * RW + x] = Math.exp(-r2 * 1.6) * 1.0 + Math.exp(-r2 * 0.25) * 0.12;
    }
    const tall = vh > vw * 1.05, short = vh < 520 && !tall;
    el.app.classList.toggle('tall', tall);
    el.app.classList.toggle('short', short);
    updateRotHint();
  }

  // =========================================================================
  // 8. 렌더러
  // =========================================================================
  function renderWorld() {
    const W = RW, H = RH, mW = state.mapW, mH = state.mapH, map = state.map;
    const ca = Math.cos(state.angle), sa = Math.sin(state.angle);
    const plX = -sa * planeLen, plY = ca * planeLen;
    const run = state.sprinting ? 1.6 : 1;
    const bob = Math.sin(state.walkPhase) * 3.2 * run * (H / 270);
    const sh = state.shakeTimer > 0 && cfg.shake ? (Math.random() - 0.5) * 10 * (H / 270) : 0;
    const horizon = H / 2 + state.pitch * H + bob + sh;
    const px = state.px, py = state.py;
    const bright = cfg.bright;
    const fogR = theme.fog[0], fogG = theme.fog[1], fogB = theme.fog[2];
    let fogK = theme.fogK;
    if (state.chapterIdx === 2 && state.zones.some((z) => z.type === 'cryo')) fogK *= 1.25;
    const lit = state.light && state.battery > 0;
    let fp = lit ? 1.75 : 0;
    if (lit && state.battery < 15) fp *= Math.sin(state.elapsed * 37) > 0.3 ? 1 : 0.25;
    const flick = (Math.sin(state.elapsed * 21) * Math.sin(state.elapsed * 6.7)) > 0.9 ? 0.82 : 1;
    const fR = 1.0 * fp, fG = 0.95 * fp, fB = 0.82 * fp;
    const LR = lightR, LG = lightG, LB = lightB;
    const zG = zoneGrid, zW = mW * ZS;
    const pulse = 0.5 + 0.5 * Math.sin(state.elapsed * 8);
    const sporeT = state.elapsed;

    for (let x = 0; x < W; x++) {
      const camX = 2 * x / W - 1;
      const rdx = ca + plX * camX, rdy = sa + plY * camX;
      let mapX = px | 0, mapY = py | 0;
      const ddx = Math.abs(1 / (rdx || 1e-9)), ddy = Math.abs(1 / (rdy || 1e-9));
      let stX, stY, sdx, sdy;
      if (rdx < 0) { stX = -1; sdx = (px - mapX) * ddx; } else { stX = 1; sdx = (mapX + 1 - px) * ddx; }
      if (rdy < 0) { stY = -1; sdy = (py - mapY) * ddy; } else { stY = 1; sdy = (mapY + 1 - py) * ddy; }
      let hit = 0, side = 0, n = 0;
      while (hit === 0 && n++ < 64) {
        if (sdx < sdy) { sdx += ddx; mapX += stX; side = 0; } else { sdy += ddy; mapY += stY; side = 1; }
        if (mapX < 0 || mapY < 0 || mapX >= mW || mapY >= mH) { hit = 1; break; }
        hit = map[mapY][mapX];
      }
      const perp = Math.max(0.05, side === 0 ? sdx - ddx : sdy - ddy);
      zBuf[x] = perp;
      const lineH = focal / perp;
      const ds = horizon - lineH / 2, de = horizon + lineH / 2;
      let wx = side === 0 ? py + perp * rdy : px + perp * rdx;
      wx -= Math.floor(wx);
      let tx = (wx * TS) | 0;
      if ((side === 0 && rdx > 0) || (side === 1 && rdy < 0)) tx = TS - 1 - tx;
      const tex = WALL[hit] || WALL[1];
      // 벽 조명: 광선이 지나온 칸
      const cx = clamp(mapX - (side === 0 ? stX : 0), 0, mW - 1), cy = clamp(mapY - (side === 1 ? stY : 0), 0, mH - 1);
      const ci = cy * mW + cx;
      const sideK = side === 1 ? 0.78 : 1;
      let wr = LR[ci] * sideK, wg = LG[ci] * sideK, wb = LB[ci] * sideK;
      if (hit === 6) { wr += 0.35; wg += 0.6; wb += 0.5; }
      if (hit === 5 && state.chapterIdx === 4) { wr += 0.25 * pulse; }
      const fogW = 1 - Math.exp(-perp * fogK);
      const fa = 1 / (1 + perp * perp * 0.055);
      const y0 = Math.max(0, Math.ceil(ds)), y1 = Math.min(H, Math.ceil(de));
      const step = TS / lineH;
      let ty = (y0 - ds) * step;
      for (let y = y0; y < y1; y++, ty += step) {
        const ti = (((ty | 0) & 63) * TS + tx) * 4;
        const fl = flashMask[y * W + x] * fa;
        const lr = (wr + fl * fR) * bright * flick, lg = (wg + fl * fG) * bright * flick, lb = (wb + fl * fB) * bright * flick;
        let r = tex[ti] * lr, g = tex[ti + 1] * lg, b = tex[ti + 2] * lb;
        r += (fogR - r) * fogW; g += (fogG - g) * fogW; b += (fogB - b) * fogW;
        buf32[y * W + x] = 0xff000000 | ((b > 255 ? 255 : b) << 16) | ((g > 255 ? 255 : g) << 8) | (r > 255 ? 255 : r);
      }
      // 천장
      const yc = Math.min(H, y0);
      for (let y = 0; y < yc; y++) {
        const dy = horizon - y;
        const idx = y * W + x;
        if (dy < 0.5) { buf32[idx] = 0xff000000 | (fogB << 16) | (fogG << 8) | fogR; continue; }
        const rd = focal * 0.5 / dy;
        const fx = px + rd * rdx, fy = py + rd * rdy;
        const gx = fx | 0, gy = fy | 0;
        const u = ((fx - gx) * TS) | 0, v = ((fy - gy) * TS) | 0;
        const gi = (gy < 0 ? 0 : gy >= mH ? mH - 1 : gy) * mW + (gx < 0 ? 0 : gx >= mW ? mW - 1 : gx);
        const lampHere = isLampCell(gx, gy);
        const tex2 = lampHere ? LAMP : CEIL;
        const ti = ((v & 63) * TS + (u & 63)) * 4;
        const fogC = 1 - Math.exp(-rd * fogK);
        let r, g, b;
        if (lampHere && tex2[ti] > 200) {
          const lv = lampLevel(gx, gy);
          const c = state.chapterIdx === 0 && !state.exitUnlocked ? theme.emer : theme.lamp;
          r = 40 + 215 * c[0] * lv; g = 40 + 215 * c[1] * lv; b = 40 + 215 * c[2] * lv;
          r *= 0.35 + 0.65 * (1 - fogC * 0.5); g *= 0.35 + 0.65 * (1 - fogC * 0.5); b *= 0.35 + 0.65 * (1 - fogC * 0.5);
        } else {
          const fl = flashMask[idx] / (1 + rd * rd * 0.055) * 0.8;
          r = tex2[ti] * (LR[gi] + fl * fR) * bright; g = tex2[ti + 1] * (LG[gi] + fl * fG) * bright; b = tex2[ti + 2] * (LB[gi] + fl * fB) * bright;
          r += (fogR - r) * fogC; g += (fogG - g) * fogC; b += (fogB - b) * fogC;
        }
        buf32[idx] = 0xff000000 | ((b > 255 ? 255 : b) << 16) | ((g > 255 ? 255 : g) << 8) | (r > 255 ? 255 : r);
      }
      // 바닥
      for (let y = Math.max(0, y1); y < H; y++) {
        const dy = y - horizon;
        const idx = y * W + x;
        if (dy < 0.5) { buf32[idx] = 0xff000000 | (fogB << 16) | (fogG << 8) | fogR; continue; }
        const rd = focal * 0.5 / dy;
        const fx = px + rd * rdx, fy = py + rd * rdy;
        const gx = fx | 0, gy = fy | 0;
        const u = ((fx - gx) * TS) | 0, v = ((fy - gy) * TS) | 0;
        // 조명 쌍선형 보간
        const lx = fx - 0.5, ly = fy - 0.5;
        let ix = lx | 0, iy = ly | 0; const ax = lx - ix, ay = ly - iy;
        if (ix < 0) ix = 0; if (iy < 0) iy = 0; if (ix > mW - 2) ix = mW - 2; if (iy > mH - 2) iy = mH - 2;
        const i00 = iy * mW + ix, i10 = i00 + 1, i01 = i00 + mW, i11 = i01 + 1;
        const w00 = (1 - ax) * (1 - ay), w10 = ax * (1 - ay), w01 = (1 - ax) * ay, w11 = ax * ay;
        const fl = flashMask[idx] / (1 + rd * rd * 0.055);
        let lr = LR[i00] * w00 + LR[i10] * w10 + LR[i01] * w01 + LR[i11] * w11 + fl * fR;
        let lg = LG[i00] * w00 + LG[i10] * w10 + LG[i01] * w01 + LG[i11] * w11 + fl * fG;
        let lb = LB[i00] * w00 + LB[i10] * w10 + LB[i01] * w01 + LB[i11] * w11 + fl * fB;
        const ti = ((v & 63) * TS + (u & 63)) * 4;
        let r = FLOOR[ti] * lr * bright, g = FLOOR[ti + 1] * lg * bright, b = FLOOR[ti + 2] * lb * bright;
        // 위험 구역 바닥 표시
        const zx = (fx * ZS) | 0, zy = (fy * ZS) | 0;
        if (zx >= 0 && zy >= 0 && zx < zW && zy < mH * ZS) {
          const zt = zG[zy * zW + zx];
          if (zt === 1) { const n2 = Math.sin(fx * 9 + sporeT * 1.3) * Math.sin(fy * 8 - sporeT); r += 8; g += 46 + 26 * n2; b += 18; }
          else if (zt === 2) { const grid = (((fx * 4) | 0) + ((fy * 4) | 0)) & 1; r += (36 + 60 * pulse) * (grid ? 1 : 0.55); }
        }
        const fogC = 1 - Math.exp(-rd * fogK);
        r += (fogR - r) * fogC; g += (fogG - g) * fogC; b += (fogB - b) * fogC;
        buf32[idx] = 0xff000000 | ((b > 255 ? 255 : b) << 16) | ((g > 255 ? 255 : g) << 8) | (r > 255 ? 255 : r);
      }
    }

    // ---- 스프라이트 (물건 + 변이체 + 포자) ----
    const sprites = [];
    for (const o of state.worldObjs) {
      if (!o.active) continue;
      const t = ITEM[o.tex]; if (!t) continue;
      sprites.push({ x: o.x, y: o.y, t, scale: 0.42, yOff: 0.3 + Math.sin(state.elapsed * 3 + o.x) * 0.03, glow: 1, kind: o.kind });
    }
    const m = state.monster;
    const mt = m.evolved ? MOB.apex : MOB.base;
    if (mt) {
      const jit = m.stunTimer > 0 ? (Math.random() - 0.5) * 0.05 : 0;
      sprites.push({ x: m.x + jit, y: m.y, t: mt, scale: m.evolved ? 1.08 : 0.98, yOff: m.evolved ? -0.04 : 0.01 + Math.sin(state.elapsed * 9) * 0.01, glow: 0, mob: true });
    }
    for (const s of sprites) { const dx = s.x - px, dy = s.y - py; s.depth = dx * ca + dy * sa; s.lat = -dx * sa + dy * ca; }
    sprites.sort((a, b) => b.depth - a.depth);
    for (const s of sprites) {
      if (s.depth < 0.15) continue;
      const size = focal / s.depth * s.scale;
      const sxC = W / 2 + focal * s.lat / s.depth;
      const left = sxC - size / 2, top = horizon - size / 2 + size * s.yOff;
      const x0 = Math.max(0, Math.ceil(left)), x1 = Math.min(W, Math.ceil(left + size));
      if (x1 <= x0) continue;
      const y0 = Math.max(0, Math.ceil(top)), y1 = Math.min(H, Math.ceil(top + size));
      const tw = s.t.w, th = s.t.h, td = s.t.d;
      const ci = clamp(s.y | 0, 0, mH - 1) * mW + clamp(s.x | 0, 0, mW - 1);
      const fogS = 1 - Math.exp(-s.depth * fogK);
      const fa = 1 / (1 + s.depth * s.depth * 0.055);
      const hitF = s.mob ? m.hitFlash : 0;
      const base = s.glow ? 0.95 + 0.25 * Math.sin(state.elapsed * 5 + s.x) : 0;
      for (let x = x0; x < x1; x++) {
        if (s.depth >= zBuf[x]) continue;
        const u = (((x - left) / size) * tw) | 0;
        for (let y = y0; y < y1; y++) {
          const v = (((y - top) / size) * th) | 0;
          const ti = (v * tw + u) * 4;
          const a = td[ti + 3];
          if (a < 110) continue;
          const idx = y * W + x;
          const fl = flashMask[idx] * fa;
          let r, g, b;
          if (s.glow) {
            r = td[ti] * base; g = td[ti + 1] * base; b = td[ti + 2] * base;
          } else {
            const lr = (LR[ci] * 1.3 + fl * fR * 1.15 + 0.03) * bright, lg = (LG[ci] * 1.3 + fl * fG * 1.15 + 0.02) * bright, lb = (LB[ci] * 1.3 + fl * fB * 1.15 + 0.02) * bright;
            r = td[ti] * lr; g = td[ti + 1] * lg; b = td[ti + 2] * lb;
            if (hitF > 0) { r += (255 - r) * hitF; g += (255 - g) * hitF; b += (255 - b) * hitF; }
          }
          r += (fogR - r) * fogS; g += (fogG - g) * fogS; b += (fogB - b) * fogS;
          buf32[idx] = 0xff000000 | ((b > 255 ? 255 : b) << 16) | ((g > 255 ? 255 : g) << 8) | (r > 255 ? 255 : r);
        }
      }
    }
    // 포자 입자
    for (const p of particles) {
      const hh = ((p.h + state.elapsed * p.sp) % 1);
      const pxw = p.x + Math.sin(state.elapsed * 0.7 + p.ph) * 0.25, pyw = p.y + Math.cos(state.elapsed * 0.6 + p.ph) * 0.25;
      const dx = pxw - px, dy = pyw - py;
      const depth = dx * ca + dy * sa; if (depth < 0.2 || depth > 9) continue;
      const lat = -dx * sa + dy * ca;
      const sx = (W / 2 + focal * lat / depth) | 0;
      if (sx < 0 || sx >= W || depth >= zBuf[sx]) continue;
      const sy = (horizon + focal * (0.5 - hh) / depth) | 0;
      const sz = Math.max(1, (focal * 0.018 / depth) | 0);
      const a = (1 - depth / 9) * 0.8;
      for (let yy = sy; yy < sy + sz; yy++) {
        if (yy < 0 || yy >= H) continue;
        for (let xx = sx; xx < Math.min(W, sx + sz); xx++) {
          const i = yy * W + xx, c = buf32[i];
          const r = c & 255, g = (c >> 8) & 255, b = (c >> 16) & 255;
          buf32[i] = 0xff000000 | (((b + (p.col[2] - b) * a) | 0) << 16) | (((g + (p.col[1] - g) * a) | 0) << 8) | ((r + (p.col[0] - r) * a) | 0);
        }
      }
    }
    ctx.putImageData(img, 0, 0);
    return horizon;
  }

  const lampSet = new Set();
  function isLampCell(x, y) { return lampSet.has(y * 64 + x); }
  function lampLevel(x, y) { return lampLv[y * state.mapW + x] || 0.02; }

  function renderOverlays() {
    const W = RW, H = RH, s = H / 270;
    for (const z of state.zones) {
      const d = Math.hypot(z.x - state.px, z.y - state.py);
      if (d < z.r + 1.2) {
        const a = Math.max(0, 1 - d / (z.r + 1.2)) * 0.16;
        if (z.type === 'spore') { ctx.fillStyle = `rgba(60,230,110,${a.toFixed(3)})`; ctx.fillRect(0, 0, W, H); }
        else if (z.type === 'sensor') { ctx.fillStyle = `rgba(255,30,50,${(a * (0.6 + 0.4 * Math.sin(state.elapsed * 10))).toFixed(3)})`; ctx.fillRect(0, 0, W, H); }
      }
    }
    drawEmitter(W, H, s);
    if (state.misfold >= 55 && (state.glitchTimer > 0 || Math.random() < (state.misfold - 50) * 0.0028) && !cfg.reduceFlash) {
      for (let i = 0; i < 4; i++) {
        const sy = Math.floor(Math.random() * H), sh = (6 + Math.random() * 18) * s;
        ctx.drawImage(el.scene, 0, sy, W, sh, (Math.random() - 0.5) * 22 * s, sy, W, sh);
      }
      ctx.fillStyle = 'rgba(180,50,255,0.12)'; ctx.fillRect(0, 0, W, H);
    }
    if (state.holdingBreath) {
      const vg = ctx.createRadialGradient(W / 2, H / 2, W * 0.18, W / 2, H / 2, Math.max(W, H) * 0.62);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(0,0,0,${Math.min(0.85, 0.55 + state.breathHoldTime * 0.05).toFixed(2)})`);
      ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    }
  }

  function drawEmitter(W, H, s) {
    const run = state.sprinting ? 1.8 : 1;
    const swayX = Math.cos(state.walkPhase * 0.5) * 8 * s * run;
    const bob = Math.abs(Math.sin(state.walkPhase)) * 4 * s * run;
    const recoil = state.weaponTimer > 0 ? 14 * s * (state.weaponTimer / 0.32) : 0;
    const cx = Math.floor(W * 0.5 + swayX + W * 0.14);
    const by = Math.floor(H + 10 * s + bob + recoil + state.pitch * 30 * s);
    ctx.save(); ctx.translate(cx, by); ctx.scale(s, s);
    if (state.weaponTimer > 0.12) {
      const col = { uv: 'rgba(130,220,255,0.9)', heat: 'rgba(255,120,30,0.9)', sonic: 'rgba(120,255,170,0.85)' }[state.weaponMode] || 'rgba(190,100,255,0.75)';
      const gr = ctx.createRadialGradient(0, -72, 4, 0, -72, 56); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, -72, 56, 0, Math.PI * 2); ctx.fill();
    }
    // 손전등 몸통 + 방출기
    ctx.fillStyle = '#101a1e'; ctx.fillRect(-30, -56, 60, 64);
    ctx.fillStyle = '#22343b'; ctx.fillRect(-24, -66, 48, 22);
    ctx.fillStyle = '#2f464e'; ctx.fillRect(-24, -66, 48, 3);
    ctx.fillStyle = '#0a1114'; ctx.fillRect(-12, -76, 24, 14);
    const core = state.weaponTimer > 0 ? ({ heat: '#ff6a2b', sonic: '#7cff6b', uv: '#9fe8ff' }[state.weaponMode] || '#c864ff') : '#4ef2d2';
    ctx.fillStyle = core; ctx.fillRect(-7, -72, 14, 5); ctx.fillRect(-16, -42, 32, 3);
    // 상태등
    ctx.fillStyle = state.suitBreached ? (Math.sin(state.elapsed * 10) > 0 ? '#ff3b4e' : '#401016') : '#2a5a3a'; ctx.fillRect(16, -52, 5, 4);
    ctx.fillStyle = state.light && state.battery > 0 ? '#fff3b0' : '#3a3a30'; ctx.fillRect(-21, -52, 5, 4);
    // 장갑 낀 손
    ctx.fillStyle = '#2f3d41'; ctx.fillRect(-44, -36, 16, 44); ctx.fillRect(28, -36, 16, 44);
    ctx.fillStyle = '#3d4f54'; ctx.fillRect(-44, -36, 16, 5); ctx.fillRect(28, -36, 16, 5);
    ctx.fillStyle = '#e8b33a'; ctx.fillRect(-44, -18, 16, 3); ctx.fillRect(28, -18, 16, 3);
    ctx.restore();
  }

  function renderRadar() {
    const c = radarCtx, S = el.radar.width, R = S / 2, sc = S / 13;
    c.clearRect(0, 0, S, S);
    c.save(); c.translate(R, R); c.rotate(-state.angle - Math.PI / 2);
    const px = state.px, py = state.py;
    const wallCols = { 1: '#2b4650', 2: '#24784a', 3: '#2f7aa0', 4: '#2d6448', 5: '#b02a3a', 6: '#4ef2d2' };
    const x0 = Math.floor(px - 9), x1 = Math.ceil(px + 9), y0 = Math.floor(py - 9), y1 = Math.ceil(py + 9);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      if (x < 0 || y < 0 || x >= state.mapW || y >= state.mapH) continue;
      const t = state.map[y][x];
      if (t) { c.fillStyle = wallCols[t] || '#2b4650'; c.fillRect((x - px) * sc, (y - py) * sc, sc + 0.6, sc + 0.6); }
    }
    for (const z of state.zones) {
      if (z.type === 'cryo') continue;
      c.fillStyle = z.type === 'spore' ? 'rgba(110,255,140,.22)' : 'rgba(255,59,78,.26)';
      c.beginPath(); c.arc((z.x - px) * sc, (z.y - py) * sc, z.r * sc, 0, 7); c.fill();
    }
    for (const o of state.worldObjs) {
      if (!o.active) continue;
      c.fillStyle = o.kind === 'log' ? '#d988ff' : (o.kind === 'goal' || o.kind === 'final') ? '#ffb84d' : '#4ef2d2';
      const blink = (o.kind === 'goal' || o.kind === 'final') && Math.sin(state.elapsed * 6) > 0 ? 1.4 : 1;
      c.fillRect((o.x - px) * sc - 2.5 * blink, (o.y - py) * sc - 2.5 * blink, 5 * blink, 5 * blink);
    }
    if (state.guide.path.length && guideOn()) {
      c.strokeStyle = 'rgba(78,242,210,.55)'; c.lineWidth = 2; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(0, 0);
      state.guide.path.slice(0, 12).forEach((p) => c.lineTo((p.x - px) * sc, (p.y - py) * sc)); c.stroke(); c.setLineDash([]);
    }
    const m = state.monster;
    if (DIFF[state.diff].radarMob && (m.dist < 7.5 || m.alertTimer > 0)) {
      const a = 0.5 + 0.5 * Math.sin(state.elapsed * 10);
      c.fillStyle = `rgba(255,59,78,${0.5 + a * 0.5})`; c.beginPath(); c.arc((m.x - px) * sc, (m.y - py) * sc, 4.5, 0, 7); c.fill();
    }
    c.restore();
    // 플레이어 (가운데, 위쪽을 바라봄)
    c.fillStyle = 'rgba(78,242,210,.16)'; c.beginPath(); c.moveTo(R, R); c.arc(R, R, R * 0.8, -Math.PI / 2 - 0.6, -Math.PI / 2 + 0.6); c.closePath(); c.fill();
    c.fillStyle = '#7cff6b'; c.beginPath(); c.moveTo(R, R - 7); c.lineTo(R + 5, R + 5); c.lineTo(R, R + 2); c.lineTo(R - 5, R + 5); c.closePath(); c.fill();
  }

  function renderBigMap() {
    const cv = el.bigmapCv, c = cv.getContext('2d'), S = cv.width, sc = S / state.mapW;
    c.fillStyle = '#030708'; c.fillRect(0, 0, S, S);
    const wallCols = { 1: '#2b4650', 2: '#24784a', 3: '#2f7aa0', 4: '#2d6448', 5: '#b02a3a', 6: '#4ef2d2' };
    for (let y = 0; y < state.mapH; y++) for (let x = 0; x < state.mapW; x++) {
      const i = y * state.mapW + x;
      const seen = explored[i] || state.diff === 'easy';
      const t = state.map[y][x];
      if (!seen) { c.fillStyle = '#071012'; c.fillRect(x * sc, y * sc, sc, sc); continue; }
      c.fillStyle = t ? (wallCols[t] || '#2b4650') : '#0b1517';
      c.fillRect(x * sc, y * sc, sc - (t ? 0 : 1), sc - (t ? 0 : 1));
    }
    for (const z of state.zones) {
      if (z.type === 'cryo') continue;
      c.fillStyle = z.type === 'spore' ? 'rgba(110,255,140,.2)' : 'rgba(255,59,78,.22)';
      c.beginPath(); c.arc(z.x * sc, z.y * sc, z.r * sc, 0, 7); c.fill();
    }
    for (const o of state.worldObjs) {
      if (!o.active) continue;
      c.fillStyle = o.kind === 'log' ? '#d988ff' : (o.kind === 'goal' || o.kind === 'final') ? '#ffb84d' : '#4ef2d2';
      c.beginPath(); c.arc(o.x * sc, o.y * sc, sc * 0.28, 0, 7); c.fill();
    }
    const m = state.monster;
    if (DIFF[state.diff].radarMob && (m.dist < 7.5 || m.alertTimer > 0)) { c.fillStyle = '#ff3b4e'; c.beginPath(); c.arc(m.x * sc, m.y * sc, sc * 0.35, 0, 7); c.fill(); }
    c.save(); c.translate(state.px * sc, state.py * sc); c.rotate(state.angle);
    c.fillStyle = '#7cff6b'; c.beginPath(); c.moveTo(sc * 0.5, 0); c.lineTo(-sc * 0.35, sc * 0.3); c.lineTo(-sc * 0.35, -sc * 0.3); c.closePath(); c.fill(); c.restore();
  }

  function renderECG(dt) {
    const W = el.ecg.width, H = el.ecg.height, mid = H * 0.58;
    let y = mid;
    if (state.ecgPulse > 0) {
      const p = state.ecgPulse;
      if (p > 0.72) y = mid - 11 * Math.sin(((1 - p) / 0.28) * Math.PI);
      else if (p > 0.5) y = mid + 5 * Math.sin(((0.72 - p) / 0.22) * Math.PI);
      else if (p > 0.2) y = mid - 2.5 * Math.sin(((0.5 - p) / 0.3) * Math.PI);
      state.ecgPulse = Math.max(0, p - dt * 4.5);
    } else y += (Math.random() - 0.5);
    state.ecg.push(y); if (state.ecg.length > W) state.ecg.shift();
    ecgCtx.clearRect(0, 0, W, H);
    ecgCtx.strokeStyle = state.bpm >= 130 ? '#ff3b4e' : state.bpm >= 100 ? '#ffb84d' : '#7cff6b';
    ecgCtx.lineWidth = 1.6; ecgCtx.shadowColor = ecgCtx.strokeStyle; ecgCtx.shadowBlur = 4;
    ecgCtx.beginPath();
    for (let i = 0; i < state.ecg.length; i++) i ? ecgCtx.lineTo(i, state.ecg[i]) : ecgCtx.moveTo(i, state.ecg[i]);
    ecgCtx.stroke(); ecgCtx.shadowBlur = 0;
  }

  // =========================================================================
  // 9. 자막 · 알림
  // =========================================================================
  let subTimer = 0;
  function setSubtitle(text, type = 'normal') {
    let who = '', body = text;
    const mm = /^\[([^\]]+)\]\s*:?\s*/.exec(text);
    if (mm) { who = mm[1]; body = text.slice(mm[0].length); }
    el.subWho.textContent = who; el.subWho.style.display = who ? '' : 'none';
    el.subText.textContent = body;
    el.subs.className = 'subs' + (type !== 'normal' ? ' ' + type : '');
    subTimer = Math.min(13, 4 + body.length * 0.06);
    if (state) { state.radio.push({ t: state.elapsed, text, type }); if (state.radio.length > 60) state.radio.shift(); }
  }
  let toastT = null;
  function toast(a, b, ms = 2400) {
    el.toast1.textContent = a; el.toast2.textContent = b;
    el.toast.classList.add('on'); clearTimeout(toastT);
    toastT = setTimeout(() => el.toast.classList.remove('on'), ms);
  }
  function triggerFlash(color, dur = 220) {
    if (cfg.reduceFlash) color = color.replace(/[\d.]+\)$/, (v) => Math.min(0.25, parseFloat(v)) + ')');
    el.fxFlash.style.background = color; el.fxFlash.style.opacity = '0.85';
    setTimeout(() => { el.fxFlash.style.opacity = '0'; }, dur);
  }
  function vibrate(p) { try { if (navigator.vibrate && isTouchDev) navigator.vibrate(p); } catch (e) {} }

  // =========================================================================
  // 10. 상호작용 · 챕터 · 엔딩
  // =========================================================================
  const playing = () => state && state.running && !state.paused && !state.ended;

  function unlockChapterExit() {
    state.exitUnlocked = true;
    for (let x = 0; x < state.mapW; x++) if (state.map[0][x] === 5) state.map[0][x] = 6;
    audio.playAlarmKlaxon(); setTimeout(() => audio.playDoor(), 500);
    triggerFlash('rgba(78,242,210,0.45)', 300);
    setSubtitle(CHAPTERS[state.chapterIdx].missionReady, 'radio');
    toast('BULKHEAD', state.chapterIdx === 4 ? '단말기 활성화' : '출구 격벽 개방');
    state.guide.timer = 0;
  }

  function interactNearby() {
    if (!playing()) return;
    const ch = CHAPTERS[state.chapterIdx];
    if (state.nearExit) { audio.playBeep(1120, 0.18); audio.playDoor(); showChapterIntro(state.chapterIdx + 1, true); return; }
    const obj = state.nearbyObj;
    if (!obj) return;
    audio.playBeep(820, 0.08);
    if (obj.kind === 'goal') {
      obj.active = false; state.goalsDone += 1; audio.playPickup();
      if (obj.id === 'ch4_ovr') { state.monster.alertTimer = 10; audio.playStinger(); setSubtitle('[마스터 서버 해독]: 경고! 강민호 소장은 2년 전 사망했습니다. 무전의 목소리는 반출 AI입니다!', 'danger'); }
      else if (obj.id === 'ch3_v1' || obj.id === 'ch3_v2') { state.zones = state.zones.filter((z) => z.type !== 'cryo'); buildZoneGrid(); setSubtitle(`${obj.label} 완료! 뜨거운 증기가 냉기를 밀어냅니다.`); }
      else setSubtitle(`${obj.label} 완료! (${state.goalsDone}/${ch.goalCount})`);
      if (state.goalsDone >= ch.goalCount) unlockChapterExit();
    } else if (obj.kind === 'log') {
      obj.active = false;
      if (!state.collectedLogs.includes(obj.id)) state.collectedLogs.push(obj.id);
      const seen = jget('misfold_logs_seen', []); if (!seen.includes(obj.id)) { seen.push(obj.id); jset('misfold_logs_seen', seen); }
      const L = TRUTH_LOGS.find((l) => l.id === obj.id);
      audio.playBeep(1040, 0.14); audio.playStinger();
      triggerFlash('rgba(200,100,255,0.4)', 240);
      setSubtitle(`[${L.title}] ${L.body}`, 'hallucination');
      subTimer = 16;
      toast('BLACK BOX ' + state.collectedLogs.length + '/5', L.title.split('—')[1] ? L.title.split('—')[1].trim() : L.title, 2600);
    } else if (obj.kind === 'o2') { obj.active = false; state.o2 = 100; audio.playInject(); setSubtitle('예비 산소통을 직결해 산소 잔량을 100%로 충전했습니다!'); }
    else if (obj.kind === 'sup') { obj.active = false; state.suppressants += 1; audio.playPickup(); setSubtitle('비상용 프리온 억제제 주사기를 1개 확보했습니다. (4)'); }
    else if (obj.kind === 'tape') { obj.active = false; state.tapes += 1; audio.playPickup(); setSubtitle('방호복 기밀 봉합 테이프를 1개 확보했습니다. (5)'); }
    else if (obj.kind === 'final') {
      const n = state.collectedLogs.length;
      el.cTrue.disabled = n < 3;
      el.cTrueT.innerHTML = n >= 3 ? `키메라 소각 <span style="color:var(--pu)">(로그 ${n}/5)</span><small>블랙박스를 확보하고 시설 자폭을 가동한 뒤 탈출한다</small>`
        : `키메라 소각 — 잠김<small>블랙박스 진실 로그가 3개 이상 필요해요 (지금 ${n}/5)</small>`;
      openOv('choice');
    }
    state.guide.timer = 0;
  }

  let typeTimer = null;
  function showChapterIntro(idx, advancing) {
    const ch = CHAPTERS[idx];
    if (advancing) { state.paused = true; state.chapterIdx = idx; state.monster.stunTimer = 99; state.o2 = Math.min(100, state.o2 + 25); state.holdingBreath = false; }
    el.chEyebrow.textContent = `CHAPTER ${ch.num} / 5 · ${DIFF[state.diff].name}`;
    el.chNum.textContent = String(ch.num).padStart(2, '0');
    el.chTitle.textContent = ch.title.replace(/^CHAPTER \d+ : /, '');
    el.chGim.textContent = ch.gimmickHint;
    const goals = ch.objects.filter((o) => o.kind === 'goal' || o.kind === 'final').map((o) => `<div>${o.label}</div>`);
    const logs = ch.objects.filter((o) => o.kind === 'log' && !state.collectedLogs.includes(o.id)).length;
    if (logs) goals.push(`<div class="log">숨겨진 블랙박스 진실 로그 ${logs}개 (선택)</div>`);
    el.chObj.innerHTML = goals.join('');
    const story = ch.story; let i = 0;
    el.chStory.textContent = ''; el.chStory.classList.remove('done');
    clearInterval(typeTimer);
    typeTimer = setInterval(() => {
      i += 2; el.chStory.textContent = story.slice(0, i);
      if (i >= story.length) { clearInterval(typeTimer); el.chStory.classList.add('done'); }
    }, 30);
    el.chGo.onclick = () => {
      if (!el.chStory.classList.contains('done')) { clearInterval(typeTimer); el.chStory.textContent = story; el.chStory.classList.add('done'); return; }
      audio.playBeep(700, 0.12);
      closeAll();
      loadChapter(idx);
      state.running = true; state.ended = false; state.paused = false;
      writeSave();
      showHud(true);
      toast(`CHAPTER ${ch.num}`, ch.title.replace(/^CHAPTER \d+ : /, ''), 2600);
      lockPointer();
    };
    openOv('chapter', true);
  }

  function calcScore(type) {
    const base = { true: 4000, happy: 3000, normal: 2200, bad: 1500 }[type] || 0;
    let s = state.chapterIdx * 600 + state.collectedLogs.length * 250 + base;
    if (base) s += Math.max(0, Math.round(1800 - state.elapsed));
    return Math.round(s * DIFF[state.diff].score);
  }

  function triggerEnding(type) {
    const E = ENDINGS[type];
    const viaChoice = ['normal', 'happy', 'true', 'bad'].includes(type);
    state.ended = true; state.running = false; state.holdingBreath = false;
    audio.setTinnitus(0);
    unlockPointer();
    if (viaChoice) {
      const d = jget(END_KEY, {}); d[type] = true; jset(END_KEY, d);
      try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
    } else state.deaths++;
    const score = calcScore(viaChoice ? type : '');
    const col = { bad: 'var(--rd)', normal: 'var(--am)', happy: 'var(--gr)', true: 'var(--pu)' }[viaChoice ? type : 'bad'];
    el.eBadge.textContent = E.badge; el.eBadge.style.color = col;
    el.eTitle.textContent = E.title; el.eTitle.style.color = col;
    el.eDesc.textContent = E.desc;
    el.eScore.textContent = score.toLocaleString(); el.eDiff.textContent = DIFF[state.diff].name;
    el.sCh.textContent = `CHAPTER ${state.chapterIdx + 1}`;
    el.sTime.textContent = fmtTime(state.elapsed);
    el.sLogs.textContent = `${state.collectedLogs.length} / 5`;
    el.sBpm.textContent = `${Math.round(state.peakBpm)} · ${state.monster.mutationsCount}종`;
    el.eGal.innerHTML = galleryHtml();
    el.eRetry.classList.toggle('hidden', viaChoice);
    showHud(false);
    openOv('ending', true);
    const st = jget(STAT_KEY, { best: 0, games: 0, clears: 0 });
    st.games++; if (viaChoice) st.clears++; if (score > st.best) st.best = score; jset(STAT_KEY, st);
    if (!DEBUG && window.BioGoal) {
      const label = viaChoice ? { true: '진 엔딩', happy: '해피 엔딩', normal: '일반 엔딩', bad: '배드 엔딩' }[type] : '사망 (CH.' + (state.chapterIdx + 1) + ')';
      setTimeout(() => {
        try {
          window.BioGoal.result('misfold', score, {
            text: `${label} · ${score.toLocaleString()}점`,
            rank: { v: window.BioGoal.key([[score, 100000, 1], [state.collectedLogs.length, 6, 1], [Math.round(state.elapsed), 36000, -1]]),
              f: { score, end: label, ch: 'CH.' + (state.chapterIdx + 1), logs: state.collectedLogs.length + '/5', diff: DIFF[state.diff].name, time: Math.round(state.elapsed) } }
          });
        } catch (e) {}
      }, 1400);
    }
  }

  function galleryHtml() {
    const d = jget(END_KEY, {});
    return [['bad', '배드', '☠', 'var(--rd)'], ['normal', '일반', '◐', 'var(--am)'], ['happy', '해피', '☀', 'var(--gr)'], ['true', '진', '◆', 'var(--pu)']]
      .map(([k, n, ic, c]) => `<div class="${d[k] ? 'on' : ''}" style="--c:${c}"><b>${d[k] ? ic : '?'}</b>${n} 엔딩</div>`).join('');
  }

  // =========================================================================
  // 11. 대응 수단
  // =========================================================================
  function useCountermeasure(type) {
    if (!playing()) return;
    if (state.cd[type] > 0) { audio.playDeny(); return; }
    state.cd[type] = 1.2;
    state.weaponMode = type; state.weaponTimer = 0.32;
    if (type === 'uv') { audio.playUVFlash(); triggerFlash('rgba(160,220,255,0.8)', 200); }
    else if (type === 'heat') { audio.playThermalFlare(); triggerFlash('rgba(255,110,30,0.7)', 240); }
    else { audio.playSonicPulse(); triggerFlash('rgba(120,255,180,0.6)', 200); }
    vibrate(30);
    const m = state.monster;
    if (!(m.dist <= 5.6 && m.visible)) {
      setSubtitle('전방 사정거리(약 5m) 안에 변이체가 없습니다. 발사 소음에 Specimen-09이 반응합니다!', 'warn');
      m.alertTimer = Math.max(m.alertTimer, 6); return;
    }
    const res = m.resist[type], lbl = { uv: 'UV 광선', heat: '고열', sonic: '고주파 음향' }[type];
    if (res >= 100) {
      audio.playMonsterShriek(true, 0); m.alertTimer = 12; m.stunTimer = 0; state.shakeTimer = 0.45;
      setSubtitle(`면역! Specimen-09은 [${lbl}]에 완전 내성을 진화시켰습니다! 다른 수단을 쓰세요!`, 'danger');
    } else {
      m.resist[type] = Math.min(100, res + 50);
      m.stunTimer = 5.5; m.stunMax = 5.5; m.danger = 0; m.hitFlash = 1;
      const ang = Math.atan2(m.y - state.py, m.x - state.px);
      const nx = m.x + Math.cos(ang) * 1.4, ny = m.y + Math.sin(ang) * 1.4;
      if (isWall(nx, ny) === 0) { m.x = nx; m.y = ny; }
      if (m.resist[type] >= 100) {
        m.mutationsCount += 1; m.evolved = true; audio.playMonsterShriek(true, 0);
        setSubtitle(`적중! 하지만 조직이 [${lbl}]에 완전 적응해 내성 진화체로 변이했습니다!`, 'danger');
      } else {
        audio.playMonsterShriek(false, 0);
        setSubtitle(`[${lbl}] 적중! Specimen-09이 경직되었습니다. 지금 통과하세요! (내성 50%)`, 'warn');
      }
    }
  }
  function useSuppressant() {
    if (!playing()) return;
    if (state.suppressants <= 0) { audio.playDeny(); setSubtitle('억제제가 없습니다. 보라색 상자를 찾아보세요.', 'warn'); return; }
    state.suppressants--; state.misfold = Math.max(0, state.misfold - 35); state.adrenalineTimer = 8.5;
    state.bpm = Math.min(172, state.bpm + 50); state.monster.alertTimer = Math.max(state.monster.alertTimer, 8);
    state.weaponMode = 'inject'; state.weaponTimer = 0.35;
    audio.playInject(); triggerFlash('rgba(165,90,255,0.45)', 240);
    setSubtitle('프리온 억제제를 투여했습니다. 시야가 맑아지지만 거친 호흡음이 변이체를 유인합니다!', 'warn');
  }
  function patchSuit() {
    if (!playing()) return;
    if (!state.suitBreached) { audio.playDeny(); setSubtitle('방호복이 아직 멀쩡합니다. 찢어졌을 때 쓰세요.', 'normal'); return; }
    if (state.tapes <= 0) { audio.playDeny(); setSubtitle('봉합 테이프가 없습니다!', 'danger'); return; }
    state.tapes--; state.suitBreached = false; audio.playInject();
    setSubtitle('방호복의 찢어진 부위를 봉합했습니다. 산소 누출과 프리온 유입이 차단되었습니다.');
  }
  function setHoldingBreath(on) {
    if (!state || !state.running || state.ended) return;
    if (state.paused && on) return;
    if (on && !state.holdingBreath) {
      if (state.o2 <= 10) { audio.playDeny(); return; }
      state.holdingBreath = true; state.breathHoldTime = 0;
    } else if (!on && state.holdingBreath) {
      state.holdingBreath = false;
      if (state.breathHoldTime > 1.8) { audio.playGasp(); state.bpm = Math.min(165, state.bpm + 15); }
      state.breathHoldTime = 0;
    }
  }
  function toggleLight() {
    if (!playing()) return;
    if (!state.light && state.battery < 3) { audio.playDeny(); setSubtitle('손전등 배터리가 바닥났습니다. 잠시 꺼 두면 충전돼요.', 'warn'); return; }
    state.light = !state.light; audio.playFlashlight(state.light);
  }

  // =========================================================================
  // 12. 입력 상태
  // =========================================================================
  const keys = {};
  const touch = { mx: 0, my: 0, run: false, runToggle: false };
  const gp = { mx: 0, my: 0, lx: 0, ly: 0, run: false, prev: [], connected: false };
  let lastInput = isTouchDev ? 'touch' : 'kb';

  function moveInput() {
    let f = 0, s = 0, t = 0;
    const classic = cfg.scheme === 'classic';
    if (keys.KeyW || keys.ArrowUp) f += 1;
    if (keys.KeyS || keys.ArrowDown) f -= 1;
    if (classic) {
      if (keys.KeyA || keys.ArrowLeft) t -= 1;
      if (keys.KeyD || keys.ArrowRight) t += 1;
      if (keys.KeyQ) s -= 1;
      if (keys.KeyE) s += 1;
    } else {
      if (keys.KeyA) s -= 1;
      if (keys.KeyD) s += 1;
      if (keys.ArrowLeft) t -= 1;
      if (keys.ArrowRight) t += 1;
    }
    f += touch.my + gp.my; s += touch.mx + gp.mx;
    const run = !!(keys.ShiftLeft || keys.ShiftRight || touch.run || touch.runToggle || gp.run);
    return { f: clamp(f, -1, 1), s: clamp(s, -1, 1), t, run };
  }
  const guideOn = () => cfg.guide || state.diff === 'easy';

  // =========================================================================
  // 13. 시뮬레이션
  // =========================================================================
  function update(dt) {
    const D = DIFF[state.diff];
    state.elapsed += dt;
    ['adrenalineTimer', 'shakeTimer', 'glitchTimer', 'weaponTimer', 'sensorCooldown'].forEach((k) => { if (state[k] > 0) state[k] = Math.max(0, state[k] - dt); });
    for (const k in state.cd) if (state.cd[k] > 0) state.cd[k] = Math.max(0, state.cd[k] - dt);
    const ch = CHAPTERS[state.chapterIdx];
    const m = state.monster;

    // 이동
    const inp = moveInput();
    let speed = state.holdingBreath ? 1.25 : 2.8;
    let inSpore = false, inCryo = false, inSensor = false;
    for (const z of state.zones) if (Math.hypot(z.x - state.px, z.y - state.py) < z.r) { if (z.type === 'spore') inSpore = true; if (z.type === 'cryo') inCryo = true; if (z.type === 'sensor') inSensor = true; }
    state.sprinting = inp.run && inp.f > 0.3 && !state.holdingBreath && state.o2 > 5;
    if (state.sprinting) speed = 4.3;
    if (inCryo) speed *= 0.86;
    state.angle += inp.t * 2.35 * dt;
    const ca = Math.cos(state.angle), sa = Math.sin(state.angle);
    let mx = ca * inp.f - sa * inp.s, my = sa * inp.f + ca * inp.s;
    const mag = Math.min(1, Math.hypot(inp.f, inp.s));
    const moved = mag > 0.08;
    state.moving = moved;
    if (moved) {
      const len = Math.hypot(mx, my) || 1;
      const sp = speed * mag * dt;
      const nx = state.px + (mx / len) * sp, ny = state.py + (my / len) * sp, mg = 0.24;
      if (isWall(nx + Math.sign(mx) * mg, state.py) === 0 && isWall(nx, state.py + mg) === 0 && isWall(nx, state.py - mg) === 0) state.px = nx;
      if (isWall(state.px, ny + Math.sign(my) * mg) === 0 && isWall(state.px + mg, ny) === 0 && isWall(state.px - mg, ny) === 0) state.py = ny;
      state.walkPhase += dt * (state.holdingBreath ? 5 : state.sprinting ? 13 : 9.5) * Math.max(0.5, mag);
      if (!state.holdingBreath) {
        state.stepAccum += dt;
        if (state.stepAccum >= (state.sprinting ? 0.28 : 0.42)) { state.stepAccum = 0; audio.playPlayerStep(); if (state.sprinting) audio.playPlayerStep(); }
      }
    }
    // 탐색한 칸
    for (let y = Math.floor(state.py) - 2; y <= Math.floor(state.py) + 2; y++) for (let x = Math.floor(state.px) - 2; x <= Math.floor(state.px) + 2; x++)
      if (x >= 0 && y >= 0 && x < state.mapW && y < state.mapH) explored[y * state.mapW + x] = 1;

    if (inSensor && moved && !state.holdingBreath && state.sensorCooldown <= 0) {
      state.sensorCooldown = 6; m.alertTimer = 10; audio.playAlarmKlaxon();
      triggerFlash('rgba(255,30,50,0.45)', 300);
      setSubtitle('🚨 음향 감시 센서 발동! 숨을 참지 않고 걸어 경보가 울렸습니다—변이체가 달려옵니다!', 'danger');
    }

    // 상호작용 대상
    let best = null, bestD = 1.5;
    for (const o of state.worldObjs) { if (!o.active) continue; const d = Math.hypot(o.x - state.px, o.y - state.py); if (d < bestD) { bestD = d; best = o; } }
    state.nearbyObj = best;
    state.nearExit = state.exitUnlocked && state.chapterIdx < CHAPTERS.length - 1 && Math.hypot(ch.exitPos.x - state.px, ch.exitPos.y - state.py) < 1.65;

    // 손전등 배터리
    if (state.light && state.battery > 0) { state.battery = Math.max(0, state.battery - dt * 0.9); if (state.battery <= 0) { state.light = false; setSubtitle('손전등 배터리가 바닥났습니다! 끄고 기다리면 다시 충전돼요.', 'warn'); } }
    else if (!state.light) state.battery = Math.min(100, state.battery + dt * 3.2);

    // 프리온 · 산소
    let mfRate = state.suitBreached ? 2.0 : 0.42;
    if (inSpore && !state.holdingBreath) mfRate += 3.6;
    state.misfold = Math.min(100, state.misfold + mfRate * D.mf * dt);
    if (state.misfold >= 100) { triggerEnding('prion'); return; }
    let drain = state.suitBreached ? 2.2 : 0.3;
    if (state.sprinting) drain += 0.9;
    if (state.holdingBreath) {
      drain += 6.5; state.breathHoldTime += dt;
      if (state.o2 <= 8) { setHoldingBreath(false); setSubtitle('산소가 한계에 달해 거칠게 숨을 들이쉬었습니다!', 'danger'); }
    }
    state.o2 = Math.max(0, state.o2 - drain * (state.holdingBreath ? 1 : D.o2) * dt);
    if (state.o2 <= 0) { triggerEnding('o2'); return; }

    // 변이체 AI
    if (m.stunTimer > 0) m.stunTimer = Math.max(0, m.stunTimer - dt);
    if (m.attackCooldown > 0) m.attackCooldown = Math.max(0, m.attackCooldown - dt);
    if (m.alertTimer > 0) m.alertTimer = Math.max(0, m.alertTimer - dt);
    if (m.hitFlash > 0) m.hitFlash = Math.max(0, m.hitFlash - dt * 5);
    const dxM = m.x - state.px, dyM = m.y - state.py;
    m.dist = Math.hypot(dxM, dyM);
    m.los = hasLineOfSight(state.px, state.py, m.x, m.y);
    m.relAng = wrapAng(Math.atan2(dyM, dxM) - state.angle);
    m.visible = m.los && Math.abs(m.relAng) < Math.atan(planeLen) + 0.1 && m.dist < 10.5;
    const sense = D.sense;
    const noisy = state.adrenalineTimer > 0 || state.suitBreached || (moved && !state.holdingBreath);
    const lightSeen = state.light && state.battery > 0 && m.los && m.dist < 9 * sense;
    const detected = (m.los && m.dist < (state.holdingBreath ? 2.0 : 7.0) * sense) || (noisy && m.dist < (state.sprinting ? 9.5 : 6.2) * sense) || lightSeen || m.alertTimer > 0;
    if (m.stunTimer <= 0) {
      m.pathTimer -= dt;
      if (m.pathTimer <= 0) {
        m.pathTimer = 0.6;
        if (detected) m.path = findGridPath(m.x, m.y, state.px, state.py);
        else {
          if (Math.hypot(m.patrolTarget.x - m.x, m.patrolTarget.y - m.y) < 1.3 || m.path.length === 0) {
            const pts = [{ x: 3.5, y: 3.5 }, { x: 18.5, y: 3.5 }, { x: 10.5, y: 11.5 }, { x: 3.5, y: 17.5 }, { x: 18.5, y: 17.5 }];
            m.patrolTarget = pts[Math.floor(Math.random() * pts.length)];
            if (isWall(m.patrolTarget.x, m.patrolTarget.y)) m.patrolTarget = { x: state.px, y: state.py };
          }
          m.path = findGridPath(m.x, m.y, m.patrolTarget.x, m.patrolTarget.y);
        }
      }
      const spd = (m.evolved ? 2.0 : 1.6) * ch.mobSpeedMul * D.mob * (detected ? 1.15 : 0.75) * (inCryo ? 0.85 : 1);
      let tx = m.x, ty = m.y;
      if (detected && m.los && m.dist < 4.5) { tx = state.px; ty = state.py; }
      else if (m.path.length) { tx = m.path[0].x; ty = m.path[0].y; if (Math.hypot(tx - m.x, ty - m.y) < 0.35) m.path.shift(); }
      const mdx = tx - m.x, mdy = ty - m.y, ml = Math.hypot(mdx, mdy);
      if (ml > 0.05) {
        const nx = m.x + (mdx / ml) * spd * dt, ny = m.y + (mdy / ml) * spd * dt;
        if (isWall(nx, m.y) === 0) m.x = nx;
        if (isWall(m.x, ny) === 0) m.y = ny;
        m.stepAccum += dt * (detected ? 1.5 : 1);
        if (m.stepAccum >= 0.6) { m.stepAccum = 0; audio.playSpatialMonsterStep(Math.sin(m.relAng), m.dist); }
      }
      if (m.dist < 0.88 && m.attackCooldown <= 0) {
        m.attackCooldown = 4.2; m.stunTimer = 2.8; m.stunMax = 2.8;
        audio.playMonsterShriek(true, Math.sin(m.relAng));
        state.shakeTimer = 0.65; vibrate([80, 40, 120]);
        el.fxBlood.style.opacity = '0.92'; setTimeout(() => { el.fxBlood.style.opacity = '0'; }, 850);
        if (!state.suitBreached) {
          state.suitBreached = true; state.o2 = Math.max(12, state.o2 - 20); state.misfold = Math.min(95, state.misfold + 16); state.bpm = 175;
          setSubtitle('변이체에게 습격당해 방호복이 찢어졌습니다! 즉시 봉합 테이프(5)를 사용하세요!', 'danger');
          const ang = Math.atan2(state.py - m.y, state.px - m.x);
          const kx = state.px + Math.cos(ang) * 0.6, ky = state.py + Math.sin(ang) * 0.6;
          if (!isWall(kx, ky)) { state.px = kx; state.py = ky; }
        } else { triggerEnding('consumed'); return; }
      }
    }
    m.danger = m.dist < 5.8 && m.los ? clamp((1 - (m.dist - 0.8) / 5) * 100, 0, 100) : 0;

    // 심박 · 호흡 · 환각
    let tb = 70;
    if (state.misfold > 40) tb += (state.misfold - 40) * 0.4;
    if (state.suitBreached) tb += 26;
    if (m.dist < 6.5) tb += (6.5 - m.dist) * 14;
    if (state.sprinting) tb += 18;
    if (state.adrenalineTimer > 0) tb = Math.max(tb, 152);
    if (state.holdingBreath) tb -= 10;
    state.bpm += (tb - state.bpm) * Math.min(1, dt * 2.4);
    if (state.bpm > state.peakBpm) state.peakBpm = Math.round(state.bpm);
    state.hbAccum += dt;
    if (state.hbAccum >= 60 / Math.max(55, state.bpm)) { state.hbAccum = 0; state.ecgPulse = 1; if (state.bpm >= 84 || m.dist < 6) audio.playHeartbeat(Math.max(0, (state.bpm - 68) / 100)); }
    if (!state.holdingBreath) {
      state.breathAccum += dt;
      if (state.breathAccum >= Math.max(0.75, 2.2 - (state.bpm - 65) * 0.011)) { state.breathAccum = 0; audio.playBreath(state.breathPhaseInhale, Math.max(0.15, (state.bpm - 65) / 110)); state.breathPhaseInhale = !state.breathPhaseInhale; }
    }
    let tin = 0;
    if (state.holdingBreath) tin += Math.min(0.045, state.breathHoldTime * 0.012);
    if (state.misfold >= 55) tin += ((state.misfold - 55) / 45) * 0.028;
    audio.setTinnitus(tin);
    if (state.misfold >= 30) {
      state.hallucinationTimer -= dt;
      if (state.hallucinationTimer <= 0) {
        state.hallucinationTimer = Math.max(6, 15 - state.misfold * 0.08) + Math.random() * 4;
        audio.playHallucination();
        if (state.misfold >= 55) { state.glitchTimer = 0.65; setSubtitle('측두엽·후두엽 변성: 등 뒤에서 내 자신의 목소리가 속삭이는 환청이 들립니다...', 'hallucination'); }
      }
    }

    // 길잡이
    const g = state.guide;
    g.timer -= dt;
    if (g.timer <= 0) {
      g.timer = 0.4;
      let tgt = null;
      if (state.exitUnlocked && state.chapterIdx < CHAPTERS.length - 1) tgt = { x: ch.exitPos.x, y: Math.max(1.5, ch.exitPos.y), exit: true };
      else {
        let bd = 1e9;
        for (const o of state.worldObjs) if (o.active && (o.kind === 'goal' || o.kind === 'final')) { const d = Math.hypot(o.x - state.px, o.y - state.py); if (d < bd) { bd = d; tgt = o; } }
      }
      g.target = tgt;
      g.path = tgt ? findGridPath(state.px, state.py, tgt.x, tgt.y) : [];
      g.dist = g.path.length;
    }
    state.zoneFlags = { inSpore, inCryo, inSensor };
  }

  // =========================================================================
  // 14. HUD 갱신
  // =========================================================================
  function updateHud(dt) {
    const ch = CHAPTERS[state.chapterIdx], m = state.monster, z = state.zoneFlags || {};
    setT(el.objCh, `CH.${ch.num} · ${ch.short.replace(/^CH\.\d+ /, '')}`);
    setT(el.objText, state.exitUnlocked ? ch.missionReady : ch.missionActive(state.goalsDone, ch.goalCount));
    const pipsKey = state.goalsDone + '/' + ch.goalCount + (state.exitUnlocked ? 'x' : '');
    if (el.objPips._k !== pipsKey) {
      el.objPips._k = pipsKey;
      let h = ''; for (let i = 0; i < ch.goalCount; i++) h += `<i class="${i < state.goalsDone ? 'on' : ''}"></i>`;
      if (state.chapterIdx < 4) h += `<i class="${state.exitUnlocked ? 'exit' : ''}" style="flex:.5"></i>`;
      el.objPips.innerHTML = h;
    }
    setT(el.tagLogs, `◆ 로그 ${state.collectedLogs.length}/5`);
    setT(el.tagTime, fmtTime(state.elapsed));
    setT(el.tagDiff, DIFF[state.diff].name);
    let zt = '', zc = '';
    if (z.inSpore) { zt = state.holdingBreath ? '포자 차단 중' : '☣ 포자! 숨 참기'; zc = state.holdingBreath ? 'calm' : ''; }
    else if (z.inSensor) { zt = state.holdingBreath ? '센서 회피 중' : '🚨 음향 센서! 숨 참기'; zc = state.holdingBreath ? 'calm' : ''; }
    else if (z.inCryo) { zt = '❄ 극저온 구역'; zc = 'cold'; }
    setC(el.tagZone, 'hidden', !zt); setT(el.tagZone, zt); setC(el.tagZone, 'calm', zc === 'calm'); setC(el.tagZone, 'cold', zc === 'cold');

    // 나침반
    const g = state.guide;
    const showG = guideOn() && g.target && g.path.length > 0;
    setC(el.compass, 'hidden', !showG);
    if (showG) {
      let tp = g.path[Math.min(g.path.length - 1, 1)];
      for (let i = Math.min(g.path.length - 1, 4); i >= 1; i--) if (hasLineOfSight(state.px, state.py, g.path[i].x, g.path[i].y)) { tp = g.path[i]; break; }
      const rel = wrapAng(Math.atan2(tp.y - state.py, tp.x - state.px) - state.angle);
      el.cmpArrow.style.transform = `rotate(${rel.toFixed(3)}rad)`;
      setT(el.cmpText, (g.target.exit ? '출구 격벽 ' : (g.target.label || '목표').replace(/ \(.+\)$/, '').slice(0, 16) + ' ') + g.dist + 'm');
      setC(el.compass, 'exit', !!g.target.exit);
    }

    // 위험
    const showDanger = m.danger > 6;
    setC(el.danger, 'hidden', !showDanger);
    if (showDanger) {
      const stun = m.stunTimer > 0;
      setC(el.danger, 'stun', stun);
      setT(el.dangerText, stun ? `SPECIMEN-09 경직 ${m.stunTimer.toFixed(1)}초 — 지금 지나가세요!` : (m.evolved ? '⚠ 내성 진화체 추격! 내성 없는 무기 · 숨 참기' : '⚠ SPECIMEN-09 근접! 1·2·3 대응 · 숨 참기'));
      setW(el.dangerFill, stun ? (m.stunTimer / m.stunMax) * 100 : m.danger);
    }
    // 위험 방향 고리
    const heard = m.dist < 8 && m.stunTimer <= 0 && !(m.visible && m.dist < 6);
    el.threat.style.opacity = heard ? String(clamp(1.15 - m.dist / 8, 0.15, 0.95)) : '0';
    if (heard) el.threatArc.style.transform = `rotate(${m.relAng.toFixed(3)}rad)`;

    // 생체
    setT(el.bpm, Math.round(state.bpm));
    el.bpm.style.color = state.bpm >= 130 ? 'var(--rd)' : state.bpm >= 100 ? 'var(--am)' : 'var(--gr)';
    const o2 = Math.max(0, Math.round(state.o2));
    setT(el.o2Txt, o2); setW(el.o2Bar, o2);
    el.o2Bar.style.background = o2 < 25 ? 'var(--rd)' : o2 < 50 ? 'var(--am)' : 'var(--cy)';
    const mf = Math.min(100, Math.round(state.misfold));
    setT(el.mfTxt, mf); setW(el.mfBar, mf);
    el.mfBar.style.background = mf >= 75 ? 'var(--rd)' : mf >= 45 ? '#d94eff' : '#9864ff';
    setT(el.suit, state.suitBreached ? '⚠ 방호복 파손 · 5' : '방호복 정상'); setC(el.suit, 'bad', state.suitBreached);
    const lobe = state.misfold >= 80 ? ['해마 손상 위험', 'crit'] : state.misfold >= 55 ? ['후두엽 시각 왜곡', 'warn'] : state.misfold >= 30 ? ['측두엽 환청', 'warn'] : ['신경 정상', ''];
    setT(el.lobe, lobe[0]); setC(el.lobe, 'warn', lobe[1] === 'warn'); setC(el.lobe, 'crit', lobe[1] === 'crit');
    setT(el.bat, `🔦 ${Math.round(state.battery)}%${state.light ? '' : ' 꺼짐'}`); setC(el.bat, 'low', state.battery < 25);
    el.fxCrack.classList.toggle('on', state.suitBreached);
    let fog = 0.1; if (z.inCryo) fog += 0.4; if (state.bpm > 115) fog += 0.18; if (state.holdingBreath) fog += 0.22;
    el.fxFog.style.opacity = Math.min(0.85, fog).toFixed(2);
    el.fxLowO2.style.opacity = state.o2 < 25 ? ((25 - state.o2) / 25 * (0.7 + 0.3 * Math.sin(state.elapsed * 4))).toFixed(2) : '0';

    // 상호작용
    let it = '', cls = '';
    if (state.nearExit) { it = `다음 구역으로 (CH.${state.chapterIdx + 2})`; cls = 'exit'; }
    else if (state.nearbyObj) { it = state.nearbyObj.label; cls = state.nearbyObj.kind === 'log' ? 'log' : ''; }
    setC(el.interact, 'hidden', !it);
    if (it) {
      setT(el.interactText, it); setC(el.interact, 'exit', cls === 'exit'); setC(el.interact, 'log', cls === 'log');
      setT(el.interactKey, lastInput === 'pad' ? 'A' : lastInput === 'touch' ? '탭' : cfg.scheme === 'classic' ? 'F' : 'E');
    }
    setC(el.cross, 'hot', !!it);
    el.tbUse.disabled = !it; setC(el.tbUse, 'ready', !!it);
    setT(el.tbUse, state.nearExit ? '이동' : state.nearbyObj ? (state.nearbyObj.kind === 'log' ? '로그' : state.nearbyObj.kind === 'goal' || state.nearbyObj.kind === 'final' ? '작동' : '줍기') : '사용');

    // 도구
    const setRes = (v, bar, btn, cdv) => {
      setW(bar, v); setC(btn, 'immune', v >= 100);
      const cdm = btn.querySelector('.cdm'); if (cdm) cdm.style.height = (cdv / 1.2 * 100).toFixed(0) + '%';
    };
    setRes(m.resist.uv, el.rUV, el.tUV, state.cd.uv); setRes(m.resist.heat, el.rHeat, el.tHeat, state.cd.heat); setRes(m.resist.sonic, el.rSonic, el.tSonic, state.cd.sonic);
    setT(el.cSup, state.suppressants); setT(el.cPatch, state.tapes);
    el.tSup.disabled = state.suppressants <= 0; el.tPatch.disabled = state.tapes <= 0 || !state.suitBreached;
    setC(el.tBreath, 'on', state.holdingBreath); setC(el.tbBreath, 'on', state.holdingBreath);
    setC(el.tLight, 'on', state.light); setC(el.tbLight, 'on', state.light);
    setC(el.tbRun, 'on', touch.runToggle);
    el.stick.classList.toggle('run', state.sprinting && lastInput === 'touch');

    // 자막 시간
    if (subTimer > 0) { subTimer -= dt; setC(el.subs, 'fade', subTimer <= 0); }
  }

  // =========================================================================
  // 15. 메뉴 · 오버레이
  // =========================================================================
  const ovStack = [];
  const PAUSING = ['pause', 'settings', 'help', 'journal', 'choice', 'chapter', 'ending'];
  function openOv(id, exclusive) {
    if (exclusive) closeAll();
    const n = $(id); n.classList.remove('hidden');
    const i = ovStack.indexOf(id); if (i >= 0) ovStack.splice(i, 1);
    ovStack.push(id);
    if (state && state.running && PAUSING.includes(id)) state.paused = true;
    unlockPointer();
    keysReset();
    setTimeout(() => focusFirst(n), 30);
    audio.playClick();
  }
  function closeOv(id) {
    const n = $(id); if (!n) return;
    n.classList.add('hidden');
    const i = ovStack.indexOf(id); if (i >= 0) ovStack.splice(i, 1);
    if (!ovStack.some((o) => PAUSING.includes(o)) && state && state.running && !state.ended && el.title.classList.contains('hidden')) { state.paused = false; lastTs = 0; }
    const top = ovStack[ovStack.length - 1]; if (top) focusFirst($(top));
  }
  function closeAll() { ovStack.slice().forEach((id) => { $(id).classList.add('hidden'); }); ovStack.length = 0; }
  const topOv = () => ovStack[ovStack.length - 1] || null;
  function focusables(root) { return [...root.querySelectorAll('button:not([disabled]),a[href],input')].filter((b) => b.offsetParent !== null && !b.closest('.hidden')); }
  function focusFirst(root) { if (lastInput === 'touch') return; const f = focusables(root); const p = f.find((b) => b.classList.contains('primary')) || f.find((b) => !b.classList.contains('x')) || f[0]; if (p) p.focus({ preventScroll: true }); }
  function moveFocus(dir) {
    const top = topOv(); if (!top) return;
    const f = focusables($(top)); if (!f.length) return;
    let i = f.indexOf(document.activeElement);
    i = i < 0 ? 0 : (i + dir + f.length) % f.length;
    f[i].focus(); audio.playHover();
  }
  function backAction() {
    const top = topOv();
    if (!top) { if (state && state.running && !state.ended) openPause(); return; }
    if (top === 'title' || top === 'chapter' || top === 'ending' || top === 'choice') return;
    closeOv(top);
  }

  function showHud(on) { el.hud.classList.toggle('hidden', !on); if (on) requestAnimationFrame(stickHome); }

  function openPause() {
    if (!state || !state.running || state.ended) return;
    const ch = CHAPTERS[state.chapterIdx];
    el.pauseTitle.textContent = ch.title.replace(/^CHAPTER (\d+) : /, 'CH.$1 · ');
    el.pauseInfo.textContent = `${DIFF[state.diff].name} · 진행 ${fmtTime(state.elapsed)} · 로그 ${state.collectedLogs.length}/5 · 목표 ${state.goalsDone}/${CHAPTERS[state.chapterIdx].goalCount}`;
    openOv('pause');
  }

  function refreshTitle() {
    const sv = readSave();
    el.mContinue.classList.toggle('hidden', !sv);
    el.mNew.classList.toggle('primary', !sv);
    if (sv) el.mContinueSub.textContent = `CHAPTER ${sv.chapterIdx + 1} 시작 지점 · ${DIFF[sv.diff].name} · 로그 ${sv.collectedLogs.length}/5`;
    const d = jget(END_KEY, {});
    const n = ['bad', 'normal', 'happy', 'true'].filter((k) => d[k]).length;
    el.mGalleryR.textContent = `엔딩 ${n}/4`;
    el.tFoot.innerHTML = [['bad', '배드', 'var(--rd)'], ['normal', '일반', 'var(--am)'], ['happy', '해피', 'var(--gr)'], ['true', '진', 'var(--pu)']]
      .map(([k, l, c]) => `<span class="eb ${d[k] ? 'on' : ''}" style="--c:${c}">${d[k] ? '✓' : '·'} ${l} 엔딩</span>`).join('');
  }
  function toTitle() {
    if (state && state.running && !state.ended) writeSave();
    if (state) { state.running = false; state.paused = true; }
    showHud(false); closeAll(); unlockPointer();
    refreshTitle(); openOv('title');
    audio.setTinnitus(0);
  }

  function startNew(diff) {
    audio.init(); applyVolume();
    state = newState(diff);
    state.chapterIdx = 0;
    loadChapter(0);
    state.running = false;
    showChapterIntro(0, false);
  }
  function continueGame() {
    const sv = readSave(); if (!sv) return;
    audio.init(); applyVolume();
    restore(sv);
    loadChapter(sv.chapterIdx);
    state.running = false;
    showChapterIntro(sv.chapterIdx, false);
  }
  function retryChapter() {
    const sv = readSave();
    audio.init();
    const deaths = state.deaths;
    if (sv && sv.chapterIdx === state.chapterIdx) restore(sv);
    state.o2 = 100; state.misfold = Math.min(state.misfold, 28); state.suitBreached = false;
    state.suppressants = Math.max(state.suppressants, DIFF[state.diff].items); state.tapes = Math.max(state.tapes, DIFF[state.diff].items);
    state.deaths = deaths; state.ended = false;
    closeAll();
    loadChapter(state.chapterIdx);
    state.running = true; state.paused = false; lastTs = 0;
    writeSave();
    showHud(true); lockPointer();
    toast('RETRY', CHAPTERS[state.chapterIdx].title.replace(/^CHAPTER \d+ : /, ''));
  }

  // ----- 설정 화면 -----
  const SETTINGS = [
    ['sens', '마우스 감도', 'range', [0.2, 3, 0.05], 'PC에서 화면을 클릭하면 마우스로 둘러봐요'],
    ['tsens', '터치 시점 감도', 'range', [0.3, 3, 0.05]],
    ['invertY', '위아래 시점 반전', 'seg', [[false, '끔'], [true, '켬']]],
    ['scheme', '키보드 방식', 'seg', [['modern', '현대식'], ['classic', '클래식']], '현대식: A/D 옆걸음 · 클래식: A/D 회전, Q/E 옆걸음'],
    ['quality', '화질', 'seg', [['auto', '자동'], ['low', '낮음'], ['mid', '보통'], ['high', '높음']], '느리면 자동이 알아서 낮춰요'],
    ['bright', '밝기', 'range', [0.6, 1.8, 0.05]],
    ['vol', '소리 크기', 'range', [0, 1, 0.05]],
    ['guide', '목표 길잡이 (나침반·지도 경로)', 'seg', [[true, '켬'], [false, '끔']], '쉬움 난이도에서는 항상 켜져요'],
    ['subSize', '자막 크기', 'seg', [['s', '작게'], ['m', '보통'], ['l', '크게']]],
    ['shake', '화면 흔들림', 'seg', [[true, '켬'], [false, '끔']]],
    ['reduceFlash', '번쩍임·화면 깨짐 줄이기', 'seg', [[false, '끔'], [true, '켬']], '빛에 민감하면 켜 주세요'],
    ['scan', '주사선(CRT) 효과', 'seg', [[true, '켬'], [false, '끔']]]
  ];
  function renderSettings() {
    el.setList.innerHTML = SETTINGS.map(([k, label, type, opt, sub]) => {
      const head = `<span>${label}${sub ? `<small>${sub}</small>` : ''}</span>`;
      if (type === 'range') return `<div class="srow">${head}<input type="range" data-k="${k}" min="${opt[0]}" max="${opt[1]}" step="${opt[2]}" value="${cfg[k]}"></div>`;
      return `<div class="srow">${head}<div class="seg">${opt.map(([v, l]) => `<button data-k="${k}" data-v='${JSON.stringify(v)}' class="${cfg[k] === v ? 'on' : ''}">${l}</button>`).join('')}</div></div>`;
    }).join('') + '<div class="btns"><button class="mbtn center" id="setReset">기본값으로</button></div>';
    el.setList.querySelectorAll('input[type=range]').forEach((r) => r.addEventListener('input', () => { cfg[r.dataset.k] = parseFloat(r.value); saveCfg(); }));
    el.setList.querySelectorAll('.seg button').forEach((b) => b.addEventListener('click', () => {
      cfg[b.dataset.k] = JSON.parse(b.dataset.v); saveCfg();
      b.parentNode.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
      if (b.dataset.k === 'quality') resize();
      audio.playClick();
    }));
    $('setReset').onclick = () => { const m = cfg.muted; Object.assign(cfg, CFG_DEF, { muted: m }); saveCfg(); renderSettings(); resize(); };
  }
  function applyVolume() { if (audio.initialized) { audio.setVolume(cfg.vol); audio.setMuted(cfg.muted); } }
  function applyCfg() {
    document.documentElement.classList.toggle('no-scan', !cfg.scan);
    document.documentElement.classList.toggle('reduce-flash', !!cfg.reduceFlash);
    document.documentElement.style.setProperty('--sub-size', { s: '13px', m: '15px', l: '18px' }[cfg.subSize] || '15px');
    el.btnMute.textContent = cfg.muted ? '🔇' : '🔊'; el.btnMute.classList.toggle('off', cfg.muted);
    applyVolume();
  }

  // ----- 조작법 -----
  const HELP = {
    pc: `<div class="keys">
      <div><kbd>W</kbd> <kbd>S</kbd></div><div>앞으로 · 뒤로</div>
      <div><kbd>A</kbd> <kbd>D</kbd></div><div>옆걸음 (클래식 방식: 회전)</div>
      <div>마우스 · <kbd>←</kbd> <kbd>→</kbd></div><div>둘러보기 (화면을 한 번 클릭하면 마우스 고정)</div>
      <div><kbd>Shift</kbd></div><div>달리기 — 빠르지만 발소리가 크고 산소를 더 써요</div>
      <div><kbd>Space</kbd> 꾹</div><div>숨 참기 — 포자·센서 구역 통과, 들키지 않기</div>
      <div><kbd>E</kbd> · <kbd>Enter</kbd> · 좌클릭</div><div>장치 작동 · 줍기 · 다음 구역 (클래식: <kbd>F</kbd>)</div>
      <div><kbd>F</kbd> · <kbd>L</kbd></div><div>손전등 켜기/끄기 (클래식: <kbd>L</kbd>)</div>
      <div><kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd></div><div>UV · 열선 · 음향으로 변이체 경직</div>
      <div><kbd>4</kbd> <kbd>5</kbd></div><div>억제제 (변성 -35%) · 방호복 봉합</div>
      <div><kbd>Tab</kbd></div><div>지도 크게 보기</div>
      <div><kbd>J</kbd> · <kbd>M</kbd> · <kbd>Esc</kbd></div><div>일지 · 소리 · 메뉴</div></div>`,
    touch: `<div class="keys">
      <div>왼쪽 화면 끌기</div><div>움직이기 — 끝까지 밀면 달리기</div>
      <div>오른쪽 화면 끌기</div><div>둘러보기 (위아래도 돼요)</div>
      <div><b style="color:var(--cy)">숨</b> 버튼 꾹</div><div>숨 참기</div>
      <div><b style="color:var(--am)">사용</b> 버튼</div><div>장치 작동 · 줍기 (화면 가운데 안내를 눌러도 돼요)</div>
      <div>🔦 · 달리기</div><div>손전등 · 달리기 고정</div>
      <div>⚡ 🔥 〰</div><div>UV · 열선 · 음향</div>
      <div>💉 🩹</div><div>억제제 · 봉합</div>
      <div>오른쪽 위 원형 지도</div><div>누르면 크게 보기</div></div>
      <div class="tip">휴대폰은 <b>가로</b>로 돌리면 훨씬 넓게 보여요. 블루투스 키보드·게임패드도 그대로 쓸 수 있어요.</div>`,
    pad: `<div class="keys">
      <div>왼쪽 스틱</div><div>움직이기 (누르면 달리기)</div>
      <div>오른쪽 스틱</div><div>둘러보기</div>
      <div><kbd>A</kbd></div><div>작동 · 줍기 · 메뉴 선택</div>
      <div><kbd>B</kbd> · <kbd>LT</kbd> 꾹</div><div>숨 참기 · (메뉴에서는 뒤로)</div>
      <div><kbd>X</kbd> <kbd>LB</kbd> <kbd>RB</kbd></div><div>UV · 열선 · 음향</div>
      <div><kbd>Y</kbd></div><div>손전등</div>
      <div><kbd>RT</kbd></div><div>달리기</div>
      <div>십자키 ↑ ↓</div><div>억제제 · 봉합 (메뉴에서는 이동)</div>
      <div><kbd>Start</kbd> · <kbd>Back</kbd></div><div>메뉴 · 지도</div></div>`,
    rule: `<div class="tip"><b>살아남기</b> · 산소(O₂)가 0이 되거나 프리온 변성이 100%가 되면 끝나요. 변이체에게 한 번 잡히면 방호복이 찢어지고, 찢어진 채로 또 잡히면 끝이에요.</div>
      <div class="tip"><b>대응 수단</b> · UV·열선·음향은 변이체를 5초 동안 멈춰요. 같은 수단을 두 번 맞히면 그 수단에는 <b>완전 내성</b>이 생기니 아껴 쓰세요. 약 5m 안에서 변이체를 보고 있을 때만 맞아요.</div>
      <div class="tip"><b>들키지 않기</b> · 걷는 소리·달리기·손전등 불빛이 변이체를 끌어들여요. 숨을 참으면 조용해지지만 산소가 빨리 줄어요.</div>
      <div class="tip"><b>챕터 기믹</b><br>CH.1 어둠 속 차단기 2개 · CH.2 초록 포자는 숨 참고 통과 · CH.3 증기 밸브로 냉기 녹이기 · CH.4 붉은 센서 구역은 숨 참고 걷기 · CH.5 최종 단말기에서 엔딩 선택</div>
      <div class="tip"><b>진 엔딩</b> · 챕터 1~4에 숨겨진 보라색 블랙박스 로그를 3개 이상 모은 뒤, 최종 단말기에서 [키메라 소각]을 고르세요.</div>`
  };
  function showHelp(tab) {
    tab = tab || (lastInput === 'touch' ? 'touch' : lastInput === 'pad' ? 'pad' : 'pc');
    el.helpTabs.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.t === tab));
    el.helpBody.innerHTML = HELP[tab];
  }

  // ----- 일지 -----
  function showJournal(tab) {
    tab = tab || 'logs';
    el.jTabs.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.t === tab));
    const inGame = el.title.classList.contains('hidden') && state;
    const got = inGame ? state.collectedLogs : jget('misfold_logs_seen', []);
    el.jCount.textContent = `${got.length}/5` + (inGame ? '' : ' (지금까지 본 기록)');
    if (tab === 'logs') {
      el.jBody.innerHTML = TRUTH_LOGS.map((l) => got.includes(l.id)
        ? `<div class="log-entry"><strong>${l.title}</strong>${l.body}</div>`
        : `<div class="log-entry locked"><strong>${l.title.split('—')[0]}— ???</strong>아직 찾지 못한 기록입니다.</div>`).join('');
    } else if (tab === 'radio') {
      const r = inGame ? state.radio.slice().reverse() : [];
      el.jBody.innerHTML = r.length ? r.map((x) => `<div class="radio-entry ${x.type}"><time>${fmtTime(x.t)}</time>${x.text.replace(/</g, '&lt;')}</div>`).join('')
        : '<p class="p">아직 받은 무전이 없어요.</p>';
    } else {
      el.jBody.innerHTML = `<div class="gal">${galleryHtml()}</div><div class="tip" style="margin-top:12px">엔딩은 CHAPTER 5의 최종 단말기에서 고를 수 있어요. 진 엔딩은 블랙박스 로그 3개 이상이 필요해요.</div>`;
    }
  }

  // =========================================================================
  // 16. 포인터 잠금 · 키보드 · 마우스
  // =========================================================================
  let locked = false, wantPause = false, pauseAt = 0;
  const canLock = !!el.scene.requestPointerLock;
  function lockPointer() {
    if (!canLock || lastInput === 'touch' || isTouchDev && lastInput !== 'kb') return;
    try { const p = el.scene.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) {}
  }
  function unlockPointer() { if (document.pointerLockElement) { wantPause = false; try { document.exitPointerLock(); } catch (e) {} } }
  document.addEventListener('pointerlockchange', () => {
    locked = document.pointerLockElement === el.scene;
    el.app.classList.toggle('locked', locked);
    if (!locked && wantPause && playing()) { openPause(); pauseAt = performance.now(); }
    wantPause = locked;
    updateLockHint();
  });
  function updateLockHint() {
    const show = !locked && canLock && lastInput === 'kb' && playing() && !isTouchDev;
    el.lockHint.classList.toggle('hidden', !show);
  }
  el.scene.addEventListener('mousedown', (e) => {
    lastInput = 'kb';
    if (!playing()) return;
    if (!locked && canLock && !isTouchDev) { lockPointer(); return; }
    if (e.button === 0 && (state.nearbyObj || state.nearExit)) interactNearby();
  });
  document.addEventListener('mousemove', (e) => {
    if (!locked || !playing()) return;
    state.angle += e.movementX * 0.0024 * cfg.sens;
    state.pitch = clamp(state.pitch - e.movementY * 0.0016 * cfg.sens * (cfg.invertY ? -1 : 1), -0.35, 0.35);
  });
  // 포인터 잠금이 안 되는 환경(일부 브라우저)에서는 끌어서 둘러보기
  let dragId = null, dragX = 0, dragY = 0;
  el.scene.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || canLock) return;
    dragId = e.pointerId; dragX = e.clientX; dragY = e.clientY;
  });
  window.addEventListener('pointermove', (e) => {
    if (dragId !== e.pointerId || !playing()) return;
    state.angle += (e.clientX - dragX) * 0.005 * cfg.sens; state.pitch = clamp(state.pitch - (e.clientY - dragY) * 0.003 * cfg.sens, -0.35, 0.35);
    dragX = e.clientX; dragY = e.clientY;
  });
  window.addEventListener('pointerup', (e) => { if (dragId === e.pointerId) dragId = null; });

  function keysReset() { for (const k in keys) keys[k] = false; if (state && state.holdingBreath) setHoldingBreath(false); touch.mx = touch.my = 0; touch.run = false; }

  window.addEventListener('keydown', (e) => {
    const c = e.code;
    if (e.target && e.target.tagName === 'INPUT' && e.target.type !== 'range') return;
    if (lastInput !== 'kb') { lastInput = 'kb'; updateTouchUi(); }
    const top = topOv();
    if (c === 'Escape') { e.preventDefault(); if (!e.repeat && performance.now() - pauseAt > 350) backAction(); return; }
    if (top) {
      if (c === 'ArrowDown' || c === 'ArrowRight' && top !== 'settings') { e.preventDefault(); moveFocus(1); }
      else if (c === 'ArrowUp' || c === 'ArrowLeft' && top !== 'settings') { e.preventDefault(); moveFocus(-1); }
      else if (top === 'choice' && /^Digit[1-4]$/.test(c)) { const b = [el.cNormal, el.cHappy, el.cTrue, el.cBad][+c.slice(5) - 1]; if (!b.disabled) b.click(); }
      else if ((c === 'KeyJ' && top === 'journal') || (c === 'Tab' && top === 'bigmap')) { e.preventDefault(); closeOv(top); }
      return;
    }
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(c)) e.preventDefault();
    keys[c] = true;
    if (!playing() || e.repeat) return;
    const classic = cfg.scheme === 'classic';
    if (c === 'Digit1' || c === 'Numpad1') useCountermeasure('uv');
    else if (c === 'Digit2' || c === 'Numpad2') useCountermeasure('heat');
    else if (c === 'Digit3' || c === 'Numpad3') useCountermeasure('sonic');
    else if (c === 'Digit4' || c === 'Numpad4') useSuppressant();
    else if (c === 'Digit5' || c === 'Numpad5') patchSuit();
    else if (c === 'Enter' || c === 'NumpadEnter' || (!classic && c === 'KeyE') || (classic && c === 'KeyF')) interactNearby();
    else if (c === 'KeyL' || (!classic && c === 'KeyF')) toggleLight();
    else if (c === 'KeyJ') { openOv('journal'); showJournal(); }
    else if (c === 'KeyM') toggleMute();
    else if (c === 'Tab') toggleMap();
    else if (c === 'Space') setHoldingBreath(true);
  });
  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
    if (e.code === 'Space' && state && state.holdingBreath) setHoldingBreath(false);
  });
  window.addEventListener('blur', () => { keysReset(); if (playing()) openPause(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { keysReset(); if (playing()) openPause(); } });

  function toggleMute() { audio.init(); cfg.muted = !cfg.muted; saveCfg(); }
  function toggleMap() {
    if (topOv() === 'bigmap') { closeOv('bigmap'); return; }
    if (!playing()) return;
    renderBigMap(); el.bigmap.classList.remove('hidden'); ovStack.push('bigmap');
  }

  // =========================================================================
  // 17. 터치
  // =========================================================================
  function updateTouchUi() {
    const on = lastInput === 'touch' || (isTouchDev && lastInput !== 'kb' && lastInput !== 'pad');
    el.app.classList.toggle('touch-ui', on);
    document.documentElement.classList.toggle('touch-ui', on);
    updateLockHint(); updateRotHint();
  }
  let rotDismissed = false;
  function updateRotHint() {
    const show = !rotDismissed && el.app.classList.contains('tall') && el.app.classList.contains('touch-ui') && playing();
    el.rotHint.classList.toggle('hidden', !show);
  }
  el.rotHint.addEventListener('click', () => { rotDismissed = true; updateRotHint(); });

  const stick = { id: null, cx: 0, cy: 0, R: 52 };
  function stickHome() {
    const r = el.stickZone.getBoundingClientRect();
    el.stick.style.left = (r.left + Math.min(110, r.width * 0.42)) + 'px';
    el.stick.style.top = (r.bottom - Math.min(120, r.height * 0.4)) + 'px';
    el.knob.style.transform = '';
    el.stick.classList.add('idle');
  }
  el.stickZone.addEventListener('pointerdown', (e) => {
    e.preventDefault(); lastInput = 'touch'; updateTouchUi();
    if (stick.id !== null) return;
    stick.id = e.pointerId; stick.cx = e.clientX; stick.cy = e.clientY;
    el.stick.style.left = e.clientX + 'px'; el.stick.style.top = e.clientY + 'px'; el.stick.classList.remove('idle');
    try { el.stickZone.setPointerCapture(e.pointerId); } catch (er) {}
  });
  el.stickZone.addEventListener('pointermove', (e) => {
    if (e.pointerId !== stick.id) return;
    let dx = e.clientX - stick.cx, dy = e.clientY - stick.cy;
    const d = Math.hypot(dx, dy), R = stick.R;
    if (d > R) {
      // 손가락을 멀리 끌면 조이스틱이 따라옴
      const over = d - R; stick.cx += dx / d * over; stick.cy += dy / d * over;
      el.stick.style.left = stick.cx + 'px'; el.stick.style.top = stick.cy + 'px';
      dx = dx / d * R; dy = dy / d * R;
    }
    el.knob.style.transform = `translate(${dx}px,${dy}px)`;
    const nx = dx / R, ny = dy / R, dead = 0.12;
    touch.mx = Math.abs(nx) < dead ? 0 : nx; touch.my = Math.abs(ny) < dead ? 0 : -ny;
    touch.run = d >= R * 0.98 && -ny > 0.7;
  });
  const stickEnd = (e) => { if (e.pointerId !== stick.id) return; stick.id = null; touch.mx = touch.my = 0; touch.run = false; stickHome(); };
  el.stickZone.addEventListener('pointerup', stickEnd); el.stickZone.addEventListener('pointercancel', stickEnd);

  const looks = new Map();
  el.lookZone.addEventListener('pointerdown', (e) => {
    e.preventDefault(); if (e.pointerType === 'touch') { lastInput = 'touch'; updateTouchUi(); }
    looks.set(e.pointerId, { x: e.clientX, y: e.clientY, t: performance.now(), moved: 0 });
    try { el.lookZone.setPointerCapture(e.pointerId); } catch (er) {}
  });
  el.lookZone.addEventListener('pointermove', (e) => {
    const L = looks.get(e.pointerId); if (!L || !playing()) return;
    const dx = e.clientX - L.x, dy = e.clientY - L.y; L.x = e.clientX; L.y = e.clientY; L.moved += Math.abs(dx) + Math.abs(dy);
    const k = 0.0058 * cfg.tsens * (720 / Math.max(480, innerWidth)) ** 0.3;
    state.angle += dx * k;
    state.pitch = clamp(state.pitch - dy * k * 0.55 * (cfg.invertY ? -1 : 1), -0.35, 0.35);
  });
  const lookEnd = (e) => {
    const L = looks.get(e.pointerId); looks.delete(e.pointerId);
    if (L && L.moved < 8 && performance.now() - L.t < 250 && playing() && (state.nearbyObj || state.nearExit)) interactNearby();
  };
  el.lookZone.addEventListener('pointerup', lookEnd); el.lookZone.addEventListener('pointercancel', (e) => looks.delete(e.pointerId));

  const holdBtn = (btn, on, off) => {
    btn.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (e.pointerType === 'touch') { lastInput = 'touch'; } on(); try { btn.setPointerCapture(e.pointerId); } catch (er) {} });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) => btn.addEventListener(ev, () => off()));
  };
  holdBtn(el.tbBreath, () => { audio.init(); setHoldingBreath(true); }, () => setHoldingBreath(false));
  holdBtn(el.tBreath, () => { audio.init(); setHoldingBreath(true); }, () => setHoldingBreath(false));
  const tap = (btn, fn) => btn.addEventListener('click', (e) => { e.preventDefault(); audio.init(); fn(); btn.blur(); });
  tap(el.tbUse, interactNearby); tap(el.interact, interactNearby);
  tap(el.tbLight, toggleLight); tap(el.tLight, toggleLight);
  tap(el.tbRun, () => { touch.runToggle = !touch.runToggle; audio.playClick(); });
  tap(el.tUV, () => useCountermeasure('uv')); tap(el.tHeat, () => useCountermeasure('heat')); tap(el.tSonic, () => useCountermeasure('sonic'));
  tap(el.tSup, useSuppressant); tap(el.tPatch, patchSuit);
  tap(el.btnPause, openPause); tap(el.btnMute, toggleMute);
  tap(el.btnJournal, () => { if (!state || !state.running) return; openOv('journal'); showJournal(); });
  el.radarWrap.addEventListener('click', toggleMap);
  el.bigmap.addEventListener('click', () => closeOv('bigmap'));
  window.addEventListener('touchstart', () => { if (lastInput !== 'touch') { lastInput = 'touch'; updateTouchUi(); } }, { passive: true });

  // =========================================================================
  // 18. 게임패드
  // =========================================================================
  window.addEventListener('gamepadconnected', () => { gp.connected = true; });
  function pollPad(dt) {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    let p = null; for (const x of pads) if (x && x.connected) { p = x; break; }
    if (!p) { gp.mx = gp.my = 0; gp.run = false; return; }
    const ax = (i) => { const v = p.axes[i] || 0; return Math.abs(v) < 0.18 ? 0 : (v - Math.sign(v) * 0.18) / 0.82; };
    const btn = (i) => !!(p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > 0.5));
    const now = p.buttons.map((b, i) => btn(i));
    const pressed = (i) => now[i] && !gp.prev[i];
    const any = now.some(Boolean) || Math.abs(ax(0)) + Math.abs(ax(1)) + Math.abs(ax(2)) + Math.abs(ax(3)) > 0;
    if (any && lastInput !== 'pad') { lastInput = 'pad'; updateTouchUi(); }
    const top = topOv();
    if (top) {
      const vy = ax(1);
      gp.navT = (gp.navT || 0) - dt;
      if ((pressed(13) || (vy > 0.6 && gp.navT <= 0))) { moveFocus(1); gp.navT = 0.22; }
      if ((pressed(12) || (vy < -0.6 && gp.navT <= 0))) { moveFocus(-1); gp.navT = 0.22; }
      if (pressed(0)) { const a = document.activeElement; if (a && a.click && a !== document.body) a.click(); else moveFocus(1); }
      if (pressed(1) || (pressed(8) && top === 'bigmap')) backAction();
      if (pressed(9) && top === 'pause') closeOv('pause');
      gp.mx = gp.my = 0; gp.run = false;
    } else if (playing()) {
      gp.mx = ax(0); gp.my = -ax(1);
      gp.run = btn(7) || btn(10);
      state.angle += ax(2) * 2.6 * cfg.sens * dt;
      state.pitch = clamp(state.pitch - ax(3) * 1.2 * cfg.sens * dt * (cfg.invertY ? -1 : 1), -0.35, 0.35);
      if (pressed(0)) interactNearby();
      if (pressed(2)) useCountermeasure('uv');
      if (pressed(4)) useCountermeasure('heat');
      if (pressed(5)) useCountermeasure('sonic');
      if (pressed(3)) toggleLight();
      if (pressed(12)) useSuppressant();
      if (pressed(13)) patchSuit();
      if (pressed(9)) openPause();
      if (pressed(8)) toggleMap();
      const hold = btn(1) || btn(6);
      if (hold && !gp.prevHold) setHoldingBreath(true);
      if (!hold && gp.prevHold) setHoldingBreath(false);
      gp.prevHold = hold;
    }
    gp.prev = now;
  }

  // =========================================================================
  // 19. 버튼 연결
  // =========================================================================
  document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => closeOv(b.dataset.close)));
  document.querySelectorAll('.ov').forEach((o) => o.addEventListener('pointerdown', (e) => { if (e.target === o && !['title', 'chapter', 'choice', 'ending'].includes(o.id)) closeOv(o.id); }));
  el.mContinue.onclick = () => { audio.init(); continueGame(); };
  el.mNew.onclick = () => { audio.init(); const sv = readSave(); document.querySelectorAll('.diff').forEach((d) => d.classList.toggle('sel', d.dataset.diff === (sv ? sv.diff : 'normal'))); openOv('diffPick'); };
  document.querySelectorAll('.diff').forEach((d) => d.addEventListener('click', () => { closeOv('diffPick'); startNew(d.dataset.diff); }));
  el.mHelp.onclick = () => { openOv('help'); showHelp(); };
  el.mSettings.onclick = () => { renderSettings(); openOv('settings'); };
  el.mGallery.onclick = () => { openOv('journal'); showJournal('end'); };
  el.helpTabs.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => showHelp(b.dataset.t)));
  el.jTabs.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => showJournal(b.dataset.t)));
  el.pResume.onclick = () => { closeOv('pause'); lockPointer(); };
  el.pJournal.onclick = () => { openOv('journal'); showJournal(); };
  el.pHelp.onclick = () => { openOv('help'); showHelp(); };
  el.pSettings.onclick = () => { renderSettings(); openOv('settings'); };
  el.pRetry.onclick = () => retryChapter();
  el.pTitle.onclick = () => toTitle();
  el.eRetry.onclick = () => retryChapter();
  el.eRestart.onclick = () => { closeAll(); openOv('diffPick'); };
  el.eTitleBtn.onclick = () => toTitle();
  el.cNormal.onclick = () => triggerEnding('normal');
  el.cHappy.onclick = () => triggerEnding('happy');
  el.cTrue.onclick = () => { if (state.collectedLogs.length >= 3) triggerEnding('true'); };
  el.cBad.onclick = () => triggerEnding('bad');
  el.chapter.addEventListener('click', (e) => { if (e.target.closest('.ch-story') && !el.chStory.classList.contains('done')) el.chGo.onclick(); });
  document.addEventListener('mouseover', (e) => { const b = e.target.closest && e.target.closest('.mbtn,.diff'); if (b && b !== document._hov) { document._hov = b; audio.playHover(); } });

  // =========================================================================
  // 20. 메인 루프
  // =========================================================================
  let frameN = 0, lastTs = 0, perfAcc = 0, perfN = 0, perfT = 0;
  function frame(ts) {
    const dt = lastTs ? Math.min(0.1, (ts - lastTs) / 1000) : 0.016;
    lastTs = ts;
    pollPad(dt);
    if (state && state.map.length) {
      if (playing()) update(dt);
      frameN++;
      const titleUp = !el.title.classList.contains('hidden');
      if (!titleUp && (playing() || frameN % 12 === 0)) {
        const t0 = performance.now();
        updateLights(state.elapsed);
        renderWorld();
        renderOverlays();
        const cost = performance.now() - t0;
        if (!el.hud.classList.contains('hidden')) {
          if (playing()) updateHud(dt);
          renderRadar(); renderECG(dt);
          if (topOv() === 'bigmap') renderBigMap();
        }
        el.scene.style.transform = state.shakeTimer > 0 && cfg.shake ? `translate(${((Math.random() - 0.5) * 8).toFixed(1)}px,${((Math.random() - 0.5) * 8).toFixed(1)}px)` : '';
        // 자동 화질
        if (playing()) { perfAcc += cost; perfN++; perfT += dt; }
        if (perfT > 2 && cfg.quality === 'auto') {
          const avg = perfAcc / perfN;
          if (avg > 13 && qLevel > 0) { qLevel--; resize(); }
          else if (avg < 4.5 && qLevel < qMax) { qLevel++; resize(); }
          perfAcc = perfN = perfT = 0;
        }
      }
    }
    requestAnimationFrame(frame);
  }

  // =========================================================================
  // 21. 시작
  // =========================================================================
  function boot() {
    buildTextures();
    loadMobImages();
    applyCfg();
    resize();
    window.addEventListener('resize', () => { resize(); stickHome(); });
    // 타이틀 뒤 배경으로 1챕터를 미리 그려 둠
    state = newState('normal');
    loadChapter(0);
    updateTouchUi();
    stickHome();
    refreshTitle();
    ovStack.push('title');
    requestAnimationFrame(frame);
    if (DEBUG) {
      const q = new URLSearchParams(location.search);
      window.__mf = {
        get state() { return state; }, cfg, update, interact: interactNearby, startNew, continueGame, retryChapter, toTitle, triggerEnding, openPause,
        useCountermeasure, toggleLight, setHoldingBreath, calcScore, findGridPath, get res() { return [RW, RH, qLevel]; }, keys, touch,
        goChapter(i) { closeAll(); loadChapter(i); state.running = true; state.paused = false; showHud(true); }
      };
      if (q.get('ch')) { startNew(q.get('diff') || 'normal'); setTimeout(() => window.__mf.goChapter(+q.get('ch') - 1), 50); }
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
