# Catatan Pengembangan Pulau Bertahan — Fase 1–5

Catatan per fase: apa yang berubah, file yang disentuh, cara mengetes.
Baseline bot playtest (sebelum fase apa pun): rata-rata bertahan **2,67 malam** (3 run, seed 1000/1077/1154).

## Fase 1 — Game feel + audio ✅

**Yang berubah:**
- Screen shake saat pemain kena hit (6) dan saat Alpha/Beruang kalah (11), meluruh otomatis.
- Hit-stop ±50ms saat serangan pemain mengenai musuh (simulasi dibekukan sesaat di frame loop).
- Knockback pemain saat digigit (15px, Beruang 24px) + flash merah di tepi layar + flash putih karakter (sudah ada).
- Partikel: debu saat gather, percikan saat hit, bara naik dari api unggun/menara, ledakan saat musuh kalah, hijau saat sembuh/craft.
- Audio prosedural Web Audio (tanpa file): SFX gather/hit/swing/hurt/craft/star/quest/eat/heal/pickup/enemyDie/bigDie/bearWarn/dodge/fireOut/break/night/day/gameover/victory/trade + ambience pad siang (kicau burung) vs malam (drone rendah + jangkrik). Mulai setelah gestur pertama.
- Mute: tombol **M** (desktop), tombol SUARA (HP), volume **[ ]** — tersimpan di localStorage `pulau-bertahan.audio`.

**File disentuh:** `audio.js` (baru), `fx.js` (baru), `config.js` (AUDIO_KEY + tuning shake/hit-stop/knockback), `main.js` (state particles/shake/hitStop/hurtFlash, wiring SFX, hit-stop di frame loop, mute/volume, unlock audio), `entities.js` (shake/flash/knockback/SFX/partikel di gigitan & kematian & serangan), `render.js` (gambar partikel, indikator 🔊/🔇, bar kontrol + "M Suara"), `touch.js` (tombol SUARA).

**Cara mengetes:** `node smoke.mjs` (18 tes alur dasar) + `node fase1.mjs` (9 tes: partikel gather, hit-stop, shake, knockback, mute/volume persist) di `/tmp/pwtest` — semua PASS, nol error konsol.

## Fase 2 — Tensi survival ✅

**Yang berubah:**
- **Fuel api**: Api Unggun (tangki ~150 dtk) & Menara Api (~180 dtk) mengonsumsi fuel; cahaya/heal/usir-serigala menyusut mengikuti sisa fuel; padam di 0 (abu + asap + label PADAM). Isi ulang: tekan **E** di dekat api (1 kayu = +30 fuel). Indikator bar fuel di atas api (hijau→kuning→merah).
- **Durability**: Kapak 40× pakai, Tombak Kayu 30×, Tombak Batu 50×; rusak → hilang + bisa craft ulang. Bar durability kecil di panel inventory.
- **Respawn per jenis**: pohon 60 dtk, batu 50 dtk, beri 35 dtk (sebelumnya semua 45 dtk).

**File disentuh:** `config.js` (FIRE_FUEL_*, TOOL_DURABILITY, RESPAWN_TIMES), `entities.js` (fireFuel/fireLit/fireFuelFactor/wearTool, heal & usir-serigala hanya api menyala, tombak aus), `main.js` (fuel drain + notifikasi padam, isi ulang E, kapak aus, respawn per jenis, masak hanya di api menyala), `render.js` (nyala/cahaya mengikuti fuel, bar fuel, bar durability, panel inventory lebih tinggi).

**Cara mengetes:** `node fase2.mjs` (10 tes) + `node smoke.mjs` (18 tes) — semua PASS. Bot diperbarui untuk isi ulang fuel; **baseline pra-rebalance (5 run): rata-rata 4,00 malam** (2, 5, 2, 7-menang, 4).

## Fase 3 — Combat yang adil ✅

