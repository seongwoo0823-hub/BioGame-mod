'use strict';
/* 생명 유전 — 캠페인: 타이틀 · 마을 · 연구 · 카페 · 은행 · 조합 회관 · 화석 전시관 · 땅 경매 · 결산 · 지분 경매 · 끝 */
const LAST_YEAR = 5, SHARES = 10, WIN_SH = 6;
function newCamp() {
  const seed = (Math.random() * 1e9) | 0, R = rng(seed), raw = [];
  for (let r = 0; r < MAP_R; r++) for (let q = 0; q < MAP_C; q++) raw.push(R());
  const parcels = [];
  for (let r = 0; r < MAP_R; r++) for (let q = 0; q < MAP_C; q++) { // 이웃과 섞어 부드러운 매장량
    let s = 0, n = 0; for (let y = r - 1; y <= r + 1; y++) for (let x = q - 1; x <= q + 1; x++) if (x >= 0 && y >= 0 && x < MAP_C && y < MAP_R) { const w = x === q && y === r ? 2 : 1; s += raw[y * MAP_C + x] * w; n += w; }
    const z = q < 3 ? 0 : q < 6 ? 1 : 2, v = clamp((s / n - 0.5) * 2.2 + 0.5, 0, 1);
    parcels.push({z, seed: (R() * 1e9) | 0, res: Math.round(10 + v * 62 + R() * 8), mined: 0, owner: -1, hint: 0}); }
  const rivals = PEOPLE.slice(1).map((p, i) => ({i: i + 1, money: 2500, skill: 0.45 + i * 0.12 + R() * 0.1, out: false, last: 0, parcel: -1}));
  return {v: 1, seed, year: 1, money: 2500, loan: 0, res: {}, fos: [], shown: [], parcels, bonus: null, bonusUsed: false, rivals, shares: [0, 0, 0, 0], sold: 0,
    perk: {}, visitor: null, tipFree: 1, buyFossil: 1, tut: 1, phase: 'town', cur: -1, money0: 2500, hist: [], seenZone: [1, 0, 0]};
}
const who = i => i === 0 ? PEOPLE[0] : PEOPLE[i];
const totalMoney = i => i === 0 ? CAMP.money : CAMP.rivals[i - 1].money;
function faceCv(p, sz, bg) { const c = document.createElement('canvas'); c.width = 16; c.height = 16; c.className = 'face'; drawFace(c, p, bg); if (sz) c.style.width = c.style.height = sz + 'px'; return c; }

// ---------- 화면 전환 ----------
let SCR = 'title';
function show(id) { SCR = id; $('#toast').classList.remove('on'); $$('.scr').forEach(s => s.classList.toggle('on', s.id === id)); $('#app').style.visibility = id === 'dig' ? 'visible' : 'hidden';
  if (id === 'dig') { requestAnimationFrame(resize); } SND.setMode(id === 'dig' ? 'dig' : 'town'); }
function goPhase(ph) { CAMP.phase = ph; saveCamp(); if (ph === 'town') townShow(); else if (ph === 'map') mapShow(); }

// ---------- 타이틀 ----------
function titleShow() { show('title'); const c = loadCamp(); $('#tCont').hidden = !c || c.phase === 'end'; if (c && c.phase !== 'end') $('#tCont').querySelector('small').textContent = c.year + '년째 · ' + money(c.money); }
$('#tNew').onclick = () => { SND.init(); const go = () => { CAMP = newCamp(); saveCamp(); townShow(); setTimeout(() => modal(`<h3>생명 유전에 오신 걸 환영해요!</h3><p>미생물이 만든 귀한 <b style="color:#e8b838">배양액</b>이 땅속 곳곳에 고여 있어요. 해마다 땅을 빌려 뽑아 올리고 두 회사에 팔아 돈을 모아요.</p><p>연말마다 <b>바이오 조합 지분</b> 경매가 열려요. <b>지분 6주(60%)</b>를 먼저 모으거나 ${LAST_YEAR}년 뒤 가장 많이 가진 사람이 조합장이 돼요!</p><div class="row">${'<button class="bt" data-close>시작!</button>'}</div>`), 200); };
  if (loadCamp() && loadCamp().phase !== 'end') confirmBox('저장된 게임을 지우고 새로 시작할까요?', go); else go(); };
$('#tCont').onclick = () => { SND.init(); CAMP = loadCamp(); if (!CAMP) return titleShow(); resumeCamp(); };
$('#tHelp').onclick = () => helpBox(); $('#tOpt').onclick = () => optBox();
function resumeCamp() { if (CAMP.phase === 'dig' && CAMP.cur != null) { CAMP.money = CAMP.money0; startDig(CAMP.cur, true); } else if (CAMP.phase === 'map') mapShow(); else if (CAMP.phase === 'report' || CAMP.phase === 'stock') { stockStart(); } else townShow(); }
function confirmBox(q, yes, no) { modal(`<h3>확인</h3><p>${q}</p><div class="row"><button class="bt red" data-yes>예</button><button class="bt alt" data-close>아니요</button></div>`, no); $('#modal [data-yes]').onclick = () => { $('#modal')._close = null; closeModal(); yes(); }; }
$('#modal').addEventListener('click', e => { if (e.target.closest('[data-close]') || e.target.id === 'modal') { SND.click(); closeModal(); } });

