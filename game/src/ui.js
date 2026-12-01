// Layar UI di canvas: judul + cara main + pilihan kesulitan, panel craft (12 resep),
// panel Workshop (upgrade permanen pakai Bintang), jeda, game over, victory.
import { CRAFTS, DIFFICULTIES, FEATS, FONT, PALETTE, UPGRADES, VIEW } from './config.js';
import { nextCost, upgradeLevel } from './meta.js';
import { isTouchDevice } from './input.js';
import { roundRect } from './render.js';

// Tombol keyboard untuk 14 resep craft (indeks 0..13).
export const CRAFT_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=', 'z', 'x'];

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_VICTORY = 'victory';

export function costText(cost) {
  const parts = [];
  if (cost.wood) parts.push(`🪵${cost.wood}`);
  if (cost.stone) parts.push(`🪨${cost.stone}`);
  if (cost.berry) parts.push(`🫐${cost.berry}`);
  return parts.join(' ');
}

export function canAfford(player, craft) {
  if (craft.req && !player.tools[craft.req]) return false;
  if (craft.kind === 'tool' && player.tools[craft.id]) return false;
  return (player.inv.wood >= (craft.cost.wood || 0))
    && (player.inv.stone >= (craft.cost.stone || 0))
    && (player.inv.berry >= (craft.cost.berry || 0));
}

