/**
 * AddMath Mudah — Games Pack A v5.0 (Games 1–3, Form 4)
 * Living Arcade Studio Edition:
 *   1. func-factory     (f4-c1)            — theme: 'factory'
 *   2. parabola-archer  (f4-c2, f4-c3)     — theme: 'archery'
 *   3. log-alchemy      (f4-c4, f4-c5, f4-c10) — theme: 'alchemy'
 *
 * Pure zero-build vanilla JS IIFE attaching to window.AddMathApp.games.
 * Node VM createMockCanvas() safe (no unguarded createRadialGradient / missing v5 draw helpers).
 */
window.AddMathApp = window.AddMathApp || {};

(function (App) {
  'use strict';

  const G = App.games;
  if (!G || typeof G.register !== 'function') return;

  const U = G._util || {};
  const { makeChoices, numChoices, roundVal, pickLang } = U;
  const D = U.draw || {};

  // Safe Canvas TeX stripper (fallback when loaded standalone / older mock)
  const stripTex = typeof U.stripTexForCanvas === 'function'
    ? U.stripTexForCanvas
    : function fallbackStrip(str) {
      return String(str == null ? '' : str)
        .replace(/\$/g, '')
        .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '$1/$2')
        .replace(/\\sqrt\{([^{}]+)\}/g, '√$1')
        .replace(/\\log_\{([^{}]+)\}/g, 'log_$1')
        .replace(/\\log_([0-9a-zA-Z]+)/g, 'log_$1')
        .replace(/\\pi/g, 'π')
        .replace(/\\theta/g, 'θ')
        .replace(/\\Delta/g, 'Δ')
        .replace(/\\alpha/g, 'α')
        .replace(/\\beta/g, 'β')
        .replace(/\\infty/g, '∞')
        .replace(/\\times/g, '×')
        .replace(/\\div/g, '÷')
        .replace(/\\cdot/g, '·')
        .replace(/\\le/g, '≤')
        .replace(/\\ge/g, '≥')
        .replace(/\\ne/g, '≠')
        .replace(/\\pm/g, '±')
        .replace(/\\Rightarrow/g, '⇒')
        .replace(/\^2/g, '²')
        .replace(/\^3/g, '³')
        .replace(/\^{-1}/g, '⁻¹')
        .replace(/\\[a-zA-Z]+/g, '')
        .replace(/[{}]/g, '')
        .trim();
    };

  // Safe v5.0 draw helper wrappers (guarantees zero throws on createMockCanvas / standalone loads)
  function safeRadialGlow(ctx, x, y, rInner, rOuter, colInner, colOuter) {
    if (typeof ctx.createRadialGradient === 'function') {
      const g = ctx.createRadialGradient(x, y, rInner, x, y, rOuter);
      g.addColorStop(0, colInner);
      g.addColorStop(1, colOuter);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, rOuter, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.save();
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = colInner;
      ctx.beginPath();
      ctx.arc(x, y, rOuter * 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function safeWorldBg(ctx, w, h, t, theme, opts) {
    if (typeof D.worldBg === 'function') {
      D.worldBg(ctx, w, h, t, theme, opts || {});
      return;
    }
    const accent = (opts && opts.accent) || '#38bdf8';
    const fever = Boolean(opts && opts.fever);
    if (typeof D.arcadeBg === 'function') {
      D.arcadeBg(ctx, w, h, t, accent, fever);
      return;
    }
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#071120');
    bg.addColorStop(1, '#0f172a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
  }

  function safeBossEntity(ctx, x, y, r, opts) {
    if (typeof D.bossEntity === 'function') {
      D.bossEntity(ctx, x, y, r, opts || {});
      return;
    }
    const o = opts || {};
    const t = o.t || 0;
    const accent = o.accent || '#f43f5e';
    const hpFrac = o.hpFrac !== undefined ? Math.max(0, Math.min(1, o.hpFrac)) : 1;
    ctx.save();
    safeRadialGlow(ctx, x, y, 4, r * 1.9, accent + '66', 'rgba(0,0,0,0)');
    ctx.translate(x, y);
    ctx.rotate(t * 0.7);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const rad = i % 2 === 0 ? r * 1.15 : r * 0.85;
      if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.strokeStyle = 'rgba(148,163,184,0.28)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y, r * 1.32, -Math.PI / 2, Math.PI * 1.5);
    ctx.stroke();
    ctx.strokeStyle = o.phase === 2 ? '#fb7185' : '#fbbf24';
    ctx.beginPath();
    ctx.arc(x, y, r * 1.32, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * hpFrac);
    ctx.stroke();
    ctx.restore();
  }

  function safeTelegraphZone(ctx, x, y, zw, zh, chargeFrac, color) {
    if (!(chargeFrac > 0.01)) return;
    if (typeof D.telegraphZone === 'function') {
      D.telegraphZone(ctx, x, y, zw, zh, chargeFrac, color || '#ff4a2e');
      return;
    }
    ctx.save();
    ctx.globalAlpha = 0.14 + chargeFrac * 0.28;
    ctx.fillStyle = color || '#ff4a2e';
    ctx.fillRect(x, y, zw, zh);
    ctx.strokeStyle = color || '#ff4a2e';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, zw, zh);
    ctx.restore();
  }

  function safeGaugeArc(ctx, cx, cy, r, frac, color, label, valText) {
    if (typeof D.gaugeArc === 'function') {
      D.gaugeArc(ctx, cx, cy, r, frac, color, label, valText);
      return;
    }
    const f = Math.max(0, Math.min(1, frac || 0));
    ctx.save();
    ctx.strokeStyle = 'rgba(148,163,184,0.25)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI * 0.78, Math.PI * 2.22);
    ctx.stroke();
    ctx.strokeStyle = color || '#38bdf8';
    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI * 0.78, Math.PI * 0.78 + Math.PI * 1.44 * f);
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 11px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (valText) ctx.fillText(valText, cx, cy - 2);
    if (label) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '700 9px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(label, cx, cy + r * 0.56);
    }
    ctx.restore();
  }

  function safeHudTag(ctx, text, x, y, color) {
    if (typeof D.hudTag === 'function') {
      D.hudTag(ctx, text, x, y, color);
      return;
    }
    ctx.save();
    ctx.font = '800 11px "Plus Jakarta Sans", system-ui, sans-serif';
    const padX = 9;
    const tw = Math.max(60, ctx.measureText(text).width + padX * 2);
    D.roundRect(ctx, x, y, tw, 22, 11);
    ctx.fillStyle = 'rgba(15,23,42,0.82)';
    ctx.fill();
    ctx.strokeStyle = color || '#38bdf8';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + padX, y + 11);
    ctx.restore();
  }

  function safeNeonLine(ctx, pathFn, color, lw, glowAlpha) {
    if (typeof D.neonLine === 'function') {
      D.neonLine(ctx, pathFn, color, lw, glowAlpha);
      return;
    }
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lw || 2.5;
    ctx.beginPath();
    pathFn(ctx);
    ctx.stroke();
    ctx.restore();
  }

  function safeGlowOrb(ctx, x, y, r, color, label) {
    if (typeof D.glowOrb === 'function') {
      D.glowOrb(ctx, x, y, r, color, label);
      return;
    }
    ctx.save();
    safeRadialGlow(ctx, x, y, 2, r * 1.9, color + '88', 'rgba(0,0,0,0)');
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    if (label) {
      ctx.fillStyle = '#f8fafc';
      ctx.font = '800 11px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(stripTex(label), x, y);
    }
    ctx.restore();
  }

  function safeEnergyBeam(ctx, x1, y1, x2, y2, color, t, alpha) {
    if (typeof D.energyBeam === 'function') {
      D.energyBeam(ctx, x1, y1, x2, y2, color, t, alpha);
      return;
    }
    ctx.save();
    ctx.globalAlpha = alpha !== undefined ? alpha : 0.9;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
  }

  function safeStar(ctx, x, y, r, color, rot) {
    if (typeof D.star === 'function') {
      D.star(ctx, x, y, r, color, rot);
      return;
    }
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot || 0);
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const rad = i % 2 === 0 ? r : r * 0.4;
      if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function getBossHpFrac(s) {
    if (typeof s.bossHpFrac === 'number' && Number.isFinite(s.bossHpFrac)) return Math.max(0, Math.min(1, s.bossHpFrac));
    if (s.bossMaxHp > 0 && typeof s.bossHp === 'number') return Math.max(0, Math.min(1, s.bossHp / s.bossMaxHp));
    return 1;
  }

  function getWorldOpts(s, accent) {
    return {
      accent,
      fever: Boolean(s.fever),
      hyper: Boolean(s.hyper || (s.combo && s.combo >= 5)),
      frozen: Boolean(s.frozen || (s.freezeTimer && s.freezeTimer > 0)),
      bossPhase: s.bossPhase || ((s.level === 11 && getBossHpFrac(s) < 0.4) ? 2 : (s.level === 11 ? 1 : 0))
    };
  }

  // Shared organic flanking target layout (leaves center 26%..74% clear, avoids HUD y<66 & bottom y>h-22)
  function makeFlankTargets(w, h, shape, yTopFrac, yBotFrac) {
    const r = Math.max(19, Math.min(34, Math.min(w * 0.068, h * 0.105)));
    const minY = Math.min(h * 0.5, 66 + r);
    const maxY = Math.max(minY + 4, h - 22 - r);
    const y1 = Math.max(minY, Math.min(maxY - (maxY > minY + r * 2.1 ? r * 1.4 : 0), h * (yTopFrac || 0.36)));
    const y2 = Math.min(maxY, Math.max(y1 + (maxY > minY + r * 2.4 ? Math.min(r * 2.6, maxY - minY) : 0), h * (yBotFrac || 0.74)));
    const edgePad = r + 20;
    const lx = Math.max(edgePad, Math.min(w * 0.145, w * 0.25 - r));
    const rx = Math.min(w - edgePad, Math.max(w * 0.855, w * 0.75 + r));
    return [
      { idx: 0, x: lx, y: y1, r, shape },
      { idx: 1, x: rx, y: y1, r, shape },
      { idx: 2, x: lx, y: y2, r, shape },
      { idx: 3, x: rx, y: y2, r, shape }
    ];
  }

  function snapToSlider(val, slider) {
    const min = slider.min;
    const max = slider.max;
    const step = slider.step || 0.5;
    const clamped = Math.max(min, Math.min(max, val));
    const snapped = Math.round((clamped - min) / step) * step + min;
    return roundVal(Math.max(min, Math.min(max, snapped)), 2);
  }

  // Exact math formatting helpers
  function gcd(a, b) {
    let x = Math.abs(Math.round(a));
    let y = Math.abs(Math.round(b));
    while (y) {
      const tmp = x % y;
      x = y;
      y = tmp;
    }
    return x || 1;
  }

  function fracTex(num, den) {
    if (den === 0) return '0';
    let n = num;
    let d = den;
    if (d < 0) { n = -n; d = -d; }
    if (n === 0) return '0';
    const g = gcd(n, d);
    n /= g;
    d /= g;
    if (d === 1) return String(n);
    return n < 0 ? '-\\frac{' + Math.abs(n) + '}{' + d + '}' : '\\frac{' + n + '}{' + d + '}';
  }

  function signedTerm(val, isFirst) {
    if (val === 0) return isFirst ? '0' : '';
    if (isFirst) return String(val);
    return val > 0 ? '+ ' + val : '- ' + Math.abs(val);
  }

  function fmtLinear(a, b, varName) {
    const v = varName || 'x';
    if (a === 0) return String(b);
    const aPart = a === 1 ? v : (a === -1 ? '-' + v : a + v);
    if (b === 0) return aPart;
    return b > 0 ? aPart + ' + ' + b : aPart + ' - ' + Math.abs(b);
  }

  function fmtQuad(a, b, c, varName) {
    const v = varName || 'x';
    const parts = [];
    if (a !== 0) parts.push(a === 1 ? v + '^2' : (a === -1 ? '-' + v + '^2' : a + v + '^2'));
    if (b !== 0) {
      const ab = Math.abs(b);
      const term = ab === 1 ? v : ab + v;
      parts.push(parts.length ? (b > 0 ? '+ ' + term : '- ' + term) : (b < 0 ? '-' + term : term));
    }
    if (c !== 0 || parts.length === 0) {
      parts.push(parts.length ? (c > 0 ? '+ ' + c : '- ' + Math.abs(c)) : String(c));
    }
    return parts.join(' ');
  }

  function fmtVertex(a, h, k) {
    const aStr = a === 1 ? '' : (a === -1 ? '-' : String(a));
    let sq;
    if (h === 0) sq = 'x^2';
    else if (h > 0) sq = '(x - ' + h + ')^2';
    else sq = '(x + ' + Math.abs(h) + ')^2';
    if (k === 0) return aStr + sq;
    return aStr + sq + (k > 0 ? ' + ' + k : ' - ' + Math.abs(k));
  }

  function fmtFactor(r) {
    if (r === 0) return 'x';
    return r > 0 ? '(x - ' + r + ')' : '(x + ' + Math.abs(r) + ')';
  }

  function fmtShiftedAbs(a, b, c) {
    const inner = fmtLinear(a, b);
    if (c === 0) return '|' + inner + '|';
    return '|' + inner + '| ' + (c > 0 ? '+ ' + c : '- ' + Math.abs(c));
  }

  function fmtRatTex(a, b, c, d) {
    return '\\frac{' + fmtLinear(a, b) + '}{' + fmtLinear(c, d) + '}';
  }

  function fmtParenNeg(n) {
    return n < 0 ? '(' + n + ')' : String(n);
  }

  function fmtAddC(c) {
    return c >= 0 ? '+ ' + c : '- ' + Math.abs(c);
  }

  function uniqueChoices(correct, traps, rng, lang, fallbackPool) {
    const clean = (x) => (typeof x === 'string' ? x : pickLang(x, lang));
    const corrStr = clean(correct);
    const seen = new Set([corrStr]);
    const list = [];
    for (let i = 0; i < traps.length; i++) {
      const s = clean(traps[i]);
      if (s && !seen.has(s)) {
        seen.add(s);
        list.push(s);
      }
    }
    const pool = fallbackPool || [];
    for (let i = 0; list.length < 3 && i < pool.length; i++) {
      const s = clean(pool[i]);
      if (s && !seen.has(s)) {
        seen.add(s);
        list.push(s);
      }
    }
    return makeChoices(corrStr, list, rng, lang);
  }

  function numericChoices(ans, step, rng, suffix) {
    const suf = suffix || '';
    const fmt = (v) => '$' + roundVal(v, 2) + suf + '$';
    const s = Math.max(0.5, Math.abs(step || 1));
    const raw = [ans + s, ans - s, ans + s * 2, ans - s * 2, -ans, ans + s * 3, ans - s * 3, ans + 1, ans - 1, ans + 2, ans - 2];
    const traps = raw.filter((v) => Math.abs(v - ans) > 1e-6).map(fmt);
    return uniqueChoices(fmt(ans), traps, rng, 'bm', [fmt(ans + 4), fmt(ans - 4), fmt(ans + 5)]);
  }

  function drawConnectorRails(ctx, w, h, origin, targets, color, t) {
    if (!targets || !targets.length) return;
    ctx.save();
    ctx.setLineDash([5, 6]);
    ctx.lineDashOffset = -(t * 22);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.4;
    ctx.globalAlpha = 0.28;
    for (let i = 0; i < targets.length; i++) {
      const tg = targets[i];
      ctx.beginPath();
      ctx.moveTo(origin.x, origin.y);
      const mx = (origin.x + tg.x) * 0.5;
      ctx.quadraticCurveTo(mx, origin.y, tg.x, tg.y);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  function drawGear(ctx, gx, gy, rad, teeth, rot, strokeCol) {
    ctx.save();
    ctx.translate(gx, gy);
    ctx.rotate(rot);
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, rad, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, rad * 0.38, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < teeth; i++) {
      const a = (i * Math.PI * 2) / teeth;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      ctx.lineTo(Math.cos(a) * (rad + 5), Math.sin(a) * (rad + 5));
      ctx.stroke();
    }
    ctx.restore();
  }

  // =========================================================================
  // GAME 1: func-factory (Form 4, f4-c1) — Cyber Neon Conveyor Arena
  // =========================================================================
  function funcLayoutTargets(w, h) {
    return makeFlankTargets(w, h, 'gate', 0.37, 0.74);
  }

  function funcLaunchOrigin(w, h) {
    return { x: w * 0.5, y: h * 0.53 };
  }

  function funcPointerToSlider(px, py, w, h, slider, visual) {
    const v = visual || {};
    const sl = slider || { min: -5, max: 5, step: 0.5 };
    if (v.kind === 'vgraph') {
      const ox = w * 0.5;
      const sc = Math.min(w * 0.72, h * 0.78) / 10;
      const oy = h * 0.64;
      if (v.sliderTarget === 'x') {
        return snapToSlider((px - ox) / sc, sl);
      }
      return snapToSlider((oy - py) / sc, sl);
    }
    const frac = Math.max(0, Math.min(1, (px - w * 0.18) / Math.max(1, w * 0.64)));
    return snapToSlider(sl.min + frac * (sl.max - sl.min), sl);
  }

  function drawFuncFactory(ctx, w, h, s, lang, isDark) {
    const v = s.visual || {};
    const t = s.t ?? s.time ?? 0;
    const ap = s.actionPhase || 0;
    const fever = Boolean(s.fever);
    const frozen = Boolean(s.frozen || (s.freezeTimer && s.freezeTimer > 0));
    const accent = fever ? '#fbbf24' : (frozen ? '#67e8f9' : '#38bdf8');
    const isChoice = s.round && s.round.inputType === 'choice';
    const isBoss = s.level === 11 || Boolean(v.isBoss);
    const motionT = frozen ? t * 0.25 : t;

    safeWorldBg(ctx, w, h, motionT, 'factory', getWorldOpts(s, accent));

    if (isChoice) {
      drawConnectorRails(ctx, w, h, funcLaunchOrigin(w, h), funcLayoutTargets(w, h), accent, motionT);
    }

    // Center frame width keeps left/right Reactor Routing Gates unobstructed
    const padX = isChoice ? w * 0.23 : Math.max(24, w * 0.08);
    const plotL = padX;
    const plotR = w - padX;
    const plotW = Math.max(120, plotR - plotL);
    const cx = w * 0.5;

    // 1) Interactive V-Graph Prism (L4, L5)
    if (v.kind === 'vgraph') {
      const ox = cx;
      const oy = h * 0.64;
      const sc = Math.min(plotW * 0.9, h * 0.78) / 10;
      const a = v.a !== undefined ? v.a : 1;
      const b = v.b !== undefined ? v.b : 0;
      const c = v.c !== undefined ? v.c : 0;
      const sign = v.invert ? -1 : 1;
      const vx = -b / a;
      const vy = c;

      ctx.save();
      D.roundRect(ctx, plotL, 52, plotW, h - 72, 16);
      ctx.fillStyle = isDark ? 'rgba(7,15,32,0.72)' : 'rgba(15,23,42,0.76)';
      ctx.fill();
      ctx.strokeStyle = accent + '55';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.clip();

      D.grid(ctx, w, h, ox, oy, sc, 'rgba(148,163,184,0.14)');
      D.axes(ctx, w, h, ox, oy, 'rgba(203,213,225,0.62)');

      // Shimmering floor/ceiling mirror band at y = c
      const cPy = oy - c * sc;
      safeNeonLine(ctx, (cc) => { cc.moveTo(plotL, cPy); cc.lineTo(plotR, cPy); }, '#2dd4bf', 1.5, 0.14);

      // Prism triangle glow beneath vertex
      const vpx = ox + vx * sc;
      const vpy = oy - vy * sc;
      safeRadialGlow(ctx, vpx, vpy, 3, sc * 2.2, '#34d39955', 'rgba(0,0,0,0)');

      // True V-graph curve
      const curveCol = s.answered && s.correct === false ? '#f87171' : '#38bdf8';
      safeNeonLine(ctx, (cc) => {
        let first = true;
        for (let px = plotL; px <= plotR; px += 3) {
          const x = (px - ox) / sc;
          const y = sign * Math.abs(a * x + b) + c;
          const py = oy - y * sc;
          if (first) { cc.moveTo(px, py); first = false; }
          else cc.lineTo(px, py);
        }
      }, curveCol, 3, 0.28);

      // Live slider laser blade (horizontal for range min/max, vertical for vertex x)
      if (s.round && s.round.inputType === 'slider') {
        const sv = Number.isFinite(s.sliderValue) ? s.sliderValue : 0;
        ctx.save();
        ctx.setLineDash([7, 5]);
        if (v.sliderTarget === 'x') {
          const sx = ox + sv * sc;
          safeNeonLine(ctx, (cc) => { cc.moveTo(sx, 54); cc.lineTo(sx, h - 22); }, '#fbbf24', 2.4, 0.28);
          // Live point riding on graph
          const sy = sign * Math.abs(a * sv + b) + c;
          const spy = oy - sy * sc;
          safeGlowOrb(ctx, sx, spy, 7, '#fbbf24', '');
        } else {
          const spy = oy - sv * sc;
          safeNeonLine(ctx, (cc) => { cc.moveTo(plotL, spy); cc.lineTo(plotR, spy); }, '#fbbf24', 2.4, 0.28);
        }
        ctx.restore();
        const tagTxt = v.sliderTarget === 'x'
          ? 'x = ' + roundVal(sv, 2)
          : 'y = ' + roundVal(sv, 2);
        safeHudTag(ctx, tagTxt, cx - 34, 58, '#fbbf24');
      }

      // Vertex beacon
      safeGlowOrb(ctx, vpx, vpy, 7.5 + Math.sin(motionT * 5) * 1.4, '#34d399', '');
      ctx.restore();

      safeHudTag(ctx, stripTex(v.label || 'y = |ax+b|'), plotL + 8, 56, accent);
      return;
    }

    // 2) Vertical / Horizontal Line Laser Scanner (L2)
    if (v.kind === 'vlt') {
      const ox = cx;
      const oy = h * 0.54;
      const sc = Math.min(plotW * 0.72, h * 0.72) / 7;
      const cType = v.curveType || (v.isFunc ? 'parabola' : 'circle');
      const testMode = v.testMode || 'vlt';

      ctx.save();
      D.roundRect(ctx, plotL, 52, plotW, h - 72, 16);
      ctx.fillStyle = isDark ? 'rgba(7,15,32,0.72)' : 'rgba(15,23,42,0.76)';
      ctx.fill();
      ctx.strokeStyle = accent + '55';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.clip();

      D.grid(ctx, w, h, ox, oy, sc, 'rgba(148,163,184,0.13)');
      D.axes(ctx, w, h, ox, oy, 'rgba(203,213,225,0.6)');

      // Draw selected relation curve
      safeNeonLine(ctx, (cc) => {
        if (cType === 'circle') {
          cc.arc(ox, oy, sc * 2.0, 0, Math.PI * 2);
        } else if (cType === 'sideways') {
          let first = true;
          for (let py = oy - sc * 2.3; py <= oy + sc * 2.3; py += 3) {
            const y = (oy - py) / sc;
            const x = 0.55 * y * y - 1.5;
            const px = ox + x * sc;
            if (first) { cc.moveTo(px, py); first = false; }
            else cc.lineTo(px, py);
          }
        } else if (cType === 'cubic') {
          let first = true;
          for (let px = plotL + 10; px <= plotR - 10; px += 3) {
            const x = (px - ox) / sc;
            const y = 0.22 * x * x * x;
            const py = oy - y * sc;
            if (py < 40 || py > h - 10) { first = true; continue; }
            if (first) { cc.moveTo(px, py); first = false; }
            else cc.lineTo(px, py);
          }
        } else if (cType === 'hyperbola') {
          for (const branch of [-1, 1]) {
            let first = true;
            for (let dx = 0.38; dx <= 3.0; dx += 0.08) {
              const x = branch * dx;
              const y = 1.15 / x;
              const px = ox + x * sc;
              const py = oy - y * sc;
              if (py < 48 || py > h - 18) { first = true; continue; }
              if (first) { cc.moveTo(px, py); first = false; }
              else cc.lineTo(px, py);
            }
          }
        } else {
          let first = true;
          for (let px = plotL + 12; px <= plotR - 12; px += 3) {
            const x = (px - ox) / sc;
            const y = 0.32 * x * x - 1.2;
            const py = oy - y * sc;
            if (py < 44 || py > h - 14) { first = true; continue; }
            if (first) { cc.moveTo(px, py); first = false; }
            else cc.lineTo(px, py);
          }
        }
      }, '#60a5fa', 3, 0.28);

      const laserCol = v.passTest ? '#34d399' : '#f87171';
      if (testMode === 'hlt') {
        const ly = oy + Math.sin(motionT * 1.45) * sc * 1.2;
        safeNeonLine(ctx, (cc) => { cc.moveTo(plotL, ly); cc.lineTo(plotR, ly); }, laserCol, 2.2, 0.3);
        const relY = (oy - ly) / sc;
        if (cType === 'cubic') {
          const rx = Math.cbrt(relY / 0.22);
          safeGlowOrb(ctx, ox + rx * sc, ly, 6.5, '#34d399', '');
        } else if (cType === 'parabola' && relY > -1.2) {
          const dx = Math.sqrt((relY + 1.2) / 0.32) * sc;
          safeGlowOrb(ctx, ox - dx, ly, 6.5, '#f87171', '');
          safeGlowOrb(ctx, ox + dx, ly, 6.5, '#f87171', '');
        }
      } else {
        const sweepSpan = cType === 'hyperbola' ? sc * 1.8 : sc * 1.55;
        let lx = ox + Math.sin(motionT * 1.55) * sweepSpan;
        if (cType === 'hyperbola' && Math.abs(lx - ox) < sc * 0.42) lx = ox + (lx >= ox ? sc * 0.42 : -sc * 0.42);
        safeNeonLine(ctx, (cc) => { cc.moveTo(lx, 54); cc.lineTo(lx, h - 22); }, laserCol, 2.2, 0.3);
        const relX = (lx - ox) / sc;
        if (cType === 'circle') {
          const r2 = 4.0 - relX * relX;
          if (r2 >= 0) {
            const dy = Math.sqrt(r2) * sc;
            safeGlowOrb(ctx, lx, oy - dy, 6.5, '#f87171', '');
            safeGlowOrb(ctx, lx, oy + dy, 6.5, '#f87171', '');
          }
        } else if (cType === 'sideways') {
          const y2 = (relX + 1.5) / 0.55;
          if (y2 >= 0) {
            const dy = Math.sqrt(y2) * sc;
            safeGlowOrb(ctx, lx, oy - dy, 6.5, '#f87171', '');
            safeGlowOrb(ctx, lx, oy + dy, 6.5, '#f87171', '');
          }
        } else if (cType === 'cubic') {
          safeGlowOrb(ctx, lx, oy - (0.22 * relX * relX * relX) * sc, 6.5, '#34d399', '');
        } else if (cType === 'hyperbola') {
          safeGlowOrb(ctx, lx, oy - (1.15 / relX) * sc, 6.5, '#34d399', '');
        } else {
          safeGlowOrb(ctx, lx, oy - (0.32 * relX * relX - 1.2) * sc, 6.5, '#34d399', '');
        }
      }
      ctx.restore();

      const badgeTxt = testMode === 'hlt'
        ? (lang === 'en' ? 'HORIZONTAL LINE TEST' : 'UJIAN GARIS MENDATAR')
        : (lang === 'en' ? 'VERTICAL LINE LASER' : 'LASER GARIS MENCANCANG');
      safeHudTag(ctx, badgeTxt, plotL + 8, 56, laserCol);
      return;
    }

    // 3) Mapping Core Pods (L1)
    if (v.kind === 'arrow') {
      const dom = v.dom || [1, 2, 3];
      const cod = v.cod || [2, 4, 6, 8];
      const links = v.links || [[0, 0], [1, 1], [2, 2]];
      const spanX = Math.min(plotW * 0.31, 118);
      const leftX = cx - spanX;
      const rightX = cx + spanX;
      const podW = Math.min(92, plotW * 0.34);
      const podTop = Math.max(76, h * 0.24);
      const podH = Math.min(h - podTop - 28, h * 0.62);

      const drawPod = (pcx, col, title) => {
        ctx.save();
        D.roundRect(ctx, pcx - podW / 2, podTop, podW, podH, Math.min(42, podW * 0.44));
        const pg = ctx.createLinearGradient(pcx, podTop, pcx, podTop + podH);
        pg.addColorStop(0, 'rgba(15,23,42,0.88)');
        pg.addColorStop(1, 'rgba(30,41,59,0.72)');
        ctx.fillStyle = pg;
        ctx.fill();
        ctx.strokeStyle = col;
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '800 11px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(title, pcx, podTop - 10);
        ctx.restore();
      };
      drawPod(leftX, '#38bdf8', 'Domain X');
      drawPod(rightX, '#2dd4bf', lang === 'en' ? 'Codomain Y' : 'Kodomain Y');

      links.forEach((lk, li) => {
        const y1 = podTop + 26 + lk[0] * ((podH - 52) / Math.max(1, dom.length - 1));
        const y2 = podTop + 22 + lk[1] * ((podH - 44) / Math.max(1, cod.length - 1));
        const isQuery = v.queryIdx === lk[0];
        const col = isQuery ? '#fbbf24' : (li % 2 === 0 ? '#2dd4bf' : '#60a5fa');
        safeEnergyBeam(ctx, leftX + 10, y1, rightX - 10, y2, col, motionT + li * 0.35, isQuery ? 1 : 0.72);
      });

      dom.forEach((val, i) => {
        const y = podTop + 26 + i * ((podH - 52) / Math.max(1, dom.length - 1));
        const isQ = v.queryIdx === i && !v.reverse;
        safeGlowOrb(ctx, leftX, y, isQ ? 12 + Math.sin(motionT * 5) * 1.4 : 10, isQ ? '#fbbf24' : '#38bdf8', String(val));
      });
      cod.forEach((val, i) => {
        const y = podTop + 22 + i * ((podH - 44) / Math.max(1, cod.length - 1));
        const used = links.some((lk) => lk[1] === i);
        const isQ = v.queryIdx === i && v.reverse;
        const lbl = (v.hideCodIdx === i) ? '?' : String(val);
        safeGlowOrb(ctx, rightX, y, isQ ? 12 + Math.sin(motionT * 5) * 1.4 : (used ? 10 : 8), isQ ? '#fbbf24' : (used ? '#34d399' : '#475569'), lbl);
      });

      safeHudTag(ctx, stripTex(v.badge || (lang === 'en' ? 'MAPPING CORE' : 'TERAS PEMETAAN')), cx - 58, 54, accent);
      return;
    }

    // 4) Boss Reactor Core Meltdown (L11)
    if (isBoss) {
      const hpFrac = getBossHpFrac(s);
      const bossY = h * 0.39;
      const bossR = Math.max(26, Math.min(44, h * 0.13));
      const phase = s.bossPhase || (hpFrac < 0.4 ? 2 : 1);
      safeTelegraphZone(ctx, plotL, bossY - bossR, plotW, bossR * 2, s.bossCharge || 0, '#ff4a2e');

      // Flanking holographic gears spinning behind boss
      drawGear(ctx, cx - bossR * 2.1, bossY, bossR * 0.55, 8, motionT * 1.4, '#38bdf866');
      drawGear(ctx, cx + bossR * 2.1, bossY, bossR * 0.55, 8, -motionT * 1.4, '#2dd4bf66');

      safeBossEntity(ctx, cx, bossY, bossR, {
        hpFrac,
        phase,
        hitFlash: s.bossHitFlash || 0,
        chargeFrac: s.bossCharge || 0,
        t: motionT,
        accent: phase === 2 ? '#fb7185' : '#38bdf8',
        style: 'reactor'
      });

      // Conveyor stage below boss
      const beltY = h * 0.72;
      D.roundRect(ctx, plotL + 6, beltY, plotW - 12, 16, 8);
      ctx.fillStyle = '#0f172a';
      ctx.fill();
      ctx.strokeStyle = phase === 2 ? '#fb7185' : accent;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      const machines = v.machines || ['f = ?', 'g(x)'];
      const bw = Math.min(138, (plotW - 54) / 2);
      const gap = 22;
      const sx = cx - (bw * machines.length + gap * (machines.length - 1)) / 2;
      machines.forEach((lbl, idx) => {
        const bx = sx + idx * (bw + gap);
        D.roundRect(ctx, bx, beltY - 36, bw, 32, 10);
        ctx.fillStyle = idx === 0 ? 'rgba(30,64,175,0.88)' : 'rgba(15,118,110,0.88)';
        ctx.fill();
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = '#f8fafc';
        ctx.font = '800 12px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(stripTex(lbl), bx + bw / 2, beltY - 20);
      });
      if (machines.length === 2) {
        safeEnergyBeam(ctx, sx + bw, beltY - 20, sx + bw + gap, beltY - 20, '#fbbf24', motionT, 1);
      }
      safeHudTag(ctx, stripTex(v.badge || 'BOSS: REACTOR CORE'), cx - 72, 54, phase === 2 ? '#fb7185' : '#fbbf24');
      return;
    }

    // 5) Default: Multi-Track Conveyor Reactor Machine (L3, L6, L7, L8, L9, L10)
    const beltY = h * 0.67;
    const railTop = h * 0.25;
    ctx.save();
    // Upper telemetry rail & lower conveyor belt
    ctx.strokeStyle = accent + '38';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(plotL + 10, railTop);
    ctx.lineTo(plotR - 10, railTop);
    ctx.stroke();

    // Main conveyor belt
    D.roundRect(ctx, plotL + 6, beltY, plotW - 12, 18, 9);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Secondary return track
    D.roundRect(ctx, plotL + 22, beltY + 24, plotW - 44, 8, 4);
    ctx.fillStyle = 'rgba(15,23,42,0.75)';
    ctx.fill();
    ctx.strokeStyle = '#2dd4bf55';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Animated chevron stripes along belt
    const spd = fever ? 115 : 64;
    const off = (motionT * spd) % 24;
    ctx.strokeStyle = accent + '88';
    ctx.lineWidth = 2;
    for (let sx = plotL + 16 + off; sx < plotR - 16; sx += 24) {
      ctx.beginPath();
      ctx.moveTo(sx, beltY + 3);
      ctx.lineTo(sx - 6, beltY + 15);
      ctx.stroke();
    }

    // Central rotating holographic gears behind machine chambers
    drawGear(ctx, cx - Math.min(82, plotW * 0.24), h * 0.45, 22, 8, motionT * 1.4, accent + '55');
    drawGear(ctx, cx + Math.min(82, plotW * 0.24), h * 0.45, 18, 6, -motionT * 1.8, '#2dd4bf55');

    // Machine chamber(s)
    const boxes = v.machines || [v.label || 'f(x)'];
    const gap = 18;
    const bw = boxes.length > 1
      ? Math.min(138, (plotW * 0.72 - gap) / 2)
      : Math.min(196, plotW * 0.56);
    const totalW = bw * boxes.length + gap * (boxes.length - 1);
    const startX = cx - totalW / 2;
    const by = h * 0.30;
    const bh = Math.min(118, h * 0.34);

    boxes.forEach((lbl, idx) => {
      const bx = startX + idx * (bw + gap);
      const col = idx % 2 === 0 ? '#2563eb' : '#0d9488';
      D.roundRect(ctx, bx, by, bw, bh, 16);
      const bg = ctx.createLinearGradient(bx, by, bx, by + bh);
      bg.addColorStop(0, col);
      bg.addColorStop(1, '#0f172a');
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.strokeStyle = fever ? '#fbbf24' : '#93c5fd';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      drawGear(ctx, bx + bw - 18, by + 18, 6.5, 6, motionT * (fever ? 4.2 : 2.1) * (idx % 2 === 0 ? 1 : -1), '#fde68a');

      ctx.fillStyle = '#ffffff';
      ctx.font = '800 ' + (boxes.length > 1 ? 13 : 14) + 'px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(stripTex(lbl), bx + bw / 2, by + bh / 2 + 4);
    });
    if (boxes.length === 2) {
      safeEnergyBeam(ctx, startX + bw, by + bh * 0.5, startX + bw + gap, by + bh * 0.5, '#fbbf24', motionT, 1);
    }

    // Input / Output pulsing energy orbs moving cleanly along conveyor
    const phase = s.answered ? (s.correct ? Math.min(1, 0.35 + ap * 0.65) : 0.42) : (motionT * (fever ? 0.85 : 0.55)) % 1;
    const inStart = plotL + 18;
    const inEnd = Math.max(inStart + 12, startX - 18);
    const outStart = Math.min(plotR - 18, startX + totalW + 18);
    const outEnd = plotR - 18;
    const inOrbX = inStart + phase * (inEnd - inStart);
    const outOrbX = outStart + phase * (outEnd - outStart);
    safeGlowOrb(ctx, inOrbX, beltY - 19, 17, '#f59e0b', stripTex(v.inLabel || 'x'));
    const outCol = s.answered && s.correct === false ? '#ef4444' : '#10b981';
    safeGlowOrb(ctx, outOrbX, beltY - 19, 17 + (s.answered && s.correct ? Math.sin(ap * Math.PI) * 6 : 0), outCol, stripTex(v.outLabel || '?'));

    ctx.restore();
    safeHudTag(ctx, stripTex(v.badge || (lang === 'en' ? 'FUNCTION REACTOR' : 'REAKTOR FUNGSI')), plotL + 8, 56, accent);
  }

  const funcLevels = [
    // L1: Domain & Image (Easy linear+ -> Med neg/quadratic -> Hard reverse object)
    {
      title: { bm: 'Domain & Imej', en: 'Domain & Image' },
      generate(mode, rng, lang) {
        if (mode === 'hard') {
          const a = rng.pick([2, 3, -2, -3]);
          const b = rng.int(-4, 5);
          const xStart = rng.int(-1, 3);
          const dom = [xStart, xStart + 1, xStart + 2];
          const cod = dom.map((x) => a * x + b);
          const extra = (cod[2] + (a > 0 ? 3 : -3));
          const codFull = cod.concat([extra]);
          const qIdx = rng.int(0, 2);
          const targetImg = cod[qIdx];
          const ansObj = dom[qIdx];
          const opts = numericChoices(ansObj, 1, rng);
          return {
            chapId: 'f4-c1',
            errorCode: 'P',
            inputType: 'choice',
            options: opts.options,
            answer: opts.answer,
            prompt: {
              bm: `Diberi $f(x) = ${fmtLinear(a, b)}$. Cari **objek** $x$ yang mempunyai imej $${targetImg}$.`,
              en: `Given $f(x) = ${fmtLinear(a, b)}$. Find the **object** $x$ whose image is $${targetImg}$.`
            },
            hint: {
              bm: `Tetapkan $f(x) = ${targetImg}$: selesaikan $${fmtLinear(a, b)} = ${targetImg}$.`,
              en: `Set $f(x) = ${targetImg}$: solve $${fmtLinear(a, b)} = ${targetImg}$.`
            },
            explain: {
              bm: `$${fmtLinear(a, b)} = ${targetImg} \\Rightarrow ${a}x = ${targetImg - b} \\Rightarrow x = ${ansObj}$.`,
              en: `$${fmtLinear(a, b)} = ${targetImg} \\Rightarrow ${a}x = ${targetImg - b} \\Rightarrow x = ${ansObj}$.`
            },
            visual: { kind: 'arrow', dom, cod: codFull, links: [[0, 0], [1, 1], [2, 2]], queryIdx: qIdx, reverse: true, badge: 'f(x) = ' + targetImg }
          };
        }

        if (mode === 'medium') {
          const useQuad = rng.next() > 0.45;
          const xStart = rng.int(-2, 2);
          const dom = [xStart, xStart + 1, xStart + 2];
          let cod, fStr, ans, qIdx = rng.int(0, 2), explainBm, explainEn, hintBm, hintEn;
          if (useQuad) {
            const c = rng.int(-3, 5);
            cod = dom.map((x) => x * x + c);
            const codFull = cod.concat([cod[2] + 3]);
            ans = cod[qIdx];
            fStr = fmtQuad(1, 0, c);
            hintBm = `Gantikan $x = ${dom[qIdx]}$ ke dalam $f(x) = ${fStr}$ (kuasa dua sentiasa $\\ge 0$).`;
            hintEn = `Substitute $x = ${dom[qIdx]}$ into $f(x) = ${fStr}$ (squares are always $\\ge 0$).`;
            explainBm = `$f(${dom[qIdx]}) = (${dom[qIdx]})^2 ${fmtAddC(c)} = ${dom[qIdx] * dom[qIdx]} ${fmtAddC(c)} = ${ans}$.`;
            explainEn = `$f(${dom[qIdx]}) = (${dom[qIdx]})^2 ${fmtAddC(c)} = ${dom[qIdx] * dom[qIdx]} ${fmtAddC(c)} = ${ans}$.`;
            const opts = numericChoices(ans, 2, rng);
            return {
              chapId: 'f4-c1',
              errorCode: 'P',
              inputType: 'choice',
              options: opts.options,
              answer: opts.answer,
              prompt: {
                bm: `Apakah imej bagi objek $${dom[qIdx]}$ di bawah fungsi kuadratik $f(x) = ${fStr}$?`,
                en: `What is the image of object $${dom[qIdx]}$ under quadratic function $f(x) = ${fStr}$?`
              },
              hint: { bm: hintBm, en: hintEn },
              explain: { bm: explainBm, en: explainEn },
              visual: { kind: 'arrow', dom, cod: codFull, links: [[0, 0], [1, 1], [2, 2]], queryIdx: qIdx, hideCodIdx: qIdx, badge: 'f(x)=' + fStr }
            };
          }
          const a = -rng.int(2, 4);
          const b = rng.int(-2, 6);
          cod = dom.map((x) => a * x + b);
          const codFull = cod.concat([cod[2] - 2]);
          ans = cod[qIdx];
          fStr = fmtLinear(a, b);
          const opts = numericChoices(ans, 2, rng);
          return {
            chapId: 'f4-c1',
            errorCode: 'P',
            inputType: 'choice',
            options: opts.options,
            answer: opts.answer,
            prompt: {
              bm: `Merujuk rajah anak panah, cari imej bagi $${dom[qIdx]}$ di bawah $f(x) = ${fStr}$.`,
              en: `From the mapping diagram, find the image of $${dom[qIdx]}$ under $f(x) = ${fStr}$.`
            },
            hint: {
              bm: `Awas tanda negatif: darab $${a}(${dom[qIdx]})$ dahulu sebelum tambah $${b}$.`,
              en: `Watch the negative sign: multiply $${a}(${dom[qIdx]})$ first, then add $${b}$.`
            },
            explain: {
              bm: `$f(${dom[qIdx]}) = ${a}(${dom[qIdx]}) ${fmtAddC(b)} = ${a * dom[qIdx]} ${fmtAddC(b)} = ${ans}$.`,
              en: `$f(${dom[qIdx]}) = ${a}(${dom[qIdx]}) ${fmtAddC(b)} = ${a * dom[qIdx]} ${fmtAddC(b)} = ${ans}$.`
            },
            visual: { kind: 'arrow', dom, cod: codFull, links: [[0, 0], [1, 1], [2, 2]], queryIdx: qIdx, hideCodIdx: qIdx, badge: 'f(x)=' + fStr }
          };
        }

        // Easy
        const a = rng.int(1, 3);
        const dom = [a, a + 1, a + 2];
        const mult = rng.int(2, 3);
        const shift = rng.int(1, 4);
        const cod = dom.map((x) => x * mult + shift).concat([(a + 2) * mult + shift + 2]);
        const qIdx = rng.int(0, 2);
        const ans = cod[qIdx];
        const opts = numericChoices(ans, 2, rng);
        return {
          chapId: 'f4-c1',
          errorCode: 'P',
          inputType: 'choice',
          options: opts.options,
          answer: opts.answer,
          prompt: {
            bm: `Merujuk rajah anak panah, apakah imej bagi objek $${dom[qIdx]}$ di bawah $f(x) = ${fmtLinear(mult, shift)}$?`,
            en: `From the arrow diagram, what is the image of object $${dom[qIdx]}$ under $f(x) = ${fmtLinear(mult, shift)}$?`
          },
          hint: {
            bm: `Gantikan $x = ${dom[qIdx]}$ ke dalam $f(x) = ${fmtLinear(mult, shift)}$.`,
            en: `Substitute $x = ${dom[qIdx]}$ into $f(x) = ${fmtLinear(mult, shift)}$.`
          },
          explain: {
            bm: `$f(${dom[qIdx]}) = ${mult}(${dom[qIdx]}) + ${shift} = ${ans}$.`,
            en: `$f(${dom[qIdx]}) = ${mult}(${dom[qIdx]}) + ${shift} = ${ans}$.`
          },
          visual: { kind: 'arrow', dom, cod, links: [[0, 0], [1, 1], [2, 2]], queryIdx: qIdx, hideCodIdx: qIdx, badge: 'f(x)=' + fmtLinear(mult, shift) }
        };
      }
    },

    // L2: Vertical Line Laser & Function Types / Inverse Existence
    {
      title: { bm: 'Ujian Garis & Jenis Fungsi', en: 'Line Test & Function Types' },
      generate(mode, rng, lang) {
        if (mode === 'hard') {
          const isOneToOne = rng.next() > 0.45;
          const curveType = isOneToOne ? 'cubic' : 'parabola';
          const corr = isOneToOne
            ? { bm: 'Ya — satu-ke-satu (songsangan wujud)', en: 'Yes — one-to-one (inverse exists)' }
            : { bm: 'Tidak — banyak-ke-satu (tiada songsangan)', en: 'No — many-to-one (no inverse on ℝ)' };
          const ch = uniqueChoices(corr, [
            isOneToOne
              ? { bm: 'Tidak — banyak-ke-satu (tiada songsangan)', en: 'No — many-to-one (no inverse on ℝ)' }
              : { bm: 'Ya — satu-ke-satu (songsangan wujud)', en: 'Yes — one-to-one (inverse exists)' },
            { bm: 'Bukan fungsi (gagal ujian mencancang)', en: 'Not a function (fails vertical test)' },
            { bm: 'Tiada nilai nyata bagi $y$', en: 'No real values of $y$' }
          ], rng, lang);
          return {
            chapId: 'f4-c1',
            errorCode: 'P',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Perhatikan **ujian garis mendatar** pada graf ${isOneToOne ? '$y = 0.22x^3$' : '$y = 0.32x^2 - 1.2$'}. Adakah fungsi songsang $f^{-1}$ wujud bagi seluruh $\\mathbb{R}$?`,
              en: `Watch the **horizontal line test** on ${isOneToOne ? '$y = 0.22x^3$' : '$y = 0.32x^2 - 1.2$'}. Does the inverse $f^{-1}$ exist over all $\\mathbb{R}$?`
            },
            hint: {
              bm: 'Fungsi songsang hanya wujud jika graf ialah **satu-ke-satu** (garis mendatar memotong paling banyak 1 kali).',
              en: 'An inverse exists only if the function is **one-to-one** (horizontal line cuts at most once).'
            },
            explain: {
              bm: isOneToOne
                ? 'Garis mendatar memotong $y = 0.22x^3$ pada satu titik sahaja → fungsi **satu-ke-satu**, maka $f^{-1}$ wujud.'
                : 'Garis mendatar memotong parabola pada dua titik → fungsi **banyak-ke-satu**, jadi $f^{-1}$ tidak wujud kecuali domain dihadkan.',
              en: isOneToOne
                ? 'The horizontal line cuts $y = 0.22x^3$ only once → **one-to-one** function, so $f^{-1}$ exists.'
                : 'The horizontal line cuts the parabola twice → **many-to-one** function, so $f^{-1}$ does not exist without restricting the domain.'
            },
            visual: { kind: 'vlt', curveType, testMode: 'hlt', passTest: isOneToOne }
          };
        }

        if (mode === 'medium') {
          const curveType = rng.pick(['parabola', 'circle', 'cubic', 'hyperbola', 'sideways']);
          const info = {
            cubic: { pass: true, bm: 'Fungsi satu-ke-satu', en: 'One-to-one function' },
            hyperbola: { pass: true, bm: 'Fungsi satu-ke-satu ($x \\ne 0$)', en: 'One-to-one function ($x \\ne 0$)' },
            parabola: { pass: true, bm: 'Fungsi banyak-ke-satu', en: 'Many-to-one function' },
            circle: { pass: false, bm: 'Bukan fungsi (2 titik potong)', en: 'Not a function (2 intersections)' },
            sideways: { pass: false, bm: 'Bukan fungsi (satu-ke-banyak)', en: 'Not a function (one-to-many)' }
          }[curveType];
          const allLabels = [
            { bm: 'Fungsi satu-ke-satu', en: 'One-to-one function' },
            { bm: 'Fungsi satu-ke-satu ($x \\ne 0$)', en: 'One-to-one function ($x \\ne 0$)' },
            { bm: 'Fungsi banyak-ke-satu', en: 'Many-to-one function' },
            { bm: 'Bukan fungsi (2 titik potong)', en: 'Not a function (2 intersections)' },
            { bm: 'Bukan fungsi (satu-ke-banyak)', en: 'Not a function (one-to-many)' }
          ];
          const ch = uniqueChoices(
            { bm: info.bm, en: info.en },
            allLabels.filter((x) => x.bm !== info.bm),
            rng, lang
          );
          return {
            chapId: 'f4-c1',
            errorCode: 'P',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: 'Kenal pasti jenis hubungan yang diimbas oleh **laser garis mencancang** pada graf.',
              en: 'Classify the relation scanned by the **vertical laser line** on the graph.'
            },
            hint: {
              bm: 'Kira berapa titik merah/hijau bersilang dengan laser pada satu masa, dan semak sama ada dua nilai $x$ berkongsi $y$ yang sama.',
              en: 'Count how many spark points hit the laser at once, and check whether two $x$-values share the same $y$.'
            },
            explain: {
              bm: `Graf ini dikelaskan sebagai **${info.bm}**.`,
              en: `This graph is classified as **${info.en}**.`
            },
            visual: { kind: 'vlt', curveType, testMode: 'vlt', passTest: info.pass }
          };
        }

        // Easy
        const isFunc = rng.next() > 0.45;
        const curveType = isFunc ? 'parabola' : 'circle';
        const ch = uniqueChoices(
          isFunc
            ? { bm: 'Ya, fungsi (1 titik potong)', en: 'Yes, a function (1 intersection)' }
            : { bm: 'Bukan fungsi (2 titik potong)', en: 'Not a function (2 intersections)' },
          [
            isFunc
              ? { bm: 'Bukan fungsi (2 titik potong)', en: 'Not a function (2 intersections)' }
              : { bm: 'Ya, fungsi (1 titik potong)', en: 'Yes, a function (1 intersection)' },
            { bm: 'Hubungan satu-ke-banyak', en: 'One-to-many relation' },
            { bm: 'Tiada domain nyata', en: 'No real domain' }
          ],
          rng, lang
        );
        return {
          chapId: 'f4-c1',
          errorCode: 'P',
          inputType: 'choice',
          options: ch.options,
          answer: ch.answer,
          prompt: {
            bm: 'Perhatikan laser garis mencancang yang mengimbas graf. Adakah hubungan ini satu fungsi?',
            en: 'Watch the vertical laser line scanning the graph. Is this relation a function?'
          },
          hint: {
            bm: 'Satu fungsi membenarkan paling banyak satu nilai $y$ bagi setiap nilai $x$.',
            en: 'A function allows at most one $y$-value for each $x$-value.'
          },
          explain: {
            bm: isFunc
              ? 'Laser memotong graf pada **satu titik sahaja**, jadi ia ialah fungsi.'
              : 'Laser memotong bulatan pada **dua titik**, jadi ia bukan fungsi.',
            en: isFunc
              ? 'The laser hits the curve at **only one point**, so it is a function.'
              : 'The laser hits the circle at **two points**, so it is not a function.'
          },
          visual: { kind: 'vlt', curveType, testMode: 'vlt', passTest: isFunc }
        };
      }
    },

    // L3: Function Evaluation (Easy linear -> Med quadratic -> Hard rational / piecewise)
    {
      title: { bm: 'Penilaian Fungsi', en: 'Function Evaluation' },
      generate(mode, rng) {
        if (mode === 'hard') {
          if (rng.next() > 0.4) {
            // Rational with exact integer or clean half output
            const c = rng.int(1, 2);
            const d = rng.int(-3, 4);
            const x = rng.int(1, 4);
            const den = c * x + d;
            if (den !== 0) {
              const target = rng.int(-4, 5, true);
              const a = rng.int(1, 3);
              const b = target * den - a * x;
              return {
                chapId: 'f4-c1',
                errorCode: 'J',
                inputType: 'number',
                answer: target,
                tol: 0.05,
                prompt: {
                  bm: `Diberi $f(x) = ${fmtRatTex(a, b, c, d)}$. Nilaikan $f(${x})$.`,
                  en: `Given $f(x) = ${fmtRatTex(a, b, c, d)}$. Evaluate $f(${x})$.`
                },
                hint: {
                  bm: `Kira pengangka dan penyebut secara berasingan pada $x = ${x}$, kemudian bahagikan.`,
                  en: `Compute numerator and denominator separately at $x = ${x}$, then divide.`
                },
                explain: {
                  bm: `$f(${x}) = \\frac{${a}(${x}) ${fmtAddC(b)}}{${c}(${x}) ${fmtAddC(d)}} = \\frac{${a * x + b}}{${den}} = ${target}$.`,
                  en: `$f(${x}) = \\frac{${a}(${x}) ${fmtAddC(b)}}{${c}(${x}) ${fmtAddC(d)}} = \\frac{${a * x + b}}{${den}} = ${target}$.`
                },
                visual: { label: 'f(x)', inLabel: String(x), outLabel: '?', badge: 'RATIONAL CORE' }
              };
            }
          }
          // Piecewise evaluation
          const cut = rng.int(0, 3);
          const m1 = rng.int(2, 4);
          const c1 = rng.int(-4, 3);
          const c2 = rng.int(1, 5);
          const useUpper = rng.next() > 0.5;
          const x = useUpper ? rng.int(cut, cut + 3) : rng.int(cut - 3, cut - 1);
          const ans = useUpper ? (m1 * x + c1) : (x * x + c2);
          return {
            chapId: 'f4-c1',
            errorCode: 'J',
            inputType: 'number',
            answer: ans,
            tol: 0.05,
            prompt: {
              bm: `Diberi $f(x) = ${fmtLinear(m1, c1)}$ jika $x \\ge ${cut}$, dan $f(x) = ${fmtQuad(1, 0, c2)}$ jika $x < ${cut}$. Kira $f(${x})$.`,
              en: `Given $f(x) = ${fmtLinear(m1, c1)}$ for $x \\ge ${cut}$, and $f(x) = ${fmtQuad(1, 0, c2)}$ for $x < ${cut}$. Evaluate $f(${x})$.`
            },
            hint: {
              bm: `Semak syarat dahulu: adakah $${x} \\ge ${cut}$ atau $${x} < ${cut}$?`,
              en: `Check the condition first: is $${x} \\ge ${cut}$ or $${x} < ${cut}$?`
            },
            explain: {
              bm: useUpper
                ? `Oleh sebab $${x} \\ge ${cut}$, guna $${fmtLinear(m1, c1)}$: $f(${x}) = ${m1}(${x}) ${fmtAddC(c1)} = ${ans}$.`
                : `Oleh sebab $${x} < ${cut}$, guna $${fmtQuad(1, 0, c2)}$: $f(${x}) = (${x})^2 + ${c2} = ${ans}$.`,
              en: useUpper
                ? `Since $${x} \\ge ${cut}$, use $${fmtLinear(m1, c1)}$: $f(${x}) = ${m1}(${x}) ${fmtAddC(c1)} = ${ans}$.`
                : `Since $${x} < ${cut}$, use $${fmtQuad(1, 0, c2)}$: $f(${x}) = (${x})^2 + ${c2} = ${ans}$.`
            },
            visual: { label: 'f(x) branch', inLabel: String(x), outLabel: '?', badge: 'PIECEWISE' }
          };
        }

        if (mode === 'medium') {
          const a = rng.pick([1, 2, -1]);
          const b = rng.int(-3, 4);
          const c = rng.int(-5, 5);
          const x = rng.int(-3, 3, true);
          const ans = a * x * x + b * x + c;
          const opts = numericChoices(ans, 2, rng);
          return {
            chapId: 'f4-c1',
            errorCode: 'J',
            inputType: 'choice',
            options: opts.options,
            answer: opts.answer,
            prompt: {
              bm: `Mesin kuadratik $f(x) = ${fmtQuad(a, b, c)}$ menerima $x = ${x}$. Apakah nilai $f(${x})$?`,
              en: `Quadratic machine $f(x) = ${fmtQuad(a, b, c)}$ receives $x = ${x}$. What is $f(${x})$?`
            },
            hint: {
              bm: `Awas tanda: $(${x})^2 = ${x * x}$ sebelum didarab dengan $${a}$.`,
              en: `Watch signs: $(${x})^2 = ${x * x}$ before multiplying by $${a}$.`
            },
            explain: {
              bm: `$f(${x}) = ${a}(${x * x}) ${b >= 0 ? '+ ' + b : '- ' + Math.abs(b)}(${x}) ${fmtAddC(c)} = ${ans}$.`,
              en: `$f(${x}) = ${a}(${x * x}) ${b >= 0 ? '+ ' + b : '- ' + Math.abs(b)}(${x}) ${fmtAddC(c)} = ${ans}$.`
            },
            visual: { label: 'f(x)=' + fmtQuad(a, b, c), inLabel: String(x), outLabel: '?' }
          };
        }

        // Easy
        const a = rng.int(2, 5);
        const b = rng.int(-5, 7);
        const x = rng.int(1, 6);
        const ans = a * x + b;
        const opts = numericChoices(ans, Math.max(1, a), rng);
        return {
          chapId: 'f4-c1',
          errorCode: 'J',
          inputType: 'choice',
          options: opts.options,
          answer: opts.answer,
          prompt: {
            bm: `Mesin $f(x) = ${fmtLinear(a, b)}$ menerima input $x = ${x}$. Berapakah output $f(${x})$?`,
            en: `Machine $f(x) = ${fmtLinear(a, b)}$ receives input $x = ${x}$. What is output $f(${x})$?`
          },
          hint: {
            bm: `Darabkan $${a} \\times ${x}$ dahulu, kemudian ${b >= 0 ? 'tambah $' + b + '$' : 'tolak $' + Math.abs(b) + '$'}.`,
            en: `Multiply $${a} \\times ${x}$ first, then ${b >= 0 ? 'add $' + b + '$' : 'subtract $' + Math.abs(b) + '$'}.`
          },
          explain: {
            bm: `$f(${x}) = ${a}(${x}) ${fmtAddC(b)} = ${a * x} ${fmtAddC(b)} = ${ans}$.`,
            en: `$f(${x}) = ${a}(${x}) ${fmtAddC(b)} = ${a * x} ${fmtAddC(b)} = ${ans}$.`
          },
          visual: { label: 'f(x)=' + fmtLinear(a, b), inLabel: String(x), outLabel: '?' }
        };
      }
    },

    // L4: Modulus |ax+b| (Easy eval -> Med solve |ax+b|=k -> Hard shifted |ax+b|+c range/vertex)
    {
      title: { bm: 'Fungsi Modulus |ax+b|', en: 'Modulus |ax+b|' },
      generate(mode, rng) {
        if (mode === 'hard') {
          const a = rng.int(1, 3);
          const h = rng.int(-3, 3);
          const b = -a * h;
          const c = rng.int(-5, 4, true);
          const askRange = rng.next() > 0.4;
          if (askRange) {
            const x = h + rng.pick([-2, -1, 1, 2, 3]);
            const ans = Math.abs(a * x + b) + c;
            return {
              chapId: 'f4-c1',
              errorCode: 'J',
              inputType: 'number',
              answer: ans,
              tol: 0.05,
              prompt: {
                bm: `Diberi fungsi teranjak $f(x) = ${fmtShiftedAbs(a, b, c)}$. Kira nilai $f(${x})$.`,
                en: `Given shifted function $f(x) = ${fmtShiftedAbs(a, b, c)}$. Evaluate $f(${x})$.`
              },
              hint: {
                bm: 'Nilaikan $|ax+b|$ dahulu menjadi bukan negatif, baru tambah/tolak $c$.',
                en: 'Evaluate $|ax+b|$ as non-negative first, then apply the shift $c$.'
              },
              explain: {
                bm: `$|${a}(${x}) ${fmtAddC(b)}| ${fmtAddC(c)} = |${a * x + b}| ${fmtAddC(c)} = ${Math.abs(a * x + b)} ${fmtAddC(c)} = ${ans}$.`,
                en: `$|${a}(${x}) ${fmtAddC(b)}| ${fmtAddC(c)} = |${a * x + b}| ${fmtAddC(c)} = ${Math.abs(a * x + b)} ${fmtAddC(c)} = ${ans}$.`
              },
              visual: { kind: 'vgraph', a, b, c, label: 'f(x) = ' + fmtShiftedAbs(a, b, c) }
            };
          }
          // Minimum value of |ax+b| + c
          return {
            chapId: 'f4-c1',
            errorCode: 'J',
            inputType: 'number',
            answer: c,
            tol: 0.05,
            prompt: {
              bm: `Apakah nilai **minimum** bagi $f(x) = ${fmtShiftedAbs(a, b, c)}$ untuk semua $x \\in \\mathbb{R}$?`,
              en: `What is the **minimum** value of $f(x) = ${fmtShiftedAbs(a, b, c)}$ for all $x \\in \\mathbb{R}$?`
            },
            hint: {
              bm: 'Bahagian modulus paling kecil ialah $0$.',
              en: 'The smallest possible value of the modulus term is $0$.'
            },
            explain: {
              bm: `Oleh sebab $|${fmtLinear(a, b)}| \\ge 0$, maka $f(x) \\ge 0 ${fmtAddC(c)} = ${c}$. Nilai minimum ialah $${c}$.`,
              en: `Since $|${fmtLinear(a, b)}| \\ge 0$, we have $f(x) \\ge 0 ${fmtAddC(c)} = ${c}$. Minimum value is $${c}$.`
            },
            visual: { kind: 'vgraph', a, b, c, label: 'f(x) = ' + fmtShiftedAbs(a, b, c) }
          };
        }

        if (mode === 'medium') {
          const a = rng.int(1, 2);
          const xBig = rng.int(2, 6);
          const shift = rng.int(-3, 2);
          const k = a * (xBig - shift);
          const b = -a * shift;
          const xSmall = shift - (xBig - shift);
          const opts = uniqueChoices(
            '$' + xBig + '$',
            ['$' + xSmall + '$', '$' + (-xBig) + '$', '$' + (xBig + 1) + '$'],
            rng, 'bm', ['$' + (xBig - 1) + '$', '$' + (xBig + 2) + '$']
          );
          return {
            chapId: 'f4-c1',
            errorCode: 'K',
            inputType: 'choice',
            options: opts.options,
            answer: opts.answer,
            prompt: {
              bm: `Selesaikan $|${fmtLinear(a, b)}| = ${k}$. Pilih punca yang **lebih besar**.`,
              en: `Solve $|${fmtLinear(a, b)}| = ${k}$. Select the **larger** root.`
            },
            hint: {
              bm: `Pecahkan kepada dua kes: $${fmtLinear(a, b)} = ${k}$ dan $${fmtLinear(a, b)} = -${k}$.`,
              en: `Split into two cases: $${fmtLinear(a, b)} = ${k}$ and $${fmtLinear(a, b)} = -${k}$.`
            },
            explain: {
              bm: `Kes $+$: $x = ${xBig}$. Kes $-$: $x = ${xSmall}$. Punca lebih besar ialah $${xBig}$.`,
              en: `Positive case: $x = ${xBig}$. Negative case: $x = ${xSmall}$. The larger root is $${xBig}$.`
            },
            visual: { kind: 'vgraph', a, b, c: 0, label: '|' + fmtLinear(a, b) + '| = ' + k }
          };
        }

        // Easy
        const a = rng.int(1, 3);
        const b = -rng.int(2, 8);
        const x = rng.int(-2, 2);
        const inner = a * x + b;
        const ans = Math.abs(inner);
        const opts = uniqueChoices('$' + ans + '$', ['$' + inner + '$', '$' + (ans + 2) + '$', '$' + Math.max(1, ans - 2) + '$'], rng, 'bm', ['$' + (ans + 3) + '$', '$' + (ans + 1) + '$']);
        return {
          chapId: 'f4-c1',
          errorCode: 'J',
          inputType: 'choice',
          options: opts.options,
          answer: opts.answer,
          prompt: {
            bm: `Cari nilai $f(${x})$ jika $f(x) = |${fmtLinear(a, b)}|$.`,
            en: `Find $f(${x})$ when $f(x) = |${fmtLinear(a, b)}|$.`
          },
          hint: {
            bm: 'Modulus sentiasa menghasilkan nilai bukan negatif ($\\ge 0$).',
            en: 'Absolute value always outputs a non-negative number ($\\ge 0$).'
          },
          explain: {
            bm: `$${a}(${x}) - ${Math.abs(b)} = ${inner}$. Maka $|${inner}| = ${ans}$.`,
            en: `$${a}(${x}) - ${Math.abs(b)} = ${inner}$. Therefore $|${inner}| = ${ans}$.`
          },
          visual: { kind: 'vgraph', a, b, c: 0, label: 'f(x) = |' + fmtLinear(a, b) + '|' }
        };
      }
    },

    // L5: V-Graph Vertex & Range (LIVE SLIDER — dynamic non-zero targets!)
    {
      title: { bm: 'Bucu & Julat Graf-V', en: 'V-Graph Vertex & Range' },
      generate(mode, rng) {
        if (mode === 'hard') {
          const invert = rng.next() > 0.45;
          if (invert) {
            const h = rng.int(-3, 3);
            const k = rng.int(1, 5);
            const def = k - 2 >= -2 ? k - 2 : 0;
            return {
              chapId: 'f4-c1',
              errorCode: 'K',
              inputType: 'slider',
              slider: { min: -2, max: 6, step: 0.5, default: def, unit: '' },
              answer: k,
              tol: 0.3,
              prompt: {
                bm: `Seret garisan emas pada graf ke nilai **maksimum** bagi $y = ${k} - |${fmtLinear(1, -h)}|$.`,
                en: `Drag the golden line on the graph to the **maximum** value of $y = ${k} - |${fmtLinear(1, -h)}|$.`
              },
              hint: {
                bm: 'Kerana tanda negatif di depan modulus, puncak tertinggi dicapai apabila $|x - h| = 0$.',
                en: 'Because of the minus sign, the peak is reached when $|x - h| = 0$.'
              },
              explain: {
                bm: `Pada $x = ${h}$, nilai $|${fmtLinear(1, -h)}| = 0$, maka nilai maksimum ialah $y = ${k}$.`,
                en: `At $x = ${h}$, $|${fmtLinear(1, -h)}| = 0$, giving the maximum value $y = ${k}$.`
              },
              visual: { kind: 'vgraph', a: 1, b: -h, c: k, invert: true, sliderTarget: 'y', label: 'y = ' + k + ' - |' + fmtLinear(1, -h) + '|' }
            };
          }
          // Half-integer vertex x = -b/2
          const b = rng.pick([-5, -3, -1, 1, 3, 5]);
          const c = rng.int(-2, 2);
          const vx = roundVal(-b / 2, 1);
          const def = vx >= 0 ? -2 : 2;
          return {
            chapId: 'f4-c1',
            errorCode: 'K',
            inputType: 'slider',
            slider: { min: -4, max: 4, step: 0.5, default: def, unit: '' },
            answer: vx,
            tol: 0.3,
            prompt: {
              bm: `Seret laser mencancang ke koordinat-$x$ **bucu** bagi $y = ${fmtShiftedAbs(2, b, c)}$.`,
              en: `Drag the vertical laser to the **vertex** $x$-coordinate of $y = ${fmtShiftedAbs(2, b, c)}$.`
            },
            hint: {
              bm: `Selesaikan dalaman modulus $= 0$: $${fmtLinear(2, b)} = 0$.`,
              en: `Set the expression inside modulus $= 0$: $${fmtLinear(2, b)} = 0$.`
            },
            explain: {
              bm: `$${fmtLinear(2, b)} = 0 \\Rightarrow x = ${fracTex(-b, 2)} = ${vx}$.`,
              en: `$${fmtLinear(2, b)} = 0 \\Rightarrow x = ${fracTex(-b, 2)} = ${vx}$.`
            },
            visual: { kind: 'vgraph', a: 2, b, c, sliderTarget: 'x', label: 'y = ' + fmtShiftedAbs(2, b, c) }
          };
        }

        if (mode === 'medium') {
          const vx = rng.int(-4, 4, true);
          const c = rng.int(-2, 3);
          const def = vx > 0 ? -1 : 1;
          return {
            chapId: 'f4-c1',
            errorCode: 'K',
            inputType: 'slider',
            slider: { min: -5, max: 5, step: 0.5, default: def, unit: '' },
            answer: vx,
            tol: 0.3,
            prompt: {
              bm: `Seret laser mencancang ke **bucu** $x$ bagi graf-V $y = ${fmtShiftedAbs(1, -vx, c)}$.`,
              en: `Drag the vertical laser to the **vertex** $x$ of V-graph $y = ${fmtShiftedAbs(1, -vx, c)}$.`
            },
            hint: {
              bm: `Bucu berada apabila $${fmtLinear(1, -vx)} = 0$.`,
              en: `The vertex sits where $${fmtLinear(1, -vx)} = 0$.`
            },
            explain: {
              bm: `$${fmtLinear(1, -vx)} = 0 \\Rightarrow x = ${vx}$ (pada titik $(${vx}, ${c})$).`,
              en: `$${fmtLinear(1, -vx)} = 0 \\Rightarrow x = ${vx}$ (at vertex $(${vx}, ${c})$).`
            },
            visual: { kind: 'vgraph', a: 1, b: -vx, c, sliderTarget: 'x', label: 'y = ' + fmtShiftedAbs(1, -vx, c) }
          };
        }

        // Easy: vertically shifted minimum value k != 0
        const k = rng.pick([-3, -2, -1, 1, 2, 3, 4]);
        const h = rng.int(-2, 2);
        const def = k >= 2 ? 0 : 4;
        return {
          chapId: 'f4-c1',
          errorCode: 'K',
          inputType: 'slider',
          slider: { min: -4, max: 6, step: 0.5, default: def, unit: '' },
          answer: k,
          tol: 0.3,
          prompt: {
            bm: `Seret garisan emas ke nilai **minimum** julat bagi $y = ${fmtShiftedAbs(1, -h, k)}$.`,
            en: `Drag the golden line to the **minimum** range value of $y = ${fmtShiftedAbs(1, -h, k)}$.`
          },
          hint: {
            bm: `Bucu menyentuh paras $y = ${k > 0 ? 'anjakan atas' : 'anjakan bawah'}$ apabila $|x - h| = 0$.`,
            en: `The vertex reaches its minimum height when $|x - h| = 0$.`
          },
          explain: {
            bm: `Apabila $x = ${h}$, $|${fmtLinear(1, -h)}| = 0$, maka nilai minimum ialah $y = ${k}$.`,
            en: `When $x = ${h}$, $|${fmtLinear(1, -h)}| = 0$, so the minimum value is $y = ${k}$.`
          },
          visual: { kind: 'vgraph', a: 1, b: -h, c: k, sliderTarget: 'y', label: 'y = ' + fmtShiftedAbs(1, -h, k) }
        };
      }
    },

    // L6: Domain Restriction D(x) != 0 (Easy linear -> Med rational -> Hard composite/inverse)
    {
      title: { bm: 'Sekatan Domain D(x)≠0', en: 'Domain Restriction D(x)≠0' },
      generate(mode, rng) {
        if (mode === 'hard') {
          if (rng.next() > 0.45) {
            // Composite domain restriction fg(x) where f(x) = num/(x - p), g(x) = mx + n
            const m = rng.int(2, 3);
            const badX = rng.int(-3, 4, true);
            const n = rng.int(-4, 5);
            const p = m * badX + n;
            const num = rng.int(2, 7);
            return {
              chapId: 'f4-c1',
              errorCode: 'P',
              inputType: 'number',
              answer: badX,
              tol: 0.05,
              prompt: {
                bm: `Diberi $f(x) = \\frac{${num}}{${fmtLinear(1, -p)}}$ dan $g(x) = ${fmtLinear(m, n)}$. Cari nilai $x$ yang mesti dikecualikan bagi $fg(x)$.`,
                en: `Given $f(x) = \\frac{${num}}{${fmtLinear(1, -p)}}$ and $g(x) = ${fmtLinear(m, n)}$. Find the excluded value of $x$ for $fg(x)$.`
              },
              hint: {
                bm: `Penyebut $fg(x)$ ialah $g(x) ${fmtAddC(-p)} = 0$.`,
                en: `Set the denominator of $fg(x)$ to zero: $g(x) ${fmtAddC(-p)} = 0$.`
              },
              explain: {
                bm: `$fg(x) = \\frac{${num}}{(${fmtLinear(m, n)}) ${fmtAddC(-p)}}$. Tetapkan penyebut $= 0$: $${fmtLinear(m, n - p)} = 0 \\Rightarrow x = ${badX}$.`,
                en: `$fg(x) = \\frac{${num}}{(${fmtLinear(m, n)}) ${fmtAddC(-p)}}$. Setting denominator $= 0$: $${fmtLinear(m, n - p)} = 0 \\Rightarrow x = ${badX}$.`
              },
              visual: { machines: ['g(x)=' + fmtLinear(m, n), 'D(x)≠0'], inLabel: 'x', outLabel: '≠0', badge: 'COMPOSITE DOMAIN' }
            };
          }
          // Inverse domain restriction of f(x) = (ax+b)/(cx+d) => x != a/c
          const c = rng.int(1, 2);
          const badX = rng.int(-3, 5, true);
          const a = c * badX;
          const b = rng.int(1, 6);
          const d = rng.int(1, 5);
          return {
            chapId: 'f4-c1',
            errorCode: 'P',
            inputType: 'number',
            answer: badX,
            tol: 0.05,
            prompt: {
              bm: `Diberi $f(x) = ${fmtRatTex(a, b, c, d)}$. Cari nilai $x$ yang dikecualikan daripada domain $f^{-1}(x)$.`,
              en: `Given $f(x) = ${fmtRatTex(a, b, c, d)}$. Find the value of $x$ excluded from the domain of $f^{-1}(x)$.`
            },
            hint: {
              bm: `Penyebut bagi songsangan $f^{-1}(x)$ ialah $${fmtLinear(c, -a)} = 0$.`,
              en: `The denominator of $f^{-1}(x)$ gives $${fmtLinear(c, -a)} = 0$.`
            },
            explain: {
              bm: `Songsangan mempunyai bentuk $\\frac{${fmtLinear(-d, b)}}{${fmtLinear(c, -a)}}$, jadi $${fmtLinear(c, -a)} = 0 \\Rightarrow x = ${badX}$.`,
              en: `The inverse has form $\\frac{${fmtLinear(-d, b)}}{${fmtLinear(c, -a)}}$, so $${fmtLinear(c, -a)} = 0 \\Rightarrow x = ${badX}$.`
            },
            visual: { label: 'dom(f⁻¹)', inLabel: 'x', outLabel: '≠' + badX, badge: 'INVERSE DOMAIN' }
          };
        }

        if (mode === 'medium') {
          const k = rng.int(2, 4);
          const badX = rng.int(-4, 5, true);
          const m = -k * badX;
          const a = rng.int(1, 3);
          const b = rng.int(-4, 6);
          const opts = numericChoices(badX, 1, rng);
          return {
            chapId: 'f4-c1',
            errorCode: 'P',
            inputType: 'choice',
            options: opts.options,
            answer: opts.answer,
            prompt: {
              bm: `Cari nilai $x$ yang menjadikan $f(x) = ${fmtRatTex(a, b, k, m)}$ **tidak tertakrif**.`,
              en: `Find the value of $x$ that makes $f(x) = ${fmtRatTex(a, b, k, m)}$ **not defined**.`
            },
            hint: {
              bm: `Hanya penyebut yang penting: selesaikan $${fmtLinear(k, m)} = 0$.`,
              en: `Only the denominator matters: solve $${fmtLinear(k, m)} = 0$.`
            },
            explain: {
              bm: `$${fmtLinear(k, m)} = 0 \\Rightarrow ${k}x = ${-m} \\Rightarrow x = ${badX}$.`,
              en: `$${fmtLinear(k, m)} = 0 \\Rightarrow ${k}x = ${-m} \\Rightarrow x = ${badX}$.`
            },
            visual: { label: 'D(x) ≠ 0', inLabel: 'x', outLabel: '≠' + badX }
          };
        }

        // Easy
        const badX = rng.int(-6, 6, true);
        const num = rng.int(2, 9);
        const opts = numericChoices(badX, 1, rng);
        return {
          chapId: 'f4-c1',
          errorCode: 'P',
          inputType: 'choice',
          options: opts.options,
          answer: opts.answer,
          prompt: {
            bm: `Diberi $f(x) = \\frac{${num}}{${fmtLinear(1, -badX)}}$. Apakah nilai $x$ yang tidak dibenarkan ($x \\ne$ ?)?`,
            en: `Given $f(x) = \\frac{${num}}{${fmtLinear(1, -badX)}}$. Which value of $x$ is excluded ($x \\ne$ ?)?`
          },
          hint: {
            bm: `Tetapkan penyebut $= 0$: $${fmtLinear(1, -badX)} = 0$.`,
            en: `Set the denominator $= 0$: $${fmtLinear(1, -badX)} = 0$.`
          },
          explain: {
            bm: `Pembahagian dengan sifar tidak sah: $${fmtLinear(1, -badX)} = 0 \\Rightarrow x = ${badX}$.`,
            en: `Division by zero is not allowed: $${fmtLinear(1, -badX)} = 0 \\Rightarrow x = ${badX}$.`
          },
          visual: { label: 'D(x) ≠ 0', inLabel: 'x', outLabel: '≠?' }
        };
      }
    },

    // L7: Composite gf(x) (Easy numerical -> Med algebraic -> Hard self-composite f^2)
    {
      title: { bm: 'Fungsi Gubahan gf(x)', en: 'Composite gf(x)' },
      generate(mode, rng) {
        if (mode === 'hard') {
          if (rng.next() > 0.45) {
            // Self-composite numeric f^2(x) for linear
            const a = rng.pick([2, 3, -2]);
            const b = rng.int(-4, 5, true);
            const x = rng.int(-2, 3);
            const fx = a * x + b;
            const ans = a * fx + b;
            return {
              chapId: 'f4-c1',
              errorCode: 'K',
              inputType: 'number',
              answer: ans,
              tol: 0.05,
              prompt: {
                bm: `Diberi $f(x) = ${fmtLinear(a, b)}$. Kira nilai gubahan kendiri $f^2(${x})$.`,
                en: `Given $f(x) = ${fmtLinear(a, b)}$. Evaluate the self-composite $f^2(${x})$.`
              },
              hint: {
                bm: `$f^2(${x}) = f(f(${x}))$ — bukan $(f(${x}))^2$!`,
                en: `$f^2(${x}) = f(f(${x}))$ — NOT $(f(${x}))^2$!`
              },
              explain: {
                bm: `$f(${x}) = ${fx}$. Kemudian $f^2(${x}) = f(${fx}) = ${a}(${fx}) ${fmtAddC(b)} = ${ans}$.`,
                en: `$f(${x}) = ${fx}$. Then $f^2(${x}) = f(${fx}) = ${a}(${fx}) ${fmtAddC(b)} = ${ans}$.`
              },
              visual: { machines: ['f: ' + fmtLinear(a, b), 'f: ' + fmtLinear(a, b)], inLabel: String(x), outLabel: '?', badge: 'f²(x)' }
            };
          }
          // Self-composite numeric f^2(x) for quadratic x^2 + c
          const c = rng.int(-3, 2, true);
          const x = rng.int(-2, 2);
          const fx = x * x + c;
          const ans = fx * fx + c;
          return {
            chapId: 'f4-c1',
            errorCode: 'K',
            inputType: 'number',
            answer: ans,
            tol: 0.05,
            prompt: {
              bm: `Diberi $f(x) = ${fmtQuad(1, 0, c)}$. Cari nilai $f^2(${x})$.`,
              en: `Given $f(x) = ${fmtQuad(1, 0, c)}$. Find $f^2(${x})$.`
            },
            hint: {
              bm: `Kira $f(${x})$ dahulu, kemudian kuasa dua hasilnya dan ${c >= 0 ? 'tambah $' + c + '$' : 'tolak $' + Math.abs(c) + '$'}.`,
              en: `Compute $f(${x})$ first, then square that output and ${c >= 0 ? 'add $' + c + '$' : 'subtract $' + Math.abs(c) + '$'}.`
            },
            explain: {
              bm: `$f(${x}) = (${x})^2 ${fmtAddC(c)} = ${fx}$. Maka $f^2(${x}) = (${fx})^2 ${fmtAddC(c)} = ${ans}$.`,
              en: `$f(${x}) = (${x})^2 ${fmtAddC(c)} = ${fx}$. Thus $f^2(${x}) = (${fx})^2 ${fmtAddC(c)} = ${ans}$.`
            },
            visual: { machines: ['f: ' + fmtQuad(1, 0, c), 'f: ' + fmtQuad(1, 0, c)], inLabel: String(x), outLabel: '?', badge: 'f²(x)' }
          };
        }

        if (mode === 'medium') {
          const a = rng.int(2, 4);
          const b = rng.int(-3, 4, true);
          const c = rng.int(2, 4);
          const d = rng.int(-3, 5, true);
          const corrA = c * a;
          const corrB = c * b + d;
          const corr = '$' + fmtLinear(corrA, corrB) + '$';
          const traps = [
            '$' + fmtLinear(corrA, a * d + b) + '$',
            '$' + fmtLinear(corrA, b + d) + '$',
            '$' + fmtLinear(corrA, c * b - d) + '$'
          ];
          const ch = uniqueChoices(corr, traps, rng, 'bm', [
            '$' + fmtLinear(corrA, corrB + 2) + '$',
            '$' + fmtLinear(corrA, corrB - 2) + '$',
            '$' + fmtLinear(corrA, corrB + 1) + '$',
            '$' + fmtLinear(corrA, corrB - 1) + '$',
            '$' + fmtLinear(corrA, corrB + 4) + '$',
            '$' + fmtLinear(corrA + 1, corrB) + '$'
          ]);
          return {
            chapId: 'f4-c1',
            errorCode: 'K',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Diberi $f(x) = ${fmtLinear(a, b)}$ dan $g(x) = ${fmtLinear(c, d)}$. Cari ungkapan $gf(x)$.`,
              en: `Given $f(x) = ${fmtLinear(a, b)}$ and $g(x) = ${fmtLinear(c, d)}$. Find the expression for $gf(x)$.`
            },
            hint: {
              bm: `Masukkan seluruh $(${fmtLinear(a, b)})$ menggantikan $x$ di dalam $g(x)$ dan kembangkan.`,
              en: `Substitute the entire $(${fmtLinear(a, b)})$ for $x$ inside $g(x)$ and expand.`
            },
            explain: {
              bm: `$gf(x) = ${c}(${fmtLinear(a, b)}) ${fmtAddC(d)} = ${corrA}x ${fmtAddC(c * b)} ${fmtAddC(d)} = ${fmtLinear(corrA, corrB)}$.`,
              en: `$gf(x) = ${c}(${fmtLinear(a, b)}) ${fmtAddC(d)} = ${corrA}x ${fmtAddC(c * b)} ${fmtAddC(d)} = ${fmtLinear(corrA, corrB)}$.`
            },
            visual: { machines: ['f: ' + fmtLinear(a, b), 'g: ' + fmtLinear(c, d)], inLabel: 'x', outLabel: 'gf' }
          };
        }

        // Easy numerical
        const a = rng.int(2, 4);
        const b = rng.int(-2, 4);
        const c = rng.int(1, 3);
        const d = rng.int(-2, 5);
        const x = rng.int(1, 3);
        const fx = a * x + b;
        const ans = c * fx + d;
        const opts = numericChoices(ans, 3, rng);
        return {
          chapId: 'f4-c1',
          errorCode: 'K',
          inputType: 'choice',
          options: opts.options,
          answer: opts.answer,
          prompt: {
            bm: `Diberi $f(x) = ${fmtLinear(a, b)}$ dan $g(x) = ${fmtLinear(c, d)}$. Cari nilai $gf(${x})$.`,
            en: `Given $f(x) = ${fmtLinear(a, b)}$ and $g(x) = ${fmtLinear(c, d)}$. Find $gf(${x})$.`
          },
          hint: {
            bm: `Mula dari **kanan**: kira $f(${x})$ dahulu, kemudian masukkan ke dalam $g$.`,
            en: `Start from the **right**: compute $f(${x})$ first, then feed it into $g$.`
          },
          explain: {
            bm: `$f(${x}) = ${fx}$. Kemudian $gf(${x}) = g(${fx}) = ${c}(${fx}) ${fmtAddC(d)} = ${ans}$.`,
            en: `$f(${x}) = ${fx}$. Next, $gf(${x}) = g(${fx}) = ${c}(${fx}) ${fmtAddC(d)} = ${ans}$.`
          },
          visual: { machines: ['f: ' + fmtLinear(a, b), 'g: ' + fmtLinear(c, d)], inLabel: String(x), outLabel: '?' }
        };
      }
    },

    // L8: Order Trap fg vs gf (Easy eval -> Med solve fg(x)=k -> Hard solve fg(x)=gf(x))
    {
      title: { bm: 'fg(x) lwn gf(x)', en: 'fg(x) vs gf(x)' },
      generate(mode, rng) {
        if (mode === 'hard') {
          // f(x) = x^2 + p, g(x) = x + q (odd q != 1 -> exact integer x = (1 - q)/2)
          const p = rng.int(-3, 5);
          const q = rng.pick([-5, -3, -1, 3, 5, 7]);
          const ans = (1 - q) / 2;
          return {
            chapId: 'f4-c1',
            errorCode: 'P',
            inputType: 'number',
            answer: ans,
            tol: 0.05,
            prompt: {
              bm: `Diberi $f(x) = ${fmtQuad(1, 0, p)}$ dan $g(x) = ${fmtLinear(1, q)}$. Cari nilai $x$ jika $fg(x) = gf(x)$.`,
              en: `Given $f(x) = ${fmtQuad(1, 0, p)}$ and $g(x) = ${fmtLinear(1, q)}$. Find $x$ such that $fg(x) = gf(x)$.`
            },
            hint: {
              bm: 'Kembangkan $(x + q)^2 + p = (x^2 + p) + q$; sebutan $x^2$ dan $p$ akan terhapus.',
              en: 'Expand $(x + q)^2 + p = (x^2 + p) + q$; both $x^2$ and $p$ cancel cleanly.'
            },
            explain: {
              bm: `$fg(x) = x^2 + ${2 * q}x + ${q * q + p}$ dan $gf(x) = x^2 + ${p + q}$. Samakan: $${2 * q}x + ${q * q} = ${q} \\Rightarrow x = ${ans}$.`,
              en: `$fg(x) = x^2 + ${2 * q}x + ${q * q + p}$ and $gf(x) = x^2 + ${p + q}$. Equating gives $${2 * q}x + ${q * q} = ${q} \\Rightarrow x = ${ans}$.`
            },
            visual: { machines: ['fg(x)', 'gf(x)'], inLabel: 'x', outLabel: '=', badge: 'fg = gf' }
          };
        }

        if (mode === 'medium') {
          const b = rng.int(1, 5);
          const c = rng.int(2, 4);
          const x0 = rng.int(-2, 4, true);
          const k = c * x0 + b; // fg(x) = f(cx) = cx + b = k
          const trap = Math.round((k - c * b) / c); // gf(x) = k trap
          const ch = uniqueChoices(
            '$' + x0 + '$',
            ['$' + trap + '$', '$' + (x0 + 1) + '$', '$' + (x0 - 1) + '$'],
            rng, 'bm', ['$' + (x0 + 2) + '$', '$' + (x0 - 2) + '$']
          );
          return {
            chapId: 'f4-c1',
            errorCode: 'P',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Diberi $f(x) = x + ${b}$ dan $g(x) = ${c}x$. Selesaikan $fg(x) = ${k}$.`,
              en: `Given $f(x) = x + ${b}$ and $g(x) = ${c}x$. Solve $fg(x) = ${k}$.`
            },
            hint: {
              bm: `Guna susunan betul: $fg(x) = f(g(x)) = ${c}x + ${b}$, bukan $c(x + b)$.`,
              en: `Mind the order: $fg(x) = f(g(x)) = ${c}x + ${b}$, NOT $c(x + b)$.`
            },
            explain: {
              bm: `$${c}x + ${b} = ${k} \\Rightarrow ${c}x = ${k - b} \\Rightarrow x = ${x0}$.`,
              en: `$${c}x + ${b} = ${k} \\Rightarrow ${c}x = ${k - b} \\Rightarrow x = ${x0}$.`
            },
            visual: { machines: ['g(x)=' + c + 'x', 'f(x)=x+' + b], inLabel: 'x', outLabel: String(k), badge: 'fg(x) = k' }
          };
        }

        // Easy
        const b = rng.int(1, 5);
        const c = rng.int(2, 4);
        const x = rng.int(1, 4);
        const fg = c * x + b;
        const gf = c * (x + b);
        const askFG = rng.next() > 0.5;
        const ans = askFG ? fg : gf;
        const trap = askFG ? gf : fg;
        const ch = uniqueChoices('$' + ans + '$', ['$' + trap + '$', '$' + (ans + b) + '$', '$' + (ans - 2) + '$'], rng, 'bm', ['$' + (ans + 3) + '$', '$' + (ans + 1) + '$']);
        return {
          chapId: 'f4-c1',
          errorCode: 'P',
          inputType: 'choice',
          options: ch.options,
          answer: ch.answer,
          prompt: {
            bm: `Diberi $f(x) = x + ${b}$ dan $g(x) = ${c}x$. Kira $${askFG ? 'fg' : 'gf'}(${x})$ (awas susunan!).`,
            en: `Given $f(x) = x + ${b}$ and $g(x) = ${c}x$. Evaluate $${askFG ? 'fg' : 'gf'}(${x})$ (mind the order!).`
          },
          hint: {
            bm: `Fungsi paling dekat dengan $${x}$ bertindak dahulu.`,
            en: `The function closest to $${x}$ acts first.`
          },
          explain: {
            bm: askFG
              ? `$fg(${x}) = f(${c * x}) = ${c * x} + ${b} = ${fg}$ (bukan $gf(${x}) = ${gf}$).`
              : `$gf(${x}) = g(${x + b}) = ${c}(${x + b}) = ${gf}$ (bukan $fg(${x}) = ${fg}$).`,
            en: askFG
              ? `$fg(${x}) = f(${c * x}) = ${c * x} + ${b} = ${fg}$ (not $gf(${x}) = ${gf}$).`
              : `$gf(${x}) = g(${x + b}) = ${c}(${x + b}) = ${gf}$ (not $fg(${x}) = ${fg}$).`
          },
          visual: { machines: askFG ? ['g(x)=' + c + 'x', 'f(x)=x+' + b] : ['f(x)=x+' + b, 'g(x)=' + c + 'x'], inLabel: String(x), outLabel: '?' }
        };
      }
    },

    // L9: Linear Inverse f^-1 (Easy eval -> Med expression -> Hard neg/fraction eval)
    {
      title: { bm: 'Songsangan Linear f⁻¹', en: 'Linear Inverse f⁻¹' },
      generate(mode, rng) {
        if (mode === 'hard') {
          const a = rng.pick([2, 4, -2, -4]);
          const b = rng.int(-5, 5, true);
          const half = rng.pick([-7, -5, -3, -1, 1, 3, 5, 7]);
          const ans = roundVal(half / a, 2);
          const y0 = half + b;
          return {
            chapId: 'f4-c1',
            errorCode: 'K',
            inputType: 'number',
            answer: ans,
            tol: 0.05,
            prompt: {
              bm: `Diberi $f(x) = ${fmtLinear(a, b)}$. Cari nilai $f^{-1}(${y0})$ (dalam perpuluhan jika perlu).`,
              en: `Given $f(x) = ${fmtLinear(a, b)}$. Find $f^{-1}(${y0})$ (as a decimal if needed).`
            },
            hint: {
              bm: `Selesaikan $${fmtLinear(a, b)} = ${y0}$ untuk mendapatkan $x$.`,
              en: `Solve $${fmtLinear(a, b)} = ${y0}$ to isolate $x$.`
            },
            explain: {
              bm: `$${a}x = ${y0} - (${b}) = ${half} \\Rightarrow x = ${fracTex(half, a)} = ${ans}$.`,
              en: `$${a}x = ${y0} - (${b}) = ${half} \\Rightarrow x = ${fracTex(half, a)} = ${ans}$.`
            },
            visual: { label: 'f⁻¹(' + y0 + ')', inLabel: String(y0), outLabel: '?', badge: 'FRACTION INVERSE' }
          };
        }

        if (mode === 'medium') {
          const a = rng.int(2, 5);
          const b = rng.int(1, 7) * (rng.next() > 0.45 ? 1 : -1);
          const invNum = fmtLinear(1, -b);
          const corr = '$\\frac{' + invNum + '}{' + a + '}$';
          const traps = [
            '$\\frac{' + fmtLinear(1, b) + '}{' + a + '}$',
            '$\\frac{' + fmtLinear(a, -b) + '}{1}$',
            '$' + fmtLinear(a, -b) + '$'
          ];
          const ch = uniqueChoices(corr, traps, rng, 'bm', ['$\\frac{' + invNum + '}{' + (a + 1) + '}$', '$\\frac{' + fmtLinear(a, b) + '}{2}$']);
          return {
            chapId: 'f4-c1',
            errorCode: 'K',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Cari ungkapan songsang $f^{-1}(x)$ bagi $f(x) = ${fmtLinear(a, b)}$.`,
              en: `Find the inverse expression $f^{-1}(x)$ for $f(x) = ${fmtLinear(a, b)}$.`
            },
            hint: {
              bm: `Biarkan $y = ${fmtLinear(a, b)}$, susun semula supaya $x$ menjadi perkara rumus.`,
              en: `Set $y = ${fmtLinear(a, b)}$ and rearrange to make $x$ the subject.`
            },
            explain: {
              bm: `$y ${fmtAddC(-b)} = ${a}x \\Rightarrow x = \\frac{y ${fmtAddC(-b)}}{${a}}$. Ganti $y$ dengan $x$: $f^{-1}(x) = \\frac{${invNum}}{${a}}$.`,
              en: `$y ${fmtAddC(-b)} = ${a}x \\Rightarrow x = \\frac{y ${fmtAddC(-b)}}{${a}}$. Replace $y$ with $x$: $f^{-1}(x) = \\frac{${invNum}}{${a}}$.`
            },
            visual: { label: 'f⁻¹(x)', inLabel: 'x', outLabel: 'f⁻¹', badge: 'INVERSE FORMULA' }
          };
        }

        // Easy
        const a = rng.int(2, 4);
        const b = rng.int(-5, 6);
        const x0 = rng.int(-2, 5);
        const y0 = a * x0 + b;
        const opts = numericChoices(x0, 1, rng);
        return {
          chapId: 'f4-c1',
          errorCode: 'K',
          inputType: 'choice',
          options: opts.options,
          answer: opts.answer,
          prompt: {
            bm: `Diberi $f(x) = ${fmtLinear(a, b)}$. Cari nilai $f^{-1}(${y0})$.`,
            en: `Given $f(x) = ${fmtLinear(a, b)}$. Find the value of $f^{-1}(${y0})$.`
          },
          hint: {
            bm: `Jika $f^{-1}(${y0}) = x$, maka $f(x) = ${y0}$.`,
            en: `If $f^{-1}(${y0}) = x$, then $f(x) = ${y0}$.`
          },
          explain: {
            bm: `$${fmtLinear(a, b)} = ${y0} \\Rightarrow ${a}x = ${y0 - b} \\Rightarrow x = ${x0}$.`,
            en: `$${fmtLinear(a, b)} = ${y0} \\Rightarrow ${a}x = ${y0 - b} \\Rightarrow x = ${x0}$.`
          },
          visual: { label: 'f⁻¹(y)', inLabel: String(y0), outLabel: '?' }
        };
      }
    },

    // L10: Rational Inverse (Easy eval f^-1(k) -> Med full expression -> Hard expression + excluded x)
    {
      title: { bm: 'Songsangan Nisbah', en: 'Rational Inverse' },
      generate(mode, rng) {
        let a, b, c, d;
        do {
          a = rng.int(2, 4);
          b = rng.int(1, 5) * (rng.next() > 0.5 ? 1 : -1);
          c = rng.int(1, 2);
          d = rng.int(1, 4);
        } while (a * d - b * c === 0 || a === c);

        if (mode === 'easy') {
          const x0 = rng.int(1, 4);
          const num = a * x0 + b;
          const den = c * x0 + d;
          const kTex = fracTex(num, den);
          const opts = numericChoices(x0, 1, rng);
          return {
            chapId: 'f4-c1',
            errorCode: 'K',
            inputType: 'choice',
            options: opts.options,
            answer: opts.answer,
            prompt: {
              bm: `Diberi $f(x) = ${fmtRatTex(a, b, c, d)}$. Cari nilai $f^{-1}\\left(${kTex}\\right)$.`,
              en: `Given $f(x) = ${fmtRatTex(a, b, c, d)}$. Find $f^{-1}\\left(${kTex}\\right)$.`
            },
            hint: {
              bm: `Samakan $${fmtRatTex(a, b, c, d)} = ${kTex}$, darab silang dan selesaikan untuk $x$.`,
              en: `Set $${fmtRatTex(a, b, c, d)} = ${kTex}$, cross-multiply, and solve for $x$.`
            },
            explain: {
              bm: `Apabila $x = ${x0}$, $f(${x0}) = \\frac{${num}}{${den}} = ${kTex}$. Maka $f^{-1}\\left(${kTex}\\right) = ${x0}$.`,
              en: `When $x = ${x0}$, $f(${x0}) = \\frac{${num}}{${den}} = ${kTex}$. Thus $f^{-1}\\left(${kTex}\\right) = ${x0}$.`
            },
            visual: { label: 'f⁻¹(k)', inLabel: stripTex(kTex), outLabel: '?', badge: 'RATIONAL EVAL' }
          };
        }

        // Canonical inverse: (dx - b) / (a - cx)
        const invNum = fmtLinear(d, -b);
        const invDen = a + (c === 1 ? ' - x' : ' - ' + c + 'x');
        const invTex = '\\frac{' + invNum + '}{' + invDen + '}';
        const exclTex = fracTex(a, c);

        if (mode === 'hard') {
          const corr = '$' + invTex + '$, $x \\ne ' + exclTex + '$';
          const traps = [
            '$\\frac{' + fmtLinear(d, b) + '}{' + invDen + '}$, $x \\ne ' + exclTex + '$',
            '$' + invTex + '$, $x \\ne ' + fracTex(-d, c) + '$',
            '$\\frac{' + fmtLinear(a, -b) + '}{' + fmtLinear(c, -d) + '}$, $x \\ne ' + fracTex(d, c) + '$'
          ];
          const ch = uniqueChoices(corr, traps, rng, 'bm');
          return {
            chapId: 'f4-c1',
            errorCode: 'K',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Cari $f^{-1}(x)$ **dan** nilai $x$ yang dikecualikan bagi $f(x) = ${fmtRatTex(a, b, c, d)}$.`,
              en: `Find $f^{-1}(x)$ **and** its excluded value of $x$ for $f(x) = ${fmtRatTex(a, b, c, d)}$.`
            },
            hint: {
              bm: 'Darab silang $y(cx+d)=ax+b$ untuk dapatkan $f^{-1}$, kemudian tetapkan penyebut baharu $= 0$.',
              en: 'Cross-multiply $y(cx+d)=ax+b$ to isolate $x$, then set the new denominator $= 0$.'
            },
            explain: {
              bm: `$f^{-1}(x) = ${invTex}$. Penyebut sifar apabila $${invDen} = 0 \\Rightarrow x = ${exclTex}$.`,
              en: `$f^{-1}(x) = ${invTex}$. Denominator vanishes when $${invDen} = 0 \\Rightarrow x = ${exclTex}$.`
            },
            visual: { label: 'f⁻¹(x), x≠?', inLabel: 'x', outLabel: 'f⁻¹', badge: 'INVERSE + DOMAIN' }
          };
        }

        // Medium: full expression
        const traps = [
          '$\\frac{' + fmtLinear(d, b) + '}{' + invDen + '}$',
          '$\\frac{' + fmtLinear(a, b) + '}{' + fmtLinear(c, -d) + '}$',
          '$\\frac{' + invNum + '}{' + a + ' + ' + (c === 1 ? 'x' : c + 'x') + '}$'
        ];
        const ch = uniqueChoices('$' + invTex + '$', traps, rng, 'bm');
        return {
          chapId: 'f4-c1',
          errorCode: 'K',
          inputType: 'choice',
          options: ch.options,
          answer: ch.answer,
          prompt: {
            bm: `Cari $f^{-1}(x)$ bagi $f(x) = ${fmtRatTex(a, b, c, d)}$.`,
            en: `Find $f^{-1}(x)$ for $f(x) = ${fmtRatTex(a, b, c, d)}$.`
          },
          hint: {
            bm: 'Tetapkan $y = f(x)$, darab silang dan kumpulkan sebutan $x$ pada satu sisi.',
            en: 'Let $y = f(x)$, cross-multiply, and collect $x$ terms on one side.'
          },
          explain: {
            bm: `$y(${fmtLinear(c, d)}) = ${fmtLinear(a, b)} \\Rightarrow x(${invDen.replace(/x/g, 'y')}) = ${d}y ${fmtAddC(-b)}$. Maka $f^{-1}(x) = ${invTex}$.`,
            en: `$y(${fmtLinear(c, d)}) = ${fmtLinear(a, b)} \\Rightarrow x(${invDen.replace(/x/g, 'y')}) = ${d}y ${fmtAddC(-b)}$. Hence $f^{-1}(x) = ${invTex}$.`
          },
          visual: { label: 'f⁻¹(x)', inLabel: 'x', outLabel: 'f⁻¹' }
        };
      }
    },

    // L11: BOSS — Reactor Core Meltdown (3 rotating SPM KBAT templates)
    {
      title: { bm: 'BOS: Leburan Teras Reaktor', en: 'BOSS: Reactor Core Meltdown' },
      generate(mode, rng, lang, roundIndex) {
        const tpl = (Math.abs(roundIndex || 0)) % 3;
        if (tpl === 0) {
          // Find f(x0) from g & gf
          const p = rng.int(2, 4);
          const q = rng.int(1, 5);
          const m = rng.int(1, 3);
          const n = rng.int(-3, 4);
          const A = p * m;
          const B = p * n + q;
          const x = rng.int(1, 4);
          const ans = m * x + n;
          const opts = numericChoices(ans, 2, rng);
          return {
            chapId: 'f4-c1',
            errorCode: 'K',
            inputType: mode === 'easy' ? 'choice' : 'number',
            options: mode === 'easy' ? opts.options : undefined,
            answer: mode === 'easy' ? opts.answer : ans,
            tol: 0.05,
            prompt: {
              bm: `BOS: Diberi $g(x) = ${fmtLinear(p, q)}$ dan $gf(x) = ${fmtLinear(A, B)}$. Cari nilai $f(${x})$.`,
              en: `BOSS: Given $g(x) = ${fmtLinear(p, q)}$ and $gf(x) = ${fmtLinear(A, B)}$. Find $f(${x})$.`
            },
            hint: {
              bm: `Tulis $g(f(x)) = ${fmtLinear(A, B)} \\Rightarrow ${p}f(x) + ${q} = ${fmtLinear(A, B)}$.`,
              en: `Write $g(f(x)) = ${fmtLinear(A, B)} \\Rightarrow ${p}f(x) + ${q} = ${fmtLinear(A, B)}$.`
            },
            explain: {
              bm: `$${p}f(x) + ${q} = ${fmtLinear(A, B)} \\Rightarrow f(x) = ${fmtLinear(m, n)}$. Maka $f(${x}) = ${ans}$.`,
              en: `$${p}f(x) + ${q} = ${fmtLinear(A, B)} \\Rightarrow f(x) = ${fmtLinear(m, n)}$. Hence $f(${x}) = ${ans}$.`
            },
            visual: { isBoss: true, machines: ['f = ?', 'g: ' + fmtLinear(p, q)], badge: 'BOSS: FIND f' }
          };
        }

        if (tpl === 1) {
          // Find g(x0) from f & fg
          const p = rng.int(2, 4);
          const q = rng.int(-4, 5, true);
          const m = rng.int(2, 4);
          const n = rng.int(-3, 4);
          const A = p * m;
          const B = p * n + q;
          const x = rng.int(1, 3);
          const ans = m * x + n;
          const opts = numericChoices(ans, 2, rng);
          return {
            chapId: 'f4-c1',
            errorCode: 'K',
            inputType: mode === 'easy' ? 'choice' : 'number',
            options: mode === 'easy' ? opts.options : undefined,
            answer: mode === 'easy' ? opts.answer : ans,
            tol: 0.05,
            prompt: {
              bm: `BOS: Diberi $f(x) = ${fmtLinear(p, q)}$ dan $fg(x) = ${fmtLinear(A, B)}$. Cari nilai $g(${x})$.`,
              en: `BOSS: Given $f(x) = ${fmtLinear(p, q)}$ and $fg(x) = ${fmtLinear(A, B)}$. Find $g(${x})$.`
            },
            hint: {
              bm: `Masukkan $g(x)$ ke dalam $f$: $${p}g(x) ${fmtAddC(q)} = ${fmtLinear(A, B)}$.`,
              en: `Substitute $g(x)$ into $f$: $${p}g(x) ${fmtAddC(q)} = ${fmtLinear(A, B)}$.`
            },
            explain: {
              bm: `$${p}g(x) = ${fmtLinear(A, B - q)} \\Rightarrow g(x) = ${fmtLinear(m, n)}$. Maka $g(${x}) = ${ans}$.`,
              en: `$${p}g(x) = ${fmtLinear(A, B - q)} \\Rightarrow g(x) = ${fmtLinear(m, n)}$. Thus $g(${x}) = ${ans}$.`
            },
            visual: { isBoss: true, machines: ['g = ?', 'f: ' + fmtLinear(p, q)], badge: 'BOSS: FIND g' }
          };
        }

        // Template 2: Evaluate f^-1 g(k) giving exact integer
        const a = rng.int(2, 3);
        const b = rng.int(-3, 4);
        const x0 = rng.int(-2, 4, true);
        const mid = a * x0 + b;
        const c = rng.int(1, 3);
        const k = rng.int(1, 4);
        const d = mid - c * k;
        const opts = numericChoices(x0, 1, rng);
        return {
          chapId: 'f4-c1',
          errorCode: 'K',
          inputType: mode === 'easy' ? 'choice' : 'number',
          options: mode === 'easy' ? opts.options : undefined,
          answer: mode === 'easy' ? opts.answer : x0,
          tol: 0.05,
          prompt: {
            bm: `BOS: Diberi $f(x) = ${fmtLinear(a, b)}$ dan $g(x) = ${fmtLinear(c, d)}$. Cari nilai $f^{-1}g(${k})$.`,
            en: `BOSS: Given $f(x) = ${fmtLinear(a, b)}$ and $g(x) = ${fmtLinear(c, d)}$. Evaluate $f^{-1}g(${k})$.`
          },
          hint: {
            bm: `Kira $g(${k})$ dahulu, kemudian selesaikan $f(x) = g(${k})$.`,
            en: `Evaluate $g(${k})$ first, then solve $f(x) = g(${k})$.`
          },
          explain: {
            bm: `$g(${k}) = ${mid}$. Kemudian $f^{-1}(${mid}) = x \\Rightarrow ${fmtLinear(a, b)} = ${mid} \\Rightarrow x = ${x0}$.`,
            en: `$g(${k}) = ${mid}$. Next, $f^{-1}(${mid}) = x \\Rightarrow ${fmtLinear(a, b)} = ${mid} \\Rightarrow x = ${x0}$.`
          },
          visual: { isBoss: true, machines: ['g(' + k + ')', 'f⁻¹'], badge: 'BOSS: f⁻¹g(k)' }
        };
      }
    }
  ];

  G.register({
    id: 'func-factory',
    form: 4,
    chapIds: ['f4-c1'],
    icon: '🏭',
    color: '#1d4ed8',
    accent: '#38bdf8',
    theme: 'factory',
    svgIcon: '<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="4" y="29" width="40" height="8" rx="4" fill="#0f172a" stroke="#38bdf8" stroke-width="2.2"/><rect x="13" y="12" width="22" height="19" rx="5" fill="#1e3a8a" stroke="#7dd3fc" stroke-width="2"/><circle cx="24" cy="21" r="5" fill="#0f172a" stroke="#fbbf24" stroke-width="2"/><circle cx="24" cy="21" r="2" fill="#34d399"/><circle cx="10" cy="24" r="3" fill="#f59e0b"/><circle cx="38" cy="24" r="3" fill="#10b981"/><path d="M24 7v5M18 9l2 3M30 9l-2 3" stroke="#38bdf8" stroke-width="2" stroke-linecap="round"/></svg>',
    zones: [
      { bm: 'Zon 1: Teras Pemetaan', en: 'Zone 1: Mapping Core' },
      { bm: 'Zon 2: Prisma Modulus', en: 'Zone 2: Modulus Prism' },
      { bm: 'Zon 3: Laluan Songsang', en: 'Zone 3: Inverse Conduit' },
      { bm: 'Zon 4: Leburan Reaktor', en: 'Zone 4: Reactor Meltdown' }
    ],
    bossName: { bm: 'TERAS REAKTOR OMEGA', en: 'OMEGA REACTOR CORE' },
    bossTaunt: { bm: 'Gubah dan songsangkan dengan tepat, atau teras ini melebur!', en: 'Compose and invert with precision, or the core melts down!' },
    title: { bm: 'Kilang Mesin Fungsi', en: 'Function Machine Factory' },
    subtitle: { bm: 'Domain, modulus, gubahan & songsangan.', en: 'Domain, modulus, composites & inverses.' },
    layoutTargets: funcLayoutTargets,
    launchOrigin: funcLaunchOrigin,
    pointerToSlider: funcPointerToSlider,
    levels: funcLevels,
    drawScene: drawFuncFactory
  });

  // =========================================================================
  // GAME 2: parabola-archer (Form 4, f4-c2, f4-c3) — Neon Archery Range
  // =========================================================================
  function paraLayoutTargets(w, h) {
    return makeFlankTargets(w, h, 'drone', 0.36, 0.72);
  }

  function paraLaunchOrigin(w, h) {
    return { x: w * 0.5, y: h - 24 };
  }

  function paraPointerToSlider(px, py, w, h, slider, visual) {
    const v = visual || {};
    const sl = slider || { min: -5, max: 5, step: 0.5 };
    const ox = w * 0.5;
    const oy = h * 0.56;
    const sc = Math.min(w * 0.65, h * 0.9) / 11;
    if (v.sliderTarget === 'k') {
      return snapToSlider((oy - py) / sc, sl);
    }
    return snapToSlider((px - ox) / sc, sl);
  }

  function drawParabola(ctx, w, h, s, lang, isDark) {
    const v = s.visual || {};
    const t = s.t ?? s.time ?? 0;
    const ap = s.actionPhase || 0;
    const fever = Boolean(s.fever);
    const frozen = Boolean(s.frozen || (s.freezeTimer && s.freezeTimer > 0));
    const accent = fever ? '#fbbf24' : (frozen ? '#67e8f9' : '#2dd4bf');
    const isChoice = s.round && s.round.inputType === 'choice';
    const isBoss = s.level === 11 || Boolean(v.isBoss);
    const motionT = frozen ? t * 0.25 : t;

    safeWorldBg(ctx, w, h, motionT, 'archery', getWorldOpts(s, accent));

    if (isChoice) {
      drawConnectorRails(ctx, w, h, paraLaunchOrigin(w, h), paraLayoutTargets(w, h), accent, motionT);
    }

    const padX = isChoice ? w * 0.22 : Math.max(22, w * 0.08);
    const plotL = padX;
    const plotR = w - padX;
    const plotW = Math.max(120, plotR - plotL);
    const ox = w * 0.5;
    const oy = h * 0.56;
    const sc = Math.min(plotW * 0.95, h * 0.9) / 11;

    const a = v.a !== undefined ? v.a : 0.4;
    const hV = v.h !== undefined ? v.h : 0;
    const kV = v.k !== undefined ? v.k : -2;

    // Clipped luminous archery range graph bay
    ctx.save();
    D.roundRect(ctx, plotL, 50, plotW, h - 72, 16);
    ctx.fillStyle = isDark ? 'rgba(6,18,28,0.68)' : 'rgba(15,23,42,0.72)';
    ctx.fill();
    ctx.strokeStyle = accent + '52';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.clip();

    D.grid(ctx, w, h, ox, oy, sc, 'rgba(148,163,184,0.12)');
    D.axes(ctx, w, h, ox, oy, 'rgba(203,213,225,0.6)');

    // Shaded inequality plasma region (supports both 'between' and 'outside'!)
    if (v.shadeMode && v.r1 !== undefined && v.r2 !== undefined) {
      const rx1 = ox + v.r1 * sc;
      const rx2 = ox + v.r2 * sc;
      const sg = ctx.createLinearGradient(0, 50, 0, h - 22);
      sg.addColorStop(0, 'rgba(52,211,153,0.06)');
      sg.addColorStop(0.5, 'rgba(52,211,153,0.26)');
      sg.addColorStop(1, 'rgba(52,211,153,0.06)');
      ctx.fillStyle = sg;
      if (v.shadeMode === 'outside') {
        ctx.fillRect(plotL, 50, Math.max(0, rx1 - plotL), h - 72);
        ctx.fillRect(rx2, 50, Math.max(0, plotR - rx2), h - 72);
      } else {
        ctx.fillRect(rx1, 50, Math.max(0, rx2 - rx1), h - 72);
      }
    }

    // Axis of symmetry laser (live-tracks player slider on L3!)
    const symX = (s.round?.inputType === 'slider' && v.sliderTarget === 'h')
      ? (Number.isFinite(s.sliderValue) ? s.sliderValue : 0)
      : hV;
    ctx.save();
    ctx.setLineDash([6, 5]);
    safeNeonLine(ctx, (cc) => {
      cc.moveTo(ox + symX * sc, 52);
      cc.lineTo(ox + symX * sc, h - 24);
    }, '#fbbf24', s.round?.inputType === 'slider' ? 2.5 : 1.7, 0.24);
    ctx.restore();

    // Optional intersecting laser line
    if (v.line) {
      const { m, c } = v.line;
      safeNeonLine(ctx, (cc) => {
        const xL = (plotL - ox) / sc;
        const xR = (plotR - ox) / sc;
        cc.moveTo(plotL, oy - (m * xL + c) * sc);
        cc.lineTo(plotR, oy - (m * xR + c) * sc);
      }, '#fb7185', 2.4, 0.25);
    }

    // Glowing parabola trajectory
    safeNeonLine(ctx, (cc) => {
      let started = false;
      for (let px = plotL; px <= plotR; px += 3) {
        const x = (px - ox) / sc;
        const y = a * (x - hV) * (x - hV) + kV;
        const py = oy - y * sc;
        if (py < 30 || py > h + 10) { started = false; continue; }
        if (!started) { cc.moveTo(px, py); started = true; }
        else cc.lineTo(px, py);
      }
    }, s.answered && s.correct === false ? '#f87171' : '#38bdf8', 3, 0.3);

    // Boss Tangent Titan inside upper range sky
    if (isBoss) {
      const hpFrac = getBossHpFrac(s);
      const bx = ox + Math.max(-2.2, Math.min(2.2, (v.touchX || 0))) * sc * 0.4;
      const by = Math.max(92, h * 0.30);
      const br = Math.max(20, Math.min(34, h * 0.105));
      safeTelegraphZone(ctx, plotL, 52, plotW, br * 2.2, s.bossCharge || 0, '#ff4a2e');
      safeBossEntity(ctx, bx, by, br, {
        hpFrac,
        phase: s.bossPhase || (hpFrac < 0.4 ? 2 : 1),
        hitFlash: s.bossHitFlash || 0,
        chargeFrac: s.bossCharge || 0,
        t: motionT,
        accent: '#2dd4bf',
        style: 'titan'
      });
    }

    // Pulsing root bullseyes
    if (v.r1 !== undefined && v.r2 !== undefined) {
      [v.r1, v.r2].forEach((r) => {
        const rx = ox + r * sc;
        if (rx > plotL && rx < plotR) {
          ctx.save();
          ctx.strokeStyle = '#34d399';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(rx, oy, 10 + Math.sin(motionT * 5) * 2.2, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
          safeGlowOrb(ctx, rx, oy, 5, '#34d399', '');
        }
      });
    }

    // Vertex crystal beacon
    const vx = ox + hV * sc;
    const vy = oy - kV * sc;
    if (vy >= 56 && vy <= h - 26 && vx >= plotL + 4 && vx <= plotR - 4) {
      safeGlowOrb(ctx, vx, vy, 7.5 + Math.sin(motionT * 4) * 1.4, '#fbbf24', '');
    }

    // Flying neon arrow energy spark riding curve
    const u = s.answered ? Math.min(1, ap * 1.2) : ((motionT * 0.36) % 1);
    const arrowX = -4.2 + u * 8.4;
    const arrowY = a * (arrowX - hV) * (arrowX - hV) + kV;
    const apx = ox + arrowX * sc;
    const apy = oy - arrowY * sc;
    if (apx > plotL + 6 && apx < plotR - 6 && apy > 56 && apy < h - 26) {
      safeStar(ctx, apx, apy, s.answered && s.correct ? 12 : 8.5, '#fde68a', motionT * 6);
    }

    ctx.restore();

    // Stylized Plasma Bow / Railgun emitter perched at launchOrigin
    const lo = paraLaunchOrigin(w, h);
    ctx.save();
    ctx.translate(lo.x, lo.y);
    const aimTilt = Math.max(-0.55, Math.min(0.55, symX * 0.12));
    ctx.rotate(aimTilt);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 6, 22, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(0, 6);
    ctx.stroke();
    ctx.restore();

    if (s.round?.inputType === 'slider') {
      safeHudTag(ctx, 'x = ' + roundVal(s.sliderValue || 0, 2), ox - 34, 54, '#fbbf24');
    }
    safeHudTag(ctx, stripTex(v.badge || 'y = a(x-h)² + k'), plotL + 8, 54, accent);
  }

  const parabolaLevels = [
    // L1: Shape & Turning Point Type (Easy vertex -> Med expanded -> Hard max/min value)
    {
      title: { bm: 'Bentuk & Jenis Bucu', en: 'Shape & Turning Point Type' },
      generate(mode, rng, lang) {
        if (mode === 'hard') {
          const a = rng.pick([-3, -2, -1, 1, 2, 3]);
          const hV = rng.int(-4, 4, true);
          const kV = rng.int(-5, 6, true);
          const typeBm = a > 0 ? 'minimum' : 'maksimum';
          const typeEn = a > 0 ? 'minimum' : 'maximum';
          const ch = uniqueChoices(
            '$' + kV + '$',
            ['$' + hV + '$', '$' + (-kV) + '$', '$' + a + '$'],
            rng, 'bm', ['$' + (kV + 2) + '$', '$' + (kV - 2) + '$', '$' + (kV + 1) + '$', '$' + (kV - 1) + '$', '$' + (kV + 3) + '$', '$' + (hV + kV) + '$']
          );
          return {
            chapId: 'f4-c2',
            errorCode: 'P',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Cari nilai **${typeBm}** bagi fungsi $y = ${fmtVertex(a, hV, kV)}$.`,
              en: `Find the **${typeEn}** value of $y = ${fmtVertex(a, hV, kV)}$.`
            },
            hint: {
              bm: 'Nilai ekstrem sentiasa merujuk kepada koordinat-$y$ bucu, iaitu $k$ (bukan $h$).',
              en: 'The extreme value is always the $y$-coordinate of the vertex, $k$ (NOT $h$).'
            },
            explain: {
              bm: `Bucu berada di $(${hV}, ${kV})$ dengan $a = ${a}$. Jadi nilai ${typeBm} ialah $y = ${kV}$.`,
              en: `The vertex sits at $(${hV}, ${kV})$ with $a = ${a}$. Hence the ${typeEn} value is $y = ${kV}$.`
            },
            visual: { a: a * 0.25, h: hV, k: Math.max(-2.5, Math.min(2.5, kV * 0.45)), badge: typeEn.toUpperCase() + ' = ?' }
          };
        }

        if (mode === 'medium') {
          const a = rng.pick([-3, -2, -1, 1, 2, 3]);
          const b = rng.int(-5, 5);
          const c = rng.int(-4, 6);
          const corr = a > 0
            ? { bm: 'Minimum (senyum, a > 0)', en: 'Minimum (opens up, a > 0)' }
            : { bm: 'Maksimum (masam, a < 0)', en: 'Maximum (opens down, a < 0)' };
          const ch = uniqueChoices(corr, [
            a > 0
              ? { bm: 'Maksimum (masam, a < 0)', en: 'Maximum (opens down, a < 0)' }
              : { bm: 'Minimum (senyum, a > 0)', en: 'Minimum (opens up, a > 0)' },
            { bm: 'Garis lurus (a = 0)', en: 'Straight line (a = 0)' },
            { bm: 'Tiada titik pusingan', en: 'No turning point' }
          ], rng, lang);
          const flipOrder = rng.next() > 0.45;
          const expr = flipOrder
            ? `${c} ${b >= 0 ? '+ ' + (b === 1 ? 'x' : b + 'x') : '- ' + (Math.abs(b) === 1 ? 'x' : Math.abs(b) + 'x')} ${a > 0 ? '+ ' + (a === 1 ? 'x^2' : a + 'x^2') : '- ' + (Math.abs(a) === 1 ? 'x^2' : Math.abs(a) + 'x^2')}`
            : fmtQuad(a, b, c);
          return {
            chapId: 'f4-c2',
            errorCode: 'P',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Apakah jenis titik pusingan bagi $y = ${expr}$? (Awas susunan sebutan!)`,
              en: `What type of turning point does $y = ${expr}$ have? (Check the $x^2$ term!)`
            },
            hint: {
              bm: 'Kenal pasti pekali $a$ di hadapan $x^2$, bukan sebutan pertama.',
              en: 'Identify coefficient $a$ attached to $x^2$, not simply the first term.'
            },
            explain: {
              bm: `Pekali $x^2$ ialah $a = ${a}$, jadi parabola mempunyai titik **${a > 0 ? 'minimum' : 'maksimum'}**.`,
              en: `The coefficient of $x^2$ is $a = ${a}$, so the parabola has a **${a > 0 ? 'minimum' : 'maximum'}** turning point.`
            },
            visual: { a: a * 0.28, h: Math.max(-2, Math.min(2, -b / (2 * a))), k: a > 0 ? -2 : 2, badge: 'a = ' + a }
          };
        }

        // Easy
        const a = rng.next() > 0.5 ? rng.int(1, 3) : -rng.int(1, 3);
        const hV = rng.int(-2, 2);
        const kV = a > 0 ? rng.int(-3, 0) : rng.int(1, 4);
        const corr = a > 0
          ? { bm: 'Minimum (senyum, a > 0)', en: 'Minimum (opens up, a > 0)' }
          : { bm: 'Maksimum (masam, a < 0)', en: 'Maximum (opens down, a < 0)' };
        const ch = uniqueChoices(corr, [
          a > 0
            ? { bm: 'Maksimum (masam, a < 0)', en: 'Maximum (opens down, a < 0)' }
            : { bm: 'Minimum (senyum, a > 0)', en: 'Minimum (opens up, a > 0)' },
          { bm: 'Garis lurus (a = 0)', en: 'Straight line (a = 0)' },
          { bm: 'Tiada titik pusingan', en: 'No turning point' }
        ], rng, lang);
        return {
          chapId: 'f4-c2',
          errorCode: 'P',
          inputType: 'choice',
          options: ch.options,
          answer: ch.answer,
          prompt: {
            bm: `Bagi $y = ${fmtVertex(a, hV, kV)}$, apakah jenis titik pusingan graf?`,
            en: `For $y = ${fmtVertex(a, hV, kV)}$, what type of turning point does it have?`
          },
          hint: {
            bm: 'Lihat tanda pekali $a$ di hadapan $(x - h)^2$.',
            en: 'Check the sign of coefficient $a$ in front of $(x - h)^2$.'
          },
          explain: {
            bm: `Kerana $a = ${a}$, graf membuka ke ${a > 0 ? 'atas → titik **minimum**' : 'bawah → titik **maksimum**'}.`,
            en: `Because $a = ${a}$, the parabola opens ${a > 0 ? 'upward → **minimum** point' : 'downward → **maximum** point'}.`
          },
          visual: { a: a * 0.35, h: hV, k: kV * 0.65, badge: 'a = ' + a }
        };
      }
    },

    // L2: Turning Point (h, k) (Easy vertex -> Med a != +-1 -> Hard general form)
    {
      title: { bm: 'Titik Pusingan (h,k)', en: 'Turning Point (h,k)' },
      generate(mode, rng) {
        if (mode === 'hard') {
          const a = rng.pick([1, 2, -1]);
          const hV = rng.int(-3, 3, true);
          const kV = rng.int(-4, 4);
          const b = -2 * a * hV;
          const c = a * hV * hV + kV;
          const ch = uniqueChoices(
            `$(${hV}, ${kV})$`,
            [`$(${-hV}, ${kV})$`, `$(${hV}, ${c})$`, `$(${2 * hV}, ${kV})$`],
            rng, 'bm', [`$(${hV}, ${-kV})$`, `$(${kV}, ${hV})$`]
          );
          return {
            chapId: 'f4-c2',
            errorCode: 'J',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Cari koordinat titik pusingan bagi $y = ${fmtQuad(a, b, c)}$ guna $x = -\\frac{b}{2a}$.`,
              en: `Find the turning point coordinates of $y = ${fmtQuad(a, b, c)}$ using $x = -\\frac{b}{2a}$.`
            },
            hint: {
              bm: `Kira $h = -\\frac{${b}}{2(${a})}$ dahulu, kemudian gantikan semula untuk dapatkan $k$.`,
              en: `Compute $h = -\\frac{${b}}{2(${a})}$ first, then substitute back to find $k$.`
            },
            explain: {
              bm: `$h = -\\frac{${b}}{${2 * a}} = ${hV}$ dan $k = ${a}(${hV})^2 ${b >= 0 ? '+ ' + b : '- ' + Math.abs(b)}(${hV}) ${fmtAddC(c)} = ${kV}$. Bucu ialah $(${hV}, ${kV})$.`,
              en: `$h = -\\frac{${b}}{${2 * a}} = ${hV}$ and $k = ${a}(${hV})^2 ${b >= 0 ? '+ ' + b : '- ' + Math.abs(b)}(${hV}) ${fmtAddC(c)} = ${kV}$. Vertex is $(${hV}, ${kV})$.`
            },
            visual: { a: a * 0.35, h: hV, k: Math.max(-2.5, Math.min(2.5, kV * 0.55)), badge: 'Vertex (h,k)' }
          };
        }

        const a = mode === 'medium' ? rng.pick([-3, -2, 2, 3]) : rng.pick([-1, 1]);
        const hV = rng.int(-4, 4, true);
        const kV = rng.int(-4, 4, true);
        const ch = uniqueChoices(
          `$(${hV}, ${kV})$`,
          [`$(${-hV}, ${kV})$`, `$(${hV}, ${-kV})$`, `$(${hV}, ${a * kV})$`, `$(${kV}, ${hV})$`],
          rng, 'bm', [`$(${-hV}, ${-kV})$`, `$(${hV + 1}, ${kV})$`, `$(${hV}, ${kV + 1})$`, `$(${kV}, ${-hV})$`]
        );
        return {
          chapId: 'f4-c2',
          errorCode: 'J',
          inputType: 'choice',
          options: ch.options,
          answer: ch.answer,
          prompt: {
            bm: `Tentukan koordinat titik pusingan bagi $y = ${fmtVertex(a, hV, kV)}$.`,
            en: `Determine the turning point coordinates of $y = ${fmtVertex(a, hV, kV)}$.`
          },
          hint: {
            bm: 'Dalam bentuk $a(x - h)^2 + k$, songsangkan tanda $h$ dan kekalkan $k$ (tanpa didarab dengan $a$).',
            en: 'In $a(x - h)^2 + k$, flip the sign inside brackets for $h$ and keep $k$ as is (do NOT multiply by $a$).'
          },
          explain: {
            bm: `Banding dengan $a(x - h)^2 + k$: $h = ${hV}$, $k = ${kV}$, jadi bucu berada di $(${hV}, ${kV})$.`,
            en: `Comparing with $a(x - h)^2 + k$ gives $h = ${hV}$ and $k = ${kV}$, so the vertex is $(${hV}, ${kV})$.`
          },
          visual: { a: (a > 0 ? 0.35 : -0.35), h: hV, k: Math.max(-2.5, Math.min(2.5, kV * 0.6)), badge: 'Vertex (h,k)' }
        };
      }
    },

    // L3: Axis of Symmetry (LIVE SLIDER dragging vertical laser — halves in Hard!)
    {
      title: { bm: 'Paksi Simetri', en: 'Axis of Symmetry' },
      generate(mode, rng) {
        let hV, expr, kDisp;
        if (mode === 'hard') {
          const twoH = rng.pick([-7, -5, -3, -1, 1, 3, 5, 7]);
          hV = twoH / 2;
          const b = -twoH;
          const c = rng.int(-3, 2);
          expr = fmtQuad(1, b, c);
          kDisp = -hV * hV + c;
        } else if (mode === 'medium') {
          hV = rng.int(-4, 4, true);
          const a = rng.pick([1, 2, -1]);
          const b = -2 * a * hV;
          const c = rng.int(-3, 3);
          expr = fmtQuad(a, b, c);
          kDisp = a > 0 ? -2 : 2;
        } else {
          hV = rng.int(-4, 4, true);
          const kV = rng.int(-3, 2);
          expr = fmtVertex(1, hV, kV);
          kDisp = kV;
        }
        const def = hV >= 0 ? -1.5 : 1.5;
        return {
          chapId: 'f4-c2',
          errorCode: 'K',
          inputType: 'slider',
          slider: { min: -5, max: 5, step: 0.5, default: def, unit: '' },
          answer: hV,
          tol: 0.25,
          prompt: {
            bm: `Seret garisan emas pada graf ke **paksi simetri** $x = h$ bagi $y = ${expr}$.`,
            en: `Drag the golden line on the graph to the **axis of symmetry** $x = h$ of $y = ${expr}$.`
          },
          hint: {
            bm: mode === 'easy'
              ? 'Paksi simetri melalui bucu: $x = h$.'
              : 'Guna rumus $x = -\\frac{b}{2a}$ untuk mencari titik tengah parabola.',
            en: mode === 'easy'
              ? 'The axis of symmetry passes through the vertex: $x = h$.'
              : 'Use $x = -\\frac{b}{2a}$ to find the mirror line of the parabola.'
          },
          explain: {
            bm: `Persamaan paksi simetri ialah $x = ${hV}$.`,
            en: `The axis of symmetry is $x = ${hV}$.`
          },
          visual: { a: mode === 'medium' && expr.startsWith('-') ? -0.35 : 0.35, h: hV, k: Math.max(-2.5, Math.min(2.5, kDisp)), sliderTarget: 'h', badge: 'x = ?' }
        };
      }
    },

    // L4: Discriminant Delta = b^2 - 4ac (Easy classify -> Med compute -> Hard threshold k)
    {
      title: { bm: 'Pembezalayan Δ = b²-4ac', en: 'Discriminant Δ = b²-4ac' },
      generate(mode, rng, lang) {
        if (mode === 'hard') {
          const r = rng.int(2, 5);
          const b = 2 * r * (rng.next() > 0.5 ? 1 : -1);
          const k = r * r;
          return {
            chapId: 'f4-c2',
            errorCode: 'K',
            inputType: 'number',
            answer: k,
            tol: 0.05,
            prompt: {
              bm: `Cari nilai $k$ supaya $${fmtQuad(1, b, 0)} + k = 0$ mempunyai **2 punca nyata sama** ($\\Delta = 0$).`,
              en: `Find $k$ so that $${fmtQuad(1, b, 0)} + k = 0$ has **2 equal real roots** ($\\Delta = 0$).`
            },
            hint: {
              bm: `Tetapkan $b^2 - 4ac = 0$: $(${b})^2 - 4(1)(k) = 0$.`,
              en: `Set $b^2 - 4ac = 0$: $(${b})^2 - 4(1)(k) = 0$.`
            },
            explain: {
              bm: `$${b * b} - 4k = 0 \\Rightarrow 4k = ${b * b} \\Rightarrow k = ${k}$.`,
              en: `$${b * b} - 4k = 0 \\Rightarrow 4k = ${b * b} \\Rightarrow k = ${k}$.`
            },
            visual: { a: 0.35, h: -b / 2, k: 0, badge: 'Δ = 0 → k' }
          };
        }

        if (mode === 'medium') {
          const a = rng.pick([1, 2, -1]);
          const b = rng.int(-6, 6, true);
          const c = rng.int(-4, 5, true);
          const D = b * b - 4 * a * c;
          const opts = uniqueChoices(
            '$' + D + '$',
            ['$' + (b * b + 4 * a * c) + '$', '$' + (b * b - 2 * a * c) + '$', '$' + (-D) + '$'],
            rng, 'bm', ['$' + (D + 4) + '$', '$' + (D - 4) + '$']
          );
          return {
            chapId: 'f4-c2',
            errorCode: 'P',
            inputType: 'choice',
            options: opts.options,
            answer: opts.answer,
            prompt: {
              bm: `Hitung nilai pembezalayan $\\Delta = b^2 - 4ac$ bagi $${fmtQuad(a, b, c)} = 0$.`,
              en: `Compute the discriminant $\\Delta = b^2 - 4ac$ for $${fmtQuad(a, b, c)} = 0$.`
            },
            hint: {
              bm: `Awas tanda negatif: $(${b})^2 = ${b * b}$ dan tolak $4(${a})(${c})$.`,
              en: `Watch negative signs: $(${b})^2 = ${b * b}$, then subtract $4(${a})(${c})$.`
            },
            explain: {
              bm: `$\\Delta = (${b})^2 - 4(${a})(${c}) = ${b * b} - (${4 * a * c}) = ${D}$.`,
              en: `$\\Delta = (${b})^2 - 4(${a})(${c}) = ${b * b} - (${4 * a * c}) = ${D}$.`
            },
            visual: { a: a > 0 ? 0.3 : -0.3, h: Math.max(-2.5, Math.min(2.5, -b / (2 * a))), k: D > 0 ? -1.8 : (D === 0 ? 0 : 1.5), badge: 'Δ = ?' }
          };
        }

        // Easy: classify
        const kind = rng.pick(['two', 'one', 'none']);
        let b, a = 1, c;
        if (kind === 'one') { b = 2 * rng.int(1, 3); c = (b * b) / 4; }
        else if (kind === 'two') { b = rng.int(4, 6); c = 1; }
        else { b = 2; c = rng.int(3, 6); }
        const D = b * b - 4 * a * c;
        const ans = kind === 'two'
          ? { bm: '2 punca nyata berbeza (Δ > 0)', en: '2 distinct real roots (Δ > 0)' }
          : (kind === 'one'
            ? { bm: '2 punca nyata sama (Δ = 0)', en: '2 equal real roots (Δ = 0)' }
            : { bm: 'Tiada punca nyata (Δ < 0)', en: 'No real roots (Δ < 0)' });
        const ch = uniqueChoices(ans, [
          { bm: '2 punca nyata berbeza (Δ > 0)', en: '2 distinct real roots (Δ > 0)' },
          { bm: '2 punca nyata sama (Δ = 0)', en: '2 equal real roots (Δ = 0)' },
          { bm: 'Tiada punca nyata (Δ < 0)', en: 'No real roots (Δ < 0)' },
          { bm: '3 punca nyata', en: '3 real roots' }
        ], rng, lang);
        return {
          chapId: 'f4-c2',
          errorCode: 'P',
          inputType: 'choice',
          options: ch.options,
          answer: ch.answer,
          prompt: {
            bm: `Hitung $b^2 - 4ac$ bagi $${fmtQuad(a, b, c)} = 0$ dan nyatakan jenis punca.`,
            en: `Compute $b^2 - 4ac$ for $${fmtQuad(a, b, c)} = 0$ and classify the roots.`
          },
          hint: {
            bm: `Guna $\\Delta = (${b})^2 - 4(${a})(${c})$.`,
            en: `Use $\\Delta = (${b})^2 - 4(${a})(${c})$.`
          },
          explain: {
            bm: `$\\Delta = ${b * b} - ${4 * a * c} = ${D}$ → ${ans.bm}.`,
            en: `$\\Delta = ${b * b} - ${4 * a * c} = ${D}$ → ${ans.en}.`
          },
          visual: { a: 0.35, h: -b / (2 * a), k: D > 0 ? -1.8 : (D === 0 ? 0 : 1.5), badge: 'Δ = ' + D }
        };
      }
    },

    // L5: Factorized Roots (Easy 1 root given -> Med factor monic -> Hard non-monic)
    {
      title: { bm: 'Punca Pemfaktoran', en: 'Factorized Roots' },
      generate(mode, rng) {
        if (mode === 'hard') {
          // Non-monic: (2x - p)(x - q) = 0, exact integer q and half p/2
          const p = rng.pick([-5, -3, -1, 1, 3, 5]);
          const q = rng.int(-3, 5, true);
          const a = 2;
          const b = -(2 * q + p);
          const c = p * q;
          const r1 = p / 2;
          const r2 = q;
          const ans = Math.max(r1, r2);
          return {
            chapId: 'f4-c2',
            errorCode: 'K',
            inputType: 'number',
            answer: ans,
            tol: 0.05,
            prompt: {
              bm: `Faktorkan $${fmtQuad(a, b, c)} = 0$ dan cari punca yang **lebih besar** (perpuluhan jika perlu).`,
              en: `Factorize $${fmtQuad(a, b, c)} = 0$ and find the **larger** root (decimal if needed).`
            },
            hint: {
              bm: `Cari pasangan faktor $(2x - p)(x - q) = 0$ dengan hasil darab $-pq = ${c}$.`,
              en: `Find factors of the form $(2x - p)(x - q) = 0$ matching constant term ${c}.`
            },
            explain: {
              bm: `$(2x ${fmtAddC(-p)})(x ${fmtAddC(-q)}) = 0 \\Rightarrow x = ${r1}$ atau $x = ${r2}$. Punca lebih besar ialah $${ans}$.`,
              en: `$(2x ${fmtAddC(-p)})(x ${fmtAddC(-q)}) = 0 \\Rightarrow x = ${r1}$ or $x = ${r2}$. Larger root is $${ans}$.`
            },
            visual: { a: 0.35, h: (r1 + r2) / 2, k: -1.6, r1: Math.min(r1, r2), r2: Math.max(r1, r2), badge: 'NON-MONIC' }
          };
        }

        const r1 = rng.int(-4, 1);
        const r2 = rng.int(r1 + 2, 5);
        const b = -(r1 + r2);
        const c = r1 * r2;
        const opts = numericChoices(r2, 1, rng);
        return {
          chapId: 'f4-c2',
          errorCode: 'K',
          inputType: 'choice',
          options: opts.options,
          answer: opts.answer,
          prompt: {
            bm: mode === 'easy'
              ? `Satu punca bagi $${fmtQuad(1, b, c)} = 0$ ialah $${r1}$. Cari punca yang satu lagi.`
              : `Faktorkan $${fmtQuad(1, b, c)} = 0$. Cari punca yang **lebih besar**.`,
            en: mode === 'easy'
              ? `One root of $${fmtQuad(1, b, c)} = 0$ is $${r1}$. Find the other root.`
              : `Factorize $${fmtQuad(1, b, c)} = 0$. Find the **larger** root.`
          },
          hint: {
            bm: mode === 'easy'
              ? `Hasil tambah punca $= -b = ${r1 + r2}$.`
              : `Cari dua nombor yang hasil darabnya $${c}$ dan hasil tambahnya $${b}$.`,
            en: mode === 'easy'
              ? `Sum of roots $= -b = ${r1 + r2}$.`
              : `Find two numbers multiplying to $${c}$ and adding to $${b}$.`
          },
          explain: {
            bm: `$${fmtFactor(r1)}${fmtFactor(r2)} = 0 \\Rightarrow x = ${r1},\\; ${r2}$. Punca lebih besar ialah $${r2}$.`,
            en: `$${fmtFactor(r1)}${fmtFactor(r2)} = 0 \\Rightarrow x = ${r1},\\; ${r2}$. The larger root is $${r2}$.`
          },
          visual: { a: 0.3, h: (r1 + r2) / 2, k: -0.3 * Math.pow((r2 - r1) / 2, 2), r1, r2, badge: 'Roots' }
        };
      }
    },

    // L6: SOR & POR (Easy direct -> Med non-monic -> Hard alpha^2 + beta^2 / 2alpha, 2beta)
    {
      title: { bm: 'HTP & HDP (SOR & POR)', en: 'SOR & POR' },
      generate(mode, rng) {
        if (mode === 'hard') {
          const r1 = rng.int(-3, 4);
          const r2 = rng.int(-2, 5);
          const b = -(r1 + r2);
          const c = r1 * r2;
          const sum = r1 + r2;
          const prod = r1 * r2;
          if (rng.next() > 0.45) {
            const ans = sum * sum - 2 * prod;
            return {
              chapId: 'f4-c2',
              errorCode: 'J',
              inputType: 'number',
              answer: ans,
              tol: 0.05,
              prompt: {
                bm: `Jika $\\alpha, \\beta$ ialah punca bagi $${fmtQuad(1, b, c)} = 0$, cari nilai $\\alpha^2 + \\beta^2$.`,
                en: `If $\\alpha, \\beta$ are the roots of $${fmtQuad(1, b, c)} = 0$, find $\\alpha^2 + \\beta^2$.`
              },
              hint: {
                bm: 'Guna identiti $\\alpha^2 + \\beta^2 = (\\alpha + \\beta)^2 - 2\\alpha\\beta$.',
                en: 'Use the identity $\\alpha^2 + \\beta^2 = (\\alpha + \\beta)^2 - 2\\alpha\\beta$.'
              },
              explain: {
                bm: `$\\alpha + \\beta = ${sum}$, $\\alpha\\beta = ${prod}$. Maka $\\alpha^2 + \\beta^2 = (${sum})^2 - 2(${prod}) = ${ans}$.`,
                en: `$\\alpha + \\beta = ${sum}$, $\\alpha\\beta = ${prod}$. Thus $\\alpha^2 + \\beta^2 = (${sum})^2 - 2(${prod}) = ${ans}$.`
              },
              visual: { a: 0.3, h: sum / 2, k: -1.8, r1: Math.min(r1, r2), r2: Math.max(r1, r2), badge: 'α² + β²' }
            };
          }
          // Product of transformed roots 2α, 2β
          const ans = 4 * prod;
          return {
            chapId: 'f4-c2',
            errorCode: 'J',
            inputType: 'number',
            answer: ans,
            tol: 0.05,
            prompt: {
              bm: `Punca bagi $${fmtQuad(1, b, c)} = 0$ ialah $\\alpha, \\beta$. Cari **hasil darab** bagi punca baharu $2\\alpha$ dan $2\\beta$.`,
              en: `The roots of $${fmtQuad(1, b, c)} = 0$ are $\\alpha, \\beta$. Find the **product** of the new roots $2\\alpha$ and $2\\beta$.`
            },
            hint: {
              bm: '$(2\\alpha)(2\\beta) = 4\\alpha\\beta$ (bukan $2\\alpha\\beta$!).',
              en: '$(2\\alpha)(2\\beta) = 4\\alpha\\beta$ (NOT $2\\alpha\\beta$!).'
            },
            explain: {
              bm: `$\\alpha\\beta = ${prod}$, maka $(2\\alpha)(2\\beta) = 4(${prod}) = ${ans}$.`,
              en: `$\\alpha\\beta = ${prod}$, so $(2\\alpha)(2\\beta) = 4(${prod}) = ${ans}$.`
            },
            visual: { a: 0.3, h: sum / 2, k: -1.8, r1: Math.min(r1, r2), r2: Math.max(r1, r2), badge: '(2α)(2β)' }
          };
        }

        const a = mode === 'easy' ? 1 : rng.int(2, 3);
        const r1 = rng.int(-3, 4);
        const r2 = rng.int(-2, 5);
        const askSum = rng.next() > 0.5;
        const b = -a * (r1 + r2);
        const c = a * r1 * r2;
        const ans = askSum ? (r1 + r2) : (r1 * r2);
        const trap1 = askSum ? -ans : -ans;
        const trap2 = askSum ? -b : c;
        const ch = uniqueChoices(
          '$' + ans + '$',
          ['$' + trap1 + '$', '$' + trap2 + '$', '$' + (ans + 2) + '$'],
          rng, 'bm', ['$' + (ans - 2) + '$', '$' + (ans + 3) + '$']
        );
        return {
          chapId: 'f4-c2',
          errorCode: 'J',
          inputType: 'choice',
          options: ch.options,
          answer: ch.answer,
          prompt: {
            bm: `Bagi $${fmtQuad(a, b, c)} = 0$, cari ${askSum ? 'hasil tambah punca ($\\alpha + \\beta$)' : 'hasil darab punca ($\\alpha\\beta$)'}.`,
            en: `For $${fmtQuad(a, b, c)} = 0$, find the ${askSum ? 'sum of roots ($\\alpha + \\beta$)' : 'product of roots ($\\alpha\\beta$)'}.`
          },
          hint: {
            bm: askSum ? 'Guna $\\alpha + \\beta = -\\frac{b}{a}$ (jangan lupa tanda negatif dan bahagi $a$).' : 'Guna $\\alpha\\beta = \\frac{c}{a}$.',
            en: askSum ? 'Use $\\alpha + \\beta = -\\frac{b}{a}$ (watch the minus sign and divide by $a$).' : 'Use $\\alpha\\beta = \\frac{c}{a}$.'
          },
          explain: {
            bm: askSum
              ? `$\\alpha + \\beta = -\\frac{${b}}{${a}} = ${ans}$.`
              : `$\\alpha\\beta = \\frac{${c}}{${a}} = ${ans}$.`,
            en: askSum
              ? `$\\alpha + \\beta = -\\frac{${b}}{${a}} = ${ans}$.`
              : `$\\alpha\\beta = \\frac{${c}}{${a}} = ${ans}$.`
          },
          visual: { a: 0.3, h: (r1 + r2) / 2, k: -1.8, r1: Math.min(r1, r2), r2: Math.max(r1, r2), badge: askSum ? 'α+β' : 'αβ' }
        };
      }
    },

    // L7: Quadratic Inequalities (bilingual clean options! Easy <0 -> Med >0 -> Hard a<0 flipped)
    {
      title: { bm: 'Ketaksamaan Kuadratik', en: 'Quadratic Inequalities' },
      generate(mode, rng, lang) {
        const r1 = rng.int(-3, 0);
        const r2 = rng.int(1, 4);
        const isHard = mode === 'hard';
        const isLess = mode === 'easy' ? true : (mode === 'medium' ? false : rng.next() > 0.5);
        // On Hard, multiply by a = -1 so inequality flips!
        const aSign = isHard ? -1 : 1;
        // True region: for aSign*(x-r1)*(x-r2) < 0 => if aSign=1 between, if aSign=-1 outside
        const between = (aSign === 1 && isLess) || (aSign === -1 && !isLess);

        const betweenOpt = { bm: `$${r1} < x < ${r2}$`, en: `$${r1} < x < ${r2}$` };
        const outsideOpt = { bm: `$x < ${r1}$ atau $x > ${r2}$`, en: `$x < ${r1}$ or $x > ${r2}$` };
        const distr1 = { bm: `$x < ${r2}$`, en: `$x < ${r2}$` };
        const distr2 = { bm: `$${r1} < x$`, en: `$${r1} < x$` };
        const distr3 = { bm: `$x > ${r2}$`, en: `$x > ${r2}$` };

        const corr = between ? betweenOpt : outsideOpt;
        const traps = between ? [outsideOpt, distr1, distr3] : [betweenOpt, distr1, distr2];
        const ch = uniqueChoices(corr, traps, rng, lang);

        const expr = isHard
          ? `-${fmtFactor(r1)}${fmtFactor(r2)} ${isLess ? '<' : '>'} 0`
          : `${fmtFactor(r1)}${fmtFactor(r2)} ${isLess ? '<' : '>'} 0`;

        return {
          chapId: 'f4-c2',
          errorCode: 'P',
          inputType: 'choice',
          options: ch.options,
          answer: ch.answer,
          prompt: {
            bm: `Selesaikan $${expr}$.`,
            en: `Solve $${expr}$.`
          },
          hint: {
            bm: isHard
              ? 'Darab dengan $-1$ dan **terbalikkan** tanda ketaksamaan dahulu!'
              : (between ? 'Lengkung senyum $< 0$ berada **di antara** dua punca.' : 'Lengkung senyum $> 0$ berada **di luar** dua punca.'),
            en: isHard
              ? 'Multiply through by $-1$ and **flip** the inequality sign first!'
              : (between ? 'Upward parabola $< 0$ lies **between** the two roots.' : 'Upward parabola $> 0$ lies **outside** the two roots.')
          },
          explain: {
            bm: between
              ? `Rantau penyelesaian berada di antara punca: $${r1} < x < ${r2}$.`
              : `Rantau penyelesaian berada di luar punca: $x < ${r1}$ atau $x > ${r2}$.`,
            en: between
              ? `The solution region lies between the roots: $${r1} < x < ${r2}$.`
              : `The solution region lies outside the roots: $x < ${r1}$ or $x > ${r2}$.`
          },
          visual: {
            a: aSign * 0.32,
            h: (r1 + r2) / 2,
            k: -aSign * 0.32 * Math.pow((r2 - r1) / 2, 2),
            r1, r2,
            shadeMode: between ? 'between' : 'outside',
            badge: between ? 'BETWEEN' : 'OUTSIDE'
          }
        };
      }
    },

    // L8: Completing the Square (Easy monic k -> Med monic h or k -> Hard non-monic a=2,3,-1)
    {
      title: { bm: 'Penyempurnaan Kuasa Dua', en: 'Completing the Square' },
      generate(mode, rng) {
        if (mode === 'hard') {
          const a = rng.pick([2, 3, -1]);
          const hV = rng.int(-3, 3, true);
          const kV = rng.int(-5, 5, true);
          const b = -2 * a * hV;
          const c = a * hV * hV + kV;
          return {
            chapId: 'f4-c2',
            errorCode: 'K',
            inputType: 'number',
            answer: kV,
            tol: 0.05,
            prompt: {
              bm: `Ungkapkan $${fmtQuad(a, b, c)}$ dalam bentuk $a(x - h)^2 + k$. Apakah nilai $k$?`,
              en: `Express $${fmtQuad(a, b, c)}$ in the form $a(x - h)^2 + k$. What is $k$?`
            },
            hint: {
              bm: `Faktorkan $a = ${a}$ keluar dahulu, atau guna $k = c - ah^2$ dengan $h = -\\frac{b}{2a}$.`,
              en: `Factor out $a = ${a}$ first, or use $k = c - ah^2$ with $h = -\\frac{b}{2a}$.`
            },
            explain: {
              bm: `$${fmtQuad(a, b, c)} = ${fmtVertex(a, hV, kV)}$. Maka nilai $k = ${kV}$.`,
              en: `$${fmtQuad(a, b, c)} = ${fmtVertex(a, hV, kV)}$. Hence $k = ${kV}$.`
            },
            visual: { a: a > 0 ? 0.32 : -0.32, h: hV, k: Math.max(-2.5, Math.min(2.5, kV * 0.5)), badge: 'a(x-h)²+k' }
          };
        }

        const hV = rng.int(-4, 4, true);
        const kV = rng.int(-5, 3, true);
        const b = -2 * hV;
        const c = hV * hV + kV;
        const askH = mode === 'medium' && rng.next() > 0.5;
        const ans = askH ? hV : kV;
        const opts = numericChoices(ans, 2, rng);
        return {
          chapId: 'f4-c2',
          errorCode: 'K',
          inputType: 'choice',
          options: opts.options,
          answer: opts.answer,
          prompt: {
            bm: `Ungkapkan $${fmtQuad(1, b, c)}$ dalam bentuk $(x - h)^2 + k$. Apakah nilai $${askH ? 'h' : 'k'}$?`,
            en: `Express $${fmtQuad(1, b, c)}$ in the form $(x - h)^2 + k$. What is $${askH ? 'h' : 'k'}$?`
          },
          hint: {
            bm: askH ? '$h = -b/2$.' : '$k = c - (b/2)^2$.',
            en: askH ? '$h = -b/2$.' : '$k = c - (b/2)^2$.'
          },
          explain: {
            bm: `$${fmtQuad(1, b, c)} = ${fmtVertex(1, hV, kV)}$. Maka $${askH ? 'h = ' + hV : 'k = ' + kV}$.`,
            en: `$${fmtQuad(1, b, c)} = ${fmtVertex(1, hV, kV)}$. Hence $${askH ? 'h = ' + hV : 'k = ' + kV}$.`
          },
          visual: { a: 0.35, h: hV, k: Math.max(-2.5, Math.min(2.5, kV * 0.5)), badge: askH ? 'CTS → h' : 'CTS → k' }
        };
      }
    },

    // L9: Line-Curve Intersection (Easy 2nd x -> Med find y -> Hard intersection count via Delta)
    {
      title: { bm: 'Persilangan Garis-Lengkung', en: 'Line-Curve Intersection' },
      generate(mode, rng, lang) {
        if (mode === 'hard') {
          const kind = rng.pick([2, 1, 0]);
          const p = rng.int(-2, 2);
          let m, c;
          if (kind === 1) {
            const t = rng.int(-2, 2, true);
            m = 2 * t + p;
            c = -t * t;
          } else if (kind === 2) {
            m = p + rng.pick([-2, 2, 4]);
            c = rng.int(1, 4);
          } else {
            m = p;
            c = -rng.int(2, 5);
          }
          // x^2 + px = mx + c => x^2 + (p-m)x - c = 0
          const D = (p - m) * (p - m) + 4 * c;
          const corr = kind === 2
            ? { bm: '2 titik persilangan', en: '2 intersection points' }
            : (kind === 1 ? { bm: '1 titik (garis tangen)', en: '1 point (tangent line)' } : { bm: '0 titik (tidak bersilang)', en: '0 points (no intersection)' });
          const ch = uniqueChoices(corr, [
            { bm: '2 titik persilangan', en: '2 intersection points' },
            { bm: '1 titik (garis tangen)', en: '1 point (tangent line)' },
            { bm: '0 titik (tidak bersilang)', en: '0 points (no intersection)' },
            { bm: '3 titik persilangan', en: '3 intersection points' }
          ], rng, lang);
          return {
            chapId: 'f4-c3',
            errorCode: 'K',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Berapa banyak titik persilangan antara garis $y = ${fmtLinear(m, c)}$ dan lengkung $y = ${fmtQuad(1, p, 0)}$?`,
              en: `How many intersection points are there between line $y = ${fmtLinear(m, c)}$ and curve $y = ${fmtQuad(1, p, 0)}$?`
            },
            hint: {
              bm: 'Samakan kedua-dua $y$, bentuk kuadratik, dan semak tanda $\\Delta = b^2 - 4ac$.',
              en: 'Equate both $y$ expressions and check the sign of $\\Delta = b^2 - 4ac$.'
            },
            explain: {
              bm: `$${fmtQuad(1, p - m, -c)} = 0$ memberi $\\Delta = ${D}$ → **${corr.bm}**.`,
              en: `$${fmtQuad(1, p - m, -c)} = 0$ gives $\\Delta = ${D}$ → **${corr.en}**.`
            },
            visual: { a: 0.3, h: -p / 2, k: -0.3 * p * p / 4, line: { m: m * 0.3, c: c * 0.3 }, badge: 'Δ TEST' }
          };
        }

        const x1 = rng.int(-2, 0);
        const x2 = rng.int(2, 4);
        const m = x1 + x2;
        const c = -x1 * x2;
        if (mode === 'medium') {
          const y2 = x2 * x2;
          const opts = numericChoices(y2, 3, rng);
          return {
            chapId: 'f4-c3',
            errorCode: 'K',
            inputType: 'choice',
            options: opts.options,
            answer: opts.answer,
            prompt: {
              bm: `Garis $y = ${fmtLinear(m, c)}$ bersilang dengan $y = x^2$. Cari koordinat-$y$ bagi titik persilangan dengan $x > 0$.`,
              en: `The line $y = ${fmtLinear(m, c)}$ meets $y = x^2$. Find the $y$-coordinate of the intersection with $x > 0$.`
            },
            hint: {
              bm: `Cari $x$ dahulu melalui $x^2 = ${fmtLinear(m, c)}$, kemudian ganti semula ke $y = x^2$.`,
              en: `Solve $x^2 = ${fmtLinear(m, c)}$ for $x > 0$, then substitute into $y = x^2$.`
            },
            explain: {
              bm: `$${fmtFactor(x1)}${fmtFactor(x2)} = 0 \\Rightarrow x = ${x2}$. Maka $y = (${x2})^2 = ${y2}$.`,
              en: `$${fmtFactor(x1)}${fmtFactor(x2)} = 0 \\Rightarrow x = ${x2}$. Thus $y = (${x2})^2 = ${y2}$.`
            },
            visual: { a: 0.25, h: 0, k: -1, line: { m: m * 0.25, c: c * 0.25 - 1 }, badge: 'FIND y' }
          };
        }

        // Easy
        const opts = numericChoices(x2, 1, rng);
        return {
          chapId: 'f4-c3',
          errorCode: 'K',
          inputType: 'choice',
          options: opts.options,
          answer: opts.answer,
          prompt: {
            bm: `Garis $y = ${fmtLinear(m, c)}$ bersilang dengan $y = x^2$. Satu koordinat-$x$ ialah $${x1}$. Cari koordinat-$x$ satu lagi.`,
            en: `The line $y = ${fmtLinear(m, c)}$ meets $y = x^2$. One $x$-coordinate is $${x1}$. Find the other $x$-coordinate.`
          },
          hint: {
            bm: `Samakan $x^2 = ${fmtLinear(m, c)}$ dan selesaikan.`,
            en: `Equate $x^2 = ${fmtLinear(m, c)}$ and solve.`
          },
          explain: {
            bm: `$${fmtQuad(1, -m, -c)} = 0 \\Rightarrow ${fmtFactor(x1)}${fmtFactor(x2)} = 0$. Titik kedua di $x = ${x2}$.`,
            en: `$${fmtQuad(1, -m, -c)} = 0 \\Rightarrow ${fmtFactor(x1)}${fmtFactor(x2)} = 0$. Second intersection is $x = ${x2}$.`
          },
          visual: { a: 0.28, h: 0, k: -1, line: { m: m * 0.28, c: c * 0.28 - 1 }, badge: 'y=x² ∩ mx+c' }
        };
      }
    },

    // L10: Non-Linear Simultaneous (Easy S,P -> Med y=x+k, x^2+y^2=R -> Hard perimeter/area)
    {
      title: { bm: 'Serentak Tak Linear', en: 'Non-Linear Simultaneous' },
      generate(mode, rng) {
        if (mode === 'hard') {
          const wRect = rng.int(3, 6);
          const lRect = rng.int(wRect + 2, 11);
          const perim = 2 * (wRect + lRect);
          const area = wRect * lRect;
          return {
            chapId: 'f4-c3',
            errorCode: 'K',
            inputType: 'number',
            answer: lRect,
            tol: 0.05,
            prompt: {
              bm: `Sebidang tanah segi empat tepat mempunyai perimeter $${perim}\\text{ m}$ dan luas $${area}\\text{ m}^2$. Cari **panjang** (sisi terpanjang, $\\text{m}$).`,
              en: `A rectangular plot has perimeter $${perim}\\text{ m}$ and area $${area}\\text{ m}^2$. Find its **length** (longer side, $\\text{m}$).`
            },
            hint: {
              bm: `$x + y = ${perim / 2}$ dan $xy = ${area}$.`,
              en: `$x + y = ${perim / 2}$ and $xy = ${area}$.`
            },
            explain: {
              bm: `Dari $x + y = ${perim / 2}$ dan $xy = ${area}$, kedua-dua sisi ialah $${wRect}\\text{ m}$ dan $${lRect}\\text{ m}$. Panjang ialah $${lRect}\\text{ m}$.`,
              en: `From $x + y = ${perim / 2}$ and $xy = ${area}$, the sides are $${wRect}\\text{ m}$ and $${lRect}\\text{ m}$. The length is $${lRect}\\text{ m}$.`
            },
            visual: { a: 0.25, h: 0, k: -1.5, line: { m: 0.4, c: 0.5 }, badge: 'AREA = ' + area }
          };
        }

        if (mode === 'medium') {
          const x = rng.int(1, 4);
          const k = rng.int(1, 3);
          const y = x + k;
          const R = x * x + y * y;
          const opts = numericChoices(y, 1, rng);
          return {
            chapId: 'f4-c3',
            errorCode: 'K',
            inputType: 'choice',
            options: opts.options,
            answer: opts.answer,
            prompt: {
              bm: `Selesaikan $y = ${fmtLinear(1, k)}$ dan $x^2 + y^2 = ${R}$ bagi $x > 0, y > 0$. Cari nilai $y$.`,
              en: `Solve $y = ${fmtLinear(1, k)}$ and $x^2 + y^2 = ${R}$ for $x > 0, y > 0$. Find $y$.`
            },
            hint: {
              bm: `Ganti $y = ${fmtLinear(1, k)}$ ke dalam $x^2 + y^2 = ${R}$ dan kembangkan.`,
              en: `Substitute $y = ${fmtLinear(1, k)}$ into $x^2 + y^2 = ${R}$ and expand.`
            },
            explain: {
              bm: `$x^2 + (x + ${k})^2 = ${R}$ memberi penyelesaian positif $x = ${x}$, maka $y = ${x} + ${k} = ${y}$.`,
              en: `$x^2 + (x + ${k})^2 = ${R}$ gives positive solution $x = ${x}$, so $y = ${x} + ${k} = ${y}$.`
            },
            visual: { a: 0.25, h: 0, k: -1.5, line: { m: 0.5, c: k * 0.35 }, badge: 'x²+y² = ' + R }
          };
        }

        // Easy
        const x = rng.int(1, 5);
        const y = rng.int(x + 1, 7);
        const S = x + y;
        const P = x * y;
        const opts = numericChoices(y, 1, rng);
        return {
          chapId: 'f4-c3',
          errorCode: 'K',
          inputType: 'choice',
          options: opts.options,
          answer: opts.answer,
          prompt: {
            bm: `Selesaikan $x + y = ${S}$ dan $xy = ${P}$ dengan $y > x$. Apakah nilai $y$?`,
            en: `Solve $x + y = ${S}$ and $xy = ${P}$ with $y > x$. What is $y$?`
          },
          hint: {
            bm: `Ganti $x = ${S} - y$ ke dalam $xy = ${P}$.`,
            en: `Substitute $x = ${S} - y$ into $xy = ${P}$.`
          },
          explain: {
            bm: `Pasangan nombor ialah $${x}$ dan $${y}$. Oleh sebab $y > x$, maka $y = ${y}$.`,
            en: `The number pair is $${x}$ and $${y}$. Since $y > x$, we get $y = ${y}$.`
          },
          visual: { a: 0.28, h: S / 2 - 3, k: -1.8, line: { m: 0, c: 0 }, badge: 'xy = ' + P }
        };
      }
    },

    // L11: BOSS — Tangent Titan Delta = 0 (3 rotating SPM templates)
    {
      title: { bm: 'BOS: Titan Tangen Δ=0', en: 'BOSS: Tangent Titan Δ=0' },
      generate(mode, rng, lang, roundIndex) {
        const tpl = (Math.abs(roundIndex || 0)) % 3;
        if (tpl === 0) {
          const kRoot = rng.int(1, 4);
          const b = 2 * kRoot;
          const cVal = kRoot * kRoot;
          const opts = numericChoices(cVal, 2, rng);
          return {
            chapId: 'f4-c3',
            errorCode: 'K',
            inputType: mode === 'easy' ? 'choice' : 'number',
            options: mode === 'easy' ? opts.options : undefined,
            answer: mode === 'easy' ? opts.answer : cVal,
            tol: 0.05,
            prompt: {
              bm: `BOS: Garis $y = ${b}x - k$ ialah **tangen** kepada $y = x^2$. Cari nilai pemalar $k$ (guna $\\Delta = 0$).`,
              en: `BOSS: Line $y = ${b}x - k$ is **tangent** to $y = x^2$. Find constant $k$ (use $\\Delta = 0$).`
            },
            hint: {
              bm: `Samakan $x^2 - ${b}x + k = 0$, kemudian tetapkan $(-${b})^2 - 4(1)(k) = 0$.`,
              en: `Set $x^2 - ${b}x + k = 0$, then enforce $(-${b})^2 - 4(1)(k) = 0$.`
            },
            explain: {
              bm: `Tangen $\\implies \\Delta = 0$: $${b * b} - 4k = 0 \\Rightarrow k = ${cVal}$.`,
              en: `Tangency $\\implies \\Delta = 0$: $${b * b} - 4k = 0 \\Rightarrow k = ${cVal}$.`
            },
            visual: { isBoss: true, a: 0.3, h: 0, k: -1, line: { m: b * 0.3, c: -cVal * 0.3 - 1 }, touchX: kRoot, badge: 'BOSS: Δ = 0' }
          };
        }

        if (tpl === 1) {
          // y = mx + c tangent to y = ax^2 + d => solve for c (c = d - a*t^2)
          const a = rng.pick([1, 2]);
          const t = rng.int(1, 3);
          const d = rng.int(1, 4);
          const m = 2 * a * t;
          const cAns = d - a * t * t;
          const opts = numericChoices(cAns, 2, rng);
          return {
            chapId: 'f4-c3',
            errorCode: 'K',
            inputType: mode === 'easy' ? 'choice' : 'number',
            options: mode === 'easy' ? opts.options : undefined,
            answer: mode === 'easy' ? opts.answer : cAns,
            tol: 0.05,
            prompt: {
              bm: `BOS: Garis $y = ${m}x + c$ ialah tangen kepada $y = ${fmtQuad(a, 0, d)}$. Cari nilai $c$.`,
              en: `BOSS: Line $y = ${m}x + c$ is tangent to $y = ${fmtQuad(a, 0, d)}$. Find constant $c$.`
            },
            hint: {
              bm: `Samakan $${fmtQuad(a, -m, d)} - c = 0$, kemudian guna $\\Delta = (-${m})^2 - 4(${a})(${d} - c) = 0$.`,
              en: `Set $${fmtQuad(a, -m, d)} - c = 0$, then solve $\\Delta = (-${m})^2 - 4(${a})(${d} - c) = 0$.`
            },
            explain: {
              bm: `$${m * m} - ${4 * a}(${d} - c) = 0 \\Rightarrow ${d} - c = ${a * t * t} \\Rightarrow c = ${cAns}$.`,
              en: `$${m * m} - ${4 * a}(${d} - c) = 0 \\Rightarrow ${d} - c = ${a * t * t} \\Rightarrow c = ${cAns}$.`
            },
            visual: { isBoss: true, a: a * 0.25, h: 0, k: d * 0.25 - 1.2, line: { m: m * 0.25, c: cAns * 0.25 - 1.2 }, touchX: t, badge: 'BOSS: TANGENT c' }
          };
        }

        // Template 2: Find x-coordinate of point of tangency
        const k = rng.int(1, 4) * (rng.next() > 0.35 ? 1 : -1);
        const m = 2 * k;
        const cLine = -k * k;
        const opts = numericChoices(k, 1, rng);
        return {
          chapId: 'f4-c3',
          errorCode: 'K',
          inputType: mode === 'easy' ? 'choice' : 'number',
          options: mode === 'easy' ? opts.options : undefined,
          answer: mode === 'easy' ? opts.answer : k,
          tol: 0.05,
          prompt: {
            bm: `BOS: Garis $y = ${fmtLinear(m, cLine)}$ menyentuh $y = x^2$ pada satu titik tangen. Cari koordinat-$x$ titik sentuhan itu.`,
            en: `BOSS: Line $y = ${fmtLinear(m, cLine)}$ touches $y = x^2$ at one tangent point. Find its $x$-coordinate.`
          },
          hint: {
            bm: `Samakan $x^2 - ${m >= 0 ? m + 'x' : '(' + m + ')x'} ${fmtAddC(-cLine)} = 0$ dan faktorkan sebagai $(x - k)^2 = 0$.`,
            en: `Equate $x^2 = ${fmtLinear(m, cLine)}$ and factorize as a perfect square.`
          },
          explain: {
            bm: `$${fmtQuad(1, -m, -cLine)} = 0 \\Rightarrow ${fmtFactor(k)}^2 = 0 \\Rightarrow x = ${k}$.`,
            en: `$${fmtQuad(1, -m, -cLine)} = 0 \\Rightarrow ${fmtFactor(k)}^2 = 0 \\Rightarrow x = ${k}$.`
          },
          visual: { isBoss: true, a: 0.28, h: 0, k: -1, line: { m: m * 0.28, c: cLine * 0.28 - 1 }, touchX: k, badge: 'BOSS: TOUCH x' }
        };
      }
    }
  ];

  G.register({
    id: 'parabola-archer',
    form: 4,
    chapIds: ['f4-c2', 'f4-c3'],
    icon: '🏹',
    color: '#0f766e',
    accent: '#2dd4bf',
    theme: 'archery',
    svgIcon: '<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M8 38C14 14 34 14 40 38" stroke="#2dd4bf" stroke-width="3" stroke-linecap="round"/><path d="M12 34L36 12" stroke="#fbbf24" stroke-width="2.4" stroke-linecap="round"/><path d="M31 11h6v6" stroke="#fbbf24" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="24" cy="18" r="4" fill="#0f172a" stroke="#38bdf8" stroke-width="2"/><circle cx="24" cy="18" r="1.5" fill="#fbbf24"/><circle cx="11" cy="36" r="2.5" fill="#34d399"/><circle cx="37" cy="36" r="2.5" fill="#34d399"/></svg>',
    zones: [
      { bm: 'Zon 1: Lengkok Bucu', en: 'Zone 1: Vertex Arc' },
      { bm: 'Zon 2: Medan Punca', en: 'Zone 2: Root Field' },
      { bm: 'Zon 3: Persilangan Laser', en: 'Zone 3: Laser Intercept' },
      { bm: 'Zon 4: Titan Tangen', en: 'Zone 4: Tangent Titan' }
    ],
    bossName: { bm: 'TITAN TANGEN Δ=0', en: 'TANGENT TITAN Δ=0' },
    bossTaunt: { bm: 'Satu sentuhan sahaja. Tersasar sedikit, panahmu memantul!', en: 'Only one exact touch. Miss by a hair and your arrow ricochets!' },
    title: { bm: 'Pemanah Parabola', en: 'Parabola & Roots Archer' },
    subtitle: { bm: 'Bucu, pembezalayan, ketaksamaan & tangen.', en: 'Vertex, discriminant, inequalities & tangents.' },
    layoutTargets: paraLayoutTargets,
    launchOrigin: paraLaunchOrigin,
    pointerToSlider: paraPointerToSlider,
    levels: parabolaLevels,
    drawScene: drawParabola
  });

  // =========================================================================
  // GAME 3: log-alchemy (Form 4, f4-c4, f4-c5, f4-c10) — Arcane Neon Lab
  // =========================================================================
  function alcLayoutTargets(w, h) {
    return makeFlankTargets(w, h, 'crystal', 0.36, 0.74);
  }

  function alcLaunchOrigin(w, h) {
    return { x: w * 0.5, y: h * 0.57 };
  }

  function alcPointerToSlider(px, py, w, h, slider, visual) {
    const v = visual || {};
    const sl = slider || { min: 0, max: 30, step: 1 };
    if (v.sliderAxis === 'y') {
      const topY = 66;
      const baseY = h - 46;
      const frac = Math.max(0, Math.min(1, (baseY - py) / Math.max(1, baseY - topY)));
      return snapToSlider(sl.min + frac * (sl.max - sl.min), sl);
    }
    const frac = Math.max(0, Math.min(1, (px - w * 0.18) / Math.max(1, w * 0.64)));
    return snapToSlider(sl.min + frac * (sl.max - sl.min), sl);
  }

  function drawLogAlchemy(ctx, w, h, s, lang, isDark) {
    const v = s.visual || {};
    const t = s.t ?? s.time ?? 0;
    const ap = s.actionPhase || 0;
    const fever = Boolean(s.fever);
    const frozen = Boolean(s.frozen || (s.freezeTimer && s.freezeTimer > 0));
    const accent = fever ? '#fbbf24' : (frozen ? '#67e8f9' : '#a78bfa');
    const isChoice = s.round && s.round.inputType === 'choice';
    const isBoss = s.level === 11 || Boolean(v.isBoss);
    const motionT = frozen ? t * 0.25 : t;

    safeWorldBg(ctx, w, h, motionT, 'alchemy', getWorldOpts(s, accent));

    if (isChoice) {
      drawConnectorRails(ctx, w, h, alcLaunchOrigin(w, h), alcLayoutTargets(w, h), accent, motionT);
    }

    const padX = isChoice ? w * 0.23 : Math.max(26, w * 0.09);
    const plotL = padX;
    const plotR = w - padX;
    const plotW = Math.max(120, plotR - plotL);
    const cx = w * 0.5;

    // 1) Boss: Grand Index Monolith (L11)
    if (isBoss) {
      const hpFrac = getBossHpFrac(s);
      const bossY = h * 0.36;
      const bossR = Math.max(24, Math.min(40, h * 0.12));
      const phase = s.bossPhase || (hpFrac < 0.4 ? 2 : 1);
      safeTelegraphZone(ctx, plotL, bossY - bossR, plotW, bossR * 2, s.bossCharge || 0, '#ff4a2e');

      // Rotating arcane sigil behind monolith
      ctx.save();
      ctx.translate(cx, bossY);
      ctx.rotate(motionT * 0.55);
      ctx.strokeStyle = accent + '55';
      ctx.setLineDash([7, 5]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, bossR * 1.6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      safeBossEntity(ctx, cx, bossY, bossR, {
        hpFrac,
        phase,
        hitFlash: s.bossHitFlash || 0,
        chargeFrac: s.bossCharge || 0,
        t: motionT,
        accent: phase === 2 ? '#fb7185' : '#a78bfa',
        style: 'monolith'
      });

      // Mini tower comparison bar trio below boss
      const bars = v.bars || [100, 120, 110];
      const labels = v.labels || ['I₁', 'I₂', 'Ī'];
      const maxV = Math.max(1, ...bars.map((x) => Math.abs(x)));
      const baseY = h - 34;
      const bw = Math.min(54, plotW / Math.max(3, bars.length) - 18);
      const gap = 16;
      const sx = cx - (bw * bars.length + gap * (bars.length - 1)) / 2;
      bars.forEach((val, i) => {
        const bh = Math.max(18, (Math.abs(val) / maxV) * Math.min(72, h * 0.22));
        const x = sx + i * (bw + gap);
        const y = baseY - bh;
        const col = i === bars.length - 1 ? '#fbbf24' : (i === 0 ? '#60a5fa' : '#2dd4bf');
        D.roundRect(ctx, x, y, bw, bh, 7);
        ctx.fillStyle = col + 'cc';
        ctx.fill();
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = '#f8fafc';
        ctx.font = '800 10px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(labels[i] || '', x + bw / 2, baseY + 13);
      });
      safeHudTag(ctx, stripTex(v.badge || 'BOSS: INDEX SOVEREIGN'), cx - 76, 54, phase === 2 ? '#fb7185' : '#fbbf24');
      return;
    }

    // 2) Glowing AP / GP Energy Towers + Dynamic Curve Beam (L8, L9, L10)
    if (v.kind === 'bars') {
      const vals = v.bars || [2, 5, 8, 11];
      const labels = v.labels || vals.map((_, i) => 'T' + (i + 1));
      const maxAbs = v.sliderAxis === 'y' && s.round?.slider
        ? Math.max(s.round.slider.max, ...vals.map((x) => Math.abs(x)))
        : Math.max(1, ...vals.map((x) => Math.abs(x)));
      const hasNeg = vals.some((x) => x < 0);
      const topY = 76;
      const baseY = hasNeg ? h * 0.62 : h - 42;
      const usableH = hasNeg ? Math.min(h * 0.28, baseY - topY - 10) : Math.max(60, baseY - topY - 14);
      const gap = Math.min(18, Math.max(8, plotW * 0.04));
      const bw = Math.min(54, (plotW - gap * (vals.length - 1) - 18) / vals.length);
      const sx = cx - (bw * vals.length + gap * (vals.length - 1)) / 2;

      ctx.save();
      safeNeonLine(ctx, (cc) => { cc.moveTo(plotL + 4, baseY); cc.lineTo(plotR - 4, baseY); }, '#38bdf8', 1.8, 0.2);

      // Exponential / sequence curve beam connecting tower peaks
      const tops = [];
      vals.forEach((val, i) => {
        const magH = Math.max(10, (Math.abs(val) / maxAbs) * usableH);
        const pulse = 1 + Math.sin(motionT * 3 + i * 0.7) * 0.025;
        const hBar = magH * pulse;
        const x = sx + i * (bw + gap);
        const y = val >= 0 ? baseY - hBar : baseY;
        tops.push([x + bw / 2, val >= 0 ? y : baseY + hBar]);
        const c1 = i === vals.length - 1 ? '#fbbf24' : (i % 2 === 0 ? '#60a5fa' : '#2dd4bf');
        const bg = ctx.createLinearGradient(x, y, x, y + hBar);
        bg.addColorStop(0, c1);
        bg.addColorStop(1, c1 + '2a');
        D.roundRect(ctx, x, y, bw, hBar, 8);
        ctx.fillStyle = bg;
        ctx.fill();
        ctx.strokeStyle = c1;
        ctx.lineWidth = 1.8;
        ctx.stroke();

        ctx.fillStyle = '#f8fafc';
        ctx.font = '800 11px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.textAlign = 'center';
        const valY = val >= 0 ? y - 9 : y + hBar + 13;
        ctx.fillText(String(roundVal(val, 2)), x + bw / 2, valY);
        ctx.fillStyle = '#94a3b8';
        ctx.font = '700 10px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.fillText(labels[i] || ('T' + (i + 1)), x + bw / 2, hasNeg ? h - 22 : baseY + 15);
      });

      // Connecting harmonic curve beam
      safeNeonLine(ctx, (cc) => {
        tops.forEach((pt, idx) => (idx === 0 ? cc.moveTo(pt[0], pt[1]) : cc.lineTo(pt[0], pt[1])));
      }, '#fbbf24', 2, 0.25);

      // Live golden asymptote line on S∞ slider rounds!
      if (s.round && s.round.inputType === 'slider' && v.sliderAxis === 'y') {
        const sl = s.round.slider || { min: 0, max: 30 };
        const sv = Number.isFinite(s.sliderValue) ? s.sliderValue : sl.min;
        const frac = Math.max(0, Math.min(1, (sv - sl.min) / Math.max(1, sl.max - sl.min)));
        const ly = baseY - frac * usableH;
        ctx.setLineDash([7, 5]);
        safeNeonLine(ctx, (cc) => { cc.moveTo(plotL, ly); cc.lineTo(plotR, ly); }, '#fbbf24', 2.5, 0.3);
        ctx.setLineDash([]);
        safeHudTag(ctx, 'S∞ = ' + roundVal(sv, 1), plotR - 92, Math.max(58, ly - 28), '#fbbf24');
      }

      ctx.restore();
      safeHudTag(ctx, stripTex(v.badge || 'AP / GP ENERGY'), plotL + 6, 54, accent);
      return;
    }

    // 3) Default: Bubbling Holographic Alchemical Crucible + Swirling Rune Circles (L1–L7)
    const cy = h * 0.56;
    const spanX = Math.min(plotW * 0.33, 128);
    const leftX = cx - spanX;
    const rightX = cx + spanX;
    const crR = Math.max(30, Math.min(44, Math.min(plotW * 0.16, h * 0.15)));

    // Dual concentric swirling rune circles behind crucible
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(motionT * (fever ? 1.5 : 0.6));
    ctx.strokeStyle = 'rgba(167,139,250,0.34)';
    ctx.setLineDash([8, 6]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, crR * 1.48, 0, Math.PI * 2);
    ctx.stroke();
    ctx.rotate(-motionT * 2.1);
    ctx.strokeStyle = 'rgba(251,191,36,0.28)';
    ctx.setLineDash([4, 7]);
    ctx.beginPath();
    ctx.arc(0, 0, crR * 1.18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Energy beams from reactants converging into the crucible
    const bob1 = Math.sin(motionT * 2.7) * 4;
    const bob2 = Math.sin(motionT * 2.7 + 1.4) * 4;
    safeEnergyBeam(ctx, leftX + 22, cy + bob1 - 14, cx - crR * 0.45, cy - 8, '#60a5fa', motionT, 0.95);
    safeEnergyBeam(ctx, rightX - 22, cy + bob2 - 14, cx + crR * 0.45, cy - 8, '#2dd4bf', motionT + 0.35, s.answered ? Math.max(0.45, ap) : 0.95);

    // Crucible cauldron body
    safeRadialGlow(ctx, cx, cy, crR * 0.2, crR * 1.5, accent + '55', 'rgba(0,0,0,0)');
    ctx.save();
    const bowlCol = s.answered && s.correct === false ? '#ef4444' : (fever ? '#f59e0b' : '#8b5cf6');
    ctx.fillStyle = 'rgba(15,23,42,0.92)';
    ctx.strokeStyle = bowlCol;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(cx, cy + 6, crR * 0.92, 0.15, Math.PI - 0.15);
    ctx.lineTo(cx - crR * 0.72, cy - crR * 0.28);
    ctx.lineTo(cx + crR * 0.72, cy - crR * 0.28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing elixir meniscus
    ctx.fillStyle = bowlCol + '88';
    ctx.beginPath();
    ctx.ellipse(cx, cy - crR * 0.22, crR * 0.68, crR * 0.19, 0, 0, Math.PI * 2);
    ctx.fill();

    // Bubbling essence particles rising from crucible
    for (let bi = 0; bi < 5; bi++) {
      const p = (motionT * (0.6 + bi * 0.11) + bi * 0.23) % 1;
      const bx = cx + Math.sin(motionT * 3 + bi * 1.9) * crR * 0.42;
      const by = cy - crR * 0.22 - p * crR * 1.15;
      const br = 2.5 + (1 - p) * 3.5;
      ctx.globalAlpha = 1 - p * 0.85;
      ctx.fillStyle = bi % 2 === 0 ? '#fde68a' : '#a78bfa';
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Output formula etched on crucible
    ctx.fillStyle = '#fef3c7';
    ctx.font = '800 13px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(stripTex(v.out || '?'), cx, cy + 16);
    ctx.restore();

    // Left & right reagent rune orbs
    const orbR = Math.max(22, Math.min(31, plotW * 0.1));
    safeGlowOrb(ctx, leftX, cy + bob1 - 12, orbR, '#3b82f6', stripTex(v.left || 'aᵐ'));
    safeGlowOrb(ctx, rightX, cy + bob2 - 12, orbR, '#14b8a6', stripTex(v.right || 'aⁿ'));

    // Operator glyph floating above crucible mouth
    ctx.save();
    ctx.fillStyle = '#fde68a';
    ctx.font = '800 20px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(stripTex(v.op || '×'), cx, cy - crR * 0.85);
    ctx.restore();

    safeHudTag(ctx, stripTex(v.badge || 'ALCHEMY CORE'), plotL + 6, 54, accent);
  }

  const logLevels = [
    // L1: Index Laws (Easy a^m * a^n -> Med (a^m)^n / a^p -> Hard multi-var numeric eval)
    {
      title: { bm: 'Hukum Indeks', en: 'Index Laws' },
      generate(mode, rng) {
        if (mode === 'hard') {
          const x = 2;
          const y = 3;
          const a = rng.int(3, 5);
          const b = rng.int(2, 4);
          const c = rng.int(1, a - 1);
          const d = rng.int(1, b - 1);
          const ans = Math.pow(x, a - c) * Math.pow(y, b - d);
          return {
            chapId: 'f4-c4',
            errorCode: 'P',
            inputType: 'number',
            answer: ans,
            tol: 0.05,
            prompt: {
              bm: `Nilaikan $\\frac{x^{${a}} y^{${b}}}{x^{${c}} y^{${d}}}$ apabila $x = ${x}$ dan $y = ${y}$.`,
              en: `Evaluate $\\frac{x^{${a}} y^{${b}}}{x^{${c}} y^{${d}}}$ when $x = ${x}$ and $y = ${y}$.`
            },
            hint: {
              bm: 'Ringkaskan kuasa dahulu: $x^{a-c} y^{b-d}$, kemudian gantikan nilai $x, y$.',
              en: 'Simplify exponents first: $x^{a-c} y^{b-d}$, then substitute $x$ and $y$.'
            },
            explain: {
              bm: `$x^{${a - c}} y^{${b - d}} = ${x}^{${a - c}} \\times ${y}^{${b - d}} = ${Math.pow(x, a - c)} \\times ${Math.pow(y, b - d)} = ${ans}$.`,
              en: `$x^{${a - c}} y^{${b - d}} = ${x}^{${a - c}} \\times ${y}^{${b - d}} = ${Math.pow(x, a - c)} \\times ${Math.pow(y, b - d)} = ${ans}$.`
            },
            visual: { left: 'x^' + a + 'y^' + b, right: 'x^' + c + 'y^' + d, op: '÷', out: '?', badge: 'MULTI-VAR EVAL' }
          };
        }

        if (mode === 'medium') {
          const m = rng.int(2, 4);
          const n = rng.int(2, 3);
          const p = rng.int(1, m * n - 1);
          const ans = m * n - p;
          const ch = uniqueChoices(
            `$a^{${ans}}$`,
            [`$a^{${m + n - p}}$`, `$a^{${m * n + p}}$`, `$a^{${ans + 1}}$`],
            rng, 'bm', [`$a^{${ans + 2}}$`, `$a^{${Math.max(1, ans - 1)}}$`]
          );
          return {
            chapId: 'f4-c4',
            errorCode: 'P',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Ringkaskan $(a^{${m}})^{${n}} \\div a^{${p}}$.`,
              en: `Simplify $(a^{${m}})^{${n}} \\div a^{${p}}$.`
            },
            hint: {
              bm: 'Kuasa kepada kuasa → **darab** ($a^{mn}$), kemudian bahagi → **tolak** $p$.',
              en: 'Power of a power → **multiply** ($a^{mn}$), then divide → **subtract** $p$.'
            },
            explain: {
              bm: `$(a^{${m}})^{${n}} \\div a^{${p}} = a^{${m * n}} \\div a^{${p}} = a^{${ans}}$.`,
              en: `$(a^{${m}})^{${n}} \\div a^{${p}} = a^{${m * n}} \\div a^{${p}} = a^{${ans}}$.`
            },
            visual: { left: '(a^' + m + ')^' + n, right: 'a^' + p, op: '÷', out: 'a^?', badge: 'POWER LAW' }
          };
        }

        // Easy
        const m = rng.int(2, 6);
        const n = rng.int(1, 5);
        const mult = rng.next() > 0.35;
        const ans = mult ? m + n : m - n;
        const trap = mult ? m * n : m + n;
        const ch = uniqueChoices(
          `$a^{${ans}}$`,
          [`$a^{${trap}}$`, `$a^{${ans + 1}}$`, `$a^{${ans - 1}}$`],
          rng, 'bm', [`$a^{${ans + 2}}$`, `$a^{${ans + 3}}$`]
        );
        return {
          chapId: 'f4-c4',
          errorCode: 'P',
          inputType: 'choice',
          options: ch.options,
          answer: ch.answer,
          prompt: {
            bm: `Ringkaskan $a^{${m}} ${mult ? '\\times' : '\\div'} a^{${n}}$.`,
            en: `Simplify $a^{${m}} ${mult ? '\\times' : '\\div'} a^{${n}}$.`
          },
          hint: {
            bm: mult ? 'Asas sama didarab → **tambah** kuasa.' : 'Asas sama dibahagi → **tolak** kuasa.',
            en: mult ? 'Same base multiplied → **add** exponents.' : 'Same base divided → **subtract** exponents.'
          },
          explain: {
            bm: mult ? `$a^{${m}} \\times a^{${n}} = a^{${ans}}$.` : `$a^{${m}} \\div a^{${n}} = a^{${ans}}$.`,
            en: mult ? `$a^{${m}} \\times a^{${n}} = a^{${ans}}$.` : `$a^{${m}} \\div a^{${n}} = a^{${ans}}$.`
          },
          visual: { left: 'a^' + m, right: 'a^' + n, op: mult ? '×' : '÷', out: 'a^?', badge: 'INDEX LAW' }
        };
      }
    },

    // L2: Neg & Frac Indices (varied bases: 4,8,9,16,25,27,32,64)
    {
      title: { bm: 'Indeks Negatif & Pecahan', en: 'Neg & Frac Indices' },
      generate(mode, rng) {
        if (mode === 'hard') {
          const item = rng.pick([
            { base: 8, exp: '-\\frac{2}{3}', root: 2, pow: 2, den: 4 },
            { base: 27, exp: '-\\frac{2}{3}', root: 3, pow: 2, den: 9 },
            { base: 64, exp: '-\\frac{2}{3}', root: 4, pow: 2, den: 16 },
            { base: 4, exp: '-\\frac{3}{2}', root: 2, pow: 3, den: 8 },
            { base: 9, exp: '-\\frac{3}{2}', root: 3, pow: 3, den: 27 },
            { base: 16, exp: '-\\frac{3}{2}', root: 4, pow: 3, den: 64 },
            { base: 32, exp: '-\\frac{2}{5}', root: 2, pow: 2, den: 4 },
            { base: 32, exp: '-\\frac{3}{5}', root: 2, pow: 3, den: 8 }
          ]);
          const corr = '$\\frac{1}{' + item.den + '}$';
          const traps = ['$-' + item.den + '$', '$' + item.den + '$', '$\\frac{1}{' + item.root + '}$', '$-\\frac{1}{' + item.den + '}$'];
          const ch = uniqueChoices(corr, traps, rng, 'bm');
          return {
            chapId: 'f4-c4',
            errorCode: 'P',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Nilaikan $${item.base}^{${item.exp}}$ tanpa kalkulator.`,
              en: `Evaluate $${item.base}^{${item.exp}}$ without a calculator.`
            },
            hint: {
              bm: 'Tanda negatif menyongsangkan pecahan ($\\frac{1}{a^{m/n}}$); ambil punca dahulu sebelum kuasa.',
              en: 'A negative index takes the reciprocal ($1/a^{m/n}$); take the root first, then raise to the power.'
            },
            explain: {
              bm: `Punca asas ialah $${item.root}$, dikuasakan menjadi $${item.den}$. Dengan tanda negatif, hasilnya $\\frac{1}{${item.den}}$.`,
              en: `The base root is $${item.root}$, raised to give $${item.den}$. With the negative exponent, we get $\\frac{1}{${item.den}}$.`
            },
            visual: { left: String(item.base), right: stripTex(item.exp), op: '^', out: '?', badge: 'a⁻ᵐ/ⁿ' }
          };
        }

        if (mode === 'medium') {
          const item = rng.pick([
            { base: 4, exp: '\\frac{3}{2}', root: 2, ans: 8 },
            { base: 9, exp: '\\frac{3}{2}', root: 3, ans: 27 },
            { base: 16, exp: '\\frac{3}{2}', root: 4, ans: 64 },
            { base: 8, exp: '\\frac{2}{3}', root: 2, ans: 4 },
            { base: 27, exp: '\\frac{2}{3}', root: 3, ans: 9 },
            { base: 64, exp: '\\frac{2}{3}', root: 4, ans: 16 },
            { base: 32, exp: '\\frac{2}{5}', root: 2, ans: 4 },
            { base: 32, exp: '\\frac{3}{5}', root: 2, ans: 8 },
            { base: 25, exp: '\\frac{3}{2}', root: 5, ans: 125 }
          ]);
          const ch = uniqueChoices(
            '$' + item.ans + '$',
            ['$' + item.root + '$', '$' + (item.ans * 2) + '$', '$\\frac{1}{' + item.ans + '}$', '$' + (item.root * 3) + '$'],
            rng, 'bm'
          );
          return {
            chapId: 'f4-c4',
            errorCode: 'P',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Nilaikan $${item.base}^{${item.exp}}$ tanpa kalkulator.`,
              en: `Evaluate $${item.base}^{${item.exp}}$ without a calculator.`
            },
            hint: {
              bm: 'Penyebut pecahan ialah punca (contoh: $1/3$ = punca kuasa tiga), pengangka ialah kuasa.',
              en: 'The denominator is the root and the numerator is the power.'
            },
            explain: {
              bm: `Ambil punca dahulu: $${item.root}$. Kemudian kuasakan untuk memperoleh $${item.ans}$.`,
              en: `Take the root first to get $${item.root}$, then raise to the power to get $${item.ans}$.`
            },
            visual: { left: String(item.base), right: stripTex(item.exp), op: '^', out: '?', badge: 'aᵐ/ⁿ' }
          };
        }

        // Easy: negative unit fraction exponent across squares & cubes
        const item = rng.pick([
          { base: 4, exp: '-\\frac{1}{2}', root: 2 },
          { base: 9, exp: '-\\frac{1}{2}', root: 3 },
          { base: 16, exp: '-\\frac{1}{2}', root: 4 },
          { base: 25, exp: '-\\frac{1}{2}', root: 5 },
          { base: 64, exp: '-\\frac{1}{2}', root: 8 },
          { base: 8, exp: '-\\frac{1}{3}', root: 2 },
          { base: 27, exp: '-\\frac{1}{3}', root: 3 },
          { base: 64, exp: '-\\frac{1}{3}', root: 4 }
        ]);
        const ch = uniqueChoices(
          '$\\frac{1}{' + item.root + '}$',
          ['$-' + item.root + '$', '$' + item.root + '$', '$\\frac{1}{' + item.base + '}$'],
          rng, 'bm'
        );
        return {
          chapId: 'f4-c4',
          errorCode: 'P',
          inputType: 'choice',
          options: ch.options,
          answer: ch.answer,
          prompt: {
            bm: `Nilaikan $${item.base}^{${item.exp}}$ tanpa kalkulator.`,
            en: `Evaluate $${item.base}^{${item.exp}}$ without a calculator.`
          },
          hint: {
            bm: 'Indeks negatif bermaksud salingan ($\\frac{1}{a^{n}}$), bukan nombor negatif!',
            en: 'A negative index means reciprocal ($1/a^n$), NOT a negative number!'
          },
          explain: {
            bm: `$${item.base}^{${item.exp}} = \\frac{1}{${item.root}}$.`,
            en: `$${item.base}^{${item.exp}} = \\frac{1}{${item.root}}$.`
          },
          visual: { left: String(item.base), right: stripTex(item.exp), op: '^', out: '?', badge: 'a⁻ⁿ = 1/aⁿ' }
        };
      }
    },

    // L3: Exponential Equations (Easy 2^x=16 -> Med 4^(x+1)=8^x -> Hard 2^(x+1)+2^x=k)
    {
      title: { bm: 'Persamaan Eksponen', en: 'Exponential Equations' },
      generate(mode, rng) {
        if (mode === 'hard') {
          const item = rng.pick([
            { b: 2, p: 1, sign: '+', mult: 3 },
            { b: 2, p: 2, sign: '+', mult: 5 },
            { b: 2, p: 2, sign: '-', mult: 3 },
            { b: 3, p: 1, sign: '+', mult: 4 },
            { b: 3, p: 1, sign: '-', mult: 2 }
          ]);
          const x = rng.int(1, 4);
          const rhs = item.mult * Math.pow(item.b, x);
          return {
            chapId: 'f4-c4',
            errorCode: 'K',
            inputType: 'number',
            answer: x,
            tol: 0.05,
            prompt: {
              bm: `Selesaikan $${item.b}^{x+${item.p}} ${item.sign} ${item.b}^{x} = ${rhs}$.`,
              en: `Solve $${item.b}^{x+${item.p}} ${item.sign} ${item.b}^{x} = ${rhs}$.`
            },
            hint: {
              bm: `Faktorkan $${item.b}^x$ keluar: $${item.b}^x(${Math.pow(item.b, item.p)} ${item.sign} 1) = ${rhs}$.`,
              en: `Factor out $${item.b}^x$: $${item.b}^x(${Math.pow(item.b, item.p)} ${item.sign} 1) = ${rhs}$.`
            },
            explain: {
              bm: `$${item.mult} \\cdot ${item.b}^x = ${rhs} \\Rightarrow ${item.b}^x = ${Math.pow(item.b, x)} \\Rightarrow x = ${x}$.`,
              en: `$${item.mult} \\cdot ${item.b}^x = ${rhs} \\Rightarrow ${item.b}^x = ${Math.pow(item.b, x)} \\Rightarrow x = ${x}$.`
            },
            visual: { left: item.b + '^(x+' + item.p + ')', right: String(rhs), op: '=', out: 'x=?', badge: 'FACTOR BASE' }
          };
        }

        if (mode === 'medium') {
          const pair = rng.pick([
            { bL: 4, pL: 2, bR: 8, pR: 3, base: 2 },
            { bL: 9, pL: 2, bR: 27, pR: 3, base: 3 },
            { bL: 4, pL: 2, bR: 32, pR: 5, base: 2 },
            { bL: 8, pL: 3, bR: 16, pR: 4, base: 2 }
          ]);
          const diff = pair.pR - pair.pL; // always 1 or 3
          const x = rng.int(1, 3) * (pair.bL === 4 && pair.bR === 32 ? 2 : 1);
          // pL*(x + shift) = pR*x => pL*shift = diff*x
          const shift = (diff * x) / pair.pL;
          if (Number.isInteger(shift) && shift >= 1) {
            const opts = numericChoices(x, 1, rng);
            return {
              chapId: 'f4-c4',
              errorCode: 'K',
              inputType: 'choice',
              options: opts.options,
              answer: opts.answer,
              prompt: {
                bm: `Selesaikan $${pair.bL}^{x+${shift}} = ${pair.bR}^{x}$.`,
                en: `Solve $${pair.bL}^{x+${shift}} = ${pair.bR}^{x}$.`
              },
              hint: {
                bm: `Tukar kedua-dua belah kepada asas sepunya $${pair.base}$.`,
                en: `Convert both sides to common base $${pair.base}$.`
              },
              explain: {
                bm: `$${pair.base}^{${pair.pL}(x+${shift})} = ${pair.base}^{${pair.pR}x} \\Rightarrow ${pair.pL}x + ${pair.pL * shift} = ${pair.pR}x \\Rightarrow x = ${x}$.`,
                en: `$${pair.base}^{${pair.pL}(x+${shift})} = ${pair.base}^{${pair.pR}x} \\Rightarrow ${pair.pL}x + ${pair.pL * shift} = ${pair.pR}x \\Rightarrow x = ${x}$.`
              },
              visual: { left: pair.bL + '^(x+' + shift + ')', right: pair.bR + '^x', op: '=', out: 'x=?', badge: 'BASE ' + pair.base }
            };
          }
          // Fallback guaranteed exact integer: 4^(x+p) = 8^x with p=1..3 => x=2p
          const p = rng.int(1, 3);
          const ans = 2 * p;
          const opts = numericChoices(ans, 1, rng);
          return {
            chapId: 'f4-c4',
            errorCode: 'K',
            inputType: 'choice',
            options: opts.options,
            answer: opts.answer,
            prompt: {
              bm: `Selesaikan $4^{x+${p}} = 8^{x}$.`,
              en: `Solve $4^{x+${p}} = 8^{x}$.`
            },
            hint: {
              bm: 'Tulis $4 = 2^2$ dan $8 = 2^3$, kemudian samakan indeks.',
              en: 'Write $4 = 2^2$ and $8 = 2^3$, then equate the exponents.'
            },
            explain: {
              bm: `$2^{2x+${2 * p}} = 2^{3x} \\Rightarrow x = ${ans}$.`,
              en: `$2^{2x+${2 * p}} = 2^{3x} \\Rightarrow x = ${ans}$.`
            },
            visual: { left: '4^(x+' + p + ')', right: '8^x', op: '=', out: 'x=?', badge: 'BASE 2' }
          };
        }

        // Easy
        const base = rng.pick([2, 3, 5]);
        const k = rng.int(2, base === 5 ? 3 : 4);
        const rhs = Math.pow(base, k);
        const opts = numericChoices(k, 1, rng);
        return {
          chapId: 'f4-c4',
          errorCode: 'K',
          inputType: 'choice',
          options: opts.options,
          answer: opts.answer,
          prompt: {
            bm: `Selesaikan $${base}^{x} = ${rhs}$.`,
            en: `Solve $${base}^{x} = ${rhs}$.`
          },
          hint: {
            bm: `Tulis $${rhs}$ sebagai kuasa asas $${base}$.`,
            en: `Rewrite $${rhs}$ as a power of base $${base}$.`
          },
          explain: {
            bm: `$${rhs} = ${base}^{${k}}$, maka $x = ${k}$.`,
            en: `$${rhs} = ${base}^{${k}}$, so $x = ${k}$.`
          },
          visual: { left: base + '^x', right: String(rhs), op: '=', out: 'x=?', badge: 'MATCH BASE' }
        };
      }
    },

    // L4: Simplifying Surds (Easy sqrt(n) -> Med add/sub like surds -> Hard coeff add/sub)
    {
      title: { bm: 'Ringkaskan Surd', en: 'Simplifying Surds' },
      generate(mode, rng) {
        if (mode === 'hard') {
          const p = rng.pick([2, 3, 5]);
          const k1 = rng.int(3, 6);
          const k2 = rng.int(2, 4);
          const m = rng.int(2, 3);
          const coeff = m * k1 - k2;
          const n1 = k1 * k1 * p;
          const n2 = k2 * k2 * p;
          const ch = uniqueChoices(
            `$${coeff}\\sqrt{${p}}$`,
            [`$${m * k1 + k2}\\sqrt{${p}}$`, `$${coeff + 1}\\sqrt{${p}}$`, `$${k1 - k2}\\sqrt{${p}}$`],
            rng, 'bm', [`$${coeff + 2}\\sqrt{${p}}$`, `$${coeff}\\sqrt{${p + 1}}$`]
          );
          return {
            chapId: 'f4-c4',
            errorCode: 'K',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Ringkaskan $${m}\\sqrt{${n1}} - \\sqrt{${n2}}$.`,
              en: `Simplify $${m}\\sqrt{${n1}} - \\sqrt{${n2}}$.`
            },
            hint: {
              bm: `Tukar kedua-duanya kepada gandaan $\\sqrt{${p}}$ dahulu sebelum menolak pekali.`,
              en: `Rewrite both as multiples of $\\sqrt{${p}}$ before subtracting coefficients.`
            },
            explain: {
              bm: `$${m}(${k1}\\sqrt{${p}}) - ${k2}\\sqrt{${p}} = (${m * k1} - ${k2})\\sqrt{${p}} = ${coeff}\\sqrt{${p}}$.`,
              en: `$${m}(${k1}\\sqrt{${p}}) - ${k2}\\sqrt{${p}} = (${m * k1} - ${k2})\\sqrt{${p}} = ${coeff}\\sqrt{${p}}$.`
            },
            visual: { left: m + '√' + n1, right: '√' + n2, op: '−', out: '?√' + p, badge: 'SURD LAB' }
          };
        }

        if (mode === 'medium') {
          const p = rng.pick([2, 3, 5]);
          const k1 = rng.int(3, 6);
          const k2 = rng.int(2, k1 - 1);
          const add = rng.next() > 0.4;
          const n1 = k1 * k1 * p;
          const n2 = k2 * k2 * p;
          const ansC = add ? (k1 + k2) : (k1 - k2);
          const ch = uniqueChoices(
            `$${ansC}\\sqrt{${p}}$`,
            [`$\\sqrt{${add ? n1 + n2 : n1 - n2}}$`, `$${add ? k1 - k2 : k1 + k2}\\sqrt{${p}}$`, `$${ansC + 1}\\sqrt{${p}}$`],
            rng, 'bm', [`$${ansC + 2}\\sqrt{${p}}$`]
          );
          return {
            chapId: 'f4-c4',
            errorCode: 'K',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Ringkaskan $\\sqrt{${n1}} ${add ? '+' : '-'} \\sqrt{${n2}}$.`,
              en: `Simplify $\\sqrt{${n1}} ${add ? '+' : '-'} \\sqrt{${n2}}$.`
            },
            hint: {
              bm: `Ringkaskan setiap surd kepada bentuk $k\\sqrt{${p}}$ dahulu.`,
              en: `Simplify each surd into $k\\sqrt{${p}}$ form first.`
            },
            explain: {
              bm: `$${k1}\\sqrt{${p}} ${add ? '+' : '-'} ${k2}\\sqrt{${p}} = ${ansC}\\sqrt{${p}}$.`,
              en: `$${k1}\\sqrt{${p}} ${add ? '+' : '-'} ${k2}\\sqrt{${p}} = ${ansC}\\sqrt{${p}}$.`
            },
            visual: { left: '√' + n1, right: '√' + n2, op: add ? '+' : '−', out: '?√' + p, badge: 'LIKE SURDS' }
          };
        }

        // Easy
        const p = rng.pick([2, 3, 5]);
        const k = rng.int(2, 6);
        const n = k * k * p;
        const ch = uniqueChoices(`$${k}\\sqrt{${p}}$`, [`$${p}\\sqrt{${k}}$`, `$${k * 2}\\sqrt{${p}}$`, `$${k * p}$`], rng, 'bm', [`$${k + 1}\\sqrt{${p}}$`]);
        return {
          chapId: 'f4-c4',
          errorCode: 'K',
          inputType: 'choice',
          options: ch.options,
          answer: ch.answer,
          prompt: {
            bm: `Ringkaskan $\\sqrt{${n}}$ kepada bentuk surd termudah.`,
            en: `Simplify $\\sqrt{${n}}$ to simplest surd form.`
          },
          hint: {
            bm: `Cari faktor kuasa dua sempurna terbesar bagi $${n}$.`,
            en: `Find the largest perfect square factor of $${n}$.`
          },
          explain: {
            bm: `$\\sqrt{${n}} = \\sqrt{${k * k} \\times ${p}} = ${k}\\sqrt{${p}}$.`,
            en: `$\\sqrt{${n}} = \\sqrt{${k * k} \\times ${p}} = ${k}\\sqrt{${p}}$.`
          },
          visual: { left: '√' + n, right: '√' + (k * k), op: '÷', out: '?√' + p, badge: 'SURD LAB' }
        };
      }
    },

    // L5: Conjugate Rationalization (Easy 1/(a+√b) -> Med/Hard k/(a-√b) simplifying integer numerator)
    {
      title: { bm: 'Nisbahkan Konjugat', en: 'Conjugate Rationalization' },
      generate(mode, rng) {
        if (mode === 'easy') {
          const item = rng.pick([
            { a: 2, b: 2 }, { a: 2, b: 3 }, { a: 3, b: 2 }, { a: 3, b: 5 }, { a: 3, b: 7 }, { a: 4, b: 5 }
          ]);
          const den = item.a * item.a - item.b;
          const plus = rng.next() > 0.45;
          const opp = plus ? '-' : '+';
          const orig = plus ? '+' : '-';
          const corr = den === 1
            ? `$${item.a} ${opp} \\sqrt{${item.b}}$`
            : `$\\frac{${item.a} ${opp} \\sqrt{${item.b}}}{${den}}$`;
          const traps = [
            `$\\frac{${item.a} ${orig} \\sqrt{${item.b}}}{${den}}$`,
            `$\\frac{${item.a} ${opp} \\sqrt{${item.b}}}{${item.a * item.a + item.b}}$`,
            `$${item.a} ${orig} \\sqrt{${item.b}}$`
          ];
          const ch = uniqueChoices(corr, traps, rng, 'bm', [`$${item.a} ${opp} \\sqrt{${item.b}}$`, `$\\frac{${item.a} ${opp} \\sqrt{${item.b}}}{${den + 1}}$`]);
          return {
            chapId: 'f4-c4',
            errorCode: 'K',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Nisbahkan penyebut bagi $\\frac{1}{${item.a} ${orig} \\sqrt{${item.b}}}$.`,
              en: `Rationalize the denominator of $\\frac{1}{${item.a} ${orig} \\sqrt{${item.b}}}$.`
            },
            hint: {
              bm: `Darab pengangka & penyebut dengan konjugat $${item.a} ${opp} \\sqrt{${item.b}}$.`,
              en: `Multiply top & bottom by the conjugate $${item.a} ${opp} \\sqrt{${item.b}}$.`
            },
            explain: {
              bm: `$(${item.a} ${orig} \\sqrt{${item.b}})(${item.a} ${opp} \\sqrt{${item.b}}) = ${item.a * item.a} - ${item.b} = ${den}$.`,
              en: `$(${item.a} ${orig} \\sqrt{${item.b}})(${item.a} ${opp} \\sqrt{${item.b}}) = ${item.a * item.a} - ${item.b} = ${den}$.`
            },
            visual: { left: item.a + orig + '√' + item.b, right: item.a + opp + '√' + item.b, op: '×', out: String(den), badge: 'CONJUGATE' }
          };
        }

        // Medium / Hard: k / (a - sqrt(b)) where k = m * (a^2 - b) cancels cleanly!
        const item = rng.pick([
          { a: 2, b: 2 }, // den=2
          { a: 3, b: 5 }, // den=4
          { a: 3, b: 6 }, // den=3
          { a: 3, b: 7 }, // den=2
          { a: 4, b: 7 }  // den=9? pick b=10? keep small:
        ]);
        const den = item.a * item.a - item.b;
        const m = mode === 'hard' ? rng.int(2, 3) : rng.pick([1, 2]);
        const k = m * den;
        const minus = rng.next() > 0.35;
        const origSign = minus ? '-' : '+';
        const conjSign = minus ? '+' : '-';
        const corr = '$' + (m * item.a) + ' ' + conjSign + ' ' + (m === 1 ? '' : m) + '\\sqrt{' + item.b + '}$';
        const traps = [
          '$' + (m * item.a) + ' ' + origSign + ' ' + (m === 1 ? '' : m) + '\\sqrt{' + item.b + '}$',
          '$' + item.a + ' ' + conjSign + ' \\sqrt{' + item.b + '}$',
          '$' + (m * item.a) + ' ' + conjSign + ' \\sqrt{' + item.b + '}$',
          '$' + ((m + 1) * item.a) + ' ' + conjSign + ' ' + (m + 1) + '\\sqrt{' + item.b + '}$',
          '$' + ((m + 2) * item.a) + ' ' + conjSign + ' ' + (m + 2) + '\\sqrt{' + item.b + '}$',
          '$' + item.a + ' ' + origSign + ' ' + (m + 1) + '\\sqrt{' + item.b + '}$'
        ];
        const ch = uniqueChoices(corr, traps, rng, 'bm');
        return {
          chapId: 'f4-c4',
          errorCode: 'K',
          inputType: 'choice',
          options: ch.options,
          answer: ch.answer,
          prompt: {
            bm: `Nisbahkan dan permudahkan $\\frac{${k}}{${item.a} ${origSign} \\sqrt{${item.b}}}$.`,
            en: `Rationalize and simplify $\\frac{${k}}{${item.a} ${origSign} \\sqrt{${item.b}}}$.`
          },
          hint: {
            bm: `Darab dengan konjugat $${item.a} ${conjSign} \\sqrt{${item.b}}$ dan bahagikan $${k}$ dengan penyebut $${den}$.`,
            en: `Multiply by conjugate $${item.a} ${conjSign} \\sqrt{${item.b}}$ and cancel $${k} / ${den}$.`
          },
          explain: {
            bm: `$\\frac{${k}(${item.a} ${conjSign} \\sqrt{${item.b}})}{${den}} = ${m}(${item.a} ${conjSign} \\sqrt{${item.b}}) = ${m * item.a} ${conjSign} ${m === 1 ? '' : m}\\sqrt{${item.b}}$.`,
            en: `$\\frac{${k}(${item.a} ${conjSign} \\sqrt{${item.b}})}{${den}} = ${m}(${item.a} ${conjSign} \\sqrt{${item.b}}) = ${m * item.a} ${conjSign} ${m === 1 ? '' : m}\\sqrt{${item.b}}$.`
          },
          visual: { left: String(k), right: item.a + origSign + '√' + item.b, op: '÷', out: 'm(a' + conjSign + '√b)', badge: 'SIMPLIFY' }
        };
      }
    },

    // L6: Log Laws (Easy log M +- log N -> Med k*log M +- log N -> Hard solve log_b(ax+c)=k)
    {
      title: { bm: 'Hukum Logaritma', en: 'Log Laws' },
      generate(mode, rng) {
        if (mode === 'hard') {
          const b = rng.pick([2, 3, 5]);
          const k = rng.int(1, b === 5 ? 2 : 3);
          const rhs = Math.pow(b, k);
          const x0 = rng.int(1, 5);
          const a = rng.int(2, 4);
          const c = rhs - a * x0;
          return {
            chapId: 'f4-c4',
            errorCode: 'P',
            inputType: 'number',
            answer: x0,
            tol: 0.05,
            prompt: {
              bm: `Selesaikan $\\log_{${b}}(${fmtLinear(a, c)}) = ${k}$.`,
              en: `Solve $\\log_{${b}}(${fmtLinear(a, c)}) = ${k}$.`
            },
            hint: {
              bm: `Tukar kepada bentuk indeks: $${fmtLinear(a, c)} = ${b}^{${k}} = ${rhs}$.`,
              en: `Convert to index form: $${fmtLinear(a, c)} = ${b}^{${k}} = ${rhs}$.`
            },
            explain: {
              bm: `$${fmtLinear(a, c)} = ${rhs} \\Rightarrow ${a}x = ${rhs - c} \\Rightarrow x = ${x0}$.`,
              en: `$${fmtLinear(a, c)} = ${rhs} \\Rightarrow ${a}x = ${rhs - c} \\Rightarrow x = ${x0}$.`
            },
            visual: { left: 'log_' + b, right: String(k), op: '⇒', out: 'x=?', badge: 'INDEX FORM' }
          };
        }

        if (mode === 'medium') {
          const b = rng.pick([2, 3, 5]);
          const p = rng.int(1, 3);
          const q = rng.int(1, 2);
          const k = rng.int(2, 3);
          const add = rng.next() > 0.4;
          const ans = add ? (k * p + q) : (k * p - q);
          const ch = numericChoices(ans, 1, rng);
          return {
            chapId: 'f4-c4',
            errorCode: 'P',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Nilaikan $${k}\\log_{${b}} ${Math.pow(b, p)} ${add ? '+' : '-'} \\log_{${b}} ${Math.pow(b, q)}$.`,
              en: `Evaluate $${k}\\log_{${b}} ${Math.pow(b, p)} ${add ? '+' : '-'} \\log_{${b}} ${Math.pow(b, q)}$.`
            },
            hint: {
              bm: `Kira $\\log_{${b}} ${Math.pow(b, p)} = ${p}$, darab dengan $${k}$, kemudian ${add ? 'tambah' : 'tolak'} $\\log_{${b}} ${Math.pow(b, q)}$.`,
              en: `Evaluate $\\log_{${b}} ${Math.pow(b, p)} = ${p}$, multiply by $${k}$, then ${add ? 'add' : 'subtract'} $\\log_{${b}} ${Math.pow(b, q)}$.`
            },
            explain: {
              bm: `$${k}(${p}) ${add ? '+' : '-'} ${q} = ${ans}$.`,
              en: `$${k}(${p}) ${add ? '+' : '-'} ${q} = ${ans}$.`
            },
            visual: { left: k + 'log ' + Math.pow(b, p), right: 'log ' + Math.pow(b, q), op: add ? '+' : '−', out: '?', badge: 'BASE ' + b }
          };
        }

        // Easy
        const b = rng.pick([2, 3, 5]);
        const p = rng.int(1, 3);
        const q = rng.int(1, 3);
        const add = rng.next() > 0.35;
        const ans = add ? p + q : p - q;
        const opts = numericChoices(ans, 1, rng);
        return {
          chapId: 'f4-c4',
          errorCode: 'P',
          inputType: 'choice',
          options: opts.options,
          answer: opts.answer,
          prompt: {
            bm: `Nilaikan $\\log_{${b}} ${Math.pow(b, p)} ${add ? '+' : '-'} \\log_{${b}} ${Math.pow(b, q)}$.`,
            en: `Evaluate $\\log_{${b}} ${Math.pow(b, p)} ${add ? '+' : '-'} \\log_{${b}} ${Math.pow(b, q)}$.`
          },
          hint: {
            bm: add ? '$\\log M + \\log N = \\log(MN)$.' : '$\\log M - \\log N = \\log(M/N)$.',
            en: add ? '$\\log M + \\log N = \\log(MN)$.' : '$\\log M - \\log N = \\log(M/N)$.'
          },
          explain: {
            bm: `$${p} ${add ? '+' : '-'} ${q} = ${ans}$.`,
            en: `$${p} ${add ? '+' : '-'} ${q} = ${ans}$.`
          },
          visual: { left: 'log' + Math.pow(b, p), right: 'log' + Math.pow(b, q), op: add ? '+' : '−', out: '?', badge: 'BASE ' + b }
        };
      }
    },

    // L7: Change of Base (varied powers of 2,3,5 + chain cancellation)
    {
      title: { bm: 'Tukar Asas Log', en: 'Change of Base' },
      generate(mode, rng) {
        if (mode === 'hard') {
          const a = rng.pick([2, 3, 5]);
          const b = rng.pick([3, 5, 7, 11].filter((x) => x !== a));
          const c = rng.pick([7, 11, 13].filter((x) => x !== a && x !== b));
          const k = rng.int(2, a === 5 ? 3 : 4);
          return {
            chapId: 'f4-c4',
            errorCode: 'K',
            inputType: 'number',
            answer: k,
            tol: 0.05,
            prompt: {
              bm: `Nilaikan rantai logaritma $\\log_{${a}} ${b} \\times \\log_{${b}} ${c} \\times \\log_{${c}} ${Math.pow(a, k)}$.`,
              en: `Evaluate the log chain $\\log_{${a}} ${b} \\times \\log_{${b}} ${c} \\times \\log_{${c}} ${Math.pow(a, k)}$.`
            },
            hint: {
              bm: 'Tukar semua kepada asas 10 dan potong pengangka/penyebut yang sama!',
              en: 'Convert all terms to base 10 and cancel matching factors!'
            },
            explain: {
              bm: `Hasil pembatalan rantai ialah $\\log_{${a}} ${Math.pow(a, k)} = ${k}$.`,
              en: `Chain cancellation leaves $\\log_{${a}} ${Math.pow(a, k)} = ${k}$.`
            },
            visual: { left: 'log_' + a + ' ' + b, right: 'log_' + c + ' ' + Math.pow(a, k), op: '×', out: '?', badge: 'CHAIN RULE' }
          };
        }

        if (mode === 'medium') {
          const a = rng.pick([2, 3, 5]);
          const b = rng.pick([3, 5, 7, 11].filter((x) => x !== a));
          const k = rng.int(2, a === 5 ? 3 : 4);
          const opts = numericChoices(k, 1, rng);
          return {
            chapId: 'f4-c4',
            errorCode: 'K',
            inputType: 'choice',
            options: opts.options,
            answer: opts.answer,
            prompt: {
              bm: `Ringkaskan $\\log_{${a}} ${b} \\times \\log_{${b}} ${Math.pow(a, k)}$.`,
              en: `Simplify $\\log_{${a}} ${b} \\times \\log_{${b}} ${Math.pow(a, k)}$.`
            },
            hint: {
              bm: `Guna hukum rantai: $\\log_a b \\times \\log_b c = \\log_a c$.`,
              en: `Use the chain law: $\\log_a b \\times \\log_b c = \\log_a c$.`
            },
            explain: {
              bm: `$\\log_{${a}} ${b} \\times \\log_{${b}} ${Math.pow(a, k)} = \\log_{${a}} ${Math.pow(a, k)} = ${k}$.`,
              en: `$\\log_{${a}} ${b} \\times \\log_{${b}} ${Math.pow(a, k)} = \\log_{${a}} ${Math.pow(a, k)} = ${k}$.`
            },
            visual: { left: 'log_' + a + ' ' + b, right: 'log_' + b + ' ' + Math.pow(a, k), op: '×', out: '?', badge: 'CHAIN CANCEL' }
          };
        }

        // Easy: exact clean ratios across bases 2, 3, 5
        const baseRoot = rng.pick([2, 3, 5]);
        const m = 2;
        const k = baseRoot === 5 ? rng.pick([1, 3, 4]) : rng.pick([1, 3, 4, 5]);
        const base = Math.pow(baseRoot, m);
        const arg = Math.pow(baseRoot, k);
        const ans = roundVal(k / m, 2);
        const opts = numericChoices(ans, 0.5, rng);
        return {
          chapId: 'f4-c4',
          errorCode: 'K',
          inputType: 'choice',
          options: opts.options,
          answer: opts.answer,
          prompt: {
            bm: `Guna tukar asas untuk menilai $\\log_{${base}} ${arg}$.`,
            en: `Use change of base to evaluate $\\log_{${base}} ${arg}$.`
          },
          hint: {
            bm: `$\\log_{${base}} ${arg} = \\frac{\\log_{${baseRoot}} ${arg}}{\\log_{${baseRoot}} ${base}}$.`,
            en: `$\\log_{${base}} ${arg} = \\frac{\\log_{${baseRoot}} ${arg}}{\\log_{${baseRoot}} ${base}}$.`
          },
          explain: {
            bm: `$\\frac{${k}}{${m}} = ${ans}$.`,
            en: `$\\frac{${k}}{${m}} = ${ans}$.`
          },
          visual: { left: 'log ' + arg, right: 'log ' + base, op: '÷', out: '?', badge: 'BASE ' + baseRoot }
        };
      }
    },

    // L8: AP Tn, d, Sn (Easy Tn -> Med find d from 2 terms -> Hard Sn)
    {
      title: { bm: 'JA: Sebutan Tn, d & Sn', en: 'AP: Terms Tn, d & Sn' },
      generate(mode, rng) {
        if (mode === 'hard') {
          const a = rng.int(2, 8);
          const d = rng.int(-3, 5, true);
          const n = rng.pick([6, 8, 10, 12]);
          const ans = (n / 2) * (2 * a + (n - 1) * d);
          const bars = [a, a + d, a + 2 * d, a + 3 * d];
          return {
            chapId: 'f4-c5',
            errorCode: 'K',
            inputType: 'number',
            answer: ans,
            tol: 0.05,
            prompt: {
              bm: `Janjang Aritmetik: $${bars.slice(0, 3).join(', ')}, \\dots$. Cari hasil tambah $${n}$ sebutan pertama ($S_{${n}}$).`,
              en: `Arithmetic Progression: $${bars.slice(0, 3).join(', ')}, \\dots$. Find the sum of the first $${n}$ terms ($S_{${n}}$).`
            },
            hint: {
              bm: `Guna $S_n = \\frac{n}{2}[2a + (n - 1)d]$ dengan $a = ${a},\\; d = ${d}$.`,
              en: `Use $S_n = \\frac{n}{2}[2a + (n - 1)d]$ with $a = ${a},\\; d = ${d}$.`
            },
            explain: {
              bm: `$S_{${n}} = \\frac{${n}}{2}[2(${a}) + (${n - 1})(${d})] = ${n / 2}(${2 * a + (n - 1) * d}) = ${ans}$.`,
              en: `$S_{${n}} = \\frac{${n}}{2}[2(${a}) + (${n - 1})(${d})] = ${n / 2}(${2 * a + (n - 1) * d}) = ${ans}$.`
            },
            visual: { kind: 'bars', bars, badge: 'AP: S' + n }
          };
        }

        if (mode === 'medium') {
          const a = rng.int(2, 9);
          const d = rng.int(-4, 6, true);
          const p = rng.int(2, 4);
          const q = p + rng.int(3, 5);
          const Tp = a + (p - 1) * d;
          const Tq = a + (q - 1) * d;
          const opts = numericChoices(d, 1, rng);
          return {
            chapId: 'f4-c5',
            errorCode: 'K',
            inputType: 'choice',
            options: opts.options,
            answer: opts.answer,
            prompt: {
              bm: `Dalam suatu Janjang Aritmetik, $T_{${p}} = ${Tp}$ dan $T_{${q}} = ${Tq}$. Cari beza sepunya $d$.`,
              en: `In an Arithmetic Progression, $T_{${p}} = ${Tp}$ and $T_{${q}} = ${Tq}$. Find the common difference $d$.`
            },
            hint: {
              bm: `$d = \\frac{T_q - T_p}{q - p}$.`,
              en: `$d = \\frac{T_q - T_p}{q - p}$.`
            },
            explain: {
              bm: `$d = \\frac{${Tq} - (${Tp})}{${q} - ${p}} = \\frac{${Tq - Tp}}{${q - p}} = ${d}$.`,
              en: `$d = \\frac{${Tq} - (${Tp})}{${q} - ${p}} = \\frac{${Tq - Tp}}{${q - p}} = ${d}$.`
            },
            visual: { kind: 'bars', bars: [a, a + d, a + 2 * d, a + 3 * d], badge: 'AP: FIND d' }
          };
        }

        // Easy
        const a = rng.int(2, 9);
        const d = rng.int(2, 6);
        const n = rng.int(6, 11);
        const ans = a + (n - 1) * d;
        const bars = [a, a + d, a + 2 * d, a + 3 * d];
        const opts = numericChoices(ans, d, rng);
        return {
          chapId: 'f4-c5',
          errorCode: 'K',
          inputType: 'choice',
          options: opts.options,
          answer: opts.answer,
          prompt: {
            bm: `Janjang Aritmetik: $${bars.join(', ')}, \\dots$. Cari sebutan ke-$${n}$ ($T_{${n}}$).`,
            en: `Arithmetic Progression: $${bars.join(', ')}, \\dots$. Find the $${n}$-th term ($T_{${n}}$).`
          },
          hint: {
            bm: `Guna $T_n = a + (n - 1)d$ dengan $d = ${d}$.`,
            en: `Use $T_n = a + (n - 1)d$ with $d = ${d}$.`
          },
          explain: {
            bm: `$T_{${n}} = ${a} + (${n} - 1)(${d}) = ${ans}$.`,
            en: `$T_{${n}} = ${a} + (${n} - 1)(${d}) = ${ans}$.`
          },
          visual: { kind: 'bars', bars, badge: 'AP: d = ' + d }
        };
      }
    },

    // L9: GP Tn & r (varied r in {2, 3, 0.5, -2}; Hard find r from T2, T5)
    {
      title: { bm: 'JG: Sebutan Tn & r', en: 'GP: Terms Tn & r' },
      generate(mode, rng) {
        if (mode === 'hard') {
          const r = rng.pick([2, 3, -2, 0.5]);
          const a = r === 0.5 ? rng.pick([16, 32, 48]) : rng.int(2, 5);
          const T2 = roundVal(a * r, 2);
          const T5 = roundVal(a * Math.pow(r, 4), 2);
          const bars = [a, T2, roundVal(a * r * r, 2), roundVal(a * Math.pow(r, 3), 2)];
          return {
            chapId: 'f4-c5',
            errorCode: 'K',
            inputType: 'number',
            answer: r,
            tol: 0.05,
            prompt: {
              bm: `Dalam suatu Janjang Geometri, $T_2 = ${T2}$ dan $T_5 = ${T5}$. Cari nisbah sepunya $r$.`,
              en: `In a Geometric Progression, $T_2 = ${T2}$ and $T_5 = ${T5}$. Find the common ratio $r$.`
            },
            hint: {
              bm: 'Bahagikan $T_5 / T_2 = r^3$, kemudian ambil punca kuasa tiga.',
              en: 'Divide $T_5 / T_2 = r^3$, then take the cube root.'
            },
            explain: {
              bm: `$r^3 = \\frac{${T5}}{${T2}} = ${roundVal(Math.pow(r, 3), 3)} \\Rightarrow r = ${r}$.`,
              en: `$r^3 = \\frac{${T5}}{${T2}} = ${roundVal(Math.pow(r, 3), 3)} \\Rightarrow r = ${r}$.`
            },
            visual: { kind: 'bars', bars, badge: 'GP: T₅/T₂ = r³' }
          };
        }

        const r = mode === 'easy' ? rng.pick([2, 3]) : rng.pick([2, 3, 0.5, -2]);
        const a = r === 0.5 ? rng.pick([16, 24, 32]) : rng.int(2, 5);
        const n = rng.int(4, 5);
        const ans = roundVal(a * Math.pow(r, n - 1), 2);
        const bars = [a, roundVal(a * r, 2), roundVal(a * r * r, 2), roundVal(a * Math.pow(r, 3), 2)];
        const step = Math.max(1, Math.round(Math.abs(ans) * 0.25));
        const opts = numericChoices(ans, step, rng);
        return {
          chapId: 'f4-c5',
          errorCode: 'K',
          inputType: 'choice',
          options: opts.options,
          answer: opts.answer,
          prompt: {
            bm: `Janjang Geometri: $${bars.slice(0, 3).join(', ')}, \\dots$. Cari $T_{${n}}$.`,
            en: `Geometric Progression: $${bars.slice(0, 3).join(', ')}, \\dots$. Find $T_{${n}}$.`
          },
          hint: {
            bm: `Guna $T_n = ar^{n-1}$ dengan nisbah sepunya $r = ${r}$.`,
            en: `Use $T_n = ar^{n-1}$ with common ratio $r = ${r}$.`
          },
          explain: {
            bm: `$T_{${n}} = ${a}(${r})^{${n - 1}} = ${ans}$.`,
            en: `$T_{${n}} = ${a}(${r})^{${n - 1}} = ${ans}$.`
          },
          visual: { kind: 'bars', bars, badge: 'GP: r = ' + r }
        };
      }
    },

    // L10: Sn & S_inf (varied r in {1/2, 1/3, 2/3, 1/4, -1/2}, NO hardcoded 0.5!)
    {
      title: { bm: 'Hasil Tambah Sn & S∞', en: 'Sum Sn & S∞' },
      generate(mode, rng) {
        if (mode === 'hard') {
          const r = rng.pick([2, 3, -2]);
          const a = rng.int(2, 5);
          const n = rng.pick([3, 4]);
          const ans = a * (Math.pow(r, n) - 1) / (r - 1);
          const bars = [a, a * r, a * r * r];
          if (n === 4) bars.push(a * Math.pow(r, 3));
          return {
            chapId: 'f4-c5',
            errorCode: 'K',
            inputType: 'number',
            answer: ans,
            tol: 0.05,
            prompt: {
              bm: `Cari hasil tambah $${n}$ sebutan pertama ($S_{${n}}$) bagi JG: $${bars.slice(0, 3).join(', ')}, \\dots$.`,
              en: `Find the sum of the first $${n}$ terms ($S_{${n}}$) of GP: $${bars.slice(0, 3).join(', ')}, \\dots$.`
            },
            hint: {
              bm: `Guna $S_n = \\frac{a(r^n - 1)}{r - 1}$ dengan $r = ${r}$.`,
              en: `Use $S_n = \\frac{a(r^n - 1)}{r - 1}$ with $r = ${r}$.`
            },
            explain: {
              bm: `$S_{${n}} = \\frac{${a}((${r})^{${n}} - 1)}{${r} - 1} = ${ans}$.`,
              en: `$S_{${n}} = \\frac{${a}((${r})^{${n}} - 1)}{${r} - 1} = ${ans}$.`
            },
            visual: { kind: 'bars', bars, badge: 'GP: S' + n }
          };
        }

        // Dynamic S_infinity across r in {1/2, 1/3, 2/3, 1/4, -1/2}
        const cfg = rng.pick([
          { rn: 1, rd: 2, aPool: [4, 6, 8, 10, 12] },
          { rn: 1, rd: 3, aPool: [6, 8, 10, 12, 14] },
          { rn: 2, rd: 3, aPool: [3, 4, 5, 6, 7] },
          { rn: 1, rd: 4, aPool: [6, 9, 12, 15] },
          { rn: -1, rd: 2, aPool: [9, 12, 15, 18, 21] }
        ]);
        const a = rng.pick(cfg.aPool);
        const rVal = cfg.rn / cfg.rd;
        const ans = Math.round(a / (1 - rVal));
        const rTex = fracTex(cfg.rn, cfg.rd);
        const bars = [a, roundVal(a * rVal, 2), roundVal(a * rVal * rVal, 2), roundVal(a * Math.pow(rVal, 3), 2)];
        const term2 = roundVal(a * rVal, 2);
        const term3 = roundVal(a * rVal * rVal, 2);
        const seriesStr = `${a} ${term2 >= 0 ? '+ ' + term2 : '- ' + Math.abs(term2)} ${term3 >= 0 ? '+ ' + term3 : '- ' + Math.abs(term3)} + \\dots`;

        if (mode === 'medium') {
          const maxSl = Math.max(24, ans + 8);
          const defSl = Math.max(2, Math.round(ans * 0.55));
          return {
            chapId: 'f4-c5',
            errorCode: 'K',
            inputType: 'slider',
            slider: { min: 0, max: maxSl, step: 1, default: defSl, unit: '' },
            answer: ans,
            tol: 0.6,
            prompt: {
              bm: `Seret paras emas ke nilai $S_{\\infty}$ bagi JG ($r = ${rTex}$): $${seriesStr}$.`,
              en: `Drag the golden ceiling to $S_{\\infty}$ for GP ($r = ${rTex}$): $${seriesStr}$.`
            },
            hint: {
              bm: `Guna $S_{\\infty} = \\frac{a}{1 - r}$ dengan $a = ${a}$ dan $r = ${rTex}$.`,
              en: `Use $S_{\\infty} = \\frac{a}{1 - r}$ with $a = ${a}$ and $r = ${rTex}$.`
            },
            explain: {
              bm: `$S_{\\infty} = \\frac{${a}}{1 - (${rTex})} = ${ans}$.`,
              en: `$S_{\\infty} = \\frac{${a}}{1 - (${rTex})} = ${ans}$.`
            },
            visual: { kind: 'bars', bars, sliderAxis: 'y', badge: 'r = ' + stripTex(rTex) }
          };
        }

        // Easy: choice
        const opts = numericChoices(ans, Math.max(2, Math.round(ans * 0.2)), rng);
        return {
          chapId: 'f4-c5',
          errorCode: 'K',
          inputType: 'choice',
          options: opts.options,
          answer: opts.answer,
          prompt: {
            bm: `Cari $S_{\\infty}$ bagi Janjang Geometri dengan $a = ${a}$ dan $r = ${rTex}$.`,
            en: `Find $S_{\\infty}$ for a Geometric Progression with $a = ${a}$ and $r = ${rTex}$.`
          },
          hint: {
            bm: `Oleh sebab $|r| < 1$, guna $S_{\\infty} = \\frac{a}{1 - r}$.`,
            en: `Since $|r| < 1$, use $S_{\\infty} = \\frac{a}{1 - r}$.`
          },
          explain: {
            bm: `$S_{\\infty} = \\frac{${a}}{1 - (${rTex})} = ${ans}$.`,
            en: `$S_{\\infty} = \\frac{${a}}{1 - (${rTex})} = ${ans}$.`
          },
          visual: { kind: 'bars', bars, badge: 'S∞ = a/(1-r)' }
        };
      }
    },

    // L11: BOSS — Grand Index Sovereign (composite, chained, price)
    {
      title: { bm: 'BOS: Maharaja Indeks Agung', en: 'BOSS: Grand Index Sovereign' },
      generate(mode, rng, lang, roundIndex) {
        const tpl = (Math.abs(roundIndex || 0)) % 3;
        if (tpl === 0) {
          // Weighted composite index (3 items, exact clean decimal)
          const I1 = rng.pick([110, 115, 120, 125]);
          const I2 = rng.pick([105, 120, 130, 140]);
          const I3 = rng.pick([100, 110, 135, 145]);
          const w1 = rng.int(1, 3);
          const w2 = rng.int(2, 4);
          const w3 = 10 - w1 - w2;
          const ans = roundVal((I1 * w1 + I2 * w2 + I3 * w3) / 10, 1);
          const opts = numericChoices(ans, 2, rng);
          return {
            chapId: 'f4-c10',
            errorCode: 'K',
            inputType: mode === 'easy' ? 'choice' : 'number',
            options: mode === 'easy' ? opts.options : undefined,
            answer: mode === 'easy' ? opts.answer : ans,
            tol: 0.2,
            prompt: {
              bm: `BOS: Indeks harga tiga bahan ialah $${I1}, ${I2}, ${I3}$ dengan pemberat $${w1}, ${w2}, ${w3}$. Kira indeks gubahan $\\bar{I}$.`,
              en: `BOSS: Three items have price indices $${I1}, ${I2}, ${I3}$ with weights $${w1}, ${w2}, ${w3}$. Compute the composite index $\\bar{I}$.`
            },
            hint: {
              bm: 'Guna $\\bar{I} = \\frac{\\sum W_i I_i}{\\sum W_i}$.',
              en: 'Use $\\bar{I} = \\frac{\\sum W_i I_i}{\\sum W_i}$.'
            },
            explain: {
              bm: `$\\bar{I} = \\frac{${I1}(${w1}) + ${I2}(${w2}) + ${I3}(${w3})}{10} = ${ans}$.`,
              en: `$\\bar{I} = \\frac{${I1}(${w1}) + ${I2}(${w2}) + ${I3}(${w3})}{10} = ${ans}$.`
            },
            visual: { isBoss: true, bars: [I1, I2, I3, ans], labels: ['I₁', 'I₂', 'I₃', 'Ī'], badge: 'BOSS: COMPOSITE Ī' }
          };
        }

        if (tpl === 1) {
          // Chained 3-year index: I(24/20) = I(22/20) * I(24/22) / 100
          const I1 = rng.pick([110, 120, 125, 140]);
          const I2 = rng.pick([110, 120, 130, 150]);
          const ans = roundVal((I1 * I2) / 100, 1);
          const opts = numericChoices(ans, 4, rng);
          return {
            chapId: 'f4-c10',
            errorCode: 'K',
            inputType: mode === 'easy' ? 'choice' : 'number',
            options: mode === 'easy' ? opts.options : undefined,
            answer: mode === 'easy' ? opts.answer : ans,
            tol: 0.2,
            prompt: {
              bm: `BOS: Indeks berantai: $I_{22/20} = ${I1}$ dan $I_{24/22} = ${I2}$. Kira indeks $I_{24/20}$.`,
              en: `BOSS: Chained indices: $I_{22/20} = ${I1}$ and $I_{24/22} = ${I2}$. Compute index $I_{24/20}$.`
            },
            hint: {
              bm: 'Guna rumus rantaian $I_{24/20} = \\frac{I_{22/20} \\times I_{24/22}}{100}$.',
              en: 'Use the chain formula $I_{24/20} = \\frac{I_{22/20} \\times I_{24/22}}{100}$.'
            },
            explain: {
              bm: `$I_{24/20} = \\frac{${I1} \\times ${I2}}{100} = ${ans}$.`,
              en: `$I_{24/20} = \\frac{${I1} \\times ${I2}}{100} = ${ans}$.`
            },
            visual: { isBoss: true, bars: [100, I1, ans], labels: ['2020', '2022', '2024'], badge: 'BOSS: CHAIN INDEX' }
          };
        }

        // Template 2: New Price P1 = I * P0 / 100
        const I = rng.pick([110, 115, 120, 125, 130, 140]);
        const P0 = rng.pick([20, 40, 60, 80, 120]);
        const ans = roundVal((I * P0) / 100, 2);
        const opts = numericChoices(ans, 4, rng);
        return {
          chapId: 'f4-c10',
          errorCode: 'K',
          inputType: mode === 'easy' ? 'choice' : 'number',
          options: mode === 'easy' ? opts.options : undefined,
          answer: mode === 'easy' ? opts.answer : ans,
          tol: 0.2,
          prompt: {
            bm: `BOS: Harga asas seunit ialah RM$${P0}$ dengan indeks harga $I = ${I}$. Kira harga baharu $P_1$ (RM).`,
            en: `BOSS: The base unit price is RM$${P0}$ with price index $I = ${I}$. Compute the new price $P_1$ (RM).`
          },
          hint: {
            bm: 'Guna $P_1 = \\frac{I \\times P_0}{100}$.',
            en: 'Use $P_1 = \\frac{I \\times P_0}{100}$.'
          },
          explain: {
            bm: `$P_1 = \\frac{${I} \\times ${P0}}{100} = \\text{RM}${ans}$.`,
            en: `$P_1 = \\frac{${I} \\times ${P0}}{100} = \\text{RM}${ans}$.`
          },
          visual: { isBoss: true, bars: [P0, ans, I], labels: ['P₀', 'P₁', 'I'], badge: 'BOSS: PRICE P₁' }
        };
      }
    }
  ];

  G.register({
    id: 'log-alchemy',
    form: 4,
    chapIds: ['f4-c4', 'f4-c5', 'f4-c10'],
    icon: '🧪',
    color: '#b45309',
    accent: '#a78bfa',
    theme: 'alchemy',
    svgIcon: '<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="24" cy="24" r="19" stroke="#a78bfa" stroke-width="1.6" stroke-dasharray="4 4"/><path d="M19 10h10M21 10v8l-9 16a4 4 0 003.5 6h17a4 4 0 003.5-6l-9-16v-8" fill="#1e1b4b" stroke="#c4b5fd" stroke-width="2.2" stroke-linejoin="round"/><path d="M15 31c4-2 14-2 18 0l2.4 4.5a2 2 0 01-1.8 2.9H14.4a2 2 0 01-1.8-2.9L15 31z" fill="#8b5cf6"/><circle cx="22" cy="34" r="1.8" fill="#fde68a"/><circle cx="28" cy="32" r="1.4" fill="#2dd4bf"/><circle cx="25" cy="14" r="1.6" fill="#fbbf24"/></svg>',
    zones: [
      { bm: 'Zon 1: Indeks & Kuasa', en: 'Zone 1: Indices & Powers' },
      { bm: 'Zon 2: Surd & Logaritma', en: 'Zone 2: Surds & Logarithms' },
      { bm: 'Zon 3: Menara Janjang', en: 'Zone 3: Progression Towers' },
      { bm: 'Zon 4: Monolit Indeks', en: 'Zone 4: Index Monolith' }
    ],
    bossName: { bm: 'MAHARAJA INDEKS AGUNG', en: 'GRAND INDEX SOVEREIGN' },
    bossTaunt: { bm: 'Timbang pemberat dan rantai indeksnya — satu kesilapan dan ramuanmu meletup!', en: 'Weigh every factor and chain index — one slip and your elixir detonates!' },
    title: { bm: 'Alkimia Indeks & Log', en: 'Index, Surd & Log Alchemy' },
    subtitle: { bm: 'Indeks, surd, logaritma, janjang & nombor indeks.', en: 'Indices, surds, logs, progressions & index numbers.' },
    layoutTargets: alcLayoutTargets,
    launchOrigin: alcLaunchOrigin,
    pointerToSlider: alcPointerToSlider,
    levels: logLevels,
    drawScene: drawLogAlchemy
  });
})(window.AddMathApp);
