// Pulau Bertahan — CONFIG terpusat (v7): semua angka tuning, resep craft, feat,
// relic, upgrade, musuh, biome, cuaca, status effect, dan palet warna di satu tempat.
// Jumlah konten harus terbaca dari data ini (judul entri = hitungan di sini).
// Dunia logis 2200x1600 (pulau), kamera mengikuti pemain. Canvas logis 960x600.

export const VIEW = { width: 960, height: 600 };
export const WORLD = { width: 2200, height: 1600, cx: 1100, cy: 800, rx: 1020, ry: 720 };
export const STEP = 1 / 60;

export const DAY_SECONDS = 100;
export const NIGHT_SECONDS = 75;
export const VICTORY_NIGHT = 7;

export const DIFFICULTIES = [
  { id: 'santai', name: 'Santai', hungerRate: 0.3, wolfBonus: 0, wolfDamage: 0.7, desc: 'Lapar lambat, serigala lemah' },
  { id: 'normal', name: 'Normal', hungerRate: 0.46, wolfBonus: 1, wolfDamage: 1.0, desc: 'Pengalaman seimbang' },
  { id: 'berat', name: 'Berat', hungerRate: 0.65, wolfBonus: 2, wolfDamage: 1.35, desc: 'Lapar cepat, serigala ganas' },
];

// 16 craft/build — angka di judul entri harus sama dengan daftar ini.
// Tech tree 3 tier: Kayu (dasar) -> Batu (menengah) -> Besi (atas, dibuka pakai Bintang).
// Resep tier Besi butuh resource Besi (node langka di biome Gunung, v7).
export const CRAFTS = [
  { id: 'campfire', name: 'Api Unggun', cost: { wood: 3, stone: 2 }, kind: 'build', tier: 'Kayu', desc: 'Sembuh di dekatnya, usir serigala' },
  { id: 'fence', name: 'Pagar Kayu', cost: { wood: 2 }, kind: 'build', tier: 'Kayu', desc: 'Blokir jalan serigala' },
  { id: 'wall', name: 'Dinding Batu', cost: { stone: 3 }, kind: 'build', tier: 'Batu', desc: 'Blokir kuat, tahan lama' },
  { id: 'axe', name: 'Kapak Batu', cost: { wood: 2, stone: 2 }, kind: 'tool', tier: 'Batu', desc: 'Gather 2x lebih cepat' },
  { id: 'spearWood', name: 'Tombak Kayu', cost: { wood: 3 }, kind: 'tool', tier: 'Kayu', desc: 'Damage serangan +6' },
  { id: 'spearStone', name: 'Tombak Batu', cost: { wood: 2, stone: 2 }, kind: 'tool', tier: 'Batu', desc: 'Damage +12 (butuh Tombak Kayu)', req: 'spearWood' },
  { id: 'bandage', name: 'Perban', cost: { berry: 2 }, kind: 'item', tier: 'Kayu', desc: 'Pakai (F): Health +30' },
  { id: 'lantern', name: 'Lentera', cost: { wood: 2, stone: 1 }, kind: 'tool', tier: 'Kayu', desc: 'Cahaya malam lebih luas' },
  { id: 'trap', name: 'Jebakan', cost: { wood: 2, stone: 1 }, kind: 'build', tier: 'Kayu', desc: 'Musuh menginjak: 25 dmg + lambat (3x pakai)' },
  { id: 'panci', name: 'Panci Masak', cost: { stone: 3, wood: 1 }, kind: 'tool', tier: 'Batu', desc: 'Masak daging di api (R di dekat api)' },
  { id: 'chest', name: 'Peti Penyimpanan', cost: { wood: 4 }, kind: 'build', tier: 'Kayu', desc: 'Kapasitas tas +10 per peti' },
  { id: 'menara', name: 'Menara Api', cost: { wood: 4, stone: 2 }, kind: 'build', tier: 'Batu', desc: 'Cahaya besar, musuh menjauh' },
  { id: 'armor', name: 'Zirah Kayu', cost: { wood: 4, stone: 2 }, kind: 'tool', tier: 'Kayu', desc: 'Damage diterima -20%', unlockStars: 3 },
  { id: 'spearIron', name: 'Tombak Besi', cost: { wood: 2, iron: 3 }, kind: 'tool', tier: 'Besi', desc: 'Damage +20 (butuh Tombak Batu)', req: 'spearStone', unlockStars: 5 },
  { id: 'swordIron', name: 'Pedang Besi', cost: { wood: 1, iron: 4 }, kind: 'tool', tier: 'Besi', desc: 'Damage 34 (butuh Tombak Besi)', req: 'spearIron', unlockStars: 6 },
  { id: 'armorIron', name: 'Zirah Besi', cost: { iron: 4, stone: 2 }, kind: 'tool', tier: 'Besi', desc: 'Damage diterima -35%', unlockStars: 7 },
];