function helpBox() { modal(`<h3>하는 방법</h3><div class="help">
  <h4>한 해의 흐름</h4><ul><li><b>마을</b>에서 연구를 사고, 카페 손님의 도움을 받고, 은행에서 돈을 빌려요.</li><li><b>땅 고르기</b>: 지도에서 땅을 골라 경매로 빌려요. 경쟁자가 비싸게 부르면 좋은 땅일지도!</li><li><b>시추</b>: 1월~12월 동안 배양액을 뽑아 팔아요.</li><li><b>결산 → 지분 경매</b>: 값이 점점 내려가요. 먼저 누른 사람이 그 값에 지분 1주를 사요.</li></ul>
  <h4>시추 판</h4><ul><li><b>탐지견</b>이 걸으며 냄새를 맡아 노란 점으로 알려 줘요. <b>두더지</b>는 누른 곳으로 곧게 파며 주변을 보여 줘요. 보이는 <b>화석</b>을 누르면 두더지가 곧장 파서 캐 와요(연구 필요). <b>스캐너</b>는 꾹 눌러 범위를 키워요.</li>
  <li><b>추출기</b>를 짓고 [관 뻗기]로 땅속에 경유점을 찍어 관을 파요. 관이 배양액층 어디든 닿으면 끝까지 뽑아요. 다른 관의 마디를 누르면 이어져요.</li>
  <li>관 위를 누르면 이음 마디가 생겨요. 마디·추출기의 <b>밸브</b>를 잠그면 흐름이 막혀요.</li>
  <li><b>수레</b>를 끌어 추출기에 놓으면 싣고, 회사에 놓으면 팔아요. 저장 칸이 넘치면 수레·<b>저장고</b>에 옮겨요.</li>
  <li>회사 시세는 계속 변해요. 많이 팔면 잠시 내려가요. <b>독점 계약</b>은 일찍 할수록 계약금이 커요.</li>
  <li><b>바이오가스</b>: 회사 가스 접속구로 보내면 시세가 크게 올라요. 추출기와 이어지면 가스가 새니 밸브를 잠가요. 추출기·배양액층·가스층을 함께 이으면 배양액이 빠르게 밀려 나와요(넘치면 벌금).</li>
  <li><b>열수 분출구</b>(지열관 연구): 이은 관이 달아올라 송액량 최대 1.5배. 잠근 밸브로 열을 모아 가스층을 키우거나 배양액을 가스로 바꿔요.</li></ul>
  <h4>보너스 (각 $1,000)</h4><p>모든 배양액 추출 · 모두 판매 · 12월 전 조기 종료 · 바이오가스 모두 활용</p>
  <h4>조작</h4><p>끌기: 화면 이동 · 마우스 휠/←→: 좌우 · ↑↓/Shift+휠: 위아래 · 1·2·3: 속도 · Space/Esc: 일시정지 · Enter: 관 파기 시작</p></div><div class="row"><button class="bt" data-close>알겠어요</button></div>`); }
function optBox() { const ck = k => OPT[k] ? 'checked' : ''; modal(`<h3>설정</h3><label class="opt">배경 음악 <input type="checkbox" data-o="mus" ${ck('mus')}></label><label class="opt">효과음 <input type="checkbox" data-o="sfx" ${ck('sfx')}></label><label class="opt">진동 <input type="checkbox" data-o="vib" ${ck('vib')}></label>
  ${CAMP && CAMP.phase !== 'end' ? `<label class="opt">첫 해 안내 다시 보기 <input type="checkbox" data-o="tut" ${CAMP.tut ? 'checked' : ''}></label>` : ''}<div class="row"><button class="bt" data-close>닫기</button></div>`);
  $$('#modal [data-o]').forEach(i => i.onchange = () => { if (i.dataset.o === 'tut') { CAMP.tut = i.checked ? 1 : 0; if (D.on) { D.tut = i.checked ? 0 : -1; tutUpd(); } saveCamp(); return; } OPT[i.dataset.o] = i.checked ? 1 : 0; saveOpt(); SND.init(); SND.setOpt(); }); }

// ---------- 마을 ----------
const townCv = $('#townCv'), tcx = townCv.getContext('2d');
function rivalBar(el) { el.innerHTML = ''; [0, 1, 2, 3].forEach(i => { const r = i ? CAMP.rivals[i - 1] : null, p = who(i), d = document.createElement('div'); d.className = 'rv' + (r && r.out ? ' out' : '') + (i === 0 ? ' me' : '');
  d.appendChild(faceCv(p)); d.insertAdjacentHTML('beforeend', `<div><b style="color:${p.c}">${p.n}</b><small>${money(totalMoney(i))}</small><span class="sh">${'<i class="on"></i>'.repeat(CAMP.shares[i])}${'<i></i>'.repeat(Math.max(0, WIN_SH - CAMP.shares[i]))}</span></div>`); el.appendChild(d); }); }
function townShow() {
  show('town'); CAMP.phase = 'town';
  if (!CAMP.visitor) { const R = rng(CAMP.seed + CAMP.year * 17), k = pick(['fix', 'insure', 'interest', 'hint'], R); CAMP.visitor = {k, cost: {fix: 500 + CAMP.year * 100, insure: 400 + CAMP.year * 80, interest: 300, hint: 0}[k], side: R() < 0.5 ? 0 : 1, done: 0}; }
  saveCamp(); $('#tYear').textContent = CAMP.year + '년째'; $('#tYearSub').textContent = `${LAST_YEAR}년 중 · 남은 지분 ${SHARES - CAMP.sold}주`; $('#tMoney').textContent = money(CAMP.money) + (CAMP.loan ? ` (빚 ${money(CAMP.loan)})` : '');
  rivalBar($('#tRivals'));
  const bb = $('#tBld'); bb.innerHTML = ''; for (const s of TOWN_SPOTS) { const b = BUILDINGS[s.k], el = document.createElement('button'); el.className = 'bld'; el.dataset.b = s.k;
    const dot = (s.k === 'cafe' && !CAMP.visitor.done) || (s.k === 'hall' && CAMP.tipFree) ? '<em>!</em>' : ''; el.innerHTML = `<b>${b.n}</b>${dot}`; el.onclick = () => openBld(s.k); bb.appendChild(el); }
  if (CAMP.tut && CAMP.year === 1 && !CAMP.townTold) { CAMP.townTold = 1; toastT2('건물을 둘러본 뒤 [땅 고르러 가기]를 눌러요'); } }
