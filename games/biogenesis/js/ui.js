/* BIOGENESIS — 화면(UI): 타이틀·캐릭터 선택·연구소·도감·업적·설정·레벨업·보물·이벤트·일시정지·결과·안내 */
(() => {
  'use strict';
  const BG = window.BG, D = BG.DATA, SPR = BG.SPR, AU = BG.Audio, G = BG.G, Save = BG.Save;
  const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const urlCache = {};
  const iconURL = (shape, color) => urlCache[shape + color] || (urlCache[shape + color] = SPR.icon(shape, color).toDataURL());
  const sprURL = (id, anim, f = 0) => { const k = id + anim + f; return urlCache[k] || (urlCache[k] = SPR.get(id, anim, f).toDataURL()); };
  const RAR = ['', '흔함', '드묾', '희귀'];
  const fmtT = s => { s = Math.floor(s); return Math.floor(s / 60) + '분 ' + String(s % 60).padStart(2, '0') + '초'; };

  const UI = BG.UI = {};
  let modalStack = 0;
  function show(id) { $$('.screen').forEach(s => s.classList.toggle('on', s.id === id)); }
  function hideScreens() { $$('.screen').forEach(s => s.classList.remove('on')); }
  function openModal(html, cls = '') {
    const m = $('#modal'); m.className = 'on ' + cls; m.innerHTML = '<div class="mbox">' + html + '</div>';
    if (G.state === 'play') { G.state = 'modal'; BG.paused = true; }
    modalStack++;
    return m;
  }
  function closeModal() { const m = $('#modal'); m.className = ''; m.innerHTML = ''; modalStack = 0; if (G.state === 'modal') G.resume(); }
  UI.closeModal = closeModal;
  function click(el, fn) { el.addEventListener('click', e => { AU.unlock(); AU.play('ui'); fn(e); }); }

  // ───────── 안내 ─────────
  UI.toast = (msg, kind = '') => {
    const box = $('#toasts'), d = document.createElement('div'); d.className = 'toast ' + kind; d.textContent = msg; box.appendChild(d);
    setTimeout(() => d.classList.add('out'), 2300); setTimeout(() => d.remove(), 2800);
    while (box.children.length > 4) box.firstChild.remove();
  };
  UI.zoneBanner = (step, type) => {
    const z = D.ZONE[type], b = $('#banner');
    const C = G.R.ch; b.innerHTML = `<div class="b1">CHAPTER ${C.id} · ${C.name} — ${step + 1}/10</div><div class="b2" style="color:${z.color}">${z.name}</div>`;
    b.className = 'on'; clearTimeout(UI._bt); UI._bt = setTimeout(() => b.className = '', 1900);
  };
  UI.bossIntro = B => {
    const b = $('#bossBanner'); b.innerHTML = `<div class="s">${esc(B.sub)}</div><div class="n">${esc(B.name)}</div>`; b.className = 'on';
    setTimeout(() => b.className = '', 2400);
    $('#bossName').textContent = B.name; $('#bossName').classList.add('on');
  };
  UI.bossOut = () => $('#bossName').classList.remove('on');
  let lastPrompt = '';
  UI.prompt = p => {
    const el = $('#prompt'), key = p ? p.text + (p.ok === false ? 0 : 1) : '';
    if (key === lastPrompt) return; lastPrompt = key;
    if (!p) { el.className = ''; return; }
    el.className = 'on' + (p.portal ? ' portal' : '') + (p.ok === false ? ' no' : '');
    el.innerHTML = `<b>${esc(p.text)}</b>${p.sub ? '<small>' + esc(p.sub) + '</small>' : ''}${p.portal ? '' : '<i>' + (BG.Input.usingTouch ? '눌러서 구매' : 'F 키 / 클릭으로 구매') + '</i>'}`;
  };
  $('#prompt').addEventListener('pointerdown', e => { e.preventDefault(); if (G.promptAct) G.promptAct(); });

  // ───────── 레벨업 / 보물 ─────────
  function cardHTML(c, i) {
    if (c.type === 'item') { const it = c.it, syn = D.SYNERGIES.filter(s => s.need.includes(it.id) && s.need.some(n => n !== it.id && G.R.items.includes(n)));
      return `<button class="card r${it.r}" data-i="${i}"><span class="tag">소기관 · ${RAR[it.r]}</span><img src="${iconURL(it.shape, it.color)}" alt=""><b>${esc(it.name)}</b><p>${esc(it.desc)}</p>${syn.length ? `<em>시너지 완성: ${esc(syn.map(s => s.name).join(', '))}</em>` : ''}</button>`; }
    const u = c.u, lv = u.skill ? G.R.sk[u.skill] : 0;
    return `<button class="card up${u.skill ? ' sk' : ''}" data-i="${i}"><span class="tag">${u.skill ? '기술 강화 ' + (lv + 1) + '/3' : '세포 강화'}</span><img src="${iconURL(u.shape, u.color)}" alt=""><b>${esc(u.name)}</b><p>${esc(u.desc)}</p></button>`;
  }
  UI.levelUp = cards => {
    AU.play('level');
    const R = G.R;
    const m = openModal(`<h2 class="lv">진화! <span>LV ${R.level}</span></h2><p class="sub">하나를 골라 세포를 강화하세요</p><div class="cards">${cards.map(cardHTML).join('')}</div>
      <div class="mrow"><button class="btn ghost" id="reroll" ${R.rerolls > 0 ? '' : 'disabled'}>다시 뽑기 (${R.rerolls})</button></div>`, 'lvup');
    m.querySelectorAll('.card').forEach(b => click(b, () => {
      const c = cards[+b.dataset.i]; closeModal();
      if (c.type === 'item') { G.giveItem(c.it.id); UI.toast('「' + c.it.name + '」 흡수', 'ok'); } else G.applyUpgrade(c.u);
    }));
    click(m.querySelector('#reroll'), () => { if (R.rerolls <= 0) return; R.rerolls--; closeModal(); UI.levelUp(G.rollCards()); });
  };
  UI.chooseItems = (list, title, sub) => {
    if (!list.length) { UI.toast('더 얻을 수 있는 소기관이 없다', 'warn'); return; }
    const m = openModal(`<h2>${esc(title)}</h2><p class="sub">${esc(sub)}</p><div class="cards">${list.map(cardHTML).join('')}</div><div class="mrow"><button class="btn ghost" id="skip">그냥 두기</button></div>`, 'lvup');
    m.querySelectorAll('.card').forEach(b => click(b, () => { const c = list[+b.dataset.i]; closeModal(); G.giveItem(c.it.id); UI.toast('「' + c.it.name + '」 흡수', 'ok'); }));
    click(m.querySelector('#skip'), closeModal);
  };
  UI.chapterClear = (R, next) => {
    const n = D.CHAPTERS[R.chi + 1];
    const m = openModal(`<div class="rt" style="color:var(--yl);font-weight:900;letter-spacing:.2em">CHAPTER ${R.ch.id} CLEAR</div><h2>${esc(R.ch.name)} 정화 완료!</h2>
      <p class="evText">${esc(n.intro || '세포막 아래 깊은 곳에서 거대한 에너지의 맥박이 느껴진다…')}<br>다음 목적지: <b style="color:#ffb040">CHAPTER ${n.id} 「${esc(n.name)}」</b></p>
      <p class="sub">체력이 모두 회복되고, 지금 가진 소기관과 레벨은 그대로 이어집니다.</p>
      <div class="mrow"><button class="btn" id="ccGo">더 깊이 내려간다</button></div>`, 'event');
    AU.play('clear');
    click(m.querySelector('#ccGo'), () => { closeModal(); next(); });
  };
  UI.event = ev => {
    const m = openModal(`<div class="evIcon"><img src="${sprURL('altar', 'i', 0)}" alt=""></div><h2>${esc(ev.title)}</h2><p class="evText">${esc(ev.text)}</p><div class="evOpts">${ev.opts.map((o, i) => `<button class="btn opt" data-i="${i}">${esc(o.t)}</button>`).join('')}</div>`, 'event');
    m.querySelectorAll('.opt').forEach(b => click(b, () => {
      const r = G.eventChoice(ev.opts[+b.dataset.i].k);
      if (r === false) return; // 조건 부족: 다른 선택 가능
      if (r === 'chain') return; // 다른 창이 이어서 열림
      closeModal();
    }));
  };

  // ───────── 일시정지 ─────────
  UI.pause = () => {
    if (G.state !== 'play') return;
    const R = G.R;
    const items = R.items.map(id => { const it = D.ITEM[id]; return `<span class="it" title="${esc(it.name + ' — ' + it.desc)}"><img src="${iconURL(it.shape, it.color)}" alt=""><small>${esc(it.name)}</small></span>`; }).join('') || '<span class="none">아직 흡수한 소기관이 없습니다</span>';
    const syn = R.syn.map(s => { const sy = D.SYNERGIES.find(x => x.id === s); return `<li><b>${esc(sy.name)}</b> ${esc(sy.desc)}</li>`; }).join('') || '<li class="none">없음</li>';
    const st = R.st;
    const m = openModal(`<h2>일시 정지</h2>
      <div class="stats"><span>공격력 <b>${st.dmg.toFixed(2)}</b></span><span>공격 속도 <b>${st.rate.toFixed(2)}/초</b></span><span>사거리 <b>${Math.round(st.range * 2)}</b></span><span>이동 <b>${(st.spd / 22).toFixed(1)}</b></span><span>치명타 <b>${Math.round(st.crit * 100)}%</b></span><span>투사체 <b>${st.shots}</b></span><span>대시 <b>${st.dashCd.toFixed(2)}초</b></span><span>처치 <b>${R.kills}</b></span></div>
      <h3>소기관</h3><div class="items">${items}</div><h3>시너지</h3><ul class="syn">${syn}</ul>
      <div class="mrow"><button class="btn" id="pResume">계속하기</button><button class="btn ghost" id="pSet">설정</button><button class="btn ghost danger" id="pQuit">포기하고 나가기</button></div>`, 'pause');
    click(m.querySelector('#pResume'), closeModal);
    click(m.querySelector('#pSet'), () => settingsModal(() => { closeModal(); G.state = 'play'; UI.pause(); }));
    click(m.querySelector('#pQuit'), () => { closeModal(); G.state = 'modal'; G.endRun(false); });
  };

  // ───────── 결과 ─────────
  UI.result = (win, s) => {
    $('#bossName').classList.remove('on'); UI.prompt(null);
    const items = s.items.map(id => `<img title="${esc(D.ITEM[id].name)}" src="${iconURL(D.ITEM[id].shape, D.ITEM[id].color)}" alt="">`).join('');
    const z = $('#result');
    z.innerHTML = `<div class="rbox ${win ? 'win' : 'lose'}"><div class="rt">${win ? 'CHAPTER ' + s.ch + ' CLEAR' : 'CELL LOST'}${s.hard ? '<span class="hd">HARD</span>' : ''}</div><h2>${win ? s.chName + ' 정화 완료!' : '세포가 소멸했다…'}</h2>
      <p class="sub">${win ? (s.ch >= D.CHAPTERS.length ? '세포에서 신경까지, 몸 전체를 정화했다. 생명이 다시 깨어난다 — 모든 챕터 클리어!</p><div class="epi"><p>망각의 군주가 흩어지자, 엉켜 있던 신호가 하나씩 제자리를 찾았다.</p><p>미토콘드리아가 다시 불을 지피고, 핵은 올바른 설계도를 읽고, 붉은 강은 고요히 흐른다.</p><p>그리고 몸 어딘가에서 — 첫 번째 심장 박동이 울렸다. <b>생명의 기원이 다시 시작된다.</b></p></div><p class="sub">' + (Save.data.unlock.chloro ? '새 세포 CHLORO를 깨울 수 있다. 다른 세포로도 끝까지 가 보자!' : '') : '지금 만들어진 마지막 챕터까지 정화했다.') : '챕터 ' + s.ch + ' 「' + s.chName + '」에서 쓰러졌다. 연구소에서 세포를 강화해 다시 도전하세요.'}</p>
      <div class="rgrid"><div><small>도달</small><b>${s.ch}-${s.step + 1}</b></div><div><small>처치</small><b>${s.kills}</b></div><div><small>레벨</small><b>${s.level}</b></div><div><small>시간</small><b>${fmtT(s.time)}</b></div><div class="gene"><small>유전자 조각</small><b>+${s.genes}</b></div></div>
      <div class="ritems">${items || '<span class="none">소기관 없음</span>'}</div>${s.syn.length ? `<p class="rsyn">시너지: ${esc(s.syn.map(x => D.SYNERGIES.find(y => y.id === x).name).join(' · '))}</p>` : ''}
      <p class="seed">씨앗 번호 ${s.seed}</p>
      <div class="mrow"><button class="btn" id="rAgain">다시 탐험</button><button class="btn ghost" id="rLab">연구소</button><button class="btn ghost" id="rTitle">타이틀로</button></div></div>`;
    show('result');
    click($('#rAgain'), () => startRun());
    click($('#rLab'), () => { titleScreen(); labScreen(); });
    click($('#rTitle'), titleScreen);
  };

  // ───────── 타이틀 ─────────
  function titleScreen() {
    G.state = 'title'; BG.paused = false; AU.music('title'); G.R = null;
    $('#hud').classList.remove('on'); closeModal();
    $('#tGenes').textContent = Save.data.genes;
    show('title');
  }
  let chosen = 'cell01';
  function startRun() {
    hideScreens(); $('#hud').classList.add('on');
    G.newRun(chosen);
    const MI = chosen === 'mito', BT = (D.CHARS.find(c => c.id === chosen) || {}).btn; $('#lbQ').innerHTML = 'Q<br>' + (BT ? BT.q : MI ? '폭발' : '파동'); $('#lbE').innerHTML = 'E<br>' + (BT ? BT.e : MI ? '열기' : '폭탄'); $('#lbR').innerHTML = 'R<br>' + (BT ? BT.r : MI ? '과부하' : '분열');
    document.body.classList.toggle('touch', BG.Input.usingTouch || matchMedia('(pointer:coarse)').matches);
  }
  UI.startRun = startRun; UI.titleScreen = titleScreen;

  function selectScreen() {
    const z = $('#selList');
    const ok = c => c.playable || (c.unlockKey && Save.data.unlock[c.unlockKey]);
    z.innerHTML = D.CHARS.map((c, i) => {
      const s = c.stat; const img = ok(c) ? `<img src="${sprURL(c.spr, 'idle', 0)}" alt="">` : `<div class="lockc" style="--c:${c.color}">?</div>`;
      return `<button class="ch ${ok(c) ? '' : 'locked'} ${i === 0 ? 'sel' : ''}" data-i="${i}">${img}<b>${c.name}</b><small>${esc(c.title)}</small></button>`;
    }).join('');
    const showInfo = i => {
      const c = D.CHARS[i], s = c.stat;
      $('#selInfo').innerHTML = `<h3 style="color:${c.color}">${c.name} <small>${esc(c.title)}</small></h3><p>${esc(c.desc)}</p>
        <div class="stats"><span>체력 <b>${s.hp}</b></span><span>속도 <b>${s.spd}</b></span><span>공격력 <b>${s.dmg}</b></span><span>공격 간격 <b>${s.interval}초</b></span><span>사거리 <b>${s.range}</b></span><span>대시 <b>${s.dash}초</b></span></div>
        ${ok(c) ? `<p class="skl">Q ${esc(c.skills.q)} · E ${esc(c.skills.e)} · R ${esc(c.skills.r)}</p>` : `<p class="lockTxt">🔒 ${esc(c.unlock)}</p>`}`;
      $('#selGo').disabled = !ok(c); if (ok(c)) chosen = c.id;
      z.querySelectorAll('.ch').forEach(b => b.classList.toggle('sel', +b.dataset.i === i));
    };
    z.querySelectorAll('.ch').forEach(b => click(b, () => showInfo(+b.dataset.i)));
    const setMode = m => { Save.data.mode = m; Save.save(); $('#selMode').querySelectorAll('.mode').forEach(b => b.classList.toggle('on', b.dataset.m === m)); };
    $('#selMode').querySelectorAll('.mode').forEach(b => click(b, () => setMode(b.dataset.m)));
    setMode(Save.data.mode === 'hard' ? 'hard' : 'normal');
    showInfo(0); show('select');
  }
  function labScreen() {
    const L = Save.data.lab;
    const render = () => {
      $('#labGenes').textContent = Save.data.genes;
      $('#labList').innerHTML = D.LAB.map(u => { const lv = L[u.id] || 0, max = lv >= u.max, cost = u.cost[lv];
        return `<div class="lab"><div><b>${esc(u.name)}</b> <span class="pip">${'●'.repeat(lv)}${'○'.repeat(u.max - lv)}</span><p>${esc(u.desc)}</p></div><button class="btn sm" data-id="${u.id}" ${max || Save.data.genes < cost ? 'disabled' : ''}>${max ? '완료' : '🧬 ' + cost}</button></div>`; }).join('');
      $('#labList').querySelectorAll('button').forEach(b => click(b, () => { const u = D.LAB.find(x => x.id === b.dataset.id), lv = L[u.id] || 0, c = u.cost[lv]; if (lv >= u.max || Save.data.genes < c) return; Save.data.genes -= c; L[u.id] = lv + 1; Save.save(); AU.play('level'); render(); }));
    };
    render(); show('lab');
  }
  function codexScreen(tab = 'e') {
    const cx = Save.data.codex;
    $$('#codex .tab').forEach(t => t.classList.toggle('on', t.dataset.t === tab));
    let html = '';
    if (tab === 'e') {
      const all = [...Object.entries(D.ENEMIES).map(([id, e]) => ({id, e, spr: e.spr, anim: 'walk'})), ...Object.entries(D.BOSSES).map(([id, e]) => ({id, e, spr: e.spr, anim: 'walk', boss: true}))];
      html = all.map(({id, e, spr, anim, boss}) => { const seen = cx.e[id];
        return `<div class="cx ${seen ? '' : 'unk'} ${boss ? 'boss' : ''}"><div class="pic">${seen ? `<img src="${sprURL(spr, anim, 0)}" alt="">` : '?'}</div><div><b>${seen ? esc(e.name) : '???'}</b>${boss ? ' <i>' + esc(e.sub) + '</i>' : e.special ? ' <i>특수</i>' : ''}<p>${seen ? esc(e.desc) : '아직 만나지 못했다'}</p>${seen && !boss ? `<small>처치 ${Math.floor(seen)}</small>` : ''}</div></div>`; }).join('');
    } else {
      html = D.ITEMS.map(it => { const seen = cx.i[it.id]; return `<div class="cx sm ${seen ? '' : 'unk'}"><div class="pic">${seen ? `<img src="${iconURL(it.shape, it.color)}" alt="">` : '?'}</div><div><b>${seen ? esc(it.name) : '???'}</b> <i>${RAR[it.r]}</i><p>${seen ? esc(it.desc) : '아직 얻지 못했다'}</p></div></div>`; }).join('')
        + '<h3 class="full">시너지</h3>' + D.SYNERGIES.map(s => `<div class="cx sm syn"><div><b>${esc(s.name)}</b><p>${esc(s.need.map(n => cx.i[n] ? D.ITEM[n].name : '???').join(' + '))} → ${esc(s.desc)}</p></div></div>`).join('');
    }
    const ne = Object.keys(cx.e).length, ni = Object.keys(cx.i).length;
    $('#cxCount').textContent = `몬스터 ${ne}/${Object.keys(D.ENEMIES).length + Object.keys(D.BOSSES).length} · 소기관 ${ni}/${D.ITEMS.length}`;
    $('#cxList').innerHTML = html; show('codex');
  }
  function achScreen() {
    const A = Save.data.ach, S = Save.data.stats;
    $('#achList').innerHTML = D.ACH.map(a => `<div class="ach ${A[a.id] ? 'got' : ''}"><span>${A[a.id] ? '★' : '☆'}</span><div><b>${esc(a.name)}</b><p>${esc(a.desc)}</p></div></div>`).join('');
    $('#achStats').innerHTML = `탐험 ${S.runs}회 · 클리어 ${S.clears}회 · 누적 처치 ${S.kills} · 최고 도달 ${Math.min(10, S.best + 1)}/10`;
    show('achs');
  }
  function settingsModal(back) {
    const s = Save.data.set;
    const m = openModal(`<h2>설정</h2><div class="set">
      <label>배경 음악 <input type="range" id="sMus" min="0" max="1" step="0.05" value="${s.music}"></label>
      <label>효과음 <input type="range" id="sSfx" min="0" max="1" step="0.05" value="${s.sfx}"></label>
      <label class="ck"><input type="checkbox" id="sAuto" ${s.auto ? 'checked' : ''}> 자동 공격 (가까운 적을 자동 조준)</label>
      <label class="ck"><input type="checkbox" id="sShake" ${s.shake ? 'checked' : ''}> 화면 흔들림</label>
      <label class="ck"><input type="checkbox" id="sNums" ${s.nums ? 'checked' : ''}> 피해 숫자 표시</label>
      <p class="note">PC: WASD 이동 · 마우스 조준 · 왼쪽 클릭 공격 · Space 대시 · Q/E/R 기술 · ESC 일시정지<br>휴대폰: 왼쪽 조이스틱 이동 · 오른쪽 버튼 공격/대시/기술</p>
      <button class="btn ghost danger sm" id="sReset">저장 기록 초기화</button></div>
      <div class="mrow"><button class="btn" id="sBack">확인</button></div>`, 'settings');
    const upd = () => { s.music = +m.querySelector('#sMus').value; s.sfx = +m.querySelector('#sSfx').value; s.auto = m.querySelector('#sAuto').checked; s.shake = m.querySelector('#sShake').checked; s.nums = m.querySelector('#sNums').checked; AU.vol.music = s.music; AU.vol.sfx = s.sfx; AU.applyVol(); Save.save(); };
    m.querySelectorAll('input').forEach(i => i.addEventListener('input', upd));
    m.querySelector('#sSfx').addEventListener('change', () => AU.play('pick'));
    click(m.querySelector('#sReset'), () => { if (!confirm('유전자 조각·연구소·도감·업적이 모두 지워집니다. 초기화할까요?')) return; Save.data = Save.def(); Save.save(); closeModal(); titleScreen(); });
    click(m.querySelector('#sBack'), () => { upd(); if (back) back(); else closeModal(); });
  }
  UI.settings = settingsModal;

  // 터치 버튼의 재사용 대기 표시
  UI.frame = () => {
    const R = G.R; if (!R || G.state !== 'play' || !document.body.classList.contains('touch')) return;
    const set = (sel, v, ready) => { const b = document.querySelector(sel); if (!b) return; b.style.setProperty('--cd', Math.max(0, Math.min(1, v)).toFixed(3)); b.classList.toggle('ready', !!ready); };
    set('[data-act=q]', R.cd.q / 6); set('[data-act=e]', R.cd.e / 9); set('[data-act=dash]', R.cd.dash / R.st.dashCd); set('[data-act=r]', R.clone ? 1 : 1 - R.charge, R.charge >= 1 && !R.clone);
  };

  // ───────── 연결 ─────────
  function bind() {
    click($('#tStart'), selectScreen);
    click($('#tLab'), labScreen); click($('#tCodex'), () => codexScreen('e')); click($('#tAch'), achScreen);
    click($('#tSet'), () => settingsModal()); click($('#tHelp'), () => show('help'));
    click($('#selGo'), startRun);
    $$('.back').forEach(b => click(b, titleScreen));
    $$('#codex .tab').forEach(t => click(t, () => codexScreen(t.dataset.t)));
    click($('#pauseBtn'), () => UI.pause());
    addEventListener('keydown', e => { if (e.code === 'Escape' && G.state === 'modal' && $('#modal').classList.contains('pause')) closeModal(); });
    const touchCheck = () => document.body.classList.toggle('touch', BG.Input.usingTouch || matchMedia('(pointer:coarse)').matches);
    addEventListener('pointerdown', e => { if (e.pointerType === 'touch') { BG.Input.usingTouch = true; touchCheck(); } else if (e.pointerType === 'mouse') { BG.Input.usingTouch = false; touchCheck(); } }, true);
    touchCheck();
    // 화면 크기 맞춤(16:9 유지)
    const fit = () => { const w = innerWidth, h = innerHeight, s = Math.min(w / 480, h / 270), k = s >= 2 ? Math.floor(s) : s; const cv = $('#game'); cv.style.width = Math.round(480 * k) + 'px'; cv.style.height = Math.round(270 * k) + 'px'; document.documentElement.style.setProperty('--k', k); };
    addEventListener('resize', fit); fit();
  }
  addEventListener('DOMContentLoaded', () => { G.init(); bind(); titleScreen(); });
})();
