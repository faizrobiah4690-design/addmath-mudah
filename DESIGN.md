# AddMath Mudah — Design System Specification (`DESIGN.md`)

**Theme Name:** Academic Studio (v4.0)  
**Design Philosophy:** Calm, high-contrast, paper-inspired Malaysian KSSM study studio built for low-anxiety learning, crisp mathematical legibility, zero visual noise, and instant comprehension on mobile (`390×844`) and desktop (`1280×800`).

---

## 1. Visual Direction & Principles

1. **Academic Paper, Not Neon SaaS:** Warm Paper background (`#f7f5f0`), Crisp White cards (`#ffffff`), structured ink typography, and deliberate **Deep Cobalt** (`#1d4ed8`) + **Deep Teal** (`#0f766e`) semantic anchors. Generic purple-blue gradients (`#4f46e5 → #9333ea`) are retired.
2. **Low-Anxiety Comfort First:** A dedicated **`A+ Fokus`** mode shifts the canvas to Warm Cream (`#fbf7ee`), expands body line-height (`1.8`) and font size (`1.08rem`), and enlarges KaTeX expressions (`1.14em`).
3. **Accessible Contrast (`>= 4.5:1`):** Every foreground/background pair, button fill, badge, muted label, and dark-mode token meets WCAG AA (`>= 4.5:1`). Solid action fills always use high-contrast solid tokens (`--primary-solid`, `--secondary-solid`, `--success-solid`, `--danger-solid`).
4. **Motion Discipline:** Only GPU-friendly properties (`transform`, `opacity`, `border-color`, `background-color`, `color`, `box-shadow`) are animated. `transition: all` is prohibited. Full `@media (prefers-reduced-motion: reduce)` suppression is mandatory.
5. **Typography Budget (`<= 2` families):** `Plus Jakarta Sans` (with system UI sans fallback) for interface & prose; system monospace (`Consolas`, monospace) only for inline formula code chips. All dynamic numbers (XP, streaks, timers, scores, game HUD, countdowns) use `font-variant-numeric: tabular-nums`.
6. **Zero Horizontal Overflow:** `html, body { overflow-x: clip; }`, `min-width: 0` on all flex/grid children, horizontally scrollable `.katex-display` containers, and a balanced 6-column mobile bottom bar at `390×844`.
7. **Touch Targets:** Primary interactive controls, navigation items, quiz options, and game stage actions respect `min-height: 44px` on touch surfaces.

---

## 2. W3C DTCG Design Tokens

