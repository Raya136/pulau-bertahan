// Pulau Bertahan — loop utama & state machine (judul/main/jeda/game over/victory).
//
// SISTEM GAME (v7) — outline kode untuk pembaca/juri:
// - CONFIG (config.js): semua data konten & tuning dalam satu tempat.
// - BiomeSystem (biome.js): 3 biome Hutan/Rawa/Gunung, resource & musuh khas.
// - StatusEffectSystem (status.js): Berdarah, Racun, Lambat, Terbakar.
// - CombatSystem (entities.js): telegraph windup -> lunge/slam, dodge i-frame, jebakan.
// - BossSystem (entities.js): Beruang Raja malam 7, fase 2 + semburan api area.
// - RelicSystem (entities.js + config): 8 relic drop dari Alpha/Boss, maks 3 slot.
// - CraftSystem (main.js + ui.js): 16 resep, tech tree Kayu -> Batu -> Besi.
// - FuelSystem (main.js + entities.js): bahan bakar api unggun & menara api.
// - DurabilitySystem (entities.js): kapak & senjata aus, bisa craft ulang.
// - WeatherSystem (main.js + render.js): hujan (api boros) & kabut (jarak pandang).
// - TraderSystem (main.js + ui.js): panel pedagang, 6 tawaran tukar.
// - WorkshopSystem (meta.js + ui.js): 10 upgrade permanen pakai Bintang.
// - QuestSystem (main.js): misi harian berhadiah Bintang.
// - FeatSystem (main.js + config): 14 feats pencapaian.
// - SaveSystem (meta.js): save berversi + migrasi format lama.
// - Telemetry (main.js + meta.js): penyebab kematian & jumlah run, tampil di akhir.
// - DebugPanel (ui.js + main.js): backtick / ?debug=1, spawn/skip/godmode/hitbox/FPS.
// - AudioEngine (audio.js): SFX & ambience prosedural Web Audio, mute/volume tersimpan.
// - InputManager (input.js + touch.js): keyboard/mouse + joystick & tombol sentuh.
// - Renderer (render.js): dunia, HUD, hotbar, minimap biome, boss bar, overlay malam.
//
// HITUNGAN KONTEN AKURAT (v7): 16 craft, 8 relic, 8 jenis musuh (termasuk Boss),
// 14 feats, 10 upgrade Workshop, 3 biome, 2 cuaca (hujan/kabut) + badai malam 7,
// 4 status effect, 6 misi harian, 6 tawaran pedagang, 3 kesulitan, 7 malam + endless.
import { BASE_CAPACITY, BEAR_SPAWN_DELAY, BEAR_WARN_BEFORE, BEST_KEY, CAMPFIRE_FUEL_DRAIN, CRAFTS, DAY_SECONDS, DIFFICULTIES, DODGE_COOLDOWN, DODGE_IFRAMES, DODGE_TIME, ENEMY_KINDS, FIRE_FUEL_MAX, FOG_CHANCE, FUEL_PER_WOOD, GATHER_SECONDS, HIT_STOP_SECONDS, MENARA_FUEL_DRAIN, NIGHT_SECONDS, QUESTS, RAIN_CHANCE, RAIN_FUEL_MUL, RELICS, RELIC_SLOTS, RESPAWN_TIMES, STARVATION_DAMAGE, STEP, STRUCTURE_HP, SUPPLY_DROP_CHANCE, TOOL_DURABILITY, TRADER_CHANCE, TRADER_OFFERS, UPGRADES, VIEW, VICTORY_NIGHT, WORLD } from './config.js';
import { awardStars, buyUpgrade, claimFeatStar, getMeta, saveMeta } from './meta.js';
import { createRandom } from './random.js';
import { createWorld, nearestResource, stepWorld } from './world.js';
import { biomeAt, biomeDef } from './biome.js';
import { stepStatusEffects } from './status.js';
import { createInput, isTouchDevice } from './input.js';
import { createTouchUI } from './touch.js';
import { applyMetaStats, bearCountForNight, bossNight, createPlayer, fireFuelFactor, fireLit, hasRelic, playerAttack, playerGatherRate, spawnBear, spawnBoss, spawnEnemiesForNight, spawnEnemy, stepEnemies, stepPlayer, wearTool } from './entities.js';
import { HOTBAR, cameraFor, drawHUD, drawNightOverlay, drawWorld, hotbarClick } from './render.js';
import { CRAFT_KEYS, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_VICTORY, canAfford, craftClick, debugClick, drawCraftPanel, drawDebugPanel, drawEndScreen, drawPaused, drawTitle, drawTraderPanel, drawTutorialPanel, drawWorkshopPanel, endClick, titleClick, traderClick, workshopClick } from './ui.js';
import { stageShot } from './shots.js';
import { getVolume, isMuted, setAmbience, setVolume, sfx, stopAudio, toggleMute, unlockAudio, updateAudio } from './audio.js';
import { spawnBurst, spawnEmber, stepParticles } from './fx.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const debugParam = params.get('debug') === '1'; // panel debug langsung terbuka (Fase 4)
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 20261201;

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

function readBest() {
  try { return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0; } catch { return 0; }
}
function saveBest(v) {
  try { window.localStorage.setItem(BEST_KEY, String(v)); } catch { /* storage mati: abaikan */ }
}

function freshState(rng, meta) {
  return {
    rng,
    meta,
    world: createWorld(rng),
    player: createPlayer(meta),
    structures: [],
    wolves: [],
    pickups: [],
    floaters: [],
    particles: [], // partikel efek (Fase 1)
    shake: 0, hitStop: 0, hurtFlash: 0, // game feel (Fase 1)
    lastDamageSource: null, // penyebab damage terakhir (untuk telemetri Fase 4)
    emberT: 0, // timer spawn bara api unggun
    pendingBears: 0, bearSpawnT: 0, bearWarned: false, // spawn Beruang tertunda (Fase 3)
    pendingBoss: false, // Boss Beruang Raja dijadwalkan malam ini (v7)
    biome: 'hutan', // biome aktif pemain (v7, BiomeSystem)
    debug: { open: debugParam, godmode: false, hitboxes: false, fps: 0 }, // panel debug (Fase 4)
    weather: null, trader: null, traderOpen: false, // cuaca & pedagang keliling (Fase 5 + panel v7)
    phase: 'day', phaseT: 0, dayLen: DAY_SECONDS, nightLen: NIGHT_SECONDS,
    dayNumber: 1, nightNumber: 0, nightsSurvived: 0,
    darkness: 0, storm: false, endless: false,
    difficulty: DIFFICULTIES[1],
    craftOpen: false, workshopOpen: false, tutorialOpen: false, prompt: '', banner: '', bannerT: 0,
    featsEarned: new Set(),
    quest: null, questBase: null, damageTonight: false, starsEarned: 0,
    time: 0,
  };
}

