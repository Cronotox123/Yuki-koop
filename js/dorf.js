// Das Dino-Dorf: hierher bringen die Helden nach jedem Boss alle gefundenen Baby-Dinos.
// Je mehr Dinos im Dorf wohnen, desto mehr gibt es zu sehen (Schaukel, Rutsche, Wasserrutsche, Fußball ...).
// Nur Bilder, keine Sprache. Jeder PC zeichnet das Dorf selbst.
const Dorf = (() => {
  const W = 960, H = 540;
  // ab wie vielen Dinos gibt es was?
  const SPOTS = [
    { id: 'schaukel', need: 1 }, { id: 'rutsche', need: 10 }, { id: 'wasser', need: 22 }, { id: 'fussball', need: 35 },
    { id: 'trampolin', need: 50 }, { id: 'karussell', need: 70 }, { id: 'riesenrad', need: 95 },
    { id: 'achterbahn', need: 130 }, { id: 'ballon', need: 180 }, { id: 'feuerwerk', need: 250 }, { id: 'zug', need: 350 },
  ];
  const C = (c, x, y, r, f, s, lw) => Art.circle(c, x, y, r, f, s, lw);
  const P = (c, pts, f, s, lw) => Art.poly(c, pts, f, s, lw);
  function kind(i) { return Art.babyKind(i); }
  // Die Babys wachsen: wer schon länger im Dorf wohnt, ist ein bisschen größer
  let waves = null;
  function loadWaves() { try { waves = JSON.parse(localStorage.getItem('koop-dorf-wellen') || '[]'); } catch (e) { waves = []; } }
  function addWave(before, add) { loadWaves(); let sum = waves.reduce((a, b) => a + b, 0); if (sum < before) waves.unshift(before - sum); waves.push(add); try { localStorage.setItem('koop-dorf-wellen', JSON.stringify(waves)); } catch (e) {} }
  function age(i) { if (!waves) loadWaves(); let sum = 0; for (let w = 0; w < waves.length; w++) { sum += waves[w]; if (i < sum) return waves.length - 1 - w; } return 0; }
  function grown(i) { return 0.9 + Math.min(0.45, age(i) * 0.11); }
  function pet(c, x, y, i, t, moving, s) {
    if (s && s !== 1) { c.save(); c.translate(x, y); c.scale(s, s); Art.pet(c, 0, 0, kind(i), t + i * 0.37, moving); c.restore(); }
    else Art.pet(c, x, y, kind(i), t + i * 0.37, moving);
  }
  function sparkle(c, x, y, t, col) { for (let k = 0; k < 6; k++) { const a = k * 1.047 + t * 2, r = 22 + Math.sin(t * 6 + k) * 6; Art.star(c, x + Math.cos(a) * r, y + Math.sin(a) * r, 6, 2.5, col || '#ffe066', '#fff'); } }
  function neu(c, x, y, t) {
    const s = 1 + Math.sin(t * 8) * 0.08;
    c.save(); c.translate(x, y); c.scale(s, s);
    Art.star(c, 0, 0, 30, 15, '#ffe066', '#c79100');
    c.font = 'bold 15px sans-serif'; c.textAlign = 'center'; c.fillStyle = '#7a3b00'; c.fillText('NEU', 0, 5);
    c.restore();
  }
  // Der Dorf-Opa: großer, alter Dino mit Bart und Stock
  function opa(c, x, y, t, mood) {
    const bob = mood === 'cheer' ? Math.abs(Math.sin(t * 7)) * 8 : Math.sin(t * 2) * 1.5;
    const wet = mood === 'wet', dizzy = mood === 'dizzy', bonk = mood === 'bonk';
    Art.shadow(c, x, y, 30);
    c.save(); c.translate(x, y - bob);
    if (dizzy) c.rotate(Math.sin(t * 5) * 0.12);
    // Schwanz, Körper, Beine
    P(c, [[-22, -24], [-52, -10], [-20, -12]], '#5aa84a', '#2f6a27', 2);
    C(c, -10, -4, 7, '#5aa84a', '#2f6a27'); C(c, 12, -4, 7, '#5aa84a', '#2f6a27');
    c.fillStyle = '#5aa84a'; c.strokeStyle = '#2f6a27'; c.lineWidth = 2.5; c.beginPath(); c.ellipse(0, -30, 26, 24, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = '#d9f0b8'; c.beginPath(); c.ellipse(4, -26, 14, 15, 0, 0, Math.PI * 2); c.fill();
    // Kopf
    C(c, 8, -64, 20, '#5aa84a', '#2f6a27', 2.5);
    // Bart
    P(c, [[-4, -56], [20, -56], [14, -34], [8, -40], [2, -32]], '#f4f4f4', '#bbb', 1.5);
    // Brille + Augen
    if (dizzy) { c.strokeStyle = '#111'; c.lineWidth = 2; for (const ex of [0, 16]) { c.beginPath(); c.arc(ex, -68, 4, t * 8, t * 8 + 5); c.stroke(); } }
    else { C(c, 0, -68, 3, '#111'); C(c, 16, -68, 3, '#111'); }
    c.strokeStyle = '#6b4a2a'; c.lineWidth = 2; c.beginPath(); c.arc(0, -68, 7, 0, Math.PI * 2); c.moveTo(23, -68); c.arc(16, -68, 7, 0, Math.PI * 2); c.moveTo(7, -68); c.lineTo(9, -68); c.stroke();
    // Mund
    c.strokeStyle = '#2f6a27'; c.lineWidth = 2; c.beginPath();
    if (mood === 'cheer') c.arc(8, -58, 6, 0.2, Math.PI - 0.2); else if (wet || bonk) { c.arc(8, -54, 4, Math.PI + 0.3, -0.3); } else c.arc(8, -60, 5, 0.4, Math.PI - 0.4);
    c.stroke();
    // Stock
    c.strokeStyle = '#7a5230'; c.lineWidth = 4; c.beginPath(); c.moveTo(30, 0); c.lineTo(28, -44); c.arc(22, -44, 6, 0, Math.PI, true); c.stroke();
    C(c, 26, -30, 6, '#5aa84a', '#2f6a27');
    // Hut (Strohhut)
    c.fillStyle = '#e8c86a'; c.strokeStyle = '#a8862a'; c.lineWidth = 2; c.beginPath(); c.ellipse(8, -82, 24, 6, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    Art.rrect(c, -4, -96, 24, 14, 5, '#e8c86a', '#a8862a', 2); Art.rrect(c, -4, -88, 24, 4, 1, '#e05050');
    if (wet) for (let k = 0; k < 6; k++) { const yy = ((t * 120 + k * 23) % 70) - 90; C(c, -16 + k * 8, yy, 3, '#5ab8ff'); }
    if (dizzy || bonk) for (let k = 0; k < 4; k++) { const a = t * 5 + k * 1.57; Art.star(c, 8 + Math.cos(a) * 26, -96 + Math.sin(a) * 6, 7, 3, '#ffe066', '#c79100'); }
    if (bonk) { C(c, 14, -86, 7, '#ff9a9a', '#c55', 1.5); }
    c.restore();
    if (mood === 'hammer') {
      const sw = Math.sin(t * 14);
      c.save(); c.translate(x + 34, y - 40 - bob); c.rotate(-0.6 + sw * 0.7);
      Art.rrect(c, -3, -30, 6, 32, 2, '#7a5230'); Art.rrect(c, -12, -38, 24, 12, 3, '#888', '#444', 2);
      c.restore();
    }
  }
  function hut(c, x, y, s, col) {
    c.save(); c.translate(x, y); c.scale(s, s);
    Art.shadow(c, 0, 0, 44);
    c.fillStyle = col; c.strokeStyle = '#6b4a2a'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 40, Math.PI, 0); c.closePath(); c.fill(); c.stroke();
    P(c, [[-50, -22], [0, -66], [50, -22]], '#d9a84a', '#8a6420', 3);
    for (let k = 0; k < 4; k++) { c.strokeStyle = '#b08a30'; c.lineWidth = 2; c.beginPath(); c.moveTo(-40 + k * 8, -24 - k * 9); c.lineTo(40 - k * 8, -24 - k * 9); c.stroke(); }
    c.fillStyle = '#4a3020'; c.beginPath(); c.arc(0, 0, 14, Math.PI, 0); c.fill();
    c.restore();
  }
  function tree(c, x, y, s, t) {
    c.save(); c.translate(x, y); c.scale(s, s);
    Art.shadow(c, 0, 0, 22);
    Art.rrect(c, -6, -50, 12, 50, 4, '#8a5a30', '#5a3a1a', 2);
    const sw = Math.sin(t * 1.5 + x) * 3;
    C(c, sw - 18, -60, 22, '#3f9a36', '#2a6a24'); C(c, sw + 18, -60, 22, '#3f9a36', '#2a6a24'); C(c, sw, -80, 26, '#4aae3f', '#2a6a24');
    C(c, sw - 8, -86, 5, '#ff5a5a'); C(c, sw + 14, -66, 5, '#ff5a5a');
    c.restore();
  }
  // ---------- Spiel-Plätze ----------
  function schaukel(c, x, y, t, kids) {
    Art.shadow(c, x, y + 2, 50);
    c.strokeStyle = '#8a5a30'; c.lineWidth = 6;
    c.beginPath(); c.moveTo(x - 50, y); c.lineTo(x - 38, y - 90); c.lineTo(x + 38, y - 90); c.lineTo(x + 50, y); c.stroke();
    kids.slice(0, 2).forEach((i, k) => {
      const ax = x - 18 + k * 36, a = Math.sin(t * 2.6 + k * 1.7) * 0.7;
      const sx = ax + Math.sin(a) * 60, sy = y - 90 + Math.cos(a) * 60;
      c.strokeStyle = '#555'; c.lineWidth = 2; c.beginPath(); c.moveTo(ax - 6, y - 90); c.lineTo(sx - 8, sy); c.moveTo(ax + 6, y - 90); c.lineTo(sx + 8, sy); c.stroke();
      pet(c, sx, sy + 4, i, t, false);
      Art.rrect(c, sx - 12, sy, 24, 6, 2, '#c0392b');
    });
  }
  function rutsche(c, x, y, t, kids) {
    Art.shadow(c, x, y, 60);
    // Leiter links, Rutsche nach rechts
    c.strokeStyle = '#999'; c.lineWidth = 4; c.beginPath(); c.moveTo(x - 50, y); c.lineTo(x - 40, y - 90); c.moveTo(x - 30, y); c.lineTo(x - 22, y - 90); c.stroke();
    for (let k = 0; k < 5; k++) { c.beginPath(); c.moveTo(x - 48 + k * 2, y - 14 - k * 18); c.lineTo(x - 28 + k * 2, y - 14 - k * 18); c.stroke(); }
    Art.rrect(c, x - 44, y - 98, 30, 10, 3, '#e05050', '#8a2a2a', 2);
    c.strokeStyle = '#ffb02e'; c.lineWidth = 12; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 16, y - 94); c.quadraticCurveTo(x + 20, y - 80, x + 60, y - 6); c.stroke();
    c.strokeStyle = '#ffe08a'; c.lineWidth = 4; c.stroke(); c.lineCap = 'butt';
    kids.slice(0, 3).forEach((i, k) => {
      const ph = (t * 0.35 + k / 3) % 1;
      let px, py;
      if (ph < 0.55) { const q = ph / 0.55; px = x - 40 + q * 8; py = y - q * 96; }          // hochklettern
      else if (ph < 0.8) { const q = (ph - 0.55) / 0.25, u = q * q; px = (1 - u) * (1 - u) * (x - 16) + 2 * (1 - u) * u * (x + 20) + u * u * (x + 60); py = (1 - u) * (1 - u) * (y - 94) + 2 * (1 - u) * u * (y - 80) + u * u * (y - 6) - 4; }
      else { const q = (ph - 0.8) / 0.2; px = x + 60 - q * 100; py = y + 14; }                // zurück zur Leiter
      pet(c, px, py, i, t, ph >= 0.8 || ph < 0.55);
      if (ph >= 0.55 && ph < 0.8 && Math.floor(t * 4 + k) % 2 === 0) Art.heartShape(c, px + 14, py - 34, 6, '#ff3d6e');
    });
  }
  function wasser(c, x, y, t, kids, splash) {
    // Becken
    c.fillStyle = '#3a8fd8'; c.strokeStyle = '#d8d8d8'; c.lineWidth = 8; c.beginPath(); c.ellipse(x, y, 92, 34, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.35)'; for (let k = 0; k < 5; k++) { c.beginPath(); c.ellipse(x - 60 + k * 30 + Math.sin(t * 2 + k) * 6, y - 6 + (k % 2) * 12, 12, 3, 0, 0, Math.PI * 2); c.fill(); }
    // Turm + gewundene Rutsche
    Art.rrect(c, x + 70, y - 150, 16, 130, 3, '#bbb', '#777', 2); Art.rrect(c, x + 56, y - 158, 44, 12, 4, '#2a9d8f', '#16655c', 2);
    c.strokeStyle = '#2ec4b6'; c.lineWidth = 16; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + 66, y - 150); c.bezierCurveTo(x - 10, y - 150, x + 110, y - 70, x + 10, y - 40); c.lineTo(x - 30, y - 8); c.stroke();
    c.strokeStyle = 'rgba(180,240,255,0.9)'; c.lineWidth = 5; c.stroke(); c.lineCap = 'butt';
    // Dinos im Wasser (nur Köpfe) und einer rutscht
    kids.slice(1, 5).forEach((i, k) => { const px = x - 60 + k * 34 + Math.sin(t * 1.3 + k) * 8, py = y + 4 + Math.sin(t * 3 + k) * 3; c.save(); c.beginPath(); c.rect(px - 30, py - 60, 60, 52); c.clip(); pet(c, px, py + 14, i, t, false); c.restore(); C(c, px, py - 4, 14, 'rgba(255,255,255,0.35)'); });
    if (kids.length) {
      const ph = (t * 0.45) % 1, u = ph;
      const bx = (a, b, cc, d) => (1 - u) ** 3 * a + 3 * (1 - u) ** 2 * u * b + 3 * (1 - u) * u * u * cc + u ** 3 * d;
      const px = bx(x + 66, x - 10, x + 110, x + 10), py = bx(y - 150, y - 150, y - 70, y - 40);
      pet(c, px, py + 6, kids[0], t, false);
      if (ph > 0.9 || splash) for (let k = 0; k < 8; k++) { const a = -Math.PI * (k / 7); C(c, x - 30 + Math.cos(a) * 30 * (ph - 0.85) * 8, y - 8 + Math.sin(a) * 26 * (ph - 0.85) * 6, 4, '#bfe9ff'); }
    }
  }
  function fussball(c, x, y, t, kids, info) {
    const w = 300, h = 96;
    Art.rrect(c, x - w / 2, y - h / 2, w, h, 10, '#3fae3a', '#fff', 3);
    c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y - h / 2); c.lineTo(x, y + h / 2); c.stroke(); c.beginPath(); c.arc(x, y, 18, 0, Math.PI * 2); c.stroke();
    for (const s of [-1, 1]) { Art.rrect(c, x + s * (w / 2) - (s > 0 ? 0 : 14), y - 22, 14, 44, 2, 'rgba(255,255,255,0.4)', '#fff', 3); }
    // Ball hin und her
    const ph = t * 0.55, bx = x + Math.sin(ph) * (w / 2 - 20), by = y + Math.sin(ph * 2.3) * 28 - Math.abs(Math.sin(ph * 5)) * 10;
    kids.slice(0, 6).forEach((i, k) => {
      const team = k % 2, tx = bx + (team ? 30 : -30) + Math.sin(t + k) * 26, ty = by + (k - 2.5) * 12;
      const px = U.clamp(tx, x - w / 2 + 14, x + w / 2 - 14), py = U.clamp(ty, y - h / 2 + 18, y + h / 2);
      pet(c, px, py, i, t, true, 0.85);
      if (team) Art.rrect(c, px - 5, py - 36, 10, 4, 2, '#e05050'); else Art.rrect(c, px - 5, py - 36, 10, 4, 2, '#4a7fd9');
    });
    Art.ball(c, { x: bx, y: by, vx: Math.cos(ph) * 100, vy: 0 }, t);
    if (Math.abs(Math.sin(ph)) > 0.985) for (let k = 0; k < 10; k++) C(c, bx + Math.cos(k) * 30, by - 30 + Math.sin(k * 2) * 20, 3, `hsl(${k * 36},90%,60%)`);
  }
  function trampolin(c, x, y, t, kids) {
    c.fillStyle = '#333'; c.beginPath(); c.ellipse(x, y, 54, 16, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#4a7fd9'; c.lineWidth = 6; c.stroke();
    for (const s of [-40, 0, 40]) { c.strokeStyle = '#777'; c.lineWidth = 4; c.beginPath(); c.moveTo(x + s, y + 10); c.lineTo(x + s, y + 26); c.stroke(); }
    kids.slice(0, 3).forEach((i, k) => { const j = Math.abs(Math.sin(t * 3.4 + k * 2)) * 70; pet(c, x - 28 + k * 28, y + 6 - j, i, t, false); if (j > 62) Art.star(c, x - 28 + k * 28, y - 70 - j * 0.2, 6, 3, '#ffe066', '#fff'); });
  }
  function karussell(c, x, y, t, kids) {
    Art.shadow(c, x, y + 10, 70);
    c.fillStyle = '#c0392b'; c.beginPath(); c.ellipse(x, y + 4, 70, 18, 0, 0, Math.PI * 2); c.fill();
    Art.rrect(c, x - 5, y - 110, 10, 112, 3, '#ffd23f', '#a88a10', 2);
    P(c, [[x - 80, y - 100], [x, y - 140], [x + 80, y - 100]], '#ff6fa8', '#a83a6a', 3);
    for (let k = 0; k < 8; k++) { c.fillStyle = k % 2 ? '#fff' : '#ff6fa8'; c.beginPath(); c.arc(x - 70 + k * 20, y - 100, 10, 0, Math.PI); c.fill(); }
    const list = kids.slice(0, 4).map((i, k) => { const a = t * 1.2 + k * Math.PI / 2; return [Math.sin(a), Math.cos(a), i, k]; }).sort((a, b) => a[1] - b[1]);
    for (const [s, cz, i, k] of list) {
      const px = x + s * 58, py = y + cz * 14 - 6, bob = Math.sin(t * 4 + k) * 8;
      c.strokeStyle = '#ccc'; c.lineWidth = 2; c.beginPath(); c.moveTo(px, y - 100); c.lineTo(px, py - 20 + bob); c.stroke();
      pet(c, px, py + bob, i, t, false);
    }
  }
  function riesenrad(c, x, y, t, kids) {
    const r = 92;
    c.strokeStyle = '#8899aa'; c.lineWidth = 6; c.beginPath(); c.moveTo(x - 50, y + r + 30); c.lineTo(x, y); c.lineTo(x + 50, y + r + 30); c.stroke();
    c.strokeStyle = '#d8e4f0'; c.lineWidth = 4; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.stroke();
    for (let k = 0; k < 8; k++) {
      const a = t * 0.35 + k * Math.PI / 4, gx = x + Math.cos(a) * r, gy = y + Math.sin(a) * r;
      c.strokeStyle = '#d8e4f0'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(gx, gy); c.stroke();
      Art.rrect(c, gx - 16, gy, 32, 22, 6, `hsl(${k * 45},80%,60%)`, '#333', 2);
      if (kids[k] != null) { c.save(); c.beginPath(); c.rect(gx - 20, gy - 40, 40, 44); c.clip(); pet(c, gx, gy + 14, kids[k], t, false, 0.8); c.restore(); }
    }
    C(c, x, y, 10, '#ffd23f', '#a88a10');
  }
  // Achterbahn hoch über den Hütten: ein Wagen voller Babys saust mit Looping
  function achterbahn(c, x, y, t, kids) {
    const pt = u => { // u 0..1 entlang der Strecke
      const L = 0.62; if (u < L) { const v = u / L; return [x - 160 + v * 320, y - 40 - Math.sin(v * Math.PI * 2) * 34 - Math.sin(v * Math.PI) * 20]; }
      const v = (u - L) / (1 - L), a = Math.PI / 2 + v * Math.PI * 2; return [x + 160 - 40 * Math.cos(a - Math.PI / 2) * 0 + Math.cos(a) * 34 * (v < 1 ? 1 : 0) - (1 - v) * 0, y - 74 + Math.sin(a) * 34];
    };
    c.strokeStyle = '#a0603a'; c.lineWidth = 3; for (let k = 0; k <= 8; k++) { const [px, py] = pt(k / 8 * 0.62); c.beginPath(); c.moveTo(px, py); c.lineTo(px, y + 56); c.stroke(); }
    c.strokeStyle = '#e33'; c.lineWidth = 5; c.beginPath(); for (let k = 0; k <= 60; k++) { const [px, py] = pt(k / 60 * 0.62); k ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke();
    c.beginPath(); c.arc(x + 160, y - 74, 34, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = '#a0603a'; c.lineWidth = 3; c.beginPath(); c.moveTo(x + 150, y - 40); c.lineTo(x + 140, y + 56); c.moveTo(x + 170, y - 40); c.lineTo(x + 180, y + 56); c.stroke();
    // Wagen: fährt hin und her über die Hügel und dreht dann den Looping
    const ph = (t * 0.16) % 1, u = ph < 0.62 ? ph : ph;
    let cx, cy, ang;
    if (ph < 0.62) { [cx, cy] = pt(ph); const [nx, ny] = pt(Math.min(0.62, ph + 0.01)); ang = Math.atan2(ny - cy, nx - cx); }
    else { const v = (ph - 0.62) / 0.38, a = Math.PI / 2 - v * Math.PI * 2; cx = x + 160 + Math.cos(a) * 34; cy = y - 74 + Math.sin(a) * 34; ang = a - Math.PI / 2; }
    c.save(); c.translate(cx, cy); c.rotate(ang);
    for (let k = 0; k < Math.min(3, kids.length); k++) { c.save(); c.beginPath(); c.rect(-26 + k * 14 - 8, -40, 20, 36); c.clip(); pet(c, -20 + k * 14, -4, kids[k], t, false, 0.55); c.restore(); }
    Art.rrect(c, -30, -10, 46, 12, 5, '#ffd23f', '#7a5a00', 2); C(c, -22, 3, 3, '#333'); C(c, 8, 3, 3, '#333');
    c.restore();
    if (kids.length && Math.floor(t * 0.16 % 1 * 10) === 6) { Art.heartShape(c, cx, cy - 30, 7, '#ff3d6e', '#fff'); }
  }
  // Heißluftballon mit Babys im Korb schwebt über den Himmel
  function ballon(c, x, y, t, kids) {
    const bx = ((t * 18) % (W + 300)) - 150, by = y + Math.sin(t * 0.8) * 12;
    c.strokeStyle = '#6b4a2a'; c.lineWidth = 2; c.beginPath(); c.moveTo(bx - 26, by + 10); c.lineTo(bx - 14, by + 52); c.moveTo(bx + 26, by + 10); c.lineTo(bx + 14, by + 52); c.stroke();
    for (let k = 0; k < 6; k++) { c.fillStyle = ['#ff5a5a', '#ffd23f', '#3fd34a', '#3a7bff', '#b06bff', '#ff8c1a'][k]; c.beginPath(); c.ellipse(bx - 25 + k * 10, by - 18, 6, 38, 0, 0, Math.PI * 2); c.fill(); }
    c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 2; c.beginPath(); c.ellipse(bx, by - 18, 36, 40, 0, 0, Math.PI * 2); c.stroke();
    for (let k = 0; k < Math.min(3, kids.length); k++) pet(c, bx - 12 + k * 12, by + 52, kids[k], t, false, 0.55);
    Art.rrect(c, bx - 18, by + 44, 36, 16, 4, '#b07a40', '#6b4a2a', 2);
  }
  // Feuerwerk über dem Dorf
  function feuerwerk(c, x, y, t) {
    for (let i = 0; i < 4; i++) { const ph = (t * 0.45 + i / 4) % 1, fx = 120 + ((i * 263 + Math.floor(t * 0.45 + i / 4) * 191) % 720), fy = 70 + (i % 2) * 40;
      if (ph < 0.3) { C(c, fx, fy + (0.3 - ph) * 500, 3, '#fff'); continue; }
      const q = (ph - 0.3) / 0.7; c.globalAlpha = 1 - q; for (let k = 0; k < 14; k++) { const a = k * 0.449; C(c, fx + Math.cos(a) * q * 70, fy + Math.sin(a) * q * 70 + q * q * 20, 3.5, `hsl(${(i * 90 + k * 8) % 360},95%,62%)`); } c.globalAlpha = 1; }
  }
  // Plätze im Bild (x, y) – hinten zuerst
  const POS = { achterbahn: [200, 170], ballon: [480, 110], feuerwerk: [480, 90], riesenrad: [690, 175], schaukel: [110, 360], rutsche: [290, 345], trampolin: [470, 330], karussell: [640, 360], wasser: [840, 400], fussball: [480, 470] };
  function plan(total) { return SPOTS.filter(s => total >= s.need).map(s => s.id); }
  function slots(id) { return { schaukel: 2, rutsche: 3, wasser: 5, fussball: 6, trampolin: 3, karussell: 4, riesenrad: 8, achterbahn: 3, ballon: 3 }[id] || 0; }
  // info: { before, add, visit, final, heroes, hats }
  // Abgabe: die Helden bleiben am Blumentor stehen, die Babys hüpfen einzeln im Bogen ins Dorf
  const T0 = 2.4, FLY = 0.75;
  function gap(add) { return Math.min(0.3, 4.5 / Math.max(1, add)); }
  function landed(st, info) { return U.clamp(Math.floor((st - T0 - FLY) / gap(info.add)) + 1, 0, info.add); }
  function arrEnd(info) { return info.add > 0 ? Math.max(4.5, T0 + (info.add - 1) * gap(info.add) + FLY + 0.6) : 4.5; }
  // Das Dorf wächst zur Seite: links der Dino-Strand, rechts Zirkus und Raketenplatz (die Kamera fliegt nach der Abgabe einmal durch)
  const ZONES = [{ id: 'strand', need: 60, x: -W }, { id: 'zirkus', need: 120, x: W }];
  function zones(total) { return ZONES.filter(z => total >= z.need); }
  function spot(i) {
    if (i < 140) return [60 + ((i * 173) % 840), 300 + ((i * 97) % 230)];
    const zs = [{ x: 0 }].concat(ZONES.filter(z => i >= z.need)), z = zs[i % zs.length];
    return [z.x + 60 + ((i * 173) % 840), 330 + ((i * 97) % 200)];
  }
  // Kamera-Rundflug: erst neue Gebiete, dann alle anderen, zurück zur Mitte; je Halt 1,8 s Flug + 3,2 s Schauen
  const LEG = 5;
  function tourStops(info) { const zs = zones(info.before + info.add); const fresh = zs.filter(z => info.before < z.need); return fresh.concat(zs.filter(z => !fresh.includes(z))).map(z => z.x); }
  function tourStart(info) { return (info.add > 0 ? arrEnd(info) : 4.5) + 1.2; }
  function tourLen(info) { const n = tourStops(info).length; return n ? (n + 1) * LEG : 0; }
  function camAt(st, info) {
    const stops = tourStops(info); if (!stops.length) return 0;
    let q = st - tourStart(info); if (q < 0) return 0; const L = (stops.length + 1) * LEG;
    if (q >= L) { if (!info.menu) return 0; q = q % (L + 6); if (q >= L) return 0; }
    const path = [0].concat(stops, [0]), k = Math.floor(q / LEG), f = U.clamp((q - k * LEG) / 1.8, 0, 1), e = f * f * (3 - 2 * f);
    return path[k] + (path[k + 1] - path[k]) * e;
  }
  // Antippen: Babys hüpfen, der Opa macht Quatsch
  let lastPets = [], lastOpa = null, lastCam = 0;
  function click(x, y, st, info) {
    x += lastCam;
    if (lastOpa && Math.abs(x - lastOpa[0]) < 40 && y > lastOpa[1] - 110 && y < lastOpa[1] + 10) { info.opaPoke = st; info.opaN = (info.opaN || 0) + 1; Sound.play(['bounce', 'hurt', 'pop'][info.opaN % 3] || 'pop'); return true; }
    let best = null, bd = 34;
    for (const [px, py, i] of lastPets) { const d = Math.hypot(px - x, py - 16 - y); if (d < bd) { bd = d; best = i; } }
    if (best != null) { (info.pokes = info.pokes || {})[best] = st; Sound.play('hop'); return true; }
    // auf die Wiese getippt: ein Ball fliegt hin, die nächsten Babys rennen hinterher und kicken ihn herum
    if (y > 300 && y < H - 20) {
      const near = lastPets.map(([px, py, i]) => [Math.hypot(px - x, py - y), i]).sort((a, b) => a[0] - b[0]).slice(0, 8).map(q => q[1]);
      const pts = [[x, y]]; for (let k = 0; k < 6; k++) { const [lx, ly] = pts[k]; pts.push([U.clamp(lx + (Math.random() - 0.5) * 260, 40, W - 40), U.clamp(ly + (Math.random() - 0.5) * 120, 320, H - 30)]); }
      info.ball = { st, pts, kids: new Set(near) }; Sound.play('kick'); return true;
    }
    return false;
  }
  // ---------- neue Gebiete ----------
  // Dino-Strand (links): Meer mit Surf-Babys, Segelboot, Sandburg, Sonnenschirme, Leuchtturm
  function strand(c, x0, t, night, total) {
    const sea = c.createLinearGradient(0, 236, 0, 340); sea.addColorStop(0, night ? '#1a3a70' : '#3aa8e8'); sea.addColorStop(1, night ? '#24508a' : '#6fd0ff');
    c.fillStyle = sea; c.fillRect(x0 - 2, 236, W + 4, 110);
    c.fillStyle = night ? '#b8a070' : '#f3dca0'; c.beginPath(); c.moveTo(x0 - 2, 336); for (let x = 0; x <= W; x += 40) c.lineTo(x0 + x, 334 + Math.sin(x / 70 + t * 1.5) * 5); c.lineTo(x0 + W + 2, H); c.lineTo(x0 - 2, H); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 3; c.beginPath(); for (let x = 0; x <= W; x += 20) c.lineTo(x0 + x, 334 + Math.sin(x / 70 + t * 1.5) * 5); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 2; for (let k = 0; k < 12; k++) { const wx = x0 + ((k * 97 + t * 20) % W), wy = 252 + (k * 23) % 70; c.beginPath(); c.arc(wx, wy, 8, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
    for (let k = 0; k < 16; k++) { c.fillStyle = k % 2 ? '#e8c880' : '#fff4dc'; c.beginPath(); c.ellipse(x0 + (k * 151) % W, 370 + (k * 53) % 160, 3, 2, 0, 0, Math.PI * 2); c.fill(); }
    // Leuchtturm
    const lx = x0 + 70; for (let k = 0; k < 5; k++) Art.rrect(c, lx - 18 + k * 1.5, 150 + k * 36, 36 - k * 3, 36, 2, k % 2 ? '#fff' : '#e33', '#733', 1.5);
    Art.rrect(c, lx - 14, 130, 28, 22, 4, '#ffe9a0', '#555', 2); P(c, [[lx - 20, 132], [lx, 108], [lx + 20, 132]], '#e33', '#733', 2);
    if (night) { const a = t * 1.2; c.fillStyle = 'rgba(255,240,150,0.25)'; c.beginPath(); c.moveTo(lx, 140); c.lineTo(lx + Math.cos(a) * 300, 140 + Math.sin(a) * 40 - 30); c.lineTo(lx + Math.cos(a) * 300, 140 + Math.sin(a) * 40 + 30); c.fill(); }
    // Segelboot mit Babys
    const bx = x0 + 200 + ((t * 18) % 700), by = 262 + Math.sin(t * 1.4) * 3;
    P(c, [[bx - 40, by], [bx + 40, by], [bx + 28, by + 16], [bx - 28, by + 16]], '#a0602a', '#5a3a1a', 2); c.fillStyle = '#5a3a1a'; c.fillRect(bx - 2, by - 56, 4, 56);
    P(c, [[bx + 2, by - 54], [bx + 36, by - 8], [bx + 2, by - 8]], '#fff', '#aaa', 1.5); P(c, [[bx - 2, by - 48], [bx - 26, by - 8], [bx - 2, by - 8]], '#ff6fa8', '#c35', 1.5);
    for (let k = 0; k < 3; k++) pet(c, bx - 22 + k * 20, by + 2, 300 + k, t, false, 0.7);
    // Surf-Babys reiten die Wellen
    for (let k = 0; k < 4; k++) { const sx = x0 + 120 + ((t * (40 + k * 9) + k * 230) % 760), sy = 318 - k * 14 + Math.sin(t * 3 + k) * 6, tilt = Math.sin(t * 3 + k) * 0.2;
      c.save(); c.translate(sx, sy); c.rotate(tilt); c.fillStyle = ['#ffd23f', '#ff6fa8', '#4de3ff', '#7ad36b'][k]; c.beginPath(); c.ellipse(0, 0, 26, 5, 0, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#333'; c.lineWidth = 1.5; c.stroke(); c.restore();
      pet(c, sx, sy - 2, 310 + k, t, true, 0.8); c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 2; c.beginPath(); c.arc(sx - 30, sy + 2, 10, Math.PI * 0.2, Math.PI * 0.9); c.stroke(); }
    // Schwimmring-Babys
    for (let k = 0; k < 3; k++) { const rx = x0 + 560 + k * 90, ry = 290 + Math.sin(t * 2 + k) * 4; c.lineWidth = 7; c.strokeStyle = ['#ff3d3d', '#ffb02e', '#3a7bff'][k]; c.beginPath(); c.ellipse(rx, ry, 18, 7, 0, 0, Math.PI * 2); c.stroke(); c.save(); c.beginPath(); c.rect(rx - 30, ry - 60, 60, 60); c.clip(); pet(c, rx, ry + 10, 320 + k, t, false, 0.8); c.restore(); }
    // Sonnenschirme mit Handtüchern
    for (let k = 0; k < 3; k++) { const ux = x0 + 380 + k * 170, uy = 470 + (k % 2) * 30; Art.rrect(c, ux - 30, uy - 6, 60, 22, 4, ['#ff9ac0', '#9bd5ff', '#fff6b0'][k], '#888', 1.5); c.fillStyle = '#ddd'; c.fillRect(ux + 18, uy - 74, 3, 74);
      for (let j = 0; j < 6; j++) { const a0 = Math.PI + j * Math.PI / 6; c.fillStyle = j % 2 ? '#fff' : ['#e33', '#3a7bff', '#2fa84f'][k]; c.beginPath(); c.moveTo(ux + 20, uy - 74); c.arc(ux + 20, uy - 74, 44, a0, a0 + Math.PI / 6); c.fill(); }
      pet(c, ux - 8, uy + 10, 330 + k, t, false, 0.85); }
    // Sandburg, zwei Babys bauen mit Eimer
    const cx = x0 + 230, cy = 470; Art.rrect(c, cx - 44, cy - 30, 88, 32, 3, '#e8c070', '#a87a3a', 2); for (const dx of [-36, 0, 36]) { Art.rrect(c, cx + dx - 12, cy - 62, 24, 34, 2, '#e8c070', '#a87a3a', 2); for (let j = 0; j < 3; j++) c.fillRect(cx + dx - 12 + j * 9, cy - 68, 5, 6); }
    c.fillStyle = '#a87a3a'; c.fillRect(cx + 34, cy - 96, 2, 32); P(c, [[cx + 36, cy - 96], [cx + 54, cy - 90], [cx + 36, cy - 84]], '#ff3d6e');
    pet(c, cx - 70, cy + 6 - Math.abs(Math.sin(t * 6)) * 6, 340, t, true); pet(c, cx + 72, cy + 6 - Math.abs(Math.sin(t * 6 + 1)) * 6, 341, t, true); Art.rrect(c, cx + 84, cy - 14, 14, 16, 3, '#3a7bff', '#123', 1.5);
    // Krabbe läuft seitwärts
    const kx = x0 + 600 + Math.sin(t * 0.8) * 120; c.fillStyle = '#e8442a'; c.beginPath(); c.ellipse(kx, 520, 11, 6, 0, 0, Math.PI * 2); c.fill(); C(c, kx - 12, 512, 4, '#e8442a'); C(c, kx + 12, 512, 4, '#e8442a'); C(c, kx - 4, 512, 2, '#fff'); C(c, kx + 4, 512, 2, '#fff');
    // Schild
    Art.rrect(c, x0 + W / 2 - 100, 140, 200, 40, 10, '#b07a40', '#6b4a2a', 3); c.font = 'bold 22px sans-serif'; c.textAlign = 'center'; c.fillStyle = '#fff6d8'; c.fillText('🏖️ Dino-Strand', x0 + W / 2, 168);
  }
  // Zirkus und Raketenplatz (rechts)
  function zirkus(c, x0, t, night, total) {
    c.fillStyle = '#7fcf6a'; c.beginPath(); c.moveTo(x0 - 2, 250); for (let x = 0; x <= W; x += 40) c.lineTo(x0 + x, 236 - Math.sin(x / 120 + 2) * 26); c.lineTo(x0 + W + 2, H); c.lineTo(x0 - 2, H); c.fill();
    c.fillStyle = '#62bb4e'; c.fillRect(x0 - 2, 262, W + 4, H - 262); for (let k = 0; k < 40; k++) { c.fillStyle = k % 3 ? '#57ad44' : '#ff9ac0'; c.fillRect(x0 + (k * 137) % W, 270 + (k * 71) % 260, 4, k % 3 ? 8 : 4); }
    if (night) { c.fillStyle = 'rgba(20,30,80,0.28)'; c.fillRect(x0 - 2, 230, W + 4, H - 230); }
    // Zirkuszelt mit Fahnen
    const zx = x0 + 300, zy = 360;
    for (let k = 0; k < 10; k++) { const a = k / 10, b = (k + 1) / 10; P(c, [[zx - 160 + a * 320, zy], [zx - 160 + b * 320, zy], [zx, zy - 170]], k % 2 ? '#fff' : '#e33', '#922', 1); }
    Art.rrect(c, zx - 160, zy - 4, 320, 70, 4, '#e33', '#922', 2); for (let k = 0; k < 8; k++) Art.rrect(c, zx - 156 + k * 40, zy - 4, 20, 70, 0, '#fff');
    P(c, [[zx - 34, zy + 66], [zx, zy + 6], [zx + 34, zy + 66]], '#3a1a1a'); c.fillStyle = '#ffd23f'; c.fillRect(zx - 2, zy - 210, 3, 42); P(c, [[zx + 1, zy - 210], [zx + 28 + Math.sin(t * 6) * 3, zy - 202], [zx + 1, zy - 194]], '#3a7bff');
    if (night) for (let k = 0; k < 12; k++) { const lx = zx - 150 + k * 27; C(c, lx, zy - 2, 4, Math.floor(t * 3 + k) % 2 ? '#ffe066' : '#ff6fa8'); }
    // Seiltänzer-Baby über dem Zelt, Ball-Balancierer, Jongleur
    c.strokeStyle = '#333'; c.lineWidth = 2; c.beginPath(); c.moveTo(zx - 200, 170); c.lineTo(zx + 200, 170); c.stroke(); c.fillStyle = '#8a5a30'; c.fillRect(zx - 204, 170, 6, 200); c.fillRect(zx + 198, 170, 6, 200);
    const wx = zx + Math.sin(t * 0.6) * 170; c.save(); c.translate(wx, 170); c.rotate(Math.sin(t * 3) * 0.15); pet(c, 0, 0, 400, t, true); c.fillStyle = '#ffd23f'; c.fillRect(-30, -22, 60, 3); c.restore();
    const ballX = x0 + 560, ballY = 470; C(c, ballX, ballY, 26, '#3a7bff', '#123', 2); c.fillStyle = '#ffd23f'; c.fillRect(ballX - 26, ballY - 4, 52, 8); c.save(); c.translate(ballX, ballY - 24); c.rotate(Math.sin(t * 2.5) * 0.25); pet(c, 0, 0, 401, t, false); c.restore();
    pet(c, x0 + 160, 500, 402, t, false); for (let k = 0; k < 3; k++) { const ph = (t * 1.6 + k / 3) % 1, jx = x0 + 160 + Math.cos(ph * Math.PI * 2) * 22, jy = 440 - Math.abs(Math.sin(ph * Math.PI)) * 50; C(c, jx, jy, 6, ['#ff3d3d', '#ffe066', '#4de3ff'][k], '#333', 1.5); }
    // Zuckerwatte-Stand
    Art.rrect(c, x0 + 420, 470, 60, 40, 5, '#ff9ac0', '#a35', 2); for (let k = 0; k < 4; k++) Art.rrect(c, x0 + 420 + k * 15, 456, 15, 14, 0, k % 2 ? '#fff' : '#ff6fa8'); for (let k = 0; k < 2; k++) C(c, x0 + 434 + k * 30, 446, 10, '#ffc0e0');
    // Raketenplatz: Babys steigen ein, 3-2-1, Start mit Feuer und Rauch, Kapsel schwebt am Fallschirm zurück
    const rx = x0 + 780, ry = 470, per = 16, ph = t % per; let lift = 0;
    Art.rrect(c, rx - 60, ry, 120, 18, 4, '#777', '#333', 2); c.fillStyle = '#555'; c.fillRect(rx - 56, ry - 150, 8, 150);
    if (ph > 8) { const q = ph - 8; lift = q * q * 60; }
    if (ph > 7.5 && ph < 13) for (let k = 0; k < 8; k++) { const sm = (t * 1.5 + k / 8) % 1; c.globalAlpha = 0.6 * (1 - sm); C(c, rx + (k - 3.5) * 14 * (1 + sm * 2), ry + 4 - sm * 30, 10 + sm * 26, '#eee'); } c.globalAlpha = 1;
    if (ry - lift > -200) { c.save(); c.translate(rx, ry - lift);
      if (ph > 7.5) for (let k = 0; k < 3; k++) { const fl = 30 + Math.random() * 25; P(c, [[-12 + k * 2, 0], [0, fl * (1 - k * 0.25)], [12 - k * 2, 0]], ['#ff5a1a', '#ffb02e', '#fff6b0'][k]); }
      Art.rrect(c, -22, -110, 44, 110, 14, '#f4f4f8', '#556', 2); P(c, [[-22, -96], [0, -150], [22, -96]], '#e33', '#922', 2); C(c, 0, -70, 12, '#bfe9ff', '#556', 3);
      P(c, [[-22, -30], [-40, 0], [-22, 0]], '#e33', '#922', 2); P(c, [[22, -30], [40, 0], [22, 0]], '#e33', '#922', 2);
      c.save(); c.beginPath(); c.arc(0, -70, 10, 0, Math.PI * 2); c.clip(); pet(c, 0, -56, 410, t, false, 0.6); c.restore(); c.restore(); }
    if (ph > 4.5 && ph < 7.5) { const n = 3 - Math.floor(ph - 4.5), q = (ph - 4.5) % 1; c.font = `bold ${60 + q * 30}px sans-serif`; c.textAlign = 'center'; c.globalAlpha = 1 - q * 0.6; c.lineWidth = 6; c.strokeStyle = '#000'; c.strokeText(String(n), rx, ry - 190); c.fillStyle = '#ffe066'; c.fillText(String(n), rx, ry - 190); c.globalAlpha = 1; }
    if (ph < 4.5) for (let k = 0; k < 3; k++) { const q = U.clamp((ph - k * 1.2) / 1.2, 0, 1); if (q < 1) pet(c, rx - 120 + q * 110, ry + 10 - Math.sin(q * Math.PI) * 30, 411 + k, t, true); }
    if (ph > 13) { const q = (ph - 13) / 3, px = rx + 120 - q * 120, py = 60 + q * 380; c.strokeStyle = '#555'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(px - 20, py - 40); c.lineTo(px, py); c.lineTo(px + 20, py - 40); c.stroke(); c.fillStyle = '#ff6fa8'; c.beginPath(); c.arc(px, py - 40, 24, Math.PI, 0); c.fill(); C(c, px, py, 12, '#f4f4f8', '#556', 2); pet(c, px, py + 10, 410, t, false, 0.6); }
    // Zuschauer winken (die Babys aus der Rakete)
    for (let k = 0; k < 5; k++) pet(c, rx - 150 + k * 30, ry + 50, 420 + k, t, ph > 8 && ph < 12);
    Art.rrect(c, x0 + W / 2 - 120, 140, 240, 40, 10, '#b07a40', '#6b4a2a', 3); c.font = 'bold 22px sans-serif'; c.textAlign = 'center'; c.fillStyle = '#fff6d8'; c.fillText('🎪 Zirkus & 🚀', x0 + W / 2, 168);
  }
  const bgCache = {};
  function draw(c, st, info) {
    const t = st, total = info.before + landed(st, info);
    const shown = info.before + info.add;
    // Himmel, Sonne, Wolken, Hügel
    const hr = new Date().getHours(), night = !info.final && (hr >= 19 || hr < 7);
    // fester Hintergrund (Himmel, Hügel, Wiese, Weg) wird nur einmal gemalt und dann als Bild benutzt
    const bsc = Math.min(2, Math.max(1, Math.round(Math.abs(c.getTransform().a) * 2) / 2)), bgKey = (info.final ? 'f' : night ? 'n' : 'd') + bsc;
    if (!bgCache[bgKey]) {
      const mk = () => { const cv = document.createElement('canvas'); cv.width = W * bsc; cv.height = H * bsc; const q = cv.getContext('2d'); q.scale(bsc, bsc); return [cv, q]; };
      const [skyCv, q1] = mk(); const sky = q1.createLinearGradient(0, 0, 0, 260); sky.addColorStop(0, info.final ? '#ffb36b' : night ? '#1a2350' : '#7cc8ff'); sky.addColorStop(1, night ? '#5a5a9a' : '#dff4ff'); q1.fillStyle = sky; q1.fillRect(0, 0, W, H);
      const [grCv, q] = mk();
      q.fillStyle = '#7fcf6a'; q.beginPath(); q.moveTo(0, 250); for (let x = 0; x <= W; x += 40) q.lineTo(x, 236 - Math.sin(x / 120) * 26); q.lineTo(W, H); q.lineTo(0, H); q.fill();
      q.fillStyle = '#62bb4e'; q.fillRect(0, 262, W, H - 262);
      for (let k = 0; k < 40; k++) { const x = (k * 137) % W, y = 270 + (k * 71) % 260; q.fillStyle = k % 3 ? '#57ad44' : '#ffd23f'; q.fillRect(x, y, 4, k % 3 ? 8 : 4); }
      if (night) { q.fillStyle = 'rgba(20,30,80,0.28)'; q.fillRect(0, 230, W, H - 230); }
      q.fillStyle = '#d9c08a'; q.beginPath(); q.moveTo(-10, 285); q.quadraticCurveTo(300, 270, 470, 292); q.lineTo(470, 312); q.quadraticCurveTo(300, 292, -10, 310); q.fill();
      bgCache[bgKey] = [skyCv, grCv];
    }
    c.drawImage(bgCache[bgKey][0], 0, 0, W, H);
    if (night) { for (let k = 0; k < 40; k++) { const a = (Math.sin(t * 2 + k) + 1) / 2; c.globalAlpha = 0.4 + a * 0.6; Art.star(c, (k * 211) % W, (k * 37) % 200, 2 + (k % 3), 1, '#fff'); } c.globalAlpha = 1; C(c, 860, 70, 34, '#fff6d0'); C(c, 874, 60, 30, '#1a2350'); }
    else { C(c, 860, 70, 38, '#ffe066'); C(c, 860, 70, 50, 'rgba(255,224,102,0.3)'); }
    for (let k = 0; k < 4; k++) { const cx = ((k * 290 + t * 12) % (W + 200)) - 100, cy = 50 + k * 22; C(c, cx, cy, 22, '#fff'); C(c, cx + 24, cy + 4, 18, '#fff'); C(c, cx - 22, cy + 6, 16, '#fff'); }
    const cam = camAt(st, info); lastCam = cam;
    c.save(); c.translate(-cam, 0);
    c.drawImage(bgCache[bgKey][1], 0, 0, W, H);
    const zs = zones(shown);
    for (const z of zs) { if (Math.abs(z.x - cam) >= W) continue; const isNewZ = info.before < z.need;
      if (z.id === 'strand') strand(c, z.x, t, night, total); else zirkus(c, z.x, t, night, total);
      if (isNewZ) { neu(c, z.x + W / 2 + 150, 120, t); if (Math.abs(z.x - cam) < 200) sparkle(c, z.x + W / 2 - 190, 110, t); } }
    // Hütten und Bäume hinten (mehr Hütten bei mehr Dinos)
    const huts = Math.min(7, 2 + Math.floor(shown / 15));
    const hx = [60, 200, 900, 770, 340, 560, 470];
    tree(c, 20, 262, 0.9, t); tree(c, 940, 262, 0.9, t);
    if (!plan(shown).includes('riesenrad')) tree(c, 690, 250, 1.1, t);
    for (let k = 0; k < huts; k++) hut(c, hx[k], 255, 0.8, ['#c98a4a', '#b87840', '#d89a5a'][k % 3]);
    if (night) for (let k = 0; k < huts; k++) { const fl = 0.7 + Math.sin(t * 6 + k) * 0.15; c.globalAlpha = fl * 0.5; C(c, hx[k], 238, 26, '#ffd23f'); c.globalAlpha = 1; Art.rrect(c, hx[k] - 7, 230, 14, 14, 3, '#ffe9a0', '#7a5a2a', 2); }
    // Vögel ziehen am Tag über den Himmel
    if (!night) for (let k = 0; k < 3; k++) { const bx = ((t * (34 + k * 6) + k * 330) % (W + 120)) - 60, by = 110 + k * 26 + Math.sin(t * 1.3 + k) * 8, w = Math.sin(t * 9 + k * 2) * 5;
      c.strokeStyle = '#334'; c.lineWidth = 2.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(bx - 9, by - w); c.quadraticCurveTo(bx - 4, by - 5, bx, by); c.quadraticCurveTo(bx + 4, by - 5, bx + 9, by - w); c.stroke(); c.lineCap = 'butt'; }
    // Sternschnuppe über dem Dorf in der Nacht
    if (night) { const n = Math.floor(t / 6), k = (t % 6) / 1.1; if (k < 1) { const sx = ((n * 331) % 600) + 80, sy = ((n * 97) % 80) + 20, x = sx + k * 240, y = sy + k * 90, a = Math.sin(k * Math.PI);
      const g = c.createLinearGradient(x - 80, y - 30, x, y); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, `rgba(255,255,220,${a})`); c.strokeStyle = g; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 80, y - 30); c.lineTo(x, y); c.stroke(); c.lineCap = 'butt'; } }
    // Glühwürmchen in der Nacht
    if (night) for (let k = 0; k < 18; k++) { const fx = (k * 157 + Math.sin(t * 0.7 + k) * 40) % W, fy = 300 + (k * 61) % 220 + Math.cos(t + k) * 14; c.globalAlpha = (Math.sin(t * 3 + k * 2) + 1) / 2; C(c, fx, fy, 3, '#e8ff7a'); C(c, fx, fy, 7, 'rgba(232,255,122,0.25)'); } c.globalAlpha = 1;
    // Dino-Zug (ab 350 Dinos): fährt vor den Hütten im Kreis durchs Dorf
    if (shown >= 350) {
      c.fillStyle = '#8a6a4a'; c.fillRect(0, 268, W, 4); c.fillStyle = '#6a4a2a'; for (let x = 0; x < W; x += 18) c.fillRect(x, 266, 8, 8);
      const zx = ((t * 70) % (W + 420)) - 220;
      for (let k = 0; k < 4; k++) { const wx = zx - 70 - k * 58; Art.rrect(c, wx - 24, 242, 48, 22, 5, ['#ff5a5a', '#3a7bff', '#3fd34a', '#ffd23f'][k], '#333', 2); C(c, wx - 14, 266, 6, '#333'); C(c, wx + 14, 266, 6, '#333'); for (let j = 0; j < 2; j++) { c.save(); c.beginPath(); c.rect(wx - 24, 200, 48, 46); c.clip(); pet(c, wx - 10 + j * 20, 250 - Math.abs(Math.sin(t * 6 + k + j)) * 3, 300 + k * 2 + j, t, false, 0.6); c.restore(); } }
      Art.rrect(c, zx - 30, 222, 60, 42, 6, '#2a6a3a', '#111', 2); Art.rrect(c, zx + 2, 212, 26, 22, 4, '#3a8a4a', '#111', 2); Art.rrect(c, zx - 26, 204, 12, 22, 3, '#333'); C(c, zx - 16, 266, 9, '#333', '#111', 2); C(c, zx + 14, 266, 9, '#333', '#111', 2);
      Art.rrect(c, zx + 6, 216, 14, 10, 3, '#bfe9ff');
      for (let k = 0; k < 4; k++) { const ph = (t * 1.2 + k / 4) % 1; c.globalAlpha = 1 - ph; C(c, zx - 20 - ph * 40, 198 - ph * 40, 6 + ph * 10, '#eee'); } c.globalAlpha = 1;
    }
    const spots = plan(shown), newly = SPOTS.filter(s => info.before < s.need && shown >= s.need).map(s => s.id);
    let n = 0; const take = id => { const k = slots(id), arr = []; for (let i = 0; i < k && n < total; i++) arr.push(n++); return arr; };
    const order = ['feuerwerk', 'ballon', 'achterbahn', 'riesenrad', 'schaukel', 'rutsche', 'trampolin', 'karussell', 'wasser', 'fussball'];
    const kidsOf = {}; for (const id of order) if (spots.includes(id) && !(info.before < SPOTS.find(q => q.id === id).need && total < SPOTS.find(q => q.id === id).need)) kidsOf[id] = take(id); else kidsOf[id] = [];
    // Schild
    Art.rrect(c, W / 2 - 110, 18, 220, 56, 10, '#b07a40', '#6b4a2a', 4);
    c.font = 'bold 26px sans-serif'; c.textAlign = 'center'; c.fillStyle = '#fff6d8'; c.fillText('🏡 Dino-Dorf', W / 2, 46);
    c.font = 'bold 20px sans-serif'; c.fillText('🦕 ' + total, W / 2, 68);
    for (const id of order) {
      if (!spots.includes(id)) continue;
      const [x, y] = POS[id], kids = kidsOf[id];
      // gerade neu gebaut: wächst aus dem Boden
      const isNew = newly.includes(id);
      const tg = isNew ? T0 + (SPOTS.find(q => q.id === id).need - info.before - 1) * gap(info.add) + FLY : 0;
      const grow = isNew ? U.clamp((st - tg) / 0.6, 0, 1) : 1;
      if (grow <= 0) continue;
      c.save(); c.translate(x, y); c.scale(grow, grow); c.translate(-x, -y);
      if (id === 'schaukel') schaukel(c, x, y, t, kids);
      else if (id === 'rutsche') rutsche(c, x, y, t, kids);
      else if (id === 'wasser') wasser(c, x, y, t, kids, info.visit % 4 === 2 && st > 7 && st < 9);
      else if (id === 'fussball') fussball(c, x, y, t, kids, info);
      else if (id === 'trampolin') trampolin(c, x, y, t, kids);
      else if (id === 'karussell') karussell(c, x, y, t, kids);
      else if (id === 'riesenrad') riesenrad(c, x, y, t, kids);
      else if (id === 'achterbahn') achterbahn(c, x, y, t, kids);
      else if (id === 'ballon') ballon(c, x, y, t, kids);
      else if (id === 'feuerwerk') feuerwerk(c, x, y, t);
      c.restore();
      if (isNew && st > tg) { if (st < tg + 1.5) sparkle(c, x, y - 40, t); neu(c, x + 50, y - 90, t); }
    }
    // Besiegte Bosse sind jetzt lieb und helfen im Dorf mit
    let bosses = {}; try { bosses = (typeof Album !== 'undefined' ? Album.get().boss : {}) || {}; } catch (e) {}
    const friend = (type, x, y, sc, fx, extra) => {
      if (!bosses[type]) return;
      if (extra) extra();
      c.save(); c.translate(x, y + Math.abs(Math.sin(t * 2 + x)) * -4); c.scale(sc * (fx || 1), sc);
      try { Art.enemy(c, { type, x: 0, y: 0, z: 0, fx: 1, dirx: 1, diry: 0, id: 7, hp: 1, maxHp: 1, state: 'walk', hurt: 0, rage: 0, r: 40 }, t); } catch (e) {}
      c.restore();
      if (Math.floor(t * 0.8 + x) % 3 === 0) Art.heartShape(c, x + 20, y - 150 * sc - 10, 8, '#ff3d6e', '#fff');
    };
    // Blitz-Wolke gießt die Blumen (mit Regenbogen)
    friend('blitzwolke', 160, 230, 0.35, 1, () => { for (let k = 0; k < 5; k++) { Art.circle(c, 130 + k * 15, 262, 5, ['#ff6fa8', '#ffe066', '#c59bff', '#ff8c1a', '#fff'][k]); } c.globalAlpha = 0.5; ['#ff3d3d', '#ffb02e', '#ffe066', '#7ad36b', '#4de3ff', '#9b5de5'].forEach((col, k) => { c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); c.arc(160, 262, 46 - k * 3, Math.PI, 0); c.stroke(); }); c.globalAlpha = 1; });
    // Ufo-Kapitän fliegt Babys im Traktorstrahl spazieren
    friend('ufoboss', 560 + Math.sin(t * 0.4) * 160, 200, 0.3, 1, () => { const ux = 560 + Math.sin(t * 0.4) * 160; c.fillStyle = 'rgba(150,255,190,0.25)'; c.beginPath(); c.moveTo(ux - 10, 186); c.lineTo(ux + 10, 186); c.lineTo(ux + 26, 250); c.lineTo(ux - 26, 250); c.fill(); pet(c, ux, 238 + Math.sin(t * 3) * 6, 5, t, false, 0.7); });
    // Lava-Rex grillt Würstchen
    friend('lavarex', 60, 515, 0.32, 1, () => { Art.rrect(c, 70, 490, 46, 10, 3, '#444'); for (let k = 0; k < 3; k++) Art.rrect(c, 74 + k * 14, 484, 10, 5, 2, '#c0582a'); for (let k = 0; k < 3; k++) { const ph = (t * 0.7 + k / 3) % 1; c.globalAlpha = 1 - ph; Art.circle(c, 92 + Math.sin(ph * 6) * 4, 478 - ph * 40, 4 + ph * 6, '#ccc'); } c.globalAlpha = 1; });
    // Mammut-Bot verkauft Eis
    friend('frostbot', 905, 520, 0.28, -1, () => { Art.rrect(c, 856, 470, 40, 34, 5, '#fff', '#6aa8e0', 2); for (let k = 0; k < 3; k++) { Art.circle(c, 864 + k * 12, 466, 6, ['#ff9ac0', '#fff6b0', '#9bd5ff'][k]); } });
    // Robo-Krake spritzt im Becken
    friend('krake', 860, 418, 0.24, 1, () => { for (let k = 0; k < 6; k++) { const ph = (t * 1.2 + k / 6) % 1; Art.circle(c, 860 + (k - 2.5) * 14 * ph * 3, 380 - Math.sin(ph * Math.PI) * 60, 3, '#bfe9ff'); } });
    // Stein-Golem trägt Babys auf den Schultern
    friend('steingolem', 760, 330, 0.3, -1, () => {});
    if (bosses.steingolem) { pet(c, 745, 280 + Math.sin(t * 3) * 2, 2, t, false, 0.7); pet(c, 776, 282 + Math.sin(t * 3 + 1) * 2, 4, t, false, 0.7); }
    // Robo-Kapitän verteilt Gold-Taler aus seiner Schatztruhe
    friend('kapitaen', 395, 300, 0.24, 1, () => { Art.chest(c, 430, 292, 1, t, true); for (let k = 0; k < 4; k++) { const ph = (t * 0.8 + k / 4) % 1; Art.circle(c, 430 + (k - 1.5) * 30 * ph, 280 - Math.sin(ph * Math.PI) * 40, 4, '#ffd23f', '#a07800', 1); } });
    // Robo-Sandwurm gräbt einen Tunnel: Babys sausen hinein und kommen woanders wieder raus
    if (bosses.sandwurm) { const ph = (t * 0.5) % 1; Art.circle(c, 330, 520, 14, '#5a3e1a'); Art.circle(c, 420, 525, 14, '#5a3e1a'); c.save(); c.translate(372, 528); c.scale(0.16, 0.16); try { Art.enemy(c, { type: 'sandwurm', x: 0, y: 0, z: 0, fx: 1, id: 7, hp: 1, maxHp: 1, state: 'up', hurt: 0, rage: 0, r: 40 }, t); } catch (e) {} c.restore(); if (ph < 0.5) pet(c, 330 - 30 + ph * 60, 518, 6, t, true, 0.6); else pet(c, 420 + (ph - 0.5) * 60, 522 - Math.sin((ph - 0.5) * 2 * Math.PI) * 30, 6, t, false, 0.6); }
    // Robo-König hält Wache am Tor
    friend('megabot', 40, 330, 0.3, 1);
    // Robo-Kaiser schiebt die Schaukel an
    friend('kaiser', 205, 380, 0.26, -1);
    // alle anderen Dinos spielen auf der Wiese (angetippter Ball: Babys jagen ihm nach)
    const bt = info.ball ? st - info.ball.st : 99; let bp = null, bh = 0;
    if (bt < 10) { const seg = 1.5, k = Math.max(0, Math.floor((bt - 1.2) / seg) + 1), pts = info.ball.pts, a = pts[Math.min(k, pts.length - 1)], b = pts[Math.min(k + 1, pts.length - 1)];
      const ph = k === 0 ? U.clamp(bt / 0.5, 0, 1) : 0, lf = U.clamp(((bt - 1.2) % seg) / 0.45, 0, 1);
      if (k === 0) { bp = [pts[0][0], pts[0][1]]; bh = (1 - ph) * 200; }
      else { const pa = pts[Math.min(k - 1, pts.length - 1)]; bp = [pa[0] + (a[0] - pa[0]) * lf, pa[1] + (a[1] - pa[1]) * lf]; bh = Math.sin(lf * Math.PI) * 40; }
    }
    const free = [];
    for (let i = n; i < Math.min(total, n + 400); i++) {
      const [gx, gy] = spot(i); if (gx < cam - 60 || gx > cam + W + 60) continue;
      let wx = gx + Math.sin(t * 0.7 + i) * 30, wy = gy + Math.cos(t * 0.5 + i * 1.3) * 10;
      if (bp && info.ball.kids.has(i)) { const f = U.clamp(bt / 1.1, 0, 1) * U.clamp((10 - bt) / 1.2, 0, 1), tx = bp[0] + Math.cos(i * 2.4) * 30, ty = bp[1] + Math.sin(i * 2.4) * 14 + 10; wx += (tx - wx) * f; wy += (ty - wy) * f; }
      free.push([wy, wx, i]);
    }
    free.sort((a, b) => a[0] - b[0]);
    lastPets = [];
    if (st < 0.1) loadWaves();
    for (const [y0, x, i] of free) { const pk = info.pokes && info.pokes[i] != null ? st - info.pokes[i] : 9, y = y0 - (pk < 0.7 ? Math.sin(pk / 0.7 * Math.PI) * 50 : 0); lastPets.push([x, y0, i]); pet(c, x, y, i, t, Math.sin(t * 0.7 + i) > -0.2, i >= info.before ? 0.9 : grown(i)); if (pk < 1.2) Art.heartShape(c, x, y - 44 - pk * 30, 8, '#ff3d6e', '#fff'); if ((i + Math.floor(t * 0.8)) % 9 === 0) Art.heartShape(c, x + 12, y - 40 - (t * 20 % 12), 6, '#ff3d6e'); }
    if (bp) { Art.shadow(c, bp[0], bp[1] + 14, 10); Art.ball(c, { x: bp[0], y: bp[1] - bh, vx: 0, vy: 0 }, t); }

    // Ankunft mit Blumentor
    if (info.add > 0 && st < 9) {
      const gx = 440, gy = 300, lead = Math.min(gx - 20, -80 + st * 190);
      // Tor
      for (const s2 of [-1, 1]) { Art.rrect(c, gx - 8 + s2 * 34, gy - 96, 12, 100, 4, '#8a5a30', '#5a3a1a', 2); }
      c.strokeStyle = '#3f9a36'; c.lineWidth = 12; c.beginPath(); c.arc(gx - 2, gy - 92, 40, Math.PI, 0); c.stroke();
      for (let k = 0; k < 9; k++) { const a = Math.PI + k * Math.PI / 8; C(c, gx - 2 + Math.cos(a) * 40, gy - 92 + Math.sin(a) * 40, 6, ['#ff6fa8', '#ffe066', '#fff', '#c59bff'][k % 4]); }
      const heroes = info.heroes || [];
      heroes.forEach((h, k) => { const stop = lead >= gx - 20; Art.hero(c, lead - k * 56, 302 + k * 8, { hero: h.hero, hat: h.hat, fx: 1, moving: !stop, atkT: stop && Math.floor(t * 2) % 2 ? 0.6 : 0, inv: 0 }, t + k); });
      const g = gap(info.add), line = [];
      for (let k = 0; k < info.add; k++) {
        const t0 = T0 + k * g, q = (st - t0) / FLY;
        if (q >= 1) continue;
        if (q < 0) { line.push(k); continue; }
        // im Flug: Bogen vom Tor zum Platz im Dorf, mit Glitzer-Spur
        const [tx, ty] = spot(info.before + k), sx = gx, sy = gy - 20;
        const x = sx + (tx - sx) * q, y = sy + (ty - sy) * q - Math.sin(q * Math.PI) * 130;
        for (let j = 1; j < 5; j++) { const qq = Math.max(0, q - j * 0.06); Art.star(c, sx + (tx - sx) * qq, sy + (ty - sy) * qq - Math.sin(qq * Math.PI) * 130 - 14, 5 - j, 2, `hsl(${(k * 40 + j * 30) % 360},90%,70%)`); }
        c.save(); c.translate(x, y); c.rotate(q * Math.PI * 2); c.translate(-x, -y); pet(c, x, y, info.before + k, t, false); c.restore();
        if (q > 0.85) { Art.heartShape(c, tx, ty - 50 - (q - 0.85) * 120, 10, '#ff3d6e', '#fff'); C(c, tx, ty - 4, 20 * (q - 0.85) * 6, 'rgba(255,255,255,0.4)'); }
      }
      // die Warteschlange rückt nach
      line.forEach((k, j) => pet(c, Math.min(lead - 120, gx - 60) - j * 24, 304 + (j % 2) * 8, info.before + k, t, lead < gx - 20 || j === 0));
      if (line.length > 0 && lead >= gx - 20) { const hop = Math.abs(Math.sin(t * 10)) * 6; Art.star(c, gx - 60, 250 - hop, 8, 4, '#ffe066', '#fff'); }
    }
    // Zähler hüpft bei jeder Landung
    if (info.add > 0) { const l = landed(st, info), ph = (st - T0 - FLY) - (l - 1) * gap(info.add); if (l > 0 && ph < 0.25 && l <= info.add) { c.font = 'bold 30px sans-serif'; c.textAlign = 'center'; c.fillStyle = '#ffe066'; c.strokeStyle = '#000'; c.lineWidth = 5; const yy = 100 - ph * 60; c.strokeText('+1', W / 2 + 90, yy); c.fillText('+1', W / 2 + 90, yy); } }
    // Der Opa und die lustige Szene (bei jedem Besuch eine andere)
    const gs = st < 4.5 ? st : Math.max(4.5, st - arrEnd(info) + 4.5);
    const gag = info.final ? 4 : [0, 1, 2, 3, 5, 6][info.visit % 6];
    let mood = 'idle', ox = 620, oy = 296;
    if (gs < 2) mood = 'idle';
    else if (gs < 4.5) mood = 'cheer';
    else if (gag === 0) mood = gs < 7.5 ? 'hammer' : 'cheer';             // Opa baut etwas
    else if (gag === 1) {                                                      // Babys schubsen Opa die Rutsche runter
      const q = U.clamp((gs - 5) / 1.4, 0, 1);
      ox = 620 - q * 70; oy = 296 + Math.sin(q * Math.PI) * -30;
      mood = gs > 6.4 && gs < 9 ? 'dizzy' : 'cheer';
      if (gs > 5 && gs < 6.4) for (let k = 0; k < 3; k++) pet(c, ox + 50 + k * 18, oy + 4, k + 1, t, true);
    } else if (gag === 2) mood = gs > 7 && gs < 10 ? 'wet' : 'cheer';       // Wasserbombe!
    else if (gag === 3) {                                                      // Fußball an den Kopf
      if (gs > 5 && gs < 6.2) { const q = (gs - 5) / 1.2; Art.ball(c, { x: 460 + q * 168, y: 420 - q * 194 - Math.sin(q * Math.PI) * 60, vx: 100, vy: 0 }, t); }
      mood = gs > 6.2 && gs < 9 ? 'bonk' : 'cheer';
    } else if (gag === 5) {                                                    // Opa hüpft auf dem Trampolin – viel zu hoch!
      if (gs > 5 && gs < 8) { const q = (gs - 5) / 3, h = Math.abs(Math.sin(q * Math.PI * 3)) * (60 + q * 160); oy = 296 - h; mood = 'cheer'; c.fillStyle = '#333'; c.beginPath(); c.ellipse(620, 300, 50, 14, 0, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#4a7fd9'; c.lineWidth = 5; c.stroke(); }
      else mood = gs >= 8 && gs < 10.5 ? 'dizzy' : 'cheer';
    } else if (gag === 6) {                                                    // Die Babys bringen Opa eine riesige Torte
      mood = gs > 6.5 ? 'cheer' : 'idle';
      if (gs > 4.6) {
        const q = U.clamp((gs - 4.6) / 1.8, 0, 1), tx = 300 + q * 230, ty = 330;
        for (let k = 0; k < 4; k++) pet(c, tx - 30 + k * 20, ty + 26, k + 2, t, q < 1);
        Art.rrect(c, tx - 34, ty - 22, 68, 30, 8, '#fff0f5', '#c77', 2.5); Art.rrect(c, tx - 26, ty - 44, 52, 24, 8, '#ffd1e0', '#c77', 2.5);
        for (let k = 0; k < 5; k++) Art.circle(c, tx - 28 + k * 14, ty - 22, 4, ['#ff3d6e', '#ffe066', '#4de3ff', '#7ad36b', '#c59bff'][k]);
        for (let k = 0; k < 3; k++) { Art.rrect(c, tx - 14 + k * 12, ty - 58, 4, 14, 1, '#4de3ff'); Art.circle(c, tx - 12 + k * 12, ty - 62 + Math.sin(t * 20 + k) * 1.5, 3.5, '#ffb02e'); }
        if (gs > 6.5) for (let k = 0; k < 6; k++) Art.heartShape(c, 600 + Math.sin(t * 2 + k) * 60, 220 - ((t * 40 + k * 30) % 120), 7, '#ff3d6e');
      }
    } else mood = 'cheer';
    if (gag === 2 && gs > 6 && gs < 7.2) { const q = (gs - 6) / 1.2; C(c, 840 - q * 212, 330 - q * 104 - Math.sin(q * Math.PI) * 80, 12, '#5ab8ff', '#1a6ab8', 2); }
    // Schatzkiste vom Opa: Kristalle als Dankeschön
    if (info.add > 0) {
      const t1 = arrEnd(info) + 0.3, q = st - t1, kx = ox + 70, ky = oy + 6;
      if (q > -3) {
        Art.shadow(c, kx, ky, 22);
        Art.rrect(c, kx - 20, ky - 24, 40, 24, 4, '#b07a40', '#5a3a1a', 2.5);
        const lid = q > 0 ? Math.min(1, q * 3) : 0;
        c.save(); c.translate(kx - 20, ky - 24); c.rotate(-lid * 1.2); Art.rrect(c, 0, -10, 40, 12, 5, '#c98a4a', '#5a3a1a', 2.5); Art.rrect(c, 16, -6, 8, 8, 2, '#ffd23f', '#8a6420', 1.5); c.restore();
        Art.rrect(c, kx - 20, ky - 16, 40, 4, 1, '#ffd23f');
        if (q > 0 && q < 3.5) {
          for (let k = 0; k < 14; k++) { const a = -Math.PI / 2 + (k - 7) * 0.16, v = 120 + (k % 4) * 30, tt = (q * 1.4 + k * 0.07) % 1.2; const x = kx + Math.cos(a) * v * tt, y = ky - 26 + Math.sin(a) * v * tt + 200 * tt * tt; c.fillStyle = '#4de3ff'; c.beginPath(); c.moveTo(x, y - 7); c.lineTo(x + 5, y); c.lineTo(x, y + 7); c.lineTo(x - 5, y); c.fill(); }
          c.font = 'bold 32px sans-serif'; c.textAlign = 'center'; c.lineWidth = 6; c.strokeStyle = '#000'; const ty = ky - 110 - Math.min(1, q) * 20;
          c.strokeText('💎 +' + info.add * 3, kx, ty); c.fillStyle = '#4de3ff'; c.fillText('💎 +' + info.add * 3, kx, ty);
        }
      }
    }
    if (info.opaPoke != null && st - info.opaPoke < 1.6) { mood = ['cheer', 'dizzy', 'wet', 'bonk'][(info.opaN || 0) % 4]; if (mood === 'cheer') oy -= Math.abs(Math.sin((st - info.opaPoke) * 8)) * 20; }
    lastOpa = [ox, oy];
    opa(c, ox, oy, t, mood);
    if (gag === 4 || (mood === 'cheer' && st > 9)) {
      for (let i = 0; i < 5; i++) { const ph = (t * 0.5 + i / 5) % 1, fx = 100 + ((i * 263) % 760), fy = 120 - ph * 40; for (let k = 0; k < 10; k++) { const a = k * 0.628; C(c, fx + Math.cos(a) * ph * 60, fy + Math.sin(a) * ph * 60, 4 * (1 - ph) + 1, `hsl(${i * 70},90%,65%)`); } }
    }
    if (info.final && st > 4) {
      ['megabot', 'lavarex', 'frostbot', 'krake', 'blitzwolke', 'steingolem', 'kapitaen', 'sandwurm', 'kaiser', 'ufoboss'].forEach((type, i) => {
        const x = 45 + i * 97, y = 530 + Math.abs(Math.sin(t * 5 + i)) * -10;
        c.save(); c.translate(x, y); c.scale(0.42, 0.42); try { Art.enemy(c, { type, x: 0, y: 0, z: 0, fx: 1, dirx: 1, diry: 0, id: i, hp: 1, maxHp: 1, state: 'walk', hurt: 0, rage: 0, r: 40 }, t); } catch (e) {} c.restore();
        Art.heartShape(c, x, y - 80, 9, '#ff3d6e', '#fff');
      });
    }
    c.restore();
    // Zähler bleibt beim Rundflug oben sichtbar
    if (Math.abs(cam) > 200) { Art.rrect(c, W / 2 - 70, 12, 140, 40, 10, 'rgba(0,0,0,0.45)'); c.font = 'bold 24px sans-serif'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText('🦕 ' + total, W / 2, 41); }
    // weiter-Zeichen
    if (st > 3 && !info.menu) { const a = 0.6 + Math.sin(t * 4) * 0.4; c.globalAlpha = a; Art.rrect(c, W - 120, H - 58, 108, 46, 14, 'rgba(0,0,0,0.5)'); c.font = 'bold 26px sans-serif'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText('➜', W - 86, H - 26); Art.padB(c, W - 44, H - 35, 12); c.globalAlpha = 1; }
    // Einblenden
    if (st < 0.5) { c.fillStyle = `rgba(255,255,255,${1 - st * 2})`; c.fillRect(0, 0, W, H); }
  }
  return { loadWaves, addWave, draw, click, plan, landed, arrEnd, tourLen, tourStart, opa, hut, SPOTS };
})();
