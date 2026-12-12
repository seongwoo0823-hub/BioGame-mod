'use strict';
/* 생명 유전 — 시추 판: 관 그물 · 밸브 · 가스 · 지열 · 탐지견 · 두더지 · 스캐너 · 저장고 · 수레 · 회사 */
const D = {on: false, paused: true};
window.D = D;
const RATE = [0, 30, 90, 200];           // 관 단계별 하루 송액량 (배양액층 하나당)
const RIG_CAP = 400, PIPE_COST = 1, COST = {dog: 100, mole: 100, rig: 350, tank: 250, cart: 150};
const cartCap = () => has('cartCap') ? 300 : 200;
const cartSpd = () => 52 * (1 + (has('cartSpd1') ? 0.25 : 0) + (has('cartSpd2') ? 0.25 : 0));
const cartMax = () => has('cartMax3') ? 12 : has('cartMax2') ? 8 : has('cartMax1') ? 6 : 4;
const tankCap = () => 2500 + (has('tank1') ? 700 : 0) + (has('tank2') ? 700 : 0);
const drillSpd = () => 14 * (has('drillSpd') ? 1.4 : 1);
const dogDepth = () => has('dog2') ? ROWS : has('dog1') ? 24 : 14;
const scanMax = () => has('scan2') ? 9 : 5;
const priceBase = () => D.z.mul * (1 + 0.07 * (CAMP.year - 1));
const limRow = () => Math.min(ROWS, Math.floor(ROWS * (0.42 + 0.58 * Math.min(1, D.day / 210))));
const coX = s => s ? WW - CO_W + 10 : CO_W - 10;
let T = null, PK = null, KN = null, FO = null, OCC = null;   // 타일 종류 · 층 번호 · 아는 것 · 화석 · 관이 지나는 칸
// KN 비트: 1 배양액·가스층 보임, 2 암반 보임, 4 탐지견 신호, 8 분출구 보임, 16 화석 보임

