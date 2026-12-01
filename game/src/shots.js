// Staging screenshot deterministik: ?shot=day|night|build|over (&seed=N).
// Setiap adegan menata state lalu membekukan update — renderer tetap menggambar frame yang sama.
// v7: tiap shot menunjukkan sistem berbeda —
//  night: Boss Beruang Raja (health bar + telegraph api fase 2) di biome Gunung,
//         status effect aktif di HUD, cuaca kabut, damage number, cahaya api.
//  day:   base penuh bangunan di biome Rawa saat hujan, inventory hampir penuh,
//         misi aktif, hotbar, minimap berwarna biome, pedagang + supply drop.
//  build: panel Workshop 10 upgrade permanen (level pip + harga Bintang terbaca).
//  over:  game over malam 7 vs Boss, 12/14 feats, relic terkumpul, telemetri penyebab.
import { QUESTS, WORLD } from './config.js';
import { spawnBurst, spawnEmber } from './fx.js';

function enemy(kind, x, y, hp, maxHp, speed, damage, r, mode = 'chase') {
  return { kind, x, y, hp, maxHp, speed, damage, r, biteCd: 0, hitFlash: 0, wander: 1.3, slowT: 0, trapCd: 0, dead: false, mode, modeT: 0.5, lungeDir: { x: 1, y: 0 }, buildingAttacker: false, phase: 1, fireCd: 0, fireT: 0 };
}

