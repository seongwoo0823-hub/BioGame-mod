'use strict';
/* 생명 유전 — 시추 판 그리기 · 화면 · 입력 · 정보 창 · 안내 */
const cv = $('#cv'), cx2 = cv.getContext('2d');
const G_cam = {x: 0, y: 0, s: 1, ox: 0, oy: 0, vw: WW, vh: WH, dpr: 1};
function resize() {
  const st = $('#stage'); if (!st) return; const w = st.clientWidth, h = st.clientHeight, dpr = Math.min(window.devicePixelRatio || 1, 2); if (!w || !h) return;
  cv.width = Math.max(1, Math.round(w * dpr)); cv.height = Math.max(1, Math.round(h * dpr));
  let s = Math.min(h / WH, w / 230); if (s < 1.15) s = Math.min(1.15, w / 240);
  const C = G_cam; C.s = s; C.dpr = dpr; C.vw = w / s; C.vh = h / s; C.ox = WW * s < w ? (w - WW * s) / 2 : 0; C.oy = WH * s < h ? (h - WH * s) / 2 : 0;
  C.x = clamp(C.x, 0, Math.max(0, WW - C.vw)); C.y = clamp(C.y, 0, Math.max(0, WH - C.vh)); updPan(); floatPos(); }
function updPan() { const C = G_cam, can = WW > C.vw + 1; $('#panL').classList.toggle('on', can && C.x > 0.5); $('#panR').classList.toggle('on', can && C.x < WW - C.vw - 0.5); }
const W2 = (sx, sy) => { const C = G_cam; return [(sx - C.ox) / C.s + C.x, (sy - C.oy) / C.s + C.y]; };

// ---------- 그리기 ----------
function lineW(x0, y0, x1, y1, col, w, dash, ph) { const L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(L)); ox.fillStyle = col;
  for (let i = 0; i <= n; i++) { if (dash && Math.floor((i + (ph || 0)) / dash) % 2) continue; const t = i / n; ox.fillRect(Math.round(x0 + (x1 - x0) * t - w / 2), Math.round(y0 + (y1 - y0) * t - w / 2), w, w); } }
