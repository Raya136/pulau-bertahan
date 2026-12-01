// AudioEngine: audio prosedural Web Audio API (Fase 1) — semua SFX + ambience
// siang/malam dibuat dari osilator & noise, tanpa file eksternal, jalan offline.
// Konteks audio baru dibuat setelah gestur pertama pengguna (kebijakan autoplay
// browser); semua fungsi aman dipanggil kapan pun (no-op bila konteks belum ada).
// Preferensi mute/volume disimpan di save berversi (meta.settings, Fase 4).
import { getMeta, saveMeta } from './meta.js';

let ctx = null;
let master = null;
let noiseBuf = null;
let muted = false;
let volume = 0.8;
let ambience = null; // { nodes: [...], phase } loop ambience yang sedang jalan
let ambiencePhase = null;
let chirpT = 0; // timer kicau burung (siang) / jangkrik (malam)

try {
  const s = getMeta().settings;
  muted = !!s.muted;
  volume = Math.max(0, Math.min(1, Number(s.volume) || 0.8));
} catch { /* meta belum siap: pakai default */ }

function saveSettings() {
  try {
    const m = getMeta();
    m.settings = { muted, volume };
    saveMeta(m);
  } catch { /* abaikan */ }
}

function ensureCtx() {
  if (ctx) return true;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : volume;
    master.connect(ctx.destination);
    // Buffer noise putih 1 detik untuk SFX perkusif.
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return true;
  } catch {
    return false;
  }
}

// Panggil dari gestur pertama (klik/tombol): membuat + melanjutkan konteks audio.
export function unlockAudio() {
  if (!ensureCtx()) return;
  if (ctx.state === 'suspended') ctx.resume().catch(() => { /* abaikan */ });
}

export function isMuted() { return muted; }
export function getVolume() { return volume; }

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : volume;
  saveSettings();
  return muted;
}

export function setVolume(v) {
  volume = Math.max(0, Math.min(1, v));
  if (master && !muted) master.gain.value = volume;
  saveSettings();
}

// --- Blok bangunan SFX ---
function tone(freq, dur, { type = 'sine', gain = 0.2, slideTo = null, delay = 0 } = {}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(g); g.connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

function noise(dur, { gain = 0.2, freq = 1200, q = 1, type = 'bandpass', slideTo = null, delay = 0 } = {}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  src.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = type; f.frequency.setValueAtTime(freq, t0); f.Q.value = q;
  if (slideTo) f.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), t0 + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  src.connect(f); f.connect(g); g.connect(master);
  src.start(t0); src.stop(t0 + dur + 0.02);
}

