/**
 * AddMath Mudah — Living Arcade Studio Engine (v5.0)
 * Pure zero-build IIFE attaching to window.AddMathApp.games
 * Preserves ALL v4.x backward-compatibility contracts (7 games x 11 levels x 3 modes,
 * 693 stars, deterministic generateRound, mock-canvas safety, DOM selectors).
 * Adds fixed-timestep physics, trauma shake + zoom punch + 55ms hitstop, pooled
 * particles with unlockable trails, 0.22s curved projectile flight, 3-phase waves,
 * Golden Surge x2, 5-phase Boss Citadel with wind-up telegraph, 3 Tactical Gadgets,
 * Hyperdrive x3 combo ladder, Daily Mastery Gauntlet, spatial Web Audio + optional
 * BGM pulse, organic S-Curve World Journey Map & Cinema Arena UI.
 */
window.AddMathApp = window.AddMathApp || {};

(function (App) {
  'use strict';

  const MODES = {
    easy: {
      id: 'easy',
      hearts: 4,
      rounds: 4,
      timeLimit: 0,
      xpMult: 1,
      guide: true,
      label: { bm: 'Mudah', en: 'Easy' },
      rule: {
        bm: '4 nyawa · Tanpa masa · Panduan visual',
        en: '4 hearts · Untimed · Visual guide'
      },
      badgeClass: 'gm-mode-easy'
    },
    medium: {
      id: 'medium',
      hearts: 3,
      rounds: 5,
      timeLimit: 0,
      xpMult: 1.5,
      guide: false,
      label: { bm: 'Sederhana', en: 'Medium' },
      rule: {
        bm: '3 nyawa · 5 gelombang · Bonus kombo',
        en: '3 hearts · 5 waves · Combo bonus'
      },
      badgeClass: 'gm-mode-medium'
    },
    hard: {
      id: 'hard',
      hearts: 2,
      rounds: 6,
      timeLimit: 20,
      xpMult: 2,
      guide: false,
      label: { bm: 'Sukar', en: 'Hard' },
      rule: {
        bm: '2 nyawa · 6 gelombang · 20s/soalan · 2× XP',
        en: '2 hearts · 6 waves · 20s/question · 2× XP'
      },
      badgeClass: 'gm-mode-hard'
    }
  };

  const MODE_ORDER = ['easy', 'medium', 'hard'];
  const TOTAL_EXPECTED_GAMES = 7;
  const LEVELS_PER_GAME = 11;
  const FIXED_STEP = 1 / 60;
  const MAX_PARTICLES = 80;
  const MAX_SHOCKWAVES = 10;
  const MAX_POPUPS = 12;
  const PROJ_DURATION = 0.22;
  const HITSTOP_DURATION = 0.055;
  const FREEZE_DURATION = 12;
  const ON_FIRE_THRESHOLD = 2;
  const FEVER_THRESHOLD = 3;
  const HYPER_THRESHOLD = 5;
  const ACTION_DURATION = 0.65;

  const PREF_MUTE_KEY = 'addmath_games_muted_v5';
  const PREF_BGM_KEY = 'addmath_games_bgm_v5';
  const PREF_TRAIL_KEY = 'addmath_games_trail_v5';

  const TRAILS = [
    { id: 'cobalt', stars: 0, label: { bm: 'Kobalt', en: 'Cobalt' }, colors: ['#38bdf8', '#60a5fa', '#e0f2fe'], swatch: 'linear-gradient(135deg,#38bdf8,#1d4ed8)' },
    { id: 'emerald', stars: 30, label: { bm: 'Zamrud', en: 'Emerald' }, colors: ['#10b981', '#34d399', '#a7f3d0'], swatch: 'linear-gradient(135deg,#34d399,#047857)' },
    { id: 'solar', stars: 100, label: { bm: 'Suria', en: 'Solar' }, colors: ['#f59e0b', '#fbbf24', '#fef08a'], swatch: 'linear-gradient(135deg,#fde047,#ea580c)' },
    { id: 'nova', stars: 220, label: { bm: 'Nova', en: 'Nova' }, colors: ['#c084fc', '#f472b6', '#38bdf8', '#fde047'], swatch: 'linear-gradient(135deg,#c084fc,#ec4899,#38bdf8)' }
  ];

  const DEFAULT_THEMES = {
    'func-factory': 'factory',
    'parabola-archer': 'archery',
    'log-alchemy': 'alchemy',
    'vector-navigator': 'radar',
    'trig-wave-studio': 'synth',
    'calculus-coaster': 'coaster',
    'prob-strategist': 'warroom'
  };

  const DEFAULT_ZONES = [
    { bm: 'Zon 1 · Asas Operasi (L1–3)', en: 'Zone 1 · Core Ignition (L1–3)' },
    { bm: 'Zon 2 · Penguasaan Teknik (L4–7)', en: 'Zone 2 · Vector Mastery (L4–7)' },
    { bm: 'Zon 3 · Ujian Kelajuan (L8–10)', en: 'Zone 3 · High Voltage (L8–10)' },
    { bm: 'Zon 4 · Kubu Bos (L11)', en: 'Zone 4 · Boss Citadel (L11)' }
  ];

  const DEFAULT_SHAPES = {
    factory: 'pod',
    archery: 'drone',
    alchemy: 'crystal',
    radar: 'beacon',
    synth: 'node',
    coaster: 'gate',
    warroom: 'hex'
  };

  const DEFAULT_SVGS = {
    'func-factory': '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 26h8l5-14 6 14h9"/><circle cx="17" cy="12" r="2.8" fill="currentColor"/><path d="M6 10h6M6 15h4"/></svg>',
    'parabola-archer': '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 27Q18 3 30 27"/><line x1="5" y1="27" x2="31" y2="27"/><circle cx="18" cy="14" r="3" fill="currentColor"/><path d="M18 6v4"/></svg>',
    'log-alchemy': '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M14 6h8M15 6v9l-7 13a2.5 2.5 0 002.2 3.7h15.6A2.5 2.5 0 0028 28l-7-13V6"/><path d="M11.5 23h13"/><circle cx="16" cy="27" r="1.4" fill="currentColor"/><circle cx="21" cy="26" r="1.1" fill="currentColor"/></svg>',
    'vector-navigator': '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="18" r="12" opacity="0.5"/><circle cx="18" cy="18" r="6" opacity="0.7"/><path d="M10 25L25 10M25 10h-7M25 10v7"/></svg>',
    'trig-wave-studio': '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18c3.5-10 7-10 10.5 0s7 10 10.5 0 6-10 9-4"/><line x1="3" y1="18" x2="33" y2="18" opacity="0.35"/></svg>',
    'calculus-coaster': '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 26c6-16 11-16 16-4s7 5 12-10"/><line x1="10" y1="16" x2="22" y2="10" stroke-dasharray="3 2"/><circle cx="16" cy="13" r="2.6" fill="currentColor"/></svg>',
    'prob-strategist': '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="7" width="22" height="22" rx="6"/><circle cx="13" cy="13" r="1.8" fill="currentColor"/><circle cx="18" cy="18" r="1.8" fill="currentColor"/><circle cx="23" cy="23" r="1.8" fill="currentColor"/></svg>'
  };

  // Safe localStorage wrappers (GD-003 compliant)
  function safeStorageGet(key) {
    try {
      if (typeof localStorage !== 'undefined' && typeof localStorage.getItem === 'function') {
        return localStorage.getItem(key);
      }
    } catch (e) {}
    return null;
  }

  function safeStorageSet(key, val) {
    try {
      if (typeof localStorage !== 'undefined' && typeof localStorage.setItem === 'function') {
        localStorage.setItem(key, String(val));
      }
    } catch (e) {}
  }

  // Deterministic PRNG helpers exposed for game packs
  function hashStr(str) {
    let h = 2166136261 >>> 0;
    const s = String(str || '');
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function makeRng(seedInput) {
    let a = (typeof seedInput === 'number' ? seedInput : hashStr(seedInput)) >>> 0;
    if (a === 0) a = 0x9e3779b9;
    return {
      next() {
        a = (a + 0x6D2B79F5) >>> 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      },
      int(min, max, nonZero) {
        const lo = Math.ceil(min);
        const hi = Math.floor(max);
        let v = lo + Math.floor(this.next() * (hi - lo + 1));
        if (nonZero && v === 0) {
          v = hi > 0 ? 1 : -1;
        }
        return v;
      },
      pick(arr) {
        if (!arr || !arr.length) return undefined;
        return arr[Math.floor(this.next() * arr.length)];
      },
      shuffle(arr) {
        const out = arr.slice();
        for (let i = out.length - 1; i > 0; i--) {
          const j = Math.floor(this.next() * (i + 1));
          const tmp = out[i];
          out[i] = out[j];
          out[j] = tmp;
        }
        return out;
      }
    };
  }

  function pickLang(val, lang) {
    if (val === null || val === undefined) return '';
    if (typeof val === 'string' || typeof val === 'number') return String(val);
    const l = lang === 'en' ? 'en' : 'bm';
    return val[l] !== undefined ? val[l] : (val.bm !== undefined ? val.bm : '');
  }

  function escHtml(str) {
    return String(str === null || str === undefined ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function renderRich(text) {
    if (App.utils && typeof App.utils.renderMixed === 'function') {
      return App.utils.renderMixed(text);
    }
    return escHtml(text);
  }

  function parseNumber(raw) {
    if (App.utils && typeof App.utils.parseStudentNumber === 'function') {
      return App.utils.parseStudentNumber(raw);
    }
    const s = String(raw || '').trim().replace(/−/g, '-');
    if (!s) return NaN;
    if (/^[+-]?\d+(\.\d+)?\s*\/\s*[+-]?\d+(\.\d+)?$/.test(s)) {
      const parts = s.split('/');
      const d = Number(parts[1]);
      return d !== 0 ? Number(parts[0]) / d : NaN;
    }
    const n = Number(s);
    return Number.isFinite(n) ? n : NaN;
  }

  function roundVal(val, dp) {
    if (App.utils && typeof App.utils.round === 'function') {
      return App.utils.round(val, dp === undefined ? 2 : dp);
    }
    const f = Math.pow(10, dp === undefined ? 2 : dp);
    return Math.round((val + Number.EPSILON) * f) / f;
  }

  function stripTexForCanvas(str) {
    let s = String(str === null || str === undefined ? '' : str);
    if (!s) return '';
    // Strip markdown bold & math delimiters
    s = s.replace(/\*\*/g, '').replace(/\$\$/g, '').replace(/\$/g, '');
    s = s.replace(/\\left|\\right|\\quad|\\qquad|\\,/g, ' ');
    // Unwrap formatting wrappers iteratively
    for (let i = 0; i < 4; i++) {
      const prev = s;
      s = s
        .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '$1/$2')
        .replace(/\\binom\{([^{}]+)\}\{([^{}]+)\}/g, '($1,$2)')
        .replace(/\\sqrt\{([^{}]+)\}/g, '√$1')
        .replace(/\\(?:text|mathrm|mathbf|mathit|vec|hat|bar|overline)\{([^{}]*)\}/g, '$1');
      if (s === prev) break;
    }
    // Simple Greek, logic & operators
    s = s
      .replace(/\\Delta/g, 'Δ')
      .replace(/\\delta/g, 'δ')
      .replace(/\\alpha/g, 'α')
      .replace(/\\beta/g, 'β')
      .replace(/\\gamma/g, 'γ')
      .replace(/\\theta/g, 'θ')
      .replace(/\\lambda/g, 'λ')
      .replace(/\\sigma/g, 'σ')
      .replace(/\\mu/g, 'μ')
      .replace(/\\pi/g, 'π')
      .replace(/\\infty/g, '∞')
      .replace(/\\leq?/g, '≤')
      .replace(/\\geq?/g, '≥')
      .replace(/\\neq?/g, '≠')
      .replace(/\\approx/g, '≈')
      .replace(/\\pm/g, '±')
      .replace(/\\times/g, '×')
      .replace(/\\div/g, '÷')
      .replace(/\\cdot/g, '·')
      .replace(/\\Rightarrow|\\implies/g, '⇒')
      .replace(/\\rightarrow|\\to/g, '→')
      .replace(/\\circ/g, '°')
      .replace(/\\(?:sin|cos|tan|cot|sec|csc|arcsin|arccos|arctan|log|ln|lg|lim|max|min)(?![a-zA-Z])/g, (m) => m.slice(1));
    // Superscripts & subscripts
    s = s
      .replace(/\^\{-1\}/g, '⁻¹')
      .replace(/\^-1(?![0-9])/g, '⁻¹')
      .replace(/\^\{2\}|\^2(?![0-9])/g, '²')
      .replace(/\^\{3\}|\^3(?![0-9])/g, '³')
      .replace(/\^\{0\}|\^0(?![0-9])/g, '⁰')
      .replace(/\^\{n\}|\^n(?![a-zA-Z0-9])/g, 'ⁿ')
      .replace(/\^\{([^{}]+)\}/g, '^($1)')
      .replace(/_\{([^{}]+)\}/g, '$1');
    // Remove stray backslashes / braces and collapse whitespace
    s = s.replace(/[{}]/g, '').replace(/\\([a-zA-Z]+)/g, '$1').replace(/\s+/g, ' ').trim();
    return s;
  }

  function makeChoices(correctText, distractors, rng, lang) {
    const clean = (x) => (typeof x === 'string' ? x : pickLang(x, lang));
    const seen = new Set();
    const correctStr = clean(correctText);
    const items = [];
    seen.add(correctStr);
    items.push({ text: correctStr, correct: true });
    for (let i = 0; i < distractors.length && items.length < 4; i++) {
      const d = clean(distractors[i]);
      if (!seen.has(d) && d !== '') {
        seen.add(d);
        items.push({ text: d, correct: false });
      }
    }
    let pad = 1;
    while (items.length < 4) {
      const fallback = String(pad);
      if (!seen.has(fallback)) {
        seen.add(fallback);
        items.push({ text: fallback, correct: false });
      }
      pad++;
    }
    const shuffled = rng.shuffle(items);
    const ansIdx = shuffled.findIndex((it) => it.correct);
    return {
      options: shuffled.map((it) => it.text),
      answer: ansIdx
    };
  }

  function numChoices(ans, step, rng, suffix) {
    const suf = suffix || '';
    const fmt = (v) => (suf ? '$' + roundVal(v, 2) + suf + '$' : '$' + roundVal(v, 2) + '$');
    const s = step || 1;
    const candidates = [
      ans + s,
      ans - s,
      ans + s * 2,
      ans - s * 2,
      -ans,
      ans + s * 3
    ].filter((v) => Math.abs(v - ans) > 1e-6);
    const distractorStrs = [];
    for (let i = 0; i < candidates.length; i++) {
      const st = fmt(candidates[i]);
      if (st !== fmt(ans) && distractorStrs.indexOf(st) === -1) distractorStrs.push(st);
    }
    return makeChoices(fmt(ans), distractorStrs, rng, 'bm');
  }

  function prefersReducedMotion() {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      try {
        return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      } catch (e) {
        return false;
      }
    }
    return false;
  }

  function todayDateKey(offsetDays) {
    const d = new Date();
    if (offsetDays) d.setDate(d.getDate() + offsetDays);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  // =========================================================================
  // Spatial Zero-Byte Web Audio Synth + Optional BPM Pulse BGM
  // =========================================================================
  const synth = {
    ctx: null,
    muted: false,
    bgmOn: false,
    bgmTimer: null,
    bgmStep: 0,
    ensure() {
      if (this.muted || typeof window === 'undefined') return null;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!this.ctx) {
        try { this.ctx = new AC(); } catch (e) { return null; }
      }
      if (this.ctx && this.ctx.state === 'suspended' && typeof this.ctx.resume === 'function') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    },
    connectPan(ctx, gainNode, panVal) {
      if (typeof ctx.createStereoPanner === 'function' && typeof panVal === 'number' && Number.isFinite(panVal)) {
        try {
          const panner = ctx.createStereoPanner();
          panner.pan.setValueAtTime(Math.max(-0.9, Math.min(0.9, panVal)), ctx.currentTime);
          gainNode.connect(panner);
          panner.connect(ctx.destination);
          return;
        } catch (e) {}
      }
      gainNode.connect(ctx.destination);
    },
    tone(freq, dur, type, gainVal, delay, pan, slideTo) {
      const ctx = this.ensure();
      if (!ctx) return;
      try {
        const now = ctx.currentTime + (delay || 0);
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = type || 'sine';
        osc.frequency.setValueAtTime(Math.max(40, freq), now);
        if (slideTo) {
          osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + dur);
        }
        g.gain.setValueAtTime(0.0001, now);
        g.gain.exponentialRampToValueAtTime(gainVal || 0.075, now + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        osc.connect(g);
        this.connectPan(ctx, g, pan);
        osc.start(now);
        osc.stop(now + dur + 0.03);
      } catch (e) {}
    },
    noise(dur, gainVal, delay, pan) {
      const ctx = this.ensure();
      if (!ctx || typeof ctx.createBuffer !== 'function') return;
      try {
        const len = Math.max(128, Math.floor((ctx.sampleRate || 44100) * dur));
        const buf = ctx.createBuffer(1, len, ctx.sampleRate || 44100);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const g = ctx.createGain();
        const now = ctx.currentTime + (delay || 0);
        g.gain.setValueAtTime(gainVal || 0.04, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        src.connect(g);
        this.connectPan(ctx, g, pan);
        src.start(now);
      } catch (e) {}
    },
    comboRoot(comboLevel) {
      return 440 * Math.pow(2, Math.min(Math.max(0, comboLevel || 0), 12) / 12);
    },
    play(kind, comboLevel, pan) {
      if (this.muted) return;
      const p = typeof pan === 'number' ? pan : 0;
      const root = this.comboRoot(comboLevel || 0);
      switch (kind) {
        case 'tap':
          this.tone(520, 0.055, 'triangle', 0.04, 0, p, 640);
          break;
        case 'launch':
          this.tone(280, 0.14, 'triangle', 0.05, 0, p, 780);
          this.noise(0.08, 0.02, 0, p);
          break;
        case 'sliderTick':
          this.tone(390 + (comboLevel || 0) * 16, 0.026, 'sine', 0.02, 0, p);
          break;
        case 'correct':
          this.tone(root, 0.1, 'triangle', 0.08, 0, p);
          this.tone(root * 1.25, 0.12, 'triangle', 0.085, 0.06, p);
          this.tone(root * 1.5, 0.24, 'sine', 0.09, 0.12, p);
          break;
        case 'combo':
          this.tone(root, 0.09, 'triangle', 0.085, 0, p);
          this.tone(root * 1.25, 0.09, 'triangle', 0.09, 0.05, p);
          this.tone(root * 1.5, 0.11, 'triangle', 0.095, 0.1, p);
          this.tone(root * 2, 0.26, 'sine', 0.095, 0.15, p);
          break;
        case 'fever':
          this.tone(root, 0.08, 'triangle', 0.085, 0, -0.35);
          this.tone(root * 1.25, 0.08, 'triangle', 0.09, 0.045, 0);
          this.tone(root * 1.5, 0.09, 'triangle', 0.095, 0.09, 0.35);
          this.tone(root * 2, 0.14, 'triangle', 0.1, 0.14, 0);
          this.tone(root * 2.5, 0.34, 'sine', 0.11, 0.19, 0);
          break;
        case 'hyper':
          this.tone(523.25, 0.07, 'sawtooth', 0.055, 0, -0.5);
          this.tone(659.25, 0.07, 'triangle', 0.075, 0.04, -0.2);
          this.tone(783.99, 0.08, 'triangle', 0.08, 0.08, 0.2);
          this.tone(1046.5, 0.12, 'triangle', 0.095, 0.12, 0.5);
          this.tone(1567.98, 0.36, 'sine', 0.1, 0.17, 0);
          break;
        case 'bossHit':
          this.noise(0.14, 0.06, 0, p);
          this.tone(160, 0.12, 'sawtooth', 0.07, 0, p, 72);
          this.tone(92, 0.2, 'square', 0.05, 0.04, p);
          this.tone(root * 1.5, 0.18, 'triangle', 0.08, 0.09, p);
          break;
        case 'shield':
          this.tone(740, 0.12, 'sine', 0.08, 0, p, 1280);
          this.tone(1108, 0.26, 'triangle', 0.075, 0.06, -p * 0.4, 880);
          this.noise(0.08, 0.03, 0, p);
          break;
        case 'freeze':
          this.tone(1320, 0.14, 'sine', 0.07, 0, -0.3, 980);
          this.tone(1760, 0.18, 'sine', 0.06, 0.05, 0.3, 1480);
          this.tone(2093, 0.26, 'triangle', 0.045, 0.1, 0);
          break;
        case 'gadget':
          this.tone(587.33, 0.07, 'triangle', 0.065, 0, 0);
          this.tone(880, 0.14, 'sine', 0.07, 0.055, 0);
          break;
        case 'wrong':
          this.noise(0.1, 0.04, 0, p);
          this.tone(220, 0.12, 'sawtooth', 0.045, 0, p, 165);
          this.tone(155, 0.24, 'sawtooth', 0.04, 0.09, p, 118);
          break;
        case 'tick':
          this.tone(960, 0.038, 'square', 0.025, 0, 0);
          break;
        case 'win':
          this.tone(523.25, 0.11, 'triangle', 0.09, 0, -0.3);
          this.tone(659.25, 0.11, 'triangle', 0.09, 0.08, 0);
          this.tone(783.99, 0.11, 'triangle', 0.095, 0.16, 0.3);
          this.tone(1046.5, 0.14, 'triangle', 0.1, 0.24, 0);
          this.tone(1318.51, 0.42, 'sine', 0.11, 0.32, 0);
          break;
        case 'lose':
          this.tone(330, 0.15, 'triangle', 0.06, 0, 0);
          this.tone(261.63, 0.17, 'triangle', 0.06, 0.13, 0);
          this.tone(196, 0.28, 'sine', 0.06, 0.26, 0);
          break;
        default:
          break;
      }
    },
    stopBgm() {
      if (this.bgmTimer !== null) {
        clearInterval(this.bgmTimer);
        this.bgmTimer = null;
      }
    },
    startBgm(getEnergyFn) {
      this.stopBgm();
      if (this.muted || !this.bgmOn || typeof setInterval !== 'function') return;
      const bassSeq = [110, 110, 130.81, 146.83, 110, 110, 164.81, 146.83];
      const arpSeq = [440, 523.25, 659.25, 523.25, 440, 659.25, 783.99, 659.25];
      this.bgmTimer = setInterval(() => {
        if (this.muted || !this.bgmOn || runtime.view !== 'stage') {
          this.stopBgm();
          return;
        }
        const energy = typeof getEnergyFn === 'function' ? getEnergyFn() : 0;
        const step = this.bgmStep % bassSeq.length;
        this.tone(bassSeq[step], 0.16, 'triangle', 0.022, 0, -0.18);
        if (energy >= 1 && step % 2 === 0) {
          this.tone(arpSeq[step], 0.09, 'sine', 0.014, 0.04, 0.22);
        }
        this.bgmStep++;
      }, 260);
    }
  };

  // =========================================================================
  // Shared Canvas 2D Drawing Toolkit (100% safe on minimal mock canvas)
  // =========================================================================
  function hasRadGrad(ctx) {
    return Boolean(ctx && typeof ctx.createRadialGradient === 'function');
  }
  function hasLinGrad(ctx) {
    return Boolean(ctx && typeof ctx.createLinearGradient === 'function');
  }
  function hexToRgba(hex, alpha) {
    const h = String(hex || '#38bdf8').replace('#', '');
    if (h.length === 3) {
      const r = parseInt(h[0] + h[0], 16) || 56;
      const g = parseInt(h[1] + h[1], 16) || 189;
      const b = parseInt(h[2] + h[2], 16) || 248;
      return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')';
    }
    if (h.length === 6) {
      const r = parseInt(h.slice(0, 2), 16) || 56;
      const g = parseInt(h.slice(2, 4), 16) || 189;
      const b = parseInt(h.slice(4, 6), 16) || 248;
      return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')';
    }
    return 'rgba(56,189,248,' + alpha + ')';
  }

  function traceNodeShape(ctx, shape, x, y, r) {
    ctx.beginPath();
    if (shape === 'crystal') {
      ctx.moveTo(x, y - r * 1.15);
      ctx.lineTo(x + r * 0.88, y - r * 0.15);
      ctx.lineTo(x + r * 0.56, y + r * 1.05);
      ctx.lineTo(x - r * 0.56, y + r * 1.05);
      ctx.lineTo(x - r * 0.88, y - r * 0.15);
      ctx.closePath();
    } else if (shape === 'hex') {
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i - Math.PI / 6;
        const px = x + Math.cos(a) * r;
        const py = y + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    } else if (shape === 'pod' || shape === 'gate') {
      draw.roundRect(ctx, x - r * 1.28, y - r * 0.78, r * 2.56, r * 1.56, r * 0.65);
    } else if (shape === 'drone') {
      ctx.arc(x, y, r * 0.92, 0, Math.PI * 2);
    } else {
      ctx.arc(x, y, r, 0, Math.PI * 2);
    }
  }

  const draw = {
    palette(isDark) {
      return isDark ? {
        bg: '#0f172a',
        bgAlt: '#162033',
        grid: 'rgba(148, 163, 184, 0.16)',
        axis: '#94a3b8',
        text: '#f1f5f9',
        muted: '#94a3b8',
        primary: '#60a5fa',
        teal: '#2dd4bf',
        emerald: '#34d399',
        amber: '#fbbf24',
        danger: '#f87171',
        card: '#1e293b',
        border: '#334155'
      } : {
        bg: '#fcfbf7',
        bgAlt: '#f3f0e8',
        grid: 'rgba(15, 23, 42, 0.08)',
        axis: '#475569',
        text: '#0f172a',
        muted: '#64748b',
        primary: '#1d4ed8',
        teal: '#0f766e',
        emerald: '#059669',
        amber: '#b45309',
        danger: '#dc2626',
        card: '#ffffff',
        border: '#cbd5e1'
      };
    },
    roundRect(ctx, x, y, w, h, r) {
      const rr = Math.min(r, Math.max(0, w / 2), Math.max(0, h / 2));
      ctx.beginPath();
      ctx.moveTo(x + rr, y);
      ctx.arcTo(x + w, y, x + w, y + h, rr);
      ctx.arcTo(x + w, y + h, x, y + h, rr);
      ctx.arcTo(x, y + h, x, y, rr);
      ctx.arcTo(x, y, x + w, y, rr);
      ctx.closePath();
    },
    grid(ctx, w, h, ox, oy, scale, color) {
      const sc = Math.max(8, scale || 24);
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      const startX = ((ox % sc) + sc) % sc;
      const startY = ((oy % sc) + sc) % sc;
      for (let x = startX; x < w; x += sc) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = startY; y < h; y += sc) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      ctx.restore();
    },
    axes(ctx, w, h, ox, oy, color) {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(10, oy);
      ctx.lineTo(w - 10, oy);
      ctx.moveTo(ox, 10);
      ctx.lineTo(ox, h - 10);
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(w - 8, oy);
      ctx.lineTo(w - 16, oy - 4);
      ctx.lineTo(w - 16, oy + 4);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(ox, 8);
      ctx.lineTo(ox - 4, 16);
      ctx.lineTo(ox + 4, 16);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    },
    badge(ctx, text, x, y, bg, fg) {
      ctx.save();
      ctx.font = '700 11px "Plus Jakarta Sans", system-ui, sans-serif';
      const clean = stripTexForCanvas(text);
      const tw = ctx.measureText(clean).width;
      const pw = tw + 14;
      const ph = 22;
      draw.roundRect(ctx, x, y, pw, ph, 11);
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.fillStyle = fg;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(clean, x + 7, y + ph / 2 + 0.5);
      ctx.restore();
    },
    arrow(ctx, x1, y1, x2, y2, color, lw) {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const ang = Math.atan2(dy, dx);
      const len = Math.hypot(dx, dy);
      if (len < 2) return;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = lw || 2.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      const head = Math.min(10, len * 0.4);
      ctx.beginPath();
      ctx.moveTo(x2, y2);
      ctx.lineTo(x2 - head * Math.cos(ang - 0.45), y2 - head * Math.sin(ang - 0.45));
      ctx.lineTo(x2 - head * Math.cos(ang + 0.45), y2 - head * Math.sin(ang + 0.45));
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    },
    arcadeBg(ctx, w, h, t, accent, fever) {
      draw.worldBg(ctx, w, h, t, 'factory', { accent: accent || '#38bdf8', fever: Boolean(fever) });
    },
    worldBg(ctx, w, h, t, theme, opts) {
      const o = opts || {};
      const tt = t || 0;
      const fever = Boolean(o.fever);
      const hyper = Boolean(o.hyper);
      const frozen = Boolean(o.frozen);
      const bossEnrage = (o.bossPhase || 0) >= 2;
      const baseAcc = o.accent || '#38bdf8';
      const acc = frozen ? '#7dd3fc' : (hyper ? '#c084fc' : (fever ? '#fbbf24' : (bossEnrage ? '#ff4a2e' : baseAcc)));

      ctx.save();
      const palettes = {
        factory: ['#0d1f3d', '#091326', '#050914'],
        archery: ['#1b1b3a', '#0f172a', '#070b14'],
        alchemy: ['#1b1035', '#10142a', '#070914'],
        radar: ['#08242b', '#071721', '#040c12'],
        synth: ['#261242', '#111632', '#070915'],
        coaster: ['#1f1c3a', '#0f1930', '#060c18'],
        warroom: ['#0c2229', '#0c1626', '#060a12']
      };
      const pal = palettes[theme] || palettes.factory;
      if (hasRadGrad(ctx)) {
        const g = ctx.createRadialGradient(w * 0.5, h * 0.34, Math.min(w, h) * 0.05, w * 0.5, h * 0.5, Math.max(w, h) * 0.85);
        g.addColorStop(0, bossEnrage ? '#3b1114' : (hyper ? '#2b124c' : (fever ? '#2d200a' : (frozen ? '#0a2540' : pal[0]))));
        g.addColorStop(0.55, pal[1]);
        g.addColorStop(1, pal[2]);
        ctx.fillStyle = g;
      } else {
        ctx.fillStyle = pal[1];
      }
      ctx.fillRect(0, 0, w, h);

      // Accent horizon nebula
      if (hasRadGrad(ctx)) {
        const ng = ctx.createRadialGradient(w * 0.22, h * 0.2, 6, w * 0.22, h * 0.2, w * 0.52);
        ng.addColorStop(0, hexToRgba(acc, 0.2));
        ng.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = ng;
        ctx.fillRect(0, 0, w, h);
      }

      // Theme-specific parallax architecture silhouettes
      ctx.save();
      if (theme === 'archery') {
        // Distant mountain ridge + twilight lane arches
        ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
        ctx.beginPath();
        ctx.moveTo(0, h);
        ctx.lineTo(0, h * 0.66);
        ctx.lineTo(w * 0.18, h * 0.48);
        ctx.lineTo(w * 0.36, h * 0.62);
        ctx.lineTo(w * 0.58, h * 0.44);
        ctx.lineTo(w * 0.8, h * 0.58);
        ctx.lineTo(w, h * 0.47);
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = hexToRgba(acc, 0.16);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(w * 0.5, h * 0.92, Math.min(w, h) * 0.62, Math.PI, 0);
        ctx.stroke();
      } else if (theme === 'alchemy') {
        // Arcane vault arches + rotating rune rings
        ctx.strokeStyle = hexToRgba(acc, 0.14);
        ctx.lineWidth = 1.5;
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.arc(w * (0.2 + i * 0.3), h * 0.86, Math.min(w, h) * 0.26, Math.PI, 0);
          ctx.stroke();
        }
        ctx.save();
        ctx.translate(w * 0.5, h * 0.46);
        ctx.rotate(tt * 0.12);
        ctx.setLineDash([12, 10]);
        ctx.strokeStyle = hexToRgba(acc, 0.16);
        ctx.beginPath();
        ctx.arc(0, 0, Math.min(w, h) * 0.36, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (theme === 'radar') {
        // Concentric sonar rings + slow ambient sweep
        const rx = w * 0.5;
        const ry = h * 0.52;
        ctx.strokeStyle = hexToRgba(acc, 0.13);
        ctx.lineWidth = 1.2;
        for (let i = 1; i <= 4; i++) {
          ctx.beginPath();
          ctx.arc(rx, ry, Math.min(w, h) * 0.14 * i, 0, Math.PI * 2);
          ctx.stroke();
        }
        const ang = tt * 0.65;
        const rr = Math.max(w, h) * 0.52;
        ctx.fillStyle = hexToRgba(acc, 0.06);
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.arc(rx, ry, rr, ang - 0.38, ang);
        ctx.closePath();
        ctx.fill();
      } else if (theme === 'synth') {
        // Dual harmonic aurora ribbon + subtle spectrum bars
        ctx.strokeStyle = hexToRgba(acc, 0.22);
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 14) {
          const y = h * 0.32 + Math.sin(x * 0.014 + tt * 1.4) * 22 + Math.cos(x * 0.008 - tt) * 10;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.fillStyle = hexToRgba(acc, 0.08);
        const bars = 20;
        const bw = w / bars;
        for (let i = 0; i < bars; i++) {
          const bh = 14 + (0.5 + 0.5 * Math.sin(tt * 2.8 + i * 0.7)) * h * 0.16;
          ctx.fillRect(i * bw + 3, h - bh, bw - 6, bh);
        }
      } else if (theme === 'coaster') {
        // Sweeping steel rail silhouette + truss uprights
        ctx.strokeStyle = hexToRgba(acc, 0.15);
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 18) {
          const y = h * 0.64 - Math.sin(x * 0.011 + 0.6) * h * 0.14 - Math.cos(x * 0.005) * h * 0.06;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.strokeStyle = 'rgba(148,163,184,0.08)';
        ctx.lineWidth = 1;
        for (let x = 24; x < w; x += 48) {
          const y = h * 0.64 - Math.sin(x * 0.011 + 0.6) * h * 0.14 - Math.cos(x * 0.005) * h * 0.06;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x, h);
          ctx.stroke();
        }
      } else if (theme === 'warroom') {
        // Tactical orbital arcs & faint hex grid ticks
        ctx.strokeStyle = hexToRgba(acc, 0.13);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(w * 0.5, h * 1.08, Math.max(w, h) * 0.62, Math.PI, 0);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(w * 0.5, h * 1.08, Math.max(w, h) * 0.44, Math.PI, 0);
        ctx.stroke();
        // Corner tactical brackets
        const m = 12;
        const bl = 18;
        ctx.strokeStyle = hexToRgba(acc, 0.35);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(m, m + bl); ctx.lineTo(m, m); ctx.lineTo(m + bl, m);
        ctx.moveTo(w - m - bl, m); ctx.lineTo(w - m, m); ctx.lineTo(w - m, m + bl);
        ctx.moveTo(m, h - m - bl); ctx.lineTo(m, h - m); ctx.lineTo(m + bl, h - m);
        ctx.moveTo(w - m - bl, h - m); ctx.lineTo(w - m, h - m); ctx.lineTo(w - m, h - m - bl);
        ctx.stroke();
      } else {
        // factory: subtle perspective floor lines + scrolling conveyor ticks
        ctx.strokeStyle = hexToRgba(acc, 0.12);
        ctx.lineWidth = 1;
        const off = (tt * (fever || hyper ? 34 : 12)) % 40;
        for (let x = -40 + off; x < w + 40; x += 40) {
          ctx.beginPath();
          ctx.moveTo(x, h * 0.72);
          ctx.lineTo(x + (x - w * 0.5) * 0.6, h);
          ctx.stroke();
        }
        ctx.strokeStyle = hexToRgba(acc, 0.14);
        ctx.beginPath();
        ctx.moveTo(0, h * 0.72);
        ctx.lineTo(w, h * 0.72);
        ctx.stroke();
      }
      ctx.restore();

      // Subtle drifting studio grid
      const step = 40;
      const gx = ((tt * (hyper ? 26 : (fever ? 18 : 7))) % step);
      ctx.strokeStyle = fever ? 'rgba(251, 191, 36, 0.08)' : (frozen ? 'rgba(125, 211, 252, 0.1)' : 'rgba(148, 163, 184, 0.06)');
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = -step + gx; x < w + step; x += step) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
      }
      for (let y = 0; y < h; y += step) {
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
      }
      ctx.stroke();

      // Ambient drifting motes (deterministic, zero allocation)
      for (let i = 0; i < 18; i++) {
        const px = ((i * 93.7 + tt * (frozen ? 2 : (7 + (i % 4) * 3.5))) % (w + 20)) - 10;
        const py = ((i * 59.3 + Math.sin(tt * 0.9 + i) * 14) % Math.max(40, h - 20)) + 10;
        const r = frozen ? (1.8 + (i % 3) * 0.8) : (1.1 + (i % 3) * 0.65);
        const a = 0.16 + 0.24 * (0.5 + 0.5 * Math.sin(tt * 2.0 + i * 1.4));
        ctx.globalAlpha = a;
        ctx.fillStyle = frozen ? '#e0f2fe' : (fever ? '#fde68a' : (hyper ? '#f0abfc' : (i % 2 === 0 ? acc : '#94a3b8')));
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // State frame aura (frozen / hyper / fever / boss enrage)
      if (frozen || hyper || fever || bossEnrage) {
        const pulse = 0.36 + 0.3 * Math.sin(tt * (bossEnrage ? 9 : 6));
        ctx.strokeStyle = hexToRgba(frozen ? '#7dd3fc' : (hyper ? '#c084fc' : (bossEnrage ? '#ff4a2e' : '#fbbf24')), pulse);
        ctx.lineWidth = 5;
        ctx.strokeRect(2.5, 2.5, w - 5, h - 5);
      }
      ctx.restore();
    },
    targetNode(ctx, x, y, r, opts) {
      const o = opts || {};
      const rr = Math.max(18, r || 26);
      const col = o.color || '#38bdf8';
      const hovered = Boolean(o.hovered);
      const eliminated = Boolean(o.eliminated);
      const state = o.state || 'idle';
      const tt = o.t || 0;
      const scale = eliminated ? 0.9 : (hovered ? 1.1 : 1) + (o.pulse || 0) * 0.08;
      const activeCol = state === 'correct' ? '#34d399' : (state === 'wrong' ? '#f87171' : (eliminated ? '#64748b' : col));

      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      if (eliminated) ctx.globalAlpha = 0.32;

      // Hover rotating lock-on reticle
      if (hovered && !eliminated) {
        ctx.save();
        ctx.rotate(tt * 2.1);
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.arc(0, 0, rr * 1.38, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Soft ambient halo
      if (!eliminated && hasRadGrad(ctx)) {
        const hg = ctx.createRadialGradient(0, 0, rr * 0.2, 0, 0, rr * 1.6);
        hg.addColorStop(0, hexToRgba(activeCol, hovered ? 0.42 : 0.22));
        hg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.arc(0, 0, rr * 1.6, 0, Math.PI * 2);
        ctx.fill();
      }

      traceNodeShape(ctx, o.shape || 'pod', 0, 0, rr);
      ctx.fillStyle = eliminated ? 'rgba(30,41,59,0.72)' : (state === 'correct' ? 'rgba(6,78,59,0.88)' : (state === 'wrong' ? 'rgba(127,29,29,0.88)' : 'rgba(15,23,42,0.86)'));
      ctx.fill();
      ctx.lineWidth = hovered ? 3 : 2;
      ctx.strokeStyle = hovered ? '#fde047' : activeCol;
      ctx.stroke();

      // Key badge letter (A/B/C/D)
      if (o.keyLetter) {
        ctx.fillStyle = eliminated ? '#475569' : activeCol;
        ctx.beginPath();
        ctx.arc(-rr * 0.72, -rr * 0.42, 9.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#07101f';
        ctx.font = '800 10px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(o.keyLetter), -rr * 0.72, -rr * 0.42 + 0.5);
      }

      // Clean math label inside node
      if (o.label !== undefined && o.label !== '') {
        const txt = stripTexForCanvas(o.label);
        const shown = txt.length > 14 ? txt.slice(0, 13) + '…' : txt;
        ctx.fillStyle = eliminated ? '#94a3b8' : '#f8fafc';
        ctx.font = '800 11.5px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(shown, 0, 2);
      }

      // Eliminated cross slash
      if (eliminated) {
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-rr * 0.7, -rr * 0.5);
        ctx.lineTo(rr * 0.7, rr * 0.5);
        ctx.moveTo(rr * 0.7, -rr * 0.5);
        ctx.lineTo(-rr * 0.7, rr * 0.5);
        ctx.stroke();
      }
      ctx.restore();
    },
    projectile(ctx, proj) {
      if (!proj) return;
      const p = Math.max(0, Math.min(1, proj.p || 0));
      const x1 = proj.x1 || 0;
      const y1 = proj.y1 || 0;
      const x2 = proj.x2 || 0;
      const y2 = proj.y2 || 0;
      const cx = proj.cx !== undefined ? proj.cx : (x1 + x2) * 0.5;
      const cy = proj.cy !== undefined ? proj.cy : Math.min(y1, y2) - 65;
      const col = proj.color || '#38bdf8';

      const pt = (u) => {
        const inv = 1 - u;
        return {
          x: inv * inv * x1 + 2 * inv * u * cx + u * u * x2,
          y: inv * inv * y1 + 2 * inv * u * cy + u * u * y2
        };
      };

      const startU = Math.max(0, p - 0.34);
      const head = pt(p);
      const prev = pt(Math.max(0, p - 0.04));

      ctx.save();
      ctx.lineCap = 'round';
      // Glowing curved trail
      ctx.strokeStyle = hexToRgba(col, 0.34);
      ctx.lineWidth = 10;
      ctx.beginPath();
      for (let i = 0; i <= 10; i++) {
        const u = startU + (p - startU) * (i / 10);
        const q = pt(u);
        if (i === 0) ctx.moveTo(q.x, q.y);
        else ctx.lineTo(q.x, q.y);
      }
      ctx.stroke();

      ctx.strokeStyle = col;
      ctx.lineWidth = 4;
      ctx.beginPath();
      for (let i = 0; i <= 10; i++) {
        const u = startU + (p - startU) * (i / 10);
        const q = pt(u);
        if (i === 0) ctx.moveTo(q.x, q.y);
        else ctx.lineTo(q.x, q.y);
      }
      ctx.stroke();

      // Core tip
      const ang = Math.atan2(head.y - prev.y, head.x - prev.x);
      ctx.translate(head.x, head.y);
      ctx.rotate(ang);
      if (proj.style === 'arrow' || proj.style === 'bolt') {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(12, 0);
        ctx.lineTo(-8, -6);
        ctx.lineTo(-4, 0);
        ctx.lineTo(-8, 6);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = col;
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
      ctx.restore();
    },
    telegraphZone(ctx, x, y, w, h, chargeFrac, color) {
      const f = Math.max(0, Math.min(1, chargeFrac || 0));
      if (f <= 0.01) return;
      const col = color || '#ff4a2e';
      ctx.save();
      draw.roundRect(ctx, x, y, w, h, 14);
      ctx.fillStyle = hexToRgba(col, 0.08 + f * 0.22);
      ctx.fill();
      ctx.strokeStyle = hexToRgba(col, 0.4 + f * 0.6);
      ctx.lineWidth = 2 + f * 2;
      ctx.setLineDash([8, 6]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Expanding inner charge bar/fill
      const iw = Math.max(4, (w - 8) * f);
      const ih = Math.max(4, (h - 8) * f);
      draw.roundRect(ctx, x + (w - iw) * 0.5, y + (h - ih) * 0.5, iw, ih, 10);
      ctx.fillStyle = hexToRgba(col, 0.16 + f * 0.26);
      ctx.fill();

      // Warning diamond glyph near top-right corner
      if (f > 0.25) {
        ctx.fillStyle = '#fef2f2';
        ctx.font = '800 12px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('⚠ ' + Math.round(f * 100) + '%', x + w * 0.5, y + 16);
      }
      ctx.restore();
    },
    bossEntity(ctx, x, y, r, opts) {
      const o = opts || {};
      const rr = Math.max(22, r || 36);
      const hp = Math.max(0, Math.min(1, o.hpFrac !== undefined ? o.hpFrac : 1));
      const enrage = (o.phase || 1) >= 2 || hp < 0.4;
      const hitFlash = Math.max(0, Math.min(1, o.hitFlash || 0));
      const charge = Math.max(0, Math.min(1, o.chargeFrac || 0));
      const tt = o.t || 0;
      const col = hitFlash > 0.15 ? '#ffffff' : (enrage ? '#ff4a2e' : (o.accent || '#f59e0b'));

      ctx.save();
      ctx.translate(x, y);

      // Outer wind-up warning ring
      if (charge > 0.02) {
        ctx.strokeStyle = hexToRgba('#ff4a2e', 0.35 + charge * 0.65);
        ctx.lineWidth = 3 + charge * 3;
        ctx.beginPath();
        ctx.arc(0, 0, rr * (1.28 + (1 - charge) * 0.45), 0, Math.PI * 2);
        ctx.stroke();
      }

      // Rotating segmented armor ring
      ctx.save();
      ctx.rotate(tt * (enrage ? 1.8 : 0.75));
      for (let i = 0; i < 6; i++) {
        const a0 = (Math.PI / 3) * i + 0.12;
        const a1 = a0 + 0.78;
        ctx.strokeStyle = hexToRgba(col, 0.78);
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, rr * 1.24, a0, a1);
        ctx.stroke();
      }
      ctx.restore();

      // Core aura
      if (hasRadGrad(ctx)) {
        const g = ctx.createRadialGradient(0, 0, rr * 0.12, 0, 0, rr * 1.45);
        g.addColorStop(0, hexToRgba(col, 0.6));
        g.addColorStop(0.55, hexToRgba(col, 0.18));
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, rr * 1.45, 0, Math.PI * 2);
        ctx.fill();
      }

      // Octagon citadel body
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI / 4) * i - Math.PI / 8;
        const px = Math.cos(a) * rr;
        const py = Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = hitFlash > 0.2 ? '#fef2f2' : (enrage ? '#450a0a' : '#1e1b4b');
      ctx.fill();
      ctx.strokeStyle = col;
      ctx.lineWidth = 3;
      ctx.stroke();

      // Radial HP arc
      ctx.strokeStyle = enrage ? '#f87171' : '#fbbf24';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, rr * 0.78, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * hp);
      ctx.stroke();

      // Boss crown/eye core
      ctx.fillStyle = hitFlash > 0.2 ? '#dc2626' : '#fde047';
      ctx.beginPath();
      ctx.moveTo(-rr * 0.34, rr * 0.12);
      ctx.lineTo(-rr * 0.24, -rr * 0.22);
      ctx.lineTo(0, -rr * 0.04);
      ctx.lineTo(rr * 0.24, -rr * 0.22);
      ctx.lineTo(rr * 0.34, rr * 0.12);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    },
    gaugeArc(ctx, cx, cy, r, frac, color, label, valText) {
      const f = Math.max(0, Math.min(1, frac || 0));
      const rr = Math.max(16, r || 34);
      const start = Math.PI * 0.75;
      const sweep = Math.PI * 1.5;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(148,163,184,0.22)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(cx, cy, rr, start, start + sweep);
      ctx.stroke();

      if (f > 0.01) {
        ctx.strokeStyle = color || '#38bdf8';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(cx, cy, rr, start, start + sweep * f);
        ctx.stroke();
        const tipA = start + sweep * f;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(cx + Math.cos(tipA) * rr, cy + Math.sin(tipA) * rr, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      if (valText !== undefined && valText !== '') {
        ctx.fillStyle = '#f8fafc';
        ctx.font = '800 ' + Math.max(11, Math.round(rr * 0.38)) + 'px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(stripTexForCanvas(valText), cx, cy - 2);
      }
      if (label) {
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '700 10px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(stripTexForCanvas(label), cx, cy + rr * 0.56);
      }
      ctx.restore();
    },
    neonLine(ctx, drawPathFn, color, width, glow) {
      const lw = width || 2.8;
      const gAlpha = glow !== undefined ? glow : 0.28;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.globalAlpha = gAlpha;
      ctx.strokeStyle = color;
      ctx.lineWidth = lw * 3.1;
      ctx.beginPath();
      drawPathFn(ctx);
      ctx.stroke();
      ctx.globalAlpha = Math.min(1, gAlpha * 1.9);
      ctx.lineWidth = lw * 1.75;
      ctx.beginPath();
      drawPathFn(ctx);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1, lw * 0.45);
      ctx.beginPath();
      drawPathFn(ctx);
      ctx.stroke();
      ctx.strokeStyle = color;
      ctx.lineWidth = lw;
      ctx.beginPath();
      drawPathFn(ctx);
      ctx.stroke();
      ctx.restore();
    },
    glowOrb(ctx, x, y, r, color, label, textColor) {
      ctx.save();
      const rad = hasRadGrad(ctx);
      if (rad) {
        const g = ctx.createRadialGradient(x, y, r * 0.15, x, y, r * 1.9);
        g.addColorStop(0, hexToRgba(color, 0.8));
        g.addColorStop(0.5, hexToRgba(color, 0.22));
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
      } else {
        ctx.globalAlpha = 0.25;
        ctx.fillStyle = color;
      }
      ctx.beginPath();
      ctx.arc(x, y, r * 1.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      if (rad) {
        const b = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
        b.addColorStop(0, '#ffffff');
        b.addColorStop(0.28, color);
        b.addColorStop(1, '#0b1220');
        ctx.fillStyle = b;
      } else {
        ctx.fillStyle = color;
      }
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.stroke();
      if (label !== undefined && label !== '') {
        ctx.fillStyle = textColor || '#ffffff';
        ctx.font = '800 ' + Math.max(11, Math.round(r * 0.62)) + 'px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(stripTexForCanvas(label), x, y + 0.5);
      }
      ctx.restore();
    },
    energyBeam(ctx, x1, y1, x2, y2, color, t, progress) {
      const tt = t || 0;
      const prog = progress !== undefined ? Math.max(0, Math.min(1, progress)) : 1;
      const ex = x1 + (x2 - x1) * prog;
      const ey = y1 + (y2 - y1) * prog;
      draw.neonLine(ctx, (c) => {
        c.moveTo(x1, y1);
        c.lineTo(ex, ey);
      }, color, 2.2, 0.25);
      ctx.save();
      for (let i = 0; i < 3; i++) {
        const u = ((tt * 0.75 + i / 3) % 1) * prog;
        const bx = x1 + (x2 - x1) * u;
        const by = y1 + (y2 - y1) * u;
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.arc(bx, by, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },
    star(ctx, x, y, r, color, rot) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot || 0);
      ctx.fillStyle = color;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const rad = i % 2 === 0 ? r : r * 0.4;
        const a = (i * Math.PI) / 4;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    },
    hudTag(ctx, text, x, y, accent) {
      ctx.save();
      ctx.font = '800 11px "Plus Jakarta Sans", system-ui, sans-serif';
      const clean = stripTexForCanvas(text);
      const tw = ctx.measureText(clean).width;
      const pw = tw + 20;
      const ph = 24;
      draw.roundRect(ctx, x, y, pw, ph, 12);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
      ctx.fill();
      ctx.strokeStyle = accent || 'rgba(148,163,184,0.45)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(clean, x + 10, y + ph / 2 + 0.5);
      ctx.restore();
    },
    bossBar(ctx, w, hpFrac, hitFlash, lang, segments) {
      const f = Math.max(0, Math.min(1, hpFrac));
      const bw = Math.min(280, w * 0.5);
      const bh = 12;
      const bx = (w - bw) / 2;
      const by = 12;
      const enrage = f < 0.4 && f > 0;
      ctx.save();
      draw.roundRect(ctx, bx - 8, by - 4, bw + 16, bh + 22, 12);
      ctx.fillStyle = hitFlash > 0.1 ? 'rgba(239,68,68,0.45)' : 'rgba(15,23,42,0.86)';
      ctx.fill();
      ctx.strokeStyle = hitFlash > 0.1 ? '#fca5a5' : (enrage ? '#ff4a2e' : '#f59e0b');
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = enrage ? '#fecaca' : '#fef3c7';
      ctx.font = '800 10px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textAlign = 'center';
      const titleTxt = enrage
        ? (lang === 'en' ? '🔥 ENRAGED BOSS · ' : '🔥 BOS MURKA · ')
        : (lang === 'en' ? '👑 BOSS CITADEL · ' : '👑 KUBU BOS · ');
      ctx.fillText(titleTxt + Math.round(f * 100) + '%', w / 2, by + 23);
      draw.roundRect(ctx, bx, by, bw, bh, 6);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fill();
      if (f > 0) {
        draw.roundRect(ctx, bx, by, Math.max(8, bw * f), bh, 6);
        if (hasLinGrad(ctx)) {
          const hg = ctx.createLinearGradient(bx, 0, bx + bw, 0);
          hg.addColorStop(0, '#ef4444');
          hg.addColorStop(0.5, '#f59e0b');
          hg.addColorStop(1, '#fde047');
          ctx.fillStyle = hg;
        } else {
          ctx.fillStyle = enrage ? '#ef4444' : '#f59e0b';
        }
        ctx.fill();
      }
      // Segmented phase ticks
      const segs = Math.max(2, Math.min(8, segments || 5));
      ctx.strokeStyle = 'rgba(15,23,42,0.68)';
      ctx.lineWidth = 1.5;
      for (let i = 1; i < segs; i++) {
        const sx = bx + (bw * i) / segs;
        ctx.beginPath();
        ctx.moveTo(sx, by);
        ctx.lineTo(sx, by + bh);
        ctx.stroke();
      }
      ctx.restore();
    }
  };

  // =========================================================================
  // Particle Pool (Pre-allocated MAX_PARTICLES = 80, zero GC churn)
  // =========================================================================
  const particlePool = [];
  for (let i = 0; i < MAX_PARTICLES; i++) {
    particlePool.push({
      active: false, x: 0, y: 0, vx: 0, vy: 0,
      life: 0, maxLife: 1, size: 4, color: '#38bdf8',
      star: false, rot: 0, vrot: 0
    });
  }

  function resetParticles() {
    for (let i = 0; i < particlePool.length; i++) particlePool[i].active = false;
  }

  function spawnParticles(x, y, colors, count, withStars) {
    if (prefersReducedMotion()) return;
    const pal = Array.isArray(colors) && colors.length ? colors : ['#38bdf8', '#fde047', '#ffffff'];
    let spawned = 0;
    const want = Math.min(count || 26, MAX_PARTICLES);
    for (let i = 0; i < particlePool.length && spawned < want; i++) {
      const p = particlePool[i];
      if (p.active) continue;
      const ang = (Math.PI * 2 * spawned) / Math.max(1, want) + Math.random() * 0.5;
      const spd = 85 + Math.random() * 210;
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(ang) * spd;
      p.vy = Math.sin(ang) * spd - 50;
      p.life = 0.55 + Math.random() * 0.45;
      p.maxLife = 1.0;
      p.size = 3.2 + Math.random() * 4.4;
      p.color = pal[spawned % pal.length];
      p.star = Boolean(withStars && spawned % 2 === 0);
      p.rot = Math.random() * Math.PI * 2;
      p.vrot = (Math.random() - 0.5) * 9;
      spawned++;
    }
  }

  // =========================================================================
  // Runtime State
  // =========================================================================
  const runtime = {
    view: 'hub', // 'hub' | 'map' | 'stage' | 'summary'
    formFilter: 'all',
    selectedGameId: null,
    selectedMode: 'easy',
    selectedLevel: 1,
    tuitionReturn: null,
    dailyMode: false,
    dailyDateKey: '',
    dailyRounds: [],
    sessionSalt: 0,
    qIndex: 0,
    totalRounds: 4,
    hearts: 4,
    maxHearts: 4,
    score: 0,
    combo: 0,
    maxCombo: 0,
    correctCount: 0,
    wrongCount: 0,
    answered: false,
    launching: false,
    launchingIdx: -1,
    lastChosenIdx: -1,
    lastResult: null,
    showHint: false,
    bracketHint: '',
    timeLeft: 0,
    currentRound: null,
    sliderValue: 0,
    lastMissedCode: null,
    summary: null,
    // Tactical gadgets
    used5050: false,
    usedFreeze: false,
    usedShield: false,
    shieldArmed: false,
    eliminatedChoices: [],
    freezeTimer: 0,
    // Boss & Wave state
    goldenRoundIdx: -1,
    bossHp: 1,
    bossHitFlash: 0,
    bossCharge: 0,
    bossPhase: 1,
    fever: false,
    hyper: false,
    feverGauge: 0,
    autoAdvance: false,
    // Fixed-timestep physics & VFX
    container: null,
    canvas: null,
    ctx: null,
    rafId: null,
    timerId: null,
    timeouts: [],
    lastTime: 0,
    accDt: 0,
    elapsed: 0,
    visualElapsed: 0,
    trauma: 0,
    zoomPunch: 0,
    hitstop: 0,
    actionPhase: 0,
    actionActive: false,
    flashColor: '',
    flashAlpha: 0,
    projectile: null,
    pendingSubmission: null,
    canvasTargets: [],
    hoveredTarget: -1,
    shockwaves: [],
    popups: [],
    pointerCleanup: null,
    helpersRef: null,
    stateRef: null
  };

  function ensureGamesState(state) {
    if (!state || typeof state !== 'object') {
      return { unlockedAll: false, progress: {}, muted: false, bgmOn: false, trail: 'cobalt', dailyDone: {}, dailyStreak: 0, bestScores: {} };
    }
    if (!state.games || typeof state.games !== 'object') {
      state.games = { unlockedAll: false, progress: {}, muted: false, bgmOn: false, trail: 'cobalt', dailyDone: {}, dailyStreak: 0, bestScores: {} };
    }
    const g = state.games;
    if (!g.progress || typeof g.progress !== 'object') g.progress = {};
    if (typeof g.muted !== 'boolean') g.muted = false;
    if (typeof g.bgmOn !== 'boolean') g.bgmOn = false;
    if (!TRAILS.some((t) => t.id === g.trail)) g.trail = 'cobalt';
    if (!g.dailyDone || typeof g.dailyDone !== 'object') g.dailyDone = {};
    if (typeof g.dailyStreak !== 'number' || !Number.isFinite(g.dailyStreak)) g.dailyStreak = 0;
    if (!g.bestScores || typeof g.bestScores !== 'object') g.bestScores = {};
    return g;
  }

  function syncAudioPrefsFromState(state) {
    const g = ensureGamesState(state);
    const storedMute = safeStorageGet(PREF_MUTE_KEY);
    const storedBgm = safeStorageGet(PREF_BGM_KEY);
    const storedTrail = safeStorageGet(PREF_TRAIL_KEY);
    if (storedMute === '1') synth.muted = true;
    else if (storedMute === '0') synth.muted = false;
    else synth.muted = Boolean(g.muted);

    if (storedBgm === '1') synth.bgmOn = true;
    else if (storedBgm === '0') synth.bgmOn = false;
    else synth.bgmOn = Boolean(g.bgmOn);

    if (storedTrail && TRAILS.some((t) => t.id === storedTrail)) {
      g.trail = storedTrail;
    }
  }

  function getActiveTrail(state) {
    const g = ensureGamesState(state);
    const stats = games.getOverallStats(state);
    const want = TRAILS.find((t) => t.id === g.trail) || TRAILS[0];
    return stats.earnedStars >= want.stars ? want : TRAILS[0];
  }

  function getStars(state, gameId, levelNum, mode) {
    const gState = ensureGamesState(state);
    const val = gState.progress[gameId]?.[levelNum]?.[mode];
    return typeof val === 'number' ? Math.max(0, Math.min(3, Math.floor(val))) : 0;
  }

  function setBestStars(state, gameId, levelNum, mode, stars) {
    const gState = ensureGamesState(state);
    if (!gState.progress[gameId]) gState.progress[gameId] = {};
    if (!gState.progress[gameId][levelNum]) gState.progress[gameId][levelNum] = { easy: 0, medium: 0, hard: 0 };
    const prev = gState.progress[gameId][levelNum][mode] || 0;
    const next = Math.max(prev, Math.max(0, Math.min(3, Math.floor(stars))));
    gState.progress[gameId][levelNum][mode] = next;
    return next;
  }

  function isLevelUnlocked(state, gameId, levelNum) {
    if (levelNum <= 1) return true;
    const gState = ensureGamesState(state);
    if (gState.unlockedAll) return true;
    const prev = levelNum - 1;
    return getStars(state, gameId, prev, 'easy') > 0 ||
      getStars(state, gameId, prev, 'medium') > 0 ||
      getStars(state, gameId, prev, 'hard') > 0;
  }

  function getGameById(gameId) {
    return games.registry.find((g) => g.id === gameId) || null;
  }

  function getGameTheme(game) {
    if (!game) return 'factory';
    return game.theme || DEFAULT_THEMES[game.id] || 'factory';
  }

  function getGameAccent(game) {
    if (!game) return '#38bdf8';
    return game.accent || game.color || '#38bdf8';
  }

  function getGameSvg(game) {
    if (!game) return DEFAULT_SVGS['func-factory'];
    return game.svgIcon || DEFAULT_SVGS[game.id] || DEFAULT_SVGS['func-factory'];
  }

  function getGameZones(game) {
    if (game && Array.isArray(game.zones) && game.zones.length === 4) return game.zones;
    return DEFAULT_ZONES;
  }

  function getActiveGame() {
    if (runtime.dailyMode && runtime.dailyRounds[runtime.qIndex]) {
      return getGameById(runtime.dailyRounds[runtime.qIndex].gameId);
    }
    return getGameById(runtime.selectedGameId);
  }

  function getWaveInfo() {
    const isBossLevel = !runtime.dailyMode && runtime.selectedLevel === LEVELS_PER_GAME;
    if (isBossLevel) return { phase: 'boss', golden: false };
    if (runtime.qIndex === 0) return { phase: 'warmup', golden: false };
    if (runtime.qIndex === runtime.totalRounds - 1) return { phase: 'gatekeeper', golden: false };
    return { phase: 'escalation', golden: runtime.qIndex === runtime.goldenRoundIdx };
  }

  function getRankFromStars(stars, lang) {
    if (stars >= 400) return { bm: 'Master SPM', en: 'SPM Master', icon: '👑' };
    if (stars >= 180) return { bm: 'Arkitek AddMath', en: 'AddMath Architect', icon: '💠' };
    if (stars >= 60) return { bm: 'Jurutera Konsep', en: 'Concept Engineer', icon: '⚙️' };
    return { bm: 'Perintis Arena', en: 'Arena Pioneer', icon: '🚀' };
  }

  function clearTimers() {
    if (runtime.rafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(runtime.rafId);
    }
    runtime.rafId = null;
    if (runtime.timerId !== null) clearInterval(runtime.timerId);
    runtime.timerId = null;
    synth.stopBgm();
    for (let i = 0; i < runtime.timeouts.length; i++) clearTimeout(runtime.timeouts[i]);
    runtime.timeouts = [];
  }

  function scheduleTimeout(fn, ms) {
    const id = setTimeout(() => {
      runtime.timeouts = runtime.timeouts.filter((t) => t !== id);
      fn();
    }, ms);
    runtime.timeouts.push(id);
    return id;
  }

  function unmount() {
    clearTimers();
    if (typeof runtime.pointerCleanup === 'function') {
      try { runtime.pointerCleanup(); } catch (e) {}
      runtime.pointerCleanup = null;
    }
    runtime.canvas = null;
    runtime.ctx = null;
    resetParticles();
    runtime.shockwaves = [];
    runtime.popups = [];
    runtime.projectile = null;
    runtime.pendingSubmission = null;
    runtime.launching = false;
    runtime.launchingIdx = -1;
    runtime.trauma = 0;
    runtime.zoomPunch = 0;
    runtime.hitstop = 0;
    runtime.actionActive = false;
    runtime.actionPhase = 0;
    runtime.flashAlpha = 0;
    runtime.hoveredTarget = -1;
  }

  function spawnShockwave(x, y, color, maxR) {
    if (prefersReducedMotion()) return;
    if (runtime.shockwaves.length >= MAX_SHOCKWAVES) runtime.shockwaves.shift();
    runtime.shockwaves.push({
      x, y, r: 8, maxR: maxR || 125, color: color || '#34d399', life: 0.56, maxLife: 0.56
    });
  }

  function spawnPopup(x, y, text, color) {
    if (prefersReducedMotion()) return;
    if (runtime.popups.length >= MAX_POPUPS) runtime.popups.shift();
    runtime.popups.push({
      x, y, text: String(text || ''), color: color || '#fde68a', life: 1.2, maxLife: 1.2, vy: -52
    });
  }

  function addTrauma(amount) {
    if (prefersReducedMotion()) return;
    runtime.trauma = Math.max(0, Math.min(1, runtime.trauma + amount));
  }

  function sizeCanvas(canvas) {
    if (!canvas || typeof canvas.getBoundingClientRect !== 'function') return { w: 640, h: 360, dpr: 1 };
    const rect = canvas.getBoundingClientRect();
    const cssW = Math.max(260, Math.round(rect.width || 640));
    const cssH = Math.max(210, Math.round(rect.height || 380));
    const dpr = Math.min((typeof window !== 'undefined' && window.devicePixelRatio) ? window.devicePixelRatio : 1, 1.5);
    const targetW = Math.round(cssW * dpr);
    const targetH = Math.round(cssH * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    return { w: cssW, h: cssH, dpr };
  }

  function defaultLayoutTargets(w, h) {
    const r = Math.min(30, Math.max(22, w * 0.044));
    const baseY = h - r - 18;
    const positions = [0.15, 0.38, 0.62, 0.85];
    return positions.map((fx, i) => ({
      x: w * fx,
      y: baseY - (i === 0 || i === 3 ? 12 : 0),
      r
    }));
  }

  function getTargetsForScene(game, w, h, sceneState) {
    if (!runtime.currentRound || runtime.currentRound.inputType !== 'choice') return [];
    const optsLen = (runtime.currentRound.options || []).length;
    if (game && typeof game.layoutTargets === 'function') {
      try {
        const res = game.layoutTargets(w, h, sceneState);
        if (Array.isArray(res) && res.length >= optsLen) return res;
      } catch (e) {}
    }
    return defaultLayoutTargets(w, h).slice(0, optsLen);
  }

  function getLaunchOrigin(game, w, h, sceneState) {
    if (game && typeof game.launchOrigin === 'function') {
      try {
        const o = game.launchOrigin(w, h, sceneState);
        if (o && Number.isFinite(o.x) && Number.isFinite(o.y)) return o;
      } catch (e) {}
    }
    return { x: w * 0.5, y: h - 18 };
  }

  function stepPhysics(dt) {
    if (runtime.hitstop > 0) {
      runtime.hitstop = Math.max(0, runtime.hitstop - dt);
      return;
    }

    const slowScale = runtime.freezeTimer > 0 ? 0.25 : 1;
    runtime.elapsed += dt;
    runtime.visualElapsed += dt * slowScale;

    if (runtime.freezeTimer > 0) {
      runtime.freezeTimer = Math.max(0, runtime.freezeTimer - dt);
      if (runtime.freezeTimer <= 0) {
        const shell = typeof document !== 'undefined' ? document.querySelector('.gm-arena-shell') : null;
        if (shell && shell.classList) shell.classList.remove('frozen-on');
      }
    }

    if (runtime.trauma > 0) {
      runtime.trauma = Math.max(0, runtime.trauma - dt * 1.9);
    }
    if (runtime.zoomPunch > 0) {
      runtime.zoomPunch = Math.max(0, runtime.zoomPunch - dt * 0.35);
    }
    if (runtime.actionActive) {
      runtime.actionPhase = Math.min(1, runtime.actionPhase + dt / ACTION_DURATION);
      if (runtime.actionPhase >= 1) runtime.actionActive = false;
    }
    if (runtime.bossHitFlash > 0) {
      runtime.bossHitFlash = Math.max(0, runtime.bossHitFlash - dt * 2.6);
    }

    // Boss Citadel wind-up telegraph on Level 11 Medium / Hard
    if (!runtime.dailyMode && runtime.selectedLevel === LEVELS_PER_GAME && runtime.selectedMode !== 'easy' && !runtime.answered && !runtime.launching) {
      const rate = runtime.bossPhase >= 2 ? 0.14 : 0.085;
      runtime.bossCharge = Math.min(1, runtime.bossCharge + dt * rate * slowScale);
      if (runtime.bossCharge >= 1) {
        runtime.bossCharge = 0;
        addTrauma(0.45);
        runtime.flashColor = '#ff4a2e';
        runtime.flashAlpha = 0.2;
        if (runtime.selectedMode === 'hard') {
          runtime.combo = 0;
          runtime.fever = false;
          runtime.hyper = false;
          runtime.feverGauge = 0;
        }
        const sz = runtime.canvas ? sizeCanvas(runtime.canvas) : { w: 640, h: 360 };
        spawnPopup(sz.w * 0.5, sz.h * 0.24, runtime.helpersRef?.lang === 'en' ? '⚠ BOSS SURGE!' : '⚠ LONJAKAN BOS!', '#fca5a5');
        synth.play('wrong', 0, 0);
      }
    }

    // Active projectile flight (0.22s quadratic Bézier)
    if (runtime.projectile) {
      runtime.projectile.p += dt / PROJ_DURATION;
      if (runtime.projectile.p >= 1) {
        const doneSub = runtime.pendingSubmission;
        const doneIdx = runtime.launchingIdx;
        const hitX = runtime.projectile.x2;
        const hitY = runtime.projectile.y2;
        runtime.projectile = null;
        runtime.pendingSubmission = null;
        runtime.launching = false;
        runtime.launchingIdx = -1;
        runtime.lastChosenIdx = doneIdx;
        if (doneSub) {
          resolveAnswerSubmission(doneSub.value, doneSub.timedOut, hitX, hitY, doneSub.pan);
        }
      }
    }

    // Shockwaves
    for (let i = runtime.shockwaves.length - 1; i >= 0; i--) {
      const sw = runtime.shockwaves[i];
      sw.life -= dt;
      if (sw.life <= 0) {
        runtime.shockwaves.splice(i, 1);
        continue;
      }
      const prog = 1 - sw.life / sw.maxLife;
      sw.r = 10 + prog * sw.maxR;
    }

    // Pooled particles
    for (let i = 0; i < particlePool.length; i++) {
      const p = particlePool[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.vx *= Math.pow(0.28, dt);
      p.vy += 260 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;
    }

    // Floating popups
    for (let i = runtime.popups.length - 1; i >= 0; i--) {
      const pp = runtime.popups[i];
      pp.life -= dt;
      if (pp.life <= 0) {
        runtime.popups.splice(i, 1);
        continue;
      }
      pp.y += pp.vy * dt;
      pp.vy *= Math.pow(0.18, dt);
    }

    if (runtime.flashAlpha > 0.01) {
      runtime.flashAlpha *= Math.pow(0.018, dt);
    } else {
      runtime.flashAlpha = 0;
    }
  }

  function renderCanvasFrame() {
    if (!runtime.canvas || !runtime.ctx) return;
    const game = getActiveGame();
    if (!game || typeof game.drawScene !== 'function') return;
    const { w, h, dpr } = sizeCanvas(runtime.canvas);
    const ctx = runtime.ctx;
    ctx.save();
    ctx.setTransform(dpr || 1, 0, 0, dpr || 1, 0, 0);

    // Zoom punch + trauma squared screen shake
    const z = 1 + runtime.zoomPunch;
    if (z > 1.001) {
      ctx.translate(w * 0.5, h * 0.5);
      ctx.scale(z, z);
      ctx.translate(-w * 0.5, -h * 0.5);
    }
    if (runtime.trauma > 0.01) {
      const mag = runtime.trauma * runtime.trauma * 15;
      ctx.translate((Math.random() * 2 - 1) * mag, (Math.random() * 2 - 1) * mag);
    }

    const lang = runtime.helpersRef?.lang === 'en' ? 'en' : 'bm';
    const isDark = Boolean(runtime.helpersRef?.isDark);
    const round = runtime.currentRound;
    const wave = getWaveInfo();
    const trail = getActiveTrail(runtime.stateRef);
    const frozen = runtime.freezeTimer > 0;
    const sceneState = {
      t: runtime.visualElapsed,
      dt: FIXED_STEP,
      mode: runtime.dailyMode ? (runtime.dailyRounds[runtime.qIndex]?.mode || 'medium') : runtime.selectedMode,
      level: runtime.dailyMode ? (runtime.dailyRounds[runtime.qIndex]?.level || 1) : runtime.selectedLevel,
      guide: MODES[runtime.selectedMode]?.guide || false,
      sliderValue: runtime.sliderValue,
      answered: runtime.answered,
      correct: runtime.lastResult ? runtime.lastResult.correct : null,
      actionPhase: runtime.actionPhase,
      combo: runtime.combo,
      fever: runtime.fever,
      hyper: runtime.hyper,
      frozen,
      goldenSurge: wave.golden,
      wavePhase: wave.phase,
      bossHp: runtime.bossHp,
      bossPhase: runtime.bossPhase,
      bossCharge: runtime.bossCharge,
      bossHitFlash: runtime.bossHitFlash,
      hoveredTarget: runtime.hoveredTarget,
      eliminatedChoices: runtime.eliminatedChoices,
      shieldArmed: runtime.shieldArmed,
      trailColors: trail.colors,
      visual: (round && round.visual) ? round.visual : {},
      round
    };

    const targets = getTargetsForScene(game, w, h, sceneState);
    runtime.canvasTargets = targets;
    sceneState.canvasTargets = targets;
    sceneState.targetsDrawnByEngine = true;

    try {
      game.drawScene(ctx, w, h, sceneState, lang, isDark);
    } catch (err) {
      ctx.fillStyle = '#070c17';
      ctx.fillRect(0, 0, w, h);
    }

    const shape = DEFAULT_SHAPES[getGameTheme(game)] || 'pod';
    const letters = ['A', 'B', 'C', 'D'];

    // Draw interactive Canvas target nodes + hover aim beam (engine always owns choice nodes)
    if (round && round.inputType === 'choice' && targets.length) {
      const origin = getLaunchOrigin(game, w, h, sceneState);
      const findTarget = (choiceIdx) => {
        for (let k = 0; k < targets.length; k++) {
          if ((targets[k].idx !== undefined ? targets[k].idx : k) === choiceIdx) return targets[k];
        }
        return targets[choiceIdx] || null;
      };
      if (runtime.hoveredTarget >= 0 && !runtime.answered && !runtime.launching) {
        const ht = findTarget(runtime.hoveredTarget);
        if (ht && runtime.eliminatedChoices.indexOf(runtime.hoveredTarget) === -1) {
          ctx.save();
          ctx.setLineDash([6, 6]);
          ctx.strokeStyle = hexToRgba('#fde047', 0.65);
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(origin.x, origin.y);
          ctx.lineTo(ht.x, ht.y);
          ctx.stroke();
          ctx.restore();
        }
      }
      for (let k = 0; k < targets.length; k++) {
        const tg = targets[k];
        const ci = tg.idx !== undefined ? tg.idx : k;
        if (ci < 0 || ci >= (round.options || []).length) continue;
        const elim = runtime.eliminatedChoices.indexOf(ci) !== -1;
        let st = 'idle';
        if (runtime.answered) {
          if (ci === round.answer) st = 'correct';
          else if (runtime.lastResult && !runtime.lastResult.correct && !runtime.lastResult.shieldBlocked && runtime.lastChosenIdx === ci) st = 'wrong';
        }
        draw.targetNode(ctx, tg.x, tg.y, tg.r || 26, {
          keyLetter: letters[ci] || String(ci + 1),
          label: round.options[ci] || '',
          color: ['#38bdf8', '#2dd4bf', '#fbbf24', '#fb7185'][ci % 4],
          hovered: runtime.hoveredTarget === ci && !runtime.answered,
          eliminated: elim,
          state: st,
          shape: tg.shape || shape,
          t: runtime.elapsed,
          pulse: runtime.hoveredTarget === ci ? 0.4 : 0
        });
      }
    }

    // Playbook-18 Boss Telegraph Zone + Boss Bar on Level 11
    if (!runtime.dailyMode && runtime.selectedLevel === LEVELS_PER_GAME) {
      if (runtime.bossCharge > 0.08 && !runtime.answered) {
        draw.telegraphZone(ctx, w * 0.14, 52, w * 0.72, 34, runtime.bossCharge, '#ff4a2e');
      }
      draw.bossBar(ctx, w, runtime.bossHp, runtime.bossHitFlash, lang, Math.max(3, runtime.totalRounds));
    }

    // Golden Surge banner badge on Canvas
    if (wave.golden && !runtime.answered) {
      draw.hudTag(ctx, lang === 'en' ? '✨ GOLDEN SURGE ×2' : '✨ LONJAKAN EMAS ×2', w - 168, 12, '#fbbf24');
    }

    // Freeze ice crystal overlay tint
    if (frozen) {
      draw.roundRect(ctx, 4, 4, w - 8, h - 8, 18);
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.72)';
      ctx.lineWidth = 4;
      ctx.stroke();
      draw.hudTag(ctx, '❄ ' + Math.ceil(runtime.freezeTimer) + 's', 12, h - 38, '#7dd3fc');
    }

    // Active curved projectile
    if (runtime.projectile) {
      draw.projectile(ctx, runtime.projectile);
    }

    // Shockwaves
    for (let i = 0; i < runtime.shockwaves.length; i++) {
      const sw = runtime.shockwaves[i];
      const prog = 1 - sw.life / sw.maxLife;
      ctx.save();
      ctx.globalAlpha = Math.max(0, (1 - prog) * 0.85);
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = Math.max(1.2, (1 - prog) * 6);
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Pooled particles
    for (let i = 0; i < particlePool.length; i++) {
      const p = particlePool[i];
      if (!p.active) continue;
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      if (p.star) {
        draw.star(ctx, p.x, p.y, p.size * 1.45, p.color, p.rot);
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    // Floating popups
    for (let i = 0; i < runtime.popups.length; i++) {
      const pp = runtime.popups[i];
      const prog = 1 - pp.life / pp.maxLife;
      const scale = prog < 0.16 ? 0.65 + (prog / 0.16) * 0.55 : 1.04;
      ctx.save();
      ctx.translate(pp.x, pp.y);
      ctx.scale(scale, scale);
      ctx.globalAlpha = Math.max(0, 1 - Math.pow(prog, 2.2));
      ctx.font = '800 18px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(7, 11, 20, 0.88)';
      ctx.strokeText(pp.text, 0, 0);
      ctx.fillStyle = pp.color;
      ctx.fillText(pp.text, 0, 0);
      ctx.restore();
    }

    if (runtime.flashAlpha > 0.01) {
      ctx.fillStyle = runtime.flashColor || '#ffffff';
      ctx.globalAlpha = runtime.flashAlpha;
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  function startCanvasLoop() {
    if (typeof requestAnimationFrame !== 'function') return;
    if (runtime.rafId !== null) {
      cancelAnimationFrame(runtime.rafId);
      runtime.rafId = null;
    }
    runtime.lastTime = typeof performance !== 'undefined' ? performance.now() : Date.now();
    runtime.accDt = 0;
    const tick = (now) => {
      if (!runtime.canvas || !runtime.ctx) {
        runtime.rafId = null;
        return;
      }
      const rawDt = Math.max(0, Math.min(0.05, (now - runtime.lastTime) / 1000 || 0.016));
      runtime.lastTime = now;
      runtime.accDt += rawDt;
      let steps = 0;
      while (runtime.accDt >= FIXED_STEP && steps < 4) {
        stepPhysics(FIXED_STEP);
        runtime.accDt -= FIXED_STEP;
        steps++;
      }
      renderCanvasFrame();
      runtime.rafId = requestAnimationFrame(tick);
    };
    runtime.rafId = requestAnimationFrame(tick);
  }

  function startQuestionTimer() {
    if (runtime.timerId !== null) {
      clearInterval(runtime.timerId);
      runtime.timerId = null;
    }
    const modeCfg = runtime.dailyMode
      ? MODES[runtime.dailyRounds[runtime.qIndex]?.mode || 'medium']
      : (MODES[runtime.selectedMode] || MODES.easy);
    if (!modeCfg.timeLimit || runtime.answered) return;
    runtime.timeLeft = modeCfg.timeLimit;
    runtime.timerId = setInterval(() => {
      if (runtime.view !== 'stage' || runtime.answered || runtime.launching) {
        clearInterval(runtime.timerId);
        runtime.timerId = null;
        return;
      }
      const badge = typeof document !== 'undefined' ? document.getElementById('game-timer-pill') : null;
      if (runtime.freezeTimer > 0) {
        if (badge) {
          badge.textContent = '❄ ' + Math.ceil(runtime.freezeTimer) + 's · ' + runtime.timeLeft + 's';
          badge.classList.add('timer-frozen');
          badge.classList.remove('timer-low');
        }
        return;
      }
      runtime.timeLeft = Math.max(0, runtime.timeLeft - 1);
      if (runtime.timeLeft <= 5 && runtime.timeLeft > 0) synth.play('tick');
      if (badge) {
        badge.classList.remove('timer-frozen');
        badge.textContent = '⏱ ' + runtime.timeLeft + 's';
        if (runtime.timeLeft <= 5) badge.classList.add('timer-low');
      }
      if (runtime.timeLeft <= 0) {
        clearInterval(runtime.timerId);
        runtime.timerId = null;
        triggerSubmission(null, true);
      }
    }, 1000);
  }

  function buildRound(game, levelNum, mode, lang, roundIndex, salt) {
    const safeLang = lang === 'en' ? 'en' : 'bm';
    const safeMode = MODES[mode] ? mode : 'easy';
    const idx = Math.max(0, Math.min(LEVELS_PER_GAME - 1, (Number(levelNum) || 1) - 1));
    const lvl = game.levels[idx];
    const seed = game.id + ':' + (idx + 1) + ':' + safeMode + ':' + (roundIndex || 0) + ':' + (salt || 0);
    const rng = makeRng(seed);
    const raw = lvl.generate(safeMode, rng, safeLang, roundIndex || 0);
    const chapId = raw.chapId || (game.chapIds && game.chapIds[0]) || 'f4-c1';
    const errorCode = (raw.errorCode === 'P' || raw.errorCode === 'K' || raw.errorCode === 'J') ? raw.errorCode : 'K';
    const out = {
      prompt: pickLang(raw.prompt, safeLang),
      inputType: raw.inputType || 'choice',
      answer: raw.answer,
      hint: pickLang(raw.hint, safeLang),
      explain: pickLang(raw.explain, safeLang),
      errorCode,
      chapId,
      visual: raw.visual || {}
    };
    if (out.inputType === 'choice') {
      out.options = Array.isArray(raw.options) ? raw.options.map((o) => pickLang(o, safeLang)) : [];
    } else if (out.inputType === 'number') {
      out.tol = typeof raw.tol === 'number' ? raw.tol : 0.05;
      out.unit = raw.unit ? pickLang(raw.unit, safeLang) : '';
    } else if (out.inputType === 'slider') {
      out.tol = typeof raw.tol === 'number' ? raw.tol : 0.25;
      const sl = raw.slider || { min: -5, max: 5, step: 0.5, default: 0, unit: '' };
      out.slider = {
        min: sl.min,
        max: sl.max,
        step: sl.step,
        default: sl.default,
        unit: pickLang(sl.unit || '', safeLang)
      };
    }
    return out;
  }

  function loadRound(index) {
    const lang = runtime.helpersRef?.lang === 'en' ? 'en' : 'bm';
    runtime.qIndex = index;
    runtime.answered = false;
    runtime.launching = false;
    runtime.launchingIdx = -1;
    runtime.lastChosenIdx = -1;
    runtime.projectile = null;
    runtime.pendingSubmission = null;
    runtime.lastResult = null;
    runtime.showHint = false;
    runtime.bracketHint = '';
    runtime.eliminatedChoices = [];
    runtime.bossCharge = 0;
    runtime.actionPhase = 0;
    runtime.actionActive = false;
    runtime.hoveredTarget = -1;

    if (runtime.dailyMode && runtime.dailyRounds[index]) {
      const dr = runtime.dailyRounds[index];
      const dGame = getGameById(dr.gameId);
      if (!dGame) return;
      runtime.currentRound = buildRound(dGame, dr.level, dr.mode, lang, dr.roundIndex, 0);
    } else {
      const game = getGameById(runtime.selectedGameId);
      if (!game) return;
      runtime.currentRound = buildRound(game, runtime.selectedLevel, runtime.selectedMode, lang, index, runtime.sessionSalt);
    }

    if (runtime.currentRound.inputType === 'slider' && runtime.currentRound.slider) {
      runtime.sliderValue = runtime.currentRound.slider.default;
    } else {
      runtime.sliderValue = 0;
    }
    startQuestionTimer();
  }

  function resetLevelRuntime(rounds, hearts) {
    runtime.totalRounds = rounds;
    runtime.hearts = hearts;
    runtime.maxHearts = hearts;
    runtime.score = 0;
    runtime.combo = 0;
    runtime.maxCombo = 0;
    runtime.fever = false;
    runtime.hyper = false;
    runtime.feverGauge = 0;
    runtime.used5050 = false;
    runtime.usedFreeze = false;
    runtime.usedShield = false;
    runtime.shieldArmed = false;
    runtime.freezeTimer = 0;
    runtime.bossHp = 1;
    runtime.bossHitFlash = 0;
    runtime.bossCharge = 0;
    runtime.bossPhase = 1;
    runtime.goldenRoundIdx = rounds >= 4 ? Math.floor(rounds / 2) : -1;
    runtime.actionPhase = 0;
    runtime.actionActive = false;
    runtime.correctCount = 0;
    runtime.wrongCount = 0;
    runtime.lastMissedCode = null;
    runtime.summary = null;
    resetParticles();
    runtime.shockwaves = [];
    runtime.popups = [];
  }

  function scrollViewTop() {
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      try {
        window.scrollTo({ top: 0, behavior: 'instant' });
      } catch (e) {
        try { window.scrollTo(0, 0); } catch (_) {}
      }
    }
  }

  function startLevel(gameId, levelNum, mode, isReplay) {
    const game = getGameById(gameId);
    if (!game) return;
    const safeMode = MODES[mode] ? mode : 'easy';
    const modeCfg = MODES[safeMode];
    runtime.dailyMode = false;
    runtime.dailyRounds = [];
    runtime.view = 'stage';
    runtime.selectedGameId = gameId;
    runtime.selectedLevel = levelNum;
    runtime.selectedMode = safeMode;
    // Determinism fix for T3-16: salt=0 on first entry, increment only on Replay!
    if (isReplay) runtime.sessionSalt += 1;
    else runtime.sessionSalt = 0;

    resetLevelRuntime(modeCfg.rounds, modeCfg.hearts);
    loadRound(0);
    synth.startBgm(() => (runtime.hyper ? 2 : (runtime.fever ? 1 : 0)));
    rerender();
    scrollViewTop();
  }

  function startDailyGauntlet() {
    if (!games.registry.length) return;
    const today = todayDateKey(0);
    const rng = makeRng('daily:' + today);
    const pool = rng.shuffle(games.registry.slice());
    const modes = ['easy', 'medium', 'medium', 'hard', 'medium'];
    runtime.dailyRounds = [];
    for (let i = 0; i < 5; i++) {
      const g = pool[i % pool.length];
      runtime.dailyRounds.push({
        gameId: g.id,
        level: rng.int(1, 9),
        mode: modes[i],
        roundIndex: rng.int(0, 3)
      });
    }
    runtime.dailyMode = true;
    runtime.dailyDateKey = today;
    runtime.view = 'stage';
    runtime.selectedGameId = runtime.dailyRounds[0].gameId;
    runtime.selectedLevel = runtime.dailyRounds[0].level;
    runtime.selectedMode = 'medium';
    runtime.sessionSalt = 0;
    resetLevelRuntime(5, 3);
    runtime.goldenRoundIdx = 2;
    loadRound(0);
    synth.startBgm(() => (runtime.hyper ? 2 : (runtime.fever ? 1 : 0)));
    rerender();
    scrollViewTop();
  }

  function finishLevel(won) {
    clearTimers();
    const state = runtime.stateRef;
    const helpers = runtime.helpersRef;
    const gState = ensureGamesState(state);
    const game = getActiveGame();
    const modeCfg = runtime.dailyMode ? MODES.medium : (MODES[runtime.selectedMode] || MODES.easy);
    const total = Math.max(1, runtime.totalRounds);
    const acc = Math.round((runtime.correctCount / total) * 100);
    let stars = 0;
    if (won) {
      if (acc >= 90 && runtime.wrongCount <= 1) stars = 3;
      else if (acc >= 70) stars = 2;
      else stars = 1;
      synth.play('win');
      if (App.gamify && typeof App.gamify.fireConfetti === 'function') {
        try { App.gamify.fireConfetti(); } catch (e) {}
      }
    } else {
      synth.play('lose');
    }

    if (runtime.dailyMode) {
      const today = runtime.dailyDateKey || todayDateKey(0);
      const prev = gState.dailyDone[today];
      if (won) {
        const yesterday = todayDateKey(-1);
        if (!prev) {
          gState.dailyStreak = gState.dailyDone[yesterday] ? (gState.dailyStreak + 1) : 1;
        }
        gState.dailyDone[today] = {
          score: Math.max(prev?.score || 0, runtime.score),
          stars: Math.max(prev?.stars || 0, stars)
        };
      }
      gState.bestScores['daily:' + today] = Math.max(gState.bestScores['daily:' + today] || 0, runtime.score);
      helpers?.saveState?.(state);
    } else if (state && game) {
      if (won) setBestStars(state, game.id, runtime.selectedLevel, runtime.selectedMode, stars);
      const bsKey = game.id + ':' + runtime.selectedLevel + ':' + runtime.selectedMode;
      gState.bestScores[bsKey] = Math.max(gState.bestScores[bsKey] || 0, runtime.score);
      if (won && runtime.tuitionReturn && runtime.tuitionReturn.chapId && App.tuition && typeof App.tuition.ensureTuitionState === 'function') {
        const ts = App.tuition.ensureTuitionState(state);
        const rcid = runtime.tuitionReturn.chapId;
        const prevCls = ts.classesDone[rcid] || { passed: false, bestExit: 0, k1Done: false, gameDone: false, date: '' };
        prevCls.gameDone = true;
        ts.classesDone[rcid] = prevCls;
      }
      helpers?.saveState?.(state);
    }

    const baseXp = runtime.dailyMode
      ? (won ? 60 + stars * 20 + runtime.maxCombo * 6 : Math.max(10, runtime.correctCount * 8))
      : (won ? Math.round((30 + stars * 15 + runtime.maxCombo * 5) * modeCfg.xpMult) : Math.max(5, runtime.correctCount * 5));
    const chapId = game?.chapIds?.[0] || 'f4-c1';
    helpers?.awardXP?.(baseXp, chapId);
    helpers?.renderHeader?.();

    const modeIdx = MODE_ORDER.indexOf(runtime.selectedMode);
    const nextMode = !runtime.dailyMode && won && modeIdx < MODE_ORDER.length - 1 ? MODE_ORDER[modeIdx + 1] : null;
    const nextLevel = !runtime.dailyMode && won && runtime.selectedLevel < LEVELS_PER_GAME ? runtime.selectedLevel + 1 : null;

    runtime.summary = {
      won,
      stars,
      xpEarned: baseXp,
      accuracy: acc,
      nextMode,
      nextLevel,
      daily: runtime.dailyMode,
      missedCode: runtime.lastMissedCode
    };
    runtime.view = 'summary';
    rerender();
  }

  function triggerSubmission(submittedValue, timedOut, optTargetIdx) {
    if (runtime.answered || runtime.launching || !runtime.currentRound) return;
    const round = runtime.currentRound;
    if (!timedOut && round.inputType === 'number') {
      const parsed = parseNumber(submittedValue);
      if (Number.isNaN(parsed)) {
        const inp = typeof document !== 'undefined' ? document.getElementById('game-num-inp') : null;
        if (inp) inp.focus();
        return;
      }
    }
    if (!timedOut && round.inputType === 'choice' && runtime.eliminatedChoices.indexOf(Number(submittedValue)) !== -1) {
      return;
    }

    if (runtime.timerId !== null) {
      clearInterval(runtime.timerId);
      runtime.timerId = null;
    }

    const sz = runtime.canvas ? sizeCanvas(runtime.canvas) : { w: 640, h: 360 };
    const game = getActiveGame();
    const origin = getLaunchOrigin(game, sz.w, sz.h, {
      level: runtime.dailyMode ? (runtime.dailyRounds[runtime.qIndex]?.level || 1) : runtime.selectedLevel,
      mode: runtime.dailyMode ? (runtime.dailyRounds[runtime.qIndex]?.mode || 'medium') : runtime.selectedMode,
      visual: round.visual || {},
      round
    });
    let tx = sz.w * 0.5;
    let ty = (!runtime.dailyMode && runtime.selectedLevel === LEVELS_PER_GAME) ? sz.h * 0.3 : sz.h * 0.45;
    const choiceIdx = (round.inputType === 'choice' && !timedOut) ? (optTargetIdx !== undefined ? optTargetIdx : Number(submittedValue)) : -1;
    if (choiceIdx >= 0 && runtime.canvasTargets.length) {
      const hitTg = runtime.canvasTargets.find((t, k) => (t.idx !== undefined ? t.idx : k) === choiceIdx);
      if (hitTg) {
        tx = hitTg.x;
        ty = hitTg.y;
      }
    }
    const pan = Math.max(-0.75, Math.min(0.75, (tx / Math.max(1, sz.w) - 0.5) * 1.4));

    if (timedOut || prefersReducedMotion() || !runtime.canvas) {
      runtime.launchingIdx = choiceIdx;
      runtime.lastChosenIdx = choiceIdx;
      resolveAnswerSubmission(submittedValue, timedOut, tx, ty, pan);
      return;
    }

    runtime.launching = true;
    runtime.launchingIdx = choiceIdx;
    const trail = getActiveTrail(runtime.stateRef);
    const theme = getGameTheme(game);
    runtime.projectile = {
      x1: origin.x,
      y1: origin.y,
      x2: tx,
      y2: ty,
      cx: (origin.x + tx) * 0.5 + (tx > origin.x ? -24 : 24),
      cy: Math.min(origin.y, ty) - 70,
      p: 0,
      color: trail.colors[0] || getGameAccent(game),
      style: theme === 'archery' ? 'arrow' : (theme === 'synth' ? 'bolt' : 'orb')
    };
    runtime.pendingSubmission = { value: submittedValue, timedOut: false, pan };
    synth.play('launch', runtime.combo, pan);

    // Instant tactile button feedback while projectile flies
    if (choiceIdx >= 0 && typeof document !== 'undefined') {
      const btn = document.querySelector(`[data-game-action="choice"][data-choice-idx="${choiceIdx}"]`);
      if (btn && btn.classList) btn.classList.add('launching');
    }
  }

  function resolveAnswerSubmission(submittedValue, timedOut, fx, fy, pan) {
    if (runtime.answered || !runtime.currentRound) return;
    const round = runtime.currentRound;
    const lang = runtime.helpersRef?.lang === 'en' ? 'en' : 'bm';
    const modeCfg = runtime.dailyMode
      ? MODES[runtime.dailyRounds[runtime.qIndex]?.mode || 'medium']
      : (MODES[runtime.selectedMode] || MODES.easy);
    const wave = getWaveInfo();
    const trail = getActiveTrail(runtime.stateRef);
    let isCorrect = false;
    let userDisplay = '';

    if (timedOut) {
      isCorrect = false;
      userDisplay = lang === 'en' ? 'Time up' : 'Masa tamat';
    } else if (round.inputType === 'choice') {
      const idx = Number(submittedValue);
      isCorrect = idx === round.answer;
      userDisplay = round.options[idx] || '';
    } else if (round.inputType === 'number') {
      const parsed = parseNumber(submittedValue);
      isCorrect = Number.isFinite(parsed) && Math.abs(parsed - round.answer) <= (round.tol || 0.05);
      userDisplay = String(roundVal(parsed, 3));
    } else if (round.inputType === 'slider') {
      const parsed = Number(submittedValue);
      isCorrect = Number.isFinite(parsed) && Math.abs(parsed - round.answer) <= (round.tol || 0.25);
      userDisplay = String(roundVal(parsed, 3));
    }

    runtime.answered = true;
    runtime.actionPhase = 0;
    runtime.actionActive = true;
    runtime.hitstop = prefersReducedMotion() ? 0 : HITSTOP_DURATION;

    const canvasSz = runtime.canvas ? sizeCanvas(runtime.canvas) : { w: 640, h: 360 };
    const cx = Number.isFinite(fx) ? fx : canvasSz.w * 0.5;
    const cy = Number.isFinite(fy) ? fy : canvasSz.h * 0.45;
    const sp = typeof pan === 'number' ? pan : 0;

    let shieldBlocked = false;
    if (!isCorrect && runtime.shieldArmed) {
      shieldBlocked = true;
      runtime.shieldArmed = false;
    }

    runtime.lastResult = {
      correct: isCorrect,
      shieldBlocked,
      userDisplay,
      errorCode: round.errorCode,
      timedOut: Boolean(timedOut)
    };

    if (isCorrect) {
      runtime.correctCount += 1;
      runtime.combo += 1;
      if (runtime.combo > runtime.maxCombo) runtime.maxCombo = runtime.combo;
      const wasFever = runtime.fever;
      const wasHyper = runtime.hyper;
      runtime.fever = runtime.combo >= FEVER_THRESHOLD;
      runtime.hyper = runtime.combo >= HYPER_THRESHOLD;
      runtime.feverGauge = Math.min(100, Math.round((runtime.combo / HYPER_THRESHOLD) * 100));

      // Recharge Shield gadget on reaching 5-streak Hyperdrive!
      let shieldRecharged = false;
      if (!wasHyper && runtime.hyper && runtime.usedShield) {
        runtime.usedShield = false;
        shieldRecharged = true;
      }

      const comboMult = runtime.hyper ? 3 : (runtime.fever ? 2 : 1);
      const goldenMult = wave.golden ? 2 : 1;
      const comboBonus = runtime.selectedMode !== 'easy' ? runtime.combo * 15 : runtime.combo * 5;
      const speedBonus = modeCfg.timeLimit > 0 ? runtime.timeLeft * 6 : 0;
      const ptsGain = Math.round((100 + comboBonus + speedBonus) * modeCfg.xpMult * comboMult * goldenMult);
      runtime.score += ptsGain;
      runtime.zoomPunch = prefersReducedMotion() ? 0 : 0.025;
      runtime.flashColor = runtime.hyper ? '#c084fc' : (wave.golden || runtime.fever ? '#f59e0b' : '#10b981');
      runtime.flashAlpha = runtime.hyper ? 0.28 : 0.2;

      const isBoss = !runtime.dailyMode && runtime.selectedLevel === LEVELS_PER_GAME;
      if (isBoss) {
        runtime.bossHp = Math.max(0, 1 - runtime.correctCount / Math.max(1, runtime.totalRounds));
        runtime.bossPhase = runtime.bossHp < 0.4 ? 2 : 1;
        runtime.bossHitFlash = 1;
        runtime.bossCharge = 0;
        addTrauma(0.65);
        spawnShockwave(cx, cy, '#fbbf24', 190);
        spawnParticles(cx, cy, trail.colors.concat(['#fbbf24', '#ffffff']), 38, true);
        spawnPopup(cx, cy - 28, (lang === 'en' ? '👑 BOSS HIT! +' : '👑 SERANG BOS! +') + ptsGain, '#fde68a');
        synth.play('bossHit', runtime.combo, sp);
      } else if (!wasHyper && runtime.hyper) {
        addTrauma(0.58);
        spawnShockwave(cx, cy, '#c084fc', 195);
        spawnParticles(cx, cy, ['#c084fc', '#f472b6', '#38bdf8', '#fde047'], 40, true);
        spawnPopup(cx, cy - 24, (shieldRecharged ? '🛡️+ ' : '') + 'HYPERDRIVE ×3! +' + ptsGain, '#f0abfc');
        synth.play('hyper', runtime.combo, sp);
      } else if (!wasFever && runtime.fever) {
        addTrauma(0.45);
        spawnShockwave(cx, cy, '#f59e0b', 175);
        spawnParticles(cx, cy, trail.colors.concat(['#fde047']), 34, true);
        spawnPopup(cx, cy - 24, '⚡ FEVER ×2! +' + ptsGain, '#fde68a');
        synth.play('fever', runtime.combo, sp);
      } else if (runtime.combo >= ON_FIRE_THRESHOLD) {
        addTrauma(0.32);
        spawnShockwave(cx, cy, '#fb923c', 145);
        spawnParticles(cx, cy, trail.colors, 28, true);
        spawnPopup(cx, cy - 20, (wave.golden ? '✨ ×2! ' : '🔥 ×' + runtime.combo + ' ') + '+' + ptsGain, '#fde68a');
        synth.play('combo', runtime.combo, sp);
      } else {
        addTrauma(0.2);
        spawnShockwave(cx, cy, trail.colors[0] || '#10b981', 115);
        spawnParticles(cx, cy, trail.colors, 22, true);
        spawnPopup(cx, cy - 16, (wave.golden ? '✨ ×2! +' : '+') + ptsGain, '#a7f3d0');
        synth.play('correct', runtime.combo, sp);
      }

      if (runtime.autoAdvance && runtime.hearts > 0) {
        scheduleTimeout(() => {
          if (runtime.view === 'stage' && runtime.answered && runtime.lastResult?.correct) {
            advanceAfterInsight();
          }
        }, 1500);
      }
    } else if (shieldBlocked) {
      addTrauma(0.36);
      runtime.flashColor = '#34d399';
      runtime.flashAlpha = 0.22;
      spawnShockwave(cx, cy, '#34d399', 145);
      spawnParticles(cx, cy, ['#34d399', '#a7f3d0', '#ffffff'], 24, true);
      spawnPopup(cx, cy - 20, lang === 'en' ? '🛡️ SHIELD BLOCKED!' : '🛡️ PERISAI MENAHAN!', '#a7f3d0');
      synth.play('shield', runtime.combo, sp);
    } else {
      runtime.wrongCount += 1;
      runtime.hearts = Math.max(0, runtime.hearts - 1);
      runtime.combo = 0;
      runtime.fever = false;
      runtime.hyper = false;
      runtime.feverGauge = 0;
      runtime.lastMissedCode = round.errorCode;
      addTrauma(0.82);
      runtime.flashColor = '#dc2626';
      runtime.flashAlpha = 0.25;
      spawnShockwave(cx, cy, '#ef4444', 120);
      spawnPopup(cx, cy - 16, timedOut ? (lang === 'en' ? '⏱ TIME UP!' : '⏱ MASA TAMAT!') : (lang === 'en' ? '💔 MISS!' : '💔 TERSASAR!'), '#fca5a5');
      synth.play('wrong', 0, sp);
      runtime.helpersRef?.recordError?.(round.chapId, round.errorCode);
    }

    rerender();
  }

  function advanceAfterInsight() {
    if (!runtime.answered) return;
    if (runtime.hearts <= 0) {
      finishLevel(false);
      return;
    }
    if (runtime.qIndex + 1 >= runtime.totalRounds) {
      finishLevel(true);
      return;
    }
    loadRound(runtime.qIndex + 1);
    rerender();
  }

  // Tactical Gadgets
  function activate5050() {
    if (runtime.used5050 || runtime.answered || runtime.launching || !runtime.currentRound) return;
    const round = runtime.currentRound;
    const lang = runtime.helpersRef?.lang === 'en' ? 'en' : 'bm';
    runtime.used5050 = true;
    if (round.inputType === 'choice') {
      const wrongIdxs = [];
      for (let i = 0; i < round.options.length; i++) {
        if (i !== round.answer) wrongIdxs.push(i);
      }
      const rng = makeRng('5050:' + runtime.qIndex + ':' + runtime.score);
      const picked = rng.shuffle(wrongIdxs).slice(0, Math.min(2, wrongIdxs.length));
      runtime.eliminatedChoices = picked;
    } else if (round.inputType === 'slider' && round.slider) {
      const span = Math.max(round.slider.step * 2, (round.slider.max - round.slider.min) * 0.16);
      const lo = Math.max(round.slider.min, roundVal(round.answer - span, 2));
      const hi = Math.min(round.slider.max, roundVal(round.answer + span, 2));
      runtime.bracketHint = lang === 'en' ? 'Target window: [' + lo + ', ' + hi + ']' : 'Julat sasaran: [' + lo + ', ' + hi + ']';
      runtime.showHint = true;
    } else {
      const span = Math.max(1, Math.abs(round.answer) * 0.25);
      const lo = roundVal(round.answer - span, 2);
      const hi = roundVal(round.answer + span, 2);
      runtime.bracketHint = lang === 'en' ? 'Estimated range: ' + lo + ' to ' + hi : 'Anggaran julat: ' + lo + ' hingga ' + hi;
      runtime.showHint = true;
    }
    synth.play('gadget');
    rerender();
  }

  function activateFreeze() {
    if (runtime.usedFreeze || runtime.answered || runtime.launching) return;
    runtime.usedFreeze = true;
    runtime.freezeTimer = FREEZE_DURATION;
    const sz = runtime.canvas ? sizeCanvas(runtime.canvas) : { w: 640, h: 360 };
    spawnShockwave(sz.w * 0.5, sz.h * 0.5, '#7dd3fc', 210);
    spawnParticles(sz.w * 0.5, sz.h * 0.5, ['#e0f2fe', '#7dd3fc', '#38bdf8'], 24, true);
    synth.play('freeze');
    rerender();
  }

  function activateShield() {
    if (runtime.usedShield || runtime.shieldArmed || runtime.answered || runtime.launching) return;
    runtime.usedShield = true;
    runtime.shieldArmed = true;
    const sz = runtime.canvas ? sizeCanvas(runtime.canvas) : { w: 640, h: 360 };
    spawnShockwave(sz.w * 0.5, sz.h * 0.5, '#34d399', 150);
    synth.play('shield');
    rerender();
  }

  // =========================================================================
  // UI Templates — Living Arcade Studio (Hub, S-Curve Map, Arena Stage, Summary)
  // =========================================================================
  function starsHtml(n) {
    let out = '';
    for (let i = 0; i < 3; i++) out += i < n ? '★' : '☆';
    return out;
  }

  function coachAvatarSvg(mood) {
    const eyes = mood === 'happy'
      ? '<path d="M12 17q3-3.5 6 0M22 17q3-3.5 6 0" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round" fill="none"/>'
      : (mood === 'fever'
        ? '<path d="M13 13l2 4-2 4-2-4zM27 13l2 4-2 4-2-4z" fill="#fef08a"/>'
        : (mood === 'oops'
          ? '<path d="M12 14l5 5M17 14l-5 5M23 14l5 5M28 14l-5 5" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>'
          : (mood === 'boss'
            ? '<polygon points="12,18 18,15 17,20" fill="#fde047"/><polygon points="28,18 22,15 23,20" fill="#fde047"/>'
            : '<circle cx="15" cy="17" r="2.6" fill="#fff"/><circle cx="25" cy="17" r="2.6" fill="#fff"/>')));
    const mouth = mood === 'happy' || mood === 'fever'
      ? '<path d="M14 26q6 6 12 0" stroke="#fff" stroke-width="2.4" stroke-linecap="round" fill="none"/>'
      : (mood === 'oops'
        ? '<path d="M15 28q5-4 10 0" stroke="#fff" stroke-width="2.4" stroke-linecap="round" fill="none"/>'
        : '<path d="M15 26h10" stroke="#fff" stroke-width="2.3" stroke-linecap="round"/>');
    return '<svg viewBox="0 0 40 40" aria-hidden="true">' + eyes + mouth + '</svg>';
  }

  function worldWaveSvg(fillColor, variant) {
    if (variant % 2 === 1) {
      return '<svg viewBox="0 0 360 36" preserveAspectRatio="none" aria-hidden="true"><path d="M0,18 C75,38 140,0 225,20 C290,35 330,10 360,16 L360,36 L0,36 Z" fill="' + fillColor + '"/></svg>';
    }
    return '<svg viewBox="0 0 360 36" preserveAspectRatio="none" aria-hidden="true"><path d="M0,22 C90,2 175,36 260,14 C310,2 340,20 360,18 L360,36 L0,36 Z" fill="' + fillColor + '"/></svg>';
  }

  function renderHubHtml(state, lang) {
    const gState = ensureGamesState(state);
    const stats = games.getOverallStats(state);
    const rank = getRankFromStars(stats.earnedStars, lang);
    const today = todayDateKey(0);
    const dailyRec = gState.dailyDone[today];
    const activeTrail = getActiveTrail(state);

    const masteryPct = stats.totalStars > 0 ? Math.min(1, stats.earnedStars / stats.totalStars) : 0;
    const ringR = 44;
    const ringC = 2 * Math.PI * ringR;
    const ringOff = ringC * (1 - masteryPct);

    const L = lang === 'en' ? {
      title: 'Living Arcade Studio',
      sub: '7 living worlds, 77 levels, Boss Citadels & daily challenges built for visual mastery.',
      cleared: 'Mode Clears',
      stars: 'Stars',
      worlds: 'Worlds',
      all: 'All Worlds',
      f4: 'Form 4',
      f5: 'Form 5',
      levels: 'Levels',
      enter: 'Enter World',
      dailyTitle: dailyRec ? 'Daily Cleared!' : 'Daily Gauntlet',
      dailySub: dailyRec ? ('★ ' + dailyRec.stars + ' · ' + dailyRec.score + ' pts · Streak ' + gState.dailyStreak) : ('5 mixed rounds · Bonus XP' + (gState.dailyStreak ? ' · Streak ' + gState.dailyStreak : '')),
      trail: 'Energy Trail'
    } : {
      title: 'Studio Arked AddMath',
      sub: '7 dunia hidup, 77 level, Kubu Bos & cabaran harian untuk penguasaan visual.',
      cleared: 'Mod Selesai',
      stars: 'Bintang',
      worlds: 'Dunia',
      all: 'Semua',
      f4: 'Tingkatan 4',
      f5: 'Tingkatan 5',
      levels: 'Level',
      enter: 'Masuk Dunia',
      dailyTitle: dailyRec ? 'Harian Selesai!' : 'Cabaran Harian',
      dailySub: dailyRec ? ('★ ' + dailyRec.stars + ' · ' + dailyRec.score + ' mata · Rentetan ' + gState.dailyStreak) : ('5 pusingan rawak · Bonus XP' + (gState.dailyStreak ? ' · Rentetan ' + gState.dailyStreak : '')),
      trail: 'Jejak Tenaga'
    };

    const trailSwatches = TRAILS.map((tr) => {
      const unlocked = stats.earnedStars >= tr.stars;
      const isAct = activeTrail.id === tr.id;
      return `
        <button type="button" class="gm-trail-swatch ${isAct ? 'active' : ''}" data-game-action="select-trail" data-trail="${tr.id}" ${unlocked ? '' : 'disabled'} title="${escHtml(pickLang(tr.label, lang))}${unlocked ? '' : ' (' + tr.stars + '★)'}">
          <span class="gm-trail-dot" style="background:${tr.swatch}"></span>
          <span>${escHtml(pickLang(tr.label, lang))}${unlocked ? '' : ' ' + tr.stars + '★'}</span>
        </button>
      `;
    }).join('');

    const filtered = games.registry.filter((g) => {
      if (runtime.formFilter === '4') return g.form === 4;
      if (runtime.formFilter === '5') return g.form === 5;
      return true;
    });

    const cardsHtml = filtered.map((g, idx) => {
      const pg = stats.perGame.find((p) => p.id === g.id) || { clearedLevels: 0, easyStars: 0, mediumStars: 0, hardStars: 0, earnedStars: 0 };
      const acc = getGameAccent(g);
      const gradBg = 'linear-gradient(135deg, ' + escHtml(g.color || acc) + ' 0%, #0f172a 118%)';
      const starPct = Math.min(1, pg.earnedStars / 99);
      const pr = 21;
      const pc = 2 * Math.PI * pr;
      const pOff = pc * (1 - starPct);
      return `
        <button type="button" class="gm-card" style="--portal-accent:${escHtml(g.color || acc)}" data-game-action="open-game" data-game-id="${escHtml(g.id)}">
          <div class="gm-portal-sky" style="background:${gradBg}">
            <div class="gm-portal-emblem">${getGameSvg(g)}</div>
            <div class="gm-portal-ring" aria-label="${pg.earnedStars}/99 stars">
              <svg viewBox="0 0 54 54">
                <circle cx="27" cy="27" r="${pr}" fill="rgba(15,23,42,0.45)" stroke="rgba(255,255,255,0.22)" stroke-width="5"/>
                <circle cx="27" cy="27" r="${pr}" fill="none" stroke="#fde047" stroke-width="5" stroke-linecap="round" stroke-dasharray="${pc.toFixed(1)}" stroke-dashoffset="${pOff.toFixed(1)}"/>
              </svg>
              <span class="gm-portal-ring-lbl">${Math.round(starPct * 100)}%</span>
            </div>
            <div class="gm-portal-wave">${worldWaveSvg('var(--surface)', idx)}</div>
          </div>
          <div class="gm-portal-body">
            <div class="gm-portal-chip-row">
              <span class="gm-form-tag">F${g.form} · ${escHtml((g.chapIds || []).join(', ').toUpperCase())}</span>
              <span class="gm-portal-stars-txt">★ ${pg.earnedStars}/99 · ${pg.clearedLevels}/${LEVELS_PER_GAME} ${L.levels}</span>
            </div>
            <div>
              <h3>${escHtml(pickLang(g.title, lang))}</h3>
              <p>${escHtml(pickLang(g.subtitle, lang))}</p>
            </div>
            <div class="gm-mode-pips">
              <span class="gm-mbadge gm-mode-easy">${MODES.easy.label[lang]} ★${pg.easyStars}</span>
              <span class="gm-mbadge gm-mode-medium">${MODES.medium.label[lang]} ★${pg.mediumStars}</span>
              <span class="gm-mbadge gm-mode-hard">${MODES.hard.label[lang]} ★${pg.hardStars}</span>
            </div>
            <span class="gm-portal-cta"><span>${L.enter}</span><span>→</span></span>
          </div>
        </button>
      `;
    }).join('');

    return `
      <div class="gm-wrap">
        <section class="gm-atlas-hero">
          <div class="gm-atlas-top">
            <div class="gm-atlas-intro">
              <span class="gm-rank-crest">${rank.icon} ${escHtml(rank[lang])}</span>
              <h2>${L.title}</h2>
              <p>${L.sub}</p>
            </div>
            <div class="gm-atlas-dial-group">
              <div class="gm-mastery-ring" aria-label="Mastery ${stats.earnedStars}/${stats.totalStars}">
                <svg viewBox="0 0 106 106">
                  <circle cx="53" cy="53" r="${ringR}" fill="rgba(15,23,42,0.4)" stroke="rgba(255,255,255,0.18)" stroke-width="8"/>
                  <circle cx="53" cy="53" r="${ringR}" fill="none" stroke="#fbbf24" stroke-width="8" stroke-linecap="round" stroke-dasharray="${ringC.toFixed(1)}" stroke-dashoffset="${ringOff.toFixed(1)}"/>
                </svg>
                <div class="gm-mastery-center">
                  <strong>★ ${stats.earnedStars}</strong>
                  <span>/ ${stats.totalStars}</span>
                </div>
              </div>
              <button type="button" class="gm-daily-orb ${dailyRec ? 'done' : ''}" data-game-action="start-daily">
                <span class="gm-daily-orb-ico">${dailyRec ? '✓' : '⚡'}</span>
                <span class="gm-daily-orb-txt">
                  <strong>${L.dailyTitle}</strong>
                  <span>${L.dailySub}</span>
                </span>
              </button>
            </div>
          </div>
          <div class="gm-atlas-bottom">
            <div class="gm-atlas-metrics">
              <span class="gm-atlas-pill"><strong>${stats.totalGames}</strong>${L.worlds}</span>
              <span class="gm-atlas-pill"><strong>${stats.clearedModeLevels}/${stats.totalModeLevels}</strong>${L.cleared}</span>
              <span class="gm-atlas-pill"><strong>${stats.totalLevels}</strong>${L.levels}</span>
            </div>
            <div class="gm-trail-bar">
              <span class="gm-trail-lbl">${L.trail}:</span>
              ${trailSwatches}
            </div>
          </div>
          <div class="gm-atlas-wave">
            <svg viewBox="0 0 720 60" preserveAspectRatio="none" aria-hidden="true">
              <path d="M0,34 C140,8 280,58 430,26 C550,2 640,42 720,24 L720,60 L0,60 Z" fill="rgba(56,189,248,0.12)"/>
              <path d="M0,44 C180,62 340,18 520,42 C610,54 670,34 720,38 L720,60 L0,60 Z" fill="rgba(255,255,255,0.06)"/>
            </svg>
          </div>
        </section>

        <div class="gm-filters">
          <button type="button" class="gm-pill ${runtime.formFilter === 'all' ? 'active' : ''}" data-game-action="filter-form" data-form="all">${L.all} (7)</button>
          <button type="button" class="gm-pill ${runtime.formFilter === '4' ? 'active' : ''}" data-game-action="filter-form" data-form="4">${L.f4} (4)</button>
          <button type="button" class="gm-pill ${runtime.formFilter === '5' ? 'active' : ''}" data-game-action="filter-form" data-form="5">${L.f5} (3)</button>
        </div>

        <div class="gm-portals-grid">${cardsHtml}</div>
      </div>
    `;
  }

  function renderMapHtml(state, game, lang) {
    const gState = ensureGamesState(state);
    const zones = getGameZones(game);
    const accent = getGameAccent(game);
    const gradBg = 'linear-gradient(135deg, ' + escHtml(game.color || accent) + ' 0%, #0f172a 115%)';
    const L = lang === 'en' ? {
      back: '← All Worlds',
      unlockLabel: 'Free Play (Unlock All)',
      unlockHint: 'Jump straight to any concept or Boss Citadel.',
      boss: 'BOSS',
      locked: 'Locked',
      unlocked: 'All Open',
      seq: 'Sequential'
    } : {
      back: '← Semua Dunia',
      unlockLabel: 'Mod Bebas (Buka Semua)',
      unlockHint: 'Terus pilih mana-mana konsep atau Kubu Bos.',
      boss: 'BOS',
      locked: 'Berkunci',
      unlocked: 'Dibuka',
      seq: 'Berurutan'
    };

    const modeCards = MODE_ORDER.map((mId) => {
      const m = MODES[mId];
      const active = runtime.selectedMode === mId;
      return `
        <button type="button" class="gm-mode-orb ${mId} ${active ? 'active' : ''}" data-game-action="select-mode" data-mode="${mId}">
          <span class="gm-mode-title">${escHtml(m.label[lang])}</span>
          <span class="gm-mode-rule">${escHtml(m.rule[lang])}</span>
        </button>
      `;
    }).join('');

    // Determine Active Frontier (first unlocked level with 0 stars in selected mode)
    let frontierLevel = -1;
    for (let lv = 1; lv <= LEVELS_PER_GAME; lv++) {
      if (isLevelUnlocked(state, game.id, lv) && getStars(state, game.id, lv, runtime.selectedMode) === 0) {
        frontierLevel = lv;
        break;
      }
    }

    const posPattern = ['pos-left', 'pos-center', 'pos-right', 'pos-center'];
    const zoneBreaks = { 1: 0, 4: 1, 8: 2, 11: 3 };
    const journeyRows = game.levels.map((lvl, idx) => {
      const num = idx + 1;
      const unlocked = isLevelUnlocked(state, game.id, num);
      const isBoss = num === LEVELS_PER_GAME;
      const eS = getStars(state, game.id, num, 'easy');
      const mS = getStars(state, game.id, num, 'medium');
      const hS = getStars(state, game.id, num, 'hard');
      const totalLvStars = eS + mS + hS;
      const isFrontier = num === frontierLevel;
      const rowPos = isBoss ? 'pos-boss' : posPattern[idx % posPattern.length];
      const divider = zoneBreaks[num] !== undefined
        ? `<div class="gm-zone-divider"><span class="gm-zone-chip ${isBoss ? 'boss' : ''}">${isBoss ? '👑 ' : '✦ '}${escHtml(pickLang(zones[zoneBreaks[num]], lang))}</span></div>`
        : '';

      const bossLabel = isBoss && game.bossName ? pickLang(game.bossName, lang) : pickLang(lvl.title, lang);
      return `
        ${divider}
        <div class="gm-node-row ${rowPos}">
          <button type="button" class="gm-orbital-btn ${isBoss ? 'boss' : ''} ${totalLvStars > 0 ? 'cleared' : ''}" style="--node-color:${escHtml(isBoss ? '#f59e0b' : (game.color || accent))}" data-game-action="start-level" data-level="${num}" ${unlocked ? '' : 'disabled'}>
            ${isFrontier && !isBoss ? '<span class="gm-frontier-ring" aria-hidden="true"></span>' : ''}
            <span class="gm-orbital-num">${isBoss ? '👑' : num}</span>
            <span class="gm-orbital-sub">${unlocked ? (isBoss ? L.boss : '★' + totalLvStars) : '🔒'}</span>
          </button>
          <div class="gm-node-caption">
            <strong>${escHtml(bossLabel)}</strong>
            <span class="gm-node-tag">${unlocked ? (isBoss && game.bossTaunt ? escHtml(pickLang(game.bossTaunt, lang)) : (lang === 'en' ? 'Level ' : 'Tahap ') + num) : L.locked}</span>
            <div class="gm-orbit-pips">
              <span class="gm-star-pip gm-mode-easy">E ${starsHtml(eS)}</span>
              <span class="gm-star-pip gm-mode-medium">M ${starsHtml(mS)}</span>
              <span class="gm-star-pip gm-mode-hard">H ${starsHtml(hS)}</span>
            </div>
          </div>
        </div>
      `;
    }).join('');

    // Decorative S-curve SVG spline running smoothly behind the 11 orbital nodes
    const sCurveSvg = `
      <svg class="gm-scurve-svg" viewBox="0 0 600 1200" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="gmTrailGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${escHtml(game.color || accent)}" stop-opacity="0.72"/>
            <stop offset="70%" stop-color="${escHtml(accent)}" stop-opacity="0.5"/>
            <stop offset="100%" stop-color="#f59e0b" stop-opacity="0.88"/>
          </linearGradient>
        </defs>
        <path d="M 120 80 C 310 150, 490 210, 450 310 C 410 410, 120 450, 150 560 C 180 670, 480 690, 440 810 C 400 930, 180 960, 300 1120" fill="none" stroke="rgba(148,163,184,0.14)" stroke-width="14" stroke-linecap="round"/>
        <path d="M 120 80 C 310 150, 490 210, 450 310 C 410 410, 120 450, 150 560 C 180 670, 480 690, 440 810 C 400 930, 180 960, 300 1120" fill="none" stroke="url(#gmTrailGrad)" stroke-opacity="0.55" stroke-width="4" stroke-dasharray="14 10" stroke-linecap="round"/>
      </svg>
    `;

    return `
      <div class="gm-wrap">
        <div class="gm-map-hero" style="background:${gradBg}">
          <div class="gm-map-hero-info">
            <div class="gm-portal-emblem">${getGameSvg(game)}</div>
            <div style="min-width:0;">
              <h2>${escHtml(pickLang(game.title, lang))}</h2>
              <p>${escHtml(pickLang(game.subtitle, lang))}</p>
            </div>
          </div>
          <button type="button" class="gm-back-btn" data-game-action="back-hub">${L.back}</button>
        </div>

        <div class="gm-mode-orbs">${modeCards}</div>

        <div class="gm-unlock-pill">
          <div>
            <strong>${L.unlockLabel}</strong>
            <div style="font-size:0.76rem;color:var(--text-muted);">${L.unlockHint}</div>
          </div>
          <label class="gm-unlock-toggle">
            <input type="checkbox" data-game-action="toggle-unlock" ${gState.unlockedAll ? 'checked' : ''} />
            <span>${gState.unlockedAll ? L.unlocked : L.seq}</span>
          </label>
        </div>

        <div class="gm-scurve-map">
          ${sCurveSvg}
          <div class="gm-scurve-nodes">${journeyRows}</div>
        </div>
      </div>
    `;
  }

  function renderStageHtml(game, lang) {
    const round = runtime.currentRound;
    const activeModeId = runtime.dailyMode ? (runtime.dailyRounds[runtime.qIndex]?.mode || 'medium') : runtime.selectedMode;
    const modeCfg = MODES[activeModeId] || MODES.easy;
    const activeLvlNum = runtime.dailyMode ? (runtime.dailyRounds[runtime.qIndex]?.level || 1) : runtime.selectedLevel;
    const lvlDef = game.levels[activeLvlNum - 1] || game.levels[0];
    const wave = getWaveInfo();
    const heartsStr = '❤️'.repeat(runtime.hearts) + '🖤'.repeat(Math.max(0, runtime.maxHearts - runtime.hearts));

    const L = lang === 'en' ? {
      exit: 'Exit',
      hint: 'Hint',
      submit: 'Launch',
      next: 'Next Wave →',
      finish: 'See Summary →',
      insightOk: 'Target Locked — Why This Works',
      insightBad: 'Debrief — Concept Check',
      insightShield: 'Shield Absorbed Impact!',
      enterNum: 'Type number or fraction (e.g. -3/4)',
      combo: 'Combo',
      daily: 'Daily Gauntlet',
      freeze: 'Freeze',
      shield: 'Shield'
    } : {
      exit: 'Keluar',
      hint: 'Petunjuk',
      submit: 'Lancar',
      next: 'Gelombang Seterusnya →',
      finish: 'Lihat Rumusan →',
      insightOk: 'Sasaran Tepat — Kenapa Ini Betul',
      insightBad: 'Bedah Siasat — Semakan Konsep',
      insightShield: 'Perisai Menahan Impak!',
      enterNum: 'Taip nombor atau pecahan (cth. -3/4)',
      combo: 'Kombo',
      daily: 'Cabaran Harian',
      freeze: 'Beku',
      shield: 'Perisai'
    };

    const waveLabels = {
      warmup: lang === 'en' ? 'WARM-UP' : 'PEMANASAN',
      escalation: wave.golden ? (lang === 'en' ? '✨ GOLDEN ×2' : '✨ EMAS ×2') : (lang === 'en' ? 'ESCALATION' : 'ESKALASI'),
      gatekeeper: lang === 'en' ? 'GATEKEEPER' : 'PENJAGA',
      boss: lang === 'en' ? '👑 BOSS CITADEL' : '👑 KUBU BOS'
    };
    const waveCls = wave.golden ? 'gm-wave-golden' : (wave.phase === 'boss' ? 'gm-wave-boss' : 'gm-wave-chip');

    let controlsHtml = '';
    if (round.inputType === 'choice') {
      const keyLetters = ['A', 'B', 'C', 'D'];
      const btns = round.options.map((opt, idx) => {
        const isElim = runtime.eliminatedChoices.indexOf(idx) !== -1;
        let cls = 'gm-choice-btn';
        if (isElim) cls += ' eliminated';
        if (runtime.answered) {
          if (idx === round.answer) cls += ' correct';
          else if (runtime.lastResult && !runtime.lastResult.correct && !runtime.lastResult.shieldBlocked && runtime.lastChosenIdx === idx) cls += ' wrong';
          else if (runtime.lastResult && !runtime.lastResult.correct) cls += ' dimmed';
          else cls += ' dimmed';
        }
        return `<button type="button" class="${cls}" data-game-action="choice" data-choice-idx="${idx}" ${(runtime.answered || isElim) ? 'disabled' : ''}><span class="gm-keycap gm-kc-${idx % 4}">${keyLetters[idx] || idx + 1}</span><span class="gm-choice-lbl">${renderRich(opt)}</span></button>`;
      }).join('');
      controlsHtml = `<div class="gm-choices">${btns}</div>`;
    } else if (round.inputType === 'number') {
      controlsHtml = `
        <div class="gm-input-dock">
          <div class="gm-input-row">
            <input type="text" id="game-num-inp" class="gm-num-inp" inputmode="text" placeholder="${L.enterNum}" value="${runtime.answered ? escHtml(runtime.lastResult?.userDisplay || '') : ''}" ${runtime.answered ? 'disabled' : ''} />
            ${round.unit ? `<span style="font-weight:800;">${renderRich(round.unit)}</span>` : ''}
            <button type="button" class="gm-primary-btn" data-game-action="submit-number" ${runtime.answered ? 'disabled' : ''}>${L.submit} ▶</button>
          </div>
          <div class="gm-num-keys">
            <button type="button" class="gm-helper-key" data-game-action="num-key" data-key="-" ${runtime.answered ? 'disabled' : ''}>−</button>
            <button type="button" class="gm-helper-key" data-game-action="num-key" data-key="/" ${runtime.answered ? 'disabled' : ''}>/</button>
            <button type="button" class="gm-helper-key" data-game-action="num-key" data-key="." ${runtime.answered ? 'disabled' : ''}>.</button>
          </div>
        </div>
      `;
    } else if (round.inputType === 'slider') {
      const sl = round.slider;
      controlsHtml = `
        <div class="gm-slider-box">
          <div class="gm-slider-readout" id="game-slider-readout">${roundVal(runtime.sliderValue, 2)}${sl.unit ? ' ' + escHtml(sl.unit) : ''}</div>
          <input type="range" id="game-slider-inp" data-game-action="slider" min="${sl.min}" max="${sl.max}" step="${sl.step}" value="${runtime.sliderValue}" ${runtime.answered ? 'disabled' : ''} />
          <div class="gm-slider-tip">${lang === 'en' ? 'Drag the slider or directly on the arena canvas!' : 'Heret peluncur atau terus pada skrin arena!'}</div>
          <div style="text-align:center;">
            <button type="button" class="gm-primary-btn" data-game-action="submit-slider" ${runtime.answered ? 'disabled' : ''}>${L.submit} ▶</button>
          </div>
        </div>
      `;
    }

    let insightHtml = '';
    if (runtime.answered && runtime.lastResult) {
      const ok = runtime.lastResult.correct;
      const sh = runtime.lastResult.shieldBlocked;
      const errNames = {
        P: lang === 'en' ? '[P] Misconception' : '[P] Salah Faham Konsep',
        K: lang === 'en' ? '[K] Method Slip' : '[K] Silap Kaedah',
        J: lang === 'en' ? '[J] Careless Slip' : '[J] Kecuaian'
      };
      const isLast = runtime.hearts <= 0 || runtime.qIndex + 1 >= runtime.totalRounds;
      insightHtml = `
        <div class="gm-insight ${ok ? 'ok' : (sh ? 'shield' : 'bad')}">
          <div class="gm-insight-title">
            <span>${ok ? '✅ ' + L.insightOk : (sh ? '🛡️ ' + L.insightShield : '💡 ' + L.insightBad)}</span>
            ${(ok || sh) ? '' : `<span class="gm-err-badge">${escHtml(errNames[round.errorCode] || '[K]')}</span>`}
          </div>
          <div class="gm-insight-body">${renderRich(round.explain)}</div>
          <div style="text-align:right;">
            <button type="button" class="gm-primary-btn" data-game-action="next-round">${isLast ? L.finish : L.next}</button>
          </div>
        </div>
      `;
    }

    const timerPill = modeCfg.timeLimit > 0
      ? `<span class="gm-hud-pill ${runtime.freezeTimer > 0 ? 'timer-frozen' : (runtime.timeLeft <= 5 ? 'timer-low' : '')}" id="game-timer-pill">${runtime.freezeTimer > 0 ? '❄ ' + Math.ceil(runtime.freezeTimer) + 's · ' + runtime.timeLeft + 's' : '⏱ ' + runtime.timeLeft + 's'}</span>`
      : '';

    let comboPill = '';
    if (runtime.hyper) comboPill = `<span class="gm-hud-pill hyper-badge">💠 HYPER ×3</span>`;
    else if (runtime.fever) comboPill = `<span class="gm-hud-pill fever-badge">⚡ FEVER ×2</span>`;
    else if (runtime.combo >= ON_FIRE_THRESHOLD) comboPill = `<span class="gm-hud-pill fire-badge">🔥 ON FIRE ×${runtime.combo}</span>`;
    else if (runtime.combo === 1) comboPill = `<span class="gm-hud-pill">${L.combo} ×1</span>`;

    const feverPct = Math.max(0, Math.min(1, runtime.hyper ? 1 : runtime.combo / HYPER_THRESHOLD));
    const coachMood = runtime.answered
      ? (runtime.lastResult?.correct ? (runtime.fever ? 'fever' : 'happy') : 'oops')
      : (runtime.hyper || runtime.fever ? 'fever' : (wave.phase === 'boss' ? 'boss' : 'curious'));

    const shellCls = 'gm-arena-shell'
      + (runtime.hyper ? ' hyper-on' : (runtime.fever ? ' fever-on' : ''))
      + (runtime.freezeTimer > 0 ? ' frozen-on' : '');

    return `
      <div class="gm-wrap">
        <div class="${shellCls}">
          ${runtime.tuitionReturn && runtime.tuitionReturn.chapId ? `
            <div class="tc-game-return-bar">
              <span>🎯 ${lang === 'en' ? 'Tuition Class Mission Active' : 'Misi Kelas Tuisyen Aktif'}</span>
              <button type="button" class="btn btn-primary btn-sm" data-tuition-return-class="${escHtml(runtime.tuitionReturn.chapId)}">← ${lang === 'en' ? 'Return to Class Beat 4' : 'Kembali ke Kelas (Langkah 4)'}</button>
            </div>
          ` : ''}
          <div class="gm-hud-capsule">
            <div class="gm-hud-group">
              <button type="button" class="gm-hud-btn" data-game-action="exit-stage">← ${L.exit}</button>
              ${runtime.dailyMode ? `<span class="gm-hud-pill daily-badge">⚡ ${L.daily}</span>` : ''}
              <span class="gm-hud-pill ${waveCls}">${waveLabels[wave.phase]}</span>
              <span class="gm-hud-pill">L${activeLvlNum}: ${escHtml(pickLang(lvlDef.title, lang))}</span>
            </div>
            <div class="gm-hud-group">
              <span class="gm-hud-pill" aria-label="hearts">${heartsStr}</span>
              <span class="gm-hud-pill">${runtime.qIndex + 1}/${runtime.totalRounds}</span>
              ${timerPill}
              <span class="gm-hud-pill">🏆 ${runtime.score}</span>
              ${runtime.shieldArmed ? `<span class="gm-hud-pill shield-badge">🛡️ ON</span>` : ''}
              ${comboPill}
            </div>
          </div>

          <div class="gm-toolbar-strip">
            <div class="gm-gadgets-row">
              <button type="button" class="gm-hud-btn gadget-btn" data-game-action="gadget-5050" ${(runtime.used5050 || runtime.answered) ? 'disabled' : ''}>50/50</button>
              <button type="button" class="gm-hud-btn gadget-btn ${runtime.freezeTimer > 0 ? 'armed' : ''}" data-game-action="gadget-freeze" ${(runtime.usedFreeze || runtime.answered) ? 'disabled' : ''}>❄ ${L.freeze}</button>
              <button type="button" class="gm-hud-btn gadget-btn ${runtime.shieldArmed ? 'armed' : ''}" data-game-action="gadget-shield" ${(runtime.usedShield || runtime.shieldArmed || runtime.answered) ? 'disabled' : ''}>🛡️ ${L.shield}</button>
            </div>
            <div class="gm-hud-group">
              <button type="button" class="gm-hud-btn ${runtime.autoAdvance ? 'active' : ''}" data-game-action="toggle-auto" title="${lang === 'en' ? 'Auto-advance' : 'Lompat automatik'}">⚡${runtime.autoAdvance ? ' On' : ''}</button>
              <button type="button" class="gm-hud-btn ${runtime.showHint ? 'active' : ''}" data-game-action="toggle-hint" title="${L.hint}">💡</button>
              <button type="button" class="gm-hud-btn ${synth.bgmOn ? 'active' : ''}" data-game-action="toggle-bgm" title="BGM">🎵</button>
              <button type="button" class="gm-hud-btn" data-game-action="toggle-mute" title="Audio">${synth.muted ? '🔇' : '🔊'}</button>
            </div>
          </div>

          <div class="gm-fever-track" title="${lang === 'en' ? '2: On Fire · 3: Fever ×2 · 5: Hyperdrive ×3 + Shield!' : '2: Membara · 3: Fever ×2 · 5: Hyperdrive ×3 + Perisai!'}">
            <div class="gm-fever-fill" style="transform:scaleX(${feverPct.toFixed(2)})"></div>
          </div>

          <div class="gm-canvas-box">
            <canvas id="game-stage-canvas"></canvas>
          </div>

          <div class="gm-coach-row">
            <div class="gm-coach-avatar mood-${coachMood}">${coachAvatarSvg(coachMood)}</div>
            <div class="gm-prompt">${renderRich(round.prompt)}</div>
          </div>

          ${runtime.showHint ? `<div class="gm-hint-box"><strong>💡 ${L.hint}:</strong> ${renderRich(round.hint)}${runtime.bracketHint ? `<div style="margin-top:4px;font-weight:800;color:#fde047;">${escHtml(runtime.bracketHint)}</div>` : ''}</div>` : ''}

          <div class="gm-action-dock">${controlsHtml}</div>
          ${insightHtml}
        </div>
      </div>
    `;
  }

  function renderSummaryHtml(game, lang) {
    const s = runtime.summary || { won: false, stars: 0, xpEarned: 0, accuracy: 0 };
    const L = lang === 'en' ? {
      winTitle: s.daily ? 'Daily Gauntlet Cleared!' : 'World Stage Cleared!',
      loseTitle: 'Hearts Depleted — Try Again!',
      score: 'Score',
      acc: 'Accuracy',
      combo: 'Max Combo',
      xp: 'XP Earned',
      nextMode: 'Next Mode',
      nextLevel: 'Next Level →',
      replay: 'Replay',
      map: 'Journey Map',
      hub: 'All Worlds'
    } : {
      winTitle: s.daily ? 'Cabaran Harian Selesai!' : 'Tahap Dunia Berjaya!',
      loseTitle: 'Nyawa Tamat — Cuba Lagi!',
      score: 'Skor',
      acc: 'Ketepatan',
      combo: 'Kombo Maks',
      xp: 'XP Diperoleh',
      nextMode: 'Mod Seterusnya',
      nextLevel: 'Level Seterusnya →',
      replay: 'Main Semula',
      map: 'Peta Perjalanan',
      hub: 'Semua Dunia'
    };

    const animStars = [0, 1, 2].map((i) => {
      const lit = i < s.stars;
      return `<span class="gm-star-anim" style="animation-delay:${(i * 0.14).toFixed(2)}s;color:${lit ? '#f59e0b' : 'var(--border)'}">${lit ? '★' : '☆'}</span>`;
    }).join('');
    const badges = [];
    if (s.daily && s.won) badges.push(lang === 'en' ? '⚡ DAILY CHAMPION' : '⚡ JUARA HARIAN');
    if (s.won && runtime.wrongCount === 0) badges.push(lang === 'en' ? '🎯 PERFECT RUN' : '🎯 SEMPURNA 100%');
    if (runtime.maxCombo >= HYPER_THRESHOLD) badges.push('💠 HYPERDRIVE MASTER');
    else if (runtime.maxCombo >= FEVER_THRESHOLD) badges.push('⚡ FEVER MASTER');
    if (!s.daily && s.won && runtime.selectedLevel === LEVELS_PER_GAME) badges.push(lang === 'en' ? '👑 CITADEL SLAYER' : '👑 PENAKLUK KUBU');
    const badgesHtml = badges.length
      ? `<div class="gm-badges-row">${badges.map((b) => `<span class="gm-ach-badge">${b}</span>`).join('')}</div>`
      : '';

    const subtitle = s.daily
      ? (lang === 'en' ? 'Daily Mastery Gauntlet · ' : 'Cabaran Harian · ') + runtime.dailyDateKey
      : (escHtml(pickLang(game.title, lang)) + ' · Level ' + runtime.selectedLevel + ' (' + escHtml(MODES[runtime.selectedMode].label[lang]) + ')');

    return `
      <div class="gm-wrap">
        <div class="gm-summary">
          <div style="font-size:0.85rem;font-weight:800;color:var(--text-muted);">${subtitle}</div>
          <h2 style="margin:0;font-size:1.55rem;font-weight:800;">${s.won ? '🎉 ' + L.winTitle : L.loseTitle}</h2>
          <div class="gm-summary-stars">${animStars}</div>
          ${badgesHtml}
          <div class="gm-summary-grid">
            <div class="gm-summary-stat"><strong>${runtime.score}</strong><span>${L.score}</span></div>
            <div class="gm-summary-stat"><strong>${s.accuracy}%</strong><span>${L.acc}</span></div>
            <div class="gm-summary-stat"><strong>×${runtime.maxCombo}</strong><span>${L.combo}</span></div>
            <div class="gm-summary-stat"><strong>+${s.xpEarned}</strong><span>${L.xp}</span></div>
          </div>
          <div class="gm-actions">
            ${runtime.tuitionReturn && runtime.tuitionReturn.chapId ? `<button type="button" class="gm-primary-btn" data-tuition-return-class="${escHtml(runtime.tuitionReturn.chapId)}">🎯 ${lang === 'en' ? 'Continue to Exit Ticket (Beat 4) →' : 'Terus ke Tiket Keluar (Langkah 4) →'}</button>` : ''}
            ${s.nextMode ? `<button type="button" class="gm-primary-btn" data-game-action="play-next-mode">${L.nextMode} (${MODES[s.nextMode].label[lang]})</button>` : ''}
            ${s.nextLevel ? `<button type="button" class="gm-primary-btn" data-game-action="play-next-level">${L.nextLevel}</button>` : ''}
            <button type="button" class="gm-back-btn" data-game-action="replay-level">🔄 ${L.replay}</button>
            ${s.daily
              ? `<button type="button" class="gm-back-btn" data-game-action="back-hub">🗺️ ${L.hub}</button>`
              : `<button type="button" class="gm-back-btn" data-game-action="back-map">🗺️ ${L.map}</button>`}
          </div>
        </div>
      </div>
    `;
  }

  function rerender() {
    if (!runtime.container) return;
    renderGamesView(runtime.container, runtime.stateRef, runtime.helpersRef);
  }

  function attachCanvasPointers(canvas, game) {
    if (!canvas || typeof canvas.addEventListener !== 'function') return;
    if (typeof runtime.pointerCleanup === 'function') {
      try { runtime.pointerCleanup(); } catch (e) {}
      runtime.pointerCleanup = null;
    }

    let dragging = false;

    const getLocalPos = (ev) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: (ev.clientX || 0) - rect.left,
        y: (ev.clientY || 0) - rect.top,
        w: Math.max(1, rect.width),
        h: Math.max(1, rect.height)
      };
    };

    const hitTargetIdx = (px, py) => {
      if (!runtime.currentRound || runtime.currentRound.inputType !== 'choice') return -1;
      for (let i = 0; i < runtime.canvasTargets.length; i++) {
        const tg = runtime.canvasTargets[i];
        const ci = tg.idx !== undefined ? tg.idx : i;
        if (runtime.eliminatedChoices.indexOf(ci) !== -1) continue;
        const hitR = (tg.r || 26) + 14;
        if (Math.hypot(px - tg.x, py - tg.y) <= hitR) return ci;
      }
      return -1;
    };

    const applySliderPointer = (px, py, w, h) => {
      if (runtime.answered || runtime.launching || !runtime.currentRound || runtime.currentRound.inputType !== 'slider' || !runtime.currentRound.slider) return;
      const sl = runtime.currentRound.slider;
      let rawVal = NaN;
      if (game && typeof game.pointerToSlider === 'function') {
        try {
          rawVal = Number(game.pointerToSlider(px, py, w, h, sl, runtime.currentRound.visual || {}));
        } catch (e) { rawVal = NaN; }
      }
      if (!Number.isFinite(rawVal)) {
        const pad = 28;
        const frac = Math.max(0, Math.min(1, (px - pad) / Math.max(1, w - pad * 2)));
        rawVal = sl.min + frac * (sl.max - sl.min);
      }
      const snapped = Math.round(rawVal / sl.step) * sl.step;
      const clamped = Math.max(sl.min, Math.min(sl.max, roundVal(snapped, 2)));
      if (clamped !== runtime.sliderValue) {
        runtime.sliderValue = clamped;
        const slInp = typeof document !== 'undefined' ? document.getElementById('game-slider-inp') : null;
        if (slInp) slInp.value = String(clamped);
        const readout = typeof document !== 'undefined' ? document.getElementById('game-slider-readout') : null;
        if (readout) readout.textContent = roundVal(clamped, 2) + (sl.unit ? ' ' + sl.unit : '');
        const norm = (clamped - sl.min) / Math.max(0.001, sl.max - sl.min);
        synth.play('sliderTick', Math.round(norm * 12), (norm - 0.5) * 0.8);
      }
    };

    const onDown = (ev) => {
      if (runtime.answered || runtime.launching || !runtime.currentRound) return;
      const pos = getLocalPos(ev);
      if (runtime.currentRound.inputType === 'choice') {
        const idx = hitTargetIdx(pos.x, pos.y);
        if (idx >= 0) {
          synth.ensure();
          triggerSubmission(idx, false, idx);
        }
        return;
      }
      if (runtime.currentRound.inputType === 'slider') {
        dragging = true;
        applySliderPointer(pos.x, pos.y, pos.w, pos.h);
      }
    };

    const onMove = (ev) => {
      const pos = getLocalPos(ev);
      if (runtime.currentRound && runtime.currentRound.inputType === 'slider') {
        if (canvas.style) canvas.style.cursor = 'ew-resize';
        if (dragging) applySliderPointer(pos.x, pos.y, pos.w, pos.h);
        return;
      }
      if (runtime.currentRound && runtime.currentRound.inputType === 'choice' && !runtime.answered) {
        const idx = hitTargetIdx(pos.x, pos.y);
        runtime.hoveredTarget = idx;
        if (canvas.style) canvas.style.cursor = idx >= 0 ? 'pointer' : 'default';
      } else {
        runtime.hoveredTarget = -1;
        if (canvas.style) canvas.style.cursor = 'default';
      }
    };

    const onUp = () => { dragging = false; };
    const onLeave = () => { runtime.hoveredTarget = -1; };

    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerleave', onLeave);
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('pointerup', onUp);
    }

    runtime.pointerCleanup = () => {
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerleave', onLeave);
      if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
        window.removeEventListener('pointerup', onUp);
      }
    };
  }

  function renderGamesView(container, state, helpers) {
    if (!container) return;
    runtime.container = container;
    runtime.stateRef = state || {};
    runtime.helpersRef = helpers || {};
    syncAudioPrefsFromState(runtime.stateRef);

    const lang = runtime.helpersRef.lang === 'en' ? 'en' : 'bm';
    let root = container.querySelector ? container.querySelector('#games-root') : null;
    if (!root && typeof document !== 'undefined') {
      root = document.createElement('div');
      root.id = 'games-root';
      container.innerHTML = '';
      container.appendChild(root);
    }
    const target = root || container;

    const game = getActiveGame();
    if (runtime.view === 'map' && game) {
      unmount();
      target.innerHTML = renderMapHtml(runtime.stateRef, game, lang);
    } else if (runtime.view === 'stage' && game && runtime.currentRound) {
      target.innerHTML = renderStageHtml(game, lang);
      const canvas = target.querySelector ? target.querySelector('#game-stage-canvas') : null;
      if (canvas && typeof canvas.getContext === 'function') {
        runtime.canvas = canvas;
        runtime.ctx = canvas.getContext('2d');
        attachCanvasPointers(canvas, game);
        startCanvasLoop();
      }
      if (!runtime.answered && runtime.currentRound.inputType === 'number') {
        scheduleTimeout(() => {
          const inp = typeof document !== 'undefined' ? document.getElementById('game-num-inp') : null;
          if (inp && typeof inp.focus === 'function') inp.focus();
        }, 40);
      }
    } else if (runtime.view === 'summary' && game) {
      unmount();
      target.innerHTML = renderSummaryHtml(game, lang);
    } else {
      runtime.view = 'hub';
      unmount();
      target.innerHTML = renderHubHtml(runtime.stateRef, lang);
    }
  }

  function handleClick(e, state, helpers) {
    if (state) runtime.stateRef = state;
    if (helpers) runtime.helpersRef = helpers;
    const btn = e && e.target && typeof e.target.closest === 'function' ? e.target.closest('[data-game-action]') : null;
    if (!btn) return false;
    const action = btn.getAttribute('data-game-action');
    if (action === 'toggle-unlock' || action === 'slider') return false;

    const gState = ensureGamesState(runtime.stateRef);
    synth.ensure();
    switch (action) {
      case 'filter-form':
        runtime.formFilter = btn.getAttribute('data-form') || 'all';
        synth.play('tap');
        rerender();
        return true;
      case 'select-trail': {
        const trId = btn.getAttribute('data-trail');
        const tr = TRAILS.find((t) => t.id === trId);
        const stats = games.getOverallStats(runtime.stateRef);
        if (tr && stats.earnedStars >= tr.stars) {
          gState.trail = tr.id;
          safeStorageSet(PREF_TRAIL_KEY, tr.id);
          runtime.helpersRef?.saveState?.(runtime.stateRef);
          synth.play('gadget');
          rerender();
        }
        return true;
      }
      case 'start-daily':
        synth.play('tap');
        startDailyGauntlet();
        return true;
      case 'open-game':
        runtime.selectedGameId = btn.getAttribute('data-game-id');
        runtime.dailyMode = false;
        runtime.view = 'map';
        synth.play('tap');
        rerender();
        scrollViewTop();
        return true;
      case 'back-hub':
        unmount();
        runtime.dailyMode = false;
        runtime.view = 'hub';
        synth.play('tap');
        rerender();
        return true;
      case 'back-map':
        unmount();
        runtime.dailyMode = false;
        runtime.view = 'map';
        synth.play('tap');
        rerender();
        return true;
      case 'exit-stage':
        unmount();
        if (runtime.dailyMode) {
          runtime.dailyMode = false;
          runtime.view = 'hub';
        } else {
          runtime.view = 'map';
        }
        synth.play('tap');
        rerender();
        return true;
      case 'select-mode':
        runtime.selectedMode = btn.getAttribute('data-mode') || 'easy';
        synth.play('tap');
        rerender();
        return true;
      case 'start-level': {
        const lvl = Number(btn.getAttribute('data-level')) || 1;
        if (!isLevelUnlocked(runtime.stateRef, runtime.selectedGameId, lvl)) return true;
        synth.play('tap');
        startLevel(runtime.selectedGameId, lvl, runtime.selectedMode, false);
        return true;
      }
      case 'choice':
        triggerSubmission(btn.getAttribute('data-choice-idx'), false, Number(btn.getAttribute('data-choice-idx')));
        return true;
      case 'num-key': {
        const k = btn.getAttribute('data-key') || '';
        const inp = typeof document !== 'undefined' ? document.getElementById('game-num-inp') : null;
        if (inp && !runtime.answered) {
          inp.value = String(inp.value || '') + k;
          if (typeof inp.focus === 'function') inp.focus();
          synth.play('tap');
        }
        return true;
      }
      case 'submit-number': {
        const inp = typeof document !== 'undefined' ? document.getElementById('game-num-inp') : null;
        triggerSubmission(inp ? inp.value : '', false);
        return true;
      }
      case 'submit-slider':
        triggerSubmission(runtime.sliderValue, false);
        return true;
      case 'gadget-5050':
        activate5050();
        return true;
      case 'gadget-freeze':
        activateFreeze();
        return true;
      case 'gadget-shield':
        activateShield();
        return true;
      case 'toggle-auto':
        runtime.autoAdvance = !runtime.autoAdvance;
        synth.play('tap');
        rerender();
        return true;
      case 'toggle-hint':
        runtime.showHint = !runtime.showHint;
        synth.play('tap');
        rerender();
        return true;
      case 'toggle-bgm':
        synth.bgmOn = !synth.bgmOn;
        gState.bgmOn = synth.bgmOn;
        safeStorageSet(PREF_BGM_KEY, synth.bgmOn ? '1' : '0');
        runtime.helpersRef?.saveState?.(runtime.stateRef);
        if (synth.bgmOn && !synth.muted && runtime.view === 'stage') {
          synth.startBgm(() => (runtime.hyper ? 2 : (runtime.fever ? 1 : 0)));
        } else {
          synth.stopBgm();
        }
        rerender();
        return true;
      case 'toggle-mute':
        synth.muted = !synth.muted;
        gState.muted = synth.muted;
        safeStorageSet(PREF_MUTE_KEY, synth.muted ? '1' : '0');
        runtime.helpersRef?.saveState?.(runtime.stateRef);
        if (synth.muted) synth.stopBgm();
        else if (synth.bgmOn && runtime.view === 'stage') {
          synth.startBgm(() => (runtime.hyper ? 2 : (runtime.fever ? 1 : 0)));
        }
        rerender();
        return true;
      case 'next-round':
        synth.play('tap');
        advanceAfterInsight();
        return true;
      case 'replay-level':
        if (runtime.dailyMode) startDailyGauntlet();
        else startLevel(runtime.selectedGameId, runtime.selectedLevel, runtime.selectedMode, true);
        return true;
      case 'play-next-mode':
        if (runtime.summary?.nextMode) {
          startLevel(runtime.selectedGameId, runtime.selectedLevel, runtime.summary.nextMode, false);
        }
        return true;
      case 'play-next-level':
        if (runtime.summary?.nextLevel) {
          startLevel(runtime.selectedGameId, runtime.summary.nextLevel, runtime.selectedMode, false);
        }
        return true;
      default:
        return false;
    }
  }

  function handleInput(e, state, helpers) {
    if (state) runtime.stateRef = state;
    if (helpers) runtime.helpersRef = helpers;
    const el = e && e.target;
    if (!el || typeof el.getAttribute !== 'function') return false;
    const action = el.getAttribute('data-game-action');
    if (action === 'toggle-unlock') {
      const gState = ensureGamesState(runtime.stateRef);
      gState.unlockedAll = Boolean(el.checked);
      runtime.helpersRef?.saveState?.(runtime.stateRef);
      rerender();
      return true;
    }
    if (action === 'slider') {
      runtime.sliderValue = Number(el.value);
      const readout = typeof document !== 'undefined' ? document.getElementById('game-slider-readout') : null;
      if (readout && runtime.currentRound?.slider) {
        const unit = runtime.currentRound.slider.unit;
        readout.textContent = roundVal(runtime.sliderValue, 2) + (unit ? ' ' + unit : '');
      }
      return true;
    }
    return false;
  }

  function handleKeydown(e, state, helpers) {
    if (state) runtime.stateRef = state;
    if (helpers) runtime.helpersRef = helpers;
    if (!e || e.ctrlKey || e.metaKey || e.altKey) return false;
    const key = e.key;

    if (runtime.view === 'map' && key === 'Escape') {
      unmount();
      runtime.view = 'hub';
      rerender();
      return true;
    }
    if (runtime.view !== 'stage' || !runtime.currentRound) return false;

    const activeTag = (typeof document !== 'undefined' && document.activeElement && document.activeElement.tagName) ? document.activeElement.tagName.toLowerCase() : '';
    const typingInNum = activeTag === 'input' && document.activeElement.id === 'game-num-inp';

    if (key === 'Escape') {
      unmount();
      if (runtime.dailyMode) {
        runtime.dailyMode = false;
        runtime.view = 'hub';
      } else {
        runtime.view = 'map';
      }
      rerender();
      return true;
    }

    if (key === 'Enter') {
      if (runtime.answered) {
        advanceAfterInsight();
        return true;
      }
      if (runtime.currentRound.inputType === 'number') {
        const inp = typeof document !== 'undefined' ? document.getElementById('game-num-inp') : null;
        if (inp) {
          triggerSubmission(inp.value, false);
          return true;
        }
      } else if (runtime.currentRound.inputType === 'slider') {
        triggerSubmission(runtime.sliderValue, false);
        return true;
      }
    }

    if (typingInNum) return false;

    if (key === 'h' || key === 'H') {
      runtime.showHint = !runtime.showHint;
      rerender();
      return true;
    }
    if (key === 'm' || key === 'M') {
      const gState = ensureGamesState(runtime.stateRef);
      synth.muted = !synth.muted;
      gState.muted = synth.muted;
      safeStorageSet(PREF_MUTE_KEY, synth.muted ? '1' : '0');
      runtime.helpersRef?.saveState?.(runtime.stateRef);
      if (synth.muted) synth.stopBgm();
      else if (synth.bgmOn) synth.startBgm(() => (runtime.hyper ? 2 : (runtime.fever ? 1 : 0)));
      rerender();
      return true;
    }

    if (!runtime.answered && !runtime.launching && runtime.currentRound.inputType === 'slider' && runtime.currentRound.slider && (key === 'ArrowLeft' || key === 'ArrowRight')) {
      const sl = runtime.currentRound.slider;
      const delta = key === 'ArrowRight' ? sl.step : -sl.step;
      const next = Math.max(sl.min, Math.min(sl.max, roundVal(runtime.sliderValue + delta, 2)));
      runtime.sliderValue = next;
      const slInp = typeof document !== 'undefined' ? document.getElementById('game-slider-inp') : null;
      if (slInp) slInp.value = String(next);
      const readout = typeof document !== 'undefined' ? document.getElementById('game-slider-readout') : null;
      if (readout) readout.textContent = roundVal(next, 2) + (sl.unit ? ' ' + sl.unit : '');
      synth.play('sliderTick', 6);
      return true;
    }

    if (!runtime.answered && !runtime.launching && runtime.currentRound.inputType === 'choice' && ['1', '2', '3', '4'].indexOf(key) !== -1) {
      const idx = Number(key) - 1;
      if (idx < runtime.currentRound.options.length && runtime.eliminatedChoices.indexOf(idx) === -1) {
        triggerSubmission(idx, false, idx);
        return true;
      }
    }
    return false;
  }

  const games = {
    registry: [],
    modes: MODES,
    _util: {
      makeRng,
      pickLang,
      roundVal,
      makeChoices,
      numChoices,
      stripTexForCanvas,
      draw
    },
    register(def) {
      if (!def || typeof def !== 'object') throw new Error('Invalid game definition');
      if (!def.id || !def.title || !Array.isArray(def.levels) || def.levels.length !== LEVELS_PER_GAME) {
        throw new Error('Game "' + (def.id || 'unknown') + '" must have id, title, and exactly 11 levels');
      }
      if (typeof def.drawScene !== 'function') {
        throw new Error('Game "' + def.id + '" must provide drawScene()');
      }
      const existing = this.registry.findIndex((g) => g.id === def.id);
      if (existing >= 0) this.registry[existing] = def;
      else this.registry.push(def);
      return def;
    },
    unmount,
    resetToHub() {
      unmount();
      runtime.dailyMode = false;
      runtime.tuitionReturn = null;
      runtime.view = 'hub';
      runtime.selectedGameId = null;
      runtime.summary = null;
    },
    launchMission(gameId, levelNum, mode, state, helpers, onReturnMeta) {
      unmount();
      runtime.stateRef = state;
      runtime.helpersRef = helpers;
      runtime.tuitionReturn = onReturnMeta && onReturnMeta.chapId ? {
        chapId: String(onReturnMeta.chapId),
        label: onReturnMeta.label ? String(onReturnMeta.label) : ''
      } : null;
      const safeLvl = Math.max(1, Math.min(LEVELS_PER_GAME, Number(levelNum) || 1));
      startLevel(gameId, safeLvl, MODES[mode] ? mode : 'easy', false);
    },
    clearTuitionReturn() {
      runtime.tuitionReturn = null;
    },
    generateRound(gameId, levelNum, mode, lang, roundIndex) {
      const game = getGameById(gameId);
      if (!game) throw new Error('Unknown gameId: ' + gameId);
      return buildRound(game, levelNum, mode, lang, roundIndex || 0, 0);
    },
    getOverallStats(state) {
      ensureGamesState(state);
      let clearedModeLevels = 0;
      let earnedStars = 0;
      const perGame = this.registry.map((g) => {
        let clearedLevels = 0;
        let gameClearedModes = 0;
        let easyStars = 0;
        let mediumStars = 0;
        let hardStars = 0;
        for (let lv = 1; lv <= LEVELS_PER_GAME; lv++) {
          const eS = getStars(state, g.id, lv, 'easy');
          const mS = getStars(state, g.id, lv, 'medium');
          const hS = getStars(state, g.id, lv, 'hard');
          easyStars += eS;
          mediumStars += mS;
          hardStars += hS;
          if (eS > 0) gameClearedModes++;
          if (mS > 0) gameClearedModes++;
          if (hS > 0) gameClearedModes++;
          if (eS > 0 || mS > 0 || hS > 0) clearedLevels++;
        }
        const gEarned = easyStars + mediumStars + hardStars;
        clearedModeLevels += gameClearedModes;
        earnedStars += gEarned;
        return {
          id: g.id,
          form: g.form,
          totalLevels: LEVELS_PER_GAME,
          clearedLevels,
          clearedModeLevels: gameClearedModes,
          easyStars,
          mediumStars,
          hardStars,
          earnedStars: gEarned,
          maxStars: LEVELS_PER_GAME * MODE_ORDER.length * 3
        };
      });
      const totalGames = Math.max(TOTAL_EXPECTED_GAMES, this.registry.length);
      return {
        totalGames,
        totalLevels: totalGames * LEVELS_PER_GAME,
        totalModeLevels: totalGames * LEVELS_PER_GAME * MODE_ORDER.length,
        clearedModeLevels,
        totalStars: totalGames * LEVELS_PER_GAME * MODE_ORDER.length * 3,
        earnedStars,
        perGame
      };
    },
    renderGamesView,
    handleClick,
    handleInput,
    handleKeydown
  };

  App.games = games;
})(window.AddMathApp);
