// Menüs, Spielschleife und Netzwerk-Ablauf
'use strict';
(() => {
  const cv = document.getElementById('game'), ctx = cv.getContext('2d'), ui = document.getElementById('ui');
  let mode = 'menu';            // menu | play
  let role = null;              // host | client | local
  let myHero = 'mecha', hero2 = 'dino', roomCode = null;
  let myHat = localStorage.getItem('koop-hut') || 'none', hat2 = 'none';
  let sendT = 0, atkSeq = 0, spSeq = 0, lastAtk = 0, lastSp = 0, paused = false, startLevel = -1;
  const params = new URLSearchParams(location.search);
  Input.attachTouch(cv);
  // Handy: beim ersten Antippen Vollbild und quer (wo der Browser es erlaubt)
  addEventListener('pointerup', e => {
    if (e.pointerType !== 'touch' || document.fullscreenElement || !document.documentElement.requestFullscreen) return;
    document.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(() => { try { screen.orientation.lock('landscape').catch(() => {}); } catch (er) {} }).catch(() => {});
  });

  // ---------- Hilfen ----------
  function el(html) { ui.innerHTML = html; return ui; }
  function on(sel, fn) { const b = ui.querySelector(sel); if (b) b.addEventListener('click', e => { Sound.init(); Sound.play('click'); fn(e); }); }
  // Auflösung: nie mehr als nötig (sehr große Bildschirme werden gedeckelt), bei Ruckeln automatisch etwas weniger
  let quality = 1, slowT = 0, fastT = 0, noBlur = false, ups = 0;
  function resize() {
    const dpr = window.devicePixelRatio || 1, cap = Math.min(1, 2400 / (innerWidth * dpr), 1500 / (innerHeight * dpr));
    const k = dpr * cap * quality;
    cv.width = Math.max(320, Math.floor(innerWidth * k)); cv.height = Math.max(180, Math.floor(innerHeight * k));
  }
  function watchSpeed(gap) {
    if (mode !== 'play' || gap > 200 || document.hidden) return;
    if (gap > 26) { slowT += gap; fastT = 0; } else { slowT = Math.max(0, slowT - gap * 0.5); fastT = gap < 21 ? fastT + gap : Math.max(0, fastT - 200); }
    // läuft es lange flüssig, wird die Auflösung wieder etwas feiner
    if (fastT > 20000 && quality < 1 && ups < 2) { fastT = 0; ups++; quality = Math.min(1, quality / 0.8); resize(); } // höchstens zweimal, damit es nicht hin und her springt
    if (slowT > 2500) { slowT = 0;
      if (!noBlur) { noBlur = true; window.LOWFX = true; Object.defineProperty(ctx, 'shadowBlur', { configurable: true, get: () => 0, set: () => {} }); }
      else if (quality > 0.55) { quality = Math.max(0.55, quality * 0.8); resize(); }
    }
  }
  addEventListener('resize', resize); resize();

  // ---------- Bildschirme ----------
  function titleScreen() {
    mode = 'menu'; role = null; Net.close(); keyNav = null; paused = false;
    el(`<div class="screen see-through title">
      <h1>🦖 Dino-Robo-Rangers 🤖</h1>
      <p class="hint">🦖 + 🤖 = ⭐</p>
      <div class="row">
        <button class="btn green" id="b-host">🏰 Spiel starten</button>
        <button class="btn orange" id="b-join">🤝 Mitspielen</button>
      </div>
      <div class="row"><button class="btn small" id="b-local">👥 Zu zweit an einem PC</button>
      <button class="btn small" id="b-story">📖</button><button class="btn small" id="b-album">📒</button><button class="btn small" id="b-dorf">🏡</button><button class="btn small" id="b-reset" title="Von vorn anfangen">🔄</button></div>
    </div>`);
    // Zurücksetzen: zweimal tippen (zweiter Tipp innerhalb von 4 s bestätigt)
    let resetArm = 0;
    on('#b-reset', () => {
      const b = ui.querySelector('#b-reset'); Sound.init();
      if (Date.now() - resetArm > 4000) { resetArm = Date.now(); b.textContent = '🔄 ✔ ?'; b.classList.add('orange'); Sound.play('click'); setTimeout(() => { if (document.body.contains(b) && Date.now() - resetArm >= 3900) { b.textContent = '🔄'; b.classList.remove('orange'); } }, 4000); return; }
      try { for (const k of ['koop-max', 'koop-schatz', 'koop-hut', 'koop-album', 'koop-story', 'koop-dorf', 'koop-dorf-besuch', 'koop-folger', 'koop-kids', 'koop-dorf-wellen']) localStorage.removeItem(k); } catch (e) {}
      myHat = 'none'; hat2 = 'none'; Sound.play('portal'); titleScreen();
    });
    on('#b-host', () => withStory(() => heroSelect('host')));
    on('#b-join', () => withStory(() => heroSelect('client')));
    on('#b-story', () => story(() => titleScreen()));
    on('#b-album', () => albumScreen());
    on('#b-dorf', () => dorfScreen());
    on('#b-local', () => heroSelect('local'));
    Sound.music(null);
  }

  // Bilder-Geschichte ohne Worte (beim allerersten Start, danach über 📖)
  let storyT0 = 0, storyDone = null;
  function withStory(next) { let seen = false; try { seen = !!localStorage.getItem('koop-story'); } catch (e) {} if (seen) next(); else story(next); }
  function story(next) {
    try { localStorage.setItem('koop-story', '1'); } catch (e) {}
    mode = 'story'; storyT0 = performance.now(); storyDone = () => { storyDone = null; mode = 'menu'; next(); };
    el(`<div class="topbtns" style="top:auto;bottom:3%;right:3%"><button class="btn small" id="b-skip">⏭</button></div>`);
    on('#b-skip', () => storyDone && storyDone());
    Sound.music('wald');
  }
  function drawStory(t) {
    const c = ctx, W = VIEW_W, H = VIEW_H;
    const sky = c.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, t < 4 ? '#8fd3ff' : t < 8 ? '#5a4a8a' : t < 12 ? '#8fd3ff' : '#ffb36b'); sky.addColorStop(1, '#e8f7ff');
    c.fillStyle = sky; c.fillRect(0, 0, W, H);
    c.fillStyle = '#4c3a6b'; c.beginPath(); c.moveTo(560, 330); c.lineTo(700, 140); c.lineTo(840, 330); c.fill();
    c.fillStyle = '#5cbf4a'; c.fillRect(0, 320, W, H - 320); c.fillStyle = '#4aa83c'; for (let i = 0; i < 12; i++) Art.circle(c, 40 + i * 85, 330, 34, '#3f9a36');
    const enemy = (type, x, y, s, fx) => { c.save(); c.translate(x, y); c.scale(s * (fx || 1), s); try { Art.enemy(c, { type, x: 0, y: 0, z: 0, fx: 1, dirx: 1, diry: 0, id: 1, hp: 1, maxHp: 1, state: 'walk', hurt: 0, rage: 0, r: 40 }, t); } catch (e) {} c.restore(); };
    const fade = Math.min(1, (t % 4) * 3, (4 - (t % 4)) * 3);
    c.globalAlpha = t >= 16 ? 1 : Math.max(0.15, fade);
    if (t < 4) {
      // 1: Dino-Babys spielen glücklich, dann kommt der Robo-Kaiser
      for (let i = 0; i < 4; i++) Art.pet(c, 200 + i * 90, 430, i % 2 ? 'trici' : 'baby', t + i, true);
      Art.heartShape(c, 330, 340 + Math.sin(t * 4) * 6, 14, '#ff3d6e', '#fff');
      enemy('kaiser', W + 120 - Math.min(1, t / 2.5) * 360, 450, 0.9, -1);
    } else if (t < 8) {
      // 2: die Babys sind eingesperrt, Roboter klauen die Sternkristalle
      for (let i = 0; i < 3; i++) Art.cage(c, 150 + i * 90, 386, 3, t, i % 2 ? 'trici' : 'baby');
      enemy('kaiser', 640, 450 + Math.sin(t * 10) * 4, 0.9, -1);
      for (let i = 0; i < 3; i++) { const x = 380 + ((t - 4) * 160 + i * 120) % 600; enemy('schrottbot', x, 470, 1, 1); Art.star(c, x, 418, 16, 7, '#ffe066', '#c79100'); }
    } else if (t < 12) {
      // 3: der Dorf-Opa sucht die Babys, die haben sich überall versteckt
      Dorf.hut(c, 150, 400, 0.9, '#c98a4a');
      Dorf.opa(c, 300, 460, t, 'idle');
      for (let i = 0; i < 4; i++) {
        const bx = 470 + i * 110, by = 440 + (i % 2) * 30, peek = Math.max(0, Math.sin(t * 2 + i * 1.6));
        c.save(); c.beginPath(); c.rect(bx - 40, by - 80, 80, 66); c.clip(); Art.pet(c, bx, by - 34 + (1 - peek) * 36, i % 2 ? 'trici' : 'baby', t + i, false); c.restore();
        Art.bush(c, bx - 24, by - 40);
        if (peek > 0.6) { Art.circle(c, bx + 22, by - 70, 13, '#fff', '#333', 1.5); c.font = 'bold 17px sans-serif'; c.textAlign = 'center'; c.fillStyle = '#e05050'; c.fillText('?', bx + 22, by - 64); }
      }
      // Opa guckt suchend hin und her
      Art.circle(c, 340 + Math.sin(t * 3) * 10, 330, 18, 'rgba(255,255,255,0.8)', '#333', 1.5); c.font = 'bold 18px sans-serif'; c.textAlign = 'center'; c.fillStyle = '#333'; c.fillText('🦕?', 340 + Math.sin(t * 3) * 10, 336);
    } else {
      // 4: die Helden kommen!
      const k = Math.min(1, (t - 12) / 1.5);
      HERO_KEYS.forEach((h, i) => Art.hero(c, -100 + k * (240 + i * 150), 460 - Math.abs(Math.sin(t * 8 + i)) * 10, { hero: h, fx: 1, moving: true, atkT: (t * 2 + i * 0.3) % 1, inv: 0 }, t + i));
      if (t > 13.5) { c.textAlign = 'center'; c.font = 'bold 64px sans-serif'; c.lineWidth = 8; c.strokeStyle = '#000'; c.strokeText('⭐ LOS! ⭐', W / 2, 200); c.fillStyle = '#ffe066'; c.fillText('⭐ LOS! ⭐', W / 2, 200); }
    }
    c.globalAlpha = 1;
    // Fortschritts-Punkte
    for (let i = 0; i < 4; i++) Art.circle(c, W / 2 - 45 + i * 30, H - 24, 8, Math.floor(t / 4) === i ? '#ffe066' : 'rgba(255,255,255,0.5)', '#333', 2);
  }
  // Das Dino-Dorf zum Anschauen (aus dem Menü)
  let dorfT0 = 0, dorfInfo = null;
  cv.addEventListener('pointerdown', e => {
    const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * VIEW_W, y = (e.clientY - r.top) / r.height * VIEW_H;
    if (mode === 'dorf' && dorfInfo) { Sound.init(); Dorf.click(x, y, 4.6 + (performance.now() - dorfT0) / 1000, dorfInfo); }
    else if (mode === 'play' && Game.G && Game.G.dorf) Dorf.click(x, y, Game.G.dorf.st, Game.G.dorf);
  });
  function dorfScreen() {
    let n = 0, v = 0; try { n = +(localStorage.getItem('koop-dorf') || 0) || 0; v = +(localStorage.getItem('koop-dorf-besuch') || 0) || 0; } catch (e) {}
    Dorf.loadWaves(); mode = 'dorf'; dorfT0 = performance.now(); dorfInfo = { before: n, add: 0, visit: v + 1, final: false, heroes: [], menu: true };
    el(`<div class="topbtns" style="top:auto;bottom:3%;left:3%;right:auto"><button class="btn small" id="b-back">⬅</button></div>`);
    on('#b-back', () => titleScreen());
    Sound.music('dorf');
  }
  // Sammel-Album: was auf diesem PC schon geschafft wurde (nur Bilder und Zahlen)
  function albumScreen() {
    const a = Album.get(), bank = Bank.get();
    const bosses = [['megabot', 0.42], ['lavarex', 0.42], ['frostbot', 0.42], ['krake', 0.42], ['blitzwolke', 0.42], ['steingolem', 0.42], ['kapitaen', 0.42], ['sandwurm', 0.42], ['kaiser', 0.42], ['ufoboss', 0.42]];
    let dorfN = 0, found = 0; try { dorfN = +(localStorage.getItem('koop-dorf') || 0) || 0; const rec = JSON.parse(localStorage.getItem('koop-kids') || '{}'); for (const k in rec) found += Math.min(10, rec[k]); } catch (e) {}
    el(`<div class="screen"><h2>📒</h2>
      <div class="row album bosses">${bosses.map(([b]) => `<div class="hero-card ${a.boss[b] ? '' : 'locked'}" data-b="${b}"><canvas width="150" height="160"></canvas>${a.boss[b] ? '🏆 ' + a.boss[b] : '❔'}</div>`).join('')}</div>
      <div class="row album"><div class="hero-card" data-pet="baby"><canvas width="150" height="160"></canvas>× ${a.baby}</div><div class="hero-card" data-pet="trici"><canvas width="150" height="160"></canvas>× ${a.trici}</div>
      <div class="hero-card"><div style="font-size:54px;margin-top:30px">💎</div>${bank}</div>
      <div class="hero-card"><div style="font-size:54px;margin-top:30px">🎩</div>${HATS.filter(h => h.id !== 'none' && h.cost <= bank).length} / ${HATS.length - 1}</div>
      <div class="hero-card" id="b-adorf" style="cursor:pointer"><div style="font-size:54px;margin-top:30px">🏡</div>🦕 ${dorfN}</div>
      <div class="hero-card"><div style="font-size:54px;margin-top:30px">🔍</div>🦕 ${found} / ${LEVELS.length * 10}</div></div>
      <button class="btn small" id="b-back">⬅ Zurück</button></div>`);
    on('#b-back', () => titleScreen());
    on('#b-adorf', () => dorfScreen());
    const t0 = performance.now();
    const anim = () => {
      if (!ui.querySelector('.album')) return;
      const t = (performance.now() - t0) / 1000;
      ui.querySelectorAll('[data-b]').forEach(card => { const c = card.querySelector('canvas').getContext('2d'); c.clearRect(0, 0, 150, 160); const sc = { megabot: 0.75, lavarex: 0.55, frostbot: 0.55, krake: 0.5, blitzwolke: 0.45, steingolem: 0.42, kapitaen: 0.45, sandwurm: 0.42, kaiser: 0.52, ufoboss: 0.6 }[card.dataset.b] || 0.5; c.save(); c.translate(75, 150); c.scale(sc, sc); try { Art.enemy(c, { type: card.dataset.b, x: 0, y: 0, z: 0, fx: 1, dirx: 1, diry: 0, id: 1, hp: 1, maxHp: 1, state: 'walk', hurt: 0, rage: 0, r: 40 }, t); } catch (e) {} c.restore(); });
      ui.querySelectorAll('[data-pet]').forEach(card => { const c = card.querySelector('canvas').getContext('2d'); c.clearRect(0, 0, 150, 160); c.save(); c.translate(75, 120); c.scale(2.2, 2.2); Art.pet(c, 0, 0, card.dataset.pet, t, true); c.restore(); });
      requestAnimationFrame(anim);
    };
    anim();
  }
  function heroSelect(r, second) {
    role = r;
    const title = r === 'local' ? (second ? 'Spieler 2: Wähle deinen Helden!' : 'Spieler 1: Wähle deinen Helden!') : 'Wähle deinen Helden!';
    let sel = second ? hero2 : myHero, hsel = second ? hat2 : myHat;
    const bank = Bank.get();
    if (!HATS.some(h => h.id === hsel && h.cost <= bank)) hsel = 'none';
    el(`<div class="screen"><h2>${title}</h2>
      <div class="heroes">${HERO_KEYS.map(k => `<div class="hero-card" data-h="${k}"><canvas width="150" height="160"></canvas>${HEROES[k].name}</div>`).join('')}</div>
      <div class="hats">${HATS.map(h => `<div class="hat-card ${h.cost > bank ? 'locked' : ''}" data-hat="${h.id}"><canvas width="70" height="60"></canvas><span>${h.cost > bank ? '🔒 💎' + h.cost : h.id === 'none' ? '✖' : '✔'}</span></div>`).join('')}</div>
      <div class="bank">💎 ${bank}</div>
      ${r !== 'client' && !second ? `<div class="row" id="diff"><button class="btn small" data-easy="1">🐣</button><button class="btn small" data-easy="0">🦖</button><button class="btn small" id="b-aim" title="Ziel-Hilfe">🎯</button></div>` : ''}
      <button class="btn green" id="b-ok">✔ Los!</button>
      <button class="btn small" id="b-back">⬅ Zurück</button></div>`);
    const cards = [...ui.querySelectorAll('.hero-card')];
    const hatCards = [...ui.querySelectorAll('.hat-card')];
    const mark = () => { cards.forEach(c => c.classList.toggle('sel', c.dataset.h === sel)); hatCards.forEach(c => c.classList.toggle('sel', c.dataset.hat === hsel)); };
    hatCards.forEach(c => c.addEventListener('click', () => { Sound.init(); if (c.classList.contains('locked')) { Sound.play('hurt'); return; } hsel = c.dataset.hat; mark(); Sound.play('coin'); }));
    cards.forEach(c => c.addEventListener('click', () => { Sound.init(); sel = c.dataset.h; mark(); Sound.play('coin'); }));
    mark();
    const markDiff = () => { let e = '0'; try { e = localStorage.getItem('koop-easy') === '1' ? '1' : '0'; } catch (x) {} ui.querySelectorAll('[data-easy]').forEach(b => b.classList.toggle('orange', b.dataset.easy === e)); };
    ui.querySelectorAll('[data-easy]').forEach(b => b.addEventListener('click', () => { Sound.init(); Sound.play('click'); try { localStorage.setItem('koop-easy', b.dataset.easy); } catch (x) {} markDiff(); }));
    markDiff();
    const aimBtn = ui.querySelector('#b-aim');
    const markAim = () => { if (!aimBtn) return; let easy = false, on = true; try { easy = localStorage.getItem('koop-easy') === '1'; on = easy || localStorage.getItem('koop-aim') !== '0'; } catch (x) {} aimBtn.classList.toggle('orange', on); aimBtn.style.opacity = easy ? 0.6 : 1; };
    if (aimBtn) aimBtn.addEventListener('click', () => { Sound.init(); Sound.play('click'); try { if (localStorage.getItem('koop-easy') === '1') return; localStorage.setItem('koop-aim', localStorage.getItem('koop-aim') === '0' ? '1' : '0'); } catch (x) {} markAim(); });
    ui.querySelectorAll('[data-easy]').forEach(b => b.addEventListener('click', markAim));
    markAim();
    const t0 = performance.now();
    const anim = () => {
      if (!document.body.contains(cards[0])) return;
      const t = (performance.now() - t0) / 1000;
      cards.forEach(c => {
        const cc = c.querySelector('canvas').getContext('2d'); cc.clearRect(0, 0, 150, 160);
        cc.save(); cc.translate(75, 152); cc.scale(1.45, 1.45);
        const isSel = c.dataset.h === sel;
        Art.hero(cc, 0, 0, { hero: c.dataset.h, hat: isSel ? hsel : 'none', fx: 1, moving: isSel, atkT: isSel ? Math.max(0, Math.sin(t * 3)) : 0, inv: 0 }, t);
        cc.restore();
      });
      hatCards.forEach(c => { const cc = c.querySelector('canvas').getContext('2d'); cc.clearRect(0, 0, 70, 60); if (c.dataset.hat === 'none') { cc.fillStyle = '#fff'; cc.font = 'bold 30px sans-serif'; cc.textAlign = 'center'; cc.fillText('–', 35, 42); return; } cc.save(); cc.translate(35, 46); cc.scale(1.6, 1.6); Art.hat(cc, c.dataset.hat, 0, 0, t); cc.restore(); });
      requestAnimationFrame(anim);
    };
    anim();
    keyNav = k => {
      const i = HERO_KEYS.indexOf(sel);
      if (k === 'ArrowRight' || k === 'KeyD') { sel = HERO_KEYS[(i + 1) % 4]; mark(); Sound.play('click'); }
      if (k === 'ArrowLeft' || k === 'KeyA') { sel = HERO_KEYS[(i + 3) % 4]; mark(); Sound.play('click'); }
      if (k === 'Enter' || k === 'Space') ui.querySelector('#b-ok').click();
    };
    on('#b-back', () => { params.delete('raum'); titleScreen(); });
    on('#b-ok', () => {
      keyNav = null;
      if (second) { hero2 = sel; hat2 = hsel; startGame('local'); return; }
      myHero = sel; myHat = hsel; localStorage.setItem('koop-hut', myHat);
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
    const maxLv = Math.min(LEVELS.length - 1, +(localStorage.getItem('koop-max') || 0));
    if (startLevel < 0 || startLevel > maxLv) { startLevel = LEVELS[maxLv].bonus ? 0 : maxLv; if (startLevel) while (startLevel > 0 && LEVELS[startLevel - 1].world === LEVELS[maxLv].world) startLevel--; }
    let rec = {}; try { rec = JSON.parse(localStorage.getItem('koop-kids') || '{}'); } catch (e) {}
    const kidTag = L => rec[L.id] ? `<span class="kidtag${rec[L.id] >= 10 ? ' full' : ''}">🦕${rec[L.id] >= 10 ? '✔' : rec[L.id]}</span>` : '';
    let beaten = {}; try { beaten = Album.get().boss || {}; } catch (e) {}
    const worlds = () => { const out = []; LEVELS.forEach((L, i) => { const last = out[out.length - 1]; if (last && LEVELS[last[0]].world === L.world) last.push(i); else out.push([i]); }); return out; };
    const wIcon = L => ({ lava: '🌋', eis: '❄️', meer: '🐠', wolken: '☁️', tempel: '🗿', pirat: '🏴‍☠️', wueste: '🌵', burg: '🏰', bonus: '🎁', weltall: '🚀' }[L.world] || '🌴');
    const gIcon = L => L.boss ? '👑' : ({ race: '🏁', treasure: '💰', fossil: '🦴', paint: '🎨', herd: '👣', targets: '🎯', eggs: '🥚', parts: '⚙️', rescue: '🦕', ball: '⚽', lights: '🔥', thieves: '🏃', waves: '🛡️', escape: '🤖', gems: '💎' }[L.goal] || '⭐');
    const icon = L => L.boss ? '👑' : ({ race: '🏁', treasure: '💰', fossil: '🦴', paint: '🎨', herd: '👣', targets: '🎯', eggs: '🥚', parts: '⚙️', rescue: '🦕', ball: '⚽', lights: '🔥', thieves: '🏃', waves: '🛡️', escape: '🤖', gems: '💎' }[L.goal] || '') + ({ lava: '🌋', eis: '❄️', meer: '🐠', wolken: '☁️', tempel: '🗿', pirat: '🏴‍☠️', wueste: '🌵', burg: '🏰', bonus: '🎁', weltall: '🚀' }[L.world] || '🌴');
    const link = location.origin + location.pathname + '?raum=' + roomCode + (params.get('peerhost') ? '&peerhost=' + params.get('peerhost') : '');
    el(`<div class="screen"><h2>Dein Raum-Code:</h2>
      <div class="code">${roomCode}</div>
      <p class="hint">Sag deinem Freund diesen Code. Oder schick ihm den Link:</p>
      <div class="link" id="link">${link}</div>
      <button class="btn small" id="b-copy">📋 Link kopieren</button>
      ${maxLv > 0 ? `<div id="lvls">${worlds().map(w => `<div class="wbox${w.some(i => i <= maxLv) ? '' : ' locked'}"><span class="wico">${wIcon(LEVELS[w[0]])}${w.some(i => LEVELS[i].boss && beaten[LEVELS[i].boss]) ? '<b class="wcup">🏆</b>' : ''}</span>${w.map(i => i > maxLv ? `<button class="btn small locked" disabled>🔒</button>` : `<button class="btn small ${i === startLevel ? 'orange' : ''}" data-lv="${i}">${gIcon(LEVELS[i])}<sub>${i + 1}</sub>${kidTag(LEVELS[i])}</button>`).join('')}</div>`).join('')}</div>` : ''}
      <div class="status" id="st"><span class="spin">⏳</span> Verbinde mit dem Internet...</div>
      <div class="row">
        <button class="btn small" id="b-solo">Schon mal allein losgehen</button>
        <button class="btn small" id="b-back">⬅ Zurück</button>
      </div></div>`);
    on('#b-copy', () => { navigator.clipboard && navigator.clipboard.writeText(link); ui.querySelector('#b-copy').textContent = '✔ Kopiert!'; });
    on('#b-back', () => titleScreen());
    on('#b-solo', () => startGame('host'));
    ui.querySelectorAll('[data-lv]').forEach(b => b.addEventListener('click', () => { Sound.init(); Sound.play('click'); startLevel = +b.dataset.lv; ui.querySelectorAll('[data-lv]').forEach(x => x.classList.toggle('orange', x === b)); }));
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
      open: () => { Net.send({ t: 'welcome', hero: myHero, v: GAME_VERSION }); },
      msg: hostMsg,
      close: () => { const G = Game.G; if (G && mode === 'play') { G.players[1].here = false; G.banner = { title: 'Verbindung weg', sub: 'Warte auf deinen Freund...', t: 3.2 }; } },
    });
  }
  function hostMsg(m) {
    if (m.t === 'hello') {
      if (!checkVersion(m.v, 'host')) return;
      lastAtk = m.a | 0; lastSp = m.s | 0;
      hero2 = Object.prototype.hasOwnProperty.call(HEROES, m.hero) ? m.hero : 'robo';
      if (mode !== 'play') startGame('host');
      const G = Game.G, p2 = G.players[1], p1 = G.players[0];
      p2.hero = hero2; p2.hat = typeof m.hat === 'string' ? m.hat : 'none'; p2.here = true; p2.down = false; p2.hp = Math.max(p2.hp, 3);
      const ox = Game.isFree(p1.x + 34, p1.y) ? 34 : Game.isFree(p1.x - 34, p1.y) ? -34 : 0;
      p2.x = p2.tx = p1.x + ox; p2.y = p2.ty = p1.y; p2.tp++;
      G.banner = { title: '🤝', sub: HEROES[hero2].name, t: 3.2 };
      Sound.play('revive');
    } else if (m.t === 'i' && mode === 'play') {
      const G = Game.G, p = G.players[1];
      if (!p.here) return;
      if (!p.down && typeof m.x === 'number' && m.tp === p.tp) { p.tx = m.x; p.ty = m.y; }
      p.fx = m.fx; p.ax = m.ax; p.ay = m.ay; p.moving = !!m.mv; p.jz = m.jz || 0;
      if (m.a > lastAtk) { lastAtk = m.a; if (m.tp === p.tp) { p.x = p.tx; p.y = p.ty; } Game.attack(p); }
      if (m.s > lastSp) { lastSp = m.s; Game.special(p); }
    } else if (m.t === 'e' && mode === 'play') {
      Game.emote(Game.G.players[1], m.n | 0);
    }
  }

  function codeEntry() {
    let code = '';
    el(`<div class="screen"><h2>Gib den Code ein:</h2>
      <div class="code-boxes"><div></div><div></div><div></div><div></div></div>
      <div class="pad">${[1,2,3,4,5,6,7,8,9].map(n => `<button class="btn" data-n="${n}">${n}</button>`).join('')}
      <button class="btn orange" data-n="del">⌫</button><button class="btn" data-n="0">0</button><button class="btn green" data-n="ok">✔</button></div>
      <button class="btn small" id="b-back">⬅ Zurück</button></div>`);
    const boxes = [...ui.querySelectorAll('.code-boxes div')];
    const show = () => boxes.forEach((b, i) => b.textContent = code[i] || '');
    const press = n => {
      Sound.init(); Sound.play('click');
      if (n === 'del') code = code.slice(0, -1);
      else if (n === 'ok') { if (code.length === 4) { keyNav = null; joinRoom(code); } return; }
      else if (code.length < 4) { code += n; }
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
        else if (s === 'relay') st().innerHTML = '<span class="spin">⏳</span> Verbinde über einen Umweg...';
        else if (s === 'connected') st().innerHTML = '✔ Verbunden!';
      },
      open: () => Net.send({ t: 'hello', hero: myHero, hat: myHat, a: atkSeq, s: spSeq, v: GAME_VERSION }),
      msg: m => {
        if (m.t === 'reload') { reloadFresh(); return; }
        if (m.t === 'welcome') {
          if (!checkVersion(m.v, 'client')) return;
          if (mode !== 'play') {
            Game.create('client', [m.hero, myHero], 1);
            Game.G.gems = -1; Game.G.players[1].hat = myHat;
            mode = 'play'; role = 'client'; ui.innerHTML = ''; addTopButtons();
          }
          Game.G.players[0].hero = m.hero;
        } else if (m.t === 's' && mode === 'play') { Game.G.hostPaused = !!m.pz; Game.applySnapshot(m); }
      },
    });
  }
  // Beide PCs müssen dieselbe Spiel-Version haben (sonst sind die Level verschieden)
  function reloadFresh() {
    try { const q = new URLSearchParams(location.search); q.set('neu', Date.now()); location.replace(location.pathname + '?' + q.toString()); } catch (e) { location.reload(); }
  }
  function checkVersion(v, me) {
    v = v | 0; if (v === GAME_VERSION) return true;
    if (v > GAME_VERSION) {
      // ich bin die alte Version: einmal frisch laden
      let tried = false; try { tried = sessionStorage.getItem('koop-neu') === String(v); sessionStorage.setItem('koop-neu', String(v)); } catch (e) {}
      if (!tried) { reloadFresh(); return false; }
      versionWarn('Dieser PC hat noch die alte Spiel-Version. Bitte hier Strg+F5 drücken.');
      return false;
    }
    // der Freund hat die alte Version
    if (me === 'host') Net.send({ t: 'reload' });
    versionWarn(me === 'host' ? 'Dein Freund hat noch die alte Spiel-Version. Bitte bei ihm Strg+F5 drücken, dann neu beitreten.' : 'Der Gastgeber hat noch die alte Spiel-Version. Bitte dort Strg+F5 drücken.');
    return false;
  }
  function versionWarn(txt) {
    const old = document.getElementById('verwarn'); if (old) old.remove();
    const d = document.createElement('div'); d.id = 'verwarn'; d.className = 'screen see-through';
    d.innerHTML = `<h2>🔄 ⚠</h2><p class="hint" style="font-size:22px">${txt}</p><div class="row"><button class="btn green" id="vw-r">🔄 Hier neu laden</button><button class="btn small" id="vw-x">✖</button></div>`;
    ui.appendChild(d);
    d.querySelector('#vw-r').onclick = reloadFresh; d.querySelector('#vw-x').onclick = () => d.remove();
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
    G.players[0].hat = myHat; if (r === 'local') G.players[1].hat = hat2;
    if (r === 'host') G.players[1].here = false;
    Game.load(Math.max(0, Math.min(LEVELS.length - 1, startLevel)));
    lastAtk = 0; lastSp = 0;
    mode = 'play'; ui.innerHTML = ''; addTopButtons();
  }
  function addTopButtons() {
    const d = document.createElement('div'); d.className = 'topbtns'; d.style.top = 'auto'; d.style.bottom = '10px';
    d.innerHTML = `<button class="btn small" id="b-pause" title="Pause (Esc)">⏸</button>`;
    ui.appendChild(d);
    d.querySelector('#b-pause').addEventListener('click', togglePause);
    // Handy: große Knöpfe für Team-Kraft und Gefühls-Blasen
    if (Input.isTouchDev) {
      const t = document.createElement('div'); t.className = 'touchbtns';
      t.innerHTML = `<button class="tbtn emo" data-e="1">❤️</button><button class="tbtn emo" data-e="2">👍</button><button class="tbtn emo" data-e="3">👋</button><button class="tbtn team" id="b-team">⚡</button>`;
      ui.appendChild(t);
      const tap = (b, fn) => b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); Sound.init(); fn(); });
      tap(t.querySelector('#b-team'), () => Input.pressSp());
      t.querySelectorAll('.emo').forEach(b => tap(b, () => Input.pressEmo(+b.dataset.e)));
    }
  }
  function togglePause() {
    if (mode !== 'play') return;
    paused = !paused;
    if (!paused) { ui.querySelector('.screen') && ui.querySelector('.screen').remove(); return; }
    const s = document.createElement('div'); s.className = 'screen see-through';
    s.innerHTML = `<h2>Pause</h2>
      <div class="keys"><div><b>Laufen:</b> <span class="key">W</span><span class="key">A</span><span class="key">S</span><span class="key">D</span> oder Pfeile</div>
      <div><b>Angreifen:</b> <span class="key">Leertaste</span></div><div><b>Super-Kraft:</b> <span class="key">E</span> oder <span class="padb">B</span></div></div>
      ${Input.isTouchDev ? `<div class="keys"><div>👆 ➜ 🦖💨</div><div>👆 <b>tipp</b> ➜ 💥</div><div><span class="key">⚡</span> ➜ ⭐</div></div>` : ''}
      ${role === 'host' || role === 'client' ? `<p class="hint">Raum-Code: <b>${roomCode || '-'}</b></p>` : ''}
      <div class="row"><button class="btn green" id="p-go">▶ Weiter</button>
      <button class="btn small" id="p-mus">🎵 Musik: ${Sound.musicOn ? 'an' : 'aus'}</button></div>
      <button class="btn small orange" id="p-menu">🏠 Hauptmenü</button>`;
    ui.appendChild(s);
    s.querySelector('#p-go').onclick = togglePause;
    s.querySelector('#p-mus').onclick = e => { e.target.textContent = '🎵 Musik: ' + (Sound.toggleMusic() ? 'an' : 'aus'); };
    s.querySelector('#p-menu').onclick = () => { paused = false; mode = 'menu'; titleScreen(); };
  }
  addEventListener('keydown', e => { if (e.code === 'Escape' || e.code === 'KeyP') togglePause(); });

  // ---------- Spielschleife ----------
  let last = performance.now(), lastRaf = 0;
  // Absturzschutz: ein Fehler in einem Bild darf das Spiel nie einfrieren
  function frame(now) { if (lastRaf) watchSpeed(now - lastRaf); lastRaf = now; try { tick(now, true); } catch (e) { console.error(e); } requestAnimationFrame(frame); }
  // Wenn das Fenster des Gastgebers im Hintergrund ist, läuft die Welt trotzdem weiter
  try {
    const W = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),33)'], { type: 'text/javascript' })));
    W.onmessage = () => { const n = performance.now(); if (role === 'host' && mode === 'play' && n - lastRaf > 100) { try { tick(n, false); } catch (e) { console.error(e); } } };
  } catch (e) {}
  // Gamepad: Start = Pause (im Spiel) bzw. Geschichte überspringen; im Menü Steuerkreuz/A wie Pfeiltasten/Enter
  const padPrev = {};
  function pollPadMenu() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (let i = 0; i < pads.length; i++) {
      const p = pads[i]; if (!p) continue;
      const b = k => !!(p.buttons[k] && p.buttons[k].pressed), pv = padPrev[i] || {};
      const now = { st: b(9), a: b(0), l: b(14), r: b(15), u: b(12), d: b(13) };
      const edge = k => now[k] && !pv[k];
      const key = code => { dispatchEvent(new KeyboardEvent('keydown', { code })); dispatchEvent(new KeyboardEvent('keyup', { code })); };
      if (edge('st')) { if (mode === 'play') togglePause(); else if (mode === 'story' && storyDone) storyDone(); }
      if (mode !== 'play') { if (edge('a')) key('Enter'); if (edge('l')) key('ArrowLeft'); if (edge('r')) key('ArrowRight'); if (edge('u')) key('ArrowUp'); if (edge('d')) key('ArrowDown'); }
      padPrev[i] = now;
    }
  }
  function tick(now, draw) {
    if (draw) { try { pollPadMenu(); } catch (e) {} }
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = Math.max(last, now);
    const dpr = window.devicePixelRatio || 1;
    const sc = Math.min(cv.width / VIEW_W, cv.height / VIEW_H);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.setTransform(sc, 0, 0, sc, (cv.width - VIEW_W * sc) / 2, (cv.height - VIEW_H * sc) / 2);
    Input.view = { sc, ox: (cv.width - VIEW_W * sc) / 2, oy: (cv.height - VIEW_H * sc) / 2 };
    { const G0 = Game.G; Input.active = mode === 'play' && !paused && !!G0 && !G0.dorf && !G0.won; if (G0) Input.myIdx = role === 'client' ? G0.myIdx : 0; }
    if (mode === 'menu' && draw) drawMenuBg(now / 1000);
    if (mode === 'dorf' && draw) { Dorf.draw(ctx, 4.6 + (now - dorfT0) / 1000, dorfInfo); }
    if (mode === 'story' && draw) { const st = (now - storyT0) / 1000; drawStory(Math.max(0, st)); if (st > 16.5 || (st > 1 && Input.anyPressed())) storyDone && storyDone(); }
    if (mode === 'play' && Game.G && Game.G.lv >= 0) {
      const G = Game.G;
      if (!paused) step(G, dt);
      else if (role === 'host' && Net.connected) { sendT -= dt; if (sendT <= 0) { sendT = Net.slow ? 0.1 : 0.05; const s = Game.snapshot(); s.pz = 1; Net.send(s); } }
      if (draw) {
        Game.render(ctx, paused ? 0 : dt);
        if (G.won) { drawWin(G); if (!ui.querySelector('#b-win')) { const d = document.createElement('div'); d.className = 'topbtns'; d.style.top = 'auto'; d.style.bottom = '3%'; d.style.right = 'auto'; d.style.left = '50%'; d.style.transform = 'translateX(-50%)'; d.innerHTML = '<button class="btn green" id="b-win">🏠</button>'; ui.appendChild(d); d.querySelector('#b-win').onclick = () => titleScreen(); } }
        if (role === 'client' && (!Net.connected || G.hostPaused)) overlay(Net.connected ? 'Pause' : 'Warte auf deinen Freund...');
      }
    }
    if (draw) Input.endFrame();
  }
  // Hintergrund im Menü: Dschungel mit Vulkan, die Helden laufen vor den bösen Robotern weg... und dann andersherum!
  function palm(c, x, y, h, lean, t, k) {
    // gebogener Stamm aus Ringen
    const tx = x + lean * h * 0.35, ty = y - h, sway = Math.sin(t * 1.2 + k) * 3;
    for (let i = 0; i <= 12; i++) {
      const q = i / 12, px = x + lean * h * 0.35 * q * q + sway * q, py = y - h * q, w = 11 - q * 4;
      c.fillStyle = i % 2 ? '#8a5a2e' : '#a06a36'; c.strokeStyle = '#3a2410'; c.lineWidth = 2;
      c.beginPath(); c.ellipse(px, py, w, h / 22, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    }
    const hx = tx + sway, hy = ty;
    // Wedel: gebogene, gefiederte Blätter
    const fronds = [[-2.9, 0.9], [-2.4, 1.05], [-1.9, 0.8], [-1.25, 0.75], [-0.6, 0.95], [-0.1, 1.05], [0.35, 0.85]];
    for (const [ang, L] of fronds) {
      const len = h * 0.62 * L, a = ang + Math.sin(t * 1.5 + k + ang) * 0.05;
      const ex = hx + Math.cos(a) * len, ey = hy + Math.sin(a) * len * 0.5 + len * 0.45;
      const mx = hx + Math.cos(a) * len * 0.55, my = hy + Math.sin(a) * len * 0.55 - len * 0.18;
      const P = q => [(1 - q) * (1 - q) * hx + 2 * (1 - q) * q * mx + q * q * ex, (1 - q) * (1 - q) * hy + 2 * (1 - q) * q * my + q * q * ey];
      const dark = ang < -1.5 || ang > 0.2;
      // Fiederblättchen
      for (let i = 1; i <= 14; i++) {
        const q = i / 15, [bx, by] = P(q), [nx2, ny2] = P(Math.min(1, q + 0.05)), dx = nx2 - bx, dy = ny2 - by, dl = Math.hypot(dx, dy) || 1;
        const px = -dy / dl, py = dx / dl, w = (Math.sin(q * Math.PI) * 0.8 + 0.25) * h * 0.13;
        for (const sd of [-1, 1]) {
          c.strokeStyle = '#163d17'; c.lineWidth = 6; c.lineCap = 'round';
          c.beginPath(); c.moveTo(bx, by); c.lineTo(bx + (px * sd + dx / dl * 0.6) * w, by + (py * sd + dy / dl * 0.6) * w + w * 0.35); c.stroke();
          c.strokeStyle = dark ? '#2f8a34' : '#46a83e'; c.lineWidth = 3.5;
          c.beginPath(); c.moveTo(bx, by); c.lineTo(bx + (px * sd + dx / dl * 0.6) * w, by + (py * sd + dy / dl * 0.6) * w + w * 0.35); c.stroke();
        }
      }
      c.lineCap = 'butt'; c.strokeStyle = '#2a5a1a'; c.lineWidth = 3; c.beginPath(); c.moveTo(hx, hy); c.quadraticCurveTo(mx, my, ex, ey); c.stroke();
      c.strokeStyle = '#8ccf5a'; c.lineWidth = 1.2; c.stroke();
    }
    for (const [ox, oy] of [[-6, 6], [5, 7], [0, 12]]) { Art.circle(c, hx + ox, hy + oy, 6, '#6b4220', '#2a1808', 1.5); Art.circle(c, hx + ox - 2, hy + oy - 2, 1.8, 'rgba(255,255,255,0.35)'); }
  }
  function fern(c, x, y, s, col) {
    c.fillStyle = col; c.strokeStyle = '#163d17'; c.lineWidth = 1.5;
    for (let i = -3; i <= 3; i++) { c.save(); c.translate(x, y); c.rotate(i * 0.38); c.beginPath(); c.ellipse(0, -s * 0.5, s * 0.13, s * 0.5, 0, 0, Math.PI * 2); c.fill(); c.stroke(); c.restore(); }
  }
  // Hintergrund im Menü: Sonnenuntergang im Urzeit-Dschungel mit Vulkan, vorne Dino und Robo, dazu die Helden-Jagd
  function drawMenuBg(t) {
    const c = ctx, W = VIEW_W, H = VIEW_H, g = c.createLinearGradient(0, 0, 0, H * 0.62);
    g.addColorStop(0, '#ff8a4c'); g.addColorStop(0.55, '#ffc27a'); g.addColorStop(1, '#ffe6a8');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    // Sonne
    const sg = c.createRadialGradient(250, 250, 10, 250, 250, 110); sg.addColorStop(0, 'rgba(255,250,200,1)'); sg.addColorStop(0.45, 'rgba(255,220,120,0.9)'); sg.addColorStop(1, 'rgba(255,200,120,0)');
    c.fillStyle = sg; c.beginPath(); c.arc(250, 250, 110, 0, Math.PI * 2); c.fill();
    // ferne Berge
    c.fillStyle = '#c9846a'; c.beginPath(); c.moveTo(0, 330); for (let x = 0; x <= W; x += 40) c.lineTo(x, 290 - Math.abs(Math.sin(x * 0.011)) * 60 - Math.sin(x * 0.031) * 12); c.lineTo(W, 330); c.fill();
    // Vulkan mit Verlauf und Lava
    const vx = 700, vg = c.createLinearGradient(0, 120, 0, 340); vg.addColorStop(0, '#5a3a36'); vg.addColorStop(1, '#3a2522');
    c.fillStyle = vg; c.strokeStyle = '#1d1210'; c.lineWidth = 3; c.beginPath(); c.moveTo(vx - 190, 340); c.quadraticCurveTo(vx - 70, 200, vx - 40, 130); c.lineTo(vx + 40, 130); c.quadraticCurveTo(vx + 70, 200, vx + 190, 340); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#ff6a1a'; c.beginPath(); c.moveTo(vx - 40, 130); c.lineTo(vx + 40, 130); c.lineTo(vx + 30, 165); c.quadraticCurveTo(vx + 20, 200, vx + 26, 240); c.quadraticCurveTo(vx + 6, 200, vx + 6, 160); c.lineTo(vx - 8, 175); c.quadraticCurveTo(vx - 18, 210, vx - 30, 225); c.quadraticCurveTo(vx - 26, 180, vx - 32, 150); c.closePath(); c.fill();
    c.shadowColor = '#ff8a1a'; c.shadowBlur = 25; c.fillStyle = '#ffcf3a'; c.beginPath(); c.ellipse(vx, 131, 38, 7, 0, 0, Math.PI * 2); c.fill(); c.shadowBlur = 0;
    for (let i = 0; i < 6; i++) { const q = ((t * 0.25 + i / 6) % 1); c.globalAlpha = 0.65 * (1 - q); Art.circle(c, vx + Math.sin(q * 5 + i) * 25 + q * 40, 115 - q * 150, 16 + q * 30, '#8a8a8a'); } c.globalAlpha = 1;
    // Hügel und Boden
    c.fillStyle = '#5fae42'; c.beginPath(); c.moveTo(0, 345); for (let x = 0; x <= W; x += 30) c.lineTo(x, 330 + Math.sin(x * 0.02) * 8); c.lineTo(W, H); c.lineTo(0, H); c.fill();
    const gg = c.createLinearGradient(0, 360, 0, H); gg.addColorStop(0, '#4fa83a'); gg.addColorStop(1, '#3a8a2c'); c.fillStyle = gg; c.fillRect(0, 370, W, H - 370);
    // Palmen hinten
    [[40, 345, 150, 0.5], [175, 350, 120, -0.4], [880, 345, 160, -0.55], [960, 352, 120, 0.3]].forEach(([x, y, h, l], k) => palm(c, x, y, h, l, t, k));
    for (let i = 0; i < 10; i++) fern(c, (i * 113 + 30) % W, 372 + (i % 3) * 4, 34, i % 2 ? '#3f9a3a' : '#2f8a34');
    // Helden-Jagd
    const dir = Math.floor(t / 8) % 2 ? -1 : 1, ph = (t % 8) / 8;
    const baseX = dir > 0 ? -300 + ph * (W + 600) : W + 300 - ph * (W + 600);
    HERO_KEYS.forEach((h, i) => Art.hero(c, baseX - dir * i * 70, 450 + (i % 2) * 14, { hero: h, fx: dir, moving: true, atkT: dir < 0 ? (t * 3 + i) % 1 : 0, inv: 0 }, t + i));
    for (let i = 0; i < 3; i++) Art.enemy(c, { type: i === 1 ? 'drohne' : 'schrottbot', x: baseX + dir * (180 + i * 60), y: 460 + i * 8, fx: -dir, id: i }, t);
    // die Baby-Dinos laufen hinter den Helden her
    for (let i = 0; i < 9; i++) Art.pet(c, baseX - dir * (300 + i * 34), 462 + (i % 3) * 10, i % 3 === 1 ? 'trici' : 'baby', t + i * 0.37, true);
    // großer Dino und Robo vorne
    if (Spr.has('dino')) {
      Art.shadow(c, 95, H - 8, 70); Spr.draw(c, 'dino', Math.floor(t * 6) % 5, 95, H - 6 - Math.abs(Math.sin(t * 2)) * 4, 210, 1);
    }
    if (Spr.has('roboblue')) {
      Art.shadow(c, W - 85, H - 8, 50); Spr.draw(c, 'roboblue', Math.floor(t * 5) % 6, W - 85, H - 6 - Math.abs(Math.sin(t * 2 + 1)) * 4, 200, -1);
    }
    fern(c, 10, H, 70, '#2f8a34'); fern(c, W - 10, H, 70, '#2f8a34'); fern(c, 200, H + 4, 46, '#3a9a3a'); fern(c, W - 200, H + 4, 46, '#3a9a3a');
  }
  function overlay(txt) {
    ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 40px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(txt, VIEW_W / 2, VIEW_H / 2);
  }
  function tryAttack(p, inp) {
    if (inp.face && inp.atk && !p.down) { p.ax = inp.face[0]; p.ay = inp.face[1]; if (Math.abs(inp.face[0]) > 0.2) p.fx = inp.face[0] > 0 ? 1 : -1; }
    if (inp.atk && p.cd <= 0 && !p.down) { p.cd = HEROES[p.hero].cd; return true; }
    return false;
  }
  function step(G, dt) {
    if (role === 'local') {
      const a = Input.read('left', 0), b = Input.read('right', 1);
      const prev = G.players.map(p => [p.x, p.y]);
      Game.controlPlayer(G.players[0], a, dt); Game.controlPlayer(G.players[1], b, dt);
      if (tryAttack(G.players[0], a)) Game.attack(G.players[0]);
      if (tryAttack(G.players[1], b)) Game.attack(G.players[1]);
      if (a.sp) Game.special(G.players[0]); if (b.sp) Game.special(G.players[1]);
      if (a.emo) Game.emote(G.players[0], a.emo); if (b.emo) Game.emote(G.players[1], b.emo);
      Game.updateWorld(dt);
    } else if (role === 'host') {
      const inp = Input.read('all', 0), p = G.players[0], p2 = G.players[1];
      Game.controlPlayer(p, inp, dt);
      if (tryAttack(p, inp)) Game.attack(p);
      if (inp.sp) Game.special(p);
      if (inp.emo) Game.emote(p, inp.emo);
      p2.inv -= dt; if (p2.atkT > 0) p2.atkT = Math.max(0, p2.atkT - dt * 5);
      if (p2.here && !p2.down && Math.hypot(p2.tx - p2.x, p2.ty - p2.y) > 200) { p2.x = p2.tx; p2.y = p2.ty; }
      if (p2.here && !p2.down) { const k = Math.min(1, dt * 15); p2.x = U.lerp(p2.x, p2.tx, k); p2.y = U.lerp(p2.y, p2.ty, k); }
      Game.updateWorld(dt);
      sendT -= dt;
      if (sendT <= 0 && Net.connected) { sendT = Net.slow ? 0.1 : 0.05; Net.send(Game.snapshot()); }
      else if (!Net.connected) G.outEvents = [];
    } else if (role === 'client') {
      const inp = Input.read('all', 0), p = G.players[G.myIdx];
      Game.controlPlayer(p, inp, dt);
      if (tryAttack(p, inp)) { p.atkT = 1; atkSeq++; Sound.play({ schwert: 'swing', biss: 'bite', laser: 'shoot', feuer: 'fire' }[HEROES[p.hero].atk]); }
      if (inp.sp) spSeq++;
      if (inp.emo) Net.send({ t: 'e', n: inp.emo });
      Game.smooth(dt);
      sendT -= dt;
      if (sendT <= 0 || inp.atk || inp.sp) { sendT = Net.slow ? 0.066 : 0.033; Net.send({ t: 'i', x: Math.round(p.x), y: Math.round(p.y), fx: p.fx, ax: +p.ax.toFixed(2), ay: +p.ay.toFixed(2), mv: p.moving ? 1 : 0, a: atkSeq, s: spSeq, tp: p.tp, jz: Math.round(p.jz || 0) }); }
    }
  }
  function drawWin(G) {
    const c = ctx, t = performance.now() / 1000;
    c.fillStyle = 'rgba(10,12,40,0.9)'; c.fillRect(0, 0, VIEW_W, VIEW_H);
    // Feuerwerk
    for (let i = 0; i < 6; i++) { const ph = (t * 0.6 + i / 6) % 1, fx = 120 + ((i * 263) % 720), fy = 140 - ph * 40; for (let k = 0; k < 10; k++) { const a = k * 0.628; Art.circle(c, fx + Math.cos(a) * ph * 70, fy + Math.sin(a) * ph * 70, 4 * (1 - ph) + 1, `hsl(${i * 60},90%,65%)`); } }
    // Konfetti regnet herab
    for (let i = 0; i < 60; i++) { const sp = 0.18 + (i % 5) * 0.03, ph = (t * sp + i * 0.173) % 1, x = (i * 151) % VIEW_W + Math.sin(t * 2 + i) * 18, y = ph * (VIEW_H + 30) - 15;
      c.save(); c.translate(x, y); c.rotate(t * (2 + i % 3) + i); c.scale(1, Math.abs(Math.sin(t * 4 + i)) * 0.8 + 0.2); c.fillStyle = ['#ff5a5a', '#ffe14d', '#4de3ff', '#5fd35a', '#ff7ac8', '#b06bff'][i % 6]; c.fillRect(-5, -3, 10, 6); c.restore(); }
    c.textAlign = 'center'; c.font = 'bold 64px sans-serif'; c.lineWidth = 8; c.strokeStyle = '#000';
    c.strokeText('IHR SEID HELDEN!', VIEW_W / 2, 200); c.fillStyle = '#ffe066'; c.fillText('IHR SEID HELDEN!', VIEW_W / 2, 200);
    c.font = 'bold 30px sans-serif'; c.lineWidth = 5; const line = (txt, y) => { c.strokeText(txt, VIEW_W / 2, y); c.fillStyle = '#fff'; c.fillText(txt, VIEW_W / 2, y); };
    let dorfN = 0; try { dorfN = +(localStorage.getItem('koop-dorf') || 0) || 0; } catch (e) {}
    line('💎 ' + Math.max(0, G.gems) + '      🏡 🦕 ' + (dorfN + (G.babies || 0)), 255);
    // Alle Helden tanzen, die Dino-Babys hüpfen mit
    HERO_KEYS.forEach((h, i) => { const x = 220 + i * 170, jump = Math.abs(Math.sin(t * 5 + i)) * 22; Art.hero(c, x, 430 - jump, { hero: h, hat: (G.players.find(p => p.hero === h) || {}).hat, fx: i % 2 ? -1 : 1, moving: true, atkT: (t * 2 + i * 0.3) % 1, inv: 0 }, t + i); });
    // Abspann: die besiegten Bosse sind jetzt lieb und laufen mit Herzchen vorbei
    if (!G.winStart) G.winStart = t;
    const wt = t - G.winStart;
    if (wt > 4) {
      ['megabot', 'lavarex', 'frostbot', 'krake', 'blitzwolke', 'steingolem', 'kapitaen', 'sandwurm', 'kaiser'].forEach((type, i) => {
        const x = -120 + ((wt - 4) * 70 - i * 190) % (VIEW_W + 400 + 0) , y = 330 + Math.sin(t * 6 + i) * 4;
        if (x < -100 || x > VIEW_W + 100) return;
        c.save(); c.translate(x, y); c.scale(0.5, 0.5);
        try { Art.enemy(c, { type, x: 0, y: 0, z: 0, fx: 1, dirx: 1, diry: 0, id: i, hp: 1, maxHp: 1, state: 'walk', hurt: 0, rage: 0, r: 40 }, t); } catch (e) {}
        c.restore();
        Art.heartShape(c, x, y - 70 + Math.sin(t * 5 + i) * 5, 10, '#ff3d6e', '#fff');
      });
    }
    for (let i = 0; i < Math.min(45, dorfN + (G.babies || 0)); i++) { const row = Math.floor(i / 15), x = 130 + (i % 15) * 50 + row * 25, y = 500 - row * 22 - Math.abs(Math.sin(t * 6 + i * 0.7)) * 16; Art.circle(c, x, y - 8, 10, i % 2 ? '#6fa8ff' : '#7ad36b'); Art.circle(c, x - 3, y - 10, 1.8, '#111'); Art.circle(c, x + 3, y - 10, 1.8, '#111'); }
  }

  requestAnimationFrame(frame);
  titleScreen();
  if (params.get('raum')) { withStory(() => heroSelect('client')); }
  // Testhilfe: ?test=local startet sofort lokal, ?level=n wählt das Level
  if (params.get('level')) startLevel = +params.get('level') || 0;
  if (params.get('test') === 'local') { myHero = 'mecha'; hero2 = 'dino'; startGame('local'); }
})();
