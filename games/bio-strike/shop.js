/* 바이오 스트라이크 보급소: 코인 · 총 개조 · 장비 · 수치 계산과 검사 · 3D 미리보기
   SET.coin 코인, SET.own 산 것(['m:파츠', 'g:장비']), SET.kit {총: {자리: 파츠}}, SET.gear {대원: {자리: 장비}} */
'use strict';
/* ---------- 저장 값: 옛 저장에 새 칸만 더함 ---------- */
(() => {
  const D = { coin: 400, own: [], kit: {}, gear: {}, bodycam: true, volS: 1, volV: 1, volA: .8, subs: true, voice: true, adsT: false,
    v3: { cleared: 0, stars: {}, surv: { wave: 0, score: 0 }, mp: { k: 0, d: 0, wins: 0, games: 0 } } };
  const old = SET.v3 == null && (SET.cleared || SET.surv && SET.surv.wave || SET.mp && SET.mp.games);
  for (const k in D) if (SET[k] == null || typeof SET[k] !== typeof D[k] || Array.isArray(D[k]) !== Array.isArray(SET[k])) SET[k] = D[k];
  for (const k in D.v3) if (SET.v3[k] == null) SET.v3[k] = D.v3[k];
  if (!isFinite(SET.coin) || SET.coin < 0) SET.coin = 0;
  if (old) { SET.coin += 100 * (SET.cleared || 0) + 200; SET.oldRec = { cleared: SET.cleared || 0, surv: Object.assign({}, SET.surv), mp: Object.assign({}, SET.mp) }; }   // 예전 기록은 따로 보관
  if (!CHARS[SET.ch]) SET.ch = 'tcell'; store.save();
})();

