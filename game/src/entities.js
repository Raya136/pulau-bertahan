// Entitas: pemain (stat diturunkan dari upgrade Workshop + relic), 8 jenis musuh
// (3 serigala, Kelelawar terbang, Beruang tank, Ular Rawa beracun, Golem Gunung,
// Boss Beruang Raja malam 7), jebakan, dan drop (daging/besi/relic).
// Sistem terkait: CombatSystem (serangan/telegraph), BossSystem (fase 2 + semburan
// api), StatusEffectSystem (status.js), RelicSystem (drop & efek relic).
// Update per langkah tetap 1/60.
import { ARMOR_CRAFT_MUL, ARMOR_IRON_MUL, ATTACK_COOLDOWN, ATTACK_REACH_FIST, ATTACK_REACH_SPEAR, BAT_WINDUP, BEAR_BITE_COOLDOWN, BEAR_FIRST_DAMAGE, BEAR_FIRST_HP, BEAR_WINDUP, BITE_COOLDOWN, BLEED_CHANCE_BEAR, BLOOD_RING_HEAL, BOSS_FIRE_COOLDOWN, BOSS_FIRE_DAMAGE, BOSS_FIRE_RADIUS, BOSS_FIRE_WINDUP, BOSS_PHASE2_HP, BOSS_PHASE2_SPEED_MUL, BUILDING_ATTACKER_CHANCE, CAMPFIRE_HEAL_RATE, DODGE_SPEED_MUL, ENEMY_KINDS, FIRE_FUEL_MAX, HURT_COOLDOWN, LUNGE_SPEED_MUL, LUNGE_TIME, PLAYER_BASE_DAMAGE, PLAYER_KNOCKBACK, PLAYER_KNOCKBACK_BEAR, REGEN_PER_LEVEL, RELICS, SHAKE_BIG_DEATH, SHAKE_PLAYER_HURT, SPEAR_IRON_DAMAGE, SPEAR_STONE_DAMAGE, SPEAR_WOOD_DAMAGE, STONE_SKIN_MUL, STRUCTURE_HP, SWORD_IRON_DAMAGE, TOOL_DURABILITY, TRAP_DAMAGE, WOLF_WINDUP, WORLD } from './config.js';
import { upgradeLevel } from './meta.js';
import { clampToIsland } from './world.js';
import { biomeEdgePos } from './biome.js';
import { applyStatus, freshEffects, statusSpeedMul } from './status.js';
import { sfx } from './audio.js';
import { spawnBurst } from './fx.js';

/** Buat pemain baru: stat dasar + turunan Workshop + inventaris/alat/relic kosong. */
export function createPlayer(meta) {
  const p = {
    x: WORLD.cx, y: WORLD.cy, r: 16, speed: 185,
    hp: 100, maxHp: 100, hunger: 100, maxHunger: 100,
    facing: { x: 0, y: 1 }, attackCd: 0, attackAnim: 0, hurtCd: 0,
    dodgeCd: 0, dodgeT: 0, iframes: 0, dodgeDir: { x: 0, y: 1 }, // dodge/roll (Fase 3)
    gatherTarget: null, gatherProgress: 0,
    inv: { wood: 0, berry: 0, stone: 0, meat: 0, cooked: 0, iron: 0 },
    tools: { axe: false, spearWood: false, spearStone: false, lantern: false, panci: false, armor: false, spearIron: false, swordIron: false, armorIron: false },
    durability: { axe: 0, spearWood: 0, spearStone: 0, spearIron: 0, swordIron: 0 }, // sisa pakai alat (Fase 2)
    effects: freshEffects(), effectSource: null, // status effect (v7)
    bandages: 0,
    relics: [], // id relic yang dipegang run ini (maks RELIC_SLOTS)
    // Stat turunan Workshop (diisi applyMetaStats):
    gatherYield: 2, hungerMul: 1, fireMul: 1,
    armorMul: 1, dodgeCdMul: 1, fireFuelMul: 1, // upgrade Fase 5
    regen: 0, // upgrade Darah Segar (v7): HP/detik
    stats: {
      woodGathered: 0, wolvesKilled: 0, berriesEaten: 0, built: 0, crafted: 0,
      fencesBuilt: 0, alphaKilled: false, bearsKilled: 0, relicsCollected: 0, trades: 0,
      ironGathered: 0, bossKilled: false, // statistik v7 (feat Penambang Besi & Pembunuh Raja)
    },
  };
  applyMetaStats(p, meta);
  p.hp = p.maxHp;
  p.inv.wood = 5 * upgradeLevel(meta, 'startwood'); // Bekal Kayu
  return p;
}