// ---------- 판 시작 ----------
const off = document.createElement('canvas'); off.width = WW; off.height = WH; const ox = off.getContext('2d');
const bgc = document.createElement('canvas'); bgc.width = WW; bgc.height = WH; const bx = bgc.getContext('2d');
function getParcel(pi) { return pi < 0 ? CAMP.bonus : CAMP.parcels[pi]; }
function digStart(pi) {
  const p = getParcel(pi), z = ZONES[p.z], R = rng(p.seed * 31 + 7);
  Object.assign(D, {on: true, paused: false, over: false, pi, p, z, zi: p.z, R, day: 0, speed: 1, month: 0,
    nodes: [], nmap: new Map(), segs: [], nid: 1, sid: 1, rigs: [], tanks: [], carts: [], dogs: [], moles: [], tunnels: [], scans: [], ft: [], fx: [],
    sel: null, mode: null, plan: null, hold: null, earned: 0, spent: 0, fines: 0, sold: 0, gasToCo: 0, gasLeak: 0, warned: {}, spillT: 0,
    dirty: 1, comps: [], closedHeat: [], contract: -1, contractCash: 0, autoAll: false, slots: new Array(NSLOT).fill(null), fossilsFound: [],
    stat: {dogs: 0, scans: 0, moles: 0}, tut: CAMP.tut ? 0 : -1, tutT: 0, money0: CAMP.money});
  genDigMap(p, z, R); buildDigBG(bx, z, p.seed);
  const B = priceBase(), fix = CAMP.perk && CAMP.perk.fix;
  D.cos = [0, 1].map(s => ({side: s, base: B * (0.75 + R() * 0.3), tg: B, tt: 2 + R() * 6, hist: [], hT: 0, boost: 0, gIn: 0, fix: fix && fix.side === s ? B * (fix.k || 0.85) : 0}));
  for (const s of [0, 1]) if (has(s ? 'gasR' : 'gasL')) addNode(coX(s), SURF + 22, 'co', {side: s});
  for (let i = 0; i < 2; i++) addCart();
  D.carts.forEach((c, k) => c.x = CO_W + 24 + k * 22);
  G_cam.x = 0; G_cam.y = 0; resize(); G_cam.x = clamp(WW / 2 - G_cam.vw / 2, 0, Math.max(0, WW - G_cam.vw));
  setMode(null); closeInfo(); updTools(); hud(true); tutUpd(); SND.setMode('dig');
  $('#zoneTag').textContent = (CAMP.year) + '년 · ' + z.n;
  toast(z.n + ' 임대 시작! 12월 30일까지 배양액을 뽑아 팔아요');
}
function genDigMap(p, z, R) {
  T = new Uint8Array(COLS * ROWS); PK = new Int16Array(COLS * ROWS).fill(-1); KN = new Uint8Array(COLS * ROWS); FO = new Int8Array(COLS * ROWS).fill(-1); OCC = new Uint8Array(COLS * ROWS);
  D.pockets = []; D.fossils = [];
  const free = (c, r, m) => { for (let y = r - m; y <= r + m; y++) for (let x = c - m; x <= c + m; x++) { if (x < 0 || y < 0 || x >= COLS || y >= ROWS) continue; const i = idx(x, y); if (PK[i] >= 0 || T[i]) return false; } return true; };
  const blob = (cx, cy, hw, hh, jit) => { const ts = []; for (let y = cy - hh - 1; y <= cy + hh + 1; y++) for (let x = cx - hw - 1; x <= cx + hw + 1; x++) { if (x < 1 || y < 1 || x >= COLS - 1 || y >= ROWS - 1) continue;
    const e = ((x - cx) / (hw + 0.5)) ** 2 + ((y - cy) / (hh + 0.5)) ** 2; if (e <= 1 + (R() - 0.5) * jit) ts.push([x, y]); } return ts; };
  const addPocket = (tiles, oil, gas, cap) => { const id = D.pockets.length; tiles.sort((a, b) => b[1] - a[1] || a[0] - b[0]); tiles.forEach(([x, y]) => PK[idx(x, y)] = id);
    const cx = tiles.reduce((a, t) => a + t[0], 0) / tiles.length, cy = tiles.reduce((a, t) => a + t[1], 0) / tiles.length;
    D.pockets.push({id, tiles: tiles.map(([x, y]) => idx(x, y)), oil, gas, cap, oil0: oil, gas0: gas, cx, cy, known: false, grow: 0, conv: false}); };
  // 배양액층
  const want = 7 + Math.floor(R() * 5), made = []; let tries = 0;
  while (made.length < want && tries++ < 900) {
    const cy = 3 + Math.floor(Math.pow(R(), 0.85) * (ROWS - 6)), hw = 2 + Math.floor(R() * 4 + cy / ROWS * 2), hh = 1 + Math.floor(R() * 2.2 + cy / ROWS), cx = 6 + Math.floor(R() * (COLS - 12));
    const ts = blob(cx, cy, hw, hh, 0.4); if (ts.length < 5 || !ts.every(([x, y]) => free(x, y, 2))) continue; made.push({ts, cy}); ts.forEach(([x, y]) => PK[idx(x, y)] = 9999); }
  made.forEach(m => m.ts.forEach(([x, y]) => PK[idx(x, y)] = -1));
  const total = p.res * 1000, wsum = made.reduce((a, m) => a + m.ts.length * (1 + m.cy / ROWS), 0) || 1;
  made.forEach(m => { const oil = total * m.ts.length * (1 + m.cy / ROWS) / wsum, fill = 0.78 + R() * 0.22; addPocket(m.ts, oil, 0, oil / fill); });
  // 바이오가스층
  if (z.gas) { const n = 2 + Math.floor(R() * 3); let k = 0, tr = 0; while (k < n && tr++ < 500) { const cx = 5 + Math.floor(R() * (COLS - 10)), cy = 6 + Math.floor(R() * (ROWS - 9)), ts = blob(cx, cy, 1 + Math.floor(R() * 3), 1 + Math.floor(R() * 1.5), 0.3);
    if (ts.length < 3 || !ts.every(([x, y]) => free(x, y, 2))) continue; const cap = ts.length * (110 + R() * 60); addPocket(ts, 0, cap, cap); k++; } }
  // 암반
  if (z.rock) { const n = 7 + Math.floor(R() * 5); let k = 0, tr = 0; while (k < n && tr++ < 600) { const cx = 2 + Math.floor(R() * (COLS - 4)), cy = 2 + Math.floor(R() * (ROWS - 3)), ts = blob(cx, cy, 1 + Math.floor(R() * 6), Math.floor(R() * 2.5), 0.35);
    if (!ts.length || !ts.every(([x, y]) => free(x, y, 0))) continue; ts.forEach(([x, y]) => T[idx(x, y)] = 1); k++; } }
  // 열수 분출구
  if (z.vent) { const n = 3; let k = 0, tr = 0; while (k < n && tr++ < 500) { const cx = 4 + Math.floor(R() * (COLS - 8)), cy = 22 + Math.floor(R() * (ROWS - 24)), ts = blob(cx, cy, 1, 0, 0.2);
    if (!ts.length || !ts.every(([x, y]) => free(x, y, 1))) continue; ts.forEach(([x, y]) => T[idx(x, y)] = 2); k++; } }
  // 화석
  const fz = [0, 1, 2].map(i => z === ZONES[p.z] ? p.z * 3 + i : 0), nf = 1 + (R() < 0.5 ? 1 : 0); let k = 0, tr = 0;
  while (k < nf && tr++ < 400) { const c = 3 + Math.floor(R() * (COLS - 6)), r = 4 + Math.floor(R() * (ROWS - 10)); if (!free(c, r, 1)) continue;
    const id = pick(fz, R); FO[idx(c, r)] = id; D.fossils.push({c, r, id, got: false}); k++; }
  D.oilInit = D.pockets.reduce((a, q) => a + q.oil, 0); D.gasInit = D.pockets.reduce((a, q) => a + q.gas, 0);
}