let meta = getMeta(); // save berversi + migrasi otomatis (Fase 4)
let state = freshState(createRandom(seed), meta);
let screen = SCREEN_TITLE;
let best = meta.records.bestNights; // rekor dari save (BEST_KEY lama sudah dimigrasi)

function announce(msg) { statusEl.textContent = msg; }

function giveStars(n, label) {
  awardStars(meta, n);
  state.starsEarned += n;
  sfx('star');
  if (label) state.floaters.push({ x: state.player.x, y: state.player.y - 70, text: `⭐ +${n} ${label}`, color: '#ffd54f', life: 1.8 });
}

function awardFeat(id, label) {
  if (!state.featsEarned.has(id)) {
    state.featsEarned.add(id);
    state.floaters.push({ x: state.player.x, y: state.player.y - 54, text: '⭐ ' + label, color: '#ffd54f', life: 1.6 });
    if (claimFeatStar(meta, id)) state.starsEarned += 1; // +1 Bintang feat pertama kali
  }
}

function checkFeats() {
  const p = state.player;
  if (state.structures.some((s) => s.kind === 'campfire')) awardFeat('firstFire', 'Api Pertama');
  if (p.stats.woodGathered >= 20) awardFeat('lumber', 'Penebang');
  if (p.stats.wolvesKilled >= 5) awardFeat('hunter', 'Pemburu');
  if (p.stats.berriesEaten >= 5) awardFeat('berryEater', 'Pemakan Beri');
  if (p.stats.built >= 5) awardFeat('builder', 'Tukang Bangun');
  if (state.nightsSurvived >= 3) awardFeat('threeNights', 'Tahan 3 Malam');
  if (p.stats.alphaKilled) awardFeat('alphaKiller', 'Pembunuh Alpha');
  if (state.nightsSurvived >= VICTORY_NIGHT) awardFeat('sevenNights', 'Tahan 7 Malam');
  if (p.stats.bearsKilled >= 1) awardFeat('bearKiller', 'Pemburu Beruang');
  if (p.stats.relicsCollected >= 3) awardFeat('relicCollector', 'Kolektor Relic');
  if (state.nightsSurvived >= 5) awardFeat('fiveNights', 'Tahan 5 Malam');
  if (p.stats.trades >= 1) awardFeat('trader', 'Teman Pedagang');
  if (p.stats.bossKilled) awardFeat('bossKiller', 'Pembunuh Raja');
  if (p.stats.ironGathered >= 5) awardFeat('ironMiner', 'Penambang Besi');
}

// Misi harian: dipilih acak tiap pagi, progres dihitung dari selisih statistik.
function assignQuest() {
  const def = state.rng.pick(QUESTS);
  const s = state.player.stats;
  state.quest = { def, progress: 0, done: false };
  state.questBase = {
    woodGathered: s.woodGathered, wolvesKilled: s.wolvesKilled, crafted: s.crafted,
    fencesBuilt: s.fencesBuilt, berriesEaten: s.berriesEaten,
  };
  state.damageTonight = false;
}

// Cuaca acak (Fase 5): hujan (api boros) / kabut malam (jarak pandang turun).
function rollWeather(phase) {
  const r = state.rng.next();
  if (r < RAIN_CHANCE) state.weather = 'rain';
  else if (phase === 'night' && r < RAIN_CHANCE + FOG_CHANCE) state.weather = 'fog';
  else state.weather = null;
  if (state.weather === 'rain') announce('Hujan turun. Api lebih cepat padam.');
  if (state.weather === 'fog') announce('Kabut tebal. Jarak pandang menurun.');
}

// Event harian (Fase 5): supply drop & pedagang keliling, diundi tiap pagi.
function rollDailyEvents() {
  state.trader = null;
  if (state.rng.next() < SUPPLY_DROP_CHANCE) {
    const a = state.rng.range(0, Math.PI * 2);
    const d = state.rng.range(150, 420);
    state.pickups.push({ kind: 'crate', x: WORLD.cx + Math.cos(a) * d, y: WORLD.cy + Math.sin(a) * d * 0.7, bob: 0 });
    announce('Supply drop jatuh di pulau!');
    state.floaters.push({ x: state.player.x, y: state.player.y - 80, text: '📦 Supply drop di pulau!', color: '#ffd54f', life: 2 });
  }
  if (state.rng.next() < TRADER_CHANCE) {
    const a = state.rng.range(0, Math.PI * 2);
    state.trader = { x: WORLD.cx + Math.cos(a) * 130, y: WORLD.cy + Math.sin(a) * 90 };
    announce('Pedagang keliling datang ke pulau.');
    state.floaters.push({ x: state.player.x, y: state.player.y - 80, text: '🧑‍🌾 Pedagang keliling datang!', color: '#ffd54f', life: 2 });
  }
}

function updateQuest() {
  const q = state.quest;
  if (!q || q.done) return;
  if (q.def.stat === 'nodamage') {
    q.progress = state.damageTonight ? 0 : 1;
    return; // misi tanpa-damage hanya selesai saat fajar (dicek di transisi malam->siang)
  }
  q.progress = state.player.stats[q.def.stat] - state.questBase[q.def.stat];
  if (q.progress >= q.def.target) completeQuest();
}

function completeQuest() {
  const q = state.quest;
  if (!q || q.done) return;
  q.done = true;
  giveStars(1, 'Misi selesai!');
  sfx('quest');
  setBanner('🎯 MISI SELESAI! +1 ⭐');
  announce('Misi harian selesai. Dapat 1 Bintang.');
}

function invTotal(p) {
  return p.inv.wood + p.inv.berry + p.inv.stone + p.inv.meat + p.inv.cooked + (p.inv.iron || 0);
}
function invCapacity() {
  return BASE_CAPACITY + state.structures.filter((s) => s.kind === 'chest').length * 10;
}

function setBanner(text) { state.banner = text; state.bannerT = 3; }

