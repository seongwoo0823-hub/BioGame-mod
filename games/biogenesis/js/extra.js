/* BIOGENESIS — 추가 콘텐츠: 보스 10종(챕터마다 다른 중간·최종 보스 후보) · 아이템 34종 · 시너지 18종
 * 보스는 같은 공격 패턴 모음(PAT)을 조합해 만든다. 달리기마다 챕터의 보스 후보 중 하나가 무작위로 나온다.
 * 아이템의 새 효과는 BG.ITEMFX(game.js의 아이템 효과 확장 장치)로 동작한다.
 */
(() => {
  'use strict';
  const BG = window.BG, D = BG.DATA, SPR = BG.SPR, DEF = SPR.DEF, TAU = BG.TAU;
  const E = (x, y, rx, ry) => (x * x) / (rx * rx) + (y * y) / (ry * ry);
  const rot = (x, y, a) => [x * Math.cos(a) + y * Math.sin(a), -x * Math.sin(a) + y * Math.cos(a)];
  const segD = (px, py, ax, ay, bx, by) => { const vx = bx - ax, vy = by - ay, l = vx * vx + vy * vy || 1; let t = ((px - ax) * vx + (py - ay) * vy) / l; t = Math.max(0, Math.min(1, t)); return Math.hypot(px - ax - vx * t, py - ay - vy * t); };

  // ═════════ 보스 스프라이트 10종 ═════════
  const boss = (id, w, pal, fn, o = {}) => { DEF[id] = Object.assign({w, h: w, anims: {walk: 4, atk: 2}, shadow: Math.round(w * .36), pal, fn}, o); };
  const red = (pal, b) => Object.assign({}, pal, {b});
  // 1) 리소좀 폭식자 — 산성 소포가 출렁이는 커다란 주머니와 입
  const p11 = {b: ['#0e2a12', '#1e6a2a', '#4ac05a', '#c8ffd0'], v: ['#3a3a0a', '#8a8a1a', '#e0e04a', '#ffffc8'], k: '#0a0606', t: '#ff6a8a'};
  boss('boss11', 64, p11, (x, y, a, f, n) => {
    const ph = f / n * TAU, an = Math.atan2(y, x), d = Math.hypot(x, y), r = 21 + Math.sin(an * 4 + ph) * 1.8;
    if (d > r) return 0; const open = a === 'atk' ? 3 + f * 2 : 2 + Math.sin(ph) * .8;
    if (E(x, y - 8, 9, open) <= 1) return E(x, y - 8 - open + 1.5, 4, 1.3) <= 1 ? 't' : 'k';
    for (let k = 0; k < 6; k++) { const ka = k * 1.05 + ph * .2, cx = Math.cos(ka) * 12, cy = Math.sin(ka) * 9 - 4; if (Math.hypot(x - cx, y - cy) < 2.6 + (k % 2)) return 'v'; }
    return 'b';
  }, {eyes: {x: 0, y: -8, gap: 6, s: 2, angry: true}});
  DEF.boss11r = {...DEF.boss11, pal: red(p11, ['#2a1a0a', '#6a4a1a', '#c09a3a', '#fff0c0'])};
  // 2) 세포 골격 거미 — 미세소관 다리 8개
  const p12 = {b: ['#1a1a3a', '#3a3a7a', '#7a7ad0', '#e0e0ff'], l: ['#2a2a2a', '#5a5a6a', '#a0a0b8', '#f0f0ff'], c: '#ff4ab0'};
  boss('boss12', 72, p12, (x, y, a, f, n) => {
    const ph = f / n * TAU, d = Math.hypot(x, y);
    if (d < 12 + (a === 'atk' ? 1 : 0)) return d < 4 ? 'c' : 'b';
    if (E(x, y + 15, 7, 6) <= 1) return 'b';
    for (let k = 0; k < 8; k++) { const side = k < 4 ? -1 : 1, i = k % 4, ka = (side < 0 ? Math.PI : 0) + (i - 1.5) * .45 * side, lift = Math.sin(ph + k * 1.3) * 3;
      const kx = Math.cos(ka) * 22, ky = Math.sin(ka) * 18 - 8 + lift, fx = Math.cos(ka) * 33, fy = Math.sin(ka) * 26 + 6;
      if (segD(x, y, 0, 0, kx, ky) < 1.6 || segD(x, y, kx, ky, fx, fy) < 1.3) return 'l'; }
    return 0;
  }, {eyes: {x: 0, y: -2, gap: 4, s: 2, angry: true}});
  DEF.boss12r = {...DEF.boss12, pal: red(p12, ['#3a0a1a', '#7a1a3a', '#d04a7a', '#ffc8dc'])};
  // 3) 산화 용광로 — 불꽃이 솟는 단단한 화로
  const p13 = {b: ['#2a1a0a', '#5a3a1a', '#9a6a3a', '#e8c8a0'], f: ['#5a0a00', '#c03a0a', '#ff8a2a', '#fff0a0'], k: '#140a04', g: '#ffe04a'};
  boss('boss13', 64, p13, (x, y, a, f, n) => {
    const ph = f / n * TAU, ax = Math.abs(x);
    if (y > -6 && y < 20 && ax < 18 - Math.max(0, y - 14) * 1.2) { if (Math.abs(y - 6) < 3 && ax < 10) return Math.sin(x + ph * 2) > 0 ? 'g' : 'k'; if (ax > 15 || y > 17) return 'k'; return 'b'; }
    const fy = y + 6, hgt = 12 + Math.sin(x * .5 + ph * 2) * 3 + (a === "atk" ? 3 : 0);
    if (fy <= 0 && -fy < hgt && ax < 15 * (1 + fy / hgt)) return -fy < hgt * .4 ? 'f' : 'f';
    return 0;
  }, {eyes: {x: 0, y: 4, gap: 6, s: 2, angry: true}, cy: 38});
  DEF.boss13r = {...DEF.boss13, pal: red(p13, ['#2a0a1a', '#5a1a3a', '#9a3a6a', '#ffb0d0'])};
  // 4) 크렙스 회전륜 — 바퀴살 8개가 도는 대사 바퀴
  const p14 = {b: ['#3a2a0a', '#8a6a1a', '#e0b84a', '#fff4c8'], s: ['#3a1a0a', '#8a3a1a', '#e07a3a', '#ffd8b0'], h: '#ffffff', k: '#1a1004'};
  boss('boss14', 72, p14, (x, y, a, f, n) => {
    const ph = f / n * TAU / 4 + (a === 'atk' ? f * .3 : 0), d = Math.hypot(x, y), an = Math.atan2(y, x) - ph;
    if (d > 30) return 0; if (d > 26) return (Math.round(an * 8 / TAU * 2) % 2) ? 'b' : 'k';
    if (d > 23) return 'b';
    if (d < 7) return d < 3.5 ? 'h' : 's';
    for (let k = 0; k < 8; k++) if (Math.abs(BG.angDiff(an, k * TAU / 8)) * d < 1.6) return 's';
    return 0;
  }, {eyes: null, bigEye: true});
  DEF.boss14r = {...DEF.boss14, pal: red(p14, ['#3a0a0a', '#8a1a1a', '#e04a3a', '#ffc8b8'])};
  // 5) 전이 인자 뱀 — 똬리를 튼 유전자 뱀
  const p15 = {b: ['#0e2a2a', '#1a6a6a', '#4ac0c0', '#d0ffff'], s: ['#2a0a3a', '#6a1a8a', '#c04ae0', '#f0c8ff'], k: '#020a0a'};
  boss('boss15', 68, p15, (x, y, a, f, n) => {
    const ph = f / n * TAU;
    for (let i = 0; i <= 44; i++) { const t = i / 44, an = t * TAU * 1.6 + ph * .3, rr = 6 + t * 20, cx = Math.cos(an) * rr, cy = Math.sin(an) * rr * .8, w = 3 + t * 2.5;
      if (Math.hypot(x - cx, y - cy) < w) return i === 44 ? (Math.hypot(x - cx, y - cy) < 2 ? 'k' : 'b') : (i % 4 < 1 ? 's' : 'b'); }
    return 0;
  }, {eyes: {x: 14, y: 10, gap: 3, s: 1, angry: true}});
  DEF.boss15r = {...DEF.boss15, pal: red(p15, ['#2a0a1a', '#6a1a3a', '#e04a6a', '#ffc0d0'])};
  // 6) 캡시드 군주 — 정이십면체 바이러스 껍질과 가시
  const p16 = {b: ['#1a0a2a', '#3a1a5a', '#7a4ab0', '#e0c8ff'], e: ['#0a0614', '#1e1230', '#2e1c48'], s: ['#3a3a0a', '#8a8a1a', '#e0e04a', '#ffffd0'], c: '#ff4a6a'};
  boss('boss16', 76, p16, (x, y, a, f, n) => {
    const ph = f / n * TAU, an = Math.atan2(y, x), d = Math.hypot(x, y), R = 24 + (a === 'atk' ? 1.5 : 0);
    const m = ((an % (Math.PI / 3)) + Math.PI / 3) % (Math.PI / 3), hx = R * Math.cos(Math.PI / 6) / Math.cos(m - Math.PI / 6);
    if (d <= hx) { if (d < 6) return 'c'; if (d > hx - 1.4) return 'e'; for (let k = 0; k < 6; k++) { const ka = k * TAU / 6; if (Math.abs(BG.angDiff(an, ka)) * d < .9) return 'e'; } if (Math.abs(d - hx * .55) < .8) return 'e'; return 'b'; }
    for (let k = 0; k < 6; k++) { const ka = k * TAU / 6, L = R + 8 + Math.sin(ph + k) * 2; if (Math.abs(BG.angDiff(an, ka)) * d < 1.4 && d < L) return 's'; if (Math.hypot(x - Math.cos(ka) * L, y - Math.sin(ka) * L) < 2.6) return 's'; }
    return 0;
  }, {eyes: null, bigEye: true});
  DEF.boss16r = {...DEF.boss16, pal: red(p16, ['#2a0606', '#600e1a', '#b02a3a', '#ff9aa0'])};
  // 7) 말라리아 원충 — 초승달 모양 기생 원생생물
  const p17 = {b: ['#2a0a2a', '#6a1a5a', '#c04aa0', '#ffc8f0'], n: ['#0a1a3a', '#1a3a7a', '#4a7ae0', '#c8dcff'], k: '#140410'};
  boss('boss17', 68, p17, (x, y, a, f, n) => {
    const ph = f / n * TAU, sq = a === 'atk' ? f * 2 : Math.sin(ph) * 1.2;
    const o = E(x, y + 2, 28 + sq, 18 - sq * .5) <= 1, i = E(x, y + 14, 23, 14) <= 1;
    if (!o || i) return 0; if (E(x, y - 8, 6, 4) <= 1) return 'n'; if (Math.abs(Math.sin(x * .5 + ph)) < .08) return 'k'; return 'b';
  }, {eyes: {x: 0, y: -10, gap: 5, s: 2, angry: true}});
  DEF.boss17r = {...DEF.boss17, pal: red(p17, ['#2a1a0a', '#6a4a1a', '#c09040', '#ffe8c0'])};
  // 8) 독소 왕관 해파리 — 독을 품은 갓과 촉수
  const p18 = {b: ['#0a1a3a', '#1a3a8a', '#4a8ae0', '#d0e8ff'], t: ['#2a0a3a', '#5a1a7a', '#a04ad0', '#e8c8ff'], g: '#9dff6a', k: '#040814'};
  boss('boss18', 76, p18, (x, y, a, f, n) => {
    const ph = f / n * TAU, pul = a === 'atk' ? f * 2 : Math.sin(ph) * 1.5;
    if (y < 2 && E(x, y - 2, 26 + pul, 22 - pul * .5) <= 1) { if (y > -2) return 'k'; if (Math.hypot(x, y + 10) < 5) return 'g'; if (Math.abs(Math.sin(Math.atan2(y - 2, x) * 7)) < .1) return 't'; return 'b'; }
    for (let k = 0; k < 7; k++) { const bx = (k - 3) * 7, L = 22 + (k % 2) * 6; if (y >= 2 && y < 2 + L && Math.abs(x - bx - Math.sin(y * .25 + ph + k) * 3) < 1.4 - y / 60) return k % 2 ? 't' : 'b'; }
    return 0;
  }, {eyes: {x: 0, y: -12, gap: 7, s: 2, angry: true}, cy: 30});
  DEF.boss18r = {...DEF.boss18, pal: red(p18, ['#2a0610', '#600e2a', '#c02a5a', '#ffa0c0'])};
  // 9) 편두통 폭풍 — 번개를 품은 구름 덩어리
  const p19 = {b: ['#1a1a2a', '#3a3a5a', '#7a7aa0', '#d8d8f0'], z: ['#3a3a0a', '#9a9a1a', '#ffe04a', '#ffffff']};
  boss('boss19', 68, p19, (x, y, a, f, n) => {
    const ph = f / n * TAU;
    const bolt = (x2, y2) => { if (y2 < 4 || y2 > 30) return false; const zx = Math.abs(((y2 * .5) % 4) - 2) * 3 - 3; return Math.abs(x2 - zx) < 1.6; };
    if ((a === 'atk' || f % 2 === 0) && bolt(x - 4, y)) return 'z';
    for (const [cx, cy, r] of [[-12, 0, 11], [0, -6, 14], [13, 0, 11], [-4, 6, 10], [8, 7, 9]]) if (Math.hypot(x - cx, y - cy - Math.sin(ph + cx) * 1) < r) return Math.hypot(x - cx + 3, y - cy + 3) < r * .5 ? 'b' : 'b';
    return 0;
  }, {eyes: {x: 0, y: -4, gap: 6, s: 2, angry: true}});
  DEF.boss19r = {...DEF.boss19, pal: red(p19, ['#2a0a1a', '#5a1a3a', '#a03a6a', '#ffb0d0'])};
  // 10) 악몽 시냅스 — 마주 보는 두 신경 말단 사이에 소포가 번쩍인다
  const p20 = {b: ['#140a2a', '#2e1a5a', '#6a4ab0', '#d8c8ff'], v: ['#3a0a3a', '#8a1a8a', '#ff4aff', '#ffd0ff'], k: '#06030c', g: '#ffe04a'};
  boss('boss20', 80, p20, (x, y, a, f, n) => {
    const ph = f / n * TAU, gap = 4 + (a === 'atk' ? f * 2 : Math.sin(ph) * 1.5);
    for (const s of [-1, 1]) { const yy = (y - s * (gap + 12)) * s; if (E(x, yy, 24, 12) <= 1 && yy > -10) { if (yy < -8) return 'k'; if (Math.abs(Math.sin(x * .3 + ph)) < .1) return 'k'; return 'b'; }
      const sx = x - Math.sin(ph * .5 + s) * 2; if (yy > 10 && yy < 26 && Math.abs(sx) < 4 - (yy - 10) * .12) return 'b'; }
    if (Math.abs(y) < gap) { for (let k = -3; k <= 3; k++) if (Math.hypot(x - k * 6, y - Math.sin(ph * 2 + k) * (gap - 1)) < 1.8) return k % 2 ? 'v' : 'g'; }
    return 0;
  }, {eyes: null, bigEye: true});
  DEF.boss20r = {...DEF.boss20, pal: red(p20, ['#2a0606', '#5a0e0e', '#b02a2a', '#ff9a9a'])};

  // 작게 보이던 보스 셋은 좌표를 줄여 크게 그린다
  for (const [id, k] of [['boss13', .72], ['boss17', .82], ['boss19', .74]]) { const f0 = DEF[id].fn, f1 = (x, y, a, f, n) => f0(x * k, y * k, a, f, n); DEF[id].fn = f1; DEF[id + 'r'].fn = f1; }
  DEF.boss13.cy = DEF.boss13r.cy = 34;
  // ═════════ 공격 패턴 모음 ═════════
  const PAT = {
    // 나선탄: arms 갈래로 돌며 쏜다
    spiral(e, dt, K, P2, o, s) {
      const arms = (o.arms || 3) + (P2 ? 1 : 0), dur = o.dur || 3, int = o.int || .08;
      s.a = (s.a || 0) + dt * (o.rot || 2);
      if (e.pt > e.n * int && e.pt < dur) { e.n++; for (let k = 0; k < arms; k++) { K.eshot(e.x, e.y, s.a + k * TAU / arms, o.spd || 72, {r: 3}); if (o.dual) K.eshot(e.x, e.y, -s.a * 1.2 + k * TAU / arms, (o.spd || 72) * .75); } if (e.n % 4 === 0) K.play('enemyShot'); }
      if (e.pt > dur + .3) K.endPat(e, o.cd || 1);
    },
    // 부채꼴: 플레이어 쪽으로 여러 번
    fan(e, dt, K, P2, o) {
      const times = (o.times || 3) + (P2 ? 1 : 0), n = (o.n || 7) + (P2 ? 2 : 0), int = o.int || .4, sp = o.sp || .16;
      if (e.pt > e.n * int && e.n < times) { e.n++; const w = o.wob ? (e.n % 2 ? sp / 2 : -sp / 2) : 0; for (let i = 0; i < n; i++) K.eshot(e.x, e.y, K.toP + (i - (n - 1) / 2) * sp + w, (o.spd || 90) + e.n * (o.acc || 6)); K.play('enemyShot'); }
      if (e.pt > times * int + .5) K.endPat(e, o.cd || .9);
    },
    // 고리탄: 틈(hole)이 플레이어 쪽에 생길 수도 있다
    ring(e, dt, K, P2, o) {
      const times = (o.times || 3) + (P2 ? 1 : 0), n = (o.n || 20) + (P2 ? 4 : 0), int = o.int || .55;
      if (e.pt > e.n * int && e.n < times) { e.n++; const hole = K.toP + (Math.random() - .5) * 1.2; for (let i = 0; i < n; i++) { const a = (i + (e.n % 2) * .5) / n * TAU; if (o.hole && Math.abs(BG.angDiff(a, hole)) < .38) continue; K.eshot(e.x, e.y, a, o.spd || 64, {r: 3}); } K.ring(e.x, e.y, 10, 60, .35, o.col || '#ff8ac0', 3); K.play('boom'); }
      if (e.pt > times * int + .6) K.endPat(e, o.cd || .9);
    },
    // 낙하: 플레이어 둘레에 예고 원 뒤 내려찍기
    rain(e, dt, K, P2, o) {
      const N = (o.n || 8) + (P2 ? 4 : 0), int = o.int || .18;
      if (e.pt > e.n * int && e.n < N) { e.n++; const a = Math.random() * TAU, r = (o.near || 10) + Math.random() * (o.spread || 60), pt = K.nearFloor(K.p.x + Math.cos(a) * r, K.p.y + Math.sin(a) * r); K.warn(pt.x, pt.y, o.r || 15, o.life || .85, true); if (e.n === 1) K.play('charge'); }
      if (e.pt > N * int + 1.1) K.endPat(e, o.cd || .8);
    },
    // 돌진: 예고선 → 빠르게 돌진 → 벽에 부딪히면 탄 폭발
    charge(e, dt, K, P2, o, s) {
      if (e.n === 0) { e.n = 1; s.da = K.toP; K.tele(e.x, e.y, s.da, 240, o.w || 34, .65); K.play('charge'); }
      if (e.pt > .65) {
        if (e.wallHit || e.pt > 1.8) { K.shake(7); K.play('boom'); const N = (o.burst || 10) + (P2 ? 6 : 0); for (let i = 0; i < N; i++) K.eshot(e.x, e.y, i / N * TAU, 62); s.k = (s.k || 0) + 1; if (s.k < (o.times || 1) + (P2 ? 1 : 0)) { e.pt = 0; e.n = 0; return [0, 0]; } K.endPat(e, o.cd || 1); return [0, 0]; }
        if (o.trail && ((K.time * 60) | 0) % 5 === 0) { K.eshot(e.x, e.y, s.da + Math.PI / 2, 40); K.eshot(e.x, e.y, s.da - Math.PI / 2, 40); }
        return [Math.cos(s.da) * (o.spd || 220), Math.sin(s.da) * (o.spd || 220)];
      }
      return [0, 0];
    },
    // 회전 광선
    beams(e, dt, K, P2, o, s) {
      const arms = (o.arms || 3) + (P2 ? (o.p2 || 1) : 0);
      if (e.n === 0) { e.n = 1; s.ra = K.toP + Math.PI / arms; for (let k = 0; k < arms; k++) K.tele(e.x, e.y, s.ra + k * TAU / arms, 270, 10, .8, true); K.play('charge'); }
      if (e.pt > .8) { if (e.n === 1) { e.n = 2; K.play('beam'); } s.ra += (o.rot || .9) * dt; for (let k = 0; k < arms; k++) K.beam(e.x, e.y, s.ra + k * TAU / arms, 270, 8, .034); }
      if (e.pt > .8 + (o.dur || 2.4)) K.endPat(e, o.cd || 1.1);
    },
    // 격자 광선: 플레이어 둘레 가로·세로 줄
    grid(e, dt, K, P2, o, s) {
      if (e.n === 0) { e.n = 1; s.L = []; const c = K.nearFloor(K.p.x, K.p.y), S = o.S || 46, M = P2 ? 2 : 1;
        for (let i = -M; i <= M; i++) { s.L.push([c.x + i * S, c.y - 170, c.x + i * S, c.y + 170]); if (P2 || i === 0 || o.full) s.L.push([c.x - 200, c.y + i * S, c.x + 200, c.y + i * S]); }
        for (const L of s.L) K.teleSeg(L[0], L[1], L[2], L[3], 8, .9); K.play('charge'); }
      if (e.n === 1 && e.pt > .9) { e.n = 2; for (const L of s.L) K.beamSeg(L[0], L[1], L[2], L[3], 7, .35); K.play('beam'); K.shake(3); }
      if (e.pt > 1.7) K.endPat(e, o.cd || .9);
    },
    // 소환
    spawn(e, dt, K, P2, o) {
      if (e.n === 0) { e.n = 1; K.play('skillR'); const ids = P2 && o.p2 ? o.ids.concat(o.p2) : o.ids; ids.forEach((id, i) => { const a = i / ids.length * TAU + .4; K.spawn(id, e.x + Math.cos(a) * 50, e.y + Math.sin(a) * 50, .8); }); }
      if (e.pt > 1.3) K.endPat(e, o.cd || 1.1);
    },
    // 시한탄: 날아가다 터져 흩어진다
    fuse(e, dt, K, P2, o) {
      const times = (o.times || 3) + (P2 ? 1 : 0);
      if (e.pt > e.n * (o.int || .6) && e.n < times) { e.n++; const n = o.n || 3; for (let i = 0; i < n; i++) K.eshot(e.x, e.y, K.toP + (i - (n - 1) / 2) * .5, o.spd || 70, {r: 6, big: true, fuse: o.t || .9, fuseN: (o.fn || 8) + (P2 ? 2 : 0)}); K.play('charge'); }
      if (e.pt > times * (o.int || .6) + 1) K.endPat(e, o.cd || .9);
    },
    // 순간이동: 예고 → 플레이어 근처로 이동 → 고리탄
    blink(e, dt, K, P2, o, s) {
      const times = (o.times || 3) + (P2 ? 1 : 0), step = .8, k = Math.floor(e.pt / step);
      if (k >= times) { K.endPat(e, o.cd || 1); return; }
      if (s.k !== k) { s.k = k; s.moved = false; const a = Math.random() * TAU, r = 70 + Math.random() * 40; const pt = K.nearFloor(K.p.x + Math.cos(a) * r, K.p.y + Math.sin(a) * r); s.tx = pt.x; s.ty = pt.y; K.warn(s.tx, s.ty, e.r, .4, false); K.play('charge'); }
      if (!s.moved && e.pt - k * step > .4) { s.moved = true; K.burst(e.x, e.y, 16, o.col || '#c8a0ff', 70); e.x = s.tx; e.y = s.ty; K.burst(e.x, e.y, 16, o.col || '#c8a0ff', 70); const N = (o.n || 10) + (P2 ? 4 : 0); for (let i = 0; i < N; i++) K.eshot(e.x, e.y, i / N * TAU + k * .3, 58); K.play('dash'); }
    },
    // 번개 사슬: 점을 잇는 예고선 뒤 차례로 방전
    arc(e, dt, K, P2, o, s) {
      if (e.n === 0) { e.n = 1; s.q = []; const N = (o.n || 4) + (P2 ? 1 : 0); let prev = {x: e.x, y: e.y}; for (let i = 0; i < N; i++) { const a = Math.random() * TAU, r = 30 + Math.random() * 60, pt = K.nearFloor(K.p.x + Math.cos(a) * r, K.p.y + Math.sin(a) * r); s.q.push({a: prev, b: pt, t: .7 + i * .18}); K.teleSeg(prev.x, prev.y, pt.x, pt.y, 8, .7 + i * .18); prev = pt; } K.play('charge'); }
      for (const q of s.q) { q.t -= dt; if (q.t <= 0 && !q.done) { q.done = true; K.beamSeg(q.a.x, q.a.y, q.b.x, q.b.y, 7, .3); K.play('beam'); K.shake(2); } }
      if (e.pt > 2.2) K.endPat(e, o.cd || .9);
    },
    // 내려찍기: 플레이어 자리로 뛰어올라 충격파
    slam(e, dt, K, P2, o, s) {
      const times = (o.times || 1) + (P2 ? 1 : 0), step = 1.4, k = Math.floor(e.pt / step), t = e.pt - k * step;
      if (k >= times) { K.endPat(e, o.cd || 1); return [0, 0]; }
      if (s.k !== k) { s.k = k; s.hit = false; const pt = K.nearFloor(K.p.x, K.p.y); s.tx = pt.x; s.ty = pt.y; K.warn(s.tx, s.ty, o.r || 30, .9, true); K.play('charge'); }
      if (t < .9) { const rem = Math.max(.12, .9 - t); return [(s.tx - e.x) / rem, (s.ty - e.y) / rem]; }
      if (!s.hit) { s.hit = true; K.shake(9); K.play('boom'); const N = (o.n || 12) + (P2 ? 6 : 0); for (let i = 0; i < N; i++) K.eshot(e.x, e.y, i / N * TAU, 68); }
      return [0, 0];
    },
    // 웅덩이: 예고 뒤 플레이어 주변에 독 웅덩이
    pools(e, dt, K, P2, o, s) {
      if (e.n === 0) { e.n = 1; s.q = []; const N = (o.n || 4) + (P2 ? 2 : 0); for (let i = 0; i < N; i++) { const a = Math.random() * TAU, r = 10 + Math.random() * 70, pt = K.nearFloor(K.p.x + Math.cos(a) * r, K.p.y + Math.sin(a) * r); s.q.push(pt); K.warn(pt.x, pt.y, 20, .7, false); } K.play('charge'); }
      if (e.n === 1 && e.pt > .7) { e.n = 2; for (const pt of s.q) K.epool(pt.x, pt.y, 20, o.life || 4, o.col || '#9dff6a'); K.play('boom'); }
      if (e.pt > 1.4) K.endPat(e, o.cd || 1);
    },
    // 탄의 벽: 틈 하나가 있는 줄탄이 밀려온다
    wave(e, dt, K, P2, o) {
      const times = (o.times || 3) + (P2 ? 1 : 0);
      if (e.pt > e.n * (o.int || .7) && e.n < times) { e.n++; const a = K.toP, px = -Math.sin(a), py = Math.cos(a), gap = Math.floor(Math.random() * 9) - 4;
        for (let i = -7; i <= 7; i++) { if (Math.abs(i - gap) <= 1) continue; K.eshot(e.x + px * i * 11, e.y + py * i * 11, a, o.spd || 60, {r: 3, ghost: true}); } K.play('enemyShot'); }
      if (e.pt > times * (o.int || .7) + .8) K.endPat(e, o.cd || 1);
    },
  };
  // 보스 만들기: pats = {이름: [패턴, 옵션]}, p1·p2 = 페이즈별로 고를 이름 목록
  const BA = BG.BOSSAI = BG.BOSSAI || {};
  const makeBoss = (id, def) => {
    BA[id] = (e, dt, K) => {
      const P2 = e.phase === 2;
      if (!e.pat && e.t <= 0) {
        let name = BG.pick(P2 ? def.p2 : def.p1);
        if (def.pats[name][0] === 'spawn' && K.count() > 12) name = def.p1.find(n => def.pats[n][0] !== 'spawn');
        e.pat = name; e.pt = 0; e.n = 0; e.s = {};
      }
      if (!e.pat) { const s = (def.mv || 22) * (P2 ? 1.2 : 1), k = K.dP > (def.keep || 0) ? 1 : -.6, w = def.wob ? Math.sin(K.time * 2) * .7 : 0; return [Math.cos(K.toP + w) * s * k, Math.sin(K.toP + w) * s * k]; }
      e.pt += dt; const [kind, o] = def.pats[e.pat];
      const v = PAT[kind](e, dt, K, P2, o || {}, e.s);
      return v || [0, 0];
    };
  };
  makeBoss('boss11', {mv: 22, pats: {spit: ['fan', {n: 5, times: 3, spd: 80}], acid: ['pools', {n: 3}], gulp: ['charge', {spd: 170, burst: 8}], ring: ['ring', {n: 14, times: 2, hole: true, col: '#4ac05a'}], rain: ['rain', {n: 6}]},
    p1: ['spit', 'acid', 'gulp', 'ring'], p2: ['spit', 'acid', 'gulp', 'ring', 'rain']});
  makeBoss('boss12', {mv: 26, keep: 70, pats: {web: ['beams', {arms: 4, rot: .7, dur: 2}], stomp: ['rain', {n: 8, r: 16}], spin: ['spiral', {arms: 4, rot: 1.6, dur: 2.6}], skitter: ['charge', {spd: 240, times: 2, burst: 8}], brood: ['spawn', {ids: ['mbac', 'mbac', 'prot'], p2: ['vesi']}], fan: ['fan', {n: 9, times: 3, sp: .14, wob: true}]},
    p1: ['web', 'stomp', 'skitter', 'brood', 'fan'], p2: ['web', 'stomp', 'spin', 'skitter', 'brood', 'fan']});
  makeBoss('boss13', {mv: 16, pats: {flame: ['spiral', {arms: 3, rot: 2.6, dur: 2.6, spd: 80}], bomb: ['fuse', {n: 3, fn: 8}], heat: ['ring', {n: 22, times: 3, hole: true, col: '#ff8a2a'}], ash: ['rain', {n: 8, r: 14}], slag: ['pools', {n: 4, col: '#ff8a2a'}]},
    p1: ['flame', 'bomb', 'heat', 'ash'], p2: ['flame', 'bomb', 'heat', 'ash', 'slag']});
  makeBoss('boss14', {mv: 20, pats: {spokes: ['beams', {arms: 4, rot: 1.1, dur: 2.6, p2: 2}], roll: ['charge', {spd: 250, times: 2, trail: true, burst: 12}], cycle: ['spiral', {arms: 4, rot: 2.2, dur: 3, dual: true}], burst: ['ring', {n: 24, times: 3}], citrate: ['spawn', {ids: ['ros', 'ros', 'ecar'], p2: ['perox']}]},
    p1: ['spokes', 'roll', 'cycle', 'burst'], p2: ['spokes', 'roll', 'cycle', 'burst', 'citrate']});
  makeBoss('boss15', {mv: 30, wob: true, pats: {jump: ['blink', {times: 3, n: 10, col: '#4ac0c0'}], fan: ['fan', {n: 7, times: 4, int: .3, wob: true}], coil: ['spiral', {arms: 2, rot: 3, dur: 2.4, dual: true}], wall: ['wave', {times: 3}], lunge: ['charge', {spd: 260, times: 2, trail: true}]},
    p1: ['jump', 'fan', 'coil', 'lunge'], p2: ['jump', 'fan', 'coil', 'wall', 'lunge']});
  makeBoss('boss16', {mv: 14, keep: 90, pats: {spikes: ['fan', {n: 6, times: 5, sp: TAU / 6, int: .35, spd: 85}], inject: ['spawn', {ids: ['nucleo', 'nucleo', 'vint'], p2: ['misf']}], cross: ['beams', {arms: 6, rot: .6, dur: 2.4}], shell: ['ring', {n: 26, times: 3, hole: true, col: '#c8a0ff'}], seeds: ['fuse', {n: 4, fn: 10}], grid: ['grid', {}]},
    p1: ['spikes', 'inject', 'cross', 'shell'], p2: ['spikes', 'inject', 'cross', 'shell', 'seeds', 'grid']});
  makeBoss('boss17', {mv: 28, wob: true, pats: {burrow: ['blink', {times: 3, n: 12, col: '#c04aa0'}], eggs: ['fuse', {n: 3, fn: 7}], swarm: ['spawn', {ids: ['cocc', 'cocc', 'neut'], p2: ['cocc']}], fan: ['fan', {n: 8, times: 3, sp: .15}], wave: ['wave', {times: 3, spd: 66}]},
    p1: ['burrow', 'eggs', 'swarm', 'fan'], p2: ['burrow', 'eggs', 'swarm', 'fan', 'wave']});
  makeBoss('boss18', {mv: 15, keep: 90, pats: {tent: ['beams', {arms: 5, rot: .8, dur: 2.6}], sting: ['rain', {n: 10, r: 15}], toxin: ['pools', {n: 5, col: '#9dff6a'}], pulse: ['ring', {n: 24, times: 4, hole: true, col: '#4a8ae0'}], drift: ['spiral', {arms: 5, rot: 1.4, dur: 3}], grid: ['grid', {full: true}]},
    p1: ['tent', 'sting', 'toxin', 'pulse'], p2: ['tent', 'sting', 'toxin', 'pulse', 'drift', 'grid']});
  makeBoss('boss19', {mv: 26, wob: true, pats: {arc: ['arc', {n: 4}], rain: ['rain', {n: 12, r: 14, int: .14}], thunder: ['ring', {n: 20, times: 4, col: '#ffe04a'}], gust: ['wave', {times: 4, spd: 70}], zap: ['fan', {n: 9, times: 3, sp: .13, spd: 110}], bolt: ['charge', {spd: 280, times: 3, burst: 8}]},
    p1: ['arc', 'rain', 'thunder', 'gust'], p2: ['arc', 'rain', 'thunder', 'gust', 'zap', 'bolt']});
  makeBoss('boss20', {mv: 14, keep: 100, pats: {mirror: ['spiral', {arms: 4, rot: 1.8, dur: 3.2, dual: true}], echo: ['fuse', {n: 3, fn: 10, times: 4}], web: ['beams', {arms: 6, rot: .7, dur: 2.6, p2: 2}], dream: ['spawn', {ids: ['tau', 'prion', 'synv'], p2: ['dendr']}], blink: ['blink', {times: 3, n: 14, col: '#ff4aff'}], grid: ['grid', {full: true}], arc: ['arc', {n: 5}]},
    p1: ['mirror', 'echo', 'web', 'dream', 'blink'], p2: ['mirror', 'echo', 'web', 'dream', 'blink', 'grid', 'arc']});

  Object.assign(D.BOSSES, {
    boss11: {name: '리소좀 폭식자', sub: '중간 보스', spr: 'boss11', spr2: 'boss11r', hp: 165, r: 22, xp: 32, desc: '무엇이든 녹여 먹는 소화 주머니. 산성 침과 웅덩이를 뿌린다.'},
    boss12: {name: '세포 골격 거미', sub: '챕터 1 최종 보스', spr: 'boss12', spr2: 'boss12r', hp: 360, r: 22, xp: 62, desc: '미세소관 다리로 세포질을 기어 다닌다. 광선 거미줄과 짓밟기를 쓴다.'},
    boss13: {name: '산화 용광로', sub: '중간 보스', spr: 'boss13', spr2: 'boss13r', hp: 400, r: 22, xp: 46, desc: '활성산소를 태우며 끓어오르는 화로. 화염 나선과 시한탄을 던진다.'},
    boss14: {name: '크렙스 회전륜', sub: '챕터 2 최종 보스', spr: 'boss14', spr2: 'boss14r', hp: 760, r: 26, xp: 92, desc: '멈추지 않고 도는 대사 바퀴. 바퀴살 광선과 굴러오는 돌진을 쓴다.'},
    boss15: {name: '전이 인자 뱀', sub: '중간 보스', spr: 'boss15', spr2: 'boss15r', hp: 600, r: 22, xp: 62, desc: '유전체 사이를 뛰어다니는 뱀. 순간이동과 탄의 벽을 쓴다.'},
    boss16: {name: '캡시드 군주', sub: '챕터 3 최종 보스', spr: 'boss16', spr2: 'boss16r', hp: 1100, r: 26, xp: 122, desc: '스무 면의 껍질을 두른 바이러스 왕. 가시탄을 쏘고 유전자를 주입해 졸개를 만든다.'},
    boss17: {name: '말라리아 원충', sub: '중간 보스', spr: 'boss17', spr2: 'boss17r', hp: 760, r: 24, xp: 72, desc: '혈구 속에 숨어드는 기생 원충. 파고들기와 알 폭탄을 쓴다.'},
    boss18: {name: '독소 왕관 해파리', sub: '챕터 4 최종 보스', spr: 'boss18', spr2: 'boss18r', hp: 1400, r: 26, xp: 142, desc: '세균 독소로 이루어진 거대한 해파리. 촉수 광선과 독 웅덩이를 쓴다.'},
    boss19: {name: '편두통 폭풍', sub: '중간 보스', spr: 'boss19', spr2: 'boss19r', hp: 920, r: 24, xp: 82, desc: '신경을 뒤흔드는 번개 구름. 번개 사슬과 낙뢰를 쏟아붓는다.'},
    boss20: {name: '악몽 시냅스', sub: '최종 보스', spr: 'boss20', spr2: 'boss20r', hp: 1750, r: 28, xp: 200, desc: '끝없이 같은 신호를 되풀이하는 악몽의 연결부. 거울 나선과 메아리탄을 쓴다.'},
  });
  // 챕터별 보스 후보 등록
  const alt = [['boss11', 'boss12'], ['boss13', 'boss14'], ['boss15', 'boss16'], ['boss17', 'boss18'], ['boss19', 'boss20']];
  alt.forEach(([m, b], i) => { const C = D.CHAPTERS[i]; if (!C) return; C.midbossAlt = (C.midbossAlt || []).concat(m); C.bossAlt = (C.bossAlt || []).concat(b); });

  // ═════════ 아이템 34종 ═════════
  const P = (ch, id, name, shape, color, r, desc, m, f) => ({id, name, shape, color, r, desc, m: m || {}, f: f || null, ch});
  const NEW = [
    // 새 특수 효과 20종
    P(1, 'vampv', '흡혈 소포', 'drop', '#c01a3a', 2, '적 25마리 처치마다 체력 1 회복', {}, 'vamp'),
    P(1, 'thornw', '가시 세포벽', 'spike', '#9dff6a', 2, '맞으면 주변 적에게 큰 피해', {hp: 1}, 'thorn'),
    P(2, 'apsig', '아포토시스 신호', 'scissor', '#ff4ab0', 3, '체력 12% 이하가 된 일반 적은 바로 처치', {}, 'execute'),
    P(1, 'firstm', '선제 표지', 'star', '#ffe04a', 1, '체력이 가득한 적에게 피해 2배', {}, 'firstHit'),
    P(1, 'postdiv', '사후 분열', 'burst', '#ff8a3a', 2, '적 처치 시 사방으로 탄 6발', {}, 'killBurst'),
    P(2, 'adrenv', '아드레날린 소포', 'bolt', '#ff6a4a', 2, '처치 후 3초간 이동 +20%, 공격 속도 +25%', {}, 'adren'),
    P(2, 'focus', '정지 집중', 'hexa', '#7a8aff', 1, '멈춰 있으면 피해 +40%', {range: .1}, 'still'),
    P(2, 'inertia', '관성 추진', 'tail', '#4ae09a', 1, '움직이는 동안 피해 +18%', {spd: .05}, 'momentum'),
    P(3, 'giantz', '거인 분해 효소', 'cross', '#ff4a4a', 2, '보스 피해 +30%', {}, 'bossBane'),
    P(2, 'hoard', '단백질 비축', 'dots', '#ffd84a', 2, '단백질 10개마다 피해 +3% (최대 +45%)', {magnet: .2}, 'coinDmg'),
    P(3, 'fblade', '회전 섬유 칼날', 'orbit', '#e0e0ff', 3, '몸 주위를 도는 칼날 2개가 닿는 적을 벤다', {}, 'blades'),
    P(1, 'regenc', '세포 재생', 'leaf', '#6ac030', 2, '30초마다 체력 1 회복', {}, 'regen'),
    P(3, 'novab', '주기 폭발 소체', 'burst', '#ffb040', 3, '6초마다 주변에 폭발', {}, 'nova'),
    P(2, 'seekv', '추적 소포', 'phage', '#7affd0', 2, '2.5초마다 가까운 적에게 큰 관통탄', {}, 'seeker'),
    P(1, 'absorb', '충격 흡수막', 'ring', '#8ad0ff', 1, '맞으면 주변 적 탄 제거, 무적 +0.5초', {}, 'hurtClear'),
    P(3, 'coolz', '냉각 효소', 'wave', '#9ff3ff', 1, '적을 처치하면 주변 적 둔화', {}, 'killSlow'),
    P(4, 'dischg', '방전 세포질', 'bolt', '#ffe04a', 2, '적을 처치하면 근처 적 2명에게 번개', {}, 'killZap'),
    P(3, 'rotz', '부패 효소', 'drop', '#9dff6a', 2, '독 걸린 적이 죽으면 독 웅덩이', {}, 'poisonPool'),
    P(4, 'ember', '불씨 소포', 'burst', '#ff6a3a', 2, '화상 입은 적이 죽으면 주변에 화상', {}, 'burnSpread'),
    P(4, 'hyper', '비대 세포', 'pump', '#ff7a98', 3, '적 60마리 처치마다 최대 체력 +1 (최대 +4)', {}, 'heartGrow'),
    // 능력치 14종
    P(1, 'microv', '미세융모 솔', 'hair', '#9ff3ff', 1, '자석 범위 +30%, 이동 +6%', {magnet: .3, spd: .06}),
    P(1, 'flagm', '편모 모터', 'tail', '#e0c070', 2, '탄 +1, 사거리 -10%', {shots: 1, range: -.1}),
    P(1, 'glyco', '당단백 외피', 'shield', '#c8a0ff', 1, '최대 체력 +1, 넉백 +20%', {hp: 1, knock: .2}),
    P(2, 'phospho', '인산기 저장체', 'dots', '#ffd84a', 1, '자석 범위 +50%', {magnet: .5}),
    P(2, 'pyrsh', '피루브산 셔틀', 'bolt', '#ff9a4a', 2, '공격 속도 +12%, 기술 충전 +20%', {rate: .12, charge: .2}),
    P(2, 'cardio', '카디올리핀 막', 'hexa', '#e8804f', 2, '회피 +8%', {dodge: .08}),
    P(2, 'glassm', '유리 세포막', 'oval', '#d0f4ff', 3, '공격력 +1, 최대 체력 -2', {dmg: 1, hp: -2}),
    P(3, 'htail', '히스톤 꼬리', 'tail', '#c8904a', 1, '치명타 +7%', {crit: .07}),
    P(3, 'spliceo', '스플라이소좀', 'scissor', '#ff4a9a', 2, '관통 +1, 탄 크기 +10%', {pierce: 1, size: .1}),
    P(3, 'kinase', '인산화 효소', 'star', '#7affd0', 2, '공격력 +0.4, 공격 속도 +8%', {dmg: .4, rate: .08}),
    P(4, 'lympho', '림프절', 'ring', '#ff9ac0', 2, '최대 체력 +2, 이동 -5%', {hp: 2, spd: -.05}),
    P(4, 'interf', '인터페론', 'wave', '#7ac0ff', 2, '기술 대기 -12%', {cdr: .12}),
    P(5, 'vesip', '시냅스 소포 꾸러미', 'drop', '#e04ae0', 2, '기술 피해 +35%', {skill: .35}),
    P(5, 'oligo', '희소돌기 세포', 'stack', '#e0e0e0', 3, '공격력 +0.8, 최대 체력 -1', {dmg: .8, hp: -1}),
  ];
  D.ITEMS.push(...NEW); for (const it of NEW) D.ITEM[it.id] = it;
  const S = (id, name, need, desc, m) => ({id, name, need, desc, m});
  D.SYNERGIES.push(
    S('recyc', '재생 순환', ['vampv', 'regenc'], '최대 체력 +2', {hp: 2}),
    S('barrier', '가시 방벽', ['thornw', 'absorb'], '회피 +8%, 최대 체력 +1', {dodge: .08, hp: 1}),
    S('exec', '단칼 처형', ['apsig', 'firstm'], '치명타 +10%, 치명 피해 +0.5', {crit: .1, critMul: .5}),
    S('collapse', '연쇄 붕괴', ['postdiv', 'dischg'], '공격력 +0.4, 탄 +1', {dmg: .4, shots: 1}),
    S('sprint', '질주 본능', ['adrenv', 'inertia'], '이동 +12%, 공격 속도 +10%', {spd: .12, rate: .1}),
    S('sniper', '저격 자세', ['focus', 'seekv'], '사거리 +30%, 공격력 +0.4', {range: .3, dmg: .4}),
    S('slayer', '거인 사냥', ['giantz', 'apsig'], '공격력 +0.5', {dmg: .5}),
    S('wealth', '부의 축적', ['hoard', 'phospho'], '자석 범위 +50%, 공격력 +0.3', {magnet: .5, dmg: .3}),
    S('whirl', '회전 폭풍', ['fblade', 'novab'], '기술 피해 +30%, 탄 크기 +20%', {skill: .3, size: .2}),
    S('fever2', '부패 열병', ['rotz', 'ember'], '공격력 +0.4', {dmg: .4}),
    S('frost', '빙결 회로', ['coolz', 'gaba'], '넉백 +30%, 공격 속도 +10%', {knock: .3, rate: .1}),
    S('giant', '거대 세포', ['hyper', 'hemo'], '최대 체력 +3', {hp: 3}),
    S('guided', '유도 신경', ['seekv', 'axon5'], '탄속 +30%, 관통 +1', {shotSpd: .3, pierce: 1}),
    S('stem', '줄기 재생', ['regenc', 'marrow'], '최대 체력 +2, 기술 대기 -5%', {hp: 2, cdr: .05}),
    S('clotsp', '응고 가시', ['thornw', 'fibrin'], '최대 체력 +1, 넉백 +40%', {hp: 1, knock: .4}),
    S('absorb2', '항체 흡수', ['vampv', 'igg'], '공격력 +0.3, 경험치 +10%', {dmg: .3, xp: .1}),
    S('initsig', '개시 신호', ['firstm', 'codon'], '치명타 +8%', {crit: .08}),
    S('leap', '도약 질주', ['inertia', 'myelin5'], '이동 +10%, 대시 재사용 -10%', {spd: .1, dash: -.1}),
  );

  // ═════════ 아이템 효과 (game.js의 BG.ITEMFX가 부른다) ═════════
  const FX = BG.ITEMFX = BG.ITEMFX || [];
  const near = (K, x, y, r, fn) => { for (const e of K.enemies) if (!e.dead && e.appear <= 0 && Math.hypot(e.x - x, e.y - y) < r + e.r) fn(e); };
  const quiet = col => ({noCrit: true, chain: false, status: false, col});
  FX.push(
    {flag: 'vamp', onKill(K, e, n) { const R = K.R; R.vampN = (R.vampN || 0) + 1; if (R.vampN >= Math.max(10, 25 - (n - 1) * 8)) { R.vampN = 0; K.healP(1); } }},
    {flag: 'thorn', onHurt(K, d, n) { const p = K.p; near(K, p.x, p.y, 70, e => K.hurtEnemy(e, K.st.dmg * 4 * n, quiet('#9dff6a'))); K.ring(p.x, p.y, 6, 70, .3, '#9dff6a', 3); K.burst(p.x, p.y, 16, '#9dff6a', 90); }},
    {flag: 'execute', dmg(K, e, dmg, o, n) { if (e.boss || e.dead) return dmg; const thr = e.maxHp * Math.min(.3, .12 * n); return e.hp - dmg <= thr ? Math.max(dmg, e.hp + .01) : dmg; }},
    {flag: 'firstHit', dmg(K, e, dmg) { return e.hp >= e.maxHp ? dmg * 2 : dmg; }},
    {flag: 'killBurst', onKill(K, e, n) { const N = 6 * n; for (let i = 0; i < N; i++) { const a = i / N * TAU; K.bullet({x: e.x, y: e.y, vx: Math.cos(a) * 180, vy: Math.sin(a) * 180, dmg: K.st.dmg * .7, pierce: 0, life: .5}); } }},
    {flag: 'adren', onKill(K) { const R = K.R, was = R.adrT > 0; R.adrT = 3; if (!was) K.recalc(); },
      tick(dt, K) { const R = K.R; if (R.adrT > 0) { R.adrT -= dt; if (R.adrT <= 0) K.recalc(); } },
      stat(st, R) { if (R.adrT > 0) { st.spd *= 1.2; st.rate *= 1.25; } }},
    // 정지·이동 판정은 같은 추적값을 쓴다
    {flag: 'still', tick: (dt, K) => track(dt, K), dmg(K, e, dmg, o, n) { return K.R.stillT > .4 ? dmg * (1 + .4 * n) : dmg; }},
    {flag: 'momentum', tick: (dt, K) => track(dt, K), dmg(K, e, dmg, o, n) { return K.R.moveT > .2 ? dmg * (1 + .18 * n) : dmg; }},
    {flag: 'bossBane', dmg(K, e, dmg, o, n) { return e.boss ? dmg * (1 + .3 * n) : dmg; }},
    {flag: 'coinDmg', dmg(K, e, dmg) { return dmg * (1 + Math.min(.45, Math.floor((K.R.coins || 0) / 10) * .03)); }},
    {flag: 'blades', tick(dt, K, n) {
      const R = K.R, p = K.p, N = 2 * n; R.bladeA = (R.bladeA || 0) + dt * 4.2; R.bladeT = (R.bladeT || 0) - dt; if (R.bladeT > 0) return; R.bladeT = .15;
      for (let i = 0; i < N; i++) { const a = R.bladeA + i * TAU / N, bx = p.x + Math.cos(a) * 26, by = p.y - 3 + Math.sin(a) * 26; near(K, bx, by, 8, e => { K.hurtEnemy(e, K.st.dmg * .7, quiet('#e0e0ff')); }); }
    }, draw(ctx, R, t, n) {
      const p = R.p, N = 2 * n; for (let i = 0; i < N; i++) { const a = (R.bladeA || 0) + i * TAU / N, bx = Math.round(p.x + Math.cos(a) * 26), by = Math.round(p.y - 3 + Math.sin(a) * 26), ca = Math.cos(a + 1.57), sa = Math.sin(a + 1.57);
        ctx.fillStyle = '#5a5a7a'; for (let k = -4; k <= 4; k++) ctx.fillRect(Math.round(bx + ca * k) - 1, Math.round(by + sa * k) - 1, 2, 2);
        ctx.fillStyle = '#ffffff'; for (let k = -3; k <= 3; k += 2) ctx.fillRect(Math.round(bx + ca * k), Math.round(by + sa * k), 1, 1); }
    }},
    {flag: 'regen', tick(dt, K, n) { const R = K.R; R.regT = (R.regT || 0) + dt; if (R.regT >= 30 / n) { R.regT = 0; K.healP(1); } }},
    {flag: 'nova', tick(dt, K, n) { const R = K.R; R.novaT = (R.novaT || 0) + dt; if (R.novaT >= Math.max(3, 6 - (n - 1) * 1.5)) { R.novaT = 0; K.explodeAt(K.p.x, K.p.y, 50, K.st.dmg * 2.5, '#ffb040'); } }},
    {flag: 'seeker', tick(dt, K, n) { const R = K.R; R.seekT = (R.seekT || 0) + dt; if (R.seekT < 2.5 / n) return; const t = K.nearestEnemy(K.p.x, K.p.y, 200); if (!t) return; R.seekT = 0; const a = Math.atan2(t.y - K.p.y, t.x - K.p.x); K.bullet({x: K.p.x, y: K.p.y - 2, vx: Math.cos(a) * 240, vy: Math.sin(a) * 240, r: 4, dmg: K.st.dmg * 3, pierce: 2, life: 1, src: 'pet'}); K.play('shot'); }},
    {flag: 'hurtClear', onHurt(K) { const p = K.p; for (const b of K.ebul.live) if (!b.dead && Math.hypot(b.x - p.x, b.y - p.y) < 90) b.dead = true; p.inv += .5; K.ring(p.x, p.y, 4, 90, .3, '#8ad0ff', 2); }},
    {flag: 'killSlow', onKill(K, e) { near(K, e.x, e.y, 50, o => { o.slow = Math.max(o.slow || 0, 1.5); }); K.ring(e.x, e.y, 3, 50, .25, '#9ff3ff', 1); }},
    {flag: 'killZap', onKill(K, e, n) { let cur = e; const hit = [e]; for (let i = 0; i < 2 * n; i++) { let best = null, bd = 90; for (const o of K.enemies) { if (o.dead || hit.includes(o) || o.appear > 0) continue; const d = Math.hypot(o.x - cur.x, o.y - cur.y); if (d < bd) { bd = d; best = o; } } if (!best) break; hit.push(best); K.zap(cur, best); K.hurtEnemy(best, K.st.dmg * 1.5, quiet('#ffe04a')); cur = best; } }},
    {flag: 'poisonPool', onKill(K, e) { if (e.poison > 0) K.pool(e.x, e.y, 22, 3, K.st.dmg * .9, '#9dff6a'); }},
    {flag: 'burnSpread', onKill(K, e) { if (e.burn > 0) { near(K, e.x, e.y, 50, o => { o.burn = Math.max(o.burn || 0, 2.5); }); K.burst(e.x, e.y, 10, ['#ff6a3a', '#ffb040'], 60); } }},
    {flag: 'heartGrow', onKill(K) { const R = K.R; R.hgK = (R.hgK || 0) + 1; if (R.hgK % 60 === 0 && R.hgK <= 240) { K.recalc(); K.p.hp += 1; K.ring(K.p.x, K.p.y, 4, 30, .4, '#ff7a98', 2); } },
      stat(st, R) { st.maxHp += Math.min(4, Math.floor((R.hgK || 0) / 60)); }},
  );
  function track(dt, K) {
    const R = K.R, p = K.p; if (R.trkT === K.time) return; R.trkT = K.time;
    const mv = Math.hypot(p.x - (R.lastPX ?? p.x), p.y - (R.lastPY ?? p.y)) > .3; R.lastPX = p.x; R.lastPY = p.y;
    if (mv) { R.moveT = (R.moveT || 0) + dt; R.stillT = 0; } else { R.stillT = (R.stillT || 0) + dt; R.moveT = 0; }
  }

  D.ACH.push(
    {id: 'altboss', name: '또 다른 위협', desc: '새로운 보스 후보 중 하나를 처치'},
  );
  for (const [m, b] of alt) { D.BOSSES[m].alt = true; D.BOSSES[b].alt = true; }
})();
