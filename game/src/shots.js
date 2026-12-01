// Staging screenshot deterministik: ?shot=day|night|build|over (&seed=N).
// Setiap adegan menata state lalu membekukan update — renderer tetap menggambar frame yang sama.
import { WORLD } from './config.js';

export function stageShot(name, state) {
  const p = state.player;
  state.bannerT = 0;
  state.prompt = '';
  if (name === 'day') {
    // Siang hari 2: gathering + inventory terisi + api unggun terlihat.
    state.phase = 'day'; state.dayNumber = 2; state.nightNumber = 1; state.phaseT = 18;
    state.darkness = 0; state.storm = false; state.wolves = [];
    p.x = WORLD.cx + 60; p.y = WORLD.cy + 40;
    p.hp = 88; p.hunger = 72;
    p.inv = { wood: 12, berry: 6, stone: 8 };
    p.tools.axe = true; p.tools.spearWood = true;
    p.bandages = 1;
    const tree = state.world.trees.find((t) => t.alive);
    if (tree) { p.x = tree.x + 42; p.y = tree.y + 30; p.gatherTarget = tree; p.gatherProgress = 0.6; }
    // Api unggun + pagar dekat pemain supaya "something built" terlihat di frame yang sama.
    state.structures = [
      { kind: 'campfire', x: p.x - 130, y: p.y - 60 },
      { kind: 'fence', x: p.x - 130, y: p.y + 40 },
      { kind: 'wall', x: p.x + 150, y: p.y + 80 },
    ];
    state.prompt = 'Tahan E untuk menebang pohon 🪵';
    return { screen: 'play' };
  }
  if (name === 'night') {
    // Malam 3: api unggun menyala + 3 serigala (termasuk Alpha) mendekat.
    state.phase = 'night'; state.dayNumber = 3; state.nightNumber = 3; state.phaseT = 12;
    state.darkness = 1; state.storm = false;
    p.x = WORLD.cx; p.y = WORLD.cy + 20;
    p.hp = 76; p.hunger = 58;
    p.inv = { wood: 7, berry: 3, stone: 4 };
    p.tools.axe = true; p.tools.spearWood = true; p.tools.lantern = true;
    p.bandages = 2;
    p.facing = { x: 1, y: 0 }; p.attackAnim = 0.2;
    state.structures = [
      { kind: 'campfire', x: WORLD.cx - 30, y: WORLD.cy - 40 },
      { kind: 'fence', x: WORLD.cx - 110, y: WORLD.cy + 30 },
      { kind: 'wall', x: WORLD.cx - 110, y: WORLD.cy + 80 },
    ];
    state.wolves = [
      { kind: 'normal', x: WORLD.cx + 230, y: WORLD.cy - 30, hp: 30, maxHp: 30, speed: 95, damage: 8, r: 16, biteCd: 0, hitFlash: 0, wander: 0 },
      { kind: 'fast', x: WORLD.cx + 190, y: WORLD.cy + 90, hp: 18, maxHp: 18, speed: 150, damage: 6, r: 12, biteCd: 0, hitFlash: 0, wander: 0 },
      { kind: 'alpha', x: WORLD.cx + 300, y: WORLD.cy + 20, hp: 96, maxHp: 110, speed: 105, damage: 16, r: 24, biteCd: 0, hitFlash: 0, wander: 0 },
    ];
    state.prompt = 'SPACE untuk menyerang serigala!';
    return { screen: 'play' };
  }
  if (name === 'build') {
    // Siang + panel craft terbuka dengan semua 8 resep.
    state.phase = 'day'; state.dayNumber = 2; state.nightNumber = 1; state.phaseT = 10;
    state.darkness = 0; state.storm = false; state.wolves = [];
    p.x = WORLD.cx; p.y = WORLD.cy;
    p.hp = 94; p.hunger = 81;
    p.inv = { wood: 14, berry: 5, stone: 9 };
    p.tools.axe = true;
    p.bandages = 1;
    state.structures = [{ kind: 'campfire', x: WORLD.cx - 60, y: WORLD.cy - 40 }];
    state.craftOpen = true;
    return { screen: 'play' };
  }
  // over: layar game over malam 5 dengan feats.
  state.phase = 'night'; state.dayNumber = 5; state.nightNumber = 5;
  state.nightsSurvived = 4;
  state.darkness = 1;
  p.hp = 0; p.hunger = 22;
  p.stats = { woodGathered: 34, wolvesKilled: 7, berriesEaten: 6, built: 6, alphaKilled: true };
  state.featsEarned = new Set(['firstFire', 'lumber', 'hunter', 'berryEater', 'builder', 'threeNights', 'alphaKiller']);
  return { screen: 'over' };
}