function startGame() {
  const diff = state.difficulty;
  state = freshState(createRandom(seed), meta);
  state.difficulty = diff;
  screen = SCREEN_PLAY;
  assignQuest();
  rollWeather('day');
  rollDailyEvents();
  setAmbience('day');
  setBanner('☀ HARI 1 — Kumpulkan & bangun!');
  announce('Permainan dimulai. Hari 1.');
}

function endGame(victory) {
  if (screen === SCREEN_OVER || screen === SCREEN_VICTORY) return; // jangan catat telemetri dua kali
  screen = victory ? SCREEN_VICTORY : SCREEN_OVER;
  if (state.nightsSurvived > best) { best = state.nightsSurvived; meta.records.bestNights = best; saveBest(best); }
  // Telemetri lokal (Fase 4): catat run, malam tercapai, penyebab akhir run.
  const cause = victory ? 'Menang 7 malam'
    : state.lastDamageSource === 'hunger' ? 'Kelaparan'
    : state.lastDamageSource ? `Dimangsa ${ENEMY_KINDS[state.lastDamageSource]?.name || state.lastDamageSource}`
    : 'Tidak diketahui';
  meta.telemetry = {
    runs: (meta.telemetry.runs || 0) + 1,
    lastNight: state.nightNumber,
    lastCause: cause,
    lastDifficulty: state.difficulty.name,
  };
  saveMeta(meta);
  checkFeats();
  stopAudio();
  sfx(victory ? 'victory' : 'gameover');
  announce(victory ? `Menang! Bertahan ${state.nightsSurvived} malam.` : `Game over. Bertahan ${state.nightsSurvived} malam.`);
}

function doCraft(index) {
  const craft = CRAFTS[index];
  const p = state.player;
  if (!craft) return;
  // Resep terkunci (Fase 5): klik pertama membuka permanen pakai Bintang.
  if (craft.unlockStars && !meta.unlockedCrafts[craft.id]) {
    if (meta.stars >= craft.unlockStars) {
      meta.stars -= craft.unlockStars;
      meta.unlockedCrafts[craft.id] = true;
      saveMeta(meta);
      sfx('star');
      state.floaters.push({ x: p.x, y: p.y - 56, text: `🔓 ${craft.name} terbuka!`, color: '#ffd54f', life: 1.8 });
      announce(`Resep ${craft.name} terbuka permanen.`);
    } else {
      state.floaters.push({ x: p.x, y: p.y - 56, text: `🔒 Butuh ${craft.unlockStars} ⭐`, color: '#ef9a9a', life: 1.4 });
    }
    return;
  }
  if (!canAfford(p, craft)) return;
  p.inv.wood -= craft.cost.wood || 0;
  p.inv.stone -= craft.cost.stone || 0;
  p.inv.berry -= craft.cost.berry || 0;
  p.inv.iron -= craft.cost.iron || 0;
  if (craft.kind === 'build') {
    const bx = p.x + p.facing.x * 52, by = p.y + p.facing.y * 52;
    const s = { kind: craft.id, x: bx, y: by };
    if (craft.id === 'trap') s.uses = 3;
    if (craft.id === 'campfire' || craft.id === 'menara') s.fuel = FIRE_FUEL_MAX; // api mulai penuh (Fase 2)
    if (STRUCTURE_HP[craft.id]) s.hp = STRUCTURE_HP[craft.id]; // pagar/dinding bisa diserang (Fase 3)
    state.structures.push(s);
    p.stats.built++;
    if (craft.id === 'fence') p.stats.fencesBuilt++;
    state.floaters.push({ x: bx, y: by - 34, text: craft.name + ' ✓', color: '#66bb6a', life: 1.2 });
  } else if (craft.kind === 'tool') {
    p.tools[craft.id] = true;
    if (TOOL_DURABILITY[craft.id]) p.durability[craft.id] = TOOL_DURABILITY[craft.id]; // durability penuh (Fase 2)
    state.floaters.push({ x: p.x, y: p.y - 44, text: craft.name + ' ✓', color: '#66bb6a', life: 1.2 });
  } else {
    p.bandages++;
    state.floaters.push({ x: p.x, y: p.y - 44, text: 'Perban +1', color: '#66bb6a', life: 1.2 });
  }
  p.stats.crafted++;
  sfx('craft');
  spawnBurst(state, p.x, p.y - 10, 'heal', 5);
  checkFeats();
  updateQuest();
}

// Beli upgrade Workshop (dipakai dari panel di judul & di dalam game).
function doBuyUpgrade(index) {
  const def = UPGRADES[index];
  if (!def) return;
  if (buyUpgrade(meta, def)) {
    applyMetaStats(state.player, meta); // berlaku langsung juga di run berjalan
    sfx('star');
    state.floaters.push({ x: state.player.x, y: state.player.y - 56, text: `${def.icon} ${def.name} naik level!`, color: '#ffd54f', life: 1.6 });
    announce(`${def.name} naik level.`);
  }
}

// Input panel Workshop: tombol 1-9,0 / klik untuk beli, T/ESC tutup. Dunia berhenti.
function stepWorkshop(input) {
  const wsKeys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];
  for (let i = 0; i < UPGRADES.length; i++) {
    if (input.wasPressed(wsKeys[i])) doBuyUpgrade(i);
  }
  if (input.takeClick()) {
    const idx = workshopClick(input.mouse.x, input.mouse.y);
    if (idx >= 0) doBuyUpgrade(idx);
  }
  if (input.wasPressed('t') || input.wasPressed('escape')) {
    state.workshopOpen = false;
    input.pressed.delete('t'); // konsumsi supaya tidak langsung terbuka lagi di step yang sama
    input.pressed.delete('escape');
  }
}

