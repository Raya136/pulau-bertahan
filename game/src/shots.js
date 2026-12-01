// Staging screenshot deterministik: ?shot=day|night|build|over (&seed=N).
// Setiap adegan menata state lalu membekukan update — renderer tetap menggambar frame yang sama.
import { WORLD } from './config.js';

export function stageShot(name, state) {
  const p = state.player;
  state.bannerT = 0;
  state.prompt = '';
  state.floaters = [];
  state.time = 12.3; // fase animasi api/ombak yang enak dilihat di frame statis
  if (name === 'day') {
    // Siang hari 2: gathering + inventory terisi + api unggun + deretan pagar + teks pickup.
    state.phase = 'day'; state.dayNumber = 2; state.nightNumber = 1; state.phaseT = 18;
    state.darkness = 0; state.storm = false; state.wolves = [];
    p.x = WORLD.cx + 60; p.y = WORLD.cy + 40;
    p.hp = 88; p.hunger = 72;
    p.inv = { wood: 12, berry: 6, stone: 8 };
    p.tools.axe = true; p.tools.spearWood = true;
    p.bandages = 1;
    const tree = state.world.trees.find((t) => t.alive);
    if (tree) { p.x = tree.x + 42; p.y = tree.y + 30; p.gatherTarget = tree; p.gatherProgress = 0.6; }
    // Api unggun + deretan pagar + dinding dekat pemain supaya "something built" terlihat di frame yang sama.
    state.structures = [
      { kind: 'campfire', x: p.x - 140, y: p.y - 70 },
      { kind: 'fence', x: p.x - 160, y: p.y + 30 },
      { kind: 'fence', x: p.x - 118, y: p.y + 30 },
      { kind: 'fence', x: p.x - 76, y: p.y + 30 },
      { kind: 'wall', x: p.x + 150, y: p.y + 90 },
    ];
    // Teks pickup melayang seperti baru saja gather.
    state.floaters = [
      { x: p.x - 6, y: p.y - 58, text: '+2 Kayu 🪵', color: '#a5d6a7', life: 1.2 },
      { x: p.x + 64, y: p.y - 26, text: '+2 Beri 🫐', color: '#ef9a9a', life: 1.2 },
    ];
    state.prompt = 'Tahan E untuk menebang pohon 🪵';
    return { screen: 'play' };
  }
  if (name === 'night') {
    // Malam 3: api unggun bercahaya + deretan pagar + 3 serigala (termasuk Alpha) mendekat.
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
      // Deretan pagar di depan pemain, menghadap arah serigala datang.
      { kind: 'fence', x: WORLD.cx + 92, y: WORLD.cy - 46 },
      { kind: 'fence', x: WORLD.cx + 92, y: WORLD.cy - 4 },
      { kind: 'fence', x: WORLD.cx + 92, y: WORLD.cy + 38 },
      { kind: 'wall', x: WORLD.cx - 120, y: WORLD.cy + 60 },
    ];
    state.wolves = [
      // Serigala normal sudah kena damage -> health bar-nya tampil.
      { kind: 'normal', x: WORLD.cx + 210, y: WORLD.cy - 30, hp: 18, maxHp: 30, speed: 95, damage: 8, r: 16, biteCd: 0, hitFlash: 0, wander: 0 },
      { kind: 'fast', x: WORLD.cx + 175, y: WORLD.cy + 85, hp: 18, maxHp: 18, speed: 150, damage: 6, r: 12, biteCd: 0, hitFlash: 0, wander: 0 },
      { kind: 'alpha', x: WORLD.cx + 285, y: WORLD.cy + 15, hp: 96, maxHp: 110, speed: 105, damage: 16, r: 24, biteCd: 0, hitFlash: 0, wander: 0 },
    ];
    state.floaters = [
      { x: WORLD.cx + 205, y: WORLD.cy - 62, text: '-14', color: '#ffd54f', life: 0.9 },
    ];
    state.banner = '🌙 MALAM 3 — Serigala datang!';
    state.bannerT = 2.4;
    state.prompt = 'SPACE untuk menyerang serigala!';
    return { screen: 'play' };
  }
  if (name === 'build') {
    // Siang + panel craft terbuka dengan semua 8 resep; bangunan terlihat di tepi frame.
    state.phase = 'day'; state.dayNumber = 2; state.nightNumber = 1; state.phaseT = 10;
    state.darkness = 0; state.storm = false; state.wolves = [];
    p.x = WORLD.cx; p.y = WORLD.cy;
    p.hp = 94; p.hunger = 81;
    p.inv = { wood: 14, berry: 5, stone: 9 };
    p.tools.axe = true;
    p.bandages = 1;
    state.structures = [
      { kind: 'campfire', x: WORLD.cx - 330, y: WORLD.cy - 190 },
      { kind: 'fence', x: WORLD.cx + 330, y: WORLD.cy - 170 },
      { kind: 'fence', x: WORLD.cx + 330, y: WORLD.cy - 128 },
      { kind: 'wall', x: WORLD.cx + 320, y: WORLD.cy + 180 },
    ];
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
