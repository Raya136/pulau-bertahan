// Pulau Bertahan — loop utama, state machine (judul/main/jeda/game over/victory),
// siklus siang-malam, gather, craft, dan staging screenshot ?shot=day|night|build|over.
import { BEST_KEY, CRAFTS, DAY_SECONDS, DIFFICULTIES, NIGHT_SECONDS, STEP, VIEW, VICTORY_NIGHT, WORLD } from './config.js';
import { createRandom } from './random.js';
import { createWorld, nearestResource, stepWorld } from './world.js';
import { createInput } from './input.js';
import { createPlayer, playerAttack, playerGatherRate, spawnWolvesForNight, stepPlayer, stepWolves } from './entities.js';
import { cameraFor, drawHUD, drawNightOverlay, drawWorld } from './render.js';
import { SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_VICTORY, canAfford, craftClick, drawCraftPanel, drawEndScreen, drawPaused, drawTitle, endClick, titleClick } from './ui.js';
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

function freshState(rng) {
  return {
    rng,
    world: createWorld(rng),
    player: createPlayer(),
    structures: [],
    wolves: [],
    floaters: [],
    phase: 'day', phaseT: 0, dayLen: DAY_SECONDS, nightLen: NIGHT_SECONDS,
    dayNumber: 1, nightNumber: 0, nightsSurvived: 0,
    darkness: 0, storm: false, endless: false,
    difficulty: DIFFICULTIES[1],
    craftOpen: false, prompt: '', banner: '', bannerT: 0,
    featsEarned: new Set(),
    time: 0,
  };
}

let state = freshState(createRandom(seed));
let screen = SCREEN_TITLE;
let best = readBest();

function announce(msg) { statusEl.textContent = msg; }

function awardFeat(id, label) {
  if (!state.featsEarned.has(id)) {
    state.featsEarned.add(id);
    state.floaters.push({ x: state.player.x, y: state.player.y - 54, text: '⭐ ' + label, color: '#ffd54f', life: 1.6 });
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
}

function setBanner(text) { state.banner = text; state.bannerT = 3; }

function startGame() {
  const diff = state.difficulty;
  state = freshState(createRandom(seed));
  state.difficulty = diff;
  screen = SCREEN_PLAY;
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
    state.structures.push({ kind: craft.id, x: bx, y: by });
    p.stats.built++;
    state.floaters.push({ x: bx, y: by - 34, text: craft.name + ' ✓', color: '#66bb6a', life: 1.2 });
  } else if (craft.kind === 'tool') {
    p.tools[craft.id] = true;
    state.floaters.push({ x: p.x, y: p.y - 44, text: craft.name + ' ✓', color: '#66bb6a', life: 1.2 });
  } else {
    p.bandages++;
    state.floaters.push({ x: p.x, y: p.y - 44, text: 'Perban +1', color: '#66bb6a', life: 1.2 });
  }
  checkFeats();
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
      state.wolves = spawnWolvesForNight(state, state.rng);
      setBanner(state.storm ? `⛈ MALAM ${state.nightNumber} — BADAI!` : `🌙 MALAM ${state.nightNumber} — Serigala datang!`);
      announce(`Malam ${state.nightNumber}. Serigala datang.`);
    }
  } else {
    state.darkness = state.phaseT > state.nightLen - 5 ? 1 - (state.phaseT - (state.nightLen - 5)) / 5 : 1;
    if (state.phaseT >= state.nightLen) {
      state.phase = 'day'; state.phaseT = 0; state.dayNumber++;
      state.nightsSurvived = state.nightNumber;
      state.wolves = [];
      state.storm = false;
      checkFeats();
      if (state.nightsSurvived >= VICTORY_NIGHT && !state.endless) { endGame(true); return; }
      setBanner(`☀ HARI ${state.dayNumber} — Kamu selamat!`);
      announce(`Hari ${state.dayNumber}. Kamu selamat.`);
    }
  }

  // Hunger & health.
  const hungerDrain = state.difficulty.hungerRate * (state.storm ? 1.6 : 1);
  p.hunger = Math.max(0, p.hunger - hungerDrain * dt);
  if (p.hunger <= 0) p.hp -= 2.4 * dt;

  // Panel craft terbuka: dunia berhenti, hanya input craft.
  if (state.craftOpen) {
    for (let i = 0; i < CRAFTS.length; i++) {
      if (input.wasPressed(String(i + 1))) doCraft(i);
    }
    if (input.wasPressed('b') || input.wasPressed('escape') || input.wasPressed('tab')) state.craftOpen = false;
    if (input.takeClick()) {
      const idx = craftClick(state, input.mouse.x, input.mouse.y);
      if (idx >= 0) doCraft(idx);
    }
    return;
  }
  if (input.wasPressed('b') || input.wasPressed('tab')) { state.craftOpen = true; return; }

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
        near.hp--;
        if (near.kind === 'tree') { p.inv.wood += 2; p.stats.woodGathered += 2; state.floaters.push({ x: near.x, y: near.y - 34, text: '+2 Kayu 🪵', color: '#a5d6a7', life: 1.2 }); }
        else if (near.kind === 'berry') { p.inv.berry += 2; state.floaters.push({ x: near.x, y: near.y - 34, text: '+2 Beri 🫐', color: '#ef9a9a', life: 1.2 }); }
        else { p.inv.stone += 2; state.floaters.push({ x: near.x, y: near.y - 34, text: '+2 Batu 🪨', color: '#b0bec5', life: 1.2 }); }
        if (near.hp <= 0) { near.alive = false; near.respawn = 45; p.gatherTarget = null; }
        checkFeats();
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
  }
  if (input.wasPressed('f') && p.bandages > 0 && p.hp < p.maxHp) {
    p.bandages--;
    p.hp = Math.min(p.maxHp, p.hp + 30);
    state.floaters.push({ x: p.x, y: p.y - 44, text: '🩹 +30', color: '#66bb6a', life: 1 });
  }
  stepWolves(state, dt);
  checkFeats();
  if (p.hp <= 0) { p.hp = 0; endGame(false); }
}

function draw() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (screen === SCREEN_TITLE) { drawTitle(ctx, state, best); return; }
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
      for (let i = 0; i < DIFFICULTIES.length; i++) {
        if (input.wasPressed(String(i + 1))) state.difficulty = DIFFICULTIES[i];
      }
      if (input.takeClick()) {
        const r = titleClick(state, input.mouse.x, input.mouse.y);
        if (r === 'start') startGame();
      }
      if (input.wasPressed('enter')) startGame();
    } else if (screen === SCREEN_PLAY) {
      if (input.wasPressed('p') || input.wasPressed('escape')) { if (state.craftOpen) state.craftOpen = false; else screen = SCREEN_PAUSED; }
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
