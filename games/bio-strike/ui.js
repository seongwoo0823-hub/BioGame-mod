/* 바이오 스트라이크 화면: HUD · 메뉴 · 도감 · 설정 · 불러오기. 화면 뼈대(HTML)는 여기서 만들어 body 에 넣음 */
'use strict';
/* ===================== 뼈대 만들기 ===================== */
const ic = n => `<i data-ic="${n}"></i>`, backBtn = (to, id) => `<button class="back" ${id ? `id="${id}"` : `data-go="${to || 'title'}"`}>${ic('chevron')}<span>뒤로</span></button>`;
(() => {
  for (const id of ['hud', 'touch', 'title', 'story', 'setup', 'online', 'codex', 'settings', 'shop', 'pause', 'result', 'dialog', 'rotate', 'ld']) { const e = document.getElementById(id); if (e) e.remove(); }
  const nav = (go, t, s, c) => `<button class="nav ${c || ''}" data-go="${go}"><b>${t}</b><small>${s}</small></button>`, tb = (id, i, t, c) => `<button class="tb ${c || ''}" id="${id}" aria-label="${t}">${ic(i)}<span>${t}</span></button>`;
  const range = (k, t, a, b, s) => `<label class="set"><span>${t}</span><input type="range" data-k="${k}" min="${a}" max="${b}" step="${s}"><b></b></label>`, sw = (k, t, h) => `<label class="set sw"><span>${t}${h ? `<small>${h}</small>` : ''}</span><input type="checkbox" data-k="${k}"><u></u></label>`;
  const html = `
<div id="hud" class="hidden">
  <div id="vign"></div><div id="scope"><i></i></div><div id="marks"></div>
  <div id="compass"><div class="cw"><div id="cstrip"></div><div id="cmarks"></div></div><b id="cdeg">000</b></div>
  <div class="lb" id="lb"></div><div id="timer">00:00</div>
  <div id="teamBar" class="hidden"><span id="tbA">0</span><div class="bar a"><i id="tbAi"></i></div><em></em><div class="bar b"><i id="tbBi"></i></div><span id="tbB">0</span></div>
  <div id="objective" class="hidden"><small id="objN">임무</small><div id="objT"></div><p id="objS"></p><div class="pg hidden" id="objPg"><i id="objPgi"></i></div></div>
  <div id="bossBar" class="hidden"><div class="nm" id="bossNm"></div><div class="b"><i id="bossHp"></i></div></div>
  <div id="killfeed"></div><div id="ping" class="hidden"></div>
  <div id="xhair"><i class="t"></i><i class="b"></i><i class="l"></i><i class="r"></i><i class="d"></i></div>
  <div id="hitm"><i style="transform:rotate(45deg)"></i><i style="transform:rotate(135deg)"></i><i style="transform:rotate(225deg)"></i><i style="transform:rotate(315deg)"></i></div>
  <div id="dmgDir"></div><div id="nums"></div>
  <div id="center"></div><div id="killpop"></div>
  <div id="banner"><div class="a" id="bnA"></div><div class="b" id="bnB"></div></div>
  <div id="use"></div><div id="buff"></div>
  <div id="radio"><p><b id="radioNm"></b><span id="radioTx"></span></p></div>
  <div id="chatLog"></div><input id="chatIn" class="hidden" maxlength="80" placeholder="Enter 를 누르고 말하기" autocomplete="off">
  <div id="hpBox"><div class="hl"><span id="hpNum">100</span><small id="hpWho"></small></div><div id="hpSegs"></div></div>
  <div id="ammo"><div id="wname"></div><div id="wmods"></div><div class="al"><span class="cur" id="amCur">30</span><span class="rs" id="amRes">30</span><div id="magBar"><i></i></div></div><div id="abil"></div></div>
  <div id="board" class="hidden"></div>
</div>
<div id="touch" class="hidden"><div class="look" id="tLook"></div><div class="mzone" id="tZone"></div><div class="stick" id="tStick"><i></i></div>
  ${tb('tFire', 'target', '발사', 'fire')}${tb('tAds', 'search', '조준')}${tb('tJump', 'chevron', '점프', 'up')}${tb('tCrouch', 'chevron', '앉기', 'down')}${tb('tReload', 'repeat', '장전')}${tb('tGren', 'bomb', '수류탄')}${tb('tMelee', 'sword', '칼')}${tb('tSwap', 'blaster', '총 바꾸기')}${tb('tUse', 'hand', '사용')}${tb('tPause', 'pause', '멈춤')}
</div>

<div id="title" class="screen hidden"><div class="tshade"></div>
  <div class="tcol"><div class="logo"><small>BIO STRIKE</small><h1>바이오<br>스트라이크</h1><p>감염 도시 탈환 작전</p></div>
    <nav>${nav('story', '이야기', '해솔시를 되찾는 다섯 작전', 'main')}${nav('survival', '생존', '끝없이 몰려오는 감염체를 버티기')}${nav('online', '온라인 대전', '방 코드로 친구와 최대 8명')}${nav('bots', '봇 훈련', '인터넷 없이 봇 대원과 겨루기')}${nav('shop', '보급소', '총 개조와 장비')}</nav>
    <div class="tsub"><button data-go="codex">도감</button><button data-go="settings">설정</button><button id="btnHub">게임 목록</button></div></div>
  <button class="prof" data-go="shop"><span class="av" id="profAv"></span><span><b id="profNm"></b><small id="profSt"></small></span><span class="coin">${ic('coin')}<b class="coinV">0</b></span></button>
  <div class="foot"><span><kbd>W A S D</kbd> 이동</span><span><kbd>클릭</kbd> 발사</span><span><kbd>우클릭</kbd> 조준</span><span><kbd>Shift</kbd> 달리기</span><span><kbd>C</kbd> 앉기·미끄러지기</span><span><kbd>Space</kbd> 점프·오르기</span><span><kbd>R</kbd> 장전</span><span><kbd>1~7</kbd> 총</span><span><kbd>F</kbd> 수류탄</span><span><kbd>V</kbd> 칼</span><span><kbd>E</kbd> 사용</span><span><kbd>Tab</kbd> 현황</span></div>
</div>

<div id="story" class="screen menu hidden"><div class="head">${backBtn()}<h2>이야기</h2><div class="row" id="diffRow"></div></div>
  <div class="wrap"><div class="chaps" id="chaps"></div><div class="sect">출동할 대원</div><div class="chars" id="charsStory"></div></div></div>

<div id="setup" class="screen menu hidden"><div class="head">${backBtn()}<h2 id="setupTitle">봇 훈련</h2><button class="btn pri" id="btnSetupGo"><span>출동</span></button></div>
  <div class="wrap"><div class="sect">전장</div><div class="maps" id="setupMaps"></div>
    <div id="setupBotOpts"><div class="sect">규칙</div><div class="row" id="setupModes"></div><div class="row" id="setupBots"></div></div>
    <div class="sect">출동할 대원</div><div class="chars" id="charsSetup"></div><p class="hint" id="setupHint"></p></div></div>

<div id="online" class="screen menu hidden"><div class="head">${backBtn('', 'btnOnlineBack')}<h2>온라인 대전</h2></div>
  <div class="wrap lobby"><div><label class="fld">닉네임<input id="nickIn" class="inp" maxlength="10"></label><div class="sect">출동할 대원</div><div class="chars" id="charsOnline"></div></div>
    <div><div id="netIdle"><div class="sect">방에 들어가기</div><div class="row"><button class="btn pri" id="btnQuick"><span>빠른 매칭</span></button><button class="btn" id="btnCreate"><span>방 만들기</span></button></div>
        <div class="row"><input id="codeIn" class="inp" maxlength="8" placeholder="방 코드" autocapitalize="characters"><button class="btn" id="btnJoin"><span>코드로 참가</span></button></div>
        <p class="hint">방장이 만든 방 코드를 넣으면 같은 방에서 싸울 수 있어요. 방장 컴퓨터가 서버 역할을 하니 방장은 창을 닫지 마세요. 학교·회사 네트워크에서 연결이 안 되면 휴대폰 핫스팟으로 시도해 보세요.</p></div>
      <div id="netRoom" class="hidden"><div class="rcode"><span><small>방 코드</small><b class="code" id="roomCode">----</b></span><button class="btn" id="btnLeave"><span>나가기</span></button></div>
        <div id="hostOpts"><div class="sect">규칙</div><div class="row" id="netModes"></div><div class="row" id="netMaps"></div><label class="set sw"><span>빈자리 봇 채우기</span><input type="checkbox" id="netBots" checked><u></u></label></div>
        <div id="guestOpts" class="hint"></div><div class="plist" id="plist"></div><div class="chatbox" id="lobbyChat"></div><input id="lobbyChatIn" class="inp" maxlength="80" placeholder="채팅 (Enter)"><button class="btn pri wide" id="btnStart"><span>경기 시작</span></button></div>
      <div id="netLog"></div></div></div></div>

<div id="codex" class="screen menu hidden"><div class="head">${backBtn()}<h2>도감</h2><div class="row tabs" id="codexTabs"></div></div>
  <div class="wrap codex"><div class="clist" id="codexList"></div><div class="pv" id="codexPv"></div><div id="codexInfo"></div></div></div>

<div id="shop" class="screen menu hidden"><div class="head">${backBtn('back')}<h2>보급소</h2><div class="row tabs" id="shopTabs"></div><span class="coin">${ic('coin')}<b class="coinV">0</b></span></div>
  <div id="shopWho"></div><div id="shopBody"><div class="pv" id="shopPv"></div><div id="shopSlots"></div><div id="shopSide"><div id="shopList"></div><div id="shopInfo"></div></div></div></div>

<div id="settings" class="screen menu hidden"><div class="head">${backBtn('back')}<h2>설정</h2></div>
  <div class="wrap sets"><section><div class="sect">화면</div><div class="set"><span>그래픽 품질</span><div class="row" id="sQual"></div></div>${range('fov', '시야각', 65, 105, 1)}${sw('bodycam', '바디캠 효과', '화면 휨과 가장자리 번짐. 어지러우면 끄세요.')}${sw('nums', '피해 숫자 보기')}<p class="hint">느려지면 품질을 낮음으로 바꾸세요. 해상도는 기기 속도에 맞춰 저절로 바뀝니다.</p></section>
    <section><div class="sect">조작</div>${range('sens', IS_TOUCH ? '시점 감도' : '마우스 감도', .2, 3, .05)}${sw('inv', '위아래 반전')}${sw('adsT', '조준 고정', '한 번 눌러 조준, 다시 눌러 풀기')}</section>
    <section><div class="sect">소리</div>${range('vol', '전체', 0, 1, .05)}${range('volS', '효과음', 0, 1, .05)}${range('volV', '목소리', 0, 1, .05)}${range('volA', '환경음·음악', 0, 1, .05)}${sw('voice', '무전 낭독', '기기의 한국어 음성으로 읽기')}${sw('subs', '자막')}</section>
    <section id="oldRec"></section></div></div>

<div id="pause" class="overlay hidden"><div class="ovbox sm"><h2>멈춤</h2><button class="nav main" id="btnResume"><b>계속하기</b></button><button class="nav" id="btnPauseShop"><b>보급소</b></button><button class="nav" id="btnPauseSettings"><b>설정</b></button><button class="nav" id="btnQuit"><b>그만하기</b></button><p class="hint" id="pauseHint"></p></div></div>
<div id="result" class="overlay hidden"><div class="ovbox"><small id="resSub"></small><h2 id="resTitle"></h2><div class="bigstars" id="resStars"></div><div class="res" id="resBody"></div><div id="resCoin"></div><div class="row" id="resBtns"></div></div></div>
<div id="dialog" class="hidden"><div class="box" id="dlgBox"><div class="pt" id="dlgPt"></div><div class="tx"><b id="dlgNm"></b><p id="dlgTx"></p></div><div class="nx">${IS_TOUCH ? '눌러서 계속' : '클릭 또는 Space'}</div><button id="dlgSkip">건너뛰기</button></div></div>
<div id="ld" class="hidden"><div class="in"><small id="ldS"></small><h2 id="ldT"></h2><p id="ldP"></p><div class="ldbar"><i></i></div></div></div>
<div id="rotate"><div>${ic('phone')}<b>휴대폰을 가로로 돌려 주세요</b><small>가로 화면에서 더 넓게 볼 수 있어요.</small></div></div>`;
  const t = document.createElement('template'); t.innerHTML = html; document.body.insertBefore(t.content, $('#loading'));
})();
if (SET.nums == null) SET.nums = false;
const applyUiSet = () => { document.body.classList.toggle('nonum', !SET.nums); document.body.classList.toggle('nosub', !SET.subs); }; applyUiSet();
const E1 = new Map(), el1 = s => { let e = E1.get(s); if (!e) E1.set(s, e = $(s)); return e; };   // 매 화면 쓰는 것은 한 번만 찾음
const setTx = (s, v) => { const e = el1(s); v = String(v); if (e.tv !== v) { e.tv = v; e.textContent = v; } };
const setW = (s, k) => { const e = el1(s), v = k.toFixed(3); if (e.wv !== v) { e.wv = v; e.style.transform = `scaleX(${v})`; } };

