/* 바이오 월드 · 온라인 (방 코드, 2~6명)
 * 연결: PeerJS(교실 서버가 있으면 그쪽) + 같은 브라우저 탭끼리는 BroadcastChannel. 방장이 가운데서 전달하는 별 모양.
 * 이 파일은 메시지를 주고받기만 하고, 세계에 적용하는 일은 online.js가 함. */
const PREFIX = 'bioworld-v1-', BC = 'bioworld-bc-v1-', VER = 1; export const MAXP = 6;
const genCode = () => { const c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 4; i++) s += c[Math.floor(Math.random() * c.length)]; return s; };
const opts = () => ({debug: 0, config: {iceServers: [{urls: ['stun:stun.l.google.com:19302']}, {urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp'}]}});
// 이 기기의 번호: 같은 방에 다시 들어오면 방장이 가방을 돌려줌. 같은 브라우저의 다른 탭은 다른 번호
const pid = (() => { const mk = () => 'w' + Math.random().toString(36).slice(2, 10); try { let v = sessionStorage.getItem('bioWorldPid'); if (!v) { v = localStorage.getItem('bioWorldPid') || mk(); const used = +(localStorage.getItem('bioWorldPidT') || 0); if (Date.now() - used < 15000) v = mk(); else localStorage.setItem('bioWorldPid', v); sessionStorage.setItem('bioWorldPid', v); } const beat = t => { try { if (localStorage.getItem('bioWorldPid') === v) localStorage.setItem('bioWorldPidT', t); } catch (e) { /* 무시 */ } }; beat(Date.now()); setInterval(() => beat(Date.now()), 5000); addEventListener('pagehide', () => beat(0)); return v; } catch (e) { return mk(); } })();

export const N = {role: null, code: '', me: pid, name: '', peer: null, hostConn: null, bc: null, conns: new Map(), seen: new Map(), lastHost: 0, players: [], h: {}, online: false,
  on(t, f) { this.h[t] = f; }, emit(t, m) { const f = this.h[t]; if (f) f(m); }};
const now = () => performance.now();
function openPeer(id) {
  return new Promise((ok, no) => {
    if (!window.Peer) return no(new Error('no-peer')); let p; try { p = id ? new Peer(id, opts()) : new Peer(opts()); } catch (e) { return no(e); }
    const wait = window.BioRelay && BioRelay.wait ? BioRelay.wait(9000) : 9000, to = setTimeout(() => { try { p.destroy(); } catch (e) { /* 무시 */ } no(new Error('timeout')); }, typeof wait === 'number' ? wait : 9000);
    p.on('open', () => { clearTimeout(to); ok(p); }); p.on('error', e => { clearTimeout(to); no(e); });
  });
}
function openBc(code) { try { N.bc = new BroadcastChannel(BC + code); N.bc.onmessage = e => { const m = e.data; if (!m) return; if (N.role === 'host') { if (m.up && m.from && m.from !== N.me) onHost(m, null); } else if (N.role === 'guest' && !m.up && (!m.to || m.to === N.me) && m.not !== N.me) onGuest(m); }; } catch (e) { N.bc = null; } }
const post = m => { if (N.bc) try { N.bc.postMessage(m); } catch (e) { /* 무시 */ } };
const sendC = (c, m) => { if (c && c.open) try { c.send(m); } catch (e) { /* 무시 */ } };
const viaBc = new Set(); // 탭으로 붙은 손님
// 방장이 보냄: to가 있으면 한 명에게, not이 있으면 그 사람 빼고
function down(m, to, not) { if (to) { if (N.conns.has(to)) sendC(N.conns.get(to), m); else post({...m, to}); return; } for (const [id, c] of N.conns) if (id !== not) sendC(c, m); if (viaBc.size) post(not ? {...m, not} : m); }
function up(m) { m.from = N.me; m.up = 1; if (N.hostConn && N.hostConn.open) sendC(N.hostConn, m); else post(m); }
// 모두에게 / 한 사람에게. 손님이 보내면 방장이 이어서 전달
N.all = m => { if (N.role === 'host') down({...m, from: N.me}); else if (N.role === 'guest') up({...m, fan: 1}); };
N.to = (id, m) => { if (id === N.me) { N.emit(m.t, {...m, from: N.me}); return; } if (N.role === 'host') down({...m, from: N.me}, id); else if (N.role === 'guest') up({...m, dst: id}); };
N.toHost = m => { if (N.role === 'guest') up({...m}); };
const lobby = () => { down({t: 'lobby', players: N.players, code: N.code}); N.emit('lobby'); };

N.host = async nick => {
  N.leave(); N.role = 'host'; N.name = nick; N.players = [{id: N.me, name: nick}]; N.code = '';
  for (let k = 0; k < 3 && !N.peer; k++) { N.code = genCode(); try { N.peer = await openPeer(PREFIX + N.code); } catch (e) { if (!(e && e.type === 'unavailable-id')) break; } }
  if (N.role !== 'host') return '';
  openBc(N.code); N.online = !!N.peer;
  if (N.peer) { N.peer.on('connection', c => { c.on('data', m => onHost(m, c)); c.on('close', () => { if (c.pid && N.conns.get(c.pid) === c) drop(c.pid); }); }); N.peer.on('disconnected', () => { try { N.peer.reconnect(); } catch (e) { /* 무시 */ } });
    try { if (window.BioRelay && BioRelay.setInfo) BioRelay.setInfo(N.peer, {name: nick + '의 세계', playing: false}); } catch (e) { /* 무시 */ } }
  N.emit('lobby'); return N.code;
};
function onHost(m, c) {
  if (!m || !m.t || !m.from) return; const id = m.from; N.seen.set(id, now());
  const reply = r => c ? sendC(c, r) : post({...r, to: id});
  if (m.t === 'hello') {
    if (m.v !== VER) return reply({t: 'deny', why: '게임 버전이 달라요. 새로고침해 주세요.'});
    const old = N.players.find(p => p.id === id); if (!old && N.players.length >= MAXP) return reply({t: 'deny', why: `방이 가득 찼어요 (${MAXP}명까지)`});
    if (c) { c.pid = id; N.conns.set(id, c); viaBc.delete(id); } else if (N.conns.has(id)) return; else viaBc.add(id);
    if (!old) { N.players.push({id, name: String(m.name || '연구원').slice(0, 8)}); N.emit('joined', {id}); }
    lobby(); return;
  }
  if (m.t === 'bye') return drop(id); if (m.t === 'ping') return;
  if (!N.players.some(p => p.id === id)) return;
  if (m.dst) { if (m.dst === N.me) N.emit(m.t, m); else down({...m, up: 0}, m.dst); return; }
  if (m.fan) down({...m, up: 0, fan: 0}, null, id);
  N.emit(m.t, m);
}
function drop(id) { N.conns.delete(id); viaBc.delete(id); N.seen.delete(id); const i = N.players.findIndex(p => p.id === id); if (i < 0) return; const [p] = N.players.splice(i, 1); lobby(); N.emit('left', p); down({t: 'left', id, name: p.name}); }

N.join = async (code, nick) => {
  N.leave(); code = String(code || '').trim().toUpperCase(); if (!/^[A-Z0-9]{3,6}$/.test(code)) { N.emit('fail', {why: '방 코드 네 글자를 확인해 주세요'}); return; }
  N.code = code; N.role = 'guest'; N.name = nick; N.players = []; openBc(code); const hello = () => up({t: 'hello', v: VER, name: nick}); hello();
  const to = setTimeout(() => { if (N.role === 'guest' && !N.players.length) { N.leave(); N.emit('fail', {why: '방을 찾지 못했어요. 코드를 다시 확인해 주세요'}); } }, 14000); N.joinT = to;
  try { const p = await openPeer(); if (N.role !== 'guest' || N.code !== code) { p.destroy(); return; } N.peer = p; const c = p.connect(PREFIX + code, {reliable: true}); N.hostConn = c; c.on('open', () => { N.online = true; hello(); }); c.on('data', onGuest); c.on('close', () => { if (N.role === 'guest' && N.hostConn === c && N.players.length) lost('방장과 연결이 끊어졌어요'); });
  } catch (e) { /* 같은 브라우저 탭으로만 시도 */ }
};
function onGuest(m) {
  if (!m || !m.t || N.role !== 'guest') return; N.lastHost = now();
  if (m.t === 'deny') { N.leave(); N.emit('fail', {why: m.why}); return; }
  if (m.t === 'lobby') { clearTimeout(N.joinT); const first = !N.players.length; N.players = m.players || []; if (first) N.emit('welcome'); N.emit('lobby'); return; }
  if (m.t === 'bye') return lost('방장이 방을 닫았어요'); if (m.t === 'ping') return;
  N.emit(m.t, m);
}
function lost(why) { const was = N.players.length; N.leave(true); if (was) N.emit('closed', {why}); }
N.leave = quiet => {
  if (N.role === 'host' && !quiet) down({t: 'bye'}); else if (N.role === 'guest' && !quiet) up({t: 'bye'});
  clearTimeout(N.joinT); const p = N.peer, b = N.bc; N.role = null; N.peer = null; N.hostConn = null; N.bc = null; N.conns.clear(); N.seen.clear(); viaBc.clear(); N.players = []; N.online = false;
  setTimeout(() => { try { p && p.destroy(); } catch (e) { /* 무시 */ } try { b && b.close(); } catch (e) { /* 무시 */ } }, 150);
};
setInterval(() => {
  if (N.role === 'host') { down({t: 'ping'}); for (const [id, t] of [...N.seen]) if (now() - t > 25000) drop(id); }
  else if (N.role === 'guest') { up({t: 'ping'}); if (N.players.length && now() - N.lastHost > 25000) lost('방장과 연결이 끊어졌어요'); }
}, 3000);
addEventListener('pagehide', () => { if (N.role) N.leave(); });
