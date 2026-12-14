/* BIO ARCADE 토너먼트 (게임별 · 4시간마다)
 *   ▸ 하루를 4시간 회차로 나눔 (0·4·8·12·16·20시). 관리자 모드에서 켠 게임마다 회차가 열리면 토너먼트 표시가 뜸
 *   ▸ 누군가 처음 [참여하기]를 누른 때 + 15분 = 시작. 그때까지 다른 사람도 참여할 수 있음
 *   ▸ 시작 때 참가자가 1명뿐이면 취소. 2명 이상이면 20분 동안 게임에서 낸 최고 기록으로 순위
 *   ▸ 저장: 랭킹과 같은 Firestore (rankings/tour-{게임}-{회차}/scores) — 참가(cat 'join') · 기록(cat 'res')
 *   ▸ 알림: 사용자가 켜면 4시간마다 '토너먼트가 열렸어요' 알림 (앱이 열려 있을 때 확실 · 설치 앱은 브라우저가 허락하면 닫혀 있어도)
 */
(function () {
  'use strict';
  if (window.BioTour) return;
  var H = 3600e3, SLOT = 4 * H, LEAD = 15 * 60e3, PLAY = 20 * 60e3, LAST_CALL = 35 * 60e3;
  var DEFAULT_ON = {'bio-kart': 1};
  // 기록을 바로 비교하기 어려운 게임은 회차마다 맵을 하나로 정함
  var FIX = {
    'bio-kart': {label: '맵', list: [['cytosol', '세포질 시티 서킷'], ['vascular', '대동맥 하이웨이'], ['garden', '엽록체 정원 점프'], ['neuron', '뉴런 사이버 루프'],
      ['immune', '면역 전투 아레나'], ['helix', '이중나선 스카이 타워'], ['canyon', '골수 협곡 동굴'], ['mega', '올스타 메가 서킷'], ['ribosome', '리보솜 지그재그 공장'],
      ['nephron', '네프론 대협곡'], ['marrow', '골수 나선 동굴'], ['alveoli', '폐포 오벌 스피드웨이'], ['cardiac', '심장 박동 코스터'], ['gastric', '위산 협곡 점프'],
      ['cortex', '대뇌 피질 미로'], ['capsid', '캡시드 우주 정거장']]}
  };
  var offset = 0, synced = false;           // 서버 시각 - 이 기기 시각
  function now() { return Date.now() + offset; }
  function slotStart(t) { var d = new Date(t); d.setMinutes(0, 0, 0); d.setHours(d.getHours() - d.getHours() % 4); return d.getTime(); }
  function p2(n) { return (n < 10 ? '0' : '') + n; }
  function slotKey(s) { var d = new Date(s); return d.getFullYear() + p2(d.getMonth() + 1) + p2(d.getDate()) + '-' + p2(d.getHours()); }
  function slotLabel(s) { var d = new Date(s), e = new Date(s + SLOT); return p2(d.getHours()) + ':00~' + p2(e.getHours() === 0 ? 24 : e.getHours()) + ':00'; }
  function fixOf(game, s) { var f = FIX[game]; if (!f) return null; var i = Math.floor(s / SLOT) % f.list.length; return {label: f.label, id: f.list[i][0], name: f.list[i][1]}; }
  function ready() { return !!(window.BioRank && BioRank.ready() && BioRank.raw); }
  function cfg() { try { return (window.BioGoal && BioGoal.config()) || {}; } catch (e) { return {}; } }
  function games() { var c = cfg(), m = c._tour || DEFAULT_ON, out = []; for (var k in m) if (m[k]) out.push(k); return out; }
  function coll(game, s) { return 'tour-' + game + '-' + slotKey(s); }
  function getJ(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function setJ(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  // ---------- 읽기
  function fetchSlot(game, s) {
    var R = BioRank.raw;
    var q = {structuredQuery: {from: [{collectionId: 'scores'}], limit: 400}};
    var t0 = Date.now(), past = s + SLOT + 10 * 60e3 < now();
    // 지난 회차는 바뀌지 않으니 오래 저장 · 지금 회차는 45초 동안만 다시 씀 (Firestore 읽기 아끼기)
    var get = function () { return R.req('POST', R.base() + '/rankings/' + encodeURIComponent(coll(game, s)) + ':runQuery' + R.key(), q).then(function (rows) {
      rows = rows || [];
      if (!synced && rows[0] && rows[0].readTime) { var st = Date.parse(rows[0].readTime); if (isFinite(st)) { offset = st - (t0 + Date.now()) / 2; synced = true; } }
      return rows.filter(function (r) { return r.document; }).map(function (r) { var x = R.norm(R.fromFields(r.document.fields)); x._id = r.document.name; return x; });
    }); };
    return R.cached ? R.cached('tour:' + coll(game, s), past ? 7 * 24 * H : 45e3, get) : get();
  }
  function build(game, s, docs) {
    var joins = [], seen = {}, res = {};
    docs.filter(function (d) { return d.cat === 'join'; }).sort(function (a, b) { return a.t - b.t; }).forEach(function (d) {
      var k = d.sid + ' ' + d.name; if (seen[k]) return; seen[k] = 1; joins.push({sid: d.sid, name: d.name, t: d.t});
    });
    var first = joins.length ? joins[0].t : 0, start = first ? first + LEAD : 0, end = start ? start + PLAY : 0;
    var fx = fixOf(game, s);
    // 시작 전에 참가한 사람만 (시작 뒤 참가 기록은 무시)
    joins = joins.filter(function (j) { return !start || j.t <= start + 5000; });
    var ok = {}; joins.forEach(function (j) { ok[j.sid + ' ' + j.name] = 1; });
    docs.forEach(function (d) {
      if (d.cat !== 'res' || !start) return;
      var k = d.sid + ' ' + d.name; if (!ok[k]) return;
      if (d.t < start - 5000 || d.t > end + 120000) return;
      if (fx && d.f && d.f.fix && d.f.fix !== fx.id) return;
      if (!res[k] || d.value > res[k].value) res[k] = d;
    });
    var results = Object.keys(res).map(function (k) { return res[k]; }).sort(function (a, b) { return b.value - a.value; });
    var t = now(), phase;
    if (!first) phase = t < s + SLOT - LAST_CALL ? 'open' : 'closed';
    else if (t < start) phase = 'reg';
    else if (joins.length < 2) phase = 'cancel';
    else if (t < end) phase = 'live';
    else phase = 'done';
    return {game: game, slot: s, key: slotKey(s), label: slotLabel(s), fix: fx, joins: joins, first: first, start: start, end: end, phase: phase, results: results};
  }
  function state(game, s) {
    s = s == null ? slotStart(now()) : s;
    if (!ready()) return Promise.reject(new Error('랭킹 서버가 설정되지 않았어요'));
    return fetchSlot(game, s).then(function (docs) { return build(game, s, docs); });
  }
  // 지난 회차들 (최근 n개, 지금 회차 포함)
  function history(game, n) {
    var s0 = slotStart(now()), list = [];
    for (var i = 0; i < (n || 6); i++) list.push(s0 - i * SLOT);
    return Promise.all(list.map(function (s) { return state(game, s).catch(function () { return null; }); }));
  }

  // ---------- 쓰기
  function post(game, s, doc) {
    var R = BioRank.raw, url = R.base() + '/rankings/' + encodeURIComponent(coll(game, s)) + '/scores' + R.key();
    var base0 = {sid: doc.sid, name: doc.name, value: doc.value || 0, text: doc.text || '', ok: false, t: Math.round(now()), dev: (navigator.userAgent || '').slice(0, 60)};
    var full = Object.assign({}, base0, {r: 2, cat: doc.cat, f: doc.f || {}});
    if (R.cdel) R.cdel('tour:' + coll(game, s));
    return R.req('POST', url, {fields: R.toFields(full)}).catch(function (e) {
      if (!/^(400|403)/.test(e.message)) throw e;   // 보안 규칙이 새 칸을 막으면 text 안에 넣어 보냄 (rank.js 와 같은 방식)
      var d2 = Object.assign({}, base0, {text: '§' + JSON.stringify({r: 2, cat: doc.cat, f: doc.f || {}, text: doc.text || ''})});
      return R.req('POST', url, {fields: R.toFields(d2)});
    });
  }
  function join(game, who) {
    var w = BioRank.parseName(who);
    if (!w) return Promise.reject(new Error("'20800 홍길동' 처럼 학번 5자리와 이름을 띄어 써 주세요"));
    return state(game).then(function (st) {
      if (st.phase !== 'open' && st.phase !== 'reg') throw new Error(st.phase === 'closed' ? '이번 회차는 참가 신청이 끝났어요. 다음 회차를 기다려 주세요' : '이미 시작했거나 끝난 토너먼트예요');
      var mine = st.joins.some(function (j) { return j.sid === w.sid && j.name === w.name; });
      var p = mine ? Promise.resolve() : post(game, st.slot, {sid: w.sid, name: w.name, cat: 'join', text: '참가'});
      return p.then(function () { return state(game, st.slot); });
    }).then(function (st) {
      try { localStorage.setItem('bioRankWho', who); } catch (e) {}
      remember(st, who);
      return st;
    });
  }
  // 내가 참가한 토너먼트 (게임 페이지에서 바로 읽을 수 있게 저장)
  function remember(st, who) {
    var all = (getJ('bioTourMine') || []).filter(function (m) { return m.end > now() - H && !(m.game === st.game && m.key === st.key); });
    all.push({game: st.game, key: st.key, slot: st.slot, who: who, start: st.start, end: st.end, fix: st.fix ? st.fix.id : '', fixName: st.fix ? st.fix.name : ''});
    setJ('bioTourMine', all);
    schedule();
  }
  function mine(game) {
    var t = now(), all = getJ('bioTourMine') || [];
    for (var i = 0; i < all.length; i++) if (all[i].game === game && t < all[i].end + 120000) return all[i];
    return null;
  }
  // 게임이 끝났을 때 (goal.js 가 부름): 참가 중이고 진행 중이면 기록을 보냄 → Promise<{ok, msg}>
  function onResult(game, value, o) {
    var m = mine(game); if (!m || !ready()) return Promise.resolve(null);
    var t = now();
    if (t < m.start) return Promise.resolve({ok: false, msg: '토너먼트는 ' + clock(m.start) + '에 시작해요 (이번 판은 연습)'});
    o = o || {};
    var R = o.rank || {};
    if (o.rank === false) return Promise.resolve(null);
    var v = Number(R.v != null ? R.v : value) || 0;
    if (m.fix && R.cat && String(R.cat).indexOf(m.fixName) !== 0) return Promise.resolve({ok: false, msg: '토너먼트 ' + (FIX[game] ? FIX[game].label : '') + '은 [' + m.fixName + ']이에요'});
    var w = BioRank.parseName(m.who); if (!w) return Promise.resolve(null);
    return state(game, m.slot).then(function (st) {
      if (st.phase === 'cancel') return {ok: false, msg: '참가자가 1명뿐이라 토너먼트가 취소됐어요'};
      if (st.phase !== 'live') return {ok: false, msg: st.phase === 'done' ? '토너먼트가 이미 끝났어요' : '토너먼트가 아직 시작하지 않았어요'};
      return post(game, st.slot, {sid: w.sid, name: w.name, cat: 'res', value: v, text: String(o.text || '').replace(/<[^>]*>/g, '').slice(0, 120), f: Object.assign({}, R.f || {}, {fix: m.fix || ''})})
        .then(function () { return {ok: true, msg: '🏆 토너먼트 기록을 보냈어요'}; });
    }).catch(function (e) { return {ok: false, msg: '토너먼트 기록을 보내지 못했어요: ' + (e && e.message || e)}; });
  }
  function clock(t) { var d = new Date(t); return p2(d.getHours()) + ':' + p2(d.getMinutes()); }
  function left(ms) { ms = Math.max(0, ms); var m = Math.floor(ms / 60000), s = Math.floor(ms / 1000) % 60; return m + ':' + p2(s); }

  // ---------- 알림
  //  켜기: 권한 받기 → 열려 있는 동안 다음 회차 시작에 알림 · 설치 앱은 주기적 백그라운드 동기화도 신청 (브라우저가 허락할 때)
  var NKEY = 'bioTourNotify';
  function notifyOn() { try { return localStorage.getItem(NKEY) === '1'; } catch (e) { return false; } }
  function support() {
    var s = {notif: 'Notification' in window, sw: 'serviceWorker' in navigator, periodic: false, standalone: false, ios: /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)};
    try { s.standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch (e) {}
    try { s.periodic = 'ServiceWorkerRegistration' in window && 'periodicSync' in ServiceWorkerRegistration.prototype; } catch (e) {}
    return s;
  }
  function swCfg(on) {   // 서비스 워커가 읽을 수 있게 캐시에 설정 저장 (localStorage 는 서비스 워커에서 못 읽음)
    if (!('caches' in window)) return Promise.resolve();
    return caches.open('bio-tour-cfg').then(function (c) { return c.match('cfg').then(function (r) { return r ? r.json() : {}; }).then(function (old) {
      return c.put('cfg', new Response(JSON.stringify({on: !!on, last: old.last || slotStart(Date.now()), games: games()}), {headers: {'Content-Type': 'application/json'}}));
    }); }).catch(function () {});
  }
  function setNotify(on) {
    if (!on) {
      try { localStorage.setItem(NKEY, '0'); } catch (e) {}
      swCfg(false);
      if (navigator.serviceWorker) navigator.serviceWorker.ready.then(function (r) { if (r.periodicSync) r.periodicSync.unregister('bio-tour').catch(function () {}); }).catch(function () {});
      schedule();
      return Promise.resolve({on: false});
    }
    if (!('Notification' in window)) return Promise.reject(new Error('이 브라우저는 알림을 지원하지 않아요' + (support().ios ? ' (아이폰·아이패드는 홈 화면에 설치한 앱에서만 알림을 받을 수 있어요)' : '')));
    return Promise.resolve(Notification.permission === 'granted' ? 'granted' : Notification.requestPermission()).then(function (p) {
      if (p !== 'granted') throw new Error('알림이 허용되지 않았어요. 브라우저 설정에서 이 사이트의 알림을 허용해 주세요');
      try { localStorage.setItem(NKEY, '1'); } catch (e) {}
      swCfg(true);
      var periodic = false;
      var reg = navigator.serviceWorker ? navigator.serviceWorker.ready : Promise.reject();
      return reg.then(function (r) {
        if (!r.periodicSync) return;
        return navigator.permissions.query({name: 'periodic-background-sync'}).then(function (st) {
          if (st.state !== 'granted') return;
          return r.periodicSync.register('bio-tour', {minInterval: SLOT}).then(function () { periodic = true; });
        }).catch(function () {});
      }).catch(function () {}).then(function () { schedule(); return {on: true, periodic: periodic}; });
    });
  }
  function show(title, body, tag, url) {
    if (!notifyOn() || !('Notification' in window) || Notification.permission !== 'granted') return;
    var opt = {body: body, tag: tag || 'bio-tour', icon: rootUrl() + 'icons/icon-v2-192.png', badge: rootUrl() + 'icons/icon-v2-192.png', data: {url: url || rootUrl() + '?tour=1'}};
    if (navigator.serviceWorker && navigator.serviceWorker.controller) navigator.serviceWorker.ready.then(function (r) { r.showNotification(title, opt); }).catch(function () {});
    else try { new Notification(title, opt); } catch (e) {}
  }
  function rootUrl() { var s = document.querySelector('script[src$="tour.js"]'); return s ? new URL('./', s.src).href : new URL('./', location.href).href; }
  var timers = [];
  function schedule() {
    timers.forEach(clearTimeout); timers = [];
    var t = now();
    // 다음 회차 시작 알림
    if (notifyOn()) {
      var nx = slotStart(t) + SLOT;
      if (nx - t < 2147483000) timers.push(setTimeout(function () {
        show('🏆 토너먼트가 열렸어요', slotLabel(nx) + ' 회차 · 먼저 참여하면 15분 뒤 시작해요', 'bio-tour-' + slotKey(nx));
        swCfg(true); schedule();
      }, nx - t + 3000));
    }
    // 내가 참가한 토너먼트 시작·끝 알림
    (getJ('bioTourMine') || []).forEach(function (m) {
      if (m.start > t && m.start - t < 2147483000) timers.push(setTimeout(function () {
        show('🏁 토너먼트 시작!', (NAME[m.game] || m.game) + ' · 지금부터 20분 동안 최고 기록으로 겨뤄요' + (m.fixName ? ' (' + m.fixName + ')' : ''), 'bio-tour-start');
        if (window.onBioTour) window.onBioTour('start', m);
      }, m.start - t + 1500));
      if (m.end > t && m.end - t < 2147483000) timers.push(setTimeout(function () {
        show('🏆 토너먼트 끝!', (NAME[m.game] || m.game) + ' 순위를 확인해 보세요', 'bio-tour-end');
        if (window.onBioTour) window.onBioTour('end', m);
      }, m.end - t + 2000));
    });
  }
  var NAME = {};
  function setNames(o) { NAME = o || {}; }
  if (notifyOn()) swCfg(true);
  schedule();

  window.BioTour = {SLOT: SLOT, LEAD: LEAD, PLAY: PLAY, FIX: FIX, now: now, slotStart: slotStart, slotKey: slotKey, slotLabel: slotLabel, fixOf: fixOf,
    games: games, ready: ready, state: state, history: history, join: join, mine: mine, onResult: onResult,
    clock: clock, left: left, notifyOn: notifyOn, setNotify: setNotify, support: support, setNames: setNames, schedule: schedule, DEFAULT_ON: DEFAULT_ON};
})();
