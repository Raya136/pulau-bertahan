// BiomeSystem (v7): 3 biome pulau — Hutan (tengah/barat), Rawa (selatan),
// Gunung (timur laut). Menentukan biome dari posisi, memberi label HUD/minimap,
// dan menjadi acuan penempatan resource khas (Besi di Gunung, beri lebat di Rawa)
// serta spawn musuh khas biome (Ular dari Rawa, Golem dari Gunung).
import { BIOMES, WORLD } from './config.js';

/** Nama biome di titik (x,y) dunia: 'hutan' | 'rawa' | 'gunung'. */
export function biomeAt(x, y) {
  const nx = (x - WORLD.cx) / WORLD.rx;
  const ny = (y - WORLD.cy) / WORLD.ry;
  if (nx > 0.22 && ny < -0.12) return 'gunung'; // dataran tinggi timur laut
  if (ny > 0.32 && nx > -0.25) return 'rawa'; // dataran rendah selatan/tenggara
  return 'hutan';
}

/** Definisi tampilan biome (nama, ikon, warna tanah) dari CONFIG. */
export function biomeDef(id) {
  return BIOMES[id] || BIOMES.hutan;
}

/** Titik acak di tepi pulau dalam biome tertentu (untuk spawn musuh khas biome). */
export function biomeEdgePos(rng, biomeId) {
  for (let i = 0; i < 40; i++) {
    const a = rng.range(0, Math.PI * 2);
    const x = WORLD.cx + Math.cos(a) * (WORLD.rx - 80);
    const y = WORLD.cy + Math.sin(a) * (WORLD.ry - 80);
    if (biomeAt(x, y) === biomeId) return { x, y };
  }
  // Cadangan: sudut yang pasti masuk biome tujuan.
  if (biomeId === 'gunung') return { x: WORLD.cx + WORLD.rx * 0.62, y: WORLD.cy - WORLD.ry * 0.55 };
  if (biomeId === 'rawa') return { x: WORLD.cx + WORLD.rx * 0.3, y: WORLD.cy + WORLD.ry * 0.72 };
  return { x: WORLD.cx - WORLD.rx * 0.6, y: WORLD.cy };
}