const PIPE_COL = ['', '#a8b0b8', '#5fd0b4', '#5ab8ff'];
function renderDig(t) {
  ox.drawImage(bgc, 0, 0); const lim = limRow(), pulse = (Math.sin(t * 0.004) + 1) / 2;
  // 두더지 굴
  ox.fillStyle = 'rgba(30,16,10,.45)'; for (const tn of D.tunnels) for (const [x, y] of tn) ox.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3);
  for (const m of D.moles) for (const [x, y] of m.path) ox.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3);
  // 배양액 · 가스층
  for (const p of D.pockets) { if (!p.known) { continue; } const n = p.tiles.length, tot = p.cap || 1, no = Math.round(n * clamp(p.oil / tot, 0, 1)), ng = Math.round(n * clamp(p.gas / tot, 0, 1));
    p.tiles.forEach((i, k) => { const r = Math.floor(i / COLS); if (r >= lim) return; const x = (i % COLS) * TS, y = SURF + r * TS;
      if (k < no) { P(ox, x, y, TS, TS, mixC('#c8901c', '#e8b838', pulse * 0.3)); if ((k + Math.floor(t / 500)) % 7 === 0) P(ox, x + 2, y + 3, 2, 2, '#ffe9a0'); }
      else if (k < no + ng) { P(ox, x, y, TS, TS, mixC('#5ac0e0', '#8ae4ff', pulse * 0.4)); if ((k + Math.floor(t / 300)) % 5 === 0) P(ox, x + 3, y + 2, 2, 2, '#e0fbff'); }
      else P(ox, x, y, TS, TS, '#2a1810');
      const c = i % COLS; const nb = (dc, dr) => { const cc = c + dc, rr = r + dr; return cc >= 0 && rr >= 0 && cc < COLS && rr < ROWS && PK[idx(cc, rr)] === p.id; };
      const rim = p.gas > p.oil ? '#bdeeff' : '#f2b46a'; if (!nb(0, -1)) P(ox, x, y, TS, 1, rim); if (!nb(0, 1)) P(ox, x, y + TS - 1, TS, 1, rim); if (!nb(-1, 0)) P(ox, x, y, 1, TS, rim); if (!nb(1, 0)) P(ox, x + TS - 1, y, 1, TS, rim); }); }
  for (let i = 0; i < KN.length; i++) { const k = KN[i]; if (!k) continue; const r = Math.floor(i / COLS); if (r >= lim) continue; const x = (i % COLS) * TS, y = SURF + r * TS;
    if ((k & 2) && T[i] === 1) { P(ox, x, y, TS, TS, '#8e8e98'); P(ox, x, y, TS, 1, '#b8b8c2'); P(ox, x, y + TS - 1, TS, 1, '#5e5e68'); P(ox, x + 2, y + 2, 2, 2, '#a8a8b2'); }
    if ((k & 8) && T[i] === 2) { P(ox, x, y, TS, TS, '#5a1a10'); P(ox, x + 1, y + 1, 6, 6, mixC('#ff5a20', '#ffd040', pulse)); P(ox, x + 3, y + 3, 2, 2, '#fff0a0'); if (Math.floor(t / 200 + i) % 3 === 0) P(ox, x + 3, y - 2, 2, 2, 'rgba(255,200,120,.6)'); }
    if ((k & 4) && !((k & 1))) { P(ox, x + 2, y + 2, 4, 4, Math.floor(t / 300) % 2 ? '#ffe066' : '#fff6b0'); P(ox, x + 3, y + 3, 2, 2, '#a07818'); }
    if ((k & 16) && FO[i] >= 0) { const b = Math.floor(t / 300) % 2 ? '#ffe9a0' : '#ffffff'; P(ox, x - 3, y - 3, 14, 1, b); P(ox, x - 3, y + 10, 14, 1, b); P(ox, x - 3, y - 3, 1, 14, b); P(ox, x + 10, y - 3, 1, 14, b); P(ox, x - 2, y - 2, 12, 12, 'rgba(30,16,10,.85)'); drawFossil(ox, x - 1, y - 1, FO[i], 1); } }
  // 관
  for (const s of D.segs) drawSeg(s, t);
  for (const n of D.nodes) { if (n.kind === 'rig') { if (n.valve) { P(ox, n.x - 3, n.y - 2, 6, 4, '#e03030'); P(ox, n.x - 2, n.y - 1, 4, 2, '#ffffff'); } continue; }
    if (n.kind === 'co') { P(ox, n.x - 4, n.y - 4, 8, 8, '#1a3a4a'); P(ox, n.x - 3, n.y - 3, 6, 6, has(n.side ? 'gasR' : 'gasL') ? '#5ad8ff' : '#666'); P(ox, n.x - 1, n.y - 6, 2, 3, '#1a3a4a'); continue; }
    const sel = D.sel && D.sel.node === n; P(ox, n.x - 2, n.y - 2, 5, 5, sel ? '#ffffff' : '#30343a'); P(ox, n.x - 1, n.y - 1, 3, 3, n.valve ? '#ff3a3a' : n.heat > 0.05 ? '#ffb040' : '#d8dde4'); if (n.valve) P(ox, n.x - 3, n.y, 7, 1, '#ff3a3a'); }
  if (D.mode && D.mode.k === 'pipe') drawPlan(t);
  // 깊이 안개
  if (lim < ROWS) { const y0 = SURF + lim * TS; ox.fillStyle = 'rgba(14,8,6,.72)'; ox.fillRect(0, y0, WW, WH - y0); for (let x = 0; x < WW; x += 6) P(ox, x + (Math.floor(t / 300) % 2) * 3, y0, 3, 1, '#ffe066'); }
  // 스캐너
  if (D.hold) { const r = holdR() * TS, h = D.hold; for (let a = 0; a < 64; a++) { const an = a / 64 * Math.PI * 2; P(ox, h.x + Math.cos(an) * r, h.y + Math.sin(an) * r, 2, 2, a % 2 ? '#7ae8ff' : '#ffffff'); } }
  for (const s of D.scans) { const r = s.r * TS * (1.2 - s.t / 0.8 * 0.2); for (let a = 0; a < 48; a++) { const an = a / 48 * Math.PI * 2; P(ox, s.x + Math.cos(an) * r, s.y + Math.sin(an) * r, 1, 1, '#ffffff'); } }
  // 땅 위
  drawCompany(ox, 0, t, D.cos[0].boost, D.contract === 0); drawCompany(ox, 1, t, D.cos[1].boost, D.contract === 1);
  for (const k of D.tanks) { drawTank(ox, k, t); if (D.sel && D.sel.tank === k) P(ox, k.x - k.w * 16 + 3, SURF, k.w * 32 - 6, 1, '#ffffff'); }
  for (const r of D.rigs) { drawRig(ox, r, t, PEOPLE[0].c); if (D.sel && D.sel.rig === r) P(ox, r.x - 12, SURF, 24, 1, '#ffffff'); if (r.stun > 0 && Math.floor(t / 150) % 2) P(ox, r.x - 2, SURF - 44, 4, 4, '#ff4040'); }
  if (D.mode && (D.mode.k === 'rig' || D.mode.k === 'tank')) { const w = D.mode.k === 'rig' ? 1 : 2; for (let i = 0; i < NSLOT; i++) { const ok = freeSlots(i, w) || (w === 2 && freeSlots(i - 1, 2)); P(ox, slotX(i) + 2, SURF - 2, SLOT_W - 4, 2, D.slots[i] ? '#a04040' : ok ? (Math.floor(t / 250) % 2 ? '#ffffff' : '#7ae07a') : '#806040'); } }
  for (const g of D.dogs) drawDog(ox, g, t);
  for (const c of D.carts) drawCart(ox, c, t, PEOPLE[0].c, D.sel && D.sel.cart === c);
  for (const m of D.moles) drawMole(ox, m, t);
  if (D.drag && D.drag.on) { const c = D.drag.cart; lineW(c.x, ROAD - 6, D.drag.wx, Math.min(D.drag.wy, SURF - 4), '#ffffff', 1, 3, t / 60); }
  for (const f of D.fx) P(ox, f.x, f.y, f.s, f.s, f.c);
}
function drawSeg(s, t) {
  const tier = s.tier || 1, base = PIPE_COL[tier], col = s.heat > 0.02 ? mixC(base, '#ffb030', Math.min(1, s.heat * 1.2)) : base;
  if (s.st === 'drill') { const px = s.x0 + (s.x1 - s.x0) * s.prog / s.len, py = s.y0 + (s.y1 - s.y0) * s.prog / s.len; lineW(s.x0, s.y0, px, py, '#30343a', 3); lineW(s.x0, s.y0, px, py, col, 1);
    lineW(px, py, s.x1, s.y1, 'rgba(255,255,255,.6)', 1, 3, 0); let qx = s.x1, qy = s.y1; for (const q of s.next) { lineW(qx, qy, q.x, q.y, 'rgba(255,255,255,.45)', 1, 3, 0); qx = q.x; qy = q.y; }
    if (Math.floor(t / 120) % 2) P(ox, px - 2, py - 2, 4, 4, '#ffffff'); return; }
  lineW(s.x0, s.y0, s.x1, s.y1, '#262a30', 3); lineW(s.x0, s.y0, s.x1, s.y1, col, 1);
  const c = s.comp; if (c && (c.fo > 0.0001 || c.fg > 0.0001)) { const L = segLen(s), up = s.y0 < s.y1 ? -1 : 1, ph = (t / 40) % 8, gas = c.fg > c.fo * 0.3;
    for (let d = ph; d < L; d += 8) { const tt = up > 0 ? d / L : 1 - d / L; P(ox, s.x0 + (s.x1 - s.x0) * tt - 1, s.y0 + (s.y1 - s.y0) * tt - 1, 2, 2, gas ? '#9aeaff' : '#e8b030'); } } }
