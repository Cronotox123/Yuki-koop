// Figuren: Bilder aus freien CC0-Paketen (js/sprites.js), alles andere mit Code gezeichnet.
'use strict';
const HEROES = {
  rex:   { name: 'T-Rex',      kind: 'dino', atk: 'biss',    color: '#ff7a2f', speed: 225, cd: 0.30 },
  dino:  { name: 'Feuer-Dino', kind: 'dino', atk: 'feuer',   color: '#3fbf4a', speed: 215, cd: 0.36 },
  robo:  { name: 'Laser-Robo', kind: 'robo', atk: 'laser',   color: '#9aa7b8', speed: 205, cd: 0.28 },
  mecha: { name: 'Schwert-Bot', kind: 'robo', atk: 'schwert', color: '#3d7bff', speed: 230, cd: 0.26 },
};
const HERO_KEYS = Object.keys(HEROES);
// Hüte: werden mit gesammelten Kristallen (über alle Spiele) freigeschaltet
const HATS = [
  { id: 'none', cost: 0 }, { id: 'ranger', cost: 0 }, { id: 'helm', cost: 25 }, { id: 'antenne', cost: 50 },
  { id: 'tropen', cost: 80 }, { id: 'stego', cost: 120 }, { id: 'propeller', cost: 170 }, { id: 'astro', cost: 230 },
  { id: 'zahnrad', cost: 300 }, { id: 'vulkan', cost: 380 }, { id: 'dinohut', cost: 480 },
  { id: 'pirat', cost: 560 }, { id: 'krone', cost: 650 }, { id: 'opahut', cost: 760 }, { id: 'babydino', cost: 900 },
  { id: 'cowboy', cost: 1050 }, { id: 'regenbogen', cost: 1250 },
];
const HEAD_TOP = { mecha: [0, -66], robo: [0, -64], rex: [8, -58], dino: [6, -54] };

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
  // weicher Leuchtpunkt aus einem fertigen Bild (ersetzt teure Weichzeichner-Schatten)
  const glowCache = new Map();
  function glowDot(c, x, y, r, rgb, a) {
    let g = glowCache.get(rgb);
    if (!g) { g = document.createElement('canvas'); g.width = g.height = 64; const q = g.getContext('2d'), gr = q.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(0.45, `rgba(${rgb},0.45)`); gr.addColorStop(1, `rgba(${rgb},0)`); q.fillStyle = gr; q.fillRect(0, 0, 64, 64); glowCache.set(rgb, g); }
    const o = c.globalAlpha; c.globalAlpha = o * a; c.drawImage(g, x - r, y - r, r * 2, r * 2); c.globalAlpha = o;
  }
  function shadow(c, x, y, w = 16) {
    c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.ellipse(x, y, w, w * 0.35, 0, 0, Math.PI * 2); c.fill();
  }
  function poly(c, pts, fill, stroke, lw = 2) {
    c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
  }

  // Held zeichnen: x,y = Füße. p: {hero, fx (-1/1), moving, atkT (0..1 Angriff), inv (blinken), down}
  // Reit-Dino (lila Raptor mit Sattel)
  function mount(c, x, y, fx, moving, t) {
    shadow(c, x, y, 26);
    if (Spr.has('mount')) {
      c.save(); c.translate(x, y); c.scale(fx || 1, 1);
      Spr.draw(c, 'mount', moving ? 5 + Math.floor(t * 14) % 8 : Math.floor(t * 6) % 5, 0, 0, 92, 1);
      rrect(c, -18, -56, 28, 10, 4, '#d94b3d', '#5a120c', 2); rrect(c, -11, -47, 5, 13, 2, '#8a2a20');
      c.restore(); return;
    }
    c.save(); c.translate(x, y); c.scale(fx || 1, 1);
    const st = moving ? Math.sin(t * 16) * 6 : 0, bob = moving ? Math.abs(Math.sin(t * 16)) * 2 : 0;
    c.strokeStyle = '#5b3a99'; c.lineWidth = 6; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-6, -16); c.lineTo(-6 + st, -2); c.moveTo(8, -16); c.lineTo(8 - st, -2); c.stroke();
    c.translate(0, -bob);
    c.fillStyle = '#8e5bd6'; c.beginPath(); c.moveTo(-16, -28); c.lineTo(-48, -34 + Math.sin(t * 6) * 3); c.lineTo(-16, -16); c.closePath(); c.fill();
    c.beginPath(); c.ellipse(0, -22, 24, 13, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#c9b2f0'; c.beginPath(); c.ellipse(4, -16, 16, 6, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#8e5bd6'; c.beginPath(); c.moveTo(14, -30); c.lineTo(26, -44); c.lineTo(32, -36); c.lineTo(20, -22); c.closePath(); c.fill();
    c.beginPath(); c.ellipse(32, -44, 13, 9, 0.15, 0, Math.PI * 2); c.fill();
    circle(c, 35, -47, 3.4, '#fff'); circle(c, 36, -47, 1.8, '#111');
    c.strokeStyle = '#3b2266'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(30, -39); c.lineTo(44, -40); c.stroke();
    c.fillStyle = '#ffd23f'; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-14 + i * 10, -33); c.lineTo(-10 + i * 10, -40); c.lineTo(-6 + i * 10, -33); c.fill(); }
    rrect(c, -10, -37, 22, 9, 4, '#d94b3d', '#7a1f17', 1.5);
    c.restore();
  }
  // Flug-Dino (Pteranodon): trägt den Helden über Wasser, Lava und Sternenhimmel
  function ptero(c, x, y, fx, t, lift) {
    shadow(c, x, y + (lift ? 0 : 0), 20);
    if (Spr.has('ptero')) {
      c.save(); c.translate(x, y - (lift || 0)); c.scale(fx || 1, 1);
      const fl = Math.sin(t * 10);
      for (const [ox, k] of [[-4, 0.8], [6, 1]]) {
        c.save(); c.translate(ox, -46); c.scale(0.75, 0.75); c.rotate(-0.9 - fl * 0.45 * k);
        c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-30, -50, -12, -78); c.quadraticCurveTo(-4, -60, 6, -62); c.quadraticCurveTo(10, -44, 22, -46); c.quadraticCurveTo(16, -20, 0, 0);
        c.fillStyle = k < 1 ? '#c25a1e' : '#f08a3a'; c.fill(); c.strokeStyle = '#1a1a1a'; c.lineWidth = 3; c.stroke();
        c.strokeStyle = 'rgba(255,255,255,0.45)'; c.lineWidth = 2; c.beginPath(); c.moveTo(2, -6); c.quadraticCurveTo(-14, -40, -10, -70); c.stroke();
        c.restore();
      }
      Spr.draw(c, 'ptero', 5 + Math.floor(t * 8) % 8, 0, 0, 76, 1);
      rrect(c, -16, -46, 26, 9, 4, '#3d7ad9', '#0d2350', 2);
      c.restore(); return;
    }
    c.save(); c.translate(x, y - (lift || 0)); c.scale((fx || 1) * 1.35, 1.35);
    const flap = Math.sin(t * 10) * 14;
    c.fillStyle = '#e0763a';
    for (const s2 of [-1, 1]) { c.beginPath(); c.moveTo(-6, -24); c.lineTo(s2 > 0 ? 30 : -34, -30 - flap); c.lineTo(s2 > 0 ? 22 : -26, -18); c.closePath(); c.fill(); }
    c.fillStyle = '#f39a5b'; c.beginPath(); c.ellipse(0, -22, 18, 9, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#e0763a'; c.beginPath(); c.ellipse(20, -30, 9, 7, -0.3, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.moveTo(24, -34); c.lineTo(40, -30); c.lineTo(26, -27); c.fill();
    c.beginPath(); c.moveTo(16, -34); c.lineTo(6, -44); c.lineTo(20, -36); c.fill();
    circle(c, 22, -32, 2.6, '#fff'); circle(c, 23, -32, 1.3, '#111');
    rrect(c, -9, -33, 18, 7, 3, '#3d7ad9', '#1d3f80', 1.5);
    c.restore();
  }
  function hero(c, x, y, p, t) {
    if (p.down) { bubble(c, x, y - 24, p, t); return; }
    if (p.ride > 0) {
      const blink = p.ride < 4 && Math.floor(t * 8) % 2;
      const fly = p.rideKind === 'fly', lift = fly ? 18 + Math.sin(t * 4) * 4 : 0, flyS = fly && Spr.has('ptero');
      if (!blink) { if (fly) ptero(c, x, y, p.fx, t, lift); else mount(c, x, y, p.fx, p.moving, t); }
      const q = Object.assign({}, p, { ride: 0 }); c.save(); c.translate(flyS ? -4 * (p.fx || 1) : fly ? 0 : Spr.has('mount') ? -4 * (p.fx || 1) : 0, (flyS ? -40 : fly || !Spr.has('mount') ? -20 : -46) - lift); hero(c, x, y, q, t); c.restore(); return;
    }
    if (p.inv > 0 && Math.floor(t * 20) % 2 === 0) c.globalAlpha = 0.45;
    const bob = p.moving ? Math.abs(Math.sin(t * 14)) * 3 : Math.sin(t * 3) * 1;
    const leg = p.moving ? Math.sin(t * 14) * 4 : 0;
    shadow(c, x, y, p.hero === 'rex' ? 20 : 16);
    c.save(); c.translate(x, y - bob); c.scale(p.fx || 1, 1);
    drawBody(c, p, t, leg);
    if (p.hat && p.hat !== 'none') { const h = headTop(p, t); hat(c, p.hat, h[0], h[1], t); }
    c.restore();
    c.globalAlpha = 1;
  }
  // Held als Bild (Sprite). Gibt false zurück, wenn das Bild noch lädt.
  const HERO_SPR = { rex: ['rex', 76, 'dino'], dino: ['dino', 70, 'dino'], robo: ['robometal', 84, 'robo'], mecha: ['roboblue', 84, 'robo'] };
  function heroFrame(p, t) {
    const dino = HERO_SPR[p.hero][2] === 'dino';
    return dino ? (p.moving ? 5 + Math.floor(t * 14) % 8 : Math.floor(t * 6) % 5) : (p.moving ? 6 + Math.floor(t * 10) % 6 : Math.floor(t * 5) % 6);
  }
  // Kopf-Oberkante im aktuellen Bild (damit der Hut mitwackelt)
  function headTop(p, t) {
    const d = HERO_SPR[p.hero];
    if (d && Spr.has(d[0])) { const m = Spr.META[d[0]], f = heroFrame(p, t), hd = m.head[f], s = d[1] / m.h; return [(hd[0] - m.ax * m.w) * s, -(m.h - hd[1]) * s + (d[2] === 'dino' ? 4 : 3)]; }
    return HEAD_TOP[p.hero] || [0, -60];
  }
  function spriteBody(c, p, t) {
    const d = HERO_SPR[p.hero]; if (!d || !Spr.has(d[0])) return false;
    let f = heroFrame(p, t);
    if (p.hero === 'mecha') swordFx(c, p, t, true);
    if (p.hero === 'rex' && p.atkT > 0) { rexBite(c, d, p, t); }
    else Spr.draw(c, d[0], f, 0, 0, d[1], 1);
    if (p.hero === 'rex' && p.atkT > 0.2) { c.strokeStyle = 'rgba(255,255,255,' + p.atkT + ')'; c.lineWidth = 4; for (const s of [-1, 1]) { c.beginPath(); c.arc(40, -50, 16, s * 0.4 - 0.6, s * 0.4 + 0.6); c.stroke(); } }
    if (p.hero === 'dino' && p.atkT > 0) { c.globalAlpha = Math.min(1, p.atkT * 1.5); circle(c, 44, -50, 6 + p.atkT * 6, '#ffb02e'); circle(c, 44, -50, 3 + p.atkT * 3, '#fff3a0'); c.globalAlpha = 1; }
    if (p.hero === 'robo') { const kick = p.atkT > 0 ? -p.atkT * 5 : 0; rrect(c, 7 + kick, -46, 22, 9, 3, '#4a5566', '#000', 1.5); rrect(c, 25 + kick, -45, 6, 7, 2, '#f6d743'); if (p.atkT > 0.5) circle(c, 33, -41.5, 6, 'rgba(255,240,120,0.8)'); }
    if (p.hero === 'mecha') swordFx(c, p, t, false);
    return true;
  }
  // T-Rex beißt: Oberkiefer klappt am Mundwinkel auf, man sieht Maul, Zunge und Zähne
  function rexBite(c, d, p, t) {
    const m = Spr.META[d[0]], sc = d[1] / m.h, X = sx => (sx - m.ax * m.w) * sc, Y = sy => -(m.h - sy) * sc;
    const k = 1 - p.atkT, open = Math.sin(Math.min(1, k * 1.25) * Math.PI) * 0.75; // auf und zu
    const hx = X(84), hy = Y(65);
    const jaw = [[84, 65.5], [100, 64.5], [112, 63.5], [120, 62], [140, 60], [140, 0], [52, 0], [52, 44], [64, 60], [76, 64]].map(([a, b]) => [X(a), Y(b)]);
    const path = () => { c.beginPath(); jaw.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };
    // Körper und Unterkiefer
    c.save(); c.beginPath(); c.rect(-200, -300, 400, 400); jaw.slice().reverse().forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.clip('evenodd'); Spr.draw(c, d[0], 0, 0, 0, d[1], 1); c.restore();
    // offenes Maul
    if (open > 0.03) {
      const tip = [X(116), Y(63)], ca = Math.cos(-open), sa = Math.sin(-open), rt = [hx + (tip[0] - hx) * ca - (tip[1] - hy) * sa, hy + (tip[0] - hx) * sa + (tip[1] - hy) * ca];
      c.fillStyle = '#7a1020'; c.beginPath(); c.moveTo(hx, hy); c.lineTo(tip[0], tip[1]); c.lineTo(rt[0], rt[1]); c.closePath(); c.fill();
      c.fillStyle = '#ff7a9a'; c.beginPath(); c.ellipse(hx + (tip[0] - hx) * 0.55, hy - 1.5, 7, 2.5, -open * 0.3, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { const u = 0.3 + i * 0.18, bx = hx + (tip[0] - hx) * u, by = hy + (tip[1] - hy) * u; c.beginPath(); c.moveTo(bx - 1.6, by); c.lineTo(bx, by - 3); c.lineTo(bx + 1.6, by); c.fill(); }
    }
    // Oberkiefer (mit Kopf) klappt hoch
    c.save(); c.translate(hx, hy); c.rotate(-open); c.translate(-hx, -hy); path(); c.clip(); Spr.draw(c, d[0], 0, 0, 0, d[1], 1); c.restore();
  }
  function swordFx(c, p, t, back) {
    const a = p.atkT > 0 ? (-1.4 + (1 - p.atkT) * 2.8) : -0.7;
    if (back) return;
    c.save(); c.translate(15, -42); c.rotate(a);
    rrect(c, -3, -4, 11, 8, 2, '#333', '#000', 1.5);
    rrect(c, 4, -8, 38, 16, 8, 'rgba(80,255,255,0.18)'); rrect(c, 5, -6, 36, 12, 6, 'rgba(80,255,255,0.25)'); rrect(c, 7, -3.5, 32, 7, 3.5, '#bff', '#2ee', 1.5);
    c.restore();
    swingArc(c, p, 15, -42, 44, 'rgba(120,255,255,A)');
  }
  function drawBody(c, p, t, leg) {
    if (spriteBody(c, p, t)) return;
    if (p.hero === 'dino') drawDino(c, p, t, leg); else if (p.hero === 'robo') drawRobo(c, p, t, leg);
    else if (p.hero === 'rex') drawRex(c, p, t, leg); else drawMecha(c, p, t, leg);
  }
  function swingArc(c, p, cx, cy, r, col) {
    if (p.atkT > 0.15) { c.strokeStyle = col.replace('A', p.atkT * 0.9); c.lineWidth = 6; c.beginPath(); c.arc(cx, cy, r, -1.4, -1.4 + (1 - p.atkT) * 2.8); c.stroke(); }
  }
  // Schwert-Bot: blauer Roboter mit Energie-Schwert
  function drawMecha(c, p, t, leg) {
    rrect(c, -10, -14, 8, 14 + leg * 0.5, 3, '#2a3a66');
    rrect(c, 2, -14, 8, 14 - leg * 0.5, 3, '#2a3a66');
    rrect(c, -13, -34, 26, 23, 7, '#3d7bff', '#0d1d4a', 2);
    circle(c, 0, -23, 5, '#ffd23f', '#a67c00', 1.5);
    rrect(c, -12, -58, 24, 22, 8, '#5a95ff', '#0d1d4a', 2);
    rrect(c, -8, -52, 20, 9, 4, '#0b1430');
    rrect(c, 2 + Math.sin(t * 2) * 2, -50, 8, 5, 2, '#4ff');
    c.fillStyle = '#ffd23f'; poly(c, [[-4, -58], [0, -68], [4, -58]], '#ffd23f');
    // Energie-Schwert
    const a = p.atkT > 0 ? (-1.4 + (1 - p.atkT) * 2.8) : -0.7;
    c.save(); c.translate(9, -24); c.rotate(a);
    rrect(c, -2, -3, 9, 6, 2, '#333');
    rrect(c, 3, -7.5, 34, 15, 7.5, 'rgba(80,255,255,0.18)'); rrect(c, 4, -5.5, 32, 11, 5.5, 'rgba(80,255,255,0.25)'); rrect(c, 6, -3, 28, 6, 3, '#9ff', '#4ff', 1.5);
    c.restore();
    swingArc(c, p, 9, -24, 38, 'rgba(120,255,255,A)');
  }
  // T-Rex: orange, großer Kopf, kleine Ärmchen, beißt
  function drawRex(c, p, t, leg) {
    poly(c, [[-10, -20], [-34, -12 + Math.sin(t * 6) * 3], [-10, -8]], '#e8661f');
    rrect(c, -10, -14, 9, 14 + leg * 0.5, 4, '#d4581a');
    rrect(c, 3, -14, 9, 14 - leg * 0.5, 4, '#d4581a');
    c.fillStyle = '#ff7a2f'; c.beginPath(); c.ellipse(0, -24, 15, 14, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#ffd9a8'; c.beginPath(); c.ellipse(5, -21, 8, 9, 0, 0, Math.PI * 2); c.fill();
    rrect(c, 10, -28, 7, 4, 2, '#e8661f'); // Ärmchen
    // Kopf mit Maul (öffnet beim Beißen)
    const open = p.atkT > 0 ? Math.sin(p.atkT * Math.PI) * 12 : 2;
    c.save(); c.translate(6, -44);
    rrect(c, -10, -12, 28, 16, 7, '#ff7a2f', '#a8400f', 1.5);
    c.save(); c.translate(0, 4); c.rotate(open * 0.03); rrect(c, -6, 0 + open * 0.3, 24, 8, 4, '#ff8f4d', '#a8400f', 1.5); c.restore();
    c.fillStyle = '#fff'; for (let i = 0; i < 4; i++) poly(c, [[2 + i * 5, 4], [4.5 + i * 5, 8], [7 + i * 5, 4]], '#fff');
    eyes(c, 5, -6, 1, 2.6, 4, 1);
    c.strokeStyle = '#7a2a00'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(1, -12); c.lineTo(8, -9); c.stroke();
    c.restore();
    if (p.atkT > 0.2) { c.strokeStyle = 'rgba(255,255,255,' + p.atkT + ')'; c.lineWidth = 4; for (const s of [-1, 1]) { c.beginPath(); c.arc(30, -40, 16, s * 0.4 - 0.6, s * 0.4 + 0.6); c.stroke(); } }
  }
  // Laser-Robo: grau, Antenne, Blaster-Arm
  function drawRobo(c, p, t, leg) {
    rrect(c, -9, -12, 7, 12 + leg * 0.4, 2, '#6c7686');
    rrect(c, 2, -12, 7, 12 - leg * 0.4, 2, '#6c7686');
    rrect(c, -13, -32, 26, 22, 5, '#9aa7b8', '#000', 1.5);
    circle(c, 0, -21, 4, Math.sin(t * 5) > 0 ? '#3cf' : '#1a8', null);
    rrect(c, -12, -54, 24, 20, 6, '#b7c2d2', '#000', 1.5);
    rrect(c, -9, -49, 18, 10, 4, '#123');
    rrect(c, -4, -46, 4, 4, 1, '#4ff'); rrect(c, 5, -46, 4, 4, 1, '#4ff');
    c.strokeStyle = '#000'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -54); c.lineTo(0, -61); c.stroke();
    circle(c, 0, -62, 3, Math.sin(t * 8) > 0 ? '#f44' : '#fa0');
    const kick = p.atkT > 0 ? -p.atkT * 5 : 0;
    rrect(c, 4 + kick, -27, 20, 8, 3, '#556', '#000', 1);
    rrect(c, 20 + kick, -26, 5, 6, 1, '#f6d743');
  }
  // Feuer-Dino: grün mit orangen Zacken, spuckt Feuer
  function drawDino(c, p, t, leg) {
    c.fillStyle = '#2f9e3a'; c.beginPath(); c.moveTo(-10, -18); c.quadraticCurveTo(-28, -16 + Math.sin(t * 6) * 3, -32, -6); c.quadraticCurveTo(-20, -10, -6, -8); c.fill();
    rrect(c, -10, -12, 8, 12 + leg * 0.4, 3, '#2f9e3a');
    rrect(c, 3, -12, 8, 12 - leg * 0.4, 3, '#2f9e3a');
    c.fillStyle = '#3fbf4a'; c.beginPath(); c.ellipse(0, -22, 14, 13, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#c8f0a0'; c.beginPath(); c.ellipse(4, -19, 8, 9, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#3fbf4a'; c.beginPath(); c.ellipse(6, -42, 15, 12, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#1d6e26'; c.lineWidth = 1.5; c.stroke();
    c.fillStyle = '#ffb02e';
    for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-6 - i * 5, -50 + i * 8); c.lineTo(-12 - i * 5, -56 + i * 8); c.lineTo(-2 - i * 5, -54 + i * 8); c.fill(); }
    eyes(c, 8, -46, 1, 2.5, 5, 1);
    const open = p.atkT > 0 ? 5 : 1;
    rrect(c, 10, -38, 12, open, 2, '#7a1f1f');
  }
  // Hüte und Helme (Fuß des Huts bei 0,0; nach oben gezeichnet; schauen nach rechts)
  // kleine Hüte für die Baby-Herde: einmal fertig gemalt, dann nur noch als Bild (viel schneller bei vielen Babys)
  const smallHats = new Map();
  function hatSmall(c, id, x, y) {
    let cv = smallHats.get(id);
    if (!cv) { cv = document.createElement('canvas'); cv.width = 160; cv.height = 160; const q = cv.getContext('2d'); q.setTransform(2, 0, 0, 2, 80, 110); q.scale(0.5, 0.5); hat(q, id, 0, 0, 0); smallHats.set(id, cv); }
    c.drawImage(cv, x - 40, y - 55, 80, 80);
  }
  function hat(c, id, x, y, t) {
    c.save(); c.translate(x, y); c.lineJoin = 'round';
    const K = '#1a1a1a';
    if (id === 'ranger') { // grüne Ranger-Kappe mit Stern
      c.fillStyle = '#2f8f46'; c.beginPath(); c.ellipse(0, 0, 14, 12, 0, Math.PI, 0); c.closePath(); c.fill(); c.strokeStyle = K; c.lineWidth = 2.5; c.stroke();
      c.beginPath(); c.moveTo(8, -2); c.quadraticCurveTo(22, -4, 26, 1); c.lineTo(8, 2); c.closePath(); c.fillStyle = '#226b34'; c.fill(); c.stroke();
      star(c, -1, -6, 5, 2.2, '#ffd23f', '#7a5a00'); gl(c, -6, -9, 4, 2);
    } else if (id === 'helm') { // Bauarbeiter-Helm mit Lampe
      c.fillStyle = '#ffc61a'; c.beginPath(); c.ellipse(0, 0, 15, 14, 0, Math.PI, 0); c.closePath(); c.fill(); c.strokeStyle = K; c.lineWidth = 2.5; c.stroke();
      rrect(c, -18, -3, 36, 6, 3, '#ffb300', K, 2.5); rrect(c, -2, -15, 4, 13, 2, '#e6a100');
      rrect(c, 6, -11, 8, 7, 2, '#666', K, 1.5); glowDot(c, 14, -7.5, 10, '255,255,160', 0.8); circle(c, 14, -7.5, 3, '#ffffc0'); gl(c, -7, -9, 4, 2.5);
    } else if (id === 'antenne') { // Stirnband mit zwei Feder-Antennen
      for (const sx of [-1, 1]) { const w = Math.sin(t * 6 + sx) * 3; c.strokeStyle = K; c.lineWidth = 2; c.beginPath(); c.moveTo(sx * 6, -2); for (let i = 1; i <= 6; i++) c.lineTo(sx * 6 + (i % 2 ? 3 : -3) + w * i / 6, -2 - i * 3.5); c.stroke(); circle(c, sx * 6 + w, -25, 4.5, Math.floor(t * 4 + (sx > 0 ? 1 : 0)) % 2 ? '#ff3d6e' : '#4de3ff', K, 2); }
      rrect(c, -14, -4, 28, 6, 3, '#9aa7b8', K, 2);
    } else if (id === 'tropen') { // Forscher-Tropenhelm
      c.fillStyle = '#e9d6a8'; c.beginPath(); c.ellipse(0, 1, 22, 5, 0, 0, Math.PI * 2); c.fill(); c.strokeStyle = K; c.lineWidth = 2.5; c.stroke();
      c.beginPath(); c.ellipse(0, -1, 13, 14, 0, Math.PI, 0); c.closePath(); c.fill(); c.stroke();
      rrect(c, -13, -5, 26, 4, 1, '#7a4a20'); circle(c, 0, -15, 2.5, '#c9b382', K, 1.5); gl(c, -6, -9, 4, 2.5);
    } else if (id === 'stego') { // Stegosaurus-Platten
      for (const [px, h, w] of [[-10, 12, 6], [-1, 17, 7], [9, 13, 6]]) { c.beginPath(); c.moveTo(px - w, 2); c.quadraticCurveTo(px - w, -h * 0.6, px, -h); c.quadraticCurveTo(px + w, -h * 0.6, px + w, 2); c.closePath(); c.fillStyle = '#ff7a2f'; c.fill(); c.strokeStyle = K; c.lineWidth = 2.5; c.stroke(); c.fillStyle = '#ffd23f'; c.beginPath(); c.ellipse(px, -h * 0.35, w * 0.35, h * 0.25, 0, 0, Math.PI * 2); c.fill(); }
    } else if (id === 'propeller') { // Propeller-Kappe
      c.save(); c.beginPath(); c.ellipse(0, 0, 13, 11, 0, Math.PI, 0); c.closePath(); c.clip();
      const cols = ['#ff3d3d', '#ffd23f', '#3d7bff', '#3fbf4a']; for (let i = 0; i < 4; i++) { c.fillStyle = cols[i]; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 14, Math.PI + i * Math.PI / 4, Math.PI + (i + 1) * Math.PI / 4); c.fill(); }
      c.restore(); c.strokeStyle = K; c.lineWidth = 2.5; c.beginPath(); c.ellipse(0, 0, 13, 11, 0, Math.PI, 0); c.closePath(); c.stroke();
      rrect(c, -1.5, -18, 3, 8, 1, '#555'); const w = Math.cos(t * 25) * 16;
      c.fillStyle = '#ff3d3d'; c.beginPath(); c.ellipse(w / 2, -18, Math.abs(w) / 2 + 1, 3, 0, 0, Math.PI * 2); c.fill(); c.fillStyle = '#3d7bff'; c.beginPath(); c.ellipse(-w / 2, -18, Math.abs(w) / 2 + 1, 3, 0, 0, Math.PI * 2); c.fill(); circle(c, 0, -18, 2.5, '#ffd23f', K, 1.5);
    } else if (id === 'astro') { // Raumfahrer-Helm-Glocke mit Antenne
      rrect(c, -16, -3, 32, 6, 3, '#e0e4ea', K, 2.5);
      c.fillStyle = 'rgba(170,225,255,0.55)'; c.beginPath(); c.ellipse(0, -3, 14, 13, 0, Math.PI, 0); c.closePath(); c.fill(); c.strokeStyle = K; c.lineWidth = 2.5; c.stroke(); gl(c, -6, -10, 4, 3);
      c.strokeStyle = K; c.lineWidth = 2; c.beginPath(); c.moveTo(8, -12); c.lineTo(12, -22); c.stroke(); circle(c, 12, -23, 3, Math.floor(t * 3) % 2 ? '#ff3d6e' : '#ffd23f', K, 1.5);
    } else if (id === 'zahnrad') { // goldene Zahnrad-Krone
      for (let i = 0; i < 5; i++) { const xx = -12 + i * 6, h = i === 2 ? 17 : i % 2 ? 12 : 14; rrect(c, xx - 2.6, -h, 5.2, h, 2, '#ffcf33', K, 2); }
      c.fillStyle = '#ffcf33'; c.beginPath(); c.ellipse(0, -2, 15, 7, 0, Math.PI, 0); c.closePath(); c.fill(); c.strokeStyle = K; c.lineWidth = 2.5; c.stroke();
      rrect(c, -15, -3, 30, 6, 2, '#e6a800', K, 2); circle(c, 0, -6, 4.5, '#4de3ff', K, 1.5); circle(c, -1, -7, 1.5, '#fff'); circle(c, -9, 0, 1.8, '#ff3d6e'); circle(c, 9, 0, 1.8, '#3fbf4a');
    } else if (id === 'vulkan') { // kleiner Vulkan mit Lava und Rauch
      c.fillStyle = '#6b4a3a'; c.beginPath(); c.moveTo(-15, 2); c.lineTo(-5, -14); c.lineTo(5, -14); c.lineTo(15, 2); c.closePath(); c.fill(); c.strokeStyle = K; c.lineWidth = 2.5; c.stroke();
      c.fillStyle = '#ff6a1a'; c.beginPath(); c.moveTo(-5, -14); c.lineTo(5, -14); c.lineTo(3, -8); c.lineTo(1, -11); c.lineTo(-2, -5); c.lineTo(-3, -10); c.closePath(); c.fill();
      for (let i = 0; i < 3; i++) { const q = (t * 0.8 + i / 3) % 1; c.globalAlpha = 1 - q; circle(c, Math.sin(q * 6 + i) * 3, -18 - q * 16, 3 + q * 4, '#bbb'); } c.globalAlpha = 1;
      if (Math.floor(t * 3) % 3 === 0) circle(c, 0, -17, 2.5, '#ffd23f');
    } else if (id === 'pirat') { // Piratenhut mit Totenkopf (Robo-Schädel)
      c.fillStyle = '#222'; c.beginPath(); c.moveTo(-22, 0); c.quadraticCurveTo(-14, -6, -12, -16); c.quadraticCurveTo(0, -24, 12, -16); c.quadraticCurveTo(14, -6, 22, 0); c.quadraticCurveTo(0, 6, -22, 0); c.fill(); c.strokeStyle = K; c.lineWidth = 2.5; c.stroke();
      c.strokeStyle = '#ffd23f'; c.lineWidth = 2; c.beginPath(); c.moveTo(-18, -1); c.quadraticCurveTo(0, 3, 18, -1); c.stroke();
      rrect(c, -5, -15, 10, 8, 3, '#eee'); circle(c, -2, -11.5, 1.5, '#222'); circle(c, 2, -11.5, 1.5, '#222'); c.strokeStyle = '#eee'; c.lineWidth = 2; c.beginPath(); c.moveTo(-7, -4); c.lineTo(7, -8); c.moveTo(7, -4); c.lineTo(-7, -8); c.stroke();
    } else if (id === 'krone') { // Dorf-Königs-Krone mit Edelsteinen
      c.fillStyle = '#ffcf33'; c.beginPath(); c.moveTo(-14, 2); c.lineTo(-15, -14); c.lineTo(-8, -7); c.lineTo(0, -18); c.lineTo(8, -7); c.lineTo(15, -14); c.lineTo(14, 2); c.closePath(); c.fill(); c.strokeStyle = K; c.lineWidth = 2.5; c.stroke();
      circle(c, -15, -15, 2.5, '#ff3d6e', K, 1); circle(c, 0, -19, 3, '#4de3ff', K, 1); circle(c, 15, -15, 2.5, '#3fbf4a', K, 1);
      rrect(c, -14, -3, 28, 5, 2, '#e6a800', K, 1.5); gl(c, -6, -8, 3, 2);
      if (Math.floor(t * 2) % 3 === 0) star(c, 8, -16, 4, 1.6, '#fff', null);
    } else if (id === 'opahut') { // Strohhut wie der Dorf-Opa
      c.fillStyle = '#e8c86a'; c.strokeStyle = '#8a6a20'; c.lineWidth = 2; c.beginPath(); c.ellipse(0, 0, 22, 5.5, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      rrect(c, -10, -13, 20, 13, 5, '#e8c86a', '#8a6a20', 2); rrect(c, -10, -6, 20, 4, 1, '#e05050');
      c.strokeStyle = '#c9a84a'; c.lineWidth = 1; for (let i = -8; i <= 8; i += 4) { c.beginPath(); c.moveTo(i, -12); c.lineTo(i, -2); c.stroke(); }
    } else if (id === 'cowboy') { // Cowboyhut mit Sheriff-Stern
      c.fillStyle = '#b07a40'; c.beginPath(); c.ellipse(0, 0, 24, 6, 0, 0, Math.PI * 2); c.fill(); c.strokeStyle = K; c.lineWidth = 2.5; c.stroke();
      c.beginPath(); c.moveTo(-12, 0); c.lineTo(-10, -16); c.quadraticCurveTo(0, -12, 10, -16); c.lineTo(12, 0); c.closePath(); c.fillStyle = '#c98a4a'; c.fill(); c.stroke();
      c.fillStyle = '#6b3a1a'; c.fillRect(-11, -5, 22, 4); star(c, 0, -10, 4.5, 2, '#ffd23f', '#7a5a00');
    } else if (id === 'regenbogen') { // Regenbogen-Bogen mit Wölkchen, glitzert
      ['#ff3d3d', '#ffb02e', '#ffe066', '#3fd34a', '#3a7bff', '#9b5de5'].forEach((col, k) => { c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); c.arc(0, 2, 20 - k * 3, Math.PI, 0); c.stroke(); });
      circle(c, -19, 2, 6, '#fff', '#ccd', 1.5); circle(c, 19, 2, 6, '#fff', '#ccd', 1.5);
      if (Math.floor(t * 3) % 2) star(c, 0, -22, 4, 1.8, '#fff');
    } else if (id === 'babydino') { // ein Baby-Dino sitzt auf dem Kopf und winkt
      const hop = Math.abs(Math.sin(t * 4)) * 2;
      c.save(); c.scale(0.7, 0.7); pet(c, 0, 4 - hop, 'baby', t, false); c.restore();
      if (Math.floor(t * 1.5) % 4 === 0) heartShape(c, 12, -30, 5, '#ff3d6e');
    } else if (id === 'dinohut') { c.fillStyle = '#4cbf5a'; c.beginPath(); c.ellipse(0, 0, 15, 13, 0, Math.PI, 0); c.fill(); c.strokeStyle = K; c.lineWidth = 2.5; c.stroke(); for (let i = -2; i <= 2; i++) poly(c, [[i * 6 - 3, -11 + Math.abs(i) * 2.5], [i * 6, -19 + Math.abs(i) * 3], [i * 6 + 3, -11 + Math.abs(i) * 2.5]], '#ffd23f', K, 1.5); circle(c, -7, -4, 2.8, '#fff', K, 1); circle(c, 7, -4, 2.8, '#fff', K, 1); circle(c, -6.5, -4, 1.3, '#111'); circle(c, 7.5, -4, 1.3, '#111'); }
    c.restore();
  }
  function gl(c, x, y, rx, ry) { c.fillStyle = 'rgba(255,255,255,0.5)'; c.beginPath(); c.ellipse(x, y, rx, ry, -0.5, 0, Math.PI * 2); c.fill(); }
  // Hilfe-Blase, wenn ein Held umgefallen ist
  function bubble(c, x, y, p, t) {
    const r = 26 + Math.sin(t * 4) * 2;
    c.save(); c.translate(x, y + Math.sin(t * 2) * 5);
    circle(c, 0, 0, r, 'rgba(150,220,255,0.35)', 'rgba(255,255,255,0.9)', 3);
    c.globalAlpha = 0.8; c.translate(0, 18); c.scale(0.55, 0.55);
    drawBody(c, Object.assign({}, p, { down: false, moving: false, atkT: 0, inv: 0, fx: 1 }), t, 0);
    c.restore(); c.globalAlpha = 1;
    // Countdown: weißer Ring läuft ab, Zahl darüber
    const left = Math.max(0, (typeof DOWN_T !== 'undefined' ? DOWN_T : 10) - (p.downT || 0));
    c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 5; c.beginPath(); c.arc(x, y, r + 8, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = '#fff'; c.beginPath(); c.arc(x, y, r + 8, -Math.PI / 2, -Math.PI / 2 + (left / 10) * Math.PI * 2); c.stroke();
    if (p.rv > 0) { c.strokeStyle = '#7f7'; c.lineWidth = 6; c.beginPath(); c.arc(x, y, r + 8, -Math.PI / 2, -Math.PI / 2 + p.rv * Math.PI * 2); c.stroke(); }
    const hy = y - r - 22 + Math.sin(t * 6) * 3;
    heartShape(c, x - 16, hy, 11, Math.floor(t * 4) % 2 ? '#ff3d6e' : '#fff', '#333');
    c.font = 'bold 24px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 5; c.strokeStyle = '#222'; c.fillStyle = '#fff';
    const n = String(Math.ceil(left)); c.strokeText(n, x + 14, hy); c.fillText(n, x + 14, hy); c.textBaseline = 'alphabetic';
  }

  // ---- Gegner: die bösen Roboter ----
  // Kenney-Roboter (Bild) mit bösen roten Augen. Augen-Lage in Bildanteilen [x1, x2, y]
  const KEYES = { kbotred: [88 / 115, 107 / 115, 37 / 96], kbotyellow: [79 / 118, 106 / 118, 37 / 96], kbotgreen: [93 / 126, 116 / 126, 50 / 96], kbotblue: [74 / 101, 92 / 101, 37 / 96] };
  function kbot(c, key, e, t, h, wob) {
    if (!Spr.has(key)) return false;
    const m = Spr.META[key], w = m.w * h / m.h, fx = (e.fx || 1) < 0 ? -1 : 1, E = KEYES[key];
    c.save(); c.translate(e.x, e.y + (wob || 0)); c.scale(fx, 1);
    Spr.draw(c, key, Math.floor(t * 10 + (e.id || 0)) % 2, 0, 0, h, 1);
    const ey = -h + E[2] * h, r = h * 0.07;
    for (const ex of [E[0], E[1]]) { const xx = (ex - m.ax) * w; circle(c, xx, ey, r * 1.8, 'rgba(255,30,30,0.25)'); circle(c, xx, ey, r, '#ff2a2a'); circle(c, xx + r * 0.3, ey - r * 0.3, r * 0.35, '#fff'); }
    c.strokeStyle = '#1a1a1a'; c.lineWidth = Math.max(2, h * 0.05); c.lineCap = 'round';
    const x1 = (E[0] - m.ax) * w, x2 = (E[1] - m.ax) * w;
    c.beginPath(); c.moveTo(x1 - r * 1.6, ey - r * 2.6); c.lineTo(x1 + r * 1.4, ey - r * 1.4); c.moveTo(x2 + r * 1.6, ey - r * 2.6); c.lineTo(x2 - r * 1.4, ey - r * 1.4); c.stroke(); c.lineCap = 'butt';
    c.restore(); return true;
  }
  function gloss(c, x, y, rx, ry) { c.fillStyle = 'rgba(255,255,255,0.45)'; c.beginPath(); c.ellipse(x, y, rx, ry, -0.5, 0, Math.PI * 2); c.fill(); }
  // Augenbrauen + rote Augen über ein Roboter-Gesicht (für Bosse)
  function angry(c, x, y, gap, r) {
    for (const sx of [-1, 1]) { circle(c, x + sx * gap, y, r * 1.9, 'rgba(255,30,30,0.28)'); circle(c, x + sx * gap, y, r, '#ff2a2a', '#000', 1.5); circle(c, x + sx * gap + r * 0.3, y - r * 0.3, r * 0.35, '#fff'); }
    c.strokeStyle = '#111'; c.lineWidth = r * 0.8; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x - gap - r * 1.5, y - r * 2.4); c.lineTo(x - gap + r * 1.3, y - r * 1.3); c.moveTo(x + gap + r * 1.5, y - r * 2.4); c.lineTo(x + gap - r * 1.3, y - r * 1.3); c.stroke(); c.lineCap = 'butt';
  }
  // Treffer: Gegner leuchtet kurz weiß auf (über ein kleines Zwischenbild), danach kurzes Blinken
  let flashCv = null;
  function enemy(c, e, t) {
    const fn = ENEMY_DRAW[e.type]; if (!fn) return;
    if (e.hurt > 0.12 && !e.boss2) {
      const S = 420, sc = Math.min(2, Math.max(1, Math.abs(c.getTransform().a))), N = Math.ceil(S * sc);
      if (!flashCv) flashCv = document.createElement('canvas');
      if (flashCv.width !== N) { flashCv.width = N; flashCv.height = N; }
      const f = flashCv.getContext('2d'); f.setTransform(1, 0, 0, 1, 0, 0); f.globalCompositeOperation = 'source-over'; f.clearRect(0, 0, N, N);
      f.setTransform(sc, 0, 0, sc, (S / 2 - e.x) * sc, (S * 0.68 - e.y) * sc);
      fn(f, e, t); f.globalAlpha = 1;
      f.setTransform(1, 0, 0, 1, 0, 0); f.globalCompositeOperation = 'source-atop'; f.fillStyle = 'rgba(255,255,255,0.75)'; f.fillRect(0, 0, N, N); f.globalCompositeOperation = 'source-over';
      c.drawImage(flashCv, e.x - S / 2, e.y - S * 0.68, S, S);
      return;
    }
    if (e.hurt > 0 && Math.floor(t * 25) % 2) c.globalAlpha = 0.5;
    fn(c, e, t);
    c.globalAlpha = 1;
  }
  const ENEMY_DRAW = {
    // Skorpion-Bot: flacher Blech-Skorpion mit Stachel-Schwanz
    skorpibot(c, e, t) {
      const fx = e.fx || 1, w = Math.sin(t * 12 + e.id);
      shadow(c, e.x, e.y, 18);
      c.save(); c.translate(e.x, e.y - 8); c.scale(fx, 1);
      c.strokeStyle = '#4a3418'; c.lineWidth = 3; for (let k = 0; k < 3; k++) { const o = (k % 2 ? w : -w) * 3; c.beginPath(); c.moveTo(-6 + k * 7, 2); c.lineTo(-10 + k * 7 + o, 10); c.moveTo(-6 + k * 7, -2); c.lineTo(-10 + k * 7 - o, -9); c.stroke(); }
      c.fillStyle = '#d08a2a'; c.beginPath(); c.ellipse(0, 0, 16, 9, 0, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#5a3410'; c.lineWidth = 2; c.stroke();
      for (let k = 0; k < 3; k++) { c.strokeStyle = '#8a5a1a'; c.beginPath(); c.moveTo(-8 + k * 6, -8); c.lineTo(-8 + k * 6, 8); c.stroke(); }
      // Scheren
      for (const sy of [-1, 1]) { c.save(); c.translate(15, sy * 6); c.rotate(sy * (0.3 + Math.max(0, w) * 0.3)); rrect(c, 0, -3, 10, 6, 3, '#e09a3a', '#5a3410', 1.5); c.fillStyle = '#e09a3a'; c.beginPath(); c.moveTo(10, -4); c.lineTo(17, -6); c.lineTo(12, 0); c.lineTo(17, 6); c.lineTo(10, 4); c.fill(); c.restore(); }
      // Schwanz mit Stachel (über dem Rücken)
      c.strokeStyle = '#d08a2a'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(-14, 0); c.quadraticCurveTo(-30, -10, -22, -28 - w * 2); c.stroke(); c.lineCap = 'butt';
      c.fillStyle = '#ff3d1a'; c.beginPath(); c.moveTo(-22, -34 - w * 2); c.lineTo(-17, -26 - w * 2); c.lineTo(-27, -26 - w * 2); c.fill();
      circle(c, 9, -3, 2.5, '#ff3d1a'); circle(c, 9, 3, 2.5, '#ff3d1a');
      c.restore();
    },
    // Robo-Geier: kreist mit Blech-Flügeln
    geier(c, e, t) {
      const fx = e.fx || 1, fy = e.y - 40 + Math.sin(t * 3 + e.id) * 6, fl = Math.sin(t * 9 + e.id);
      shadow(c, e.x, e.y, 12);
      c.save(); c.translate(e.x, fy); c.scale(fx, 1);
      c.fillStyle = '#6a5a4a'; for (const sy of [-1, 1]) { c.beginPath(); c.moveTo(-4, 0); c.lineTo(-22, sy * 4 - fl * 14); c.lineTo(-30, sy * 2 - fl * 16); c.lineTo(-10, 4); c.closePath(); c.fill(); }
      c.fillStyle = '#8a7a6a'; c.beginPath(); c.ellipse(0, 0, 13, 9, 0, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#2a2018'; c.lineWidth = 2; c.stroke();
      circle(c, 13, -6, 7, '#e8b8a0', '#2a2018', 2); circle(c, 15, -8, 2.5, '#ff3d1a');
      c.fillStyle = '#ffd23f'; c.beginPath(); c.moveTo(19, -6); c.lineTo(27, -3); c.lineTo(19, -1); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.ellipse(6, -1, 4, 6, 0, 0, Math.PI * 2); c.fill();
      c.restore();
    },
    // Boss: Robo-Sandwurm – Bohrkopf-Wurm aus Metallringen, wühlt unter dem Sand
    sandwurm(c, e, t) {
      const st = e.state || 'under', hurt = e.hurt > 0, r = e.rage;
      // Sandhügel
      const mound = (w, h, shake) => { const sx = shake ? Math.sin(t * 40) * 3 : 0; c.fillStyle = '#c9984a'; c.beginPath(); c.ellipse(e.x + sx, e.y, w, h, 0, Math.PI, 0); c.fill(); c.fillStyle = '#dcae5e'; c.beginPath(); c.ellipse(e.x + sx - w * 0.2, e.y - h * 0.4, w * 0.5, h * 0.35, 0, 0, Math.PI * 2); c.fill();
        for (let k = 0; k < 5; k++) { const ph = (t * 1.5 + k / 5) % 1; c.globalAlpha = 1 - ph; circle(c, e.x + (k - 2) * w * 0.4, e.y - ph * 30, 4 + ph * 6, '#e6c88a'); } c.globalAlpha = 1; };
      if (st === 'under' || st === 'rise') { mound(st === 'rise' ? 54 : 40, st === 'rise' ? 26 : 16, st === 'rise'); if (st === 'rise') { c.strokeStyle = '#7a5a2a'; c.lineWidth = 3; for (let k = 0; k < 4; k++) { const a = k * 1.6 + 0.4; c.beginPath(); c.moveTo(e.x, e.y - 6); c.lineTo(e.x + Math.cos(a) * 50, e.y + Math.sin(a) * 10 - 4); c.stroke(); } } return; }
      const k = st === 'dive' ? 0.45 : 1, wob = Math.sin(t * 3) * 6;
      // Loch
      c.fillStyle = '#5a3e1a'; c.beginPath(); c.ellipse(e.x, e.y, 56, 20, 0, 0, Math.PI * 2); c.fill();
      c.save(); c.beginPath(); c.rect(e.x - 120, e.y - 300, 240, 300); c.clip();
      // Ringe
      for (let i = 0; i < 6; i++) { const yy = e.y - 10 - i * 30 * k, xx = e.x + Math.sin(t * 3 + i * 0.6) * 6 * i / 3; rrect(c, xx - 34 + i, yy - 20, 68 - i * 2, 30, 12, hurt ? '#fff' : (i % 2 ? '#8a96a8' : '#a8b4c4'), '#2a3040', 3); circle(c, xx - 22, yy - 5, 3, '#ffd23f'); circle(c, xx + 22, yy - 5, 3, '#ffd23f'); }
      // Kopf mit Bohrer
      const hy = e.y - 10 - 6 * 30 * k - 10 + wob * 0.3, hx = e.x + Math.sin(t * 3 + 3.6) * 12;
      rrect(c, hx - 40, hy - 30, 80, 48, 18, hurt ? '#fff' : (r ? '#d84a3a' : '#c9a23a'), '#2a3040', 3);
      glowDot(c, hx - 16, hy - 8, 20, r ? '255,61,26' : '77,227,255', 0.8); glowDot(c, hx + 16, hy - 8, 20, r ? '255,61,26' : '77,227,255', 0.8); circle(c, hx - 16, hy - 8, 8, r ? '#ff3d1a' : '#4de3ff'); circle(c, hx + 16, hy - 8, 8, r ? '#ff3d1a' : '#4de3ff');
      circle(c, hx - 14, hy - 10, 3, '#fff'); circle(c, hx + 18, hy - 10, 3, '#fff');
      rrect(c, hx - 14, hy + 4, 28, 7, 3, '#2a3040');
      // Bohrer oben, dreht sich
      c.fillStyle = '#d8e0ea'; c.beginPath(); c.moveTo(hx - 26, hy - 28); c.lineTo(hx + 26, hy - 28); c.lineTo(hx, hy - 76); c.closePath(); c.fill(); c.strokeStyle = '#2a3040'; c.lineWidth = 2.5; c.stroke();
      c.strokeStyle = '#7a8698'; c.lineWidth = 3; for (let j = 0; j < 4; j++) { const ph = ((t * 3 + j / 4) % 1); const y1 = hy - 30 - ph * 40, w1 = 24 * (1 - ph * 0.9); c.beginPath(); c.moveTo(hx - w1, y1); c.lineTo(hx + w1 * 0.6, y1 - 8); c.stroke(); }
      c.restore();
      // Sandrand vorne
      c.fillStyle = '#c9984a'; c.beginPath(); c.ellipse(e.x, e.y + 4, 60, 14, 0, 0, Math.PI); c.fill();
    },
    // Robo-Pirat: blauer Roboter mit Piratenhut, Augenklappe und Säbel
    piratbot(c, e, t) {
      const fx = e.fx || 1, wob = Math.sin(t * 10 + e.id) * 2;
      shadow(c, e.x, e.y, 15);
      let top = e.y - 40;
      if (!kbot(c, 'kbotblue', e, t, 40, -Math.abs(wob) * 0.5)) {
        circle(c, e.x, e.y - 7, 7, '#333', '#111');
        rrect(c, e.x - 15, e.y - 34 + wob, 30, 26, 8, '#3a6fc0', '#13305a', 2);
        rrect(c, e.x - 10, e.y - 29 + wob, 20, 10, 4, '#222');
        circle(c, e.x + fx * 3, e.y - 24 + wob, 4, Math.floor(t * 3 + e.id) % 4 ? '#f33' : '#f99');
        top = e.y - 34 + wob;
      }
      // Augenklappe
      c.strokeStyle = '#111'; c.lineWidth = 2; c.beginPath(); c.moveTo(e.x - 13, top + 12); c.lineTo(e.x + 13, top + 18); c.stroke();
      circle(c, e.x + fx * 5, top + 16, 4.5, '#111');
      // Hut
      c.fillStyle = '#1a1a1a'; c.beginPath(); c.moveTo(e.x - 19, top + 2); c.quadraticCurveTo(e.x, top - 4, e.x + 19, top + 2); c.quadraticCurveTo(e.x + 10, top - 18, e.x, top - 14); c.quadraticCurveTo(e.x - 10, top - 18, e.x - 19, top + 2); c.fill();
      circle(c, e.x, top - 6, 3.5, '#fff'); c.fillStyle = '#fff'; c.fillRect(e.x - 3, top - 3, 6, 1.5);
      // Säbel
      const sw = e.state === 'charge' ? -0.9 : Math.sin(t * 6 + e.id) * 0.25;
      c.save(); c.translate(e.x + fx * 16, e.y - 20); c.scale(fx, 1); c.rotate(-0.6 + sw);
      c.strokeStyle = '#dfe6ee'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(10, -12, 6, -26); c.stroke();
      rrect(c, -4, -2, 8, 4, 2, '#ffd23f', '#7a5a00', 1); c.restore();
    },
    // Robo-Papagei: bunter Blech-Vogel mit Propeller-Schwanz
    papagei(c, e, t) {
      const fx = e.fx || 1, fy = e.y - 36 + Math.sin(t * 5 + e.id) * 6, fl = Math.sin(t * 22 + e.id);
      shadow(c, e.x, e.y, 10);
      c.save(); c.translate(e.x, fy); c.scale(fx, 1);
      // Schwanzfedern
      for (const [col, a] of [['#3a7bff', 0.5], ['#ffd23f', 0.3], ['#3fd34a', 0.1]]) { c.fillStyle = col; c.save(); c.rotate(a); c.beginPath(); c.ellipse(-18, 4, 12, 3.5, 0, 0, Math.PI * 2); c.fill(); c.restore(); }
      // Körper
      c.fillStyle = '#e8343c'; c.beginPath(); c.ellipse(0, 0, 14, 11, -0.2, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#6a0a10'; c.lineWidth = 2; c.stroke();
      // Nieten
      circle(c, -4, 4, 1.5, '#ffb0b0'); circle(c, 3, 6, 1.5, '#ffb0b0');
      // Flügel
      c.fillStyle = '#2a8ae8'; c.beginPath(); c.moveTo(-6, -2); c.quadraticCurveTo(-4, -18 * fl, 8, -14 * fl); c.quadraticCurveTo(4, -4, -6, -2); c.fill(); c.strokeStyle = '#0d3a70'; c.stroke();
      // Kopf
      circle(c, 11, -9, 8, '#e8343c', '#6a0a10', 2);
      circle(c, 13, -11, 3.5, '#111'); circle(c, 14, -11, 1.8, '#ff3d1a');
      // Schnabel
      c.fillStyle = '#ffd23f'; c.beginPath(); c.moveTo(17, -10); c.quadraticCurveTo(27, -8, 20, 0); c.lineTo(17, -4); c.closePath(); c.fill(); c.strokeStyle = '#7a5a00'; c.lineWidth = 1.5; c.stroke();
      // Füße
      c.strokeStyle = '#555'; c.lineWidth = 2; c.beginPath(); c.moveTo(-2, 10); c.lineTo(-3, 16); c.moveTo(4, 10); c.lineTo(5, 16); c.stroke();
      c.restore();
    },
    // Boss: Robo-Kapitän – riesiger Blech-Pirat mit Hut, Haken, Holzbein und Kanonen-Arm
    kapitaen(c, e, t) {
      const fx = e.fx || 1, r = e.rage, hurt = e.hurt > 0, step = e.state === 'walk' ? Math.sin(t * 5) : 0, ch = e.state === 'charge';
      const shake = ch ? Math.sin(t * 40) * 2 : 0;
      const hz = e.z || 0; shadow(c, e.x, e.y, 54 * (1 - Math.min(0.5, hz / 300)));
      c.save(); c.translate(e.x + shake, e.y - hz); c.scale(fx, 1);
      const body = hurt ? '#ffffff' : '#3d4a66', dk = '#141a28';
      // Holzbein + Bein
      rrect(c, -30, -46 + step * 4, 22, 46, 6, body, dk, 3);
      c.fillStyle = '#8b5a2b'; c.fillRect(12, -44 - step * 4, 10, 44); c.strokeStyle = '#4a2a10'; c.lineWidth = 2; c.strokeRect(12, -44 - step * 4, 10, 44);
      // Mantel
      const g = c.createLinearGradient(-50, -130, 50, -40); g.addColorStop(0, hurt ? '#fff' : '#c22a2a'); g.addColorStop(1, hurt ? '#ddd' : '#6a0f14');
      c.fillStyle = g; c.beginPath(); c.moveTo(-46, -40); c.lineTo(-40, -120); c.quadraticCurveTo(0, -136, 40, -120); c.lineTo(46, -40); c.closePath(); c.fill(); c.strokeStyle = dk; c.lineWidth = 3; c.stroke();
      // Gürtel + Knöpfe
      rrect(c, -46, -66, 92, 12, 3, '#222'); rrect(c, -8, -68, 16, 16, 3, '#ffd23f', '#7a5a00', 2);
      for (let i = 0; i < 3; i++) circle(c, 0, -110 + i * 14, 3.5, '#ffd23f', '#7a5a00', 1);
      // Kanonen-Arm (vorne)
      const aim = ch ? -0.15 : Math.sin(t * 2) * 0.1;
      c.save(); c.translate(36, -100); c.rotate(aim);
      rrect(c, 0, -10, 46, 22, 6, '#2a2e38', '#000', 3); circle(c, 46, 1, 11, '#111', '#555', 3);
      if (ch) { c.fillStyle = 'rgba(255,150,40,' + (0.5 + Math.random() * 0.5) + ')'; c.beginPath(); c.arc(50, 1, 8, 0, Math.PI * 2); c.fill(); }
      c.restore();
      // Haken-Arm (hinten)
      rrect(c, -62, -112, 22, 40, 8, '#c22a2a', dk, 3);
      c.strokeStyle = '#cfd6df'; c.lineWidth = 5; c.beginPath(); c.arc(-56, -62, 9, -Math.PI * 0.1, Math.PI * 1.1); c.stroke();
      // Kopf (Blech) mit Bart aus Kabeln
      rrect(c, -30, -168, 60, 48, 12, hurt ? '#fff' : '#8ea0b8', dk, 3);
      c.strokeStyle = '#222'; c.lineWidth = 3; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(-22 + i * 9, -128); c.quadraticCurveTo(-24 + i * 9 + Math.sin(t * 4 + i) * 3, -112, -20 + i * 9, -104); c.stroke(); }
      // Auge + Augenklappe
      glowDot(c, 12, -150, 19, r ? '255,61,26' : '255,210,63', 0.8); circle(c, 12, -150, 7, r ? '#ff3d1a' : '#ffd23f');
      c.strokeStyle = '#111'; c.lineWidth = 3; c.beginPath(); c.moveTo(-30, -160); c.lineTo(30, -142); c.stroke();
      rrect(c, -18, -160, 16, 14, 4, '#111');
      rrect(c, -12, -138, 26, 6, 2, '#222');
      // Dreispitz
      c.fillStyle = '#111'; c.beginPath(); c.moveTo(-50, -166); c.quadraticCurveTo(0, -180, 50, -166); c.quadraticCurveTo(30, -210, 0, -204); c.quadraticCurveTo(-30, -210, -50, -166); c.fill();
      c.strokeStyle = '#ffd23f'; c.lineWidth = 3; c.beginPath(); c.moveTo(-46, -168); c.quadraticCurveTo(0, -182, 46, -168); c.stroke();
      // Totenkopf (Robo-Schädel)
      circle(c, 0, -188, 8, '#fff'); c.fillStyle = '#111'; c.fillRect(-5, -191, 3, 3); c.fillRect(2, -191, 3, 3);
      c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-10, -178); c.lineTo(10, -170); c.moveTo(10, -178); c.lineTo(-10, -170); c.stroke();
      c.restore();
    },
    // Renn-Robo auf einem Düsen-Brett (Wolken-Rennen)
    renner(c, e, t) {
      const fx = e.fx || 1, hov = Math.sin(t * 8 + (e.id || 0)) * 3, y = e.y - 14 + hov;
      shadow(c, e.x, e.y, 18);
      // Düsenflamme
      for (let k = 0; k < 3; k++) { const l = 10 + Math.random() * 10; c.fillStyle = k ? 'rgba(255,210,63,0.9)' : 'rgba(255,90,20,0.8)'; c.beginPath(); c.ellipse(e.x - fx * (24 + l / 2), y + 4, l, 4 - k, 0, 0, Math.PI * 2); c.fill(); }
      // Brett
      rrect(c, e.x - 24, y, 48, 9, 4, '#3a3f4a', '#111', 2); rrect(c, e.x - 20, y + 2, 40, 3, 1, '#ffd23f');
      // Körper
      c.save(); c.translate(e.x, y); c.scale(fx, 1);
      const g = c.createLinearGradient(-12, -34, 12, -4); g.addColorStop(0, '#ff6a6a'); g.addColorStop(1, '#b8141c');
      c.fillStyle = g; c.beginPath(); c.moveTo(-12, -2); c.lineTo(-10, -26); c.quadraticCurveTo(0, -38, 12, -26); c.lineTo(14, -2); c.closePath(); c.fill(); c.strokeStyle = '#111'; c.lineWidth = 2.5; c.stroke();
      rrect(c, -2, -28, 16, 10, 5, '#1a1d26'); circle(c, 8, -23, 2.5, '#4de3ff'); circle(c, 3, -23, 2.5, '#4de3ff');
      c.fillStyle = '#fff'; c.font = 'bold 11px sans-serif'; c.textAlign = 'center'; c.fillText('1', -3, -8);
      // Arme nach hinten (Wind!)
      c.strokeStyle = '#111'; c.lineWidth = 3; c.beginPath(); c.moveTo(-8, -16); c.lineTo(-20, -10); c.stroke();
      c.restore();
      // Speed-Streifen
      c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 2; for (let k = 0; k < 3; k++) { const yy = y - 28 + k * 10, o = ((t * 200 + k * 37) % 30); c.beginPath(); c.moveTo(e.x - fx * (20 + o), yy); c.lineTo(e.x - fx * (34 + o), yy); c.stroke(); }
    },
    // Boss: Stein-Golem – uralter Tempelwächter aus Steinblöcken mit leuchtenden Runen
    steingolem(c, e, t) {
      const r = e.rage, hurt = e.hurt > 0, step = e.state === 'walk' ? Math.sin(t * 5) : 0, stomp = e.state === 'charge' ? Math.sin(t * 30) * 3 : 0;
      shadow(c, e.x, e.y, 56);
      const st = hurt ? '#e8dcc0' : '#8f8063', dk = '#5a4e38', rune = r ? '#ff5a3a' : '#7dff6a';
      const blk = (x, y, w, h) => { rrect(c, e.x + x, e.y + y + stomp, w, h, 8, st, dk, 3); c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(e.x + x + 6, e.y + y + 4 + stomp, w - 12, 5); };
      // Beine
      blk(-40, -40 + step * 4, 30, 40); blk(10, -40 - step * 4, 30, 40);
      // Körper
      blk(-48, -112, 96, 76);
      // Moos
      for (const [mx, my, mr] of [[-40, -110, 9], [-30, -112, 7], [36, -60, 8], [-44, -50, 6]]) circle(c, e.x + mx, e.y + my + stomp, mr, '#4f8a3a');
      // Rune auf der Brust
      c.shadowColor = rune; c.shadowBlur = 12; c.strokeStyle = rune; c.lineWidth = 4;
      c.beginPath(); c.arc(e.x, e.y - 76 + stomp, 14, 0, Math.PI * 2); c.moveTo(e.x, e.y - 90 + stomp); c.lineTo(e.x, e.y - 62 + stomp); c.moveTo(e.x - 14, e.y - 76 + stomp); c.lineTo(e.x + 14, e.y - 76 + stomp); c.stroke();
      c.shadowBlur = 0;
      // Arme
      const sw = e.state === 'charge' ? -30 : Math.sin(t * 2.5) * 6;
      blk(-76, -106 + sw, 28, 62); blk(48, -106 + sw, 28, 62);
      // Kopf
      blk(-30, -150, 60, 42);
      c.shadowColor = rune; c.shadowBlur = 14; const ex = (e.fx || 1) * 4;
      rrect(c, e.x - 20 + ex, e.y - 136 + stomp, 14, 8, 3, rune); rrect(c, e.x + 6 + ex, e.y - 136 + stomp, 14, 8, 3, rune);
      c.shadowBlur = 0;
      c.strokeStyle = dk; c.lineWidth = 4; c.beginPath(); c.moveTo(e.x - 22 + ex, e.y - 144 + stomp); c.lineTo(e.x - 6 + ex, e.y - 138 + stomp); c.moveTo(e.x + 22 + ex, e.y - 144 + stomp); c.lineTo(e.x + 6 + ex, e.y - 138 + stomp); c.stroke();
      rrect(c, e.x - 12, e.y - 122 + stomp, 24, 5, 2, dk);
    },
    // Boss: Blitz-Wolke – eine Gewitterwolke mit Roboter-Gesicht
    blitzwolke(c, e, t) {
      const fy = e.y - 80 + Math.sin(t * 1.8) * 8, r = e.rage, hurt = e.hurt > 0;
      shadow(c, e.x, e.y, 70);
      // Regen
      c.strokeStyle = 'rgba(140,180,255,0.6)'; c.lineWidth = 2;
      for (let k = 0; k < 12; k++) { const rx = e.x - 60 + ((k * 37 + t * 40) % 120), ph = (t * 2.5 + k * 0.37) % 1; const ry = fy + 30 + ph * 70; c.beginPath(); c.moveTo(rx, ry); c.lineTo(rx - 3, ry + 9); c.stroke(); }
      // Wolke aus vielen Kugeln
      const base = hurt ? '#ffffff' : r ? '#5a4a6a' : '#6b7486', hi = hurt ? '#fff' : r ? '#7a6a8a' : '#8a93a6';
      const puffs = [[-58, 8, 30], [58, 8, 30], [-30, -16, 36], [30, -16, 36], [0, -30, 40], [0, 10, 40], [-70, -6, 22], [72, -4, 22]];
      for (const [dx, dy, rr] of puffs) circle(c, e.x + dx, fy + dy + 4, rr, '#3a4050');
      for (const [dx, dy, rr] of puffs) circle(c, e.x + dx, fy + dy, rr, base);
      for (const [dx, dy, rr] of puffs) circle(c, e.x + dx - rr * 0.3, fy + dy - rr * 0.35, rr * 0.45, hi);
      // Roboter-Visier
      rrect(c, e.x - 42, fy - 14, 84, 28, 12, '#1a1d26', '#0b0c10', 3);
      const ec = r ? '#ff3b3b' : '#ffe066', ex = (e.fx || 1) * 4;
      c.shadowColor = ec; c.shadowBlur = 14;
      rrect(c, e.x - 30 + ex, fy - 6, 20, 12, 5, ec); rrect(c, e.x + 10 + ex, fy - 6, 20, 12, 5, ec);
      c.shadowBlur = 0;
      c.strokeStyle = '#0b0c10'; c.lineWidth = 4; c.beginPath(); c.moveTo(e.x - 34 + ex, fy - 14); c.lineTo(e.x - 10 + ex, fy - 6); c.moveTo(e.x + 34 + ex, fy - 14); c.lineTo(e.x + 10 + ex, fy - 6); c.stroke();
      // kleine Blitze an der Seite
      if (Math.floor(t * 6) % 4 === 0 || e.state === 'charge') for (const sx of [-1, 1]) { c.strokeStyle = '#ffe066'; c.lineWidth = 3; c.beginPath(); c.moveTo(e.x + sx * 50, fy + 30); c.lineTo(e.x + sx * 44, fy + 46); c.lineTo(e.x + sx * 54, fy + 48); c.lineTo(e.x + sx * 46, fy + 66); c.stroke(); }
      // Antenne
      c.strokeStyle = '#333'; c.lineWidth = 3; c.beginPath(); c.moveTo(e.x, fy - 66); c.lineTo(e.x, fy - 84); c.stroke(); circle(c, e.x, fy - 86, 5, Math.floor(t * 4) % 2 ? '#ffe066' : '#ff8c1a', '#333', 2);
    },
    // kleiner rostiger Roboter auf einem Rad
    schrottbot(c, e, t) {
      const wob = Math.sin(t * 10 + e.id) * 2;
      shadow(c, e.x, e.y, 15);
      if (kbot(c, 'kbotred', e, t, 40, -Math.abs(wob) * 0.5)) { c.strokeStyle = '#333'; c.lineWidth = 2; c.beginPath(); c.moveTo(e.x - (e.fx || 1) * 6, e.y - 39); c.lineTo(e.x - (e.fx || 1) * 2, e.y - 49); c.stroke(); circle(c, e.x - (e.fx || 1) * 2, e.y - 50, 3, Math.floor(t * 3 + e.id) % 2 ? '#f33' : '#f99'); return; }
      circle(c, e.x, e.y - 7, 7, '#333', '#111');
      circle(c, e.x, e.y - 7, 2.5, '#888');
      rrect(c, e.x - 15, e.y - 34 + wob, 30, 26, 8, '#c07a3a', '#5a3210', 2);
      circle(c, e.x - 9, e.y - 14 + wob, 2, '#7a4a20'); circle(c, e.x + 10, e.y - 29 + wob, 2, '#7a4a20');
      rrect(c, e.x - 10, e.y - 29 + wob, 20, 10, 4, '#222');
      circle(c, e.x + (e.fx || 0) * 3, e.y - 24 + wob, 4, Math.floor(t * 3 + e.id) % 4 ? '#f33' : '#f99');
      c.strokeStyle = '#333'; c.lineWidth = 2; c.beginPath(); c.moveTo(e.x, e.y - 34 + wob); c.lineTo(e.x + 4, e.y - 44 + wob); c.stroke();
      circle(c, e.x + 4, e.y - 45 + wob, 3, '#f33');
    },
    // Propeller-Drohne mit rotem Auge
    drohne(c, e, t) {
      const fy = e.y - 34 + Math.sin(t * 5 + e.id) * 6, fx = e.fx || 1, tilt = Math.sin(t * 2 + e.id) * 0.12;
      shadow(c, e.x, e.y, 12);
      c.save(); c.translate(e.x, fy); c.rotate(tilt);
      // Arme + Rotoren
      for (const s of [-1, 1]) {
        rrect(c, s > 0 ? 8 : -26, -10, 18, 5, 2, '#5b6478', '#1a1d26', 1.5);
        circle(c, s * 22, -13, 4, '#2a2e38');
        const w = 8 + Math.abs(Math.sin(t * 45 + s)) * 9;
        c.fillStyle = 'rgba(220,230,240,0.55)'; c.beginPath(); c.ellipse(s * 22, -15, w, 3, 0, 0, Math.PI * 2); c.fill();
        c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 1; c.beginPath(); c.ellipse(s * 22, -15, w, 3, 0, 0, Math.PI * 2); c.stroke();
      }
      // Körper mit Verlauf
      const g = c.createRadialGradient(-5, -6, 2, 0, 0, 17); g.addColorStop(0, '#c9d3e6'); g.addColorStop(0.6, '#7d8aa0'); g.addColorStop(1, '#465066');
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, 15, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#141820'; c.lineWidth = 2.5; c.stroke();
      // Visier
      rrect(c, -11 + fx * 2, -6, 22, 11, 5, '#14161c');
      const blink = Math.floor(t * 3 + e.id) % 7 === 0;
      circle(c, -4 + fx * 4, 0, blink ? 1 : 3.5, '#ff3b3b'); circle(c, 4 + fx * 4, 0, blink ? 1 : 3.5, '#ff3b3b');
      circle(c, -4 + fx * 4, -1, 1.2, '#ffd0d0'); circle(c, 4 + fx * 4, -1, 1.2, '#ffd0d0');
      c.strokeStyle = '#ff3b3b'; c.lineWidth = 2; c.beginPath(); c.moveTo(-9 + fx * 4, -8); c.lineTo(-2 + fx * 4, -5); c.moveTo(9 + fx * 4, -8); c.lineTo(2 + fx * 4, -5); c.stroke();
      // Antenne mit Blinklicht + Lande-Füße
      c.strokeStyle = '#141820'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -15); c.lineTo(0, -22); c.stroke();
      circle(c, 0, -23, 3, Math.floor(t * 4) % 2 ? '#ffe066' : '#ff8c1a');
      c.beginPath(); c.moveTo(-7, 13); c.lineTo(-10, 19); c.moveTo(7, 13); c.lineTo(10, 19); c.stroke();
      c.restore();
    },
    // Panzer-Roboter mit Ketten, rammt
    panzerbot(c, e, t) {
      shadow(c, e.x, e.y, 22);
      const ch = e.state === 'charge';
      if (kbot(c, ch ? 'kbotred' : 'kbotyellow', e, t * (ch ? 2 : 1), 50, ch ? Math.sin(t * 40) * 1.5 : 0)) {
        if (e.state === 'aim') { c.fillStyle = '#ff0'; c.strokeStyle = '#000'; c.lineWidth = 3; c.font = 'bold 30px sans-serif'; c.textAlign = 'center'; c.strokeText('!', e.x, e.y - 56); c.fillText('!', e.x, e.y - 56); }
        return;
      }
      rrect(c, e.x - 22, e.y - 14, 44, 13, 6, '#333', '#111');
      for (let i = 0; i < 5; i++) circle(c, e.x - 16 + i * 8, e.y - 7, 3, '#777');
      rrect(c, e.x - 18, e.y - 36, 36, 24, 6, ch ? '#d33' : '#4a6b3a', '#1a2a10', 2);
      const fx = e.fx || 1;
      rrect(c, e.x + (fx > 0 ? 8 : -26), e.y - 30, 18, 8, 3, '#2a2a2a');
      rrect(c, e.x - 8, e.y - 33, 14, 7, 3, '#111'); circle(c, e.x - 1 + fx * 2, e.y - 29.5, 2.5, '#f33');
      if (e.state === 'aim') { c.fillStyle = '#ff0'; c.font = 'bold 28px sans-serif'; c.textAlign = 'center'; c.fillText('!', e.x, e.y - 44); }
    },
    // Kanonen-Turm, schießt rote Energiekugeln
    kanone(c, e, t) {
      shadow(c, e.x, e.y, 20);
      const fx = e.fx < 0 ? -1 : 1, glow = e.state === 'spit';
      // Sockel aus Stein mit Nieten
      const gb = c.createLinearGradient(0, e.y - 18, 0, e.y); gb.addColorStop(0, '#7a808e'); gb.addColorStop(1, '#3e434e');
      c.fillStyle = gb; c.beginPath(); c.moveTo(e.x - 22, e.y); c.lineTo(e.x - 16, e.y - 17); c.lineTo(e.x + 16, e.y - 17); c.lineTo(e.x + 22, e.y); c.closePath(); c.fill(); c.strokeStyle = '#111'; c.lineWidth = 2.5; c.stroke();
      for (let i = 0; i < 4; i++) circle(c, e.x - 13 + i * 9, e.y - 8, 1.8, '#c9ced8');
      // Rohr (wackelt beim Schuss zurück)
      const kick = glow ? Math.sin(t * 30) * 2 : 0;
      c.save(); c.translate(e.x, e.y - 30); c.scale(fx, 1);
      const gr = c.createLinearGradient(0, -8, 0, 8); gr.addColorStop(0, '#6a6f7c'); gr.addColorStop(0.5, '#2c2f37'); gr.addColorStop(1, '#17191e');
      rrect(c, 6 - kick, -7, 26, 14, 4, gr, '#0b0c10', 2.5);
      rrect(c, 28 - kick, -9, 7, 18, 2, '#e8661f', '#0b0c10', 2);
      if (glow) { circle(c, 36, 0, 6 + Math.sin(t * 40) * 2, 'rgba(255,80,40,0.8)'); circle(c, 36, 0, 3, '#ffe066'); }
      c.restore();
      // Kuppel-Kopf
      const g = c.createRadialGradient(e.x - 6, e.y - 38, 2, e.x, e.y - 30, 18); g.addColorStop(0, '#ffe39a'); g.addColorStop(0.55, '#d9a63a'); g.addColorStop(1, '#8a5f12');
      c.fillStyle = g; c.beginPath(); c.arc(e.x, e.y - 30, 16, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#111'; c.lineWidth = 2.5; c.stroke();
      rrect(c, e.x - 11 + fx * 2, e.y - 34, 22, 9, 4, '#1a1a1a');
      if (glow) { circle(c, e.x - 4 + fx * 2, e.y - 29.5, 3.5, '#ff0'); circle(c, e.x + 4 + fx * 2, e.y - 29.5, 3.5, '#ff0'); }
      else { circle(c, e.x - 4 + fx * 2, e.y - 29.5, 3, '#ff3b3b'); circle(c, e.x + 4 + fx * 2, e.y - 29.5, 3, '#ff3b3b'); }
      c.strokeStyle = '#111'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(e.x - 10 + fx * 2, e.y - 39); c.lineTo(e.x - 2 + fx * 2, e.y - 36); c.moveTo(e.x + 10 + fx * 2, e.y - 39); c.lineTo(e.x + 2 + fx * 2, e.y - 36); c.stroke();
    },
    // Bomben-Bot: rollt heran, blinkt und macht BUMM
    bombenbot(c, e, t) {
      shadow(c, e.x, e.y, 15);
      const arm = e.state === 'arm', fl = arm && Math.floor(t * 12) % 2, fx = e.fx || 1, roll = t * 8 + e.id;
      const sq = arm ? 1 + Math.sin(t * 30) * 0.06 : 1;
      // kleine Füße
      for (const s of [-1, 1]) { const st = Math.sin(roll + (s > 0 ? Math.PI : 0)) * 3; c.fillStyle = '#1b1d22'; c.beginPath(); c.ellipse(e.x + s * 8 + st, e.y - 2, 6, 3.5, 0, 0, Math.PI * 2); c.fill(); }
      c.save(); c.translate(e.x, e.y - 18); c.scale(sq, 1 / sq);
      const g = c.createRadialGradient(-6, -7, 2, 0, 0, 19); g.addColorStop(0, fl ? '#ffb0b0' : '#7a8090'); g.addColorStop(0.5, fl ? '#ff3d3d' : '#33363d'); g.addColorStop(1, fl ? '#8a0000' : '#101114');
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, 17, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#000'; c.lineWidth = 2.5; c.stroke();
      // Band mit Nieten
      c.strokeStyle = fl ? '#ffd23f' : '#5a5f6b'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 17, Math.PI * 0.15, Math.PI * 0.85); c.stroke();
      circle(c, -7, -8, 4, 'rgba(255,255,255,0.45)');
      // Gesicht
      rrect(c, -10 + fx * 3, -4, 20, 9, 4, '#0b0b0d');
      circle(c, -4 + fx * 3, 0.5, 2.8, arm ? '#ffe066' : '#ff3b3b'); circle(c, 4 + fx * 3, 0.5, 2.8, arm ? '#ffe066' : '#ff3b3b');
      c.restore();
      // Zünder + Funken
      rrect(c, e.x - 4, e.y - 40, 8, 6, 2, '#8a8f9a', '#222', 1.5);
      c.strokeStyle = '#a67c00'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(e.x, e.y - 40); c.quadraticCurveTo(e.x + 7, e.y - 48, e.x + 2, e.y - 52); c.stroke();
      for (let k = 0; k < 4; k++) { const a = t * 14 + k * 1.6, r = 4 + (k % 2) * 3; circle(c, e.x + 2 + Math.cos(a) * r, e.y - 53 + Math.sin(a) * r, 1.6, k % 2 ? '#fff6b0' : '#ff8c1a'); }
      circle(c, e.x + 2, e.y - 53, 3 + Math.sin(t * 20) * 1.2, '#ffd23f');
      if (arm) { c.fillStyle = '#ff0'; c.strokeStyle = '#000'; c.lineWidth = 3; c.font = 'bold 26px sans-serif'; c.textAlign = 'center'; c.strokeText('!', e.x, e.y - 60); c.fillText('!', e.x, e.y - 60); }
    },
    // Schild-Bot: von vorne geschützt – einer lenkt ab, der andere haut von hinten!
    // fliegende Untertasse, schießt grüne Plasma-Kugeln
    ufo(c, e, t) {
      const fy = e.y - 36 + Math.sin(t * 4 + e.id) * 6, tilt = Math.sin(t * 2.2 + e.id) * 0.1;
      shadow(c, e.x, e.y, 15);
      // Traktorstrahl
      const bg = c.createLinearGradient(0, fy, 0, e.y); bg.addColorStop(0, 'rgba(150,255,190,0.35)'); bg.addColorStop(1, 'rgba(150,255,190,0)');
      c.fillStyle = bg; c.beginPath(); c.moveTo(e.x - 8, fy + 6); c.lineTo(e.x + 8, fy + 6); c.lineTo(e.x + 16, e.y); c.lineTo(e.x - 16, e.y); c.fill();
      c.save(); c.translate(e.x, fy); c.rotate(tilt);
      // Glaskuppel mit Alien
      const gg = c.createRadialGradient(-3, -12, 1, 0, -6, 13); gg.addColorStop(0, 'rgba(255,255,255,0.95)'); gg.addColorStop(1, 'rgba(120,200,255,0.55)');
      circle(c, 0, -9, 5.5, '#6cd65a', '#2a7a20', 1.5); circle(c, -2, -10, 1.6, '#111'); circle(c, 2, -10, 1.6, '#111');
      c.strokeStyle = '#2a7a20'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-2, -14); c.lineTo(-4, -18); c.moveTo(2, -14); c.lineTo(4, -18); c.stroke(); circle(c, -4, -18.5, 1.4, '#ff6fa8'); circle(c, 4, -18.5, 1.4, '#ff6fa8');
      c.fillStyle = gg; c.beginPath(); c.ellipse(0, -5, 12, 12, 0, Math.PI, 0); c.fill(); c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 1.5; c.stroke();
      // Untertasse
      const g = c.createLinearGradient(0, -6, 0, 8); g.addColorStop(0, '#eef2fa'); g.addColorStop(0.5, '#a9b4c9'); g.addColorStop(1, '#5c6780');
      c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, 24, 8.5, 0, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#151a26'; c.lineWidth = 2.5; c.stroke();
      c.fillStyle = '#3a4258'; c.beginPath(); c.ellipse(0, 5, 12, 3.5, 0, 0, Math.PI * 2); c.fill();
      for (let i = 0; i < 5; i++) { const on = Math.floor(t * 8 + i) % 3 === 0; circle(c, -16 + i * 8, 1, 2.2, on ? '#fff36a' : ['#ff5a5a', '#5ad1ff', '#7aff7a'][i % 3]); }
      c.restore();
    },
    // Boss 5: Ufo-Kapitän – riesige Untertasse
    ufoboss(c, e, t) {
      const fy = e.y - 70 + Math.sin(t * 2.5) * 8, r = e.rage;
      shadow(c, e.x, e.y, 64);
      c.fillStyle = r ? 'rgba(255,120,160,0.16)' : 'rgba(150,255,190,0.16)'; c.beginPath(); c.moveTo(e.x - 26, fy + 14); c.lineTo(e.x + 26, fy + 14); c.lineTo(e.x + 56, e.y - 4); c.lineTo(e.x - 56, e.y - 4); c.fill();
      c.fillStyle = 'rgba(160,230,255,0.85)'; c.beginPath(); c.ellipse(e.x, fy - 14, 30, 26, 0, Math.PI, 0); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke();
      circle(c, e.x, fy - 20, 13, r ? '#e7a' : '#7d5', '#111', 2); angry(c, e.x, fy - 21, 5, 3);
      c.strokeStyle = r ? '#e7a' : '#7d5'; c.lineWidth = 3; c.beginPath(); c.moveTo(e.x - 6, fy - 32); c.lineTo(e.x - 10, fy - 42); c.moveTo(e.x + 6, fy - 32); c.lineTo(e.x + 10, fy - 42); c.stroke(); circle(c, e.x - 10, fy - 43, 3, '#ff5'); circle(c, e.x + 10, fy - 43, 3, '#ff5');
      c.fillStyle = '#b8c2d6'; c.beginPath(); c.ellipse(e.x, fy, 64, 19, 0, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#111'; c.lineWidth = 4; c.stroke(); gloss(c, e.x - 28, fy - 7, 16, 4);
      c.fillStyle = '#6b7389'; c.beginPath(); c.ellipse(e.x, fy + 6, 44, 9, 0, 0, Math.PI); c.fill();
      for (let i = 0; i < 8; i++) circle(c, e.x - 49 + i * 14, fy + 2, 3.5, Math.floor(t * 8 + i) % 2 ? '#ff5' : r ? '#f36' : '#5ff');
      if (e.state === 'charge') { c.globalAlpha = 0.5 + Math.sin(t * 30) * 0.3; circle(c, e.x, fy + 14, 18, '#7f7'); c.globalAlpha = 1; }
    },
    schildbot(c, e, t) {
      shadow(c, e.x, e.y, 18);
      const dx = e.dirx != null ? e.dirx : (e.fx || 1), dy = e.diry || 0;
      if (Spr.has('kbotgreen')) kbot(c, 'kbotgreen', Object.assign({}, e, { fx: dx < 0 ? -1 : 1 }), t, 44); else {
      rrect(c, e.x - 13, e.y - 36, 26, 30, 7, '#6b4fa0', '#2a1a50', 2);
      rrect(c, e.x - 9, e.y - 32, 18, 9, 3, '#111'); circle(c, e.x + dx * 4, e.y - 27.5, 3, '#f33');
      rrect(c, e.x - 10, e.y - 8, 7, 8, 2, '#333'); rrect(c, e.x + 3, e.y - 8, 7, 8, 2, '#333'); }
      // Schild vor dem Bot
      c.save(); c.translate(e.x + dx * 20, e.y - 20 + dy * 12); c.rotate(Math.atan2(dy, dx));
      rrect(c, -5, -20, 10, 40, 5, '#c9d3e0', '#555', 2); circle(c, 0, 0, 5, '#ffd23f');
      c.restore();
    },
    // Boss 1: Robo-König (springt und ruft Schrott-Bots)
    megabot(c, e, t) {
      const hgt = e.z || 0, y = e.y - hgt;
      shadow(c, e.x, e.y, 64);
      const red = e.rage;
      if (kbot(c, red ? 'kbotred' : 'kbotblue', Object.assign({}, e, { y }), t, 140)) {
        const cx = e.x + (e.fx || 1) * 8, cy = y - 140;
        poly(c, [[cx - 34, cy + 8], [cx - 34, cy - 16], [cx - 17, cy - 2], [cx, cy - 24], [cx + 17, cy - 2], [cx + 34, cy - 16], [cx + 34, cy + 8]], '#ffd23f', '#7a5a00', 3);
        circle(c, cx, cy - 2, 5, '#e33', '#600', 1.5); circle(c, cx - 22, cy, 3, '#4de3ff'); circle(c, cx + 22, cy, 3, '#4de3ff');
        if (e.state === 'roar') { c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 4; for (let i = 1; i <= 3; i++) { c.beginPath(); c.arc(e.x + (e.fx || 1) * 70, y - 60, 10 + i * 12 + (t * 60) % 12, -0.7, 0.7); c.stroke(); } }
        return;
      }
      // Beine / Federn
      c.strokeStyle = '#555'; c.lineWidth = 6;
      for (const s of [-1, 1]) { c.beginPath(); for (let i = 0; i < 5; i++) c.lineTo(e.x + s * 30 + (i % 2 ? 8 : -8), y - i * 5); c.stroke(); }
      rrect(c, e.x - 62, y - 120, 124, 100, 22, red ? '#b0364a' : '#7d8796', '#2a2f38', 4);
      rrect(c, e.x - 48, y - 104, 96, 44, 14, '#16202e');
      const fx = (e.fx || 0) * 6;
      for (const s of [-1, 1]) { rrect(c, e.x + s * 22 - 11 + fx, y - 94, 22, 16, 5, red ? '#ff3d3d' : '#ffd23f'); }
      c.strokeStyle = '#111'; c.lineWidth = 5; c.beginPath(); c.moveTo(e.x - 40, y - 108); c.lineTo(e.x - 12, y - 100); c.moveTo(e.x + 40, y - 108); c.lineTo(e.x + 12, y - 100); c.stroke();
      for (let i = 0; i < 5; i++) rrect(c, e.x - 30 + i * 13, y - 50, 9, e.state === 'roar' ? 14 : 8, 2, '#ddd', '#444', 1);
      // Krone
      const cy = y - 128;
      poly(c, [[e.x - 32, cy + 10], [e.x - 32, cy - 12], [e.x - 16, cy + 2], [e.x, cy - 18], [e.x + 16, cy + 2], [e.x + 32, cy - 12], [e.x + 32, cy + 10]], '#ffd23f', '#a67c00');
      circle(c, e.x, cy + 2, 4, '#e33');
    },
    // Endboss: Robo-Kaiser (riesiger Mech mit Krone, Kanonen-Armen und Energie-Kern)
    kaiser(c, e, t) {
      const hgt = e.z || 0, y = e.y - hgt, fx = e.fx || 1, ph = e.hp > e.maxHp * 0.66 ? 1 : e.hp > e.maxHp * 0.33 ? 2 : 3;
      shadow(c, e.x, e.y, 66);
      const kk = ph === 3 ? 'robored' : 'robogold';
      if (Spr.has(kk)) {
        for (const sx of [-1, 1]) { rrect(c, e.x + sx * 58 - 13, y - 128, 26, 62, 10, '#4a515b', '#111', 3); rrect(c, e.x + sx * 58 - 9, y - 70, 18, 24, 4, '#222', '#000', 2); circle(c, e.x + sx * 58, y - 50, 6, e.state === 'charge' ? '#ff0' : '#f33'); }
        Spr.draw(c, kk, Math.floor(t * 5) % 6, e.x, y, 215, 1);
        const pulse = 0.6 + Math.sin(t * 6) * 0.3;
        circle(c, e.x - 3, y - 104, 15, `rgba(80,220,255,${pulse})`, '#0a3a4a', 3);
        if (e.state === 'stun') { c.fillStyle = '#888'; circle(c, e.x - 12, y - 160, 7, '#888'); circle(c, e.x + 14, y - 160, 7, '#888'); } else angry(c, e.x + 1 + fx * 3, y - 160, 13, 7);
        const cy = y - 188;
        poly(c, [[e.x - 34, cy + 8], [e.x - 34, cy - 14], [e.x - 17, cy - 2], [e.x, cy - 24], [e.x + 17, cy - 2], [e.x + 34, cy - 14], [e.x + 34, cy + 8]], '#ffd23f', '#7a5a00', 3);
        circle(c, e.x, cy - 2, 5, '#4de3ff', '#036', 1.5);
        if (e.state === 'aim') { c.fillStyle = '#ff0'; c.strokeStyle = '#000'; c.lineWidth = 4; c.font = 'bold 44px sans-serif'; c.textAlign = 'center'; c.strokeText('!', e.x, y - 222); c.fillText('!', e.x, y - 222); }
        if (e.state === 'stun') for (let i = 0; i < 4; i++) { const a = t * 4 + i * 1.57; star(c, e.x + Math.cos(a) * 40, y - 222 + Math.sin(a) * 8, 9, 4, '#ffe066', '#a67c00'); }
        return;
      }
      const body = ph === 1 ? '#6b7a90' : ph === 2 ? '#7a6b90' : '#a0405a';
      for (const sx of [-1, 1]) { rrect(c, e.x + sx * 30 - 12, y - 40, 24, 40, 6, '#3a3f48', '#1a1d24', 2); rrect(c, e.x + sx * 30 - 16, y - 8, 32, 10, 4, '#2a2f38'); }
      rrect(c, e.x - 58, y - 130, 116, 96, 20, body, '#1a1d24', 4);
      // Arme mit Kanonen
      for (const sx of [-1, 1]) { rrect(c, e.x + sx * 62 - 14, y - 118, 28, 60, 10, '#4a515b', '#1a1d24', 3); rrect(c, e.x + sx * 62 - 9, y - 62, 18, 22, 4, '#222'); circle(c, e.x + sx * 62, y - 44, 6, e.state === 'charge' ? '#ff0' : '#f33'); }
      // Kern
      const pulse = 0.6 + Math.sin(t * 6) * 0.3;
      circle(c, e.x, y - 80, 20, `rgba(80,220,255,${pulse})`, '#0a3a4a', 3);
      // Kopf
      rrect(c, e.x - 32, y - 172, 64, 46, 14, '#8a95a8', '#1a1d24', 3);
      rrect(c, e.x - 24, y - 160, 48, 18, 6, '#111');
      rrect(c, e.x - 18 + fx * 4, y - 156, 12, 10, 3, e.state === 'stun' ? '#888' : '#ff3d3d'); rrect(c, e.x + 6 + fx * 4, y - 156, 12, 10, 3, e.state === 'stun' ? '#888' : '#ff3d3d');
      poly(c, [[e.x - 34, y - 172], [e.x - 34, y - 194], [e.x - 17, y - 180], [e.x, y - 200], [e.x + 17, y - 180], [e.x + 34, y - 194], [e.x + 34, y - 172]], '#ffd23f', '#a67c00');
      circle(c, e.x, y - 184, 5, '#4de3ff');
      if (e.state === 'aim') { c.fillStyle = '#ff0'; c.font = 'bold 44px sans-serif'; c.textAlign = 'center'; c.fillText('!', e.x, y - 210); }
      if (e.state === 'stun') for (let i = 0; i < 4; i++) { const a = t * 4 + i * 1.57; star(c, e.x + Math.cos(a) * 40, y - 200 + Math.sin(a) * 8, 9, 4, '#ffe066', '#a67c00'); }
    },
    // Boss 3: Mammut-Bot (Roboter-Mammut mit Eis-Stoßzähnen)
    frostbot(c, e, t) {
      const fx = e.fx || 1, ch = e.state === 'charge', st = e.state === 'stun';
      shadow(c, e.x, e.y, 56);
      c.save(); c.translate(e.x, e.y); c.scale(fx, 1);
      const leg = ch ? Math.sin(t * 30) * 6 : 0;
      for (const [lx, d] of [[-34, 1], [-14, -1], [14, 1], [34, -1]]) rrect(c, lx - 8, -30, 16, 30 + leg * d * 0.5, 5, '#5f6b7a', '#2a2f38', 2);
      rrect(c, -50, -92, 100, 66, 26, e.rage ? '#8a5a7a' : '#7d8ea3', '#111', 4); gloss(c, -20, -80, 18, 6);
      for (let i = 0; i < 4; i++) rrect(c, -40 + i * 22, -84, 14, 8, 3, '#a8b8cc');
      // Eis-Zacken auf dem Rücken und Nieten-Fell
      for (let i = 0; i < 6; i++) { const ix = -42 + i * 16, h = 14 + (i % 2) * 8; c.fillStyle = 'rgba(200,236,255,0.95)'; c.beginPath(); c.moveTo(ix - 6, -90); c.lineTo(ix, -90 - h); c.lineTo(ix + 6, -90); c.closePath(); c.fill(); c.strokeStyle = '#6aa8e0'; c.lineWidth = 1.5; c.stroke(); }
      for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) circle(c, -36 + i * 16, -56 + j * 14, 2.2, '#4a5868');
      c.strokeStyle = 'rgba(90,70,60,0.55)'; c.lineWidth = 3; for (let i = 0; i < 7; i++) { c.beginPath(); c.moveTo(-46 + i * 14, -30); c.lineTo(-44 + i * 14, -22 + (i % 2) * 4); c.stroke(); }
      // Ohr-Platte
      c.fillStyle = '#6d7d92'; c.beginPath(); c.ellipse(26, -78, 16, 24, -0.2, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#111'; c.lineWidth = 3; c.stroke();
      circle(c, 26, -78, 5, '#4de3ff', '#111', 1.5);
      // Kopf + Rüssel
      c.save(); c.translate(44, -78);
      circle(c, 0, 0, 28, '#8fa0b6', '#111', 4); gloss(c, -8, -12, 8, 4);
      c.strokeStyle = '#8fa0b6'; c.lineWidth = 12; c.lineCap = 'round'; c.beginPath(); c.moveTo(16, 10); c.quadraticCurveTo(34, 30 + Math.sin(t * 4) * 6, 24, 52); c.stroke(); c.lineCap = 'butt';
      c.fillStyle = '#e8f6ff'; c.beginPath(); c.moveTo(6, 16); c.quadraticCurveTo(40, 30, 46, 4); c.lineTo(42, 14); c.quadraticCurveTo(30, 34, 2, 24); c.fill(); c.strokeStyle = '#7ab0dc'; c.lineWidth = 2; c.stroke();
      if (st) { rrect(c, -2, -12, 16, 10, 3, '#111'); rrect(c, 2, -10, 9, 6, 2, '#888'); } else { glowDot(c, 7, -6, 16, '255,30,30', 0.7); circle(c, 7, -6, 6, '#ff2a2a', '#000', 2); circle(c, 9, -8, 2, '#fff'); c.strokeStyle = '#111'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(-2, -18); c.lineTo(15, -12); c.stroke(); c.lineCap = 'butt'; }
      c.restore();
      if (e.state === 'aim') { c.fillStyle = '#ff0'; c.font = 'bold 40px sans-serif'; c.textAlign = 'center'; c.fillText('!', 0, -110); }
      c.restore();
      if (ch) for (let i = 0; i < 6; i++) { const ph = (t * 3 + i / 6) % 1; circle(c, e.x - fx * (50 + ph * 60), e.y - 10 - ph * 20 + Math.sin(i) * 10, 4 + ph * 6, `rgba(220,240,255,${0.8 - ph * 0.8})`); }
      if (st) for (let i = 0; i < 4; i++) { const a = t * 4 + i * 1.57; star(c, e.x + fx * 44 + Math.cos(a) * 30, e.y - 118 + Math.sin(a) * 8, 9, 4, '#ffe066', '#a67c00'); }
    },
    // Boss 2: Robo-Rex (Roboter-Dino aus Metall)
    lavarex(c, e, t) {
      const fx = e.fx || 1, step = Math.sin(t * 6) * 5;
      shadow(c, e.x, e.y, 60);
      if (Spr.has('metal')) {
        c.save(); c.translate(e.x, e.y); c.scale(fx, 1);
        const run = e.state === 'charge' || e.state === 'walk';
        Spr.draw(c, 'metal', run ? 5 + Math.floor(t * (e.state === 'charge' ? 18 : 10)) % 8 : Math.floor(t * 6) % 5, 0, 0, 165, 1);
        const glow = e.state === 'charge' ? 1 : 0.5 + Math.sin(t * 4) * 0.2;
        glowDot(c, 4, -62, 36, '255,106,26', 0.8); circle(c, 4, -62, 15, `rgba(255,${120 + glow * 80},20,${0.75 + glow * 0.25})`, '#300', 2.5);
        for (let i = 0; i < 4; i++) poly(c, [[-42 + i * 12, -128 + i * 10], [-36 + i * 12, -146 + i * 10], [-30 + i * 12, -126 + i * 10]], '#ff7a2f', '#7a2a00', 1.5);
        if (e.rage || e.state === 'charge') { glowDot(c, 50, -138, 20, '255,30,30', 0.8); circle(c, 50, -138, 7, 'rgba(255,40,40,0.75)'); }
        c.restore(); return;
      }
      c.save(); c.translate(e.x, e.y); c.scale(fx, 1);
      poly(c, [[-30, -60], [-95, -40 + step * 0.5], [-30, -30]], '#5b636e', '#22272e');
      rrect(c, -28, -36, 20, 36 + step * 0.3, 6, '#4a515b', '#22272e'); rrect(c, 8, -36, 20, 36 - step * 0.3, 6, '#4a515b', '#22272e');
      c.fillStyle = '#6b7480'; c.beginPath(); c.ellipse(0, -70, 48, 40, 0, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#22272e'; c.lineWidth = 3; c.stroke();
      // Lava-Kern
      const glow = e.state === 'charge' ? 1 : 0.5 + Math.sin(t * 4) * 0.2;
      circle(c, 0, -70, 16, `rgba(255,${120 + glow * 80},20,${0.6 + glow * 0.4})`, '#300', 2);
      rrect(c, 30, -82, 16, 8, 3, '#5b636e');
      // Kopf
      c.save(); c.translate(42, -112);
      const open = e.state === 'charge' ? 14 : 4;
      rrect(c, -22, -20, 62, 30, 10, '#7d8796', '#22272e', 3);
      rrect(c, -14, 8 + open * 0.4, 52, 12, 5, '#6b7480', '#22272e', 2);
      for (let i = 0; i < 6; i++) poly(c, [[-6 + i * 8, 10], [-2 + i * 8, 16], [2 + i * 8, 10]], '#ddd');
      rrect(c, 4, -14, 14, 9, 3, '#111'); rrect(c, 7, -12, 9, 5, 2, e.rage ? '#ff3d3d' : '#ffd23f');
      poly(c, [[-18, -20], [-10, -34], [-2, -20]], '#e8661f'); poly(c, [[-4, -20], [4, -32], [12, -20]], '#e8661f');
      c.restore();
      c.restore();
    },
  };

  // ---- Gegenstände ----
  function item(c, it, t) {
    const b = Math.sin(t * 4 + it.id) * 4;
    if (it.type === 'coin') {
      shadow(c, it.x, it.y, 7 + b * 0.25);
      // Kristall mit heller und dunkler Seite, ab und zu blitzt er auf
      const sn = Math.sin(t * 3 + it.id), w = Math.abs(sn) * 9 + 2, x = it.x, y = it.y + b, lightL = sn > 0;
      c.fillStyle = lightL ? '#a8f3ff' : '#22b8e0'; c.beginPath(); c.moveTo(x, y - 26); c.lineTo(x, y - 6); c.lineTo(x - w, y - 16); c.fill();
      c.fillStyle = lightL ? '#22b8e0' : '#a8f3ff'; c.beginPath(); c.moveTo(x, y - 26); c.lineTo(x + w, y - 16); c.lineTo(x, y - 6); c.fill();
      c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, y - 26); c.lineTo(x + w, y - 16); c.lineTo(x, y - 6); c.lineTo(x - w, y - 16); c.closePath(); c.stroke();
      const gl = (t * 0.9 + it.id * 0.37) % 2.2; if (gl < 0.3) { const k = Math.sin(gl / 0.3 * Math.PI); star(c, x + 4, y - 22, 7 * k, 1.5 * k, '#fff'); }
    } else if (it.type === 'fly') {
      ptero(c, it.x, it.y + 6, Math.sin(t * 0.7 + it.id) > 0 ? 1 : -1, t, 6 + Math.sin(t * 3 + it.id) * 3);
      for (let i = 0; i < 3; i++) { const a = t * 2 + i * 2.1; star(c, it.x + Math.cos(a) * 30, it.y - 36 + Math.sin(a) * 14, 5, 2.2, '#ffe066'); }
    } else if (it.type === 'ride') {
      mount(c, it.x, it.y + 6, Math.sin(t * 0.7 + it.id) > 0 ? 1 : -1, false, t);
      for (let i = 0; i < 3; i++) { const a = t * 2 + i * 2.1; star(c, it.x + Math.cos(a) * 30, it.y - 30 + Math.sin(a) * 14, 5, 2.2, '#ffe066'); }
    } else if (it.type === 'egg' || it.type === 'part') {
      shadow(c, it.x, it.y, 11);
      c.save(); glowDot(c, it.x, it.y - 18 + b * 0.5, 30, '255,255,255', 0.7);
      if (it.type === 'egg') egg(c, it.x, it.y - 18 + b * 0.5, 1.3, t); else gear(c, it.x, it.y - 18 + b * 0.5, 1.3, t);
      c.restore();
    } else if (it.type === 'bone') {
      shadow(c, it.x, it.y, 12); c.save(); glowDot(c, it.x, it.y - 16 + b * 0.5, 30, '255,255,255', 0.7); bone(c, it.x, it.y - 16 + b * 0.5, 1.2, (it.id % 4) * 0.4); c.restore();
    } else if (it.type === 'chest') {
      shadow(c, it.x, it.y, 14);
      c.save(); glowDot(c, it.x, it.y - 14 + b * 0.5, 34, '255,224,102', 0.7); chest(c, it.x, it.y - 14 + b * 0.5, 1.1, t); c.restore();
    } else if (it.type === 'kidz') {
      // schlafendes Baby: liegt zusammengerollt, Zzz steigt auf
      const kind = babyKind(it.id), br = Math.sin(t * 2 + it.id) * 1.5;
      shadow(c, it.x, it.y, 14);
      c.save(); c.translate(it.x, it.y - 6); c.rotate(-1.35); c.scale(1, 1 + br * 0.02); pet(c, 0, 10, kind, 0, false); c.restore();
      c.font = 'bold 16px sans-serif'; c.textAlign = 'center';
      for (let k = 0; k < 3; k++) { const ph = (t * 0.6 + k / 3) % 1; c.globalAlpha = Math.min(1, (1 - ph) * 2); c.fillStyle = '#fff'; c.strokeStyle = '#335'; c.lineWidth = 3; const zx = it.x + 12 + ph * 14, zy = it.y - 26 - ph * 30; c.strokeText('z', zx, zy); c.fillText('z', zx, zy); }
      c.globalAlpha = 1;
    } else if (it.type === 'lost') {
      // verlorenes Herden-Baby: sitzt da, hüpft und winkt, leuchtender Ring am Boden und Herz-Blase, damit man es von weitem sieht
      const kind = it.kind || (it.id % 2 ? 'trici' : 'baby'), pu = (Math.sin(t * 4 + it.id) + 1) / 2;
      c.strokeStyle = `rgba(255,224,102,${0.5 + pu * 0.4})`; c.lineWidth = 3; c.beginPath(); c.ellipse(it.x, it.y, 22 + pu * 6, (22 + pu * 6) * 0.4, 0, 0, Math.PI * 2); c.stroke();
      pet(c, it.x, it.y - Math.abs(Math.sin(t * 5 + it.id)) * 6, kind, t + it.id, true);
      const by = it.y - 62 + Math.sin(t * 3 + it.id) * 3; circle(c, it.x + 16, by, 13, '#fff', '#c33', 2); poly(c, [[it.x + 8, by + 9], [it.x + 4, by + 17], [it.x + 14, by + 11]], '#fff'); heartShape(c, it.x + 16, by + 1, 7, '#ff3d6e');
    } else if (it.type === 'kid') {
      // verstecktes Baby: duckt sich, guckt hervor und winkt (mit Glitzern, damit man es findet)
      const peek = Math.max(0, Math.sin(t * 1.6 + it.id)), kind = babyKind(it.id);
      c.save(); c.beginPath(); c.rect(it.x - 30, it.y - 60, 60, 60); c.clip();
      pet(c, it.x, it.y + 12 - peek * 12, kind, t + it.id, false); c.restore();
      if (Math.floor(t * 2 + it.id) % 4 === 0) { circle(c, it.x + 18, it.y - 44, 11, '#fff', '#333', 1.5); c.font = 'bold 15px sans-serif'; c.textAlign = 'center'; c.fillStyle = '#e05050'; c.fillText('?', it.x + 18, it.y - 39); }
      const a = t * 3 + it.id; star(c, it.x + Math.cos(a) * 20, it.y - 18 + Math.sin(a) * 10, 5, 2, '#ffe066', '#fff');
    } else if (it.type === 'heart') {
      shadow(c, it.x, it.y, 9); { const beat = Math.max(0, Math.sin(t * 7 + it.id)) ** 6; heartShape(c, it.x, it.y - 18 + b, 11 + beat * 3, '#ff3d6e'); if (beat > 0.3) heartShape(c, it.x, it.y - 18 + b, (11 + beat * 3) * 0.45, 'rgba(255,255,255,0.35)'); }
    } else if (it.type === 'star') {
      shadow(c, it.x, it.y, 14);
      c.save(); c.translate(it.x, it.y - 26 + b); c.rotate(Math.sin(t * 2) * 0.2);
      glowDot(c, 0, 0, 40, '255,235,110', 0.9); star(c, 0, 0, 18, 8, '#ffe066', '#c79100'); c.restore();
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
    boss: { floor: ['#4a5260', '#454c59'], path: '#5e6676', wall: 'metal', rock: '#2f343d', water: '#3aa0e8' },
    burg: { floor: ['#5a6170', '#535a68'], path: '#6b7383', wall: 'metal', rock: '#2f343d', water: '#1a1d24' },
    eis:  { floor: ['#e2eefa', '#d3e5f6'], path: '#c9def2', wall: 'ice', rock: '#9cb8d6', water: '#1f5fa8' },
    lava: { floor: ['#5b4636', '#54402f'], path: '#7a5a3a', wall: 'volcano', rock: '#4a3a35', water: '#ff6a1a', lava: true },
    weltall: { floor: ['#3b3f5c', '#363a55'], path: '#5a5f86', wall: 'space', rock: '#6b5a8a', water: '#05060f', space: true },
    wueste: { floor: ['#ecc888', '#e6c07e'], path: '#d4a868', wall: 'cactus', rock: '#a07850', water: '#3ab0c8' },
    pirat: { floor: ['#f0dca0', '#ead494'], path: '#c9a26a', wall: 'palisade', rock: '#7a6a5a', water: '#1e8ac8' },
    tempel: { floor: ['#d9c38f', '#d1ba84'], path: '#c4a86e', wall: 'temple', rock: '#8a7a5a', water: '#2f7a5c' },
    wolken: { floor: ['#f7f9ff', '#eef2fd'], path: '#dde5f8', wall: 'cloud', rock: '#b8c4dc', water: '#8fd0ff', sky: true },
    meer: { floor: ['#e9d9a6', '#e3d29b'], path: '#d2bb82', wall: 'coral', rock: '#7c8fa8', water: '#0b3d72', deep: true },
  };
  function prerender(level, grid, W, H) {
    const cv = document.createElement('canvas'); cv.width = W * TILE; cv.height = H * TILE;
    const c = cv.getContext('2d');
    const th = THEMES[level.theme || (level.boss ? 'boss' : level.world)] || THEMES.wald;
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    // Schachbrett nur noch zart: helle Kacheln halb durchscheinend über die dunklen
    const floorFill = (x, y, px, py) => { c.fillStyle = th.floor[0]; c.fillRect(px, py, TILE, TILE); if ((x + y) % 2) { c.globalAlpha = th.wall === 'cactus' || th.wall === 'palisade' ? 0.3 : th.wall === 'ice' ? 0.35 : 0.55; c.fillStyle = th.floor[1]; c.fillRect(px, py, TILE, TILE); c.globalAlpha = 1; } };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const ch = grid[y][x], px = x * TILE, py = y * TILE;
      floorFill(x, y, px, py);
      if (ch === '{' || ch === '}') { c.fillStyle = th.deep ? '#5fb8e8' : '#3a3f48'; c.fillRect(px, py, TILE, TILE); const d = ch === '}' ? 1 : -1; for (let k = 0; k < 2; k++) { const ay = py + 14 + k * 20; poly(c, [[px + 14, ay - d * 6], [px + 24, ay + d * 6], [px + 34, ay - d * 6]], 'rgba(255,255,255,0.85)'); } }
      // kleine Boden-Details je Welt (Steinchen, Muscheln, Funkeln)
      if (ch === '.' && rnd() < 0.18) { const dx = px + 6 + rnd() * 36, dy = py + 6 + rnd() * 36;
        if (th.deep) { circle(c, dx, dy, 3, rnd() < 0.5 ? '#f5b8c8' : '#fff4dc', 'rgba(0,0,0,0.2)', 1); }
        else if (th.wall === 'ice') { star(c, dx, dy, 3, 1.2, 'rgba(255,255,255,0.9)'); }
        else if (th.space) { circle(c, dx, dy, 2.5, 'rgba(0,0,0,0.25)'); circle(c, dx - 0.8, dy - 0.8, 1.2, 'rgba(255,255,255,0.15)'); }
        else if (th.wall !== 'tree') { circle(c, dx, dy, 2.5, 'rgba(0,0,0,0.18)'); }
        else { circle(c, dx, dy, 2.2, 'rgba(120,100,70,0.45)'); } }
      if (ch === '<' || ch === '>') { c.fillStyle = th.deep ? '#5fb8e8' : '#3a3f48'; c.fillRect(px, py, TILE, TILE); c.fillStyle = '#ffd23f'; const d = ch === '>' ? 1 : -1; for (let k = 0; k < 2; k++) { const ax = px + 14 + k * 20; poly(c, [[ax - d * 6, py + 14], [ax + d * 6, py + 24], [ax - d * 6, py + 34]], '#ffd23f'); } c.fillStyle = '#222'; c.fillRect(px, py, TILE, 3); c.fillRect(px, py + TILE - 3, TILE, 3); }
      if (ch === ';') { c.fillStyle = '#c99a58'; c.fillRect(px, py, TILE, TILE); c.strokeStyle = 'rgba(120,80,30,0.55)'; c.lineWidth = 2; c.beginPath(); for (let k = 0; k < 28; k++) { const a = k * 0.45, r = 2 + k * 0.7; c.lineTo(px + 24 + Math.cos(a) * r, py + 24 + Math.sin(a) * r * 0.8); } c.stroke(); }
      if (ch === 'i') { c.fillStyle = (x + y) % 2 ? '#a8dcff' : '#a2d7fc'; c.fillRect(px, py, TILE, TILE); const r = rnd();
        if (r < 0.22) { c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 1.5; c.beginPath(); const sx = px + 6 + rnd() * 20, sy = py + 8 + rnd() * 24; c.moveTo(sx, sy); c.quadraticCurveTo(sx + 10, sy - 6, sx + 20 + rnd() * 6, sy + 2); c.stroke(); }
        else if (r < 0.34) { c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.moveTo(px + 8, py + 40); c.lineTo(px + 18, py + 40); c.lineTo(px + 40, py + 8); c.lineTo(px + 30, py + 8); c.closePath(); c.fill(); }
        else if (r < 0.42) { c.strokeStyle = 'rgba(80,140,200,0.3)'; c.lineWidth = 1; c.beginPath(); const cx = px + 14 + rnd() * 20, cy = py + 14 + rnd() * 20; for (let k = 0; k < 3; k++) { const a = rnd() * 6.28; c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * 12, cy + Math.sin(a) * 12); } c.stroke(); } }
      if (ch === ',') { c.fillStyle = th.path; c.fillRect(px, py, TILE, TILE);
        if (th.wall === 'ice') { for (let k = 0; k < 2; k++) { const fx = px + 10 + k * 24 + rnd() * 4, fy = py + 16 + (k % 2) * 14; c.fillStyle = 'rgba(110,150,200,0.22)'; c.beginPath(); c.ellipse(fx, fy, 4, 6, 0.3, 0, Math.PI * 2); c.fill(); } }
        else circle(c, px + 12 + rnd() * 24, py + 12 + rnd() * 24, 3, 'rgba(120,90,40,0.35)'); }
      if (ch === '^') for (let i = 0; i < 3; i++) { const fx = px + 8 + rnd() * 32, fy = py + 8 + rnd() * 32; circle(c, fx, fy, 4, ['#ff6fa8', '#ffe14d', '#fff'][i]); circle(c, fx, fy, 1.5, '#f90'); }
      if ((ch === '.' || ch === '1' || ch === '2') && rnd() < 0.25 && th.wall === 'tree') { c.strokeStyle = 'rgba(0,80,0,0.35)'; c.lineWidth = 2; const gx = px + rnd() * 40, gy = py + 10 + rnd() * 30; c.beginPath(); c.moveTo(gx, gy); c.lineTo(gx - 3, gy - 7); c.moveTo(gx + 4, gy); c.lineTo(gx + 5, gy - 8); c.stroke(); }
      if (ch === '@') floorFill(x, y, px, py);
      if (ch === '~' && th.sky) { const g = c.createLinearGradient(0, py, 0, py + TILE); g.addColorStop(0, '#9fd8ff'); g.addColorStop(1, '#7cc4ff'); c.fillStyle = g; c.fillRect(px, py, TILE, TILE); if (rnd() < 0.3) { const cx = px + rnd() * 30 + 9, cy = py + rnd() * 30 + 9; circle(c, cx, cy, 6, 'rgba(255,255,255,0.55)'); circle(c, cx + 7, cy + 2, 5, 'rgba(255,255,255,0.55)'); } }
      else if (ch === '~' && th.space) { c.fillStyle = '#05060f'; c.fillRect(px, py, TILE, TILE); for (let i = 0; i < 3; i++) circle(c, px + rnd() * 48, py + rnd() * 48, rnd() * 1.6 + 0.4, ['#fff', '#9cf', '#ffd'][i]); }
      else if (ch === '~' && th.lava) { c.fillStyle = '#e84a10'; c.fillRect(px, py, TILE, TILE); for (let i = 0; i < 3; i++) circle(c, px + 8 + rnd() * 32, py + 8 + rnd() * 32, 4 + rnd() * 5, ['#ffb02e', '#ffd23f', '#ff7a1a'][i]); }
      else if (ch === '~' && th.deep) { c.fillStyle = '#0b3d72'; c.fillRect(px, py, TILE, TILE); c.fillStyle = 'rgba(80,160,230,0.25)'; c.fillRect(px, py, TILE, 6); }
      else if (ch === '~') { c.fillStyle = th.water; c.fillRect(px, py, TILE, TILE); c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 2; c.beginPath(); c.moveTo(px + 8, py + 18); c.quadraticCurveTo(px + 16, py + 12, px + 24, py + 18); c.moveTo(px + 22, py + 34); c.quadraticCurveTo(px + 30, py + 28, px + 38, py + 34); c.stroke(); }
    }
    // weiche Licht- und Schattenflecken auf dem Boden (wirkt natürlicher als reines Schachbrett)
    {
      const plain = (ch) => !'~{}<>;i#'.includes(ch);
      c.save(); c.beginPath();
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (plain(grid[y][x])) c.rect(x * TILE, y * TILE, TILE, TILE);
      c.clip();
      const n = Math.ceil(W * H / 5);
      for (let i = 0; i < n; i++) {
        const bx = rnd() * W * TILE, by = rnd() * H * TILE, r = 50 + rnd() * 90, light = rnd() < 0.5;
        const g = c.createRadialGradient(bx, by, 0, bx, by, r);
        g.addColorStop(0, light ? (th.space || th.deep ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,230,0.09)') : 'rgba(0,0,0,0.07)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = g; c.fillRect(bx - r, by - r, r * 2, r * 2);
      }
      c.restore();
    }
    // Roboter-Burg: Metallplatten mit Fugen, Nieten und ab und zu Lüftungsgittern
    if (th.wall === 'metal') for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const ch = grid[y][x]; if (!(ch === '.' || ch === '1' || ch === '2' || ch === ',')) continue; const px = x * TILE, py = y * TILE;
      c.fillStyle = 'rgba(0,0,0,0.16)'; c.fillRect(px, py + TILE - 2, TILE, 2); c.fillRect(px + TILE - 2, py, 2, TILE);
      c.fillStyle = 'rgba(255,255,255,0.06)'; c.fillRect(px, py, TILE, 2); c.fillRect(px, py, 2, TILE);
      for (const [a, b2] of [[6, 6], [42, 6], [6, 42], [42, 42]]) { circle(c, px + a, py + b2, 1.8, 'rgba(0,0,0,0.25)'); circle(c, px + a - 0.5, py + b2 - 0.5, 1, 'rgba(255,255,255,0.18)'); }
      const r = rnd(); if (ch === '.' && r < 0.06) { rrect(c, px + 10, py + 12, 28, 24, 3, 'rgba(0,0,0,0.22)'); c.fillStyle = 'rgba(0,0,0,0.35)'; for (let k = 0; k < 4; k++) c.fillRect(px + 13, py + 15 + k * 5.5, 22, 2.5); }
      else if (ch === '.' && r < 0.1) { c.strokeStyle = 'rgba(0,0,0,0.18)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(px + 24, py + 2); c.lineTo(px + 24, py + 46); c.stroke(); }
    }
    // Strand und Wüste: feine Sandrippel, am Strand dazu Muscheln und Seesterne
    if (th.wall === 'cactus' || th.wall === 'palisade') for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (grid[y][x] !== '.') continue; const r = rnd(); if (r > 0.3) continue; const px = x * TILE, py = y * TILE;
      if (r < 0.24) { c.strokeStyle = 'rgba(150,100,40,0.16)'; c.lineWidth = 2; const ox = px + 4 + rnd() * 10, oy = py + 10 + rnd() * 16; for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(ox, oy + k * 7); c.quadraticCurveTo(ox + 10, oy + k * 7 - 4, ox + 20, oy + k * 7); c.quadraticCurveTo(ox + 28, oy + k * 7 + 3, ox + 34, oy + k * 7); c.stroke(); } }
      else if (th.wall === 'palisade') { const sx = px + 10 + rnd() * 28, sy = py + 10 + rnd() * 28; if (r < 0.27) star(c, sx, sy, 6, 2.6, '#ff8a5a', 'rgba(150,60,20,0.5)'); else { c.fillStyle = '#fff1dc'; c.beginPath(); c.moveTo(sx - 5, sy + 3); c.quadraticCurveTo(sx, sy - 8, sx + 5, sy + 3); c.closePath(); c.fill(); c.strokeStyle = 'rgba(180,120,80,0.6)'; c.lineWidth = 1; c.stroke(); } }
    }
    // Wolken-Insel: flauschige Wolkenbäusche im Boden; Tempel: Steinplatten mit feinen Rissen
    if (th.wall === 'cloud') for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (grid[y][x] !== '.' || rnd() > 0.35) continue; const px = x * TILE + 8 + rnd() * 24, py = y * TILE + 14 + rnd() * 20;
      for (let k = 0; k < 3; k++) circle(c, px + k * 9, py - (k === 1 ? 4 : 0), 8 - Math.abs(k - 1) * 2, 'rgba(170,190,235,0.16)');
      for (let k = 0; k < 3; k++) circle(c, px + k * 9 - 1, py - 2 - (k === 1 ? 4 : 0), 6 - Math.abs(k - 1) * 2, 'rgba(255,255,255,0.8)');
    }
    if (th.wall === 'temple') for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const ch = grid[y][x]; if (!(ch === '.' || ch === '1' || ch === '2')) continue; const px = x * TILE, py = y * TILE;
      c.fillStyle = 'rgba(110,80,40,0.14)'; c.fillRect(px, py + TILE - 2, TILE, 2); c.fillRect(px + TILE - 2, py, 2, TILE);
      c.fillStyle = 'rgba(255,245,210,0.18)'; c.fillRect(px, py, TILE, 2); c.fillRect(px, py, 2, TILE);
      const r = rnd(); if (r < 0.18) { c.strokeStyle = 'rgba(100,75,40,0.3)'; c.lineWidth = 1.3; c.beginPath(); let cx = px + 6 + rnd() * 20, cy = py + 4 + rnd() * 10; c.moveTo(cx, cy); for (let k = 0; k < 4; k++) { cx += 3 + rnd() * 7; cy += 4 + rnd() * 6; c.lineTo(cx, cy); } c.stroke(); }
      else if (r < 0.26) { for (let k = 0; k < 2; k++) circle(c, px + 6 + rnd() * 36, py + 40 + rnd() * 5, 3 + rnd() * 2, 'rgba(80,140,60,0.45)'); }
    }
    // Vulkan: dunkle Risse mit leichtem Glühen und Ascheflecken; Weltall: Mondkrater im Boden
    if (th.lava) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (grid[y][x] !== '.') continue; const r = rnd(); const px = x * TILE, py = y * TILE;
      if (r < 0.08) { const pts = []; let cx = px + 4 + rnd() * 12, cy = py + 8 + rnd() * 30; for (let k = 0; k < 5; k++) { pts.push([cx, cy]); cx += 6 + rnd() * 5; cy += (rnd() - 0.5) * 12; }
        c.lineCap = 'round'; c.lineJoin = 'round'; for (const [w, col] of [[5, 'rgba(255,110,30,0.12)'], [2, 'rgba(25,12,6,0.55)'], [0.8, 'rgba(255,140,60,0.5)']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); pts.forEach(([a, b2], i) => i ? c.lineTo(a, b2) : c.moveTo(a, b2)); c.stroke(); } c.lineCap = 'butt'; c.lineJoin = 'miter'; }
      else if (r < 0.18) { const ax = px + 10 + rnd() * 28, ay = py + 10 + rnd() * 28; c.fillStyle = 'rgba(30,22,18,0.22)'; c.beginPath(); c.ellipse(ax, ay, 10 + rnd() * 6, 6 + rnd() * 3, rnd() * 3, 0, Math.PI * 2); c.fill(); }
    }
    if (th.space) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (grid[y][x] !== '.' || rnd() > 0.09) continue; const cx = x * TILE + 12 + rnd() * 24, cy = y * TILE + 12 + rnd() * 24, cr = 5 + rnd() * 7;
      circle(c, cx, cy, cr + 1.5, 'rgba(255,255,255,0.07)'); circle(c, cx, cy, cr, 'rgba(0,0,0,0.22)'); c.fillStyle = 'rgba(0,0,0,0.18)'; c.beginPath(); c.arc(cx, cy, cr, Math.PI * 0.8, Math.PI * 1.8); c.fill(); circle(c, cx + cr * 0.25, cy + cr * 0.25, cr * 0.45, 'rgba(255,255,255,0.05)');
    }
    // Wald-Teich: Seerosenblätter, manche mit Blüte
    if (th.wall === 'tree') for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      if (grid[y][x] !== '~' || rnd() > 0.16) continue; const lx = x * TILE + 12 + rnd() * 24, ly = y * TILE + 12 + rnd() * 24, r = 9 + rnd() * 4, a0 = rnd() * 6.28;
      c.fillStyle = 'rgba(0,40,80,0.25)'; c.beginPath(); c.ellipse(lx + 2, ly + 3, r, r * 0.8, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#4cae3c'; c.beginPath(); c.moveTo(lx, ly); c.ellipse(lx, ly, r, r * 0.8, 0, a0 + 0.45, a0 + Math.PI * 2 - 0.05); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(30,90,30,0.6)'; c.lineWidth = 1; c.beginPath(); c.moveTo(lx, ly); c.lineTo(lx + Math.cos(a0 + 3) * r * 0.8, ly + Math.sin(a0 + 3) * r * 0.6); c.stroke();
      if (rnd() < 0.35) { for (let k = 0; k < 5; k++) { const a = k * 1.256; c.fillStyle = '#ff9ec8'; c.beginPath(); c.ellipse(lx + Math.cos(a) * 3.5, ly - 2 + Math.sin(a) * 3, 3.2, 2, a, 0, Math.PI * 2); c.fill(); } circle(c, lx, ly - 2, 2, '#ffe14d'); }
    }
    // Lava: dunkle Krusten-Schollen in der Lava und ein glühender Felsrand am Ufer
    if (th.lava) { const isL = (a, b2) => a >= 0 && b2 >= 0 && a < W && b2 < H && grid[b2][a] === '~';
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (!isL(x, y)) continue; const px = x * TILE, py = y * TILE;
        if (rnd() < 0.3) { const cx = px + 10 + rnd() * 28, cy = py + 10 + rnd() * 28, r = 5 + rnd() * 6; c.fillStyle = 'rgba(120,30,5,0.55)'; c.beginPath(); for (let k = 0; k < 6; k++) { const a = k * 1.047 + rnd() * 0.4, rr = r * (0.7 + rnd() * 0.5); c.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.8); } c.closePath(); c.fill(); c.strokeStyle = 'rgba(255,230,120,0.6)'; c.lineWidth = 1.2; c.stroke(); }
        for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) { if (isL(x + dx, y + dy) || x + dx < 0 || y + dy < 0 || x + dx >= W || y + dy >= H) continue;
          const ex = dx === 1 ? px + TILE - 5 : px, ey = dy === 1 ? py + TILE - 5 : py, ew = dx ? 5 : TILE, eh = dy ? 5 : TILE;
          c.fillStyle = '#3a2418'; c.fillRect(ex, ey, ew, eh); c.fillStyle = 'rgba(255,200,80,0.8)'; if (dx) c.fillRect(dx === 1 ? ex - 2 : ex + 5, ey, 2, eh); else c.fillRect(ex, dy === 1 ? ey - 2 : ey + 5, ew, 2);
          for (let k = 0; k < 3; k++) circle(c, ex + (dx ? 2.5 : 6 + k * 16 + rnd() * 6), ey + (dy ? 2.5 : 6 + k * 16 + rnd() * 6), 3 + rnd() * 2, '#4a3022'); } } }
    // Boss-Level: großer Kampfring auf dem Boden (wirkt wie eine Arena)
    if (level.boss) { const cx = W * TILE / 2, cy = H * TILE / 2, R = Math.min(W, H) * TILE * 0.36;
      c.save(); c.beginPath(); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!'#~R'.includes(grid[y][x])) c.rect(x * TILE, y * TILE, TILE, TILE); c.clip();
      const light = th.wall === 'ice' || th.wall === 'cloud' || th.wall === 'coral';
      c.strokeStyle = light ? 'rgba(60,90,140,0.16)' : 'rgba(255,255,255,0.10)'; c.lineWidth = 10; c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.stroke();
      c.lineWidth = 3; c.setLineDash([18, 14]); c.beginPath(); c.arc(cx, cy, R - 22, 0, Math.PI * 2); c.stroke(); c.setLineDash([]);
      c.fillStyle = light ? 'rgba(60,90,140,0.10)' : 'rgba(255,255,255,0.07)'; star(c, cx, cy, R * 0.32, R * 0.14, c.fillStyle);
      c.restore(); }
    // Fußball-Level: gemähte Rasenstreifen und Kreidelinien wie auf einem Sportplatz
    if (level.goal === 'ball') { c.save(); c.beginPath(); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!'#~R'.includes(grid[y][x])) c.rect(x * TILE, y * TILE, TILE, TILE); c.clip();
            const cx = W * TILE / 2, cy = H * TILE / 2; c.strokeStyle = 'rgba(255,255,255,0.45)'; c.lineWidth = 4; c.beginPath(); c.arc(cx, cy, 96, 0, Math.PI * 2); c.stroke();
      let gx = 0, gy = 0, gn = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (grid[y][x] === 'g') { gx += x; gy += y; gn++; }
      const vert = gn && Math.abs(gy / gn - H / 2) / H > Math.abs(gx / gn - W / 2) / W; // Tor oben/unten: Mittellinie waagrecht
      c.fillStyle = th.space ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.08)'; if (vert) { for (let y = 0; y < H; y += 4) c.fillRect(0, y * TILE, W * TILE, TILE * 2); } else { for (let x = 0; x < W; x += 4) c.fillRect(x * TILE, 0, TILE * 2, H * TILE); }
      c.beginPath(); if (vert) { c.moveTo(TILE, cy); c.lineTo(W * TILE - TILE, cy); } else { c.moveTo(cx, TILE); c.lineTo(cx, H * TILE - TILE); } c.stroke(); circle(c, cx, cy, 6, 'rgba(255,255,255,0.6)'); c.restore(); }
    // Eis-Welt: weiche Schneewehen (helle Kuppe, bläulicher Schatten darunter)
    if (th.wall === 'ice') for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (grid[y][x] !== '.' || rnd() > 0.22) continue; const px = x * TILE + rnd() * 20, py = y * TILE + 14 + rnd() * 22, w = 26 + rnd() * 22;
      c.fillStyle = 'rgba(120,160,210,0.22)'; c.beginPath(); c.moveTo(px, py); c.quadraticCurveTo(px + w * 0.5, py - 9, px + w, py); c.quadraticCurveTo(px + w * 0.5, py + 5, px, py); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.85)'; c.beginPath(); c.moveTo(px + 2, py - 1); c.quadraticCurveTo(px + w * 0.5, py - 11, px + w - 2, py - 1); c.quadraticCurveTo(px + w * 0.5, py - 5, px + 2, py - 1); c.fill();
    }
    // Wände in zweitem Durchgang (damit sie überlappen dürfen)
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const ch = grid[y][x], px = x * TILE, py = y * TILE;
      if (ch === '#') {
        if (th.wall === 'tree') {
          c.fillStyle = '#2d6a2a'; c.fillRect(px, py, TILE, TILE);
          circle(c, px + 24, py + 22, 24, '#2f8a34'); circle(c, px + 14 + rnd() * 6, py + 16, 12, '#3fa344'); circle(c, px + 30, py + 12 + rnd() * 6, 9, '#4fb854');
        } else if (th.wall === 'ice') { rrect(c, px, py, TILE, TILE, 6, '#7fb0dc'); rrect(c, px + 3, py + 3, TILE - 6, TILE - 10, 6, '#b8dcff'); poly(c, [[px + 8, py + 8], [px + 20, py + 8], [px + 10, py + 22]], 'rgba(255,255,255,0.7)'); }
        else if (th.wall === 'temple') { rrect(c, px, py, TILE, TILE, 2, '#6e5a3a'); const o = (y % 2) * 12; for (let k = 0; k < 2; k++) { c.fillStyle = '#a28a60'; c.fillRect(px + 2, py + 2 + k * 23, TILE - 4, 21); c.fillStyle = '#bba579'; c.fillRect(px + 2, py + 2 + k * 23, TILE - 4, 4); c.fillStyle = '#86704c'; c.fillRect(px + 2, py + 19 + k * 23, TILE - 4, 4); }
          if (y + 1 < H && grid[y + 1][x] !== '#') { c.fillStyle = '#5e4c30'; c.fillRect(px, py + TILE - 7, TILE, 7); c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(px, py + TILE, TILE, 6); } c.strokeStyle = '#6a5838'; c.lineWidth = 2; for (let k = 0; k < 2; k++) { c.beginPath(); c.moveTo(px + 16 + o, py + 2 + k * 23); c.lineTo(px + 16 + o, py + 23 + k * 23); c.stroke(); } if (rnd() < 0.35) { for (let k = 0; k < 3; k++) circle(c, px + 6 + rnd() * 36, py + 4 + rnd() * 14, 4 + rnd() * 4, rnd() < 0.5 ? '#4f8a3a' : '#5ea044'); } if (rnd() < 0.12) { circle(c, px + 24, py + 26, 8, null, '#6a5838', 2); circle(c, px + 24, py + 26, 2.5, '#6a5838'); } }
        else if (th.wall === 'cactus') { rrect(c, px, py, TILE, TILE, 6, '#c08850'); c.fillStyle = '#d49a5e'; c.fillRect(px + 2, py + 4, TILE - 4, 10); c.fillStyle = '#a87240'; c.fillRect(px + 2, py + 26, TILE - 4, 6); if (rnd() < 0.4) { const kx = px + 14 + rnd() * 20; rrect(c, kx - 5, py + 4, 10, 32, 5, '#3f9a4a', '#2a6a30', 1.5); rrect(c, kx - 14, py + 12, 7, 14, 3, '#3f9a4a', '#2a6a30', 1.5); rrect(c, kx + 7, py + 8, 7, 12, 3, '#3f9a4a', '#2a6a30', 1.5); if (rnd() < 0.5) circle(c, kx, py + 4, 3.5, '#ff6fa8'); } }
        else if (th.wall === 'palisade') { c.fillStyle = '#3c6a2a'; c.fillRect(px, py, TILE, TILE); for (let k = 0; k < 3; k++) { const lx = px + 2 + k * 15, lh = 4 + rnd() * 6; rrect(c, lx, py + lh, 14, TILE - lh, 3, k % 2 ? '#8b5a2b' : '#9a6834', '#4a2a10', 1.5); poly(c, [[lx, py + lh + 2], [lx + 7, py + lh - 6], [lx + 14, py + lh + 2]], '#a8783e', '#4a2a10'); } c.fillStyle = '#5a3412'; c.fillRect(px, py + 30, TILE, 5); if (rnd() < 0.25) { for (let k = 0; k < 3; k++) { c.save(); c.translate(px + 24, py + 10); c.rotate(-1 + k); c.fillStyle = '#3fa344'; c.beginPath(); c.ellipse(12, 0, 14, 4, 0, 0, Math.PI * 2); c.fill(); c.restore(); } } }
        else if (th.wall === 'cloud') { rrect(c, px, py, TILE, TILE, 10, '#c9d4f0'); for (let i = 0; i < 4; i++) circle(c, px + 10 + rnd() * 28, py + 10 + rnd() * 24, 11 + rnd() * 6, i % 2 ? '#ffffff' : '#eef3ff'); circle(c, px + 14, py + 14, 5, 'rgba(255,255,255,0.9)'); }
        else if (th.wall === 'coral') { rrect(c, px, py, TILE, TILE, 8, '#4a6a8a'); c.fillStyle = 'rgba(160,200,230,0.25)'; c.fillRect(px + 4, py + 2, TILE - 8, 4); for (let i = 0; i < 2; i++) circle(c, px + 8 + rnd() * 32, py + 12 + rnd() * 26, 3 + rnd() * 4, 'rgba(30,50,75,0.35)'); const cols = ['#ff7a9a', '#ffb02e', '#b06bff', '#ff5a5a']; for (let i = 0; i < 3; i++) { const cx = px + 8 + rnd() * 32, cy = py + 10 + rnd() * 28; c.fillStyle = cols[Math.floor(rnd() * 4)]; for (let k = 0; k < 4; k++) { c.beginPath(); c.ellipse(cx + (k - 1.5) * 4, cy - k % 2 * 4, 4, 9, (k - 1.5) * 0.4, 0, Math.PI * 2); c.fill(); } } }
        else if (th.wall === 'space') { rrect(c, px, py, TILE, TILE, 4, '#2a2340'); rrect(c, px + 4, py + 4, TILE - 8, TILE - 8, 6, '#4a3f72'); c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(px + 8, py + 8, TILE - 16, 6); circle(c, px + 24, py + 30, 4, rnd() < 0.5 ? '#5ff' : '#f5c'); }
        else if (th.wall === 'volcano') {
          // Lava-Fels: dunkler Block mit hellerer Oberkante, Gesteinsbrocken und glühenden Rissen
          rrect(c, px, py, TILE, TILE, 6, '#2e211c'); rrect(c, px + 2, py + 2, TILE - 4, TILE - 12, 6, '#45322a'); c.fillStyle = 'rgba(255,190,140,0.10)'; c.fillRect(px + 4, py + 3, TILE - 8, 5);
          if (rnd() < 0.5) { const tx = px + 16 + rnd() * 14; poly(c, [[px + 5, py + 40], [tx, py + 8], [px + 42, py + 40]], '#55402f', 'rgba(0,0,0,0.35)', 1.5); poly(c, [[tx, py + 8], [tx + 5, py + 16], [tx - 3, py + 18]], 'rgba(255,220,180,0.18)'); }
          else for (let k = 0; k < 2 + (rnd() < 0.5); k++) { const bx = px + 10 + rnd() * 28, by2 = py + 14 + rnd() * 20, r = 7 + rnd() * 6; c.fillStyle = '#55402f'; c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(bx, by2, r, r * 0.8, 0, 0, Math.PI * 2); c.fill(); c.stroke(); circle(c, bx - r * 0.35, by2 - r * 0.35, r * 0.3, 'rgba(255,220,180,0.16)'); }
          if (rnd() < 0.5) { const x0 = px + 8 + rnd() * 6, y0 = py + 26 + rnd() * 8, pts = [[x0, y0], [x0 + 10, y0 - 8 + rnd() * 6], [x0 + 18, y0 + 4], [x0 + 28, y0 - 4]];
            c.lineCap = 'round'; c.lineJoin = 'round'; for (const [w, col] of [[7, 'rgba(255,90,20,0.25)'], [3.5, '#ff7a1a'], [1.3, '#ffe066']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); } c.lineCap = 'butt'; c.lineJoin = 'miter'; } }
        else { rrect(c, px, py, TILE, TILE, 3, '#2a2f38'); rrect(c, px + 4, py + 4, TILE - 8, TILE - 8, 3, '#353b46'); for (const [a, b2] of [[8, 8], [40, 8], [8, 40], [40, 40]]) circle(c, px + a, py + b2, 2.5, '#59606d'); if (rnd() < 0.15) { c.fillStyle = '#ffd23f'; for (let i = 0; i < 4; i++) poly(c, [[px + 4 + i * 10, py + 20], [px + 9 + i * 10, py + 20], [px + 4 + i * 10, py + 28], [px - 1 + i * 10, py + 28]], i % 2 ? '#222' : '#ffd23f'); } }
      }
      if (ch === 'R') { rrect(c, px + 2, py + 4, TILE - 4, TILE - 6, 12, th.rock, 'rgba(0,0,0,0.4)'); circle(c, px + 16, py + 16, 6, 'rgba(255,255,255,0.18)'); }
    }
    // Metall: Mauern bekommen eine helle Oberkante und eine dunkle Vorderseite (wirken höher)
    if (th.wall === 'cactus' || th.wall === 'space' || th.wall === 'coral') for (let y = 0; y < H - 1; y++) for (let x = 0; x < W; x++) {
      if (grid[y][x] !== '#' || grid[y + 1][x] === '#') continue; const px = x * TILE, py = y * TILE, sp = th.wall === 'space';
      c.fillStyle = sp ? '#17122a' : th.wall === 'coral' ? '#2c4862' : '#8a5a30'; c.fillRect(px + 1, py + TILE - 7, TILE - 2, 7); c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(px, py + TILE, TILE, 6);
    }
    if (th.wall === 'metal') for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (grid[y][x] !== '#') continue; const px = x * TILE, py = y * TILE;
      if (y > 0 && grid[y - 1][x] !== '#') { c.fillStyle = 'rgba(190,205,225,0.35)'; c.fillRect(px + 1, py, TILE - 2, 2); }
      if (y + 1 < H && grid[y + 1][x] !== '#') { c.fillStyle = '#1b1f26'; c.fillRect(px, py + TILE - 8, TILE, 8); c.fillStyle = 'rgba(120,135,155,0.35)'; c.fillRect(px, py + TILE - 8, TILE, 1.5); c.fillStyle = 'rgba(0,0,0,0.2)'; c.fillRect(px, py + TILE, TILE, 6); }
    }
    // Eis-Welt: Schneehauben auf den Eisblöcken
    if (th.wall === 'ice') for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (grid[y][x] !== '#' || (y > 0 && grid[y - 1][x] === '#')) continue; const px = x * TILE, py = y * TILE;
      c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(px + 1, py + 9); for (let k = 0; k <= 4; k++) c.quadraticCurveTo(px + k * 12 - 6, py - 3 - rnd() * 3, px + k * 12, py + 2); c.lineTo(px + TILE - 1, py + 9);
      for (let k = 4; k >= 0; k--) c.quadraticCurveTo(px + k * 12 + 6, py + 12 + rnd() * 4, px + k * 12, py + 9); c.closePath(); c.fill();
      c.fillStyle = 'rgba(160,200,240,0.5)'; c.fillRect(px + 4, py + 9, TILE - 8, 2);
    }
    // Wald: Baumkronen quellen etwas über den Rand, damit der Waldrand nicht so eckig wirkt
    if (th.wall === 'tree') for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (grid[y][x] !== '#') continue; const px = x * TILE, py = y * TILE, free = (a, b2) => a >= 0 && b2 >= 0 && a < W && b2 < H && grid[b2][a] !== '#' && grid[b2][a] !== '~';
      if (free(x, y + 1)) for (let k = 0; k < 2; k++) { const bx = px + 12 + k * 24 + (rnd() - 0.5) * 6, r = 10 + rnd() * 3; circle(c, bx, py + TILE + 1, r, 'rgba(0,0,0,0.16)'); circle(c, bx, py + TILE - 3, r, '#2f8a34'); circle(c, bx - 3, py + TILE - 6, r * 0.5, '#3fa344'); }
      if (free(x + 1, y)) { const by = py + 14 + rnd() * 20, r = 9 + rnd() * 3; circle(c, px + TILE - 2, by, r, '#2f8a34'); circle(c, px + TILE - 4, by - 3, r * 0.5, '#3fa344'); }
      if (free(x - 1, y)) { const by = py + 14 + rnd() * 20, r = 9 + rnd() * 3; circle(c, px + 2, by, r, '#2f8a34'); circle(c, px, by - 3, r * 0.5, '#3fa344'); }
    }
    // Tempel: Ranken hängen über die Mauerkante
    if (th.wall === 'temple') for (let y = 0; y < H - 1; y++) for (let x = 0; x < W; x++) {
      if (grid[y][x] !== '#' || grid[y + 1][x] === '#' || rnd() > 0.3) continue; const vx = x * TILE + 8 + rnd() * 32, vy = y * TILE + 30, len = 18 + rnd() * 16;
      c.strokeStyle = '#3f7a2e'; c.lineWidth = 2; c.beginPath(); c.moveTo(vx, vy); for (let k = 1; k <= 6; k++) c.lineTo(vx + Math.sin(k * 1.3) * 3, vy + len * k / 6); c.stroke();
      for (let k = 1; k <= 5; k++) { const lx = vx + Math.sin(k * 1.3) * 3, ly = vy + len * k / 6, sd = k % 2 ? 1 : -1; c.fillStyle = k % 2 ? '#5ea044' : '#4f8a3a'; c.beginPath(); c.ellipse(lx + sd * 4, ly, 4, 2.2, sd * 0.5, 0, Math.PI * 2); c.fill(); }
    }
    // Eis: Eiszapfen hängen unten an den Eisblöcken
    if (th.wall === 'ice') for (let y = 0; y < H - 1; y++) for (let x = 0; x < W; x++) {
      if (grid[y][x] !== '#' || grid[y + 1][x] === '#' || rnd() > 0.5) continue; const py = y * TILE + TILE - 3;
      for (let k = 0; k < 3; k++) { if (rnd() < 0.3) continue; const ix = x * TILE + 8 + k * 14 + rnd() * 6, len = 11 + rnd() * 10; poly(c, [[ix - 5, py], [ix + 5, py], [ix, py + len]], 'rgba(220,240,255,0.95)', 'rgba(110,160,210,0.7)', 1); c.fillStyle = 'rgba(255,255,255,0.9)'; c.fillRect(ix - 1.5, py + 1, 1.2, len * 0.5); }
    }
    // Wald: kleine Pilze im Gras
    if (th.wall === 'tree') for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (grid[y][x] !== '.' || rnd() > 0.035) continue; const mx = x * TILE + 10 + rnd() * 28, my = y * TILE + 14 + rnd() * 26, red = rnd() < 0.5;
      for (let k = 0; k < (rnd() < 0.5 ? 1 : 2); k++) { const ox = mx + k * 13, oy = my + k * 4, sc = 1.6 - k * 0.5; c.fillStyle = 'rgba(0,0,0,0.18)'; c.beginPath(); c.ellipse(ox, oy + 6 * sc, 6 * sc, 2 * sc, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#f6ecd8'; c.fillRect(ox - 2 * sc, oy - 1, 4 * sc, 7 * sc); c.fillStyle = red ? '#e8433a' : '#c98a3e'; c.beginPath(); c.ellipse(ox, oy - 1, 7 * sc, 5 * sc, 0, Math.PI, 0); c.closePath(); c.fill();
        if (red) { circle(c, ox - 2.5 * sc, oy - 3.5 * sc, 1.3 * sc, '#fff'); circle(c, ox + 2.5 * sc, oy - 2.5 * sc, 1.1 * sc, '#fff'); } }
    }
    // weiche Schatten unter und neben Wänden (wirkt plastischer)
    const isWall = (x, y) => x >= 0 && y >= 0 && x < W && y < H && (grid[y][x] === '#');
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (isWall(x, y)) continue; const px = x * TILE, py = y * TILE;
      if (isWall(x, y - 1)) { const g = c.createLinearGradient(0, py, 0, py + 16); g.addColorStop(0, 'rgba(0,0,0,0.28)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(px, py, TILE, 16); }
      if (isWall(x - 1, y)) { const g = c.createLinearGradient(px, 0, px + 10, 0); g.addColorStop(0, 'rgba(0,0,0,0.18)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(px, py, 10, TILE); }
    }
    // Weltall: ein Ringplanet und ein kleiner Mond schweben im All
    if (th.space) {
      let sx = 0, sy = 0, n = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (grid[y][x] === '~') { sx += x; sy += y; n++; }
      if (n >= 6) {
        c.save(); c.beginPath(); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (grid[y][x] === '~') c.rect(x * TILE, y * TILE, TILE, TILE); c.clip();
        // Platz suchen: freies All rundherum (5x3 Kacheln), möglichst nah an der Mitte
        const cx0 = sx / n, cy0 = sy / n; let bx = cx0, by = cy0, bd = 1e9;
        for (let y = 1; y < H - 1; y++) for (let x = 2; x < W - 2; x++) { let ok = true; for (let dy = -1; dy <= 1 && ok; dy++) for (let dx = -2; dx <= 2; dx++) if (grid[y + dy][x + dx] !== '~') { ok = false; break; } if (ok) { const d = (x - cx0) ** 2 + (y - cy0) ** 2; if (d < bd) { bd = d; bx = x; by = y; } } }
        const px = (bx + 0.5) * TILE, py = (by + 0.5) * TILE, R = 46;
        const g = c.createRadialGradient(px - 14, py - 14, 4, px, py, R); g.addColorStop(0, '#ffb36b'); g.addColorStop(1, '#b0503a'); c.fillStyle = g; c.beginPath(); c.arc(px, py, R, 0, Math.PI * 2); c.fill();
        c.strokeStyle = 'rgba(255,220,170,0.35)'; c.lineWidth = 5; for (const dy of [-14, 4, 20]) { c.beginPath(); c.ellipse(px, py + dy, R * 0.95 * Math.sqrt(1 - (dy / R) ** 2), 3, 0, 0, Math.PI * 2); c.stroke(); }
        c.strokeStyle = 'rgba(230,210,255,0.8)'; c.lineWidth = 4; c.beginPath(); c.ellipse(px, py, R * 1.7, R * 0.42, -0.25, 0, Math.PI * 2); c.stroke();
        circle(c, px + R * 1.9, py - R * 1.2, 11, '#d8d8e8'); circle(c, px + R * 1.9 + 3, py - R * 1.2 - 2, 3, '#b0b0c4');
        c.restore();
      }
    }
    // Ufer: nasser Sand und weißer Schaum, wo Wasser an Land stößt
    if (!th.sky && !th.space && !th.lava) {
      const wet = (x, y) => x >= 0 && y >= 0 && x < W && y < H && grid[y][x] === '~';
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        if (!wet(x, y)) continue; const px = x * TILE, py = y * TILE;
        for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
          const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; const nc = grid[ny][nx]; if (nc === '~' || nc === '#' || nc === 'R') continue;
          const lx = px + dx * TILE, ly = py + dy * TILE;
          // nasser Streifen auf der Landseite
          c.fillStyle = th.deep ? 'rgba(0,30,60,0.10)' : 'rgba(40,60,90,0.13)';
          if (dx) c.fillRect(dx > 0 ? lx : lx + TILE - 8, ly, 8, TILE); else c.fillRect(lx, dy > 0 ? ly : ly + TILE - 8, TILE, 8);
          // Schaum-Bögen auf der Wasserseite
          for (let k = 0; k < 4; k++) { const q = 6 + k * 12 + rnd() * 2, r = 4 + rnd() * 2.5;
            const fx = dx ? (dx > 0 ? px + TILE - 2 : px + 2) : px + q, fy = dy ? (dy > 0 ? py + TILE - 2 : py + 2) : py + q;
            circle(c, fx, fy, r, 'rgba(255,255,255,0.7)'); }
        }
      }
    }
    // Wolken-Welt: flauschige Ränder, wo die Wolke zum Himmel hin aufhört (und ein Schatten darunter)
    if (th.sky) {
      const sky = (x, y) => x >= 0 && y >= 0 && x < W && y < H && grid[y][x] === '~';
      // ein zarter Regenbogen im Himmel zwischen den Wolken
      if (!level.boss) { c.save(); c.beginPath(); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (sky(x, y)) c.rect(x * TILE, y * TILE, TILE, TILE); c.clip();
      const rcx = W * TILE * 0.5, rcy = H * TILE * 0.95, rr = Math.min(W * TILE * 0.45, H * TILE * 0.75); c.globalAlpha = 0.28; c.lineWidth = 16;
      ['#ff5a5a', '#ffa53a', '#ffe14d', '#5fd35a', '#4aa8ff', '#9b6bff'].forEach((col, i) => { c.strokeStyle = col; c.beginPath(); c.arc(rcx, rcy, rr - i * 15, Math.PI, Math.PI * 2); c.stroke(); });
      c.restore(); }
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        if (!sky(x, y)) continue; const px = x * TILE, py = y * TILE;
        if (y > 0 && !sky(x, y - 1) && grid[y - 1][x] !== '#') { c.fillStyle = 'rgba(60,100,160,0.25)'; c.fillRect(px, py, TILE, 14); }
      }
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const ch = grid[y][x]; if (ch === '~' || ch === '#') continue; const px = x * TILE, py = y * TILE;
        for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) if (sky(x + dx, y + dy)) for (let k = 0; k < 3; k++) {
          const ex = dx ? px + (dx > 0 ? TILE : 0) : px + 8 + k * 16, ey = dy ? py + (dy > 0 ? TILE : 0) : py + 8 + k * 16;
          circle(c, ex, ey + (dy > 0 ? 2 : 0), 9 + (k % 2) * 2, '#ffffff');
        }
      }
    }
    return cv;
  }
  // Dynamische Kacheln: Busch, Tor, Schalter, Käfig, Fahne, Portal
  // Riss-Stein (zerhaubar, Geheimversteck dahinter) – Risse werden mit jedem Treffer größer
  function crack(c, x, y, hp, t) {
    rrect(c, x + 1, y + 2, TILE - 2, TILE - 3, 10, '#8b8f98', 'rgba(0,0,0,0.45)', 2);
    rrect(c, x + 5, y + 5, TILE - 12, 14, 6, 'rgba(255,255,255,0.18)');
    c.strokeStyle = '#2b2d33'; c.lineWidth = 2.5; c.lineCap = 'round'; c.beginPath();
    c.moveTo(x + 24, y + 6); c.lineTo(x + 20, y + 18); c.lineTo(x + 28, y + 26); c.lineTo(x + 22, y + 40);
    if (hp < 3) { c.moveTo(x + 20, y + 18); c.lineTo(x + 8, y + 24); c.moveTo(x + 28, y + 26); c.lineTo(x + 40, y + 20); }
    if (hp < 2) { c.moveTo(x + 8, y + 24); c.lineTo(x + 6, y + 38); c.moveTo(x + 40, y + 20); c.lineTo(x + 42, y + 36); c.moveTo(x + 22, y + 40); c.lineTo(x + 34, y + 44); }
    c.stroke();
    const tw = (Math.sin(t * 3 + x) + 1) / 2; if (tw > 0.6) star(c, x + 36, y + 12, 4 * tw, 1.6 * tw, '#ffe066');
  }
  // Büsche je Welt nur einmal zeichnen und dann als Bild stempeln (spart viele Striche pro Bild)
  const bushCache = new Map();
  function bush(c, x, y, world) {
    let cv = bushCache.get(world);
    if (!cv) { cv = document.createElement('canvas'); cv.width = 160; cv.height = 144; const q = cv.getContext('2d'); q.scale(2, 2); q.translate(16, 20); bushRaw(q, 0, 0, world); bushCache.set(world, cv); }
    c.drawImage(cv, x - 16, y - 20, 80, 72);
  }
  function bushRaw(c, x, y, world) {
    const cx = x + 24, by = y + 44;
    if (world === 'pirat') { // Fass
      shadow(c, cx, by, 16); rrect(c, cx - 15, by - 38, 30, 38, 8, '#9a6834', '#4a2a10', 2);
      c.fillStyle = '#5a3412'; c.fillRect(cx - 15, by - 30, 30, 4); c.fillRect(cx - 15, by - 10, 30, 4);
      c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 1.5; for (const dx of [-7, 0, 7]) { c.beginPath(); c.moveTo(cx + dx, by - 37); c.lineTo(cx + dx, by - 1); c.stroke(); }
      c.fillStyle = '#c99a5a'; c.beginPath(); c.ellipse(cx, by - 38, 14, 4, 0, 0, Math.PI * 2); c.fill(); return;
    }
    if (world === 'tempel') { // Tonkrug
      shadow(c, cx, by, 15); c.fillStyle = '#c0703a'; c.beginPath(); c.moveTo(cx - 8, by - 40); c.lineTo(cx + 8, by - 40); c.quadraticCurveTo(cx + 22, by - 26, cx + 12, by); c.lineTo(cx - 12, by); c.quadraticCurveTo(cx - 22, by - 26, cx - 8, by - 40); c.fill(); c.strokeStyle = '#6a3410'; c.lineWidth = 2; c.stroke();
      c.strokeStyle = '#f0d090'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(cx - 14, by - 22); c.lineTo(cx + 14, by - 22); c.stroke(); rrect(c, cx - 10, by - 44, 20, 6, 2, '#a85a2a', '#6a3410', 1.5); return;
    }
    if (world === 'wolken') { // Wolken-Bausch
      for (const [dx, dy, r] of [[-12, -14, 13], [10, -14, 13], [0, -24, 15], [-2, -8, 14]]) circle(c, cx + dx, by + dy, r, '#fff', '#c9d4f0', 2);
      for (const [dx, dy, r] of [[-12, -14, 11], [10, -14, 11], [0, -24, 13], [-2, -8, 12]]) circle(c, cx + dx, by + dy, r, '#fff'); return;
    }
    if (world === 'eis') { // Schneehaufen
      c.fillStyle = '#fff'; c.beginPath(); c.ellipse(cx, by - 12, 22, 16, 0, Math.PI, 0); c.lineTo(cx + 22, by); c.lineTo(cx - 22, by); c.fill(); c.strokeStyle = '#a8c8e8'; c.lineWidth = 2; c.stroke(); circle(c, cx - 6, by - 20, 4, 'rgba(200,225,255,0.9)'); return;
    }
    if (world === 'meer') { // Seetang
      for (let i = 0; i < 5; i++) { c.strokeStyle = i % 2 ? '#2e9b6c' : '#3fb07d'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(cx - 12 + i * 6, by); c.quadraticCurveTo(cx - 20 + i * 8, by - 20, cx - 10 + i * 5, by - 40); c.stroke(); } c.lineCap = 'butt'; return;
    }
    if (world === 'wueste') { // Steppenläufer (trockener Busch)
      shadow(c, cx, by, 15); c.strokeStyle = '#a87a3a'; c.lineWidth = 2; for (let k = 0; k < 9; k++) { const a = k * 0.7; c.beginPath(); c.arc(cx + Math.cos(a) * 4, by - 18 + Math.sin(a) * 3, 14 - (k % 3) * 2, a, a + 4); c.stroke(); } return;
    }
    if (world === 'lava') { // glühender Lava-Stein
      shadow(c, cx, by, 16); c.fillStyle = '#4a3a35'; c.beginPath(); c.moveTo(cx - 20, by); c.lineTo(cx - 16, by - 22); c.lineTo(cx - 4, by - 34); c.lineTo(cx + 12, by - 28); c.lineTo(cx + 20, by); c.closePath(); c.fill(); c.strokeStyle = '#231a17'; c.lineWidth = 2; c.stroke();
      c.strokeStyle = '#ff7a1a'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(cx - 8, by - 26); c.lineTo(cx - 2, by - 14); c.lineTo(cx - 8, by - 4); c.moveTo(cx + 8, by - 22); c.lineTo(cx + 4, by - 10); c.stroke(); return;
    }
    if (world === 'weltall' || world === 'burg') { // Kiste
      shadow(c, cx, by, 16); rrect(c, cx - 17, by - 32, 34, 32, 4, '#7a86a8', '#2a3048', 2); c.strokeStyle = '#ffd23f'; c.lineWidth = 3; c.beginPath(); c.moveTo(cx - 14, by - 29); c.lineTo(cx + 14, by - 3); c.moveTo(cx + 14, by - 29); c.lineTo(cx - 14, by - 3); c.stroke(); return;
    }
    // Urzeit-Farn
    for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.42; c.save(); c.translate(x + 24, y + 42); c.rotate(a + Math.PI / 2);
      c.fillStyle = i % 2 ? '#2e9b3c' : '#3fb04d'; c.beginPath(); c.ellipse(0, -18, 7, 20, 0, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#1d6e26'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -34); c.stroke(); c.restore(); }
    circle(c, x + 20, y + 36, 3, '#e33'); circle(c, x + 29, y + 38, 3, '#e33');
  }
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
    // Dino-Baby
    const ax = x + 24, ay = y + 32, hop = Math.abs(Math.sin(t * 5 + x)) * 2;
    const sk = animal === 'trici' ? 'trici' : 'dino';
    if (Spr.has(sk)) Spr.draw(c, sk, Math.floor(t * 6 + x) % 5, ax, ay + 10 - hop, 28, 1);
    else if (animal === 'trici') { circle(c, ax, ay - 8 - hop, 10, '#6fa8ff'); poly(c, [[ax - 12, ay - 14 - hop], [ax, ay - 26 - hop], [ax + 12, ay - 14 - hop]], '#4a7fd9'); poly(c, [[ax - 2, ay - 16 - hop], [ax, ay - 24 - hop], [ax + 2, ay - 16 - hop]], '#fff'); }
    else { circle(c, ax, ay - 8 - hop, 10, '#7ad36b'); poly(c, [[ax - 8, ay - 16 - hop], [ax - 4, ay - 22 - hop], [ax, ay - 17 - hop], [ax + 4, ay - 22 - hop], [ax + 8, ay - 16 - hop]], '#ffb02e'); }
    const hop2 = hop;
    if (!Spr.has(sk)) { circle(c, ax - 3, ay - 10 - hop2, 1.8, '#111'); circle(c, ax + 3, ay - 10 - hop2, 1.8, '#111'); }
    if (Math.floor(t * 2 + x) % 3 === 0) { circle(c, x + 40, y - 10, 11, '#fff', '#333', 1.5); heartShape(c, x + 40, y - 11, 6, '#ff3d6e'); }
    rrect(c, x + 3, y + 2, TILE - 6, 6, 2, '#666');
    rrect(c, x + 3, y + TILE - 6, TILE - 6, 5, 2, '#666');
    c.strokeStyle = hp >= 3 ? '#888' : hp === 2 ? '#a87' : '#c65'; c.lineWidth = 4;
    for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(x + 6 + i * 9, y + 6); c.lineTo(x + 6 + i * 9 + (3 - hp) * (i % 2 ? 2 : -2), y + TILE - 4); c.stroke(); }
  }
  // gerettetes Dino-Baby, das hinter den Helden herhüpft
  // welches Baby an Platz i läuft: grün, blau (Trici), rosa, und jedes 10. ist golden
  function babyKind(i) { return i % 10 === 9 ? 'gold' : i % 3 === 1 ? 'trici' : i % 5 === 2 ? 'pink' : 'baby'; }
  function pet(c, x, y, animal, t, moving, noShadow, sc) {
    if (sc && sc !== 1) { c.save(); c.translate(x, y); c.scale(sc, sc); pet(c, 0, 0, animal, t, moving, noShadow); c.restore(); return; }
    const hop = moving ? Math.abs(Math.sin(t * 12)) * 6 : Math.abs(Math.sin(t * 3)) * 2;
    if (!noShadow) shadow(c, x, y, 9);
    let sk = animal === 'trici' ? 'trici' : animal === 'pink' ? 'babypink' : animal === 'gold' ? 'babygold' : 'dino';
    if (!Spr.has(sk) && Spr.has('dino')) sk = 'dino';
    if (Spr.has(sk)) { Spr.draw(c, sk, moving ? 5 + Math.floor(t * 16) % 8 : Math.floor(t * 6) % 5, x, y - hop, 34, 1); if (animal === 'gold' && Math.floor(t * 4) % 3 === 0) star(c, x + 10, y - 32 - hop, 5, 2, '#fff', '#ffd23f'); if (animal === 'trici') poly(c, [[x + 2, y - 30 - hop], [x + 6, y - 40 - hop], [x + 9, y - 30 - hop]], '#fff', '#555', 1); return; }
    const col = animal === 'trici' ? '#6fa8ff' : '#7ad36b';
    circle(c, x - 4, y - 3, 3, col); circle(c, x + 4, y - 3, 3, col);
    circle(c, x, y - 12 - hop, 10, col);
    if (animal === 'trici') { poly(c, [[x - 12, y - 18 - hop], [x, y - 30 - hop], [x + 12, y - 18 - hop]], '#4a7fd9'); poly(c, [[x - 2, y - 20 - hop], [x, y - 28 - hop], [x + 2, y - 20 - hop]], '#fff'); }
    else poly(c, [[x - 8, y - 20 - hop], [x - 4, y - 26 - hop], [x, y - 21 - hop], [x + 4, y - 26 - hop], [x + 8, y - 20 - hop]], '#ffb02e');
    circle(c, x - 3, y - 14 - hop, 1.8, '#111'); circle(c, x + 3, y - 14 - hop, 1.8, '#111');
  }
  function rock(c, x, y, t) {
    shadow(c, x + 24, y + 44, 24);
    c.fillStyle = '#8a8f99'; c.beginPath(); c.ellipse(x + 24, y + 24, 25, 23, 0, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#3a3f48'; c.lineWidth = 3; c.stroke();
    circle(c, x + 15, y + 14, 6, 'rgba(255,255,255,0.25)');
    // Zeichen: zwei Hände = zu zweit schieben
    for (const s2 of [-1, 1]) { rrect(c, x + 24 + s2 * 9 - 5, y + 22, 10, 12, 4, '#ffd9a8', '#7a5a3a', 1.5); }
  }
  function vent(c, x, y, warn, fire, t) {
    rrect(c, x + 6, y + 6, TILE - 12, TILE - 12, 6, '#2a2a2a', '#111');
    c.strokeStyle = warn || fire ? '#ff7a1a' : '#555'; c.lineWidth = 3;
    for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(x + 13, y + 15 + i * 9); c.lineTo(x + 35, y + 15 + i * 9); c.stroke(); }
    if (warn) for (let i = 0; i < 3; i++) circle(c, x + 14 + i * 10, y + 10 - ((t * 40 + i * 13) % 30), 5, 'rgba(120,120,120,0.6)');
  }
  function flame(c, x, y, t) {
    const f = Math.sin(t * 30) * 4;
    c.fillStyle = 'rgba(255,90,20,0.9)'; c.beginPath(); c.ellipse(x + 24, y + 8, 18 + f * 0.5, 40 + f, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(255,210,63,0.95)'; c.beginPath(); c.ellipse(x + 24, y + 16, 9, 24 + f, 0, 0, Math.PI * 2); c.fill();
  }
  // Halte-Schalter (blau) und Energie-Tür
  function hold(c, x, y, on, t) {
    rrect(c, x + 6, y + 6, TILE - 12, TILE - 12, 10, '#334', '#111');
    rrect(c, x + 10, y + (on ? 12 : 8), TILE - 20, TILE - 20, 8, on ? '#5ff' : '#3a7bff', '#111');
    circle(c, x + 24, y + (on ? 22 : 18), 5, '#fff');
  }
  function door(c, x, y, open, t) {
    rrect(c, x, y + 36, TILE, 10, 3, '#556');
    if (open) return;
    c.fillStyle = 'rgba(80,220,255,0.16)'; c.fillRect(x + 1, y - 8, TILE - 2, 50);
    for (let i = 0; i < 4; i++) { const a = 0.6 + Math.sin(t * 8 + i) * 0.3; c.fillStyle = `rgba(80,220,255,${a * 0.3})`; c.fillRect(x + 4 + i * 11, y - 6, 9, 46); c.fillStyle = `rgba(80,220,255,${a})`; c.fillRect(x + 6 + i * 11, y - 6, 5, 46); }
    rrect(c, x, y - 10, TILE, 8, 3, '#556');
    circle(c, x + 24, y - 6, 4, '#3a7bff');
  }
  // Farb-Schranke (rot/blau): oben = Laserzaun, unten = flache Schiene
  function barrier(c, x, y, col, up, t) {
    rrect(c, x + 2, y + 18, TILE - 4, 12, 4, '#333');
    if (!up) { rrect(c, x + 6, y + 21, TILE - 12, 6, 3, col); c.globalAlpha = 0.35; rrect(c, x + 6, y + 21, TILE - 12, 6, 3, '#fff'); c.globalAlpha = 1; return; }
    for (let i = 0; i < 3; i++) { c.fillStyle = col; const a = 0.7 + Math.sin(t * 10 + i + x) * 0.25; c.globalAlpha = a * 0.3; c.fillRect(x + 2, y + 1 + i * 14, TILE - 4, 11); c.globalAlpha = a; c.fillRect(x + 4, y + 4 + i * 14, TILE - 8, 5); }
    c.globalAlpha = 1;
    rrect(c, x, y - 4, 8, 44, 3, '#555'); rrect(c, x + TILE - 8, y - 4, 8, 44, 3, '#555');
  }
  function colorSwitch(c, x, y, redUp, t) {
    shadow(c, x + 24, y + 44, 16);
    rrect(c, x + 12, y + 26, 24, 18, 4, '#555', '#222');
    const col = redUp ? '#ff4d4d' : '#3a7bff';
    glowDot(c, x + 24, y + 18 + Math.sin(t * 3) * 2, 28, redUp ? '255,77,77' : '58,123,255', 0.8); circle(c, x + 24, y + 18 + Math.sin(t * 3) * 2, 13, col, '#fff', 2);
    circle(c, x + 20, y + 14 + Math.sin(t * 3) * 2, 4, 'rgba(255,255,255,0.7)');
  }
  function lever(c, x, y, on, t) {
    shadow(c, x + 24, y + 44, 14);
    rrect(c, x + 10, y + 30, 28, 14, 4, '#6b4a2b', '#3e2510');
    c.save(); c.translate(x + 24, y + 34); c.rotate(on ? 0.7 : -0.7);
    rrect(c, -3, -28, 6, 28, 3, '#999', '#333', 1.5); circle(c, 0, -30, 7, on ? '#5f5' : '#ff4d4d', '#222', 2);
    c.restore();
    if (!on) { c.fillStyle = 'rgba(255,255,255,' + (0.4 + Math.sin(t * 5) * 0.4) + ')'; c.font = 'bold 18px sans-serif'; c.textAlign = 'center'; c.fillText('⚔', x + 24, y - 6); }
  }
  function bridge(c, x, y, on, world, t) {
    if (on && world === 'weltall') { c.fillStyle = '#05060f'; c.fillRect(x, y, TILE, TILE); rrect(c, x, y + 4, TILE, TILE - 8, 4, 'rgba(90,230,255,0.75)', '#bff', 2); c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(x, y + 10 + ((t * 40) % 28), TILE, 3); return; }
    if (on) { rrect(c, x, y + 2, TILE, TILE - 4, 3, '#8b5a2b'); c.strokeStyle = '#5a3a1a'; c.lineWidth = 2; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(x + i * 12, y + 3); c.lineTo(x + i * 12, y + TILE - 3); c.stroke(); } return; }
    const lava = world === 'lava';
    if (world === 'weltall') { c.fillStyle = '#05060f'; c.fillRect(x, y, TILE, TILE); for (let i = 0; i < 3; i++) circle(c, x + ((i * 17 + x) % 44) + 2, y + ((i * 29 + y) % 44) + 2, 1, '#fff'); c.strokeStyle = 'rgba(120,220,255,0.5)'; c.setLineDash([6, 6]); c.lineWidth = 2; c.strokeRect(x + 3, y + 3, TILE - 6, TILE - 6); c.setLineDash([]); return; }
    c.fillStyle = lava ? '#e84a10' : '#1f6fc8'; c.fillRect(x, y, TILE, TILE);
    for (let i = 0; i < 2; i++) circle(c, x + 12 + i * 22, y + 24 + Math.sin(t * 3 + i + x) * 6, 6, lava ? '#ffb02e' : 'rgba(255,255,255,0.35)');
    c.strokeStyle = 'rgba(255,255,255,0.35)'; c.setLineDash([6, 6]); c.lineWidth = 2; c.strokeRect(x + 3, y + 3, TILE - 6, TILE - 6); c.setLineDash([]);
  }
  function iceblock(c, x, y, t) {
    shadow(c, x + 24, y + 46, 22);
    rrect(c, x + 3, y + 2, TILE - 6, TILE - 4, 8, 'rgba(170,225,255,0.95)', '#5a9fd6', 3);
    poly(c, [[x + 10, y + 10], [x + 26, y + 10], [x + 12, y + 26]], 'rgba(255,255,255,0.8)');
    c.strokeStyle = '#7ab8e8'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 30, y + 30); c.lineTo(x + 38, y + 38); c.stroke();
  }
  function tele(c, x, y, pair, t) {
    const col = ['#b06bff', '#ffb02e', '#4dff9a', '#ff6fa8'][pair % 4], rgb = ['176,107,255', '255,176,46', '77,255,154', '255,111,168'][pair % 4];
    c.save(); c.translate(x + 24, y + 26);
    // Lichtsäule über dem Teleporter: man sieht ihn auch auf buntem Boden von weitem
    const pu = 0.75 + 0.25 * Math.sin(t * 3 + pair);
    const g = c.createLinearGradient(0, 0, 0, -64); g.addColorStop(0, `rgba(${rgb},${0.5 * pu})`); g.addColorStop(1, `rgba(${rgb},0)`);
    c.fillStyle = g; c.beginPath(); c.moveTo(-20, 0); c.lineTo(-14, -64); c.lineTo(14, -64); c.lineTo(20, 0); c.closePath(); c.fill();
    c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(0, 2, 25, 16, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = col; c.globalAlpha = 0.55; c.beginPath(); c.ellipse(0, 0, 22, 14, 0, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1;
    c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.ellipse(0, 0, 22, 14, 0, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = col; c.lineWidth = 3;
    for (let i = 0; i < 3; i++) { const r = Math.abs((t * 20 + i * 8) % 24); c.globalAlpha = 1 - r / 24; c.beginPath(); c.ellipse(0, 0, r, r * 0.6, 0, 0, Math.PI * 2); c.stroke(); }
    // Funken steigen auf
    for (let i = 0; i < 3; i++) { const k = (t * 0.7 + i / 3 + pair * 0.13) % 1; c.globalAlpha = 1 - k; c.fillStyle = i % 2 ? '#fff' : col; c.beginPath(); c.arc(Math.sin(i * 2.1 + t * 2) * 12, -k * 58, 3 - k * 1.5, 0, Math.PI * 2); c.fill(); }
    c.globalAlpha = 1; c.restore();
  }
  function flag(c, x, y, on, t) {
    rrect(c, x + 20, y + 4, 5, 42, 2, '#ccc');
    c.fillStyle = on ? '#4caf50' : '#e53935';
    const w = Math.sin(t * 6) * 3;
    c.beginPath(); c.moveTo(x + 25, y + 6); c.lineTo(x + 46, y + 12 + w); c.lineTo(x + 25, y + 22); c.fill();
  }
  function portal(c, x, y, open, t, goal) {
    const cx = x + 24, cy = y + 24;
    for (let i = 3; i > 0; i--) {
      c.fillStyle = open ? `hsla(${(t * 120 + i * 40) % 360},90%,${50 + i * 8}%,0.85)` : `rgba(80,80,90,${0.3 + i * 0.1})`;
      c.beginPath(); c.ellipse(cx, cy, 14 + i * 7 + (open ? Math.sin(t * 5 + i) * 2 : 0), 20 + i * 8, 0, 0, Math.PI * 2); c.fill();
    }
    if (open) for (let i = 0; i < 6; i++) { const a = t * 3 + i; circle(c, cx + Math.cos(a) * 30, cy + Math.sin(a) * 38, 3, '#fff'); }
    else if (goal && goal !== 'stars') goalIcon(c, goal, cx, cy, 1.1, true, t);
    else { c.fillStyle = '#fff'; c.font = 'bold 18px sans-serif'; c.textAlign = 'center'; c.fillText('★★★', cx, cy + 6); }
  }
  // Denkblase mit Bild: plate = "Freund auf den anderen Knopf", help = "Freund retten", team = "Taste E zusammen"
  // Xbox-Controller-Knopf B: roter runder Knopf mit weißem B
  function padB(c, x, y, r) {
    c.save();
    c.fillStyle = '#222'; c.beginPath(); c.arc(x, y, r + 2, 0, Math.PI * 2); c.fill();
    const g = c.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
    g.addColorStop(0, '#ff7a7a'); g.addColorStop(1, '#d81e1e');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#fff'; c.font = `bold ${Math.round(r * 1.3)}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('B', x, y + r * 0.08);
    c.restore();
  }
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
    } else if (kind === 'shield') {
      rrect(c, 4, -26, 10, 34, 5, '#c9d3e0', '#555', 2);
      rrect(c, 14, -20, 20, 26, 6, '#6b4fa0');
      c.fillStyle = '#e33'; c.font = 'bold 22px sans-serif'; c.textAlign = 'center'; c.fillText('✖', -18, -2);
      c.fillStyle = '#2b2'; c.fillText('✔', 40, 14);
      head(-24, 14, 0.3);
    } else if (kind === 'push') {
      c.fillStyle = '#8a8f99'; c.beginPath(); c.ellipse(16, -8, 16, 15, 0, 0, Math.PI * 2); c.fill();
      head(-14, 6, 0.32); c.save(); c.translate(-30, 6); c.scale(0.32, 0.32); hero(c, 0, 0, { hero: 'mecha', fx: 1, moving: true, atkT: 0, inv: 0 }, t); c.restore();
      c.fillStyle = '#e33'; c.font = 'bold 16px sans-serif'; c.textAlign = 'center'; c.fillText('➜', -2, -22);
    } else if (kind === 'herz') {
      heartShape(c, 0, -8, 22 + Math.sin(t * 9) * 3, '#ff3d6e', '#fff');
    } else if (kind === 'super' || kind === 'komm') {
      c.font = '40px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.save(); c.translate(0, -8); c.rotate(kind === 'komm' ? Math.sin(t * 10) * 0.35 : 0); c.fillText(kind === 'super' ? '👍' : '👋', 0, 0); c.restore();
      c.textBaseline = 'alphabetic';
    } else if (kind === 'team') {
      rrect(c, -42, -22, 26, 26, 6, '#eee', '#333', 2);
      c.fillStyle = '#222'; c.font = 'bold 19px sans-serif'; c.textAlign = 'center'; c.fillText('E', -29, -2);
      padB(c, -1, -9, 13);
      c.save(); c.translate(26, -8); c.scale(0.8, 0.8); c.translate(-14, 7);
      c.fillStyle = `hsl(${(t * 200) % 360},90%,55%)`; c.beginPath(); c.moveTo(14, -30); c.lineTo(2, -4); c.lineTo(12, -4); c.lineTo(6, 16); c.lineTo(26, -12); c.lineTo(15, -12); c.lineTo(22, -30); c.closePath(); c.fill(); c.strokeStyle = '#333'; c.lineWidth = 1.5; c.stroke();
      c.restore();
    }
    c.restore(); c.globalAlpha = 1;
  }
  // ======== Neue Level-Ziele: Bilder ========
  function egg(c, x, y, s, t, crack) {
    c.fillStyle = '#fff6e0'; c.beginPath(); c.ellipse(x, y, 9 * s, 12 * s, 0, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#a07a40'; c.lineWidth = 1.5; c.stroke();
    circle(c, x - 3 * s, y - 3 * s, 2 * s, '#7ad36b'); circle(c, x + 4 * s, y + 3 * s, 2.4 * s, '#7ad36b'); circle(c, x + 1 * s, y - 7 * s, 1.5 * s, '#7ad36b');
    if (crack) { c.strokeStyle = '#5a3a1a'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x - 8 * s, y - 1); c.lineTo(x - 3 * s, y - 4 * s); c.lineTo(x, y); c.lineTo(x + 4 * s, y - 4 * s); c.lineTo(x + 8 * s, y); c.stroke(); }
  }
  function gear(c, x, y, s, t, col) {
    c.save(); c.translate(x, y); c.rotate(t);
    c.fillStyle = col || '#c9d3e0'; c.beginPath();
    for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, r = (i % 2 ? 8 : 11) * s; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    c.closePath(); c.fill(); c.strokeStyle = '#444'; c.lineWidth = 1.5; c.stroke(); circle(c, 0, 0, 3.5 * s, '#555');
    c.restore();
  }
  function carried(c, p, t) {
    // Ei / Teil über dem Kopf des Helden
    if (!p.carry || p.down) return;
    const y = p.y - 92 - (p.ride > 0 ? 40 : 0) + Math.sin(t * 6) * 3;
    if (p.carry === 'egg') egg(c, p.x, y, 1.3, t); else if (p.carry === 'chest') chest(c, p.x, y + 6, 1, t); else if (p.carry === 'bone') bone(c, p.x, y, 1.2, Math.sin(t * 3) * 0.2); else gear(c, p.x, y, 1.3, t * 2);
    c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 2; c.beginPath(); c.moveTo(p.x - 10, y + 18); c.lineTo(p.x - 6, y + 24); c.moveTo(p.x + 10, y + 18); c.lineTo(p.x + 6, y + 24); c.stroke();
  }
  function ball(c, b, t) {
    if (b.gone > 0) return;
    shadow(c, b.x, b.y + 14, 12);
    const sp = Math.hypot(b.vx || 0, b.vy || 0), rot = (b.x + b.y) / 14;
    c.save(); c.translate(b.x, b.y); c.rotate(rot);
    circle(c, 0, 0, 13, '#fff', '#222', 2);
    c.fillStyle = '#222'; c.beginPath(); for (let i = 0; i < 5; i++) { const a = i * 1.2566 - 1.57; c.lineTo(Math.cos(a) * 5, Math.sin(a) * 5); } c.fill();
    for (let i = 0; i < 5; i++) { const a = i * 1.2566 - 1.57; circle(c, Math.cos(a) * 11, Math.sin(a) * 11, 2.6, '#222'); }
    c.restore();
    if (sp > 250) { c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 3; c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(b.x - b.vx * 0.06, b.y - b.vy * 0.06); c.stroke(); }
  }
  function goalNet(c, x, y, t) {
    c.fillStyle = 'rgba(255,255,255,0.18)'; c.fillRect(x, y, TILE, TILE);
    c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 1.5;
    for (let i = 0; i <= 48; i += 8) { c.beginPath(); c.moveTo(x + i, y); c.lineTo(x + i, y + TILE); c.moveTo(x, y + i); c.lineTo(x + TILE, y + i); c.stroke(); }
  }
  function hatch(c, x, y, open, t) {
    circle(c, x + 24, y + 26, 20, '#2a2d33', '#111', 3);
    if (open) { circle(c, x + 24, y + 26, 15, '#000'); c.globalAlpha = 0.6; circle(c, x + 24, y + 26, 18, '#ff3d1a'); c.globalAlpha = 1; return; }
    c.save(); c.beginPath(); c.arc(x + 24, y + 26, 17, 0, Math.PI * 2); c.clip();
    for (let i = -3; i < 4; i++) { c.fillStyle = i % 2 ? '#ffd23f' : '#222'; c.beginPath(); c.moveTo(x + 24 + i * 10, y + 6); c.lineTo(x + 34 + i * 10, y + 6); c.lineTo(x + 24 + i * 10, y + 46); c.lineTo(x + 14 + i * 10, y + 46); c.fill(); }
    c.restore(); circle(c, x + 24, y + 26, 6, '#555', '#111', 2);
  }
  const SIMON_COL = ['#ff4d4d', '#3a7bff', '#ffd23f', '#3fd34a'];
  function simonShape(c, i, x, y, r, fill) {
    c.fillStyle = fill; c.beginPath();
    if (i === 0) { heartShape(c, x, y + r * 0.2, r * 0.75, fill); return; }
    if (i === 1) { c.arc(x, y, r * 0.7, 0, Math.PI * 2); }
    if (i === 2) { star(c, x, y, r, r * 0.45, fill); return; }
    if (i === 3) { c.moveTo(x, y - r * 0.8); c.lineTo(x + r * 0.8, y + r * 0.6); c.lineTo(x - r * 0.8, y + r * 0.6); c.closePath(); }
    c.fill();
  }
  function simonTile(c, x, y, col, lit, t) {
    rrect(c, x + 3, y + 3, TILE - 6, TILE - 6, 8, lit ? SIMON_COL[col] : 'rgba(0,0,0,0.35)', SIMON_COL[col], 3);
    if (lit) { c.shadowColor = SIMON_COL[col]; c.shadowBlur = 24; }
    simonShape(c, col, x + 24, y + 24, 12, lit ? '#fff' : SIMON_COL[col]);
    c.shadowBlur = 0;
  }
  function simonCrystal(c, x, y, col, ok, t) {
    shadow(c, x + 24, y + 44, 18);
    rrect(c, x + 10, y + 32, 28, 12, 4, '#555', '#222');
    const fill = ok ? '#7f7' : col >= 0 ? SIMON_COL[col] : '#c9b2ff';
    c.shadowColor = fill; c.shadowBlur = col >= 0 || ok ? 30 : 10;
    poly(c, [[x + 24, y - 16 + Math.sin(t * 2) * 2], [x + 38, y + 10], [x + 24, y + 34], [x + 10, y + 10]], fill, '#fff', 2);
    c.shadowBlur = 0;
    if (col >= 0) simonShape(c, col, x + 24, y + 9, 8, '#fff');
    poly(c, [[x + 18, y], [x + 22, y - 8], [x + 22, y + 6]], 'rgba(255,255,255,0.6)');
  }
  function torch(c, x, y, lit, t) {
    shadow(c, x + 24, y + 44, 12);
    rrect(c, x + 20, y + 14, 8, 30, 3, '#6b4a2b', '#3e2510', 2);
    rrect(c, x + 14, y + 8, 20, 10, 4, '#555', '#222', 2);
    if (lit) {
      const f = Math.sin(t * 18 + x) * 3;
      c.shadowColor = '#ffb02e'; c.shadowBlur = 30;
      c.fillStyle = 'rgba(255,90,20,0.95)'; c.beginPath(); c.ellipse(x + 24, y - 2, 10, 16 + f, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#ffd23f'; c.beginPath(); c.ellipse(x + 24, y + 2, 5, 9 + f * 0.6, 0, 0, Math.PI * 2); c.fill();
      c.shadowBlur = 0;
    } else {
      const tw = (Math.sin(t * 4 + x) + 1) / 2;
      circle(c, x + 24, y + 4, 4, 'rgba(255,140,40,' + (0.3 + tw * 0.4) + ')');
    }
  }
  // Dino-Knochen
  function bone(c, x, y, s, rot) {
    c.save(); c.translate(x, y); c.rotate(rot || 0); c.scale(s, s);
    c.fillStyle = '#fff6e0'; c.strokeStyle = '#8a7a5a'; c.lineWidth = 2;
    c.beginPath(); c.rect(-12, -3.5, 24, 7); c.fill(); c.stroke();
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) { c.beginPath(); c.arc(sx * 13, sy * 4, 5, 0, Math.PI * 2); c.fill(); c.stroke(); }
    c.fillRect(-12, -3, 24, 6); c.restore();
  }
  // Grab-Stelle im Sand: Hügel mit X, wackelt beim Hauen
  function dig(c, x, y, hp, t) {
    const cx = x + 24, cy = y + 34;
    c.fillStyle = '#c9984a'; c.beginPath(); c.ellipse(cx, cy, 20, 10 + hp * 2, 0, Math.PI, 0); c.fill();
    c.strokeStyle = '#8a2a1a'; c.lineWidth = 4; c.beginPath(); c.moveTo(cx - 8, cy - 14); c.lineTo(cx + 8, cy - 4); c.moveTo(cx + 8, cy - 14); c.lineTo(cx - 8, cy - 4); c.stroke();
    if (Math.floor(t * 2 + x) % 3 === 0) star(c, cx + 12, cy - 18, 5, 2, '#fff');
    if (hp < 3) { c.fillStyle = '#fff6e0'; c.fillRect(cx - 4, cy - 10 - (3 - hp) * 3, 8, 4); }
  }
  // Museum: das Dino-Skelett wird Knochen für Knochen fertig, am Ende brüllt es und wackelt
  function museum(c, x, y, have, total, done, t) {
    const cx = x + 24, by = y + 44, k = total ? have / total : 0, wob = done ? Math.sin(t * 6) * 3 : 0;
    shadow(c, cx, by, 70);
    rrect(c, cx - 76, by - 12, 152, 14, 4, '#b07a40', '#6b4a2a', 2);
    c.save(); c.translate(cx, by - 12); c.scale(1.1, 1.1);
    const seg = (i, f) => { c.globalAlpha = k * 7 > i ? 1 : 0.18; f(); c.globalAlpha = 1; };
    c.strokeStyle = '#fff6e0'; c.fillStyle = '#fff6e0'; c.lineWidth = 5; c.lineCap = 'round';
    seg(0, () => { c.beginPath(); c.moveTo(-14, 0); c.lineTo(-10, -30); c.moveTo(14, 0); c.lineTo(12, -30); c.stroke(); });
    seg(1, () => { c.beginPath(); c.moveTo(-30, -36); c.quadraticCurveTo(0, -50, 30, -40); c.stroke(); });
    seg(2, () => { for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-18 + i * 10, -42); c.lineTo(-20 + i * 10, -26); c.stroke(); } });
    seg(3, () => { c.beginPath(); c.moveTo(-30, -36); c.quadraticCurveTo(-56, -30, -70, -12); c.stroke(); });
    seg(4, () => { c.beginPath(); c.moveTo(30, -40); c.lineTo(40, -64 + wob); c.stroke(); });
    seg(5, () => { c.save(); c.translate(48, -72 + wob); c.rotate(done ? -0.2 + Math.sin(t * 8) * 0.15 : 0); c.beginPath(); c.moveTo(-12, -10); c.lineTo(22, -8); c.lineTo(24, 2); c.lineTo(-10, 8); c.closePath(); c.fill(); c.strokeStyle = '#8a7a5a'; c.lineWidth = 1.5; c.stroke(); circle(c, 0, -3, 3, '#333'); c.restore(); });
    seg(6, () => { c.beginPath(); c.moveTo(24, -30); c.lineTo(30, -22); c.stroke(); });
    c.lineCap = 'butt'; c.restore();
    if (done) { c.font = 'bold 22px sans-serif'; c.textAlign = 'center'; c.fillStyle = '#ffe066'; c.fillText('♪', cx + 84, by - 110 + Math.sin(t * 5) * 6); }
    if (!done && Math.floor(t * 2) % 2) { c.fillStyle = '#ffe066'; c.font = 'bold 22px sans-serif'; c.textAlign = 'center'; c.fillText('▼', cx, y - 70 + Math.sin(t * 5) * 3); }
    if (!done) { c.fillStyle = '#fff'; c.strokeStyle = '#333'; c.lineWidth = 3; c.font = 'bold 16px sans-serif'; c.textAlign = 'center'; c.strokeText(have + ' / ' + total, cx, by + 24); c.fillText(have + ' / ' + total, cx, by + 24); }
  }
  // kleine Schatztruhe (offen geht der Deckel auf und Gold blitzt)
  function chest(c, x, y, s, t, open) {
    c.save(); c.translate(x, y); c.scale(s, s);
    rrect(c, -15, -6, 30, 18, 3, '#8b5a2b', '#3a220a', 2);
    c.fillStyle = '#ffd23f'; c.fillRect(-15, 0, 30, 3); c.fillRect(-3, -6, 6, 18);
    if (open) { circle(c, -6, -8, 5, '#ffd23f'); circle(c, 4, -9, 6, '#ffe066'); circle(c, 0, -12, 4, '#4de3ff'); c.save(); c.translate(0, -8); c.rotate(-0.6); rrect(c, -15, -14, 30, 10, 5, '#a0692f', '#3a220a', 2); c.restore(); }
    else { rrect(c, -16, -15, 32, 11, 6, '#a0692f', '#3a220a', 2); c.fillStyle = '#ffd23f'; c.fillRect(-3, -15, 6, 11); }
    circle(c, 0, 2, 2.5, '#3a220a');
    if (Math.floor(t * 3 + x) % 5 === 0) star(c, 10, -14, 5, 2, '#fff');
    c.restore();
  }
  // Piratenschiff am Steg: Schätze werden aufs Deck gebracht, fertig = Segel hoch und es schaukelt
  function ship(c, x, y, have, total, done, t) {
    const cx = x + 24, cy = y + 40, rock = Math.sin(t * 1.6) * (done ? 0.06 : 0.025);
    c.save(); c.translate(cx, cy); c.rotate(rock);
    // Rumpf
    c.fillStyle = '#7a4a22'; c.beginPath(); c.moveTo(-70, -16); c.lineTo(70, -16); c.lineTo(56, 14); c.quadraticCurveTo(0, 22, -56, 14); c.closePath(); c.fill(); c.strokeStyle = '#3a220a'; c.lineWidth = 3; c.stroke();
    c.strokeStyle = '#5a3412'; c.lineWidth = 2; for (let i = 0; i < 2; i++) { c.beginPath(); c.moveTo(-64 + i * 4, -6 + i * 9); c.lineTo(64 - i * 4, -6 + i * 9); c.stroke(); }
    for (let i = 0; i < 3; i++) circle(c, -36 + i * 36, -2, 4, '#222', '#ffd23f', 1.5);
    // Mast
    c.fillStyle = '#5a3412'; c.fillRect(-4, -112, 8, 98);
    // Segel
    const sail = done ? 1 : 0.35 + 0.65 * (total ? have / total : 0);
    c.fillStyle = '#f4ecd6'; c.strokeStyle = '#8a7a5a'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(-36, -104); c.quadraticCurveTo(0, -104 + 6, 36, -104); c.lineTo(36, -104 + 70 * sail); c.quadraticCurveTo(done ? 10 : 0, -104 + 70 * sail + (done ? 12 : 4), -36, -104 + 70 * sail); c.closePath(); c.fill(); c.stroke();
    if (sail > 0.6) { circle(c, 0, -80, 9, '#333'); c.fillStyle = '#fff'; c.fillRect(-4, -83, 3, 3); c.fillRect(1, -83, 3, 3); }
    // Flagge
    const fl = Math.sin(t * 6) * 4;
    c.fillStyle = '#111'; c.beginPath(); c.moveTo(4, -112); c.lineTo(30, -106 + fl); c.lineTo(4, -98); c.closePath(); c.fill(); circle(c, 14, -106, 3, '#fff');
    // Schätze an Deck
    for (let i = 0; i < Math.min(have, 6); i++) chest(c, -48 + (i % 3) * 18 + (i > 2 ? 9 : 0), -22 - (i > 2 ? 12 : 0), 0.55, t, done);
    c.restore();
    // Wellen
    c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 2; for (let i = 0; i < 4; i++) { const wx = cx - 70 + i * 40 + Math.sin(t * 2 + i) * 6; c.beginPath(); c.arc(wx, cy + 22, 8, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
    if (!done && Math.floor(t * 2) % 2) { c.fillStyle = '#ffe066'; c.font = 'bold 22px sans-serif'; c.textAlign = 'center'; c.fillText('▼', cx, y - 80 + Math.sin(t * 5) * 3); }
    if (!done) { c.fillStyle = '#fff'; c.strokeStyle = '#333'; c.lineWidth = 3; c.font = 'bold 16px sans-serif'; c.textAlign = 'center'; c.strokeText(have + ' / ' + total, cx, cy + 44); c.fillText(have + ' / ' + total, cx, cy + 44); }
  }
  function nest(c, x, y, have, total, done, dt, t) {
    const cx = x + 24, cy = y + 34;
    shadow(c, cx, cy + 6, 40);
    c.fillStyle = '#8b5a2b'; c.beginPath(); c.ellipse(cx, cy, 40, 18, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#c49a5a'; c.lineWidth = 2;
    for (let i = 0; i < 12; i++) { const a = i * 0.52; c.beginPath(); c.moveTo(cx + Math.cos(a) * 38, cy + Math.sin(a) * 16); c.lineTo(cx + Math.cos(a + 1.3) * 30, cy + Math.sin(a + 1.3) * 12); c.stroke(); }
    c.fillStyle = '#5a3a1a'; c.beginPath(); c.ellipse(cx, cy - 3, 30, 11, 0, 0, Math.PI * 2); c.fill();
    const n = Math.min(have, 8);
    for (let i = 0; i < n; i++) {
      const ex = cx - 22 + (i % 4) * 15, ey = cy - 6 - Math.floor(i / 4) * 8;
      if (done && dt > 1.2) { const hop = Math.abs(Math.sin(t * 8 + i)) * 10; if (Spr.has('dino')) Spr.draw(c, i % 2 ? 'trici' : 'dino', Math.floor(t * 6 + i) % 5, ex, ey + 4 - hop, 26, i % 2 ? -1 : 1); else circle(c, ex, ey - 6 - hop, 7, '#7ad36b'); }
      else egg(c, ex, ey, 1, t, done && Math.floor(t * 10 + i) % 2);
    }
    // leere Plätze zeigen, wie viele noch fehlen
    if (!done) for (let i = n; i < Math.min(total, 8); i++) { const ex = cx - 22 + (i % 4) * 15, ey = cy - 6 - Math.floor(i / 4) * 8; c.setLineDash([3, 3]); c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(ex, ey, 6, 8, 0, 0, Math.PI * 2); c.stroke(); c.setLineDash([]); }
    if (!done && Math.floor(t * 2) % 2) { c.fillStyle = '#ffe066'; c.font = 'bold 22px sans-serif'; c.textAlign = 'center'; c.fillText('▼', cx, y - 6 + Math.sin(t * 5) * 3); }
  }
  function rocket(c, x, y, have, total, done, dt, t) {
    const cx = x + 24; let by = y + 40; const k = total ? have / total : 0;
    if (done) { by -= Math.max(0, dt - 1) * dt * 120; if (by < y - 900) return; }
    shadow(c, cx, y + 42, 30 * Math.max(0.2, 1 - (y + 40 - by) / 300));
    c.save(); c.translate(cx, by);
    if (done && dt > 0.6) { const f = Math.sin(t * 40) * 6; c.fillStyle = 'rgba(255,120,20,0.9)'; c.beginPath(); c.ellipse(0, 10, 14, 30 + f, 0, 0, Math.PI * 2); c.fill(); c.fillStyle = '#ffd23f'; c.beginPath(); c.ellipse(0, 6, 7, 16 + f, 0, 0, Math.PI * 2); c.fill(); }
    // Gerüst
    if (!done) { c.strokeStyle = '#777'; c.lineWidth = 3; c.beginPath(); c.moveTo(-34, 0); c.lineTo(-34, -110); c.moveTo(34, 0); c.lineTo(34, -110); for (let i = 1; i < 5; i++) { c.moveTo(-34, -i * 24); c.lineTo(34, -i * 24); } c.stroke(); }
    const ga = (a) => { c.globalAlpha = a ? 1 : 0.25; };
    ga(k > 0); poly(c, [[-16, -8], [-30, 4], [-16, -34]], '#e33', '#600'); poly(c, [[16, -8], [30, 4], [16, -34]], '#e33', '#600');
    ga(k > 0.26); rrect(c, -16, -70, 32, 64, 8, '#e8eef6', '#556', 2);
    ga(k > 0.51); circle(c, 0, -48, 9, '#4de3ff', '#334', 3); circle(c, -3, -51, 3, 'rgba(255,255,255,0.8)');
    ga(k > 0.76); poly(c, [[-16, -70], [0, -104], [16, -70]], '#e33', '#600');
    c.globalAlpha = 1; c.restore();
    if (!done && Math.floor(t * 2) % 2) { c.fillStyle = '#ffe066'; c.font = 'bold 22px sans-serif'; c.textAlign = 'center'; c.fillText('▼', cx, y - 70 + Math.sin(t * 5) * 3); }
  }
  function mama(c, g, t) {
    const sleep = g.hp <= 0;
    shadow(c, g.x, g.y, 34);
    if (Spr.has('pink')) Spr.draw(c, 'pink', sleep ? 0 : Math.floor(t * 6) % 5, g.x, g.y, 96, Math.sin(t * 0.5) > 0 ? 1 : -1);
    else { circle(c, g.x, g.y - 34, 30, '#ff8fc8', '#933', 2); circle(c, g.x + 10, g.y - 44, 4, '#111'); }
    if (sleep) { c.fillStyle = '#fff'; c.font = 'bold 22px sans-serif'; c.textAlign = 'center'; c.fillText('z z z', g.x + 30, g.y - 100 - Math.sin(t * 3) * 5); return; }
    // Herzen über der Mama
    for (let i = 0; i < g.maxHp; i++) heartShape(c, g.x - (g.maxHp - 1) * 9 + i * 18, g.y - 112, 7, i < g.hp ? '#ff3d6e' : 'rgba(0,0,0,0.35)', '#fff');
  }
  // kleines Symbol für ein Ziel (oben in der Leiste)
  function goalIcon(c, type, x, y, s, on, t) {
    const dim = on ? 1 : 0.35;
    c.globalAlpha = dim;
    if (type === 'stars' || type === 'thieves') star(c, x, y, 13 * s, 6 * s, on ? '#ffe066' : '#222', '#fff');
    else if (type === 'eggs') egg(c, x, y, 1.1 * s, t);
    else if (type === 'parts') gear(c, x, y, 1.1 * s, on ? t : 0, on ? '#c9d3e0' : '#666');
    else if (type === 'rescue') { if (Spr.has('dino')) Spr.draw(c, 'dino', 0, x, y + 12 * s, 28 * s, 1); else circle(c, x, y, 9 * s, '#7ad36b'); if (!on) { c.globalAlpha = 1; c.strokeStyle = '#888'; c.lineWidth = 2; for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(x + i * 7 * s, y - 12 * s); c.lineTo(x + i * 7 * s, y + 12 * s); c.stroke(); } } }
    else if (type === 'ball') { c.globalAlpha = 1; ball(c, { x, y, vx: 0, vy: 0 }, t); if (!on) { c.globalAlpha = 0.6; circle(c, x, y, 14, '#333'); } }
    else if (type === 'lights') { if (on) { c.fillStyle = '#ff7a1a'; c.beginPath(); c.ellipse(x, y, 7 * s, 12 * s, 0, 0, Math.PI * 2); c.fill(); c.fillStyle = '#ffd23f'; c.beginPath(); c.ellipse(x, y + 3, 3.5 * s, 6 * s, 0, 0, Math.PI * 2); c.fill(); } else { rrect(c, x - 3, y - 6, 6, 16, 2, '#6b4a2b'); } }
    else if (type === 'waves') { c.fillStyle = on ? '#3fd34a' : '#555'; c.beginPath(); c.moveTo(x - 11 * s, y - 11 * s); c.lineTo(x + 11 * s, y - 11 * s); c.lineTo(x + 11 * s, y); c.quadraticCurveTo(x + 9 * s, y + 10 * s, x, y + 14 * s); c.quadraticCurveTo(x - 9 * s, y + 10 * s, x - 11 * s, y); c.closePath(); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke(); if (on) { c.fillStyle = '#fff'; c.font = `bold ${14 * s}px sans-serif`; c.textAlign = 'center'; c.fillText('✔', x, y + 5 * s); } }
    else if (type === 'paint') { c.fillStyle = on ? '#ff6fa8' : '#666'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * 0.628, r = (i % 2 ? 9 : 12) * s; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.fill(); circle(c, x - 3, y - 3, 3 * s, 'rgba(255,255,255,0.5)'); }
    else if (type === 'herd') { if (Spr.has('dino')) Spr.draw(c, 'dino', 0, x, y + 12 * s, 28 * s, 1); else circle(c, x, y, 9 * s, '#7ad36b'); }
    else if (type === 'targets') { for (const [r, col] of [[12, '#e33'], [8, '#fff'], [4, '#e33']]) circle(c, x, y, r * s, on ? col : '#777'); }
    else if (type === 'gems') { c.fillStyle = '#4de3ff'; c.beginPath(); c.moveTo(x, y - 12 * s); c.lineTo(x + 10 * s, y); c.lineTo(x, y + 12 * s); c.lineTo(x - 10 * s, y); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.stroke(); }
    else if (type === 'fossil') { c.globalAlpha = 1; bone(c, x, y, 0.9 * s, -0.5); if (!on) { c.globalAlpha = 0.55; circle(c, x, y, 16 * s, '#333'); } }
    else if (type === 'treasure') { c.globalAlpha = 1; chest(c, x, y + 4 * s, 1.05 * s, t, on); if (!on) { c.globalAlpha = 0.55; circle(c, x, y, 16 * s, '#333'); } }
    else if (type === 'race') { c.fillStyle = on ? '#fff' : '#222'; c.fillRect(x - 12 * s, y - 10 * s, 24 * s, 20 * s); c.fillStyle = '#111'; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2) c.fillRect(x - 12 * s + i * 6 * s, y - 10 * s + j * 6.7 * s, 6 * s, 6.7 * s); c.strokeStyle = '#555'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 12 * s, y - 10 * s); c.lineTo(x - 12 * s, y + 16 * s); c.stroke(); }
    else if (type === 'escape') { for (let i = 3; i > 0; i--) { c.fillStyle = `hsla(${(t * 120 + i * 40) % 360},90%,${50 + i * 8}%,0.9)`; c.beginPath(); c.ellipse(x, y, 4 * i * s, 5 * i * s, 0, 0, Math.PI * 2); c.fill(); } }
    c.globalAlpha = 1;
  }
  // große Auftrags-Karte am Level-Anfang: nur Bilder, keine Worte
  function mission(c, goal, cx, cy, a, t, info) {
    if (a <= 0 || goal === 'boss') return;
    c.save(); c.globalAlpha = Math.min(1, a);
    rrect(c, cx - 230, cy - 70, 460, 140, 22, 'rgba(255,250,235,0.96)', '#8b5a2b', 5);
    const arrow = (x) => { c.fillStyle = '#e33'; c.beginPath(); c.moveTo(x - 18, cy - 10); c.lineTo(x + 4, cy - 10); c.lineTo(x + 4, cy - 22); c.lineTo(x + 24, cy); c.lineTo(x + 4, cy + 22); c.lineTo(x + 4, cy + 10); c.lineTo(x - 18, cy + 10); c.closePath(); c.fill(); };
    const num = (x, txt) => { c.fillStyle = '#333'; c.font = 'bold 34px sans-serif'; c.textAlign = 'center'; c.fillText(txt, x, cy + 12); };
    const portalIcon = (x) => { for (let i = 3; i > 0; i--) { c.fillStyle = `hsla(${(t * 120 + i * 40) % 360},90%,${50 + i * 8}%,0.9)`; c.beginPath(); c.ellipse(x, cy, 8 + i * 7, 12 + i * 9, 0, 0, Math.PI * 2); c.fill(); } };
    const heroP = (x, y, s, hero, moving, extra) => { c.save(); c.translate(x, y); c.scale(s, s); hero_(c, 0, 0, Object.assign({ hero, fx: 1, moving, atkT: 0, inv: 0 }, extra || {}), t); c.restore(); };
    const n = info.need;
    if (goal === 'stars') { for (let i = 0; i < Math.min(n, 5); i++) star(c, cx - 150 + i * 44, cy, 18, 8, '#ffe066', '#c79100'); arrow(cx + 60); portalIcon(cx + 150); }
    else if (goal === 'eggs' || goal === 'parts') {
      heroP(cx - 160, cy + 44, 0.62, info.hero, true);
      if (goal === 'eggs') egg(c, cx - 160 + 4, cy - 50 + Math.sin(t * 6) * 3, 1.4, t); else gear(c, cx - 156, cy - 50, 1.4, t * 2);
      num(cx - 80, '×' + n); arrow(cx + 0);
      if (goal === 'eggs') nest(c, cx + 100, cy - 30, Math.floor(t * 1.5) % (n + 1), n, false, 0, t); else { c.save(); c.translate(cx + 120, cy + 40); c.scale(0.55, 0.55); rocket(c, -24, -40, Math.floor(t * 1.5) % (n + 1), n, false, 0, t); c.restore(); }
    }
    else if (goal === 'fossil') { c.save(); c.translate(cx - 200, cy - 60); dig(c, 0, 0, 3, t); c.restore(); c.font = 'bold 40px sans-serif'; c.fillStyle = '#333'; c.textAlign = 'center'; c.fillText('⚔', cx - 120, cy + 14); bone(c, cx - 60, cy, 1.3, -0.4); num(cx + 10, '×' + n); arrow(cx + 70); c.save(); c.translate(cx + 160, cy + 20); c.scale(0.55, 0.55); museum(c, -24, -44, Math.floor(t * 1.5) % (n + 1), n, false, t); c.restore(); }
    else if (goal === 'treasure') { heroP(cx - 160, cy + 44, 0.62, info.hero, true); chest(c, cx - 156, cy - 44 + Math.sin(t * 6) * 3, 1.3, t); num(cx - 80, '×' + n); arrow(cx + 0); c.save(); c.translate(cx + 110, cy + 10); c.scale(0.6, 0.6); ship(c, -24, -40, Math.floor(t * 1.5) % (n + 1), n, false, t); c.restore(); }
    else if (goal === 'rescue') { cage(c, cx - 190, cy - 26, 3, t, 'baby'); num(cx - 100, '×' + n); arrow(cx - 20); heartShape(c, cx + 70, cy, 22, '#ff3d6e', '#fff'); pet(c, cx + 140, cy + 24, 'baby', t, true); pet(c, cx + 180, cy + 24, 'trici', t + 1, true); }
    else if (goal === 'ball') { ball(c, { x: cx - 160, y: cy, vx: 0, vy: 0 }, t); arrow(cx - 80); rrect(c, cx - 30, cy - 40, 90, 70, 4, 'rgba(255,255,255,0.4)', '#333', 4); c.save(); c.beginPath(); c.rect(cx - 30, cy - 40, 90, 70); c.clip(); for (let i = 0; i < 90; i += 10) { c.strokeStyle = '#888'; c.lineWidth = 1; c.beginPath(); c.moveTo(cx - 30 + i, cy - 40); c.lineTo(cx - 30 + i, cy + 30); c.moveTo(cx - 30, cy - 40 + i); c.lineTo(cx + 60, cy - 40 + i); c.stroke(); } c.restore(); ball(c, { x: cx + 15, y: cy - 5 + Math.abs(Math.sin(t * 3)) * 10, vx: 0, vy: 0 }, t); num(cx + 130, '×' + n); }
    else if (goal === 'lights') { rrect(c, cx - 215, cy - 58, 170, 116, 14, '#111'); torch(c, cx - 180, cy - 24, false, t); torch(c, cx - 120, cy - 24, false, t); arrow(cx - 10); rrect(c, cx + 40, cy - 58, 170, 116, 14, '#2a1a08'); torch(c, cx + 70, cy - 24, true, t); torch(c, cx + 130, cy - 24, true, t); }
    else if (goal === 'thieves') { ENEMY_DRAW.dieb(c, { x: cx - 160, y: cy + 36, fx: 1, id: 1, state: 'run' }, t); num(cx - 90, '×' + n); c.font = 'bold 40px sans-serif'; c.fillStyle = '#333'; c.fillText('⚔', cx - 20, cy + 14); arrow(cx + 50); star(c, cx + 150, cy, 22, 10, '#ffe066', '#c79100'); }
    else if (goal === 'waves') { mama(c, { x: cx - 140, y: cy + 50, hp: 3, maxHp: 3 }, t); goalIcon(c, 'waves', cx - 75, cy + 30, 1.4, true, t); for (let i = 0; i < 3; i++) { ENEMY_DRAW.schrottbot(c, { x: cx + 20 + i * 60, y: cy + 30, fx: -1, id: i }, t); } c.strokeStyle = '#e33'; c.lineWidth = 6; c.beginPath(); c.moveTo(cx, cy - 40); c.lineTo(cx + 180, cy + 40); c.stroke(); num(cx + 200, '×' + n); }
    else if (goal === 'race') { heroP(cx - 170, cy + 44, 0.6, info.hero, true); ENEMY_DRAW.renner(c, { x: cx - 110, y: cy + 50, fx: 1, id: 1, state: 'walk' }, t); arrow(cx - 20); portalIcon(cx + 60); goalIcon(c, 'race', cx + 150, cy, 1.6, true, t); }
    else if (goal === 'escape') { ENEMY_DRAW.riese(c, { x: cx - 150, y: cy + 58, fx: 1, id: 1, state: 'walk' }, t, 0.5); heroP(cx - 60, cy + 44, 0.6, info.hero, true); arrow(cx + 40); portalIcon(cx + 150); }
    else if (goal === 'paint') { for (let i = 0; i < 3; i++) { paintTile(c, cx - 200 + i * 50, cy - 24, 0, null, t); } arrow(cx - 20); heroP(cx + 50, cy + 44, 0.6, info.hero, true); for (let i = 0; i < 3; i++) paintTile(c, cx + 80 + i * 44, cy - 24, 1, ['#ff6fa8', '#3fd34a', '#3a7bff'][i], t); }
    else if (goal === 'herd') { pet(c, cx - 190, cy + 24, 'baby', t, false); pet(c, cx - 150, cy + 24, 'trici', t, false); num(cx - 90, '×' + n); arrow(cx - 20); heroP(cx + 50, cy + 44, 0.6, info.hero, true); for (let i = 0; i < 3; i++) pet(c, cx + 90 + i * 22, cy + 40, i % 2 ? 'trici' : 'baby', t + i, true); nest(c, cx + 140, cy - 34, 2, 2, true, 9, t); }
    else if (goal === 'targets') { target(c, cx - 200, cy - 30, false, t); target(c, cx - 150, cy - 30, false, t); num(cx - 80, '×' + n); arrow(cx); target(c, cx + 60, cy - 30, true, t); c.fillStyle = '#333'; c.font = 'bold 40px sans-serif'; c.textAlign = 'center'; c.fillText('⚔', cx + 160, cy + 14); }
    else if (goal === 'gems') { for (let i = 0; i < 3; i++) goalIcon(c, 'gems', cx - 180 + i * 34, cy, 1.6, true, t); num(cx - 40, '×' + n); arrow(cx + 50); portalIcon(cx + 150); }
    c.restore();
  }
  // Dunkelheit: nur Licht um die Helden, Fackeln, Lava und Portal
  let darkCv = null;
  // Dunkelheit: in halber Auflösung, Lichter als fertiges Kreis-Bild (viel schneller als Verläufe pro Bild)
  let lightImg = null;
  let warmImg = null;
  function darkness(c, lights, alpha) {
    const DW = VIEW_W / 2, DH = VIEW_H / 2;
    if (!darkCv) { darkCv = document.createElement('canvas'); darkCv.width = DW; darkCv.height = DH; }
    if (!lightImg) { lightImg = document.createElement('canvas'); lightImg.width = lightImg.height = 128; const l = lightImg.getContext('2d'), g = l.createRadialGradient(64, 64, 16, 64, 64, 64); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); l.fillStyle = g; l.fillRect(0, 0, 128, 128); }
    const d = darkCv.getContext('2d');
    d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, DW, DH);
    d.fillStyle = `rgba(4,4,16,${alpha})`; d.fillRect(0, 0, DW, DH);
    d.globalCompositeOperation = 'destination-out';
    for (const [x, y, r] of lights) {
      if (x < -r || y < -r || x > VIEW_W + r || y > VIEW_H + r) continue;
      d.drawImage(lightImg, (x - r) / 2, (y - r) / 2, r, r);
    }
    d.globalCompositeOperation = 'source-over';
    c.drawImage(darkCv, 0, 0, VIEW_W, VIEW_H);
    // Fackeln und Lava werfen warmes, flackerndes Licht
    if (!warmImg) { warmImg = document.createElement('canvas'); warmImg.width = warmImg.height = 128; const l = warmImg.getContext('2d'), g = l.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,150,50,0.55)'); g.addColorStop(0.5, 'rgba(255,110,30,0.2)'); g.addColorStop(1, 'rgba(255,90,20,0)'); l.fillStyle = g; l.fillRect(0, 0, 128, 128); }
    if (!window.LOWFX && lights.some(q => q[3])) { c.save(); c.globalCompositeOperation = 'lighter';
    for (const [x, y, r, w] of lights) { if (!w || x < -r || y < -r || x > VIEW_W + r || y > VIEW_H + r) continue; const rr = w === 1 ? r * 0.75 : r * 1.3; c.globalAlpha = w === 1 ? 0.35 : 0.22; c.drawImage(warmImg, x - rr, y - rr, rr * 2, rr * 2); }
    c.restore(); }
  }
  // Neue Gegner
  ENEMY_DRAW.dieb = function (c, e, t) {
    const run = e.state === 'run', tired = e.state === 'tired', wob = run ? -Math.abs(Math.sin(t * 22 + e.id)) * 4 : 0;
    shadow(c, e.x, e.y, 15);
    // Sack mit Stern auf dem Rücken
    const fx = e.fx || 1, sx = e.x - fx * 20, sy = e.y - 34 + wob;
    circle(c, sx, sy, 15, '#b5884a', '#5a3a1a', 2); c.save(); c.shadowColor = '#ffe066'; c.shadowBlur = 12; star(c, sx, sy - 16, 12, 5, '#ffe066', '#c79100'); c.restore();
    if (!kbot(c, 'kbotyellow', e, t * (run ? 2 : 1), 40, wob)) { rrect(c, e.x - 14, e.y - 36 + wob, 28, 30, 8, '#e0b030', '#5a4210', 2); circle(c, e.x + fx * 4, e.y - 26 + wob, 4, '#f33'); }
    // Augenbinde wie ein Räuber
    rrect(c, e.x - 16, e.y - 29 + wob, 32, 6, 3, 'rgba(20,20,20,0.85)');
    if (tired) { c.fillStyle = '#7cf'; for (let i = 0; i < 2; i++) { const yy = e.y - 50 + ((t * 30 + i * 12) % 20); c.beginPath(); c.ellipse(e.x + 14 + i * 6, yy, 3, 5, 0, 0, Math.PI * 2); c.fill(); } c.fillStyle = '#fff'; c.font = 'bold 16px sans-serif'; c.textAlign = 'center'; c.fillText('💦', e.x - 12, e.y - 48); }
    if (run) for (let i = 0; i < 3; i++) { c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 2; c.beginPath(); c.moveTo(e.x - fx * (22 + i * 6), e.y - 10 - i * 8); c.lineTo(e.x - fx * (34 + i * 6), e.y - 10 - i * 8); c.stroke(); }
  };
  ENEMY_DRAW.torwart = function (c, e, t) {
    shadow(c, e.x, e.y, 20);
    if (!kbot(c, 'kbotblue', e, t, 50, Math.sin(t * 8) * 2)) rrect(c, e.x - 18, e.y - 46, 36, 42, 8, '#3a7bff', '#123', 2);
    // Handschuhe
    for (const s of [-1, 1]) circle(c, e.x + s * 26, e.y - 30 + Math.sin(t * 6 + s) * 4, 9, '#3fd34a', '#163', 2);
    if (e.state === 'dizzy') for (let i = 0; i < 3; i++) { const a = t * 6 + i * 2.1; star(c, e.x + Math.cos(a) * 22, e.y - 58 + Math.sin(a) * 6, 6, 2.5, '#ffe066'); }
  };
  ENEMY_DRAW.riese = function (c, e, t, sc) {
    const s = sc || 1, sleep = e.state === 'sleep', stun = e.stunT > (Game.G ? Game.G.time : 0);
    shadow(c, e.x, e.y, 50 * s);
    const h = 120 * s, wob = sleep ? 0 : Math.abs(Math.sin(t * 5)) * 4 * s;
    if (!kbot(c, 'kbotgreen', Object.assign({}, e, { y: e.y - wob }), sleep ? 0 : t * 0.6, h)) rrect(c, e.x - 50 * s, e.y - h, 100 * s, h, 14, '#4a8a3a', '#122', 3);
    // Dampf aus dem Kopf
    if (!sleep) for (let i = 0; i < 3; i++) { const k = (t * 0.8 + i / 3) % 1; c.globalAlpha = 0.5 * (1 - k); circle(c, e.x - 10 * s + i * 10 * s, e.y - h - 10 - k * 40 * s, (6 + k * 12) * s, '#ddd'); } c.globalAlpha = 1;
    if (sleep) { c.fillStyle = '#fff'; c.font = `bold ${Math.round(26 * s)}px sans-serif`; c.textAlign = 'center'; c.fillText('z Z z', e.x + 40 * s, e.y - h - 10 - Math.sin(t * 3) * 6); }
    if (stun) for (let i = 0; i < 3; i++) { const a = t * 5 + i * 2.1; star(c, e.x + Math.cos(a) * 40 * s, e.y - h + Math.sin(a) * 10, 8, 3.5, '#ffe066'); }
  };
  const hero_ = (c, x, y, p, t) => hero(c, x, y, p, t);
  // Nahkampf-Hieb: leuchtender Bogen (Schwert) bzw. zuschnappendes Maul (Biss)
  const SLASH_COL = { mecha: ['#bff', '#2ee'], rex: ['#fff', '#ffb02e'], dino: ['#fff3a0', '#ff7a1a'], robo: ['#fff', '#f6d743'] };
  function slash(c, q, hero) {
    const k = q.t / 0.26, a = 1 - k, col = SLASH_COL[hero] || SLASH_COL.mecha;
    c.save(); c.globalAlpha = Math.max(0, a);
    if (q.bite) {
      // zwei Zahnreihen schnappen zu
      const d = 26 * (1 - Math.min(1, k * 2.2));
      c.translate(q.x, q.y); c.rotate(q.a);
      for (const s of [-1, 1]) {
        c.fillStyle = col[0]; c.strokeStyle = col[1]; c.lineWidth = 2;
        c.beginPath(); c.moveTo(-26, s * (d + 4)); c.quadraticCurveTo(0, s * (d + 18), 26, s * (d + 4));
        for (let i = 4; i >= 0; i--) { const x = -22 + i * 11; c.lineTo(x + 5, s * (d + 4)); c.lineTo(x, s * d - s * 2); }
        c.closePath(); c.fill(); c.stroke();
      }
      if (k < 0.5) star(c, 0, 0, 22 * (1 - k), 8, 'rgba(255,255,255,0.8)');
    } else {
      // großer Sichel-Bogen um den Helden
      const r = 44 + k * 16, a0 = q.a - 1.25, a1 = q.a - 1.25 + Math.min(1, k * 3) * 2.5;
      c.translate(q.px, q.py);
      c.shadowColor = col[1]; c.shadowBlur = 18;
      c.strokeStyle = col[1]; c.lineWidth = 16; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, r, a0, a1); c.stroke();
      c.strokeStyle = col[0]; c.lineWidth = 6; c.beginPath(); c.arc(0, 0, r, a0, a1); c.stroke();
      c.shadowBlur = 0; c.lineCap = 'butt';
    }
    c.restore();
  }
  function hitRing(c, q) {
    const k = q.t / 0.3;
    c.save(); c.globalAlpha = 1 - k;
    c.strokeStyle = '#fff'; c.lineWidth = 5 * (1 - k) + 1; c.beginPath(); c.arc(q.x, q.y, 10 + k * 34, 0, Math.PI * 2); c.stroke();
    star(c, q.x, q.y, 20 * (1 - k) + 6, 8 * (1 - k) + 3, '#ffe066', '#fff');
    c.restore();
  }
  // ======== Malen, Zielscheiben, neue Gegner, Riff ========
  function paintTile(c, x, y, v, col, t) {
    if (!v) { c.save(); c.fillStyle = 'rgba(70,110,200,0.14)'; c.fillRect(x + 4, y + 4, TILE - 8, TILE - 8); c.setLineDash([5, 5]); c.strokeStyle = 'rgba(50,90,180,0.55)'; c.lineWidth = 2; c.strokeRect(x + 5, y + 5, TILE - 10, TILE - 10); c.restore(); circle(c, x + 24, y + 24, 3, 'rgba(50,90,180,0.45)'); return; }
    c.save(); c.globalAlpha = 0.85; c.fillStyle = col;
    // Farbklecks
    c.beginPath(); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, r = 22 + ((x * 7 + y * 13 + i * 5) % 7) - 3; c.lineTo(x + 24 + Math.cos(a) * r, y + 24 + Math.sin(a) * r); } c.closePath(); c.fill();
    c.globalAlpha = 0.35; circle(c, x + 17, y + 17, 6, '#fff'); c.restore();
  }
  function target(c, x, y, hit, t) {
    shadow(c, x + 24, y + 44, 16);
    rrect(c, x + 21, y + 26, 6, 18, 2, '#6b4a2b');
    c.save(); c.translate(x + 24, y + 18);
    if (hit) { c.scale(1, 0.35); c.translate(0, 30); }
    for (const [r, col] of [[18, '#e33'], [13, '#fff'], [8, '#e33'], [3, '#fff']]) circle(c, 0, 0, r, col, r === 18 ? '#600' : null, 2);
    c.restore();
    if (hit) { c.fillStyle = '#3fd34a'; c.font = 'bold 22px sans-serif'; c.textAlign = 'center'; c.fillText('✔', x + 24, y + 6); }
  }
  Object.assign(ENEMY_DRAW, {
    qualle(c, e, t) {
      const fy = e.y - 34 + Math.sin(t * 3 + e.id) * 8;
      shadow(c, e.x, e.y, 10);
      c.strokeStyle = '#c9b2ff'; c.lineWidth = 3; c.lineCap = 'round';
      for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(e.x + i * 5, fy + 4); c.quadraticCurveTo(e.x + i * 6 + Math.sin(t * 6 + i) * 6, fy + 16, e.x + i * 5, fy + 26); c.stroke(); }
      c.lineCap = 'butt';
      c.fillStyle = 'rgba(190,140,255,0.85)'; c.beginPath(); c.ellipse(e.x, fy, 17, 14, 0, Math.PI, 0); c.lineTo(e.x + 17, fy + 4); c.lineTo(e.x - 17, fy + 4); c.fill();
      c.strokeStyle = '#5a3a99'; c.lineWidth = 2; c.stroke(); gloss(c, e.x - 6, fy - 7, 5, 3);
      rrect(c, e.x - 10, fy - 4, 20, 6, 3, '#333'); angry(c, e.x, fy - 1, 5, 2.6);
    },
    krabbe(c, e, t) {
      const step = Math.sin(t * 14 + e.id) * 3;
      shadow(c, e.x, e.y, 20);
      c.strokeStyle = '#7a1f17'; c.lineWidth = 3;
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(e.x + s * 10, e.y - 12); c.lineTo(e.x + s * (18 + i * 4), e.y - 6 + (i % 2 ? step : -step)); c.lineTo(e.x + s * (20 + i * 4), e.y); c.stroke(); }
      c.fillStyle = '#e8562f'; c.beginPath(); c.ellipse(e.x, e.y - 16, 18, 12, 0, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#5a120c'; c.lineWidth = 2; c.stroke();
      rrect(c, e.x - 12, e.y - 22, 24, 7, 3, '#9aa7b8', '#333', 1.5); gloss(c, e.x - 7, e.y - 22, 5, 2);
      for (const s of [-1, 1]) { const o = Math.sin(t * 8 + s) * 0.3; c.save(); c.translate(e.x + s * 20, e.y - 24); c.rotate(s * (0.4 + o)); circle(c, 0, -6, 8, '#e8562f', '#5a120c', 2); poly(c, [[-3, -14], [0, -6], [3, -14]], '#5a120c'); c.restore(); }
      for (const s of [-1, 1]) { rrect(c, e.x + s * 6 - 1.5, e.y - 34, 3, 10, 1, '#5a120c'); circle(c, e.x + s * 6, e.y - 35, 4, '#ff2a2a', '#000', 1); }
    },
    putzbot(c, e, t) {
      shadow(c, e.x, e.y, 16);
      if (!kbot(c, 'kbotblue', e, t, 38, Math.sin(t * 9 + e.id) * 1.5)) rrect(c, e.x - 14, e.y - 34, 28, 28, 8, '#3a7bff', '#123', 2);
      // Wischmopp
      const fx = e.fx || 1, w = Math.sin(t * 12) * 6;
      c.strokeStyle = '#8b5a2b'; c.lineWidth = 3; c.beginPath(); c.moveTo(e.x + fx * 10, e.y - 22); c.lineTo(e.x + fx * 26 + w, e.y - 2); c.stroke();
      c.fillStyle = '#eee'; for (let i = -3; i <= 3; i++) { c.beginPath(); c.ellipse(e.x + fx * 26 + w + i * 3, e.y, 2, 5, 0, 0, Math.PI * 2); c.fill(); }
      for (let i = 0; i < 3; i++) circle(c, e.x - fx * 14 + i * 4, e.y - 2 - ((t * 30 + i * 9) % 18), 3, 'rgba(160,220,255,0.7)');
    },
    krake(c, e, t) {
      const r = e.rage, fy = e.y - 70 + Math.sin(t * 2) * 6;
      shadow(c, e.x, e.y, 64);
      // Tentakel
      for (let i = 0; i < 8; i++) {
        const a = (i / 7 - 0.5) * 2.6, bx = e.x + Math.sin(a) * 40, by = fy + 26;
        c.strokeStyle = r ? '#a0306a' : '#6a3aa8'; c.lineWidth = 12 - Math.abs(i - 3.5); c.lineCap = 'round';
        c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo(bx + Math.sin(a) * 30 + Math.sin(t * 4 + i) * 14, by + 30, e.x + Math.sin(a) * 74 + Math.sin(t * 3 + i * 1.7) * 10, e.y - 4); c.stroke();
        for (let k = 1; k < 4; k++) circle(c, bx + Math.sin(a) * 12 * k, by + 9 * k, 2.5, '#e8d6ff');
      }
      c.lineCap = 'butt';
      c.fillStyle = r ? '#c0408a' : '#8a5ad6'; c.beginPath(); c.ellipse(e.x, fy - 10, 50, 46, 0, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#2a1050'; c.lineWidth = 4; c.stroke();
      gloss(c, e.x - 20, fy - 34, 14, 7);
      // Metall-Helm mit Bullaugen
      c.fillStyle = '#9aa7b8'; c.beginPath(); c.ellipse(e.x, fy - 34, 42, 20, 0, Math.PI, 0); c.fill(); c.strokeStyle = '#333'; c.lineWidth = 3; c.stroke();
      for (let i = -2; i <= 2; i++) circle(c, e.x + i * 15, fy - 40 + Math.abs(i) * 3, 4, '#4de3ff', '#333', 1.5);
      angry(c, e.x, fy - 4, 16, 8);
      if (e.state === 'charge') { c.globalAlpha = 0.5 + Math.sin(t * 30) * 0.3; circle(c, e.x, fy + 20, 16, '#5a2a8a'); c.globalAlpha = 1; }
    },
  });
  // ---- Stimmung: Wetter-Teilchen je Welt, Wasser-Glitzern, Vignette ----
  const AMB = { wueste: ['sand', 26], pirat: ['gull', 6], tempel: ['leaf', 14], wolken: ['twinkle', 22], wald: ['leaf', 18], lava: ['ember', 26], eis: ['snow', 40], burg: ['spark', 14], weltall: ['twinkle', 30], meer: ['bubble', 30], bonus: ['twinkle', 28] };
  let amb = [], ambKind = '', vig = null, ambCX = null, ambCY = 0;
  // Wolkenschatten ziehen langsam über den Boden (nur draußen bei Sonne), fertiges weiches Bild
  let cloudImg = null;
  // Sonnenstrahlen fallen schräg durch das Blätterdach (Dschungel, Tempel)
  let rayImg = null;
  function sunRays(c, world, t, camX) {
    if (world !== 'wald' && world !== 'tempel') return;
    if (!rayImg) { rayImg = document.createElement('canvas'); rayImg.width = 64; rayImg.height = 256; const q = rayImg.getContext('2d'); const g = q.createLinearGradient(0, 0, 64, 0); g.addColorStop(0, 'rgba(255,250,200,0)'); g.addColorStop(0.5, 'rgba(255,250,200,1)'); g.addColorStop(1, 'rgba(255,250,200,0)'); q.fillStyle = g; q.fillRect(0, 0, 64, 256); const f = q.createLinearGradient(0, 0, 0, 256); q.globalCompositeOperation = 'destination-in'; f.addColorStop(0, 'rgba(0,0,0,1)'); f.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = f; q.fillRect(0, 0, 64, 256); }
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) {
      const x = ((i * 290 + 120 - camX * 0.3) % (VIEW_W + 300) + VIEW_W + 300) % (VIEW_W + 300) - 150;
      c.globalAlpha = 0.26 + 0.08 * Math.sin(t * 0.6 + i * 1.9);
      c.save(); c.translate(x, -20); c.rotate(-0.42); c.drawImage(rayImg, -45 - i * 10, 0, 90 + i * 20, VIEW_H * 1.3); c.restore();
    }
    c.restore();
  }
  // Unterwasser: tanzende Lichtnetze auf dem Meeresboden
  let causImg = null;
  function caustics(c, t, camX, camY) {
    if (!causImg) { causImg = document.createElement('canvas'); causImg.width = causImg.height = 256; const q = causImg.getContext('2d'); q.strokeStyle = 'rgba(200,240,255,1)'; q.lineWidth = 2.2; let sd = 3; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 26; i++) { const x = r() * 256, y = r() * 256, rr = 14 + r() * 22; for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) { q.beginPath(); for (let k = 0; k <= 24; k++) { const a = k / 24 * Math.PI * 2, w = rr * (0.8 + 0.2 * Math.sin(a * 3 + i)); q.lineTo(x + ox + Math.cos(a) * w, y + oy + Math.sin(a) * w * 0.8); } q.stroke(); } } }
      // weichzeichnen (nur einmal beim Erstellen), damit die Lichtnetze sanft wirken
      try { const b = document.createElement('canvas'); b.width = b.height = 256; const bq = b.getContext('2d'); bq.filter = 'blur(1.6px)'; bq.drawImage(causImg, 0, 0); q.clearRect(0, 0, 256, 256); q.drawImage(b, 0, 0); q.globalAlpha = 0.5; q.drawImage(b, 0, 0); q.globalAlpha = 1; } catch (e) {}
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let L = 0; L < 1; L++) {
      const ox = (((L ? -t * 9 : t * 14) - camX) % 256 + 256) % 256, oy = (((L ? t * 6 : -t * 4) - camY) % 256 + 256) % 256;
      c.globalAlpha = 0.09 + 0.04 * Math.sin(t * 1.3 + L * 2);
      for (let x = -ox; x < VIEW_W; x += 256) for (let y = -oy; y < VIEW_H; y += 256) c.drawImage(causImg, x, y);
    }
    c.restore();
  }
  // Förderbänder und Strömungen bewegen sich sichtbar (Pfeile wandern in Laufrichtung)
  const beltCache = new Map();
  function belt(c, px, py, ch, deep, t) {
    const horiz = ch === '<' || ch === '>', d = ch === '>' || ch === '}' ? 1 : -1, key = ch + (+deep || 0);
    let cv = beltCache.get(key);
    if (!cv) { // Streifen mit 4 Pfeilen im Abstand 24, doppelt aufgelöst
      cv = document.createElement('canvas'); cv.width = (horiz ? 96 : 48) * 2; cv.height = (horiz ? 48 : 96) * 2; const q = cv.getContext('2d'); q.scale(2, 2);
      q.fillStyle = deep === 2 ? '#9fd2ff' : deep ? '#5fb8e8' : '#3a3f48'; q.fillRect(0, 0, horiz ? 96 : 48, horiz ? 48 : 96);
      if (deep === 2) { q.fillStyle = 'rgba(255,255,255,0.35)'; if (horiz) { q.fillRect(0, 8, 96, 3); q.fillRect(0, 37, 96, 3); } else { q.fillRect(8, 0, 3, 96); q.fillRect(37, 0, 3, 96); } }
      const col = deep === 2 ? '#ffffff' : horiz ? '#ffd23f' : 'rgba(255,255,255,0.85)';
      for (let k = 0; k < 4; k++) { if (horiz) { const ax = 12 + k * 24; poly(q, [[ax - d * 6, 14], [ax + d * 6, 24], [ax - d * 6, 34]], col); } else { const ay = 12 + k * 24; poly(q, [[14, ay - d * 6], [24, ay + d * 6], [34, ay - d * 6]], col); } }
      beltCache.set(key, cv);
    }
    const off = 24 - ((t * 40) % 24) * d; // 0..48 Versatz im Streifen
    const o = ((off % 24) + 24) % 24;
    if (horiz) c.drawImage(cv, o * 2, 6, 96, 84, px, py + 3, TILE, TILE - 6);
    else c.drawImage(cv, 0, o * 2, 96, 96, px, py, TILE, TILE);
  }
  function cloudShadows(c, world, t, camX, camY) {
    if (!['wald', 'wueste', 'pirat', 'tempel', 'eis', 'bonus'].includes(world)) return;
    if (!cloudImg) {
      cloudImg = document.createElement('canvas'); cloudImg.width = 256; cloudImg.height = 160; const q = cloudImg.getContext('2d');
      for (const [x, y, r] of [[90, 85, 60], [150, 70, 55], [190, 95, 45], [60, 100, 40], [130, 110, 50]]) {
        const g = q.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(0,0,30,0.5)'); g.addColorStop(0.6, 'rgba(0,0,30,0.35)'); g.addColorStop(1, 'rgba(0,0,30,0)');
        q.fillStyle = g; q.fillRect(0, 0, 256, 160);
      }
    }
    const span = VIEW_W + 1400;
    c.save(); c.globalAlpha = world === 'eis' ? 0.12 : 0.16;
    for (let i = 0; i < 3; i++) {
      const wx = ((t * 22 + i * 620 - camX * 0.9) % span + span) % span - 700, wy = ((i * 260 + 90 - camY * 0.9 + t * 6) % (VIEW_H + 500) + VIEW_H + 500) % (VIEW_H + 500) - 300;
      c.drawImage(cloudImg, wx, wy, 520 + i * 60, 320 + i * 40);
    }
    c.restore();
  }
  function ambience(c, world, dt, t, camX, camY) {
    const def = AMB[world]; if (!def) return;
    if (ambKind !== world) { ambKind = world; amb = []; for (let i = 0; i < def[1]; i++) amb.push({ x: Math.random() * VIEW_W, y: Math.random() * VIEW_H, s: Math.random(), p: Math.random() * 6.28 }); }
    const k = def[0];
    // Teilchen bewegen sich ein wenig mit der Kamera mit (wirken wie in der Welt, nicht auf dem Bildschirm)
    let mx = 0, my = 0; if (ambCX !== null) { mx = camX - ambCX; my = camY - ambCY; if (Math.abs(mx) > 200 || Math.abs(my) > 200) mx = my = 0; } ambCX = camX; ambCY = camY;
    const half = !!window.LOWFX; let qi = 0;
    for (const q of amb) {
      if (half && (qi++ & 1)) continue;
      q.p += dt; q.x -= mx * (0.4 + q.s * 0.5); q.y -= my * (0.4 + q.s * 0.5);
      if (k === 'leaf') { q.x += (30 + q.s * 30) * dt; q.y += (25 + q.s * 20) * dt; }
      else if (k === 'ember') { q.y -= (30 + q.s * 50) * dt; q.x += Math.sin(q.p * 2) * 20 * dt; }
      else if (k === 'snow') { q.y += (30 + q.s * 40) * dt; q.x += Math.sin(q.p) * 25 * dt; }
      else if (k === 'bubble') { q.y -= (40 + q.s * 50) * dt; q.x += Math.sin(q.p * 3) * 15 * dt; }
      else if (k === 'spark') { q.y += (60 + q.s * 60) * dt; }
      else if (k === 'sand') { q.x += (160 + q.s * 140) * dt; q.y += Math.sin(q.p * 2) * 10 * dt; }
      else if (k === 'gull') { q.x += (40 + q.s * 30) * dt; q.y += Math.sin(q.p) * 8 * dt; }
      if (q.y > VIEW_H + 10) { q.y = -10; q.x = Math.random() * VIEW_W; } if (q.y < -10) { q.y = VIEW_H + 10; q.x = Math.random() * VIEW_W; }
      if (q.x > VIEW_W + 10) q.x = -10; if (q.x < -10) q.x = VIEW_W + 10;
      c.globalAlpha = 0.55 + q.s * 0.35;
      if (k === 'leaf') { c.fillStyle = q.s > 0.5 ? '#5fbf3a' : '#e6a42e'; c.beginPath(); c.ellipse(q.x, q.y, 6, 3, q.p * 2, 0, Math.PI * 2); c.fill(); }
      else if (k === 'ember') { circle(c, q.x, q.y, 1.5 + q.s * 2.5, q.s > 0.5 ? '#ffb02e' : '#ff5a1a'); }
      else if (k === 'snow') { circle(c, q.x, q.y, 1.5 + q.s * 2.5, '#fff'); }
      else if (k === 'bubble') { c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 1.5; c.beginPath(); c.arc(q.x, q.y, 2 + q.s * 5, 0, Math.PI * 2); c.stroke(); }
      else if (k === 'spark') { c.strokeStyle = '#ffd23f'; c.lineWidth = 2; c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(q.x - 2, q.y - 8); c.stroke(); }
      else if (k === 'sand') { c.strokeStyle = 'rgba(230,200,140,0.8)'; c.lineWidth = 1.5 + q.s; c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(q.x - 14 - q.s * 10, q.y); c.stroke(); }
      else if (k === 'gull') { const w = Math.sin(q.p * 7) * 5; c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(q.x - 10, q.y - w); c.quadraticCurveTo(q.x - 5, q.y - 6, q.x, q.y); c.quadraticCurveTo(q.x + 5, q.y - 6, q.x + 10, q.y - w); c.stroke(); }
      else if (k === 'twinkle') { const a = (Math.sin(q.p * 3) + 1) / 2; c.globalAlpha = a; star(c, q.x, q.y, 2 + q.s * 3, 1, '#fff'); }
    }
    c.globalAlpha = 1;
    if (world === 'meer') { // Lichtstrahlen von oben
      c.save(); c.globalAlpha = 0.07; c.fillStyle = '#fff';
      for (let i = 0; i < 4; i++) { const x = ((i * 300 + t * 20 - camX * 0.2) % (VIEW_W + 300)) - 150; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 80, 0); c.lineTo(x + 220, VIEW_H); c.lineTo(x + 120, VIEW_H); c.fill(); }
      c.restore(); c.fillStyle = 'rgba(20,90,160,0.12)'; c.fillRect(0, 0, VIEW_W, VIEW_H);
    }
    if (world === 'lava') { c.fillStyle = 'rgba(255,90,20,0.05)'; c.fillRect(0, 0, VIEW_W, VIEW_H); }
  }
  function vignette(c) {
    if (!vig) { vig = document.createElement('canvas'); vig.width = VIEW_W; vig.height = VIEW_H; const v = vig.getContext('2d'); const g = v.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.45, VIEW_W / 2, VIEW_H / 2, VIEW_W * 0.62); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.32)'); v.fillStyle = g; v.fillRect(0, 0, VIEW_W, VIEW_H); }
    c.drawImage(vig, 0, 0);
  }
  // bewegtes Glitzern auf Wasser / Blasen auf Lava (nur sichtbare Felder)
  // rollende Steinkugel (Tempel)
  function boulder(c, x, y, t, v) {
    shadow(c, x, y + 14, 18);
    const g = c.createRadialGradient(x - 6, y - 8, 3, x, y, 20); g.addColorStop(0, '#c9b896'); g.addColorStop(0.6, '#8a7a5a'); g.addColorStop(1, '#4a3f2a');
    circle(c, x, y - 4, 18, g, '#2a2418', 2.5);
    const a = t * (v > 0 ? 9 : -9); c.strokeStyle = 'rgba(40,30,15,0.6)'; c.lineWidth = 2;
    for (let k = 0; k < 3; k++) { const b = a + k * 2.1; c.beginPath(); c.moveTo(x + Math.cos(b) * 6, y - 4 + Math.sin(b) * 6); c.lineTo(x + Math.cos(b) * 15, y - 4 + Math.sin(b) * 15); c.stroke(); }
    c.fillStyle = 'rgba(200,180,140,0.5)'; for (let k = 0; k < 3; k++) circle(c, x - Math.sign(v || 1) * (22 + k * 8), y + 10 - k * 3, 4 - k, 'rgba(200,180,140,0.5)');
  }
  // Steinkopf an der Wand, rollt Kugeln (Mund glüht kurz vorher)
  function stoneHead(c, x, y, d, glow, t) {
    rrect(c, x + 2, y + 2, TILE - 4, TILE - 4, 6, '#9a8660', '#5a4a30', 2.5);
    const f = d === '(' ? 1 : d === ')' ? -1 : 0;
    // Augen + Mund in Rollrichtung
    const cx = x + 24 + f * 6, cy = y + 22 + (d === '!' ? 6 : 0);
    rrect(c, cx - 14, cy - 12, 10, 6, 2, '#3a2f1e'); rrect(c, cx + 4, cy - 12, 10, 6, 2, '#3a2f1e');
    if (glow) { circle(c, cx - 9, cy - 9, 2.5, '#7dff6a'); circle(c, cx + 9, cy - 9, 2.5, '#7dff6a'); }
    const mo = glow ? 9 + Math.sin(t * 30) * 2 : 6;
    c.fillStyle = glow ? '#3a1a0a' : '#3a2f1e'; c.beginPath(); c.ellipse(cx, cy + 6, 11, mo / 2 + 2, 0, 0, Math.PI * 2); c.fill();
    if (glow) { c.fillStyle = 'rgba(255,140,40,0.6)'; c.beginPath(); c.ellipse(cx, cy + 6, 7, mo / 2, 0, 0, Math.PI * 2); c.fill(); }
    if (glow) for (let k = 0; k < 3; k++) circle(c, cx + f * 20 + U.rand(-4, 4), cy + 10 + U.rand(-4, 4), 2, 'rgba(180,160,120,0.7)');
  }
  // Sprung-Pilz: wirft die Helden über die Wolken-Lücke
  function jumpPad(c, x, y, t, sq) {
    const cx = x + 24, cy = y + 34, k = sq > 0 ? 1 - sq * 0.4 : 1 + Math.sin(t * 4 + x) * 0.04;
    shadow(c, cx, cy + 8, 18);
    rrect(c, cx - 7, cy - 10, 14, 16, 5, '#f4ecd8', '#8a7a5a', 2);
    c.save(); c.translate(cx, cy - 10); c.scale(1 / k, k);
    c.fillStyle = '#e8413a'; c.beginPath(); c.ellipse(0, 0, 20, 14, 0, Math.PI, 0); c.closePath(); c.fill(); c.strokeStyle = '#6a1a14'; c.lineWidth = 2.5; c.stroke();
    circle(c, -9, -6, 3.5, '#fff'); circle(c, 6, -9, 4, '#fff'); circle(c, 12, -3, 2.5, '#fff');
    c.restore();
    c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 2; const a = (t * 2 + x) % 1;
    c.globalAlpha = 1 - a; c.beginPath(); c.moveTo(cx - 6, cy - 30 - a * 12); c.lineTo(cx, cy - 36 - a * 12); c.lineTo(cx + 6, cy - 30 - a * 12); c.stroke(); c.globalAlpha = 1;
  }
  function lightning(c, s, t) {
    const q = s.t / s.warn;
    if (q < 1) {
      c.strokeStyle = `rgba(255,224,102,${0.4 + q * 0.6})`; c.lineWidth = 3; c.setLineDash([8, 6]); c.beginPath(); c.ellipse(s.x, s.y, 44 * (0.5 + q * 0.5), 18 * (0.5 + q * 0.5), 0, 0, Math.PI * 2); c.stroke(); c.setLineDash([]);
      c.fillStyle = `rgba(255,224,102,${q * 0.25})`; c.beginPath(); c.ellipse(s.x, s.y, 44, 18, 0, 0, Math.PI * 2); c.fill();
      return;
    }
    const a = 1 - (s.t - s.warn) / 0.35;
    c.globalAlpha = Math.max(0, a);
    c.strokeStyle = '#fff'; c.lineWidth = 8; c.shadowColor = '#ffe066'; c.shadowBlur = 20;
    c.beginPath(); let x = s.x, y = s.y - 420; c.moveTo(x, y); for (let i = 0; i < 7; i++) { x = s.x + (i % 2 ? 18 : -14) * (1 - i / 7); y += 60; c.lineTo(x, y); } c.lineTo(s.x, s.y); c.stroke();
    c.strokeStyle = '#ffe066'; c.lineWidth = 3; c.stroke(); c.shadowBlur = 0;
    circle(c, s.x, s.y, 30 * a + 10, 'rgba(255,240,160,0.6)');
    c.globalAlpha = 1;
  }
  const waves = [];
  function liquidFlush(c) {
    if (!waves.length) return; c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 2; c.beginPath();
    for (let i = 0; i < waves.length; i += 2) { const x = waves[i], y = waves[i + 1]; c.moveTo(x + 6, y + 30); c.quadraticCurveTo(x + 14, y + 25, x + 22, y + 30); }
    c.stroke(); waves.length = 0;
  }
  function liquid(c, x, y, lava, space, t, sky) {
    if (sky) { const ph = ((t * 6 + x * 0.7 + y * 1.3) % 60) / 60; if ((x * 7 + y * 3) % 5 === 0) { c.globalAlpha = Math.sin(ph * Math.PI) * 0.6; circle(c, x + ph * 48, y + 30, 5, '#fff'); circle(c, x + ph * 48 + 6, y + 28, 4, '#fff'); c.globalAlpha = 1; } return; }
    if (space) { const a = (Math.sin(t * 2 + x * 0.1 + y * 0.07) + 1) / 2; if (a > 0.8) star(c, x + (x * 13 % 40) + 4, y + (y * 7 % 40) + 4, 3 * a, 1, '#fff'); return; }
    if (lava) { const ph = (t * 0.8 + (x * 0.013 + y * 0.029)) % 1; circle(c, x + 10 + (x * 3 % 28), y + 14 + (y * 5 % 22), ph * 6, `rgba(255,220,90,${0.7 * (1 - ph)})`); return; }
    waves.push(x + Math.sin(t * 2 + x * 0.05 + y * 0.03) * 6, y); // Wellen werden gesammelt und in einem Strich gezeichnet (liquidFlush)
    // Sonnenglitzern auf dem Wasser
    const h = (x * 7 + y * 13) / TILE; if (h % 3 === 0) { const a = Math.sin(t * 2.2 + h * 1.7); if (a > 0.7) { const k = (a - 0.7) / 0.3; c.fillStyle = `rgba(255,255,255,${0.85 * k})`; const gx = x + 10 + (h * 11) % 28, gy = y + 8 + (h * 17) % 26; c.beginPath(); c.moveTo(gx, gy - 5 * k); c.lineTo(gx + 1.5, gy - 1.5); c.lineTo(gx + 5 * k, gy); c.lineTo(gx + 1.5, gy + 1.5); c.lineTo(gx, gy + 5 * k); c.lineTo(gx - 1.5, gy + 1.5); c.lineTo(gx - 5 * k, gy); c.lineTo(gx - 1.5, gy - 1.5); c.fill(); } }
  }
  return { belt, glowDot, caustics, sunRays, hatSmall, cloudShadows, babyKind, bone, dig, museum, ship, chest, boulder, stoneHead, jumpPad, lightning, poly, paintTile, target, ambience, vignette, liquid, liquidFlush, slash, hitRing, egg, gear, carried, ball, goalNet, hatch, simonTile, simonCrystal, torch, nest, rocket, mama, goalIcon, mission, darkness, SIMON_COL, padB, pet, crack, mount, barrier, colorSwitch, lever, bridge, iceblock, tele, hat, hold, door, rock, vent, flame, thought, hero, enemy, item, prerender, bush, gate, plate, cage, flag, portal, star, heartShape, circle, rrect, shadow };
})();
