// Kleine Helfer
'use strict';
// Spiel-Version: bei jeder Veröffentlichung erhöhen (auch die ?v= in index.html), damit beide PCs dieselben Level haben
const GAME_VERSION = 17;
const TILE = 48;
const VIEW_W = 960, VIEW_H = 540;
const U = {
  clamp: (v, a, b) => v < a ? a : v > b ? b : v,
  lerp: (a, b, t) => a + (b - a) * t,
  dist: (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by),
  rand: (a, b) => a + Math.random() * (b - a),
  randi: (a, b) => Math.floor(a + Math.random() * (b - a + 1)),
  pick: arr => arr[Math.floor(Math.random() * arr.length)],
  norm(x, y) { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; },
  angLerp(a, b, t) { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return a + d * t; },
  now: () => performance.now() / 1000,
};
