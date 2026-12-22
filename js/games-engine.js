/**
 * AddMath Mudah — Vanilla Canvas 2D Game Engine (v4.0)
 * Pure zero-build IIFE attaching to window.AddMathApp.games
 * Supports 7 games x 11 levels x 3 modes, lazy Web Audio synth, deterministic round generation.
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
        bm: '3 nyawa · Bonus kombo · Nilai bercampur',
        en: '3 hearts · Combo bonus · Mixed values'
      },
      badgeClass: 'gm-mode-medium'
    },
    hard: {
      id: 'hard',
      hearts: 2,
      rounds: 5,
      timeLimit: 20,
      xpMult: 2,
      guide: false,
      label: { bm: 'Sukar', en: 'Hard' },
      rule: {
        bm: '2 nyawa · 20s/soalan bonus laju · 2× XP',
        en: '2 hearts · 20s/question speed bonus · 2× XP'
      },
      badgeClass: 'gm-mode-hard'
    }
  };

  const MODE_ORDER = ['easy', 'medium', 'hard'];
  const TOTAL_EXPECTED_GAMES = 7;
  const LEVELS_PER_GAME = 11;
  const MAX_PARTICLES = 48;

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

  // Lazy Web Audio API synth (no external audio files)
  const synth = {
    ctx: null,
    muted: false,
    ensure() {
      if (this.muted || typeof window === 'undefined') return null;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!this.ctx) {
        try {
          this.ctx = new AC();
        } catch (e) {
          return null;
        }
      }
      if (this.ctx && this.ctx.state === 'suspended' && typeof this.ctx.resume === 'function') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    },
    tone(freq, dur, type, gainVal, delay) {
      const ctx = this.ensure();
      if (!ctx) return;
      try {
        const now = ctx.currentTime + (delay || 0);
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = type || 'sine';
        osc.frequency.setValueAtTime(freq, now);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.exponentialRampToValueAtTime(gainVal || 0.08, now + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + dur + 0.02);
      } catch (e) {
        // Ignore audio errors on restricted environments
      }
    },
    play(kind) {
      if (this.muted) return;
      switch (kind) {
        case 'tap':
          this.tone(520, 0.06, 'triangle', 0.04, 0);
          break;
        case 'correct':
          this.tone(523.25, 0.12, 'triangle', 0.08, 0);
          this.tone(659.25, 0.14, 'triangle', 0.08, 0.08);
          this.tone(783.99, 0.22, 'sine', 0.09, 0.16);
          break;
        case 'combo':
          this.tone(587.33, 0.1, 'triangle', 0.08, 0);
          this.tone(783.99, 0.1, 'triangle', 0.08, 0.07);
          this.tone(1046.5, 0.24, 'sine', 0.09, 0.14);
          break;
        case 'wrong':
          this.tone(220, 0.14, 'sawtooth', 0.04, 0);
          this.tone(165, 0.2, 'sawtooth', 0.04, 0.1);
          break;
        case 'tick':
          this.tone(880, 0.04, 'square', 0.025, 0);
          break;
        case 'win':
          this.tone(523.25, 0.12, 'triangle', 0.08, 0);
          this.tone(659.25, 0.12, 'triangle', 0.08, 0.1);
          this.tone(783.99, 0.12, 'triangle', 0.08, 0.2);
          this.tone(1046.5, 0.35, 'sine', 0.1, 0.3);
          break;
        case 'lose':
          this.tone(330, 0.16, 'triangle', 0.06, 0);
          this.tone(261.63, 0.18, 'triangle', 0.06, 0.14);
          this.tone(196, 0.28, 'sine', 0.06, 0.28);
          break;
        default:
          break;
      }
    }
  };

  // Shared drawing helpers for Canvas 2D packs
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
      const rr = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + rr, y);
      ctx.arcTo(x + w, y, x + w, y + h, rr);
      ctx.arcTo(x + w, y + h, x, y + h, rr);
      ctx.arcTo(x, y + h, x, y, rr);
      ctx.arcTo(x, y, x + w, y, rr);
      ctx.closePath();
    },
    grid(ctx, w, h, ox, oy, scale, color) {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      for (let x = ox % scale; x < w; x += scale) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = oy % scale; y < h; y += scale) {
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
      // arrows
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
      const tw = ctx.measureText(text).width;
      const pw = tw + 14;
      const ph = 22;
      draw.roundRect(ctx, x, y, pw, ph, 11);
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.fillStyle = fg;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, x + 7, y + ph / 2 + 0.5);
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
    }
  };

  // Internal runtime state (single canvas, clean unmount)
  const runtime = {
    view: 'hub', // 'hub' | 'map' | 'stage' | 'summary'
    formFilter: 'all', // 'all' | '4' | '5'
    selectedGameId: null,
    selectedMode: 'easy',
    selectedLevel: 1,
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
    lastResult: null, // { correct, userDisplay, errorCode }
    showHint: false,
    timeLeft: 0,
    currentRound: null,
    sliderValue: 0,
    lastMissedCode: null,
    summary: null, // { won, stars, xpEarned, accuracy, nextMode, nextLevel }
    // Loop & resources
    container: null,
    canvas: null,
    ctx: null,
    rafId: null,
    timerId: null,
    timeouts: [],
    lastTime: 0,
    elapsed: 0,
    shake: 0,
    flashColor: '',
    flashAlpha: 0,
    particles: [],
    helpersRef: null,
    stateRef: null
  };

  function injectStyles() {
    if (typeof document === 'undefined' || !document.head) return;
    if (document.getElementById('games-engine-styles')) return;
    const style = document.createElement('style');
    style.id = 'games-engine-styles';
    style.textContent = `
      .gm-wrap { display: flex; flex-direction: column; gap: 16px; max-width: 100%; min-width: 0; }
      .gm-hero { background: var(--surface); border: 1px solid var(--border); border-radius: 16px; padding: 18px; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 14px; }
      .gm-hero h2 { font-size: 1.25rem; font-weight: 800; margin: 0 0 4px; color: var(--text); }
      .gm-hero p { margin: 0; font-size: 0.88rem; color: var(--text-muted); }
      .gm-stats-row { display: flex; flex-wrap: wrap; gap: 10px; font-variant-numeric: tabular-nums; }
      .gm-stat-chip { background: var(--surface-alt); border: 1px solid var(--border); border-radius: 12px; padding: 8px 12px; font-size: 0.8rem; font-weight: 700; display: inline-flex; flex-direction: column; min-width: 82px; }
      .gm-stat-chip strong { font-size: 1.05rem; color: var(--primary); }
      .gm-filters { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
      .gm-pill { min-height: 44px; padding: 8px 16px; border-radius: 999px; border: 1px solid var(--border); background: var(--surface); color: var(--text); font-weight: 700; font-size: 0.85rem; cursor: pointer; transition: background-color 0.15s, border-color 0.15s, transform 0.12s; }
      .gm-pill:hover { border-color: var(--primary); }
      .gm-pill.active { background: var(--primary); border-color: var(--primary); color: #fff; }
      .gm-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 14px; }
      .gm-card { background: var(--surface); border: 1px solid var(--border); border-radius: 16px; padding: 16px; display: flex; flex-direction: column; gap: 10px; cursor: pointer; text-align: left; color: var(--text); transition: transform 0.15s, border-color 0.15s; min-width: 0; }
      .gm-card:hover { transform: translateY(-2px); border-color: var(--primary); }
      .gm-card-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
      .gm-icon-badge { width: 46px; height: 46px; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-size: 1.45rem; flex-shrink: 0; color: #fff; }
      .gm-form-tag { font-size: 0.72rem; font-weight: 800; padding: 4px 8px; border-radius: 999px; background: var(--surface-alt); border: 1px solid var(--border); color: var(--text-muted); white-space: nowrap; }
      .gm-card h3 { margin: 0; font-size: 1rem; font-weight: 800; line-height: 1.25; }
      .gm-card p { margin: 0; font-size: 0.82rem; color: var(--text-muted); line-height: 1.4; }
      .gm-progress-bar { height: 7px; border-radius: 999px; background: var(--surface-alt); overflow: hidden; border: 1px solid var(--border); }
      .gm-progress-fill { height: 100%; border-radius: 999px; transition: width 0.25s; }
      .gm-card-meta { display: flex; justify-content: space-between; align-items: center; font-size: 0.78rem; font-weight: 700; color: var(--text-muted); font-variant-numeric: tabular-nums; }
      .gm-mode-badges { display: flex; gap: 6px; flex-wrap: wrap; }
      .gm-mbadge { font-size: 0.7rem; font-weight: 700; padding: 3px 8px; border-radius: 999px; border: 1px solid var(--border); background: var(--surface-alt); color: var(--text-muted); font-variant-numeric: tabular-nums; }
      .gm-mode-easy { color: #059669; border-color: rgba(5,150,105,0.35); background: rgba(5,150,105,0.1); }
      .gm-mode-medium { color: #b45309; border-color: rgba(180,83,9,0.35); background: rgba(180,83,9,0.1); }
      .gm-mode-hard { color: #dc2626; border-color: rgba(220,38,38,0.35); background: rgba(220,38,38,0.1); }
      .gm-map-header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; background: var(--surface); border: 1px solid var(--border); border-radius: 16px; padding: 16px; }
      .gm-back-btn { min-height: 44px; padding: 8px 14px; border-radius: 10px; border: 1px solid var(--border); background: var(--surface-alt); color: var(--text); font-weight: 700; cursor: pointer; font-size: 0.85rem; }
      .gm-mode-bar { display: grid; grid-template-columns: repeat(auto-fit, minmax(175px, 1fr)); gap: 10px; }
      .gm-mode-card { min-height: 62px; padding: 10px 14px; border-radius: 14px; border: 2px solid var(--border); background: var(--surface); color: var(--text); text-align: left; cursor: pointer; transition: border-color 0.15s, background-color 0.15s; }
      .gm-mode-card.active.easy { border-color: #059669; background: rgba(5,150,105,0.08); }
      .gm-mode-card.active.medium { border-color: #b45309; background: rgba(180,83,9,0.08); }
      .gm-mode-card.active.hard { border-color: #dc2626; background: rgba(220,38,38,0.08); }
      .gm-mode-title { font-weight: 800; font-size: 0.92rem; display: block; }
      .gm-mode-rule { font-size: 0.74rem; color: var(--text-muted); display: block; margin-top: 2px; }
      .gm-unlock-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; padding: 10px 14px; background: var(--surface); border: 1px dashed var(--border); border-radius: 12px; font-size: 0.85rem; }
      .gm-level-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(185px, 1fr)); gap: 10px; }
      .gm-lvl-btn { min-height: 92px; padding: 12px; border-radius: 14px; border: 1px solid var(--border); background: var(--surface); color: var(--text); text-align: left; cursor: pointer; display: flex; flex-direction: column; justify-content: space-between; gap: 6px; transition: border-color 0.15s, transform 0.12s; }
      .gm-lvl-btn:hover:not(:disabled) { border-color: var(--primary); transform: translateY(-1px); }
      .gm-lvl-btn:disabled { opacity: 0.52; cursor: not-allowed; }
      .gm-lvl-btn.boss { border-width: 2px; border-color: #b45309; }
      .gm-lvl-num { font-size: 0.74rem; font-weight: 800; color: var(--primary); text-transform: uppercase; letter-spacing: 0.03em; }
      .gm-lvl-btn.boss .gm-lvl-num { color: #b45309; }
      .gm-lvl-name { font-size: 0.88rem; font-weight: 800; line-height: 1.25; }
      .gm-lvl-stars { display: flex; gap: 6px; font-size: 0.72rem; font-weight: 700; color: var(--text-muted); font-variant-numeric: tabular-nums; flex-wrap: wrap; }
      .gm-stage { background: var(--surface); border: 1px solid var(--border); border-radius: 18px; padding: 16px; display: flex; flex-direction: column; gap: 12px; max-width: 100%; }
      .gm-hud { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; padding-bottom: 10px; border-bottom: 1px solid var(--border); font-variant-numeric: tabular-nums; }
      .gm-hud-group { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
      .gm-hud-pill { font-size: 0.78rem; font-weight: 800; padding: 5px 10px; border-radius: 999px; background: var(--surface-alt); border: 1px solid var(--border); color: var(--text); white-space: nowrap; }
      .gm-hud-pill.timer-low { background: rgba(220,38,38,0.14); border-color: #dc2626; color: #dc2626; }
      .gm-hud-btn { min-height: 38px; min-width: 38px; padding: 4px 10px; border-radius: 10px; border: 1px solid var(--border); background: var(--surface-alt); color: var(--text); font-weight: 700; font-size: 0.8rem; cursor: pointer; }
      .gm-canvas-box { width: 100%; max-width: 680px; margin: 0 auto; border-radius: 14px; overflow: hidden; border: 1px solid var(--border); background: var(--surface-alt); aspect-ratio: 16 / 9; position: relative; }
      .gm-canvas-box canvas { width: 100%; height: 100%; display: block; }
      .gm-prompt { font-size: 1.02rem; font-weight: 700; color: var(--text); line-height: 1.5; text-align: center; padding: 6px 8px; }
      .gm-hint-box { background: rgba(180,83,9,0.09); border: 1px solid rgba(180,83,9,0.3); border-radius: 12px; padding: 10px 14px; font-size: 0.85rem; color: var(--text); }
      .gm-choices { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; max-width: 680px; width: 100%; margin: 0 auto; }
      @media (max-width: 520px) { .gm-choices { grid-template-columns: 1fr; } }
      .gm-choice-btn { min-height: 50px; padding: 10px 14px; border-radius: 12px; border: 2px solid var(--border); background: var(--surface-alt); color: var(--text); font-weight: 700; font-size: 0.94rem; cursor: pointer; transition: border-color 0.12s, background-color 0.12s, transform 0.1s; word-break: break-word; }
      .gm-choice-btn:hover:not(:disabled) { border-color: var(--primary); }
      .gm-choice-btn.correct { border-color: #059669; background: rgba(5,150,105,0.14); color: var(--text); }
      .gm-choice-btn.wrong { border-color: #dc2626; background: rgba(220,38,38,0.14); color: var(--text); }
      .gm-input-row { display: flex; flex-wrap: wrap; gap: 10px; justify-content: center; align-items: center; max-width: 520px; width: 100%; margin: 0 auto; }
      .gm-num-inp { min-height: 46px; flex: 1; min-width: 140px; padding: 8px 14px; border-radius: 12px; border: 2px solid var(--border); background: var(--surface); color: var(--text); font-size: 1rem; font-weight: 700; text-align: center; }
      .gm-slider-box { max-width: 560px; width: 100%; margin: 0 auto; display: flex; flex-direction: column; gap: 8px; }
      .gm-slider-box input[type="range"] { width: 100%; min-height: 36px; accent-color: var(--primary); }
      .gm-slider-readout { text-align: center; font-weight: 800; font-size: 1rem; color: var(--primary); font-variant-numeric: tabular-nums; }
      .gm-primary-btn { min-height: 46px; padding: 10px 20px; border-radius: 12px; border: none; background: var(--primary); color: #fff; font-weight: 800; font-size: 0.92rem; cursor: pointer; transition: transform 0.12s, opacity 0.15s; }
      .gm-primary-btn:hover { opacity: 0.92; }
      .gm-insight { border-radius: 14px; padding: 14px 16px; border: 1px solid var(--border); max-width: 680px; width: 100%; margin: 0 auto; display: flex; flex-direction: column; gap: 8px; }
      .gm-insight.ok { background: rgba(5,150,105,0.09); border-color: rgba(5,150,105,0.4); }
      .gm-insight.bad { background: rgba(220,38,38,0.09); border-color: rgba(220,38,38,0.4); }
      .gm-insight-title { font-weight: 800; font-size: 0.9rem; display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
      .gm-err-badge { font-size: 0.72rem; font-weight: 800; padding: 2px 8px; border-radius: 999px; background: #dc2626; color: #fff; }
      .gm-insight-body { font-size: 0.88rem; line-height: 1.5; color: var(--text); }
      .gm-summary { background: var(--surface); border: 1px solid var(--border); border-radius: 18px; padding: 24px 18px; text-align: center; display: flex; flex-direction: column; align-items: center; gap: 14px; }
      .gm-summary-stars { font-size: 2.3rem; letter-spacing: 6px; }
      .gm-summary-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(110px, 1fr)); gap: 10px; width: 100%; max-width: 520px; font-variant-numeric: tabular-nums; }
      .gm-summary-stat { background: var(--surface-alt); border: 1px solid var(--border); border-radius: 12px; padding: 10px; }
      .gm-summary-stat strong { display: block; font-size: 1.15rem; color: var(--primary); }
      .gm-summary-stat span { font-size: 0.74rem; color: var(--text-muted); font-weight: 700; }
      .gm-actions { display: flex; flex-wrap: wrap; gap: 10px; justify-content: center; }
    `;
    document.head.appendChild(style);
  }

  function ensureGamesState(state) {
    if (!state || typeof state !== 'object') return { unlockedAll: false, progress: {} };
    if (!state.games || typeof state.games !== 'object') {
      state.games = { unlockedAll: false, progress: {} };
    }
    if (!state.games.progress || typeof state.games.progress !== 'object') {
      state.games.progress = {};
    }
    return state.games;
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

  function clearTimers() {
    if (runtime.rafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(runtime.rafId);
    }
    runtime.rafId = null;
    if (runtime.timerId !== null) {
      clearInterval(runtime.timerId);
    }
    runtime.timerId = null;
    for (let i = 0; i < runtime.timeouts.length; i++) {
      clearTimeout(runtime.timeouts[i]);
    }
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
    runtime.canvas = null;
    runtime.ctx = null;
    runtime.particles = [];
    runtime.shake = 0;
    runtime.flashAlpha = 0;
  }

  function spawnParticles(x, y, color, count) {
    if (prefersReducedMotion()) return;
    const n = Math.min(count || 18, MAX_PARTICLES - runtime.particles.length);
    for (let i = 0; i < n; i++) {
      const ang = (Math.PI * 2 * i) / Math.max(1, n) + Math.random() * 0.4;
      const spd = 60 + Math.random() * 140;
      runtime.particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 35,
        life: 0.55 + Math.random() * 0.35,
        maxLife: 0.9,
        size: 3 + Math.random() * 3.5,
        color
      });
    }
  }

  function sizeCanvas(canvas) {
    if (!canvas || typeof canvas.getBoundingClientRect !== 'function') return { w: 640, h: 360 };
    const rect = canvas.getBoundingClientRect();
    const cssW = Math.max(260, Math.round(rect.width || 640));
    const cssH = Math.max(160, Math.round(rect.height || Math.round((cssW * 9) / 16)));
    const dpr = Math.min((typeof window !== 'undefined' && window.devicePixelRatio) ? window.devicePixelRatio : 1, 1.5);
    const targetW = Math.round(cssW * dpr);
    const targetH = Math.round(cssH * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    return { w: cssW, h: cssH, dpr };
  }

  function startCanvasLoop() {
    if (typeof requestAnimationFrame !== 'function') return;
    if (runtime.rafId !== null) {
      cancelAnimationFrame(runtime.rafId);
      runtime.rafId = null;
    }
    runtime.lastTime = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const tick = (now) => {
      if (!runtime.canvas || !runtime.ctx) {
        runtime.rafId = null;
        return;
      }
      const rawDt = (now - runtime.lastTime) / 1000;
      runtime.lastTime = now;
      const dt = Math.max(0.001, Math.min(rawDt || 0.016, 0.05));
      runtime.elapsed += dt;

      const game = getGameById(runtime.selectedGameId);
      if (game && typeof game.drawScene === 'function') {
        const { w, h, dpr } = sizeCanvas(runtime.canvas);
        const ctx = runtime.ctx;
        ctx.save();
        ctx.setTransform(dpr || 1, 0, 0, dpr || 1, 0, 0);

        if (runtime.shake > 0.2) {
          const sx = (Math.random() - 0.5) * runtime.shake;
          const sy = (Math.random() - 0.5) * runtime.shake;
          ctx.translate(sx, sy);
          runtime.shake *= Math.pow(0.02, dt);
        } else {
          runtime.shake = 0;
        }

        const lang = runtime.helpersRef?.lang === 'en' ? 'en' : 'bm';
        const isDark = Boolean(runtime.helpersRef?.isDark);
        const round = runtime.currentRound;
        const sceneState = {
          t: runtime.elapsed,
          dt,
          mode: runtime.selectedMode,
          level: runtime.selectedLevel,
          guide: MODES[runtime.selectedMode]?.guide || false,
          sliderValue: runtime.sliderValue,
          answered: runtime.answered,
          correct: runtime.lastResult ? runtime.lastResult.correct : null,
          visual: (round && round.visual) ? round.visual : {},
          round
        };

        try {
          game.drawScene(ctx, w, h, sceneState, lang, isDark);
        } catch (err) {
          ctx.fillStyle = isDark ? '#0f172a' : '#fcfbf7';
          ctx.fillRect(0, 0, w, h);
        }

        // Particles overlay
        for (let i = runtime.particles.length - 1; i >= 0; i--) {
          const p = runtime.particles[i];
          p.life -= dt;
          if (p.life <= 0) {
            runtime.particles.splice(i, 1);
            continue;
          }
          p.vy += 210 * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.maxLife));
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        if (runtime.flashAlpha > 0.01) {
          ctx.fillStyle = runtime.flashColor;
          ctx.globalAlpha = runtime.flashAlpha;
          ctx.fillRect(0, 0, w, h);
          ctx.globalAlpha = 1;
          runtime.flashAlpha *= Math.pow(0.015, dt);
        }

        ctx.restore();
      }
      runtime.rafId = requestAnimationFrame(tick);
    };
    runtime.rafId = requestAnimationFrame(tick);
  }

  function startQuestionTimer() {
    if (runtime.timerId !== null) {
      clearInterval(runtime.timerId);
      runtime.timerId = null;
    }
    const modeCfg = MODES[runtime.selectedMode] || MODES.easy;
    if (!modeCfg.timeLimit || runtime.answered) return;
    runtime.timeLeft = modeCfg.timeLimit;
    runtime.timerId = setInterval(() => {
      if (runtime.view !== 'stage' || runtime.answered) {
        clearInterval(runtime.timerId);
        runtime.timerId = null;
        return;
      }
      runtime.timeLeft = Math.max(0, runtime.timeLeft - 1);
      if (runtime.timeLeft <= 5 && runtime.timeLeft > 0) {
        synth.play('tick');
      }
      const badge = typeof document !== 'undefined' ? document.getElementById('game-timer-pill') : null;
      if (badge) {
        badge.textContent = '⏱ ' + runtime.timeLeft + 's';
        if (runtime.timeLeft <= 5) badge.classList.add('timer-low');
      }
      if (runtime.timeLeft <= 0) {
        clearInterval(runtime.timerId);
        runtime.timerId = null;
        handleAnswerSubmission(null, true);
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
    const game = getGameById(runtime.selectedGameId);
    if (!game) return;
    const lang = runtime.helpersRef?.lang === 'en' ? 'en' : 'bm';
    runtime.qIndex = index;
    runtime.answered = false;
    runtime.lastResult = null;
    runtime.showHint = false;
    runtime.currentRound = buildRound(game, runtime.selectedLevel, runtime.selectedMode, lang, index, runtime.sessionSalt);
    if (runtime.currentRound.inputType === 'slider' && runtime.currentRound.slider) {
      runtime.sliderValue = runtime.currentRound.slider.default;
    } else {
      runtime.sliderValue = 0;
    }
    startQuestionTimer();
  }

  function startLevel(gameId, levelNum, mode) {
    const game = getGameById(gameId);
    if (!game) return;
    const safeMode = MODES[mode] ? mode : 'easy';
    const modeCfg = MODES[safeMode];
    runtime.view = 'stage';
    runtime.selectedGameId = gameId;
    runtime.selectedLevel = levelNum;
    runtime.selectedMode = safeMode;
    runtime.sessionSalt += 1;
    runtime.totalRounds = modeCfg.rounds;
    runtime.hearts = modeCfg.hearts;
    runtime.maxHearts = modeCfg.hearts;
    runtime.score = 0;
    runtime.combo = 0;
    runtime.maxCombo = 0;
    runtime.correctCount = 0;
    runtime.wrongCount = 0;
    runtime.lastMissedCode = null;
    runtime.summary = null;
    runtime.particles = [];
    loadRound(0);
    rerender();
  }

  function finishLevel(won) {
    clearTimers();
    const state = runtime.stateRef;
    const helpers = runtime.helpersRef;
    const game = getGameById(runtime.selectedGameId);
    const modeCfg = MODES[runtime.selectedMode] || MODES.easy;
    const total = Math.max(1, runtime.totalRounds);
    const acc = Math.round((runtime.correctCount / total) * 100);
    let stars = 0;
    if (won) {
      if (acc >= 90 && runtime.wrongCount <= 1) stars = 3;
      else if (acc >= 70) stars = 2;
      else stars = 1;
      synth.play('win');
    } else {
      synth.play('lose');
    }
    if (state && game && won) {
      setBestStars(state, game.id, runtime.selectedLevel, runtime.selectedMode, stars);
      helpers?.saveState?.(state);
    }
    const baseXp = won ? Math.round((30 + stars * 15 + runtime.maxCombo * 5) * modeCfg.xpMult) : Math.max(5, runtime.correctCount * 5);
    const chapId = game?.chapIds?.[0] || 'f4-c1';
    helpers?.awardXP?.(baseXp, chapId);
    helpers?.renderHeader?.();

    const modeIdx = MODE_ORDER.indexOf(runtime.selectedMode);
    const nextMode = won && modeIdx < MODE_ORDER.length - 1 ? MODE_ORDER[modeIdx + 1] : null;
    const nextLevel = won && runtime.selectedLevel < LEVELS_PER_GAME ? runtime.selectedLevel + 1 : null;

    runtime.summary = {
      won,
      stars,
      xpEarned: baseXp,
      accuracy: acc,
      nextMode,
      nextLevel,
      missedCode: runtime.lastMissedCode
    };
    runtime.view = 'summary';
    rerender();
  }

  function handleAnswerSubmission(submittedValue, timedOut) {
    if (runtime.answered || !runtime.currentRound) return;
    const round = runtime.currentRound;
    const lang = runtime.helpersRef?.lang === 'en' ? 'en' : 'bm';
    const modeCfg = MODES[runtime.selectedMode] || MODES.easy;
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
      if (Number.isNaN(parsed)) {
        const inp = typeof document !== 'undefined' ? document.getElementById('game-num-inp') : null;
        if (inp) inp.focus();
        return;
      }
      isCorrect = Math.abs(parsed - round.answer) <= (round.tol || 0.05);
      userDisplay = String(roundVal(parsed, 3));
    } else if (round.inputType === 'slider') {
      const parsed = Number(submittedValue);
      isCorrect = Number.isFinite(parsed) && Math.abs(parsed - round.answer) <= (round.tol || 0.25);
      userDisplay = String(roundVal(parsed, 3));
    }

    if (runtime.timerId !== null) {
      clearInterval(runtime.timerId);
      runtime.timerId = null;
    }

    runtime.answered = true;
    runtime.lastResult = {
      correct: isCorrect,
      userDisplay,
      errorCode: round.errorCode,
      timedOut: Boolean(timedOut)
    };

    if (isCorrect) {
      runtime.correctCount += 1;
      runtime.combo += 1;
      if (runtime.combo > runtime.maxCombo) runtime.maxCombo = runtime.combo;
      const comboBonus = runtime.selectedMode !== 'easy' ? runtime.combo * 10 : 0;
      const speedBonus = modeCfg.timeLimit > 0 ? runtime.timeLeft * 5 : 0;
      runtime.score += Math.round((100 + comboBonus + speedBonus) * modeCfg.xpMult);
      runtime.flashColor = '#059669';
      runtime.flashAlpha = 0.22;
      if (runtime.canvas) {
        const sz = sizeCanvas(runtime.canvas);
        spawnParticles(sz.w / 2, sz.h / 2, '#10b981', 20);
      }
      synth.play(runtime.combo >= 2 ? 'combo' : 'correct');
    } else {
      runtime.wrongCount += 1;
      runtime.hearts = Math.max(0, runtime.hearts - 1);
      runtime.combo = 0;
      runtime.lastMissedCode = round.errorCode;
      runtime.shake = prefersReducedMotion() ? 0 : 12;
      runtime.flashColor = '#dc2626';
      runtime.flashAlpha = 0.22;
      synth.play('wrong');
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

  function starsHtml(n) {
    let out = '';
    for (let i = 0; i < 3; i++) out += i < n ? '★' : '☆';
    return out;
  }

  function renderHubHtml(state, lang) {
    const stats = games.getOverallStats(state);
    const L = lang === 'en' ? {
      title: '7 AddMath Concept Games',
      sub: 'Learn by seeing, dragging, and solving — 77 levels across 3 difficulty modes.',
      cleared: 'Mode Levels',
      stars: 'Stars',
      games: 'Games',
      all: 'All Forms',
      f4: 'Form 4',
      f5: 'Form 5',
      levels: 'Levels'
    } : {
      title: '7 Permainan Konsep AddMath',
      sub: 'Belajar melalui visual, larasan langsung, dan cabaran — 77 level merentas 3 mod.',
      cleared: 'Mod Selesai',
      stars: 'Bintang',
      games: 'Permainan',
      all: 'Semua',
      f4: 'Tingkatan 4',
      f5: 'Tingkatan 5',
      levels: 'Level'
    };

    const filtered = games.registry.filter((g) => {
      if (runtime.formFilter === '4') return g.form === 4;
      if (runtime.formFilter === '5') return g.form === 5;
      return true;
    });

    const cardsHtml = filtered.map((g) => {
      const pg = stats.perGame.find((p) => p.id === g.id) || { clearedLevels: 0, easyStars: 0, mediumStars: 0, hardStars: 0, earnedStars: 0 };
      const pct = Math.round((pg.clearedLevels / LEVELS_PER_GAME) * 100);
      return `
        <button type="button" class="gm-card" data-game-action="open-game" data-game-id="${escHtml(g.id)}">
          <div class="gm-card-top">
            <div class="gm-icon-badge" style="background:${escHtml(g.color)}">${escHtml(g.icon)}</div>
            <span class="gm-form-tag">F${g.form} · ${escHtml((g.chapIds || []).join(', ').toUpperCase())}</span>
          </div>
          <div>
            <h3>${escHtml(pickLang(g.title, lang))}</h3>
            <p>${escHtml(pickLang(g.subtitle, lang))}</p>
          </div>
          <div class="gm-progress-bar">
            <div class="gm-progress-fill" style="width:${pct}%;background:${escHtml(g.color)}"></div>
          </div>
          <div class="gm-card-meta">
            <span>${pg.clearedLevels}/${LEVELS_PER_GAME} ${L.levels}</span>
            <span>★ ${pg.earnedStars}/99</span>
          </div>
          <div class="gm-mode-badges">
            <span class="gm-mbadge gm-mode-easy">${MODES.easy.label[lang]} ★${pg.easyStars}</span>
            <span class="gm-mbadge gm-mode-medium">${MODES.medium.label[lang]} ★${pg.mediumStars}</span>
            <span class="gm-mbadge gm-mode-hard">${MODES.hard.label[lang]} ★${pg.hardStars}</span>
          </div>
        </button>
      `;
    }).join('');

    return `
      <div class="gm-wrap">
        <div class="gm-hero">
          <div>
            <h2>🎮 ${L.title}</h2>
            <p>${L.sub}</p>
          </div>
          <div class="gm-stats-row">
            <div class="gm-stat-chip"><strong>${stats.totalGames}</strong><span>${L.games}</span></div>
            <div class="gm-stat-chip"><strong>${stats.clearedModeLevels}/${stats.totalModeLevels}</strong><span>${L.cleared}</span></div>
            <div class="gm-stat-chip"><strong>★ ${stats.earnedStars}/${stats.totalStars}</strong><span>${L.stars}</span></div>
          </div>
        </div>
        <div class="gm-filters">
          <button type="button" class="gm-pill ${runtime.formFilter === 'all' ? 'active' : ''}" data-game-action="filter-form" data-form="all">${L.all} (7)</button>
          <button type="button" class="gm-pill ${runtime.formFilter === '4' ? 'active' : ''}" data-game-action="filter-form" data-form="4">${L.f4} (4)</button>
          <button type="button" class="gm-pill ${runtime.formFilter === '5' ? 'active' : ''}" data-game-action="filter-form" data-form="5">${L.f5} (3)</button>
        </div>
        <div class="gm-grid">${cardsHtml}</div>
      </div>
    `;
  }

  function renderMapHtml(state, game, lang) {
    const gState = ensureGamesState(state);
    const L = lang === 'en' ? {
      back: '← All Games',
      unlockLabel: 'Unlock All Levels (Free Play)',
      unlockHint: 'Jump straight to any concept or Boss level for revision.',
      boss: 'BOSS',
      locked: 'Locked'
    } : {
      back: '← Semua Permainan',
      unlockLabel: 'Buka Semua Level (Mod Bebas)',
      unlockHint: 'Terus pilih mana-mana konsep atau level Bos untuk ulang kaji.',
      boss: 'BOS',
      locked: 'Berkunci'
    };

    const modeCards = MODE_ORDER.map((mId) => {
      const m = MODES[mId];
      const active = runtime.selectedMode === mId;
      return `
        <button type="button" class="gm-mode-card ${mId} ${active ? 'active' : ''}" data-game-action="select-mode" data-mode="${mId}">
          <span class="gm-mode-title">${escHtml(m.label[lang])}</span>
          <span class="gm-mode-rule">${escHtml(m.rule[lang])}</span>
        </button>
      `;
    }).join('');

    const levelBtns = game.levels.map((lvl, idx) => {
      const num = idx + 1;
      const unlocked = isLevelUnlocked(state, game.id, num);
      const isBoss = num === LEVELS_PER_GAME;
      const eS = getStars(state, game.id, num, 'easy');
      const mS = getStars(state, game.id, num, 'medium');
      const hS = getStars(state, game.id, num, 'hard');
      return `
        <button type="button" class="gm-lvl-btn ${isBoss ? 'boss' : ''}" data-game-action="start-level" data-level="${num}" ${unlocked ? '' : 'disabled'}>
          <span class="gm-lvl-num">${isBoss ? '👑 ' + L.boss + ' · ' : ''}Level ${num}${unlocked ? '' : ' · 🔒 ' + L.locked}</span>
          <span class="gm-lvl-name">${escHtml(pickLang(lvl.title, lang))}</span>
          <span class="gm-lvl-stars">
            <span class="gm-mode-easy">E ${starsHtml(eS)}</span>
            <span class="gm-mode-medium">M ${starsHtml(mS)}</span>
            <span class="gm-mode-hard">H ${starsHtml(hS)}</span>
          </span>
        </button>
      `;
    }).join('');

    return `
      <div class="gm-wrap">
        <div class="gm-map-header">
          <div style="display:flex;align-items:center;gap:12px;min-width:0;">
            <div class="gm-icon-badge" style="background:${escHtml(game.color)}">${escHtml(game.icon)}</div>
            <div style="min-width:0;">
              <h2 style="margin:0;font-size:1.15rem;font-weight:800;">${escHtml(pickLang(game.title, lang))}</h2>
              <p style="margin:2px 0 0;font-size:0.84rem;color:var(--text-muted);">${escHtml(pickLang(game.subtitle, lang))}</p>
            </div>
          </div>
          <button type="button" class="gm-back-btn" data-game-action="back-hub">${L.back}</button>
        </div>

        <div class="gm-mode-bar">${modeCards}</div>

        <div class="gm-unlock-row">
          <div>
            <strong>${L.unlockLabel}</strong>
            <div style="font-size:0.78rem;color:var(--text-muted);">${L.unlockHint}</div>
          </div>
          <label style="display:inline-flex;align-items:center;gap:8px;font-weight:700;cursor:pointer;min-height:44px;">
            <input type="checkbox" data-game-action="toggle-unlock" ${gState.unlockedAll ? 'checked' : ''} style="width:18px;height:18px;accent-color:var(--primary);" />
            <span>${gState.unlockedAll ? (lang === 'en' ? 'Unlocked' : 'Dibuka') : (lang === 'en' ? 'Sequential' : 'Berurutan')}</span>
          </label>
        </div>

        <div class="gm-level-grid">${levelBtns}</div>
      </div>
    `;
  }

  function renderStageHtml(game, lang) {
    const round = runtime.currentRound;
    const modeCfg = MODES[runtime.selectedMode] || MODES.easy;
    const lvlDef = game.levels[runtime.selectedLevel - 1] || game.levels[0];
    const heartsStr = '❤️'.repeat(runtime.hearts) + '🖤'.repeat(Math.max(0, runtime.maxHearts - runtime.hearts));
    const L = lang === 'en' ? {
      exit: 'Exit',
      hint: 'Hint',
      submit: 'Submit',
      next: 'Next →',
      finish: 'See Summary →',
      insightOk: 'Why This Works',
      insightBad: 'Concept Check — Why This Works',
      enterNum: 'Type number or fraction (e.g. -3/4)',
      combo: 'Combo'
    } : {
      exit: 'Keluar',
      hint: 'Petunjuk',
      submit: 'Hantar',
      next: 'Seterusnya →',
      finish: 'Lihat Rumusan →',
      insightOk: 'Kenapa Ini Betul?',
      insightBad: 'Semakan Konsep — Kenapa Ini Betul?',
      enterNum: 'Taip nombor atau pecahan (cth. -3/4)',
      combo: 'Kombo'
    };

    let controlsHtml = '';
    if (round.inputType === 'choice') {
      const btns = round.options.map((opt, idx) => {
        let cls = 'gm-choice-btn';
        if (runtime.answered) {
          if (idx === round.answer) cls += ' correct';
          else if (runtime.lastResult && !runtime.lastResult.correct) cls += ' wrong';
        }
        return `<button type="button" class="${cls}" data-game-action="choice" data-choice-idx="${idx}" ${runtime.answered ? 'disabled' : ''}>${renderRich(opt)}</button>`;
      }).join('');
      controlsHtml = `<div class="gm-choices">${btns}</div>`;
    } else if (round.inputType === 'number') {
      controlsHtml = `
        <div class="gm-input-row">
          <input type="text" id="game-num-inp" class="gm-num-inp" inputmode="text" placeholder="${L.enterNum}" value="${runtime.answered ? escHtml(runtime.lastResult?.userDisplay || '') : ''}" ${runtime.answered ? 'disabled' : ''} />
          ${round.unit ? `<span style="font-weight:800;">${renderRich(round.unit)}</span>` : ''}
          <button type="button" class="gm-primary-btn" data-game-action="submit-number" ${runtime.answered ? 'disabled' : ''}>${L.submit}</button>
        </div>
      `;
    } else if (round.inputType === 'slider') {
      const sl = round.slider;
      controlsHtml = `
        <div class="gm-slider-box">
          <div class="gm-slider-readout" id="game-slider-readout">${roundVal(runtime.sliderValue, 2)}${sl.unit ? ' ' + escHtml(sl.unit) : ''}</div>
          <input type="range" id="game-slider-inp" data-game-action="slider" min="${sl.min}" max="${sl.max}" step="${sl.step}" value="${runtime.sliderValue}" ${runtime.answered ? 'disabled' : ''} />
          <div style="text-align:center;">
            <button type="button" class="gm-primary-btn" data-game-action="submit-slider" ${runtime.answered ? 'disabled' : ''}>${L.submit}</button>
          </div>
        </div>
      `;
    }

    let insightHtml = '';
    if (runtime.answered && runtime.lastResult) {
      const ok = runtime.lastResult.correct;
      const errNames = {
        P: lang === 'en' ? '[P] Misconception' : '[P] Salah Faham Konsep',
        K: lang === 'en' ? '[K] Method Slip' : '[K] Silap Kaedah',
        J: lang === 'en' ? '[J] Careless Slip' : '[J] Kecuaian'
      };
      const isLast = runtime.hearts <= 0 || runtime.qIndex + 1 >= runtime.totalRounds;
      insightHtml = `
        <div class="gm-insight ${ok ? 'ok' : 'bad'}">
          <div class="gm-insight-title">
            <span>${ok ? '✅ ' + L.insightOk : '💡 ' + L.insightBad}</span>
            ${ok ? '' : `<span class="gm-err-badge">${escHtml(errNames[round.errorCode] || '[K]')}</span>`}
          </div>
          <div class="gm-insight-body">${renderRich(round.explain)}</div>
          <div style="text-align:right;">
            <button type="button" class="gm-primary-btn" data-game-action="next-round">${isLast ? L.finish : L.next}</button>
          </div>
        </div>
      `;
    }

    const timerPill = modeCfg.timeLimit > 0
      ? `<span class="gm-hud-pill ${runtime.timeLeft <= 5 ? 'timer-low' : ''}" id="game-timer-pill">⏱ ${runtime.timeLeft}s</span>`
      : '';

    return `
      <div class="gm-wrap">
        <div class="gm-stage">
          <div class="gm-hud">
            <div class="gm-hud-group">
              <button type="button" class="gm-hud-btn" data-game-action="exit-stage">← ${L.exit}</button>
              <span class="gm-hud-pill">L${runtime.selectedLevel}: ${escHtml(pickLang(lvlDef.title, lang))}</span>
              <span class="gm-hud-pill ${modeCfg.badgeClass}">${escHtml(modeCfg.label[lang])}</span>
            </div>
            <div class="gm-hud-group">
              <span class="gm-hud-pill" aria-label="hearts">${heartsStr}</span>
              <span class="gm-hud-pill">${runtime.qIndex + 1}/${runtime.totalRounds}</span>
              ${timerPill}
              <span class="gm-hud-pill">🏆 ${runtime.score}</span>
              ${runtime.combo > 1 ? `<span class="gm-hud-pill">🔥 ${L.combo} ×${runtime.combo}</span>` : ''}
              <button type="button" class="gm-hud-btn" data-game-action="toggle-hint" title="${L.hint}">💡</button>
              <button type="button" class="gm-hud-btn" data-game-action="toggle-mute" title="Audio">${synth.muted ? '🔇' : '🔊'}</button>
            </div>
          </div>

          <div class="gm-canvas-box">
            <canvas id="game-stage-canvas"></canvas>
          </div>

          <div class="gm-prompt">${renderRich(round.prompt)}</div>

          ${runtime.showHint ? `<div class="gm-hint-box"><strong>💡 ${L.hint}:</strong> ${renderRich(round.hint)}</div>` : ''}

          ${controlsHtml}
          ${insightHtml}
        </div>
      </div>
    `;
  }

  function renderSummaryHtml(game, lang) {
    const s = runtime.summary || { won: false, stars: 0, xpEarned: 0, accuracy: 0 };
    const L = lang === 'en' ? {
      winTitle: 'Level Cleared!',
      loseTitle: 'Out of Hearts — Try Again!',
      score: 'Score',
      acc: 'Accuracy',
      combo: 'Max Combo',
      xp: 'XP Earned',
      nextMode: 'Next Mode',
      nextLevel: 'Next Level →',
      replay: 'Replay',
      map: 'Level Map'
    } : {
      winTitle: 'Level Berjaya!',
      loseTitle: 'Nyawa Tamat — Cuba Lagi!',
      score: 'Skor',
      acc: 'Ketepatan',
      combo: 'Kombo Maks',
      xp: 'XP Diperoleh',
      nextMode: 'Mod Seterusnya',
      nextLevel: 'Level Seterusnya →',
      replay: 'Main Semula',
      map: 'Peta Level'
    };

    return `
      <div class="gm-wrap">
        <div class="gm-summary">
          <div style="font-size:0.85rem;font-weight:800;color:var(--text-muted);">${escHtml(pickLang(game.title, lang))} · Level ${runtime.selectedLevel} (${escHtml(MODES[runtime.selectedMode].label[lang])})</div>
          <h2 style="margin:0;font-size:1.45rem;font-weight:800;">${s.won ? L.winTitle : L.loseTitle}</h2>
          <div class="gm-summary-stars" style="color:${s.won ? '#f59e0b' : 'var(--text-muted)'}">${starsHtml(s.stars)}</div>
          <div class="gm-summary-grid">
            <div class="gm-summary-stat"><strong>${runtime.score}</strong><span>${L.score}</span></div>
            <div class="gm-summary-stat"><strong>${s.accuracy}%</strong><span>${L.acc}</span></div>
            <div class="gm-summary-stat"><strong>×${runtime.maxCombo}</strong><span>${L.combo}</span></div>
            <div class="gm-summary-stat"><strong>+${s.xpEarned}</strong><span>${L.xp}</span></div>
          </div>
          <div class="gm-actions">
            ${s.nextMode ? `<button type="button" class="gm-primary-btn" data-game-action="play-next-mode">${L.nextMode} (${MODES[s.nextMode].label[lang]})</button>` : ''}
            ${s.nextLevel ? `<button type="button" class="gm-primary-btn" data-game-action="play-next-level">${L.nextLevel}</button>` : ''}
            <button type="button" class="gm-back-btn" data-game-action="replay-level">🔄 ${L.replay}</button>
            <button type="button" class="gm-back-btn" data-game-action="back-map">🗺️ ${L.map}</button>
          </div>
        </div>
      </div>
    `;
  }

  function rerender() {
    if (!runtime.container) return;
    renderGamesView(runtime.container, runtime.stateRef, runtime.helpersRef);
  }

  function renderGamesView(container, state, helpers) {
    if (!container) return;
    injectStyles();
    runtime.container = container;
    runtime.stateRef = state || {};
    runtime.helpersRef = helpers || {};
    ensureGamesState(runtime.stateRef);

    const lang = runtime.helpersRef.lang === 'en' ? 'en' : 'bm';
    let root = container.querySelector ? container.querySelector('#games-root') : null;
    if (!root && typeof document !== 'undefined') {
      root = document.createElement('div');
      root.id = 'games-root';
      container.innerHTML = '';
      container.appendChild(root);
    }
    const target = root || container;

    const game = getGameById(runtime.selectedGameId);
    if (runtime.view === 'map' && game) {
      unmount();
      target.innerHTML = renderMapHtml(runtime.stateRef, game, lang);
    } else if (runtime.view === 'stage' && game && runtime.currentRound) {
      target.innerHTML = renderStageHtml(game, lang);
      const canvas = target.querySelector ? target.querySelector('#game-stage-canvas') : null;
      if (canvas && typeof canvas.getContext === 'function') {
        runtime.canvas = canvas;
        runtime.ctx = canvas.getContext('2d');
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

    synth.ensure();
    switch (action) {
      case 'filter-form':
        runtime.formFilter = btn.getAttribute('data-form') || 'all';
        synth.play('tap');
        rerender();
        return true;
      case 'open-game':
        runtime.selectedGameId = btn.getAttribute('data-game-id');
        runtime.view = 'map';
        synth.play('tap');
        rerender();
        return true;
      case 'back-hub':
        unmount();
        runtime.view = 'hub';
        synth.play('tap');
        rerender();
        return true;
      case 'back-map':
        unmount();
        runtime.view = 'map';
        synth.play('tap');
        rerender();
        return true;
      case 'exit-stage':
        unmount();
        runtime.view = 'map';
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
        startLevel(runtime.selectedGameId, lvl, runtime.selectedMode);
        return true;
      }
      case 'choice':
        handleAnswerSubmission(btn.getAttribute('data-choice-idx'), false);
        return true;
      case 'submit-number': {
        const inp = typeof document !== 'undefined' ? document.getElementById('game-num-inp') : null;
        handleAnswerSubmission(inp ? inp.value : '', false);
        return true;
      }
      case 'submit-slider':
        handleAnswerSubmission(runtime.sliderValue, false);
        return true;
      case 'toggle-hint':
        runtime.showHint = !runtime.showHint;
        synth.play('tap');
        rerender();
        return true;
      case 'toggle-mute':
        synth.muted = !synth.muted;
        rerender();
        return true;
      case 'next-round':
        synth.play('tap');
        advanceAfterInsight();
        return true;
      case 'replay-level':
        startLevel(runtime.selectedGameId, runtime.selectedLevel, runtime.selectedMode);
        return true;
      case 'play-next-mode':
        if (runtime.summary?.nextMode) {
          startLevel(runtime.selectedGameId, runtime.selectedLevel, runtime.summary.nextMode);
        }
        return true;
      case 'play-next-level':
        if (runtime.summary?.nextLevel) {
          startLevel(runtime.selectedGameId, runtime.summary.nextLevel, runtime.selectedMode);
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
    if (runtime.view !== 'stage' || !runtime.currentRound) return false;
    const key = e && e.key;
    if (key === 'Enter') {
      if (runtime.answered) {
        advanceAfterInsight();
        return true;
      }
      if (runtime.currentRound.inputType === 'number') {
        const inp = typeof document !== 'undefined' ? document.getElementById('game-num-inp') : null;
        if (inp) {
          handleAnswerSubmission(inp.value, false);
          return true;
        }
      } else if (runtime.currentRound.inputType === 'slider') {
        handleAnswerSubmission(runtime.sliderValue, false);
        return true;
      }
    }
    if (!runtime.answered && runtime.currentRound.inputType === 'choice' && ['1', '2', '3', '4'].indexOf(key) !== -1) {
      const idx = Number(key) - 1;
      if (idx < runtime.currentRound.options.length) {
        handleAnswerSubmission(idx, false);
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
