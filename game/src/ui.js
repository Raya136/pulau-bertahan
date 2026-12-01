// Layar UI di canvas: judul + cara main + pilihan kesulitan, panel craft (12 resep),
// panel Workshop (upgrade permanen pakai Bintang), jeda, game over, victory.
import { CRAFTS, DIFFICULTIES, FEATS, FONT, PALETTE, UPGRADES, VIEW } from './config.js';
import { nextCost, upgradeLevel } from './meta.js';
import { roundRect } from './render.js';

// Tombol keyboard untuk 12 resep craft (indeks 0..11).
export const CRAFT_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '='];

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
  ctx.fillStyle = '#ffd54f';
  ctx.fillText('PULAU BERTAHAN', VIEW.width / 2, 96);
  ctx.font = `bold 17px ${FONT}`; ctx.fillStyle = '#ffffff';
  ctx.fillText('Survive 7 nights — gather, craft & build by day, hold the fire against 5 enemy kinds by night', VIEW.width / 2, 126);
  ctx.font = `15px ${FONT}`;
  ctx.fillText('12 crafts  •  10 feats  •  6 relics  •  6 workshop upgrades  •  Daily quests  •  Alpha + Bear bosses  •  Storm night 7  •  Endless', VIEW.width / 2, 150);
  // Tombol Workshop pojok kanan atas + saldo Bintang.
  ctx.fillStyle = 'rgba(20,26,34,0.92)';
  roundRect(ctx, VIEW.width - 216, 14, 202, 46, 10); ctx.fill();
  ctx.strokeStyle = PALETTE.panelBorder; ctx.lineWidth = 2;
  roundRect(ctx, VIEW.width - 216, 14, 202, 46, 10); ctx.stroke();
  ctx.fillStyle = '#ffd54f'; ctx.font = `bold 16px ${FONT}`;
  ctx.fillText(`🔨 WORKSHOP (T)  ⭐ ${state.meta ? state.meta.stars : 0}`, VIEW.width - 115, 43);
  // Cara main.
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, VIEW.width / 2 - 330, 172, 660, 168, 12); ctx.fill();
  ctx.strokeStyle = PALETTE.panelBorder; ctx.lineWidth = 2;
  roundRect(ctx, VIEW.width / 2 - 330, 172, 660, 168, 12); ctx.stroke();
  ctx.font = `bold 16px ${FONT}`; ctx.fillStyle = '#ffd54f';
  ctx.fillText('CARA MAIN', VIEW.width / 2, 198);
  ctx.font = `14px ${FONT}`; ctx.fillStyle = '#ffffff';
  const lines = [
    '☀ Siang: WASD gerak, tahan E untuk gather. B = craft/bangun, T = Workshop permanen.',
    '🔥 Bangun Api Unggun dulu! Api menyembuhkanmu dan mengusir serigala biasa.',
    '🌙 Malam: serigala, kelelawar & beruang datang! SPACE serang, Q beri, R daging, F perban.',
    '🎯 Selesaikan misi harian & kalahkan Alpha untuk relic. Bintang untuk upgrade Workshop!',
    '🏆 Bertahan 7 malam untuk menang — malam ke-7 ada BADAI + Alpha!',
  ];
  lines.forEach((l, i) => ctx.fillText(l, VIEW.width / 2, 222 + i * 24));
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