const toastT2 = m => toast(m);
townCv.addEventListener('click', e => { const r = townCv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * TOWN_W; const s = TOWN_SPOTS.find(s => x >= s.x - 2 && x <= s.x + s.w + 2); if (s) openBld(s.k); });
$('#tGo').onclick = () => { SND.click(); goPhase('map'); };
$('#tMenu').onclick = () => pauseBox();
function head(k) { const b = BUILDINGS[k], n = NPC[b.who]; return `<div class="npc"><canvas data-face="${b.who}" width="16" height="16"></canvas><div><h3>${b.n}</h3><p class="mut">${n.n} · ${b.d}</p></div></div>`; }
function paintFaces() { $$('#modal canvas[data-face]').forEach(c => drawFace(c, NPC[c.dataset.face])); }
function openBld(k) { SND.click(); let h = head(k);
  if (k === 'stable' || k === 'shop' || k === 'lab') { h += '<div class="rlist">' + RESEARCH.filter(r => r.b === k).map(r => { const own = has(r.k), lock = r.req && !has(r.req);
      return `<div class="ri ${own ? 'own' : ''}"><div><b>${r.n}</b><p>${r.d}</p>${lock ? `<small>먼저: ${RESEARCH.find(x => x.k === r.req).n}</small>` : ''}</div>${own ? '<span class="okk">보유</span>' : `<button class="bt gold" data-buy="${r.k}" ${lock || CAMP.money < r.cost ? 'disabled' : ''}>${money(r.cost)}</button>`}</div>`; }).join('') + '</div>'; }
  else if (k === 'cafe') { const v = CAMP.visitor, T = {fix: ['최저가 보증 상인', `올해 ${v.side ? '오른쪽 식품 공장' : '왼쪽 제약 회사'}의 시세가 기본값의 85% 아래로 떨어지지 않게 보증해 줘요.`], insure: ['유출 보험 설계사', '올해 배양액 유출 벌금을 모두 면제해 줘요.'], interest: ['친절한 은행원 친구', '올해 은행 이자를 10% → 3%로 낮춰 줘요.'], hint: ['떠돌이 화석 수집가', '화석 하나를 주면 아직 아무도 캐지 않은 풍부한 땅을 알려 줘요.']}[v.k];
    h += `<div class="card in"><b>오늘의 손님: ${T[0]}</b><p>${T[1]}</p>${v.done ? '<p class="okk">거래를 마쳤어요. 내년에 또 와요!</p>' : v.k === 'hint' ? `<button class="bt gold" data-cafe ${CAMP.fos.length ? '' : 'disabled'}>화석 하나 주기 (${CAMP.fos.length}개 보유)</button>` : `<button class="bt gold" data-cafe ${CAMP.money < v.cost ? 'disabled' : ''}>${money(v.cost)}에 부탁하기</button>`}</div>`; }
  else if (k === 'bank') { const rate = CAMP.perk.interest ? 3 : 10, room = 10000 - CAMP.loan;
    h += `<p>지금 빚: <b>${money(CAMP.loan)}</b> · 이자 ${rate}% · 연말 결산 때 이자와 함께 자동으로 갚아요.</p><div class="row">${[1000, 3000, 5000].map(a => `<button class="bt" data-loan="${a}" ${a > room ? 'disabled' : ''}>${money(a)} 빌리기</button>`).join('')}</div>${CAMP.loan ? `<div class="row"><button class="bt alt" data-repay ${CAMP.money < CAMP.loan ? 'disabled' : ''}>지금 모두 갚기 (이자 없이)</button></div>` : ''}<p class="mut">한도 $10,000</p>`; }
  else if (k === 'hall') { const ord = [0, 1, 2, 3].sort((a, b) => CAMP.shares[b] - CAMP.shares[a] || totalMoney(b) - totalMoney(a));
    h += `<p>바이오 조합 지분 ${SHARES}주 중 <b>${CAMP.sold}</b>주가 팔렸어요. <b>${WIN_SH}주</b>를 먼저 모으면 조합장!</p><div class="tbl">${ord.map(i => `<div><span style="color:${who(i).c}">${who(i).n}${i && CAMP.rivals[i - 1].out ? ' (탈락)' : ''}</span><b>${CAMP.shares[i]}주</b><small>${money(totalMoney(i))}</small></div>`).join('')}</div>
      <div class="card in"><b>조합장의 조언</b><p id="tipTx">${CAMP.lastTip || '무엇이든 물어보게.'}</p><div class="row"><button class="bt" data-tip>${CAMP.tipFree ? '조언 듣기 (무료)' : '조언 듣기 $100'}</button><button class="bt gold" data-rich ${CAMP.money < 400 ? 'disabled' : ''}>풍부한 땅 귀띔 $400</button></div></div>`; }
  else if (k === 'museum') { const own = CAMP.fos, sh = new Set(CAMP.shown);
    h += `<div class="fos">${FOSSILS.map((f, i) => `<div class="${sh.has(i) ? 'on' : ''}"><canvas data-fos="${i}" width="10" height="10"></canvas><small>${sh.has(i) ? f.n : '???'}</small></div>`).join('')}</div>
      <p class="mut">지역마다 3종을 모두 전시하면 감정사가 다음 지역의 풍부한 땅을 알려 줘요. 9종을 모두 모으면 특별한 땅이 열려요!</p>
      ${own.length ? '<h4>가지고 있는 화석</h4>' + own.map((id, j) => `<div class="ri"><div><b>${FOSSILS[id].n}</b></div><div class="row0">${sh.has(id) ? '' : `<button class="bt" data-show="${j}">전시</button>`}<button class="bt alt" data-sell="${j}">${money(450)}에 팔기</button></div></div>`).join('') : '<p>캐 온 화석이 없어요. 두더지로 보이는 화석을 눌러 캐 와요.</p>'}
      ${CAMP.buyFossil ? (() => { const miss = FOSSILS.map((f, i) => i).filter(i => !sh.has(i) && !own.includes(i) && CAMP.year >= ZONE_YEAR[FOSSILS[i].z]); return miss.length ? `<div class="card in"><b>감정사의 소장품</b><p>${FOSSILS[miss[0]].n}을(를) 팔 수 있대요.</p><button class="bt gold" data-bfos="${miss[0]}" ${CAMP.money < 1200 ? 'disabled' : ''}>${money(1200)}에 사기</button></div>` : ''; })() : ''}`; }
  modal(h + '<div class="row"><button class="bt alt" data-close>나가기</button></div>', () => townShow()); paintFaces(); $$('#modal canvas[data-fos]').forEach(c => { const x = c.getContext('2d'), i = +c.dataset.fos; x.clearRect(0, 0, 10, 10); if (new Set(CAMP.shown).has(i)) drawFossil(x, 0, 0, i, 1); else { x.fillStyle = '#3a2a3a'; x.fillRect(2, 2, 6, 6); } });
  const M = $('#modal'), re = () => { saveCamp(); M._close = null; openBld(k); };
  M.querySelectorAll('[data-buy]').forEach(b => b.onclick = () => { const r = RESEARCH.find(x => x.k === b.dataset.buy); if (CAMP.money < r.cost) return; CAMP.money -= r.cost; CAMP.res[r.k] = 1; SND.buy(); toastT2(r.n + ' 연구 완료!'); re(); });
  const cf = M.querySelector('[data-cafe]'); if (cf) cf.onclick = () => { const v = CAMP.visitor; if (v.k === 'hint') { CAMP.fos.splice(0, 1); hintRich(-1, '화석 수집가'); } else { if (CAMP.money < v.cost) return; CAMP.money -= v.cost; if (v.k === 'fix') CAMP.perk.fix = {side: v.side, k: 0.85}; else CAMP.perk[v.k] = 1; } v.done = 1; SND.buy(); re(); };
  M.querySelectorAll('[data-loan]').forEach(b => b.onclick = () => { const a = +b.dataset.loan; CAMP.loan += a; CAMP.money += a; SND.coin(); re(); });
  const rp = M.querySelector('[data-repay]'); if (rp) rp.onclick = () => { CAMP.money -= CAMP.loan; CAMP.loan = 0; SND.coin(); re(); };
  const tp = M.querySelector('[data-tip]'); if (tp) tp.onclick = () => { if (!CAMP.tipFree) { if (CAMP.money < 100) { SND.err(); return; } CAMP.money -= 100; } CAMP.tipFree = 0; CAMP.lastTip = pick(TIPS); SND.click(); re(); };
  const rc = M.querySelector('[data-rich]'); if (rc) rc.onclick = () => { if (CAMP.money < 400) return; CAMP.money -= 400; hintRich(-1, '백 조합장'); re(); };
  M.querySelectorAll('[data-show]').forEach(b => b.onclick = () => { const id = CAMP.fos.splice(+b.dataset.show, 1)[0]; CAMP.shown.push(id); SND.win(); museumCheck(FOSSILS[id].z); re(); });
  M.querySelectorAll('[data-sell]').forEach(b => b.onclick = () => { CAMP.fos.splice(+b.dataset.sell, 1); CAMP.money += 450; SND.coin(); re(); });
  const bf = M.querySelector('[data-bfos]'); if (bf) bf.onclick = () => { if (CAMP.money < 1200) return; CAMP.money -= 1200; CAMP.fos.push(+bf.dataset.bfos); CAMP.buyFossil = 0; SND.buy(); re(); };
}
function hintRich(zone, src) { const open = CAMP.parcels.map((p, i) => [p, i]).filter(([p]) => !p.mined && p.owner < 0 && !p.hint && (zone >= 0 ? p.z === zone : CAMP.year >= ZONE_YEAR[p.z]));
  if (!open.length) { toastT2('더 알려 줄 땅이 없대요'); return; } open.sort((a, b) => b[0].res - a[0].res); const [p, i] = open[Math.floor(Math.random() * Math.min(3, open.length))]; p.hint = 1;
  banner(src + '의 귀띔', `지도 ${String.fromCharCode(65 + Math.floor(i / MAP_C))}${i % MAP_C + 1} 땅에 배양액 약 ${p.res},000이 있대요! ★`); saveCamp(); }