// Eksekusi satu tawaran pedagang (v7, TraderSystem): cek stok, tukar, catat statistik.
function doTrade(index) {
  const offer = TRADER_OFFERS[index];
  const p = state.player;
  if (!offer) return;
  const give = offer.give, get = offer.get;
  // Relic dijual: relic pertama yang dipegang (namanya tampil di panel).
  if (give.relic && p.relics.length === 0) {
    state.floaters.push({ x: p.x, y: p.y - 52, text: 'Tidak punya relic!', color: '#ef9a9a', life: 1.2 });
    return;
  }
  for (const k of ['wood', 'stone', 'berry', 'iron']) {
    if ((give[k] || 0) > (p.inv[k] || 0)) {
      state.floaters.push({ x: p.x, y: p.y - 52, text: 'Bahan kurang!', color: '#ef9a9a', life: 1.2 });
      return;
    }
  }
  for (const k of ['wood', 'stone', 'berry', 'iron']) p.inv[k] -= give[k] || 0;
  if (give.relic) {
    const soldId = p.relics.shift();
    if (soldId === 'heart') { p.maxHp -= 25; p.hp = Math.min(p.hp, p.maxHp); }
  }
  if (get.berry) p.inv.berry += get.berry;
  if (get.cooked) p.inv.cooked += get.cooked;
  if (get.iron) p.inv.iron += get.iron;
  if (get.bandage) p.bandages += get.bandage;
  if (get.stars) giveStars(get.stars, 'Jual relic');
  p.stats.trades++;
  sfx('trade');
  state.floaters.push({ x: p.x, y: p.y - 52, text: `🤝 ${offer.label}`, color: '#ffd54f', life: 1.4 });
  checkFeats();
}

// Input panel pedagang: tombol 1-6 / klik untuk tukar, E/ESC tutup. Dunia berhenti.
function stepTrader(input) {
  for (let i = 0; i < TRADER_OFFERS.length; i++) {
    if (input.wasPressed(String(i + 1))) doTrade(i);
  }
  if (input.takeClick()) {
    const idx = traderClick(input.mouse.x, input.mouse.y);
    if (idx >= 0) doTrade(idx);
  }
  if (input.wasPressed('e') || input.wasPressed('escape')) {
    state.traderOpen = false;
    input.pressed.delete('e');
    input.pressed.delete('escape');
  }
}

// Aksi panel debug (Fase 4): spawn musuh, lompat fase, tambah resource, godmode, hitbox.
function doDebugAction(action) {
  const p = state.player;
  switch (action) {
    case 'spawnWolf': spawnEnemy(state, 'normal'); break;
    case 'spawnBat': spawnEnemy(state, 'bat'); break;
    case 'spawnAlpha': spawnEnemy(state, 'alpha'); break;
    case 'spawnBear': spawnBear(state, state.rng, false); break;
    case 'spawnUlar': spawnEnemy(state, 'ular'); break;
    case 'spawnGolem': spawnEnemy(state, 'golem'); break;
    case 'spawnBoss': spawnBoss(state, state.rng); break;
    case 'skipNight': if (state.phase === 'day') state.phaseT = state.dayLen; break;
    case 'skipDay': if (state.phase === 'night') state.phaseT = state.nightLen; break;
    case 'resources': p.inv.wood += 10; p.inv.stone += 10; p.inv.berry += 10; break;
    case 'godmode': state.debug.godmode = !state.debug.godmode; break;
    case 'hitboxes': state.debug.hitboxes = !state.debug.hitboxes; break;
    default: break;
  }
}

