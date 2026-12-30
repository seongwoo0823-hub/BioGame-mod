/* BIO ARCADE 공용 랭킹 · 토너먼트 · 관리자 설정 (구글 시트 + 앱스크립트 웹 앱)
 *   게임이 끝나 결과가 나오면 '랭킹에 보내기'로 학번+이름('20800 홍길동')과 함께 기록을 보냄.
 *   보낸 기록은 어느 기기에서든 메인 화면 '랭킹'에서 볼 수 있음. 선생님은 구글 시트에서 바로 보고 고칠 수 있음.
 *   서버 코드: apps-script/Code.gs (설치 방법: apps-script/README.md)
 *
 *   ▶ 설정: 아래 SHEET.url 에 앱스크립트 웹 앱 주소(https://script.google.com/macros/s/…/exec). 비어 있으면 랭킹 버튼이 숨겨짐
 */
(function () {
  'use strict';
  var SHEET = {
    url: 'https://script.google.com/macros/s/AKfycbyHoMxo4MFs68H14dohVR6_GbIPbGFeNr7xhdyJg60mYkF_lpVvOn1AWxFA1olS2XKI9Q/exec'
  };
  // 시험용: 관리자가 이 기기에서만 주소를 바꿔 볼 수 있음 (localStorage 'bioSheetUrl')
  try { var o = localStorage.getItem('bioSheetUrl'); if (o) SHEET.url = o; } catch (e) {}
  var NAME_RE = /^(\d{5}|선생님)\s+(.+)$/;   // 학생: 학번 5자리 · 선생님: 학번 자리에 '선생님'
  // 이름: 한글 2~10자(띄어쓰기 없앰) 또는 영어 이름(대문자로 맞춤, 띄어쓰기·- . ' 허용) — 외국인 학생 명단도 받음
  function normName(n) { n = String(n == null ? '' : n).trim().replace(/\s+/g, ' '); return /[A-Za-z]/.test(n) ? n.toUpperCase() : n.replace(/\s/g, ''); }
  function validName(n) { return /^[가-힣]{2,10}$/.test(n) || /^[A-Z][A-Z .'-]{1,29}$/.test(n); }
  // 러브랩만 학번·이름을 자유롭게 (첫 칸 = 학번 1~10자, 나머지 = 이름 1~12자)
  var FREE = {'love-lab': 1};
  var FREE_RE = /^(\S{1,10})\s+([^\s<>][^<>]{0,11})$/;
  function isFree(game) { return !!FREE[game]; }
  // 선생님은 서버에 학번 '00000'으로 저장 (예전 서버도 받아 줌), 화면에는 '선생님'으로 보여 줌
  var TSID = '00000';
  function normSid(s) { s = String(s == null ? '' : s).trim(); return (s === '선생님' || s === TSID) ? TSID : s; }
  function sidLabel(s) { s = String(s == null ? '' : s); return (s === TSID || s === '선생님') ? '선생님' : s; }
  function whoLabel(x) { return x ? sidLabel(x.sid) + ' ' + (x.name || '') : ''; }
  // 'bioRankWho'처럼 한 줄로 저장된 이름을 학번 칸·이름 칸으로 나눔
  function splitWho(s) { s = String(s || '').trim().replace(/\s+/g, ' '); var i = s.indexOf(' '); return i < 0 ? {sid: s, name: ''} : {sid: s.slice(0, i), name: s.slice(i + 1)}; }
  // 학번 칸·이름 칸 검사 → {who, sid, name} 또는 {err}
  function checkWho(sid, name, game) {
    sid = String(sid || '').replace(/\s+/g, ''); name = String(name || '').trim().replace(/\s+/g, ' ');
    if (isFree(game)) {
      if (!sid) return {err: '학번을 적어 주세요'};
      if (!name) return {err: '이름을 적어 주세요'};
      if (sid.length > 10) return {err: '학번은 10자까지 적을 수 있어요'};
      if (name.length > 12 || /[<>]/.test(name)) return {err: '이름은 12자까지 적을 수 있어요 (< > 빼고)'};
    } else {
      if (!sid) return {err: "학번을 적어 주세요 (선생님은 '선생님')"};
      if (!/^(\d{5}|선생님)$/.test(sid)) return {err: /^\d+$/.test(sid) ? '학번은 숫자 5자리예요 (예: 20800)' : "학번 칸에는 숫자 5자리를 적어 주세요 (선생님은 '선생님')"};
      if (!name) return {err: '이름을 적어 주세요'};
      name = normName(name);
      if (!validName(name)) return {err: '이름은 명단과 똑같이 한글(2~10자) 또는 영어로 적어 주세요 (예: 홍길동)'};
    }
    var who = sid + ' ' + name, w = parseName(who, game);
    return w ? {who: who, sid: w.sid, name: w.name} : {err: nameHint(game)};
  }
  function ready() { return /^https?:\/\//.test(SHEET.url || ''); }
  // ---------- 전화번호 (관리자가 켠 경우에만 받음 · 관리자와 매니저만 볼 수 있음)
  function phoneOn() { try { return !!(window.BioGoal && BioGoal.config()._phone); } catch (e) { return false; } }
  // 휴대전화 번호 → '010-1234-5678' (틀리면 '')
  function normPhone(v) { var d = String(v == null ? '' : v).replace(/\D/g, ''); return /^01[016789]\d{7,8}$/.test(d) ? d.slice(0, 3) + '-' + d.slice(3, d.length - 4) + '-' + d.slice(-4) : ''; }

  // ---------- 서버 요청 (GET: 읽기 · POST: 쓰기. 글자(text/plain)로 보내 브라우저 사전 확인 없이 바로 감)
  var offset = 0;   // 서버 시각 - 이 기기 시각
  function call(a, p, post) {
    var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null, t0 = Date.now();
    var to = setTimeout(function () { if (ctl) ctl.abort(); }, 20000);
    var u = SHEET.url, opt = {method: post ? 'POST' : 'GET', redirect: 'follow', signal: ctl ? ctl.signal : undefined};
    if (post) opt.body = JSON.stringify(Object.assign({a: a}, p || {}));
    else { var q = ['a=' + encodeURIComponent(a)]; for (var k in p || {}) q.push(k + '=' + encodeURIComponent(p[k])); u += (u.indexOf('?') < 0 ? '?' : '&') + q.join('&'); }
    return fetch(u, opt).then(function (r) {
      if (!r.ok) throw new Error(r.status + ' 서버 오류');
      return r.text();
    }).then(function (tx) {
      clearTimeout(to);
      var j; try { j = JSON.parse(tx); } catch (e) { throw new Error('busy 서버가 바빠요'); }
      if (j.now) offset = j.now - (t0 + Date.now()) / 2;
      if (!j.ok) throw new Error(j.error || '서버 오류');
      return j.data;
    }, function (e) { clearTimeout(to); throw e; });
  }
  // 쓰기는 서버가 바쁠 때(동시에 여러 명) 잠깐 뒤 한 번 더 보냄
  function send(a, p) {
    return call(a, p, true).catch(function (e) {
      if (!/busy|서버 오류|Failed to fetch|NetworkError|Load failed|abort/i.test(e.message)) throw e;
      return new Promise(function (ok) { setTimeout(ok, 1200 + Math.random() * 1800); }).then(function () { return call(a, p, true); });
    });
  }
  function now() { return Date.now() + offset; }

  // ---------- 받은 결과를 이 기기에 잠깐 저장해 두고 다시 씀 (빠르게 열리고 서버 부담도 줄임)
  var CP = 'bioRC2:', mem = {}, flight = {};
  function cget(k) { if (mem[k]) return mem[k]; try { var v = JSON.parse(localStorage.getItem(CP + k) || 'null'); if (v) mem[k] = v; return v; } catch (e) { return null; } }
  function cput(k, v) {
    var o = {t: Date.now(), v: v}; mem[k] = o;
    try { localStorage.setItem(CP + k, JSON.stringify(o)); }
    catch (e) { try { Object.keys(localStorage).filter(function (x) { return x.indexOf(CP) === 0; }).forEach(function (x) { localStorage.removeItem(x); }); localStorage.setItem(CP + k, JSON.stringify(o)); } catch (e2) {} }
  }
  function cdel(prefix) { Object.keys(mem).forEach(function (k) { if (k.indexOf(prefix) === 0) delete mem[k]; }); try { Object.keys(localStorage).forEach(function (x) { if (x.indexOf(CP + prefix) === 0) localStorage.removeItem(x); }); } catch (e) {} }
  function cached(k, ttl, fn) {
    var c = cget(k);
    if (c && Date.now() - c.t < ttl) return Promise.resolve(c.v);
    if (flight[k]) return flight[k];
    var p = flight[k] = fn().then(function (v) { cput(k, v); return v; }, function (e) { if (c) return c.v; throw e; });   // 실패하면 예전 저장본이라도
    p.then(function () { delete flight[k]; }, function () { delete flight[k]; });
    return p;
  }
  // 예전 버전 저장본 정리
  try { Object.keys(localStorage).forEach(function (x) { if (x.indexOf('bioRC:') === 0) localStorage.removeItem(x); }); } catch (e) {}

  // 사람이 읽을 오류 문장
  function errMsg(e) {
    var m = String(e && e.message || e || '');
    if (/busy|^5\d\d|서버 오류/.test(m)) return '랭킹 서버가 잠시 바빠요. 조금 뒤 다시 해 주세요';
    if (/Failed to fetch|NetworkError|Load failed/i.test(m)) return '인터넷 연결을 확인해 주세요';
    if (/abort/i.test(m)) return '랭킹 서버 응답이 늦어요. 조금 뒤 다시 해 주세요';
    return m.slice(0, 80);
  }
  // ---------- 학생 명단 (관리자가 엑셀로 올림) — 이름 그대로가 아니라 지문(해시)만 공용 설정에 저장
  //  cfg._roster = {v: 1, s: 소금, n: 인원, at: 올린 시각, h: '10글자 지문'을 이어 붙인 글자}
  function sha256hex(str) {
    var b = unescape(encodeURIComponent(str)), n = b.length, i, j, K = [], H = [];
    var isP = function (x) { for (var d = 2; d * d <= x; d++) if (x % d === 0) return false; return true; };
    for (i = 2, j = 0; j < 64; i++) if (isP(i)) { if (j < 8) H[j] = (Math.pow(i, 1 / 2) * 4294967296) | 0; K[j++] = (Math.pow(i, 1 / 3) * 4294967296) | 0; }
    var w = [], words = []; for (i = 0; i < n; i++) words[i >> 2] |= b.charCodeAt(i) << (24 - (i % 4) * 8);
    words[n >> 2] |= 0x80 << (24 - (n % 4) * 8); words[((n + 8) >> 6) * 16 + 15] = n * 8;
    for (j = 0; j < words.length; j += 16) {
      var a = H.slice(0);
      for (i = 0; i < 64; i++) {
        if (i < 16) w[i] = words[j + i] | 0;
        else { var x = w[i - 15], y = w[i - 2]; w[i] = (((x >>> 7 | x << 25) ^ (x >>> 18 | x << 14) ^ (x >>> 3)) + w[i - 7] + ((y >>> 17 | y << 15) ^ (y >>> 19 | y << 13) ^ (y >>> 10)) + w[i - 16]) | 0; }
        var e = a[4], t1 = (a[7] + ((e >>> 6 | e << 26) ^ (e >>> 11 | e << 21) ^ (e >>> 25 | e << 7)) + ((e & a[5]) ^ (~e & a[6])) + K[i] + w[i]) | 0;
        var c = a[0], t2 = (((c >>> 2 | c << 30) ^ (c >>> 13 | c << 19) ^ (c >>> 22 | c << 10)) + ((c & a[1]) ^ (c & a[2]) ^ (a[1] & a[2]))) | 0;
        a = [(t1 + t2) | 0].concat(a); a[4] = (a[4] + t1) | 0; a.length = 8;
      }
      for (i = 0; i < 8; i++) H[i] = (H[i] + a[i]) | 0;
    }
    var out = ''; for (i = 0; i < 8; i++) out += ('00000000' + (H[i] >>> 0).toString(16)).slice(-8); return out;
  }
  var HL = 10;
  function rosterKey(salt, sid, name) { return sha256hex(salt + '|' + normSid(sid) + ' ' + name).slice(0, HL); }
  function rosterHas(r, sid, name) {
    if (!r || !r.h) return true;   // 명단이 없으면 누구나
    var ks = [rosterKey(r.s || '', sid, name)];
    if (normSid(sid) === TSID) ks.push(sha256hex((r.s || '') + '|선생님 ' + name).slice(0, HL));   // 예전에 '선생님'으로 저장한 명단
    for (var i = 0; i < r.h.length; i += HL) if (ks.indexOf(r.h.substr(i, HL)) >= 0) return true;
    return false;
  }
  function makeRoster(list) {   // list: [{sid, name}] → cfg._roster
    var salt = Math.random().toString(16).slice(2, 10), seen = {}, h = '', n = 0;
    list.forEach(function (x) { var k = x.sid + ' ' + x.name; if (seen[k]) return; seen[k] = 1; h += rosterKey(salt, x.sid, x.name); n++; });
    return {v: 1, s: salt, n: n, at: Date.now(), h: h};
  }
  function curRoster() {
    var c = window.BioGoal ? BioGoal.config() : {};
    return loadGoalConfig().then(function (cfg) { return (cfg || c || {})._roster || null; }, function () { return (c || {})._roster || null; });
  }
  var NOT_ON = '학생 명단에 없는 이름이에요. 선생님이 올린 명단과 똑같이 학번과 이름을 적어 주세요 (예: 20800 홍길동, 선생님은 선생님 홍길동)';
  function checkRoster(sid, name) {
    return curRoster().then(function (r) { if (!rosterHas(r, sid, name)) throw new Error(NOT_ON); });
  }
  function parseName(s, game) {
    s = String(s || '').trim().replace(/\s+/g, ' ');
    var m = NAME_RE.exec(s) || (isFree(game) ? FREE_RE.exec(s) : null);
    if (!m) return null;
    if (isFree(game)) return {sid: m[1] !== '선생님' ? m[1] : normSid(m[1]), name: m[2].trim()};
    var nm = normName(m[2]); return validName(nm) ? {sid: normSid(m[1]), name: nm} : null;
  }
  var NAME_HINT = "'20800 홍길동' 처럼 학번 5자리와 이름을 띄어 써 주세요 (선생님은 '선생님 홍길동')";
  function nameHint(game) { return isFree(game) ? "학번과 이름을 띄어 써 주세요 (예: 20800 홍길동)" : NAME_HINT; }
  // ---------- 게임별 순위 기준 ----------
  //  how: 순위 기준 설명, cat: 분류 이름(곡·맵·모드·지역, 없으면 null), cols: [키, 머리글, 형식]
  //  형식: n 숫자 · t 시간(초) · p 퍼센트 · s 글자
  //  기록의 value는 '클수록 좋은' 하나의 숫자로 게임이 만들어 보냄 (BioGoal.key)
  var SPEC = {
    'bio-beat':      {how: '곡마다 난이도(레벨)가 높은 순 → 같은 난이도에서는 점수가 높은 순 · 무한 모드는 클리어한 곡 수가 많은 순 → 합계 점수가 높은 순', cat: '곡', cols: [['diff', '난이도', 's'], ['score', '점수', 'n']]},
    'bio-kart':      {how: '맵마다 완주 시간이 빠른 순 (카트와 파츠 성능이 기록에 그대로 반영돼요)', cat: '맵', cols: [['time', '완주 시간', 't'], ['kart', '카트', 's'], ['place', '순위', 's']]},
    'bio-omok':      {how: '더 어려운 AI를 이긴 순 → 같으면 적은 라운드에 이긴 순 → 같으면 남은 코인이 많은 순', cols: [['lv', 'AI', 's'], ['rounds', '라운드', 'n'], ['coins', '남은 코인', 'n']]},
    'biotro':        {how: '도달 앤티가 높은 순 → 같으면 최고 핸드 점수가 높은 순', cols: [['ante', '앤티', 'n'], ['score', '최고 핸드 점수', 'n']]},
    'biotro-chal':   {how: '챌린지마다 클리어한 사람이 먼저 → 도달 앤티가 높은 순 → 같으면 최고 핸드 점수가 높은 순', cat: '챌린지', cats: ['항생제 내성', '단일 클론', '기아 상태', '세포 노화', '면역 억제', '단백질 결핍', '산소 부족', '바이러스 감염', '단세포 생물', '무한 증식', '유리 세포막', '정밀 의학', '백신 실험'], cols: [['res', '결과', 's'], ['ante', '앤티', 'n'], ['score', '최고 핸드 점수', 'n'], ['done', '깬 챌린지', 'n']]},
    'cell-brawl':    {how: 'ATP 그랩 수가 많은 순 → 같으면 총 킬 수가 많은 순', cat: '모드', cols: [['grab', 'ATP 그랩', 'n'], ['kills', '총 킬', 'n']]},
    'only-up':       {how: '맵(소화관·혈관·식물·심연21층·5분 러시)마다 도달 구간이 높은 순 → 같으면 걸린 시간이 짧은 순 (5분 러시는 시간 안에 오른 구간 → 완주하면 시간이 짧은 순)', cat: '맵', cats: ['소화관', '혈관', '식물', '심연21층', '5분 러시'], cols: [['stage', '도달 구간', 's'], ['time', '걸린 시간', 't']]},
    'bio-strike':    {how: '생존 모드는 점수가 높은 순, 온라인은 총 킬 수가 많은 순', cat: '모드', cols: [['score', '점수', 'n'], ['kills', '킬', 'n']]},
    'cell-frontier': {how: '지역마다 점유 면적이 넓은 순 → 점수가 높은 순 → 걸린 시간이 짧은 순', cat: '지역', cols: [['area', '점유 면적', 'p'], ['score', '점수', 'n'], ['time', '걸린 시간', 't']]},
    'bio-tower':     {how: '연속 승리 수가 많은 순', cols: [['streak', '연속 승리', 'n'], ['height', '최고 탑 높이', 's']]},
    'cell-raid':     {how: '도달 구역이 깊은 순 → 같으면 걸린 시간이 짧은 순', cols: [['stage', '도달 구역', 's'], ['time', '시간', 't'], ['char', '세포', 's']]},
    'bio-bowling':   {how: '점수가 높은 순 → 같으면 스트라이크가 많은 순', cols: [['score', '점수', 'n'], ['strikes', '스트라이크', 'n'], ['mode', '모드', 's']]},
    'bio-barrage':   {how: '이긴 횟수가 많은 순 → 같으면 최고의 한 방 피해가 큰 순', cols: [['wins', '승리', 'n'], ['best', '최고의 한 방', 'n']]},
    'bio-synth':     {how: '더 어려운 컴퓨터를 이긴 순 → 상대가 많은 순 → 라운드가 적은 순', cols: [['lv', '난이도', 's'], ['bots', '상대', 'n'], ['rounds', '라운드', 'n'], ['pts', '점수', 'n']]},
    'bio-stack':     {how: '마라톤·2분 도전은 점수가 높은 순, 40줄 스프린트는 시간이 빠른 순, 컴퓨터 대전은 더 어려운 컴퓨터를 빨리 이긴 순', cat: '모드', cats: ['마라톤', '40줄 스프린트', '2분 도전', '컴퓨터 대전'], cols: [['rec', '기록', 's'], ['lines', '지운 줄', 'n'], ['score', '점수', 'n']]},
    'bio-orbit':     {how: '점수가 높은 순 → 같으면 최고 단계가 높은 순', cols: [['score', '점수', 'n'], ['top', '최고 단계', 's'], ['eggs', '수정란', 'n']]},
    'cell-factory':  {how: '더 뒤의 판을 별 1개 이상으로 깬 순 → 같으면 점수가 높은 순', cols: [['stage', '판', 's'], ['score', '점수', 'n'], ['stars', '별', 's'], ['mode', '인원', 's']]},
    'love-lab':      {how: '본 엔딩 개수가 많은 순 → 같으면 트루 엔딩을 더 많이 본 순', cols: [['endings', '엔딩', 's'], ['true', '트루', 'n'], ['last', '최근 엔딩', 's']]},
    'misfold':       {how: '점수가 높은 순 → 같으면 처치한 몬스터가 많은 순 → 같으면 시간이 짧은 순', cols: [['score', '점수', 'n'], ['end', '결과', 's'], ['ch', '챕터', 's'], ['kills', '처치', 'n'], ['diff', '난이도', 's'], ['time', '시간', 't']]},
    'bio-aram':      {how: '점수가 높은 순 → 같으면 승리한 판 → 같으면 시간이 짧은 순', cols: [['score', '점수', 'n'], ['res', '결과', 's'], ['kda', 'KDA', 's'], ['char', '챔피언', 's'], ['time', '시간', 't']]},
    'bio-world':     {how: '캡시드 여왕을 빨리 물리친 순 → 같으면 덜 쓰러진 순', cols: [['time', '처치 시간', 't'], ['deaths', '쓰러짐', 'n'], ['diff', '난이도', 's']]},
    'bio-egg':       {how: '초당 수입이 많은 순 → 같으면 도감이 많은 순', cols: [['inc', '초당 수입', 'n'], ['codex', '도감', 'n']]},
    'immune-line':   {how: '클리어한 스테이지가 많은 순 → 무한 모드 최고 웨이브', cols: [['stages', '클리어', 's'], ['wave', '최고 웨이브', 's']]},
    'bio-hop':       {how: '건넌 칸 수가 많은 순', cols: [['score', '칸', 'n'], ['char', '캐릭터', 's'], ['atp', 'ATP', 'n']]},
    'bio-sketch': {how: '모든 구역에서 모은 별이 많은 순서, 같으면 스테이지별 최고 기록을 더한 시간이 짧은 순서', cols: [['star','별','n'],['st','깬 스테이지','n'],['t','시간 합','t']]},
    'bio-deep':      {how: '도감에 기록한 생물 종류가 많은 순 → 같으면 더 깊이 내려간 순 → 같으면 임무를 많이 끝낸 순', cols: [['sp', '생물', 'n'], ['deep', '최대 수심(m)', 'n'], ['mis', '임무', 'n']]},
    'bio-claw':      {how: '컬렉션에 모은 인형 종류가 많은 순 → 같으면 색이 많은 순 → 같으면 인형 수가 많은 순', cols: [['types', '종류', 'n'], ['colors', '색', 'n'], ['total', '인형 수', 'n']]},
    'bio-gate':      {how: '처음부터 이어서 깬 챕터가 많은 순 → 같으면 챕터 최고 기록을 더한 시간이 짧은 순', cols: [['ch', '챕터', 'n'], ['time', '합계 시간', 't'], ['note', '기록', 'n']]},
    'potato-climb':  {how: '가장 높이 오른 순 → 같으면 그 높이까지 걸린 시간이 짧은 순', cols: [['h', '높이(cm)', 'n'], ['time', '걸린 시간', 't'], ['zone', '도착한 곳', 's']]},
    'virus-climb':   {how: '오른 계단 칸 수가 많은 순', cols: [['score', '칸', 'n'], ['skin', '효소', 's'], ['zone', '도착한 곳', 's']]},
    'lab-forge':     {how: '최고 강화 단계가 높은 순 → 같으면 강화 시도가 적은 순', cols: [['lv', '최고 강화', 's'], ['tool', '실험기구', 's'], ['tries', '강화 시도', 'n']]},
    'bio-fighters':  {how: '아케이드에서 이긴 상대가 많은 순 → 같으면 점수가 높은 순', cols: [['wins', '격파', 's'], ['score', '점수', 'n'], ['char', '캐릭터', 's']]},
    'cell-ten':      {how: '터뜨린 세포가 많은 순', cols: [['score', '세포', 'n'], ['mode', '모드', 's'], ['moves', '묶은 횟수', 'n']]},
    'biogenesis':    {how: '정화한 챕터가 많은 순 → 같으면 더 깊이 간 순 → 같으면 시간이 짧은 순', cols: [['reach', '도달', 's'], ['time', '시간', 't'], ['kills', '처치', 'n'], ['char', '세포', 's']]},
    'bio-pyramid':   {how: '불사의 우주물곰을 얻은 사람이 먼저(더 낮은 점수에서 얻을수록 위) → 못 얻은 사람은 총점이 높은 순', cols: [['tardi', '우주물곰', 's'], ['score', '점수', 'k'], ['stage', '최고 단계', 'n']]},
  };
  function fmtCol(v, f) {
    if (v == null || v === '') return '-';
    if (f === 't') { v = +v; var m = Math.floor(v / 60), s = v - m * 60; return (m ? m + '분 ' : '') + s.toFixed(1) + '초'; }
    if (f === 'p') return (+v).toFixed(1) + '%';
    if (f === 'n') return typeof v === 'number' ? v.toLocaleString('ko-KR') : String(v);
    if (f === 'k') return typeof v === 'number' ? korNum(v) : String(v);
    return String(v);
  }
  // 10억 이상은 한국식 단위(만·억·조·경·해…)로: 1,234,567,890 → '12억 3456만'
  var KOR_U = ['', '만', '억', '조', '경', '해', '자', '양', '구', '간', '정', '재', '극', '항하사', '아승기', '나유타', '불가사의', '무량대수'];
  function korNum(v) {
    v = Math.floor(+v || 0); if (Math.abs(v) < 1e9) return v.toLocaleString('ko-KR');
    var neg = v < 0; v = Math.abs(v);
    var e = Math.min(KOR_U.length - 1, Math.floor(Math.log10(v) / 4 + 1e-9));
    var big = Math.floor(v / Math.pow(10, e * 4)), rest = Math.floor(v / Math.pow(10, (e - 1) * 4)) % 10000;
    return (neg ? '-' : '') + big.toLocaleString('ko-KR') + KOR_U[e] + (rest > 0 && e < KOR_U.length - 1 ? ' ' + rest + KOR_U[e - 1] : '');
  }

  // ---------- 기록 보내기
  function submit(game, entry) {
    if (!ready()) return Promise.reject(new Error('랭킹 서버가 설정되지 않았어요'));
    if (window.BioGoal && BioGoal.rankOn && !BioGoal.rankOn(game)) return Promise.reject(new Error('선생님이 이 게임의 랭킹을 꺼 두었어요'));
    var who = parseName(entry.who, game);
    if (!who) return Promise.reject(new Error(nameHint(game)));
    var R = entry.rank || {};
    var doc = {sid: who.sid, name: who.name, value: Number(R.v != null ? R.v : entry.value) || 0, text: entry.text || '', ok: !!entry.ok, cat: R.cat || '', f: R.f || {}, dev: (navigator.userAgent || '').slice(0, 80)};
    var ph = entry.phone ? normPhone(entry.phone) : '';
    if (entry.phone && !ph) return Promise.reject(new Error('전화번호는 010-1234-5678 처럼 휴대전화 번호로 적어 주세요'));
    if (ph) doc.phone = ph;
    return (isFree(game) ? Promise.resolve() : checkRoster(who.sid, who.name)).then(function () { return send('add', {game: game, doc: doc}); }).then(function (r) {
      cdel('top:' + game + ':'); cdel('mine:' + game + ':');
      if (ph && !(r && r.ph)) { r = r || {}; r.phoneLost = true; }   // 서버가 예전 버전이거나 수집이 꺼짐 → 번호는 저장 안 됨
      return r;
    });
  }
  function norm(x) { x.f = x.f || {}; x.cat = x.cat || ''; x.r = 2; if (x.id) x._id = x.id; return x; }
  // 게임별 기록 보정 (예전 방식으로 저장된 기록을 새 기준에 맞춤)
  var FIX = {
    'only-up': function (all) { all.forEach(function (x) { if (!x.cat) x.cat = '소화관'; }); return all; },   // 맵이 생기기 전 기록은 소화관 맵
    'bio-pyramid': function (all) {
      // 우주물곰을 얻은 사람이 먼저(더 낮은 점수에서 얻을수록 위) → 못 얻은 사람은 점수가 높은 순
      all.forEach(function (x) {
        var f = x.f;
        if (f.score == null) f.score = x.value % 1e12;
        if (f.stage == null) f.stage = Math.floor(x.value / 1e12) || 1;
        // 예전 버전 기록: 엔딩(=우주물곰 획득)을 본 기록은 그때 점수로 인정
        var got = +f.got > 0 || +f.tardiSec > 0 || /엔딩 달성|우주물곰/.test(x.text || '');
        f.got = got ? 1 : 0; f.tardi = got ? '획득' : '미획득'; f.score = +f.score || 0;
      });
      return all.sort(function (a, b) {
        if (a.f.got !== b.f.got) return b.f.got - a.f.got;
        return a.f.got ? a.f.score - b.f.score : b.f.score - a.f.score;
      });
    }
  };
  // 랭킹 읽기: {list, cats}. cat을 주면 그 분류만. 같은 학번은 가장 좋은 기록 하나만
  function top(game, cat, limit) {
    if (!ready()) return Promise.resolve({list: [], cats: []});
    return cached('top:' + game + ':', 2 * 60e3, function () { return call('top', {game: game}); }).then(function (all) {
      all = (all || []).map(norm);
      if (FIX[game]) all = FIX[game](all);
      var cats = []; all.forEach(function (x) { if (x.cat && cats.indexOf(x.cat) < 0) cats.push(x.cat); }); cats.sort();
      var list = cat ? all.filter(function (x) { return x.cat === cat; }) : all;
      var seen = {}, out = [];
      list.forEach(function (x) { var k = x.sid + x.name; if (!seen[k]) { seen[k] = 1; out.push(x); } });
      return {list: out.slice(0, limit || 100), cats: cats};
    });
  }
  // 한 사람 기록 전체 (최근 순)
  function mine(game, who) {
    var w = parseName(who, game); if (!ready() || !w) return Promise.resolve([]);
    return cached('mine:' + game + ':' + w.sid + w.name, 60e3, function () { return call('mine', {game: game, sid: w.sid, name: w.name}); })
      .then(function (l) { return (l || []).map(norm); });
  }
  // ---- 관리자 (비밀번호는 서버가 확인)
  var adminPw = '';
  function auth(pw) { return call('auth', {pw: pw}, true).then(function (r) { if (r && r.ok) adminPw = pw; return !!(r && r.ok); }); }
  function setAdmin(pw) { adminPw = pw || ''; }
  function all(game) {
    if (!ready()) return Promise.resolve([]);
    return call('all', {game: game, pw: adminPw}, true).then(function (l) { l = (l || []).map(norm); return FIX[game] ? FIX[game](l) : l; });
  }
  function remove(id) { return send('del', {ids: [id], pw: adminPw}).then(function (r) { cdel('top:'); return r; }); }
  function removeMany(ids, onProgress) {
    return send('del', {ids: ids, pw: adminPw}).then(function (r) { cdel('top:'); if (onProgress) onProgress(ids.length, ids.length); return r; });
  }
  function removeGame(game, onProgress) {
    return send('delgame', {game: game, pw: adminPw}).then(function (r) { cdel('top:' + game + ':'); if (onProgress) onProgress(r.done, r.done); return r; });
  }
  // ---- 매니저 (비밀번호는 서버가 확인): 랭킹·전화번호·사은품 대상 보기만. 관리자 비밀번호로도 볼 수 있음
  var staffPw = '';
  function staffAuth(pw) {
    return call('auth', {pw: pw}, true).then(function (r) {
      var role = r && (r.role || (r.ok ? 'admin' : ''));
      if (role) { staffPw = pw; if (role === 'admin') adminPw = pw; }
      return role || '';
    });
  }
  function staffUseAdmin() { staffPw = adminPw; return !!adminPw; }
  function staffOut() { staffPw = ''; }
  function needNew(e) { if (/알 수 없는 요청/.test(String(e && e.message || e))) throw new Error('랭킹 서버가 예전 버전이에요. 선생님이 새 Code.gs로 다시 배포해야 해요'); throw e; }
  function staffTop(game) { return call('mtop', {game: game, pw: staffPw || adminPw}, true).then(function (l) { l = (l || []).map(norm); return FIX[game] ? FIX[game](l) : l; }, needNew); }
  function staffGifts() { return call('gifts', {pw: staffPw || adminPw}, true).then(function (l) { return (l || []).map(norm); }, needNew); }
  function staffPhones() { return call('phones', {pw: staffPw || adminPw}, true).catch(needNew); }
  function delPhones() { return send('delphones', {pw: adminPw}).catch(needNew); }
  // 성공 기준·랭킹/사은품/토너먼트 게임 (선생님이 바꾼 값) — 모든 기기 공용
  function loadGoalConfig() {
    if (!ready()) return Promise.resolve(null);
    return cached('cfg', 5 * 60e3, function () { return call('cfg', {}); }).catch(function () { return null; });
  }
  function saveGoalConfig(cfg) {
    if (!ready()) return Promise.resolve();
    var old = cget('cfg');
    cput('cfg', cfg || {});
    return send('setcfg', {cfg: cfg || {}, pw: adminPw}).catch(function (e) { if (old) cput('cfg', old.v); else cdel('cfg'); throw e; });   // 저장 실패 → 이 기기 저장본도 되돌림
  }
  function freshGoalConfig() { return ready() ? call('cfg', {}).then(function (c) { return c || {}; }) : Promise.resolve({}); }   // 저장본을 거치지 않고 바로 읽음
  // ---- 토너먼트 (tour.js): 여러 회차를 한 번에 읽음. keys: [{k, ttl}]
  function tourGet(keys) {
    if (!ready()) return Promise.reject(new Error('랭킹 서버가 설정되지 않았어요'));
    var out = {}, need = [];
    keys.forEach(function (o) { var c = cget('tour:' + o.k); if (c && Date.now() - c.t < o.ttl) out[o.k] = c.v; else need.push(o.k); });
    if (!need.length) return Promise.resolve(out);
    var fk = 'tourq:' + need.join(',');
    var p = flight[fk] || (flight[fk] = call('tour', {keys: need.join(',')}));
    p.then(function () { delete flight[fk]; }, function () { delete flight[fk]; });
    return p.then(function (m) {
      need.forEach(function (k) { var v = ((m || {})[k] || []).map(norm); cput('tour:' + k, v); out[k] = v; });
      return out;
    }, function (e) {
      var miss = false;
      need.forEach(function (k) { var c = cget('tour:' + k); if (c) out[k] = c.v; else miss = true; });
      if (miss) throw e;
      return out;
    });
  }
  function tourAdd(k, doc) {
    cdel('tour:' + k);
    return checkRoster(doc.sid, doc.name).then(function () { return send('tadd', {key: k, doc: doc}); }).then(function (r) { cdel('tour:' + k); return r; });
  }

  window.BioRank = {SPEC: SPEC, fmtCol: fmtCol, korNum: korNum, ready: ready, submit: submit, top: top, mine: mine, parseName: parseName, normName: normName, validName: validName, isFree: isFree, nameHint: nameHint, checkWho: checkWho, splitWho: splitWho, sidLabel: sidLabel, whoLabel: whoLabel, normSid: normSid, errMsg: errMsg, now: now,
    loadGoalConfig: loadGoalConfig, freshGoalConfig: freshGoalConfig, saveGoalConfig: saveGoalConfig, auth: auth, setAdmin: setAdmin, all: all, remove: remove, removeMany: removeMany, removeGame: removeGame,
    tourGet: tourGet, tourAdd: tourAdd, phoneOn: phoneOn, normPhone: normPhone,
    staffAuth: staffAuth, staffUseAdmin: staffUseAdmin, staffOut: staffOut, staffTop: staffTop, staffGifts: staffGifts, staffPhones: staffPhones, delPhones: delPhones, sha256hex: sha256hex, makeRoster: makeRoster, rosterHas: rosterHas, checkRoster: checkRoster, curRoster: curRoster};
  // 시작할 때 공용 설정을 받아 적용
  if (ready()) loadGoalConfig().then(function (cfg) { if (cfg && window.BioGoal) BioGoal.setConfig(cfg); if (window.onBioGoalCfg) window.onBioGoalCfg(); });
})();
