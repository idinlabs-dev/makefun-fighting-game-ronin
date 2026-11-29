// Game state: creation, the exact t=0 mid-clash init, the fixed-step loop,
// rounds / timer / KO / victory flow, human-vs-AI control, dash / jump / guard.
import {
  WIDTH, STEP, GRAVITY, JUMP_VY, MIN_X, MAX_X, PUSHBOX_MIN, ROUND_TIME,
  ROUNDS_TO_WIN, FIGHTER_NAMES, STAGES, MOVES, DASH_FRAMES, DASH_INVULN_FRAMES,
  DASH_DISTANCE, POSTURE_BREAK_FRAMES, POSTURE_DECAY_RATE, COMBO_WINDOW,
} from './config.js';
import { createRandom } from './random.js';
import { createFighter } from './fighters.js';
import { createAIController } from './ai.js';
import {
  startAttack, advanceAttack, resolveHit, testAttackHit, applyPostureDamage,
  triggerOverclockSurge, updateOverclockWave,
} from './combat.js';
import {
  createParticleStore, spawnClashSparks, spawnShockwaveRing, spawnGlassShards,
  spawnEmbers, spawnSlashArc, updateParticles,
} from './particles.js';
import { P1_KEYS, P2_KEYS } from './input.js';

export function createWorld(seed, sfx) {
  const rng = createRandom(seed);
  const world = {
    seed, rng, sfx,
    stage: 'cyber-bridge',
    stagePending: 'cyber-bridge',
    p1Fighter: 'KAZE-01', p2Fighter: 'AKUMA-9',
    p1FighterPending: 'KAZE-01', p2FighterPending: 'AKUMA-9',
    round: 1,
    matchTimer: 94,
    timerFrames: 0,
    phase: 'fight',
    phaseFrame: 0,
    koWinner: null,
    koReason: 'KO',
    drawRound: false,
    hitStop: 0,
    slowMo: 1,
    slowMoFrames: 0,
    overclockActive: false,
    overclockWave: null,
    flashFrames: 0,
    mode: '2p',
    hitboxView: false,
    paused: false,
    cinematicSlowMo: true,
    frame: 0,
    shotName: null,
    fighters: [],
    particles: createParticleStore(),
    floaters: [],
    callouts: [],
    ai: [createAIController(0.6), createAIController(0.6)],
    aiAction: [null, null],
    aiActionFrames: [0, 0],
    aiGuardFrames: [0, 0],
  };
  resetToClash(world);
  return world;
}

/** The exact t=0 mid-clash state (SPEC §3). Synchronous, before first render. */
export function resetToClash(world) {
  const rng = world.rng;
  world.stage = world.stagePending;
  world.fighters = [
    createFighter(0, world.p1FighterPending, 390, 340, 1),
    createFighter(1, world.p2FighterPending, 630, 340, -1),
  ];
  world.p1Fighter = world.p1FighterPending;
  world.p2Fighter = world.p2FighterPending;
  const p1 = world.fighters[0];
  const p2 = world.fighters[1];
  p1.state = 'ATTACK_ACTIVE';
  p1.stateFrame = 2;
  p1.attackKind = 'light';
  p1.attackStartup = MOVES.light.startup;
  p1.hp = 820;
  p1.posture = 65;
  p1.combo = 4;
  p1.comboDamage = 185;
  p1.stats.maxCombo = 4;
  p1.stats.damageDealt = 185;
  p1.lastHitAtFrame = 0;
  p2.state = 'PARRY_IMPACT';
  p2.stateFrame = 0;
  p2.hp = 760;
  p2.posture = 88;
  p2.combo = 0;
  world.round = 1;
  world.matchTimer = 94;
  world.timerFrames = 0;
  world.phase = 'fight';
  world.phaseFrame = 0;
  world.koWinner = null;
  world.drawRound = false;
  world.hitStop = 0;
  world.slowMo = 1;
  world.slowMoFrames = 0;
  world.overclockActive = false;
  world.overclockWave = null;
  world.flashFrames = 0;
  world.frame = 0;
  world.shotName = null;
  world.particles = createParticleStore();
  world.floaters = [];
  world.callouts = [
    { text: '⚡ BLADE CLASH!', x: 442, y: 215, w: 140, h: 32, color: '#0B0C14', bg: '#FFD166', frames: 9999 },
  ];
  // Fixed particle order: sparks, then rings.
  spawnClashSparks(world.particles, rng, 512, 300, 28);
  spawnShockwaveRing(world.particles, 512, 300, 35);
  spawnShockwaveRing(world.particles, 512, 300, 70);
  spawnSlashArc(world.particles, 390, 320, 520, 295, '#00F5D4');
}

