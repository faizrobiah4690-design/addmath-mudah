/**
 * AddMath Mudah — Games Pack A (Games 1–3, Form 4)
 * 1. func-factory     (f4-c1)
 * 2. parabola-archer  (f4-c2, f4-c3)
 * 3. log-alchemy      (f4-c4, f4-c5, f4-c10)
 */
window.AddMathApp = window.AddMathApp || {};

(function (App) {
  'use strict';

  const G = App.games;
  if (!G || typeof G.register !== 'function') return;
  const { makeChoices, numChoices, roundVal, pickLang, draw } = G._util;

  function fmtLinear(a, b, varName) {
    const v = varName || 'x';
    const aPart = a === 1 ? v : (a === -1 ? '-' + v : a + v);
    if (b === 0) return aPart;
    return b > 0 ? aPart + ' + ' + b : aPart + ' - ' + Math.abs(b);
  }

  function fmtQuad(a, b, c) {
    const parts = [];
    if (a !== 0) parts.push(a === 1 ? 'x^2' : (a === -1 ? '-x^2' : a + 'x^2'));
    if (b !== 0) {
      const absB = Math.abs(b);
      const term = absB === 1 ? 'x' : absB + 'x';
      parts.push(parts.length ? (b > 0 ? '+ ' + term : '- ' + term) : (b < 0 ? '-' + term : term));
    }
    if (c !== 0 || parts.length === 0) {
      parts.push(parts.length ? (c > 0 ? '+ ' + c : '- ' + Math.abs(c)) : String(c));
    }
    return parts.join(' ');
  }

  // =========================================================================
  // GAME 1: func-factory (Form 4, f4-c1) — Cyber Neon Conveyor Arena
  // =========================================================================
  function drawFuncFactory(ctx, w, h, s, lang, isDark) {
    const v = s.visual || {};
    const t = s.t || 0;
    const ap = s.actionPhase || 0;
    const fever = Boolean(s.fever);
    const accent = fever ? '#f59e0b' : '#38bdf8';
    draw.arcadeBg(ctx, w, h, t, accent, fever);

    if (v.kind === 'vgraph') {
      const ox = w * 0.5;
      const oy = h * 0.72;
      const sc = Math.min(w, h) / 11;
      draw.grid(ctx, w, h, ox, oy, sc, 'rgba(148,163,184,0.12)');
      draw.axes(ctx, w, h, ox, oy, 'rgba(203,213,225,0.6)');
      // Glowing energy mirror strip along x-axis
      draw.neonLine(ctx, (c) => { c.moveTo(16, oy); c.lineTo(w - 16, oy); }, '#2dd4bf', 1.8, 0.16);

      const a = v.a || 1;
      const b = v.b || 0;
      const vx = -b / a;
      draw.neonLine(ctx, (c) => {
        for (let px = 16; px <= w - 16; px += 4) {
          const x = (px - ox) / sc;
          const y = Math.abs(a * x + b);
          const py = oy - y * sc;
          if (px === 16) c.moveTo(px, py);
          else c.lineTo(px, py);
        }
      }, s.answered && s.correct === false ? '#f87171' : '#38bdf8', 3, 0.3);

      // Prism vertex beacon
      const vpx = ox + vx * sc;
      draw.glowOrb(ctx, vpx, oy, 9 + Math.sin(t * 5) * 1.6, '#34d399', '');

      if (s.round && s.round.inputType === 'slider') {
        const sy = s.sliderValue;
        const spy = oy - sy * sc;
        ctx.save();
        ctx.setLineDash([7, 5]);
        draw.neonLine(ctx, (c) => { c.moveTo(20, spy); c.lineTo(w - 20, spy); }, '#fbbf24', 2, 0.25);
        ctx.restore();
      }
      draw.hudTag(ctx, v.label || 'y = |ax + b|', 14, 14, accent);
      return;
    }

    if (v.kind === 'vlt') {
      const ox = w * 0.5;
      const oy = h * 0.52;
      const sc = Math.min(w, h) / 8;
      draw.grid(ctx, w, h, ox, oy, sc, 'rgba(148,163,184,0.12)');
      draw.axes(ctx, w, h, ox, oy, 'rgba(203,213,225,0.6)');
      draw.neonLine(ctx, (c) => {
        if (v.isFunc) {
          for (let px = 40; px <= w - 40; px += 4) {
            const x = (px - ox) / sc;
            const y = 0.25 * x * x - 1.2;
            const py = oy - y * sc;
            if (px === 40) c.moveTo(px, py);
            else c.lineTo(px, py);
          }
        } else {
          c.arc(ox, oy, sc * 2.1, 0, Math.PI * 2);
        }
      }, '#60a5fa', 3, 0.28);

      // Sweeping holographic scanner laser
      const lx = ox + Math.sin(t * 1.65) * sc * 1.65;
      const laserCol = v.isFunc ? '#34d399' : '#f87171';
      draw.neonLine(ctx, (c) => { c.moveTo(lx, 18); c.lineTo(lx, h - 18); }, laserCol, 2.2, 0.3);

      // Live intersection spark markers
      const relX = (lx - ox) / sc;
      if (v.isFunc) {
        const iy = oy - (0.25 * relX * relX - 1.2) * sc;
        draw.glowOrb(ctx, lx, iy, 6.5, '#34d399', '');
      } else {
        const r2 = 2.1 * 2.1 - relX * relX;
        if (r2 > 0) {
          const dy = Math.sqrt(r2) * sc;
          draw.glowOrb(ctx, lx, oy - dy, 6.5, '#f87171', '');
          draw.glowOrb(ctx, lx, oy + dy, 6.5, '#f87171', '');
        }
      }
      draw.hudTag(ctx, lang === 'en' ? '⚡ LASER LINE TEST' : '⚡ UJIAN GARIS LASER', 14, 14, laserCol);
      return;
    }

    if (v.kind === 'arrow') {
      const leftX = w * 0.26;
      const rightX = w * 0.74;
      const dom = v.dom || [1, 2, 3];
      const cod = v.cod || [2, 4, 6, 8];
      const links = v.links || [[0, 0], [1, 1], [2, 2]];
      ctx.save();
      // Glowing glass energy pods
      const drawPod = (cx, col, title) => {
        draw.roundRect(ctx, cx - 54, h * 0.2, 108, h * 0.64, 48);
        const pg = ctx.createLinearGradient(cx - 54, h * 0.2, cx + 54, h * 0.84);
        pg.addColorStop(0, 'rgba(15, 23, 42, 0.85)');
        pg.addColorStop(1, 'rgba(30, 41, 59, 0.65)');
        ctx.fillStyle = pg;
        ctx.fill();
        ctx.strokeStyle = col;
        ctx.lineWidth = 2.4;
        ctx.stroke();
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '800 12px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(title, cx, h * 0.14);
      };
      drawPod(leftX, '#38bdf8', 'Domain (X)');
      drawPod(rightX, '#2dd4bf', lang === 'en' ? 'Codomain (Y)' : 'Kodomain (Y)');

      // Pulsing energy beams connecting mapped nodes
      links.forEach((lk, li) => {
        const y1 = h * 0.34 + lk[0] * ((h * 0.38) / Math.max(1, dom.length - 1));
        const y2 = h * 0.3 + lk[1] * ((h * 0.45) / Math.max(1, cod.length - 1));
        const beamCol = li % 2 === 0 ? '#2dd4bf' : '#fbbf24';
        draw.energyBeam(ctx, leftX + 12, y1, rightX - 12, y2, beamCol, t + li * 0.35, 1);
      });

      dom.forEach((val, i) => {
        const y = h * 0.34 + i * ((h * 0.38) / Math.max(1, dom.length - 1));
        draw.glowOrb(ctx, leftX, y, 10, '#38bdf8', String(val));
      });
      cod.forEach((val, i) => {
        const y = h * 0.3 + i * ((h * 0.45) / Math.max(1, cod.length - 1));
        const used = links.some((lk) => lk[1] === i);
        draw.glowOrb(ctx, rightX, y, used ? 10 : 8, used ? '#34d399' : '#475569', String(val));
      });
      ctx.restore();
      draw.hudTag(ctx, lang === 'en' ? 'MAPPING CORE' : 'TERAS PEMETAAN', 14, 14, accent);
      return;
    }

    // Default: Luminous Cyber Conveyor Belt Function Machine
    const beltY = h * 0.64;
    ctx.save();
    // Glowing conveyor rail
    draw.roundRect(ctx, 26, beltY, w - 52, 20, 10);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.stroke();
    const beltSpd = fever ? 110 : 62;
    const stripeOff = (t * beltSpd) % 28;
    ctx.strokeStyle = accent + '88';
    ctx.lineWidth = 2.5;
    for (let sx = 38 + stripeOff; sx < w - 38; sx += 28) {
      ctx.beginPath();
      ctx.moveTo(sx, beltY + 4);
      ctx.lineTo(sx - 8, beltY + 16);
      ctx.stroke();
    }

    // Animated Input / Output Energy Orbs (boosted burst on actionPhase)
    const phase = s.answered ? (s.correct ? Math.min(1, 0.3 + ap * 0.7) : 0.4) : (t * (fever ? 0.85 : 0.58)) % 1;
    const inOrbX = 66 + phase * (w * 0.32 - 66);
    const outOrbX = w * 0.68 + phase * (w - 82 - w * 0.68);
    draw.glowOrb(ctx, inOrbX, beltY - 24, 20, '#f59e0b', v.inLabel || 'x');
    const outCol = s.answered && s.correct === false ? '#ef4444' : '#10b981';
    draw.glowOrb(ctx, outOrbX, beltY - 24, 20 + (s.answered && s.correct ? Math.sin(ap * Math.PI) * 7 : 0), outCol, v.outLabel || (s.round?.inputType === 'slider' ? String(roundVal(s.sliderValue, 1)) : '?'));

    // Central reactor chamber(s)
    const boxes = v.machines || [v.label || 'f(x)'];
    const gap = 22;
    const bw = boxes.length > 1 ? Math.min(138, (w * 0.48 - gap) / 2) : Math.min(194, w * 0.38);
    const totalW = bw * boxes.length + gap * (boxes.length - 1);
    const startX = (w - totalW) / 2;
    boxes.forEach((lbl, idx) => {
      const bx = startX + idx * (bw + gap);
      const by = h * 0.25;
      const bh = h * 0.38;
      const col = idx % 2 === 0 ? '#3b82f6' : '#14b8a6';
      draw.roundRect(ctx, bx, by, bw, bh, 16);
      const bg = ctx.createLinearGradient(bx, by, bx, by + bh);
      bg.addColorStop(0, col);
      bg.addColorStop(1, '#0f172a');
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.strokeStyle = fever ? '#fbbf24' : '#93c5fd';
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Rotating reactor gear
      const gx = bx + bw - 20;
      const gy = by + 20;
      ctx.save();
      ctx.translate(gx, gy);
      ctx.rotate(t * (fever ? 4.5 : 2.1) * (idx % 2 === 0 ? 1 : -1));
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.stroke();
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 7, Math.sin(a) * 7);
        ctx.lineTo(Math.cos(a) * 12, Math.sin(a) * 12);
        ctx.stroke();
      }
      ctx.restore();

      ctx.fillStyle = '#ffffff';
      ctx.font = '800 15px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(lbl, bx + bw / 2, by + bh / 2 + 6);
    });
    if (boxes.length === 2) {
      draw.energyBeam(ctx, startX + bw, h * 0.44, startX + bw + gap, h * 0.44, '#fbbf24', t, 1);
    }
    draw.hudTag(ctx, v.badge || (lang === 'en' ? '⚡ FUNCTION REACTOR' : '⚡ REAKTOR FUNGSI'), 14, 14, accent);
    ctx.restore();
  }

  const funcLevels = [
    {
      title: { bm: 'Domain & Imej', en: 'Domain & Image' },
      generate(mode, rng, lang) {
        const a = rng.int(1, mode === 'easy' ? 3 : 5);
        const dom = [a, a + 1, a + 2];
        const mult = mode === 'hard' ? 3 : 2;
        const shift = mode === 'easy' ? 1 : rng.int(-3, 4);
        const cod = [dom[0] * mult + shift, dom[1] * mult + shift, dom[2] * mult + shift, dom[2] * mult + shift + 2];
        const idx = rng.int(0, 2);
        const ans = cod[idx];
        const opts = numChoices(ans, 2, rng);
        return {
          chapId: 'f4-c1',
          errorCode: 'P',
          inputType: 'choice',
          options: opts.options,
          answer: opts.answer,
          prompt: {
            bm: `Merujuk rajah anak panah, apakah imej bagi objek $${dom[idx]}$ di bawah $f(x) = ${fmtLinear(mult, shift)}$?`,
            en: `From the arrow diagram, what is the image of object $${dom[idx]}$ under $f(x) = ${fmtLinear(mult, shift)}$?`
          },
          hint: {
            bm: `Gantikan $x = ${dom[idx]}$ ke dalam $f(x) = ${fmtLinear(mult, shift)}$.`,
            en: `Substitute $x = ${dom[idx]}$ into $f(x) = ${fmtLinear(mult, shift)}$.`
          },
          explain: {
            bm: `Imej ialah output bagi sesuatu objek. $f(${dom[idx]}) = ${mult}(${dom[idx]}) ${shift >= 0 ? '+ ' + shift : '- ' + Math.abs(shift)} = ${ans}$.`,
            en: `The image is the output of an object. $f(${dom[idx]}) = ${mult}(${dom[idx]}) ${shift >= 0 ? '+ ' + shift : '- ' + Math.abs(shift)} = ${ans}$.`
          },
          visual: { kind: 'arrow', dom, cod, links: [[0, 0], [1, 1], [2, 2]] }
        };
      }
    },
    {
      title: { bm: 'Ujian Garis Mencancang', en: 'Vertical Line Test' },
      generate(mode, rng, lang) {
        const isFunc = rng.next() > 0.45;
        const c = makeChoices(
          isFunc
            ? { bm: 'Ya, fungsi (1 titik persilangan)', en: 'Yes, a function (1 intersection)' }
            : { bm: 'Bukan fungsi (2 titik persilangan)', en: 'Not a function (2 intersections)' },
          [
            isFunc
              ? { bm: 'Bukan fungsi (2 titik persilangan)', en: 'Not a function (2 intersections)' }
              : { bm: 'Ya, fungsi (1 titik persilangan)', en: 'Yes, a function (1 intersection)' },
            { bm: 'Fungsi satu-ke-banyak', en: 'One-to-many function' },
            { bm: 'Tiada domain nyata', en: 'No real domain' }
          ],
          rng, lang
        );
        return {
          chapId: 'f4-c1',
          errorCode: 'P',
          inputType: 'choice',
          options: c.options,
          answer: c.answer,
          prompt: {
            bm: 'Perhatikan garis mencancang putus-putus pada graf. Adakah hubungan ini satu fungsi?',
            en: 'Watch the dashed vertical line sweeping the graph. Is this relation a function?'
          },
          hint: {
            bm: 'Satu fungsi hanya membenarkan satu nilai $y$ bagi setiap nilai $x$.',
            en: 'A function allows at most one $y$-value for each $x$-value.'
          },
          explain: {
            bm: isFunc
              ? 'Garis mencancang memotong lengkung pada **satu titik sahaja** — hubungan satu-ke-satu atau banyak-ke-satu ialah fungsi.'
              : 'Garis mencancang memotong bulatan pada **dua titik** — satu objek mempunyai dua imej, jadi bukan fungsi.',
            en: isFunc
              ? 'The vertical line cuts the curve at **only one point** — every $x$ maps to a unique $y$, so it is a function.'
              : 'The vertical line cuts the circle at **two points** — one object has two images, so it is not a function.'
          },
          visual: { kind: 'vlt', isFunc }
        };
      }
    },
    {
      title: { bm: 'Penilaian Fungsi Linear', en: 'Linear Function Eval' },
      generate(mode, rng) {
        const a = rng.int(mode === 'easy' ? 2 : -4, mode === 'easy' ? 5 : 5, true);
        const b = rng.int(-6, 7);
        const x = rng.int(mode === 'easy' ? 1 : -4, mode === 'easy' ? 6 : 6);
        const ans = a * x + b;
        const useNum = mode === 'hard';
        const opts = numChoices(ans, Math.max(1, Math.abs(a)), rng);
        return {
          chapId: 'f4-c1',
          errorCode: 'J',
          inputType: useNum ? 'number' : 'choice',
          options: useNum ? undefined : opts.options,
          answer: useNum ? ans : opts.answer,
          tol: 0.05,
          prompt: {
            bm: `Mesin $f(x) = ${fmtLinear(a, b)}$ menerima input $x = ${x}$. Berapakah output $f(${x})$?`,
            en: `Machine $f(x) = ${fmtLinear(a, b)}$ receives input $x = ${x}$. What is the output $f(${x})$?`
          },
          hint: {
            bm: `Darabkan $${a} \\times (${x})$ dahulu, kemudian tambah $${b}$.`,
            en: `Multiply $${a} \\times (${x})$ first, then add $${b}$.`
          },
          explain: {
            bm: `$f(${x}) = ${a}(${x}) ${b >= 0 ? '+ ' + b : '- ' + Math.abs(b)} = ${a * x} ${b >= 0 ? '+ ' + b : '- ' + Math.abs(b)} = ${ans}$.`,
            en: `$f(${x}) = ${a}(${x}) ${b >= 0 ? '+ ' + b : '- ' + Math.abs(b)} = ${a * x} ${b >= 0 ? '+ ' + b : '- ' + Math.abs(b)} = ${ans}$.`
          },
          visual: { label: 'f(x)=' + fmtLinear(a, b), inLabel: String(x), outLabel: '?' }
        };
      }
    },
    {
      title: { bm: 'Fungsi Modulus |ax+b|', en: 'Modulus |ax+b|' },
      generate(mode, rng) {
        const a = rng.int(mode === 'easy' ? 1 : 2, 4);
        const b = -rng.int(1, 7);
        const x = rng.int(-2, 2);
        const inner = a * x + b;
        const ans = Math.abs(inner);
        const opts = numChoices(ans, 2, rng);
        return {
          chapId: 'f4-c1',
          errorCode: 'J',
          inputType: mode === 'hard' ? 'number' : 'choice',
          options: mode === 'hard' ? undefined : opts.options,
          answer: mode === 'hard' ? ans : opts.answer,
          tol: 0.05,
          prompt: {
            bm: `Cari nilai $f(${x})$ jika $f(x) = |${fmtLinear(a, b)}|$.`,
            en: `Find the value of $f(${x})$ when $f(x) = |${fmtLinear(a, b)}|$.`
          },
          hint: {
            bm: 'Modulus sentiasa menghasilkan nilai bukan negatif ($\\ge 0$).',
            en: 'Absolute value always outputs a non-negative number ($\\ge 0$).'
          },
          explain: {
            bm: `$${a}(${x}) - ${Math.abs(b)} = ${inner}$. Maka $|${inner}| = ${ans}$.`,
            en: `$${a}(${x}) - ${Math.abs(b)} = ${inner}$. Therefore $|${inner}| = ${ans}$.`
          },
          visual: { kind: 'vgraph', a, b, label: 'f(x) = |' + fmtLinear(a, b) + '|' }
        };
      }
    },
    {
      title: { bm: 'Julat Graf-V', en: 'V-Graph Range' },
      generate(mode, rng) {
        const a = rng.int(1, 2);
        const b = rng.int(-3, 3);
        const maxVal = mode === 'easy' ? 4 : rng.int(3, 6);
        return {
          chapId: 'f4-c1',
          errorCode: 'K',
          inputType: 'slider',
          slider: { min: 0, max: 7, step: 0.5, default: 2, unit: '' },
          answer: 0,
          tol: 0.25,
          prompt: {
            bm: `Seret pelaras ke nilai **minimum** julat bagi graf $y = |${fmtLinear(a, b)}|$ pada domain $[-3, 3]$.`,
            en: `Drag the slider to the **minimum** range value of $y = |${fmtLinear(a, b)}|$ over $[-3, 3]$.`
          },
          hint: {
            bm: 'Bucu graf-V menyentuh paksi-$x$ apabila $ax + b = 0$.',
            en: 'The V-graph vertex touches the $x$-axis when $ax + b = 0$.'
          },
          explain: {
            bm: `Nilai modulus tidak pernah negatif, dan bucu berada di $x = ${roundVal(-b / a, 2)}$ di mana $y = 0$. Jadi julat bermula dari $0$ (hingga $${maxVal}$ bergantung domain).`,
            en: `Modulus values are never negative, and the vertex hits $x = ${roundVal(-b / a, 2)}$ giving $y = 0$. So the minimum range value is $0$.`
          },
          visual: { kind: 'vgraph', a, b, label: 'y = |' + fmtLinear(a, b) + '|' }
        };
      }
    },
    {
      title: { bm: 'Sekatan Domain D(x)≠0', en: 'Domain Restriction D(x)≠0' },
      generate(mode, rng) {
        const k = rng.int(1, mode === 'easy' ? 2 : 4);
        const m = rng.int(1, 6) * (rng.next() > 0.5 ? 1 : -1) * k;
        const badX = -m / k;
        const opts = numChoices(badX, 1, rng);
        return {
          chapId: 'f4-c1',
          errorCode: 'P',
          inputType: mode === 'hard' ? 'number' : 'choice',
          options: mode === 'hard' ? undefined : opts.options,
          answer: mode === 'hard' ? badX : opts.answer,
          tol: 0.05,
          prompt: {
            bm: `Diberi $f(x) = \\frac{${rng.int(2, 7)}}{${fmtLinear(k, m)}}$. Cari nilai $x$ yang **tidak tertakrif** (domain mesti $x \\ne$ ?).`,
            en: `Given $f(x) = \\frac{${rng.int(2, 7)}}{${fmtLinear(k, m)}}$. Find the value of $x$ where $f$ is **undefined** ($x \\ne$ ?).`
          },
          hint: {
            bm: `Tetapkan penyebut $= 0$: $${fmtLinear(k, m)} = 0$.`,
            en: `Set the denominator $= 0$: $${fmtLinear(k, m)} = 0$.`
          },
          explain: {
            bm: `Pembahagian dengan sifar tidak tertakrif. Dari $${fmtLinear(k, m)} = 0$, kita dapat $x = ${badX}$. Jadi $x \\ne ${badX}$.`,
            en: `Division by zero is undefined. Solving $${fmtLinear(k, m)} = 0$ gives $x = ${badX}$, so $x \\ne ${badX}$.`
          },
          visual: { label: 'D(x) ≠ 0', inLabel: 'x', outLabel: '∞?' }
        };
      }
    },
    {
      title: { bm: 'Fungsi Gubahan gf(x)', en: 'Composite gf(x)' },
      generate(mode, rng) {
        const a = rng.int(2, 4);
        const b = rng.int(-3, 4);
        const c = rng.int(1, 3);
        const d = rng.int(-2, 5);
        const x = rng.int(mode === 'easy' ? 1 : -2, mode === 'easy' ? 3 : 4);
        const fx = a * x + b;
        const ans = c * fx + d;
        const opts = numChoices(ans, 3, rng);
        return {
          chapId: 'f4-c1',
          errorCode: 'K',
          inputType: mode === 'hard' ? 'number' : 'choice',
          options: mode === 'hard' ? undefined : opts.options,
          answer: mode === 'hard' ? ans : opts.answer,
          tol: 0.05,
          prompt: {
            bm: `Diberi $f(x) = ${fmtLinear(a, b)}$ dan $g(x) = ${fmtLinear(c, d)}$. Cari nilai $gf(${x})$.`,
            en: `Given $f(x) = ${fmtLinear(a, b)}$ and $g(x) = ${fmtLinear(c, d)}$. Find $gf(${x})$.`
          },
          hint: {
            bm: `Mula dari **kanan**: kira $f(${x})$ dahulu, kemudian masukkan ke dalam $g$.`,
            en: `Start from the **right**: evaluate $f(${x})$ first, then feed it into $g$.`
          },
          explain: {
            bm: `$f(${x}) = ${fx}$. Kemudian $gf(${x}) = g(${fx}) = ${c}(${fx}) ${d >= 0 ? '+ ' + d : '- ' + Math.abs(d)} = ${ans}$.`,
            en: `$f(${x}) = ${fx}$. Next, $gf(${x}) = g(${fx}) = ${c}(${fx}) ${d >= 0 ? '+ ' + d : '- ' + Math.abs(d)} = ${ans}$.`
          },
          visual: { machines: ['f: ' + fmtLinear(a, b), 'g: ' + fmtLinear(c, d)], inLabel: String(x), outLabel: '?' }
        };
      }
    },
    {
      title: { bm: 'fg(x) lwn gf(x)', en: 'fg(x) vs gf(x)' },
      generate(mode, rng) {
        const b = rng.int(1, 5);
        const c = rng.int(2, 4);
        const x = rng.int(1, 3);
        const fg = (c * x) + b;
        const gf = c * (x + b);
        const askFG = rng.next() > 0.5;
        const ans = askFG ? fg : gf;
        const trap = askFG ? gf : fg;
        const cObj = makeChoices('$' + ans + '$', ['$' + trap + '$', '$' + (ans + b) + '$', '$' + (ans - 2) + '$'], rng, 'bm');
        return {
          chapId: 'f4-c1',
          errorCode: 'P',
          inputType: 'choice',
          options: cObj.options,
          answer: cObj.answer,
          prompt: {
            bm: `Diberi $f(x) = x + ${b}$ dan $g(x) = ${c}x$. Kira $${askFG ? 'fg' : 'gf'}(${x})$ (awas susunan!).`,
            en: `Given $f(x) = x + ${b}$ and $g(x) = ${c}x$. Evaluate $${askFG ? 'fg' : 'gf'}(${x})$ (mind the order!).`
          },
          hint: {
            bm: `Secara amnya $fg(x) \\ne gf(x)$. Fungsi paling dekat dengan $${x}$ berjalan dahulu.`,
            en: `In general $fg(x) \\ne gf(x)$. The function closest to $${x}$ runs first.`
          },
          explain: {
            bm: askFG
              ? `$fg(${x}) = f(g(${x})) = f(${c * x}) = ${c * x} + ${b} = ${fg}$. (Kalau tersalah susunan dapat $gf(${x}) = ${gf}$.)`
              : `$gf(${x}) = g(f(${x})) = g(${x + b}) = ${c}(${x + b}) = ${gf}$. (Kalau tersalah susunan dapat $fg(${x}) = ${fg}$.)`,
            en: askFG
              ? `$fg(${x}) = f(g(${x})) = f(${c * x}) = ${c * x} + ${b} = ${fg}$. (Reversing order gives the trap $gf(${x}) = ${gf}$.)`
              : `$gf(${x}) = g(f(${x})) = g(${x + b}) = ${c}(${x + b}) = ${gf}$. (Reversing order gives the trap $fg(${x}) = ${fg}$.)`
          },
          visual: { machines: askFG ? ['g(x)=' + c + 'x', 'f(x)=x+' + b] : ['f(x)=x+' + b, 'g(x)=' + c + 'x'], inLabel: String(x), outLabel: '?' }
        };
      }
    },
    {
      title: { bm: 'Songsangan Linear f⁻¹', en: 'Linear Inverse f⁻¹' },
      generate(mode, rng) {
        const a = rng.int(2, mode === 'easy' ? 4 : 5);
        const b = rng.int(-5, 6);
        const x0 = rng.int(-2, 5);
        const y0 = a * x0 + b;
        const opts = numChoices(x0, 1, rng);
        return {
          chapId: 'f4-c1',
          errorCode: 'K',
          inputType: mode === 'hard' ? 'number' : 'choice',
          options: mode === 'hard' ? undefined : opts.options,
          answer: mode === 'hard' ? x0 : opts.answer,
          tol: 0.05,
          prompt: {
            bm: `Diberi $f(x) = ${fmtLinear(a, b)}$. Cari nilai $f^{-1}(${y0})$.`,
            en: `Given $f(x) = ${fmtLinear(a, b)}$. Find the value of $f^{-1}(${y0})$.`
          },
          hint: {
            bm: `Jika $f^{-1}(${y0}) = x$, maka $f(x) = ${y0}$.`,
            en: `If $f^{-1}(${y0}) = x$, then $f(x) = ${y0}$.`
          },
          explain: {
            bm: `Selesaikan $${fmtLinear(a, b)} = ${y0} \\Rightarrow ${a}x = ${y0 - b} \\Rightarrow x = ${x0}$. Jadi $f^{-1}(${y0}) = ${x0}$.`,
            en: `Solve $${fmtLinear(a, b)} = ${y0} \\Rightarrow ${a}x = ${y0 - b} \\Rightarrow x = ${x0}$. Thus $f^{-1}(${y0}) = ${x0}$.`
          },
          visual: { label: 'f⁻¹(y)', inLabel: String(y0), outLabel: '?' }
        };
      }
    },
    {
      title: { bm: 'Songsangan Nisbah', en: 'Rational Inverse' },
      generate(mode, rng) {
        const a = rng.int(2, 4);
        const b = rng.int(1, 5);
        const c = rng.int(1, 2);
        const d = rng.int(1, 4);
        const ans = '$\\frac{' + d + 'x + ' + b + '}{' + a + ' - ' + (c === 1 ? '' : c) + 'x}$';
        const traps = [
          '$\\frac{' + d + 'x - ' + b + '}{' + a + ' - ' + (c === 1 ? '' : c) + 'x}$',
          '$\\frac{' + a + 'x + ' + b + '}{' + (c === 1 ? '' : c) + 'x - ' + d + '}$',
          '$\\frac{' + d + 'x + ' + b + '}{' + (c === 1 ? '' : c) + 'x + ' + a + '}$'
        ];
        const ch = makeChoices(ans, traps, rng, 'bm');
        return {
          chapId: 'f4-c1',
          errorCode: 'K',
          inputType: 'choice',
          options: ch.options,
          answer: ch.answer,
          prompt: {
            bm: `Cari $f^{-1}(x)$ bagi $f(x) = \\frac{${a}x - ${b}}{${c === 1 ? '' : c}x + ${d}}$.`,
            en: `Find $f^{-1}(x)$ for $f(x) = \\frac{${a}x - ${b}}{${c === 1 ? '' : c}x + ${d}}$.`
          },
          hint: {
            bm: 'Tetapkan $y = f(x)$, darab silang, kumpulkan sebutan $x$ pada satu sisi.',
            en: 'Let $y = f(x)$, cross-multiply, and isolate $x$ on one side.'
          },
          explain: {
            bm: `Dari $y(${c === 1 ? '' : c}x + ${d}) = ${a}x - ${b}$, kumpulkan $x$: $x(${a} - ${c === 1 ? '' : c}y) = ${d}y + ${b}$, maka $f^{-1}(x) = \\frac{${d}x + ${b}}{${a} - ${c === 1 ? '' : c}x}$.`,
            en: `From $y(${c === 1 ? '' : c}x + ${d}) = ${a}x - ${b}$, gather $x$: $x(${a} - ${c === 1 ? '' : c}y) = ${d}y + ${b}$, so $f^{-1}(x) = \\frac{${d}x + ${b}}{${a} - ${c === 1 ? '' : c}x}$.`
          },
          visual: { label: 'f⁻¹(x)', inLabel: 'x', outLabel: 'y' }
        };
      }
    },
    {
      title: { bm: 'BOS: Cari f dari gf & g', en: 'BOSS: Find f from gf & g' },
      generate(mode, rng) {
        const p = rng.int(2, 4); // g(x) = px + q
        const q = rng.int(1, 5);
        const m = rng.int(1, 3); // f(x) = mx + n
        const n = rng.int(-3, 4);
        const A = p * m;
        const B = p * n + q;
        const x = rng.int(1, 4);
        const ans = m * x + n;
        const opts = numChoices(ans, 2, rng);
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
          visual: { machines: ['f = ?', 'g: ' + fmtLinear(p, q)], inLabel: String(x), outLabel: String(A * x + B), badge: 'BOSS STAGE' }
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
    title: { bm: 'Kilang Mesin Fungsi', en: 'Function Machine Factory' },
    subtitle: { bm: 'Domain, modulus, gubahan & songsangan.', en: 'Domain, modulus, composites & inverses.' },
    levels: funcLevels,
    drawScene: drawFuncFactory
  });

  // =========================================================================
  // GAME 2: parabola-archer (Form 4, f4-c2, f4-c3) — Neon Archery Range
  // =========================================================================
  function drawParabola(ctx, w, h, s, lang, isDark) {
    const v = s.visual || {};
    const t = s.t || 0;
    const ap = s.actionPhase || 0;
    const fever = Boolean(s.fever);
    const accent = fever ? '#f59e0b' : '#2dd4bf';
    draw.arcadeBg(ctx, w, h, t, accent, fever);

    const a = v.a !== undefined ? v.a : 1;
    const hV = v.h !== undefined ? v.h : 0;
    const kV = v.k !== undefined ? v.k : -2;
    const ox = w * 0.5;
    const oy = h * 0.56;
    const sc = Math.min(w, h) / 14;
    draw.grid(ctx, w, h, ox, oy, sc, 'rgba(148,163,184,0.11)');
    draw.axes(ctx, w, h, ox, oy, 'rgba(203,213,225,0.62)');

    // Axis of symmetry laser
    const symX = (s.round?.inputType === 'slider' && v.sliderTarget === 'h') ? s.sliderValue : hV;
    ctx.save();
    ctx.setLineDash([6, 5]);
    draw.neonLine(ctx, (c) => {
      c.moveTo(ox + symX * sc, 16);
      c.lineTo(ox + symX * sc, h - 16);
    }, '#fbbf24', 1.8, 0.22);
    ctx.restore();

    // Shaded inequality plasma region
    if (v.shade && v.r1 !== undefined && v.r2 !== undefined) {
      ctx.save();
      const sg = ctx.createLinearGradient(0, 16, 0, h - 16);
      sg.addColorStop(0, 'rgba(52,211,153,0.06)');
      sg.addColorStop(0.5, 'rgba(52,211,153,0.24)');
      sg.addColorStop(1, 'rgba(52,211,153,0.06)');
      ctx.fillStyle = sg;
      ctx.fillRect(ox + v.r1 * sc, 16, (v.r2 - v.r1) * sc, h - 32);
      ctx.restore();
    }

    // Glowing parabola trajectory
    draw.neonLine(ctx, (c) => {
      let started = false;
      for (let px = 14; px <= w - 14; px += 3) {
        const x = (px - ox) / sc;
        const y = a * (x - hV) * (x - hV) + kV;
        const py = oy - y * sc;
        if (py < -40 || py > h + 40) { started = false; continue; }
        if (!started) { c.moveTo(px, py); started = true; }
        else c.lineTo(px, py);
      }
    }, s.answered && s.correct === false ? '#f87171' : '#38bdf8', 3, 0.3);

    // Optional intersecting laser line
    if (v.line) {
      const { m, c } = v.line;
      draw.neonLine(ctx, (cc) => {
        const xL = (12 - ox) / sc;
        const xR = (w - 12 - ox) / sc;
        cc.moveTo(12, oy - (m * xL + c) * sc);
        cc.lineTo(w - 12, oy - (m * xR + c) * sc);
      }, '#fb7185', 2.4, 0.25);
    }

    // Glowing target rings on roots
    if (v.r1 !== undefined && v.r2 !== undefined) {
      [v.r1, v.r2].forEach((r) => {
        const rx = ox + r * sc;
        ctx.save();
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(rx, oy, 11 + Math.sin(t * 5) * 2.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        draw.glowOrb(ctx, rx, oy, 5.5, '#34d399', '');
      });
    }

    // Vertex crystal beacon
    const vx = ox + hV * sc;
    const vy = oy - kV * sc;
    if (vy >= 8 && vy <= h - 8) {
      draw.glowOrb(ctx, vx, vy, 8 + Math.sin(t * 4) * 1.6, '#fbbf24', '');
    }

    // Streaking neon energy arrow flying along parabola
    const arrowU = s.answered ? Math.min(1, ap * 1.2) : ((t * 0.38) % 1);
    const arrowX = -4.5 + arrowU * 9.0;
    const arrowY = a * (arrowX - hV) * (arrowX - hV) + kV;
    const apx = ox + arrowX * sc;
    const apy = oy - arrowY * sc;
    if (apx > 10 && apx < w - 10 && apy > 10 && apy < h - 10) {
      const slope = 2 * a * (arrowX - hV);
      const ang = Math.atan2(-slope, 1);
      ctx.save();
      ctx.translate(apx, apy);
      ctx.rotate(ang);
      draw.star(ctx, 0, 0, s.answered && s.correct ? 12 : 8.5, '#fde68a', t * 6);
      ctx.restore();
    }

    draw.hudTag(ctx, v.badge || '🎯 y = a(x-h)² + k', 14, 14, accent);
  }

  const parabolaLevels = [
    {
      title: { bm: 'Bentuk a>0 atau a<0', en: 'Shape a>0 or a<0' },
      generate(mode, rng, lang) {
        const a = rng.next() > 0.5 ? rng.int(1, 3) : -rng.int(1, 3);
        const hV = rng.int(-2, 2);
        const kV = a > 0 ? rng.int(-3, 0) : rng.int(1, 4);
        const correct = a > 0
          ? { bm: 'Minimum (senyum, a > 0)', en: 'Minimum (opens up, a > 0)' }
          : { bm: 'Maksimum (masam, a < 0)', en: 'Maximum (opens down, a < 0)' };
        const ch = makeChoices(correct, [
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
            bm: `Bagi $y = ${a}(x - ${hV})^2 ${kV >= 0 ? '+ ' + kV : '- ' + Math.abs(kV)}$, apakah jenis titik pusingan graf?`,
            en: `For $y = ${a}(x - ${hV})^2 ${kV >= 0 ? '+ ' + kV : '- ' + Math.abs(kV)}$, what type of turning point does it have?`
          },
          hint: {
            bm: 'Lihat tanda pekali $a$ di hadapan $(x - h)^2$.',
            en: 'Check the sign of coefficient $a$ in front of $(x - h)^2$.'
          },
          explain: {
            bm: `Oleh sebab $a = ${a}$ (${a > 0 ? '$> 0$' : '$< 0$'}), parabola ${a > 0 ? 'membuka ke atas → titik **minimum**' : 'membuka ke bawah → titik **maksimum**'}.`,
            en: `Because $a = ${a}$ (${a > 0 ? '$> 0$' : '$< 0$'}), the parabola ${a > 0 ? 'opens upward → **minimum** point' : 'opens downward → **maximum** point'}.`
          },
          visual: { a: a * 0.5, h: hV, k: kV, badge: 'a = ' + a }
        };
      }
    },
    {
      title: { bm: 'Titik Pusingan (h,k)', en: 'Turning Point (h,k)' },
      generate(mode, rng) {
        const hV = rng.int(-4, 4, true);
        const kV = rng.int(-4, 4);
        const a = rng.next() > 0.5 ? 1 : -1;
        const inner = hV > 0 ? 'x - ' + hV : 'x + ' + Math.abs(hV);
        const kStr = kV >= 0 ? '+ ' + kV : '- ' + Math.abs(kV);
        const ch = makeChoices(
          `$(${hV}, ${kV})$`,
          [`$(${-hV}, ${kV})$`, `$(${hV}, ${-kV})$`, `$(${kV}, ${hV})$`],
          rng, 'bm'
        );
        return {
          chapId: 'f4-c2',
          errorCode: 'J',
          inputType: 'choice',
          options: ch.options,
          answer: ch.answer,
          prompt: {
            bm: `Tentukan koordinat titik pusingan bagi $y = ${a === -1 ? '-' : ''}(${inner})^2 ${kStr}$.`,
            en: `Determine the turning point coordinates of $y = ${a === -1 ? '-' : ''}(${inner})^2 ${kStr}$.`
          },
          hint: {
            bm: 'Dalam bentuk $a(x - h)^2 + k$, tanda $h$ disongsangkan manakala $k$ kekal.',
            en: 'In vertex form $a(x - h)^2 + k$, flip the sign inside brackets for $h$, keep $k$ as is.'
          },
          explain: {
            bm: `Bandingkan dengan $a(x - h)^2 + k$: $h = ${hV}$ dan $k = ${kV}$, jadi bucu berada di $(${hV}, ${kV})$.`,
            en: `Comparing with $a(x - h)^2 + k$ gives $h = ${hV}$ and $k = ${kV}$, so the vertex is $(${hV}, ${kV})$.`
          },
          visual: { a: a * 0.45, h: hV, k: kV, badge: 'Vertex (h,k)' }
        };
      }
    },
    {
      title: { bm: 'Paksi Simetri', en: 'Axis of Symmetry' },
      generate(mode, rng) {
        const hV = rng.int(-4, 4);
        const kV = rng.int(-3, 2);
        return {
          chapId: 'f4-c2',
          errorCode: 'K',
          inputType: 'slider',
          slider: { min: -5, max: 5, step: 0.5, default: 0, unit: '' },
          answer: hV,
          tol: 0.25,
          prompt: {
            bm: `Seret garisan putus-putus ke **paksi simetri** $x = h$ bagi $y = (x ${hV >= 0 ? '- ' + hV : '+ ' + Math.abs(hV)})^2 ${kV >= 0 ? '+ ' + kV : '- ' + Math.abs(kV)}$.`,
            en: `Drag the dashed line to the **axis of symmetry** $x = h$ of $y = (x ${hV >= 0 ? '- ' + hV : '+ ' + Math.abs(hV)})^2 ${kV >= 0 ? '+ ' + kV : '- ' + Math.abs(kV)}$.`
          },
          hint: {
            bm: 'Paksi simetri sentiasa melalui bucu: $x = h$.',
            en: 'The axis of symmetry always passes vertically through the vertex: $x = h$.'
          },
          explain: {
            bm: `Persamaan paksi simetri ialah $x = ${hV}$ kerana lengkung seimbang kiri dan kanan dari garis tersebut.`,
            en: `The axis of symmetry is $x = ${hV}$, splitting the parabola into two mirror halves.`
          },
          visual: { a: 0.4, h: hV, k: kV, sliderTarget: 'h', badge: 'x = ?' }
        };
      }
    },
    {
      title: { bm: 'Pembezalayan Δ = b²-4ac', en: 'Discriminant Δ = b²-4ac' },
      generate(mode, rng, lang) {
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
        const ch = makeChoices(ans, [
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
            bm: `$\\Delta = ${b * b} - ${4 * a * c} = ${D}$. Oleh itu ${pickLang(ans, 'bm')}.`,
            en: `$\\Delta = ${b * b} - ${4 * a * c} = ${D}$. Therefore ${pickLang(ans, 'en')}.`
          },
          visual: { a: 0.4, h: -b / (2 * a), k: -D / 4, badge: 'Δ = ' + D }
        };
      }
    },
    {
      title: { bm: 'Punca Pemfaktoran', en: 'Factorized Roots' },
      generate(mode, rng) {
        const r1 = rng.int(-3, 1);
        const r2 = rng.int(r1 + 2, 5);
        const b = -(r1 + r2);
        const c = r1 * r2;
        const targetRoot = r2;
        const opts = numChoices(targetRoot, 1, rng);
        return {
          chapId: 'f4-c2',
          errorCode: 'K',
          inputType: mode === 'hard' ? 'number' : 'choice',
          options: mode === 'hard' ? undefined : opts.options,
          answer: mode === 'hard' ? targetRoot : opts.answer,
          tol: 0.05,
          prompt: {
            bm: `Satu punca bagi $${fmtQuad(1, b, c)} = 0$ ialah $${r1}$. Cari punca yang satu lagi.`,
            en: `One root of $${fmtQuad(1, b, c)} = 0$ is $${r1}$. Find the other root.`
          },
          hint: {
            bm: `Hasil tambah punca $= -b/a = ${r1 + r2}$.`,
            en: `Sum of roots $= -b/a = ${r1 + r2}$.`
          },
          explain: {
            bm: `Pemfaktoran memberi $(x - (${r1}))(x - (${r2})) = 0$. Jadi punca satu lagi ialah $${r2}$.`,
            en: `Factorizing gives $(x - (${r1}))(x - (${r2})) = 0$. Thus the other root is $${r2}$.`
          },
          visual: { a: 0.35, h: (r1 + r2) / 2, k: -0.35 * Math.pow((r2 - r1) / 2, 2), r1, r2, badge: 'Roots' }
        };
      }
    },
    {
      title: { bm: 'HTP & HDP (SOR & POR)', en: 'SOR & POR' },
      generate(mode, rng) {
        const a = rng.int(1, mode === 'easy' ? 1 : 3);
        const r1 = rng.int(-3, 4);
        const r2 = rng.int(-2, 5);
        const askSum = rng.next() > 0.5;
        const b = -a * (r1 + r2);
        const c = a * r1 * r2;
        const ans = askSum ? (r1 + r2) : (r1 * r2);
        const opts = numChoices(ans, 2, rng);
        return {
          chapId: 'f4-c2',
          errorCode: 'J',
          inputType: mode === 'hard' ? 'number' : 'choice',
          options: mode === 'hard' ? undefined : opts.options,
          answer: mode === 'hard' ? ans : opts.answer,
          tol: 0.05,
          prompt: {
            bm: `Bagi $${fmtQuad(a, b, c)} = 0$, cari ${askSum ? 'hasil tambah punca ($\\alpha + \\beta$)' : 'hasil darab punca ($\\alpha\\beta$)'}.`,
            en: `For $${fmtQuad(a, b, c)} = 0$, find the ${askSum ? 'sum of roots ($\\alpha + \\beta$)' : 'product of roots ($\\alpha\\beta$)'}.`
          },
          hint: {
            bm: askSum ? 'Guna $\\alpha + \\beta = -\\frac{b}{a}$ (jangan lupa tanda negatif!).' : 'Guna $\\alpha\\beta = \\frac{c}{a}$.',
            en: askSum ? 'Use $\\alpha + \\beta = -\\frac{b}{a}$ (watch the negative sign!).' : 'Use $\\alpha\\beta = \\frac{c}{a}$.'
          },
          explain: {
            bm: askSum
              ? `$\\alpha + \\beta = -\\frac{${b}}{${a}} = ${ans}$.`
              : `$\\alpha\\beta = \\frac{${c}}{${a}} = ${ans}$.`,
            en: askSum
              ? `$\\alpha + \\beta = -\\frac{${b}}{${a}} = ${ans}$.`
              : `$\\alpha\\beta = \\frac{${c}}{${a}} = ${ans}$.`
          },
          visual: { a: 0.3, h: (r1 + r2) / 2, k: -2, r1, r2, badge: askSum ? 'α+β' : 'αβ' }
        };
      }
    },
    {
      title: { bm: 'Ketaksamaan Kuadratik', en: 'Quadratic Inequalities' },
      generate(mode, rng) {
        const r1 = rng.int(-3, 0);
        const r2 = rng.int(1, 4);
        const less = rng.next() > 0.4;
        const ans = less ? `$${r1} < x < ${r2}$` : `$x < ${r1}$ atau $x > ${r2}$`;
        const ansEn = less ? `$${r1} < x < ${r2}$` : `$x < ${r1}$ or $x > ${r2}$`;
        const optsBm = less
          ? [`$x < ${r1}$ atau $x > ${r2}$`, `$${r1} \\le x$`, `$x > ${r2}$`]
          : [`$${r1} < x < ${r2}$`, `$x < ${r2}$`, `$${r1} < x$`];
        const optsEn = less
          ? [`$x < ${r1}$ or $x > ${r2}$`, `$${r1} \\le x$`, `$x > ${r2}$`]
          : [`$${r1} < x < ${r2}$`, `$x < ${r2}$`, `$${r1} < x$`];
        const ch = makeChoices(
          { bm: ans, en: ansEn },
          optsBm.map((o, i) => ({ bm: o, en: optsEn[i] })),
          rng,
          mode === 'easy' || mode === 'medium' || mode === 'hard' ? 'en' : 'bm'
        );
        return {
          chapId: 'f4-c2',
          errorCode: 'P',
          inputType: 'choice',
          options: { bm: ch.options.map((s) => s.replace(' or ', ' atau ')), en: ch.options },
          answer: ch.answer,
          prompt: {
            bm: `Selesaikan $(x ${r1 < 0 ? '+ ' + Math.abs(r1) : '- ' + r1})(x - ${r2}) ${less ? '<' : '>'} 0$.`,
            en: `Solve $(x ${r1 < 0 ? '+ ' + Math.abs(r1) : '- ' + r1})(x - ${r2}) ${less ? '<' : '>'} 0$.`
          },
          hint: {
            bm: less ? 'Graf di bawah paksi-$x$ berada **di antara** dua punca.' : 'Graf di atas paksi-$x$ berada **di luar** dua punca.',
            en: less ? 'Below the $x$-axis means **between** the two roots.' : 'Above the $x$-axis means **outside** the two roots.'
          },
          explain: {
            bm: less
              ? `Untuk lengkung senyum $< 0$, nilai $x$ di antara punca: $${r1} < x < ${r2}$.`
              : `Untuk lengkung senyum $> 0$, nilai $x$ di luar punca: $x < ${r1}$ atau $x > ${r2}$.`,
            en: less
              ? `For an upward parabola $< 0$, $x$ lies between the roots: $${r1} < x < ${r2}$.`
              : `For an upward parabola $> 0$, $x$ lies outside the roots: $x < ${r1}$ or $x > ${r2}$.`
          },
          visual: { a: 0.35, h: (r1 + r2) / 2, k: -0.35 * Math.pow((r2 - r1) / 2, 2), r1, r2, shade: less, badge: less ? '< 0' : '> 0' }
        };
      }
    },
    {
      title: { bm: 'Penyempurnaan Kuasa Dua', en: 'Completing the Square' },
      generate(mode, rng) {
        const hV = rng.int(-4, 4, true);
        const kV = rng.int(-5, 3);
        const b = -2 * hV;
        const c = hV * hV + kV;
        const opts = numChoices(kV, 2, rng);
        return {
          chapId: 'f4-c2',
          errorCode: 'K',
          inputType: mode === 'hard' ? 'number' : 'choice',
          options: mode === 'hard' ? undefined : opts.options,
          answer: mode === 'hard' ? kV : opts.answer,
          tol: 0.05,
          prompt: {
            bm: `Ungkapkan $${fmtQuad(1, b, c)}$ dalam bentuk $(x - h)^2 + k$. Apakah nilai $k$?`,
            en: `Express $${fmtQuad(1, b, c)}$ in the form $(x - h)^2 + k$. What is the value of $k$?`
          },
          hint: {
            bm: `$k = c - (b/2)^2$.`,
            en: `$k = c - (b/2)^2$.`
          },
          explain: {
            bm: `$(x ${b >= 0 ? '+ ' + b / 2 : '- ' + Math.abs(b / 2)})^2 - (${b / 2})^2 + (${c}) = (x - (${hV}))^2 + (${kV})$, maka $k = ${kV}$.`,
            en: `$(x ${b >= 0 ? '+ ' + b / 2 : '- ' + Math.abs(b / 2)})^2 - (${b / 2})^2 + (${c}) = (x - (${hV}))^2 + (${kV})$, so $k = ${kV}$.`
          },
          visual: { a: 0.4, h: hV, k: kV, badge: 'CTS → k' }
        };
      }
    },
    {
      title: { bm: 'Persilangan Garis-Lengkung', en: 'Line-Curve Intersection' },
      generate(mode, rng) {
        const x1 = rng.int(-2, 0);
        const x2 = rng.int(2, 4);
        const m = x1 + x2;
        const c = -x1 * x2;
        const opts = numChoices(x2, 1, rng);
        return {
          chapId: 'f4-c3',
          errorCode: 'K',
          inputType: mode === 'hard' ? 'number' : 'choice',
          options: mode === 'hard' ? undefined : opts.options,
          answer: mode === 'hard' ? x2 : opts.answer,
          tol: 0.05,
          prompt: {
            bm: `Garis $y = ${fmtLinear(m, c)}$ bersilang dengan $y = x^2$. Satu koordinat-$x$ ialah $${x1}$. Cari koordinat-$x$ yang satu lagi.`,
            en: `The line $y = ${fmtLinear(m, c)}$ meets $y = x^2$. One $x$-coordinate is $${x1}$. Find the other $x$-coordinate.`
          },
          hint: {
            bm: `Samakan $x^2 = ${fmtLinear(m, c)}$ dan selesaikan.`,
            en: `Equate $x^2 = ${fmtLinear(m, c)}$ and solve.`
          },
          explain: {
            bm: `$x^2 - ${m}x - ${c} = 0 \\Rightarrow (x - (${x1}))(x - ${x2}) = 0$. Maka titik kedua di $x = ${x2}$.`,
            en: `$x^2 - ${m}x - ${c} = 0 \\Rightarrow (x - (${x1}))(x - ${x2}) = 0$. Thus the second intersection is at $x = ${x2}$.`
          },
          visual: { a: 0.35, h: 0, k: 0, line: { m: m * 0.35, c: c * 0.35 }, badge: 'y=x² ∩ y=mx+c' }
        };
      }
    },
    {
      title: { bm: 'Serentak Tak Linear', en: 'Non-Linear Simultaneous' },
      generate(mode, rng) {
        const x = rng.int(1, 5);
        const y = rng.int(x + 1, 7);
        const S = x + y;
        const P = x * y;
        const opts = numChoices(y, 1, rng);
        return {
          chapId: 'f4-c3',
          errorCode: 'K',
          inputType: mode === 'hard' ? 'number' : 'choice',
          options: mode === 'hard' ? undefined : opts.options,
          answer: mode === 'hard' ? y : opts.answer,
          tol: 0.05,
          prompt: {
            bm: `Selesaikan $x + y = ${S}$ dan $xy = ${P}$ dengan $y > x$. Apakah nilai $y$?`,
            en: `Solve $x + y = ${S}$ and $xy = ${P}$ with $y > x$. What is the value of $y$?`
          },
          hint: {
            bm: `Ganti $x = ${S} - y$ ke dalam $xy = ${P}$.`,
            en: `Substitute $x = ${S} - y$ into $xy = ${P}$.`
          },
          explain: {
            bm: `Dua nombor dengan hasil tambah $${S}$ dan hasil darab $${P}$ ialah $${x}$ dan $${y}$. Oleh sebab $y > x$, $y = ${y}$.`,
            en: `Two numbers with sum $${S}$ and product $${P}$ are $${x}$ and $${y}$. Since $y > x$, $y = ${y}$.`
          },
          visual: { a: 0.3, h: S / 2, k: -2, line: { m: 0, c: 0 }, badge: 'xy = ' + P }
        };
      }
    },
    {
      title: { bm: 'BOS: Tangen Parabola Δ=0', en: 'BOSS: Tangent Parabola Δ=0' },
      generate(mode, rng) {
        const kRoot = rng.int(1, 4);
        const b = 2 * kRoot;
        const cVal = kRoot * kRoot;
        const opts = numChoices(cVal, 2, rng);
        return {
          chapId: 'f4-c3',
          errorCode: 'K',
          inputType: mode === 'easy' ? 'choice' : 'number',
          options: mode === 'easy' ? opts.options : undefined,
          answer: mode === 'easy' ? opts.answer : cVal,
          tol: 0.05,
          prompt: {
            bm: `BOS: Garis $y = ${b}x - k$ ialah **tangen** kepada $y = x^2$. Cari nilai pemalar $k$ (guna $\\Delta = 0$).`,
            en: `BOSS: The line $y = ${b}x - k$ is **tangent** to $y = x^2$. Find constant $k$ (use $\\Delta = 0$).`
          },
          hint: {
            bm: `Samakan $x^2 - ${b}x + k = 0$, kemudian tetapkan $(-b)^2 - 4(1)(k) = 0$.`,
            en: `Set $x^2 - ${b}x + k = 0$, then enforce $b^2 - 4(1)(k) = 0$.`
          },
          explain: {
            bm: `Tangen bermakna $\\Delta = 0$: $(-${b})^2 - 4(1)(k) = 0 \\Rightarrow ${b * b} = 4k \\Rightarrow k = ${cVal}$.`,
            en: `Tangency means $\\Delta = 0$: $(-${b})^2 - 4(1)(k) = 0 \\Rightarrow ${b * b} = 4k \\Rightarrow k = ${cVal}$.`
          },
          visual: { a: 0.35, h: 0, k: 0, line: { m: b * 0.35, c: -cVal * 0.35 }, badge: 'BOSS: Δ = 0' }
        };
      }
    }
  ];

  // Note: Level 7 uses bilingual options cleanly when picked
  const origL7 = parabolaLevels[6].generate;
  parabolaLevels[6].generate = function (mode, rng, lang) {
    const r = origL7(mode, rng, lang);
    r.options = r.options[lang] || r.options.bm;
    return r;
  };

  G.register({
    id: 'parabola-archer',
    form: 4,
    chapIds: ['f4-c2', 'f4-c3'],
    icon: '🏹',
    color: '#0f766e',
    title: { bm: 'Pemanah Parabola', en: 'Parabola & Roots Archer' },
    subtitle: { bm: 'Bucu, pembezalayan, ketaksamaan & tangen.', en: 'Vertex, discriminant, inequalities & tangents.' },
    levels: parabolaLevels,
    drawScene: drawParabola
  });

  // =========================================================================
  // GAME 3: log-alchemy (Form 4, f4-c4, f4-c5, f4-c10) — Arcane Neon Lab
  // =========================================================================
  function drawLogAlchemy(ctx, w, h, s, lang, isDark) {
    const v = s.visual || {};
    const t = s.t || 0;
    const ap = s.actionPhase || 0;
    const fever = Boolean(s.fever);
    const accent = fever ? '#f59e0b' : '#a78bfa';
    draw.arcadeBg(ctx, w, h, t, accent, fever);

    if (v.kind === 'bars') {
      const vals = v.bars || [2, 5, 8, 11];
      const maxV = Math.max(1, ...vals.map((x) => Math.abs(x)));
      const chartW = w - 90;
      const baseY = h - 46;
      const bw = Math.min(58, chartW / vals.length - 16);
      const startX = (w - (bw * vals.length + 16 * (vals.length - 1))) / 2;
      ctx.save();
      draw.neonLine(ctx, (c) => { c.moveTo(32, baseY); c.lineTo(w - 32, baseY); }, '#38bdf8', 1.8, 0.2);

      // Trend beam connecting tops
      const tops = [];
      vals.forEach((val, i) => {
        const bh = Math.max(18, (Math.abs(val) / maxV) * (h - 118));
        const pulse = 1 + Math.sin(t * 3 + i * 0.7) * 0.03;
        const x = startX + i * (bw + 16);
        const y = baseY - bh * pulse;
        tops.push([x + bw / 2, y]);
        const c1 = i === vals.length - 1 ? '#fbbf24' : (i % 2 === 0 ? '#60a5fa' : '#2dd4bf');
        const bg = ctx.createLinearGradient(x, y, x, baseY);
        bg.addColorStop(0, c1);
        bg.addColorStop(1, c1 + '22');
        draw.roundRect(ctx, x, y, bw, bh * pulse, 9);
        ctx.fillStyle = bg;
        ctx.fill();
        ctx.strokeStyle = c1;
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = '#f8fafc';
        ctx.font = '800 12px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(String(val), x + bw / 2, y - 10);
        ctx.fillStyle = '#94a3b8';
        ctx.fillText(v.labels ? v.labels[i] : 'T' + (i + 1), x + bw / 2, baseY + 18);
      });
      draw.neonLine(ctx, (c) => {
        tops.forEach((pt, idx) => (idx === 0 ? c.moveTo(pt[0], pt[1]) : c.lineTo(pt[0], pt[1])));
      }, '#fbbf24', 2, 0.24);
      ctx.restore();
      draw.hudTag(ctx, v.badge || '🧪 AP / GP ENERGY', 14, 14, accent);
      return;
    }

    // Arcane rotating rune circles behind orbs
    const leftX = w * 0.23;
    const midX = w * 0.5;
    const rightX = w * 0.77;
    const cy = h * 0.56;

    ctx.save();
    ctx.translate(rightX, cy);
    ctx.rotate(t * (fever ? 1.8 : 0.7));
    ctx.strokeStyle = 'rgba(251,191,36,0.32)';
    ctx.setLineDash([8, 6]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Twin energy beams fusing into the output crystal
    draw.energyBeam(ctx, leftX + 34, cy, midX - 34, cy, '#60a5fa', t, 1);
    draw.energyBeam(ctx, midX + 34, cy, rightX - 42, cy, '#fbbf24', t + 0.3, s.answered ? Math.max(0.4, ap) : 1);

    // Levitating plasma rune orbs
    const bob1 = Math.sin(t * 2.8) * 5;
    const bob2 = Math.sin(t * 2.8 + 1.1) * 5;
    const bob3 = Math.sin(t * 2.8 + 2.2) * 5;
    draw.glowOrb(ctx, leftX, cy + bob1, 34, '#3b82f6', v.left || 'aᵐ');
    draw.glowOrb(ctx, midX, cy + bob2, 34, '#14b8a6', v.right || 'aⁿ');
    draw.glowOrb(ctx, rightX, cy + bob3, 40 + (s.answered && s.correct ? Math.sin(ap * Math.PI) * 8 : 0), s.answered && s.correct === false ? '#ef4444' : '#f59e0b', v.out || '?');

    ctx.save();
    ctx.fillStyle = '#fde68a';
    ctx.font = '800 22px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(v.op || '×', (leftX + midX) / 2, cy - 22);
    ctx.fillText('=', (midX + rightX) / 2, cy - 22);
    ctx.restore();
    draw.hudTag(ctx, v.badge || '🧪 ALCHEMY CORE', 14, 14, accent);
  }

  const logLevels = [
    {
      title: { bm: 'Hukum Indeks', en: 'Index Laws' },
      generate(mode, rng) {
        const m = rng.int(2, 6);
        const n = rng.int(1, 5);
        const mult = rng.next() > 0.35;
        const ans = mult ? m + n : m - n;
        const trap = mult ? m * n : m + n;
        const ch = makeChoices(`$a^{${ans}}$`, [`$a^{${trap}}$`, `$a^{${ans + 1}}$`, `$a^{${Math.abs(m - n) + 2}}$`], rng, 'bm');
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
            bm: mult ? `$a^{${m}} \\times a^{${n}} = a^{${m}+${n}} = a^{${ans}}$.` : `$a^{${m}} \\div a^{${n}} = a^{${m}-${n}} = a^{${ans}}$.`,
            en: mult ? `$a^{${m}} \\times a^{${n}} = a^{${m}+${n}} = a^{${ans}}$.` : `$a^{${m}} \\div a^{${n}} = a^{${m}-${n}} = a^{${ans}}$.`
          },
          visual: { left: 'a^' + m, right: 'a^' + n, op: mult ? '×' : '÷', out: 'a^?', badge: 'Index Law' }
        };
      }
    },
    {
      title: { bm: 'Indeks Negatif & Pecahan', en: 'Neg & Frac Indices' },
      generate(mode, rng) {
        const base = rng.pick([4, 9, 16, 25]);
        const ans = Math.sqrt(base);
        const ch = makeChoices(`$\\frac{1}{${ans}}$`, [`$-${ans}$`, `$${ans}$`, `$\\frac{1}{${base}}$`], rng, 'bm');
        return {
          chapId: 'f4-c4',
          errorCode: 'P',
          inputType: 'choice',
          options: ch.options,
          answer: ch.answer,
          prompt: {
            bm: `Nilaikan $${base}^{-\\frac{1}{2}}$ tanpa kalkulator.`,
            en: `Evaluate $${base}^{-\\frac{1}{2}}$ without a calculator.`
          },
          hint: {
            bm: '$a^{-1/2} = \\frac{1}{\\sqrt{a}}$, bukan nombor negatif!',
            en: '$a^{-1/2} = \\frac{1}{\\sqrt{a}}$, NOT a negative number!'
          },
          explain: {
            bm: `Tanda negatif menyongsangkan pecahan: $${base}^{-1/2} = \\frac{1}{\\sqrt{${base}}} = \\frac{1}{${ans}}$.`,
            en: `A negative index takes the reciprocal: $${base}^{-1/2} = \\frac{1}{\\sqrt{${base}}} = \\frac{1}{${ans}}$.`
          },
          visual: { left: base, right: '-½', op: '^', out: '?', badge: 'a⁻ⁿ = 1/aⁿ' }
        };
      }
    },
    {
      title: { bm: 'Persamaan Eksponen', en: 'Exponential Equations' },
      generate(mode, rng) {
        const base = rng.pick([2, 3]);
        const k = rng.int(2, 4);
        const shift = mode === 'easy' ? 0 : rng.int(1, 2);
        const rhs = Math.pow(base, k);
        const ans = k - shift;
        const opts = numChoices(ans, 1, rng);
        return {
          chapId: 'f4-c4',
          errorCode: 'K',
          inputType: mode === 'hard' ? 'number' : 'choice',
          options: mode === 'hard' ? undefined : opts.options,
          answer: mode === 'hard' ? ans : opts.answer,
          tol: 0.05,
          prompt: {
            bm: `Selesaikan $${base}^{${shift ? 'x + ' + shift : 'x'}} = ${rhs}$.`,
            en: `Solve $${base}^{${shift ? 'x + ' + shift : 'x'}} = ${rhs}$.`
          },
          hint: {
            bm: `Tulis $${rhs}$ sebagai kuasa asas $${base}$.`,
            en: `Rewrite $${rhs}$ as a power of base $${base}$.`
          },
          explain: {
            bm: `$${rhs} = ${base}^{${k}}$. Samakan indeks: $${shift ? 'x + ' + shift : 'x'} = ${k} \\Rightarrow x = ${ans}$.`,
            en: `$${rhs} = ${base}^{${k}}$. Equate indices: $${shift ? 'x + ' + shift : 'x'} = ${k} \\Rightarrow x = ${ans}$.`
          },
          visual: { left: base + '^x', right: String(rhs), op: '=', out: 'x=?', badge: 'Match Base' }
        };
      }
    },
    {
      title: { bm: 'Ringkaskan Surd', en: 'Simplifying Surds' },
      generate(mode, rng) {
        const p = rng.pick([2, 3, 5]);
        const k = rng.int(2, 5);
        const n = k * k * p;
        const ch = makeChoices(`$${k}\\sqrt{${p}}$`, [`$${p}\\sqrt{${k}}$`, `$${k * 2}\\sqrt{${p}}$`, `$${k * p}$`], rng, 'bm');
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
            bm: `$\\sqrt{${n}} = \\sqrt{${k * k} \\times ${p}} = \\sqrt{${k * k}}\\sqrt{${p}} = ${k}\\sqrt{${p}}$.`,
            en: `$\\sqrt{${n}} = \\sqrt{${k * k} \\times ${p}} = \\sqrt{${k * k}}\\sqrt{${p}} = ${k}\\sqrt{${p}}$.`
          },
          visual: { left: '√' + n, right: '√' + (k * k), op: '÷', out: k + '√' + p, badge: 'Surd Lab' }
        };
      }
    },
    {
      title: { bm: 'Nisbahkan Konjugat', en: 'Conjugate Rationalization' },
      generate(mode, rng) {
        const a = rng.int(2, 4);
        const b = rng.pick([2, 3, 5]);
        const den = a * a - b;
        const ch = makeChoices(
          `$\\frac{${a} - \\sqrt{${b}}}{${den}}$`,
          [`$\\frac{${a} + \\sqrt{${b}}}{${den}}$`, `$\\frac{${a} - \\sqrt{${b}}}{${a * a + b}}$`, `$${a} - \\sqrt{${b}}$`],
          rng, 'bm'
        );
        return {
          chapId: 'f4-c4',
          errorCode: 'K',
          inputType: 'choice',
          options: ch.options,
          answer: ch.answer,
          prompt: {
            bm: `Nisbahkan penyebut bagi $\\frac{1}{${a} + \\sqrt{${b}}}$.`,
            en: `Rationalize the denominator of $\\frac{1}{${a} + \\sqrt{${b}}}$.`
          },
          hint: {
            bm: `Darab pengangka & penyebut dengan konjugat $${a} - \\sqrt{${b}}$.`,
            en: `Multiply top & bottom by the conjugate $${a} - \\sqrt{${b}}$.`
          },
          explain: {
            bm: `$(${a} + \\sqrt{${b}})(${a} - \\sqrt{${b}}) = ${a}^2 - ${b} = ${den}$. Jadi hasilnya $\\frac{${a} - \\sqrt{${b}}}{${den}}$.`,
            en: `$(${a} + \\sqrt{${b}})(${a} - \\sqrt{${b}}) = ${a}^2 - ${b} = ${den}$. Hence $\\frac{${a} - \\sqrt{${b}}}{${den}}$.`
          },
          visual: { left: a + '+√' + b, right: a + '-√' + b, op: '×', out: String(den), badge: 'Conjugate' }
        };
      }
    },
    {
      title: { bm: 'Hukum Log (+/-)', en: 'Log Laws (+/-)' },
      generate(mode, rng) {
        const b = rng.pick([2, 3, 5]);
        const p = rng.int(1, 3);
        const q = rng.int(1, 3);
        const add = rng.next() > 0.35;
        const ans = add ? p + q : p - q;
        const opts = numChoices(ans, 1, rng);
        return {
          chapId: 'f4-c4',
          errorCode: 'P',
          inputType: mode === 'hard' ? 'number' : 'choice',
          options: mode === 'hard' ? undefined : opts.options,
          answer: mode === 'hard' ? ans : opts.answer,
          tol: 0.05,
          prompt: {
            bm: `Nilaikan $\\log_{${b}} ${Math.pow(b, p)} ${add ? '+' : '-'} \\log_{${b}} ${Math.pow(b, q)}$.`,
            en: `Evaluate $\\log_{${b}} ${Math.pow(b, p)} ${add ? '+' : '-'} \\log_{${b}} ${Math.pow(b, q)}$.`
          },
          hint: {
            bm: add ? '$\\log M + \\log N = \\log(MN)$.' : '$\\log M - \\log N = \\log(M/N)$.',
            en: add ? '$\\log M + \\log N = \\log(MN)$.' : '$\\log M - \\log N = \\log(M/N)$.'
          },
          explain: {
            bm: `$\\log_{${b}} ${Math.pow(b, p)} = ${p}$ dan $\\log_{${b}} ${Math.pow(b, q)} = ${q}$, maka hasilnya $${p} ${add ? '+' : '-'} ${q} = ${ans}$.`,
            en: `$\\log_{${b}} ${Math.pow(b, p)} = ${p}$ and $\\log_{${b}} ${Math.pow(b, q)} = ${q}$, giving $${p} ${add ? '+' : '-'} ${q} = ${ans}$.`
          },
          visual: { left: 'log' + Math.pow(b, p), right: 'log' + Math.pow(b, q), op: add ? '+' : '−', out: '?', badge: 'Base ' + b }
        };
      }
    },
    {
      title: { bm: 'Tukar Asas Log', en: 'Change of Base' },
      generate(mode, rng) {
        const k = rng.int(2, 4);
        const m = rng.int(1, 3);
        const base = Math.pow(2, m);
        const arg = Math.pow(2, k);
        const ans = roundVal(k / m, 2);
        const opts = numChoices(ans, 0.5, rng);
        return {
          chapId: 'f4-c4',
          errorCode: 'K',
          inputType: mode === 'hard' ? 'number' : 'choice',
          options: mode === 'hard' ? undefined : opts.options,
          answer: mode === 'hard' ? ans : opts.answer,
          tol: 0.05,
          prompt: {
            bm: `Guna tukar asas untuk menilai $\\log_{${base}} ${arg}$ (2 t.p.).`,
            en: `Use change of base to evaluate $\\log_{${base}} ${arg}$ (2 d.p.).`
          },
          hint: {
            bm: `$\\log_{${base}} ${arg} = \\frac{\\log_2 ${arg}}{\\log_2 ${base}}$.`,
            en: `$\\log_{${base}} ${arg} = \\frac{\\log_2 ${arg}}{\\log_2 ${base}}$.`
          },
          explain: {
            bm: `$\\frac{\\log_2 ${arg}}{\\log_2 ${base}} = \\frac{${k}}{${m}} = ${ans}$.`,
            en: `$\\frac{\\log_2 ${arg}}{\\log_2 ${base}} = \\frac{${k}}{${m}} = ${ans}$.`
          },
          visual: { left: 'log₂' + arg, right: 'log₂' + base, op: '÷', out: '?', badge: 'Change Base' }
        };
      }
    },
    {
      title: { bm: 'JA: Sebutan Tn & d', en: 'AP: Term Tn & d' },
      generate(mode, rng) {
        const a = rng.int(2, 9);
        const d = rng.int(mode === 'easy' ? 2 : -4, 6, true);
        const n = rng.int(6, 12);
        const ans = a + (n - 1) * d;
        const bars = [a, a + d, a + 2 * d, a + 3 * d];
        const opts = numChoices(ans, Math.abs(d), rng);
        return {
          chapId: 'f4-c5',
          errorCode: 'K',
          inputType: mode === 'hard' ? 'number' : 'choice',
          options: mode === 'hard' ? undefined : opts.options,
          answer: mode === 'hard' ? ans : opts.answer,
          tol: 0.05,
          prompt: {
            bm: `Janjang Aritmetik: $${bars.join(', ')}, \\dots$. Cari sebutan ke-$${n}$ ($T_{${n}}$).`,
            en: `Arithmetic Progression: $${bars.join(', ')}, \\dots$. Find the $${n}$-th term ($T_{${n}}$).`
          },
          hint: {
            bm: `Guna $T_n = a + (n - 1)d$ dengan $d = ${d}$.`,
            en: `Use $T_n = a + (n - 1)d$ with $d = ${d}$.`
          },
          explain: {
            bm: `$T_{${n}} = ${a} + (${n} - 1)(${d}) = ${a} + ${(n - 1) * d} = ${ans}$.`,
            en: `$T_{${n}} = ${a} + (${n} - 1)(${d}) = ${a} + ${(n - 1) * d} = ${ans}$.`
          },
          visual: { kind: 'bars', bars, badge: 'AP: d = ' + d }
        };
      }
    },
    {
      title: { bm: 'JG: Sebutan Tn & r', en: 'GP: Term Tn & r' },
      generate(mode, rng) {
        const a = rng.int(2, 5);
        const r = rng.pick([2, 3]);
        const n = rng.int(4, 5);
        const ans = a * Math.pow(r, n - 1);
        const bars = [a, a * r, a * r * r, a * r * r * r];
        const opts = numChoices(ans, a * r, rng);
        return {
          chapId: 'f4-c5',
          errorCode: 'K',
          inputType: mode === 'hard' ? 'number' : 'choice',
          options: mode === 'hard' ? undefined : opts.options,
          answer: mode === 'hard' ? ans : opts.answer,
          tol: 0.05,
          prompt: {
            bm: `Janjang Geometri: $${bars.slice(0, 3).join(', ')}, \\dots$. Cari $T_{${n}}$.`,
            en: `Geometric Progression: $${bars.slice(0, 3).join(', ')}, \\dots$. Find $T_{${n}}$.`
          },
          hint: {
            bm: `Guna $T_n = ar^{n-1}$ dengan nisbah sepunya $r = ${r}$.`,
            en: `Use $T_n = ar^{n-1}$ with common ratio $r = ${r}$.`
          },
          explain: {
            bm: `$T_{${n}} = ${a}(${r})^{${n - 1}} = ${a} \\times ${Math.pow(r, n - 1)} = ${ans}$.`,
            en: `$T_{${n}} = ${a}(${r})^{${n - 1}} = ${a} \\times ${Math.pow(r, n - 1)} = ${ans}$.`
          },
          visual: { kind: 'bars', bars: bars.slice(0, 4), badge: 'GP: r = ' + r }
        };
      }
    },
    {
      title: { bm: 'Hasil Tambah Sn & S∞', en: 'Sum Sn & S∞' },
      generate(mode, rng) {
        const a = rng.pick([8, 12, 16, 20]);
        const r = 0.5;
        const ans = a / (1 - r);
        const bars = [a, a * 0.5, a * 0.25, a * 0.125];
        const opts = numChoices(ans, 4, rng);
        return {
          chapId: 'f4-c5',
          errorCode: 'K',
          inputType: mode === 'hard' ? 'number' : 'choice',
          options: mode === 'hard' ? undefined : opts.options,
          answer: mode === 'hard' ? ans : opts.answer,
          tol: 0.05,
          prompt: {
            bm: `Cari hasil tambah hingga ketakterhinggaan $S_{\\infty}$ bagi $${a} + ${a / 2} + ${a / 4} + \\dots$.`,
            en: `Find the sum to infinity $S_{\\infty}$ of $${a} + ${a / 2} + ${a / 4} + \\dots$.`
          },
          hint: {
            bm: 'Oleh sebab $|r| = 0.5 < 1$, guna $S_{\\infty} = \\frac{a}{1 - r}$.',
            en: 'Since $|r| = 0.5 < 1$, use $S_{\\infty} = \\frac{a}{1 - r}$.'
          },
          explain: {
            bm: `$S_{\\infty} = \\frac{${a}}{1 - 0.5} = \\frac{${a}}{0.5} = ${ans}$.`,
            en: `$S_{\\infty} = \\frac{${a}}{1 - 0.5} = \\frac{${a}}{0.5} = ${ans}$.`
          },
          visual: { kind: 'bars', bars, badge: 'S∞ = a/(1-r)' }
        };
      }
    },
    {
      title: { bm: 'BOS: Indeks Gubahan & Berantai', en: 'BOSS: Composite & Chained Index' },
      generate(mode, rng) {
        const I1 = rng.pick([110, 120, 130]);
        const I2 = rng.pick([115, 125, 140]);
        const w1 = rng.int(2, 4);
        const w2 = 5 - w1;
        const ans = roundVal((I1 * w1 + I2 * w2) / (w1 + w2), 1);
        const opts = numChoices(ans, 2, rng);
        return {
          chapId: 'f4-c10',
          errorCode: 'K',
          inputType: mode === 'easy' ? 'choice' : 'number',
          options: mode === 'easy' ? opts.options : undefined,
          answer: mode === 'easy' ? opts.answer : ans,
          tol: 0.2,
          prompt: {
            bm: `BOS: Indeks harga dua bahan ialah $${I1}$ (pemberat $${w1}$) dan $${I2}$ (pemberat $${w2}$). Kira indeks gubahan $\\bar{I}$.`,
            en: `BOSS: Two items have price indices $${I1}$ (weight $${w1}$) and $${I2}$ (weight $${w2}$). Compute the composite index $\\bar{I}$.`
          },
          hint: {
            bm: 'Guna $\\bar{I} = \\frac{\\sum W_i I_i}{\\sum W_i}$.',
            en: 'Use $\\bar{I} = \\frac{\\sum W_i I_i}{\\sum W_i}$.'
          },
          explain: {
            bm: `$\\bar{I} = \\frac{${I1}(${w1}) + ${I2}(${w2})}{${w1 + w2}} = \\frac{${I1 * w1 + I2 * w2}}{${w1 + w2}} = ${ans}$.`,
            en: `$\\bar{I} = \\frac{${I1}(${w1}) + ${I2}(${w2})}{${w1 + w2}} = \\frac{${I1 * w1 + I2 * w2}}{${w1 + w2}} = ${ans}$.`
          },
          visual: { kind: 'bars', bars: [I1, I2, ans], labels: ['I₁', 'I₂', 'Ī'], badge: 'BOSS: Ī' }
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
    title: { bm: 'Alkimia Indeks & Log', en: 'Index, Surd & Log Alchemy' },
    subtitle: { bm: 'Indeks, surd, logaritma, janjang & nombor indeks.', en: 'Indices, surds, logs, progressions & index numbers.' },
    levels: logLevels,
    drawScene: drawLogAlchemy
  });
})(window.AddMathApp);