export function drawTitle(ctx, state, best) {
  // Latar pulau mini sebagai backdrop judul.
  ctx.fillStyle = '#14536e'; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#e8d5a3';
  ctx.beginPath(); ctx.ellipse(VIEW.width / 2, 330, 420, 210, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7ec850';
  ctx.beginPath(); ctx.ellipse(VIEW.width / 2, 330, 380, 185, 0, 0, Math.PI * 2); ctx.fill();
  ctx.textAlign = 'center';
  ctx.font = `bold 56px ${FONT}`;
  ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 8;
  ctx.strokeText('PULAU BERTAHAN', VIEW.width / 2, 96);
  // Glow hangat di belakang judul supaya lebih menonjol di atas pulau.
  ctx.shadowColor = 'rgba(255,170,40,0.6)'; ctx.shadowBlur = 20;
  ctx.fillStyle = '#ffd54f';
  ctx.fillText('PULAU BERTAHAN', VIEW.width / 2, 96);
  ctx.shadowBlur = 0;
  ctx.font = `bold 17px ${FONT}`; ctx.fillStyle = '#ffffff';
  ctx.fillText('Survive 7 nights — gather, craft & build by day, hold the fire against 5 enemy kinds by night', VIEW.width / 2, 124);
  ctx.font = `15px ${FONT}`;
  ctx.fillText('14 crafts  •  12 feats  •  6 relics  •  9 workshop upgrades  •  5 enemy kinds  •  Daily quests', VIEW.width / 2, 146);
  ctx.fillText('Weather & trader events  •  Dodge & telegraphs  •  Alpha + Bear bosses  •  Storm night 7  •  Endless  •  Touch controls', VIEW.width / 2, 166);
  // Tombol Workshop pojok kanan atas + saldo Bintang.
  ctx.fillStyle = 'rgba(20,26,34,0.92)';
  roundRect(ctx, VIEW.width - 216, 14, 202, 46, 10); ctx.fill();
  ctx.strokeStyle = PALETTE.panelBorder; ctx.lineWidth = 2;
  roundRect(ctx, VIEW.width - 216, 14, 202, 46, 10); ctx.stroke();
  ctx.fillStyle = '#ffd54f'; ctx.font = `bold 16px ${FONT}`;
  ctx.fillText(`🔨 WORKSHOP (T)  ⭐ ${state.meta ? state.meta.stars : 0}`, VIEW.width - 115, 43);
  // Cara main.
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, VIEW.width / 2 - 330, 178, 660, 162, 12); ctx.fill();
  ctx.strokeStyle = PALETTE.panelBorder; ctx.lineWidth = 2;
  roundRect(ctx, VIEW.width / 2 - 330, 178, 660, 162, 12); ctx.stroke();
  ctx.font = `bold 16px ${FONT}`; ctx.fillStyle = '#ffd54f';
  ctx.fillText('CARA MAIN', VIEW.width / 2, 204);
  ctx.font = `14px ${FONT}`; ctx.fillStyle = '#ffffff';
  const lines = [
    '☀ Siang: WASD gerak, tahan E untuk gather. B = craft/bangun, T = Workshop permanen.',
    '🔥 Bangun Api Unggun dulu! Isi ulang kayunya (E di dekat api) supaya tidak padam.',
    '🌙 Malam: serigala, kelelawar & beruang datang! SPACE serang, SHIFT hindar, Q beri, R daging, F perban.',
    '🎯 Selesaikan misi harian & kalahkan Alpha untuk relic. Bintang untuk upgrade Workshop!',
    '🏆 Bertahan 7 malam untuk menang — malam ke-7 ada BADAI + Alpha!',
  ];
  lines.forEach((l, i) => ctx.fillText(l, VIEW.width / 2, 228 + i * 23));
  // Pilihan kesulitan.
  ctx.font = `bold 15px ${FONT}`; ctx.fillStyle = '#ffffff';
  ctx.fillText('TINGKAT KESULITAN (klik atau tombol 1/2/3):', VIEW.width / 2, 374);
  DIFFICULTIES.forEach((d, i) => {
    const x = VIEW.width / 2 - 315 + i * 215, y = 388, w = 200, h = 62;
    const sel = state.difficulty.id === d.id;
    ctx.fillStyle = sel ? '#ffb300' : 'rgba(20,26,34,0.9)';
    roundRect(ctx, x, y, w, h, 10); ctx.fill();
    ctx.strokeStyle = sel ? '#ffffff' : '#607d8b'; ctx.lineWidth = sel ? 3 : 2;
    roundRect(ctx, x, y, w, h, 10); ctx.stroke();
    ctx.fillStyle = sel ? '#263238' : '#ffffff';
    ctx.font = `bold 18px ${FONT}`;
    ctx.fillText(`${i + 1}. ${d.name}`, x + w / 2, y + 26);
    ctx.font = `11px ${FONT}`;
    ctx.fillText(d.desc, x + w / 2, y + 46);
  });
  // Tombol mulai.
  ctx.fillStyle = '#43a047';
  roundRect(ctx, VIEW.width / 2 - 150, 472, 300, 56, 12); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
  roundRect(ctx, VIEW.width / 2 - 150, 472, 300, 56, 12); ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.font = `bold 24px ${FONT}`;
  ctx.fillText('▶  MULAI BERTAHAN', VIEW.width / 2, 509);
  ctx.font = `14px ${FONT}`;
  ctx.fillText(`Rekor terbaik: ${best} malam  •  Tekan ENTER untuk mulai`, VIEW.width / 2, 558);
  // Petunjuk kontrol: HP/tablet dapat petunjuk sentuh, desktop dapat strip kontrol lengkap.
  ctx.font = `bold 13px ${FONT}`; ctx.fillStyle = '#ffe082';
  if (isTouchDevice) {
    ctx.fillText('📱 Di HP: joystick + tombol sentuh (SERANG / AMBIL / CRAFT) muncul otomatis saat bermain', VIEW.width / 2, 582);
  } else {
    ctx.fillText('🎮 WASD Gerak  •  E Gather  •  SPACE Serang  •  SHIFT Hindar  •  Q/R/F Makan & Sembuh  •  B Craft  •  T Workshop  •  M Suara  •  P Jeda', VIEW.width / 2, 582);
  }
}

export function titleClick(state, mx, my) {
  // Mengembalikan 'start' bila tombol mulai diklik; memilih kesulitan bila kartu diklik.
  if (mx >= VIEW.width - 216 && mx <= VIEW.width - 14 && my >= 14 && my <= 60) return 'workshop';
  for (let i = 0; i < DIFFICULTIES.length; i++) {
    const x = VIEW.width / 2 - 315 + i * 215, y = 388, w = 200, h = 62;
    if (mx >= x && mx <= x + w && my >= y && my <= y + h) { state.difficulty = DIFFICULTIES[i]; return 'difficulty'; }
  }
  if (mx >= VIEW.width / 2 - 150 && mx <= VIEW.width / 2 + 150 && my >= 472 && my <= 528) return 'start';
  return null;
}

