// Frame data, hit resolution, deflect, posture, overclock, combos.
// Pure functions over the world state: world.js owns the step loop, this
// module owns the rules that decide what a connecting hit does.
import {
  MOVES, DEFLECT_WINDOW, DEFLECT_COUNTER_FRAMES, DEFLECT_ATTACKER_RECOVERY,
  COMBO_WINDOW, POSTURE_BREAK_FRAMES, OVERCLOCK_DAMAGE, OVERCLOCK_POSTURE,
  OVERCLOCK_PUNISH_DAMAGE, HURTBOX_W, HURTBOX_H,
} from './config.js';
import { spawnClashSparks, spawnShockwaveRing, spawnGlassShards, spawnSlashArc } from './particles.js';

/** Damage scale on hit n of a combo: hit 3 lands at 85%. */
export function comboDamageScale(n) {
  return Math.max(0.5, 1 - 0.075 * (n - 1));
}

export function hurtboxOf(f) {
  return { x: f.x - HURTBOX_W / 2, y: f.y - HURTBOX_H / 2, w: HURTBOX_W, h: HURTBOX_H };
}

export function hitboxOf(f) {
  if (!f.attackKind) return null;
  const move = MOVES[f.attackKind];
  const range = f.attackKind === 'light' ? f.def.lightRange : f.def.heavyRange;
  const x = f.facing > 0 ? f.x + HURTBOX_W / 2 : f.x - HURTBOX_W / 2 - range;
  return { x, y: f.y - 30, w: range, h: 60, move };
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/** Start an attack if the fighter is free to act. Returns true when it started. */
export function startAttack(world, f, kind, sfx) {
  if (f.state !== 'IDLE' && f.state !== 'WALK' && f.state !== 'GUARD') return false;
  if (!f.onGround && f.airAttack) return false;
  const move = MOVES[kind];
  const extra = f.onGround ? 0 : 2;
  f.state = 'ATTACK_STARTUP';
  f.stateFrame = 0;
  f.attackKind = kind;
  f.attackStartup = move.startup + extra;
  f.hitDone = false;
  f.airAttack = !f.onGround;
  f.stats.attacks += 1;
  return true;
}

/** Advance one fighter's attack state machine; returns 'active' while in active frames. */
export function advanceAttack(f) {
  if (f.state !== 'ATTACK_STARTUP' && f.state !== 'ATTACK_ACTIVE' && f.state !== 'ATTACK_RECOVERY') {
    return null;
  }
  f.stateFrame += 1;
  const move = MOVES[f.attackKind];
  if (f.state === 'ATTACK_STARTUP' && f.stateFrame >= f.attackStartup) {
    f.state = 'ATTACK_ACTIVE';
    f.stateFrame = 0;
    return 'active';
  }
  if (f.state === 'ATTACK_ACTIVE') {
    if (f.stateFrame >= move.active) {
      f.state = 'ATTACK_RECOVERY';
      f.stateFrame = 0;
      return 'recovery';
    }
    return 'active';
  }
  if (f.state === 'ATTACK_RECOVERY' && f.stateFrame >= move.recovery) {
    f.state = 'IDLE';
    f.stateFrame = 0;
    f.attackKind = null;
  }
  return null;
}

export function applyPostureDamage(world, f, amount) {
  f.posture = Math.min(100, f.posture + amount);
  f.lastDamageAtFrame = world.frame;
  if (f.posture >= 100 && f.state !== 'POSTURE_BREAK') {
    triggerPostureBreak(world, f);
  }
}

export function triggerPostureBreak(world, f) {
  f.state = 'POSTURE_BREAK';
  f.stateFrame = 0;
  f.posture = 100;
  world.hitStop = Math.max(world.hitStop, 14);
  spawnGlassShards(world.particles, world.rng, f.x, f.y, 24);
  spawnShockwaveRing(world.particles, f.x, f.y, 60);
  world.callouts.push({
    text: 'GUARD CRUSH!', x: f.x - 90, y: f.y - 130, w: 180, h: 32,
    color: '#FFD166', bg: '#0B0C14', frames: 60,
  });
  world.sfx.guardBreak();
}

function addFloater(world, x, y, text, color) {
  world.floaters.push({ x, y, text, color, age: 0, life: 30 });
}

function addFrameTag(world, defender, text) {
  world.floaters.push({
    x: defender.x - 60, y: defender.y - 120, text, color: '#FFD166', age: 0, life: 30,
  });
}

/**
 * Resolve one connecting swing. Handles perfect deflect, guard (chip + posture),
 * clean hit (damage scaling, combo, hit-stop, posture) and the frame-advantage tag.
 */
export function resolveHit(world, attacker, defender, impactX, impactY) {
  const move = MOVES[attacker.attackKind];
  const inDeflectWindow = defender.state === 'GUARD'
    && world.frame - defender.guardTapFrame <= DEFLECT_WINDOW
    && defender.facing !== attacker.facing;
  const guarding = defender.state === 'GUARD' && defender.facing !== attacker.facing;

  if (inDeflectWindow) {
    defender.stats.parries += 1;
    defender.counterWindow = DEFLECT_COUNTER_FRAMES;
    attacker.state = 'ATTACK_RECOVERY';
    attacker.stateFrame = 0;
    attacker.attackKind = null;
    attacker.stateFrame = -DEFLECT_ATTACKER_RECOVERY; // +12f recovery on the attacker
    spawnSlashArc(world.particles, impactX - 40, impactY - 20, impactX + 40, impactY + 20, defender.def.color);
    world.callouts.push({
      text: 'PARRY CRIT!', x: defender.x - 80, y: defender.y - 130, w: 160, h: 32,
      color: '#FFD166', bg: '#0B0C14', frames: 40,
    });
    world.sfx.deflect();
    return 'deflect';
  }

  if (guarding) {
    const chip = Math.round((attacker.attackKind === 'light' ? attacker.def.lightDamage : attacker.def.heavyDamage) * 0.1);
    defender.hp = Math.max(0, defender.hp - chip);
    applyPostureDamage(world, defender, move.postureBlock);
    defender.blockstun = move.blockstun;
    const adv = move.blockstun - move.recovery;
    addFrameTag(world, defender, adv >= 0 ? `+${adv} ON BLOCK` : `${adv} ON BLOCK`);
    spawnClashSparks(world.particles, world.rng, impactX, impactY, 8);
    world.hitStop = Math.max(world.hitStop, 3);
    world.sfx.lightHit();
    return 'blocked';
  }

  // Clean hit.
  const base = attacker.attackKind === 'light' ? attacker.def.lightDamage : attacker.def.heavyDamage;
  const withinCombo = world.frame - attacker.lastHitAtFrame <= COMBO_WINDOW && attacker.combo > 0;
  attacker.combo = withinCombo ? attacker.combo + 1 : 1;
  let scale = comboDamageScale(attacker.combo);
  if (attacker.counterWindow > 0) scale *= 1.25;
  let damage = Math.round(base * scale);
  if (defender.state === 'POSTURE_BREAK') damage = Math.round(damage * 1.5);
  defender.hp = Math.max(0, defender.hp - damage);
  attacker.comboDamage += damage;
  attacker.lastHitAtFrame = world.frame;
  attacker.stats.hits += 1;
  attacker.stats.damageDealt += damage;
  attacker.stats.maxCombo = Math.max(attacker.stats.maxCombo, attacker.combo);
  applyPostureDamage(world, defender, move.postureHit);
  defender.state = 'HITSTUN';
  defender.stateFrame = 0;
  defender.blockstun = 0;
  world.hitStop = Math.max(world.hitStop, move.hitstop);
  world.flashFrames = 1;
  spawnClashSparks(world.particles, world.rng, impactX, impactY, 14);
  spawnShockwaveRing(world.particles, impactX, impactY, 30, 0.6);
  addFloater(world, impactX, impactY - 20, String(damage), attacker.counterWindow > 0 ? '#FFD166' : '#FFFFFF');
  if (attacker.attackKind === 'heavy') world.sfx.heavyHit();
  else world.sfx.lightHit();
  return 'hit';
}

/** Test whether the attacker's active hitbox touches the defender this frame. */
export function testAttackHit(world, attacker, defender) {
  if (attacker.state !== 'ATTACK_ACTIVE' || attacker.hitDone) return null;
  if (defender.invuln > 0) return null;
  const hb = hitboxOf(attacker);
  if (!hb) return null;
  const hurt = hurtboxOf(defender);
  if (!rectsOverlap(hb, hurt)) return null;
  attacker.hitDone = true;
  const impactX = attacker.facing > 0 ? Math.min(hb.x + hb.w, hurt.x + hurt.w) : Math.max(hb.x, hurt.x);
  const impactY = attacker.y - 10;
  return { impactX, impactY };
}

/** Overclock Surge: startup -> slow-mo -> full-screen crescent wave. */
export function triggerOverclockSurge(world, f, sfx) {
  if (f.overclockOrbs <= 0) return false;
  if (f.state !== 'IDLE' && f.state !== 'WALK' && f.state !== 'GUARD') return false;
  f.overclockOrbs -= 1;
  f.state = 'OVERCLOCK';
  f.stateFrame = 0;
  world.slowMo = 0.25;
  world.slowMoFrames = 90;
  world.overclockActive = true;
  sfx.overclock();
  sfx.startDrone();
  return true;
}

export function updateOverclockWave(world, f, foe) {
  const wave = world.overclockWave;
  if (!wave) return;
  wave.x += wave.dir * 18;
  if ((wave.dir > 0 && wave.x >= foe.x - 20) || (wave.dir < 0 && wave.x <= foe.x + 20)) {
    const punish = foe.state === 'POSTURE_BREAK';
    const damage = punish ? OVERCLOCK_PUNISH_DAMAGE : OVERCLOCK_DAMAGE;
    foe.hp = Math.max(0, foe.hp - damage);
    f.stats.damageDealt += damage;
    f.stats.hits += 1;
    applyPostureDamage(world, foe, OVERCLOCK_POSTURE);
    foe.state = 'HITSTUN';
    foe.stateFrame = 0;
    world.hitStop = Math.max(world.hitStop, 14);
    world.flashFrames = 1;
    spawnClashSparks(world.particles, world.rng, foe.x, foe.y - 10, 20);
    addFloater(world, foe.x, foe.y - 40, String(damage), '#FFD166');
    world.sfx.heavyHit();
    world.overclockWave = null;
    return;
  }
  if (wave.x < -40 || wave.x > 1064) world.overclockWave = null;
}
