// Layar UI di canvas: judul + cara main + pilihan kesulitan, panel craft (16 resep,
// tech tree Kayu/Batu/Besi), panel Workshop (10 upgrade permanen pakai Bintang),
// panel pedagang keliling (TraderSystem), jeda, game over, victory.
import { CRAFTS, DIFFICULTIES, FEATS, FONT, PALETTE, RELICS, TRADER_OFFERS, UPGRADES, VIEW } from './config.js';
import { nextCost, upgradeLevel } from './meta.js';
import { isTouchDevice } from './input.js';
import { roundRect } from './render.js';

// Tombol keyboard untuk 16 resep craft (indeks 0..15).
export const CRAFT_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=', 'z', 'x', 'c', 'v'];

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
  if (cost.iron) parts.push(`⛏${cost.iron}`);
  return parts.join(' ');
}

// Bagian biaya per resource dengan status cukup/kurang (tooltip bahan kurang, v7).
export function costParts(player, cost) {
  const defs = [
    { key: 'wood', icon: '🪵' }, { key: 'stone', icon: '🪨' },
    { key: 'berry', icon: '🫐' }, { key: 'iron', icon: '⛏' },
  ];
  return defs.filter((d) => cost[d.key]).map((d) => ({
    text: `${d.icon}${cost[d.key]}`,
    ok: (player.inv[d.key] || 0) >= cost[d.key],
  }));
}

export function canAfford(player, craft) {
  if (craft.req && !player.tools[craft.req]) return false;
  if (craft.kind === 'tool' && player.tools[craft.id]) return false;
  return (player.inv.wood >= (craft.cost.wood || 0))
    && (player.inv.stone >= (craft.cost.stone || 0))
    && (player.inv.berry >= (craft.cost.berry || 0))
    && ((player.inv.iron || 0) >= (craft.cost.iron || 0));
}

// Palet kalem khusus layar judul (v7g, permintaan ray): hijau sage redup + krem +
// satu aksen emas hangat lembut. Sengaja lokal di sini supaya warna gameplay tidak berubah.
const TITLE_COLORS = {
  bg: '#2e4038', // latar hijau hutan redup
  sand: '#dcc9a0', // pasir lembut
  grass: '#74a35e', // rumput sage
  title: '#f0dcab', // judul krem-emas hangat (tanpa glow keras)
  cream: '#f3ead8', // teks utama krem
  creamMuted: '#d8cdb4', // teks sekunder krem redup
  accent: '#c9a959', // aksen emas hangat (border/terpilih)
  accentSoft: '#e8cf8a', // emas lembut untuk teks aksen
  panel: 'rgba(28,38,34,0.92)', // panel hijau gelap redup
  panelBorder: '#8a7f5c', // border panel cokelat-emas redup
  btnIdle: 'rgba(28,38,34,0.9)',
  btnIdleBorder: '#6b7a6e',
  btnSel: '#c9a959',
  btnSelText: '#2e2a1e',
  start: '#4e7a52', // tombol mulai hijau sage
};