/* ===================== 불러오는 화면 ===================== */
const LOAD = (() => {
  let t0 = 0, tm = null, tip = -1, tok = 0;
  const next = () => { tip = tip < 0 ? Math.random() * TIPS.length | 0 : (tip + 1) % TIPS.length; $('#ldP').textContent = TIPS[tip]; };
  function show(o) { tok++; const e = $('#ld'); $('#ldS').textContent = o.s || ''; $('#ldT').textContent = o.t || ''; next(); e.style.setProperty('--im', o.map ? `url(../../assets/bio-strike/${o.map}.webp)` : 'none'); e.classList.remove('hidden'); t0 = performance.now(); let k = .04; clearInterval(tm); let n = 0;
    tm = setInterval(() => { const b = $('#loading i'), r = b ? parseFloat(b.style.width) / 100 || 0 : 0; k = Math.max(k + (.92 - k) * .025, r * .9); $('#ld .ldbar i').style.transform = `scaleX(${k})`; if (++n % 62 === 0) next(); }, 80); return tok; }
  async function hide(k) { const w = 700 - (performance.now() - t0); if (w > 0) await new Promise(r => setTimeout(r, w)); if (k != null && k !== tok) return; clearInterval(tm); $('#ld').classList.add('hidden'); }
  return { show, hide, get on() { return !$('#ld').classList.contains('hidden'); } };
})();

