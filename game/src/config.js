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

// 12 craft/build — angka di judul entri harus sama dengan daftar ini.
export const CRAFTS = [
  { id: 'campfire', name: 'Api Unggun', cost: { wood: 3, stone: 2 }, kind: 'build', desc: 'Sembuh di dekatnya, usir serigala' },
  { id: 'fence', name: 'Pagar Kayu', cost: { wood: 2 }, kind: 'build', desc: 'Blokir jalan serigala' },
  { id: 'wall', name: 'Dinding Batu', cost: { stone: 3 }, kind: 'build', desc: 'Blokir kuat, tahan lama' },
  { id: 'axe', name: 'Kapak Batu', cost: { wood: 2, stone: 2 }, kind: 'tool', desc: 'Gather 2x lebih cepat' },
  { id: 'spearWood', name: 'Tombak Kayu', cost: { wood: 3 }, kind: 'tool', desc: 'Damage serangan +6' },
  { id: 'spearStone', name: 'Tombak Batu', cost: { wood: 2, stone: 2 }, kind: 'tool', desc: 'Damage +12 (butuh Tombak Kayu)', req: 'spearWood' },
  { id: 'bandage', name: 'Perban', cost: { berry: 2 }, kind: 'item', desc: 'Pakai (F): Health +30' },
  { id: 'lantern', name: 'Lentera', cost: { wood: 2, stone: 1 }, kind: 'tool', desc: 'Cahaya malam lebih luas' },
  { id: 'trap', name: 'Jebakan', cost: { wood: 2, stone: 1 }, kind: 'build', desc: 'Musuh menginjak: 25 dmg + lambat (3x pakai)' },
  { id: 'panci', name: 'Panci Masak', cost: { stone: 3, wood: 1 }, kind: 'tool', desc: 'Masak daging di api (R di dekat api)' },
  { id: 'chest', name: 'Peti Penyimpanan', cost: { wood: 4 }, kind: 'build', desc: 'Kapasitas tas +10 per peti' },
  { id: 'menara', name: 'Menara Api', cost: { wood: 4, stone: 2 }, kind: 'build', desc: 'Cahaya besar, musuh menjauh' },
];

// 10 feats — tampil di layar game over / victory.
export const FEATS = [
  { id: 'firstFire', name: 'Api Pertama', desc: 'Bangun api unggun pertama' },
  { id: 'lumber', name: 'Penebang', desc: 'Kumpulkan 20 kayu' },
  { id: 'hunter', name: 'Pemburu', desc: 'Kalahkan 5 musuh' },
  { id: 'berryEater', name: 'Pemakan Beri', desc: 'Makan 5 beri' },
  { id: 'builder', name: 'Tukang Bangun', desc: 'Bangun 5 bangunan' },
  { id: 'threeNights', name: 'Tahan 3 Malam', desc: 'Bertahan 3 malam' },
  { id: 'alphaKiller', name: 'Pembunuh Alpha', desc: 'Kalahkan serigala Alpha' },
  { id: 'sevenNights', name: 'Tahan 7 Malam', desc: 'Menangkan permainan' },
  { id: 'bearKiller', name: 'Pemburu Beruang', desc: 'Kalahkan 1 Beruang' },
  { id: 'relicCollector', name: 'Kolektor Relic', desc: 'Kumpulkan 3 relic' },
];

// 5 jenis musuh: 3 serigala + Kelelawar (terbang, malam 2+) + Beruang (tank, malam 4+).
export const ENEMY_KINDS = {
  normal: { name: 'Serigala', hp: 30, speed: 95, damage: 8, radius: 16, scale: 1 },
  fast: { name: 'Serigala Cepat', hp: 18, speed: 150, damage: 6, radius: 12, scale: 0.75 },
  alpha: { name: 'Alpha', hp: 110, speed: 105, damage: 16, radius: 24, scale: 1.5 },
  bat: { name: 'Kelelawar', hp: 10, speed: 175, damage: 4, radius: 10, scale: 0.7 },
  bear: { name: 'Beruang', hp: 260, speed: 62, damage: 22, radius: 30, scale: 2 },
};