function drawPlan(t) { const P0 = D.plan, from = D.nmap.get(D.mode.from); if (!from) return; let pr = from; const ph = t / 70;
  for (const q of P0.pts) { lineW(pr.x, pr.y, q.x, q.y, '#ffffff', 1, 4, ph); P(ox, q.x - 2, q.y - 2, 5, 5, '#ffffff'); P(ox, q.x - 1, q.y - 1, 3, 3, q.attach != null ? '#7ae07a' : '#30343a'); pr = q; }
  P(ox, from.x - 3, from.y - 3, 7, 7, '#ffe066'); P(ox, from.x - 1, from.y - 1, 3, 3, '#30343a'); }
function drawDig(t) {
  if (!D.on && !D.over) return; renderDig(t);
  const C = G_cam, d = C.dpr, W = cv.width, H = cv.height;
  cx2.setTransform(1, 0, 0, 1, 0, 0); cx2.imageSmoothingEnabled = false; cx2.fillStyle = '#120a08'; cx2.fillRect(0, 0, W, H);
  const sw = Math.min(WW, C.vw), sx = clamp(C.x, 0, WW - sw), sh = Math.min(WH, C.vh), sy = clamp(C.y, 0, WH - sh);
  if (C.oy > 0) { cx2.fillStyle = D.z.sky[0]; cx2.fillRect(0, 0, W, C.oy * d + 2); cx2.fillStyle = D.z.soil[3]; cx2.fillRect(0, (C.oy + WH * C.s) * d - 2, W, H); }
  cx2.drawImage(off, sx, sy, sw, sh, C.ox * d, C.oy * d, sw * C.s * d, sh * C.s * d);
  const toS = (wx, wy) => [(C.ox + (wx - sx) * C.s) * d, (C.oy + (wy - sy) * C.s) * d], fs = Math.max(10, Math.min(15, 10 * C.s)) * d;
  cx2.textAlign = 'center'; cx2.textBaseline = 'middle'; cx2.lineJoin = 'round';
  const lab = (txt, wx, wy, col, sz, bg) => { const [x, y] = toS(wx, wy); cx2.font = `800 ${(sz || fs / d) * d}px system-ui,sans-serif`; if (bg) { const w = cx2.measureText(txt).width + 8 * d, h = (sz || fs / d) * d * 1.35; cx2.fillStyle = bg; cx2.fillRect(x - w / 2, y - h / 2, w, h); cx2.strokeStyle = '#000'; cx2.lineWidth = 2 * d; cx2.strokeRect(x - w / 2, y - h / 2, w, h); cx2.fillStyle = col; cx2.fillText(txt, x, y); return; }
    cx2.lineWidth = 3 * d; cx2.strokeStyle = '#000'; cx2.strokeText(txt, x, y); cx2.fillStyle = col; cx2.fillText(txt, x, y); };
  const best = price(D.cos[0]) >= price(D.cos[1]) ? 0 : 1;
  for (const s of [0, 1]) { const co = D.cos[s], cxw = s ? WW - CO_W / 2 : CO_W / 2; lab((s ? '식품 공장' : '제약 회사'), cxw, SURF - 54, '#ffffff', Math.max(9, 8 * C.s));
    lab('$' + price(co).toFixed(2), cxw, SURF - 16, best === s ? '#ffe066' : '#ffffff', Math.max(11, 10 * C.s), 'rgba(40,24,16,.85)');
    if (co.boost > 0.05) lab('가스 ×' + (1 + co.boost).toFixed(1), cxw, SURF - 30, '#7ae8ff', Math.max(9, 7.5 * C.s)); }
  for (const f of D.ft) lab(f.txt, f.x, f.y - (1 - f.t / f.T) * 14, f.c);
  if (D.mode && D.mode.k === 'pipe' && D.plan.pts.length) { const q = D.plan.pts[D.plan.pts.length - 1]; lab(money(planCost()), q.x, q.y + 12, CAMP.money >= planCost() ? '#ffffff' : '#ff8090'); }
  if (D.hold) { const r = holdR(); lab(money(scanCost(r)), D.hold.x, D.hold.y - r * TS - 8, CAMP.money >= scanCost(r) ? '#ffffff' : '#ff8090'); }
  if (D.mode && D.mode.k === 'mole' && D.mode.sx != null) { const [x, y] = toS(D.mode.sx, SURF + 2); cx2.fillStyle = '#ffe066'; cx2.fillRect(x - 3 * d, y - 3 * d, 6 * d, 6 * d); }
}
const holdR = () => clamp(1.5 + D.hold.t / 2.4 * (scanMax() - 1.5), 1.5, scanMax());
function burst(x, y, c, n) { for (let i = 0; i < n; i++) D.fx.push({x, y, vx: (Math.random() - 0.5) * 70, vy: -Math.random() * 60, t: 0.5 + Math.random() * 0.5, c, s: Math.random() < 0.3 ? 2 : 1}); }
function floatT(x, y, txt, c) { D.ft.push({x, y, txt, c, t: 1.5, T: 1.5}); }

// ---------- 입력 ----------
let PT = null;
function hitObj(wx, wy) {
  if (wy < SURF + 3 && wy > SURF - 48) {
    for (const r of D.rigs) if (Math.abs(r.x - wx) <= 12 && wy > SURF - 44) return {rig: r};
    for (const k of D.tanks) if (Math.abs(k.x - wx) <= k.w * 16 - 2 && wy > SURF - 36) return {tank: k};
    if (wx < CO_W) return {co: 0}; if (wx > WW - CO_W) return {co: 1}; }
  return null; }
