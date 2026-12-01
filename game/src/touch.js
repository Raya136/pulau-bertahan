// Kontrol sentuh untuk HP/tablet (v4): joystick virtual kiri-bawah + tombol aksi
// kanan-bawah sebagai overlay DOM di atas canvas. Hanya dibuat di perangkat sentuh
// (pointer: coarse / ontouchstart) — tampilan desktop tidak berubah sama sekali.
// Semua tombol meneruskan ke input yang sama dengan keyboard (pressKey/releaseKey),
// joystick ke setTouchVector(), jadi logika game tidak perlu tahu sumber inputnya.
import { isTouchDevice } from './input.js';

const CSS = `
#touch-ui { position: fixed; inset: 0; z-index: 10; pointer-events: none;
  touch-action: none; -webkit-user-select: none; user-select: none;
  -webkit-tap-highlight-color: transparent; font-family: sans-serif; }
#touch-ui .joy-base { position: absolute; left: 16px; bottom: 16px; width: 124px; height: 124px;
  border-radius: 50%; background: rgba(20,26,34,0.45); border: 2px solid rgba(255,255,255,0.5);
  pointer-events: auto; touch-action: none; }
#touch-ui .joy-knob { position: absolute; left: 50%; top: 50%; width: 54px; height: 54px;
  margin: -27px 0 0 -27px; border-radius: 50%; background: rgba(255,213,79,0.85);
  border: 2px solid rgba(255,255,255,0.85); pointer-events: none; }
#touch-ui .btn-cluster { position: absolute; right: 14px; bottom: 14px; display: flex;
  flex-direction: column; align-items: flex-end; gap: 10px; }
#touch-ui .btn-row { display: flex; gap: 10px; }
#touch-ui .tbtn { pointer-events: auto; touch-action: none; border-radius: 50%;
  background: rgba(20,26,34,0.55); border: 2px solid rgba(255,255,255,0.55); color: #fff;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  padding: 0; cursor: pointer; }
#touch-ui .tbtn .ico { font-size: 22px; line-height: 1.1; }
#touch-ui .tbtn .lbl { font-size: 9px; font-weight: bold; letter-spacing: 0.4px; }
#touch-ui .tbtn.on { background: rgba(255,179,0,0.75); border-color: #fff; }
#touch-ui .tbtn.big { width: 80px; height: 80px; }
#touch-ui .tbtn.big .ico { font-size: 28px; }
#touch-ui .tbtn.med { width: 64px; height: 64px; }
#touch-ui .tbtn.sml { width: 52px; height: 52px; }
#touch-ui .tbtn.sml .ico { font-size: 18px; }
`;

// Definisi tombol: [label, ikon, tombol keyboard yang ditiru, ukuran]
const BUTTONS = [
  { id: 'attack', label: 'SERANG', icon: '⚔️', key: ' ', size: 'big' },
  { id: 'gather', label: 'AMBIL', icon: '✋', key: 'e', size: 'med' },
  { id: 'craft', label: 'CRAFT', icon: '🛠️', key: 'b', size: 'med' },
  { id: 'workshop', label: 'WORKSHOP', icon: '⭐', key: 't', size: 'med' },
  { id: 'dodge', label: 'HINDAR', icon: '💨', key: 'shift', size: 'med' },
  { id: 'pause', label: 'JEDA', icon: '⏸️', key: 'p', size: 'sml' },
  { id: 'berry', label: 'BERI', icon: '🫐', key: 'q', size: 'sml' },
  { id: 'meat', label: 'DAGING', icon: '🍖', key: 'r', size: 'sml' },
  { id: 'bandage', label: 'PERBAN', icon: '🩹', key: 'f', size: 'sml' },
  { id: 'sound', label: 'SUARA', icon: '🔊', key: 'm', size: 'sml' },
];