// ---------- 그물 (마디 · 관) ----------
function addNode(x, y, kind, extra) { const n = Object.assign({id: D.nid++, x, y, kind, valve: false, heat: 0}, extra || {}); D.nodes.push(n); D.nmap.set(n.id, n); D.dirty = 1; return n; }
const segLen = s => Math.hypot(s.x1 - s.x0, s.y1 - s.y0);
function markOcc(s) { const L = segLen(s); for (let d = 0; d <= L; d += 2) { const t = L ? d / L : 0, x = s.x0 + (s.x1 - s.x0) * t, y = s.y0 + (s.y1 - s.y0) * t, r = Math.floor((y - SURF) / TS), c = Math.floor(x / TS); if (r >= 0 && r < ROWS && c >= 0 && c < COLS) OCC[idx(c, r)] = 1; } }
function rebuild() {
  D.dirty = 0; const N = D.nodes, id2 = new Map(N.map((n, i) => [n.id, i])), pa = N.map((_, i) => i), pb = N.map((_, i) => i), adj = N.map(() => []);
  const find = (p, x) => { while (p[x] !== x) { p[x] = p[p[x]]; x = p[x]; } return x; }, uni = (p, a, b) => { a = find(p, a); b = find(p, b); if (a !== b) p[a] = b; };
  for (const s of D.segs) { if (s.b < 0) continue; const a = id2.get(s.a), b = id2.get(s.b); if (a == null || b == null) continue; const L = segLen(s); adj[a].push([b, L]); adj[b].push([a, L]); uni(pb, a, b); if (!N[a].valve && !N[b].valve) uni(pa, a, b); }
  const gT = new Map(), gD = new Map(); D.group = new Map(); D.rigGroups = new Set();
  N.forEach((n, i) => D.group.set(n.id, find(pb, i)));
  for (const r of D.rigs) { const g = D.group.get(r.node); gT.set(g, Math.max(gT.get(g) || 1, r.tier)); if (r.drill) gD.set(g, true); D.rigGroups.add(g); }
  for (const r of D.rigs) { const g = D.group.get(r.node); r.effTier = gT.get(g) || 1; r.effDrill = !!gD.get(g); }
  D.groupDrill = new Map(gD);
  const comps = new Map(); D.compOf = new Map();
  N.forEach((n, i) => { n.heat = 0; if (n.valve) return; const r = find(pa, i); let c = comps.get(r); if (!c) { c = {nodes: [], rigs: [], pk: new Set(), cos: [], vents: [], fo: 0, fg: 0}; comps.set(r, c); }
    c.nodes.push(i); D.compOf.set(n.id, c); if (n.kind === 'rig') { const rg = D.rigs.find(x => x.node === n.id); if (rg) c.rigs.push(rg); } if (n.kind === 'pocket') c.pk.add(n.pk); if (n.kind === 'co') c.cos.push(n.side); if (n.kind === 'vent') c.vents.push(i); });
  if (has('heat')) for (const c of comps.values()) if (c.vents.length) { // 분출구에서 관을 따라 열이 퍼져요 (멀수록 약해짐)
    const dist = new Map(); c.vents.forEach(i => dist.set(i, 0)); const done = new Set();
    for (;;) { let bi = -1, bd = Infinity; for (const [i, d] of dist) if (!done.has(i) && d < bd) { bd = d; bi = i; } if (bi < 0) break; done.add(bi);
      for (const [j, L] of adj[bi]) { if (N[j].valve) continue; const nd = bd + L; if (nd < (dist.has(j) ? dist.get(j) : Infinity)) dist.set(j, nd); } }
    for (const [i, d] of dist) N[i].heat = Math.max(0, 1 - d / 360); }
  N.forEach((n, i) => { if (!n.valve) return; let h = 0; for (const [j] of adj[i]) if (!N[j].valve) h = Math.max(h, N[j].heat); n.heat = h; });
  D.comps = [...comps.values()].map(c => Object.assign(c, {pk: [...c.pk].map(i => D.pockets[i]).filter(Boolean)}));
  D.closedHeat = N.filter(n => n.valve && n.heat > 0.01 && n.kind === 'pocket');
  for (const s of D.segs) { if (s.b < 0) { s.heat = 0; s.comp = null; continue; } const a = D.nmap.get(s.a), b = D.nmap.get(s.b); s.heat = a && b ? Math.min(a.heat, b.heat) : 0;
    s.comp = a && b && !a.valve && !b.valve ? D.compOf.get(a.id) : (a && !a.valve ? D.compOf.get(a.id) : b && !b.valve ? D.compOf.get(b.id) : null); s.tier = 1;
    const g = D.group.get(s.a); for (const r of D.rigs) if (D.group.get(r.node) === g) s.tier = Math.max(s.tier, r.effTier); }
}
function splitSeg(s, x, y) { // 다 지은 관 가운데에 이음 마디 만들기
  const L = segLen(s), t = clamp(((x - s.x0) * (s.x1 - s.x0) + (y - s.y0) * (s.y1 - s.y0)) / (L * L), 0.08, 0.92), px = s.x0 + (s.x1 - s.x0) * t, py = s.y0 + (s.y1 - s.y0) * t;
  if (py < SURF + 3) return null; const n = addNode(px, py, 'j');
  const s2 = {id: D.sid++, a: n.id, b: s.b, x0: px, y0: py, x1: s.x1, y1: s.y1, st: 'done', own: 0};
  s.b = n.id; s.x1 = px; s.y1 = py; D.segs.push(s2); D.dirty = 1; return n; }