export function drawTitle(ctx, state, best) {
  // Latar pulau mini sebagai backdrop judul.
  ctx.fillStyle = TITLE_COLORS.bg; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = TITLE_COLORS.sand;
  ctx.beginPath(); ctx.ellipse(VIEW.width / 2, 352, 420, 210, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = TITLE_COLORS.grass;
  ctx.beginPath(); ctx.ellipse(VIEW.width / 2, 352, 380, 185, 0, 0, Math.PI * 2); ctx.fill();
  ctx.textAlign = 'center';
  // Komposisi vertikal (v7j, permintaan ray): blok judul dinaikkan, lalu tombol
  // mulai + kesulitan + rekor dipusatkan di bawahnya (~236–434) — seimbang di seluruh layar.
  // v7m (permintaan ray): judul+subtitle dinaikkan jauh (y 58/84) dan oval pulau
  // digeser turun (pusat 330→352, tepi atas pasir di tengah layar y≈142) supaya ada
  // jarak jelas antara subtitle dan pita pasir; judul sejajar di tengah antara tombol
  // Tutorial & Workshop.
  ctx.font = `bold 54px ${FONT}`;
  ctx.strokeStyle = 'rgba(30,42,36,0.45)'; ctx.lineWidth = 5;
  ctx.strokeText('PULAU BERTAHAN', VIEW.width / 2, 58);
  ctx.fillStyle = TITLE_COLORS.title;
  ctx.fillText('PULAU BERTAHAN', VIEW.width / 2, 58);
  // Subtitle tunggal (v7h, permintaan ray): blok judul disederhanakan, tanpa baris info fitur.
  ctx.font = `bold 20px ${FONT}`; ctx.fillStyle = TITLE_COLORS.cream;
  ctx.strokeStyle = 'rgba(30,42,36,0.55)'; ctx.lineWidth = 3;
  ctx.strokeText('SURVIVE 7 NIGHT', VIEW.width / 2, 84);
  ctx.fillText('SURVIVE 7 NIGHT', VIEW.width / 2, 84);
  // Tombol Tutorial pojok kiri atas (v7e): panduan langkah sebelum bermain.
  ctx.fillStyle = TITLE_COLORS.panel;
  roundRect(ctx, 14, 14, 190, 46, 10); ctx.fill();
  ctx.strokeStyle = TITLE_COLORS.accent; ctx.lineWidth = 2;
  roundRect(ctx, 14, 14, 190, 46, 10); ctx.stroke();
  ctx.fillStyle = TITLE_COLORS.cream; ctx.font = `bold 16px ${FONT}`;
  ctx.fillText('📖 TUTORIAL (H)', 109, 43);
  // Tombol Workshop pojok kanan atas + saldo Bintang.
  ctx.fillStyle = TITLE_COLORS.panel;
  roundRect(ctx, VIEW.width - 216, 14, 202, 46, 10); ctx.fill();
  ctx.strokeStyle = TITLE_COLORS.accent; ctx.lineWidth = 2;
  roundRect(ctx, VIEW.width - 216, 14, 202, 46, 10); ctx.stroke();
  ctx.fillStyle = TITLE_COLORS.accentSoft; ctx.font = `bold 16px ${FONT}`;
  ctx.fillText(`🔨 WORKSHOP (T)  ⭐ ${state.meta ? state.meta.stars : 0}`, VIEW.width - 115, 43);
  // Panel "CARA MAIN" dihapus dari layar judul (v7g, permintaan ray): cara bermain
  // sekarang tercakup panel Tutorial. Tombol mulai naik mengisi ruang bekas panel,
  // di atas pilihan kesulitan.
  // Tombol mulai (naik setelah blok judul disederhanakan, v7h).
  ctx.fillStyle = TITLE_COLORS.start;
  roundRect(ctx, VIEW.width / 2 - 150, 236, 300, 56, 12); ctx.fill();
  ctx.strokeStyle = TITLE_COLORS.cream; ctx.lineWidth = 3;
  roundRect(ctx, VIEW.width / 2 - 150, 236, 300, 56, 12); ctx.stroke();
  ctx.fillStyle = TITLE_COLORS.cream; ctx.font = `bold 24px ${FONT}`;
  ctx.fillText('▶  MULAI BERTAHAN', VIEW.width / 2, 273);
  // Pilihan kesulitan.
  ctx.font = `bold 15px ${FONT}`; ctx.fillStyle = TITLE_COLORS.cream;
  ctx.fillText('TINGKAT KESULITAN', VIEW.width / 2, 328);
  DIFFICULTIES.forEach((d, i) => {
    const x = VIEW.width / 2 - 315 + i * 215, y = 342, w = 200, h = 60;
    const sel = state.difficulty.id === d.id;
    ctx.fillStyle = sel ? TITLE_COLORS.btnSel : TITLE_COLORS.btnIdle;
    roundRect(ctx, x, y, w, h, 10); ctx.fill();
    ctx.strokeStyle = sel ? TITLE_COLORS.cream : TITLE_COLORS.btnIdleBorder; ctx.lineWidth = sel ? 3 : 2;
    roundRect(ctx, x, y, w, h, 10); ctx.stroke();
    ctx.fillStyle = sel ? TITLE_COLORS.btnSelText : TITLE_COLORS.cream;
    ctx.font = `bold 18px ${FONT}`;
    ctx.fillText(`${i + 1}. ${d.name}`, x + w / 2, y + 26);
    ctx.font = `11px ${FONT}`;
    ctx.fillText(d.desc, x + w / 2, y + 46);
  });
  ctx.font = `14px ${FONT}`; ctx.fillStyle = TITLE_COLORS.cream;
  ctx.strokeStyle = 'rgba(30,42,36,0.55)'; ctx.lineWidth = 3;
  ctx.strokeText(`Rekor terbaik: ${best} malam  •  Tekan ENTER untuk mulai`, VIEW.width / 2, 434);
  ctx.fillText(`Rekor terbaik: ${best} malam  •  Tekan ENTER untuk mulai`, VIEW.width / 2, 434);
  // Petunjuk sentuh hanya di HP/tablet; strip kontrol desktop di layar judul dihapus (v7f, permintaan ray).
  if (isTouchDevice) {
    ctx.font = `bold 13px ${FONT}`; ctx.fillStyle = TITLE_COLORS.accentSoft;
    ctx.fillText('📱 Di HP: joystick + tombol sentuh muncul otomatis saat bermain', VIEW.width / 2, 462);
  }
}

export function titleClick(state, mx, my) {
  // Mengembalikan 'start' bila tombol mulai diklik; memilih kesulitan bila kartu diklik.
  if (mx >= 14 && mx <= 204 && my >= 14 && my <= 60) return 'tutorial';
  if (mx >= VIEW.width - 216 && mx <= VIEW.width - 14 && my >= 14 && my <= 60) return 'workshop';
  for (let i = 0; i < DIFFICULTIES.length; i++) {
    const x = VIEW.width / 2 - 315 + i * 215, y = 342, w = 200, h = 60;
    if (mx >= x && mx <= x + w && my >= y && my <= y + h) { state.difficulty = DIFFICULTIES[i]; return 'difficulty'; }
  }
  if (mx >= VIEW.width / 2 - 150 && mx <= VIEW.width / 2 + 150 && my >= 236 && my <= 292) return 'start';
  return null;
}

// --- Panel Tutorial (v7e): 8 langkah inti sebelum bermain, Bahasa Indonesia ---
const TUTORIAL_STEPS = [
  'Gerak pakai WASD. Tahan E di dekat pohon/batu/semak untuk gather Kayu, Batu & Beri.',
  'Tekan B untuk craft — buat Api Unggun dulu (3 Kayu + 2 Batu).',
  'Isi kayu ke api unggun (tekan E di dekat api) supaya tidak padam di malam hari.',
  'Makan Beri (Q) atau Daging (R) agar tidak lapar; Perban (F) untuk sembuh.',
  'Malam hari musuh datang: SPACE untuk serang, SHIFT untuk hindar (dodge).',
  'Jelajahi 3 biome: Gunung ⛰ punya Besi, Rawa banyak Beri, Hutan seimbang.',
  'Tekan T untuk Workshop: upgrade permanen pakai Bintang ⭐ (dari misi & malam).',
  'Bertahan 7 malam untuk menang — malam ke-7 ada Boss BERUANG RAJA + badai!',
];

export function drawTutorialPanel(ctx) {
  ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const px = VIEW.width / 2 - 340, py = 78, pw = 680, ph = 444;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, px, py, pw, ph, 14); ctx.fill();
  ctx.strokeStyle = '#81d4fa'; ctx.lineWidth = 3;
  roundRect(ctx, px, py, pw, ph, 14); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = `bold 26px ${FONT}`; ctx.fillStyle = '#b3e5fc';
  ctx.fillText('📖 TUTORIAL — Cara Bertahan', VIEW.width / 2, py + 40);
  ctx.font = `13px ${FONT}`; ctx.fillStyle = '#b0bec5';
  ctx.fillText('Ikuti 8 langkah ini. Di dalam game juga ada petunjuk langkah pertama di atas layar.', VIEW.width / 2, py + 62);
  TUTORIAL_STEPS.forEach((s, i) => {
    const y = py + 92 + i * 40;
    // Nomor langkah dalam lingkaran.
    ctx.fillStyle = '#ffb300';
    ctx.beginPath(); ctx.arc(px + 36, y - 6, 13, 0, Math.PI * 2); ctx.fill();
    ctx.font = `bold 14px ${FONT}`; ctx.fillStyle = '#263238'; ctx.textAlign = 'center';
    ctx.fillText(`${i + 1}`, px + 36, y - 1);
    ctx.font = `14.5px ${FONT}`; ctx.fillStyle = '#ffffff'; ctx.textAlign = 'left';
    ctx.fillText(s, px + 62, y);
  });
  ctx.textAlign = 'center';
  ctx.font = `14px ${FONT}`; ctx.fillStyle = '#b0bec5';
  ctx.fillText('Klik di mana saja / tekan ESC atau H untuk tutup.', VIEW.width / 2, py + ph - 18);
}