// 14 feats — tampil di layar game over / victory.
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
  { id: 'bossKiller', name: 'Pembunuh Raja', desc: 'Kalahkan Beruang Raja (boss malam 7)' },
  { id: 'ironMiner', name: 'Penambang Besi', desc: 'Kumpulkan 5 Besi di Gunung' },
];

// 8 jenis musuh: 3 serigala + Kelelawar (terbang, malam 2+) + Beruang (tank, malam 4+)
// + Ular Rawa (racun, malam 3+, dari biome Rawa) + Golem Gunung (tank lambat, malam 5+,
// dari biome Gunung) + Beruang Raja (BOSS malam 7, health bar besar + fase 2).
export const ENEMY_KINDS = {
  normal: { name: 'Serigala', hp: 30, speed: 95, damage: 8, radius: 16, scale: 1 },
  fast: { name: 'Serigala Cepat', hp: 18, speed: 150, damage: 6, radius: 12, scale: 0.75 },
  alpha: { name: 'Alpha', hp: 110, speed: 105, damage: 16, radius: 24, scale: 1.5 },
  bat: { name: 'Kelelawar', hp: 10, speed: 175, damage: 4, radius: 10, scale: 0.7 },
  bear: { name: 'Beruang', hp: 260, speed: 62, damage: 22, radius: 30, scale: 2 },
  ular: { name: 'Ular Rawa', hp: 14, speed: 122, damage: 5, radius: 11, scale: 0.8 },
  golem: { name: 'Golem Gunung', hp: 185, speed: 46, damage: 18, radius: 26, scale: 1.8 },
  boss: { name: 'Beruang Raja', hp: 520, speed: 68, damage: 22, radius: 36, scale: 2.6 }, // rebalance bot v7: 650/24 membuat win rate 0%
};

// 3 biome pulau (v7): Hutan (tengah/barat), Rawa (selatan, banyak beri + Ular),
// Gunung (timur laut, node Besi + Golem). Warna tanah/pohon & minimap mengikuti biome.
export const BIOMES = {
  hutan: { name: 'Hutan', icon: '🌲', ground: 'rgba(46,125,50,0.16)', treeTint: null, desc: 'Hutan lebat, banyak pohon' },
  rawa: { name: 'Rawa', icon: '🌿', ground: 'rgba(0,105,92,0.34)', treeTint: '#00695c', desc: 'Rawa basah, banyak beri, ada Ular' },
  gunung: { name: 'Gunung', icon: '⛰', ground: 'rgba(120,130,120,0.42)', treeTint: '#37474f', desc: 'Dataran tinggi berbatu, ada Besi & Golem' },
};
export const IRON_NODE_COUNT = 10; // node Besi langka, hanya di biome Gunung
export const IRON_RESPAWN = 70; // detik tumbuh kembali node Besi

// 4 status effect pemain (v7): ikon + timer di HUD, efek nyata (DoT / lambat).
export const STATUS_EFFECTS = {
  bleed: { name: 'Berdarah', icon: '🩸', dps: 2, duration: 5, color: '#ef5350' },
  poison: { name: 'Racun', icon: '☠', dps: 1.5, duration: 6, color: '#9ccc65' },
  slow: { name: 'Lambat', icon: '❄', dps: 0, duration: 3, speedMul: 0.6, color: '#4fc3f7' },
  burn: { name: 'Terbakar', icon: '🔥', dps: 3, duration: 3, color: '#ff7043' },
};
export const BLEED_CHANCE_BEAR = 0.35; // peluang Beruang/Boss memberi Berdarah per gigitan

// Tuning Boss Beruang Raja (v7): fase 2 di bawah 50% HP (lebih cepat + semburan api).
export const BOSS_PHASE2_HP = 0.5;
export const BOSS_PHASE2_SPEED_MUL = 1.35;
export const BOSS_FIRE_COOLDOWN = 4.5; // jeda antar semburan api fase 2 (detik)
export const BOSS_FIRE_WINDUP = 0.8; // telegraph semburan api sebelum menyembur
export const BOSS_FIRE_RADIUS = 92; // radius area semburan api
export const BOSS_FIRE_DAMAGE = 18;

// Tawaran pedagang keliling (v7): panel dagang, tukar resource/relic dengan item.
export const TRADER_OFFERS = [
  { id: 'woodBerry', label: '5 Kayu → 2 Beri', give: { wood: 5 }, get: { berry: 2 } },
  { id: 'stoneBandage', label: '3 Batu → 1 Perban', give: { stone: 3 }, get: { bandage: 1 } },
  { id: 'woodCooked', label: '8 Kayu → 1 Daging Matang', give: { wood: 8 }, get: { cooked: 1 } },
  { id: 'berryBandage', label: '6 Beri → 2 Perban', give: { berry: 6 }, get: { bandage: 2 } },
  { id: 'stoneIron', label: '10 Batu → 1 Besi', give: { stone: 10 }, get: { iron: 1 } },
  { id: 'relicStars', label: '1 Relic → 3 Bintang', give: { relic: 1 }, get: { stars: 3 } },
];

