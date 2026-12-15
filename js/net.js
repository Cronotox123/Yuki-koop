// Verbindung zwischen zwei PCs übers Internet: WebRTC (PeerJS).
// Der kostenlose PeerJS-Vermittlungsdienst stellt nur den Kontakt her, danach reden die Browser direkt
// (oder über den PeerJS-TURN-Server, falls ein Router das verhindert). Keine Installation nötig.
'use strict';
const Net = (() => {
  const PREFIX = 'yukikoop-v1-raum-';
  let peer = null, conn = null, handlers = {}, role = null, code = null, retryT = null, closedByUs = false;
  const status = s => handlers.status && handlers.status(s);

  function setupConn(c) {
    conn = c;
    c.on('open', () => { status('connected'); handlers.open && handlers.open(); });
    c.on('data', d => handlers.msg && handlers.msg(d));
    c.on('close', () => { if (conn === c) { conn = null; status('lost'); handlers.close && handlers.close(); if (role === 'client' && !closedByUs) retryJoin(); } });
    c.on('error', () => {});
  }
  // Nur zum Testen: ?peerhost=127.0.0.1:9000 nutzt einen eigenen Vermittlungsserver
  function opts() {
    const ph = new URLSearchParams(location.search).get('peerhost');
    if (!ph) return { debug: 1 };
    const [host, port] = ph.split(':');
    return { debug: 1, host, port: +port || 9000, path: '/myapp', secure: false, config: { iceServers: [] } };
  }
  function makePeer(id) {
    const p = id ? new Peer(id, opts()) : new Peer(opts());
    p.on('disconnected', () => { if (!closedByUs && !p.destroyed) setTimeout(() => { try { p.reconnect(); } catch (e) {} }, 1500); });
    return p;
  }
  function host(roomCode, h) {
    handlers = h; role = 'host'; code = roomCode; closedByUs = false;
    peer = makePeer(PREFIX + code);
    peer.on('open', () => status('waiting'));
    peer.on('connection', c => {
      if (conn && conn.open) { try { conn.close(); } catch (e) {} }
      setupConn(c);
    });
    peer.on('error', err => {
      if (err.type === 'unavailable-id') { status('taken'); }
      else if (err.type === 'network' || err.type === 'server-error' || err.type === 'socket-error') status('server');
      else status('error:' + err.type);
    });
  }
  function join(roomCode, h) {
    handlers = h; role = 'client'; code = roomCode; closedByUs = false;
    peer = makePeer();
    peer.on('open', () => connectNow());
    peer.on('error', err => {
      if (err.type === 'peer-unavailable') { status('noroom'); retryJoin(); }
      else if (err.type === 'network' || err.type === 'server-error' || err.type === 'socket-error') { status('server'); retryJoin(); }
      else status('error:' + err.type);
    });
  }
  function connectNow() {
    if (!peer || peer.destroyed) return;
    status('connecting');
    setupConn(peer.connect(PREFIX + code, { reliable: true, serialization: 'json' }));
  }
  function retryJoin() { clearTimeout(retryT); retryT = setTimeout(() => { if (!conn || !conn.open) connectNow(); }, 3000); }
  function send(obj) { if (conn && conn.open) { try { conn.send(obj); } catch (e) {} } }
  function close() { closedByUs = true; clearTimeout(retryT); try { conn && conn.close(); } catch (e) {} try { peer && peer.destroy(); } catch (e) {} conn = null; peer = null; }
  function newCode() { return String(Math.floor(1000 + Math.random() * 9000)); }
  return { host, join, send, close, newCode, get connected() { return !!(conn && conn.open); } };
})();