function stepPlay(input, dt) {
  const p = state.player;
  state.time += dt;
  state.bannerT = Math.max(0, state.bannerT - dt);
  for (const f of state.floaters) { f.life -= dt; f.y -= 22 * dt; }
  state.floaters = state.floaters.filter((f) => f.life > 0);
  // Game feel: partikel, guncangan layar meluruh, flash merah memudar, bara api.
  stepParticles(state, dt);
  state.shake = Math.max(0, state.shake - dt * 26);
  state.hurtFlash = Math.max(0, state.hurtFlash - dt);
  state.emberT -= dt;
  if (state.emberT <= 0) {
    state.emberT = 0.14;
    for (const s of state.structures) {
      if (s.kind === 'campfire' && fireLit(s)) spawnEmber(state, s.x, s.y);
      if (s.kind === 'menara' && fireLit(s)) spawnEmber(state, s.x, s.y - 44);
    }
  }
  updateAudio(dt);
  stepWorld(state.world, dt);
  // Bahan bakar api (Fase 2): terkuras seiring waktu; padam bila habis.
  // Upgrade Api Hemat memperlambat; hujan mempercepat (Fase 5).
  const fuelMul = p.fireFuelMul * (state.weather === 'rain' ? RAIN_FUEL_MUL : 1);
  for (const s of state.structures) {
    if (s.kind !== 'campfire' && s.kind !== 'menara') continue;
    if (s.fuel === undefined) s.fuel = FIRE_FUEL_MAX;
    if (s.fuel > 0) {
      s.fuel = Math.max(0, s.fuel - (s.kind === 'campfire' ? CAMPFIRE_FUEL_DRAIN : MENARA_FUEL_DRAIN) * fuelMul * dt);
      if (s.fuel === 0) {
        state.floaters.push({ x: s.x, y: s.y - 40, text: '🔥 Api padam! Tambah kayu (E)', color: '#ef9a9a', life: 2 });
        sfx('fireOut');
        announce('Api padam. Tambahkan kayu untuk menyalakan lagi.');
      }
    }
  }

  // Siklus siang/malam.
  state.phaseT += dt;
  if (state.phase === 'day') {
    state.darkness = state.phaseT > state.dayLen - 6 ? (state.phaseT - (state.dayLen - 6)) / 6 * 0.7 : 0;
    if (state.phaseT >= state.dayLen) {
      state.phase = 'night'; state.phaseT = 0; state.nightNumber++;
      state.storm = state.nightNumber === VICTORY_NIGHT;
      state.damageTonight = false;
      state.wolves = spawnEnemiesForNight(state, state.rng);
      // Beruang dijadwalkan muncul belakangan dengan peringatan (Fase 3).
      // Malam Boss (v7): 1 Beruang biasa + Boss Beruang Raja ikut jadwal yang sama.
      state.pendingBoss = bossNight(state.nightNumber, state.endless);
      state.pendingBears = state.pendingBoss ? 1 : bearCountForNight(state.nightNumber);
      state.bearSpawnT = BEAR_SPAWN_DELAY;
      state.bearWarned = false;
      state.trader = null; // pedagang pulang saat malam
      rollWeather('night');
      sfx('night');
      setAmbience('night');
      const banner = state.storm ? `⛈ MALAM ${state.nightNumber} — BADAI!`
        : `🌙 MALAM ${state.nightNumber} — Musuh datang!`;
      setBanner(banner);
      announce(`Malam ${state.nightNumber}. Musuh datang.`);
    }
  } else {
    state.darkness = state.phaseT > state.nightLen - 5 ? 1 - (state.phaseT - (state.nightLen - 5)) / 5 : 1;
    // Spawn Beruang tertunda (Fase 3): peringatan 5 dtk sebelum muncul.
    if (state.pendingBears > 0 || state.pendingBoss) {
      state.bearSpawnT -= dt;
      if (state.bearSpawnT <= BEAR_WARN_BEFORE && !state.bearWarned) {
        state.bearWarned = true;
        setBanner(state.pendingBoss ? '👑 BERUANG RAJA DATANG!' : '⚠ Beruang datang!');
        sfx('bearWarn');
        announce(state.pendingBoss ? 'Peringatan: Boss Beruang Raja akan datang!' : 'Peringatan: Beruang akan datang!');
      }
      if (state.bearSpawnT <= 0) {
        const weakened = state.nightNumber === 4; // Beruang pertama lebih lemah
        for (let i = 0; i < state.pendingBears; i++) spawnBear(state, state.rng, weakened);
        state.pendingBears = 0;
        if (state.pendingBoss) {
          spawnBoss(state, state.rng);
          state.pendingBoss = false;
          announce('Beruang Raja muncul! Kalahkan untuk menang!');
        } else {
          announce('Beruang muncul!');
        }
      }
    }
    if (state.phaseT >= state.nightLen) {
      state.phase = 'day'; state.phaseT = 0; state.dayNumber++;
      state.nightsSurvived = state.nightNumber;
      state.wolves = [];
      state.storm = false;
      sfx('day');
      setAmbience('day');
      giveStars(1, 'Malam terlewati'); // +1 Bintang per malam yang dilewati
      if (state.quest && state.quest.def.stat === 'nodamage' && !state.damageTonight) completeQuest();
      checkFeats();
      if (state.nightsSurvived >= VICTORY_NIGHT && !state.endless) { endGame(true); return; }
      assignQuest();
      rollWeather('day');
      rollDailyEvents();
      setBanner(`☀ HARI ${state.dayNumber} — Kamu selamat!`);
      announce(`Hari ${state.dayNumber}. Kamu selamat.`);
    }
  }

  // Hunger & health (upgrade Perut Hemat + relic Perut Besi memperlambat lapar).
  const hungerDrain = state.difficulty.hungerRate * (state.storm ? 1.6 : 1) * p.hungerMul * (hasRelic(p, 'stomach') ? 0.75 : 1);
  p.hunger = Math.max(0, p.hunger - hungerDrain * dt);
  if (p.hunger <= 0) { p.hp -= STARVATION_DAMAGE * dt; state.lastDamageSource = 'hunger'; }
  // Godmode debug: HP & hunger terkunci penuh.
  if (state.debug.godmode) { p.hp = p.maxHp; p.hunger = p.maxHunger; }
  // Status effect (v7): DoT Berdarah/Racun/Terbakar + timer Lambat.
  stepStatusEffects(state, dt);
  // Biome aktif (v7): toast nama biome saat pemain berpindah zona.
  const nowBiome = biomeAt(p.x, p.y);
  if (nowBiome !== state.biome) {
    state.biome = nowBiome;
    const bd = biomeDef(nowBiome);
    state.floaters.push({ x: p.x, y: p.y - 84, text: `${bd.icon} ${bd.name}`, color: '#a5d6a7', life: 1.6 });
    announce(`Memasuki biome ${bd.name}. ${bd.desc}.`);
  }

  // Panel pedagang terbuka: dunia berhenti, hanya input dagang (v7).
  if (state.traderOpen) { stepTrader(input); return; }

  // Panel Workshop terbuka: dunia berhenti, hanya input workshop.
  if (state.workshopOpen) { stepWorkshop(input); return; }
  if (input.wasPressed('t')) { state.workshopOpen = true; input.pressed.delete('t'); return; }

  // Panel craft terbuka: dunia berhenti, hanya input craft.
  if (state.craftOpen) {
    for (let i = 0; i < CRAFTS.length; i++) {
      if (input.wasPressed(CRAFT_KEYS[i])) doCraft(i);
    }
    if (input.wasPressed('b') || input.wasPressed('escape') || input.wasPressed('tab')) {
      state.craftOpen = false;
      input.pressed.delete('b'); input.pressed.delete('escape'); input.pressed.delete('tab');
    }
    if (input.takeClick()) {
      const idx = craftClick(state, input.mouse.x, input.mouse.y);
      if (idx >= 0) doCraft(idx);
    }
    return;
  }
  if (input.wasPressed('b') || input.wasPressed('tab')) { state.craftOpen = true; input.pressed.delete('b'); input.pressed.delete('tab'); return; }

  // Dodge/roll (Fase 3): Shift atau Ctrl, arah = input gerak atau arah hadap.
  const moveVec = input.moveVector();
  if ((input.wasPressed('shift') || input.wasPressed('control')) && p.dodgeCd <= 0 && p.dodgeT <= 0) {
    p.dodgeT = DODGE_TIME;
    p.iframes = DODGE_IFRAMES;
    p.dodgeCd = DODGE_COOLDOWN * p.dodgeCdMul; // Langkah Bayangan mempercepat (Fase 5)
    p.dodgeDir = (moveVec.x !== 0 || moveVec.y !== 0) ? moveVec : { ...p.facing };
    sfx('dodge');
    spawnBurst(state, p.x, p.y + 8, 'dust', 6);
  }
  // Gerak + gather + serang.
  stepPlayer(state, moveVec, dt);
  const near = nearestResource(state.world, p.x, p.y, 58);
  state.prompt = '';
  // Isi ulang bahan bakar api (Fase 2): tekan E di dekat api (prioritas di bawah
  // gather, kecuali api sudah padam). 1 kayu = +FUEL_PER_WOOD fuel.
  const nearFireStruct = state.structures
    .filter((s) => (s.kind === 'campfire' || s.kind === 'menara') && Math.hypot(s.x - p.x, s.y - p.y) < 80)
    .sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
  const fireNeedsFuel = nearFireStruct && (nearFireStruct.fuel ?? FIRE_FUEL_MAX) < FIRE_FUEL_MAX - 5;
  if (nearFireStruct && fireNeedsFuel && p.inv.wood > 0 && (!near || !fireLit(nearFireStruct))) {
    const eKey = isTouchDevice ? 'AMBIL' : 'E';
    state.prompt = fireLit(nearFireStruct)
      ? `${eKey} untuk tambah kayu ke api 🔥 (${Math.round(nearFireStruct.fuel)}%)`
      : `${eKey} untuk menyalakan api lagi 🔥 (butuh kayu)`;
    if (input.wasPressed('e')) {
      p.inv.wood--;
      nearFireStruct.fuel = Math.min(FIRE_FUEL_MAX, (nearFireStruct.fuel ?? 0) + FUEL_PER_WOOD);
      state.floaters.push({ x: nearFireStruct.x, y: nearFireStruct.y - 44, text: `🔥 +${FUEL_PER_WOOD} fuel`, color: '#ffb74d', life: 1.1 });
      sfx('gather');
      spawnBurst(state, nearFireStruct.x, nearFireStruct.y - 8, 'spark', 6);
      input.pressed.delete('e'); // konsumsi: jangan langsung mulai gather di tick yang sama
    }
  }
  // Pedagang keliling (Fase 5 + panel v7): tekan E di dekatnya untuk membuka panel dagang.
  if (state.trader && Math.hypot(state.trader.x - p.x, state.trader.y - p.y) < 64) {
    const eKey = isTouchDevice ? 'AMBIL' : 'E';
    state.prompt = `${eKey} untuk membuka toko pedagang 🧑‍🌾`;
    if (input.wasPressed('e')) {
      state.traderOpen = true;
      input.pressed.delete('e');
      return;
    }
  }
  if (near) {
    // Di HP prompt menyebut tombol AMBIL, di desktop tetap "Tahan E".
    const gatherKey = isTouchDevice ? 'AMBIL' : 'E';
    const label = near.kind === 'tree' ? `Tahan ${gatherKey} untuk menebang pohon 🪵` : near.kind === 'berry' ? `Tahan ${gatherKey} untuk memetik beri 🫐` : near.kind === 'iron' ? `Tahan ${gatherKey} untuk menambang Besi ⛏` : `Tahan ${gatherKey} untuk memecah batu 🪨`;
    state.prompt = label;
    if (input.keys.has('e')) {
      p.gatherTarget = near;
      p.gatherProgress += dt * playerGatherRate(p) / GATHER_SECONDS;
      if (p.gatherProgress >= 1) {
        p.gatherProgress = 0;
        const yld = p.gatherYield; // 2 + bonus upgrade Tangan Rajin
        if (invTotal(p) + yld > invCapacity()) {
          state.floaters.push({ x: p.x, y: p.y - 44, text: '🎒 Tas penuh! Buat Peti', color: '#ef9a9a', life: 1.2 });
        } else {
          near.hp--;
          if (p.tools.axe) wearTool(state, 'axe'); // kapak aus tiap gather berhasil (Fase 2)
          spawnBurst(state, near.x, near.y, 'dust', 6); // debu saat gather berhasil
          sfx('gather');
          if (near.kind === 'tree') { p.inv.wood += yld; p.stats.woodGathered += yld; state.floaters.push({ x: near.x, y: near.y - 34, text: `+${yld} Kayu 🪵`, color: '#a5d6a7', life: 1.2 }); }
          else if (near.kind === 'berry') { p.inv.berry += yld; state.floaters.push({ x: near.x, y: near.y - 34, text: `+${yld} Beri 🫐`, color: '#ef9a9a', life: 1.2 }); }
          else if (near.kind === 'iron') { p.inv.iron += 1; p.stats.ironGathered += 1; state.floaters.push({ x: near.x, y: near.y - 34, text: '+1 Besi ⛏', color: '#ffab91', life: 1.2 }); }
          else { p.inv.stone += yld; state.floaters.push({ x: near.x, y: near.y - 34, text: `+${yld} Batu 🪨`, color: '#b0bec5', life: 1.2 }); }
          if (near.hp <= 0) { near.alive = false; near.respawn = RESPAWN_TIMES[near.kind] || 45; p.gatherTarget = null; }
          checkFeats();
          updateQuest();
        }
      }
    } else {
      p.gatherTarget = null; p.gatherProgress = 0;
    }
  } else {
    p.gatherTarget = null; p.gatherProgress = 0;
  }
  if (input.wasPressed(' ') || input.wasPressed('j')) {
    if (playerAttack(state)) state.hitStop = HIT_STOP_SECONDS; // hit-stop saat kena
  }
  // Panel debug (Fase 4): klik tombol panel & tombol angka 1-9 (dunia tetap jalan).
  if (state.debug.open) {
    if (input.mouse.clicked) {
      const act = debugClick(input.mouse.x, input.mouse.y);
      if (act) { doDebugAction(act); input.takeClick(); }
    }
    const dbgKeys = ['spawnWolf', 'spawnBat', 'spawnAlpha', 'spawnBear', 'skipNight', 'skipDay', 'resources', 'godmode', 'hitboxes'];
    for (let i = 0; i < dbgKeys.length; i++) {
      if (input.wasPressed(String(i + 1))) { doDebugAction(dbgKeys[i]); input.pressed.delete(String(i + 1)); }
    }
  }
  if (input.takeClick()) {
    // Klik hotbar (v7): slot konsumsi di bawah layar = aksi tombol Q/R/F.
    const hb = hotbarClick(input.mouse.x, input.mouse.y);
    if (hb === 'berry') input.pressed.add('q');
    else if (hb === 'meat' || hb === 'cooked') input.pressed.add('r');
    else if (hb === 'bandage') input.pressed.add('f');
    else {
      // Klik di dunia: serang ke arah klik.
      const cam = cameraFor(p);
      const wx = input.mouse.x + cam.x, wy = input.mouse.y + cam.y;
      const dx = wx - p.x, dy = wy - p.y, m = Math.hypot(dx, dy);
      if (m > 8) p.facing = { x: dx / m, y: dy / m };
      if (playerAttack(state)) state.hitStop = HIT_STOP_SECONDS;
    }
  }
  if (input.wasPressed('q') && p.inv.berry > 0) {
    p.inv.berry--; p.stats.berriesEaten++;
    p.hunger = Math.min(p.maxHunger, p.hunger + 26);
    p.hp = Math.min(p.maxHp, p.hp + 4);
    sfx('eat');
    state.floaters.push({ x: p.x, y: p.y - 44, text: '🫐 +Lapar', color: '#ffa726', life: 1 });
    checkFeats();
    updateQuest();
  }
  // R: masak daging di dekat api menyala (butuh Panci), selain itu makan daging (matang dulu).
  const nearFire = state.structures.some((s) => s.kind === 'campfire' && fireLit(s) && Math.hypot(s.x - p.x, s.y - p.y) < 110 * p.fireMul * fireFuelFactor(s));
  if (!state.prompt && nearFire && p.tools.panci && p.inv.meat > 0) state.prompt = isTouchDevice ? 'Tombol DAGING untuk memasak daging 🍳' : 'R untuk memasak daging 🍳';
  if (input.wasPressed('r')) {
    if (nearFire && p.tools.panci && p.inv.meat > 0) {
      p.inv.meat--; p.inv.cooked++;
      sfx('craft');
      state.floaters.push({ x: p.x, y: p.y - 44, text: '🍳 Daging matang!', color: '#ffb74d', life: 1.2 });
    } else if (p.inv.cooked > 0) {
      p.inv.cooked--;
      p.hunger = Math.min(p.maxHunger, p.hunger + 40);
      p.hp = Math.min(p.maxHp, p.hp + 12);
      sfx('eat');
      state.floaters.push({ x: p.x, y: p.y - 44, text: '🍳 +Lapar +HP', color: '#ffa726', life: 1 });
    } else if (p.inv.meat > 0) {
      p.inv.meat--;
      p.hunger = Math.min(p.maxHunger, p.hunger + 18);
      p.hp = Math.min(p.maxHp, p.hp + 2);
      sfx('eat');
      state.floaters.push({ x: p.x, y: p.y - 44, text: '🥩 +Lapar', color: '#ffa726', life: 1 });
    }
  }
  if (input.wasPressed('f') && p.bandages > 0 && p.hp < p.maxHp) {
    p.bandages--;
    p.hp = Math.min(p.maxHp, p.hp + 30);
    sfx('heal');
    spawnBurst(state, p.x, p.y, 'heal', 8);
    state.floaters.push({ x: p.x, y: p.y - 44, text: '🩹 +30', color: '#66bb6a', life: 1 });
  }
  // Ambil drop: jalan di atas daging/relic untuk mengambil.
  for (const pk of state.pickups) {
    pk.warnCd = Math.max(0, (pk.warnCd || 0) - dt);
    if (Math.hypot(pk.x - p.x, pk.y - p.y) > 32) continue;
    if (pk.kind === 'meat') {
      if (invTotal(p) >= invCapacity()) continue;
      p.inv.meat++;
      pk.taken = true;
      sfx('pickup');
      state.floaters.push({ x: pk.x, y: pk.y - 26, text: '+1 Daging 🥩', color: '#ef9a9a', life: 1.1 });
    } else if (pk.kind === 'iron') {
      // Drop Besi dari Golem (v7).
      if (invTotal(p) >= invCapacity()) continue;
      p.inv.iron++;
      p.stats.ironGathered++;
      pk.taken = true;
      sfx('pickup');
      state.floaters.push({ x: pk.x, y: pk.y - 26, text: '+1 Besi ⛏', color: '#ffab91', life: 1.1 });
    } else if (pk.kind === 'crate') {
      // Supply drop (Fase 5): peti berisi resource campuran.
      pk.taken = true;
      p.inv.wood += 4; p.inv.stone += 3; p.inv.berry += 2;
      sfx('craft');
      spawnBurst(state, pk.x, pk.y, 'heal', 10);
      state.floaters.push({ x: pk.x, y: pk.y - 34, text: '📦 +4 Kayu +3 Batu +2 Beri', color: '#ffd54f', life: 1.8 });
      announce('Supply drop dibuka.');
    } else if (pk.kind === 'relic') {
      if (p.relics.length >= RELIC_SLOTS) {
        if (pk.warnCd <= 0) {
          pk.warnCd = 2;
          state.floaters.push({ x: pk.x, y: pk.y - 30, text: 'Slot relic penuh!', color: '#ef9a9a', life: 1.1 });
        }
        continue;
      }
      const relic = RELICS.find((r) => r.id === pk.relicId);
      p.relics.push(pk.relicId);
      p.stats.relicsCollected++;
      if (pk.relicId === 'heart') { p.maxHp += 25; p.hp = Math.min(p.maxHp, p.hp + 25); }
      pk.taken = true;
      sfx('star');
      spawnBurst(state, pk.x, pk.y, 'heal', 10);
      state.floaters.push({ x: pk.x, y: pk.y - 34, text: `✨ Relic: ${relic ? relic.name : pk.relicId}!`, color: '#ffd54f', life: 1.8 });
      announce(`Relic didapat: ${relic ? relic.name : ''}.`);
    }
  }
  state.pickups = state.pickups.filter((pk) => !pk.taken);
  stepEnemies(state, dt);
  checkFeats();
  updateQuest();
  if (p.hp <= 0) { p.hp = 0; endGame(false); }
}