// Geometri kartu craft: 2 kolom x 7 baris untuk 14 resep.
const CRAFT_CARD = { x0: VIEW.width / 2 - 356, y0: 140, w: 344, h: 40, dx: 368, dy: 46 };
function craftCardXY(i) {
  return { x: CRAFT_CARD.x0 + (i % 2) * CRAFT_CARD.dx, y: CRAFT_CARD.y0 + Math.floor(i / 2) * CRAFT_CARD.dy };
}

export function drawCraftPanel(ctx, state) {
  const p = state.player;
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, VIEW.width / 2 - 380, 70, 760, 460, 14); ctx.fill();
  ctx.strokeStyle = PALETTE.panelBorder; ctx.lineWidth = 3;
  roundRect(ctx, VIEW.width / 2 - 380, 70, 760, 460, 14); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = `bold 25px ${FONT}`; ctx.fillStyle = '#ffd54f';
  ctx.fillText('🔨 CRAFT & BANGUN  (14 resep — tombol 1–0, -, =, Z, X / klik)', VIEW.width / 2, 104);
  ctx.font = `15px ${FONT}`; ctx.fillStyle = '#ffffff';
  ctx.fillText(`🪵 Kayu ${p.inv.wood}   🪨 Batu ${p.inv.stone}   🫐 Beri ${p.inv.berry}   🥩 Daging ${p.inv.meat}   🍳 Matang ${p.inv.cooked}   🩹 Perban ${p.bandages}   ⭐ ${state.meta ? state.meta.stars : 0}`, VIEW.width / 2, 126);
  CRAFTS.forEach((c, i) => {
    const { x, y } = craftCardXY(i);
    const w = CRAFT_CARD.w, h = CRAFT_CARD.h;
    const locked = c.unlockStars && !(state.meta && state.meta.unlockedCrafts && state.meta.unlockedCrafts[c.id]);
    const ok = !locked && canAfford(p, c);
    const owned = c.kind === 'tool' && p.tools[c.id];
    ctx.fillStyle = owned ? '#2e7d32' : locked ? '#263238' : ok ? '#37474f' : '#263238';
    roundRect(ctx, x, y, w, h, 9); ctx.fill();
    ctx.strokeStyle = locked ? '#ffd54f' : ok && !owned ? '#ffd54f' : '#607d8b'; ctx.lineWidth = 2;
    roundRect(ctx, x, y, w, h, 9); ctx.stroke();
    ctx.textAlign = 'left';
    ctx.font = `bold 14px ${FONT}`; ctx.fillStyle = '#ffffff';
    ctx.fillText(`${CRAFT_KEYS[i]}. ${locked ? '🔒 ' : ''}${c.name}${owned ? ' ✓' : ''}`, x + 12, y + 17);
    ctx.textAlign = 'right';
    ctx.font = `bold 12px ${FONT}`; ctx.fillStyle = '#ffd54f';
    ctx.fillText(locked ? `Buka: ${c.unlockStars} ⭐` : costText(c.cost), x + w - 12, y + 17);
    ctx.textAlign = 'left';
    ctx.font = `10.5px ${FONT}`; ctx.fillStyle = '#b0bec5';
    ctx.fillText(locked ? 'Klik untuk membuka permanen pakai Bintang' : c.desc, x + 12, y + 33);
  });
  ctx.textAlign = 'center';
  ctx.font = `14px ${FONT}`; ctx.fillStyle = '#b0bec5';
  ctx.fillText('Bangunan ditaruh di depan karakter. Tekan B / ESC untuk tutup.', VIEW.width / 2, 500);
}

export function craftClick(state, mx, my) {
  for (let i = 0; i < CRAFTS.length; i++) {
    const { x, y } = craftCardXY(i);
    if (mx >= x && mx <= x + CRAFT_CARD.w && my >= y && my <= y + CRAFT_CARD.h) return i;
  }
  return -1;
}

