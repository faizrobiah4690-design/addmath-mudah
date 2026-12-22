/**
 * AddMath Mudah — Games Pack B (Games 4–7)
 * 4. vector-navigator  (Form 4: f4-c6, f4-c7, f4-c8, f4-c9)
 * 5. trig-wave-studio  (Form 5: f5-c1, f5-c6)
 * 6. calculus-coaster  (Form 5: f5-c2, f5-c3, f5-c8)
 * 7. prob-strategist   (Form 5: f5-c4, f5-c5, f5-c7)
 */
window.AddMathApp = window.AddMathApp || {};

(function (App) {
  'use strict';

  const G = App.games;
  if (!G || typeof G.register !== 'function') return;
  const { makeChoices, numChoices, roundVal, draw } = G._util;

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

  // =========================================================================
  // GAME 4: vector-navigator (Form 4, f4-c6, f4-c7, f4-c8, f4-c9)
  // =========================================================================
  function drawVectorRadar(ctx, w, h, s, lang, isDark) {
    const pal = draw.palette(isDark);
    ctx.fillStyle = isDark ? '#07111f' : '#f4f8f7';
    ctx.fillRect(0, 0, w, h);

    const ox = w * 0.5;
    const oy = h * 0.55;
    const sc = Math.min(w, h) / 14;
    const v = s.visual || {};
    const t = s.t || 0;

    // Radar concentric rings
    ctx.save();
    ctx.strokeStyle = isDark ? 'rgba(45,212,191,0.14)' : 'rgba(15,118,110,0.12)';
    ctx.lineWidth = 1;
    for (let r = 1; r <= 3; r++) {
      ctx.beginPath();
      ctx.arc(ox, oy, r * sc * 2, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Rotating sweep arm
    const sweepAng = t * 1.1;
    ctx.strokeStyle = isDark ? 'rgba(45,212,191,0.38)' : 'rgba(15,118,110,0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.lineTo(ox + Math.cos(sweepAng) * sc * 6, oy + Math.sin(sweepAng) * sc * 6);
    ctx.stroke();
    ctx.restore();

    draw.grid(ctx, w, h, ox, oy, sc, pal.grid);
    draw.axes(ctx, w, h, ox, oy, pal.axis);

    const toX = (x) => ox + x * sc;
    const toY = (y) => oy - y * sc;

    if (v.kind === 'poly' && Array.isArray(v.pts)) {
      ctx.save();
      ctx.fillStyle = isDark ? 'rgba(45,212,191,0.2)' : 'rgba(15,118,110,0.16)';
      ctx.strokeStyle = pal.teal;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      v.pts.forEach((p, i) => {
        if (i === 0) ctx.moveTo(toX(p[0]), toY(p[1]));
        else ctx.lineTo(toX(p[0]), toY(p[1]));
      });
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      v.pts.forEach((p, i) => {
        ctx.fillStyle = pal.amber;
        ctx.beginPath();
        ctx.arc(toX(p[0]), toY(p[1]), 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = pal.text;
        ctx.font = '700 11px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.fillText(String.fromCharCode(65 + i), toX(p[0]) + 7, toY(p[1]) - 6);
      });
      ctx.restore();
    } else if (v.kind === 'vec' && v.vec) {
      const [vx, vy] = v.vec;
      draw.arrow(ctx, toX(0), toY(0), toX(vx), toY(vy), pal.teal, 3);
      if (v.vec2) {
        const [wx, wy] = v.vec2;
        draw.arrow(ctx, toX(vx), toY(vy), toX(vx + wx), toY(vy + wy), pal.amber, 2.5);
        draw.arrow(ctx, toX(0), toY(0), toX(vx + wx), toY(vy + wy), pal.emerald, 2.2);
      }
      ctx.save();
      ctx.fillStyle = pal.primary;
      ctx.beginPath();
      const dx = toX(v.vec2 ? vx + v.vec2[0] : vx);
      const dy = toY(v.vec2 ? vy + v.vec2[1] : vy);
      ctx.arc(dx, dy, 6 + Math.sin(t * 5) * 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (v.kind === 'tri') {
      const A = [w * 0.25, h * 0.72];
      const B = [w * 0.75, h * 0.72];
      const C = [w * 0.56, h * 0.25];
      ctx.save();
      ctx.fillStyle = isDark ? 'rgba(96,165,250,0.16)' : 'rgba(29,78,216,0.1)';
      ctx.strokeStyle = pal.primary;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(A[0], A[1]);
      ctx.lineTo(B[0], B[1]);
      ctx.lineTo(C[0], C[1]);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = pal.text;
      ctx.font = '800 12px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(v.la || 'a', (B[0] + C[0]) / 2 + 8, (B[1] + C[1]) / 2);
      ctx.fillText(v.lb || 'b', (A[0] + C[0]) / 2 - 22, (A[1] + C[1]) / 2);
      ctx.fillText(v.lc || 'c', (A[0] + B[0]) / 2, A[1] + 18);
      ctx.restore();
    } else if (v.p1 && v.p2) {
      const [x1, y1] = v.p1;
      const [x2, y2] = v.p2;
      ctx.save();
      ctx.strokeStyle = pal.primary;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(toX(x1), toY(y1));
      ctx.lineTo(toX(x2), toY(y2));
      ctx.stroke();
      [[x1, y1, 'A'], [x2, y2, 'B']].forEach(([px, py, lbl]) => {
        ctx.fillStyle = pal.emerald;
        ctx.beginPath();
        ctx.arc(toX(px), toY(py), 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = pal.text;
        ctx.font = '800 12px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.fillText(lbl + '(' + px + ',' + py + ')', toX(px) + 8, toY(py) - 8);
      });
      if (v.circle) {
        ctx.strokeStyle = pal.amber;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.arc(toX(0), toY(0), v.circle * sc, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();
    }

    draw.badge(ctx, v.badge || 'RADAR GRID', 14, 14, pal.card, pal.text);
  }

  const vectorLevels = [
    {
      title: { bm: 'Kecerunan & Jarak', en: 'Gradient & Distance' },
      generate(mode, rng) {
        const dx = rng.pick([3, 4]);
        const dy = dx === 3 ? 4 : 3;
        const x1 = -1;
        const y1 = -1;
        const x2 = x1 + dx;
        const y2 = y1 + dy;
        const askDist = rng.next() > 0.45;
        const ans = askDist ? 5 : roundVal(dy / dx, 2);
        const opts = numChoices(ans, askDist ? 1 : 0.25, rng);
        return {
          chapId: 'f4-c7',
          errorCode: 'K',
          inputType: mode === 'hard' ? 'number' : 'choice',
          options: mode === 'hard' ? undefined : opts.options,
          answer: mode === 'hard' ? ans : opts.answer,
          tol: 0.05,
          prompt: {
            bm: `Diberi $A(${x1}, ${y1})$ dan $B(${x2}, ${y2})$. Kira ${askDist ? 'jarak $AB$' : 'kecerunan $AB$ (2 t.p.)'}.`,
            en: `Given $A(${x1}, ${y1})$ and $B(${x2}, ${y2})$. Calculate the ${askDist ? 'distance $AB$' : 'gradient of $AB$ (2 d.p.)'}.`
          },
          hint: {
            bm: askDist ? 'Guna $\\sqrt{(x_2-x_1)^2 + (y_2-y_1)^2}$.' : 'Guna $m = \\frac{y_2-y_1}{x_2-x_1}$.',
            en: askDist ? 'Use $\\sqrt{(x_2-x_1)^2 + (y_2-y_1)^2}$.' : 'Use $m = \\frac{y_2-y_1}{x_2-x_1}$.'
          },
          explain: {
            bm: askDist ? `$AB = \\sqrt{${dx}^2 + ${dy}^2} = \\sqrt{25} = 5$.` : `$m = \\frac{${y2} - (${y1})}{${x2} - (${x1})} = \\frac{${dy}}{${dx}} = ${ans}$.`,
            en: askDist ? `$AB = \\sqrt{${dx}^2 + ${dy}^2} = \\sqrt{25} = 5$.` : `$m = \\frac{${y2} - (${y1})}{${x2} - (${x1})} = \\frac{${dy}}{${dx}} = ${ans}$.`
          },
          visual: { p1: [x1, y1], p2: [x2, y2], badge: askDist ? 'Distance AB' : 'Gradient m' }
        };
      }
    },
    {
      title: { bm: 'Titik Tengah & Nisbah m:n', en: 'Midpoint & m:n Ratio' },
      generate(mode, rng) {
        const x1 = -2, y1 = 0, x2 = 4, y2 = 3;
        const px = mode === 'easy' ? 1 : 0; // midpoint or 1:2 ratio
        const py = mode === 'easy' ? 1.5 : 1;
        const ch = makeChoices(
          `$(${px}, ${py})$`,
          [`$(${px + 1}, ${py})$`, `$(${py}, ${px})$`, `$(${px - 1}, ${py + 1})$`],
          rng, 'bm'
        );
        return {
          chapId: 'f4-c7',
          errorCode: 'K',
          inputType: 'choice',
          options: ch.options,
          answer: ch.answer,
          prompt: {
            bm: mode === 'easy'
              ? `Cari titik tengah bagi $A(${x1}, ${y1})$ dan $B(${x2}, ${y2})$.`
              : `Titik $P$ membahagi $A(${x1}, ${y1})$ dan $B(${x2}, ${y2})$ dalam nisbah $AP:PB = 1:2$. Cari $P$.`,
            en: mode === 'easy'
              ? `Find the midpoint of $A(${x1}, ${y1})$ and $B(${x2}, ${y2})$.`
              : `Point $P$ divides $A(${x1}, ${y1})$ and $B(${x2}, ${y2})$ in the ratio $AP:PB = 1:2$. Find $P$.`
          },
          hint: {
            bm: mode === 'easy' ? 'Purata koordinat $x$ dan $y$.' : 'Guna $P = \\frac{2A + 1B}{1 + 2}$ (darab silang!).',
            en: mode === 'easy' ? 'Average the $x$ and $y$ coordinates.' : 'Use $P = \\frac{2A + 1B}{1 + 2}$ (cross-multiply weights!).'
          },
          explain: {
            bm: mode === 'easy'
              ? `$M = (\\frac{${x1}+${x2}}{2}, \\frac{${y1}+${y2}}{2}) = (1, 1.5)$.`
              : `$P = (\\frac{2(-2)+1(4)}{3}, \\frac{2(0)+1(3)}{3}) = (0, 1)$.`,
            en: mode === 'easy'
              ? `$M = (\\frac{${x1}+${x2}}{2}, \\frac{${y1}+${y2}}{2}) = (1, 1.5)$.`
              : `$P = (\\frac{2(-2)+1(4)}{3}, \\frac{2(0)+1(3)}{3}) = (0, 1)$.`
          },
          visual: { p1: [x1, y1], p2: [x2, y2], badge: mode === 'easy' ? 'Midpoint' : 'Ratio 1:2' }
        };
      }
    },
    {
      title: { bm: 'Selari lwn Serenjang', en: 'Parallel vs Perpendicular' },
      generate(mode, rng) {
        const m1 = rng.pick([2, 4, -2, 0.5]);
        const ans = roundVal(-1 / m1, 2);
        const opts = numChoices(ans, 0.5, rng);
        return {
          chapId: 'f4-c7',
          errorCode: 'P',
          inputType: mode === 'hard' ? 'number' : 'choice',
          options: mode === 'hard' ? undefined : opts.options,
          answer: mode === 'hard' ? ans : opts.answer,
          tol: 0.05,
          prompt: {
            bm: `Garis $L_1$ mempunyai kecerunan $m_1 = ${m1}$. Apakah kecerunan $m_2$ yang **serenjang** dengan $L_1$?`,
            en: `Line $L_1$ has gradient $m_1 = ${m1}$. What gradient $m_2$ is **perpendicular** to $L_1$?`
          },
          hint: {
            bm: 'Syarat serenjang: $m_1 \\cdot m_2 = -1$.',
            en: 'Perpendicular condition: $m_1 \\cdot m_2 = -1$.'
          },
          explain: {
            bm: `$m_2 = -\\frac{1}{m_1} = -\\frac{1}{${m1}} = ${ans}$.`,
            en: `$m_2 = -\\frac{1}{m_1} = -\\frac{1}{${m1}} = ${ans}$.`
          },
          visual: { p1: [-2, -2 * Math.min(1.5, Math.abs(m1))], p2: [2, 2 * Math.min(1.5, Math.abs(m1))], badge: 'm₁m₂ = -1' }
        };
      }
    },
    {
      title: { bm: 'Luas Tali Kasut (Shoelace)', en: 'Shoelace Area' },
      generate(mode, rng) {
        const b = rng.int(4, 6);
        const hT = rng.int(3, 5);
        const ans = roundVal(0.5 * b * hT, 1);
        const opts = numChoices(ans, 2, rng);
        return {
          chapId: 'f4-c7',
          errorCode: 'K',
          inputType: mode === 'hard' ? 'number' : 'choice',
          options: mode === 'hard' ? undefined : opts.options,
          answer: mode === 'hard' ? ans : opts.answer,
          tol: 0.1,
          prompt: {
            bm: `Cari luas segi tiga dengan bucu $(0, 0)$, $(${b}, 0)$ dan $(1, ${hT})$.`,
            en: `Find the area of the triangle with vertices $(0, 0)$, $(${b}, 0)$, and $(1, ${hT})$.`
          },
          hint: {
            bm: 'Guna rumus tali kasut $\\frac{1}{2}|x_1y_2 + \\dots|$ atau $\\frac{1}{2} \\times \\text{tapak} \\times \\text{tinggi}$.',
            en: 'Use the shoelace formula $\\frac{1}{2}|x_1y_2 + \\dots|$ or $\\frac{1}{2} \\times \\text{base} \\times \\text{height}$.'
          },
          explain: {
            bm: `Luas $= \\frac{1}{2}|${b} \\times ${hT}| = ${ans}$ unit$^2$.`,
            en: `Area $= \\frac{1}{2}|${b} \\times ${hT}| = ${ans}$ units$^2$.`
          },
          visual: { kind: 'poly', pts: [[0, 0], [b - 2, 0], [-1, hT - 1]], badge: 'Shoelace Area' }
        };
      }
    },
    {
      title: { bm: 'Lokus Bulatan & Pembahagi', en: 'Circle & Bisector Locus' },
      generate(mode, rng) {
        const r = rng.int(2, 5);
        const r2 = r * r;
        const ch = makeChoices(
          `$x^2 + y^2 = ${r2}$`,
          [`$x^2 + y^2 = ${r}$`, `$x^2 - y^2 = ${r2}$`, `$x + y = ${r}$`],
          rng, 'bm'
        );
        return {
          chapId: 'f4-c7',
          errorCode: 'P',
          inputType: 'choice',
          options: ch.options,
          answer: ch.answer,
          prompt: {
            bm: `Titik $P(x, y)$ sentiasa berjarak $${r}$ unit dari asalan $(0, 0)$. Pilih persamaan lokus $P$.`,
            en: `Point $P(x, y)$ stays at distance $${r}$ units from the origin $(0, 0)$. Choose the locus equation of $P$.`
          },
          hint: {
            bm: 'Guna $\\sqrt{x^2 + y^2} = r$, kemudian kuasa duakan kedua-dua belah.',
            en: 'Use $\\sqrt{x^2 + y^2} = r$, then square both sides.'
          },
          explain: {
            bm: `Jarak tetap dari satu titik menghasilkan bulatan: $x^2 + y^2 = ${r}^2 = ${r2}$.`,
            en: `A fixed distance from one point forms a circle: $x^2 + y^2 = ${r}^2 = ${r2}$.`
          },
          visual: { p1: [0, 0], p2: [r, 0], circle: Math.min(r, 3.8), badge: 'Locus r = ' + r }
        };
      }
    },
    {
      title: { bm: 'Hukum Linear Y = mX + C', en: 'Linear Law Y = mX + C' },
      generate(mode, rng) {
        const m = rng.int(2, 5);
        const c = rng.int(1, 6);
        const ans = m;
        const opts = numChoices(ans, 1, rng);
        return {
          chapId: 'f4-c6',
          errorCode: 'P',
          inputType: mode === 'hard' ? 'number' : 'choice',
          options: mode === 'hard' ? undefined : opts.options,
          answer: mode === 'hard' ? ans : opts.answer,
          tol: 0.05,
          prompt: {
            bm: `Hubungan $y = ${m}x^2 + ${c}$ diplot sebagai $Y = y$ melawan $X = x^2$. Apakah kecerunan graf garis lurus?`,
            en: `The relation $y = ${m}x^2 + ${c}$ is plotted as $Y = y$ against $X = x^2$. What is the straight-line gradient?`
          },
          hint: {
            bm: 'Bandingkan terus dengan $Y = mX + C$.',
            en: 'Compare directly with $Y = mX + C$.'
          },
          explain: {
            bm: `Dengan $Y = y$ dan $X = x^2$, persamaan menjadi $Y = ${m}X + ${c}$, maka kecerunan $m = ${m}$.`,
            en: `With $Y = y$ and $X = x^2$, the equation is $Y = ${m}X + ${c}$, so gradient $m = ${m}$.`
          },
          visual: { p1: [-3, -2], p2: [3, 3], badge: 'Y = mX + C' }
        };
      }
    },
    {
      title: { bm: 'Magnitud Vektor |v|', en: 'Vector Magnitude |v|' },
      generate(mode, rng) {
        const pair = rng.pick([[3, 4, 5], [6, 8, 10], [5, 12, 13]]);
        const [vx, vy, mag] = pair;
        const opts = numChoices(mag, 1, rng);
        return {
          chapId: 'f4-c8',
          errorCode: 'K',
          inputType: mode === 'hard' ? 'number' : 'choice',
          options: mode === 'hard' ? undefined : opts.options,
          answer: mode === 'hard' ? mag : opts.answer,
          tol: 0.05,
          prompt: {
            bm: `Hitung magnitud vektor $\\mathbf{v} = ${vx}\\mathbf{i} + ${vy}\\mathbf{j}$.`,
            en: `Calculate the magnitude of vector $\\mathbf{v} = ${vx}\\mathbf{i} + ${vy}\\mathbf{j}$.`
          },
          hint: {
            bm: 'Guna $|\\mathbf{v}| = \\sqrt{x^2 + y^2}$.',
            en: 'Use $|\\mathbf{v}| = \\sqrt{x^2 + y^2}$.'
          },
          explain: {
            bm: `$|\\mathbf{v}| = \\sqrt{${vx}^2 + ${vy}^2} = \\sqrt{${vx * vx + vy * vy}} = ${mag}$.`,
            en: `$|\\mathbf{v}| = \\sqrt{${vx}^2 + ${vy}^2} = \\sqrt{${vx * vx + vy * vy}} = ${mag}$.`
          },
          visual: { kind: 'vec', vec: [Math.min(vx, 4), Math.min(vy, 4)], badge: '|v| = ?' }
        };
      }
    },
    {
      title: { bm: 'Tambah / Tolak Vektor', en: 'Vector Add / Subtract' },
      generate(mode, rng) {
        const ax = rng.int(1, 4), ay = rng.int(-2, 3);
        const bx = rng.int(-2, 3), by = rng.int(1, 4);
        const rx = ax + bx, ry = ay + by;
        const ch = makeChoices(
          `$(${rx}, ${ry})$`,
          [`$(${ax - bx}, ${ay - by})$`, `$(${ry}, ${rx})$`, `$(${rx + 1}, ${ry})$`],
          rng, 'bm'
        );
        return {
          chapId: 'f4-c8',
          errorCode: 'J',
          inputType: 'choice',
          options: ch.options,
          answer: ch.answer,
          prompt: {
            bm: `Jika $\\mathbf{a} = \\binom{${ax}}{${ay}}$ dan $\\mathbf{b} = \\binom{${bx}}{${by}}$, cari vektor paduan $\\mathbf{a} + \\mathbf{b}$.`,
            en: `If $\\mathbf{a} = \\binom{${ax}}{${ay}}$ and $\\mathbf{b} = \\binom{${bx}}{${by}}$, find the resultant $\\mathbf{a} + \\mathbf{b}$.`
          },
          hint: {
            bm: 'Tambah komponen-$x$ dengan $x$, dan komponen-$y$ dengan $y$.',
            en: 'Add the $x$-components together, and the $y$-components together.'
          },
          explain: {
            bm: `$\\binom{${ax}+(${bx})}{${ay}+(${by})} = \\binom{${rx}}{${ry}}$.`,
            en: `$\\binom{${ax}+(${bx})}{${ay}+(${by})} = \\binom{${rx}}{${ry}}$.`
          },
          visual: { kind: 'vec', vec: [ax * 0.7, ay * 0.7], vec2: [bx * 0.7, by * 0.7], badge: 'a + b' }
        };
      }
    },
    {
      title: { bm: 'Vektor Selari / Segaris', en: 'Parallel / Collinear Vectors' },
      generate(mode, rng) {
        const k = rng.int(2, 4);
        const ax = 2, ay = 3;
        const bx = k * ax;
        const ans = k * ay;
        const opts = numChoices(ans, 2, rng);
        return {
          chapId: 'f4-c8',
          errorCode: 'K',
          inputType: mode === 'hard' ? 'number' : 'choice',
          options: mode === 'hard' ? undefined : opts.options,
          answer: mode === 'hard' ? ans : opts.answer,
          tol: 0.05,
          prompt: {
            bm: `Vektor $\\mathbf{a} = \\binom{${ax}}{${ay}}$ **selari** dengan $\\mathbf{b} = \\binom{${bx}}{p}$. Cari nilai $p$.`,
            en: `Vector $\\mathbf{a} = \\binom{${ax}}{${ay}}$ is **parallel** to $\\mathbf{b} = \\binom{${bx}}{p}$. Find $p$.`
          },
          hint: {
            bm: 'Vektor selari bermaksud $\\mathbf{b} = k\\mathbf{a}$ dengan faktor skala $k$ yang sama.',
            en: 'Parallel vectors satisfy $\\mathbf{b} = k\\mathbf{a}$ with the same scale factor $k$.'
          },
          explain: {
            bm: `Dari $${bx} = k(${ax})$, dapat $k = ${k}$. Maka $p = ${k}(${ay}) = ${ans}$.`,
            en: `From $${bx} = k(${ax})$, we get $k = ${k}$. Thus $p = ${k}(${ay}) = ${ans}$.`
          },
          visual: { kind: 'vec', vec: [1.5, 2.2], vec2: [1.5, 2.2], badge: 'b = ka' }
        };
      }
    },
    {
      title: { bm: 'Petua Sinus & Kosinus', en: 'Sine & Cosine Rules' },
      generate(mode, rng) {
        const a = rng.int(5, 8);
        const b = a;
        const ans = a;
        const opts = numChoices(ans, 1, rng);
        return {
          chapId: 'f4-c9',
          errorCode: 'K',
          inputType: mode === 'hard' ? 'number' : 'choice',
          options: mode === 'hard' ? undefined : opts.options,
          answer: mode === 'hard' ? ans : opts.answer,
          tol: 0.1,
          prompt: {
            bm: `Dalam segi tiga dengan sisi $a = ${a}$, $b = ${b}$ dan sudut apitan $C = 60^{\\circ}$, kira panjang sisi $c$.`,
            en: `In a triangle with sides $a = ${a}$, $b = ${b}$ and included angle $C = 60^{\\circ}$, find side $c$.`
          },
          hint: {
            bm: 'Guna Petua Kosinus: $c^2 = a^2 + b^2 - 2ab\\cos C$, di mana $\\cos 60^\\circ = 0.5$.',
            en: 'Use the Cosine Rule: $c^2 = a^2 + b^2 - 2ab\\cos C$, where $\\cos 60^\\circ = 0.5$.'
          },
          explain: {
            bm: `$c^2 = ${a}^2 + ${b}^2 - 2(${a})(${b})(0.5) = ${a * a} \\Rightarrow c = ${ans}$.`,
            en: `$c^2 = ${a}^2 + ${b}^2 - 2(${a})(${b})(0.5) = ${a * a} \\Rightarrow c = ${ans}$.`
          },
          visual: { kind: 'tri', la: 'a=' + a, lb: 'b=' + b, lc: 'c=?', badge: 'Cosine Rule' }
        };
      }
    },
    {
      title: { bm: 'BOS: Misi Penyelamat Radar', en: 'BOSS: Radar Rescue Mission' },
      generate(mode, rng) {
        const ax = 1, ay = 2;
        const bx = 4, by = 6;
        const ans = 5;
        const opts = numChoices(ans, 1, rng);
        return {
          chapId: 'f4-c8',
          errorCode: 'K',
          inputType: mode === 'easy' ? 'choice' : 'number',
          options: mode === 'easy' ? opts.options : undefined,
          answer: mode === 'easy' ? opts.answer : ans,
          tol: 0.05,
          prompt: {
            bm: `BOS: Dron di $A(${ax}, ${ay})$ bergerak ke mangsa di $B(${bx}, ${by})$. Hitung jarak terpendek $|\\overrightarrow{AB}|$.`,
            en: `BOSS: A drone at $A(${ax}, ${ay})$ flies to rescue target $B(${bx}, ${by})$. Compute the shortest distance $|\\overrightarrow{AB}|$.`
          },
          hint: {
            bm: 'Kira $\\overrightarrow{AB} = B - A$ dahulu, kemudian ambil magnitudnya.',
            en: 'Compute $\\overrightarrow{AB} = B - A$ first, then take its magnitude.'
          },
          explain: {
            bm: `$\\overrightarrow{AB} = \\binom{${bx - ax}}{${by - ay}} = \\binom{3}{4}$, maka $|\\overrightarrow{AB}| = \\sqrt{3^2 + 4^2} = 5$.`,
            en: `$\\overrightarrow{AB} = \\binom{${bx - ax}}{${by - ay}} = \\binom{3}{4}$, so $|\\overrightarrow{AB}| = \\sqrt{3^2 + 4^2} = 5$.`
          },
          visual: { kind: 'vec', vec: [3, 4], badge: 'BOSS: RESCUE' }
        };
      }
    }
  ];

  G.register({
    id: 'vector-navigator',
    form: 4,
    chapIds: ['f4-c6', 'f4-c7', 'f4-c8', 'f4-c9'],
    icon: '🧭',
    color: '#0f766e',
    title: { bm: 'Navigator Vektor & Koordinat', en: 'Vector & Coordinate Navigator' },
    subtitle: { bm: 'Geometri koordinat, hukum linear, vektor & segi tiga.', en: 'Coordinate geometry, linear law, vectors & triangles.' },
    levels: vectorLevels,
    drawScene: drawVectorRadar
  });

  // =========================================================================
  // GAME 5: trig-wave-studio (Form 5, f5-c1, f5-c6)
  // =========================================================================
  function drawTrigStudio(ctx, w, h, s, lang, isDark) {
    const pal = draw.palette(isDark);
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, w, h);

    const v = s.visual || {};
    const t = s.t || 0;
    const cx = w * 0.24;
    const cy = h * 0.54;
    const r = Math.min(w * 0.16, h * 0.34);

    // Unit Circle on left
    ctx.save();
    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    // Axes inside circle
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - r - 12, cy);
    ctx.lineTo(cx + r + 12, cy);
    ctx.moveTo(cx, cy - r - 12);
    ctx.lineTo(cx, cy + r + 12);
    ctx.stroke();

    // ASTC Labels
    ctx.fillStyle = pal.muted;
    ctx.font = '800 11px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('A', cx + r * 0.45, cy - r * 0.35);
    ctx.fillText('S', cx - r * 0.45, cy - r * 0.35);
    ctx.fillText('T', cx - r * 0.45, cy + r * 0.45);
    ctx.fillText('C', cx + r * 0.45, cy + r * 0.45);

    const theta = v.theta !== undefined ? v.theta : t * 1.1;
    if (v.sector) {
      ctx.fillStyle = isDark ? 'rgba(251,191,36,0.28)' : 'rgba(180,83,9,0.2)';
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, 0, -theta, true);
      ctx.closePath();
      ctx.fill();
    }
    const px = cx + Math.cos(theta) * r;
    const py = cy - Math.sin(theta) * r;
    ctx.strokeStyle = pal.primary;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(px, py);
    ctx.stroke();
    ctx.fillStyle = pal.amber;
    ctx.beginPath();
    ctx.arc(px, py, 5.5, 0, Math.PI * 2);
    ctx.fill();

    // Oscilloscope Wave on right
    const wx0 = w * 0.46;
    const ww = w * 0.48;
    const ampVal = (s.round?.inputType === 'slider' && v.sliderTarget === 'amp') ? s.sliderValue : (v.amp || 1);
    const freq = v.freq || 1;
    const shift = v.shift || 0;
    const absWave = Boolean(v.absWave);

    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    ctx.strokeRect(wx0, 32, ww, h - 64);
    ctx.strokeStyle = pal.axis;
    ctx.beginPath();
    ctx.moveTo(wx0, cy);
    ctx.lineTo(wx0 + ww, cy);
    ctx.stroke();

    const yScale = Math.min(r * 0.42, (h - 90) / 7);
    ctx.strokeStyle = pal.teal;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    for (let i = 0; i <= 80; i++) {
      const u = i / 80;
      const x = wx0 + u * ww;
      let yv = ampVal * Math.sin(u * Math.PI * 2 * freq + t * 0.9) + shift;
      if (absWave) yv = Math.abs(yv);
      const y = cy - yv * yScale;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
    draw.badge(ctx, v.badge || 'TRIG STUDIO', 14, 14, pal.card, pal.text);
  }

  const trigLevels = [
    {
      title: { bm: 'Darjah ↔ Radian', en: 'Degrees ↔ Radians' },
      generate(mode, rng) {
        const pair = rng.pick([[90, '$\\frac{\\pi}{2}$'], [180, '$\\pi$'], [60, '$\\frac{\\pi}{3}$'], [45, '$\\frac{\\pi}{4}$'], [30, '$\\frac{\\pi}{6}$']]);
        const [deg, radTex] = pair;
        const ch = makeChoices(radTex, ['$\\frac{\\pi}{5}$', '$2\\pi$', '$\\frac{3\\pi}{2}$'], rng, 'bm');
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
            bm: `$${deg}^\\circ \\times \\frac{\\pi}{180^\\circ} = ${radTex.replace(/\$/g, '')}$ rad.`,
            en: `$${deg}^\\circ \\times \\frac{\\pi}{180^\\circ} = ${radTex.replace(/\$/g, '')}$ rad.`
          },
          visual: { theta: (deg * Math.PI) / 180, sector: true, badge: deg + '° → rad' }
        };
      }
    },
    {
      title: { bm: 'Panjang Lengkok s = rθ', en: 'Arc Length s = rθ' },
      generate(mode, rng) {
        const r = rng.int(4, 10);
        const th = rng.pick([0.5, 1, 1.5, 2]);
        const ans = roundVal(r * th, 2);
        const opts = numChoices(ans, 2, rng);
        return {
          chapId: 'f5-c1',
          errorCode: 'K',
          inputType: mode === 'hard' ? 'number' : 'choice',
          options: mode === 'hard' ? undefined : opts.options,
          answer: mode === 'hard' ? ans : opts.answer,
          tol: 0.05,
          prompt: {
            bm: `Bulatan berjejari $r = ${r}$ cm mempunyai sudut $\\theta = ${th}$ rad. Kira panjang lengkok $s$.`,
            en: `A circle of radius $r = ${r}$ cm subtends angle $\\theta = ${th}$ rad. Find arc length $s$.`
          },
          hint: {
            bm: 'Guna $s = r\\theta$ (pastikan $\\theta$ dalam radian).',
            en: 'Use $s = r\\theta$ (make sure $\\theta$ is in radians).'
          },
          explain: {
            bm: `$s = ${r} \\times ${th} = ${ans}$ cm.`,
            en: `$s = ${r} \\times ${th} = ${ans}$ cm.`
          },
          visual: { theta: th, sector: true, badge: 's = rθ' }
        };
      }
    },
    {
      title: { bm: 'Luas Sektor ½r²θ', en: 'Sector Area ½r²θ' },
      generate(mode, rng) {
        const r = rng.pick([4, 6, 8]);
        const th = rng.pick([0.5, 1, 1.5]);
        const ans = roundVal(0.5 * r * r * th, 2);
        const opts = numChoices(ans, 4, rng);
        return {
          chapId: 'f5-c1',
          errorCode: 'K',
          inputType: mode === 'hard' ? 'number' : 'choice',
          options: mode === 'hard' ? undefined : opts.options,
          answer: mode === 'hard' ? ans : opts.answer,
          tol: 0.1,
          prompt: {
            bm: `Cari luas sektor bagi $r = ${r}$ cm dan $\\theta = ${th}$ rad.`,
            en: `Find the sector area for $r = ${r}$ cm and $\\theta = ${th}$ rad.`
          },
          hint: {
            bm: 'Guna $A = \\frac{1}{2}r^2\\theta$ (jangan lupa kuasa dua pada $r$!).',
            en: 'Use $A = \\frac{1}{2}r^2\\theta$ (do not forget to square $r$!).'
          },
          explain: {
            bm: `$A = \\frac{1}{2}(${r}^2)(${th}) = ${ans}$ cm$^2$.`,
            en: `$A = \\frac{1}{2}(${r}^2)(${th}) = ${ans}$ cm$^2$.`
          },
          visual: { theta: th, sector: true, badge: 'A = ½r²θ' }
        };
      }
    },
    {
      title: { bm: 'Tembereng Bulatan', en: 'Circular Segment' },
      generate(mode, rng) {
        const r = rng.pick([5, 6, 10]);
        const th = 1.5;
        const ans = roundVal(0.5 * r * r * (th - Math.sin(th)), 2);
        const opts = numChoices(ans, 2, rng);
        return {
          chapId: 'f5-c1',
          errorCode: 'K',
          inputType: 'choice',
          options: opts.options,
          answer: opts.answer,
          prompt: {
            bm: `Kira luas tembereng ($r = ${r}$ cm, $\\theta = ${th}$ rad, $\\sin 1.5 \\approx 0.9975$).`,
            en: `Calculate the segment area ($r = ${r}$ cm, $\\theta = ${th}$ rad, $\\sin 1.5 \\approx 0.9975$).`
          },
          hint: {
            bm: 'Luas tembereng $= \\frac{1}{2}r^2(\\theta - \\sin\\theta)$.',
            en: 'Segment area $= \\frac{1}{2}r^2(\\theta - \\sin\\theta)$.'
          },
          explain: {
            bm: `$A = \\frac{1}{2}(${r}^2)(${th} - \\sin ${th}) \\approx ${ans}$ cm$^2$.`,
            en: `$A = \\frac{1}{2}(${r}^2)(${th} - \\sin ${th}) \\approx ${ans}$ cm$^2$.`
          },
          visual: { theta: th, sector: true, badge: 'Segment' }
        };
      }
    },
    {
      title: { bm: 'Bulatan Unit & ASTC', en: 'Unit Circle & ASTC' },
      generate(mode, rng, lang) {
        const item = rng.pick([
          { q: 2, bm: 'Suku 2 (90°–180°)', en: 'Quadrant 2 (90°–180°)', pos: 'sin' },
          { q: 3, bm: 'Suku 3 (180°–270°)', en: 'Quadrant 3 (180°–270°)', pos: 'tan' },
          { q: 4, bm: 'Suku 4 (270°–360°)', en: 'Quadrant 4 (270°–360°)', pos: 'cos' }
        ]);
        const ch = makeChoices(
          `$\\${item.pos}\\,\\theta$`,
          ['$\\sin\\theta$', '$\\cos\\theta$', '$\\tan\\theta$', '$\\csc\\theta$'].filter((x) => x !== `$\\${item.pos}\\,\\theta$` && x !== `$\\${item.pos}\\theta$`),
          rng, lang
        );
        return {
          chapId: 'f5-c6',
          errorCode: 'P',
          inputType: 'choice',
          options: ch.options,
          answer: ch.answer,
          prompt: {
            bm: `Dalam ${item.bm}, nisbah trigonometri manakah yang **positif** (mengikut ASTC)?`,
            en: `In ${item.en}, which trig ratio is **positive** (by ASTC)?`
          },
          hint: {
            bm: 'Ingat susunan **A**ll → **S**in → **T**an → **C**os lawan arah jam.',
            en: 'Remember **A**ll → **S**in → **T**an → **C**os counter-clockwise.'
          },
          explain: {
            bm: `Mengikut hukum ASTC, hanya **${item.pos}** positif dalam ${item.bm}.`,
            en: `By the ASTC rule, only **${item.pos}** is positive in ${item.en}.`
          },
          visual: { theta: (item.q - 0.5) * (Math.PI / 2), badge: 'ASTC Q' + item.q }
        };
      }
    },
    {
      title: { bm: 'Sudut Rujukan', en: 'Reference Angle' },
      generate(mode, rng) {
        const ref = rng.pick([30, 40, 45, 60]);
        const ang = rng.pick([180 - ref, 180 + ref, 360 - ref]);
        const opts = numChoices(ref, 10, rng);
        return {
          chapId: 'f5-c6',
          errorCode: 'P',
          inputType: mode === 'hard' ? 'number' : 'choice',
          options: mode === 'hard' ? undefined : opts.options,
          answer: mode === 'hard' ? ref : opts.answer,
          tol: 0.5,
          prompt: {
            bm: `Cari sudut rujukan tirus bagi sudut $${ang}^\\circ$.`,
            en: `Find the acute reference angle for $${ang}^\\circ$.`
          },
          hint: {
            bm: 'Ukur jarak sudut terdekat ke paksi-$x$ ($180^\\circ$ atau $360^\\circ$).',
            en: 'Measure the closest angle to the $x$-axis ($180^\\circ$ or $360^\\circ$).'
          },
          explain: {
            bm: `Sudut rujukan bagi $${ang}^\\circ$ ialah $${ref}^\\circ$ kerana jarak terdekatnya ke paksi-$x$ adalah $${ref}^\\circ$.`,
            en: `The reference angle for $${ang}^\\circ$ is $${ref}^\\circ$, its shortest angle to the $x$-axis.`
          },
          visual: { theta: (ang * Math.PI) / 180, badge: ang + '°' }
        };
      }
    },
    {
      title: { bm: 'Amplitud & Tempoh', en: 'Amplitude & Period' },
      generate(mode, rng) {
        const amp = rng.int(1, 3);
        const freq = rng.int(1, 3);
        return {
          chapId: 'f5-c6',
          errorCode: 'K',
          inputType: 'slider',
          slider: { min: 0.5, max: 3.5, step: 0.5, default: 1.5, unit: '' },
          answer: amp,
          tol: 0.25,
          prompt: {
            bm: `Laraskan pelaras kepada **amplitud** gelombang $y = ${amp}\\sin(${freq}x)$.`,
            en: `Adjust the slider to the **amplitude** of the wave $y = ${amp}\\sin(${freq}x)$.`
          },
          hint: {
            bm: 'Amplitud ialah $|a|$ dalam $y = a\\sin(bx)$.',
            en: 'Amplitude is $|a|$ in $y = a\\sin(bx)$.'
          },
          explain: {
            bm: `Amplitud gelombang ialah $${amp}$, dan tempohnya ialah $\\frac{360^\\circ}{${freq}} = ${roundVal(360 / freq, 1)}^\\circ$.`,
            en: `The amplitude is $${amp}$, and the period is $\\frac{360^\\circ}{${freq}} = ${roundVal(360 / freq, 1)}^\\circ$.`
          },
          visual: { amp, freq, sliderTarget: 'amp', badge: 'y = ' + amp + 'sin(' + freq + 'x)' }
        };
      }
    },
    {
      title: { bm: 'Anjakan Mencancang & |sin|', en: 'Vertical Shift & |sin|' },
      generate(mode, rng) {
        const a = rng.int(2, 4);
        const c = rng.int(1, 3);
        const ans = a + c;
        const opts = numChoices(ans, 1, rng);
        return {
          chapId: 'f5-c6',
          errorCode: 'K',
          inputType: mode === 'hard' ? 'number' : 'choice',
          options: mode === 'hard' ? undefined : opts.options,
          answer: mode === 'hard' ? ans : opts.answer,
          tol: 0.05,
          prompt: {
            bm: `Cari nilai **maksimum** bagi $y = |${a}\\sin x| + ${c}$.`,
            en: `Find the **maximum** value of $y = |${a}\\sin x| + ${c}$.`
          },
          hint: {
            bm: 'Nilai maksimum $|\\sin x|$ ialah $1$.',
            en: 'The maximum value of $|\\sin x|$ is $1$.'
          },
          explain: {
            bm: `$y_{\\text{maks}} = ${a}(1) + ${c} = ${ans}$.`,
            en: `$y_{\\max} = ${a}(1) + ${c} = ${ans}$.`
          },
          visual: { amp: 2, absWave: true, shift: 0.5, badge: '|sin x| + c' }
        };
      }
    },
    {
      title: { bm: 'Identiti Pythagoras', en: 'Pythagorean Identity' },
      generate(mode, rng) {
        const ch = makeChoices('$1$', ['$\\sin^2 A$', '$0$', '$2$'], rng, 'bm');
        return {
          chapId: 'f5-c6',
          errorCode: 'P',
          inputType: 'choice',
          options: ch.options,
          answer: ch.answer,
          prompt: {
            bm: 'Ringkaskan identiti trigonometri asas $\\sin^2 A + \\cos^2 A$.',
            en: 'Simplify the fundamental trig identity $\\sin^2 A + \\cos^2 A$.'
          },
          hint: {
            bm: 'Daripada bulatan unit: $x^2 + y^2 = r^2 = 1$.',
            en: 'From the unit circle: $x^2 + y^2 = r^2 = 1$.'
          },
          explain: {
            bm: 'Untuk semua sudut $A$, $\\sin^2 A + \\cos^2 A \\equiv 1$ (teorem Pythagoras dalam bulatan unit).',
            en: 'For every angle $A$, $\\sin^2 A + \\cos^2 A \\equiv 1$ (Pythagoras on the unit circle).'
          },
          visual: { theta: 0.85, badge: 'sin² + cos² = 1' }
        };
      }
    },
    {
      title: { bm: 'Sudut Ganda Dua', en: 'Double-Angle Identities' },
      generate(mode, rng) {
        const askSin = rng.next() > 0.5;
        const ch = askSin
          ? makeChoices('$2\\sin A \\cos A$', ['$\\sin^2 A + \\cos^2 A$', '$\\cos^2 A - \\sin^2 A$', '$2\\sin A$'], rng, 'bm')
          : makeChoices('$\\cos^2 A - \\sin^2 A$', ['$2\\sin A \\cos A$', '$1 - 2\\cos^2 A$', '$2\\sin^2 A - 1$'], rng, 'bm');
        return {
          chapId: 'f5-c6',
          errorCode: 'P',
          inputType: 'choice',
          options: ch.options,
          answer: ch.answer,
          prompt: {
            bm: `Pilih kembangan betul bagi $${askSin ? '\\sin 2A' : '\\cos 2A'}$.`,
            en: `Choose the correct expansion for $${askSin ? '\\sin 2A' : '\\cos 2A'}$.`
          },
          hint: {
            bm: askSin ? 'Guna $\\sin(A+A)$. ' : 'Guna $\\cos(A+A)$.',
            en: askSin ? 'Expand $\\sin(A+A)$.' : 'Expand $\\cos(A+A)$.'
          },
          explain: {
            bm: askSin ? '$\\sin 2A \\equiv 2\\sin A \\cos A$.' : '$\\cos 2A \\equiv \\cos^2 A - \\sin^2 A$.',
            en: askSin ? '$\\sin 2A \\equiv 2\\sin A \\cos A$.' : '$\\cos 2A \\equiv \\cos^2 A - \\sin^2 A$.'
          },
          visual: { amp: 1.8, freq: 2, badge: askSin ? 'sin 2A' : 'cos 2A' }
        };
      }
    },
    {
      title: { bm: 'BOS: Kunci Gelombang Penuh', en: 'BOSS: Full Wave Lock' },
      generate(mode, rng) {
        const a = rng.int(2, 3);
        const k = rng.int(1, 2);
        const ans = a + k;
        const opts = numChoices(ans, 1, rng);
        return {
          chapId: 'f5-c6',
          errorCode: 'K',
          inputType: mode === 'easy' ? 'choice' : 'number',
          options: mode === 'easy' ? opts.options : undefined,
          answer: mode === 'easy' ? opts.answer : ans,
          tol: 0.05,
          prompt: {
            bm: `BOS: Kunci gelombang $y = ${a}\\cos 2x + ${k}$ memerlukan nilai **maksimum** $y$. Masukkan nilainya.`,
            en: `BOSS: Locking the wave $y = ${a}\\cos 2x + ${k}$ requires the **maximum** $y$-value. Enter it.`
          },
          hint: {
            bm: 'Maksimum bagi $\\cos 2x$ ialah $1$.',
            en: 'The maximum of $\\cos 2x$ is $1$.'
          },
          explain: {
            bm: `Apabila $\\cos 2x = 1$, $y_{\\text{maks}} = ${a}(1) + ${k} = ${ans}$.`,
            en: `When $\\cos 2x = 1$, $y_{\\max} = ${a}(1) + ${k} = ${ans}$.`
          },
          visual: { amp: a, freq: 2, shift: 0.4, badge: 'BOSS: WAVE LOCK' }
        };
      }
    }
  ];

  G.register({
    id: 'trig-wave-studio',
    form: 5,
    chapIds: ['f5-c1', 'f5-c6'],
    icon: '🌊',
    color: '#2563eb',
    title: { bm: 'Studio Gelombang & Bulatan', en: 'Trig Wave & Circle Studio' },
    subtitle: { bm: 'Sukatan membulat, ASTC, graf & identiti trig.', en: 'Circular measure, ASTC, graphs & trig identities.' },
    levels: trigLevels,
    drawScene: drawTrigStudio
  });

  // =========================================================================
  // GAME 6: calculus-coaster (Form 5, f5-c2, f5-c3, f5-c8)
  // =========================================================================
  function drawCoaster(ctx, w, h, s, lang, isDark) {
    const pal = draw.palette(isDark);
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, w, h);

    const v = s.visual || {};
    const t = s.t || 0;
    const baseY = h * 0.78;
    draw.grid(ctx, w, h, 0, baseY, 36, pal.grid);

    const trackY = (u) => {
      if (v.kind === 'quad') return baseY - 26 - Math.pow(u - 0.5, 2) * 260;
      if (v.kind === 'area') return baseY - 20 - (u * u * 165);
      return baseY - 82 - Math.sin(u * Math.PI * 2.1) * 58 - u * 18;
    };

    // Shaded integral area
    if (v.kind === 'area') {
      ctx.save();
      ctx.fillStyle = isDark ? 'rgba(52,211,153,0.22)' : 'rgba(5,150,105,0.16)';
      ctx.beginPath();
      ctx.moveTo(w * 0.25, baseY);
      for (let i = 0; i <= 30; i++) {
        const u = 0.25 + (i / 30) * 0.5;
        ctx.lineTo(u * w, trackY(u));
      }
      ctx.lineTo(w * 0.75, baseY);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Track pillars
    ctx.save();
    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 2;
    for (let i = 1; i < 8; i++) {
      const u = i / 8;
      ctx.beginPath();
      ctx.moveTo(u * w, trackY(u));
      ctx.lineTo(u * w, baseY);
      ctx.stroke();
    }

    // Track curve
    ctx.strokeStyle = pal.primary;
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let i = 0; i <= 80; i++) {
      const u = i / 80;
      const x = u * w;
      const y = trackY(u);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Moving coaster car with live tangent slope line
    const carU = 0.14 + ((t * 0.16) % 0.72);
    const carX = carU * w;
    const carY = trackY(carU);
    const dyDx = (trackY(carU + 0.01) - trackY(carU - 0.01)) / (0.02 * w);
    const ang = Math.atan(dyDx);

    // Tangent line
    ctx.strokeStyle = pal.amber;
    ctx.lineWidth = 2.2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(carX - 55, carY - dyDx * 55);
    ctx.lineTo(carX + 55, carY + dyDx * 55);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.translate(carX, carY);
    ctx.rotate(ang);
    draw.roundRect(ctx, -16, -15, 32, 14, 5);
    ctx.fillStyle = pal.danger;
    ctx.fill();
    ctx.fillStyle = pal.text;
    ctx.beginPath();
    ctx.arc(-9, 0, 4, 0, Math.PI * 2);
    ctx.arc(9, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Baseline
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(14, baseY);
    ctx.lineTo(w - 14, baseY);
    ctx.stroke();

    draw.badge(ctx, v.badge || 'COASTER LAB', 14, 14, pal.card, pal.text);
  }

  const calcLevels = [
    {
      title: { bm: 'Had & Kecerunan Tangen', en: 'Limits & Tangent Gradient' },
      generate(mode, rng) {
        const a = rng.int(1, 3);
        const x = rng.int(1, 4);
        const ans = 2 * a * x;
        const opts = numChoices(ans, 2, rng);
        return {
          chapId: 'f5-c2',
          errorCode: 'P',
          inputType: mode === 'hard' ? 'number' : 'choice',
          options: mode === 'hard' ? undefined : opts.options,
          answer: mode === 'hard' ? ans : opts.answer,
          tol: 0.05,
          prompt: {
            bm: `Cari kecerunan tangen kepada lengkung $y = ${a === 1 ? '' : a}x^2$ pada $x = ${x}$.`,
            en: `Find the tangent gradient to the curve $y = ${a === 1 ? '' : a}x^2$ at $x = ${x}$.`
          },
          hint: {
            bm: `Bezakan dahulu: $\\frac{dy}{dx} = ${2 * a}x$, kemudian ganti $x = ${x}$.`,
            en: `Differentiate first: $\\frac{dy}{dx} = ${2 * a}x$, then substitute $x = ${x}$.`
          },
          explain: {
            bm: `$\\frac{dy}{dx} = ${2 * a}x$. Pada $x = ${x}$, kecerunan tangen $= ${2 * a}(${x}) = ${ans}$.`,
            en: `$\\frac{dy}{dx} = ${2 * a}x$. At $x = ${x}$, the tangent gradient is $${2 * a}(${x}) = ${ans}$.`
          },
          visual: { kind: 'quad', badge: 'dy/dx at x=' + x }
        };
      }
    },
    {
      title: { bm: 'Petua Kuasa d/dx', en: 'Power Rule d/dx' },
      generate(mode, rng) {
        const a = rng.int(2, 5);
        const n = rng.int(3, 5);
        const ch = makeChoices(
          `$${a * n}x^{${n - 1}}$`,
          [`$${a}x^{${n - 1}}$`, `$${a * n}x^{${n}}$`, `$${a + n}x^{${n - 1}}$`],
          rng, 'bm'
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
            bm: 'Turunkan kuasa ke hadapan, kemudian tolak $1$ daripada kuasa.',
            en: 'Bring the exponent down to multiply, then subtract $1$ from the exponent.'
          },
          explain: {
            bm: `$\\frac{dy}{dx} = ${a}(${n})x^{${n}-1} = ${a * n}x^{${n - 1}}$.`,
            en: `$\\frac{dy}{dx} = ${a}(${n})x^{${n}-1} = ${a * n}x^{${n - 1}}$.`
          },
          visual: { badge: 'd/dx (axⁿ)' }
        };
      }
    },
    {
      title: { bm: 'Petua Rantai (ax+b)ⁿ', en: 'Chain Rule (ax+b)ⁿ' },
      generate(mode, rng) {
        const a = rng.int(2, 4);
        const b = rng.int(1, 5);
        const n = rng.int(3, 5);
        const ch = makeChoices(
          `$${a * n}(${a}x + ${b})^{${n - 1}}$`,
          [`$${n}(${a}x + ${b})^{${n - 1}}$`, `$${a}(${a}x + ${b})^{${n - 1}}$`, `$${a * n}(${a}x + ${b})^{${n}}$`],
          rng, 'bm'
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
            bm: 'Jangan lupa darabkan terbitan di dalam kurungan ($' + a + '$).',
            en: 'Remember to multiply by the inner derivative ($' + a + '$).'
          },
          explain: {
            bm: `$\\frac{dy}{dx} = ${n}(${a}x+${b})^{${n - 1}} \\cdot (${a}) = ${a * n}(${a}x+${b})^{${n - 1}}$.`,
            en: `$\\frac{dy}{dx} = ${n}(${a}x+${b})^{${n - 1}} \\cdot (${a}) = ${a * n}(${a}x+${b})^{${n - 1}}$.`
          },
          visual: { badge: 'Chain Rule' }
        };
      }
    },
    {
      title: { bm: 'Petua Hasil Darab / Bahagi', en: 'Product / Quotient Rule' },
      generate(mode, rng) {
        const ch = makeChoices('$v\\frac{du}{dx} + u\\frac{dv}{dx}$', ['$u\\frac{du}{dx} + v\\frac{dv}{dx}$', '$\\frac{du}{dx}\\cdot\\frac{dv}{dx}$', '$v\\frac{du}{dx} - u\\frac{dv}{dx}$'], rng, 'bm');
        return {
          chapId: 'f5-c2',
          errorCode: 'P',
          inputType: 'choice',
          options: ch.options,
          answer: ch.answer,
          prompt: {
            bm: 'Pilih rumus **Petua Hasil Darab** yang betul bagi $y = uv$.',
            en: 'Choose the correct **Product Rule** formula for $y = uv$.'
          },
          hint: {
            bm: 'Bezakan satu fungsi sementara satu lagi dikekalkan, kemudian tambah.',
            en: 'Differentiate one factor while keeping the other fixed, then add.'
          },
          explain: {
            bm: 'Untuk $y = uv$: $\\frac{dy}{dx} = v\\frac{du}{dx} + u\\frac{dv}{dx}$ (bukan hasil darab dua terbitan!).',
            en: 'For $y = uv$: $\\frac{dy}{dx} = v\\frac{du}{dx} + u\\frac{dv}{dx}$ (never the product of the two derivatives!).'
          },
          visual: { badge: 'Product Rule' }
        };
      }
    },
    {
      title: { bm: 'Titik Pusingan (dy/dx = 0)', en: 'Turning Points (dy/dx = 0)' },
      generate(mode, rng) {
        const hV = rng.int(1, 5);
        const opts = numChoices(hV, 1, rng);
        return {
          chapId: 'f5-c2',
          errorCode: 'K',
          inputType: mode === 'hard' ? 'number' : 'choice',
          options: mode === 'hard' ? undefined : opts.options,
          answer: mode === 'hard' ? hV : opts.answer,
          tol: 0.05,
          prompt: {
            bm: `Cari koordinat-$x$ titik pusingan bagi $y = x^2 - ${2 * hV}x + 5$.`,
            en: `Find the $x$-coordinate of the turning point of $y = x^2 - ${2 * hV}x + 5$.`
          },
          hint: {
            bm: 'Pada titik pusingan, $\\frac{dy}{dx} = 0$.',
            en: 'At a turning point, $\\frac{dy}{dx} = 0$.'
          },
          explain: {
            bm: `$\\frac{dy}{dx} = 2x - ${2 * hV} = 0 \\Rightarrow x = ${hV}$.`,
            en: `$\\frac{dy}{dx} = 2x - ${2 * hV} = 0 \\Rightarrow x = ${hV}$.`
          },
          visual: { kind: 'quad', badge: 'dy/dx = 0' }
        };
      }
    },
    {
      title: { bm: 'Kadar Perubahan Terkait', en: 'Connected Rates of Change' },
      generate(mode, rng) {
        const r = rng.int(2, 5);
        const dr = rng.int(1, 3);
        const ans = 2 * r * dr;
        const opts = numChoices(ans, 2, rng);
        return {
          chapId: 'f5-c2',
          errorCode: 'K',
          inputType: 'choice',
          options: opts.options,
          answer: opts.answer,
          prompt: {
            bm: `Luas $A = \\pi r^2$. Jika $r = ${r}$ cm dan $\\frac{dr}{dt} = ${dr}$ cm/s, cari $\\frac{dA}{dt}$ dalam sebutan $\\pi$.`,
            en: `Area $A = \\pi r^2$. If $r = ${r}$ cm and $\\frac{dr}{dt} = ${dr}$ cm/s, find $\\frac{dA}{dt}$ in terms of $\\pi$.`
          },
          hint: {
            bm: 'Guna $\\frac{dA}{dt} = \\frac{dA}{dr} \\cdot \\frac{dr}{dt} = 2\\pi r \\cdot \\frac{dr}{dt}$.',
            en: 'Use $\\frac{dA}{dt} = \\frac{dA}{dr} \\cdot \\frac{dr}{dt} = 2\\pi r \\cdot \\frac{dr}{dt}$.'
          },
          explain: {
            bm: `$\\frac{dA}{dt} = 2\\pi(${r})(${dr}) = ${ans}\\pi$ cm$^2$/s.`,
            en: `$\\frac{dA}{dt} = 2\\pi(${r})(${dr}) = ${ans}\\pi$ cm$^2$/s.`
          },
          visual: { badge: 'dA/dt' }
        };
      }
    },
    {
      title: { bm: 'Kamiran Tak Tentu (+c)', en: 'Indefinite Integral (+c)' },
      generate(mode, rng) {
        const n = rng.int(2, 4);
        const ch = makeChoices(
          `$x^{${n + 1}} + c$`,
          [`$x^{${n + 1}}$`, `$${n}x^{${n - 1}} + c$`, `$\\frac{x^{${n + 1}}}{${n}} + c$`],
          rng, 'bm'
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
            bm: 'Tambah $1$ pada kuasa, bahagi kuasa baharu, dan **jangan lupa $+c$**!',
            en: 'Add $1$ to the exponent, divide by the new power, and **never forget $+c$**!'
          },
          explain: {
            bm: `$\\int ${n + 1}x^{${n}}\\,dx = \\frac{${n + 1}x^{${n + 1}}}{${n + 1}} + c = x^{${n + 1}} + c$.`,
            en: `$\\int ${n + 1}x^{${n}}\\,dx = \\frac{${n + 1}x^{${n + 1}}}{${n + 1}} + c = x^{${n + 1}} + c$.`
          },
          visual: { kind: 'area', badge: '∫ + c' }
        };
      }
    },
    {
      title: { bm: 'Kamiran Tentu & Luas', en: 'Definite Integral & Area' },
      generate(mode, rng) {
        const b = rng.int(2, 3);
        const ans = b * b * b;
        const opts = numChoices(ans, 4, rng);
        return {
          chapId: 'f5-c3',
          errorCode: 'K',
          inputType: mode === 'hard' ? 'number' : 'choice',
          options: mode === 'hard' ? undefined : opts.options,
          answer: mode === 'hard' ? ans : opts.answer,
          tol: 0.05,
          prompt: {
            bm: `Hitung luas di bawah lengkung $y = 3x^2$ dari $x = 0$ hingga $x = ${b}$.`,
            en: `Calculate the area under $y = 3x^2$ from $x = 0$ to $x = ${b}$.`
          },
          hint: {
            bm: `$\\int_0^{${b}} 3x^2\\,dx = [x^3]_0^{${b}}$.`,
            en: `$\\int_0^{${b}} 3x^2\\,dx = [x^3]_0^{${b}}$.`
          },
          explain: {
            bm: `$[x^3]_0^{${b}} = ${b}^3 - 0^3 = ${ans}$ unit$^2$.`,
            en: `$[x^3]_0^{${b}} = ${b}^3 - 0^3 = ${ans}$ units$^2$.`
          },
          visual: { kind: 'area', badge: '∫ 3x² dx' }
        };
      }
    },
    {
      title: { bm: 'Isi Padu Kisaran π∫y²dx', en: 'Volume π∫y²dx' },
      generate(mode, rng) {
        const c = rng.int(2, 3);
        const h = rng.int(2, 4);
        const ans = c * c * h;
        const opts = numChoices(ans, 4, rng);
        return {
          chapId: 'f5-c3',
          errorCode: 'K',
          inputType: 'choice',
          options: opts.options,
          answer: opts.answer,
          prompt: {
            bm: `Garis $y = ${c}$ dikisarkan $360^\\circ$ mengelilingi paksi-$x$ dari $x=0$ ke $x=${h}$. Isi padu $= k\\pi$. Cari $k$.`,
            en: `The line $y = ${c}$ rotates $360^\\circ$ around the $x$-axis from $x=0$ to $x=${h}$. Volume $= k\\pi$. Find $k$.`
          },
          hint: {
            bm: 'Guna $V = \\pi \\int_0^{' + h + '} y^2\\,dx$ (kuasa duakan $y$!).',
            en: 'Use $V = \\pi \\int_0^{' + h + '} y^2\\,dx$ (square $y$!).'
          },
          explain: {
            bm: `$V = \\pi \\int_0^{${h}} (${c})^2\\,dx = \\pi[${c * c}x]_0^{${h}} = ${ans}\\pi$, maka $k = ${ans}$.`,
            en: `$V = \\pi \\int_0^{${h}} (${c})^2\\,dx = \\pi[${c * c}x]_0^{${h}} = ${ans}\\pi$, so $k = ${ans}$.`
          },
          visual: { kind: 'area', badge: 'V = π∫y²dx' }
        };
      }
    },
    {
      title: { bm: 'Kinematik s↔v↔a (v=0)', en: 'Kinematics s↔v↔a (v=0)' },
      generate(mode, rng) {
        const tStop = rng.int(2, 5);
        const u = 2 * tStop;
        const opts = numChoices(tStop, 1, rng);
        return {
          chapId: 'f5-c8',
          errorCode: 'P',
          inputType: mode === 'hard' ? 'number' : 'choice',
          options: mode === 'hard' ? undefined : opts.options,
          answer: mode === 'hard' ? tStop : opts.answer,
          tol: 0.05,
          prompt: {
            bm: `Sesaran zarah $s = ${u}t - t^2$. Pada masa $t$ (saat) manakah zarah **berhenti seketika** ($v = 0$)?`,
            en: `Particle displacement is $s = ${u}t - t^2$. At what time $t$ (s) does it stop **instantaneously** ($v = 0$)?`
          },
          hint: {
            bm: 'Cari halaju $v = \\frac{ds}{dt}$ dan tetapkan $v = 0$.',
            en: 'Find velocity $v = \\frac{ds}{dt}$ and set $v = 0$.'
          },
          explain: {
            bm: `$v = \\frac{ds}{dt} = ${u} - 2t$. Tetapkan $v = 0 \\Rightarrow t = ${tStop}$ s.`,
            en: `$v = \\frac{ds}{dt} = ${u} - 2t$. Setting $v = 0 \\Rightarrow t = ${tStop}$ s.`
          },
          visual: { kind: 'quad', badge: 'v = ds/dt = 0' }
        };
      }
    },
    {
      title: { bm: 'BOS: Larian Penuh Coaster', en: 'BOSS: Full Coaster Run' },
      generate(mode, rng) {
        const k = rng.int(2, 4);
        const sMax = k * k;
        const opts = numChoices(sMax, 2, rng);
        return {
          chapId: 'f5-c8',
          errorCode: 'K',
          inputType: mode === 'easy' ? 'choice' : 'number',
          options: mode === 'easy' ? opts.options : undefined,
          answer: mode === 'easy' ? opts.answer : sMax,
          tol: 0.05,
          prompt: {
            bm: `BOS: Kereta coaster bergerak dengan $s = ${2 * k}t - t^2$. Cari **sesaran maksimum** apabila $v = 0$.`,
            en: `BOSS: A coaster car moves with $s = ${2 * k}t - t^2$. Find the **maximum displacement** when $v = 0$.`
          },
          hint: {
            bm: 'Cari $t$ apabila $v = \\frac{ds}{dt} = 0$, kemudian gantikan $t$ semula ke dalam $s$.',
            en: 'Find $t$ when $v = \\frac{ds}{dt} = 0$, then substitute $t$ back into $s$.'
          },
          explain: {
            bm: `$v = ${2 * k} - 2t = 0 \\Rightarrow t = ${k}$ s. Maka $s_{\\text{maks}} = ${2 * k}(${k}) - ${k}^2 = ${sMax}$ m.`,
            en: `$v = ${2 * k} - 2t = 0 \\Rightarrow t = ${k}$ s. Thus $s_{\\max} = ${2 * k}(${k}) - ${k}^2 = ${sMax}$ m.`
          },
          visual: { kind: 'quad', badge: 'BOSS: s_max' }
        };
      }
    }
  ];

  G.register({
    id: 'calculus-coaster',
    form: 5,
    chapIds: ['f5-c2', 'f5-c3', 'f5-c8'],
    icon: '🎢',
    color: '#dc2626',
    title: { bm: 'Roller Coaster Kalkulus', en: 'Calculus Coaster & Kinematics' },
    subtitle: { bm: 'Pembezaan, kamiran, luas, isi padu & kinematik.', en: 'Differentiation, integration, area, volume & kinematics.' },
    levels: calcLevels,
    drawScene: drawCoaster
  });

  // =========================================================================
  // GAME 7: prob-strategist (Form 5, f5-c4, f5-c5, f5-c7)
  // =========================================================================
  function drawProbBoard(ctx, w, h, s, lang, isDark) {
    const pal = draw.palette(isDark);
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, w, h);
    const v = s.visual || {};
    const t = s.t || 0;

    if (v.kind === 'normal') {
      const baseY = h - 42;
      const cx = w * 0.5;
      const scX = w * 0.13;
      const scY = h * 0.62;
      const zCut = (s.round?.inputType === 'slider') ? s.sliderValue : (v.z !== undefined ? v.z : 1);
      ctx.save();
      // Shaded tail
      ctx.fillStyle = isDark ? 'rgba(96,165,250,0.3)' : 'rgba(29,78,216,0.18)';
      ctx.beginPath();
      const startX = cx - 3 * scX;
      ctx.moveTo(startX, baseY);
      for (let i = 0; i <= 60; i++) {
        const z = -3 + (i / 60) * (zCut + 3);
        const pdf = Math.exp(-0.5 * z * z);
        ctx.lineTo(cx + z * scX, baseY - pdf * scY);
      }
      ctx.lineTo(cx + zCut * scX, baseY);
      ctx.closePath();
      ctx.fill();

      // Bell curve
      ctx.strokeStyle = pal.primary;
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i <= 80; i++) {
        const z = -3.2 + (i / 80) * 6.4;
        const pdf = Math.exp(-0.5 * z * z);
        const px = cx + z * scX;
        const py = baseY - pdf * scY;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // z marker
      ctx.strokeStyle = pal.amber;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx + zCut * scX, baseY);
      ctx.lineTo(cx + zCut * scX, baseY - Math.exp(-0.5 * zCut * zCut) * scY - 12);
      ctx.stroke();

      ctx.strokeStyle = pal.axis;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(28, baseY);
      ctx.lineTo(w - 28, baseY);
      ctx.stroke();
      ctx.fillStyle = pal.text;
      ctx.font = '800 12px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('z = ' + roundVal(zCut, 2), cx + zCut * scX, baseY + 18);
      ctx.restore();
      draw.badge(ctx, v.badge || 'NORMAL N(μ,σ²)', 14, 14, pal.card, pal.text);
      return;
    }

    if (v.kind === 'lp') {
      const ox = 72;
      const oy = h - 42;
      const sc = Math.min(w - 120, h - 80) / 7;
      draw.grid(ctx, w, h, ox, oy, sc, pal.grid);
      draw.axes(ctx, w, h, ox, oy, pal.axis);
      ctx.save();
      const poly = [[0, 0], [5, 0], [4, 2], [0, 4]];
      ctx.fillStyle = isDark ? 'rgba(52,211,153,0.2)' : 'rgba(5,150,105,0.16)';
      ctx.strokeStyle = pal.emerald;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      poly.forEach(([x, y], i) => {
        if (i === 0) ctx.moveTo(ox + x * sc, oy - y * sc);
        else ctx.lineTo(ox + x * sc, oy - y * sc);
      });
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Glowing optimal vertex
      ctx.fillStyle = pal.amber;
      ctx.beginPath();
      ctx.arc(ox + 4 * sc, oy - 2 * sc, 7 + Math.sin(t * 4) * 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.text;
      ctx.font = '800 11px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText('(4,2)', ox + 4 * sc + 10, oy - 2 * sc - 8);
      ctx.restore();
      draw.badge(ctx, v.badge || 'LP REGION', 14, 14, pal.card, pal.text);
      return;
    }

    // Slot cards / Binomial bars
    draw.grid(ctx, w, h, 0, 0, 42, pal.grid);
    const nSlots = v.slots || 4;
    const cw = Math.min(64, (w - 100) / nSlots - 12);
    const startX = (w - (cw * nSlots + 12 * (nSlots - 1))) / 2;
    const cy = h * 0.54;
    ctx.save();
    for (let i = 0; i < nSlots; i++) {
      const x = startX + i * (cw + 12);
      const bob = Math.sin(t * 2.5 + i * 0.7) * 4;
      draw.roundRect(ctx, x, cy - 38 + bob, cw, 76, 12);
      ctx.fillStyle = i % 2 === 0 ? pal.primary : pal.teal;
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = '800 20px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(v.labels ? (v.labels[i] || '?') : String(nSlots - i), x + cw / 2, cy + bob);
    }
    ctx.restore();
    draw.badge(ctx, v.badge || 'COMBINATORICS', 14, 14, pal.card, pal.text);
  }

  const probLevels = [
    {
      title: { bm: 'Pendaraban & 0! = 1', en: 'Multiplication & 0! = 1' },
      generate(mode, rng) {
        const a = rng.int(2, 5);
        const b = rng.int(3, 6);
        const askZero = rng.next() > 0.65;
        const ans = askZero ? 1 : a * b;
        const opts = numChoices(ans, askZero ? 1 : a, rng);
        return {
          chapId: 'f5-c4',
          errorCode: 'P',
          inputType: 'choice',
          options: opts.options,
          answer: opts.answer,
          prompt: askZero
            ? { bm: 'Apakah nilai tepat bagi $0!$ (sifar faktorial)?', en: 'What is the exact value of $0!$ (zero factorial)?' }
            : { bm: `Terdapat $${a}$ pilihan baju dan $${b}$ pilihan seluar. Berapa bilangan gandingan?`, en: `There are $${a}$ shirts and $${b}$ trousers. How many outfits can be formed?` },
          hint: askZero
            ? { bm: 'Mengikut takrifan pilihatur, hanya ada 1 cara menyusun sifar objek.', en: 'By definition, there is 1 way to arrange zero objects.' }
            : { bm: 'Darab bilangan pilihan: $m \\times n$.', en: 'Multiply the choices: $m \\times n$.' },
          explain: askZero
            ? { bm: 'Mengikut konvensyen matematik, $0! = 1$ supaya rumus $^nP_r$ dan $^nC_r$ sentiasa sah.', en: 'By mathematical convention, $0! = 1$ so $^nP_r$ and $^nC_r$ stay consistent.' }
            : { bm: `$${a} \\times ${b} = ${ans}$ gandingan berbeza.`, en: `$${a} \\times ${b} = ${ans}$ distinct outfits.` },
          visual: { slots: 2, labels: askZero ? ['0!', '=1'] : [String(a), String(b)], badge: askZero ? '0! = 1' : 'm × n' }
        };
      }
    },
    {
      title: { bm: 'Pilihatur nPr', en: 'Permutation nPr' },
      generate(mode, rng) {
        const n = rng.int(4, 6);
        const r = rng.int(2, 3);
        const ans = nPr(n, r);
        const opts = numChoices(ans, 4, rng);
        return {
          chapId: 'f5-c4',
          errorCode: 'K',
          inputType: mode === 'hard' ? 'number' : 'choice',
          options: mode === 'hard' ? undefined : opts.options,
          answer: mode === 'hard' ? ans : opts.answer,
          tol: 0.05,
          prompt: {
            bm: `Kira bilangan cara menyusun $${r}$ objek daripada $${n}$ objek berbeza ($^{${n}}P_{${r}}$).`,
            en: `Count the ways to arrange $${r}$ objects from $${n}$ distinct objects ($^{${n}}P_{${r}}$).`
          },
          hint: {
            bm: 'Susunan **penting** → guna $^nP_r = \\frac{n!}{(n-r)!}$.',
            en: 'Order **matters** → use $^nP_r = \\frac{n!}{(n-r)!}$.'
          },
          explain: {
            bm: `$^{${n}}P_{${r}} = \\frac{${n}!}{${n - r}!} = ${ans}$.`,
            en: `$^{${n}}P_{${r}} = \\frac{${n}!}{${n - r}!} = ${ans}$.`
          },
          visual: { slots: r, labels: Array.from({ length: r }, (_, i) => String(n - i)), badge: 'nPr' }
        };
      }
    },
    {
      title: { bm: 'Gabungan nCr', en: 'Combination nCr' },
      generate(mode, rng) {
        const n = rng.int(5, 7);
        const r = rng.int(2, 3);
        const ans = nCr(n, r);
        const opts = numChoices(ans, 3, rng);
        return {
          chapId: 'f5-c4',
          errorCode: 'P',
          inputType: mode === 'hard' ? 'number' : 'choice',
          options: mode === 'hard' ? undefined : opts.options,
          answer: mode === 'hard' ? ans : opts.answer,
          tol: 0.05,
          prompt: {
            bm: `Berapa cara memilih $${r}$ ahli jawatankuasa daripada $${n}$ pelajar ($^{${n}}C_{${r}}$)?`,
            en: `How many ways to choose a committee of $${r}$ from $${n}$ students ($^{${n}}C_{${r}}$)?`
          },
          hint: {
            bm: 'Susunan **tidak penting** → guna $^nC_r$.',
            en: 'Order does **not** matter → use $^nC_r$.'
          },
          explain: {
            bm: `$^{${n}}C_{${r}} = \\frac{${n}!}{${r}!${n - r}!} = ${ans}$.`,
            en: `$^{${n}}C_{${r}} = \\frac{${n}!}{${r}!${n - r}!} = ${ans}$.`
          },
          visual: { slots: r, badge: 'nCr' }
        };
      }
    },
    {
      title: { bm: 'Susunan Bersyarat', en: 'Restricted Arrangements' },
      generate(mode, rng) {
        const n = rng.int(4, 5);
        const ans = fact(n - 1) * 2;
        const opts = numChoices(ans, 6, rng);
        return {
          chapId: 'f5-c4',
          errorCode: 'K',
          inputType: 'choice',
          options: opts.options,
          answer: opts.answer,
          prompt: {
            bm: `Susun $${n}$ orang dalam satu barisan dengan **2 orang tertentu mesti bersebelahan**. Berapa bilangan cara?`,
            en: `Arrange $${n}$ people in a row where **2 specific people must sit together**. How many ways?`
          },
          hint: {
            bm: 'Ikat 2 orang itu menjadi 1 blok: $(n-1)! \\times 2!$.',
            en: 'Tie those 2 people as 1 block: $(n-1)! \\times 2!$.'
          },
          explain: {
            bm: `Jumlah blok $= ${n - 1}$. Susunan $= ${n - 1}! \\times 2! = ${fact(n - 1)} \\times 2 = ${ans}$.`,
            en: `Total blocks $= ${n - 1}$. Arrangements $= ${n - 1}! \\times 2! = ${fact(n - 1)} \\times 2 = ${ans}$.`
          },
          visual: { slots: n - 1, labels: ['AB', 'C', 'D', 'E'].slice(0, n - 1), badge: 'Block Method' }
        };
      }
    },
    {
      title: { bm: 'Binomial P(X = r)', en: 'Binomial P(X = r)' },
      generate(mode, rng) {
        const n = 3;
        const r = rng.int(1, 2);
        const ans = roundVal(nCr(n, r) * Math.pow(0.5, n), 3);
        const opts = numChoices(ans, 0.125, rng);
        return {
          chapId: 'f5-c5',
          errorCode: 'K',
          inputType: 'choice',
          options: opts.options,
          answer: opts.answer,
          prompt: {
            bm: `Diberi $X \\sim B(3, 0.5)$. Kira $P(X = ${r})$.`,
            en: `Given $X \\sim B(3, 0.5)$. Calculate $P(X = ${r})$.`
          },
          hint: {
            bm: 'Guna $P(X=r) = {^nC_r} p^r q^{n-r}$.',
            en: 'Use $P(X=r) = {^nC_r} p^r q^{n-r}$.'
          },
          explain: {
            bm: `$P(X = ${r}) = {^3C_${r}}(0.5)^3 = ${nCr(n, r)}(0.125) = ${ans}$.`,
            en: `$P(X = ${r}) = {^3C_${r}}(0.5)^3 = ${nCr(n, r)}(0.125) = ${ans}$.`
          },
          visual: { slots: 3, labels: ['p', 'p', 'q'], badge: 'B(3, 0.5)' }
        };
      }
    },
    {
      title: { bm: 'Min & SP Binomial', en: 'Binomial Mean & SD' },
      generate(mode, rng) {
        const n = rng.pick([20, 40, 50]);
        const p = 0.2;
        const askMean = rng.next() > 0.45;
        const ans = askMean ? roundVal(n * p, 2) : roundVal(Math.sqrt(n * p * (1 - p)), 2);
        const opts = numChoices(ans, 1, rng);
        return {
          chapId: 'f5-c5',
          errorCode: 'K',
          inputType: mode === 'hard' ? 'number' : 'choice',
          options: mode === 'hard' ? undefined : opts.options,
          answer: mode === 'hard' ? ans : opts.answer,
          tol: 0.1,
          prompt: {
            bm: `Bagi $X \\sim B(${n}, ${p})$, kira ${askMean ? 'min $\\mu$' : 'sisihan piawai $\\sigma$ (2 t.p.)'}.`,
            en: `For $X \\sim B(${n}, ${p})$, compute the ${askMean ? 'mean $\\mu$' : 'standard deviation $\\sigma$ (2 d.p.)'}.`
          },
          hint: {
            bm: askMean ? '$\\mu = np$.' : '$\\sigma = \\sqrt{npq}$ dengan $q = 1 - p$.',
            en: askMean ? '$\\mu = np$.' : '$\\sigma = \\sqrt{npq}$ with $q = 1 - p$.'
          },
          explain: {
            bm: askMean ? `$\\mu = ${n} \\times ${p} = ${ans}$.` : `$\\sigma = \\sqrt{${n}(${p})(0.8)} = \\sqrt{${roundVal(n * p * 0.8, 2)}} \\approx ${ans}$.`,
            en: askMean ? `$\\mu = ${n} \\times ${p} = ${ans}$.` : `$\\sigma = \\sqrt{${n}(${p})(0.8)} = \\sqrt{${roundVal(n * p * 0.8, 2)}} \\approx ${ans}$.`
          },
          visual: { slots: 3, labels: ['n=' + n, 'p=' + p, 'q=0.8'], badge: askMean ? 'μ = np' : 'σ = √npq' }
        };
      }
    },
    {
      title: { bm: 'Skor-Z Normal', en: 'Normal Z-Score' },
      generate(mode, rng) {
        const mu = rng.pick([50, 60, 70]);
        const sd = rng.pick([4, 5, 10]);
        const z = rng.pick([-1, 0.5, 1, 1.5, 2]);
        const x = mu + z * sd;
        return {
          chapId: 'f5-c5',
          errorCode: 'K',
          inputType: 'slider',
          slider: { min: -2.5, max: 2.5, step: 0.5, default: 0, unit: '' },
          answer: z,
          tol: 0.25,
          prompt: {
            bm: `Diberi $X \\sim N(${mu}, ${sd}^2)$. Seret pelaras ke **skor-$z$** bagi $X = ${x}$.`,
            en: `Given $X \\sim N(${mu}, ${sd}^2)$. Drag the slider to the **$z$-score** for $X = ${x}$.`
          },
          hint: {
            bm: 'Guna $z = \\frac{X - \\mu}{\\sigma}$.',
            en: 'Use $z = \\frac{X - \\mu}{\\sigma}$.'
          },
          explain: {
            bm: `$z = \\frac{${x} - ${mu}}{${sd}} = ${z}$.`,
            en: `$z = \\frac{${x} - ${mu}}{${sd}} = ${z}$.`
          },
          visual: { kind: 'normal', z, badge: 'z = (X-μ)/σ' }
        };
      }
    },
    {
      title: { bm: 'Varians lwn SP: N(μ, σ²)', en: 'Variance vs SD: N(μ, σ²)' },
      generate(mode, rng) {
        const sd = rng.pick([3, 4, 5, 6]);
        const vr = sd * sd;
        const opts = numChoices(sd, 2, rng);
        return {
          chapId: 'f5-c5',
          errorCode: 'P',
          inputType: 'choice',
          options: opts.options,
          answer: opts.answer,
          prompt: {
            bm: `Jika $X \\sim N(50, ${vr})$, berapakah **sisihan piawai** $\\sigma$?`,
            en: `If $X \\sim N(50, ${vr})$, what is the **standard deviation** $\\sigma$?`
          },
          hint: {
            bm: `Nombor kedua dalam $N(\\mu, \\sigma^2)$ ialah **varians**, bukan $\\sigma$!`,
            en: `The second number in $N(\\mu, \\sigma^2)$ is the **variance**, NOT $\\sigma$!`
          },
          explain: {
            bm: `$\\sigma^2 = ${vr} \\Rightarrow \\sigma = \\sqrt{${vr}} = ${sd}$.`,
            en: `$\\sigma^2 = ${vr} \\Rightarrow \\sigma = \\sqrt{${vr}} = ${sd}$.`
          },
          visual: { kind: 'normal', z: 1, badge: 'σ² = ' + vr }
        };
      }
    },
    {
      title: { bm: 'Terjemah Ketaksamaan LP', en: 'LP Inequality Translation' },
      generate(mode, rng) {
        const m = rng.int(10, 20);
        const ch = makeChoices(
          `$x + y \\le ${m}$`,
          [`$x + y < ${m}$`, `$x + y \\ge ${m}$`, `$x - y \\le ${m}$`],
          rng, 'bm'
        );
        return {
          chapId: 'f5-c7',
          errorCode: 'P',
          inputType: 'choice',
          options: ch.options,
          answer: ch.answer,
          prompt: {
            bm: `Jumlah peserta lelaki ($x$) dan perempuan ($y$) **selebih-lebihnya** $${m}$ orang. Pilih ketaksamaan betul.`,
            en: `The total of boys ($x$) and girls ($y$) is **at most** $${m}$. Choose the correct inequality.`
          },
          hint: {
            bm: '"Selebih-lebihnya" bermaksud kurang daripada atau sama dengan ($\\le$).',
            en: '"At most" means less than or equal to ($\\le$).'
          },
          explain: {
            bm: `Ungkapan "selebih-lebihnya $${m}$" diterjemahkan sebagai $x + y \\le ${m}$.`,
            en: `The phrase "at most $${m}$" translates directly to $x + y \\le ${m}$.`
          },
          visual: { kind: 'lp', badge: 'x + y ≤ ' + m }
        };
      }
    },
    {
      title: { bm: 'Bucu Optimum LP', en: 'Optimal LP Vertex' },
      generate(mode, rng) {
        const a = rng.int(2, 5);
        const b = rng.int(2, 5);
        const val = 4 * a + 2 * b;
        const opts = numChoices(val, 4, rng);
        return {
          chapId: 'f5-c7',
          errorCode: 'K',
          inputType: mode === 'hard' ? 'number' : 'choice',
          options: mode === 'hard' ? undefined : opts.options,
          answer: mode === 'hard' ? val : opts.answer,
          tol: 0.05,
          prompt: {
            bm: `Nilai objektif $P = ${a}x + ${b}y$ mencapai maksimum pada bucu $(4, 2)$. Hitung $P_{\\text{maks}}$.`,
            en: `Objective function $P = ${a}x + ${b}y$ peaks at vertex $(4, 2)$. Compute $P_{\\max}$.`
          },
          hint: {
            bm: 'Gantikan $x = 4$ dan $y = 2$ ke dalam $P$.',
            en: 'Substitute $x = 4$ and $y = 2$ into $P$.'
          },
          explain: {
            bm: `$P_{\\text{maks}} = ${a}(4) + ${b}(2) = ${4 * a} + ${2 * b} = ${val}$.`,
            en: `$P_{\\max} = ${a}(4) + ${b}(2) = ${4 * a} + ${2 * b} = ${val}$.`
          },
          visual: { kind: 'lp', badge: 'Max P at (4,2)' }
        };
      }
    },
    {
      title: { bm: 'BOS: Strategi Akhir SPM', en: 'BOSS: SPM Strategy Finale' },
      generate(mode, rng) {
        const ans = 40;
        const opts = numChoices(ans, 5, rng);
        return {
          chapId: 'f5-c7',
          errorCode: 'K',
          inputType: mode === 'easy' ? 'choice' : 'number',
          options: mode === 'easy' ? opts.options : undefined,
          answer: mode === 'easy' ? opts.answer : ans,
          tol: 0.05,
          prompt: {
            bm: 'BOS: Antara bucu $(5,0)$, $(4,2)$, dan $(0,4)$, cari nilai **maksimum** bagi $P = 6x + 8y$.',
            en: 'BOSS: Among vertices $(5,0)$, $(4,2)$, and $(0,4)$, find the **maximum** value of $P = 6x + 8y$.'
          },
          hint: {
            bm: 'Uji ketiga-tiga bucu dan bandingkan nilainya.',
            en: 'Evaluate all three vertices and compare them.'
          },
          explain: {
            bm: '$(5,0) \\to 30$, $(0,4) \\to 32$, dan $(4,2) \\to 6(4)+8(2) = 40$. Jadi maksimum ialah $40$.',
            en: '$(5,0) \\to 30$, $(0,4) \\to 32$, and $(4,2) \\to 6(4)+8(2) = 40$. So the maximum is $40$.'
          },
          visual: { kind: 'lp', badge: 'BOSS: SPM FINALE' }
        };
      }
    }
  ];

  G.register({
    id: 'prob-strategist',
    form: 5,
    chapIds: ['f5-c4', 'f5-c5', 'f5-c7'],
    icon: '📊',
    color: '#059669',
    title: { bm: 'Strategis Kebarangkalian & LP', en: 'Probability & LP Strategist' },
    subtitle: { bm: 'Pilihatur, gabungan, binomial, normal & pengaturcaraan linear.', en: 'Permutations, combinations, binomial, normal & LP.' },
    levels: probLevels,
    drawScene: drawProbBoard
  });
})(window.AddMathApp);