// ---------- 흐름 (하루 단위) ----------
function flowTick(dd) {
  if (D.dirty) rebuild();
  for (const co of D.cos) co.gIn = 0; for (const r of D.rigs) r.pumping = false;
  for (const c of D.comps) {
    c.fo = 0; c.fg = 0; const oils = c.pk.filter(p => p.oil > 0.01), gases = c.pk.filter(p => p.gas > 0.01);
    if (c.rigs.length && D.rigs.length) {
      const live = c.rigs.filter(r => r.stun <= 0); if (live.length) {
        const tier = Math.max(...live.map(r => r.effTier)), heatM = 1 + 0.5 * Math.max(0, ...live.map(r => (D.nmap.get(r.node) || {}).heat || 0)), push = gases.length ? 3 : 1;
        let want = 0; const takes = oils.map(p => { const t = Math.min(p.oil, RATE[tier] * heatM * push * dd); want += t; return t; });
        const room = live.reduce((a, r) => a + Math.max(0, r.cap - r.store), 0), put = Math.min(want, room), take = push > 1 ? want : put, k = want > 0 ? take / want : 0;
        oils.forEach((p, i) => p.oil = Math.max(0, p.oil - takes[i] * k));
        if (put > 0) { let left = put; live.forEach(r => { const rm = Math.max(0, r.cap - r.store), a = room > 0 ? put * rm / room : 0; r.store += a; left -= a; }); }
        if (want > 0.001) live.forEach(r => r.pumping = r.store < r.cap - 0.01 || push > 1); c.fo = want;
        if (push > 1 && want > put + 1e-6) spill(want - put, live[0]);
        if (gases.length) { gases.forEach(p => { const l = Math.min(p.gas, (c.cos.length ? 25 : 45) * dd); p.gas -= l; D.gasLeak += l; c.fg += l; }); warn('leak', '가스가 추출기로 새고 있어요! 추출기나 관의 밸브를 잠가요'); }
      } }
    if (c.cos.length && gases.length) { gases.forEach(p => { const g = Math.min(p.gas, 70 * dd); p.gas -= g; D.gasToCo += g; c.fg += g; c.cos.forEach(s => D.cos[s].gIn += g / dd / c.cos.length); }); }
  }
  for (const n of D.closedHeat) { const p = D.pockets[n.pk]; if (!p) continue; const h = n.heat; // 잠근 밸브에 모인 열
    if (p.oil > 0.5) { const cv = Math.min(p.oil, 22 * h * dd); p.oil -= cv; p.gas += cv; p.conv = true; }
    else if ((p.gas > 0.5 || p.conv) && p.gas < p.cap - 0.5) p.gas = Math.min(p.cap, p.gas + 22 * h * dd);
    else if (p.gas > 0.5) { p.grow += 0.6 * h * dd; while (p.grow >= 1) { p.grow -= 1; if (!growPocket(p)) { p.grow = 0; break; } } } }
  for (const co of D.cos) { const tg = Math.min(2, co.gIn / 70); co.boost += (tg - co.boost) * Math.min(1, dd * 1.5); if (co.boost < 0.005) co.boost = 0; }
}
function growPocket(p) {
  const cand = [];
  for (const i of p.tiles) { const c = i % COLS, r = Math.floor(i / COLS); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = c + dx, y = r + dy; if (x < 1 || y < 1 || x >= COLS - 1 || y >= ROWS - 1) continue; const j = idx(x, y);
    if (T[j] || PK[j] >= 0 || OCC[j]) continue; let bad = false; for (let yy = y - 1; yy <= y + 1 && !bad; yy++) for (let xx = x - 1; xx <= x + 1; xx++) { const q = PK[idx(xx, yy)]; if (q >= 0 && q !== p.id) { bad = true; break; } } if (!bad) cand.push(j); } }
  if (!cand.length) return false; const j = cand[Math.floor(Math.random() * cand.length)], per = p.cap / p.tiles.length;
  PK[j] = p.id; p.tiles.push(j); p.tiles.sort((a, b) => Math.floor(b / COLS) - Math.floor(a / COLS) || a - b); p.cap += per; p.gas += per; if (p.known) KN[j] |= 1; return true; }
function spill(units, rig) { const rate = 1.5 * (1 - ((CAMP.perk && CAMP.perk.insure) || 0)), f = units * rate; CAMP.money -= f; D.fines += f;
  if (D.t - (D.spillT || -99) > 4) { D.spillT = D.t; banner('배양액 유출!', '저장 칸이 넘쳐 흙이 오염됐어요 · 벌금' + (rate ? '' : ' (보험으로 면제)'), 'red'); SND.alarm(); vib(80); if (rig) burst(rig.x, SURF - 10, '#d8a428', 16); } }
function warn(k, m) { if (D.warned[k]) return; D.warned[k] = 1; banner('주의!', m, 'red'); SND.alarm(); }

// ---------- 시세 ----------
const price = co => Math.max(co.fix || 0, co.base * (1 + co.boost));
function updPrices(dd) { const B = priceBase();
  for (const co of D.cos) { co.tt -= dd; if (co.tt <= 0) { co.tt = 8 + D.R() * 14; co.tg = B * (0.45 + D.R() * 0.95); }
    co.base += (co.tg - co.base) * Math.min(1, dd * 0.12) + (Math.random() - 0.5) * B * 0.03 * Math.sqrt(dd * 4); co.base = clamp(co.base, B * 0.3, B * 1.8);
    co.hT -= dd; if (co.hT <= 0) { co.hT = 3; co.hist.push(price(co)); if (co.hist.length > 44) co.hist.shift(); } } }

// ---------- 행동 ----------
function spend(n) { if (CAMP.money < n - 1e-6) return false; CAMP.money -= n; D.spent += n; return true; }
function freeSlots(s, w) { for (let i = s; i < s + w; i++) if (i < 0 || i >= NSLOT || D.slots[i]) return false; return true; }
function buildRig(s) { if (!freeSlots(s, 1)) return null; if (!spend(COST.rig)) return null; const x = slotX(s) + SLOT_W / 2, n = addNode(x, SURF + 3, 'rig');
  const r = {id: D.sid++, slot: s, x, node: n.id, store: 0, cap: RIG_CAP, tier: 1, drill: false, effTier: 1, effDrill: false, stun: 0, pumping: false}; D.rigs.push(r); D.slots[s] = r; D.dirty = 1; SND.build(); burst(x, SURF - 6, '#c8c0b0', 14); return r; }
