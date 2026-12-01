// Renderer canvas: dunia pulau (3 biome v7), karakter, 8 jenis musuh + Boss,
// drop daging/besi/relic, HUD (health/hunger/inventory/bintang/relic/misi/biome/
// status effect/hotbar/boss bar), overlay malam + tint senja.
import { BASE_CAPACITY, BIOMES, BOSS_FIRE_RADIUS, DODGE_COOLDOWN, FIRE_FUEL_MAX, FIRE_LOW_FUEL, FOG_LIGHT_MUL, PALETTE, FONT, RELICS, STATUS_EFFECTS, STRUCTURE_HP, TOOL_DURABILITY, VIEW, WORLD } from './config.js';
import { fireFuel, fireFuelFactor, fireLit, hasRelic, playerLightRadius } from './entities.js';
import { biomeAt, biomeDef } from './biome.js';
import { dominantStatus } from './status.js';
import { isTouchDevice } from './input.js';
import { drawParticles } from './fx.js';
import { isMuted } from './audio.js';

/** Posisi kamera yang mengikuti pemain, dibatasi tepi dunia. */
export function cameraFor(player) {
  return {
    x: Math.max(0, Math.min(WORLD.width - VIEW.width, player.x - VIEW.width / 2)),
    y: Math.max(0, Math.min(WORLD.height - VIEW.height, player.y - VIEW.height / 2)),
  };
}

function circle(ctx, x, y, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}

const TREE_SHADES = [PALETTE.tree, PALETTE.treeDark, PALETTE.treeGold];
const STONE_SHADES = [PALETTE.stone, PALETTE.stoneDark, PALETTE.stoneLight];

