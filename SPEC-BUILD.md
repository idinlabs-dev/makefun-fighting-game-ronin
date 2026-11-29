# SPEC-BUILD — RONIN // OVERCLOCK (Account 1, @idin-keren) — re-authored in the post-open session

Competition: `best-two-player-fighting-game-20261129-1200`. Deadline 30 Nov 2026 19:00 WIB.
Concept: grounded 2D weapon duelist — footsies, parries, posture break, Overclock Surge.
Stack: plain Canvas 2D + procedural Web Audio, ES modules, no build step, no external assets,
no network. Canvas 1024x576, fixed step 1/60 s, floor y=460, fighter torso anchor rest y=340.

## Roster (4) / stages (3)
- KAZE-01 — cyan #00F5D4, katana, straw hat, scarf; speed 3.4; light 95px/45dmg; heavy 120px/90dmg.
- AKUMA-9 — crimson #FF2A6D, Odachi, horned oni; speed 3.0; light 110/55; heavy 135/105.
- VALKYRIE-X — violet #B388FF, twin plasma lances; speed 3.8; light 130/40; heavy 125/80.
- ZERO-MONK — jade #2A9D8F, prayer beads; speed 3.2; light 100/50; heavy 115/95.
- Stages: Cyber-Bridge (default, pagoda + neon rain + moon), Reactor Core (teal rings, amber grid),
  Crimson Dojo (red interior, lanterns, torii). Visuals only.

## Exact t=0 (plain load AND shot 1-clash)
- P1 KAZE-01 at (390,340) facing +1, state ATTACK_ACTIVE, stateFrame 2, hp 820/1000, posture 65/100,
  combo 4 hits / 185 dmg, orbs 1. P2 AKUMA-9 at (630,340) facing -1, state PARRY_IMPACT,
  hp 760/1000, posture 88/100, combo 0, orbs 1. Timer 94, round 1, best of 3 (first to 2).
- Impact vertex (512,300): P1 katana arc cyan 170px (390,320)->(520,295); 28 sparks + 2 rings (r35, r70).
- HUD: P1 bar (24,18,390,28) 82% cyan->mint, label "KAZE-01 • 820 / 1000 HP" 16px Courier bold;
  P1 posture (34,52,320,16) 65% amber "POSTURE STRAIN: 65%"; hex clock centre (512,44) "94" 34px,
  "ROUND 1 • BEST OF 3" at y84; P2 bar (610,18,390,28) 76% crimson->orange, label right-aligned
  "760 / 1000 HP • AKUMA-9"; P2 posture (670,52,320,16) 88% "POSTURE STRAIN: 88% (DANGER)".
- Callouts: pill (442,215,140,32) "⚡ BLADE CLASH!"; left card (60,210) "4-HIT CHAIN" / "185 DMG • +4 FRAME ADV";
  right card (740,210) "DEFLECT ACTIVE" / "COUNTER WINDOW: 6f".
- Dock (0,516,1024,60) slate #111424: P1 keys [A][D] Move [W] Jump [S] Parry [F] Light [G] Heavy [H] Overclock;
  P2 [←][→] Move [↑] Jump [↓] Parry [K] Light [L] Heavy [;] Overclock. Mouse bar y550:
  [2P LOCAL KEYBOARD (ACTIVE)] [P1 VS CPU] [HITBOX VIEW: ON] [RESET ROUND] — all clickable.
- Attract AI drives both fighters until first keydown per player (humanOverride flags).

## Shots (?shot=&seed=1, window.__shotReady, deterministic mulberry32, no Math.random outside random.js)
1. clash — exact t=0 above, Cyber-Bridge, KAZE-01 vs AKUMA-9, hitbox OFF, 2P mode.
2. overclock — P1 (430,340) OVERCLOCK hp820 posture20 orbs0; P2 (590,340) POSTURE_BREAK hp340 posture100;
   timer 61; inverted cyber-grid + vignette; giant cyan crescent (300,120)->(724,456); 40 glass shards
   from (590,340) + 12 sparks along crescent + 1 ring r90; pills "POSTURE SHATTERED!" and
   "OVERCLOCK SURGE — DMG: 420 • GUARD CRUSH!".
3. hitbox — VALKYRIE-X vs ZERO-MONK, Reactor Core, P1 (400,340) / P2 (624,340) both ATTACK_ACTIVE,
   hp 900/880, posture 30/45, timer 78; hitbox ON (hurtbox green #00FF6644, hitbox red #FF004488,
   amber clash zone); inspector panel (700,100,300,86) with frame data, "FRAME: 12/60".