// Geometri kartu craft: 2 kolom x 8 baris untuk 16 resep (tech tree Kayu/Batu/Besi).
const CRAFT_CARD = { x0: VIEW.width / 2 - 356, y0: 134, w: 344, h: 36, dx: 368, dy: 41 };
function craftCardXY(i) {
  return { x: CRAFT_CARD.x0 + (i % 2) * CRAFT_CARD.dx, y: CRAFT_CARD.y0 + Math.floor(i / 2) * CRAFT_CARD.dy };
}
const TIER_COLORS = { Kayu: '#a1887f', Batu: '#90a4ae', Besi: '#ff8a65' };

export function drawCraftPanel(ctx, state) {
  const p = state.player;
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, VIEW.width / 2 - 380, 62, 760, 476, 14); ctx.fill();
  ctx.strokeStyle = PALETTE.panelBorder; ctx.lineWidth = 3;
  roundRect(ctx, VIEW.width / 2 - 380, 62, 760, 476, 14); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = `bold 24px ${FONT}`; ctx.fillStyle = '#ffd54f';
  ctx.fillText('🔨 CRAFT & BANGUN  (16 resep — tech tree Kayu → Batu → Besi)', VIEW.width / 2, 96);
  ctx.font = `15px ${FONT}`; ctx.fillStyle = '#ffffff';
  ctx.fillText(`🪵 Kayu ${p.inv.wood}   🪨 Batu ${p.inv.stone}   🫐 Beri ${p.inv.berry}   ⛏ Besi ${p.inv.iron || 0}   🥩 Daging ${p.inv.meat}   🍳 Matang ${p.inv.cooked}   🩹 Perban ${p.bandages}   ⭐ ${state.meta ? state.meta.stars : 0}`, VIEW.width / 2, 120);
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
    // Badge tier tech tree (Kayu/Batu/Besi) di kiri kartu.
    ctx.fillStyle = TIER_COLORS[c.tier] || '#90a4ae';
    roundRect(ctx, x + 6, y + 5, 40, 12, 5); ctx.fill();
    ctx.font = `bold 8.5px ${FONT}`; ctx.fillStyle = '#102027'; ctx.textAlign = 'center';
    ctx.fillText((c.tier || '').toUpperCase(), x + 26, y + 14.5);
    ctx.textAlign = 'left';
    ctx.font = `bold 13.5px ${FONT}`; ctx.fillStyle = '#ffffff';
    ctx.fillText(`${CRAFT_KEYS[i]}. ${locked ? '🔒 ' : ''}${c.name}${owned ? ' ✓' : ''}`, x + 52, y + 16);
    // Biaya per resource: hijau = cukup, merah = kurang (tooltip bahan kurang).
    ctx.textAlign = 'right';
    ctx.font = `bold 12px ${FONT}`;
    if (locked) {
      ctx.fillStyle = '#ffd54f';
      ctx.fillText(`Buka: ${c.unlockStars} ⭐`, x + w - 12, y + 16);
    } else {
      const parts = costParts(p, c.cost);
      let cx = x + w - 12;
      for (let pi = parts.length - 1; pi >= 0; pi--) {
        ctx.fillStyle = parts[pi].ok ? '#a5d6a7' : '#ef5350';
        ctx.fillText(parts[pi].text, cx, y + 16);
        cx -= ctx.measureText(parts[pi].text).width + 8;
      }
    }
    ctx.textAlign = 'left';
    ctx.font = `10px ${FONT}`; ctx.fillStyle = '#b0bec5';
    ctx.fillText(locked ? 'Klik untuk membuka permanen pakai Bintang' : c.desc, x + 52, y + 30);
  });
  ctx.textAlign = 'center';
  ctx.font = `14px ${FONT}`; ctx.fillStyle = '#b0bec5';
  ctx.fillText('Bangunan ditaruh di depan karakter. Besi ditambang di biome Gunung ⛰. Tekan B / ESC untuk tutup.', VIEW.width / 2, 516);
}

