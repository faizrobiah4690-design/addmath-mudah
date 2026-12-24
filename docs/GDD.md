# AddMath Mudah — 7-Game Suite GDD (v5.0 Living Arcade Studio)

> **Engine:** Pure Zero-Build Vanilla HTML5 Canvas 2D (Living Arcade Studio Toolkit) + Spatial Zero-Byte Web Audio API Synth  
> **Target:** SPM Additional Mathematics (KSSM Tingkatan 4 & 5, DLP Bilingual BM / EN)  
> **Runtime Constraints:** `file://`-friendly, no bundler, no external runtime game assets, `try/catch`-guarded persistence, low host RAM footprint

## 1. Technical & RAM Budgets (P0)
| Metric | Budget / Guard |
|---|---|
| Rendering backend | Single HTML5 Canvas 2D (`#game-stage-canvas`) mounted at a time (`>= 380px` desktop, `>= 230px` mobile) |
| Pixel ratio cap | `dpr = Math.min(window.devicePixelRatio || 1, 1.5)` |
| Simulation loop | Fixed-timestep `FIXED_STEP = 1 / 60` (`dt` clamped `<= 0.05s`) with decaying trauma shake, zoom punch, and `55ms` hitstop |
| Particle / FX pool | Max 80 pooled particles (equipped Energy Trail palette), shockwaves, floating popups, `0.22s` curved quadratic Bézier projectile flight; cleared on unmount |
| Audio | Lazy `AudioContext || webkitAudioContext` with `createStereoPanner()` spatial panning, semitone combo pitch (`440 * 2^(min(combo,12)/12)`), noise+osc foley, shield/freeze/boss SFX, optional BPM pulse BGM (`bgmOn`), persisted mute toggle |
| Storage safety | `try { ... } catch (e) {}` wrapping all `localStorage` calls (`GD-003`); `state.games` stores `unlockedAll`, `progress`, `muted`, `bgmOn`, `trail`, `dailyDone`, `dailyStreak`, `bestScores` |
| Teardown | `App.games.unmount()` cancels rAF, intervals, timeouts, pointer listeners, and drops canvas refs |
| Test & VM safety | Node VM guards for `matchMedia`, `requestAnimationFrame`, `AudioContext`, `createRadialGradient`, and `canvas.getContext` |

## 2. Core Living-Canvas 30-Second Loop
1. **Live Scene & Telegraph (0–4s):** A full-bleed animated Canvas 2D world (`worldBg`) renders the problem geometry alongside interactive floating target nodes (`targetNode`) or live draggable mathematical apparatuses (`pointerToSlider`), plus Boss danger telegraphs (`telegraphZone` in `#ff4a2e`) on L11 Medium/Hard.
2. **Direct Canvas Action (4–16s):** Students click/aim directly on Canvas targets (firing a `0.22s` curved energy projectile), drag live math sliders right on the Canvas, submit numeric values, or use the curved Action Dock pods & keyboard shortcuts (`1–4`, `Enter`, `ArrowLeft/Right`, `H`, `M`, `Escape` — guarded against `ctrlKey || metaKey || altKey`).
3. **Escalating Juice & Payoff (16–21s):** Correct hits trigger `55ms` hitstop, trauma shake, zoom punch, trail-colored particle bursts, semitone-escalating Web Audio chimes, and Combo ladder progression. Mistakes trigger soft knockback, heart loss (unless absorbed by Shield), low foley tone, and Error Radar `[P]/[K]/[J]` logging.
4. **Tactical Debrief (21–30s):** A slide-up Tactical Debrief Drawer (`.gm-insight-body`) explains the exact mathematical principle before advancing.

## 3. Progression, Modes & Arcade Systems
### Difficulty Modes (All 77 Levels)
| Mode | BM Label | Hearts | Rounds | Timer | Multiplier | Special Rule |
|---|---|---|---|---|---|---|
| `easy` | Mudah | 4 | 4 | Untimed | 1× XP | Visual guide overlay enabled |
| `medium` | Sederhana | 3 | 5 | Untimed | 1.5× XP | Combo bonus + Boss telegraph |
| `hard` | Sukar | 2 | 6 | 20s / Q | 2× XP | Speed bonus + Boss telegraph |

### 3-Phase Wave Structure
- **Warm-Up → Escalation (with 1 Golden Surge ×2 bonus round) → Gatekeeper Seal**
- **Level 11 Boss Citadel:** 5-phase boss encounter with segmented Boss HP bar, `bossCharge` wind-up telegraph on Medium/Hard, and **Phase 2 Enrage** below 40% HP.

