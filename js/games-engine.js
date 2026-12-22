/**
 * AddMath Mudah — Vanilla Canvas 2D High-Dopamine Arcade Engine (v4.1)
 * Pure zero-build IIFE attaching to window.AddMathApp.games
 * Supports 7 games x 11 levels x 3 modes, FEVER mode, Hitstop, Action Payoff,
 * Boss HP bar, Shockwaves, Floating Popups, Pentatonic Web Audio synth.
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
  const MAX_PARTICLES = 64;
  const MAX_SHOCKWAVES = 8;
  const MAX_POPUPS = 10;
  const FEVER_THRESHOLD = 3;
  const ACTION_DURATION = 0.65;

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

  // Lazy Web Audio API Pentatonic Dopamine Synth (no external audio files)
  const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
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
        g.gain.exponentialRampToValueAtTime(gainVal || 0.08, now + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + dur + 0.025);
      } catch (e) {
        // Ignore audio errors on restricted environments
      }
    },
    play(kind, comboLevel) {
      if (this.muted) return;
      switch (kind) {
        case 'tap':
          this.tone(540, 0.055, 'triangle', 0.04, 0);
          break;
        case 'sliderTick':
          this.tone(420 + (comboLevel || 0) * 14, 0.028, 'sine', 0.022, 0);
          break;
        case 'correct': {
          const idx = Math.min(PENTATONIC.length - 3, Math.max(0, (comboLevel || 1) - 1));
          this.tone(PENTATONIC[idx], 0.11, 'triangle', 0.085, 0);
          this.tone(PENTATONIC[idx + 1], 0.13, 'triangle', 0.085, 0.065);
          this.tone(PENTATONIC[idx + 2], 0.24, 'sine', 0.095, 0.13);
          break;
        }
        case 'combo': {
          const idx = Math.min(PENTATONIC.length - 3, Math.max(1, (comboLevel || 2) - 1));
          this.tone(PENTATONIC[idx], 0.09, 'triangle', 0.09, 0);
          this.tone(PENTATONIC[idx + 1], 0.09, 'triangle', 0.09, 0.055);
          this.tone(PENTATONIC[idx + 2], 0.11, 'triangle', 0.095, 0.11);
          this.tone(PENTATONIC[idx + 2] * 1.25, 0.26, 'sine', 0.095, 0.165);
          break;
        }
        case 'fever':
          this.tone(523.25, 0.09, 'triangle', 0.09, 0);
          this.tone(659.25, 0.09, 'triangle', 0.09, 0.05);
          this.tone(783.99, 0.09, 'triangle', 0.095, 0.1);
          this.tone(1046.5, 0.11, 'triangle', 0.1, 0.15);
          this.tone(1318.51, 0.34, 'sine', 0.11, 0.2);
          break;
        case 'bossHit':
          this.tone(180, 0.09, 'sawtooth', 0.07, 0);
          this.tone(110, 0.18, 'square', 0.055, 0.04);
          this.tone(880, 0.16, 'triangle', 0.08, 0.09);
          break;
        case 'wrong':
          this.tone(215, 0.12, 'sawtooth', 0.04, 0);
          this.tone(155, 0.22, 'sawtooth', 0.04, 0.09);
          break;
        case 'tick':
          this.tone(920, 0.04, 'square', 0.025, 0);
          break;
        case 'win':
          this.tone(523.25, 0.11, 'triangle', 0.09, 0);
          this.tone(659.25, 0.11, 'triangle', 0.09, 0.085);
          this.tone(783.99, 0.11, 'triangle', 0.095, 0.17);
          this.tone(1046.5, 0.14, 'triangle', 0.1, 0.255);
          this.tone(1318.51, 0.42, 'sine', 0.11, 0.34);
          break;
        case 'lose':
          this.tone(330, 0.15, 'triangle', 0.06, 0);
          this.tone(261.63, 0.17, 'triangle', 0.06, 0.13);
          this.tone(196, 0.28, 'sine', 0.06, 0.26);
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
    },
    arcadeBg(ctx, w, h, t, accent, fever) {
      const acc = accent || '#38bdf8';
      ctx.save();
      const hasRad = typeof ctx.createRadialGradient === 'function';
      // Deep midnight cyber-lab radial gradient (solid fallback for minimal mock ctx)
      if (hasRad) {
        const g = ctx.createRadialGradient(w * 0.5, h * 0.42, Math.min(w, h) * 0.06, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
        if (fever) {
          g.addColorStop(0, '#2a1f0a');
          g.addColorStop(0.5, '#131830');
          g.addColorStop(1, '#070b14');
        } else {
          g.addColorStop(0, '#13203d');
          g.addColorStop(0.55, '#0c1426');
          g.addColorStop(1, '#060a14');
        }
        ctx.fillStyle = g;
      } else {
        ctx.fillStyle = fever ? '#131830' : '#0c1426';
      }
      ctx.fillRect(0, 0, w, h);

      // Subtle glowing nebula accent corner
      if (hasRad) {
        const ng = ctx.createRadialGradient(w * 0.18, h * 0.18, 4, w * 0.18, h * 0.18, w * 0.45);
        ng.addColorStop(0, acc + '22');
        ng.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = ng;
        ctx.fillRect(0, 0, w, h);
      }

      // Animated subtle scrolling neon grid
      const step = 36;
      const off = ((t || 0) * (fever ? 22 : 8)) % step;
      ctx.strokeStyle = fever ? 'rgba(251, 191, 36, 0.09)' : 'rgba(148, 163, 184, 0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = -step + off; x < w + step; x += step) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
      }
      for (let y = 0; y < h + step; y += step) {
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
      }
      ctx.stroke();

      // Ambient drifting star / energy motes (deterministic, zero allocation)
      const tt = t || 0;
      for (let i = 0; i < 16; i++) {
        const px = ((i * 97.3 + tt * (6 + (i % 5) * 3)) % (w + 20)) - 10;
        const py = ((i * 61.7 + Math.sin(tt * 0.9 + i) * 14) % (h - 20)) + 10;
        const r = 1.1 + (i % 3) * 0.7;
        const a = 0.18 + 0.25 * (0.5 + 0.5 * Math.sin(tt * 2.1 + i * 1.3));
        ctx.globalAlpha = a;
        ctx.fillStyle = fever ? '#fde68a' : (i % 2 === 0 ? acc : '#94a3b8');
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Pulsing golden Fever frame glow
      if (fever) {
        const pulse = 0.45 + 0.35 * Math.sin(tt * 8);
        ctx.strokeStyle = 'rgba(251, 191, 36, ' + pulse.toFixed(2) + ')';
        ctx.lineWidth = 5;
        ctx.strokeRect(2.5, 2.5, w - 5, h - 5);
      }
      ctx.restore();
    },
    neonLine(ctx, drawPathFn, color, width, glow) {
      const lw = width || 2.8;
      const gAlpha = glow !== undefined ? glow : 0.28;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      // Outer soft glow pass (fast, no shadowBlur cost)
      ctx.globalAlpha = gAlpha;
      ctx.strokeStyle = color;
      ctx.lineWidth = lw * 3.1;
      ctx.beginPath();
      drawPathFn(ctx);
      ctx.stroke();
      // Mid halo pass
      ctx.globalAlpha = Math.min(1, gAlpha * 1.9);
      ctx.lineWidth = lw * 1.75;
      ctx.beginPath();
      drawPathFn(ctx);
      ctx.stroke();
      // Crisp bright core
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1, lw * 0.45);
      ctx.beginPath();
      drawPathFn(ctx);
      ctx.stroke();
      // Tinted core ring
      ctx.strokeStyle = color;
      ctx.lineWidth = lw;
      ctx.beginPath();
      drawPathFn(ctx);
      ctx.stroke();
      ctx.restore();
    },
    glowOrb(ctx, x, y, r, color, label, textColor) {
      ctx.save();
      const hasRad = typeof ctx.createRadialGradient === 'function';
      // Halo
      if (hasRad) {
        const g = ctx.createRadialGradient(x, y, r * 0.15, x, y, r * 1.9);
        g.addColorStop(0, color + 'cc');
        g.addColorStop(0.5, color + '38');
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
      // Sphere body
      if (hasRad) {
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
        ctx.fillText(String(label), x, y + 0.5);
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
      // Travelling pulse beads along beam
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
      const tw = ctx.measureText(text).width;
      const pw = tw + 20;
      const ph = 24;
      draw.roundRect(ctx, x, y, pw, ph, 12);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
      ctx.fill();
      ctx.strokeStyle = accent || 'rgba(148,163,184,0.45)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, x + 10, y + ph / 2 + 0.5);
      ctx.restore();
    },
    bossBar(ctx, w, hpFrac, hitFlash, lang) {
      const f = Math.max(0, Math.min(1, hpFrac));
      const bw = Math.min(260, w * 0.46);
      const bh = 12;
      const bx = (w - bw) / 2;
      const by = 14;
      ctx.save();
      draw.roundRect(ctx, bx - 6, by - 4, bw + 12, bh + 20, 10);
      ctx.fillStyle = hitFlash > 0.1 ? 'rgba(239,68,68,0.42)' : 'rgba(15,23,42,0.82)';
      ctx.fill();
      ctx.strokeStyle = hitFlash > 0.1 ? '#fca5a5' : '#f59e0b';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#fef3c7';
      ctx.font = '800 9.5px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText((lang === 'en' ? '👑 BOSS SHIELD · ' : '👑 PERISAI BOS · ') + Math.round(f * 100) + '%', w / 2, by + 23);
      draw.roundRect(ctx, bx, by, bw, bh, 6);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fill();
      if (f > 0) {
        draw.roundRect(ctx, bx, by, Math.max(8, bw * f), bh, 6);
        const hg = ctx.createLinearGradient(bx, 0, bx + bw, 0);
        hg.addColorStop(0, '#ef4444');
        hg.addColorStop(0.5, '#f59e0b');
        hg.addColorStop(1, '#fbbf24');
        ctx.fillStyle = hg;
        ctx.fill();
      }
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
    hitstop: 0,
    actionPhase: 0,
    actionActive: false,
    bossHp: 1,
    bossHitFlash: 0,
    fever: false,
    feverGauge: 0,
    autoAdvance: false,
    flashColor: '',
    flashAlpha: 0,
    particles: [],
    shockwaves: [],
    popups: [],
    pointerCleanup: null,
    lastSliderTickVal: null,
    helpersRef: null,
    stateRef: null
  };

  function injectStyles() {
    if (typeof document === 'undefined' || !document.head) return;
    let style = document.getElementById('games-engine-styles');
    if (style && style.dataset.ver === '4.1') return;
    if (!style) {
      style = document.createElement('style');
      style.id = 'games-engine-styles';
      document.head.appendChild(style);
    }
    style.dataset.ver = '4.1';
    style.textContent = `
      @keyframes gmPopOk { 0% { transform: scale(1); } 45% { transform: scale(1.045); } 100% { transform: scale(1); } }
      @keyframes gmWobble { 0%, 100% { transform: translateX(0); } 25% { transform: translateX(-6px); } 75% { transform: translateX(6px); } }
      @keyframes gmStarPop { 0% { transform: scale(0) rotate(-35deg); opacity: 0; } 70% { transform: scale(1.25) rotate(8deg); opacity: 1; } 100% { transform: scale(1) rotate(0); opacity: 1; } }
      @keyframes gmFeverPulse { 0%, 100% { box-shadow: 0 0 0 0 rgba(245, 158, 11, 0.35); } 50% { box-shadow: 0 0 22px 4px rgba(245, 158, 11, 0.55); } }
      .gm-wrap { display: flex; flex-direction: column; gap: 16px; max-width: 100%; min-width: 0; }
      .gm-hero { background: linear-gradient(135deg, #0b1220 0%, #152544 60%, #0f3a3a 100%); border: 1px solid rgba(56, 189, 248, 0.28); border-radius: 18px; padding: 20px; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 14px; color: #f8fafc; box-shadow: 0 12px 28px rgba(15, 23, 42, 0.16); }
      .gm-hero h2 { font-size: 1.32rem; font-weight: 800; margin: 0 0 4px; color: #f8fafc; }
      .gm-hero p { margin: 0; font-size: 0.88rem; color: #cbd5e1; }
      .gm-stats-row { display: flex; flex-wrap: wrap; gap: 10px; font-variant-numeric: tabular-nums; }
      .gm-stat-chip { background: rgba(255, 255, 255, 0.08); border: 1px solid rgba(255, 255, 255, 0.16); border-radius: 12px; padding: 8px 13px; font-size: 0.78rem; font-weight: 700; display: inline-flex; flex-direction: column; min-width: 84px; color: #cbd5e1; }
      .gm-stat-chip strong { font-size: 1.08rem; color: #fbbf24; }
      .gm-filters { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
      .gm-pill { min-height: 44px; padding: 8px 16px; border-radius: 999px; border: 1.5px solid var(--border); background: var(--surface); color: var(--text); font-weight: 800; font-size: 0.85rem; cursor: pointer; transition: background-color 0.15s, border-color 0.15s, transform 0.12s; }
      .gm-pill:hover { border-color: var(--primary); transform: translateY(-1px); }
      .gm-pill.active { background: var(--primary); border-color: var(--primary); color: #fff; box-shadow: 0 4px 12px rgba(29, 78, 216, 0.28); }
      .gm-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 14px; }
      .gm-card { background: var(--surface); border: 1.5px solid var(--border); border-radius: 18px; padding: 0; overflow: hidden; display: flex; flex-direction: column; cursor: pointer; text-align: left; color: var(--text); transition: transform 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease; min-width: 0; box-shadow: 0 4px 0 var(--border); }
      .gm-card:hover { transform: translateY(-3px); border-color: var(--primary); box-shadow: 0 7px 0 rgba(29, 78, 216, 0.22); }
      .gm-card:active { transform: translateY(2px); box-shadow: 0 2px 0 var(--border); }
      .gm-card-banner { height: 74px; padding: 12px 14px; display: flex; align-items: center; justify-content: space-between; position: relative; overflow: hidden; }
      .gm-card-banner::after { content: ''; position: absolute; inset: 0; background: linear-gradient(90deg, rgba(255,255,255,0.06), rgba(0,0,0,0.22)); pointer-events: none; }
      .gm-card-body { padding: 14px 15px 15px; display: flex; flex-direction: column; gap: 9px; flex: 1; }
      .gm-icon-badge { width: 48px; height: 48px; border-radius: 13px; display: flex; align-items: center; justify-content: center; font-size: 1.55rem; flex-shrink: 0; color: #fff; background: rgba(15, 23, 42, 0.35); border: 1.5px solid rgba(255, 255, 255, 0.35); position: relative; z-index: 1; }
      .gm-form-tag { font-size: 0.7rem; font-weight: 800; padding: 4px 9px; border-radius: 999px; background: rgba(15, 23, 42, 0.55); border: 1px solid rgba(255, 255, 255, 0.26); color: #f8fafc; white-space: nowrap; position: relative; z-index: 1; }
      .gm-card h3 { margin: 0; font-size: 1.02rem; font-weight: 800; line-height: 1.25; }
      .gm-card p { margin: 0; font-size: 0.82rem; color: var(--text-muted); line-height: 1.4; }
      .gm-progress-bar { height: 8px; border-radius: 999px; background: var(--surface-alt); overflow: hidden; border: 1px solid var(--border); }
      .gm-progress-fill { height: 100%; border-radius: 999px; transition: transform 0.25s; }
      .gm-card-meta { display: flex; justify-content: space-between; align-items: center; font-size: 0.78rem; font-weight: 800; color: var(--text-muted); font-variant-numeric: tabular-nums; }
      .gm-play-cta { margin-top: auto; display: inline-flex; align-items: center; justify-content: center; gap: 6px; width: 100%; padding: 8px 12px; border-radius: 10px; font-weight: 800; font-size: 0.82rem; color: #fff; background: var(--primary); }
      .gm-mode-badges { display: flex; gap: 5px; flex-wrap: wrap; }
      .gm-mbadge { font-size: 0.69rem; font-weight: 800; padding: 3px 7px; border-radius: 999px; border: 1px solid var(--border); background: var(--surface-alt); color: var(--text-muted); font-variant-numeric: tabular-nums; }
      .gm-mode-easy { color: #047857; border-color: rgba(5,150,105,0.4); background: rgba(5,150,105,0.12); }
      .gm-mode-medium { color: #b45309; border-color: rgba(180,83,9,0.4); background: rgba(180,83,9,0.12); }
      .gm-mode-hard { color: #dc2626; border-color: rgba(220,38,38,0.4); background: rgba(220,38,38,0.12); }
      [data-theme="dark"] .gm-mode-easy { color: #34d399; }
      [data-theme="dark"] .gm-mode-medium { color: #fbbf24; }
      [data-theme="dark"] .gm-mode-hard { color: #f87171; }
      .gm-map-header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; background: var(--surface); border: 1.5px solid var(--border); border-radius: 16px; padding: 16px; }
      .gm-back-btn { min-height: 44px; padding: 8px 15px; border-radius: 11px; border: 1.5px solid var(--border); background: var(--surface-alt); color: var(--text); font-weight: 800; cursor: pointer; font-size: 0.85rem; box-shadow: 0 3px 0 var(--border); transition: transform 0.1s; }
      .gm-back-btn:active { transform: translateY(2px); box-shadow: 0 1px 0 var(--border); }
      .gm-mode-bar { display: grid; grid-template-columns: repeat(auto-fit, minmax(175px, 1fr)); gap: 10px; }
      .gm-mode-card { min-height: 66px; padding: 11px 14px; border-radius: 14px; border: 2px solid var(--border); background: var(--surface); color: var(--text); text-align: left; cursor: pointer; transition: border-color 0.15s, background-color 0.15s, transform 0.1s; box-shadow: 0 3px 0 var(--border); }
      .gm-mode-card.active.easy { border-color: #059669; background: rgba(5,150,105,0.1); box-shadow: 0 3px 0 rgba(5,150,105,0.35); }
      .gm-mode-card.active.medium { border-color: #b45309; background: rgba(180,83,9,0.1); box-shadow: 0 3px 0 rgba(180,83,9,0.35); }
      .gm-mode-card.active.hard { border-color: #dc2626; background: rgba(220,38,38,0.1); box-shadow: 0 3px 0 rgba(220,38,38,0.35); }
      .gm-mode-title { font-weight: 800; font-size: 0.94rem; display: block; }
      .gm-mode-rule { font-size: 0.74rem; color: var(--text-muted); display: block; margin-top: 2px; }
      .gm-unlock-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; padding: 10px 14px; background: var(--surface); border: 1.5px dashed var(--border); border-radius: 12px; font-size: 0.85rem; }
      .gm-level-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(185px, 1fr)); gap: 11px; }
      .gm-lvl-btn { min-height: 98px; padding: 13px; border-radius: 15px; border: 1.5px solid var(--border); background: var(--surface); color: var(--text); text-align: left; cursor: pointer; display: flex; flex-direction: column; justify-content: space-between; gap: 6px; transition: border-color 0.15s, transform 0.12s; box-shadow: 0 4px 0 var(--border); }
      .gm-lvl-btn:hover:not(:disabled) { border-color: var(--primary); transform: translateY(-2px); box-shadow: 0 6px 0 rgba(29, 78, 216, 0.2); }
      .gm-lvl-btn:active:not(:disabled) { transform: translateY(2px); box-shadow: 0 1px 0 var(--border); }
      .gm-lvl-btn:disabled { opacity: 0.52; cursor: not-allowed; box-shadow: none; }
      .gm-lvl-btn.boss { border-width: 2px; border-color: #d97706; background: linear-gradient(145deg, rgba(245, 158, 11, 0.12), var(--surface)); box-shadow: 0 4px 0 rgba(217, 119, 6, 0.4); }
      .gm-lvl-num { font-size: 0.72rem; font-weight: 800; color: var(--primary); text-transform: uppercase; letter-spacing: 0.03em; }
      .gm-lvl-btn.boss .gm-lvl-num { color: #b45309; }
      .gm-lvl-name { font-size: 0.9rem; font-weight: 800; line-height: 1.25; }
      .gm-lvl-stars { display: flex; gap: 6px; font-size: 0.71rem; font-weight: 700; color: var(--text-muted); font-variant-numeric: tabular-nums; flex-wrap: wrap; }
      .gm-stage { background: var(--surface); border: 1.5px solid var(--border); border-radius: 18px; padding: 14px 16px 18px; display: flex; flex-direction: column; gap: 11px; max-width: 100%; }
      .gm-stage.fever-on { border-color: #f59e0b; animation: gmFeverPulse 1.4s ease-in-out infinite; }
      .gm-hud { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 7px; padding-bottom: 10px; border-bottom: 1px solid var(--border); font-variant-numeric: tabular-nums; }
      .gm-hud-group { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
      .gm-hud-pill { font-size: 0.76rem; font-weight: 800; padding: 5px 9px; border-radius: 999px; background: var(--surface-alt); border: 1px solid var(--border); color: var(--text); white-space: nowrap; }
      .gm-hud-pill.fever-badge { background: linear-gradient(90deg, #f59e0b, #ea580c); border-color: #f59e0b; color: #fff; }
      .gm-hud-pill.timer-low { background: rgba(220,38,38,0.16); border-color: #dc2626; color: #dc2626; }
      .gm-hud-btn { min-height: 36px; min-width: 36px; padding: 4px 10px; border-radius: 10px; border: 1.5px solid var(--border); background: var(--surface-alt); color: var(--text); font-weight: 800; font-size: 0.78rem; cursor: pointer; }
      .gm-hud-btn.active { background: rgba(245,158,11,0.16); border-color: #d97706; color: #b45309; }
      .gm-fever-track { height: 7px; border-radius: 999px; background: var(--surface-alt); border: 1px solid var(--border); overflow: hidden; display: flex; align-items: center; max-width: 720px; width: 100%; margin: 0 auto; }
      .gm-fever-fill { height: 100%; border-radius: 999px; background: linear-gradient(90deg, #06b6d4, #3b82f6, #f59e0b); transition: transform 0.25s; transform-origin: left center; width: 100%; }
      .gm-canvas-box { width: 100%; max-width: 720px; margin: 0 auto; border-radius: 16px; overflow: hidden; border: 2px solid #1e293b; background: #080d1a; aspect-ratio: 16 / 9; min-height: 195px; position: relative; box-shadow: 0 10px 24px rgba(8, 13, 26, 0.26); touch-action: none; }
      .gm-canvas-box canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
      .gm-prompt { font-size: 1.04rem; font-weight: 800; color: var(--text); line-height: 1.5; text-align: center; padding: 4px 8px; }
      .gm-hint-box { background: rgba(180,83,9,0.1); border: 1.5px solid rgba(180,83,9,0.35); border-radius: 12px; padding: 10px 14px; font-size: 0.86rem; color: var(--text); max-width: 720px; width: 100%; margin: 0 auto; }
      .gm-choices { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 11px; max-width: 720px; width: 100%; margin: 0 auto; }
      @media (max-width: 520px) {
        .gm-stage { padding: 10px 10px 12px; gap: 8px; }
        .gm-hud { gap: 5px; padding-bottom: 7px; }
        .gm-hud-pill { font-size: 0.7rem; padding: 4px 7px; }
        .gm-hud-btn { min-height: 32px; min-width: 32px; padding: 3px 8px; font-size: 0.74rem; }
        .gm-canvas-box { min-height: 158px; }
        .gm-prompt { font-size: 0.94rem; padding: 2px 4px; }
        .gm-choices { gap: 8px; }
        .gm-choice-btn { min-height: 48px; padding: 8px 10px; font-size: 0.88rem; gap: 7px; }
        .gm-keycap { width: 24px; height: 24px; font-size: 0.72rem; }
      }
      .gm-choice-btn { min-height: 54px; padding: 10px 14px; border-radius: 14px; border: 2px solid var(--border); background: var(--surface); color: var(--text); font-weight: 800; font-size: 0.94rem; cursor: pointer; display: flex; align-items: center; gap: 10px; text-align: left; box-shadow: 0 4px 0 var(--border); transition: border-color 0.12s, background-color 0.12s, transform 0.08s, box-shadow 0.08s; word-break: break-word; }
      .gm-choice-btn:hover:not(:disabled) { border-color: var(--primary); transform: translateY(-1px); }
      .gm-choice-btn:active:not(:disabled) { transform: translateY(3px); box-shadow: 0 1px 0 var(--border); }
      .gm-keycap { width: 28px; height: 28px; border-radius: 8px; display: inline-flex; align-items: center; justify-content: center; font-size: 0.78rem; font-weight: 800; color: #fff; flex-shrink: 0; }
      .gm-kc-0 { background: #1d4ed8; }
      .gm-kc-1 { background: #0f766e; }
      .gm-kc-2 { background: #b45309; }
      .gm-kc-3 { background: #be123c; }
      .gm-choice-lbl { flex: 1; min-width: 0; }
      .gm-choice-btn.correct { border-color: #059669; background: rgba(5,150,105,0.16); box-shadow: 0 4px 0 rgba(5,150,105,0.45); color: var(--text); animation: gmPopOk 0.34s ease; }
      .gm-choice-btn.wrong { border-color: #dc2626; background: rgba(220,38,38,0.14); box-shadow: 0 4px 0 rgba(220,38,38,0.4); color: var(--text); animation: gmWobble 0.32s ease; }
      .gm-choice-btn.dimmed { opacity: 0.58; }
      .gm-input-row { display: flex; flex-wrap: wrap; gap: 10px; justify-content: center; align-items: center; max-width: 540px; width: 100%; margin: 0 auto; }
      .gm-num-inp { min-height: 48px; flex: 1; min-width: 150px; padding: 8px 14px; border-radius: 13px; border: 2px solid var(--border); background: var(--surface); color: var(--text); font-size: 1.02rem; font-weight: 800; text-align: center; box-shadow: inset 0 2px 4px rgba(15,23,42,0.06); }
      .gm-slider-box { max-width: 600px; width: 100%; margin: 0 auto; display: flex; flex-direction: column; gap: 8px; }
      .gm-slider-box input[type="range"] { width: 100%; min-height: 36px; accent-color: var(--primary); }
      .gm-slider-readout { text-align: center; font-weight: 800; font-size: 1.04rem; color: var(--primary); font-variant-numeric: tabular-nums; }
      .gm-slider-tip { text-align: center; font-size: 0.74rem; color: var(--text-muted); font-weight: 600; }
      .gm-primary-btn { min-height: 46px; padding: 10px 22px; border-radius: 12px; border: none; background: var(--primary); color: #fff; font-weight: 800; font-size: 0.92rem; cursor: pointer; box-shadow: 0 4px 0 rgba(15, 23, 42, 0.28); transition: transform 0.09s, opacity 0.15s; }
      .gm-primary-btn:hover { opacity: 0.94; }
      .gm-primary-btn:active { transform: translateY(2px); box-shadow: 0 1px 0 rgba(15, 23, 42, 0.28); }
      .gm-insight { border-radius: 14px; padding: 14px 16px; border: 1.5px solid var(--border); max-width: 720px; width: 100%; margin: 0 auto; display: flex; flex-direction: column; gap: 8px; }
      .gm-insight.ok { background: rgba(5,150,105,0.1); border-color: rgba(5,150,105,0.45); }
      .gm-insight.bad { background: rgba(220,38,38,0.09); border-color: rgba(220,38,38,0.42); }
      .gm-insight-title { font-weight: 800; font-size: 0.92rem; display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
      .gm-err-badge { font-size: 0.72rem; font-weight: 800; padding: 2px 8px; border-radius: 999px; background: #dc2626; color: #fff; }
      .gm-insight-body { font-size: 0.89rem; line-height: 1.52; color: var(--text); }
      .gm-summary { background: linear-gradient(180deg, var(--surface) 0%, var(--surface-alt) 100%); border: 2px solid var(--border); border-radius: 20px; padding: 26px 18px; text-align: center; display: flex; flex-direction: column; align-items: center; gap: 14px; }
      .gm-summary-stars { font-size: 2.7rem; letter-spacing: 8px; display: inline-flex; }
      .gm-star-anim { display: inline-block; animation: gmStarPop 0.45s ease both; }
      .gm-badges-row { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
      .gm-ach-badge { font-size: 0.76rem; font-weight: 800; padding: 5px 12px; border-radius: 999px; background: rgba(245,158,11,0.16); border: 1.5px solid #f59e0b; color: #b45309; }
      [data-theme="dark"] .gm-ach-badge { color: #fde68a; }
      .gm-summary-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(112px, 1fr)); gap: 10px; width: 100%; max-width: 540px; font-variant-numeric: tabular-nums; }
      .gm-summary-stat { background: var(--surface); border: 1.5px solid var(--border); border-radius: 13px; padding: 11px; }
      .gm-summary-stat strong { display: block; font-size: 1.2rem; color: var(--primary); }
      .gm-summary-stat span { font-size: 0.74rem; color: var(--text-muted); font-weight: 700; }
      .gm-actions { display: flex; flex-wrap: wrap; gap: 10px; justify-content: center; }
      @media (prefers-reduced-motion: reduce) {
        .gm-stage.fever-on, .gm-choice-btn.correct, .gm-choice-btn.wrong, .gm-star-anim { animation: none !important; }
      }
    `;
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
    if (typeof runtime.pointerCleanup === 'function') {
      try { runtime.pointerCleanup(); } catch (e) {}
      runtime.pointerCleanup = null;
    }
    runtime.canvas = null;
    runtime.ctx = null;
    runtime.particles = [];
    runtime.shockwaves = [];
    runtime.popups = [];
    runtime.shake = 0;
    runtime.hitstop = 0;
    runtime.actionActive = false;
    runtime.actionPhase = 0;
    runtime.flashAlpha = 0;
  }

  function spawnParticles(x, y, color, count, withStars) {
    if (prefersReducedMotion()) return;
    const palette = Array.isArray(color) ? color : [color, '#fef08a', '#38bdf8'];
    const n = Math.min(count || 26, MAX_PARTICLES - runtime.particles.length);
    for (let i = 0; i < n; i++) {
      const ang = (Math.PI * 2 * i) / Math.max(1, n) + Math.random() * 0.45;
      const spd = 75 + Math.random() * 195;
      runtime.particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 45,
        life: 0.6 + Math.random() * 0.45,
        maxLife: 1.05,
        size: 3.5 + Math.random() * 4.5,
        color: palette[i % palette.length],
        star: Boolean(withStars && i % 2 === 0),
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 8
      });
    }
  }

  function spawnShockwave(x, y, color, maxR) {
    if (prefersReducedMotion()) return;
    if (runtime.shockwaves.length >= MAX_SHOCKWAVES) runtime.shockwaves.shift();
    runtime.shockwaves.push({
      x, y,
      r: 8,
      maxR: maxR || 120,
      color: color || '#34d399',
      life: 0.55,
      maxLife: 0.55
    });
  }

  function spawnPopup(x, y, text, color) {
    if (prefersReducedMotion()) return;
    if (runtime.popups.length >= MAX_POPUPS) runtime.popups.shift();
    runtime.popups.push({
      x, y,
      text: String(text || ''),
      color: color || '#fde68a',
      life: 1.15,
      maxLife: 1.15,
      vy: -48
    });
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

      // Hitstop brief freeze for impact juice
      if (runtime.hitstop > 0) {
        runtime.hitstop = Math.max(0, runtime.hitstop - dt);
        runtime.rafId = requestAnimationFrame(tick);
        return;
      }

      runtime.elapsed += dt;
      if (runtime.actionActive) {
        runtime.actionPhase = Math.min(1, runtime.actionPhase + dt / ACTION_DURATION);
        if (runtime.actionPhase >= 1) runtime.actionActive = false;
      }
      if (runtime.bossHitFlash > 0) {
        runtime.bossHitFlash = Math.max(0, runtime.bossHitFlash - dt * 2.5);
      }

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
          runtime.shake *= Math.pow(0.015, dt);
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
          actionPhase: runtime.actionPhase,
          combo: runtime.combo,
          fever: runtime.fever,
          bossHp: runtime.bossHp,
          visual: (round && round.visual) ? round.visual : {},
          round
        };

        try {
          game.drawScene(ctx, w, h, sceneState, lang, isDark);
        } catch (err) {
          ctx.fillStyle = '#080d1a';
          ctx.fillRect(0, 0, w, h);
        }

        // Boss HP Shield Bar on Level 11
        if (runtime.selectedLevel === LEVELS_PER_GAME) {
          draw.bossBar(ctx, w, runtime.bossHp, runtime.bossHitFlash, lang);
        }

        // Shockwave rings
        for (let i = runtime.shockwaves.length - 1; i >= 0; i--) {
          const sw = runtime.shockwaves[i];
          sw.life -= dt;
          if (sw.life <= 0) {
            runtime.shockwaves.splice(i, 1);
            continue;
          }
          const prog = 1 - sw.life / sw.maxLife;
          sw.r = 10 + prog * sw.maxR;
          ctx.save();
          ctx.globalAlpha = (1 - prog) * 0.85;
          ctx.strokeStyle = sw.color;
          ctx.lineWidth = Math.max(1.2, (1 - prog) * 6);
          ctx.beginPath();
          ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Particles overlay (stars + luminous sparks)
        for (let i = runtime.particles.length - 1; i >= 0; i--) {
          const p = runtime.particles[i];
          p.life -= dt;
          if (p.life <= 0) {
            runtime.particles.splice(i, 1);
            continue;
          }
          p.vx *= Math.pow(0.28, dt);
          p.vy += 240 * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.rot += (p.vrot || 0) * dt;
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

        // Floating score & combo popups
        for (let i = runtime.popups.length - 1; i >= 0; i--) {
          const pp = runtime.popups[i];
          pp.life -= dt;
          if (pp.life <= 0) {
            runtime.popups.splice(i, 1);
            continue;
          }
          const prog = 1 - pp.life / pp.maxLife;
          pp.y += pp.vy * dt;
          pp.vy *= Math.pow(0.2, dt);
          const scale = prog < 0.16 ? 0.65 + (prog / 0.16) * 0.55 : 1.05;
          ctx.save();
          ctx.translate(pp.x, pp.y);
          ctx.scale(scale, scale);
          ctx.globalAlpha = Math.max(0, 1 - Math.pow(prog, 2.2));
          ctx.font = '800 18px "Plus Jakarta Sans", system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.lineWidth = 4;
          ctx.strokeStyle = 'rgba(7, 11, 20, 0.85)';
          ctx.strokeText(pp.text, 0, 0);
          ctx.fillStyle = pp.color;
          ctx.fillText(pp.text, 0, 0);
          ctx.restore();
        }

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
    runtime.actionPhase = 0;
    runtime.actionActive = false;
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
    runtime.fever = false;
    runtime.feverGauge = 0;
    runtime.bossHp = 1;
    runtime.bossHitFlash = 0;
    runtime.actionPhase = 0;
    runtime.actionActive = false;
    runtime.correctCount = 0;
    runtime.wrongCount = 0;
    runtime.lastMissedCode = null;
    runtime.summary = null;
    runtime.particles = [];
    runtime.shockwaves = [];
    runtime.popups = [];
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
      if (App.gamify && typeof App.gamify.fireConfetti === 'function') {
        try { App.gamify.fireConfetti(); } catch (e) {}
      }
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

    runtime.actionPhase = 0;
    runtime.actionActive = true;
    runtime.hitstop = prefersReducedMotion() ? 0 : 0.045;

    const canvasSz = runtime.canvas ? sizeCanvas(runtime.canvas) : { w: 640, h: 360 };
    const cx = canvasSz.w * 0.5;
    const cy = canvasSz.h * 0.48;

    if (isCorrect) {
      runtime.correctCount += 1;
      runtime.combo += 1;
      if (runtime.combo > runtime.maxCombo) runtime.maxCombo = runtime.combo;
      const wasFever = runtime.fever;
      runtime.feverGauge = Math.min(100, Math.round((runtime.combo / FEVER_THRESHOLD) * 100));
      runtime.fever = runtime.combo >= FEVER_THRESHOLD;
      const feverMult = runtime.fever ? 2 : 1;
      const comboBonus = runtime.selectedMode !== 'easy' ? runtime.combo * 15 : runtime.combo * 5;
      const speedBonus = modeCfg.timeLimit > 0 ? runtime.timeLeft * 6 : 0;
      const ptsGain = Math.round((100 + comboBonus + speedBonus) * modeCfg.xpMult * feverMult);
      runtime.score += ptsGain;
      runtime.flashColor = runtime.fever ? '#f59e0b' : '#10b981';
      runtime.flashAlpha = runtime.fever ? 0.28 : 0.2;

      const isBoss = runtime.selectedLevel === LEVELS_PER_GAME;
      if (isBoss) {
        runtime.bossHp = Math.max(0, 1 - runtime.correctCount / Math.max(1, runtime.totalRounds));
        runtime.bossHitFlash = 1;
        runtime.shake = prefersReducedMotion() ? 0 : 9;
        spawnShockwave(cx, cy, '#fbbf24', 180);
        spawnParticles(cx, cy, ['#fbbf24', '#f97316', '#ffffff'], 34, true);
        spawnPopup(cx, cy - 28, lang === 'en' ? '👑 BOSS HIT! +' + ptsGain : '👑 SERANG BOS! +' + ptsGain, '#fde68a');
        synth.play('bossHit', runtime.combo);
      } else if (!wasFever && runtime.fever) {
        runtime.shake = prefersReducedMotion() ? 0 : 8;
        spawnShockwave(cx, cy, '#f59e0b', 175);
        spawnParticles(cx, cy, ['#fbbf24', '#38bdf8', '#34d399', '#ffffff'], 34, true);
        spawnPopup(cx, cy - 24, '⚡ FEVER ×2! +' + ptsGain, '#fde68a');
        synth.play('fever', runtime.combo);
      } else if (runtime.combo >= 2) {
        spawnShockwave(cx, cy, '#34d399', 140);
        spawnParticles(cx, cy, ['#34d399', '#38bdf8', '#fbbf24'], 26, true);
        spawnPopup(cx, cy - 20, '🔥 ×' + runtime.combo + '  +' + ptsGain, '#6ee7b7');
        synth.play('combo', runtime.combo);
      } else {
        spawnShockwave(cx, cy, '#10b981', 110);
        spawnParticles(cx, cy, ['#10b981', '#6ee7b7', '#ffffff'], 20, true);
        spawnPopup(cx, cy - 16, '+' + ptsGain + ' XP!', '#a7f3d0');
        synth.play('correct', runtime.combo);
      }

      if (runtime.autoAdvance && runtime.hearts > 0) {
        scheduleTimeout(() => {
          if (runtime.view === 'stage' && runtime.answered && runtime.lastResult?.correct) {
            advanceAfterInsight();
          }
        }, 1600);
      }
    } else {
      runtime.wrongCount += 1;
      runtime.hearts = Math.max(0, runtime.hearts - 1);
      runtime.combo = 0;
      runtime.fever = false;
      runtime.feverGauge = 0;
      runtime.lastMissedCode = round.errorCode;
      runtime.shake = prefersReducedMotion() ? 0 : 14;
      runtime.flashColor = '#dc2626';
      runtime.flashAlpha = 0.24;
      spawnShockwave(cx, cy, '#ef4444', 115);
      spawnPopup(cx, cy - 14, timedOut ? (lang === 'en' ? '⏱ TIME UP!' : '⏱ MASA TAMAT!') : (lang === 'en' ? '💔 OUCH!' : '💔 ALAMAK!'), '#fca5a5');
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
      const gradBg = 'linear-gradient(135deg, ' + escHtml(g.color) + ' 0%, #0f172a 115%)';
      return `
        <button type="button" class="gm-card" data-game-action="open-game" data-game-id="${escHtml(g.id)}">
          <div class="gm-card-banner" style="background:${gradBg}">
            <div class="gm-icon-badge">${escHtml(g.icon)}</div>
            <span class="gm-form-tag">F${g.form} · ${escHtml((g.chapIds || []).join(', ').toUpperCase())}</span>
          </div>
          <div class="gm-card-body">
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
            <span class="gm-play-cta" style="background:${escHtml(g.color)}">${lang === 'en' ? 'Play Arena ▶' : 'Main Arena ▶'}</span>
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
      const keyLetters = ['A', 'B', 'C', 'D'];
      const btns = round.options.map((opt, idx) => {
        let cls = 'gm-choice-btn';
        if (runtime.answered) {
          if (idx === round.answer) cls += ' correct';
          else if (runtime.lastResult && !runtime.lastResult.correct) cls += ' wrong';
          else cls += ' dimmed';
        }
        return `<button type="button" class="${cls}" data-game-action="choice" data-choice-idx="${idx}" ${runtime.answered ? 'disabled' : ''}><span class="gm-keycap gm-kc-${idx % 4}">${keyLetters[idx] || idx + 1}</span><span class="gm-choice-lbl">${renderRich(opt)}</span></button>`;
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
          <div class="gm-slider-tip">${lang === 'en' ? 'Tip: drag the slider OR click/drag straight on the arena!' : 'Tip: heret peluncur ATAU klik/heret terus pada skrin arena!'}</div>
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

    const feverPct = Math.max(0, Math.min(1, runtime.fever ? 1 : runtime.feverGauge / 100));
    const feverLabel = runtime.fever
      ? `<span class="gm-hud-pill fever-badge">⚡ FEVER ×2</span>`
      : (runtime.combo >= 1 ? `<span class="gm-hud-pill">🔥 ${L.combo} ×${runtime.combo}</span>` : '');

    return `
      <div class="gm-wrap">
        <div class="gm-stage ${runtime.fever ? 'fever-on' : ''}">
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
              ${feverLabel}
              <button type="button" class="gm-hud-btn ${runtime.autoAdvance ? 'active' : ''}" data-game-action="toggle-auto" title="${lang === 'en' ? 'Auto-advance on right answer' : 'Lompat automatik bila betul'}">⚡${runtime.autoAdvance ? ' On' : ''}</button>
              <button type="button" class="gm-hud-btn" data-game-action="toggle-hint" title="${L.hint}">💡</button>
              <button type="button" class="gm-hud-btn" data-game-action="toggle-mute" title="Audio">${synth.muted ? '🔇' : '🔊'}</button>
            </div>
          </div>

          <div class="gm-fever-track" title="${lang === 'en' ? 'Hit 3 streak for FEVER ×2!' : 'Capai 3 kombo berturut untuk FEVER ×2!'}">
            <div class="gm-fever-fill" style="transform:scaleX(${feverPct.toFixed(2)})"></div>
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

    const animStars = [0, 1, 2].map((i) => {
      const lit = i < s.stars;
      return `<span class="gm-star-anim" style="animation-delay:${(i * 0.14).toFixed(2)}s;color:${lit ? '#f59e0b' : 'var(--border)'}">${lit ? '★' : '☆'}</span>`;
    }).join('');
    const badges = [];
    if (s.won && runtime.wrongCount === 0) badges.push(lang === 'en' ? '🎯 PERFECT RUN' : '🎯 SEMPURNA 100%');
    if (runtime.maxCombo >= FEVER_THRESHOLD) badges.push('⚡ FEVER MASTER');
    if (s.won && runtime.selectedLevel === LEVELS_PER_GAME) badges.push(lang === 'en' ? '👑 BOSS SLAYER' : '👑 PENAKLUK BOS');
    const badgesHtml = badges.length
      ? `<div class="gm-badges-row">${badges.map((b) => `<span class="gm-ach-badge">${b}</span>`).join('')}</div>`
      : '';

    return `
      <div class="gm-wrap">
        <div class="gm-summary">
          <div style="font-size:0.85rem;font-weight:800;color:var(--text-muted);">${escHtml(pickLang(game.title, lang))} · Level ${runtime.selectedLevel} (${escHtml(MODES[runtime.selectedMode].label[lang])})</div>
          <h2 style="margin:0;font-size:1.5rem;font-weight:800;">${s.won ? '🎉 ' + L.winTitle : L.loseTitle}</h2>
          <div class="gm-summary-stars">${animStars}</div>
          ${badgesHtml}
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
        if (typeof runtime.pointerCleanup === 'function') {
          try { runtime.pointerCleanup(); } catch (e) {}
          runtime.pointerCleanup = null;
        }
        runtime.canvas = canvas;
        runtime.ctx = canvas.getContext('2d');
        if (typeof canvas.addEventListener === 'function') {
          let dragging = false;
          const applyPointer = (ev) => {
            if (runtime.answered || !runtime.currentRound || runtime.currentRound.inputType !== 'slider' || !runtime.currentRound.slider) return;
            const rect = canvas.getBoundingClientRect();
            const frac = Math.max(0, Math.min(1, (ev.clientX - rect.left) / Math.max(1, rect.width)));
            const sl = runtime.currentRound.slider;
            const rawVal = sl.min + frac * (sl.max - sl.min);
            const snapped = Math.round(rawVal / sl.step) * sl.step;
            const clamped = Math.max(sl.min, Math.min(sl.max, roundVal(snapped, 2)));
            if (clamped !== runtime.sliderValue) {
              runtime.sliderValue = clamped;
              const slInp = typeof document !== 'undefined' ? document.getElementById('game-slider-inp') : null;
              if (slInp) slInp.value = String(clamped);
              const readout = typeof document !== 'undefined' ? document.getElementById('game-slider-readout') : null;
              if (readout) readout.textContent = roundVal(clamped, 2) + (sl.unit ? ' ' + sl.unit : '');
              synth.play('sliderTick', Math.round(frac * 12));
            }
          };
          const onDown = (ev) => { dragging = true; applyPointer(ev); };
          const onMove = (ev) => { if (dragging) applyPointer(ev); };
          const onUp = () => { dragging = false; };
          canvas.addEventListener('pointerdown', onDown);
          canvas.addEventListener('pointermove', onMove);
          if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
            window.addEventListener('pointerup', onUp);
          }
          runtime.pointerCleanup = () => {
            canvas.removeEventListener('pointerdown', onDown);
            canvas.removeEventListener('pointermove', onMove);
            if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
              window.removeEventListener('pointerup', onUp);
            }
          };
        }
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
    resetToHub() {
      unmount();
      runtime.view = 'hub';
      runtime.selectedGameId = null;
      runtime.summary = null;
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
