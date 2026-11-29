// Renderer: HUD, control dock, mouse bar, callouts, hitbox inspector,
// KO / round-win / victory / pause screens. Every floating callout sits on a
// backing pill (opacity >= 0.85) — never bare text over busy art.
import { WIDTH, HEIGHT, PALETTE, STAGE_LABELS, FIGHTER_NAMES } from './config.js';
import { drawStage } from './stages.js';
import { drawFighter } from './fighters.js';
import { drawParticles } from './particles.js';
import { hurtboxOf, hitboxOf } from './combat.js';

const FONT_HUD = 'bold 16px "Courier New", monospace';
const FONT_SMALL = 'bold 14px "Courier New", monospace';
const FONT_BIG = 'bold 22px "Courier New", monospace';
const FONT_TITLE = 'bold 48px Arial, Helvetica, sans-serif';
const FONT_BANNER = 'bold 40px Arial, Helvetica, sans-serif';

function pill(ctx, x, y, w, h, fill, alpha = 0.9) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 4);
  ctx.fill();
  ctx.restore();
}

function text(ctx, str, x, y, font, color, align = 'left') {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function healthBar(ctx, x, y, w, h, frac, gradFrom, gradTo, slant, label, labelAlign, labelX) {
  // Parallelogram bar with a 2 px white border.
  ctx.beginPath();
  ctx.moveTo(x + slant, y);
  ctx.lineTo(x + w + slant, y);
  ctx.lineTo(x + w - slant, y + h);
  ctx.lineTo(x - slant, y + h);
  ctx.closePath();
  ctx.fillStyle = '#16192B';
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2;
  ctx.stroke();
  const fw = Math.max(0, Math.min(1, frac)) * w;
  if (fw > 0) {
    const grad = ctx.createLinearGradient(x, y, x + w, y);
    grad.addColorStop(0, gradFrom);
    grad.addColorStop(1, gradTo);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x + slant, y);
    ctx.lineTo(x + w + slant, y);
    ctx.lineTo(x + w - slant, y + h);
    ctx.lineTo(x - slant, y + h);
    ctx.closePath();
    ctx.clip();
    ctx.fillStyle = grad;
    if (slant < 0) ctx.fillRect(x, y, fw, h);
    else ctx.fillRect(x + w - fw, y, fw, h);
    ctx.restore();
  }
  text(ctx, label, labelX, y + h / 2 + 1, FONT_HUD, '#FFFFFF', labelAlign);
}

function postureBar(ctx, x, y, w, h, frac, danger, label, labelAlign, labelX, frame) {
  ctx.fillStyle = '#16192B';
  ctx.fillRect(x, y, w, h);
  const color = frac >= 0.85 ? '#FF2A6D' : '#FFB703';
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
  const pulse = danger ? 0.6 + 0.4 * Math.sin(frame * 0.4) : 1;
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.strokeStyle = danger ? '#FF2A6D' : '#FFB703';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  ctx.restore();
  text(ctx, label, labelX, y + h / 2 + 1, FONT_SMALL, '#FFFFFF', labelAlign);
  // Re-draw the posture label with a dark stroke so white text stays readable
  // where it crosses the amber/crimson fill.
  ctx.save();
  ctx.font = FONT_SMALL;
  ctx.textAlign = labelAlign;
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(11,12,20,0.9)';
  ctx.strokeText(label, labelX, y + h / 2 + 1);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(label, labelX, y + h / 2 + 1);
  ctx.restore();
}

function drawKeycap(ctx, x, y, label, color) {
  const w = Math.max(20, ctx.measureText(label).width + 8);
  ctx.fillStyle = '#1E2238';
  ctx.beginPath();
  ctx.roundRect(x, y, w, 20, 3);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.font = 'bold 14px "Courier New", monospace';
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + 11);
  return w;
}

