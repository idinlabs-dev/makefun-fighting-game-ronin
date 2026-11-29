// Stage backgrounds: procedural parallax scenes + floor grids. Stages affect
// visuals only — no gameplay differences, so the fighting stays fair.
import { WIDTH, HEIGHT, FLOOR_Y } from './config.js';

// Draw the stage behind the fighters. `overclock` inverts the grid (cyan lines
// on near-black) during an Overclock Surge; `dim` lowers the pagoda alpha
// (used by the overclock shot).
export function drawStage(ctx, name, time, overclock = false, dim = 1) {
  ctx.fillStyle = '#0B0C14';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  if (name === 'cyber-bridge') drawCyberBridge(ctx, time, overclock, dim);
  else if (name === 'reactor-core') drawReactorCore(ctx, time, overclock);
  else drawCrimsonDojo(ctx, time, overclock);
}

function drawCyberBridge(ctx, time, overclock, dim) {
  // Moon disc, upper right.
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = '#E8F6FF';
  ctx.beginPath();
  ctx.arc(830, 150, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = '#00F5D4';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(830, 150, 48, 0, Math.PI * 2);
  ctx.stroke();
  // Cyber-Pagoda silhouettes, two parallax layers.
  ctx.fillStyle = '#12152A';
  ctx.globalAlpha = 0.55 * dim;
  drawPagoda(ctx, 120, 300, 1.0);
  drawPagoda(ctx, 700, 320, 0.8);
  ctx.globalAlpha = 0.85 * dim;
  drawPagoda(ctx, 330, 340, 0.7);
  drawPagoda(ctx, 880, 330, 0.65);
  ctx.globalAlpha = 1;
  // Diagonal neon rain, 45 degrees.
  ctx.strokeStyle = overclock ? '#00F5D4' : 'rgba(0,245,212,0.35)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 40; i += 1) {
    const x = ((i * 97 + time * 3) % 1100) - 40;
    const y = ((i * 61 + time * 3) % 480);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 14, y + 14);
    ctx.stroke();
  }
  drawFloorGrid(ctx, '#00F5D4', overclock);
}

function drawPagoda(ctx, x, baseY, scale) {
  const w = 90 * scale;
  let y = baseY;
  for (let tier = 0; tier < 3; tier += 1) {
    const tw = w * (1 - tier * 0.22);
    ctx.fillRect(x - tw / 2, y - 26, tw, 26);
    ctx.beginPath();
    ctx.moveTo(x - tw / 2 - 14, y - 26);
    ctx.lineTo(x, y - 44);
    ctx.lineTo(x + tw / 2 + 14, y - 26);
    ctx.closePath();
    ctx.fill();
    y -= 44;
  }
}

function drawReactorCore(ctx, time, overclock) {
  // Teal reactor rings pulsing behind the fighters.
  const pulse = 1 + Math.sin(time * 0.05) * 0.05;
  for (let i = 0; i < 3; i += 1) {
    ctx.strokeStyle = `rgba(42,157,143,${0.5 - i * 0.12})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(512, 260, (60 + i * 46) * pulse, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#0D2B26';
  ctx.beginPath();
  ctx.arc(512, 260, 34 * pulse, 0, Math.PI * 2);
  ctx.fill();
  // Amber hazard stripes on the walls.
  ctx.fillStyle = '#FFB703';
  for (let i = 0; i < 8; i += 1) {
    ctx.save();
    ctx.translate(40 + i * 130, 120);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-8, -20, 16, 40);
    ctx.restore();
  }
  // Drifting embers.
  ctx.fillStyle = 'rgba(255,183,3,0.6)';
  for (let i = 0; i < 14; i += 1) {
    const ex = (i * 173 + time * 0.4) % 1024;
    const ey = 420 - ((i * 89 + time * 0.7) % 300);
    ctx.fillRect(ex, ey, 3, 3);
  }
  drawFloorGrid(ctx, '#FFB703', overclock, '#0D0F1A');
}

function drawCrimsonDojo(ctx, time, overclock) {
  // Gold torii silhouette.
  ctx.fillStyle = '#3A0E1E';
  ctx.fillRect(430, 120, 16, 200);
  ctx.fillRect(578, 120, 16, 200);
  ctx.fillRect(400, 108, 224, 16);
  ctx.fillRect(420, 140, 184, 10);
  // Paper-lantern glows.
  const lanterns = [[180, 170], [844, 170], [300, 130], [724, 130]];
  for (const [lx, ly] of lanterns) {
    const glow = 0.5 + Math.sin(time * 0.04 + lx) * 0.15;
    ctx.globalAlpha = glow;
    ctx.fillStyle = '#FFD166';
    ctx.beginPath();
    ctx.arc(lx, ly, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#FF6B35';
    ctx.beginPath();
    ctx.arc(lx, ly, 18, 0, Math.PI * 2);
    ctx.fill();
  }
  // Falling petals / embers.
  ctx.fillStyle = 'rgba(255,42,109,0.7)';
  for (let i = 0; i < 16; i += 1) {
    const px = (i * 211 + time * 0.5) % 1024;
    const py = (i * 137 + time * 0.9) % 420;
    ctx.beginPath();
    ctx.arc(px, py, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  drawFloorGrid(ctx, '#FF2A6D', overclock);
}

// Perspective neon grid converging on the vanishing point (512, 300),
// plus wood-plank lines on the dojo floor handled by the grid colour.
function drawFloorGrid(ctx, color, overclock, floorFill = null) {
  ctx.fillStyle = floorFill || '#0D0F1A';
  ctx.fillRect(0, FLOOR_Y, WIDTH, HEIGHT - FLOOR_Y);
  ctx.strokeStyle = overclock ? '#00F5D4' : color;
  ctx.globalAlpha = overclock ? 0.9 : 0.55;
  ctx.lineWidth = 1;
  // Horizontal lines, spacing grows toward the viewer.
  for (let i = 0; i < 6; i += 1) {
    const y = FLOOR_Y + i * i * 2.4 + i * 6;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(WIDTH, y);
    ctx.stroke();
  }
  // Verticals converging to (512, 300).
  for (let i = -8; i <= 8; i += 1) {
    ctx.beginPath();
    ctx.moveTo(512 + i * 26, 300);
    ctx.lineTo(512 + i * 130, 576);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
