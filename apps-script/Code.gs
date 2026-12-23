/* BIO ARCADE 랭킹 서버 (구글 시트 + 앱스크립트 웹 앱)
 *   시트 3장을 자동으로 만들어 씀
 *     scores : 게임 랭킹 기록 (한 판 = 한 줄)
 *     tour   : 토너먼트 참가·기록 (회차 key 별)
 *     config : 관리자 설정 (성공 기준·랭킹/사은품/토너먼트 게임) — A2 칸에 JSON
 *     phones : 랭킹 등록 때 받은 전화번호 (관리자·매니저 비밀번호로만 읽을 수 있음, 랭킹 화면에는 안 나감)
 *   관리자 비밀번호: [프로젝트 설정 → 스크립트 속성]에 ADMIN_PW 를 넣으면 그 값, 없으면 1211
 *   매니저 비밀번호: 스크립트 속성 MANAGER_PW, 없으면 7890 (랭킹·전화번호·사은품 대상 보기만 가능)
 *   배포: [배포 → 새 배포 → 웹 앱] 실행 사용자 '나', 액세스 '모든 사용자' → 나온 주소(…/exec)를 rank.js 의 SHEET.url 에
 */
var COLS = {
  scores: ['id', 'game', 'sid', 'name', 'value', 'text', 'ok', 't', 'cat', 'f', 'dev'],
  tour:   ['id', 'key', 'sid', 'name', 'cat', 'value', 'text', 't', 'f', 'dev'],
  config: ['cfg', 't'],
  phones: ['id', 'rid', 'game', 'sid', 'name', 'phone', 't']
};
// 순위 기준이 value 하나로 정해지지 않는 게임은 사람별로 줄이지 않고 그대로 보냄
var RAW = {'bio-pyramid': 1};

function doGet(e) { return run_(e && e.parameter || {}); }
function doPost(e) {
  var b = {};
  try { b = JSON.parse(e.postData.contents); } catch (err) {}
  return run_(b);
}
function run_(p) {
  var res;
  try { res = {ok: true, data: handle_(p)}; }
  catch (err) { res = {ok: false, error: String(err && err.message || err)}; }
  res.now = Date.now();
  return ContentService.createTextOutput(JSON.stringify(res)).setMimeType(ContentService.MimeType.JSON);
}

function handle_(p) {
  switch (p.a) {
    case 'top':     return top_(game_(p.game));
    case 'mine':    var g = game_(p.game); return mine_(g, fsid_(g, p.sid), fname_(g, p.name));
    case 'add':     return add_(p);
    case 'cfg':     return cfg_();
    case 'tour':    return tour_(String(p.keys || '').split(',').filter(Boolean).slice(0, 12).map(key_));
    case 'tadd':    return tadd_(p);
    case 'auth':    var ro = role_(p.pw); return {ok: ro === 'admin', role: ro};
    // 매니저·관리자 (전화번호·사은품 대상 보기)
    case 'mtop':    staff_(p.pw); return withPhone_(list_('scores').filter(function (r) { return r.game === game_(p.game); }).sort(byValue_).slice(0, 3000));
    case 'gifts':   staff_(p.pw); return gifts_();
    case 'phones':  staff_(p.pw); return phoneList_();
    case 'delphones': auth_(p.pw); return delPhones_();
    // 관리자
    case 'all':     auth_(p.pw); return list_('scores').filter(function (r) { return r.game === game_(p.game); }).sort(byValue_).slice(0, 3000);
    case 'del':     auth_(p.pw); return del_(function (r) { return (p.ids || []).indexOf(r.id) >= 0; });
    case 'delgame': auth_(p.pw); var g = game_(p.game); return del_(function (r) { return r.game === g; });
    case 'setcfg':  auth_(p.pw); return setCfg_(p.cfg);
  }
  throw new Error('알 수 없는 요청');
}

