// Meta progression permanen: Bintang (mata uang) + level upgrade Workshop.
// Disimpan di localStorage, berlaku lintas run. Bintang didapat dari: malam
// terlewati (+1), feat pertama kali seumur akun (+1), misi harian selesai (+1).
import { META_KEY, UPGRADES } from './config.js';

export function defaultMeta() {
  return { stars: 0, upgrades: {}, featStars: {} };
}

export function loadMeta() {
  try {
    const raw = window.localStorage.getItem(META_KEY);
    if (!raw) return defaultMeta();
    const m = JSON.parse(raw);
    return {
      stars: Math.max(0, Number(m.stars) || 0),
      upgrades: (m.upgrades && typeof m.upgrades === 'object') ? m.upgrades : {},
      featStars: (m.featStars && typeof m.featStars === 'object') ? m.featStars : {},
    };
  } catch {
    return defaultMeta();
  }
}

export function saveMeta(meta) {
  try { window.localStorage.setItem(META_KEY, JSON.stringify(meta)); } catch { /* storage mati: abaikan */ }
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