// Geometri kartu Workshop: 3 kolom x 3 baris untuk 9 upgrade.
const WS_CARD = { x0: VIEW.width / 2 - 378, y0: 152, w: 240, h: 88, dx: 252, dy: 96 };
function wsCardXY(i) {
  return { x: WS_CARD.x0 + (i % 3) * WS_CARD.dx, y: WS_CARD.y0 + Math.floor(i / 3) * WS_CARD.dy };
}

export function drawWorkshopPanel(ctx, state) {
  const meta = state.meta;
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, VIEW.width / 2 - 380, 70, 760, 460, 14); ctx.fill();
  ctx.strokeStyle = PALETTE.panelBorder; ctx.lineWidth = 3;
  roundRect(ctx, VIEW.width / 2 - 380, 70, 760, 460, 14); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = `bold 26px ${FONT}`; ctx.fillStyle = '#ffd54f';
  ctx.fillText('🔨 WORKSHOP — Upgrade Permanen', VIEW.width / 2, 106);
  ctx.font = `bold 16px ${FONT}`; ctx.fillStyle = '#ffffff';
  ctx.fillText(`⭐ Bintang: ${meta.stars}   (dapat dari malam terlewati, feat & misi harian)`, VIEW.width / 2, 132);
  UPGRADES.forEach((u, i) => {
    const { x, y } = wsCardXY(i);
    const w = WS_CARD.w, h = WS_CARD.h;
    const lvl = upgradeLevel(meta, u.id);
    const cost = nextCost(meta, u);
    const maxed = cost === null;
    const afford = !maxed && meta.stars >= cost;
    ctx.fillStyle = maxed ? '#2e7d32' : afford ? '#37474f' : '#263238';
    roundRect(ctx, x, y, w, h, 10); ctx.fill();
    ctx.strokeStyle = afford ? '#ffd54f' : '#607d8b'; ctx.lineWidth = 2;
    roundRect(ctx, x, y, w, h, 10); ctx.stroke();
    ctx.textAlign = 'left';
    ctx.font = `bold 14.5px ${FONT}`; ctx.fillStyle = '#ffffff';
    ctx.fillText(`${i + 1}. ${u.icon} ${u.name}`, x + 12, y + 26);
    ctx.font = `11.5px ${FONT}`; ctx.fillStyle = '#b0bec5';
    ctx.fillText(u.desc, x + 12, y + 47);
    // Pip level + harga.
    ctx.font = `13px ${FONT}`; ctx.fillStyle = '#ffd54f';
    const pips = '●'.repeat(lvl) + '○'.repeat(u.max - lvl);
    ctx.fillText(`Lv ${lvl}/${u.max}  ${pips}`, x + 12, y + 71);
    ctx.textAlign = 'right';
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillStyle = maxed ? '#a5d6a7' : afford ? '#ffd54f' : '#78909c';
    ctx.fillText(maxed ? 'MAX ✓' : `⭐ ${cost}`, x + w - 12, y + 71);
  });
  ctx.textAlign = 'center';
  ctx.font = `14px ${FONT}`; ctx.fillStyle = '#b0bec5';
  ctx.fillText('Tombol 1–9 / klik untuk beli. Upgrade berlaku langsung & permanen. T / ESC tutup.', VIEW.width / 2, 500);
}

export function workshopClick(mx, my) {
  for (let i = 0; i < UPGRADES.length; i++) {
    const { x, y } = wsCardXY(i);
    if (mx >= x && mx <= x + WS_CARD.w && my >= y && my <= y + WS_CARD.h) return i;
  }
  return -1;
}

// --- Panel debug (Fase 4): tombol backtick atau ?debug=1 ---
export const DEBUG_BUTTONS = [
  { id: 'spawnWolf', label: '🐺 +Serigala' },
  { id: 'spawnBat', label: '🦇 +Kelelawar' },
  { id: 'spawnAlpha', label: '👑 +Alpha' },
  { id: 'spawnBear', label: '🐻 +Beruang' },
  { id: 'skipNight', label: '🌙 Ke Malam' },
  { id: 'skipDay', label: '☀ Ke Siang' },
  { id: 'resources', label: '🎒 +Resource' },
  { id: 'godmode', label: '🛡 Godmode' },
  { id: 'hitboxes', label: '⭕ Hitbox' },
];
const DBG = { x: VIEW.width - 316, y: 228, w: 300, h: 196, bw: 94, bh: 38, gap: 6 };
function debugBtnXY(i) {
  return {
    x: DBG.x + 8 + (i % 3) * (DBG.bw + DBG.gap),
    y: DBG.y + 52 + Math.floor(i / 3) * (DBG.bh + DBG.gap),
  };
}

