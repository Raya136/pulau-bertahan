// Dunia pulau: generasi pohon/semak beri/batu, batas pulau (elips), dan respawn sumber daya.
import { WORLD } from './config.js';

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

export function createWorld(rng) {
  const placed = [];
  // variant: variasi warna deterministik per indeks (tanpa menggeser urutan rng).
  const trees = scatter(rng, 55, 70, placed).map((p, i) => ({ id: 't' + i, kind: 'tree', x: p.x, y: p.y, hp: 3, maxHp: 3, alive: true, respawn: 0, size: rng.range(0.85, 1.2), variant: i % 3 }));
  placed.push(...trees);
  const berries = scatter(rng, 26, 60, placed).map((p, i) => ({ id: 'b' + i, kind: 'berry', x: p.x, y: p.y, hp: 2, maxHp: 2, alive: true, respawn: 0, size: 1, variant: i % 2 }));
  placed.push(...berries);
  const stones = scatter(rng, 30, 60, placed).map((p, i) => ({ id: 's' + i, kind: 'stone', x: p.x, y: p.y, hp: 3, maxHp: 3, alive: true, respawn: 0, size: rng.range(0.8, 1.15), variant: i % 3 }));
  const decor = scatter(rng, 90, 40, placed).map((p) => ({ x: p.x, y: p.y, r: rng.range(4, 12) }));
  return { trees, berries, stones, decor, resources: [...trees, ...berries, ...stones] };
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