// Terapkan level Workshop ke stat pemain. Aman dipanggil ulang saat beli upgrade
// di tengah run: HP saat ini dipertahankan (hanya di-clamp ke max baru).
// --- Api & bahan bakar (Fase 2) ---
// Struktur api tanpa field fuel (mis. staging screenshot lama) dianggap penuh.
export function fireFuel(s) {
  return s.fuel === undefined ? FIRE_FUEL_MAX : s.fuel;
}
export function fireLit(s) {
  return fireFuel(s) > 0;
}
// Faktor cahaya 0..1: menyusut saat fuel rendah, 0 saat padam.
export function fireFuelFactor(s) {
  const f = fireFuel(s);
  if (f <= 0) return 0;
  return 0.35 + 0.65 * (f / FIRE_FUEL_MAX);
}

// Pakai alat sekali: kurangi durability, rusak bila habis. Mengembalikan true bila rusak.
export function wearTool(state, toolId) {
  const p = state.player;
  if (!p.tools[toolId]) return false;
  p.durability[toolId] = Math.max(0, (p.durability[toolId] || 0) - 1);
  if (p.durability[toolId] > 0) return false;
  p.tools[toolId] = false;
  const names = { axe: 'Kapak', spearWood: 'Tombak Kayu', spearStone: 'Tombak Batu', spearIron: 'Tombak Besi', swordIron: 'Pedang Besi' };
  state.floaters.push({ x: p.x, y: p.y - 48, text: `💥 ${names[toolId] || toolId} rusak!`, color: '#ef9a9a', life: 1.6 });
  sfx('break');
  spawnBurst(state, p.x, p.y, 'dust', 8);
  return true;
}

/** Terapkan level 10 upgrade Workshop ke stat pemain (aman dipanggil ulang di tengah run). */
export function applyMetaStats(p, meta) {
  p.maxHp = 100 + 10 * upgradeLevel(meta, 'health');
  p.speed = 185 * (1 + 0.05 * upgradeLevel(meta, 'speed'));
  p.gatherYield = 2 + upgradeLevel(meta, 'gather');
  p.hungerMul = 1 - 0.10 * upgradeLevel(meta, 'hunger');
  p.fireMul = 1 + 0.15 * upgradeLevel(meta, 'fire');
  p.armorMul = 1 - 0.10 * upgradeLevel(meta, 'armor'); // Kulit Tebal
  p.dodgeCdMul = 1 - 0.20 * upgradeLevel(meta, 'dodge'); // Langkah Bayangan
  p.fireFuelMul = 1 - 0.25 * upgradeLevel(meta, 'fuel'); // Api Hemat
  p.regen = REGEN_PER_LEVEL * upgradeLevel(meta, 'regen'); // Darah Segar (v7)
  p.hp = Math.min(p.hp, p.maxHp);
}

export function hasRelic(p, id) {
  return p.relics.includes(id);
}

export function playerDamage(player) {
  let dmg = PLAYER_BASE_DAMAGE;
  if (player.tools.swordIron) dmg = SWORD_IRON_DAMAGE;
  else if (player.tools.spearIron) dmg = SPEAR_IRON_DAMAGE;
  else if (player.tools.spearStone) dmg = SPEAR_STONE_DAMAGE;
  else if (player.tools.spearWood) dmg = SPEAR_WOOD_DAMAGE;
  if (hasRelic(player, 'fang')) dmg = Math.round(dmg * 1.2); // Taring Alpha
  return dmg;
}

export function playerGatherRate(player) {
  let rate = player.tools.axe ? 2.0 : 1.0;
  if (hasRelic(player, 'legs')) rate *= 1.25; // Kaki Rusa
  return rate;
}

export function playerSpeed(player) {
  // Bulu Cepat +10%; efek Lambat (status v7) memangkas kecepatan.
  return player.speed * (hasRelic(player, 'feather') ? 1.1 : 1) * statusSpeedMul(player);
}

// Radius cahaya pemain di malam hari (lentera / Lentera Abadi memperluas).
export function playerLightRadius(player) {
  let r = player.tools.lantern ? 185 : 90;
  if (hasRelic(player, 'eternal')) r = 185 * 1.6;
  return r;
}