**Yang berubah:**
- **Telegraph**: Beruang ancang-ancang 0,7 dtk dengan lingkaran area merah sebelum menyerang; serigala/kelelawar tanda ❗ 0,3/0,25 dtk sebelum menerjang (lunge). Pukulan pemain membatalkan ancang-ancang serigala/kelelawar.
- **Dodge/roll**: **Shift/Ctrl** (tombol HINDAR di HP), i-frame 0,28 dtk, cooldown 1,2 dtk, indikator di HUD + jejak bayangan.
- **Perilaku musuh**: 35% serigala biasa mengincar pagar/dinding (HP pagar 60, dinding 150, bisa hancur); kelelawar menyerang dari samping (target bergeser tegak lurus); serigala kabur dari api (sudah ada, kini mengikuti fuel).
- **Rebalance malam 4**: Beruang tidak lagi spawn di awal malam — peringatan "⚠ Beruang datang!" + geraman 5 dtk sebelumnya, spawn di detik ke-10; Beruang pertama lebih lemah (180 HP / 16 dmg, dari 260/22); kurva kelelawar diperhalus (malam 3: 1, malam 4: 2).

**File disentuh:** `config.js` (konstanta windup/lunge/dodge/struktur/Beruang), `entities.js` (mesin keadaan chase→windup→lunge→recover, bitePlayer dengan i-frame, pengincar bangunan, spawnBear tertunda, dodge di stepPlayer, interupsi windup), `main.js` (jadwal Beruang + peringatan, pemicu dodge, HP struktur saat craft), `render.js` (lingkaran telegraph + ❗, bar HP bangunan, jejak dodge, indikator dodge HUD, bar kontrol + SHIFT/HINDAR), `touch.js` (tombol HINDAR), `ui.js` (teks cara main).

**Cara mengetes:** `node fase3.mjs` (14 tes) + `node smoke.mjs` (18 tes) — semua PASS. **Bot playtest: pra-rebalance 4,00 malam → pasca-rebalance 6,00 malam** (5 run; bot kini memakai dodge). Catatan: bot bereaksi sempurna, jadi angka manusia akan lebih rendah; dinding kesulitan malam 4 sudah hilang.

## Fase 4 — Tooling & stabilitas ✅

**Yang berubah:**
- **Save berversi (v2)** di `meta.js`: `{version, stars, upgrades, featStars, settings, records, telemetry}` sebagai singleton (`getMeta()`), migrasi otomatis dari format lama (bintang/upgrade/feat utuh, setting audio dari kunci lama, rekor dari `BEST_KEY` lama), kunci lama tetap disinkronkan.
- **Panel debug**: tombol **backtick** atau `?debug=1` — spawn serigala/kelelawar/Alpha/Beruang, lompat ke malam/siang, +resource, godmode, tampilkan hitbox, FPS + jumlah musuh/partikel. Klik tombol atau angka 1–9.
- **Konsolidasi config**: damage pemain/tombak, cooldown & jangkauan serangan, waktu gather, damage jebakan, heal api, damage kelaparan, cooldown gigitan kini konstanta di `config.js`.
- **Telemetri lokal**: tiap run berakhir dicatat (jumlah run, malam tercapai, penyebab: dimangsa musuh X / kelaparan / menang, kesulitan) dan ditampilkan di layar Game Over/Victory.

**File disentuh:** `meta.js` (ditulis ulang: v2 + migrasi + singleton), `audio.js` (settings dari meta), `main.js` (getMeta, rekor dari records, telemetri di endGame + guard anti-ganda, panel debug: aksi/FPS/toggle, konstanta gather/kelaparan), `entities.js` (konstanta combat, `spawnEnemy` untuk debug), `config.js` (konstanta inti gameplay), `ui.js` (panel debug + baris telemetri), `render.js` (gambar hitbox debug).

**Cara mengetes:** `node fase4.mjs` (15 tes: migrasi save lama, panel debug klik/angka/godmode/skip, telemetri Beruang, `?debug=1`) + `node smoke.mjs` (18 tes) — semua PASS, nol error konsol.

## Fase 5 — Konten ekstra ✅