function hitCart(wx, wy) { if (wy < ROAD - 20 || wy > SURF + 6) return null; let best = null, bd = 12; for (const c of D.carts) { const d = Math.abs(c.x - wx); if (d < bd) { bd = d; best = c; } } return best; }
function hitNode(wx, wy, r) { let best = null, bd = r || 7; for (const n of D.nodes) { if (n.kind === 'rig') continue; const d = Math.hypot(n.x - wx, n.y - wy); if (d < bd) { bd = d; best = n; } } return best; }
function hitSeg(wx, wy) { let best = null, bd = 4.5; for (const s of D.segs) { if (s.st !== 'done' || s.b < 0) continue; const L = segLen(s); if (L < 1) continue; const t = clamp(((wx - s.x0) * (s.x1 - s.x0) + (wy - s.y0) * (s.y1 - s.y0)) / (L * L), 0, 1), d = Math.hypot(s.x0 + (s.x1 - s.x0) * t - wx, s.y0 + (s.y1 - s.y0) * t - wy); if (d < bd) { bd = d; best = s; } } return best; }
function hitPocket(wx, wy) { const r = Math.floor((wy - SURF) / TS), c = Math.floor(wx / TS); if (r < 0 || r >= ROWS || c < 0 || c >= COLS || r >= limRow()) return null; const i = idx(c, r); return PK[i] >= 0 && (KN[i] & 1) ? D.pockets[PK[i]] : null; }
cv.addEventListener('pointerdown', e => { SND.init(); if (!D.on || D.paused) return; try { cv.setPointerCapture(e.pointerId); } catch (er) {} const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, [wx, wy] = W2(x, y);
  PT = {id: e.pointerId, x, y, sx: e.clientX, sy: e.clientY, cx: G_cam.x, cy: G_cam.y, moved: false};
  if (D.mode && D.mode.k === 'scan') { if (wy > SURF + 2) { D.hold = {x: wx, y: wy, t: 0}; PT.scan = true; } return; }
  if (!D.mode) { const c = hitCart(wx, wy); if (c) { PT.cart = c; } } });
cv.addEventListener('pointermove', e => { if (!PT || e.pointerId !== PT.id) return; const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, [wx, wy] = W2(x, y);
  if (Math.hypot(e.clientX - PT.sx, e.clientY - PT.sy) > 8) PT.moved = true;
  if (PT.scan) { if (wy < SURF) { D.hold = null; PT.scan = false; toast('스캔 취소'); return; } if (D.hold) { D.hold.x = wx; D.hold.y = wy; } return; }
  if (PT.cart && PT.moved) { D.drag = {on: true, cart: PT.cart, wx, wy}; return; }
  if (PT.moved) { G_cam.x = clamp(PT.cx - (e.clientX - PT.sx) / G_cam.s, 0, Math.max(0, WW - G_cam.vw)); G_cam.y = clamp(PT.cy - (e.clientY - PT.sy) / G_cam.s, 0, Math.max(0, WH - G_cam.vh)); updPan(); } });
const ptEnd = e => { if (!PT || e.pointerId !== PT.id) return; const p = PT; PT = null; const r = cv.getBoundingClientRect(), [wx, wy] = W2(e.clientX - r.left, e.clientY - r.top);
  if (p.scan) { if (D.hold) { const rr = holdR(), h = D.hold; D.hold = null; doScan(h.x, h.y, rr); setMode(null); closeInfo(); } return; }
  if (p.cart && D.drag && D.drag.on) { D.drag = null; const hit = hitObj(wx, wy); if (hit) cmdTo(p.cart, hit); else { D.sel = {cart: p.cart}; showInfo(); } return; }
  D.drag = null; if (!p.moved) tap(wx, wy); };
