// Pulau Bertahan — semua angka tuning, resep craft, feat, dan palet warna di satu tempat.
// Dunia logis 2200x1600 (pulau), kamera mengikuti pemain. Canvas logis 960x600.

export const VIEW = { width: 960, height: 600 };
export const WORLD = { width: 2200, height: 1600, cx: 1100, cy: 800, rx: 1020, ry: 720 };
export const STEP = 1 / 60;

export const DAY_SECONDS = 55;
export const NIGHT_SECONDS = 40;
export const VICTORY_NIGHT = 7;

export const DIFFICULTIES = [
  { id: 'santai', name: 'Santai', hungerRate: 0.55, wolfBonus: 0, wolfDamage: 0.7, desc: 'Lapar lambat, serigala lemah' },
  { id: 'normal', name: 'Normal', hungerRate: 0.85, wolfBonus: 1, wolfDamage: 1.0, desc: 'Pengalaman seimbang' },
  { id: 'berat', name: 'Berat', hungerRate: 1.2, wolfBonus: 2, wolfDamage: 1.35, desc: 'Lapar cepat, serigala ganas' },
];

// 8 craft/build — angka di judul entri harus sama dengan daftar ini.
export const CRAFTS = [
  { id: 'campfire', name: 'Api Unggun', cost: { wood: 3, stone: 2 }, kind: 'build', desc: 'Sembuh di dekatnya, usir serigala' },
  { id: 'fence', name: 'Pagar Kayu', cost: { wood: 2 }, kind: 'build', desc: 'Blokir jalan serigala' },
  { id: 'wall', name: 'Dinding Batu', cost: { stone: 3 }, kind: 'build', desc: 'Blokir kuat, tahan lama' },
  { id: 'axe', name: 'Kapak Batu', cost: { wood: 2, stone: 2 }, kind: 'tool', desc: 'Gather 2x lebih cepat' },
  { id: 'spearWood', name: 'Tombak Kayu', cost: { wood: 3 }, kind: 'tool', desc: 'Damage serangan +6' },
  { id: 'spearStone', name: 'Tombak Batu', cost: { wood: 2, stone: 2 }, kind: 'tool', desc: 'Damage +12 (butuh Tombak Kayu)', req: 'spearWood' },
  { id: 'bandage', name: 'Perban', cost: { berry: 2 }, kind: 'item', desc: 'Pakai (F): Health +30' },
  { id: 'lantern', name: 'Lentera', cost: { wood: 2, stone: 1 }, kind: 'tool', desc: 'Cahaya malam lebih luas' },
];

// 8 feats — tampil di layar game over / victory.
export const FEATS = [
  { id: 'firstFire', name: 'Api Pertama', desc: 'Bangun api unggun pertama' },
  { id: 'lumber', name: 'Penebang', desc: 'Kumpulkan 20 kayu' },
  { id: 'hunter', name: 'Pemburu', desc: 'Kalahkan 5 serigala' },
  { id: 'berryEater', name: 'Pemakan Beri', desc: 'Makan 5 beri' },
  { id: 'builder', name: 'Tukang Bangun', desc: 'Bangun 5 bangunan' },
  { id: 'threeNights', name: 'Tahan 3 Malam', desc: 'Bertahan 3 malam' },
  { id: 'alphaKiller', name: 'Pembunuh Alpha', desc: 'Kalahkan serigala Alpha' },
  { id: 'sevenNights', name: 'Tahan 7 Malam', desc: 'Menangkan permainan' },
];

export const WOLF_KINDS = {
  normal: { name: 'Serigala', hp: 30, speed: 95, damage: 8, radius: 16, scale: 1 },
  fast: { name: 'Serigala Cepat', hp: 18, speed: 150, damage: 6, radius: 12, scale: 0.75 },
  alpha: { name: 'Alpha', hp: 110, speed: 105, damage: 16, radius: 24, scale: 1.5 },
};

export const PALETTE = {
  water: '#1d6f8f', waterDeep: '#14536e', waterFoam: 'rgba(220,245,255,0.75)', sand: '#e8d5a3', grass: '#7ec850', grassDark: '#5aa63a',
  tree: '#2e7d32', treeLight: '#43a047', treeDark: '#1b5e20', treeGold: '#7cb342', trunk: '#6d4c2f', stone: '#9e9e9e', stoneDark: '#757575', stoneLight: '#cfd8dc',
  berry: '#e53935', berryDark: '#c62828', flower: '#f48fb1', flowerAlt: '#fff176', player: '#ffca28', playerDark: '#f57f17', fire: '#ff7043', fireCore: '#ffd54f', fireGlow: 'rgba(255,150,60,0.28)',
  night: 'rgba(8,12,40,0.62)', panel: 'rgba(20,26,34,0.92)', panelBorder: '#ffb300',
  text: '#ffffff', muted: '#b0bec5', health: '#ef5350', hunger: '#ffa726', good: '#66bb6a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const BEST_KEY = 'pulau-bertahan.best';