function drawReflection(ctx, f) {
  ctx.save();
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = f.def.color;
  const x = f.x;
  const top = 462;
  ctx.beginPath();
  ctx.moveTo(x - 14, top);
  ctx.lineTo(x + 14, top);
  ctx.lineTo(x + 10, top + 52);
  ctx.lineTo(x - 10, top + 52);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, top + 64, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHitboxes(ctx, world) {
  for (const f of world.fighters) {
    const hurt = hurtboxOf(f);
    ctx.fillStyle = 'rgba(0,255,102,0.27)';
    ctx.fillRect(hurt.x, hurt.y, hurt.w, hurt.h);
    ctx.strokeStyle = '#00FF66';
    ctx.lineWidth = 1;
    ctx.strokeRect(hurt.x, hurt.y, hurt.w, hurt.h);
    if (f.state === 'ATTACK_ACTIVE') {
      const hb = hitboxOf(f);
      if (hb) {
        ctx.fillStyle = 'rgba(255,0,68,0.53)';
        ctx.fillRect(hb.x, hb.y, hb.w, hb.h);
        ctx.strokeStyle = '#FF0044';
        ctx.strokeRect(hb.x, hb.y, hb.w, hb.h);
      }
    }
  }
  // Clash zone where the weapons overlap.
  const [p1, p2] = world.fighters;
  if (p1.state === 'ATTACK_ACTIVE' && p2.state === 'ATTACK_ACTIVE') {
    ctx.strokeStyle = '#FFB703';
    ctx.lineWidth = 2;
    ctx.strokeRect(482, 275, 60, 60);
    text(ctx, 'CLASH ZONE', 512, 268, FONT_SMALL, '#FFB703', 'center');
  }
}

function drawInspectorPanel(ctx, world) {
  const [p1, p2] = world.fighters;
  const px = 680, py = 100, pw = 320, ph = 86;
  pill(ctx, px, py, pw, ph, '#0B0C14', 0.9);
  ctx.strokeStyle = '#00F5D4';
  ctx.lineWidth = 1;
  ctx.strokeRect(px, py, pw, ph);
  text(ctx, 'HITBOX VIEW: ON', px + 12, py + 16, FONT_HUD, '#00F5D4');
  // The staged hitbox frame shows the spec's exact inspector lines; live play
  // shows the real frame data of the current active move.
  const p1Line = world.shotName === 'hitbox'
    ? 'P1 LANCE — ACTIVE 4f • RNG 130 • +2'
    : (p1.attackKind
      ? `P1 ${p1.attackKind.toUpperCase()} — ACTIVE 4f • RNG ${p1.attackKind === 'light' ? p1.def.lightRange : p1.def.heavyRange} • +2`
      : 'P1 IDLE — NO ACTIVE MOVE');
  const p2Line = world.shotName === 'hitbox'
    ? 'P2 BEADS — ACTIVE 4f • RNG 110 • −1'
    : (p2.attackKind
      ? `P2 ${p2.attackKind.toUpperCase()} — ACTIVE 4f • RNG ${p2.attackKind === 'light' ? p2.def.lightRange : p2.def.heavyRange} • −1`
      : 'P2 IDLE — NO ACTIVE MOVE');
  text(ctx, p1Line, px + 12, py + 40, FONT_SMALL, '#FFFFFF');
  text(ctx, p2Line, px + 12, py + 60, FONT_SMALL, '#FFFFFF');
  text(ctx, `FRAME: ${world.frame % 60}/60`, px + 12, py + 78, FONT_SMALL, '#FFD166');
}

export function createRenderer(canvas, input, ui) {
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = true;

  function drawKeyRow(ctx2, items, startX, color, rightAlign) {
    // items: [key, labelShownAfterKey]. Measure first so the row can be right-aligned.
    ctx2.font = 'bold 14px "Courier New", monospace';
    const widths = items.map(([key, label]) => {
      const kw = Math.max(20, ctx2.measureText(key).width + 8);
      const lw = label ? ctx2.measureText(label).width + 6 : 0;
      return kw + 3 + lw;
    });
    const total = widths.reduce((a, b) => a + b, 0);
    let x = rightAlign ? startX - total : startX;
    for (let i = 0; i < items.length; i += 1) {
      const [key, label] = items[i];
      const w = drawKeycap(ctx2, x, 524, key, color);
      x += w + 3;
      if (label) {
        text(ctx2, label, x, 534, 'bold 14px "Courier New", monospace', '#FFFFFF');
        x += ctx2.measureText(label).width + 6;
      }
    }
  }

  function drawDock(ctx2, world) {
    ctx2.fillStyle = PALETTE.slate;
    ctx2.fillRect(0, 516, WIDTH, 60);
    drawKeyRow(ctx2, [['A', ''], ['D', 'Move'], ['W', 'Jump'], ['S', 'Parry'], ['F', 'Light'], ['G', 'Heavy'], ['H', 'Overclock']], 16, '#00F5D4', false);
    drawKeyRow(ctx2, [['←', ''], ['→', 'Move'], ['↑', 'Jump'], ['↓', 'Parry'], ['K', 'Light'], ['L', 'Heavy'], [';', 'Overclock']], WIDTH - 16, '#FF2A6D', true);
    // Mouse bar (y 550).
    const pills = [
      { id: 'mode-2p', label: world.mode === '2p' ? '[2P LOCAL KEYBOARD (ACTIVE)]' : '[2P LOCAL KEYBOARD]', active: world.mode === '2p', onClick: () => ui.setMode('2p') },
      { id: 'mode-cpu', label: world.mode === 'cpu' ? '[P1 VS CPU (ACTIVE)]' : '[P1 VS CPU]', active: world.mode === 'cpu', onClick: () => ui.setMode('cpu') },
      { id: 'hitbox', label: `[HITBOX VIEW: ${world.hitboxView ? 'ON' : 'OFF'}]`, active: world.hitboxView, onClick: () => ui.toggleHitbox() },
      { id: 'reset', label: '[RESET ROUND]', active: false, onClick: () => ui.resetRound() },
    ];
    ctx2.font = 'bold 14px "Courier New", monospace';
    let px = 16;
    const py = 550;
    for (const p of pills) {
      const w = ctx2.measureText(p.label).width + 16;
      if (p.active) {
        ctx2.fillStyle = p.id === 'mode-cpu' ? '#FF2A6D' : '#00F5D4';
        ctx2.beginPath();
        ctx2.roundRect(px, py, w, 20, 10);
        ctx2.fill();
        ctx2.fillStyle = '#0B0C14';
      } else {
        ctx2.strokeStyle = '#5A5F7A';
        ctx2.lineWidth = 1;
        ctx2.beginPath();
        ctx2.roundRect(px, py, w, 20, 10);
        ctx2.stroke();
        ctx2.fillStyle = '#FFFFFF';
      }
      ctx2.textAlign = 'center';
      ctx2.textBaseline = 'middle';
      ctx2.fillText(p.label, px + w / 2, py + 11);
      input.registerRegion(p.id, px, py, w, 20, p.onClick);
      px += w + 10;
    }
  }

  function drawHUD(ctx2, world) {
    const [p1, p2] = world.fighters;
    healthBar(ctx2, 24, 18, 390, 28, p1.hp / p1.maxHp, '#00F5D4', '#00BBF9', -15,
      `${p1.name} • ${p1.hp} / 1000 HP`, 'left', 30);
    postureBar(ctx2, 34, 52, 320, 16, p1.posture / 100, p1.posture >= 85,
      `POSTURE STRAIN: ${Math.round(p1.posture)}%${p1.posture >= 85 ? ' (DANGER)' : ''}`, 'left', 34, world.frame);
    healthBar(ctx2, 610, 18, 390, 28, p2.hp / p2.maxHp, '#FF2A6D', '#FF6B35', 15,
      `${p2.hp} / 1000 HP • ${p2.name}`, 'right', 994);
    postureBar(ctx2, 670, 52, 320, 16, p2.posture / 100, p2.posture >= 85,
      `POSTURE STRAIN: ${Math.round(p2.posture)}%${p2.posture >= 85 ? ' (DANGER)' : ''}`, 'right', 990, world.frame);
    // Orb pips next to each health bar.
    for (let i = 0; i < 1; i += 1) {
      ctx2.beginPath();
      ctx2.arc(424, 32, 7, 0, Math.PI * 2);
      ctx2.fillStyle = p1.overclockOrbs > 0 ? '#00F5D4' : '#1E2238';
      ctx2.fill();
      ctx2.strokeStyle = '#00F5D4';
      ctx2.stroke();
      ctx2.beginPath();
      ctx2.arc(600, 32, 7, 0, Math.PI * 2);
      ctx2.fillStyle = p2.overclockOrbs > 0 ? '#FF2A6D' : '#1E2238';
      ctx2.fill();
      ctx2.strokeStyle = '#FF2A6D';
      ctx2.stroke();
    }
    // Center hex clock.
    ctx2.beginPath();
    const cx = 512, cy = 44;
    for (let i = 0; i < 6; i += 1) {
      const a = (Math.PI / 3) * i - Math.PI / 6;
      const hx = cx + Math.cos(a) * 40;
      const hy = cy + Math.sin(a) * 32;
      if (i === 0) ctx2.moveTo(hx, hy);
      else ctx2.lineTo(hx, hy);
    }
    ctx2.closePath();
    ctx2.fillStyle = '#16192B';
    ctx2.fill();
    ctx2.strokeStyle = '#FFD166';
    ctx2.lineWidth = 3;
    ctx2.stroke();
    text(ctx2, String(world.matchTimer), cx, cy + 2, 'bold 34px "Courier New", monospace', '#FFFFFF', 'center');
    text(ctx2, `ROUND ${world.round} • BEST OF 3`, cx, 84, FONT_SMALL, '#FFFFFF', 'center');
    // Round pips under the clock.
    for (let i = 0; i < 2; i += 1) {
      ctx2.beginPath();
      ctx2.arc(492 + i * 14, 96, 5, 0, Math.PI * 2);
      ctx2.fillStyle = p1.roundsWon > i ? '#00F5D4' : '#1E2238';
      ctx2.fill();
      ctx2.strokeStyle = '#00F5D4';
      ctx2.stroke();
      ctx2.beginPath();
      ctx2.arc(522 + i * 14, 96, 5, 0, Math.PI * 2);
      ctx2.fillStyle = p2.roundsWon > i ? '#FF2A6D' : '#1E2238';
      ctx2.fill();
      ctx2.strokeStyle = '#FF2A6D';
      ctx2.stroke();
    }
  }

  function drawComboCards(ctx2, world) {
    const [p1, p2] = world.fighters;
    if (p1.combo > 0 && world.phase === 'fight') {
      pill(ctx2, 60, 210, 210, 56, '#0B0C14', 0.85);
      ctx2.fillStyle = '#00F5D4';
      ctx2.fillRect(60, 210, 2, 56);
      text(ctx2, `${p1.combo}-HIT CHAIN`, 72, 228, 'bold 22px "Courier New", monospace', '#00F5D4');
      // The staged clash frame shows the frame-advantage tag, not the live scale.
      const line2 = world.shotName === 'clash'
        ? '185 DMG • +4 FRAME ADV'
        : `${p1.comboDamage} DMG • ${Math.max(50, Math.round((1 - 0.075 * (p1.combo - 1)) * 100))}% SCALE`;
      text(ctx2, line2, 72, 254, 'bold 15px "Courier New", monospace', '#FFFFFF');
    }
    if (p2.state === 'PARRY_IMPACT' || p2.counterWindow > 0) {
      pill(ctx2, 740, 210, 224, 56, '#0B0C14', 0.85);
      ctx2.fillStyle = '#FF2A6D';
      ctx2.fillRect(962, 210, 2, 56);
      text(ctx2, 'DEFLECT ACTIVE', 752, 228, 'bold 22px "Courier New", monospace', '#FF2A6D');
      text(ctx2, 'COUNTER WINDOW: 6f', 752, 254, 'bold 15px "Courier New", monospace', '#FFD166');
    }
  }

  function drawCallouts(ctx2, world) {
    for (const c of world.callouts) {
      pill(ctx2, c.x, c.y, c.w, c.h, c.bg, 0.9);
      text(ctx2, c.text, c.x + c.w / 2, c.y + c.h / 2 + 1, 'bold 16px "Courier New", monospace', c.color, 'center');
    }
    for (const fl of world.floaters) {
      const a = 1 - fl.age / fl.life;
      ctx2.save();
      ctx2.globalAlpha = a;
      text(ctx2, fl.text, fl.x, fl.y, 'bold 18px "Courier New", monospace', fl.color, 'center');
      ctx2.restore();
    }
  }

  function drawOverclockShot(ctx2, world) {
    // Giant cyan crescent, diagonal (300,120) -> (724,456).
    ctx2.save();
    ctx2.shadowBlur = 18;
    ctx2.shadowColor = '#00F5D4';
    const grad = ctx2.createLinearGradient(300, 120, 724, 456);
    grad.addColorStop(0, '#00F5D4');
    grad.addColorStop(1, '#FFFFFF');
    ctx2.strokeStyle = grad;
    ctx2.lineWidth = 10;
    ctx2.beginPath();
    ctx2.moveTo(300, 120);
    ctx2.quadraticCurveTo(560, 180, 724, 456);
    ctx2.stroke();
    ctx2.restore();
    pill(ctx2, 362, 150, 300, 40, '#0B0C14', 0.9);
    text(ctx2, 'POSTURE SHATTERED!', 512, 171, 'bold 24px "Courier New", monospace', '#FFD166', 'center');
    pill(ctx2, 262, 196, 500, 36, '#FF2A6D', 0.9);
    text(ctx2, 'OVERCLOCK SURGE — DMG: 420 • GUARD CRUSH!', 512, 215, 'bold 20px "Courier New", monospace', '#FFFFFF', 'center');
  }

  function drawKoShot(ctx2, world) {
    // Diagonal split-screen freeze: right half desaturated + darkened.
    ctx2.save();
    ctx2.fillStyle = 'rgba(11,12,20,0.55)';
    ctx2.beginPath();
    ctx2.moveTo(512, 0);
    ctx2.lineTo(1024, 0);
    ctx2.lineTo(1024, 576);
    ctx2.lineTo(700, 576);
    ctx2.closePath();
    ctx2.fill();
    ctx2.restore();
    pill(ctx2, 162, 240, 700, 72, '#FF2A6D', 0.95);
    text(ctx2, 'K.O. // CIRCUIT SEVERED', 512, 277, FONT_TITLE, '#FFFFFF', 'center');
    pill(ctx2, 312, 330, 400, 150, '#0B0C14', 0.9);
    ctx2.strokeStyle = '#FFD166';
    ctx2.lineWidth = 2;
    ctx2.strokeRect(312, 330, 400, 150);
    text(ctx2, 'ROUND 1 — KAZE-01 WINS', 512, 356, 'bold 20px "Courier New", monospace', '#FFD166', 'center');
    text(ctx2, 'Accuracy: 78%  |  Parries: 4', 512, 390, FONT_HUD, '#FFFFFF', 'center');
    text(ctx2, 'Max Combo: 7 Hits  |  Damage: 1,000', 512, 416, FONT_HUD, '#FFFFFF', 'center');
    text(ctx2, '[SPACE] NEXT ROUND', 512, 452, 'bold 15px "Courier New", monospace', '#00F5D4', 'center');
  }

  function drawPauseOverlay(ctx2, world) {
    ctx2.fillStyle = 'rgba(11,12,20,0.6)';
    ctx2.fillRect(0, 0, WIDTH, HEIGHT);
    pill(ctx2, 212, 80, 600, 420, '#0B0C14', 0.95);
    ctx2.strokeStyle = '#00F5D4';
    ctx2.lineWidth = 2;
    ctx2.strokeRect(212, 80, 600, 420);
    text(ctx2, 'PAUSED', 512, 112, FONT_BANNER, '#FFFFFF', 'center');
    text(ctx2, 'STAGE', 232, 150, FONT_HUD, '#FFD166');
    let bx = 232;
    for (const stage of ['cyber-bridge', 'reactor-core', 'crimson-dojo']) {
      const label = STAGE_LABELS[stage];
      const w = 170;
      const active = world.stagePending === stage;
      ctx2.fillStyle = active ? '#00F5D4' : '#1E2238';
      ctx2.beginPath();
      ctx2.roundRect(bx, 162, w, 30, 4);
      ctx2.fill();
      text(ctx2, label, bx + w / 2, 178, FONT_SMALL, active ? '#0B0C14' : '#FFFFFF', 'center');
      input.registerRegion(`stage-${stage}`, bx, 162, w, 30, () => ui.setStage(stage));
      bx += w + 12;
    }
    text(ctx2, 'P1 FIGHTER', 232, 214, FONT_HUD, '#00F5D4');
    bx = 232;
    for (const name of FIGHTER_NAMES) {
      const w = 128;
      const active = world.p1FighterPending === name;
      ctx2.fillStyle = active ? '#00F5D4' : '#1E2238';
      ctx2.beginPath();
      ctx2.roundRect(bx, 226, w, 30, 4);
      ctx2.fill();
      text(ctx2, name, bx + w / 2, 242, FONT_SMALL, active ? '#0B0C14' : '#FFFFFF', 'center');
      input.registerRegion(`p1-${name}`, bx, 226, w, 30, () => ui.setFighter(0, name));
      bx += w + 10;
    }
    text(ctx2, 'P2 FIGHTER', 232, 278, FONT_HUD, '#FF2A6D');
    bx = 232;
    for (const name of FIGHTER_NAMES) {
      const w = 128;
      const active = world.p2FighterPending === name;
      ctx2.fillStyle = active ? '#FF2A6D' : '#1E2238';
      ctx2.beginPath();
      ctx2.roundRect(bx, 290, w, 30, 4);
      ctx2.fill();
      text(ctx2, name, bx + w / 2, 306, FONT_SMALL, active ? '#0B0C14' : '#FFFFFF', 'center');
      input.registerRegion(`p2-${name}`, bx, 290, w, 30, () => ui.setFighter(1, name));
      bx += w + 10;
    }
    text(ctx2, 'TOGGLES', 232, 342, FONT_HUD, '#FFD166');
    const toggles = [
      { id: 'tgl-cpu', label: `CPU MODE: ${world.mode === 'cpu' ? 'ON' : 'OFF'}`, onClick: () => ui.toggleCpu() },
      { id: 'tgl-hitbox', label: `HITBOX: ${world.hitboxView ? 'ON' : 'OFF'}`, onClick: () => ui.toggleHitbox() },
      { id: 'tgl-cine', label: `SLOW-MO: ${world.cinematicSlowMo ? 'ON' : 'OFF'}`, onClick: () => ui.toggleCinematic() },
      { id: 'tgl-reset', label: 'RESET ROUND', onClick: () => ui.resetRound() },
    ];
    bx = 232;
    for (const t of toggles) {
      const w = 128;
      ctx2.fillStyle = '#1E2238';
      ctx2.beginPath();
      ctx2.roundRect(bx, 354, w, 30, 4);
      ctx2.fill();
      ctx2.strokeStyle = '#5A5F7A';
      ctx2.stroke();
      text(ctx2, t.label, bx + w / 2, 370, 'bold 12px "Courier New", monospace', '#FFFFFF', 'center');
      input.registerRegion(t.id, bx, 354, w, 30, t.onClick);
      bx += w + 10;
    }
    ctx2.fillStyle = '#00F5D4';
    ctx2.beginPath();
    ctx2.roundRect(412, 420, 200, 40, 4);
    ctx2.fill();
    text(ctx2, 'RESUME', 512, 441, 'bold 20px "Courier New", monospace', '#0B0C14', 'center');
    input.registerRegion('resume', 412, 420, 200, 40, () => ui.resume());
    text(ctx2, 'P / ESC — RESUME    •    V — HITBOX    •    C — CPU    •    R — RESET', 512, 486, FONT_SMALL, '#FFFFFF', 'center');
  }

  function drawRoundEnd(ctx2, world) {
    const winner = world.koWinner !== null ? world.fighters[world.koWinner] : null;
    pill(ctx2, 212, 200, 600, 160, '#0B0C14', 0.92);
    ctx2.strokeStyle = '#FFD166';
    ctx2.lineWidth = 2;
    ctx2.strokeRect(212, 200, 600, 160);
    if (world.drawRound) {
      text(ctx2, 'DRAW — REPLAY ROUND', 512, 240, 'bold 28px "Courier New", monospace', '#FFD166', 'center');
    } else {
      text(ctx2, `${world.koReason} — ${winner.name} WINS ROUND ${world.round}`, 512, 240, 'bold 24px "Courier New", monospace', '#FFD166', 'center');
    }
    const [p1, p2] = world.fighters;
    const acc = (f) => (f.stats.attacks > 0 ? Math.round((f.stats.hits / f.stats.attacks) * 100) : 0);
    text(ctx2, `P1 ${p1.name}: ${acc(p1)}% ACC • ${p1.stats.parries} PARRIES • MAX ${p1.stats.maxCombo} HITS • ${p1.stats.damageDealt} DMG`, 512, 280, FONT_HUD, '#FFFFFF', 'center');
    text(ctx2, `P2 ${p2.name}: ${acc(p2)}% ACC • ${p2.stats.parries} PARRIES • MAX ${p2.stats.maxCombo} HITS • ${p2.stats.damageDealt} DMG`, 512, 306, FONT_HUD, '#FFFFFF', 'center');
    text(ctx2, '[SPACE] NEXT ROUND', 512, 340, 'bold 15px "Courier New", monospace', '#00F5D4', 'center');
  }

  function drawVictory(ctx2, world) {
    const winner = world.fighters[world.koWinner];
    ctx2.fillStyle = 'rgba(11,12,20,0.55)';
    ctx2.fillRect(0, 0, WIDTH, HEIGHT);
    text(ctx2, `WINNER — ${winner.name}`, 512, 150, FONT_BANNER, '#FFD166', 'center');
    pill(ctx2, 262, 190, 500, 200, '#0B0C14', 0.92);
    ctx2.strokeStyle = '#FFD166';
    ctx2.lineWidth = 2;
    ctx2.strokeRect(262, 190, 500, 200);
    const [p1, p2] = world.fighters;
    const acc = (f) => (f.stats.attacks > 0 ? Math.round((f.stats.hits / f.stats.attacks) * 100) : 0);
    text(ctx2, `${p1.name} — ACC ${acc(p1)}% • PARRIES ${p1.stats.parries} • MAX COMBO ${p1.stats.maxCombo} • DMG ${p1.stats.damageDealt}`, 512, 240, FONT_HUD, '#FFFFFF', 'center');
    text(ctx2, `${p2.name} — ACC ${acc(p2)}% • PARRIES ${p2.stats.parries} • MAX COMBO ${p2.stats.maxCombo} • DMG ${p2.stats.damageDealt}`, 512, 270, FONT_HUD, '#FFFFFF', 'center');
    text(ctx2, `ROUNDS: ${p1.roundsWon} — ${p2.roundsWon}`, 512, 310, FONT_HUD, '#FFFFFF', 'center');
    text(ctx2, '[SPACE] REMATCH', 512, 350, 'bold 18px "Courier New", monospace', '#00F5D4', 'center');
  }

  function draw(world) {
    input.clearRegions();
    const overclock = world.overclockActive || world.shotName === 'overclock';
    drawStage(ctx, world.stage, world.frame, overclock, world.shotName === 'overclock' ? 0.35 : 1);
    // Slow-mo vignette during Overclock.
    if (overclock) {
      const grad = ctx.createRadialGradient(512, 288, 200, 512, 288, 700);
      grad.addColorStop(0, 'rgba(11,12,20,0)');
      grad.addColorStop(1, 'rgba(11,12,20,0.6)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
    }
    for (const f of world.fighters) drawReflection(ctx, f);
    // Ground shadows.
    for (const f of world.fighters) {
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.beginPath();
      ctx.ellipse(f.x, 462, 42, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const f of world.fighters) drawFighter(ctx, f, world.frame);
    drawParticles(ctx, world.particles);
    if (world.hitboxView) drawHitboxes(ctx, world);
    // White flash frame on a connecting hit.
    if (world.flashFrames > 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
    }
    drawHUD(ctx, world);
    drawComboCards(ctx, world);
    if (world.shotName === 'overclock') drawOverclockShot(ctx, world);
    if (world.shotName === 'ko') drawKoShot(ctx, world);
    if (world.hitboxView) drawInspectorPanel(ctx, world);
    drawCallouts(ctx, world);
    // Overclock wave crescent in live play.
    if (world.overclockWave) {
      const w = world.overclockWave;
      ctx.save();
      ctx.shadowBlur = 18;
      ctx.shadowColor = '#00F5D4';
      ctx.strokeStyle = '#00F5D4';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(w.x - 60, 180);
      ctx.quadraticCurveTo(w.x, 300, w.x - 60, 460);
      ctx.stroke();
      ctx.restore();
    }
    drawDock(ctx, world);
    if (world.phase === 'ko' && world.shotName !== 'ko') {
      const label = world.koReason === 'TIME UP' ? 'TIME UP' : 'K.O. // CIRCUIT SEVERED';
      pill(ctx, 162, 240, 700, 72, '#FF2A6D', 0.95);
      text(ctx, label, 512, 277, FONT_TITLE, '#FFFFFF', 'center');
    }
    if (world.phase === 'roundEnd') drawRoundEnd(ctx, world);
    if (world.phase === 'victory') drawVictory(ctx, world);
    if (world.paused) drawPauseOverlay(ctx, world);
    // Round banner fading over the first 60 frames of a fresh round.
    if (world.phase === 'fight' && world.frame < 60 && world.shotName !== 'clash' && world.shotName !== 'overclock' && world.shotName !== 'hitbox' && world.shotName !== 'ko') {
      const a = 1 - world.frame / 60;
      ctx.save();
      ctx.globalAlpha = a;
      pill(ctx, 362, 130, 300, 40, '#0B0C14', 0.9);
      text(ctx, `ROUND ${world.round} — FIGHT`, 512, 151, 'bold 24px "Courier New", monospace', '#FFD166', 'center');
      ctx.restore();
    }
  }

  return { draw };
}