function buildTank(s) { if (s + 1 >= NSLOT) s = NSLOT - 2; if (!freeSlots(s, 2)) { if (freeSlots(s - 1, 2)) s -= 1; else return null; } if (!spend(COST.tank)) return null;
  const k = {id: D.sid++, slot: s, w: 2, x: slotX(s) + SLOT_W, store: 0, cap: tankCap(), super: false}; D.tanks.push(k); D.slots[s] = D.slots[s + 1] = k; SND.build(); burst(k.x, SURF - 6, '#c8c0b0', 14); return k; }
function mergeTank(k) { const nb = D.tanks.find(o => o !== k && !o.super && (o.slot === k.slot + 2 || o.slot === k.slot - 2)); if (!nb || k.super || !has('super')) return false; if (!spend(500)) return false;
  const s = Math.min(k.slot, nb.slot); k.store += nb.store; D.tanks.splice(D.tanks.indexOf(nb), 1); Object.assign(k, {slot: s, w: 4, x: slotX(s) + SLOT_W * 2, super: true, cap: 10000});
  for (let i = s; i < s + 4; i++) D.slots[i] = k; D.carts.forEach(c => c.q = c.q.filter(q => q.o !== nb)); SND.link(); return true; }
function addCart(free) { if (D.carts.length >= cartMax()) return null; const c = {id: D.sid++, x: CO_W + 24, load: 0, cap: cartCap(), q: [], dir: 1, mv: 0, auto: D.autoAll, wait: 0, sold: 0}; D.carts.push(c); return c; }
function sendDog(x) { if (!spend(COST.dog)) return false; const d = {x: clamp(x, CO_W + 4, WW - CO_W - 4), dir: x < WW / 2 ? 1 : -1, st: 'walk', t: 0, next: 24, found: 0, any: false}; D.dogs.push(d); D.stat.dogs++; SND.bark(); return true; }
function sendMole(sx, tx, ty) { if (!spend(COST.mole)) return false; const x0 = clamp(sx, 4, WW - 4), y0 = SURF + 4, L = Math.hypot(tx - x0, ty - y0) || 1;
  const m = {x: x0, y: y0, dx: (tx - x0) / L, dy: (ty - y0) / L, st: 'dig', len: 0, max: clamp(L + 20, 40, 330), fossil: null, path: [[x0, y0]]}; if (m.dy < 0.05) { m.dy = 0.05; const k = Math.hypot(m.dx, m.dy); m.dx /= k; m.dy /= k; }
  D.moles.push(m); D.stat.moles++; SND.dig(); return true; }
function scanCost(r) { return Math.round(15 + r * r * 3); }
function doScan(x, y, r) { const cost = scanCost(r); if (!spend(cost)) { SND.err(); toast('돈이 모자라요'); return false; } reveal(x, y, r, true, true); D.scans.push({x, y, r, t: 0.8}); D.stat.scans++; SND.scan(); return true; }
function reveal(x, y, r, gas, fossil) { const c0 = Math.floor(x / TS), r0 = Math.floor((y - SURF) / TS), lim = limRow();
  for (let rr = r0 - Math.ceil(r); rr <= r0 + Math.ceil(r); rr++) for (let cc = c0 - Math.ceil(r); cc <= c0 + Math.ceil(r); cc++) { if (cc < 0 || rr < 0 || cc >= COLS || rr >= ROWS || rr >= lim) continue; if ((cc - c0) ** 2 + (rr - r0) ** 2 > r * r) continue; const i = idx(cc, rr);
    if (PK[i] >= 0) { const p = D.pockets[PK[i]]; if (p.oil0 > 0 || gas || p.oil > 0) knowPocket(p); }
    if (T[i] === 1) KN[i] |= 2; if (T[i] === 2) KN[i] |= 8; if (fossil && FO[i] >= 0) KN[i] |= 16; } }
function knowPocket(p) { if (p.known) return; p.known = true; p.tiles.forEach(j => KN[j] |= 1); }

// ---------- 관 계획 · 파기 ----------
function canPlanFrom(n) { if (D.dirty) rebuild(); return D.rigGroups.has(D.group.get(n.id)); }
function planCost() { const P0 = D.plan; if (!P0) return 0; let L = 0, pr = D.nmap.get(D.mode.from); for (const q of P0.pts) { L += Math.hypot(q.x - pr.x, q.y - pr.y); pr = q; } return Math.ceil(L * PIPE_COST); }
function planWarn() { const P0 = D.plan; if (!P0 || !P0.pts.length) return ''; const from = D.nmap.get(D.mode.from), drill = D.groupDrill && D.groupDrill.get(D.group.get(from.id)); let pr = from, w = '';
  for (const q of P0.pts) { const L = Math.hypot(q.x - pr.x, q.y - pr.y); for (let d = 0; d <= L; d += 3) { const x = pr.x + (q.x - pr.x) * d / L, y = pr.y + (q.y - pr.y) * d / L, r = Math.floor((y - SURF) / TS); if (r < 0) continue; const i = idx(Math.floor(x / TS), r);
    if (T[i] === 1 && (KN[i] & 2) && !drill) return '알려진 암반을 지나요 · 암반 드릴이 없으면 거기서 멈춰요'; if (PK[i] >= 0 && (KN[i] & 1) && D.pockets[PK[i]].gas > 1 && !w) w = '가스층에 닿아요 · [도착하면 밸브 잠금]을 고려해요'; } pr = q; } return w; }
