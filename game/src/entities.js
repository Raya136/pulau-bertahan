// Entitas: pemain (stat diturunkan dari upgrade Workshop + relic), 5 jenis musuh
// (3 serigala, Kelelawar terbang, Beruang tank), jebakan, dan drop (daging/relic).
// Update per langkah tetap 1/60.
import { ENEMY_KINDS, RELICS, WORLD } from './config.js';
import { upgradeLevel } from './meta.js';
import { clampToIsland } from './world.js';

export function createPlayer(meta) {
  const p = {
    x: WORLD.cx, y: WORLD.cy, r: 16, speed: 185,
    hp: 100, maxHp: 100, hunger: 100, maxHunger: 100,
    facing: { x: 0, y: 1 }, attackCd: 0, attackAnim: 0, hurtCd: 0,
    gatherTarget: null, gatherProgress: 0,
    inv: { wood: 0, berry: 0, stone: 0, meat: 0, cooked: 0 },
    tools: { axe: false, spearWood: false, spearStone: false, lantern: false, panci: false },
    bandages: 0,
    relics: [], // id relic yang dipegang run ini (maks RELIC_SLOTS)
    // Stat turunan Workshop (diisi applyMetaStats):
    gatherYield: 2, hungerMul: 1, fireMul: 1,
    stats: {
      woodGathered: 0, wolvesKilled: 0, berriesEaten: 0, built: 0, crafted: 0,
      fencesBuilt: 0, alphaKilled: false, bearsKilled: 0, relicsCollected: 0,
    },
  };
  applyMetaStats(p, meta);
  p.hp = p.maxHp;
  p.inv.wood = 5 * upgradeLevel(meta, 'startwood'); // Bekal Kayu
  return p;
}

// Terapkan level Workshop ke stat pemain. Aman dipanggil ulang saat beli upgrade
// di tengah run: HP saat ini dipertahankan (hanya di-clamp ke max baru).
export function applyMetaStats(p, meta) {
  p.maxHp = 100 + 10 * upgradeLevel(meta, 'health');
  p.speed = 185 * (1 + 0.05 * upgradeLevel(meta, 'speed'));
  p.gatherYield = 2 + upgradeLevel(meta, 'gather');
  p.hungerMul = 1 - 0.10 * upgradeLevel(meta, 'hunger');
  p.fireMul = 1 + 0.15 * upgradeLevel(meta, 'fire');
  p.hp = Math.min(p.hp, p.maxHp);
}

export function hasRelic(p, id) {
  return p.relics.includes(id);
}

export function playerDamage(player) {
  let dmg = 8;
  if (player.tools.spearStone) dmg = 20;
  else if (player.tools.spearWood) dmg = 14;
  if (hasRelic(player, 'fang')) dmg = Math.round(dmg * 1.2); // Taring Alpha
  return dmg;
}

export function playerGatherRate(player) {
  let rate = player.tools.axe ? 2.0 : 1.0;
  if (hasRelic(player, 'legs')) rate *= 1.25; // Kaki Rusa
  return rate;
}

export function playerSpeed(player) {
  return player.speed * (hasRelic(player, 'feather') ? 1.1 : 1); // Bulu Cepat
}

// Radius cahaya pemain di malam hari (lentera / Lentera Abadi memperluas).
export function playerLightRadius(player) {
  let r = player.tools.lantern ? 185 : 90;
  if (hasRelic(player, 'eternal')) r = 185 * 1.6;
  return r;
}

export function spawnEnemiesForNight(state, rng) {
  const night = state.nightNumber;
  const diff = state.difficulty;
  const enemies = [];
  const normals = 2 + night + diff.wolfBonus;
  const fasts = night >= 2 ? Math.floor(night / 2) : 0;
  const bats = night >= 2 ? Math.min(5, night - 1) : 0;
  const bears = night >= 4 ? (night >= 6 ? 2 : 1) : 0;
  function edgePos() {
    const a = rng.range(0, Math.PI * 2);
    return { x: WORLD.cx + Math.cos(a) * (WORLD.rx - 80), y: WORLD.cy + Math.sin(a) * (WORLD.ry - 80) };
  }
  for (let i = 0; i < normals; i++) enemies.push(makeEnemy('normal', edgePos(), diff));
  for (let i = 0; i < fasts; i++) enemies.push(makeEnemy('fast', edgePos(), diff));
  for (let i = 0; i < bats; i++) enemies.push(makeEnemy('bat', edgePos(), diff));
  for (let i = 0; i < bears; i++) enemies.push(makeEnemy('bear', edgePos(), diff));
  if (night === 3 || night === 5 || night === 7 || (state.endless && night % 3 === 0)) {
    enemies.push(makeEnemy('alpha', edgePos(), diff));
  }
  return enemies;
}

