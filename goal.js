/* BIO ARCADE 목표 점수 (랭킹 대신)
 * 게임을 아주 잘하지 않아도 넘을 수 있는 목표를 미리 보여 주고, 판이 끝나면 '성공' / '실패'를 알려 줍니다.
 *   BioGoal.show(id)              게임을 열면 위쪽에 목표를 잠깐 보여 줌 (goal.js를 넣으면 자동으로 한 번)
 *   BioGoal.result(id, value, o)  판이 끝났을 때. o = {ok: true/false 직접 지정, text: '표시할 기록'}
 *   BioGoal.progress(id, value, o) 계속 이어지는 게임(ONLY UP)에서 목표에 처음 닿으면 성공을 띄움
 *   BioGoal.status(id)            {best, ok, tries} (메인 화면에서 읽음)
 */
(function () {
  'use strict';
  // tpl의 {t} 자리에 기준 값이 들어감. 기준 값은 메인 화면 '기준 수정'(비밀번호)으로 바꿀 수 있음 → localStorage 'bioGoalCfg'
  var GOALS = {
    'bio-beat':      {tpl: '아무 곡이나 점수 {t}점 넘기기', t: 650000, unit: '점'},
    'bio-kart':      {tpl: '레이스 {t}위 안으로 완주하기', t: 5, low: true, unit: '위'},
    'biotro':        {tpl: '앤티 {t}까지 도달하기', t: 3, unit: '앤티', pre: true},
    'biotro-chal':   {tpl: '챌린지에서 앤티 {t}까지 도달하기', t: 4, unit: '앤티', pre: true},   // 바이오트로 안의 챌린지 (랭킹만 따로)
    'cell-brawl':    {tpl: 'ATP 그랩 승리 또는 쇼다운 {t}등 안에 들기', t: 3, unit: '등', low: true, rankOnly: true},
    'only-up':       {tpl: '구간 {t}까지 올라가기', t: 3, unit: '구간', pre: true},
    'bio-strike':    {tpl: '생존 모드 점수 {t}점 넘기기', t: 3000, unit: '점'},
    'cell-frontier': {tpl: '한 지역에서 점수 {t}점 넘기기', t: 12000, unit: '점'},
    'bio-tower':     {tpl: '연속 {t}승 하기', t: 2, unit: '연승'},
    'bio-pyramid':   {tpl: '피라미드 {t}단계까지 짓기', t: 3, unit: '단계'},
    'cell-raid':     {tpl: '{t}구역까지 도달하기', t: 3, unit: '구역', pre: true},
    'bio-omok':      {tpl: 'AI {t}단계(1 쉬움·2 보통·3 어려움) 이기기', t: 2, unit: '단계'},
    'bio-bowling':   {tpl: '{t}점 이상 내기', t: 120, unit: '점'},
    'bio-barrage':   {tpl: 'AI {t}단계(1 쉬움·2 보통·3 어려움) 이기기', t: 2, unit: '단계'},
    'bio-synth':     {tpl: '컴퓨터(보통 이상)를 {t}점 이상으로 이기기', t: 15, unit: '점'},
    'bio-stack':     {tpl: '마라톤 {t}줄 또는 컴퓨터(보통↑) 이기기', t: 40, unit: '줄'},
    'bio-egg':       {tpl: '초당 수입 {t} 만들기', t: 1000, unit: '/초'},
    'immune-line':   {tpl: '스테이지 {t}개 클리어하기', t: 5, unit: '개'},
    'bio-orbit':     {tpl: '점수 {t}점 넘기기', t: 2000, unit: '점'},
    'cell-factory':  {tpl: '{t}번째 판(1-4)까지 별 받으며 깨기', t: 4, unit: '번째 판'},
    'love-lab':      {tpl: '엔딩 {t}개 모으기', t: 3, unit: '개'},
    'bio-aram':      {tpl: '한 판 점수 {t}점 넘기기', t: 1500, unit: '점'},
    'misfold':       {tpl: '한 판 점수 {t}점 넘기기', t: 30000, unit: '점'},
    'bio-world':     {tpl: '최종 보스 캡시드 여왕 {t}번 물리치기', t: 1, unit: '번', fixed: true},
    'bio-hop':       {tpl: '{t}칸 이상 건너기', t: 40, unit: '칸'},
    'bio-sketch': {tpl: '별 {t}개 모으기', t: 9, unit: '개'},
    'bio-deep': {tpl: '심해 생물 {t}종 발견', t: 12, unit: '종'},
    'bio-claw': {tpl: '컬렉션 {t}종 모으기', t: 5, unit: '종'},
    'bio-gate': {tpl: '챕터 {t} 깨기', t: 5, unit: '챕터'},
    'potato-climb': {tpl: '{t}cm 이상 오르기', t: 300, unit: 'cm'},
    'virus-climb':   {tpl: '계단 {t}칸 이상 오르기', t: 100, unit: '칸'},
    'bio-fighters':  {tpl: '아케이드에서 상대 {t}명 이기기', t: 3, unit: '명'},
    'cell-ten':      {tpl: '2분 안에 세포 {t}개 터뜨리기', t: 50, unit: '개'},
    'biogenesis':    {tpl: '챕터 {t}까지 도달하기', t: 2, unit: '챕터', pre: true},
    'lab-forge':     {tpl: '실험기구를 +{t}까지 강화하기', t: 10, unit: '단계', pre: true},
  };
  var DEF = {};
  var GOAL_SRC = (document.currentScript && document.currentScript.src) || location.href;
  // ---- 토너먼트 (tour.js): 참가한 토너먼트가 있을 때만 불러옴
  function tourMine(id) {
    try { var all = JSON.parse(localStorage.getItem('bioTourMine') || '[]') || [], t = Date.now();
      for (var i = 0; i < all.length; i++) if (all[i].game === id && t < all[i].end + 120000) return all[i]; } catch (e) {}
    return null;
  }
  function loadTour(cb) {
    if (window.BioTour) return cb();
    var s = document.createElement('script'); s.src = new URL('tour.js', GOAL_SRC).href; s.onload = cb; document.head.appendChild(s);
  }
  function applyCfg(cfg) {
    for (var id in GOALS) {
      var g = GOALS[id];
      if (DEF[id] == null) DEF[id] = g.t;
      var v = cfg && cfg[id];
      g.t = (typeof v === 'number' && isFinite(v) && v > 0 && !g.fixed) ? v : DEF[id];
      g.goal = g.tpl.replace('{t}', g.t.toLocaleString('ko-KR'));
    }
  }
  function loadCfg() { try { return JSON.parse(localStorage.getItem('bioGoalCfg') || '{}') || {}; } catch (e) { return {}; } }
  applyCfg(loadCfg());
  var KEY = 'bioGoal';
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } }
  function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} }
  function num(v) { return typeof v === 'number' ? v.toLocaleString('ko-KR') : String(v); }
  function fmtV(g, v) { if (g.pre) return g.unit + ' ' + num(v); return num(v) + g.unit; }
  function css() {
    if (document.getElementById('bioGoalCss')) return;
    var s = document.createElement('style'); s.id = 'bioGoalCss';
    s.textContent = [
      '.bg-pill{position:fixed;left:50%;top:max(10px,env(safe-area-inset-top));transform:translate(-50%,-140%);z-index:2147483000;',
      'padding:8px 16px;border-radius:999px;font:700 14px/1.3 "Noto Sans KR",system-ui,sans-serif;color:#fff;',
      'background:rgba(20,28,48,.72);border:1px solid rgba(255,255,255,.28);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);',
      'box-shadow:0 8px 28px rgba(0,0,0,.35);transition:transform .45s cubic-bezier(.2,.9,.3,1.2);pointer-events:none;white-space:nowrap;max-width:94vw;overflow:hidden;text-overflow:ellipsis}',
      '.bg-pill.on{transform:translate(-50%,0)}',
      '@media (max-width:700px){.bg-pill{white-space:normal;text-align:center;width:max-content;max-width:calc(100vw - 2*min(118px,30vw));font-size:12.5px;padding:6px 12px;border-radius:14px;line-height:1.35}}',
      '@media (max-height:460px){.bg-pill{font-size:12px;padding:5px 12px;top:max(6px,env(safe-area-inset-top))}}',
      '.bg-res{position:fixed;inset:0;z-index:2147483001;display:flex;align-items:center;justify-content:center;pointer-events:none}',
      '.bg-card{pointer-events:auto;min-width:min(86vw,320px);padding:22px 26px 18px;border-radius:24px;text-align:center;color:#fff;',
      'font-family:"Noto Sans KR",system-ui,sans-serif;background:rgba(18,24,40,.78);border:1px solid rgba(255,255,255,.25);',
      'backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);box-shadow:0 18px 60px rgba(0,0,0,.5);animation:bgIn .5s cubic-bezier(.2,.9,.3,1.25)}',
      '@keyframes bgIn{from{transform:scale(.6);opacity:0}to{transform:scale(1);opacity:1}}',
      '.bg-card .big{font-size:44px;font-weight:900;letter-spacing:.04em;margin:2px 0 6px}',
      '.bg-card.ok .big{color:#5effa8;text-shadow:0 0 24px rgba(94,255,168,.55)}.bg-card.no .big{color:#ff7a8a;text-shadow:0 0 24px rgba(255,122,138,.45)}',
      '.bg-card .g{font-size:13px;color:rgba(255,255,255,.75)}.bg-card .v{font-size:16px;margin:8px 0 12px}.bg-card .v b{font-size:20px}',
      '.bg-card button{border:0;border-radius:999px;padding:8px 18px;font:700 14px "Noto Sans KR",sans-serif;color:#0b1220;background:#fff;cursor:pointer}',
      '.bg-card .bg-btns{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}.bg-card .bg-send{background:#38bdf8}.bg-card button:disabled{opacity:.5}',
      '.bg-card .bg-two{display:flex;gap:8px}.bg-card .bg-two label{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px;text-align:left}.bg-card .bg-two label span{font:700 12px "Noto Sans KR",sans-serif;opacity:.75;padding-left:4px}' +
      '.bg-card .bg-two label:first-child{flex:.8}.bg-card .bg-in:disabled{opacity:.7}.bg-card .bg-tc{display:flex;align-items:center;justify-content:center;gap:6px;margin:8px 0 0;font:600 13px "Noto Sans KR",sans-serif;cursor:pointer}.bg-card .bg-tc input{width:18px;height:18px;margin:0}' +
      '.bg-card .bg-hint{margin:6px 0 0;font-size:12px;opacity:.7}' +
      '.bg-card .bg-ph{display:flex;flex-direction:column;gap:3px;text-align:left;margin-top:8px}.bg-card .bg-ph span{font:700 12px "Noto Sans KR",sans-serif;opacity:.75;padding-left:4px}.bg-card .bg-ph i{font-style:normal;font-weight:500;opacity:.85}.bg-card .bg-agree{font-size:12.5px}' +
      '.bg-card .bg-rk{margin:0 0 12px}.bg-card .bg-in{width:100%;box-sizing:border-box;height:40px;border-radius:12px;border:1px solid rgba(255,255,255,.35);background:rgba(255,255,255,.1);color:#fff;font:600 16px "Noto Sans KR",sans-serif;text-align:center;outline:0}',
      '.bg-gift{margin:0 0 12px;padding:10px 12px;border-radius:14px;background:linear-gradient(135deg,#ffe07a,#ff9fc8);color:#3a1020;font-weight:900;font-size:14px;line-height:1.4}.bg-gift small{display:block;font-weight:700;font-size:11.5px;opacity:.8;margin-top:3px}' +
      '.bg-card .bg-msg{font-size:12.5px;margin-top:6px;min-height:16px;color:rgba(255,255,255,.75)}.bg-card .bg-msg.err{color:#fca5a5}.bg-card .bg-msg.good{color:#86efac}'
    ].join('');
    document.head.appendChild(s);
  }
  var pillEl = null, pillT = null;
  function show(id, ms) {
    var g = GOALS[id]; if (!g || !document.body) return;
    css();
    if (!pillEl) { pillEl = document.createElement('div'); pillEl.className = 'bg-pill'; document.body.appendChild(pillEl); }
    var st = load()[id];
    pillEl.textContent = '🎯 목표 · ' + g.goal + (st && st.ok ? '  ✅ 달성함' : '');
    requestAnimationFrame(function () { pillEl.classList.add('on'); });
    clearTimeout(pillT); pillT = setTimeout(function () { pillEl.classList.remove('on'); }, ms || 4500);
  }
  var resEl = null, resT = null;
  function result(id, value, o) {
    var g = GOALS[id]; if (!g) return null;
    o = o || {};
    var ok = typeof o.ok === 'boolean' ? o.ok : (g.low ? (value > 0 && value <= g.t) : value >= g.t);
    var ro = !!o.rankOnly;   // 목표와 상관없는 기록 (예: 온라인 대전) → 성공/실패 없이 기록만
    var d = load(), r = d[id] || {tries: 0};
    if (!ro) { r.tries++; r.last = Date.now(); }
    if (!ro && typeof value === 'number' && isFinite(value)) {
      if (r.best == null || (g.low ? (value > 0 && value < r.best) : value > r.best)) r.best = value;
    }
    if (ok && !ro) r.ok = true;
    d[id] = r; save(d);
    if (!document.body) return ok;
    css();
    if (resEl) resEl.remove();
    resEl = document.createElement('div'); resEl.className = 'bg-res';
    var shown = o.text != null ? o.text : fmtV(g, value);
    var canRank = !!(window.BioRank && BioRank.ready()) && o.rank !== false && rankOn(id);
    var gift = ok && !ro && giftOn(id);
    var free = !!(window.BioRank && BioRank.isFree && BioRank.isFree(id));
    var pOn = canRank && !!(BioRank.phoneOn && BioRank.phoneOn());   // 관리자가 전화번호 수집을 켰을 때만
    resEl.innerHTML = '<div class="bg-card ' + (ro ? 'ok' : ok ? 'ok' : 'no') + '"><div class="g">' + (ro ? (o.title || '기록') : '목표 · ' + g.goal) + '</div>' +
      '<div class="big">' + (ro ? '기록' : ok ? '성공!' : '실패') + '</div>' +
      '<div class="v">내 기록 <b>' + shown + '</b>' + (!ro && o.ok == null && g.t > 1 ? ' / 목표 ' + fmtV(g, g.t) : '') + '</div>' +
      (gift ? '<div class="bg-gift">🎁 사은품 대상이에요! 선생님께 이 화면을 보여 주세요<small>' + new Date().toLocaleString('ko-KR') + ' · 확인 코드 ' + (Date.now() % 9973 + 1000) + '</small></div>' : '') +
      (canRank ? '<div class="bg-rk" hidden><div class="bg-two"><label><span>학번</span><input class="bg-in bg-sid" maxlength="10" placeholder="' + (free ? '학번' : '20800') + '" autocomplete="off" autocapitalize="off" spellcheck="false"></label>' +
        '<label><span>이름</span><input class="bg-in bg-nm" maxlength="30" placeholder="홍길동" autocomplete="off" spellcheck="false"></label></div>' +
        (pOn ? '<label class="bg-ph"><span>전화번호 <i>· 사은품 연락용 · 선생님과 매니저만 봐요</i></span><input class="bg-in bg-tel" type="tel" inputmode="numeric" maxlength="13" placeholder="010-1234-5678" autocomplete="off"></label>' +
          '<label class="bg-tc bg-agree"><input type="checkbox"> 사은품 연락을 위해 전화번호를 모으는 데 동의해요</label>' : '') +
        (free ? '<div class="bg-hint">러브 랩은 학번·이름을 자유롭게 적을 수 있어요</div>' : '<label class="bg-tc"><input type="checkbox"> 선생님이에요 (학번 칸에 \'선생님\')</label>') +
        '<div class="bg-msg"></div></div>' : '') +
      '<div class="bg-btns">' + (canRank ? '<button type="button" class="bg-send">랭킹에 보내기</button>' : '') + '<button type="button" class="bg-ok">' + (canRank ? '안 보내기' : '확인') + '</button></div></div>';
    document.body.appendChild(resEl);
    var close = function () { if (resEl) { resEl.remove(); resEl = null; } };
    var tm = tourMine(id);
    if (tm && window.BioRank) {
      var tl = document.createElement('div'); tl.className = 'bg-msg bg-tour'; tl.textContent = '🏆 토너먼트 기록 확인 중…';
      var card0 = resEl.querySelector('.bg-card'); card0.insertBefore(tl, card0.querySelector('.bg-btns'));
      var myEl = resEl;
      loadTour(function () { BioTour.onResult(id, value, o).then(function (r) { if (!r) { tl.remove(); return; } tl.textContent = r.msg; tl.className = 'bg-msg bg-tour ' + (r.ok ? 'good' : 'err'); if (myEl === resEl && !resEl.querySelector('.bg-send') && !resEl.querySelector('.bg-gift')) { clearTimeout(resT); resT = setTimeout(close, 9000); } }); });
    }
    resEl.querySelector('.bg-ok').onclick = close;
    clearTimeout(resT);
    if (!canRank && !gift) resT = setTimeout(close, 7000);
    else {
      var rk = resEl.querySelector('.bg-rk'), sidIn = resEl.querySelector('.bg-sid'), nmIn = resEl.querySelector('.bg-nm'), tc = resEl.querySelector('.bg-tc:not(.bg-agree) input'), msg = resEl.querySelector('.bg-msg'), send = resEl.querySelector('.bg-send');
      var telIn = resEl.querySelector('.bg-tel'), agIn = resEl.querySelector('.bg-agree input');   // 전화번호는 이 기기에 저장하지 않음 (같은 기기를 여러 학생이 씀)
      if (telIn) telIn.addEventListener('input', function () { var d = telIn.value.replace(/\D/g, '').slice(0, 11); telIn.value = d.length > 7 ? d.slice(0, 3) + '-' + d.slice(3, d.length - 4) + '-' + d.slice(-4) : d.length > 3 ? d.slice(0, 3) + '-' + d.slice(3) : d; });
      var setT = function (on) { if (!tc) return; tc.checked = on; sidIn.disabled = on; if (on) sidIn.value = '선생님'; else if (sidIn.value === '선생님') sidIn.value = ''; };
      try { var sw = BioRank.splitWho(localStorage.getItem('bioRankWho') || ''); sidIn.value = BioRank.sidLabel(sw.sid); nmIn.value = sw.name; } catch (e) {}
      if (tc) { tc.onchange = function () { setT(tc.checked); (tc.checked ? nmIn : sidIn).focus(); }; if (sidIn.value === '선생님') setT(true); }
      [sidIn, nmIn, telIn].filter(Boolean).forEach(function (inp) { ['keydown', 'keyup', 'keypress'].forEach(function (k) { inp.addEventListener(k, function (e) { e.stopPropagation(); if (k === 'keydown' && e.key === 'Enter') { if (inp === sidIn && !nmIn.value.trim()) nmIn.focus(); else if (inp === nmIn && telIn && !telIn.value.trim()) telIn.focus(); else send.click(); } }); }); });
      sidIn.addEventListener('input', function () { if (tc && sidIn.value.trim() === '선생님') setT(true); });
      send.onclick = function () {
        if (rk.hidden) { rk.hidden = false; send.textContent = '보내기'; resEl.querySelector('.bg-ok').textContent = '닫기'; (sidIn.value ? nmIn : sidIn).focus(); return; }
        var cw = BioRank.checkWho(sidIn.value, nmIn.value, id);
        if (cw.err) { msg.textContent = cw.err; msg.className = 'bg-msg err'; return; }
        var who = cw.who, tel = '', isT = cw.sid === '00000' || cw.sid === '선생님';
        if (telIn) {
          var tv = telIn.value.trim();
          if (tv || !isT) {
            tel = BioRank.normPhone(tv);
            if (!tv) { msg.textContent = '전화번호를 적어 주세요 (사은품 연락용)'; msg.className = 'bg-msg err'; telIn.focus(); return; }
            if (!tel) { msg.textContent = '전화번호는 010-1234-5678 처럼 휴대전화 번호로 적어 주세요'; msg.className = 'bg-msg err'; telIn.focus(); return; }
            if (!agIn.checked) { msg.textContent = '전화번호를 모으는 데 동의해야 보낼 수 있어요'; msg.className = 'bg-msg err'; return; }
          }
        }
        send.disabled = true; msg.className = 'bg-msg'; msg.textContent = '보내는 중…';
        BioRank.submit(id, {who: who, phone: tel, value: typeof value === 'number' ? value : 0, text: String(shown).replace(/<[^>]*>/g, ''), ok: ok && !ro, rank: o.rank}).then(function (res) {
          try { localStorage.setItem('bioRankWho', who); } catch (e) {}
          msg.textContent = '랭킹에 올렸어요! 메인 화면 → 랭킹에서 볼 수 있어요.' + (res && res.phoneLost ? ' (전화번호는 저장되지 않았어요. 선생님께 알려 주세요)' : ''); msg.className = 'bg-msg good';
          sidIn.disabled = nmIn.disabled = true; if (telIn) { telIn.disabled = agIn.disabled = true; } if (tc) tc.disabled = true; send.hidden = true; resEl.querySelector('.bg-ok').textContent = '확인';
        }).catch(function (e) { send.disabled = false; msg.className = 'bg-msg err'; var em = BioRank.errMsg ? BioRank.errMsg(e) : String(e && e.message || e); if (free && /숫자 5자리|한글 2~5자/.test(em)) em = "랭킹 서버가 아직 예전 버전이라 자유 이름을 못 받아요. 지금은 '20800 / 홍길동'처럼 적어 주세요 (선생님께 서버 다시 배포를 부탁해 주세요)"; msg.textContent = '보내지 못했어요: ' + em; });
      };
    }
    return ok;
  }
  var reached = {};
  function progress(id, value, o) {
    var g = GOALS[id]; if (!g || reached[id]) return;
    if (g.low ? value <= g.t : value >= g.t) { reached[id] = true; result(id, value, o); }
  }
  // 여러 기준을 '클수록 좋은' 숫자 하나로: parts = [[값, 최대(칸 크기), 1 클수록 좋음 | -1 작을수록 좋음], ...]
  function key(parts) {
    var v = 0;
    parts.forEach(function (p) { var m = p[1], x = Math.max(0, Math.min(m - 1, Math.round(+p[0] || 0))); v = v * m + (p[2] < 0 ? m - 1 - x : x); });
    return v;
  }
  // 관리자 설정: cfg._rankOff = {게임: 1} (랭킹 끔) · cfg._gift = {게임: 1} (사은품 적용)
  function rankOn(id) { var c = loadCfg(); return !(c._rankOff && c._rankOff[id]); }
  function giftOn(id) { var c = loadCfg(); return !!(c._gift && c._gift[id]); }
  function setCfg(cfg) { try { localStorage.setItem('bioGoalCfg', JSON.stringify(cfg || {})); } catch (e) {} applyCfg(cfg || {}); }
  window.BioGoal = {GOALS: GOALS, DEFAULTS: DEF, show: show, result: result, progress: progress, status: function (id) { return load()[id] || null; }, all: load,
    config: loadCfg, setConfig: setCfg, key: key, rankOn: rankOn, giftOn: giftOn};
  // 게임 페이지(games/…/이름.html)라면 목표를 한 번 보여 줌
  var m = /\/games\/([a-z0-9-]+)\.html/.exec(location.pathname);
  if (m && GOALS[m[1]]) {
    var go = function () {
      setTimeout(function () { show(m[1]); }, 900);
      var tm = tourMine(m[1]);
      if (tm) setTimeout(function () {
        var t = Date.now(), min = function (ms) { return Math.max(1, Math.ceil(ms / 60000)); }, hm = function (x) { var d = new Date(x); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); };
        var txt = t < tm.start ? '🏆 토너먼트 ' + hm(tm.start) + ' 시작 · 지금은 연습' : t < tm.end ? '🏆 토너먼트 진행 중 · 남은 ' + min(tm.end - t) + '분 · 이번 판 기록이 들어가요' : '';
        if (txt && tm.fixName) txt += ' · ' + tm.fixName;
        if (txt) { css(); if (!pillEl) { pillEl = document.createElement('div'); pillEl.className = 'bg-pill'; document.body.appendChild(pillEl); } pillEl.textContent = txt; requestAnimationFrame(function () { pillEl.classList.add('on'); }); clearTimeout(pillT); pillT = setTimeout(function () { pillEl.classList.remove('on'); }, 4500); }
      }, 6600);
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
  }
})();