function commitPlan() {
  const M = D.mode, P0 = D.plan; if (!M || !P0 || !P0.pts.length) return false; const from = D.nmap.get(M.from); if (!from) return false;
  const cost = planCost(); if (!spend(cost)) { SND.err(); toast('돈이 모자라요'); return false; }
  startSeg(from, P0.pts[0], P0.pts.slice(1), P0.closeEnd); SND.build(); setMode(null); D.sel = null; closeInfo(); toast('관을 파기 시작했어요'); return true; }
function startSeg(from, pt, rest, closeEnd) {
  const s = {id: D.sid++, a: from.id, b: -1, x0: from.x, y0: from.y, x1: pt.x, y1: pt.y, prog: 0, st: 'drill', attach: pt.attach != null ? pt.attach : -1, next: rest || [], closeEnd: !!closeEnd, ign: from.kind === 'pocket' ? from.pk : -2, ignV: from.kind === 'vent', last: -1, own: 0};
  s.len = Math.max(1, segLen(s)); D.segs.push(s); return s; }
function restLen(s) { let L = 0, px = s.x1, py = s.y1; for (const q of s.next) { L += Math.hypot(q.x - px, q.y - py); px = q.x; py = q.y; } return L; }
function stepSeg(s, dt) {
  if (D.dirty) rebuild(); const drill = !!(D.groupDrill && D.groupDrill.get(D.group.get(s.a)));
  let budget = drillSpd() * dt * (s.inRock ? 0.35 : 1), px = s.x0 + (s.x1 - s.x0) * s.prog / s.len, py = s.y0 + (s.y1 - s.y0) * s.prog / s.len;
  let guard = 0;
  while (budget > 1e-4 && s.st === 'drill' && guard++ < 400) {
    const np = Math.min(s.len, s.prog + Math.min(2, budget)); budget -= Math.min(2, budget); const t = np / s.len, x = s.x0 + (s.x1 - s.x0) * t, y = s.y0 + (s.y1 - s.y0) * t, c = Math.floor(x / TS), r = Math.floor((y - SURF) / TS);
    if (r >= 0 && r < ROWS && c >= 0 && c < COLS) { const i = idx(c, r); if (i !== s.last) { s.last = i;
      if (T[i] === 1) { KN[i] |= 2; if (!drill) { stopSeg(s, px, py, null, 'rock'); return; } s.inRock = true; } else s.inRock = false;
      if (T[i] === 2 && !s.ignV) { KN[i] |= 8; stopSeg(s, x, y, {kind: 'vent'}); return; }
      if (PK[i] >= 0 && PK[i] !== s.ign) { const p = D.pockets[PK[i]]; knowPocket(p); stopSeg(s, x, y, {kind: 'pocket', pk: p.id}); return; }
      if (FO[i] >= 0) KN[i] |= 16; } }
    s.prog = np; px = x; py = y; if (s.prog >= s.len - 1e-6) { finishSeg(s); return; } }
  SND.drill(); }
function stopSeg(s, x, y, info, why) {
  const refund = Math.floor((s.len - s.prog + restLen(s)) * PIPE_COST); CAMP.money += refund; D.spent -= refund;
  const n = addNode(x, y, info ? info.kind : 'j', info && info.kind === 'pocket' ? {pk: info.pk} : {}); if (s.closeEnd && info && info.kind === 'pocket') n.valve = true;
  s.b = n.id; s.x1 = x; s.y1 = y; s.len = Math.max(1, segLen(s)); s.prog = s.len; s.st = 'done'; s.next = []; markOcc(s); D.dirty = 1;
  if (why === 'rock') { SND.hit(); toast('암반에 막혔어요! 남은 관 값은 돌려받았어요'); burst(x, y, '#c0c0c8', 8); }
  else if (info && info.kind === 'pocket') { const p = D.pockets[info.pk]; SND[p.gas > p.oil ? 'gas' : 'link'](); floatT(x, y - 6, p.gas > p.oil ? '가스층 연결!' : '배양액층 연결!', p.gas > p.oil ? '#7ae8ff' : '#ffe066'); if (D.tut === 3) tutNext(); }
  else if (info && info.kind === 'vent') { SND.link(); floatT(x, y - 6, '열수 분출구 연결!', '#ffb050'); } }
function finishSeg(s) {
  const at = s.attach >= 0 ? D.nmap.get(s.attach) : null; let n;
  if (at) { n = at; s.x1 = at.x; s.y1 = at.y; } else n = addNode(s.x1, s.y1, 'j');
  s.b = n.id; s.st = 'done'; markOcc(s); D.dirty = 1;
  if (s.next.length) { const nx = s.next; s.next = []; startSeg(n, nx[0], nx.slice(1), s.closeEnd); }
  else { if (s.closeEnd && !at) n.valve = true; if (at) { SND.link(); floatT(n.x, n.y - 6, '연결!', '#ffffff'); } } }

