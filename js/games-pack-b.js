/**
 * AddMath Mudah — Games Pack B v5.0 (Games 4–7: Living Arcade Studio)
 * 4. vector-navigator  (Form 4: f4-c6, f4-c7, f4-c8, f4-c9)  — theme: 'radar'
 * 5. trig-wave-studio  (Form 5: f5-c1, f5-c6)                — theme: 'synth'
 * 6. calculus-coaster  (Form 5: f5-c2, f5-c3, f5-c8)         — theme: 'coaster'
 * 7. prob-strategist   (Form 5: f5-c4, f5-c5, f5-c7)         — theme: 'warroom'
 */
window.AddMathApp = window.AddMathApp || {};

(function (App) {
  'use strict';

  const G = App.games;
  if (!G || typeof G.register !== 'function') return;
  const U = G._util || {};
  const { makeChoices, numChoices, roundVal, draw } = U;

  // =========================================================================
  // Shared Safety, Math Formatting & Canvas Helpers
  // =========================================================================
  function fact(n) {
    let r = 1;
    for (let i = 2; i <= n; i++) r *= i;
    return r;
  }
  function nCr(n, r) {
    if (r < 0 || r > n) return 0;
    return Math.round(fact(n) / (fact(r) * fact(n - r)));
  }
  function nPr(n, r) {
    if (r < 0 || r > n) return 0;
    return Math.round(fact(n) / fact(n - r));
  }
  function gcd(a, b) {
    let x = Math.abs(Math.round(a));
    let y = Math.abs(Math.round(b));
    while (y !== 0) {
      const tmp = x % y;
      x = y;
      y = tmp;
    }
    return x || 1;
  }
  function cleanZero(v, dp) {
    const r = roundVal(v, dp === undefined ? 2 : dp);
    return Math.abs(r) < 1e-9 ? 0 : r;
  }
  function fmtFracTex(num, den) {
    if (den === 0) return '0';
    const sign = (num < 0) !== (den < 0) ? '-' : '';
    const n = Math.abs(Math.round(num));
    const d = Math.abs(Math.round(den));
    if (n === 0) return '0';
    const g = gcd(n, d);
    const rn = n / g;
    const rd = d / g;
    return rd === 1 ? sign + rn : `${sign}\\frac{${rn}}{${rd}}`;
  }
  function fmtSigned(n) {
    const v = cleanZero(n, 2);
    return v >= 0 ? `+ ${v}` : `- ${Math.abs(v)}`;
  }
  function fmtTerm(a, sym) {
    if (a === 0) return '';
    if (a === 1) return sym;
    if (a === -1) return '-' + sym;
    return `${a}${sym}`;
  }
  function fmtLinEq(mNum, mDen, cNum, cDen) {
    const cVal = cNum / (cDen || 1);
    const mFrac = fmtFracTex(mNum, mDen);
    let mPart = `${mFrac}x`;
    if (mFrac === '1') mPart = 'x';
    else if (mFrac === '-1') mPart = '-x';
    else if (mFrac === '0') mPart = '';
    if (Math.abs(cVal) < 1e-9) return mPart ? `y = ${mPart}` : 'y = 0';
    const cAbs = fmtFracTex(Math.abs(cNum), Math.abs(cDen || 1));
    const cSign = cVal >= 0 ? '+' : '-';
    return mPart ? `y = ${mPart} ${cSign} ${cAbs}` : `y = ${cVal < 0 ? '-' : ''}${cAbs}`;
  }
  function fmtStdLine(a, b, c) {
    let A = a, B = b, C = c;
    const g = gcd(gcd(A, B), C);
    A /= g; B /= g; C /= g;
    if (A < 0 || (A === 0 && B < 0)) { A = -A; B = -B; C = -C; }
    const parts = [];
    if (A !== 0) parts.push(fmtTerm(A, 'x'));
    if (B !== 0) {
      const termB = fmtTerm(Math.abs(B), 'y');
      parts.push(parts.length ? (B > 0 ? `+ ${termB}` : `- ${termB}`) : fmtTerm(B, 'y'));
    }
    if (C !== 0) {
      parts.push(parts.length ? (C > 0 ? `+ ${C}` : `- ${Math.abs(C)}`) : String(C));
    }
    return `${parts.join(' ') || '0'} = 0`;
  }
  function fmtPolyQuadratic(a, b, c, varSym) {
    const v = varSym || 'x';
    const parts = [];
    if (a !== 0) parts.push(fmtTerm(a, `${v}^2`));
    if (b !== 0) {
      const absB = fmtTerm(Math.abs(b), v);
      parts.push(parts.length ? (b > 0 ? `+ ${absB}` : `- ${absB}`) : fmtTerm(b, v));
    }
    if (c !== 0) {
      parts.push(parts.length ? (c > 0 ? `+ ${c}` : `- ${Math.abs(c)}`) : String(c));
    }
    return parts.join(' ') || '0';
  }
  function fmtParen(n) {
    return n < 0 ? `(${n})` : String(n);
  }
  function stripTex(str) {
    if (typeof U.stripTexForCanvas === 'function') {
      return U.stripTexForCanvas(str);
    }
    return String(str || '')
      .replace(/\$/g, '')
      .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '$1/$2')
      .replace(/\\sqrt\{([^}]+)\}/g, '√$1')
      .replace(/\\binom\{([^}]+)\}\{([^}]+)\}/g, '($1,$2)')
      .replace(/\\overrightarrow\{([^}]+)\}/g, '$1')
      .replace(/\\mathbf\{([^}]+)\}/g, '$1')
      .replace(/\\pi/g, 'π')
      .replace(/\\theta/g, 'θ')
      .replace(/\\sigma/g, 'σ')
      .replace(/\\mu/g, 'μ')
      .replace(/\\times/g, '×')
      .replace(/\\div/g, '÷')
      .replace(/\\le/g, '≤')
      .replace(/\\ge/g, '≥')
      .replace(/\\ne/g, '≠')
      .replace(/\\circ/g, '°')
      .replace(/\^2/g, '²')
      .replace(/\^3/g, '³')
      .replace(/\\/g, '');
  }
  function buildTrapChoices(correct, traps, rng, lang) {
    const clean = [];
    const seen = new Set([String(correct)]);
    for (let i = 0; i < traps.length; i++) {
      const s = String(traps[i]);
      if (s && !seen.has(s)) {
        seen.add(s);
        clean.push(s);
      }
    }
    return makeChoices(String(correct), clean, rng, lang || 'en');
  }
  function smartNumChoices(ans, step, rng, suffix) {
    const suf = suffix || '';
    const v = cleanZero(ans, 4);
    const s = Math.max(0.05, Math.abs(step || 1));
    const fmt = (x) => `$${cleanZero(x, 4)}${suf}$`;
    const candidates = [
      v + s, v - s, v + s * 2, v - s * 2, -v, v * 2, v / 2, v + s * 3, v - s * 3
    ].filter((x) => Number.isFinite(x) && Math.abs(x - v) > 1e-6);
    const traps = candidates.map(fmt);
    return buildTrapChoices(fmt(v), traps, rng, 'en');
  }
  function isChoiceRound(s) {
    return Boolean(s && s.round && s.round.inputType === 'choice');
  }
  function isBossRound(s) {
    return Boolean(s && Number(s.level) === 11);
  }
  function getTime(s) {
    return (s && (s.t !== undefined ? s.t : s.time)) || 0;
  }
  function readBossState(s) {
    const boss = (s && s.boss) || null;
    const hpFrac = s && s.bossHpFrac !== undefined
      ? s.bossHpFrac
      : (boss && boss.maxHp ? boss.hp / Math.max(1, boss.maxHp) : 1);
    const chargeFrac = s && s.bossCharge !== undefined
      ? s.bossCharge
      : (boss && boss.charge !== undefined ? boss.charge : 0);
    const hitFlash = (s && s.bossHitFlash) || 0;
    const phase = (s && s.bossPhase) || (hpFrac < 0.4 ? 2 : 1);
    return {
      hpFrac: Math.max(0, Math.min(1, hpFrac)),
      chargeFrac: Math.max(0, Math.min(1, chargeFrac)),
      hitFlash,
      phase
    };
  }
  function clampTargets(rawPts, w, h, shape) {
    const r = Math.round(Math.max(19, Math.min(31, Math.min(w, h) * 0.082)));
    const minX = r + 20;
    const maxX = w - r - 20;
    const minY = Math.max(66, Math.min(h * 0.34, 68 + r * 0.45));
    const maxY = Math.max(minY + 4, h - 22 - r * 0.45);
    return rawPts.map((pt, idx) => ({
      idx,
      x: Math.round(Math.max(minX, Math.min(maxX, pt.x))),
      y: Math.round(Math.max(minY, Math.min(maxY, pt.y))),
      r: pt.r ? Math.round(Math.max(18, Math.min(32, pt.r))) : r,
      shape: pt.shape || shape
    }));
  }
  function safeWorldBg(ctx, w, h, t, theme, opts) {
    if (draw && typeof draw.worldBg === 'function') {
      draw.worldBg(ctx, w, h, t, theme, opts);
      return;
    }
    if (draw && typeof draw.arcadeBg === 'function') {
      draw.arcadeBg(ctx, w, h, t, opts.accent, opts.fever);
    } else {
      ctx.fillStyle = '#0c1426';
      ctx.fillRect(0, 0, w, h);
    }
  }
  function safeBossEntity(ctx, x, y, r, opts) {
    if (draw && typeof draw.bossEntity === 'function') {
      draw.bossEntity(ctx, x, y, r, opts);
      return;
    }
    ctx.save();
    const tt = opts.t || 0;
    const acc = opts.phase === 2 ? '#f43f5e' : (opts.accent || '#fbbf24');
    if (typeof ctx.createRadialGradient === 'function') {
      const g = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 1.85);
      g.addColorStop(0, acc + '66');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r * 1.85, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = acc;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const ang = tt * 0.9 + (i * Math.PI) / 4;
      const rr = i % 2 === 0 ? r : r * 0.72;
      const px = x + Math.cos(ang) * rr;
      const py = y + Math.sin(ang) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = opts.hitFlash > 0.1 ? '#ffffff' : 'rgba(15,23,42,0.88)';
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = acc;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  function safeGaugeArc(ctx, cx, cy, r, frac, color, label, valText) {
    if (draw && typeof draw.gaugeArc === 'function') {
      draw.gaugeArc(ctx, cx, cy, r, frac, color, label, valText);
      return;
    }
    const f = Math.max(0, Math.min(1, frac));
    ctx.save();
    ctx.fillStyle = 'rgba(7, 13, 28, 0.78)';
    ctx.beginPath();
    ctx.arc(cx, cy, r + 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(148,163,184,0.28)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI * 0.78, Math.PI * 2.22);
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI * 0.78, Math.PI * (0.78 + 1.44 * f));
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 11px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(valText, cx, cy + 1);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 9px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(label, cx, cy + r * 0.7);
    ctx.restore();
  }
  function safeTelegraph(ctx, x, y, w, h, chargeFrac, color) {
    if (chargeFrac <= 0.04) return;
    if (draw && typeof draw.telegraphZone === 'function') {
      draw.telegraphZone(ctx, x, y, w, h, chargeFrac, color);
      return;
    }
    ctx.save();
    ctx.strokeStyle = color || '#ff4a2e';
    ctx.fillStyle = 'rgba(255,74,46,' + (0.08 + 0.22 * chargeFrac).toFixed(2) + ')';
    ctx.lineWidth = 2;
    ctx.fillRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h);
    ctx.restore();
  }
  function drawLinkBeams(ctx, ox, oy, targets, color, alpha) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.globalAlpha = alpha || 0.22;
    ctx.lineWidth = 1.2;
    if (typeof ctx.setLineDash === 'function') ctx.setLineDash([4, 6]);
    for (let i = 0; i < targets.length; i++) {
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(targets[i].x, targets[i].y);
      ctx.stroke();
    }
    if (typeof ctx.setLineDash === 'function') ctx.setLineDash([]);
    ctx.restore();
  }
  function drawDrone(ctx, x, y, angle, color, t) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    // Thruster flame
    const flicker = 7 + Math.sin(t * 28) * 3;
    ctx.fillStyle = '#38bdf8';
    ctx.globalAlpha = 0.75;
    ctx.beginPath();
    ctx.moveTo(-11, -3.5);
    ctx.lineTo(-11 - flicker, 0);
    ctx.lineTo(-11, 3.5);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
    // Wings / body
    ctx.fillStyle = color;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(13, 0);
    ctx.lineTo(-6, -9);
    ctx.lineTo(-11, -4);
    ctx.lineTo(-8, 0);
    ctx.lineTo(-11, 4);
    ctx.lineTo(-6, 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Cockpit
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(3, 0, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // =========================================================================
  // GAME 4: vector-navigator (Form 4, f4-c6..f4-c9) — Tactical Neon Radar
  // =========================================================================
  function vectorLayoutTargets(w, h, s) {
    const compact = w < 480;
    const raw = compact
      ? [
          { x: w * 0.65, y: h * 0.34 },
          { x: w * 0.87, y: h * 0.39 },
          { x: w * 0.65, y: h * 0.69 },
          { x: w * 0.87, y: h * 0.74 }
        ]
      : [
          { x: w * 0.68, y: h * 0.34 },
          { x: w * 0.87, y: h * 0.38 },
          { x: w * 0.67, y: h * 0.71 },
          { x: w * 0.86, y: h * 0.75 }
        ];
    return clampTargets(raw, w, h, 'beacon');
  }

  function vectorLaunchOrigin(w, h, s) {
    return { x: isChoiceRound(s) ? w * 0.32 : w * 0.5, y: h * 0.57 };
  }

  function drawVectorRadar(ctx, w, h, s, lang, isDark) {
    const v = s.visual || {};
    const t = getTime(s);
    const ap = s.actionPhase || 0;
    const fever = Boolean(s.fever);
    const choiceMode = isChoiceRound(s);
    const bossMode = isBossRound(s);
    const accent = fever ? '#f59e0b' : (bossMode ? '#f43f5e' : '#2dd4bf');
    safeWorldBg(ctx, w, h, t, 'radar', {
      accent,
      fever,
      hyper: Boolean(s.hyper),
      frozen: Boolean(s.frozen),
      bossPhase: bossMode ? readBossState(s).phase : 0
    });

    const ox = choiceMode ? w * 0.32 : w * 0.5;
    const oy = h * 0.57;
    const maxR = Math.min(choiceMode ? w * 0.25 : w * 0.34, h * 0.39);
    const sc = Math.max(10, maxR / 5.2);

    // Subtle telemetry lines toward choice beacons
    if (choiceMode) {
      drawLinkBeams(ctx, ox, oy, vectorLayoutTargets(w, h, s), accent, 0.16);
    }

    // Radar concentric rings + bearing ticks + rotating phosphor sweep fan
    ctx.save();
    for (let r = 1; r <= 3; r++) {
      ctx.strokeStyle = `rgba(45,212,191,${0.25 - r * 0.05})`;
      ctx.lineWidth = r === 3 ? 1.5 : 1.1;
      ctx.beginPath();
      ctx.arc(ox, oy, (maxR * r) / 3, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let deg = 0; deg < 360; deg += 30) {
      const a = (deg * Math.PI) / 180;
      ctx.strokeStyle = deg % 90 === 0 ? 'rgba(45,212,191,0.34)' : 'rgba(148,163,184,0.18)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(ox + Math.cos(a) * (maxR - 6), oy + Math.sin(a) * (maxR - 6));
      ctx.lineTo(ox + Math.cos(a) * (maxR + 3), oy + Math.sin(a) * (maxR + 3));
      ctx.stroke();
    }
    const sweepAng = t * (fever ? 2.6 : 1.35);
    ctx.fillStyle = fever ? 'rgba(251,191,36,0.13)' : 'rgba(45,212,191,0.13)';
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.arc(ox, oy, maxR, sweepAng - 0.52, sweepAng);
    ctx.closePath();
    ctx.fill();
    draw.neonLine(ctx, (c) => {
      c.moveTo(ox, oy);
      c.lineTo(ox + Math.cos(sweepAng) * maxR, oy + Math.sin(sweepAng) * maxR);
    }, accent, 1.8, 0.24);
    ctx.restore();

    draw.grid(ctx, choiceMode ? w * 0.58 : w, h, ox, oy, sc, 'rgba(148,163,184,0.08)');
    draw.axes(ctx, choiceMode ? w * 0.58 : w, h, ox, oy, 'rgba(203,213,225,0.45)');

    const toX = (x) => ox + x * sc;
    const toY = (y) => oy - y * sc;

    if (v.kind === 'poly' && Array.isArray(v.pts)) {
      const pulse = 0.16 + 0.08 * Math.sin(t * 3.5);
      ctx.save();
      ctx.fillStyle = `rgba(45,212,191,${pulse.toFixed(2)})`;
      ctx.beginPath();
      v.pts.forEach((p, i) => (i === 0 ? ctx.moveTo(toX(p[0]), toY(p[1])) : ctx.lineTo(toX(p[0]), toY(p[1]))));
      ctx.closePath();
      ctx.fill();
      draw.neonLine(ctx, (c) => {
        v.pts.forEach((p, i) => (i === 0 ? c.moveTo(toX(p[0]), toY(p[1])) : c.lineTo(toX(p[0]), toY(p[1]))));
        c.closePath();
      }, '#2dd4bf', 2.4, 0.28);
      // Scanline sweeping through polygon
      const scanU = 0.5 + 0.5 * Math.sin(t * 2.2);
      const minPx = Math.min(...v.pts.map((p) => toX(p[0])));
      const maxPx = Math.max(...v.pts.map((p) => toX(p[0])));
      const sx = minPx + (maxPx - minPx) * scanU;
      ctx.strokeStyle = 'rgba(251,191,36,0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(sx, oy - maxR * 0.85);
      ctx.lineTo(sx, oy + maxR * 0.85);
      ctx.stroke();
      v.pts.forEach((p, i) => {
        const lbl = p[2] || String.fromCharCode(65 + i);
        draw.glowOrb(ctx, toX(p[0]), toY(p[1]), 8, i === 2 ? '#38bdf8' : '#f59e0b', lbl);
      });
      ctx.restore();
    } else if (v.kind === 'vec' && v.vec) {
      const [vx, vy] = v.vec;
      const hasV2 = Array.isArray(v.vec2);
      const [wx, wy] = hasV2 ? v.vec2 : [0, 0];
      const ex = hasV2 ? vx + wx : vx;
      const ey = hasV2 ? vy + wy : vy;

      // Vector parallelogram ghost trails
      if (hasV2) {
        ctx.save();
        if (typeof ctx.setLineDash === 'function') ctx.setLineDash([5, 5]);
        ctx.strokeStyle = 'rgba(56,189,248,0.42)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(toX(wx), toY(wy));
        ctx.lineTo(toX(ex), toY(ey));
        ctx.moveTo(toX(vx), toY(vy));
        ctx.lineTo(toX(ex), toY(ey));
        ctx.stroke();
        if (typeof ctx.setLineDash === 'function') ctx.setLineDash([]);
        ctx.restore();
        draw.arrow(ctx, toX(0), toY(0), toX(wx), toY(wy), 'rgba(251,191,36,0.65)', 2);
      }

      draw.energyBeam(ctx, toX(0), toY(0), toX(vx), toY(vy), '#2dd4bf', t, 1);
      draw.arrow(ctx, toX(0), toY(0), toX(vx), toY(vy), '#2dd4bf', 2.8);
      if (hasV2) {
        draw.energyBeam(ctx, toX(vx), toY(vy), toX(ex), toY(ey), '#fbbf24', t + 0.3, 1);
        draw.arrow(ctx, toX(vx), toY(vy), toX(ex), toY(ey), '#fbbf24', 2.4);
        draw.energyBeam(ctx, toX(0), toY(0), toX(ex), toY(ey), '#34d399', t + 0.6, 1);
        draw.arrow(ctx, toX(0), toY(0), toX(ex), toY(ey), '#34d399', 2.6);
      }

      // Rescue Drone banking along heading toward waypoint
      const du = s.answered ? Math.min(1, ap * 1.15) : (0.18 + 0.72 * (0.5 + 0.5 * Math.sin(t * 1.65)));
      const dx = toX(ex * du);
      const dy = toY(ey * du);
      const heading = Math.atan2(-(ey || 0.01), ex || 0.01);
      drawDrone(ctx, dx, dy, heading, fever ? '#fbbf24' : '#38bdf8', t);
      draw.glowOrb(ctx, toX(ex), toY(ey), 6.5 + Math.sin(t * 6) * 1.5, '#34d399', '');
    } else if (v.kind === 'tri') {
      const A = [ox - maxR * 0.85, oy + maxR * 0.55];
      const B = [ox + maxR * 0.85, oy + maxR * 0.55];
      const C = [ox + maxR * 0.12, oy - maxR * 0.76];
      ctx.save();
      ctx.fillStyle = 'rgba(56,189,248,0.16)';
      ctx.beginPath();
      ctx.moveTo(A[0], A[1]);
      ctx.lineTo(B[0], B[1]);
      ctx.lineTo(C[0], C[1]);
      ctx.closePath();
      ctx.fill();
      // Glowing triangulation angle arc at C / A
      const angStart = Math.atan2(A[1] - C[1], A[0] - C[0]);
      const angEnd = Math.atan2(B[1] - C[1], B[0] - C[0]);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(C[0], C[1], 24 + Math.sin(t * 3) * 2, Math.min(angStart, angEnd), Math.max(angStart, angEnd));
      ctx.stroke();
      draw.neonLine(ctx, (c) => {
        c.moveTo(A[0], A[1]);
        c.lineTo(B[0], B[1]);
        c.lineTo(C[0], C[1]);
        c.closePath();
      }, '#38bdf8', 2.5, 0.28);
      draw.glowOrb(ctx, A[0], A[1], 7, '#2dd4bf', 'A');
      draw.glowOrb(ctx, B[0], B[1], 7, '#fbbf24', 'B');
      draw.glowOrb(ctx, C[0], C[1], 7, '#34d399', 'C');
      ctx.fillStyle = '#f8fafc';
      ctx.font = '800 12px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(stripTex(v.la || 'a'), (B[0] + C[0]) / 2 + 18, (B[1] + C[1]) / 2 - 4);
      ctx.fillText(stripTex(v.lb || 'b'), (A[0] + C[0]) / 2 - 20, (A[1] + C[1]) / 2 - 4);
      ctx.fillText(stripTex(v.lc || 'c'), (A[0] + B[0]) / 2, A[1] + 18);
      if (v.angleLabel) {
        ctx.fillStyle = '#fde68a';
        ctx.fillText(stripTex(v.angleLabel), C[0] - 2, C[1] + 40);
      }
      ctx.restore();
    } else if (v.p1 && v.p2) {
      const [x1, y1] = v.p1;
      const [x2, y2] = v.p2;
      draw.energyBeam(ctx, toX(x1), toY(y1), toX(x2), toY(y2), '#38bdf8', t, 1);
      if (v.perp) {
        const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
        const dx = x2 - x1, dy = y2 - y1;
        const len = Math.hypot(dx, dy) || 1;
        const nx = (-dy / len) * 3.5, ny = (dx / len) * 3.5;
        ctx.save();
        if (typeof ctx.setLineDash === 'function') ctx.setLineDash([5, 4]);
        draw.neonLine(ctx, (c) => {
          c.moveTo(toX(mx - nx), toY(my - ny));
          c.lineTo(toX(mx + nx), toY(my + ny));
        }, '#f59e0b', 2, 0.22);
        if (typeof ctx.setLineDash === 'function') ctx.setLineDash([]);
        ctx.restore();
      }
      if (v.linearDots) {
        for (let k = -2; k <= 2; k++) {
          const px = k * 1.1;
          const py = (y2 - y1) / ((x2 - x1) || 1) * px + 0.3 * Math.sin(k * 2.1);
          draw.glowOrb(ctx, toX(px), toY(py), 4.5, '#34d399', '');
        }
      }
      if (v.circle) {
        const cxC = v.center ? toX(v.center[0]) : toX(0);
        const cyC = v.center ? toY(v.center[1]) : toY(0);
        const cr = v.circle * sc;
        ctx.save();
        if (typeof ctx.setLineDash === 'function') ctx.setLineDash([6, 5]);
        draw.neonLine(ctx, (c) => { c.arc(cxC, cyC, cr, 0, Math.PI * 2); }, '#fbbf24', 1.8, 0.22);
        if (typeof ctx.setLineDash === 'function') ctx.setLineDash([]);
        const rAng = t * 1.4;
        drawDrone(ctx, cxC + Math.cos(rAng) * cr, cyC - Math.sin(rAng) * cr, -rAng - Math.PI / 2, '#fbbf24', t);
        ctx.restore();
      }
      if (v.ratioPt) {
        draw.glowOrb(ctx, toX(v.ratioPt[0]), toY(v.ratioPt[1]), 6.5, '#f43f5e', 'P');
      }
      draw.glowOrb(ctx, toX(x1), toY(y1), 8, '#34d399', 'A');
      draw.glowOrb(ctx, toX(x2), toY(y2), 8, '#fbbf24', 'B');
      ctx.save();
      ctx.fillStyle = '#f8fafc';
      ctx.font = '800 11px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(v.l1 || `(${cleanZero(x1, 1)},${cleanZero(y1, 1)})`, toX(x1) + 10, toY(y1) - 10);
      ctx.fillText(v.l2 || `(${cleanZero(x2, 1)},${cleanZero(y2, 1)})`, toX(x2) + 10, toY(y2) - 10);
      ctx.restore();
    }

    // Level 11 Boss Typhoon Command Radar
    if (bossMode) {
      const bs = readBossState(s);
      const bx = choiceMode ? w * 0.44 : w * 0.78;
      const by = choiceMode ? h * 0.29 : h * 0.36;
      const br = Math.min(34, Math.min(w, h) * 0.095);
      safeTelegraph(ctx, bx - br * 1.4, by - br * 1.4, br * 2.8, br * 2.8, bs.chargeFrac, '#ff4a2e');
      // Swirling typhoon arcs
      ctx.save();
      ctx.strokeStyle = 'rgba(244,63,94,0.45)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        const a0 = t * (2.2 + bs.phase * 0.6) + (i * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.arc(bx, by, br + 10 + i * 5, a0, a0 + 1.15);
        ctx.stroke();
      }
      ctx.restore();
      safeBossEntity(ctx, bx, by, br, {
        hpFrac: bs.hpFrac,
        phase: bs.phase,
        hitFlash: bs.hitFlash,
        chargeFrac: bs.chargeFrac,
        t,
        accent: '#2dd4bf',
        style: 'radar'
      });
    }

    draw.hudTag(ctx, stripTex(v.badge || 'RADAR GRID'), 14, 14, accent);
  }

  const PYTH_TRIPLES = [
    [3, 4, 5], [4, 3, 5], [6, 8, 10], [8, 6, 10], [5, 12, 13], [12, 5, 13], [8, 15, 17]
  ];

  const vectorLevels = [
    {
      num: 1,
      title: { bm: 'Kecerunan & Jarak', en: 'Gradient & Distance' },
      generate(mode, rng) {
        if (mode === 'easy') {
          const [bx, by, mag] = rng.pick([[3, 4, 5], [4, 3, 5], [6, 8, 10], [8, 6, 10]]);
          const x1 = rng.int(-2, 2);
          const y1 = rng.int(-2, 2);
          const x2 = x1 + bx;
          const y2 = y1 + by;
          const askDist = rng.next() > 0.4;
          const ans = askDist ? mag : cleanZero(by / bx, 2);
          const ch = askDist
            ? smartNumChoices(mag, 1, rng)
            : buildTrapChoices(
                `$${fmtFracTex(by, bx)}$`,
                [`$${fmtFracTex(bx, by)}$`, `$-${fmtFracTex(by, bx)}$`, `$${fmtFracTex(by + 1, bx)}$`],
                rng, 'en'
              );
          return {
            chapId: 'f4-c7',
            errorCode: 'K',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Diberi $A(${x1}, ${y1})$ dan $B(${x2}, ${y2})$. Cari ${askDist ? 'jarak $AB$' : 'kecerunan garis $AB$'}.`,
              en: `Given $A(${x1}, ${y1})$ and $B(${x2}, ${y2})$. Find the ${askDist ? 'distance $AB$' : 'gradient of line $AB$'}.`
            },
            hint: {
              bm: askDist ? 'Guna $\\sqrt{(x_2-x_1)^2 + (y_2-y_1)^2}$.' : 'Guna $m = \\frac{y_2-y_1}{x_2-x_1}$.',
              en: askDist ? 'Use $\\sqrt{(x_2-x_1)^2 + (y_2-y_1)^2}$.' : 'Use $m = \\frac{y_2-y_1}{x_2-x_1}$.'
            },
            explain: {
              bm: askDist
                ? `$AB = \\sqrt{(${x2}-${fmtParen(x1)})^2 + (${y2}-${fmtParen(y1)})^2} = \\sqrt{${bx * bx + by * by}} = ${mag}$.`
                : `$m = \\frac{${y2}-${fmtParen(y1)}}{${x2}-${fmtParen(x1)}} = ${fmtFracTex(by, bx)}$.`,
              en: askDist
                ? `$AB = \\sqrt{(${x2}-${fmtParen(x1)})^2 + (${y2}-${fmtParen(y1)})^2} = \\sqrt{${bx * bx + by * by}} = ${mag}$.`
                : `$m = \\frac{${y2}-${fmtParen(y1)}}{${x2}-${fmtParen(x1)}} = ${fmtFracTex(by, bx)}$.`
            },
            visual: { p1: [x1 * 0.5, y1 * 0.5], p2: [x2 * 0.45, y2 * 0.45], l1: `A(${x1},${y1})`, l2: `B(${x2},${y2})`, badge: askDist ? 'Distance AB' : 'Gradient m' }
          };
        }
        const [tx, ty, mag] = rng.pick(PYTH_TRIPLES);
        const sx = rng.pick([-1, 1]);
        const sy = rng.pick([-1, 1]);
        const dx = sx * tx;
        const dy = sy * ty;
        const x1 = rng.int(-4, 3);
        const y1 = rng.int(-4, 3);
        const x2 = x1 + dx;
        const y2 = y1 + dy;
        const askDist = mode === 'hard' ? true : rng.next() > 0.35;
        if (askDist) {
          const ch = smartNumChoices(mag, 2, rng);
          return {
            chapId: 'f4-c7',
            errorCode: 'K',
            inputType: mode === 'hard' ? 'number' : 'choice',
            options: mode === 'hard' ? undefined : ch.options,
            answer: mode === 'hard' ? mag : ch.answer,
            tol: 0.05,
            prompt: {
              bm: `Diberi $A(${x1}, ${y1})$ dan $B(${x2}, ${y2})$. Kira jarak tepat $AB$.`,
              en: `Given $A(${x1}, ${y1})$ and $B(${x2}, ${y2})$. Compute the exact distance $AB$.`
            },
            hint: {
              bm: 'Pastikan tanda negatif pada $\\Delta x$ atau $\\Delta y$ dikuasa duakan dengan betul.',
              en: 'Make sure negative signs in $\\Delta x$ or $\\Delta y$ become positive after squaring.'
            },
            explain: {
              bm: `$AB = \\sqrt{(${dx})^2 + (${dy})^2} = \\sqrt{${dx * dx} + ${dy * dy}} = \\sqrt{${mag * mag}} = ${mag}$.`,
              en: `$AB = \\sqrt{(${dx})^2 + (${dy})^2} = \\sqrt{${dx * dx} + ${dy * dy}} = \\sqrt{${mag * mag}} = ${mag}$.`
            },
            visual: { p1: [Math.max(-4, Math.min(4, x1 * 0.4)), Math.max(-4, Math.min(4, y1 * 0.4))], p2: [Math.max(-4, Math.min(4, x2 * 0.3)), Math.max(-4, Math.min(4, y2 * 0.3))], l1: `A(${x1},${y1})`, l2: `B(${x2},${y2})`, badge: 'Distance AB' }
          };
        }
        const mFrac = fmtFracTex(dy, dx);
        const ch = buildTrapChoices(
          `$${mFrac}$`,
          [`$${fmtFracTex(-dy, dx)}$`, `$${fmtFracTex(dx, dy)}$`, `$${fmtFracTex(-dx, dy)}$`],
          rng, 'en'
        );
        return {
          chapId: 'f4-c7',
          errorCode: 'K',
          inputType: 'choice',
          options: ch.options,
          answer: ch.answer,
          prompt: {
            bm: `Kira kecerunan garis yang menyambungkan $A(${x1}, ${y1})$ dan $B(${x2}, ${y2})$.`,
            en: `Calculate the gradient of the line joining $A(${x1}, ${y1})$ and $B(${x2}, ${y2})$.`
          },
          hint: {
            bm: 'Guna $m = \\frac{y_2-y_1}{x_2-x_1}$ dan jaga tanda negatif.',
            en: 'Use $m = \\frac{y_2-y_1}{x_2-x_1}$ and track the negative signs carefully.'
          },
          explain: {
            bm: `$m = \\frac{${y2} - ${fmtParen(y1)}}{${x2} - ${fmtParen(x1)}} = \\frac{${dy}}{${dx}} = ${mFrac}$.`,
            en: `$m = \\frac{${y2} - ${fmtParen(y1)}}{${x2} - ${fmtParen(x1)}} = \\frac{${dy}}{${dx}} = ${mFrac}$.`
          },
          visual: { p1: [Math.max(-4, Math.min(4, x1 * 0.4)), Math.max(-4, Math.min(4, y1 * 0.4))], p2: [Math.max(-4, Math.min(4, x2 * 0.3)), Math.max(-4, Math.min(4, y2 * 0.3))], l1: `A(${x1},${y1})`, l2: `B(${x2},${y2})`, badge: 'Gradient m' }
        };
      }
    },
    {
      num: 2,
      title: { bm: 'Titik Tengah & Nisbah m:n', en: 'Midpoint & Ratio m:n' },
      generate(mode, rng) {
        if (mode === 'easy') {
          const x1 = rng.int(-4, 2);
          const y1 = rng.int(-4, 2);
          const kx = rng.int(1, 3);
          const ky = rng.int(1, 3);
          const x2 = x1 + 2 * kx;
          const y2 = y1 + 2 * ky;
          const mx = (x1 + x2) / 2;
          const my = (y1 + y2) / 2;
          const ch = buildTrapChoices(
            `$(${mx}, ${my})$`,
            [`$(${my}, ${mx})$`, `$(${kx}, ${ky})$`, `$(${mx + 1}, ${my - 1})$`],
            rng, 'en'
          );
          return {
            chapId: 'f4-c7',
            errorCode: 'K',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Cari titik tengah bagi segmen $A(${x1}, ${y1})$ dan $B(${x2}, ${y2})$.`,
              en: `Find the midpoint of segment $A(${x1}, ${y1})$ and $B(${x2}, ${y2})$.`
            },
            hint: {
              bm: 'Puratakan kedua-dua koordinat: $\\left(\\frac{x_1+x_2}{2}, \\frac{y_1+y_2}{2}\\right)$.',
              en: 'Average both coordinates: $\\left(\\frac{x_1+x_2}{2}, \\frac{y_1+y_2}{2}\\right)$.'
            },
            explain: {
              bm: `$M = \\left(\\frac{${x1}+${x2}}{2}, \\frac{${y1}+${y2}}{2}\\right) = (${mx}, ${my})$.`,
              en: `$M = \\left(\\frac{${x1}+${x2}}{2}, \\frac{${y1}+${y2}}{2}\\right) = (${mx}, ${my})$.`
            },
            visual: { p1: [x1 * 0.6, y1 * 0.6], p2: [x2 * 0.6, y2 * 0.6], ratioPt: [mx * 0.6, my * 0.6], l1: `A(${x1},${y1})`, l2: `B(${x2},${y2})`, badge: 'Midpoint M' }
          };
        }
        const [m, n] = mode === 'medium'
          ? rng.pick([[1, 2], [2, 1], [1, 3], [3, 1]])
          : rng.pick([[2, 3], [3, 2], [1, 3], [3, 1]]);
        const sum = m + n;
        const sx = rng.pick([-1, 1]) * rng.int(1, 2);
        const sy = rng.pick([-1, 1]) * rng.int(1, 2);
        const x1 = rng.int(-3, 2);
        const y1 = rng.int(-3, 2);
        const x2 = x1 + sum * sx;
        const y2 = y1 + sum * sy;
        const px = (n * x1 + m * x2) / sum;
        const py = (n * y1 + m * y2) / sum;
        const trapX = (m * x1 + n * x2) / sum;
        const trapY = (m * y1 + n * y2) / sum;

        if (mode === 'hard' && rng.next() > 0.45) {
          // Reverse find x-coordinate of B given A, P, ratio m:n
          const ch = smartNumChoices(x2, 2, rng);
          return {
            chapId: 'f4-c7',
            errorCode: 'K',
            inputType: 'number',
            answer: x2,
            tol: 0.05,
            prompt: {
              bm: `Titik $P(${px}, ${py})$ membahagi $A(${x1}, ${y1})$ dan $B(h, ${y2})$ dalam nisbah $AP:PB = ${m}:${n}$. Cari nilai $h$.`,
              en: `Point $P(${px}, ${py})$ divides $A(${x1}, ${y1})$ and $B(h, ${y2})$ in the ratio $AP:PB = ${m}:${n}$. Find $h$.`
            },
            hint: {
              bm: `Guna $${px} = \\frac{${n}(${x1}) + ${m}h}{${sum}}$ dan selesaikan untuk $h$.`,
              en: `Use $${px} = \\frac{${n}(${x1}) + ${m}h}{${sum}}$ and solve for $h$.`
            },
            explain: {
              bm: `$${px} \\times ${sum} = ${n * x1} + ${m}h \\Rightarrow ${m}h = ${px * sum - n * x1} \\Rightarrow h = ${x2}$.`,
              en: `$${px} \\times ${sum} = ${n * x1} + ${m}h \\Rightarrow ${m}h = ${px * sum - n * x1} \\Rightarrow h = ${x2}$.`
            },
            visual: { p1: [Math.max(-4, x1 * 0.4), Math.max(-4, y1 * 0.4)], p2: [Math.min(4, x2 * 0.4), Math.min(4, y2 * 0.4)], ratioPt: [px * 0.4, py * 0.4], badge: `Ratio ${m}:${n}` }
          };
        }

        const ch = buildTrapChoices(
          `$(${px}, ${py})$`,
          [`$(${cleanZero(trapX, 1)}, ${cleanZero(trapY, 1)})$`, `$(${py}, ${px})$`, `$(${(x1 + x2) / 2}, ${(y1 + y2) / 2})$`],
          rng, 'en'
        );
        return {
          chapId: 'f4-c7',
          errorCode: 'K',
          inputType: 'choice',
          options: ch.options,
          answer: ch.answer,
          prompt: {
            bm: `Titik $P$ membahagi $A(${x1}, ${y1})$ dan $B(${x2}, ${y2})$ dalam nisbah $AP:PB = ${m}:${n}$. Cari koordinat $P$.`,
            en: `Point $P$ divides $A(${x1}, ${y1})$ and $B(${x2}, ${y2})$ in the ratio $AP:PB = ${m}:${n}$. Find $P$.`
          },
          hint: {
            bm: `Darab silang pemberat: $P = \\frac{${n}A + ${m}B}{${m} + ${n}}$.`,
            en: `Cross-multiply weights: $P = \\frac{${n}A + ${m}B}{${m} + ${n}}$.`
          },
          explain: {
            bm: `$P = \\left(\\frac{${n}(${x1})+${m}(${x2})}{${sum}}, \\frac{${n}(${y1})+${m}(${y2})}{${sum}}\\right) = (${px}, ${py})$.`,
            en: `$P = \\left(\\frac{${n}(${x1})+${m}(${x2})}{${sum}}, \\frac{${n}(${y1})+${m}(${y2})}{${sum}}\\right) = (${px}, ${py})$.`
          },
          visual: { p1: [Math.max(-4, x1 * 0.45), Math.max(-4, y1 * 0.45)], p2: [Math.min(4, x2 * 0.45), Math.min(4, y2 * 0.45)], ratioPt: [px * 0.45, py * 0.45], badge: `Ratio ${m}:${n}` }
        };
      }
    },
    {
      num: 3,
      title: { bm: 'Selari & Serenjang', en: 'Parallel & Perpendicular' },
      generate(mode, rng) {
        if (mode === 'easy') {
          const [mn, md] = rng.pick([[2, 1], [-2, 1], [3, 1], [-3, 1], [4, 1], [1, 2], [-1, 2], [2, 3], [-3, 4]]);
          const m1Tex = fmtFracTex(mn, md);
          const m2Tex = fmtFracTex(-md, mn);
          const ch = buildTrapChoices(
            `$${m2Tex}$`,
            [`$${fmtFracTex(md, mn)}$`, `$${fmtFracTex(-mn, md)}$`, `$${m1Tex}$`],
            rng, 'en'
          );
          return {
            chapId: 'f4-c7',
            errorCode: 'P',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Garis $L_1$ mempunyai kecerunan $m_1 = ${m1Tex}$. Apakah kecerunan $m_2$ yang **serenjang** dengan $L_1$?`,
              en: `Line $L_1$ has gradient $m_1 = ${m1Tex}$. What gradient $m_2$ is **perpendicular** to $L_1$?`
            },
            hint: {
              bm: 'Syarat serenjang: $m_1 m_2 = -1$ (songsangkan dan tukar tanda).',
              en: 'Perpendicular rule: $m_1 m_2 = -1$ (flip and negate).'
            },
            explain: {
              bm: `$m_2 = -\\frac{1}{m_1} = ${m2Tex}$ supaya $(${m1Tex})(${m2Tex}) = -1$.`,
              en: `$m_2 = -\\frac{1}{m_1} = ${m2Tex}$ so $(${m1Tex})(${m2Tex}) = -1$.`
            },
            visual: { p1: [-2.5, -2.5 * Math.min(1.2, Math.abs(mn / md))], p2: [2.5, 2.5 * Math.min(1.2, Math.abs(mn / md))], perp: true, badge: 'm₁m₂ = -1' }
          };
        }
        if (mode === 'medium') {
          const [mn, md] = rng.pick([[1, 2], [-1, 2], [1, 3], [-1, 3], [2, 1], [-2, 1]]);
          const m1Tex = fmtFracTex(mn, md);
          const m2Num = -md;
          const m2Den = mn;
          const x0 = rng.int(-2, 3, true);
          const y0 = rng.int(-3, 4);
          // c = y0 - m2*x0
          const cNum = y0 * m2Den - m2Num * x0;
          const eq = fmtLinEq(m2Num, m2Den, cNum, m2Den);
          const trap1 = fmtLinEq(mn, md, y0 * md - mn * x0, md); // parallel instead
          const trap2 = fmtLinEq(-m2Num, m2Den, y0 * m2Den + m2Num * x0, m2Den); // missing minus
          const trap3 = fmtLinEq(m2Num, m2Den, y0 * m2Den + m2Num * x0, m2Den); // sign error on c
          const ch = buildTrapChoices(`$${eq}$`, [`$${trap1}$`, `$${trap2}$`, `$${trap3}$`], rng, 'en');
          const c0 = rng.int(-3, 5);
          return {
            chapId: 'f4-c7',
            errorCode: 'P',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Cari persamaan garis lurus yang **serenjang** dengan $${fmtLinEq(mn, md, c0, 1)}$ dan melalui titik $(${x0}, ${y0})$.`,
              en: `Find the equation of the line **perpendicular** to $${fmtLinEq(mn, md, c0, 1)}$ passing through $(${x0}, ${y0})$.`
            },
            hint: {
              bm: `Kecerunan serenjang $m_2 = ${fmtFracTex(m2Num, m2Den)}$. Guna $y - y_0 = m_2(x - x_0)$.`,
              en: `Perpendicular gradient $m_2 = ${fmtFracTex(m2Num, m2Den)}$. Use $y - y_0 = m_2(x - x_0)$.`
            },
            explain: {
              bm: `$m_2 = ${fmtFracTex(m2Num, m2Den)}$. Gantikan $(${x0}, ${y0})$ ke $y - ${fmtParen(y0)} = ${fmtFracTex(m2Num, m2Den)}(x - ${fmtParen(x0)}) \\Rightarrow ${eq}$.`,
              en: `$m_2 = ${fmtFracTex(m2Num, m2Den)}$. Substitute $(${x0}, ${y0})$ into $y - ${fmtParen(y0)} = ${fmtFracTex(m2Num, m2Den)}(x - ${fmtParen(x0)}) \\Rightarrow ${eq}$.`
            },
            visual: { p1: [-2.5, -2], p2: [2.5, 2], perp: true, badge: 'Perp Line' }
          };
        }
        // Hard: perpendicular bisector of AB with clean integer midpoint and integer m2
        const [stepX, stepY] = rng.pick([[2, 1], [2, -1], [4, 2], [1, 2], [-1, 2], [3, 1], [-3, 1]]);
        const mx = rng.int(-2, 3);
        const my = rng.int(-2, 3);
        const x1 = mx - stepX, y1 = my - stepY;
        const x2 = mx + stepX, y2 = my + stepY;
        // m1 = stepY/stepX -> m2 = -stepX/stepY
        const m2Num = -stepX, m2Den = stepY;
        const cNum = my * m2Den - m2Num * mx;
        const eq = fmtLinEq(m2Num, m2Den, cNum, m2Den);
        const trap1 = fmtLinEq(stepY, stepX, my * stepX - stepY * mx, stepX); // uses m1
        const trap2 = fmtLinEq(stepX, stepY, my * stepY - stepX * mx, stepY); // misses minus
        const trap3 = fmtLinEq(m2Num, m2Den, my * m2Den + m2Num * mx, m2Den); // c sign error
        const ch = buildTrapChoices(`$${eq}$`, [`$${trap1}$`, `$${trap2}$`, `$${trap3}$`], rng, 'en');
        return {
          chapId: 'f4-c7',
          errorCode: 'P',
          inputType: 'choice',
          options: ch.options,
          answer: ch.answer,
          prompt: {
            bm: `Cari persamaan **pembahagi dua sama serenjang** bagi $A(${x1}, ${y1})$ dan $B(${x2}, ${y2})$.`,
            en: `Find the **perpendicular bisector** of $A(${x1}, ${y1})$ and $B(${x2}, ${y2})$.`
          },
          hint: {
            bm: 'Langkah 1: Cari titik tengah $M$. Langkah 2: Cari $m_2 = -1/m_{AB}$.',
            en: 'Step 1: Find midpoint $M$. Step 2: Find $m_2 = -1/m_{AB}$.'
          },
          explain: {
            bm: `$M = (${mx}, ${my})$, $m_{AB} = ${fmtFracTex(stepY, stepX)} \\Rightarrow m_2 = ${fmtFracTex(m2Num, m2Den)}$. Jadi $${eq}$.`,
            en: `$M = (${mx}, ${my})$, $m_{AB} = ${fmtFracTex(stepY, stepX)} \\Rightarrow m_2 = ${fmtFracTex(m2Num, m2Den)}$. Thus $${eq}$.`
          },
          visual: { p1: [x1 * 0.55, y1 * 0.55], p2: [x2 * 0.55, y2 * 0.55], ratioPt: [mx * 0.55, my * 0.55], perp: true, badge: 'Perp Bisector' }
        };
      }
    },
    {
      num: 4,
      title: { bm: 'Luas Tali Kasut (Shoelace)', en: 'Shoelace Area' },
      generate(mode, rng) {
        if (mode === 'easy') {
          const b = rng.pick([4, 6, 8]);
          const hT = rng.int(3, 7);
          const u = rng.int(1, b - 1);
          const ans = 0.5 * b * hT;
          const ch = buildTrapChoices(
            `$${ans}$`,
            [`$${b * hT}$`, `$${ans + b}$`, `$${Math.max(2, ans - 2)}$`],
            rng, 'en'
          );
          return {
            chapId: 'f4-c7',
            errorCode: 'K',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Cari luas segi tiga dengan bucu $(0, 0)$, $(${b}, 0)$ dan $(${u}, ${hT})$.`,
              en: `Find the area of the triangle with vertices $(0, 0)$, $(${b}, 0)$, and $(${u}, ${hT})$.`
            },
            hint: {
              bm: 'Guna $\\frac{1}{2} \\times \\text{tapak} \\times \\text{tinggi}$ atau rumus tali kasut.',
              en: 'Use $\\frac{1}{2} \\times \\text{base} \\times \\text{height}$ or the shoelace formula.'
            },
            explain: {
              bm: `$\\text{Area} = \\frac{1}{2}|${b} \\times ${hT}| = ${ans}$ unit$^2$.`,
              en: `Area $= \\frac{1}{2}|${b} \\times ${hT}| = ${ans}$ units$^2$.`
            },
            visual: { kind: 'poly', pts: [[-2.5, -1.5, 'A'], [2.5, -1.5, 'B'], [-0.6 + (u / b) * 2.5, 2.2, 'C']], badge: 'Shoelace Area' }
          };
        }
        if (mode === 'medium') {
          const x1 = rng.int(-2, 1), y1 = rng.int(-2, 1);
          const x2 = x1 + rng.int(3, 5), y2 = y1 + rng.int(-1, 2);
          const x3 = x1 + rng.int(0, 3), y3 = y1 + rng.int(3, 5);
          const det = Math.abs(x1 * (y2 - y3) + x2 * (y3 - y1) + x3 * (y1 - y2));
          const ans = cleanZero(0.5 * det, 1);
          const ch = buildTrapChoices(
            `$${ans}$`,
            [`$${det}$`, `$${cleanZero(ans + 2, 1)}$`, `$${cleanZero(Math.max(1, ans - 2), 1)}$`],
            rng, 'en'
          );
          return {
            chapId: 'f4-c7',
            errorCode: 'K',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Guna rumus tali kasut untuk mencari luas segi tiga $A(${x1}, ${y1})$, $B(${x2}, ${y2})$ dan $C(${x3}, ${y3})$.`,
              en: `Use the shoelace formula to find the area of triangle $A(${x1}, ${y1})$, $B(${x2}, ${y2})$, and $C(${x3}, ${y3})$.`
            },
            hint: {
              bm: 'Jangan lupa darab $\\frac{1}{2}$ selepas mengambil nilai mutlak $|(x_1y_2 + x_2y_3 + x_3y_1) - (y_1x_2 + y_2x_3 + y_3x_1)|$.',
              en: 'Do not forget the $\\frac{1}{2}$ factor after taking $|(x_1y_2 + x_2y_3 + x_3y_1) - (y_1x_2 + y_2x_3 + y_3x_1)|$.'
            },
            explain: {
              bm: `$|\\text{det}| = |(${x1})(${y2}-${fmtParen(y3)}) + (${x2})(${y3}-${fmtParen(y1)}) + (${x3})(${y1}-${fmtParen(y2)})| = ${det}$. Maka luas $= \\frac{1}{2}(${det}) = ${ans}$.`,
              en: `$|\\text{det}| = |(${x1})(${y2}-${fmtParen(y3)}) + (${x2})(${y3}-${fmtParen(y1)}) + (${x3})(${y1}-${fmtParen(y2)})| = ${det}$. So area $= \\frac{1}{2}(${det}) = ${ans}$.`
            },
            visual: { kind: 'poly', pts: [[x1 * 0.6, y1 * 0.6, 'A'], [x2 * 0.6, y2 * 0.6, 'B'], [x3 * 0.6, y3 * 0.6, 'C']], badge: 'Shoelace Scan' }
          };
        }
        // Hard: find positive k given A(0,0), B(x2, 0), C(x3, k) or A(0,0), B(2,1), C(4, k)
        const x2 = rng.int(2, 4);
        const y2 = rng.int(1, 2);
        const x3 = rng.int(1, 3);
        const kVal = rng.int(4, 9);
        const det = Math.abs(x2 * kVal - x3 * y2);
        const area = cleanZero(0.5 * det, 1);
        return {
          chapId: 'f4-c7',
          errorCode: 'K',
          inputType: 'number',
          answer: kVal,
          tol: 0.05,
          prompt: {
            bm: `Diberi $A(0, 0)$, $B(${x2}, ${y2})$ dan $C(${x3}, k)$ dengan $k > ${Math.ceil((x3 * y2) / x2)}$. Jika luas segi tiga ialah $${area}$ unit$^2$, cari nilai $k$.`,
            en: `Given $A(0, 0)$, $B(${x2}, ${y2})$, and $C(${x3}, k)$ with $k > ${Math.ceil((x3 * y2) / x2)}$. If the triangle area is $${area}$ units$^2$, find $k$.`
          },
          hint: {
            bm: `Guna $\\frac{1}{2}|${x2}k - ${x3 * y2}| = ${area} \\Rightarrow ${x2}k - ${x3 * y2} = ${det}$.`,
            en: `Use $\\frac{1}{2}|${x2}k - ${x3 * y2}| = ${area} \\Rightarrow ${x2}k - ${x3 * y2} = ${det}$.`
          },
          explain: {
            bm: `$${x2}k - ${x3 * y2} = 2(${area}) = ${det} \\Rightarrow ${x2}k = ${det + x3 * y2} \\Rightarrow k = ${kVal}$.`,
            en: `$${x2}k - ${x3 * y2} = 2(${area}) = ${det} \\Rightarrow ${x2}k = ${det + x3 * y2} \\Rightarrow k = ${kVal}$.`
          },
          visual: { kind: 'poly', pts: [[-1.5, -1.5, 'A'], [x2 * 0.65 - 1, y2 * 0.65 - 1, 'B'], [x3 * 0.65 - 1, 2.3, 'C']], badge: 'Find k' }
        };
      }
    },
    {
      num: 5,
      title: { bm: 'Lokus Bulatan & Pembahagi', en: 'Circle & Bisector Locus' },
      generate(mode, rng) {
        if (mode === 'easy') {
          const r = rng.int(2, 7);
          const ch = buildTrapChoices(
            `$x^2 + y^2 = ${r * r}$`,
            [`$x^2 + y^2 = ${r}$`, `$x^2 - y^2 = ${r * r}$`, `$x + y = ${r}$`],
            rng, 'en'
          );
          return {
            chapId: 'f4-c7',
            errorCode: 'P',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Titik $P(x, y)$ sentiasa berjarak $${r}$ unit dari asalan $(0, 0)$. Pilih persamaan lokus $P$.`,
              en: `Point $P(x, y)$ remains $${r}$ units from the origin $(0, 0)$. Choose the locus equation of $P$.`
            },
            hint: {
              bm: 'Guna $\\sqrt{x^2 + y^2} = r$, kemudian kuasa duakan kedua-dua belah.',
              en: 'Use $\\sqrt{x^2 + y^2} = r$, then square both sides.'
            },
            explain: {
              bm: `Lokus ialah bulatan berpusat di $(0,0)$: $x^2 + y^2 = ${r}^2 = ${r * r}$.`,
              en: `The locus is a circle centered at $(0,0)$: $x^2 + y^2 = ${r}^2 = ${r * r}$.`
            },
            visual: { p1: [0, 0], p2: [Math.min(3.5, r * 0.6), 0], circle: Math.min(3.5, r * 0.6), badge: `Locus r=${r}` }
          };
        }
        if (mode === 'medium') {
          const h = rng.int(-4, 4, true);
          const k = rng.int(-4, 4, true);
          const r = rng.int(2, 6);
          const fmtFactor = (v, s) => v > 0 ? `(${s} - ${v})^2` : `(${s} + ${Math.abs(v)})^2`;
          const fmtWrong = (v, s) => v > 0 ? `(${s} + ${v})^2` : `(${s} - ${Math.abs(v)})^2`;
          const correct = `$${fmtFactor(h, 'x')} + ${fmtFactor(k, 'y')} = ${r * r}$`;
          const ch = buildTrapChoices(
            correct,
            [
              `$${fmtWrong(h, 'x')} + ${fmtWrong(k, 'y')} = ${r * r}$`,
              `$${fmtFactor(h, 'x')} + ${fmtFactor(k, 'y')} = ${r}$`,
              `$${fmtFactor(k, 'x')} + ${fmtFactor(h, 'y')} = ${r * r}$`
            ],
            rng, 'en'
          );
          return {
            chapId: 'f4-c7',
            errorCode: 'P',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Titik $P(x, y)$ bergerak pada jarak tetap $${r}$ unit dari pusat $C(${h}, ${k})$. Pilih persamaan lokus $P$.`,
              en: `Point $P(x, y)$ stays at fixed distance $${r}$ units from center $C(${h}, ${k})$. Choose the locus equation of $P$.`
            },
            hint: {
              bm: 'Guna $(x - h)^2 + (y - k)^2 = r^2$ (perhatikan tanda $h$ dan $k$).',
              en: 'Use $(x - h)^2 + (y - k)^2 = r^2$ (watch the signs of $h$ and $k$).'
            },
            explain: {
              bm: `Jarak $PC = ${r} \\Rightarrow ${correct.replace(/\$/g, '')}$.`,
              en: `Distance $PC = ${r} \\Rightarrow ${correct.replace(/\$/g, '')}$.`
            },
            visual: { p1: [h * 0.4, k * 0.4], p2: [h * 0.4 + 2.2, k * 0.4], center: [h * 0.4, k * 0.4], circle: 2.2, l1: `C(${h},${k})`, badge: `Center (${h},${k})` }
          };
        }
        // Hard: PA = PB perpendicular bisector locus
        const x1 = rng.int(-3, 1), y1 = rng.int(-2, 2);
        const x2 = x1 + rng.pick([2, 4]), y2 = y1 + rng.pick([-2, 2, 4]);
        // (x-x1)^2 + (y-y1)^2 = (x-x2)^2 + (y-y2)^2
        // 2(x2 - x1)x + 2(y2 - y1)y + (x1^2+y1^2 - x2^2-y2^2) = 0
        const A = 2 * (x2 - x1);
        const B = 2 * (y2 - y1);
        const C = x1 * x1 + y1 * y1 - x2 * x2 - y2 * y2;
        const correct = `$${fmtStdLine(A, B, C)}$`;
        const ch = buildTrapChoices(
          correct,
          [
            `$${fmtStdLine(A, -B, C)}$`,
            `$${fmtStdLine(A, B, -C)}$`,
            `$${fmtStdLine(B, A, C)}$`
          ],
          rng, 'en'
        );
        return {
          chapId: 'f4-c7',
          errorCode: 'P',
          inputType: 'choice',
          options: ch.options,
          answer: ch.answer,
          prompt: {
            bm: `Titik $P(x, y)$ sentiasa sama jarak dari $A(${x1}, ${y1})$ dan $B(${x2}, ${y2})$, iaitu $PA = PB$. Pilih persamaan lokus $P$.`,
            en: `Point $P(x, y)$ is always equidistant from $A(${x1}, ${y1})$ and $B(${x2}, ${y2})$, so $PA = PB$. Choose the locus equation of $P$.`
          },
          hint: {
            bm: 'Kembangkan $(x-x_1)^2+(y-y_1)^2 = (x-x_2)^2+(y-y_2)^2$ dan hapuskan sebutan $x^2, y^2$.',
            en: 'Expand $(x-x_1)^2+(y-y_1)^2 = (x-x_2)^2+(y-y_2)^2$ and cancel the $x^2, y^2$ terms.'
          },
          explain: {
            bm: `Permudahkan $PA^2 = PB^2 \\Rightarrow ${fmtStdLine(A, B, C)}$ (pembahagi dua sama serenjang bagi $AB$).`,
            en: `Simplifying $PA^2 = PB^2$ gives $${fmtStdLine(A, B, C)}$ (the perpendicular bisector of $AB$).`
          },
          visual: { p1: [x1 * 0.6, y1 * 0.6], p2: [x2 * 0.6, y2 * 0.6], perp: true, l1: `A(${x1},${y1})`, l2: `B(${x2},${y2})`, badge: 'Locus PA = PB' }
        };
      }
    },
    {
      num: 6,
      title: { bm: 'Hukum Linear Y = mX + C', en: 'Linear Law Y = mX + C' },
      generate(mode, rng) {
        if (mode === 'easy') {
          const m = rng.int(2, 6) * rng.pick([-1, 1]);
          const c = rng.int(1, 8);
          const askM = rng.next() > 0.35;
          const ans = askM ? m : c;
          const ch = smartNumChoices(ans, 1, rng);
          return {
            chapId: 'f4-c6',
            errorCode: 'P',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Hubungan $y = ${m}x^2 + ${c}$ diplot sebagai $Y = y$ melawan $X = x^2$. Apakah ${askM ? 'kecerunan' : 'pintasan-$Y$'} graf garis lurus?`,
              en: `The relation $y = ${m}x^2 + ${c}$ is plotted as $Y = y$ against $X = x^2$. What is the straight-line ${askM ? 'gradient' : '$Y$-intercept'}?`
            },
            hint: {
              bm: 'Bandingkan terus dengan bentuk piawai $Y = mX + C$.',
              en: 'Compare directly with standard form $Y = mX + C$.'
            },
            explain: {
              bm: `$Y = ${m}X + ${c}$, maka kecerunan $m = ${m}$ dan pintasan-$Y$, $C = ${c}$.`,
              en: `$Y = ${m}X + ${c}$, so gradient $m = ${m}$ and $Y$-intercept $C = ${c}$.`
            },
            visual: { p1: [-2.8, -2], p2: [2.8, 2.2], linearDots: true, badge: 'Y = mX + C' }
          };
        }
        if (mode === 'medium') {
          const p = rng.int(2, 6);
          const q = rng.int(3, 9);
          const askForm = rng.next() > 0.45;
          if (askForm) {
            const ch = buildTrapChoices(
              `$xy = ${p}x^2 + ${q}$`,
              [`$y = ${p}x^2 + ${q}$`, `$\\frac{y}{x} = ${p}x + ${q}$`, `$xy = ${p}x + ${q}$`],
              rng, 'en'
            );
            return {
              chapId: 'f4-c6',
              errorCode: 'P',
              inputType: 'choice',
              options: ch.options,
              answer: ch.answer,
              prompt: {
                bm: `Tukarkan $y = ${p}x + \\frac{${q}}{x}$ kepada bentuk linear apabila paksi-$Y$ ialah $xy$ dan paksi-$X$ ialah $x^2$.`,
                en: `Linearize $y = ${p}x + \\frac{${q}}{x}$ with vertical axis $xy$ and horizontal axis $x^2$.`
              },
              hint: {
                bm: 'Darab semua sebutan dengan $x$ untuk menghapuskan penyebut.',
                en: 'Multiply every term by $x$ to clear the denominator.'
              },
              explain: {
                bm: `Darab dengan $x$: $xy = ${p}x^2 + ${q}$, sepadan dengan $Y = ${p}X + ${q}$.`,
                en: `Multiply by $x$: $xy = ${p}x^2 + ${q}$, matching $Y = ${p}X + ${q}$.`
              },
              visual: { p1: [-2.5, -1.8], p2: [2.5, 2.3], linearDots: true, badge: 'xy = px² + q' }
            };
          }
          const ch = smartNumChoices(p, 1, rng);
          return {
            chapId: 'f4-c6',
            errorCode: 'P',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Bagi $y = ${p}x + \\frac{${q}}{x}$, graf $xy$ melawan $x^2$ dilukis. Cari kecerunan garis lurus itu.`,
              en: `For $y = ${p}x + \\frac{${q}}{x}$, a graph of $xy$ against $x^2$ is drawn. Find its straight-line gradient.`
            },
            hint: {
              bm: 'Darab dengan $x$: $xy = px^2 + q$, maka kecerunan ialah pekali $x^2$.',
              en: 'Multiply by $x$: $xy = px^2 + q$, so gradient is the coefficient of $x^2$.'
            },
            explain: {
              bm: `$xy = ${p}x^2 + ${q} \\Rightarrow Y = ${p}X + ${q}$, jadi kecerunan $m = ${p}$.`,
              en: `$xy = ${p}x^2 + ${q} \\Rightarrow Y = ${p}X + ${q}$, so gradient $m = ${p}$.`
            },
            visual: { p1: [-2.5, -1.8], p2: [2.5, 2.3], linearDots: true, badge: 'Gradient of xy' }
          };
        }
        // Hard: log linearization y = a b^x => lg y = (lg b) x + lg a
        const askSymbol = rng.next() > 0.45;
        if (askSymbol) {
          const isExp = rng.next() > 0.5;
          const ch = isExp
            ? buildTrapChoices(
                '$\\lg y = (\\lg b)x + \\lg a$',
                ['$\\lg y = b\\lg x + \\lg a$', '$\\lg y = (\\lg a)x + \\lg b$', '$\\lg y = a + bx$'],
                rng, 'en'
              )
            : buildTrapChoices(
                '$\\lg y = n\\lg x + \\lg a$',
                ['$\\lg y = (\\lg n)x + \\lg a$', '$\\lg y = (\\lg a)\\lg x + n$', '$\\lg y = ax + n$'],
                rng, 'en'
              );
          return {
            chapId: 'f4-c6',
            errorCode: 'P',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: isExp
                ? 'Tukarkan hubungan $y = ab^x$ kepada bentuk linear menggunakan logaritma asas 10 ($\\lg$).'
                : 'Tukarkan hubungan $y = ax^n$ kepada bentuk linear menggunakan logaritma asas 10 ($\\lg$).',
              en: isExp
                ? 'Convert $y = ab^x$ into linear form using base-10 logarithms ($\\lg$).'
                : 'Convert $y = ax^n$ into linear form using base-10 logarithms ($\\lg$).'
            },
            hint: {
              bm: 'Ambil $\\lg$ pada kedua-dua belah, guna $\\lg(MN)=\\lg M+\\lg N$ dan $\\lg M^k = k\\lg M$.',
              en: 'Take $\\lg$ on both sides, applying $\\lg(MN)=\\lg M+\\lg N$ and $\\lg M^k = k\\lg M$.'
            },
            explain: {
              bm: isExp
                ? '$\\lg y = \\lg(ab^x) = \\lg a + x\\lg b = (\\lg b)x + \\lg a$.'
                : '$\\lg y = \\lg(ax^n) = \\lg a + n\\lg x = n\\lg x + \\lg a$.',
              en: isExp
                ? '$\\lg y = \\lg(ab^x) = \\lg a + x\\lg b = (\\lg b)x + \\lg a$.'
                : '$\\lg y = \\lg(ax^n) = \\lg a + n\\lg x = n\\lg x + \\lg a$.'
            },
            visual: { p1: [-2.8, -2], p2: [2.8, 2.5], linearDots: true, badge: 'Log Linear Law' }
          };
        }
        const cInt = rng.pick([1, 2]);
        const aVal = Math.pow(10, cInt);
        const mInt = rng.pick([1, 2]);
        return {
          chapId: 'f4-c6',
          errorCode: 'K',
          inputType: 'number',
          answer: aVal,
          tol: 0.1,
          prompt: {
            bm: `Hubungan $y = ab^x$ dilinearkan menjadi graf $\\lg y$ melawan $x$ dengan kecerunan $${mInt}$ dan pintasan-$Y$ ialah $${cInt}$. Cari nilai $a$.`,
            en: `The relation $y = ab^x$ is linearized to a graph of $\\lg y$ against $x$ with gradient $${mInt}$ and $Y$-intercept $${cInt}$. Find $a$.`
          },
          hint: {
            bm: 'Pintasan-$Y$ ialah $\\lg a = C$, jadi $a = 10^C$.',
            en: 'The $Y$-intercept is $\\lg a = C$, so $a = 10^C$.'
          },
          explain: {
            bm: `$\\lg a = ${cInt} \\Rightarrow a = 10^{${cInt}} = ${aVal}$.`,
            en: `$\\lg a = ${cInt} \\Rightarrow a = 10^{${cInt}} = ${aVal}$.`
          },
          visual: { p1: [-2.5, -1], p2: [2.5, 2.5], linearDots: true, badge: 'lg y vs x' }
        };
      }
    },
    {
      num: 7,
      title: { bm: 'Magnitud & Vektor Unit', en: 'Magnitude & Unit Vector' },
      generate(mode, rng) {
        if (mode === 'easy') {
          const [tx, ty, mag] = rng.pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17]]);
          const vx = tx * rng.pick([-1, 1]);
          const vy = ty * rng.pick([-1, 1]);
          const ch = smartNumChoices(mag, 1, rng);
          return {
            chapId: 'f4-c8',
            errorCode: 'K',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Hitung magnitud vektor $\\mathbf{v} = ${vx}\\mathbf{i} ${fmtSigned(vy)}\\mathbf{j}$.`,
              en: `Calculate the magnitude of vector $\\mathbf{v} = ${vx}\\mathbf{i} ${fmtSigned(vy)}\\mathbf{j}$.`
            },
            hint: {
              bm: 'Guna $|\\mathbf{v}| = \\sqrt{x^2 + y^2}$.',
              en: 'Use $|\\mathbf{v}| = \\sqrt{x^2 + y^2}$.'
            },
            explain: {
              bm: `$|\\mathbf{v}| = \\sqrt{(${vx})^2 + (${vy})^2} = \\sqrt{${mag * mag}} = ${mag}$.`,
              en: `$|\\mathbf{v}| = \\sqrt{(${vx})^2 + (${vy})^2} = \\sqrt{${mag * mag}} = ${mag}$.`
            },
            visual: { kind: 'vec', vec: [vx * (3 / mag), vy * (3 / mag)], badge: '|v| = ?' }
          };
        }
        if (mode === 'medium') {
          const [tx, ty, mag] = rng.pick([[3, 4, 5], [6, 8, 10], [5, 12, 13]]);
          const vx = tx * rng.pick([-1, 1]);
          const vy = ty * rng.pick([-1, 1]);
          const correct = `$\\frac{1}{${mag}}(${vx}\\mathbf{i} ${fmtSigned(vy)}\\mathbf{j})$`;
          const ch = buildTrapChoices(
            correct,
            [
              `$\\frac{1}{${mag * mag}}(${vx}\\mathbf{i} ${fmtSigned(vy)}\\mathbf{j})$`,
              `$${mag}(${vx}\\mathbf{i} ${fmtSigned(vy)}\\mathbf{j})$`,
              `$\\frac{1}{${Math.abs(vx) + Math.abs(vy)}}(${vx}\\mathbf{i} ${fmtSigned(vy)}\\mathbf{j})$`
            ],
            rng, 'en'
          );
          return {
            chapId: 'f4-c8',
            errorCode: 'K',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Cari vektor unit $\\hat{\\mathbf{v}}$ dalam arah $\\mathbf{v} = ${vx}\\mathbf{i} ${fmtSigned(vy)}\\mathbf{j}$.`,
              en: `Find the unit vector $\\hat{\\mathbf{v}}$ in the direction of $\\mathbf{v} = ${vx}\\mathbf{i} ${fmtSigned(vy)}\\mathbf{j}$.`
            },
            hint: {
              bm: 'Vektor unit ialah $\\hat{\\mathbf{v}} = \\frac{\\mathbf{v}}{|\\mathbf{v}|}$.',
              en: 'The unit vector is $\\hat{\\mathbf{v}} = \\frac{\\mathbf{v}}{|\\mathbf{v}|}$.'
            },
            explain: {
              bm: `$|\\mathbf{v}| = \\sqrt{${vx * vx}+${vy * vy}} = ${mag}$. Maka $\\hat{\\mathbf{v}} = ${correct.replace(/\$/g, '')}$.`,
              en: `$|\\mathbf{v}| = \\sqrt{${vx * vx}+${vy * vy}} = ${mag}$. Thus $\\hat{\\mathbf{v}} = ${correct.replace(/\$/g, '')}$.`
            },
            visual: { kind: 'vec', vec: [vx * (3.2 / mag), vy * (3.2 / mag)], badge: 'Unit Vector' }
          };
        }
        // Hard: |2a - b| engineered to exact Pythagorean triple
        const [rx, ry, mag] = rng.pick([[3, 4, 5], [6, 8, 10], [5, 12, 13]]);
        const ax = rng.int(1, 5), ay = rng.int(-3, 4);
        const bx = 2 * ax - rx;
        const by = 2 * ay - ry;
        return {
          chapId: 'f4-c8',
          errorCode: 'K',
          inputType: 'number',
          answer: mag,
          tol: 0.05,
          prompt: {
            bm: `Diberi $\\mathbf{a} = \\binom{${ax}}{${ay}}$ dan $\\mathbf{b} = \\binom{${bx}}{${by}}$. Hitung $|2\\mathbf{a} - \\mathbf{b}|$.`,
            en: `Given $\\mathbf{a} = \\binom{${ax}}{${ay}}$ and $\\mathbf{b} = \\binom{${bx}}{${by}}$. Compute $|2\\mathbf{a} - \\mathbf{b}|$.`
          },
          hint: {
            bm: 'Kira vektor paduan $2\\mathbf{a} - \\mathbf{b}$ dahulu sebelum mengambil magnitudnya.',
            en: 'Compute the vector $2\\mathbf{a} - \\mathbf{b}$ first, then take its magnitude.'
          },
          explain: {
            bm: `$2\\mathbf{a} - \\mathbf{b} = \\binom{${2 * ax - bx}}{${2 * ay - by}} = \\binom{${rx}}{${ry}} \\Rightarrow |2\\mathbf{a}-\\mathbf{b}| = \\sqrt{${rx * rx}+${ry * ry}} = ${mag}$.`,
            en: `$2\\mathbf{a} - \\mathbf{b} = \\binom{${2 * ax - bx}}{${2 * ay - by}} = \\binom{${rx}}{${ry}} \\Rightarrow |2\\mathbf{a}-\\mathbf{b}| = \\sqrt{${rx * rx}+${ry * ry}} = ${mag}$.`
          },
          visual: { kind: 'vec', vec: [ax * 0.55, ay * 0.55], vec2: [-bx * 0.3, -by * 0.3], badge: '|2a - b|' }
        };
      }
    },
    {
      num: 8,
      title: { bm: 'Tambah / Tolak & Hukum Poligon', en: 'Vector Ops & Polygon Law' },
      generate(mode, rng) {
        const ax = rng.int(-3, 5, true), ay = rng.int(-3, 5, true);
        const bx = rng.int(-3, 5, true), by = rng.int(-3, 5, true);
        if (mode === 'easy') {
          const isAdd = rng.next() > 0.35;
          const rx = isAdd ? ax + bx : ax - bx;
          const ry = isAdd ? ay + by : ay - by;
          const op = isAdd ? '+' : '-';
          const ch = buildTrapChoices(
            `$\\binom{${rx}}{${ry}}$`,
            [`$\\binom{${isAdd ? ax - bx : ax + bx}}{${isAdd ? ay - by : ay + by}}$`, `$\\binom{${ry}}{${rx}}$`, `$\\binom{${rx + 1}}{${ry - 1}}$`],
            rng, 'en'
          );
          return {
            chapId: 'f4-c8',
            errorCode: 'J',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Diberi $\\mathbf{a} = \\binom{${ax}}{${ay}}$ dan $\\mathbf{b} = \\binom{${bx}}{${by}}$. Cari $\\mathbf{a} ${op} \\mathbf{b}$.`,
              en: `Given $\\mathbf{a} = \\binom{${ax}}{${ay}}$ and $\\mathbf{b} = \\binom{${bx}}{${by}}$. Find $\\mathbf{a} ${op} \\mathbf{b}$.`
            },
            hint: {
              bm: `Operasikan komponen-$x$ dengan $x$, dan $y$ dengan $y$ secara berasingan.`,
              en: `Combine the $x$-components together and the $y$-components together.`
            },
            explain: {
              bm: `$\\binom{${ax} ${op} ${fmtParen(bx)}}{${ay} ${op} ${fmtParen(by)}} = \\binom{${rx}}{${ry}}$.`,
              en: `$\\binom{${ax} ${op} ${fmtParen(bx)}}{${ay} ${op} ${fmtParen(by)}} = \\binom{${rx}}{${ry}}$.`
            },
            visual: { kind: 'vec', vec: [ax * 0.55, ay * 0.55], vec2: [(isAdd ? bx : -bx) * 0.55, (isAdd ? by : -by) * 0.55], badge: `a ${op} b` }
          };
        }
        if (mode === 'medium') {
          const rx = bx - ax, ry = by - ay;
          const ch = buildTrapChoices(
            `$\\binom{${rx}}{${ry}}$`,
            [`$\\binom{${ax - bx}}{${ay - by}}$`, `$\\binom{${ax + bx}}{${ay + by}}$`, `$\\binom{${ry}}{${rx}}$`],
            rng, 'en'
          );
          return {
            chapId: 'f4-c8',
            errorCode: 'J',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Diberi vektor kedudukan $\\overrightarrow{OA} = \\binom{${ax}}{${ay}}$ dan $\\overrightarrow{OB} = \\binom{${bx}}{${by}}$. Cari $\\overrightarrow{AB}$.`,
              en: `Given position vectors $\\overrightarrow{OA} = \\binom{${ax}}{${ay}}$ and $\\overrightarrow{OB} = \\binom{${bx}}{${by}}$. Find $\\overrightarrow{AB}$.`
            },
            hint: {
              bm: 'Guna Hukum Segi Tiga: $\\overrightarrow{AB} = \\overrightarrow{OB} - \\overrightarrow{OA} = \\mathbf{b} - \\mathbf{a}$.',
              en: 'Apply the Triangle Law: $\\overrightarrow{AB} = \\overrightarrow{OB} - \\overrightarrow{OA} = \\mathbf{b} - \\mathbf{a}$.'
            },
            explain: {
              bm: `$\\overrightarrow{AB} = \\mathbf{b} - \\mathbf{a} = \\binom{${bx}-${fmtParen(ax)}}{${by}-${fmtParen(ay)}} = \\binom{${rx}}{${ry}}$.`,
              en: `$\\overrightarrow{AB} = \\mathbf{b} - \\mathbf{a} = \\binom{${bx}-${fmtParen(ax)}}{${by}-${fmtParen(ay)}} = \\binom{${rx}}{${ry}}$.`
            },
            visual: { kind: 'vec', vec: [ax * 0.5, ay * 0.5], vec2: [rx * 0.5, ry * 0.5], badge: 'AB = b - a' }
          };
        }
        // Hard: 2a - 3b or 3a - 2b
        const c1 = rng.pick([2, 3]);
        const c2 = c1 === 2 ? 3 : 2;
        const rx = c1 * ax - c2 * bx;
        const ry = c1 * ay - c2 * by;
        const ch = buildTrapChoices(
          `$\\binom{${rx}}{${ry}}$`,
          [
            `$\\binom{${c1 * ax + c2 * bx}}{${c1 * ay + c2 * by}}$`,
            `$\\binom{${c2 * bx - c1 * ax}}{${c2 * by - c1 * ay}}$`,
            `$\\binom{${rx + 1}}{${ry - 1}}$`
          ],
          rng, 'en'
        );
        return {
          chapId: 'f4-c8',
          errorCode: 'J',
          inputType: 'choice',
          options: ch.options,
          answer: ch.answer,
          prompt: {
            bm: `Diberi $\\mathbf{a} = \\binom{${ax}}{${ay}}$ dan $\\mathbf{b} = \\binom{${bx}}{${by}}$. Cari $${c1}\\mathbf{a} - ${c2}\\mathbf{b}$.`,
            en: `Given $\\mathbf{a} = \\binom{${ax}}{${ay}}$ and $\\mathbf{b} = \\binom{${bx}}{${by}}$. Find $${c1}\\mathbf{a} - ${c2}\\mathbf{b}$.`
          },
          hint: {
            bm: `Skalakan $\\mathbf{a}$ dengan $${c1}$ dan $\\mathbf{b}$ dengan $${c2}$ dahulu, kemudian tolak.`,
            en: `Scale $\\mathbf{a}$ by $${c1}$ and $\\mathbf{b}$ by $${c2}$ first, then subtract.`
          },
          explain: {
            bm: `$${c1}\\mathbf{a} - ${c2}\\mathbf{b} = \\binom{${c1 * ax} - ${fmtParen(c2 * bx)}}{${c1 * ay} - ${fmtParen(c2 * by)}} = \\binom{${rx}}{${ry}}$.`,
            en: `$${c1}\\mathbf{a} - ${c2}\\mathbf{b} = \\binom{${c1 * ax} - ${fmtParen(c2 * bx)}}{${c1 * ay} - ${fmtParen(c2 * by)}} = \\binom{${rx}}{${ry}}$.`
          },
          visual: { kind: 'vec', vec: [ax * 0.5, ay * 0.5], vec2: [-bx * 0.5, -by * 0.5], badge: `${c1}a - ${c2}b` }
        };
      }
    },
    {
      num: 9,
      title: { bm: 'Vektor Selari / Segaris', en: 'Parallel / Collinear Vectors' },
      generate(mode, rng) {
        if (mode === 'easy') {
          const k = rng.pick([-3, -2, 2, 3, 4]);
          const ax = rng.int(1, 3), ay = rng.int(2, 4);
          const bx = k * ax;
          const ans = k * ay;
          const ch = smartNumChoices(ans, Math.abs(ay), rng);
          return {
            chapId: 'f4-c8',
            errorCode: 'K',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Vektor $\\mathbf{a} = \\binom{${ax}}{${ay}}$ **selari** dengan $\\mathbf{b} = \\binom{${bx}}{p}$. Cari nilai $p$.`,
              en: `Vector $\\mathbf{a} = \\binom{${ax}}{${ay}}$ is **parallel** to $\\mathbf{b} = \\binom{${bx}}{p}$. Find $p$.`
            },
            hint: {
              bm: 'Vektor selari memenuhi $\\mathbf{b} = k\\mathbf{a}$ dengan faktor $k$ yang sama.',
              en: 'Parallel vectors satisfy $\\mathbf{b} = k\\mathbf{a}$ with a single scalar $k$.'
            },
            explain: {
              bm: `$k = \\frac{${bx}}{${ax}} = ${k} \\Rightarrow p = ${k}(${ay}) = ${ans}$.`,
              en: `$k = \\frac{${bx}}{${ax}} = ${k} \\Rightarrow p = ${k}(${ay}) = ${ans}$.`
            },
            visual: { kind: 'vec', vec: [1.5, 2], vec2: [1.5, 2], badge: 'b = ka' }
          };
        }
        if (mode === 'medium') {
          const [kn, kd] = rng.pick([[3, 2], [-3, 2], [5, 2], [4, 3]]);
          const ax = kd * rng.int(1, 2);
          const ay = kd * rng.int(1, 2);
          const bx = (ax * kn) / kd;
          const ans = (ay * kn) / kd;
          const ch = smartNumChoices(ans, 2, rng);
          return {
            chapId: 'f4-c8',
            errorCode: 'K',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Vektor $\\mathbf{u} = ${ax}\\mathbf{i} + ${ay}\\mathbf{j}$ selari dengan $\\mathbf{v} = ${bx}\\mathbf{i} + p\\mathbf{j}$. Cari nilai $p$.`,
              en: `Vector $\\mathbf{u} = ${ax}\\mathbf{i} + ${ay}\\mathbf{j}$ is parallel to $\\mathbf{v} = ${bx}\\mathbf{i} + p\\mathbf{j}$. Find $p$.`
            },
            hint: {
              bm: 'Bandingkan nisbah komponen: $\\frac{p}{' + ay + '} = \\frac{' + bx + '}{' + ax + '}$.',
              en: 'Match component ratios: $\\frac{p}{' + ay + '} = \\frac{' + bx + '}{' + ax + '}$.'
            },
            explain: {
              bm: `$k = \\frac{${bx}}{${ax}} = ${fmtFracTex(kn, kd)} \\Rightarrow p = (${fmtFracTex(kn, kd)})(${ay}) = ${ans}$.`,
              en: `$k = \\frac{${bx}}{${ax}} = ${fmtFracTex(kn, kd)} \\Rightarrow p = (${fmtFracTex(kn, kd)})(${ay}) = ${ans}$.`
            },
            visual: { kind: 'vec', vec: [1.4, 1.4], vec2: [2.1, 2.1], badge: 'Parallel Ratio' }
          };
        }
        // Hard: collinear points A, B, C ratio AB:BC or solve p
        const [r1, r2] = rng.pick([[1, 2], [2, 3], [3, 2], [1, 3], [3, 1]]);
        const u = rng.int(1, 3), v = rng.int(2, 4);
        const askTotal = rng.next() > 0.5;
        const ch = askTotal
          ? buildTrapChoices(`$${r1}:${r1 + r2}$`, [`$${r1}:${r2}$`, `$${r2}:${r1 + r2}$`, `$${r1 + r2}:${r1}$`], rng, 'en')
          : buildTrapChoices(`$${r1}:${r2}$`, [`$${r1}:${r1 + r2}$`, `$${r2}:${r1}$`, `$${r1 + r2}:${r2}$`], rng, 'en');
        return {
          chapId: 'f4-c8',
          errorCode: 'P',
          inputType: 'choice',
          options: ch.options,
          answer: ch.answer,
          prompt: {
            bm: `Diberi $\\overrightarrow{AB} = ${r1}(${u}\\mathbf{a} + ${v}\\mathbf{b})$ dan $\\overrightarrow{BC} = ${r2}(${u}\\mathbf{a} + ${v}\\mathbf{b})$. Cari nisbah ${askTotal ? '$AB:AC$' : '$AB:BC$'}.`,
            en: `Given $\\overrightarrow{AB} = ${r1}(${u}\\mathbf{a} + ${v}\\mathbf{b})$ and $\\overrightarrow{BC} = ${r2}(${u}\\mathbf{a} + ${v}\\mathbf{b})$. Find the ratio ${askTotal ? '$AB:AC$' : '$AB:BC$'}.`
          },
          hint: {
            bm: askTotal
              ? '$A, B, C$ segaris! Kira $\\overrightarrow{AC} = \\overrightarrow{AB} + \\overrightarrow{BC}$ dahulu.'
              : 'Bandingkan pekali sepunya pada vektor asas yang sama.',
            en: askTotal
              ? '$A, B, C$ are collinear! Compute $\\overrightarrow{AC} = \\overrightarrow{AB} + \\overrightarrow{BC}$ first.'
              : 'Compare the scalar coefficients of the shared base vector.'
          },
          explain: {
            bm: askTotal
              ? `$\\overrightarrow{AC} = (${r1}+${r2})(${u}\\mathbf{a}+${v}\\mathbf{b}) = ${r1 + r2}(${u}\\mathbf{a}+${v}\\mathbf{b})$, maka $AB:AC = ${r1}:${r1 + r2}$.`
              : `Oleh sebab $\\overrightarrow{AB}$ dan $\\overrightarrow{BC}$ selari dan berkongsi $B$, $AB:BC = ${r1}:${r2}$.`,
            en: askTotal
              ? `$\\overrightarrow{AC} = (${r1}+${r2})(${u}\\mathbf{a}+${v}\\mathbf{b}) = ${r1 + r2}(${u}\\mathbf{a}+${v}\\mathbf{b})$, so $AB:AC = ${r1}:${r1 + r2}$.`
              : `Since $\\overrightarrow{AB}$ and $\\overrightarrow{BC}$ are parallel and share $B$, $AB:BC = ${r1}:${r2}$.`
          },
          visual: { kind: 'vec', vec: [r1 * 0.9, r1 * 0.7], vec2: [r2 * 0.9, r2 * 0.7], badge: 'Collinear A-B-C' }
        };
      }
    },
    {
      num: 10,
      title: { bm: 'Petua Sinus, Kosinus & Luas', en: 'Sine, Cosine Rules & Area' },
      generate(mode, rng) {
        if (mode === 'easy') {
          const item = rng.pick([
            { a: 6, b: 6, C: 60, c: 6, cosC: '0.5' },
            { a: 8, b: 8, C: 60, c: 8, cosC: '0.5' },
            { a: 3, b: 5, C: 120, c: 7, cosC: '-0.5' },
            { a: 5, b: 8, C: 60, c: 7, cosC: '0.5' },
            { a: 3, b: 8, C: 60, c: 7, cosC: '0.5' },
            { a: 7, b: 8, C: 120, c: 13, cosC: '-0.5' },
            { a: 3, b: 4, C: 90, c: 5, cosC: '0' },
            { a: 6, b: 8, C: 90, c: 10, cosC: '0' }
          ]);
          const ch = smartNumChoices(item.c, 2, rng);
          return {
            chapId: 'f4-c9',
            errorCode: 'K',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Dalam segi tiga dengan sisi $a = ${item.a}$, $b = ${item.b}$ dan sudut apitan $C = ${item.C}^\\circ$, cari panjang sisi $c$.`,
              en: `In a triangle with sides $a = ${item.a}$, $b = ${item.b}$, and included angle $C = ${item.C}^\\circ$, find side $c$.`
            },
            hint: {
              bm: `Guna Petua Kosinus: $c^2 = a^2 + b^2 - 2ab\\cos ${item.C}^\\circ$ ($\\cos ${item.C}^\\circ = ${item.cosC}$).`,
              en: `Use the Cosine Rule: $c^2 = a^2 + b^2 - 2ab\\cos ${item.C}^\\circ$ ($\\cos ${item.C}^\\circ = ${item.cosC}$).`
            },
            explain: {
              bm: `$c^2 = ${item.a}^2 + ${item.b}^2 - 2(${item.a})(${item.b})(${item.cosC}) = ${item.c * item.c} \\Rightarrow c = ${item.c}$.`,
              en: `$c^2 = ${item.a}^2 + ${item.b}^2 - 2(${item.a})(${item.b})(${item.cosC}) = ${item.c * item.c} \\Rightarrow c = ${item.c}$.`
            },
            visual: { kind: 'tri', la: `a=${item.a}`, lb: `b=${item.b}`, lc: 'c=?', angleLabel: `${item.C}°`, badge: 'Cosine Rule' }
          };
        }
        if (mode === 'medium') {
          const C = rng.pick([30, 90, 150]);
          const sinC = C === 90 ? 1 : 0.5;
          const a = rng.pick([4, 6, 8, 10]);
          const b = rng.pick([5, 6, 7, 9]);
          const ans = cleanZero(0.5 * a * b * sinC, 2);
          const ch = buildTrapChoices(
            `$${ans}$`,
            [`$${a * b * sinC}$`, `$${cleanZero(0.5 * a * b, 2)}$`, `$${cleanZero(ans + a, 2)}$`],
            rng, 'en'
          );
          return {
            chapId: 'f4-c9',
            errorCode: 'K',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Cari luas segi tiga dengan sisi $a = ${a}$ cm, $b = ${b}$ cm dan sudut apitan $C = ${C}^\\circ$.`,
              en: `Find the area of a triangle with sides $a = ${a}$ cm, $b = ${b}$ cm, and included angle $C = ${C}^\\circ$.`
            },
            hint: {
              bm: `Guna $\\text{Area} = \\frac{1}{2}ab\\sin C$ dengan $\\sin ${C}^\\circ = ${sinC}$.`,
              en: `Use $\\text{Area} = \\frac{1}{2}ab\\sin C$ with $\\sin ${C}^\\circ = ${sinC}$.`
            },
            explain: {
              bm: `$\\text{Area} = \\frac{1}{2}(${a})(${b})(${sinC}) = ${ans}$ cm$^2$.`,
              en: `$\\text{Area} = \\frac{1}{2}(${a})(${b})(${sinC}) = ${ans}$ cm$^2$.`
            },
            visual: { kind: 'tri', la: `a=${a}`, lb: `b=${b}`, lc: 'Area=?', angleLabel: `${C}°`, badge: '½ab sin C' }
          };
        }
        // Hard: Sine Rule numeric exact
        const pair = rng.pick([
          { sinA: 0.4, sinB: 0.8, a: rng.int(4, 9), label: '$\\sin A = 0.4, \\sin B = 0.8$' },
          { sinA: 0.5, sinB: 1.0, a: rng.int(3, 10), label: '$A = 30^\\circ, B = 90^\\circ$' },
          { sinA: 0.6, sinB: 0.9, a: rng.pick([4, 6, 8, 10]), label: '$\\sin A = 0.6, \\sin B = 0.9$' },
          { sinA: 0.8, sinB: 0.4, a: rng.pick([6, 8, 10, 12]), label: '$\\sin A = 0.8, \\sin B = 0.4$' }
        ]);
        const b = cleanZero((pair.a * pair.sinB) / pair.sinA, 2);
        return {
          chapId: 'f4-c9',
          errorCode: 'K',
          inputType: 'number',
          answer: b,
          tol: 0.05,
          prompt: {
            bm: `Dalam segi tiga $ABC$, diberi ${pair.label} dan sisi $a = ${pair.a}$ cm. Guna Petua Sinus untuk mencari panjang sisi $b$ (cm).`,
            en: `In triangle $ABC$, given ${pair.label} and side $a = ${pair.a}$ cm. Use the Sine Rule to find side $b$ (cm).`
          },
          hint: {
            bm: 'Guna $\\frac{b}{\\sin B} = \\frac{a}{\\sin A} \\Rightarrow b = \\frac{a\\sin B}{\\sin A}$.',
            en: 'Use $\\frac{b}{\\sin B} = \\frac{a}{\\sin A} \\Rightarrow b = \\frac{a\\sin B}{\\sin A}$.'
          },
          explain: {
            bm: `$b = \\frac{${pair.a} \\times ${pair.sinB}}{${pair.sinA}} = ${b}$ cm.`,
            en: `$b = \\frac{${pair.a} \\times ${pair.sinB}}{${pair.sinA}} = ${b}$ cm.`
          },
          visual: { kind: 'tri', la: `a=${pair.a}`, lb: 'b=?', lc: 'c', badge: 'Sine Rule' }
        };
      }
    },
    {
      num: 11,
      title: { bm: 'BOS: Radar Taufan', en: 'BOSS: Typhoon Radar Rescue' },
      generate(mode, rng) {
        const [tx, ty, mag] = rng.pick([[3, 4, 5], [4, 3, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17]]);
        const sx = rng.pick([-1, 1]);
        const sy = rng.pick([-1, 1]);
        const rx = sx * tx;
        const ry = sy * ty;
        const ax = rng.int(-2, 3);
        const ay = rng.int(-2, 3);
        const wx = rng.int(-3, 3, true);
        const wy = rng.int(-3, 3, true);

        if (mode === 'easy') {
          const bx = ax + rx, by = ay + ry;
          const ch = smartNumChoices(mag, 2, rng);
          return {
            chapId: 'f4-c8',
            errorCode: 'K',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `BOS: Dron penyelamat di $A(${ax}, ${ay})$ menuju sasaran $B(${bx}, ${by})$. Hitung jarak terpendek $|\\overrightarrow{AB}|$.`,
              en: `BOSS: Rescue drone at $A(${ax}, ${ay})$ intercepts target $B(${bx}, ${by})$. Compute the shortest distance $|\\overrightarrow{AB}|$.`
            },
            hint: {
              bm: 'Cari $\\overrightarrow{AB} = B - A$ dahulu, kemudian hitung $\\sqrt{x^2+y^2}$.',
              en: 'Find $\\overrightarrow{AB} = B - A$ first, then compute $\\sqrt{x^2+y^2}$.'
            },
            explain: {
              bm: `$\\overrightarrow{AB} = \\binom{${rx}}{${ry}} \\Rightarrow |\\overrightarrow{AB}| = \\sqrt{${rx * rx}+${ry * ry}} = ${mag}$.`,
              en: `$\\overrightarrow{AB} = \\binom{${rx}}{${ry}} \\Rightarrow |\\overrightarrow{AB}| = \\sqrt{${rx * rx}+${ry * ry}} = ${mag}$.`
            },
            visual: { kind: 'vec', vec: [rx * (3.2 / mag), ry * (3.2 / mag)], badge: 'BOSS: RESCUE' }
          };
        }
        if (mode === 'medium') {
          // Required drone heading vector v = AB - w = (rx, ry), so AB = (rx + wx, ry + wy)
          const bx = ax + rx + wx;
          const by = ay + ry + wy;
          return {
            chapId: 'f4-c8',
            errorCode: 'K',
            inputType: 'number',
            answer: mag,
            tol: 0.05,
            prompt: {
              bm: `BOS: Dron bergerak dari $A(${ax}, ${ay})$ ke $B(${bx}, ${by})$ dengan angin lintang $\\mathbf{w} = \\binom{${wx}}{${wy}}$. Cari magnitud vektor tujahan yang diperlukan $|\\overrightarrow{AB} - \\mathbf{w}|$.`,
              en: `BOSS: Drone travels from $A(${ax}, ${ay})$ to $B(${bx}, ${by})$ under wind drift $\\mathbf{w} = \\binom{${wx}}{${wy}}$. Find the required thrust magnitude $|\\overrightarrow{AB} - \\mathbf{w}|$.`
            },
            hint: {
              bm: 'Kira $\\overrightarrow{AB} = B - A$, kemudian tolak $\\mathbf{w}$ sebelum mengira magnitud.',
              en: 'Compute $\\overrightarrow{AB} = B - A$, subtract $\\mathbf{w}$, then take the magnitude.'
            },
            explain: {
              bm: `$\\overrightarrow{AB} = \\binom{${rx + wx}}{${ry + wy}}$, maka $\\overrightarrow{AB} - \\mathbf{w} = \\binom{${rx}}{${ry}} \\Rightarrow |\\mathbf{v}| = ${mag}$.`,
              en: `$\\overrightarrow{AB} = \\binom{${rx + wx}}{${ry + wy}}$, so $\\overrightarrow{AB} - \\mathbf{w} = \\binom{${rx}}{${ry}} \\Rightarrow |\\mathbf{v}| = ${mag}$.`
            },
            visual: { kind: 'vec', vec: [rx * (2.6 / mag), ry * (2.6 / mag)], vec2: [wx * 0.4, wy * 0.4], badge: 'BOSS: CROSSWIND' }
          };
        }
        // Hard: Resultant interception displacement from A under two wind pulses u + w
        const ux = rx - wx;
        const uy = ry - wy;
        return {
          chapId: 'f4-c8',
          errorCode: 'K',
          inputType: 'number',
          answer: mag,
          tol: 0.05,
          prompt: {
            bm: `BOS: Dari stesen $A(${ax}, ${ay})$, dron menujah $\\mathbf{u} = \\binom{${ux}}{${uy}}$ sambil ditiup angin taufan $\\mathbf{w} = \\binom{${wx}}{${wy}}$. Kira jarak bersih dari $A$ ke kedudukan pintasan $|\\mathbf{u} + \\mathbf{w}|$.`,
            en: `BOSS: From station $A(${ax}, ${ay})$, the drone thrusts $\\mathbf{u} = \\binom{${ux}}{${uy}}$ under typhoon drift $\\mathbf{w} = \\binom{${wx}}{${wy}}$. Find the net interception distance $|\\mathbf{u} + \\mathbf{w}|$ from $A$.`
          },
          hint: {
            bm: 'Tambah $\\mathbf{r} = \\mathbf{u} + \\mathbf{w}$ untuk memperoleh vektor paduan bersih, kemudian kira $|\\mathbf{r}|$.',
            en: 'Add $\\mathbf{r} = \\mathbf{u} + \\mathbf{w}$ for the net resultant displacement, then compute $|\\mathbf{r}|$.'
          },
          explain: {
            bm: `$\\mathbf{r} = \\binom{${ux}+${fmtParen(wx)}}{${uy}+${fmtParen(wy)}} = \\binom{${rx}}{${ry}} \\Rightarrow |\\mathbf{r}| = \\sqrt{${rx * rx}+${ry * ry}} = ${mag}$.`,
            en: `$\\mathbf{r} = \\binom{${ux}+${fmtParen(wx)}}{${uy}+${fmtParen(wy)}} = \\binom{${rx}}{${ry}} \\Rightarrow |\\mathbf{r}| = \\sqrt{${rx * rx}+${ry * ry}} = ${mag}$.`
          },
          visual: { kind: 'vec', vec: [ux * (2.6 / mag), uy * (2.6 / mag)], vec2: [wx * (2.6 / mag), wy * (2.6 / mag)], badge: 'BOSS: INTERCEPT' }
        };
      }
    }
  ];

  G.register({
    id: 'vector-navigator',
    form: 4,
    chapIds: ['f4-c6', 'f4-c7', 'f4-c8', 'f4-c9'],
    icon: '🧭',
    svgIcon: '<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="24" cy="24" r="19" stroke="#2dd4bf" stroke-width="2.5" opacity="0.45"/><circle cx="24" cy="24" r="11" stroke="#2dd4bf" stroke-width="1.8" stroke-dasharray="4 3"/><path d="M24 6v36M6 24h36" stroke="#94a3b8" stroke-width="1.5" opacity="0.5"/><path d="M24 24L36 12" stroke="#fbbf24" stroke-width="3.2" stroke-linecap="round"/><polygon points="37,11 29,13 35,19" fill="#fbbf24"/><circle cx="24" cy="24" r="4" fill="#38bdf8"/></svg>',
    color: '#0f766e',
    accent: '#2dd4bf',
    theme: 'radar',
    zones: [
      { bm: 'Grid Koordinat', en: 'Coordinate Grid' },
      { bm: 'Lokus & Hukum Linear', en: 'Locus & Linear Law' },
      { bm: 'Vektor & Segi Tiga', en: 'Vectors & Triangles' },
      { bm: 'Radar Taufan', en: 'Typhoon Radar' }
    ],
    bossName: { bm: 'Radar Taufan', en: 'Typhoon Command Radar' },
    bossTaunt: { bm: 'Angin lintang menguji ketepatan vektormu!', en: 'Crosswinds will test every vector you plot!' },
    layoutTargets: vectorLayoutTargets,
    launchOrigin: vectorLaunchOrigin,
    pointerToSlider(px, py, w, h, slider) {
      const lo = slider ? slider.min : 0;
      const hi = slider ? slider.max : 10;
      const step = (slider && slider.step) || 0.5;
      const frac = Math.max(0, Math.min(1, (px - w * 0.14) / Math.max(1, w * 0.72)));
      return cleanZero(Math.round((lo + frac * (hi - lo)) / step) * step, 3);
    },
    title: { bm: 'Navigator Vektor & Koordinat', en: 'Vector & Coordinate Navigator' },
    subtitle: { bm: 'Geometri koordinat, hukum linear, vektor & segi tiga.', en: 'Coordinate geometry, linear law, vectors & triangles.' },
    levels: vectorLevels,
    drawScene: drawVectorRadar
  });

  // =========================================================================
  // GAME 5: trig-wave-studio (Form 5, f5-c1, f5-c6) — Neon Synth Oscilloscope
  // =========================================================================
  function trigLayoutTargets(w, h, s) {
    const compact = w < 500;
    const raw = compact
      ? [
          { x: w * 0.15, y: h * 0.77 },
          { x: w * 0.38, y: h * 0.73 },
          { x: w * 0.62, y: h * 0.77 },
          { x: w * 0.85, y: h * 0.73 }
        ]
      : [
          { x: w * 0.44, y: h * 0.77 },
          { x: w * 0.60, y: h * 0.71 },
          { x: w * 0.75, y: h * 0.77 },
          { x: w * 0.90, y: h * 0.71 }
        ];
    return clampTargets(raw, w, h, 'node');
  }

  function trigLaunchOrigin(w, h) {
    return { x: w * 0.21, y: h * 0.54 };
  }

  function trigPointerToSlider(px, py, w, h, slider, visual) {
    const lo = slider ? slider.min : 0.5;
    const hi = slider ? slider.max : 3.5;
    const step = (slider && slider.step) || 0.5;
    if (visual && visual.sliderTarget === 'amp') {
      const oscTop = 64;
      const oscBot = h - 42;
      const oscCy = (oscTop + oscBot) * 0.5;
      const maxSpan = Math.max(24, (oscBot - oscTop) * 0.44);
      const rawAmp = Math.abs(oscCy - py) / maxSpan * hi;
      // Allow horizontal fallback if dragging very close to exact center line
      const blended = Math.abs(oscCy - py) < 6
        ? lo + Math.max(0, Math.min(1, (px - w * 0.38) / Math.max(1, w * 0.55))) * (hi - lo)
        : rawAmp;
      const clamped = Math.max(lo, Math.min(hi, blended));
      return cleanZero(Math.round(clamped / step) * step, 3);
    }
    const cx = w * 0.21;
    const cy = h * 0.54;
    if (Math.hypot(px - cx, py - cy) < Math.min(w * 0.16, h * 0.34)) {
      let deg = (Math.atan2(cy - py, px - cx) * 180) / Math.PI;
      if (deg < 0) deg += 360;
      return cleanZero(Math.max(lo, Math.min(hi, Math.round(deg / step) * step)), 2);
    }
    const frac = Math.max(0, Math.min(1, (px - w * 0.14) / Math.max(1, w * 0.72)));
    return cleanZero(Math.round((lo + frac * (hi - lo)) / step) * step, 3);
  }

  function drawTrigStudio(ctx, w, h, s, lang, isDark) {
    const v = s.visual || {};
    const t = getTime(s);
    const ap = s.actionPhase || 0;
    const fever = Boolean(s.fever);
    const choiceMode = isChoiceRound(s);
    const bossMode = isBossRound(s);
    const accent = fever ? '#f59e0b' : (bossMode ? '#a855f7' : '#22d3ee');
    safeWorldBg(ctx, w, h, t, 'synth', {
      accent,
      fever,
      hyper: Boolean(s.hyper),
      frozen: Boolean(s.frozen),
      bossPhase: bossMode ? readBossState(s).phase : 0
    });

    const compact = w < 500;
    const cx = compact && choiceMode ? w * 0.23 : w * 0.20;
    const cy = compact && choiceMode ? h * 0.42 : h * 0.54;
    const r = Math.min(w * 0.145, compact && choiceMode ? h * 0.22 : h * 0.32);

    // Subtle synth links to harmonic choice nodes
    if (choiceMode) {
      drawLinkBeams(ctx, cx, cy, trigLayoutTargets(w, h, s), accent, 0.14);
    }

    // Unit Circle Rotor with pulsing ASTC quadrant sectors
    const theta = v.theta !== undefined ? v.theta : t * (fever ? 2.1 : 1.25);
    const normAng = ((theta % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const activeQ = normAng < Math.PI / 2 ? 0 : (normAng < Math.PI ? 1 : (normAng < Math.PI * 1.5 ? 2 : 3));

    ctx.save();
    // Active quadrant soft sector highlight
    const qStart = -activeQ * (Math.PI / 2);
    ctx.fillStyle = fever ? 'rgba(251,191,36,0.16)' : 'rgba(34,211,238,0.12)';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, qStart, qStart - Math.PI / 2, true);
    ctx.closePath();
    ctx.fill();

    if (v.sector) {
      if (v.innerR) {
        // Shaded annulus sector
        ctx.fillStyle = 'rgba(251,191,36,0.32)';
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, -theta, true);
        ctx.arc(cx, cy, r * v.innerR, -theta, 0, false);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(251,191,36,0.25)';
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, r, 0, -theta, true);
        ctx.closePath();
        ctx.fill();
      }
      if (v.segment) {
        // Highlight chord for circular segment
        ctx.strokeStyle = '#f43f5e';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx + r, cy);
        ctx.lineTo(cx + Math.cos(theta) * r, cy - Math.sin(theta) * r);
        ctx.stroke();
      }
    }

    draw.neonLine(ctx, (c) => { c.arc(cx, cy, r, 0, Math.PI * 2); }, '#38bdf8', 2.2, 0.24);
    ctx.strokeStyle = 'rgba(203,213,225,0.42)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - r - 12, cy);
    ctx.lineTo(cx + r + 12, cy);
    ctx.moveTo(cx, cy - r - 12);
    ctx.lineTo(cx, cy + r + 12);
    ctx.stroke();

    const qCoords = [[0.46, -0.34, 'A'], [-0.46, -0.34, 'S'], [-0.46, 0.44, 'T'], [0.46, 0.44, 'C']];
    ctx.font = '800 12px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    qCoords.forEach(([qx, qy, lbl], qi) => {
      ctx.fillStyle = qi === activeQ ? '#fde68a' : 'rgba(148,163,184,0.6)';
      ctx.fillText(lbl, cx + qx * r, cy + qy * r);
    });

    const px = cx + Math.cos(theta) * r;
    const py = cy - Math.sin(theta) * r;
    draw.energyBeam(ctx, cx, cy, px, py, '#fbbf24', t, 1);
    draw.glowOrb(ctx, px, py, 7 + (s.answered && s.correct ? Math.sin(ap * Math.PI) * 4 : 0), '#fbbf24', '');

    // Oscilloscope Frame (compact on choice rounds to leave clean rack for 4 Harmonic Nodes)
    const wx0 = choiceMode ? (compact ? w * 0.43 : w * 0.37) : w * 0.39;
    const ww = choiceMode ? (compact ? w * 0.52 : w * 0.58) : w * 0.56;
    const oscTop = choiceMode ? 62 : 52;
    const oscH = choiceMode ? Math.max(92, h * 0.40) : Math.max(120, h - 94);
    const oscCy = oscTop + oscH * 0.5;
    const targetAmp = v.amp !== undefined ? v.amp : 1.5;
    const isSliderAmp = Boolean(s.round && s.round.inputType === 'slider' && v.sliderTarget === 'amp');
    const playerAmp = isSliderAmp ? (s.sliderValue !== undefined ? s.sliderValue : targetAmp) : targetAmp;
    const freq = v.freq || 1;
    const shift = v.shift || 0;
    const absWave = Boolean(v.absWave);
    const isCos = Boolean(v.isCos);
    const signMul = v.signMul || 1;
    const phaseLocked = isSliderAmp && Math.abs(playerAmp - targetAmp) <= 0.25;

    draw.roundRect(ctx, wx0, oscTop, ww, oscH, 14);
    ctx.fillStyle = phaseLocked ? 'rgba(42, 31, 10, 0.78)' : 'rgba(7, 13, 28, 0.76)';
    ctx.fill();
    ctx.strokeStyle = phaseLocked ? '#fbbf24' : 'rgba(34, 211, 238, 0.4)';
    ctx.lineWidth = phaseLocked ? 2.4 : 1.5;
    ctx.stroke();

    // Animated equalizer bars at bottom of oscilloscope
    const nBars = choiceMode ? 12 : 16;
    const barSlot = (ww - 20) / nBars;
    for (let b = 0; b < nBars; b++) {
      const bh = 6 + Math.abs(Math.sin(t * (fever || phaseLocked ? 6 : 3.2) + b * 0.6)) * (oscH * 0.16);
      ctx.fillStyle = phaseLocked || fever ? 'rgba(251,191,36,0.28)' : 'rgba(34,211,238,0.18)';
      ctx.fillRect(wx0 + 10 + b * barSlot, oscTop + oscH - 5 - bh, Math.max(2, barSlot - 4), bh);
    }

    // Center axis line
    ctx.strokeStyle = 'rgba(203,213,225,0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(wx0 + 6, oscCy);
    ctx.lineTo(wx0 + ww - 6, oscCy);
    ctx.stroke();

    const maxVisualY = Math.max(2, Math.abs(targetAmp) + Math.abs(shift) + 0.5);
    const yScale = Math.min(oscH * 0.36 / Math.max(1.5, isSliderAmp ? 3.5 : maxVisualY), 32);

    const evalWave = (u, ampIn, phaseShift) => {
      const raw = isCos
        ? signMul * ampIn * Math.cos(u * Math.PI * 2 * freq + phaseShift)
        : signMul * ampIn * Math.sin(u * Math.PI * 2 * freq + phaseShift);
      return (absWave ? Math.abs(raw) : raw) + shift;
    };

    // Target Ghost Wave on Slider rounds
    if (isSliderAmp) {
      ctx.save();
      if (typeof ctx.setLineDash === 'function') ctx.setLineDash([7, 5]);
      ctx.strokeStyle = 'rgba(251,191,36,0.72)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let i = 0; i <= 72; i++) {
        const u = i / 72;
        const y = oscCy - evalWave(u, targetAmp, t * 1.15) * yScale;
        if (i === 0) ctx.moveTo(wx0 + u * ww, y);
        else ctx.lineTo(wx0 + u * ww, y);
      }
      ctx.stroke();
      if (typeof ctx.setLineDash === 'function') ctx.setLineDash([]);
      ctx.restore();
    }

    // Player Live Wave
    const waveCol = s.answered && s.correct === false ? '#f87171' : (phaseLocked ? '#fbbf24' : '#2dd4bf');
    draw.neonLine(ctx, (c) => {
      for (let i = 0; i <= 80; i++) {
        const u = i / 80;
        const y = oscCy - evalWave(u, playerAmp, t * (fever ? 2.2 : 1.15)) * yScale;
        if (i === 0) c.moveTo(wx0 + u * ww, y);
        else c.lineTo(wx0 + u * ww, y);
      }
    }, waveCol, phaseLocked ? 3.2 : 2.6, phaseLocked ? 0.38 : 0.28);

    // Sync beam from Unit Circle phasor to oscilloscope entry
    if (!compact) {
      ctx.save();
      if (typeof ctx.setLineDash === 'function') ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(251,191,36,0.4)';
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(wx0, Math.max(oscTop + 6, Math.min(oscTop + oscH - 6, oscCy - (py - cy) * -0.5)));
      ctx.stroke();
      if (typeof ctx.setLineDash === 'function') ctx.setLineDash([]);
      ctx.restore();
    }

    if (isSliderAmp) {
      ctx.fillStyle = phaseLocked ? '#fde68a' : '#7dd3fc';
      ctx.font = '800 11px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(phaseLocked ? 'PHASE LOCK!' : `A = ${cleanZero(playerAmp, 2)}`, wx0 + ww - 10, oscTop + 16);
    }

    // Level 11 Boss Harmonic Overlord
    if (bossMode) {
      const bs = readBossState(s);
      const bx = choiceMode ? w * 0.22 : w * 0.85;
      const by = choiceMode ? h * 0.82 : h * 0.30;
      const br = Math.min(30, Math.min(w, h) * 0.088);
      safeTelegraph(ctx, bx - br * 1.4, by - br * 1.4, br * 2.8, br * 2.8, bs.chargeFrac, '#ff4a2e');
      safeBossEntity(ctx, bx, by, br, {
        hpFrac: bs.hpFrac,
        phase: bs.phase,
        hitFlash: bs.hitFlash,
        chargeFrac: bs.chargeFrac,
        t,
        accent: '#a855f7',
        style: 'synth'
      });
    }

    ctx.restore();
    draw.hudTag(ctx, stripTex(v.badge || 'TRIG SYNTH STUDIO'), 14, 14, accent);
  }

  const trigLevels = [
    {
      num: 1,
      title: { bm: 'Darjah ↔ Radian', en: 'Degrees ↔ Radians' },
      generate(mode, rng) {
        const easyPairs = [
          [30, '\\frac{\\pi}{6}'], [45, '\\frac{\\pi}{4}'], [60, '\\frac{\\pi}{3}'],
          [90, '\\frac{\\pi}{2}'], [120, '\\frac{2\\pi}{3}'], [150, '\\frac{5\\pi}{6}'], [180, '\\pi']
        ];
        const reflexPairs = [
          [210, '\\frac{7\\pi}{6}'], [225, '\\frac{5\\pi}{4}'], [240, '\\frac{4\\pi}{3}'],
          [270, '\\frac{3\\pi}{2}'], [300, '\\frac{5\\pi}{3}'], [315, '\\frac{7\\pi}{4}'], [330, '\\frac{11\\pi}{6}']
        ];
        if (mode === 'hard') {
          const [deg, radTex] = rng.pick(reflexPairs.concat([[120, '\\frac{2\\pi}{3}'], [150, '\\frac{5\\pi}{6}']]));
          return {
            chapId: 'f5-c1',
            errorCode: 'P',
            inputType: 'number',
            answer: deg,
            tol: 0.5,
            unit: '°',
            prompt: {
              bm: `Tukarkan $${radTex}$ radian kepada darjah.`,
              en: `Convert $${radTex}$ radians to degrees.`
            },
            hint: {
              bm: 'Darab dengan $\\frac{180^\\circ}{\\pi}$ (gantikan $\\pi = 180^\\circ$).',
              en: 'Multiply by $\\frac{180^\\circ}{\\pi}$ (replace $\\pi$ with $180^\\circ$).'
            },
            explain: {
              bm: `$${radTex} \\times \\frac{180^\\circ}{\\pi} = ${deg}^\\circ$.`,
              en: `$${radTex} \\times \\frac{180^\\circ}{\\pi} = ${deg}^\\circ$.`
            },
            visual: { theta: (deg * Math.PI) / 180, sector: true, badge: 'rad → deg' }
          };
        }
        const pool = mode === 'easy' ? easyPairs : reflexPairs;
        const [deg, radTex] = rng.pick(pool);
        const allTex = pool.map((p) => `$${p[1]}$`).filter((s) => s !== `$${radTex}$`);
        const ch = buildTrapChoices(`$${radTex}$`, rng.shuffle(allTex).slice(0, 3), rng, 'en');
        return {
          chapId: 'f5-c1',
          errorCode: 'P',
          inputType: 'choice',
          options: ch.options,
          answer: ch.answer,
          prompt: {
            bm: `Tukarkan $${deg}^\\circ$ kepada radian dalam sebutan $\\pi$.`,
            en: `Convert $${deg}^\\circ$ to radians in terms of $\\pi$.`
          },
          hint: {
            bm: 'Darab dengan $\\frac{\\pi}{180^\\circ}$.',
            en: 'Multiply by $\\frac{\\pi}{180^\\circ}$.'
          },
          explain: {
            bm: `$${deg}^\\circ \\times \\frac{\\pi}{180^\\circ} = ${radTex}$ rad.`,
            en: `$${deg}^\\circ \\times \\frac{\\pi}{180^\\circ} = ${radTex}$ rad.`
          },
          visual: { theta: (deg * Math.PI) / 180, sector: true, badge: `${deg}° → rad` }
        };
      }
    },
    {
      num: 2,
      title: { bm: 'Panjang Lengkok s = rθ', en: 'Arc Length s = rθ' },
      generate(mode, rng) {
        if (mode === 'easy') {
          const r = rng.int(4, 12);
          const th = rng.pick([0.5, 0.8, 1, 1.2, 1.5, 2]);
          const ans = cleanZero(r * th, 2);
          const ch = smartNumChoices(ans, 2, rng);
          return {
            chapId: 'f5-c1',
            errorCode: 'K',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Bulatan berjejari $r = ${r}$ cm mempunyai sudut $\\theta = ${th}$ rad. Kira panjang lengkok $s$.`,
              en: `A circle of radius $r = ${r}$ cm subtends angle $\\theta = ${th}$ rad. Find arc length $s$.`
            },
            hint: {
              bm: 'Guna $s = r\\theta$ (pastikan $\\theta$ dalam radian).',
              en: 'Use $s = r\\theta$ (ensure $\\theta$ is in radians).'
            },
            explain: {
              bm: `$s = ${r} \\times ${th} = ${ans}$ cm.`,
              en: `$s = ${r} \\times ${th} = ${ans}$ cm.`
            },
            visual: { theta: th, sector: true, badge: 's = rθ' }
          };
        }
        if (mode === 'medium') {
          const r = rng.int(5, 10);
          const th = rng.pick([0.6, 0.8, 1.2, 1.5, 1.6, 2.0]);
          const s = cleanZero(r * th, 2);
          const findTheta = rng.next() > 0.5;
          const ans = findTheta ? th : r;
          const ch = smartNumChoices(ans, findTheta ? 0.3 : 2, rng);
          return {
            chapId: 'f5-c1',
            errorCode: 'K',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: findTheta
              ? { bm: `Lengkok $s = ${s}$ cm dan jejari $r = ${r}$ cm. Cari sudut $\\theta$ (rad).`, en: `Arc length is $s = ${s}$ cm and radius is $r = ${r}$ cm. Find angle $\\theta$ (rad).` }
              : { bm: `Lengkok $s = ${s}$ cm dan sudut $\\theta = ${th}$ rad. Cari jejari $r$ (cm).`, en: `Arc length is $s = ${s}$ cm and angle is $\\theta = ${th}$ rad. Find radius $r$ (cm).` },
            hint: {
              bm: findTheta ? 'Susun semula: $\\theta = \\frac{s}{r}$.' : 'Susun semula: $r = \\frac{s}{\\theta}$.',
              en: findTheta ? 'Rearrange: $\\theta = \\frac{s}{r}$.' : 'Rearrange: $r = \\frac{s}{\\theta}$.'
            },
            explain: {
              bm: findTheta ? `$\\theta = \\frac{${s}}{${r}} = ${th}$ rad.` : `$r = \\frac{${s}}{${th}} = ${r}$ cm.`,
              en: findTheta ? `$\\theta = \\frac{${s}}{${r}} = ${th}$ rad.` : `$r = \\frac{${s}}{${th}} = ${r}$ cm.`
            },
            visual: { theta: th, sector: true, badge: findTheta ? 'Find θ' : 'Find r' }
          };
        }
        // Hard: sector perimeter 2r + r*theta
        const r = rng.int(5, 12);
        const th = rng.pick([0.8, 1.2, 1.4, 1.5, 1.8, 2.0]);
        const sLen = cleanZero(r * th, 2);
        const perim = cleanZero(2 * r + sLen, 2);
        return {
          chapId: 'f5-c1',
          errorCode: 'K',
          inputType: 'number',
          answer: perim,
          tol: 0.05,
          unit: 'cm',
          prompt: {
            bm: `Sektor berjejari $r = ${r}$ cm mempunyai sudut $\\theta = ${th}$ rad. Hitung **perimeter** penuh sektor itu.`,
            en: `A sector of radius $r = ${r}$ cm has angle $\\theta = ${th}$ rad. Calculate the full **perimeter** of the sector.`
          },
          hint: {
            bm: 'Perimeter sektor $= r + r + s = 2r + r\\theta$ (jangan lupa dua jejari!).',
            en: 'Sector perimeter $= r + r + s = 2r + r\\theta$ (do not forget the two radii!).'
          },
          explain: {
            bm: `$P = 2(${r}) + (${r})(${th}) = ${2 * r} + ${sLen} = ${perim}$ cm.`,
            en: `$P = 2(${r}) + (${r})(${th}) = ${2 * r} + ${sLen} = ${perim}$ cm.`
          },
          visual: { theta: th, sector: true, badge: 'Perimeter 2r+rθ' }
        };
      }
    },
    {
      num: 3,
      title: { bm: 'Luas Sektor ½r²θ', en: 'Sector Area ½r²θ' },
      generate(mode, rng) {
        if (mode === 'easy') {
          const r = rng.pick([4, 6, 8, 10]);
          const th = rng.pick([0.5, 1, 1.2, 1.5]);
          const ans = cleanZero(0.5 * r * r * th, 2);
          const ch = buildTrapChoices(
            `$${ans}$`,
            [`$${cleanZero(r * th, 2)}$`, `$${cleanZero(r * r * th, 2)}$`, `$${cleanZero(ans + r, 2)}$`],
            rng, 'en'
          );
          return {
            chapId: 'f5-c1',
            errorCode: 'K',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Cari luas sektor bagi $r = ${r}$ cm dan $\\theta = ${th}$ rad.`,
              en: `Find the sector area for $r = ${r}$ cm and $\\theta = ${th}$ rad.`
            },
            hint: {
              bm: 'Guna $A = \\frac{1}{2}r^2\\theta$ (jangan lupa $\\frac{1}{2}$ dan kuasa dua $r$).',
              en: 'Use $A = \\frac{1}{2}r^2\\theta$ (keep both $\\frac{1}{2}$ and $r^2$).'
            },
            explain: {
              bm: `$A = \\frac{1}{2}(${r}^2)(${th}) = ${ans}$ cm$^2$.`,
              en: `$A = \\frac{1}{2}(${r}^2)(${th}) = ${ans}$ cm$^2$.`
            },
            visual: { theta: th, sector: true, badge: 'A = ½r²θ' }
          };
        }
        if (mode === 'medium') {
          const r = rng.int(4, 10);
          const th = rng.pick([0.5, 1, 2]);
          const A = cleanZero(0.5 * r * r * th, 2);
          const ch = smartNumChoices(r, 2, rng);
          return {
            chapId: 'f5-c1',
            errorCode: 'K',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Luas sektor ialah $${A}$ cm$^2$ dengan sudut $\\theta = ${th}$ rad. Cari jejari $r$ (cm).`,
              en: `A sector has area $${A}$ cm$^2$ and angle $\\theta = ${th}$ rad. Find the radius $r$ (cm).`
            },
            hint: {
              bm: 'Susun semula: $r = \\sqrt{\\frac{2A}{\\theta}}$.',
              en: 'Rearrange: $r = \\sqrt{\\frac{2A}{\\theta}}$.'
            },
            explain: {
              bm: `$r^2 = \\frac{2(${A})}{${th}} = ${r * r} \\Rightarrow r = ${r}$ cm.`,
              en: `$r^2 = \\frac{2(${A})}{${th}} = ${r * r} \\Rightarrow r = ${r}$ cm.`
            },
            visual: { theta: th, sector: true, badge: 'Find Radius r' }
          };
        }
        // Hard: shaded annulus sector
        const rIn = rng.pick([2, 3, 4]);
        const rOut = rIn + rng.pick([2, 3, 4]);
        const th = rng.pick([0.8, 1.0, 1.2, 1.5, 2.0]);
        const ans = cleanZero(0.5 * (rOut * rOut - rIn * rIn) * th, 2);
        return {
          chapId: 'f5-c1',
          errorCode: 'K',
          inputType: 'number',
          answer: ans,
          tol: 0.1,
          prompt: {
            bm: `Dua sektor sepusat berjejari $R = ${rOut}$ cm dan $r = ${rIn}$ cm berkongsi sudut $\\theta = ${th}$ rad. Kira luas rantau berlorek di antaranya.`,
            en: `Two concentric sectors of radii $R = ${rOut}$ cm and $r = ${rIn}$ cm share angle $\\theta = ${th}$ rad. Find the shaded annulus sector area between them.`
          },
          hint: {
            bm: 'Tolak sektor kecil daripada sektor besar: $\\frac{1}{2}(R^2 - r^2)\\theta$.',
            en: 'Subtract inner sector from outer sector: $\\frac{1}{2}(R^2 - r^2)\\theta$.'
          },
          explain: {
            bm: `$A = \\frac{1}{2}(${rOut}^2 - ${rIn}^2)(${th}) = \\frac{1}{2}(${rOut * rOut - rIn * rIn})(${th}) = ${ans}$ cm$^2$.`,
            en: `$A = \\frac{1}{2}(${rOut}^2 - ${rIn}^2)(${th}) = \\frac{1}{2}(${rOut * rOut - rIn * rIn})(${th}) = ${ans}$ cm$^2$.`
          },
          visual: { theta: th, sector: true, innerR: rIn / rOut, badge: 'Annulus Sector' }
        };
      }
    },
    {
      num: 4,
      title: { bm: 'Tembereng Bulatan', en: 'Circular Segment' },
      generate(mode, rng) {
        const items = [
          { th: 1.0, sinS: '0.8415', sinV: 0.8415 },
          { th: 1.2, sinS: '0.9320', sinV: 0.9320 },
          { th: 1.5, sinS: '0.9975', sinV: 0.9975 },
          { th: 2.0, sinS: '0.9093', sinV: 0.9093 }
        ];
        const it = mode === 'easy' ? rng.pick([items[0], items[2]]) : rng.pick(items);
        const r = mode === 'easy' ? rng.pick([4, 6, 10]) : rng.pick([5, 6, 8, 10]);
        const ans = cleanZero(0.5 * r * r * (it.th - it.sinV), 2);
        const sectorOnly = cleanZero(0.5 * r * r * it.th, 2);
        const ch = buildTrapChoices(
          `$${ans}$`,
          [`$${sectorOnly}$`, `$${cleanZero(r * r * (it.th - it.sinV), 2)}$`, `$${cleanZero(ans + 2.5, 2)}$`],
          rng, 'en'
        );
        return {
          chapId: 'f5-c1',
          errorCode: 'K',
          inputType: mode === 'hard' ? 'number' : 'choice',
          options: mode === 'hard' ? undefined : ch.options,
          answer: mode === 'hard' ? ans : ch.answer,
          tol: 0.15,
          prompt: {
            bm: `Kira luas tembereng ($r = ${r}$ cm, $\\theta = ${it.th}$ rad, $\\sin ${it.th} \\approx ${it.sinS}$) betul kepada 2 t.p.`,
            en: `Calculate the segment area ($r = ${r}$ cm, $\\theta = ${it.th}$ rad, $\\sin ${it.th} \\approx ${it.sinS}$) to 2 d.p.`
          },
          hint: {
            bm: 'Luas tembereng $= \\frac{1}{2}r^2(\\theta - \\sin\\theta)$ (tolak segi tiga daripada sektor).',
            en: 'Segment area $= \\frac{1}{2}r^2(\\theta - \\sin\\theta)$ (subtract the triangle from the sector).'
          },
          explain: {
            bm: `$A = \\frac{1}{2}(${r}^2)(${it.th} - ${it.sinS}) \\approx ${ans}$ cm$^2$.`,
            en: `$A = \\frac{1}{2}(${r}^2)(${it.th} - ${it.sinS}) \\approx ${ans}$ cm$^2$.`
          },
          visual: { theta: it.th, sector: true, segment: true, badge: 'Segment Area' }
        };
      }
    },
    {
      num: 5,
      title: { bm: 'Bulatan Unit & ASTC', en: 'Unit Circle & ASTC' },
      generate(mode, rng) {
        if (mode === 'easy') {
          const item = rng.pick([
            { q: 2, bm: 'Suku 2 ($90^\\circ$–$180^\\circ$)', en: 'Quadrant 2 ($90^\\circ$–$180^\\circ$)', pos: 'sin', neg: 'cos' },
            { q: 3, bm: 'Suku 3 ($180^\\circ$–$270^\\circ$)', en: 'Quadrant 3 ($180^\\circ$–$270^\\circ$)', pos: 'tan', neg: 'sin' },
            { q: 4, bm: 'Suku 4 ($270^\\circ$–$360^\\circ$)', en: 'Quadrant 4 ($270^\\circ$–$360^\\circ$)', pos: 'cos', neg: 'tan' }
          ]);
          const ch = buildTrapChoices(
            `$\\${item.pos}\\theta$`,
            ['$\\sin\\theta$', '$\\cos\\theta$', '$\\tan\\theta$', '$-\\cos\\theta$'].filter((x) => x !== `$\\${item.pos}\\theta$`),
            rng, 'en'
          );
          return {
            chapId: 'f5-c6',
            errorCode: 'P',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Dalam ${item.bm}, nisbah trigonometri manakah yang **positif** (ASTC)?`,
              en: `In ${item.en}, which trig ratio is **positive** (by ASTC)?`
            },
            hint: {
              bm: 'Ingat **A**ll → **S**in → **T**an → **C**os lawan arah jam.',
              en: 'Remember **A**ll → **S**in → **T**an → **C**os counter-clockwise.'
            },
            explain: {
              bm: `Mengikut ASTC, hanya $\\${item.pos}\\theta$ positif dalam ${item.bm}.`,
              en: `By ASTC, only $\\${item.pos}\\theta$ is positive in ${item.en}.`
            },
            visual: { theta: (item.q - 0.5) * (Math.PI / 2), badge: `ASTC Q${item.q}` }
          };
        }
        const [opp, adj, hyp] = rng.pick([[3, 4, 5], [4, 3, 5], [5, 12, 13]]);
        const q = rng.pick([2, 3, 4]);
        const sSign = q === 2 ? '' : '-';
        const cSign = q === 4 ? '' : '-';
        const tSign = q === 3 ? '' : '-';
        if (mode === 'medium') {
          const askTan = rng.next() > 0.45;
          const correct = askTan ? `$${tSign}\\frac{${opp}}{${adj}}$` : `$${cSign}\\frac{${adj}}{${hyp}}$`;
          const wrongFlip = askTan ? `$${tSign === '-' ? '' : '-'}\\frac{${opp}}{${adj}}$` : `$${cSign === '-' ? '' : '-'}\\frac{${adj}}{${hyp}}$`;
          const ch = buildTrapChoices(
            correct,
            [wrongFlip, `$\\frac{${opp}}{${hyp}}$`, `$-\\frac{${adj}}{${opp}}$`],
            rng, 'en'
          );
          return {
            chapId: 'f5-c6',
            errorCode: 'P',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Diberi $\\sin\\theta = ${sSign}\\frac{${opp}}{${hyp}}$ dan $\\theta$ berada di **Suku ${q}**. Cari nilai tepat ${askTan ? '$\\tan\\theta$' : '$\\cos\\theta$'}.`,
              en: `Given $\\sin\\theta = ${sSign}\\frac{${opp}}{${hyp}}$ and $\\theta$ is in **Quadrant ${q}**. Find the exact value of ${askTan ? '$\\tan\\theta$' : '$\\cos\\theta$'}.`
            },
            hint: {
              bm: `Suku ${q} mengikut ASTC menentukan tanda bagi kosinus dan tangen.`,
              en: `Quadrant ${q} under ASTC determines the signs of cosine and tangent.`
            },
            explain: {
              bm: `Sisi bersebelahan $= ${adj}$. Di Suku ${q}, ${askTan ? `$\\tan\\theta = ${tSign}\\frac{${opp}}{${adj}}$` : `$\\cos\\theta = ${cSign}\\frac{${adj}}{${hyp}}$`}.`,
              en: `Adjacent side $= ${adj}$. In Quadrant ${q}, ${askTan ? `$\\tan\\theta = ${tSign}\\frac{${opp}}{${adj}}$` : `$\\cos\\theta = ${cSign}\\frac{${adj}}{${hyp}}$`}.`
            },
            visual: { theta: (q - 0.5) * (Math.PI / 2), badge: `Q${q} Exact Ratio` }
          };
        }
        // Hard: reciprocal trig sec / csc / cot exact value & sign
        const fn = rng.pick(['sec', 'csc', 'cot']);
        let correct, oppSign, explainTex;
        if (fn === 'sec') {
          correct = `$${cSign}\\frac{${hyp}}{${adj}}$`;
          oppSign = `$${cSign === '-' ? '' : '-'}\\frac{${hyp}}{${adj}}$`;
          explainTex = `$\\sec\\theta = \\frac{1}{\\cos\\theta} = ${cSign}\\frac{${hyp}}{${adj}}$.`;
        } else if (fn === 'csc') {
          correct = `$${sSign}\\frac{${hyp}}{${opp}}$`;
          oppSign = `$${sSign === '-' ? '' : '-'}\\frac{${hyp}}{${opp}}$`;
          explainTex = `$\\csc\\theta = \\frac{1}{\\sin\\theta} = ${sSign}\\frac{${hyp}}{${opp}}$.`;
        } else {
          correct = `$${tSign}\\frac{${adj}}{${opp}}$`;
          oppSign = `$${tSign === '-' ? '' : '-'}\\frac{${adj}}{${opp}}$`;
          explainTex = `$\\cot\\theta = \\frac{1}{\\tan\\theta} = ${tSign}\\frac{${adj}}{${opp}}$.`;
        }
        const ch = buildTrapChoices(
          correct,
          [oppSign, `$${cSign}\\frac{${adj}}{${hyp}}$`, `$${tSign}\\frac{${opp}}{${adj}}$`],
          rng, 'en'
        );
        return {
          chapId: 'f5-c6',
          errorCode: 'P',
          inputType: 'choice',
          options: ch.options,
          answer: ch.answer,
          prompt: {
            bm: `Diberi $\\sin\\theta = ${sSign}\\frac{${opp}}{${hyp}}$ di **Suku ${q}**. Cari nilai tepat $\\${fn}\\theta$.`,
            en: `Given $\\sin\\theta = ${sSign}\\frac{${opp}}{${hyp}}$ in **Quadrant ${q}**. Find the exact value of $\\${fn}\\theta$.`
          },
          hint: {
            bm: 'Tanda bagi $\\sec, \\csc, \\cot$ sama dengan salingan $\\cos, \\sin, \\tan$.',
            en: 'The signs of $\\sec, \\csc, \\cot$ match their reciprocals $\\cos, \\sin, \\tan$.'
          },
          explain: {
            bm: `Di Suku ${q}, ${explainTex}`,
            en: `In Quadrant ${q}, ${explainTex}`
          },
          visual: { theta: (q - 0.5) * (Math.PI / 2), badge: `Q${q} ${fn} θ` }
        };
      }
    },
    {
      num: 6,
      title: { bm: 'Sudut Rujukan & Punca', en: 'Reference Angle & Multi-Roots' },
      generate(mode, rng) {
        if (mode === 'easy') {
          const ref = rng.pick([20, 25, 30, 35, 40, 45, 50, 60, 70]);
          const ang = rng.pick([180 - ref, 180 + ref, 360 - ref]);
          const ch = smartNumChoices(ref, 10, rng, '^\\circ');
          return {
            chapId: 'f5-c6',
            errorCode: 'P',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Cari sudut rujukan tirus bagi sudut $${ang}^\\circ$.`,
              en: `Find the acute reference angle for $${ang}^\\circ$.`
            },
            hint: {
              bm: 'Ukur jarak sudut terdekat ke paksi-$x$ ($180^\\circ$ atau $360^\\circ$).',
              en: 'Measure the closest angle to the $x$-axis ($180^\\circ$ or $360^\\circ$).'
            },
            explain: {
              bm: `Sudut rujukan bagi $${ang}^\\circ$ ialah $${ref}^\\circ$.`,
              en: `The reference angle for $${ang}^\\circ$ is $${ref}^\\circ$.`
            },
            visual: { theta: (ang * Math.PI) / 180, badge: `${ang}°` }
          };
        }
        if (mode === 'medium') {
          const ref = rng.pick([30, 45, 60]);
          const eqItem = rng.pick([
            { eq: `\\sin x = +\\sin ${ref}^\\circ`, a1: ref, a2: 180 - ref, q: 'Q2' },
            { eq: `\\cos x = +\\cos ${ref}^\\circ`, a1: ref, a2: 360 - ref, q: 'Q4' },
            { eq: `\\tan x = +\\tan ${ref}^\\circ`, a1: ref, a2: 180 + ref, q: 'Q3' }
          ]);
          const ch = buildTrapChoices(
            `$${eqItem.a2}^\\circ$`,
            [`$${180 - ref}^\\circ$`, `$${180 + ref}^\\circ$`, `$${360 - ref}^\\circ$`].filter((x) => x !== `$${eqItem.a2}^\\circ$`).concat([`$${ref + 90}^\\circ$`]),
            rng, 'en'
          );
          return {
            chapId: 'f5-c6',
            errorCode: 'P',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Satu punca bagi $${eqItem.eq}$ ialah $${eqItem.a1}^\\circ$. Cari punca **kedua** dalam $0^\\circ \\le x \\le 360^\\circ$.`,
              en: `One root of $${eqItem.eq}$ is $${eqItem.a1}^\\circ$. Find the **second** root in $0^\\circ \\le x \\le 360^\\circ$.`
            },
            hint: {
              bm: `Guna hukum ASTC untuk mencari suku kedua yang positif (${eqItem.q}).`,
              en: `Use ASTC to locate the second positive quadrant (${eqItem.q}).`
            },
            explain: {
              bm: `Punca kedua berada di ${eqItem.q}, memberikan $x = ${eqItem.a2}^\\circ$.`,
              en: `The second root lies in ${eqItem.q}, giving $x = ${eqItem.a2}^\\circ$.`
            },
            visual: { theta: (eqItem.a2 * Math.PI) / 180, badge: '2nd Root' }
          };
        }
        // Hard: number of solutions of sin(bx) = 0.5, cos(bx) = -0.5, or |sin(bx)| = 0.5
        const b = rng.pick([2, 3, 4]);
        const isAbs = rng.next() > 0.5;
        const fn = rng.pick(['\\sin', '\\cos']);
        const rhs = isAbs ? '0.5' : (fn === '\\sin' ? '0.5' : '-0.5');
        const ans = isAbs ? 4 * b : 2 * b;
        return {
          chapId: 'f5-c6',
          errorCode: 'P',
          inputType: 'number',
          answer: ans,
          tol: 0.05,
          prompt: {
            bm: `Berapakah bilangan penyelesaian bagi $${isAbs ? `|${fn}(${b}x)|` : `${fn}(${b}x)`} = ${rhs}$ untuk $0^\\circ \\le x \\le 360^\\circ$?`,
            en: `How many solutions does $${isAbs ? `|${fn}(${b}x)|` : `${fn}(${b}x)`} = ${rhs}$ have for $0^\\circ \\le x \\le 360^\\circ$?`
          },
          hint: {
            bm: isAbs
              ? `Setiap pusingan mempunyai 4 persilangan dengan garis $y = ${rhs}$ bagi graf modulus.`
              : `Dalam $${b}$ kitaran penuh, setiap kitaran mempunyai tepat 2 penyelesaian.`,
            en: isAbs
              ? `Each full cycle crosses $y = ${rhs}$ exactly 4 times for the modulus graph.`
              : `Across $${b}$ full cycles, each cycle yields exactly 2 solutions.`
          },
          explain: {
            bm: isAbs
              ? `$${b} \\times 4 = ${ans}$ penyelesaian dalam $0^\\circ \\le x \\le 360^\\circ$.`
              : `$${b} \\times 2 = ${ans}$ penyelesaian dalam $0^\\circ \\le x \\le 360^\\circ$.`,
            en: isAbs
              ? `$${b} \\times 4 = ${ans}$ solutions in $0^\\circ \\le x \\le 360^\\circ$.`
              : `$${b} \\times 2 = ${ans}$ solutions in $0^\\circ \\le x \\le 360^\\circ$.`
          },
          visual: { amp: 1.8, freq: b, absWave: isAbs, isCos: fn === '\\cos', badge: `${b} cycles` }
        };
      }
    },
    {
      num: 7,
      title: { bm: 'Amplitud & Tempoh (Slider)', en: 'Amplitude & Period (Slider)' },
      generate(mode, rng) {
        const amp = mode === 'easy'
          ? rng.pick([1, 2, 3])
          : rng.pick([1, 1.5, 2, 2.5, 3]);
        const freq = rng.pick([1, 2, 3]);
        const isCos = mode === 'hard' || rng.next() > 0.6;
        const signMul = mode === 'easy' ? 1 : rng.pick([-1, 1]);
        const shift = mode === 'hard' ? rng.pick([-1, 1, 2]) : 0;
        const signStr = signMul < 0 ? '-' : '';
        const fnStr = isCos ? '\\cos' : '\\sin';
        const shiftStr = shift !== 0 ? ` ${fmtSigned(shift)}` : '';
        const defVal = amp === 1.5 ? 2.5 : 1.5;
        return {
          chapId: 'f5-c6',
          errorCode: 'K',
          inputType: 'slider',
          slider: { min: 0.5, max: 3.5, step: 0.5, default: defVal, unit: '' },
          answer: amp,
          tol: 0.25,
          prompt: {
            bm: `Seret gelombang (atau pelaras) untuk sepadan dengan **amplitud** $y = ${signStr}${amp}${fnStr}(${freq}x)${shiftStr}$.`,
            en: `Drag the live wave (or slider) to match the **amplitude** of $y = ${signStr}${amp}${fnStr}(${freq}x)${shiftStr}$.`
          },
          hint: {
            bm: 'Amplitud ialah $|a|$ (sentiasa positif) dan tidak dipengaruhi anjakan $+c$.',
            en: 'Amplitude is $|a|$ (always positive) and unaffected by vertical shift $+c$.'
          },
          explain: {
            bm: `Amplitud $= |${signStr}${amp}| = ${amp}$, dan tempoh $= \\frac{360^\\circ}{${freq}} = ${cleanZero(360 / freq, 1)}^\\circ$.`,
            en: `Amplitude $= |${signStr}${amp}| = ${amp}$, and period $= \\frac{360^\\circ}{${freq}} = ${cleanZero(360 / freq, 1)}^\\circ$.`
          },
          visual: {
            amp,
            freq,
            isCos,
            signMul,
            shift: shift * 0.35,
            sliderTarget: 'amp',
            badge: `Match A = ${amp}`
          }
        };
      }
    },
    {
      num: 8,
      title: { bm: 'Anjakan & |a sin(bx)| + c', en: 'Vertical Shift & |a sin(bx)| + c' },
      generate(mode, rng) {
        const a = rng.int(2, 5);
        const b = rng.pick([1, 2, 3]);
        const c = mode === 'easy' ? rng.int(1, 4) : rng.int(-2, 4);
        if (mode === 'easy') {
          const ans = a + c;
          const ch = smartNumChoices(ans, 1, rng);
          return {
            chapId: 'f5-c6',
            errorCode: 'K',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Cari nilai **maksimum** bagi $y = |${a}\\sin(${b}x)| + ${c}$.`,
              en: `Find the **maximum** value of $y = |${a}\\sin(${b}x)| + ${c}$.`
            },
            hint: {
              bm: `Nilai maksimum $|\\sin(${b}x)|$ ialah $1$.`,
              en: `The maximum value of $|\\sin(${b}x)|$ is $1$.`
            },
            explain: {
              bm: `$y_{\\max} = ${a}(1) + ${c} = ${ans}$.`,
              en: `$y_{\\max} = ${a}(1) + ${c} = ${ans}$.`
            },
            visual: { amp: a * 0.65, freq: b, absWave: true, shift: c * 0.25, badge: 'Max |sin| + c' }
          };
        }
        if (mode === 'medium') {
          // Minimum of |a sin(bx)| + c is c (trap: c - a!)
          const ch = buildTrapChoices(
            `$${c}$`,
            [`$${c - a}$`, `$${c + a}$`, `$${-c}$`],
            rng, 'en'
          );
          return {
            chapId: 'f5-c6',
            errorCode: 'K',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Cari nilai **minimum** bagi $y = |${a}\\sin(${b}x)| ${fmtSigned(c)}$.`,
              en: `Find the **minimum** value of $y = |${a}\\sin(${b}x)| ${fmtSigned(c)}$.`
            },
            hint: {
              bm: `Kerana nilai mutlak tak negatif, minimum $|\\sin(${b}x)|$ ialah $0$, bukan $-1$!`,
              en: `Because absolute value is non-negative, minimum $|\\sin(${b}x)|$ is $0$, NOT $-1$!`
            },
            explain: {
              bm: `$y_{\\min} = ${a}(0) ${fmtSigned(c)} = ${c}$.`,
              en: `$y_{\\min} = ${a}(0) ${fmtSigned(c)} = ${c}$.`
            },
            visual: { amp: a * 0.6, freq: b, absWave: true, shift: c * 0.25, badge: 'Min |sin| + c' }
          };
        }
        // Hard: number of arches/cycles of |a sin(bx)| + c in 0..360 deg OR period
        const askArches = rng.next() > 0.45;
        const ans = askArches ? 2 * b : cleanZero(360 / b, 0);
        return {
          chapId: 'f5-c6',
          errorCode: 'K',
          inputType: 'number',
          answer: ans,
          tol: 0.1,
          unit: askArches ? '' : '°',
          prompt: askArches
            ? { bm: `Berapakah bilangan kitaran penuh (lengkung atas) bagi $y = |${a}\\sin(${b}x)| ${fmtSigned(c)}$ dalam $0^\\circ \\le x \\le 360^\\circ$?`, en: `How many full positive arches does $y = |${a}\\sin(${b}x)| ${fmtSigned(c)}$ form in $0^\\circ \\le x \\le 360^\\circ$?` }
            : { bm: `Cari **tempoh** (dalam darjah) bagi graf $y = ${a}\\cos(${b}x) ${fmtSigned(c)}$.`, en: `Find the **period** (in degrees) of $y = ${a}\\cos(${b}x) ${fmtSigned(c)}$.` },
          hint: askArches
            ? { bm: 'Tanda mutlak memantulkan bahagian negatif ke atas, jadi setiap kitaran asas memberi $2$ lengkung.', en: 'Absolute value flips negative loops upward, giving $2$ arches per basic cycle.' }
            : { bm: 'Tempoh $= \\frac{360^\\circ}{b}$.', en: 'Period $= \\frac{360^\\circ}{b}$.' },
          explain: askArches
            ? { bm: `Bilangan lengkung $= 2b = 2(${b}) = ${ans}$.`, en: `Number of arches $= 2b = 2(${b}) = ${ans}$.` }
            : { bm: `Tempoh $= \\frac{360^\\circ}{${b}} = ${ans}^\\circ$.`, en: `Period $= \\frac{360^\\circ}{${b}} = ${ans}^\\circ$.` },
          visual: { amp: a * 0.6, freq: b, absWave: askArches, isCos: !askArches, shift: c * 0.2, badge: askArches ? '2b Arches' : 'Period 360/b' }
        };
      }
    },
    {
      num: 9,
      title: { bm: 'Identiti Trigonometri', en: 'Trig Identities' },
      generate(mode, rng) {
        const easyBank = [
          { lhs: '\\sin^2 A + \\cos^2 A', rhs: '1', traps: ['\\sin^2 A', '0', '2'], hintBm: 'Dari bulatan unit: $x^2 + y^2 = 1$.', hintEn: 'From the unit circle: $x^2 + y^2 = 1$.' },
          { lhs: '1 + \\tan^2 A', rhs: '\\sec^2 A', traps: ['\\csc^2 A', '\\cos^2 A', '\\cot^2 A'], hintBm: 'Bahagi $\\sin^2 A + \\cos^2 A = 1$ dengan $\\cos^2 A$.', hintEn: 'Divide $\\sin^2 A + \\cos^2 A = 1$ by $\\cos^2 A$.' },
          { lhs: '1 + \\cot^2 A', rhs: '\\csc^2 A', traps: ['\\sec^2 A', '\\tan^2 A', '\\sin^2 A'], hintBm: 'Bahagi $\\sin^2 A + \\cos^2 A = 1$ dengan $\\sin^2 A$.', hintEn: 'Divide $\\sin^2 A + \\cos^2 A = 1$ by $\\sin^2 A$.' }
        ];
        const midBank = [
          { lhs: '\\frac{1 - \\cos^2 A}{\\sin A}', rhs: '\\sin A', traps: ['\\cos A', '\\tan A', '1'], hintBm: 'Gantikan $1 - \\cos^2 A = \\sin^2 A$.', hintEn: 'Replace $1 - \\cos^2 A = \\sin^2 A$.' },
          { lhs: '\\sec A \\cos A', rhs: '1', traps: ['\\sin A', '\\tan A', '0'], hintBm: 'Ingat $\\sec A = \\frac{1}{\\cos A}$.', hintEn: 'Recall $\\sec A = \\frac{1}{\\cos A}$.' },
          { lhs: '\\tan A \\cos A', rhs: '\\sin A', traps: ['\\cos A', '1', '\\cot A'], hintBm: 'Tulis $\\tan A = \\frac{\\sin A}{\\cos A}$.', hintEn: 'Write $\\tan A = \\frac{\\sin A}{\\cos A}$.' }
        ];
        const hardBank = [
          { lhs: '\\frac{1 - \\sin^2 A}{\\cos A}', rhs: '\\cos A', traps: ['\\sin A', '\\sec A', '\\cot A'], hintBm: 'Guna $1 - \\sin^2 A = \\cos^2 A$.', hintEn: 'Use $1 - \\sin^2 A = \\cos^2 A$.' },
          { lhs: '\\sec^2 A - \\tan^2 A', rhs: '1', traps: ['-1', '0', '\\cos^2 A'], hintBm: 'Susun semula $1 + \\tan^2 A = \\sec^2 A$.', hintEn: 'Rearrange $1 + \\tan^2 A = \\sec^2 A$.' },
          { lhs: '\\csc^2 A - 1', rhs: '\\cot^2 A', traps: ['\\tan^2 A', '\\sec^2 A', '\\sin^2 A'], hintBm: 'Susun semula $1 + \\cot^2 A = \\csc^2 A$.', hintEn: 'Rearrange $1 + \\cot^2 A = \\csc^2 A$.' },
          { lhs: '\\cot A \\sin A', rhs: '\\cos A', traps: ['\\sin A', '1', '\\tan A'], hintBm: 'Tulis $\\cot A = \\frac{\\cos A}{\\sin A}$.', hintEn: 'Write $\\cot A = \\frac{\\cos A}{\\sin A}$.' }
        ];
        const bank = mode === 'easy' ? easyBank : (mode === 'medium' ? easyBank.concat(midBank) : midBank.concat(hardBank));
        const it = rng.pick(bank);
        const ch = buildTrapChoices(`$${it.rhs}$`, it.traps.map((x) => `$${x}$`), rng, 'en');
        return {
          chapId: 'f5-c6',
          errorCode: 'P',
          inputType: 'choice',
          options: ch.options,
          answer: ch.answer,
          prompt: {
            bm: `Ringkaskan ungkapan trigonometri $${it.lhs}$.`,
            en: `Simplify the trigonometric expression $${it.lhs}$.`
          },
          hint: { bm: it.hintBm, en: it.hintEn },
          explain: {
            bm: `Dengan identiti KSSM, $${it.lhs} \\equiv ${it.rhs}$.`,
            en: `By KSSM trig identities, $${it.lhs} \\equiv ${it.rhs}$.`
          },
          visual: { theta: 0.72 + (bank.indexOf(it) % 3) * 0.4, badge: 'Trig Identity' }
        };
      }
    },
    {
      num: 10,
      title: { bm: 'Sudut Ganda Dua', en: 'Double-Angle Identities' },
      generate(mode, rng) {
        if (mode === 'easy') {
          const item = rng.pick([
            { q: '\\sin 2A', ans: '2\\sin A \\cos A', traps: ['\\sin^2 A + \\cos^2 A', '\\cos^2 A - \\sin^2 A', '2\\sin A'], hBm: 'Kembangkan $\\sin(A+A)$.', hEn: 'Expand $\\sin(A+A)$.' },
            { q: '\\cos 2A', ans: '\\cos^2 A - \\sin^2 A', traps: ['2\\sin A \\cos A', '1 - 2\\cos^2 A', '2\\sin^2 A - 1'], hBm: 'Kembangkan $\\cos(A+A)$.', hEn: 'Expand $\\cos(A+A)$.' },
            { q: '\\cos 2A', ans: '1 - 2\\sin^2 A', traps: ['2\\sin^2 A - 1', '1 + 2\\sin^2 A', '2\\cos A \\sin A'], hBm: 'Gantikan $\\cos^2 A = 1 - \\sin^2 A$.', hEn: 'Substitute $\\cos^2 A = 1 - \\sin^2 A$.' }
          ]);
          const ch = buildTrapChoices(`$${item.ans}$`, item.traps.map((x) => `$${x}$`), rng, 'en');
          return {
            chapId: 'f5-c6',
            errorCode: 'P',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Pilih kembangan tepat bagi $${item.q}$.`,
              en: `Choose the correct expansion for $${item.q}$.`
            },
            hint: { bm: item.hBm, en: item.hEn },
            explain: {
              bm: `$${item.q} \\equiv ${item.ans}$.`,
              en: `$${item.q} \\equiv ${item.ans}$.`
            },
            visual: { amp: 1.8, freq: 2, isCos: item.q.includes('cos'), badge: item.q.replace(/\\/g, '') }
          };
        }
        if (mode === 'medium') {
          const [opp, adj, hyp] = rng.pick([[3, 4, 5], [4, 3, 5], [5, 12, 13]]);
          const num = 2 * opp * adj;
          const den = hyp * hyp;
          const ch = buildTrapChoices(
            `$\\frac{${num}}{${den}}$`,
            [`$\\frac{${opp * adj}}{${den}}$`, `$\\frac{${2 * opp}}{${hyp}}$`, `$\\frac{${Math.abs(adj * adj - opp * opp)}}{${den}}$`],
            rng, 'en'
          );
          return {
            chapId: 'f5-c6',
            errorCode: 'K',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Untuk sudut tirus $A$, diberi $\\sin A = \\frac{${opp}}{${hyp}}$. Kira nilai tepat $\\sin 2A$.`,
              en: `For acute angle $A$, given $\\sin A = \\frac{${opp}}{${hyp}}$. Find the exact value of $\\sin 2A$.`
            },
            hint: {
              bm: `Cari $\\cos A = \\frac{${adj}}{${hyp}}$, kemudian guna $\\sin 2A = 2\\sin A \\cos A$.`,
              en: `Find $\\cos A = \\frac{${adj}}{${hyp}}$, then apply $\\sin 2A = 2\\sin A \\cos A$.`
            },
            explain: {
              bm: `$\\sin 2A = 2\\left(\\frac{${opp}}{${hyp}}\\right)\\left(\\frac{${adj}}{${hyp}}\\right) = \\frac{${num}}{${den}}$.`,
              en: `$\\sin 2A = 2\\left(\\frac{${opp}}{${hyp}}\\right)\\left(\\frac{${adj}}{${hyp}}\\right) = \\frac{${num}}{${den}}$.`
            },
            visual: { amp: 2, freq: 2, badge: 'sin 2A' }
          };
        }
        // Hard: numeric exact cos 2A = 1 - 2 sin^2 A
        const item = rng.pick([
          { sinTex: '\\frac{3}{5}', sinSq: '9/25', ans: 0.28, desc: '1 - 2(9/25) = 7/25' },
          { sinTex: '\\frac{4}{5}', sinSq: '16/25', ans: -0.28, desc: '1 - 2(16/25) = -7/25' },
          { sinTex: '\\frac{1}{2}', sinSq: '1/4', ans: 0.5, desc: '1 - 2(1/4) = 1/2' },
          { sinTex: '\\frac{1}{\\sqrt{2}}', sinSq: '1/2', ans: 0, desc: '1 - 2(1/2) = 0' }
        ]);
        return {
          chapId: 'f5-c6',
          errorCode: 'K',
          inputType: 'number',
          answer: item.ans,
          tol: 0.02,
          prompt: {
            bm: `Diberi $\\sin A = ${item.sinTex}$. Hitung nilai tepat $\\cos 2A$ dalam bentuk perpuluhan (guna $\\cos 2A = 1 - 2\\sin^2 A$).`,
            en: `Given $\\sin A = ${item.sinTex}$. Compute the exact value of $\\cos 2A$ as a decimal (using $\\cos 2A = 1 - 2\\sin^2 A$).`
          },
          hint: {
            bm: 'Kuasa duakan $\\sin A$, darab $2$, kemudian tolak daripada $1$.',
            en: 'Square $\\sin A$, multiply by $2$, then subtract from $1$.'
          },
          explain: {
            bm: `$\\cos 2A = 1 - 2\\left(${item.sinSq}\\right) = ${item.ans}$ ($${item.desc}$).`,
            en: `$\\cos 2A = 1 - 2\\left(${item.sinSq}\\right) = ${item.ans}$ ($${item.desc}$).`
          },
          visual: { amp: 2, freq: 2, isCos: true, badge: 'cos 2A' }
        };
      }
    },
    {
      num: 11,
      title: { bm: 'BOS: Raja Harmonik', en: 'BOSS: Harmonic Overlord' },
      generate(mode, rng) {
        const a = rng.int(2, 5);
        const b = rng.pick([2, 3, 4, 6]);
        const c = mode === 'easy' ? rng.int(1, 4) : rng.int(-3, 5, true);
        const kind = rng.pick(['maxCos', 'minCos', 'maxAbs', 'minAbs', 'midline', 'period']);
        const isAbs = kind === 'maxAbs' || kind === 'minAbs';
        const isCos = !isAbs;
        let ans, labelBm, labelEn, hintBm, hintEn, expBm, expEn;
        if (kind === 'maxCos') {
          ans = a + c;
          labelBm = 'nilai **maksimum**'; labelEn = '**maximum** value';
          hintBm = 'Maksimum bagi $\\cos(bx)$ ialah $1$.'; hintEn = 'Maximum of $\\cos(bx)$ is $1$.';
          expBm = `$y_{\\max} = ${a}(1) ${fmtSigned(c)} = ${ans}$.`; expEn = expBm;
        } else if (kind === 'minCos') {
          ans = -a + c;
          labelBm = 'nilai **minimum**'; labelEn = '**minimum** value';
          hintBm = 'Minimum bagi $\\cos(bx)$ ialah $-1$.'; hintEn = 'Minimum of $\\cos(bx)$ is $-1$.';
          expBm = `$y_{\\min} = ${a}(-1) ${fmtSigned(c)} = ${ans}$.`; expEn = expBm;
        } else if (kind === 'maxAbs') {
          ans = a + c;
          labelBm = 'nilai **maksimum**'; labelEn = '**maximum** value';
          hintBm = 'Maksimum $|\\sin(bx)|$ ialah $1$.'; hintEn = 'Maximum of $|\\sin(bx)|$ is $1$.';
          expBm = `$y_{\\max} = ${a}(1) ${fmtSigned(c)} = ${ans}$.`; expEn = expBm;
        } else if (kind === 'minAbs') {
          ans = c;
          labelBm = 'nilai **minimum**'; labelEn = '**minimum** value';
          hintBm = 'Minimum $|\\sin(bx)|$ ialah $0$, bukan $-1$!'; hintEn = 'Minimum of $|\\sin(bx)|$ is $0$, NOT $-1$!';
          expBm = `$y_{\\min} = ${a}(0) ${fmtSigned(c)} = ${c}$.`; expEn = expBm;
        } else if (kind === 'midline') {
          ans = c;
          labelBm = 'nilai garis tengah (midline)'; labelEn = '**midline** value $y$';
          hintBm = 'Garis tengah bagi $a\\cos(bx) + c$ ialah $y = c$.'; hintEn = 'The midline of $a\\cos(bx) + c$ is $y = c$.';
          expBm = `Anjakan menegak ialah $${c}$, jadi garis tengah $y = ${c}$.`; expEn = `The vertical shift is $${c}$, so midline $y = ${c}$.`;
        } else {
          ans = cleanZero(360 / b, 0);
          labelBm = '**tempoh** (dalam darjah)'; labelEn = '**period** (in degrees)';
          hintBm = 'Tempoh $= \\frac{360^\\circ}{b}$.'; hintEn = 'Period $= \\frac{360^\\circ}{b}$.';
          expBm = `Tempoh $= \\frac{360^\\circ}{${b}} = ${ans}^\\circ$.`; expEn = `Period $= \\frac{360^\\circ}{${b}} = ${ans}^\\circ$.`;
        }
        const eqTex = isAbs
          ? `y = |${a}\\sin(${b}x)| ${fmtSigned(c)}`
          : `y = ${a}\\cos(${b}x) ${fmtSigned(c)}`;
        const ch = smartNumChoices(ans, kind === 'period' ? 30 : 2, rng);
        return {
          chapId: 'f5-c6',
          errorCode: 'K',
          inputType: mode === 'easy' ? 'choice' : 'number',
          options: mode === 'easy' ? ch.options : undefined,
          answer: mode === 'easy' ? ch.answer : ans,
          tol: 0.1,
          unit: kind === 'period' ? '°' : '',
          prompt: {
            bm: `BOS: Kunci gelombang $${eqTex}$ memerlukan ${labelBm}. Tentukan nilainya.`,
            en: `BOSS: Locking $${eqTex}$ requires its ${labelEn}. Determine the value.`
          },
          hint: { bm: hintBm, en: hintEn },
          explain: { bm: expBm, en: expEn },
          visual: { amp: Math.min(2.6, a * 0.6), freq: Math.min(3, b), absWave: isAbs, isCos, shift: c * 0.22, badge: 'BOSS: OVERLORD' }
        };
      }
    }
  ];

  G.register({
    id: 'trig-wave-studio',
    form: 5,
    chapIds: ['f5-c1', 'f5-c6'],
    icon: '🌊',
    svgIcon: '<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="15" cy="24" r="10" stroke="#38bdf8" stroke-width="2.5"/><path d="M15 24L22 17" stroke="#fbbf24" stroke-width="2.5" stroke-linecap="round"/><path d="M22 24c3-11 6-11 9 0s6 11 9 0 4-6 5-2" stroke="#2dd4bf" stroke-width="3" stroke-linecap="round"/></svg>',
    color: '#2563eb',
    accent: '#22d3ee',
    theme: 'synth',
    zones: [
      { bm: 'Sukatan Membulat', en: 'Circular Measure' },
      { bm: 'Bulatan Unit & ASTC', en: 'Unit Circle & ASTC' },
      { bm: 'Gelombang & Identiti', en: 'Waves & Identities' },
      { bm: 'Raja Harmonik', en: 'Harmonic Overlord' }
    ],
    bossName: { bm: 'Raja Harmonik', en: 'Harmonic Overlord' },
    bossTaunt: { bm: 'Selaraskan fasamu sebelum gelombang pecah!', en: 'Lock your phase before the waveform shatters!' },
    layoutTargets: trigLayoutTargets,
    launchOrigin: trigLaunchOrigin,
    pointerToSlider: trigPointerToSlider,
    title: { bm: 'Studio Gelombang & Bulatan', en: 'Trig Wave & Circle Studio' },
    subtitle: { bm: 'Sukatan membulat, ASTC, graf & identiti trig.', en: 'Circular measure, ASTC, graphs & trig identities.' },
    levels: trigLevels,
    drawScene: drawTrigStudio
  });

  // =========================================================================
  // GAME 6: calculus-coaster (Form 5, f5-c2, f5-c3, f5-c8) — Cyber Neon Coaster
  // =========================================================================
  function coasterLayoutTargets(w, h) {
    const raw = [
      { x: w * 0.16, y: h * 0.80 },
      { x: w * 0.39, y: h * 0.74 },
      { x: w * 0.61, y: h * 0.74 },
      { x: w * 0.84, y: h * 0.80 }
    ];
    return clampTargets(raw, w, h, 'gate');
  }

  function coasterLaunchOrigin(w, h) {
    return { x: w * 0.5, y: h * 0.42 };
  }

  function coasterPointerToSlider(px, py, w, h, slider) {
    const lo = slider ? slider.min : 0;
    const hi = slider ? slider.max : 6;
    const step = (slider && slider.step) || 0.5;
    const frac = Math.max(0, Math.min(1, (px - w * 0.10) / Math.max(1, w * 0.80)));
    return cleanZero(Math.round((lo + frac * (hi - lo)) / step) * step, 3);
  }

  function drawCoaster(ctx, w, h, s, lang, isDark) {
    const v = s.visual || {};
    const t = getTime(s);
    const ap = s.actionPhase || 0;
    const fever = Boolean(s.fever);
    const choiceMode = isChoiceRound(s);
    const bossMode = isBossRound(s);
    const accent = fever ? '#f59e0b' : (bossMode ? '#ec4899' : '#f43f5e');
    safeWorldBg(ctx, w, h, t, 'coaster', {
      accent,
      fever,
      hyper: Boolean(s.hyper),
      frozen: Boolean(s.frozen),
      bossPhase: bossMode ? readBossState(s).phase : 0
    });

    const baseY = choiceMode ? h * 0.61 : h * 0.79;
    const topPad = 68;
    const railSpan = Math.max(66, baseY - topPad - 12);
    const isSliderTurn = Boolean(s.round && s.round.inputType === 'slider' && v.kind === 'quad');

    const trackY = (u) => {
      if (v.kind === 'quad') {
        const sMin = (s.round && s.round.slider ? s.round.slider.min : 0);
        const sMax = (s.round && s.round.slider ? s.round.slider.max : 6);
        const hU = v.vertexX !== undefined
          ? Math.max(0.15, Math.min(0.85, (v.vertexX - sMin) / Math.max(0.5, sMax - sMin)))
          : 0.5;
        const opensDown = Boolean(v.opensDown);
        const bowl = Math.min(1, Math.pow((u - hU) * 2.1, 2));
        return opensDown
          ? baseY - railSpan * (0.92 - 0.72 * bowl)
          : baseY - railSpan * (0.18 + 0.72 * bowl);
      }
      if (v.kind === 'area' || v.kind === 'vol') {
        return baseY - 12 - Math.pow(u, v.kind === 'vol' ? 1.15 : 1.9) * (railSpan * 0.85);
      }
      return baseY - railSpan * 0.48 - Math.sin(u * Math.PI * 2.1) * (railSpan * 0.34) - u * 10;
    };

    if (choiceMode) {
      drawLinkBeams(ctx, w * 0.5, baseY * 0.75, coasterLayoutTargets(w, h, s), accent, 0.14);
    }

    // Shaded integral plasma tank filling up
    if (v.kind === 'area' || v.kind === 'vol') {
      ctx.save();
      const fillAnim = 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(t * 1.4));
      const endU = 0.22 + 0.56 * (v.kind === 'vol' ? 1 : Math.min(1, fillAnim * 0.25 + 0.75));
      const ag = ctx.createLinearGradient(0, baseY - railSpan, 0, baseY);
      ag.addColorStop(0, v.kind === 'vol' ? 'rgba(168,85,247,0.45)' : 'rgba(52,211,153,0.45)');
      ag.addColorStop(1, v.kind === 'vol' ? 'rgba(168,85,247,0.08)' : 'rgba(52,211,153,0.08)');
      ctx.fillStyle = ag;
      ctx.beginPath();
      ctx.moveTo(w * 0.22, baseY);
      for (let i = 0; i <= 32; i++) {
        const u = 0.22 + (i / 32) * (endU - 0.22);
        ctx.lineTo(u * w, trackY(u));
      }
      ctx.lineTo(endU * w, baseY);
      ctx.closePath();
      ctx.fill();
      // Volume revolution disc rings
      if (v.kind === 'vol' && typeof ctx.ellipse === 'function') {
        ctx.strokeStyle = 'rgba(216,180,254,0.52)';
        ctx.lineWidth = 1.4;
        for (let k = 0; k < 5; k++) {
          const u = 0.28 + k * 0.11;
          const ry = Math.max(8, baseY - trackY(u));
          ctx.beginPath();
          ctx.ellipse(u * w, baseY - ry * 0.5, 9, ry * 0.5, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // Track support pillars
    ctx.save();
    ctx.strokeStyle = 'rgba(148,163,184,0.24)';
    ctx.lineWidth = 1.8;
    for (let i = 1; i < 9; i++) {
      const u = i / 9;
      ctx.beginPath();
      ctx.moveTo(u * w, trackY(u));
      ctx.lineTo(u * w, baseY);
      ctx.stroke();
    }

    // Luminous neon coaster rail
    draw.neonLine(ctx, (c) => {
      for (let i = 0; i <= 80; i++) {
        const u = i / 80;
        const x = u * w;
        const y = trackY(u);
        if (i === 0) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
    }, '#38bdf8', 3.2, 0.30);

    // Determine cart position: direct slider control on L5 OR physics slope-reactive motion
    let carU;
    if (isSliderTurn && s.round && s.round.slider) {
      const sMin = s.round.slider.min;
      const sMax = s.round.slider.max;
      const val = s.sliderValue !== undefined ? s.sliderValue : s.round.slider.default;
      carU = 0.10 + 0.80 * Math.max(0, Math.min(1, (val - sMin) / Math.max(0.5, sMax - sMin)));
    } else {
      const rawU = 0.10 + ((t * (fever ? 0.24 : 0.15) + (s.answered && s.correct ? ap * 0.22 : 0)) % 0.80);
      const slopeEst = (trackY(rawU + 0.01) - trackY(rawU - 0.01)) / (0.02 * w);
      carU = Math.max(0.08, Math.min(0.92, rawU + slopeEst * 0.012));
    }

    const carX = carU * w;
    const carY = trackY(carU);
    const dyDx = (trackY(carU + 0.01) - trackY(carU - 0.01)) / (0.02 * w);
    const ang = Math.atan(dyDx);
    const slopeNorm = Math.max(0, Math.min(1, Math.abs(dyDx) / 1.4));

    // Spark trail
    for (let k = 1; k <= 5; k++) {
      const tu = Math.max(0.03, carU - k * 0.016);
      ctx.globalAlpha = 0.58 - k * 0.1;
      ctx.fillStyle = fever ? '#fbbf24' : '#38bdf8';
      ctx.beginPath();
      ctx.arc(tu * w, trackY(tu), Math.max(1.5, 4.8 - k * 0.7), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Glowing Tangent Laser Bar
    const laserCol = isSliderTurn && Math.abs(dyDx) < 0.09 ? '#34d399' : '#fbbf24';
    draw.neonLine(ctx, (c) => {
      c.moveTo(carX - 58, carY - dyDx * 58);
      c.lineTo(carX + 58, carY + dyDx * 58);
    }, laserCol, 2.2, 0.26);

    // Coaster cart body
    ctx.save();
    ctx.translate(carX, carY);
    ctx.rotate(ang);
    draw.roundRect(ctx, -18, -16, 36, 15, 6);
    ctx.fillStyle = fever ? '#f59e0b' : '#f43f5e';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(-9, 0, 4, 0, Math.PI * 2);
    ctx.arc(9, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    draw.neonLine(ctx, (c) => { c.moveTo(14, baseY); c.lineTo(w - 14, baseY); }, '#64748b', 1.6, 0.14);

    // Live slope speedometer gauge in upper-right corner
    const slopeReadout = isSliderTurn && v.vertexX !== undefined && s.sliderValue !== undefined
      ? cleanZero((v.opensDown ? -2 : 2) * (s.sliderValue - v.vertexX), 1)
      : cleanZero(-dyDx * 4, 1);
    safeGaugeArc(ctx, w - 52, 46, 22, isSliderTurn ? Math.max(0, 1 - Math.abs(slopeReadout) / 6) : slopeNorm, laserCol, 'dy/dx', String(slopeReadout));

    // Level 11 Boss Hyperloop Core
    if (bossMode) {
      const bs = readBossState(s);
      const bx = choiceMode ? w * 0.50 : w * 0.78;
      const by = choiceMode ? h * 0.30 : h * 0.34;
      const br = Math.min(30, Math.min(w, h) * 0.088);
      safeTelegraph(ctx, bx - br * 1.4, by - br * 1.4, br * 2.8, br * 2.8, bs.chargeFrac, '#ff4a2e');
      safeBossEntity(ctx, bx, by, br, {
        hpFrac: bs.hpFrac,
        phase: bs.phase,
        hitFlash: bs.hitFlash,
        chargeFrac: bs.chargeFrac,
        t,
        accent: '#ec4899',
        style: 'coaster'
      });
    }

    ctx.restore();
    draw.hudTag(ctx, stripTex(v.badge || 'COASTER LAB'), 14, 14, accent);
  }

  const calcLevels = [
    {
      num: 1,
      title: { bm: 'Had & Kecerunan Tangen', en: 'Limits & Tangent Gradient' },
      generate(mode, rng) {
        if (mode === 'easy') {
          const a = rng.int(1, 4);
          const x0 = rng.int(-3, 4, true);
          const ans = 2 * a * x0;
          const ch = smartNumChoices(ans, 2, rng);
          return {
            chapId: 'f5-c2',
            errorCode: 'P',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Cari kecerunan tangen kepada lengkung $y = ${a === 1 ? '' : a}x^2$ pada $x = ${x0}$.`,
              en: `Find the tangent gradient to $y = ${a === 1 ? '' : a}x^2$ at $x = ${x0}$.`
            },
            hint: {
              bm: `Bezakan dahulu: $\\frac{dy}{dx} = ${2 * a}x$, kemudian ganti $x = ${x0}$.`,
              en: `Differentiate first: $\\frac{dy}{dx} = ${2 * a}x$, then substitute $x = ${x0}$.`
            },
            explain: {
              bm: `$\\frac{dy}{dx} = ${2 * a}x \\Rightarrow$ pada $x = ${x0}$, $m = ${2 * a}(${x0}) = ${ans}$.`,
              en: `$\\frac{dy}{dx} = ${2 * a}x \\Rightarrow$ at $x = ${x0}$, $m = ${2 * a}(${x0}) = ${ans}$.`
            },
            visual: { kind: 'quad', badge: `dy/dx at x=${x0}` }
          };
        }
        if (mode === 'medium') {
          const a = rng.int(1, 3);
          const b = rng.int(-5, 5, true);
          const c = rng.int(-4, 6);
          const x0 = rng.int(-2, 3, true);
          const ans = 2 * a * x0 + b;
          const ch = smartNumChoices(ans, 2, rng);
          return {
            chapId: 'f5-c2',
            errorCode: 'P',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Cari kecerunan tangen kepada $y = ${fmtPolyQuadratic(a, b, c)}$ pada $x = ${x0}$.`,
              en: `Find the tangent gradient to $y = ${fmtPolyQuadratic(a, b, c)}$ at $x = ${x0}$.`
            },
            hint: {
              bm: `Bezakan sebutan demi sebutan: $\\frac{dy}{dx} = ${2 * a}x ${fmtSigned(b)}$.`,
              en: `Differentiate term by term: $\\frac{dy}{dx} = ${2 * a}x ${fmtSigned(b)}$.`
            },
            explain: {
              bm: `$\\frac{dy}{dx} = ${2 * a}(${x0}) ${fmtSigned(b)} = ${ans}$.`,
              en: `$\\frac{dy}{dx} = ${2 * a}(${x0}) ${fmtSigned(b)} = ${ans}$.`
            },
            visual: { kind: 'quad', badge: 'Tangent Slope' }
          };
        }
        // Hard: Limit (x^2 - a^2)/(x - a) OR normal gradient -1/m
        if (rng.next() > 0.45) {
          const a = rng.int(2, 9);
          const ans = 2 * a;
          return {
            chapId: 'f5-c2',
            errorCode: 'P',
            inputType: 'number',
            answer: ans,
            tol: 0.05,
            prompt: {
              bm: `Nilaikan had $\\lim_{x \\to ${a}} \\frac{x^2 - ${a * a}}{x - ${a}}$.`,
              en: `Evaluate the limit $\\lim_{x \\to ${a}} \\frac{x^2 - ${a * a}}{x - ${a}}$.`
            },
            hint: {
              bm: `Faktorkan pengangka: $x^2 - ${a * a} = (x - ${a})(x + ${a})$ dan mansuhkan $(x - ${a})$.`,
              en: `Factor the numerator: $x^2 - ${a * a} = (x - ${a})(x + ${a})$ and cancel $(x - ${a})$.`
            },
            explain: {
              bm: `$\\lim_{x \\to ${a}} (x + ${a}) = ${a} + ${a} = ${ans}$.`,
              en: `$\\lim_{x \\to ${a}} (x + ${a}) = ${a} + ${a} = ${ans}$.`
            },
            visual: { badge: `lim x→${a}` }
          };
        }
        const mTan = rng.pick([-4, -2, 2, 4]);
        const x0 = 1;
        const b = mTan - 2 * x0; // y = x^2 + b x has dy/dx = 2x + b = mTan at x=1
        const mNorm = cleanZero(-1 / mTan, 2);
        return {
          chapId: 'f5-c2',
          errorCode: 'P',
          inputType: 'number',
          answer: mNorm,
          tol: 0.03,
          prompt: {
            bm: `Cari kecerunan **normal** kepada lengkung $y = ${fmtPolyQuadratic(1, b, 3)}$ pada $x = 1$ (perpuluhan tepat).`,
            en: `Find the **normal** gradient to $y = ${fmtPolyQuadratic(1, b, 3)}$ at $x = 1$ (exact decimal).`
          },
          hint: {
            bm: 'Kira kecerunan tangen $m_t = \\frac{dy}{dx}$, kemudian guna $m_n = -\\frac{1}{m_t}$.',
            en: 'Find tangent slope $m_t = \\frac{dy}{dx}$, then use $m_n = -\\frac{1}{m_t}$.'
          },
          explain: {
            bm: `$m_t = 2(1) ${fmtSigned(b)} = ${mTan} \\Rightarrow m_n = -\\frac{1}{${mTan}} = ${mNorm}$.`,
            en: `$m_t = 2(1) ${fmtSigned(b)} = ${mTan} \\Rightarrow m_n = -\\frac{1}{${mTan}} = ${mNorm}$.`
          },
          visual: { kind: 'quad', badge: 'Normal -1/m' }
        };
      }
    },
    {
      num: 2,
      title: { bm: 'Petua Kuasa d/dx', en: 'Power Rule d/dx' },
      generate(mode, rng) {
        if (mode === 'easy') {
          const a = rng.int(2, 6);
          const n = rng.int(3, 6);
          const ch = buildTrapChoices(
            `$${a * n}x^{${n - 1}}$`,
            [`$${a}x^{${n - 1}}$`, `$${a * n}x^{${n}}$`, `$${a + n}x^{${n - 1}}$`],
            rng, 'en'
          );
          return {
            chapId: 'f5-c2',
            errorCode: 'K',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Bezakan $y = ${a}x^{${n}}$ terhadap $x$.`,
              en: `Differentiate $y = ${a}x^{${n}}$ with respect to $x$.`
            },
            hint: {
              bm: 'Turunkan kuasa untuk didarab, kemudian tolak $1$ daripada kuasa.',
              en: 'Bring the exponent down to multiply, then subtract $1$ from it.'
            },
            explain: {
              bm: `$\\frac{dy}{dx} = ${a}(${n})x^{${n}-1} = ${a * n}x^{${n - 1}}$.`,
              en: `$\\frac{dy}{dx} = ${a}(${n})x^{${n}-1} = ${a * n}x^{${n - 1}}$.`
            },
            visual: { badge: 'd/dx (axⁿ)' }
          };
        }
        if (mode === 'medium') {
          const a = rng.int(1, 3);
          const b = rng.int(2, 5) * rng.pick([-1, 1]);
          const c = rng.int(2, 7);
          const d = rng.int(1, 9);
          const fmt = (c3, c2, c1) => {
            const p = [`${c3}x^2`];
            p.push(c2 >= 0 ? `+ ${c2}x` : `- ${Math.abs(c2)}x`);
            p.push(c1 >= 0 ? `+ ${c1}` : `- ${Math.abs(c1)}`);
            return `$${p.join(' ')}$`;
          };
          const ch = buildTrapChoices(
            fmt(3 * a, 2 * b, c),
            [fmt(3 * a, 2 * b, c + d), fmt(a, b, c), fmt(3 * a, b, c)],
            rng, 'en'
          );
          return {
            chapId: 'f5-c2',
            errorCode: 'K',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Bezakan $y = ${a === 1 ? '' : a}x^3 ${fmtSigned(b)}x^2 + ${c}x + ${d}$.`,
              en: `Differentiate $y = ${a === 1 ? '' : a}x^3 ${fmtSigned(b)}x^2 + ${c}x + ${d}$.`
            },
            hint: {
              bm: `Terbitan bagi pemalar $${d}$ ialah $0$.`,
              en: `The derivative of the constant $${d}$ is $0$.`
            },
            explain: {
              bm: `$\\frac{dy}{dx} = ${3 * a}x^2 ${fmtSigned(2 * b)}x + ${c}$.`,
              en: `$\\frac{dy}{dx} = ${3 * a}x^2 ${fmtSigned(2 * b)}x + ${c}$.`
            },
            visual: { badge: 'Multi-term d/dx' }
          };
        }
        // Hard: negative / fractional power
        if (rng.next() > 0.4) {
          const a = rng.int(2, 5);
          const n = rng.pick([2, 3, 4]);
          const ch = buildTrapChoices(
            `$-\\frac{${a * n}}{x^{${n + 1}}}$`,
            [`$\\frac{${a * n}}{x^{${n + 1}}}$`, `$-\\frac{${a * n}}{x^{${n - 1}}}$`, `$-\\frac{${a}}{x^{${n + 1}}}$`],
            rng, 'en'
          );
          return {
            chapId: 'f5-c2',
            errorCode: 'K',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Bezakan $y = \\frac{${a}}{x^{${n}}}$ terhadap $x$.`,
              en: `Differentiate $y = \\frac{${a}}{x^{${n}}}$ with respect to $x$.`
            },
            hint: {
              bm: `Tulis sebagai $y = ${a}x^{-${n}}$, kemudian guna Petua Kuasa.`,
              en: `Rewrite as $y = ${a}x^{-${n}}$, then apply the Power Rule.`
            },
            explain: {
              bm: `$\\frac{dy}{dx} = ${a}(-${n})x^{-${n + 1}} = -\\frac{${a * n}}{x^{${n + 1}}}$.`,
              en: `$\\frac{dy}{dx} = ${a}(-${n})x^{-${n + 1}} = -\\frac{${a * n}}{x^{${n + 1}}}$.`
            },
            visual: { badge: 'Negative Power' }
          };
        }
        const k = rng.pick([4, 6, 8, 10]);
        const ch = buildTrapChoices(
          `$\\frac{${k / 2}}{\\sqrt{x}}$`,
          [`$\\frac{${k}}{\\sqrt{x}}$`, `$${k / 2}\\sqrt{x}$`, `$-\\frac{${k / 2}}{\\sqrt{x}}$`],
          rng, 'en'
        );
        return {
          chapId: 'f5-c2',
          errorCode: 'K',
          inputType: 'choice',
          options: ch.options,
          answer: ch.answer,
          prompt: {
            bm: `Bezakan $y = ${k}\\sqrt{x}$ terhadap $x$.`,
            en: `Differentiate $y = ${k}\\sqrt{x}$ with respect to $x$.`
          },
          hint: {
            bm: 'Tulis $\\sqrt{x} = x^{1/2}$ dahulu.',
            en: 'Rewrite $\\sqrt{x} = x^{1/2}$ first.'
          },
          explain: {
            bm: `$\\frac{dy}{dx} = ${k}\\left(\\frac{1}{2}\\right)x^{-1/2} = \\frac{${k / 2}}{\\sqrt{x}}$.`,
            en: `$\\frac{dy}{dx} = ${k}\\left(\\frac{1}{2}\\right)x^{-1/2} = \\frac{${k / 2}}{\\sqrt{x}}$.`
          },
          visual: { badge: 'Fractional Power' }
        };
      }
    },
    {
      num: 3,
      title: { bm: 'Petua Rantai (ax+b)ⁿ', en: 'Chain Rule (ax+b)ⁿ' },
      generate(mode, rng) {
        const a = rng.int(2, 4);
        const n = rng.int(3, 5);
        if (mode === 'easy') {
          const b = rng.int(1, 5);
          const ch = buildTrapChoices(
            `$${a * n}(${a}x + ${b})^{${n - 1}}$`,
            [`$${n}(${a}x + ${b})^{${n - 1}}$`, `$${a}(${a}x + ${b})^{${n - 1}}$`, `$${a * n}(${a}x + ${b})^{${n}}$`],
            rng, 'en'
          );
          return {
            chapId: 'f5-c2',
            errorCode: 'K',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Bezakan $y = (${a}x + ${b})^{${n}}$ menggunakan Petua Rantai.`,
              en: `Differentiate $y = (${a}x + ${b})^{${n}}$ using the Chain Rule.`
            },
            hint: {
              bm: `Jangan lupa darabkan terbitan dalaman ($${a}$).`,
              en: `Do not forget to multiply by the inner derivative ($${a}$).`
            },
            explain: {
              bm: `$\\frac{dy}{dx} = ${n}(${a}x+${b})^{${n - 1}}(${a}) = ${a * n}(${a}x+${b})^{${n - 1}}$.`,
              en: `$\\frac{dy}{dx} = ${n}(${a}x+${b})^{${n - 1}}(${a}) = ${a * n}(${a}x+${b})^{${n - 1}}$.`
            },
            visual: { badge: 'Chain Rule' }
          };
        }
        if (mode === 'medium') {
          const innerTarget = rng.pick([-2, -1, 1, 2]);
          const x0 = rng.int(1, 2);
          const b = innerTarget - a * x0;
          const ans = a * n * Math.pow(innerTarget, n - 1);
          return {
            chapId: 'f5-c2',
            errorCode: 'K',
            inputType: 'number',
            answer: ans,
            tol: 0.05,
            prompt: {
              bm: `Diberi $y = (${a}x ${fmtSigned(b)})^{${n}}$. Cari nilai $\\frac{dy}{dx}$ pada $x = ${x0}$.`,
              en: `Given $y = (${a}x ${fmtSigned(b)})^{${n}}$. Evaluate $\\frac{dy}{dx}$ at $x = ${x0}$.`
            },
            hint: {
              bm: `Guna $\\frac{dy}{dx} = ${a * n}(${a}x ${fmtSigned(b)})^{${n - 1}}$, kemudian ganti $x = ${x0}$.`,
              en: `Use $\\frac{dy}{dx} = ${a * n}(${a}x ${fmtSigned(b)})^{${n - 1}}$, then substitute $x = ${x0}$.`
            },
            explain: {
              bm: `Pada $x = ${x0}$, kurungan $= ${innerTarget}$, maka $\\frac{dy}{dx} = ${a * n}(${innerTarget})^{${n - 1}} = ${ans}$.`,
              en: `At $x = ${x0}$, inner $= ${innerTarget}$, so $\\frac{dy}{dx} = ${a * n}(${innerTarget})^{${n - 1}} = ${ans}$.`
            },
            visual: { badge: `Chain @ x=${x0}` }
          };
        }
        // Hard: k / (ax + b)^n
        const k = rng.int(2, 4);
        const b = rng.int(1, 5);
        const p = rng.pick([2, 3]);
        const ch = buildTrapChoices(
          `$-\\frac{${k * p * a}}{(${a}x + ${b})^{${p + 1}}}$`,
          [
            `$-\\frac{${k * p}}{(${a}x + ${b})^{${p + 1}}}$`,
            `$\\frac{${k * p * a}}{(${a}x + ${b})^{${p + 1}}}$`,
            `$-\\frac{${k * p * a}}{(${a}x + ${b})^{${p - 1}}}$`
          ],
          rng, 'en'
        );
        return {
          chapId: 'f5-c2',
          errorCode: 'K',
          inputType: 'choice',
          options: ch.options,
          answer: ch.answer,
          prompt: {
            bm: `Bezakan $y = \\frac{${k}}{(${a}x + ${b})^{${p}}}$ terhadap $x$.`,
            en: `Differentiate $y = \\frac{${k}}{(${a}x + ${b})^{${p}}}$ with respect to $x$.`
          },
          hint: {
            bm: `Tulis sebagai $y = ${k}(${a}x + ${b})^{-${p}}$, kemudian darab kuasa $-${p}$ dan terbitan dalaman $${a}$.`,
            en: `Rewrite as $y = ${k}(${a}x + ${b})^{-${p}}$, then multiply by $-${p}$ and inner derivative $${a}$.`
          },
          explain: {
            bm: `$\\frac{dy}{dx} = ${k}(-${p})(${a})(${a}x+${b})^{-${p + 1}} = -\\frac{${k * p * a}}{(${a}x+${b})^{${p + 1}}}$.`,
            en: `$\\frac{dy}{dx} = ${k}(-${p})(${a})(${a}x+${b})^{-${p + 1}} = -\\frac{${k * p * a}}{(${a}x+${b})^{${p + 1}}}$.`
          },
          visual: { badge: 'Chain Negative' }
        };
      }
    },
    {
      num: 4,
      title: { bm: 'Hasil Darab & Hasil Bahagi', en: 'Product & Quotient Rule' },
      generate(mode, rng) {
        if (mode === 'easy') {
          const isProd = rng.next() > 0.45;
          const ch = isProd
            ? buildTrapChoices('$v\\frac{du}{dx} + u\\frac{dv}{dx}$', ['$u\\frac{du}{dx} + v\\frac{dv}{dx}$', '$\\frac{du}{dx}\\cdot\\frac{dv}{dx}$', '$v\\frac{du}{dx} - u\\frac{dv}{dx}$'], rng, 'en')
            : buildTrapChoices('$\\frac{v\\frac{du}{dx} - u\\frac{dv}{dx}}{v^2}$', ['$\\frac{u\\frac{dv}{dx} - v\\frac{du}{dx}}{v^2}$', '$\\frac{v\\frac{du}{dx} + u\\frac{dv}{dx}}{v^2}$', '$\\frac{\\frac{du}{dx}}{\\frac{dv}{dx}}$'], rng, 'en');
          return {
            chapId: 'f5-c2',
            errorCode: 'P',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: isProd
                ? 'Pilih rumus **Petua Hasil Darab** bagi $y = uv$.'
                : 'Pilih rumus **Petua Hasil Bahagi** bagi $y = \\frac{u}{v}$.',
              en: isProd
                ? 'Choose the correct **Product Rule** formula for $y = uv$.'
                : 'Choose the correct **Quotient Rule** formula for $y = \\frac{u}{v}$.'
            },
            hint: {
              bm: isProd ? 'Tambah $v\\,u\' + u\\,v\'$.' : 'Guna $(v\\,u\' - u\\,v\') / v^2$ (mula dengan $v\\,u\'$!).',
              en: isProd ? 'Add $v\\,u\' + u\\,v\'$.' : 'Use $(v\\,u\' - u\\,v\') / v^2$ (start with $v\\,u\'$!).'
            },
            explain: {
              bm: isProd
                ? 'Untuk $y = uv$: $\\frac{dy}{dx} = v\\frac{du}{dx} + u\\frac{dv}{dx}$.'
                : 'Untuk $y = \\frac{u}{v}$: $\\frac{dy}{dx} = \\frac{v\\frac{du}{dx} - u\\frac{dv}{dx}}{v^2}$.',
              en: isProd
                ? 'For $y = uv$: $\\frac{dy}{dx} = v\\frac{du}{dx} + u\\frac{dv}{dx}$.'
                : 'For $y = \\frac{u}{v}$: $\\frac{dy}{dx} = \\frac{v\\frac{du}{dx} - u\\frac{dv}{dx}}{v^2}$.'
            },
            visual: { badge: isProd ? 'Product Rule' : 'Quotient Rule' }
          };
        }
        if (mode === 'medium') {
          const a = rng.int(1, 3), b = rng.int(-3, 4, true);
          const c = rng.int(1, 3), d = rng.int(-3, 4, true);
          const x0 = rng.int(1, 2);
          const u = a * x0 + b, v = c * x0 + d;
          const ans = v * a + u * c;
          const ch = smartNumChoices(ans, 3, rng);
          return {
            chapId: 'f5-c2',
            errorCode: 'K',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Diberi $y = (${fmtTerm(a, 'x')} ${fmtSigned(b)})(${fmtTerm(c, 'x')} ${fmtSigned(d)})$. Cari nilai $\\frac{dy}{dx}$ pada $x = ${x0}$.`,
              en: `Given $y = (${fmtTerm(a, 'x')} ${fmtSigned(b)})(${fmtTerm(c, 'x')} ${fmtSigned(d)})$. Evaluate $\\frac{dy}{dx}$ at $x = ${x0}$.`
            },
            hint: {
              bm: 'Guna Petua Hasil Darab $v u\' + u v\'$ pada $x = ' + x0 + '$.',
              en: 'Apply the Product Rule $v u\' + u v\'$ at $x = ' + x0 + '$.'
            },
            explain: {
              bm: `Pada $x=${x0}$: $u=${u}, u'=${a}, v=${v}, v'=${c} \\Rightarrow \\frac{dy}{dx} = (${v})(${a}) + (${u})(${c}) = ${ans}$.`,
              en: `At $x=${x0}$: $u=${u}, u'=${a}, v=${v}, v'=${c} \\Rightarrow \\frac{dy}{dx} = (${v})(${a}) + (${u})(${c}) = ${ans}$.`
            },
            visual: { badge: 'Product Eval' }
          };
        }
        // Hard: d/dx [ x^m (ax + b)^n ] at x = x0
        const m = rng.pick([1, 2]);
        const n = rng.pick([2, 3]);
        const a = rng.pick([1, 2]);
        const x0 = rng.pick([1, 2]);
        const inner = rng.pick([-1, 1, 2]);
        const b = inner - a * x0;
        const u = Math.pow(x0, m);
        const du = m * Math.pow(x0, m - 1);
        const v = Math.pow(inner, n);
        const dv = n * a * Math.pow(inner, n - 1);
        const ans = v * du + u * dv;
        const xPow = m === 1 ? 'x' : `x^${m}`;
        return {
          chapId: 'f5-c2',
          errorCode: 'K',
          inputType: 'number',
          answer: ans,
          tol: 0.05,
          prompt: {
            bm: `Cari nilai $\\frac{dy}{dx}$ bagi $y = ${xPow}(${fmtTerm(a, 'x')} ${fmtSigned(b)})^{${n}}$ pada $x = ${x0}$.`,
            en: `Evaluate $\\frac{dy}{dx}$ for $y = ${xPow}(${fmtTerm(a, 'x')} ${fmtSigned(b)})^{${n}}$ at $x = ${x0}$.`
          },
          hint: {
            bm: 'Gabungkan Petua Hasil Darab dan Petua Rantai: $v u\' + u v\'$.',
            en: 'Combine the Product and Chain Rules: $v u\' + u v\'$.'
          },
          explain: {
            bm: `Pada $x=${x0}$: $u=${u}, u'=${du}, v=${v}, v'=${dv} \\Rightarrow (${v})(${du}) + (${u})(${dv}) = ${ans}$.`,
            en: `At $x=${x0}$: $u=${u}, u'=${du}, v=${v}, v'=${dv} \\Rightarrow (${v})(${du}) + (${u})(${dv}) = ${ans}$.`
          },
          visual: { badge: 'Product + Chain' }
        };
      }
    },
    {
      num: 5,
      title: { bm: 'Titik Pusingan & d²y/dx²', en: 'Turning Points & d²y/dx²' },
      generate(mode, rng) {
        if (mode === 'easy') {
          const hV = rng.int(1, 5);
          const c = rng.int(1, 8);
          return {
            chapId: 'f5-c2',
            errorCode: 'K',
            inputType: 'slider',
            slider: { min: 0, max: 6, step: 0.5, default: hV >= 3 ? 1 : 4.5, unit: '' },
            answer: hV,
            tol: 0.25,
            prompt: {
              bm: `Seret kereta coaster ke titik pusingan ($\\frac{dy}{dx} = 0$) bagi $y = x^2 - ${2 * hV}x + ${c}$.`,
              en: `Drag the coaster cart to the turning point ($\\frac{dy}{dx} = 0$) of $y = x^2 - ${2 * hV}x + ${c}$.`
            },
            hint: {
              bm: `Tetapkan $\\frac{dy}{dx} = 2x - ${2 * hV} = 0$.`,
              en: `Set $\\frac{dy}{dx} = 2x - ${2 * hV} = 0$.`
            },
            explain: {
              bm: `$2x - ${2 * hV} = 0 \\Rightarrow x = ${hV}$.`,
              en: `$2x - ${2 * hV} = 0 \\Rightarrow x = ${hV}$.`
            },
            visual: { kind: 'quad', vertexX: hV, opensDown: false, badge: 'Drag to dy/dx = 0' }
          };
        }
        if (mode === 'medium') {
          const a = rng.pick([-2, -1, 1, 2]);
          const hV = rng.pick([-1.5, -1, -0.5, 0.5, 1, 1.5, 2, 2.5]);
          const b = cleanZero(-2 * a * hV, 2);
          const c = rng.int(-3, 5);
          return {
            chapId: 'f5-c2',
            errorCode: 'K',
            inputType: 'slider',
            slider: { min: -2.5, max: 3.5, step: 0.5, default: hV > 0 ? -1 : 2, unit: '' },
            answer: hV,
            tol: 0.25,
            prompt: {
              bm: `Seret kereta coaster ke kedudukan $x$ di mana $\\frac{dy}{dx} = 0$ bagi $y = ${fmtPolyQuadratic(a, b, c)}$.`,
              en: `Drag the coaster cart to the $x$-position where $\\frac{dy}{dx} = 0$ for $y = ${fmtPolyQuadratic(a, b, c)}$.`
            },
            hint: {
              bm: `Bezakan: $\\frac{dy}{dx} = ${2 * a}x ${fmtSigned(b)} = 0$.`,
              en: `Differentiate: $\\frac{dy}{dx} = ${2 * a}x ${fmtSigned(b)} = 0$.`
            },
            explain: {
              bm: `$${2 * a}x ${fmtSigned(b)} = 0 \\Rightarrow x = ${hV}$.`,
              en: `$${2 * a}x ${fmtSigned(b)} = 0 \\Rightarrow x = ${hV}$.`
            },
            visual: { kind: 'quad', vertexX: hV, opensDown: a < 0, badge: 'Stationary Point' }
          };
        }
        // Hard: classify Min vs Max via second derivative d²y/dx²
        const isMin = rng.next() > 0.5;
        const a = rng.int(1, 3) * (isMin ? 1 : -1);
        const hV = rng.int(-2, 3, true);
        const b = -2 * a * hV;
        const c = rng.int(-4, 6);
        const d2 = 2 * a;
        const correctEn = isMin ? `Minimum ($\\frac{d^2y}{dx^2} = ${d2} > 0$)` : `Maximum ($\\frac{d^2y}{dx^2} = ${d2} < 0$)`;
        const wrong1 = isMin ? `Maximum ($\\frac{d^2y}{dx^2} = ${d2} > 0$)` : `Minimum ($\\frac{d^2y}{dx^2} = ${d2} < 0$)`;
        const wrong2 = isMin ? `Maximum ($\\frac{d^2y}{dx^2} = ${-d2} < 0$)` : `Minimum ($\\frac{d^2y}{dx^2} = ${-d2} > 0$)`;
        const wrong3 = `Inflexion ($\\frac{d^2y}{dx^2} = 0$)`;
        const ch = buildTrapChoices(correctEn, [wrong1, wrong2, wrong3], rng, 'en');
        return {
          chapId: 'f5-c2',
          errorCode: 'K',
          inputType: 'choice',
          options: ch.options,
          answer: ch.answer,
          prompt: {
            bm: `Guna ujian terbitan kedua untuk menentukan jenis titik pusingan bagi $y = ${fmtPolyQuadratic(a, b, c)}$.`,
            en: `Use the second derivative test to classify the turning point of $y = ${fmtPolyQuadratic(a, b, c)}$.`
          },
          hint: {
            bm: 'Jika $\\frac{d^2y}{dx^2} > 0$ maka Minimum; jika $\\frac{d^2y}{dx^2} < 0$ maka Maksimum.',
            en: 'If $\\frac{d^2y}{dx^2} > 0$ it is a Minimum; if $\\frac{d^2y}{dx^2} < 0$ it is a Maximum.'
          },
          explain: {
            bm: `$\\frac{d^2y}{dx^2} = ${d2}$, maka titik pusingan ialah **${isMin ? 'Minimum' : 'Maksimum'}**.`,
            en: `$\\frac{d^2y}{dx^2} = ${d2}$, so the turning point is a **${isMin ? 'Minimum' : 'Maximum'}**.`
          },
          visual: { kind: 'quad', vertexX: 0, opensDown: !isMin, badge: 'd²y/dx² Test' }
        };
      }
    },
    {
      num: 6,
      title: { bm: 'Kadar Perubahan & Perubahan Kecil', en: 'Connected Rates & Small Changes' },
      generate(mode, rng) {
        if (mode === 'easy') {
          const r = rng.int(2, 6);
          const dr = rng.int(1, 4);
          const ans = 2 * r * dr;
          const ch = smartNumChoices(ans, 2, rng, '\\pi');
          return {
            chapId: 'f5-c2',
            errorCode: 'K',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Luas bulatan $A = \\pi r^2$. Jika $r = ${r}$ cm dan $\\frac{dr}{dt} = ${dr}$ cm/s, cari $\\frac{dA}{dt}$ dalam sebutan $\\pi$.`,
              en: `Circle area $A = \\pi r^2$. If $r = ${r}$ cm and $\\frac{dr}{dt} = ${dr}$ cm/s, find $\\frac{dA}{dt}$ in terms of $\\pi$.`
            },
            hint: {
              bm: 'Guna $\\frac{dA}{dt} = \\frac{dA}{dr}\\cdot\\frac{dr}{dt} = 2\\pi r\\cdot\\frac{dr}{dt}$.',
              en: 'Use $\\frac{dA}{dt} = \\frac{dA}{dr}\\cdot\\frac{dr}{dt} = 2\\pi r\\cdot\\frac{dr}{dt}$.'
            },
            explain: {
              bm: `$\\frac{dA}{dt} = 2\\pi(${r})(${dr}) = ${ans}\\pi$ cm$^2$/s.`,
              en: `$\\frac{dA}{dt} = 2\\pi(${r})(${dr}) = ${ans}\\pi$ cm$^2$/s.`
            },
            visual: { badge: 'dA/dt' }
          };
        }
        if (mode === 'medium') {
          const isCube = rng.next() > 0.5;
          if (isCube) {
            const x = rng.int(2, 5);
            const dx = rng.int(1, 3);
            const ans = 3 * x * x * dx;
            const ch = buildTrapChoices(`$${ans}$`, [`$${x * x * dx}$`, `$${2 * x * dx}$`, `$${ans + 3}$`], rng, 'en');
            return {
              chapId: 'f5-c2',
              errorCode: 'K',
              inputType: 'choice',
              options: ch.options,
              answer: ch.answer,
              prompt: {
                bm: `Isi padu kubus $V = x^3$. Jika sisi $x = ${x}$ cm mengembang pada kadar $\\frac{dx}{dt} = ${dx}$ cm/s, cari $\\frac{dV}{dt}$.`,
                en: `Cube volume is $V = x^3$. If edge $x = ${x}$ cm expands at $\\frac{dx}{dt} = ${dx}$ cm/s, find $\\frac{dV}{dt}$.`
              },
              hint: {
                bm: 'Guna $\\frac{dV}{dt} = 3x^2 \\frac{dx}{dt}$.',
                en: 'Use $\\frac{dV}{dt} = 3x^2 \\frac{dx}{dt}$.'
              },
              explain: {
                bm: `$\\frac{dV}{dt} = 3(${x}^2)(${dx}) = ${ans}$ cm$^3$/s.`,
                en: `$\\frac{dV}{dt} = 3(${x}^2)(${dx}) = ${ans}$ cm$^3$/s.`
              },
              visual: { badge: 'Cube dV/dt' }
            };
          }
          const r = rng.int(2, 4);
          const dr = rng.int(1, 3);
          const ans = 4 * r * r * dr;
          const ch = smartNumChoices(ans, 4, rng, '\\pi');
          return {
            chapId: 'f5-c2',
            errorCode: 'K',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Isi padu sfera $V = \\frac{4}{3}\\pi r^3$. Jika $r = ${r}$ cm dan $\\frac{dr}{dt} = ${dr}$ cm/s, cari $\\frac{dV}{dt}$ dalam sebutan $\\pi$.`,
              en: `Sphere volume is $V = \\frac{4}{3}\\pi r^3$. If $r = ${r}$ cm and $\\frac{dr}{dt} = ${dr}$ cm/s, find $\\frac{dV}{dt}$ in terms of $\\pi$.`
            },
            hint: {
              bm: 'Bezakan $\\frac{4}{3}\\pi r^3$ menjadi $\\frac{dV}{dr} = 4\\pi r^2$.',
              en: 'Differentiate $\\frac{4}{3}\\pi r^3$ to get $\\frac{dV}{dr} = 4\\pi r^2$.'
            },
            explain: {
              bm: `$\\frac{dV}{dt} = 4\\pi(${r}^2)(${dr}) = ${ans}\\pi$ cm$^3$/s.`,
              en: `$\\frac{dV}{dt} = 4\\pi(${r}^2)(${dr}) = ${ans}\\pi$ cm$^3$/s.`
            },
            visual: { badge: 'Sphere dV/dt' }
          };
        }
        // Hard: small change approximation dy ≈ (dy/dx) dx
        const a = rng.int(1, 3);
        const n = rng.pick([2, 3]);
        const x0 = rng.int(2, 4);
        const dx = rng.pick([-0.02, -0.01, 0.01, 0.02, 0.05]);
        const dyDx = a * n * Math.pow(x0, n - 1);
        const ans = cleanZero(dyDx * dx, 3);
        return {
          chapId: 'f5-c2',
          errorCode: 'K',
          inputType: 'number',
          answer: ans,
          tol: 0.01,
          prompt: {
            bm: `Diberi $y = ${a === 1 ? '' : a}x^{${n}}$. Jika $x$ berubah dari $${x0}$ ke $${cleanZero(x0 + dx, 2)}$, anggarkan perubahan kecil $\\delta y$.`,
            en: `Given $y = ${a === 1 ? '' : a}x^{${n}}$. If $x$ changes from $${x0}$ to $${cleanZero(x0 + dx, 2)}$, approximate the small change $\\delta y$.`
          },
          hint: {
            bm: `Guna $\\delta y \\approx \\frac{dy}{dx}\\cdot\\delta x$ dengan $\\delta x = ${dx}$.`,
            en: `Use $\\delta y \\approx \\frac{dy}{dx}\\cdot\\delta x$ with $\\delta x = ${dx}$.`
          },
          explain: {
            bm: `$\\frac{dy}{dx} = ${a * n}x^{${n - 1}} = ${dyDx}$ pada $x=${x0}$. Maka $\\delta y \\approx ${dyDx}(${dx}) = ${ans}$.`,
            en: `$\\frac{dy}{dx} = ${a * n}x^{${n - 1}} = ${dyDx}$ at $x=${x0}$. Thus $\\delta y \\approx ${dyDx}(${dx}) = ${ans}$.`
          },
          visual: { badge: 'δy ≈ (dy/dx)δx' }
        };
      }
    },
    {
      num: 7,
      title: { bm: 'Kamiran Tak Tentu (+c)', en: 'Indefinite Integral (+c)' },
      generate(mode, rng) {
        if (mode === 'easy') {
          const n = rng.int(2, 5);
          const ch = buildTrapChoices(
            `$x^{${n + 1}} + c$`,
            [`$x^{${n + 1}}$`, `$${n}x^{${n - 1}} + c$`, `$\\frac{x^{${n + 1}}}{${n}} + c$`],
            rng, 'en'
          );
          return {
            chapId: 'f5-c3',
            errorCode: 'J',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Cari $\\int ${n + 1}x^{${n}}\\,dx$.`,
              en: `Evaluate $\\int ${n + 1}x^{${n}}\\,dx$.`
            },
            hint: {
              bm: 'Tambah $1$ pada kuasa, bahagi kuasa baharu, dan jangan lupa $+c$!',
              en: 'Add $1$ to the exponent, divide by the new power, and include $+c$!'
            },
            explain: {
              bm: `$\\int ${n + 1}x^{${n}}\\,dx = x^{${n + 1}} + c$.`,
              en: `$\\int ${n + 1}x^{${n}}\\,dx = x^{${n + 1}} + c$.`
            },
            visual: { kind: 'area', badge: '∫ + c' }
          };
        }
        if (mode === 'medium') {
          const a = rng.pick([2, 3]);
          const n = rng.pick([2, 3]);
          const b = rng.int(1, 5);
          const q = rng.int(1, 2);
          const coeff = q * a * (n + 1);
          const lead = q === 1 ? '' : String(q);
          const ch = buildTrapChoices(
            `$${lead}(${a}x + ${b})^{${n + 1}} + c$`,
            [
              `$${q * a}(${a}x + ${b})^{${n + 1}} + c$`,
              `$${lead}(${a}x + ${b})^{${n + 1}}$`,
              `$${q * (n + 1)}(${a}x + ${b})^{${n + 1}} + c$`
            ],
            rng, 'en'
          );
          return {
            chapId: 'f5-c3',
            errorCode: 'K',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Cari $\\int ${coeff}(${a}x + ${b})^{${n}}\\,dx$.`,
              en: `Evaluate $\\int ${coeff}(${a}x + ${b})^{${n}}\\,dx$.`
            },
            hint: {
              bm: `Bahagi dengan kuasa baharu ($${n + 1}$) DAN pekali $x$ ($${a}$).`,
              en: `Divide by both the new power ($${n + 1}$) AND the $x$-coefficient ($${a}$).`
            },
            explain: {
              bm: `$\\frac{${coeff}}{${a}(${n + 1})}(${a}x+${b})^{${n + 1}} + c = ${lead}(${a}x+${b})^{${n + 1}} + c$.`,
              en: `$\\frac{${coeff}}{${a}(${n + 1})}(${a}x+${b})^{${n + 1}} + c = ${lead}(${a}x+${b})^{${n + 1}} + c$.`
            },
            visual: { kind: 'area', badge: 'Reverse Chain' }
          };
        }
        // Hard: find constant c given dy/dx = 2a x + b and curve passes through (x0, y0)
        const a = rng.int(1, 3);
        const b = rng.int(-4, 5, true);
        const cTrue = rng.int(-5, 8);
        const x0 = rng.int(1, 3);
        const y0 = a * x0 * x0 + b * x0 + cTrue;
        return {
          chapId: 'f5-c3',
          errorCode: 'J',
          inputType: 'number',
          answer: cTrue,
          tol: 0.05,
          prompt: {
            bm: `Fungsi kecerunan suatu lengkung ialah $\\frac{dy}{dx} = ${2 * a}x ${fmtSigned(b)}$. Jika lengkung melalui $(${x0}, ${y0})$, cari pemalar kamiran $c$ dalam $y = ${a === 1 ? '' : a}x^2 ${fmtSigned(b)}x + c$.`,
            en: `A curve has gradient $\\frac{dy}{dx} = ${2 * a}x ${fmtSigned(b)}$ and passes through $(${x0}, ${y0})$. Find the constant of integration $c$ in $y = ${a === 1 ? '' : a}x^2 ${fmtSigned(b)}x + c$.`
          },
          hint: {
            bm: `Gantikan $x = ${x0}, y = ${y0}$ ke dalam persamaan lengkung.`,
            en: `Substitute $x = ${x0}, y = ${y0}$ into the integrated curve equation.`
          },
          explain: {
            bm: `$${y0} = ${a}(${x0}^2) ${fmtSigned(b)}(${x0}) + c = ${a * x0 * x0 + b * x0} + c \\Rightarrow c = ${cTrue}$.`,
            en: `$${y0} = ${a}(${x0}^2) ${fmtSigned(b)}(${x0}) + c = ${a * x0 * x0 + b * x0} + c \\Rightarrow c = ${cTrue}$.`
          },
          visual: { kind: 'area', badge: 'Find +c' }
        };
      }
    },
    {
      num: 8,
      title: { bm: 'Kamiran Tentu & Luas', en: 'Definite Integral & Area' },
      generate(mode, rng) {
        if (mode === 'easy') {
          const b = rng.pick([2, 3, 4]);
          const ans = b * b * b;
          const ch = smartNumChoices(ans, 4, rng);
          return {
            chapId: 'f5-c3',
            errorCode: 'K',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Hitung luas di bawah lengkung $y = 3x^2$ dari $x = 0$ hingga $x = ${b}$.`,
              en: `Calculate the area under $y = 3x^2$ from $x = 0$ to $x = ${b}$.`
            },
            hint: {
              bm: `$\\int_0^{${b}} 3x^2\\,dx = [x^3]_0^{${b}}$.`,
              en: `$\\int_0^{${b}} 3x^2\\,dx = [x^3]_0^{${b}}$.`
            },
            explain: {
              bm: `$[x^3]_0^{${b}} = ${b}^3 - 0 = ${ans}$ unit$^2$.`,
              en: `$[x^3]_0^{${b}} = ${b}^3 - 0 = ${ans}$ units$^2$.`
            },
            visual: { kind: 'area', badge: '∫ 3x² dx' }
          };
        }
        if (mode === 'medium') {
          const a = rng.int(1, 3);
          const b = a + rng.int(1, 3);
          const k = rng.int(1, 5);
          const ans = (b * b + k * b) - (a * a + k * a);
          const ch = smartNumChoices(ans, 3, rng);
          return {
            chapId: 'f5-c3',
            errorCode: 'K',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Nilaikan $\\int_{${a}}^{${b}} (2x + ${k})\\,dx$.`,
              en: `Evaluate $\\int_{${a}}^{${b}} (2x + ${k})\\,dx$.`
            },
            hint: {
              bm: `Kamirkan menjadi $[x^2 + ${k}x]_{${a}}^{${b}}$ (had atas tolak had bawah).`,
              en: `Integrate to $[x^2 + ${k}x]_{${a}}^{${b}}$ (upper limit minus lower limit).`
            },
            explain: {
              bm: `$(${b}^2+${k}(${b})) - (${a}^2+${k}(${a})) = ${b * b + k * b} - ${a * a + k * a} = ${ans}$.`,
              en: `$(${b}^2+${k}(${b})) - (${a}^2+${k}(${a})) = ${b * b + k * b} - ${a * a + k * a} = ${ans}$.`
            },
            visual: { kind: 'area', badge: `∫[${a},${b}]` }
          };
        }
        // Hard: definite integral of 4x^3 on [a, b]
        const a = rng.pick([1, 2]);
        const b = a + rng.pick([1, 2]);
        const ans = Math.pow(b, 4) - Math.pow(a, 4);
        return {
          chapId: 'f5-c3',
          errorCode: 'K',
          inputType: 'number',
          answer: ans,
          tol: 0.05,
          prompt: {
            bm: `Hitung luas tepat di bawah lengkung $y = 4x^3$ dari $x = ${a}$ hingga $x = ${b}$.`,
            en: `Compute the exact area under $y = 4x^3$ from $x = ${a}$ to $x = ${b}$.`
          },
          hint: {
            bm: `$\\int_{${a}}^{${b}} 4x^3\\,dx = [x^4]_{${a}}^{${b}}$.`,
            en: `$\\int_{${a}}^{${b}} 4x^3\\,dx = [x^4]_{${a}}^{${b}}$.`
          },
          explain: {
            bm: `$[x^4]_{${a}}^{${b}} = ${b}^4 - ${a}^4 = ${Math.pow(b, 4)} - ${Math.pow(a, 4)} = ${ans}$ unit$^2$.`,
            en: `$[x^4]_{${a}}^{${b}} = ${b}^4 - ${a}^4 = ${Math.pow(b, 4)} - ${Math.pow(a, 4)} = ${ans}$ units$^2$.`
          },
          visual: { kind: 'area', badge: '∫ 4x³ dx' }
        };
      }
    },
    {
      num: 9,
      title: { bm: 'Isi Padu Kisaran π∫y²dx', en: 'Volume π∫y²dx' },
      generate(mode, rng) {
        if (mode === 'easy') {
          const c = rng.int(2, 5);
          const h = rng.int(2, 5);
          const ans = c * c * h;
          const ch = buildTrapChoices(`$${ans}$`, [`$${c * h}$`, `$${2 * c * h}$`, `$${ans + c}$`], rng, 'en');
          return {
            chapId: 'f5-c3',
            errorCode: 'K',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Garis $y = ${c}$ dikisarkan $360^\\circ$ mengelilingi paksi-$x$ dari $x=0$ ke $x=${h}$. Isi padu $= k\\pi$. Cari $k$.`,
              en: `The line $y = ${c}$ rotates $360^\\circ$ about the $x$-axis from $x=0$ to $x=${h}$. Volume $= k\\pi$. Find $k$.`
            },
            hint: {
              bm: 'Guna $V = \\pi\\int_0^{' + h + '} y^2\\,dx$ (jangan lupa kuasa duakan $y$!).',
              en: 'Use $V = \\pi\\int_0^{' + h + '} y^2\\,dx$ (remember to square $y$!).'
            },
            explain: {
              bm: `$V = \\pi[${c * c}x]_0^{${h}} = ${ans}\\pi \\Rightarrow k = ${ans}$.`,
              en: `$V = \\pi[${c * c}x]_0^{${h}} = ${ans}\\pi \\Rightarrow k = ${ans}$.`
            },
            visual: { kind: 'vol', badge: 'Cylinder π∫y²dx' }
          };
        }
        if (mode === 'medium') {
          // Cone y = kx on [0, h] where h is multiple of 3 -> exact k^2 h^3 / 3
          const k = rng.pick([1, 2, 3]);
          const h = rng.pick([3, 6]);
          const ans = (k * k * h * h * h) / 3;
          const ch = smartNumChoices(ans, 4, rng);
          return {
            chapId: 'f5-c3',
            errorCode: 'K',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Garis $y = ${k === 1 ? '' : k}x$ dikisarkan $360^\\circ$ mengelilingi paksi-$x$ dari $x=0$ ke $x=${h}$. Jika isi padu kon ialah $m\\pi$, cari $m$.`,
              en: `The line $y = ${k === 1 ? '' : k}x$ rotates $360^\\circ$ about the $x$-axis from $x=0$ to $x=${h}$. If the cone volume is $m\\pi$, find $m$.`
            },
            hint: {
              bm: `$V = \\pi\\int_0^{${h}} (${k === 1 ? '' : k}x)^2\\,dx = \\pi\\left[\\frac{${k * k}x^3}{3}\\right]_0^{${h}}$.`,
              en: `$V = \\pi\\int_0^{${h}} (${k === 1 ? '' : k}x)^2\\,dx = \\pi\\left[\\frac{${k * k}x^3}{3}\\right]_0^{${h}}$.`
            },
            explain: {
              bm: `$m = \\frac{${k * k}(${h}^3)}{3} = ${ans}$.`,
              en: `$m = \\frac{${k * k}(${h}^3)}{3} = ${ans}$.`
            },
            visual: { kind: 'vol', badge: 'Cone π∫y²dx' }
          };
        }
        // Hard: paraboloid y = sqrt(k x) on [a, b]
        const k = rng.pick([2, 4, 6]);
        const a = rng.pick([0, 1, 2]);
        const b = a + rng.pick([2, 3, 4]);
        const ans = (k * (b * b - a * a)) / 2;
        return {
          chapId: 'f5-c3',
          errorCode: 'K',
          inputType: 'number',
          answer: ans,
          tol: 0.05,
          prompt: {
            bm: `Lengkung $y = \\sqrt{${k}x}$ dikisarkan $360^\\circ$ mengelilingi paksi-$x$ dari $x=${a}$ ke $x=${b}$. Jika isi padu $= m\\pi$, cari $m$.`,
            en: `Curve $y = \\sqrt{${k}x}$ rotates $360^\\circ$ about the $x$-axis from $x=${a}$ to $x=${b}$. If the volume is $m\\pi$, find $m$.`
          },
          hint: {
            bm: `Kuasa dua membatalkan punca kuasa: $y^2 = ${k}x$. Kamirkan dari $${a}$ ke $${b}$.`,
            en: `Squaring removes the root: $y^2 = ${k}x$. Integrate from $${a}$ to $${b}$.`
          },
          explain: {
            bm: `$V = \\pi\\int_{${a}}^{${b}} ${k}x\\,dx = \\pi\\left[${k / 2}x^2\\right]_{${a}}^{${b}} = ${ans}\\pi \\Rightarrow m = ${ans}$.`,
            en: `$V = \\pi\\int_{${a}}^{${b}} ${k}x\\,dx = \\pi\\left[${k / 2}x^2\\right]_{${a}}^{${b}} = ${ans}\\pi \\Rightarrow m = ${ans}$.`
          },
          visual: { kind: 'vol', badge: 'Paraboloid Vol' }
        };
      }
    },
    {
      num: 10,
      title: { bm: 'Kinematik s ↔ v ↔ a', en: 'Kinematics s ↔ v ↔ a' },
      generate(mode, rng) {
        if (mode === 'easy') {
          const tStop = rng.int(2, 7);
          const u = 2 * tStop;
          const ch = smartNumChoices(tStop, 1, rng);
          return {
            chapId: 'f5-c8',
            errorCode: 'P',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Sesaran zarah $s = ${u}t - t^2$. Pada masa $t$ (s) manakah zarah **berhenti seketika** ($v = 0$)?`,
              en: `Particle displacement is $s = ${u}t - t^2$. At what time $t$ (s) does it stop **instantaneously** ($v = 0$)?`
            },
            hint: {
              bm: 'Bezakan untuk halaju: $v = \\frac{ds}{dt} = 0$.',
              en: 'Differentiate for velocity: $v = \\frac{ds}{dt} = 0$.'
            },
            explain: {
              bm: `$v = ${u} - 2t = 0 \\Rightarrow t = ${tStop}$ s.`,
              en: `$v = ${u} - 2t = 0 \\Rightarrow t = ${tStop}$ s.`
            },
            visual: { kind: 'quad', opensDown: true, badge: 'v = ds/dt = 0' }
          };
        }
        if (mode === 'medium') {
          const a = rng.int(1, 3);
          const b = rng.int(-6, 6, true);
          const c = rng.int(2, 8);
          const t0 = rng.int(1, 4);
          const ans = 2 * a * t0 + b;
          const ch = smartNumChoices(ans, 2, rng);
          return {
            chapId: 'f5-c8',
            errorCode: 'P',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Halaju zarah ialah $v = ${fmtPolyQuadratic(a, b, c, 't')}$ m/s. Hitung **pecutan** $a$ pada $t = ${t0}$ s.`,
              en: `Particle velocity is $v = ${fmtPolyQuadratic(a, b, c, 't')}$ m/s. Compute the **acceleration** $a$ at $t = ${t0}$ s.`
            },
            hint: {
              bm: 'Pecutan ialah $a = \\frac{dv}{dt}$.',
              en: 'Acceleration is $a = \\frac{dv}{dt}$.'
            },
            explain: {
              bm: `$a = ${2 * a}t ${fmtSigned(b)} \\Rightarrow$ pada $t = ${t0}$, $a = ${ans}$ m/s$^2$.`,
              en: `$a = ${2 * a}t ${fmtSigned(b)} \\Rightarrow$ at $t = ${t0}$, $a = ${ans}$ m/s$^2$.`
            },
            visual: { badge: 'a = dv/dt' }
          };
        }
        // Hard: integrate v(t) = 3t^2 - 2bt + c with s(0) = 0
        const b = rng.int(1, 3);
        const c = rng.int(2, 6);
        const t0 = rng.pick([2, 3]);
        const ans = t0 * t0 * t0 - b * t0 * t0 + c * t0;
        return {
          chapId: 'f5-c8',
          errorCode: 'K',
          inputType: 'number',
          answer: ans,
          tol: 0.05,
          unit: 'm',
          prompt: {
            bm: `Zarah bermula dari $O$ ($s = 0$ pada $t = 0$) dengan halaju $v = 3t^2 - ${2 * b}t + ${c}$. Hitung sesaran $s$ (m) pada $t = ${t0}$ s.`,
            en: `A particle starts from $O$ ($s = 0$ at $t = 0$) with velocity $v = 3t^2 - ${2 * b}t + ${c}$. Find its displacement $s$ (m) at $t = ${t0}$ s.`
          },
          hint: {
            bm: 'Kamirkan $v$: $s = \\int v\\,dt = t^3 - ' + b + 't^2 + ' + c + 't$.',
            en: 'Integrate $v$: $s = \\int v\\,dt = t^3 - ' + b + 't^2 + ' + c + 't$.'
          },
          explain: {
            bm: `$s = t^3 - ${b}t^2 + ${c}t \\Rightarrow s(${t0}) = ${t0 * t0 * t0} - ${b * t0 * t0} + ${c * t0} = ${ans}$ m.`,
            en: `$s = t^3 - ${b}t^2 + ${c}t \\Rightarrow s(${t0}) = ${t0 * t0 * t0} - ${b * t0 * t0} + ${c * t0} = ${ans}$ m.`
          },
          visual: { kind: 'area', badge: 's = ∫v dt' }
        };
      }
    },
    {
      num: 11,
      title: { bm: 'BOS: Larian Hyperloop', en: 'BOSS: Hyperloop Kinematics' },
      generate(mode, rng) {
        const tmpl = mode === 'easy' ? 0 : rng.pick([0, 1, 2]);
        if (tmpl === 0) {
          const k = rng.int(2, 6);
          const sMax = k * k;
          const ch = smartNumChoices(sMax, 3, rng);
          return {
            chapId: 'f5-c8',
            errorCode: 'K',
            inputType: mode === 'easy' ? 'choice' : 'number',
            options: mode === 'easy' ? ch.options : undefined,
            answer: mode === 'easy' ? ch.answer : sMax,
            tol: 0.05,
            unit: 'm',
            prompt: {
              bm: `BOS: Kapsul Hyperloop bergerak dengan $s = ${2 * k}t - t^2$. Cari **sesaran maksimum** apabila $v = 0$.`,
              en: `BOSS: The Hyperloop pod moves with $s = ${2 * k}t - t^2$. Find its **maximum displacement** when $v = 0$.`
            },
            hint: {
              bm: 'Cari masa $t$ apabila $v = \\frac{ds}{dt} = 0$, kemudian gantikan ke $s$.',
              en: 'Find time $t$ when $v = \\frac{ds}{dt} = 0$, then substitute into $s$.'
            },
            explain: {
              bm: `$v = ${2 * k} - 2t = 0 \\Rightarrow t = ${k}$ s. Maka $s_{\\max} = ${2 * k}(${k}) - ${k}^2 = ${sMax}$ m.`,
              en: `$v = ${2 * k} - 2t = 0 \\Rightarrow t = ${k}$ s. Thus $s_{\\max} = ${2 * k}(${k}) - ${k}^2 = ${sMax}$ m.`
            },
            visual: { kind: 'quad', opensDown: true, badge: 'BOSS: s_max' }
          };
        }
        if (tmpl === 1) {
          // Total distance with reversal at t = tStop < T
          const tStop = rng.int(2, 4);
          const T = tStop + rng.int(1, 3);
          const sPeak = tStop * tStop;
          const sEnd = 2 * tStop * T - T * T;
          const totalDist = sPeak + Math.abs(sEnd - sPeak);
          return {
            chapId: 'f5-c8',
            errorCode: 'K',
            inputType: 'number',
            answer: totalDist,
            tol: 0.05,
            unit: 'm',
            prompt: {
              bm: `BOS: Kapsul bergerak dengan $s = ${2 * tStop}t - t^2$. Kira **jumlah jarak** (m) yang dilalui dalam $0 \\le t \\le ${T}$ s.`,
              en: `BOSS: The pod moves with $s = ${2 * tStop}t - t^2$. Compute the **total distance** (m) travelled over $0 \\le t \\le ${T}$ s.`
            },
            hint: {
              bm: `Kapsul berpatah balik pada $t = ${tStop}$ s! Tambah $|s(${tStop}) - s(0)| + |s(${T}) - s(${tStop})|$.`,
              en: `The pod reverses at $t = ${tStop}$ s! Add $|s(${tStop}) - s(0)| + |s(${T}) - s(${tStop})|$.`
            },
            explain: {
              bm: `$s(0)=0, s(${tStop})=${sPeak}, s(${T})=${sEnd}$. Jumlah jarak $= ${sPeak} + |${sEnd} - ${sPeak}| = ${totalDist}$ m.`,
              en: `$s(0)=0, s(${tStop})=${sPeak}, s(${T})=${sEnd}$. Total distance $= ${sPeak} + |${sEnd} - ${sPeak}| = ${totalDist}$ m.`
            },
            visual: { kind: 'quad', opensDown: true, badge: 'BOSS: Total Dist' }
          };
        }
        // Velocity at a = 0: v = 3t^2 - 6kt + c -> a = 6t - 6k = 0 -> t = k
        const k = rng.int(1, 3);
        const c = rng.int(4, 15) + 3 * k * k;
        const ans = c - 3 * k * k;
        return {
          chapId: 'f5-c8',
          errorCode: 'K',
          inputType: 'number',
          answer: ans,
          tol: 0.05,
          unit: 'm/s',
          prompt: {
            bm: `BOS: Halaju kapsul ialah $v = 3t^2 - ${6 * k}t + ${c}$. Cari halaju (m/s) apabila **pecutan sifar** ($a = 0$).`,
            en: `BOSS: Pod velocity is $v = 3t^2 - ${6 * k}t + ${c}$. Find the velocity (m/s) when **acceleration is zero** ($a = 0$).`
          },
          hint: {
            bm: 'Bezakan $v$ untuk mencari $a = 6t - ' + (6 * k) + ' = 0$, kemudian ganti $t$ semula ke $v$.',
            en: 'Differentiate $v$ to solve $a = 6t - ' + (6 * k) + ' = 0$, then substitute $t$ back into $v$.'
          },
          explain: {
            bm: `$a = 6t - ${6 * k} = 0 \\Rightarrow t = ${k}$ s. Maka $v(${k}) = 3(${k}^2) - ${6 * k}(${k}) + ${c} = ${ans}$ m/s.`,
            en: `$a = 6t - ${6 * k} = 0 \\Rightarrow t = ${k}$ s. Thus $v(${k}) = 3(${k}^2) - ${6 * k}(${k}) + ${c} = ${ans}$ m/s.`
          },
          visual: { badge: 'BOSS: v at a=0' }
        };
      }
    }
  ];

  G.register({
    id: 'calculus-coaster',
    form: 5,
    chapIds: ['f5-c2', 'f5-c3', 'f5-c8'],
    icon: '🎢',
    svgIcon: '<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M5 35C12 10 21 10 24 23s12 12 19-12" stroke="#38bdf8" stroke-width="3.2" stroke-linecap="round"/><path d="M12 19h22" stroke="#fbbf24" stroke-width="2" stroke-dasharray="4 3"/><rect x="17" y="13" width="12" height="7" rx="3" fill="#f43f5e" stroke="#fff" stroke-width="1.4"/></svg>',
    color: '#dc2626',
    accent: '#f43f5e',
    theme: 'coaster',
    zones: [
      { bm: 'Tangen & Petua', en: 'Tangents & Rules' },
      { bm: 'Puncak & Kadar', en: 'Peaks & Rates' },
      { bm: 'Kamiran & Kinematik', en: 'Integrals & Motion' },
      { bm: 'Teras Hyperloop', en: 'Hyperloop Core' }
    ],
    bossName: { bm: 'Teras Hyperloop', en: 'Hyperloop Core' },
    bossTaunt: { bm: 'Kawal kecerunan dan pecutan atau tergelincir!', en: 'Master slope and thrust or fly off the rail!' },
    layoutTargets: coasterLayoutTargets,
    launchOrigin: coasterLaunchOrigin,
    pointerToSlider: coasterPointerToSlider,
    title: { bm: 'Roller Coaster Kalkulus', en: 'Calculus Coaster & Kinematics' },
    subtitle: { bm: 'Pembezaan, kamiran, luas, isi padu & kinematik.', en: 'Differentiation, integration, area, volume & kinematics.' },
    levels: calcLevels,
    drawScene: drawCoaster
  });

  // =========================================================================
  // GAME 7: prob-strategist (Form 5, f5-c4, f5-c5, f5-c7) — Holographic War Room
  // =========================================================================
  function probLayoutTargets(w, h) {
    const compact = w < 480;
    const raw = compact
      ? [
          { x: w * 0.66, y: h * 0.34 },
          { x: w * 0.87, y: h * 0.39 },
          { x: w * 0.66, y: h * 0.70 },
          { x: w * 0.87, y: h * 0.75 }
        ]
      : [
          { x: w * 0.69, y: h * 0.34 },
          { x: w * 0.87, y: h * 0.38 },
          { x: w * 0.69, y: h * 0.71 },
          { x: w * 0.87, y: h * 0.75 }
        ];
    return clampTargets(raw, w, h, 'pod');
  }

  function probLaunchOrigin(w, h, s) {
    return { x: isChoiceRound(s) ? w * 0.31 : w * 0.5, y: h * 0.56 };
  }

  function probPointerToSlider(px, py, w, h, slider) {
    const lo = slider ? slider.min : -2.5;
    const hi = slider ? slider.max : 2.5;
    const step = (slider && slider.step) || 0.5;
    const cx = w * 0.5;
    const scX = Math.max(24, w * 0.13);
    const zRaw = (px - cx) / scX;
    const clamped = Math.max(lo, Math.min(hi, zRaw));
    return cleanZero(Math.round(clamped / step) * step, 3);
  }

  function drawProbBoard(ctx, w, h, s, lang, isDark) {
    const v = s.visual || {};
    const t = getTime(s);
    const ap = s.actionPhase || 0;
    const fever = Boolean(s.fever);
    const choiceMode = isChoiceRound(s);
    const bossMode = isBossRound(s);
    const accent = fever ? '#f59e0b' : (bossMode ? '#38bdf8' : '#34d399');
    safeWorldBg(ctx, w, h, t, 'warroom', {
      accent,
      fever,
      hyper: Boolean(s.hyper),
      frozen: Boolean(s.frozen),
      bossPhase: bossMode ? readBossState(s).phase : 0
    });

    if (choiceMode) {
      drawLinkBeams(ctx, w * 0.31, h * 0.56, probLayoutTargets(w, h, s), accent, 0.14);
    }

    const panelW = choiceMode ? w * 0.55 : w - 48;
    const panelX = choiceMode ? 18 : 24;

    if (v.kind === 'normal') {
      const baseY = h - 42;
      const cx = panelX + panelW * 0.5;
      const scX = Math.min(panelW * 0.145, w * 0.13);
      const scY = Math.min(h * 0.56, 200);
      const isSliderZ = Boolean(s.round && s.round.inputType === 'slider');
      const zCut = isSliderZ && s.sliderValue !== undefined ? s.sliderValue : (v.z !== undefined ? v.z : 1);
      const zTarget = v.z !== undefined ? v.z : 1;
      const locked = isSliderZ && Math.abs(zCut - zTarget) <= 0.25;

      ctx.save();
      const ng = ctx.createLinearGradient(0, baseY - scY, 0, baseY);
      ng.addColorStop(0, locked ? 'rgba(251,191,36,0.48)' : 'rgba(56,189,248,0.45)');
      ng.addColorStop(1, 'rgba(56,189,248,0.06)');
      ctx.fillStyle = ng;
      ctx.beginPath();
      const shadeRight = Boolean(v.shadeRight);
      const zLo = shadeRight ? Math.max(-3.1, zCut) : -3.1;
      const zHi = shadeRight ? 3.1 : Math.min(3.1, zCut);
      ctx.moveTo(cx + zLo * scX, baseY);
      for (let i = 0; i <= 50; i++) {
        const z = zLo + (i / 50) * Math.max(0.01, zHi - zLo);
        ctx.lineTo(cx + z * scX, baseY - Math.exp(-0.5 * z * z) * scY);
      }
      ctx.lineTo(cx + zHi * scX, baseY);
      ctx.closePath();
      ctx.fill();

      draw.neonLine(ctx, (c) => {
        for (let i = 0; i <= 80; i++) {
          const z = -3.1 + (i / 80) * 6.2;
          const px = cx + z * scX;
          const py = baseY - Math.exp(-0.5 * z * z) * scY;
          if (i === 0) c.moveTo(px, py);
          else c.lineTo(px, py);
        }
      }, locked ? '#fbbf24' : '#38bdf8', 2.8, 0.3);

      // Draggable Z-Laser Blade
      const zPx = cx + Math.max(-3, Math.min(3, zCut)) * scX;
      const zTop = Math.max(58, baseY - Math.exp(-0.5 * zCut * zCut) * scY - 18);
      draw.neonLine(ctx, (c) => {
        c.moveTo(zPx, baseY);
        c.lineTo(zPx, zTop);
      }, locked ? '#34d399' : '#fbbf24', 2.4, 0.28);
      draw.glowOrb(ctx, zPx, zTop, 6.5, locked ? '#34d399' : '#fbbf24', '');

      draw.neonLine(ctx, (c) => { c.moveTo(panelX + 6, baseY); c.lineTo(panelX + panelW - 6, baseY); }, '#64748b', 1.5, 0.14);
      ctx.fillStyle = locked ? '#6ee7b7' : '#fde68a';
      ctx.font = '800 12px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`z = ${cleanZero(zCut, 2)}${locked ? ' ★' : ''}`, zPx, baseY + 17);
      ctx.restore();
      draw.hudTag(ctx, stripTex(v.badge || 'NORMAL N(μ,σ²)'), 14, 14, accent);
      return;
    }

    if (v.kind === 'lp') {
      const ox = panelX + 36;
      const oy = h - 42;
      const poly = Array.isArray(v.poly) && v.poly.length >= 3
        ? v.poly
        : [[0, 0], [5, 0], [4, 2], [0, 4]];
      const maxX = Math.max(5, ...poly.map((p) => p[0]));
      const maxY = Math.max(5, ...poly.map((p) => p[1]));
      const sc = Math.max(14, Math.min((panelW - 76) / (maxX + 0.8), (h - 110) / (maxY + 0.8)));

      draw.grid(ctx, panelX + panelW + 6, h, ox, oy, sc, 'rgba(148,163,184,0.09)');
      draw.axes(ctx, panelX + panelW + 6, h, ox, oy, 'rgba(203,213,225,0.52)');

      ctx.save();
      ctx.fillStyle = 'rgba(52,211,153,0.20)';
      ctx.beginPath();
      poly.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(ox + x * sc, oy - y * sc) : ctx.lineTo(ox + x * sc, oy - y * sc)));
      ctx.closePath();
      ctx.fill();
      draw.neonLine(ctx, (c) => {
        poly.forEach(([x, y], i) => (i === 0 ? c.moveTo(ox + x * sc, oy - y * sc) : c.lineTo(ox + x * sc, oy - y * sc)));
        c.closePath();
      }, '#34d399', 2.4, 0.26);

      // Sweeping iso-profit / iso-cost laser line
      const off = 1.4 + ((t * 0.65) % (Math.max(maxX, maxY) * 0.95));
      if (typeof ctx.setLineDash === 'function') ctx.setLineDash([6, 4]);
      draw.neonLine(ctx, (c) => {
        c.moveTo(ox, oy - off * sc);
        c.lineTo(ox + off * 1.2 * sc, oy);
      }, '#fbbf24', 1.8, 0.20);
      if (typeof ctx.setLineDash === 'function') ctx.setLineDash([]);

      // Glowing vertices with coordinate labels
      poly.forEach(([x, y], idx) => {
        const isOpt = v.optIdx !== undefined ? idx === v.optIdx : (x > 0 && y > 0);
        const rad = isOpt ? 7 + Math.sin(t * 5) * 1.5 : 5;
        draw.glowOrb(ctx, ox + x * sc, oy - y * sc, rad, isOpt ? '#fbbf24' : '#38bdf8', '');
        if (x > 0 || y > 0) {
          ctx.fillStyle = isOpt ? '#fde68a' : '#cbd5e1';
          ctx.font = '800 10px "Plus Jakarta Sans", system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.fillText(`(${x},${y})`, ox + x * sc + 9, oy - y * sc - 7);
        }
      });
      ctx.restore();

      if (bossMode) {
        const bs = readBossState(s);
        const bx = choiceMode ? w * 0.43 : w * 0.78;
        const by = choiceMode ? h * 0.27 : h * 0.34;
        const br = Math.min(30, Math.min(w, h) * 0.088);
        safeTelegraph(ctx, bx - br * 1.4, by - br * 1.4, br * 2.8, br * 2.8, bs.chargeFrac, '#ff4a2e');
        safeBossEntity(ctx, bx, by, br, {
          hpFrac: bs.hpFrac,
          phase: bs.phase,
          hitFlash: bs.hitFlash,
          chargeFrac: bs.chargeFrac,
          t,
          accent: '#34d399',
          style: 'warroom'
        });
      }

      draw.hudTag(ctx, stripTex(v.badge || 'LP FEASIBLE ZONE'), 14, 14, accent);
      return;
    }

    // Animated Binomial Galton Pegboard + Probability Histogram + Slot Cards
    const midX = panelX + panelW * 0.5;
    const pegTop = 64;
    const rows = 4;
    const pegGap = Math.min(32, panelW * 0.11);
    ctx.save();
    for (let row = 0; row < rows; row++) {
      const y = pegTop + row * 19;
      for (let col = 0; col <= row; col++) {
        const x = midX + (col - row / 2) * pegGap;
        ctx.fillStyle = 'rgba(148,163,184,0.55)';
        ctx.beginPath();
        ctx.arc(x, y, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Falling glowing probability balls
    const nBalls = 5;
    for (let bi = 0; bi < nBalls; bi++) {
      const ph = ((t * 0.85 + bi / nBalls) % 1);
      const zig = Math.sin(ph * Math.PI * rows + bi * 1.7) * (pegGap * 0.48 * ph);
      const bx = midX + zig + (bi - 2) * 8 * ph;
      const by = pegTop - 8 + ph * (rows * 19 + 34);
      draw.glowOrb(ctx, bx, by, 4, bi % 2 === 0 ? '#fbbf24' : '#34d399', '');
    }

    // Histogram bars along bottom
    const nBars = 5;
    const histH = [0.22, 0.58, 0.92, 0.58, 0.22];
    const barW = Math.min(38, (panelW - 40) / nBars - 8);
    const histBase = h - 32;
    const histStart = midX - (nBars * barW + (nBars - 1) * 8) / 2;
    for (let i = 0; i < nBars; i++) {
      const bh = 16 + histH[i] * Math.min(54, h * 0.17) * (0.85 + 0.15 * Math.sin(t * 2.5 + i * 0.8));
      const x = histStart + i * (barW + 8);
      const active = v.highlightBar !== undefined ? i === v.highlightBar : i === 2;
      ctx.fillStyle = active ? 'rgba(251,191,36,0.42)' : 'rgba(52,211,153,0.28)';
      ctx.strokeStyle = active ? '#fbbf24' : '#34d399';
      ctx.lineWidth = 1.4;
      draw.roundRect(ctx, x, histBase - bh, barW, bh, 5);
      ctx.fill();
      ctx.stroke();
    }

    // Floating combinatorics slot cards across center
    const labels = Array.isArray(v.labels) ? v.labels : [];
    const nSlots = Math.min(4, v.slots || labels.length || 3);
    if (nSlots > 0) {
      const cw = Math.min(56, (panelW - 36) / nSlots - 10);
      const startX = midX - (cw * nSlots + 10 * (nSlots - 1)) / 2;
      const cy = Math.min(histBase - 96, pegTop + rows * 19 + 26);
      for (let i = 0; i < nSlots; i++) {
        const x = startX + i * (cw + 10);
        const bob = Math.sin(t * 2.7 + i * 0.75) * 4;
        const col = i % 2 === 0 ? '#2563eb' : '#0f766e';
        draw.roundRect(ctx, x, cy - 22 + bob, cw, 44, 10);
        const cg = ctx.createLinearGradient(x, cy - 22 + bob, x, cy + 22 + bob);
        cg.addColorStop(0, col);
        cg.addColorStop(1, '#0f172a');
        ctx.fillStyle = cg;
        ctx.fill();
        ctx.strokeStyle = fever ? '#fbbf24' : '#93c5fd';
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = '800 15px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(stripTex(labels[i] || String(nSlots - i)), x + cw / 2, cy + bob);
      }
    }
    ctx.restore();
    draw.hudTag(ctx, stripTex(v.badge || 'GALTON WAR ROOM'), 14, 14, accent);
  }

  const probLevels = [
    {
      num: 1,
      title: { bm: 'Pendaraban & Faktorial', en: 'Multiplication & Factorials' },
      generate(mode, rng) {
        if (mode === 'easy') {
          const askZero = rng.next() > 0.7;
          if (askZero) {
            const ch = buildTrapChoices('$1$', ['$0$', '$2$', '$-1$'], rng, 'en');
            return {
              chapId: 'f5-c4',
              errorCode: 'P',
              inputType: 'choice',
              options: ch.options,
              answer: ch.answer,
              prompt: { bm: 'Apakah nilai tepat bagi $0!$ (sifar faktorial)?', en: 'What is the exact value of $0!$ (zero factorial)?' },
              hint: { bm: 'Mengikut takrifan, ada 1 cara menyusun sifar objek.', en: 'By definition, there is 1 way to arrange zero objects.' },
              explain: { bm: '$0! = 1$ supaya rumus $^nP_r$ dan $^nC_r$ sentiasa sah.', en: '$0! = 1$ keeps the $^nP_r$ and $^nC_r$ formulas consistent.' },
              visual: { slots: 2, labels: ['0!', '=1'], badge: '0! = 1' }
            };
          }
          const a = rng.int(2, 6), b = rng.int(3, 7);
          const ans = a * b;
          const ch = smartNumChoices(ans, a, rng);
          return {
            chapId: 'f5-c4',
            errorCode: 'P',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Terdapat $${a}$ pilihan baju dan $${b}$ pilihan seluar. Berapa bilangan gandingan?`,
              en: `There are $${a}$ shirts and $${b}$ trousers. How many outfits can be formed?`
            },
            hint: { bm: 'Darab bilangan pilihan: $m \\times n$.', en: 'Multiply the choices: $m \\times n$.' },
            explain: { bm: `$${a} \\times ${b} = ${ans}$ gandingan.`, en: `$${a} \\times ${b} = ${ans}$ outfits.` },
            visual: { slots: 2, labels: [String(a), String(b)], badge: 'm × n' }
          };
        }
        if (mode === 'medium') {
          const d = rng.pick([3, 4, 5]);
          const k = 3;
          const ans = Math.pow(d, k);
          const ch = buildTrapChoices(
            `$${ans}$`,
            [`$${d * (d - 1) * (d - 2)}$`, `$${d * k}$`, `$${ans + d}$`],
            rng, 'en'
          );
          return {
            chapId: 'f5-c4',
            errorCode: 'K',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Berapa banyak kod PIN 3-digit boleh dibentuk daripada $${d}$ digit berbeza jika **ulangan dibenarkan**?`,
              en: `How many 3-digit PIN codes can be formed from $${d}$ distinct digits if **repetition is allowed**?`
            },
            hint: { bm: `Setiap tempat ada $${d}$ pilihan: $${d} \\times ${d} \\times ${d}$.`, en: `Each slot has $${d}$ choices: $${d} \\times ${d} \\times ${d}$.` },
            explain: { bm: `Dengan ulangan: $${d}^3 = ${ans}$.`, en: `With repetition: $${d}^3 = ${ans}$.` },
            visual: { slots: 3, labels: [String(d), String(d), String(d)], badge: 'PIN Repeat' }
          };
        }
        // Hard: 3-digit code WITHOUT repetition
        const d = rng.pick([5, 6, 7, 8]);
        const ans = d * (d - 1) * (d - 2);
        return {
          chapId: 'f5-c4',
          errorCode: 'K',
          inputType: 'number',
          answer: ans,
          tol: 0.05,
          prompt: {
            bm: `Berapa banyak kod PIN 3-digit boleh dibentuk daripada $${d}$ digit berbeza **tanpa ulangan**?`,
            en: `How many 3-digit PIN codes can be formed from $${d}$ distinct digits **without repetition**?`
          },
          hint: { bm: `Kurangkan pilihan setiap langkah: $${d} \\times ${d - 1} \\times ${d - 2}$.`, en: `Reduce choices each slot: $${d} \\times ${d - 1} \\times ${d - 2}$.` },
          explain: { bm: `$${d} \\times ${d - 1} \\times ${d - 2} = ${ans}$ kod.`, en: `$${d} \\times ${d - 1} \\times ${d - 2} = ${ans}$ codes.` },
          visual: { slots: 3, labels: [String(d), String(d - 1), String(d - 2)], badge: 'No Repeat' }
        };
      }
    },
    {
      num: 2,
      title: { bm: 'Pilihatur nPr', en: 'Permutations nPr' },
      generate(mode, rng) {
        if (mode === 'easy') {
          const n = rng.int(4, 7), r = rng.int(2, 3);
          const ans = nPr(n, r);
          const ch = buildTrapChoices(`$${ans}$`, [`$${nCr(n, r)}$`, `$${ans + n}$`, `$${Math.max(2, ans - r * 2)}$`], rng, 'en');
          return {
            chapId: 'f5-c4',
            errorCode: 'K',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Kira bilangan cara menyusun $${r}$ objek daripada $${n}$ objek berbeza ($^{${n}}P_{${r}}$).`,
              en: `Count the ways to arrange $${r}$ objects from $${n}$ distinct objects ($^{${n}}P_{${r}}$).`
            },
            hint: { bm: 'Susunan penting → guna $^nP_r = \\frac{n!}{(n-r)!}$.', en: 'Order matters → use $^nP_r = \\frac{n!}{(n-r)!}$.' },
            explain: { bm: `$^{${n}}P_{${r}} = \\frac{${n}!}{${n - r}!} = ${ans}$.`, en: `$^{${n}}P_{${r}} = \\frac{${n}!}{${n - r}!} = ${ans}$.` },
            visual: { slots: r, labels: Array.from({ length: r }, (_, i) => String(n - i)), badge: 'nPr' }
          };
        }
        if (mode === 'medium') {
          const setItem = rng.pick([
            { digits: [1, 2, 3, 4, 5], even: 2, odd: 3 },
            { digits: [2, 3, 4, 5, 6], even: 3, odd: 2 },
            { digits: [1, 2, 3, 4, 5, 6], even: 3, odd: 3 }
          ]);
          const askEven = rng.next() > 0.5;
          const n = setItem.digits.length;
          const lastChoices = askEven ? setItem.even : setItem.odd;
          const ans = lastChoices * (n - 1) * (n - 2);
          const ch = buildTrapChoices(
            `$${ans}$`,
            [`$${n * (n - 1) * (n - 2)}$`, `$${lastChoices * n * (n - 1)}$`, `$${ans + (n - 1)}$`],
            rng, 'en'
          );
          return {
            chapId: 'f5-c4',
            errorCode: 'K',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Daripada digit $\\{${setItem.digits.join(', ')}\\}$ tanpa ulangan, berapa banyak nombor 3-digit **${askEven ? 'genap' : 'ganjil'}** boleh dibentuk?`,
              en: `From the digits $\\{${setItem.digits.join(', ')}\\}$ without repetition, how many 3-digit **${askEven ? 'even' : 'odd'}** numbers can be formed?`
            },
            hint: {
              bm: `Isi digit terakhir dahulu ($${lastChoices}$ pilihan), kemudian pilih baki 2 digit daripada $${n - 1}$ digit.`,
              en: `Fill the last digit first ($${lastChoices}$ choices), then pick 2 remaining digits from $${n - 1}$.`
            },
            explain: {
              bm: `$${n - 1} \\times ${n - 2} \\times ${lastChoices} = ${ans}$ nombor.`,
              en: `$${n - 1} \\times ${n - 2} \\times ${lastChoices} = ${ans}$ numbers.`
            },
            visual: { slots: 3, labels: [String(n - 1), String(n - 2), String(lastChoices)], badge: askEven ? 'Even 3-Digit' : 'Odd 3-Digit' }
          };
        }
        // Hard: 3-digit numbers > threshold from distinct non-zero digits
        const digits = rng.pick([[2, 3, 4, 5, 6], [3, 4, 5, 6, 7], [1, 3, 5, 6, 7, 8]]);
        const thresh = rng.pick([400, 500]);
        const minFirst = thresh / 100;
        const firstChoices = digits.filter((d) => d >= minFirst).length;
        const n = digits.length;
        const ans = firstChoices * (n - 1) * (n - 2);
        return {
          chapId: 'f5-c4',
          errorCode: 'K',
          inputType: 'number',
          answer: ans,
          tol: 0.05,
          prompt: {
            bm: `Daripada digit $\\{${digits.join(', ')}\\}$ tanpa ulangan, berapa banyak nombor 3-digit yang **lebih besar daripada $${thresh}$** boleh dibentuk?`,
            en: `From $\\{${digits.join(', ')}\\}$ without repetition, how many 3-digit numbers **greater than $${thresh}$** can be formed?`
          },
          hint: {
            bm: `Digit ratusan mesti $\\ge ${minFirst}$ ($${firstChoices}$ pilihan).`,
            en: `The hundreds digit must be $\\ge ${minFirst}$ ($${firstChoices}$ choices).`
          },
          explain: {
            bm: `$${firstChoices} \\times ${n - 1} \\times ${n - 2} = ${ans}$ nombor.`,
            en: `$${firstChoices} \\times ${n - 1} \\times ${n - 2} = ${ans}$ numbers.`
          },
          visual: { slots: 3, labels: [String(firstChoices), String(n - 1), String(n - 2)], badge: `> ${thresh}` }
        };
      }
    },
    {
      num: 3,
      title: { bm: 'Gabungan nCr', en: 'Combinations nCr' },
      generate(mode, rng) {
        if (mode === 'easy') {
          const n = rng.int(5, 8), r = rng.int(2, 3);
          const ans = nCr(n, r);
          const ch = buildTrapChoices(`$${ans}$`, [`$${nPr(n, r)}$`, `$${ans + r}$`, `$${Math.max(2, ans - 2)}$`], rng, 'en');
          return {
            chapId: 'f5-c4',
            errorCode: 'P',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Berapa cara memilih $${r}$ ahli jawatankuasa daripada $${n}$ pelajar ($^{${n}}C_{${r}}$)?`,
              en: `How many ways to choose a committee of $${r}$ from $${n}$ students ($^{${n}}C_{${r}}$)?`
            },
            hint: { bm: 'Susunan tidak penting → guna $^nC_r$.', en: 'Order does not matter → use $^nC_r$.' },
            explain: { bm: `$^{${n}}C_{${r}} = ${ans}$.`, en: `$^{${n}}C_{${r}} = ${ans}$.` },
            visual: { slots: r, labels: Array.from({ length: r }, () => 'C'), badge: 'nCr' }
          };
        }
        if (mode === 'medium') {
          const b = rng.int(4, 6), g = rng.int(3, 5);
          const rB = rng.pick([2, 3]), rG = rng.pick([1, 2]);
          const ans = nCr(b, rB) * nCr(g, rG);
          const ch = buildTrapChoices(
            `$${ans}$`,
            [`$${nCr(b, rB) + nCr(g, rG)}$`, `$${nPr(b, rB) * nCr(g, rG)}$`, `$${ans + b}$`],
            rng, 'en'
          );
          return {
            chapId: 'f5-c4',
            errorCode: 'P',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Pilih $${rB}$ lelaki daripada $${b}$ lelaki dan $${rG}$ perempuan daripada $${g}$ perempuan.`,
              en: `Select $${rB}$ boys from $${b}$ boys and $${rG}$ girls from $${g}$ girls.`
            },
            hint: {
              bm: `Darabkan kedua-dua pilihan: $^{${b}}C_{${rB}} \\times {}^{${g}}C_{${rG}}$.`,
              en: `Multiply both selections: $^{${b}}C_{${rB}} \\times {}^{${g}}C_{${rG}}$.`
            },
            explain: {
              bm: `$^{${b}}C_{${rB}} \\times {}^{${g}}C_{${rG}} = ${nCr(b, rB)} \\times ${nCr(g, rG)} = ${ans}$.`,
              en: `$^{${b}}C_{${rB}} \\times {}^{${g}}C_{${rG}} = ${nCr(b, rB)} \\times ${nCr(g, rG)} = ${ans}$.`
            },
            visual: { slots: 2, labels: [`${b}C${rB}`, `${g}C${rG}`], badge: 'Mixed Team' }
          };
        }
        // Hard: at least 1 girl via complement total - allBoys
        const b = rng.int(4, 6), g = rng.int(3, 4);
        const k = 3;
        const total = nCr(b + g, k);
        const allBoys = nCr(b, k);
        const ans = total - allBoys;
        return {
          chapId: 'f5-c4',
          errorCode: 'P',
          inputType: 'number',
          answer: ans,
          tol: 0.05,
          prompt: {
            bm: `Daripada $${b}$ lelaki dan $${g}$ perempuan, pilih $${k}$ ahli dengan **sekurang-kurangnya 1 perempuan**.`,
            en: `From $${b}$ boys and $${g}$ girls, choose a team of $${k}$ with **at least 1 girl**.`
          },
          hint: {
            bm: `Guna pelengkap: $^{${b + g}}C_{${k}} - {}^{${b}}C_{${k}}$ (semua cara tolak semua lelaki).`,
            en: `Use complement: $^{${b + g}}C_{${k}} - {}^{${b}}C_{${k}}$ (total minus all-boys).`
          },
          explain: {
            bm: `$^{${b + g}}C_{${k}} - {}^{${b}}C_{${k}} = ${total} - ${allBoys} = ${ans}$.`,
            en: `$^{${b + g}}C_{${k}} - {}^{${b}}C_{${k}} = ${total} - ${allBoys} = ${ans}$.`
          },
          visual: { slots: 3, labels: ['≥1G', 'Tot', '-AllB'], badge: 'Complement' }
        };
      }
    },
    {
      num: 4,
      title: { bm: 'Susunan Bersyarat', en: 'Restricted Arrangements' },
      generate(mode, rng) {
        if (mode === 'easy') {
          const n = rng.pick([4, 5, 6]);
          const ans = fact(n - 1) * 2;
          const ch = buildTrapChoices(`$${ans}$`, [`$${fact(n - 1)}$`, `$${fact(n)}$`, `$${fact(n - 2) * 2}$`], rng, 'en');
          return {
            chapId: 'f5-c4',
            errorCode: 'K',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Susun $${n}$ orang sebaris dengan **2 orang tertentu mesti bersebelahan**. Berapa bilangan cara?`,
              en: `Arrange $${n}$ people in a row where **2 specific people must sit together**. How many ways?`
            },
            hint: { bm: 'Ikat 2 orang sebagai 1 blok: $(n-1)! \\times 2!$.', en: 'Tie those 2 as 1 block: $(n-1)! \\times 2!$.' },
            explain: { bm: `$(${n}-1)! \\times 2! = ${fact(n - 1)} \\times 2 = ${ans}$.`, en: `$(${n}-1)! \\times 2! = ${fact(n - 1)} \\times 2 = ${ans}$.` },
            visual: { slots: Math.min(4, n - 1), labels: ['AB', 'C', 'D', 'E'].slice(0, Math.min(4, n - 1)), badge: 'Block Method' }
          };
        }
        if (mode === 'medium') {
          const notTogether = rng.next() > 0.5;
          const n = rng.pick([4, 5]);
          if (notTogether) {
            const ans = fact(n) - fact(n - 1) * 2;
            const ch = buildTrapChoices(
              `$${ans}$`,
              [`$${fact(n - 1) * 2}$`, `$${fact(n)}$`, `$${fact(n - 1)}$`],
              rng, 'en'
            );
            return {
              chapId: 'f5-c4',
              errorCode: 'K',
              inputType: 'choice',
              options: ch.options,
              answer: ch.answer,
              prompt: {
                bm: `Susun $${n}$ orang sebaris di mana **2 orang tertentu TIDAK boleh bersebelahan**. Berapa bilangan cara?`,
                en: `Arrange $${n}$ people in a row where **2 specific people must NOT sit together**. How many ways?`
              },
              hint: { bm: 'Guna pelengkap: $n! - (n-1)!\\times 2!$.', en: 'Use complement: $n! - (n-1)!\\times 2!$.' },
              explain: { bm: `$${n}! - ${n - 1}!\\times 2! = ${fact(n)} - ${fact(n - 1) * 2} = ${ans}$.`, en: `$${n}! - ${n - 1}!\\times 2! = ${fact(n)} - ${fact(n - 1) * 2} = ${ans}$.` },
              visual: { slots: 3, labels: ['n!', '-', 'AB'], badge: 'Not Together' }
            };
          }
          const ans = fact(n - 2) * fact(3);
          const ch = buildTrapChoices(
            `$${ans}$`,
            [`$${fact(n - 2) * 2}$`, `$${fact(n - 2)}$`, `$${fact(n)}$`],
            rng, 'en'
          );
          return {
            chapId: 'f5-c4',
            errorCode: 'K',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Susun $${n}$ orang sebaris dengan **3 orang tertentu mesti bersama** sebagai satu kumpulan.`,
              en: `Arrange $${n}$ people in a row with **3 specific people sitting together** as a block.`
            },
            hint: { bm: 'Ikat 3 orang sebagai 1 blok: $(n-2)! \\times 3!$.', en: 'Bind 3 people as 1 block: $(n-2)! \\times 3!$.' },
            explain: { bm: `$${n - 2}! \\times 3! = ${fact(n - 2)} \\times 6 = ${ans}$.`, en: `$${n - 2}! \\times 3! = ${fact(n - 2)} \\times 6 = ${ans}$.` },
            visual: { slots: Math.max(2, n - 2), labels: ['ABC', 'D', 'E'].slice(0, Math.max(2, n - 2)), badge: '3-Block' }
          };
        }
        // Hard: separated gap method for m boys and k girls (no 2 girls adjacent)
        const m = rng.pick([3, 4]);
        const k = rng.pick([2, 3]);
        const gaps = m + 1;
        const ans = fact(m) * nPr(gaps, k);
        return {
          chapId: 'f5-c4',
          errorCode: 'K',
          inputType: 'number',
          answer: ans,
          tol: 0.05,
          prompt: {
            bm: `Susun $${m}$ lelaki dan $${k}$ perempuan sebaris supaya **tiada 2 perempuan bersebelahan** (kaedah sela).`,
            en: `Arrange $${m}$ boys and $${k}$ girls in a row so that **no 2 girls are adjacent** (gap method).`
          },
          hint: {
            bm: `Susun $${m}$ lelaki ($${m}!$), kemudian isi $${k}$ perempuan dalam $${gaps}$ sela ($^{${gaps}}P_{${k}}$).`,
            en: `Arrange $${m}$ boys ($${m}!$), then place $${k}$ girls into $${gaps}$ gaps ($^{${gaps}}P_{${k}}$).`
          },
          explain: {
            bm: `$${m}! \\times {}^{${gaps}}P_{${k}} = ${fact(m)} \\times ${nPr(gaps, k)} = ${ans}$.`,
            en: `$${m}! \\times {}^{${gaps}}P_{${k}} = ${fact(m)} \\times ${nPr(gaps, k)} = ${ans}$.`
          },
          visual: { slots: 4, labels: ['_', 'B', '_', 'B'], badge: 'Gap Method' }
        };
      }
    },
    {
      num: 5,
      title: { bm: 'Taburan Binomial P(X = r)', en: 'Binomial P(X = r)' },
      generate(mode, rng) {
        if (mode === 'easy') {
          const n = rng.pick([3, 4]);
          const r = rng.int(1, n - 1);
          const ans = cleanZero(nCr(n, r) * Math.pow(0.5, n), 4);
          const ch = buildTrapChoices(
            `$${ans}$`,
            [`$${cleanZero(Math.pow(0.5, n), 4)}$`, `$${cleanZero(ans + 0.125, 4)}$`, `$${cleanZero(Math.max(0.0625, ans - 0.125), 4)}$`],
            rng, 'en'
          );
          return {
            chapId: 'f5-c5',
            errorCode: 'K',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Diberi $X \\sim B(${n}, 0.5)$. Kira $P(X = ${r})$.`,
              en: `Given $X \\sim B(${n}, 0.5)$. Calculate $P(X = ${r})$.`
            },
            hint: { bm: 'Guna $P(X=r) = {}^nC_r\\, p^r q^{n-r}$.', en: 'Use $P(X=r) = {}^nC_r\\, p^r q^{n-r}$.' },
            explain: {
              bm: `$P(X=${r}) = {}^{${n}}C_{${r}}(0.5)^{${n}} = ${nCr(n, r)}(${cleanZero(Math.pow(0.5, n), 4)}) = ${ans}$.`,
              en: `$P(X=${r}) = {}^{${n}}C_{${r}}(0.5)^{${n}} = ${nCr(n, r)}(${cleanZero(Math.pow(0.5, n), 4)}) = ${ans}$.`
            },
            visual: { slots: 3, labels: [`n=${n}`, 'p=0.5', `r=${r}`], highlightBar: r, badge: `B(${n}, 0.5)` }
          };
        }
        if (mode === 'medium') {
          const n = rng.pick([3, 4]);
          const p = rng.pick([0.2, 0.4, 0.6]);
          const q = cleanZero(1 - p, 2);
          const r = rng.int(1, n - 1);
          const raw = nCr(n, r) * Math.pow(p, r) * Math.pow(q, n - r);
          const ans = cleanZero(raw, 4);
          const forgotC = cleanZero(Math.pow(p, r) * Math.pow(q, n - r), 4);
          const ch = buildTrapChoices(
            `$${ans}$`,
            [`$${forgotC}$`, `$${cleanZero(Math.min(0.99, ans + 0.08), 4)}$`, `$${cleanZero(Math.max(0.01, ans - 0.06), 4)}$`],
            rng, 'en'
          );
          return {
            chapId: 'f5-c5',
            errorCode: 'K',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Diberi $X \\sim B(${n}, ${p})$. Hitung $P(X = ${r})$ tepat (4 t.p.).`,
              en: `Given $X \\sim B(${n}, ${p})$. Calculate $P(X = ${r})$ exactly (4 d.p.).`
            },
            hint: { bm: `Jangan lupa pekali $^{${n}}C_{${r}} = ${nCr(n, r)}$ dan $q = ${q}$.`, en: `Include $^{${n}}C_{${r}} = ${nCr(n, r)}$ and $q = ${q}$.` },
            explain: {
              bm: `$P(X=${r}) = ${nCr(n, r)}(${p})^{${r}}(${q})^{${n - r}} = ${ans}$.`,
              en: `$P(X=${r}) = ${nCr(n, r)}(${p})^{${r}}(${q})^{${n - r}} = ${ans}$.`
            },
            visual: { slots: 3, labels: [`n=${n}`, `p=${p}`, `q=${q}`], highlightBar: r, badge: `B(${n}, ${p})` }
          };
        }
        // Hard: P(X >= 1) = 1 - q^n
        const n = rng.pick([3, 4]);
        const p = rng.pick([0.2, 0.4, 0.5]);
        const q = cleanZero(1 - p, 2);
        const ans = cleanZero(1 - Math.pow(q, n), 4);
        return {
          chapId: 'f5-c5',
          errorCode: 'K',
          inputType: 'number',
          answer: ans,
          tol: 0.005,
          prompt: {
            bm: `Diberi $X \\sim B(${n}, ${p})$. Kira $P(X \\ge 1)$ (4 t.p.).`,
            en: `Given $X \\sim B(${n}, ${p})$. Compute $P(X \\ge 1)$ (4 d.p.).`
          },
          hint: { bm: `Guna pelengkap: $P(X \\ge 1) = 1 - P(X = 0) = 1 - (${q})^{${n}}$.`, en: `Use complement: $P(X \\ge 1) = 1 - P(X = 0) = 1 - (${q})^{${n}}$.` },
          explain: {
            bm: `$P(X \\ge 1) = 1 - (${q})^{${n}} = 1 - ${cleanZero(Math.pow(q, n), 4)} = ${ans}$.`,
            en: `$P(X \\ge 1) = 1 - (${q})^{${n}} = 1 - ${cleanZero(Math.pow(q, n), 4)} = ${ans}$.`
          },
          visual: { slots: 3, labels: ['≥1', '1-qⁿ', `q=${q}`], highlightBar: 3, badge: 'P(X ≥ 1)' }
        };
      }
    },
    {
      num: 6,
      title: { bm: 'Min & SP Binomial', en: 'Binomial Mean & SD' },
      generate(mode, rng) {
        if (mode === 'easy') {
          const n = rng.pick([20, 30, 40, 50, 60]);
          const p = rng.pick([0.2, 0.3, 0.4, 0.5]);
          const ans = cleanZero(n * p, 2);
          const ch = smartNumChoices(ans, 2, rng);
          return {
            chapId: 'f5-c5',
            errorCode: 'K',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Bagi $X \\sim B(${n}, ${p})$, kira **min** $\\mu$.`,
              en: `For $X \\sim B(${n}, ${p})$, compute the **mean** $\\mu$.`
            },
            hint: { bm: '$\\mu = np$.', en: '$\\mu = np$.' },
            explain: { bm: `$\\mu = ${n} \\times ${p} = ${ans}$.`, en: `$\\mu = ${n} \\times ${p} = ${ans}$.` },
            visual: { slots: 2, labels: [`n=${n}`, `p=${p}`], badge: 'μ = np' }
          };
        }
        if (mode === 'medium') {
          const [n, p, sd] = rng.pick([
            [16, 0.5, 2], [25, 0.2, 2], [25, 0.8, 2], [36, 0.5, 3], [64, 0.5, 4], [100, 0.2, 4], [100, 0.5, 5]
          ]);
          const q = cleanZero(1 - p, 2);
          const vr = cleanZero(n * p * q, 2);
          const ch = buildTrapChoices(`$${sd}$`, [`$${vr}$`, `$${cleanZero(n * p, 2)}$`, `$${sd + 1}$`], rng, 'en');
          return {
            chapId: 'f5-c5',
            errorCode: 'K',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Bagi $X \\sim B(${n}, ${p})$, kira **sisihan piawai** $\\sigma$.`,
              en: `For $X \\sim B(${n}, ${p})$, compute the **standard deviation** $\\sigma$.`
            },
            hint: { bm: '$\\sigma = \\sqrt{npq}$ dengan $q = 1 - p$ (jangan lupa punca kuasa!).', en: '$\\sigma = \\sqrt{npq}$ with $q = 1 - p$ (do not skip the square root!).' },
            explain: { bm: `$\\sigma = \\sqrt{${n}(${p})(${q})} = \\sqrt{${vr}} = ${sd}$.`, en: `$\\sigma = \\sqrt{${n}(${p})(${q})} = \\sqrt{${vr}} = ${sd}$.` },
            visual: { slots: 3, labels: [`n=${n}`, `p=${p}`, `q=${q}`], badge: 'σ = √npq' }
          };
        }
        // Hard: reverse-find n or p from mean μ and variance σ²
        const [n, p] = rng.pick([[20, 0.2], [25, 0.4], [40, 0.25], [50, 0.2], [50, 0.4], [40, 0.5], [60, 0.5], [30, 0.2], [20, 0.6]]);
        const q = cleanZero(1 - p, 2);
        const mu = cleanZero(n * p, 2);
        const vr = cleanZero(n * p * q, 2);
        const askP = rng.next() > 0.5;
        return {
          chapId: 'f5-c5',
          errorCode: 'K',
          inputType: 'number',
          answer: askP ? p : n,
          tol: askP ? 0.02 : 0.2,
          prompt: {
            bm: `Taburan binomial mempunyai min $\\mu = ${mu}$ dan varians $\\sigma^2 = ${vr}$. Cari nilai **${askP ? '$p$' : '$n$'}**.`,
            en: `A binomial distribution has mean $\\mu = ${mu}$ and variance $\\sigma^2 = ${vr}$. Find the value of **${askP ? '$p$' : '$n$'}**.`
          },
          hint: {
            bm: 'Guna $q = \\frac{\\sigma^2}{\\mu}$, kemudian $p = 1 - q$ dan $n = \\frac{\\mu}{p}$.',
            en: 'Use $q = \\frac{\\sigma^2}{\\mu}$, then $p = 1 - q$ and $n = \\frac{\\mu}{p}$.'
          },
          explain: {
            bm: `$q = \\frac{${vr}}{${mu}} = ${q} \\Rightarrow p = ${p} \\Rightarrow n = \\frac{${mu}}{${p}} = ${n}$.`,
            en: `$q = \\frac{${vr}}{${mu}} = ${q} \\Rightarrow p = ${p} \\Rightarrow n = \\frac{${mu}}{${p}} = ${n}$.`
          },
          visual: { slots: 2, labels: [`μ=${mu}`, `σ²=${vr}`], badge: askP ? 'Find p' : 'Find n' }
        };
      }
    },
    {
      num: 7,
      title: { bm: 'Skor-Z Normal (Slider)', en: 'Normal Z-Score (Slider)' },
      generate(mode, rng) {
        const mu = mode === 'hard' ? rng.pick([48, 54, 65, 72]) : rng.pick([40, 50, 60, 70, 80]);
        const sd = mode === 'hard' ? rng.pick([4, 6, 8]) : rng.pick([4, 5, 10]);
        const z = mode === 'easy'
          ? rng.pick([0.5, 1, 1.5, 2])
          : rng.pick([-2, -1.5, -1, -0.5, 0.5, 1, 1.5, 2]);
        const x = cleanZero(mu + z * sd, 2);
        return {
          chapId: 'f5-c5',
          errorCode: 'K',
          inputType: 'slider',
          slider: { min: -2.5, max: 2.5, step: 0.5, default: 0, unit: '' },
          answer: z,
          tol: 0.25,
          prompt: {
            bm: `Diberi $X \\sim N(${mu}, ${sd}^2)$. Seret bilah laser-Z ke **skor-$z$** bagi $X = ${x}$.`,
            en: `Given $X \\sim N(${mu}, ${sd}^2)$. Drag the Z-laser blade to the **$z$-score** for $X = ${x}$.`
          },
          hint: { bm: 'Guna $z = \\frac{X - \\mu}{\\sigma}$ (perhatikan tanda positif/negatif).', en: 'Use $z = \\frac{X - \\mu}{\\sigma}$ (watch the positive/negative sign).' },
          explain: { bm: `$z = \\frac{${x} - ${mu}}{${sd}} = ${z}$.`, en: `$z = \\frac{${x} - ${mu}}{${sd}} = ${z}$.` },
          visual: { kind: 'normal', z, badge: `z = (X-${mu})/${sd}` }
        };
      }
    },
    {
      num: 8,
      title: { bm: 'Varians, Simetri & Songsang Z', en: 'Variance, Symmetry & Inverse Z' },
      generate(mode, rng) {
        if (mode === 'easy') {
          const mu = rng.pick([40, 50, 60, 75]);
          const sd = rng.pick([3, 4, 5, 6, 7]);
          const vr = sd * sd;
          const ch = buildTrapChoices(`$${sd}$`, [`$${vr}$`, `$${mu}$`, `$${sd * 2}$`], rng, 'en');
          return {
            chapId: 'f5-c5',
            errorCode: 'P',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Jika $X \\sim N(${mu}, ${vr})$, berapakah **sisihan piawai** $\\sigma$?`,
              en: `If $X \\sim N(${mu}, ${vr})$, what is the **standard deviation** $\\sigma$?`
            },
            hint: { bm: 'Nombor kedua ialah **varians** $\\sigma^2$, bukan $\\sigma$!', en: 'The second number is **variance** $\\sigma^2$, NOT $\\sigma$!' },
            explain: { bm: `$\\sigma^2 = ${vr} \\Rightarrow \\sigma = \\sqrt{${vr}} = ${sd}$.`, en: `$\\sigma^2 = ${vr} \\Rightarrow \\sigma = \\sqrt{${vr}} = ${sd}$.` },
            visual: { kind: 'normal', z: 1, badge: `σ² = ${vr}` }
          };
        }
        if (mode === 'medium') {
          const pair = rng.pick([
            { a: 0.5, k: 0.1915 }, { a: 1.0, k: 0.3413 }, { a: 1.5, k: 0.4332 }, { a: 2.0, k: 0.4772 }
          ]);
          const ans = cleanZero(0.5 - pair.k, 4);
          const ch = buildTrapChoices(
            `$${ans}$`,
            [`$${pair.k}$`, `$${cleanZero(0.5 + pair.k, 4)}$`, `$${cleanZero(1 - pair.k, 4)}$`],
            rng, 'en'
          );
          return {
            chapId: 'f5-c5',
            errorCode: 'P',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Diberi $P(0 < Z < ${pair.a}) = ${pair.k}$. Guna simetri graf normal untuk mencari $P(Z > ${pair.a})$.`,
              en: `Given $P(0 < Z < ${pair.a}) = ${pair.k}$. Use normal symmetry to find $P(Z > ${pair.a})$.`
            },
            hint: { bm: 'Separuh kanan graf bernilai $0.5$, maka $P(Z > a) = 0.5 - P(0 < Z < a)$.', en: 'The right half has area $0.5$, so $P(Z > a) = 0.5 - P(0 < Z < a)$.' },
            explain: { bm: `$P(Z > ${pair.a}) = 0.5 - ${pair.k} = ${ans}$.`, en: `$P(Z > ${pair.a}) = 0.5 - ${pair.k} = ${ans}$.` },
            visual: { kind: 'normal', z: pair.a, shadeRight: true, badge: `P(Z > ${pair.a})` }
          };
        }
        // Hard: inverse Z -> find X = mu + z * sd given variance sd^2!
        const mu = rng.pick([40, 50, 60, 80]);
        const sd = rng.pick([4, 6, 8]);
        const vr = sd * sd;
        const z = rng.pick([-2, -1.5, -1, 1, 1.5, 2]);
        const x = cleanZero(mu + z * sd, 1);
        return {
          chapId: 'f5-c5',
          errorCode: 'K',
          inputType: 'number',
          answer: x,
          tol: 0.1,
          prompt: {
            bm: `Diberi $X \\sim N(${mu}, ${vr})$. Cari nilai $X$ apabila skor piawai ialah $z = ${z}$.`,
            en: `Given $X \\sim N(${mu}, ${vr})$. Find the value of $X$ when the standardized score is $z = ${z}$.`
          },
          hint: { bm: `Ambil $\\sigma = \\sqrt{${vr}} = ${sd}$ dahulu, kemudian $X = \\mu + z\\sigma$.`, en: `Take $\\sigma = \\sqrt{${vr}} = ${sd}$ first, then compute $X = \\mu + z\\sigma$.` },
          explain: { bm: `$\\sigma = ${sd} \\Rightarrow X = ${mu} + (${z})(${sd}) = ${x}$.`, en: `$\\sigma = ${sd} \\Rightarrow X = ${mu} + (${z})(${sd}) = ${x}$.` },
          visual: { kind: 'normal', z, badge: 'Inverse Z' }
        };
      }
    },
    {
      num: 9,
      title: { bm: 'Terjemah Ketaksamaan LP', en: 'LP Inequality Translation' },
      generate(mode, rng) {
        if (mode === 'easy') {
          const m = rng.int(12, 40);
          const atMost = rng.next() > 0.45;
          const correct = atMost ? `$x + y \\le ${m}$` : `$x + y \\ge ${m}$`;
          const ch = buildTrapChoices(
            correct,
            [atMost ? `$x + y < ${m}$` : `$x + y > ${m}$`, atMost ? `$x + y \\ge ${m}$` : `$x + y \\le ${m}$`, `$x - y \\le ${m}$`],
            rng, 'en'
          );
          return {
            chapId: 'f5-c7',
            errorCode: 'P',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Jumlah item $x$ dan $y$ ialah **${atMost ? 'selebih-lebihnya' : 'sekurang-kurangnya'}** $${m}$. Pilih ketaksamaan betul.`,
              en: `The total of items $x$ and $y$ is **${atMost ? 'at most' : 'at least'}** $${m}$. Choose the correct inequality.`
            },
            hint: { bm: atMost ? '"Selebih-lebihnya" bermaksud $\\le$.' : '"Sekurang-kurangnya" bermaksud $\\ge$.', en: atMost ? '"At most" means $\\le$.' : '"At least" means $\\ge$.' },
            explain: { bm: `Terjemahan tepat ialah ${correct}.`, en: `The exact translation is ${correct}.` },
            visual: { kind: 'lp', badge: atMost ? `x+y ≤ ${m}` : `x+y ≥ ${m}` }
          };
        }
        if (mode === 'medium') {
          const tmpl = rng.pick(['twice', 'diff', 'budget']);
          if (tmpl === 'twice') {
            const ch = buildTrapChoices('$y \\le 2x$', ['$y \\ge 2x$', '$x \\le 2y$', '$y < 2x$'], rng, 'en');
            return {
              chapId: 'f5-c7',
              errorCode: 'P',
              inputType: 'choice',
              options: ch.options,
              answer: ch.answer,
              prompt: {
                bm: 'Bilangan $y$ **tidak melebihi dua kali** bilangan $x$. Pilih ketaksamaan betul.',
                en: 'The number of $y$ is **not more than twice** the number of $x$. Choose the correct inequality.'
              },
              hint: { bm: '"Tidak melebihi" bermaksud $\\le$.', en: '"Not more than" means $\\le$.' },
              explain: { bm: 'Maka $y \\le 2x$.', en: 'Therefore $y \\le 2x$.' },
              visual: { kind: 'lp', badge: 'y ≤ 2x' }
            };
          }
          if (tmpl === 'diff') {
            const k = rng.int(5, 15);
            const ch = buildTrapChoices(`$y - x \\ge ${k}$`, [`$x - y \\ge ${k}$`, `$y - x \\le ${k}$`, `$y + x \\ge ${k}$`], rng, 'en');
            return {
              chapId: 'f5-c7',
              errorCode: 'P',
              inputType: 'choice',
              options: ch.options,
              answer: ch.answer,
              prompt: {
                bm: `Bilangan $y$ melebihi bilangan $x$ **sekurang-kurangnya** $${k}$. Pilih ketaksamaan betul.`,
                en: `The number of $y$ exceeds $x$ by **at least** $${k}$. Choose the correct inequality.`
              },
              hint: { bm: 'Beza $y - x$ mestilah $\\ge ' + k + '$.', en: 'The excess $y - x$ must be $\\ge ' + k + '$.' },
              explain: { bm: `Maka $y - x \\ge ${k}$.`, en: `Therefore $y - x \\ge ${k}$.` },
              visual: { kind: 'lp', badge: `y-x ≥ ${k}` }
            };
          }
          const a = rng.pick([10, 20]), b = rng.pick([15, 25, 30]), M = rng.pick([200, 300, 400]);
          const ch = buildTrapChoices(`$${a}x + ${b}y \\le ${M}$`, [`$${a}x + ${b}y \\ge ${M}$`, `$${b}x + ${a}y \\le ${M}$`, `$x + y \\le ${M}$`], rng, 'en');
          return {
            chapId: 'f5-c7',
            errorCode: 'P',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Harga seunit $x$ ialah RM${a} dan $y$ ialah RM${b}, dengan bajet **maksimum** RM${M}. Pilih ketaksamaan betul.`,
              en: `Unit costs are RM${a} for $x$ and RM${b} for $y$, with a **maximum** budget of RM${M}. Choose the correct inequality.`
            },
            hint: { bm: 'Jumlah kos mestilah $\\le$ bajet.', en: 'Total cost must be $\\le$ the budget.' },
            explain: { bm: `$${a}x + ${b}y \\le ${M}$.`, en: `$${a}x + ${b}y \\le ${M}$.` },
            visual: { kind: 'lp', badge: `Cost ≤ ${M}` }
          };
        }
        // Hard: ratio x:y at least p:q
        const [p, q] = rng.pick([[2, 1], [3, 1], [3, 2], [4, 3]]);
        const correct = q === 1 ? `$x \\ge ${p}y$` : `$${q}x \\ge ${p}y$`;
        const traps = q === 1
          ? [`$y \\ge ${p}x$`, `$x \\le ${p}y$`, `$x + y \\ge ${p}$`]
          : [`$${p}x \\ge ${q}y$`, `$${q}x \\le ${p}y$`, `$${p}y \\ge ${q}x$`];
        const ch = buildTrapChoices(correct, traps, rng, 'en');
        return {
          chapId: 'f5-c7',
          errorCode: 'P',
          inputType: 'choice',
          options: ch.options,
          answer: ch.answer,
          prompt: {
            bm: `Nisbah $x$ kepada $y$ mestilah **sekurang-kurangnya** $${p}:${q}$. Pilih ketaksamaan linear yang setara.`,
            en: `The ratio of $x$ to $y$ must be **at least** $${p}:${q}$. Choose the equivalent linear inequality.`
          },
          hint: { bm: `Tulis $\\frac{x}{y} \\ge \\frac{${p}}{${q}}$, kemudian darab silang (dengan $y > 0$).`, en: `Write $\\frac{x}{y} \\ge \\frac{${p}}{${q}}$, then cross-multiply (with $y > 0$).` },
          explain: { bm: `$\\frac{x}{y} \\ge \\frac{${p}}{${q}} \\Rightarrow ${correct.replace(/\$/g, '')}$.`, en: `$\\frac{x}{y} \\ge \\frac{${p}}{${q}} \\Rightarrow ${correct.replace(/\$/g, '')}$.` },
          visual: { kind: 'lp', badge: `Ratio ${p}:${q}` }
        };
      }
    },
    {
      num: 10,
      title: { bm: 'Bucu Optimum LP', en: 'Optimal LP Vertex' },
      generate(mode, rng) {
        const poly = rng.pick([
          [[0, 0], [5, 0], [4, 2], [0, 4]],
          [[0, 0], [6, 0], [3, 4], [0, 5]],
          [[0, 0], [5, 0], [3, 3], [0, 4]],
          [[1, 1], [5, 1], [4, 4], [1, 3]]
        ]);
        const a = rng.int(2, 7);
        let b = rng.int(2, 7);
        if (b === a) b++;
        const isMin = mode === 'hard' && rng.next() > 0.35;
        const vals = poly.map(([x, y]) => a * x + b * y);
        const target = isMin ? Math.min(...vals) : Math.max(...vals);
        const optIdx = vals.indexOf(target);
        const [ox, oy] = poly[optIdx];

        if (mode === 'easy') {
          const ch = smartNumChoices(target, 4, rng);
          return {
            chapId: 'f5-c7',
            errorCode: 'K',
            inputType: 'choice',
            options: ch.options,
            answer: ch.answer,
            prompt: {
              bm: `Fungsi objektif $P = ${a}x + ${b}y$ mencapai maksimum pada bucu $(${ox}, ${oy})$. Hitung $P_{\\max}$.`,
              en: `Objective function $P = ${a}x + ${b}y$ peaks at vertex $(${ox}, ${oy})$. Compute $P_{\\max}$.`
            },
            hint: { bm: `Gantikan $x = ${ox}$ dan $y = ${oy}$ ke dalam $P$.`, en: `Substitute $x = ${ox}$ and $y = ${oy}$ into $P$.` },
            explain: { bm: `$P_{\\max} = ${a}(${ox}) + ${b}(${oy}) = ${target}$.`, en: `$P_{\\max} = ${a}(${ox}) + ${b}(${oy}) = ${target}$.` },
            visual: { kind: 'lp', poly, optIdx, badge: `Peak (${ox},${oy})` }
          };
        }
        const checkVerts = poly.slice(mode === 'medium' ? 1 : 0);
        const vertListStr = checkVerts.map(([x, y]) => `$(${x},${y})$`).join(', ');
        const ch = smartNumChoices(target, 4, rng);
        return {
          chapId: 'f5-c7',
          errorCode: 'K',
          inputType: mode === 'hard' ? 'number' : 'choice',
          options: mode === 'hard' ? undefined : ch.options,
          answer: mode === 'hard' ? target : ch.answer,
          tol: 0.05,
          prompt: {
            bm: `Antara bucu ${vertListStr}, cari nilai **${isMin ? 'minimum' : 'maksimum'}** bagi $P = ${a}x + ${b}y$.`,
            en: `Among vertices ${vertListStr}, find the **${isMin ? 'minimum' : 'maximum'}** value of $P = ${a}x + ${b}y$.`
          },
          hint: { bm: 'Gantikan setiap bucu ke dalam $P$ dan bandingkan hasilnya.', en: 'Substitute every vertex into $P$ and compare results.' },
          explain: {
            bm: `${checkVerts.map(([x, y]) => `$(${x},${y})\\to${a * x + b * y}$`).join(', ')}. Maka nilai ${isMin ? 'minimum' : 'maksimum'} ialah $${target}$.`,
            en: `${checkVerts.map(([x, y]) => `$(${x},${y})\\to${a * x + b * y}$`).join(', ')}. So the ${isMin ? 'minimum' : 'maximum'} is $${target}$.`
          },
          visual: { kind: 'lp', poly, optIdx, badge: isMin ? 'Min Cost Vertex' : 'Max Profit Vertex' }
        };
      }
    },
    {
      num: 11,
      title: { bm: 'BOS: Strategi Akhir SPM', en: 'BOSS: SPM Strategy Finale' },
      generate(mode, rng) {
        // Zero hardcoding: dynamically construct feasible polygon + objective coefficients
        const xRight = rng.int(4, 7);
        const yTop = rng.int(4, 7);
        const xMid = rng.int(2, xRight - 1);
        const yMid = rng.int(2, yTop - 1);
        const isMin = mode === 'hard' && rng.next() > 0.5;
        const poly = isMin
          ? [[rng.int(1, 2), rng.int(2, 4)], [xMid, 1], [xRight, 2], [xRight - 1, yTop]]
          : [[0, 0], [xRight, 0], [xMid, yMid], [0, yTop]];
        // Ensure polygon vertices are clean & distinct
        const a = rng.int(3, 11);
        let b = rng.int(3, 11);
        if (b === a) b = a + 2;
        const evals = poly.map(([x, y], i) => ({ x, y, val: a * x + b * y, i }));
        const opt = evals.reduce((best, cur) => (isMin ? (cur.val < best.val ? cur : best) : (cur.val > best.val ? cur : best)), evals[0]);
        const comparePool = isMin ? evals : evals.slice(1);
        const vertText = comparePool.map((v) => `$(${v.x},${v.y})$`).join(', ');
        const ch = smartNumChoices(opt.val, 6, rng);
        return {
          chapId: 'f5-c7',
          errorCode: 'K',
          inputType: mode === 'easy' ? 'choice' : 'number',
          options: mode === 'easy' ? ch.options : undefined,
          answer: mode === 'easy' ? ch.answer : opt.val,
          tol: 0.05,
          prompt: {
            bm: `BOS: Antara bucu ${vertText}, cari nilai **${isMin ? 'minimum** bagi kos' : 'maksimum** bagi keuntungan'} $P = ${a}x + ${b}y$.`,
            en: `BOSS: Among vertices ${vertText}, find the **${isMin ? 'minimum** cost' : 'maximum** profit'} for $P = ${a}x + ${b}y$.`
          },
          hint: {
            bm: 'Uji semua bucu tersebut dalam $P = ' + a + 'x + ' + b + 'y$ dan bandingkan.',
            en: 'Test every listed vertex in $P = ' + a + 'x + ' + b + 'y$ and compare.'
          },
          explain: {
            bm: `${comparePool.map((v) => `$(${v.x},${v.y})\\to${v.val}$`).join(', ')}. Jadi nilai ${isMin ? 'minimum' : 'maksimum'} ialah $${opt.val}$ pada $(${opt.x},${opt.y})$.`,
            en: `${comparePool.map((v) => `$(${v.x},${v.y})\\to${v.val}$`).join(', ')}. Thus the ${isMin ? 'minimum' : 'maximum'} is $${opt.val}$ at $(${opt.x},${opt.y})$.`
          },
          visual: { kind: 'lp', poly, optIdx: opt.i, badge: 'BOSS: SPM FINALE' }
        };
      }
    }
  ];

  G.register({
    id: 'prob-strategist',
    form: 5,
    chapIds: ['f5-c4', 'f5-c5', 'f5-c7'],
    icon: '📊',
    svgIcon: '<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="7" y="28" width="7" height="13" rx="2" fill="#34d399" opacity="0.75"/><rect x="17" y="19" width="7" height="22" rx="2" fill="#38bdf8" opacity="0.85"/><rect x="27" y="25" width="7" height="16" rx="2" fill="#34d399" opacity="0.75"/><path d="M5 35C12 35 16 9 24 9s12 26 19 26" stroke="#fbbf24" stroke-width="2.6" stroke-linecap="round"/></svg>',
    color: '#059669',
    accent: '#34d399',
    theme: 'warroom',
    zones: [
      { bm: 'Pilihatur & Gabungan', en: 'Counting & Selection' },
      { bm: 'Binomial & Normal', en: 'Binomial & Normal' },
      { bm: 'Pengaturcaraan Linear', en: 'Linear Programming' },
      { bm: 'Teras Strategi SPM', en: 'Grand Strategist Core' }
    ],
    bossName: { bm: 'Teras Strategis Agung', en: 'Grand Strategist Core' },
    bossTaunt: { bm: 'Hanya bucu optimum menyelamatkan skor!', en: 'Only the optimal vertex secures victory!' },
    layoutTargets: probLayoutTargets,
    launchOrigin: probLaunchOrigin,
    pointerToSlider: probPointerToSlider,
    title: { bm: 'Strategis Kebarangkalian & LP', en: 'Probability & LP Strategist' },
    subtitle: { bm: 'Pilihatur, gabungan, binomial, normal & pengaturcaraan linear.', en: 'Permutations, combinations, binomial, normal & LP.' },
    levels: probLevels,
    drawScene: drawProbBoard
  });
})(window.AddMathApp);