function museumCheck(z) { const sh = new Set(CAMP.shown); if ([0, 1, 2].every(k => sh.has(z * 3 + k))) { if (z < 2) hintRich(z + 1, '로이 감정사'); else hintRich(-1, '로이 감정사'); }
  if (sh.size >= 9 && !CAMP.bonus) { CAMP.bonus = {z: 2, seed: CAMP.seed ^ 777, res: 110, bonus: 1}; banner('전설의 화석 수집!', '9종을 모두 모았어요! 지도에 특별한 땅이 열렸어요'); } }

// ---------- 지도 · 땅 경매 ----------
const mapCv = $('#mapCv'), mcx = mapCv.getContext('2d'); let mapSel = -1;
function mapShow() { show('mapS'); CAMP.phase = 'map'; mapSel = -1; saveCamp(); $('#mYear').textContent = CAMP.year + '년째 땅 고르기'; $('#mMoney').textContent = money(CAMP.money); $('#mBonus').hidden = !(CAMP.bonus && !CAMP.bonusUsed); mapInfo(); }
const pName = i => String.fromCharCode(65 + Math.floor(i / MAP_C)) + (i % MAP_C + 1);
function parcelOK(p) { return !p.mined && p.owner < 0 && CAMP.year >= ZONE_YEAR[p.z]; }
mapCv.addEventListener('click', e => { const r = mapCv.getBoundingClientRect(), q = Math.floor((e.clientX - r.left) / r.width * MAP_C), rr = Math.floor((e.clientY - r.top) / r.height * MAP_R); if (q < 0 || rr < 0 || q >= MAP_C || rr >= MAP_R) return; mapSel = rr * MAP_C + q; SND.click(); mapInfo(); });
function mapInfo() { const el = $('#mInfo'); if (mapSel < 0) { el.innerHTML = `<p>지도에서 빌릴 땅을 눌러요. <b style="color:var(--hi)">★</b>는 귀띔받은 땅, 어두운 곳은 아직 열리지 않은 지역이에요.</p><p class="mut">${ZONES.map((z, i) => `${['왼쪽', '가운데', '오른쪽'][i]}: ${z.n} (${ZONE_YEAR[i]}년째부터)`).join(' · ')}</p>`; return; }
  const p = CAMP.parcels[mapSel], z = ZONES[p.z], open = CAMP.year >= ZONE_YEAR[p.z];
  el.innerHTML = `<h3>${pName(mapSel)} · ${z.n}</h3><p class="mut">${z.d}</p><p>${p.mined ? `이미 캔 땅 · 매장량 ${p.res},000` : p.hint ? `★ 귀띔: 배양액 약 <b>${p.res},000</b>` : '매장량: 알 수 없음'}${z.mul > 1 ? ` · 시세 ×${z.mul}` : ''}</p>
    <div class="row">${!open ? `<button class="bt" disabled>${ZONE_YEAR[p.z]}년째에 열려요</button>` : p.mined ? '<button class="bt" disabled>빌릴 수 없어요</button>' : `<button class="bt gold" id="mBid">경매 시작 (시작가 ${money(startBid(p))})</button>`}</div>`;
  const b = $('#mBid'); if (b) b.onclick = () => auction(mapSel); }