/* ---------- 파츠·장비 목록 ---------- */
const SLOT_KO = { optic: '조준기', muzzle: '총구', barrel: '총열', grip: '앞 손잡이', mag: '탄창', stock: '개머리판', laser: '옆 장치', camo: '겉칠' };
const GSLOT_KO = { helmet: '헬멧', vest: '방탄조끼', pack: '배낭', pads: '보호대', patch: '부대 표식', camo: '전투복 무늬' };
const SHOP = (() => {
  const G3 = ['rifle', 'smg', 'shotgun', 'sniper'], G2 = ['rifle', 'smg'];
  // F 의 mods.js, E 의 men/gear.js 가 오기 전까지 쓰는 목록
  const M0 = { slots: Object.keys(SLOT_KO), list: [
    { id: 'red_dot', slot: 'optic', name: '점 조준경', cost: 300, fit: G2.concat('shotgun'), d: { ads: .7, adsSpd: .96 }, desc: '빨간 점으로 빠르게 겨눈다. 조준했을 때 탄이 더 모인다.' },
    { id: 'scope3', slot: 'optic', name: '3배율 조준경', cost: 550, fit: ['rifle'], d: { zoom: 1.9, ads: .5, adsSpd: .82 }, desc: '먼 곳이 크게 보인다. 대신 조준하는 데 시간이 더 걸린다.' },
    { id: 'comp', slot: 'muzzle', name: '반동 보정기', cost: 350, fit: G2, d: { recoil: .78, range: .94 }, desc: '가스를 위로 내뿜어 총구가 덜 튄다. 사거리는 조금 줄어든다.' },
    { id: 'supp', slot: 'muzzle', name: '소음기', cost: 450, fit: G2.concat('sniper'), d: { recoil: .9, dmg: .95, range: .95 }, desc: '총소리와 불꽃을 줄인다. 탄의 힘이 조금 약해진다.' },
    { id: 'long_bar', slot: 'barrel', name: '긴 총열', cost: 500, fit: G3, d: { range: 1.2, falloff: 1.25, move: .96, adsSpd: .93 }, desc: '먼 거리에서도 힘이 유지된다. 길어진 만큼 움직임이 느려진다.' },
    { id: 'vgrip', slot: 'grip', name: '수직 손잡이', cost: 300, fit: G2.concat('shotgun'), d: { recoil: .86, adsSpd: .95 }, desc: '총을 단단히 잡아 반동을 줄인다. 조준은 조금 느려진다.' },
    { id: 'mag_ext', slot: 'mag', name: '확장 탄창', cost: 450, fit: G3, d: { mag: 1.33, reload: 1.12, move: .98 }, desc: '탄을 더 많이 넣는다. 무거워서 장전이 조금 느려진다.' },
    { id: 'stock_lt', slot: 'stock', name: '가벼운 개머리판', cost: 350, fit: G3, d: { adsSpd: 1.15, move: 1.03, recoil: 1.1 }, desc: '빨리 겨누고 빨리 움직인다. 반동은 조금 커진다.' },
    { id: 'laser_g', slot: 'laser', name: '녹색 레이저', cost: 300, fit: G3, d: { spread: .75 }, desc: '조준하지 않고 쏠 때 탄이 더 모인다.' },
    { id: 'camo_gray', slot: 'camo', name: '도시 회색', cost: 150, d: {}, desc: '총의 색만 바뀐다. 성능은 그대로다.' }
  ] };
  M0.apply = (W, kit) => applyD(W, kit, M0.list); M0.default = {};
  const E0 = [
    { id: 'helm_light', slot: 'helmet', name: '경량 헬멧', cost: 250, d: { head: .92 }, desc: '머리에 맞았을 때 받는 피해를 줄인다.' },
    { id: 'helm_heavy', slot: 'helmet', name: '강화 헬멧', cost: 500, d: { head: .8, spd: .98 }, desc: '머리를 더 단단히 지킨다. 조금 무겁다.' },
    { id: 'vest_plate', slot: 'vest', name: '방탄판 조끼', cost: 600, d: { hp: 20, spd: .96 }, desc: '체력이 늘어난다. 무거워서 이동이 느려진다.' },
    { id: 'pack_ammo', slot: 'pack', name: '탄약 배낭', cost: 450, d: { reload: .92, spd: .99 }, desc: '탄창을 꺼내기 쉽게 정리해 장전이 빨라진다.' },
    { id: 'pads_knee', slot: 'pads', name: '무릎 보호대', cost: 250, d: { slide: 1.15 }, desc: '미끄러지는 거리가 늘어난다.' },
    { id: 'patch_t', slot: 'patch', name: 'T세포 표식', cost: 80, d: {}, desc: '팔에 붙이는 부대 표식. 모양만 바뀐다.' },
    { id: 'camo_gray', slot: 'camo', name: '회색 도시 무늬', cost: 150, d: {}, desc: '전투복 색이 바뀐다. 성능은 그대로다.' }
  ];
  const mods = () => { const m = typeof MODS !== 'undefined' && MODS && Array.isArray(MODS.list) ? MODS : M0; return m; };
  const gears = () => Array.isArray(window.BSGearList) && window.BSGearList.length ? window.BSGearList : E0;
  const mod = id => mods().list.find(m => m.id === id), gear = id => gears().find(g => g.id === id);
  const fits = (m, w) => !m.fit || m.fit.includes(w);
  const INT = { mag: 1, pellets: 1 };
  function applyD(W, kit, list) {
    const o = Object.assign({}, W);
    for (const s in kit || {}) { const m = list.find(x => x.id === kit[s]); if (m) for (const k in m.d) { const v = m.d[k], b = o[k] == null ? 1 : o[k]; o[k] = typeof v === 'object' ? v.add == null ? v.set : b + v.add : b * v; if (INT[k]) o[k] = Math.max(1, Math.round(o[k])); } }
    return o;
  }
  // 맞지 않는 파츠·없는 파츠·자리가 틀린 파츠를 걸러 냄 (온라인에서 방장이 씀). bad = 걸러 낸 수
  function cleanKits(k) {
    const o = {}; let bad = 0; if (!k || typeof k !== 'object' || Array.isArray(k)) return { kit: o, bad: k ? 1 : 0 };
    for (const w of Object.keys(k).slice(0, 12)) { if (!WBASE[w] || !k[w] || typeof k[w] !== 'object') { bad++; continue; } for (const s of Object.keys(k[w]).slice(0, 12)) { const m = mod(k[w][s]); if (!m || m.slot !== s || !fits(m, w)) { bad++; continue; } (o[w] || (o[w] = {}))[s] = m.id; } }
    return { kit: o, bad };
  }
  function cleanGear(g) {
    const o = {}; let bad = 0; if (!g || typeof g !== 'object' || Array.isArray(g)) return { gear: o, bad: g ? 1 : 0 };
    for (const s of Object.keys(g).slice(0, 12)) { const e = gear(g[s]); if (!e || e.slot !== s) { bad++; continue; } o[s] = e.id; }
    return { gear: o, bad };
  }
  const free = (t, id) => { const m = t === 'm' ? mod(id) : gear(id); return !!m && !m.cost; }, owns = (t, id) => free(t, id) || SET.own.includes(t + ':' + id);
  const mine = (o, t) => { const r = {}; for (const s in o) if (owns(t, o[s])) r[s] = o[s]; return r; };
  const kitOf = w => { const c = cleanKits({ [w]: SET.kit[w] || {} }).kit[w] || {}; return mine(c, 'm'); };
  const kits = () => { const o = {}; for (const w of WEAPON_IDS) { const k = kitOf(w); if (Object.keys(k).length) o[w] = k; } return o; };
  const gearOf = ch => mine(cleanGear(SET.gear[ch]).gear, 'g');
  const gun = (w, kit) => mods().apply(WBASE[w], kit || {}, w), stdOf = w => (mods().default || {})[w] || {};
  function soldier(ch, g) {
    const C = Object.assign({}, CHARS[ch] || CHARS.tcell); C.headRes = 1;
    for (const s in g || {}) { const e = gear(g[s]); if (!e) continue; for (const k in e.d || {}) { const v = e.d[k]; if (k === 'hp') C.hp += v; else if (k === 'head') C.headRes *= v; else C[k] = (C[k] || 1) * v; } }
    C.hp = Math.round(C.hp); return C;
  }
  // 판을 시작할 때: 내 총의 수치를 바꿔 넣고, 내 대원에게 장비를 입힘
  function equip(p) {
    for (const w of WEAPON_IDS) { const e = gun(w, kitOf(w)), W = WEAPONS[w]; for (const k in W) if (!(k in e)) delete W[k]; Object.assign(W, e); }
    if (!p) return; const C = soldier(p.ch, gearOf(p.ch)), k = p.maxHp ? p.hp / p.maxHp : 1; p.C = C; p.maxHp = C.hp; p.hp = Math.max(1, Math.round(C.hp * k)); p.spd = 7 * C.spd; for (const w of WEAPON_IDS) p.ammo[w] = Math.min(p.ammo[w] == null ? 1e9 : p.fresh === false ? p.ammo[w] : 1e9, WEAPONS[w].mag); p.fresh = false; p.kits = kits(); p.gear = gearOf(p.ch);
  }
  const resetGuns = () => { for (const w of WEAPON_IDS) { for (const k in WEAPONS[w]) if (!(k in WBASE[w])) delete WEAPONS[w][k]; Object.assign(WEAPONS[w], WBASE[w]); } };

  /* ---------- 코인 ---------- */
  const pay = { kill: 6, netKill: 10, win: 40, netWin: 80, clear: 150, first: 350, star: 40 };
  // 판이 끝났을 때 번 코인. why = [[이름, 코인] …]
  function earn(why) { why = why.filter(w => w[1] > 0).map(([a, b]) => [a, Math.round(b)]); const n = why.reduce((a, w) => a + w[1], 0); if (n > 0) { SET.coin += n; store.save(); coinUi(); } return { n, why }; }
  const scoreCoin = (sc, k) => Math.min(900, sc / 45 * (k || 1));
  const coinUi = () => $$('.coinV').forEach(e => e.textContent = SET.coin.toLocaleString());

  /* ---------- 막대로 보여 줄 수치 (0~1) ---------- */
  const c1 = v => clamp(v, .03, 1);
  const gunBars = W => { const fl = !!W.flame; return [
    ['피해량', c1(W.dmg * W.pellets / 125)], ['연사력', c1(Math.pow(.062 / W.rate, .6))], ['조준 정확도', c1(1 - (W.ads || 0) * 14)], ['그냥 쏠 때', c1(1 - W.spread * 11)],
    ['반동 제어', c1(1 - W.recoil * 9)], ['사거리', c1(Math.pow(W.range / 260, .6))], ['장탄수', c1(fl ? W.mag / 120 : W.mag / (W.pellets > 1 || W.scope || W.proj ? 12 : 90))], ['확대', c1(W.zoom / 5.6)], ['장전 속도', c1(1.1 / W.reload)], ['조준 속도', c1((W.adsSpd || 1) * .62)], ['기동성', c1((W.move || 1) * 4 - 3.3)] ]; };
  const manBars = C => [['체력', c1(C.hp / 190)], ['이동 속도', c1(C.spd * 2 - 1.35)], ['장전 속도', c1(.62 / (C.reload || 1))], ['폭발 방어', c1(1.35 - (C.blast || 1))], ['머리 방어', c1(1.3 - (C.headRes || 1))], ['수류탄 준비', c1(.55 / (C.gren || 1))], ['근접 피해', c1((C.melee || 1) * .5)], ['미끄러짐', c1((C.slide || 1) * .6)]];
  const bars = (A, B) => '<div class="sbars">' + A.map(([n, a], i) => { const b = B ? B[i][1] : a, d = b - a, lo = Math.min(a, b) * 100, hi = Math.max(a, b) * 100; return `<div class="sb ${Math.abs(d) > .004 ? 'chg' : ''}"><span>${n}</span><div class="bar"><i style="width:${lo.toFixed(1)}%"></i>${Math.abs(d) > .004 ? `<u class="${d > 0 ? 'up' : 'dn'}" style="left:${lo.toFixed(1)}%;width:${(hi - lo).toFixed(1)}%"></u>` : ''}</div><em class="${Math.abs(d) < .004 ? '' : d > 0 ? 'up' : 'dn'}">${Math.abs(d) < .004 ? '' : (d > 0 ? '+' : '−') + Math.max(1, Math.round(Math.abs(d) * 100))}</em></div>`; }).join('') + (B && !A.some((a, i) => Math.abs(a[1] - B[i][1]) > .004) ? '<p class="no">바뀌는 수치가 없다.</p>' : '') + '</div>';
  return { stdOf, mods, gears, mod, gear, fits, cleanKits, cleanGear, owns, kitOf, kits, gearOf, gun, soldier, equip, resetGuns, pay, earn, scoreCoin, coinUi, gunBars, manBars, bars };
})();