function groundShadow(ctx, x, y, rx, ry) {
  ctx.fillStyle = 'rgba(20,60,20,0.28)';
  ctx.beginPath(); ctx.ellipse(x + 5, y + 8, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
}

// Indikator bahan bakar api (Fase 2): bar kecil di atas api, hijau->kuning->merah.
function drawFuelBar(ctx, x, y, s) {
  const fuel = fireFuel(s);
  const pct = Math.max(0, Math.min(1, fuel / FIRE_FUEL_MAX));
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 18, y, 36, 6);
  ctx.fillStyle = fuel <= 0 ? '#616161' : fuel < FIRE_LOW_FUEL ? '#ef5350' : fuel < 60 ? '#ffb300' : '#66bb6a';
  ctx.fillRect(x - 17, y + 1, 34 * pct, 4);
  if (fuel <= 0) {
    ctx.font = `bold 9px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = '#ef9a9a';
    ctx.fillText('PADAM', x, y - 3);
  }
}

/** Gambar dunia: air/pantai/3 biome, resource, bangunan, drop, musuh, pemain, partikel, cuaca. */
export function drawWorld(ctx, state, cam, t) {
  // Air + pasir + rumput (elips pulau).
  ctx.fillStyle = PALETTE.waterDeep;
  ctx.fillRect(cam.x, cam.y, VIEW.width, VIEW.height);
  ctx.fillStyle = PALETTE.water;
  ctx.fillRect(cam.x, cam.y, VIEW.width, VIEW.height);
  // Kilau ombak di permukaan air (garis pendek bergerak pelan).
  ctx.strokeStyle = 'rgba(180,230,250,0.35)'; ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const wx = cam.x + ((i * 173 + t * 26) % VIEW.width);
    const wy = cam.y + ((i * 97 + Math.sin(t * 0.7 + i) * 6) % VIEW.height);
    ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx + 16 + (i % 4) * 5, wy); ctx.stroke();
  }
  ctx.fillStyle = PALETTE.sand;
  ctx.beginPath(); ctx.ellipse(WORLD.cx, WORLD.cy, WORLD.rx + 46, WORLD.ry + 46, 0, 0, Math.PI * 2); ctx.fill();
  // Buih tepi pantai beranimasi: dua cincin elips berdenyut bergantian.
  for (let ring = 0; ring < 2; ring++) {
    const pulse = Math.sin(t * 1.6 + ring * 1.9) * 5;
    ctx.strokeStyle = ring === 0 ? PALETTE.waterFoam : 'rgba(220,245,255,0.4)';
    ctx.lineWidth = ring === 0 ? 4 : 7;
    ctx.beginPath();
    ctx.ellipse(WORLD.cx, WORLD.cy, WORLD.rx + 48 + pulse, WORLD.ry + 48 + pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = PALETTE.grass;
  ctx.beginPath(); ctx.ellipse(WORLD.cx, WORLD.cy, WORLD.rx, WORLD.ry, 0, 0, Math.PI * 2); ctx.fill();
  // Petak biome (v7): Gunung abu-hijau di timur laut, Rawa teal gelap di selatan.
  ctx.fillStyle = BIOMES.gunung.ground;
  ctx.beginPath(); ctx.ellipse(WORLD.cx + WORLD.rx * 0.52, WORLD.cy - WORLD.ry * 0.42, WORLD.rx * 0.52, WORLD.ry * 0.5, -0.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = BIOMES.rawa.ground;
  ctx.beginPath(); ctx.ellipse(WORLD.cx + WORLD.rx * 0.28, WORLD.cy + WORLD.ry * 0.58, WORLD.rx * 0.62, WORLD.ry * 0.42, 0.15, 0, Math.PI * 2); ctx.fill();
  // Genangan air Rawa: elips kecil berkilau di zona selatan.
  ctx.fillStyle = PALETTE.rawaWater;
  for (let i = 0; i < 8; i++) {
    const px = WORLD.cx + WORLD.rx * (0.05 + i * 0.09);
    const py = WORLD.cy + WORLD.ry * (0.5 + (i % 3) * 0.13);
    ctx.beginPath(); ctx.ellipse(px, py, 44 + (i % 3) * 14, 13, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Dekorasi: rumpun rumput gelap + bunga kecil berselang-seling.
  state.world.decor.forEach((d, i) => {
    if (i % 3 === 0) {
      circle(ctx, d.x, d.y, 3, i % 2 ? PALETTE.flower : PALETTE.flowerAlt);
      circle(ctx, d.x + 5, d.y + 3, 2, '#ffffff');
    } else {
      ctx.strokeStyle = PALETTE.grassDark; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - 3, d.y - d.r);
      ctx.moveTo(d.x + 4, d.y); ctx.lineTo(d.x + 6, d.y - d.r * 0.8);
      ctx.stroke();
    }
  });
  // Sumber daya (bayangan tanah + variasi warna per variant).
  for (const r of state.world.resources) {
    if (!r.alive) continue;
    if (r.kind === 'tree') {
      groundShadow(ctx, r.x, r.y + 10, 26 * r.size, 9);
      ctx.fillStyle = PALETTE.trunk;
      ctx.fillRect(r.x - 5, r.y + 6, 10, 18);
      // Warna pohon mengikuti biome (v7): Rawa teal gelap, Gunung abu gelap (pinus).
      const biomeTint = r.biome ? BIOMES[r.biome].treeTint : null;
      const main = biomeTint || TREE_SHADES[r.variant ?? 0];
      circle(ctx, r.x, r.y - 8, 24 * r.size, main);
      circle(ctx, r.x - 10, r.y + 2, 16 * r.size, biomeTint ? main : PALETTE.treeLight);
      circle(ctx, r.x + 11, r.y + 1, 15 * r.size, main);
      // Buah kecil di pohon varian ke-3 supaya beda dari semak beri.
      if (r.variant === 2) {
        circle(ctx, r.x - 6, r.y - 14, 3.5, '#ffb300');
        circle(ctx, r.x + 9, r.y - 6, 3.5, '#ffb300');
      }
    } else if (r.kind === 'berry') {
      groundShadow(ctx, r.x, r.y + 6, 20, 7);
      circle(ctx, r.x, r.y, 18, r.variant ? PALETTE.tree : PALETTE.treeLight);
      circle(ctx, r.x - 8, r.y + 4, 12, PALETTE.treeLight);
      const berryCol = r.variant ? PALETTE.berryDark : PALETTE.berry;
      circle(ctx, r.x - 7, r.y - 5, 5, berryCol);
      circle(ctx, r.x + 6, r.y + 3, 5, berryCol);
      circle(ctx, r.x + 1, r.y - 9, 5, berryCol);
      circle(ctx, r.x - 2, r.y + 7, 4, berryCol);
    } else if (r.kind === 'iron') {
      // Node Besi (v7): batu gelap dengan urat oranye menyala + label kecil.
      groundShadow(ctx, r.x, r.y + 8, 22 * r.size, 7);
      ctx.fillStyle = PALETTE.ironRock;
      ctx.beginPath();
      ctx.moveTo(r.x - 18 * r.size, r.y + 10); ctx.lineTo(r.x - 8, r.y - 15 * r.size);
      ctx.lineTo(r.x + 10, r.y - 13 * r.size); ctx.lineTo(r.x + 18 * r.size, r.y + 10);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = PALETTE.iron;
      circle(ctx, r.x - 5, r.y - 6, 3.4, PALETTE.iron);
      circle(ctx, r.x + 6, r.y - 2, 2.8, PALETTE.iron);
      circle(ctx, r.x + 1, r.y + 4, 2.4, PALETTE.iron);
      ctx.fillStyle = '#ffe0b2';
      circle(ctx, r.x - 5, r.y - 6, 1.4, '#ffe0b2');
      ctx.font = `bold 9px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = '#ffab91';
      ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 3;
      ctx.strokeText('BESI', r.x, r.y - 20);
      ctx.fillText('BESI', r.x, r.y - 20);
    } else {
      groundShadow(ctx, r.x, r.y + 8, 22 * r.size, 7);
      ctx.fillStyle = STONE_SHADES[r.variant ?? 0];
      ctx.beginPath();
      ctx.moveTo(r.x - 18 * r.size, r.y + 10); ctx.lineTo(r.x - 8, r.y - 14 * r.size);
      ctx.lineTo(r.x + 10, r.y - 12 * r.size); ctx.lineTo(r.x + 18 * r.size, r.y + 10);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.moveTo(r.x - 8, r.y - 14 * r.size); ctx.lineTo(r.x + 10, r.y - 12 * r.size); ctx.lineTo(r.x + 2, r.y - 2);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = PALETTE.stoneDark;
      ctx.fillRect(r.x - 12, r.y + 2, 10, 6);
    }
  }
  // Bangunan.
  for (const s of state.structures) {
    if (s.kind === 'campfire') {
      // Api unggun: nyala & cahaya mengikuti sisa bahan bakar (Fase 2).
      const lit = fireLit(s);
      const ff = fireFuelFactor(s);
      if (lit) {
        // Cahaya hangat berdenyut mengelilingi api (terlihat juga di siang hari).
        const glowR = (130 + Math.sin(t * 7 + s.x) * 12) * ff;
        const g = ctx.createRadialGradient(s.x, s.y, 8, s.x, s.y, glowR);
        g.addColorStop(0, PALETTE.fireGlow);
        g.addColorStop(1, 'rgba(255,150,60,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(s.x, s.y, glowR, 0, Math.PI * 2); ctx.fill();
      }
      groundShadow(ctx, s.x, s.y + 10, 30, 10);
      circle(ctx, s.x, s.y, 26, '#5d4037');
      circle(ctx, s.x, s.y, 18, '#3e2723');
      if (lit) {
        // Api berlapis: lidah api luar + inti, bergoyang mengikuti waktu; mengecil saat fuel rendah.
        const fl = (1 + Math.sin(t * 9 + s.x) * 0.18) * (0.45 + 0.55 * ff);
        const sway = Math.sin(t * 6 + s.y) * 3;
        ctx.fillStyle = PALETTE.fire;
        ctx.beginPath();
        ctx.moveTo(s.x - 11 * fl, s.y + 2);
        ctx.quadraticCurveTo(s.x + sway, s.y - 26 * fl, s.x + 11 * fl, s.y + 2);
        ctx.closePath(); ctx.fill();
        circle(ctx, s.x + sway * 0.5, s.y - 6, 6 * fl, PALETTE.fireCore);
        // Bara beterbangan naik.
        for (let i = 0; i < 5; i++) {
          const rise = ((t * 30 + i * 17 + s.x) % 42);
          const ex = s.x + Math.sin(t * 3 + i * 2.1) * 9;
          ctx.fillStyle = `rgba(255,180,80,${0.85 - rise / 55})`;
          ctx.fillRect(ex, s.y - 10 - rise, 3, 3);
        }
        ctx.strokeStyle = 'rgba(255,213,79,0.35)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(s.x, s.y, 110 * ff, 0, Math.PI * 2); ctx.stroke();
      } else {
        // Api padam: abu + kepulan asap tipis.
        circle(ctx, s.x, s.y, 12, '#616161');
        const smokeY = s.y - 14 - ((t * 12 + s.x) % 18);
        ctx.fillStyle = 'rgba(180,180,180,0.35)';
        ctx.beginPath(); ctx.arc(s.x + Math.sin(t * 2 + s.y) * 4, smokeY, 6, 0, Math.PI * 2); ctx.fill();
      }
      drawFuelBar(ctx, s.x, s.y - 38, s);
    } else if (s.kind === 'fence') {
      groundShadow(ctx, s.x, s.y + 12, 24, 7);
      ctx.fillStyle = '#8d6e63';
      ctx.fillRect(s.x - 20, s.y - 14, 40, 28);
      ctx.fillStyle = '#6d4c41';
      ctx.fillRect(s.x - 20, s.y - 3, 40, 5);
      ctx.fillRect(s.x - 3, s.y - 14, 5, 28);
      ctx.fillStyle = '#a1887f';
      ctx.fillRect(s.x - 20, s.y - 14, 40, 4);
    } else if (s.kind === 'wall') {
      groundShadow(ctx, s.x, s.y + 14, 24, 7);
      ctx.fillStyle = PALETTE.stoneDark;
      ctx.fillRect(s.x - 20, s.y - 16, 40, 32);
      ctx.fillStyle = PALETTE.stone;
      ctx.fillRect(s.x - 20, s.y - 16, 40, 10);
      ctx.fillStyle = PALETTE.stoneLight;
      ctx.fillRect(s.x - 20, s.y - 16, 40, 3);
    } else if (s.kind === 'trap') {
      // Jebakan: lingkaran berduri di tanah + sisa pakai sebagai titik kuning.
      groundShadow(ctx, s.x, s.y + 6, 20, 6);
      circle(ctx, s.x, s.y, 17, '#4e342e');
      ctx.strokeStyle = '#b0bec5'; ctx.lineWidth = 2.4;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.4;
        ctx.beginPath();
        ctx.moveTo(s.x + Math.cos(a) * 6, s.y + Math.sin(a) * 6);
        ctx.lineTo(s.x + Math.cos(a) * 15, s.y + Math.sin(a) * 15);
        ctx.stroke();
      }
      circle(ctx, s.x, s.y, 4, '#8d6e63');
      for (let i = 0; i < (s.uses || 0); i++) circle(ctx, s.x - 8 + i * 8, s.y + 22, 2.6, '#ffd54f');
    } else if (s.kind === 'chest') {
      // Peti penyimpanan: kotak kayu dengan tutup melengkung + kunci emas.
      groundShadow(ctx, s.x, s.y + 12, 24, 7);
      ctx.fillStyle = '#795548';
      ctx.fillRect(s.x - 19, s.y - 8, 38, 20);
      ctx.fillStyle = '#8d6e63';
      ctx.beginPath(); ctx.ellipse(s.x, s.y - 8, 19, 9, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#5d4037';
      ctx.fillRect(s.x - 19, s.y - 8, 38, 3);
      ctx.fillRect(s.x - 3, s.y - 14, 6, 26);
      ctx.fillStyle = '#ffd54f';
      ctx.fillRect(s.x - 3, s.y - 3, 6, 7);
    } else if (s.kind === 'menara') {
      // Menara Api: tiang tinggi + mangkuk api besar + cahaya luas (mengikuti fuel, Fase 2).
      const lit = fireLit(s);
      const ff = fireFuelFactor(s);
      if (lit) {
        const glowR = (190 + Math.sin(t * 6 + s.x) * 14) * ff;
        const g = ctx.createRadialGradient(s.x, s.y - 44, 8, s.x, s.y - 44, glowR);
        g.addColorStop(0, 'rgba(255,170,70,0.34)');
        g.addColorStop(1, 'rgba(255,170,70,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(s.x, s.y - 44, glowR, 0, Math.PI * 2); ctx.fill();
      }
      groundShadow(ctx, s.x, s.y + 10, 18, 6);
      ctx.fillStyle = '#5d4037';
      ctx.fillRect(s.x - 4, s.y - 42, 8, 52);
      ctx.fillRect(s.x - 14, s.y + 6, 28, 5);
      ctx.fillStyle = '#37474f';
      ctx.beginPath();
      ctx.moveTo(s.x - 16, s.y - 42); ctx.lineTo(s.x + 16, s.y - 42); ctx.lineTo(s.x + 9, s.y - 32); ctx.lineTo(s.x - 9, s.y - 32);
      ctx.closePath(); ctx.fill();
      if (lit) {
        const fl = (1 + Math.sin(t * 10 + s.x) * 0.2) * (0.45 + 0.55 * ff);
        const sway = Math.sin(t * 7 + s.y) * 3;
        ctx.fillStyle = PALETTE.fire;
        ctx.beginPath();
        ctx.moveTo(s.x - 10 * fl, s.y - 42);
        ctx.quadraticCurveTo(s.x + sway, s.y - 66 * fl, s.x + 10 * fl, s.y - 42);
        ctx.closePath(); ctx.fill();
        circle(ctx, s.x + sway * 0.5, s.y - 47, 5 * fl, PALETTE.fireCore);
      }
      drawFuelBar(ctx, s.x, s.y - 76, s);
    }
    // Bar HP bangunan yang rusak (Fase 3): hanya tampil bila pernah diserang.
    if ((s.kind === 'fence' || s.kind === 'wall') && s.hp !== undefined && s.hp < STRUCTURE_HP[s.kind]) {
      const pct = Math.max(0, s.hp / STRUCTURE_HP[s.kind]);
      ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(s.x - 18, s.y - 26, 36, 6);
      ctx.fillStyle = '#ffb300'; ctx.fillRect(s.x - 17, s.y - 25, 34 * pct, 4);
    }
  }
  // Drop di tanah: daging + relic bercahaya.
  for (const pk of state.pickups || []) drawPickup(ctx, pk, t);
  // Musuh.
  for (const w of state.wolves) drawEnemy(ctx, w, state.player, t);
  // Pedagang keliling (Fase 5): karakter berjubah + label.
  if (state.trader) {
    const tr = state.trader;
    const bob = Math.sin(t * 2.4) * 2;
    groundShadow(ctx, tr.x, tr.y + 14, 16, 6);
    circle(ctx, tr.x, tr.y + bob, 15, '#6a1b9a');
    circle(ctx, tr.x, tr.y - 4 + bob, 9.5, '#ffe0b2');
    ctx.fillStyle = '#4a148c';
    ctx.fillRect(tr.x - 10, tr.y - 14 + bob, 20, 5);
    ctx.font = `15px ${FONT}`; ctx.textAlign = 'center';
    ctx.fillText('🎒', tr.x + 14, tr.y + 6 + bob);
    ctx.font = `bold 10px ${FONT}`; ctx.fillStyle = '#e1bee7';
    ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 3;
    ctx.strokeText('PEDAGANG', tr.x, tr.y - 24 + bob);
    ctx.fillText('PEDAGANG', tr.x, tr.y - 24 + bob);
  }
  // Pemain.
  drawPlayer(ctx, state.player, t);
  // Partikel efek (debu, percikan, bara) di atas karakter, di bawah teks.
  drawParticles(ctx, state);
  // Hitbox debug (Fase 4): lingkaran tabrakan pemain/musuh/bangunan/resource.
  if (state.debug && state.debug.hitboxes) {
    ctx.lineWidth = 1.6;
    const p = state.player;
    ctx.strokeStyle = '#4fc3f7';
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#ff5252';
    for (const w of state.wolves) { ctx.beginPath(); ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2); ctx.stroke(); }
    ctx.strokeStyle = '#ffd54f';
    for (const s of state.structures) {
      if (s.kind === 'fence' || s.kind === 'wall') ctx.strokeRect(s.x - 20, s.y - 16, 40, 32);
      else { ctx.beginPath(); ctx.arc(s.x, s.y, 20, 0, Math.PI * 2); ctx.stroke(); }
    }
    ctx.strokeStyle = 'rgba(102,187,106,0.7)';
    for (const r of state.world.resources) {
      if (r.alive) { ctx.beginPath(); ctx.arc(r.x, r.y, 20, 0, Math.PI * 2); ctx.stroke(); }
    }
  }
  // Teks melayang (dengan outline supaya terbaca di atas rumput/air).
  ctx.font = `bold 15px ${FONT}`;
  ctx.textAlign = 'center';
  for (const f of state.floaters) {
    ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 3;
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  // Kunang-kunang malam: titik cahaya kecil melayang di sekitar kamera.
  if (state.darkness > 0.35) {
    for (let i = 0; i < 22; i++) {
      const base = state.world.decor[(i * 4) % state.world.decor.length];
      const fx = base.x + Math.sin(t * 0.5 + i * 2.3) * 46;
      const fy = base.y + Math.cos(t * 0.7 + i * 1.9) * 30 - 14;
      if (fx < cam.x - 20 || fx > cam.x + VIEW.width + 20 || fy < cam.y - 20 || fy > cam.y + VIEW.height + 20) continue;
      const glow = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.8 + i * 1.7));
      const g = ctx.createRadialGradient(fx, fy, 0.5, fx, fy, 9);
      g.addColorStop(0, `rgba(255,245,157,${0.85 * glow})`);
      g.addColorStop(1, 'rgba(255,245,157,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(fx, fy, 9, 0, Math.PI * 2); ctx.fill();
      circle(ctx, fx, fy, 1.8, PALETTE.firefly);
    }
  }
  // Hujan: badai malam terakhir (deras + kilat) atau hujan biasa (Fase 5, lebih ringan).
  if (state.storm || state.weather === 'rain') {
    const drops = state.storm ? 70 : 38;
    ctx.strokeStyle = 'rgba(180,220,255,0.6)'; ctx.lineWidth = 2;
    for (let i = 0; i < drops; i++) {
      const rx = cam.x + ((i * 137 + t * 460) % VIEW.width);
      const ry = cam.y + ((i * 89 + t * 680) % VIEW.height);
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 9, ry + 20); ctx.stroke();
      if (i % 3 === 0) {
        const splash = ((t * 2 + i) % 1);
        ctx.strokeStyle = `rgba(180,220,255,${0.5 * (1 - splash)})`;
        ctx.beginPath(); ctx.ellipse(rx, ry + 22, 3 + splash * 7, 1.5 + splash * 3, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = 'rgba(180,220,255,0.6)';
      }
    }
    const flash = state.storm && Math.sin(t * 0.9) > 0.985 ? 0.35 : 0;
    if (flash > 0) {
      ctx.fillStyle = `rgba(230,240,255,${flash})`;
      ctx.fillRect(cam.x, cam.y, VIEW.width, VIEW.height);
    }
  }
  // Kabut (Fase 5): gumpalan putih transparan melayang pelan.
  if (state.weather === 'fog') {
    for (let i = 0; i < 10; i++) {
      const fx = cam.x + ((i * 211 + t * 14) % (VIEW.width + 240)) - 120;
      const fy = cam.y + ((i * 97) % VIEW.height);
      const g = ctx.createRadialGradient(fx, fy, 10, fx, fy, 130);
      g.addColorStop(0, 'rgba(220,230,240,0.20)');
      g.addColorStop(1, 'rgba(220,230,240,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.ellipse(fx, fy, 130, 46, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawPickup(ctx, pk, t) {
  const bobY = Math.sin(t * 3 + (pk.bob || 0)) * 3;
  if (pk.kind === 'meat') {
    circle(ctx, pk.x, pk.y + 8, 9, 'rgba(0,0,0,0.25)');
    ctx.font = `19px ${FONT}`; ctx.textAlign = 'center';
    ctx.fillText('🥩', pk.x, pk.y + 5 + bobY);
    return;
  }
  if (pk.kind === 'iron') {
    circle(ctx, pk.x, pk.y + 8, 9, 'rgba(0,0,0,0.25)');
    ctx.font = `19px ${FONT}`; ctx.textAlign = 'center';
    ctx.fillText('⛏', pk.x, pk.y + 5 + bobY);
    return;
  }
  if (pk.kind === 'crate') {
    // Supply drop (Fase 5): peti kayu + parasut mini + label.
    const drop = Math.sin(t * 1.6 + (pk.bob || 0)) * 4;
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(pk.x - 16, pk.y - 26 + drop); ctx.lineTo(pk.x - 8, pk.y - 10 + drop);
    ctx.moveTo(pk.x + 16, pk.y - 26 + drop); ctx.lineTo(pk.x + 8, pk.y - 10 + drop);
    ctx.stroke();
    ctx.fillStyle = '#ef5350';
    ctx.beginPath(); ctx.ellipse(pk.x, pk.y - 27 + drop, 18, 7, 0, Math.PI, 0); ctx.fill();
    groundShadow(ctx, pk.x, pk.y + 12, 20, 6);
    ctx.fillStyle = '#8d6e63';
    ctx.fillRect(pk.x - 14, pk.y - 10 + drop, 28, 20);
    ctx.fillStyle = '#6d4c41';
    ctx.fillRect(pk.x - 14, pk.y - 10 + drop, 28, 4);
    ctx.fillRect(pk.x - 2, pk.y - 10 + drop, 4, 20);
    ctx.font = `bold 9px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = '#ffe082';
    ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 3;
    ctx.strokeText('SUPPLY', pk.x, pk.y - 36 + drop);
    ctx.fillText('SUPPLY', pk.x, pk.y - 36 + drop);
    return;
  }
  // Relic: cincin emas berdenyut + ikon melayang + nama kecil.
  const relic = RELICS.find((r) => r.id === pk.relicId);
  const pulse = 1 + Math.sin(t * 4 + (pk.bob || 0)) * 0.15;
  const g = ctx.createRadialGradient(pk.x, pk.y, 4, pk.x, pk.y, 34 * pulse);
  g.addColorStop(0, 'rgba(255,213,79,0.5)');
  g.addColorStop(1, 'rgba(255,213,79,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(pk.x, pk.y, 34 * pulse, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,213,79,0.85)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(pk.x, pk.y + 10, 16 * pulse, 6 * pulse, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.font = `24px ${FONT}`; ctx.textAlign = 'center';
  ctx.fillText(relic ? relic.icon : '✨', pk.x, pk.y + 4 + bobY);
  if (relic) {
    ctx.font = `bold 10px ${FONT}`; ctx.fillStyle = '#ffe082';
    ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 3;
    ctx.strokeText(relic.name, pk.x, pk.y - 20 + bobY);
    ctx.fillText(relic.name, pk.x, pk.y - 20 + bobY);
  }
}

function drawEnemy(ctx, w, player, t) {
  // Telegraph semburan api Boss fase 2 (v7): lingkaran oranye besar di depan boss.
  if (w.kind === 'boss' && w.fireT > 0) {
    const dx = player.x - w.x, dy = player.y - w.y, m = Math.hypot(dx, dy) || 1;
    const fx = w.x + (dx / m) * (w.r + 40), fy = w.y + (dy / m) * (w.r + 40);
    ctx.fillStyle = 'rgba(255,112,67,0.3)';
    ctx.beginPath(); ctx.arc(fx, fy, BOSS_FIRE_RADIUS, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,112,67,0.9)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(fx, fy, BOSS_FIRE_RADIUS, 0, Math.PI * 2); ctx.stroke();
    ctx.font = `bold 22px ${FONT}`; ctx.textAlign = 'center';
    ctx.fillText('🔥', fx, fy + 8);
  }
  // Telegraph (Fase 3): lingkaran area merah untuk Beruang/Golem/Boss, tanda "!" untuk semua.
  if (w.mode === 'windup') {
    if (w.kind === 'bear' || w.kind === 'golem' || w.kind === 'boss') {
      const dx = player.x - w.x, dy = player.y - w.y, m = Math.hypot(dx, dy) || 1;
      const sx = w.x + (dx / m) * (w.r + 16), sy = w.y + (dy / m) * (w.r + 16);
      const slamR = w.kind === 'boss' ? 68 : 54;
      ctx.fillStyle = 'rgba(244,67,54,0.28)';
      ctx.beginPath(); ctx.arc(sx, sy, slamR, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(244,67,54,0.8)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(sx, sy, slamR, 0, Math.PI * 2); ctx.stroke();
    }
    const yOff = w.kind === 'boss' ? 84 : w.kind === 'bear' ? 62 : w.kind === 'golem' ? 58 : w.kind === 'bat' ? 34 : w.kind === 'ular' ? 30 : 40;
    ctx.font = `bold 20px ${FONT}`; ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(0,0,0,0.65)'; ctx.lineWidth = 4;
    ctx.strokeText('❗', w.x, w.y - yOff + Math.sin(t * 14) * 2);
    ctx.fillStyle = '#ff5252';
    ctx.fillText('❗', w.x, w.y - yOff + Math.sin(t * 14) * 2);
  }
  if (w.kind === 'bat') drawBat(ctx, w, t);
  else if (w.kind === 'bear' || w.kind === 'boss') drawBear(ctx, w, player);
  else if (w.kind === 'ular') drawUlar(ctx, w, player, t);
  else if (w.kind === 'golem') drawGolem(ctx, w, player);
  else drawWolf(ctx, w, player);
  // Health bar semua musuh: hanya tampil setelah kena damage (Boss punya bar besar di HUD).
  if (w.hp < w.maxHp && w.kind !== 'boss') {
    const s = w.kind === 'alpha' ? 1.5 : w.kind === 'fast' ? 0.75 : w.kind === 'bat' ? 0.7 : w.kind === 'bear' ? 2 : w.kind === 'golem' ? 1.8 : w.kind === 'ular' ? 0.8 : 1;
    const pct = Math.max(0, w.hp / w.maxHp);
    const yOff = w.kind === 'bear' ? 52 : w.kind === 'golem' ? 50 : 31 * s;
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(w.x - 19 * s, w.y - yOff, 38 * s, 7);
    ctx.fillStyle = '#ef5350'; ctx.fillRect(w.x - 18 * s, w.y - yOff + 1, 36 * s * pct, 5);
    ctx.fillStyle = '#ffcdd2'; ctx.fillRect(w.x - 18 * s, w.y - yOff + 1, 36 * s * pct, 2);
  }
  // Ikon Lambat di musuh yang kena jebakan (status terlihat, v7).
  if (w.slowT > 0) {
    ctx.font = `13px ${FONT}`; ctx.textAlign = 'center';
    ctx.fillText('❄', w.x + w.r * 0.7, w.y - w.r * 0.7);
  }
}

function drawBat(ctx, w, t) {
  const flash = w.hitFlash > 0;
  const body = flash ? '#ffffff' : PALETTE.bat;
  const flap = Math.sin(t * 18 + (w.wander || 0) * 6) * 10;
  const hover = Math.sin(t * 5 + (w.wander || 0)) * 3;
  const y = w.y - 14 + hover; // terbang di atas tanah
  circle(ctx, w.x, w.y + 6, 10, 'rgba(0,0,0,0.3)');
  // Sayap mengepak.
  ctx.fillStyle = flash ? '#ffffff' : PALETTE.batWing;
  ctx.beginPath();
  ctx.moveTo(w.x - 4, y);
  ctx.quadraticCurveTo(w.x - 20, y - 8 - flap, w.x - 26, y + 2 - flap * 0.4);
  ctx.quadraticCurveTo(w.x - 14, y + 4, w.x - 4, y + 3);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(w.x + 4, y);
  ctx.quadraticCurveTo(w.x + 20, y - 8 - flap, w.x + 26, y + 2 - flap * 0.4);
  ctx.quadraticCurveTo(w.x + 14, y + 4, w.x + 4, y + 3);
  ctx.closePath(); ctx.fill();
  // Badan + telinga + mata merah.
  circle(ctx, w.x, y, 9, body);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(w.x - 7, y - 6); ctx.lineTo(w.x - 5, y - 13); ctx.lineTo(w.x - 2, y - 7);
  ctx.moveTo(w.x + 7, y - 6); ctx.lineTo(w.x + 5, y - 13); ctx.lineTo(w.x + 2, y - 7);
  ctx.closePath(); ctx.fill();
  circle(ctx, w.x - 3.4, y - 1, 1.7, '#ff1744');
  circle(ctx, w.x + 3.4, y - 1, 1.7, '#ff1744');
}

function drawBear(ctx, w, player) {
  const flash = w.hitFlash > 0;
  const isBoss = w.kind === 'boss';
  const body = flash ? '#ffffff' : isBoss ? '#4e342e' : PALETTE.bear;
  const dir = Math.sign(player.x - w.x) || 1;
  const s = isBoss ? 1.35 : 1; // Boss lebih besar dari Beruang biasa
  circle(ctx, w.x, w.y + 24 * s, 30 * s, 'rgba(0,0,0,0.3)');
  // Badan besar + punuk bahu.
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.ellipse(w.x, w.y, 38 * s, 24 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(w.x - dir * 6 * s, w.y - 12 * s, 22 * s, 13 * s, 0, 0, Math.PI * 2); ctx.fill();
  // Kepala + telinga bulat + moncong.
  circle(ctx, w.x + dir * 34 * s, w.y - 10 * s, 16 * s, body);
  circle(ctx, w.x + dir * 26 * s, w.y - 24 * s, 6.5 * s, body);
  circle(ctx, w.x + dir * 42 * s, w.y - 24 * s, 6.5 * s, body);
  ctx.fillStyle = flash ? '#ffffff' : PALETTE.bearSnout;
  ctx.beginPath(); ctx.ellipse(w.x + dir * 46 * s, w.y - 5 * s, 9 * s, 6.5 * s, 0, 0, Math.PI * 2); ctx.fill();
  circle(ctx, w.x + dir * 52 * s, w.y - 8 * s, 3 * s, '#263238');
  circle(ctx, w.x + dir * 38 * s, w.y - 14 * s, 2.6 * s, '#ff1744');
  // Kaki.
  ctx.fillStyle = flash ? '#ffffff' : PALETTE.bearDark;
  ctx.fillRect(w.x - 28 * s, w.y + 14 * s, 11 * s, 14 * s);
  ctx.fillRect(w.x + 16 * s, w.y + 14 * s, 11 * s, 14 * s);
  if (isBoss) {
    // Mahkota emas Boss + label nama (health bar besar ada di HUD).
    ctx.fillStyle = PALETTE.crown;
    const cx = w.x + dir * 34 * s, cy = w.y - 30 * s;
    ctx.beginPath();
    ctx.moveTo(cx - 11, cy + 6); ctx.lineTo(cx - 11, cy - 4); ctx.lineTo(cx - 5, cy + 1);
    ctx.lineTo(cx, cy - 7); ctx.lineTo(cx + 5, cy + 1); ctx.lineTo(cx + 11, cy - 4); ctx.lineTo(cx + 11, cy + 6);
    ctx.closePath(); ctx.fill();
    ctx.font = `bold 13px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = '#ffd54f';
    ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 3;
    ctx.strokeText('👑 BERUANG RAJA', w.x, w.y - 58 * s);
    ctx.fillText('👑 BERUANG RAJA', w.x, w.y - 58 * s);
    if (w.phase === 2) {
      ctx.font = `bold 11px ${FONT}`; ctx.fillStyle = '#ff7043';
      ctx.fillText('🔥 FASE 2', w.x, w.y - 44 * s);
    }
  } else {
    ctx.font = `bold 11px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = '#ffab91';
    ctx.fillText('BERUANG', w.x, w.y - 46);
  }
}

// Ular Rawa (v7): badan melata beruas hijau, kepala + lidah bercabang, mata kuning.
function drawUlar(ctx, w, player, t) {
  const flash = w.hitFlash > 0;
  const body = flash ? '#ffffff' : PALETTE.ular;
  const dir = Math.sign(player.x - w.x) || 1;
  circle(ctx, w.x, w.y + 8, 13, 'rgba(0,0,0,0.3)');
  // Ruas badan mengikuti gelombang sinus (kesan melata).
  for (let i = 4; i >= 0; i--) {
    const segX = w.x - dir * i * 9;
    const segY = w.y + Math.sin((w.wander || 0) * 8 - i * 1.2) * 5;
    circle(ctx, segX, segY, 8 - i * 0.9, i % 2 ? PALETTE.ularDark : body);
  }
  // Kepala + mata + lidah.
  circle(ctx, w.x + dir * 6, w.y - 2, 8, body);
  circle(ctx, w.x + dir * 9, w.y - 5, 1.8, '#ffeb3b');
  ctx.strokeStyle = '#ef5350'; ctx.lineWidth = 1.6;
  const tongue = Math.sin(t * 6 + (w.wander || 0)) > 0.4 ? 7 : 3;
  ctx.beginPath();
  ctx.moveTo(w.x + dir * 13, w.y - 2);
  ctx.lineTo(w.x + dir * (13 + tongue), w.y - 4);
  ctx.moveTo(w.x + dir * 13, w.y - 2);
  ctx.lineTo(w.x + dir * (13 + tongue), w.y);
  ctx.stroke();
  ctx.font = `bold 10px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = '#a5d6a7';
  ctx.fillText('ULAR', w.x, w.y - 22);
}

// Golem Gunung (v7): humanoid batu abu, inti oranye menyala di dada, lengan besar.
function drawGolem(ctx, w, player) {
  const flash = w.hitFlash > 0;
  const body = flash ? '#ffffff' : PALETTE.golem;
  const dark = flash ? '#ffffff' : PALETTE.golemDark;
  const dir = Math.sign(player.x - w.x) || 1;
  circle(ctx, w.x, w.y + 26, 26, 'rgba(0,0,0,0.3)');
  // Kaki batu.
  ctx.fillStyle = dark;
  ctx.fillRect(w.x - 16, w.y + 12, 12, 16);
  ctx.fillRect(w.x + 5, w.y + 12, 12, 16);
  // Badan balok batu + bahu.
  ctx.fillStyle = body;
  ctx.fillRect(w.x - 20, w.y - 16, 40, 32);
  ctx.fillRect(w.x - 26, w.y - 20, 52, 10);
  // Lengan besar di sisi arah hadap.
  ctx.fillRect(w.x + dir * 20 - 5, w.y - 12, 11, 26);
  ctx.fillRect(w.x - dir * 20 - 6, w.y - 12, 11, 22);
  // Kepala batu + mata menyala.
  ctx.fillRect(w.x - 10, w.y - 34, 20, 16);
  circle(ctx, w.x + dir * 4 - 4, w.y - 26, 2.2, '#ffb300');
  circle(ctx, w.x + dir * 4 + 4, w.y - 26, 2.2, '#ffb300');
  // Inti oranye berdenyut di dada.
  const pulse = 1 + Math.sin(w.wander * 3) * 0.2;
  circle(ctx, w.x, w.y - 2, 6 * pulse, PALETTE.golemCore);
  circle(ctx, w.x, w.y - 2, 3 * pulse, '#ffe082');
  // Retakan batu.
  ctx.strokeStyle = 'rgba(38,50,56,0.6)'; ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(w.x - 12, w.y - 14); ctx.lineTo(w.x - 6, w.y - 4); ctx.lineTo(w.x - 11, w.y + 6);
  ctx.moveTo(w.x + 13, w.y - 10); ctx.lineTo(w.x + 8, w.y + 2);
  ctx.stroke();
  ctx.font = `bold 11px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = '#cfd8dc';
  ctx.fillText('GOLEM', w.x, w.y - 46);
}

function drawWolf(ctx, w, player) {
  const flash = w.hitFlash > 0;
  const body = flash ? '#ffffff' : (w.kind === 'alpha' ? '#263238' : w.kind === 'fast' ? '#546e7a' : '#78909c');
  const s = w.kind === 'alpha' ? 1.5 : w.kind === 'fast' ? 0.75 : 1;
  const dir = Math.sign(player.x - w.x) || 1;
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.ellipse(w.x, w.y, 20 * s, 12 * s, 0, 0, Math.PI * 2); ctx.fill();
  circle(ctx, w.x + dir * 18 * s, w.y - 6 * s, 9 * s, body);
  // Telinga + mata merah.
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(w.x + dir * 14 * s, w.y - 14 * s); ctx.lineTo(w.x + dir * 18 * s, w.y - 22 * s); ctx.lineTo(w.x + dir * 22 * s, w.y - 13 * s);
  ctx.closePath(); ctx.fill();
  circle(ctx, w.x + dir * 21 * s, w.y - 8 * s, 2.2 * s, '#ff1744');
  // Ekor.
  ctx.strokeStyle = body; ctx.lineWidth = 4 * s;
  ctx.beginPath(); ctx.moveTo(w.x - dir * 19 * s, w.y - 2); ctx.lineTo(w.x - dir * 30 * s, w.y - 10 * s); ctx.stroke();
  // Health bar digambar terpusat di drawEnemy untuk semua musuh.
  if (w.kind === 'alpha') {
    ctx.font = `bold 11px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = '#ff8a80';
    ctx.fillText('ALPHA', w.x, w.y - 36 * s);
  }
}

function drawPlayer(ctx, p, t) {
  const hurt = p.hurtCd > 0.35;
  // Jejak dodge (Fase 3): bayangan transparan di belakang saat roll.
  if (p.dodgeT > 0) {
    for (let i = 1; i <= 3; i++) {
      ctx.globalAlpha = 0.28 - i * 0.07;
      circle(ctx, p.x - p.dodgeDir.x * i * 13, p.y - p.dodgeDir.y * i * 13, 15, PALETTE.player);
    }
    ctx.globalAlpha = 1;
  }
  // Lentera / Lentera Abadi: lingkaran cahaya hangat di sekitar pemain + lentera di tangan.
  if (p.tools.lantern || hasRelic(p, 'eternal')) {
    const lr = (hasRelic(p, 'eternal') ? 150 : 95) + Math.sin(t * 5) * 7;
    const g = ctx.createRadialGradient(p.x, p.y, 6, p.x, p.y, lr);
    g.addColorStop(0, 'rgba(255,210,110,0.32)');
    g.addColorStop(1, 'rgba(255,210,110,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(p.x, p.y, lr, 0, Math.PI * 2); ctx.fill();
  }
  circle(ctx, p.x, p.y + 14, 14, 'rgba(0,0,0,0.25)');
  // Warna karakter mengikuti status effect dominan (v7): burn oranye, bleed merah,
  // poison hijau, slow biru — plus ikon efek di atas kepala.
  const domStatus = dominantStatus(p);
  const bodyCol = hurt ? '#ffffff' : domStatus ? STATUS_EFFECTS[domStatus].color : PALETTE.player;
  circle(ctx, p.x, p.y, 16, bodyCol);
  circle(ctx, p.x, p.y - 4, 10, '#ffe0b2');
  if (domStatus) {
    ctx.font = `15px ${FONT}`; ctx.textAlign = 'center';
    ctx.fillText(STATUS_EFFECTS[domStatus].icon, p.x, p.y - 26);
  }
  // Topi + arah hadap.
  ctx.fillStyle = PALETTE.playerDark;
  ctx.fillRect(p.x - 11, p.y - 15, 22, 6);
  circle(ctx, p.x + p.facing.x * 5, p.y - 4 + p.facing.y * 3, 2.4, '#263238');
  // Lentera di tangan (kotak kecil menyala di sisi karakter).
  if (p.tools.lantern || hasRelic(p, 'eternal')) {
    const lx = p.x + 15, ly = p.y + 8;
    ctx.fillStyle = '#4e342e'; ctx.fillRect(lx - 4, ly - 6, 8, 11);
    circle(ctx, lx, ly, 3.4, '#ffd54f');
    ctx.strokeStyle = '#4e342e'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(lx, ly - 7, 3, Math.PI, 0); ctx.stroke();
  }
  // Animasi serangan: ayunan senjata.
  if (p.attackAnim > 0) {
    ctx.strokeStyle = p.tools.spearStone ? '#b0bec5' : p.tools.spearWood ? '#8d6e63' : '#ffffff';
    ctx.lineWidth = 4;
    const ax = p.x + p.facing.x * 30, ay = p.y + p.facing.y * 30;
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(ax, ay); ctx.stroke();
    circle(ctx, ax, ay, 6, 'rgba(255,255,255,0.7)');
  }
  // Indikator gather.
  if (p.gatherTarget) {
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(p.x, p.y - 30, 10, -Math.PI / 2, -Math.PI / 2 + p.gatherProgress * Math.PI * 2); ctx.stroke();
  }
}

// Layer overlay malam di canvas terpisah: gelap di mana-mana kecuali lubang cahaya
// api unggun + lentera/pemain (destination-out hanya menghapus overlay, bukan dunia).
let nightLayer = null;
/** Overlay malam: gelap dengan lubang cahaya api/lentera + tint senja/fajar. */
export function drawNightOverlay(ctx, state, cam) {
  // Tint senja/fajar: gradasi oranye hangat memuncak di tengah transisi siang<->malam.
  let dusk = 0;
  if (state.phase === 'day' && state.phaseT > state.dayLen - 6) {
    dusk = Math.sin(((state.phaseT - (state.dayLen - 6)) / 6) * Math.PI);
  } else if (state.phase === 'night' && state.phaseT > state.nightLen - 5) {
    dusk = Math.sin(((state.phaseT - (state.nightLen - 5)) / 5) * Math.PI);
  }
  if (dusk > 0.02) {
    const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    g.addColorStop(0, `rgba(${PALETTE.dusk},${0.16 * dusk})`);
    g.addColorStop(0.6, `rgba(${PALETTE.dusk},${0.3 * dusk})`);
    g.addColorStop(1, `rgba(120,40,90,${0.22 * dusk})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
  const dark = state.darkness;
  if (dark <= 0.02) return;
  if (!nightLayer) {
    nightLayer = document.createElement('canvas');
    nightLayer.width = VIEW.width;
    nightLayer.height = VIEW.height;
  }
  const nctx = nightLayer.getContext('2d');
  nctx.setTransform(1, 0, 0, 1, 0, 0);
  nctx.clearRect(0, 0, VIEW.width, VIEW.height);
  nctx.globalCompositeOperation = 'source-over';
  nctx.fillStyle = `rgba(8,12,40,${0.68 * dark})`;
  nctx.fillRect(0, 0, VIEW.width, VIEW.height);
  nctx.globalCompositeOperation = 'destination-out';
  function light(wx, wy, r) {
    const sx = wx - cam.x, sy = wy - cam.y;
    const g = nctx.createRadialGradient(sx, sy, 10, sx, sy, r);
    g.addColorStop(0, 'rgba(0,0,0,0.98)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    nctx.fillStyle = g;
    nctx.beginPath(); nctx.arc(sx, sy, r, 0, Math.PI * 2); nctx.fill();
  }
  // Radius cahaya api berdenyut mengikuti api (state.time); Api Besar & Menara Api memperluas.
  // Api padam tidak bercahaya; fuel rendah = cahaya menyusut (Fase 2). Kabut memangkas (Fase 5).
  const flicker = 1 + Math.sin(state.time * 7) * 0.06;
  const fogMul = state.weather === 'fog' ? FOG_LIGHT_MUL : 1;
  for (const s of state.structures) {
    if (s.kind === 'campfire' && fireLit(s)) light(s.x, s.y, 205 * state.player.fireMul * flicker * fireFuelFactor(s) * fogMul);
    if (s.kind === 'menara' && fireLit(s)) light(s.x, s.y - 44, 320 * flicker * fireFuelFactor(s) * fogMul);
  }
  light(state.player.x, state.player.y, playerLightRadius(state.player) * flicker * fogMul);
  nctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(nightLayer, 0, 0);
  // Bintang saat malam.
  if (dark > 0.5) {
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 30; i++) {
      const sx = (i * 211) % VIEW.width, sy = (i * 97) % 180;
      ctx.fillRect(sx, sy, 2, 2);
    }
  }
}

/** HUD lengkap: health/hunger, inventory, relic, misi, biome, status effect, boss bar, hotbar, minimap. */
export function drawHUD(ctx, state) {
  const p = state.player;
  // Panel kiri atas (ringkas v7d): Health + Hunger + Hari/Malam + Bintang + indikator dodge.
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 10, 10, 252, 106, 9); ctx.fill();
  ctx.strokeStyle = PALETTE.panelBorder; ctx.lineWidth = 2;
  roundRect(ctx, 10, 10, 252, 106, 9); ctx.stroke();
  bar(ctx, 20, 18, 182, 13, p.hp / p.maxHp, PALETTE.health, `❤ Health ${Math.ceil(p.hp)}/${p.maxHp}`);
  bar(ctx, 20, 35, 182, 13, p.hunger / p.maxHunger, PALETTE.hunger, `🍖 Hunger ${Math.ceil(p.hunger)}`);
  // Jam fase sebagai bar tipis di bawah Hunger (pengganti kotak kuning besar lama).
  const pct = state.phase === 'day' ? state.phaseT / state.dayLen : state.phaseT / state.nightLen;
  ctx.fillStyle = '#37474f'; ctx.fillRect(20, 52, 182, 4);
  ctx.fillStyle = state.phase === 'day' ? '#ffd54f' : '#5c6bc0';
  ctx.fillRect(20, 52, 182 * Math.max(0, Math.min(1, pct)), 4);
  ctx.font = `bold 13px ${FONT}`; ctx.textAlign = 'left'; ctx.fillStyle = PALETTE.text;
  const phase = state.phase === 'day' ? `☀ Hari ${state.dayNumber}` : `🌙 Malam ${state.nightNumber}`;
  const weatherTxt = state.storm ? '  ⛈ BADAI!' : state.weather === 'rain' ? '  🌧 Hujan' : state.weather === 'fog' ? '  🌫 Kabut' : '';
  ctx.fillText(phase + weatherTxt, 20, 70);
  ctx.font = `10.5px ${FONT}`; ctx.fillStyle = PALETTE.muted;
  ctx.fillText(state.phase === 'day' ? 'Kumpulkan & bangun sebelum malam!' : 'Bertahan! Jaga api unggun!', 20, 83);
  ctx.font = `bold 12px ${FONT}`; ctx.fillStyle = '#ffd54f';
  ctx.fillText(`⭐ Bintang: ${state.meta ? state.meta.stars : 0}`, 20, 98);
  ctx.font = `10px ${FONT}`; ctx.fillStyle = PALETTE.muted;
  ctx.fillText('T = Workshop', 112, 98);
  ctx.fillText(isMuted() ? '🔇 M = Suara' : '🔊 M = Suara', 184, 98);
  // Indikator dodge (Fase 3): bar penuh = siap, terisi ulang selama cooldown.
  const dodgePct = p.dodgeCd > 0 ? 1 - p.dodgeCd / DODGE_COOLDOWN : 1;
  ctx.font = `10px ${FONT}`; ctx.fillStyle = PALETTE.muted;
  ctx.fillText(isTouchDevice ? '💨 HINDAR' : '💨 SHIFT Hindar', 20, 111);
  ctx.fillStyle = '#37474f'; ctx.fillRect(108, 104, 64, 6);
  ctx.fillStyle = dodgePct >= 1 ? '#4fc3f7' : '#546e7a';
  ctx.fillRect(108, 104, 64 * Math.max(0, Math.min(1, dodgePct)), 6);
  ctx.fillStyle = dodgePct >= 1 ? '#4fc3f7' : PALETTE.muted;
  ctx.fillText(dodgePct >= 1 ? 'SIAP' : '...', 176, 111);
  // Slot relic di bawah panel kiri (3 slot, diperkecil v7d) + label supaya jelas
  // ini slot item yang terisi saat pemain mengambil relic (drop Alpha/Boss).
  ctx.font = `bold 9px ${FONT}`; ctx.textAlign = 'left'; ctx.fillStyle = '#ffe082';
  ctx.fillText('✨ RELIC (maks 3)', 10, 128);
  for (let i = 0; i < 3; i++) {
    const x = 10 + i * 51, y = 134;
    const relic = RELICS.find((r) => r.id === p.relics[i]);
    ctx.fillStyle = relic ? 'rgba(62,39,35,0.92)' : 'rgba(20,26,34,0.7)';
    roundRect(ctx, x, y, 46, 40, 7); ctx.fill();
    ctx.strokeStyle = relic ? '#ffd54f' : '#455a64'; ctx.lineWidth = 1.5;
    roundRect(ctx, x, y, 46, 40, 7); ctx.stroke();
    ctx.textAlign = 'center';
    if (relic) {
      ctx.font = `16px ${FONT}`; ctx.fillStyle = '#ffffff';
      ctx.fillText(relic.icon, x + 23, y + 19);
      ctx.font = `7.5px ${FONT}`; ctx.fillStyle = '#ffe082';
      ctx.fillText(relic.name, x + 23, y + 33);
    } else {
      ctx.font = `10px ${FONT}`; ctx.fillStyle = '#90a4ae';
      ctx.fillText('relic', x + 23, y + 17);
      ctx.font = `8px ${FONT}`; ctx.fillStyle = '#607d8b';
      ctx.fillText('(kosong)', x + 23, y + 29);
    }
  }
  // Panel kanan atas: Inventory (dengan kapasitas tas; Peti menambah +10).
  const chests = state.structures.filter((s) => s.kind === 'chest').length;
  const cap = BASE_CAPACITY + chests * 10;
  const total = p.inv.wood + p.inv.berry + p.inv.stone + p.inv.meat + p.inv.cooked + (p.inv.iron || 0);
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, VIEW.width - 262, 10, 252, 124, 9); ctx.fill();
  ctx.strokeStyle = PALETTE.panelBorder;
  roundRect(ctx, VIEW.width - 262, 10, 252, 124, 9); ctx.stroke();
  ctx.textAlign = 'left';
  ctx.font = `bold 12.5px ${FONT}`; ctx.fillStyle = PALETTE.text;
  ctx.fillText(`🎒 INVENTORY  ${total}/${cap}   ⛏ Besi ${p.inv.iron || 0}`, VIEW.width - 250, 28);
  ctx.font = `13px ${FONT}`;
  ctx.fillText(`🪵 Kayu  ${p.inv.wood}`, VIEW.width - 250, 49);
  ctx.fillText(`🫐 Beri  ${p.inv.berry}`, VIEW.width - 138, 49);
  ctx.fillText(`🪨 Batu  ${p.inv.stone}`, VIEW.width - 250, 69);
  ctx.fillText(`🩹 Perban ${p.bandages}`, VIEW.width - 138, 69);
  ctx.fillText(`🥩 Daging ${p.inv.meat}`, VIEW.width - 250, 89);
  ctx.fillText(`🍳 Matang ${p.inv.cooked}`, VIEW.width - 138, 89);
  ctx.font = `10.5px ${FONT}`; ctx.fillStyle = PALETTE.muted;
  const tools = [p.tools.axe ? 'Kapak✓' : 'Kapak–', p.tools.spearIron ? 'T.Besi✓' : p.tools.spearStone ? 'T.Batu✓' : p.tools.spearWood ? 'T.Kayu✓' : 'Tombak–', p.tools.lantern ? 'Lentera✓' : 'Lentera–', p.tools.panci ? 'Panci✓' : 'Panci–', p.tools.armor ? 'Zirah✓' : 'Zirah–'].join('  ');
  ctx.fillText(tools, VIEW.width - 250, 105);
  // Bar durability kecil untuk Kapak & Tombak (Fase 2): hijau->merah saat hampir rusak.
  const durTools = [
    { id: 'axe', label: '🪓', x: VIEW.width - 250 },
    { id: p.tools.spearIron ? 'spearIron' : p.tools.spearStone ? 'spearStone' : 'spearWood', label: '🔱', x: VIEW.width - 138 },
  ];
  ctx.font = `9.5px ${FONT}`;
  for (const dt2 of durTools) {
    const owned = p.tools[dt2.id];
    const max = TOOL_DURABILITY[dt2.id] || 1;
    const pct = owned ? Math.max(0, (p.durability[dt2.id] || 0) / max) : 0;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(dt2.label, dt2.x, 119);
    ctx.fillStyle = '#37474f'; ctx.fillRect(dt2.x + 15, 113, 56, 5);
    ctx.fillStyle = !owned ? '#455a64' : pct < 0.25 ? '#ef5350' : pct < 0.5 ? '#ffb300' : '#66bb6a';
    ctx.fillRect(dt2.x + 15, 113, 56 * pct, 5);
  }
  // Tracker misi harian di bawah panel inventory: tujuan + cara + progres (v7d diperjelas).
  if (state.quest) {
    const q = state.quest;
    const qx = VIEW.width - 262, qy = 140;
    ctx.fillStyle = q.done ? 'rgba(46,125,50,0.92)' : PALETTE.panel;
    roundRect(ctx, qx, qy, 252, 54, 9); ctx.fill();
    ctx.strokeStyle = q.done ? '#a5d6a7' : PALETTE.panelBorder; ctx.lineWidth = 1.5;
    roundRect(ctx, qx, qy, 252, 54, 9); ctx.stroke();
    ctx.font = `bold 11px ${FONT}`; ctx.fillStyle = '#ffd54f'; ctx.textAlign = 'left';
    ctx.fillText('🎯 MISI HARIAN  (+1 ⭐)', qx + 12, qy + 15);
    // Progres di kanan judul: angka untuk misi hitung, status aman/kena untuk tanpa-hit.
    ctx.font = `bold 11px ${FONT}`; ctx.fillStyle = '#ffffff'; ctx.textAlign = 'right';
    const progTxt = q.done ? 'SELESAI ✓'
      : q.def.stat === 'nodamage' ? (state.damageTonight ? '✗ kena hit' : '✓ aman')
      : `${Math.min(q.progress, q.def.target)}/${q.def.target}`;
    ctx.fillText(progTxt, qx + 240, qy + 15);
    ctx.textAlign = 'left';
    ctx.font = `12px ${FONT}`; ctx.fillStyle = '#ffffff';
    const qname = q.def.name.replace('{n}', q.def.target);
    ctx.fillText(q.done ? `✅ ${qname} — Selesai!` : qname, qx + 12, qy + 31);
    ctx.font = `10.5px ${FONT}`; ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`Cara: ${q.def.how || ''}`, qx + 12, qy + 46);
  }
  // Bawah: kontrol (strip dipadatkan v7d, semua tombol tetap tercantum).
  ctx.fillStyle = 'rgba(20,26,34,0.75)';
  roundRect(ctx, 10, VIEW.height - 30, VIEW.width - 20, 22, 7); ctx.fill();
  ctx.font = `11px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = PALETTE.text;
  // Bar kontrol bawah: teks keyboard di desktop, teks tombol sentuh di HP.
  ctx.fillText(isTouchDevice
    ? 'Joystick Gerak • AMBIL Gather • SERANG • HINDAR • BERI/DAGING Makan • PERBAN • CRAFT • WORKSHOP • JEDA'
    : 'WASD Gerak • E Gather • SPACE Serang • SHIFT Hindar • Q Beri • R Daging/Masak • F Perban • B Craft • T Workshop • P Jeda • M Suara', VIEW.width / 2, VIEW.height - 15);
  // Prompt gather (di atas hotbar).
  if (state.prompt) {
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 4;
    ctx.strokeText(state.prompt, VIEW.width / 2, VIEW.height - 82);
    ctx.fillText(state.prompt, VIEW.width / 2, VIEW.height - 82);
  }
  // Pesan tengah (hari baru / malam tiba): fade-in cepat, tahan, fade-out di akhir.
  if (state.bannerT > 0) {
    const elapsed = 3 - state.bannerT;
    const alpha = Math.min(1, elapsed / 0.3, state.bannerT / 0.7);
    const scale = 1 + Math.max(0, 0.25 - elapsed * 0.8) * 0.4;
    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.translate(VIEW.width / 2, 228);
    ctx.scale(scale, scale);
    ctx.font = `bold 34px ${FONT}`;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = 'rgba(0,0,0,0.65)'; ctx.lineWidth = 6;
    ctx.strokeText(state.banner, 0, 0);
    ctx.fillText(state.banner, 0, 0);
    ctx.restore();
  }
  // Pill biome aktif (v7): tengah atas, di antara dua panel HUD.
  const bd = biomeDef(state.biome || biomeAt(p.x, p.y));
  ctx.fillStyle = 'rgba(20,26,34,0.85)';
  roundRect(ctx, VIEW.width / 2 - 66, 10, 132, 24, 12); ctx.fill();
  ctx.strokeStyle = '#a5d6a7'; ctx.lineWidth = 1.5;
  roundRect(ctx, VIEW.width / 2 - 66, 10, 132, 24, 12); ctx.stroke();
  ctx.font = `bold 12px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = '#e8f5e9';
  ctx.fillText(`${bd.icon} ${bd.name.toUpperCase()}`, VIEW.width / 2, 26);
  // Petunjuk langkah pertama (v7e, tutorial dalam game): hanya run segar hari 1,
  // maju mengikuti state asli (kayu terkumpul → api unggun → makan beri → pagar),
  // lalu hilang sendiri setelah semua langkah selesai.
  if (state.dayNumber === 1 && state.nightsSurvived === 0) {
    const hasFire = state.structures.some((s) => s.kind === 'campfire');
    const hasFence = state.structures.some((s) => s.kind === 'fence' || s.kind === 'wall');
    let hint = null;
    if (p.stats.woodGathered < 3) hint = `📖 Langkah 1/4: Tahan E di dekat pohon untuk ambil Kayu (${p.stats.woodGathered}/3)`;
    else if (!hasFire) hint = '📖 Langkah 2/4: Tekan B, buat Api Unggun (3 Kayu + 2 Batu)';
    else if (p.stats.berriesEaten < 1) hint = '📖 Langkah 3/4: Ambil Beri dari semak, lalu tekan Q untuk makan';
    else if (!hasFence) hint = '📖 Langkah 4/4: Bangun Pagar Kayu sebelum malam (tekan B)';
    if (hint) {
      ctx.font = `bold 12.5px ${FONT}`;
      const hw = ctx.measureText(hint).width + 28;
      ctx.fillStyle = 'rgba(13,33,55,0.88)';
      roundRect(ctx, VIEW.width / 2 - hw / 2, 40, hw, 24, 12); ctx.fill();
      ctx.strokeStyle = '#81d4fa'; ctx.lineWidth = 1.5;
      roundRect(ctx, VIEW.width / 2 - hw / 2, 40, hw, 24, 12); ctx.stroke();
      ctx.fillStyle = '#e1f5fe'; ctx.textAlign = 'center';
      ctx.fillText(hint, VIEW.width / 2, 56);
    }
  }
  // Chip status effect aktif (v7): ikon + sisa detik, bertumpuk di bawah slot relic.
  if (p.effects) {
    let chipY = 180;
    for (const id of Object.keys(STATUS_EFFECTS)) {
      if (p.effects[id] <= 0) continue;
      const def = STATUS_EFFECTS[id];
      ctx.fillStyle = 'rgba(20,26,34,0.9)';
      roundRect(ctx, 10, chipY, 104, 22, 6); ctx.fill();
      ctx.strokeStyle = def.color; ctx.lineWidth = 1.5;
      roundRect(ctx, 10, chipY, 104, 22, 6); ctx.stroke();
      ctx.font = `bold 11px ${FONT}`; ctx.textAlign = 'left'; ctx.fillStyle = '#ffffff';
      ctx.fillText(`${def.icon} ${def.name} ${Math.ceil(p.effects[id])}s`, 17, chipY + 15);
      chipY += 26;
    }
  }
  // Health bar Boss Beruang Raja (v7): besar di atas tengah layar + nama + fase.
  const boss = state.wolves.find((w) => w.kind === 'boss' && !w.dead);
  if (boss) {
    const bw = 300, bx = VIEW.width / 2 - bw / 2, by = 44;
    ctx.fillStyle = 'rgba(20,10,10,0.88)';
    roundRect(ctx, bx - 8, by - 6, bw + 16, 46, 10); ctx.fill();
    ctx.strokeStyle = boss.phase === 2 ? '#ff7043' : '#ffd54f'; ctx.lineWidth = 2;
    roundRect(ctx, bx - 8, by - 6, bw + 16, 46, 10); ctx.stroke();
    ctx.font = `bold 13px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = '#ffd54f';
    ctx.fillText(`👑 BERUANG RAJA${boss.phase === 2 ? ' — FASE 2 🔥' : ''}`, VIEW.width / 2, by + 11);
    const pct = Math.max(0, boss.hp / boss.maxHp);
    ctx.fillStyle = '#37474f'; ctx.fillRect(bx, by + 17, bw, 12);
    ctx.fillStyle = boss.phase === 2 ? '#ff7043' : '#ef5350'; ctx.fillRect(bx, by + 17, bw * pct, 12);
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(bx, by + 17, bw * pct, 4);
    ctx.font = `bold 10px ${FONT}`; ctx.fillStyle = '#ffffff';
    ctx.fillText(`${Math.ceil(boss.hp)} / ${boss.maxHp}`, VIEW.width / 2, by + 27);
  }
  drawHotbar(ctx, state);
  drawMinimap(ctx, state);
}

// Hotbar item (v7): slot konsumsi + alat di bawah tengah layar, bisa diklik/disentuh.
// Klik slot = aksi tombol keyboard yang sama (Q/R/F). Geometri diekspor untuk main.js.
export const HOTBAR = { y: VIEW.height - 74, w: 46, h: 36, gap: 5, count: 6 };
HOTBAR.x0 = Math.round((VIEW.width - (HOTBAR.count * HOTBAR.w + (HOTBAR.count - 1) * HOTBAR.gap)) / 2);
const HOTBAR_SLOTS = [
  { id: 'berry', icon: '🫐', label: 'Q' },
  { id: 'meat', icon: '🥩', label: 'R' },
  { id: 'cooked', icon: '🍳', label: 'R' },
  { id: 'bandage', icon: '🩹', label: 'F' },
  { id: 'axe', icon: '🪓', label: '' },
  { id: 'weapon', icon: '🔱', label: '' },
];
export function hotbarClick(mx, my) {
  for (let i = 0; i < HOTBAR_SLOTS.length; i++) {
    const x = HOTBAR.x0 + i * (HOTBAR.w + HOTBAR.gap);
    if (mx >= x && mx <= x + HOTBAR.w && my >= HOTBAR.y && my <= HOTBAR.y + HOTBAR.h) return HOTBAR_SLOTS[i].id;
  }
  return null;
}
function drawHotbar(ctx, state) {
  const p = state.player;
  const weaponId = p.tools.swordIron ? 'swordIron' : p.tools.spearIron ? 'spearIron' : p.tools.spearStone ? 'spearStone' : 'spearWood';
  const counts = {
    berry: p.inv.berry, meat: p.inv.meat, cooked: p.inv.cooked, bandage: p.bandages,
  };
  HOTBAR_SLOTS.forEach((slot, i) => {
    const x = HOTBAR.x0 + i * (HOTBAR.w + HOTBAR.gap);
    const isTool = slot.id === 'axe' || slot.id === 'weapon';
    const toolId = slot.id === 'axe' ? 'axe' : weaponId;
    const owned = isTool ? p.tools[toolId] : counts[slot.id] > 0;
    ctx.fillStyle = owned ? 'rgba(38,50,56,0.92)' : 'rgba(20,26,34,0.65)';
    roundRect(ctx, x, HOTBAR.y, HOTBAR.w, HOTBAR.h, 7); ctx.fill();
    ctx.strokeStyle = owned ? '#ffd54f' : '#455a64'; ctx.lineWidth = 1.5;
    roundRect(ctx, x, HOTBAR.y, HOTBAR.w, HOTBAR.h, 7); ctx.stroke();
    ctx.textAlign = 'center';
    ctx.font = `15px ${FONT}`; ctx.fillStyle = '#ffffff';
    ctx.fillText(slot.icon, x + HOTBAR.w / 2, HOTBAR.y + 17);
    ctx.font = `bold 10px ${FONT}`;
    if (isTool) {
      const max = TOOL_DURABILITY[toolId] || 1;
      const pct = owned ? Math.max(0, (p.durability[toolId] || 0) / max) : 0;
      ctx.fillStyle = '#37474f'; ctx.fillRect(x + 6, HOTBAR.y + 25, HOTBAR.w - 12, 4);
      ctx.fillStyle = !owned ? '#455a64' : pct < 0.25 ? '#ef5350' : pct < 0.5 ? '#ffb300' : '#66bb6a';
      ctx.fillRect(x + 6, HOTBAR.y + 25, (HOTBAR.w - 12) * pct, 4);
    } else {
      ctx.fillStyle = owned ? '#ffffff' : '#607d8b';
      ctx.fillText(`${counts[slot.id]} ${slot.label}`, x + HOTBAR.w / 2, HOTBAR.y + 30);
    }
  });
}

// Minimap pojok kiri bawah: pulau, sumber daya, api unggun, serigala, pemain.
const MINI = { x: 10, w: 136, h: 98 };
function drawMinimap(ctx, state) {
  const mx = MINI.x, my = VIEW.height - 30 - 6 - MINI.h;
  const sx = (wx) => mx + (wx / WORLD.width) * MINI.w;
  const sy = (wy) => my + (wy / WORLD.height) * MINI.h;
  ctx.fillStyle = 'rgba(13,40,60,0.82)';
  roundRect(ctx, mx, my, MINI.w, MINI.h, 8); ctx.fill();
  ctx.strokeStyle = PALETTE.panelBorder; ctx.lineWidth = 1.6;
  roundRect(ctx, mx, my, MINI.w, MINI.h, 8); ctx.stroke();
  // Pulau.
  ctx.fillStyle = 'rgba(126,200,80,0.85)';
  ctx.beginPath();
  ctx.ellipse(sx(WORLD.cx), sy(WORLD.cy), (WORLD.rx / WORLD.width) * MINI.w, (WORLD.ry / WORLD.height) * MINI.h, 0, 0, Math.PI * 2);
  ctx.fill();
  // Petak biome di minimap (v7): Gunung abu di timur laut, Rawa teal di selatan.
  ctx.fillStyle = 'rgba(144,164,174,0.9)';
  ctx.beginPath();
  ctx.ellipse(sx(WORLD.cx + WORLD.rx * 0.52), sy(WORLD.cy - WORLD.ry * 0.42), (WORLD.rx * 0.52 / WORLD.width) * MINI.w, (WORLD.ry * 0.5 / WORLD.height) * MINI.h, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,150,136,0.85)';
  ctx.beginPath();
  ctx.ellipse(sx(WORLD.cx + WORLD.rx * 0.28), sy(WORLD.cy + WORLD.ry * 0.58), (WORLD.rx * 0.62 / WORLD.width) * MINI.w, (WORLD.ry * 0.42 / WORLD.height) * MINI.h, 0.15, 0, Math.PI * 2);
  ctx.fill();
  // Sumber daya sebagai titik kecil (pohon hijau tua, beri merah, batu abu, besi oranye).
  for (const r of state.world.resources) {
    if (!r.alive) continue;
    ctx.fillStyle = r.kind === 'tree' ? 'rgba(27,94,32,0.9)' : r.kind === 'berry' ? 'rgba(229,57,53,0.9)' : r.kind === 'iron' ? 'rgba(255,138,101,0.95)' : 'rgba(200,200,200,0.85)';
    ctx.fillRect(sx(r.x) - 1, sy(r.y) - 1, 2, 2);
  }
  // Bangunan: api/menara oranye, peti kuning, jebakan abu, pagar/dinding cokelat.
  for (const s of state.structures) {
    ctx.fillStyle = (s.kind === 'campfire' || s.kind === 'menara') ? '#ff7043' : s.kind === 'chest' ? '#ffd54f' : s.kind === 'trap' ? '#b0bec5' : '#a1887f';
    const sz = (s.kind === 'campfire' || s.kind === 'menara') ? 5 : 3.4;
    ctx.fillRect(sx(s.x) - sz / 2, sy(s.y) - sz / 2, sz, sz);
  }
  // Supply drop (kuning) & pedagang (ungu) di minimap (Fase 5).
  for (const pk of state.pickups || []) {
    if (pk.kind === 'crate') circle(ctx, sx(pk.x), sy(pk.y), 3.4, '#ffd54f');
  }
  if (state.trader) circle(ctx, sx(state.trader.x), sy(state.trader.y), 3.4, '#ce93d8');
  // Musuh: merah (Boss paling besar + mahkota kuning), kelelawar ungu, ular hijau, golem abu.
  for (const w of state.wolves) {
    if (w.kind === 'bat') circle(ctx, sx(w.x), sy(w.y), 2.2, '#b39ddb');
    else if (w.kind === 'ular') circle(ctx, sx(w.x), sy(w.y), 2.4, '#66bb6a');
    else if (w.kind === 'golem') circle(ctx, sx(w.x), sy(w.y), 3.6, '#90a4ae');
    else if (w.kind === 'boss') {
      circle(ctx, sx(w.x), sy(w.y), 6, '#ffd54f');
      circle(ctx, sx(w.x), sy(w.y), 4.2, '#ff1744');
    } else circle(ctx, sx(w.x), sy(w.y), w.kind === 'bear' ? 5 : w.kind === 'alpha' ? 4 : 2.6, '#ff1744');
  }
  // Pemain: titik kuning berbingkai putih.
  const p = state.player;
  circle(ctx, sx(p.x), sy(p.y), 3.8, '#ffffff');
  circle(ctx, sx(p.x), sy(p.y), 2.8, PALETTE.player);
  ctx.font = `bold 9px ${FONT}`; ctx.textAlign = 'left'; ctx.fillStyle = '#ffffff';
  ctx.fillText('🗺 PETA', mx + 6, my + 12);
}

function bar(ctx, x, y, w, h, pct, color, label) {
  ctx.fillStyle = '#37474f'; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color; ctx.fillRect(x, y, w * Math.max(0, Math.min(1, pct)), h);
  ctx.font = `bold 11px ${FONT}`; ctx.textAlign = 'left'; ctx.fillStyle = '#ffffff';
  ctx.fillText(label, x + 5, y + h - 2);
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