$('#mBack').onclick = () => { SND.click(); goPhase('town'); };
$('#mBonus').onclick = () => { if (!CAMP.bonus || CAMP.bonusUsed) return; confirmBox('전설의 땅(화산 지대, 아주 풍부함)을 경매 없이 올해 빌릴까요?', () => { CAMP.bonusUsed = true; rivalsPick(); startDig(-1); }); };
const startBid = p => 200 + p.z * 250;
function rivalValue(r, p) { const est = p.res * (0.75 + rng(p.seed + r.i)() * 0.5 * (1.4 - r.skill)); return Math.min(r.money * 0.42, startBid(p) + est * (9 + r.skill * 9) * ZONES[p.z].mul); }
let AU = null;
function auction(pi) { const p = CAMP.parcels[pi], live = CAMP.rivals.filter(r => !r.out); AU = {pi, p, price: startBid(p), lead: -1, t: 0, quiet: 0, max: live.map(r => [r.i, rivalValue(r, p)]), done: false};
  modal(`<h3>땅 경매 · ${pName(pi)}</h3><div class="auc"><div class="ap" id="aP"></div><div class="al" id="aL"></div><div class="arv" id="aRv"></div><div class="gauge"><b id="aG"></b></div></div><div class="row"><button class="bt gold" id="aBid"></button><button class="bt alt" id="aQuit">포기</button></div><p class="mut">아무도 더 부르지 않으면 가장 높게 부른 사람이 빌려요.</p>`, () => { if (AU && !AU.done) AU = null; });
  const bar = $('#aRv'); [0, 1, 2, 3].forEach(i => { if (i && CAMP.rivals[i - 1].out) return; const d = document.createElement('div'); d.dataset.i = i; d.appendChild(faceCv(who(i))); d.insertAdjacentHTML('beforeend', `<small>${who(i).n}</small><em></em>`); bar.appendChild(d); });
  $('#aBid').onclick = () => { if (!AU || AU.done) return; const nb = AU.lead < 0 && AU.price === startBid(p) ? AU.price : AU.price + 100; if (CAMP.money < nb) { SND.err(); toast('돈이 모자라요'); return; } AU.price = nb; AU.lead = 0; AU.quiet = 0; SND.gavel(); aucUI('나: ' + money(nb)); };
  $('#aQuit').onclick = () => { if (!AU) return; AU.done = true; AU = null; closeModal(); SND.click(); toast('경매를 포기했어요. 다른 땅을 골라요'); };
  aucUI(); }
function aucUI(msg) { if (!AU) return; const nb = AU.lead < 0 && AU.price === startBid(AU.p) ? AU.price : AU.price + 100; $('#aP').textContent = money(AU.price); $('#aL').textContent = msg || (AU.lead < 0 ? '아직 아무도 부르지 않았어요' : who(AU.lead).n + '이(가) 가장 높게 불렀어요');
  const b = $('#aBid'); b.textContent = AU.lead === 0 ? '내가 최고가!' : money(nb) + ' 부르기'; b.disabled = AU.lead === 0 || CAMP.money < nb; $$('#aRv > div').forEach(d => d.classList.toggle('lead', +d.dataset.i === AU.lead)); }