/* ===================== HUD ===================== */
function setupHud(kind) {
  bannerQ = null; E1.clear(); $('#lb').innerHTML = ''; $('#lb').classList.toggle('hidden', kind !== 'arena'); $('#teamBar').classList.toggle('hidden', !(kind === 'arena' && G.arena.mode === 'tdm')); $('#objective').classList.toggle('hidden', kind === 'arena'); $('#objPg').classList.add('hidden'); $('#bossBar').classList.add('hidden'); $('#chatIn').classList.toggle('hidden', !(kind === 'arena' && G.arena.net !== 'off')); $('#ping').classList.toggle('hidden', !(kind === 'arena' && G.arena.net !== 'off'));
  $('#radio').classList.remove('on'); RQ.length = 0; G.marks = []; $('#marks').innerHTML = $('#cmarks').innerHTML = ''; $('#objT').textContent = $('#objS').textContent = ''; hudSegs(); abilKey = ''; updateAbilHud(true); compass(true);
}
function hudSegs() { const s = $('#hpSegs'), n = Math.max(3, Math.round(G.player.maxHp / 20)); s.innerHTML = '<i><u></u></i>'.repeat(n); $('#hpWho').textContent = CHARS[G.player.ch].name; }
let abilKey = '', modT = 0, lastGun = '';
function updateAbilHud(force) {
  const p = G.player; if (!p) return; const g = Math.ceil(Math.max(0, p.gCd)), key = p.cur + '|' + g + '|' + p.weapons.length + '|' + (p.kitN || 0); if (!force && key === abilKey) return; abilKey = key;
  $('#abil').innerHTML = p.weapons.map(w => `<span class="wp ${w === p.cur ? 'on' : ''}">${pic(w)}<kbd>${WEAPONS[w].key}</kbd></span>`).join('') + `<span class="wp gr ${g > 0 ? 'off' : 'on'}">${pic('grenade')}<kbd>${g > 0 ? g : 'F'}</kbd></span>`;
  setTx('#wname', WEAPONS[p.cur].name);
  if (force || lastGun !== p.cur) { lastGun = p.cur; modT = 3.2; const k = p.kits && p.kits[p.cur] || {}; $('#wmods').innerHTML = Object.keys(k).filter(s => s !== 'camo').map(s => { const m = SHOP.mod(k[s]); return m ? `<div><i class="sic">${slotIcon(s)}</i><b>${esc(m.name)}</b><small>${SLOT_KO[s]}</small></div>` : ''; }).join(''); $('#wmods').classList.add('on'); }
}
/* 나침반: 북쪽 = -Z. 한 바퀴 반을 이어 붙인 띠를 옮김 */
const CPX = 3.2; let cLast = 1e9;
function compass(init) {
  const s = $('#cstrip'); if (!s.firstChild) { let h = ''; const N = { 0: '북', 45: '북동', 90: '동', 135: '남동', 180: '남', 225: '남서', 270: '서', 315: '북서' }; for (let d = -180; d <= 540; d += 15) { const q = (d + 360) % 360, n = N[q]; h += `<i class="${n ? 'n' : ''}" style="left:${((d + 180) * CPX).toFixed(1)}px">${n ? `<b>${n}</b>` : `<small>${q}</small>`}</i>`; } s.innerHTML = h; }
  const p = G.player; if (!p) return; const d = ((-p.yaw * 180 / Math.PI) % 360 + 360) % 360; if (!init && Math.abs(d - cLast) < .15 && !(G.marks && G.marks.length)) return; cLast = d; s.style.transform = `translateX(${(-(d + 180) * CPX).toFixed(1)}px)`; setTx('#cdeg', String(Math.round(d) % 360).padStart(3, '0'));
  const M = G.marks || [], box = $('#cmarks'); while (box.children.length < M.length) box.appendChild(document.createElement('i')); while (box.children.length > M.length) box.lastChild.remove(); M.forEach((m, i) => { const a = Math.atan2(m.pos.x - p.pos.x, -(m.pos.z - p.pos.z)) * 180 / Math.PI, r = clamp(((a - d + 540) % 360) - 180, -58, 58); box.children[i].style.transform = `translateX(${(r * CPX).toFixed(1)}px)`; });
}
/* 임무 표시: G.marks = [{pos, t}] 를 화면에 띄우고, 화면 밖이면 가장자리에 붙임 */
function drawMarks() {
  const M = G.marks || [], box = el1('#marks'); while (box.children.length < M.length) { const e = document.createElement('div'); e.innerHTML = '<i></i><span></span><small></small>'; box.appendChild(e); } while (box.children.length > M.length) box.lastChild.remove(); const W2 = innerWidth / 2, H2 = innerHeight / 2;
  M.forEach((m, i) => { const e = box.children[i], p = G.player.pos, v = _mk.set(m.pos.x, m.pos.y + 1.9, m.pos.z).applyMatrix4(cam.matrixWorldInverse), back = v.z > -.1; v.applyMatrix4(cam.projectionMatrix); let x = v.x, y = v.y; if (back) { x = -x; y = -1; } const mx = 1 - 70 / W2, my = 1 - 90 / H2, k = Math.max(Math.abs(x) / mx, Math.abs(y) / my, back ? 1.001 : 0), off = k > 1; if (off) { x /= k; y /= k; } const lo = (IS_TOUCH ? 92 : 104) * Math.max(.92, innerHeight / 720); if (H2 - y * H2 > innerHeight - lo && Math.abs(x * W2) > W2 * .3 || IS_TOUCH && H2 - y * H2 > innerHeight - lo) y = (lo - H2) / H2;
    e.className = off ? 'off' : ''; e.style.transform = `translate(${(W2 + x * W2).toFixed(1)}px,${(H2 - y * H2).toFixed(1)}px)`; const d = Math.round(Math.hypot(m.pos.x - p.x, m.pos.z - p.z)); if (e.d !== d || e.t !== m.t) { e.d = d; e.t = m.t; e.children[1].textContent = m.t || ''; e.children[2].textContent = d < 3 ? '' : d + 'm'; } });
}
const _mk = new V3();
let hudT = 0, hudKey = '', lbKey = '';
function updateHud(dt) {
  const p = G.player; if (!p) return; const hp = Math.max(0, Math.ceil(p.hp)); setTx('#hpNum', hp);
  const S = el1('#hpSegs').children, n = S.length, per = p.maxHp / n; if (hudKey !== hp + '/' + p.maxHp) { hudKey = hp + '/' + p.maxHp; for (let i = 0; i < n; i++) S[i].firstChild.style.transform = `scaleX(${clamp((p.hp - i * per) / per, 0, 1).toFixed(2)})`; el1('#hpBox').classList.toggle('low', p.hp < p.maxHp * .3); }
  const W = WEAPONS[p.cur], am = p.ammo[p.cur], rl = p.reloadT > 0; setTx('#amCur', am); setTx('#amRes', W.mag); setW('#magBar i', rl ? clamp(1 - p.reloadT / (p.reloadD || W.reload), 0, 1) : clamp(am / W.mag, 0, 1)); const ac = rl ? 'rl' : am <= Math.ceil(W.mag * .25) ? 'low' : '', ab = el1('#ammo'); if (ab.ac !== ac) { ab.ac = ac; ab.className = ac; }
  updateAbilHud(false); if (modT > 0) { modT -= dt; if (modT <= 0) $('#wmods').classList.remove('on'); }
  const sp = spreadOf(p, W), gap = 3 + sp * 600 * (SET.fov / cam.fov) * .5, xh = el1('#xhair'), ads = p.adsK > .5, xo = !p.alive || ads || p.sprint || rl && !IS_TOUCH ? 0 : 1; if (xh.xo !== xo) { xh.xo = xo; xh.style.opacity = xo; } const c = xh.children; c[0].style.transform = `translateY(${-gap.toFixed(1)}px)`; c[1].style.transform = `translateY(${gap.toFixed(1)}px)`; c[2].style.transform = `translateX(${-gap.toFixed(1)}px)`; c[3].style.transform = `translateX(${gap.toFixed(1)}px)`;
  if (hitmT > 0) { hitmT -= dt; el1('#hitm').style.opacity = Math.max(0, hitmT / .18); }
  vignT = Math.max(0, vignT - dt * 1.2); const vo = Math.max(vignT, p.alive && p.hp < p.maxHp * .3 ? .4 + Math.sin(G.time * 4) * .12 : 0, p.alive ? 0 : .7).toFixed(2), ve = el1('#vign'); if (ve.vo !== vo) { ve.vo = vo; ve.style.opacity = vo; }
  if (bannerT > 0) { bannerT -= dt; if (bannerT <= 0) $('#banner').style.opacity = 0; } if (centerT > 0) { centerT -= dt; if (centerT <= 0) { $('#center').innerHTML = ''; if (bannerQ) banner(...bannerQ); } } if (killpopT > 0) { killpopT -= dt; $('#killpop').style.opacity = Math.min(1, killpopT * 2); } radioTick(dt); compass(); drawMarks();
  if (G.bossRef) setW('#bossHp', clamp(G.bossRef.hp / G.bossRef.maxHp, 0, 1));
  hudT -= dt; if (hudT > 0) return; hudT = .12; if (G.bossRef) setTx('#bossNm', MON.boss.name + (G.bossRef.phase ? ` · ${G.bossRef.phase}단계` : ''));
  const us = nearUse(), ue = $('#use'), cdn = us && us.cd > 0 ? Math.ceil(us.cd) : 0, uk = us ? us.name + cdn : ''; if (ue.k !== uk) { ue.k = uk; ue.className = us ? 'on' + (cdn ? ' cd' : '') : ''; ue.innerHTML = us ? (IS_TOUCH ? '' : '<kbd>E</kbd>') + `<span>${us.name}${cdn ? ` (${cdn}초 뒤)` : ''}</span><i><u></u></i>` : ''; $('#tUse').classList.toggle('can', !!us && !cdn); }
  const bf = p.buffT > 0 ? `공격력 +25% · ${Math.ceil(p.buffT)}초` : p.slowT > 0 ? '몸이 얼어 느려짐' : ''; setTx('#buff', bf);
  if (G.arena) hudArena(p); else if (G.story) { setTx('#timer', fmtTime(G.time - G.story.startT)); storyHud(); } else if (G.surv) { const V = G.surv; setTx('#timer', fmtTime(G.time - V.startT)); setTx('#objN', `생존 · ${Math.max(1, V.wave)}번째 무리`); setTx('#objT', V.queue.length + G.monsters.length ? `남은 감염체 ${G.monsters.length + V.queue.length}` : '다음 무리를 준비하세요'); setTx('#objS', `점수 ${V.score.toLocaleString()}`); }
}
function hudArena(p) {
  const A = G.arena, me = A.players.get(A.me); setTx('#timer', fmtTime(A.timeLeft)); const pe = $('#ping');
  if (A.net === 'guest') { const g = NET.st.ping || 0; setTx('#ping', `응답 ${g ? g + 'ms' : '재는 중'}${NET.st.transport === 'bc' ? ' (같은 기기)' : ''}`); pe.className = g > 180 ? 'bad' : g > 90 ? 'mid' : ''; } else if (A.net === 'host') setTx('#ping', '방장 · 창을 작게 내려도 경기는 계속돼요');
  const L = ranking(A), show = L.slice(0, 3); if (me && !show.includes(me)) show.push(me); const h = show.map(P => `<div class="lbr ${P === me ? 'me' : ''} ${A.mode === 'tdm' ? 't' + P.team : ''}"><em>${L.indexOf(P) + 1}</em><span>${esc(P.name)}</span><b>${P.k}</b></div>`).join(''); if (h !== lbKey) { lbKey = h; $('#lb').innerHTML = h; }
  if (A.mode === 'tdm') { setTx('#tbA', A.teamScore[0]); setTx('#tbB', A.teamScore[1]); setW('#tbAi', clamp(A.teamScore[0] / A.killLimit, 0, 1)); setW('#tbBi', clamp(A.teamScore[1] / A.killLimit, 0, 1)); }
  if (!p.alive && me) { const t = Math.max(0, Math.ceil(me.respawnT || 0)); if (A.net !== 'guest' && t > 0) { $('#center').innerHTML = `<div class="small">${t}초 뒤 다시 투입</div>`; centerT = .5; } }
}
const ranking = A => [...A.players.values()].sort((a, b) => b.k - a.k || a.d - b.d);
function renderBoard() {
  const A = G.arena, b = $('#board'), p = G.player; if (!A) { const S = G.story || G.surv; b.innerHTML = `<h3>${G.story ? G.story.ch.title : '생존 현황'}</h3><div class="bst">${[['처치', p.kills], ['점수', S ? S.score.toLocaleString() : 0], ['명중률', (p.shots ? Math.min(100, Math.round(p.hits / p.shots * 100)) : 0) + '%'], ['받은 피해', p.dmgTaken]].map(([a, c]) => `<div><small>${a}</small><b>${c}</b></div>`).join('')}</div>`; return; }
  const pg = A.net === 'host' ? NET.pings() : A.pings || {}; b.innerHTML = `<h3>${A.mode === 'tdm' ? `팀전 <span class="t0">파랑 ${A.teamScore[0]}</span> : <span class="t1">${A.teamScore[1]} 빨강</span>` : '개인전'}<small>목표 ${A.killLimit}킬</small></h3><table><tr><th></th><th>대원</th><th>킬</th><th>데스</th><th>응답</th></tr>` + ranking(A).map((P, i) => `<tr class="${P.id === A.me ? 'me' : ''} ${P.alive ? '' : 'dead'}"><td>${i + 1}</td><td class="${A.mode === 'tdm' ? 't' + P.team : ''}">${pic(P.ch)}${esc(P.name)}</td><td>${P.k}</td><td>${P.d}</td><td>${P.isBot ? '봇' : pg[P.id] ? pg[P.id] + 'ms' : P.id === A.me && NET.st.ping && A.net === 'guest' ? NET.st.ping + 'ms' : A.net === 'host' && P.id === A.me ? '방장' : '-'}</td></tr>`).join('') + '</table>';
}
/* ---------- 알림 (core.js 의 같은 이름을 대신함) ---------- */
let bannerQ = null;   // 가운데 큰 글자가 떠 있으면 겹치지 않게 그 뒤에 보임
function banner(a, b, cls, dur) { if (centerT > 0) { bannerQ = [a, b, cls, dur]; return; } bannerQ = null; $('#bnA').textContent = a; $('#bnB').textContent = b; const e = $('#banner'); e.className = cls || ''; e.style.opacity = 1; bannerT = dur || 3; }
function centerMsg(big, small, dur) { $('#center').innerHTML = (big ? `<div class="big">${esc(big)}</div>` : '') + (small ? `<div class="small">${esc(small)}</div>` : ''); centerT = dur || 2.5; }
function killpop(t, sub) { const e = $('#killpop'); e.innerHTML = `<b>${esc(t)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}`; e.style.opacity = 1; killpopT = 1.3; }
function killfeed(a, w, b, mine) { const e = document.createElement('div'); e.className = 'kf' + (mine ? ' me' : ''); e.innerHTML = `<span>${esc(a)}</span><span class="w">${w}</span><span>${esc(b)}</span>`; const k = $('#killfeed'); k.prepend(e); while (k.children.length > 5) k.lastChild.remove(); setTimeout(() => e.remove(), 6000); }
function toast(t, ms) { const e = $('#toast'); e.textContent = t; e.style.opacity = 1; clearTimeout(toast.t); toast.t = setTimeout(() => e.style.opacity = 0, ms || 2500); }
function pic(id, cls) { const i = Math.max(0, PICS.indexOf(id === 'gren' ? 'grenade' : id)); return `<i class="pic ${cls || ''}" style="background-position:${(i % 6) * 20}% ${Math.floor(i / 6) * 25}%"></i>`; }
/* 무전: 겹치지 않게 차례로. 자막을 꺼도 낭독은 나옴 */
const touchTx = t => IS_TOUCH ? t.replace(/E를/g, '[사용]을').replace(/C를/g, '[앉기]를').replace(/오른쪽 클릭으로/g, '[조준]으로').replace(/(\d)번 /g, '') : t;
const RQ = []; let radioCur = null;
function say(who, txt) { if (who === 'zero') return SFX.play('mon_boss_roar', .6); if (SET.voice && SFX.voice) try { SFX.voice((NPC[who] || {}).im || who, txt); } catch (e) {} }
function radio(who, txt, dur) { const d = Math.max(dur || 0, 2.2 + txt.length * .085); if (radioCur && radioT > 1.2) { if (RQ.length < 3) RQ.push([who, txt, d]); return; } radioShow(who, txt, d); }
function radioShow(who, txt, d) { const n = NPC[who] || NPC.helix; radioCur = who; $('#radioNm').textContent = n.nm; $('#radioNm').style.color = n.col; $('#radioTx').textContent = txt = touchTx(txt); $('#radio').classList.add('on'); radioT = Math.max(d, SET.voice && SFX.voiceLen && SFX.voiceLen(txt) ? SFX.voiceLen(txt) + .9 : 0); SFX.play('chat'); say(who, txt); }
function radioTick(dt) { if (radioT <= 0) return; radioT -= dt; if (radioT > 0) return; radioCur = null; if (RQ.length) radioShow(...RQ.shift()); else $('#radio').classList.remove('on'); }
/* ---------- 채팅 ---------- */
function openChat() { if (!G.arena || G.arena.net === 'off') return; G.chatOpen = true; const c = $('#chatIn'); c.classList.remove('hidden'); c.value = ''; setTimeout(() => c.focus(), 0); for (const k in K) K[k] = false; }
function closeChat(send) { const c = $('#chatIn'), v = c.value.trim(); c.blur(); G.chatOpen = false; c.value = ''; if (send && v) NET.chat(v); }
function chatLine(name, text, col) { const e = document.createElement('div'); e.innerHTML = `<b style="color:${col || '#9db4c2'}">${esc(name)}</b> ${esc(text)}`; const b = $('#chatLog'); b.appendChild(e); while (b.children.length > 6) b.firstChild.remove(); const l = $('#lobbyChat'), f = e.cloneNode(true); f.style.animation = 'none'; l.appendChild(f); l.scrollTop = 1e6; while (l.children.length > 40) l.firstChild.remove(); }

