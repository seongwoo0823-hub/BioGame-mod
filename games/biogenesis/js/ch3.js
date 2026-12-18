/* BIOGENESIS — 챕터 3 「핵·유전체」: 스프라이트·몬스터·보스·아이템·시너지·이벤트·GENOME 캐릭터
 * ch2.js와 같은 방식: data.js·sprites.js에 내용을 추가하고 행동은 BG.ENEMYAI / BG.BOSSAI / BG.SKILLS에 등록한다.
 */
(() => {
  'use strict';
  const BG = window.BG, D = BG.DATA, SPR = BG.SPR, DEF = SPR.DEF, TAU = BG.TAU;
  const E = (x, y, rx, ry) => (x * x) / (rx * rx) + (y * y) / (ry * ry);
  const rot = (x, y, a) => [x * Math.cos(a) + y * Math.sin(a), -x * Math.sin(a) + y * Math.cos(a)];

  // ───────── 스프라이트 ─────────
  // GENOME: 이중 나선이 몸 안에서 꼬이는 보랏빛 세포
  DEF.genome = {w: 26, h: 26, anims: {idle: 4, walk: 4, atk: 2, dash: 2, hit: 1}, eyes: {x: 0, y: -3, gap: 3.5, s: 1}, shadow: 9,
    pal: {b: ['#22144a', '#4a2c90', '#7e6ae0', '#d8ccff'], h: ['#5a1a4a', '#c04a9a', '#ff8ad8', '#ffe0f4'], k: ['#123a4a', '#2a8aa8', '#6ae0ff', '#d8f8ff']},
    fn(x, y, a, f, n) {
      const ph = f / n * TAU; let r = 9.5;
      if (a === 'idle') r += Math.sin(ph) * .4; if (a === 'walk') r += Math.sin(ph) * .7; if (a === 'atk') r += f ? .5 : 1.3; if (a === 'hit') r -= .5;
      const sx = a === 'dash' ? 1.3 : 1, sy = a === 'dash' ? .75 : 1;
      const d = Math.hypot(x / sx, y / sy); if (d > r) return 0; if (d > r - 1.4) return 'b';
      if (y > 0) { const w1 = Math.sin(y * .55 + ph) * 4.5, w2 = -w1; if (Math.abs(x - w1) < 1.1) return 'h'; if (Math.abs(x - w2) < 1.1) return 'k'; if (Math.abs(Math.cos(y * .55 + ph)) < .25 && Math.abs(x) < Math.abs(w1)) return 'b'; }
      return 'b';
    }};
  const NUC = ['#ff5a6a', '#ffd24a', '#5ad0ff', '#7aff8a'];
  DEF.nucleo = {w: 14, h: 14, anims: {walk: 4}, eyes: {x: 0, y: -1, gap: 1.8, s: 1}, shadow: 5,
    pal: {b: ['#1a2a4a', '#3a5aa0', '#7aa0ff', '#e0ecff'], p: '#ffd24a'},
    fn(x, y, a, f, n) { const ph = f / n * TAU, r = 4.4 + Math.sin(ph) * .4; if (Math.hypot(x, y) <= r) return 'b'; if (x > 3 && x < 7 && Math.abs(y - Math.sin(ph + x) * 1.2) < 1) return 'p'; return 0; }};
  DEF.rnap = {w: 30, h: 22, anims: {walk: 4, charge: 2}, eyes: {x: 6, y: -3, gap: 3, s: 1, angry: true}, shadow: 10,
    pal: {b: ['#2a1040', '#5a2a80', '#9a5ac8', '#e8c8ff'], c: ['#4a3a10', '#9a7a20', '#e0c040', '#fff4b0'], s: '#7affd0'},
    fn(x, y, a, f, n) {
      const ph = f / n * TAU, sq = a === 'charge' ? (f ? .8 : 0) : Math.sin(ph) * .4;
      if (E(x + 1, y, 11 + sq, 7 - sq * .4) <= 1) { if (E(x - 4, y + 1, 4, 3) <= 1) return 'c'; return 'b'; }
      if (x < -9 && Math.abs(y - Math.sin(x * .6 + ph * 2) * 2) < 1) return 's';
      return 0;
    }};
  DEF.transp = {w: 20, h: 20, anims: {walk: 4, atk: 2}, eyes: {x: 0, y: -1, gap: 2.2, s: 1}, shadow: 7,
    pal: {b: ['#0e3a2a', '#1a8a5a', '#4ae09a', '#d0ffe8'], j: '#ff8ad8'},
    fn(x, y, a, f, n) {
      const ph = f / n * TAU, hop = a === 'atk' ? (f ? -2 : 1) : Math.abs(Math.sin(ph)) * -1.5;
      const yy = y - hop; const e = E(x, yy, 6.5 + (a === 'atk' && !f ? 1 : 0), 5.5 - (a === 'atk' && !f ? 1 : 0)); if (e > 1) return 0;
      if (Math.abs(Math.sin(x * 1.3)) < .25 && Math.abs(yy) < 3) return 'j'; return 'b';
    }};
  DEF.histo = {w: 26, h: 26, anims: {walk: 4, atk: 2}, eyes: {x: 0, y: -2, gap: 3, s: 1, angry: true}, shadow: 10,
    pal: {b: ['#3a2410', '#7a5228', '#c8904a', '#ffe0b0'], w: ['#1a1a3a', '#3a3a7a', '#7a7ad0', '#e0e0ff']},
    fn(x, y, a, f, n) {
      const ph = f / n * TAU, d = Math.hypot(x, y), r = 9 + (a === 'atk' ? f * .8 : Math.sin(ph) * .3);
      if (d > r + 1.5) return 0; const an = Math.atan2(y, x) + ph * .5;
      if (d > r - .5) return (Math.round(an * 3) % 2 === 0) ? 'w' : 0; // DNA가 감긴 테두리
      return 'b';
    }};
  DEF.mrna = {w: 30, h: 16, anims: {walk: 4}, eyes: {x: 9, y: -1, gap: 2, s: 1}, shadow: 6,
    pal: {b: ['#3a0e2a', '#8a2a6a', '#e05ab0', '#ffd0f0'], c: '#ffe070'},
    fn(x, y, a, f, n) {
      const ph = f / n * TAU, yy = y - Math.sin(x * .45 + ph) * 2.4;
      if (Math.abs(yy) < 2.6 - Math.max(0, -x - 6) * .2 && x > -13 && x < 10) return (Math.round(x) % 4 === 0) ? 'c' : 'b';
      if (Math.hypot(x - 10, y - Math.sin(10 * .45 + ph) * 2.4) < 3.4) return 'b';
      return 0;
    }};
  DEF.misf = {w: 22, h: 22, anims: {walk: 4}, eyes: {x: 0, y: -1, gap: 2.6, s: 1, angry: true}, shadow: 8,
    pal: {b: ['#3a1a0a', '#8a3a1a', '#e07a3a', '#ffd8b0'], k: '#2a0a0a'},
    fn(x, y, a, f, n) {
      const ph = f / n * TAU, an = Math.atan2(y, x), d = Math.hypot(x, y), r = 6.5 + Math.sin(an * 3 + ph) * 1.6 + Math.cos(an * 5 - ph) * .8;
      if (d > r) return 0; if (Math.abs(Math.sin(an * 4 + d)) < .12 && d > 2) return 'k'; return 'b';
    }};
  DEF.misfS = {...DEF.misf, w: 14, h: 14, shadow: 5, eyes: {x: 0, y: 0, gap: 1.8, s: 1, angry: true},
    fn(x, y, a, f, n) { return DEF.misf.fn(x * 1.6, y * 1.6, a, f, n); }};
  DEF.telo = {w: 22, h: 26, anims: {walk: 4, atk: 2}, eyes: {x: 0, y: -6, gap: 2.4, s: 1}, shadow: 8, cy: 15,
    pal: {b: ['#1a2a3a', '#3a5a7a', '#7aa0c8', '#e0f0ff'], c: ['#5a4a10', '#b0901a', '#ffd84a', '#fff8c0'], k: ['#0e141e', '#1e2a3a', '#2e3e52']},
    fn(x, y, a, f, n) {
      const ph = f / n * TAU;
      if (y > 7 && E(x, y - 9, 8.5, 3) <= 1) return 'k';
      if (y > -6 && y <= 8 && Math.abs(x) < 3.4) return (Math.round(y + ph) % 3 === 0) ? 'c' : 'b';
      const R = a === 'atk' ? 5.5 + f : 5; if (Math.hypot(x, y + 8) < R) return Math.hypot(x, y + 8) < 2 ? 'c' : 'b';
      return 0;
    }};
  DEF.splic = {w: 26, h: 22, anims: {walk: 4, charge: 2}, eyes: {x: 0, y: -1, gap: 2.6, s: 1, angry: true}, shadow: 8,
    pal: {b: ['#2a2a3a', '#5a5a7a', '#a0a0c8', '#f0f0ff'], c: ['#5a0a2a', '#b01a5a', '#ff4a9a', '#ffc0e0']},
    fn(x, y, a, f, n) {
      const ph = f / n * TAU, open = a === 'charge' ? (f ? .1 : .7) : .35 + Math.sin(ph) * .25;
      if (Math.hypot(x, y) < 4) return 'c';
      for (const s of [-1, 1]) { const [rx, ry] = rot(x, y, s * open); if (rx > 2 && rx < 12 && Math.abs(ry) < 2.4 - (rx - 2) * .18) return 'b'; if (rx < -2 && rx > -8 && Math.abs(ry - s * 3) < 2) return 'b'; }
      return 0;
    }};
  DEF.mutag = {w: 18, h: 18, anims: {walk: 4, fuse: 2}, eyes: {x: 0, y: -1, gap: 2, s: 1}, shadow: 6,
    pal: {b: ['#1a3a0a', '#3a8a1a', '#8ae03a', '#eaffc0'], r: '#ff4aff', u: '#ffffff'},
    fn(x, y, a, f, n) {
      const ph = f / n * TAU, r = 5.5 + (a === 'fuse' ? f * 1.4 : Math.sin(ph) * .5), d = Math.hypot(x, y);
      if (d > r) return 0; if (a === 'fuse' && f && d < 2.5) return 'r'; if (Math.hypot(x + 2, y + 2) < 1.2) return 'u';
      if (Math.abs(Math.sin(x + y + ph)) < .15) return 'r'; return 'b';
    }};
  DEF.chromo = {w: 34, h: 34, anims: {walk: 4, atk: 2}, eyes: {x: 0, y: 0, gap: 4, s: 1, angry: true}, shadow: 12,
    pal: {b: ['#2a0a3a', '#5a1a7a', '#a04ad0', '#f0c8ff'], c: ['#3a2a0a', '#8a6a1a', '#e0c04a', '#fff4c0'], s: '#7affd0'},
    fn(x, y, a, f, n) {
      const ph = f / n * TAU, w = a === 'atk' ? 1 + f * .3 : 1 + Math.sin(ph) * .08;
      if (Math.hypot(x, y) < 3.2) return 'c'; // 동원체
      for (const s of [-1, 1]) { const [rx, ry] = rot(x, y, s * .55); if (Math.abs(rx) < 4.2 * w && Math.abs(ry) < 14) return (Math.round(ry * .7) % 3 === 0) ? 's' : 'b'; }
      return 0;
    }};
  DEF.vint = {w: 28, h: 30, anims: {walk: 4, atk: 2, guard: 1}, eyes: {x: 0, y: -4, gap: 3, s: 1, angry: true}, shadow: 10,
    pal: {b: ['#3a0a14', '#7a1a2a', '#d04a5a', '#ffc0c8'], h: ['#1a1a2a', '#3a3a5a', '#6a6a9a', '#c0c0e8'], g: '#9ff3ff'},
    fn(x, y, a, f, n) {
      const ph = f / n * TAU;
      if (a === 'guard' && Math.abs(Math.hypot(x, y + 2) - 12.5) < 1) return 'g';
      const ax = Math.abs(x), hy = y + 5;
      if (Math.max(ax * .87 + Math.abs(hy) * .5, Math.abs(hy)) < 7.5) return 'b';
      if (y > 2 && y < 9 && ax < 1.6) return 'h';
      if (y >= 8 && y < 12) { for (const s of [-1, 1]) if (Math.abs(x - s * (y - 7) * 1.4 - s * Math.sin(ph) * .5) < 1) return 'h'; }
      return 0;
    }};
  // 중간 보스: DNA 헬리케이스 드릴
  const b5pal = {b: ['#0e1a3a', '#22408a', '#4a7ae0', '#c8dcff'], d: ['#3a2a0a', '#8a6a1a', '#e0b84a', '#fff0c0'], h: ['#5a1a4a', '#c04a9a', '#ff8ad8', '#ffe0f4'], k: ['#080c1a', '#141e3a', '#22305a']};
  const b5fn = (x, y, a, f, n) => {
    const ph = f / n * TAU, d = Math.hypot(x, y);
    if (d < 14) { if (d > 12.2) return 'k'; const an = Math.atan2(y, x) + ph; return Math.abs(Math.sin(an * 3)) < .3 ? 'd' : 'b'; }
    // 앞으로 뻗은 나선 드릴 날
    for (let k = 0; k < 2; k++) { const an = ph * (a === 'atk' ? 2 : 1) + k * Math.PI; for (let t = 0; t < 1; t += .06) { const rr = 15 + t * 14, w = 5 * (1 - t); const px = Math.cos(an + t * 6) * w, py = -rr; if (Math.hypot(x - px, y - py) < 1.6 + (1 - t)) return k ? 'h' : 'd'; } }
    if (d < 17 && d > 14) return (Math.round(Math.atan2(y, x) * 5) % 2) ? 'k' : 0;
    return 0;
  };
  DEF.boss5 = {w: 64, h: 64, anims: {walk: 4, atk: 2}, eyes: {x: 0, y: 0, gap: 5, s: 2, angry: true}, shadow: 22, pal: b5pal, fn: b5fn, cy: 36};
  DEF.boss5r = {...DEF.boss5, pal: {...b5pal, b: ['#2a0a1a', '#6a1a3a', '#c03a6a', '#ffb0d0']}};
  // 챕터 3 최종 보스: 온코진 — 끝없이 복제하는 암성 유전체
  const b6pal = {b: ['#1a0a2a', '#3a1a5a', '#6a3aa0', '#c8a8ff'], t: ['#3a0a1a', '#8a1a3a', '#e04a6a', '#ffc0d0'], c: ['#0a1a1a', '#1a4a4a', '#3a9a9a', '#b0ffff'], v: '#ffe04a'};
  const b6fn = (x, y, a, f, n) => {
    const ph = f / n * TAU, d = Math.hypot(x, y), an = Math.atan2(y, x);
    const r = 22 + Math.sin(an * 6 + ph) * 2.5 + (a === 'atk' ? 2 : 0);
    if (d <= r) { if (d < 9) return 'c'; if (Math.abs(Math.sin(an * 8 + d * .5 - ph)) < .1) return 'v'; return 'b'; }
    // 덩어리에서 자라나는 종양 혹
    for (let k = 0; k < 5; k++) { const ka = k * TAU / 5 + ph * .2, bx = Math.cos(ka) * (r + 5), by = Math.sin(ka) * (r + 5); if (Math.hypot(x - bx, y - by) < 5 + Math.sin(ph + k) * .8) return 't'; }
    return 0;
  };
  DEF.boss6 = {w: 72, h: 72, anims: {walk: 4, atk: 2}, eyes: null, bigEye: true, shadow: 28, pal: b6pal, fn: b6fn};
  DEF.boss6r = {...DEF.boss6, pal: {...b6pal, b: ['#2a0610', '#600e22', '#b02a3a', '#ff8a90'], c: ['#1a0a00', '#4a2a00', '#c08a1a', '#fff0a0']}};
  // 장식
  DEF.dHelix = {w: 14, h: 28, anims: {i: 1}, pal: {b: ['#1a2a4a', '#2a4a8a', '#4a7ad0', '#b0d0ff'], h: ['#4a1a3a', '#9a3a7a', '#e06ab8', '#ffd0f0']},
    fn(x, y) { const w = Math.sin(y * .5) * 4.5; if (Math.abs(x - w) < 1) return 'b'; if (Math.abs(x + w) < 1) return 'h'; if (Math.abs(Math.cos(y * .5)) < .2 && Math.abs(x) < Math.abs(w)) return 'b'; return 0; }};
  DEF.dNucl = {w: 22, h: 18, anims: {i: 1}, pal: {b: ['#1a1030', '#2e1c52', '#4a2e80', '#8a6ac0']}, fn: (x, y) => (E(x, y, 9, 6.5) <= 1 ? 'b' : 0)};
  DEF.dPore = {w: 16, h: 16, anims: {i: 1}, pal: {b: ['#141a2a', '#2a3450', '#4a5a80', '#9aa8d0'], c: '#0b0714'},
    fn(x, y) { const d = Math.hypot(x, y); if (d < 2.4) return 'c'; if (d < 6) return (Math.round(Math.atan2(y, x) / TAU * 8) % 2) ? 'b' : (d < 4.5 ? 'b' : 0); return 0; }};

  // ───────── 음악 ─────────
  BG.Audio.TRACKS.ch3 = {bpm: 96, root: 82, scale: [0, 2, 3, 7, 8, 12], prog: [0, -4, -2, -5], arp: [0, 3, 5, 2, 4, 1, 3, 5], pad: true, perc: 1};

  // ───────── 몬스터 ─────────
  Object.assign(D.ENEMIES, {
    nucleo: {name: '떠돌이 뉴클레오타이드', spr: 'nucleo', hp: 1.6, spd: 70, dmg: 1, r: 5, ai: 'chase', xp: 1, coin: .12, desc: '짝을 잃은 염기. 무리 지어 빠르게 몰려든다.'},
    rnap: {name: 'RNA 중합효소 기관차', spr: 'rnap', hp: 7, spd: 34, dmg: 1, r: 9, ai: 'charger', chargeSpd: 6, xp: 3, coin: .45, desc: '유전자를 따라 달리듯 길게 돌진한다.'},
    transp: {name: '점핑 유전자', spr: 'transp', hp: 3.2, spd: 30, dmg: 1, r: 6, ai: 'hop', xp: 2, coin: .3, desc: '유전체 사이를 뛰어넘어 순식간에 가까이 온다.'},
    histo: {name: '히스톤 굴림통', spr: 'histo', hp: 11, spd: 16, dmg: 1, r: 10, ai: 'tank', xp: 3, coin: .5, desc: 'DNA를 칭칭 감은 단백질 공. 단단하고 고리탄을 뿜는다.'},
    mrna: {name: 'mRNA 뱀', spr: 'mrna', hp: 3.4, spd: 52, dmg: 1, r: 6, ai: 'zig', xp: 2, coin: .25, desc: '전령 RNA 가닥. 꿈틀거리며 파고든다.'},
    misf: {name: '잘못 접힌 단백질', spr: 'misf', hp: 5, spd: 26, dmg: 1, r: 8, ai: 'split', split: 'misfS', splitN: 3, xp: 2, coin: .35, desc: '모양이 틀어진 단백질. 쓰러지면 세 조각으로 흩어진다.'},
    misfS: {name: '단백질 조각', spr: 'misfS', hp: 1.4, spd: 50, dmg: 1, r: 4, ai: 'chase', xp: 1, coin: .08, desc: '흩어진 조각. 작고 빠르다.'},
    telo: {name: '텔로미어 탑', spr: 'telo', hp: 8, spd: 0, dmg: 1, r: 8, ai: 'turret', xp: 3, coin: .45, desc: '염색체 끝에 박힌 탑. 회전하며 탄을 뿌린다.'},
    ribo3: {name: '리보솜 포수', spr: 'misf@ribo3', hp: 4.6, spd: 26, dmg: 1, r: 7, ai: 'ranged2', xp: 2, coin: .35, desc: '단백질 탄을 하나씩 조립해 쏜다.'},
    splic: {name: '스플라이싱 가위', spr: 'splic', hp: 5.5, spd: 36, dmg: 1, r: 8, ai: 'scissor', xp: 2, coin: .4, desc: '두 번 연달아 잘라 들어온다.'},
    mutag: {name: '돌연변이원 방울', spr: 'mutag', hp: 2, spd: 50, dmg: 1, r: 6, ai: 'exploder', pool: true, xp: 1, coin: .2, desc: '터지면 돌연변이 웅덩이를 남긴다.'},
    chromo: {name: '염색체 거인', spr: 'chromo', hp: 26, spd: 16, dmg: 1, r: 12, ai: 'oxi', split: 'nucleo', splitN: 6, xp: 7, coin: 1, special: true, desc: 'X자 거대 염색체. 쓰러지면 뉴클레오타이드 여섯으로 풀린다.'},
    vint: {name: '바이러스 삽입체', spr: 'vint', hp: 20, spd: 18, dmg: 1, r: 11, ai: 'guarder', spawn: 'nucleo', xp: 7, coin: 1, special: true, desc: '유전체에 몰래 끼어든 바이러스. 막을 치고 염기를 뽑아낸다.'},
  });
  SPR.DEF.ribo3 = {...DEF.misf, pal: {b: ['#2a1a0a', '#6a4a1a', '#c09a4a', '#fff0c8'], k: '#3a1a0a'}};
  D.ENEMIES.ribo3.spr = 'ribo3';
  Object.assign(D.BOSSES, {
    boss5: {name: 'DNA 헬리케이스 드릴', sub: '중간 보스', spr: 'boss5', spr2: 'boss5r', hp: 560, r: 22, xp: 60, desc: '이중 나선을 찢어 여는 효소. 나선탄과 드릴 돌진을 쓴다.'},
    boss6: {name: '온코진', sub: '챕터 3 최종 보스', spr: 'boss6', spr2: 'boss6r', hp: 1050, r: 26, xp: 120, desc: '멈추지 않고 복제하는 암성 유전체. 복제체, 이중 나선, 코돈 낙인을 쓴다.'},
  });

  // ───────── 아이템 12종 · 시너지 6종 ─────────
  const P = (id, name, shape, color, r, desc, m, f) => ({id, name, shape, color, r, desc, m: m || {}, f: f || null, ch: 3});
  const NEW = [
    P('helicase', '헬리케이스', 'helix', '#4a7ae0', 1, '관통 +1, 탄속 +10%', {pierce: 1, shotSpd: .1}),
    P('primer', '프라이머', 'stack', '#e0b84a', 1, '공격력 +0.5', {dmg: .5}),
    P('ligase', 'DNA 연결효소', 'cross', '#7affd0', 2, '최대 체력 +1, 방을 비울 때마다 체력 회복 확률 +', {hp: 1}, 'ligase'),
    P('polym', 'DNA 중합효소', 'yshape', '#c04a9a', 2, '탄 +1 (공격력 -10%)', {shots: 1, dmg: -.1}),
    P('codon', '시작 코돈', 'star', '#7aff8a', 1, '치명타 +8%, 치명 피해 +0.3', {crit: .08, critMul: .3}),
    P('intron', '인트론 절제', 'scissor', '#ff4a9a', 2, '정예·보스 피해 +40%', {}, 'elite'),
    P('methyl', '메틸기 표지', 'dots', '#ffd24a', 1, '맞은 적이 잠깐 느려짐, 피해 무시 +4%', {dodge: .04}, 'slow'),
    P('p53', 'p53 감시자', 'shield', '#ff8ad8', 3, '주기적으로 피해 1회를 막는 보호막', {}, 'shield'),
    P('telomer', '텔로미어 연장', 'tail', '#7aa0c8', 2, '대시 재사용 -20%, 이동 +8%', {dash: -.2, spd: .08}),
    P('ribozyme', '리보자임', 'swirl', '#c09a4a', 2, '기술 재사용 대기 -15%, 기술 피해 +20%', {cdr: .15, skill: .2}),
    P('trna', '운반 RNA', 'orbit', '#e05ab0', 1, '자석 범위 +40%, 경험치 +10%', {magnet: .4, xp: .1}),
    P('crispr3', '유전자 가위 꾸러미', 'burst', '#9ff3ff', 3, '적 처치 시 15% 확률로 주변 폭발', {dmg: .2}, 'boom'),
  ];
  D.ITEMS.push(...NEW); for (const it of NEW) D.ITEM[it.id] = it;
  D.SYNERGIES.push(
    {id: 'replic', name: '복제 분기점', need: ['helicase', 'polym'], desc: '탄 +1, 관통 +1', m: {shots: 1, pierce: 1}},
    {id: 'repair', name: 'DNA 수선', need: ['ligase', 'p53'], desc: '최대 체력 +2, 보호막이 더 빨리 돌아옴', m: {hp: 2}},
    {id: 'trans', name: '번역 공장', need: ['trna', 'codon'], desc: '치명타 +10%, 경험치 +15%', m: {crit: .1, xp: .15}},
    {id: 'epigen', name: '후성 유전 잠금', need: ['methyl', 'intron'], desc: '정예·보스 피해가 더 커지고 둔화 강화', m: {dmg: .4}},
    {id: 'edit', name: '유전자 편집', need: ['crispr3', 'ribozyme'], desc: '기술 대기 -10%, 폭발 피해 증가', m: {cdr: .1, skill: .3}},
    {id: 'immortal', name: '불멸 세포주', need: ['telomer', 'primer'], desc: '공격력 +0.6, 대시 재사용 -10%', m: {dmg: .6, dash: -.1}},
  );

  // ───────── 챕터 3 정의 ─────────
  D.CHAPTERS[2] = {id: 3, name: '핵·유전체', en: 'NUCLEUS', music: 'ch3', ready: true, diff: 18, unlockChar: 'genome',
    intro: '핵막의 구멍 너머로 끝없이 꼬인 유전자의 실타래가 보인다. 누군가 설계도를 고쳐 쓰고 있다…',
    theme: {floor: '#0e1428', floor2: '#141c36', floor3: '#0a0f20', gran: '#2a3a6a', wall: '#2a2058', wall2: '#1a1440', wallHi: '#5a4aa8', face: '#33286a', faceDk: '#120c2a', bg: '#06081a', deep: '#141030', fog: 'rgba(30,20,80,'},
    deco: ['dHelix', 'dHelix', 'dNucl', 'dPore', 'dPore', 'dVes'],
    path: [['combat'], ['combat', 'elite'], ['event', 'treasure'], ['combat', 'shop'], ['midboss'], ['elite', 'event'], ['combat', 'treasure'], ['heal', 'shop'], ['elite', 'combat'], ['boss']],
    pool: [['nucleo', 5], ['mrna', 3], ['transp', 3], ['rnap', 2], ['misf', 3], ['ribo3', 2], ['splic', 2], ['mutag', 2], ['histo', 2], ['telo', 1]],
    special: [['chromo', 2], ['vint', 2]], elites: ['rnap', 'histo', 'splic', 'transp'],
    midboss: 'boss5', boss: 'boss6'};
  // GENOME 해금 · 기술
  const gen = D.CHARS.find(c => c.id === 'genome');
  Object.assign(gen, {spr: 'genome', unlockKey: 'genome', unlock: '챕터 3 「핵·유전체」에 처음 도착하면 해금', btn: {q: '변이', e: '사슬', r: '폭주'}, skills: {q: '돌연변이 탄', e: 'DNA 사슬', r: '진화 폭주'},
    desc: '스스로 설계도를 고치는 세포. 레벨이 오를수록 강해지고, 무작위 변이 탄을 쓴다.'});
  D.UPGRADES.push(
    {id: 'skg_q', name: '돌연변이 탄 강화', shape: 'star', color: '#ff8ad8', desc: '탄 +4, 변이 효과 강화', skill: 'q', only: 'genome'},
    {id: 'skg_e', name: 'DNA 사슬 강화', shape: 'helix', color: '#6ae0ff', desc: '사슬이 더 길고 강해짐', skill: 'e', only: 'genome'},
    {id: 'skg_r', name: '진화 폭주 강화', shape: 'split', color: '#7e6ae0', desc: '지속 +2초, 탄 +1', skill: 'r', only: 'genome'},
  );
  D.EVENTS.push(
    {id: 'rewrite', title: '설계도 다시 쓰기', text: '빛나는 유전자 한 줄이 떠 있다. 손을 대면 무엇이든 바뀔 수 있다.', ch: 3,
      opts: [{t: '다시 쓴다 (무작위 소기관 1개를 얻고 체력 1 잃음)', k: 'apop'}, {t: '경험치로 바꾼다', k: 'xp'}, {t: '건드리지 않는다', k: 'leave'}]},
    {id: 'pore', title: '핵공 검문소', text: '핵공을 지키는 수송 단백질이 통행료를 요구한다.', ch: 3,
      opts: [{t: '체력을 내준다 (최대 체력 +1, 지금 체력 -1)', k: 'seal'}, {t: '그냥 지나간다', k: 'leave'}]},
  );
  D.ACH.push(
    {id: 'ch3in', name: '설계도의 방', desc: '챕터 3 「핵·유전체」에 도착'},
    {id: 'mid3', name: '나선 봉합', desc: '중간 보스 「DNA 헬리케이스 드릴」 처치'},
    {id: 'ch3', name: '복제 정지', desc: '챕터 3 최종 보스 「온코진」 처치'},
  );

  // ───────── 적 행동 ─────────
  const AI = BG.ENEMYAI = BG.ENEMYAI || {};
  // 깡충 뛰어 가까이 붙는다
  AI.hop = (e, dt, K) => {
    if (e.st === 'hop') { e.st_t = (e.st_t || 0) + dt; if (e.st_t > .35) { e.st = null; e.t = 1.6 + Math.random(); K.burst(e.x, e.y, 6, '#4ae09a'); } return [Math.cos(e.ha) * 6, Math.sin(e.ha) * 6]; }
    if (e.t <= 0 && K.dP < 180) { e.st = 'hop'; e.st_t = 0; e.atkT = .35; e.ha = K.toP + (Math.random() - .5) * .5; K.play('dash'); }
    const c = K.chase(e); return [c[0] * .5, c[1] * .5];
  };
  // 가위: 짧게 두 번 연속 돌진
  AI.scissor = (e, dt, K) => {
    if (e.st === 'aim') { e.st_t += dt; if (e.st_t > .45) { e.st = 'dash'; e.st_t = 0; e.da = K.toP; e.cuts = (e.cuts || 0) + 1; K.play('dash'); } return [0, 0]; }
    if (e.st === 'dash') { e.st_t += dt; if (e.st_t > .28 || e.wallHit) { if (e.cuts < 2) { e.st = 'aim'; e.st_t = .2; } else { e.st = null; e.cuts = 0; e.t = 2.2; } } return [Math.cos(e.da) * 5.5, Math.sin(e.da) * 5.5]; }
    if (e.t <= 0 && K.dP < 140 && K.los(e)) { e.st = 'aim'; e.st_t = 0; }
    return K.chase(e);
  };
  // 막 치기 + 소환: 막이 있는 동안 피해 70% 감소
  AI.guarder = (e, dt, K) => {
    if (e.guard > 0) { e.guard -= dt; e.st = e.guard > 0 ? 'guard' : null; if (e.guard <= 0) { for (let i = 0; i < 10; i++) K.eshot(e.x, e.y, i / 10 * TAU, 64); K.play('enemyShot'); } return [0, 0]; }
    if (e.t <= 0) { e.t = 5; e.guard = 1.8; for (let i = 0; i < (e.elite ? 3 : 2); i++) { const a = Math.random() * TAU; K.spawn('nucleo', e.x + Math.cos(a) * 26, e.y + Math.sin(a) * 26, .6); } K.play('charge'); }
    return K.chase(e);
  };

  // ───────── 보스 행동 ─────────
  const BA = BG.BOSSAI = BG.BOSSAI || {};
  BA.boss5 = (e, dt, K) => {
    const P2 = e.phase === 2;
    if (!e.pat && e.t <= 0) { e.pat = BG.pick(P2 ? ['unzip', 'drill', 'fork', 'unzip', 'drill', 'scatter'] : ['unzip', 'drill', 'fork', 'scatter']); e.pt = 0; e.n = 0; }
    if (!e.pat) { const s = P2 ? 30 : 22; return [Math.cos(K.toP) * s, Math.sin(K.toP) * s]; }
    e.pt += dt;
    if (e.pat === 'unzip') { // 두 가닥 나선탄
      e.spin = (e.spin || 0) + dt * (P2 ? 3.4 : 2.6);
      if (e.pt > e.n * .07 && e.pt < 2.8) { e.n++; for (const s of [0, Math.PI]) K.eshot(e.x, e.y, e.spin + s, 78, {r: 3}); if (P2) for (const s of [Math.PI / 2, -Math.PI / 2]) K.eshot(e.x, e.y, -e.spin + s, 60); if (e.n % 4 === 0) K.play('enemyShot'); }
      if (e.pt > 3.2) K.endPat(e, 1);
      return [0, 0];
    }
    if (e.pat === 'drill') { // 예고 후 돌진, 지나간 자리에 탄
      if (e.n === 0) { e.n = 1; e.da = K.toP; K.tele(e.x, e.y, e.da, 240, 34, .7); K.play('charge'); }
      if (e.pt > .7) { if (e.wallHit || e.pt > 1.9) { K.shake(8); K.play('boom'); for (let i = 0; i < (P2 ? 16 : 10); i++) K.eshot(e.x, e.y, i / (P2 ? 16 : 10) * TAU, 66); K.endPat(e, 1.1); return [0, 0]; }
        if (((K.time * 60) | 0) % 5 === 0) { K.eshot(e.x, e.y, e.da + Math.PI / 2, 40); K.eshot(e.x, e.y, e.da - Math.PI / 2, 40); }
        return [Math.cos(e.da) * 230, Math.sin(e.da) * 230]; }
      return [0, 0];
    }
    if (e.pat === 'fork') { // 복제 분기점: 플레이어 쪽으로 갈라지는 부채꼴 3회
      if (e.pt > e.n * .5 && e.n < 3) { e.n++; const N = P2 ? 9 : 7; for (let i = 0; i < N; i++) K.eshot(e.x, e.y, K.toP + (i - (N - 1) / 2) * .16, 95 + e.n * 8); K.play('enemyShot'); }
      if (e.pt > 2) K.endPat(e, .9);
      return [0, 0];
    }
    if (e.pat === 'scatter') { // 염기 조각 낙하
      const N = P2 ? 9 : 6;
      if (e.pt > e.n * .25 && e.n < N) { e.n++; const tx = K.p.x + (Math.random() - .5) * 100, ty = K.p.y + (Math.random() - .5) * 80; K.warn(tx, ty, 14, .9, true); if (e.n === 1) K.play('charge'); }
      if (e.n >= 3 && !e.spawned) { e.spawned = true; for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; K.spawn('nucleo', e.x + Math.cos(a) * 40, e.y + Math.sin(a) * 40, .7); } }
      if (e.pt > N * .25 + 1.2) { e.spawned = false; K.endPat(e, 1); }
      return [0, 0];
    }
    return [0, 0];
  };
  BA.boss6 = (e, dt, K) => {
    const P2 = e.phase === 2;
    if (!e.pat && e.t <= 0) { e.pat = BG.pick(P2 ? ['helix', 'codon', 'clone', 'mut', 'helix', 'codon'] : ['helix', 'codon', 'clone', 'mut']); e.pt = 0; e.n = 0; if (e.pat === 'clone' && K.count() > 12) e.pat = 'mut'; }
    if (!e.pat) { const s = 18; return [Math.cos(K.toP) * s * (K.dP > 90 ? 1 : -.5), Math.sin(K.toP) * s * (K.dP > 90 ? 1 : -.5)]; }
    e.pt += dt;
    if (e.pat === 'helix') { // 서로 꼬이는 두 줄기 탄이 플레이어를 향해 흐른다
      if (e.pt > e.n * .06 && e.pt < 2.6) { e.n++; const base = Math.atan2(K.p.y - e.y, K.p.x - e.x), w = Math.sin(e.pt * 7) * .5; K.eshot(e.x, e.y, base + w, 88, {r: 3}); K.eshot(e.x, e.y, base - w, 88, {r: 3}); if (P2 && e.n % 3 === 0) K.eshot(e.x, e.y, base + Math.PI, 60); if (e.n % 4 === 0) K.play('enemyShot'); }
      if (e.pt > 3) K.endPat(e, 1);
      return [0, 0];
    }
    if (e.pat === 'codon') { // 세 칸 코돈 낙인: 3×3 격자 중 빈칸을 남기고 내려친다
      if (e.n === 0) { e.n = 1; const gap = Math.floor(Math.random() * 9), S = 34; for (let i = 0; i < 9; i++) { if (i === gap) continue; const gx = K.p.x + ((i % 3) - 1) * S, gy = K.p.y + (Math.floor(i / 3) - 1) * S; const pt = K.nearFloor(gx, gy); K.warn(pt.x, pt.y, 15, 1.1, true); } K.play('charge'); }
      if (P2 && e.n === 1 && e.pt > 1.3) { e.n = 2; const gap = Math.floor(Math.random() * 9), S = 34; for (let i = 0; i < 9; i++) { if (i === gap) continue; const pt = K.nearFloor(K.p.x + ((i % 3) - 1) * S, K.p.y + (Math.floor(i / 3) - 1) * S); K.warn(pt.x, pt.y, 15, 1.0, true); } }
      if (e.pt > (P2 ? 2.8 : 1.8)) K.endPat(e, .8);
      return [0, 0];
    }
    if (e.pat === 'clone') { // 자기 복제: 작은 복제 세포를 낳는다
      if (e.n === 0) { e.n = 1; K.play('skillR'); const N = P2 ? 4 : 3; for (let i = 0; i < N; i++) { const a = i / N * TAU + .3; K.spawn(i % 2 ? 'chromo' : 'misf', e.x + Math.cos(a) * 52, e.y + Math.sin(a) * 52, .8); } }
      if (e.pt > 1.4) K.endPat(e, 1.2);
      return [0, 0];
    }
    if (e.pat === 'mut') { // 돌연변이 폭발: 속도가 제각각인 탄이 사방으로
      if (e.pt > e.n * .4 && e.n < (P2 ? 4 : 3)) { e.n++; const N = P2 ? 26 : 20; for (let i = 0; i < N; i++) K.eshot(e.x, e.y, i / N * TAU + e.n * .2, 40 + Math.random() * 60, {r: 2 + Math.random() * 2}); K.play('boom'); K.shake(3); }
      if (e.pt > 2) K.endPat(e, .9);
      return [0, 0];
    }
    return [0, 0];
  };

  // ───────── GENOME 기술 ─────────
  BG.SKILLS = BG.SKILLS || {};
  BG.SKILLS.genome = {
    cdQ: 6, cdE: 8,
    hud: {q: ['star', '#ff8ad8'], e: ['helix', '#6ae0ff'], r: ['split', '#7e6ae0'], rBusy: R => R.genT > 0},
    // 레벨이 오를수록 공격력이 계속 오르는 변이 체질
    stat(st, R) { st.dmg *= 1 + (R.level - 1) * .025; if (R.genT > 0) { st.shots += 2 + R.sk.r; st.size += .35; st.rate *= 1.25; } },
    // Q 돌연변이 탄: 사방으로 무작위 상태 이상 탄
    q(K, lv) {
      const N = 10 + lv * 4, dm = K.st.dmg * 1.3 * K.st.skill * (1 + lv * .25);
      for (let i = 0; i < N; i++) { const a = i / N * TAU + K.rnd() * .2; K.bullet({x: K.p.x, y: K.p.y - 2, vx: Math.cos(a) * 180, vy: Math.sin(a) * 180, dmg: dm, pierce: 1, life: .7, col: 2, mut: 1 + ((K.rnd() * 3) | 0)}); }
      K.play('skillQ'); K.shake(4); K.ring(K.p.x, K.p.y, 4, 44, .35, '#ff8ad8', 3); K.burst(K.p.x, K.p.y, 18, ['#ff8ad8', '#6ae0ff', '#7e6ae0'], 90);
    },
    // E DNA 사슬: 앞으로 꼬이며 나가는 두 줄기 관통탄
    e(K, lv, a) {
      const n = 9 + lv * 3, dm = K.st.dmg * 1.1 * K.st.skill * (1 + lv * .3);
      for (let i = 0; i < n; i++) setTimeout(() => { if (!K.R || K.R.ended) return; const w = Math.sin(i * .9) * .28; for (const s of [1, -1]) K.bullet({x: K.p.x, y: K.p.y - 2, vx: Math.cos(a + w * s) * 230, vy: Math.sin(a + w * s) * 230, dmg: dm, pierce: 3, life: .9, col: 2}); }, i * 40);
      K.play('skillE'); K.ring(K.p.x, K.p.y, 3, 22, .25, '#6ae0ff', 2);
    },
    // R 진화 폭주: 잠깐 탄이 크게 늘고 연사가 빨라진다
    r(K, lv) { K.R.genT = 7 + lv * 2; K.recalc(); K.play('skillR'); K.ring(K.p.x, K.p.y, 4, 50, .5, '#7e6ae0', 3); K.burst(K.p.x, K.p.y, 26, ['#7e6ae0', '#ff8ad8', '#ffffff'], 90); },
    tick(dt, K) { const R = K.R; if (R.genT > 0) { R.genT -= dt; if (K.rnd() < .3) K.part(K.p.x + (K.rnd() - .5) * 14, K.p.y, 0, -30, K.rnd() < .5 ? '#ff8ad8' : '#6ae0ff', .4); if (R.genT <= 0) K.recalc(); } },
    // 돌연변이 탄: 맞으면 화상·독·둔화 중 하나
    dmg(K, e, dmg, o) { return dmg; },
  };
  // 돌연변이 탄 상태 이상 — 탄 정보(mut)를 명중 처리에서 읽는다
  BG.onBulletHit = BG.onBulletHit || [];
  BG.onBulletHit.push((b, e) => { if (!b.mut) return; if (b.mut === 1) e.burn = Math.max(e.burn || 0, 2.5); else if (b.mut === 2) e.poison = 3.5; else e.slow = 1.5; });
})();