```json
{
  "$schema": "https://design-tokens.github.io/community-group/format/",
  "color": {
    "light": {
      "bg": { "$value": "#f7f5f0", "$type": "color", "$description": "Warm Paper app canvas" },
      "surface": { "$value": "#ffffff", "$type": "color", "$description": "Crisp White card surface" },
      "surfaceAlt": { "$value": "#f0ede5", "$type": "color", "$description": "Warm recessed surface" },
      "border": { "$value": "#d8d3c8", "$type": "color" },
      "text": { "$value": "#141923", "$type": "color" },
      "textMuted": { "$value": "#4a5568", "$type": "color", "$description": "7.5:1 on white" },
      "primary": { "$value": "#1d4ed8", "$type": "color", "$description": "Deep Cobalt — 6.7:1 on white" },
      "primarySolid": { "$value": "#1d4ed8", "$type": "color" },
      "primarySoft": { "$value": "#eff4ff", "$type": "color" },
      "secondary": { "$value": "#0f766e", "$type": "color", "$description": "Deep Teal — 5.5:1 on white" },
      "secondarySolid": { "$value": "#0f766e", "$type": "color" },
      "secondarySoft": { "$value": "#ecf8f6", "$type": "color" },
      "success": { "$value": "#059669", "$type": "color", "$description": "Emerald indicator token" },
      "successStrong": { "$value": "#047857", "$type": "color", "$description": "5.48:1 text/fill with white" },
      "successSoft": { "$value": "#ecfdf5", "$type": "color" },
      "warn": { "$value": "#b45309", "$type": "color", "$description": "Warm Amber — 5.02:1 on white" },
      "warnSoft": { "$value": "#fef6e6", "$type": "color" },
      "danger": { "$value": "#dc2626", "$type": "color", "$description": "Crimson — 4.83:1 on white" },
      "dangerSolid": { "$value": "#b91c1c", "$type": "color", "$description": "6.5:1 with white text" },
      "dangerSoft": { "$value": "#fef2f2", "$type": "color" }
    },
    "dark": {
      "bg": { "$value": "#0c1220", "$type": "color" },
      "surface": { "$value": "#162033", "$type": "color" },
      "surfaceAlt": { "$value": "#101829", "$type": "color" },
      "border": { "$value": "#2b3a55", "$type": "color" },
      "text": { "$value": "#f1f5f9", "$type": "color" },
      "textMuted": { "$value": "#a8b3c7", "$type": "color" },
      "primary": { "$value": "#60a5fa", "$type": "color" },
      "primarySolid": { "$value": "#1d4ed8", "$type": "color" },
      "primarySoft": { "$value": "rgba(59, 130, 246, 0.16)", "$type": "color" },
      "secondary": { "$value": "#2dd4bf", "$type": "color" },
      "secondarySolid": { "$value": "#0f766e", "$type": "color" },
      "secondarySoft": { "$value": "rgba(20, 184, 166, 0.15)", "$type": "color" },
      "success": { "$value": "#34d399", "$type": "color" },
      "successStrong": { "$value": "#34d399", "$type": "color" },
      "successSolid": { "$value": "#047857", "$type": "color" },
      "successSoft": { "$value": "rgba(16, 185, 129, 0.15)", "$type": "color" },
      "warn": { "$value": "#fbbf24", "$type": "color" },
      "warnSoft": { "$value": "rgba(245, 158, 11, 0.16)", "$type": "color" },
      "danger": { "$value": "#f87171", "$type": "color" },
      "dangerSolid": { "$value": "#b91c1c", "$type": "color" },
      "dangerSoft": { "$value": "rgba(239, 68, 68, 0.16)", "$type": "color" }
    },
    "comfort": {
      "bg": { "$value": "#fbf7ee", "$type": "color", "$description": "A+ Fokus warm cream paper" },
      "surface": { "$value": "#fffdf9", "$type": "color" },
      "surfaceAlt": { "$value": "#f3ede0", "$type": "color" },
      "border": { "$value": "#e0d7c3", "$type": "color" }
    }
  },
  "font": {
    "sans": { "$value": "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif", "$type": "fontFamily" },
    "mono": { "$value": "Consolas, 'Courier New', monospace", "$type": "fontFamily" },
    "numeric": { "$value": "tabular-nums", "$type": "other" }
  },
  "radius": {
    "sm": { "$value": "8px", "$type": "dimension" },
    "md": { "$value": "12px", "$type": "dimension" },
    "lg": { "$value": "16px", "$type": "dimension" },
    "xl": { "$value": "20px", "$type": "dimension" },
    "pill": { "$value": "999px", "$type": "dimension" }
  },
  "spacing": {
    "touchMin": { "$value": "44px", "$type": "dimension" },
    "shellMax": { "$value": "1260px", "$type": "dimension" },
    "sidebarWidth": { "$value": "276px", "$type": "dimension" },
    "bottomNavItems": { "$value": "6", "$type": "number" }
  },
  "shadow": {
    "cardLight": { "$value": "0 4px 18px rgba(20, 25, 35, 0.055)", "$type": "shadow" },
    "cardDark": { "$value": "0 8px 24px rgba(0, 0, 0, 0.35)", "$type": "shadow" }
  }
}
```

---

## 3. Navigation Architecture (6 Core Destinations)

