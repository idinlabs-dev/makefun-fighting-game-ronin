// Boot and the one loop: the world advances in fixed 1/60 s steps and the
// renderer paints what is there. No title screen — the game boots straight
// into Round 1 mid-clash (§3). ?shot=clash|overclock|hitbox|ko (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { STEP, WIDTH, HEIGHT } from './config.js';
import { createRandom } from './random.js';
import { createWorld, step as stepWorld, resetRound, resetMatch, nextRound } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_RESET, ACTION_CPU, ACTION_HITBOX, createInput, P1_KEYS, P2_KEYS } from './input.js';
import { SoundFX } from './audio.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(createRandom(Date.now() & 0xffffffff)() * 4294967296);

const canvas = document.getElementById('game');
canvas.width = WIDTH;
canvas.height = HEIGHT;
const status = document.getElementById('status');
const sfx = new SoundFX();
const world = createWorld(seed, sfx);

const ui = {
  setMode(mode) {
    world.mode = mode;
    if (mode === 'cpu') world.fighters[1].humanOverride = false;
    sfx.ensure(); sfx.uiTick();
  },
  toggleCpu() { ui.setMode(world.mode === 'cpu' ? '2p' : 'cpu'); },
  toggleHitbox() { world.hitboxView = !world.hitboxView; sfx.ensure(); sfx.uiTick(); },
  toggleCinematic() { world.cinematicSlowMo = !world.cinematicSlowMo; sfx.ensure(); sfx.uiTick(); },
  resetRound() { resetRound(world); sfx.ensure(); sfx.uiTick(); },
  setStage(stage) { world.stagePending = stage; sfx.ensure(); sfx.uiTick(); },
  setFighter(idx, name) {
    if (idx === 0) world.p1FighterPending = name;
    else world.p2FighterPending = name;
    sfx.ensure(); sfx.uiTick();
  },
  resume() { world.paused = false; sfx.resume(); },
};

const input = createInput(canvas);
const renderer = createRenderer(canvas, input, ui);

function announce(message) { status.textContent = message; }

function runShot(name) {
  stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let accumulator = 0;
  let last = performance.now();

  function markHumanOverride() {
    const p1Codes = Object.values(P1_KEYS);
    const p2Codes = Object.values(P2_KEYS);
    for (const code of input.pressed) {
      if (p1Codes.includes(code)) world.fighters[0].humanOverride = true;
      if (p2Codes.includes(code)) world.fighters[1].humanOverride = true;
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM) {
      if (world.phase === 'roundEnd') { nextRound(world); announce('Next round.'); }
      else if (world.phase === 'victory') { resetMatch(world); announce('Rematch.'); }
      else if (world.paused) { world.paused = false; sfx.resume(); }
    }
    if (actions & ACTION_PAUSE) {
      if (world.phase === 'fight' || world.phase === 'ko') {
        world.paused = !world.paused;
        if (world.paused) { sfx.suspend(); announce('Paused.'); }
        else { sfx.resume(); announce('Playing.'); }
      }
    }
    if (actions & ACTION_RESET) { resetRound(world); announce('Round reset.'); }
    if (actions & ACTION_CPU) { ui.toggleCpu(); announce(world.mode === 'cpu' ? 'P1 vs CPU.' : 'Two player.'); }
    if (actions & ACTION_HITBOX) { ui.toggleHitbox(); }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    markHumanOverride();
    handleActions();
    while (accumulator >= STEP) {
      stepWorld(world, input);
      accumulator -= STEP;
    }
    input.endFrame();
    renderer.draw(world);
  }

  // Audio starts only after the first real input (browsers block autoplay).
  function firstGesture() {
    sfx.ensure();
    sfx.resume();
  }
  window.addEventListener('keydown', firstGesture, { once: false });
  canvas.addEventListener('mousedown', firstGesture);

  // Leaving the tab pauses a running game rather than letting it play unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && world.phase === 'fight' && !world.paused) {
      world.paused = true;
      sfx.suspend();
      announce('Paused.');
    }
  });

  announce('RONIN // OVERCLOCK. Round 1 — fight. P1: A/D move, F light, G heavy, H overclock. P2: arrows, K light, L heavy, semicolon overclock.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
