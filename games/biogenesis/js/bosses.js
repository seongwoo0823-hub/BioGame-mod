/* BIOGENESIS — 보스 패턴 전면 개편
 * 보스 20마리가 저마다 다른 기술을 쓰도록, 공통 탄막 대신 '어디서 오는 공격인가'가 다른 패턴을 만든다.
 *  - 하늘에서 떨어짐(그림자가 커지다 떨어짐) · 땅에서 솟음(갈라짐 → 가시·기둥) · 보스가 땅속으로 잠행 · 높이 도약 후 내려찍기
 *  - 바닥을 타고 번지는 충격파 · 빨아들이는 소용돌이 · 안전 지대 · 분신 · 굴러오는 물체 · 씨앗 · 낙뢰 · 바닥 타일 붕괴 · 지나온 길 되풀이
 *  - 탄 동작: 갈라짐 · 멈췄다 조준 · 되돌아옴 · 유도 · 나선 · 궤도
 * game.js 훅: BG.FXK(효과 종류 확장), eshot의 fn(탄 동작), e.hide(땅속)·e.z(공중), K.fx/K.hurt
 * 보스 기술 이름은 시전할 때 화면 위에 잠깐 뜬다.
 */
(() => {
  'use strict';
  const BG = window.BG, D = BG.DATA, TAU = BG.TAU, SPR = BG.SPR;
  const rnd = Math.random, RD = Math.round, hyp = Math.hypot;
  const lerp = (a, b, k) => a + (b - a) * k;
  const FXK = BG.FXK = BG.FXK || {};

  // 바닥 원근(세로 0.6배)에 맞춘 원 안 판정
  const inE = (p, x, y, r) => { const a = r + p.r, b = r * .6 + p.r, dx = p.x - x, dy = p.y - y; return (dx * dx) / (a * a) + (dy * dy) / (b * b) < 1; };
  const live = f => !(f.o && f.o.dead);

  // ───────── 그림 도우미 ─────────
  function ell(c, x, y, rx, ry, col, a = 1) { c.globalAlpha = a; c.fillStyle = col; c.beginPath(); c.ellipse(RD(x), RD(y), Math.max(.5, rx), Math.max(.5, ry), 0, 0, TAU); c.fill(); c.globalAlpha = 1; }
  function ring(c, x, y, rx, ry, col, a = 1, w = 1) { c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.ellipse(RD(x), RD(y), Math.max(.5, rx), Math.max(.5, ry), 0, 0, TAU); c.stroke(); c.lineWidth = 1; c.globalAlpha = 1; }
  function disc(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); c.arc(RD(x), RD(y), Math.max(.5, r), 0, TAU); c.fill(); }
  function poly(c, pts, col) { c.fillStyle = col; c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.fill(); }
  const INK = '#0b0714';
  // 떨어지는 물체 모양
  function drawObj(c, kind, x, y, s, col, col2, t) {
    x = RD(x); y = RD(y); const k = s || 1;
    switch (kind) {
      case 'cell': disc(c, x, y, 7 * k + 1, INK); disc(c, x, y, 7 * k, col); disc(c, x - 1, y - 1, 3 * k, col2 || '#ffffff'); disc(c, x - 2 * k, y - 3 * k, 1.5, '#ffffff'); break;
      case 'x': { c.save(); c.translate(x, y); c.rotate(t * 3); c.fillStyle = INK; c.fillRect(-9 * k, -3 * k, 18 * k, 6 * k); c.fillRect(-3 * k, -9 * k, 6 * k, 18 * k); c.rotate(0); c.fillStyle = col; c.fillRect(-8 * k, -2 * k, 16 * k, 4 * k); c.fillRect(-2 * k, -8 * k, 4 * k, 16 * k); c.fillStyle = col2 || '#ffffff'; c.fillRect(-1, -1, 2, 2); c.restore(); break; }
      case 'rock': poly(c, [x - 10 * k, y + 2, x - 7 * k, y - 8 * k, x + 2, y - 10 * k, x + 10 * k, y - 4 * k, x + 9 * k, y + 6 * k, x - 2, y + 9 * k], INK); poly(c, [x - 8 * k, y + 2, x - 6 * k, y - 7 * k, x + 2, y - 8 * k, x + 8 * k, y - 3 * k, x + 7 * k, y + 5 * k, x - 2, y + 7 * k], col); disc(c, x - 3 * k, y - 3 * k, 2 * k, col2 || '#ff9a9a'); break;
      case 'capsid': { const r = 9 * k, P = [], Q = []; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + t * 2; P.push(x + Math.cos(a) * (r + 1), y + Math.sin(a) * (r + 1)); Q.push(x + Math.cos(a) * r, y + Math.sin(a) * r); } poly(c, P, INK); poly(c, Q, col); c.strokeStyle = col2 || '#ffffff'; c.globalAlpha = .7; c.beginPath(); for (let i = 0; i < 6; i += 2) { c.moveTo(x, y); c.lineTo(Q[i * 2], Q[i * 2 + 1]); } c.stroke(); c.globalAlpha = 1; break; }
      case 'spikeball': { c.save(); c.translate(x, y); c.rotate(t * 4); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; poly(c, [Math.cos(a) * 11 * k, Math.sin(a) * 11 * k, Math.cos(a + .3) * 5 * k, Math.sin(a + .3) * 5 * k, Math.cos(a - .3) * 5 * k, Math.sin(a - .3) * 5 * k], col); } c.restore(); disc(c, x, y, 6 * k, INK); disc(c, x, y, 5 * k, col); disc(c, x - 1, y - 2, 1.5, '#ffffff'); break; }
      case 'eye': disc(c, x, y, 12 * k + 1, INK); disc(c, x, y, 12 * k, '#fff0f8'); disc(c, x, y + 1, 7 * k, col); disc(c, x, y + 1, 3.5 * k, INK); disc(c, x - 2 * k, y - 2 * k, 1.5 * k, '#ffffff'); break;
      case 'needle': c.fillStyle = INK; c.fillRect(x - 2, y - 16 * k, 4, 18 * k); poly(c, [x - 3, y, x + 3, y, x, y + 6], INK); c.fillStyle = col; c.fillRect(x - 1, y - 15 * k, 2, 16 * k); poly(c, [x - 2, y, x + 2, y, x, y + 5], col2 || '#ffffff'); break;
      case 'flame': for (let i = 3; i >= 0; i--) disc(c, x, y - i * 4 * k, (6 - i) * k, i > 1 ? '#ff6a2a' : i ? '#ffb040' : '#fff0a0'); disc(c, x, y, 7 * k, col); disc(c, x, y, 4 * k, '#fff0a0'); break;
      case 'gear': { c.save(); c.translate(x, y); c.rotate(t * 6); for (let i = 0; i < 8; i++) { c.save(); c.rotate(i / 8 * TAU); c.fillStyle = INK; c.fillRect(-2 * k, -12 * k, 4 * k, 5 * k); c.fillStyle = col; c.fillRect(-1 * k, -11 * k, 2 * k, 4 * k); c.restore(); } c.restore(); disc(c, x, y, 9 * k, INK); disc(c, x, y, 8 * k, col); disc(c, x, y, 3 * k, INK); break; }
      default: disc(c, x, y, 6 * k + 1, INK); disc(c, x, y, 6 * k, col); disc(c, x - 2 * k, y - 2 * k, 2 * k, col2 || '#ffffff');
    }
  }

  // ───────── 새 효과 종류 ─────────
  // 하늘에서 떨어짐: 그림자가 커지며 표적 → 물체 낙하 → 충돌
  FXK.drop = {
    up(f, dt, C) {
      if (!f.hit && !live(f)) { f.t = f.life; return; }
      if (!f.hit && f.t >= f.T) { f.hit = true; C.ring(f.x, f.y, 2, f.r * 1.3, .3, f.col, 2); C.burst(f.x, f.y, f.big ? 18 : 10, [f.col, '#ffffff'], f.big ? 110 : 70, .35); C.shake(f.big ? 7 : 3); if (f.snd !== false) C.play(f.big ? 'boom' : 'hit'); if (inE(C.p, f.x, f.y, f.r)) C.hurt(1, f.x, f.y); if (f.on) f.on(f, C); }
    },
    floor(c, f, k, t) {
      if (!f.hit) { const q = f.t / f.T; ell(c, f.x, f.y, f.r * (.25 + .75 * q), f.r * .6 * (.25 + .75 * q), INK, .25 + .35 * q); ring(c, f.x, f.y, f.r, f.r * .6, ((t * 12) | 0) % 2 ? '#ff5a8a' : f.col, .55 + .3 * q); }
      else { const q = (f.t - f.T) / Math.max(.01, f.life - f.T); ell(c, f.x, f.y, f.r * .9, f.r * .5, INK, .35 * (1 - q)); }
    },
    air(c, f, k, t) { if (f.hit) return; const q = f.t / f.T, h = f.h0 * (1 - q * q), y = f.y - h; if (h > 30) { c.globalAlpha = .35; c.fillStyle = f.col; c.fillRect(RD(f.x) - 1, RD(y - 26), 2, 22); c.globalAlpha = 1; } drawObj(c, f.kind, f.x, y, f.s, f.col, f.col2, t); }
  };
  // 땅에서 솟는 가시: 갈라짐 예고 → 솟구침
  FXK.spike = {
    up(f, dt, C) {
      if (!f.hit && !live(f)) { f.t = f.life; return; }
      if (!f.hit && f.t >= f.d) { f.hit = true; C.burst(f.x, f.y, 4, [f.col, '#5a3a4a'], 50, .3); if (f.snd) { C.play('hit'); C.shake(2); } if (inE(C.p, f.x, f.y, f.r)) C.hurt(1, f.x, f.y); }
    },
    floor(c, f, k, t) {
      if (f.t < f.d) { const q = f.t / f.d; c.globalAlpha = .35 + .5 * q; c.fillStyle = INK; for (let i = 0; i < 3; i++) { const a = f.a0 + i * 2.1; c.fillRect(RD(f.x + Math.cos(a) * f.r * .5 * q), RD(f.y + Math.sin(a) * f.r * .3 * q), 2, 1); c.fillRect(RD(f.x + Math.cos(a) * f.r * q), RD(f.y + Math.sin(a) * f.r * .6 * q), 2, 1); } c.globalAlpha = 1; if (q > .5 && ((t * 14) | 0) % 2) ell(c, f.x, f.y, f.r * .7, f.r * .4, f.col, .35); }
      else ell(c, f.x, f.y, f.r * .7, f.r * .4, INK, .5);
    },
    air(c, f, k, t) {
      if (f.t < f.d) return; const e = f.t - f.d, rise = e < .07 ? e / .07 : e < .3 ? 1 : Math.max(0, 1 - (e - .3) / .2), h = f.h * rise, w = f.r * .75;
      if (h < 1) return; const x = RD(f.x), y = RD(f.y);
      poly(c, [x - w - 1, y + 1, x + w + 1, y + 1, x, y - h - 2], INK); poly(c, [x - w, y, x + w, y, x, y - h], f.col); poly(c, [x - w * .3, y, x, y - h, x - w * .1, y], '#ffffff');
    }
  };
  // 바닥을 타고 번지는 충격파(틈이 있을 수 있음)
  FXK.shock = {
    up(f, dt, C) {
      if (f.hit || !live(f)) return; const r = lerp(f.r0, f.r1, f.t / f.life), dx = C.p.x - f.x, dy = (C.p.y - f.y) / .6, d = hyp(dx, dy);
      if (Math.abs(d - r) < f.w / 2 + C.p.r) { const a = Math.atan2(dy, dx); if (!(f.gaps || []).some(g => Math.abs(BG.angDiff(a, g)) < (f.gw || .45))) { f.hit = true; C.hurt(1, f.x, f.y); } }
    },
    floor(c, f, k, t) {
      const r = lerp(f.r0, f.r1, k), N = 72; c.globalAlpha = .85 * (1 - k * .6); c.strokeStyle = f.col; c.lineWidth = f.w; c.beginPath();
      let pen = false; for (let i = 0; i <= N; i++) { const a = i / N * TAU, gap = (f.gaps || []).some(g => Math.abs(BG.angDiff(a, g)) < (f.gw || .45)); if (gap) { pen = false; continue; } const x = f.x + Math.cos(a) * r, y = f.y + Math.sin(a) * r * .6; if (!pen) { c.moveTo(x, y); pen = true; } else c.lineTo(x, y); }
      c.stroke(); c.strokeStyle = '#ffffff'; c.lineWidth = 1; c.globalAlpha = .5 * (1 - k); c.stroke(); c.globalAlpha = 1;
    }
  };
  // 땅에서 솟는 기둥(분출)
  FXK.pillar = {
    up(f, dt, C) { if (!f.hit && !live(f) && f.t < f.d) { f.t = f.life; return; } if (!f.hit && f.t >= f.d) { if (f.t < f.d + .05) { C.play('boom'); C.shake(3); C.burst(f.x, f.y, 10, [f.col, '#ffffff'], 90, .4); } if (inE(C.p, f.x, f.y, f.r)) { f.hit = true; C.hurt(1, f.x, f.y); } if (f.t > f.d + .35) f.hit = true; } },
    floor(c, f, k, t) { if (f.t < f.d) { const q = f.t / f.d; ell(c, f.x, f.y, f.r, f.r * .6, f.col, .15 + .25 * q); ring(c, f.x, f.y, f.r, f.r * .6, f.col, .6 + .3 * Math.sin(t * 20)); if (rnd() < .3) { const a = rnd() * TAU; disc(c, f.x + Math.cos(a) * f.r * .6, f.y + Math.sin(a) * f.r * .35, 1, '#ffffff'); } } },
    air(c, f, k, t) { if (f.t < f.d) return; const e = (f.t - f.d) / (f.life - f.d), h = 150 * Math.min(1, e * 6), w = f.r * (1 - e * .6); c.globalAlpha = 1 - e; c.fillStyle = f.col; c.fillRect(RD(f.x - w), RD(f.y - h), RD(w * 2), RD(h)); c.fillStyle = '#ffffff'; c.fillRect(RD(f.x - w * .35), RD(f.y - h), RD(Math.max(1, w * .5)), RD(h)); c.globalAlpha = 1; ell(c, f.x, f.y, w, w * .6, f.col, 1 - e); }
  };
  // 보스가 땅속을 지나갈 때 흙더미
  FXK.mound = {
    up(f, dt, C) { const o = f.o; if (!o || o.dead || !o.hide) { f.t = f.life; return; } if (rnd() < .5) C.part(o.x + (rnd() - .5) * 14, o.y + 2, (rnd() - .5) * 30, -20 - rnd() * 30, rnd() < .5 ? f.col : '#6a4a5a', .4, 1, 120); },
    floor(c, f, k, t) { const o = f.o; if (!o || !o.hide) return; const w = 14 + Math.sin(t * 18) * 1.5; ell(c, o.x, o.y + 2, w + 2, 7, INK, .7); ell(c, o.x, o.y + 1, w, 5, '#4a3046', 1); ell(c, o.x - 3, o.y - 1, 5, 2, f.col, .8); for (let i = 0; i < 3; i++) c.fillRect(RD(o.x - 9 + i * 8), RD(o.y + 4 + (i % 2)), 3, 1); }
  };
  // 도약 표적(그림자를 따라다니는 조준점)
  FXK.lock = {
    up(f) { const o = f.o; if (!o || o.dead || (f.t > .15 && !(o.z > 0))) f.t = f.life; },
    floor(c, f, k, t) { const o = f.o; if (!o) return; const r = o.r + 8, red = f.locked; ring(c, o.x, o.y + 4, r, r * .6, red ? '#ff2a4a' : '#ffd0e0', .8, 2); ell(c, o.x, o.y + 4, r * (red ? 1 : .6), r * .6 * (red ? 1 : .6), red ? '#ff2a4a' : INK, red ? .3 + .2 * Math.sin(t * 30) : .35); c.fillStyle = red ? '#ff2a4a' : '#ffffff'; c.fillRect(RD(o.x - r - 3), RD(o.y + 4), 4, 1); c.fillRect(RD(o.x + r), RD(o.y + 4), 4, 1); }
  };
  // 빨아들이는 소용돌이
  FXK.vortex = {
    up(f, dt, C) { const o = f.o; if (!o || o.dead) { f.t = f.life; return; } f.x = o.x; f.y = o.y; const dx = o.x - C.p.x, dy = o.y - C.p.y, d = hyp(dx, dy) || 1; if (d < f.r && d > 8) { const s = f.pull * Math.min(1, f.t * 2) * (1 - d / f.r * .4) * dt * (f.push ? -1 : 1); C.p.x += dx / d * s; C.p.y += dy / d * s; C.collideP(); } },
    floor(c, f, k, t) { const fade = Math.min(1, f.t * 3, (f.life - f.t) * 3); c.globalAlpha = .45 * fade; c.strokeStyle = f.col; for (let i = 0; i < 4; i++) { c.beginPath(); for (let j = 0; j <= 20; j++) { const q = j / 20, r = 12 + q * f.r * .8, a = i / 4 * TAU + q * 2.6 * (f.push ? -1 : 1) - t * 4 * (f.push ? -1 : 1); const x = f.x + Math.cos(a) * r, y = f.y + Math.sin(a) * r * .6; if (!j) c.moveTo(x, y); else c.lineTo(x, y); } c.stroke(); } c.globalAlpha = 1; }
  };
  // 안전 지대: 원 밖 전체가 터진다
  FXK.safe = {
    up(f, dt, C) { if (!live(f)) { f.t = f.life; return; } if (!f.hit && f.t >= f.d) { f.hit = true; C.shake(12); C.play('boom'); for (const z of f.zones) C.ring(z.x, z.y, 4, z.r, .4, '#9dffb0', 2); C.ring(f.x, f.y, 20, 300, .6, f.col, 4); if (!f.zones.some(z => inE(C.p, z.x, z.y, z.r - C.p.r - 1))) C.hurt(1, C.p.x, C.p.y - 6); } },
    floor(c, f, k, t) {
      if (f.t < f.d) { const q = f.t / f.d; ell(c, f.x, f.y, f.R, f.R * .6, f.col, .08 + .22 * q + (q > .7 && ((t * 12) | 0) % 2 ? .1 : 0)); for (const z of f.zones) { ell(c, z.x, z.y, z.r, z.r * .6, '#1a3a2a', .85); ring(c, z.x, z.y, z.r, z.r * .6, '#9dffb0', .9, 2); c.globalAlpha = .9; c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.beginPath(); c.ellipse(RD(z.x), RD(z.y), z.r + 3, (z.r + 3) * .6, 0, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - q)); c.stroke(); c.lineWidth = 1; c.globalAlpha = 1; } }
      else { const q = (f.t - f.d) / (f.life - f.d); ell(c, f.x, f.y, f.R, f.R * .6, '#ffffff', .35 * (1 - q)); }
    }
  };
  // 분신(맞지 않는 환영). act가 탄을 쏜다
  FXK.ghost = {
    up(f, dt, C) { if (!live(f)) { f.t = f.life; return; } if (f.act) f.act(f, dt, C); },
    air(c, f, k, t) { const img = SPR.get(f.spr, 'walk', Math.floor(t * 7)); c.globalAlpha = (.35 + .2 * Math.sin(t * 16)) * Math.min(1, (1 - k) * 4, f.t * 4); c.drawImage(img, RD(f.x - img.width / 2 + Math.sin(t * 40) * (k > .8 ? 2 : 0)), RD(f.y - 2 - img.height / 2)); c.globalAlpha = 1; }
  };
  // 돌아다니는 회오리
  FXK.tornado = {
    up(f, dt, C) { if (!live(f)) { f.t = f.life; return; } const a = Math.atan2(C.p.y - f.y, C.p.x - f.x); f.vx = lerp(f.vx, Math.cos(a) * f.spd, dt * .8); f.vy = lerp(f.vy, Math.sin(a) * f.spd, dt * .8); const nx = f.x + f.vx * dt, ny = f.y + f.vy * dt; if (C.solid(nx, f.y)) f.vx *= -1; else f.x = nx; if (C.solid(f.x, ny)) f.vy *= -1; else f.y = ny; f.cd = (f.cd || 0) - dt; if (f.cd <= 0 && f.t > .5 && inE(C.p, f.x, f.y, f.r)) { f.cd = 1; C.hurt(1, f.x, f.y); } if (rnd() < .4) C.part(f.x + (rnd() - .5) * f.r * 2, f.y, (rnd() - .5) * 40, -40 - rnd() * 40, f.col, .5); },
    floor(c, f) { ell(c, f.x, f.y, f.r, f.r * .6, INK, .4); },
    air(c, f, k, t) { const fade = Math.min(1, f.t * 3, (f.life - f.t) * 3); for (let i = 0; i < 7; i++) { const q = i / 6, w = f.r * (.4 + q * .9), y = f.y - q * 42, ox = Math.sin(t * 9 + i) * 3 * q; c.globalAlpha = fade * .7; c.strokeStyle = i % 2 ? f.col : '#ffffff'; c.beginPath(); c.ellipse(RD(f.x + ox), RD(y), w, w * .35, 0, t * 8 + i, t * 8 + i + 4.6); c.stroke(); } c.globalAlpha = 1; }
  };
  // 굴러오는 물체
  FXK.roller = {
    up(f, dt, C) { if (f.t < f.wait) return; f.x += f.vx * dt; f.y += f.vy * dt; if (!f.hit && inE(C.p, f.x, f.y, f.r)) { f.hit = true; C.hurt(1, f.x, f.y); } if (rnd() < .3) C.part(f.x - f.vx * .05, f.y + 4, 0, -10, '#6a4a5a', .3); },
    floor(c, f) { if (f.t >= f.wait) ell(c, f.x, f.y + 6, f.r, f.r * .4, INK, .45); },
    air(c, f, k, t) { if (f.t >= f.wait) drawObj(c, f.kind, f.x, f.y - 2, f.s, f.col, f.col2, t * (f.vx < 0 ? -1 : 1)); }
  };
  // 땅에 남는 장애물(혈전 덩어리 등): 닿으면 피해
  FXK.rock = {
    up(f, dt, C) { f.cd = (f.cd || 0) - dt; if (f.cd <= 0 && inE(C.p, f.x, f.y, f.r * .8)) { f.cd = 1; C.hurt(1, f.x, f.y); } },
    floor(c, f) { ell(c, f.x, f.y + 4, f.r, f.r * .45, INK, .5); },
    air(c, f, k, t) { const sh = f.life - f.t < 1 ? (((t * 16) | 0) % 2 ? 1 : -1) : 0; drawObj(c, 'rock', f.x + sh, f.y - 4, f.s || 1.6, f.col, f.col2, 0); }
  };
  // 자라나 터지는 씨앗
  FXK.seed = {
    up(f, dt, C) { if (!f.hit && !live(f)) { f.t = f.life; return; } if (!f.hit && f.t >= f.d) { f.hit = true; C.play('enemyShot'); C.burst(f.x, f.y, 10, [f.col, '#ffffff'], 70, .3); const a0 = rnd() * TAU; for (let i = 0; i < f.n; i++) C.eshot(f.x, f.y - 3, a0 + i / f.n * TAU, f.spd || 62, {r: 3, col: f.col}); if (f.on) f.on(f, C); } },
    floor(c, f, k, t) { if (f.hit) return; const q = f.t / f.d, s = 2 + q * 5 + (q > .75 ? Math.sin(t * 40) : 0); ell(c, f.x, f.y + 2, s + 2, (s + 2) * .5, INK, .5); disc(c, f.x, f.y - s * .5, s + 1, INK); disc(c, f.x, f.y - s * .5, s, f.col); disc(c, f.x - 1, f.y - s * .8, Math.max(1, s * .35), '#ffffff'); if (q > .4) { c.fillStyle = f.col; c.fillRect(RD(f.x), RD(f.y - s * 1.6 - 3), 1, 3); } }
  };
  // 낙뢰
  FXK.bolt = {
    up(f, dt, C) { if (!f.hit && !live(f)) { f.t = f.life; return; } if (!f.hit && f.t >= f.d) { f.hit = true; C.shake(4); C.play('beam'); C.burst(f.x, f.y, 10, [f.col, '#ffffff'], 80, .3); if (inE(C.p, f.x, f.y, f.r)) C.hurt(1, f.x, f.y); } },
    floor(c, f, k, t) { if (f.t < f.d) { const q = f.t / f.d; ring(c, f.x, f.y, f.r, f.r * .6, f.col, .5 + .4 * q); ell(c, f.x, f.y, f.r * q, f.r * .6 * q, f.col, .25); } else ell(c, f.x, f.y, f.r * .8, f.r * .45, INK, .5); },
    air(c, f, k, t) { if (f.t < f.d) return; const e = (f.t - f.d) / (f.life - f.d); c.globalAlpha = 1 - e; c.strokeStyle = '#ffffff'; c.lineWidth = 3; c.beginPath(); let x = f.x; c.moveTo(x, f.y - 220); for (let i = 1; i <= 8; i++) { x = f.x + (i < 8 ? (rnd() - .5) * 14 : 0); c.lineTo(x, f.y - 220 + i * 220 / 8); } c.stroke(); c.strokeStyle = f.col; c.lineWidth = 1; c.stroke(); c.globalAlpha = 1; }
  };
  // 바닥 타일 붕괴
  FXK.tile = {
    up(f, dt, C) { if (!f.hit && !live(f)) { f.t = f.life; return; } if (!f.hit && f.t >= f.d) { f.hit = true; if (f.snd) { C.play('boom'); C.shake(4); } const h = f.s / 2; if (Math.abs(C.p.x - f.x) < h + 1 && Math.abs(C.p.y - f.y) < h + 1) C.hurt(1, f.x, f.y); } },
    floor(c, f, k, t) { const h = f.s / 2 - 1, x = RD(f.x - h), y = RD(f.y - h), w = RD(h * 2); if (f.t < f.d) { const q = f.t / f.d; c.globalAlpha = .15 + .35 * q; c.fillStyle = f.col; c.fillRect(x, y, w, w); c.globalAlpha = .9; c.strokeStyle = ((t * 12) | 0) % 2 && q > .6 ? '#ffffff' : f.col; c.strokeRect(x + .5, y + .5, w - 1, w - 1); c.globalAlpha = 1; } else { const q = (f.t - f.d) / (f.life - f.d); c.globalAlpha = .7 * (1 - q); c.fillStyle = INK; c.fillRect(x, y, w, w); c.globalAlpha = 1; } },
    air(c, f, k, t) { if (f.t < f.d) return; const e = f.t - f.d, rise = e < .06 ? e / .06 : Math.max(0, 1 - (e - .2) / .3); if (rise <= 0) return; for (let i = 0; i < 4; i++) { const x = RD(f.x - f.s / 4 + (i % 2) * f.s / 2), y = RD(f.y - f.s / 4 + (i >> 1) * f.s / 2 + 4), h = 12 * rise; poly(c, [x - 4, y, x + 4, y, x, y - h - 1], INK); poly(c, [x - 3, y, x + 3, y, x, y - h], f.col); } }
  };

  // ───────── 탄 동작 ─────────
  const BF = {
    // 날아가다 갈라짐(세대 수만큼 다시 갈라짐)
    split(b, dt, p, eshot) { const d = b.d; if (b.ft < d.at) return; b.dead = true; const a0 = Math.atan2(b.vy, b.vx), sp = hyp(b.vx, b.vy); for (let i = 0; i < d.n; i++) eshot(b.x, b.y, a0 + (i - (d.n - 1) / 2) * d.spread, sp * 1.08, {r: Math.max(2, b.r - 1), col: b.col, big: false, fn: d.gen > 1 ? BF.split : null, d: d.gen > 1 ? {...d, gen: d.gen - 1} : null}); },
    // 멈췄다가 플레이어를 향해 다시 출발
    stopgo(b, dt, p) { const d = b.d; if (b.ft < d.t1) { const k = Math.max(0, 1 - dt * 3.2); b.vx *= k; b.vy *= k; } else if (b.ft < d.t1 + d.wait) { b.vx = b.vy = 0; } else { const a = Math.atan2(p.y - b.y, p.x - b.x) + (d.jit || 0) * (rnd() - .5); b.vx = Math.cos(a) * d.spd; b.vy = Math.sin(a) * d.spd; b.fn = null; } },
    // 나갔다가 출발점으로 되돌아옴
    boomer(b, dt) { const d = b.d; if (b.ft < d.t) return; const dx = d.cx - b.x, dy = d.cy - b.y, dist = hyp(dx, dy) || 1; if (b.ft > d.t + .2 && dist < 8) { b.dead = true; return; } b.vx = lerp(b.vx, dx / dist * d.spd, dt * 3); b.vy = lerp(b.vy, dy / dist * d.spd, dt * 3); },
    // 플레이어 쪽으로 천천히 꺾임
    home(b, dt, p) { const d = b.d; if (b.ft > d.until) { b.fn = null; return; } const a = Math.atan2(b.vy, b.vx), want = Math.atan2(p.y - b.y, p.x - b.x), na = a + Math.max(-d.turn * dt, Math.min(d.turn * dt, BG.angDiff(want, a))), sp = hyp(b.vx, b.vy); b.vx = Math.cos(na) * sp; b.vy = Math.sin(na) * sp; },
    // 일정하게 휘어짐
    curve(b, dt) { const a = Math.atan2(b.vy, b.vx) + b.d.w * dt, sp = hyp(b.vx, b.vy); b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp; },
    // 좌우로 물결치며 나아감(나선 가닥)
    wave(b) { const d = b.d, s = Math.cos(b.ft * d.f + d.ph) * d.amp * d.f; b.vx = Math.cos(d.a) * d.spd - Math.sin(d.a) * s; b.vy = Math.sin(d.a) * d.spd + Math.cos(d.a) * s; },
    // 보스 둘레를 돌다가 풀려남
    orbit(b, dt, p) { const d = b.d; if (b.ft < d.rel) { d.a += d.w * dt; d.rad += d.grow * dt; const o = d.o; b.x = o.x + Math.cos(d.a) * d.rad; b.y = o.y + Math.sin(d.a) * d.rad * .8; b.vx = b.vy = 0; return; } const a = d.aim ? Math.atan2(p.y - b.y, p.x - b.x) : d.a; b.vx = Math.cos(a) * d.spd; b.vy = Math.sin(a) * d.spd; b.fn = null; }
  };

  // ───────── 공용 ─────────
  const P2n = (o, P2, def) => (o.n || def) + (P2 ? (o.p2 !== undefined ? o.p2 : Math.ceil((o.n || def) * .4)) : 0);
  const near = (K, x, y, r0, r1) => { const a = rnd() * TAU, r = r0 + rnd() * (r1 - r0); return K.nearFloor(x + Math.cos(a) * r, y + Math.sin(a) * r); };
  const ok = (K, x, y) => !K.solid(x, y) && !K.solid(x + 6, y) && !K.solid(x - 6, y);
  function spikeAt(K, x, y, d, o, i) { if (!ok(K, x, y)) return false; K.fx({k: 'spike', x, y, d, life: d + .55, r: o.r || 9, h: o.h || 26, col: o.col || '#ff6a9a', o: K.e, a0: rnd() * TAU, snd: i % 4 === 0}); return true; }
  // 충돌했을 때 일어나는 일
  const ON = {
    ring: (K, o) => (f, C) => { const n = o.ring, a0 = rnd() * TAU; for (let i = 0; i < n; i++) C.eshot(f.x, f.y, a0 + i / n * TAU, o.rspd || 60, {r: 3, col: o.col}); },
    pool: (K, o) => f => K.epool(f.x, f.y, o.pr || 18, o.pool, o.col),
    spawn: (K, o) => f => { if (rnd() < (o.chance || 1) && K.count() < 10) K.spawn(o.spawn, f.x, f.y, .4); },
    rock: (K, o) => f => K.fx({k: 'rock', x: f.x, y: f.y, r: 14, life: o.rock, col: o.col, col2: o.col2}),
    spikes: (K, o) => f => { for (let i = 0; i < o.spikes; i++) { const a = i / o.spikes * TAU; spikeAt(K, f.x + Math.cos(a) * 22, f.y + Math.sin(a) * 14, .35, o, i); } }
  };
  const onFor = (K, o) => o.on ? ON[o.on](K, o) : null;

  // 이동 중 정해진 자리들
  function placeFor(mode, i, N, K, e, s, o) {
    const p = K.p, c = s.c;
    switch (mode) {
      case 'track': return {x: p.x, y: p.y};
      case 'ring': { const a = i / N * TAU + s.a0; return {x: c.x + Math.cos(a) * (o.rad || 70), y: c.y + Math.sin(a) * (o.rad || 70) * .7}; }
      case 'ringIn': { const per = o.per || 8, ri = Math.floor(i / per), a = (i % per) / per * TAU + ri * .4 + s.a0, r = Math.max(14, (o.rad || 110) - ri * (o.step || 34)); return {x: c.x + Math.cos(a) * r, y: c.y + Math.sin(a) * r * .7}; }
      case 'line': { const g = o.gap || 26, k = i - (N - 1) / 2; return {x: c.x + Math.cos(s.la) * g * k, y: c.y + Math.sin(s.la) * g * k}; }
      case 'spiral': { const a = i * .75 + s.a0, r = 20 + i * (o.step || 9); return {x: c.x + Math.cos(a) * r, y: c.y + Math.sin(a) * r * .7}; }
      case 'grid': return s.cells[i] || {x: p.x, y: p.y};
      case 'scatter': return near(K, c.x, c.y, 0, o.spread || 170);
      default: return near(K, p.x, p.y, 0, o.spread || 70);
    }
  }
  function gridCells(K, c, o, P2) { const S = o.S || 40, L = [], par = rnd() < .5 ? 0 : 1; for (let iy = -2; iy <= 2; iy++) for (let ix = -3; ix <= 3; ix++) if (((ix + iy) & 1) === par) L.push({x: c.x + ix * S, y: c.y + iy * S * .75}); if (P2 && o.both) for (let iy = -2; iy <= 2; iy++) for (let ix = -3; ix <= 3; ix++) if (((ix + iy) & 1) !== par) L.push({x: c.x + ix * S, y: c.y + iy * S * .75, late: true}); return L; }
  const idle = [0, 0];

  // ───────── 패턴 모음 ─────────
  const L = {
    // 하늘에서 물체가 떨어진다
    sky: o => (e, dt, K, P2, s) => {
      if (!s.init) { s.init = true; s.c = {x: K.p.x, y: K.p.y}; s.a0 = rnd() * TAU; s.la = K.toP + Math.PI / 2; if (o.mode === 'grid') s.cells = gridCells(K, s.c, o, P2); s.N = o.mode === 'grid' ? s.cells.length : P2n(o, P2, 6); K.play('charge'); }
      const int = o.int !== undefined ? o.int : .22, T = o.T || 1;
      while (e.n < s.N && e.pt >= e.n * int + (s.cells && s.cells[e.n] && s.cells[e.n].late ? 1.2 : 0)) { const pt = placeFor(o.mode, e.n, s.N, K, e, s, o); e.n++; if (!ok(K, pt.x, pt.y)) continue; K.fx({k: 'drop', x: pt.x, y: pt.y, T, life: T + .4, r: o.r || 15, kind: o.kind || 'orb', col: o.col || '#ff8ab0', col2: o.col2, s: o.s || 1, h0: o.h0 || 240, big: o.big, o: e, snd: o.mode === 'grid' || int < .1 ? e.n % 3 === 0 : true, on: onFor(K, o)}); }
      if (e.pt > s.N * int + T + (s.cells && P2 && o.both ? 1.4 : .4)) K.endPat(e, o.cd || 1);
      return o.move ? [Math.cos(K.toP) * 20, Math.sin(K.toP) * 20] : idle;
    },
    // 땅에서 가시가 솟는다
    erupt: o => (e, dt, K, P2, s) => {
      const mode = o.mode || 'line';
      if (!s.init) {
        s.init = true; K.play('charge'); K.shake(3);
        if (mode === 'line' || mode === 'star') { const lines = (o.lines || 1) + (P2 ? (o.p2 !== undefined ? o.p2 : 1) : 0), base = mode === 'star' ? rnd() * TAU : K.toP; let k = 0;
          for (let l = 0; l < lines; l++) { const a = mode === 'star' ? base + l / lines * TAU : base + (l - (lines - 1) / 2) * (o.spread || .45); for (let i = 0; i < (o.len || 12); i++) { const r = 26 + i * (o.gap || 18); if (!spikeAt(K, e.x + Math.cos(a) * r, e.y + Math.sin(a) * r * .75, (o.d || .55) + i * (o.step || .045), o, k++)) break; } }
          if (o.twice) s.second = true; }
        if (mode === 'ringIn') { const rings = (o.rings || 3) + (P2 ? 1 : 0), c = {x: K.p.x, y: K.p.y}; let k = 0; for (let ri = 0; ri < rings; ri++) { const r = (o.rad || 100) - ri * (o.stepR || 28), n = Math.max(5, Math.round(r / 9)); for (let i = 0; i < n; i++) { const a = i / n * TAU + ri * .3; spikeAt(K, c.x + Math.cos(a) * r, c.y + Math.sin(a) * r * .7, .7 + ri * (o.ringT || .45), o, k++); } } }
        if (mode === 'cross') { const c = {x: K.p.x, y: K.p.y}; let k = 0; for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let i = 0; i < 9; i++) spikeAt(K, c.x + ax * i * 18, c.y + ay * i * 14, .7 + i * .04, o, k++); }
        if (mode === 'field') { const n = P2n(o, P2, 14); for (let i = 0; i < n; i++) { const pt = near(K, K.p.x, K.p.y, 0, o.spread || 130); spikeAt(K, pt.x, pt.y, .6 + rnd() * .9, o, i); } }
      }
      if (mode === 'star' && s.second && e.pt > .9) { s.second = false; const lines = (o.lines || 4) + (P2 ? 1 : 0), base = rnd() * TAU; let k = 0; for (let l = 0; l < lines; l++) { const a = base + (l + .5) / lines * TAU; for (let i = 0; i < (o.len || 12); i++) { const r = 26 + i * (o.gap || 18); if (!spikeAt(K, e.x + Math.cos(a) * r, e.y + Math.sin(a) * r * .75, .55 + i * (o.step || .045), o, k++)) break; } } K.play('charge'); }
      if (mode === 'under') { const times = P2n({n: o.times || 4, p2: o.p2}, P2, 4), int = o.int || .55; while (e.n < times && e.pt >= e.n * int) { e.n++; const c = K.p, m = o.cluster || 1; for (let i = 0; i < m; i++) { const a = i / m * TAU + e.n, r = m > 1 ? 14 : 0; spikeAt(K, c.x + Math.cos(a) * r, c.y + Math.sin(a) * r * .6, o.d || .6, {...o, r: o.r || 12, h: o.h || 34}, i ? 1 : 0); } if (e.n % 2) K.play('charge'); } if (e.pt > times * int + 1) K.endPat(e, o.cd || 1); return idle; }
      if (e.pt > (o.dur || 2)) K.endPat(e, o.cd || 1);
      return idle;
    },
    // 땅에서 기둥이 솟는다(분출)
    geyser: o => (e, dt, K, P2, s) => {
      const mode = o.mode || 'track', times = P2n({n: o.times || o.n || 4, p2: o.p2}, P2, 4), int = o.int !== undefined ? o.int : .5;
      if (!s.init) { s.init = true; s.c = {x: K.p.x, y: K.p.y}; s.a0 = rnd() * TAU; K.play('charge'); }
      while (e.n < times && e.pt >= e.n * int) { let pt; if (mode === 'ring') { const a = e.n / times * TAU + s.a0; pt = {x: s.c.x + Math.cos(a) * (o.rad || 60), y: s.c.y + Math.sin(a) * (o.rad || 60) * .7}; } else if (mode === 'random') pt = near(K, K.p.x, K.p.y, 0, o.spread || 150); else pt = {x: K.p.x, y: K.p.y}; e.n++; if (ok(K, pt.x, pt.y)) K.fx({k: 'pillar', x: pt.x, y: pt.y, r: o.r || 15, d: o.d || .8, life: (o.d || .8) + .5, col: o.col || '#ffb040', o: e}); }
      if (e.pt > times * int + 1.4) K.endPat(e, o.cd || 1);
      return idle;
    },
    // 땅속으로 파고들어 쫓아온 뒤 솟구친다
    burrow: o => (e, dt, K, P2, s) => {
      s.ph = s.ph || 0; s.k = s.k || 0; s.tt = (s.tt || 0) + dt; const times = (o.times || 1) + (P2 ? (o.p2 !== undefined ? o.p2 : 1) : 0);
      if (s.ph === 0) { if (s.tt < dt * 1.5) { K.play('dash'); K.burst(e.x, e.y, 14, [o.col || '#c89070', '#6a4a5a'], 80, .4); } e.z = -Math.min(1, s.tt / .3) * 10; if (s.tt > .3) { e.hide = true; e.z = 0; K.fx({k: 'mound', o: e, life: 99, col: o.col || '#c89070'}); s.ph = 1; s.tt = 0; } return idle; }
      if (s.ph === 1) { const dur = o.dur || 1.5; if (o.trail) { s.tr = (s.tr || 0) + dt; if (s.tr > .11) { s.tr = 0; spikeAt(K, e.x, e.y, .45, o, 1); } } if (s.tt > dur) { s.ph = 2; s.tt = 0; K.warn(e.x, e.y, e.r + 12, .55, false); K.play('charge'); } const a = K.toP, sp = (o.spd || 110) * (K.dP < 10 ? .2 : 1); return [Math.cos(a) * sp, Math.sin(a) * sp]; }
      if (s.ph === 2) { if (s.tt > .55) { s.ph = 3; s.tt = 0; e.hide = false; K.shake(8); K.play('boom'); K.burst(e.x, e.y, 24, [o.col || '#c89070', '#ffffff'], 120, .5); if (inE(K.p, e.x, e.y, e.r + 12)) K.hurt(1, e.x, e.y); const n = (o.n || 10) + (P2 ? 4 : 0); for (let i = 0; i < n; i++) K.eshot(e.x, e.y, i / n * TAU + s.k * .2, o.spd2 || 64, {r: 3, col: o.col}); const sp = o.spikes || 0; for (let i = 0; i < sp; i++) { const a = i / sp * TAU; spikeAt(K, e.x + Math.cos(a) * 30, e.y + Math.sin(a) * 20, .25, o, i); } } return idle; }
      if (s.tt > .45) { s.k++; if (s.k < times) { s.ph = 0; s.tt = 0; } else K.endPat(e, o.cd || 1); }
      return idle;
    },
    // 높이 뛰어올라 그림자를 따라오다 내려찍는다
    leap: o => (e, dt, K, P2, s) => {
      s.ph = s.ph || 0; s.k = s.k || 0; s.tt = (s.tt || 0) + dt; const times = (o.times || 1) + (P2 ? (o.p2 || 0) : 0), H = 270;
      if (s.ph === 0) { if (s.tt > .35) { s.ph = 1; s.tt = 0; K.play('dash'); K.burst(e.x, e.y, 12, ['#ffffff', o.col || '#ffd0e0'], 70, .3); s.L = K.fx({k: 'lock', o: e, life: 99}); } return idle; }
      if (s.ph === 1) { e.z = H * Math.min(1, s.tt / .4) ** .6; if (s.tt > .4) { s.ph = 2; s.tt = 0; } return idle; }
      if (s.ph === 2) { const dx = K.p.x - e.x, dy = K.p.y - e.y; if (s.tt > (o.track || 1.1)) { s.ph = 3; s.tt = 0; s.L.locked = true; K.play('charge'); } const sp = Math.min(300, hyp(dx, dy) * 7); const a = Math.atan2(dy, dx); return [Math.cos(a) * sp, Math.sin(a) * sp]; }
      if (s.ph === 3) { if (s.tt > (o.lock || .45)) { s.ph = 4; s.tt = 0; } return idle; }
      if (s.ph === 4) { e.z = H * Math.max(0, 1 - s.tt / .2); if (s.tt > .2) { e.z = 0; s.ph = 5; s.tt = 0; K.shake(12); K.play('boom'); K.burst(e.x, e.y, 26, [o.col || '#ffd0e0', '#ffffff'], 140, .5); if (inE(K.p, e.x, e.y, e.r + 16)) K.hurt(1, e.x, e.y); const sh = (o.shocks || 1) + (P2 ? 1 : 0); for (let i = 0; i < sh; i++) K.fx({k: 'shock', x: e.x, y: e.y + 4, r0: e.r, r1: o.r1 || 230, t: -i * .3, life: (o.slife || 1.3) + i * .3, w: 7, col: o.col || '#ffd0e0', o: e, gaps: o.gaps ? [rnd() * TAU] : null}); const n = o.n || 0; for (let i = 0; i < n; i++) K.eshot(e.x, e.y, i / n * TAU, 60, {r: 3, col: o.col}); const sp = o.spikes || 0; for (let i = 0; i < sp; i++) { const a = i / sp * TAU; spikeAt(K, e.x + Math.cos(a) * 34, e.y + Math.sin(a) * 22, .15, o, i); } } return idle; }
      if (s.tt > .5) { s.k++; if (s.k < times) { s.ph = 0; s.tt = 0; } else K.endPat(e, o.cd || 1.1); }
      return idle;
    },
    // 제자리 내려찍기 → 바닥을 타고 퍼지는 충격파
    stomp: o => (e, dt, K, P2, s) => {
      const times = (o.times || 2) + (P2 ? (o.p2 !== undefined ? o.p2 : 1) : 0), int = o.int || .75;
      if (e.pt >= e.n * int + .45 && e.n < times) { e.n++; K.shake(7); K.play('boom'); K.burst(e.x, e.y, 14, [o.col || '#ff8ac0', '#ffffff'], 90, .35); const g = o.gaps ? Array.from({length: o.gaps}, (_, i) => K.toP + Math.PI + i * TAU / o.gaps + (rnd() - .5) * .8) : null; K.fx({k: 'shock', x: e.x, y: e.y + 4, r0: e.r, r1: o.r1 || 260, life: o.slife || 1.5, w: o.w || 7, col: o.col || '#ff8ac0', gaps: g, gw: o.gw || .5, o: e}); }
      if (e.n < times && e.pt >= e.n * int && e.pt < e.n * int + .45) e.z = Math.sin((e.pt - e.n * int) / .45 * Math.PI) * 14; else e.z = 0;
      if (e.pt > times * int + 1) { e.z = 0; K.endPat(e, o.cd || 1); }
      return idle;
    },
    // 빨아들이는(또는 밀어내는) 소용돌이 + 탄
    vortex: o => (e, dt, K, P2, s) => {
      const dur = (o.dur || 2.6) + (P2 ? .6 : 0);
      if (!s.init) { s.init = true; K.fx({k: 'vortex', o: e, x: e.x, y: e.y, life: dur, r: o.r || 230, pull: o.pull || 42, push: o.push, col: o.col || '#9dff6a'}); K.play('charge'); s.a = rnd() * TAU; }
      s.a += dt * (o.rot || 1.6); s.c = (s.c || 0) + dt;
      if (s.c > (o.int || .16) && e.pt < dur) { s.c = 0; const arms = (o.arms || 3) + (P2 ? 1 : 0);
        for (let i = 0; i < arms; i++) { const a = s.a + i / arms * TAU; if (o.inward) { const R = 190, sp = o.spd || 70, bx = e.x + Math.cos(a) * R, by = e.y + Math.sin(a) * R * .8; if (!K.solid(bx, by)) K.eshot(bx, by, Math.atan2(e.y - by, e.x - bx) + .25, sp, {r: 3, col: o.col, life: R / sp, ghost: true}); } else K.eshot(e.x, e.y, a, o.spd || 62, {r: 3, col: o.col, fn: o.curve ? BF.curve : null, d: o.curve ? {w: o.curve} : null}); }
        if ((e.n++) % 4 === 0) K.play('enemyShot'); }
      if (e.pt > dur + .3) K.endPat(e, o.cd || 1);
      return idle;
    },
    // 안전 지대 밖이 모두 터진다
    safe: o => (e, dt, K, P2, s) => {
      const d = o.d || 2.3;
      if (!s.init) { s.init = true; const n = Math.max(1, (o.zones || 2) - (P2 ? 1 : 0)), Z = []; for (let i = 0; i < n; i++) { let pt, tries = 0; do { pt = near(K, K.p.x, K.p.y, 50, 140); tries++; } while (tries < 20 && Z.some(z => hyp(z.x - pt.x, z.y - pt.y) < 60)); Z.push({x: pt.x, y: pt.y, r: o.r || 26}); } K.fx({k: 'safe', x: e.x, y: e.y, R: 520, zones: Z, d, life: d + .5, col: o.col || '#ff2a4a', o: e}); K.play('bossIn'); K.toast('초록 원 안으로 피하세요!', 'warn'); }
      if (o.during) { s.c = (s.c || 0) + dt; if (s.c > .5 && e.pt < d) { s.c = 0; const n = 5; for (let i = 0; i < n; i++) K.eshot(e.x, e.y, K.toP + (i - 2) * .22, 70, {r: 3, col: o.col}); K.play('enemyShot'); } }
      if (e.pt > d + .7) K.endPat(e, o.cd || 1.2);
      return idle;
    },
    // 분신: 맞지 않는 환영이 함께 쏜다. swap이면 보스가 분신 자리로 옮겨 간다
    illusion: o => (e, dt, K, P2, s) => {
      const life = o.life || 3.2;
      if (!s.init) { s.init = true; const n = (o.n || 2) + (P2 ? 1 : 0), col = o.col || '#c8a0ff'; K.play('skillR');
        for (let i = 0; i < n; i++) { const a = i / n * TAU + rnd(), pt = K.nearFloor(K.p.x + Math.cos(a) * 110, K.p.y + Math.sin(a) * 80); K.burst(pt.x, pt.y, 12, col, 60, .3);
          K.fx({k: 'ghost', x: pt.x, y: pt.y, spr: e.spr, life, o: e, cd: .6 + i * .25, act(f, dt2, C) { f.cd -= dt2; if (f.cd <= 0 && f.t < life - .4) { f.cd = o.int || .8; const a2 = Math.atan2(C.p.y - f.y, C.p.x - f.x), m = o.fan || 3; for (let j = 0; j < m; j++) C.eshot(f.x, f.y, a2 + (j - (m - 1) / 2) * .22, o.spd || 78, {r: 3, col}); C.play('enemyShot'); } }}); }
        if (o.swap) { const pt = K.nearFloor(K.p.x + (rnd() - .5) * 220, K.p.y + (rnd() - .5) * 140); K.burst(e.x, e.y, 16, col, 70, .3); K.fx({k: 'ghost', x: e.x, y: e.y, spr: e.spr, life: life * .6, o: e}); e.x = pt.x; e.y = pt.y; } }
      if (e.pt > life + .2) K.endPat(e, o.cd || 1);
      return [Math.cos(K.toP + 1.6) * 30, Math.sin(K.toP + 1.6) * 30];
    },
    // 가로(또는 세로) 줄을 따라 굴러오는 물체들. 한 줄은 비어 있다
    roll: o => (e, dt, K, P2, s) => {
      if (!s.init) { s.init = true; const rows = (o.rows || 3) + (P2 ? 1 : 0), gap = o.gap || 34, vert = P2 && o.vert && rnd() < .5, skip = Math.floor(rnd() * rows), dir = rnd() < .5 ? 1 : -1, c = K.p, sp = o.spd || 170, W = 300;
        for (let i = 0; i < rows; i++) { if (i === skip) continue; const off = (i - (rows - 1) / 2) * gap; let x0, y0, x1, y1; if (vert) { x0 = x1 = c.x + off; y0 = c.y - dir * 190; y1 = c.y + dir * 190; } else { y0 = y1 = c.y + off * .75; x0 = c.x - dir * W; x1 = c.x + dir * W; } K.teleSeg(x0, y0, x1, y1, 14, .9); const L2 = hyp(x1 - x0, y1 - y0); K.fx({k: 'roller', x: x0, y: y0, vx: (x1 - x0) / L2 * sp, vy: (y1 - y0) / L2 * sp, wait: .9, life: .9 + L2 / sp, r: o.r || 11, kind: o.kind || 'rock', col: o.col || '#c02a2a', col2: o.col2, s: o.s || 1.1}); }
        K.play('charge'); }
      if (e.pt > 3) K.endPat(e, o.cd || 1);
      return idle;
    },
    // 씨앗을 심으면 자라서 터진다(P2에서는 터진 자리에 다시 씨앗)
    seeds: o => (e, dt, K, P2, s) => {
      if (!s.init) { s.init = true; const n = P2n(o, P2, 5), col = o.col || '#c04aff'; K.play('skillE');
        const plant = (x, y, d, gen) => { if (!ok(K, x, y)) return; K.fx({k: 'seed', x, y, d, life: d + .1, n: o.bn || 8, spd: o.spd, col, o: e, on: gen > 0 ? (f) => { for (let i = 0; i < 2; i++) { const pt = near(K, f.x, f.y, 26, 50); plant(pt.x, pt.y, 1.1, gen - 1); } } : null}); };
        for (let i = 0; i < n; i++) { const pt = near(K, K.p.x, K.p.y, 20, o.spread || 110); K.burst(e.x, e.y, 3, col, 50, .2); plant(pt.x, pt.y, (o.d || 1.5) + i * .12, P2 && o.multi ? 1 : 0); } }
      if (e.pt > (o.dur || 2.4)) K.endPat(e, o.cd || 1);
      return [Math.cos(K.toP) * -15, Math.sin(K.toP) * -15];
    },
    // 하늘에서 내리치는 번개
    bolts: o => (e, dt, K, P2, s) => {
      const mode = o.mode || 'track', N = P2n(o, P2, 5), int = o.int !== undefined ? o.int : .35;
      if (!s.init) { s.init = true; K.play('charge'); }
      while (e.n < N && e.pt >= e.n * int) { const pt = mode === 'track' ? {x: K.p.x, y: K.p.y} : near(K, K.p.x, K.p.y, 0, o.spread || 150); e.n++; K.fx({k: 'bolt', x: pt.x, y: pt.y, d: o.d || .6, life: (o.d || .6) + .25, r: o.r || 14, col: o.col || '#ffe04a', o: e}); }
      if (e.pt > N * int + 1) K.endPat(e, o.cd || 1);
      return o.move ? [Math.cos(K.toP + 1.5) * 26, Math.sin(K.toP + 1.5) * 26] : idle;
    },
    // 바닥 타일이 바둑판 모양으로 무너진다(두 번에 나눠서)
    tiles: o => (e, dt, K, P2, s) => {
      const S = o.S || 32;
      if (!s.init) { s.init = true; const cx = Math.round(K.p.x / S) * S, cy = Math.round(K.p.y / S) * S, par = rnd() < .5 ? 0 : 1; let k = 0;
        for (let iy = -3; iy <= 3; iy++) for (let ix = -5; ix <= 5; ix++) { const x = cx + ix * S, y = cy + iy * S; if (!ok(K, x, y)) continue; const A = ((ix + iy) & 1) === par; K.fx({k: 'tile', x, y, s: S, d: A ? .9 : 2.1, life: (A ? .9 : 2.1) + .6, col: A ? (o.col || '#8a4aff') : (o.col2 || '#ff4aff'), o: e, snd: k++ % 7 === 0}); }
        K.play('charge'); }
      if (e.pt > 3.2) K.endPat(e, o.cd || 1);
      return idle;
    },
    // 지나온 길을 기억했다가 그 길을 따라 가시가 솟는다
    echo: o => (e, dt, K, P2, s) => {
      const rec = (o.rec || 2.2) + (P2 ? .6 : 0);
      if (!s.init) { s.init = true; s.c = 0; s.i = 0; K.play('charge'); K.toast('지나온 길을 기억합니다…', 'warn'); }
      s.c += dt; if (e.pt < rec && s.c > .09) { s.c = 0; s.i++; spikeAt(K, K.p.x, K.p.y + 2, rec - e.pt + .55 + s.i * .02, {...o, r: o.r || 11, h: 30}, s.i); }
      if (o.shoot) { s.f = (s.f || 0) + dt; if (s.f > .7 && e.pt < rec) { s.f = 0; K.eshot(e.x, e.y, K.toP, 70, {r: 3, col: o.col}); K.play('enemyShot'); } }
      if (e.pt > rec + 1.6) K.endPat(e, o.cd || 1);
      return [Math.cos(K.toP + 1.6) * 24, Math.sin(K.toP + 1.6) * 24];
    },
    // 갈라지는 탄
    split: o => (e, dt, K, P2, s) => {
      const times = (o.times || 2) + (P2 ? 1 : 0), int = o.int || .7;
      if (e.pt >= e.n * int && e.n < times) { e.n++; const n = o.n || 3; for (let i = 0; i < n; i++) K.eshot(e.x, e.y, K.toP + (i - (n - 1) / 2) * (o.sp || .4), o.spd || 62, {r: 6, big: true, fn: BF.split, d: {at: o.at || .8, n: o.sn || 3, spread: o.spread || .5, gen: (o.gen || 1) + (P2 && o.genP2 ? 1 : 0)}}); K.play('enemyShot'); }
      if (e.pt > times * int + 1) K.endPat(e, o.cd || 1);
      return idle;
    },
    // 멈췄다가 일제히 노려보는 탄
    stopgo: o => (e, dt, K, P2, s) => {
      const times = (o.times || 2) + (P2 ? 1 : 0), int = o.int || .9;
      if (e.pt >= e.n * int && e.n < times) { e.n++; const n = (o.n || 12) + (P2 ? 4 : 0), a0 = rnd() * TAU; for (let i = 0; i < n; i++) K.eshot(e.x, e.y, a0 + i / n * TAU, o.spd0 || 110, {r: 3, col: o.col, fn: BF.stopgo, d: {t1: .45, wait: (o.wait || .5) + i * (o.stag || 0), spd: o.spd || 95, jit: o.jit || 0}}); K.play('enemyShot'); }
      if (e.pt > times * int + 1.4) K.endPat(e, o.cd || 1);
      return idle;
    },
    // 되돌아오는 탄
    boomer: o => (e, dt, K, P2, s) => {
      const times = (o.times || 2) + (P2 ? 1 : 0), int = o.int || .8;
      if (e.pt >= e.n * int && e.n < times) { e.n++; const n = (o.n || 10) + (P2 ? 4 : 0), a0 = o.mode === 'fan' ? K.toP : rnd() * TAU; for (let i = 0; i < n; i++) { const a = o.mode === 'fan' ? a0 + (i - (n - 1) / 2) * .2 : a0 + i / n * TAU; K.eshot(e.x, e.y, a, o.spd || 130, {r: 3, col: o.col, life: 6, fn: BF.boomer, d: {t: o.t || .9, cx: e.x, cy: e.y, spd: o.back || 120}}); } K.play('enemyShot'); }
      if (e.pt > times * int + 2) K.endPat(e, o.cd || 1);
      return idle;
    },
    // 유도탄
    homing: o => (e, dt, K, P2, s) => {
      const n = P2n(o, P2, 5), int = o.int || .25;
      if (e.pt >= e.n * int && e.n < n) { e.n++; const a = K.toP + Math.PI + (rnd() - .5) * 2.4; K.eshot(e.x, e.y, a, o.spd || 70, {r: 4, big: true, col: o.col, life: 5, fn: BF.home, d: {turn: o.turn || 1.9, until: o.until || 2.6}}); K.play('enemyShot'); }
      if (e.pt > n * int + 1.2) K.endPat(e, o.cd || 1);
      return idle;
    },
    // 두 가닥이 꼬이며 날아오는 이중 나선
    helix: o => (e, dt, K, P2, s) => {
      const dur = (o.dur || 2.4) + (P2 ? .6 : 0); s.c = (s.c || 0) + dt;
      if (s.c > (o.int || .09) && e.pt < dur) { s.c = 0; const a = K.toP; for (const ph of [0, Math.PI]) K.eshot(e.x, e.y, a, o.spd || 80, {r: 3, col: ph ? (o.col2 || '#ff6a9a') : (o.col || '#4ac0ff'), fn: BF.wave, d: {a, spd: o.spd || 80, amp: o.amp || 16, f: o.f || 5, ph}}); if ((e.n++) % 3 === 0) K.play('enemyShot'); }
      if (e.pt > dur + .4) K.endPat(e, o.cd || 1);
      return [Math.cos(K.toP + 1.57) * 16, Math.sin(K.toP + 1.57) * 16];
    },
    // 보스 둘레를 도는 구슬이 커지다 사방으로 풀린다
    orbit: o => (e, dt, K, P2, s) => {
      if (!s.init) { s.init = true; const n = (o.n || 8) + (P2 ? 4 : 0); for (let i = 0; i < n; i++) K.eshot(e.x, e.y, 0, 0, {r: 4, big: true, col: o.col, life: 8, ghost: true, fn: BF.orbit, d: {o: e, a: i / n * TAU, rad: e.r, w: o.w || 2.2, grow: o.grow || 34, rel: o.rel || 1.8, spd: o.spd || 80, aim: o.aim}}); K.play('charge'); }
      if (e.pt > (o.rel || 1.8) + 1.2) K.endPat(e, o.cd || 1);
      return idle;
    },
    // 넓게 휩쓰는 광선
    sweep: o => (e, dt, K, P2, s) => {
      const arc = o.arc || Math.PI * .9, dur = o.dur || 1.6, arms = (o.arms || 1) + (P2 ? (o.p2 || 0) : 0);
      if (!s.init) { s.init = true; s.dir = rnd() < .5 ? 1 : -1; s.a0 = K.toP - s.dir * arc / 2; for (let k = 0; k < arms; k++) for (let i = 0; i <= 4; i++) K.tele(e.x, e.y, s.a0 + k * TAU / arms + s.dir * arc * i / 4, o.len || 280, 6, .9, true); K.play('charge'); }
      if (e.pt > .9 && e.pt < .9 + dur) { if (!s.fired) { s.fired = true; K.play('beam'); K.shake(4); } const q = (e.pt - .9) / dur; for (let k = 0; k < arms; k++) K.beam(e.x, e.y, s.a0 + k * TAU / arms + s.dir * arc * q, o.len || 280, o.w || 9, .04); }
      if (e.pt > 1.2 + dur) K.endPat(e, o.cd || 1);
      return idle;
    },
    // 플레이어 자리에 십자(또는 X) 광선
    cross: o => (e, dt, K, P2, s) => {
      const times = (o.times || 2) + (P2 ? 1 : 0), int = o.int || .7;
      if (e.pt >= e.n * int && e.n < times) { e.n++; const c = {x: K.p.x, y: K.p.y}, r0 = (e.n % 2 && o.alt) ? Math.PI / 4 : 0; s.q = s.q || []; for (let i = 0; i < 4; i++) { const a = r0 + i * Math.PI / 2, x2 = c.x + Math.cos(a) * 170, y2 = c.y + Math.sin(a) * 170; K.teleSeg(c.x, c.y, x2, y2, 8, .75); s.q.push({x: c.x, y: c.y, x2, y2, t: .75}); } K.play('charge'); }
      for (const q of s.q || []) { q.t -= dt; if (q.t <= 0 && !q.done) { q.done = true; K.beamSeg(q.x, q.y, q.x2, q.y2, 8, .3); K.play('beam'); K.shake(2); } }
      if (e.pt > times * int + 1.2) K.endPat(e, o.cd || 1);
      return idle;
    },
    // 플레이어 둘레에 생긴 탄 고리가 조여든다(틈 하나)
    contract: o => (e, dt, K, P2, s) => {
      const times = (o.times || 2) + (P2 ? 1 : 0), int = o.int || 1.1;
      if (e.pt >= e.n * int && e.n < times) { e.n++; const c = {x: K.p.x, y: K.p.y}, n = o.n || 26, R = o.R || 150, gap = rnd() * TAU; K.ring(c.x, c.y, R, R * .9, .4, o.col || '#ff8ac0', 2); for (let i = 0; i < n; i++) { const a = i / n * TAU; if (Math.abs(BG.angDiff(a, gap)) < .42) continue; const x = c.x + Math.cos(a) * R, y = c.y + Math.sin(a) * R * .8; K.eshot(x, y, Math.atan2(c.y - y, c.x - x), o.spd || 55, {r: 3, col: o.col, ghost: true, life: R / (o.spd || 55) * 1.6}); } K.play('charge'); }
      if (e.pt > times * int + 1.5) K.endPat(e, o.cd || 1);
      return idle;
    },
    // 돌진(벽에 튕기며 여러 번). 뒤에 흔적을 남길 수 있다
    charge: o => (e, dt, K, P2, s) => {
      const times = (o.times || 1) + (P2 ? (o.p2 !== undefined ? o.p2 : 1) : 0);
      if (!s.ph) { s.ph = 1; s.k = 0; s.da = K.toP; s.tt = 0; K.tele(e.x, e.y, s.da, 240, o.w || 34, .6); K.play('charge'); }
      s.tt += dt;
      if (s.ph === 1) { if (s.tt > .6) { s.ph = 2; s.tt = 0; } return idle; }
      if (s.ph === 2) {
        s.tr = (s.tr || 0) + dt; if (o.trail && s.tr > .1) { s.tr = 0; if (o.trail === 'pool') K.epool(e.x, e.y, 14, 3, o.col); else if (o.trail === 'fire') spikeAt(K, e.x, e.y, .3, {r: 8, h: 18, col: o.col}, 1); else if (o.trail === 'bullets') { K.eshot(e.x, e.y, s.da + Math.PI / 2, 40, {r: 3, col: o.col}); K.eshot(e.x, e.y, s.da - Math.PI / 2, 40, {r: 3, col: o.col}); } }
        if (e.wallHit || s.tt > 1.6) { K.shake(7); K.play('boom'); const N = o.burst || 8; for (let i = 0; i < N; i++) K.eshot(e.x, e.y, i / N * TAU, 60, {r: 3, col: o.col}); s.k++; if (s.k >= times) { K.endPat(e, o.cd || 1); return idle; } s.ph = 1; s.tt = .25; s.da = K.toP; K.tele(e.x, e.y, s.da, 240, o.w || 34, .35); K.play('charge'); return idle; }
        return [Math.cos(s.da) * (o.spd || 230), Math.sin(s.da) * (o.spd || 230)];
      }
      return idle;
    },
    // 졸개 부르기
    summon: o => (e, dt, K, P2, s) => {
      if (!s.init) { s.init = true; K.play('skillR'); const ids = P2 && o.p2 ? o.ids.concat(o.p2) : o.ids; ids.forEach((id, i) => { const a = i / ids.length * TAU + .4; K.spawn(id, e.x + Math.cos(a) * 46, e.y + Math.sin(a) * 34, .8); }); }
      if (e.pt > 1.2) K.endPat(e, o.cd || 1.2);
      return idle;
    },
    // 나선탄(휘는 탄·두 방향)
    spiral: o => (e, dt, K, P2, s) => {
      const arms = (o.arms || 3) + (P2 ? 1 : 0), dur = o.dur || 2.6, int = o.int || .09;
      s.a = (s.a || rnd() * TAU) + dt * (o.rot || 2);
      if (e.pt > e.n * int && e.pt < dur) { e.n++; for (let k = 0; k < arms; k++) { K.eshot(e.x, e.y, s.a + k * TAU / arms, o.spd || 70, {r: 3, col: o.col, fn: o.curve ? BF.curve : null, d: o.curve ? {w: o.curve} : null}); if (o.dual) K.eshot(e.x, e.y, -s.a * 1.15 + k * TAU / arms, (o.spd || 70) * .8, {r: 3, col: o.col2 || o.col}); } if (e.n % 4 === 0) K.play('enemyShot'); }
      if (e.pt > dur + .3) K.endPat(e, o.cd || 1);
      return idle;
    },
    // 고리탄(틈 있음)
    ring: o => (e, dt, K, P2, s) => {
      const times = (o.times || 3) + (P2 ? 1 : 0), n = (o.n || 20) + (P2 ? 4 : 0), int = o.int || .55;
      if (e.pt > e.n * int && e.n < times) { e.n++; const hole = K.toP + (rnd() - .5) * 1.2; for (let i = 0; i < n; i++) { const a = (i + (e.n % 2) * .5) / n * TAU; if (o.hole && Math.abs(BG.angDiff(a, hole)) < .38) continue; K.eshot(e.x, e.y, a, o.spd || 62, {r: 3, col: o.col}); } K.ring(e.x, e.y, 10, 60, .35, o.col || '#ff8ac0', 3); K.play('boom'); }
      if (e.pt > times * int + .6) K.endPat(e, o.cd || .9);
      return idle;
    },
    // 부채꼴
    fan: o => (e, dt, K, P2, s) => {
      const times = (o.times || 3) + (P2 ? 1 : 0), n = (o.n || 7) + (P2 ? 2 : 0), int = o.int || .4, sp = o.sp || .16;
      if (e.pt > e.n * int && e.n < times) { e.n++; const w = o.wob ? (e.n % 2 ? sp / 2 : -sp / 2) : 0; for (let i = 0; i < n; i++) K.eshot(e.x, e.y, K.toP + (i - (n - 1) / 2) * sp + w, (o.spd || 88) + e.n * 6, {r: 3, col: o.col}); K.play('enemyShot'); }
      if (e.pt > times * int + .5) K.endPat(e, o.cd || .9);
      return idle;
    },
    // 틈 하나 있는 탄의 벽이 밀려온다
    wall: o => (e, dt, K, P2, s) => {
      const times = (o.times || 3) + (P2 ? 1 : 0), int = o.int || .75;
      if (e.pt > e.n * int && e.n < times) { e.n++; const a = K.toP, px = -Math.sin(a), py = Math.cos(a), gap = Math.floor(rnd() * 9) - 4; for (let i = -8; i <= 8; i++) { if (Math.abs(i - gap) <= 1) continue; K.eshot(e.x + px * i * 11, e.y + py * i * 11, a, o.spd || 58, {r: 3, ghost: true, col: o.col}); } K.play('enemyShot'); }
      if (e.pt > times * int + .8) K.endPat(e, o.cd || 1);
      return idle;
    },
    // 플레이어 둘레 가로·세로 격자 광선
    grid: o => (e, dt, K, P2, s) => {
      if (!s.init) { s.init = true; s.L = []; const c = K.nearFloor(K.p.x, K.p.y), S = o.S || 46, M = P2 ? 2 : 1; for (let i = -M; i <= M; i++) { s.L.push([c.x + i * S, c.y - 170, c.x + i * S, c.y + 170]); if (P2 || i === 0 || o.full) s.L.push([c.x - 220, c.y + i * S * .8, c.x + 220, c.y + i * S * .8]); } for (const l of s.L) K.teleSeg(l[0], l[1], l[2], l[3], 8, .9); K.play('charge'); }
      if (!s.fired && e.pt > .9) { s.fired = true; for (const l of s.L) K.beamSeg(l[0], l[1], l[2], l[3], 7, .35); K.play('beam'); K.shake(3); }
      if (e.pt > 1.7) K.endPat(e, o.cd || .9);
      return idle;
    },
    // 서로 반대로 도는 회전 광선
    rotor: o => (e, dt, K, P2, s) => {
      const arms = (o.arms || 3) + (P2 ? 1 : 0), dur = o.dur || 2.6;
      if (!s.init) { s.init = true; s.r1 = K.toP + .4; s.r2 = K.toP - .4; for (let k = 0; k < arms; k++) { K.tele(e.x, e.y, s.r1 + k * TAU / arms, 260, 8, .9, true); if (o.counter) K.tele(e.x, e.y, s.r2 + k * TAU / arms, 160, 8, .9, true); } K.play('charge'); }
      if (e.pt > .9 && e.pt < .9 + dur) { if (!s.f) { s.f = true; K.play('beam'); } s.r1 += (o.rot || .8) * dt; s.r2 -= (o.rot || .8) * 1.3 * dt; for (let k = 0; k < arms; k++) { K.beam(e.x, e.y, s.r1 + k * TAU / arms, 260, 8, .034); if (o.counter) K.beam(e.x, e.y, s.r2 + k * TAU / arms, 160, 7, .034); } }
      if (e.pt > 1.2 + dur) K.endPat(e, o.cd || 1);
      return idle;
    },
    // 번개 사슬: 점을 잇는 예고선 뒤 차례로 방전
    arc: o => (e, dt, K, P2, s) => {
      if (!s.init) { s.init = true; s.q = []; const N = (o.n || 4) + (P2 ? 2 : 0); let prev = {x: e.x, y: e.y}; for (let i = 0; i < N; i++) { const pt = near(K, K.p.x, K.p.y, 30, 90); s.q.push({a: prev, b: pt, t: .7 + i * .16}); K.teleSeg(prev.x, prev.y, pt.x, pt.y, 8, .7 + i * .16); prev = pt; } K.play('charge'); }
      for (const q of s.q) { q.t -= dt; if (q.t <= 0 && !q.done) { q.done = true; K.beamSeg(q.a.x, q.a.y, q.b.x, q.b.y, 7, .3); K.play('beam'); K.shake(2); } }
      if (e.pt > 2.4) K.endPat(e, o.cd || .9);
      return idle;
    },
    // 플레이어에게 이어진 예고선 → 주입 광선 → 끝에서 졸개
    inject: o => (e, dt, K, P2, s) => {
      const times = (o.times || 2) + (P2 ? 1 : 0), int = 1.1;
      if (e.pt >= e.n * int && e.n < times) { e.n++; s.a = K.toP; s.x = K.p.x; s.y = K.p.y; s.fire = .8; K.tele(e.x, e.y, s.a, 300, 12, .8, true); K.play('charge'); }
      if (s.fire !== undefined) { s.fire -= dt; if (s.fire <= 0) { s.fire = undefined; K.beam(e.x, e.y, s.a, 300, 12, .4); K.play('beam'); K.shake(5); for (let i = 1; i <= 6; i++) K.eshot(e.x + Math.cos(s.a) * i * 40, e.y + Math.sin(s.a) * i * 40, s.a + Math.PI / 2 * (i % 2 ? 1 : -1), 45, {r: 3, col: o.col}); if (o.spawn && K.count() < 10) K.spawn(o.spawn, s.x, s.y, .6); } }
      if (e.pt > times * int + 1) K.endPat(e, o.cd || 1);
      return idle;
    },
    // 돌아다니는 회오리 소환
    tornado: o => (e, dt, K, P2, s) => {
      if (!s.init) { s.init = true; const n = (o.n || 2) + (P2 ? 1 : 0); for (let i = 0; i < n; i++) { const a = i / n * TAU; K.fx({k: 'tornado', x: e.x + Math.cos(a) * 40, y: e.y + Math.sin(a) * 30, vx: Math.cos(a) * 40, vy: Math.sin(a) * 40, spd: o.spd || 46, r: o.r || 14, life: o.life || 6, col: o.col || '#a0c8ff', o: e}); } K.play('charge'); }
      if (e.pt > 1.5) K.endPat(e, o.cd || 1);
      return idle;
    }
  };

  // ───────── 보스 만들기 ─────────
  const BA = BG.BOSSAI = BG.BOSSAI || {}, DEFS = {};
  function make(id, def) {
    DEFS[id] = def;
    const pats = {}; for (const k in def.pats) pats[k] = def.pats[k];
    BA[id] = (e, dt, K) => {
      const P2 = e.phase === 2;
      if (!e.pat && e.t <= 0) {
        const list = (P2 ? def.p2 : def.p1).filter(n => n !== e.last || (P2 ? def.p2 : def.p1).length < 2);
        let name = BG.pick(list);
        if (def.sum && def.sum.includes(name) && K.count() > 10) name = list.find(n => !def.sum.includes(n)) || list[0];
        e.pat = name; e.pt = 0; e.n = 0; e.s = {}; e.last = name;
        K.toast('「' + e.B.name + '」 ' + name, 'warn');
      }
      if (!e.pat) { e.hide = false; e.z = 0; const sp = (def.mv || 22) * (P2 ? 1.25 : 1), k = K.dP > (def.keep || 0) ? 1 : -.6, w = def.wob ? Math.sin(K.time * 2) * .7 : 0; return [Math.cos(K.toP + w) * sp * k, Math.sin(K.toP + w) * sp * k]; }
      e.pt += dt;
      const v = pats[e.pat](e, dt, K, P2, e.s);
      if (!e.pat) { e.hide = false; e.z = 0; }
      return v || idle;
    };
    if (def.desc && D.BOSSES[id]) D.BOSSES[id].desc = def.desc;
  }
  BG.BossLib = {L, BF, make, FXK, DEFS};

  // ═════════ 보스 20마리 ═════════
  // 챕터 1 ─ 세포질
  make('boss1', {mv: 26, sum: ['세포 증식'], desc: '멈추지 않고 갈라지는 세포. 갈라지는 탄을 쏘고, 하늘에서 딸세포를 떨어뜨리고, 실처럼 당겨 오는 방추사를 쓴다.',
    pats: {
      '분열탄': L.split({n: 3, sp: .45, at: .75, sn: 2, spread: .6, gen: 1, genP2: true, times: 2}),
      '딸세포 낙하': L.sky({mode: 'near', n: 5, kind: 'cell', col: '#ff8ab0', T: 1.05, int: .3, on: 'spawn', spawn: 'mbac', chance: .3}),
      '분열 돌진': L.charge({times: 1, spd: 220, trail: 'bullets', col: '#ff8ab0'}),
      '방추사 회수': L.boomer({n: 12, spd: 130, back: 110, col: '#ffd0e0'}),
      '세포 증식': L.summon({ids: ['mbac', 'mbac']})},
    p1: ['분열탄', '딸세포 낙하', '분열 돌진', '세포 증식'], p2: ['분열탄', '딸세포 낙하', '분열 돌진', '방추사 회수', '세포 증식']});
  make('boss11', {mv: 22, desc: '무엇이든 녹여 먹는 소화 주머니. 빨아들이고, 산성 덩어리를 던지고, 땅속으로 숨어 발밑에서 튀어나온다.',
    pats: {
      '흡입': L.vortex({dur: 2.4, pull: 38, inward: true, spd: 70, arms: 3, int: .2, col: '#9dff6a'}),
      '산성 토사물': L.sky({mode: 'near', n: 4, kind: 'orb', col: '#9dff6a', col2: '#e0ffc0', T: .9, h0: 120, int: .3, on: 'pool', pool: 3.5, spread: 80}),
      '땅속 소화': L.burrow({dur: 1.5, spd: 95, n: 10, spikes: 6, col: '#9dff6a', p2: 1}),
      '폭식 돌진': L.charge({times: 2, spd: 200, trail: 'pool', col: '#9dff6a'}),
      '산성 고리': L.ring({n: 16, times: 2, hole: true, col: '#9dff6a'})},
    p1: ['흡입', '산성 토사물', '땅속 소화', '산성 고리'], p2: ['흡입', '산성 토사물', '땅속 소화', '폭식 돌진', '산성 고리']});
  make('boss2', {mv: 20, keep: 70, desc: '세포질을 오염시킨 근원. 염색체를 바둑판처럼 떨어뜨리고, 바닥을 울리는 분열 충격파와 방추사 광선을 쓴다. 폭주하면 거짓 분열체를 만든다.',
    pats: {
      '염색체 비': L.sky({mode: 'grid', kind: 'x', col: '#ff4ab0', S: 40, T: 1.1, int: .025, r: 15, both: true}),
      '분열 충격파': L.stomp({times: 2, gaps: 1, r1: 280, col: '#ff4ab0'}),
      '방추사 광선': L.sweep({arms: 2, arc: Math.PI * .8, dur: 1.8}),
      '방추사 나선': L.spiral({arms: 4, rot: 1.3, dur: 2.6, spd: 62, col: '#ff8ac0'}),
      '거짓 분열': L.illusion({n: 2, life: 3, int: .8, fan: 3, col: '#ff8ac0'})},
    p1: ['염색체 비', '분열 충격파', '방추사 광선', '방추사 나선'], p2: ['염색체 비', '분열 충격파', '방추사 광선', '방추사 나선', '거짓 분열']});
  make('boss12', {mv: 30, keep: 60, sum: ['새끼 거미'], desc: '미세소관 다리로 기어 다니는 거미. 높이 뛰어올라 짓밟고, 땅에서 미세소관 가시를 솟구치게 하고, 천장에서 실뭉치를 떨어뜨린다.',
    pats: {
      '도약 짓밟기': L.leap({track: 1.1, shocks: 1, n: 10, col: '#e0e0ff'}),
      '미세소관 가시': L.erupt({mode: 'star', lines: 5, gap: 18, len: 12, col: '#e0e0ff', h: 30}),
      '거미줄 격자': L.grid({}),
      '새끼 거미': L.summon({ids: ['mbac', 'mbac', 'prot'], p2: ['vesi']}),
      '천장 실뭉치': L.sky({mode: 'track', n: 5, kind: 'spikeball', col: '#e0e0ff', T: .85, int: .5, on: 'ring', ring: 8, rspd: 55})},
    p1: ['도약 짓밟기', '미세소관 가시', '거미줄 격자', '새끼 거미'], p2: ['도약 짓밟기', '미세소관 가시', '거미줄 격자', '새끼 거미', '천장 실뭉치']});

  // 챕터 2 ─ 미토콘드리아
  make('boss3', {mv: 20, desc: '거대한 회전자. 서로 반대로 도는 로터 광선, 둘레를 조여 오는 양성자 비, 발밑에서 뿜어 나오는 ATP 분출을 쓴다.',
    pats: {
      '역회전 로터': L.rotor({arms: 3, counter: true, rot: .8, dur: 2.4}),
      '양성자 비': L.sky({mode: 'ringIn', per: 9, rad: 115, step: 34, n: 27, kind: 'orb', col: '#7fd0ff', T: 1, int: .045, r: 13}),
      'ATP 분출': L.geyser({mode: 'track', times: 4, int: .55, col: '#ffe04a'}),
      '회전 돌진': L.charge({times: 2, spd: 260, trail: 'bullets', col: '#ffb040', p2: 1})},
    p1: ['역회전 로터', '양성자 비', 'ATP 분출', '회전 돌진'], p2: ['역회전 로터', '양성자 비', 'ATP 분출', '회전 돌진']});
  make('boss13', {mv: 16, desc: '활성산소를 태우는 화로. 바닥에 용암 균열을 내고, 불덩이를 던지고, 열기둥을 솟구치게 한다. 폭주하면 식은 자리만 남기고 전부 태운다.',
    pats: {
      '용암 균열': L.erupt({mode: 'star', lines: 4, twice: true, gap: 17, len: 13, col: '#ff6a2a', h: 24}),
      '불덩이 투척': L.sky({mode: 'near', n: 4, kind: 'flame', col: '#ff6a2a', T: 1, h0: 160, int: .35, on: 'ring', ring: 8, rspd: 58, spread: 90}),
      '열기둥': L.geyser({mode: 'random', n: 9, int: .12, col: '#ff9a2a', spread: 140}),
      '과열 폭발': L.safe({zones: 3, col: '#ff6a2a', r: 26}),
      '화염 나선': L.spiral({arms: 3, rot: 2.4, dur: 2.4, spd: 70, curve: .5, col: '#ffb040'})},
    p1: ['용암 균열', '불덩이 투척', '열기둥', '화염 나선'], p2: ['용암 균열', '불덩이 투척', '열기둥', '과열 폭발', '화염 나선']});
  make('boss4', {mv: 18, keep: 80, desc: '세포 자살 신호를 퍼뜨리는 미토콘드리아. 초록 원 밖을 모두 터뜨리는 자멸 신호, 멈췄다 노려보는 카스페이스 칼날, 조여드는 고리를 쓴다.',
    pats: {
      '자멸 신호': L.safe({zones: 3, col: '#ff2a6a', during: true}),
      '카스페이스 칼날': L.stopgo({n: 14, times: 2, spd: 100, wait: .4, stag: .02, col: '#ff6a9a'}),
      '수축 고리': L.contract({times: 2, n: 28, R: 150, col: '#ff2a6a'}),
      '세포 조각 낙하': L.sky({mode: 'scatter', n: 10, kind: 'cell', col: '#ff8aa0', col2: '#ffd0e0', T: 1, int: .14, spread: 160, on: 'ring', ring: 4, rspd: 50}),
      '연쇄 광선': L.cross({times: 3, alt: true})},
    p1: ['자멸 신호', '카스페이스 칼날', '수축 고리', '세포 조각 낙하'], p2: ['자멸 신호', '카스페이스 칼날', '수축 고리', '세포 조각 낙하', '연쇄 광선']});
  make('boss14', {mv: 24, desc: '멈추지 않고 도는 대사 바퀴. 벽에 튕기며 구르고, 여덟 단계를 뜻하는 궤도 구슬을 풀어놓고, 바퀴를 줄지어 굴려 보낸다.',
    pats: {
      '바퀴 구르기': L.charge({times: 2, spd: 270, trail: 'fire', col: '#ffd04a', burst: 10}),
      '8단계 궤도': L.orbit({n: 8, w: 2.4, grow: 36, rel: 1.8, spd: 85, col: '#ffd04a'}),
      '굴러오는 바퀴': L.roll({rows: 3, kind: 'gear', col: '#ffd04a', vert: true}),
      '역회전 나선': L.spiral({arms: 4, rot: 2.2, dur: 2.8, dual: true, spd: 66, col: '#ffd04a', col2: '#ff9a2a'}),
      '바퀴살 광선': L.rotor({arms: 4, rot: 1, dur: 2.2})},
    p1: ['바퀴 구르기', '8단계 궤도', '굴러오는 바퀴', '바퀴살 광선'], p2: ['바퀴 구르기', '8단계 궤도', '굴러오는 바퀴', '역회전 나선', '바퀴살 광선']});

  // 챕터 3 ─ 핵·유전체
  make('boss5', {mv: 24, desc: '이중 나선을 찢어 여는 드릴. 땅속을 파고들며 가시 자국을 남기고, 발밑에서 드릴을 솟구치게 하고, 꼬인 두 가닥 탄을 쏜다.',
    pats: {
      '드릴 잠행': L.burrow({dur: 1.4, spd: 130, trail: true, spikes: 8, n: 8, col: '#4ac0ff', p2: 1}),
      '이중 나선탄': L.helix({dur: 2.4, spd: 80, amp: 16, col: '#4ac0ff', col2: '#ff6a9a'}),
      '드릴 솟구침': L.erupt({mode: 'under', times: 4, int: .5, d: .6, cluster: 1, r: 13, h: 38, col: '#4ac0ff'}),
      '지각 균열': L.erupt({mode: 'line', lines: 3, spread: .5, gap: 17, len: 14, col: '#4ac0ff'})},
    p1: ['드릴 잠행', '이중 나선탄', '드릴 솟구침'], p2: ['드릴 잠행', '이중 나선탄', '드릴 솟구침', '지각 균열']});
  make('boss15', {mv: 32, wob: true, desc: '유전체 사이를 뛰어다니는 뱀. 땅속으로 들어갔다 나왔다 하며 뛰어다니고, 꼬리로 넓게 휩쓸고, 몸통처럼 이어진 유도탄을 쏜다.',
    pats: {
      '유전체 도약': L.burrow({dur: .6, times: 3, spd: 170, n: 10, col: '#4ac0c0', p2: 1}),
      '꼬리 휩쓸기': L.sweep({arc: Math.PI, dur: 1.3, w: 10}),
      '뱀 사슬': L.homing({n: 8, int: .07, spd: 75, turn: 1.6, until: 2.2, col: '#4ac0c0'}),
      '유전자 낙하': L.sky({mode: 'line', n: 11, kind: 'x', col: '#4ac0c0', T: 1, int: .05, gap: 24}),
      '탄의 벽': L.wall({times: 3, col: '#4ac0c0'})},
    p1: ['유전체 도약', '꼬리 휩쓸기', '뱀 사슬', '탄의 벽'], p2: ['유전체 도약', '꼬리 휩쓸기', '뱀 사슬', '유전자 낙하', '탄의 벽']});
  make('boss6', {mv: 18, keep: 80, sum: ['복제체'], desc: '멈추지 않고 복제하는 암성 유전체. 자라서 터지는 종양 씨앗을 심고, 끝없이 갈라지는 탄을 쏘고, 땅속 뿌리로 둘러싼다. 폭주하면 씨앗이 다시 씨앗을 낳는다.',
    pats: {
      '종양 씨앗': L.seeds({n: 5, multi: true, col: '#c04aff', bn: 8}),
      '무한 증식탄': L.split({n: 2, sp: .5, at: .7, sn: 2, spread: .7, gen: 2, times: 2}),
      '뿌리 포위': L.erupt({mode: 'ringIn', rings: 3, rad: 105, col: '#c04aff', h: 30}),
      '코돈 낙인': L.tiles({col: '#c04aff', col2: '#ff4aff'}),
      '복제체': L.illusion({n: 2, life: 3.2, int: .7, fan: 3, col: '#c04aff', swap: true})},
    p1: ['종양 씨앗', '무한 증식탄', '뿌리 포위', '코돈 낙인'], p2: ['종양 씨앗', '무한 증식탄', '뿌리 포위', '코돈 낙인', '복제체']});
  make('boss16', {mv: 14, keep: 90, sum: ['감염 증식'], desc: '스무 면의 껍질을 두른 바이러스 왕. 캡시드 껍질을 떨어뜨려 깨뜨리고, 유전자를 주입해 졸개를 만들고, 꼬리 섬유로 높이 뛰어 착지한다.',
    pats: {
      '캡시드 낙하': L.sky({mode: 'ring', n: 3, p2: 2, rad: 60, kind: 'capsid', col: '#c8a0ff', s: 1.4, r: 22, big: true, T: 1.2, int: .25, on: 'ring', ring: 8, rspd: 55}),
      'DNA 주입': L.inject({times: 2, spawn: 'nucleo', col: '#c8a0ff'}),
      '정이십면체 격자': L.grid({}),
      '꼬리 섬유 착지': L.leap({track: 1.2, shocks: 1, gaps: true, n: 12, col: '#c8a0ff'}),
      '감염 증식': L.summon({ids: ['nucleo', 'nucleo', 'vint'], p2: ['misf']})},
    p1: ['캡시드 낙하', 'DNA 주입', '정이십면체 격자', '꼬리 섬유 착지'], p2: ['캡시드 낙하', 'DNA 주입', '정이십면체 격자', '꼬리 섬유 착지', '감염 증식']});

  // 챕터 4 ─ 혈액·면역계
  make('boss7', {mv: 18, desc: '혈관을 막아 버린 거대한 핏덩이. 혈전 덩어리를 떨어뜨려 길을 막고, 땅을 울리는 짓밟기와 조여드는 섬유소 그물을 쓴다.',
    pats: {
      '혈전 낙하': L.sky({mode: 'near', n: 4, p2: 2, kind: 'rock', s: 1.6, col: '#c02a2a', col2: '#ff9a9a', r: 20, big: true, T: 1.1, int: .4, spread: 100, on: 'rock', rock: 6}),
      '섬유소 그물': L.contract({times: 2, n: 30, R: 140, spd: 50, col: '#ffd0d0'}),
      '지진 밟기': L.stomp({times: 3, int: .6, r1: 240, col: '#c02a2a', gaps: 1}),
      '혈관 막힘': L.roll({rows: 4, kind: 'rock', col: '#c02a2a', col2: '#ff9a9a', spd: 150}),
      '내려찍기': L.leap({track: .7, lock: .4, shocks: 1, col: '#c02a2a'})},
    p1: ['혈전 낙하', '섬유소 그물', '지진 밟기', '내려찍기'], p2: ['혈전 낙하', '섬유소 그물', '지진 밟기', '혈관 막힘', '내려찍기']});
  make('boss17', {mv: 28, wob: true, desc: '혈구 속에 숨어드는 기생 원충. 땅속(혈류)으로 숨어 다가오고, 모기 침을 연달아 내리꽂고, 터지는 알을 낳는다. 폭주하면 열병 주기가 찾아온다.',
    pats: {
      '혈구 잠복': L.burrow({dur: 2, spd: 85, n: 12, col: '#c04aa0', spikes: 6}),
      '모기 침': L.sky({mode: 'track', n: 6, kind: 'needle', col: '#c04aa0', col2: '#ffffff', T: .7, int: .32, r: 12}),
      '알 폭탄': L.seeds({n: 4, col: '#ffb0d8', bn: 7, d: 1.3}),
      '주기 열병': L.safe({zones: 3, col: '#c04aa0'}),
      '포자 부채': L.fan({n: 8, times: 3, sp: .15, col: '#c04aa0'})},
    p1: ['혈구 잠복', '모기 침', '알 폭탄', '포자 부채'], p2: ['혈구 잠복', '모기 침', '알 폭탄', '주기 열병', '포자 부채']});
  make('boss8', {mv: 16, keep: 90, sum: ['호위 소환'], desc: '면역 신호를 끝없이 울리는 여왕. 휘몰아치는 사이토카인 폭풍, 나선을 그리며 떨어지는 신호, 둘레에서 솟는 염증 분출, 따라오는 유도탄을 쓴다.',
    pats: {
      '사이토카인 폭풍': L.vortex({dur: 2.6, pull: 30, push: true, arms: 4, spd: 60, curve: .6, int: .14, col: '#ff70c0'}),
      '신호 낙하': L.sky({mode: 'spiral', n: 18, step: 8, kind: 'orb', col: '#ff70c0', T: 1, int: .08, r: 13}),
      '호위 소환': L.summon({ids: ['neut', 'neut'], p2: ['cocc']}),
      '염증 분출': L.geyser({mode: 'ring', times: 8, int: .06, rad: 70, col: '#ff70c0'}),
      '면역 과잉': L.homing({n: 6, int: .3, spd: 70, col: '#ff70c0'})},
    p1: ['사이토카인 폭풍', '신호 낙하', '호위 소환', '염증 분출'], p2: ['사이토카인 폭풍', '신호 낙하', '호위 소환', '염증 분출', '면역 과잉']});
  make('boss18', {mv: 15, keep: 90, wob: true, desc: '세균 독소로 이루어진 해파리. 땅에서 촉수를 솟구치게 하고, 독침을 비처럼 뿌리고, 바닥을 타고 번지는 맥동을 일으킨다. 폭주하면 왕관 광선을 돌린다.',
    pats: {
      '촉수 솟구침': L.erupt({mode: 'line', lines: 3, spread: .55, gap: 17, len: 13, col: '#9dff6a', h: 36, r: 8}),
      '독침 비': L.sky({mode: 'scatter', n: 14, kind: 'needle', col: '#9dff6a', T: .85, int: .08, spread: 150, r: 11}),
      '독 웅덩이': L.sky({mode: 'near', n: 5, kind: 'orb', col: '#9dff6a', T: .8, h0: 120, int: .2, on: 'pool', pool: 4, spread: 90}),
      '부유 맥동': L.stomp({times: 3, int: .7, gaps: 2, r1: 270, col: '#4a8ae0'}),
      '왕관 광선': L.sweep({arms: 3, arc: TAU / 3, dur: 2})},
    p1: ['촉수 솟구침', '독침 비', '독 웅덩이', '부유 맥동'], p2: ['촉수 솟구침', '독침 비', '독 웅덩이', '부유 맥동', '왕관 광선']});

  // 챕터 5 ─ 신경계
  make('boss9', {mv: 26, desc: '신호를 뒤섞는 전기 덩어리. 머리 위로 낙뢰를 떨어뜨리고, 멈췄다 날아오는 신경전달물질과 번개 사슬을 쓴다. 폭주하면 분신 사이를 옮겨 다닌다.',
    pats: {
      '낙뢰': L.bolts({mode: 'track', n: 5, int: .35, d: .6, col: '#ffe04a', move: true}),
      '신경전달물질': L.stopgo({n: 16, times: 2, spd: 105, wait: .3, jit: .25, col: '#ffe04a'}),
      '시냅스 틈': L.wall({times: 4, int: .6, spd: 64, col: '#ffe04a'}),
      '번개 사슬': L.arc({n: 4}),
      '순간 분신': L.illusion({n: 2, life: 3, int: .7, fan: 3, col: '#ffe04a', swap: true})},
    p1: ['낙뢰', '신경전달물질', '시냅스 틈', '번개 사슬'], p2: ['낙뢰', '신경전달물질', '시냅스 틈', '번개 사슬', '순간 분신']});
  make('boss19', {mv: 26, wob: true, desc: '신경을 뒤흔드는 번개 구름. 낙뢰를 마구 쏟고, 돌아다니는 회오리를 풀어놓고, 압력 파동과 먹구름 비를 내린다.',
    pats: {
      '번개 폭풍': L.bolts({mode: 'scatter', n: 14, int: .1, d: .7, spread: 160, col: '#a0c8ff'}),
      '압력 파동': L.stomp({times: 3, int: .65, gaps: 2, r1: 270, col: '#a0c8ff'}),
      '회오리': L.tornado({n: 2, life: 6, spd: 44}),
      '먹구름 비': L.sky({mode: 'ringIn', per: 8, rad: 110, step: 36, n: 24, kind: 'orb', col: '#8090b0', col2: '#d0e0ff', T: 1, int: .05, r: 13}),
      '번개 사슬': L.arc({n: 5})},
    p1: ['번개 폭풍', '압력 파동', '회오리', '먹구름 비'], p2: ['번개 폭풍', '압력 파동', '회오리', '먹구름 비', '번개 사슬']});
  make('boss10', {mv: 16, keep: 90, desc: '기억을 엉키게 하는 퇴행의 덩어리. 바닥 기억을 칸칸이 무너뜨리고, 어둠 운석을 떨어뜨리고, 땅속을 지나 다가온다. 폭주하면 안전한 곳 하나만 남기고 모든 것을 지운다.',
    pats: {
      '기억 붕괴': L.tiles({col: '#8a4aff', col2: '#ff4a8a'}),
      '망각의 비': L.sky({mode: 'scatter', n: 6, p2: 3, kind: 'spikeball', s: 1.3, col: '#8a4aff', r: 20, big: true, T: 1.2, int: .3, spread: 150, on: 'ring', ring: 6, rspd: 55}),
      '어둠 잠행': L.burrow({dur: 1.5, spd: 115, trail: true, n: 14, spikes: 8, col: '#8a4aff'}),
      '거울 분신': L.illusion({n: 3, life: 3.4, int: .8, fan: 3, col: '#8a4aff', swap: true}),
      '완전 망각': L.safe({zones: 2, r: 24, col: '#8a4aff', during: true}),
      '시간 역류': L.boomer({n: 14, spd: 140, back: 130, times: 2, col: '#c8a0ff'})},
    p1: ['기억 붕괴', '망각의 비', '어둠 잠행', '거울 분신'], p2: ['기억 붕괴', '망각의 비', '어둠 잠행', '거울 분신', '완전 망각', '시간 역류']});
  make('boss20', {mv: 16, keep: 100, desc: '같은 신호를 되풀이하는 악몽. 지나온 길을 기억했다가 그 길에서 가시를 솟구치게 하고, 하늘에서 거대한 눈알을 떨어뜨리고, 되감기는 탄과 가위눌림을 쓴다.',
    pats: {
      '악몽 반복': L.echo({rec: 2.2, col: '#ff4aff', shoot: true}),
      '꿈 속 눈알': L.sky({mode: 'track', n: 3, kind: 'eye', s: 1.2, col: '#ff4aff', r: 24, big: true, T: 1.1, int: .7, on: 'ring', ring: 12, rspd: 58}),
      '되감기 탄': L.boomer({n: 9, mode: 'fan', spd: 150, back: 140, times: 3, int: .6, col: '#ff4aff'}),
      '가위눌림': L.vortex({dur: 2.6, pull: 44, inward: true, arms: 4, spd: 72, int: .18, col: '#ff4aff'}),
      '악몽 도약': L.leap({track: 1, shocks: 2, gaps: true, n: 14, times: 1, p2: 1, col: '#ff4aff'}),
      '거울 나선': L.spiral({arms: 4, rot: 1.8, dur: 3, dual: true, col: '#ff4aff', col2: '#8a4aff'})},
    p1: ['악몽 반복', '꿈 속 눈알', '되감기 탄', '가위눌림'], p2: ['악몽 반복', '꿈 속 눈알', '되감기 탄', '가위눌림', '악몽 도약', '거울 나선']});
})();