// 대원 모델. 장비를 입힐 수 있는 새 모델(men/gear.js)이 있을 때만 장비를 넘김 (옛 모델은 둘째 값이 크기였음)
const manModel = (id, gear) => Array.isArray(window.BSGearList) ? BSRig.human(id, gear || {}) : BSRig.human(id);

/* ===================== 3D 미리보기 (도감·보급소가 함께 쓰는 화면 하나) ===================== */
const PV = (() => {
  let R = null, S, cam3, cv, cur = null, yaw = 0, pit = 0, auto = true, drag = null, last = 0, tk = 0, zoom = 1, host = null, W = 0, H = 0;
  function init() {
    if (R) return; cv = document.createElement('canvas'); cv.id = 'pvCv'; R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); R.setPixelRatio(Math.min(SET.q === 'low' ? 1 : 2, devicePixelRatio || 1));
    if ('outputColorSpace' in R) { R.outputColorSpace = 'srgb'; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05; }
    S = new THREE.Scene(); cam3 = new THREE.PerspectiveCamera(28, 1, .03, 60); const pbr = +THREE.REVISION > 150;
    const L = (c, i, x, y, z) => { const l = new THREE.DirectionalLight(c, i * (pbr ? 2.6 : 1)); l.position.set(x, y, z); S.add(l); }; S.add(new THREE.HemisphereLight('#cfd6da', '#3a3732', pbr ? 1.1 : .55)); L('#fff4e2', .75, 2.5, 3, 2.5); L('#a9bccb', .45, -3, 1.5, -2); L('#ffffff', .2, 0, .4, 4);
    try {   // 금속이 까맣게 보이지 않도록 작은 촬영장을 만들어 비춤
      const E = new THREE.Scene(), b = (c, k, w, h, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); E.add(m); }; E.background = new THREE.Color('#15181a'); b('#ffffff', 5, 4, 2, 0, 5, 0); b('#dfe8ee', 2.4, 1.2, 5, -5, 1, 1); b('#ffe9cc', 2.2, 1.2, 5, 5, 1, 2); b('#8a8f92', .5, 12, 12, 0, -5, 0); const P = new THREE.PMREMGenerator(R); S.environment = P.fromScene(E, .03).texture; if ('environmentIntensity' in S) S.environmentIntensity = .75;
    } catch (e) { console.warn(e); }
    const pt = e => [e.clientX, e.clientY]; cv.addEventListener('pointerdown', e => { drag = pt(e); auto = false; cv.setPointerCapture(e.pointerId); }); cv.addEventListener('pointermove', e => { if (!drag) return; const q = pt(e); yaw += (q[0] - drag[0]) * .009; pit = clamp(pit + (q[1] - drag[1]) * .006, -.7, .7); drag = q; }); const up = () => { drag = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('wheel', e => { zoom = clamp(zoom * (e.deltaY > 0 ? 1.08 : .93), .55, 1.4); }, { passive: true });
    requestAnimationFrame(loop);
  }
  function put(el) { init(); host = el; if (cv.parentNode !== el) el.prepend(cv); }
  function clear() { if (!cur) return; S.remove(cur.q); if (cur.X && cur.X.dispose) cur.X.dispose(); cur = null; }
  // o = {root, X(치울 것), h(가운데 높이), size(보일 크기), run(dt), yaw, tilt, turn(스스로 돌기)}
  function show(o) { clear(); const q = new THREE.Group(), p = new THREE.Group(); p.add(o.root); q.add(p); S.add(q); cur = Object.assign(o, { q, p }); if (!o.keep) { yaw = o.yaw || 0; pit = o.tilt || 0; auto = true; zoom = 1; } }
  function loop(t) {
    requestAnimationFrame(loop); const dt = Math.min(.05, (t - last) / 1000 || .016); last = t; if (!cur || !host || !host.isConnected || !host.offsetParent && getComputedStyle(host).position !== 'fixed') return; const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
    if (w !== W || h !== H) { W = w; H = h; R.setSize(w, h, false); cam3.aspect = w / h; if (cur) cur.sh = null; cam3.updateProjectionMatrix(); }
    const c = cur; if (auto && c.turn) yaw += dt * c.turn; else if (auto && c.sway) yaw = (c.yaw || 0) + Math.sin(t / 1900) * c.sway; c.run && c.run(dt); c.q.rotation.set(pit, yaw, 0, 'XYZ'); const s = c.size * zoom, f = Math.tan(cam3.fov * Math.PI / 360), d = Math.max(s / 2 / f, (c.wide || s) * zoom / 2 / f / cam3.aspect) + (c.deep || s * .3); const sh = host.id === 'shopPv' && w > 480 ? Math.min(.11, 90 / w) : 0; cam3.position.set(0, 0, d * (1 + sh)); cam3.lookAt(0, 0, 0); if (c.sh !== sh) { c.sh = sh; if (sh) cam3.setViewOffset(1, 1, -sh, 0, 1, 1); else cam3.clearViewOffset(); cam3.updateProjectionMatrix(); } c.p.position.y = -(c.h || 0); R.render(S, cam3);
  }
  const fail = e => { console.warn('미리보기', e); };
  /* 총: 가운데를 맞추고 옆모습으로 */
  function gun(el, id, kit, keep) {
    put(el); const t = ++tk, go = () => { if (t !== tk) return; try { const g = BSTools.get(id, 'vm', kit || {}), c = new THREE.Group(), bb = new THREE.Box3().setFromObject(g), m = bb.getCenter(new THREE.Vector3()), s = bb.getSize(new THREE.Vector3()); g.position.sub(m); c.add(g); const L = Math.max(s.z, .2); show({ root: c, size: Math.max(s.y * 1.35, L * .42), wide: L * 1.16, deep: s.x, yaw: Math.PI / 2 + .35, tilt: .12, sway: .5, keep }); } catch (e) { fail(e); } };
    go(); if (BSTools.load) Promise.resolve(BSTools.load(id)).then(go).catch(fail);
  }
  function man(el, id, g, keep, gunId) {
    put(el); const t = ++tk; loadModel(id).then(() => { if (t !== tk) return; const X = manModel(id, g), gi = gunId || ['rifle', 'smg', 'shotgun', 'smg', 'rifle', 'rifle'][CHAR_IDS.indexOf(id)]; setHumanWeapon(X, gi, SHOP.kitOf(gi)); let n = 3; show({ root: X.root, X, h: .95, size: 2.15, wide: 1.3, yaw: .3, sway: .55, keep, run: dt => { n -= dt; if (n < 0) { n = 7; X.play('reload', 1.8); } X.update(dt, { pitch: 0, ground: true }); } }); }).catch(fail);
  }
  function mon(el, id) {
    put(el); const t = ++tk, d = MON[id], acts = d.boss ? ['roar', 'throw'] : d.slam ? ['slam', 'roar'] : d.burst ? ['burst'] : d.ranged ? ['throw'] : ['bite', 'roar']; loadModel(id).then(() => { if (t !== tk) return; const X = BSGerm.make(id), h = X.h * (X.sc && d.boss ? 1 : 1); let q = 1.6, n = 0; show({ root: X.root, X, h: h * .5, size: h * 1.3, wide: h * 1.05, yaw: .25, sway: .7, run: dt => { q -= dt; if (q < 0) { q = 3.6; X.play(acts[n++ % acts.length], 1.1); } X.update(dt, { ground: !d.fly, grow: 1 }); } }); }).catch(fail);
  }
  return { gun, man, mon, clear, get canvas() { return cv; }, get cur() { return cur; }, render() { if (R) R.render(S, cam3); } };
})();