**Yang berubah:**
- **3 upgrade Workshop baru** (total 9): 🛡 Kulit Tebal (-10% damage diterima/lvl), 💨 Langkah Bayangan (-20% cooldown dodge/lvl), 🕯 Api Hemat (-25% konsumsi fuel/lvl). Panel Workshop jadi 3×3 (tombol 1–9).
- **2 resep craft baru terkunci** (total 14): Zirah Kayu (buka 3⭐, damage diterima -20%) dan Tombak Besi (buka 5⭐, butuh Tombak Batu, damage 28, durability 60). Klik pertama membuka permanen pakai Bintang; tersimpan di save (`unlockedCrafts`). Panel craft 2×7 (tombol 1–0, -, =, Z, X).
- **Cuaca acak**: 🌧 Hujan 25% (fuel api terkuras 1,8×, render hujan ringan) dan 🌫 Kabut malam 20% (radius cahaya ×0,6, gumpalan kabut). Indikator cuaca di HUD.
- **Event harian** (diundi tiap pagi): 📦 Supply drop 35% (peti +4 Kayu +3 Batu +2 Beri, tampil di minimap) dan 🧑‍🌾 Pedagang keliling 30% (E untuk tukar 5 Kayu → 2 Beri, pulang saat malam).
- **2 feat baru** (total 12): Tahan 5 Malam dan Teman Pedagang.

**File disentuh:** `config.js` (2 craft + 3 upgrade + 2 feat + konstanta cuaca/event), `meta.js` (`unlockedCrafts` di save v2 + migrasi), `entities.js` (stat turunan armor/dodge/fuel, damage Tombak Besi, zirah di bitePlayer), `main.js` (buka resep pakai Bintang, undian cuaca + event harian, fuel × hujan × Api Hemat, cooldown dodge × Langkah Bayangan, interaksi pedagang, isi supply drop, feat baru), `render.js` (hujan/kabut, peti supply, pedagang, indikator cuaca, HUD zirah/Tombak Besi, marker minimap), `ui.js` (panel craft 14 resep + status terkunci, Workshop 3×3, feats 3×4, baris fitur judul), `shots.js` (staging field baru + telegraph Beruang tampil).

**Cara mengetes:** `node fase5.mjs` (12 tes: unlock resep, zirah mengurangi damage, upgrade Kulit Tebal, fuel hujan, supply drop, dagang + feat, Tombak Besi, kabut) + `node smoke.mjs` (18 tes) + semua tes fase 1–4 — semua PASS, nol error konsol. Bot final 3 run: rata-rata 5,67 malam (2 dari 3 menang 7 malam).

## Verifikasi akhir (semua fase)

- Semua tes Playwright hijau: smoke 18/18, fase1 9/9, fase2 10/10, fase3 14/14, fase4 15/15, fase5 12/12. Cek akhir murni keyboard tanpa hook tes: nol error.
- Bot playtest: baseline awal 2,67 malam → pra-rebalance 4,00 → pasca-rebalance 6,00 → final 5,67 (varians seed). Dinding malam 4 hilang.
- 4 screenshot digenerate ulang (960×600 JPEG, semua <256 KiB, nama sama; shot 3 = Workshop 9 upgrade; telegraph Beruang + bar fuel + pedagang/supply tampil).
- `MAKEFUN_OUTPUT_DIR=/tmp/makefun-out-v5 node main.ts` exit 0 (dossier.json terbentuk).
- Hook tes sementara `window.__pb` sudah dihapus dari `main.js` (grep bersih).
- Sengaja TIDAK dilakukan: commit/push/bundle/submit (menunggu instruksi); tidak ada dependensi runtime baru; kontrol lama tidak diubah (kontrol baru: Shift/Ctrl dodge, M mute, [ ] volume, backtick debug — semua tampil di bar kontrol/panel).

## v6 — Koreksi yang terlihat juri (screenshot + judul) ✅

Setelah round 2 (v5: peringkat 587/6.802, skor 557.983), v6 hanya menyentuh hal yang terlihat juri (screenshot + outline sumber). Tanpa fitur besar, tanpa perubahan gameplay/balance/kontrol.

