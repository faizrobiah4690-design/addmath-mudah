/**
 * AddMath Mudah v6.0 — Phase 1 Algebra Rescue Engine (6 Bite-Sized Form 1–3 Missions)
 * Includes 6-Question Diagnostic Fast-Track & Just-In-Time Rescue Pills.
 * Pure zero-build IIFE attaching to window.AddMathApp.algebraRescue.
 */
window.AddMathApp = window.AddMathApp || {};

(function (App) {
  'use strict';

  const U = App.utils;

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function renderRich(str) {
    if (U && typeof U.renderMixed === 'function') return U.renderMixed(String(str == null ? '' : str));
    return escapeHtml(str);
  }

  const MISSIONS = [
    {
      id: 'alg-1',
      icon: '±',
      title: { bm: 'Tanda Negatif & Kurungan', en: 'Negative Signs & Brackets' },
      rule: {
        bm: 'Tanda tolak di luar kurungan menukar **setiap** tanda di dalam: $-(a - b) = -a + b$. Dan $(-3)^2 = 9$, tetapi $-3^2 = -9$!',
        en: 'A minus outside a bracket flips **every** sign inside: $-(a - b) = -a + b$. Also $(-3)^2 = 9$, whereas $-3^2 = -9$!'
      },
      trap: {
        bm: 'Lupa tukar tanda sebutan kedua apabila mengembangkan $-2(x - 3)$ — ramai tersilap tulis $-2x - 6$ bukannya $-2x + 6$!',
        en: 'Forgetting to flip the second sign when expanding $-2(x - 3)$ — writing $-2x - 6$ instead of $-2x + 6$!'
      },
      questions: [
        {
          q: { bm: 'Kembangkan $-2(x - 3)$:', en: 'Expand $-2(x - 3)$:' },
          options: { bm: ['$-2x - 6$', '$-2x + 6$', '$2x - 6$'], en: ['$-2x - 6$', '$-2x + 6$', '$2x - 6$'] },
          ans: 1,
          explain: { bm: '$-2 \\times x = -2x$ dan $-2 \\times (-3) = +6$. Jadi $-2x + 6$.', en: '$-2 \\times x = -2x$ and $-2 \\times (-3) = +6$. Result: $-2x + 6$.' }
        },
        {
          q: { bm: 'Hitung nilai $(-4)^2 - 3^2$:', en: 'Evaluate $(-4)^2 - 3^2$:' },
          options: { bm: ['$7$', '$-25$', '$25$'], en: ['$7$', '$-25$', '$25$'] },
          ans: 0,
          explain: { bm: '$(-4)^2 = 16$ dan $-3^2 = -9$. Maka $16 - 9 = 7$.', en: '$(-4)^2 = 16$ and $-3^2 = -9$. So $16 - 9 = 7$.' }
        },
        {
          q: { bm: 'Ringkaskan $5x - (2x - 7)$:', en: 'Simplify $5x - (2x - 7)$:' },
          options: { bm: ['$3x - 7$', '$3x + 7$', '$7x - 7$'], en: ['$3x - 7$', '$3x + 7$', '$7x - 7$'] },
          ans: 1,
          explain: { bm: '$5x - 2x + 7 = 3x + 7$ kerana $-(-7) = +7$.', en: '$5x - 2x + 7 = 3x + 7$ because $-(-7) = +7$.' }
        },
        {
          q: { bm: 'Jika $b = -6$, apakah nilai $-b$?', en: 'If $b = -6$, what is the value of $-b$?' },
          options: { bm: ['$-6$', '$6$', '$0$'], en: ['$-6$', '$6$', '$0$'] },
          ans: 1,
          explain: { bm: 'Dua tanda negatif bertemu menghasilkan positif: $-(-6) = 6$.', en: 'Double negative becomes positive: $-(-6) = 6$.' }
        },
        {
          q: { bm: 'Ringkaskan $-3(2y - 1) + 4y$:', en: 'Simplify $-3(2y - 1) + 4y$:' },
          options: { bm: ['$-2y + 3$', '$-2y - 3$', '$-10y + 3$'], en: ['$-2y + 3$', '$-2y - 3$', '$-10y + 3$'] },
          ans: 0,
          explain: { bm: '$-6y + 3 + 4y = -2y + 3$.', en: '$-6y + 3 + 4y = -2y + 3$.' }
        }
      ]
    },
    {
      id: 'alg-2',
      icon: '⇄',
      title: { bm: 'Tukar Perkara Rumus', en: 'Changing Subject of Formula' },
      rule: {
        bm: 'Bongkar dari **lapisan paling luar** ke dalam: $+\\leftrightarrow -$, $\\times \\leftrightarrow \\div$, kuasa dua $\\leftrightarrow$ punca kuasa dua.',
        en: 'Peel operations from the **outside in**: $+\\leftrightarrow -$, $\\times \\leftrightarrow \\div$, square $\\leftrightarrow$ square root.'
      },
      trap: {
        bm: 'Membahagi hanya satu sebutan di kanan apabila memindahkan pekali. Ingat: bahagi **seluruh** ungkapan di sebelah kanan!',
        en: 'Dividing only one term on the right side. Always divide the **entire** expression!'
      },
      questions: [
        {
          q: { bm: 'Jika $y = 2x - 5$, ungkapkan $x$ dalam sebutan $y$:', en: 'If $y = 2x - 5$, express $x$ in terms of $y$:' },
          options: { bm: ['$x = \\frac{y + 5}{2}$', '$x = \\frac{y - 5}{2}$', '$x = 2y + 5$'], en: ['$x = \\frac{y + 5}{2}$', '$x = \\frac{y - 5}{2}$', '$x = 2y + 5$'] },
          ans: 0,
          explain: { bm: '$y + 5 = 2x \\implies x = \\frac{y + 5}{2}$.', en: '$y + 5 = 2x \\implies x = \\frac{y + 5}{2}$.' }
        },
        {
          q: { bm: 'Jika $y = \\frac{x + 3}{4}$, apakah nilai $x$ apabila $y = 2$?', en: 'If $y = \\frac{x + 3}{4}$, what is $x$ when $y = 2$?' },
          options: { bm: ['$5$', '$8$', '$11$'], en: ['$5$', '$8$', '$11$'] },
          ans: 0,
          explain: { bm: 'Darab $4$: $8 = x + 3 \\implies x = 5$.', en: 'Multiply by $4$: $8 = x + 3 \\implies x = 5$.' }
        },
        {
          q: { bm: 'Diberi $v = u + at$, ungkapkan $t$:', en: 'Given $v = u + at$, make $t$ the subject:' },
          options: { bm: ['$t = \\frac{v - u}{a}$', '$t = \\frac{u - v}{a}$', '$t = v - u - a$'], en: ['$t = \\frac{v - u}{a}$', '$t = \\frac{u - v}{a}$', '$t = v - u - a$'] },
          ans: 0,
          explain: { bm: 'Tolak $u$ dahulu ($v - u = at$), kemudian bahagi $a$.', en: 'Subtract $u$ first ($v - u = at$), then divide by $a$.' }
        },
        {
          q: { bm: 'Diberi $A = \\frac{1}{2}bh$, ungkapkan $h$:', en: 'Given $A = \\frac{1}{2}bh$, make $h$ the subject:' },
          options: { bm: ['$h = \\frac{A}{2b}$', '$h = \\frac{2A}{b}$', '$h = 2Ab$'], en: ['$h = \\frac{A}{2b}$', '$h = \\frac{2A}{b}$', '$h = 2Ab$'] },
          ans: 1,
          explain: { bm: 'Darab $2$: $2A = bh \\implies h = \\frac{2A}{b}$.', en: 'Multiply by $2$: $2A = bh \\implies h = \\frac{2A}{b}$.' }
        },
        {
          q: { bm: 'Jika $y = 3 - 4x$, ungkapkan $x$ dalam sebutan $y$:', en: 'If $y = 3 - 4x$, express $x$ in terms of $y$:' },
          options: { bm: ['$x = \\frac{3 - y}{4}$', '$x = \\frac{y - 3}{4}$', '$x = \\frac{y + 3}{4}$'], en: ['$x = \\frac{3 - y}{4}$', '$x = \\frac{y - 3}{4}$', '$x = \\frac{y + 3}{4}$'] },
          ans: 0,
          explain: { bm: 'Pindah $-4x$ ke kiri: $4x = 3 - y \\implies x = \\frac{3 - y}{4}$.', en: 'Move $-4x$ left: $4x = 3 - y \\implies x = \\frac{3 - y}{4}$.' }
        }
      ]
    },
    {
      id: 'alg-3',
      icon: '÷',
      title: { bm: 'Pecahan Algebra', en: 'Algebraic Fractions' },
      rule: {
        bm: 'Tambah/tolak pecahan wajib **samakan penyebut**. Untuk persamaan $\\frac{a}{x} = b$, darab silang: $a = bx$ (dan ingat penyebut $\\neq 0$).',
        en: 'Always find a **common denominator** before adding/subtracting. For $\\frac{a}{x} = b$, cross-multiply: $a = bx$ (denominator $\\neq 0$).'
      },
      trap: {
        bm: 'Memotong $x$ secara salah seperti $\\frac{x + 2}{x} = 2$. Tidak boleh potong sebutan yang ditambah/ditolak!',
        en: 'Cancelling across addition like $\\frac{x + 2}{x} = 2$. You can only cancel common **factors**, never added terms!'
      },
      questions: [
        {
          q: { bm: 'Selesaikan $\\frac{12}{x} = 4$:', en: 'Solve $\\frac{12}{x} = 4$:' },
          options: { bm: ['$3$', '$48$', '$8$'], en: ['$3$', '$48$', '$8$'] },
          ans: 0,
          explain: { bm: '$12 = 4x \\implies x = 3$.', en: '$12 = 4x \\implies x = 3$.' }
        },
        {
          q: { bm: 'Ringkaskan $\\frac{x}{2} + \\frac{x}{3}$:', en: 'Simplify $\\frac{x}{2} + \\frac{x}{3}$:' },
          options: { bm: ['$\\frac{2x}{5}$', '$\\frac{5x}{6}$', '$\\frac{x}{6}$'], en: ['$\\frac{2x}{5}$', '$\\frac{5x}{6}$', '$\\frac{x}{6}$'] },
          ans: 1,
          explain: { bm: 'Samakan penyebut $6$: $\\frac{3x}{6} + \\frac{2x}{6} = \\frac{5x}{6}$.', en: 'Common denominator $6$: $\\frac{3x}{6} + \\frac{2x}{6} = \\frac{5x}{6}$.' }
        },
        {
          q: { bm: 'Nilai $x$ yang menyebabkan $\\frac{5}{2x - 6}$ tidak tertakrif ialah:', en: 'The value of $x$ making $\\frac{5}{2x - 6}$ undefined is:' },
          options: { bm: ['$0$', '$3$', '$5$'], en: ['$0$', '$3$', '$5$'] },
          ans: 1,
          explain: { bm: 'Tetapkan penyebut $= 0$: $2x - 6 = 0 \\implies x = 3$.', en: 'Set denominator $= 0$: $2x - 6 = 0 \\implies x = 3$.' }
        },
        {
          q: { bm: 'Ringkaskan $\\frac{2x + 4}{2}$:', en: 'Simplify $\\frac{2x + 4}{2}$:' },
          options: { bm: ['$x + 4$', '$x + 2$', '$2x + 2$'], en: ['$x + 4$', '$x + 2$', '$2x + 2$'] },
          ans: 1,
          explain: { bm: 'Faktorkan $2(x + 2)$ di atas, kemudian bahagi dengan $2$: jawapan $x + 2$.', en: 'Factor $2(x + 2)$ on top, then cancel $2$ to get $x + 2$.' }
        },
        {
          q: { bm: 'Selesaikan $\\frac{x - 1}{3} = 2$:', en: 'Solve $\\frac{x - 1}{3} = 2$:' },
          options: { bm: ['$5$', '$7$', '$6$'], en: ['$5$', '$7$', '$6$'] },
          ans: 1,
          explain: { bm: '$x - 1 = 6 \\implies x = 7$.', en: '$x - 1 = 6 \\implies x = 7$.' }
        }
      ]
    },
    {
      id: 'alg-4',
      icon: '()',
      title: { bm: 'Pemfaktoran Kuadratik', en: 'Quadratic Factorisation' },
      rule: {
        bm: 'Bagi $x^2 + bx + c = 0$, cari dua nombor yang **darab $= c$** dan **tambah $= b$**. Juga ingat beza kuasa dua: $x^2 - k^2 = (x - k)(x + k)$.',
        en: 'For $x^2 + bx + c = 0$, find two numbers that **multiply to $c$** and **add to $b$**. Also remember $x^2 - k^2 = (x - k)(x + k)$.'
      },
      trap: {
        bm: 'Lupa tukar tanda bila baca punca dari kurungan! $(x - 5)(x + 2) = 0$ memberi $x = 5$ atau $x = -2$, bukan $-5$ dan $2$.',
        en: 'Forgetting to flip signs when reading roots! $(x - 5)(x + 2) = 0$ gives $x = 5$ or $x = -2$, not $-5$ and $2$.'
      },
      questions: [
        {
          q: { bm: 'Faktorkan $x^2 - 9$:', en: 'Factorise $x^2 - 9$:' },
          options: { bm: ['$(x - 3)^2$', '$(x - 3)(x + 3)$', '$(x - 9)(x + 1)$'], en: ['$(x - 3)^2$', '$(x - 3)(x + 3)$', '$(x - 9)(x + 1)$'] },
          ans: 1,
          explain: { bm: 'Beza dua kuasa dua: $x^2 - 3^2 = (x - 3)(x + 3)$.', en: 'Difference of squares: $x^2 - 3^2 = (x - 3)(x + 3)$.' }
        },
        {
          q: { bm: 'Cari punca bagi $(x - 4)(x + 1) = 0$:', en: 'Find the roots of $(x - 4)(x + 1) = 0$:' },
          options: { bm: ['$x = 4, -1$', '$x = -4, 1$', '$x = 4, 1$'], en: ['$x = 4, -1$', '$x = -4, 1$', '$x = 4, 1$'] },
          ans: 0,
          explain: { bm: 'Tetapkan setiap kurungan $= 0$: $x - 4 = 0 \\implies 4$ dan $x + 1 = 0 \\implies -1$.', en: 'Set each bracket $= 0$: $x = 4$ or $x = -1$.' }
        },
        {
          q: { bm: 'Faktorkan $x^2 - 5x + 6$:', en: 'Factorise $x^2 - 5x + 6$:' },
          options: { bm: ['$(x - 2)(x - 3)$', '$(x + 2)(x + 3)$', '$(x - 6)(x + 1)$'], en: ['$(x - 2)(x - 3)$', '$(x + 2)(x + 3)$', '$(x - 6)(x + 1)$'] },
          ans: 0,
          explain: { bm: '$-2 \\times (-3) = +6$ dan $-2 + (-3) = -5$.', en: '$-2 \\times (-3) = +6$ and $-2 + (-3) = -5$.' }
        },
        {
          q: { bm: 'Faktorkan penuh $2x^2 - 8x$:', en: 'Factorise $2x^2 - 8x$ completely:' },
          options: { bm: ['$2(x^2 - 4x)$', '$2x(x - 4)$', '$x(2x - 8)$'], en: ['$2(x^2 - 4x)$', '$2x(x - 4)$', '$x(2x - 8)$'] },
          ans: 1,
          explain: { bm: 'Keluarkan faktor sepunya terbesar iaitu $2x$: $2x(x - 4)$.', en: 'Pull out the highest common factor $2x$: $2x(x - 4)$.' }
        },
        {
          q: { bm: 'Kembangkan $(x + 3)^2$:', en: 'Expand $(x + 3)^2$:' },
          options: { bm: ['$x^2 + 9$', '$x^2 + 6x + 9$', '$x^2 + 3x + 9$'], en: ['$x^2 + 9$', '$x^2 + 6x + 9$', '$x^2 + 3x + 9$'] },
          ans: 1,
          explain: { bm: 'Jangan lupa sebutan tengah $2(x)(3) = 6x$! Jadi $x^2 + 6x + 9$.', en: 'Never forget the middle term $2(x)(3) = 6x$! Result: $x^2 + 6x + 9$.' }
        }
      ]
    },
    {
      id: 'alg-5',
      icon: 'xⁿ',
      title: { bm: 'Indeks & Punca Asas', en: 'Basic Indices & Roots' },
      rule: {
        bm: 'Darab asas sama → **tambah kuasa** ($a^m \\cdot a^n = a^{m+n}$). Bahagi → **tolak kuasa**. Kuasa sifar $a^0 = 1$, negatif $a^{-n} = \\frac{1}{a^n}$.',
        en: 'Multiply same base → **add powers**. Divide → **subtract powers**. Zero power $a^0 = 1$, negative $a^{-n} = \\frac{1}{a^n}$.'
      },
      trap: {
        bm: 'Menyangka $5^0 = 0$ atau $2^3 \\times 2^2 = 4^5$. Asas tidak didarab apabila menggunakan hukum indeks!',
        en: 'Thinking $5^0 = 0$ or $2^3 \\times 2^2 = 4^5$. Keep the base unchanged when adding powers!'
      },
      questions: [
        {
          q: { bm: 'Ringkaskan $a^3 \\times a^4$:', en: 'Simplify $a^3 \\times a^4$:' },
          options: { bm: ['$a^{12}$', '$a^7$', '$2a^7$'], en: ['$a^{12}$', '$a^7$', '$2a^7$'] },
          ans: 1,
          explain: { bm: 'Tambah kuasa: $3 + 4 = 7 \\implies a^7$.', en: 'Add exponents: $3 + 4 = 7 \\implies a^7$.' }
        },
        {
          q: { bm: 'Apakah nilai bagi $7^0 + 2^{-1}$?', en: 'What is the value of $7^0 + 2^{-1}$?' },
          options: { bm: ['$0.5$', '$1.5$', '$-1$'], en: ['$0.5$', '$1.5$', '$-1$'] },
          ans: 1,
          explain: { bm: '$7^0 = 1$ dan $2^{-1} = 0.5$. Maka $1 + 0.5 = 1.5$.', en: '$7^0 = 1$ and $2^{-1} = 0.5$. Total: $1.5$.' }
        },
        {
          q: { bm: 'Tulis $\\sqrt{x}$ dalam bentuk indeks:', en: 'Write $\\sqrt{x}$ in index form:' },
          options: { bm: ['$x^2$', '$x^{1/2}$', '$x^{-1}$'], en: ['$x^2$', '$x^{1/2}$', '$x^{-1}$'] },
          ans: 1,
          explain: { bm: 'Punca kuasa dua bersamaan kuasa pecahan $\\frac{1}{2}$.', en: 'A square root equals the fractional exponent $\\frac{1}{2}$.' }
        },
        {
          q: { bm: 'Ringkaskan $(x^2)^3$:', en: 'Simplify $(x^2)^3$:' },
          options: { bm: ['$x^5$', '$x^6$', '$x^8$'], en: ['$x^5$', '$x^6$', '$x^8$'] },
          ans: 1,
          explain: { bm: 'Kuasa dalam kuasa → **darab**: $2 \\times 3 = 6$.', en: 'Power of a power → **multiply**: $2 \\times 3 = 6$.' }
        },
        {
          q: { bm: 'Selesaikan $2^x = 16$:', en: 'Solve $2^x = 16$:' },
          options: { bm: ['$3$', '$4$', '$8$'], en: ['$3$', '$4$', '$8$'] },
          ans: 1,
          explain: { bm: 'Tukar $16 = 2^4$, maka $x = 4$.', en: 'Rewrite $16 = 2^4$, therefore $x = 4$.' }
        }
      ]
    },
    {
      id: 'alg-6',
      icon: '↗',
      title: { bm: 'Garis Lurus y = mx + c', en: 'Straight Line y = mx + c' },
      rule: {
        bm: 'Kecerunan $m = \\frac{y_2 - y_1}{x_2 - x_1}$, dan $c$ ialah pintasan-$y$ (nilai $y$ bila $x = 0$). Dua garis selari berkongsi $m$ sama.',
        en: 'Gradient $m = \\frac{y_2 - y_1}{x_2 - x_1}$, and $c$ is the $y$-intercept (when $x = 0$). Parallel lines share the same $m$.'
      },
      trap: {
        bm: 'Terbalikkan formula kecerunan menjadi $\\frac{x_2 - x_1}{y_2 - y_1}$ atau lupa susun jadi $y$ tunggal dahulu sebelum baca $m$!',
        en: 'Flipping gradient upside down as $\\frac{x_2 - x_1}{y_2 - y_1}$, or reading $m$ before isolating $y$!'
      },
      questions: [
        {
          q: { bm: 'Apakah kecerunan bagi garis $y = 3x - 7$?', en: 'What is the gradient of $y = 3x - 7$?' },
          options: { bm: ['$-7$', '$3$', '$-3$'], en: ['$-7$', '$3$', '$-3$'] },
          ans: 1,
          explain: { bm: 'Dalam $y = mx + c$, pekali $x$ ialah $m = 3$.', en: 'In $y = mx + c$, the coefficient of $x$ is $m = 3$.' }
        },
        {
          q: { bm: 'Kira kecerunan melalui titik $(1, 2)$ dan $(3, 8)$:', en: 'Find the gradient through $(1, 2)$ and $(3, 8)$:' },
          options: { bm: ['$3$', '$\\frac{1}{3}$', '$5$'], en: ['$3$', '$\\frac{1}{3}$', '$5$'] },
          ans: 0,
          explain: { bm: '$m = \\frac{8 - 2}{3 - 1} = \\frac{6}{2} = 3$.', en: '$m = \\frac{8 - 2}{3 - 1} = \\frac{6}{2} = 3$.' }
        },
        {
          q: { bm: 'Apakah pintasan-$y$ bagi $2y = 6x + 8$?', en: 'What is the $y$-intercept of $2y = 6x + 8$?' },
          options: { bm: ['$8$', '$4$', '$3$'], en: ['$8$', '$4$', '$3$'] },
          ans: 1,
          explain: { bm: 'Bahagi seluruh persamaan dengan $2$: $y = 3x + 4 \\implies c = 4$.', en: 'Divide through by $2$: $y = 3x + 4 \\implies c = 4$.' }
        },
        {
          q: { bm: 'Cari kecerunan bagi garis $y = -2x + 5$:', en: 'Find the gradient of $y = -2x + 5$:' },
          options: { bm: ['$2$', '$-2$', '$5$'], en: ['$2$', '$-2$', '$5$'] },
          ans: 1,
          explain: { bm: 'Tanda negatif ikut pekali $x$, jadi $m = -2$.', en: 'Keep the negative sign with $x$: $m = -2$.' }
        },
        {
          q: { bm: 'Garis selari dengan $y = 4x - 1$ mempunyai kecerunan:', en: 'A line parallel to $y = 4x - 1$ has gradient:' },
          options: { bm: ['$4$', '$-\\frac{1}{4}$', '$-1$'], en: ['$4$', '$-\\frac{1}{4}$', '$-1$'] },
          ans: 0,
          explain: { bm: 'Garis selari sentiasa mempunyai kecerunan yang sama: $m = 4$.', en: 'Parallel lines always share the exact same gradient: $m = 4$.' }
        }
      ]
    }
  ];

  const CHAP_TO_RESCUE = {
    'f4-c1': 'alg-2',
    'f4-c2': 'alg-4',
    'f4-c3': 'alg-1',
    'f4-c4': 'alg-5',
    'f4-c5': 'alg-5',
    'f4-c6': 'alg-6',
    'f4-c7': 'alg-6',
    'f4-c8': 'alg-1',
    'f4-c9': 'alg-2',
    'f4-c10': 'alg-2',
    'f5-c1': 'alg-3',
    'f5-c2': 'alg-5',
    'f5-c3': 'alg-5',
    'f5-c4': 'alg-1',
    'f5-c5': 'alg-2',
    'f5-c6': 'alg-4',
    'f5-c7': 'alg-6',
    'f5-c8': 'alg-4'
  };

  let session = {
    mode: 'mission', // 'mission' | 'diag'
    missionId: 'alg-1',
    qIdx: 0,
    score: 0,
    locked: null,
    finished: false,
    diagMissed: []
  };

  function getMission(id) {
    return MISSIONS.find((m) => m.id === id) || MISSIONS[0];
  }

  function getDiagnosticQuestions() {
    return MISSIONS.map((m) => ({
      missionId: m.id,
      missionTitle: m.title,
      q: m.questions[0].q,
      options: m.questions[0].options,
      ans: m.questions[0].ans,
      explain: m.questions[0].explain
    }));
  }

  function getRescuePill(chapId, errorCode, lang) {
    const bm = lang === 'bm';
    let targetId = CHAP_TO_RESCUE[chapId] || 'alg-1';
    if (errorCode === 'J') targetId = 'alg-1';
    const m = getMission(targetId);
    return {
      missionId: m.id,
      label: bm ? `Misi 5 Minit: ${m.title.bm}` : `5-Min Rescue: ${m.title.en}`,
      cta: bm ? `🩺 Sangkut algebra? Baiki "${m.title.bm}"` : `🩺 Algebra slip? Fix "${m.title.en}"`
    };
  }

  function startMission(missionId) {
    const m = getMission(missionId);
    session = {
      mode: 'mission',
      missionId: m.id,
      qIdx: 0,
      score: 0,
      locked: null,
      finished: false,
      diagMissed: []
    };
  }

  function startDiagnostic() {
    session = {
      mode: 'diag',
      missionId: 'diag',
      qIdx: 0,
      score: 0,
      locked: null,
      finished: false,
      diagMissed: []
    };
  }

  function renderView(container, state, lang) {
    const bm = lang === 'bm';
    const L = (a, b) => (bm ? a : b);
    const cikguSvg = App.tuition && App.tuition.renderCikguAvatarSvg
      ? App.tuition.renderCikguAvatarSvg(session.finished ? (session.score >= (session.mode === 'diag' ? 5 : 4) ? 'celebrate' : 'repair') : 'coach', 54)
      : '';

    if (session.mode === 'diag') {
      const dQs = getDiagnosticQuestions();
      if (session.finished) {
        const fastTracked = session.score >= 5;
        container.innerHTML = `
          <div id="algebra-rescue-root" class="tc-session-card anim-in">
            <div class="tc-session-top">
              <button type="button" class="btn btn-outline btn-sm" data-exit-tuition="1">← ${L('Kembali ke Kempen', 'Back to Campaign')}</button>
              <span class="tc-step-badge">${L('Ujian Pantas Algebra', 'Algebra Fast-Track')}</span>
            </div>
            <div class="tc-summary-center">
              ${cikguSvg}
              <h2>${fastTracked ? L('Lulus Pantas Algebra! 🎉', 'Algebra Fast-Tracked! 🎉') : L('Bagus! Kita Tahu Mana Perlu Dibaiki', 'Great Check! We Know What to Fix')}</h2>
              <div class="tc-big-score xp-num">${session.score} / ${dQs.length}</div>
              <p class="tc-muted">
                ${fastTracked
                  ? L('Asas algebra T1–T3 anda mantap! Semua 6 misi Penyelamat Algebra telah ditanda lulus (+40 XP).', 'Your Form 1–3 algebra reflexes are strong! All 6 Algebra Rescue missions are fast-tracked (+40 XP).')
                  : L('Jangan risau — misi bertanda di bawah hanya ambil ~5 minit setiap satu untuk baiki asas sebelum masuk soalan SPM.', 'No worries — each flagged mission below takes just ~5 min to patch before tackling SPM questions.')}
              </p>
              ${session.diagMissed.length ? `
                <div class="tc-alg-pills" style="justify-content:center;margin:12px 0;">
                  ${session.diagMissed.map((mid) => {
                    const ms = getMission(mid);
                    return `<button type="button" class="btn btn-primary btn-sm" data-start-alg="${mid}">🩺 ${escapeHtml(bm ? ms.title.bm : ms.title.en)}</button>`;
                  }).join('')}
                </div>
              ` : ''}
              <div class="tc-cta-row" style="justify-content:center;margin-top:14px;">
                <button type="button" class="btn btn-primary" data-exit-tuition="1">${L('Kembali ke Kempen Tuisyen →', 'Return to Tuition Campaign →')}</button>
              </div>
            </div>
          </div>
        `;
        return;
      }

      const item = dQs[session.qIdx];
      const opts = bm ? item.options.bm : item.options.en;
      const locked = session.locked;
      container.innerHTML = `
        <div id="algebra-rescue-root" class="tc-session-card anim-in">
          <div class="tc-session-top">
            <button type="button" class="btn btn-outline btn-sm" data-exit-tuition="1">← ${L('Kembali', 'Back')}</button>
            <span class="tc-step-badge xp-num">⚡ ${L(`Ujian Pantas ${session.qIdx + 1}/${dQs.length}`, `Fast-Track ${session.qIdx + 1}/${dQs.length}`)}</span>
          </div>
          <div class="tc-progress-track"><div class="tc-progress-fill" style="width:${Math.round(((session.qIdx + (locked !== null ? 1 : 0)) / dQs.length) * 100)}%;"></div></div>
          <div class="tc-skill-tag">${escapeHtml(bm ? item.missionTitle.bm : item.missionTitle.en)}</div>
          <h3 class="tc-q-prompt">${renderRich(bm ? item.q.bm : item.q.en)}</h3>
          <div class="tc-choice-list">
            ${opts.map((opt, idx) => {
              let cls = 'btn btn-outline tc-choice-btn';
              let ico = '';
              if (locked !== null) {
                if (idx === item.ans) { cls += ' is-correct'; ico = '✅'; }
                else if (idx === locked) { cls += ' is-wrong'; ico = '💡'; }
              }
              return `<button type="button" class="${cls}" data-alg-opt="${idx}" ${locked !== null ? 'disabled' : ''}><span>${renderRich(opt)}</span><span>${ico}</span></button>`;
            }).join('')}
          </div>
          ${locked !== null ? `
            <div class="tc-feedback ${locked === item.ans ? 'ok' : 'warn'} anim-in">
              <strong>${locked === item.ans ? L('Tepat! Asas mantap.', 'Spot on! Solid reflex.') : L('Takpe! Semak tip ringkas ini:', 'No worries! Quick takeaway:')}</strong>
              <div>${renderRich(bm ? item.explain.bm : item.explain.en)}</div>
              <div style="margin-top:10px;">
                <button type="button" class="btn btn-primary btn-sm" data-alg-next="1">${session.qIdx + 1 < dQs.length ? L('Soalan Seterusnya →', 'Next Question →') : L('Lihat Keputusan →', 'See Result →')}</button>
              </div>
            </div>
          ` : ''}
        </div>
      `;
      return;
    }

    // Standard 5-question Algebra Rescue Mission
    const mission = getMission(session.missionId);
    if (session.finished) {
      const passed = session.score >= 3;
      const curIdx = MISSIONS.findIndex((m) => m.id === mission.id);
      const nextM = MISSIONS[(curIdx + 1) % MISSIONS.length];
      container.innerHTML = `
        <div id="algebra-rescue-root" class="tc-session-card anim-in">
          <div class="tc-session-top">
            <button type="button" class="btn btn-outline btn-sm" data-exit-tuition="1">← ${L('Kembali ke Kempen', 'Back to Campaign')}</button>
            <span class="tc-step-badge">${escapeHtml(bm ? mission.title.bm : mission.title.en)}</span>
          </div>
          <div class="tc-summary-center">
            ${cikguSvg}
            <h2>${passed ? L('Misi Algebra Berjaya! 🎉', 'Algebra Mission Cleared! 🎉') : L('Hampir Berjaya — Cuba Sekali Lagi!', 'Almost There — Try One More Run!')}</h2>
            <div class="tc-big-score xp-num">${session.score} / ${mission.questions.length}</div>
            <p class="tc-muted">
              ${passed
                ? L('Refleks algebra ini sudah kukuh! Anda dapat +30 XP dan kemahiran ini dikira lulus.', 'This algebra reflex is locked in! +30 XP awarded and mission marked cleared.')
                : L('Dapatkan sekurang-kurangnya 3/5 untuk tanda lulus. Jangan risau — setiap percubaan menguatkan ingatan!', 'Score at least 3/5 to clear. Every attempt builds real exam muscle memory!')}
            </p>
            <div class="tc-cta-row" style="justify-content:center;margin-top:14px;">
              <button type="button" class="btn btn-outline" data-start-alg="${mission.id}">🔄 ${L('Ulang Misi Ini', 'Retry Mission')}</button>
              <button type="button" class="btn btn-primary" data-start-alg="${nextM.id}">${L(`Misi Seterusnya: ${nextM.title.bm} →`, `Next: ${nextM.title.en} →`)}</button>
            </div>
          </div>
        </div>
      `;
      return;
    }

    const qItem = mission.questions[session.qIdx];
    const opts = bm ? qItem.options.bm : qItem.options.en;
    const locked = session.locked;
    container.innerHTML = `
      <div id="algebra-rescue-root" class="tc-session-card anim-in">
        <div class="tc-session-top">
          <button type="button" class="btn btn-outline btn-sm" data-exit-tuition="1">← ${L('Kembali ke Kempen', 'Back to Campaign')}</button>
          <span class="tc-step-badge xp-num">${mission.icon} ${L(`Soalan ${session.qIdx + 1}/${mission.questions.length}`, `Q${session.qIdx + 1}/${mission.questions.length}`)}</span>
        </div>
        <div class="tc-progress-track"><div class="tc-progress-fill" style="width:${Math.round(((session.qIdx + (locked !== null ? 1 : 0)) / mission.questions.length) * 100)}%;"></div></div>
        <h2 class="tc-mission-title">${escapeHtml(bm ? mission.title.bm : mission.title.en)}</h2>
        <div class="tc-rule-grid">
          <div class="tc-rule-box"><strong>📌 ${L('Peraturan Pantas:', 'Quick Rule:')}</strong> ${renderRich(bm ? mission.rule.bm : mission.rule.en)}</div>
          <div class="tc-trap-box"><strong>⚠️ ${L('Perangkap Biasa:', 'Common Trap:')}</strong> ${renderRich(bm ? mission.trap.bm : mission.trap.en)}</div>
        </div>
        <h3 class="tc-q-prompt">${renderRich(bm ? qItem.q.bm : qItem.q.en)}</h3>
        <div class="tc-choice-list">
          ${opts.map((opt, idx) => {
            let cls = 'btn btn-outline tc-choice-btn';
            let ico = '';
            if (locked !== null) {
              if (idx === qItem.ans) { cls += ' is-correct'; ico = '✅'; }
              else if (idx === locked) { cls += ' is-wrong'; ico = '💡'; }
            }
            return `<button type="button" class="${cls}" data-alg-opt="${idx}" ${locked !== null ? 'disabled' : ''}><span>${renderRich(opt)}</span><span>${ico}</span></button>`;
          }).join('')}
        </div>
        ${locked !== null ? `
          <div class="tc-feedback ${locked === qItem.ans ? 'ok' : 'warn'} anim-in">
            <strong>${locked === qItem.ans ? L('Tepat sekali! 👍', 'Nailed it! 👍') : L('Takpe salah! Ini cara betulnya:', 'No stress! Here is the clean way:')}</strong>
            <div>${renderRich(bm ? qItem.explain.bm : qItem.explain.en)}</div>
            <div style="margin-top:10px;">
              <button type="button" class="btn btn-primary btn-sm" data-alg-next="1">${session.qIdx + 1 < mission.questions.length ? L('Soalan Seterusnya →', 'Next Question →') : L('Tamatkan Misi →', 'Finish Mission →')}</button>
            </div>
          </div>
        ` : ''}
      </div>
    `;
  }

  function handleClick(e, state, lang, helpers) {
    const optBtn = e.target.closest && e.target.closest('[data-alg-opt]');
    if (optBtn && session.locked === null) {
      const idx = Number(optBtn.getAttribute('data-alg-opt'));
      session.locked = idx;
      if (session.mode === 'diag') {
        const dQs = getDiagnosticQuestions();
        const cur = dQs[session.qIdx];
        if (idx === cur.ans) session.score++;
        else session.diagMissed.push(cur.missionId);
      } else {
        const m = getMission(session.missionId);
        const cur = m.questions[session.qIdx];
        if (idx === cur.ans) session.score++;
      }
      if (helpers && helpers.render) helpers.render();
      return true;
    }

    const nextBtn = e.target.closest && e.target.closest('[data-alg-next]');
    if (nextBtn) {
      const t = App.tuition && App.tuition.ensureTuitionState(state);
      const total = session.mode === 'diag' ? getDiagnosticQuestions().length : getMission(session.missionId).questions.length;
      if (session.qIdx + 1 < total) {
        session.qIdx++;
        session.locked = null;
      } else {
        session.finished = true;
        session.locked = null;
        const today = App.gamify && App.gamify.formatLocalDate ? App.gamify.formatLocalDate(new Date()) : '';
        if (session.mode === 'diag' && t) {
          t.algebraDiagScore = session.score;
          if (session.score >= 5) {
            t.algebraFastTracked = true;
            if (helpers && helpers.awardXP) helpers.awardXP(40);
            if (App.gamify && App.gamify.fireConfetti) App.gamify.fireConfetti();
          } else if (helpers && helpers.saveState) {
            helpers.saveState();
          }
        } else if (t) {
          const prev = t.algebraDone[session.missionId] || { bestScore: 0, passed: false, date: today };
          const passed = session.score >= 3;
          t.algebraDone[session.missionId] = {
            bestScore: Math.max(prev.bestScore || 0, session.score),
            passed: Boolean(prev.passed || passed),
            date: today
          };
          if (passed && helpers && helpers.awardXP) {
            helpers.awardXP(prev.passed ? 15 : 30);
            if (App.gamify && App.gamify.fireConfetti) App.gamify.fireConfetti();
          } else if (helpers && helpers.saveState) {
            helpers.saveState();
          }
        }
      }
      if (helpers && helpers.render) helpers.render();
      return true;
    }

    return false;
  }

  App.algebraRescue = {
    MISSIONS,
    CHAP_TO_RESCUE,
    getMission,
    getDiagnosticQuestions,
    getRescuePill,
    startMission,
    startDiagnostic,
    renderView,
    handleClick
  };
})(window.AddMathApp);