// ---------- 시트 읽고 쓰기
function sheet_(name) {
  var ss = SpreadsheetApp.getActive(), s = ss.getSheetByName(name);
  if (!s) { s = ss.insertSheet(name); s.appendRow(COLS[name]); s.setFrozenRows(1); }
  return s;
}
function list_(name) {
  var s = sheet_(name), n = s.getLastRow(), H = COLS[name];
  if (n < 2) return [];
  return s.getRange(2, 1, n - 1, H.length).getValues().map(function (r, i) {
    var o = {_row: i + 2};
    H.forEach(function (h, j) { o[h] = r[j]; });
    o.sid = String(o.sid == null ? '' : o.sid); o.name = String(o.name || ''); o.cat = String(o.cat || ''); o.text = String(o.text || '');
    o.value = Number(o.value) || 0; o.t = Number(o.t) || 0; o.ok = o.ok === true || o.ok === 'TRUE';
    try { o.f = o.f ? JSON.parse(o.f) : {}; } catch (e) { o.f = {}; }
    return o;
  });
}
function txt_(v) { return "'" + String(v == null ? '' : v); }   // 글자 그대로 저장 (수식·숫자로 바뀌지 않게)
function append_(name, o) {
  var lock = LockService.getScriptLock(); lock.waitLock(25000);
  try { sheet_(name).appendRow(COLS[name].map(function (h) { return o[h]; })); }
  finally { lock.releaseLock(); }
}
function clean_(r) { delete r._row; delete r.dev; return r; }
function byValue_(a, b) { return b.value - a.value; }

