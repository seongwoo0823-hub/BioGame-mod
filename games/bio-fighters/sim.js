/* 바이오 파이터즈 3D — 경기 규칙 (화면과 상관없이 1/60초마다 똑같이 계산됨. 온라인은 두 기기가 같은 입력으로 같은 결과를 냄)
   삼각함수를 쓰지 않아 기기마다 값이 달라지지 않게 함 */
(function (root) {
  'use strict';
  const D = root.BF_DATA, CH = D.CH;
  const B = { u: 1, d: 2, l: 4, r: 8, LP: 16, RP: 32, LK: 64, RK: 128, TH: 256, HT: 512, SP: 1024 };
  const HP = 180, R = 7.4, DT = 1 / 60, G = 17, HEAT = 600, RAGE = 0.27;
  const ATKB = B.LP | B.RP | B.LK | B.RK | B.TH | B.HT | B.SP;

  function fighter(i, c, x) {
    return { i, c, x, z: 0, y: 0, vf: 0, vs: 0, vy: 0, fx: i ? -1 : 1, fz: 0, st: 'intro', t: 0, mv: null, hit: 0, hp: HP, gray: HP, wins: 0,
      heat: 0, heatUsed: false, rageUsed: false, rage: false, combo: 0, comboDmg: 0, juggle: 0, tb: false, splat: false, stun: 0, adv: 0, spin: 0,
      prev: 0, buf: null, bufT: 0, dirH: [], tapF: 99, tapB: 99, uT: 0, dT: 0, wsT: 99, ff: 0, strOk: false, armorHit: false, ko: false, dot: 0, dotT: 0,
      grabT: 0, warpS: 1, crouchBlk: false, maxCombo: 0, landed: 0, ss: 1, sc: 1, blockHi: true, hs: 0, air: false, fc: 0, auto: false, ai: null, wall: 0, lastCmd: '' };
  }
  function create(o) {
    const g = { tick: 0, phase: 'intro', pt: 0, round: 1, need: o.need || 2, timeMax: (o.time || 60) * 60, time: (o.time || 60) * 60, seed: (o.seed || 12345) >>> 0, ev: [], freeze: 0, slow: 0, over: false, winner: -1,
      p: [fighter(0, o.p1, -1.15), fighter(1, o.p2, 1.15)], mode: o.mode || 'cpu', opt: Object.assign({ dummy: 'stand', guard: 'none', infHeat: false, regen: true }, o.opt), cine: null, lastRound: -1 };
    g.p[0].auto = !!o.auto1; g.p[1].auto = !!o.auto2;
    if (o.ai1) g.p[0].ai = mkAI(o.ai1); if (o.ai2) g.p[1].ai = mkAI(o.ai2);
    place(g); return g;
  }
  function rnd(g) { let s = g.seed; s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; g.seed = s; return s / 4294967296; }
  function place(g) {
    g.p.forEach((f, i) => { const k = fighter(i, f.c, i ? 1.15 : -1.15); ['wins', 'auto', 'ai', 'maxCombo', 'landed'].forEach((q) => { k[q] = f[q]; }); Object.assign(f, k); f.st = 'idle'; });
  }
  const ev = (g, k, o) => { g.ev.push(Object.assign({ k }, o)); };
  const set = (f, s) => { f.st = s; f.t = 0; };
  const DOWNED = { down: 1, wake: 1, air: 1, splat: 1, crumple: 1 };
  const FREE = { idle: 1, walkF: 1, walkB: 1, crouch: 1, dash: 1, run: 1, ss: 1, bdash: 1 };
  const isDead = (f) => f.hp <= 0;

  /* 축: 1P→2P 방향 a, 화면 안쪽 방향 n */
  function axis(g) { const [p, q] = g.p; let x = q.x - p.x, z = q.z - p.z; const d = Math.sqrt(x * x + z * z) || 1e-6; x /= d; z /= d; return { x, z, nx: z, nz: -x, d }; }

  function face(f, o, k) {
    let x = o.x - f.x, z = o.z - f.z; const d = Math.sqrt(x * x + z * z); if (d < 1e-5) return; x /= d; z /= d;
    if (k >= 1) { f.fx = x; f.fz = z; return; }
    let a = f.fx + (x - f.fx) * k, b = f.fz + (z - f.fz) * k; const l = Math.sqrt(a * a + b * b) || 1; f.fx = a / l; f.fz = b / l;
  }

  /* ── 입력 읽기 ── */
  function readCmd(f, inp, ed) {
    const F = f.i ? B.l : B.r, K = f.i ? B.r : B.l; const h = { f: !!(inp & F), b: !!(inp & K), u: !!(inp & B.u), d: !!(inp & B.d) };
    const eF = !!(ed & F), eB = !!(ed & K); f.tapF++; f.tapB++; f.ff = Math.max(0, f.ff - 1);
    let dash = false, bd = false;
    if (eF) { if (f.tapF < 15) { dash = true; f.ff = 24; } f.tapF = 0; f.tapB = 99; }
    if (eB) { if (f.tapB < 15) bd = true; f.tapB = 0; f.tapF = 99; }
    // 위·아래 짧게 누르기 = 횡이동
    let ss = 0; if (h.u) f.uT++; else { if (f.uT > 0 && f.uT < 9) ss = 1; f.uT = 0; }
    if (h.d && !h.f && !h.b) f.dT++; else { if (!h.d && f.dT > 0 && f.dT < 8 && !f.dAtk) ss = -1; f.dT = 0; if (!h.d) f.dAtk = false; }
    // 버튼
    const press = ed & ATKB; if (press && h.d) f.dAtk = true;
    if (press) { f.buf = { b: press | (inp & ATKB & 240 & (f.bufT > 4 ? f.bufB || 0 : 0)), h: { f: h.f, b: h.b, u: h.u, d: h.d }, ff: f.ff > 0 }; f.bufB = (f.bufT > 5 ? f.bufB : 0) | press; f.buf.b |= f.bufB; f.bufT = 9; }
    else if (f.bufT > 0 && --f.bufT === 0) { f.buf = null; f.bufB = 0; }
    return { h, dash, bd, ss, press };
  }
  function pick(f, buf, o) {   // 버퍼에 담긴 버튼 → 기술 id
    const T = CH[f.c].t, b = buf.b, h = buf.h, dir = h.d ? 'd' : h.u ? 'u' : h.f ? 'f' : h.b ? 'b' : '';
    const P = b & (B.LP | B.RP), K = b & (B.LK | B.RK), both = (x) => (b & x) === x;
    if (b & B.HT) { if (f.rage && !f.rageUsed) return 'ra'; if (f.heat > 0) return 'hs'; if (!f.heatUsed) return 'hb'; }
    if (both(B.RP | B.LK)) { if (f.rage && !f.rageUsed) return 'ra'; if (f.heat > 0) return 'hs'; if (!f.heatUsed) return 'hb'; }
    if (b & B.TH || both(B.LP | B.LK) || both(B.RP | B.RK)) return 'th';
    if (b & B.SP || P === (B.LP | B.RP)) return h.f ? 'sF' : h.b ? 'sB' : h.d ? 'sD' : h.u ? 'sU' : 'sN';
    if (K === (B.LK | B.RK)) return 'sU';
    const n = b & B.LP ? '1' : b & B.RP ? '2' : b & B.LK ? '3' : b & B.RK ? '4' : ''; if (!n) return null;
    const L = [];
    if (f.st === 'dash' || f.st === 'run' || buf.ff) L.push('ff' + n);
    if (f.st === 'ss') L.push('ss' + n);
    if (h.d) { if (h.f) L.push('df' + n); if (h.b) L.push('db' + n); L.push('d' + n); }
    else if (f.wsT < 10) L.push('ws' + n);
    if (h.u) L.push('u' + n);
    if (h.f) L.push('f' + n); if (h.b) L.push('b' + n); L.push(n);
    for (const q of L) if (T[q]) return q; return null;
  }
  function start(g, f, id, o) {
    const m = CH[f.c].t[id]; if (!m) return false;
    f.mv = m; f.hit = 0; f.armorHit = false; f.landed0 = false; f.next = null; f.buf = null; f.bufT = 0; f.bufB = 0; f.lastCmd = id; f.sStart = f.st; set(f, 'atk'); f.lock = false; f.vs = 0; f.vf = 0;
    if (m.air) { f.air = true; } else { face(f, o, 1); if (m.warp) { f.warpS = rnd2(g, f); ev(g, 'warp', { i: f.i }); } }
    if (id === 'hb') { f.heatUsed = true; f.heat = HEAT; ev(g, 'heat', { i: f.i }); }
    if (id === 'hs') { f.heat = 1; ev(g, 'smash', { i: f.i }); }
    if (id === 'ra') { f.rageUsed = true; ev(g, 'rage', { i: f.i }); g.freeze = Math.max(g.freeze, 34); }
    ev(g, 'start', { i: f.i, id }); return true;
  }
  const rnd2 = (g, f) => ((g.tick >> 3) & 1 ? 1 : -1);

  /* ── 한 틱 ── */
  function step(g, i0, i1) {
    g.ev.length = 0; g.tick++; const ins = [i0 | 0, i1 | 0]; const [a, b] = g.p;
    if (g.phase === 'over') return g;
    if (g.freeze > 0) { g.freeze--; g.p.forEach((f, i) => { const inp = f.ai ? 0 : ins[i]; const ed = inp & ~f.prev; if (ed & ATKB) readCmd(f, inp, ed); f.prev = inp; }); return g; }
    g.pt++;
    if (g.phase === 'intro') { if (g.pt === 1) ev(g, 'round', { n: g.round }); if (g.pt >= (g.round === 1 ? 190 : 110)) { g.phase = 'fight'; g.pt = 0; ev(g, 'fight', {}); } }
    else if (g.phase === 'fight') { if (g.mode !== 'train') { g.time--; if (g.time % 60 === 0 && g.time <= 600 && g.time > 0) ev(g, 'tick', {}); if (g.time <= 0) timeUp(g); } }
    else if (g.phase === 'ko') { if (g.pt >= 170) { g.phase = 'win'; g.pt = 0; ev(g, 'win', { i: g.lastRound }); if (g.lastRound >= 0) { const w = g.p[g.lastRound]; if (FREE[w.st] || w.st === 'atk') set(w, 'win'); } } }
    else if (g.phase === 'win') { if (g.pt >= 170) nextRound(g); return motion(g, ins, true); }
    return motion(g, ins, g.phase !== 'fight');
  }
  function nextRound(g) {
    if (a2w(g) >= 0) { g.phase = 'over'; g.over = true; g.winner = a2w(g); ev(g, 'over', { i: g.winner }); return; }
    g.round++; g.phase = 'intro'; g.pt = 0; g.time = g.timeMax; g.cine = null; g.slow = 0; place(g);
  }
  const a2w = (g) => (g.p[0].wins >= g.need && g.p[1].wins >= g.need ? (g.p[0].hp >= g.p[1].hp ? 0 : 1) : g.p[0].wins >= g.need ? 0 : g.p[1].wins >= g.need ? 1 : -1);
  function timeUp(g) { const [a, b] = g.p; g.phase = 'ko'; g.pt = 0; g.slow = 0; const w = a.hp === b.hp ? -1 : a.hp > b.hp ? 0 : 1; if (w < 0) { a.wins++; b.wins++; if (a.wins >= g.need && b.wins >= g.need) { a.wins--; b.wins--; } } else g.p[w].wins++; g.lastRound = w; ev(g, 'timeup', { i: w }); }
  function koCheck(g) {
    if (g.phase !== 'fight') return; const [a, b] = g.p; if (!isDead(a) && !isDead(b)) return;
    if (g.mode === 'train') return;
    g.phase = 'ko'; g.pt = 0; g.slow = 70; const w = isDead(a) && isDead(b) ? -1 : isDead(a) ? 1 : 0; if (w < 0) { a.wins++; b.wins++; if (a.wins >= g.need && b.wins >= g.need) { a.wins--; b.wins--; } } else g.p[w].wins++;
    g.lastRound = w; ev(g, 'ko', { i: w, perfect: w >= 0 && g.p[w].hp >= HP, x: g.p[w < 0 ? 0 : 1 - w].x, z: g.p[w < 0 ? 0 : 1 - w].z }); g.p.forEach((f) => { if (isDead(f)) f.ko = true; });
  }

  function motion(g, ins, lock) {
    const A = axis(g), P = g.p; if (g.slow > 0) g.slow--;
    // 입력
    const C = P.map((f, i) => {
      let inp = lock ? 0 : ins[i], force = null;
      if (f.ai && !lock) { const r = think(g, f, P[1 - i], A); inp = r.b; force = r.m; }
      const ed = inp & ~f.prev; f.prev = inp; const c = readCmd(f, inp, ed); c.force = force; c.inp = inp; return c;
    });
    P.forEach((f, i) => state(g, f, P[1 - i], C[i], A, lock));
    P.forEach((f) => move(g, f, A));
    collide(g);
    // 판정은 두 사람을 함께(동시 히트 가능)
    const hits = []; P.forEach((f, i) => { const h = check(g, f, P[1 - i], C[1 - i]); if (h) hits.push(h); });
    if (hits.length === 2 && hits[0].m.lv !== 't' && hits[1].m.lv !== 't') { hits.forEach((h) => apply(g, h, C)); }
    else if (hits.length) { hits.sort((p, q) => (p.m.lv === 't' ? 1 : 0) - (q.m.lv === 't' ? 1 : 0)); apply(g, hits[0], C); }
    P.forEach((f, i) => tickBody(g, f, P[1 - i]));
    koCheck(g); return g;
  }

  function wantBlock(f, c, m) {   // 막기: 뒤 누르기(자동 가드면 가만히 있을 때도)
    if (f.guardAll) return m && m.lv === 'l' ? 'lo' : 'hi';
    if (c.h.b) return c.h.d ? 'lo' : 'hi';
    if (f.auto && !c.h.f && !c.h.u && (f.st === 'idle' || f.st === 'block' || f.st === 'crouch')) return c.h.d ? 'lo' : 'hi';
    return null;
  }

  function state(g, f, o, c, A, lock) {
    f.t++; f.wsT++; const T = CH[f.c], sp = T.spd; const can = !lock || g.phase === 'intro';
    const tryAtk = () => {
      if (lock) return false;
      if (c.force) { const id = c.force; if (id === 'ra' && (!f.rage || f.rageUsed)) return false; return start(g, f, id, o); }
      if (!f.buf) return false; const id = pick(f, f.buf, o); if (!id) { f.buf = null; return false; }
      return start(g, f, id, o);
    };
    const moveIn = () => {   // 자유 상태에서 이동 입력
      const h = c.h;
      if (c.bd) { set(f, 'bdash'); f.vf = 0; ev(g, 'dash', { i: f.i, b: 1 }); return true; }
      if (c.dash) { set(f, 'dash'); ev(g, 'dash', { i: f.i }); return true; }
      if (c.ss) { set(f, 'ss'); f.ss = c.ss; ev(g, 'step', { i: f.i }); return true; }
      if (h.u && f.uT >= 9) { set(f, 'jsq'); f.jd = h.f ? 1 : h.b ? -1 : 0; return true; }
      return false;
    };
    switch (f.st) {
      case 'idle': case 'walkF': case 'walkB': {
        f.vf = 0; f.vs = 0; f.air = false; face(f, o, 0.35);
        if (lock) { if (f.st !== 'idle') set(f, 'idle'); break; }
        if (tryAtk() || moveIn()) break;
        const h = c.h; if (h.d) { set(f, 'crouch'); break; }
        const w = h.f ? 'walkF' : h.b ? 'walkB' : 'idle'; if (w !== f.st) set(f, w);
        if (w === 'walkF') { f.vf = 1.55 * sp; if (f.tapF > 26 && A.d > 1.6) f.vf = 2.5 * sp; } else if (w === 'walkB') f.vf = -1.35 * sp; break;
      }
      case 'crouch': {
        f.vf = 0; f.vs = 0; face(f, o, 0.35); if (lock) { set(f, 'idle'); break; }
        if (tryAtk()) break; if (!c.h.d) { f.wsT = 0; set(f, 'idle'); if (c.ss) moveIn(); break; }
        if (c.h.f) f.vf = 0.8 * sp; break;
      }
      case 'dash': f.vf = f.t < 14 ? 5.0 * sp : 2.0 * sp; face(f, o, 1); if (tryAtk()) break; if (f.t > 6 && c.bd) { moveIn(); break; } if (c.ss) { moveIn(); break; } if (f.t >= 16) { if (c.h.f) set(f, 'run'); else set(f, 'idle'); } break;
      case 'run': f.vf = 5.6 * sp; face(f, o, 1); if (tryAtk()) break; if (!c.h.f || A.d < 0.95) set(f, 'idle'); if (c.ss) moveIn(); break;
      case 'bdash': f.vf = f.t < 12 ? -5.2 * sp : f.t < 20 ? -1.6 : 0; if (f.t > 9 && c.ss) { moveIn(); break; } if (f.t > 11 && tryAtk()) break; if (f.t > 15 && c.bd) { set(f, 'bdash'); break; } if (f.t >= 24) set(f, 'idle'); break;
      case 'ss': { const k = f.t < 5 ? 2.2 : f.t < 17 ? 3.9 : 1.2; f.vf = 0; f.vs = k * f.ss * (sp * 0.5 + 0.5); face(f, o, 1); if (f.t > 9 && tryAtk()) break; if (f.t > 14) { if (c.ss || c.dash || c.bd) { moveIn(); break; } } if (f.t >= 22) set(f, 'idle'); break; }
      case 'jsq': f.vf = 0; if (f.t >= 5) { set(f, 'jump'); f.air = true; f.vy = 6.6; f.jv = f.jd > 0 ? 2.6 : f.jd < 0 ? -2.4 : 0; ev(g, 'jump', { i: f.i }); } break;
      case 'jump': f.vf = f.jv; if (!lock && f.buf && f.t > 3) { const id = f.buf.b & (B.LK | B.RK) ? 'j4' : 'j1'; start(g, f, id, o); f.vf = f.jv; } if (f.y <= 0 && f.vy <= 0) { f.y = 0; f.air = false; set(f, 'land'); ev(g, 'land', { i: f.i }); } break;
      case 'land': f.vf = 0; if (f.t >= 6) set(f, 'idle'); break;
      case 'atk': attack(g, f, o, c, A, lock); break;
      case 'hit': f.vf = f.kb; f.kb *= 0.86; face(f, o, 0.5); if (f.t >= f.stun) { f.combo = 0; endCombo(g, o); if (f.hitLow) { f.wsT = 0; } set(f, 'idle'); f.buf = f.bufT > 0 ? f.buf : null; } break;
      case 'block': f.vf = f.kb; f.kb *= 0.84; face(f, o, 0.5); if (f.t >= f.stun) { set(f, f.crouchBlk && c.h.d ? 'crouch' : 'idle'); if (f.crouchBlk && !c.h.d) f.wsT = 0; } break;
      case 'crumple': f.vf = 0; if (f.t >= 62) { set(f, 'down'); endCombo(g, o); ev(g, 'fall', { i: f.i, x: f.x, z: f.z, s: 0.5 }); } break;
      case 'spinA': f.vf = f.kb; f.kb *= 0.9; if (f.t >= f.stun) { endCombo(g, o); set(f, 'idle'); } break;
      case 'splat': f.vf = 0; f.vy = 0; f.y = Math.max(0, f.y - (f.t > 20 ? 0.02 : 0)); if (f.t >= 58) { f.y = 0; set(f, 'crumple'); f.t = 34; } break;
      case 'air': f.vf = f.kb; break;
      case 'down': {
        f.vf = 0; if (isDead(f) || g.phase === 'ko' || g.phase === 'win') break; if (f.t < 26) break; if (g.phase !== 'fight') break;
        const w = c.force || (f.buf && f.buf.b & (B.LK | B.RK) ? (f.buf.b & B.LK ? 'wu3' : 'wu4') : null); if (w === 'wu3' || w === 'wu4') { face(f, o, 1); start(g, f, w, o); break; }
        f.wd = c.h.b ? -1 : c.h.f ? 1 : 0; f.ws_ = c.ss || 0;
        if (f.wd || f.ws_ || c.h.u || (c.inp & ATKB) || f.t > 70) { set(f, 'wake'); f.buf = null; ev(g, 'step', { i: f.i }); } break;
      }
      case 'wake': f.vf = f.wd * (f.t < 18 ? 3.0 : 0); f.vs = f.ws_ * (f.t < 18 ? 2.4 : 0); face(f, o, 0.6); if (f.t >= 28) { f.vs = 0; set(f, 'idle'); } break;
      case 'grab': grabStep(g, f, o); break;
      case 'held': break;
      case 'brk': f.vf = f.t < 14 ? -2.6 : 0; if (f.t >= 26) set(f, 'idle'); break;
      case 'raA': raStep(g, f, o); break;
      case 'raV': break;
      case 'win': f.vf = 0; break;
      default: f.vf = 0;
    }
    if (f.st !== 'ss' && f.st !== 'wake') f.vs = 0;
  }
  function endCombo(g, o) { if (o.combo > 1) ev(g, 'comboEnd', { i: o.i, n: o.combo, d: o.comboDmg }); if (o.combo > o.maxCombo) o.maxCombo = o.combo; o.combo = 0; o.comboDmg = 0; o.sc = 1; const v = g.p[1 - o.i]; v.juggle = 0; v.tb = false; v.splat = false; }

  const total = (m) => m.st + m.ac + m.rc;
  function attack(g, f, o, c, A, lock) {
    const m = f.mv, t = f.t; f.vf = 0;
    if (m.air) { f.vf = f.jv; if (f.y <= 0 && f.vy <= 0) { f.y = 0; f.air = false; set(f, 'land'); f.mv = null; ev(g, 'land', { i: f.i }); } return; }
    // 축 따라가기
    if (t < (m.home ? m.st : m.st * 0.45)) face(f, o, m.home ? 0.6 : 0.4);
    if (m.warp) { if (t < 12) { const s = f.warpS; f.vs = 0; const w = 5.2 * s; f.x += A.nx * w * DT; f.z += A.nz * w * DT; } if (t === 12) face(f, o, 1); }
    // 나아가기
    const go = m.mv; if (go && t > m.st * 0.3 && t <= m.st + m.ac) { const n = m.st * 0.7 + m.ac; if (A.d > 1.12) f.vf = go / (n * DT); }
    if (m.hop) { const h = t / (m.st + m.ac + 6); f.y = h < 1 ? Math.max(0, 4 * h * (1 - h)) * (m.ht === 'L' ? 0.42 : 0.34) : 0; if (f.y < 0.02) f.y = 0; }
    // 연속기 이어가기
    if (m.nx && !f.next && t > 2 && t <= m.st + m.ac + 12) {
      const pb = c.press || (f.buf && f.bufT > 0 && !f.next ? f.buf.b : 0); if (pb && !lock) { const n = pb & B.LP ? '1' : pb & B.RP ? '2' : pb & B.LK ? '3' : pb & B.RK ? '4' : ''; if (n && m.nx[n]) { f.next = m.nx[n]; f.buf = null; f.bufT = 0; } }
      if (c.force && Object.values(m.nx).indexOf(c.force) >= 0) f.next = c.force;
    }
    if (f.next && t >= m.st + m.ac + 1) { const id = f.next; f.next = null; const s = f.lastCmd; start(g, f, id, o); f.t = 0; return; }
    if (t >= total(m)) { f.y = 0; f.mv = null; if (m.crouch) { f.wsT = 0; } set(f, c.h.d && !lock ? 'crouch' : 'idle'); if (m.fxEnd) ev(g, 'mvend', { i: f.i }); }
  }

  /* ── 움직임·벽·밀기 ── */
  function move(g, f, A) {
    if (f.st === 'held' || f.st === 'raV') return;
    let vx, vz;
    if (f.st === 'air' || f.st === 'hit' || f.st === 'block' || f.st === 'spinA' || f.st === 'splat') { vx = f.dx * f.vf; vz = f.dz * f.vf; } else { vx = f.fx * f.vf; vz = f.fz * f.vf; }
    vx += A.nx * f.vs; vz += A.nz * f.vs; f.x += vx * DT; f.z += vz * DT;
    if (f.st === 'air') {
      f.vy -= G * (1 + 0.085 * f.juggle) * DT; f.y += f.vy * DT; f.air = true;
      if (f.y <= 0 && f.vy < 0) { f.y = 0; f.air = false; const h = -f.vy; f.vy = 0; f.kb = 0; ev(g, 'fall', { i: f.i, x: f.x, z: f.z, s: Math.min(1, h / 7) }); endCombo(g, g.p[1 - f.i]); set(f, 'down'); }
    } else if (f.st === 'jump' || (f.st === 'atk' && f.mv && f.mv.air)) { f.vy -= G * DT; f.y = Math.max(0, f.y + f.vy * DT); }
    const r = Math.sqrt(f.x * f.x + f.z * f.z), L = R - 0.35;
    if (r > L) {
      const nx = f.x / r, nz = f.z / r, out = vx * nx + vz * nz; f.x = nx * L; f.z = nz * L; f.wall = 6;
      if (f.st === 'air' && out > 1.9 && !f.splat && f.y > 0.05 && f.t > 1) { f.splat = true; f.kb = 0; f.y = Math.max(0.12, Math.min(f.y, 0.75)); f.wx = nx; f.wz = nz; f.fx = -nx; f.fz = -nz; set(f, 'splat'); f.hp = Math.max(f.hp > 0 ? 1 : 0, f.hp - 5); ev(g, 'wall', { i: f.i, x: nx * R, y: f.y + 1, z: nz * R }); g.freeze = Math.max(g.freeze, 7); }
      else if (f.st === 'air') f.kb *= 0.3;
    } else if (f.wall > 0) f.wall--;
  }
  function collide(g) {
    const [a, b] = g.p; const no = { held: 1, raV: 1, down: 1, grab: 1, raA: 1 }; if (no[a.st] || no[b.st]) return; if (Math.abs(a.y - b.y) > 1.0) return;
    const min = (a.st === 'air' || b.st === 'air' ? 0.7 : 0.92) + ((CH[a.c].wt + CH[b.c].wt) - 2) * 0.2; let x = b.x - a.x, z = b.z - a.z; const d = Math.sqrt(x * x + z * z) || 1e-4; if (d >= min) return; x /= d; z /= d; const k = (min - d); const wa = a.wall ? 0 : b.wall ? 1 : 0.5; a.x -= x * k * wa; a.z -= z * k * wa; b.x += x * k * (1 - wa); b.z += z * k * (1 - wa);
  }

  /* ── 맞았는지 ── */
  function check(g, f, o, oc) {
    if (f.st !== 'atk' || g.phase !== 'fight') return null; const m = f.mv, t = f.t, H = m.hits; let idx = 0, ok = false;
    if (H) { for (let i = f.hit; i < H.length; i++) if (t >= m.st + H[i] && t < m.st + H[i] + 3) { idx = i; ok = true; break; } } else ok = !f.hit && t >= m.st && t < m.st + m.ac;
    if (!ok) return null;
    if (o.st === 'held' || o.st === 'raV' || o.st === 'grab' || o.st === 'raA' || o.st === 'wake' && o.t < 26 || o.st === 'brk') return null;
    const dx = o.x - f.x, dz = o.z - f.z, d = dx * f.fx + dz * f.fz, lat = Math.abs(dx * f.fz - dz * f.fx); const reach = m.r + 0.28;
    if (d < -0.35 || d > reach || lat > m.w + 0.3) return null;
    const lv = m.lv, air = o.st === 'air' || o.st === 'splat', om = o.st === 'atk' ? o.mv : null;
    if (lv === 't') { if (air || o.st === 'down' || o.st === 'crumple' || o.st === 'hit' || o.st === 'block' || o.st === 'spinA' || o.air || o.st === 'jump' || o.st === 'crouch' || (om && (om.crouch || om.hop || om.lv === 't' && o.t >= om.st))) return null; if (o.st === 'splat') return null; return { f, o, m, idx, last: true }; }
    if (o.st === 'down') { if (o.ko || (lv !== 'l' && !(m.ht === 'tb' || m.crouch)) || o.t < 8) return null; return { f, o, m, idx, last: true, otg: true }; }
    if (air) { if (lv === 'h' && o.y < 0.28 && o.st === 'air') return null; if (lv === 'l' && o.y > 0.75) return null; if (o.y > 2.0) return null; }
    else {
      const low = o.st === 'crouch' || (om && om.crush === 'h' && o.t > 5 && o.t < om.st + om.ac + 8) || (o.st === 'block' && o.crouchBlk) ; if (lv === 'h' && low) return null;
      if (lv === 'l' && (o.y > 0.16 || o.st === 'jump')) return null; if (o.st === 'jump' && o.y > 1.25 && lv !== 'h') return null;
    }
    return { f, o, m, idx, last: !H || idx === H.length - 1, n: H ? H.length : 1 };
  }
  const BLK = { idle: 1, walkB: 1, crouch: 1, block: 1, walkF: 0 };
  function apply(g, h, C) {
    const { f, o, m } = h, c = C[o.i], T = CH[f.c]; f.hit = h.idx + 1; const mx = (f.x + o.x) / 2, mz = (f.z + o.z) / 2;
    const Y = o.st === 'air' ? o.y + 0.35 : m.lv === 'h' ? 1.55 : m.lv === 'l' ? 0.35 : 1.15; const hx = f.x + (o.x - f.x) * 0.72, hz = f.z + (o.z - f.z) * 0.72;
    o.dx = f.fx; o.dz = f.fz;
    if (m.lv === 't') { if (o.st === 'atk' && o.t < o.mv.st + o.mv.ac && o.mv.armor === 1 && 0) return; endCombo(g, f); set(f, 'grab'); f.mv = m; f.cg = !!m.cg; set(o, 'held'); o.brkOk = false; face(f, o, 1); o.fx = -f.fx; o.fz = -f.fz; o.x = f.x + f.fx * 0.62; o.z = f.z + f.fz * 0.62; ev(g, 'grab', { i: f.i, x: hx, y: 1.3, z: hz, cg: f.cg }); return; }
    // 막기
    if (g.mode === 'train' && o.i === 1 && !o.ai) o.guardAll = g.opt.guard === 'all' || (g.opt.guard === 'after' && f.gAfter > 0);
    const wb = BLK[o.st] !== undefined && (BLK[o.st] || o.auto) ? wantBlock(o, c, m) : null; const canLow = wb === 'lo', canHi = wb === 'hi';
    if (wb && !(m.lv === 'm' && canLow) && !(m.lv === 'l' && canHi)) {
      const left = (m.hits ? m.ac - m.hits[h.idx] : m.ac - (f.t - m.st)) + m.rc; set(o, 'block'); o.crouchBlk = canLow; o.stun = h.last ? Math.max(8, left + m.bl) : (m.hits[h.idx + 1] - m.hits[h.idx]) + 6; o.kb = 2.4 + m.dmg * 0.05; f.sc = 1;
      const chip = f.heat > 0 ? Math.max(1, Math.round(m.dmg * 0.18 / (h.n || 1))) : m.sig && h.last ? 1 : 0; if (chip) o.hp = Math.max(1, o.hp - chip); g.freeze = Math.max(g.freeze, m.dmg > 18 ? 7 : 4);
      ev(g, 'block', { i: f.i, x: hx, y: Y, z: hz, s: m.dmg / 25, lv: m.lv, adv: m.bl, id: m.id, an: m.a, sig: m.sig }); if (h.last) f.gAfter = 40; return;
    }
    // 갑옷(파워 크러시): 상·중단을 맞고도 버팀
    const om = o.st === 'atk' ? o.mv : null, ch = !!om && o.t < om.st + om.ac && !h.otg; const arm = om && om.armor && o.t > 6 && o.t < om.st && m.lv !== 'l' && !m.rage;
    let base = m.dmg * T.pw / (h.n || 1); if (m.hits) base = h.last ? base * 1.35 : base * 0.88; if (f.heat > 0) base *= 1.08; if (f.rage) base *= 1.1; if (g.dmgK && g.dmgK[f.i]) base *= g.dmgK[f.i];
    if (arm) { const d = Math.max(1, Math.round(base * 0.7)); o.hp = Math.max(1, o.hp - d); o.armorHit = true; g.freeze = Math.max(g.freeze, 8); ev(g, 'armor', { i: o.i, x: hx, y: Y, z: hz, d }); f.combo = 0; return; }
    const inCombo = o.st === 'hit' || o.st === 'air' || o.st === 'splat' || o.st === 'crumple' || o.st === 'spinA' || h.otg; if (!inCombo) { f.combo = 0; f.comboDmg = 0; f.sc = 1; }
    const wasAir = o.st === 'air' || o.st === 'splat'; let k = f.sc; if (ch) base *= 1.2; const crouched = o.st === 'crouch' && m.lv === 'm';
    if (h.otg) k *= 0.5; let dmg = Math.max(1, Math.round(base * k)); if (m.rage) dmg = 0;
    f.combo++; f.landed++; f.sc = wasAir || f.combo > 1 ? Math.max(0.28, f.sc * (m.hits && !h.last ? 0.97 : wasAir ? 0.84 : 0.92)) : f.sc * (m.ht === 'L' ? 0.8 : m.hits ? 0.96 : 0.9);
    o.hp -= dmg; if (o.hp < 0) o.hp = 0; f.comboDmg += dmg; if (m.dot && h.last) { o.dot = m.dot; o.dotT = 0; ev(g, 'dot', { i: o.i }); } if (T.drain && f.heat > 0 && !isDead(f)) { f.hp = Math.min(HP, f.hp + Math.ceil(dmg * 0.35)); ev(g, 'drain', { i: f.i }); }
    const dead = o.hp <= 0; const heavy = dmg >= 18 || typeof m.ht === 'string'; g.freeze = Math.max(g.freeze, m.rage ? 16 : dead ? 16 : ch && heavy ? 14 : heavy ? 10 : m.hits && !h.last ? 4 : 6);
    if (o.st === 'atk') { o.mv = null; } o.next = null; o.buf = null; o.bufT = 0; o.vs = 0; o.hs = (o.hs + 1) & 7; o.hitLv = m.lv; o.hitA = m.a;
    ev(g, 'hit', { i: f.i, x: hx, y: Y, z: hz, d: dmg, lv: m.lv, ch, heavy, ko: dead, an: m.a, id: m.id, fx: m.fx, sig: m.sig, n: f.combo, air: wasAir, rage: m.rage, smash: m.smash, last: h.last });
    if (m.rage) { set(f, 'raA'); f.mv = m; set(o, 'raV'); o.y = 0; face(f, o, 1); o.fx = -f.fx; o.fz = -f.fz; g.cine = { i: f.i, t: 0 }; endCombo(g, f); f.combo = 1; return; }
    let e = m.ht; if (ch && m.ch) e = m.ch; if (h.otg) { o.t = Math.min(o.t, 6); o.kb = 0; return; }
    if (dead) e = typeof e === 'string' && e !== 'spin' && e !== 'pull' ? e : 'kd';
    const wt = CH[o.c].wt, jw = 1 / Math.sqrt(wt);
    const airS = (vy, kb) => { o.vy = vy; o.kb = kb; if (o.st !== 'air') { set(o, 'air'); } else o.t = 0; o.y = Math.max(o.y, 0.08); o.air = true; o.kind = e; };
    if (wasAir) {
      if (o.st === 'splat') { o.juggle++; if (e === 'tb' || e === 'L') { airS(5.2 * jw, 0.8); o.tb = true; } else if (o.splatN2) { airS(2.4, 0.4); } else { o.t = Math.min(o.t, 14); o.splatN2 = f.combo > 7; } return; }
      o.juggle++; const deep = m.hits && !h.last;
      if (e === 'tb' && !o.tb) { o.tb = true; airS(6.0 * jw, 2.0); ev(g, 'tornado', { i: o.i, x: o.x, z: o.z }); return; }
      if (e === 'ws') { airS(3.4 * jw, 7.5); return; } if (e === 'L') { airS(4.7 * jw, 1.5); return; } if (e === 'trip') { airS(1.6, 1.8); return; }
      airS((deep ? 2.7 : 3.9) * jw, deep ? 1.0 : typeof e === 'string' ? 4.4 : 2.2); return;
    }
    o.splatN2 = false;
    if (typeof e === 'number') { const left = (m.hits ? m.ac - m.hits[h.idx] : m.ac - (f.t - m.st)) + m.rc; set(o, 'hit'); o.hitLow = crouched || m.lv === 'l'; o.stun = Math.max(9, left + e + (ch ? 5 : 0) + (crouched ? 3 : 0)); o.kb = 2.0 + dmg * 0.07; return; }
    if (m.hits && !h.last) { set(o, 'hit'); o.stun = (m.hits[h.idx + 1] - m.hits[h.idx]) + 12; o.kb = 1.7; o.hitLow = false; return; }
    if (e === 'L') { o.juggle = 0; airS(7.6 * jw, 0.95); ev(g, 'launch', { i: o.i, x: o.x, z: o.z }); }
    else if (e === 'kd') airS(3.6, 4.6 / wt);
    else if (e === 'ws') airS(3.3, 9.0 / wt);
    else if (e === 'tb') { airS(5.4 * jw, 1.4); o.tb = true; }
    else if (e === 'trip') airS(2.5, 1.3);
    else if (e === 'spin') { set(o, 'crumple'); o.kb = 0; }
    else if (e === 'pull') { set(o, 'hit'); o.stun = 32; o.kb = -8.5; }
  }

  function grabStep(g, f, o) {
    const cg = f.cg, win = cg ? 12 : 20, t = f.t; o.x = f.x + f.fx * 0.62; o.z = f.z + f.fz * 0.62; o.y = 0;
    if (t <= win) { const b = o.buf; const aiB = o.ai && t === 10 && rnd(g) < o.ai.lv * (cg ? 0.5 : 0.7); if ((b && b.b & (cg ? B.TH | B.LP | B.RP : ATKB)) || aiB) { o.buf = null; set(f, 'brk'); set(o, 'brk'); ev(g, 'break', { x: (f.x + o.x) / 2, z: (f.z + o.z) / 2 }); f.mv = null; return; } }
    const H = cg ? [30, 46, 62] : [34, 58]; const n = H.indexOf(t);
    if (n >= 0) { const d = Math.max(1, Math.round(f.mv.dmg * CH[f.c].pw * (f.rage ? 1.1 : 1) * (g.dmgK && g.dmgK[f.i] || 1) / H.length)); o.hp = Math.max(0, o.hp - d); g.freeze = 7; f.combo++; f.landed++; f.comboDmg += d; ev(g, 'hit', { i: f.i, x: o.x, y: 1.2, z: o.z, d, lv: 'm', heavy: true, an: 'grab', id: f.mv.id, fx: f.mv.fx, sig: f.mv.sig, n: 0, last: n === H.length - 1, thr: 1, ko: o.hp <= 0 }); }
    if (t >= H[H.length - 1] + 1) { o.dx = f.fx; o.dz = f.fz; o.kb = 4.5; o.vy = 3.6; o.y = 0.5; o.juggle = 9; o.kind = 'kd'; set(o, 'air'); f.combo = 0; f.comboDmg = 0; f.mv = null; set(f, 'brk'); f.t = 6; }
  }
  const RA_H = [18, 30, 40, 50, 58, 66, 96];
  function raStep(g, f, o) {
    const t = f.t; o.x = f.x + f.fx * 1.0; o.z = f.z + f.fz * 1.0; g.cine = { i: f.i, t }; const n = RA_H.indexOf(t);
    if (n >= 0) { const last = n === RA_H.length - 1; let d = Math.round(f.mv.dmg * (last ? 0.4 : 0.1) * (g.dmgK && g.dmgK[f.i] || 1)); o.hp = Math.max(last ? 0 : 1, o.hp - d); f.combo++; f.landed++; f.comboDmg += d; g.freeze = last ? 14 : 4; ev(g, 'hit', { i: f.i, x: o.x - f.fx * 0.2, y: 0.9 + (n % 3) * 0.3, z: o.z - f.fz * 0.2, d, lv: 'm', heavy: last, an: 'ra', id: 'ra', fx: 'big', n: f.combo, last, ko: last && o.hp <= 0, rageHit: 1 }); }
    if (t >= RA_H[RA_H.length - 1] + 1 && o.st === 'raV') { o.dx = f.fx; o.dz = f.fz; o.kb = 8.5; o.vy = 5; o.y = 0.4; o.juggle = 9; o.kind = 'ws'; o.splat = false; set(o, 'air'); }
    if (t >= 128) { g.cine = null; f.mv = null; f.combo = 0; set(f, 'idle'); }
  }
  function tickBody(g, f, o) {
    if (f.gAfter > 0) f.gAfter--; if (g.phase !== 'fight') return;
    if (f.heat > 0 && f.st !== 'raA') { f.heat--; if (f.heat === 0) ev(g, 'heatEnd', { i: f.i }); }
    if (f.dot > 0 && ++f.dotT % 30 === 0) { f.dot--; if (f.hp > 1) f.hp--; }
    if (!f.rage && f.hp <= HP * RAGE && f.hp > 0) { f.rage = true; ev(g, 'rageOn', { i: f.i }); }
    if (g.mode === 'train') { const free = FREE[f.st] && o.combo === 0; if (g.opt.regen && free) { f.rg = (f.rg || 0) + 1; if (f.rg > 50) { f.hp = Math.min(HP, f.hp + 4); if (f.hp > HP * RAGE) f.rage = false; } } else f.rg = 0; if (f.hp < 1) f.hp = 1; if (g.opt.infHeat) { f.heatUsed = false; f.rageUsed = false; f.rage = true; } }
  }

  /* ── 컴퓨터 상대 ── lv 0(입문)~1(고수)
     사람처럼 반응 시간이 있고, 단계가 오를수록 막기·딜레이 캐치·공중 콤보·심리전이 정확해짐. 상대 버릇(하단·잡기·막기·앉기)도 라운드를 넘어 기억함 */
  function mkAI(lv) { return { lv, w: 0, b: 0, seen: null, seenT: 0, dec: null, jc: [], jk: -1, def: 0, was: '', acc: 0, me: { l: 1, m: 3, h: 3, t: 1, bk: 3, cr: 1, n: 4 } }; }
  const wrand = (g, L) => { let s = 0; for (const q of L) s += Math.max(0, q[1]); let r = rnd(g) * s; for (const q of L) { r -= Math.max(0, q[1]); if (r <= 0) return q[0]; } return L[0][0]; };
  const LISTS = {};   // 캐릭터별 기술 묶음(한 번만 만듦)
  function lists(c) {
    if (LISTS[c]) return LISTS[c]; const T = CH[c].t, base = [], ws = [], ff = [];
    for (const id in T) { const m = T[id]; if (m.air || m.lv === 't' || id.indexOf(',') > 0 || id === 'hb' || id === 'hs' || id === 'ra' || id === 'wu3' || id === 'wu4' || id.slice(0, 2) === 'ss') continue; (id.slice(0, 2) === 'ws' ? ws : id.slice(0, 2) === 'ff' ? ff : base).push(m); }
    return (LISTS[c] = { base, ws, ff });
  }
  const reach = (m) => m.r + 0.2 + (m.mv || 0) * 0.7 * m.st / (0.7 * m.st + m.ac);
  const usable = (f, id) => id === 'ra' ? f.rage && !f.rageUsed : id === 'hs' ? f.heat > 0 : id === 'hb' ? !f.heatUsed : true;
  // 남은 틱(left) 안에 닿는 가장 좋은 응징기
  function punish(g, f, o, left, d, deep) {
    const T = CH[f.c].t, L = lists(f.c); let best = null, bs = 0; const wsOk = f.st === 'crouch' || f.wsT < 9;
    const C = L.base.concat(wsOk ? L.ws : [], f.st === 'dash' || f.st === 'run' || left > 22 ? L.ff : []); if (usable(f, 'hs')) C.push(T.hs); if (usable(f, 'ra')) C.push(T.ra);
    for (const m of C) {
      if (m.st >= left - 1 || d > (d > 1.12 ? reach(m) : m.r + 0.2)) continue; if (m.lv === 'h' && o.mv && (o.mv.crouch || o.mv.crush === 'h')) continue;
      let v = m.dmg * (0.72 + rnd(g) * 0.56); if (m.ht === 'L') v += deep ? 42 : 12; else if (m.ht === 'spin') v += 26; else if (m.ht === 'tb') v += 12; else if (typeof m.ht === 'number' && m.nx) { let b = 0; for (const q in m.nx) { const n = T[m.nx[q]]; if (n.st <= m.rc + m.ht) b = Math.max(b, n.dmg); } v += b; }
      if (m.rage) v = o.hp <= 62 ? 90 : 30; if (m.smash) v -= f.heat > 200 ? 14 : 0; if (o.hp <= m.dmg * CH[f.c].pw) v += 60 - m.st;
      if (v > bs) { bs = v; best = m; }
    }
    return best;
  }
  // 공중 콤보 계획: 높이·거리·회수 시간을 앞날까지 따져 피해가 가장 큰 순서를 찾음
  function juggle(f, o, d, depth) {
    const T = CH[f.c].t, L = lists(f.c), jw = 1 / Math.sqrt(CH[o.c].wt); const C = L.base.filter((m) => m.lv !== 'l' || m.r > 1.3); if (f.st === 'dash' || f.st === 'run' || d > 1.25) C.push(...L.ff); if (f.wsT < 9) C.push(...L.ws); if (usable(f, 'hs')) C.push(T.hs); if (usable(f, 'ra')) C.push(T.ra);
    const go = (s, dep, only) => {
      let bv = 0, bl = []; const gr = G * (1 + 0.085 * s.jg);
      for (const m of only || C) {
        const n = s.wait + m.st, t = n * DT; let y = s.y, dd = s.d;
        if (s.sp > 0) { if (n > s.sp) continue; } else { y = s.y + s.vy * t - gr * t * t / 2; dd += s.kb * t; if (y < 0.12) continue; }
        if (y > 1.9 || (m.lv === 'h' && y < 0.36 && !s.sp) || (m.lv === 'l' && y > 0.65)) continue; if (dd > (dd > 1.12 ? reach(m) - 0.06 : m.r + 0.14)) continue;
        const w = m.hits ? 0.86 : 1, tb = m.ht === 'tb' && !s.tb; let v = m.dmg * s.sc * w; if (m.rage) v = o.hp <= 70 ? 200 : 40; else if (m.smash) v -= f.heat > 240 ? 12 : 0;
        let l = [m.id]; if (dep > 1 && !m.rage && !m.smash) {
          const e = m.ht, N = { y: Math.max(0.08, y), jg: s.jg + (m.hits ? m.hits.length : 1), tb: s.tb || tb, sc: Math.max(0.28, s.sc * 0.84 * (m.hits ? 0.9 : 1)), d: Math.min(dd, Math.max(0.95, dd - (m.mv || 0) * 0.6)), sp: 0 };
          N.vy = (tb ? 6 : e === 'ws' ? 3.4 : e === 'L' ? 4.7 : e === 'trip' ? 1.6 / jw : 3.9) * jw; N.kb = tb ? 2 : e === 'ws' ? 7.5 : e === 'L' ? 1.5 : e === 'trip' ? 1.8 : typeof e === 'string' ? 4.4 : 2.2;
          N.wait = (m.hits ? 2 : m.ac) + m.rc; const a = go(N, dep - 1); let r = a; if (m.nx) { N.wait = m.ac + 1; const b = go(N, dep - 1, Object.values(m.nx).map((q) => T[q])); if (b.v > a.v) r = b; } v += r.v; l = l.concat(r.l);
        }
        if (v > bv) { bv = v; bl = l; }
      }
      return { v: bv, l: bl };
    };
    return go({ y: o.y, vy: o.vy, kb: o.st === 'splat' ? 0 : o.kb, d, jg: o.juggle, tb: o.tb, sc: f.sc, wait: 0, sp: o.st === 'splat' ? 56 - o.t : 0 }, depth, null).l;
  }
  let think = function (g, f, o, A) {
    const a = f.ai, lv = a.lv, T = CH[f.c].t, F = f.i ? B.l : B.r, K = f.i ? B.r : B.l, d = A.d, me = a.me; const free = FREE[f.st], hit = (p) => rnd(g) < p, no = { b: 0, m: null }, go = (m, b) => ({ b: b || 0, m });
    if (a.w > 0) a.w--; if (a.def > 0) a.def--; const om = o.st === 'atk' ? o.mv : null;
    // 상대 버릇 기억(오래된 것은 조금씩 잊음)
    if (o.st !== a.was) { if (o.st === 'block') { me.bk++; if (o.crouchBlk) me.cr += 1.5; } else if (o.st === 'crouch') me.cr++; else if (o.st === 'hit') me.n++; if (me.bk + me.cr + me.n > 26) { me.bk *= 0.7; me.cr *= 0.7; me.n *= 0.7; } a.was = o.st; }
    // 막기: 새 공격이 보이면 한 번 판단
    if (om && !om.air) {
      if (a.seen !== om || a.seenT > o.t) {
        a.seen = om; me[om.lv === 's' ? 'm' : om.lv]++; if (me.l + me.m + me.h + me.t > 30) { me.l *= 0.7; me.m *= 0.7; me.h *= 0.7; me.t *= 0.7; }
        const low = me.l / (me.l + me.m + me.h), p = 0.24 + lv * 0.72; a.dec = null;
        if (om.lv === 't') { if (hit(lv * 0.42 + 0.3 * lv * Math.min(1, me.t / 8)) && om.st >= 12) a.dec = 'duck'; }
        else if (hit(p)) a.dec = om.lv === 'l' ? (hit((om.st >= 19 ? 0.18 + lv * 0.62 : lv * 0.42) + lv * Math.max(0, low - 0.2) * 0.7) ? 'lo' : 'hi') : om.lv === 'm' ? (hit(0.88 + lv * 0.11) ? 'hi' : 'lo') : 'hi';
        if (a.dec === 'hi' && lv > 0.4 && free) { if (om.lv === 'h' && om.st >= 13 && !om.nx && hit(0.42 * lv)) a.dec = 'duck'; else if (om.w < 0.5 && !om.home && om.st > 14 && hit(0.2 * lv)) a.dec = 'ss'; else if (om.lv !== 'l' && om.st > 16 && f.hp > 45 && hit(0.12 * lv)) a.dec = 'arm'; }
      }
      a.seenT = o.t; const see = Math.max(3, 13 - lv * 9), near = d < om.r + 1.0 + (om.mv || 0) * 0.7;
      if (free && near && o.t < om.st + om.ac && o.t >= see) {
        // 느린 기술은 발동 전에 끊기
        if (lv > 0.35 && !om.armor && o.t <= see + 2 && om.st - o.t > 11 && d < 1.35 && hit(0.3 * lv)) { const p = punish(g, f, o, om.st - o.t, d, true); if (p && !p.rage) return go(p.id); }
        if (a.dec === 'ss' && o.t < om.st - 4) return { b: 0, m: null, ss: hit(0.5) ? 1 : -1 }; if (a.dec === 'arm' && o.t < om.st - 7) return go(T.sF.armor ? 'sF' : 'b2');
        if (a.dec === 'duck') return go(null, B.d); if (a.dec === 'hi') return go(null, K); if (a.dec === 'lo') return go(null, K | B.d); if (o.t < om.st) return no;
      }
      // 딜레이 캐치: 막았거나 헛친 뒤 남은 틈에 닿는 가장 좋은 기술
      if (free && o.t >= om.st + om.ac && !(om.nx && o.next)) {
        const left = total(om) - o.t; if (a.pt !== om || a.pq > o.t) { a.pt = om; a.pk = hit(0.12 + lv * 0.86); } a.pq = o.t;
        if (a.pk && left > 11) { const p = punish(g, f, o, left, d, lv > 0.3); if (p) { a.pk = false; if (lv < 0.3 && p.ht === 'L') return go('1'); return go(p.id); } if (left > 17 && d < 2.9 && f.st !== 'dash' && f.st !== 'run' && lv > 0.4) return { b: F, m: null, dash: 1 }; if (left > 14) return go(null, F); }
      }
    }
    if (f.st === 'block') { a.w = Math.min(a.w, Math.round(7 - lv * 7)); return go(null, a.dec === 'lo' ? K | B.d : K); }
    // 연속기 잇기: 맞았으면 이어지는 것, 막혔으면 하단·중단을 섞거나 멈춤
    if (f.st === 'atk') {
      const mm = f.mv; if (!mm.nx && !f.hit) return no; const at = mm.st + mm.ac;
      // 고유 연속기를 끝까지 이어 보기
      if (f.t === at && mm.nx && a.plan && a.plan.indexOf(mm.id + ',') === 0 && o.st !== 'air') { const q = mm.id + ',' + a.plan.slice(mm.id.length + 1).split(',')[0]; if (T[q] && hit(o.st === 'hit' ? 0.96 : o.st === 'block' ? 0.72 : 0.4)) return go(q); a.plan = ''; }
      if (f.t === at && f.hit && mm.nx) {
        const L = Object.values(mm.nx).map((q) => T[q]); if (o.st === 'air' || o.st === 'splat') { if (a.jc.length && L.some((m) => m.id === a.jc[0])) return go(a.jc.shift()); return no; }
        if (o.st === 'hit') { const N = L.filter((m) => typeof mm.ht === 'number' && m.st <= mm.rc + mm.ht); if (N.length && hit(0.35 + lv * 0.63)) { N.sort((p, q) => q.dmg - p.dmg); return go((hit(lv) ? N[0] : N[Math.floor(rnd(g) * N.length)]).id); } }
        else if (o.st === 'block' && hit(0.42 - lv * 0.1)) { const cr = o.crouchBlk || me.cr > me.bk; const S = L.map((m) => [m.id, m.lv === 'l' ? (cr ? 0.4 : 2.4) : m.lv === 'm' ? (cr ? 2.6 : 1) : 0.6]); return go(wrand(g, S)); }
      }
      if (f.t === total(mm) - 1 && o.st === 'block' && mm.bl < -4) a.def = 8 + Math.round(lv * 10); return no;
    }
    if (f.st === 'down') { if (f.t > 26 + (1 - lv) * 24 && hit(0.10 + 0.1 * lv)) { const r = rnd(g), close = d < 1.7; if (close && r < 0.2) return go(hit(0.5) ? 'wu3' : 'wu4'); return r < 0.5 ? go(null, K) : r < 0.85 ? go(null, B.u) : go(null, F); } return no; }
    if (!free) return no;
    // 공중 콤보
    if (o.st === 'air' || o.st === 'splat') {
      const key = o.juggle * 2 + (o.st === 'splat' ? 1 : 0) + f.landed * 100; if (a.jk !== key) { a.jk = key; a.jok = hit(0.3 + lv * 0.7); }
      if (!a.jok) return d > 1.35 ? go(null, F) : no; if (f.st === 'bdash') return no;
      a.jc = juggle(f, o, d, lv < 0.3 ? 1 : lv < 0.6 ? 2 : 3); if (a.jc.length) return go(a.jc.shift());
      if (o.y < 0.4 && o.vy < 0) return go(null, d > 1.6 ? F : 0); if (d > 1.15) return f.st === 'dash' || f.st === 'run' || d < 1.4 ? go(null, F) : { b: F, m: null, dash: 1 }; return no;
    }
    if (o.st === 'crumple' && o.t < 44) { if (d > 1.3) return go(null, F); if (a.jk !== -2) { a.jk = -2; a.jok = hit(0.3 + lv * 0.7); } return go(a.jok ? (o.hp <= 62 && usable(f, 'ra') ? 'ra' : 'df2') : 'f3'); }
    // 쓰러진 상대: 바닥 치기, 또는 일어나는 때에 맞춰 중단·하단·잡기 중 하나
    if (o.st === 'down') { if (o.t > 8 && o.t < 40 && d < 1.45 && hit(0.02 + 0.07 * lv)) return go('d4'); if (d > 1.55) return go(null, F); if (d < 1.0) return go(null, K); return no; }
    if (o.st === 'wake') {
      if (a.ok !== g.tick - o.t) { a.ok = g.tick - o.t; a.om = hit(0.25 + lv * 0.6) ? wrand(g, [['d4', 1.6 + (me.bk > me.cr ? 1 : 0)], ['df2', 0.8 + lv], ['f3', 1.6], ['th', 1.3], ['ff3', 0.8], ['sD', 1], ['df1', 1.4]]) : null; }
      if (a.om) { const m = T[a.om]; if (28 - o.t <= m.st) { const id = a.om; a.om = null; if (d < reach(m)) return go(id); } } if (d > 1.4) return go(null, F); return go(null, a.om ? 0 : K);
    }
    // 불리할 때는 막거나 피함
    if (a.def > 0 && lv > 0.2) { if (f.st !== 'ss' && a.def > 6 && hit(0.05 * lv)) return hit(0.5) ? { b: 0, m: null, ss: hit(0.5) ? 1 : -1 } : { b: K, m: null, bd: 1 }; return go(null, K); }
    if (a.w > 0) return go(null, a.b);
    if (f.st === 'ss' && f.t > 9 && d < 1.6) return go(hit(0.6) ? 'ss2' : 'ss4');
    // 새로 정함
    const slow = Math.round((1 - lv) * (1 - lv) * 34); a.b = 0; const cr = o.st === 'crouch' || (o.st === 'block' && o.crouchBlk), stun = o.st === 'block' || o.st === 'hit' ? o.stun - o.t : 0;
    if (usable(f, 'ra') && d < 1.7 && hit(o.hp <= 62 ? 0.03 + lv * 0.10 : 0.01 + (1 - lv) * 0.05)) return go('ra');
    if (usable(f, 'hb') && lv > 0.2 && d < 1.7 && hit((f.hp < HP * 0.65 ? 0.10 : 0.04) * lv)) return go('hb');
    if (f.heat > 0 && d < 2.1 && (f.heat < 90 || (o.hp <= 44 && hit(0.12)))) return go('hs');
    if (d > 3.2) { if (T.sN.r > 3 && d < 4.2 && hit(0.12 + 0.2 * lv)) return go('sN'); a.b = F; a.w = 8 + Math.floor(rnd(g) * 10); if (hit(0.35 + 0.25 * lv)) return { b: F, m: null, dash: 1 }; return go(null, F); }
    if (d > 1.75) {   // 중거리: 간격을 재다가 파고들거나, 헛치기를 유도
      const far = T.sN.r > 1.9, r = rnd(g), at = 0.26 + 0.2 * lv; if (f.st === 'dash' || f.st === 'run') return go(d < 2.0 ? wrand(g, [['ff2', 2], ['ff3', 1.6], ['ff1', 2], ['ff4', 1.2], ['th', d < 1.35 ? 1.5 : 0], ['df1', d < 1.5 ? 2 : 0]]) : null, F);
      if (r < at) { a.w = 4 + slow; const S = [['sF', 1.4 - 0.7 * lv], ['ff3', 1.5], ['ff2', 1.2], ['ff4', 1.2], ['f3', 1.6], [far ? 'sN' : 'f3', far ? 1.6 : 0], [T.sD.r > 1.6 ? 'sD' : 'f3', 1.2]].filter((q) => d < reach(T[q[0]]) + 0.05); if (S.length) return go(wrand(g, S)); return { b: F, m: null, dash: 1 }; }
      if (r < at + 0.30) { a.b = F; a.w = 5 + Math.floor(rnd(g) * 8); return go(null, F); } if (r < at + 0.40) return { b: 0, m: null, ss: hit(0.5) ? 1 : -1 }; if (r < at + 0.47 && lv > 0.4) return { b: K, m: null, bd: 1 }; a.b = K; a.w = 6 + slow; return go(null, K);
    }
    const agg = 0.36 + lv * 0.34 + (stun > 3 ? 0.18 : 0) + (o.hp < 40 ? 0.08 : 0) + (g.time < 600 && f.hp < o.hp ? 0.2 : 0), r = rnd(g);
    if (r < agg) {   // 붙었을 때: 상대가 서서 막으면 하단·잡기, 앉으면 중단 띄우기
      a.w = 3 + slow; const s = me.bk / (me.bk + me.n), c = me.cr / (me.bk + me.cr + 1), risk = o.hp < 35 ? 0.4 : 1; const Q = stun > 2;
      if (cr) return go(wrand(g, [['df2', 2 + 3 * lv], ['df1', 1.5], ['f3', 1.5], ['b2', 0.6], ['sU', lv], ['3', 1.2]]));
      return go(wrand(g, [['1', Q ? 3 : 4.5], ['2', 1.4], ['df1', 4], ['3', 1.6], ['4', 1 - 0.5 * c], ['df4', 1.4], ['f1', 1.8], ['3', T['3'].nx ? 1 : 0], ['2', T['2'].nx ? 1.2 : 0], ['d3', (1.2 + 2.2 * s) * (0.6 + 0.6 * lv)], ['db3', 0.8 + 1.8 * s], ['d4', (0.5 + 1.2 * s) * risk], ['sD', (0.5 + 1.2 * s) * risk * (T.sD.bl > -16 ? 1.4 : 0.8)], ['th', d < 1.3 ? (1 + 3 * s) * (0.5 + lv) * (1 - 0.6 * c) : 0], [T.sB.lv === 't' ? 'sB' : 'b4', (0.6 + s) * (d < 1.4 ? 1 : 0)], ['df2', (0.5 + 2.6 * c) * risk], ['ws2', f.wsT < 9 ? 1.5 : 0], ['f2', 0.8], ['b1', 0.8], ['b2', o.hp < 40 ? 1 : 0.5], ['sN', 1.1 - 0.4 * lv], ['f4', 0.9], ['df3', 1.2], ['u4', 0.3 + 0.6 * c]]));
    }
    if (r < agg + 0.18) { a.b = hit(0.75 - 0.3 * me.l / (me.l + me.m + me.h)) ? K : K | B.d; a.w = 5 + slow; return go(null, a.b); } if (r < agg + 0.26) return { b: 0, m: null, ss: hit(0.5) ? 1 : -1 }; if (r < agg + 0.34) return { b: K, m: null, bd: 1 }; a.w = 3 + slow; if (lv > 0.3) a.b = K; return go(null, a.b);
  };
  // 연속기의 첫 타를 고르면 어떤 연속기로 이어갈지 함께 정함
  const STR = {}; function strings(c, id) { const L = STR[c] || (STR[c] = Object.keys(CH[c].t).filter((k) => k.indexOf(',') > 0 && !CH[c].t[k].nx)); return L.filter((k) => k.indexOf(id + ',') === 0); }
  // think 가 돌려주는 ss/dash/bd 를 이동으로 바꿈
  const think0 = think;
  think = function (g, f, o, A) {
    const r = think0(g, f, o, A); if (r.m && f.st !== 'atk') { const L = strings(f.c, r.m); f.ai.plan = L.length && rnd(g) < 0.35 + 0.4 * f.ai.lv ? L[Math.floor(rnd(g) * L.length)] : ''; } if ((r.ss || r.dash || r.bd) && FREE[f.st]) { if (r.ss) { set(f, 'ss'); f.ss = r.ss; ev(g, 'step', { i: f.i }); } else if (r.dash) { set(f, 'dash'); ev(g, 'dash', { i: f.i }); } else { set(f, 'bdash'); ev(g, 'dash', { i: f.i, b: 1 }); } } return r;
  };
  // 연습 상대 입력
  function dummy(g) { const o = g.p[1], k = g.opt.dummy; o.guardAll = g.opt.guard === 'all' || (g.opt.guard === 'after' && g.p[0].gAfter > 0); if (k === 'crouch') return B.d; if (k === 'jump') return g.tick % 70 < 30 ? B.u : 0; return 0; }

  function hash(g) { const r = (v) => Math.round(v * 100), q = (f) => [f.hp, r(f.x), r(f.z), r(f.y), f.st, f.t, f.wins].join(':'); return g.tick + '|' + g.time + '|' + g.round + '|' + g.phase + '|' + g.p.map(q).join('|'); }
  function snap(g) { return JSON.parse(JSON.stringify(g, (k, v) => (k === 'mv' && v ? { __m: v.id } : v))); }
  function restore(g, s) { const c = JSON.parse(JSON.stringify(s)); c.p.forEach((f) => { if (f.mv && f.mv.__m) f.mv = CH[f.c].t[f.mv.__m]; }); Object.assign(g, c); return g; }
  root.BF_SIM = { create, step, B, HP, R, HEAT, axis, hash, snap, restore, dummy, mkAI, total, pick, start, FREE, RA_H };
})(typeof window !== 'undefined' ? window : globalThis);
