/* 온라인 대결 연결 (1:1, 방 코드). PeerJS, 같은 브라우저 탭끼리는 BroadcastChannel */
(function () {
'use strict';
const NET = (() => {
  const PREFIX = 'bioskt-v1-', BC = 'bioskt-bc-v1-', VER = 1, MAXP = 2;
  const genCode = () => { const c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 4; i++) s += c[Math.floor(Math.random() * c.length)]; return s; };
  const opts = () => ({ debug: 0, config: { iceServers: [{ urls: ['stun:stun.l.google.com:19302'] }, { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' }] } });
  const N = { role: null, code: '', myId: 'c' + Math.random().toString(36).slice(2, 10), peer: null, hostConn: null, bc: null, conns: new Map(), seen: new Map(), lastHost: 0, players: [], on: {}, online: true };
  N.listen = (t, f) => (N.on[t] = N.on[t] || []).push(f); N.emit = (t, m) => (N.on[t] || []).forEach((f) => f(m));
  function openPeer(id) {
    return new Promise((ok, no) => {
      if (!window.Peer) return no(new Error('no-peer')); let p; try { p = id ? new Peer(id, opts()) : new Peer(opts()); } catch (e) { return no(e); }
      const wait = window.BioRelay && BioRelay.wait ? BioRelay.wait(9000) : 9000; const to = setTimeout(() => { try { p.destroy(); } catch (e) { /* 무시 */ } no(new Error('timeout')); }, typeof wait === 'number' ? wait : 9000);
      p.on('open', () => { clearTimeout(to); ok(p); }); p.on('error', (e) => { clearTimeout(to); no(e); });
    });
  }
  function openBc(code) { try { N.bc = new BroadcastChannel(BC + code); N.bc.onmessage = (e) => { const m = e.data; if (!m) return; if (N.role === 'host' && m.from && m.from !== N.myId) onHost(m, null); else if (N.role === 'guest' && !m.from && (!m.to || m.to === N.myId) && m.src !== N.myId) onGuest(m); }; } catch (e) { N.bc = null; } }
  const sendC = (c, m) => { if (c && c.open) try { c.send(m); } catch (e) { /* 무시 */ } };
  function broadcast(m) { for (const [, c] of N.conns) sendC(c, m); if (N.bc) try { N.bc.postMessage(m); } catch (e) { /* 무시 */ } }
  function toHost(m) { m.from = N.myId; if (N.hostConn && N.hostConn.open) sendC(N.hostConn, m); else if (N.bc) try { N.bc.postMessage(m); } catch (e) { /* 무시 */ } }
  N.send = (m) => { if (N.role === 'host') broadcast(Object.assign({ src: N.myId }, m)); else if (N.role === 'guest') toHost(Object.assign({}, m)); };
  N.host = async (nick) => {
    N.leave(); N.role = 'host'; N.players = [{ id: N.myId, name: nick }];
    for (let k = 0; k < 3 && !N.peer; k++) { N.code = genCode(); try { N.peer = await openPeer(PREFIX + N.code); } catch (e) { if (!(e && e.type === 'unavailable-id')) break; } }
    if (N.role !== 'host') return '';
    if (!N.code) N.code = genCode(); openBc(N.code);
    if (N.peer) { N.peer.on('connection', (c) => { c.on('data', (m) => onHost(m, c)); c.on('close', () => { if (c.pid) drop(c.pid); }); }); try { if (window.BioRelay && BioRelay.setInfo) BioRelay.setInfo(N.peer, { name: nick + '의 방', playing: false }); } catch (e) { /* 무시 */ } }
    N.online = !!N.peer; N.emit('lobby'); return N.code;
  };
  function onHost(m, c) {
    if (!m || !m.t) return; const pid = m.from; if (!pid) return; N.seen.set(pid, performance.now());
    const reply = (r) => { if (c) sendC(c, r); else if (N.bc) try { N.bc.postMessage(Object.assign({ to: pid }, r)); } catch (e) { /* 무시 */ } };
    if (m.t === 'hello') {
      if (m.v !== VER) return reply({ t: 'deny', why: '게임 버전이 달라요. 새로고침해 주세요.' });
      if (c) { c.pid = pid; N.conns.set(pid, c); }
      if (!N.players.find((p) => p.id === pid)) { if (N.locked) return reply({ t: 'deny', why: '이미 대결이 시작됐어요.' }); if (N.players.length >= MAXP) return reply({ t: 'deny', why: '방이 가득 찼어요 (1:1 대결).' }); N.players.push({ id: pid, name: String(m.name || '친구').slice(0, 8) }); }
      broadcast({ t: 'lobby', players: N.players, code: N.code }); N.emit('lobby'); return;
    }
    if (m.t === 'bye') return drop(pid); if (m.t === 'ping') return;
    if (!N.players.find((p) => p.id === pid)) return; N.emit(m.t, m);
  }
  function drop(pid) { N.conns.delete(pid); N.seen.delete(pid); const i = N.players.findIndex((p) => p.id === pid); if (i >= 0) { N.players.splice(i, 1); broadcast({ t: 'lobby', players: N.players, code: N.code }); N.emit('left', { id: pid }); N.emit('lobby'); } }
  N.join = async (code, nick) => {
    N.leave(); code = String(code || '').trim().toUpperCase(); if (!/^[A-Z0-9]{3,6}$/.test(code)) { N.emit('fail', { why: '방 코드를 확인해 주세요' }); return; }
    N.code = code; N.role = 'guest'; openBc(code); const tk = N.tk = (N.tk || 0) + 1, no = () => { if (N.tk === tk && N.role === 'guest' && !N.lastHost) { N.leave(); N.emit('fail', { why: '방 [' + code + ']을 찾지 못했어요' }); } }; const hello = () => toHost({ t: 'hello', v: VER, name: nick }); hello();
    openPeer().then((p) => { if (N.role !== 'guest') { try { p.destroy(); } catch (e) { /* 무시 */ } return; } if (N.tk !== tk) { try { p.destroy(); } catch (e) { /* 무시 */ } return; } N.peer = p; p.on('error', (e) => { if (e && e.type === 'peer-unavailable') no(); }); N.hostConn = p.connect(PREFIX + code, { reliable: true }); N.hostConn.on('open', hello); N.hostConn.on('data', onGuest); N.hostConn.on('close', () => { if (N.role === 'guest') N.emit('lost', {}); }); }).catch(() => { /* 같은 브라우저(BroadcastChannel)로만 */ });
    setTimeout(no, 12000);
  };
  function onGuest(m) { if (!m || !m.t) return; if (m.src === N.myId) return; N.lastHost = performance.now(); if (m.t === 'deny') { N.leave(); N.emit('fail', { why: m.why }); return; } if (m.t === 'lobby') { N.players = m.players; N.emit('lobby'); return; } N.emit(m.t, m); }
  N.leave = () => {
    if (N.role === 'guest') toHost({ t: 'bye' }); if (N.role === 'host') broadcast({ t: 'deny', why: '방장이 방을 닫았어요.' });
    try { if (N.peer) N.peer.destroy(); } catch (e) { /* 무시 */ } try { if (N.bc) N.bc.close(); } catch (e) { /* 무시 */ }
    N.peer = null; N.hostConn = null; N.bc = null; N.conns.clear(); N.seen.clear(); N.role = null; N.code = ''; N.locked = false; N.lastHost = 0; N.players = [];
  };
  setInterval(() => { if (N.role === 'guest') toHost({ t: 'ping' }); if (N.role === 'host') { const now = performance.now(); for (const [pid, t] of N.seen) if (now - t > 15000) drop(pid); } }, 3000);
  addEventListener('beforeunload', () => N.leave()); addEventListener('pagehide', () => { if (N.role) N.leave(); });
  return N;
})();
window.SKETCH.net = NET;
})();
