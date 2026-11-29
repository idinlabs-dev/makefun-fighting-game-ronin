[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/idinlabs-dev/makefun-fighting-game-ronin/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/idinlabs-dev/makefun-fighting-game-ronin/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

# RONIN // OVERCLOCK — Two-Player Fighting Game

A grounded 2D weapon duelist for two players on one keyboard. KAZE-01 and AKUMA-9
clash katanas on a neon cyber-bridge: footsies, perfect deflects, a posture gauge
that shatters guards, and an Overclock Surge that slows time and fires a
full-screen crescent wave. The game boots straight into Round 1 mid-clash —
no title screen, no empty stage.

## How to play

| Action | P1 | P2 |
|---|---|---|
| Move left / right | A / D | ← / → |
| Jump | W | ↑ |
| Guard / Perfect Deflect (tap ≤8f) | hold / tap S | hold / tap ↓ |
| Light attack | F | K |
| Heavy attack | G | L |
| Overclock Surge (1 orb) | H | ; |
| Dash (Shadow Evade) | double-tap A or D | double-tap ← or → |

Global keys: `Space` confirm / next round / rematch, `P` or `Esc` pause,
`R` reset round, `V` toggle hitbox view, `C` toggle P1-vs-CPU mode.
The pause menu holds stage select, character select, and toggles.
The four dock pills at the bottom are clickable with the mouse.

First to 2 round wins takes the match. Timer 99 seconds. Posture builds on
hits and blocks; at 100% the guard shatters for a 90-frame stagger.

## How to run

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network, no external assets — plain Canvas 2D + procedural
Web Audio, ES modules only.

## Screenshots

```sh
chromium --headless=new --disable-gpu --screenshot=screenshots/1-clash.jpg \
  --window-size=1024,576 --virtual-time-budget=3000 \
  "http://localhost:8080/?shot=clash&seed=1"
# repeat for overclock, hitbox, ko
```

## Roster

- **KAZE-01** — cyan katana ronin, balanced, scarf physics
- **AKUMA-9** — crimson Odachi oni, long reach, slow
- **VALKYRIE-X** — violet twin plasma lances, fastest, longest light
- **ZERO-MONK** — jade prayer beads, bead-whip arcs

## Stages

- **Cyber-Bridge** (default) — pagoda silhouettes, neon rain, moon disc
- **Reactor Core** — pulsing teal reactor rings, amber hazard stripes
- **Crimson Dojo** — paper lanterns, gold torii, falling petals
