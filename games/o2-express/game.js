/* O₂ 익스프레스 · 게임 본체: 상태 · 일감 · 내비 · 화면 · 조작 · 저장 · 랭킹 */
(function () {
  'use strict';
  const O2 = window.O2, W = O2.W, AU = O2.AU, TF = O2.TF, D = O2.DAY, HEM = O2.HEM, CR = O2.CR, CO = O2.CO, RADIO = O2.RADIO;
  const $ = id => document.getElementById(id);
  const GAME_ID = 'o2-express', SAVE_K = 'o2ExpressSave';
  const fmt = n => Math.round(n).toLocaleString('ko-KR');
  const clockTxt = m => { m = Math.floor(m); const h = Math.floor(m / 60) % 24, mm = m % 60; return (h < 10 ? '0' : '') + h + ':' + (mm < 10 ? '0' : '') + mm; };
  const durTxt = m => { m = Math.max(0, Math.round(m)); const h = Math.floor(m / 60); return (h ? h + '시간 ' : '') + (m % 60) + '분'; };
  const angDiff = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  const isTouch = () => document.documentElement.classList.contains('is-touch') || matchMedia('(pointer:coarse)').matches;

  /* ───────── 상태 ───────── */
  const G = window.O2G = {
    state: 'load', money: 3000, day: 1, time: D.start, job: null, trailers: [], boards: {}, tut: 0,
    stats: {days: 0, deliveries: 0, km: 0, bestNet: 0, earned: 0},
    ds: null, set: {auto: true, easy: true, sound: true, q: 'auto', mir: true}, over: false, endPending: 0,
    car: null, garage: null, events: [], sched: ['meal', 'run', 'meal', 'rest'], body: null,
  };
  const newCar = () => ({xp: 0, lv: 1, pts: 0, sk: {long: 0, heavy: 0, care: 0, urgent: 0, eco: 0}});
  const newGarage = () => ({trucks: [{model: 'ruby', tune: {eng: 0, mito: 0, armor: 0}, paint: 0xe8283e}], cur: 0});
  const newCo = () => ({name: '', drivers: [], hubs: [], loan: 0, pool: [], poolDay: 0, ach: {}, last: null});
  G.car = newCar(); G.garage = newGarage(); G.co = newCo();
  const newDay = () => ({earn: 0, exp: 0, jobs: 0, ontime: 0, km0: 0, fuel: 0, repair: 0, fines: 0, tickets: 0, tfine: 0, xp: 0});
  G.ds = newDay();

  /* ───────── 3D 준비 ───────── */
  const cv = $('cv');
  const renderer = new THREE.WebGLRenderer({canvas: cv, antialias: !/Android|iPhone|iPad/.test(navigator.userAgent), powerPreference: 'high-performance'});
  let q = 1; const basePR = Math.min(window.devicePixelRatio || 1, 1.5);
  renderer.setPixelRatio(basePR);
  const scene = new THREE.Scene(), FOG = new THREE.Color(0x3a0c1a);
  scene.background = FOG.clone(); scene.fog = new THREE.Fog(FOG.clone(), 45, 240);
  const camera = new THREE.PerspectiveCamera(62, 1, 0.3, 420);
  const hemi = new THREE.HemisphereLight(0xffe0e8, 0x501828, 1.0), amb = new THREE.AmbientLight(0xff9aa8, 0.25), sun = new THREE.DirectionalLight(0xfff0f0, 0.35);
  sun.position.set(0.3, 1, 0.2); scene.add(hemi, amb, sun);
  function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  addEventListener('resize', resize);

  W.build(scene);
  TF.init(scene, 90);
  const truck = new O2.Truck(); scene.add(truck.model);
  // 떠다니는 혈장 입자 (카메라 주변만)
  const PN = 420, pGeo = new THREE.BufferGeometry(), pPos = new Float32Array(PN * 3);
  for (let i = 0; i < PN; i++) { pPos[i * 3] = (Math.random() - 0.5) * 80; pPos[i * 3 + 1] = Math.random() * 11; pPos[i * 3 + 2] = (Math.random() - 0.5) * 80; }
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const parts = new THREE.Points(pGeo, new THREE.PointsMaterial({color: 0xffd0d8, size: 0.16, transparent: true, opacity: 0.55, depthWrite: false}));
  parts.frustumCulled = false; scene.add(parts);
  // 목적지 빛기둥 · 출구 화살표
  const pillarM = new THREE.MeshBasicMaterial({color: 0x5dffb0, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide});
  const pillars = [0, 1, 2].map(() => { const g = new THREE.Group(); const c = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 26, 24, 1, true), pillarM); c.position.y = 13; g.add(c);
    const r = new THREE.Mesh(new THREE.RingGeometry(3.2, 3.7, 32), new THREE.MeshBasicMaterial({color: 0x5dffb0, transparent: true, opacity: 0.8})); r.rotation.x = -Math.PI / 2; r.position.y = 0.06; g.add(r); g.visible = false; scene.add(g); return g; });
  const arrow = (() => { const s = new THREE.Shape(); s.moveTo(0, 3); s.lineTo(2.4, 0); s.lineTo(0.9, 0); s.lineTo(0.9, -3); s.lineTo(-0.9, -3); s.lineTo(-0.9, 0); s.lineTo(-2.4, 0); s.closePath();
    const m = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({color: 0x5dffb0, side: THREE.DoubleSide, transparent: true, opacity: 0.9})); m.visible = false; scene.add(m); return m; })();

  /* ───────── 저장 ───────── */
  function save() {
    if (G.state === 'title' || G.state === 'load') return;
    const t = truck, tr = G.job && G.job.trailer;
    const d = {v: 1, money: G.money, day: G.day, time: G.time, tut: G.tut, stats: G.stats, ds: G.ds, set: G.set, car: G.car, garage: G.garage, co: G.co,
      truck: {x: t.x, z: t.z, h: t.h, fuel: t.fuel, dmg: t.dmg, odo: t.odo, lights: t.lights},
      job: G.job ? Object.assign({}, G.job, {trailer: undefined}) : null,
      trailer: tr ? {Kx: tr.Kx, Kz: tr.Kz, Ax: tr.Ax, Az: tr.Az, attached: tr.attached, dmg: tr.dmg} : null};
    try { localStorage.setItem(SAVE_K, JSON.stringify(d)); } catch (e) { /* 저장 공간 없음 */ }
  }
  function load() { try { const d = JSON.parse(localStorage.getItem(SAVE_K) || 'null'); return d && d.v === 1 ? d : null; } catch (e) { return null; } }
  function applySave(d) {
    G.money = d.money; G.day = d.day; G.time = d.time; G.tut = d.tut || 0; Object.assign(G.stats, d.stats || {}); G.ds = Object.assign(newDay(), d.ds || {}); Object.assign(G.set, d.set || {});
    Object.assign(truck, {x: d.truck.x, z: d.truck.z, h: d.truck.h, fuel: d.truck.fuel, dmg: d.truck.dmg, odo: d.truck.odo || 0, lights: !!d.truck.lights});
    truck.auto = G.set.auto; truck.gear = 1; truck.v = 0;
    if (d.car) G.car = Object.assign(newCar(), d.car); if (d.garage) G.garage = d.garage; G.co = Object.assign(newCo(), d.co || {}); G.sched = CR.daySchedule(G.day * 7 + 3); refreshTruck();
    if (d.job && d.trailer) {
      const job = d.job, t = new O2.Trailer(job.cargo, job); Object.assign(t, {Kx: d.trailer.Kx, Kz: d.trailer.Kz, Ax: d.trailer.Ax, Az: d.trailer.Az, dmg: d.trailer.dmg});
      job.trailer = t; G.job = job; G.trailers = [t]; scene.add(t.model);
      if (d.trailer.attached) { t.attached = true; truck.trailer = t; }
      t.sync();
    }
  }
  function startNew() {
    const c = O2.CITY.lung; truck.x = c.x + 22; truck.z = c.z - 18; truck.h = Math.atan2(-1, 0.3); truck.fuel = 100; truck.dmg = 0; truck.v = 0; truck.trailer = null;
    G.money = 3000; G.day = 1; G.time = D.start; G.tut = 0; G.stats = {days: 0, deliveries: 0, km: 0, bestNet: 0, earned: 0}; G.ds = newDay(); G.job = null;
    G.trailers.forEach(t => scene.remove(t.model)); G.trailers = []; G.boards = {};
    G.car = newCar(); G.garage = newGarage(); G.co = newCo(); G.sched = CR.daySchedule(G.day * 7 + 3); clearEvents(); refreshTruck();
  }
  addEventListener('pagehide', save); document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });

  /* ───────── 일감 ───────── */
  function makeBoard(city) {
    const list = [], rr = Math.random;
    const kinds = Object.keys(O2.CARGO).filter(k => O2.CARGO[k].from.includes(city.id));
    const body = CR.bodyAt(G.sched, G.time), fav = kinds.filter(k => (body.more || []).includes(k));
    const n = kinds.length ? 5 + Math.floor(rr() * 3) : 0;
    for (let i = 0; i < n; i++) {
      const k = i < kinds.length ? kinds[i] : (fav.length && rr() < 0.5 ? fav[Math.floor(rr() * fav.length)] : kinds[Math.floor(rr() * kinds.length)]), C = O2.CARGO[k];
      const dests = C.to.filter(d => d !== city.id), to = dests[Math.floor(rr() * dests.length)];
      const rt = W.route(city.id, to), dist = rt.dist, w = Math.round(C.w[0] + rr() * (C.w[1] - C.w[0]));
      const urgent = rr() < 0.2, est = dist / 13 + 70;
      const bk = body.k(k, to), inf = G.events.some(e => e.k === 'infec' && e.city === O2.CITY[to]) ? 1.4 : 1;
      const tags = []; if (bk > 1) tags.push(body.icon + ' ' + body.name + ' +' + Math.round((bk - 1) * 100) + '%'); if (inf > 1) tags.push('🦠 감염 지원 +40%');
      const pay = Math.round((dist / 1000 * 420 * (1 + w / 25) * C.rate * (urgent ? 1.35 : 1) * bk * inf + 120) / 10) * 10;
      list.push({id: Date.now() % 100000 + '-' + i, cargo: k, from: city.id, to, w, dist, pay, urgent, tags, deadline: G.time + Math.round(est * (urgent ? 1.05 : 1.4) + (urgent ? 8 : 15)), made: G.time});
    }
    return list.sort((a, b) => b.pay - a.pay);
  }
  function board(city) { let b = G.boards[city.id]; if (!b || G.time - b.t > 120) b = G.boards[city.id] = {t: G.time, list: makeBoard(city)}; return b.list; }
  function acceptJob(j) {
    const city = O2.CITY[j.from], bays = W.bays.filter(b => b.city === city);
    // 트럭과 가장 먼 짐칸에 트레일러를 둠 (트럭 위에 생기지 않게)
    const bay = bays.slice().sort((a, b) => Math.hypot(b.x - truck.x, b.z - truck.z) - Math.hypot(a.x - truck.x, a.z - truck.z))[0];
    const t = new O2.Trailer(j.cargo, j); t.placeAt(bay.x, bay.z, bay.h); scene.add(t.model);
    j.trailer = t; j.bay = bay.i; j.state = 'pickup'; j.taken = G.time; G.job = j; G.trailers = [t];
    G.boards[city.id].list = G.boards[city.id].list.filter(x => x !== j);
    AU.chime(); toast('일감을 받았어요! 짐칸 ' + (bay.i + 1) + '번의 트레일러로 가세요', 'good');
    if (G.tut === 0) G.tut = 1; save();
  }
  function couple() {
    const t = G.job.trailer; t.attached = true; truck.trailer = t; G.job.state = 'haul'; AU.clunk(); t.sync();
    toast(O2.CARGO[t.cargo].icon + ' ' + O2.CARGO[t.cargo].name + ' 트레일러 연결! → ' + O2.CITY[G.job.to].name, 'good');
    if (G.tut === 1) G.tut = 2; save();
  }
  function bestBay(city, t) {
    const [cx, cz, h] = t.center(); let best = null;
    for (const b of W.bays) if (b.city === city) {
      const d = Math.hypot(cx - b.x, cz - b.z), da = angDiff(h, b.h), dr = angDiff(h, b.h + Math.PI);
      const ok = G.set.easy ? (d < 5 && Math.min(da, dr) < 0.6) : (d < 2.2 && da < 0.3);
      const r = {b, d, da: G.set.easy ? Math.min(da, dr) : da, ok, perfect: d < 1.8 && da < 0.25};
      if (!best || d < best.d) best = r;
    }
    return best;
  }
  function deliver(bb) {
    const j = G.job, t = j.trailer, C = O2.CARGO[j.cargo];
    const late = Math.max(0, G.time - j.deadline), lateK = late > 0 ? Math.max(0.3, 1 - late / 120 * 0.7) : 1;
    const dmgK = Math.max(0.1, 1 - t.dmg / 100 * 0.9), bonus = bb.perfect ? 0.08 : 0;
    const skK = CR.payK(j, G.car.sk), base = Math.round(j.pay * skK), pay = Math.round(base * lateK * dmgK * (1 + bonus));
    const xp = Math.round((j.dist / 6 + j.w * 6) * (late ? 0.8 : 1.2) * (bb.perfect ? 1.15 : 1) * (j.urgent ? 1.2 : 1));
    G.money += pay; G.ds.earn += pay; G.ds.jobs++; if (!late) G.ds.ontime++;
    const st = G.stats; st.cargo = st.cargo || {}; st.cities = st.cities || {}; st.cargo[j.cargo] = 1; st.cities[j.to] = 1;
    if (bb.perfect) st.perfect = (st.perfect || 0) + 1; if (t.dmg < 0.5) st.clean = (st.clean || 0) + 1; if (G.time >= D.end) st.night = (st.night || 0) + 1;
    if (j.urgent) st.urgent = (st.urgent || 0) + 1; if (hasEv('clot')) st.clot = (st.clot || 0) + 1; setTimeout(checkAch, 1600);
    G.stats.deliveries++; G.stats.earned += pay; G.ds.xp += xp; setTimeout(() => gainXp(xp), 900);
    truck.trailer = null; scene.remove(t.model); G.trailers = []; G.job = null;
    AU.clunk(); setTimeout(() => AU.chime(), 250);
    toast('배송 완료! +' + fmt(pay) + HEM, 'gold');
    const lines = ['운임 ' + fmt(base) + HEM + (skK > 1 ? ' (기술 +' + Math.round((skK - 1) * 100) + '%)' : '')];
    if (late) lines.push('지연 ' + durTxt(late) + ' (-' + Math.round((1 - lateK) * 100) + '%)'); else lines.push('정시 도착 ✓');
    if (t.dmg > 1) lines.push('화물 손상 ' + Math.round(t.dmg) + '% (-' + Math.round((1 - dmgK) * 100) + '%)');
    if (bonus) lines.push('정밀 주차 보너스 +8%');
    setTimeout(() => toast(lines.join(' · '), late ? 'bad' : 'good', 4200), 400);
    if (G.tut <= 3) { G.tut = 4; G.tutT = 12; }
    save();
    if (G.time >= D.end) setTimeout(endDay, 2200);
  }
  function cancelJob() {
    const j = G.job; if (!j) return;
    const fee = j.state === 'haul' ? Math.round(j.pay * 0.2) : 0;
    G.money -= fee; G.ds.fines += fee; G.ds.exp += fee;
    if (j.trailer) scene.remove(j.trailer.model); truck.trailer = null; G.trailers = []; G.job = null;
    toast(fee ? '일감 취소 · 위약금 -' + fmt(fee) + HEM : '일감을 취소했어요', fee ? 'bad' : '');
    save();
  }

  /* ───────── 하루 ───────── */
  function endDay() {
    if (G.state === 'summary') return;
    if (G.job && G.job.state === 'haul') {   // 23시 강제 종료: 배송 실패
      const fee = Math.round(G.job.pay * 0.3); G.money -= fee; G.ds.fines += fee; G.ds.exp += fee;
      scene.remove(G.job.trailer.model); truck.trailer = null; G.trailers = []; G.job = null; toast('배송 실패 · 위약금 -' + fmt(fee) + HEM, 'bad');
    } else if (G.job) { scene.remove(G.job.trailer.model); truck.trailer = null; G.trailers = []; G.job = null; }
    const ds = G.ds, km = (truck.odo - ds.km0) / 1000, co = coDay();
    const net = ds.earn - ds.exp + co.net - co.interest;
    if (ds.jobs >= 3 && !ds.tickets) G.stats.cleanDays = (G.stats.cleanDays || 0) + 1;
    G.stats.days++; G.stats.km += km; G.stats.bestNet = Math.max(G.stats.bestNet || 0, net); setTimeout(checkAch, 400);
    G.state = 'summary'; truck.v = 0; AU.engine(0, 0, false);
    openModal(`<h2>🌙 ${G.day}일차 근무 결산</h2><p class="sub">수고했어요! 오늘 적혈구 운송 기록이에요.</p>
      <div class="kv"><span>배송</span><b>${ds.jobs}건 (정시 ${ds.ontime}건)</b><span>운송 수입</span><b>+${fmt(ds.earn)}${HEM}</b>
      <span>ATP 충전</span><b>-${fmt(ds.fuel)}${HEM}</b><span>정비·견인</span><b>-${fmt(ds.repair)}${HEM}</b><span>위약금 · 교통 위반 ${ds.tickets}건</span><b>-${fmt(ds.fines)}${HEM}</b><span>얻은 경험치</span><b>+${fmt(ds.xp)} XP</b>
      ${co.html}<span>달린 거리</span><b>${km.toFixed(1)}km</b><span class="tot">순수익</span><b class="tot">${net < 0 ? '-' : ''}${fmt(Math.abs(net))}${HEM}</b></div>
      <p class="sub">순수익으로 랭킹에 올릴 수 있어요. (근무일마다 한 번)</p>
      <button class="btn g w" id="mNext" type="button">☀️ ${G.day + 1}일차 출근하기</button>`);
    $('mNext').onclick = () => {
      G.day++; G.time = D.start; G.ds = newDay(); G.ds.km0 = truck.odo; G.over = false; G.boards = {}; G.sched = CR.daySchedule(G.day * 7 + 3); clearEvents(); G.body = null; closeModal(); G.state = 'play';
      banner(G.day + '일차 출근!', '08:00 · 퇴근 시간은 20:00이에요'); save();
    };
    setTimeout(() => { if (window.BioGoal) BioGoal.result(GAME_ID, Math.max(0, net), {text: G.day + '일차 · 순수익 ' + fmt(net) + HEM + ' · 배송 ' + ds.jobs + '건',
      rank: {v: BioGoal.key([[Math.max(0, net), 1e7, 1], [ds.jobs, 100, 1]]), f: {net: Math.max(0, net), jobs: ds.jobs, ontime: ds.ontime + '/' + ds.jobs, day: G.day}}}); }, 700);
    save();
  }

  /* ───────── 화면 조각 ───────── */
  function toast(msg, kind, ms) {
    const el = document.createElement('div'); el.className = 'toast ' + (kind || ''); el.textContent = msg; $('toasts').appendChild(el);
    setTimeout(() => el.remove(), ms || 2600); while ($('toasts').children.length > 4) $('toasts').firstChild.remove();
  }
  let banT = 0;
  function banner(t, s) { const b = $('banner'); b.querySelector('b').textContent = t; b.querySelector('span').textContent = s || ''; b.classList.add('on'); banT = 4.5; }
  function openModal(html) { $('mbox').innerHTML = html; $('modal').classList.remove('hidden'); AU.click(); }
  function closeModal() { $('modal').classList.add('hidden'); $('mbox').innerHTML = ''; }
  G.closeModal = closeModal;
  function modalPause(html, after) { if (G.state !== 'play') return false; G.state = 'modal'; openModal(html); G.afterModal = after; return true; }
  function resume() { closeModal(); if (G.state === 'modal') G.state = 'play'; }
  $('modal').addEventListener('click', e => { if (e.target.id === 'modal' && G.state === 'modal') resume(); });

  function showBoard(city) {
    const list = board(city), busy = !!G.job;
    const rows = list.map((j, i) => { const C = O2.CARGO[j.cargo], cc = '#' + new THREE.Color(C.col).getHexString();
      const miss = CR.needs(j).filter(k => !G.car.sk[k]), lockTxt = miss.map(k => { const S = CR.SKILLS.find(x => x.k === k); return S.icon + S.name; }).join(', ');
      return `<div class="jb${miss.length ? ' lock' : ''}"><div class="ic" style="background:${cc}33;color:${cc};border:2px solid ${cc}">${C.icon}</div>
      <div><div class="t">${C.name} ${j.w}t → ${O2.CITY[j.to].name} ${j.urgent ? '<span style="color:#ff8a9a">⚡급행</span>' : ''}</div>
      <div class="d">${(j.dist / 1000).toFixed(1)}km · 마감 ${clockTxt(j.deadline)} (${durTxt(j.deadline - G.time)} 남음)<br>${miss.length ? '<b style="color:#ff9aa8">🔒 기술 필요: ' + lockTxt + '</b>' : C.desc}${j.tags && j.tags.length ? '<br><b style="color:#5dffb0">' + j.tags.join(' · ') + '</b>' : ''}</div></div>
      <div class="p">${fmt(j.pay)}${HEM}<br><button class="btn m" data-i="${i}" type="button" ${busy || miss.length ? 'disabled' : ''}>${miss.length ? '잠김' : '수락'}</button></div></div>`; }).join('');
    modalPause(`<h2>📦 ${city.name} 화물 사무소</h2><p class="sub">${city.fact}${busy ? '<br><b style="color:#ff9aa8">진행 중인 일감이 있어요. 먼저 배송하거나 메뉴에서 취소하세요.</b>' : ''}</p>
      <p class="sub">Lv ${G.car.lv} · 잠긴 일감은 📈 경력·기술에서 기술을 배우면 열려요.</p><div class="jobs">${rows || '<p class="sub">지금은 이곳에서 출발하는 화물이 없어요. 다른 장기로 가 보세요.</p>'}</div><button class="btn w" id="mX" type="button">닫기</button>`);
    $('mX').onclick = resume;
    $('mbox').querySelectorAll('[data-i]').forEach(b => b.onclick = () => { acceptJob(list[+b.dataset.i]); resume(); });
  }
  function showAtp() {
    const need = 100 - truck.fuel, cost = Math.ceil(need * O2.PRICE.atp);
    modalPause(`<h2>⚡ ATP 충전소</h2><p class="sub">ATP는 적혈구 트럭의 연료예요. (실제 적혈구는 미토콘드리아가 없어 해당 과정으로만 ATP를 만들어요!)</p>
      <div class="kv"><span>지금 ATP</span><b>${Math.round(truck.fuel)}%</b><span>가득 채우기</span><b>${fmt(cost)}${HEM}</b><span>가진 돈</span><b>${fmt(G.money)}${HEM}</b></div>
      <button class="btn m w" id="mF" type="button" ${need < 1 ? 'disabled' : ''}>가득 충전</button><button class="btn w" id="mX" type="button">닫기</button>`);
    $('mX').onclick = resume;
    $('mF').onclick = () => {
      const afford = Math.max(0, Math.min(need, G.money / O2.PRICE.atp)); if (afford < 0.5) { toast('돈이 부족해요', 'bad'); return; }
      const c = Math.ceil(afford * O2.PRICE.atp); truck.fuel += afford; G.money -= c; G.ds.fuel += c; G.ds.exp += c; AU.pump(); toast('ATP 충전 -' + fmt(c) + HEM, 'good'); resume(); save();
    };
  }
  function showRepair() {
    const cost = Math.ceil(truck.dmg * O2.PRICE.repair);
    modalPause(`<h2>🔧 적혈구 정비소</h2><p class="sub">부딪혀서 상한 세포막을 고쳐요. 손상이 50%를 넘으면 힘이 약해져요.</p>
      <div class="kv"><span>트럭 손상</span><b>${Math.round(truck.dmg)}%</b><span>수리비</span><b>${fmt(cost)}${HEM}</b><span>가진 돈</span><b>${fmt(G.money)}${HEM}</b></div>
      <button class="btn m w" id="mF" type="button" ${truck.dmg < 1 ? 'disabled' : ''}>수리하기</button><button class="btn g w" id="mG" type="button">🚚 차고 · 트럭 매장 · 튜닝 · 도색</button><button class="btn w" id="mX" type="button">닫기</button>`);
    $('mX').onclick = resume; $('mG').onclick = () => { resume(); showGarage('mine'); };
    $('mF').onclick = () => {
      const fix = Math.min(truck.dmg, Math.max(0, G.money) / O2.PRICE.repair); if (fix < 0.5) { toast('돈이 부족해요', 'bad'); return; }
      const c = Math.ceil(fix * O2.PRICE.repair); truck.dmg -= fix; G.money -= c; G.ds.repair += c; G.ds.exp += c; AU.clunk(); toast('수리 완료 -' + fmt(c) + HEM, 'good'); resume(); save();
    };
  }
  function tow() {
    const fee = O2.PRICE.tow; let best = null, bd = 1e9;
    O2.CITIES.forEach(c => { if (!c.svc.includes('atp')) return; const d = Math.hypot(c.x - truck.x, c.z - truck.z); if (d < bd) { bd = d; best = c; } });
    const a = Math.atan2(truck.z - best.z, truck.x - best.x) || 0, rr = best.r * 0.72;
    truck.x = best.x + Math.cos(a) * rr; truck.z = best.z + Math.sin(a) * rr; truck.h = Math.atan2(-Math.sin(a), Math.cos(a)); truck.v = 0; truck.steer = 0;
    truck.fuel = Math.max(truck.fuel, 25);
    if (truck.trailer) { const t = truck.trailer, [hx, hz] = truck.hitch(), [fx, fz] = truck.f(); t.Kx = hx; t.Kz = hz; t.Ax = hx - fx * O2.TRAILER.L; t.Az = hz - fz * O2.TRAILER.L; t.sync(); }
    G.money -= fee; G.ds.repair += fee; G.ds.exp += fee; toast('🚑 응급 견인 → ' + best.name + ' · -' + fmt(fee) + HEM, 'bad'); save();
  }
  function showMenu() {
    const j = G.job;
    modalPause(`<h2>☰ 메뉴</h2><p class="sub">${G.day}일차 · ${clockTxt(G.time)} · 가진 돈 ${fmt(G.money)}${HEM} · 배송 누적 ${G.stats.deliveries}건</p>
      <button class="btn g w" id="mR" type="button">▶ 계속 운전</button>
      <button class="btn w" id="mK" type="button">📈 경력 · 기술 (Lv ${G.car.lv}${G.car.pts ? ' · 점수 ' + G.car.pts : ''})</button><button class="btn w" id="mC2" type="button">🏢 회사 · 기사 · 은행${G.co.name ? ' (' + G.co.name + ')' : ''}</button><button class="btn w" id="mA" type="button">🏆 업적 (${Object.keys(G.co.ach).length}/${CO.ACH.length})</button><button class="btn w" id="mS" type="button">⚙️ 설정</button><button class="btn w" id="mH" type="button">🎮 조작법</button>
      <button class="btn w" id="mT" type="button">🚑 응급 견인 (가까운 충전소로 · ${fmt(O2.PRICE.tow)}${HEM})</button>
      ${j ? `<button class="btn w" id="mC" type="button">❌ 지금 일감 취소 ${j.state === 'haul' ? '(위약금 ' + fmt(j.pay * 0.2) + HEM + ')' : '(무료)'}</button>` : ''}
      <button class="btn w" id="mE" type="button">🌙 오늘 근무 마치기 (결산)${j && j.state === 'haul' ? ' · 실은 화물은 위약금 ' + fmt(j.pay * 0.3) + HEM : ''}</button>
      <button class="btn w" id="mQ" type="button">🏠 허브로 나가기</button>`);
    $('mR').onclick = resume; $('mK').onclick = () => { resume(); showCareer(); }; $('mC2').onclick = () => { resume(); showCompany('home'); }; $('mA').onclick = () => { resume(); showAch(); }; $('mS').onclick = () => { resume(); showSettings(); }; $('mH').onclick = () => { resume(); showHelp(); };
    $('mT').onclick = () => { resume(); tow(); }; if (j) $('mC').onclick = () => { resume(); cancelJob(); };
    $('mE').onclick = () => { closeModal(); G.state = 'play'; endDay(); };
    $('mQ').onclick = () => { save(); location.href = '../index.html'; };
  }
  function showSettings() {
    const seg = (k, opts) => `<div class="seg">${opts.map(([v, l]) => `<button type="button" data-k="${k}" data-v="${v}" class="${String(G.set[k]) === String(v) ? 'on' : ''}">${l}</button>`).join('')}</div>`;
    modalPause(`<h2>⚙️ 설정</h2>
      <div class="opt"><span>변속기</span>${seg('auto', [['true', '자동'], ['false', '수동 (R/F)']])}</div>
      <div class="opt"><span>주차 난이도</span>${seg('easy', [['true', '쉬움'], ['false', '실제']])}</div>
      <div class="opt"><span>소리</span>${seg('sound', [['true', '켜기'], ['false', '끄기']])}</div>
      <div class="opt"><span>미러 (운전석 보기)</span>${seg('mir', [['true', '켜기'], ['false', '끄기']])}</div>
      <div class="opt"><span>화질</span>${seg('q', [['auto', '자동'], ['low', '낮음'], ['high', '높음']])}</div>
      <p class="sub" style="margin-top:10px">실제 주차: 트레일러를 짐칸에 뒤로(후진) 정확히 넣어야 해요. 쉬움: 앞뒤 상관없이 대충 넣어도 돼요.</p>
      <button class="btn w" id="mX" type="button">닫기</button>`);
    $('mX').onclick = resume;
    $('mbox').querySelectorAll('.seg button').forEach(b => b.onclick = () => {
      const k = b.dataset.k, v = b.dataset.v; G.set[k] = v === 'true' ? true : v === 'false' ? false : v;
      if (k === 'auto') { truck.auto = G.set.auto; if (truck.auto && truck.gear === 0) truck.gear = 1; }
      if (k === 'sound') { AU.setOn(G.set.sound); $('bSnd').textContent = G.set.sound ? '🔊' : '🔇'; }
      if (k === 'q') q = G.set.q === 'low' ? 0.6 : 1;
      b.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); save();
    });
  }
  function showHelp(fromTitle) {
    const html = `<h2>🎮 조작법</h2><div class="keys">
      <kbd>W / ↑</kbd><span>가속</span><kbd>S / ↓</kbd><span>브레이크 · 멈춘 뒤 길게 누르면 <b>후진</b></span><kbd>A D / ← →</kbd><span>핸들</span>
      <kbd>T</kbd><span>트레일러 연결 / 내려놓기</span><kbd>Enter</kbd><span>화물 사무소 · 충전소 · 정비소 열기</span>
      <kbd>Space</kbd><span>주차 브레이크</span><kbd>Q / E</kbd><span>왼쪽 / 오른쪽 깜빡이</span><kbd>X</kbd><span>비상등</span>
      <kbd>L</kbd><span>전조등</span><kbd>H</kbd><span>경적</span><kbd>C</kbd><span>크루즈 컨트롤 (지금 속도 유지)</span>
      <kbd>R / F</kbd><span>수동 변속: 기어 올리기 / 내리기 (설정에서 수동)</span>
      <kbd>V</kbd><span>카메라 (뒤 · 운전석 · 위)</span><kbd>마우스 끌기</kbd><span>둘러보기 · 휠 = 확대</span><kbd>K</kbd><span>경력·기술</span><kbd>J</kbd><span>회사·기사·은행</span><kbd>B</kbd><span>라디오 채널 바꾸기</span><kbd>M</kbd><span>전체 지도</span><kbd>Esc</kbd><span>메뉴</span></div>
      <p class="sub" style="margin-top:12px"><b>운송 규칙</b><br>· 혈관은 모두 <b>일방통행</b>이에요. 동맥은 심장에서 나가고, 정맥은 심장으로 돌아와요.<br>
      · 광장 입구 표지판: <b style="color:#5dffb0">초록 = 나가는 길</b>, <b style="color:#ff8a9a">빨강 = 진입 금지</b>.<br>
      · 산소는 폐에서만 실을 수 있어요. 조직에서 나온 이산화탄소는 폐로!<br>· 마감 시간을 넘기거나 부딪혀서 화물이 상하면 운임이 줄어요.<br>· 20시에 퇴근해 그날 순수익으로 랭킹에 올려요.</p>
      <button class="btn w" id="mX" type="button">닫기</button>`;
    if (fromTitle) { openModal(html); $('mX').onclick = closeModal; return; }
    modalPause(html); $('mX').onclick = resume;
  }
  function showMap() {
    if (!modalPause(`<h2>🗺️ 몸 속 지도</h2><p class="sub">빨강 = 동맥 · 보라 = 정맥 · 화살표 = 흐름 방향 · <span style="color:#5dffb0">초록 = 내 경로</span> · <span style="color:#7ab8ff">파랑 = 우리 회사 기사</span></p><canvas id="bigmap" width="900" height="1000"></canvas><button class="btn w" id="mX" type="button">닫기 (M)</button>`)) return;
    $('mX').onclick = resume; drawBigMap($('bigmap'));
  }

  /* ───────── 지도 그리기 ───────── */
  const LCOL = {art: '#ff4a5e', vein: '#9a6aff', pa: '#7a7aff', pv: '#ff6a7a', portal: '#d88ab0'};
  function drawBigMap(c) {
    const g = c.getContext('2d'), S = 0.33, ox = 450, oz = 525, P = (x, z) => [ox + x * S, oz + z * S];
    g.fillStyle = '#14040c'; g.fillRect(0, 0, c.width, c.height);
    W.lanes.forEach(L => { g.strokeStyle = LCOL[L.type]; g.lineWidth = 3.4; g.beginPath(); L.pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...P(p[0], p[1]))); g.stroke();
      for (let s = 60; s < L.len - 30; s += 120) { const a = W.lanePoint(L, s), [x, y] = P(a.x, a.z), an = Math.atan2(a.dz, a.dx); g.save(); g.translate(x, y); g.rotate(an); g.fillStyle = LCOL[L.type]; g.beginPath(); g.moveTo(6, 0); g.lineTo(-4, -4); g.lineTo(-4, 4); g.fill(); g.restore(); } });
    if (nav.route) { g.strokeStyle = '#5dffb0'; g.lineWidth = 7; g.globalAlpha = 0.7; nav.route.forEach(L => { g.beginPath(); L.pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...P(p[0], p[1]))); g.stroke(); }); g.globalAlpha = 1; }
    O2.CITIES.forEach(k => { const [x, y] = P(k.x, k.z); g.fillStyle = '#' + new THREE.Color(k.col).multiplyScalar(0.55).getHexString(); g.beginPath(); g.arc(x, y, k.r * S + 3, 0, 7); g.fill();
      g.strokeStyle = '#ffffff55'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#fff'; g.font = '900 17px "Noto Sans KR"'; g.textAlign = 'center'; g.fillText(k.name, x, y - k.r * S - 8);
      const ic = (k.svc.includes('cargo') ? '📦' : '') + (k.svc.includes('atp') ? '⚡' : '') + (k.svc.includes('repair') ? '🔧' : ''); g.font = '14px sans-serif'; g.fillText(ic, x, y + 5); });
    if (G.job) { const tgt = O2.CITY[G.job.state === 'pickup' ? G.job.from : G.job.to], [x, y] = P(tgt.x, tgt.z); g.strokeStyle = '#5dffb0'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, tgt.r * S + 9, 0, 7); g.stroke(); }
    G.co.drivers.forEach(d => { const q = driverPos(d); if (!q) return; const [x, y] = P(q.x, q.z); g.fillStyle = '#7ab8ff'; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = '700 12px "Noto Sans KR"'; g.fillText(d.name, x, y - 10); });
    const [px, py] = P(truck.x, truck.z); g.save(); g.translate(px, py); g.rotate(-truck.h + Math.PI); g.fillStyle = '#ffd45a'; g.strokeStyle = '#000'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -11); g.lineTo(8, 9); g.lineTo(-8, 9); g.closePath(); g.fill(); g.stroke(); g.restore();
  }
  const mm = $('mm'), mg = mm.getContext('2d');
  function drawMini() {
    const w = mm.width, R = 340, k = (w / 2) / R, a = truck.h + Math.PI, ca = Math.cos(a), sa = Math.sin(a);
    const S = (x, z) => { const dx = x - truck.x, dz = z - truck.z; return [w / 2 + (dx * ca - dz * sa) * k, w / 2 + (dx * sa + dz * ca) * k]; };
    mg.fillStyle = '#1a0610'; mg.fillRect(0, 0, w, w);
    O2.CITIES.forEach(c => { if (Math.hypot(c.x - truck.x, c.z - truck.z) > R + c.r) return; const [x, y] = S(c.x, c.z); mg.fillStyle = '#4a1a2a'; mg.beginPath(); mg.arc(x, y, c.r * k, 0, 7); mg.fill(); });
    const drawL = (L, col, lw) => { mg.strokeStyle = col; mg.lineWidth = lw; mg.beginPath(); let on = false;
      for (let i = 0; i < L.pts.length; i += 2) { const p = L.pts[i]; if (Math.abs(p[0] - truck.x) > R * 1.5 || Math.abs(p[1] - truck.z) > R * 1.5) { on = false; continue; } const [x, y] = S(p[0], p[1]); if (on) mg.lineTo(x, y); else mg.moveTo(x, y); on = true; } mg.stroke(); };
    W.lanes.forEach(L => drawL(L, LCOL[L.type], 9 * k * 1.3));
    if (nav.route) nav.route.forEach(L => drawL(L, '#5dffb0', 5 * k * 1.3 + 2));
    if (nav.loc && nav.loc.lane && nav.route) drawL(nav.loc.lane, '#5dffb0', 5 * k * 1.3 + 2);
    mg.fillStyle = '#fff'; mg.font = '700 22px "Noto Sans KR"'; mg.textAlign = 'center';
    O2.CITIES.forEach(c => { if (Math.hypot(c.x - truck.x, c.z - truck.z) > R) return; const [x, y] = S(c.x, c.z); mg.fillText(c.name, x, y + 7); });
    if (nav.tgt) { const [x, y] = S(nav.tgt.x, nav.tgt.z), cx = Math.max(14, Math.min(w - 14, x)), cy = Math.max(14, Math.min(w - 14, y)); mg.fillStyle = '#5dffb0'; mg.beginPath(); mg.arc(cx, cy, 10, 0, 7); mg.fill(); }
    G.co.drivers.forEach(d => { const q = driverPos(d); if (!q || Math.hypot(q.x - truck.x, q.z - truck.z) > R) return; const [x, y] = S(q.x, q.z); mg.fillStyle = '#7ab8ff'; mg.beginPath(); mg.arc(x, y, 8, 0, 7); mg.fill(); });
    mg.fillStyle = '#ffd45a'; mg.strokeStyle = '#000'; mg.lineWidth = 3; mg.beginPath(); mg.moveTo(w / 2, w / 2 - 16); mg.lineTo(w / 2 + 11, w / 2 + 12); mg.lineTo(w / 2 - 11, w / 2 + 12); mg.closePath(); mg.fill(); mg.stroke();
  }

  /* ───────── 내비 · 주변 상황 ───────── */
  const nav = {route: null, loc: {}, t: 0, tgt: null, lastLane: null, lastCity: null};
  function updateNav() {
    const loc = nav.loc = W.locate(truck.x, truck.z);
    const city = loc.city || null;
    if (city && city !== nav.lastCity) { banner(city.name, city.fact); if (G.job && G.job.state === 'haul' && city.id === G.job.to && G.tut === 2) G.tut = 3; }
    if (loc.lane && loc.lane !== nav.lastLane) { const L = loc.lane, rd = O2.ROAD[L.type]; if (!G.wrong) banner(L.name + ' · ' + rd.name + ' ' + limitOf(L) + 'km/h', rd.note + ' → ' + L.B.name); }
    nav.lastCity = city; nav.lastLane = loc.lane || null;
    const j = G.job; nav.route = null; nav.tgt = null; let txt = '일감을 받으면 길을 안내해요 · 📦 화물 사무소에서 Enter';
    if (j) {
      const tc = O2.CITY[j.state === 'pickup' ? j.from : j.to];
      if (j.state === 'pickup') { const t = j.trailer; nav.tgt = {x: t.Kx, z: t.Kz}; } else nav.tgt = {x: tc.x, z: tc.z};
      if (city === tc) { txt = j.state === 'pickup' ? '<b>빛기둥 짐칸 ' + (j.bay + 1) + '번</b>의 트레일러 앞에 트럭 뒤를 붙이고 T' : '<b>빛기둥 짐칸</b>에 트레일러를 세우고 T로 내려놓기'; nav.route = []; }
      else {
        const from = city ? city.id : loc.lane ? loc.lane.to : null;
        if (from) {
          const rt = W.route(from, tc.id); nav.route = rt.lanes; const dist = rt.dist + (loc.lane ? loc.left : 0);
          if (loc.lane && loc.lane.to === tc.id) txt = '<b>' + tc.name + '</b>까지 ' + Math.round(loc.left) + 'm 직진';
          else if (loc.lane) txt = loc.lane.name + ' 따라 ' + loc.lane.B.name + ' → <b>' + (rt.lanes[0] ? rt.lanes[0].name : '') + '</b> 출구 · ' + (dist / 1000).toFixed(1) + 'km';
          else if (rt.lanes[0]) txt = '출구 <b>▲ ' + rt.lanes[0].name + '</b> (' + rt.lanes[0].B.name + ' 방향) · ' + (dist / 1000).toFixed(1) + 'km';
        }
      }
    }
    $('navTxt').innerHTML = txt;
    // 출구 화살표: 지금 광장에서 나갈 입구 위
    arrow.visible = false;
    W.openings[nav.lastCity ? nav.lastCity.id : '_'] && W.openings[nav.lastCity.id].forEach(o => { if (o.sign) o.sign.material.color.setHex(0xffffff); });
    if (city && nav.route && nav.route[0]) {
      const o = W.openings[city.id].find(o => o.out && o.lane === nav.route[0]);
      if (o) { const l = Math.hypot(o.dx, o.dz) || 1, ux = o.dx / l, uz = o.dz / l; arrow.visible = true; arrow.position.set(o.x - ux * 7, 7.5, o.z - uz * 7); arrow.rotation.set(-Math.PI / 2, 0, Math.atan2(ux, uz) + Math.PI); arrow.userData.o = o; }
    }
    // 빛기둥
    pillars.forEach(p => p.visible = false);
    if (j && j.state === 'pickup') { const b = W.bays.find(b => b.city.id === j.from && b.i === j.bay); pillars[0].position.set(b.x, 0, b.z); pillars[0].visible = true; }
    else if (j) W.bays.filter(b => b.city.id === j.to).forEach((b, i) => { pillars[i].position.set(b.x, 0, b.z); pillars[i].visible = true; });
  }

  // 지금 할 수 있는 일 (프롬프트)
  let act = null;
  function context() {
    const t = truck, sp = Math.abs(t.v), city = nav.loc.city; let a = null, hint = '';
    const j = G.job;
    if (j && j.state === 'pickup' && !t.trailer) {
      const cc = t.canCouple(j.trailer, G.set.easy);
      if (cc.ok) a = {k: 'T', label: '트레일러 연결', fn: couple};
      else if (cc.d < 16) hint = '트럭 뒤를 트레일러 앞(연결판)에 붙이세요 · 거리 ' + cc.d.toFixed(1) + 'm · 각도 ' + Math.round(cc.da * 57) + '°' + (Math.abs(t.v) >= 1.2 ? ' · 천천히!' : '');
    } else if (j && j.state === 'haul' && city && city.id === j.to) {
      const bb = bestBay(city, j.trailer);
      if (bb && bb.ok && sp < 0.6) a = {k: 'T', label: '트레일러 내려놓기 · 배송 완료' + (bb.perfect ? ' ✨' : ''), fn: () => deliver(bb)};
      else if (bb && bb.d < 26) hint = '빛기둥 짐칸에 트레일러를 맞추세요 · 거리 ' + bb.d.toFixed(1) + 'm · 각도 ' + Math.round(bb.da * 57) + '°' + (bb.ok ? ' · 멈추면 OK' : '');
    }
    if (!a && city && sp < 1.5) {
      const s = W.svc.find(s => s.city === city && Math.hypot(t.x - s.x, t.z - s.z) < s.r + 2);
      if (s && s.k === 'atp') a = {k: 'Enter', label: 'ATP 충전소', fn: showAtp};
      else if (s) a = {k: 'Enter', label: '적혈구 정비소', fn: showRepair};
      else if (city.svc.includes('cargo')) a = {k: 'Enter', label: '화물 사무소 · 일감 보기', fn: () => showBoard(city)};
    }
    act = a;
    const pb = $('pBtn');
    if (a) { pb.classList.remove('hidden'); pb.innerHTML = '<kbd>' + (a.k === 'T' ? 'T' : isTouch() ? '⏎' : 'Enter') + '</kbd>' + a.label; } else pb.classList.add('hidden');
    const h2 = $('hint2'); if (hint) { h2.textContent = hint; h2.classList.remove('hidden'); } else h2.classList.add('hidden');
  }
  $('pBtn').onclick = () => { if (act && G.state === 'play') act.fn(); };
  function doKey(k) {
    if (G.state !== 'play') return;
    if (k === 'T') {
      if (act && act.k === 'T') act.fn();
      else if (truck.trailer) toast('배송지(' + O2.CITY[G.job.to].name + ')의 짐칸에서만 내려놓을 수 있어요', 'bad');
      else toast(G.job ? '트레일러에 더 가까이 붙이세요' : '연결할 트레일러가 없어요 · 먼저 일감을 받으세요', 'bad');
    } else if (k === 'Enter') { if (act && act.k === 'Enter') act.fn(); }
  }

  /* ───────── 조작 ───────── */
  const keys = {}; let steerTouch = null, gasT = 0, brkT = 0;
  const blinkKey = (s) => { truck.blink = truck.blink === s ? 0 : s; truck.hazard = false; G.blinkArm = false; AU.tick(true); };
  function press(code, down) {
    if (down) {
      if (code === 'Escape') { if (G.state === 'modal') resume(); else if (G.state === 'play') showMenu(); return; }
      if (code === 'KeyM') { if (G.state === 'modal' && $('bigmap')) resume(); else showMap(); return; }
      if (G.state !== 'play') return;
      AU.init();
      switch (code) {
        case 'KeyT': doKey('T'); break;
        case 'Enter': case 'NumpadEnter': doKey('Enter'); break;
        case 'KeyL': truck.lights = !truck.lights; AU.click(); break;
        case 'KeyQ': blinkKey(-1); break;
        case 'KeyE': blinkKey(1); break;
        case 'KeyX': truck.hazard = !truck.hazard; truck.blink = 0; AU.tick(true); break;
        case 'KeyH': AU.horn(true); break;
        case 'KeyC': if (truck.cruise) { truck.cruise = 0; toast('크루즈 꺼짐'); } else if (truck.v > 8 && truck.gear > 0) { truck.cruise = truck.v; toast('크루즈 ' + Math.round(truck.v * 3.6) + 'km/h 유지'); } else toast('30km/h 이상에서 켤 수 있어요', 'bad'); break;
        case 'Space': truck.park = !truck.park; AU.hiss(); break;
        case 'KeyK': showCareer(); break;
        case 'KeyJ': showCompany('home'); break;
        case 'KeyB': radioNext(); break;
        case 'KeyV': cam.mode = (cam.mode + 1) % 3; toast(['뒤에서 보기', '운전석 보기 · 미러로 뒤를 살펴요', '위에서 보기'][cam.mode]); break;
        case 'KeyR': if (!truck.auto) { truck.gear = truck.gear === -1 ? 0 : Math.min(8, truck.gear + 1); AU.click(); } break;
        case 'KeyF': if (!truck.auto) { truck.gear = truck.gear === 0 ? -1 : truck.gear > 0 ? truck.gear - 1 : -1; AU.click(); } break;
      }
    } else if (code === 'KeyH') AU.horn(false);
  }
  addEventListener('keydown', e => {
    if (e.target && e.target.tagName === 'INPUT') return;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault();
    if (!keys[e.code]) press(e.code, true); keys[e.code] = true;
  });
  addEventListener('keyup', e => { keys[e.code] = false; press(e.code, false); });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; AU.horn(false); });
  // 카메라 끌기 · 휠
  const cam = {mode: 0, yaw: 0, off: 0, pitch: 0, zoom: 1, drag: null, rel: 0, pos: new THREE.Vector3(), init: false};
  cv.addEventListener('pointerdown', e => { cam.drag = {id: e.pointerId, x: e.clientX, y: e.clientY}; cv.setPointerCapture(e.pointerId); AU.init(); });
  cv.addEventListener('pointermove', e => { if (!cam.drag || cam.drag.id !== e.pointerId) return; cam.off -= (e.clientX - cam.drag.x) * 0.006; cam.pitch = Math.max(-0.3, Math.min(0.6, cam.pitch + (e.clientY - cam.drag.y) * 0.004)); cam.drag.x = e.clientX; cam.drag.y = e.clientY; cam.rel = 0; });
  const endDrag = e => { if (cam.drag && cam.drag.id === e.pointerId) cam.drag = null; };
  cv.addEventListener('pointerup', endDrag); cv.addEventListener('pointercancel', endDrag);
  cv.addEventListener('wheel', e => { cam.zoom = Math.max(0.55, Math.min(1.8, cam.zoom * (e.deltaY > 0 ? 1.08 : 0.93))); }, {passive: true});
  // 터치: 핸들 · 페달 · 버튼
  const wheel = $('wheel'); let wRot = 0, wPrev = null;
  wheel.addEventListener('pointerdown', e => { wheel.setPointerCapture(e.pointerId); const r = wheel.getBoundingClientRect(); wPrev = Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)); steerTouch = e.pointerId; AU.init(); });
  wheel.addEventListener('pointermove', e => { if (steerTouch !== e.pointerId) return; const r = wheel.getBoundingClientRect(), a = Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2));
    let d = a - wPrev; d = Math.atan2(Math.sin(d), Math.cos(d)); wRot = Math.max(-2.3, Math.min(2.3, wRot + d)); wPrev = a; });
  const wEnd = e => { if (steerTouch === e.pointerId) steerTouch = null; };
  wheel.addEventListener('pointerup', wEnd); wheel.addEventListener('pointercancel', wEnd);
  const pedal = (el, set) => { el.addEventListener('pointerdown', e => { el.setPointerCapture(e.pointerId); set(1); el.classList.add('on'); AU.init(); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => el.addEventListener(ev, () => { set(0); el.classList.remove('on'); })); };
  pedal($('pGas'), v => gasT = v); pedal($('pBrk'), v => brkT = v);
  document.querySelectorAll('#tbtns button').forEach(b => {
    const k = b.dataset.k, code = k === 'T' ? 'KeyT' : k;
    b.addEventListener('pointerdown', e => { e.preventDefault(); press(code, true); });
    if (k === 'KeyH') ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => b.addEventListener(ev, () => press('KeyH', false)));
  });
  $('bMap').onclick = () => { if (G.state === 'modal') resume(); else showMap(); };
  $('bCam').onclick = () => press('KeyV', true);
  $('bRad').onclick = () => { AU.init(); radioNext(); };
  $('bCar').onclick = () => { if (G.state === 'modal') resume(); else showCareer(); };
  $('lvl').onclick = () => { if (G.state === 'play') showCareer(); };
  $('bMenu').onclick = () => { if (G.state === 'modal') resume(); else showMenu(); };
  $('bSnd').onclick = () => { G.set.sound = !G.set.sound; AU.init(); AU.setOn(G.set.sound); $('bSnd').textContent = G.set.sound ? '🔊' : '🔇'; save(); };

  /* ───────── 카메라 ───────── */
  const tmpV = new THREE.Vector3(), look = new THREE.Vector3();
  function updateCamera(dt) {
    const t = truck, u = t.model.userData;
    if (!cam.drag) { cam.rel += dt; if (cam.rel > 1.2) { cam.off *= Math.exp(-dt * 3); cam.pitch *= Math.exp(-dt * 2); } }
    let yawT = t.h; if (t.trailer) { const th = t.trailer.heading(); yawT = t.h + Math.atan2(Math.sin(th - t.h), Math.cos(th - t.h)) * 0.55; }
    cam.yaw += Math.atan2(Math.sin(yawT - cam.yaw), Math.cos(yawT - cam.yaw)) * Math.min(1, dt * 3.5);
    if (!cam.init) { cam.yaw = yawT; }
    u.cabIn.visible = cam.mode === 1; u.roof.forEach(m => m.visible = cam.mode !== 1);
    camera.up.set(0, 1, 0);
    const inCity = !!nav.loc.city;
    if (cam.mode === 0) {
      const back = (t.trailer ? 23 : 13) * cam.zoom, hgt = (t.trailer ? 7.2 : 5.4) * cam.zoom + cam.pitch * 10, yaw = cam.yaw + cam.off;
      let px = t.x - Math.sin(yaw) * back, pz = t.z - Math.cos(yaw) * back;
      const r = W.resolve(px, pz, 1.4); px = r[0]; pz = r[1];
      const py = Math.max(1.5, Math.min(inCity ? 17 : 9.6, hgt));
      tmpV.set(px, py, pz);
      if (!cam.init) cam.pos.copy(tmpV); else cam.pos.lerp(tmpV, 1 - Math.exp(-dt * 7));
      camera.position.copy(cam.pos); look.set(t.x + Math.sin(t.h) * 4, 2.6, t.z + Math.cos(t.h) * 4); camera.lookAt(look);
      scene.fog.near = 45; scene.fog.far = 240;
    } else if (cam.mode === 1) {
      const fx = Math.sin(t.h), fz = Math.cos(t.h), lx = -fz * -0.55, lz = fx * -0.55;   // 운전석은 왼쪽
      camera.position.set(t.x + fx * 4.75 + (-Math.cos(t.h)) * -0.55, 3.25, t.z + fz * 4.75 + Math.sin(t.h) * -0.55);
      const yaw = t.h + cam.off; look.set(camera.position.x + Math.sin(yaw) * 10, 3.0 - cam.pitch * 6, camera.position.z + Math.cos(yaw) * 10); camera.lookAt(look);
      scene.fog.near = 45; scene.fog.far = 240; void lx; void lz;
    } else {
      camera.position.set(t.x, 58 * cam.zoom, t.z); camera.up.set(Math.sin(t.h), 0, Math.cos(t.h)); camera.lookAt(t.x, 0, t.z);
      scene.fog.near = 90; scene.fog.far = 320;
    }
    cam.init = true;
  }

  /* ───────── HUD ───────── */
  let hudT = 0;
  function updateHUD(dt) {
    hudT -= dt; if (hudT > 0) return; hudT = 0.1;
    const t = truck, kmh = Math.abs(t.v) * 3.6;
    $('money').innerHTML = (G.money < 0 ? '-' : '') + fmt(Math.abs(G.money)) + '<small>' + HEM + '</small>';
    $('money').style.color = G.money < 0 ? '#ff8a9a' : '';
    $('clock').textContent = G.day + '일차 · ' + clockTxt(G.time) + (G.time >= D.end ? ' · 야근 중' : '');
    const sf = Math.min(1, (G.time - D.start) / (D.end - D.start)); $('shift').firstChild.style.width = sf * 100 + '%';
    $('shiftTxt').textContent = G.time < D.end ? '퇴근까지 ' + durTxt(D.end - G.time) : '23:00까지 배송을 마치세요';
    const need = CR.need(G.car.lv);
    $('lvl').innerHTML = 'Lv ' + G.car.lv + '<i><b style="width:' + Math.min(100, G.car.xp / need * 100) + '%"></b></i>' + (G.car.pts ? '<em>점수 ' + G.car.pts + '</em>' : '');
    const bd = CR.bodyAt(G.sched, G.time);
    $('body').innerHTML = bd.icon + ' ' + bd.name + '<small class="nt"> · ' + bd.note + '</small>' + G.events.map(e => '<span class="ev">' + CR.EVENTS[e.k].icon + '<small class="nt"> ' + CR.EVENTS[e.k].name + (e.lane ? ' · ' + e.lane.name : e.city ? ' · ' + e.city.name : '') + ' (' + durTxt(e.until - G.time) + ')</small></span>').join('');
    $('spd').innerHTML = Math.round(kmh) + '<small>km/h</small>';
    const lim = nav.loc.lane ? limitOf(nav.loc.lane) : 40; $('lim').textContent = lim; $('lim').classList.toggle('over', kmh > lim + 8);
    $('gear').innerHTML = (t.gear === -1 ? 'R' : t.gear === 0 ? 'N' : (t.auto ? 'D' : '') + t.gear) + '<small>' + (t.auto ? '자동' : '수동') + '</small>';
    $('bRpm').querySelector('i').style.width = Math.min(100, (t.rpm - 500) / 1800 * 100) + '%';
    $('bAtp').querySelector('i').style.width = t.fuel + '%'; $('bAtp').classList.toggle('low', t.fuel < 20);
    $('bDmg').querySelector('i').style.width = t.dmg + '%';
    const blinkOn = Math.floor(performance.now() / 385) % 2 === 0;
    $('iL').classList.toggle('on', (t.blink === -1 || t.hazard) && blinkOn); $('iR').classList.toggle('on', (t.blink === 1 || t.hazard) && blinkOn);
    $('iLt').classList.toggle('on', t.lights); $('iCr').classList.toggle('on', !!t.cruise); $('iP').classList.toggle('on', t.park);
    document.querySelectorAll('#tbtns button').forEach(b => { const k = b.dataset.k; b.classList.toggle('on', (k === 'KeyL' && t.lights) || (k === 'KeyC' && !!t.cruise) || (k === 'Space' && t.park) || (k === 'KeyQ' && t.blink === -1) || (k === 'KeyE' && t.blink === 1)); });
    // 일감 카드
    const j = G.job, jc = $('job');
    if (!j) jc.classList.add('hidden');
    else {
      const C = O2.CARGO[j.cargo], cc = '#' + new THREE.Color(C.col).getHexString(), left = j.deadline - G.time, tr = j.trailer;
      jc.classList.remove('hidden');
      jc.innerHTML = `<div class="h"><b style="background:${cc}">${C.icon}</b>${C.name} ${j.w}t → ${O2.CITY[j.to].name}</div>
        <div class="r"><span>운임</span><b>${fmt(j.pay)}${HEM}</b></div>
        <div class="r"><span>마감 ${clockTxt(j.deadline)}</span><b class="${left < 0 ? 'late' : ''}">${left < 0 ? durTxt(-left) + ' 늦음' : durTxt(left) + ' 남음'}</b></div>
        ${tr.dmg > 0.5 ? `<div class="r"><span>화물 손상</span><b class="late">${Math.round(tr.dmg)}%</b></div>` : ''}
        <div class="st">${j.state === 'pickup' ? '① ' + O2.CITY[j.from].name + ' 짐칸 ' + (j.bay + 1) + '번 트레일러 연결하기' : '② ' + O2.CITY[j.to].name + ' 짐칸에 내려놓기'}</div>`;
    }
    // 튜토리얼
    const TUT = [
      '<b>폐</b>에서 시작해요. 멈춘 상태에서 <b>Enter</b>(터치: ⏎)를 눌러 화물 사무소를 열고 <b>산소</b> 일감을 받아 보세요.',
      '<b>빛기둥 짐칸</b>으로 가세요. 트럭 <b>뒤를 트레일러 앞에 붙이고 T</b>(터치: 연결). 멈춘 뒤 <b>S(브레이크)를 길게</b> 누르면 후진해요.',
      '<b>내비(작은 지도)</b>와 <b>초록 화살표 출구</b>를 따라가세요. 빨간 ‘진입 금지’ 길은 피가 반대로 흐르는 길이에요!',
      '도착! <b>빛기둥 짐칸</b> 안에 트레일러를 세우고 <b>T</b>로 내려놓으세요.',
      '배송 완료! 🎉 다음 일감도 받아 보세요. ATP가 적으면 <b>⚡충전소</b>, 많이 부딪혔으면 <b>🔧정비소</b>로!',
    ];
    const tu = $('tut'); if (G.tut < TUT.length) { tu.innerHTML = TUT[G.tut]; tu.classList.remove('hidden'); } else tu.classList.add('hidden');
  }

  /* ───────── 2단계: 경력 · 차고 · 검문 · 돌발 사건 · 몸 상태 ───────── */
  const lamM = c => new THREE.MeshLambertMaterial({color: c});
  function curTruck() { return G.garage.trucks[G.garage.cur] || G.garage.trucks[0]; }
  function refreshTruck() {
    const t = curTruck(); truck.spec = CR.spec(t, G.car.sk);
    const u = truck.model.userData;
    if (u.paint !== t.paint || u.kind !== t.model) {
      scene.remove(truck.model); truck.model = O2.makeTruckModel(t.paint); const m = truck.model;
      m.userData.paint = t.paint; m.userData.kind = t.model;
      if (t.model === 'hema') {   // 지붕 바람막이 + 옆 스커트
        const f = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.9, 1.6), lamM(0xd8d8e0)); f.position.set(0, 4.85, 3.9); f.rotation.x = -0.25; m.add(f); m.userData.roof.push(f);
        [-1.2, 1.2].forEach(x => { const sk = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 2.6), lamM(t.paint)); sk.position.set(x, 1.0, 1.6); m.add(sk); });
      } else if (t.model === 'oxy') {   // 높은 침대칸 + 조명 막대 + 크롬 그릴
        const sl = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.2, 1.4), lamM(t.paint)); sl.position.set(0, 4.95, 3.6); m.add(sl); m.userData.roof.push(sl);
        const bar = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.18, 0.25), new THREE.MeshLambertMaterial({color: 0xfff0b0, emissive: 0x806020})); bar.position.set(0, 5.65, 4.2); m.add(bar); m.userData.roof.push(bar);
        const gr = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.0, 0.08), lamM(0xe8e8f0)); gr.position.set(0, 2.0, 5.66); m.add(gr);
      }
      scene.add(m);
    }
  }
  function limitOf(L) { return (G.events.some(e => e.k === 'clot' && e.lane === L) ? 30 : L.limit) + (hasEv('adren') ? 10 : 0); }
  function hasEv(k) { return G.events.some(e => e.k === k); }
  function bpmNow() { return hasEv('adren') ? 132 : CR.bodyAt(G.sched, G.time).bpm; }
  function gainXp(x) {
    const c = G.car; c.xp += x; toast('+' + x + ' XP', 'good', 1600);
    while (c.xp >= CR.need(c.lv)) { c.xp -= CR.need(c.lv); c.lv++; c.pts++; AU.chime(); banner('🎉 레벨 업! Lv ' + c.lv, '기술 점수 +1 · 📈 경력·기술에서 새 기술을 배우세요'); toast('레벨 업! Lv ' + c.lv + ' · 기술 점수 +1', 'gold', 3500); }
    save();
  }
  function ticket(amount, why) {
    G.money -= amount; G.ds.fines += amount; G.ds.exp += amount; G.ds.tickets++; G.ds.tfine += amount;
    toast('🚨 백혈구 단속: ' + why + ' · 벌금 -' + fmt(amount) + HEM, 'bad', 3500); AU.warn(); save();
  }
  function showCareer() {
    const c = G.car, need = CR.need(c.lv);
    const rows = CR.SKILLS.map(S => { const lv = c.sk[S.k];
      return `<div class="sk"><div class="i">${S.icon}</div><div><div class="n">${S.name} <span class="pips">${'●'.repeat(lv)}${'○'.repeat(S.max - lv)}</span></div><div class="d">지금: ${S.desc(lv)}${lv < S.max ? '<br>배우면: <b style="color:var(--mint)">' + S.desc(lv + 1) + '</b>' : ''}</div></div>
      <button class="btn m" data-k="${S.k}" type="button" ${!c.pts || lv >= S.max ? 'disabled' : ''}>${lv >= S.max ? '최고' : '배우기'}</button></div>`; }).join('');
    const html = `<h2>📈 경력 · 기술</h2><p class="sub">배송할수록 경험치(XP)가 쌓여요. 레벨이 오르면 기술 점수 1점! 기술을 배우면 잠긴 일감이 열리고 운임이 올라요.</p>
      <div class="kv"><span>레벨</span><b>Lv ${c.lv}</b><span>경험치</span><b>${fmt(c.xp)} / ${fmt(need)} XP</b><span>남은 기술 점수</span><b style="color:var(--gold)">${c.pts}점</b>
      <span>지금 트럭</span><b>${CR.MODELS[curTruck().model].name}</b><span>배송 누적</span><b>${G.stats.deliveries}건</b></div>${rows}
      <button class="btn w" id="mX" type="button">닫기</button>`;
    if (G.state === 'modal') { openModal(html); } else if (!modalPause(html)) return;
    $('mX').onclick = resume;
    $('mbox').querySelectorAll('[data-k]').forEach(b => b.onclick = () => { if (!c.pts) return; c.sk[b.dataset.k]++; c.pts--; AU.chime(); refreshTruck(); G.boards = {}; save(); showCareer(); });
  }
  function showGarage(tab) {
    const g = G.garage, t = curTruck(), M = CR.MODELS[t.model];
    const tabs = [['mine', '내 트럭'], ['shop', '트럭 매장'], ['tune', '튜닝'], ['paint', '도색']].map(([k, l]) => `<button type="button" data-t="${k}" class="${k === tab ? 'on' : ''}">${l}</button>`).join('');
    const stat = m => `힘 ${Math.round(m.force * 100)} · 최고 속도 ${Math.round(m.top * 100)} · ATP 소모 ${Math.round(m.fuel * 100)} · 손상 ${Math.round(m.armor * 100)}`;
    let body = '';
    if (tab === 'mine') body = g.trucks.map((x, i) => `<div class="trk${i === g.cur ? ' on' : ''}"><div><b>${CR.MODELS[x.model].name}</b> <span style="display:inline-block;width:14px;height:14px;border-radius:50%;vertical-align:-2px;background:#${new THREE.Color(x.paint).getHexString()}"></span><div class="s">${stat(CR.MODELS[x.model])}<br>튜닝: 엔진 ${x.tune.eng} · 연비 ${x.tune.mito} · 세포막 ${x.tune.armor}</div></div>
      <div>${i === g.cur ? '<b style="color:var(--mint)">운전 중</b>' : driverOf(i) ? '<b style="color:var(--gold)">🧑 ' + driverOf(i).name + '</b>' : `<button class="btn m" data-use="${i}" type="button">타기</button>`}</div></div>`).join('') + (G.co.name ? '' : '<p class="sub">🏢 회사를 세우면 같은 트럭을 여러 대 사서 기사에게 맡길 수 있어요.</p>');
    if (tab === 'shop') body = Object.keys(CR.MODELS).map(k => { const m = CR.MODELS[k], own = g.trucks.some(x => x.model === k) && !G.co.name;
      return `<div class="trk"><div><b>${m.name}</b> · ${m.price ? fmt(m.price) + HEM : '기본'}<div class="s">${m.desc}<br>${stat(m)}</div></div><div>${own ? '<b style="color:var(--mint)">보유</b>' : `<button class="btn m" data-buy="${k}" type="button" ${G.money < m.price ? 'disabled' : ''}>구매</button>`}</div></div>`; }).join('');
    if (tab === 'tune') body = `<p class="sub">${M.name}의 부품을 바꿔요. (트럭마다 따로)</p>` + CR.TUNE.map(T => { const l = t.tune[T.k];
      return `<div class="sk"><div class="i">${T.icon}</div><div><div class="n">${T.name} <span class="pips">${'●'.repeat(l)}${'○'.repeat(T.max - l)}</span></div><div class="d">${l ? T.eff(l) : '기본'}${l < T.max ? ' → ' + T.eff(l + 1) + ' · ' + fmt(T.cost(l)) + HEM : ''}</div></div>
      <button class="btn m" data-tune="${T.k}" type="button" ${l >= T.max || G.money < T.cost(l) ? 'disabled' : ''}>${l >= T.max ? '최고' : '장착'}</button></div>`; }).join('');
    if (tab === 'paint') body = `<p class="sub">색 바꾸기 ${fmt(CR.PAINT_COST)}${HEM}</p><div class="pal">` + CR.PAINTS.map(([c, n]) => `<button type="button" title="${n}" data-paint="${c}" class="${c === t.paint ? 'on' : ''}" style="background:#${new THREE.Color(c).getHexString()}"></button>`).join('') + '</div>';
    const html = `<h2>🚚 차고</h2><p class="sub">가진 돈 ${fmt(G.money)}${HEM}</p><div class="tabs">${tabs}</div>${body}<button class="btn w" id="mX" type="button">닫기</button>`;
    if (G.state === 'modal') openModal(html); else if (!modalPause(html)) return;
    const box = $('mbox'); $('mX').onclick = resume;
    box.querySelectorAll('[data-t]').forEach(b => b.onclick = () => showGarage(b.dataset.t));
    box.querySelectorAll('[data-use]').forEach(b => b.onclick = () => { g.cur = +b.dataset.use; refreshTruck(); AU.clunk(); save(); showGarage('mine'); });
    box.querySelectorAll('[data-buy]').forEach(b => b.onclick = () => { const k = b.dataset.buy, m = CR.MODELS[k]; if (G.money < m.price) return;
      G.money -= m.price; g.trucks.push({model: k, tune: {eng: 0, mito: 0, armor: 0}, paint: CR.PAINTS[g.trucks.length % CR.PAINTS.length][0]}); g.cur = g.trucks.length - 1; refreshTruck(); AU.chime(); toast(m.name + ' 구매! 지금 바로 타요', 'gold'); save(); showGarage('mine'); });
    box.querySelectorAll('[data-tune]').forEach(b => b.onclick = () => { const T = CR.TUNE.find(x => x.k === b.dataset.tune), l = t.tune[T.k], c = T.cost(l); if (G.money < c || l >= T.max) return;
      G.money -= c; t.tune[T.k]++; refreshTruck(); AU.clunk(); toast(T.name + ' ' + (l + 1) + '단계 장착', 'good'); save(); showGarage('tune'); });
    box.querySelectorAll('[data-paint]').forEach(b => b.onclick = () => { const c = +b.dataset.paint; if (c === t.paint || G.money < CR.PAINT_COST) return;
      G.money -= CR.PAINT_COST; t.paint = c; refreshTruck(); AU.pump(); save(); showGarage('paint'); });
  }

  // 백혈구 검문소
  const checks = [];
  (function buildChecks() {
    const wbcM = new THREE.MeshLambertMaterial({color: 0xf4eefa, emissive: 0x302838}), nucM = new THREE.MeshLambertMaterial({color: 0xa070d8, emissive: 0x281040});
    CR.CHECK_LANES.forEach(name => {
      const L = W.lanes.find(l => l.name === name); if (!L) return;
      const s = L.len * 0.55, P = W.lanePoint(L, s), rx = -P.dz, rz = P.dx, g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.IcosahedronGeometry(1.25, 1), wbcM); g.add(body);
      for (let i = 0; i < 7; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 6), wbcM), a = i * 0.9; b.position.set(Math.cos(a) * 1.1, Math.sin(a * 1.7) * 0.6, Math.sin(a) * 1.1); g.add(b); }
      const nu = new THREE.Mesh(new THREE.SphereGeometry(0.6, 10, 8), nucM); nu.position.set(-0.55, 0.2, 0); g.add(nu);
      g.position.set(P.x + rx * 5.0, 2.3, P.z + rz * 5.0); scene.add(g);
      const band = new THREE.Mesh(new THREE.PlaneGeometry(9, 0.8), new THREE.MeshBasicMaterial({color: 0xffffff, transparent: true, opacity: 0.55}));
      band.position.set(P.x, 0.06, P.z); band.rotation.set(-Math.PI / 2, 0, Math.atan2(-P.dx, -P.dz)); scene.add(band);
      const Q = W.lanePoint(L, Math.max(0, s - 110)), sg = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.8), new THREE.MeshBasicMaterial({map: W.textTex(['🚨 백혈구 검문 100m', '과속 · 밤에 전조등 꺼짐 단속'], '#5a1830', '#fff', 380, 110), side: THREE.DoubleSide}));
      sg.position.set(Q.x, 7.6, Q.z); sg.rotation.y = Math.atan2(Q.dx, Q.dz) + Math.PI; scene.add(sg);
      checks.push({lane: L, s, mesh: g, pulse: 0});
    });
  })();
  let cpPrev = null;

  // 돌발 사건
  const clotMeshes = [];
  function clearEvents() { G.events.slice().forEach(endEvent); G.events = []; }
  function endEvent(e) {
    if (e.k === 'clot') { delete W.slow[e.lane.id]; if (e.mesh) scene.remove(e.mesh); if (e.sign) scene.remove(e.sign); }
    G.events = G.events.filter(x => x !== e);
  }
  function startEvent(k) {
    const E = CR.EVENTS[k], e = {k, until: G.time + E.dur};
    if (k === 'clot') {
      const cand = W.lanes.filter(L => L !== nav.loc.lane && L.len > 380 && !G.events.some(x => x.lane === L)); const L = cand[Math.floor(Math.random() * cand.length)];
      const s = L.len * (0.35 + Math.random() * 0.3), P = W.lanePoint(L, s), rx = -P.dz, rz = P.dx;
      e.lane = L; e.x = P.x + rx * 2.0; e.z = P.z + rz * 2.0; e.r = 2.1; W.slow[L.id] = 2.2;
      const g = new THREE.Group(), m1 = new THREE.MeshLambertMaterial({color: 0xb01828, emissive: 0x500810}), m2 = new THREE.MeshLambertMaterial({color: 0xf0d8a0});
      for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.7 + Math.random() * 0.6, 8, 6), m1); b.position.set((Math.random() - 0.5) * 2.6, 0.6 + Math.random() * 1.3, (Math.random() - 0.5) * 2.6); g.add(b); }
      for (let i = 0; i < 6; i++) { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.4, 4), m2); f.position.set((Math.random() - 0.5) * 2, 1.2, (Math.random() - 0.5) * 2); f.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3); g.add(f); }
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.2, 8), new THREE.MeshBasicMaterial({color: 0xffa020})); cone.position.set(-rx * 2.6 + 0, 0.6, 0); g.add(cone);
      g.position.set(e.x, 0, e.z); scene.add(g); e.mesh = g;
      const Q = W.lanePoint(L, Math.max(0, s - 70)), sg = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.7), new THREE.MeshBasicMaterial({map: W.textTex(['⚠️ 혈전 70m · 서행 30', '오른쪽이 막혔어요 → 왼쪽으로'], '#8a5a00', '#fff', 380, 110), side: THREE.DoubleSide}));
      sg.position.set(Q.x, 7.4, Q.z); sg.rotation.y = Math.atan2(Q.dx, Q.dz) + Math.PI; scene.add(sg); e.sign = sg;
      toast(E.icon + ' ' + E.note(L), 'bad', 5000);
    } else if (k === 'infec') {
      const cand = O2.CITIES.filter(c => c.svc.includes('cargo') && c !== nav.loc.city && !G.events.some(x => x.city === c)); e.city = cand[Math.floor(Math.random() * cand.length)];
      G.boards = {}; toast(E.icon + ' ' + E.note(e.city), 'gold', 5000);
    } else { toast(E.icon + ' ' + E.note(), 'gold', 4000); AU.beat(1); }
    G.events.push(e); banner(E.icon + ' ' + E.name, e.lane ? e.lane.name + ' · 돌아가는 길 안내' : e.city ? e.city.name + '행 운임 +40%' : '제한 속도 +10km/h');
    nav.t = 0;
  }
  let evT = 0;
  function phase2(dt, loc) {
    // 몸 상태 바뀜
    const bi = Math.max(0, Math.min(3, Math.floor((G.time - D.start) / 180)));
    if (G.bodyIdx !== bi) { const first = G.bodyIdx === undefined; G.bodyIdx = bi; if (!first && G.time < D.end) { const b = CR.bodyAt(G.sched, G.time); banner(b.icon + ' 몸 상태: ' + b.name, b.note); G.boards = {}; } }
    // 돌발 사건
    evT += dt; if (evT > 30) { evT = 0; if (G.events.length < 2 && G.time < D.end - 60 && G.tut >= 4 && Math.random() < 0.22) { const ks = ['clot', 'clot', 'infec', 'adren'].filter(k => k !== 'adren' || !hasEv('adren')); startEvent(ks[Math.floor(Math.random() * ks.length)]); } }
    G.events.slice().forEach(e => { if (G.time >= e.until) { endEvent(e); toast(CR.EVENTS[e.k].icon + ' ' + CR.EVENTS[e.k].name + ' 끝 · 원래대로 돌아왔어요'); } });
    // 혈전 충돌
    for (const e of G.events) if (e.k === 'clot' && Math.abs(truck.x - e.x) < 12 && Math.abs(truck.z - e.z) < 12) {
      for (const [px, pz] of truck.points()) { const dx = px - e.x, dz = pz - e.z, d = Math.hypot(dx, dz); if (d < e.r) { const k = (e.r - d) / (d || 1); truck.x += dx * k; truck.z += dz * k; if (Math.abs(truck.v) > 2.5) { AU.thud(Math.abs(truck.v)); truck.dmg = Math.min(100, truck.dmg + Math.abs(truck.v) * 0.4 * truck.spec.armor); } truck.v *= 0.6; } }
      if (truck.trailer) { const t = truck.trailer, d = Math.hypot(t.Ax - e.x, t.Az - e.z); if (d < e.r + 1.2) { t.dmg = Math.min(100, t.dmg + dt * 6); } }
    }
    // 백혈구 검문소
    if (loc.lane) {
      const cp = checks.find(c => c.lane === loc.lane);
      if (cp && cpPrev && cpPrev.lane === loc.lane && cpPrev.s < cp.s && loc.s >= cp.s) {
        const kmh = Math.abs(truck.v) * 3.6, lim = limitOf(loc.lane), hh = (G.time / 60) % 24; cp.pulse = 1;
        if (kmh > lim + 6) ticket(120 + Math.round((kmh - lim) * 8), '과속 ' + Math.round(kmh) + '/' + lim + 'km/h');
        else if ((hh >= 19 || hh < 6.5) && !truck.lights) ticket(80, '밤에 전조등 꺼짐 (L)');
        else toast('🛡️ 백혈구 검문 통과 ✓', 'good', 1500);
      }
      cpPrev = {lane: loc.lane, s: loc.s};
    } else cpPrev = null;
    checks.forEach(c => { c.pulse *= Math.exp(-dt * 3); c.mesh.scale.setScalar(1 + c.pulse * 0.4 + 0.04 * Math.sin(G.time * 3)); c.mesh.rotation.y += dt * 0.6; });
  }
  // 하루 시작 전 몸 상태 일정
  G.sched = CR.daySchedule(G.day * 7 + 3);
  /* ───────── 3단계: 회사 · 기사 · 대출 · 업적 · 라디오 ───────── */
  function driverOf(i) { return G.co.drivers.find(d => d.truck === i); }
  function seeded(n) { let s = n * 9973 + 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
  function refreshPool() { if (G.co.poolDay === G.day && G.co.pool.length) return; G.co.poolDay = G.day; G.co.pool = [0, 1, 2, 3].map(i => CO.candidate(G.day * 13 + i * 101 + G.co.drivers.length * 7)); }
  function slots() { return G.co.name ? (1 + G.co.hubs.length) * CO.SLOTS : 0; }
  // 하루 결산: 기사 수입 + 대출 상환
  function coDay() {
    const r = seeded(G.day * 31 + 5), lines = []; let net = 0;
    G.co.drivers.forEach(d => {
      if (d.truck < 0 || !G.garage.trucks[d.truck]) { net -= Math.round(d.wage / 2); lines.push(d.name + ' (트럭 없음 · 대기 수당) -' + fmt(d.wage / 2)); return; }
      const o = CO.simDay(d, CR.MODELS[G.garage.trucks[d.truck].model], r); d.days++; d.earned += o.net; d.stars = Math.min(5, Math.round((d.stars + 0.06) * 100) / 100);
      net += o.net; lines.push(d.name + ' ★' + d.stars.toFixed(1) + ' · ' + o.jobs + '건 · ' + (o.net >= 0 ? '+' : '') + fmt(o.net));
    });
    let interest = 0, pay = 0;
    if (G.co.loan > 0) { interest = Math.ceil(G.co.loan * CO.RATE); pay = Math.min(G.co.loan, Math.ceil(G.co.loan * CO.PAY)); G.co.loan -= pay; if (G.co.loan <= 0) { G.co.loan = 0; G.stats.repaid = (G.stats.repaid || 0) + 1; } }
    G.money += net - interest - pay;
    G.co.last = {day: G.day, net, lines};
    let html = '';
    if (G.co.drivers.length) html += `<span>🏢 ${G.co.name} 기사 ${G.co.drivers.length}명</span><b>${net >= 0 ? '+' : '-'}${fmt(Math.abs(net))}${HEM}</b>`;
    if (interest || pay) html += `<span>🏦 대출 이자 · 상환 (남은 빚 ${fmt(G.co.loan)})</span><b>-${fmt(interest)} · -${fmt(pay)}${HEM}</b>`;
    return {net, interest, pay, html};
  }
  function checkAch() {
    let delay = 0;
    CO.ACH.forEach(([id, icon, name, desc, rew, ok]) => {
      if (G.co.ach[id]) return; let pass = false; try { pass = ok(G); } catch (e) { pass = false; }
      if (!pass) return; G.co.ach[id] = G.day; if (rew) G.money += rew;
      setTimeout(() => { AU.chime(); toast('🏆 업적 달성: ' + icon + ' ' + name + (rew ? ' · +' + fmt(rew) + HEM : ''), 'gold', 3800); }, delay); delay += 1200;
    });
    if (delay) save();
  }
  function showAch() {
    const n = Object.keys(G.co.ach).length;
    const rows = CO.ACH.map(([id, icon, name, desc, rew]) => { const got = G.co.ach[id];
      return `<div class="sk" style="${got ? '' : 'opacity:.5'}"><div class="i">${got ? icon : '🔒'}</div><div><div class="n">${name}</div><div class="d">${desc}${got ? ' · ' + got + '일차 달성' : ''}</div></div><b style="color:var(--gold)">${rew ? fmt(rew) + HEM : ''}</b></div>`; }).join('');
    const html = `<h2>🏆 업적 ${n} / ${CO.ACH.length}</h2><p class="sub">업적을 달성하면 보상 헴을 받아요.</p>${rows}<button class="btn w" id="mX" type="button">닫기</button>`;
    if (G.state === 'modal') openModal(html); else if (!modalPause(html)) return; $('mX').onclick = resume;
  }
  function showCompany(tab) {
    const co = G.co, tabs = co.name ? [['home', '회사'], ['drivers', '기사'], ['hubs', '차고지'], ['bank', '은행']] : [['home', '회사'], ['bank', '은행']];
    let body = '';
    if (tab === 'home' && !co.name) body = `<p class="sub">회사를 세우면 기사를 고용해서 내가 운전하지 않아도 매일 돈을 벌 수 있어요. 본사 차고지는 심장에 생기고 기사 자리 3개가 있어요.</p>
      <div class="kv"><span>설립 비용</span><b>${fmt(CO.FOUND)}${HEM}</b><span>가진 돈</span><b>${fmt(G.money)}${HEM}</b></div>
      <div class="opt"><span>회사 이름</span><input id="coName" maxlength="10" value="붉은 혈류 운송" style="font:inherit;padding:6px 9px;border-radius:9px;border:1px solid var(--line);background:#2a1020;color:#fff;width:160px"></div>
      <button class="btn g w" id="mFound" type="button" ${G.money < CO.FOUND ? 'disabled' : ''}>🏢 회사 세우기</button>`;
    else if (tab === 'home') { const L = co.last;
      body = `<div class="kv"><span>회사</span><b>🏢 ${co.name}</b><span>차고지</span><b>심장(본사)${co.hubs.map(h => ', ' + O2.CITY[h].name).join('')}</b><span>기사</span><b>${co.drivers.length} / ${slots()}명</b>
        <span>트럭</span><b>${G.garage.trucks.length}대</b><span>대출</span><b>${fmt(co.loan)}${HEM}</b><span>기사 누적 수익</span><b>${fmt(co.drivers.reduce((a, d) => a + d.earned, 0))}${HEM}</b></div>
        ${L ? '<p class="sub"><b>' + L.day + '일차 기사 보고</b><br>' + (L.lines.join('<br>') || '아직 기사가 없어요') + '</p>' : '<p class="sub">기사는 하루가 끝날 때 그날 번 돈을 보고해요. 지도(M)에서 파란 점으로 보여요.</p>'}`; }
    else if (tab === 'drivers') { refreshPool();
      const free = G.garage.trucks.map((t, i) => i).filter(i => i !== G.garage.cur && !driverOf(i));
      body = '<p class="sub"><b>우리 기사</b> · 트럭을 맡겨야 일해요 (차고에서 트럭을 더 살 수 있어요)</p>' + (co.drivers.map((d, di) => `<div class="trk"><div><b>${d.name}</b> ★${d.stars.toFixed(1)} · 일당 ${fmt(d.wage)}${HEM}<div class="s">${d.pers} · ${d.days}일 근무 · 누적 ${fmt(d.earned)}${HEM}<br>트럭: ${d.truck >= 0 && G.garage.trucks[d.truck] ? CR.MODELS[G.garage.trucks[d.truck].model].name : '<b style="color:#ff9aa8">없음</b>'}</div></div>
        <div style="display:flex;flex-direction:column;gap:4px">${d.truck < 0 ? (free.length ? `<button class="btn m" data-give="${di}" type="button">트럭 맡기기</button>` : '') : `<button class="btn" data-take="${di}" type="button">트럭 돌려받기</button>`}<button class="btn" data-fire="${di}" type="button">내보내기</button></div></div>`).join('') || '<p class="sub">아직 기사가 없어요.</p>') +
        `<p class="sub" style="margin-top:10px"><b>지원자</b> · 매일 바뀌어요 · 남은 자리 ${slots() - co.drivers.length}</p>` + co.pool.map((d, pi) => `<div class="trk"><div><b>${d.name}</b> ★${d.stars.toFixed(1)}<div class="s">${d.pers} · 일당 ${fmt(d.wage)}${HEM} · 계약금 ${fmt(CO.hireFee(d))}${HEM}</div></div>
        <div><button class="btn m" data-hire="${pi}" type="button" ${co.drivers.length >= slots() || G.money < CO.hireFee(d) ? 'disabled' : ''}>고용</button></div></div>`).join(''); }
    else if (tab === 'hubs') body = '<p class="sub">차고지를 늘리면 기사 자리가 3개씩 늘어요.</p>' + O2.CITIES.filter(c => c.id !== 'heart').map(c => { const own = co.hubs.includes(c.id);
      return `<div class="trk"><div><b>${c.name}</b><div class="s">${own ? '우리 차고지 · 기사 자리 3' : fmt(CO.HUB) + HEM}</div></div><div>${own ? '<b style="color:var(--mint)">보유</b>' : `<button class="btn m" data-hub="${c.id}" type="button" ${G.money < CO.HUB ? 'disabled' : ''}>구입</button>`}</div></div>`; }).join('');
    else if (tab === 'bank') { const max = CO.loanMax(G.car.lv), room = Math.max(0, max - co.loan);
      body = `<p class="sub">적혈구 은행 · 하루 이자 ${CO.RATE * 100}% · 매일 근무가 끝나면 남은 빚의 ${CO.PAY * 100}%를 자동으로 갚아요. 레벨이 오를수록 더 빌릴 수 있어요.</p>
        <div class="kv"><span>지금 빚</span><b>${fmt(co.loan)}${HEM}</b><span>빌릴 수 있는 한도</span><b>${fmt(max)}${HEM} (Lv ${G.car.lv})</b><span>가진 돈</span><b>${fmt(G.money)}${HEM}</b></div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">${[5000, 10000, 20000].map(a => `<button class="btn m" data-loan="${a}" type="button" ${a > room ? 'disabled' : ''}>+${fmt(a)} 빌리기</button>`).join('')}</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px"><button class="btn" data-repay="5000" type="button" ${!co.loan || G.money < Math.min(5000, co.loan) ? 'disabled' : ''}>5,000 갚기</button><button class="btn" data-repay="all" type="button" ${!co.loan || G.money < co.loan ? 'disabled' : ''}>전부 갚기</button></div>`; }
    const tb = tabs.map(([k, l]) => `<button type="button" data-t="${k}" class="${k === tab ? 'on' : ''}">${l}</button>`).join('');
    const html = `<h2>🏢 ${co.name || '회사'}</h2><p class="sub">가진 돈 ${fmt(G.money)}${HEM}</p><div class="tabs">${tb}</div>${body}<button class="btn w" id="mX" type="button">닫기</button>`;
    if (G.state === 'modal') openModal(html); else if (!modalPause(html)) return;
    const box = $('mbox'), again = () => { save(); checkAch(); showCompany(tab); }; $('mX').onclick = resume;
    box.querySelectorAll('[data-t]').forEach(b => b.onclick = () => showCompany(b.dataset.t));
    const f = $('mFound'); if (f) f.onclick = () => { if (G.money < CO.FOUND) return; G.money -= CO.FOUND; co.name = ($('coName').value || '').trim().slice(0, 10) || '붉은 혈류 운송'; AU.chime(); toast('🏢 ' + co.name + ' 설립!', 'gold'); again(); };
    box.querySelectorAll('[data-hire]').forEach(b => b.onclick = () => { const d = co.pool[+b.dataset.hire]; if (!d || G.money < CO.hireFee(d) || co.drivers.length >= slots()) return;
      G.money -= CO.hireFee(d); co.pool.splice(+b.dataset.hire, 1); co.drivers.push(d); const fr = G.garage.trucks.map((t, i) => i).filter(i => i !== G.garage.cur && !driverOf(i)); if (fr.length) d.truck = fr[0];
      toast('🧑 ' + d.name + ' 기사 고용' + (d.truck >= 0 ? ' · 트럭을 맡겼어요' : ' · 맡길 트럭이 없어요 (차고에서 구매)'), 'good'); again(); });
    box.querySelectorAll('[data-give]').forEach(b => b.onclick = () => { const d = co.drivers[+b.dataset.give], fr = G.garage.trucks.map((t, i) => i).filter(i => i !== G.garage.cur && !driverOf(i)); if (fr.length) d.truck = fr[0]; again(); });
    box.querySelectorAll('[data-take]').forEach(b => b.onclick = () => { co.drivers[+b.dataset.take].truck = -1; co.drivers[+b.dataset.take].leg = null; again(); });
    box.querySelectorAll('[data-fire]').forEach(b => b.onclick = () => { const d = co.drivers[+b.dataset.fire]; if (!confirm(d.name + ' 기사를 내보낼까요?')) return; co.drivers.splice(+b.dataset.fire, 1); again(); });
    box.querySelectorAll('[data-hub]').forEach(b => b.onclick = () => { if (G.money < CO.HUB) return; G.money -= CO.HUB; co.hubs.push(b.dataset.hub); AU.chime(); again(); });
    box.querySelectorAll('[data-loan]').forEach(b => b.onclick = () => { const a = +b.dataset.loan; if (co.loan + a > CO.loanMax(G.car.lv)) return; co.loan += a; G.money += a; AU.pump(); toast('🏦 ' + fmt(a) + HEM + ' 대출', 'good'); again(); });
    box.querySelectorAll('[data-repay]').forEach(b => b.onclick = () => { const a = b.dataset.repay === 'all' ? co.loan : Math.min(5000, co.loan); if (G.money < a) return; G.money -= a; co.loan -= a; if (!co.loan) G.stats.repaid = (G.stats.repaid || 0) + 1; AU.click(); again(); });
  }
  // 기사 트럭 위치 (지도 표시용): 일감 도시들 사이를 오가요
  const cargoCities = O2.CITIES.filter(c => c.svc.includes('cargo'));
  function driverPos(d) {
    if (d.truck < 0) return null;
    if (!d.leg || G.time - d.leg.t0 > d.leg.len / 14 + 25 || G.time < d.leg.t0) {
      const from = d.leg ? d.leg.to : cargoCities[Math.floor(Math.random() * cargoCities.length)].id;
      let to = from; while (to === from) to = cargoCities[Math.floor(Math.random() * cargoCities.length)].id;
      const rt = W.route(from, to); d.leg = {from, to, t0: G.time, len: rt.lanes.reduce((a, L) => a + L.len, 0), ids: rt.lanes.map(L => L.id)};
    }
    let dist = (G.time - d.leg.t0) * 14; const lanes = d.leg.ids.map(i => W.lanes[i]);
    for (const L of lanes) { if (dist <= L.len) { const p = W.lanePoint(L, dist); return {x: p.x, z: p.z}; } dist -= L.len; }
    const c = O2.CITY[d.leg.to]; return {x: c.x, z: c.z};
  }
  // 라디오
  let radT = 20;
  function radioNext() {
    AU.init(); const st = RADIO.next(), S = RADIO.cur();
    toast(S ? '📻 ' + S.name + ' · ' + S.tag : '📻 라디오 끔', S ? 'good' : '', 2000); radT = 3; radioTick(0);
  }
  function radioTick(dt) {
    const el = $('radioTxt'), S = RADIO.cur(); if (!el) return;
    if (!S) { el.classList.add('hidden'); return; }
    radT -= dt; if (radT > 0 && el.textContent) return; radT = 26;
    const news = [];
    G.events.forEach(e => { if (e.k === 'clot') news.push('교통 속보: ' + e.lane.name + '에 혈전! 돌아가세요.'); else if (e.k === 'infec') news.push('뉴스: ' + e.city.name + ' 감염 비상, 백혈구 출동 중. 지원 화물 운임 상승!'); else news.push('심장이 쿵쾅쿵쾅! 아드레날린 시간이에요.'); });
    const bd = CR.bodyAt(G.sched, G.time); news.push('지금 몸은 ' + bd.icon + ' ' + bd.name + ' · ' + bd.note);
    const pick = Math.random() < 0.45 && news.length ? news[Math.floor(Math.random() * news.length)] : '오늘의 상식: ' + CO.FACTS[Math.floor(Math.random() * CO.FACTS.length)];
    el.textContent = '📻 ' + S.name + ' · ' + pick; el.classList.remove('hidden');
  }
  /* ───────── 미러 (운전석 보기): 왼쪽·오른쪽 사이드 미러 + 가운데 백미러 ───────── */
  const MIR = (() => {
    const mk = () => new THREE.WebGLRenderTarget(64, 64);
    const D = [0, 1, 2].map(i => ({i, rt: mk(), cam: new THREE.PerspectiveCamera(i === 1 ? 20 : 30, 1, 0.3, i === 1 ? 220 : 180), box: [0, 0, 1, 1]}));
    const hud = new THREE.Scene(), oc = new THREE.OrthographicCamera(0, 1, 0, -1, -1, 1);
    const frameM = new THREE.MeshBasicMaterial({color: 0x14060a, depthTest: false, depthWrite: false});
    const rimM = new THREE.MeshBasicMaterial({color: 0x6a3040, depthTest: false, depthWrite: false});
    D.forEach(d => {
      const g = new THREE.PlaneGeometry(1, 1), uv = g.attributes.uv;
      for (let k = 0; k < uv.count; k++) uv.setX(k, 1 - uv.getX(k));            // 거울이니까 좌우를 뒤집어요
      d.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({map: d.rt.texture, depthTest: false, depthWrite: false}));
      d.rim = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), rimM);
      d.frame = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), frameM);
      d.rim.renderOrder = 0; d.frame.renderOrder = 1; d.mesh.renderOrder = 2;
      hud.add(d.rim, d.frame, d.mesh);
    });
    let lw = 0, lh = 0, lpr = 0, n = 0;
    function place(d, x, y, w, h, pr) {
      d.box = [x, y, w, h];
      d.mesh.position.set(x + w / 2, -(y + h / 2), 0); d.mesh.scale.set(w, h, 1);
      d.frame.position.copy(d.mesh.position); d.frame.scale.set(w + 8, h + 8, 1);
      d.rim.position.copy(d.mesh.position); d.rim.scale.set(w + 11, h + 11, 1);
      d.cam.aspect = w / h; d.cam.updateProjectionMatrix();
      d.rt.setSize(Math.max(16, Math.round(w * pr)), Math.max(16, Math.round(h * pr)));
    }
    function layout() {
      const W = innerWidth, H = innerHeight, pr = Math.min(1.5, devicePixelRatio || 1) * (q || 1);
      lw = W; lh = H; lpr = pr;
      oc.right = W; oc.bottom = -H; oc.updateProjectionMatrix();
      const root = document.documentElement, strip = H < 520 || root.classList.contains('is-touch');
      if (strip) {   // 휴대폰·태블릿: 화면 위 가운데에 세 개를 나란히
        const cw = Math.min(W * 0.26, 260), ch = Math.round(cw / 3.2), sw = Math.round(ch * 0.9), y = H < 520 ? 50 : 72, cx = (W - cw) / 2;
        place(D[1], cx, y, cw, ch, pr); place(D[0], cx - sw - 12, y, sw, ch, pr); place(D[2], cx + cw + 12, y, sw, ch, pr);
      } else {       // PC: 백미러는 위 가운데, 사이드 미러는 양쪽 옆
        const cw = Math.min(W * 0.28, 380), ch = Math.round(cw / 3.4);
        place(D[1], (W - cw) / 2, 74, cw, ch, pr);
        const sw = Math.round(Math.min(W * 0.11, 150)), sh = Math.round(Math.min(sw * 1.3, H * 0.26)), sy = Math.max(204, Math.round(H * 0.28));
        place(D[0], 14, sy, sw, sh, pr); place(D[2], W - 14 - sw, sy, sw, sh, pr);
      }
    }
    function aim(t) {
      const fx = Math.sin(t.h), fz = Math.cos(t.h), lx = Math.cos(t.h), lz = -Math.sin(t.h), a = 0.09;
      [[D[0], 1], [D[2], -1]].forEach(([d, s]) => {      // s=1 왼쪽, -1 오른쪽
        const px = t.x + fx * 4.9 + lx * 1.62 * s, pz = t.z + fz * 4.9 + lz * 1.62 * s;
        const dx = -fx * Math.cos(a) + lx * s * Math.sin(a), dz = -fz * Math.cos(a) + lz * s * Math.sin(a);
        d.cam.position.set(px, 3.35, pz); d.cam.up.set(0, 1, 0); d.cam.lookAt(px + dx * 10, 2.55, pz + dz * 10);
      });
      let rx, rz, rh;
      if (t.trailer) { rh = t.trailer.heading(); rx = t.trailer.Ax - Math.sin(rh) * (O2.TRAILER.back + 0.4); rz = t.trailer.Az - Math.cos(rh) * (O2.TRAILER.back + 0.4); }
      else { rh = t.h; rx = t.x - fx * 2.7; rz = t.z - fz * 2.7; }
      D[1].cam.position.set(rx, 3.1, rz); D[1].cam.up.set(0, 1, 0); D[1].cam.lookAt(rx - Math.sin(rh) * 10, 2.7, rz - Math.cos(rh) * 10);
    }
    function draw(t) {
      let all = false;
      if (innerWidth !== lw || innerHeight !== lh || Math.abs(Math.min(1.5, devicePixelRatio || 1) * (q || 1) - lpr) > 0.01) { layout(); all = true; }
      aim(t);
      const u = t.model.userData; u.roof.forEach(m => m.visible = true);
      const list = all ? D : n++ % 2 ? [D[0], D[2]] : [D[1]];    // 번갈아 그려서 부담을 줄여요
      list.forEach(d => { renderer.setRenderTarget(d.rt); renderer.render(scene, d.cam); });
      renderer.setRenderTarget(null); u.roof.forEach(m => m.visible = false);
      const ac = renderer.autoClear; renderer.autoClear = false; renderer.clearDepth(); renderer.render(hud, oc); renderer.autoClear = ac;
    }
    return {draw, layout, D};
  })();
  /* ───────── 메인 루프 ───────── */
  let last = performance.now(), saveT = 0, beatT = 0, pulse = 0, navT = 0, mmT = 0, fpsAcc = 0, fpsN = 0, qT = 0, overT = 0, lowFuelWarn = false;
  function frame(now) {
    requestAnimationFrame(frame);
    let dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (G.state === 'play') step(dt);
    else if (G.state !== 'load') { truck.syncModel(0, now / 1000); TF.update(G.state === 'title' ? dt : 0, null, now / 1000); AU.engine(truck.rpm, 0, G.state !== 'title' && G.state !== 'summary'); }
    if (G.state === 'title') { const a = now / 6000; camera.position.set(truck.x + Math.cos(a) * 26, 9, truck.z + Math.sin(a) * 26); camera.up.set(0, 1, 0); camera.lookAt(truck.x, 3, truck.z); }
    // 심장 박동 (화면 효과는 늘)
    beatT += dt; if (beatT > 60 / bpmNow()) { beatT = 0; pulse = 1; if (G.state === 'play') { const hc = O2.CITY.heart, d = Math.hypot(truck.x - hc.x, truck.z - hc.z); AU.beat(Math.max(0.25, 1 - d / 900)); } }
    pulse *= Math.exp(-dt * 5);
    W.tubeMat.emissive.setRGB(0.16 * pulse, 0.02 * pulse, 0.04 * pulse);
    W.monuments.forEach(m => { const u = m.userData; if (u.beat) m.scale.setScalar(1 + 0.09 * pulse); if (u.breathe) m.scale.set(1 + 0.08 * Math.sin(now / 900), 1, 1 + 0.08 * Math.sin(now / 900)); if (u.flex) m.rotation.y += dt * 0.2; });
    pillarM.opacity = 0.16 + 0.08 * Math.sin(now / 300);
    if (arrow.visible) { arrow.material.opacity = 0.65 + 0.3 * Math.sin(now / 200); const o = arrow.userData.o; if (o && o.sign) o.sign.material.color.setHex(Math.sin(now / 200) > 0 ? 0xffffff : 0x9affc8); }
    // 입자
    const fl = nav.loc.lane, fx = fl ? fl.pts[1][0] - fl.pts[0][0] : 0, fz = fl ? fl.pts[1][1] - fl.pts[0][1] : 0, flen = Math.hypot(fx, fz) || 1;
    const dir = fl ? W.lanePoint(fl, nav.loc.s || 0) : null;
    for (let i = 0; i < PN; i++) {
      let x = pPos[i * 3], y = pPos[i * 3 + 1], z = pPos[i * 3 + 2];
      if (dir) { x += dir.dx * dt * 3; z += dir.dz * dt * 3; } y += Math.sin(now / 1000 + i) * dt * 0.2;
      const cx = camera.position.x, cz = camera.position.z;
      if (x - cx > 40) x -= 80; else if (x - cx < -40) x += 80; if (z - cz > 40) z -= 80; else if (z - cz < -40) z += 80;
      pPos[i * 3] = x; pPos[i * 3 + 1] = y; pPos[i * 3 + 2] = z;
    }
    pGeo.attributes.position.needsUpdate = true; void flen;
    // 시간대 밝기
    const hh = (G.time / 60) % 24, dl = hh >= 6.5 && hh < 19 ? 1 : hh >= 19 && hh < 21 ? 1 - (hh - 19) / 2 * 0.6 : hh >= 5 && hh < 6.5 ? 0.4 + (hh - 5) / 1.5 * 0.6 : 0.4;
    hemi.intensity = 0.45 + 0.6 * dl; amb.intensity = 0.12 + 0.15 * dl; sun.intensity = 0.1 + 0.28 * dl;
    tmpC.copy(FOG).multiplyScalar(0.45 + 0.55 * dl); scene.fog.color.copy(tmpC); scene.background.copy(tmpC);
    renderer.render(scene, camera);
    if (cam.mode === 1 && G.set.mir !== false && (G.state === 'play' || G.state === 'modal')) MIR.draw(truck);
    // 화질 자동 조절
    fpsAcc += dt; fpsN++; qT += dt;
    if (qT > 2 && G.set.q === 'auto') { const ms = fpsAcc / fpsN * 1000; if (ms > 24 && q > 0.55) q = Math.max(0.55, q - 0.12); else if (ms < 15 && q < 1) q = Math.min(1, q + 0.06); renderer.setPixelRatio(basePR * q); resize(); fpsAcc = 0; fpsN = 0; qT = 0; }
    else if (G.set.q === 'high' && q !== 1) { q = 1; renderer.setPixelRatio(basePR); resize(); }
  }
  const tmpC = new THREE.Color();

  function step(dt) {
    const now = performance.now() / 1000;
    G.time += dt;
    // 입력 모으기
    let steer = 0;
    if (keys.KeyA || keys.ArrowLeft) steer += 1; if (keys.KeyD || keys.ArrowRight) steer -= 1;
    let analog = false;
    if (steerTouch !== null || Math.abs(wRot) > 0.01) { if (steerTouch === null) wRot *= Math.exp(-dt * 6); steer = Math.max(-1, Math.min(1, -wRot / 2.3)); analog = true; }
    wheel.style.transform = 'rotate(' + wRot + 'rad)';
    const thr = Math.max(keys.KeyW || keys.ArrowUp ? 1 : 0, gasT), brk = Math.max(keys.KeyS || keys.ArrowDown ? 1 : 0, brkT);
    if (thr > 0 && truck.park) { truck.park = false; AU.hiss(); }
    // 역주행 · 제한 속도
    const loc = nav.loc; let env = {governor: (truck.dmg > 50 ? 21 : 25) + (hasEv('adren') ? 2.8 : 0), trailers: G.trailers.filter(t => !t.attached)};
    G.wrong = false;
    if (loc.lane && Math.abs(truck.v) > 1.5) { const vx = Math.sin(truck.h) * truck.v, vz = Math.cos(truck.h) * truck.v; if ((vx * loc.dx + vz * loc.dz) / Math.abs(truck.v) < -0.5) { G.wrong = true; env.resist = 2.2; env.governor = 8; } }
    if (G.wrong) { G.wrongT = (G.wrongT || 0) + dt; if (G.wrongT > 4 && !G.wrongFined) { G.wrongFined = true; ticket(250, '역주행'); } } else { G.wrongT = 0; G.wrongFined = false; }
    $('warn').textContent = G.wrong ? '⛔ 역주행! 혈류 반대 방향이에요' : truck.fuel <= 0 ? '⚡ ATP가 바닥났어요 · 메뉴 → 응급 견인' : truck.jack ? '⚠️ 트레일러가 너무 꺾였어요' : '';
    $('warn').classList.toggle('on', G.wrong || truck.fuel <= 0 || !!truck.jack);
    // 깜빡이 자동 꺼짐
    if (truck.blink) { if (Math.abs(truck.steer) > 0.2) G.blinkArm = true; else if (G.blinkArm && Math.abs(truck.steer) < 0.04) { truck.blink = 0; G.blinkArm = false; } }
    const r = truck.update(dt, {thr, brk, steer, analog}, env);
    phase2(dt, loc);
    if (r.hit > 2.2 || r.thit > 1.2) { AU.thud(Math.max(r.hit, r.thit)); if (r.hit > 5) toast('쾅! 세포막 손상 ' + Math.round(truck.dmg) + '%', 'bad', 1400); }
    // 교통
    TF.update(dt, TF.obstacles(truck), now);
    const c = TF.collide(truck);
    if (c.px || c.pz) {
      const n = W.resolve(truck.x + c.px * 0.7, truck.z + c.pz * 0.7, 0.1); truck.x = n[0]; truck.z = n[1];
      if (c.hit > 3) { truck.v *= 0.55; truck.dmg = Math.min(100, truck.dmg + (c.hit - 3) * 0.6); if (truck.trailer) truck.trailer.dmg = Math.min(100, truck.trailer.dmg + (c.hit - 3) * 0.8); AU.thud(c.hit); toast('혈구와 부딪혔어요!', 'bad', 1200); }
    }
    truck.syncModel(dt, now);
    G.trailers.forEach(t => { if (!t.attached) t.sync(); });
    // 내비 · 상황
    navT -= dt; if (navT <= 0) { navT = 0.3; updateNav(); }
    context();
    // 과속 안내
    const kmh = Math.abs(truck.v) * 3.6, lim = loc.lane ? limitOf(loc.lane) : 40;
    if (kmh > lim + 8) { overT += dt; if (overT > 3 && !G.overWarned) { G.overWarned = true; toast('과속! 여기는 ' + lim + 'km/h 길이에요', 'bad'); AU.warn(); } } else { overT = 0; if (kmh < lim) G.overWarned = false; }
    if (truck.fuel < 15 && !lowFuelWarn) { lowFuelWarn = true; toast('ATP가 15% 남았어요 · ⚡충전소를 찾으세요', 'bad', 3500); AU.warn(); } else if (truck.fuel > 30) lowFuelWarn = false;
    // 하루 시간
    if (G.time >= D.end && !G.over) {
      G.over = true; AU.warn();
      if (G.job && G.job.state === 'haul') toast('퇴근 시간! 지금 화물만 23시 전까지 배송하고 퇴근해요 (야근)', 'gold', 5000);
      else { toast('퇴근 시간이에요! 오늘 근무를 결산해요', 'gold', 3000); G.endPending = 2.5; }
    }
    if (G.endPending > 0) { G.endPending -= dt; if (G.endPending <= 0) endDay(); }
    if (G.time >= D.hard && G.state === 'play') endDay();
    if (G.tut === 4) { G.tutT = (G.tutT || 12) - dt; if (G.tutT <= 0) G.tut = 5; }
    if (banT > 0) { banT -= dt; if (banT <= 0) $('banner').classList.remove('on'); }
    updateCamera(dt);
    updateHUD(dt);
    mmT -= dt; if (mmT <= 0) { mmT = 0.08; drawMini(); }
    AU.engine(truck.rpm, truck.thr, true);
    saveT += dt; if (saveT > 15) { saveT = 0; save(); }
    radioTick(dt);
  }

  /* ───────── 첫 화면 ───────── */
  function title() {
    G.state = 'title'; $('title').classList.remove('hidden'); $('hud').classList.add('hidden'); $('touch').classList.add('hidden');
    const d = load(), tb = $('tBtns');
    tb.innerHTML = (d ? `<button class="btn g" id="tC" type="button">▶ 이어서 근무 (${d.day}일차 · ${fmt(d.money)}${HEM})</button><button class="btn" id="tN" type="button">새로 시작</button>` : `<button class="btn g" id="tN" type="button">▶ 첫 출근하기</button>`) +
      `<button class="btn" id="tH" type="button">🎮 조작법 · 규칙</button><button class="btn" id="tQ" type="button">🏠 허브로</button>`;
    if (d) $('tC').onclick = () => { applySave(d); go(); };
    $('tN').onclick = () => { if (d && !confirm('저장된 근무 기록이 지워져요. 새로 시작할까요?')) return; startNew(); go(); };
    $('tH').onclick = () => showHelp(true); $('tQ').onclick = () => { location.href = '../index.html'; };
    // 배경: 폐 광장
    if (!d) { const c = O2.CITY.lung; truck.x = c.x + 22; truck.z = c.z - 18; truck.h = Math.atan2(-1, 0.3); }
    else { truck.x = d.truck.x; truck.z = d.truck.z; truck.h = d.truck.h; }
    truck.syncModel(0, 0);
  }
  function go() {
    AU.init(); AU.setOn(G.set.sound); $('bSnd').textContent = G.set.sound ? '🔊' : '🔇'; q = G.set.q === 'low' ? 0.6 : 1;
    $('title').classList.add('hidden'); closeModal(); $('hud').classList.remove('hidden'); if (isTouch()) $('touch').classList.remove('hidden');
    truck.auto = G.set.auto; refreshTruck(); G.state = 'play'; cam.init = false; nav.lastCity = null; nav.lastLane = null; G.over = G.time >= D.end;
    if (!G.ds.km0) G.ds.km0 = truck.odo;
    updateNav(); banner(G.day + '일차 · ' + clockTxt(G.time), '퇴근 시간 20:00 · 오늘도 산소를 부탁해요!'); save();
  }
  window.ILOG_WATCH = () => ({state: G.state, day: G.day, time: Math.round(G.time), money: Math.round(G.money), kmh: Math.round(Math.abs(truck.v) * 3.6), job: G.job ? G.job.cargo + '>' + G.job.to + ':' + G.job.state : '-'});
  Object.assign(G, {MIR, showCompany, showAch, checkAch, coDay, radioNext, driverPos, showGarage, showCareer, startEvent, gainXp, checks, refreshTruck, truck, nav, cam, scene, camera, renderer, acceptJob, couple, deliver, bestBay, endDay, board, save, load, startNew, go, step, updateNav, keys, tow, cancelJob, showBoard});

  resize();
  requestAnimationFrame(t => { last = t; requestAnimationFrame(frame); });
  $('loading').classList.add('hidden');
  title();
})();
