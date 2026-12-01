// Pulau Bertahan — loop utama, state machine (judul/main/jeda/game over/victory),
// siklus siang-malam, gather, craft (12), Workshop permanen, misi harian, relic,
// dan staging screenshot ?shot=day|night|build|over.
import { BASE_CAPACITY, BEST_KEY, CRAFTS, DAY_SECONDS, DIFFICULTIES, NIGHT_SECONDS, QUESTS, RELICS, RELIC_SLOTS, STEP, UPGRADES, VIEW, VICTORY_NIGHT, WORLD } from './config.js';
import { awardStars, buyUpgrade, claimFeatStar, loadMeta } from './meta.js';
import { createRandom } from './random.js';
import { createWorld, nearestResource, stepWorld } from './world.js';
import { createInput } from './input.js';
import { applyMetaStats, createPlayer, hasRelic, playerAttack, playerGatherRate, spawnEnemiesForNight, stepEnemies, stepPlayer } from './entities.js';
import { cameraFor, drawHUD, drawNightOverlay, drawWorld } from './render.js';
import { CRAFT_KEYS, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_VICTORY, canAfford, craftClick, drawCraftPanel, drawEndScreen, drawPaused, drawTitle, drawWorkshopPanel, endClick, titleClick, workshopClick } from './ui.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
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
    phase: 'day', phaseT: 0, dayLen: DAY_SECONDS, nightLen: NIGHT_SECONDS,
    dayNumber: 1, nightNumber: 0, nightsSurvived: 0,
    darkness: 0, storm: false, endless: false,
    difficulty: DIFFICULTIES[1],
    craftOpen: false, workshopOpen: false, prompt: '', banner: '', bannerT: 0,
    featsEarned: new Set(),
    quest: null, questBase: null, damageTonight: false, starsEarned: 0,
    time: 0,
  };
}

let meta = loadMeta();
let state = freshState(createRandom(seed), meta);
let screen = SCREEN_TITLE;
let best = readBest();

function announce(msg) { statusEl.textContent = msg; }

function giveStars(n, label) {
  awardStars(meta, n);
  state.starsEarned += n;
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
  setBanner('🎯 MISI SELESAI! +1 ⭐');
  announce('Misi harian selesai. Dapat 1 Bintang.');
}

function invTotal(p) {
  return p.inv.wood + p.inv.berry + p.inv.stone + p.inv.meat + p.inv.cooked;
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
  setBanner('☀ HARI 1 — Kumpulkan & bangun!');
  announce('Permainan dimulai. Hari 1.');
}

function endGame(victory) {
  screen = victory ? SCREEN_VICTORY : SCREEN_OVER;
  if (state.nightsSurvived > best) { best = state.nightsSurvived; saveBest(best); }
  checkFeats();
  announce(victory ? `Menang! Bertahan ${state.nightsSurvived} malam.` : `Game over. Bertahan ${state.nightsSurvived} malam.`);
}

function doCraft(index) {
  const craft = CRAFTS[index];
  const p = state.player;
  if (!craft || !canAfford(p, craft)) return;
  p.inv.wood -= craft.cost.wood || 0;
  p.inv.stone -= craft.cost.stone || 0;
  p.inv.berry -= craft.cost.berry || 0;
  if (craft.kind === 'build') {
    const bx = p.x + p.facing.x * 52, by = p.y + p.facing.y * 52;
    const s = { kind: craft.id, x: bx, y: by };
    if (craft.id === 'trap') s.uses = 3;
    state.structures.push(s);
    p.stats.built++;
    if (craft.id === 'fence') p.stats.fencesBuilt++;
    state.floaters.push({ x: bx, y: by - 34, text: craft.name + ' ✓', color: '#66bb6a', life: 1.2 });
  } else if (craft.kind === 'tool') {
    p.tools[craft.id] = true;
    state.floaters.push({ x: p.x, y: p.y - 44, text: craft.name + ' ✓', color: '#66bb6a', life: 1.2 });
  } else {
    p.bandages++;
    state.floaters.push({ x: p.x, y: p.y - 44, text: 'Perban +1', color: '#66bb6a', life: 1.2 });
  }
  p.stats.crafted++;
  checkFeats();
  updateQuest();
}

