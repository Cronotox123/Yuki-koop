// Verbindung zwischen zwei PCs übers Internet: WebRTC (PeerJS).
// Der kostenlose PeerJS-Vermittlungsdienst stellt nur den Kontakt her, danach reden die Browser direkt
// (oder über den PeerJS-TURN-Server, falls ein Router das verhindert). Keine Installation nötig.
'use strict';
const Net = (() => {
  const PREFIX = 'yukikoop-v1-raum-';
  let peer = null, conn = null, handlers = {}, role = null, code = null, retryT = null, closedByUs = false;
  let lastRx = 0, connT = 0, takenTries = 0;
  const status = s => handlers.status && handlers.status(s);

  // Nur zum Testen: ?peerhost=127.0.0.1:9000 nutzt einen eigenen Vermittlungsserver
  function opts() {
    const ph = new URLSearchParams(location.search).get('peerhost');
    // Nur zum Testen: ?relay=1 erzwingt den Umweg über den TURN-Server (prüft, ob strenge Router klappen würden)
    if (new URLSearchParams(location.search).get('relay')) return { debug: 1, config: { iceTransportPolicy: 'relay', iceServers: [{ urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' }] } };
    if (!ph) return { debug: 1 };
    const [host, port] = ph.split(':');
    return { debug: 1, host, port: +port || 9000, path: '/myapp', secure: false, config: { iceServers: [] } };
  }
  function setupConn(c) {
    conn = c; connT = Date.now();
    c.on('open', () => { if (conn !== c) { try { c.close(); } catch (e) {} return; } lastRx = Date.now(); status('connected'); handlers.open && handlers.open(); });
    c.on('data', d => { if (conn !== c) return; lastRx = Date.now(); handlers.msg && handlers.msg(d); });
    c.on('close', () => { if (conn === c) { conn = null; status('lost'); handlers.close && handlers.close(); if (role === 'client' && !closedByUs) retryJoin(); } });
    c.on('error', e => console.warn('Verbindung:', e && e.type));
  }
  function makePeer(id) {
    const p = id ? new Peer(id, opts()) : new Peer(opts());
    p.on('disconnected', () => { if (!closedByUs && !p.destroyed) setTimeout(() => { try { if (!p.destroyed) p.reconnect(); } catch (e) {} }, 1500); });
    return p;
  }
  function host(roomCode, h) {
    handlers = h; role = 'host'; code = roomCode; closedByUs = false;
    const p = peer = makePeer(PREFIX + code);
    p.on('open', () => { takenTries = 0; status('waiting'); });
    p.on('connection', c => {
      if (conn && conn !== c) { const o = conn; conn = null; try { o.close(); } catch (e) {} }
      setupConn(c);
    });
    p.on('error', err => {
      if (err.type === 'unavailable-id') {
        // Nach einem Neuladen hält der Dienst den alten Raum noch kurz fest: ein paar Mal mit demselben Code probieren
        if (++takenTries <= 5) { status('busy'); try { p.destroy(); } catch (e) {} setTimeout(() => { if (!closedByUs && peer === p) host(code, handlers); }, 3000); return; }
        takenTries = 0; status('taken'); return;
      }
      if (err.type === 'network' || err.type === 'server-error' || err.type === 'socket-error') status('server');
      else console.warn('Peer-Fehler:', err.type);
      if (p.destroyed && !closedByUs && peer === p) setTimeout(() => { if (!closedByUs && peer === p) host(code, handlers); }, 3000);
    });
  }
  function join(roomCode, h) {
    handlers = h; role = 'client'; code = roomCode; closedByUs = false;
    const p = peer = makePeer();
    p.on('open', () => connectNow());
    p.on('error', err => {
      if (err.type === 'peer-unavailable') status('noroom');
      else if (err.type === 'network' || err.type === 'server-error' || err.type === 'socket-error') status('server');
      else console.warn('Peer-Fehler:', err.type);
      retryJoin();
    });
  }
  function connectNow() {
    if (closedByUs) return;
    if (!peer || peer.destroyed) return join(code, handlers);
    if (!peer.open) return retryJoin();
    if (conn && !conn.open) { const o = conn; conn = null; try { o.close(); } catch (e) {} }
    status('connecting');
    setupConn(peer.connect(PREFIX + code, { reliable: true, serialization: 'json' }));
  }
  function retryJoin() { clearTimeout(retryT); retryT = setTimeout(() => { if (!conn || !conn.open) connectNow(); }, 3000); }
  // Lebenszeichen: tote Verbindungen schnell erkennen und neu verbinden
  setInterval(() => {
    if (closedByUs) return;
    if (conn && conn.open) {
      send({ t: 'ping' });
      if (Date.now() - lastRx > 10000) { try { conn.close(); } catch (e) {} }
    } else if (role === 'client' && conn && Date.now() - connT > 15000) {
      const c = conn; conn = null; try { c.close(); } catch (e) {} retryJoin();
    }
  }, 2000);
  function send(obj) { if (conn && conn.open) { try { conn.send(obj); } catch (e) {} } }
  function close() { closedByUs = true; clearTimeout(retryT); try { conn && conn.close(); } catch (e) {} try { peer && peer.destroy(); } catch (e) {} conn = null; peer = null; }
  function newCode() { return String(Math.floor(1000 + Math.random() * 9000)); }
  return { host, join, send, close, newCode, get connected() { return !!(conn && conn.open); } };
})();
