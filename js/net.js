// Verbindung zwischen zwei PCs übers Internet: WebRTC (PeerJS).
// Der kostenlose PeerJS-Vermittlungsdienst stellt nur den Kontakt her, danach reden die Browser direkt
// (oder über den PeerJS-TURN-Server, falls ein Router das verhindert). Keine Installation nötig.
'use strict';
const Net = (() => {
  const PREFIX = 'yukikoop-v1-raum-';
  let peer = null, conn = null, handlers = {}, role = null, code = null, retryT = null, closedByUs = false;
  let lastRx = 0, connT = 0, takenTries = 0, everOpen = false;
  const status = s => handlers.status && handlers.status(s);

  // Nur zum Testen: ?peerhost=127.0.0.1:9000 nutzt einen eigenen Vermittlungsserver
  function opts() {
    const ph = new URLSearchParams(location.search).get('peerhost');
    let o = { debug: 1 };
    if (ph) { const [host, port] = ph.split(':'); o = { debug: 1, host, port: +port || 9000, path: '/myapp', secure: false, config: { iceServers: [] } }; }
    // Nur zum Testen: ?relay=1 erzwingt den Umweg über einen TURN-Server (prüft, ob strenge Router klappen würden)
    if (new URLSearchParams(location.search).get('relay')) o.config = { iceTransportPolicy: 'relay', iceServers: [{ urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' }] };
    return o;
  }
  function setupConn(c) {
    conn = c; connT = Date.now();
    c.on('open', () => { if (conn !== c) { try { c.close(); } catch (e) {} return; } lastRx = Date.now(); everOpen = true; status('connected'); handlers.open && handlers.open(); });
    c.on('data', d => { if (conn !== c) return; lastRx = Date.now(); handlers.msg && handlers.msg(d); });
    c.on('close', () => { if (conn === c) { conn = null; status('lost'); handlers.close && handlers.close(); if (role === 'client' && !closedByUs) retryJoin(); } });
    c.on('error', e => console.warn('Verbindung:', e && e.type));
  }
  function makePeer(id) {
    const p = id ? new Peer(id, opts()) : new Peer(opts());
    p.on('disconnected', () => { if (!closedByUs && !p.destroyed) setTimeout(() => { try { if (!p.destroyed) p.reconnect(); } catch (e) {} }, 1500); });
    return p;
  }
  // ---------- Notfall-Umweg: wenn WebRTC nicht durchkommt (sehr strenge Router), laufen die Nachrichten
  // über einen öffentlichen MQTT-Briefkasten (WebSocket). Nur Spieldaten, keine persönlichen Daten.
  const qs = new URLSearchParams(location.search);
  const BROKERS = qs.get('mqtthost') ? [qs.get('mqtthost')] : ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
  const TOPIC = 'yukikoop-v1/';
  let mqLoad = null, mqClients = [], relayMode = false;
  function loadMqtt() {
    if (window.mqtt) return Promise.resolve();
    if (!mqLoad) mqLoad = new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = 'vendor/mqtt.min.js'; sc.onload = res; sc.onerror = rej; document.head.appendChild(sc); });
    return mqLoad;
  }
  function mqConnect(url, onMsg, subs) {
    const cl = mqtt.connect(url, { reconnectPeriod: 3000, connectTimeout: 8000, clean: true, keepalive: 20 });
    cl.on('connect', () => subs.forEach(t => cl.subscribe(t, { qos: 0 })));
    cl.on('message', (topic, buf) => { let d; try { d = JSON.parse(buf.toString()); } catch (e) { return; } if (!d || typeof d !== 'object' || Array.isArray(d)) return; try { onMsg(d, cl, topic); } catch (e) { console.warn('Umweg:', e); } });
    cl.on('error', () => {});
    mqClients.push(cl); return cl;
  }
  function mqStop() { for (const cl of mqClients) { try { cl.end(true); } catch (e) {} } mqClients = []; relayMode = false; hostRelayCode = null; relayGen++; }
  let hostRelayCode = null, relayGen = 0;
  // Pseudo-Verbindung mit derselben Schnittstelle wie eine PeerJS-Verbindung
  function relayConn(cl, outTopic, myId) {
    const ev = {};
    const c = { open: false, relay: true, on(n, f) { ev[n] = f; },
      send(obj) { if (c.open) { obj.mq = myId; try { cl.publish(outTopic, JSON.stringify(obj), { qos: 0 }); } catch (e) {} } },
      close() { if (!c.open) return; c.open = false; try { cl.publish(outTopic, JSON.stringify({ t: 'mq-bye', mq: myId })); } catch (e) {} ev.close && ev.close(); },
      _emit(n, d) { ev[n] && ev[n](d); } };
    return c;
  }
  // Gastgeber: hört immer zusätzlich im Briefkasten seines Raums
  function hostRelay() {
    if (hostRelayCode === code) return;
    hostRelayCode = code; const g = relayGen;
    loadMqtt().then(() => {
      if (g !== relayGen || closedByUs || role !== 'host') return;
      const inT = TOPIC + code + '/zum-gastgeber';
      for (const url of BROKERS) mqConnect(url, (d, cl) => {
        if (closedByUs) return;
        if (d.t === 'mq-hi' && d.mq) {
          if (conn && conn.relay && conn.peerId === d.mq) return;
          if (conn && !conn.relay && (conn.open || Date.now() - connT < 8000)) return; // direkte Verbindung (auch frisch im Aufbau) hat Vorrang
          if (conn) { const o = conn; conn = null; try { o.close(); } catch (e) {} }
          const rc = relayConn(cl, TOPIC + code + '/zum-gast/' + d.mq, 'h'); rc.peerId = d.mq;
          setupConn(rc); rc.open = true; relayMode = true; rc._emit('open');
        } else if (conn && conn.relay && d.mq === conn.peerId) {
          if (d.t === 'mq-bye') { const o = conn; o.open = false; o._emit('close'); }
          else o_data(d);
        }
      }, [inT]);
    }).catch(() => {});
  }
  function o_data(d) { if (conn && conn.relay) { delete d.mq; conn._emit('data', d); } }
  // Gast: Umweg starten (nach Zeitüberschreitung oder mit ?mqtt=1)
  function clientRelay() {
    if (relayMode || closedByUs) return;
    relayMode = true; status('relay');
    try { if (peer) peer.destroy(); } catch (e) {} peer = null; clearTimeout(retryT);
    if (conn) { const o = conn; conn = null; try { o.close(); } catch (e) {} }
    const myId = 'g' + Math.random().toString(36).slice(2, 9);
    const g = relayGen;
    loadMqtt().then(() => {
      if (g !== relayGen || closedByUs) return;
      let chosen = null;
      const inT = TOPIC + code + '/zum-gast/' + myId, outT = TOPIC + code + '/zum-gastgeber';
      // Hallo über alle Briefkästen; genommen wird der, über den der Gastgeber zuerst antwortet
      BROKERS.forEach(url => {
        const cl = mqConnect(url, d => {
          if (closedByUs || g !== relayGen) return;
          if (!chosen) {
            if (d.t === 'mq-bye') return;
            chosen = cl; for (const o of mqClients) if (o !== cl) { try { o.end(true); } catch (e) {} }
            const rc = relayConn(cl, outT, myId); setupConn(rc);
            rc.open = true; lastRx = Date.now(); rc._emit('open');
          }
          if (cl !== chosen || !conn || !conn.relay) return;
          if (d.t === 'mq-bye') { if (conn.open) { conn.open = false; conn._emit('close'); } return; }
          o_data(d);
        }, [inT]);
        const hi = setInterval(() => { if (closedByUs || g !== relayGen || chosen) return clearInterval(hi); if (cl.connected) try { cl.publish(outT, JSON.stringify({ t: 'mq-hi', mq: myId })); } catch (e) {} }, 1500);
      });
    }).catch(() => status('server'));
  }
  function host(roomCode, h) {
    handlers = h; role = 'host'; code = roomCode; closedByUs = false;
    const p = peer = makePeer(PREFIX + code);
    hostRelay();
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
  let joinStart = 0;
  function join(roomCode, h) {
    handlers = h; role = 'client'; code = roomCode; closedByUs = false;
    if (!joinStart) joinStart = Date.now();
    if (qs.get('mqtt') || relayMode) { if (!relayMode) clientRelay(); return; }
    const p = peer = makePeer();
    p.on('open', () => connectNow());
    p.on('error', err => {
      if (err.type === 'peer-unavailable') { status('noroom'); joinStart = Date.now(); }
      else if (err.type === 'network' || err.type === 'server-error' || err.type === 'socket-error') status('server');
      else console.warn('Peer-Fehler:', err.type);
      retryJoin();
    });
  }
  function connectNow() {
    if (closedByUs) return;
    if (relayMode) { relayMode = false; mqStop(); return clientRelay(); }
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
    } else if (role === 'client' && !relayMode && joinStart && Date.now() - joinStart > 20000 && !everOpen) {
      clientRelay();
    } else if (role === 'client' && conn && !relayMode && Date.now() - connT > 15000) {
      const c = conn; conn = null; try { c.close(); } catch (e) {} retryJoin();
    }
  }, 2000);
  function send(obj) { if (conn && conn.open) { try { conn.send(obj); } catch (e) {} } }
  function close() { const c = conn; conn = null; closedByUs = true; try { c && c.close(); } catch (e) {} mqStop(); joinStart = 0; everOpen = false; clearTimeout(retryT); try { peer && peer.destroy(); } catch (e) {} conn = null; peer = null; }
  addEventListener('pagehide', () => { try { conn && conn.relay && conn.close(); } catch (e) {} });
  function newCode() { return String(Math.floor(1000 + Math.random() * 9000)); }
  return { host, join, send, close, newCode, get connected() { return !!(conn && conn.open); }, get slow() { return !!(conn && conn.relay); } };
})();
