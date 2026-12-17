/* BIOGENESIS — 챕터 2 「미토콘드리아」: 스프라이트·몬스터·보스·아이템·시너지·위험 지형·MITO 캐릭터
 * 데이터 주도: 이 파일은 data.js와 sprites.js에 내용을 '추가'만 하고, 행동은 BG.ENEMYAI / BG.BOSSAI에 등록한다.
 */
(() => {
  'use strict';
  const BG = window.BG, D = BG.DATA, SPR = BG.SPR, DEF = SPR.DEF, TAU = BG.TAU;
  const E = (x, y, rx, ry) => (x * x) / (rx * rx) + (y * y) / (ry * ry);
  const rot = (x, y, a) => [x * Math.cos(a) + y * Math.sin(a), -x * Math.sin(a) + y * Math.cos(a)];

  // ───────── 스프라이트 ─────────
  // MITO: 콩 모양 세포 + 안쪽 크리스테 주름
  DEF.mito = {w: 28, h: 22, anims: {idle: 4, walk: 4, atk: 2, dash: 2, hit: 1}, eyes: {x: 0, y: -2, gap: 3.5, s: 1}, shadow: 10,
    pal: {b: ['#6a2410', '#b84a22', '#f08a48', '#ffd8b0'], c: ['#5a1a0a', '#8a2a14', '#c04a28'], m: '#ffe0a0', g: '#fff4a0'},
    fn(x, y, a, f, n) {
      const ph = f / n * TAU; let rx = 11, ry = 7.5;
      if (a === 'idle') { rx += Math.sin(ph) * .4; ry -= Math.sin(ph) * .4; }
      if (a === 'walk') { rx += Math.sin(ph) * .9; ry -= Math.sin(ph) * .8; }
      if (a === 'atk') { rx += f ? .4 : 1.2; ry += f ? .4 : 1; }
      if (a === 'dash') { rx = 13; ry = 5.5; }
      if (a === 'hit') { rx = 11.5; ry = 7; }
      const bend = y + x * x * .02; // 살짝 휜 콩
      const e = E(x, bend, rx, ry);
      if (e > 1) return 0;
      if (e > .78) return 'b';
      // 크리스테 주름: 세로 물결
      const w = Math.sin((x + Math.sin(bend * .8 + ph) * 1.2) * .95);
      if (Math.abs(w) < .22) return 'c';
      if ((Math.round(x) === 6 && Math.round(y) === 1) || (Math.round(x) === -5 && Math.round(y) === -1)) return 'g';
      return 'b';
    }};
  DEF.ros = {w: 16, h: 16, anims: {walk: 4}, eyes: {x: 0, y: -.5, gap: 1.8, s: 1, angry: true}, shadow: 5,
    pal: {b: ['#6a1a0a', '#d0401a', '#ffa03a', '#fff0a0'], c: '#fff8d0'},
    fn(x, y, a, f, n) { const ph = f / n * TAU, d = Math.hypot(x, y), an = Math.atan2(y, x); if (d < 1.2) return 'c'; return d <= 3.6 + Math.pow(Math.max(0, Math.cos(an * 5 + ph)), 3) * 3 ? 'b' : 0; }};
  DEF.pump = {w: 26, h: 28, anims: {walk: 4, atk: 2}, eyes: {x: 0, y: -4, gap: 3, s: 1, angry: true}, shadow: 10,
    pal: {b: ['#2a1640', '#4e2a70', '#7a4aa8', '#c8a8f0'], c: ['#5a1a10', '#d06a2a', '#ffb060', '#fff0c0'], k: ['#140a22', '#2a1a40', '#4a3468']},
    fn(x, y, a, f, n) {
      const ph = f / n * TAU, sq = a === 'atk' ? (f ? 1 : -1) : Math.sin(ph) * .5;
      const ax = Math.abs(x), ay = Math.abs(y + sq * .5);
      if (ax > 9 || ay > 10.5) return 0; if (ax > 6.5 && ay > 8) { if ((ax - 6.5) ** 2 + (ay - 8) ** 2 > 6.5) return 0; }
      if (ay > 9) return 'k';
      if (ax < 2.2) return 'c';
      if (Math.round(y) % 4 === 0 && ax > 3) return 'k';
      return 'b';
    }};
  DEF.perox = {w: 22, h: 22, anims: {walk: 4, fuse: 2}, eyes: {x: 0, y: -1, gap: 2.5, s: 1}, shadow: 7,
    pal: {b: ['#6a2a08', '#c86a18', '#ffb040', '#fff0b0'], u: '#ffe8a0', r: '#ff3a1a'},
    fn(x, y, a, f, n) {
      const ph = f / n * TAU, r = 6.5 + (a === 'fuse' ? f * 1.2 : Math.sin(ph) * .5);
      for (const [bx, by, br] of [[-4, -4, 2.2], [5, -3, 1.8], [3, 5, 2]]) if (Math.hypot(x - bx, y - by) < br + (a === 'fuse' ? f : 0) * .5) return 'u';
      const d = Math.hypot(x, y); if (d > r) return 0; if (a === 'fuse' && f && d < 2.5) return 'r'; return 'b';
    }};
  DEF.ecar = {w: 24, h: 24, anims: {walk: 4, atk: 2}, eyes: {x: 0, y: -.5, gap: 2, s: 1}, shadow: 7,
    pal: {b: ['#0e2a5a', '#2a5ab0', '#5aa0ff', '#d0e8ff'], e: '#fff8a0', o: '#2a3a6a'},
    fn(x, y, a, f, n) {
      const ph = f / n * TAU, d = Math.hypot(x, y);
      if (d <= 5) return 'b';
      for (let k = 0; k < 3; k++) { const an = ph + k * TAU / 3 + (a === 'atk' ? .5 : 0), ex = Math.cos(an) * 8.5, ey = Math.sin(an) * 8.5 * .7; if (Math.hypot(x - ex, y - ey) < 1.8) return 'e'; }
      if (Math.abs(E(x, y, 8.5, 6) - 1) < .1 && (Math.round(Math.atan2(y, x) * 4) % 2 === 0)) return 'o';
      return 0;
    }};
  DEF.cytk = {w: 24, h: 24, anims: {walk: 4, charge: 2}, eyes: {x: 0, y: -3, gap: 2.5, s: 1, angry: true}, shadow: 8,
    pal: {b: ['#3a1a10', '#7a3a1a', '#c0703a', '#ffd0a0'], h: ['#5a0a1a', '#b01a3a', '#ff4a6a', '#ffc0c8'], f: '#ffe060', a: ['#1a0a08', '#3a1a10', '#5a3020']},
    fn(x, y, a, f, n) {
      const ph = f / n * TAU, s = 8 + (a === 'charge' ? (f ? .8 : -.4) : Math.sin(ph) * .3);
      const h = Math.max(Math.abs(x) * .87 + Math.abs(y) * .5, Math.abs(y));
      if (h > s) return 0; if (h > s - 1.6) return 'a';
      const d = Math.hypot(x, y - 1.5); if (d < 1.1) return 'f'; if (d < 3.6) return 'h'; return 'b';
    }};
  DEF.thief = {w: 22, h: 18, anims: {walk: 4}, eyes: {x: 1, y: -1, gap: 2, s: 1}, shadow: 6,
    pal: {b: ['#1a3a1a', '#2a7a3a', '#5ac06a', '#c8ffc0'], s: ['#3a2410', '#7a5020', '#c09040', '#f0d8a0'], k: '#ffe070'},
    fn(x, y, a, f, n) {
      const ph = f / n * TAU, bob = Math.sin(ph) * .6;
      if (Math.hypot(x + 5.5, y - 1 - bob) < 3.4) return Math.hypot(x + 5.5, y - .5 - bob) < 1 ? 'k' : 's';
      if (E(x - 1.5, y + bob * .3, 6, 5.2) <= 1) return 'b';
      if (y > 4.5 && y < 6.5 && (Math.abs(x - 3 - Math.sin(ph) * 1.5) < 1 || Math.abs(x + 0 + Math.sin(ph) * 1.5) < 1)) return 'b';
      return 0;
    }};
  DEF.ucp = {w: 22, h: 24, anims: {walk: 4}, eyes: {x: 0, y: 0, gap: 2.5, s: 1}, shadow: 8, cy: 13,
    pal: {b: ['#5a0a10', '#c0201a', '#ff6a2a', '#ffe08a'], f: '#ffb03a', g: '#fff4a0'},
    fn(x, y, a, f, n) {
      const ph = f / n * TAU, d = Math.hypot(x, y);
      if (d <= 7) return d < 2.5 && ((f % 2) === 0) ? 'g' : 'b';
      if (y < -5 && y > -12) { for (let k = -1; k <= 1; k++) { const fx = k * 3.5 + Math.sin(y * .8 + ph + k) * 1.2; if (Math.abs(x - fx) < 1.1 - (-5 - y) * .08) return 'f'; } }
      return 0;
    }};
  DEF.mtring = {w: 26, h: 26, anims: {walk: 4, atk: 2}, eyes: {x: 0, y: 0, gap: 2, s: 1}, shadow: 9,
    pal: {b: ['#3a0a3a', '#7a1a6a', '#c04aa8', '#ffc0f0'], g: '#7affd0', y: '#ffe070', c: ['#1a0a20', '#2a1430', '#3a2040']},
    fn(x, y, a, f, n) {
      const ph = f / n * TAU, d = Math.hypot(x, y), an = Math.atan2(y, x) + ph * .25;
      const R1 = 4.5, R2 = 9 + (a === 'atk' ? f * .8 : 0);
      if (d < R1 - .5) return d < 3 ? 'c' : 0;
      if (d >= R1 && d <= R2) { const k = Math.floor((an + Math.PI) / TAU * 14); if (d > R2 - 1.6) return k % 3 === 0 ? 'g' : k % 3 === 1 ? 'y' : 'b'; return 'b'; }
      return 0;
    }};
  DEF.crista = {w: 22, h: 28, anims: {walk: 4, atk: 2}, eyes: {x: 0, y: -8, gap: 2, s: 1, angry: true}, shadow: 9, cy: 16,
    pal: {b: ['#4a1a10', '#963a1e', '#e0743a', '#ffcfa0'], k: ['#2a0e08', '#5a2410', '#8a3a1a'], t: '#ffe070'},
    fn(x, y, a, f, n) {
      const ph = f / n * TAU;
      if (y > 6 && E(x, y - 8.5, 8.5, 3) <= 1) return 'k';
      if (y > -12 && y <= 7) { const off = Math.sin(y * .45 + ph) * 2 * ((7 - y) / 19); const w = 3.4 - (7 - y) * .06; if (Math.abs(x - off) < w) return 'b'; }
      const tipR = a === 'atk' ? 4.2 + f : 3.6; if (Math.hypot(x - Math.sin(ph) * .8, y + 12) < tipR) return Math.hypot(x, y + 12) < 1.4 ? 't' : 'b';
      return 0;
    }};
  DEF.oxi = {w: 34, h: 34, anims: {walk: 4, atk: 2}, eyes: {x: 0, y: -2, gap: 4, s: 1, angry: true}, shadow: 12,
    pal: {b: ['#2a0608', '#5a0e14', '#9a1e24', '#ff6a5a'], p: ['#3a0a08', '#8a1a10', '#ff5a2a'], v: '#ffd060'},
    fn(x, y, a, f, n) {
      const ph = f / n * TAU, d = Math.hypot(x, y), an = Math.atan2(y, x), r = 10.5 + (a === 'atk' ? f : Math.sin(ph) * .5);
      if (d <= r) { if (Math.abs(Math.sin(an * 4 + d * .6 + ph)) < .09 && d > 4) return 'v'; return 'b'; }
      if (d <= r + Math.pow(Math.max(0, Math.cos(an * 7 + ph * .5)), 5) * 5) return 'p';
      return 0;
    }};
  DEF.fusion = {w: 34, h: 22, anims: {walk: 4, atk: 2}, eyes: {x: 0, y: -2, gap: 5, s: 1}, shadow: 11,
    pal: {b: ['#5a2410', '#b05a22', '#ffa050', '#ffe0b8'], c: '#6a2a14', g: '#9ff3ff'},
    fn(x, y, a, f, n) {
      const ph = f / n * TAU, sep = 5 + Math.sin(ph) * 1.2 + (a === 'atk' ? 2.5 : 0);
      const l = E(x + sep, y, 8, 6) <= 1, r = E(x - sep, y, 8, 6) <= 1;
      if (!l && !r) return 0;
      if (Math.abs(x) < 1.2 && Math.abs(y) < 4) return 'g';
      if (Math.abs(Math.sin((x + sep * Math.sign(x)) * 1.1)) < .2 && Math.abs(y) < 3.5) return 'c';
      return 'b';
    }};
  // 중간 보스: ATP 합성 효소 거인(회전자)
  const b3pal = {b: ['#2a1040', '#4a2470', '#7a4ab0', '#d0b0ff'], p: ['#4a1a08', '#a84a1a', '#ff9a3a', '#ffe0a0'], k: ['#140a20', '#2a1a40', '#4a3a70'], g: '#ffe070'};
  const b3fn = (x, y, a, f, n) => {
    const ph = f / n * TAU / 3, d = Math.hypot(x, y);
    if (d <= 13) return d > 11.2 ? 'k' : 'b';
    if (d >= 30 && d <= 32.5) return (Math.round(Math.atan2(y, x) * 8) % 2 === 0) ? 'k' : 0;
    for (let k = 0; k < 3; k++) {
      const an = ph + k * TAU / 3; const [rx, ry] = rot(x, y, an);
      if (E(rx - 21, ry, 9.5 + (a === 'atk' ? 1 : 0), 5.2) <= 1) return Math.hypot(rx - 22, ry) < 1.6 ? 'g' : 'p';
      if (rx > 10 && rx < 13 && Math.abs(ry) < 1.6) return 'k';
    }
    return 0;
  };
  DEF.boss3 = {w: 70, h: 70, anims: {walk: 4, atk: 2}, eyes: {x: 0, y: -2, gap: 5, s: 2, angry: true}, shadow: 26, pal: b3pal, fn: b3fn};
  DEF.boss3r = {...DEF.boss3, pal: {...b3pal, b: ['#3a0a14', '#7a1a2a', '#c03a4a', '#ffb0b8'], p: ['#5a0a08', '#c02a1a', '#ff6a3a', '#fff0a0']}};
  // 챕터 2 최종 보스: 아포토시스 코어
  const b4pal = {b: ['#3a0e0a', '#7a2414', '#c4502a', '#ffb888'], m: ['#1e0606', '#4a1208', '#7a2410'], c: ['#2a0806', '#5a1408', '#8a2410'], v: '#ffe04a'};
  const b4fn = (x, y, a, f, n) => {
    const ph = f / n * TAU, bend = y + x * x * .006, rx = 34 + (a === 'atk' ? 1.5 : Math.sin(ph) * .6), ry = 21 + (a === 'atk' ? 1.5 : -Math.sin(ph) * .5);
    const e = E(x, bend, rx, ry); if (e > 1) return 0;
    if (e > .82) return 'm';
    if (E(x, bend, 12, 9) <= 1) return 'c';
    const w = Math.sin((x + Math.sin(bend * .3 + ph) * 3) * .38); if (Math.abs(w) < .12) return 'c';
    if (Math.abs(Math.sin(x * .7 + bend * 1.3)) < .05 && e > .3) return 'v';
    return 'b';
  };
  DEF.boss4 = {w: 84, h: 60, cy: 30, anims: {walk: 4, atk: 2}, eyes: null, bigEye: true, shadow: 32, pal: b4pal, fn: b4fn};
  DEF.boss4r = {...DEF.boss4, pal: {...b4pal, b: ['#2a0610', '#600e22', '#b02a3a', '#ff8a90'], v: '#ffffff'}};
  // 장식·지형
  DEF.dCrist = {w: 30, h: 14, anims: {i: 1}, pal: {b: ['#3a1208', '#6a2410', '#a8441e', '#e08850']},
    fn(x, y) { for (let k = 0; k < 2; k++) { const yy = y - 3 + k * 6 + Math.sin(x * .5) * 1.5; if (Math.abs(yy) < 1.1 && Math.abs(x) < 13 - k * 2) return 'b'; } return 0; }};
  DEF.dATP = {w: 12, h: 18, anims: {i: 1}, pal: {b: ['#2a1640', '#4e2a70', '#7a4aa8', '#c8a8f0'], h: ['#5a1a08', '#c05a20', '#ffa040', '#ffe0a0']},
    fn(x, y) { if (Math.hypot(x, y + 4) < 4.2) return 'h'; if (Math.abs(x) < 1.2 && y > -1 && y < 6) return 'b'; if (y >= 5 && y < 7.5 && Math.abs(x) < 4) return 'b'; return 0; }};
  DEF.dGran = {w: 10, h: 10, anims: {i: 1}, pal: {b: ['#5a3010', '#a06a2a', '#e0b060', '#fff0c0']}, fn: (x, y) => (Math.hypot(x, y) < 2.4 || Math.hypot(x - 3, y + 2) < 1.4 ? 'b' : 0)};
  DEF.vent = {w: 22, h: 14, anims: {idle: 1, warn: 2, fire: 2}, pal: {k: ['#140606', '#2a0e0a', '#4a1a10', '#6a2a18'], r: ['#6a1a08', '#c04a10', '#ff9a2a', '#fff0a0'], w: '#ffe060'},
    fn(x, y, a, f) { const e = E(x, y, 9.5, 5.5); if (e > 1) return 0; if (e > .55) return 'k'; if (a === 'idle') return E(x, y, 4, 2.2) <= 1 ? 'r' : 'k'; if (a === 'warn') return f ? 'w' : 'r'; return 'r'; }};

  // ───────── 소리: 챕터 2 음악 ─────────
  BG.Audio.TRACKS.ch2 = {bpm: 104, root: 87, scale: [0, 3, 5, 7, 10, 12], prog: [0, -2, -4, -5], arp: [0, 4, 2, 5, 1, 4, 3, 5], pad: true, perc: 1};

  // ───────── 몬스터 ─────────
  Object.assign(D.ENEMIES, {
    ros: {name: '활성산소', spr: 'ros', hp: 1.6, spd: 62, dmg: 1, r: 5, ai: 'zig', xp: 1, coin: .15, desc: '전자를 빼앗긴 불안정한 분자. 지그재그로 튀어 다닌다.'},
    pump: {name: '양성자 펌프 골렘', spr: 'pump', hp: 9, spd: 18, dmg: 1, r: 10, ai: 'tank', xp: 3, coin: .5, desc: '느리지만 단단하다. 땅을 굴러 양성자 고리를 뿜는다.'},
    perox: {name: '과산화 덩어리', spr: 'perox', hp: 2.2, spd: 46, dmg: 1, r: 7, ai: 'exploder', pool: true, xp: 1, coin: .25, desc: '터지면서 뜨거운 웅덩이를 남긴다.'},
    ecar: {name: '전자 운반체', spr: 'ecar', hp: 4.5, spd: 26, dmg: 1, r: 7, ai: 'ranged2', xp: 2, coin: .35, desc: '궤도를 도는 전자를 하나씩 던진다.'},
    cytk: {name: '시토크롬 기사', spr: 'cytk', hp: 6, spd: 32, dmg: 1, r: 8, ai: 'charger', xp: 2, coin: .4, desc: '헴 심장을 품은 기사. 더 멀리, 더 빠르게 돌진한다.', chargeSpd: 5.4},
    thief: {name: 'ATP 도둑', spr: 'thief', hp: 3, spd: 58, dmg: 0, r: 6, ai: 'thief', xp: 2, coin: 0, desc: '단백질을 훔쳐 달아난다. 잡으면 훔친 것을 두 배로 돌려준다.'},
    ucp: {name: '열 발생 세포', spr: 'ucp', hp: 5, spd: 30, dmg: 1, r: 7, ai: 'burner', xp: 2, coin: .35, desc: '지나간 자리에 열이 남는다. 뒤를 쫓지 말 것.'},
    mtring: {name: '변이 mtDNA 고리', spr: 'mtring', hp: 10, spd: 14, dmg: 1, r: 9, ai: 'summoner', spawn: 'ros', xp: 4, coin: .6, desc: '돌연변이 유전체 고리. 활성산소를 계속 만들어 낸다.'},
    crista: {name: '크리스테 촉수', spr: 'crista', hp: 7, spd: 0, dmg: 1, r: 8, ai: 'turret', xp: 3, coin: .45, desc: '바닥에 뿌리내린 막 주름. 사방으로 탄을 흩뿌린다.'},
    oxi: {name: '산화 스트레스 덩어리', spr: 'oxi', hp: 22, spd: 18, dmg: 1, r: 12, ai: 'oxi', split: 'ros', splitN: 4, xp: 6, coin: .9, special: true, desc: '쓰러지면 활성산소 네 마리로 흩어진다.'},
    fusion: {name: '미토 융합체', spr: 'fusion', hp: 18, spd: 22, dmg: 1, r: 11, ai: 'blink', xp: 6, coin: .9, special: true, desc: '막을 녹여 순간이동한 뒤 원형 탄을 터뜨린다.'},
  });
  Object.assign(D.BOSSES, {
    boss3: {name: 'ATP 합성 효소 거인', sub: '중간 보스', spr: 'boss3', spr2: 'boss3r', hp: 380, r: 24, xp: 45, desc: '거대한 회전자. 회전 광선, 양성자 비, 회전 돌진을 쓴다.'},
    boss4: {name: '아포토시스 코어', sub: '챕터 2 최종 보스', spr: 'boss4', spr2: 'boss4r', hp: 720, r: 28, xp: 90, desc: '세포 자살 신호를 퍼뜨리는 폭주 미토콘드리아. 전자 사슬과 막전위 붕괴를 일으킨다.'},
  });

  // ───────── 아이템 12종 · 시너지 6종 ─────────
  const P = (id, name, shape, color, r, desc, m, f) => ({id, name, shape, color, r, desc, m: m || {}, f: f || null, ch: 2});
  const NEW = [
    P('cristae', '크리스테 주름', 'stack', '#e0743a', 1, '공격력 +0.4, 사거리 -5%', {dmg: .4, range: -.05}),
    P('ucp1', '짝풀림 단백질', 'spike', '#ff6a2a', 1, '맞은 적이 불타 지속 피해', {}, 'burn'),
    P('cytc', '시토크롬 c', 'chrom', '#ff4a6a', 2, '전류 연쇄 확률 +15%, 전류 피해 +50%', {}, 'chainUp'),
    P('coq10', '코엔자임 Q10', 'hexa', '#ffb040', 1, '탄속 +20%, 공격력 +0.2', {shotSpd: .2, dmg: .2}),
    P('nadh', 'NADH', 'bolt', '#9ff3ff', 2, '기술 재사용 대기 -18%', {cdr: .18}),
    P('fadh', 'FADH₂', 'drop', '#c8ff7a', 1, '최대 체력 +1, 경험치 +10%', {hp: 1, xp: .1}),
    P('creatine', '크레아틴 인산', 'pump', '#ffe070', 2, '대시 직후 첫 공격 피해 ×3', {}, 'creatine'),
    P('krebs', '시트르산 회로', 'swirl', '#ffa050', 1, '적 8마리 처치마다 단백질 +1', {}, 'krebs'),
    P('sod', '초과산화물 제거 효소', 'shield', '#7affd0', 2, '열 웅덩이·분출구 피해 무시, 피해 무시 +5%', {dodge: .05}, 'sod'),
    P('mtdna', '미토콘드리아 DNA', 'helix', '#c04aa8', 1, '레벨업 다시 뽑기 +2', {}, 'reroll2'),
    P('thermo', '열 생산 조직', 'burst', '#ff3a1a', 2, '몸 주변 적이 계속 불탄다', {}, 'aura'),
    P('mfusion', '미토 융합 단백질', 'split', '#ffa050', 2, '분신 지속 +4초, 유사 분열 충전 +25%', {charge: .25}, 'cloneUp'),
  ];
  D.ITEMS.push(...NEW); for (const it of NEW) D.ITEM[it.id] = it;
  D.SYNERGIES.push(
    {id: 'etc', name: '전자 전달계', need: ['cytc', 'coq10'], desc: '전류가 세 번 튀고 맞은 적을 불태운다', m: {}},
    {id: 'tca', name: '크렙스 회로 가동', need: ['krebs', 'nadh'], desc: '기술 대기 -10%, 처치당 단백질 확률 +', m: {cdr: .1}},
    {id: 'heat', name: '비떨림 열 발생', need: ['ucp1', 'thermo'], desc: '불꽃 피해 2배, 열 오라 범위 확대', m: {}},
    {id: 'antiox', name: '항산화 방어', need: ['sod', 'histone'], desc: '최대 체력 +2', m: {hp: 2}},
    {id: 'overload', name: 'ATP 과부하', need: ['creatine', 'atp'], desc: '공격 속도 +25%, 대시 재사용 -15%', m: {rate: .25, dash: -.15}},
    {id: 'network', name: '미토 네트워크', need: ['mfusion', 'mitosis'], desc: '분신이 두 명 생긴다', m: {}},
  );

  // ───────── 챕터 2 정의 ─────────
  D.CHAPTERS[1] = {id: 2, name: '미토콘드리아', en: 'MITOCHONDRIA', music: 'ch2', ready: true, vents: true, diff: 9,
    theme: {floor: '#24100c', floor2: '#2e1610', floor3: '#1c0c08', gran: '#5a2a14', wall: '#6a2a16', wall2: '#4a1c0e', wallHi: '#b05a2a', face: '#7a3418', faceDk: '#2a0c06', bg: '#0e0605', deep: '#2a0e08', fog: 'rgba(60,20,0,'},
    deco: ['dCrist', 'dCrist', 'dATP', 'dGran', 'dGran', 'dVes'],
    path: [['combat'], ['combat', 'elite'], ['event', 'shop'], ['combat', 'elite'], ['midboss'], ['treasure', 'combat'], ['elite', 'event'], ['heal', 'shop'], ['combat', 'elite'], ['boss']],
    pool: [['ros', 5], ['perox', 3], ['ecar', 3], ['cytk', 3], ['ucp', 2], ['pump', 2], ['thief', 1], ['crista', 2]],
    special: [['oxi', 2], ['fusion', 2], ['mtring', 1]], elites: ['cytk', 'pump', 'ecar', 'ucp'],
    midboss: 'boss3', boss: 'boss4'};
  // MITO 해금
  const mito = D.CHARS.find(c => c.id === 'mito');
  Object.assign(mito, {spr: 'mito', unlockKey: 'mito', unlock: '챕터 2 「미토콘드리아」에 처음 도착하면 해금', skills: {q: '에너지 폭발', e: '열 방출', r: 'ATP 과부하'},
    desc: '에너지 공장 출신. 공격력이 높고, 짧은 거리에서 불꽃을 뿜는다.'});
  D.UPGRADES.push(
    {id: 'skm_q', name: '에너지 폭발 강화', shape: 'burst', color: '#ffb040', desc: '탄 +4, 피해 +30%', skill: 'q', only: 'mito'},
    {id: 'skm_e', name: '열 방출 강화', shape: 'spike', color: '#ff6a2a', desc: '불꽃 사거리 +20%, 화상 강화', skill: 'e', only: 'mito'},
    {id: 'skm_r', name: 'ATP 과부하 강화', shape: 'pump', color: '#ffe070', desc: '지속 +2초, 관통 +1', skill: 'r', only: 'mito'},
  );
  for (const u of D.UPGRADES) if (['sk_q', 'sk_e', 'sk_r'].includes(u.id)) u.only = 'cell01';
  D.EVENTS.push(
    {id: 'leak', title: '양성자 누출', text: '막 사이로 양성자가 새어 나온다. 이 흐름을 몸에 받아들이면 빨라지지만 막이 상한다.', ch: 2,
      opts: [{t: '흐름을 받아들인다 (공격 속도 +20%, 최대 체력 -1)', k: 'leak'}, {t: '틈을 막는다 (최대 체력 +1)', k: 'seal'}]},
    {id: 'apop', title: '세포 자살 신호', text: '시토크롬 c가 흘러나와 「죽어라」라고 속삭인다. 신호를 역이용할 수 있을까?', ch: 2,
      opts: [{t: '신호를 삼킨다 (체력 1 잃고 시너지 재료 아이템 획득)', k: 'apop'}, {t: '신호를 무시한다', k: 'leave'}]},
  );
  D.ACH.push(
    {id: 'ch2in', name: '에너지 공장 입장', desc: '챕터 2 「미토콘드리아」에 도착'},
    {id: 'mid2', name: '회전자 정지', desc: '중간 보스 「ATP 합성 효소 거인」 처치'},
    {id: 'ch2', name: '세포 자살 저지', desc: '챕터 2 최종 보스 「아포토시스 코어」 처치'},
    {id: 'thief', name: '도둑 잡기', desc: 'ATP 도둑을 처치해 단백질을 되찾음'},
    {id: 'mitoWin', name: '불꽃 세포', desc: 'MITO로 챕터 1 최종 보스 처치'},
  );

  // ───────── 적 행동 ─────────
  const AI = BG.ENEMYAI = BG.ENEMYAI || {};
  // 지그재그 추적
  AI.zig = (e, dt, K) => { const c = K.chase(e); const s = Math.sin(K.time * 9 + e.uid * 1.7) * .9; return [c[0] - c[1] * s, c[1] + c[0] * s]; };
  // 느린 탱크: 주기적으로 고리탄
  AI.tank = (e, dt, K) => {
    if (e.t <= 0) { e.t = 3.6; e.atkT = .4; if (K.dP < 170) { const N = e.elite ? 12 : 8; for (let i = 0; i < N; i++) K.eshot(e.x, e.y, i / N * TAU + e.uid, 58); K.play('enemyShot'); K.shake(1.5); } }
    return e.atkT > 0 ? [0, 0] : K.chase(e);
  };
  // 원거리(한 발씩 빠르게)
  AI.ranged2 = (e, dt, K) => {
    let m = K.dP > 120 || !K.los(e) ? K.chase(e) : K.dP < 70 ? [-K.dx / K.dP, -K.dy / K.dP] : [-K.dy / K.dP * .6, K.dx / K.dP * .6];
    if (e.t <= 0 && K.dP < 170 && K.los(e)) { e.t = 1.4; e.atkT = .25; K.eshot(e.x, e.y, K.toP, 105 + (e.elite ? 15 : 0), {r: 3}); K.play('enemyShot'); }
    return m;
  };
  // 도둑: 플레이어에게 닿으면 단백질을 훔쳐 달아남
  AI.thief = (e, dt, K) => {
    if (!e.stolen) {
      if (K.dP < e.r + 8) { const n = Math.min(K.R.coins, 3 + Math.floor(K.R.chi * 2)); e.stolen = Math.max(1, n); K.R.coins -= n; K.toast('ATP 도둑이 단백질 ' + n + '개를 훔쳤다!', 'warn'); K.play('deny'); e.spd *= 1.15; e.t = 9; }
      return K.chase(e);
    }
    if (e.t <= 0) { e.dead = true; K.burst(e.x, e.y, 10, '#5ac06a'); K.toast('도둑이 달아났다…', 'warn'); }
    return [-K.dx / (K.dP || 1), -K.dy / (K.dP || 1)];
  };
  // 열 자국
  AI.burner = (e, dt, K) => { e.trailT = (e.trailT || 0) - dt; if (e.trailT <= 0) { e.trailT = .35; K.epool(e.x, e.y + 3, 8, 3, '#ff6a2a'); } return K.chase(e); };
  // 고정 포탑
  AI.turret = (e, dt, K) => {
    if (e.t <= 0 && K.dP < 190) { e.t = 2.6; e.atkT = .35; e.rot = (e.rot || 0) + .35; const N = e.elite ? 10 : 6; for (let i = 0; i < N; i++) K.eshot(e.x, e.y - 10, e.rot + i / N * TAU, 62); K.play('enemyShot'); }
    return [0, 0];
  };
  // 산화 덩어리: 느린 추적 + 조준 3연발
  AI.oxi = (e, dt, K) => { if (e.t <= 0 && K.los(e)) { e.t = 2.8; e.atkT = .4; e.n3 = 3; } if (e.n3 > 0 && e.atkT < .4 - (3 - e.n3) * .12) { e.n3--; K.eshot(e.x, e.y, K.toP + (Math.random() - .5) * .2, 90, {r: 4, big: true}); K.play('enemyShot'); } return K.chase(e); };
  // 순간이동 융합체
  AI.blink = (e, dt, K) => {
    if (e.st === 'fade') { if (e.st_t > .5) { const a = Math.random() * TAU, pt = K.nearFloor(K.p.x + Math.cos(a) * 60, K.p.y + Math.sin(a) * 60); e.x = pt.x; e.y = pt.y; e.st = 'appear'; e.st_t = 0; K.burst(e.x, e.y, 12, '#9ff3ff'); } return [0, 0]; }
    if (e.st === 'appear') { if (e.st_t > .6) { const N = e.elite ? 16 : 12; for (let i = 0; i < N; i++) K.eshot(e.x, e.y, i / N * TAU, 70); K.play('boom'); e.st = 'move'; e.st_t = 0; e.t = 3.5; e.atkT = .3; } return [0, 0]; }
    if (e.t <= 0) { e.st = 'fade'; e.st_t = 0; K.burst(e.x, e.y, 12, '#ffa050'); K.play('portal'); }
    return K.chase(e);
  };

  // ───────── 보스 행동 ─────────
  const BA = BG.BOSSAI = BG.BOSSAI || {};
  BA.boss3 = (e, dt, K) => {
    const P2 = e.phase === 2;
    if (!e.pat && e.t <= 0) { e.pat = BG.pick(P2 ? ['rotor', 'rain', 'spin', 'rotor', 'burst', 'rain'] : ['rotor', 'rain', 'spin', 'burst']); e.pt = 0; e.n = 0; }
    if (!e.pat) { const s = P2 ? 30 : 22; return [Math.cos(K.toP) * s, Math.sin(K.toP) * s]; }
    e.pt += dt;
    if (e.pat === 'rotor') {
      const arms = P2 ? 5 : 3, spd = (P2 ? 1.05 : .8) * (e.dir || 1);
      if (e.n === 0) { e.n = 1; e.dir = Math.random() < .5 ? -1 : 1; e.ra = K.toP + Math.PI / arms; for (let k = 0; k < arms; k++) K.tele(e.x, e.y, e.ra + k * TAU / arms, 260, 10, .9, true); K.play('charge'); }
      if (e.pt > .9) { if (e.n === 1) { e.n = 2; K.play('beam'); } e.ra += spd * dt; for (let k = 0; k < arms; k++) K.beam(e.x, e.y, e.ra + k * TAU / arms, 260, 8, .034); }
      if (e.pt > (P2 ? 4.4 : 3.8)) K.endPat(e, 1);
      return [0, 0];
    }
    if (e.pat === 'rain') {
      const N = P2 ? 10 : 7;
      if (e.pt > e.n * .22 && e.n < N) { e.n++; const tx = K.p.x + (Math.random() - .5) * 90, ty = K.p.y + (Math.random() - .5) * 70; K.warn(tx, ty, 16, .9, true); if (e.n === 1) K.play('charge'); }
      if (e.pt > N * .22 + 1.2) K.endPat(e, .9);
      return [0, 0];
    }
    if (e.pat === 'spin') {
      if (e.n === 0) { e.n = 1; e.sa = K.toP; e.bounces = P2 ? 4 : 3; K.play('charge'); K.tele(e.x, e.y, e.sa, 200, 30, .6); }
      if (e.pt > .6) {
        const sp = P2 ? 210 : 180; if (e.wallHit) { e.bounces--; K.shake(6); K.play('boom'); for (let i = 0; i < 8; i++) K.eshot(e.x, e.y, i / 8 * TAU, 60); e.sa = K.toP + (Math.random() - .5) * .6; }
        if (e.bounces <= 0 || e.pt > 4) { K.endPat(e, 1.2); return [0, 0]; }
        if (((K.time * 60) | 0) % 6 === 0) K.eshot(e.x, e.y, e.sa + Math.PI + (Math.random() - .5), 40);
        return [Math.cos(e.sa) * sp, Math.sin(e.sa) * sp];
      }
      return [0, 0];
    }
    if (e.pat === 'burst') { if (e.pt > e.n * .35 && e.n < 3) { const N = P2 ? 22 : 16; for (let i = 0; i < N; i++) K.eshot(e.x, e.y, i / N * TAU + e.n * .14, 66 + e.n * 6); K.play('enemyShot'); e.n++; } if (e.pt > 1.3) K.endPat(e, 1); return [0, 0]; }
    return [0, 0];
  };
  BA.boss4 = (e, dt, K) => {
    const P2 = e.phase === 2;
    if (!e.pat && e.t <= 0) { e.pat = BG.pick(P2 ? ['chain', 'collapse', 'flare', 'ros', 'chain', 'collapse'] : ['chain', 'collapse', 'flare', 'ros']); e.pt = 0; e.n = 0; if (e.pat === 'ros' && K.count() > 12) e.pat = 'flare'; }
    if (!e.pat) { const s = 16; return [Math.cos(K.toP) * s * (K.dP > 80 ? 1 : -.6), Math.sin(K.toP) * s * (K.dP > 80 ? 1 : -.6)]; }
    e.pt += dt;
    if (e.pat === 'chain') {
      // 전자 마디들을 예고한 뒤 차례로 번개 광선으로 잇는다
      if (e.n === 0) {
        e.n = 1; const N = P2 ? 6 : 4; e.nodes = [{x: e.x, y: e.y}];
        for (let i = 0; i < N; i++) { const pt = K.nearFloor(K.p.x + (Math.random() - .5) * 170, K.p.y + (Math.random() - .5) * 120); e.nodes.push(pt); K.warn(pt.x, pt.y, 6, 1.0 + i * .25, false); }
        K.play('charge');
      }
      const idx = Math.floor((e.pt - .9) / .25);
      if (idx >= 0 && idx < e.nodes.length - 1 && idx >= e.n - 1) {
        e.n = idx + 2; const a = e.nodes[idx], b = e.nodes[idx + 1];
        K.teleSeg(a.x, a.y, b.x, b.y, 8, .35);
        e.pend = e.pend || []; e.pend.push({a, b, t: .35});
      }
      if (e.pend) { for (const q of e.pend) { q.t -= dt; if (q.t <= 0 && !q.done) { q.done = true; K.beamSeg(q.a.x, q.a.y, q.b.x, q.b.y, 7, .4); K.play('beam'); K.shake(3); } } }
      if (e.pt > .9 + e.nodes.length * .25 + 1) { e.pend = null; K.endPat(e, .9); }
      return [0, 0];
    }
    if (e.pat === 'collapse') {
      // 막전위 붕괴: 플레이어 둘레의 원에서 탄이 안쪽으로 조여 온다(틈 있음)
      if (e.n < (P2 ? 2 : 1) && e.pt > e.n * 1.4) {
        e.n++; const N = 30, R0 = 150, gap = Math.random() * TAU;
        for (let i = 0; i < N; i++) { const a = i / N * TAU; if (Math.abs(BG.angDiff(a, gap)) < .42) continue; K.eshot(K.p.x + Math.cos(a) * R0, K.p.y + Math.sin(a) * R0, a + Math.PI, 48, {r: 3, life: 3.4, ghost: true}); }
        K.play('charge');
      }
      if (e.pt > (P2 ? 4.2 : 3)) K.endPat(e, .8);
      return [0, 0];
    }
    if (e.pat === 'flare') {
      // 큰 탄이 날아가다 터져 작은 탄으로 흩어진다
      if (e.pt > e.n * .55 && e.n < (P2 ? 4 : 3)) { e.n++; K.eshot(e.x, e.y, K.toP + (Math.random() - .5) * .5, 80, {r: 5, big: true, fuse: .9, fuseN: P2 ? 12 : 9}); K.play('enemyShot'); }
      if (e.pt > 2.6) K.endPat(e, .8);
      return [0, 0];
    }
    if (e.pat === 'ros') {
      e.spin = (e.spin || 0) + dt * 2.2;
      if (e.pt > e.n * .1 && e.pt < 2.4) { e.n++; for (let k = 0; k < (P2 ? 3 : 2); k++) K.eshot(e.x, e.y, e.spin + k * TAU / (P2 ? 3 : 2), 70); if (e.n % 3 === 0) K.play('enemyShot'); }
      if (!e.spawned) { e.spawned = true; for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; K.spawn('ros', e.x + Math.cos(a) * 46, e.y + Math.sin(a) * 46, .7); } }
      if (e.pt > 2.8) { e.spawned = false; K.endPat(e, 1); }
      return [0, 0];
    }
    return [0, 0];
  };
})();