// 10 upgrade permanen Workshop — dibeli pakai Bintang, berlaku di semua run berikutnya.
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
  { id: 'regen', name: 'Darah Segar', icon: '💚', desc: 'Regen HP +0.6/detik', max: 2, costs: [2, 3] },
];

// 8 relic — jatuh dari Alpha & Boss yang kalah, maks 3 slot per run.
export const RELICS = [
  { id: 'fang', name: 'Taring Alpha', icon: '🦷', desc: 'Damage +20%' },
  { id: 'feather', name: 'Bulu Cepat', icon: '🪶', desc: 'Kecepatan +10%' },
  { id: 'heart', name: 'Jantung Batu', icon: '🫀', desc: 'Max HP +25' },
  { id: 'eternal', name: 'Lentera Abadi', icon: '🏮', desc: 'Cahaya malam +60%' },
  { id: 'stomach', name: 'Perut Besi', icon: '🍖', desc: 'Lapar -25%' },
  { id: 'legs', name: 'Kaki Rusa', icon: '🦌', desc: 'Gather +25% cepat' },
  { id: 'blood', name: 'Cincin Darah', icon: '🩸', desc: 'Sembuh +2 HP tiap musuh kalah' },
  { id: 'stoneSkin', name: 'Kulit Batu', icon: '🗿', desc: 'Damage diterima -15%' },
];
export const RELIC_SLOTS = 3;

// 6 misi harian — satu misi baru tiap pagi, hadiah +1 Bintang.
// `name` = tujuan konkret, `how` = cara/tombolnya (ditampilkan di panel misi HUD).
export const QUESTS = [
  { id: 'wood', name: 'Kumpulkan {n} Kayu', how: 'Tahan E di dekat pohon untuk menebang', target: 10, stat: 'woodGathered' },
  { id: 'kills', name: 'Kalahkan {n} Musuh', how: 'Serang dengan SPACE saat musuh dekat', target: 3, stat: 'wolvesKilled' },
  { id: 'craft', name: 'Buat {n} Item', how: 'Tekan B, pilih resep, klik/tekan angkanya', target: 2, stat: 'crafted' },
  { id: 'fence', name: 'Bangun {n} Pagar', how: 'Tekan B lalu pilih Pagar Kayu (2 Kayu)', target: 3, stat: 'fencesBuilt' },
  { id: 'berry', name: 'Makan {n} Beri', how: 'Petik beri (E), lalu tekan Q untuk makan', target: 3, stat: 'berriesEaten' },
  { id: 'nodamage', name: 'Lewati malam tanpa kena hit', how: 'Jaga api menyala & hindari musuh (SHIFT)', target: 1, stat: 'nodamage' },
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
export const CAMPFIRE_FUEL_DRAIN = 100 / 275; // fuel/detik: tangki penuh ~275 dtk (sebanding siklus siang+malam yang lebih panjang)
export const MENARA_FUEL_DRAIN = 100 / 330; // menara lebih hemat: ~330 dtk
export const FUEL_PER_WOOD = 30; // 1 kayu menambah fuel sebanyak ini
export const FIRE_LOW_FUEL = 30; // di bawah ini cahaya menyusut & indikator memerah
// Durability alat: jumlah pemakaian sebelum rusak (bisa craft ulang).
export const TOOL_DURABILITY = { axe: 40, spearWood: 30, spearStone: 50, spearIron: 60, swordIron: 70 };
// Waktu tumbuh kembali sumber daya per jenis (detik).
export const RESPAWN_TIMES = { tree: 60, stone: 50, berry: 35, iron: 70 };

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
export const SWORD_IRON_DAMAGE = 34; // Pedang Besi (v7, tier Besi atas)
export const ARMOR_CRAFT_MUL = 0.8; // Zirah Kayu: damage diterima x0.8 (Fase 5)
export const ARMOR_IRON_MUL = 0.65; // Zirah Besi: damage diterima x0.65 (v7)
export const STONE_SKIN_MUL = 0.85; // Relic Kulit Batu: damage diterima x0.85 (v7)
export const BLOOD_RING_HEAL = 2; // Relic Cincin Darah: +HP per musuh kalah (v7)
export const REGEN_PER_LEVEL = 0.6; // Upgrade Darah Segar: regen HP/detik per level (v7)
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
  ular: '#43a047', ularDark: '#2e7d32', golem: '#78909c', golemDark: '#546e7a', golemCore: '#ffb300', iron: '#ff8a65', ironRock: '#455a64', crown: '#ffd54f', rawaWater: 'rgba(0,150,136,0.35)',
  night: 'rgba(8,12,40,0.62)', panel: 'rgba(20,26,34,0.92)', panelBorder: '#ffb300',
  text: '#ffffff', muted: '#b0bec5', health: '#ef5350', hunger: '#ffa726', good: '#66bb6a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const BEST_KEY = 'pulau-bertahan.best';