export function craftClick(state, mx, my) {
  for (let i = 0; i < CRAFTS.length; i++) {
    const { x, y } = craftCardXY(i);
    if (mx >= x && mx <= x + CRAFT_CARD.w && my >= y && my <= y + CRAFT_CARD.h) return i;
  }
  return -1;
}

// Geometri kartu Workshop: 3 kolom x 4 baris untuk 10 upgrade.
const WS_CARD = { x0: VIEW.width / 2 - 378, y0: 148, w: 240, h: 70, dx: 252, dy: 76 };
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
    ctx.font = `bold 14px ${FONT}`; ctx.fillStyle = '#ffffff';
    ctx.fillText(`${i + 1}. ${u.icon} ${u.name}`, x + 12, y + 22);
    ctx.font = `11px ${FONT}`; ctx.fillStyle = '#b0bec5';
    ctx.fillText(u.desc, x + 12, y + 40);
    // Pip level + harga.
    ctx.font = `12.5px ${FONT}`; ctx.fillStyle = '#ffd54f';
    const pips = '●'.repeat(lvl) + '○'.repeat(u.max - lvl);
    ctx.fillText(`Lv ${lvl}/${u.max}  ${pips}`, x + 12, y + 60);
    ctx.textAlign = 'right';
    ctx.font = `bold 14px ${FONT}`;
    ctx.fillStyle = maxed ? '#a5d6a7' : afford ? '#ffd54f' : '#78909c';
    ctx.fillText(maxed ? 'MAX ✓' : `⭐ ${cost}`, x + w - 12, y + 60);
  });
  ctx.textAlign = 'center';
  ctx.font = `14px ${FONT}`; ctx.fillStyle = '#b0bec5';
  ctx.fillText('Tombol 1–0 / klik untuk beli. Upgrade berlaku langsung & permanen. T / ESC tutup.', VIEW.width / 2, 500);
}

