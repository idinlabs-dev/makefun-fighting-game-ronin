// Screenshot scenes behind ?shot=clash|overclock|hitbox|ko (with &seed=1).
// Every scene is set by DIRECT ASSIGNMENT of the exact staged values — never
// by stepping the simulation forward. Particle positions come only from the
// seeded RNG, called in a fixed order, so the frame is pixel-identical on
// every load with the same ?shot=&seed=.
import { MOVES } from './config.js';
import { resetToClash } from './world.js';
import {
  createParticleStore, spawnClashSparks, spawnShockwaveRing, spawnGlassShards, spawnEmbers,
} from './particles.js';

/** Set `world` to the named scene and return the shot name (unknown -> clash). */
export function stageShot(name, world) {
  const shot = ['clash', 'overclock', 'hitbox', 'ko'].includes(name) ? name : 'clash';
  resetToClash(world);
  world.shotName = shot;
  const [p1, p2] = world.fighters;

  if (shot === 'clash') {
    // Exact §3 state — resetToClash already set it verbatim.
    world.mode = '2p';
    world.hitboxView = false;
    return shot;
  }

  if (shot === 'overclock') {
    p1.x = 430; p1.y = 340;
    p1.state = 'OVERCLOCK';
    p1.stateFrame = 10;
    p1.hp = 820;
    p1.posture = 20;
    p1.overclockOrbs = 0;
    p1.combo = 0; p1.comboDamage = 0;
    p2.x = 590; p2.y = 340;
    p2.state = 'POSTURE_BREAK';
    p2.stateFrame = 30;
    p2.hp = 340;
    p2.posture = 100;
    world.matchTimer = 61;
    world.overclockActive = true;
    world.callouts = [];
    world.particles = createParticleStore();
    // Fixed particle order: shards, then sparks along the crescent, then ring.
    spawnGlassShards(world.particles, world.rng, 590, 340, 40);
    for (let i = 0; i < 12; i += 1) {
      const t = i / 11;
      const cx = 300 + (724 - 300) * t;
      const cy = 120 + (456 - 120) * t - Math.sin(t * Math.PI) * 40;
      world.particles.sparks.push({
        x: cx, y: cy, vx: (world.rng() - 0.5) * 2, vy: (world.rng() - 0.5) * 2,
        life: 30, age: 0, size: 3 + world.rng() * 2, color: '#00F5D4',
      });
    }
    spawnShockwaveRing(world.particles, 590, 340, 90, 0.8);
    return shot;
  }

  if (shot === 'hitbox') {
    world.stagePending = 'reactor-core';
    world.p1FighterPending = 'VALKYRIE-X';
    world.p2FighterPending = 'ZERO-MONK';
    resetToClash(world);
    world.shotName = shot;
    const [v1, v2] = world.fighters;
    v1.x = 400; v1.y = 340;
    v1.state = 'ATTACK_ACTIVE';
    v1.stateFrame = 2;
    v1.attackKind = 'light';
    v1.attackStartup = MOVES.light.startup;
    v1.hp = 900; v1.posture = 30;
    v1.combo = 0; v1.comboDamage = 0;
    v1.stats.maxCombo = 0; v1.stats.damageDealt = 0;
    v2.x = 624; v2.y = 340;
    v2.state = 'ATTACK_ACTIVE';
    v2.stateFrame = 2;
    v2.attackKind = 'light';
    v2.attackStartup = MOVES.light.startup;
    v2.hp = 880; v2.posture = 45;
    world.matchTimer = 78;
    world.hitboxView = true;
    world.mode = '2p';
    world.callouts = [];
    world.particles = createParticleStore();
    world.frame = 12;
    return shot;
  }

  // ko
  p1.x = 470; p1.y = 340;
  p1.state = 'VICTORY_POSE';
  p1.hp = 640;
  p1.posture = 40;
  p1.roundsWon = 1;
  p1.combo = 0; p1.comboDamage = 0;
  p2.x = 660; p2.y = 340;
  p2.state = 'KO_DOWN';
  p2.hp = 0;
  p2.posture = 100;
  world.matchTimer = 23;
  world.callouts = [];
  world.particles = createParticleStore();
  spawnEmbers(world.particles, world.rng, 660, 340, 16);
  spawnShockwaveRing(world.particles, 660, 340, 120, 0.35);
  return shot;
}