/** Susun gelombang musuh malam ini (serigala/kelelawar/ular/golem/alpha; Beruang & Boss dijadwalkan main.js). */
export function spawnEnemiesForNight(state, rng) {
  const night = state.nightNumber;
  const diff = state.difficulty;
  const enemies = [];
  const normals = 2 + night + diff.wolfBonus;
  const fasts = night >= 2 ? Math.floor(night / 2) : 0;
  // Kurva lebih halus (Fase 3): kelelawar naik bertahap, bukan langsung 3 di malam 4.
  const bats = night >= 3 ? Math.min(4, night - 2) : 0;
  function edgePos() {
    const a = rng.range(0, Math.PI * 2);
    return { x: WORLD.cx + Math.cos(a) * (WORLD.rx - 80), y: WORLD.cy + Math.sin(a) * (WORLD.ry - 80) };
  }
  for (let i = 0; i < normals; i++) enemies.push(makeEnemy('normal', edgePos(), diff));
  for (let i = 0; i < fasts; i++) enemies.push(makeEnemy('fast', edgePos(), diff));
  for (let i = 0; i < bats; i++) enemies.push(makeEnemy('bat', edgePos(), diff));
  // Musuh khas biome (v7): Ular Rawa dari selatan (malam 3+), Golem dari Gunung (malam 5+).
  const ulars = night >= 3 ? Math.min(3, night - 2) : 0;
  for (let i = 0; i < ulars; i++) enemies.push(makeEnemy('ular', biomeEdgePos(rng, 'rawa'), diff));
  const golems = night >= 5 ? (night >= 8 ? 2 : 1) : 0; // 2 golem hanya endless malam 8+ (malam Boss 7 tetap adil)
  for (let i = 0; i < golems; i++) enemies.push(makeEnemy('golem', biomeEdgePos(rng, 'gunung'), diff));
  if (night === 3 || night === 5 || night === 7 || (state.endless && night % 3 === 0)) {
    enemies.push(makeEnemy('alpha', edgePos(), diff));
  }
  // Beruang TIDAK spawn di awal malam: dijadwalkan main.js dengan peringatan (Fase 3).
  // Boss Beruang Raja juga dijadwalkan main.js (malam 7 & endless berkala, v7).
  return enemies;
}

// Jumlah Beruang per malam (dipakai main.js untuk spawn tertunda + peringatan).
export function bearCountForNight(night) {
  if (night < 4) return 0;
  return night >= 6 ? 2 : 1;
}

// Spawn Beruang di tepi pulau. Beruang pertama (malam 4) lebih lemah (Fase 3).
export function spawnBear(state, rng, weakened) {
  const a = rng.range(0, Math.PI * 2);
  const pos = { x: WORLD.cx + Math.cos(a) * (WORLD.rx - 80), y: WORLD.cy + Math.sin(a) * (WORLD.ry - 80) };
  const bear = makeEnemy('bear', pos, state.difficulty);
  if (weakened) {
    bear.hp = BEAR_FIRST_HP;
    bear.maxHp = BEAR_FIRST_HP;
    bear.damage = BEAR_FIRST_DAMAGE * state.difficulty.wolfDamage;
  }
  state.wolves.push(bear);
  return bear;
}

// Spawn Boss Beruang Raja (v7, BossSystem): malam 7 + endless berkala.
// Dijadwalkan main.js bersama Beruang tertunda, dengan banner peringatan khusus.
export function spawnBoss(state, rng) {
  const a = rng.range(0, Math.PI * 2);
  const pos = { x: WORLD.cx + Math.cos(a) * (WORLD.rx - 80), y: WORLD.cy + Math.sin(a) * (WORLD.ry - 80) };
  const boss = makeEnemy('boss', pos, state.difficulty);
  state.wolves.push(boss);
  return boss;
}

// Apakah malam ini ada Boss? Malam 7 (klimaks) + tiap 4 malam di endless.
export function bossNight(night, endless) {
  return night === 7 || (endless && night > 7 && night % 4 === 3);
}

// Spawn satu musuh di tepi pulau (dipakai panel debug Fase 4).
export function spawnEnemy(state, kind) {
  const a = state.rng.range(0, Math.PI * 2);
  const pos = { x: WORLD.cx + Math.cos(a) * (WORLD.rx - 80), y: WORLD.cy + Math.sin(a) * (WORLD.ry - 80) };
  const e = makeEnemy(kind, pos, state.difficulty);
  state.wolves.push(e);
  return e;
}

function makeEnemy(kind, pos, diff) {
  const base = ENEMY_KINDS[kind];
  return {
    kind, x: pos.x, y: pos.y, hp: base.hp, maxHp: base.hp,
    speed: base.speed, damage: base.damage * diff.wolfDamage, r: base.radius,
    biteCd: 0, hitFlash: 0, wander: Math.random() * 10,
    slowT: 0, trapCd: 0, dead: false,
    // Mesin keadaan combat (Fase 3): chase -> windup (telegraph) -> lunge -> recover.
    mode: 'chase', modeT: 0, lungeDir: { x: 1, y: 0 },
    // Sebagian serigala biasa mengincar bangunan, bukan pemain.
    buildingAttacker: kind === 'normal' && Math.random() < BUILDING_ATTACKER_CHANCE,
    // Boss (v7): fase 1/2 + timer semburan api fase 2 (fireT>0 = sedang telegraph api).
    phase: 1, fireCd: 2, fireT: 0,
  };
}

