'use strict';
/* ===================== 온라인 (PeerJS P2P · 방장 권한) =====================
   - 방장 = 서버 역할 (모든 피해 판정 · 봇 · 점수). 게스트는 자기 위치와 사격 결과를 보낸다.
   - 같은 브라우저의 다른 탭끼리는 BroadcastChannel로 바로 연결 (테스트용).
   - 신호 서버 바꾸기: ?peerhost=localhost&peerport=9000&peerpath=/myapp */
const NET = (() => {
  const VER = 3, PREFIX = 'biostrike-v3-', MAXP = 8, QUICK = ['QA1', 'QA2', 'QA3', 'QA4', 'QA5', 'QA6'];
  const myId = 'p' + Math.random().toString(36).slice(2, 10);
  let peer = null, bc = null, hostConn = null, hbTimer = null;
  const conns = new Map();
  const st = { active: false, role: null, code: '', busy: false, transport: null, mode: 'ffa', map: 'seoul', bots: true, players: {}, inGame: false, lastHost: 0, joinWait: null };

  let peerLoad = null;
  function loadPeerJS(){
    if (window.Peer) return Promise.resolve(window.Peer);
    if (peerLoad) return peerLoad;
    peerLoad = new Promise((res, rej) => {
      const sc = document.createElement('script'); sc.src = '../vendor/peerjs.min.js'; sc.async = true;
      sc.onload = () => window.Peer ? res(window.Peer) : rej(err('load'));
      sc.onerror = () => { peerLoad = null; sc.remove(); rej(err('load')); };
      document.head.appendChild(sc);
    });
    return peerLoad;
  }
  function err(c){ const e = new Error(c); e.code = c; return e; }
  function peerOpts(){
    const q = new URLSearchParams(location.search);
    const o = { debug: 0, config: { iceServers: [
      { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] },
      { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' } ] } };
    if (q.get('peerhost')){ o.host = q.get('peerhost'); o.port = +(q.get('peerport') || (location.protocol === 'https:' ? 443 : 80)); o.path = q.get('peerpath') || '/'; o.secure = o.port === 443; }
    return o;
  }
  function openPeer(id){
    return loadPeerJS().then(Peer => new Promise((res, rej) => {
      let p; try { p = id ? new Peer(id, peerOpts()) : new Peer(peerOpts()); } catch(e){ rej(err('webrtc')); return; }
      let done = false;
      const fin = e => { if (done) return; done = true; clearTimeout(to); p.off('open', ok); p.off('error', bad); if (e){ try { p.destroy(); } catch(_){} rej(e); } else res(p); };
      const ok = () => fin(null);
      const bad = e => fin(err(e && e.type === 'unavailable-id' ? 'taken' : e && e.type === 'browser-incompatible' ? 'webrtc' : 'server'));
      const to = setTimeout(() => fin(err('server')), (window.BioRelay&&BioRelay.wait?BioRelay.wait(10000):10000));
      p.on('open', ok); p.on('error', bad);
    }));
  }
  const ERR = {
    notfound: c => `방 [${c}]을(를) 찾을 수 없어요. 코드를 확인하거나 방장이 방을 열어 두었는지 확인하세요.`,
    full: () => '방이 가득 찼어요 (최대 8명).',
    version: () => '게임 버전이 달라요. 모두 새로고침(F5)한 뒤 다시 시도하세요.',
    server: () => '온라인 서버에 연결하지 못했어요. 인터넷 연결을 확인하세요. (학교·회사 네트워크는 P2P를 막기도 해요 → 휴대폰 핫스팟으로 시도)',
    timeout: () => '방장과 연결에 실패했어요. 방화벽이 WebRTC를 막고 있을 수 있어요.',
    conn: () => '방장과 연결에 실패했어요. 잠시 후 다시 시도하세요.',
    load: () => 'P2P 모듈을 불러오지 못했어요. 새로고침 후 다시 시도하세요.',
    webrtc: () => '이 브라우저는 WebRTC를 지원하지 않아요. 최신 Chrome·Edge·Safari를 이용하세요.',
    taken: c => `방 코드 [${c}]는 이미 사용 중이에요. 다른 코드를 입력하거나 비워 두세요.`,
    badcode: () => '방 코드를 확인하세요 (영문·숫자 2~8자).'
  };
  const loadout = () => ({ kit: SHOP.kits(), gear: SHOP.gearOf(SET.ch) });
  // 방장이 파츠와 장비를 검사함: 없는 것·맞지 않는 것은 빼고 그 사람에게 알림
  function checkKit(pl, m) { const k = SHOP.cleanKits(m.kit), g = SHOP.cleanGear(m.gear); pl.kit = k.kit; pl.gear = g.gear; return k.bad + g.bad; }
  function log(m){ $('#netLog').textContent = m; }
  function genCode(){ const c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 4; i++) s += c[Math.random() * c.length | 0]; return s; }
  function norm(c){ c = String(c || '').trim().toUpperCase(); return /^[A-Z0-9]{2,8}$/.test(c) ? c : ''; }
  function clean(n){ return String(n || '대원').replace(/[<>&"']/g, '').trim().slice(0, 10) || '대원'; }

  function openBc(code){
    closeBc(); if (typeof BroadcastChannel === 'undefined') return;
    bc = new BroadcastChannel('biostrike-bc3-' + code);
    bc.onmessage = e => {
      const d = e.data; if (!d || d.from === myId) return;
      if (d.to && d.to !== myId && !(d.to === 'host' && st.role === 'host')) return;
      if (st.role === 'host'){ if (d.to === 'host') onHostMsg(d.m, d.from, 'bc', null); }
      else if (d.to === myId) onGuestMsg(d.m);
    };
  }
  function closeBc(){ if (bc){ try { bc.close(); } catch(e){} bc = null; } }
  // 빠른 채널: 재전송·순서 보장 없는 WebRTC 데이터 채널 (위치 같은 자주 바뀌는 정보용).
  // 잃어버린 패킷을 기다리느라 뒤 패킷까지 멈추는 현상(끊김)을 없앤다. 실패하면 기본 채널로 보낸다.
  function setupFast(conn, handler){
    try {
      const pc = conn.peerConnection; if (!pc || conn._fast) return;
      const dc = pc.createDataChannel('bsfast', { negotiated: true, id: 77, ordered: false, maxRetransmits: 0 });
      dc.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch(_){ return; } handler(m); };
      conn._fast = dc;
    } catch(e){}
  }
  function fastSend(conn, m){
    const dc = conn && conn._fast;
    if (dc && dc.readyState === 'open' && dc.bufferedAmount < 32768){ try { dc.send(JSON.stringify(m)); return true; } catch(e){} }
    return false;
  }
  function sendTo(id, m, fast){
    const c = conns.get(id); if (!c) return;
    if (c.via === 'bc'){ if (bc) try { bc.postMessage({ from: myId, to: id, m }); } catch(e){} }
    else if (c.conn && c.conn.open){ if (fast && fastSend(c.conn, m)) return; try { c.conn.send(m); } catch(e){} }
  }
  function sendAll(m, except, fast){ for (const id of conns.keys()) if (id !== except) sendTo(id, m, fast); }
  function toHost(m, fast){
    if (st.role !== 'guest') return;
    if (st.transport === 'bc'){ if (bc) try { bc.postMessage({ from: myId, to: 'host', m }); } catch(e){} }
    else if (hostConn && hostConn.open){ if (fast && fastSend(hostConn, m)) return; try { hostConn.send(m); } catch(e){} }
  }
  // 서버 방장: 교실 서버가 방장(자기 자리 없음), 처음 들어온 학생이 방 관리자
  const SRV = window.BIO_SRV || null;
  let srvRoom = false, ownerId = null;
  const calcOwner = () => { if (SRV){ const o = Object.values(st.players).find(p => !p.host); ownerId = o ? o.id : null; } return ownerId; };
  const isOwner = () => st.active && st.role === 'guest' && srvRoom && ownerId === myId;
  const own = (act, v) => toHost({ t: 'own', act, v });
  function roomMsg(){ return { t: 'room', code: st.code, mode: st.mode, map: st.map, bots: st.bots, players: Object.values(st.players), inGame: st.inGame, srv: !!SRV, owner: calcOwner() }; }
  function broadcastRoom(){ if (st.role !== 'host') return; sendAll(roomMsg()); renderLobby(); }
  function sysChat(t){ chatLine('알림', t, '#d2a941'); }

  async function create(custom, quiet){
    if (st.busy) return false;
    let code = custom ? norm(custom) : '';
    if (custom && !code){ log(ERR.badcode()); return false; }
    cleanup();
    st.busy = true; renderLobby(); log('방을 여는 중...');
    let p = null, last = null;
    for (let i = 0; i < (code ? 1 : 3) && !p; i++){ const c = code || genCode(); try { p = await openPeer(PREFIX + c); code = c; } catch(e){ last = e; if (e.code !== 'taken' || custom) break; } }
    st.busy = false;
    if (!p && last && last.code === 'taken'){ log(ERR.taken(code)); renderLobby(); return false; }
    if (!code) code = genCode();
    st.code = code; st.role = 'host'; st.active = true; st.inGame = false;
    st.players = {}; if (!SRV) st.players[myId] = { id: myId, name: SET.nick, ch: SET.ch, host: true, ...loadout() };
    openBc(code);
    if (p){
      peer = p;
      p.on('connection', conn => {
        conn.on('data', d => { if (peer === p) onHostMsg(d, conn._pid, 'peer', conn); });
        conn.on('open', () => setupFast(conn, d => { if (peer === p && conn._pid) onHostMsg(d, conn._pid, 'peer', conn); }));
        const gone = () => { if (conn._pid && conns.get(conn._pid) && conns.get(conn._pid).conn === conn) removePlayer(conn._pid, '연결이 끊어졌어요'); };
        conn.on('close', gone); conn.on('error', gone);
      });
      p.on('disconnected', () => setTimeout(() => { if (peer === p && !p.destroyed && p.disconnected) try { p.reconnect(); } catch(_){} }, 1500));
      if (SRV && SRV.ready) setTimeout(() => SRV.ready(), 0);   // 교실 서버에 '참가 받을 준비 끝' 알림
      if (!quiet) log(`방 [${code}] 생성 완료! 친구에게 방 코드를 알려 주세요. (최대 8명)`);
    } else log((last ? (ERR[last.code] || ERR.server)(code) : ERR.server()) + ' 지금은 이 브라우저의 다른 탭에서만 참가할 수 있어요.');
    startHb(); broadcastRoom(); SFX.play('ui');
    return true;
  }
  function bcJoin(code, ms){
    return new Promise(res => {
      if (typeof BroadcastChannel === 'undefined') return res(null);
      st.role = 'joining'; openBc(code);
      const t = setTimeout(() => { st.joinWait = null; closeBc(); res(null); }, ms);
      st.joinWait = m => { clearTimeout(t); st.joinWait = null; res(m); };
      bc.postMessage({ from: myId, to: 'host', m: { t: 'join', id: myId, name: SET.nick, ch: SET.ch, ver: VER, ...loadout() } });
    });
  }
  async function join(raw, opt){
    opt = opt || {};
    const code = norm(raw); if (!code){ log(ERR.badcode()); return 'badcode'; }
    if (st.busy && !opt.internal) return 'busy';
    if (!opt.keepPeer) cleanup();
    st.busy = true; renderLobby(); if (!opt.quiet) log(`방 [${code}]에 연결하는 중...`);
    const fin = r => {
      if (!opt.internal) st.busy = false;
      if (r === 'ok'){ st.active = true; st.role = 'guest'; st.code = code; st.lastHost = performance.now(); startHb(); log(`방 [${code}]에 참가했어요! 방장이 경기를 시작하면 바로 시작합니다.`); SFX.play('ui'); }
      else { if (hostConn){ try { hostConn.close(); } catch(e){} hostConn = null; } st.active = false; st.role = null; st.transport = null; if (!opt.quiet) log((ERR[r] || ERR.conn)(code)); }
      renderLobby(); return r;
    };
    const b = await bcJoin(code, 400);
    if (b){ if (b.t === 'welcome'){ st.transport = 'bc'; return fin('ok'); } return fin(b.r || 'conn'); }
    try {
      if (!peer || peer.destroyed) peer = await openPeer(null);
      const conn = await new Promise((res, rej) => {
        const target = PREFIX + code; let done = false;
        const c = peer.connect(target, { reliable: true, serialization: 'json' });
        const f = e => { if (done) return; done = true; clearTimeout(to); peer.off('error', onE); if (e){ try { c.close(); } catch(_){} rej(e); } else res(c); };
        const onE = e => { if (e && e.type === 'peer-unavailable') f(err('notfound')); };
        const to = setTimeout(() => f(err('timeout')), opt.timeout || 10000);
        peer.on('error', onE); c.on('open', () => f(null)); c.on('error', () => f(err('conn')));
      });
      hostConn = conn; st.transport = 'peer'; st.role = 'joining';
      setupFast(conn, d => { if (hostConn === conn) onGuestMsg(d); });
      conn.on('data', d => { if (hostConn === conn) onGuestMsg(d); });
      conn.on('close', () => { if (hostConn === conn) hostLost('lost'); });
      const r = await new Promise(res => { const t = setTimeout(() => { st.joinWait = null; res({ t: 'reject', r: 'timeout' }); }, 6000); st.joinWait = m => { clearTimeout(t); st.joinWait = null; res(m); }; conn.send({ t: 'join', id: myId, name: SET.nick, ch: SET.ch, ver: VER, ...loadout() }); });
      return fin(r.t === 'welcome' ? 'ok' : (r.r || 'conn'));
    } catch(e){
      if (!opt.keepPeer && peer){ try { peer.destroy(); } catch(_){} peer = null; }
      return fin(e.code || 'conn');
    }
  }
  async function quick(){
    if (st.busy) return;
    cleanup(); st.busy = true; renderLobby(); log('열려 있는 방을 찾는 중...');
    try { if (!peer || peer.destroyed) peer = await openPeer(null); }
    catch(e){ st.busy = false; renderLobby(); log(ERR[e.code] ? ERR[e.code]() : ERR.server()); return; }
    let free = null;
    for (const c of QUICK){
      log(`빠른 매칭 방 [${c}] 확인 중...`);
      const r = await join(c, { internal: true, quiet: true, keepPeer: true, timeout: 6000 });
      if (r === 'ok'){ st.busy = false; renderLobby(); return; }
      if (r === 'notfound' && !free) free = c;
    }
    if (peer){ try { peer.destroy(); } catch(_){} peer = null; }
    st.busy = false;
    for (const c of (free ? [free, ...QUICK.filter(x => x !== free)] : QUICK)){
      if (await create(c, true) && st.active){ log(`열린 방이 없어 빠른 매칭 방 [${c}]을 만들었어요. 다른 사람이 빠른 매칭을 누르면 들어와요! 기다리는 동안 봇과 먼저 시작해도 돼요.`); return; }
    }
  }
  function onHostMsg(m, from, via, conn){
    if (!m || typeof m !== 'object' || !st.active || st.role !== 'host') return;
    if (m.t === 'join'){
      const id = String(m.id || '').slice(0, 24); if (!id || id === myId) return;
      const reply = x => { if (via === 'bc'){ if (bc) bc.postMessage({ from: myId, to: id, m: x }); } else if (conn) try { conn.send(x); } catch(e){} };
      if (m.ver !== VER) return reply({ t: 'reject', r: 'version' });
      if (!st.players[id] && Object.keys(st.players).length >= MAXP) return reply({ t: 'reject', r: 'full' });
      conns.set(id, { via, conn, last: performance.now() }); if (conn) conn._pid = id;
      const fresh = !st.players[id];
      st.players[id] = { id, name: clean(m.name), ch: CHARS[m.ch] ? m.ch : 'tcell', host: false };
      const bad = checkKit(st.players[id], m);
      reply({ t: 'welcome', code: st.code }); if (bad) reply({ t: 'note', x: '쓸 수 없는 파츠나 장비를 뺐어요.' });
      broadcastRoom();
      if (fresh) sysChat(`${st.players[id].name} 님이 입장했어요.`);
      if (st.inGame && G.arena && !G.arena.over) lateJoin(id);
      return;
    }
    const id = from || (conn && conn._pid); const c = id && conns.get(id); if (!c) return;
    c.last = performance.now();
    const A = G.arena, P = A && A.players.get(id);
    switch (m.t){
      case 'leave': removePlayer(id, '나갔어요'); break;
      case 'prof': if (st.players[id]){ st.players[id].name = clean(m.name); if (CHARS[m.ch]) st.players[id].ch = m.ch; if (checkKit(st.players[id], m)) sendTo(id, { t: 'note', x: '쓸 수 없는 파츠나 장비를 뺐어요.' }); broadcastRoom(); } break;
      case 'chat': { const x = String(m.x || '').slice(0, 80); if (!x) break; const msg = { t: 'chat', n: st.players[id] ? st.players[id].name : '?', x }; sendAll(msg); chatLine(msg.n, msg.x); SFX.play('chat'); break; }
      case 'st': if (P && P.ctrl === 'net' && P.alive && m.life === P.life && Array.isArray(m.p)){
        if (typeof m.ts === 'number'){ if (P.lastTs && m.ts <= P.lastTs) break; P.lastTs = m.ts; }   // 순서가 뒤바뀐 옛 패킷 무시
        P.pos.set(+m.p[0] || 0, +m.p[1] || 0, +m.p[2] || 0); P.yaw = +m.ry || 0; P.pitch = +m.rx || 0; P.wait = false; P.w = WBASE[m.w] ? m.w : 'rifle'; P.mv = +m.mv || 0; P.air = !!m.a; setPose(P, m.c);
        pushNetState(P, netTime(P, m.ts), P.pos.x, P.pos.y, P.pos.z, P.yaw, P.pitch);
      } break;
      case 'fx': if (P){ m.id = id; onFxMsg(m); sendAll(m, id, !m.gv && !m.pj); } break;
      case 'hit': if (P && P.alive && m.life === P.life){
        const d = hitLimit(c, P, m); if (d > 0) damageArena(String(m.v), d, id, m.w, !!m.h, P.pos);
      } break;
      case 'heal': if (P && P.alive) P.hp = Math.min(P.maxHp, P.hp + clamp(+m.a || 0, 0, 50)); break;
      case 'use': { const S = G.W && G.W.stations[m.i]; if (S && P && P.alive && Math.hypot(P.pos.x - S.x, P.pos.z - S.z) < 4) useStation(S, id); break; }
      case 'acid': if (P && P.alive && !(c.acid > performance.now() - 300)){ c.acid = performance.now(); damageArena(id, 7, id, 'acid', false, P.pos); } break;
      case 'pi': sendTo(id, { t: 'po', c: m.c }); break;
      case 'po': if (typeof m.c === 'number') c.ping = Math.round(performance.now() - m.c); break;
      case 'prop': if (G.W && G.W.props[m.i] && P && P.alive) damageProp(G.W.props[m.i], clamp(+m.d || 0, 0, 300), id); break;
      case 'own':   // 방 관리자 명령 (서버 방장일 때만)
        if (!SRV || id !== calcOwner() || st.inGame) break;
        if (m.act === 'start') start();
        else if (m.act === 'mode' && (m.v === 'ffa' || m.v === 'tdm')){ st.mode = m.v; broadcastRoom(); }
        else if (m.act === 'map' && MAPS[m.v]){ st.map = m.v; broadcastRoom(); }
        else if (m.act === 'bots'){ st.bots = !!m.v; broadcastRoom(); }
        break;
    }
  }
  // 맞혔다는 신호의 피해량을 그 사람의 실제 총 수치로 제한. 총의 연사력보다 자주 보내면 버림
  function hitLimit(c, P, m) {
    const g = m.w === 'gren', k = m.w === 'melee', W = g || k ? null : gunOf(P, m.w), V = G.arena.players.get(String(m.v)); if (!g && !k && !W || !V) return 0;
    const buf = 1.3, cap = buf * (g ? GEAR.grenade.dmg : k ? GEAR.melee.dmg * (P.C.melee || 1) : W.dmg * W.pellets * (m.h ? W.head : 1)), far = P.pos.distanceTo(V.pos); if (W && !W.proj && far > W.range + 8 || k && far > GEAR.melee.range + 4) return 0;
    const now = performance.now(), rate = (g ? .5 : k ? GEAR.melee.cd * .6 : W.rate * .8) * 1000, key = m.w + m.v, T = c.tok || (c.tok = {}), t = T[key] || (T[key] = { n: 5, at: now }); t.n = Math.min(5, t.n + (now - t.at) / rate); t.at = now; if (t.n < 1) return 0; t.n--;
    return clamp(+m.d || 0, 0, cap + 1);
  }
  function lateJoin(id){
    const A = G.arena, pl = st.players[id];
    let t0 = 0, t1 = 0; for (const P of A.players.values()) if (!P.isBot) (P.team ? t1++ : t0++);
    const team = A.mode === 'tdm' ? (t0 <= t1 ? 0 : 1) : 0;
    // 봇 하나를 빼서 자리를 만든다
    const bot = [...A.players.values()].find(P => P.isBot && (A.mode !== 'tdm' || P.team === team));
    if (bot){ arenaRemovePlayer(bot.id); sendAll({ t: 'pleave', id: bot.id }); }
    const P = addArenaPlayer({ id, name: pl.name, ch: pl.ch, kit: pl.kit, gear: pl.gear, team });
    sendAll({ t: 'pjoin', pl: { id, name: pl.name, ch: pl.ch, kit: pl.kit, gear: pl.gear, team } }, id);
    sendTo(id, { t: 'start', cfg: matchCfg() });
    arenaRespawn(P, true);
  }
  // 문과 발전기의 지금 상태(켜짐 1). 누른 횟수가 아니라 상태를 보내므로 소식 하나를 놓쳐도 곧 다시 맞음
  const toggles = s => s.kind === 'gen' && s.use;
  const devState = () => G.W.stations.map(s => s.door ? +!!s.door.on : toggles(s) ? (s.uses || 0) % 2 : 0);
  function setDev(a) { if (!Array.isArray(a) || !G.W) return; a.forEach((v, i) => { const s = G.W.stations[i]; if (!s) return; if (s.door) { if (+!!s.door.on !== v) s.door.set(v ? 1 : 0); } else if (toggles(s) && (s.uses || 0) % 2 !== v) { s.uses = (s.uses || 0) + 1; s.use(s, ''); } }); }
  const apply0 = applyStation; applyStation = (s, id) => { s.uses = (s.uses || 0) + 1; apply0(s, id); };
  setInterval(() => { const A = G.arena; if (st.role === 'host' && A && !A.over && G.W && st.inGame && Object.keys(st.players).length > 1) sendAll({ t: 'dev', d: devState() }); }, 2000);
  function matchCfg(){
    const A = G.arena;
    return { mode: A.mode, map: A.map, seed: A.seed, dur: A.dur, killLimit: A.killLimit, timeLeft: A.timeLeft, teamScore: A.teamScore, dp: G.W.props.filter(q => !q.alive).map(q => q.id), dr: devState(), sc: G.W.stations.map(s => Math.max(0, Math.round(s.cd))),
      players: [...A.players.values()].map(P => ({ id: P.id, name: P.name, ch: P.ch, kit: P.kit, gear: P.gear, gun: P.gun, team: P.team, bot: P.isBot, k: P.k, d: P.d, p: v2a(P.pos), life: P.life, alive: P.alive, w: P.w })) };
  }
  async function start(){
    if (st.role !== 'host' || st.inGame) return;
    const ids = Object.keys(st.players);
    const players = ids.map((id, i) => ({ id, name: st.players[id].name, ch: st.players[id].ch, kit: st.players[id].kit, gear: st.players[id].gear, team: 0 }));
    if (st.bots){ const used = new Set(); let i = 0; while (players.length < 6){ let n; do { n = pick(BOT_NAMES); } while (used.has(n)); used.add(n); players.push({ id: 'bot' + (i++), name: n, ch: pick(CHAR_IDS), bot: true, team: 0 }); } }
    if (players.length < 2){ log('혼자서는 시작할 수 없어요. 친구를 기다리거나 ‘빈자리 봇 채우기’를 켜세요.'); return; }
    if (st.mode === 'tdm'){ const humans = players.filter(p => !p.bot).sort(() => Math.random() - 0.5); humans.forEach((p, i) => p.team = i % 2); let a = humans.filter(p => !p.team).length, b = humans.length - a; players.filter(p => p.bot).forEach(p => { p.team = a <= b ? 0 : 1; p.team ? b++ : a++; }); }
    st.inGame = true;
    const seed = 1 + (Math.random() * 1e6 | 0), code = st.code; broadcastRoom(); sendAll({ t: 'prep', map: st.map, seed });   // 손님도 함께 전장을 불러옴
    const ok = await startArena({ mode: st.mode, map: st.map, seed, dur: 300, killLimit: st.mode === 'tdm' ? 40 : 25, net: 'host', me: myId, players, botDiff: 1, alive: () => st.active && st.code === code });
    if (!ok) { if (st.active && st.code === code) { st.inGame = false; sendAll({ t: 'prepx' }); broadcastRoom(); } return; }
    const A = G.arena; for (const id of [...A.players.keys()]) if (!A.players.get(id).isBot && !st.players[id]) arenaRemovePlayer(id);   // 불러오는 동안 나간 사람
    for (const id in st.players) if (!A.players.has(id) && id !== myId) lateJoin(id);   // 그 사이 들어온 사람
    sendAll({ t: 'start', cfg: matchCfg() });
    broadcastRoom();
  }
  // 손님: 전장을 불러오는 동안 온 소식은 모아 두었다가 차례로 처리
  let prep = null, wait = null;
  async function guestStart(c) {
    st.inGame = true; if (wait) return; if (G.arena && !G.arena.over && G.arena.seed === c.seed) return; const q = wait = [], code = st.code; let L = null;
    if (prep && prep.seed === c.seed && prep.map === c.map) L = await prep.p; prep = null;
    const ok = await startArena({ mode: c.mode, map: c.map, seed: c.seed, dur: c.dur, killLimit: c.killLimit, net: 'guest', me: myId, players: c.players, botDiff: 1, loaded: L, alive: () => st.active && st.code === code });
    wait = null; if (!ok) return;
    const A = G.arena; A.seed = c.seed; A.timeLeft = c.timeLeft; A.teamScore = c.teamScore || [0, 0];
    (c.dp || []).forEach(i => { const o = G.W.props[i]; if (o) destroyProp(o, '', false, true); });
    (c.sc || []).forEach((v, i) => { const s = G.W.stations[i]; if (s) s.cd = v; });
    setDev(c.dr);
    for (const pl of c.players){ const P = A.players.get(pl.id); if (!P) continue; P.pos.set(...pl.p); P.dpos.copy(P.pos); P.life = pl.life || 0; P.alive = pl.alive !== false; P.k = pl.k || 0; P.d = pl.d || 0; if (pl.id === myId){ G.player.pos.copy(P.pos); G.player.yaw = Math.atan2(P.pos.x, P.pos.z); G.player.alive = P.alive; } }
    for (const m of q) onGuestMsg(m);
  }
  function onGuestMsg(m){
    if (!m || typeof m !== 'object') return;
    if (st.joinWait && (m.t === 'welcome' || m.t === 'reject')){ st.joinWait(m); return; }
    if (st.role !== 'guest') return;
    st.lastHost = performance.now();
    if (wait && /^(kill|spawn|pjoin|pleave|end|propx|propr|usex|dev)$/.test(m.t)) { wait.push(m); return; } if (wait && m.t === 'start') return;
    switch (m.t){
      case 'prep': if (!G.busy && !G.arena) { st.inGame = true; prep = { seed: m.seed, map: m.map, p: openMap(m.map, m.seed, ['tcell'], { s: '온라인 대전', t: (MAPS[m.map] || MAPS.seoul).name }) }; } break;
      case 'prepx': prep = null; st.inGame = false; if (!G.arena) toMenu('online'); break;
      case 'note': sysChat(String(m.x || '').slice(0, 80)); toast(String(m.x || '').slice(0, 80)); break;
      case 'room': st.mode = m.mode; st.map = m.map; st.bots = m.bots; st.players = {}; (m.players || []).forEach(p => st.players[p.id] = p); st.inGame = m.inGame; if (m.srv != null){ srvRoom = !!m.srv; ownerId = m.owner || null; } if (G.mode === 'menu' && !wait) renderLobby(); break;
      case 'start': guestStart(m.cfg); break;
      case 'snap': if (G.arena) onSnap(m); break;
      case 'pi': toHost({ t: 'po', c: m.c }); break;
      case 'po': if (typeof m.c === 'number'){ const r = performance.now() - m.c; st.ping = st.ping ? Math.round(st.ping * 0.6 + r * 0.4) : Math.round(r); } break;
      case 'propx': if (G.W && G.W.props[m.i]) destroyProp(G.W.props[m.i], m.a, false); break;
      case 'propr': if (G.W && G.W.props[m.i]) respawnProp(G.W.props[m.i]); break;
      case 'fx': if (G.arena) onFxMsg(m); break;
      case 'usex': if (G.arena && G.W && G.W.stations[m.i]) applyStation(G.W.stations[m.i], m.id); break;
      case 'dev': if (G.arena) setDev(m.d); break;
      case 'kill': if (G.arena) onKillMsg(m); break;
      case 'spawn': if (G.arena){ const A = G.arena, me = A.players.get(A.me), p = G.player; me.life = m.life; me.alive = true; me.hp = me.maxHp; p.pos.set(...m.p); p.vel.set(0, 0, 0); p.yaw = m.ry; p.pitch = 0; p.alive = true; p.hp = p.maxHp; p.deadT = 0; p.zip = p.mantle = null; p.slideT = 0; p.camY = null; for (const w of WEAPON_IDS) p.ammo[w] = WEAPONS[w].mag; p.reloadT = 0; centerMsg('', '다시 투입되었습니다', 1.2); } break;
      case 'dmg': if (G.arena && Array.isArray(m.f)) { hurtFx(new V3(m.f[0], 0, m.f[1]), m.d || 10); if (m.s) G.player.slowT = 0.8; } break;
      case 'pjoin': if (G.arena){ addArenaPlayer(m.pl); sysChat(`${m.pl.name} 님이 경기에 합류했어요.`); } break;
      case 'pleave': arenaRemovePlayer(m.id); break;
      case 'end': st.inGame = false; if (G.arena) endArena(m); break;
      case 'chat': chatLine(m.n, m.x); SFX.play('chat'); break;
      case 'closed': hostLost('closed'); break;
    }
  }
  function removePlayer(id, why){
    const pl = st.players[id];
    conns.delete(id); delete st.players[id];
    if (pl) sysChat(`${pl.name} 님이 ${why}.`);
    if (G.arena && G.arena.players.has(id)){ arenaRemovePlayer(id); sendAll({ t: 'pleave', id }); }
    broadcastRoom();
  }
  function hostLost(why){
    const wasGame = !!G.arena || LOAD.on;
    prep = wait = null; cleanup();
    if (wasGame || G.mode !== 'menu') toMenu('online');
    log(why === 'closed' ? '방장이 방을 닫았어요.' : '방장과 연결이 끊어졌어요.');
    renderLobby();
  }
  function startHb(){
    clearInterval(hbTimer);
    hbTimer = setInterval(() => {
      const now = performance.now();
      if (st.role === 'host'){
        for (const [id, c] of conns) if (now - c.last > 12000) removePlayer(id, '응답이 없어 퇴장했어요');
        if (!st.inGame) sendAll(roomMsg());
        sendAll({ t: 'pi', c: performance.now() });
      } else if (st.role === 'guest'){
        if (!st.inGame) toHost({ t: 'ping' });
        toHost({ t: 'pi', c: performance.now() });
        if (now - st.lastHost > 12000) hostLost('lost');
      }
    }, 1500);
  }
  function cleanup(){
    clearInterval(hbTimer); hbTimer = null;
    for (const c of conns.values()) if (c.conn) try { c.conn.close(); } catch(e){}
    conns.clear();
    if (hostConn){ try { hostConn.close(); } catch(e){} hostConn = null; }
    if (peer){ try { peer.destroy(); } catch(e){} peer = null; }
    closeBc();
    st.active = false; st.role = null; st.code = ''; st.transport = null; st.players = {}; st.inGame = false; st.joinWait = null;
  }
  function leave(){ prep = wait = null;
    if (st.role === 'host') sendAll({ t: 'closed' }); else if (st.role === 'guest') toHost({ t: 'leave' });
    cleanup(); log('방에서 나왔어요.');
  }
  function chat(x){
    if (st.role === 'host'){ const msg = { t: 'chat', n: SET.nick, x: x.slice(0, 80) }; sendAll(msg); chatLine(msg.n, msg.x); }
    else if (st.role === 'guest') toHost({ t: 'chat', x: x.slice(0, 80) });
  }
  function profile(){
    if (st.role === 'host' && st.players[myId]){ st.players[myId].name = SET.nick; st.players[myId].ch = SET.ch; Object.assign(st.players[myId], loadout()); broadcastRoom(); }
    else if (st.role === 'guest') toHost({ t: 'prof', name: SET.nick, ch: SET.ch, ...loadout() });
  }
  function afterMatch(){ st.inGame = false; if (st.role === 'host') broadcastRoom(); renderLobby(); }
  addEventListener('pagehide', () => { if (st.active) leave(); });
  function pings(){ const o = {}; for (const [id, c] of conns) if (c.ping) o[id] = c.ping; return o; }
  // 교실 서버 안: 바로 방장으로 방을 엶
  if (SRV){ window.BIO_SRV_STAT = () => ({ players: Object.keys(st.players).length, playing: !!st.inGame }); setTimeout(() => create(SRV.code, true), 0); }
  return { st, myId, pings, create, join, quick, leave, chat, profile, sendTo, sendAll, toHost, broadcastRoom, afterMatch, isOwner, get srvRoom(){ return srvRoom; }, get ownerId(){ return ownerId; },
    start(){ if (isOwner()){ own('start'); return; } start(); },
    setBots(v){ if (isOwner()){ own('bots', v); return; } st.bots = v; broadcastRoom(); },
    setMode(v){ if (isOwner()){ own('mode', v); return; } st.mode = v; broadcastRoom(); }, setMap(v){ if (isOwner()){ own('map', v); return; } st.map = v; broadcastRoom(); } };
})();
function renderLobby(){
  const st = NET.st;
  $('#nickIn').value = SET.nick;
  renderChars($('#charsOnline'));
  $('#netIdle').classList.toggle('hidden', st.active);
  $('#netRoom').classList.toggle('hidden', !st.active);
  ['#btnQuick', '#btnCreate', '#btnJoin'].forEach(s => $(s).disabled = st.busy);
  if (!st.active) return;
  $('#roomCode').textContent = st.code;
  const host = st.role === 'host' || NET.isOwner();
  $('#hostOpts').classList.toggle('hidden', !host);
  $('#btnStart').classList.toggle('hidden', !host);
  $('#btnStart').disabled = st.inGame;
  if (host){
    chipRow($('#netModes'), [['ffa', '개인전'], ['tdm', '팀전']], st.mode, v => NET.setMode(v));
    chipRow($('#netMaps'), MAP_IDS.map(m => [m, mapLabel(m)]), st.map, v => NET.setMap(v));
    $('#netBots').checked = st.bots;
  }
  $('#guestOpts').innerHTML = host ? '' : `규칙: <b>${st.mode === 'tdm' ? '팀전' : '개인전'}</b> · 전장: <b>${(MAPS[st.map] || MAPS.seoul).name}</b> · 봇 ${st.bots ? '채움' : '없음'}${st.inGame ? ' · <b style="color:var(--amb)">경기 진행 중 (곧 합류)</b>' : ' · 방장이 시작하기를 기다리는 중...'}`;
  const pl = Object.values(st.players);
  $('#plist').innerHTML = pl.map(p => `<div class="pl"><span class="em">${pic(p.ch)}</span>${esc(p.name)}${p.id === NET.myId ? ' (나)' : ''}<span class="tagh">${p.host ? '방장' : NET.srvRoom && p.id === NET.ownerId ? '방 관리자' : ''}</span></div>`).join('') + `<div class="hint">${pl.length} / 8명${st.bots ? ' · 빈자리는 봇이 채워요 (최소 6인)' : ''}</div>`;
}