// Geometri kartu craft: 2 kolom x 6 baris untuk 12 resep.
const CRAFT_CARD = { x0: VIEW.width / 2 - 356, y0: 144, w: 344, h: 48, dx: 368, dy: 54 };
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
  ctx.fillText('🔨 CRAFT & BANGUN  (12 resep — tombol 1–0, -, = / klik)', VIEW.width / 2, 104);
  ctx.font = `15px ${FONT}`; ctx.fillStyle = '#ffffff';
  ctx.fillText(`🪵 Kayu ${p.inv.wood}   🪨 Batu ${p.inv.stone}   🫐 Beri ${p.inv.berry}   🥩 Daging ${p.inv.meat}   🍳 Matang ${p.inv.cooked}   🩹 Perban ${p.bandages}`, VIEW.width / 2, 128);
  CRAFTS.forEach((c, i) => {
    const { x, y } = craftCardXY(i);
    const w = CRAFT_CARD.w, h = CRAFT_CARD.h;
    const ok = canAfford(p, c);
    const owned = c.kind === 'tool' && p.tools[c.id];
    ctx.fillStyle = owned ? '#2e7d32' : ok ? '#37474f' : '#263238';
    roundRect(ctx, x, y, w, h, 9); ctx.fill();
    ctx.strokeStyle = ok && !owned ? '#ffd54f' : '#607d8b'; ctx.lineWidth = 2;
    roundRect(ctx, x, y, w, h, 9); ctx.stroke();
    ctx.textAlign = 'left';
    ctx.font = `bold 15px ${FONT}`; ctx.fillStyle = '#ffffff';
    ctx.fillText(`${CRAFT_KEYS[i]}. ${c.name}${owned ? ' ✓' : ''}`, x + 12, y + 20);
    ctx.textAlign = 'right';
    ctx.font = `bold 13px ${FONT}`; ctx.fillStyle = '#ffd54f';
    ctx.fillText(costText(c.cost), x + w - 12, y + 20);
    ctx.textAlign = 'left';
    ctx.font = `11px ${FONT}`; ctx.fillStyle = '#b0bec5';
    ctx.fillText(c.desc, x + 12, y + 39);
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

// Geometri kartu Workshop: 2 kolom x 3 baris untuk 6 upgrade.
const WS_CARD = { x0: VIEW.width / 2 - 356, y0: 152, w: 344, h: 88, dx: 368, dy: 96 };
function wsCardXY(i) {
  return { x: WS_CARD.x0 + (i % 2) * WS_CARD.dx, y: WS_CARD.y0 + Math.floor(i / 2) * WS_CARD.dy };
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
    ctx.font = `bold 17px ${FONT}`; ctx.fillStyle = '#ffffff';
    ctx.fillText(`${i + 1}. ${u.icon} ${u.name}`, x + 14, y + 27);
    ctx.font = `13px ${FONT}`; ctx.fillStyle = '#b0bec5';
    ctx.fillText(u.desc, x + 14, y + 49);
    // Pip level + harga.
    ctx.font = `15px ${FONT}`; ctx.fillStyle = '#ffd54f';
    const pips = '●'.repeat(lvl) + '○'.repeat(u.max - lvl);
    ctx.fillText(`Lv ${lvl}/${u.max}  ${pips}`, x + 14, y + 73);
    ctx.textAlign = 'right';
    ctx.font = `bold 16px ${FONT}`;
    ctx.fillStyle = maxed ? '#a5d6a7' : afford ? '#ffd54f' : '#78909c';
    ctx.fillText(maxed ? 'MAX ✓' : `⭐ ${cost}`, x + w - 14, y + 73);
  });
  ctx.textAlign = 'center';
  ctx.font = `14px ${FONT}`; ctx.fillStyle = '#b0bec5';
  ctx.fillText('Tombol 1–6 / klik untuk beli. Upgrade berlaku langsung & permanen. T / ESC tutup.', VIEW.width / 2, 500);
}

export function workshopClick(mx, my) {
  for (let i = 0; i < UPGRADES.length; i++) {
    const { x, y } = wsCardXY(i);
    if (mx >= x && mx <= x + WS_CARD.w && my >= y && my <= y + WS_CARD.h) return i;
  }
  return -1;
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
  // Feats (10: 2 kolom x 5 baris).
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, VIEW.width / 2 - 360, 222, 720, 232, 12); ctx.fill();
  ctx.strokeStyle = PALETTE.panelBorder; ctx.lineWidth = 2;
  roundRect(ctx, VIEW.width / 2 - 360, 222, 720, 232, 12); ctx.stroke();
  ctx.font = `bold 19px ${FONT}`; ctx.fillStyle = '#ffd54f';
  ctx.fillText(`⭐ FEATS (${state.featsEarned.size}/${FEATS.length})`, VIEW.width / 2, 250);
  FEATS.forEach((f, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = VIEW.width / 2 - 340 + col * 350, y = 274 + row * 36;
    const got = state.featsEarned.has(f.id);
    ctx.textAlign = 'left';
    ctx.font = `15px ${FONT}`; ctx.fillStyle = got ? '#a5d6a7' : '#78909c';
    ctx.fillText(`${got ? '✅' : '⬜'} ${f.name}`, x, y);
    ctx.font = `11px ${FONT}`; ctx.fillStyle = '#90a4ae';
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