// --- SFX bernama ---
export function sfx(name) {
  if (!ctx || muted) return;
  try {
    switch (name) {
      case 'gather': // bunyi "thock" menebang/memecah
        noise(0.09, { gain: 0.25, freq: 700, q: 1.2 });
        tone(160, 0.08, { type: 'triangle', gain: 0.18, slideTo: 90 });
        break;
      case 'hit': // serangan mengenai musuh
        noise(0.1, { gain: 0.3, freq: 1600, q: 0.8 });
        tone(220, 0.1, { type: 'square', gain: 0.12, slideTo: 110 });
        break;
      case 'swing': // ayunan meleset
        noise(0.12, { gain: 0.1, freq: 900, slideTo: 300, q: 2 });
        break;
      case 'hurt': // pemain kena damage
        tone(320, 0.18, { type: 'sawtooth', gain: 0.22, slideTo: 120 });
        noise(0.12, { gain: 0.18, freq: 500, q: 1 });
        break;
      case 'craft': // selesai craft/bangun: denting dua nada
        tone(660, 0.1, { type: 'sine', gain: 0.2 });
        tone(880, 0.16, { type: 'sine', gain: 0.2, delay: 0.08 });
        break;
      case 'star': // dapat Bintang: arpeggio naik
        tone(880, 0.1, { type: 'triangle', gain: 0.2 });
        tone(1175, 0.1, { type: 'triangle', gain: 0.2, delay: 0.07 });
        tone(1568, 0.2, { type: 'triangle', gain: 0.22, delay: 0.14 });
        break;
      case 'quest': // misi selesai
        tone(784, 0.12, { type: 'sine', gain: 0.2 });
        tone(1047, 0.22, { type: 'sine', gain: 0.2, delay: 0.1 });
        break;
      case 'eat':
        tone(300, 0.09, { type: 'sine', gain: 0.16, slideTo: 200 });
        tone(260, 0.09, { type: 'sine', gain: 0.14, slideTo: 180, delay: 0.1 });
        break;
      case 'heal':
        tone(523, 0.14, { type: 'sine', gain: 0.16 });
        tone(659, 0.2, { type: 'sine', gain: 0.16, delay: 0.09 });
        break;
      case 'pickup':
        tone(990, 0.08, { type: 'triangle', gain: 0.16, slideTo: 1320 });
        break;
      case 'enemyDie':
        noise(0.18, { gain: 0.22, freq: 600, slideTo: 150, q: 1 });
        tone(180, 0.2, { type: 'sawtooth', gain: 0.12, slideTo: 60 });
        break;
      case 'bigDie': // Alpha/Beruang kalah: dentum rendah
        noise(0.35, { gain: 0.3, freq: 300, slideTo: 80, q: 0.8 });
        tone(90, 0.4, { type: 'sine', gain: 0.35, slideTo: 45 });
        break;
      case 'bearWarn': // geraman peringatan Beruang datang
        tone(70, 0.7, { type: 'sawtooth', gain: 0.3, slideTo: 55 });
        tone(105, 0.7, { type: 'square', gain: 0.12, slideTo: 80 });
        noise(0.7, { gain: 0.1, freq: 250, q: 2 });
        break;
      case 'dodge': // whoosh menghindar
        noise(0.18, { gain: 0.16, freq: 500, slideTo: 1800, q: 1.5 });
        break;
      case 'fireOut': // api padam: desis menurun
        noise(0.5, { gain: 0.14, freq: 2400, slideTo: 300, q: 1, type: 'highpass' });
        break;
      case 'break': // alat rusak: retak
        noise(0.12, { gain: 0.28, freq: 2600, q: 0.7, type: 'highpass' });
        tone(140, 0.15, { type: 'square', gain: 0.14, slideTo: 70 });
        break;
      case 'night': // sting malam tiba
        tone(392, 0.3, { type: 'triangle', gain: 0.16 });
        tone(311, 0.45, { type: 'triangle', gain: 0.16, delay: 0.18 });
        break;
      case 'day': // sting pagi tiba
        tone(523, 0.2, { type: 'triangle', gain: 0.16 });
        tone(659, 0.2, { type: 'triangle', gain: 0.16, delay: 0.12 });
        tone(784, 0.35, { type: 'triangle', gain: 0.18, delay: 0.24 });
        break;
      case 'gameover':
        tone(330, 0.35, { type: 'triangle', gain: 0.2 });
        tone(262, 0.35, { type: 'triangle', gain: 0.2, delay: 0.3 });
        tone(196, 0.7, { type: 'triangle', gain: 0.22, delay: 0.6 });
        break;
      case 'victory':
        [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.25, { type: 'triangle', gain: 0.2, delay: i * 0.13 }));
        break;
      case 'trade':
        tone(740, 0.08, { type: 'square', gain: 0.1 });
        tone(988, 0.14, { type: 'square', gain: 0.1, delay: 0.07 });
        break;
      default:
        break;
    }
  } catch { /* audio gagal: abaikan, game tetap jalan */ }
}

// --- Ambience siang/malam: pad lembut + kicau/ jangkrik berkala ---
function stopAmbience() {
  if (!ambience) return;
  for (const n of ambience.nodes) {
    try { n.stop(); } catch { /* sudah berhenti */ }
    try { n.disconnect(); } catch { /* abaikan */ }
  }
  ambience = null;
  ambiencePhase = null;
}

function startAmbience(phase) {
  stopAmbience();
  if (!ctx) return;
  const nodes = [];
  const g = ctx.createGain();
  g.gain.value = 0.035;
  g.connect(master);
  nodes.push(g);
  const freqs = phase === 'day' ? [262, 330] : [110, 165]; // siang cerah, malam minor rendah
  for (const f of freqs) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = f;
    osc.connect(g);
    osc.start();
    nodes.push(osc);
  }
  // LFO pelan supaya pad "bernapas".
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.08;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.012;
  lfo.connect(lfoGain); lfoGain.connect(g.gain);
  lfo.start();
  nodes.push(lfo);
  ambience = { nodes };
  ambiencePhase = phase;
}

export function setAmbience(phase) {
  if (phase !== ambiencePhase) startAmbience(phase);
}

export function stopAudio() { stopAmbience(); }

// Dipanggil tiap frame dari main.js: jadwalkan kicau burung (siang) / jangkrik (malam).
export function updateAudio(dt) {
  if (!ctx || muted || !ambiencePhase) return;
  chirpT -= dt;
  if (chirpT > 0) return;
  chirpT = 2 + Math.random() * 5;
  if (ambiencePhase === 'day') {
    const base = 2200 + Math.random() * 900;
    tone(base, 0.09, { type: 'sine', gain: 0.045, slideTo: base * 1.25 });
    tone(base * 1.1, 0.07, { type: 'sine', gain: 0.04, slideTo: base * 0.9, delay: 0.12 });
  } else {
    for (let i = 0; i < 3; i++) {
      tone(4200, 0.05, { type: 'sine', gain: 0.03, delay: i * 0.09 });
    }
  }
}
