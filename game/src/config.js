// Single source of truth: canvas size, palette, roster, move frame data, tuning.
export const WIDTH = 1024;
export const HEIGHT = 576;
export const STEP = 1 / 60;
export const FLOOR_Y = 460;
export const GRAVITY = 0.6;
export const JUMP_VY = -11;
export const MIN_X = 60;
export const MAX_X = 964;
export const PUSHBOX_MIN = 70;
export const ROUND_TIME = 99;
export const ROUNDS_TO_WIN = 2;

export const PALETTE = {
  bg: '#0B0C14',
  cyan: '#00F5D4',
  crimson: '#FF2A6D',
  amber: '#FFB703',
  gold: '#FFD166',
  mint: '#00BBF9',
  orange: '#FF6B35',
  slate: '#111424',
  panel: '#16192B',
  white: '#FFFFFF',
};

export const STAGES = ['cyber-bridge', 'reactor-core', 'crimson-dojo'];
export const STAGE_LABELS = {
  'cyber-bridge': 'CYBER-BRIDGE',
  'reactor-core': 'REACTOR CORE',
  'crimson-dojo': 'CRIMSON DOJO',
};

// Roster: same move skeleton, different numbers + rig + palette per fighter.
export const FIGHTERS = {
  'KAZE-01': {
    name: 'KAZE-01', color: '#00F5D4', color2: '#00BBF9', speed: 3.4,
    lightRange: 95, lightDamage: 45, heavyRange: 120, heavyDamage: 90,
    jump: 'high', trait: 'scarf', weapon: 'katana',
  },
  'AKUMA-9': {
    name: 'AKUMA-9', color: '#FF2A6D', color2: '#FF6B35', speed: 3.0,
    lightRange: 110, lightDamage: 55, heavyRange: 135, heavyDamage: 105,
    jump: 'medium', trait: 'horns', weapon: 'odachi',
  },
  'VALKYRIE-X': {
    name: 'VALKYRIE-X', color: '#B388FF', color2: '#FFFFFF', speed: 3.8,
    lightRange: 130, lightDamage: 40, heavyRange: 125, heavyDamage: 80,
    jump: 'high', trait: 'lances', weapon: 'lance',
  },
  'ZERO-MONK': {
    name: 'ZERO-MONK', color: '#2A9D8F', color2: '#FFD166', speed: 3.2,
    lightRange: 100, lightDamage: 50, heavyRange: 115, heavyDamage: 95,
    jump: 'medium', trait: 'beads', weapon: 'beads',
  },
};
export const FIGHTER_NAMES = ['KAZE-01', 'AKUMA-9', 'VALKYRIE-X', 'ZERO-MONK'];

// Frame data at 60 fps: startup / active / recovery (frames).
export const MOVES = {
  light: { startup: 6, active: 4, recovery: 10, blockstun: 8, hitstop: 6, postureHit: 12, postureBlock: 8 },
  heavy: { startup: 14, active: 5, recovery: 22, blockstun: 14, hitstop: 10, postureHit: 22, postureBlock: 18 },
};
export const DEFLECT_WINDOW = 8;
export const DEFLECT_COUNTER_FRAMES = 6;
export const DEFLECT_ATTACKER_RECOVERY = 12;
export const COMBO_WINDOW = 45;
export const POSTURE_BREAK_FRAMES = 90;
export const POSTURE_DECAY_RATE = 6; // per second after 1.5 s without a hit
export const OVERCLOCK_STARTUP = 10;
export const OVERCLOCK_RECOVERY = 30;
export const OVERCLOCK_DAMAGE = 150;
export const OVERCLOCK_POSTURE = 100;
export const OVERCLOCK_PUNISH_DAMAGE = 300;
export const DASH_FRAMES = 12;
export const DASH_INVULN_FRAMES = 8;
export const DASH_DISTANCE = 140;
export const HURTBOX_W = 64;
export const HURTBOX_H = 150;
