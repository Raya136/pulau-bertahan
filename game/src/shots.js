// Staging screenshot deterministik: ?shot=day|night|build|over (&seed=N).
// Setiap adegan menata state lalu membekukan update — renderer tetap menggambar frame yang sama.
// v3: shot "build" menampilkan panel WORKSHOP (upgrade permanen + Bintang) karena itu
// sistem paling khas; 14 resep craft tetap terbaca dari judul + struktur yang terlihat.
// v5 (Fase 1-5): bar fuel api, bar durability, telegraph Beruang, pedagang & supply drop ikut tampil.
// v6: staging dipadatkan supaya lebih banyak sistem terlihat sekaligus di satu frame —
// partikel (percikan/debu/bara), jejak dodge, hujan siang, 3 slot relic terisi,
// telegraph Beruang utuh di dalam frame, telemetri game over malam 6 (11/12 feats).
import { QUESTS, WORLD } from './config.js';
import { spawnBurst, spawnEmber } from './fx.js';

function enemy(kind, x, y, hp, maxHp, speed, damage, r, mode = 'chase') {
  return { kind, x, y, hp, maxHp, speed, damage, r, biteCd: 0, hitFlash: 0, wander: 1.3, slowT: 0, trapCd: 0, dead: false, mode, modeT: 0.5, lungeDir: { x: 1, y: 0 }, buildingAttacker: false };
}

