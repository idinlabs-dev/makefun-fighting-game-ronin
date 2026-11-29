// Roster data + polygon rigs. Every fighter is a hand-built vector rig
// (head, torso, limbs, weapon, one signature trait) drawn from the torso-center
// anchor (x, y). No sprites, no images. Poses come from fighter.state.
import { FIGHTERS } from './config.js';

export function createFighter(id, fighterName, x, y, facing) {
  const def = FIGHTERS[fighterName];
  return {
    id, name: fighterName, def,
    x, y, facing,
    vx: 0, vy: 0,
    state: 'IDLE', stateFrame: 0,
    hp: 1000, maxHp: 1000,
    posture: 0, maxPosture: 100,
    roundsWon: 0,
    overclockOrbs: 1,
    combo: 0, comboDamage: 0,
    stats: { attacks: 0, hits: 0, parries: 0, maxCombo: 0, damageDealt: 0 },
    humanOverride: false,
    guardTapFrame: -999, lastGuardStart: -999,
    blockstun: 0, hitDone: false, deflectWindow: 0, counterWindow: 0,
    dashFrame: 0, invuln: 0, onGround: true,
    attackKind: null, airAttack: false,
    lastHitAtFrame: -999, lastDamageAtFrame: -999,
    dashTapAt: 0, dashTapDir: 0,
  };
}

function poly(ctx, points, fill) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

// Draw one fighter. `time` is the world frame (drives idle bob / bead orbit).
export function drawFighter(ctx, f, time) {
  const d = f.def;
  const s = f.facing; // +1 faces right, -1 faces left
  const x = f.x;
  const y = f.y;
  const bob = f.state === 'IDLE' ? Math.sin(time * 0.08 + f.id * 2) * 2 : 0;
  const lunge = f.state === 'ATTACK_ACTIVE' ? 14 : f.state === 'ATTACK_STARTUP' ? 6 : 0;
  const guardLean = f.state === 'GUARD' ? -8 : 0;
  const ko = f.state === 'KO_DOWN';
  const breakPose = f.state === 'POSTURE_BREAK';

  ctx.save();
  ctx.translate(x + lunge * s, y + bob);
  if (ko) {
    // Fallen: lying flat on the floor, weapon dropped beside.
    ctx.translate(0, 78);
    ctx.rotate(s * 0.12);
    drawBodyFlat(ctx, f, d);
    ctx.restore();
    return;
  }
  if (breakPose) ctx.rotate(s * -0.08);

  // Ground shadow is drawn by the renderer; here is the body.
  // Legs (mecha-limb polygons).
  const legSpread = f.state === 'WALK' ? 10 + Math.sin(time * 0.3) * 6 : 10;
  poly(ctx, [[-8, 38], [8, 38], [4 + legSpread, 76], [-4 + legSpread, 76]], '#252A45');
  poly(ctx, [[-8, 38], [8, 38], [4 - legSpread, 76], [-4 - legSpread, 76]], '#2E3352');
  // Feet.
  poly(ctx, [[-4 + legSpread - 8, 72], [6 + legSpread + 8, 72], [6 + legSpread + 8, 80], [-4 + legSpread - 8, 80]], d.color);
  poly(ctx, [[-4 - legSpread - 8, 72], [6 - legSpread + 8, 72], [6 - legSpread + 8, 80], [-4 - legSpread - 8, 80]], d.color);
  // Torso (angular chest plate).
  poly(ctx, [[-16, -38], [16, -38], [20, 10], [12, 40], [-12, 40], [-20, 10]], '#2E3352');
  poly(ctx, [[-12, -30], [12, -30], [14, 0], [-14, 0]], d.color);
  // Chest core light.
  ctx.fillStyle = d.color2;
  ctx.fillRect(-4, -18, 8, 14);
  // Head + visor / mask.
  const headY = -58;
  if (f.name === 'AKUMA-9') {
    // Horned oni mask.
    poly(ctx, [[-13, headY - 8], [13, headY - 8], [11, headY + 14], [-11, headY + 14]], '#3A0E1E');
    poly(ctx, [[-13, headY - 8], [-24, headY - 26], [-16, headY - 4]], '#FF2A6D');
    poly(ctx, [[13, headY - 8], [24, headY - 26], [16, headY - 4]], '#FF2A6D');
    ctx.save();
    ctx.shadowBlur = 18;
    ctx.shadowColor = d.color;
    ctx.fillStyle = '#FFD166';
    ctx.fillRect(-10, headY - 2, 20, 4);
    ctx.restore();
  } else if (f.name === 'VALKYRIE-X') {
    poly(ctx, [[-12, headY - 10], [12, headY - 10], [10, headY + 12], [-10, headY + 12]], '#EDE7FF');
    ctx.save();
    ctx.shadowBlur = 18;
    ctx.shadowColor = d.color;
    ctx.fillStyle = d.color;
    ctx.fillRect(-10, headY - 2, 20, 5);
    ctx.restore();
    // Wing crest.
    poly(ctx, [[-6, headY - 10], [0, headY - 30], [6, headY - 10]], '#B388FF');
  } else if (f.name === 'ZERO-MONK') {
    poly(ctx, [[-12, headY - 8], [12, headY - 8], [10, headY + 14], [-10, headY + 14]], '#E8D9A0');
    ctx.save();
    ctx.shadowBlur = 18;
    ctx.shadowColor = d.color;
    ctx.fillStyle = d.color;
    ctx.fillRect(-9, headY - 1, 18, 4);
    ctx.restore();
    // Bead orbit around the head (idle animation).
    ctx.fillStyle = '#FFD166';
    for (let i = 0; i < 5; i += 1) {
      const a = time * 0.05 + (i * Math.PI * 2) / 5;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 22, headY + Math.sin(a) * 8, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // KAZE-01: conical cyber-straw hat (kasa) + glowing visor.
    poly(ctx, [[-34, headY + 2], [34, headY + 2], [0, headY - 22]], '#252A45');
    ctx.strokeStyle = d.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-34, headY + 2);
    ctx.lineTo(0, headY - 22);
    ctx.lineTo(34, headY + 2);
    ctx.stroke();
    poly(ctx, [[-12, headY - 6], [12, headY - 6], [10, headY + 14], [-10, headY + 14]], '#10121F');
    ctx.save();
    ctx.shadowBlur = 18;
    ctx.shadowColor = d.color;
    ctx.fillStyle = d.color;
    ctx.fillRect(-10, headY, 20, 4);
    ctx.restore();
  }
  // Scarf (KAZE-01): 6-node chain trailing behind, swaying with time.
  if (f.name === 'KAZE-01') {
    ctx.strokeStyle = d.color;
    ctx.lineWidth = 5;
    ctx.beginPath();
    let sx = -14 * s;
    let sy = -34;
    ctx.moveTo(sx, sy);
    for (let i = 1; i <= 6; i += 1) {
      sx -= s * 9;
      sy += 3 + Math.sin(time * 0.12 + i) * 2;
      ctx.lineTo(sx, sy);
    }
    ctx.stroke();
  }
  // Shoulder plates (AKUMA-9).
  if (f.name === 'AKUMA-9') {
    poly(ctx, [[-26, -36], [-8, -40], [-6, -24], [-24, -20]], '#FF2A6D');
    poly(ctx, [[8, -40], [26, -36], [24, -20], [6, -24]], '#FF2A6D');
  }
  // Arms + weapon.
  drawArmsAndWeapon(ctx, f, d, s, time);
  ctx.restore();
}