| Slot | Route Key | BM Label | EN Label | Purpose |
|---|---|---|---|---|
| 1 | `home` | Utama | Home | Onboarding/Diagnostic, Personalized Study Plan, Daily Quests, Poster Gallery, 18 Chapters |
| 2 | `learn` | Belajar | Learn | Teacher Clinic, Interactive Lab, Zero-Leap Notes, 180 SPM Bank, Smart Solver, Practice TP1–6 |
| 3 | `games` | 7 Games | 7 Games | 7 HTML5 Canvas 2D games × 11 levels × 3 difficulty modes (693 stars) |
| 4 | `blitz` | Kuiz | Quiz | Untimed Study Mode (with explanations) & 60s Blitz (zero negative score + missed review) |
| 5 | `tutor` | Cikgu AI | AI Coach | Offline Symbolic Engine + optional parent/teacher Gemini API with clear privacy badge |
| 6 | `profile` | Rekod | Stats | Profile, Error Radar `[P]/[K]/[J]`, Parent/Teacher Report, JSON Backup/Restore, Formula Vault |

---

## 4. Component Specs (v4.0)

- **Onboarding & 6-Question Diagnostic Card:** Non-blocking studio card pinned above Home content until completed or skipped; clean 2-column form fields, radio/pill selectors, inline diagnostic progress bar, and instant chapter recommendations.
- **Personalized Study Plan Banner (`Pelan Hari Ini`):** Compact cobalt/teal bordered card displaying exam countdown badge (`tabular-nums`), top 3 recommended weak chapters as clickable chips, quick CTA buttons to Practice TP1–2 and 7 Games, plus `Edit Profil / Ulang Diagnostik`.
- **7-Game Arcade Studio:**
  - Responsive Game Hub grid (`repeat(auto-fill, minmax(260px, 1fr))` desktop, 1-column mobile) with crisp topic chips, progress meter, and `Mudah` / `Sederhana` / `Sukar` star counters.
  - 11-Level Map grid (`repeat(auto-fill, minmax(112px, 1fr))`), Level 11 styled as Boss badge, prominent 3-mode segmented selector pills, and `Buka Semua Level (Mod Bebas)` toggle.
  - Single Canvas 2D Game Stage (`.game-stage-canvas-wrap`), crisp tabular HUD strip (Hearts, Progress, Score, Combo, Timer, Mute, Hint, Exit), concept insight box (`Kenapa Ini Betul?`), and end-of-level summary card.
- **Quiz & Missed Review:** Dual mode cards on entry (`Mod Belajar Santai` vs `Mod Kilat 60 Saat`), instant explanation box under answers, and expandable missed-questions explanation review card on summary.
- **Error Radar & Marking Legend:** Clean 2-part legend grid decoding `[P]` / `[K]` / `[J]` diagnostic error tags and `K1` / `N1` SPM marking codes alongside chapter breakdown rows.
- **Parent/Teacher Report & Print Stylesheet:** `@media print` hides navigation, top bar, buttons, bottom bar, confetti canvas, and interactive forms, rendering a clean white academic progress sheet suitable for PDF or paper sharing.
- **Footer (`#app-footer`):** KSSM DSKP alignment summary, SPM-style original/adapted provenance notice (explicitly NOT official LPM papers), local-only privacy notice, and version metadata.

---

## 5. v5.1 Updates — Guide Studio, Fast-Load PWA & Hardening

