// 에피토프: 화면(HUD) · 메뉴(타이틀·출신 선택·장비·소지품·능력치·도감·설정·등불·NPC·엔딩)
import * as THREE from 'three';
import { CLASSES, STATS, WEAPONS, SHIELDS, ARMOR, ARMOR_SLOTS, RINGS, SPELLS, ITEMS, ENEMIES, BOSSES, NPCS, AREAS, STATUS, SHOP_STOCK, SPELL_STOCK, upCost, maxHP, maxFP, maxST, maxLoad } from './data.js';
import { LEVELS } from './levels.js';

const $ = (s) => document.querySelector(s);
const fmt = (n) => Math.floor(n).toLocaleString('ko-KR');
const ICON = { dagger: '🗡️', sword: '⚔️', greatsword: '🗡', ultra: '🪓', curved: '🌙', spear: '🔱', axe: '🪓', hammer: '🔨', scythe: '⚰', fist: '✊', staff: '🪄' };

export class UI {
  constructor(G) { this.G = G; this.floats = []; this.hudDirty = true; this.open = null; this.lastHurt = 0; this.trail = { hp: 1 }; this.soulsShown = 0; this.soulsAdd = 0; this.bind(); }
  pauses() { return this.open && this.open !== 'lamp-rest'; }
  // ------------------------------------------------------------ 타이틀
  title(has) {
    const el = $('#title'); el.classList.remove('hidden');
    el.innerHTML = `<div class="logo"><small>BIO SOULS-LIKE</small><h1>에피토프</h1><h2>태초의 세포</h2></div>
      <div class="tmenu">${has ? '<button class="tb" data-t="cont">이어하기</button>' : ''}<button class="tb" data-t="new">새로 시작</button><button class="tb ghost" data-t="how">조작 방법</button></div>
      <p class="tnote">네 군주가 왕의 소울을 들고 달아났다. 불씨 없는 자여, 그들을 찾아라.</p>`;
    el.onclick = (e) => { const b = e.target.closest('[data-t]'); if (!b) return; this.G.SFX.ui(); if (b.dataset.t === 'cont') { el.classList.add('hidden'); this.G.continueGame(); } else if (b.dataset.t === 'new') this.classSelect(); else this.how(true); };
  }
  classSelect() {
    const el = $('#title'); let sel = 'neut', diff = 'normal';
    const draw = () => {
      el.innerHTML = `<div class="cs"><h2>출신 세포를 고르세요</h2><div class="cards">${CLASSES.map((c) => `<button class="card ${c.id === sel ? 'on' : ''}" data-c="${c.id}"><b>${c.name}</b><small>레벨 ${c.lv}</small><p>${c.desc}</p><div class="sts">${STATS.map(([k, n]) => `<span>${n}<i>${c.st[k]}</i></span>`).join('')}</div><em>${WEAPONS[c.rh].name}${c.lh ? ' · ' + SHIELDS[c.lh].name : ''}</em></button>`).join('')}</div>
        <div class="diff"><span>난이도</span><button data-d="normal" class="${diff === 'normal' ? 'on' : ''}">보통 (소울라이크)</button><button data-d="easy" class="${diff === 'easy' ? 'on' : ''}">쉬움 (받는 피해 −40%)</button></div>
        <div class="row2"><button class="tb ghost" data-b="back">뒤로</button><button class="tb" data-b="go">눈을 뜬다</button></div></div>`;
    };
    draw();
    el.onclick = (e) => { const c = e.target.closest('[data-c]'), d = e.target.closest('[data-d]'), b = e.target.closest('[data-b]'); this.G.SFX.ui(); if (c) { sel = c.dataset.c; draw(); } if (d) { diff = d.dataset.d; draw(); } if (b) { if (b.dataset.b === 'back') this.title(!!this.G.S); else { el.classList.add('hidden'); this.G.newGame(sel, diff); } } };
  }
  how(fromTitle) {
    const t = this.G.touch;
    this.modal(`<h2>조작 방법</h2><div class="how">${t ? `<p><b>왼쪽 화면</b> 끌기 = 이동 · <b>오른쪽 화면</b> 끌기 = 시점</p><p><b>⚔</b> 약공격 · <b>💥</b> 강공격 · <b>🌀</b> 구르기(누르고 있으면 달리기) · <b>🛡</b> 막기(누르고 있기) · <b>✨</b> 패링</p><p><b>⤒</b> 점프 · <b>◎</b> 락온 · <b>🧪</b> 아이템 · <b>✋</b> 상호작용 · <b>🔮</b> 마법 · <b>☰</b> 메뉴</p>` :
      `<p><b>WASD</b> 이동 · <b>마우스</b> 시점 (화면을 한 번 클릭)</p><p><b>왼쪽 클릭</b> 약공격 · <b>오른쪽 클릭</b> 강공격 · <b>Space</b> 구르기 / 누르고 있으면 달리기 · <b>C</b> 점프</p><p><b>Shift</b> 막기 · <b>Q</b> 패링 · <b>Tab / 휠 클릭</b> 락온 · <b>R</b> 아이템 · <b>↑↓</b> 아이템 바꾸기 · <b>F</b> 마법 · <b>E</b> 상호작용 · <b>Esc / I</b> 메뉴</p>`}
      <p>💡 적 <b>뒤에서</b> 약공격 = 백스탭. 공격을 <b>패링</b>한 뒤 약공격 = 치명타.</p><p>💡 죽으면 항원 조각을 그 자리에 떨어뜨린다. 다시 가서 되찾자.</p><p>💡 등불에서 쉬면 체력이 차지만 적도 되살아난다.</p></div><div class="row2"><button class="tb" data-x>확인</button></div>`, fromTitle);
  }
  // ------------------------------------------------------------ HUD
  startHud() {
    $('#hud').classList.remove('hidden'); $('#title').classList.add('hidden');
    $('#hud').onclick = (e) => { const b = e.target.closest('[data-hud]'); if (!b) return; if (b.dataset.hud === 'menu') this.openMenu('equip'); };
  }
  update(dt) {
    const G = this.G, S = G.S, st = G.stat, d = G.D();
    const bar = (id, v, m, wpx) => { const el = $(id); el.style.width = wpx + 'px'; el.firstElementChild.style.width = Math.max(0, v / m * 100) + '%'; };
    const hpW = Math.min(520, 160 + d.hp * 0.22), fpW = Math.min(360, 100 + d.fp * 0.9), stW = Math.min(440, 120 + d.st * 1.6);
    bar('#bhp', st.hp, d.hp, hpW); bar('#bfp', st.fp, d.fp, fpW); bar('#bst', st.st, d.st, stW);
    this.trail.hp += (Math.max(0, st.hp / d.hp) - this.trail.hp) * Math.min(1, dt * (performance.now() - this.lastHurt > 700 ? 3 : 0));
    $('#bhp .tr').style.width = Math.max(st.hp / d.hp, this.trail.hp) * 100 + '%';
    $('#bhp').classList.toggle('virus', !!st.virus);
    // 상태 이상
    const sts = Object.entries(st.status).filter(([, v]) => v > 1);
    $('#status').innerHTML = sts.map(([k, v]) => `<div class="sb" style="--c:${STATUS[k].col}"><span>${STATUS[k].name}</span><i style="width:${v}%"></i></div>`).join('') + (st.poisoned > 0 ? `<div class="sb on" style="--c:${STATUS.poison.col}"><span>독 중독</span></div>` : '') + (st.burning > 0 ? `<div class="sb on" style="--c:${STATUS.fire.col}"><span>화상</span></div>` : '') + (st.virus ? `<div class="sb on" style="--c:${STATUS.virus.col}"><span>감염</span></div>` : '');
    // 퀵 슬롯
    const q = S.eq.quick[S.eq.qi], qn = q === 'atp' ? st.atp : q === 'nadh' ? st.nadh : q ? S.items[q] || 0 : 0;
    const key = [S.eq.rh, S.eq.lh, q, qn, S.eq.spell, S.weapons.length].join();
    if (key !== this.qkey) {
      this.qkey = key; const W = S.weapons[S.eq.rh];
      $('#qR').innerHTML = W ? `${ICON[WEAPONS[W.id].cls]}<small>${W.up ? '+' + W.up : ''}</small>` : '✊';
      $('#qL').innerHTML = S.eq.lh ? '🛡️' : '·'; $('#qU').innerHTML = S.eq.spell ? '🔮' : '·';
      $('#qD').innerHTML = q ? `${q === 'atp' ? '⚗️' : q === 'nadh' ? '🧪' : itemIcon(q)}<small>${qn}</small>` : '·';
      $('#qname').textContent = q ? (ITEMS[q]?.name || '') : '';
    }
    // 소울
    if (this.soulsAdd > 0) { const k = Math.max(1, Math.ceil(this.soulsAdd * dt * 3)); this.soulsAdd -= k; }
    $('#soulsN').textContent = fmt(S.souls - Math.max(0, this.soulsAdd)); $('#soulsAdd').textContent = this.soulsAdd > 0 ? '+' + fmt(this.soulsAdd) : '';
    // 보스 막대
    if (this.boss) { const e = this.boss; $('#bossHp').style.width = Math.max(0, e.hp / e.maxhp * 100) + '%'; this.bossTr += (Math.max(0, e.hp / e.maxhp) - this.bossTr) * Math.min(1, dt * 1.5); $('#bossTr').style.width = this.bossTr * 100 + '%'; }
    // 안내
    const p = G.prompt; const pt = p ? p.label : '';
    if (pt !== this.ptxt) { this.ptxt = pt; const el = $('#prompt'); el.classList.toggle('hidden', !pt); el.innerHTML = p ? (p.k === 'none' ? pt : `<kbd>${G.touch ? '✋' : 'E'}</kbd>${pt}`) : ''; $('#bAct').classList.toggle('dim', !p || p.k === 'none'); }
    // 락온
    const lk = $('#lock'), t = G.lockT;
    if (t && !t.dead) { const v = t.pos.clone(); v.y += t.h * 0.6; v.project(G.camera); if (v.z < 1) { lk.style.transform = `translate(${(v.x * 0.5 + 0.5) * innerWidth}px,${(-v.y * 0.5 + 0.5) * innerHeight}px)`; lk.classList.remove('hidden'); } else lk.classList.add('hidden'); } else lk.classList.add('hidden');
    // 적 체력 (락온 대상)
    const eb = $('#ehp'); if (t && !t.dead && !t.boss) { const v = t.pos.clone(); v.y += t.h + 0.35; v.project(G.camera); eb.classList.remove('hidden'); eb.style.transform = `translate(${(v.x * 0.5 + 0.5) * innerWidth - 40}px,${(-v.y * 0.5 + 0.5) * innerHeight}px)`; eb.firstElementChild.style.width = t.hp / t.maxhp * 100 + '%'; } else eb.classList.add('hidden');
    // 떠오르는 글자
    for (let i = this.floats.length - 1; i >= 0; i--) {
      const f = this.floats[i]; f.t += dt; f.p.y += dt * 0.8; const v = f.p.clone().project(G.camera);
      if (f.t > 1.1 || v.z > 1) { f.el.remove(); this.floats.splice(i, 1); continue; }
      f.el.style.transform = `translate(${(v.x * 0.5 + 0.5) * innerWidth}px,${(-v.y * 0.5 + 0.5) * innerHeight}px) translate(-50%,-50%) scale(${f.s})`; f.el.style.opacity = Math.min(1, (1.1 - f.t) * 3);
    }
  }
  float(text, pos, col = '#fff', s = 1) { const el = document.createElement('div'); el.className = 'float'; el.textContent = text; el.style.color = col; $('#floats').appendChild(el); this.floats.push({ el, p: pos.clone().setY(pos.y + (pos.y === undefined ? 0 : 0)), t: 0, s }); if (this.floats.length > 24) { this.floats[0].el.remove(); this.floats.shift(); } }
  hurt(dmg) { this.lastHurt = performance.now(); const v = $('#vign'); v.classList.remove('hit'); void v.offsetWidth; v.classList.add('hit'); }
  souls(n) { this.soulsAdd += n; }
  bossBar(e) { this.boss = e; this.bossTr = 1; $('#boss').classList.toggle('hidden', !e); if (e) { $('#bossName').innerHTML = `${e.D.name}<small>${e.D.title}</small>`; } }
  banner(t, sub, kind = '') { const el = $('#banner'); el.className = 'banner ' + kind; el.innerHTML = `<h1>${t}</h1>${sub ? `<p>${sub}</p>` : ''}`; void el.offsetWidth; el.classList.add('show'); clearTimeout(this.bt); this.bt = setTimeout(() => el.classList.remove('show'), 3400); }
  banner2(t, sub) { this.toast(`${t} — ${sub}`); }
  death() { const el = $('#death'); el.classList.remove('hidden'); el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); setTimeout(() => el.classList.add('hidden'), 3700); }
  pickup(list) { const el = document.createElement('div'); el.className = 'pick'; el.innerHTML = list.map((s) => `<div>✦ ${s}</div>`).join(''); $('#picks').appendChild(el); setTimeout(() => el.classList.add('out'), 3000); setTimeout(() => el.remove(), 3500); this.G.SFX.souls(); }
  toast(msg) { const el = document.createElement('div'); el.className = 'toast'; el.textContent = msg; $('#toasts').appendChild(el); setTimeout(() => el.classList.add('out'), 2600); setTimeout(() => el.remove(), 3100); }
  message(text) { this.modal(`<div class="msg">${text.replace(/\n/g, '<br>')}</div><div class="row2"><button class="tb" data-x>닫기</button></div>`); }
  joy(on, j) { const el = $('#joy'); el.classList.toggle('on', on); if (on) { el.style.left = j.ox + 'px'; el.style.top = j.oy + 'px'; $('#knob').style.transform = `translate(${j.x * 46}px,${j.y * 46}px)`; } }
  // ------------------------------------------------------------ 모달 기본
  modal(html, fromTitle) {
    const el = $('#modal'); el.classList.remove('hidden'); $('#mbox').innerHTML = html; this.G.inMenu = true; this.open = 'modal';
    $('#mbox').onclick = (e) => { if (e.target.closest('[data-x]')) { this.G.SFX.ui(); this.closeAll(); } };
  }
  closeAll() { $('#modal').classList.add('hidden'); $('#menu').classList.add('hidden'); this.G.inMenu = false; this.open = null; this.G.save(); }
  // ------------------------------------------------------------ 메뉴
  openMenu(kind, arg) {
    const G = this.G; this.G.inMenu = true; this.open = kind; this.tab = this.tab || 'eq'; this.arg = arg;
    const el = $('#menu'); el.classList.remove('hidden');
    this.render();
  }
  render() {
    const G = this.G, S = G.S, el = $('#mbody'), kind = this.open; let h = '';
    const head = (t, sub) => `<header><h2>${t}</h2><span class="souls">✦ ${fmt(S.souls)}</span>${sub ? `<p>${sub}</p>` : ''}<button class="x" data-a="close">✕</button></header>`;
    if (kind === 'equip') {
      const tabs = [['eq', '장비'], ['inv', '소지품'], ['stat', '능력치'], ['codex', '도감'], ['set', '설정']];
      h = head('메뉴', `${AREAS[G.area()].name} · 레벨 ${G.level()}${S.ng ? ' · ' + (S.ng + 1) + '회차' : ''}`) + `<nav>${tabs.map(([k, n]) => `<button data-tab="${k}" class="${this.tab === k ? 'on' : ''}">${n}</button>`).join('')}</nav><div class="tabc">${this.tabHtml()}</div>`;
    } else if (kind === 'lamp') {
      const l = this.arg; const lit = S.lit;
      const byArea = {}; for (const a of Object.keys(LEVELS)) { const lv = LEVELS[a](); for (const lp of lv.lamps) if (lit.includes(lp.id)) (byArea[a] ||= []).push(lp); }
      h = head('🕯 ' + l.name, '체력·집중력·플라스크가 회복되었다. 적들도 되살아났다.') + `<div class="list">${Object.entries(byArea).map(([a, ls]) => `<h3>${AREAS[a].name}</h3>${ls.map((lp) => `<button class="row" data-warp="${a}|${lp.id}" ${lp.id === l.id ? 'disabled' : ''}><b>${lp.name}</b><span>${lp.id === l.id ? '여기' : '이동'}</span></button>`).join('')}`).join('')}</div><div class="row2"><button class="tb ghost" data-a="equipM">장비</button><button class="tb" data-a="close">떠난다</button></div>`;
    } else if (kind === 'npc') {
      const id = this.arg, N = NPCS[id]; S.npcTalk[id] = (S.npcTalk[id] || 0) + 1; const line = N.lines[(S.npcTalk[id] - 1) % N.lines.length];
      h = head(N.name, `“${line}”`) + this.npcHtml(id);
    }
    el.innerHTML = h;
  }
  tabHtml() {
    const G = this.G, S = G.S, d = G.D();
    if (this.tab === 'eq') {
      const W = S.weapons[S.eq.rh];
      const slot = (k, label, val, sub = '') => `<button class="slot" data-slot="${k}"><small>${label}</small><b>${val || '— 비어 있음 —'}</b>${sub ? `<span>${sub}</span>` : ''}</button>`;
      let h = `<div class="eqgrid">${slot('rh', '오른손 무기', W && `${WEAPONS[W.id].name}${W.up ? ' +' + W.up : ''}`, W && `공격력 ${G.weaponAR(S, S.eq.rh)}`)}${slot('lh', '왼손 방패', S.eq.lh && SHIELDS[S.eq.lh].name, S.eq.lh && `막기 ${SHIELDS[S.eq.lh].guard}% · 강도 ${SHIELDS[S.eq.lh].stab}`)}`;
      for (const [sl, n] of ARMOR_SLOTS) h += slot('a_' + sl, n, ARMOR[S.eq.armor[sl]].name);
      h += slot('r0', '반지 1', S.eq.rings[0] && RINGS[S.eq.rings[0]].name) + slot('r1', '반지 2', S.eq.rings[1] && RINGS[S.eq.rings[1]].name) + slot('sp', '면역 마법', S.eq.spell && SPELLS[S.eq.spell].name);
      for (let i = 0; i < 4; i++) { const q = S.eq.quick[i]; h += slot('q' + i, '아이템 ' + (i + 1), q && ITEMS[q]?.name); }
      h += `</div><div class="eqinfo"><span>장비 무게 <b class="${d.ratio > 1 ? 'bad' : ''}">${d.w.toFixed(1)} / ${d.load.toFixed(1)}</b> (${d.ratio < 0.3 ? '빠른 구르기' : d.ratio < 0.7 ? '보통 구르기' : d.ratio <= 1 ? '무거운 구르기' : '과적재'})</span><span>방어 <b>${Math.round(d.red * 100)}%</b></span><span>강인도 <b>${Math.round(d.poise)}</b></span></div>`;
      if (this.pickSlot) h += this.pickHtml();
      return h;
    }
    if (this.tab === 'inv') {
      const its = Object.entries(S.items).filter(([k, n]) => n > 0 && ITEMS[k]);
      return `<div class="list">${its.map(([k, n]) => `<div class="row"><b>${itemIcon(k)} ${ITEMS[k].name} <i>×${n}</i></b><span>${ITEMS[k].desc}</span>${ITEMS[k].use && ITEMS[k].use !== 'throw' ? `<button data-use="${k}">쓰기</button>` : ''}</div>`).join('') || '<p class="empty">가진 아이템이 없다.</p>'}</div><p class="hint">ATP 플라스크 ${S.flask.atp} · NADH 플라스크 ${S.flask.nadh} · 회복량 단계 +${S.flask.lv}</p>`;
    }
    if (this.tab === 'stat') {
      return `<div class="stats">${STATS.map(([k, n, e]) => `<div class="row"><b>${n}</b><i>${S.st[k]}</i><span>${e}</span></div>`).join('')}</div><div class="eqinfo"><span>최대 체력 <b>${d.hp}</b></span><span>집중력 <b>${d.fp}</b></span><span>스태미나 <b>${d.st}</b></span><span>죽은 횟수 <b>${S.deaths}</b></span><span>플레이 <b>${Math.floor(S.time / 60)}분</b></span></div><p class="hint">레벨업은 기억의 성소의 <b>기억의 사제</b>에게서 할 수 있다.</p>`;
    }
    if (this.tab === 'codex') {
      const list = [...Object.entries(ENEMIES), ...Object.entries(BOSSES)];
      return `<div class="list codex">${list.map(([k, e]) => S.met[k] ? `<div class="row"><b>${e.name}${BOSSES[k] ? ' 👑' : ''}</b><span>${e.fact}</span></div>` : `<div class="row dim"><b>???</b><span>${AREAS[e.area]?.name || '어딘가'}에 있다</span></div>`).join('')}</div>`;
    }
    if (this.tab === 'set') {
      const p = G.prefs;
      return `<div class="list"><div class="row"><b>화질</b><span>느리면 낮음</span><div class="seg">${['auto:자동', 'low:낮음', 'high:높음'].map((s) => { const [v, n] = s.split(':'); return `<button data-q="${v}" class="${p.q === v ? 'on' : ''}">${n}</button>`; }).join('')}</div></div>
        <div class="row"><b>소리</b><button data-snd class="${p.snd ? 'on' : ''}">${p.snd ? '켜짐' : '꺼짐'}</button></div>
        <div class="row"><b>시점 감도</b><div class="seg">${[0.6, 1, 1.5].map((v) => `<button data-sens="${v}" class="${p.sens === v ? 'on' : ''}">${v === 0.6 ? '느림' : v === 1 ? '보통' : '빠름'}</button>`).join('')}</div></div>
        <div class="row"><b>상하 반전</b><button data-inv class="${p.invertY ? 'on' : ''}">${p.invertY ? '켜짐' : '꺼짐'}</button></div>
        <div class="row"><b>난이도</b><div class="seg"><button data-diff="normal" class="${G.S.diff === 'normal' ? 'on' : ''}">보통</button><button data-diff="easy" class="${G.S.diff === 'easy' ? 'on' : ''}">쉬움</button></div></div>
        <div class="row"><b>조작 방법</b><button data-how>보기</button></div>
        <div class="row"><b>처음부터</b><span>모든 기록이 지워진다</span><button data-reset class="danger">초기화</button></div></div>`;
    }
    return '';
  }
  pickHtml() {
    const S = this.G.S, k = this.pickSlot; let opts = [];
    if (k === 'rh') opts = S.weapons.map((w, i) => ({ v: i, n: `${WEAPONS[w.id].name}${w.up ? ' +' + w.up : ''}`, s: `${ICON[WEAPONS[w.id].cls]} 요구 근${WEAPONS[w.id].req[0]} 기${WEAPONS[w.id].req[1]}${WEAPONS[w.id].req[2] ? ' 면' + WEAPONS[w.id].req[2] : ''} · 무게 ${WEAPONS[w.id].w} · 공격력 ${this.G.weaponAR(S, i)}`, d: WEAPONS[w.id].desc }));
    if (k === 'lh') opts = [{ v: '', n: '없음 (양손)' }, ...S.shields.map((s) => ({ v: s, n: SHIELDS[s].name, s: `막기 ${SHIELDS[s].guard}% · 강도 ${SHIELDS[s].stab} · 패링 ${SHIELDS[s].parry ? '가능' : '불가'} · 무게 ${SHIELDS[s].w}`, d: SHIELDS[s].desc }))];
    if (k.startsWith('a_')) opts = Object.keys(S.armor).concat(['stem']).filter((v, i, a) => a.indexOf(v) === i).map((a) => ({ v: a, n: ARMOR[a].name, s: `방어 ${ARMOR[a].def} · 강인도 ${ARMOR[a].poise} · 무게 ${ARMOR[a].w}${ARMOR[a].res ? ' · 내성 ' + ARMOR[a].res : ''}` }));
    if (k === 'r0' || k === 'r1') opts = [{ v: '', n: '없음' }, ...S.rings.map((r) => ({ v: r, n: RINGS[r].name, s: RINGS[r].desc }))];
    if (k === 'sp') opts = [{ v: '', n: '없음' }, ...S.spells.map((s) => ({ v: s, n: SPELLS[s].name, s: `집중력 ${SPELLS[s].fp} · ${SPELLS[s].desc}` }))];
    if (k[0] === 'q') opts = [{ v: '', n: '없음' }, { v: 'atp', n: 'ATP 플라스크' }, { v: 'nadh', n: 'NADH 플라스크' }, ...Object.keys(S.items).filter((i) => ITEMS[i] && ITEMS[i].use && S.items[i] > 0).map((i) => ({ v: i, n: ITEMS[i].name + ' ×' + S.items[i] }))];
    return `<div class="pick-list"><h3>고르기</h3>${opts.map((o) => `<button class="row" data-pick="${o.v}"><b>${o.n}</b>${o.s ? `<span>${o.s}</span>` : ''}${o.d ? `<small>${o.d}</small>` : ''}</button>`).join('')}</div>`;
  }
  npcHtml(id) {
    const G = this.G, S = G.S, N = NPCS[id];
    if (N.role === 'level') {
      const nst = this.nst || (this.nst = { ...S.st }), lv0 = G.level(), add = Object.keys(nst).reduce((a, k) => a + nst[k] - S.st[k], 0);
      let cost = 0; for (let i = 0; i < add; i++) cost += G.levelCost(lv0 + i);
      const can = cost <= S.souls;
      return `<div class="lvl"><p>레벨 <b>${lv0}</b> → <b>${lv0 + add}</b> · 필요 항원 조각 <b class="${can ? '' : 'bad'}">${fmt(cost)}</b> (다음 1레벨 ${fmt(G.levelCost(lv0 + add))})</p>${STATS.map(([k, n, e]) => `<div class="row"><b>${n}</b><span>${e}</span><button data-sm="${k}" ${nst[k] <= S.st[k] ? 'disabled' : ''}>−</button><i class="${nst[k] > S.st[k] ? 'up' : ''}">${nst[k]}</i><button data-sp="${k}" ${nst[k] >= 99 ? 'disabled' : ''}>+</button></div>`).join('')}
        <p class="pv">최대 체력 ${maxHP(nst.vig)} · 집중력 ${maxFP(nst.att)} · 스태미나 ${maxST(nst.end)} · 무게 한도 ${maxLoad(nst.vit).toFixed(1)}</p>
        <div class="row2"><button class="tb" data-lvok ${add && can ? '' : 'disabled'}>힘으로 바꾼다</button></div></div>
        <h3>플라스크</h3><div class="list"><div class="row"><b>ATP ${S.flask.atp} · NADH ${S.flask.nadh}</b><span>체력/집중력 플라스크 비율</span><button data-fl="-1" ${S.flask.atp <= 0 ? 'disabled' : ''}>ATP→NADH</button><button data-fl="1" ${S.flask.nadh <= 0 ? 'disabled' : ''}>NADH→ATP</button></div>
        <div class="row"><b>미토콘드리아 조각 ×${S.items.mito || 0}</b><span>건네면 플라스크 +1</span><button data-mito ${(S.items.mito || 0) > 0 ? '' : 'disabled'}>건넨다</button></div>
        <div class="row"><b>크레아틴 가루 ×${S.items.creatine || 0}</b><span>플라스크 회복량 +</span><button data-crea ${(S.items.creatine || 0) > 0 ? '' : 'disabled'}>쓴다</button></div></div>`;
    }
    if (N.role === 'smith') {
      return `<div class="list">${S.weapons.map((w, i) => { const W = WEAPONS[w.id]; if (W.boss && w.up >= 5) return ''; const max = W.boss ? 5 : 10; if (w.up >= max) return `<div class="row"><b>${W.name} +${w.up}</b><span>최대 강화</span></div>`; const c = upCost(w.up), has = S.items[c.mat] || 0, ok = has >= c.n && S.souls >= c.souls; const nw = { ...S, weapons: S.weapons.map((x, j) => (j === i ? { ...x, up: x.up + 1 } : x)) };
        return `<div class="row"><b>${W.name} +${w.up} → +${w.up + 1}</b><span>공격력 ${G.weaponAR(S, i)} → ${G.weaponAR(nw, i)} · ${ITEMS[c.mat].name} ${has}/${c.n} · ✦ ${fmt(c.souls)}</span><button data-up="${i}" ${ok ? '' : 'disabled'}>강화</button></div>`; }).join('')}</div><p class="hint">효소 결정은 지역 곳곳과 파지 상인에게서 구할 수 있다.</p>`;
    }
    if (N.role === 'shop') {
      const bosses = Object.keys(S.bossDead).filter((b) => b !== 'macro').length;
      const stock = SHOP_STOCK.filter(([, , need]) => need <= bosses);
      const name = (id, k) => (k === 'weapon' ? WEAPONS : k === 'shield' ? SHIELDS : k === 'ring' ? RINGS : ITEMS)[id];
      return `<div class="list">${stock.map(([id, k]) => { const it = name(id, k), owned = (k === 'shield' && S.shields.includes(id)) || (k === 'ring' && S.rings.includes(id)), price = Math.round((it.price || 100) * (1 + S.ng * 0.3));
        return `<div class="row"><b>${it.name}</b><span>${it.desc || ''}</span><button data-buy="${id}|${k}" ${owned || S.souls < price ? 'disabled' : ''}>${owned ? '가짐' : '✦ ' + fmt(price)}</button></div>`; }).join('')}</div><p class="hint">군주를 쓰러뜨릴 때마다 물건이 늘어난다. (${bosses}/4)</p>`;
    }
    if (N.role === 'spell') {
      return `<div class="list">${SPELL_STOCK.map((id) => { const sp = SPELLS[id], owned = S.spells.includes(id); return `<div class="row"><b>${sp.name}</b><span>${sp.desc} · 집중력 ${sp.fp}</span><button data-spell="${id}" ${owned || S.souls < sp.price ? 'disabled' : ''}>${owned ? '배움' : '✦ ' + fmt(sp.price)}</button></div>`; }).join('')}</div><p class="hint">마법은 지팡이를 오른손에 들어야 쓸 수 있다. 위력은 면역력에 따라 오른다.</p>`;
    }
    if (N.role === 'quest') {
      const n = Object.keys(S.bossDead).length, gifts = [['needle', 10, 1], ['parry', 0, 2], ['enz2', 3, 3], ['greed', 0, 5]];
      const got = S.tkGift || 0; const next = gifts.find((g, i) => i >= got && n >= g[2]);
      return `<p class="hint">${n >= 5 ? '“태초의 장소에서… 기다리고 있을게.”' : '“군주를 쓰러뜨리면 다시 이야기하자.”'}</p>${next ? `<div class="row2"><button class="tb" data-gift>선물을 받는다</button></div>` : ''}`;
    }
    return '';
  }
  // ------------------------------------------------------------ 엔딩
  ending() {
    this.modal(`<h2>태초의 장소</h2><div class="msg">최초의 세포가 무릎을 꿇었다. 근원의 불씨가 손끝에서 흔들린다.<br><br>불씨를 이어 새 시대를 밝힐 것인가, 아니면 불씨를 놓아 모든 세포를 쉬게 할 것인가.</div><div class="row2"><button class="tb" data-end="link">불씨를 잇는다</button><button class="tb ghost" data-end="dark">불씨를 놓아준다</button></div>`);
    $('#mbox').onclick = (e) => { const b = e.target.closest('[data-end]'); if (!b) return; const k = b.dataset.end; this.G.setEnding(k);
      this.modal(`<h2>${k === 'link' ? '불씨 잇기' : '어둠의 시대'}</h2><div class="msg">${k === 'link' ? '당신은 스스로를 태워 불씨를 이었다. 숙주의 몸은 다시 따뜻해지고, 세포들은 새로운 시대를 맞는다.' : '당신은 불씨를 놓아주었다. 불꽃이 잦아들고, 모든 세포가 오랜 잠에 든다. 그러나 어둠 속에서도 생명은 언젠가 다시 시작될 것이다.'}<br><br><b>— 끝 —</b><br>죽은 횟수 ${this.G.S.deaths} · 레벨 ${this.G.level()} · ${Math.floor(this.G.S.time / 60)}분</div><div class="row2"><button class="tb" data-ng>다음 회차 (적이 강해진다)</button><button class="tb ghost" data-x>계속 둘러보기</button></div>`);
      $('#mbox').onclick = (ev) => { if (ev.target.closest('[data-ng]')) { this.closeAll(); this.G.ngPlus(); } else if (ev.target.closest('[data-x]')) this.closeAll(); };
    };
  }
  // ------------------------------------------------------------ 클릭 처리
  bind() {
    $('#mbody').addEventListener('click', (e) => this.click(e));
  }
  click(e) {
    const G = this.G, S = G.S, b = e.target.closest('button'); if (!b || b.disabled) return; G.SFX.ui();
    const ds = b.dataset;
    if (ds.a === 'close') { this.nst = null; this.pickSlot = null; return this.closeAll(); }
    if (ds.a === 'equipM') { this.open = 'equip'; this.tab = 'eq'; return this.render(); }
    if (ds.tab) { this.tab = ds.tab; this.pickSlot = null; return this.render(); }
    if (ds.warp) { const [a, l] = ds.warp.split('|'); this.closeAll(); G.refill(); G.travel(a, l); return; }
    if (ds.slot) { this.pickSlot = this.pickSlot === ds.slot ? null : ds.slot; return this.render(); }
    if (ds.pick !== undefined) {
      const k = this.pickSlot, v = ds.pick;
      if (k === 'rh') S.eq.rh = +v; else if (k === 'lh') S.eq.lh = v || null; else if (k.startsWith('a_')) S.eq.armor[k.slice(2)] = v; else if (k === 'r0' || k === 'r1') { const i = +k[1]; if (v && S.eq.rings[1 - i] === v) S.eq.rings[1 - i] = null; S.eq.rings[i] = v || null; } else if (k === 'sp') S.eq.spell = v || null; else if (k[0] === 'q') S.eq.quick[+k[1]] = v || null;
      this.pickSlot = null; G.dressPlayer(); this.qkey = ''; G.save(); return this.render();
    }
    if (ds.use) { const id = ds.use; const it = ITEMS[id]; if (it.use === 'souls' && S.items[id] > 0) { S.items[id]--; S.souls += it.v; this.souls(it.v); } else if (it.use === 'cure' && S.items[id] > 0) { S.items[id]--; G.stat.status[it.cure] = 0; if (it.cure === 'poison') G.stat.poisoned = 0; if (it.cure === 'fire') G.stat.burning = 0; if (it.cure === 'virus') G.stat.virus = 0; } else if (it.use === 'home') { this.closeAll(); S.items[id]--; G.refill(); G.travel(S.last.area, S.last.lamp); return; } return this.render(); }
    if (ds.q) { G.prefs.q = ds.q; G.savePrefs(); G.save(); location.reload(); return; }
    if (ds.snd !== undefined) { G.prefs.snd = !G.prefs.snd; G.savePrefs(); return this.render(); }
    if (ds.sens) { G.prefs.sens = +ds.sens; G.savePrefs(); return this.render(); }
    if (ds.inv !== undefined) { G.prefs.invertY = !G.prefs.invertY; G.savePrefs(); return this.render(); }
    if (ds.diff) { S.diff = ds.diff; return this.render(); }
    if (ds.how !== undefined) return this.how();
    if (ds.reset !== undefined) { if (confirm('정말 처음부터 할까요? 모든 기록이 사라집니다.')) G.reset(); return; }
    // 사제
    if (ds.sp) { this.nst[ds.sp]++; return this.render(); } if (ds.sm) { this.nst[ds.sm]--; return this.render(); }
    if (ds.lvok !== undefined) { const lv0 = G.level(), add = Object.keys(this.nst).reduce((a, k) => a + this.nst[k] - S.st[k], 0); let cost = 0; for (let i = 0; i < add; i++) cost += G.levelCost(lv0 + i); if (cost > S.souls) return; S.souls -= cost; S.st = { ...this.nst }; this.nst = null; G.refill(); G.SFX.lamp(); this.toast(`레벨 ${G.level()}이(가) 되었다`); G.save(); return this.render(); }
    if (ds.fl) { const k = +ds.fl; if (k < 0 && S.flask.atp > 0) { S.flask.atp--; S.flask.nadh++; } if (k > 0 && S.flask.nadh > 0) { S.flask.nadh--; S.flask.atp++; } G.refill(); return this.render(); }
    if (ds.mito !== undefined) { S.items.mito--; S.flask.atp++; G.refill(); this.toast('플라스크가 하나 늘었다'); G.SFX.lamp(); return this.render(); }
    if (ds.crea !== undefined) { S.items.creatine--; S.flask.lv++; this.toast('플라스크 회복량이 늘었다'); G.SFX.lamp(); return this.render(); }
    if (ds.up) { const i = +ds.up, w = S.weapons[i], c = upCost(w.up); if ((S.items[c.mat] || 0) < c.n || S.souls < c.souls) return; S.items[c.mat] -= c.n; S.souls -= c.souls; w.up++; G.SFX.buy(); this.toast(`${WEAPONS[w.id].name} +${w.up}`); this.qkey = ''; G.save(); return this.render(); }
    if (ds.buy) { const [id, k] = ds.buy.split('|'); const it = (k === 'weapon' ? WEAPONS : k === 'shield' ? SHIELDS : k === 'ring' ? RINGS : ITEMS)[id]; const price = Math.round((it.price || 100) * (1 + S.ng * 0.3)); if (S.souls < price) return; S.souls -= price; G.giveItem(k === 'item' ? { item: id, n: 1 } : { [k]: id }, true); G.SFX.buy(); this.toast(`${it.name}을(를) 샀다`); G.save(); return this.render(); }
    if (ds.spell) { const sp = SPELLS[ds.spell]; if (S.souls < sp.price) return; S.souls -= sp.price; S.spells.push(ds.spell); if (!S.eq.spell) S.eq.spell = ds.spell; G.SFX.buy(); this.toast(`${sp.name}을(를) 배웠다`); G.save(); return this.render(); }
    if (ds.gift !== undefined) { const gifts = [['needle', 10, 1], ['parry', 0, 2], ['enz2', 3, 3], ['greed', 0, 5]], i = S.tkGift || 0, g = gifts[i]; if (!g) return; S.tkGift = i + 1; G.giveItem(g[1] ? { item: g[0], n: g[1] } : { ring: g[0] }); G.save(); return this.render(); }
  }
}
function itemIcon(k) { return { home: '🏠', moss: '🌿', clot: '🩸', coolant: '❄️', ifn: '💊', needle: '📍', peroxide: '🫧', mem1: '💠', mem2: '💠', mem3: '💎', enz1: '🔹', enz2: '🔷', enz3: '⭐', mito: '🔆', creatine: '🧂' }[k] || '◆'; }