// ---------- 진행 ----------
function step(dt) {
  if (!D.on || D.paused || D.over) return;
  const dd = dt / DAY; D.t = (D.t || 0) + dt; D.day += dd;
  const m = Math.min(11, Math.floor(D.day / 30)); if (m !== D.month) { D.month = m; toast(MONTHS[m] + (m === 6 ? ' · 7월 말이면 가장 깊은 곳까지 보여요' : m === 11 ? ' · 마지막 달이에요!' : '')); }
  for (const r of D.rigs) if (r.stun > 0) r.stun -= dt;
  for (const s of D.segs.slice()) if (s.st === 'drill') stepSeg(s, dt);
  flowTick(dd); updPrices(dd);
  for (const c of D.carts) updCart(c, dt);
  for (let i = D.dogs.length - 1; i >= 0; i--) if (updDog(D.dogs[i], dt)) D.dogs.splice(i, 1);
  for (let i = D.moles.length - 1; i >= 0; i--) if (updMole(D.moles[i], dt)) D.moles.splice(i, 1);
  if (D.hold) { D.hold.t += dt / Math.max(1, D.speed); }
  for (let i = D.scans.length - 1; i >= 0; i--) { D.scans[i].t -= dt; if (D.scans[i].t <= 0) D.scans.splice(i, 1); }
  for (let i = D.ft.length - 1; i >= 0; i--) { D.ft[i].t -= dt; if (D.ft[i].t <= 0) D.ft.splice(i, 1); }
  for (let i = D.fx.length - 1; i >= 0; i--) { const f = D.fx[i]; f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 60 * dt; f.t -= dt; if (f.t <= 0) D.fx.splice(i, 1); }
  if (D.tut >= 0) tutCheck(dt);
  if (D.day >= YEAR_DAYS) endDig(false);
}
function updDog(g, dt) {
  if (g.found > 0) g.found -= dt;
  if (g.st === 'walk') { const v = 22 * dt; g.x += g.dir * v; g.next -= v; if (g.x < CO_W - 4 || g.x > WW - CO_W + 4) { if (!g.any && has('dog2')) toast('탐지견이 아무 신호 없이 지나갔어요 · 그 길 아래엔 배양액이 없어요'); return true; }
    if (g.next <= 0) { g.next = 24; g.st = 'sniff'; g.t = 0.9; SND.sniff(); } }
  else { g.t -= dt; if (g.t <= 0) { g.st = 'walk'; const c0 = Math.floor(g.x / TS), depth = Math.min(dogDepth(), limRow()); let hit = -1;
    for (let r = 0; r < depth && hit < 0; r++) for (let c = c0 - 1; c <= c0 + 1; c++) { if (c < 0 || c >= COLS) continue; const i = idx(c, r); if (PK[i] >= 0 && D.pockets[PK[i]].oil > 1) { hit = i; break; } }
    if (hit >= 0) { const p = D.pockets[PK[hit]]; KN[hit] |= 4; p.tiles.slice(0, 3).forEach(j => { if (Math.floor(j / COLS) < depth) KN[j] |= 4; }); g.found = 1.2; g.any = true; SND.bark(); if (D.tut === 0) tutNext(); } } }
  return false; }
function updMole(m, dt) {
  const v = 34 * dt;
  if (m.st === 'dig') { m.x += m.dx * v; m.y += m.dy * v; m.len += v; SND.dig();
    const c = Math.floor(m.x / TS), r = Math.floor((m.y - SURF) / TS), lim = limRow();
    if (m.x < 2 || m.x > WW - 2 || r >= Math.min(ROWS, lim) || m.len > m.max) { m.st = 'back'; return false; }
    if (r >= 0) { const i = idx(c, r); if (T[i] === 1) { KN[i] |= 2; m.st = 'back'; toast('두더지가 암반에 막혔어요'); return false; }
      reveal(m.x, m.y, 2.2, has('moleG'), true);
      for (let yy = r - 1; yy <= r + 1; yy++) for (let xx = c - 1; xx <= c + 1; xx++) { if (xx < 0 || yy < 0 || xx >= COLS || yy >= ROWS) continue; const j = idx(xx, yy); if (FO[j] >= 0) {
        if (has('moleF')) { m.fossil = FO[j]; FO[j] = -1; const f = D.fossils.find(q => q.c === xx && q.r === yy); if (f) f.got = true; m.st = 'back'; SND.link(); floatT(m.x, m.y - 10, FOSSILS[m.fossil].n + '!', '#ffe0a0'); return false; }
        else if (!m.toldF) { m.toldF = 1; toast('화석을 찾았어요! 캐려면 연구소의 [화석 발굴 두더지]가 필요해요'); } } } }
    if (m.path.length === 0 || Math.hypot(m.x - m.path[m.path.length - 1][0], m.y - m.path[m.path.length - 1][1]) > 4) m.path.push([m.x, m.y]); }
  else { const tg = m.path[m.path.length - 1]; if (!tg) return finishMole(m); const dx = tg[0] - m.x, dy = tg[1] - m.y, d = Math.hypot(dx, dy); if (d <= v * 2) { m.x = tg[0]; m.y = tg[1]; m.path.pop(); if (!m.path.length) return finishMole(m); } else { m.x += dx / d * v * 2; m.y += dy / d * v * 2; } }
  return false; }
function finishMole(m) { if (m.fossil != null) { CAMP.fos.push(m.fossil); D.fossilsFound.push(m.fossil); banner('화석 발굴!', FOSSILS[m.fossil].n + ' · 마을의 화석 전시관에 전시할 수 있어요'); SND.win(); } return true; }