### Combo Ladder & Fever / Hyperdrive
- `2` streak → **ON FIRE**
- `3` streak → **FEVER ×2**
- `5` streak → **HYPERDRIVE ×3** (automatically recharges the Shield gadget)

### Tactical Gadgets (Once per Level)
| Gadget | Effect |
|---|---|
| `50/50` | Eliminates 2 wrong choice targets (on Canvas + Action Dock), or narrows the hint bracket on number/slider rounds |
| `Freeze` | 12-second timer freeze + 75% slowdown on Canvas target motion and Boss charge wind-up |
| `Shield` | Auto-blocks 1 mistake, preserving current Combo and Fever/Hyperdrive state (recharges on 5-streak Hyperdrive) |

### Daily Mastery Gauntlet (`Cabaran Harian`)
- Deterministic `YYYY-MM-DD`-seeded 5-round cross-game medley launched directly from the Hub orb CTA.
- Persists completion to `state.games.dailyDone[today]` (`{ score, stars }`) and updates `state.games.dailyStreak`, awarding bonus XP.

### Unlockable Energy Trails
- Particle/projectile visual palettes selectable from the Hub swatch bar:
  - `cobalt` (default, 0★)
  - `emerald` (30★)
  - `solar` (100★)
  - `nova` (220★)

### Organic Non-Boxy UI Architecture (`css/games-arcade.css`)
- **Games Atlas Hub:** Curved Arcade Atlas Hero with radial SVG Mastery Ring, dynamic Rank Crest (*Perintis → Jurutera → Arkitek → Master SPM*), Daily Gauntlet Orb CTA, Energy Trail swatches, Form filter pills (`All` / `F4` / `F5`), and 7 sculpted World Portal Cards (`.gm-card`) with layered SVG horizon waves, custom SVG emblems, circular star rings, and spring hover.
- **Organic World Journey Map:** Curved SVG S-curve path winding across 4 themed Zone headers (`L1–3`, `L4–7`, `L8–10`, `L11 BOS`) with 11 circular orbital medallions (`start-level`), animated Active Frontier Beacon, orbiting star pips, pulsing Boss Citadel halo on L11, curved 3-mode selector orbs, and Free-Play unlock toggle (`state.games.unlockedAll`).
- **Immersive Stage:** Curved cinema bezel (`.gm-arena-shell`), translucent floating capsule HUD, full-bleed `#game-stage-canvas`, reactive Mini-Coach SVG avatar (`curious` / `happy` / `fever` / `oops` / `boss`), curved Action Dock, and slide-up `.gm-insight-body` debrief drawer. Light & dark theme harmonized, zero `transition: all`, `@media (prefers-reduced-motion: reduce)`, touch targets `>= 44px`, HUD text `>= 11px`.

## 4. 7 Living Canvas Worlds (77 Levels · 231 Mode-Levels · 693 Stars)
| # | Game ID | Theme | Form | Chapters | Living Canvas Mechanic | L11 Boss |
|---|---|---|---|---|---|---|
| 1 | `func-factory` | `factory` | F4 | `f4-c1` | Multi-track conveyor rails, rotating holographic gears, sweeping Vertical Line Laser Scanner, live V-Graph prism, Reactor Routing Gates | Reactor Core Meltdown |
| 2 | `parabola-archer` | `archery` | F4 | `f4-c2, f4-c3` | Plasma railgun/bow arc, pulsing root bullseyes, vertex crystal beacon, shaded inequality fields, draggable axis slider, floating Target Drones | Tangent Titan (`Δ = 0`) |
| 3 | `log-alchemy` | `alchemy` | F4 | `f4-c4, f4-c5, f4-c10` | Bubbling alchemical crucible, rune circles, orbiting Essence Crystals, AP/GP energy towers, exponential curve beam | Grand Index Sovereign |
| 4 | `vector-navigator` | `radar` | F4 | `f4-c6–f4-c9` | Phosphor sonar sweep, banking Rescue Drone, parallelogram trails, Shoelace scan polygons, Sine/Cosine triangulation, Waypoint Beacons | Typhoon Radar Rescue |
| 5 | `trig-wave-studio` | `synth` | F5 | `f5-c1, f5-c6` | Glowing Unit Circle phasor, Ghost vs Live Wave oscilloscope with phase-lock resonance, equalizer bars, ASTC quadrant sectors, Harmonic Nodes | Harmonic Overlord |
| 6 | `calculus-coaster` | `coaster` | F5 | `f5-c2, f5-c3, f5-c8` | Slope-reactive physics coaster cart, tangent laser + `gaugeArc` speedometer, plasma integral tank, Track Switch Gates | Hyperloop Kinematics Run |
| 7 | `prob-strategist` | `warroom` | F5 | `f5-c4, f5-c5, f5-c7` | Binomial Galton pegboard histogram, draggable Z-Laser Bell Curve, LP Feasible Region radar with iso-profit sweep, Command Pods | SPM Strategy Finale |