**Yang berubah:**
- **Screenshot 1-night dipadatkan**: Beruang digeser lebih dekat supaya lingkaran telegraph utuh di frame; Alpha dipindah keluar dari balik panel misi; 3 slot relic terisi (tambah Lentera Abadi); jejak dodge pemain; percikan hit di serigala & jebakan; bara di api unggun + menara; vignette merah tipis (baru kena gigitan).
- **Screenshot 2-day dipadatkan**: cuaca hujan tampil (garis hujan + indikator "🌧 Hujan" di HUD); Menara Api dipindah keluar dari balik panel kiri; debu gather; floater "⭐ +1 Bintang"; bara api.
- **Screenshot 3-build**: saldo Bintang 7→9, upgrade Perut Hemat Lv 1 (semua kartu terbaca: level, pip, harga).
- **Screenshot 4-over**: kematian malam 6 (bertahan 5 malam), 11/12 feats (tambah Tahan 5 Malam), statistik lebih besar, telemetri "Dimangsa Beruang (malam 6) • Run ke-5".
- **Layar judul** (`ui.js`): daftar fitur jadi 2 baris lebih padat & jujur (tambah "5 enemy kinds", "Weather & trader events", "Dodge & telegraphs", "Touch controls"); glow hangat di judul; strip kontrol lengkap di bawah (desktop: WASD/E/SPACE/SHIFT/Q/R/F/B/T/M/P; HP tetap petunjuk sentuh).

**File disentuh:** `shots.js` (staging + partikel beku via `fx.js`), `ui.js` (`drawTitle`). `main.js` tidak berubah (hook tes sementara sudah dihapus, terverifikasi identik dengan v5 via diff).

**Cara mengetes:** Playwright smoke 13/13 PASS (judul→main→gerak→gather→craft Api Unggun→debug ke malam+spawn serigala→serang→jeda/lanjut→game over→coba lagi), nol error konsol/halaman. Screenshot digenerate ulang dari `?shot=` (960×600 JPEG, semua <256 KiB) dan diperiksa visual satu per satu. `MAKEFUN_OUTPUT_DIR=/tmp/makefun-out-v6 node main.ts` exit 0 (dossier.json terbentuk). Hook tes `window.__pb` sudah dihapus (grep bersih).

## v7 — Ekspansi besar (Fase A–D, brief ray 2026-12-01)

Backup aman dibuat dulu di `/tmp/game-repo-v6safe-backup` (game/ + screenshots/ + PHASE_NOTES.md) sebelum edit apa pun; entri tersubmit v6 (commit 32b071b) tidak tersentuh.

### Fase A — Fitur terlihat
- **BiomeSystem** (`biome.js` baru): 3 biome Hutan/Rawa/Gunung — patch tanah + tint pohon per biome, toast nama biome saat masuk + pil biome aktif di HUD, minimap berwarna biome, beri ekstra di Rawa, node Besi hanya di Gunung, Ular spawn dari Rawa, Golem dari Gunung.
- **Weather polish**: hujan (partikel + ikon HUD + api boros 1.6x) & kabut (overlay + jarak pandang turun) makin terbaca; badai malam 7 tetap.
- **StatusEffectSystem** (`status.js` baru): 4 status — Berdarah (DoT, dari Beruang/Boss 35%), Racun (DoT, Ular), Lambat (speed 0.6x, Golem), Terbakar (DoT, semburan api Boss) — chip ikon+timer di HUD, tint warna di karakter, penyebab kematian telemetri ("Racun Ular Rawa", dll).
- **TraderSystem panel** (`ui.js` + `main.js`): E di dekat pedagang membuka panel 6 tawaran (tombol 1–6/klik): tukar Kayu/Batu/Beri/Besi ↔ Beri/Perban/Bintang, termasuk jual relic → 3 Bintang.
- **BossSystem**: Beruang Raja malam 7 (juga endless tiap 4 malam) — health bar besar + nama di atas layar, fase 2 <50% HP (lebih cepat + semburan api area bertelegraph), drop relic, feat Pembunuh Raja.
- **Workshop 10 upgrade** (+Darah Segar: regen HP) & **tech tree 3 tier** Kayu→Batu→Besi di panel craft: badge tier, resep Besi terkunci sampai dibuka Bintang, biaya per-resource hijau/merah (bahan kurang terlihat). Resource baru **Besi** (10 node di Gunung, respawn 70 dtk).
- **Konten**: craft 14→**16** (Pedang Besi dmg 34, Zirah Besi −35% damage), relic 6→**8** (Cincin Darah +2 HP/kill, Kulit Batu −15% damage), musuh 5→**8** (Ular Rawa, Golem Gunung, Boss), feats 12→**14** (Pembunuh Raja, Penambang Besi).
- **Hotbar** bawah layar: 6 slot (Beri/Daging/Matang/Perban/Kapak/Senjata) dengan jumlah + durability, bisa diklik/sentuh.

