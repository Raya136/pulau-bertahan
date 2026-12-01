// Input keyboard + mouse + sentuh. Keyboard: WASD/panah gerak, E gather, Space/J serang,
// Q makan beri, F perban, B panel craft, 1-8 craft, P jeda, Enter konfirmasi.

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  const mouse = { x: 0, y: 0, clicked: false, down: false };
  let touchMove = null;

  function toLogical(e) {
    const r = canvas.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * 960, y: ((e.clientY - r.top) / r.height) * 600 };
  }

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (!keys.has(k)) pressed.add(k);
    keys.add(k);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  canvas.addEventListener('mousemove', (e) => { const p = toLogical(e); mouse.x = p.x; mouse.y = p.y; });
  canvas.addEventListener('mousedown', (e) => { const p = toLogical(e); mouse.x = p.x; mouse.y = p.y; mouse.clicked = true; mouse.down = true; });
  window.addEventListener('mouseup', () => { mouse.down = false; });
  canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    const t = e.touches[0];
    const p = toLogical(t);
    mouse.x = p.x; mouse.y = p.y; mouse.clicked = true;
    touchMove = { sx: p.x, sy: p.y, dx: 0, dy: 0 };
  }, { passive: false });
  canvas.addEventListener('touchmove', (e) => {
    e.preventDefault();
    if (!touchMove) return;
    const p = toLogical(e.touches[0]);
    touchMove.dx = p.x - touchMove.sx; touchMove.dy = p.y - touchMove.sy;
  }, { passive: false });
  canvas.addEventListener('touchend', (e) => { e.preventDefault(); touchMove = null; }, { passive: false });

  return {
    keys, pressed, mouse,
    moveVector() {
      let x = 0, y = 0;
      if (keys.has('a') || keys.has('arrowleft')) x -= 1;
      if (keys.has('d') || keys.has('arrowright')) x += 1;
      if (keys.has('w') || keys.has('arrowup')) y -= 1;
      if (keys.has('s') || keys.has('arrowdown')) y += 1;
      if (touchMove && (Math.abs(touchMove.dx) > 12 || Math.abs(touchMove.dy) > 12)) {
        const m = Math.hypot(touchMove.dx, touchMove.dy) || 1;
        x = touchMove.dx / m; y = touchMove.dy / m;
      }
      const m = Math.hypot(x, y);
      return m > 0 ? { x: x / m, y: y / m } : { x: 0, y: 0 };
    },
    wasPressed(k) { return pressed.has(k); },
    takeClick() { const c = mouse.clicked; mouse.clicked = false; return c; },
    endFrame() { pressed.clear(); },
  };
}