function makeEnemy(kind, pos, diff) {
  const base = ENEMY_KINDS[kind];
  return {
    kind, x: pos.x, y: pos.y, hp: base.hp, maxHp: base.hp,
    speed: base.speed, damage: base.damage * diff.wolfDamage, r: base.radius,
    biteCd: 0, hitFlash: 0, wander: Math.random() * 10,
    slowT: 0, trapCd: 0, dead: false,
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

export function stepPlayer(state, move, dt) {
  const p = state.player;
  if (move.x !== 0 || move.y !== 0) {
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
  for (const s of state.structures) {
    if (s.kind === 'campfire' && Math.hypot(s.x - p.x, s.y - p.y) < 110 * p.fireMul && p.hunger > 15) {
      p.hp = Math.min(p.maxHp, p.hp + 2.2 * dt);
    }
  }
}

// Kematian musuh: statistik + drop daging (selalu dari serigala/beruang, 50% kelelawar)
// + relic acak dari Alpha. Dipanggil sekali per musuh (flag dead).
export function killEnemy(state, w) {
  if (w.dead) return;
  w.dead = true;
  const p = state.player;
  p.stats.wolvesKilled++;
  if (w.kind === 'alpha') p.stats.alphaKilled = true;
  if (w.kind === 'bear') p.stats.bearsKilled++;
  state.floaters.push({ x: w.x, y: w.y - 44, text: 'Kalah!', color: '#66bb6a', life: 1.1 });
  if (w.kind !== 'bat' || Math.random() < 0.5) {
    state.pickups.push({ kind: 'meat', x: w.x + 6, y: w.y + 8, bob: Math.random() * 6 });
  }
  if (w.kind === 'alpha') {
    const pool = RELICS.filter((r) => !p.relics.includes(r.id));
    if (pool.length > 0) {
      const relic = pool[Math.floor(Math.random() * pool.length)];
      state.pickups.push({ kind: 'relic', relicId: relic.id, x: w.x - 8, y: w.y - 6, bob: 0, warnCd: 0 });
    }
  }
}

export function stepEnemies(state, dt) {
  const p = state.player;
  const fires = state.structures.filter((s) => s.kind === 'campfire');
  const towers = state.structures.filter((s) => s.kind === 'menara');
  const traps = state.structures.filter((s) => s.kind === 'trap' && s.uses > 0);
  for (const w of state.wolves) {
    if (w.dead) continue;
    w.biteCd = Math.max(0, w.biteCd - dt);
    w.hitFlash = Math.max(0, w.hitFlash - dt);
    w.slowT = Math.max(0, (w.slowT || 0) - dt);
    w.trapCd = Math.max(0, (w.trapCd || 0) - dt);
    w.wander += dt;
    // Jebakan: musuh yang menginjak kena damage + lambat, jebakan berkurang 1 pakai.
    if (w.trapCd <= 0) {
      for (const tr of traps) {
        if (tr.uses > 0 && Math.hypot(tr.x - w.x, tr.y - w.y) < 28) {
          tr.uses--;
          w.trapCd = 1.2;
          w.slowT = 2;
          w.hp -= 25;
          w.hitFlash = 0.15;
          state.floaters.push({ x: w.x, y: w.y - 30, text: '🪤 -25', color: '#ffd54f', life: 0.9 });
          if (w.hp <= 0) killEnemy(state, w);
          break;
        }
      }
    }
    if (w.dead) continue;
    let tx = p.x, ty = p.y;
    // Serigala biasa/cepat enggan masuk lingkaran api & menara; Alpha/Beruang berani, Kelelawar terbang bebas.
    if (w.kind === 'normal' || w.kind === 'fast') {
      for (const f of fires) {
        const d = Math.hypot(f.x - w.x, f.y - w.y);
        if (d < 150 * p.fireMul) { tx = w.x + (w.x - f.x) * 0.6; ty = w.y + (w.y - f.y) * 0.6; }
      }
      for (const f of towers) {
        const d = Math.hypot(f.x - w.x, f.y - w.y);
        if (d < 220) { tx = w.x + (w.x - f.x) * 0.7; ty = w.y + (w.y - f.y) * 0.7; }
      }
    }
    const dx = tx - w.x, dy = ty - w.y;
    const d = Math.hypot(dx, dy) || 1;
    const sp = w.speed * (w.slowT > 0 ? 0.5 : 1);
    if (d > w.r + p.r - 2) {
      let vx = (dx / d) * sp, vy = (dy / d) * sp;
      if (w.kind === 'bat') {
        // Kelelawar: gerakan menyamping sinus supaya susah ditebak.
        const sway = Math.sin(w.wander * 6) * 90;
        vx += (-dy / d) * sway;
        vy += (dx / d) * sway;
      }
      w.x += vx * dt;
      w.y += vy * dt;
    } else if (w.biteCd <= 0 && p.hurtCd <= 0) {
      p.hp -= w.damage;
      p.hurtCd = 0.6;
      w.biteCd = 0.9;
      state.damageTonight = true;
      state.floaters.push({ x: p.x, y: p.y - 30, text: '-' + Math.round(w.damage), color: '#ef5350', life: 0.9 });
    }
    clampToIsland(w, 30);
    if (w.kind !== 'bat') blockedByStructures(w, state.structures, w.r); // kelelawar terbang melewati pagar
  }
  // Jebakan habis pakai hilang.
  state.structures = state.structures.filter((s) => s.kind !== 'trap' || s.uses > 0);
  state.wolves = state.wolves.filter((w) => !w.dead && w.hp > 0);
}

export function playerAttack(state) {
  const p = state.player;
  if (p.attackCd > 0) return false;
  p.attackCd = 0.42;
  p.attackAnim = 0.22;
  const dmg = playerDamage(p);
  const reach = p.tools.spearStone || p.tools.spearWood ? 62 : 48;
  let hit = false;
  for (const w of state.wolves) {
    if (w.dead) continue;
    const d = Math.hypot(w.x - p.x, w.y - p.y);
    if (d < reach + w.r) {
      w.hp -= dmg;
      w.hitFlash = 0.15;
      const dx = w.x - p.x, dy = w.y - p.y, m = Math.hypot(dx, dy) || 1;
      const knock = w.kind === 'bear' ? 5 : 18; // beruang berat, susah terdorong
      w.x += (dx / m) * knock; w.y += (dy / m) * knock;
      state.floaters.push({ x: w.x, y: w.y - 26, text: '-' + dmg, color: '#ffd54f', life: 0.8 });
      hit = true;
      if (w.hp <= 0) killEnemy(state, w);
    }
  }
  return hit;
}