// Beli upgrade Workshop (dipakai dari panel di judul & di dalam game).
function doBuyUpgrade(index) {
  const def = UPGRADES[index];
  if (!def) return;
  if (buyUpgrade(meta, def)) {
    applyMetaStats(state.player, meta); // berlaku langsung juga di run berjalan
    state.floaters.push({ x: state.player.x, y: state.player.y - 56, text: `${def.icon} ${def.name} naik level!`, color: '#ffd54f', life: 1.6 });
    announce(`${def.name} naik level.`);
  }
}

// Input panel Workshop: tombol 1-6 / klik untuk beli, T/ESC tutup. Dunia berhenti.
function stepWorkshop(input) {
  for (let i = 0; i < UPGRADES.length; i++) {
    if (input.wasPressed(String(i + 1))) doBuyUpgrade(i);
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

function stepPlay(input, dt) {
  const p = state.player;
  state.time += dt;
  state.bannerT = Math.max(0, state.bannerT - dt);
  for (const f of state.floaters) { f.life -= dt; f.y -= 22 * dt; }
  state.floaters = state.floaters.filter((f) => f.life > 0);
  stepWorld(state.world, dt);

  // Siklus siang/malam.
  state.phaseT += dt;
  if (state.phase === 'day') {
    state.darkness = state.phaseT > state.dayLen - 6 ? (state.phaseT - (state.dayLen - 6)) / 6 * 0.7 : 0;
    if (state.phaseT >= state.dayLen) {
      state.phase = 'night'; state.phaseT = 0; state.nightNumber++;
      state.storm = state.nightNumber === VICTORY_NIGHT;
      state.damageTonight = false;
      state.wolves = spawnEnemiesForNight(state, state.rng);
      const banner = state.storm ? `⛈ MALAM ${state.nightNumber} — BADAI!`
        : state.nightNumber === 4 ? `🌙 MALAM ${state.nightNumber} — Beruang datang!`
        : `🌙 MALAM ${state.nightNumber} — Musuh datang!`;
      setBanner(banner);
      announce(`Malam ${state.nightNumber}. Musuh datang.`);
    }
  } else {
    state.darkness = state.phaseT > state.nightLen - 5 ? 1 - (state.phaseT - (state.nightLen - 5)) / 5 : 1;
    if (state.phaseT >= state.nightLen) {
      state.phase = 'day'; state.phaseT = 0; state.dayNumber++;
      state.nightsSurvived = state.nightNumber;
      state.wolves = [];
      state.storm = false;
      giveStars(1, 'Malam terlewati'); // +1 Bintang per malam yang dilewati
      if (state.quest && state.quest.def.stat === 'nodamage' && !state.damageTonight) completeQuest();
      checkFeats();
      if (state.nightsSurvived >= VICTORY_NIGHT && !state.endless) { endGame(true); return; }
      assignQuest();
      setBanner(`☀ HARI ${state.dayNumber} — Kamu selamat!`);
      announce(`Hari ${state.dayNumber}. Kamu selamat.`);
    }
  }

  // Hunger & health (upgrade Perut Hemat + relic Perut Besi memperlambat lapar).
  const hungerDrain = state.difficulty.hungerRate * (state.storm ? 1.6 : 1) * p.hungerMul * (hasRelic(p, 'stomach') ? 0.75 : 1);
  p.hunger = Math.max(0, p.hunger - hungerDrain * dt);
  if (p.hunger <= 0) p.hp -= 2.4 * dt;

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

  // Gerak + gather + serang.
  stepPlayer(state, input.moveVector(), dt);
  const near = nearestResource(state.world, p.x, p.y, 58);
  state.prompt = '';
  if (near) {
    const label = near.kind === 'tree' ? 'Tahan E untuk menebang pohon 🪵' : near.kind === 'berry' ? 'Tahan E untuk memetik beri 🫐' : 'Tahan E untuk memecah batu 🪨';
    state.prompt = label;
    if (input.keys.has('e')) {
      p.gatherTarget = near;
      p.gatherProgress += dt * playerGatherRate(p) / 0.85;
      if (p.gatherProgress >= 1) {
        p.gatherProgress = 0;
        const yld = p.gatherYield; // 2 + bonus upgrade Tangan Rajin
        if (invTotal(p) + yld > invCapacity()) {
          state.floaters.push({ x: p.x, y: p.y - 44, text: '🎒 Tas penuh! Buat Peti', color: '#ef9a9a', life: 1.2 });
        } else {
          near.hp--;
          if (near.kind === 'tree') { p.inv.wood += yld; p.stats.woodGathered += yld; state.floaters.push({ x: near.x, y: near.y - 34, text: `+${yld} Kayu 🪵`, color: '#a5d6a7', life: 1.2 }); }
          else if (near.kind === 'berry') { p.inv.berry += yld; state.floaters.push({ x: near.x, y: near.y - 34, text: `+${yld} Beri 🫐`, color: '#ef9a9a', life: 1.2 }); }
          else { p.inv.stone += yld; state.floaters.push({ x: near.x, y: near.y - 34, text: `+${yld} Batu 🪨`, color: '#b0bec5', life: 1.2 }); }
          if (near.hp <= 0) { near.alive = false; near.respawn = 45; p.gatherTarget = null; }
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
  if (input.wasPressed(' ') || input.wasPressed('j')) playerAttack(state);
  if (input.takeClick()) {
    // Klik di dunia: serang ke arah klik.
    const cam = cameraFor(p);
    const wx = input.mouse.x + cam.x, wy = input.mouse.y + cam.y;
    const dx = wx - p.x, dy = wy - p.y, m = Math.hypot(dx, dy);
    if (m > 8) p.facing = { x: dx / m, y: dy / m };
    playerAttack(state);
  }
  if (input.wasPressed('q') && p.inv.berry > 0) {
    p.inv.berry--; p.stats.berriesEaten++;
    p.hunger = Math.min(p.maxHunger, p.hunger + 26);
    p.hp = Math.min(p.maxHp, p.hp + 4);
    state.floaters.push({ x: p.x, y: p.y - 44, text: '🫐 +Lapar', color: '#ffa726', life: 1 });
    checkFeats();
    updateQuest();
  }
  // R: masak daging di dekat api (butuh Panci), selain itu makan daging (matang dulu).
  const nearFire = state.structures.some((s) => s.kind === 'campfire' && Math.hypot(s.x - p.x, s.y - p.y) < 110 * p.fireMul);
  if (!state.prompt && nearFire && p.tools.panci && p.inv.meat > 0) state.prompt = 'R untuk memasak daging 🍳';
  if (input.wasPressed('r')) {
    if (nearFire && p.tools.panci && p.inv.meat > 0) {
      p.inv.meat--; p.inv.cooked++;
      state.floaters.push({ x: p.x, y: p.y - 44, text: '🍳 Daging matang!', color: '#ffb74d', life: 1.2 });
    } else if (p.inv.cooked > 0) {
      p.inv.cooked--;
      p.hunger = Math.min(p.maxHunger, p.hunger + 40);
      p.hp = Math.min(p.maxHp, p.hp + 12);
      state.floaters.push({ x: p.x, y: p.y - 44, text: '🍳 +Lapar +HP', color: '#ffa726', life: 1 });
    } else if (p.inv.meat > 0) {
      p.inv.meat--;
      p.hunger = Math.min(p.maxHunger, p.hunger + 18);
      p.hp = Math.min(p.maxHp, p.hp + 2);
      state.floaters.push({ x: p.x, y: p.y - 44, text: '🥩 +Lapar', color: '#ffa726', life: 1 });
    }
  }
  if (input.wasPressed('f') && p.bandages > 0 && p.hp < p.maxHp) {
    p.bandages--;
    p.hp = Math.min(p.maxHp, p.hp + 30);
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
      state.floaters.push({ x: pk.x, y: pk.y - 26, text: '+1 Daging 🥩', color: '#ef9a9a', life: 1.1 });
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
    return;
  }
  if (screen === SCREEN_OVER) { drawEndScreen(ctx, state, best, false); return; }
  if (screen === SCREEN_VICTORY) { drawEndScreen(ctx, state, best, true); return; }
  const cam = cameraFor(state.player);
  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  drawWorld(ctx, state, cam, state.time);
  ctx.restore();
  drawNightOverlay(ctx, state, cam);
  drawHUD(ctx, state);
  if (state.craftOpen) drawCraftPanel(ctx, state);
  if (state.workshopOpen) drawWorkshopPanel(ctx, state);
  if (screen === SCREEN_PAUSED) drawPaused(ctx);
}

if (shot) {
  const staged = stageShot(shot, state);
  screen = staged.screen === 'over' ? SCREEN_OVER : SCREEN_PLAY;
  if (screen === SCREEN_OVER) best = Math.max(best, 6);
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
  let acc = 0;
  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    acc += Math.min((now - last) / 1000, 0.25);
    last = now;
    // Input per layar.
    if (screen === SCREEN_TITLE) {
      if (state.workshopOpen) {
        stepWorkshop(input);
      } else {
        for (let i = 0; i < DIFFICULTIES.length; i++) {
          if (input.wasPressed(String(i + 1))) state.difficulty = DIFFICULTIES[i];
        }
        if (input.wasPressed('t')) state.workshopOpen = true;
        if (input.takeClick()) {
          const r = titleClick(state, input.mouse.x, input.mouse.y);
          if (r === 'start') startGame();
          if (r === 'workshop') state.workshopOpen = true;
        }
        if (input.wasPressed('enter')) startGame();
      }
    } else if (screen === SCREEN_PLAY) {
      if (input.wasPressed('p') || input.wasPressed('escape')) {
        if (state.workshopOpen) state.workshopOpen = false;
        else if (state.craftOpen) state.craftOpen = false;
        else screen = SCREEN_PAUSED;
      }
      while (acc >= STEP && screen === SCREEN_PLAY) { stepPlay(input, STEP); acc -= STEP; }
    } else if (screen === SCREEN_PAUSED) {
      if (input.wasPressed('p') || input.wasPressed('enter') || input.wasPressed('escape')) screen = SCREEN_PLAY;
      acc = 0;
    } else if (screen === SCREEN_OVER) {
      if (input.wasPressed('enter')) startGame();
      if (input.takeClick() && endClick(input.mouse.x, input.mouse.y, false) === 'restart') startGame();
      acc = 0;
    } else if (screen === SCREEN_VICTORY) {
      if (input.wasPressed('e')) { state.endless = true; screen = SCREEN_PLAY; setBanner('♾ MODE ENDLESS — Bertahan selama mungkin!'); }
      if (input.wasPressed('enter')) startGame();
      if (input.takeClick()) {
        const r = endClick(input.mouse.x, input.mouse.y, true);
        if (r === 'endless') { state.endless = true; screen = SCREEN_PLAY; setBanner('♾ MODE ENDLESS — Bertahan selama mungkin!'); }
        if (r === 'restart') startGame();
      }
      acc = 0;
    }
    input.endFrame();
    draw();
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) screen = SCREEN_PAUSED;
  });
  announce('Pulau Bertahan. Tekan ENTER untuk mulai.');
  requestAnimationFrame(frame);
}