cv.addEventListener('pointerup', ptEnd); cv.addEventListener('pointercancel', () => { PT = null; D.hold = null; D.drag = null; });
cv.addEventListener('contextmenu', e => { e.preventDefault(); if (D.hold) { D.hold = null; PT = null; toast('스캔 취소'); } });
cv.addEventListener('wheel', e => { e.preventDefault(); const C = G_cam, dl = (e.deltaY + e.deltaX) / C.s * 0.6; if (e.shiftKey || WW <= C.vw + 1) C.y = clamp(C.y + dl, 0, Math.max(0, WH - C.vh)); else C.x = clamp(C.x + dl, 0, Math.max(0, WW - C.vw)); updPan(); }, {passive: false});
let panHold = 0; const panBtn = (id, dd) => { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); panHold = dd; }); ['pointerup', 'pointerleave', 'pointercancel'].forEach(k => b.addEventListener(k, () => panHold = 0)); };
panBtn('#panL', -1); panBtn('#panR', 1);
addEventListener('keydown', e => { if (!D.on || $('#modal').classList.contains('on')) return;
  if (e.code === 'Escape') { if (D.mode || D.sel) { setMode(null); D.sel = null; closeInfo(); } else togglePause(); }
  else if (e.code === 'Space') { e.preventDefault(); togglePause(); }
  else if (D.paused) return;
  else if (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3') { D.speed = +e.code.slice(-1); updTools(); }
  else if (e.code === 'ArrowUp' || e.code === 'KeyW') { e.preventDefault(); G_cam.y = clamp(G_cam.y - 24, 0, Math.max(0, WH - G_cam.vh)); }
  else if (e.code === 'ArrowDown' || e.code === 'KeyS') { e.preventDefault(); G_cam.y = clamp(G_cam.y + 24, 0, Math.max(0, WH - G_cam.vh)); }
  else if (e.code === 'ArrowLeft' || e.code === 'KeyA') panHold = -1; else if (e.code === 'ArrowRight' || e.code === 'KeyD') panHold = 1;
  else if (e.code === 'Enter' && D.mode && D.mode.k === 'pipe') commitPlan();
  else if (e.code === 'Backspace' && D.mode && D.mode.k === 'pipe') { D.plan.pts.pop(); showInfo(); } });
addEventListener('keyup', e => { if (['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(e.code)) panHold = 0; });

function tap(wx, wy) {
  const M = D.mode, lim = limRow();
  if (M) {
    if (M.k === 'pipe') { if (wy < SURF + 4) { toast('땅속을 눌러 경유점을 찍어요'); return; }
      const P0 = D.plan; if (P0.pts.length && P0.pts[P0.pts.length - 1].attach != null) { toast('연결점에 닿았어요 · [파기 시작]을 누르세요'); return; }
      const n = hitNode(wx, wy, 8); if (n && n.id !== M.from && n.kind !== 'rig') { P0.pts.push({x: n.x, y: n.y, attach: n.id}); SND.click(); showInfo(); return; }
      if (Math.floor((wy - SURF) / TS) >= lim) { toast('아직 그 깊이는 보이지 않아요 · 7월 말까지 점점 깊어져요'); return; }
      P0.pts.push({x: clamp(wx, 2, WW - 2), y: clamp(wy, SURF + 5, WH - 3)}); SND.click(); showInfo(); return; }
    if (M.k === 'rig' || M.k === 'tank') { if (wy > SURF + 40 || wx < CO_W || wx > WW - CO_W) { toast('두 회사 사이 땅 위를 눌러요'); return; } const s = clamp(Math.floor((wx - CO_W) / SLOT_W), 0, NSLOT - 1);
      const o = M.k === 'rig' ? buildRig(s) : buildTank(s); if (!o) { SND.err(); toast(CAMP.money < COST[M.k] ? '돈이 모자라요' : '자리가 없어요'); return; }
      setMode(null); D.sel = M.k === 'rig' ? {rig: o} : {tank: o}; showInfo(); if (M.k === 'rig' && D.tut === 1) tutNext(); return; }
    if (M.k === 'dog') { if (wx < CO_W || wx > WW - CO_W) { toast('두 회사 사이 땅 위를 눌러요'); return; } if (!sendDog(wx)) { SND.err(); toast('돈이 모자라요'); return; } setMode(null); closeInfo(); toast('탐지견이 냄새를 맡으며 걸어가요'); return; }
    if (M.k === 'mole') { const fo = hitFossil(wx, wy); if (fo) { wx = fo.x; wy = fo.y; }
      if (M.sx == null) { if (wy > SURF + 8) { if (!sendMole(wx, wx, wy)) { SND.err(); toast('돈이 모자라요'); return; } setMode(null); closeInfo(); toast('두더지가 누른 곳까지 곧장 파 내려가요'); return; } M.sx = clamp(wx, 4, WW - 4); SND.click(); showInfo(); return; }
      if (wy < SURF + 6) { toast('땅속 쪽을 눌러 팔 방향을 정해요'); return; } if (!sendMole(M.sx, wx, wy)) { SND.err(); toast('돈이 모자라요'); return; } setMode(null); closeInfo(); toast('두더지가 누른 쪽으로 파 들어가요'); return; }
    if (M.k === 'scan') return; }
  const fo = hitFossil(wx, wy); if (fo) { D.sel = {fossil: fo}; SND.click(); showInfo(); return; }
  const c = hitCart(wx, wy);
  if (D.sel && D.sel.cart) { const hit = hitObj(wx, wy); if (hit && !(c && c !== D.sel.cart && Math.abs(c.x - wx) < 6)) { cmdTo(D.sel.cart, hit); showInfo(); return; } }
  if (c) { D.sel = {cart: c}; SND.click(); showInfo(); return; }
  const ob = hitObj(wx, wy); if (ob) { D.sel = ob.co != null ? {co: ob.co} : ob; SND.click(); showInfo(); return; }
  const n = hitNode(wx, wy, 6); if (n) { D.sel = {node: n}; SND.click(); showInfo(); return; }
  const sg = hitSeg(wx, wy); if (sg) { const nn = splitSeg(sg, wx, wy); if (nn) { D.sel = {node: nn}; SND.click(); showInfo(); return; } }
  const pk = hitPocket(wx, wy); if (pk) { D.sel = {pocket: pk}; showInfo(); return; }
  D.sel = null; closeInfo(); }
function hitFossil(wx, wy) { const c0 = Math.floor(wx / TS), r0 = Math.floor((wy - SURF) / TS); for (let r = r0 - 1; r <= r0 + 1; r++) for (let c = c0 - 1; c <= c0 + 1; c++) { if (c < 0 || r < 0 || c >= COLS || r >= ROWS) continue; const i = idx(c, r); if (FO[i] >= 0 && (KN[i] & 16)) return {c, r, id: FO[i], x: c * TS + TS / 2, y: SURF + r * TS + TS / 2}; } return null; }
function setMode(m) { D.mode = m; if (!m || m.k !== 'pipe') D.plan = null; if (!m || m.k !== 'scan') D.hold = null; $$('.tl[data-tool]').forEach(b => b.classList.toggle('on', !!m && b.dataset.tool === m.k)); }
function startPipe(n) { if (!canPlanFrom(n)) { SND.err(); toast('추출기와 이어진 관에서만 새 관을 뻗을 수 있어요'); return; } setMode({k: 'pipe', from: n.id}); D.plan = {pts: [], closeEnd: false}; D.sel = null; showInfo(); }

// ---------- 정보 창 ----------
const info = $('#info'); let lastInfo = '', infoHold = 0;
function floatPos() { const on = info.classList.contains('on'), h = $('#hint'); if (!h) return; const b = on ? info.offsetHeight + 12 : 8; h.style.bottom = b + 'px'; const sh = $('#stage').clientHeight; h.style.visibility = (sh - b < h.offsetHeight + 8) || (on && sh < 420) ? 'hidden' : ''; }
function closeInfo() { info.classList.remove('on'); info.innerHTML = ''; lastInfo = ''; floatPos(); }
const btn = (a, t, cls, dis) => `<button class="bt ${cls || ''}" data-a="${a}" ${dis ? 'disabled' : ''}>${t}</button>`;
const gauge = (f, col) => `<div class="gauge"><b style="width:${clamp(f, 0, 1) * 100}%;background:${col || '#e8c040'}"></b></div>`;
function showInfo() {
  const S = D.sel, M = D.mode; let h = '';
  if (M && M.k === 'pipe') { const n = D.plan.pts.length, cost = planCost(), w = planWarn();
    h = `<h3>관 뻗기</h3><p>땅속을 눌러 경유점을 찍어요${n ? ` · 경유점 <b>${n}</b>개 · 비용 <b style="color:var(--hi)">${money(cost)}</b>` : ''}. 다른 관의 마디나 회사 가스 접속구를 누르면 그곳에 이어져요.</p>${w ? `<p class="warn">${w}</p>` : ''}
      <label class="chk"><input type="checkbox" id="closeEnd" ${D.plan.closeEnd ? 'checked' : ''}> 도착하면 밸브 잠금</label>
      <div class="acts">${btn('go', '파기 시작', '', !n || CAMP.money < cost)}${btn('undo', '한 점 지우기', 'alt', !n)}${btn('cancel', '취소', 'alt')}</div>`; }
  else if (M) { const tx = {dog: ['탐지견 보내기', '땅 위 출발점을 누르면 탐지견이 걸으며 땅속 배양액 냄새를 맡아요. 신호가 오면 노란 점으로 알려 줘요. 맡는 깊이: ' + dogDepth() + '칸'],
      mole: ['두더지 보내기 ' + money(COST.mole), M.sx == null ? '땅속을 누르면 그 위에서 곧장 그곳까지 파요. 비스듬히 파려면 ① 땅 위 출발점 → ② 팔 곳을 눌러요. 보이는 화석을 누르면 화석까지 파서 캐 와요.' : '② 땅속에서 파 들어갈 쪽을 눌러요. 두더지는 반드시 누른 쪽으로 곧게 파요. 화석을 눌러 그쪽으로 보내 캐 오세요.'],
      scan: ['초음파 스캐너', '땅속을 꾹 누르고 있으면 범위와 값이 커져요. 손을 떼면 스캔! 땅 위로 옮기면 취소돼요.'],
      rig: ['추출기 짓기 ' + money(COST.rig), '두 회사 사이 땅 위 빈칸을 눌러 지어요.'], tank: ['발효 저장고 짓기 ' + money(COST.tank), '빈칸 두 개가 필요해요. 땅 위를 눌러 지어요.']}[M.k];
    h = `<h3>${tx[0]}</h3><p>${tx[1]}</p><div class="acts">${btn('cancel', '취소', 'alt')}</div>`; }
  else if (!S) return closeInfo();
  else if (S.cart) { const c = S.cart, q = c.q[0];
    h = `<h3>딱정벌레 수레</h3>${gauge(c.load / c.cap)}<p>실은 배양액 <b>${fmt(c.load)}</b> / ${fmt(c.cap)} · ${c.auto ? '<b style="color:var(--hi)">자동 운반 중</b>' : q ? ({load: '실으러 가는 중', drop: '저장고로 가는 중', sell: (q.side ? '오른쪽' : '왼쪽') + ' 회사로 가는 중'})[q.k] : '쉬는 중'}</p>
      <p class="mut">추출기·저장고를 누르면 실으러 가고 회사를 누르면 팔아요. 수레를 끌어다 놓아도 돼요.</p><div class="acts">${btn('sL', '◀ 왼쪽에 팔기', 'alt', c.load < 0.5 || D.contract === 1)}${btn('sR', '오른쪽에 팔기 ▶', 'alt', c.load < 0.5 || D.contract === 0)}${has('auto') ? btn('auto', c.auto ? '자동 끄기' : '자동 켜기', c.auto ? 'gold' : '') : ''}</div>`; }
  else if (S.rig) { const r = S.rig, n = D.nmap.get(r.node), t2 = has('pipe2') && r.tier < 2, t3 = has('pipe3') && r.tier === 2;
    h = `<h3>내 추출기</h3>${gauge(r.store / r.cap)}<p>쌓인 배양액 <b>${fmt(r.store)}</b> / ${fmt(r.cap)} · 관 ${r.effTier}단 (하루 ${RATE[r.effTier]})${r.effDrill ? ' · 암반 드릴' : ''}${n && n.heat > 0.05 ? ` · 지열 ×${(1 + 0.5 * n.heat).toFixed(2)}` : ''}${n && n.valve ? ' · <b style="color:var(--bad)">밸브 잠김</b>' : ''}</p>
      <div class="acts">${btn('pipe', '관 뻗기')}${btn('send', '수레 보내기', 'alt')}${btn('valve', n && n.valve ? '밸브 열기' : '밸브 잠그기', 'alt')}
      ${t2 ? btn('tier', '2단 관 $300', 'gold', CAMP.money < 300) : ''}${t3 ? btn('tier', '3단 관 $600', 'gold', CAMP.money < 600) : ''}${has('rock') && !r.drill ? btn('drill', '암반 드릴 $750', 'gold', CAMP.money < 750) : ''}</div>`; }
  else if (S.tank) { const k = S.tank, nb = has('super') && !k.super && D.tanks.find(o => o !== k && !o.super && (o.slot === k.slot + 2 || o.slot === k.slot - 2));
    h = `<h3>${k.super ? '슈퍼 ' : ''}발효 저장고</h3>${gauge(k.store / k.cap)}<p>배양액 <b>${fmt(k.store)}</b> / ${fmt(k.cap)}</p><p class="mut">값이 쌀 때 부어 두었다가 비쌀 때 꺼내 팔아요.</p>
      <div class="acts">${btn('send', '수레가 꺼내 가기', 'alt', k.store < 1)}${nb ? btn('merge', '옆 저장고와 합치기 $500', 'gold', CAMP.money < 500) : ''}</div>`; }
  else if (S.co != null) { const co = D.cos[S.co], cash = Math.max(0, 900 - 100 * D.month);
    h = `<h3>${S.co ? '오른쪽 식품 공장' : '왼쪽 제약 회사'}</h3><p>배양액 1당 <b style="color:var(--hi)">$${price(co).toFixed(2)}</b>${co.boost > 0.05 ? ` · 가스 효과 ×${(1 + co.boost).toFixed(2)}` : ''}${co.fix ? ` · 최저가 보증 $${co.fix.toFixed(2)}` : ''}</p>
      <p class="mut">많이 팔면 잠시 값이 내려가요. ${has(S.co ? 'gasR' : 'gasL') ? '아래 가스 접속구에 관을 이어 바이오가스를 보내면 값이 크게 올라요.' : '연구소에서 가스관을 연구하면 가스로 값을 올릴 수 있어요.'}</p>
      ${D.contract < 0 ? `<div class="acts">${btn('contract', '독점 계약 +' + money(cash), 'gold', cash <= 0)}</div><p class="mut">계약하면 올해는 이 회사에만 팔 수 있어요.</p>` : `<p><b>${D.contract === S.co ? '독점 계약 중' : '다른 회사와 독점 계약 중'}</b></p>`}`; }
  else if (S.node) { const n = S.node, p = n.kind === 'pocket' ? D.pockets[n.pk] : null;
    h = `<h3>${n.kind === 'co' ? '회사 가스 접속구' : n.kind === 'vent' ? '열수 분출구 연결점' : p ? (p.gas > p.oil ? '가스층 연결점' : '배양액층 연결점') : '관 이음 마디'}</h3>
      <p>${n.valve ? '<b style="color:var(--bad)">밸브 잠김</b> · 흐름이 막혀요' : '밸브 열림'}${n.heat > 0.02 ? ` · 열 ${Math.round(n.heat * 100)}%` : ''}</p>
      ${p ? `<p>배양액 <b>${fmt(p.oil)}</b> · 가스 <b>${fmt(p.gas)}</b></p>` : ''}${n.valve && n.heat > 0.02 && p ? `<p class="mut">${p.oil > 0.5 ? '열이 모여 배양액이 가스로 바뀌는 중' : '열이 모여 가스층이 자라는 중'}</p>` : ''}
      <div class="acts">${btn('valve', n.valve ? '밸브 열기' : '밸브 잠그기', 'alt')}${n.kind !== 'co' ? btn('pipe', '여기서 관 뻗기') : ''}</div>`; }
  else if (S.fossil) { const f = S.fossil; h = `<h3>화석: ${FOSSILS[f.id].n}</h3><p>두더지를 보내면 화석 바로 위 땅에서 곧장 파 내려가 캐 와요.</p>${has('moleF') ? '' : '<p class="warn">연구소의 [화석 발굴 두더지]가 있어야 캐 올 수 있어요.</p>'}
      <div class="acts">${btn('moleF', '두더지 보내기 ' + money(COST.mole), 'gold', CAMP.money < COST.mole)}</div>`; }
  else if (S.pocket) { const p = S.pocket; h = `<h3>${p.gas > p.oil ? '바이오가스층' : '배양액층'}</h3>${gauge((p.oil + p.gas) / p.cap, p.gas > p.oil ? '#7ad8f0' : '#e8b838')}<p>배양액 <b>${fmt(p.oil)}</b> · 가스 <b>${fmt(p.gas)}</b> / ${fmt(p.cap)}</p><p class="mut">관이 어디든 닿기만 하면 끝까지 뽑아 올려요.</p>`; }
  const html = '<button class="x" data-a="close" aria-label="닫기">×</button>' + h; if (html !== lastInfo) { info.innerHTML = html; lastInfo = html; } info.classList.add('on'); floatPos(); }
info.addEventListener('pointerdown', e => { e.stopPropagation(); infoHold = 1; });
['pointerup', 'pointercancel', 'pointerleave'].forEach(k => info.addEventListener(k, () => setTimeout(() => infoHold = 0, 60)));
info.addEventListener('change', e => { if (e.target.id === 'closeEnd' && D.plan) D.plan.closeEnd = e.target.checked; });
info.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const a = b.dataset.a, S = D.sel || {}; SND.init();
  if (a === 'close' || a === 'cancel') { setMode(null); D.sel = null; closeInfo(); SND.click(); return; }
  if (a === 'go') { commitPlan(); return; }
  if (a === 'moleF') { const f = S.fossil; if (FO[idx(f.c, f.r)] < 0) { D.sel = null; closeInfo(); return; } if (!sendMole(f.x, f.x, f.y)) { SND.err(); toast('돈이 모자라요'); return; } D.sel = null; closeInfo(); toast('두더지가 ' + FOSSILS[f.id].n + ' 쪽으로 파 내려가요'); hud(true); return; }
  if (a === 'undo') { D.plan.pts.pop(); showInfo(); return; }
  if (a === 'pipe') { const n = S.rig ? D.nmap.get(S.rig.node) : S.node; if (n) startPipe(n); if (D.tut === 2 && D.mode) tutNext(); return; }
  if (a === 'valve') { const n = S.rig ? D.nmap.get(S.rig.node) : S.node; if (n) { n.valve = !n.valve; D.dirty = 1; SND.valve(); toast(n.valve ? '밸브를 잠갔어요' : '밸브를 열었어요'); } }
  if (a === 'tier') { const r = S.rig, c = r.tier < 2 ? 300 : 600; if (spend(c)) { r.tier++; D.dirty = 1; SND.buy(); toast(r.tier + '단 관! 이어진 추출기도 함께 빨라져요'); } }
  if (a === 'drill') { if (spend(750)) { S.rig.drill = true; D.dirty = 1; SND.buy(); toast('암반 드릴을 달았어요'); } }
  if (a === 'merge') { if (mergeTank(S.tank)) toast('슈퍼 저장고 완성! (10,000)'); }
  if (a === 'send') { const o = S.rig || S.tank, c = D.carts.slice().sort((p, q) => (p.q.length - q.q.length) || (Math.abs(p.x - o.x) - Math.abs(q.x - o.x)))[0]; if (c) { cmd(c, {k: 'load', o}); D.sel = {cart: c}; } }
  if (a === 'sL' || a === 'sR') cmd(S.cart, {k: 'sell', side: a === 'sR' ? 1 : 0});
  if (a === 'auto') { S.cart.auto = !S.cart.auto; S.cart.q = []; SND.click(); }
  if (a === 'contract') { const cash = Math.max(0, 900 - 100 * D.month); if (cash > 0 && D.contract < 0) { D.contract = S.co; D.contractCash = cash; CAMP.money += cash; SND.buy(); banner('독점 계약!', (S.co ? '식품 공장' : '제약 회사') + '과 계약 · 계약금 ' + money(cash)); } }
  showInfo(); hud(true); updTools(); });

// ---------- 도구 막대 · 위 막대 ----------
$$('.tl[data-tool]').forEach(b => b.addEventListener('click', () => { SND.init(); if (!D.on || D.paused) return; const k = b.dataset.tool;
  if (k === 'scan' && !has('scan')) { SND.err(); toast('연구소에서 [초음파 스캐너]를 연구해야 해요'); return; }
  if (D.mode && D.mode.k === k) { setMode(null); closeInfo(); return; }
  const need = {dog: COST.dog, mole: COST.mole, rig: COST.rig, tank: COST.tank, scan: scanCost(1.5)}[k]; if (CAMP.money < need) { SND.err(); toast('돈이 모자라요'); return; }
  D.sel = null; setMode({k}); showInfo(); SND.click(); }));
$('#tCart').addEventListener('click', () => { SND.init(); if (!D.on || D.paused) return; if (D.carts.length >= cartMax()) { SND.err(); toast('수레는 ' + cartMax() + '대까지예요 · 사육장에서 늘려요'); return; }
  if (!spend(COST.cart)) { SND.err(); toast('돈이 모자라요'); return; } const c = addCart(); SND.buy(); D.sel = {cart: c}; showInfo(); updTools(); });
$('#tAuto').addEventListener('click', () => { SND.init(); if (!D.on || D.paused) return; if (!has('auto')) { SND.err(); toast('곤충 사육장에서 [수레 길들이기]를 연구해야 해요'); return; }
  D.autoAll = !D.autoAll; D.carts.forEach(c => { c.auto = D.autoAll; c.q = []; }); toast(D.autoAll ? '모든 수레가 알아서 실어 나르고 비싼 쪽에 팔아요' : '자동 운반을 껐어요'); updTools(); if (D.sel) showInfo(); });
$('#tSpd').addEventListener('click', () => { SND.init(); if (!D.on || D.paused) return; D.speed = D.speed % 3 + 1; updTools(); SND.click(); });
function updTools() {
  $('#cScan').textContent = has('scan') ? '꾹 누르기' : '잠김'; $('#tScan').classList.toggle('lock', !has('scan'));
  $('#cCart').innerHTML = `<b class="pr">${money(COST.cart)} · </b>${D.carts ? D.carts.length : 0}/${cartMax()}`;
  $('#cAuto').textContent = !has('auto') ? '잠김' : D.autoAll ? '켜짐' : '꺼짐'; $('#tAuto').classList.toggle('on', !!D.autoAll); $('#tAuto').classList.toggle('lock', !has('auto'));
  $('#cSpd').textContent = '×' + D.speed; $('#tSpd').classList.toggle('on', D.speed > 1); }
let hudN = 0;
function hud(force) {
  if (!D.on) return; if (!force && ++hudN % 6) return;
  const d = Math.min(YEAR_DAYS - 1, Math.floor(D.day)); $('#date').innerHTML = `<b>${MONTHS[Math.floor(d / 30)]}</b> ${d % 30 + 1}일`; $('#date').classList.toggle('low', D.day > 330);
  $('#cash').textContent = money(CAMP.money); $('#cash').classList.toggle('neg', CAMP.money < 0);
  const best = price(D.cos[0]) >= price(D.cos[1]) ? 0 : 1;
  [['#nL', 0], ['#nR', 1]].forEach(([id, s]) => { const el = $(id), co = D.cos[s], pr = price(co), hst = co.hist, prev = hst.length > 3 ? hst[hst.length - 4] : pr, rt = el.querySelector('.rt');
    rt.textContent = '$' + pr.toFixed(2) + (pr > prev + 0.01 ? '▲' : pr < prev - 0.01 ? '▼' : ''); rt.className = 'rt ' + (pr > prev + 0.01 ? 'up' : pr < prev - 0.01 ? 'dn' : ''); el.classList.toggle('best', best === s); el.classList.toggle('gas', co.boost > 0.05);
    const c = el.querySelector('canvas'), x = c.getContext('2d'); x.clearRect(0, 0, 44, 20); if (hst.length > 1) { const mx = Math.max(...hst, 0.01), mn = Math.min(...hst); x.fillStyle = s === best ? '#ffe066' : '#c8b8e0'; hst.forEach((v, i) => x.fillRect(i, 18 - Math.round((v - mn) / Math.max(0.01, mx - mn) * 16), 1, 2)); } });
  $('#tDog').disabled = CAMP.money < COST.dog && !(D.mode && D.mode.k === 'dog'); $('#tMole').disabled = CAMP.money < COST.mole && !(D.mode && D.mode.k === 'mole');
  $('#tRig').disabled = CAMP.money < COST.rig && !(D.mode && D.mode.k === 'rig'); $('#tTank').disabled = CAMP.money < COST.tank && !(D.mode && D.mode.k === 'tank'); $('#tCart').disabled = CAMP.money < COST.cart || D.carts.length >= cartMax();
  if (D.sel && !D.mode && !infoHold && info.classList.contains('on')) showInfo();
  if (D.mode && D.mode.k === 'pipe' && !infoHold) showInfo(); }

// ---------- 첫 해 안내 ----------
const TUT = ['① 아래 [탐지견]을 누르고 땅 위를 눌러요. 탐지견이 배양액 냄새를 맡으면 노란 점으로 알려 줘요.',
  '② 노란 점 근처 땅 위에 [추출기]를 지어요.',
  '③ 추출기를 누르고 [관 뻗기] → 노란 점 쪽 땅속을 눌러 경유점을 찍고 [파기 시작]!',
  '④ 관이 배양액층에 닿을 때까지 기다려요. 7월 말까지 화면이 점점 깊어져요.',
  '⑤ 수레를 추출기로 끌어다 놓거나, 수레를 누른 뒤 추출기를 눌러 실어요.',
  '⑥ 가득 찬 수레를 양 끝 회사 중 값($)이 높은 쪽으로 보내 팔아요!',
  '잘했어요! 저장고를 지으면 쌀 때 모아 두었다가 비쌀 때 팔 수 있어요. 마을 연구로 더 강해져요.'];
function tutUpd() { const el = $('#hint'); if (D.tut < 0 || D.tut >= TUT.length) { el.style.display = 'none'; return; } el.style.display = 'block'; el.textContent = TUT[D.tut]; floatPos(); }
function tutNext() { if (D.tut < 0) return; D.tut++; D.tutT = 0; if (D.tut >= TUT.length) { D.tut = -1; CAMP.tut = 0; } else SND.link(); tutUpd(); }
function tutCheck(dt) { D.tutT += dt; const s = D.tut;
  if (s === 0 && D.stat.scans + D.stat.moles > 0 && D.pockets.some(p => p.known)) tutNext();
  else if (s === 1 && D.rigs.length) tutNext(); else if (s === 2 && D.segs.length) tutNext();
  else if (s === 3 && D.comps.some(c => c.rigs.length && c.pk.some(p => p.oil > 0))) tutNext();
  else if (s === 6 && D.tutT > 14) tutNext(); }