/** Fresh round: full hp, no posture, timer 99, wins kept. */
export function resetRound(world) {
  const wins = [world.fighters[0].roundsWon, world.fighters[1].roundsWon];
  const overrides = [world.fighters[0].humanOverride, world.fighters[1].humanOverride];
  world.stage = world.stagePending;
  world.p1Fighter = world.p1FighterPending;
  world.p2Fighter = world.p2FighterPending;
  world.fighters = [
    createFighter(0, world.p1Fighter, 390, 340, 1),
    createFighter(1, world.p2Fighter, 630, 340, -1),
  ];
  world.fighters[0].roundsWon = wins[0];
  world.fighters[1].roundsWon = wins[1];
  world.fighters[0].humanOverride = overrides[0];
  world.fighters[1].humanOverride = overrides[1];
  world.matchTimer = ROUND_TIME;
  world.timerFrames = 0;
  world.phase = 'fight';
  world.phaseFrame = 0;
  world.koWinner = null;
  world.drawRound = false;
  world.hitStop = 0;
  world.slowMo = 1;
  world.slowMoFrames = 0;
  world.overclockActive = false;
  world.overclockWave = null;
  world.flashFrames = 0;
  world.particles = createParticleStore();
  world.floaters = [];
  world.callouts = [];
  world.aiAction = [null, null];
  world.aiActionFrames = [0, 0];
}

export function resetMatch(world) {
  world.fighters[0].roundsWon = 0;
  world.fighters[1].roundsWon = 0;
  world.round = 1;
  resetRound(world);
}

export function nextRound(world) {
  if (world.phase === 'victory') { resetMatch(world); return; }
  if (world.drawRound) { resetRound(world); return; }
  world.round += 1;
  resetRound(world);
}

function endRound(world, winner, reason) {
  world.phase = 'ko';
  world.phaseFrame = 0;
  world.koWinner = winner;
  world.koReason = reason;
  world.drawRound = false;
  world.slowMo = world.cinematicSlowMo ? 0.2 : 1;
  world.slowMoFrames = world.cinematicSlowMo ? 72 : 0;
  if (winner !== null) {
    const w = world.fighters[winner];
    const l = world.fighters[1 - winner];
    w.roundsWon += 1;
    w.state = 'VICTORY_POSE';
    w.stateFrame = 0;
    l.state = 'KO_DOWN';
    l.stateFrame = 0;
    spawnEmbers(world.particles, world.rng, l.x, l.y, 16);
    spawnShockwaveRing(world.particles, l.x, l.y, 120, 0.35);
    world.sfx.ko();
  }
}

function finishKoPhase(world) {
  world.phase = 'roundEnd';
  world.phaseFrame = 0;
  world.slowMo = 1;
  world.slowMoFrames = 0;
  if (world.koWinner !== null && world.fighters[world.koWinner].roundsWon >= ROUNDS_TO_WIN) {
    world.phase = 'victory';
  }
}

function applyHumanInput(world, f, foe, keys, pressed) {
  const map = f.id === 0 ? P1_KEYS : P2_KEYS;
  // Guard tap tracking (for Perfect Deflect).
  if (pressed.has(map.guard)) {
    f.guardTapFrame = world.frame;
    f.lastGuardStart = world.frame;
  }
  const guardHeld = keys.has(map.guard);
  const left = keys.has(map.left);
  const right = keys.has(map.right);
  // Double-tap dash.
  for (const [dirKey, dir] of [[map.left, -1], [map.right, 1]]) {
    if (pressed.has(dirKey)) {
      if (f.dashTapDir === dir && world.frame - f.dashTapAt <= 20 && f.state !== 'DASH') {
        f.state = 'DASH';
        f.stateFrame = 0;
        f.dashDir = dir;
        f.invuln = DASH_INVULN_FRAMES;
        world.sfx.dash();
      }
      f.dashTapAt = world.frame;
      f.dashTapDir = dir;
    }
  }
  if (f.state === 'GUARD') {
    if (!guardHeld || f.blockstun > 0) {
      if (f.blockstun <= 0) { f.state = 'IDLE'; f.stateFrame = 0; }
    }
    return;
  }
  if (f.state !== 'IDLE' && f.state !== 'WALK') return;
  if (guardHeld) {
    f.state = 'GUARD';
    f.stateFrame = 0;
    return;
  }
  if (pressed.has(map.jump) && f.onGround) {
    f.vy = JUMP_VY;
    f.onGround = false;
    world.sfx.jump();
  }
  if (pressed.has(map.light)) { startAttack(world, f, 'light', world.sfx); return; }
  if (pressed.has(map.heavy)) { startAttack(world, f, 'heavy', world.sfx); return; }
  if (pressed.has(map.overclock)) { triggerOverclockSurge(world, f, world.sfx); return; }
  // Walk.
  let dir = 0;
  if (left) dir -= 1;
  if (right) dir += 1;
  if (dir !== 0) {
    f.state = 'WALK';
    f.x += dir * f.def.speed;
  } else {
    f.state = 'IDLE';
  }
}

