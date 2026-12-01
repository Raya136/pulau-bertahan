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

export function drawWorld(ctx, state, cam, t) {
  // Air + pasir + rumput (elips pulau).
  ctx.fillStyle = PALETTE.waterDeep;
  ctx.fillRect(cam.x, cam.y, VIEW.width, VIEW.height);
  ctx.fillStyle = PALETTE.water;
  ctx.fillRect(cam.x, cam.y, VIEW.width, VIEW.height);
  ctx.fillStyle = PALETTE.sand;
  ctx.beginPath(); ctx.ellipse(WORLD.cx, WORLD.cy, WORLD.rx + 46, WORLD.ry + 46, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.grass;
  ctx.beginPath(); ctx.ellipse(WORLD.cx, WORLD.cy, WORLD.rx, WORLD.ry, 0, 0, Math.PI * 2); ctx.fill();
  for (const d of state.world.decor) {
    circle(ctx, d.x, d.y, d.r, 'rgba(255,255,255,0.10)');
  }
  // Sumber daya.
  for (const r of state.world.resources) {
    if (!r.alive) continue;
    if (r.kind === 'tree') {
      ctx.fillStyle = PALETTE.trunk;
      ctx.fillRect(r.x - 5, r.y + 6, 10, 18);
      circle(ctx, r.x, r.y - 8, 24 * r.size, PALETTE.tree);
      circle(ctx, r.x - 10, r.y + 2, 16 * r.size, PALETTE.treeLight);
      circle(ctx, r.x + 11, r.y + 1, 15 * r.size, PALETTE.tree);
    } else if (r.kind === 'berry') {
      circle(ctx, r.x, r.y, 18, PALETTE.treeLight);
      circle(ctx, r.x - 7, r.y - 5, 5, PALETTE.berry);
      circle(ctx, r.x + 6, r.y + 3, 5, PALETTE.berry);
      circle(ctx, r.x + 1, r.y - 9, 5, PALETTE.berry);
    } else {
      ctx.fillStyle = PALETTE.stone;
      ctx.beginPath();
      ctx.moveTo(r.x - 18 * r.size, r.y + 10); ctx.lineTo(r.x - 8, r.y - 14 * r.size);
      ctx.lineTo(r.x + 10, r.y - 12 * r.size); ctx.lineTo(r.x + 18 * r.size, r.y + 10);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = PALETTE.stoneDark;
      ctx.fillRect(r.x - 12, r.y + 2, 10, 6);
    }
  }
  // Bangunan.
  for (const s of state.structures) {
    if (s.kind === 'campfire') {
      circle(ctx, s.x, s.y, 26, '#5d4037');
      circle(ctx, s.x, s.y, 18, '#3e2723');
      const fl = 1 + Math.sin(t * 9 + s.x) * 0.18;
      circle(ctx, s.x, s.y - 4, 11 * fl, PALETTE.fire);
      circle(ctx, s.x, s.y - 7, 6 * fl, PALETTE.fireCore);
      ctx.strokeStyle = 'rgba(255,213,79,0.35)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(s.x, s.y, 110, 0, Math.PI * 2); ctx.stroke();
    } else if (s.kind === 'fence') {
      ctx.fillStyle = '#8d6e63';
      ctx.fillRect(s.x - 20, s.y - 14, 40, 28);
      ctx.fillStyle = '#6d4c41';
      ctx.fillRect(s.x - 20, s.y - 3, 40, 5);
      ctx.fillRect(s.x - 3, s.y - 14, 5, 28);
    } else if (s.kind === 'wall') {
      ctx.fillStyle = PALETTE.stoneDark;
      ctx.fillRect(s.x - 20, s.y - 16, 40, 32);
      ctx.fillStyle = PALETTE.stone;
      ctx.fillRect(s.x - 20, s.y - 16, 40, 10);
    }
  }
  // Serigala.
  for (const w of state.wolves) drawWolf(ctx, w, state.player);
  // Pemain.
  drawPlayer(ctx, state.player, t);
  // Teks melayang.
  ctx.font = `bold 15px ${FONT}`;
  ctx.textAlign = 'center';
  for (const f of state.floaters) {
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  // Hujan badai malam terakhir.
  if (state.storm) {
    ctx.strokeStyle = 'rgba(180,220,255,0.55)'; ctx.lineWidth = 2;
    for (let i = 0; i < 40; i++) {
      const rx = cam.x + ((i * 137 + t * 420) % VIEW.width);
      const ry = cam.y + ((i * 89 + t * 640) % VIEW.height);
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 8, ry + 18); ctx.stroke();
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
  // Health bar serigala.
  const pct = Math.max(0, w.hp / w.maxHp);
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(w.x - 18 * s, w.y - 30 * s, 36 * s, 5);
  ctx.fillStyle = '#ef5350'; ctx.fillRect(w.x - 18 * s, w.y - 30 * s, 36 * s * pct, 5);
  if (w.kind === 'alpha') {
    ctx.font = `bold 11px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = '#ff8a80';
    ctx.fillText('ALPHA', w.x, w.y - 36 * s);
  }
}

function drawPlayer(ctx, p, t) {
  const hurt = p.hurtCd > 0.35;
  circle(ctx, p.x, p.y + 14, 14, 'rgba(0,0,0,0.25)');
  circle(ctx, p.x, p.y, 16, hurt ? '#ffffff' : PALETTE.player);
  circle(ctx, p.x, p.y - 4, 10, '#ffe0b2');
  // Topi + arah hadap.
  ctx.fillStyle = PALETTE.playerDark;
  ctx.fillRect(p.x - 11, p.y - 15, 22, 6);
  circle(ctx, p.x + p.facing.x * 5, p.y - 4 + p.facing.y * 3, 2.4, '#263238');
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
  for (const s of state.structures) if (s.kind === 'campfire') light(s.x, s.y, 200);
  light(state.player.x, state.player.y, state.player.tools.lantern ? 175 : 90);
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
  // Pesan tengah (hari baru / malam tiba).
  if (state.bannerT > 0) {
    ctx.font = `bold 34px ${FONT}`;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = 'rgba(0,0,0,0.65)'; ctx.lineWidth = 6;
    ctx.strokeText(state.banner, VIEW.width / 2, 150);
    ctx.fillText(state.banner, VIEW.width / 2, 150);
  }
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