export function workshopClick(mx, my) {
  for (let i = 0; i < UPGRADES.length; i++) {
    const { x, y } = wsCardXY(i);
    if (mx >= x && mx <= x + WS_CARD.w && my >= y && my <= y + WS_CARD.h) return i;
  }
  return -1;
}

// --- Panel pedagang keliling (v7, TraderSystem): daftar tawaran terbaca jelas ---
const TR_CARD = { x0: VIEW.width / 2 - 320, y0: 168, w: 640, h: 46, dy: 54 };
function traderCardXY(i) {
  return { x: TR_CARD.x0, y: TR_CARD.y0 + i * TR_CARD.dy };
}
function offerAffordable(player, offer) {
  if (offer.give.relic && player.relics.length === 0) return false;
  for (const k of ['wood', 'stone', 'berry', 'iron']) {
    if ((offer.give[k] || 0) > (player.inv[k] || 0)) return false;
  }
  return true;
}
export function drawTraderPanel(ctx, state) {
  const p = state.player;
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, VIEW.width / 2 - 360, 80, 720, 440, 14); ctx.fill();
  ctx.strokeStyle = '#ce93d8'; ctx.lineWidth = 3;
  roundRect(ctx, VIEW.width / 2 - 360, 80, 720, 440, 14); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = `bold 26px ${FONT}`; ctx.fillStyle = '#e1bee7';
  ctx.fillText('🧑‍🌾 PEDAGANG KELILING', VIEW.width / 2, 118);
  ctx.font = `15px ${FONT}`; ctx.fillStyle = '#ffffff';
  ctx.fillText(`🪵 ${p.inv.wood}   🪨 ${p.inv.stone}   🫐 ${p.inv.berry}   ⛏ ${p.inv.iron || 0}   🩹 ${p.bandages}   ⭐ ${state.meta ? state.meta.stars : 0}   Relic: ${p.relics.length}/3`, VIEW.width / 2, 144);
  TRADER_OFFERS.forEach((o, i) => {
    const { x, y } = traderCardXY(i);
    const ok = offerAffordable(p, o);
    ctx.fillStyle = ok ? '#37474f' : '#263238';
    roundRect(ctx, x, y, TR_CARD.w, TR_CARD.h, 9); ctx.fill();
    ctx.strokeStyle = ok ? '#ce93d8' : '#607d8b'; ctx.lineWidth = 2;
    roundRect(ctx, x, y, TR_CARD.w, TR_CARD.h, 9); ctx.stroke();
    ctx.textAlign = 'left';
    ctx.font = `bold 17px ${FONT}`; ctx.fillStyle = '#ffffff';
    let label = o.label;
    if (o.give.relic) {
      const first = RELICS.find((r) => r.id === p.relics[0]);
      label = first ? `Jual ${first.icon} ${first.name} → 3 Bintang` : 'Jual 1 Relic → 3 Bintang (tidak punya relic)';
    }
    ctx.fillText(`${i + 1}. ${label}`, x + 18, y + 29);
    ctx.textAlign = 'right';
    ctx.font = `bold 14px ${FONT}`;
    ctx.fillStyle = ok ? '#a5d6a7' : '#ef5350';
    ctx.fillText(ok ? 'TUKAR ✓' : 'BAHAN KURANG', x + TR_CARD.w - 18, y + 29);
  });
  ctx.textAlign = 'center';
  ctx.font = `14px ${FONT}`; ctx.fillStyle = '#b0bec5';
  ctx.fillText('Tombol 1–6 / klik untuk tukar. E / ESC tutup.', VIEW.width / 2, 500);
}
export function traderClick(mx, my) {
  for (let i = 0; i < TRADER_OFFERS.length; i++) {
    const { x, y } = traderCardXY(i);
    if (mx >= x && mx <= x + TR_CARD.w && my >= y && my <= y + TR_CARD.h) return i;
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
  const cx = VIEW.width / 2;
  ctx.textAlign = 'center';
  ctx.font = `bold 46px ${FONT}`;
  ctx.fillStyle = victory ? '#ffd54f' : '#ef9a9a';
  ctx.fillText(victory ? '🏆 KAMU BERTAHAN 7 MALAM!' : '💀 GAME OVER', cx, 100);
  ctx.font = `bold 20px ${FONT}`; ctx.fillStyle = '#ffffff';
  ctx.fillText(`Bertahan: ${state.nightsSurvived} malam  •  Rekor: ${best} malam  •  Kesulitan: ${state.difficulty.name}`, cx, 134);
  const p = state.player;
  const tele = state.meta ? state.meta.telemetry : null;
  // Panel statistik rapi: dua kolom label:nilai sejajar + baris penuh untuk relic & penyebab.
  const statPairs = [
    [`🪵 Kayu terkumpul`, `${p.stats.woodGathered}`, `⭐ Bintang run ini`, `${state.starsEarned || 0}`],
    [`🐺 Musuh dikalahkan`, `${p.stats.wolvesKilled}`, `⭐ Total Bintang`, `${state.meta ? state.meta.stars : 0}`],
    [`🔨 Bangunan dibuat`, `${p.stats.built}`, `🔁 Run ke`, tele ? `${tele.runs}` : `-`],
  ];
  const extraLines = [];
  if (p.relics && p.relics.length > 0) {
    const names = p.relics.map((id) => { const r = RELICS.find((x) => x.id === id); return r ? `${r.icon} ${r.name}` : id; }).join(', ');
    extraLines.push({ text: `✨ Relic terkumpul: ${names}`, color: '#ffe082' });
  }
  if (tele && tele.lastCause) {
    extraLines.push({ text: victory ? `🏆 ${tele.lastCause}` : `☠ Penyebab: ${tele.lastCause} (malam ${tele.lastNight})`, color: '#ffab91' });
  }
  const panelX = cx - 340, panelW = 680, panelY = 146;
  const rowH = 22, panelH = 14 + statPairs.length * rowH + extraLines.length * rowH + 6;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, panelX, panelY, panelW, panelH, 12); ctx.fill();
  ctx.strokeStyle = PALETTE.panelBorder; ctx.lineWidth = 2;
  roundRect(ctx, panelX, panelY, panelW, panelH, 12); ctx.stroke();
  statPairs.forEach(([l1, v1, l2, v2], i) => {
    const y = panelY + 28 + i * rowH;
    ctx.font = `15px ${FONT}`; ctx.fillStyle = '#cfd8dc'; ctx.textAlign = 'left';
    ctx.fillText(l1, panelX + 20, y);
    ctx.fillText(l2, cx + 20, y);
    ctx.font = `bold 15px ${FONT}`; ctx.fillStyle = '#ffffff'; ctx.textAlign = 'right';
    ctx.fillText(v1, cx - 20, y);
    ctx.fillText(v2, panelX + panelW - 20, y);
  });
  extraLines.forEach((line, i) => {
    const y = panelY + 28 + statPairs.length * rowH + i * rowH;
    ctx.font = `13.5px ${FONT}`; ctx.fillStyle = line.color; ctx.textAlign = 'left';
    ctx.fillText(line.text, panelX + 20, y);
  });
  ctx.font = `11px ${FONT}`; ctx.fillStyle = '#90a4ae'; ctx.textAlign = 'right';
  ctx.fillText('(T = Workshop)', panelX + panelW - 20, panelY + panelH - 8);
  // Feats (14: 3 kolom x 5 baris) — panel mengikuti tinggi panel statistik.
  const featsY = panelY + panelH + 8, featsH = 462 - featsY;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, cx - 360, featsY, 720, featsH, 12); ctx.fill();
  ctx.strokeStyle = PALETTE.panelBorder; ctx.lineWidth = 2;
  roundRect(ctx, cx - 360, featsY, 720, featsH, 12); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = `bold 18px ${FONT}`; ctx.fillStyle = '#ffd54f';
  ctx.fillText(`⭐ FEATS (${state.featsEarned.size}/${FEATS.length})`, cx, featsY + 24);
  FEATS.forEach((f, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const x = cx - 340 + col * 238, y = featsY + 42 + row * 25;
    const got = state.featsEarned.has(f.id);
    ctx.textAlign = 'left';
    ctx.font = `12.5px ${FONT}`; ctx.fillStyle = got ? '#a5d6a7' : '#78909c';
    ctx.fillText(`${got ? '✅' : '⬜'} ${f.name}`, x, y);
    ctx.font = `9px ${FONT}`; ctx.fillStyle = '#90a4ae';
    ctx.fillText(f.desc, x, y + 11);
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