### Fase B — Refactor bernama
Header `main.js` mendaftar semua sistem (CONFIG, BiomeSystem, StatusEffectSystem, CombatSystem, BossSystem, RelicSystem, CraftSystem, FuelSystem, DurabilitySystem, WeatherSystem, TraderSystem, WorkshopSystem, QuestSystem, FeatSystem, SaveSystem, Telemetry, DebugPanel, AudioEngine, InputManager, Renderer) + hitungan konten akurat. Header sistem di tiap file + JSDoc satu baris pada fungsi publik utama. Nama file lama dipertahankan (rename berisiko); perilaku tidak berubah (smoke hijau setelah tiap langkah).

### Fase C — Screenshot (960×600 JPEG, semua <256 KiB)
- `1-night.jpg` (114.8 KB): Boss fase 2 + health bar + telegraph api di Gunung, kabut, chip Racun/Terbakar, pil biome, damage number, hotbar.
- `2-day.jpg` (104.8 KB): base penuh bangunan di Rawa saat hujan, inventory 38/60, misi aktif, pedagang + supply drop, minimap biome.
- `3-build.jpg` (107.6 KB): panel Workshop 10 upgrade (pip level + harga terbaca).
- `4-over.jpg` (76.7 KB): game over vs Boss malam 7, 12/14 feats, relic terkumpul, telemetri penyebab, rekor 7 malam.
- Layar judul diperbarui: "8 enemy kinds", "16 crafts (3-tier tech tree) • 14 feats • 8 relics • 10 workshop upgrades • 3 biomes".

### Fase D — Stabilitas
- Smoke Playwright: dasar 12/12 PASS, fitur v7 15/15 PASS (biome, gather Besi, beli upgrade ke-10, tukar pedagang, Racun Ular, Lambat Golem, Boss fase 2 + api, klik hotbar, migrasi save v2 lama), keyboard-only tanpa hook 3/3 PASS. Nol error konsol/halaman di semua tes.
- **Bot playtest 102 run** (34×3 kesulitan): sebelum rebalance win rate 0% (Boss 650 HP/24 dmg terlalu tajam) → Boss 520/22 & Golem ke-2 hanya malam 8+: **rata-rata 5.09 malam, win rate 4.9%** (v6 baseline: 4.82 malam, 7.8%). Penyebab kematian teratas: Beruang 47, Golem 16, Beruang Raja 15, Kelaparan 10.
- Save v2 lama terbaca utuh (Bintang/upgrade/resep/rekor/settings dipertahankan).
- Hook tes `window.__pb` dihapus (grep bersih). `MAKEFUN_OUTPUT_DIR=/tmp/makefun-out-v7 node main.ts` exit 0.

**Sengaja tidak dikerjakan:** rename file modul (risiko > manfaat; outline dibaca dari header sistem), musuh/biome ke-4, multiplayer — di luar brief & menjaga stabilitas menjelang final.

## v7b — Rapikan statistik layar akhir (2026-12-01, permintaan ray)
Blok statistik Game Over/Victory di `drawEndScreen` (ui.js) dirapikan jadi panel dua kolom label:nilai sejajar (Kayu/Musuh/Bangunan | Bintang run ini/Total Bintang/Run ke) + baris penuh relic & penyebab kematian; panel feats menyesuaikan tinggi panel statistik (tidak lagi kepotong). Data & teks sama persis, hanya layout. Screenshot `4-over.jpg` digenerate ulang via `?shot=over` (63.965 B) dan diperiksa visual; smoke Playwright (judul→main→gerak→jeda→game over→coba lagi) nol error; dossier exit 0; tidak ada hook tes.
- v7c: layar judul dirapikan (2 baris fitur pendek, CARA MAIN dipersingkat + spasi lega, strip kontrol 2 baris) atas masukan ray; smoke Playwright bersih, dossier exit 0.
- v7d: HUD dalam game diperkecil (panel kiri 252×106, inventory 252×124, slot relic 46×40 + label "✨ RELIC (maks 3)"/"(kosong)", minimap 136×98, hotbar 46×36, strip kontrol 22px; kotak kuning jam fase diganti bar tipis) + teks misi harian diperjelas (tujuan + "Cara: ..." + progres/status aman-kena hit, field `how` di QUESTS) atas masukan ray; smoke Playwright (judul→main→malam→jeda→klik hotbar) nol error, dossier exit 0, tanpa hook tes.
- v7e: tutorial pemula atas permintaan ray — tombol "📖 TUTORIAL (H)" di layar judul membuka panel 8 langkah (gather→Api Unggun→isi api→makan/sembuh→serang/hindar→3 biome→Workshop→Boss malam 7; tutup via klik/ESC/H) + petunjuk langkah pertama dalam game (pill "Langkah 1–4/4" di bawah pill biome, hanya hari 1 run segar, maju dari state asli: kayu 3 → api unggun → makan beri → pagar, lalu hilang); smoke Playwright (tutorial H/Esc/klik→main→gather→jeda) nol error, dossier exit 0, tanpa hook tes.
- v7f: strip kontrol desktop di layar judul dihapus (permintaan ray); petunjuk sentuh HP tetap; strip kontrol dalam game tidak berubah. Smoke PASS nol error, dossier exit 0.