export function drawDebugPanel(ctx, state) {
  const dbg = state.debug;
  ctx.fillStyle = 'rgba(10,14,20,0.92)';
  roundRect(ctx, DBG.x, DBG.y, DBG.w, DBG.h, 10); ctx.fill();
  ctx.strokeStyle = '#4fc3f7'; ctx.lineWidth = 2;
  roundRect(ctx, DBG.x, DBG.y, DBG.w, DBG.h, 10); ctx.stroke();
  ctx.textAlign = 'left';
  ctx.font = `bold 14px ${FONT}`; ctx.fillStyle = '#4fc3f7';
  ctx.fillText('🐛 DEBUG  (` untuk tutup)', DBG.x + 12, DBG.y + 22);
  ctx.font = `12px ${FONT}`; ctx.fillStyle = '#b0bec5';
  ctx.fillText(`FPS ${Math.round(dbg.fps || 0)}  •  Musuh ${state.wolves.length}  •  Partikel ${state.particles.length}`, DBG.x + 12, DBG.y + 40);
  DEBUG_BUTTONS.forEach((b, i) => {
    const { x, y } = debugBtnXY(i);
    const active = (b.id === 'godmode' && dbg.godmode) || (b.id === 'hitboxes' && dbg.hitboxes);
    ctx.fillStyle = active ? '#0277bd' : '#263238';
    roundRect(ctx, x, y, DBG.bw, DBG.bh, 7); ctx.fill();
    ctx.strokeStyle = active ? '#4fc3f7' : '#546e7a'; ctx.lineWidth = 1.5;
    roundRect(ctx, x, y, DBG.bw, DBG.bh, 7); ctx.stroke();
    ctx.font = `bold 10.5px ${FONT}`; ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center';
    ctx.fillText(`${i + 1}. ${b.label}`, x + DBG.bw / 2, y + 23);
  });
  ctx.textAlign = 'left';
  ctx.font = `10px ${FONT}`; ctx.fillStyle = '#78909c';
  ctx.fillText('Klik tombol atau tekan angka 1–9.', DBG.x + 12, DBG.y + DBG.h - 10);
}

export function debugClick(mx, my) {
  for (let i = 0; i < DEBUG_BUTTONS.length; i++) {
    const { x, y } = debugBtnXY(i);
    if (mx >= x && mx <= x + DBG.bw && my >= y && my <= y + DBG.bh) return DEBUG_BUTTONS[i].id;
  }
  return null;
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.font = `bold 44px ${FONT}`; ctx.fillStyle = '#ffffff';
  ctx.fillText('⏸ JEDA', VIEW.width / 2, 280);
  ctx.font = `18px ${FONT}`;
  ctx.fillText('Tekan P atau ENTER untuk lanjut', VIEW.width / 2, 320);
}