// 6 upgrade permanen Workshop — dibeli pakai Bintang, berlaku di semua run berikutnya.
export const UPGRADES = [
  { id: 'health', name: 'Jantung Kuat', icon: '❤', desc: 'Max Health +10', max: 3, costs: [1, 2, 3] },
  { id: 'speed', name: 'Kaki Ringan', icon: '👟', desc: 'Kecepatan gerak +5%', max: 3, costs: [1, 2, 3] },
  { id: 'gather', name: 'Tangan Rajin', icon: '🧺', desc: 'Hasil gather +1', max: 2, costs: [2, 3] },
  { id: 'hunger', name: 'Perut Hemat', icon: '🍖', desc: 'Lapar -10%', max: 3, costs: [1, 2, 3] },
  { id: 'startwood', name: 'Bekal Kayu', icon: '🪵', desc: 'Mulai dengan +5 Kayu', max: 2, costs: [1, 2] },
  { id: 'fire', name: 'Api Besar', icon: '🔥', desc: 'Radius api unggun +15%', max: 2, costs: [2, 3] },
];

// 6 relic — jatuh dari Alpha yang kalah, maks 3 slot per run.
export const RELICS = [
  { id: 'fang', name: 'Taring Alpha', icon: '🦷', desc: 'Damage +20%' },
  { id: 'feather', name: 'Bulu Cepat', icon: '🪶', desc: 'Kecepatan +10%' },
  { id: 'heart', name: 'Jantung Batu', icon: '🫀', desc: 'Max HP +25' },
  { id: 'eternal', name: 'Lentera Abadi', icon: '🏮', desc: 'Cahaya malam +60%' },
  { id: 'stomach', name: 'Perut Besi', icon: '🍖', desc: 'Lapar -25%' },
  { id: 'legs', name: 'Kaki Rusa', icon: '🦌', desc: 'Gather +25% cepat' },
];
export const RELIC_SLOTS = 3;

// 6 misi harian — satu misi baru tiap pagi, hadiah +1 Bintang.
export const QUESTS = [
  { id: 'wood', name: 'Kumpulkan {n} Kayu', target: 10, stat: 'woodGathered' },
  { id: 'kills', name: 'Kalahkan {n} Musuh', target: 3, stat: 'wolvesKilled' },
  { id: 'craft', name: 'Craft/Bangun {n} Item', target: 2, stat: 'crafted' },
  { id: 'fence', name: 'Bangun {n} Pagar', target: 3, stat: 'fencesBuilt' },
  { id: 'berry', name: 'Makan {n} Beri', target: 3, stat: 'berriesEaten' },
  { id: 'nodamage', name: 'Lewati malam tanpa kena damage', target: 1, stat: 'nodamage' },
];

export const BASE_CAPACITY = 40; // kapasitas tas (total item), +10 per Peti
export const META_KEY = 'pulau-bertahan.meta';

export const PALETTE = {
  water: '#1d6f8f', waterDeep: '#14536e', waterFoam: 'rgba(220,245,255,0.75)', sand: '#e8d5a3', grass: '#7ec850', grassDark: '#5aa63a',
  tree: '#2e7d32', treeLight: '#43a047', treeDark: '#1b5e20', treeGold: '#7cb342', trunk: '#6d4c2f', stone: '#9e9e9e', stoneDark: '#757575', stoneLight: '#cfd8dc',
  berry: '#e53935', berryDark: '#c62828', flower: '#f48fb1', flowerAlt: '#fff176', player: '#ffca28', playerDark: '#f57f17', fire: '#ff7043', fireCore: '#ffd54f', fireGlow: 'rgba(255,150,60,0.28)',
  bat: '#5e35b1', batWing: '#311b92', bear: '#6d4c41', bearDark: '#4e342e', bearSnout: '#a1887f', relic: '#ffd54f', dusk: '255,110,40', firefly: '#fff59d',
  night: 'rgba(8,12,40,0.62)', panel: 'rgba(20,26,34,0.92)', panelBorder: '#ffb300',
  text: '#ffffff', muted: '#b0bec5', health: '#ef5350', hunger: '#ffa726', good: '#66bb6a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const BEST_KEY = 'pulau-bertahan.best';
