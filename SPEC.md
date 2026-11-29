# SPEC — RONIN // OVERCLOCK (Account 1, @idin-keren)

**Competition:** `best-two-player-fighting-game-20261129-1200` — "Make the best two-player fighting game"
**Deadline:** 2026-11-30 12:00 UTC. **Reward pool:** $100, top 50 paid.
**Concept bible:** `~/workspace/makefun-kit/aragon-fighting-game-20261129.md`, ACCOUNT 1 section only.
Account 2's SOLSTICE RUMBLE section is reference only — this entry must share NOTHING with it
(no sky/cream palette, no knockback %, no platforms, no totems, no rounded comic style).
**Work dir:** `~/workspace/makefun-fighting-1/` (do NOT touch `~/workspace/makefun-fighting-2/`).
**This document is the ONLY deliverable of the design phase.** The implementation agent follows it
exactly. Do not write game code here; do not "improve" the concept silently — any deviation from
Aragon is listed in §12 with a reason.

## 0. Non-negotiables (competition gates — violating any = invalid entry, 0, no reward)

| Gate | Limit (verified 2026-11-29 from `https://make.fun/api/competitions/best-two-player-fighting-game-20261129-1200`) |
|---|---|
| `game_files` | `game/` = plain files/dirs only (no symlinks), ≤993 entries, ≤48 MiB total, every path ≤1,000 UTF-8 bytes, `game/index.html` ≤1 MiB. Whole `/output` cap: 1,000 entries / 64 MiB shared by `game/` + `screenshots/` + `dossier.json` — stay far under. |
| `references` | ZERO network requests. Every `<script src>`, `<link href>`, import, `import()`, media `src` must be a `data:` URI or a file inside `game/`. No `http:`/`https:`/`//host` anywhere in reachable code. No webfonts, no CDN, no fetch/XHR. |
| `screenshots` | 3–4 images under `screenshots/`, each ≤256 KiB, PNG or JPEG, long side ≤1280, short side ≥480. First by name = cover. Must be real renders of this game's own code, never edited/composited/borrowed. |
| `dossier_matches` | `dossier.json` byte-for-byte what `buildDossier` (from `vendor/makefun-game.ts`, kit copy UNCHANGED) writes; ≤1.5 MiB. Dossier source text capped at 163,840 bytes — keep total game source ≤ ~110 KiB so the whole source fits in the dossier. |
| `js_parses` | Every `.js`/`.mjs` + inline module script parses as an ES module (shown, never decides validity — still, keep it clean). |
| Judge view | 1,536 tokens/entry: one contact sheet (cover large on top, others small below) + source outline (file paths, sizes, first declarations). **The judge sees the game mostly through the screenshots.** Screenshots must each read at a glance when shrunk: two fighters, health bars, moves with ranges, a round ending with a winner. Source files must be split one-job-per-file with descriptive names — the outline shows names, not code. |
| Determinism | `main.ts` runs twice in the grader; both runs must write identical bytes. No timestamps, no randomness, no `Date.now()` in `main.ts` output paths. |
| Hosting caps (top-10 only) | Game must also run with NO service worker, NO cookies, NO `eval`/`new Function`, NO wallet/password prompts, no `document.cookie` writes. Do not use any of these. |
| Originality | Own idea/art/sounds/names only. No commercial-game names, characters, art, music or levels. No copied screenshots (an image byte-identical to another account's earlier entry = disqualified copy). |

**Stack decision (binding):** plain Canvas 2D + Web Audio, ES modules, NO build step, NO external
libraries, NO vendored engine — nothing under `game/vendor/`. This keeps the dossier outline 100%
our own source and removes all network/vendor risk.

---

## 1. Repository / file plan (exact)

```
~/workspace/makefun-fighting-1/
├── SPEC.md                  ← this file (design only, NOT submitted as game code)
├── README.md                ← §8 badges + how to play + controls
├── LICENSE                  ← verbatim copy of kit starter LICENSE (MIT)
├── .makefun/owner.json      ← {"wallet": "AEQQUoxgq8fQxLpuyhLa3SfhL47pQDoWDaB3R6xwMGU"}
├── main.ts                  ← hand-in program (§8)
├── serve.ts                 ← copy of kit starter serve.ts (serves game/ on http://localhost:8080)
├── vendor/makefun-game.ts   ← kit copy, UNCHANGED (cp from starter, never edit)
├── shots.json               ← shot definitions (§4.5)
├── game/
│   ├── index.html           ← page shell, inline <style> only, one module script
│   └── src/
│       ├── main.js          ← boot, fixed-step loop, ?shot= mode, window.__shotReady
│       ├── config.js        ← canvas size, palette, tuning constants (single source of truth)
│       ├── random.js        ← mulberry32 seeded RNG (createRandom)
│       ├── input.js         ← keyboard state + mouse hit-regions (createInput)
│       ├── audio.js         ← SoundFX class, procedural Web Audio (§6)
│       ├── fighters.js      ← roster data + polygon rigs + drawFighter (§5.1)
│       ├── stages.js        ← 3 stage backgrounds + parallax + floor grid (§5.5)
│       ├── combat.js        ← frame data, hit resolution, deflect, posture, overclock, combos (§5.2–5.4)
│       ├── ai.js            ← attract AI + CPU opponent controller (§5.6)
│       ├── particles.js     ← sparks, shockwave rings, shards, trails, slash arcs
│       ├── world.js         ← game state, step(), timer, rounds, KO/victory flow
│       └── render.js        ← HUD, control dock, callouts, screens (pause / round-win / victory)
│       └── shots.js         ← stageShot(name, world): exact staged states (§4)
└── screenshots/
    ├── 1-clash.jpg          ← cover (first by name)
    ├── 2-overclock.jpg
    ├── 3-hitbox.jpg
    └── 4-ko.jpg
```

- Total `game/` target: 13 files, < 300 KiB. No other files under `game/` (no README, no assets).
- Module graph (import direction, no cycles): `main.js` → `world.js`, `render.js`, `input.js`,
  `audio.js`, `shots.js`; `world.js` → `combat.js`, `ai.js`, `fighters.js`, `particles.js`,
  `random.js`, `config.js`; `render.js` → `fighters.js`, `stages.js`, `particles.js`, `config.js`;
  `combat.js` → `config.js`, `particles.js`, `audio.js`; `shots.js` → `world.js`, `config.js`,
  `random.js`. All imports are relative (`./x.js`) — no import map, no bare specifiers.
- Every module uses named top-level `export function / export const` declarations with descriptive
  names (the judge outline lists first declarations — names must say what the code does, e.g.
  `resolveHit`, `applyPostureDamage`, `triggerOverclockSurge`, `drawHealthBar`).
- No `localStorage` dependency for gameplay (best-stats may be kept in memory only; do not rely on
  storage — hosted top-10 sites may block it). Do not read `localStorage` at boot.

## 2. Canvas & rendering contract

- Logical canvas: `width=1024`, `height=576`, fixed. CSS: `width:100vw; max-width:1024px;
  aspect-ratio:16/9;` centered on a `#0B0C14` page. Never resize the backing store.
- `index.html`: `<!doctype html>`, `<meta charset>`, `<meta viewport>`, `<title>RONIN // OVERCLOCK —
  Two-Player Fighting Game</title>`, dark page background, `<canvas id="game">` + visually-hidden
  `#status` live region (copy the starter's pattern), single
  `<script type="module" src="./src/main.js"></script>`. No other scripts, no `<link>`, no fonts.
- Renderer: Canvas 2D only. `ctx.imageSmoothingEnabled = true`. All drawing is procedural vector
  polygons (no image assets at all). Use `shadowBlur` sparingly (bloom on blades/visors only,
  ≤18) — it is the slowest call; never set it per-particle.
- Fixed timestep: `STEP = 1/60` s. Accumulator loop, max frame catch-up 0.25 s (copy starter
  `main.js` loop shape). All gameplay logic in frames (60 fps); the timer ticks 1/second of play.
- Coordinate system: origin top-left, y down. Floor line: fighters' rest anchor `y = 340`
  (torso-center anchor — see §3). Floor surface drawn `y:460..516`; ground shadow ellipse at
  `(fighter.x, 462)`.
- No title screen. The game boots straight into Round 1 mid-clash (§3). The only menu is the
  pause overlay (Esc / P). A `ROUND 1 — FIGHT` banner may fade in over the first 60 frames but
  must NOT pause or delay the simulation.

## 3. Exact t=0 init state (Aragon §b — implement literally)

Applies to: plain load (`game/index.html`, no `?shot=`) AND shot `1-clash`. State is set
synchronously before the first `render()` call — never init fighters idle and wait for input.

### 3.1 Fighters

| Field | P1 — KAZE-01 (cyan) | P2 — AKUMA-9 (crimson) |
|---|---|---|
| `x` / `y` (torso-center anchor) | 390 / 340 | 630 / 340 |
| `facing` | +1 (right) | −1 (left) |
| `state` | `ATTACK_ACTIVE` | `PARRY_IMPACT` |
| `hp` / `maxHp` | 820 / 1000 | 760 / 1000 |
| `posture` / `maxPosture` | 65 / 100 | 88 / 100 |
| `vx` / `vy` | 0 / 0 | 0 / 0 |
| `stateFrame` | 2 (2nd frame of active) | 0 |
| `roundsWon` | 0 | 0 |
| `overclockOrbs` | 1 | 1 |
| `combo` / `comboDamage` | 4 hits / 185 (P1 is mid-chain) | 0 / 0 |
| `stats` (accuracy, parries, maxCombo, damageDealt) | 0, 0, 4, 185 | 0, 0, 0, 0 |

- Impact vertex: `(512, 300)` — P1 katana arc runs cyan 170 px from `(390,320)` to `(520,295)`;
  P2 crimson Odachi meets it at `(512,300)`.
- Particles at t=0: exactly **28 clash spark particles** (white/gold, radial burst from
  `(512,300)`, speeds 15–45 px/frame-equivalent, seeded RNG §4.6) + **2 shockwave rings**
  (radius 35 and 70, `rgba(255,209,102,0.8)`, lineWidth 3, expanding).
- `matchTimer = 94` (round started at 99; 5 seconds of attract play have "already happened").
- `round = 1`, `roundWinsNeeded = 2` (best of 3). `hitStop = 0`. `slowMo = 1`.
- Attract mode: `humanOverrideP1 = false`, `humanOverrideP2 = false`; both fighters driven by
  the AI (§5.6) until the first keydown for that player sets their flag `true` (then that
  fighter is human-controlled for the rest of the session). Any P1 key (A/D/W/S/F/G/H) sets
  `humanOverrideP1`; any P2 key (arrows/K/L/;) sets `humanOverrideP2`. Mouse clicks do NOT set
  either flag. In P1-vs-CPU mode, `humanOverrideP2` is forced `false` permanently.

### 3.2 HUD — top (y:0..88), draw order: bars → clock → labels

- **P1 Health** — parallelogram slanted −15°, rect `(24, 18, 390, 28)`; fill 82% left-to-right
  gradient `#00F5D4 → #00BBF9`; 2 px white border; label `KAZE-01 • 820 / 1000 HP`, 16 px
  Courier New bold, white, at `(30, 38)` (left-aligned inside bar).
- **P1 Posture** — rect `(34, 52, 320, 16)`; fill 65% amber `#FFB703`; label
  `POSTURE STRAIN: 65%`, 14 px bold, at `(34, 66)`.
- **Center clock** — hexagon centered `(512, 44)`, bounding box `(472, 12, 80, 64)`, fill dark
  `#16192B`, 3 px gold border `#FFD166`; number `94`, 34 px bold, centered; below it at `y:84`
  the line `ROUND 1 • BEST OF 3`, 14 px bold, centered at x=512.
- **P2 Health** — parallelogram slanted +15°, rect `(610, 18, 390, 28)`; fill 76% gradient
  `#FF2A6D → #FF6B35` (drains right-to-left); 2 px white border; label
  `760 / 1000 HP • AKUMA-9`, 16 px Courier New bold, right-aligned at `(994, 38)`.
- **P2 Posture** — rect `(670, 52, 320, 16)`; fill 88% red-amber (`#FF2A6D` mixed toward
  `#FFB703`); label `POSTURE STRAIN: 88% (DANGER)`, 14 px bold, right-aligned at `(990, 66)`.
- Health/posture bars always show the CURRENT values; the numbers above are the t=0 values.
  Posture ≥85% shows `(DANGER)` and pulses the bar border (2 px, 4 Hz).

### 3.3 Mid-stage (y:120..460) — Cyber-Bridge (default stage)

- Layered parallax: Cyber-Pagoda silhouette (dark `#12152A` shapes, 2 layers, 0.3×/0.6× scroll
  vs fighters), diagonal neon rain (thin cyan streaks, 45°), moon disc (pale disc, upper right,
  `(830, 150)`, r=46, `#E8F6FF` at 0.9 alpha with cyan rim).
- P1 KAZE-01: 12-node polygon rig, deep forward lunge, conical cyber-straw hat (kasa), glowing
  cyan visor, 6-node verlet scarf chain trailing behind, katana arc cyan 170 px (see §3.1).
  Bloom: `shadowBlur 18`, cyan; white core highlight on blade edge.
- P2 AKUMA-9: shoulder plates, horned oni mask, dual-handed crimson Odachi held defensively,
  blade meeting P1's at `(512,300)`. Bloom: `shadowBlur 18`, crimson.
- Callout pill (impact): rect `(442, 215, 140, 32)`, fill `#FFD166`, text `⚡ BLADE CLASH!`
  16 px bold, color `#0B0C14`, centered. (The ⚡ glyph is drawn text, not an image.)
- Left card `(60, 210)`: dark `#0B0C14CC`, 2 px cyan left border, line 1 `4-HIT CHAIN` 22 px
  `#00F5D4`, line 2 `185 DMG • +4 FRAME ADV` 15 px white.
- Right card `(740, 210)`: dark `#0B0C14CC`, 2 px crimson right border, line 1 `DEFLECT ACTIVE`
  22 px `#FF2A6D`, line 2 `COUNTER WINDOW: 6f` 15 px `#FFD166`.
- Cards/pills: backing fill opacity 0.85 minimum; floating callouts also get either a pill or a
  3 px stroke — never bare text over busy art.

### 3.4 Floor (y:460..516) + bottom dock (y:516..576)

- Floor: perspective neon grid converging to vanishing point `(512, 300)`; vertical reflections
  of both fighters at alpha 0.22 (mirrored rig, simplified silhouette, no detail).
- **Control dock** — bar `(0, 516, 1024, 60)`, fill slate `#111424`:
  - Left (P1, cyan `#00F5D4` keycaps, white labels, 15 px bold): `[A][D] Move  [W] Jump
    [S] Parry  [F] Light  [G] Heavy  [H] Overclock`
  - Right (P2, crimson `#FF2A6D` keycaps, white labels, 15 px bold): `[←][→] Move  [↑] Jump
    [↓] Parry  [K] Light  [L] Heavy  [;] Overclock`
  - Keycap rendering: rounded rect (radius 3), dark fill `#1E2238`, 1 px colored border,
    colored letter centered.
- **Mouse bar** (`y:550`, 14 px bold, pill toggles with 0.85-opacity backing): left to right:
  `[2P LOCAL KEYBOARD (ACTIVE)]  [P1 VS CPU]  [HITBOX VIEW: ON]  [RESET ROUND]`.
  Active toggle = filled accent pill; inactive = outline pill. All four are CLICKABLE
  (mouse hit-regions registered in `input.js`, §5.7). The label of the first pill switches to
  `[P1 VS CPU (ACTIVE)]` when CPU mode is on (the two mode pills are mutually exclusive);
  hitbox pill label toggles `ON`/`OFF`.

## 4. Shot system (?shot= & seed=)

### 4.1 Contract (copied from the starter's proven shape, adapted)

- `main.js` parses `new URLSearchParams(location.search)`: `shot = params.get('shot')`,
  `seed = parseInt(params.get('seed') ?? '', 10)`; non-integer seed → random 32-bit seed
  (live play only; shots always pass `&seed=1`).
- If `shot` is present: call `stageShot(name, world)` (from `shots.js`), render the staged
  frame TWICE via `requestAnimationFrame`, then set `window.__shotReady = true`. Do NOT start
  the game loop, do NOT advance the simulation after staging, do NOT start audio. The frame
  must be pixel-identical on every load with the same `?shot=&seed=`.
- If `shot` is absent: normal boot (§3) + loop.
- Unknown `shot` name → fall back to `clash`.
- `stageShot` sets state by DIRECT ASSIGNMENT of the exact values below (never by stepping the
  simulation forward — stepping is non-deterministic across refactors and hides the numbers).
  Particle positions inside a shot come only from the seeded RNG (§4.6) called in a FIXED order.

### 4.2 Shot 1 — `1-clash.jpg` — `?shot=clash&seed=1` (COVER)

Exact §3 state, verbatim: P1 (390,340) `ATTACK_ACTIVE`, P2 (630,340) `PARRY_IMPACT`,
hp 820/760, posture 65/88, timer 94, round 1, 28 sparks + 2 rings at `(512,300)`, all HUD/dock
elements of §3.2–§3.4, stage Cyber-Bridge, fighters KAZE-01 vs AKUMA-9, hitbox view OFF,
mode 2P LOCAL KEYBOARD (ACTIVE). This is the first thing the judge sees — it must read as a
fight already happening, not a menu.

### 4.3 Shot 2 — `2-overclock.jpg` — `?shot=overclock&seed=1`

Posture break + Overclock Surge execution, stage Cyber-Bridge, KAZE-01 vs AKUMA-9, round 1.

| Field | Value |
|---|---|
| P1 KAZE-01 | `x=430, y=340`, `state=OVERCLOCK`, `hp=820`, `posture=20`, `overclockOrbs=0` (just spent), facing +1 |
| P2 AKUMA-9 | `x=590, y=340`, `state=POSTURE_BREAK`, `hp=340`, `posture=100`, facing −1 |
| `matchTimer` | 61 |
| Background | Inverted cyber-grid (grid lines cyan `#00F5D4` on near-black, pagoda silhouettes dimmed to 0.35 alpha) + slow-mo vignette (darkened edges) |
| Crescent slash | Giant cyan crescent, diagonal from `(300,120)` to `(724,456)`, lineWidth 10, gradient cyan→white core, `shadowBlur 18` |
| Particles | 40 glass-shard particles (white/gold/cyan triangles) bursting from P2 torso `(590,340)` + 12 cyan sparks along the crescent path + 1 shockwave ring radius 90 at `(590,340)` |
| Callouts | Top-center pill `(362,150,300,40)`: `POSTURE SHATTERED!` 24 px bold `#FFD166` on `#0B0C14`; below it `(352,196,320,36)`: `OVERCLOCK SURGE — DMG: 420 • GUARD CRUSH!` 20 px bold white on crimson `#FF2A6D` (this 420 is the staged punish-sequence total shown on screen, not the wave's standalone damage — see §5.4) |
| HUD/dock | Full HUD as §3.2 with these values (P2 health 34%, P2 posture 100% + `(DANGER)`); dock unchanged; mouse bar shows `[2P LOCAL KEYBOARD (ACTIVE)]` |

### 4.4 Shot 3 — `3-hitbox.jpg` — `?shot=hitbox&seed=1`

Hitbox inspector ON, roster swap, stage **Reactor Core**.

| Field | Value |
|---|---|
| Fighters | P1 **VALKYRIE-X** (twin plasma lances, white/violet `#B388FF` accents) vs P2 **ZERO-MONK** (kinetic prayer beads, jade `#2A9D8F` accents) |
| Positions | P1 `x=400, y=340`, `state=ATTACK_ACTIVE` (left lance extended); P2 `x=624, y=340`, `state=ATTACK_ACTIVE` (bead-whip extended); both mid-swing, weapons overlapping at `(512,305)` |
| `hp` / `posture` | P1 900/1000, posture 30; P2 880/1000, posture 45 |
| `matchTimer` | 78, round 1 |
| Hitbox view | ON: hurtboxes = translucent green fill `#00FF6644` + 1 px green outline; active hitboxes = translucent red fill `#FF004488` + 1 px red outline; clash zone at overlap = amber outline. Drawn OVER the fighters. |
| Inspector panel | Top-right below P2 bar, `(700,100,300,86)`, dark pill: `HITBOX VIEW: ON` 16 px bold; `P1 LANCE — ACTIVE 4f • RNG 130 • +2` 14 px; `P2 BEADS — ACTIVE 4f • RNG 110 • −1` 14 px; `FRAME: 12/60` 14 px |
| Stage | Reactor Core (§5.5): teal reactor rings + hazard stripes, floor grid amber |
| HUD/dock | Full HUD with VALKYRIE-X / ZERO-MONK labels; mouse bar shows `[HITBOX VIEW: ON]` filled |

### 4.5 Shot 4 — `4-ko.jpg` — `?shot=ko&seed=1`

KO slow-mo + round victory, stage Cyber-Bridge, KAZE-01 vs AKUMA-9, round 1.

| Field | Value |
|---|---|
| P1 KAZE-01 | `x=470, y=340`, `state=VICTORY_POSE` (katana lowered, scarf settled), `hp=640`, `posture=40`, facing +1 |
| P2 AKUMA-9 | `x=660, y=340`, `state=KO_DOWN` (fallen, lying on floor, Odachi dropped beside at `(720,440)`), `hp=0`, `posture=100` |
| `matchTimer` | 23 (time remaining when the KO landed) |
| `roundWins` | P1 1, P2 0 (round pips: P1 ●○○, P2 ○○○ — draw pips under the clock) |
| Banner | Diagonal split-screen freeze: left half normal, right half desaturated + darkened; center banner `(212,240,600,72)` fill `#FF2A6D`, text `K.O. // CIRCUIT SEVERED` 48 px bold white, centered |
| Stats panel | `(312,330,400,150)`, dark pill `#0B0C14E6`, 2 px gold border: title `ROUND 1 — KAZE-01 WINS` 20 px bold `#FFD166`; rows 16 px white: `Accuracy: 78%  |  Parries: 4`, `Max Combo: 7 Hits  |  Damage: 1,000`; footer `[SPACE] NEXT ROUND` 15 px bold cyan |
| Particles | 16 fading embers (amber) drifting up from P2 + 1 large shockwave ring radius 120 at `(660,340)`, alpha 0.35 |
| HUD/dock | Full HUD (P2 health 0%, empty bar with red outline); dock unchanged |

### 4.6 Determinism rules (all shots)

- Seeded RNG: `mulberry32` (copy the starter's `random.js` algorithm shape, own code). Seed comes
  only from `?seed=` (shots always use `1`). Particle generation order is fixed per shot:
  sparks → rings → shards → embers. No `Math.random()` anywhere in game code (grep must find
  zero uses outside `random.js`'s own fallback for live-play seed only).
- No animation after staging: shot mode renders the staged state and stops. `performance.now()`,
  wall clock, and audio must not influence any shot pixel.
- `shots.json` (repo root, beside `main.ts` — NOT under `game/`):

```json
[
  { "name": "1-clash.jpg", "query": "?shot=clash&seed=1" },
  { "name": "2-overclock.jpg", "query": "?shot=overclock&seed=1" },
  { "name": "3-hitbox.jpg", "query": "?shot=hitbox&seed=1" },
  { "name": "4-ko.jpg", "query": "?shot=ko&seed=1" }
]
```

## 5. Game systems (REAL and playable — nothing faked)

### 5.1 Roster — 4 fighters, same move-set skeleton, different numbers + distinct polygon rigs

All fighters: same inputs (§5.7), same move list (§5.2), different reach / speed / damage /
posture numbers, and a visually distinct rig (silhouette + palette + weapon + one signature
visual trait). Default matchup: KAZE-01 vs AKUMA-9.

| Fighter | Palette / silhouette | Walk speed (px/f) | Light range / dmg | Heavy range / dmg | Jump | Trait |
|---|---|---|---|---|---|---|
| KAZE-01 | Cyan `#00F5D4`, straw-hat ronin, katana, scarf | 3.4 | 95 / 45 | 120 / 90 | high | Balanced; scarf 6-node verlet chain |
| AKUMA-9 | Crimson `#FF2A6D`, horned oni, Odachi | 3.0 | 110 / 55 | 135 / 105 | medium | Long reach, slow; shoulder plates |
| VALKYRIE-X | Violet `#B388FF` + white, twin plasma lances | 3.8 | 130 / 40 | 125 / 80 | high | Fastest, longest light; twin-lance rig |
| ZERO-MONK | Jade `#2A9D8F` + gold, prayer beads, no blade | 3.2 | 100 / 50 | 115 / 95 | medium | Bead-whip arcs; beads orbit idle |

- Rig: each fighter is a hand-built polygon rig (≥10 nodes: head, torso, 2× arm segments,
  2× leg segments, weapon, signature trait). No sprites, no images. Draw with `beginPath`/
  `moveTo`/`lineTo`/`closePath` + fills; visor/eyes glow with `shadowBlur 18`.
- Hurtbox (all): `w=64, h=150`, centered on `(x, y)` (torso anchor). Hitboxes extend forward
  from the hurtbox edge by the move's range. Facing flips automatically when the opponent
  crosses to the other side (only while in IDLE/WALK/GUARD, never mid-attack).
- Fighter select: pause overlay (§5.7), P1 side and P2 side independently. Changing a fighter
  applies on the next round (or immediately if done before any round input — implement as:
  applies at next `resetRound()`).

### 5.2 Moves & frame data (60 fps; startup / active / recovery in frames)

| Move | Input | Startup | Active | Recovery | Range (px) | Damage | Posture dmg (hit / blocked) | Notes |
|---|---|---|---|---|---|---|---|---|
| Quick Iai Slash (light) | F / K | 6 | 4 | 10 | per-fighter light range | per-fighter light dmg | 12 / 8 | Can chain into itself (max 3-chain) |
| Heavy Overhead Cleave | G / L | 14 | 5 | 22 | per-fighter heavy range | per-fighter heavy dmg | 22 / 18 | Launches small pop-up on counter-hit |
| Guard | hold S / ↓ | 1 | — | 0 | — | — | — | Blocks front only; chip damage 10% of hit; blocked hits still add posture |
| Perfect Deflect | tap S / ↓ ≤8f before impact | — | 8f window | — | — | 0 taken | 0 | §5.3 |
| Shadow Evade (dash) | double-tap A/D or ←/→ | — | 12f | 6f | 140 px dash | — | — | Invulnerable frames 1–8 of the dash |
| Jump | W / ↑ | — | — | — | — | — | — | vy=−11, gravity 0.6, lands at anchor y=340; air light/heavy allowed (same data, +2 startup) |
| Overclock Surge | H / ; (1 orb) | 10 | — | 30 | full-screen wave | 150 | 100 (guard-crushing) | §5.4 |

- Movement: walk 3.0–3.8 px/f (per fighter); fighters cannot pass through each other (pushbox:
  minimum center distance 70 px); stage bounds: fighters clamped to `x ∈ [60, 964]`.
- Attacks whiff (no hit) if the opponent's hurtbox is outside the hitbox during active frames.
  Hit connects once per swing per opponent (no multi-hit on one swing).
- Hit-stop freeze (§5.3) applies on every connecting hit.

### 5.3 Combat feel — hit-stop, deflect, posture, combos

- **Hit-stop:** on a connecting hit, freeze BOTH fighters and the timer for 6f (light), 10f
  (heavy), 14f (Overclock / posture break). Particles advance at 0.25× during hit-stop; the
  impact frame draws the clash spark burst + a white flash frame (alpha 0.25, 1 frame).
- **Perfect Deflect:** guard tapped within 8 frames before an impact lands → no damage, no
  posture, no chip; attacker suffers +12f recovery; defender gains a 6-frame counter window
  (their next attack within 6f deals +25% damage); play deflect SFX + draw a parry arc
  (cyan/crimson crescent at the impact point) + callout `PARRY CRIT!` 20 px bold.
- **Frame advantage tags:** after any blocked or deflected hit, show a floating tag near the
  defender for 30f: `+4 ON BLOCK`, `−6 ON BLOCK`, or `PARRY CRIT!` (values computed from the
  real frame data: attacker recovery minus defender blockstun; blockstun = 8f light / 14f heavy).
- **Posture gauge (0–100):** builds on hit/blocked damage per §5.2; decays 6/s after 1.5 s
  without taking a hit. At 100 → **POSTURE BREAK**: 90f stagger (no input, +50% damage taken),
  glass-shard particle burst, `GUARD CRUSH!` callout, sub-bass SFX. Posture resets to 30 after
  the stagger ends. HUD shows `(DANGER)` at ≥85%.
- **Combos & scaling:** consecutive hits within 45f of each other increment the combo counter.
  Damage scale on hit *n* of a combo: `scale = max(0.50, 1 − 0.075 × (n−1))` — so hit 3 is at
  85% (matches Aragon's `3 HITS • 240 DMG • 85% SCALE` example shape). Live combo readout near
  the attacker: `N-HIT CHAIN` 22 px + `DMG • SCALE%` 15 px (same card style as §3.3 left card).
  Combo resets when the opponent lands a hit, 45f pass with no hit, or the round ends.
- **Damage numbers:** floating damage text at the hit point, 18 px bold, rises 40 px over 30f,
  then fades. Critical/deflect hits render gold.

### 5.4 Overclock Surge (the hook)

- Costs 1 orb (each fighter starts each round with 1; no other way to gain one). Input H / `;`.
- Sequence: 10f startup (fighter flashes, screen edges vignette) → 1.5 s real-time slow-mo
  (`slowMo = 0.25`, everything except the surge fighter at quarter speed) → energy wave:
  full-screen crescent slash travelling toward the opponent at 18 px/f, unblockable,
  guard-crushing, **150 damage**, **+100 posture** (i.e. it always posture-breaks a guarding
  opponent). If it connects during the opponent's posture-break stagger, damage is doubled
  to 300 (punish bonus — this is how the staged shot-2 total of 420 arises: prior chain
  120 + wave punish 300).
- Visuals: background grid inverts (cyan lines on near-black) during the surge; crescent slash
  diagonal, cyan→white, `shadowBlur 18`; sub-bass SFX (§6). Orb indicator in the HUD: one orb
  pip next to each health bar (filled = available, empty = spent).
- After the wave passes or connects, `slowMo` returns to 1 over 10f.

### 5.5 Stages (3, selectable in pause overlay; default Cyber-Bridge)

| Stage | Palette / features | Floor |
|---|---|---|
| Cyber-Bridge (default) | §3.3: Cyber-Pagoda silhouettes, diagonal neon rain, moon disc, cyan grid | Perspective neon grid → `(512,300)` |
| Reactor Core | Teal reactor rings pulsing behind fighters, amber hazard stripes on walls, drifting ember particles, jade/teal palette | Amber grid, darker floor `#0D0F1A` |
| Crimson Dojo | Deep-red dojo interior, paper-lantern glows, falling petal/ember particles, gold torii silhouette | Wood-plank lines, crimson grid |

- Stage affects visuals ONLY (no gameplay/hazard differences — keeps the fighting fair and the
  code simple). Stage change applies at next `resetRound()`. Drawn procedurally in `stages.js`
  (`drawStage(name, ctx, time)`), parallax layers scroll with the fighters' midpoint.

### 5.6 AI — attract mode + CPU opponent (one controller, two uses)

- `ai.js` exports `createAIController(difficulty)` with `decide(state, self, opponent, rng)` →
  one of: approach / retreat / jump / guard / light / heavy / deflect / dash / overclock.
- Behaviour: approach until in light range → attack (light 70% / heavy 30%); guard when the
  opponent starts an attack within 150 px (35% chance, 15% of those become a deflect attempt);
  retreat + dash when own posture ≥80; use Overclock when opponent posture ≥80 and orb
  available; jump occasionally (10%) to vary. Reaction delay 12f; aggression 0.6.
- Attract mode (§3.1): both fighters use this controller. P1-vs-CPU mode: P2 uses it, P1 is human.
- CPU uses the same seeded RNG stream as the world (deterministic per seed in shot mode; live
  play seeds from `?seed=` or a random 32-bit seed).

### 5.7 Controls (binding — do not remap)

| Action | P1 | P2 |
|---|---|---|
| Move left / right | A / D | ← / → |
| Jump | W | ↑ |
| Guard / Perfect Deflect (tap ≤8f) | hold/tap S | hold/tap ↓ |
| Light attack | F | K |
| Heavy attack | G | L |
| Overclock Surge (1 orb) | H | ; |
| Dash (Shadow Evade) | double-tap A or D | double-tap ← or → |

- Global keys: `Space` confirm / next round / rematch; `P` or `Esc` pause/resume; `R` reset
  round; `V` toggle hitbox view; `C` toggle P1-vs-CPU mode. `preventDefault()` on arrows,
  Space, and `;` (to stop page scroll / browser find). `event.repeat` ignored for one-shot
  actions (attacks, deflect, overclock, pause).
- **Mouse:** the 4 dock pills (§3.4) are clickable; the pause overlay (Esc/P) contains:
  stage select (3 buttons), character select (4 buttons per player side), toggles
  (CPU mode, hitbox view, cinematic slow-mo on/off, reset round), and a `RESUME` button.
  Cinematic slow-mo toggle: when ON, KO sequences play at 0.2× for 1.2 s (default ON);
  when OFF, KO banner appears immediately.
- **Hitbox view** (V key or pill): draws hurtboxes/hitboxes/clash zones as in shot 3 + the
  inspector panel (frame data of the current active move). Default OFF except in shot 3.
- **Reset round** (R key or pill): restores the §3 t=0 state for the current stage/fighter
  selection (hp 1000/1000, posture 0/0, timer 99, round unchanged, round wins kept).

### 5.8 Rounds, timer, KO, victory (the match must END with a winner)

- Timer: 99 → 0, ticks 1/s during play (frozen during hit-stop, pause, and KO sequence).
- Round win: opponent hp reaches 0 (KO) or timer hits 0 with higher hp (TIME UP; equal hp =
  draw → replay the round, wins unchanged). Round-win flow: 1.2 s slow-mo KO freeze
  (0.2×, banner `K.O. // CIRCUIT SEVERED` 48 px bold, or `TIME UP` on timeout) → round-win
  panel (winner name, round pips, mini-stats) → `Space` → next round (hp/posture/timer reset,
  orbs refilled, stage/fighter selections applied).
- Match win: first to 2 round wins → victory screen: winner's fighter in victory pose,
  `WINNER — <NAME>` 40 px bold, full match stats panel (accuracy = hits landed / attacks
  thrown, parries, max combo, total damage — tracked per fighter all match in `world.js`),
  `[SPACE] REMATCH` (resets match, keeps selections). Stats are REAL counters, not staged
  numbers (the staged 78% / 4 / 7 / 1,000 in shot 4 are that shot's fixed display values only).
- Pause: freezes simulation + timer; overlay dims the game (0.6 alpha black) and shows the
  menu (§5.7). Audio context suspends on pause, resumes on unpause.

## 6. Audio — procedural Web Audio, 100% offline

- `audio.js` exports `class SoundFX`. `AudioContext` is created lazily on the FIRST
  `keydown`/`mousedown` (never at boot — browsers block autoplay; shot mode never creates one).
  Master gain 0.5. No audio files, no `fetch`, no `AudioWorklet`, no external nodes.
- Synthesis recipes (all `OscillatorNode` + `GainNode` + `BiquadFilterNode`, scheduled with
  `exponentialRampToValueAtTime`; noise via a 0.5 s generated `AudioBuffer` of white noise):
  - `clash()`: metallic FM — triangle 440→1200 Hz sweep, 0.12 s decay + band-passed white-noise
    burst (2 kHz, Q 8). Used on blade clash / hit connect.
  - `lightHit()` / `heavyHit()`: clash recipe quieter (light) / lower + longer (heavy: 300→900 Hz,
    0.18 s).
  - `deflect()`: bright ping — sine 1800 Hz, 0.08 s + short noise tick.
  - `guardBreak()` / `overclock()`: sub-bass drop — sine 110→35 Hz, 0.6 s, gain 0.9.
  - `ko()`: sub-bass drop + noise crash, 0.8 s.
  - `uiTick()`: square 800 Hz, 0.03 s, gain 0.15 (menu clicks, toggles).
  - `jump()` / `dash()`: filtered noise whoosh, 0.15 s (band-pass sweep 400→1600 Hz).
- No background music loop (keeps the mix clean and the code small). Optional: a low 55 Hz sine
  drone at gain 0.05 ONLY while an Overclock Surge is active; stop it when the surge ends.
- Every SFX call guards `if (!this.ctx) return;` so headless/screenshot runs never throw.

## 7. Typography & visual style (binding)

- Minimum font size **14 px** everywhere (only sub-labels may be 14 px). HUD/telemetry 16–18 px
  bold; combo/callout text 20–24 px bold; clock 34 px; damage %/KO banner 48 px.
- Fonts: system only — `Courier New` (bold) for numbers/labels/HUD, bold system sans
  (`Arial, Helvetica, sans-serif`) for titles/banners. NO webfonts (no network).
- Every floating callout sits on a backing pill (`fillRect`/`roundRect`, opacity ≥0.85) or has
  a 3 px stroke behind it. Never bare text over busy art.
- Palette (Aragon, binding): background obsidian `#0B0C14`; cyan `#00F5D4`; crimson `#FF2A6D`;
  amber sparks `#FFB703`; gold `#FFD166`; mint `#00BBF9`; orange `#FF6B35`; slate dock `#111424`;
  dark panel `#16192B`. Account-2 palettes (cream `#FFF8E7`, terracotta, jade, ink outlines)
  are FORBIDDEN here.
- Geometry: sharp angular vector polygons, mecha-limbs, laser katana trails. No rounded comic
  style, no thick ink outlines, no cel shading. Bloom via `shadowBlur 18` on blades/visors only.

## 8. Hand-in: main.ts, serve.ts, README, LICENSE, owner.json

### 8.1 `main.ts` (Node 22, standard library only)

- **Hand-written header comment** (first lines, own words): title `RONIN // OVERCLOCK`, account 1
  (`@idin-keren`), one-line concept (grounded 2D weapon duelist — footsies, parries, posture
  break), and what the program does. The implementation agent writes this header itself;
  the entrypoint must contain at least one authored line (transcript gate).
- Behaviour (same shape as the starter's `main.ts`, own code):
  1. `out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output'`.
  2. `mkdirSync(out, { recursive: true })` FIRST.
  3. **NEVER `rmSync` the output dir itself.** Clean only its CONTENTS: list `out` and
     `rmSync` each child inside it (files/dirs), so a stale `game/` from a previous run cannot
     survive, without ever deleting `out` itself.
  4. `cpSync(game → out/game, recursive)`, `cpSync(screenshots → out/screenshots, recursive)`
     (create `out/screenshots` first; copy only if the source dir exists).
  5. `buildDossier(out, caps)` from `./vendor/makefun-game.ts` with the starter's caps
     (`text_max_bytes: 163840`; screenshots max 4 / 262,144 bytes; `game_max_files: 993`;
     `game_max_bytes: 50331648`; `game_path_max_bytes: 1000`); write `/output/dossier.json`.
  6. On `DossierError`: print the full refusal report (reuse the starter's
     `dossierRefusals` + `refusalReport` logic — that block is identical in every kit's
     `main.ts` and may be copied verbatim) and set `process.exitCode = 1`.
  7. **On success, print a REAL post-build summary** (computed from the files just written,
     not hardcoded) and exit 0, e.g.:
     `RONIN // OVERCLOCK — build ok: game files=<n> (<bytes> bytes), screenshots=<n>
     (<bytes> bytes), dossier=<bytes> bytes, output=<out>` — counts/bytes read back from
     `out/` after the copy.
- `vendor/makefun-game.ts`: copied from the kit starter UNCHANGED (`cp`, never retyped).
- `serve.ts`: copy of the kit starter `serve.ts` (serves `game/` on `http://localhost:8080`).
  Run locally: `node serve.ts`, then open `http://localhost:8080`.

### 8.2 README.md

- Top: the 3 competition-specific live badge lines (fill `<owner>`/`<repo>` with the REAL
  GitHub owner/repo at repo creation — NO `{owner}`/`{repo}` placeholders left in):
  ```markdown
  [![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
  [![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/<owner>/<repo>/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
  [![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/<owner>/<repo>/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
  ```
  (A static `img.shields.io` badge does NOT count — use exactly the make.fun badge URLs above.)
- Then: game title, one-paragraph concept, how to play (controls table §5.7), how to run
  (`node serve.ts` → `http://localhost:8080`), how to take the screenshots (§9), and the
  roster/stage list. No other badges.

### 8.3 LICENSE + owner.json

- `LICENSE`: verbatim copy of the kit starter `LICENSE` (MIT, `Copyright (c) 2026 make.fun`).
- `.makefun/owner.json` (exact content, no extra keys):
  ```json
  {"wallet": "AEQQUoxgq8fQxLpuyhLa3SfhL47pQDoWDaB3R6xwMGU"}
  ```

## 9. Screenshot capture (for the playtest agent — the implementer must make this possible)

- Serve: `node serve.ts` (port 8080). Capture each shot at viewport exactly `1024×576`.
- Command shape (headless Chrome, waits for the ready flag via virtual time):
  `chromium --headless=new --disable-gpu --screenshot=screenshots/1-clash.jpg
  --window-size=1024,576 --virtual-time-budget=3000
  "http://localhost:8080/?shot=clash&seed=1"` — repeat for `overclock`, `hitbox`, `ko`.
  (If the capture tool supports waiting on `window.__shotReady`, use that instead of the
  virtual-time budget; the flag is the source of truth.)
- Export as JPEG quality ~80. Verify each file: `≤256 KiB`, dimensions `1024×576`
  (long side 1024 ≤ 1280, short side 576 ≥ 480). If a file exceeds 256 KiB, lower JPEG
  quality (75, then 70) — never resize below 1024×576, never edit/composite the pixels.
- The 4 files in `screenshots/` replace the starter's 3 screenshots entirely (do not keep
  `1-start.jpg` / `2-play.jpg` / `3-end.jpg` — they are the starter's, and reusing them would
  duplicate the house game).

## 10. Verification checklist (for the playtest agent — all must pass)

1. `node serve.ts` → `http://localhost:8080` loads with **zero network requests** (DevTools
   Network tab: only `index.html` + local `src/*.js`, all `200` from localhost; no failed
   requests, no external hosts).
2. Plain load shows the **t=0 mid-clash frame** (§3): two fighters blades meeting at `(512,300)`,
   sparks + rings visible, HUD complete (both health + posture bars, hex clock `94`,
   `ROUND 1 • BEST OF 3`), dock + mouse bar complete. NOT a title screen, NOT an empty stage.
3. All 4 `?shot=` URLs render their specified state (§4.2–§4.5) and are **byte-identical on
   repeat loads** with the same seed (screenshot the same URL twice, compare hashes).
4. Keyboard play works: P1 moves/attacks with A/D/W/S/F/G/H; P2 with arrows/K/L/`;`;
   guard blocks, deflect works on a ≤8f tap, posture break triggers at 100, Overclock spends
   the orb and fires the wave, hit-stop is visible, combo counter increments, timer counts
   down, a round ends in KO or TIME UP with a winner, best-of-3 reaches the victory screen
   with real stats, `Space` rematches.
5. P1-vs-CPU mode: P2 fights back with no P2 input; toggling via pill, `C` key, and pause menu
   all work; mode pill labels update.
6. Mouse: all 4 dock pills clickable and update state; pause overlay opens (Esc/P) with working
   stage select (3 stages visibly different) and character select (4 fighters visibly distinct);
   hitbox view (V) draws hurt/hit boxes as specified.
7. Audio: no errors before first input; after first keydown, hits/clashes produce sound
   (headless check: no console exceptions; manual check: audible).
8. `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` exits 0, prints the §8.1 summary with
   real counts; `out/` contains `game/`, `screenshots/` (4 files), `dossier.json`;
   re-running `main.ts` twice produces byte-identical `out/` trees.
9. Gate math: `game/` ≤993 files / ≤48 MiB (target: 13 files, <300 KiB); each screenshot
   ≤256 KiB at 1024×576; `dossier.json` ≤1.5 MiB; every `.js` parses as an ES module
   (`node --check` per file, or `--input-type=module` where needed).
10. No `Math.random()` outside `random.js`; no `http:`/`https:`/`//` URLs, no `fetch`, no
    `eval`/`Function`, no cookies/service workers, no `localStorage` reads at boot
    (grep the whole `game/` tree).

## 11. Judge-visibility notes (why the spec is written this way)

- The judge's first criterion is decided by the screenshots: shot 1 (cover) must instantly show
  two fighters + health bars + a move with range + a round in progress; shot 4 must show a
  round ending with a winner. Every shot keeps the FULL HUD visible — never crop it for drama.
- The judge's fifth criterion is decided by the source outline: one-job-per-file (§1),
  descriptive top-level declarations, no vendored code masquerading as ours. Keep files small
  enough that the dossier (160 KiB cap) holds ALL of them whole.
- Text addressed to the judge inside a screenshot or source file is allowed — but do NOT add
  any. The game speaks through its screenshots and its structure.

## 12. Deviations from the Aragon spec (each with a reason — silence is not allowed)

1. **P2 alternate keys dropped.** Aragon lists P2 alternates (J/L move, I jump, K down,
   U light, O heavy, P Overclock) — but K/L/`;` are already P2's primary light/heavy/
   Overclock, so `K` cannot be both "down" and "light". Keeping both mappings would make
   input ambiguous and unplayable. Canonical P2 mapping is arrows + K/L/`;` only (§5.7).
2. **Shot file names.** Aragon's screenshot descriptions don't name files; the starter uses
   `1-start/2-play/3-end`. This spec uses `1-clash/2-overclock/3-hitbox/4-ko` (task
   requirement). The cover is still the first file by name.
3. **No vendored engine.** Aragon's architecture allows any engine; plain Canvas 2D is chosen
   so the dossier outline is 100% our source, there is zero network/vendor risk, and the
   game stays far under the size caps.
4. **Fighter anchor pinned.** Aragon gives fighter positions as `(x:390,y:340)` without
   defining the anchor. This spec defines `(x,y)` as the torso-center anchor with rest
   `y=340`, feet/shadow at `y≈415/462` — the only reading that keeps the katana arc
   `(390,320)→(520,295)` and the floor at `y:460` consistent.
5. **Overclock damage split.** Aragon's shot 2 shows `DMG: 420 • GUARD CRUSH!`. A 420-damage
   single wave would one-shot from 1000 HP and break playable balance, so live-play wave
   damage is 150 (300 as a punish on a posture-broken opponent); the shot-2 `420` is the
   staged punish-sequence total (prior chain 120 + punish wave 300), shown literally on
   screen as specified in §4.3.
6. **Select UI location.** Aragon says "Mouse: … ganti stage, ganti karakter" without placing
   the UI; the 60 px dock has no room for it. Stage/character select lives in the pause
   overlay (Esc/P); the dock holds only the 4 toggle pills (§3.4).
7. **Per-player human-override flags.** Aragon says attract AI runs "until first keydown".
   This spec splits it into `humanOverrideP1`/`humanOverrideP2` so P1 can go human while P2
   stays AI — that split IS the P1-vs-CPU mode, with no second AI implementation.

## 13. Anti-overlap vs Account 2 (SOLSTICE RUMBLE) — checklist

- [ ] No daylight/cream palette, no terracotta/jade, no rounded comic style, no 4 px ink outlines.
- [ ] No platforms, no knockback %, no ring-outs, no trajectory vectors, no totems/stocks.
- [ ] No bottom-docked player cards, no top parchment banner, no wind compass.
- [ ] Health bars (not damage %) + posture gauge + hex clock + bottom control dock are THIS
      entry's HUD; account 2's HUD is structurally different.
- [ ] Roster, stage names, move names, and all copy are unique to RONIN // OVERCLOCK.

---
*Spec version: 1.0 — 2026-11-29. Concept: Aragon consultation
`~/workspace/makefun-kit/aragon-fighting-game-20261129.md` (Account 1). Competition rules:
`https://make.fun/api/competitions/best-two-player-fighting-game-20261129-1200` (read 2026-11-29).
Kit contracts: starter `game/index.html`, `game/src/shots.js`, `shots.json`, `main.ts`, `serve.ts`.*
