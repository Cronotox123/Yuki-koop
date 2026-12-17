// Bild-Figuren (Sprites) aus freien CC0-Paketen, siehe img/LIZENZEN.txt.
// Fällt automatisch auf die gezeichneten Figuren zurück, solange ein Bild noch lädt.
'use strict';
const Spr = (() => {
  const META = {
    dino: { w: 146, h: 150, n: 13, ax: 0.44, head: [[74, 22], [74, 24], [76, 26], [77, 27], [76, 24], [100, 34], [97, 18], [94, 27], [97, 15], [100, 32], [96, 20], [94, 17], [97, 14]] },
    robometal: { w: 81, h: 140, n: 12, ax: 0.5, head: [[40, 27], [40, 28], [40, 29], [40, 31], [40, 29], [40, 26], [40, 24], [40, 25], [40, 27], [40, 25], [40, 25], [40, 24]] },
    roboblue: { w: 81, h: 140, n: 12, ax: 0.5, head: [[40, 27], [40, 28], [40, 29], [40, 31], [40, 29], [40, 26], [40, 24], [40, 25], [40, 27], [40, 26], [40, 25], [40, 24]] },
    robogold: { w: 81, h: 140, n: 12, ax: 0.5 }, robored: { w: 81, h: 140, n: 12, ax: 0.5 },
    kbotred: { w: 115, h: 96, n: 2, ax: 0.5 }, kbotyellow: { w: 118, h: 96, n: 2, ax: 0.5 },
    kbotgreen: { w: 126, h: 96, n: 2, ax: 0.5 }, kbotblue: { w: 101, h: 96, n: 2, ax: 0.5 },
  };
  const PAD = 2;
  // eingefärbte Varianten des grünen Dinos: [Farbton-Drehung in Grad, Sättigung, Helligkeit]
  const TINT = {
    rex: ['dino', -62, 1.15, 1.0],     // orange
    mount: ['dino', 175, 0.9, 1.0],   // lila
    metal: ['dino', 130, 0.18, 0.85], // Metall-grau (Robo-Rex)
    trici: ['dino', 118, 0.95, 1.05], // blau
    babypink: ['dino', -135, 1.1, 1.12], // rosa Baby
    babygold: ['dino', -48, 1.5, 1.2],   // goldenes Baby (selten)
    pink: ['dino', -120, 0.8, 1.1],
    ptero: ['dino', -38, 1.1, 1.05],  // gelb-orange (Flug-Dino)
  };
  const img = {};
  let ready = 0;
  function hueShift(src, deg, sat, lum) {
    const cv = document.createElement('canvas'); cv.width = src.width; cv.height = src.height;
    const c = cv.getContext('2d'); c.drawImage(src, 0, 0);
    const d = c.getImageData(0, 0, cv.width, cv.height), p = d.data;
    const rot = deg / 360;
    for (let i = 0; i < p.length; i += 4) {
      if (!p[i + 3]) continue;
      let r = p[i] / 255, g = p[i + 1] / 255, b = p[i + 2] / 255;
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
      let h = 0, s = 0;
      if (mx !== mn) {
        const dd = mx - mn; s = l > 0.5 ? dd / (2 - mx - mn) : dd / (mx + mn);
        h = mx === r ? (g - b) / dd + (g < b ? 6 : 0) : mx === g ? (b - r) / dd + 2 : (r - g) / dd + 4; h /= 6;
      }
      // Augen (blau) und Weiß/Schwarz bleiben wie sie sind
      if (s < 0.12 || (h > 0.5 && h < 0.6 && s > 0.5 && l > 0.45) || h < 0.06 || h > 0.9) continue; // Augen, Maul, Weiß bleiben
      h = (h + rot + 1) % 1; s = Math.min(1, s * sat); const L = Math.min(1, l * lum);
      const q = L < 0.5 ? L * (1 + s) : L + s - L * s, pp = 2 * L - q;
      const f = (t) => { t = (t + 1) % 1; return t < 1 / 6 ? pp + (q - pp) * 6 * t : t < 0.5 ? q : t < 2 / 3 ? pp + (q - pp) * (2 / 3 - t) * 6 : pp; };
      p[i] = f(h + 1 / 3) * 255; p[i + 1] = f(h) * 255; p[i + 2] = f(h - 1 / 3) * 255;
    }
    c.putImageData(d, 0, 0); return cv;
  }
  function load() {
    if (typeof document === 'undefined') return;
    for (const k of Object.keys(META)) {
      const im = new Image();
      im.onload = () => {
        img[k] = im; ready++;
        for (const [tk, [base, deg, sat, lum]] of Object.entries(TINT)) if (base === k) { try { img[tk] = hueShift(im, deg, sat, lum); META[tk] = Object.assign({}, META[k]); } catch (e) { /* z. B. file:// – dann eben ohne Farbvariante */ } }
      };
      im.src = 'img/' + k + '.webp';
    }
  }
  load();
  function has(k) { return !!img[k]; }
  // zeichnet Bild k, Bild-Nr. f, Füße bei (x,y), Höhe h, Blickrichtung fx
  // fertig verkleinerte Einzelbilder merken (Bild verkleinern kostet viel, fertiges Bild kopieren kaum etwas)
  const cache = new Map(); const DPR = 2;
  function frame(k, f, h) {
    const key = k + '|' + f + '|' + Math.round(h * 2); let cv = cache.get(key);
    if (!cv) {
      const im = img[k], m = META[k], s = h / m.h;
      cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(m.w * s * DPR)); cv.height = Math.max(1, Math.ceil(h * DPR));
      const cc = cv.getContext('2d'); cc.imageSmoothingQuality = 'high'; cc.drawImage(im, f * (m.w + PAD), 0, m.w, m.h, 0, 0, cv.width, cv.height);
      if (cache.size > 1500) cache.clear();
      cache.set(key, cv);
    }
    return cv;
  }
  function draw(c, k, f, x, y, h, fx) {
    const im = img[k], m = META[k]; if (!im) return false;
    const s = h / m.h, w = m.w * s; f = ((f % m.n) + m.n) % m.n;
    const cv = frame(k, f, h);
    if (fx < 0) { c.save(); c.translate(x, y); c.scale(-1, 1); c.drawImage(cv, -w * m.ax, -h, w, h); c.restore(); }
    else c.drawImage(cv, x - w * m.ax, y - h, w, h);
    return true;
  }
  return { draw, has, META };
})();
