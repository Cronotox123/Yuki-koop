// Alle Bilder werden mit Code gezeichnet (keine fremden Grafiken).
'use strict';
const HEROES = {
  ritter: { name: 'Ritter',   atk: 'schwert', color: '#3d7bff', speed: 210, cd: 0.32 },
  ninja:  { name: 'Ninja',    atk: 'schwert', color: '#e0315b', speed: 245, cd: 0.22 },
  robo:   { name: 'Robo',     atk: 'laser',   color: '#9aa7b8', speed: 200, cd: 0.28 },
  dino:   { name: 'Dino',     atk: 'feuer',   color: '#3fbf4a', speed: 215, cd: 0.36 },
};
const HERO_KEYS = Object.keys(HEROES);

const Art = (() => {
  function circle(c, x, y, r, fill, stroke, lw = 2) {
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
  }
  function rrect(c, x, y, w, h, r, fill, stroke, lw = 2) {
    c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
  }
  function eyes(c, x, y, fx, sz = 3, gap = 6, look = 2) {
    for (const s of [-1, 1]) {
      circle(c, x + s * gap + fx * look, y, sz + 1.5, '#fff');
      circle(c, x + s * gap + fx * look * 1.6, y, sz * 0.7, '#111');
    }
  }
  function shadow(c, x, y, w = 16) {
    c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.ellipse(x, y, w, w * 0.35, 0, 0, Math.PI * 2); c.fill();
  }

  // Held zeichnen: x,y = Füße. p: {hero, fx (-1/1), walk (Zeit), atkT (0..1 Angriff), inv (blinken), down}
  function hero(c, x, y, p, t) {
    const h = HEROES[p.hero] || HEROES.ritter;
    if (p.down) { bubble(c, x, y - 24, p, t); return; }
    if (p.inv > 0 && Math.floor(t * 20) % 2 === 0) c.globalAlpha = 0.45;
    const bob = p.moving ? Math.abs(Math.sin(t * 14)) * 3 : Math.sin(t * 3) * 1;
    const leg = p.moving ? Math.sin(t * 14) * 4 : 0;
    const fx = p.fx || 1;
    shadow(c, x, y);
    c.save(); c.translate(x, y - bob); c.scale(fx, 1);
    if (p.hero === 'dino') drawDino(c, p, t, leg); else if (p.hero === 'robo') drawRobo(c, p, t, leg);
    else drawHuman(c, p, t, leg, p.hero === 'ninja');
    c.restore();
    c.globalAlpha = 1;
  }
  function weaponSwing(c, p, len, color) {
    // Schwert: dreht sich beim Angriff im Bogen
    const a = p.atkT > 0 ? (-1.4 + (1 - p.atkT) * 2.8) : -0.6;
    c.save(); c.translate(8, -22); c.rotate(a);
    rrect(c, -2, -3, 8, 6, 2, '#7a4b1c');
    rrect(c, 5, -2.5, len, 5, 2, color, '#555', 1);
    c.restore();
    if (p.atkT > 0.2) {
      c.strokeStyle = 'rgba(255,255,255,' + (p.atkT * 0.8) + ')'; c.lineWidth = 5;
      c.beginPath(); c.arc(8, -22, len + 6, -1.4, -1.4 + (1 - p.atkT) * 2.8); c.stroke();
    }
  }
  function drawHuman(c, p, t, leg, ninja) {
    const col = ninja ? '#24242e' : HEROES.ritter.color;
    // Beine
    rrect(c, -9, -14 + 0, 7, 14 + leg * 0.5, 3, ninja ? '#1a1a22' : '#5b6270');
    rrect(c, 2, -14, 7, 14 - leg * 0.5, 3, ninja ? '#1a1a22' : '#5b6270');
    // Körper
    rrect(c, -12, -32, 24, 21, 7, col, '#000', 1.5);
    if (!ninja) { rrect(c, -4, -30, 8, 17, 2, '#ffd23f'); }
    else { rrect(c, -12, -18, 24, 4, 2, '#e0315b'); }
    // Kopf
    if (ninja) {
      circle(c, 0, -42, 13, '#24242e', '#000', 1.5);
      rrect(c, -10, -47, 20, 9, 4, '#f5c9a0');
      eyes(c, 2, -43, 1, 2.2, 4.5, 1);
      rrect(c, -14, -54, 28, 5, 2, '#e0315b');
      c.fillStyle = '#e0315b'; c.beginPath(); c.moveTo(-13, -52); c.lineTo(-24, -48 + Math.sin(t * 10) * 3); c.lineTo(-22, -54 + Math.sin(t * 10) * 3); c.fill();
    } else {
      circle(c, 0, -42, 13, '#c9d3e0', '#000', 1.5);
      rrect(c, -7, -46, 16, 10, 3, '#f5c9a0');
      eyes(c, 2, -42, 1, 2.2, 4.5, 1);
      c.fillStyle = '#ff4040'; c.beginPath(); c.moveTo(-2, -55); c.quadraticCurveTo(-18, -66, -16, -50); c.quadraticCurveTo(-8, -56, -2, -55); c.fill();
    }
    weaponSwing(c, p, ninja ? 22 : 26, ninja ? '#d8e4ff' : '#e8eef8');
  }
  function drawRobo(c, p, t, leg) {
    rrect(c, -9, -12, 7, 12 + leg * 0.4, 2, '#6c7686');
    rrect(c, 2, -12, 7, 12 - leg * 0.4, 2, '#6c7686');
    rrect(c, -13, -32, 26, 22, 5, '#9aa7b8', '#000', 1.5);
    circle(c, 0, -21, 4, Math.sin(t * 5) > 0 ? '#3cf' : '#1a8', null);
    rrect(c, -12, -54, 24, 20, 6, '#b7c2d2', '#000', 1.5);
    rrect(c, -9, -49, 18, 10, 4, '#123');
    rrect(c, -6 + 2, -46, 4, 4, 1, '#4ff'); rrect(c, 3 + 2, -46, 4, 4, 1, '#4ff');
    c.strokeStyle = '#000'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -54); c.lineTo(0, -61); c.stroke();
    circle(c, 0, -62, 3, Math.sin(t * 8) > 0 ? '#f44' : '#fa0');
    // Blaster-Arm
    const kick = p.atkT > 0 ? -p.atkT * 5 : 0;
    rrect(c, 4 + kick, -27, 20, 8, 3, '#556', '#000', 1);
    rrect(c, 20 + kick, -26, 5, 6, 1, '#f6d743');
  }
  function drawDino(c, p, t, leg) {
    // Schwanz
    c.fillStyle = '#2f9e3a'; c.beginPath(); c.moveTo(-10, -18); c.quadraticCurveTo(-28, -16 + Math.sin(t * 6) * 3, -32, -6); c.quadraticCurveTo(-20, -10, -6, -8); c.fill();
    rrect(c, -10, -12, 8, 12 + leg * 0.4, 3, '#2f9e3a');
    rrect(c, 3, -12, 8, 12 - leg * 0.4, 3, '#2f9e3a');
    c.fillStyle = '#3fbf4a'; c.beginPath(); c.ellipse(0, -22, 14, 13, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#c8f0a0'; c.beginPath(); c.ellipse(4, -19, 8, 9, 0, 0, Math.PI * 2); c.fill();
    // Kopf
    c.fillStyle = '#3fbf4a'; c.beginPath(); c.ellipse(6, -42, 15, 12, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#1d6e26'; c.lineWidth = 1.5; c.stroke();
    // Zacken
    c.fillStyle = '#ffb02e';
    for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-6 - i * 5, -50 + i * 8); c.lineTo(-12 - i * 5, -56 + i * 8); c.lineTo(-2 - i * 5, -54 + i * 8); c.fill(); }
    eyes(c, 8, -46, 1, 2.5, 5, 1);
    const open = p.atkT > 0 ? 5 : 1;
    c.fillStyle = '#7a1f1f'; rrect(c, 10, -38, 12, open, 2, '#7a1f1f');
  }
  // Hilfe-Blase, wenn ein Held umgefallen ist
  function bubble(c, x, y, p, t) {
    const r = 26 + Math.sin(t * 4) * 2;
    c.save(); c.translate(x, y + Math.sin(t * 2) * 5);
    circle(c, 0, 0, r, 'rgba(150,220,255,0.35)', 'rgba(255,255,255,0.9)', 3);
    c.globalAlpha = 0.8; c.scale(0.6, 0.6);
    const q = Object.assign({}, p, { down: false, moving: false, atkT: 0, inv: 0, fx: 1 });
    if (q.hero === 'dino') drawDino(c, q, t, 0); else if (q.hero === 'robo') drawRobo(c, q, t, 0); else drawHuman(c, q, t, 0, q.hero === 'ninja');
    c.restore(); c.globalAlpha = 1;
    // Rettungs-Ring
    if (p.rv > 0) { c.strokeStyle = '#7f7'; c.lineWidth = 6; c.beginPath(); c.arc(x, y, r + 8, -Math.PI / 2, -Math.PI / 2 + p.rv * Math.PI * 2); c.stroke(); }
    heartShape(c, x, y - r - 18 + Math.sin(t * 6) * 3, 12, Math.floor(t * 4) % 2 ? '#ff3d6e' : '#fff', '#333');
  }

  // ---- Gegner ----
  function enemy(c, e, t) {
    if (e.hurt > 0 && Math.floor(t * 25) % 2) c.globalAlpha = 0.5;
    const fn = ENEMY_DRAW[e.type]; if (fn) fn(c, e, t);
    c.globalAlpha = 1;
  }
  const ENEMY_DRAW = {
    schleimi(c, e, t) {
      const sq = Math.sin(t * 8 + e.id) * 3;
      shadow(c, e.x, e.y, 16);
      c.fillStyle = '#9b5de5'; c.beginPath(); c.ellipse(e.x, e.y - 12 - sq / 2, 18 + sq, 14 - sq, 0, Math.PI, 0); c.lineTo(e.x + 18 + sq, e.y); c.lineTo(e.x - 18 - sq, e.y); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.4)'; c.beginPath(); c.ellipse(e.x - 7, e.y - 18, 4, 3, -0.5, 0, Math.PI * 2); c.fill();
      eyes(c, e.x, e.y - 12, e.fx || 0, 2.5, 6, 2);
    },
    flatterling(c, e, t) {
      const fy = e.y - 30 + Math.sin(t * 5 + e.id) * 6, w = Math.sin(t * 25) * 10;
      shadow(c, e.x, e.y, 10);
      c.fillStyle = '#5a3d7a';
      c.beginPath(); c.moveTo(e.x - 6, fy); c.lineTo(e.x - 26, fy - 8 + w); c.lineTo(e.x - 18, fy + 6); c.fill();
      c.beginPath(); c.moveTo(e.x + 6, fy); c.lineTo(e.x + 26, fy - 8 + w); c.lineTo(e.x + 18, fy + 6); c.fill();
      circle(c, e.x, fy, 11, '#6d4a91', '#000', 1);
      c.fillStyle = '#ff5'; circle(c, e.x - 4, fy - 2, 2.5, '#ff5'); circle(c, e.x + 4, fy - 2, 2.5, '#ff5');
    },
    panzerkaefer(c, e, t) {
      shadow(c, e.x, e.y, 20);
      const lg = Math.sin(t * (e.state === 'charge' ? 30 : 10)) * 3;
      c.strokeStyle = '#222'; c.lineWidth = 3;
      for (const s of [-1, 1]) for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(e.x + i * 8, e.y - 10); c.lineTo(e.x + i * 9 + lg * s, e.y - 10 + s * 14); c.stroke(); }
      c.fillStyle = e.state === 'charge' ? '#d33' : '#2a6f97'; c.beginPath(); c.ellipse(e.x, e.y - 12, 20, 14, 0, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#123'; c.lineWidth = 2; c.stroke(); c.beginPath(); c.moveTo(e.x, e.y - 26); c.lineTo(e.x, e.y + 2); c.stroke();
      const hx = e.x + (e.fx || 1) * 18;
      circle(c, hx, e.y - 12, 8, '#123');
      circle(c, hx + (e.fx || 1) * 3, e.y - 15, 2.5, '#fff');
      if (e.state === 'aim') { c.fillStyle = '#ff0'; c.font = 'bold 26px sans-serif'; c.textAlign = 'center'; c.fillText('!', e.x, e.y - 34); }
    },
    schleimkoenig(c, e, t) {
      const s = e.size || 1;
      const sq = e.state === 'jump' ? -6 : Math.sin(t * 4) * 5;
      const hgt = e.z || 0;
      shadow(c, e.x, e.y, 60 * s);
      const y = e.y - hgt;
      c.fillStyle = e.rage ? '#d0388f' : '#7b3fe4';
      c.beginPath(); c.ellipse(e.x, y - 45 * s - sq, (62 + sq) * s, (48 - sq) * s, 0, Math.PI, 0); c.lineTo(e.x + (62 + sq) * s, y); c.lineTo(e.x - (62 + sq) * s, y); c.fill();
      c.strokeStyle = '#3a1a70'; c.lineWidth = 3; c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.ellipse(e.x - 25 * s, y - 70 * s, 12 * s, 8 * s, -0.5, 0, Math.PI * 2); c.fill();
      // Krone
      c.fillStyle = '#ffd23f'; c.strokeStyle = '#a67c00'; c.lineWidth = 2;
      const cy = y - 92 * s - sq;
      c.beginPath(); c.moveTo(e.x - 28 * s, cy + 14); c.lineTo(e.x - 28 * s, cy - 8); c.lineTo(e.x - 14 * s, cy + 4); c.lineTo(e.x, cy - 14); c.lineTo(e.x + 14 * s, cy + 4); c.lineTo(e.x + 28 * s, cy - 8); c.lineTo(e.x + 28 * s, cy + 14); c.closePath(); c.fill(); c.stroke();
      circle(c, e.x, cy + 4, 4, '#e33');
      eyes(c, e.x, y - 50 * s, e.fx || 0, 7, 18, 3);
      c.strokeStyle = '#111'; c.lineWidth = 4; // böse Augenbrauen
      c.beginPath(); c.moveTo(e.x - 30, y - 66 * s); c.lineTo(e.x - 10, y - 60 * s); c.moveTo(e.x + 30, y - 66 * s); c.lineTo(e.x + 10, y - 60 * s); c.stroke();
      c.fillStyle = '#300'; c.beginPath(); c.ellipse(e.x, y - 28 * s, 16, e.state === 'roar' ? 10 : 4, 0, 0, Math.PI * 2); c.fill();
    },
  };

  // ---- Gegenstände ----
  function item(c, it, t) {
    const b = Math.sin(t * 4 + it.id) * 4;
    if (it.type === 'coin') {
      shadow(c, it.x, it.y, 8);
      const w = Math.abs(Math.sin(t * 3 + it.id)) * 9 + 2;
      c.fillStyle = '#4de3ff'; c.beginPath(); c.moveTo(it.x, it.y - 26 + b); c.lineTo(it.x + w, it.y - 16 + b); c.lineTo(it.x, it.y - 6 + b); c.lineTo(it.x - w, it.y - 16 + b); c.fill();
      c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.stroke();
    } else if (it.type === 'heart') {
      shadow(c, it.x, it.y, 9); heartShape(c, it.x, it.y - 18 + b, 11, '#ff3d6e');
    } else if (it.type === 'star') {
      shadow(c, it.x, it.y, 14);
      c.save(); c.translate(it.x, it.y - 26 + b); c.rotate(Math.sin(t * 2) * 0.2);
      c.shadowColor = '#ffe066'; c.shadowBlur = 20; star(c, 0, 0, 18, 8, '#ffe066', '#c79100'); c.restore();
    }
  }
  function star(c, x, y, r1, r2, fill, stroke) {
    c.beginPath();
    for (let i = 0; i < 10; i++) { const r = i % 2 ? r2 : r1, a = -Math.PI / 2 + i * Math.PI / 5; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
    c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = 2; c.stroke(); }
  }
  function heartShape(c, x, y, s, fill, stroke) {
    c.beginPath(); c.moveTo(x, y + s * 0.9);
    c.bezierCurveTo(x - s * 1.6, y - s * 0.2, x - s * 0.6, y - s * 1.3, x, y - s * 0.45);
    c.bezierCurveTo(x + s * 0.6, y - s * 1.3, x + s * 1.6, y - s * 0.2, x, y + s * 0.9);
    if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = 2; c.stroke(); }
  }

  // ---- Feste Kacheln (werden einmal vorgezeichnet) ----
  const THEMES = {
    wald: { floor: ['#6cc24a', '#65b845'], path: '#d9b779', wall: 'tree', rock: '#8a8f99', water: '#3aa0e8' },
    boss: { floor: ['#5a4a6a', '#54445f'], path: '#7a6a8a', wall: 'cave', rock: '#3c3048', water: '#3aa0e8' },
  };
  function prerender(level, grid, W, H) {
    const cv = document.createElement('canvas'); cv.width = W * TILE; cv.height = H * TILE;
    const c = cv.getContext('2d');
    const th = THEMES[level.boss ? 'boss' : level.world] || THEMES.wald;
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const ch = grid[y][x], px = x * TILE, py = y * TILE;
      c.fillStyle = th.floor[(x + y) % 2]; c.fillRect(px, py, TILE, TILE);
      if (ch === ',') { c.fillStyle = th.path; c.fillRect(px, py, TILE, TILE); c.fillStyle = 'rgba(0,0,0,0.06)'; circle(c, px + 12 + rnd() * 24, py + 12 + rnd() * 24, 3, 'rgba(120,90,40,0.35)'); }
      if (ch === '^') for (let i = 0; i < 3; i++) { const fx = px + 8 + rnd() * 32, fy = py + 8 + rnd() * 32; circle(c, fx, fy, 4, ['#ff6fa8', '#ffe14d', '#fff'][i]); circle(c, fx, fy, 1.5, '#f90'); }
      if ((ch === '.' || ch === '1' || ch === '2') && rnd() < 0.25) { c.strokeStyle = 'rgba(0,80,0,0.35)'; c.lineWidth = 2; const gx = px + rnd() * 40, gy = py + 10 + rnd() * 30; c.beginPath(); c.moveTo(gx, gy); c.lineTo(gx - 3, gy - 7); c.moveTo(gx + 4, gy); c.lineTo(gx + 5, gy - 8); c.stroke(); }
      if (ch === '~') { c.fillStyle = th.water; c.fillRect(px, py, TILE, TILE); c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 2; c.beginPath(); c.moveTo(px + 8, py + 18); c.quadraticCurveTo(px + 16, py + 12, px + 24, py + 18); c.moveTo(px + 22, py + 34); c.quadraticCurveTo(px + 30, py + 28, px + 38, py + 34); c.stroke(); }
    }
    // Wände in zweitem Durchgang (damit sie überlappen dürfen)
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const ch = grid[y][x], px = x * TILE, py = y * TILE;
      if (ch === '#') {
        if (th.wall === 'tree') {
          c.fillStyle = '#2d6a2a'; c.fillRect(px, py, TILE, TILE);
          circle(c, px + 24, py + 22, 24, '#2f8a34'); circle(c, px + 14 + rnd() * 6, py + 16, 12, '#3fa344'); circle(c, px + 30, py + 12 + rnd() * 6, 9, '#4fb854');
        } else { rrect(c, px, py, TILE, TILE, 4, '#2a2233'); circle(c, px + 14 + rnd() * 20, py + 14 + rnd() * 20, 8, '#3a3045'); }
      }
      if (ch === 'R') { rrect(c, px + 2, py + 4, TILE - 4, TILE - 6, 12, th.rock, 'rgba(0,0,0,0.4)'); circle(c, px + 16, py + 16, 6, 'rgba(255,255,255,0.18)'); }
    }
    return cv;
  }
  // Dynamische Kacheln: Busch, Tor, Schalter, Käfig, Fahne, Portal
  function bush(c, x, y) { circle(c, x + 24, y + 28, 19, '#2e9b3c', '#1d6e26'); circle(c, x + 16, y + 22, 9, '#47c057'); circle(c, x + 33, y + 24, 6, '#47c057'); circle(c, x + 18, y + 34, 3, '#e33'); circle(c, x + 30, y + 36, 3, '#e33'); }
  function gate(c, x, y, open, t) {
    if (open) { rrect(c, x + 2, y + 40, TILE - 4, 6, 2, '#6b4a2b'); return; }
    rrect(c, x + 2, y, TILE - 4, TILE, 4, '#8b5a2b', '#3e2510');
    c.strokeStyle = '#3e2510'; c.lineWidth = 3; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(x + i * 12, y + 2); c.lineTo(x + i * 12, y + TILE - 2); c.stroke(); }
    circle(c, x + 24, y + 24, 9, '#ffd23f', '#a67c00');
    star(c, x + 24, y + 24, 6, 3, '#a67c00');
  }
  function plate(c, x, y, pressed, t) {
    rrect(c, x + 6, y + 6, TILE - 12, TILE - 12, 10, '#555', '#222');
    rrect(c, x + 10, y + (pressed ? 12 : 8), TILE - 20, TILE - 20, 8, pressed ? '#5f5' : '#ff4d4d', '#222');
    if (!pressed) { c.fillStyle = 'rgba(255,255,255,' + (0.3 + Math.sin(t * 5) * 0.3) + ')'; c.font = 'bold 20px sans-serif'; c.textAlign = 'center'; c.fillText('▼', x + 24, y - 4 + Math.sin(t * 5) * 3); }
  }
  function cage(c, x, y, hp, t, animal) {
    // Tierbaby
    const ax = x + 24, ay = y + 32;
    if (animal === 'fuchs') { circle(c, ax, ay - 8, 10, '#f08a2c'); c.fillStyle = '#f08a2c'; c.beginPath(); c.moveTo(ax - 9, ay - 14); c.lineTo(ax - 6, ay - 24); c.lineTo(ax - 2, ay - 16); c.moveTo(ax + 9, ay - 14); c.lineTo(ax + 6, ay - 24); c.lineTo(ax + 2, ay - 16); c.fill(); }
    else { circle(c, ax, ay - 8, 10, '#f4f0e8'); c.fillStyle = '#f4f0e8'; rrect(c, ax - 7, ay - 30, 5, 16, 3, '#f4f0e8'); rrect(c, ax + 2, ay - 30, 5, 16, 3, '#f4f0e8'); }
    circle(c, ax - 3, ay - 10, 1.8, '#111'); circle(c, ax + 3, ay - 10, 1.8, '#111');
    if (Math.floor(t * 2 + x) % 3 === 0) { circle(c, x + 40, y - 10, 11, '#fff', '#333', 1.5); heartShape(c, x + 40, y - 11, 6, '#ff3d6e'); }
    rrect(c, x + 3, y + 2, TILE - 6, 6, 2, '#666');
    rrect(c, x + 3, y + TILE - 6, TILE - 6, 5, 2, '#666');
    c.strokeStyle = hp >= 3 ? '#888' : hp === 2 ? '#a87' : '#c65'; c.lineWidth = 4;
    for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(x + 6 + i * 9, y + 6); c.lineTo(x + 6 + i * 9 + (3 - hp) * (i % 2 ? 2 : -2), y + TILE - 4); c.stroke(); }
  }
  function flag(c, x, y, on, t) {
    rrect(c, x + 20, y + 4, 5, 42, 2, '#ccc');
    c.fillStyle = on ? '#4caf50' : '#e53935';
    const w = Math.sin(t * 6) * 3;
    c.beginPath(); c.moveTo(x + 25, y + 6); c.lineTo(x + 46, y + 12 + w); c.lineTo(x + 25, y + 22); c.fill();
  }
  function portal(c, x, y, open, t) {
    const cx = x + 24, cy = y + 24;
    for (let i = 3; i > 0; i--) {
      c.fillStyle = open ? `hsla(${(t * 120 + i * 40) % 360},90%,${50 + i * 8}%,0.85)` : `rgba(80,80,90,${0.3 + i * 0.1})`;
      c.beginPath(); c.ellipse(cx, cy, 14 + i * 7 + (open ? Math.sin(t * 5 + i) * 2 : 0), 20 + i * 8, 0, 0, Math.PI * 2); c.fill();
    }
    if (open) for (let i = 0; i < 6; i++) { const a = t * 3 + i; circle(c, cx + Math.cos(a) * 30, cy + Math.sin(a) * 38, 3, '#fff'); }
    else { c.fillStyle = '#fff'; c.font = 'bold 18px sans-serif'; c.textAlign = 'center'; c.fillText('★★★', cx, cy + 6); }
  }
  // Denkblase mit Bild: plate = "Freund auf den anderen Knopf", help = "Freund retten", team = "Taste E zusammen"
  function thought(c, x, y, kind, t, alpha, other) {
    c.save(); c.globalAlpha = Math.max(0, alpha); c.translate(x, y + Math.sin(t * 3) * 3);
    circle(c, -14, 34, 4, '#fff', '#333', 1.5); circle(c, -8, 24, 6, '#fff', '#333', 1.5);
    c.fillStyle = '#fff'; c.strokeStyle = '#333'; c.lineWidth = 2;
    c.beginPath(); c.ellipse(0, -8, 46, 30, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    const head = (hx, hy, s) => { if (!other) return; c.save(); c.translate(hx, hy); c.scale(s, s); hero(c, 0, 0, { hero: other.hero, fx: 1, moving: false, atkT: 0, inv: 0 }, 0); c.restore(); };
    if (kind === 'plate') {
      // zwei Knöpfe: einer grün (ich), einer rot + Freund mit Pfeil
      rrect(c, -36, -8, 22, 14, 5, '#5f5', '#222'); rrect(c, 12, -8, 22, 14, 5, Math.floor(t * 4) % 2 ? '#ff4d4d' : '#ffaaaa', '#222');
      head(23, -6, 0.42);
      c.fillStyle = '#e33'; c.font = 'bold 18px sans-serif'; c.textAlign = 'center'; c.fillText('➜', -2, 2);
    } else if (kind === 'help') {
      circle(c, -12, -8, 18, 'rgba(150,220,255,0.6)', '#7cf', 2); head(-12, 4, 0.36);
      heartShape(c, 22, -10, 11 + Math.sin(t * 8) * 2, '#ff3d6e', '#fff');
    } else if (kind === 'team') {
      rrect(c, -36, -24, 30, 30, 6, '#eee', '#333', 2);
      c.fillStyle = '#222'; c.font = 'bold 22px sans-serif'; c.textAlign = 'center'; c.fillText('E', -21, -2);
      c.fillStyle = `hsl(${(t * 200) % 360},90%,55%)`; c.beginPath(); c.moveTo(14, -30); c.lineTo(2, -4); c.lineTo(12, -4); c.lineTo(6, 16); c.lineTo(26, -12); c.lineTo(15, -12); c.lineTo(22, -30); c.closePath(); c.fill(); c.strokeStyle = '#333'; c.lineWidth = 1.5; c.stroke();
    }
    c.restore(); c.globalAlpha = 1;
  }
  return { thought, hero, enemy, item, prerender, bush, gate, plate, cage, flag, portal, star, heartShape, circle, rrect, shadow };
})();
