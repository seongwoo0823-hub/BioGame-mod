/* BIO ARCADE 공용 랭킹 (Firebase Firestore, REST)
 *   게임이 끝나 목표 결과가 나오면 '랭킹에 보내기'를 고를 수 있고, 학번+이름('20800 홍길동')을 적어 보냄.
 *   보낸 기록은 어느 기기에서든 메인 화면 '랭킹'에서 볼 수 있음.
 *   저장 위치: rankings/{게임 id}/scores/{자동 id}  ·  성공 기준: config/goals
 *
 *   ▶ 설정: 아래 FIREBASE.projectId (Firebase 프로젝트 ID). 비어 있으면 랭킹 버튼이 숨겨짐
 */
(function () {
  'use strict';
  var FIREBASE = {
    apiKey: '',                 // 없어도 됨 (Firestore 보안 규칙이 허용하면 키 없이 읽고 씀)
    projectId: 'biogame-2f966'
  };
  var NAME_RE = /^(\d{5})\s+([가-힣]{2,5})$/;
  function ready() { return !!FIREBASE.projectId; }
  function base() { return 'https://firestore.googleapis.com/v1/projects/' + FIREBASE.projectId + '/databases/(default)/documents'; }
  function key() { return FIREBASE.apiKey ? '?key=' + encodeURIComponent(FIREBASE.apiKey) : ''; }
  function toFields(o) {
    var f = {};
    for (var k in o) {
      var v = o[k];
      if (typeof v === 'number') f[k] = Number.isInteger(v) ? {integerValue: String(v)} : {doubleValue: v};
      else if (typeof v === 'boolean') f[k] = {booleanValue: v};
      else if (v && typeof v === 'object') f[k] = {mapValue: {fields: toFields(v)}};
      else f[k] = {stringValue: String(v == null ? '' : v)};
    }
    return f;
  }
  function fromFields(f) {
    var o = {};
    for (var k in f || {}) {
      var v = f[k];
      if ('integerValue' in v) o[k] = +v.integerValue;
      else if ('doubleValue' in v) o[k] = +v.doubleValue;
      else if ('booleanValue' in v) o[k] = v.booleanValue;
      else if ('mapValue' in v) o[k] = fromFields(v.mapValue.fields);
      else if ('timestampValue' in v) o[k] = v.timestampValue;
      else o[k] = v.stringValue;
    }
    return o;
  }
  function req(method, url, body) {
    return fetch(url, {method: method, headers: {'Content-Type': 'application/json'}, body: body ? JSON.stringify(body) : undefined})
      .then(function (r) { if (!r.ok) return r.text().then(function (t) { throw new Error(r.status + ' ' + t.slice(0, 200)); }); return r.json(); });
  }
  // ---------- 읽기 아끼기: 받은 결과를 이 기기에 잠깐 저장해 두고 다시 씀 (Firestore 무료 한도 보호)
  //  ttl 안이면 서버에 묻지 않음 · 서버가 한도 초과(429) 등으로 실패하면 오래된 저장본이라도 보여 줌
  var CP = 'bioRC:', mem = {}, flight = {};
  function cget(k) { if (mem[k]) return mem[k]; try { var v = JSON.parse(localStorage.getItem(CP + k) || 'null'); if (v) mem[k] = v; return v; } catch (e) { return null; } }
  function cput(k, v) {
    var o = {t: Date.now(), v: v}; mem[k] = o;
    try { localStorage.setItem(CP + k, JSON.stringify(o)); }
    catch (e) { try { Object.keys(localStorage).filter(function (x) { return x.indexOf(CP) === 0; }).forEach(function (x) { localStorage.removeItem(x); }); localStorage.setItem(CP + k, JSON.stringify(o)); } catch (e2) {} }
  }
  function cdel(prefix) { Object.keys(mem).forEach(function (k) { if (k.indexOf(prefix) === 0) delete mem[k]; }); try { Object.keys(localStorage).forEach(function (x) { if (x.indexOf(CP + prefix) === 0) localStorage.removeItem(x); }); } catch (e) {} }
  var quotaUntil = 0;   // 한도 초과를 만나면 잠시 서버에 묻지 않음
  function cached(k, ttl, fn) {
    var c = cget(k), t = Date.now();
    if (c && t - c.t < ttl) return Promise.resolve(c.v);
    if (t < quotaUntil) return c ? Promise.resolve(c.v) : Promise.reject(new Error('429 quota'));
    if (flight[k]) return flight[k];
    var p = flight[k] = fn().then(function (v) { cput(k, v); return v; }, function (e) {
      if (/^429/.test(e.message)) quotaUntil = Date.now() + 10 * 60e3;
      if (c) return c.v;
      throw e;
    });
    p.then(function () { delete flight[k]; }, function () { delete flight[k]; });
    return p;
  }
  // 사람이 읽을 오류 문장
  function errMsg(e) {
    var m = String(e && e.message || e || '');
    if (/^429|RESOURCE_EXHAUSTED|quota/i.test(m)) return '오늘 랭킹 서버 무료 사용량을 다 썼어요. 오후 5시(한국 시간)쯤 다시 열려요';
    if (/^403/.test(m)) return '랭킹 서버가 요청을 막았어요 (보안 규칙 확인 필요)';
    if (/Failed to fetch|NetworkError|Load failed/i.test(m)) return '인터넷 연결을 확인해 주세요';
    return m.replace(/\s*\[.*$/s, '').slice(0, 80);
  }
  function parseName(s) {
    var m = NAME_RE.exec(String(s || '').trim().replace(/\s+/g, ' '));
    return m ? {sid: m[1], name: m[2]} : null;
  }
  // ---------- 게임별 순위 기준 ----------
  //  how: 순위 기준 설명, cat: 분류 이름(곡·맵·모드·지역, 없으면 null), cols: [키, 머리글, 형식]
  //  형식: n 숫자 · t 시간(초) · p 퍼센트 · s 글자
  //  기록의 value는 '클수록 좋은' 하나의 숫자로 게임이 만들어 보냄 (BioGoal.key)
  var SPEC = {
    'bio-beat':      {how: '난이도(레벨)가 높은 순 → 같은 난이도에서는 점수가 높은 순', cat: '곡', cols: [['diff', '난이도', 's'], ['score', '점수', 'n']]},
    'bio-kart':      {how: '맵마다 완주 시간이 빠른 순', cat: '맵', cols: [['time', '완주 시간', 't'], ['place', '순위', 's']]},
    'biotro':        {how: '도달 앤티가 높은 순 → 같으면 최고 핸드 점수가 높은 순', cols: [['ante', '앤티', 'n'], ['score', '최고 핸드 점수', 'n']]},
    'cell-brawl':    {how: 'ATP 그랩 수가 많은 순 → 같으면 총 킬 수가 많은 순', cat: '모드', cols: [['grab', 'ATP 그랩', 'n'], ['kills', '총 킬', 'n']]},
    'only-up':       {how: '맵(소화관·혈관·식물·심연21층)마다 도달 구간이 높은 순 → 같으면 걸린 시간이 짧은 순', cat: '맵', cats: ['소화관', '혈관', '식물', '심연21층'], cols: [['stage', '도달 구간', 's'], ['time', '걸린 시간', 't']]},
    'bio-strike':    {how: '생존 모드는 점수가 높은 순, 온라인은 총 킬 수가 많은 순', cat: '모드', cols: [['score', '점수', 'n'], ['kills', '킬', 'n']]},
    'cell-frontier': {how: '지역마다 점유 면적이 넓은 순 → 점수가 높은 순 → 걸린 시간이 짧은 순', cat: '지역', cols: [['area', '점유 면적', 'p'], ['score', '점수', 'n'], ['time', '걸린 시간', 't']]},
    'bio-tower':     {how: '연속 승리 수가 많은 순', cols: [['streak', '연속 승리', 'n'], ['height', '최고 탑 높이', 's']]},
    'cell-raid':     {how: '도달 구역이 깊은 순 → 같으면 걸린 시간이 짧은 순', cols: [['stage', '도달 구역', 's'], ['time', '시간', 't'], ['char', '세포', 's']]},
    'bio-bowling':   {how: '점수가 높은 순 → 같으면 스트라이크가 많은 순', cols: [['score', '점수', 'n'], ['strikes', '스트라이크', 'n'], ['mode', '모드', 's']]},
    'bio-barrage':   {how: '이긴 횟수가 많은 순 → 같으면 최고의 한 방 피해가 큰 순', cols: [['wins', '승리', 'n'], ['best', '최고의 한 방', 'n']]},
    'bio-synth':     {how: '더 어려운 컴퓨터를 이긴 순 → 상대가 많은 순 → 라운드가 적은 순', cols: [['lv', '난이도', 's'], ['bots', '상대', 'n'], ['rounds', '라운드', 'n'], ['pts', '점수', 'n']]},
    'bio-well':      {how: '조합 지분이 많은 순 → 같으면 가진 돈이 많은 순', cols: [['share', '지분', 'p'], ['money', '가진 돈', 'n']]},
    'bio-stack':     {how: '마라톤·2분 도전은 점수가 높은 순, 40줄 스프린트는 시간이 빠른 순, 컴퓨터 대전은 더 어려운 컴퓨터를 빨리 이긴 순', cat: '모드', cats: ['마라톤', '40줄 스프린트', '2분 도전', '컴퓨터 대전'], cols: [['rec', '기록', 's'], ['lines', '지운 줄', 'n'], ['score', '점수', 'n']]},
    'cube-galaxy':   {how: '정복한 행성이 많은 순 → 같으면 우주선 단계가 높은 순', cols: [['planets', '정복 행성', 'n'], ['ship', '우주선 Lv', 'n']]},
    'bio-egg':       {how: '초당 수입이 많은 순 → 같으면 도감이 많은 순', cols: [['inc', '초당 수입', 'n'], ['codex', '도감', 'n']]},
    'immune-line':   {how: '클리어한 스테이지가 많은 순 → 무한 모드 최고 웨이브', cols: [['stages', '클리어', 's'], ['wave', '최고 웨이브', 's']]},
    'lab-forge':     {how: '최고 강화 단계가 높은 순 → 같으면 강화 시도가 적은 순', cols: [['lv', '최고 강화', 's'], ['tool', '실험기구', 's'], ['tries', '강화 시도', 'n']]},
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
  // 기록 보내기: entry = {who, value, text, ok, rank: {v, cat, f}}
  function submit(game, entry) {
    if (!ready()) return Promise.reject(new Error('랭킹 서버가 아직 설정되지 않았어요'));
    if (window.BioGoal && BioGoal.rankOn && !BioGoal.rankOn(game)) return Promise.reject(new Error('선생님이 이 게임의 랭킹을 꺼 두었어요'));
    var who = parseName(entry.who);
    if (!who) return Promise.reject(new Error("'20800 홍길동' 처럼 학번 5자리와 이름을 띄어 써 주세요"));
    var R = entry.rank || {};
    var base0 = {sid: who.sid, name: who.name, value: Number(R.v != null ? R.v : entry.value) || 0, text: entry.text || '', ok: !!entry.ok, t: Date.now(), dev: (navigator.userAgent || '').slice(0, 80)};
    var doc = Object.assign({}, base0, {r: 2, cat: R.cat || '', f: R.f || {}});
    var url = base() + '/rankings/' + encodeURIComponent(game) + '/scores' + key();
    cdel('top:' + game + ':'); cdel('mine:' + game + ':');
    return req('POST', url, {fields: toFields(doc)}).catch(function (e) {
      // 보안 규칙이 새 칸을 막으면, 기존 칸만 쓰고 분류·세부 기록은 text 안에 넣어 보냄
      if (!/^(400|403)/.test(e.message)) throw e;
      var d2 = Object.assign({}, base0, {text: '§' + JSON.stringify({r: 2, cat: R.cat || '', f: R.f || {}, text: entry.text || ''})});
      return req('POST', url, {fields: toFields(d2)});
    });
  }
  function norm(x) {
    if (typeof x.text === 'string' && x.text.charAt(0) === '§') { try { var j = JSON.parse(x.text.slice(1)); x.r = j.r; x.cat = j.cat; x.f = j.f; x.text = j.text; } catch (e) { } }
    x.f = x.f || {}; x.cat = x.cat || ''; return x;
  }
  function run(game, q) {
    return req('POST', base() + '/rankings/' + encodeURIComponent(game) + ':runQuery' + key(), q).then(function (rows) {
      return (rows || []).filter(function (r) { return r.document; }).map(function (r) { var x = norm(fromFields(r.document.fields)); x._id = r.document.name; return x; }).filter(function (x) { return x.r === 2; });
    });
  }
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
    var q = {structuredQuery: {from: [{collectionId: 'scores'}], orderBy: [{field: {fieldPath: 'value'}, direction: 'DESCENDING'}], limit: 600}};
    // 받은 기록 중 사람·분류마다 가장 좋은 것만 남겨 5분 동안 저장 (다시 열거나 분류를 바꿔도 서버에 묻지 않음)
    return cached('top:' + game + ':', 5 * 60e3, function () {
      return run(game, q).then(function (all) {
        if (FIX[game]) all = FIX[game](all);
        var seen = {}; return all.filter(function (x) { var k = x.sid + ' ' + x.name + '|' + x.cat; if (seen[k]) return false; seen[k] = 1; return true; })
          .map(function (x) { return {sid: x.sid, name: x.name, value: x.value, text: x.text, ok: x.ok, t: x.t, cat: x.cat, f: x.f, r: x.r}; });
      });
    }).then(function (all) {
      var cats = []; all.forEach(function (x) { if (x.cat && cats.indexOf(x.cat) < 0) cats.push(x.cat); }); cats.sort();
      var list = cat ? all.filter(function (x) { return x.cat === cat; }) : all;
      var seen = {}, out = [];
      list.forEach(function (x) { var k = x.sid + x.name; if (!seen[k]) { seen[k] = 1; out.push(x); } });
      return {list: out.slice(0, limit || 100), cats: cats};
    });
  }
  // 한 사람 기록 전체 (최근 순)
  function mine(game, who) {
    var w = parseName(who); if (!ready() || !w) return Promise.resolve([]);
    var q = {structuredQuery: {from: [{collectionId: 'scores'}], where: {fieldFilter: {field: {fieldPath: 'sid'}, op: 'EQUAL', value: {stringValue: w.sid}}}, limit: 300}};
    return cached('mine:' + game + ':' + w.sid + w.name, 3 * 60e3, function () { return run(game, q).then(function (l) { return l.filter(function (x) { return x.name === w.name; }).sort(function (a, b) { return b.t - a.t; }); }); });
  }
  // ---- 관리자: 기록 전체 보기 · 지우기 (Firestore 보안 규칙이 삭제를 허용해야 함)
  function all(game) {
    if (!ready()) return Promise.resolve([]);
    var q = {structuredQuery: {from: [{collectionId: 'scores'}], orderBy: [{field: {fieldPath: 'value'}, direction: 'DESCENDING'}], limit: 1000}};
    return run(game, q).then(function (l) { return FIX[game] ? FIX[game](l) : l; });
  }
  function remove(docName) { return req('DELETE', 'https://firestore.googleapis.com/v1/' + docName + key()); }
  function removeMany(names, onProgress) { // 5개씩 나눠 지우기
    var i = 0, done = 0, fail = 0;
    function next() {
      var chunk = names.slice(i, i + 5); i += 5;
      if (!chunk.length) return Promise.resolve({done: done, fail: fail});
      return Promise.all(chunk.map(function (n) { return remove(n).then(function () { done++; }, function () { fail++; }); })).then(function () { if (onProgress) onProgress(done + fail, names.length); return next(); });
    }
    return next();
  }
  function removeGame(game, onProgress) {
    // 같은 게임이 여러 번 쌓였을 수 있어 비워질 때까지 반복 (최대 10번)
    var total = {done: 0, fail: 0}, rounds = 0;
    function round() {
      return all(game).then(function (l) { if (!l.length || rounds++ >= 10) return total;
        return removeMany(l.map(function (x) { return x._id; }), onProgress).then(function (r) { total.done += r.done; total.fail += r.fail; if (r.fail && !r.done) return total; return round(); }); });
    }
    return round();
  }
  // 성공 기준 (선생님이 바꾼 값) — 모든 기기 공용
  function loadGoalConfig() {
    if (!ready()) return Promise.resolve(null);
    return cached('cfg', 10 * 60e3, function () { return req('GET', base() + '/config/goals' + key()).then(function (d) { return fromFields(d.fields).cfg || {}; }); }).catch(function () { return null; });
  }
  function saveGoalConfig(cfg) {
    if (!ready()) return Promise.resolve();
    cput('cfg', cfg || {});
    return req('PATCH', base() + '/config/goals' + key(), {fields: toFields({cfg: cfg || {}, t: Date.now()})});
  }
  // 토너먼트(tour.js)가 같은 저장소를 쓰도록 기본 도구를 내보냄
  var raw = {req: req, base: base, key: key, toFields: toFields, fromFields: fromFields, norm: norm, cached: cached, cdel: cdel};
  window.BioRank = {raw: raw, errMsg: errMsg, SPEC: SPEC, fmtCol: fmtCol, korNum: korNum, ready: ready, submit: submit, top: top, mine: mine, parseName: parseName, loadGoalConfig: loadGoalConfig, saveGoalConfig: saveGoalConfig, all: all, remove: remove, removeMany: removeMany, removeGame: removeGame};
  // 시작할 때 공용 성공 기준을 받아 적용
  if (ready()) loadGoalConfig().then(function (cfg) { if (cfg && window.BioGoal) BioGoal.setConfig(cfg); if (window.onBioGoalCfg) window.onBioGoalCfg(); });
})();