export function stageShot(name, state) {
  const p = state.player;
  state.bannerT = 0;
  state.prompt = '';
  state.floaters = [];
  state.pickups = [];
  state.time = 12.3; // fase animasi api/ombak yang enak dilihat di frame statis
  if (name === 'day') {
    // Siang hari 2 (hujan): gathering + misi harian + relic terpasang + drop daging + peti.
    // v6: cuaca hujan tampil (garis hujan + indikator HUD), debu gather & bara api terlihat.
    state.phase = 'day'; state.dayNumber = 2; state.nightNumber = 1; state.phaseT = 18;
    state.darkness = 0; state.storm = false; state.wolves = [];
    state.weather = 'rain';
    p.x = WORLD.cx + 60; p.y = WORLD.cy + 40;
    p.hp = 92; p.hunger = 72;
    p.inv = { wood: 12, berry: 6, stone: 8, meat: 2, cooked: 1 };
    p.tools.axe = true; p.tools.spearWood = true; p.tools.panci = true;
    p.durability.axe = 28; p.durability.spearWood = 21; // bar durability terlihat (Fase 2)
    p.bandages = 1;
    p.relics = ['fang'];
    const tree = state.world.trees.find((t) => t.alive);
    if (tree) { p.x = tree.x + 42; p.y = tree.y + 30; p.gatherTarget = tree; p.gatherProgress = 0.6; }
    state.structures = [
      { kind: 'campfire', x: p.x - 140, y: p.y - 70, fuel: 72 },
      { kind: 'menara', x: p.x - 210, y: p.y + 90, fuel: 64 },
      { kind: 'chest', x: p.x - 108, y: p.y - 96 },
      { kind: 'fence', x: p.x - 160, y: p.y + 30, hp: 60 },
      { kind: 'fence', x: p.x - 118, y: p.y + 30, hp: 60 },
      { kind: 'fence', x: p.x - 76, y: p.y + 30, hp: 60 },
      { kind: 'trap', x: p.x + 96, y: p.y + 66, uses: 2 },
      { kind: 'wall', x: p.x + 150, y: p.y + 90, hp: 150 },
    ];
    state.pickups = [
      { kind: 'meat', x: p.x + 58, y: p.y + 34, bob: 1.2 },
      { kind: 'crate', x: p.x + 120, y: p.y - 46, bob: 0.4 }, // supply drop (Fase 5)
    ];
    state.trader = { x: p.x - 96, y: p.y - 118 }; // pedagang keliling (Fase 5)
    state.quest = { def: QUESTS[0], progress: 6, done: false };
    state.meta.stars = 2; // koheren dengan hari ke-2 (mode shot tidak menyimpan meta)
    state.floaters = [
      { x: p.x - 6, y: p.y - 58, text: '+2 Kayu 🪵', color: '#a5d6a7', life: 1.2 },
      { x: p.x + 64, y: p.y - 26, text: '+2 Beri 🫐', color: '#ef9a9a', life: 1.2 },
      { x: p.x - 52, y: p.y - 88, text: '⭐ +1 Bintang', color: '#ffd54f', life: 1.4 },
    ];
    // Partikel beku di frame: debu di titik gather + bara naik dari api unggun & menara.
    spawnBurst(state, p.x + 18, p.y + 6, 'dust', 9);
    spawnEmber(state, p.x - 140, p.y - 70);
    spawnEmber(state, p.x - 140, p.y - 70);
    spawnEmber(state, p.x - 210, p.y + 46);
    state.prompt = 'Tahan E untuk menebang pohon 🪵';
    return { screen: 'play' };
  }
  if (name === 'night') {
    // Malam 4: Beruang + Alpha + serigala + 2 kelelawar, menara api, jebakan,
    // kunang-kunang, drop relic bercahaya, misi harian berjalan.
    // v6: Beruang digeser lebih dekat supaya lingkaran telegraph-nya utuh di frame,
    // 3 slot relic terisi, jejak dodge + percikan hit + bara api ikut tampil.
    state.phase = 'night'; state.dayNumber = 4; state.nightNumber = 4; state.phaseT = 12;
    state.darkness = 1; state.storm = false;
    p.x = WORLD.cx; p.y = WORLD.cy + 20;
    p.hp = 84; p.hunger = 58;
    p.inv = { wood: 7, berry: 3, stone: 4, meat: 1, cooked: 2 };
    p.tools.axe = true; p.tools.spearWood = true; p.tools.lantern = true; p.tools.panci = true;
    p.durability.axe = 19; p.durability.spearWood = 12;
    p.bandages = 2;
    p.relics = ['fang', 'feather', 'eternal'];
    p.facing = { x: 1, y: 0 }; p.attackAnim = 0.2;
    p.dodgeT = 0.22; p.dodgeDir = { x: -1, y: 0 }; // baru saja menghindar ke kiri, jejak ke arah musuh
    state.hurtFlash = 0.16; // vignette merah tipis: baru kena gigitan
    state.structures = [
      { kind: 'campfire', x: WORLD.cx - 30, y: WORLD.cy - 40, fuel: 58 },
      { kind: 'menara', x: WORLD.cx - 150, y: WORLD.cy + 90, fuel: 44 },
      { kind: 'fence', x: WORLD.cx + 92, y: WORLD.cy - 46, hp: 60 },
      { kind: 'fence', x: WORLD.cx + 92, y: WORLD.cy - 4, hp: 38 },
      { kind: 'fence', x: WORLD.cx + 92, y: WORLD.cy + 38, hp: 60 },
      { kind: 'trap', x: WORLD.cx + 150, y: WORLD.cy + 60, uses: 2 },
      { kind: 'wall', x: WORLD.cx - 120, y: WORLD.cy + 60, hp: 150 },
    ];
    state.wolves = [
      enemy('normal', WORLD.cx + 185, WORLD.cy - 15, 18, 30, 95, 8, 16),
      enemy('fast', WORLD.cx + 150, WORLD.cy + 95, 18, 18, 150, 6, 12, 'windup'),
      enemy('alpha', WORLD.cx + 295, WORLD.cy + 115, 96, 110, 105, 16, 24),
      enemy('bat', WORLD.cx + 120, WORLD.cy - 135, 10, 10, 175, 4, 10),
      enemy('bat', WORLD.cx + 215, WORLD.cy + 140, 10, 10, 175, 4, 10),
      enemy('bear', WORLD.cx + 268, WORLD.cy + 45, 205, 260, 62, 22, 30, 'windup'), // lingkaran telegraph utuh di frame
    ];
    state.pickups = [
      { kind: 'relic', relicId: 'heart', x: WORLD.cx + 66, y: WORLD.cy + 86, bob: 0.6, warnCd: 0 },
      { kind: 'meat', x: WORLD.cx - 84, y: WORLD.cy + 44, bob: 2.1 },
    ];
    state.quest = { def: QUESTS[1], progress: 2, done: false };
    state.meta.stars = 5; // koheren dengan malam ke-4 (mode shot tidak menyimpan meta)
    state.floaters = [
      { x: WORLD.cx + 180, y: WORLD.cy - 45, text: '-14', color: '#ffd54f', life: 0.9 },
      { x: WORLD.cx + 150, y: WORLD.cy + 28, text: '🪤 -25', color: '#ffd54f', life: 0.9 },
    ];
    // Partikel beku di frame: percikan di serigala yang baru kena tombak + jebakan, bara api.
    spawnBurst(state, WORLD.cx + 185, WORLD.cy - 15, 'spark', 8);
    spawnBurst(state, WORLD.cx + 150, WORLD.cy + 60, 'spark', 6);
    spawnEmber(state, WORLD.cx - 30, WORLD.cy - 40);
    spawnEmber(state, WORLD.cx - 30, WORLD.cy - 40);
    spawnEmber(state, WORLD.cx - 150, WORLD.cy + 46);
    state.banner = '🌙 MALAM 4 — Beruang datang!';
    state.bannerT = 2.4;
    state.prompt = 'SPACE untuk menyerang musuh!';
    return { screen: 'play' };
  }
  if (name === 'build') {
    // Siang + panel WORKSHOP terbuka: 6 upgrade permanen, level pip, saldo Bintang.
    state.phase = 'day'; state.dayNumber = 3; state.nightNumber = 2; state.phaseT = 10;
    state.darkness = 0; state.storm = false; state.wolves = [];
    p.x = WORLD.cx; p.y = WORLD.cy;
    p.hp = 110; p.maxHp = 120; p.hunger = 81;
    p.inv = { wood: 14, berry: 5, stone: 9, meat: 2, cooked: 1 };
    p.tools.axe = true; p.tools.panci = true;
    p.bandages = 1;
    p.relics = ['fang'];
    state.meta = {
      version: 2,
      stars: 9,
      upgrades: { health: 2, speed: 1, gather: 1, hunger: 1, startwood: 1, fire: 1, armor: 1, dodge: 1, fuel: 0 },
      featStars: {},
      unlockedCrafts: { armor: true },
      settings: { muted: false, volume: 0.8 },
      records: { bestNights: 4 },
      telemetry: { runs: 3, lastNight: 4, lastCause: 'Dimangsa Beruang', lastDifficulty: 'Normal' },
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
  // over: layar game over malam 6 dengan 11/12 feats + Bintang + telemetri.
  state.phase = 'night'; state.dayNumber = 6; state.nightNumber = 6;
  state.nightsSurvived = 5;
  state.darkness = 1;
  p.hp = 0; p.hunger = 18;
  p.stats = {
    woodGathered: 52, wolvesKilled: 14, berriesEaten: 8, built: 11, crafted: 12,
    fencesBuilt: 6, alphaKilled: true, bearsKilled: 1, relicsCollected: 3, trades: 2,
  };
  state.featsEarned = new Set(['firstFire', 'lumber', 'hunter', 'berryEater', 'builder', 'threeNights', 'alphaKiller', 'bearKiller', 'relicCollector', 'trader', 'fiveNights']);
  state.starsEarned = 11;
  state.meta = {
    version: 2, stars: 16, upgrades: { health: 2, speed: 1 }, featStars: {}, unlockedCrafts: {},
    settings: { muted: false, volume: 0.8 }, records: { bestNights: 6 },
    telemetry: { runs: 5, lastNight: 6, lastCause: 'Dimangsa Beruang', lastDifficulty: 'Normal' },
  };
  return { screen: 'over' };
}