function blockedByStructures(ent, structures, r) {
  for (const s of structures) {
    if (s.kind !== 'fence' && s.kind !== 'wall') continue;
    const dx = ent.x - s.x, dy = ent.y - s.y;
    const d = Math.hypot(dx, dy);
    const minD = r + 20;
    if (d > 0.01 && d < minD) {
      ent.x = s.x + (dx / d) * minD;
      ent.y = s.y + (dy / d) * minD;
    }
  }
}

/** Langkah pemain per frame: gerak/dodge, batas pulau, sembuh di api, regen. */
export function stepPlayer(state, move, dt) {
  const p = state.player;
  p.dodgeCd = Math.max(0, p.dodgeCd - dt);
  p.iframes = Math.max(0, p.iframes - dt);
  if (p.dodgeT > 0) {
    // Roll menghindar (Fase 3): meluncur cepat ke arah dodge, abaikan input gerak.
    p.dodgeT = Math.max(0, p.dodgeT - dt);
    const sp = playerSpeed(p) * DODGE_SPEED_MUL;
    p.x += p.dodgeDir.x * sp * dt;
    p.y += p.dodgeDir.y * sp * dt;
    if (Math.random() < 0.6) spawnBurst(state, p.x, p.y + 10, 'dust', 1);
  } else if (move.x !== 0 || move.y !== 0) {
    p.facing = { x: move.x, y: move.y };
    const sp = playerSpeed(p);
    p.x += move.x * sp * dt;
    p.y += move.y * sp * dt;
  }
  clampToIsland(p, 26);
  blockedByStructures(p, state.structures, p.r);
  p.attackCd = Math.max(0, p.attackCd - dt);
  p.attackAnim = Math.max(0, p.attackAnim - dt);
  p.hurtCd = Math.max(0, p.hurtCd - dt);
  // Api unggun menyembuhkan perlahan bila tidak kelaparan (radius ikut upgrade Api Besar).
  // Api padam (fuel habis) tidak menyembuhkan.
  for (const s of state.structures) {
    if (s.kind === 'campfire' && fireLit(s) && Math.hypot(s.x - p.x, s.y - p.y) < 110 * p.fireMul * fireFuelFactor(s) && p.hunger > 15) {
      p.hp = Math.min(p.maxHp, p.hp + CAMPFIRE_HEAL_RATE * dt);
    }
  }
  // Upgrade Darah Segar (v7): regen pasif kecil di mana pun.
  if (p.regen > 0 && p.hunger > 0) p.hp = Math.min(p.maxHp, p.hp + p.regen * dt);
}

// Kematian musuh: statistik + drop daging (serigala/beruang selalu, kelelawar/ular 50%,
// golem menjatuhkan Besi) + relic acak dari Alpha & Boss. Sekali per musuh (flag dead).
export function killEnemy(state, w) {
  if (w.dead) return;
  w.dead = true;
  const p = state.player;
  p.stats.wolvesKilled++;
  if (w.kind === 'alpha') p.stats.alphaKilled = true;
  if (w.kind === 'bear') p.stats.bearsKilled++;
  if (w.kind === 'boss') p.stats.bossKilled = true;
  // Relic Cincin Darah (v7): sembuh kecil tiap musuh kalah.
  if (hasRelic(p, 'blood')) p.hp = Math.min(p.maxHp, p.hp + BLOOD_RING_HEAL);
  state.floaters.push({ x: w.x, y: w.y - 44, text: w.kind === 'boss' ? '👑 RAJA KALAH!' : 'Kalah!', color: '#66bb6a', life: 1.1 });
  // Game feel: ledakan partikel + bunyi; musuh besar mengguncang layar.
  const big = w.kind === 'bear' || w.kind === 'alpha' || w.kind === 'boss' || w.kind === 'golem';
  spawnBurst(state, w.x, w.y, 'burst', w.kind === 'boss' ? 36 : big ? 22 : 10);
  sfx(big ? 'bigDie' : 'enemyDie');
  if (big) state.shake = Math.max(state.shake, w.kind === 'boss' ? SHAKE_BIG_DEATH + 6 : SHAKE_BIG_DEATH);
  if (w.kind === 'golem') {
    state.pickups.push({ kind: 'iron', x: w.x + 6, y: w.y + 8, bob: Math.random() * 6 });
  } else if ((w.kind !== 'bat' && w.kind !== 'ular') || Math.random() < 0.5) {
    state.pickups.push({ kind: 'meat', x: w.x + 6, y: w.y + 8, bob: Math.random() * 6 });
  }
  if (w.kind === 'alpha' || w.kind === 'boss') {
    const pool = RELICS.filter((r) => !p.relics.includes(r.id));
    if (pool.length > 0) {
      const relic = pool[Math.floor(Math.random() * pool.length)];
      state.pickups.push({ kind: 'relic', relicId: relic.id, x: w.x - 8, y: w.y - 6, bob: 0, warnCd: 0 });
    }
  }
}

