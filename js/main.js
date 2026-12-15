// Menüs, Spielschleife und Netzwerk-Ablauf
'use strict';
(() => {
  const cv = document.getElementById('game'), ctx = cv.getContext('2d'), ui = document.getElementById('ui');
  let mode = 'menu';            // menu | play
  let role = null;              // host | client | local
  let myHero = 'ritter', hero2 = 'robo', roomCode = null;
  let sendT = 0, atkSeq = 0, spSeq = 0, lastAtk = 0, lastSp = 0, paused = false, startLevel = 0;
  const params = new URLSearchParams(location.search);

  // ---------- Hilfen ----------
  function el(html) { ui.innerHTML = html; ui.querySelectorAll('[data-say]').forEach(b => b.addEventListener('mouseenter', () => Sound.say(b.dataset.say))); return ui; }
  function on(sel, fn) { const b = ui.querySelector(sel); if (b) b.addEventListener('click', e => { Sound.init(); Sound.play('click'); fn(e); }); }
  function resize() {
    const dpr = window.devicePixelRatio || 1;
    cv.width = Math.floor(innerWidth * dpr); cv.height = Math.floor(innerHeight * dpr);
  }
  addEventListener('resize', resize); resize();

  // ---------- Bildschirme ----------
  function titleScreen() {
    mode = 'menu'; role = null; Net.close();
    el(`<div class="screen">
      <h1>⭐ Sternkristall-Helden ⭐</h1>
      <p class="hint">Ein Abenteuer für zwei Helden!</p>
      <div class="row">
        <button class="btn green" id="b-host" data-say="Neues Spiel starten">🏰 Spiel starten</button>
        <button class="btn orange" id="b-join" data-say="Mitspielen">🤝 Mitspielen</button>
      </div>
      <button class="btn small" id="b-local" data-say="Zu zweit an einem Computer">👥 Zu zweit an einem PC</button>
    </div>`);
    on('#b-host', () => heroSelect('host'));
    on('#b-join', () => heroSelect('client'));
    on('#b-local', () => heroSelect('local'));
    Sound.music(null);
  }

  function heroSelect(r, second) {
    role = r;
    const title = r === 'local' ? (second ? 'Spieler 2: Wähle deinen Helden!' : 'Spieler 1: Wähle deinen Helden!') : 'Wähle deinen Helden!';
    let sel = second ? hero2 : myHero;
    el(`<div class="screen"><h2>${title}</h2>
      <div class="heroes">${HERO_KEYS.map(k => `<div class="hero-card" data-h="${k}"><canvas width="150" height="160"></canvas>${HEROES[k].name}</div>`).join('')}</div>
      <button class="btn green" id="b-ok" data-say="Los gehts!">✔ Los!</button>
      <button class="btn small" id="b-back">⬅ Zurück</button></div>`);
    Sound.say(title);
    const cards = [...ui.querySelectorAll('.hero-card')];
    const mark = () => cards.forEach(c => c.classList.toggle('sel', c.dataset.h === sel));
    cards.forEach(c => c.addEventListener('click', () => { Sound.init(); sel = c.dataset.h; mark(); Sound.play('coin'); Sound.say(HEROES[sel].say); }));
    mark();
    const t0 = performance.now();
    const anim = () => {
      if (!document.body.contains(cards[0])) return;
      const t = (performance.now() - t0) / 1000;
      cards.forEach(c => {
        const cc = c.querySelector('canvas').getContext('2d'); cc.clearRect(0, 0, 150, 160);
        cc.save(); cc.translate(75, 150); cc.scale(2, 2);
        const isSel = c.dataset.h === sel;
        Art.hero(cc, 0, 0, { hero: c.dataset.h, fx: 1, moving: isSel, atkT: isSel ? Math.max(0, Math.sin(t * 3)) : 0, inv: 0 }, t);
        cc.restore();
      });
      requestAnimationFrame(anim);
    };
    anim();
    keyNav = k => {
      const i = HERO_KEYS.indexOf(sel);
      if (k === 'ArrowRight' || k === 'KeyD') { sel = HERO_KEYS[(i + 1) % 4]; mark(); Sound.say(HEROES[sel].say); }
      if (k === 'ArrowLeft' || k === 'KeyA') { sel = HERO_KEYS[(i + 3) % 4]; mark(); Sound.say(HEROES[sel].say); }
      if (k === 'Enter' || k === 'Space') ui.querySelector('#b-ok').click();
    };
    on('#b-back', () => titleScreen());
    on('#b-ok', () => {
      keyNav = null;
      if (second) { hero2 = sel; startGame('local'); return; }
      myHero = sel;
      if (r === 'local') heroSelect('local', true);
      else if (r === 'host') hostLobby();
      else if (params.get('raum')) joinRoom(params.get('raum'));
      else codeEntry();
    });
  }
  let keyNav = null;
  addEventListener('keydown', e => { if (keyNav) keyNav(e.code); });

  function hostLobby(again) {
    roomCode = (!again && localStorage.getItem('koop-raum')) || Net.newCode();
    localStorage.setItem('koop-raum', roomCode);
    const saved = +(localStorage.getItem('koop-level') || 0);
    const link = location.origin + location.pathname + '?raum=' + roomCode + (params.get('peerhost') ? '&peerhost=' + params.get('peerhost') : '');
    el(`<div class="screen"><h2>Dein Raum-Code:</h2>
      <div class="code">${roomCode}</div>
      <p class="hint">Sag deinem Freund diesen Code. Oder schick ihm den Link:</p>
      <div class="link" id="link">${link}</div>
      <button class="btn small" id="b-copy">📋 Link kopieren</button>
      <div class="status" id="st"><span class="spin">⏳</span> Verbinde mit dem Internet...</div>
      <div class="row">
        <button class="btn small" id="b-solo">Schon mal allein losgehen</button>
        ${saved > 0 && LEVELS[saved] ? `<button class="btn small orange" id="b-cont">Weiter bei: ${LEVELS[saved].name}</button>` : ''}
        <button class="btn small" id="b-back">⬅ Zurück</button>
      </div></div>`);
    on('#b-copy', () => { navigator.clipboard && navigator.clipboard.writeText(link); ui.querySelector('#b-copy').textContent = '✔ Kopiert!'; });
    on('#b-back', () => titleScreen());
    on('#b-solo', () => startGame('host'));
    on('#b-cont', () => { startLevel = saved; ui.querySelector('#b-cont').textContent = '✔ ' + LEVELS[saved].name; });
    const st = () => ui.querySelector('#st');
    Net.host(roomCode, {
      status: s => {
        if (mode === 'play') return netStatusInGame(s);
        if (!st()) return;
        if (s === 'waiting') st().innerHTML = '<span class="spin">⏳</span> Warte auf deinen Freund...';
        else if (s === 'taken') { Net.close(); hostLobby(true); }
        else if (s === 'busy') st().innerHTML = '<span class="spin">⏳</span> Raum wird vorbereitet...';
        else if (s === 'server') st().innerHTML = '⚠ Keine Verbindung zum Internet-Dienst. Versuche es gleich nochmal.';
        else if (s === 'connected') st().innerHTML = '✔ Verbunden!';
      },
      open: () => { Net.send({ t: 'welcome', hero: myHero }); },
      msg: hostMsg,
      close: () => { const G = Game.G; if (G && mode === 'play') { G.players[1].here = false; G.banner = { title: 'Verbindung weg', sub: 'Warte auf deinen Freund...', t: 3.2 }; } },
    });
  }
  function hostMsg(m) {
    if (m.t === 'hello') {
      lastAtk = m.a | 0; lastSp = m.s | 0;
      hero2 = HEROES[m.hero] ? m.hero : 'robo';
      if (mode !== 'play') startGame('host');
      const G = Game.G, p2 = G.players[1], p1 = G.players[0];
      p2.hero = hero2; p2.here = true; p2.down = false; p2.hp = Math.max(p2.hp, 3);
      p2.x = p2.tx = p1.x; p2.y = p2.ty = p1.y; p2.tp++;
      G.banner = { title: 'Dein Freund ist da!', sub: HEROES[hero2].name + ' spielt mit!', t: 3.2 };
      Sound.say('Dein Freund ist da!'); Sound.play('revive');
    } else if (m.t === 'i' && mode === 'play') {
      const G = Game.G, p = G.players[1];
      if (!p.here) return;
      if (!p.down && typeof m.x === 'number' && m.tp === p.tp) { p.tx = m.x; p.ty = m.y; }
      p.fx = m.fx; p.ax = m.ax; p.ay = m.ay; p.moving = !!m.mv;
      if (m.a > lastAtk) { lastAtk = m.a; if (m.tp === p.tp) { p.x = p.tx; p.y = p.ty; } Game.attack(p); }
      if (m.s > lastSp) { lastSp = m.s; Game.special(p); }
    }
  }

  function codeEntry() {
    let code = '';
    el(`<div class="screen"><h2>Gib den Code ein:</h2>
      <div class="code-boxes"><div></div><div></div><div></div><div></div></div>
      <div class="pad">${[1,2,3,4,5,6,7,8,9].map(n => `<button class="btn" data-n="${n}">${n}</button>`).join('')}
      <button class="btn orange" data-n="del">⌫</button><button class="btn" data-n="0">0</button><button class="btn green" data-n="ok">✔</button></div>
      <button class="btn small" id="b-back">⬅ Zurück</button></div>`);
    Sound.say('Gib den Code von deinem Freund ein!');
    const boxes = [...ui.querySelectorAll('.code-boxes div')];
    const show = () => boxes.forEach((b, i) => b.textContent = code[i] || '');
    const press = n => {
      Sound.init(); Sound.play('click');
      if (n === 'del') code = code.slice(0, -1);
      else if (n === 'ok') { if (code.length === 4) { keyNav = null; joinRoom(code); } return; }
      else if (code.length < 4) { code += n; Sound.say(n); }
      show();
    };
    ui.querySelectorAll('[data-n]').forEach(b => b.addEventListener('click', () => press(b.dataset.n)));
    keyNav = k => { const m = k.match(/^(Digit|Numpad)(\d)$/); if (m) press(m[2]); if (k === 'Backspace') press('del'); if (k === 'Enter' || k === 'NumpadEnter') press('ok'); };
    on('#b-back', () => { keyNav = null; titleScreen(); });
  }

  function joinRoom(code) {
    roomCode = code;
    try { const q = new URLSearchParams(location.search); q.set('raum', code); history.replaceState(null, '', '?' + q.toString()); } catch (e) {}
    el(`<div class="screen"><h2>Raum ${code}</h2><div class="status" id="st"><span class="spin">⏳</span> Verbinde...</div>
      <button class="btn small" id="b-back">⬅ Zurück</button></div>`);
    on('#b-back', () => titleScreen());
    const st = () => ui.querySelector('#st');
    Net.join(code, {
      status: s => {
        if (mode === 'play') return netStatusInGame(s);
        if (!st()) return;
        if (s === 'noroom') st().innerHTML = '<span class="spin">⏳</span> Raum noch nicht da... Hat dein Freund das Spiel gestartet? Ich versuche es weiter.';
        else if (s === 'server') st().innerHTML = '⚠ Keine Verbindung zum Internet-Dienst. Ich versuche es weiter...';
        else if (s === 'connecting') st().innerHTML = '<span class="spin">⏳</span> Verbinde...';
        else if (s === 'connected') st().innerHTML = '✔ Verbunden!';
      },
      open: () => Net.send({ t: 'hello', hero: myHero, a: atkSeq, s: spSeq }),
      msg: m => {
        if (m.t === 'welcome') {
          if (mode !== 'play') {
            Game.create('client', [m.hero, myHero], 1);
            mode = 'play'; role = 'client'; ui.innerHTML = ''; addTopButtons();
          }
          Game.G.players[0].hero = m.hero;
        } else if (m.t === 's' && mode === 'play') { Game.G.hostPaused = !!m.pz; Game.applySnapshot(m); }
      },
    });
  }
  function netStatusInGame(s) {
    const G = Game.G; if (!G) return;
    if (s === 'lost') G.banner = { title: 'Verbindung weg...', sub: 'Ich versuche es weiter', t: 3.2 };
    if (s === 'connected') G.banner = { title: 'Wieder verbunden!', sub: '', t: 2 };
  }

  function startGame(r) {
    role = r;
    const heroes = r === 'local' ? [myHero, hero2] : [myHero, hero2];
    const G = Game.create(r, heroes, 0);
    if (r === 'host') G.players[1].here = false;
    Game.load(startLevel);
    lastAtk = 0; lastSp = 0;
    mode = 'play'; ui.innerHTML = ''; addTopButtons();
  }
  function addTopButtons() {
    const d = document.createElement('div'); d.className = 'topbtns'; d.style.top = 'auto'; d.style.bottom = '10px';
    d.innerHTML = `<button class="btn small" id="b-pause" title="Pause (Esc)">⏸</button>`;
    ui.appendChild(d);
    d.querySelector('#b-pause').addEventListener('click', togglePause);
  }
  function togglePause() {
    if (mode !== 'play') return;
    paused = !paused;
    if (!paused) { ui.querySelector('.screen') && ui.querySelector('.screen').remove(); return; }
    const s = document.createElement('div'); s.className = 'screen see-through';
    s.innerHTML = `<h2>Pause</h2>
      <div class="keys"><div><b>Laufen:</b> <span class="key">W</span><span class="key">A</span><span class="key">S</span><span class="key">D</span> oder Pfeile</div>
      <div><b>Angreifen:</b> <span class="key">Leertaste</span></div><div><b>Team-Kraft:</b> <span class="key">E</span></div></div>
      ${role === 'host' || role === 'client' ? `<p class="hint">Raum-Code: <b>${roomCode || '-'}</b></p>` : ''}
      <div class="row"><button class="btn green" id="p-go">▶ Weiter</button>
      <button class="btn small" id="p-mus">🎵 Musik: ${Sound.musicOn ? 'an' : 'aus'}</button>
      <button class="btn small" id="p-say">🗣 Vorlesen: ${Sound.speakOn ? 'an' : 'aus'}</button></div>
      <button class="btn small orange" id="p-menu">🏠 Hauptmenü</button>`;
    ui.appendChild(s);
    s.querySelector('#p-go').onclick = togglePause;
    s.querySelector('#p-mus').onclick = e => { e.target.textContent = '🎵 Musik: ' + (Sound.toggleMusic() ? 'an' : 'aus'); };
    s.querySelector('#p-say').onclick = e => { e.target.textContent = '🗣 Vorlesen: ' + (Sound.toggleSpeak() ? 'an' : 'aus'); };
    s.querySelector('#p-menu').onclick = () => { paused = false; mode = 'menu'; titleScreen(); };
  }
  addEventListener('keydown', e => { if (e.code === 'Escape' || e.code === 'KeyP') togglePause(); });

  // ---------- Spielschleife ----------
  let last = performance.now(), lastRaf = 0;
  function frame(now) { lastRaf = now; tick(now, true); requestAnimationFrame(frame); }
  // Wenn das Fenster des Gastgebers im Hintergrund ist, läuft die Welt trotzdem weiter
  try {
    const W = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),33)'], { type: 'text/javascript' })));
    W.onmessage = () => { const n = performance.now(); if (role === 'host' && mode === 'play' && n - lastRaf > 100) tick(n, false); };
  } catch (e) {}
  function tick(now, draw) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const dpr = window.devicePixelRatio || 1;
    const sc = Math.min(cv.width / VIEW_W, cv.height / VIEW_H);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.setTransform(sc, 0, 0, sc, (cv.width - VIEW_W * sc) / 2, (cv.height - VIEW_H * sc) / 2);
    if (mode === 'play' && Game.G && Game.G.lv >= 0) {
      const G = Game.G;
      if (!paused) step(G, dt);
      else if (role === 'host' && Net.connected) { sendT -= dt; if (sendT <= 0) { sendT = 0.05; const s = Game.snapshot(); s.pz = 1; Net.send(s); } }
      if (draw) {
        Game.render(ctx, paused ? 0 : dt);
        if (G.won) drawWin(G);
        if (role === 'client' && (!Net.connected || G.hostPaused)) overlay(Net.connected ? 'Pause' : 'Warte auf deinen Freund...');
      }
    }
    if (draw) Input.endFrame();
  }
  function overlay(txt) {
    ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 40px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(txt, VIEW_W / 2, VIEW_H / 2);
  }
  function tryAttack(p, inp) {
    if (inp.atk && p.cd <= 0 && !p.down) { p.cd = HEROES[p.hero].cd; return true; }
    return false;
  }
  function step(G, dt) {
    if (role === 'local') {
      const a = Input.read('left', 0), b = Input.read('right', 1);
      Game.controlPlayer(G.players[0], a, dt); Game.controlPlayer(G.players[1], b, dt);
      if (tryAttack(G.players[0], a)) Game.attack(G.players[0]);
      if (tryAttack(G.players[1], b)) Game.attack(G.players[1]);
      if (a.sp) Game.special(G.players[0]); if (b.sp) Game.special(G.players[1]);
      Game.updateWorld(dt);
    } else if (role === 'host') {
      const inp = Input.read('all', 0), p = G.players[0], p2 = G.players[1];
      Game.controlPlayer(p, inp, dt);
      if (tryAttack(p, inp)) Game.attack(p);
      if (inp.sp) Game.special(p);
      p2.inv -= dt; if (p2.atkT > 0) p2.atkT = Math.max(0, p2.atkT - dt * 5);
      if (p2.here && !p2.down) { const k = Math.min(1, dt * 15); p2.x = U.lerp(p2.x, p2.tx, k); p2.y = U.lerp(p2.y, p2.ty, k); }
      Game.updateWorld(dt);
      sendT -= dt;
      if (sendT <= 0 && Net.connected) { sendT = 0.05; Net.send(Game.snapshot()); }
      else if (!Net.connected) G.outEvents = [];
    } else if (role === 'client') {
      const inp = Input.read('all', 0), p = G.players[G.myIdx];
      Game.controlPlayer(p, inp, dt);
      if (tryAttack(p, inp)) { p.atkT = 1; atkSeq++; Sound.play(HEROES[p.hero].atk === 'schwert' ? 'swing' : HEROES[p.hero].atk === 'laser' ? 'shoot' : 'fire'); }
      if (inp.sp) spSeq++;
      Game.smooth(dt);
      sendT -= dt;
      if (sendT <= 0 || inp.atk || inp.sp) { sendT = 0.033; Net.send({ t: 'i', x: Math.round(p.x), y: Math.round(p.y), fx: p.fx, ax: +p.ax.toFixed(2), ay: +p.ay.toFixed(2), mv: p.moving ? 1 : 0, a: atkSeq, s: spSeq, tp: p.tp }); }
    }
  }
  function drawWin(G) {
    const c = ctx;
    c.fillStyle = 'rgba(0,0,30,0.6)'; c.fillRect(0, 0, VIEW_W, VIEW_H);
    c.textAlign = 'center'; c.font = 'bold 64px sans-serif'; c.lineWidth = 8; c.strokeStyle = '#000';
    c.strokeText('IHR SEID HELDEN!', VIEW_W / 2, 220); c.fillStyle = '#ffe066'; c.fillText('IHR SEID HELDEN!', VIEW_W / 2, 220);
    c.font = 'bold 28px sans-serif'; c.fillStyle = '#fff'; c.fillText('Bald gibt es neue Welten...', VIEW_W / 2, 280);
    c.fillText('💎 ' + G.gems + ' Kristalle gesammelt', VIEW_W / 2, 330);
  }

  requestAnimationFrame(frame);
  titleScreen();
  if (params.get('raum')) { Sound.say(''); heroSelect('client'); }
  // Testhilfe: ?test=local startet sofort lokal, ?level=n wählt das Level
  if (params.get('level')) startLevel = +params.get('level') || 0;
  if (params.get('test') === 'local') { myHero = 'ritter'; hero2 = 'dino'; startGame('local'); }
})();
