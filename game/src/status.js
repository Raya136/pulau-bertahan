// StatusEffectSystem (v7): 4 efek status pemain — Berdarah & Racun & Terbakar
// (damage per detik) dan Lambat (kecepatan turun). Sumber: gigitan Ular (Racun),
// Beruang/Boss (Berdarah), Golem (Lambat), semburan api Boss fase 2 (Terbakar).
// Ikon + timer digambar HUD (render.js); warna karakter berubah sesuai efek aktif.
import { STATUS_EFFECTS } from './config.js';

/** Objek efek kosong untuk pemain baru. */
export function freshEffects() {
  return { bleed: 0, poison: 0, slow: 0, burn: 0 };
}

/** Terapkan/perpanjang efek status pada pemain; mencatat sumber untuk telemetri. */
export function applyStatus(state, id, sourceKind) {
  const def = STATUS_EFFECTS[id];
  if (!def) return;
  const p = state.player;
  if (!p.effects) p.effects = freshEffects();
  const wasActive = p.effects[id] > 0;
  p.effects[id] = Math.max(p.effects[id], def.duration);
  if (sourceKind) p.effectSource = sourceKind;
  if (!wasActive) {
    state.floaters.push({ x: p.x, y: p.y - 52, text: `${def.icon} ${def.name}!`, color: def.color, life: 1.2 });
  }
}

/** Faktor kecepatan dari efek Lambat (1 = normal). */
export function statusSpeedMul(player) {
  return player.effects && player.effects.slow > 0 ? STATUS_EFFECTS.slow.speedMul : 1;
}

/** Efek aktif terkuat untuk pewarnaan karakter (prioritas: burn > bleed > poison > slow). */
export function dominantStatus(player) {
  if (!player.effects) return null;
  for (const id of ['burn', 'bleed', 'poison', 'slow']) {
    if (player.effects[id] > 0) return id;
  }
  return null;
}

/** Langkah per frame: kurangi timer & terapkan damage-over-time. Godmode kebal. */
export function stepStatusEffects(state, dt) {
  const p = state.player;
  if (!p.effects) return;
  for (const id of Object.keys(STATUS_EFFECTS)) {
    if (p.effects[id] <= 0) continue;
    p.effects[id] = Math.max(0, p.effects[id] - dt);
    const dps = STATUS_EFFECTS[id].dps;
    if (dps > 0 && !state.debug.godmode) {
      p.hp -= dps * dt;
      if (p.effectSource) state.lastDamageSource = p.effectSource;
      state.damageTonight = true;
    }
  }
}