- **Guide to Start (`js/guide-studio.js`):** Collapsible, accessible tabbed Quick Start studio (`#guide-to-start-section`) on Home using existing W3C DTCG tokens only (`.guide-studio-card`, `.guide-tabs`, `.guide-steps-grid`, `.guide-path-grid`, `.guide-parent-grid`, `.guide-info-box`, `.guide-glossary-grid`, `.guide-faq-list`). Includes Student 4-step loop & goal path finder, Parent 3-minute weekly check-in routine with live `getParentRadarAdvice()` recommendation & peace-of-mind guarantees, plus a 2-column feature/code glossary and 5-item FAQ accordion. Renders pure plain text for instant load with zero KaTeX overhead.
- **PWA Manifest & Service Worker Fast-Load Strategy (`manifest.json`, `sw.js`):** Standalone web app manifest (`theme_color: #1d4ed8`, `background_color: #f7f5f0`) and versioned `addmath-mudah-v5.1` service worker pre-caching the core shell resiliently. Same-origin `/assets/posters/` images use stale-while-revalidate (cache-first with background refresh); HTML/JS/CSS/JSON use network-first with cache fallback so updates land promptly online while preserving full offline study. Cross-origin, POST, YouTube, and Gemini API calls are never intercepted.
- **Cloudflare Pages Security & Caching (`_headers`):** Sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, and a scoped `Content-Security-Policy` allowing only trusted fonts/KaTeX/YouTube/Gemini origins. HTML and `sw.js` revalidate immediately (`max-age=0, must-revalidate`), JS/CSS use `max-age=86400, stale-while-revalidate=604800`, and `/assets/*` are cached immutably for 30 days.
- **Gemini API Header Hardening (`js/diagnostic-coach.js`):** Moves the optional user-supplied Gemini API key from URL query string (`?key=...`) to the `x-goog-api-key` HTTP header, paired with a Node-VM-safe 15-second `AbortController` timeout guard so slow connections fall back cleanly offline.
- **Comfort-Mode Video Scaling Fix (`css/styles.css`):** Replaces legacy `body.comfort-mode .video-title` / `.video-why` selectors with `[data-comfort="on"] .video-title` and `[data-comfort="on"] .video-why` so video descriptions scale properly under `A+ Fokus`.
- **Confetti Viewport Overflow Fix (`css/styles.css`):** Updates `#confetti-canvas` from `max-width: 100vw` to `max-width: 100%` to eliminate scrollbar-width horizontal overflow on desktop and mobile.
- **Accessibility & Boot Polish:** Adds `.skip-link`, semantic `button.brand`, `aria-current="page"` navigation states, keyboard-focusable chapter cards, non-blocking font/KaTeX/arcade stylesheet loading, pre-CSS saved theme/comfort bootstrap script, and `studyLog` resume/daily session tracking (`touchDailySession`).

---

## 6. v6.0 Updates — Free Tuition-Game Edutainment Studio

- **G → A+ Tuition Campaign Hub (`js/tuition-curriculum.js`, `css/tuition-studio.css`):** Anchors the top of Home with a Live SPM Grade Forecast (`G → A+` circle + Paper 1 / Paper 2 readiness bars), Weekly Streak Freeze (`1/1`), Warm Malaysian Cikgu SVG companion (`welcome` / `cheer` / `coach` / `repair` / `celebrate` / `boss`), and 3-Phase Campaign Path (*Phase 1: Algebra Rescue & Safety Net G→C+*, *Phase 2: Core K1/N1 Mastery C+→B+*, *Phase 3: A/A+ Finisher & SPM Bosses*).
- **Algebra Rescue Engine (`js/algebra-rescue.js`):** 6 bite-sized Form 1–3 missions (`alg-1`..`alg-6`) with a 6-question Diagnostic Fast-Track and Just-In-Time Rescue Pills surfaced directly inside missed Practice & Exit Ticket feedback.
- **4-Beat Interactive Tuition Class & Mistake Repair Clinic (`js/tuition-class.js`):** Every chapter runs a 4-beat guided loop (*Visual Hook → Trap Spotter + K1/N1 Working Builder → Embedded Canvas Game Mission with return bar → 3-Question Solo Exit Ticket*) backed by a spaced-repetition Mistake Repair Clinic (`+20 Comeback XP`).
- **SPM Exam Simulator (`js/exam-simulator.js`):** Mounted inside `#spm-exam-arena` on the Quiz & Exam (`blitz`) tab with 4 Mini-Paper Bosses and Full Timed Paper 1 (80m, 120 min) & Paper 2 (100m, 150 min) blending auto-graded procedural items and K1/N1 rubric self-checking.
- **Shareable Progress Code (`js/confetti-gamify.js`):** Pure-JS UTF-8 Base64URL `AM6-...` export/import progress code in Profile alongside JSON backup and upgraded WhatsApp parent summary.