/* ===================== 메뉴 ===================== */
function showScreen(id) { $$('.screen').forEach(s => s.classList.add('hidden')); document.body.dataset.scr = id || ''; if (id) { $('#' + id).classList.remove('hidden'); $('#' + id).scrollTop = 0; } if (id === 'codex') renderCodex(); if (id !== 'codex' && id !== 'shop') PV.clear(); }
// 뒤로: 게임 중에 연 보급소·설정은 멈춤 화면으로, 아니면 처음 화면으로
function goBack() { if (G.state === 'paused') { showScreen(null); if (G.player && !G.arena) refit(); $('#pause').classList.remove('hidden'); } else { showScreen('title'); refreshTitle(); } }
// 혼자 하는 판에서 바꾼 파츠·장비를 바로 입힘
function refit() { const p = G.player; SHOP.equip(p); p.kitN = (p.kitN || 0) + 1; buildViewmodels(SET.ch === p.ch ? p.ch : p.ch, p.kits, p.gear); hudSegs(); hudKey = ''; updateAbilHud(true); }
let menuTok = 0;
async function toMenu(id) {
  const k = ++menuTok; if (document.pointerLockElement) document.exitPointerLock(); clearGame(); SHOP.resetGuns(); G.mode = 'menu'; G.state = 'menu'; G.player = null; DLG = null; G.marks = []; document.body.classList.remove('ingame'); TOUCH.fire = TOUCH.ads = false; TOUCH.mx = TOUCH.my = 0; ['#hud', '#touch', '#result', '#pause', '#dialog'].forEach(s => $(s).classList.add('hidden'));
  showScreen(id || 'title'); refreshTitle(); if (id === 'online') renderLobby(); if (id === 'story') renderStory();
  const m = mapKey('seoul'); if (!G.W || G.W.id !== m || G.W.seedTag !== 'menu') { const l = G.W ? LOAD.show({ t: '지휘소로 돌아가는 중', map: 'seoul' }) : null; try { await loadWorld(m, 777); } catch (e) { console.error(e); } if (l != null) LOAD.hide(l); if (k !== menuTok || G.mode !== 'menu') return; if (G.W) G.W.seedTag = 'menu'; }
  buildMenuProps();
}
function refreshTitle() { const C = CHARS[SET.ch], V = SET.v3; $('#profAv').innerHTML = pic(SET.ch); $('#profNm').textContent = SET.nick; $('#profSt').textContent = `${C.name} · 이야기 ${V.cleared}/5${V.surv.wave ? ` · 생존 ${V.surv.wave}번째 무리` : ''}`; SHOP.coinUi(); }
function renderChars(el) { el.innerHTML = CHAR_IDS.map(id => { const C = CHARS[id]; return `<button class="char ${id === SET.ch ? 'on' : ''}" data-ch="${id}">${pic(id)}<span><b>${C.name}</b><small>${C.role}</small><em>체력 ${C.hp} · 속도 ${Math.round(C.spd * 100)}%</em><em>${C.perk}</em></span></button>`; }).join(''); el.querySelectorAll('.char').forEach(b => b.onclick = () => { SET.ch = b.dataset.ch; store.save(); SFX.init(); SFX.play('ui'); $$('.chars').forEach(e => { if (e.offsetParent) renderChars(e); }); buildMenuProps(); refreshTitle(); NET.profile(); }); }
function chipRow(el, items, cur, fn) { el.innerHTML = items.map(([v, l]) => `<button class="chip ${v === cur ? 'on' : ''}" data-v="${v}">${l}</button>`).join(''); el.querySelectorAll('.chip').forEach(b => b.onclick = () => { SFX.init(); SFX.play('ui'); fn(b.dataset.v); }); }
const mapImg = m => `style="background-image:url(../assets/bio-strike/${m}.webp)"`;
const STEP_KO = { waves: '무리 막기', swab: '검체 채취', gens: '장비 켜기', hold: '거점 방어', escort: '호위', reach: '이동', boss: '보스' };
const starRow = n => `<span class="stars">${[0, 1, 2].map(i => `<i class="${i < n ? 'on' : ''}">${BioIcon.svg('star')}</i>`).join('')}</span>`;
function renderStory() {
  const V = SET.v3; $('#chaps').innerHTML = CHAPTERS.map((c, i) => { const lock = i > V.cleared, st = V.stars['c' + c.id] || 0; return `<button class="chap ${lock ? 'lock' : ''} ${i === V.cleared ? 'now' : ''}" data-i="${i}" ${lock ? 'disabled' : ''}><span class="im" ${mapImg(c.map)}></span><span class="tx"><small>${c.id}장 · ${MAPS[c.map].name}</small><b>${c.title}</b><p>${lock ? '앞 장을 마치면 열립니다.' : c.blurb}</p><em>${[...new Set(c.steps.map(s => STEP_KO[s.k]))].join(' · ')}</em>${st ? starRow(st) : ''}</span></button>`; }).join('');
  $$('#chaps .chap').forEach(b => b.onclick = () => { SFX.init(); SFX.play('ui'); startStory(+b.dataset.i); }); chipRow($('#diffRow'), DIFFS.map((d, i) => [String(i), d.name]), String(SET.diff), v => { SET.diff = +v; store.save(); renderStory(); }); renderChars($('#charsStory'));
}
const SETUP = { kind: 'bots', map: 'seoul', mode: 'ffa', bots: 5, diff: 1 };
function renderSetup() {
  const S = SETUP, b = S.kind === 'bots'; $('#setupTitle').textContent = b ? '봇 훈련' : '생존'; $('#setupBotOpts').classList.toggle('hidden', !b);
  $('#setupMaps').innerHTML = MAP_IDS.map(m => `<button class="map ${m === S.map ? 'on' : ''}" data-v="${m}"><span class="im" ${mapImg(m)}></span><b>${MAPS[m].name}</b><small>${MAPS[m].desc}</small></button>`).join(''); $$('#setupMaps .map').forEach(e => e.onclick = () => { SFX.init(); SFX.play('ui'); S.map = e.dataset.v; renderSetup(); });
  chipRow($('#setupModes'), [['ffa', '개인전'], ['tdm', '팀전']], S.mode, v => { S.mode = v; renderSetup(); }); const r = $('#setupBots'); r.innerHTML = '<div class="row"></div><div class="row"></div>'; chipRow(r.children[0], [['3', '봇 3명'], ['5', '봇 5명'], ['7', '봇 7명']], String(S.bots), v => { S.bots = +v; renderSetup(); }); chipRow(r.children[1], DIFFS.map((d, i) => [String(i), d.name]), String(S.diff), v => { S.diff = +v; renderSetup(); });
  const s = SET.v3.surv; $('#setupHint').textContent = b ? '5분 동안 진행하며 목표 킬을 먼저 채우면 이깁니다. 인터넷이 없어도 됩니다.' : `무리가 거듭될수록 감염체가 강해지고, 10번째 무리마다 페이션트 제로가 나타납니다.${s.wave ? ` 최고 기록: ${s.wave}번째 무리 · ${s.score.toLocaleString()}점` : ''}`; renderChars($('#charsSetup'));
}
/* ---------- 도감 ---------- */
const CODEX = { tab: 'weapon', sel: 'rifle' }; let cxR = null, cxScene = null, cxCam = null, cxObj = null;   // cx*: 예전 main.js 가 보는 이름
function codexEntries(t) { if (t === 'weapon') return [...WEAPON_IDS.map(id => ({ id, d: WBASE[id] })), { id: 'grenade', d: GEAR.grenade }, { id: 'melee', d: GEAR.melee }]; if (t === 'mon') return Object.keys(MON).filter(k => !MON[k].hidden).map(id => ({ id, d: MON[id] })); return CHAR_IDS.map(id => ({ id, d: CHARS[id] })); }
function renderCodex() {
  const T = CODEX.tab; chipRow($('#codexTabs'), [['weapon', '총'], ['mon', '감염체'], ['char', '대원']], T, v => { CODEX.tab = v; CODEX.sel = codexEntries(v)[0].id; renderCodex(); }); const E = codexEntries(T), e = E.find(x => x.id === CODEX.sel) || E[0], d = e.d, L = $('#codexList'), sc = [L.scrollTop, L.scrollLeft];
  L.innerHTML = E.map(x => `<button class="citem ${x.id === e.id ? 'on' : ''}" data-id="${x.id}">${pic(x.id)}<span>${x.d.name}</span></button>`).join(''); L.scrollTop = sc[0]; L.scrollLeft = sc[1]; $$('#codexList .citem').forEach(b => b.onclick = () => { CODEX.sel = b.dataset.id; SFX.init(); SFX.play('ui'); renderCodex(); });
  const bars = T === 'weapon' ? WBASE[e.id] ? SHOP.bars(SHOP.gunBars(d)) : '' : T === 'mon' ? SHOP.bars([['체력', clamp(Math.pow(d.hp / 5200, .45), .04, 1)], ['속도', clamp(d.spd / 7.5, .04, 1)], ['공격력', clamp(d.dmg / 30, .04, 1)]]) : SHOP.bars(SHOP.manBars(SHOP.soldier(e.id)).slice(0, 2));
  $('#codexInfo').innerHTML = `<small class="en">${d.en || ''}</small><h3>${d.name}</h3>${d.role ? `<p class="rl">${d.role}<br>${d.perk}</p>` : ''}<p>${d.desc || ''}</p>${bars}<div class="fact"><b>생물 노트</b><p>${d.fact || ''}</p></div>`; $('#codexInfo').scrollTop = 0;
  const pv = $('#codexPv'); if (T === 'weapon') PV.gun(pv, e.id === 'grenade' ? 'grenade' : e.id === 'melee' ? 'melee' : e.id, {}); else if (T === 'mon') PV.mon(pv, e.id); else PV.man(pv, e.id, {});
}
/* ---------- 설정 ---------- */
const SFMT = { sens: v => v.toFixed(2), fov: v => v + '°' }, pct = v => Math.round(v * 100) + '%';
function renderSettings() {
  chipRow($('#sQual'), [['low', '낮음'], ['mid', '중간'], ['high', '높음']], SET.q, v => { SET.q = v; store.save(); applyQuality(); setChanged('q'); renderSettings(); }); $$('#settings [data-k]').forEach(e => { const k = e.dataset.k; if (e.type === 'checkbox') e.checked = !!SET[k]; else { e.value = SET[k]; e.style.setProperty('--v', (SET[k] - e.min) / (e.max - e.min)); e.nextElementSibling.textContent = (SFMT[k] || pct)(+SET[k]); } });
  const o = SET.oldRec; $('#oldRec').innerHTML = o ? `<div class="sect">개편 전 기록</div><p class="hint">이야기 ${o.cleared}/5장 · 생존 웨이브 ${o.surv.wave || 0}, ${(o.surv.score || 0).toLocaleString()}점 · 온라인 ${o.mp.k || 0}킬 ${o.mp.wins || 0}승. 새 판의 기록은 따로 쌓입니다.</p>` : '';
}
// 소리 묶음 크기 (효과음 · 목소리 · 환경음과 음악)
const applyVols = () => { if (SFX.group) { SFX.group('effects', SET.volS); SFX.group('voice', SET.volV); SFX.group('ambience', SET.volA); SFX.group('music', SET.volA); } };
function setChanged(k) { store.save(); applyUiSet(); if (k === 'fov' && cam && G.mode !== 'menu') { cam.fov = SET.fov; cam.updateProjectionMatrix(); } if (/^vol/.test(k)) { SFX.setVol(SET.vol); applyVols(); } dispatchEvent(new Event('bs-settings')); }
/* ---------- 멈춤 ---------- */
function pauseGame() { if (G.state !== 'play') return; G.state = 'paused'; const on = G.arena && G.arena.net !== 'off'; if (!on) G.frozen = true; MS.l = MS.r = false; TOUCH.fire = false; $('#pauseHint').textContent = on ? '온라인 경기는 멈추지 않습니다. 화면을 누르면 돌아갑니다.' : '화면을 누르면 돌아갑니다.'; $('#btnPauseShop').classList.toggle('hidden', !!G.arena); $('#pause').classList.remove('hidden'); if (document.pointerLockElement) document.exitPointerLock(); }
function resumeGame() { if (G.state !== 'paused') return; $('#pause').classList.add('hidden'); showScreen(null); G.state = 'play'; G.frozen = false; G.hadLock = false; if (!IS_TOUCH) lockPointer(); }
/* ---------- 결과 ---------- */
function showResult(o) {
  G.state = 'result'; G.frozen = true; if (document.pointerLockElement) document.exitPointerLock(); $('#touch').classList.add('hidden'); $('#radio').classList.remove('on'); RQ.length = 0; $('#resSub').textContent = o.sub || ''; $('#resTitle').textContent = o.title; $('#resStars').innerHTML = o.stars != null ? starRow(o.stars) : o.head ? `<b>${esc(o.head)}</b>` : ''; $('#resBody').innerHTML = o.html || o.rows.map(([a, b]) => `<div class="r"><span>${a}</span><b>${esc(b)}</b></div>`).join('') + (o.hint ? `<p class="hint">${o.hint}</p>` : '');
  const c = o.coins; $('#resCoin').innerHTML = c && c.n ? `<div class="ct">${ic('coin')}<b>+${c.n.toLocaleString()}</b><small>모두 ${SET.coin.toLocaleString()}</small></div><p>${c.why.map(([a, b]) => `${a} ${b}`).join(' · ')}</p>` : ''; const B = $('#resBtns'); B.innerHTML = ''; o.btns.forEach(([t, f, p]) => { const b = document.createElement('button'); b.className = 'btn' + (p ? ' pri' : ''); b.innerHTML = `<span>${t}</span>`; b.onclick = () => { SFX.play('ui'); f(); }; B.appendChild(b); }); $('#result').classList.remove('hidden'); $('#result').scrollTop = 0;
}
/* ---------- 단추 연결 ---------- */
function bindMenus() {
  $$('[data-go]').forEach(b => b.addEventListener('click', () => { SFX.init(); SFX.play('ui'); const g = b.dataset.go; if (g === 'back' || g === 'title') return goBack(); if (g === 'story') { renderStory(); showScreen('story'); } else if (g === 'bots' || g === 'survival') { SETUP.kind = g; renderSetup(); showScreen('setup'); } else if (g === 'online') { showScreen('online'); renderLobby(); } else if (g === 'settings') { renderSettings(); showScreen('settings'); } else if (g === 'shop') openShop('title'); else showScreen(g); }));
  $('#btnHub').onclick = () => { location.href = '../index.html'; };
  $('#btnSetupGo').onclick = () => { SFX.init(); SFX.play('ui'); if (SETUP.kind === 'bots') startBots({ map: SETUP.map, mode: SETUP.mode, bots: SETUP.bots, diff: SETUP.diff }); else startSurvival(SETUP.map); };
  $('#btnResume').onclick = () => resumeGame(); $('#pause').addEventListener('click', e => { if (e.target.id === 'pause') resumeGame(); });
  $('#btnPauseSettings').onclick = () => { SFX.play('ui'); $('#pause').classList.add('hidden'); renderSettings(); showScreen('settings'); }; $('#btnPauseShop').onclick = () => { SFX.play('ui'); $('#pause').classList.add('hidden'); openShop('pause'); };
  $('#btnQuit').onclick = () => { if (G.arena && G.arena.net !== 'off') { const e = arenaCoins(false); NET.leave(); toMenu('online'); if (e && e.n) toast(`번 코인 +${e.n}`, 2600); return; } const S = G.story || G.surv, c = G.arena ? arenaCoins(false) : S && !(G.story && G.story.retry) ? SHOP.earn([['점수', SHOP.scoreCoin(S.score, (DIFFS[SET.diff] || DIFFS[1]).coin)]]) : null; const to = G.story ? 'story' : 'title'; toMenu(to); if (c && c.n) toast(`그만두기 전까지 번 코인 +${c.n}`, 2600); };
  $('#dlgBox').onclick = e => { if (e.target.id === 'dlgSkip') skipDialog(); else advanceDialog(); };
  $$('#settings [data-k]').forEach(e => e.addEventListener('input', () => { const k = e.dataset.k; SET[k] = e.type === 'checkbox' ? e.checked : +e.value; if (e.type !== 'checkbox') { e.style.setProperty('--v', (SET[k] - e.min) / (e.max - e.min)); e.nextElementSibling.textContent = (SFMT[k] || pct)(SET[k]); } setChanged(k); }));
  // 조준 고정: 오른쪽 단추를 한 번 누르면 켜지고 다시 누르면 꺼짐
  $('#gl').addEventListener('mousedown', e => { if (e.button === 2 && SET.adsT && G.state === 'play') TOUCH.ads = !TOUCH.ads; }); addEventListener('keydown', e => { if (!IS_TOUCH && SET.adsT && /^(Shift|KeyR|Digit|KeyQ)/.test(e.code)) TOUCH.ads = false; if (e.code === 'Escape' && !$('#result').offsetParent) { const s = $$('.screen').find(x => !x.classList.contains('hidden')); if (s && s.id !== 'title' && s.id !== 'online') goBack(); } });
  $('#nickIn').value = SET.nick; $('#nickIn').addEventListener('change', e => { SET.nick = String(e.target.value || '').replace(/[<>]/g, '').trim().slice(0, 10) || SET.nick; e.target.value = SET.nick; store.save(); refreshTitle(); NET.profile(); });
  $('#btnCreate').onclick = async () => { SFX.init(); if (window.BioRelay && BioRelay.canServerRoom && BioRelay.canServerRoom()) { $('#netLog').textContent = '교실 서버에 방을 만드는 중...'; const c = await BioRelay.serverRoom('bio-strike', { name: SET.nick }); if (c) { NET.join(c); return; } } NET.create(); };   // 교실 서버: 서버가 방장인 방을 만들고 내가 첫 참가자로
  $('#btnJoin').onclick = () => { SFX.init(); NET.join($('#codeIn').value); }; $('#codeIn').addEventListener('keydown', e => { if (e.key === 'Enter') NET.join(e.target.value); }); $('#btnQuick').onclick = () => { SFX.init(); NET.quick(); }; $('#btnLeave').onclick = () => { NET.leave(); renderLobby(); }; $('#btnStart').onclick = () => { SFX.init(); NET.start(); }; $('#btnOnlineBack').onclick = () => { if (NET.st.active && !confirm('방에서 나갈까요?')) return; if (NET.st.active) NET.leave(); showScreen('title'); refreshTitle(); }; $('#netBots').onchange = e => { NET.setBots(e.target.checked); }; $('#lobbyChatIn').addEventListener('keydown', e => { if (e.key === 'Enter') { const v = e.target.value.trim(); if (v) NET.chat(v); e.target.value = ''; } });
  (() => {   // 손가락으로 [사용]을 누르고 있으면 E 를 누른 것과 같음
    const b = $('#tUse'); b.addEventListener('touchstart', () => { K.KeyE = true; }, { passive: true }); for (const e of ['touchend', 'touchcancel']) b.addEventListener(e, () => { K.KeyE = false; }); })();
  applyVols();
}
