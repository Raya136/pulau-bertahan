// Dunia pulau: generasi pohon/semak beri/batu/node Besi, batas pulau (elips),
// respawn sumber daya, dan penanda biome per resource (v7, BiomeSystem di biome.js).
import { IRON_NODE_COUNT, WORLD } from './config.js';
import { biomeAt } from './biome.js';

export function insideIsland(x, y, margin = 0) {
  const dx = (x - WORLD.cx) / (WORLD.rx - margin);
  const dy = (y - WORLD.cy) / (WORLD.ry - margin);
  return dx * dx + dy * dy <= 1;
}

export function clampToIsland(ent, margin = 30) {
  if (insideIsland(ent.x, ent.y, margin)) return;
  // Tarik kembali ke tepi elips.
  const dx = ent.x - WORLD.cx, dy = ent.y - WORLD.cy;
  const rx = WORLD.rx - margin, ry = WORLD.ry - margin;
  const d = Math.sqrt((dx * dx) / (rx * rx) + (dy * dy) / (ry * ry)) || 1;
  ent.x = WORLD.cx + dx / d;
  ent.y = WORLD.cy + dy / d;
}

function scatter(rng, count, minGap, placed) {
  const out = [];
  let guard = 0;
  while (out.length < count && guard < count * 60) {
    guard++;
    const x = rng.range(WORLD.cx - WORLD.rx + 70, WORLD.cx + WORLD.rx - 70);
    const y = rng.range(WORLD.cy - WORLD.ry + 70, WORLD.cy + WORLD.ry - 70);
    if (!insideIsland(x, y, 60)) continue;
    if (Math.hypot(x - WORLD.cx, y - WORLD.cy) < 120) continue; // area spawn bersih
    let ok = true;
    for (const p of placed.concat(out)) {
      if (Math.hypot(x - p.x, y - p.y) < minGap) { ok = false; break; }
    }
    if (ok) out.push({ x, y });
  }
  return out;
}

// Sebar titik hanya di dalam biome tertentu (node Besi di Gunung, beri lebat di Rawa).
function scatterInBiome(rng, count, minGap, placed, biomeId) {
  const out = [];
  let guard = 0;
  while (out.length < count && guard < count * 200) {
    guard++;
    const x = rng.range(WORLD.cx - WORLD.rx + 70, WORLD.cx + WORLD.rx - 70);
    const y = rng.range(WORLD.cy - WORLD.ry + 70, WORLD.cy + WORLD.ry - 70);
    if (!insideIsland(x, y, 60)) continue;
    if (biomeAt(x, y) !== biomeId) continue;
    if (Math.hypot(x - WORLD.cx, y - WORLD.cy) < 120) continue;
    let ok = true;
    for (const p of placed.concat(out)) {
      if (Math.hypot(x - p.x, y - p.y) < minGap) { ok = false; break; }
    }
    if (ok) out.push({ x, y });
  }
  return out;
}

/** Buat pulau: 55 pohon, 26 beri (10 di Rawa), 30 batu, 10 node Besi (Gunung), 90 dekor. */
export function createWorld(rng) {
  const placed = [];
  // variant: variasi warna deterministik per indeks (tanpa menggeser urutan rng).
  // biome: diturunkan dari posisi (BiomeSystem) untuk pewarnaan & resource khas.
  const trees = scatter(rng, 55, 70, placed).map((p, i) => ({ id: 't' + i, kind: 'tree', x: p.x, y: p.y, hp: 3, maxHp: 3, alive: true, respawn: 0, size: rng.range(0.85, 1.2), variant: i % 3, biome: biomeAt(p.x, p.y) }));
  placed.push(...trees);
  // Beri: 10 semak ekstra dipusatkan di Rawa (biome basah subur), sisanya menyebar.
  const berriesRawa = scatterInBiome(rng, 10, 60, placed, 'rawa');
  placed.push(...berriesRawa);
  const berriesRest = scatter(rng, 16, 60, placed);
  const berries = berriesRawa.concat(berriesRest).map((p, i) => ({ id: 'b' + i, kind: 'berry', x: p.x, y: p.y, hp: 2, maxHp: 2, alive: true, respawn: 0, size: 1, variant: i % 2, biome: biomeAt(p.x, p.y) }));
  placed.push(...berries);
  const stones = scatter(rng, 30, 60, placed).map((p, i) => ({ id: 's' + i, kind: 'stone', x: p.x, y: p.y, hp: 3, maxHp: 3, alive: true, respawn: 0, size: rng.range(0.8, 1.15), variant: i % 3, biome: biomeAt(p.x, p.y) }));
  placed.push(...stones);
  // Node Besi (v7): langka, hanya di biome Gunung; bahan craft tier Besi.
  const irons = scatterInBiome(rng, IRON_NODE_COUNT, 60, placed, 'gunung').map((p, i) => ({ id: 'i' + i, kind: 'iron', x: p.x, y: p.y, hp: 4, maxHp: 4, alive: true, respawn: 0, size: rng.range(0.9, 1.15), variant: i % 2, biome: 'gunung' }));
  placed.push(...irons);
  const decor = scatter(rng, 90, 40, placed).map((p) => ({ x: p.x, y: p.y, r: rng.range(4, 12), biome: biomeAt(p.x, p.y) }));
  return { trees, berries, stones, irons, decor, resources: [...trees, ...berries, ...stones, ...irons] };
}

export function stepWorld(world, dt) {
  for (const r of world.resources) {
    if (!r.alive) {
      r.respawn -= dt;
      if (r.respawn <= 0) { r.alive = true; r.hp = r.maxHp; }
    }
  }
}

export function nearestResource(world, x, y, maxDist) {
  let best = null, bestD = maxDist;
  for (const r of world.resources) {
    if (!r.alive) continue;
    const d = Math.hypot(r.x - x, r.y - y);
    if (d < bestD) { bestD = d; best = r; }
  }
  return best;
}
