// 상점 화면: 랜덤 박스 · 합성 박스 · 파츠 · 펫 · 풍선 · 고글
import { KARTS, STAT_KEYS, STAT_NAMES, combinedStats } from './data.js';
import { PART_CATS, PARTS, partById, partCost, partGrade, GEAR, GEAR_KINDS, gearById, abText, GRADE, kartGrade, BOXES, PITY, oddsTable, rollKart, FUSE_COST, FUSE_N, fuseOdds } from './shopdata.js';
import { BoxFx } from './boxfx.js';

const IDS = [...PARTS, ...GEAR].map(x => x.id);
// 물건 그림: 한 장(thumb/items.webp)에 모아 둔 것에서 한 칸
export const itemIcon = id => { const i = IDS.indexOf(id); return `<i class="itm" style="background-position:${(i % 10) / 9 * 100}% ${Math.floor(i / 10) / 9 * 100}%"></i>`; };
const gradeTag = g => `<em class="grd g-${g}">${GRADE[g].name}</em>`;
const pct = p => p >= 10 ? p.toFixed(1) : p.toFixed(2);

export function initShop(C) {
  const { S, save, $, audio, toast, confirmBox, thumb, imgInto, esc, statsHtml, refreshShowRacer } = C;
  const fx = new BoxFx(C.renderer, C.env()); let tab = 'box', cat = 'tire', sel = null, selBox = 'basic', pick = [], busy = false;
  const owned = id => S.own[id] | 0, kd = id => KARTS.find(k => k.id === id);
  const kp = id => S.parts[id] || (S.parts[id] = { own: [], eq: {} });
  const seg = (id, get, set) => { const el = $(id), up = () => el.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === get())); el.querySelectorAll('button').forEach(b => b.onclick = () => { audio.ui(); set(b.dataset.v); up(); render(); }); return up; };
  $('shCat').innerHTML = PART_CATS.map(c => `<button data-v="${c.id}">${c.name}</button>`).join('');
  const upTab = seg('shTabs', () => tab, v => { tab = v; sel = null; }), upCat = seg('shCat', () => cat, v => { cat = v; sel = null; });
  const pay = n => { if (S.coin < n) { audio.play('uiback'); toast(`코인이 ${n - S.coin}개 모자라요 — 싱글 레이스에서 AI를 이기고 3등 안에 들면 받아요`, 3200); return false; } S.coin -= n; save(); return true; };
  const myKarts = () => KARTS.filter(k => owned(k.id));
  // 달아 본 모습을 옆 3D 화면에 보여 줌
  const preview = () => {
    const parts = { ...kp(S.kart).eq }, gear = { ...S.gear };
    if (sel) { const p = partById(sel); if (p) parts[p.cat] = sel; else gear[gearById(sel).kind] = sel; }
    refreshShowRacer({ parts, gear });
  };
  function open(t) { if (t) tab = t; sel = null; render(); }

  function render() {
    upTab(); upCat(); document.querySelectorAll('#shop .cval').forEach(e => e.textContent = S.coin);
    const boxy = tab === 'box' || tab === 'fuse'; $('shop').classList.toggle('boxy', boxy); $('shItems').hidden = boxy; $('shBox').hidden = tab !== 'box'; $('shFuse').hidden = tab !== 'fuse';
    if (tab === 'box') return renderBox(); if (tab === 'fuse') return renderFuse(); renderItems();
  }
  // ---------- 파츠 · 펫 · 풍선 · 고글
  function renderItems() {
    const isP = tab === 'part', my = kp(S.kart), list = isP ? PARTS.filter(p => p.cat === cat) : GEAR.filter(g => g.kind === tab), eq = isP ? my.eq[cat] : S.gear[tab];
    $('shCat').hidden = !isP; $('shKartRow').hidden = !isP; $('shKart').innerHTML = `${esc(kd(S.kart).name)}${gradeTag(kartGrade(kd(S.kart)))}`;
    const box = $('shList'), top = box.scrollTop; box.innerHTML = '';
    if (!sel) sel = eq || list[0].id;
    for (const it of list) {
      const b = document.createElement('button'), has = isP ? my.own.includes(it.id) : S.gears.includes(it.id); b.className = 'gi shi' + (sel === it.id ? ' on' : '') + (eq === it.id ? ' eq' : '');
      b.innerHTML = `${itemIcon(it.id)}${isP ? `<em class="pg p-${partGrade(it)}">${partGrade(it)}</em>` : ''}<span>${esc(it.name)}</span><small>${eq === it.id ? '장착 중' : has ? '보유' : `<i class="ci"></i>${isP ? partCost(it) : it.cost}`}</small>`;
      b.onclick = () => { audio.ui(); sel = it.id; renderItems(); }; box.appendChild(b);
    }
    box.scrollTop = top;
    const it = isP ? partById(sel) : gearById(sel), has = isP ? my.own.includes(sel) : S.gears.includes(sel), cost = isP ? partCost(it) : it.cost, on = eq === sel;
    $('shName').textContent = it.name; $('shDesc').textContent = it.desc;
    if (isP) {
      const now = combinedStats(S.kart, S.char, my.eq), nx = combinedStats(S.kart, S.char, { ...my.eq, [cat]: sel });
      $('shInfo').innerHTML = `<div class="stats">${statsHtml(nx, now, true)}</div>`;
    } else $('shInfo').innerHTML = `<ul class="abl">${abText(it.ab).map(t => `<li>${esc(t)}</li>`).join('')}</ul><p class="note">${tab === 'pet' ? '펫' : tab === 'bal' ? '풍선' : '고글'} 능력은 아이템전에서 힘을 내요. (코인 보너스는 모든 레이스)</p>`;
    const b = $('shBuy'); b.className = has ? on ? 'sec' : 'pri' : 'go'; b.innerHTML = has ? on ? '빼기' : '장착하기' : `<i class="ci"></i>${cost} 구매`;
    b.onclick = () => {
      if (!has) { if (!pay(cost)) return; if (isP) my.own.push(sel); else S.gears.push(sel); audio.play('item'); audio.play('gauge'); toast(`${it.name} 구매! 바로 장착했어요`); C.pop($('shBuy')); } else audio.play('uiok');
      const v = has && on ? '' : sel; if (isP) { if (v) my.eq[cat] = v; else delete my.eq[cat]; } else S.gear[tab] = v;
      save(); render();
    };
    preview();
  }
  const step = d => { const ks = myKarts(), i = ks.findIndex(k => k.id === S.kart); S.kart = ks[(i + d + ks.length) % ks.length].id; sel = null; audio.ui(); save(); render(); };
  $('shPrev').onclick = () => step(-1); $('shNext').onclick = () => step(1);

  // ---------- 랜덤 박스
  function renderBox() {
    $('shBoxes').innerHTML = BOXES.map(b => `<button class="bx ${b.id}${selBox === b.id ? ' on' : ''}" data-b="${b.id}"><img src="${C.url('../thumb/box-' + b.id + '.webp')}" alt=""><b>${b.name}</b><p>${b.desc}</p><div class="odd">${['n', 'r', 'h'].map(g => `<span class="g-${g}">${GRADE[g].name} <b>${b.p[g]}%</b></span>`).join('')}</div></button>`).join('');
    $('shBoxes').querySelectorAll('.bx').forEach(e => e.onclick = () => { audio.ui(); selBox = e.dataset.b; renderBox(); });
    const b = BOXES.find(x => x.id === selBox), left = PITY - (S.pity | 0);
    $('shPity').innerHTML = `<div class="bar"><i style="width:${(S.pity | 0) / PITY * 100}%"></i></div><span>히든 확정까지 <b>${left}번</b></span>`;
    $('shB1').innerHTML = `1번 열기 <i class="ci"></i>${b.cost}`; $('shB10').innerHTML = `10+1번 열기 <i class="ci"></i>${b.cost * 10}`;
    $('shB1').onclick = () => openBox(b, 1); $('shB10').onclick = () => openBox(b, 11);
    $('shOdds').innerHTML = ''; for (const o of oddsTable(b.p)) { const k = o.kart, g = kartGrade(k), d = document.createElement('div'); d.className = 'od g-' + g; d.innerHTML = `<span><b>${esc(k.name)}</b>${gradeTag(g)}</span><small>성능 ${k.st.reduce((a, c) => a + c, 0)}${owned(k.id) ? ` · ${owned(k.id)}대 보유` : ' · 미보유'}</small><em>${pct(o.p)}%</em>`; imgInto(d, thumb('kart', k.id)); $('shOdds').appendChild(d); }
  }
  function draw(p) { S.pity = (S.pity | 0) + 1; let k = S.pity >= PITY ? rollKart({ n: 0, r: 0, h: 100 }) : rollKart(p); if (kartGrade(k) === 'h') S.pity = 0; const fresh = !owned(k.id); S.own[k.id] = owned(k.id) + 1; return { k, fresh, g: kartGrade(k) }; }
  const rank = { n: 0, r: 1, h: 2 };
  async function openBox(b, n) {
    if (busy || !pay(b.cost * (n === 11 ? 10 : 1))) return; busy = true;
    const got = []; for (let i = 0; i < n; i++) got.push(draw(b.p)); save();                     // 결과를 먼저 저장 (연출 중에 꺼도 카트는 남음)
    const best = got.reduce((a, c) => rank[c.g] > rank[a.g] ? c : a);
    await run({ kind: b.id, kart: best.k.id, grade: best.g }, () => n === 1 ? resultOne(best, () => openBox(b, 1), `다시 열기 · ${b.cost}`) : resultMany(got, best));
  }
  async function run(o, done) {
    $('fxUi').className = ''; $('fxUi').innerHTML = '<p class="skip">화면을 누르면 건너뛰기</p>'; C.fxOn(true);
    try { await fx.play({ ...o, char: S.char, onReveal: () => { busy = false; done(); } }); } catch (e) { console.warn(e); busy = false; done(); }
  }
  $('boxfx').addEventListener('pointerdown', e => { if (!e.target.closest('button')) fx.skip(); });
  const close = () => { fx.stop(); C.fxOn(false); render(); };
  const ride = id => { S.kart = id; save(); };
  function resultOne(r, again, label) {
    const k = r.k, st = combinedStats(k.id, 'c01', null), u = $('fxUi'); u.className = 'res g-' + r.g;
    u.innerHTML = `<div class="wt"><small>${r.g === 'h' ? '전설의' : r.g === 'r' ? '반짝반짝' : ''} ${GRADE[r.g].name} 카트</small><b>${[...k.name].map((c, i) => `<i style="animation-delay:${i * 0.05}s">${c === ' ' ? '&nbsp;' : esc(c)}</i>`).join('')}</b><p>${esc(k.desc)}</p><span class="${r.fresh ? 'new' : 'dup'}">${r.fresh ? 'NEW! 새 카트' : `이미 있는 카트 · ${owned(k.id)}대째 (합성 재료로 쓸 수 있어요)`}</span></div>
      <div class="wst">${STAT_KEYS.map((s, i) => `<span>${STAT_NAMES[i]}<b>${st[s].toFixed(1).replace('.0', '')}</b></span>`).join('')}</div>
      <div class="row"><button class="sec" id="fxOk">확인</button><button class="pri" id="fxRide">이 카트 타기</button>${again ? `<button class="go" id="fxMore">${label}</button>` : ''}</div>`;
    $('fxOk').onclick = () => { audio.ui(); close(); }; $('fxRide').onclick = () => { audio.play('uiok'); ride(k.id); toast(`${k.name}에 탔어요!`); close(); };
    if (again) $('fxMore').onclick = () => { audio.ui(); fx.stop(); again(); if (!busy) close(); };
  }
  function resultMany(got, best) {
    const u = $('fxUi'); u.className = 'res many g-' + best.g; const n = { n: 0, r: 0, h: 0 }; got.forEach(g => n[g.g]++);
    u.innerHTML = `<div class="wt"><small>11대 도착!</small><p>${['h', 'r', 'n'].filter(g => n[g]).map(g => `${GRADE[g].name} ${n[g]}대`).join(' · ')}</p></div><div class="cards"></div><div class="row"><button class="go" id="fxOk">확인</button></div>`;
    const box = u.querySelector('.cards'); got.forEach((r, i) => { const d = document.createElement('div'); d.className = 'fc g-' + r.g; d.style.animationDelay = i * 0.09 + 's'; d.innerHTML = `${r.fresh ? '<em>NEW</em>' : ''}<span>${esc(r.k.name)}</span>`; imgInto(d, thumb('kart', r.k.id)); box.appendChild(d); setTimeout(() => { if (d.isConnected) audio.play(r.g === 'n' ? 'box' : 'item', { vol: 0.5 }); }, i * 90 + 120); });
    $('fxOk').onclick = () => { audio.ui(); close(); };
  }
  // ---------- 합성
  function renderFuse() {
    // 고른 카트가 실제 보유 수를 넘지 않게
    const cnt = id => pick.filter(x => x === id).length; pick = pick.filter((id, i) => pick.slice(0, i + 1).filter(x => x === id).length <= owned(id));
    $('shSlots').innerHTML = ''; for (let i = 0; i < FUSE_N; i++) { const d = document.createElement('button'), k = pick[i] && kd(pick[i]); d.className = 'fs' + (k ? ' g-' + kartGrade(k) : ''); d.innerHTML = k ? `<span>${esc(k.name)}</span>` : '<b>+</b>'; if (k) { imgInto(d, thumb('kart', k.id)); d.onclick = () => { audio.play('uiback'); pick.splice(i, 1); renderFuse(); }; } $('shSlots').appendChild(d); }
    const full = pick.length === FUSE_N, o = fuseOdds(pick.map(id => kartGrade(kd(id))));
    $('shFOdds').innerHTML = pick.length ? ['n', 'r', 'h'].map(g => `<div class="fo g-${g}"><span>${GRADE[g].name}</span><div class="bar"><i style="width:${full ? o[g] : 0}%"></i></div><b>${full ? o[g] + '%' : '?'}</b></div>`).join('') : '<p class="note">아래에서 카트 3대를 고르세요. 좋은 카트를 넣을수록 레어·히든이 잘 나와요. 넣은 카트는 사라져요.</p>';
    const b = $('shFGo'); b.disabled = !full; b.innerHTML = `합성하기 <i class="ci"></i>${FUSE_COST}`; b.onclick = fuse;
    const box = $('shFList'), top = box.scrollTop; box.innerHTML = '';
    for (const k of myKarts().sort((a, b2) => owned(b2.id) - owned(a.id) || rank[kartGrade(a)] - rank[kartGrade(b2)])) {
      const left = owned(k.id) - cnt(k.id), d = document.createElement('button'); d.className = 'gi g-' + kartGrade(k) + (left ? '' : ' out') + (cnt(k.id) ? ' on' : ''); d.innerHTML = `<em class="num">×${left}</em><span>${esc(k.name)}</span>`; imgInto(d, thumb('kart', k.id));
      d.onclick = () => { if (pick.length >= FUSE_N) { toast('세 자리가 모두 찼어요'); return; } if (left < 1) { toast('남은 카트가 없어요'); return; } audio.ui(); pick.push(k.id); renderFuse(); }; box.appendChild(d);
    }
    box.scrollTop = top;
  }
  async function fuse() {
    if (busy || pick.length < FUSE_N) return; const use = [...pick], last = [...new Set(use)].filter(id => owned(id) - use.filter(x => x === id).length <= 0);
    if (S.coin < FUSE_COST) { pay(FUSE_COST); return; }
    if (last.length && !(await confirmBox(`${last.map(id => kd(id).name).join(', ')} — 마지막 한 대예요. 합성하면 사라져요. (단 파츠는 다시 얻으면 그대로예요)`, '합성하기'))) return;
    if (busy || !pay(FUSE_COST)) return; busy = true;
    for (const id of use) { S.own[id]--; if (S.own[id] <= 0) delete S.own[id]; }
    const k = rollKart(fuseOdds(use.map(id => kartGrade(kd(id))))), fresh = !owned(k.id); S.own[k.id] = owned(k.id) + 1; if (!owned(S.kart)) S.kart = k.id; pick = []; save();
    await run({ kind: 'fuse', kart: k.id, grade: kartGrade(k), from: use }, () => resultOne({ k, fresh, g: kartGrade(k) }));
  }
  return { open, render, fx, renderFx: dt => { const f = fx.render(dt); $('fxFlash').style.opacity = f.toFixed(2); } };
}