/* ===================== 보급소 화면 ===================== */
const SH = { tab: 'gun', gun: 'rifle', slot: 'optic', gslot: 'helmet', pick: null, back: 'title' };
function openShop(back) { SH.back = back || 'title'; SH.gun = G.player && G.player.cur || SH.gun; SH.pick = null; showScreen('shop'); renderShop(); }
function renderShop(keep) {
  const g = SH.tab === 'gun', el = $('#shopBody'); SHOP.coinUi(); chipRow($('#shopTabs'), [['gun', '총 개조'], ['man', '장비']], SH.tab, v => { SH.tab = v; SH.pick = null; renderShop(); });
  const list = g ? SHOP.mods().list : SHOP.gears(), slots = g ? (SHOP.mods().slots || Object.keys(SLOT_KO)).filter(s => list.some(m => m.slot === s && SHOP.fits(m, SH.gun))) : Object.keys(GSLOT_KO).filter(s => list.some(e => e.slot === s)), KO = g ? SLOT_KO : GSLOT_KO, t = g ? 'm' : 'g';
  if (g && !slots.includes(SH.slot)) SH.slot = slots[0]; const slot = g ? SH.slot : SH.gslot, on = g ? SHOP.kitOf(SH.gun) : SHOP.gearOf(SET.ch), find = g ? SHOP.mod : SHOP.gear;
  const items = list.filter(m => m.slot === slot && (!g || SHOP.fits(m, SH.gun))), std = g ? SHOP.stdOf(SH.gun) : {}, cur = on[slot] || std[slot], noBase = !items.some(m => m.id === std[slot]), sel = SH.pick === '' ? null : items.find(m => m.id === SH.pick) || items.find(m => m.id === cur) || null, isOn = sel ? cur === sel.id : !cur;
  $('#shopWho').innerHTML = (g ? WEAPON_IDS : CHAR_IDS).map(id => `<button class="who ${id === (g ? SH.gun : SET.ch) ? 'on' : ''}" data-id="${id}">${pic(id)}<span>${g ? WEAPONS[id].name : CHARS[id].name}</span></button>`).join('');
  $$('#shopWho .who').forEach(b => b.onclick = () => { SFX.play('ui'); SH.pick = null; if (g) SH.gun = b.dataset.id; else { SET.ch = b.dataset.id; store.save(); if (G.mode === 'menu') { buildMenuProps(); refreshTitle(); NET.profile(); } } renderShop(); });
  $('#shopSlots').innerHTML = slots.map(s => { const m = on[s] && find(on[s]), d = std[s] && find(std[s]), nd = m && m !== d; return `<button class="slot ${s === slot ? 'on' : ''} ${nd ? 'has' : ''}" data-s="${s}"><i class="sic">${slotIcon(s, g)}</i><span><b>${m ? m.name : d ? d.name : '기본'}</b><small>${KO[s]}</small></span></button>`; }).join('') || '<p class="hint">이 장비는 개조할 수 없다.</p>';
  $$('#shopSlots .slot').forEach(b => b.onclick = () => { SFX.play('ui'); SH[g ? 'slot' : 'gslot'] = b.dataset.s; SH.pick = null; renderShop(1); });
  const A = g ? SHOP.gunBars(SHOP.gun(SH.gun, on)) : SHOP.manBars(SHOP.soldier(SET.ch, on)), nk = Object.assign({}, on); if (sel) nk[slot] = sel.id; else delete nk[slot]; const B = g ? SHOP.gunBars(SHOP.gun(SH.gun, nk)) : SHOP.manBars(SHOP.soldier(SET.ch, nk));
  const own = sel && SHOP.owns(t, sel.id), can = sel && SET.coin >= sel.cost;
  $('#shopList').innerHTML = `<div class="ph">${KO[slot] || ''}</div>${noBase ? `<button class="part ${sel ? '' : 'sel'}" data-id=""><b>기본</b><small>처음 상태 그대로 쓴다.</small>${!on[slot] ? '<em>사용 중</em>' : ''}</button>` : ''}` + items.map(m => `<button class="part ${sel === m ? 'sel' : ''}" data-id="${m.id}"><b>${esc(m.name)}</b><small>${esc(m.desc || '')}</small><em>${cur === m.id ? '사용 중' : SHOP.owns(t, m.id) ? '보유' : `<i data-ic="coin"></i>${m.cost.toLocaleString()}`}</em></button>`).join('');
  $$('#shopList .part').forEach(b => b.onclick = () => { SFX.init(); SFX.play('ui'); SH.pick = b.dataset.id; renderShop(1); });
  $('#shopInfo').innerHTML = `<div class="nm">${g ? WEAPONS[SH.gun].name : CHARS[SET.ch].name}<small>${sel ? esc(sel.name) : '기본 ' + (KO[slot] || '')}</small></div>${SHOP.bars(A, B)}<button class="btn pri" id="shopDo" ${isOn || sel && !own && !can ? 'disabled' : ''}><span>${isOn ? '사용 중' : !sel ? '떼어 내기' : own ? '끼우기' : can ? `${sel.cost.toLocaleString()} 코인으로 사기` : `코인 ${(sel.cost - SET.coin).toLocaleString()} 부족`}</span></button>`;
  { const e = $('#shopList .sel'), b = innerHeight <= 480 && innerWidth > innerHeight ? $('#shopSide') : $('#shopList'), a = e && e.getBoundingClientRect(), r = b.getBoundingClientRect(), foot = b.id === 'shopSide' ? $('#shopInfo').offsetHeight || 110 : 0; if (a && (a.top < r.top + 30 || a.bottom > r.bottom - foot)) b.scrollTop += a.bottom > r.bottom - foot ? a.bottom - r.bottom + foot + 4 : a.top - r.top - 34; }
  $('#shopDo').onclick = () => {
    const o = g ? SET.kit : SET.gear, k = g ? SH.gun : SET.ch; if (!o[k] || typeof o[k] !== 'object') o[k] = {};
    if (sel && !own) { if (SET.coin < sel.cost) return; SET.coin -= sel.cost; SET.own.push(t + ':' + sel.id); SFX.play('pickup'); toast(`${sel.name}${josa(sel.name, "을", "를")} 샀다.`, 1600); } else SFX.play('swap');
    if (sel && sel.id !== std[slot]) o[k][slot] = sel.id; else delete o[k][slot]; store.save(); SH.pick = null; NET.profile(); renderShop(1); };
  const pv = $('#shopPv'); if (g) PV.gun(pv, SH.gun, nk, keep); else PV.man(pv, SET.ch, nk, keep);
}
const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1); return c >= 0xAC00 && c <= 0xD7A3 ? ((c - 0xAC00) % 28 ? a : b) : a; };
/* 자리 그림 (얇은 선) */
const SLOT_SVG = { optic: 'M4 9h16v5H4zM7 14v3M17 14v3M5 17h14M2 10v3M22 10v3', muzzle: 'M3 9h13v6H3zM16 10.5h5v3h-5M6 9v6M9 9v6M12 9v6', barrel: 'M2 10.5h20v3H2zM5 13.5v2h9v-2', grip: 'M4 6h16M8 6l1 13h5l1-13M9 11h6M9.5 15h5', mag: 'M8 3h8l-1 9c0 4-1 7-3 9l-5-1c2-3 2-6 1-9zM8.5 8h7', stock: 'M2 9h9l10-2v11h-4l-4-5H2z', laser: 'M3 9h9v6H3zM12 12h9M15 9l1 1M15 15l1-1M6 9v6', camo: 'M4 5h16v14H4zM4 10c4-3 6 3 9 0s4-2 7 0M4 15c3-2 5 2 8 0s5 1 8-1',
  helmet: 'M4 14a8 8 0 0 1 16 0v2h-5l-1-2H4zM6 16l2 4M17 16l-2 4', vest: 'M7 3l2 3h6l2-3 2 4v13H5V7zM5 12h14M9 12v4M15 12v4', pack: 'M6 7h12v14H6zM9 7V4h6v3M8 12h8v5H8', pads: 'M8 3h8v6a4 4 0 0 1-8 0zM8 21v-5h8v5M9 6h6', patch: 'M12 3l8 3v7c0 4-4 7-8 8-4-1-8-4-8-8V6zM9 11l2 2 4-4' };
const slotIcon = (s) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round"><path d="${SLOT_SVG[s] || SLOT_SVG.camo}"/></svg>`;
