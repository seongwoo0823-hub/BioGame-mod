/* BIOGENESIS — 챕터 5 「신경계」(마지막 챕터): 스프라이트·몬스터·보스·아이템·시너지·이벤트·NEURO·CHLORO·엔딩
 * ch3.js·ch4.js와 같은 방식. 마지막 보스를 쓰러뜨리면 CHLORO가 해금되고 엔딩이 나온다.
 */
(() => {
  'use strict';
  const BG = window.BG, D = BG.DATA, SPR = BG.SPR, DEF = SPR.DEF, TAU = BG.TAU;
  const E = (x, y, rx, ry) => (x * x) / (rx * rx) + (y * y) / (ry * ry);

  // ───────── 스프라이트 ─────────
  // NEURO: 몸에서 가지돌기가 뻗고 노란 전기가 흐르는 신경 세포
  DEF.neuro = {w: 28, h: 28, anims: {idle: 4, walk: 4, atk: 2, dash: 2, hit: 1}, eyes: {x: 0, y: -2, gap: 3.2, s: 1}, shadow: 9,
    pal: {b: ['#2a2a0a', '#7a6a1a', '#ffe04a', '#fffad0'], d: ['#1a1a3a', '#3a3a8a', '#7a8aff', '#e0e8ff'], z: '#ffffff'},
    fn(x, y, a, f, n) {
      const ph = f / n * TAU; let r = 8.5;
      if (a === 'idle') r += Math.sin(ph) * .4; if (a === 'walk') r += Math.sin(ph) * .6; if (a === 'atk') r += f ? .4 : 1.2; if (a === 'hit') r -= .5;
      const sx = a === 'dash' ? 1.35 : 1, sy = a === 'dash' ? .7 : 1, d = Math.hypot(x / sx, y / sy);
      if (d <= r) { if (Math.abs(Math.sin(Math.atan2(y, x) * 3 + d * .8 - ph * 2)) < .1 && d > 2) return 'z'; return 'b'; }
      // 다섯 갈래 가지돌기
      if (a !== 'dash') for (let k = 0; k < 5; k++) { const ka = k * TAU / 5 - Math.PI / 2 + Math.sin(ph + k) * .12, ca = Math.cos(ka), sa = Math.sin(ka), al = x * ca + y * sa, pe = Math.abs(-x * sa + y * ca); if (al > r - 1 && al < r + 4.5 && pe < 1.3 - (al - r) * .15) return 'd'; }
      return 0;
    }};
  // CHLORO: 엽록체 알갱이가 가득한 초록 세포
  DEF.chloro = {w: 26, h: 26, anims: {idle: 4, walk: 4, atk: 2, dash: 2, hit: 1}, eyes: {x: 0, y: -3, gap: 3.4, s: 1}, shadow: 9,
    pal: {b: ['#143a0a', '#2e7a1a', '#6ac030', '#e0ffc0'], g: ['#0a2a0a', '#1a5a1a', '#3aa03a', '#a0f0a0'], l: '#fff4a0'},
    fn(x, y, a, f, n) {
      const ph = f / n * TAU; let r = 9.8;
      if (a === 'idle') r += Math.sin(ph) * .4; if (a === 'walk') r += Math.sin(ph) * .6; if (a === 'atk') r += f ? .4 : 1.2; if (a === 'hit') r -= .5;
      const sx = a === 'dash' ? 1.3 : 1, sy = a === 'dash' ? .75 : 1, d = Math.hypot(x / sx, y / sy);
      if (d > r) return 0; if (d > r - 1.4) return 'b';
      for (let k = 0; k < 5; k++) { const ka = k * TAU / 5 + ph * .25, cx = Math.cos(ka) * 4.6, cy = Math.sin(ka) * 4.6 + 1; if (E(x - cx, y - cy, 2.4, 1.5) <= 1) return Math.abs(y - cy) < .5 ? 'l' : 'g'; }
      return 'b';
    }};
  DEF.ion = {w: 12, h: 12, anims: {walk: 4}, eyes: {x: 0, y: 0, gap: 1.6, s: 1}, shadow: 4,
    pal: {b: ['#3a3a0a', '#8a8a1a', '#e0e04a', '#ffffc0'], p: '#ffffff'},
    fn(x, y, a, f, n) { const ph = f / n * TAU, d = Math.hypot(x, y); if (d < 3.6 + Math.sin(ph) * .4) return (Math.abs(x) < .6 && Math.abs(y) < 2) || (Math.abs(y) < .6 && Math.abs(x) < 2) ? 'p' : 'b'; return 0; }};
  DEF.glia = {w: 28, h: 28, anims: {walk: 4, atk: 2}, eyes: {x: 0, y: -1, gap: 3, s: 1, angry: true}, shadow: 10,
    pal: {b: ['#0a2a3a', '#1a5a7a', '#4aa0c8', '#c8f0ff']},
    fn(x, y, a, f, n) { const ph = f / n * TAU, an = Math.atan2(y, x), d = Math.hypot(x, y); const r = 6.5 + Math.max(0, Math.cos(an * 6 + ph * .3)) * (5 + (a === 'atk' ? f * 1.5 : 0)); return d <= r ? 'b' : 0; }};
  DEF.synv = {w: 16, h: 16, anims: {walk: 4, fuse: 2}, eyes: {x: 0, y: -1, gap: 2, s: 1}, shadow: 5,
    pal: {b: ['#3a0a3a', '#7a1a7a', '#e04ae0', '#ffd0ff'], d: '#ffe04a'},
    fn(x, y, a, f, n) { const ph = f / n * TAU, r = 5 + (a === 'fuse' ? f * 1.4 : Math.sin(ph) * .4), d = Math.hypot(x, y); if (d > r) return 0; for (let k = 0; k < 4; k++) if (Math.hypot(x - Math.cos(k * 1.57 + ph) * 2.2, y - Math.sin(k * 1.57 + ph) * 2.2) < 1) return 'd'; return 'b'; }};
  DEF.apot = {w: 28, h: 14, anims: {walk: 4}, eyes: {x: 9, y: -1, gap: 2, s: 1, angry: true}, shadow: 5,
    pal: {b: ['#3a2a0a', '#9a7a1a', '#ffd84a', '#ffffff']},
    fn(x, y, a, f, n) { const ph = f / n * TAU, yy = y - (x < 4 ? Math.abs(((x * .5 + ph * 2) % 4) - 2) * 2.2 - 2 : 0); if (x >= 4 && Math.hypot(x - 8, y) < 3.2) return 'b'; return x > -13 && x < 5 && Math.abs(yy) < 1.1 ? 'b' : 0; }};
  DEF.myel = {w: 24, h: 18, anims: {walk: 4}, eyes: {x: 0, y: -1, gap: 2.4, s: 1}, shadow: 7,
    pal: {b: ['#3a3a3a', '#8a8a8a', '#e0e0e0', '#ffffff'], c: ['#3a2a1a', '#7a5a3a', '#c8a070', '#fff0d8']},
    fn(x, y, a, f, n) { const ph = f / n * TAU, e = E(x, y, 9 + Math.sin(ph) * .4, 5.5); if (e > 1) return 0; return (Math.round(x * .5) % 2 === 0) ? 'b' : 'c'; }};
  DEF.myelS = {...DEF.myel, w: 14, h: 12, shadow: 4, eyes: {x: 0, y: 0, gap: 1.6, s: 1}, fn(x, y, a, f, n) { return DEF.myel.fn(x * 1.7, y * 1.7, a, f, n); }};
  DEF.recep = {w: 20, h: 24, anims: {walk: 4, atk: 2}, eyes: {x: 0, y: -5, gap: 2.2, s: 1}, shadow: 7, cy: 14,
    pal: {b: ['#0a3a2a', '#1a7a5a', '#4ae0b0', '#d0fff0'], k: ['#0a1a14', '#142a22', '#1e3c30']},
    fn(x, y, a, f, n) { if (y > 6 && E(x, y - 8, 7.5, 2.6) <= 1) return 'k'; if (y > -4 && y <= 7 && Math.abs(x) < 2) return 'b'; const o = a === 'atk' ? 1 + f : 0; for (const s of [-1, 1]) if (Math.hypot(x - s * (3.5 + o * .5), y + 6) < 3.2) return 'b'; return 0; }};
  DEF.prion = {w: 18, h: 18, anims: {walk: 4}, eyes: {x: 0, y: 0, gap: 2, s: 1, angry: true}, shadow: 6,
    pal: {b: ['#2a0a0a', '#6a1a1a', '#c04a3a', '#ffb0a0']},
    fn(x, y, a, f, n) { const ph = f / n * TAU, an = Math.atan2(y, x) + ph * .5, d = Math.hypot(x, y), r = 4 + (Math.abs(((an / TAU * 6) % 1 + 1) % 1 - .5)) * 6; return d <= r ? 'b' : 0; }};
  DEF.tau = {w: 22, h: 22, anims: {walk: 4, atk: 2}, eyes: {x: 0, y: -1, gap: 2.4, s: 1, angry: true}, shadow: 8,
    pal: {b: ['#1a0a2a', '#4a2a6a', '#9a6ac8', '#ecd8ff'], k: '#0a0414'},
    fn(x, y, a, f, n) { const ph = f / n * TAU; for (let k = 0; k < 3; k++) { const yy = y - Math.sin(x * .6 + ph + k * 2.1) * (3 + k); if (Math.abs(yy) < 1.1 && Math.abs(x) < 8 - k) return k === 1 ? 'k' : 'b'; } return Math.hypot(x, y) < 3.4 + (a === 'atk' ? f : 0) ? 'b' : 0; }};
  DEF.dendr = {w: 26, h: 22, anims: {walk: 4, charge: 2}, eyes: {x: 0, y: 0, gap: 2.4, s: 1, angry: true}, shadow: 8,
    pal: {b: ['#1a1a3a', '#3a3a8a', '#7a8aff', '#e0e8ff'], z: '#ffe04a'},
    fn(x, y, a, f, n) { const ph = f / n * TAU; if (Math.hypot(x, y) < 4.2) return 'z'; const reach = a === 'charge' ? (f ? 12 : 8) : 9 + Math.sin(ph) * 1.2; for (let k = 0; k < 4; k++) { const ka = k * TAU / 4 + .78 + Math.sin(ph + k) * .2, ca = Math.cos(ka), sa = Math.sin(ka), al = x * ca + y * sa, pe = Math.abs(-x * sa + y * ca); if (al > 3 && al < reach && pe < 1.4) return 'b'; if (al > reach - 2 && al < reach + 1 && pe < 2.6 && pe > 1) return 'b'; } return 0; }};
  DEF.microg = {w: 24, h: 22, anims: {walk: 4, atk: 2}, eyes: {x: 0, y: -1, gap: 2.6, s: 1}, shadow: 8,
    pal: {b: ['#2a1a0a', '#6a4a1a', '#c09040', '#fff0c8'], z: '#e0e04a'},
    fn(x, y, a, f, n) { const ph = f / n * TAU, an = Math.atan2(y, x), d = Math.hypot(x, y), r = 6 + Math.max(0, Math.sin(an * 3 + ph)) * 4 + (a === 'atk' ? f : 0); if (d > r) return 0; return d < 2.2 ? 'z' : 'b'; }};
  DEF.plaque = {w: 34, h: 30, anims: {walk: 4, atk: 2}, eyes: {x: 0, y: -2, gap: 4, s: 1, angry: true}, shadow: 12,
    pal: {b: ['#2a2a1a', '#5a5a3a', '#a0a070', '#e8e8c8'], s: ['#3a1a0a', '#7a3a1a', '#c0703a', '#ffd0a0']},
    fn(x, y, a, f, n) { const ph = f / n * TAU, an = Math.atan2(y, x), d = Math.hypot(x, y), r = 12 + Math.sin(an * 5 + ph * .4) * 1.6 + (a === 'atk' ? f : 0); if (d > r) return 0; if (Math.abs(Math.sin(x * .9) * Math.cos(y * .9)) > .85) return 's'; return 'b'; }};
  DEF.nstorm = {w: 30, h: 30, anims: {walk: 4, atk: 2}, eyes: {x: 0, y: 0, gap: 3.2, s: 1, angry: true}, shadow: 11,
    pal: {b: ['#2a2a0a', '#7a7a1a', '#e0e04a', '#ffffff'], d: ['#1a1a3a', '#3a3a8a', '#7a8aff', '#e0e8ff']},
    fn(x, y, a, f, n) { const ph = f / n * TAU, d = Math.hypot(x, y), an = Math.atan2(y, x); if (d < 7 + (a === 'atk' ? f * 2 : 0)) return 'b'; if (d < 13 && Math.abs(Math.sin(an * 4 + d * .7 - ph * 2)) < .22) return 'd'; return 0; }};
  // 중간 보스: 시냅스 교란자
  const b9pal = {b: ['#1a1a3a', '#3a3a8a', '#7a8aff', '#e0e8ff'], z: ['#3a3a0a', '#9a9a1a', '#ffe04a', '#ffffff'], k: ['#0a0a1a', '#141430', '#20204a']};
  const b9fn = (x, y, a, f, n) => {
    const ph = f / n * TAU, d = Math.hypot(x, y), an = Math.atan2(y, x);
    if (d < 14) { if (d > 12.4) return 'k'; if (d < 5) return 'z'; return Math.abs(Math.sin(an * 5 + ph)) < .2 ? 'z' : 'b'; }
    for (let k = 0; k < 6; k++) { const ka = k * TAU / 6 + ph * .2, ca = Math.cos(ka), sa = Math.sin(ka), al = x * ca + y * sa, pe = Math.abs(-x * sa + y * ca) - Math.sin(al * .5 + ph * 2) * 1.5; if (al > 13 && al < 28 && Math.abs(pe) < 1.6 - (al - 13) * .05) return al > 25 ? 'z' : 'b'; }
    return 0;
  };
  DEF.boss9 = {w: 64, h: 64, anims: {walk: 4, atk: 2}, eyes: {x: 0, y: -2, gap: 5, s: 2, angry: true}, shadow: 22, pal: b9pal, fn: b9fn};
  DEF.boss9r = {...DEF.boss9, pal: {...b9pal, b: ['#2a0a2a', '#6a1a6a', '#d04ad0', '#ffd0ff']}};
  // 최종 보스: 망각의 군주 — 기억을 엉키게 해 몸을 멈추려는 퇴행의 덩어리
  const b10pal = {b: ['#140a1e', '#2e1a46', '#5a3a8a', '#b8a0e8'], t: ['#2a0a1a', '#5a1a3a', '#a03a6a', '#f0a0c8'], g: ['#2a2a0a', '#7a7a1a', '#e0e04a', '#ffffd0'], k: '#06030a'};
  const b10fn = (x, y, a, f, n) => {
    const ph = f / n * TAU, d = Math.hypot(x, y), an = Math.atan2(y, x);
    const r = 24 + Math.sin(an * 5 + ph) * 2 + Math.cos(an * 9 - ph * 2) * 1 + (a === 'atk' ? 2 : 0);
    if (d <= r) { if (d < 8) return 'g'; if (d > r - 1.6) return 'k'; if (Math.abs(Math.sin(an * 3 + d * .35 - ph)) < .1 || Math.abs(Math.sin(-an * 4 + d * .3 + ph)) < .08) return 't'; return 'b'; }
    // 엉킨 실타래 촉수
    for (let k = 0; k < 7; k++) { const ka = k * TAU / 7 + ph * .1; for (let s = 0; s < 1; s += .08) { const rr = r + s * 12, aa = ka + Math.sin(s * 6 + ph + k) * .3; if (Math.hypot(x - Math.cos(aa) * rr, y - Math.sin(aa) * rr) < 1.6 * (1 - s) + .6) return k % 2 ? 't' : 'b'; } }
    return 0;
  };
  DEF.boss10 = {w: 80, h: 80, anims: {walk: 4, atk: 2}, eyes: null, bigEye: true, shadow: 30, pal: b10pal, fn: b10fn};
  DEF.boss10r = {...DEF.boss10, pal: {...b10pal, b: ['#1a0606', '#4a0e0e', '#8a1a2a', '#ff8080'], g: ['#2a0a0a', '#8a1a1a', '#ff4a4a', '#ffd0d0']}};
  // 장식
  DEF.dNeur = {w: 24, h: 24, anims: {i: 1}, pal: {b: ['#141430', '#20204a', '#30306a', '#4a4a90']},
    fn(x, y) { if (Math.hypot(x, y) < 3) return 'b'; for (let k = 0; k < 5; k++) { const ka = k * TAU / 5 + .3, ca = Math.cos(ka), sa = Math.sin(ka), al = x * ca + y * sa, pe = Math.abs(-x * sa + y * ca); if (al > 2 && al < 11 && pe < .8) return 'b'; } return 0; }};
  DEF.dSyn = {w: 14, h: 14, anims: {i: 1}, pal: {b: ['#2a2a0a', '#4a4a14', '#6a6a20', '#9a9a3a']}, fn: (x, y) => (Math.hypot(x, y) < 2.2 || Math.abs(Math.hypot(x, y) - 5) < .7 ? 'b' : 0)};
  DEF.dMyel = {w: 26, h: 10, anims: {i: 1}, pal: {b: ['#1a1a22', '#2a2a36', '#3a3a4a', '#5a5a70']}, fn: (x, y) => (E(x, y, 11, 3.5) <= 1 && Math.round(x * .4) % 2 === 0 ? 'b' : 0)};

  // ───────── 음악 ─────────
  BG.Audio.TRACKS.ch5 = {bpm: 124, root: 78, scale: [0, 2, 5, 7, 9, 12], prog: [0, -5, -3, -7], arp: [0, 3, 5, 3, 1, 4, 2, 5], pad: true, perc: 1};

  // ───────── 몬스터 ─────────
  Object.assign(D.ENEMIES, {
    ion: {name: '나트륨 이온 떼', spr: 'ion', hp: 2, spd: 78, dmg: 1, r: 4, ai: 'chase', xp: 1, coin: .1, desc: '전기를 띤 작은 입자. 순식간에 몰려든다.'},
    glia: {name: '성상교세포', spr: 'glia', hp: 14, spd: 16, dmg: 1, r: 11, ai: 'tank', xp: 3, coin: .5, desc: '별 모양 지지 세포. 단단하고 고리탄을 뿜는다.'},
    synv: {name: '시냅스 소포', spr: 'synv', hp: 3, spd: 54, dmg: 1, r: 6, ai: 'exploder', pool: true, xp: 2, coin: .22, desc: '신경 전달 물질을 담은 주머니. 다가와 터진다.'},
    apot: {name: '활동전위 뱀', spr: 'apot', hp: 4, spd: 66, dmg: 1, r: 6, ai: 'zig', xp: 2, coin: .25, desc: '톱니 파형으로 내달리는 전기 신호.'},
    myel: {name: '벗겨진 미엘린', spr: 'myel', hp: 7, spd: 26, dmg: 1, r: 8, ai: 'split', split: 'myelS', splitN: 3, xp: 2, coin: .35, desc: '신경을 감싸던 껍질. 쓰러지면 조각난다.'},
    myelS: {name: '미엘린 조각', spr: 'myelS', hp: 1.8, spd: 50, dmg: 1, r: 4, ai: 'chase', xp: 1, coin: .08, desc: '작은 껍질 조각.'},
    recep: {name: '폭주 수용체', spr: 'recep', hp: 10, spd: 0, dmg: 1, r: 8, ai: 'turret', xp: 3, coin: .45, desc: '신호를 멋대로 증폭해 사방에 쏜다.'},
    prion: {name: '프리온 결정', spr: 'prion', hp: 5, spd: 40, dmg: 1, r: 6, ai: 'blink', xp: 2, coin: .3, desc: '모양을 퍼뜨리는 단백질. 순간이동한다.'},
    tau: {name: '타우 엉킴', spr: 'tau', hp: 5.5, spd: 26, dmg: 1, r: 7, ai: 'ranged2', xp: 2, coin: .35, desc: '엉킨 실타래에서 탄을 뽑아 쏜다.'},
    dendr: {name: '폭주 가지돌기', spr: 'dendr', hp: 7, spd: 40, dmg: 1, r: 8, ai: 'scissor', xp: 3, coin: .4, desc: '전기를 띤 가지로 두 번 연달아 찌른다.'},
    microg: {name: '미세아교 사령', spr: 'microg', hp: 11, spd: 20, dmg: 1, r: 9, ai: 'summoner', spawn: 'ion', xp: 4, coin: .6, desc: '이온 떼를 불러 모은다.'},
    plaque: {name: '아밀로이드 판', spr: 'plaque', hp: 32, spd: 15, dmg: 1, r: 13, ai: 'oxi', split: 'prion', splitN: 4, xp: 8, coin: 1, special: true, desc: '신경을 덮는 단단한 판. 부서지면 프리온 결정이 쏟아진다.'},
    nstorm: {name: '신경 폭주체', spr: 'nstorm', hp: 26, spd: 22, dmg: 1, r: 12, ai: 'pulse', xp: 8, coin: 1, special: true, desc: '멈춰 서서 전기 파동을 내뿜는다.'},
  });
  Object.assign(D.BOSSES, {
    boss9: {name: '시냅스 교란자', sub: '중간 보스', spr: 'boss9', spr2: 'boss9r', hp: 880, r: 22, xp: 80, desc: '신호를 뒤섞는 전기 덩어리. 번개 사슬과 순간 이동을 쓴다.'},
    boss10: {name: '망각의 군주', sub: '최종 보스', spr: 'boss10', spr2: 'boss10r', hp: 1700, r: 28, xp: 200, desc: '기억을 엉키게 해 몸 전체를 멈추려는 퇴행의 덩어리. 모든 것을 걸고 맞서라.'},
  });

  // ───────── 아이템 12종 · 시너지 6종 ─────────
  const P = (id, name, shape, color, r, desc, m, f) => ({id, name, shape, color, r, desc, m: m || {}, f: f || null, ch: 5});
  const NEW = [
    P('axon5', '축삭 돌기', 'tail', '#ffe04a', 1, '사거리 +20%, 탄속 +15%', {range: .2, shotSpd: .15}),
    P('myelin5', '미엘린 피복', 'stack', '#e0e0e0', 2, '이동 +10%, 대시 재사용 -15%', {spd: .1, dash: -.15}),
    P('dopa', '도파민 방울', 'drop', '#ff8ad8', 1, '공격 속도 +18%', {rate: .18}),
    P('sero', '세로토닌 결정', 'hexa', '#7ac0ff', 1, '최대 체력 +1, 회피 +5%', {hp: 1, dodge: .05}),
    P('ach', '아세틸콜린', 'bolt', '#ffd84a', 2, '맞은 적 근처로 전기가 튄다', {dmg: .2}, 'chain'),
    P('nodeR', '랑비에 결절', 'dots', '#7a8aff', 2, '탄 +1, 관통 +1 (공격력 -10%)', {shots: 1, pierce: 1, dmg: -.1}),
    P('gaba', 'GABA 억제', 'wave', '#4ae0b0', 1, '맞은 적이 느려짐', {knock: .2}, 'slow'),
    P('glut', '글루탐산 과잉', 'burst', '#ff6a4a', 2, '공격력 +0.6, 맞으면 체력 1 줄 때 피해 증가', {dmg: .6}, 'rage'),
    P('bdnf', '신경 성장 인자', 'leaf', '#6ac030', 3, '경험치 +25%, 최대 체력 +1', {xp: .25, hp: 1}),
    P('engram', '기억 흔적', 'swirl', '#c8a0ff', 3, '기술 대기 -15%, 기술 피해 +30%', {cdr: .15, skill: .3}),
    P('reflex', '반사궁', 'spike', '#ff9a4a', 2, '치명타 +10%, 치명 피해 +0.4', {crit: .1, critMul: .4}),
    P('cortex', '대뇌 피질', 'chrom', '#ffc8dc', 3, '정예·보스 피해 +40%, 자석 범위 +30%', {magnet: .3}, 'elite'),
  ];
  D.ITEMS.push(...NEW); for (const it of NEW) D.ITEM[it.id] = it;
  D.SYNERGIES.push(
    {id: 'saltat', name: '도약 전도', need: ['axon5', 'myelin5'], desc: '탄속 +25%, 이동 +8%', m: {shotSpd: .25, spd: .08}},
    {id: 'reward', name: '보상 회로', need: ['dopa', 'sero'], desc: '공격 속도 +12%, 최대 체력 +1', m: {rate: .12, hp: 1}},
    {id: 'synfire', name: '시냅스 점화', need: ['ach', 'glut'], desc: '공격력 +0.5, 전기 연쇄 강화', m: {dmg: .5}},
    {id: 'balance', name: '흥분·억제 균형', need: ['gaba', 'reflex'], desc: '치명타 +8%, 회피 +6%', m: {crit: .08, dodge: .06}},
    {id: 'plastic', name: '신경 가소성', need: ['bdnf', 'engram'], desc: '기술 대기 -10%, 경험치 +15%', m: {cdr: .1, xp: .15}},
    {id: 'mind', name: '의식의 불꽃', need: ['cortex', 'nodeR'], desc: '탄 +1, 공격력 +0.4', m: {shots: 1, dmg: .4}},
  );

  // ───────── 챕터 5 정의 ─────────
  D.CHAPTERS[4] = {id: 5, name: '신경계', en: 'NERVOUS SYSTEM', music: 'ch5', ready: true, diff: 40, unlockChar: 'neuro',
    intro: '혈류의 끝에서 번쩍이는 신경 줄기를 만났다. 몸의 모든 신호가 이곳을 지난다 — 그리고 누군가 기억을 지우고 있다…',
    theme: {floor: '#0a0a1e', floor2: '#10102a', floor3: '#070716', gran: '#24245a', wall: '#262060', wall2: '#181444', wallHi: '#6a5ad0', face: '#2e2872', faceDk: '#0c0a24', bg: '#040410', deep: '#100c2a', fog: 'rgba(40,30,110,'},
    deco: ['dNeur', 'dNeur', 'dSyn', 'dSyn', 'dMyel', 'dVes'],
    path: [['combat'], ['combat', 'elite'], ['event', 'treasure'], ['combat', 'shop'], ['midboss'], ['elite', 'event'], ['combat', 'treasure'], ['heal', 'shop'], ['elite', 'combat'], ['boss']],
    pool: [['ion', 5], ['apot', 3], ['synv', 2], ['myel', 3], ['prion', 2], ['tau', 3], ['dendr', 2], ['glia', 2], ['recep', 1], ['microg', 1]],
    special: [['plaque', 2], ['nstorm', 2]], elites: ['dendr', 'glia', 'prion', 'microg'],
    midboss: 'boss9', boss: 'boss10',
    onClear(R, Save, ach) {
      ach('allclear'); Save.data.stats.full = (Save.data.stats.full || 0) + 1;
      if (!Save.data.unlock.chloro) { Save.data.unlock.chloro = true; BG.UI.toast('새 세포 해금: CHLORO', 'syn'); }
      if (R.char && R.char.id) { Save.data.cleared = Save.data.cleared || {}; Save.data.cleared[R.char.id] = true; }
    }};
  // NEURO · CHLORO 해금 · 기술
  const neu = D.CHARS.find(c => c.id === 'neuro');
  Object.assign(neu, {spr: 'neuro', unlockKey: 'neuro', unlock: '챕터 5 「신경계」에 처음 도착하면 해금', btn: {q: '방전', e: '도약', r: '폭주'}, skills: {q: '연쇄 방전', e: '신호 도약', r: '활동전위 폭주'},
    desc: '전기 신호처럼 빠른 세포. 공격이 근처 적에게 튀고, 순간 도약한다.'});
  const chl = D.CHARS.find(c => c.id === 'chloro');
  Object.assign(chl, {spr: 'chloro', unlockKey: 'chloro', unlock: '최종 보스 「망각의 군주」를 쓰러뜨리면 해금', btn: {q: '광합성', e: '씨앗', r: '개화'}, skills: {q: '광합성 폭발', e: '햇빛 씨앗', r: '광선 개화'},
    desc: '빛으로 살아가는 세포. 천천히 체력을 되찾고, 엽록 위성이 대신 싸운다.'});
  D.UPGRADES.push(
    {id: 'skn_q', name: '연쇄 방전 강화', shape: 'bolt', color: '#ffe04a', desc: '튀는 횟수 +2, 피해 증가', skill: 'q', only: 'neuro'},
    {id: 'skn_e', name: '신호 도약 강화', shape: 'tail', color: '#7a8aff', desc: '도약 거리·피해 증가', skill: 'e', only: 'neuro'},
    {id: 'skn_r', name: '활동전위 폭주 강화', shape: 'burst', color: '#ffffff', desc: '지속 +2초, 자동 방전 강화', skill: 'r', only: 'neuro'},
    {id: 'skc_q', name: '광합성 폭발 강화', shape: 'star', color: '#fff4a0', desc: '범위·회복 증가', skill: 'q', only: 'chloro'},
    {id: 'skc_e', name: '햇빛 씨앗 강화', shape: 'leaf', color: '#6ac030', desc: '위성 +1, 씨앗 피해 증가', skill: 'e', only: 'chloro'},
    {id: 'skc_r', name: '광선 개화 강화', shape: 'beam', color: '#e0ffc0', desc: '지속 +2초', skill: 'r', only: 'chloro'},
  );
  D.EVENTS.push(
    {id: 'memory', title: '잃어버린 기억 조각', text: '희미하게 빛나는 기억이 떠다닌다. 붙잡으면 무언가가 떠오를 것 같다.', ch: 5,
      opts: [{t: '기억을 붙잡는다 (체력 1 → 변이 소기관 1개)', k: 'apop'}, {t: '경험으로 바꾼다', k: 'xp'}, {t: '흘려보낸다', k: 'leave'}]},
    {id: 'reflexA', title: '반사 신경 시험대', text: '신호가 번쩍이는 시험대. 견디면 몸이 더 단단해진다.', ch: 5,
      opts: [{t: '견딘다 (최대 체력 +1, 지금 체력 -1)', k: 'seal'}, {t: '돌아간다', k: 'leave'}]},
  );
  D.ACH.push(
    {id: 'ch5in', name: '번쩍이는 길', desc: '챕터 5 「신경계」에 도착'},
    {id: 'mid5', name: '신호 복구', desc: '중간 보스 「시냅스 교란자」 처치'},
    {id: 'ch5', name: '기억의 수호자', desc: '최종 보스 「망각의 군주」 처치'},
    {id: 'allclear', name: '생명의 기원', desc: '모든 챕터를 정화하고 엔딩을 보았다'},
  );

  // ───────── 적 행동 ─────────
  const AI = BG.ENEMYAI = BG.ENEMYAI || {};
  // 파동: 멈춰서 충전한 뒤 전기 고리를 두 번 내뿜는다
  AI.pulse = (e, dt, K) => {
    if (e.st === 'aim') { e.st_t += dt; if (e.st_t > .8 && !e.p1) { e.p1 = 1; for (let i = 0; i < 14; i++) K.eshot(e.x, e.y, i / 14 * TAU, 62); K.ring(e.x, e.y, 6, 40, .3, '#ffe04a', 2); K.play('enemyShot'); } if (e.st_t > 1.2) { e.st = null; e.p1 = 0; e.t = 3; e.atkT = .3; for (let i = 0; i < 14; i++) K.eshot(e.x, e.y, (i + .5) / 14 * TAU, 48); } return [0, 0]; }
    if (e.t <= 0 && K.dP < 200) { e.st = 'aim'; e.st_t = 0; K.play('charge'); }
    return K.chase(e);
  };

  // ───────── 보스 행동 ─────────
  const BA = BG.BOSSAI = BG.BOSSAI || {};
  BA.boss9 = (e, dt, K) => {
    const P2 = e.phase === 2;
    if (!e.pat && e.t <= 0) { e.pat = BG.pick(P2 ? ['arc', 'relay', 'pulse', 'spark', 'arc', 'relay'] : ['arc', 'relay', 'pulse', 'spark']); e.pt = 0; e.n = 0; }
    if (!e.pat) { const s = P2 ? 34 : 26, w = Math.sin(K.time * 2) * .8; return [Math.cos(K.toP + w) * s, Math.sin(K.toP + w) * s]; }
    e.pt += dt;
    if (e.pat === 'arc') { // 번개 사슬: 여러 점을 잇는 예고선 뒤 방전
      if (e.n === 0) { e.n = 1; e.pend = []; const N = P2 ? 5 : 4; let prev = {x: e.x, y: e.y}; for (let i = 0; i < N; i++) { const a = Math.random() * TAU, r = 30 + Math.random() * 60, pt = K.nearFloor(K.p.x + Math.cos(a) * r, K.p.y + Math.sin(a) * r); e.pend.push({a: prev, b: pt, t: .7 + i * .18}); K.teleSeg(prev.x, prev.y, pt.x, pt.y, 8, .7 + i * .18); prev = pt; } K.play('charge'); }
      for (const q of e.pend) { q.t -= dt; if (q.t <= 0 && !q.done) { q.done = true; K.beamSeg(q.a.x, q.a.y, q.b.x, q.b.y, 7, .3); K.play('beam'); K.shake(2); } }
      if (e.pt > 2.2) K.endPat(e, .9);
      return [0, 0];
    }
    if (e.pat === 'relay') { // 신호 중계: 짧은 순간 이동 돌진 3회
      if (e.pt > e.n * .55 && e.n < 3) { e.n++; e.da = K.toP; K.tele(e.x, e.y, e.da, 150, 24, .35); K.play('dash'); }
      const k = e.pt - (e.n - 1) * .55; if (k > .35 && k < .55) { if (((K.time * 60) | 0) % 4 === 0) K.eshot(e.x, e.y, e.da + Math.PI / 2 * (Math.random() < .5 ? 1 : -1), 50); return [Math.cos(e.da) * 300, Math.sin(e.da) * 300]; }
      if (e.pt > 2) { for (let i = 0; i < 12; i++) K.eshot(e.x, e.y, i / 12 * TAU, 64); K.endPat(e, 1); }
      return [0, 0];
    }
    if (e.pat === 'pulse') { // 전위 파동: 빠르게 퍼지는 고리 + 터지는 탄
      if (e.pt > e.n * .5 && e.n < (P2 ? 4 : 3)) { e.n++; const N = 20; for (let i = 0; i < N; i++) K.eshot(e.x, e.y, i / N * TAU + e.n * .15, 70, {r: 3}); K.ring(e.x, e.y, 10, 70, .35, '#ffe04a', 3); K.play('boom'); }
      if (P2 && e.n === 4 && !e.fz) { e.fz = 1; for (let i = 0; i < 4; i++) K.eshot(e.x, e.y, i / 4 * TAU + .4, 60, {r: 5, big: true, fuse: 1.1, fuseN: 8}); }
      if (e.pt > 2.4) { e.fz = 0; K.endPat(e, .9); }
      return [0, 0];
    }
    if (e.pat === 'spark') { // 불꽃 산탄: 플레이어 쪽 넓은 부채꼴 + 이온 소환
      if (e.pt > e.n * .3 && e.n < 4) { e.n++; const N = P2 ? 11 : 8; for (let i = 0; i < N; i++) K.eshot(e.x, e.y, K.toP + (i - (N - 1) / 2) * .14, 80 + Math.random() * 40); K.play('enemyShot'); }
      if (e.n === 2 && !e.sp) { e.sp = 1; for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; K.spawn('ion', e.x + Math.cos(a) * 40, e.y + Math.sin(a) * 40, .6); } }
      if (e.pt > 1.8) { e.sp = 0; K.endPat(e, .9); }
      return [0, 0];
    }
    return [0, 0];
  };
  BA.boss10 = (e, dt, K) => {
    const P2 = e.phase === 2;
    if (!e.pat && e.t <= 0) { e.pat = BG.pick(P2 ? ['tangle', 'web', 'echo', 'erase', 'crown', 'web', 'crown'] : ['tangle', 'web', 'echo', 'erase']); e.pt = 0; e.n = 0; if (e.pat === 'erase' && K.count() > 12) e.pat = 'tangle'; }
    if (!e.pat) { const s = 14, k = K.dP > 110 ? 1 : -.7; return [Math.cos(K.toP - .5) * s * k, Math.sin(K.toP - .5) * s * k]; }
    e.pt += dt;
    if (e.pat === 'tangle') { // 실타래: 반대로 도는 두 나선
      e.spin = (e.spin || 0) + dt * 1.8;
      if (e.pt > e.n * .09 && e.pt < 3.2) { e.n++; for (let k = 0; k < 3; k++) { K.eshot(e.x, e.y, e.spin + k * TAU / 3, 70, {r: 3}); K.eshot(e.x, e.y, -e.spin * 1.3 + k * TAU / 3, 55); } if (e.n % 4 === 0) K.play('enemyShot'); }
      if (e.pt > 3.5) K.endPat(e, 1);
      return [0, 0];
    }
    if (e.pat === 'web') { // 기억 그물: 보스에서 뻗는 예고선 6줄 → 광선
      if (e.n === 0) { e.n = 1; e.ra = K.toP + Math.PI / 6; const arms = P2 ? 8 : 6; e.arms = arms; for (let k = 0; k < arms; k++) K.tele(e.x, e.y, e.ra + k * TAU / arms, 280, 10, .9, true); K.play('charge'); }
      if (e.pt > .9 && e.pt < 1.4) { if (e.n === 1) { e.n = 2; K.play('beam'); K.shake(4); } for (let k = 0; k < e.arms; k++) K.beam(e.x, e.y, e.ra + k * TAU / e.arms, 280, 8, .034); }
      if (e.pt > 1.4 && e.n === 2) { e.n = 3; for (let k = 0; k < e.arms; k++) { const a = e.ra + k * TAU / e.arms + TAU / e.arms / 2; for (let j = 1; j <= 3; j++) K.eshot(e.x, e.y, a, 40 + j * 18); } }
      if (e.pt > 2.2) K.endPat(e, 1);
      return [0, 0];
    }
    if (e.pat === 'echo') { // 메아리: 날아가다 터지는 기억 덩어리
      if (e.pt > e.n * .6 && e.n < (P2 ? 4 : 3)) { e.n++; const N = 3; for (let i = 0; i < N; i++) K.eshot(e.x, e.y, K.toP + (i - 1) * .5, 70, {r: 6, big: true, fuse: .9, fuseN: P2 ? 10 : 8}); K.play('charge'); }
      if (e.pt > 2.6) K.endPat(e, .9);
      return [0, 0];
    }
    if (e.pat === 'erase') { // 망각: 엉킨 세포 소환 + 플레이어 둘레 낙하
      if (e.n === 0) { e.n = 1; K.play('skillR'); const ids = P2 ? ['tau', 'dendr', 'prion', 'synv'] : ['tau', 'prion', 'synv']; ids.forEach((id, i) => { const a = i / ids.length * TAU + .3; K.spawn(id, e.x + Math.cos(a) * 54, e.y + Math.sin(a) * 54, .8); }); }
      if (e.pt > .4 && e.n === 1) { e.n = 2; const N = 8; for (let i = 0; i < N; i++) { const a = i / N * TAU, pt = K.nearFloor(K.p.x + Math.cos(a) * 46, K.p.y + Math.sin(a) * 46); K.warn(pt.x, pt.y, 15, 1, true); } }
      if (e.pt > 1.8) K.endPat(e, 1.1);
      return [0, 0];
    }
    if (e.pat === 'crown') { // 2페이즈: 회전 광선 + 고리탄
      if (e.n === 0) { e.n = 1; e.ra = K.toP; for (let k = 0; k < 3; k++) K.tele(e.x, e.y, e.ra + k * TAU / 3, 280, 10, .8, true); K.play('charge'); }
      if (e.pt > .8) { if (e.n === 1) { e.n = 2; K.play('beam'); } e.ra -= 1.1 * dt; for (let k = 0; k < 3; k++) K.beam(e.x, e.y, e.ra + k * TAU / 3, 280, 8, .034); if (e.pt > e.n * .7 && e.n < 6) { e.n++; for (let i = 0; i < 16; i++) K.eshot(e.x, e.y, i / 16 * TAU, 50); } }
      if (e.pt > 4) K.endPat(e, 1.2);
      return [0, 0];
    }
    return [0, 0];
  };

  // ───────── NEURO 기술 ─────────
  BG.SKILLS = BG.SKILLS || {};
  // 근처 적을 차례로 잇는 번개 사슬
  const chainZap = (K, from, n, dmg, range, col) => {
    const hit = []; let cur = from;
    for (let i = 0; i < n; i++) {
      let best = null, bd = range;
      for (const e of K.enemies) { if (e.dead || e.appear > 0 || hit.includes(e)) continue; const d = Math.hypot(e.x - cur.x, e.y - cur.y); if (d < bd) { bd = d; best = e; } }
      if (!best) break; hit.push(best); K.zap(cur, best); K.hurtEnemy(best, dmg, {nz: true, noCrit: true, chain: false, status: false, col: col || '#ffe04a'}); cur = best;
    }
    return hit.length;
  };
  BG.SKILLS.neuro = {
    cdQ: 5, cdE: 5,
    hud: {q: ['bolt', '#ffe04a'], e: ['tail', '#7a8aff'], r: ['burst', '#ffffff'], rBusy: R => R.neuT > 0},
    stat(st, R) { if (R.neuT > 0) { st.rate *= 1.6; st.spd *= 1.2; } },
    // Q 연쇄 방전: 가까운 적부터 번개가 차례로 튄다
    q(K, lv) {
      const n = chainZap(K, K.p, 5 + lv * 2, K.st.dmg * 2.2 * K.st.skill * (1 + lv * .3), 130);
      K.play('skillQ'); K.ring(K.p.x, K.p.y, 4, 36, .3, '#ffe04a', 2); K.burst(K.p.x, K.p.y, 14, ['#ffe04a', '#ffffff'], 80); if (!n) K.shake(2);
    },
    // E 신호 도약: 겨눈 쪽으로 순간 이동, 지나간 길의 적에게 피해
    e(K, lv, a) {
      const p = K.p, L = 80 + lv * 20, ca = Math.cos(a), sa = Math.sin(a); let d = 0;
      while (d < L && !K.solid(p.x + ca * (d + 8), p.y + sa * (d + 8))) d += 4;
      const x0 = p.x, y0 = p.y, x1 = p.x + ca * d, y1 = p.y + sa * d, dm = K.st.dmg * 2 * K.st.skill * (1 + lv * .35);
      for (const e of K.enemies) { if (e.dead || e.appear > 0) continue; const px = e.x - x0, py = e.y - y0, al = px * ca + py * sa, pe = Math.abs(-px * sa + py * ca); if (al > -6 && al < d + 6 && pe < e.r + 10) K.hurtEnemy(e, dm, {nz: true, col: '#7a8aff'}); }
      p.x = x1; p.y = y1; p.inv = Math.max(p.inv, .35);
      K.zap({x: x0, y: y0}, {x: x1, y: y1}); K.zap({x: x0, y: y0 + 3}, {x: x1, y: y1 - 3});
      for (let i = 0; i < 10; i++) { const q = i / 10; K.part(x0 + (x1 - x0) * q, y0 + (y1 - y0) * q, 0, 0, '#7a8aff', .35, 2); }
      K.play('dash'); K.ring(x1, y1, 3, 26, .25, '#7a8aff', 2);
    },
    // R 활동전위 폭주: 빠른 연사·이동 + 주기적 자동 방전
    r(K, lv) { const R = K.R; R.neuT = 6 + lv * 2; R.neuZ = 0; K.recalc(); K.play('skillR'); K.shake(4); K.ring(K.p.x, K.p.y, 4, 56, .45, '#ffffff', 3); K.burst(K.p.x, K.p.y, 26, ['#ffe04a', '#ffffff', '#7a8aff'], 100); },
    tick(dt, K) {
      const R = K.R; if (!(R.neuT > 0)) return;
      R.neuT -= dt; R.neuZ = (R.neuZ || 0) - dt;
      if (K.rnd() < .4) K.part(K.p.x + (K.rnd() - .5) * 16, K.p.y + (K.rnd() - .5) * 16, 0, 0, '#ffe04a', .2);
      if (R.neuZ <= 0) { R.neuZ = .5; chainZap(K, K.p, 2 + R.sk.r, K.st.dmg * 1.2 * K.st.skill, 110); }
      if (R.neuT <= 0) K.recalc();
    },
    // 기본 공격이 22% 확률로 근처 적에게 튄다
    dmg(K, e, dmg, o) { if (!o.nz && K.rnd() < .22) { const hit = [e]; let best = null, bd = 70; for (const t of K.enemies) { if (t === e || t.dead || t.appear > 0) continue; const d = Math.hypot(t.x - e.x, t.y - e.y); if (d < bd) { bd = d; best = t; } } if (best) { K.zap(e, best); K.hurtEnemy(best, dmg * .6, {nz: true, noCrit: true, chain: false, status: false, col: '#ffe04a'}); } } return dmg; },
  };

  // ───────── CHLORO 기술 ─────────
  const satN = R => 1 + R.sk.e + (R.bloomT > 0 ? 2 : 0);
  BG.SKILLS.chloro = {
    cdQ: 8, cdE: 7,
    hud: {q: ['star', '#fff4a0'], e: ['leaf', '#6ac030'], r: ['beam', '#e0ffc0'], rBusy: R => R.bloomT > 0},
    stat(st, R) { if (R.bloomT > 0) { st.rate *= 1.3; st.dmg *= 1.15; } },
    // Q 광합성 폭발: 체력 1 회복 + 주변 빛 폭발
    q(K, lv) {
      const r = 56 + lv * 12; K.healP(1 + (lv >= 2 ? 1 : 0)); K.explodeAt(K.p.x, K.p.y, r, K.st.dmg * 2.4 * K.st.skill * (1 + lv * .3), '#fff4a0');
      for (const b of K.ebul.live) if (!b.dead && !b.big && Math.hypot(b.x - K.p.x, b.y - K.p.y) < r * .8) b.dead = true;
      K.play('skillQ'); K.ring(K.p.x, K.p.y, 6, r, .4, '#fff4a0', 3);
    },
    // E 햇빛 씨앗: 겨눈 곳에 빛 웅덩이 — 적은 타고, 그 안의 나는 천천히 회복
    e(K, lv, a) {
      const p = K.p; let d = 0; const ca = Math.cos(a), sa = Math.sin(a); while (d < 70 && !K.solid(p.x + ca * (d + 6), p.y + sa * (d + 6))) d += 4;
      const x = p.x + ca * d, y = p.y + sa * d, r = 30 + lv * 6; K.pool(x, y, r, 5 + lv, K.st.dmg * 1.6 * K.st.skill * (1 + lv * .3), '#9dff6a');
      K.R.sunSeed = {x, y, r, t: 5 + lv, h: 0}; K.play('skillE'); K.ring(x, y, 3, r, .3, '#9dff6a', 2); K.burst(x, y, 12, ['#9dff6a', '#fff4a0'], 60);
    },
    // R 광선 개화: 위성 +2, 연사·공격력 상승, 체력 2 회복
    r(K, lv) { const R = K.R; R.bloomT = 6 + lv * 2; K.healP(2); K.recalc(); K.play('skillR'); K.ring(K.p.x, K.p.y, 4, 56, .5, '#e0ffc0', 3); K.burst(K.p.x, K.p.y, 26, ['#6ac030', '#fff4a0', '#ffffff'], 90); },
    tick(dt, K) {
      const R = K.R, p = K.p;
      // 광합성: 20초마다 체력 1
      R.photo = (R.photo || 0) + dt; if (R.photo >= 20) { R.photo = 0; K.healP(1); }
      if (R.bloomT > 0) { R.bloomT -= dt; if (R.bloomT <= 0) K.recalc(); }
      if (R.sunSeed) { const s = R.sunSeed; s.t -= dt; s.h += dt; if (s.h >= 2.5 && Math.hypot(p.x - s.x, p.y - s.y) < s.r) { s.h = 0; K.healP(1); } if (s.t <= 0) R.sunSeed = null; }
      // 엽록 위성: 플레이어 둘레를 돌며 가까운 적을 쏜다
      const n = satN(R); R.sats = R.sats || [];
      while (R.sats.length < n) R.sats.push({ft: K.rnd()}); if (R.sats.length > n) R.sats.length = n;
      R.satA = (R.satA || 0) + dt * 1.6;
      R.sats.forEach((s, i) => {
        const a = R.satA + i * TAU / n; s.x = p.x + Math.cos(a) * 22; s.y = p.y - 4 + Math.sin(a) * 14;
        s.ft -= dt; if (s.ft > 0) return;
        const t = K.nearestEnemy(s.x, s.y, 150); if (!t) { s.ft = .2; return; }
        s.ft = R.bloomT > 0 ? .4 : .85; const aa = Math.atan2(t.y - s.y, t.x - s.x);
        K.bullet({x: s.x, y: s.y, vx: Math.cos(aa) * 210, vy: Math.sin(aa) * 210, r: 2.5, dmg: K.st.dmg * .7 * K.st.skill, pierce: 0, life: .8, src: 'pet', col: 0});
      });
    },
    draw(ctx, R, t) {
      for (const s of (R.sats || [])) { if (s.x == null) continue; const x = Math.round(s.x), y = Math.round(s.y + Math.sin(t * 4 + s.ft) * 1);
        ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(x - 3, y + 8, 6, 2);
        ctx.fillStyle = '#1a5a1a'; ctx.fillRect(x - 3, y - 2, 6, 4); ctx.fillRect(x - 2, y - 3, 4, 6);
        ctx.fillStyle = '#6ac030'; ctx.fillRect(x - 2, y - 2, 4, 4); ctx.fillStyle = '#fff4a0'; ctx.fillRect(x - 1, y - 1, 2, 1); }
      if (R.sunSeed) { const s = R.sunSeed; ctx.globalAlpha = .25 + .15 * Math.sin(t * 6); ctx.strokeStyle = '#fff4a0'; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
    },
  };
})();