export function createTouchUI(input) {
  // Bukan perangkat sentuh: tidak ada overlay sama sekali (desktop utuh).
  if (!isTouchDevice || typeof document === 'undefined') {
    return { setVisible() { /* desktop: tidak ada UI sentuh */ } };
  }

  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);

  const root = document.createElement('div');
  root.id = 'touch-ui';
  root.style.display = 'none';

  // --- Joystick virtual (kiri-bawah) ---
  const joyBase = document.createElement('div');
  joyBase.className = 'joy-base';
  joyBase.id = 'touch-joystick';
  const joyKnob = document.createElement('div');
  joyKnob.className = 'joy-knob';
  joyBase.appendChild(joyKnob);
  root.appendChild(joyBase);

  const JOY_RADIUS = 42; // jarak maks knob dari tengah (px)
  const JOY_DEADZONE = 0.15;
  let joyPointer = null;

  function joyUpdate(e) {
    const r = joyBase.getBoundingClientRect();
    let dx = e.clientX - (r.left + r.width / 2);
    let dy = e.clientY - (r.top + r.height / 2);
    const dist = Math.hypot(dx, dy);
    if (dist > JOY_RADIUS) { dx = (dx / dist) * JOY_RADIUS; dy = (dy / dist) * JOY_RADIUS; }
    joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
    let vx = dx / JOY_RADIUS, vy = dy / JOY_RADIUS;
    if (Math.hypot(vx, vy) < JOY_DEADZONE) { vx = 0; vy = 0; }
    input.setTouchVector(vx, vy);
  }
  function joyReset() {
    joyPointer = null;
    joyKnob.style.transform = 'translate(0px, 0px)';
    input.setTouchVector(0, 0);
  }
  joyBase.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    joyPointer = e.pointerId;
    try { joyBase.setPointerCapture(e.pointerId); } catch { /* abaikan */ }
    joyUpdate(e);
  });
  joyBase.addEventListener('pointermove', (e) => {
    if (e.pointerId !== joyPointer) return;
    e.preventDefault();
    joyUpdate(e);
  });
  joyBase.addEventListener('pointerup', (e) => { if (e.pointerId === joyPointer) joyReset(); });
  joyBase.addEventListener('pointercancel', (e) => { if (e.pointerId === joyPointer) joyReset(); });

  // --- Tombol aksi (kanan-bawah) ---
  function makeButton(def) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `tbtn ${def.size}`;
    b.id = `touch-btn-${def.id}`;
    b.setAttribute('aria-label', def.label);
    const ico = document.createElement('span');
    ico.className = 'ico'; ico.textContent = def.icon;
    const lbl = document.createElement('span');
    lbl.className = 'lbl'; lbl.textContent = def.label;
    b.appendChild(ico); b.appendChild(lbl);
    const down = (e) => {
      e.preventDefault();
      try { b.setPointerCapture(e.pointerId); } catch { /* abaikan */ }
      b.classList.add('on');
      input.pressKey(def.key);
    };
    const up = (e) => {
      e.preventDefault();
      b.classList.remove('on');
      input.releaseKey(def.key);
    };
    b.addEventListener('pointerdown', down);
    b.addEventListener('pointerup', up);
    b.addEventListener('pointercancel', up);
    b.addEventListener('contextmenu', (e) => e.preventDefault());
    return b;
  }

  const cluster = document.createElement('div');
  cluster.className = 'btn-cluster';
  const byId = Object.fromEntries(BUTTONS.map((d) => [d.id, makeButton(d)]));
  // Baris atas: item cepat + jeda. Tengah: panel. Bawah: aksi utama (paling besar).
  const rowTop = document.createElement('div'); rowTop.className = 'btn-row';
  rowTop.append(byId.berry, byId.meat, byId.bandage, byId.sound, byId.pause);
  const rowMid = document.createElement('div'); rowMid.className = 'btn-row';
  rowMid.append(byId.craft, byId.workshop, byId.dodge);
  const rowBot = document.createElement('div'); rowBot.className = 'btn-row';
  rowBot.append(byId.gather, byId.attack);
  cluster.append(rowTop, rowMid, rowBot);
  root.appendChild(cluster);

  document.body.appendChild(root);

  let visible = false;
  return {
    // Dipanggil tiap frame dari main.js: tampil hanya saat bermain/jeda,
    // supaya layar judul & game over tetap bisa diketuk langsung di canvas.
    setVisible(v) {
      if (v === visible) return;
      visible = v;
      root.style.display = v ? 'block' : 'none';
      if (!v) { joyReset(); for (const d of BUTTONS) input.releaseKey(d.key); }
    },
  };
}
