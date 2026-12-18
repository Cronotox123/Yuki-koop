// Tastatur + Gamepad. Jeder PC steuert seinen eigenen Helden.
'use strict';
const Input = (() => {
  const down = new Set();
  const pressed = new Set();
  addEventListener('keydown', e => {
    if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)) e.preventDefault();
    if (!down.has(e.code)) pressed.add(e.code);
    down.add(e.code);
  });
  addEventListener('keyup', e => down.delete(e.code));
  addEventListener('blur', () => down.clear());

  // Belegungen: 'all' = WASD oder Pfeile; 'left'/'right' für 2 Spieler an einem PC
  const MAPS = {
    all:   { up:['KeyW','ArrowUp'], down:['KeyS','ArrowDown'], left:['KeyA','ArrowLeft'], right:['KeyD','ArrowRight'],
             atk:['Space','KeyJ','Enter','NumpadEnter','KeyK'], sp:['KeyE','KeyL','ShiftLeft','ShiftRight','KeyQ'], emo:[['Digit1','Numpad7'],['Digit2','Numpad8'],['Digit3','Numpad9']] },
    left:  { up:['KeyW'], down:['KeyS'], left:['KeyA'], right:['KeyD'], atk:['Space','KeyF'], sp:['KeyE','KeyQ'], emo:[['Digit1'],['Digit2'],['Digit3']] },
    right: { up:['ArrowUp'], down:['ArrowDown'], left:['ArrowLeft'], right:['ArrowRight'], atk:['Enter','NumpadEnter','Numpad0','KeyL'], sp:['ShiftRight','KeyK','Numpad1'], emo:[['Numpad7'],['Numpad8'],['Numpad9']] },
  };
  const prevPad = {};
  function pad(i) {
    const p = (navigator.getGamepads ? navigator.getGamepads() : [])[i];
    if (!p) return null;
    const ax = Math.abs(p.axes[0]) > 0.3 ? p.axes[0] : 0, ay = Math.abs(p.axes[1]) > 0.3 ? p.axes[1] : 0;
    const b = k => p.buttons[k] && p.buttons[k].pressed;
    return { x: ax + (b(15) ? 1 : 0) - (b(14) ? 1 : 0), y: ay + (b(13) ? 1 : 0) - (b(12) ? 1 : 0), atk: b(0) || b(2) || b(7), sp: b(1) || b(3) || b(5), start: b(9), emo: b(4) || b(6) };
  }
  function read(scheme, padIndex) {
    const m = MAPS[scheme];
    const any = list => list.some(k => down.has(k));
    const anyP = list => list.some(k => pressed.has(k));
    let x = (any(m.right) ? 1 : 0) - (any(m.left) ? 1 : 0);
    let y = (any(m.down) ? 1 : 0) - (any(m.up) ? 1 : 0);
    let atk = anyP(m.atk), sp = anyP(m.sp), atkHeld = any(m.atk);
    let emo = m.emo.findIndex(anyP) + 1;
    if (padIndex != null) {
      const g = pad(padIndex);
      if (g) {
        const pv = prevPad[padIndex] || {};
        if (g.x || g.y) { x = g.x; y = g.y; }
        if (g.atk && !pv.atk) atk = true;
        if (g.sp && !pv.sp) sp = true;
        if (g.emo && !pv.emo) emo = 1;
        atkHeld = atkHeld || g.atk;
        prevPad[padIndex] = g;
      }
    }
    let face = null;
    if (scheme !== 'right') {
      const t = readTouch(scheme === 'left' ? 0 : myIdx);
      if (t.x || t.y) { x = t.x; y = t.y; }
      if (t.atk) { atk = true; face = t.face; }
      if (spBtn) { sp = true; spBtn = false; }
      if (emoBtn) { emo = emoBtn; emoBtn = 0; }
    }
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    return { x, y, atk, sp, atkHeld, emo, face };
  }
  // ---------- Handy / Tablet: Held läuft dem Finger nach, kurzes Tippen = Angriff ----------
  const T = { id: null, x: 0, y: 0, t0: 0, x0: 0, y0: 0, moved: false, taps: [], used: false };
  const hero = [null, null];   // Bildschirm-Lage der Helden (in Spiel-Einheiten 960x540)
  let view = { sc: 1, ox: 0, oy: 0, cw: 1, cvW: 1 }, clip = null, active = false;
  const isTouchDev = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
  function toView(cv, e) {
    const r = cv.getBoundingClientRect(), k = cv.width / r.width;
    return [((e.clientX - r.left) * k - view.ox) / view.sc, ((e.clientY - r.top) * k - view.oy) / view.sc];
  }
  function attachTouch(cv) {
    cv.style.touchAction = 'none';
    const isT = e => e.pointerType === 'touch' || e.pointerType === 'pen';
    cv.addEventListener('pointerdown', e => {
      if (!isT(e)) return;
      T.used = true; pressed.add('Touch');
      const [x, y] = toView(cv, e);
      if (T.id == null) { T.id = e.pointerId; T.x = T.x0 = x; T.y = T.y0 = y; T.t0 = performance.now(); T.moved = false; }
      else T.taps.push([x, y]);   // zweiter Finger beim Laufen: sofort zuschlagen
    });
    cv.addEventListener('pointermove', e => {
      if (e.pointerId !== T.id) return;
      [T.x, T.y] = toView(cv, e);
      if (Math.hypot(T.x - T.x0, T.y - T.y0) > 22) T.moved = true;
    });
    const up = e => {
      if (e.pointerId !== T.id) return;
      if (e.type === 'pointerup' && !T.moved && performance.now() - T.t0 < 280) T.taps.push([T.x0, T.y0]);
      T.id = null;
    };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  }
  // wird beim Zeichnen des Helden aufgerufen: merkt sich, wo er auf dem Bildschirm steht
  function markHero(idx, c, x, y) {
    const m = c.getTransform(), X = m.a * x + m.c * y + m.e, Y = m.b * x + m.d * y + m.f;
    const vx = (X - view.ox) / view.sc, vy = (Y - view.oy) / view.sc;
    if (clip && (vx < clip[0] || vx > clip[1])) return;
    hero[idx] = [vx, vy];
  }
  // Finger-Eingabe für einen Helden: Richtung zum Finger, Tippen = Angriff (mit Blickrichtung zum Finger)
  function readTouch(idx) {
    const out = { x: 0, y: 0, atk: false, face: null };
    if (!active) { T.taps.length = 0; return out; }
    const h = hero[idx];
    if (T.id != null && h) {
      const dx = T.x - h[0], dy = T.y - h[1], d = Math.hypot(dx, dy);
      if (d > 26) { const k = Math.min(1, (d - 26) / 50 + 0.35); out.x = dx / d * k; out.y = dy / d * k; }
    }
    if (T.taps.length) {
      const [tx, ty] = T.taps.shift(); out.atk = true;
      if (h) { const dx = tx - h[0], dy = ty - h[1], d = Math.hypot(dx, dy); if (d > 30) out.face = [dx / d, dy / d]; }
    }
    return out;
  }
  function endFrame() { pressed.clear(); }
  function anyPressed() { return pressed.size > 0; }
  function wasPressed(code) { return pressed.has(code); }
  let myIdx = 0, spBtn = false, emoBtn = 0;
  return { read, endFrame, anyPressed, wasPressed, down, attachTouch, markHero, isTouchDev,
    get touchUsed() { return T.used; },
    get touchMode() { return T.used || (isTouchDev && !!(window.matchMedia && matchMedia('(pointer: coarse)').matches)); },
    set view(v) { view = v; }, set clip(v) { clip = v; }, set active(v) { active = v; if (!v) { T.id = null; T.taps.length = 0; } },
    set myIdx(v) { myIdx = v; }, pressSp() { spBtn = true; }, pressEmo(n) { emoBtn = n; } };
})();