// ---------- 수레 ----------
const qX = q => q.k === 'sell' ? coX(q.side) : q.o.x;
function updCart(c, dt) {
  c.cap = cartCap(); if (!c.q.length && c.auto) autoPlan(c);
  const q = c.q[0]; c.mv = 0; if (!q) return;
  if (q.o && !D.rigs.includes(q.o) && !D.tanks.includes(q.o)) { c.q.shift(); return; }
  const tx = qX(q), d = tx - c.x, v = cartSpd() * dt; if (Math.abs(d) > 1) { c.dir = Math.sign(d); c.x += Math.sign(d) * Math.min(v, Math.abs(d)); c.mv = 1; return; }
  const rate = 140 * dt;
  if (q.k === 'load') { const n = Math.min(rate, c.cap - c.load, q.o.store); if (n > 0) { c.load += n; q.o.store -= n; c.wait = 0; }
    const pumping = q.o.node != null && (q.o.pumping || D.segs.some(s => s.st === 'drill'));
    if (c.load >= c.cap - 0.01 || (q.o.store < 0.5 && (!pumping || (c.wait += dt) > (c.auto ? 3 : 8)))) { c.q.shift(); c.wait = 0; if (D.tut === 4 && c.load > 1) tutNext(); } }
  else if (q.k === 'drop') { const room = q.o.cap - q.o.store, n = Math.min(rate, c.load, room); if (n > 0) { c.load -= n; q.o.store += n; } if (c.load <= 0.01 || room <= 0.01) { if (room <= 0.01 && c.load > 0.01 && !c.auto) toast('저장고가 꽉 찼어요'); c.q.shift(); } }
  else if (q.k === 'sell') {
    if (D.contract >= 0 && q.side !== D.contract) { toast('독점 계약 때문에 ' + (D.contract ? '오른쪽' : '왼쪽') + ' 회사에만 팔 수 있어요'); c.q.shift(); return; }
    const co = D.cos[q.side], n = Math.min(rate, c.load); if (n > 0) { const pr = price(co), got = n * pr; c.load -= n; CAMP.money += got; D.earned += got; D.sold += n; c.sold += got; co.base = Math.max(priceBase() * 0.3, co.base - n * 0.00012 * priceBase()); }
    if (c.load <= 0.01) { c.load = 0; if (c.sold) { floatT(c.x, ROAD - 18, '+' + money(c.sold), '#ffe066'); SND.coin(); } c.sold = 0; c.q.shift(); if (D.tut === 5) tutNext(); } } }
function autoPlan(c) {
  const cap = c.cap, B = priceBase(), claimed = o => D.carts.filter(k => k !== c && k.q[0] && k.q[0].o === o).length;
  const sides = D.contract >= 0 ? [D.contract] : [0, 1], best = sides.reduce((a, s) => price(D.cos[s]) > price(D.cos[a]) ? s : a, sides[0]), bp = price(D.cos[best]);
  if (c.load < cap * 0.9) { let pickO = null, bs = 0;
    for (const o of D.rigs.concat(D.tanks)) { if (o.store < 3) continue; const avail = o.store - claimed(o) * cap; if (avail < cap * 0.3 && !(o.cap > 1000 && avail > 3)) continue;
      const tank = o.cap > 1000, sc = Math.min(avail, cap) / (1 + Math.abs(o.x - c.x) / 300) * (tank ? (bp > B * 0.95 ? 1.3 : 0.2) : 1); if (sc > bs) { bs = sc; pickO = o; } }
    if (pickO && (c.load < 1 || bs > cap * 0.4)) { c.q.push({k: 'load', o: pickO}); return; } }
  if (c.load > 0.5) { if (bp < B * 0.72) { const tk = D.tanks.find(k => k.store < k.cap - 10); if (tk) { c.q.push({k: 'drop', o: tk}); return; } } c.q.push({k: 'sell', side: best}); } }
function cmd(c, q) { if (c.auto) { c.auto = false; c.q = []; } c.q = [q]; SND.click();
  toast(q.k === 'sell' ? (q.side ? '오른쪽' : '왼쪽') + ' 회사로 팔러 가요' : q.k === 'drop' ? '저장고에 부으러 가요' : '실으러 가요'); }
function cmdTo(c, hit) { if (hit.rig) cmd(c, {k: 'load', o: hit.rig}); else if (hit.tank) cmd(c, c.load > 0.5 ? {k: 'drop', o: hit.tank} : {k: 'load', o: hit.tank}); else if (hit.co != null) { if (c.load < 0.5) { toast('수레가 비어 있어요'); return; } cmd(c, {k: 'sell', side: hit.co}); } }

// ---------- 끝 ----------
function endDig(early) {
  if (D.over) return; D.over = true; D.paused = true; setMode(null); closeInfo();
  const drained = D.pockets.every(p => p.oil < 1) && D.oilInit > 0, left = D.rigs.reduce((a, r) => a + r.store, 0) + D.tanks.reduce((a, k) => a + k.store, 0) + D.carts.reduce((a, c) => a + c.load, 0);
  const bon = []; if (drained) bon.push(['모든 배양액 추출', 1000]); if (drained && left < 1) bon.push(['모든 배양액 판매', 1000]); if (early && D.day < 330 && drained) bon.push(['12월 전 조기 종료', 1000]);
  if (D.gasInit > 0 && D.pockets.every(p => p.gas < 1) && D.gasToCo >= D.gasInit * 0.5) bon.push(['바이오가스 모두 활용', 1000]);
  const bsum = bon.reduce((a, b) => a + b[1], 0); CAMP.money += bsum;
  const res = {revenue: D.earned, spent: D.spent, fines: D.fines, bonus: bon, bsum, contract: D.contractCash, left, fossils: D.fossilsFound.slice(), oilInit: D.oilInit, oilLeft: D.pockets.reduce((a, p) => a + p.oil, 0)};
  D.on = false; afterDig(res); }