export function drawEndScreen(ctx, state, best, victory) {
  ctx.fillStyle = victory ? 'rgba(27,94,32,0.88)' : 'rgba(40,10,10,0.88)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.font = `bold 48px ${FONT}`;
  ctx.fillStyle = victory ? '#ffd54f' : '#ef9a9a';
  ctx.fillText(victory ? '🏆 KAMU BERTAHAN 7 MALAM!' : '💀 GAME OVER', VIEW.width / 2, 110);
  ctx.font = `bold 22px ${FONT}`; ctx.fillStyle = '#ffffff';
  ctx.fillText(`Bertahan: ${state.nightsSurvived} malam  •  Rekor: ${best} malam  •  Kesulitan: ${state.difficulty.name}`, VIEW.width / 2, 152);
  const p = state.player;
  ctx.font = `16px ${FONT}`;
  ctx.fillText(`🪵 Kayu terkumpul ${p.stats.woodGathered}   🐺 Musuh dikalahkan ${p.stats.wolvesKilled}   🔨 Bangunan ${p.stats.built}`, VIEW.width / 2, 184);
  ctx.font = `bold 16px ${FONT}`; ctx.fillStyle = '#ffd54f';
  ctx.fillText(`⭐ Bintang didapat run ini: ${state.starsEarned || 0}   •   Total Bintang: ${state.meta ? state.meta.stars : 0} (T = Workshop)`, VIEW.width / 2, 208);
  // Telemetri lokal (Fase 4): penyebab akhir run + jumlah run tercatat.
  const tele = state.meta ? state.meta.telemetry : null;
  if (tele && tele.lastCause) {
    ctx.font = `14px ${FONT}`; ctx.fillStyle = '#ffab91';
    ctx.fillText(victory ? `🏆 ${tele.lastCause}  •  Run ke-${tele.runs}` : `☠ Penyebab: ${tele.lastCause} (malam ${tele.lastNight})  •  Run ke-${tele.runs}`, VIEW.width / 2, 232);
  }
  // Feats (12: 3 kolom x 4 baris).
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, VIEW.width / 2 - 360, 244, 720, 218, 12); ctx.fill();
  ctx.strokeStyle = PALETTE.panelBorder; ctx.lineWidth = 2;
  roundRect(ctx, VIEW.width / 2 - 360, 244, 720, 218, 12); ctx.stroke();
  ctx.font = `bold 19px ${FONT}`; ctx.fillStyle = '#ffd54f';
  ctx.fillText(`⭐ FEATS (${state.featsEarned.size}/${FEATS.length})`, VIEW.width / 2, 272);
  FEATS.forEach((f, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const x = VIEW.width / 2 - 340 + col * 238, y = 298 + row * 40;
    const got = state.featsEarned.has(f.id);
    ctx.textAlign = 'left';
    ctx.font = `13.5px ${FONT}`; ctx.fillStyle = got ? '#a5d6a7' : '#78909c';
    ctx.fillText(`${got ? '✅' : '⬜'} ${f.name}`, x, y);
    ctx.font = `10px ${FONT}`; ctx.fillStyle = '#90a4ae';
    ctx.fillText(f.desc, x, y + 14);
  });
  ctx.textAlign = 'center';
  if (victory) {
    ctx.fillStyle = '#43a047';
    roundRect(ctx, VIEW.width / 2 - 320, 468, 300, 54, 12); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
    roundRect(ctx, VIEW.width / 2 - 320, 468, 300, 54, 12); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.font = `bold 20px ${FONT}`;
    ctx.fillText('♾ LANJUT ENDLESS (E)', VIEW.width / 2 - 170, 503);
    ctx.fillStyle = '#37474f';
    roundRect(ctx, VIEW.width / 2 + 20, 468, 300, 54, 12); ctx.fill();
    ctx.strokeStyle = '#ffffff';
    roundRect(ctx, VIEW.width / 2 + 20, 468, 300, 54, 12); ctx.stroke();
    ctx.fillText('↻ MAIN LAGI (ENTER)', VIEW.width / 2 + 170, 503);
  } else {
    ctx.fillStyle = '#43a047';
    roundRect(ctx, VIEW.width / 2 - 160, 468, 320, 54, 12); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
    roundRect(ctx, VIEW.width / 2 - 160, 468, 320, 54, 12); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.font = `bold 21px ${FONT}`;
    ctx.fillText('↻ COBA LAGI (ENTER)', VIEW.width / 2, 503);
  }
}

export function endClick(mx, my, victory) {
  if (victory) {
    if (mx >= VIEW.width / 2 - 320 && mx <= VIEW.width / 2 - 20 && my >= 468 && my <= 522) return 'endless';
    if (mx >= VIEW.width / 2 + 20 && mx <= VIEW.width / 2 + 320 && my >= 468 && my <= 522) return 'restart';
  } else if (mx >= VIEW.width / 2 - 160 && mx <= VIEW.width / 2 + 160 && my >= 468 && my <= 522) return 'restart';
  return null;
}
