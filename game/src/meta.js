// SaveSystem + WorkshopSystem (data): meta progression permanen — Bintang
// (mata uang) + level 10 upgrade Workshop + resep terbuka + rekor + telemetri.
// Disimpan di localStorage, berlaku lintas run. Bintang didapat dari: malam
// terlewati (+1), feat pertama kali seumur akun (+1), misi harian selesai (+1).
//
// Format save v2 (Fase 4): { version, stars, upgrades, featStars, settings,
// records, telemetry }. Save lama (tanpa version) dimigrasi otomatis tanpa
// menghapus progres: stars/upgrades/featStars dipertahankan, setting audio
// diambil dari AUDIO_KEY lama, rekor diambil dari BEST_KEY lama.
import { AUDIO_KEY, BEST_KEY, META_KEY, UPGRADES } from './config.js';

export const SAVE_VERSION = 2;

export function defaultMeta() {
  return {
    version: SAVE_VERSION,
    stars: 0,
    upgrades: {},
    featStars: {},
    unlockedCrafts: {}, // resep yang dibuka permanen pakai Bintang (Fase 5)
    settings: { muted: false, volume: 0.8 },
    records: { bestNights: 0 },
    telemetry: { runs: 0, lastNight: 0, lastCause: '', lastDifficulty: '' },
  };
}

function readOldAudioSettings() {
  try {
    const raw = window.localStorage.getItem(AUDIO_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw);
    return {
      muted: !!s.muted,
      volume: typeof s.volume === 'number' ? Math.max(0, Math.min(1, s.volume)) : 0.8,
    };
  } catch {
    return null;
  }
}

function readOldBest() {
  try { return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0; } catch { return 0; }
}

/** Muat save dari localStorage + migrasi format lama (progres tidak pernah dihapus). */
export function loadMeta() {
  const meta = defaultMeta();
  try {
    const raw = window.localStorage.getItem(META_KEY);
    if (raw) {
      const m = JSON.parse(raw);
      // Berlaku untuk format lama maupun v2: ambil field yang dikenal saja.
      meta.stars = Math.max(0, Number(m.stars) || 0);
      meta.upgrades = (m.upgrades && typeof m.upgrades === 'object') ? m.upgrades : {};
      meta.featStars = (m.featStars && typeof m.featStars === 'object') ? m.featStars : {};
      meta.unlockedCrafts = (m.unlockedCrafts && typeof m.unlockedCrafts === 'object') ? m.unlockedCrafts : {};
      if (m.settings && typeof m.settings === 'object') {
        meta.settings.muted = !!m.settings.muted;
        if (typeof m.settings.volume === 'number') meta.settings.volume = Math.max(0, Math.min(1, m.settings.volume));
      }
      if (m.records && typeof m.records === 'object') {
        meta.records.bestNights = Math.max(0, Number(m.records.bestNights) || 0);
      }
      if (m.telemetry && typeof m.telemetry === 'object') {
        meta.telemetry = {
          runs: Math.max(0, Number(m.telemetry.runs) || 0),
          lastNight: Math.max(0, Number(m.telemetry.lastNight) || 0),
          lastCause: String(m.telemetry.lastCause || ''),
          lastDifficulty: String(m.telemetry.lastDifficulty || ''),
        };
      }
    }
  } catch { /* save rusak: mulai dari default, jangan crash */ }
  // Migrasi dari kunci lama (Fase 1-3): setting audio + rekor terbaik.
  const oldAudio = readOldAudioSettings();
  if (oldAudio) meta.settings = oldAudio;
  meta.records.bestNights = Math.max(meta.records.bestNights, readOldBest());
  meta.version = SAVE_VERSION;
  return meta;
}

// Singleton: satu objek meta di memori supaya main.js & audio.js tidak saling menimpa.
let currentMeta = null;
export function getMeta() {
  if (!currentMeta) {
    currentMeta = loadMeta();
    saveMeta(currentMeta); // persist hasil migrasi
  }
  return currentMeta;
}

export function saveMeta(meta) {
  try {
    window.localStorage.setItem(META_KEY, JSON.stringify(meta));
    // Sinkronkan kunci lama untuk kompatibilitas (rekor + setting audio).
    window.localStorage.setItem(BEST_KEY, String(meta.records?.bestNights || 0));
    window.localStorage.setItem(AUDIO_KEY, JSON.stringify(meta.settings || { muted: false, volume: 0.8 }));
  } catch { /* storage mati: abaikan */ }
}

export function upgradeLevel(meta, id) {
  const def = UPGRADES.find((u) => u.id === id);
  const lvl = Number(meta.upgrades[id]) || 0;
  return def ? Math.max(0, Math.min(def.max, lvl)) : 0;
}

// Harga level berikutnya; null bila sudah MAX.
export function nextCost(meta, def) {
  const lvl = upgradeLevel(meta, def.id);
  return lvl >= def.max ? null : def.costs[lvl];
}

export function buyUpgrade(meta, def) {
  const cost = nextCost(meta, def);
  if (cost === null || meta.stars < cost) return false;
  meta.stars -= cost;
  meta.upgrades[def.id] = upgradeLevel(meta, def.id) + 1;
  saveMeta(meta);
  return true;
}

export function awardStars(meta, n) {
  meta.stars += n;
  saveMeta(meta);
}

// Bintang feat hanya sekali seumur akun supaya tidak bisa di-farm tiap run.
export function claimFeatStar(meta, featId) {
  if (meta.featStars[featId]) return false;
  meta.featStars[featId] = true;
  awardStars(meta, 1);
  return true;
}