4. ko — P1 (470,340) VICTORY_POSE hp640 posture40; P2 (660,340) KO_DOWN hp0 posture100, Odachi at (720,440);
   timer 23; round wins P1 1 / P2 0 (pips under clock); diagonal split freeze; banner (212,240,600,72)
   "K.O. // CIRCUIT SEVERED" 48px; stats panel (312,330,400,150) "ROUND 1 — KAZE-01 WINS",
   "Accuracy: 78% | Parries: 4", "Max Combo: 7 Hits | Damage: 1,000", "[SPACE] NEXT ROUND";
   16 embers + 1 ring r120 at (660,340).

## Frame data & combat
- Light: startup 6 / active 4 / recovery 10; Heavy: 14 / 5 / 22. Guard hold S / ↓ (1f startup,
  front only, chip 10%). Perfect Deflect: guard tap ≤8f before impact — 0 damage, attacker +12f
  recovery, defender 6f counter window (+25% dmg), "PARRY CRIT!". Dash: double-tap A/D or ←/→,
  12f, invuln 1–8f, 140px. Jump W / ↑: vy -11, gravity 0.6, land y=340.
- Hit-stop 6f light / 10f heavy / 14f Overclock & posture break. Posture 0–100, decays 6/s after
  1.5s no hit; at 100 → 90f stagger (+50% damage taken), resets to 30 after. DANGER ≥85%.
- Combos: hits within 45f chain; scale = max(0.50, 1 − 0.075×(n−1)). Damage numbers float up 40px/30f.
- Overclock Surge (H / ;, 1 orb/round): 10f startup → 1.5s slow-mo 0.25 → full-screen crescent wave
  18px/f, unblockable, 150 dmg + 100 posture; 300 dmg if opponent is posture-broken (punish).
  Shot-2 "420" = prior chain 120 + punish wave 300.
- Movement: walk per-fighter speed; pushbox min centre distance 70px; clamp x ∈ [60,964].
  Facing flips only in IDLE/WALK/GUARD.
- Timer 99→0, 1/s, frozen in hit-stop/pause/KO. KO or TIME UP → 1.2s slow-mo banner → round panel →
  Space next round. First to 2 wins → victory screen with real match stats, Space rematch.
- AI (attract + CPU): approach to light range, light 70% / heavy 30%, guard 35% within 150px
  (15% of those deflect), retreat+dash at posture ≥80, Overclock when foe posture ≥80, jump 10%,
  reaction delay 12f, aggression 0.6.
- Global keys: Space confirm/next/rematch, P/Esc pause, R reset round (hp 1000/1000, posture 0/0,
  timer 99, wins kept), V hitbox view, C CPU toggle. Pause overlay: stage select (3), character
  select (4 per side), toggles (CPU, hitbox, cinematic slow-mo default ON, reset), RESUME.
- Audio: SoundFX, lazy AudioContext on first keydown/mousedown, master gain 0.5, procedural only
  (clash FM sweep, deflect ping 1800Hz, sub-bass 110→35Hz for overclock/KO, uiTick, whoosh).
  No music loop; 55Hz drone only during Overclock.

## Files (13 under game/)
game/index.html, game/src/{main,config,random,input,audio,fighters,stages,combat,ai,particles,world,render,shots}.js
Root: main.ts (buildDossier caps text 163840 / shots 4×262144 / game 993 files / 48MiB / path 1000;
mkdirSync out first, clean contents only, never rmSync out itself; real summary on success),
serve.ts (kit copy), vendor/makefun-game.ts (kit copy unchanged, sha256 dc671875…),
shots.json (4 shots), README.md (3 live make.fun badges, owner idinlabs-dev,
repo makefun-fighting-game-ronin), LICENSE (kit verbatim), .makefun/owner.json
{"wallet": "AEQQUoxgq8fQxLpuyhLa3SfhL47pQDoWDaB3R6xwMGU"}.

## Verification (§10)
Plain load = t=0 mid-clash; 4 shots deterministic (hash twice); keyboard play full loop;
CPU mode; mouse pills + pause menu; audio no errors pre-input; main.ts exit 0 + byte-identical
re-run; gates (game ≤993 files/48MiB, shots ≤256KiB 1024x576, dossier ≤1.5MiB, all .js parse);
no Math.random outside random.js, no http:/fetch/eval/cookie/service worker/localStorage at boot.