function aucTick(dt) { if (!AU || AU.done) return; AU.t += dt; AU.quiet += dt; const g = $('#aG'); if (g) g.style.width = clamp(AU.quiet / 3.2, 0, 1) * 100 + '%';
  if (AU.t > 0.9) { AU.t = 0; const want = AU.max.filter(([i, v]) => i !== AU.lead && v >= (AU.lead < 0 ? AU.price : AU.price + 100)); if (want.length && Math.random() < 0.75) { const [i] = pick(want); AU.price = AU.lead < 0 ? AU.price : AU.price + 100; AU.lead = i; AU.quiet = 0; SND.gavel();
    const em = $(`#aRv > div[data-i="${i}"] em`); if (em) { em.textContent = pick(PEOPLE[i].say); em.classList.add('on'); setTimeout(() => em.classList.remove('on'), 1100); } aucUI(); } }
  if (AU.quiet > 3.2 && AU.lead >= 0) { const A = AU; A.done = true; AU = null;
    if (A.lead === 0) { CAMP.money -= A.price; A.p.owner = 0; closeModal(); SND.win(); banner('낙찰!', `${pName(A.pi)} 땅을 ${money(A.price)}에 빌렸어요`); rivalsPick(); setTimeout(() => startDig(A.pi), 900); }
    else { const r = CAMP.rivals[A.lead - 1]; r.money -= A.price; r.parcel = A.pi; r.paid = A.price; A.p.owner = A.lead; closeModal(); SND.lose(); toast(who(A.lead).n + '이(가) ' + money(A.price) + '에 가져갔어요. 다른 땅을 골라요'); mapSel = -1; mapInfo(); saveCamp(); } }
  else if (AU.quiet > 4.5 && AU.lead < 0) { AU.done = true; AU = null; closeModal(); toast('아무도 부르지 않아 경매가 끝났어요'); } }
function rivalsPick() { for (const r of CAMP.rivals) { if (r.out || r.parcel >= 0) continue; const cand = CAMP.parcels.map((p, i) => [p, i]).filter(([p]) => parcelOK(p));
  if (!cand.length) continue; cand.sort((a, b) => rivalValue(r, b[0]) - rivalValue(r, a[0])); const [p, i] = cand[Math.floor(Math.random() * Math.min(2, cand.length))]; p.owner = r.i; r.parcel = i; r.paid = Math.round(startBid(p) + p.res * 6); r.money -= r.paid; } saveCamp(); }

// ---------- 시추 ----------
function startDig(pi, resume) { CAMP.cur = pi; CAMP.money0 = CAMP.money; CAMP.phase = 'dig'; saveCamp(); closeModal(); show('dig'); digStart(pi); if (resume) toast('저장된 해를 처음부터 다시 시작해요'); }
function togglePause() { if (!D.on) return; if (D.paused) { closeModal(); return; } pauseBox(); }
function pauseBox() { const dig = SCR === 'dig' && D.on; if (dig) { D.paused = true; D.hold = null; }
  modal(`<h3>일시정지</h3><div class="col"><button class="bt" data-close>계속하기</button><button class="bt alt" data-p="help">하는 방법</button><button class="bt alt" data-p="opt">설정</button>
    ${dig ? '<button class="bt gold" data-p="early">임대 일찍 끝내기</button>' : ''}<button class="bt red" data-p="quit">저장하고 나가기</button></div>${dig ? '<p class="mut">나가면 올해 시추는 처음부터 다시 해요.</p>' : ''}`, () => { if (dig && D.on && !D.over) D.paused = false; });
  $$('#modal [data-p]').forEach(b => b.onclick = () => { const a = b.dataset.p; SND.click();
    if (a === 'help') { const c = $('#modal')._close; $('#modal')._close = null; helpBox(); $('#modal')._close = c; }
    else if (a === 'opt') { const c = $('#modal')._close; $('#modal')._close = null; optBox(); $('#modal')._close = c; }
    else if (a === 'early') { $('#modal')._close = null; const drained = D.pockets.every(p => p.oil < 1); confirmBox(drained ? '배양액을 모두 뽑았어요. 12월 전에 일찍 끝내면 보너스 $1,000!' : '아직 배양액이 남았어요. 정말 올해 임대를 끝낼까요?', () => endDig(true), () => { if (D.on && !D.over) D.paused = false; }); }
    else if (a === 'quit') { $('#modal')._close = null; closeModal(); if (dig) { D.on = false; D.paused = true; CAMP.money = CAMP.money0; } saveCamp(); exitTitle(); } }); }
$('#pBtn').onclick = () => { SND.init(); pauseBox(); };
function exitTitle() { closeInfo(); titleShow(); }

// ---------- 연말 결산 ----------
let lastRes = null;
function afterDig(res) {
  lastRes = res; const p = getParcel(D.pi); if (D.pi >= 0) { p.mined = 1; p.owner = 0; }
  const rate = CAMP.perk.interest ? 0.03 : 0.1, intr = Math.round(CAMP.loan * rate), repay = CAMP.loan + intr; CAMP.money -= repay; const lo = CAMP.loan; CAMP.loan = 0;
  const net = CAMP.money - CAMP.money0 + 0;
  const rv = CAMP.rivals.map(r => { if (r.out) return null; let prof = 0; if (r.parcel >= 0) { const q = CAMP.parcels[r.parcel], eff = 0.10 + r.skill * 0.14 + 0.03 * (CAMP.year - 1) + (Math.random() - 0.5) * 0.08, pr = ZONES[q.z].mul * (1 + 0.07 * (CAMP.year - 1)) * 0.95;
      prof = Math.round(q.res * 1000 * eff * pr - (1400 + q.res * 22)); q.mined = 1; } r.money += prof; r.last = prof; r.parcel = -1; return prof; });
  CAMP.hist.push({y: CAMP.year, net}); CAMP.phase = 'stock'; CAMP.perk = {}; CAMP.visitor = null; CAMP.tipFree = 1; CAMP.buyFossil = 1; CAMP.cur = null; saveCamp();
  show('rep'); const R = res, line = (a, b, c) => `<div><span>${a}</span><b class="${c || ''}">${b}</b></div>`;
  $('#rBody').innerHTML = `<div class="card"><h3>${CAMP.year}년 결산 · ${D.pi < 0 ? '전설의 땅' : pName(D.pi)}</h3><div class="tbl">
    ${line('배양액 판매', '+' + money(R.revenue), 'g')}${R.contract ? line('독점 계약금', '+' + money(R.contract), 'g') : ''}${R.bonus.map(b => line('보너스 · ' + b[0], '+' + money(b[1]), 'g')).join('')}
    ${line('시설·탐사 비용', '-' + money(R.spent), 'r')}${R.fines ? line('유출 벌금', '-' + money(R.fines), 'r') : ''}${lo ? line(`대출 상환 (이자 ${money(intr)})`, '-' + money(repay), 'r') : ''}
    ${line('남은 배양액', fmt(R.oilLeft) + ' / ' + fmt(R.oilInit))}${R.fossils.length ? line('캐낸 화석', R.fossils.map(i => FOSSILS[i].n).join(', ')) : ''}${line('올해 손익', (net >= 0 ? '+' : '') + money(net), net >= 0 ? 'g' : 'r')}${line('가진 돈', money(CAMP.money))}</div></div>
    <div class="card"><h3>경쟁자들의 한 해</h3><div class="tbl">${CAMP.rivals.map((r, k) => r.out ? '' : line(`<i style="background:${who(r.i).c}"></i>${who(r.i).n}`, (rv[k] >= 0 ? '+' : '') + money(rv[k]) + ' → ' + money(r.money), rv[k] >= 0 ? 'g' : 'r')).join('')}</div></div>`;
  SND[net >= 0 ? 'win' : 'lose'](); }