// Gigitan ke pemain (Fase 3): hormati i-frame dodge + hurtCd. True bila kena.
// Status effect (v7): Ular -> Racun, Golem -> Lambat, Beruang/Boss -> peluang Berdarah.
function bitePlayer(state, w) {
  const p = state.player;
  if (p.hurtCd > 0 || p.iframes > 0) return false;
  // Zirah (Workshop Kulit Tebal + craft Zirah Kayu/Besi + relic Kulit Batu) mengurangi damage.
  const dmg = w.damage * p.armorMul * (p.tools.armorIron ? ARMOR_IRON_MUL : p.tools.armor ? ARMOR_CRAFT_MUL : 1) * (hasRelic(p, 'stoneSkin') ? STONE_SKIN_MUL : 1);
  p.hp -= dmg;
  p.hurtCd = HURT_COOLDOWN;
  state.damageTonight = true;
  state.floaters.push({ x: p.x, y: p.y - 30, text: '-' + Math.round(dmg), color: '#ef5350', life: 0.9 });
  const kb = (w.kind === 'bear' || w.kind === 'boss' || w.kind === 'golem') ? PLAYER_KNOCKBACK_BEAR : PLAYER_KNOCKBACK;
  const dx = p.x - w.x, dy = p.y - w.y, m = Math.hypot(dx, dy) || 1;
  p.x += (dx / m) * kb; p.y += (dy / m) * kb;
  clampToIsland(p, 26);
  state.shake = Math.max(state.shake, SHAKE_PLAYER_HURT);
  state.hurtFlash = 0.35;
  state.lastDamageSource = w.kind;
  // Status effect per jenis penyerang (StatusEffectSystem).
  if (w.kind === 'ular') applyStatus(state, 'poison', 'ular');
  else if (w.kind === 'golem') applyStatus(state, 'slow', 'golem');
  else if ((w.kind === 'bear' || w.kind === 'boss') && Math.random() < BLEED_CHANCE_BEAR) applyStatus(state, 'bleed', w.kind);
  spawnBurst(state, p.x, p.y, 'spark', 6);
  sfx('hurt');
  return true;
}