// ---------- 확인
function game_(g) { g = String(g || ''); if (!/^[a-z0-9-]{2,30}$/.test(g)) throw new Error('게임 이름이 이상해요'); return g; }
function key_(k) { k = String(k || ''); if (!/^tour-[a-z0-9-]{2,30}-\d{8}-\d{2}$/.test(k)) throw new Error('토너먼트 회차가 이상해요'); return k; }
function sid_(s) { s = String(s || ''); if (s === '선생님') s = '00000'; if (!/^\d{5}$/.test(s)) throw new Error("학번은 숫자 5자리예요 (선생님은 '선생님')"); return s; }
// 이름: 한글 2~10자 또는 영어 이름(대문자, 띄어쓰기·- . ' 허용) — rank.js의 normName/validName과 같음
function name_(s) { s = String(s || '').trim().replace(/\s+/g, ' '); s = /[A-Za-z]/.test(s) ? s.toUpperCase() : s.replace(/\s/g, '');
  if (!/^[가-힣]{2,10}$/.test(s) && !/^[A-Z][A-Z .'-]{1,29}$/.test(s)) throw new Error('이름은 한글 2~10자 또는 영어 이름이에요'); return s; }
// 러브랩만 학번·이름 자유 (학번 1~10자, 이름 1~12자, 명단 검사 안 함)
var FREE_ = {'love-lab': 1};
function fsid_(game, s) { if (!FREE_[game]) return sid_(s); s = String(s || ''); if (!/^\S{1,10}$/.test(s)) throw new Error('학번은 1~10자예요'); return s; }
function fname_(game, s) { if (!FREE_[game]) return name_(s); s = String(s || '').trim(); if (!/^[^<>]{1,12}$/.test(s)) throw new Error('이름은 1~12자예요'); return s; }
function num_(v) { v = Number(v); if (!isFinite(v)) throw new Error('기록 숫자가 이상해요'); return v; }
function f_(f) { var s = JSON.stringify(f && typeof f === 'object' ? f : {}); if (s.length > 1500) throw new Error('세부 기록이 너무 길어요'); return s; }
// 비밀번호를 계속 틀리면(10분에 30번) 잠시 막음 — 짧은 숫자 비밀번호를 하나씩 넣어 보는 것을 막기 위해
function tries_(bad) {
  var C = CacheService.getScriptCache(), n = Number(C.get('pwbad') || 0);
  if (n >= 30) throw new Error('비밀번호를 너무 많이 틀렸어요. 10분 뒤에 다시 해 주세요');
  if (bad) C.put('pwbad', String(n + 1), 600);
}
function role_(pw) {
  pw = String(pw || ''); if (!pw) return '';
  tries_(false);
  var P = PropertiesService.getScriptProperties();
  if (pw === (P.getProperty('ADMIN_PW') || '1211')) return 'admin';
  if (pw === (P.getProperty('MANAGER_PW') || '7890')) return 'manager';
  tries_(true); return '';
}
function pwOk_(pw) { return role_(pw) === 'admin'; }
function auth_(pw) { if (!pwOk_(pw)) throw new Error('관리자 비밀번호가 맞지 않아요'); }
function staff_(pw) { if (!role_(pw)) throw new Error('매니저 비밀번호가 맞지 않아요'); }

// ---------- 랭킹
function top_(game) {
  var C = CacheService.getScriptCache(), ck = 'top:' + game, hit = C.get(ck);
  if (hit) return JSON.parse(hit);
  var all = list_('scores').filter(function (r) { return r.game === game; }).sort(byValue_), out;
  if (RAW[game]) out = all.slice(0, 600);
  else { var seen = {}; out = all.filter(function (r) { var k = r.sid + ' ' + r.name + '|' + r.cat; if (seen[k]) return false; seen[k] = 1; return true; }).slice(0, 1500); }
  out = out.map(clean_);
  var js = JSON.stringify(out);
  if (js.length < 95000) C.put(ck, js, 60);
  return out;
}
function mine_(game, sid, name) {
  return list_('scores').filter(function (r) { return r.game === game && r.sid === sid && r.name === name; })
    .sort(function (a, b) { return b.t - a.t; }).slice(0, 300).map(clean_);
}
function add_(p) {
  var d = p.doc || {}, game = game_(p.game);
  var sid = fsid_(game, d.sid), name = fname_(game, d.name);
  if (!FREE_[game]) rosterCheck_(sid, name);
  var o = {id: Utilities.getUuid(), game: game, sid: txt_(sid), name: txt_(name), value: num_(d.value),
    text: txt_(String(d.text || '').slice(0, 200)), ok: !!d.ok, t: Date.now(), cat: txt_(String(d.cat || '').slice(0, 40)), f: txt_(f_(d.f)), dev: txt_(String(d.dev || '').slice(0, 80))};
  // 전화번호: 관리자가 켠 경우에만 받음 (학생은 꼭 적어야 하고, 선생님은 적지 않아도 됨)
  var ph = phone_(d.phone), pon = !!cfg_()._phone;
  if (pon && !ph && sid !== '00000') throw new Error('전화번호를 적어 주세요 (사은품 연락용)');
  append_('scores', o);
  if (pon && ph) append_('phones', {id: Utilities.getUuid(), rid: o.id, game: game, sid: txt_(sid), name: txt_(name), phone: txt_(ph), t: o.t});
  CacheService.getScriptCache().remove('top:' + game);
  return {id: o.id, t: o.t, ph: pon && ph ? 1 : 0, pon: pon ? 1 : 0};
}
// 휴대전화 번호: 숫자만 남겨 010-1234-5678 꼴로. 비어 있으면 ''
function phone_(v) {
  var d = String(v == null ? '' : v).replace(/\D/g, ''); if (!d) return '';
  if (!/^01[016789]\d{7,8}$/.test(d)) throw new Error('전화번호는 010-1234-5678 처럼 휴대전화 번호로 적어 주세요');
  return d.slice(0, 3) + '-' + d.slice(3, d.length - 4) + '-' + d.slice(-4);
}
// ---------- 전화번호 (관리자·매니저만)
function phoneRows_() {
  var s = sheet_('phones'), n = s.getLastRow(), H = COLS.phones;
  if (n < 2) return [];
  return s.getRange(2, 1, n - 1, H.length).getValues().map(function (r, i) {
    var o = {_row: i + 2}; H.forEach(function (h, j) { o[h] = String(r[j] == null ? '' : r[j]); }); o.t = Number(o.t) || 0; return o;
  });
}
// 기록마다 그 기록과 함께 받은 번호, 없으면 같은 사람의 가장 최근 번호
function withPhone_(rows) {
  var byRid = {}, byWho = {};
  phoneRows_().forEach(function (p) { byRid[p.rid] = p.phone; var k = p.sid + ' ' + p.name; if (!byWho[k] || byWho[k].t < p.t) byWho[k] = p; });
  return rows.map(function (r) { r = clean_(r); var w = byWho[r.sid + ' ' + r.name]; r.phone = byRid[r.id] || (w ? w.phone : ''); return r; });
}
// 사은품 대상: 사은품을 켠 게임에서 목표를 달성하고 랭킹에 보낸 기록 (사람·게임마다 가장 먼저 달성한 기록)
function gifts_() {
  var g = cfg_()._gift || {}, seen = {};
  var rows = list_('scores').filter(function (r) { return r.ok && g[r.game]; }).sort(function (a, b) { return a.t - b.t; })
    .filter(function (r) { var k = r.game + '|' + r.sid + ' ' + r.name; if (seen[k]) return false; seen[k] = 1; return true; });
  return withPhone_(rows).sort(function (a, b) { return b.t - a.t; }).slice(0, 3000);
}
// 사람별 최근 번호 목록
function phoneList_() {
  var m = {};
  phoneRows_().forEach(function (p) { var k = p.sid + ' ' + p.name; if (!m[k]) m[k] = {sid: p.sid, name: p.name, phone: p.phone, t: p.t, n: 0, games: {}}; var o = m[k]; o.n++; o.games[p.game] = 1; if (p.t >= o.t) { o.t = p.t; o.phone = p.phone; } });
  return Object.keys(m).map(function (k) { var o = m[k]; o.games = Object.keys(o.games); return o; }).sort(function (a, b) { return b.t - a.t; });
}
function delPhones_() {
  var lock = LockService.getScriptLock(); lock.waitLock(25000);
  try { var s = sheet_('phones'), n = s.getLastRow(); if (n >= 2) { if (n < s.getMaxRows()) s.deleteRows(2, n - 1); else s.getRange(2, 1, n - 1, COLS.phones.length).clearContent(); } return {done: Math.max(0, n - 1)}; }
  finally { lock.releaseLock(); }
}
function del_(match) {
  var lock = LockService.getScriptLock(); lock.waitLock(25000);
  try {
    var s = sheet_('scores'), rows = list_('scores').filter(match), games = {};
    rows.sort(function (a, b) { return b._row - a._row; }).forEach(function (r) { s.deleteRow(r._row); games[r.game] = 1; });
    var ids = {}; rows.forEach(function (r) { ids[r.id] = 1; });
    if (rows.length) { var ps = sheet_('phones'); phoneRows_().filter(function (p) { return ids[p.rid]; }).sort(function (a, b) { return b._row - a._row; }).forEach(function (p) { ps.deleteRow(p._row); }); }
    Object.keys(games).forEach(function (g) { CacheService.getScriptCache().remove('top:' + g); });
    return {done: rows.length, fail: 0};
  } finally { lock.releaseLock(); }
}

// ---------- 관리자 설정
// 학생 명단: 관리자 모드에서 엑셀로 올린 명단(cfg._roster)에 있는 학번·이름만 기록 가능
//  명단은 '소금|학번 이름'의 SHA-256 앞 10글자만 저장 (이름 그대로는 저장하지 않음)
function rosterCheck_(sid, name) {
  var r = cfg_()._roster; if (!r || !r.h) return;
  var t = (sid === '00000' || sid === '선생님'), ks = t ? ['00000', '선생님'] : [sid];   // 선생님은 '00000'으로 저장
  for (var q = 0; q < ks.length; q++) {
    var b = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(r.s || '') + '|' + ks[q] + ' ' + name, Utilities.Charset.UTF_8), hex = '';
    for (var i = 0; i < 5; i++) { var v = (b[i] + 256) % 256; hex += (v < 16 ? '0' : '') + v.toString(16); }
    for (var j = 0; j < r.h.length; j += 10) if (r.h.substr(j, 10) === hex) return;
  }
  throw new Error('학생 명단에 없는 이름이에요. 선생님이 올린 명단과 똑같이 학번과 이름을 적어 주세요');
}
function cfg_() {
  var C = CacheService.getScriptCache(), hit = C.get('cfg');
  if (hit) return JSON.parse(hit);
  var s = sheet_('config'), v = s.getLastRow() >= 2 ? s.getRange(2, 1).getValue() : '';
  var cfg = {}; try { cfg = v ? JSON.parse(v) : {}; } catch (e) {}
  C.put('cfg', JSON.stringify(cfg), 120);
  return cfg;
}
function setCfg_(cfg) {
  var js = JSON.stringify(cfg && typeof cfg === 'object' ? cfg : {});
  if (js.length > 40000) throw new Error('설정이 너무 커요');
  var lock = LockService.getScriptLock(); lock.waitLock(25000);
  try { sheet_('config').getRange(2, 1, 1, 2).setValues([[txt_(js), Date.now()]]); }
  finally { lock.releaseLock(); }
  CacheService.getScriptCache().put('cfg', js, 120);
  return {ok: true};
}

// ---------- 토너먼트
function tour_(keys) {
  var want = {}, out = {};
  keys.forEach(function (k) { want[k] = 1; out[k] = []; });
  if (!keys.length) return out;
  list_('tour').forEach(function (r) { if (want[r.key]) out[r.key].push(clean_(r)); });
  return out;
}
function tadd_(p) {
  var d = p.doc || {}, key = key_(p.key), cat = String(d.cat || '');
  if (cat !== 'join' && cat !== 'res') throw new Error('토너먼트 기록 종류가 이상해요');
  rosterCheck_(sid_(d.sid), name_(d.name));
  var o = {id: Utilities.getUuid(), key: key, sid: txt_(sid_(d.sid)), name: txt_(name_(d.name)), cat: cat, value: num_(d.value || 0),
    text: txt_(String(d.text || '').slice(0, 120)), t: Date.now(), f: txt_(f_(d.f)), dev: txt_(String(d.dev || '').slice(0, 80))};
  append_('tour', o);
  return {id: o.id, t: o.t};
}