function drawBodyFlat(ctx, f, d) {
  // Fallen silhouette: torso + legs stretched horizontally.
  poly(ctx, [[-70, -12], [40, -12], [40, 12], [-70, 12]], '#2E3352');
  poly(ctx, [[-70, -12], [-40, -12], [-40, 12], [-70, 12]], d.color);
  ctx.beginPath();
  ctx.arc(52, 0, 13, 0, Math.PI * 2);
  ctx.fillStyle = '#10121F';
  ctx.fill();
  ctx.fillStyle = '#FF2A6D';
  ctx.fillRect(44, -3, 16, 3);
  // Dropped Odachi beside the body.
  ctx.strokeStyle = '#FF2A6D';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(70, 26);
  ctx.lineTo(120, 30);
  ctx.stroke();
}

function drawArmsAndWeapon(ctx, f, d, s, time) {
  const attacking = f.state === 'ATTACK_ACTIVE' || f.state === 'ATTACK_STARTUP';
  const guarding = f.state === 'GUARD' || f.state === 'PARRY_IMPACT';
  const ext = attacking ? 1 : 0;
  // Rear arm.
  ctx.strokeStyle = '#2E3352';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-10 * s, -20);
  ctx.lineTo(-26 * s, 6);
  ctx.stroke();
  // Front arm reaching forward (extended on attack).
  const reach = guarding ? 18 : 26 + ext * 26;
  ctx.strokeStyle = '#2E3352';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(10 * s, -20);
  ctx.lineTo(reach * s, -6 - ext * 8);
  ctx.stroke();
  // Weapon from the front hand.
  const hx = reach * s;
  const hy = -6 - ext * 8;
  if (f.name === 'VALKYRIE-X') {
    // Twin plasma lances.
    drawLance(ctx, hx, hy, s, ext, d.color, -14);
    drawLance(ctx, hx - 6 * s, hy + 10, s, ext, '#FFFFFF', 10);
  } else if (f.name === 'ZERO-MONK') {
    // Bead-whip arc.
    ctx.strokeStyle = d.color2;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.quadraticCurveTo(hx + 60 * s, hy - 30 - ext * 20, hx + (90 + ext * 40) * s, hy + 6);
    ctx.stroke();
    ctx.fillStyle = '#FFD166';
    for (let i = 1; i <= 5; i += 1) {
      const t = i / 5;
      const bx = hx + (90 + ext * 40) * s * t;
      const by = hy + Math.sin(t * Math.PI) * -20 + 6 * t;
      ctx.beginPath();
      ctx.arc(bx, by, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Katana / Odachi blade.
    const len = f.name === 'AKUMA-9' ? 150 : 130;
    const bladeLen = attacking ? len : len * 0.72;
    const angle = attacking ? -0.35 : guarding ? 0.5 : -0.15;
    const bx = hx + Math.cos(angle) * bladeLen * s;
    const by = hy + Math.sin(angle) * bladeLen;
    ctx.save();
    ctx.shadowBlur = 18;
    ctx.shadowColor = d.color;
    ctx.strokeStyle = d.color;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.lineTo(bx, by);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.lineTo(bx, by);
    ctx.stroke();
    ctx.restore();
    // Guard.
    ctx.fillStyle = '#FFD166';
    ctx.fillRect(hx - 3, hy - 3, 6, 6);
  }
}

function drawLance(ctx, hx, hy, s, ext, color, tilt) {
  const len = 120 + ext * 30;
  const angle = -0.25 + (tilt * Math.PI) / 180;
  const bx = hx + Math.cos(angle) * len * s;
  const by = hy + Math.sin(angle) * len;
  ctx.save();
  ctx.shadowBlur = 18;
  ctx.shadowColor = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(hx, hy);
  ctx.lineTo(bx, by);
  ctx.stroke();
  ctx.restore();
}
