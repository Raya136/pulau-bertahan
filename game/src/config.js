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

// 14 craft/build — angka di judul entri harus sama dengan daftar ini.
// Dua resep terakhir terkunci: dibuka permanen pakai Bintang (unlockStars, Fase 5).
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
  { id: 'armor', name: 'Zirah Kayu', cost: { wood: 4, stone: 2 }, kind: 'tool', desc: 'Damage diterima -20%', unlockStars: 3 },
  { id: 'spearIron', name: 'Tombak Besi', cost: { wood: 2, stone: 4 }, kind: 'tool', desc: 'Damage +20 (butuh Tombak Batu)', req: 'spearStone', unlockStars: 5 },
];

// 12 feats — tampil di layar game over / victory.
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
  { id: 'fiveNights', name: 'Tahan 5 Malam', desc: 'Bertahan 5 malam' },
  { id: 'trader', name: 'Teman Pedagang', desc: 'Berdagang dengan pedagang keliling' },
];

// 5 jenis musuh: 3 serigala + Kelelawar (terbang, malam 2+) + Beruang (tank, malam 4+).
export const ENEMY_KINDS = {
  normal: { name: 'Serigala', hp: 30, speed: 95, damage: 8, radius: 16, scale: 1 },
  fast: { name: 'Serigala Cepat', hp: 18, speed: 150, damage: 6, radius: 12, scale: 0.75 },
  alpha: { name: 'Alpha', hp: 110, speed: 105, damage: 16, radius: 24, scale: 1.5 },
  bat: { name: 'Kelelawar', hp: 10, speed: 175, damage: 4, radius: 10, scale: 0.7 },
  bear: { name: 'Beruang', hp: 260, speed: 62, damage: 22, radius: 30, scale: 2 },
};