function applyAIInput(world, f, foe, idx) {
  if (world.aiActionFrames[idx] > 0) {
    world.aiActionFrames[idx] -= 1;
  } else {
    const action = world.ai[idx].decide(world, f, foe, world.rng);
    world.aiAction[idx] = action;
    world.aiActionFrames[idx] = action === 'guard' || action === 'deflect' ? 10 : 6;
  }
  const action = world.aiAction[idx];
  if (action === 'guard' || action === 'deflect') {
    if (f.state === 'IDLE' || f.state === 'WALK') {
      f.state = 'GUARD';
      f.stateFrame = 0;
      if (action === 'deflect') f.guardTapFrame = world.frame;
    }
    return;
  }
  if (f.state === 'GUARD') { f.state = 'IDLE'; f.stateFrame = 0; }
  if (f.state !== 'IDLE' && f.state !== 'WALK') return;
  const toward = foe.x > f.x ? 1 : -1;
  if (action === 'approach' || action === 'jump-approach') {
    if (action === 'jump-approach' && f.onGround) { f.vy = JUMP_VY; f.onGround = false; }
    f.state = 'WALK';
    f.x += toward * f.def.speed;
  } else if (action === 'retreat' || action === 'dash-retreat') {
    f.state = 'WALK';
    f.x -= toward * f.def.speed;
    if (action === 'dash-retreat' && f.state !== 'DASH') {
      f.state = 'DASH';
      f.stateFrame = 0;
      f.dashDir = -toward;
      f.invuln = DASH_INVULN_FRAMES;
    }
  } else if (action === 'light') {
    startAttack(world, f, 'light', world.sfx);
  } else if (action === 'heavy') {
    startAttack(world, f, 'heavy', world.sfx);
  } else if (action === 'overclock') {
    triggerOverclockSurge(world, f, world.sfx);
  } else {
    f.state = 'IDLE';
  }
}

function stepFighter(world, f, foe, input, idx) {
  const isHuman = f.id === 0 ? f.humanOverride : (world.mode === 'cpu' ? false : f.humanOverride);
  // State timers.
  if (f.blockstun > 0) f.blockstun -= 1;
  if (f.counterWindow > 0) f.counterWindow -= 1;
  if (f.invuln > 0) f.invuln -= 1;
  if (f.deflectWindow > 0) f.deflectWindow -= 1;

  switch (f.state) {
    case 'PARRY_IMPACT':
      f.stateFrame += 1;
      if (f.stateFrame >= 8) { f.state = 'IDLE'; f.stateFrame = 0; }
      return;
    case 'HITSTUN':
      f.stateFrame += 1;
      if (f.stateFrame >= 12) { f.state = 'IDLE'; f.stateFrame = 0; }
      return;
    case 'POSTURE_BREAK':
      f.stateFrame += 1;
      if (f.stateFrame >= POSTURE_BREAK_FRAMES) {
        f.state = 'IDLE';
        f.stateFrame = 0;
        f.posture = 30;
      }
      return;
    case 'DASH': {
      f.stateFrame += 1;
      const per = DASH_DISTANCE / DASH_FRAMES;
      f.x += (f.dashDir || f.facing) * per;
      if (f.stateFrame >= DASH_FRAMES + 6) { f.state = 'IDLE'; f.stateFrame = 0; }
      break;
    }
    case 'OVERCLOCK': {
      f.stateFrame += 1;
      if (f.stateFrame === 10 && !world.overclockWave) {
        world.overclockWave = { x: f.x + f.facing * 40, dir: f.facing, owner: f.id };
        spawnSlashArc(world.particles, f.x, f.y - 60, f.x + f.facing * 300, f.y + 40, '#00F5D4');
      }
      if (f.stateFrame >= 40) { f.state = 'IDLE'; f.stateFrame = 0; }
      break;
    }
    case 'ATTACK_STARTUP':
    case 'ATTACK_ACTIVE':
    case 'ATTACK_RECOVERY': {
      advanceAttack(f);
      const hit = testAttackHit(world, f, foe);
      if (hit) resolveHit(world, f, foe, hit.impactX, hit.impactY);
      break;
    }
    case 'VICTORY_POSE':
    case 'KO_DOWN':
      return;
    default:
      break;
  }

  // Vertical physics.
  if (!f.onGround) {
    f.vy += GRAVITY;
    f.y += f.vy;
    if (f.y >= 340) { f.y = 340; f.vy = 0; f.onGround = true; }
  }

  // Facing flips only while free to act.
  if ((f.state === 'IDLE' || f.state === 'WALK' || f.state === 'GUARD') && foe.x !== f.x) {
    f.facing = foe.x > f.x ? 1 : -1;
  }

  // Posture decay after 1.5 s without taking a hit.
  if (f.posture > 0 && world.frame - f.lastDamageAtFrame > 90) {
    f.posture = Math.max(0, f.posture - POSTURE_DECAY_RATE / 60);
  }
  // Combo expiry.
  if (f.combo > 0 && world.frame - f.lastHitAtFrame > COMBO_WINDOW) {
    f.combo = 0;
    f.comboDamage = 0;
  }

  if (world.phase !== 'fight') return;
  if (isHuman && input) applyHumanInput(world, f, foe, input.keys, input.pressed);
  else if (!isHuman) applyAIInput(world, f, foe, idx);
}

