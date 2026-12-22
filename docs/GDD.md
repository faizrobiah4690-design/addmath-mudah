# AddMath Mudah — 7-Game Suite GDD (v4.1 High-Dopamine Neon Arcade)

> **Engine:** Pure Zero-Build Vanilla HTML5 Canvas 2D (Luminous Cyber-Lab Neon Toolkit) + Lazy Web Audio API Pentatonic Synth  
> **Target:** SPM Additional Mathematics (KSSM Tingkatan 4 & 5, DLP Bilingual BM / EN)  
> **Runtime Constraints:** `file://`-friendly, no bundler, no external assets, max 2.9 GB free host RAM

## 1. Technical & RAM Budgets (P0)
| Metric | Budget / Guard |
|---|---|
| Rendering backend | Single HTML5 Canvas 2D (`#game-stage-canvas`) mounted at a time |
| Pixel ratio cap | `dpr = Math.min(window.devicePixelRatio || 1, 1.5)` |
| Animation loop | Single `requestAnimationFrame` with `dt = Math.min(rawDt, 0.05)` + `45ms` hitstop |
| Particle / FX pool | Max 64 star/spark particles, 8 shockwaves, 10 floating popups; cleared on unmount |
| Dopamine systems | `FEVER ×2` gauge (3-streak), Boss Level 11 Shield HP bar, 3D tactile keycaps, pentatonic combo synth, optional `⚡ Auto` advance, direct Canvas pointer aiming for slider rounds |
| Audio | Lazy `AudioContext || webkitAudioContext` created on first gesture; mute toggle |
| Teardown | `App.games.unmount()` cancels rAF, intervals, timeouts, pointer listeners, and drops canvas ref |
| Test safety | Node VM guards for `matchMedia`, `requestAnimationFrame`, `AudioContext`, `canvas.getContext` |

## 2. Core 30-Second Fun Loop
1. **See the Math (0–5s):** Animated Canvas 2D scene renders the exact problem state (live parabola, rotating unit circle, roller coaster tangent, radar vector, etc.).
2. **Act & Adjust (5–18s):** Student selects a multiple-choice option, submits a numeric answer, or drags a live slider that animates the Canvas before locking in.
3. **Juice & Feedback (18–21s):** Correct hits trigger particle bursts, score/combo chimes, and emerald glow. Mistakes trigger subtle shake, heart loss, soft low tone, and Error Radar `[P]/[K]/[J]` logging.
4. **Understand Why (21–30s):** Mandatory **Kenapa Ini Betul? / Why This Works?** Concept Insight card explains the mathematical rule before clicking Next.

## 3. Difficulty Modes (All 77 Levels)
| Mode | BM Label | Hearts | Rounds | Timer | Multiplier | Special Rule |
|---|---|---|---|---|---|---|
| `easy` | Mudah | 4 | 4 | Untimed | 1× XP | Visual guide overlay enabled |
| `medium` | Sederhana | 3 | 5 | Untimed | 1.5× XP | Combo bonus (`+10 × combo`) |
| `hard` | Sukar | 2 | 5 | 20s / Q | 2× XP | Speed bonus (`+5 × secsLeft`) |

**Unlocking:** Level 1 of each game starts unlocked. Clearing Level `k` (≥1★ in any mode) unlocks Level `k+1`. Students/teachers can toggle **"Buka Semua Level (Mod Bebas)" / "Unlock All Levels (Free Play)"** (`state.games.unlockedAll`).

## 4. 7 × 11 × 3 Matrix (77 Levels · 231 Mode-Levels · 693 Stars)
| # | Game ID | Form | Chapters | L1–L10 Core Concept Ladder | L11 Boss |
|---|---|---|---|---|---|
| 1 | `func-factory` | F4 | `f4-c1` | Domain/Image → Vertical Line Test → Linear Eval → Modulus `|ax+b|` → V-Graph Range → `D(x)≠0` → `gf(x)` → `fg` vs `gf` → Linear Inverse → Rational Inverse | Find `f` given `gf` & `g` |
| 2 | `parabola-archer` | F4 | `f4-c2, f4-c3` | Shape `a>0/<0` → Vertex `(h,k)` → Axis → Discriminant `Δ` → Factorized Roots → SOR & POR → Inequalities → Completing Square → Line-Curve → Non-Linear Sim. | Tangent Parabola `Δ=0` |
| 3 | `log-alchemy` | F4 | `f4-c4, f4-c5, f4-c10` | Index Laws → Neg/Frac Indices → Exp Eqns → Simplify Surds → Conjugate → Log Laws → Change of Base → AP `Tn & d` → GP `Tn & r` → `Sn & S∞` | Chained Index Numbers |
| 4 | `vector-navigator` | F4 | `f4-c6–f4-c9` | Gradient/Dist → Midpoint/`m:n` → Parallel/Perp → Shoelace Area → Locus → Linear Law `Y=mX+C` → Vector Mag → Add/Sub → Collinear → Sine/Cosine Rule | Combined Radar Rescue |
| 5 | `trig-wave-studio` | F5 | `f5-c1, f5-c6` | Deg↔Rad → Arc `s=rθ` → Sector `½r²θ` → Segment → ASTC → Ref Angle → Amp & Period → Shift & `|sin|` → Pythagorean → Double-Angle | Full Wave Lock |
| 6 | `calculus-coaster` | F5 | `f5-c2, f5-c3, f5-c8` | Limits/Tangent → Power Rule → Chain Rule → Prod/Quot → Turning Pts → Connected Rates → Indefinite `+c` → Definite Area → Volume `π∫y²dx` → Kinematics `v=0` | Full Coaster Run |
| 7 | `prob-strategist` | F5 | `f5-c4, f5-c5, f5-c7` | Mult & `0!=1` → `nPr` → `nCr` → Restricted Arr. → Binomial `P(X=r)` → Mean & SD → Z-Score → Var vs SD → LP Inequality → Optimal Vertex | SPM Strategy Finale |

## 5. Win / Lose / Restart States
- **Level Complete (Win, Hearts > 0):** Awards `1★` (cleared), `2★` (≥70% accuracy), or `3★` (≥90% accuracy & ≤1 mistake). Saves best stars in `state.games.progress[gameId][level][mode]`, grants XP via `helpers.awardXP(pts, chapId)`. Offers *Next Mode*, *Next Level*, *Replay*, and *Level Map*.
- **Out of Hearts (Lose, Hearts = 0):** Shows `0★`, preserves prior best stars, awards small effort XP (if any answered correctly), lists missed concept tag `[P]/[K]/[J]`, and offers *Retry* or *Level Map*.
- **Exit / Unmount:** Cancels timers/rAF immediately without mutating saved stars.

## 6. Playtest Checklist
- [ ] All 7 games load cleanly on `file://` and mobile `390×844` with zero horizontal overflow.
- [ ] Form filter (`All` / `F4` / `F5`) filters cards accurately.
- [ ] `Buka Semua Level` persists across reload via `state.games.unlockedAll`.
- [ ] Slider drags animate Canvas live before Submit.
- [ ] Hard mode countdown pauses/clears immediately after answering or exiting.
- [ ] Every wrong answer logs Error Radar `[P]/[K]/[J]` and shows Concept Insight.
- [ ] Switching tabs away from Games triggers `unmount()` (0 leaked rAF/timers).
- [ ] BM ↔ EN toggle switches HUD, prompts, hints, explanations with zero Malay leaks in EN.