### Core `App.games._util` & Contract
- Backward-compatible `generateRound(..., sessionSalt)`: `sessionSalt` initializes at `0` on first level entry (preserving `T3-16` determinism) and increments on Replay.
- Canvas-safe `stripTexForCanvas(str)` + v5.0 `draw.*` helpers (`worldBg`, `targetNode`, `projectile`, `telegraphZone`, `bossEntity`, `gaugeArc`) guarded for Node VM mocks lacking `createRadialGradient`.
- `App.games.getOverallStats(state)` returns `{ totalGames: 7, totalLevels: 77, totalModeLevels: 231, totalStars: 693, ... }`.

## 5. Win / Lose / Restart States
- **Level Complete (Win, Hearts > 0):** Awards `1★` (cleared), `2★` (≥70% accuracy), or `3★` (≥90% accuracy & ≤1 mistake). Saves best stars in `state.games.progress[gameId][level][mode]` and `bestScores`, awards XP via `helpers.awardXP(pts, chapId)`. Offers *Next Mode*, *Next Level*, *Replay*, and *Level Map*.
- **Out of Hearts (Lose, Hearts = 0):** Shows `0★`, preserves prior best stars, awards small effort XP when applicable, logs missed Error Radar tag `[P]/[K]/[J]`, and offers *Retry* or *Level Map*.
- **Exit / Unmount:** Cancels rAF, audio BPM timers, and intervals immediately without corrupting saved progress.

## 6. Automated Verification Gates
1. `node tests/run_all.mjs` — Tiers 1–6 (content integrity, boundary cases, headless browser E2E, adversarial checks, 7-game suite & 9-audit VM verification, video library).
2. `node "C:\Users\sklei\.gemini\config\plugins\lean-studio\skills\game-dev-studio\scripts\audit-game-project.mjs" --dir "."` — Static game quality, ergonomics, storage safety (`GD-001`..`GD-008`), exit `0` with 0 FAILs.
3. `$env:NODE_OPTIONS='--max-old-space-size=2048'; node tests/test_games_playtest.mjs` — Living-Frame Playwright Playtest (`GD-008`): pixel diff gates (animation + pointer click + slider drag), 6 full-window desktop/mobile screenshots, zero console/page/404 errors, zero overflow at `1280×800` & `390×844`, BM ↔ EN leak check, Daily Gauntlet smoke, and Boss L11 check.

### Verification Receipts (v5.0 Living Arcade Studio)
| Gate | Command | Result | Key Metrics |
|---|---|---|---|
| **Gate 1: Full E2E Suite (Tiers 1–6)** | `node tests/run_all.mjs` | **PASS (exit 0)** | **59/59 tests PASS**, **270,622/270,622 assertions PASS**, `0 WARN`, `0 FAIL` (159.68s) — incl. `T3-16` 7-game browser playtest & `TGA-01..09` (`2,002/2,002` assertions) |
| **Gate 2: Game Quality & Storage Audit** | `node ".../audit-game-project.mjs" --dir "."` | **PASS (exit 0)** | **0 FAIL**, `5 WARN` (pre-existing Google Fonts & KaTeX CDN links in `index.html` only), **6/6 Juice Cues** (`shake/trauma`, `hitstop/freeze`, `particles`, `squash/stretch`, `telegraph/windup`, `spatial/ramp-audio`) |
| **Gate 3: Living-Frame Playtest (`GD-008`)** | `$env:NODE_OPTIONS='--max-old-space-size=2048'; node tests/test_games_playtest.mjs` | **PASS (exit 0)** | **11/11 checks PASS** (16.43s, `playwright(msedge)`): anim diff `46,085 px`, direct Canvas target hit diff `56,696 px`, direct Canvas slider drag (`parabola-archer` L3: `-1.5 -> 5`) diff `29,660 px`, Boss L11 anim diff `72,853 px`, `0` console/page/404 errors, `0` overflow at `1280×800` & `390×844`, `0` BM leaks in EN, Daily Gauntlet Round 1 passed, 6 screenshots visually inspected |