/** Langkah semua musuh: mesin keadaan chase/windup/lunge/recover + Boss fase 2 & semburan api. */
export function stepEnemies(state, dt) {
  const p = state.player;
  // Hanya api yang menyala yang mengusir serigala (Fase 2).
  const fires = state.structures.filter((s) => s.kind === 'campfire' && fireLit(s));
  const towers = state.structures.filter((s) => s.kind === 'menara' && fireLit(s));
  const traps = state.structures.filter((s) => s.kind === 'trap' && s.uses > 0);
  const blockers = state.structures.filter((s) => s.kind === 'fence' || s.kind === 'wall');
  for (const w of state.wolves) {
    if (w.dead) continue;
    w.biteCd = Math.max(0, w.biteCd - dt);
    w.hitFlash = Math.max(0, w.hitFlash - dt);
    w.slowT = Math.max(0, (w.slowT || 0) - dt);
    w.trapCd = Math.max(0, (w.trapCd || 0) - dt);
    w.wander += dt;
    if (!w.mode) w.mode = 'chase'; // musuh staging lama tanpa field mode
    // Jebakan: musuh yang menginjak kena damage + lambat, jebakan berkurang 1 pakai.
    if (w.trapCd <= 0) {
      for (const tr of traps) {
        if (tr.uses > 0 && Math.hypot(tr.x - w.x, tr.y - w.y) < 28) {
          tr.uses--;
          w.trapCd = 1.2;
          w.slowT = 2;
          w.hp -= TRAP_DAMAGE;
          w.hitFlash = 0.15;
          state.floaters.push({ x: w.x, y: w.y - 30, text: `🪤 -${TRAP_DAMAGE}`, color: '#ffd54f', life: 0.9 });
          if (w.hp <= 0) killEnemy(state, w);
          break;
        }
      }
    }
    if (w.dead) continue;
    const slowMul = w.slowT > 0 ? 0.5 : 1;
    const distP = Math.hypot(p.x - w.x, p.y - w.y);

    // --- Mode WINDUP: ancang-ancang (telegraph), diam di tempat ---
    if (w.mode === 'windup') {
      w.modeT -= dt;
      if (w.modeT <= 0) {
        if (w.kind === 'bear' || w.kind === 'golem' || w.kind === 'boss') {
          // Serangan area (hantaman): kena bila pemain masih di lingkaran depan.
          const dx = p.x - w.x, dy = p.y - w.y, m = Math.hypot(dx, dy) || 1;
          const sx = w.x + (dx / m) * (w.r + 16), sy = w.y + (dy / m) * (w.r + 16);
          const slamR = w.kind === 'boss' ? 68 : 54;
          spawnBurst(state, sx, sy, 'dust', 10);
          state.shake = Math.max(state.shake, w.kind === 'boss' ? 7 : 4);
          if (Math.hypot(p.x - sx, p.y - sy) < slamR) bitePlayer(state, w);
          w.mode = 'recover'; w.modeT = 0.55; w.biteCd = BEAR_BITE_COOLDOWN;
        } else {
          // Serigala/Kelelawar/Ular menerjang ke posisi pemain saat ini.
          const dx = p.x - w.x, dy = p.y - w.y, m = Math.hypot(dx, dy) || 1;
          w.lungeDir = { x: dx / m, y: dy / m };
          w.mode = 'lunge'; w.modeT = LUNGE_TIME;
        }
      }
      clampToIsland(w, 30);
      continue;
    }

    // --- Mode LUNGE: terjang cepat; kontak = gigitan ---
    if (w.mode === 'lunge') {
      const sp = w.speed * LUNGE_SPEED_MUL * slowMul;
      w.x += w.lungeDir.x * sp * dt;
      w.y += w.lungeDir.y * sp * dt;
      w.modeT -= dt;
      if (distP < w.r + p.r + 2) {
        bitePlayer(state, w);
        w.mode = 'recover'; w.modeT = 0.35; w.biteCd = BITE_COOLDOWN;
      } else if (w.modeT <= 0) {
        w.mode = 'recover'; w.modeT = 0.3; w.biteCd = 0.7;
      }
      clampToIsland(w, 30);
      if (w.kind !== 'bat') blockedByStructures(w, state.structures, w.r);
      continue;
    }

    // --- Mode RECOVER: jeda singkat setelah menyerang ---
    if (w.mode === 'recover') {
      w.modeT -= dt;
      const dx = p.x - w.x, dy = p.y - w.y, m = Math.hypot(dx, dy) || 1;
      w.x += (dx / m) * w.speed * 0.35 * slowMul * dt;
      w.y += (dy / m) * w.speed * 0.35 * slowMul * dt;
      if (w.modeT <= 0) w.mode = 'chase';
      clampToIsland(w, 30);
      if (w.kind !== 'bat') blockedByStructures(w, state.structures, w.r);
      continue;
    }

    // --- BOSS (v7, BossSystem): transisi fase 2 + semburan api ---
    if (w.kind === 'boss') {
      if (w.phase === 1 && w.hp <= w.maxHp * BOSS_PHASE2_HP) {
        w.phase = 2;
        state.banner = '👑 BERUANG RAJA MENGAMUK! Fase 2!';
        state.bannerT = 3;
        state.shake = Math.max(state.shake, 12);
        spawnBurst(state, w.x, w.y, 'burst', 24);
        sfx('bearWarn');
        // Raungan: dorong pemain bila terlalu dekat.
        if (distP < 160) {
          const dx = p.x - w.x, dy = p.y - w.y, m = Math.hypot(dx, dy) || 1;
          p.x += (dx / m) * 40; p.y += (dy / m) * 40;
          clampToIsland(p, 26);
        }
      }
      // Semburan api fase 2: telegraph lingkaran di depan boss, lalu meledak.
      if (w.phase === 2) {
        w.fireCd = Math.max(0, (w.fireCd || 0) - dt);
        if (w.fireT > 0) {
          w.fireT -= dt;
          if (w.fireT <= 0) {
            const dx = p.x - w.x, dy = p.y - w.y, m = Math.hypot(dx, dy) || 1;
            const fx = w.x + (dx / m) * (w.r + 40), fy = w.y + (dy / m) * (w.r + 40);
            spawnBurst(state, fx, fy, 'spark', 18);
            spawnBurst(state, fx, fy, 'burst', 10);
            state.shake = Math.max(state.shake, 6);
            sfx('bigDie');
            if (Math.hypot(p.x - fx, p.y - fy) < BOSS_FIRE_RADIUS && p.hurtCd <= 0 && p.iframes <= 0) {
              const dmg = BOSS_FIRE_DAMAGE * p.armorMul * (p.tools.armorIron ? ARMOR_IRON_MUL : p.tools.armor ? ARMOR_CRAFT_MUL : 1);
              p.hp -= dmg;
              p.hurtCd = HURT_COOLDOWN;
              state.damageTonight = true;
              state.lastDamageSource = 'boss';
              state.hurtFlash = 0.35;
              state.floaters.push({ x: p.x, y: p.y - 30, text: '-' + Math.round(dmg), color: '#ff7043', life: 0.9 });
              applyStatus(state, 'burn', 'boss');
            }
            w.fireCd = BOSS_FIRE_COOLDOWN;
          }
          clampToIsland(w, 30);
          continue; // diam saat menyembur
        }
        if (w.fireCd <= 0 && distP < 260 && w.mode === 'chase') {
          w.fireT = BOSS_FIRE_WINDUP;
          sfx('bearWarn');
          clampToIsland(w, 30);
          continue;
        }
      }
    }

    // --- Mode CHASE ---
    // Pengincar bangunan: serang pagar/dinding terdekat (Fase 3).
    if (w.buildingAttacker && blockers.length > 0) {
      let target = null, bd = 1e9;
      for (const s of blockers) {
        const d = Math.hypot(s.x - w.x, s.y - w.y);
        if (d < bd) { bd = d; target = s; }
      }
      if (target && bd < w.r + 26) {
        if (w.biteCd <= 0) {
          w.biteCd = BITE_COOLDOWN;
          target.hp = (target.hp ?? STRUCTURE_HP[target.kind]) - w.damage;
          state.floaters.push({ x: target.x, y: target.y - 30, text: '💥', color: '#ffb74d', life: 0.7 });
          spawnBurst(state, target.x, target.y, 'dust', 4);
          sfx('hit');
        }
        clampToIsland(w, 30);
        continue;
      }
      if (target) {
        const dx = target.x - w.x, dy = target.y - w.y, m = Math.hypot(dx, dy) || 1;
        w.x += (dx / m) * w.speed * slowMul * dt;
        w.y += (dy / m) * w.speed * slowMul * dt;
        clampToIsland(w, 30);
        blockedByStructures(w, state.structures.filter((s) => s !== target), w.r);
        continue;
      }
    }

    let tx = p.x, ty = p.y;
    // Kelelawar menyerang dari samping: titik target bergeser tegak lurus arah pemain.
    if (w.kind === 'bat') {
      const dx = p.x - w.x, dy = p.y - w.y, m = Math.hypot(dx, dy) || 1;
      const side = Math.sin(w.wander * 0.8) * 70;
      tx = p.x + (-dy / m) * side;
      ty = p.y + (dx / m) * side;
    }
    // Serigala biasa/cepat enggan masuk lingkaran api & menara; Alpha/Beruang berani, Kelelawar terbang bebas.
    if (w.kind === 'normal' || w.kind === 'fast') {
      for (const f of fires) {
        const d = Math.hypot(f.x - w.x, f.y - w.y);
        if (d < 150 * p.fireMul * fireFuelFactor(f)) { tx = w.x + (w.x - f.x) * 0.6; ty = w.y + (w.y - f.y) * 0.6; }
      }
      for (const f of towers) {
        const d = Math.hypot(f.x - w.x, f.y - w.y);
        if (d < 220 * fireFuelFactor(f)) { tx = w.x + (w.x - f.x) * 0.7; ty = w.y + (w.y - f.y) * 0.7; }
      }
    }
    const dx = tx - w.x, dy = ty - w.y;
    const d = Math.hypot(dx, dy) || 1;
    const bossSpeedMul = w.kind === 'boss' && w.phase === 2 ? BOSS_PHASE2_SPEED_MUL : 1;
    const sp = w.speed * slowMul * bossSpeedMul;
    // Picu telegraph bila cukup dekat & siap menyerang (Fase 3).
    let triggered = false;
    if (w.biteCd <= 0) {
      if ((w.kind === 'bear' || w.kind === 'golem' || w.kind === 'boss') && distP < w.r + p.r + 34) { w.mode = 'windup'; w.modeT = w.kind === 'golem' ? 0.8 : BEAR_WINDUP; triggered = true; }
      else if ((w.kind === 'normal' || w.kind === 'fast' || w.kind === 'alpha') && distP < 95) { w.mode = 'windup'; w.modeT = WOLF_WINDUP; triggered = true; }
      else if (w.kind === 'bat' && distP < 110) { w.mode = 'windup'; w.modeT = BAT_WINDUP; triggered = true; }
      else if (w.kind === 'ular' && distP < 95) { w.mode = 'windup'; w.modeT = BAT_WINDUP; triggered = true; }
    }
    if (!triggered) {
      if (d > w.r + p.r - 2) {
        let vx = (dx / d) * sp, vy = (dy / d) * sp;
        if (w.kind === 'bat') {
          // Kelelawar: gerakan menyamping sinus supaya susah ditebak.
          const sway = Math.sin(w.wander * 6) * 90;
          vx += (-dy / d) * sway;
          vy += (dx / d) * sway;
        } else if (w.kind === 'ular') {
          // Ular: melata zig-zag (sinus tegak lurus arah gerak).
          const sway = Math.sin(w.wander * 8) * 70;
          vx += (-dy / d) * sway;
          vy += (dx / d) * sway;
        }
        w.x += vx * dt;
        w.y += vy * dt;
      } else if (w.biteCd <= 0) {
        // Kontak langsung (pemain menabrak musuh): gigitan biasa.
        bitePlayer(state, w);
        w.biteCd = BITE_COOLDOWN;
      }
    }
    clampToIsland(w, 30);
    if (w.kind !== 'bat') blockedByStructures(w, state.structures, w.r); // kelelawar terbang melewati pagar
  }
  // Bangunan hancur oleh pengincar bangunan.
  for (const s of state.structures) {
    if ((s.kind === 'fence' || s.kind === 'wall') && s.hp !== undefined && s.hp <= 0 && !s.destroyed) {
      s.destroyed = true;
      spawnBurst(state, s.x, s.y, 'burst', 12);
      state.floaters.push({ x: s.x, y: s.y - 34, text: s.kind === 'fence' ? 'Pagar hancur!' : 'Dinding hancur!', color: '#ef9a9a', life: 1.4 });
      sfx('break');
    }
  }
  state.structures = state.structures.filter((s) => !s.destroyed && (s.kind !== 'trap' || s.uses > 0));
  state.wolves = state.wolves.filter((w) => !w.dead && w.hp > 0);
}

