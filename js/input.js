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
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    return { x, y, atk, sp, atkHeld, emo };
  }
  function endFrame() { pressed.clear(); }
  function anyPressed() { return pressed.size > 0; }
  function wasPressed(code) { return pressed.has(code); }
  return { read, endFrame, anyPressed, wasPressed, down };
})();