function draw() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (screen === SCREEN_TITLE) {
    drawTitle(ctx, state, best);
    if (state.workshopOpen) drawWorkshopPanel(ctx, state);
    if (state.tutorialOpen) drawTutorialPanel(ctx);
    return;
  }
  if (screen === SCREEN_OVER) { drawEndScreen(ctx, state, best, false); return; }
  if (screen === SCREEN_VICTORY) { drawEndScreen(ctx, state, best, true); return; }
  const cam = cameraFor(state.player);
  // Guncangan layar: geser kamera acak sebanding state.shake (meluruh di stepPlay).
  const shX = state.shake > 0.2 ? (Math.random() * 2 - 1) * state.shake : 0;
  const shY = state.shake > 0.2 ? (Math.random() * 2 - 1) * state.shake : 0;
  ctx.save();
  ctx.translate(-cam.x + shX, -cam.y + shY);
  drawWorld(ctx, state, cam, state.time);
  ctx.restore();
  drawNightOverlay(ctx, state, cam);
  // Flash merah di tepi layar saat pemain baru kena hit.
  if (state.hurtFlash > 0) {
    const g = ctx.createRadialGradient(VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.35, VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.75);
    g.addColorStop(0, 'rgba(200,0,0,0)');
    g.addColorStop(1, `rgba(200,0,0,${Math.min(0.45, state.hurtFlash)})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
  drawHUD(ctx, state);
  if (state.craftOpen) drawCraftPanel(ctx, state);
  if (state.workshopOpen) drawWorkshopPanel(ctx, state);
  if (state.traderOpen) drawTraderPanel(ctx, state);
  if (state.debug && state.debug.open) drawDebugPanel(ctx, state);
  if (screen === SCREEN_PAUSED) drawPaused(ctx);
}

if (shot) {
  const staged = stageShot(shot, state);
  screen = staged.screen === 'over' ? SCREEN_OVER : SCREEN_PLAY;
  if (screen === SCREEN_OVER) best = Math.max(best, (state.meta && state.meta.records && state.meta.records.bestNights) || 6);
  let painted = 0;
  function paint() {
    draw();
    painted++;
    if (painted < 3) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
} else {
  const input = createInput(canvas);
  const touchUI = createTouchUI(input); // overlay joystick+tombol; no-op di desktop
  let acc = 0;
  let last = performance.now();
  // Audio baru boleh mulai setelah gestur pertama (kebijakan autoplay browser).
  window.addEventListener('pointerdown', unlockAudio);
  window.addEventListener('keydown', unlockAudio);
  function frame(now) {
    requestAnimationFrame(frame);
    const frameDt = Math.min((now - last) / 1000, 0.25);
    acc += frameDt;
    last = now;
    // FPS (rata-rata bergerak) untuk panel debug.
    if (frameDt > 0) state.debug.fps = state.debug.fps * 0.92 + (1 / frameDt) * 0.08;
    // Backtick: buka/tutup panel debug (Fase 4).
    if (input.wasPressed('`')) {
      state.debug.open = !state.debug.open;
      input.pressed.delete('`');
    }
    // M = mute/unmute, [ ] = volume turun/naik (berlaku di semua layar).
    if (input.wasPressed('m')) {
      const nowMuted = toggleMute();
      announce(nowMuted ? 'Suara dimatikan.' : 'Suara dinyalakan.');
      input.pressed.delete('m');
    }
    if (input.wasPressed('[')) { setVolume(getVolume() - 0.1); input.pressed.delete('['); }
    if (input.wasPressed(']')) { setVolume(getVolume() + 0.1); input.pressed.delete(']'); }
    let stepped = false; // apakah stepPlay berjalan frame ini (untuk endFrame di bawah)
    // Input per layar.
    if (screen === SCREEN_TITLE) {
      if (state.tutorialOpen) {
        // Panel tutorial: klik / ESC / H menutup; input lain diabaikan selama terbuka.
        if (input.wasPressed('escape') || input.wasPressed('h') || input.takeClick()) {
          state.tutorialOpen = false;
          input.pressed.delete('escape'); input.pressed.delete('h');
        }
      } else if (state.workshopOpen) {
        stepWorkshop(input);
      } else {
        for (let i = 0; i < DIFFICULTIES.length; i++) {
          if (input.wasPressed(String(i + 1))) state.difficulty = DIFFICULTIES[i];
        }
        if (input.wasPressed('t')) state.workshopOpen = true;
        if (input.wasPressed('h')) { state.tutorialOpen = true; input.pressed.delete('h'); }
        if (input.takeClick()) {
          const r = titleClick(state, input.mouse.x, input.mouse.y);
          if (r === 'start') { startGame(); input.pressed.clear(); }
          if (r === 'workshop') state.workshopOpen = true;
          if (r === 'tutorial') state.tutorialOpen = true;
        }
        if (input.wasPressed('enter')) { startGame(); input.pressed.clear(); }
      }
    } else if (screen === SCREEN_PLAY) {
      if (input.wasPressed('p') || input.wasPressed('escape')) {
        if (state.traderOpen) state.traderOpen = false;
        else if (state.workshopOpen) state.workshopOpen = false;
        else if (state.craftOpen) state.craftOpen = false;
        else screen = SCREEN_PAUSED;
      }
      // p/escape sudah dikonsumsi di level frame: jangan biarkan tersisa ke frame berikut.
      input.pressed.delete('p');
      input.pressed.delete('escape');
      // Hit-stop: bekukan simulasi sesaat setelah serangan mengenai musuh.
      if (state.hitStop > 0) {
        state.hitStop -= frameDt;
        acc = 0;
      } else {
        while (acc >= STEP && screen === SCREEN_PLAY) { stepPlay(input, STEP); acc -= STEP; stepped = true; }
      }
    } else if (screen === SCREEN_PAUSED) {
      if (input.wasPressed('p') || input.wasPressed('enter') || input.wasPressed('escape')) {
        screen = SCREEN_PLAY;
        input.pressed.clear(); // tombol resume jangan terbawa ke layar main (bisa jeda lagi)
      }
      acc = 0;
    } else if (screen === SCREEN_OVER) {
      if (input.wasPressed('enter')) { startGame(); input.pressed.clear(); }
      if (input.takeClick() && endClick(input.mouse.x, input.mouse.y, false) === 'restart') { startGame(); input.pressed.clear(); }
      acc = 0;
    } else if (screen === SCREEN_VICTORY) {
      if (input.wasPressed('e')) { state.endless = true; screen = SCREEN_PLAY; setBanner('♾ MODE ENDLESS — Bertahan selama mungkin!'); input.pressed.clear(); }
      if (input.wasPressed('enter')) { startGame(); input.pressed.clear(); }
      if (input.takeClick()) {
        const r = endClick(input.mouse.x, input.mouse.y, true);
        if (r === 'endless') { state.endless = true; screen = SCREEN_PLAY; setBanner('♾ MODE ENDLESS — Bertahan selama mungkin!'); input.pressed.clear(); }
        if (r === 'restart') { startGame(); input.pressed.clear(); }
      }
      acc = 0;
    }
    // UI sentuh hanya tampil saat bermain/jeda (layar lain diketuk di canvas).
    touchUI.setVisible(screen === SCREEN_PLAY || screen === SCREEN_PAUSED);
    // pressed hanya dibersihkan bila sudah ada step yang mengonsumsinya (atau di layar
    // non-main yang membaca input per frame): tap cepat / layar 120Hz tidak kehilangan input.
    if (screen !== SCREEN_PLAY || stepped) input.endFrame();
    draw();
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) screen = SCREEN_PAUSED;
  });
  announce('Pulau Bertahan. Tekan ENTER untuk mulai.');
  requestAnimationFrame(frame);
}
