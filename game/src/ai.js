// One AI controller, two uses: attract mode (both fighters) and the P1-vs-CPU
// opponent. Decides one action per call; the world applies it like a player
// input. Reaction delay + seeded RNG keep it deterministic per seed.
import { FIGHTERS } from './config.js';

export function createAIController(difficulty = 0.6) {
  let reactionFrames = 0;
  let plan = 'approach';
  return {
    decide(world, self, foe, rng) {
      if (reactionFrames > 0) {
        reactionFrames -= 1;
        return 'hold';
      }
      reactionFrames = 12;
      const dist = Math.abs(foe.x - self.x);
      const lightRange = self.def.lightRange + 40;
      const roll = rng();

      // Panic: high posture -> retreat and dash away.
      if (self.posture >= 80) {
        plan = 'retreat';
        return roll < 0.5 ? 'retreat' : 'dash-retreat';
      }
      // Punish: foe is posture-broken and we still hold an orb.
      if (foe.posture >= 80 && self.overclockOrbs > 0 && dist < 400) return 'overclock';
      // Guard when the foe starts an attack close by.
      if ((foe.state === 'ATTACK_STARTUP' || foe.state === 'ATTACK_ACTIVE') && dist < 150) {
        if (rng() < 0.35) return rng() < 0.15 ? 'deflect' : 'guard';
      }
      if (dist > lightRange) {
        if (rng() < 0.1) return 'jump-approach';
        return 'approach';
      }
      // In range: attack, mostly light.
      if (rng() < difficulty) return roll < 0.7 ? 'light' : 'heavy';
      return 'approach';
    },
  };
}

export function fighterDef(name) {
  return FIGHTERS[name];
}