/** Serangan pemain ke semua musuh dalam jangkauan; true bila ada yang kena (untuk hit-stop). */
export function playerAttack(state) {
  const p = state.player;
  if (p.attackCd > 0) return false;
  p.attackCd = ATTACK_COOLDOWN;
  p.attackAnim = 0.22;
  const dmg = playerDamage(p);
  const reach = p.tools.swordIron || p.tools.spearIron || p.tools.spearStone || p.tools.spearWood ? ATTACK_REACH_SPEAR : ATTACK_REACH_FIST;
  let hit = false;
  for (const w of state.wolves) {
    if (w.dead) continue;
    const d = Math.hypot(w.x - p.x, w.y - p.y);
    if (d < reach + w.r) {
      w.hp -= dmg;
      w.hitFlash = 0.15;
      const dx = w.x - p.x, dy = w.y - p.y, m = Math.hypot(dx, dy) || 1;
      const knock = (w.kind === 'bear' || w.kind === 'golem') ? 5 : w.kind === 'boss' ? 2 : 18; // musuh berat susah terdorong
      w.x += (dx / m) * knock; w.y += (dy / m) * knock;
      state.floaters.push({ x: w.x, y: w.y - 26, text: '-' + dmg, color: '#ffd54f', life: 0.8 });
      spawnBurst(state, w.x, w.y, 'spark', 7); // percikan saat serangan kena
      // Pukulan membatalkan ancang-ancang musuh ringan (Beruang/Golem/Boss terlalu berat).
      if (w.mode === 'windup' && w.kind !== 'bear' && w.kind !== 'golem' && w.kind !== 'boss') { w.mode = 'recover'; w.modeT = 0.3; }
      hit = true;
      if (w.hp <= 0) killEnemy(state, w);
    }
  }
  // Senjata aus sekali per ayunan yang mengenai musuh (Fase 2).
  if (hit) {
    if (p.tools.swordIron) wearTool(state, 'swordIron');
    else if (p.tools.spearIron) wearTool(state, 'spearIron');
    else if (p.tools.spearStone) wearTool(state, 'spearStone');
    else if (p.tools.spearWood) wearTool(state, 'spearWood');
  }
  sfx(hit ? 'hit' : 'swing');
  return hit;
}