$('#rNext').onclick = () => { SND.click(); stockStart(); };

// ---------- 지분 내림 경매 ----------
let SA = null;
function stockStart() {
  CAMP.phase = 'stock'; saveCamp(); const left = SHARES - CAMP.sold; if (left <= 0) return yearEnd();
  const n = Math.min(2, left), worth = Math.max(...[0, 1, 2, 3].map(totalMoney));
  SA = {n, k: 0, top: Math.round(Math.max(3000, worth * 0.8) / 100) * 100, price: 0, floor: 500, run: false, gap: 0};
  show('stockS'); stockRound(); }
function stockRound() { const A = SA; A.price = A.top; A.run = true; A.gap = 0; A.fast = 0; A.thr = CAMP.rivals.map(r => r.out ? -1 : Math.min(r.money - 200, r.money * (0.38 + r.skill * 0.22) * (CAMP.shares[r.i] >= WIN_SH - 1 ? 1.6 : 1) * (0.85 + Math.random() * 0.3)));
  $('#sTitle').textContent = `바이오 조합 지분 경매 · ${A.k + 1} / ${A.n}주`; $('#sMsg').textContent = '값이 내려가요. 원하는 값에서 [사기]를 눌러요!'; stockUI(); rivalBar($('#sRivals')); }
function stockUI() { const A = SA; $('#sPrice').textContent = money(A.price); $('#sBuy').disabled = !A.run || CAMP.money < A.price; $('#sBuy').textContent = CAMP.money < A.price ? '돈이 모자라요' : money(A.price) + '에 사기';
  $('#sG').style.width = clamp((A.price - A.floor) / (A.top - A.floor), 0, 1) * 100 + '%'; }
function stockTick(dt) { const A = SA; if (!A || SCR !== 'stockS') return;
  if (!A.run) { A.gap -= dt; if (A.gap <= 0 && A.next) { const f = A.next; A.next = null; f(); } return; }
  A.price = Math.max(A.floor, A.price - (A.top * 0.055 + 40) * dt * (A.fast || 1)); A.price = Math.round(A.price / 10) * 10;
  const r = CAMP.rivals.map((r, k) => [r, A.thr[k]]).filter(([r, t]) => t >= A.price && !r.out).sort((a, b) => b[1] - a[1])[0];
  if (r) return stockSold(r[0].i);
  if (A.price <= A.floor) { const cheap = CAMP.rivals.filter(r => !r.out && r.money >= A.floor).sort((a, b) => b.money - a.money)[0]; if (cheap) return stockSold(cheap.i); A.run = false; $('#sMsg').textContent = '아무도 사지 않아 이번 지분은 다음 해로 넘어가요'; A.gap = 1.8; A.next = stockNext; return; }
  if (Math.floor(A.price / 100) !== A.lastTick) { A.lastTick = Math.floor(A.price / 100); SND.tick(); } stockUI(); }
function stockSold(i) { const A = SA; A.run = false; const p = A.price; if (i === 0) CAMP.money -= p; else CAMP.rivals[i - 1].money -= p; CAMP.shares[i]++; CAMP.sold++; SND.gavel(); if (i === 0) SND.win();
  $('#sMsg').innerHTML = `<b style="color:${who(i).c}">${who(i).n}</b>이(가) ${money(p)}에 지분 1주를 샀어요!`; rivalBar($('#sRivals')); stockUI(); saveCamp(); A.gap = 1.8; A.next = stockNext; }
function stockNext() { const A = SA; A.k++; if (CAMP.shares.some(s => s >= WIN_SH)) return yearEnd(); if (A.k >= A.n || CAMP.sold >= SHARES) return yearEnd(); stockRound(); }
$('#sBuy').onclick = () => { const A = SA; if (!A || !A.run || CAMP.money < A.price) return; stockSold(0); };
$('#sSkip').onclick = () => { const A = SA; if (!A || !A.run) return; A.fast = 5; SND.click(); $('#sMsg').textContent = '이번 주는 지켜봐요…'; };
addEventListener('keydown', e => { if (e.code === 'Escape' && $('#modal').classList.contains('on')) { e.stopImmediatePropagation(); closeModal(); } }, true);
function yearEnd() { SA = null;
  CAMP.rivals.forEach(r => { if (!r.out && r.money < -1500) { r.out = true; banner('파산!', who(r.i).n + '이(가) 빚을 갚지 못해 탈락했어요'); } });
  const winner = [0, 1, 2, 3].find(i => CAMP.shares[i] >= WIN_SH);
  if (winner != null || CAMP.year >= LAST_YEAR || CAMP.sold >= SHARES || CAMP.rivals.every(r => r.out)) return ending(winner);
  if (CAMP.money < 0) { CAMP.loan = -CAMP.money; CAMP.money = 0; toastT2('돈이 모자라 남은 빚을 은행 대출로 옮겼어요'); }
  CAMP.year++; const nz = ZONE_YEAR.indexOf(CAMP.year); CAMP.phase = 'town'; saveCamp(); townShow();
  if (nz > 0) setTimeout(() => banner('새 지역이 열렸어요!', ZONES[nz].n + ' · ' + ZONES[nz].d), 400); }
