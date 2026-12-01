// Input keyboard + mouse + sentuh. Keyboard: WASD/panah gerak, E gather, Space/J serang,
// Q makan beri, F perban, B panel craft, 1-8 craft, P jeda, Enter konfirmasi.
// v4: kontrol sentuh HP (joystick virtual + tombol aksi di touch.js) masuk lewat
// setTouchVector()/pressKey()/releaseKey() supaya jalur logika game tetap sama persis.

// Perangkat sentuh = pointer kasar (HP/tablet) atau API sentuh tersedia.
// Di desktop biasa ini false, jadi UI sentuh tidak pernah muncul.
export const isTouchDevice = typeof window !== 'undefined' && (
  (typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches)
  || 'ontouchstart' in window
);

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  const mouse = { x: 0, y: 0, clicked: false, down: false };
  let touchMove = null;
  // Vektor joystick virtual (touch.js): komponen -1..1, dinormalkan di moveVector().
  const touchVec = { x: 0, y: 0 };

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
    // Dipakai tombol sentuh (touch.js): tekan = keydown (pressed + keys), lepas = keyup.
    pressKey(k) { if (!keys.has(k)) pressed.add(k); keys.add(k); },
    releaseKey(k) { keys.delete(k); },
    // Dipakai joystick virtual (touch.js): vektor analog -1..1 per sumbu.
    setTouchVector(x, y) { touchVec.x = x; touchVec.y = y; },
    moveVector() {
      let x = 0, y = 0;
      if (keys.has('a') || keys.has('arrowleft')) x -= 1;
      if (keys.has('d') || keys.has('arrowright')) x += 1;
      if (keys.has('w') || keys.has('arrowup')) y -= 1;
      if (keys.has('s') || keys.has('arrowdown')) y += 1;
      // Prioritas: keyboard > joystick virtual > drag langsung di canvas.
      if (x === 0 && y === 0 && (touchVec.x !== 0 || touchVec.y !== 0)) {
        x = touchVec.x; y = touchVec.y;
      } else if (x === 0 && y === 0 && touchMove && (Math.abs(touchMove.dx) > 12 || Math.abs(touchMove.dy) > 12)) {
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
