// Pos Udara — everything the player sees, drawn on one canvas.
import { VIEW, SEA_Y, RUNWAYS, ISLANDS, PLANE, WIND } from './config.js';
import { altitudeM, speedKmh, headingDeg, windNow, terrainHeight, SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSE, SCREEN_LEG, SCREEN_OVER, SCREEN_WIN } from './world.js';
import { mulberry32 } from './rng.js';

export { SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSE, SCREEN_LEG, SCREEN_OVER, SCREEN_WIN };

const INK = '#f5f0e6';
const AMBER = '#ffb347';
const PANEL = 'rgba(10, 18, 32, 0.72)';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align, weight, font) {
  ctx.fillStyle = color || INK;
  ctx.font = `${weight || 600} ${size}px ${font || 'system-ui, sans-serif'}`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function envelope(ctx, x, y, s, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2;
  ctx.strokeRect(-s, -s * 0.7, s * 2, s * 1.4);
  ctx.beginPath();
  ctx.moveTo(-s, -s * 0.7);
  ctx.lineTo(0, s * 0.15);
  ctx.lineTo(s, -s * 0.7);
  ctx.stroke();
  ctx.restore();
}

function drawSky(ctx, state, camX) {
  const sky = ctx.createLinearGradient(0, 0, 0, SEA_Y);
  sky.addColorStop(0, '#16224d');
  sky.addColorStop(0.45, '#4a4a7d');
  sky.addColorStop(0.75, '#c96b3f');
  sky.addColorStop(1, '#e8a05c');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, SEA_Y + 4);
  // Dawn sun, low on the horizon.
  const sunX = 1060;
  const sunY = 470;
  const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
  glow.addColorStop(0, 'rgba(255, 214, 130, 0.9)');
  glow.addColorStop(0.4, 'rgba(255, 170, 90, 0.35)');
  glow.addColorStop(1, 'rgba(255, 170, 90, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = '#ffd682';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 42, 0, Math.PI * 2);
  ctx.fill();
  // Clouds: seeded, drifting slowly, drawn far behind the islands.
  const rng = mulberry32(11);
  for (let i = 0; i < 16; i += 1) {
    const cx = (rng() * 4200 + state.time * 6) % 4200;
    const sx = ((cx - camX * 0.25) % 1500 + 1500) % 1500 - 110;
    const cy = 60 + rng() * 260;
    const s = 30 + rng() * 55;
    ctx.fillStyle = 'rgba(255, 235, 220, 0.16)';
    ctx.beginPath();
    ctx.ellipse(sx, cy, s, s * 0.42, 0, 0, Math.PI * 2);
    ctx.ellipse(sx + s * 0.7, cy + 6, s * 0.7, s * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Far mountain silhouettes on the horizon.
  ctx.fillStyle = 'rgba(38, 52, 96, 0.55)';
  ctx.beginPath();
  ctx.moveTo(0, SEA_Y);
  for (let x = 0; x <= VIEW.width; x += 80) {
    const wx = x + camX * 0.5;
    const h = 34 + 26 * Math.abs(Math.sin(wx * 0.004)) + 14 * Math.sin(wx * 0.013);
    ctx.lineTo(x, SEA_Y - h);
  }
  ctx.lineTo(VIEW.width, SEA_Y);
  ctx.closePath();
  ctx.fill();
}

function drawSea(ctx, state, camX) {
  const sea = ctx.createLinearGradient(0, SEA_Y, 0, VIEW.height);
  sea.addColorStop(0, '#2a6b7a');
  sea.addColorStop(1, '#12283e');
  ctx.fillStyle = sea;
  ctx.fillRect(0, SEA_Y, VIEW.width, VIEW.height - SEA_Y);
  ctx.strokeStyle = 'rgba(255, 240, 210, 0.25)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 3; row += 1) {
    const y = SEA_Y + 18 + row * 26;
    ctx.beginPath();
    for (let x = -20; x <= VIEW.width + 20; x += 46) {
      const wave = Math.sin((x + camX + state.time * 40 + row * 90) * 0.05) * 3;
      ctx.lineTo(x, y + wave);
    }
    ctx.stroke();
  }
}

function drawIsland(ctx, island, camX, state) {
  const x0 = island.x - island.w - camX;
  const x1 = island.x + island.w - camX;
  if (x1 < -50 || x0 > VIEW.width + 50) return;
  // Hill silhouette.
  ctx.beginPath();
  ctx.moveTo(x0, SEA_Y + 2);
  for (let x = x0; x <= x1; x += 12) {
    const d = Math.abs(x + camX - island.x) / island.w;
    const bump = island.h * Math.cos(d * Math.PI * 0.5) ** 2;
    ctx.lineTo(x, SEA_Y - bump);
  }
  ctx.lineTo(x1, SEA_Y + 2);
  ctx.closePath();
  const hill = ctx.createLinearGradient(0, SEA_Y - island.h, 0, SEA_Y);
  hill.addColorStop(0, '#2c6b45');
  hill.addColorStop(1, '#173d2a');
  ctx.fillStyle = hill;
  ctx.fill();
  // Sand rim where the hill meets the sea.
  ctx.strokeStyle = '#d9b380';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x0 + 8, SEA_Y - 2);
  ctx.lineTo(x1 - 8, SEA_Y - 2);
  ctx.stroke();
  const topX = island.x - camX;
  const topY = SEA_Y - island.h;
  if (island.kind === 'volcano') {
    // Cone tip and a smoke puff drifting with the wind.
    ctx.fillStyle = '#3d2f2a';
    ctx.beginPath();
    ctx.moveTo(topX - 34, topY + 30);
    ctx.lineTo(topX, topY - 12);
    ctx.lineTo(topX + 34, topY + 30);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(240, 235, 225, 0.5)';
    const puff = (state.time * 22) % 90;
    ctx.beginPath();
    ctx.arc(topX + 18 + puff, topY - 26 - puff * 0.5, 10 + puff * 0.12, 0, Math.PI * 2);
    ctx.arc(topX + 30 + puff, topY - 40 - puff * 0.5, 7 + puff * 0.1, 0, Math.PI * 2);
    ctx.fill();
  } else if (island.kind === 'lighthouse') {
    ctx.fillStyle = '#f5f0e6';
    ctx.fillRect(topX - 9, topY - 58, 18, 58);
    ctx.fillStyle = '#d23b2e';
    ctx.fillRect(topX - 9, topY - 58, 18, 12);
    ctx.fillRect(topX - 9, topY - 30, 18, 8);
    const beam = state.time * 0.9;
    const bx = Math.cos(beam) * 150;
    const by = Math.sin(beam) * 60;
    const grad = ctx.createLinearGradient(topX, topY - 52, topX + bx, topY - 52 + by);
    grad.addColorStop(0, 'rgba(255, 240, 180, 0.5)');
    grad.addColorStop(1, 'rgba(255, 240, 180, 0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 26;
    ctx.beginPath();
    ctx.moveTo(topX, topY - 52);
    ctx.lineTo(topX + bx, topY - 52 + by);
    ctx.stroke();
  } else if (island.kind === 'palms') {
    // Two palm trees on the crest.
    for (const off of [-26, 22]) {
      const px = topX + off;
      const py = topY + 26;
      ctx.strokeStyle = '#5a3d24';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.quadraticCurveTo(px + 4, py - 18, px + 10, py - 26);
      ctx.stroke();
      ctx.strokeStyle = '#2c6b45';
      ctx.lineWidth = 3;
      for (let f = 0; f < 5; f += 1) {
        const a = -Math.PI * (0.15 + f * 0.18);
        ctx.beginPath();
        ctx.moveTo(px + 10, py - 26);
        ctx.quadraticCurveTo(px + 10 + Math.cos(a) * 16, py - 26 + Math.sin(a) * 12, px + 10 + Math.cos(a) * 26, py - 26 + Math.sin(a) * 22);
        ctx.stroke();
      }
    }
  }
}

function drawRunway(ctx, strip, camX, state) {
  const x0 = strip.x0 - camX;
  const x1 = strip.x1 - camX;
  if (x1 < -50 || x0 > VIEW.width + 50) return;
  ctx.fillStyle = '#5c6470';
  ctx.fillRect(x0, strip.y, x1 - x0, 8);
  ctx.fillStyle = '#f5f0e6';
  for (let x = x0 + 14; x < x1 - 14; x += 44) ctx.fillRect(x, strip.y + 3, 22, 2);
  text(ctx, strip.name, (x0 + x1) / 2, strip.y + 26, 13, 'rgba(245, 240, 230, 0.85)', 'center', 600);
  // Windsock at the strip's near end, leaning with the gust.
  const wx = x0 - 26;
  const gust = windNow(state);
  ctx.strokeStyle = '#8a6d3b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(wx, strip.y);
  ctx.lineTo(wx, strip.y - 30);
  ctx.stroke();
  ctx.fillStyle = '#e8823f';
  ctx.beginPath();
  ctx.moveTo(wx, strip.y - 30);
  ctx.lineTo(wx + 22 + gust * 0.1, strip.y - 26);
  ctx.lineTo(wx, strip.y - 20);
  ctx.closePath();
  ctx.fill();
}

function drawRing(ctx, ring, camX, state) {
  const x = ring.x - camX;
  if (x < -80 || x > VIEW.width + 80) return;
  const pulse = 1 + 0.06 * Math.sin(state.time * 3 + ring.x);
  ctx.save();
  ctx.translate(x, ring.y);
  ctx.scale(pulse, pulse);
  ctx.strokeStyle = ring.hit ? 'rgba(120, 200, 120, 0.9)' : '#f2b234';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(0, 0, ring.r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, ring.r - 6, 0, Math.PI * 2);
  ctx.stroke();
  if (!ring.hit) envelope(ctx, 0, 0, 13, '#ffe9a8');
  ctx.restore();
}

function drawFuelRing(ctx, ring, camX, state) {
  const x = ring.x - camX;
  if (x < -80 || x > VIEW.width + 80) return;
  const pulse = 1 + 0.08 * Math.sin(state.time * 4 + ring.x);
  ctx.save();
  ctx.translate(x, ring.y);
  ctx.scale(pulse, pulse);
  ctx.strokeStyle = ring.hit ? 'rgba(120, 200, 120, 0.9)' : '#7fd4a8';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(0, 0, ring.r, 0, Math.PI * 2);
  ctx.stroke();
  if (!ring.hit) text(ctx, 'F', 0, 7, 22, '#c9f5dd', 'center', 800);
  ctx.restore();
}

function drawPlane(ctx, state, camX) {
  const x = state.plane.x - camX;
  const y = state.plane.y;
  const bank = Math.max(-0.35, Math.min(0.35, state.plane.vy * 0.0011));
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(bank);
  // Shadow on the water when low.
  // Tail, fuselage, wing, cockpit, prop.
  ctx.fillStyle = '#b32e24';
  ctx.beginPath();
  ctx.moveTo(-34, -4);
  ctx.lineTo(-46, -20);
  ctx.lineTo(-38, -2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d23b2e';
  ctx.beginPath();
  ctx.ellipse(0, 0, 40, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f5f0e6';
  ctx.beginPath();
  ctx.ellipse(2, 6, 34, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f5f0e6';
  ctx.beginPath();
  ctx.moveTo(-6, -8);
  ctx.lineTo(16, -8);
  ctx.lineTo(26, -2);
  ctx.lineTo(-12, -2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#9fd8e8';
  ctx.beginPath();
  ctx.ellipse(14, -6, 9, 5, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a2a1a';
  ctx.font = '700 9px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('POS-07', -2, 4);
  // Spinning prop at the nose.
  const spin = state.time * 28;
  ctx.strokeStyle = 'rgba(245, 240, 230, 0.55)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(40 + Math.cos(spin) * 16, Math.sin(spin) * 16);
  ctx.lineTo(40 - Math.cos(spin) * 16, -Math.sin(spin) * 16);
  ctx.stroke();
  ctx.fillStyle = '#2a2a2a';
  ctx.beginPath();
  ctx.arc(40, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  // Mail sack under the belly.
  ctx.fillStyle = '#8a6d3b';
  ctx.fillRect(-8, 10, 14, 9);
  ctx.restore();
}

function drawHud(ctx, state) {
  const plane = state.plane;
  // Top bar.
  ctx.fillStyle = PANEL;
  roundRect(ctx, 16, 12, 1248, 56, 10);
  ctx.fill();
  text(ctx, `SKOR ${state.score.toLocaleString('en-US')}`, 36, 36, 22, INK, 'left', 800);
  text(ctx, `SURAT ${state.ringsHit}/12`, 36, 58, 13, AMBER, 'left', 700);
  text(ctx, `LEG ${Math.min(state.leg + 1, 3)}/3`, 200, 36, 16, INK, 'left', 700);
  text(ctx, state.leg === 0 ? 'Pulau Bunga' : state.leg === 1 ? 'Pulau Api' : 'Pulau Mercusuar', 200, 58, 13, 'rgba(245,240,230,0.7)', 'left', 600);
  // Compass strip.
  const hdg = headingDeg(state);
  ctx.save();
  ctx.beginPath();
  ctx.rect(480, 16, 320, 48);
  ctx.clip();
  for (let d = -60; d <= 60; d += 15) {
    const deg = ((hdg + d) % 360 + 360) % 360;
    const x = 640 + d * 2.4;
    ctx.strokeStyle = d === 0 ? AMBER : 'rgba(245,240,230,0.6)';
    ctx.lineWidth = d === 0 ? 3 : 1;
    ctx.beginPath();
    ctx.moveTo(x, 26);
    ctx.lineTo(x, d % 45 === 0 ? 44 : 36);
    ctx.stroke();
    if (d % 45 === 0) text(ctx, String(deg).padStart(3, '0'), x, 58, 11, INK, 'center', 700);
  }
  ctx.restore();
  text(ctx, `HDG ${String(hdg).padStart(3, '0')}°`, 640, 30, 13, AMBER, 'center', 800);
  // Timer, lives, fuel.
  const mins = Math.floor(state.time / 60);
  const secs = Math.floor(state.time % 60);
  text(ctx, `${mins}:${String(secs).padStart(2, '0')}`, 860, 36, 20, INK, 'left', 800);
  text(ctx, 'WAKTU', 860, 58, 11, 'rgba(245,240,230,0.7)', 'left', 600);
  for (let i = 0; i < PLANE.lives; i += 1) {
    ctx.fillStyle = i < state.lives ? '#e8823f' : 'rgba(245,240,230,0.25)';
    ctx.beginPath();
    ctx.arc(1000 + i * 26, 32, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  text(ctx, 'PESAWAT', 986, 58, 11, 'rgba(245,240,230,0.7)', 'left', 600);
  // Fuel gauge.
  ctx.fillStyle = 'rgba(245,240,230,0.2)';
  roundRect(ctx, 1090, 24, 150, 14, 7);
  ctx.fill();
  const fuelW = 150 * (state.fuel / PLANE.fuelMax);
  ctx.fillStyle = state.fuel < 25 ? '#d23b2e' : '#7fd4a8';
  roundRect(ctx, 1090, 24, Math.max(8, fuelW), 14, 7);
  ctx.fill();
  text(ctx, `BAHAN BAKAR ${Math.round(state.fuel)}%`, 1090, 58, 11, INK, 'left', 700);
  // Altimeter, left.
  ctx.fillStyle = PANEL;
  roundRect(ctx, 16, 300, 132, 96, 10);
  ctx.fill();
  text(ctx, 'KETINGGIAN', 30, 322, 11, 'rgba(245,240,230,0.7)', 'left', 700);
  text(ctx, `${altitudeM(state)} m`, 30, 352, 26, INK, 'left', 800);
  const vs = Math.round(-plane.vy * 0.5);
  text(ctx, vs >= 0 ? `▲ naik ${vs} m/s` : `▼ turun ${-vs} m/s`, 30, 380, 13, vs >= 0 ? '#7fd4a8' : AMBER, 'left', 700);
  // Airspeed, right.
  ctx.fillStyle = PANEL;
  roundRect(ctx, 1132, 300, 132, 96, 10);
  ctx.fill();
  text(ctx, 'KECEPATAN', 1146, 322, 11, 'rgba(245,240,230,0.7)', 'left', 700);
  text(ctx, `${speedKmh(state)}`, 1146, 352, 26, INK, 'left', 800);
  text(ctx, 'km/jam', 1214, 352, 13, 'rgba(245,240,230,0.7)', 'left', 600);
  const thr = Math.round(plane.throttle * 100);
  ctx.fillStyle = 'rgba(245,240,230,0.2)';
  roundRect(ctx, 1146, 366, 104, 10, 5);
  ctx.fill();
  ctx.fillStyle = AMBER;
  roundRect(ctx, 1146, 366, Math.max(6, 104 * (thr / 100)), 10, 5);
  ctx.fill();
  text(ctx, `gas ${thr}%`, 1146, 390, 11, INK, 'left', 600);
  // Artificial horizon, bottom centre.
  const cx = 640;
  const cy = 652;
  const r = 44;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  const pitch = Math.max(-0.5, Math.min(0.5, plane.vy * 0.0011));
  ctx.fillStyle = '#3f6d9e';
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  ctx.fillStyle = '#7a5230';
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-pitch * 2);
  ctx.fillRect(-r, pitch * 60, r * 2, r * 2);
  ctx.restore();
  ctx.fillStyle = '#f5f0e6';
  ctx.fillRect(cx - 26, cy - 2, 52, 3);
  ctx.restore();
  ctx.strokeStyle = 'rgba(245,240,230,0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  // Wind.
  const wind = windNow(state);
  const dir = wind >= 0 ? '▼' : '▲';
  text(ctx, `ANGIN ${dir} ${Math.abs(Math.round(wind * 0.5))}`, 640, 716, 13, 'rgba(245,240,230,0.75)', 'center', 700);
  // Combo.
  if (state.combo > 1) text(ctx, `KOMBO x${(1 + 0.25 * (state.combo - 1)).toFixed(2)}`, 640, 96, 20, AMBER, 'center', 800);
  if (state.fuel < 25 && state.screen === SCREEN_PLAY) {
    text(ctx, 'BAHAN BAKAR HABIS — cari cincin hijau!', 640, 130, 18, '#ff7a6b', 'center', 800);
  }
}

function drawScreen(ctx, state, camX) {
  if (state.screen === SCREEN_PLAY) return;
  ctx.fillStyle = 'rgba(8, 14, 28, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  if (state.screen === SCREEN_TITLE) {
    text(ctx, 'POS UDARA', 640, 220, 84, '#ffd682', 'center', 900, 'Georgia, serif');
    text(ctx, 'Penerbangan surat antarpulau — tiga leg, dua belas cincin, tiga landasan', 640, 262, 20, INK, 'center', 600);
    text(ctx, 'Terbang melewati cincin emas untuk mengantar surat, isi bahan bakar di cincin hijau,', 640, 330, 17, INK, 'center', 600);
    text(ctx, 'lalu mendarat pelan di landasan. Jangan sampai kehabisan bahan bakar atau menabrak bukit.', 640, 356, 17, INK, 'center', 600);
    text(ctx, '↑ / ↓  naik-turun      → / ←  gas      Mouse  kemudikan      Spasi  rem udara', 640, 408, 17, AMBER, 'center', 700);
    text(ctx, 'P  jeda      M  suara      R  mulai lagi', 640, 436, 17, AMBER, 'center', 700);
    text(ctx, 'Tekan Enter atau klik untuk terbang', 640, 500, 22, '#ffffff', 'center', 800);
    if (state.best > 0) text(ctx, `Skor terbaik: ${state.best.toLocaleString('en-US')}`, 640, 540, 16, INK, 'center', 600);
  } else if (state.screen === SCREEN_PAUSE) {
    text(ctx, 'JEDA', 640, 320, 64, INK, 'center', 900, 'Georgia, serif');
    text(ctx, 'Tekan P untuk lanjut terbang', 640, 380, 20, INK, 'center', 600);
  } else if (state.screen === SCREEN_LEG) {
    text(ctx, state.message, 640, 320, 44, '#ffd682', 'center', 900, 'Georgia, serif');
    text(ctx, `Skor ${state.score.toLocaleString('en-US')} — bahan bakar penuh, leg ${state.leg + 1} dari 3`, 640, 372, 20, INK, 'center', 600);
  } else if (state.screen === SCREEN_OVER) {
    text(ctx, 'MISI GAGAL', 640, 300, 64, '#ff7a6b', 'center', 900, 'Georgia, serif');
    text(ctx, state.message, 640, 352, 20, INK, 'center', 600);
    text(ctx, `Skor ${state.score.toLocaleString('en-US')}  •  Surat ${state.ringsHit}/12  •  Terbaik ${state.best.toLocaleString('en-US')}`, 640, 396, 18, AMBER, 'center', 700);
    text(ctx, 'Tekan R untuk terbang lagi', 640, 460, 22, '#ffffff', 'center', 800);
  } else if (state.screen === SCREEN_WIN) {
    text(ctx, 'SEMUA SURAT TERKIRIM!', 640, 280, 60, '#ffd682', 'center', 900, 'Georgia, serif');
    text(ctx, 'Tiga pulau, dua belas cincin, tiga pendaratan — pos udara selesai.', 640, 336, 20, INK, 'center', 600);
    text(ctx, `Skor akhir ${state.score.toLocaleString('en-US')}  •  Terbaik ${state.best.toLocaleString('en-US')}`, 640, 392, 20, AMBER, 'center', 700);
    text(ctx, 'Tekan R untuk terbang lagi', 640, 460, 22, '#ffffff', 'center', 800);
  }
  void camX;
}

export function cameraX(state) {
  return Math.max(0, Math.min(9600 - VIEW.width + 160, state.plane.x - 380));
}

export function render(ctx, state) {
  const camX = cameraX(state);
  drawSky(ctx, state, camX);
  drawSea(ctx, state, camX);
  for (const island of ISLANDS) drawIsland(ctx, island, camX, state);
  for (const strip of RUNWAYS) drawRunway(ctx, strip, camX, state);
  for (const ring of state.rings) drawRing(ctx, ring, camX, state);
  for (const ring of state.fuelRings) drawFuelRing(ctx, ring, camX, state);
  drawPlane(ctx, state, camX);
  drawHud(ctx, state);
  drawScreen(ctx, state, camX);
}