export function step(world, input) {
  if (world.paused) return;
  world.frame += 1;

  if (world.phase === 'ko') {
    world.phaseFrame += 1;
    updateParticles(world.particles, world.slowMo < 1 ? 0.2 : 1);
    if (world.slowMoFrames > 0) {
      world.slowMoFrames -= 1;
      if (world.slowMoFrames === 0) world.slowMo = 1;
    }
    if (world.phaseFrame >= 72) finishKoPhase(world);
    return;
  }
  if (world.phase === 'roundEnd' || world.phase === 'victory') {
    updateParticles(world.particles, 1);
    return;
  }

  // Hit-stop freezes fighters and timer; particles crawl at 0.25x.
  if (world.hitStop > 0) {
    world.hitStop -= 1;
    updateParticles(world.particles, 0.25);
    return;
  }
  if (world.flashFrames > 0) world.flashFrames -= 1;

  // Slow-mo countdown.
  if (world.slowMoFrames > 0) {
    world.slowMoFrames -= 1;
    if (world.slowMoFrames === 0) {
      world.slowMo = 1;
      world.overclockActive = false;
      world.sfx.stopDrone();
    }
  }

  // Timer ticks 1/s during play.
  world.timerFrames += 1;
  if (world.timerFrames >= 60) {
    world.timerFrames = 0;
    world.matchTimer -= 1;
  }

  // CPU mode forces P2 to stay AI.
  if (world.mode === 'cpu') world.fighters[1].humanOverride = false;

  const [p1, p2] = world.fighters;
  stepFighter(world, p1, p2, input, 0);
  stepFighter(world, p2, p1, input, 1);

  // Pushbox: fighters cannot pass through each other.
  const dx = p2.x - p1.x;
  if (Math.abs(dx) < PUSHBOX_MIN) {
    const push = (PUSHBOX_MIN - Math.abs(dx)) / 2;
    const sign = dx >= 0 ? 1 : -1;
    p1.x -= push * sign;
    p2.x += push * sign;
  }
  p1.x = Math.max(MIN_X, Math.min(MAX_X, p1.x));
  p2.x = Math.max(MIN_X, Math.min(MAX_X, p2.x));

  // Overclock wave.
  if (world.overclockWave) {
    const owner = world.fighters[world.overclockWave.owner];
    const foe = world.fighters[1 - world.overclockWave.owner];
    updateOverclockWave(world, owner, foe);
  }

  // Floaters / callouts decay.
  for (const fl of world.floaters) { fl.age += 1; fl.y -= 40 / 30; }
  world.floaters = world.floaters.filter((fl) => fl.age < fl.life);
  for (const c of world.callouts) { if (c.frames < 9000) c.frames -= 1; }
  world.callouts = world.callouts.filter((c) => c.frames > 0);

  updateParticles(world.particles, 1);

  // Round end by KO.
  if (p1.hp <= 0 || p2.hp <= 0) {
    const winner = p1.hp <= 0 ? 1 : 0;
    endRound(world, winner, 'KO');
    return;
  }
  // Round end by timer.
  if (world.matchTimer <= 0) {
    if (p1.hp === p2.hp) {
      world.phase = 'ko';
      world.phaseFrame = 0;
      world.koWinner = null;
      world.koReason = 'TIME UP';
      world.drawRound = true;
      world.slowMo = 1;
    } else {
      endRound(world, p1.hp > p2.hp ? 0 : 1, 'TIME UP');
    }
  }
}
