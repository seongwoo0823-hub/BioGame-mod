/* 바이오 파이터즈 3D — 기술 입력 연습: 누르는 법을 화면에 보여 주고, 눌린 단계에 불을 켜고, 성공을 판정하고, 시범을 보임 */
(function (root) {
  'use strict';
  const BN = { 1: ['왼손', 'LP', 'U', '□'], 2: ['오른손', 'RP', 'I', '△'], 3: ['왼발', 'LK', 'J', '✕'], 4: ['오른발', 'RK', 'K', '○'], SP: ['필살', 'SP', 'O', 'R1'], TH: ['잡기', 'TH', 'H', 'L1'], HT: ['히트', 'HT', 'L', 'R2'] };
  const DN = { f: ['앞', 'D'], b: ['뒤', 'A'], d: ['아래', 'S'], u: ['위', 'W'], df: ['앞+아래', 'S+D'], db: ['뒤+아래', 'S+A'] };
  const SPD = { sN: '', sF: 'f', sB: 'b', sD: 'd', sU: 'u' };
  /* 기술 id → 누르는 순서. k: hold 누른 채 / tap 톡 / long 길게 / rel 떼기 / btn 버튼 / state 상태 */
  function steps(id) {
    if (id in SPD) return (SPD[id] ? [{ k: 'hold', d: SPD[id] }] : []).concat({ k: 'btn', b: 'SP' });
    if (id === 'th') return [{ k: 'btn', b: 'TH' }]; if (id === 'hb') return [{ k: 'btn', b: 'HT' }];
    if (id === 'hs') return [{ k: 'state', t: '히트 켜진 동안' }, { k: 'btn', b: 'HT' }]; if (id === 'ra') return [{ k: 'state', t: '체력이 적을 때(레이지)' }, { k: 'btn', b: 'HT' }];
    const P = id.split(','), m = /^([a-z]*)(\d)$/.exec(P[0]), o = []; if (!m) return o; const pre = m[1], b = m[2];
    if (pre === 'ff') o.push({ k: 'tap', d: 'f' }, { k: 'hold', d: 'f' }); else if (pre === 'ws') o.push({ k: 'long', d: 'd' }, { k: 'rel', d: 'd' }); else if (pre === 'ss') o.push({ k: 'tap', d: 'u' }); else if (pre === 'j') o.push({ k: 'long', d: 'u' }); else if (pre === 'wu') o.push({ k: 'state', t: '누워 있을 때' }); else if (pre) o.push({ k: 'hold', d: pre });
    o.push({ k: 'btn', b }); for (let i = 1; i < P.length; i++) o.push({ k: 'btn', b: P[i], link: i }); return o;
  }
  /* 말로 풀어 쓴 설명 */
  function say(id) {
    const n = (b) => BN[b][0], P = id.split(','), m = /^([a-z]*)(\d)$/.exec(P[0]);
    if (id in SPD) return SPD[id] ? `${DN[SPD[id]][0]} 방향을 누른 채 필살 버튼` : '방향을 누르지 말고 필살 버튼 (왼손+오른손을 함께 눌러도 돼요)';
    if (id === 'th') return '상대 가까이에서 잡기 버튼 (왼손+왼발을 함께 눌러도 돼요)'; if (id === 'hb') return '히트 버튼 한 번 (라운드마다 한 번만 쓸 수 있어요)'; if (id === 'hs') return '히트가 켜져 있는 동안 히트 버튼을 한 번 더'; if (id === 'ra') return '체력이 적어 레이지일 때 히트 버튼';
    const pre = m[1], b = n(m[2]), tail = P.slice(1).map((x) => ' → ' + n(x)).join('') + (P.length > 1 ? ' (앞 기술이 나가는 동안 이어서)' : '');
    return ({ ff: `앞을 톡, 다시 앞을 누른 채 ${b}`, ws: `아래를 길게 눌러 앉았다가, 떼자마자 ${b}`, ss: `위를 톡 쳐서 옆으로 비켜선 다음 바로 ${b}`, j: `위를 길게 눌러 뛰어오른 다음 ${b}`, wu: `쓰러져 누워 있을 때 ${b}`, '': b }[pre] || `${(DN[pre] || [''])[0]} 방향을 누른 채 ${b}`) + tail;
  }
  /* 시범: 상태를 보고 눌러 주는 가상 손 */
  function demo(id, B) {
    const S = steps(id), P = id.split(','); let t = 0, hold = 0, k = 0, gap = 0, cur = 0; const btn = (b) => B[BN[b][1]], F = { f: B.r, b: B.l, u: B.u, d: B.d, df: B.d | B.r, db: B.d | B.l };
    return function (f) {   // 이번 틱에 누를 값
      t++; if (t > 240) return -1; if (hold > 0) { hold--; return cur; } const press = (v, n) => { cur = v; hold = n - 1; return v; };
      if (k > 0) { const want = P.slice(0, k).join(','); if (k >= P.length) return f.mv ? 0 : t > 30 ? -1 : 0; if (f.mv && f.mv.id === want) { if (gap++ > 5) { gap = 0; const b = P[k++]; return press(btn(b), 2); } } return 0; }
      const first = S.find((s) => s.k === 'btn'), pre = S[0] !== first ? S[0] : null, go = (d) => { k = 1; return press(btn(first.b) | (d ? F[d] : 0), 3); };
      if (t < 8) return 0; if (!pre || pre.k === 'state') { if (/^wu/.test(id) && !(f.st === 'down' && f.t > 24)) return 0; return go(''); }
      if (pre.k === 'hold') return t < 13 ? F[pre.d] : go(pre.d);
      if (pre.k === 'tap' && pre.d === 'f') return t < 11 ? B.r : t < 15 ? 0 : t < 18 ? B.r : go('f');
      if (pre.k === 'tap') return t < 11 ? B.u : f.st === 'ss' && f.t > 5 ? go('') : 0;
      if (pre.d === 'd') return t < 32 ? B.d : t < 35 ? 0 : go('');
      return f.st === 'jump' && f.t > 5 ? go('') : t < 40 ? B.u : 0;
    };
  }
  /* 연습하기 전에 필요한 상태를 맞춰 줌 */
  function prep(id, g, HP) {
    const f = g.p[0]; if (id === 'ra') { f.rage = true; f.rageUsed = false; f.hp = Math.min(f.hp, HP * 0.2 | 0); f.rg = 0; } else { f.rage = false; if (f.st !== 'raA') f.hp = HP; if (id === 'hs') { if (f.heat < 60) f.heat = 300; f.heatUsed = true; } else if (id === 'hb') { if (!f.mv) { f.heat = 0; f.heatUsed = false; } } else f.heat = 0; }
    if (/^wu/.test(id) && f.st === 'idle' && f.t > 24) { f.st = 'down'; f.t = 0; f.mv = null; f.dx = -f.fx; f.dz = -f.fz; } g.p[1].hp = HP;
  }
  const GROUP = [['필살 · 히트 · 레이지', (k) => /^s[NFBDU]$|^h[bs]$|^ra$/.test(k)], ['기본과 연속기', (k) => /^\d/.test(k)], ['방향 기술', (k) => /^(f|df|d|db|b|u)\d/.test(k)], ['움직이며 쓰는 기술 · 잡기', () => true]];
  const order = (T) => { const done = new Set(), out = []; GROUP.forEach(([t, f]) => { const L = Object.keys(T).filter((k) => !done.has(k) && f(k)); L.forEach((k) => done.add(k)); out.push([t, L]); }); return out; };

  function create(X) {   // X: {B, HP, CH, arrow, LS, touch, play, reset, match()}
    const { B, CH } = X, $ = (s) => document.querySelector(s), box = $('#drill'), his = $('#ih'); let on = false, id = '', T = null, c = '', list = [], ok = 0, dm = null, last = null, st = [], msg = '', tone = '', nextT = 0, dev = X.touch ? 't' : 'k', prevIn = 0, H = [], lead = 0, sat = 0, done = {}, demoN = 0, waitT = 0;
    try { done = JSON.parse(X.LS('bf_drill') || '{}'); } catch (e) { done = {}; }
    const setDev = (d) => { if (dev !== d) { dev = d; if (on) draw(); } }; addEventListener('keydown', () => setDev('k')); addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') setDev('t'); }); addEventListener('gamepadconnected', () => setDev('p'));
    const key = (b) => (dev === 'k' ? `<kbd>${BN[b][2]}</kbd>` : dev === 'p' ? `<kbd>${BN[b][3]}</kbd>` : ''), KT = { hold: '누른 채', tap: '톡', long: '길게', rel: '떼기' };
    const chip = (s, i) => s.k === 'btn' ? `<div class="dc b" data-i="${i}" data-b="${s.b}"><b>${BN[s.b][0]}</b>${key(s.b)}</div>` : s.k === 'state' ? `<div class="dc s" data-i="${i}"><b>${s.t}</b></div>` : `<div class="dc" data-i="${i}">${X.arrow(s.d)}<span>${s.k === 'hold' && s.d.length > 1 ? '함께 누른 채' : KT[s.k]}</span>${dev === 'k' ? `<kbd>${DN[s.d][1]}</kbd>` : ''}</div>`;
    const cnt = () => Object.keys(done[c] || {}).length;
    function draw() {
      const m = T[id], i = list.indexOf(id); box.innerHTML = `<div class="dh"><button type="button" data-a="prev" aria-label="이전 기술">‹</button><select aria-label="기술 고르기">${order(T).map(([t, L]) => `<optgroup label="${t}">${L.map((k) => `<option value="${k}"${k === id ? ' selected' : ''}>${(done[c] || {})[k] ? '✓ ' : ''}${T[k].n}</option>`).join('')}</optgroup>`).join('')}</select><button type="button" data-a="next" aria-label="다음 기술">›</button><span class="dn">${i + 1}/${list.length}<small>성공 ${cnt()}개</small></span><button type="button" class="dd" data-a="demo">시범 보기</button><button type="button" data-a="off" aria-label="기술 연습 닫기">✕</button></div><div class="ds">${st.map((s, k) => (k ? `<i class="dp">${s.k === 'btn' && st[k - 1].k === 'hold' ? '+' : '›'}</i>` : '') + chip(s, k)).join('')}<div class="do">${[0, 1, 2].map((k) => `<i class="${k < ok ? 'on' : ''}"></i>`).join('')}</div></div><p class="${tone}">${msg || say(id)}</p>`; void m; paint(0, null, true);
    }
    const lit = []; function paint(inp, f, force) {
      if (!on) return; const L = st.map(() => 0); if (f && !waitT) {
        const seq = f.mv && id.split(','), mid = f.mv && f.mv.id, inSeq = seq && (mid === id || seq.some((_, k) => seq.slice(0, k + 1).join(',') === mid)), n = inSeq ? mid.split(',').length : 0; let bi = 0;
        st.forEach((s, i) => { if (s.k === 'btn') { bi++; L[i] = n >= bi || inSeq && bi === 1 ? 1 : 0; return; } if (inSeq) { L[i] = 1; return; } if (s.k === 'state') { L[i] = /^wu/.test(id) ? f.st === 'down' : 1; return; } const d = (inp & B.d ? 'd' : inp & B.u ? 'u' : '') + (inp & (f.i ? B.l : B.r) ? 'f' : inp & (f.i ? B.r : B.l) ? 'b' : ''); if (/^ff/.test(id)) L[i] = i ? f.ff > 0 || f.st === 'dash' || f.st === 'run' : f.tapF < 15 || f.ff > 0 || f.st === 'dash' || f.st === 'run'; else if (/^ws/.test(id)) L[i] = i ? f.wsT < 10 && !(inp & B.d) : f.st === 'crouch' || f.wsT < 10; else if (/^ss/.test(id)) L[i] = f.st === 'ss'; else if (/^j/.test(id)) L[i] = f.air; else L[i] = d === s.d; });
      } else if (waitT) L.fill(1);
      box.querySelectorAll('.dc').forEach((e, i) => { const v = !!L[i]; if (force || lit[i] !== v) { lit[i] = v; e.classList.toggle('on', v); } });
    }
    const tell = (t, k) => { msg = t; tone = k || ''; const p = box.querySelector('p'); if (p) { p.innerHTML = t || say(id); p.className = tone; } };
    function go(k) { if (!T || !T[k]) return; id = k; st = steps(k); ok = 0; dm = null; msg = ''; tone = ''; last = null; waitT = 0; nextT = 0; lit.length = 0; X.reset(); draw(); }
    function open(ch, k) { c = ch; T = CH[ch].t; list = order(T).flatMap((g) => g[1]); on = true; box.classList.remove('hidden'); $('#fd').classList.add('hidden'); go(k || list.find((q) => !(done[c] || {})[q]) || list[0]); }
    function close() { on = false; dm = null; box.classList.add('hidden'); }
    const step = (d) => go(list[(list.indexOf(id) + d + list.length) % list.length]);
    box.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; b.blur(); const a = b.dataset.a; if (a === 'prev') step(-1); else if (a === 'next') step(1); else if (a === 'off') { close(); X.closed(); } else if (a === 'demo') { X.reset(); dm = demo(id, B); demoN++; tell('시범이에요. 불이 켜지는 순서를 잘 보세요', 'dm'); } });
    box.addEventListener('change', (e) => { if (e.target.tagName === 'SELECT') { const v = e.target.value; e.target.blur(); go(v); } });
    /* 입력 기록 */
    const DA = (v) => { const y = v & B.u ? 'u' : v & B.d ? 'd' : '', x = v & B.r ? 'f' : v & B.l ? 'b' : ''; return y + x; }, BB = ['LP', 'RP', 'LK', 'RK', 'SP', 'HT', 'TH'], BL = { LP: '왼손', RP: '오른손', LK: '왼발', RK: '오른발', SP: '필살', HT: '히트', TH: '잡기' };
    let hd = false; function record(v) { const q = BB.filter((k) => v & B[k]), sig = DA(v) + q; if (H.length && H[0].s === sig) { H[0].n++; if (H[0].n < 60 && H[0].n % 6 === 0) hd = true; return; } H.unshift({ s: sig, d: DA(v), q, n: 1 }); if (H.length > 9) H.pop(); hd = true; }
    function show() { if (!hd) return; hd = false; his.innerHTML = H.map((h) => `<div><small>${Math.min(99, h.n)}</small>${h.d ? X.arrow(h.d) : '<em></em>'}${h.q.map((k) => `<b class="${k}">${BL[k]}</b>`).join('')}</div>`).join(''); }
    /* 매 틱: 입력을 바꿔 돌려줌(시범 중에는 가상 손) */
    function pre(g, v) { if (!on) { record(v); return v; } prep(id, g, X.HP); if (dm) { if (v && demoN && (v & ~prevIn)) { dm = null; tell('', ''); } else { const r = dm(g.p[0]); if (r < 0) { dm = null; tell('이제 직접 눌러 보세요: ' + say(id), ''); X.reset(); v = 0; } else v = r; } } prevIn = v; record(v); return v; }
    function post(g, v) {
      show(); if (!on) return; const f = g.p[0]; if (waitT && --waitT === 0) { if (ok >= 3) { step(1); return; } }
      const mv = f.mv, sig = mv ? mv.id + '#' + (f.t < (last ? last.t : 0) ? 1 : 0) : ''; const fresh = mv && (!last || last.m !== mv || f.t < last.t); last = mv ? { m: mv, t: f.t } : null; void sig;
      if (fresh && f.st === 'atk' && !dm && !(waitT && ok >= 3)) {
        if (mv.id === id) { ok++; X.play(ok >= 3 ? 'big' : 'ok'); waitT = ok >= 3 ? 80 : 26; if (ok >= 3) { (done[c] = done[c] || {})[id] = 1; X.LS('bf_drill', JSON.stringify(done)); } draw(); tell(ok >= 3 ? `완성! <b>${mv.n}</b> 다음 기술로 넘어가요` : `좋아요! <b>${mv.n}</b> 성공 ${ok} / 3`, 'ok'); }
        else if (id.indexOf(mv.id + ',') === 0) tell(`좋아요, 이어서 <b>${BN[id.split(',')[mv.id.split(',').length]][0]}</b>!`, 'dm');
        else tell(`‘${mv.n}’이(가) 나갔어요. ${why(mv.id)}`, 'no');
      }
      paint(v, f);
    }
    function why(got) {   // 무엇이 달랐는지 짚어 주기
      const w = say(id), a = /^([a-z]*)/.exec(id)[1], b = /^([a-z]*)/.exec(got)[1]; if (/^ff/.test(id)) return '앞을 두 번 빠르게 톡톡 누른 뒤 앞을 떼지 말고 눌러요.'; if (/^ws/.test(id)) return b[0] === 'd' ? '아래를 완전히 뗀 다음에 눌러요.' : '앉은 자세에서 떼자마자 바로 눌러요.'; if (/^ss/.test(id)) return '위를 아주 짧게 톡 친 뒤 옆으로 움직이는 동안 눌러요.'; if (/^j/.test(id)) return '발이 땅에서 떨어진 뒤에 눌러요.'; if (id.includes(',') && id.split(',')[0] === got.split(',')[0]) return '앞 기술이 끝나기 전에 다음 버튼을 이어 눌러요.'; if (a !== b && !/^[a-z]?[NFBDU]$/.test(id) && a) return `버튼보다 방향(${(DN[a] || [''])[0]})을 먼저 눌러요.`; return w + '.';
    }
    return { open, close, go, pre, post, clear() { H = []; hd = true; show(); }, get on() { return on; }, get id() { return id; }, get done() { return done; }, get ok() { return ok; }, history(v) { his.classList.toggle('hidden', !v); } };
  }
  root.BF_DRILL = { create, steps, say, demo, prep, order }; if (typeof module !== 'undefined') module.exports = root.BF_DRILL;
})(typeof window !== 'undefined' ? window : globalThis);