// 9 upgrade permanen Workshop — dibeli pakai Bintang, berlaku di semua run berikutnya.
export const UPGRADES = [
  { id: 'health', name: 'Jantung Kuat', icon: '❤', desc: 'Max Health +10', max: 3, costs: [1, 2, 3] },
  { id: 'speed', name: 'Kaki Ringan', icon: '👟', desc: 'Kecepatan gerak +5%', max: 3, costs: [1, 2, 3] },
  { id: 'gather', name: 'Tangan Rajin', icon: '🧺', desc: 'Hasil gather +1', max: 2, costs: [2, 3] },
  { id: 'hunger', name: 'Perut Hemat', icon: '🍖', desc: 'Lapar -10%', max: 3, costs: [1, 2, 3] },
  { id: 'startwood', name: 'Bekal Kayu', icon: '🪵', desc: 'Mulai dengan +5 Kayu', max: 2, costs: [1, 2] },
  { id: 'fire', name: 'Api Besar', icon: '🔥', desc: 'Radius api unggun +15%', max: 2, costs: [2, 3] },
  { id: 'armor', name: 'Kulit Tebal', icon: '🛡', desc: 'Damage diterima -10%', max: 2, costs: [2, 3] },
  { id: 'dodge', name: 'Langkah Bayangan', icon: '💨', desc: 'Cooldown dodge -20%', max: 2, costs: [1, 2] },
  { id: 'fuel', name: 'Api Hemat', icon: '🕯', desc: 'Bahan bakar api -25%', max: 2, costs: [1, 2] },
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
export const AUDIO_KEY = 'pulau-bertahan.audio'; // preferensi mute/volume (Fase 1)

// --- Tuning game feel (Fase 1) ---
export const HIT_STOP_SECONDS = 0.05; // jeda singkat saat serangan mengenai musuh
export const SHAKE_PLAYER_HURT = 6; // guncangan layar saat pemain kena hit
export const SHAKE_BIG_DEATH = 11; // guncangan saat Alpha/Beruang kalah
export const PLAYER_KNOCKBACK = 15; // dorongan pemain saat digigit (px)
export const PLAYER_KNOCKBACK_BEAR = 24; // dorongan dari Beruang lebih kuat

// --- Tuning tensi survival (Fase 2) ---
export const FIRE_FUEL_MAX = 100; // kapasitas bahan bakar api
export const CAMPFIRE_FUEL_DRAIN = 100 / 150; // fuel/detik: tangki penuh ~150 dtk
export const MENARA_FUEL_DRAIN = 100 / 180; // menara lebih hemat: ~180 dtk
export const FUEL_PER_WOOD = 30; // 1 kayu menambah fuel sebanyak ini
export const FIRE_LOW_FUEL = 30; // di bawah ini cahaya menyusut & indikator memerah
// Durability alat: jumlah pemakaian sebelum rusak (bisa craft ulang).
export const TOOL_DURABILITY = { axe: 40, spearWood: 30, spearStone: 50, spearIron: 60 };
// Waktu tumbuh kembali sumber daya per jenis (detik).
export const RESPAWN_TIMES = { tree: 60, stone: 50, berry: 35 };

// --- Tuning combat adil (Fase 3) ---
export const BEAR_WINDUP = 0.7; // jeda ancang-ancang Beruang sebelum menyerang (detik)
export const WOLF_WINDUP = 0.3; // tanda singkat serigala sebelum menerjang
export const BAT_WINDUP = 0.25; // tanda singkat kelelawar sebelum menerjang
export const LUNGE_TIME = 0.22; // durasi terjang (detik)
export const LUNGE_SPEED_MUL = 2.6; // kecepatan terjang relatif kecepatan dasar
export const DODGE_TIME = 0.22; // durasi roll menghindar
export const DODGE_IFRAMES = 0.28; // kebal sesaat saat menghindar
export const DODGE_COOLDOWN = 1.2; // jeda antar dodge
export const DODGE_SPEED_MUL = 2.6; // kecepatan dodge relatif kecepatan gerak
export const STRUCTURE_HP = { fence: 60, wall: 150 }; // HP bangunan yang bisa diserang musuh
export const BUILDING_ATTACKER_CHANCE = 0.35; // peluang serigala biasa mengincar bangunan
export const BEAR_FIRST_HP = 180; // Beruang pertama (malam 4) lebih lemah
export const BEAR_FIRST_DAMAGE = 16;
export const BEAR_SPAWN_DELAY = 10; // Beruang muncul 10 dtk setelah malam mulai
export const BEAR_WARN_BEFORE = 5; // peringatan "Beruang datang!" 5 dtk sebelumnya

// --- Tuning inti gameplay (dikonsolidasi Fase 4: balancing cukup ubah di sini) ---
export const PLAYER_BASE_DAMAGE = 8; // damage tangan kosong
export const SPEAR_WOOD_DAMAGE = 14;
export const SPEAR_STONE_DAMAGE = 20;
export const SPEAR_IRON_DAMAGE = 28; // Tombak Besi (Fase 5)
export const ARMOR_CRAFT_MUL = 0.8; // Zirah Kayu: damage diterima x0.8 (Fase 5)
export const ATTACK_COOLDOWN = 0.42; // jeda antar serangan pemain
export const ATTACK_REACH_FIST = 48;
export const ATTACK_REACH_SPEAR = 62;
export const GATHER_SECONDS = 0.85; // waktu gather per hit (sebelum bonus kapak/relic)
export const TRAP_DAMAGE = 25;
export const CAMPFIRE_HEAL_RATE = 2.2; // HP/detik di dekat api menyala
export const STARVATION_DAMAGE = 2.4; // HP/detik saat hunger 0
export const HURT_COOLDOWN = 0.6; // kebal singkat pemain setelah kena hit
export const BITE_COOLDOWN = 0.9; // jeda gigitan musuh
export const BEAR_BITE_COOLDOWN = 1.4; // jeda serangan Beruang setelah strike

// --- Tuning cuaca & event harian (Fase 5) ---
export const RAIN_CHANCE = 0.25; // peluang hujan tiap pergantian fase
export const FOG_CHANCE = 0.2; // peluang kabut tiap malam
export const RAIN_FUEL_MUL = 1.8; // hujan membuat api boros fuel
export const FOG_LIGHT_MUL = 0.6; // kabut memangkas radius cahaya
export const SUPPLY_DROP_CHANCE = 0.35; // peluang supply drop tiap pagi
export const TRADER_CHANCE = 0.3; // peluang pedagang keliling tiap pagi
export const TRADE_COST_WOOD = 5; // dagang: 5 kayu -> 2 beri
export const TRADE_GAIN_BERRY = 2;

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
