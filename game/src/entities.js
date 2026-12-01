// Entitas: pemain, serigala (3 jenis), bangunan. Update per langkah tetap 1/60.
import { WOLF_KINDS, WORLD } from './config.js';
import { clampToIsland } from './world.js';

export function createPlayer() {
  return {
    x: WORLD.cx, y: WORLD.cy, r: 16, speed: 185,
    hp: 100, maxHp: 100, hunger: 100, maxHunger: 100,
    facing: { x: 0, y: 1 }, attackCd: 0, attackAnim: 0, hurtCd: 0,
    gatherTarget: null, gatherProgress: 0,
    inv: { wood: 0, berry: 0, stone: 0 },
    tools: { axe: false, spearWood: false, spearStone: false, lantern: false },
    bandages: 0,
    stats: { woodGathered: 0, wolvesKilled: 0, berriesEaten: 0, built: 0, alphaKilled: false },
  };
}

export function playerDamage(player) {
  if (player.tools.spearStone) return 20;
  if (player.tools.spearWood) return 14;
  return 8;
}

export function playerGatherRate(player) {
  return player.tools.axe ? 2.0 : 1.0;
}

export function spawnWolvesForNight(state, rng) {
  const night = state.nightNumber;
  const diff = state.difficulty;
  const wolves = [];
  const normals = 2 + night + diff.wolfBonus;
  const fasts = night >= 2 ? Math.floor(night / 2) : 0;
  function edgePos() {
    const a = rng.range(0, Math.PI * 2);
    return { x: WORLD.cx + Math.cos(a) * (WORLD.rx - 80), y: WORLD.cy + Math.sin(a) * (WORLD.ry - 80) };
  }
  for (let i = 0; i < normals; i++) wolves.push(makeWolf('normal', edgePos(), diff));
  for (let i = 0; i < fasts; i++) wolves.push(makeWolf('fast', edgePos(), diff));
  if (night === 3 || night === 5 || night === 7 || (state.endless && night % 3 === 0)) {
    wolves.push(makeWolf('alpha', edgePos(), diff));
  }
  return wolves;
}

function makeWolf(kind, pos, diff) {
  const base = WOLF_KINDS[kind];
  return {
    kind, x: pos.x, y: pos.y, hp: base.hp, maxHp: base.hp,
    speed: base.speed, damage: base.damage * diff.wolfDamage, r: base.radius,
    biteCd: 0, hitFlash: 0, wander: Math.random() * 10,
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
    p.x += move.x * p.speed * dt;
    p.y += move.y * p.speed * dt;
  }
  clampToIsland(p, 26);
  blockedByStructures(p, state.structures, p.r);
  p.attackCd = Math.max(0, p.attackCd - dt);
  p.attackAnim = Math.max(0, p.attackAnim - dt);
  p.hurtCd = Math.max(0, p.hurtCd - dt);
  // Api unggun menyembuhkan perlahan bila tidak kelaparan.
  for (const s of state.structures) {
    if (s.kind === 'campfire' && Math.hypot(s.x - p.x, s.y - p.y) < 110 && p.hunger > 15) {
      p.hp = Math.min(p.maxHp, p.hp + 2.2 * dt);
    }
  }
}

export function stepWolves(state, dt) {
  const p = state.player;
  const fires = state.structures.filter((s) => s.kind === 'campfire');
  for (const w of state.wolves) {
    w.biteCd = Math.max(0, w.biteCd - dt);
    w.hitFlash = Math.max(0, w.hitFlash - dt);
    w.wander += dt;
    let tx = p.x, ty = p.y;
    // Serigala biasa/cepat enggan masuk lingkaran api; Alpha berani.
    if (w.kind !== 'alpha') {
      for (const f of fires) {
        const d = Math.hypot(f.x - w.x, f.y - w.y);
        if (d < 150) { tx = w.x + (w.x - f.x) * 0.6; ty = w.y + (w.y - f.y) * 0.6; }
      }
    }
    const dx = tx - w.x, dy = ty - w.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d > w.r + p.r - 2) {
      w.x += (dx / d) * w.speed * dt;
      w.y += (dy / d) * w.speed * dt;
    } else if (w.biteCd <= 0 && p.hurtCd <= 0) {
      p.hp -= w.damage;
      p.hurtCd = 0.6;
      w.biteCd = 0.9;
      state.floaters.push({ x: p.x, y: p.y - 30, text: '-' + Math.round(w.damage), color: '#ef5350', life: 0.9 });
    }
    clampToIsland(w, 30);
    blockedByStructures(w, state.structures, w.r);
  }
  state.wolves = state.wolves.filter((w) => w.hp > 0);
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
    const d = Math.hypot(w.x - p.x, w.y - p.y);
    if (d < reach + w.r) {
      w.hp -= dmg;
      w.hitFlash = 0.15;
      const dx = w.x - p.x, dy = w.y - p.y, m = Math.hypot(dx, dy) || 1;
      w.x += (dx / m) * 18; w.y += (dy / m) * 18;
      state.floaters.push({ x: w.x, y: w.y - 26, text: '-' + dmg, color: '#ffd54f', life: 0.8 });
      hit = true;
      if (w.hp <= 0) {
        p.stats.wolvesKilled++;
        if (w.kind === 'alpha') p.stats.alphaKilled = true;
        state.floaters.push({ x: w.x, y: w.y - 44, text: 'Kalah!', color: '#66bb6a', life: 1.1 });
      }
    }
  }
  return hit;
}
