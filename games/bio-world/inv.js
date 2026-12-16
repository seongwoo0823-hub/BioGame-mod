// 바이오 월드 · 가방·조립대·보관함·배양기·창작 목록 화면 (칸 옮기기, 제작, 배양)
import {itemIcon, itemName, itemFact, maxStack, toolOf, armorOf, matchRecipe, fuelOf, SMELT, SMELT_TIME, CREATIVE_ITEMS, RECIPES} from './items.js';
import {PALETTE} from './blocks.js';

const $ = s => document.querySelector(s);
const clone = s => s ? {...s} : null;

export function makeUI(G) {
  // G: {inv, tiles, creative(), addItem(stack) → 남은 수, throwStack(stack), changed(), giveXp(n), sfx(name)}
  const U = {open: false, kind: null, tile: null, cursor: null, one: false, craft: [], cw: 2};
  const root = $('#screen'), top = $('#scTop'), mainG = $('#scMain'), hotG = $('#scHot'), cur = $('#cursor'), factEl = $('#scFact');
  let accs = []; // 화면의 모든 칸 [elem, acc]

  // ── 칸 접근자
  const invAcc = i => ({get: () => G.inv[i], set: s => { G.inv[i] = s; }, accept: () => true, inv: true, hot: i < 9});
  const craftAcc = i => ({get: () => U.craft[i], set: s => { U.craft[i] = s; }, accept: () => true, craft: true});
  const boxAcc = i => ({get: () => U.tile.slots[i], set: s => { U.tile.slots[i] = s; }, accept: () => true, box: true});
  const incAcc = k => ({get: () => U.tile[k], set: s => { U.tile[k] = s; }, accept: id => k === 'in' ? true : k === 'fuel' ? fuelOf(id) > 0 : false, output: k === 'out', inc: k});
  const armorAcc = k => ({get: () => G.inv[36 + k], set: s => { G.inv[36 + k] = s; }, accept: id => { const a = armorOf(id); return !!a && a.slot === k; }, armor: k});
  const resultAcc = {get: () => { const r = craftResult(); return r ? {id: r.id, n: r.n} : null; }, set: () => {}, accept: () => false, result: true};

  function craftResult() { return matchRecipe(U.craft.map(s => s ? s.id : 0), U.cw); }
  // 여러 칸에 쌓아 넣기 → 남은 개수
  function mergeInto(list, st) {
    const mx = maxStack(st.id);
    if (!st.d) for (const a of list) { const s = a.get(); if (s && s.id === st.id && !s.d && s.n < mx && a.accept(st.id)) { const k = Math.min(st.n, mx - s.n); s.n += k; st.n -= k; a.set(s); if (!st.n) return 0; } }
    for (const a of list) if (!a.get() && a.accept(st.id)) { a.set({...st}); st.n = 0; return 0; }
    return st.n;
  }
  const invList = (hotFirst) => { const h = [...Array(9).keys()].map(invAcc), m = [...Array(27).keys()].map(i => invAcc(i + 9)); return hotFirst ? [...h, ...m] : [...m, ...h]; };

  function quickMove(a) {
    const s = a.get(); if (!s) return;
    let targets;
    if (a.inv && armorOf(s.id) && U.kind === 'bag' && !G.inv[36 + armorOf(s.id).slot]) targets = [armorAcc(armorOf(s.id).slot)];
    else if (a.inv) {
      if (U.kind === 'box') targets = U.tile.slots.map((_, i) => boxAcc(i));
      else if (U.kind === 'inc') targets = SMELT[s.id] ? [incAcc('in')] : fuelOf(s.id) ? [incAcc('fuel')] : null;
      if (!targets) targets = a.hot ? [...Array(27).keys()].map(i => invAcc(i + 9)) : [...Array(9).keys()].map(invAcc);
    } else targets = invList(true);
    const st = {...s}; const left = mergeInto(targets, st); a.set(left ? {...s, n: left} : null);
  }

  function takeResult(a, shift) {
    if (a.result) {
      let r = craftResult(); if (!r) return; let guard = 0;
      do {
        if (shift) { const st = {id: r.id, n: r.n}; const left = mergeInto(invList(true), st); if (left) { if (left < r.n) G.throwStack({id: r.id, n: left}); break; } }
        else { if (!U.cursor) U.cursor = {id: r.id, n: r.n}; else if (U.cursor.id === r.id && !U.cursor.d && U.cursor.n + r.n <= maxStack(r.id)) U.cursor.n += r.n; else return; }
        for (let i = 0; i < U.craft.length; i++) if (U.craft[i]) { U.craft[i].n--; if (!U.craft[i].n) U.craft[i] = null; }
        G.sfx('craft'); r = craftResult();
      } while (shift && r && r.id === a._first && ++guard < 64);
      return;
    }
    // 배양기 결과
    const s = a.get(); if (!s) return;
    if (shift) { const st = {...s}; const left = mergeInto(invList(true), st); a.set(left ? {...s, n: left} : null); }
    else if (!U.cursor) { U.cursor = s; a.set(null); }
    else if (U.cursor.id === s.id && U.cursor.n + s.n <= maxStack(s.id)) { U.cursor.n += s.n; a.set(null); }
    else return;
    if (U.tile.xp >= 1) { G.giveXp(Math.floor(U.tile.xp)); U.tile.xp -= Math.floor(U.tile.xp); }
  }

  function click(a, button, shift) {
    if (a.result || a.output) { if (a.result) a._first = (craftResult() || {}).id; takeResult(a, shift); return refresh(); }
    if (shift) { quickMove(a); return refresh(); }
    const s = a.get(), one = button === 2 || U.one;
    if (!U.cursor) {
      if (!s) return;
      if (one && s.n > 1) { const k = Math.ceil(s.n / 2); U.cursor = {...s, n: k}; s.n -= k; a.set(s); } else { U.cursor = s; a.set(null); }
      showFact(U.cursor.id);
    } else {
      if (!a.accept(U.cursor.id)) return;
      const mx = maxStack(U.cursor.id);
      if (!s) { if (one) { a.set({...U.cursor, n: 1}); U.cursor.n--; } else { a.set(U.cursor); U.cursor = null; } }
      else if (s.id === U.cursor.id && !s.d && !U.cursor.d && s.n < mx) { const k = one ? 1 : Math.min(U.cursor.n, mx - s.n); s.n += k; U.cursor.n -= k; a.set(s); }
      else { a.set(U.cursor); U.cursor = s; }
      if (U.cursor && U.cursor.n <= 0) U.cursor = null;
    }
    G.sfx('slot'); refresh();
  }

  // ── 칸 그리기
  function slotHTML(s) {
    if (!s) return '';
    let h = `<img src="${itemIcon(s.id)}" alt="">`;
    if (s.n > 1) h += `<b>${s.n}</b>`;
    const t = toolOf(s.id); if (t && s.d) { const f = Math.max(0, 1 - s.d / t.dur); h += `<i style="--f:${f};--c:hsl(${f * 120},80%,50%)"></i>`; }
    return h;
  }
  function mkSlot(parent, a, cls = '') {
    const e = document.createElement('div'); e.className = 'sl ' + cls; parent.appendChild(e); accs.push([e, a]);
    e.addEventListener('pointerdown', ev => { ev.preventDefault(); ev.stopPropagation(); click(a, ev.button, ev.shiftKey); moveCursor(ev); });
    e.addEventListener('contextmenu', ev => ev.preventDefault());
    e.addEventListener('pointerenter', () => { const s = a.get(); if (s && !U.cursor) showFact(s.id); });
    return e;
  }
  function showFact(id) { factEl.innerHTML = `<b>${itemName(id)}</b> — ${itemFact(id) || ''}`; }
  function refresh() {
    for (const [e, a] of accs) e.innerHTML = slotHTML(a.get());
    cur.innerHTML = slotHTML(U.cursor); cur.classList.toggle('hidden', !U.cursor);
    if (U.kind === 'inc') updateInc();
    if ((U.kind === 'bag' || U.kind === 'table') && U.qcEl) drawQuick();
    if (U.kind === 'trade') { const keep = U.offerEl; if (keep && !keep._busy) { keep._busy = 1; drawOffers(); keep._busy = 0; } }
    G.changed();
  }
  function moveCursor(ev) { cur.style.left = ev.clientX + 'px'; cur.style.top = ev.clientY + 'px'; }
  root.addEventListener('pointermove', moveCursor);
  // 화면 바깥 누르면 커서에 든 것을 던짐
  root.addEventListener('pointerdown', ev => { if (ev.target === root && U.cursor) { G.throwStack(U.cursor); U.cursor = null; refresh(); } });

  function grid(parent, n, cols) { const g = document.createElement('div'); g.className = 'grid'; g.style.gridTemplateColumns = `repeat(${cols},var(--sl))`; parent.appendChild(g); return g; }
  function updateInc() {
    const t = U.tile; const p = $('#incProg'), f = $('#incFire'); if (!p) return;
    p.style.setProperty('--p', Math.min(1, t.prog / SMELT_TIME)); f.style.setProperty('--p', t.burnMax ? Math.max(0, t.burn / t.burnMax) : 0);
  }

  // ── 열기
  function openUI(kind, tile) {
    U.open = true; U.kind = kind; U.tile = tile || null; accs = []; top.innerHTML = ''; mainG.innerHTML = ''; hotG.innerHTML = '';
    const titles = {bag: '가방 · 2×2 조립', table: '조립대 · 3×3 조립', box: '시료 보관함', inc: '배양기', creative: '창작 목록', trade: '교환'};
    $('#scTitle').textContent = kind === 'trade' && tile ? (tile.title || `교환 · ${tile.name}`) : titles[kind];
    if (kind === 'bag' || kind === 'table') {
      U.cw = kind === 'bag' ? 2 : 3; U.craft = Array(U.cw * U.cw).fill(null);
      const row = document.createElement('div'); row.className = 'craftRow'; top.appendChild(row);
      if (kind === 'bag') { const ac = document.createElement('div'); ac.className = 'armCol'; row.appendChild(ac); for (let k = 0; k < 4; k++) mkSlot(ac, armorAcc(k), 'arm arm' + k); const sp = document.createElement('div'); sp.style.width = '10px'; row.appendChild(sp); }
      const g = grid(row, U.cw * U.cw, U.cw); for (let i = 0; i < U.cw * U.cw; i++) mkSlot(g, craftAcc(i));
      const ar = document.createElement('div'); ar.className = 'arrow'; ar.textContent = '➜'; row.appendChild(ar);
      mkSlot(row, resultAcc, 'big');
      const tip = document.createElement('div'); tip.className = 'tip'; tip.innerHTML = kind === 'bag' ? '재료를 칸에 놓으면 오른쪽에 만들 수 있는 것이 보여요. 도구·배양기는 <b>조립대</b>에서 만들어요.' : '모양대로 놓아요. 아래 <b>📖 도감</b>에서 제작법을 누르면 재료가 채워져요.'; top.appendChild(tip);
      const qc = document.createElement('div'); qc.className = 'qc'; qc.innerHTML = '<div class="qcH">⚡ 바로 만들기 <small>누르면 재료가 저절로 들어가 1개 만들어요 · <b>전부</b>는 재료가 되는 만큼</small></div><div class="qcL"></div>'; top.appendChild(qc); U.qcEl = qc.querySelector('.qcL');
      U.qcEl.addEventListener('pointerdown', ev => ev.stopPropagation());
      U.qcEl.addEventListener('click', ev => { const b = ev.target.closest('[data-qr]'); if (!b) return; ev.preventDefault(); const r = RECIPES[+b.dataset.qr]; const k = quickCraft(r, b.dataset.all ? 999 : 1); if (k) { showFact(r.out); factEl.innerHTML = `<b>${itemName(r.out)}</b> ${k * r.n}개를 만들어 가방에 넣었어요!`; } refresh(); });
    } else if (kind === 'box') {
      const g = grid(top, 27, 9); for (let i = 0; i < 27; i++) mkSlot(g, boxAcc(i));
    } else if (kind === 'inc') {
      const w = document.createElement('div'); w.className = 'incRow'; top.appendChild(w);
      const col = document.createElement('div'); col.className = 'incCol'; w.appendChild(col);
      mkSlot(col, incAcc('in')); const fire = document.createElement('div'); fire.id = 'incFire'; fire.className = 'fire'; col.appendChild(fire); mkSlot(col, incAcc('fuel'));
      const pr = document.createElement('div'); pr.id = 'incProg'; pr.className = 'prog'; w.appendChild(pr);
      mkSlot(w, incAcc('out'), 'big');
      const tip = document.createElement('div'); tip.className = 'tip'; tip.innerHTML = '위: 재료(철분·구리 광맥, 석회 모래, 세포벽 줄기, 버섯 조각, 기질암) · 아래: 연료(탄소 덩어리, 섬유판, 막대…)'; top.appendChild(tip);
    } else if (kind === 'trade') {
      const L = document.createElement('div'); L.className = 'offers'; top.appendChild(L); U.offerEl = L; drawOffers();
    } else if (kind === 'creative') {
      const g = document.createElement('div'); g.className = 'pal'; top.appendChild(g);
      for (const id of [...PALETTE, ...CREATIVE_ITEMS]) {
        const e = document.createElement('div'); e.className = 'sl'; e.innerHTML = `<img src="${itemIcon(id)}" alt="">`; e.title = itemName(id); g.appendChild(e);
        e.addEventListener('pointerdown', ev => { ev.preventDefault(); ev.stopPropagation(); if (ev.shiftKey) { G.inv[G.sel()] = {id, n: maxStack(id)}; } else U.cursor = {id, n: maxStack(id)}; showFact(id); G.sfx('slot'); refresh(); moveCursor(ev); });
      }
      const tr = document.createElement('div'); tr.className = 'trash'; tr.textContent = '🗑 버리기'; top.appendChild(tr);
      tr.addEventListener('pointerdown', ev => { ev.preventDefault(); ev.stopPropagation(); U.cursor = null; refresh(); });
    }
    if (kind !== 'creative') { const g = grid(mainG, 27, 9); for (let i = 9; i < 36; i++) mkSlot(g, invAcc(i)); } else mainG.innerHTML = '';
    const h = grid(hotG, 9, 9); for (let i = 0; i < 9; i++) mkSlot(h, invAcc(i), i === G.sel() ? 'cur' : '');
    $('#oneBtn').classList.toggle('on', U.one);
    $('#bookBtn').classList.toggle('hidden', !(kind === 'bag' || kind === 'table'));
    root.classList.remove('hidden'); factEl.textContent = '칸을 눌러 들고, 다른 칸을 눌러 놓아요. (PC: 오른쪽 클릭 = 반/1개, Shift+클릭 = 빠르게 옮기기)';
    refresh();
  }
  // ── 교환: 내 가방에서 값을 빼고 물건을 받음
  const countInv = id => { let n = 0; for (let i = 0; i < 36; i++) { const s = G.inv[i]; if (s && s.id === id && !s.d) n += s.n; } return n; };
  const takeInv = (id, n) => { for (let i = 35; i >= 0 && n; i--) { const s = G.inv[i]; if (s && s.id === id && !s.d) { const k = Math.min(n, s.n); s.n -= k; n -= k; if (!s.n) G.inv[i] = null; } } };
  function drawOffers() {
    const L = U.offerEl; if (!L) return; L.innerHTML = '';
    const ic = st => `<span class="oi"><img src="${itemIcon(st.id)}" alt="">${st.n > 1 ? `<b>${st.n}</b>` : ''}</span>`;
    U.tile.offers.forEach((o, i) => {
      const can = o.give.every(g => countInv(g.id) >= g.n), out = o.uses >= o.max;
      const e = document.createElement('button'); e.className = 'offer' + (can && !out ? '' : ' no');
      e.innerHTML = `${o.give.map(ic).join('')}<span class="oa">➜</span>${ic(o.get)}<span class="on">${itemName(o.get.id)}${out ? ' · 다 팔렸어요' : ''}</span>`;
      e.title = o.give.map(g => `${itemName(g.id)} ${g.n}개`).join(' + ') + ` → ${itemName(o.get.id)} ${o.get.n}개`;
      e.addEventListener('pointerdown', ev => { ev.preventDefault(); ev.stopPropagation(); showFact(o.get.id);
        if (out) { factEl.textContent = '오늘은 더 바꿀 수 없어요. 내일 다시 와 보세요.'; return; }
        if (!o.give.every(g => countInv(g.id) >= g.n)) { factEl.innerHTML = `<b>재료가 모자라요</b> — ${o.give.map(g => `${itemName(g.id)} ${g.n}개 (가진 것 ${countInv(g.id)})`).join(', ')}`; G.sfx('slot'); return; }
        for (const g of o.give) takeInv(g.id, g.n); const left = G.addItem({...o.get}); if (left) G.throwStack({...o.get, n: left});
        o.uses++; G.sfx('craft'); G.traded && G.traded(U.tile, o); refresh(); });
      L.appendChild(e);
    });
  }
  function closeUI() {
    if (!U.open) return;
    for (let i = 0; i < U.craft.length; i++) if (U.craft[i]) { const left = G.addItem(U.craft[i]); if (left) G.throwStack({...U.craft[i], n: left}); U.craft[i] = null; }
    if (U.cursor) { const left = G.addItem(U.cursor); if (left) G.throwStack({...U.cursor, n: left}); U.cursor = null; }
    U.craft = []; U.offerEl = null; U.qcEl = null; U.open = false; U.kind = null; U.tile = null; root.classList.add('hidden'); $('#book').classList.add('hidden'); cur.classList.add('hidden'); G.changed();
  }
  $('#oneBtn').onclick = () => { U.one = !U.one; $('#oneBtn').classList.toggle('on', U.one); };
  // ── 바로 만들기: 조립 칸에 재료를 나눠 넣지 않고 가방 재료로 곧장 제작
  const recNeed = r => { const need = {}; const add = id => { need[id] = (need[id] || 0) + 1; }; if (r.items) r.items.forEach(add); else r.shape.forEach(row => [...row].forEach(ch => { if (ch !== ' ') add(r.key[ch]); })); return need; };
  const recFits = r => r.items ? r.items.length <= U.cw * U.cw : Math.max(...r.shape.map(x => x.length)) <= U.cw && r.shape.length <= U.cw;
  function craftMax(r) {
    if (!recFits(r)) return 0; if (G.creative()) return 64;
    let m = Infinity; const need = recNeed(r); for (const id in need) m = Math.min(m, Math.floor(countInv(+id) / need[id])); return m === Infinity ? 0 : m;
  }
  function quickCraft(r, times) {
    const max = Math.min(times, craftMax(r), Math.max(1, Math.floor(maxStack(r.out) * 4 / r.n))); if (max <= 0) return 0;
    const need = recNeed(r);
    for (let t = 0; t < max; t++) {
      if (!G.creative()) for (const id in need) takeInv(+id, need[id]);
      const left = G.addItem({id: r.out, n: r.n}); if (left) G.throwStack({id: r.out, n: left});
    }
    G.sfx('craft'); return max;
  }
  let qcSig = '';
  function drawQuick() {
    const seen = new Set(), list = [];
    RECIPES.forEach((r, i) => { if (seen.has(r.out)) return; const m = craftMax(r); if (m > 0) { seen.add(r.out); list.push([r, i, m]); } });
    const sig = list.map(([, i, m]) => i + ':' + Math.min(m, 99)).join(',') + '|' + U.cw; if (sig === qcSig && U.qcEl.childElementCount) return; qcSig = sig;
    U.qcEl.innerHTML = list.length ? list.map(([r, i, m]) => `<div class="qi"><button type="button" class="qb" data-qr="${i}" title="${itemName(r.out)}"><img src="${itemIcon(r.out, 32)}" alt=""><span>${itemName(r.out)}${r.n > 1 ? ` ×${r.n}` : ''}</span></button>${m > 1 ? `<button type="button" class="qa" data-qr="${i}" data-all="1">전부 ${G.creative() ? '' : m}</button>` : ''}</div>`).join('')
      : `<div class="qe">${U.cw === 2 ? '지금 재료로 만들 수 있는 것이 없어요. 줄기를 모아 보세요! (큰 물건은 조립대에서)' : '지금 재료로 만들 수 있는 것이 없어요.'}</div>`;
  }

  // ── 도감에서 고른 제작법으로 조립 칸 채우기 → 'ok' | 'closed' | 'small' | {lack: [[id, 모자란 수]]}
  function fillRecipe(r) {
    if (!(U.kind === 'bag' || U.kind === 'table')) return 'closed';
    let cells = [];
    if (r.items) { if (r.items.length > U.cw * U.cw) return 'small'; cells = r.items.map((id, i) => [i, id]); }
    else {
      const w = Math.max(...r.shape.map(x => x.length)); if (w > U.cw || r.shape.length > U.cw) return 'small';
      r.shape.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== ' ') cells.push([y * U.cw + x, r.key[ch]]); }));
    }
    for (let i = 0; i < U.craft.length; i++) if (U.craft[i]) { const left = G.addItem(U.craft[i]); if (left) G.throwStack({...U.craft[i], n: left}); U.craft[i] = null; }
    const need = {}; for (const [, id] of cells) need[id] = (need[id] || 0) + 1;
    if (!G.creative()) { const lack = Object.entries(need).map(([id, n]) => [+id, n - countInv(+id)]).filter(([, k]) => k > 0); if (lack.length) { refresh(); return {lack}; } for (const id in need) takeInv(+id, need[id]); }
    for (const [i, id] of cells) U.craft[i] = {id, n: 1};
    G.sfx('slot'); refresh(); return 'ok';
  }
  U.fill = fillRecipe; U.countInv = countInv;
  U.openUI = openUI; U.closeUI = closeUI; U.refresh = () => U.open && refresh();
  return U;
}

// ── 배양기 한 틱 (열린 화면과 상관없이 돌아감) → 불 켜짐 여부
export function tickIncubator(t, dt) {
  const rec = t.in && SMELT[t.in.id];
  const canOut = rec && (!t.out || (t.out.id === rec[0] && t.out.n + rec[1] <= maxStack(rec[0])));
  if (t.burn > 0) t.burn -= dt;
  if (t.burn <= 0 && canOut && t.fuel) { const f = fuelOf(t.fuel.id); if (f) { t.burn = t.burnMax = f; t.fuel.n--; if (!t.fuel.n) t.fuel = null; } }
  if (t.burn > 0 && canOut) { t.prog += dt; if (t.prog >= SMELT_TIME) { t.prog = 0; t.in.n--; if (!t.in.n) t.in = null; if (t.out) t.out.n += rec[1]; else t.out = {id: rec[0], n: rec[1]}; t.xp = (t.xp || 0) + rec[2]; } }
  else t.prog = Math.max(0, t.prog - dt * 2);
  if (t.burn < 0) t.burn = 0;
  return t.burn > 0;
}