export function stageShot(name, state) {
  const p = state.player;
  state.bannerT = 0;
  state.prompt = '';
  state.floaters = [];
  state.pickups = [];
  state.time = 12.3; // fase animasi api/ombak yang enak dilihat di frame statis
  if (name === 'day') {
    // Siang hari 3 di biome Rawa (hujan): base banyak bangunan, inventory hampir
    // penuh, misi berjalan, pedagang + supply drop, gather beri di semak Rawa.
    state.phase = 'day'; state.dayNumber = 3; state.nightNumber = 2; state.phaseT = 18;
    state.darkness = 0; state.storm = false; state.wolves = [];
    state.weather = 'rain';
    state.biome = 'rawa';
    p.x = WORLD.cx + 260; p.y = WORLD.cy + 430; // zona Rawa selatan
    p.hp = 94; p.hunger = 68;
    p.inv = { wood: 14, berry: 7, stone: 9, meat: 3, cooked: 2, iron: 3 }; // 38/50 (1 peti)
    p.tools.axe = true; p.tools.spearWood = true; p.tools.panci = true;
    p.durability.axe = 26; p.durability.spearWood = 18; // bar durability terlihat
    p.bandages = 2;
    p.relics = ['fang', 'legs'];
    p.effects = { bleed: 0, poison: 0, slow: 0, burn: 0 };
    const berry = state.world.berries.find((b) => b.alive && b.biome === 'rawa');
    if (berry) { p.x = berry.x + 40; p.y = berry.y + 28; p.gatherTarget = berry; p.gatherProgress = 0.6; }
    state.structures = [
      { kind: 'campfire', x: p.x - 150, y: p.y - 80, fuel: 78 },
      { kind: 'menara', x: p.x - 220, y: p.y + 80, fuel: 66 },
      { kind: 'chest', x: p.x - 110, y: p.y - 110 },
      { kind: 'chest', x: p.x - 66, y: p.y - 110 },
      { kind: 'fence', x: p.x - 170, y: p.y + 30, hp: 60 },
      { kind: 'fence', x: p.x - 128, y: p.y + 30, hp: 60 },
      { kind: 'fence', x: p.x - 86, y: p.y + 30, hp: 60 },
      { kind: 'fence', x: p.x - 44, y: p.y + 30, hp: 60 },
      { kind: 'wall', x: p.x + 150, y: p.y + 90, hp: 150 },
      { kind: 'trap', x: p.x + 96, y: p.y + 66, uses: 2 },
    ];
    state.pickups = [
      { kind: 'meat', x: p.x + 58, y: p.y + 34, bob: 1.2 },
      { kind: 'crate', x: p.x + 130, y: p.y - 56, bob: 0.4 }, // supply drop
    ];
    state.trader = { x: p.x - 100, y: p.y - 130 }; // pedagang keliling
    state.quest = { def: QUESTS[0], progress: 8, done: false };
    state.meta.stars = 4; // koheren dengan hari ke-3 (mode shot tidak menyimpan meta)
    state.floaters = [
      { x: p.x - 6, y: p.y - 58, text: '+2 Beri 🫐', color: '#ef9a9a', life: 1.2 },
      { x: p.x + 64, y: p.y - 26, text: '+2 Kayu 🪵', color: '#a5d6a7', life: 1.2 },
      { x: p.x - 52, y: p.y - 88, text: '⭐ +1 Bintang', color: '#ffd54f', life: 1.4 },
    ];
    spawnBurst(state, p.x + 18, p.y + 6, 'dust', 9);
    // Bekukan tetes hujan supaya terlihat di frame statis (update tidak berjalan di mode shot).
    state.rainDrops = [];
    for (let i = 0; i < 90; i++) {
      state.rainDrops.push({ x: Math.random() * 960, y: Math.random() * 600, spd: 520 + Math.random() * 240, len: 10 + Math.random() * 8 });
    }
    spawnEmber(state, p.x - 150, p.y - 80);
    spawnEmber(state, p.x - 150, p.y - 80);
    spawnEmber(state, p.x - 220, p.y + 36);
    state.prompt = 'Tahan E untuk memetik beri 🫐';
    return { screen: 'play' };
  }
  if (name === 'night') {
    // Malam 7 KLIMAKS di biome Gunung: Boss Beruang Raja fase 2 (health bar besar,
    // telegraph semburan api), Golem + Ular + Alpha + serigala, kabut, status
    // Terbakar+Racun aktif di HUD, damage number, cahaya api dinamis.
    state.phase = 'night'; state.dayNumber = 7; state.nightNumber = 7; state.phaseT = 14;
    state.darkness = 1; state.storm = true; // badai malam 7
    state.weather = 'fog';
    state.biome = 'gunung';
    p.x = WORLD.cx + 430; p.y = WORLD.cy - 260; // zona Gunung timur laut
    p.hp = 76; p.hunger = 52;
    p.inv = { wood: 6, berry: 2, stone: 5, meat: 1, cooked: 2, iron: 4 };
    p.tools.axe = true; p.tools.spearStone = true; p.tools.lantern = true; p.tools.panci = true; p.tools.armor = true;
    p.durability.axe = 17; p.durability.spearStone = 31;
    p.bandages = 2;
    p.relics = ['fang', 'eternal', 'blood'];
    p.effects = { bleed: 0, poison: 4.2, slow: 0, burn: 2.4 }; // chip status terlihat di HUD
    p.facing = { x: 1, y: 0 }; p.attackAnim = 0.2;
    p.dodgeT = 0.22; p.dodgeDir = { x: -1, y: 0 };
    state.hurtFlash = 0.14;
    state.structures = [
      { kind: 'campfire', x: p.x - 40, y: p.y - 50, fuel: 62 },
      { kind: 'menara', x: p.x - 160, y: p.y + 80, fuel: 48 },
      { kind: 'fence', x: p.x + 96, y: p.y - 50, hp: 60 },
      { kind: 'fence', x: p.x + 96, y: p.y - 8, hp: 34 },
      { kind: 'fence', x: p.x + 96, y: p.y + 34, hp: 60 },
      { kind: 'trap', x: p.x + 150, y: p.y + 64, uses: 2 },
      { kind: 'wall', x: p.x - 130, y: p.y + 54, hp: 150 },
    ];
    const boss = enemy('boss', p.x + 185, p.y + 14, 215, 520, 68, 22, 36, 'chase');
    boss.phase = 2; boss.fireT = 0.55; // telegraph semburan api fase 2 tampil
    state.wolves = [
      enemy('normal', p.x + 150, p.y - 40, 16, 30, 95, 8, 16),
      enemy('ular', p.x + 118, p.y + 118, 14, 14, 122, 5, 11, 'windup'),
      enemy('golem', p.x + 265, p.y - 120, 150, 185, 46, 18, 26),
      enemy('alpha', p.x + 290, p.y + 130, 88, 110, 105, 16, 24),
      enemy('bat', p.x + 110, p.y - 140, 10, 10, 175, 4, 10),
      boss,
    ];
    state.pickups = [
      { kind: 'relic', relicId: 'stoneSkin', x: p.x + 60, y: p.y + 88, bob: 0.6, warnCd: 0 },
      { kind: 'iron', x: p.x - 90, y: p.y + 48, bob: 2.1 },
    ];
    state.quest = { def: QUESTS[1], progress: 2, done: false };
    state.meta.stars = 11; // koheren dengan malam ke-7
    state.floaters = [
      { x: p.x + 146, y: p.y - 66, text: '-20', color: '#ffd54f', life: 0.9 },
      { x: p.x + 150, y: p.y + 30, text: '🪤 -25', color: '#ffd54f', life: 0.9 },
      { x: p.x + 185, y: p.y - 64, text: '-34', color: '#ffd54f', life: 0.9 },
    ];
    spawnBurst(state, p.x + 180, p.y - 30, 'spark', 8);
    spawnBurst(state, p.x + 150, p.y + 64, 'spark', 6);
    spawnEmber(state, p.x - 40, p.y - 50);
    spawnEmber(state, p.x - 40, p.y - 50);
    spawnEmber(state, p.x - 160, p.y + 36);
    state.banner = '👑 MALAM 7 — BERUANG RAJA!';
    state.bannerT = 2.4;
    state.prompt = 'SPACE serang  •  SHIFT hindar semburan api!';
    return { screen: 'play' };
  }
  if (name === 'build') {
    // Siang + panel WORKSHOP terbuka: 10 upgrade permanen, level pip, saldo Bintang.
    state.phase = 'day'; state.dayNumber = 4; state.nightNumber = 3; state.phaseT = 10;
    state.darkness = 0; state.storm = false; state.wolves = [];
    state.biome = 'hutan';
    p.x = WORLD.cx; p.y = WORLD.cy;
    p.hp = 110; p.maxHp = 120; p.hunger = 81;
    p.inv = { wood: 14, berry: 5, stone: 9, meat: 2, cooked: 1, iron: 2 };
    p.tools.axe = true; p.tools.panci = true;
    p.bandages = 1;
    p.relics = ['fang'];
    state.meta = {
      version: 2,
      stars: 12,
      upgrades: { health: 2, speed: 1, gather: 1, hunger: 1, startwood: 1, fire: 1, armor: 1, dodge: 1, fuel: 1, regen: 1 },
      featStars: {},
      unlockedCrafts: { armor: true },
      settings: { muted: false, volume: 0.8 },
      records: { bestNights: 5 },
      telemetry: { runs: 4, lastNight: 5, lastCause: 'Dimangsa Beruang', lastDifficulty: 'Normal' },
    };
    state.structures = [
      { kind: 'campfire', x: WORLD.cx - 330, y: WORLD.cy - 190, fuel: 66 },
      { kind: 'menara', x: WORLD.cx + 330, y: WORLD.cy + 180, fuel: 52 },
      { kind: 'chest', x: WORLD.cx - 320, y: WORLD.cy + 180 },
      { kind: 'trap', x: WORLD.cx + 330, y: WORLD.cy - 170, uses: 3 },
      { kind: 'fence', x: WORLD.cx + 330, y: WORLD.cy - 128, hp: 60 },
    ];
    state.workshopOpen = true;
    return { screen: 'play' };
  }
  // over: layar game over malam 7 (kalah dari Boss) dengan 12/14 feats + relic + telemetri.
  state.phase = 'night'; state.dayNumber = 7; state.nightNumber = 7;
  state.nightsSurvived = 6;
  state.darkness = 1;
  p.hp = 0; p.hunger = 14;
  p.relics = ['fang', 'eternal', 'blood'];
  p.stats = {
    woodGathered: 68, wolvesKilled: 23, berriesEaten: 9, built: 13, crafted: 15,
    fencesBuilt: 7, alphaKilled: true, bearsKilled: 2, relicsCollected: 4, trades: 3,
    ironGathered: 6, bossKilled: false,
  };
  state.featsEarned = new Set(['firstFire', 'lumber', 'hunter', 'berryEater', 'builder', 'threeNights', 'alphaKiller', 'bearKiller', 'relicCollector', 'trader', 'fiveNights', 'ironMiner']);
  state.starsEarned = 14;
  state.meta = {
    version: 2, stars: 19, upgrades: { health: 2, speed: 1 }, featStars: {}, unlockedCrafts: {},
    settings: { muted: false, volume: 0.8 }, records: { bestNights: 7 },
    telemetry: { runs: 6, lastNight: 7, lastCause: 'Dimangsa Beruang Raja', lastDifficulty: 'Normal' },
  };
  return { screen: 'over' };
}
