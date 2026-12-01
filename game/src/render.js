// Renderer canvas: dunia pulau, karakter, serigala, HUD (health/hunger/inventory), overlay malam.
import { PALETTE, FONT, VIEW, WORLD } from './config.js';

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
      const main = TREE_SHADES[r.variant ?? 0];
      circle(ctx, r.x, r.y - 8, 24 * r.size, main);
      circle(ctx, r.x - 10, r.y + 2, 16 * r.size, PALETTE.treeLight);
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
      // Cahaya hangat berdenyut mengelilingi api (terlihat juga di siang hari).
      const glowR = 130 + Math.sin(t * 7 + s.x) * 12;
      const g = ctx.createRadialGradient(s.x, s.y, 8, s.x, s.y, glowR);
      g.addColorStop(0, PALETTE.fireGlow);
      g.addColorStop(1, 'rgba(255,150,60,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(s.x, s.y, glowR, 0, Math.PI * 2); ctx.fill();
      groundShadow(ctx, s.x, s.y + 10, 30, 10);
      circle(ctx, s.x, s.y, 26, '#5d4037');
      circle(ctx, s.x, s.y, 18, '#3e2723');
      // Api berlapis: lidah api luar + inti, bergoyang mengikuti waktu.
      const fl = 1 + Math.sin(t * 9 + s.x) * 0.18;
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
      ctx.beginPath(); ctx.arc(s.x, s.y, 110, 0, Math.PI * 2); ctx.stroke();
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
    }
  }
  // Serigala.
  for (const w of state.wolves) drawWolf(ctx, w, state.player);
  // Pemain.
  drawPlayer(ctx, state.player, t);
  // Teks melayang (dengan outline supaya terbaca di atas rumput/air).
  ctx.font = `bold 15px ${FONT}`;
  ctx.textAlign = 'center';
  for (const f of state.floaters) {
    ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 3;
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  // Hujan badai malam terakhir: garis miring + cipratan di tanah + kilat sesekali.
  if (state.storm) {
    ctx.strokeStyle = 'rgba(180,220,255,0.6)'; ctx.lineWidth = 2;
    for (let i = 0; i < 70; i++) {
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
    const flash = Math.sin(t * 0.9) > 0.985 ? 0.35 : 0;
    if (flash > 0) {
      ctx.fillStyle = `rgba(230,240,255,${flash})`;
      ctx.fillRect(cam.x, cam.y, VIEW.width, VIEW.height);
    }
  }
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
  // Health bar serigala: hanya tampil setelah serigala kena damage.
  if (w.hp < w.maxHp) {
    const pct = Math.max(0, w.hp / w.maxHp);
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(w.x - 19 * s, w.y - 31 * s, 38 * s, 7);
    ctx.fillStyle = '#ef5350'; ctx.fillRect(w.x - 18 * s, w.y - 30 * s, 36 * s * pct, 5);
    ctx.fillStyle = '#ffcdd2'; ctx.fillRect(w.x - 18 * s, w.y - 30 * s, 36 * s * pct, 2);
  }
  if (w.kind === 'alpha') {
    ctx.font = `bold 11px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = '#ff8a80';
    ctx.fillText('ALPHA', w.x, w.y - 36 * s);
  }
}

function drawPlayer(ctx, p, t) {
  const hurt = p.hurtCd > 0.35;
  // Lentera: lingkaran cahaya hangat di sekitar pemain + lentera di tangan.
  if (p.tools.lantern) {
    const lr = 95 + Math.sin(t * 5) * 7;
    const g = ctx.createRadialGradient(p.x, p.y, 6, p.x, p.y, lr);
    g.addColorStop(0, 'rgba(255,210,110,0.32)');
    g.addColorStop(1, 'rgba(255,210,110,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(p.x, p.y, lr, 0, Math.PI * 2); ctx.fill();
  }
  circle(ctx, p.x, p.y + 14, 14, 'rgba(0,0,0,0.25)');
  circle(ctx, p.x, p.y, 16, hurt ? '#ffffff' : PALETTE.player);
  circle(ctx, p.x, p.y - 4, 10, '#ffe0b2');
  // Topi + arah hadap.
  ctx.fillStyle = PALETTE.playerDark;
  ctx.fillRect(p.x - 11, p.y - 15, 22, 6);
  circle(ctx, p.x + p.facing.x * 5, p.y - 4 + p.facing.y * 3, 2.4, '#263238');
  // Lentera di tangan (kotak kecil menyala di sisi karakter).
  if (p.tools.lantern) {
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
export function drawNightOverlay(ctx, state, cam) {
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
  // Radius cahaya api berdenyut mengikuti api (state.time), lentera lebih luas dari cahaya badan.
  const flicker = 1 + Math.sin(state.time * 7) * 0.06;
  for (const s of state.structures) if (s.kind === 'campfire') light(s.x, s.y, 205 * flicker);
  light(state.player.x, state.player.y, (state.player.tools.lantern ? 185 : 90) * flicker);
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

export function drawHUD(ctx, state) {
  const p = state.player;
  // Panel kiri atas: Health + Hunger + Hari/Malam.
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 12, 12, 300, 104, 10); ctx.fill();
  ctx.strokeStyle = PALETTE.panelBorder; ctx.lineWidth = 2;
  roundRect(ctx, 12, 12, 300, 104, 10); ctx.stroke();
  bar(ctx, 24, 24, 220, 16, p.hp / p.maxHp, PALETTE.health, `❤ Health ${Math.ceil(p.hp)}`);
  bar(ctx, 24, 48, 220, 16, p.hunger / p.maxHunger, PALETTE.hunger, `🍖 Hunger ${Math.ceil(p.hunger)}`);
  ctx.font = `bold 15px ${FONT}`; ctx.textAlign = 'left'; ctx.fillStyle = PALETTE.text;
  const phase = state.phase === 'day' ? `☀ Hari ${state.dayNumber}` : `🌙 Malam ${state.nightNumber}`;
  ctx.fillText(phase + (state.storm ? '  ⛈ BADAI!' : ''), 24, 92);
  ctx.font = `12px ${FONT}`; ctx.fillStyle = PALETTE.muted;
  ctx.fillText(state.phase === 'day' ? 'Kumpulkan & bangun sebelum malam!' : 'Bertahan! Jaga api unggun!', 24, 108);
  // Jam fase.
  const pct = state.phase === 'day' ? state.phaseT / state.dayLen : state.phaseT / state.nightLen;
  ctx.fillStyle = '#37474f'; ctx.fillRect(252, 24, 48, 40);
  ctx.fillStyle = state.phase === 'day' ? '#ffd54f' : '#5c6bc0';
  ctx.fillRect(252, 24 + 40 * pct, 48, 40 * (1 - pct));
  // Panel kanan atas: Inventory.
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, VIEW.width - 312, 12, 300, 104, 10); ctx.fill();
  ctx.strokeStyle = PALETTE.panelBorder;
  roundRect(ctx, VIEW.width - 312, 12, 300, 104, 10); ctx.stroke();
  ctx.font = `bold 14px ${FONT}`; ctx.fillStyle = PALETTE.text;
  ctx.fillText('🎒 INVENTORY', VIEW.width - 298, 34);
  ctx.font = `15px ${FONT}`;
  ctx.fillText(`🪵 Kayu  ${p.inv.wood}`, VIEW.width - 298, 58);
  ctx.fillText(`🫐 Beri  ${p.inv.berry}`, VIEW.width - 190, 58);
  ctx.fillText(`🪨 Batu  ${p.inv.stone}`, VIEW.width - 298, 82);
  ctx.fillText(`🩹 Perban ${p.bandages}`, VIEW.width - 190, 82);
  ctx.font = `12px ${FONT}`; ctx.fillStyle = PALETTE.muted;
  const tools = [p.tools.axe ? 'Kapak✓' : 'Kapak–', p.tools.spearStone ? 'Tombak Batu✓' : p.tools.spearWood ? 'Tombak Kayu✓' : 'Tombak–', p.tools.lantern ? 'Lentera✓' : 'Lentera–'].join('  ');
  ctx.fillText(tools, VIEW.width - 298, 102);
  // Bawah: kontrol.
  ctx.fillStyle = 'rgba(20,26,34,0.75)';
  roundRect(ctx, 12, VIEW.height - 44, VIEW.width - 24, 32, 8); ctx.fill();
  ctx.font = `13px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = PALETTE.text;
  ctx.fillText('WASD Gerak  •  E Gather  •  SPACE Serang  •  Q Makan Beri  •  F Perban  •  B Craft/Bangun  •  P Jeda', VIEW.width / 2, VIEW.height - 23);
  // Prompt gather.
  if (state.prompt) {
    ctx.font = `bold 16px ${FONT}`;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 4;
    ctx.strokeText(state.prompt, VIEW.width / 2, VIEW.height - 64);
    ctx.fillText(state.prompt, VIEW.width / 2, VIEW.height - 64);
  }
  // Pesan tengah (hari baru / malam tiba): fade-in cepat, tahan, fade-out di akhir.
  if (state.bannerT > 0) {
    const elapsed = 3 - state.bannerT;
    const alpha = Math.min(1, elapsed / 0.3, state.bannerT / 0.7);
    const scale = 1 + Math.max(0, 0.25 - elapsed * 0.8) * 0.4;
    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.translate(VIEW.width / 2, 150);
    ctx.scale(scale, scale);
    ctx.font = `bold 34px ${FONT}`;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = 'rgba(0,0,0,0.65)'; ctx.lineWidth = 6;
    ctx.strokeText(state.banner, 0, 0);
    ctx.fillText(state.banner, 0, 0);
    ctx.restore();
  }
  drawMinimap(ctx, state);
}

// Minimap pojok kiri bawah: pulau, sumber daya, api unggun, serigala, pemain.
const MINI = { x: 12, w: 168, h: 122 };
function drawMinimap(ctx, state) {
  const mx = MINI.x, my = VIEW.height - 44 - 10 - MINI.h;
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
  // Sumber daya sebagai titik kecil (pohon hijau tua, beri merah, batu abu).
  for (const r of state.world.resources) {
    if (!r.alive) continue;
    ctx.fillStyle = r.kind === 'tree' ? 'rgba(27,94,32,0.9)' : r.kind === 'berry' ? 'rgba(229,57,53,0.9)' : 'rgba(200,200,200,0.85)';
    ctx.fillRect(sx(r.x) - 1, sy(r.y) - 1, 2, 2);
  }
  // Bangunan: api oranye, pagar/dinding cokelat.
  for (const s of state.structures) {
    ctx.fillStyle = s.kind === 'campfire' ? '#ff7043' : '#a1887f';
    const sz = s.kind === 'campfire' ? 5 : 3.4;
    ctx.fillRect(sx(s.x) - sz / 2, sy(s.y) - sz / 2, sz, sz);
  }
  // Serigala: titik merah (Alpha lebih besar).
  for (const w of state.wolves) {
    circle(ctx, sx(w.x), sy(w.y), w.kind === 'alpha' ? 4 : 2.6, '#ff1744');
  }
  // Pemain: titik kuning berbingkai putih.
  const p = state.player;
  circle(ctx, sx(p.x), sy(p.y), 4.4, '#ffffff');
  circle(ctx, sx(p.x), sy(p.y), 3.2, PALETTE.player);
  ctx.font = `bold 10px ${FONT}`; ctx.textAlign = 'left'; ctx.fillStyle = '#ffffff';
  ctx.fillText('🗺 PETA', mx + 7, my + 14);
}

function bar(ctx, x, y, w, h, pct, color, label) {
  ctx.fillStyle = '#37474f'; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color; ctx.fillRect(x, y, w * Math.max(0, Math.min(1, pct)), h);
  ctx.font = `bold 12px ${FONT}`; ctx.textAlign = 'left'; ctx.fillStyle = '#ffffff';
  ctx.fillText(label, x + 6, y + 13);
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
