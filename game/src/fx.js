// Efek partikel (Fase 1): debu gather, percikan hit, bara api unggun, ledakan
// kecil saat musuh kalah. Partikel disimpan di state.particles, dibatasi jumlahnya
// supaya tetap 60 FPS. Digambar di atas dunia, di bawah teks melayang.

const MAX_PARTICLES = 320;

function push(state, p) {
  if (state.particles.length >= MAX_PARTICLES) state.particles.shift();
  state.particles.push(p);
}

function rand(a, b) { return a + Math.random() * (b - a); }

// Ledakan partikel di titik (x,y). kind: 'dust' | 'spark' | 'burst' | 'heal'
export function spawnBurst(state, x, y, kind, n = 8) {
  const conf = {
    dust: { colors: ['#d7ccc8', '#bcaaa4', '#a1887f'], speed: [20, 70], size: [2, 4.5], life: [0.3, 0.6], grav: 60 },
    spark: { colors: ['#ffd54f', '#ffb300', '#ffffff'], speed: [60, 170], size: [1.6, 3.2], life: [0.15, 0.35], grav: 160 },
    burst: { colors: ['#ef5350', '#ff8a80', '#ffd54f', '#ffffff'], speed: [50, 210], size: [2, 4.5], life: [0.3, 0.7], grav: 200 },
    heal: { colors: ['#66bb6a', '#a5d6a7', '#ffffff'], speed: [10, 40], size: [2, 3.5], life: [0.5, 0.9], grav: -40 },
  }[kind] || { colors: ['#ffffff'], speed: [30, 90], size: [2, 3], life: [0.3, 0.6], grav: 100 };
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = rand(conf.speed[0], conf.speed[1]);
    const life = rand(conf.life[0], conf.life[1]);
    push(state, {
      x, y,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30,
      life, maxLife: life,
      size: rand(conf.size[0], conf.size[1]),
      color: conf.colors[Math.floor(Math.random() * conf.colors.length)],
      grav: conf.grav,
    });
  }
}

// Bara api unggun: dipanggil berkala dari main.js untuk tiap api yang menyala.
export function spawnEmber(state, x, y) {
  const life = rand(0.5, 1.1);
  push(state, {
    x: x + rand(-7, 7), y: y - 6,
    vx: rand(-8, 8), vy: rand(-46, -26),
    life, maxLife: life,
    size: rand(1.4, 2.8),
    color: Math.random() < 0.5 ? '#ffb74d' : '#ffd54f',
    grav: -12, // bara naik perlahan
  });
}

export function stepParticles(state, dt) {
  const arr = state.particles;
  for (let i = arr.length - 1; i >= 0; i--) {
    const p = arr[i];
    p.life -= dt;
    if (p.life <= 0) { arr.splice(i, 1); continue; }
    p.vy += p.grav * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
}

export function drawParticles(ctx, state) {
  for (const p of state.particles) {
    const a = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = a;
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
}
