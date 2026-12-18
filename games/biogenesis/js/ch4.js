/* BIOGENESIS — 챕터 4 「혈액·면역계」: 스프라이트·몬스터·보스·아이템·시너지·이벤트·IMMUNO 캐릭터
 * ch3.js와 같은 방식으로 data.js·sprites.js에 내용을 더하고, 행동은 BG.ENEMYAI / BG.BOSSAI / BG.SKILLS에 등록한다.
 */
(() => {
  'use strict';
  const BG = window.BG, D = BG.DATA, SPR = BG.SPR, DEF = SPR.DEF, TAU = BG.TAU;
  const E = (x, y, rx, ry) => (x * x) / (rx * rx) + (y * y) / (ry * ry);
  const rot = (x, y, a) => [x * Math.cos(a) + y * Math.sin(a), -x * Math.sin(a) + y * Math.cos(a)];
  // Y자 항체 모양 판정 (가운데 기둥 + 두 팔)
  const yShape = (x, y, s, w) => { x /= s; y /= s; if (y > 0 && y < 6 && Math.abs(x) < w) return true; if (y <= 0 && y > -6) { for (const k of [-1, 1]) if (Math.abs(x - k * -y * .8) < w) return true; } return false; };

  // ───────── 스프라이트 ─────────
  // IMMUNO: 분홍빛 단단한 막에 항체 무늬가 박힌 방어 세포
  DEF.immuno = {w: 26, h: 26, anims: {idle: 4, walk: 4, atk: 2, dash: 2, hit: 1}, eyes: {x: 0, y: -3, gap: 3.5, s: 1}, shadow: 9,
    pal: {b: ['#4a1428', '#a03a62', '#ff9ac0', '#ffe4ee'], m: ['#2a0e1a', '#6a2040', '#c05080', '#ffc0d8'], y: ['#4a3a0a', '#a08a1a', '#ffe04a', '#fff8c0']},
    fn(x, y, a, f, n) {
      const ph = f / n * TAU; let r = 10;
      if (a === 'idle') r += Math.sin(ph) * .35; if (a === 'walk') r += Math.sin(ph) * .6; if (a === 'atk') r += f ? .4 : 1.2; if (a === 'hit') r -= .6;
      const sx = a === 'dash' ? 1.3 : 1, sy = a === 'dash' ? .75 : 1;
      const d = Math.hypot(x / sx, y / sy); if (d > r) return 0; if (d > r - 2) return 'm';
      if (y > 0 && yShape(x, y - 4, .55, .9)) return 'y';
      return 'b';
    }};
  DEF.rbc = {w: 16, h: 14, anims: {walk: 4}, eyes: {x: 0, y: -1, gap: 2, s: 1}, shadow: 5,
    pal: {b: ['#4a0a14', '#9a1a2a', '#e83a4a', '#ffb0b8'], c: ['#3a0610', '#6a0e1e']},
    fn(x, y, a, f, n) { const ph = f / n * TAU, e = E(x, y, 6.5 + Math.sin(ph) * .4, 5 - Math.sin(ph) * .3); if (e > 1) return 0; if (E(x, y, 3, 2) <= 1) return 'c'; return 'b'; }};
  DEF.plate = {w: 22, h: 20, anims: {walk: 4}, eyes: {x: 0, y: -1, gap: 2.4, s: 1}, shadow: 7,
    pal: {b: ['#3a2a0a', '#8a6a2a', '#e0c070', '#fff4d0'], k: '#5a3a0a'},
    fn(x, y, a, f, n) { const ph = f / n * TAU, an = Math.atan2(y, x), d = Math.hypot(x, y), r = 7 + Math.sin(an * 5 + ph) * 1.4; if (d > r) return 0; if (Math.abs(Math.sin(an * 5)) < .15 && d > 3) return 'k'; return 'b'; }};
  DEF.plateS = {...DEF.plate, w: 14, h: 14, shadow: 5, eyes: {x: 0, y: 0, gap: 1.6, s: 1}, fn(x, y, a, f, n) { return DEF.plate.fn(x * 1.7, y * 1.7, a, f, n); }};
  DEF.cocc = {w: 20, h: 16, anims: {walk: 4}, eyes: {x: 0, y: -1, gap: 2, s: 1, angry: true}, shadow: 6,
    pal: {b: ['#0e3a1a', '#2a8a3a', '#6ae07a', '#d8ffd8']},
    fn(x, y, a, f, n) { const ph = f / n * TAU; for (let k = -1; k <= 1; k++) { const cx = k * 5, cy = Math.sin(ph + k) * 1.2; if (Math.hypot(x - cx, y - cy) < 3.4) return 'b'; } return 0; }};
  DEF.neut = {w: 20, h: 20, anims: {walk: 4, fuse: 2}, eyes: {x: 0, y: -1, gap: 2.4, s: 1, angry: true}, shadow: 7,
    pal: {b: ['#2a2a3a', '#6a6a8a', '#c8c8e8', '#ffffff'], n: ['#3a0a4a', '#7a2a9a', '#c06ae0', '#f0d0ff']},
    fn(x, y, a, f, n) { const ph = f / n * TAU, r = 6.5 + (a === 'fuse' ? f * 1.5 : Math.sin(ph) * .5), d = Math.hypot(x, y); if (d > r) return 0; for (let k = 0; k < 3; k++) if (Math.hypot(x - Math.cos(k * 2.1 + ph * .3) * 2.6, y - Math.sin(k * 2.1 + ph * .3) * 2.6) < 1.6) return 'n'; return 'b'; }};
  DEF.mast = {w: 22, h: 24, anims: {walk: 4, atk: 2}, eyes: {x: 0, y: -4, gap: 2.4, s: 1}, shadow: 8, cy: 14,
    pal: {b: ['#2a0a3a', '#5a1a7a', '#a04ad0', '#ecc8ff'], g: '#ff6a9a', k: ['#120a1a', '#241430', '#382048']},
    fn(x, y, a, f, n) {
      if (y > 6 && E(x, y - 8, 8, 3) <= 1) return 'k';
      const r = a === 'atk' ? 7.5 + f : 7, d = Math.hypot(x, y + 2); if (d > r) return 0;
      const ph = f / n * TAU; if ((Math.round(x * .7 + ph) + Math.round(y * .7)) % 3 === 0 && d < r - 1) return 'g'; return 'b';
    }};
  DEF.clot = {w: 28, h: 26, anims: {walk: 4, atk: 2}, eyes: {x: 0, y: -2, gap: 3, s: 1, angry: true}, shadow: 10,
    pal: {b: ['#2a060a', '#5a0e16', '#9a2028', '#e07070'], f: ['#3a3a2a', '#7a7a5a', '#c8c8a0', '#f8f8e0']},
    fn(x, y, a, f, n) { const ph = f / n * TAU, an = Math.atan2(y, x), d = Math.hypot(x, y), r = 10 + Math.sin(an * 3 + ph * .5) * 1.2 + (a === 'atk' ? f * .8 : 0); if (d > r) return 0; if (Math.abs(Math.sin(x * .8 + y * .5)) < .12 || Math.abs(Math.sin(x * .4 - y * .9)) < .1) return 'f'; return 'b'; }};
  DEF.compl = {w: 20, h: 20, anims: {walk: 4}, eyes: {x: 0, y: 0, gap: 2, s: 1, angry: true}, shadow: 7,
    pal: {b: ['#0a2a3a', '#1a6a8a', '#4ac0e0', '#d0f4ff'], c: '#ffe04a'},
    fn(x, y, a, f, n) { const ph = f / n * TAU, d = Math.hypot(x, y); if (Math.abs(d - 6) < 1.6) return (Math.round(Math.atan2(y, x) * 3 + ph * 2) % 3 === 0) ? 'c' : 'b'; if (d < 2.5) return 'b'; return 0; }};
  DEF.antib = {w: 18, h: 20, anims: {walk: 4, atk: 2}, eyes: {x: 0, y: 2, gap: 2, s: 1, angry: true}, shadow: 6,
    pal: {b: ['#3a2a0a', '#8a6a1a', '#e0c04a', '#fff4c0'], h: ['#3a0e1a', '#8a2a3a', '#e05a6a', '#ffd0d8']},
    fn(x, y, a, f, n) { const ph = f / n * TAU, s = a === 'atk' ? 1.1 + f * .1 : 1 + Math.sin(ph) * .05; if (yShape(x, y, s, 1.4)) return y < -3 ? 'h' : 'b'; if (Math.hypot(x, y - 3) < 3.2) return 'b'; return 0; }};
  DEF.tcell = {w: 22, h: 22, anims: {walk: 4, charge: 2}, eyes: {x: 0, y: -1, gap: 2.6, s: 1, angry: true}, shadow: 8,
    pal: {b: ['#0e1a3a', '#2a4a9a', '#6a9aff', '#dce8ff'], r: ['#5a0a1a', '#a01a3a', '#ff4a6a', '#ffc0cc']},
    fn(x, y, a, f, n) { const ph = f / n * TAU, d = Math.hypot(x, y), r = 7.5 + (a === 'charge' ? (f ? -.5 : 1) : Math.sin(ph) * .4); if (d <= r) return 'b'; const an = Math.atan2(y, x); if (d <= r + 2.4 && Math.abs(Math.sin(an * 6 + ph)) > .8) return 'r'; return 0; }};
  DEF.plasma = {w: 24, h: 22, anims: {walk: 4, atk: 2}, eyes: {x: 3, y: -1, gap: 2.6, s: 1}, shadow: 8,
    pal: {b: ['#1a2a2a', '#3a6a6a', '#7ac0c0', '#e0ffff'], n: ['#1a0e3a', '#3a2a7a', '#7a6ad0', '#e0d8ff'], y: '#ffe04a'},
    fn(x, y, a, f, n) { const ph = f / n * TAU, e = E(x, y, 9 + (a === 'atk' ? f : Math.sin(ph) * .3), 7); if (e > 1) return 0; if (Math.hypot(x + 3, y) < 3.5) return 'n'; if (Math.abs(Math.sin(x * .9 + ph)) < .12 && x > 0) return 'y'; return 'b'; }};
  DEF.macro = {w: 36, h: 34, anims: {walk: 4, atk: 2, charge: 2}, eyes: {x: 0, y: -4, gap: 4, s: 1, angry: true}, shadow: 13,
    pal: {b: ['#2a1a0a', '#6a4a2a', '#c09060', '#ffe8c8'], v: ['#3a0a1a', '#7a1a3a', '#c04a6a', '#ffb0c8'], k: '#1a0a00'},
    fn(x, y, a, f, n) {
      const ph = f / n * TAU, an = Math.atan2(y, x), d = Math.hypot(x, y);
      const r = 13 + Math.sin(an * 4 + ph) * 2 + Math.cos(an * 7 - ph) * .8 + (a === 'charge' ? (f ? 2 : -1) : 0);
      if (d > r) return 0; if (a === 'atk' && E(x, y - 3, 6, 4 + f * 2) <= 1) return 'k';
      for (let k = 0; k < 4; k++) if (Math.hypot(x - Math.cos(k * 1.6 + 1) * 7, y - Math.sin(k * 1.6 + 1) * 6) < 2.2) return 'v';
      return 'b';
    }};
  DEF.sepsis = {w: 30, h: 30, anims: {walk: 4, atk: 2}, eyes: {x: 0, y: 0, gap: 3.4, s: 1, angry: true}, shadow: 11,
    pal: {b: ['#0e2a0a', '#2a6a1a', '#6ac03a', '#e0ffc0'], s: ['#3a3a0a', '#7a7a1a', '#c8c84a', '#ffffc0']},
    fn(x, y, a, f, n) { const ph = f / n * TAU; for (let k = 0; k < 7; k++) { const ka = k * TAU / 7 + ph * .25, rr = k ? 7 : 0, cx = Math.cos(ka) * rr, cy = Math.sin(ka) * rr; if (Math.hypot(x - cx, y - cy) < (k ? 4.3 : 5.5) + (a === 'atk' ? .6 : 0)) return k % 2 ? 's' : 'b'; } return 0; }};
  // 중간 보스: 혈전 거인
  const b7pal = {b: ['#2a060a', '#5a0e16', '#a02028', '#ff8080'], f: ['#3a3a2a', '#7a7a5a', '#d0d0a8', '#fcfce8'], p: ['#3a2a0a', '#8a6a2a', '#e0c070', '#fff4d0'], k: ['#14060a', '#2a0c12', '#401420']};
  const b7fn = (x, y, a, f, n) => {
    const ph = f / n * TAU, an = Math.atan2(y, x), d = Math.hypot(x, y);
    const r = 22 + Math.sin(an * 3 + ph * .5) * 2.4 + Math.cos(an * 5) * 1.2 + (a === 'atk' ? f * 1.5 : 0);
    if (d > r + 4) return 0;
    if (d > r) { for (let k = 0; k < 6; k++) { const ka = k * TAU / 6 + .3; if (Math.abs(BG.angDiff(an, ka)) < .18) return 'p'; } return 0; } // 박힌 혈소판 가시
    if (d > r - 2) return 'k';
    if (Math.abs(Math.sin(x * .45 + y * .3 + ph * .3)) < .09 || Math.abs(Math.sin(x * .3 - y * .5)) < .08) return 'f';
    return 'b';
  };
  DEF.boss7 = {w: 64, h: 64, anims: {walk: 4, atk: 2}, eyes: {x: 0, y: -4, gap: 6, s: 2, angry: true}, shadow: 24, pal: b7pal, fn: b7fn};
  DEF.boss7r = {...DEF.boss7, pal: {...b7pal, b: ['#1a0610', '#4a0a2a', '#8a1a5a', '#ff70c0']}};
  // 챕터 4 최종 보스: 사이토카인 여왕 — 자기 몸을 공격하는 면역 폭주의 핵
  const b8pal = {b: ['#3a0a1a', '#7a1a3a', '#d04a7a', '#ffc8dc'], c: ['#4a3a0a', '#a0801a', '#ffd84a', '#fff8c8'], w: ['#2a2a3a', '#6a6a8a', '#c8c8e8', '#ffffff'], k: '#1a0610'};
  const b8fn = (x, y, a, f, n) => {
    const ph = f / n * TAU, an = Math.atan2(y, x), d = Math.hypot(x, y);
    // 왕관처럼 둘러선 항체 여섯
    for (let k = 0; k < 6; k++) { const ka = k * TAU / 6 + ph * .15 - Math.PI / 2, cx = Math.cos(ka) * 27, cy = Math.sin(ka) * 27; const [rx, ry] = rot(x - cx, y - cy, -(ka + Math.PI / 2)); if (yShape(rx, ry, .9, 1.2)) return 'c'; }
    const r = 19 + Math.sin(an * 8 - ph) * 1.2 + (a === 'atk' ? 2 : 0);
    if (d > r) return 0; if (d > r - 1.6) return 'k';
    if (d < 7) return d < 4 ? 'w' : 'c';
    if (Math.abs(Math.sin(an * 6 + d * .4 + ph)) < .12) return 'w';
    return 'b';
  };
  DEF.boss8 = {w: 76, h: 76, anims: {walk: 4, atk: 2}, eyes: null, bigEye: true, shadow: 28, pal: b8pal, fn: b8fn};
  DEF.boss8r = {...DEF.boss8, pal: {...b8pal, b: ['#2a0606', '#6a0e0e', '#c02a1a', '#ffa080'], c: ['#4a1a0a', '#a04a1a', '#ff8a3a', '#ffe0b0']}};
  // 장식
  DEF.dRbc = {w: 16, h: 12, anims: {i: 1}, pal: {b: ['#2a0610', '#4a0c1a', '#701828', '#a03040'], c: '#1a040a'}, fn: (x, y) => (E(x, y, 6.5, 4.5) <= 1 ? (E(x, y, 3, 1.8) <= 1 ? 'c' : 'b') : 0)};
  DEF.dFibr = {w: 26, h: 18, anims: {i: 1}, pal: {b: ['#2a2a22', '#4a4a3a', '#7a7a60', '#b0b098']}, fn: (x, y) => (Math.abs(y - Math.sin(x * .4) * 4) < .8 || Math.abs(y + Math.sin(x * .3 + 1) * 5) < .7 ? 'b' : 0)};
  DEF.dVess = {w: 20, h: 20, anims: {i: 1}, pal: {b: ['#200814', '#3a1022', '#5a1a36', '#8a3050'], c: '#0b0408'},
    fn(x, y) { const d = Math.hypot(x, y); if (d < 4) return 'c'; if (d < 8) return 'b'; return 0; }};

  // ───────── 음악 ─────────
  BG.Audio.TRACKS.ch4 = {bpm: 116, root: 92, scale: [0, 2, 3, 5, 7, 8, 12], prog: [0, -3, -5, -1], arp: [0, 2, 4, 2, 5, 3, 1, 3], pad: true, perc: 1};

  // ───────── 몬스터 ─────────
  Object.assign(D.ENEMIES, {
    rbc: {name: '길 잃은 적혈구', spr: 'rbc', hp: 2, spd: 62, dmg: 1, r: 5, ai: 'flow', xp: 1, coin: .12, desc: '혈류에 떠밀려 출렁이며 몰려온다.'},
    plate: {name: '뭉친 혈소판', spr: 'plate', hp: 6, spd: 24, dmg: 1, r: 8, ai: 'split', split: 'plateS', splitN: 2, xp: 2, coin: .35, desc: '서로 엉겨 붙은 혈소판. 쓰러지면 둘로 갈라진다.'},
    plateS: {name: '혈소판 조각', spr: 'plateS', hp: 1.8, spd: 46, dmg: 1, r: 4, ai: 'chase', xp: 1, coin: .08, desc: '작게 떨어져 나온 조각.'},
    cocc: {name: '침입 구균 사슬', spr: 'cocc', hp: 3.6, spd: 54, dmg: 1, r: 6, ai: 'zig', xp: 2, coin: .25, desc: '혈관을 뚫고 들어온 세균 사슬.'},
    neut: {name: '폭주 호중구', spr: 'neut', hp: 3, spd: 56, dmg: 1, r: 6, ai: 'exploder', pool: true, xp: 2, coin: .25, desc: '아군을 몰라보고 달려와 그물을 터뜨린다.'},
    mast: {name: '비만세포 포대', spr: 'mast', hp: 9, spd: 0, dmg: 1, r: 8, ai: 'turret', xp: 3, coin: .45, desc: '히스타민 알갱이를 사방으로 뿌린다.'},
    clot: {name: '굳은 혈전', spr: 'clot', hp: 13, spd: 15, dmg: 1, r: 10, ai: 'tank', xp: 3, coin: .5, desc: '섬유소로 칭칭 묶인 핏덩이. 느리지만 단단하다.'},
    compl: {name: '보체 고리', spr: 'compl', hp: 4, spd: 40, dmg: 1, r: 6, ai: 'blink', xp: 2, coin: .3, desc: '순간이동하며 구멍을 뚫는 단백질 고리.'},
    antib: {name: '변절한 항체', spr: 'antib', hp: 4.4, spd: 28, dmg: 1, r: 7, ai: 'ranged2', xp: 2, coin: .35, desc: '자기 세포를 겨누는 잘못된 항체.'},
    tcell: {name: '반역 T세포', spr: 'tcell', hp: 6, spd: 38, dmg: 1, r: 8, ai: 'scissor', xp: 3, coin: .4, desc: '명령을 잘못 받은 살해 세포. 두 번 연달아 찌른다.'},
    plasma: {name: '형질세포 공장', spr: 'plasma', hp: 10, spd: 20, dmg: 1, r: 9, ai: 'summoner', spawn: 'antib', xp: 4, coin: .6, desc: '변절한 항체를 계속 찍어 낸다.'},
    macro: {name: '거대 대식세포', spr: 'macro', hp: 30, spd: 18, dmg: 1, r: 13, ai: 'engulf', xp: 7, coin: 1, special: true, desc: '무엇이든 삼키려 덤벼든다. 덮친 자리에 소화액이 남는다.'},
    sepsis: {name: '패혈 군체', spr: 'sepsis', hp: 22, spd: 16, dmg: 1, r: 12, ai: 'guarder', spawn: 'cocc', xp: 7, coin: 1, special: true, desc: '피를 타고 번지는 세균 덩어리. 막을 치고 세균을 뿌린다.'},
  });
  Object.assign(D.BOSSES, {
    boss7: {name: '혈전 거인', sub: '중간 보스', spr: 'boss7', spr2: 'boss7r', hp: 720, r: 22, xp: 70, desc: '혈관을 막아 버린 거대한 핏덩이. 내려찍기와 섬유소 그물을 쓴다.'},
    boss8: {name: '사이토카인 여왕', sub: '챕터 4 최종 보스', spr: 'boss8', spr2: 'boss8r', hp: 1350, r: 26, xp: 140, desc: '면역 신호를 끝없이 울려 몸 전체를 공격하게 만드는 폭주의 핵.'},
  });

  // ───────── 아이템 12종 · 시너지 6종 ─────────
  const P = (id, name, shape, color, r, desc, m, f) => ({id, name, shape, color, r, desc, m: m || {}, f: f || null, ch: 4});
  const NEW = [
    P('hemo', '헤모글로빈 주머니', 'drop', '#e83a4a', 1, '최대 체력 +1, 이동 +5%', {hp: 1, spd: .05}),
    P('igg', 'IgG 항체', 'yshape', '#ffe04a', 1, '공격력 +0.4, 사거리 +10%', {dmg: .4, range: .1}),
    P('igm', 'IgM 오량체', 'star', '#e0c04a', 2, '탄 +1, 탄 크기 +15%', {shots: 1, size: .15}),
    P('perforin', '퍼포린 창', 'spike', '#6a9aff', 2, '관통 +1, 치명타 +6%', {pierce: 1, crit: .06}),
    P('granzy', '그랜자임', 'burst', '#ff4a6a', 2, '맞은 적에게 독', {dmg: .2}, 'poison'),
    P('histam', '히스타민 분비', 'dots', '#ff6a9a', 1, '공격 속도 +15%', {rate: .15}),
    P('fever', '발열 반응', 'wave', '#ff8a3a', 2, '맞은 적에게 화상, 공격력 +0.3', {dmg: .3}, 'burn'),
    P('fibrin', '섬유소 그물', 'hexa', '#c8c8a0', 1, '맞은 적이 잠깐 느려짐, 넉백 +30%', {knock: .3}, 'slow'),
    P('memory', '기억 B세포', 'chrom', '#7ac0c0', 3, '경험치 +20%, 기술 피해 +25%', {xp: .2, skill: .25}),
    P('opson', '옵소닌 표지', 'ring', '#4ac0e0', 2, '정예·보스 피해 +40%', {}, 'elite'),
    P('platelet', '응고 인자', 'cross', '#e0c070', 2, '피격 후 무적 시간이 길어지고 회피 +6%', {dodge: .06}),
    P('marrow', '골수 줄기세포', 'pump', '#ff9ac0', 3, '최대 체력 +2, 기술 대기 -10%', {hp: 2, cdr: .1}),
  ];
  D.ITEMS.push(...NEW); for (const it of NEW) D.ITEM[it.id] = it;
  D.SYNERGIES.push(
    {id: 'adapt', name: '적응 면역', need: ['igg', 'memory'], desc: '공격력 +0.6, 경험치 +10%', m: {dmg: .6, xp: .1}},
    {id: 'killer', name: '살해 T세포', need: ['perforin', 'granzy'], desc: '관통 +1, 치명 피해 +0.5', m: {pierce: 1, critMul: .5}},
    {id: 'inflam', name: '염증 폭풍', need: ['histam', 'fever'], desc: '공격 속도 +15%, 공격력 +0.3', m: {rate: .15, dmg: .3}},
    {id: 'coag', name: '지혈 반응', need: ['fibrin', 'platelet'], desc: '최대 체력 +2, 회피 +6%', m: {hp: 2, dodge: .06}},
    {id: 'pentam', name: '오량체 결합', need: ['igm', 'opson'], desc: '탄 +1, 정예 피해 증가', m: {shots: 1, dmg: .3}},
    {id: 'oxyg', name: '산소 운반', need: ['hemo', 'marrow'], desc: '이동 +10%, 대시 재사용 -15%', m: {spd: .1, dash: -.15}},
  );

  // ───────── 챕터 4 정의 ─────────
  D.CHAPTERS[3] = {id: 4, name: '혈액·면역계', en: 'BLOODSTREAM', music: 'ch4', ready: true, diff: 28, unlockChar: 'immuno',
    intro: '핵을 빠져나오자 붉은 강물이 몸을 휩쓴다. 경보가 울리고, 면역 세포들이 아군과 적을 가리지 않고 달려든다…',
    theme: {floor: '#2a0a12', floor2: '#340e18', floor3: '#22060e', gran: '#5a1a26', wall: '#5a1424', wall2: '#3a0c18', wallHi: '#a0304a', face: '#6a1a2e', faceDk: '#22060e', bg: '#140308', deep: '#2a0810', fog: 'rgba(90,10,30,'},
    deco: ['dRbc', 'dRbc', 'dFibr', 'dVess', 'dVess', 'dVes'],
    path: [['combat'], ['combat', 'elite'], ['event', 'treasure'], ['combat', 'shop'], ['midboss'], ['elite', 'event'], ['combat', 'treasure'], ['heal', 'shop'], ['elite', 'combat'], ['boss']],
    pool: [['rbc', 5], ['cocc', 3], ['plate', 3], ['neut', 2], ['compl', 2], ['antib', 3], ['tcell', 2], ['clot', 2], ['mast', 1], ['plasma', 1]],
    special: [['macro', 2], ['sepsis', 2]], elites: ['tcell', 'clot', 'compl', 'plasma'],
    midboss: 'boss7', boss: 'boss8'};
  // IMMUNO 해금 · 기술
  const imm = D.CHARS.find(c => c.id === 'immuno');
  Object.assign(imm, {spr: 'immuno', unlockKey: 'immuno', unlock: '챕터 4 「혈액·면역계」에 처음 도착하면 해금', btn: {q: '방패', e: '표지', r: '폭풍'}, skills: {q: '항체 방패', e: '표지 사격', r: '사이토카인 폭풍'},
    desc: '튼튼한 방어 세포. 맞을 때마다 항체 기억이 쌓여 강해지고, 맞받아 반격한다.'});
  D.UPGRADES.push(
    {id: 'ski_q', name: '항체 방패 강화', shape: 'shield', color: '#ff9ac0', desc: '방패 시간 +0.5초, 반사 범위 증가', skill: 'q', only: 'immuno'},
    {id: 'ski_e', name: '표지 사격 강화', shape: 'yshape', color: '#ffe04a', desc: '항체 탄 +2, 표지 피해 증가', skill: 'e', only: 'immuno'},
    {id: 'ski_r', name: '사이토카인 폭풍 강화', shape: 'burst', color: '#ff6a9a', desc: '지속 +2초, 범위 증가', skill: 'r', only: 'immuno'},
  );
  D.EVENTS.push(
    {id: 'donor', title: '헌혈 주머니', text: '혈관 벽에 붉은 주머니가 붙어 있다. 피를 나누면 무언가를 돌려받을 것 같다.', ch: 4,
      opts: [{t: '피를 나눈다 (체력 1 → 변이 소기관 1개)', k: 'apop'}, {t: '주머니를 터뜨린다 (경험치)', k: 'xp'}, {t: '지나간다', k: 'leave'}]},
    {id: 'vaccine', title: '약해진 병원체', text: '힘을 잃은 병원체 조각이 떠다닌다. 기억해 두면 다음엔 더 잘 막을 수 있다.', ch: 4,
      opts: [{t: '기억한다 (최대 체력 +1, 지금 체력 -1)', k: 'seal'}, {t: '흘려보낸다', k: 'leave'}]},
  );
  D.ACH.push(
    {id: 'ch4in', name: '붉은 강', desc: '챕터 4 「혈액·면역계」에 도착'},
    {id: 'mid4', name: '혈관 뚫기', desc: '중간 보스 「혈전 거인」 처치'},
    {id: 'ch4', name: '면역 진정', desc: '챕터 4 최종 보스 「사이토카인 여왕」 처치'},
  );

  // ───────── 적 행동 ─────────
  const AI = BG.ENEMYAI = BG.ENEMYAI || {};
  // 혈류: 흐름에 떠밀리듯 출렁이며 다가온다
  AI.flow = (e, dt, K) => { const c = K.chase(e), w = Math.sin(K.time * 3 + e.uid) * .8; return [c[0] - c[1] * w, c[1] + c[0] * w]; };
  // 삼키기: 겨눈 뒤 크게 덮치고, 덮친 자리에 소화액을 남긴다
  AI.engulf = (e, dt, K) => {
    if (e.st === 'aim') { e.st_t += dt; if (e.st_t > .7) { e.st = 'dash'; e.st_t = 0; e.da = K.toP; K.play('dash'); } return [0, 0]; }
    if (e.st === 'dash') { e.st_t += dt; if (e.st_t > .5 || e.wallHit) { e.st = null; e.t = 3; e.atkT = .4; K.epool(e.x, e.y, 22, 3.5, '#c09060'); K.shake(4); K.burst(e.x, e.y, 14, ['#c09060', '#ffe8c8'], 70); for (let i = 0; i < 8; i++) K.eshot(e.x, e.y, i / 8 * TAU, 55); } return [Math.cos(e.da) * 6, Math.sin(e.da) * 6]; }
    if (e.t <= 0 && K.dP < 170) { e.st = 'aim'; e.st_t = 0; K.tele(e.x, e.y, K.toP, 110, 26, .7); K.play('charge'); }
    return K.chase(e);
  };

  // ───────── 보스 행동 ─────────
  const BA = BG.BOSSAI = BG.BOSSAI || {};
  BA.boss7 = (e, dt, K) => {
    const P2 = e.phase === 2;
    if (!e.pat && e.t <= 0) { e.pat = BG.pick(P2 ? ['slam', 'fibrin', 'roll', 'shard', 'slam', 'fibrin'] : ['slam', 'fibrin', 'roll', 'shard']); e.pt = 0; e.n = 0; }
    if (!e.pat) { const s = P2 ? 26 : 20; return [Math.cos(K.toP) * s, Math.sin(K.toP) * s]; }
    e.pt += dt;
    if (e.pat === 'slam') { // 뛰어올라 플레이어 자리 내려찍기, 충격파 고리
      if (e.n === 0) { e.n = 1; e.tx = K.p.x; e.ty = K.p.y; const pt = K.nearFloor(e.tx, e.ty); e.tx = pt.x; e.ty = pt.y; K.warn(e.tx, e.ty, 30, .9, true); K.play('charge'); }
      if (e.n === 1 && e.pt < .9) { const rem = Math.max(.12, .9 - e.pt); return [(e.tx - e.x) / rem, (e.ty - e.y) / rem]; }
      if (e.n === 1) { e.n = 2; K.shake(9); K.play('boom'); const N = P2 ? 18 : 12; for (let i = 0; i < N; i++) K.eshot(e.x, e.y, i / N * TAU, 70); if (P2) for (let i = 0; i < N; i++) K.eshot(e.x, e.y, (i + .5) / N * TAU, 46); }
      if (e.pt > 1.6) K.endPat(e, 1);
      return [0, 0];
    }
    if (e.pat === 'fibrin') { // 섬유소 그물: 예고선 뒤 격자 레이저
      if (e.n === 0) { e.n = 1; e.lines = []; const c = K.nearFloor(K.p.x, K.p.y), S = 46, M = P2 ? 2 : 1;
        for (let i = -M; i <= M; i++) { e.lines.push([c.x + i * S, c.y - 170, c.x + i * S, c.y + 170]); if (P2 || i === 0) e.lines.push([c.x - 200, c.y + i * S, c.x + 200, c.y + i * S]); }
        for (const L of e.lines) K.teleSeg(L[0], L[1], L[2], L[3], 8, .9); K.play('charge'); }
      if (e.n === 1 && e.pt > .9) { e.n = 2; for (const L of e.lines) K.beamSeg(L[0], L[1], L[2], L[3], 7, .35); K.play('beam'); K.shake(3); }
      if (e.pt > 1.7) K.endPat(e, .9);
      return [0, 0];
    }
    if (e.pat === 'roll') { // 굴러 돌진하며 혈소판 탄을 흘린다
      if (e.n === 0) { e.n = 1; e.da = K.toP; K.tele(e.x, e.y, e.da, 240, 40, .6); K.play('charge'); }
      if (e.pt > .6) { if (e.wallHit || e.pt > 1.8) { K.shake(7); K.play('boom'); K.spawn('plateS', e.x, e.y, .3); K.spawn('plateS', e.x, e.y, .3); K.endPat(e, 1); return [0, 0]; }
        if (((K.time * 60) | 0) % 6 === 0) K.eshot(e.x, e.y, e.da + Math.PI + (Math.random() - .5) * 1.4, 50);
        return [Math.cos(e.da) * 200, Math.sin(e.da) * 200]; }
      return [0, 0];
    }
    if (e.pat === 'shard') { // 응고 조각: 회전하며 부채꼴
      if (e.pt > e.n * .35 && e.n < (P2 ? 6 : 4)) { e.n++; const N = 5, base = K.toP + (e.n % 2 ? .25 : -.25); for (let i = 0; i < N; i++) K.eshot(e.x, e.y, base + (i - 2) * .2, 90, {r: 3}); K.play('enemyShot'); }
      if (e.pt > (P2 ? 2.4 : 1.8)) K.endPat(e, .9);
      return [0, 0];
    }
    return [0, 0];
  };
  BA.boss8 = (e, dt, K) => {
    const P2 = e.phase === 2;
    if (!e.pat && e.t <= 0) { e.pat = BG.pick(P2 ? ['storm', 'fever', 'rain', 'recruit', 'cross', 'storm', 'cross'] : ['storm', 'fever', 'rain', 'recruit']); e.pt = 0; e.n = 0; if (e.pat === 'recruit' && K.count() > 12) e.pat = 'storm'; }
    if (!e.pat) { const s = 16, k = K.dP > 100 ? 1 : -.6; return [Math.cos(K.toP + .6) * s * k, Math.sin(K.toP + .6) * s * k]; }
    e.pt += dt;
    if (e.pat === 'storm') { // 사이토카인 폭풍: 네 갈래 나선
      e.spin = (e.spin || 0) + dt * (P2 ? 2.2 : 1.6);
      if (e.pt > e.n * .08 && e.pt < 3) { e.n++; const arms = P2 ? 5 : 4; for (let k = 0; k < arms; k++) K.eshot(e.x, e.y, e.spin + k * TAU / arms, 74, {r: 3}); if (e.n % 4 === 0) K.play('enemyShot'); }
      if (e.pt > 3.3) K.endPat(e, 1);
      return [0, 0];
    }
    if (e.pat === 'fever') { // 발열 파동: 틈이 있는 고리탄이 연달아
      if (e.pt > e.n * .55 && e.n < (P2 ? 5 : 4)) { e.n++; const N = 28, gap = Math.atan2(K.p.y - e.y, K.p.x - e.x) + (Math.random() - .5) * 1.2; for (let i = 0; i < N; i++) { const a = i / N * TAU; if (Math.abs(BG.angDiff(a, gap)) < .38) continue; K.eshot(e.x, e.y, a, 62, {r: 3}); } K.ring(e.x, e.y, 10, 60, .4, '#ff8a3a', 3); K.play('boom'); }
      if (e.pt > (P2 ? 3.2 : 2.6)) K.endPat(e, .9);
      return [0, 0];
    }
    if (e.pat === 'rain') { // 항체 비: 플레이어 주변에 차례로 낙하
      const N = P2 ? 12 : 8;
      if (e.pt > e.n * .18 && e.n < N) { e.n++; const a = Math.random() * TAU, r = 10 + Math.random() * 60, pt = K.nearFloor(K.p.x + Math.cos(a) * r, K.p.y + Math.sin(a) * r); K.warn(pt.x, pt.y, 16, .8, true); if (e.n === 1) K.play('charge'); }
      if (e.pt > N * .18 + 1) K.endPat(e, .8);
      return [0, 0];
    }
    if (e.pat === 'recruit') { // 면역 세포 소집
      if (e.n === 0) { e.n = 1; K.play('skillR'); const ids = P2 ? ['tcell', 'neut', 'antib', 'tcell'] : ['tcell', 'neut', 'antib']; ids.forEach((id, i) => { const a = i / ids.length * TAU + .4; K.spawn(id, e.x + Math.cos(a) * 50, e.y + Math.sin(a) * 50, .8); }); }
      if (e.pt > 1.4) K.endPat(e, 1.1);
      return [0, 0];
    }
    if (e.pat === 'cross') { // 십자 광선 회전 (2페이즈)
      if (e.n === 0) { e.n = 1; e.ra = K.toP + Math.PI / 4; for (let k = 0; k < 4; k++) K.tele(e.x, e.y, e.ra + k * Math.PI / 2, 260, 10, .8, true); K.play('charge'); }
      if (e.pt > .8) { if (e.n === 1) { e.n = 2; K.play('beam'); } e.ra += .9 * dt; for (let k = 0; k < 4; k++) K.beam(e.x, e.y, e.ra + k * Math.PI / 2, 260, 8, .034); }
      if (e.pt > 3.4) K.endPat(e, 1.2);
      return [0, 0];
    }
    return [0, 0];
  };

  // ───────── IMMUNO 기술 ─────────
  BG.SKILLS = BG.SKILLS || {};
  const MAXS = R => 5 + R.sk.r;
  BG.SKILLS.immuno = {
    cdQ: 7, cdE: 7,
    hud: {q: ['shield', '#ff9ac0'], e: ['yshape', '#ffe04a'], r: ['burst', '#ff6a9a'], rBusy: R => R.stormT > 0},
    // 항체 기억: 맞을 때마다 쌓이는 공격력·연사 보너스
    stat(st, R) { const s = R.imS || 0; st.dmg *= 1 + s * .1; st.rate *= 1 + s * .05; if (R.stormT > 0) st.spd *= 1.15; },
    // Q 항체 방패: 잠깐 무적 + 주변 적 탄을 내 탄으로 되돌려 보낸다
    q(K, lv) {
      const p = K.p, R = K.R, rr = 70 + lv * 12; p.inv = Math.max(p.inv, 1.2 + lv * .5); R.imShield = 1.2 + lv * .5;
      let n = 0; for (const b of K.ebul.live) { if (b.dead) continue; const d = Math.hypot(b.x - p.x, b.y - p.y); if (d > rr) continue; b.dead = true; n++; const a = Math.atan2(b.y - p.y, b.x - p.x); K.bullet({x: b.x, y: b.y, vx: Math.cos(a) * 220, vy: Math.sin(a) * 220, dmg: K.st.dmg * 1.2 * K.st.skill, pierce: 1, life: .8, col: 1}); }
      K.play('shield'); K.ring(p.x, p.y, 6, rr, .35, '#ff9ac0', 3); K.burst(p.x, p.y, 14, ['#ff9ac0', '#ffe04a'], 70);
    },
    // E 표지 사격: 항체 탄 부채꼴 — 맞은 적은 표지가 붙어 받는 피해 증가
    e(K, lv, a) {
      const N = 5 + lv * 2, dm = K.st.dmg * 1.4 * K.st.skill * (1 + lv * .25);
      for (let i = 0; i < N; i++) { const aa = a + (i - (N - 1) / 2) * .13; K.bullet({x: K.p.x, y: K.p.y - 2, vx: Math.cos(aa) * 240, vy: Math.sin(aa) * 240, r: 4, dmg: dm, pierce: 2, life: .9, col: 1, mark: 1}); }
      K.play('skillE'); K.ring(K.p.x, K.p.y, 3, 24, .25, '#ffe04a', 2);
    },
    // R 사이토카인 폭풍: 체력 회복 + 기억 가득 + 주변을 계속 태우는 염증 오라
    r(K, lv) { const R = K.R; R.stormT = 6 + lv * 2; R.imS = MAXS(R); R.imDecay = 12; K.healP(2); K.recalc(); K.play('skillR'); K.shake(5); K.ring(K.p.x, K.p.y, 4, 60, .5, '#ff6a9a', 3); K.burst(K.p.x, K.p.y, 28, ['#ff6a9a', '#ffe04a', '#ffffff'], 100); },
    tick(dt, K) {
      const R = K.R, p = K.p;
      if (R.imShield > 0) { R.imShield -= dt; if (K.rnd() < .5) { const a = K.rnd() * TAU; K.part(p.x + Math.cos(a) * 14, p.y + Math.sin(a) * 14, 0, 0, '#ff9ac0', .25); } }
      if (R.imS > 0) { R.imDecay = (R.imDecay || 12) - dt; if (R.imDecay <= 0) { R.imS--; R.imDecay = 12; K.recalc(); } }
      if (R.stormT > 0) {
        R.stormT -= dt; R.stormTick = (R.stormTick || 0) - dt; const rr = 48 + R.sk.r * 8;
        if (K.rnd() < .6) { const a = K.rnd() * TAU, r = K.rnd() * rr; K.part(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, 0, -24, K.rnd() < .5 ? '#ff6a9a' : '#ffe04a', .4); }
        if (R.stormTick <= 0) { R.stormTick = .4; for (const e of K.enemies) if (!e.dead && Math.hypot(e.x - p.x, e.y - p.y) < rr + e.r) K.hurtEnemy(e, K.st.dmg * .6 * K.st.skill, {noCrit: true, chain: false, status: false, col: '#ff6a9a'}); }
        if (R.stormT <= 0) K.recalc();
      }
    },
    // 맞으면: 기억 +1, 주변으로 반격탄
    onHurt(K, n) {
      const R = K.R, p = K.p; R.imS = Math.min(MAXS(R), (R.imS || 0) + 1); R.imDecay = 12; K.recalc();
      const N = 10 + R.sk.q * 2; for (let i = 0; i < N; i++) { const a = i / N * TAU; K.bullet({x: p.x, y: p.y, vx: Math.cos(a) * 200, vy: Math.sin(a) * 200, dmg: K.st.dmg * 1.1, pierce: 1, life: .6, col: 1}); }
      K.ring(p.x, p.y, 4, 30, .3, '#ff9ac0', 2);
    },
    // 표지가 붙은 적은 받는 피해 +35% (강화 단계마다 +10%)
    dmg(K, e, dmg) { return e.imMark > 0 ? dmg * (1.35 + K.R.sk.e * .1) : dmg; },
  };
  BG.onBulletHit = BG.onBulletHit || [];
  BG.onBulletHit.push((b, e) => { if (b.mark) { e.imMark = 4; if (!e.markFx) { e.markFx = 1; } } });
  // 표지 시간 줄이기 (적 쪽 타이머는 IMMUNO 틱에서 같이 처리)
  const baseTick = BG.SKILLS.immuno.tick;
  BG.SKILLS.immuno.tick = (dt, K) => { baseTick(dt, K); for (const e of K.enemies) if (e.imMark > 0) { e.imMark -= dt; if (K.rnd() < .08) K.part(e.x, e.y - e.r - 2, 0, -10, '#ffe04a', .3); } };
})();