- v7g: layar judul di-restyle kalem (palet lokal TITLE_COLORS di ui.js: hijau sage redup + krem + aksen emas hangat lembut; glow/stroke keras judul dihapus) dan panel "CARA MAIN" dihapus dari judul (tercakup panel Tutorial); tombol MULAI BERTAHAN naik ke bekas ruang panel (di atas pilihan kesulitan), hitbox titleClick disesuaikan. Smoke Playwright PASS nol error, dossier exit 0.
- v7h: blok judul disederhanakan atas permintaan ray — hanya "PULAU BERTAHAN" + subtitle "SURVIVE 7 NIGHT" di bawahnya; baris subtitle panjang dan baris info fitur dihapus; tombol mulai naik (y 156–212), label+ kartu kesulitan dan baris rekor ikut naik, hitbox titleClick disesuaikan. Smoke Playwright (judul→klik kesulitan→klik mulai→gerak→jeda) PASS nol error, dossier exit 0.
- v7i: label kesulitan di layar judul dipendekkan jadi "TINGKAT KESULITAN" (hapus "(klik atau tombol 1/2/3):"); tombol kesulitan tetap bisa diklik & tombol 1/2/3. Smoke Playwright PASS nol error, dossier exit 0.
- v7j: blok konten layar judul dipusatkan vertikal (judul dinaikkan ke ~118; tombol mulai y236–292, kartu kesulitan y342–402, rekor y434) + hitbox titleClick disesuaikan.
- v7k: durasi fase diperpanjang atas permintaan ray (siang/malam terasa terlalu singkat untuk menyelesaikan task): DAY_SECONDS 55→100, NIGHT_SECONDS 40→75; hungerRate diskalakan sebanding (Santai 0,55→0,30; Normal 0,85→0,46; Berat 1,2→0,65) dan drain fuel diperlambat (Api Unggun 100/150→100/275, Menara 100/180→100/330) agar total per siklus tetap adil. Smoke Playwright PASS nol error, dossier exit 0.
- v7l: blok judul layar judul dinaikkan (PULAU BERTAHAN y118→80, SURVIVE 7 NIGHT y150→106) atas permintaan ray supaya sejajar di tengah antara tombol Tutorial & Workshop dan tidak lagi menyentuh pita pasir oval pulau (tepi atas pasir y≈120); posisi tombol/kesulitan/rekor & hitbox tidak berubah. Smoke Playwright PASS nol error, dossier exit 0.
- v7m: v7l ternyata masih menyentuh pita pasir di halaman live; blok judul dinaikkan jauh lagi (PULAU BERTAHAN y80→58, SURVIVE 7 NIGHT y106→84) dan oval pulau digeser turun (pusat 330→352, tepi atas pasir y≈142) sehingga ada jarak jelas ±58px antara subtitle dan pita pasir; posisi tombol/kesulitan/rekor & hitbox tidak berubah. Screenshot /tmp/title-raised2.jpg diperiksa visual: subtitle bersih di atas pita pasir. Smoke Playwright PASS nol error, dossier exit 0.