function ending(winner) {
  const ord = [0, 1, 2, 3].filter(i => !i || !CAMP.rivals[i - 1].out || CAMP.shares[i]).sort((a, b) => CAMP.shares[b] - CAMP.shares[a] || totalMoney(b) - totalMoney(a)), w = winner != null ? winner : ord[0], me = ord.indexOf(0) + 1;
  CAMP.phase = 'end'; saveCamp(); show('endS'); const c = $('#eFace'); drawFace(c, who(w));
  $('#eTitle').textContent = w === 0 ? '조합장이 되었어요!' : who(w).n + '이(가) 조합장이 되었어요'; $('#eTitle').style.color = w === 0 ? 'var(--hi)' : '#ffd0d6';
  $('#eBody').innerHTML = `<div class="tbl">${ord.map((i, k) => `<div><span>${k + 1}. <i style="background:${who(i).c}"></i>${who(i).n}</span><b>${CAMP.shares[i]}주</b><small>${money(totalMoney(i))}</small></div>`).join('')}</div><p class="mut">${CAMP.year}년 동안 · 화석 ${CAMP.shown.length}종 전시</p>`;
  SND[w === 0 ? 'win' : 'lose']();
  try { const sh = CAMP.shares[0]; if (window.BioGoal) BioGoal.result('bio-well', sh * 10, {text: `지분 ${sh * 10}% · ${me}등 · ${money(CAMP.money)}`, ok: w === 0 ? true : undefined, rank: {v: BioGoal.key([[sh, 11, 1], [Math.max(0, Math.round(CAMP.money / 100)), 100000, 1]]), f: {share: sh * 10, money: Math.round(CAMP.money), place: me}}}); } catch (e) {} }
$('#eAgain').onclick = () => { CAMP = newCamp(); saveCamp(); townShow(); };
$('#eTitleB').onclick = () => titleShow();

// ---------- 그리기 반복 ----------
let lastT = 0, accT = 0;
function frame(t) { requestAnimationFrame(frame); const dt = Math.min(0.1, (t - (lastT || t)) / 1000); lastT = t;
  try {
    if (SCR === 'dig' && D.on) { if (!D.paused) { const n = D.speed, sub = dt * n / Math.ceil(n); for (let i = 0; i < Math.ceil(n); i++) step(sub); }
      if (panHold) { G_cam.x = clamp(G_cam.x + panHold * 260 * dt, 0, Math.max(0, WW - G_cam.vw)); updPan(); } drawDig(t); hud(); }
    else if (SCR === 'dig' && D.over) drawDig(t);
    if (SCR === 'town') { tcx.imageSmoothingEnabled = false; drawTown(tcx, t, CAMP ? Math.min(2, ZONE_YEAR.filter(y => CAMP.year >= y).length - 1) : 0); }
    if (SCR === 'mapS' && CAMP) { drawWorld(mcx, t); for (let i = 0; i < CAMP.parcels.length; i++) { const p = CAMP.parcels[i], x = (i % MAP_C) * CELL_W, y = Math.floor(i / MAP_C) * CELL_H;
        mcx.font = '700 8px system-ui,sans-serif'; mcx.textAlign = 'center'; mcx.textBaseline = 'middle';
        const txt = p.mined ? p.res + 'k' : p.hint ? '★' + p.res + 'k' : CAMP.year < ZONE_YEAR[p.z] ? ZONE_YEAR[p.z] + '년~' : ''; if (txt) { mcx.fillStyle = '#000'; mcx.fillText(txt, x + CELL_W / 2 + 1, y + CELL_H / 2 + 1); mcx.fillStyle = p.hint && !p.mined ? '#ffe066' : '#fff'; mcx.fillText(txt, x + CELL_W / 2, y + CELL_H / 2); }
        if (p.owner > 0 && !p.mined) { const f = who(p.owner); P(mcx, x + 2, y + 2, 7, 7, '#000'); P(mcx, x + 3, y + 3, 5, 5, f.c); }
        if (i === mapSel) { const k = Math.floor(t / 250) % 2 ? '#fff' : '#ffe066'; P(mcx, x, y, CELL_W, 2, k); P(mcx, x, y + CELL_H - 2, CELL_W, 2, k); P(mcx, x, y, 2, CELL_H, k); P(mcx, x + CELL_W - 2, y, 2, CELL_H, k); } } }
    aucTick(dt); stockTick(dt);
  } catch (e) { console.error(e); } }
addEventListener('resize', () => { if (SCR === 'dig') resize(); });
if (window.visualViewport) visualViewport.addEventListener('resize', () => { if (SCR === 'dig') resize(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && SCR === 'dig' && D.on && !D.paused) pauseBox(); });
window.BW = {D, get CAMP() { return CAMP; }, set CAMP(v) { CAMP = v; }, startDig, afterDig, endDig, stockStart, townShow, mapShow, auction, ending, G_cam, step, rebuild, has, newCamp, W2, tap};
titleShow(); requestAnimationFrame(frame);
