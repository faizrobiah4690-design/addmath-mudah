/**
 * AddMath Mudah — Diagnostik Awal, Semakan Pantas Poster, Penjajaran DSKP KSSM & Laporan Ibu Bapa
 */
window.AddMathApp = window.AddMathApp || {};

(function (App) {
  'use strict';

  const diagnosticQuestions = [
    {
      id: 'diag-f4-c1',
      chapId: 'f4-c1',
      form: 4,
      code: 'P',
      q: {
        bm: 'Antara berikut, hubungan manakah BUKAN suatu fungsi?',
        en: 'Which of the following relations is NOT a valid function?'
      },
      options: {
        bm: ['Satu-ke-satu', 'Banyak-ke-satu', 'Satu-ke-banyak'],
        en: ['One-to-one', 'Many-to-one', 'One-to-many']
      },
      ans: 2,
      explain: {
        bm: 'Suatu fungsi mewajibkan setiap objek memetakan tepat satu imej sahaja. Hubungan satu-ke-banyak mempunyai lebih daripada satu imej.',
        en: 'A function requires each object to map to exactly one image. A one-to-many relation maps one input to multiple outputs.'
      }
    },
    {
      id: 'diag-f4-c2',
      chapId: 'f4-c2',
      form: 4,
      code: 'K',
      q: {
        bm: 'Bagi $2x^2 - 8x + 5 = 0$, apakah hasil tambah punca ($\\alpha + \\beta$)?',
        en: 'For $2x^2 - 8x + 5 = 0$, what is the sum of roots ($\\alpha + \\beta$)?'
      },
      options: {
        bm: ['$-4$', '$4$', '$2.5$'],
        en: ['$-4$', '$4$', '$2.5$']
      },
      ans: 1,
      explain: {
        bm: 'Guna rumus $-\\frac{b}{a} = -\\frac{-8}{2} = 4$. Berhati-hati dengan tanda negatif berganda!',
        en: 'Use $-\\frac{b}{a} = -\\frac{-8}{2} = 4$. Watch out for the double negative sign!'
      }
    },
    {
      id: 'diag-f4-c4',
      chapId: 'f4-c4',
      form: 4,
      code: 'K',
      q: {
        bm: 'Apakah nilai bagi $\\log_2 8 + \\log_2 1$?',
        en: 'What is the value of $\\log_2 8 + \\log_2 1$?'
      },
      options: {
        bm: ['$3$', '$4$', '$8$'],
        en: ['$3$', '$4$', '$8$']
      },
      ans: 0,
      explain: {
        bm: '$\\log_2 8 = 3$ kerana $2^3 = 8$, dan $\\log_2 1 = 0$. Maka $3 + 0 = 3$.',
        en: '$\\log_2 8 = 3$ since $2^3 = 8$, and $\\log_2 1 = 0$. Therefore $3 + 0 = 3$.'
      }
    },
    {
      id: 'diag-f4-c7',
      chapId: 'f4-c7',
      form: 4,
      code: 'J',
      q: {
        bm: 'Satu garis lurus mempunyai kecerunan $m_1 = 2$. Apakah kecerunan garis yang berserenjang dengannya?',
        en: 'A straight line has gradient $m_1 = 2$. What is the gradient of a line perpendicular to it?'
      },
      options: {
        bm: ['$2$', '$\\frac{1}{2}$', '$-\\frac{1}{2}$'],
        en: ['$2$', '$\\frac{1}{2}$', '$-\\frac{1}{2}$']
      },
      ans: 2,
      explain: {
        bm: 'Untuk garis berserenjang, $m_1 m_2 = -1$. Maka $m_2 = -\\frac{1}{2}$.',
        en: 'For perpendicular lines, $m_1 m_2 = -1$. Thus $m_2 = -\\frac{1}{2}$.'
      }
    },
    {
      id: 'diag-f5-c2',
      chapId: 'f5-c2',
      form: 5,
      code: 'K',
      q: {
        bm: 'Jika $y = 3x^2 - 5x + 7$, apakah terbitan pertama $\\frac{dy}{dx}$?',
        en: 'If $y = 3x^2 - 5x + 7$, what is the first derivative $\\frac{dy}{dx}$?'
      },
      options: {
        bm: ['$6x - 5$', '$6x - 5 + 7$', '$3x - 5$'],
        en: ['$6x - 5$', '$6x - 5 + 7$', '$3x - 5$']
      },
      ans: 0,
      explain: {
        bm: 'Mengikut petua kuasa, $\\frac{d}{dx}(3x^2) = 6x$, $\\frac{d}{dx}(-5x) = -5$, dan terbitan pemalar $7$ ialah $0$.',
        en: 'By the power rule, $\\frac{d}{dx}(3x^2) = 6x$, $\\frac{d}{dx}(-5x) = -5$, and the derivative of the constant $7$ is $0$.'
      }
    },
    {
      id: 'diag-f5-c5',
      chapId: 'f5-c5',
      form: 5,
      code: 'P',
      q: {
        bm: 'Diberi $X \\sim N(50, 16)$. Apakah nilai sisihan piawai $\\sigma$ untuk skor-$Z$?',
        en: 'Given $X \\sim N(50, 16)$, what is the standard deviation $\\sigma$ for the $Z$-score?'
      },
      options: {
        bm: ['$16$', '$8$', '$4$'],
        en: ['$16$', '$8$', '$4$']
      },
      ans: 2,
      explain: {
        bm: 'Dalam $N(\\mu, \\sigma^2)$, nombor kedua ialah varians ($\\sigma^2 = 16$). Ambil punca kuasa dua untuk mendapat $\\sigma = 4$.',
        en: 'In $N(\\mu, \\sigma^2)$, the second value is variance ($\\sigma^2 = 16$). Take the square root to get $\\sigma = 4$.'
      }
    }
  ];

  function evaluateDiagnostic(answers, form) {
    const targetForm = Number(form) === 5 ? 5 : 4;
    const isArr = Array.isArray(answers);
    let score = 0;
    const codeCounts = { P: 0, K: 0, J: 0 };
    const missedChaps = [];

    diagnosticQuestions.forEach((item, idx) => {
      const picked = isArr ? answers[idx] : (answers && answers[item.id]);
      const ok = Number(picked) === item.ans;
      if (ok) {
        score++;
      } else {
        if (codeCounts[item.code] !== undefined) codeCounts[item.code]++;
        missedChaps.push({ chapId: item.chapId, form: item.form });
      }
    });

    const total = diagnosticQuestions.length;
    let level = 'beginner';
    if (score >= 5) level = 'confident';
    else if (score >= 3) level = 'developing';

    // Prioritize missed chapters matching student's form first
    missedChaps.sort((a, b) => (a.form === targetForm ? 0 : 1) - (b.form === targetForm ? 0 : 1));
    const recommendedChaps = [];
    missedChaps.forEach((m) => {
      if (!recommendedChaps.includes(m.chapId) && recommendedChaps.length < 3) {
        recommendedChaps.push(m.chapId);
      }
    });
    if (recommendedChaps.length === 0) {
      const fallback = targetForm === 5 ? ['f5-c1', 'f5-c2', 'f5-c6'] : ['f4-c1', 'f4-c2', 'f4-c4'];
      fallback.forEach((id) => recommendedChaps.push(id));
    }

    const weakestCodes = Object.keys(codeCounts)
      .filter((k) => codeCounts[k] > 0)
      .sort((a, b) => codeCounts[b] - codeCounts[a]);

    let summary;
    if (level === 'confident') {
      summary = {
        bm: `Cemerlang! Anda mendapat ${score}/${total}. Teruskan terus ke TP3–TP4 dan cabar mod Sederhana/Sukar dalam 7 Games!`,
        en: `Excellent! You scored ${score}/${total}. Jump straight into TP3–TP4 and tackle Medium/Hard modes in the 7 Games!`
      };
    } else if (level === 'developing') {
      summary = {
        bm: `Asas yang baik (${score}/${total})! Fokus kukuhkan bab cadangan bermula daripada TP1–TP2 sebelum naik ke soalan KBAT.`,
        en: `Solid foundation (${score}/${total})! Strengthen your recommended chapters starting from TP1–TP2 before moving up to HOTS.`
      };
    } else {
      summary = {
        bm: `Permulaan yang tepat (${score}/${total})! Mulakan perlahan dengan Poster & TP1–TP2 pada bab cadangan — bina keyakinan langkah demi langkah.`,
        en: `Great starting point (${score}/${total})! Start gently with Posters and TP1–TP2 on your recommended chapters to build confidence step by step.`
      };
    }

    return {
      score,
      total,
      level,
      recommendedChaps,
      weakestCodes,
      summary
    };
  }

  const posterQuickChecks = {
    'f4-c1': {
      q: { bm: 'Bagi $f(x) = 2x + 3$, apakah nilai $f^{-1}(7)$?', en: 'For $f(x) = 2x + 3$, what is the value of $f^{-1}(7)$?' },
      options: { bm: ['$2$', '$5$', '$17$'], en: ['$2$', '$5$', '$17$'] },
      ans: 0,
      explain: { bm: 'Selesaikan $2x + 3 = 7 \\implies 2x = 4 \\implies x = 2$.', en: 'Solve $2x + 3 = 7 \\implies 2x = 4 \\implies x = 2$.' }
    },
    'f4-c2': {
      q: { bm: 'Apakah titik pusingan bagi $f(x) = (x - 3)^2 + 5$?', en: 'What is the turning point of $f(x) = (x - 3)^2 + 5$?' },
      options: { bm: ['$(-3, 5)$', '$(3, 5)$', '$(3, -5)$'], en: ['$(-3, 5)$', '$(3, 5)$', '$(3, -5)$'] },
      ans: 1,
      explain: { bm: 'Dalam bentuk verteks $a(x - h)^2 + k$, titik pusingan ialah $(h, k) = (3, 5)$.', en: 'In vertex form $a(x - h)^2 + k$, the turning point is $(h, k) = (3, 5)$.' }
    },
    'f4-c3': {
      q: { bm: 'Untuk menyelesaikan 3 pemboleh ubah $(x, y, z)$, sekurang-kurangnya berapa persamaan linear diperlukan?', en: 'To solve uniquely for 3 variables $(x, y, z)$, how many linear equations are needed?' },
      options: { bm: ['$2$', '$3$', '$4$'], en: ['$2$', '$3$', '$4$'] },
      ans: 1,
      explain: { bm: 'Tiga pemboleh ubah memerlukan 3 persamaan tak bersandar.', en: 'Three unknowns require 3 independent equations.' }
    },
    'f4-c4': {
      q: { bm: 'Ringkaskan $\\log_a m + \\log_a n$:', en: 'Simplify $\\log_a m + \\log_a n$:' },
      options: { bm: ['$\\log_a(m + n)$', '$\\log_a(mn)$', '$(\\log_a m)(\\log_a n)$'], en: ['$\\log_a(m + n)$', '$\\log_a(mn)$', '$(\\log_a m)(\\log_a n)$'] },
      ans: 1,
      explain: { bm: 'Hasil tambah dua logaritma sama asas menjadi logaritma bagi hasil darab.', en: 'Adding two logs of the same base gives the log of their product.' }
    },
    'f4-c5': {
      q: { bm: 'Bagi janjang aritmetik $4, 7, 10, \\dots$, apakah beza sepunya $d$?', en: 'For the arithmetic progression $4, 7, 10, \\dots$, what is the common difference $d$?' },
      options: { bm: ['$2$', '$3$', '$4$'], en: ['$2$', '$3$', '$4$'] },
      ans: 1,
      explain: { bm: '$d = T_2 - T_1 = 7 - 4 = 3$.', en: '$d = T_2 - T_1 = 7 - 4 = 3$.' }
    },
    'f4-c6': {
      q: { bm: 'Dalam hukum linear $Y = mX + c$, nilai $c$ dibaca daripada:', en: 'In linear law $Y = mX + c$, the value of $c$ is read from the:' },
      options: { bm: ['Kecerunan graf', 'Pintasan paksi-$Y$', 'Pintasan paksi-$X$'], en: ['Graph gradient', '$Y$-intercept', '$X$-intercept'] },
      ans: 1,
      explain: { bm: 'Apabila $X = 0$, $Y = c$ ialah pintasan pada paksi menegak $Y$.', en: 'When $X = 0$, $Y = c$ is the vertical $Y$-intercept.' }
    },
    'f4-c7': {
      q: { bm: 'Apakah titik tengah antara $(2, 4)$ dan $(6, 10)$?', en: 'What is the midpoint between $(2, 4)$ and $(6, 10)$?' },
      options: { bm: ['$(4, 7)$', '$(8, 14)$', '$(2, 3)$'], en: ['$(4, 7)$', '$(8, 14)$', '$(2, 3)$'] },
      ans: 0,
      explain: { bm: '$M = (\\frac{2+6}{2}, \\frac{4+10}{2}) = (4, 7)$.', en: '$M = (\\frac{2+6}{2}, \\frac{4+10}{2}) = (4, 7)$.' }
    },
    'f4-c8': {
      q: { bm: 'Jika dua vektor selari, maka $\\vec{u} = k\\vec{v}$ dengan $k$ ialah:', en: 'If two vectors are parallel, then $\\vec{u} = k\\vec{v}$ where $k$ is a:' },
      options: { bm: ['Skalar bukan sifar', 'Sudut tepat', 'Vektor unit sahaja'], en: ['Non-zero scalar', 'Right angle', 'Unit vector only'] },
      ans: 0,
      explain: { bm: 'Vektor selari merupakan gandaan skalar antara satu sama lain.', en: 'Parallel vectors are non-zero scalar multiples of one another.' }
    },
    'f4-c9': {
      q: { bm: 'Rumus luas segi tiga menggunakan dua sisi dan sudut kandung ialah:', en: 'The area of a triangle given two sides and their included angle is:' },
      options: { bm: ['$ab\\sin C$', '$\\frac{1}{2}ab\\sin C$', '$\\frac{1}{2}ab\\cos C$'], en: ['$ab\\sin C$', '$\\frac{1}{2}ab\\sin C$', '$\\frac{1}{2}ab\\cos C$'] },
      ans: 1,
      explain: { bm: 'Ingat kedua-dua faktor $\\frac{1}{2}$ dan fungsi $\\sin C$ bagi sudut kandung $C$.', en: 'Remember both the factor $\\frac{1}{2}$ and $\\sin C$ for the included angle $C$.' }
    },
    'f4-c10': {
      q: { bm: 'Jika harga meningkat $20\\%$ daripada tahun asas, apakah nombor indeksnya?', en: 'If a price rises by $20\\%$ from the base year, what is its index number?' },
      options: { bm: ['$80$', '$100$', '$120$'], en: ['$80$', '$100$', '$120$'] },
      ans: 2,
      explain: { bm: 'Indeks tahun asas ialah $100$, jadi peningkatan $20\\%$ memberi $I = 100 + 20 = 120$.', en: 'The base year index is $100$, so a $20\\%$ increase gives $I = 100 + 20 = 120$.' }
    },
    'f5-c1': {
      q: { bm: 'Tukarkan $180^\\circ$ kepada radian:', en: 'Convert $180^\\circ$ to radians:' },
      options: { bm: ['$\\frac{\\pi}{2}$ rad', '$\\pi$ rad', '$2\\pi$ rad'], en: ['$\\frac{\\pi}{2}$ rad', '$\\pi$ rad', '$2\\pi$ rad'] },
      ans: 1,
      explain: { bm: 'Separuh bulatan penuh ($360^\\circ = 2\\pi$ rad) bersamaan tepat $\\pi$ rad.', en: 'Half a full circle ($360^\\circ = 2\\pi$ rad) equals exactly $\\pi$ rad.' }
    },
    'f5-c2': {
      q: { bm: 'Pada titik pegun (titik pusingan) bagi $y = f(x)$, apakah nilai $\\frac{dy}{dx}$?', en: 'At a stationary (turning) point of $y = f(x)$, what is $\\frac{dy}{dx}$?' },
      options: { bm: ['$-1$', '$0$', '$1$'], en: ['$-1$', '$0$', '$1$'] },
      ans: 1,
      explain: { bm: 'Tangen pada titik pusingan adalah mengufuk, maka kecerunannya $\\frac{dy}{dx} = 0$.', en: 'The tangent at a turning point is horizontal, so its gradient $\\frac{dy}{dx} = 0$.' }
    },
    'f5-c3': {
      q: { bm: 'Hasil kamiran $\\int 2x\\,dx$ ialah:', en: 'The indefinite integral $\\int 2x\\,dx$ equals:' },
      options: { bm: ['$2 + c$', '$x^2 + c$', '$2x^2 + c$'], en: ['$2 + c$', '$x^2 + c$', '$2x^2 + c$'] },
      ans: 1,
      explain: { bm: '$\\frac{2x^{1+1}}{2} + c = x^2 + c$. Sentiasa sertakan pemalar $+c$!', en: '$\\frac{2x^{1+1}}{2} + c = x^2 + c$. Always include the constant $+c$!' }
    },
    'f5-c4': {
      q: { bm: 'Berapa cara menyusun 3 buah buku berlainan di atas rak?', en: 'In how many ways can 3 distinct books be arranged on a shelf?' },
      options: { bm: ['$3$', '$6$', '$9$'], en: ['$3$', '$6$', '$9$'] },
      ans: 1,
      explain: { bm: '$3! = 3 \\times 2 \\times 1 = 6$ susunan berbeza.', en: '$3! = 3 \\times 2 \\times 1 = 6$ distinct arrangements.' }
    },
    'f5-c5': {
      q: { bm: 'Untuk taburan binomial $X \\sim B(20, 0.4)$, apakah min $\\mu$?', en: 'For a binomial distribution $X \\sim B(20, 0.4)$, what is the mean $\\mu$?' },
      options: { bm: ['$8$', '$4.8$', '$12$'], en: ['$8$', '$4.8$', '$12$'] },
      ans: 0,
      explain: { bm: 'Min binomial ialah $\\mu = np = 20 \\times 0.4 = 8$.', en: 'The binomial mean is $\\mu = np = 20 \\times 0.4 = 8$.' }
    },
    'f5-c6': {
      q: { bm: 'Apakah nilai $\\sin^2\\theta + \\cos^2\\theta$?', en: 'What is the value of $\\sin^2\\theta + \\cos^2\\theta$?' },
      options: { bm: ['$0$', '$1$', '$2$'], en: ['$0$', '$1$', '$2$'] },
      ans: 1,
      explain: { bm: 'Identiti Pythagoras asas trigonometri sentiasa bernilai $1$ bagi sebarang sudut $\\theta$.', en: 'The fundamental Pythagorean trig identity always equals $1$ for any angle $\\theta$.' }
    },
    'f5-c7': {
      q: { bm: 'Garis sempadan bagi ketaksamaan ketat $y < 2x + 1$ mesti dilukis sebagai:', en: 'The boundary line for the strict inequality $y < 2x + 1$ must be drawn as a:' },
      options: { bm: ['Garis padu', 'Garis putus-putus', 'Garis lengkung'], en: ['Solid line', 'Dashed line', 'Curved line'] },
      ans: 1,
      explain: { bm: 'Ketaksamaan ketat ($<$ atau $>$) tidak termasuk garis sempadan, maka guna garis putus-putus.', en: 'Strict inequalities ($<$ or $>$) exclude the boundary line, so draw it dashed.' }
    },
    'f5-c8': {
      q: { bm: 'Jika diberi fungsi sesaran $s(t)$, bagaimanakah memperoleh pecutan $a(t)$?', en: 'Given displacement $s(t)$, how do you obtain acceleration $a(t)$?' },
      options: { bm: ['Kamirkan $s(t)$ sekali', 'Bezakan $s(t)$ sekali', 'Bezakan $s(t)$ dua kali'], en: ['Integrate $s(t)$ once', 'Differentiate $s(t)$ once', 'Differentiate $s(t)$ twice'] },
      ans: 2,
      explain: { bm: '$v = \\frac{ds}{dt}$ dan $a = \\frac{dv}{dt} = \\frac{d^2s}{dt^2}$.', en: '$v = \\frac{ds}{dt}$ and $a = \\frac{dv}{dt} = \\frac{d^2s}{dt^2}$.' }
    }
  };

  function getPosterQuickCheck(chapId) {
    const item = posterQuickChecks[chapId] || posterQuickChecks['f4-c1'];
    const resolvedId = posterQuickChecks[chapId] ? chapId : 'f4-c1';
    return {
      chapId: resolvedId,
      q: { bm: item.q.bm, en: item.q.en },
      options: { bm: item.options.bm.slice(), en: item.options.en.slice() },
      ans: item.ans,
      explain: { bm: item.explain.bm, en: item.explain.en }
    };
  }

  const dskpInfo = {
    version: 'v4.0 / v5.1 • Disember 2026',
    curriculum: {
      bm: 'Selaras dengan Dokumen Standard Kurikulum dan Pentaksiran (DSKP) KSSM Matematik Tambahan Tingkatan 4 & 5, Bahagian Pembangunan Kurikulum (BPK), KPM.',
      en: 'Aligned with the KSSM Additional Mathematics Form 4 & 5 Curriculum and Assessment Standards (DSKP), Curriculum Development Division (BPK), MOE Malaysia.'
    },
    provenance: {
      bm: 'Semua soalan latihan, contoh bank, kuiz kilat dan cabaran permainan ialah soalan asal / diadaptasi bergaya SPM untuk tujuan pembelajaran — BUKAN kertas peperiksaan rasmi Lembaga Peperiksaan Malaysia (LPM).',
      en: 'All practice items, master bank examples, blitz quizzes, and game challenges are original or SPM-style adapted learning items — NOT official past-year papers from Lembaga Peperiksaan Malaysia (LPM).'
    },
    editorial: {
      bm: 'Semakan dalaman konsistensi matematik, pariti dwibahasa BM/EN dan ujian automatik dilaksanakan merentasi semua 18 bab. Data kemajuan disimpan 100% secara tempatan di pelayar anda.',
      en: 'Internal checks for mathematical consistency, BM/EN bilingual parity, and automated verification run across all 18 chapters. Progress data is stored 100% locally in your browser.'
    },
    chapters: {
      'f4-c1': { form: 4, ref: 'DSKP T4 Bab 1', bm: 'Fungsi', en: 'Functions' },
      'f4-c2': { form: 4, ref: 'DSKP T4 Bab 2', bm: 'Fungsi Kuadratik', en: 'Quadratic Functions' },
      'f4-c3': { form: 4, ref: 'DSKP T4 Bab 3', bm: 'Sistem Persamaan', en: 'Systems of Equations' },
      'f4-c4': { form: 4, ref: 'DSKP T4 Bab 4', bm: 'Indeks, Surd dan Logaritma', en: 'Indices, Surds and Logarithms' },
      'f4-c5': { form: 4, ref: 'DSKP T4 Bab 5', bm: 'Janjang', en: 'Progressions' },
      'f4-c6': { form: 4, ref: 'DSKP T4 Bab 6', bm: 'Hukum Linear', en: 'Linear Law' },
      'f4-c7': { form: 4, ref: 'DSKP T4 Bab 7', bm: 'Geometri Koordinat', en: 'Coordinate Geometry' },
      'f4-c8': { form: 4, ref: 'DSKP T4 Bab 8', bm: 'Vektor', en: 'Vectors' },
      'f4-c9': { form: 4, ref: 'DSKP T4 Bab 9', bm: 'Penyelesaian Segi Tiga', en: 'Solution of Triangles' },
      'f4-c10': { form: 4, ref: 'DSKP T4 Bab 10', bm: 'Nombor Indeks', en: 'Index Numbers' },
      'f5-c1': { form: 5, ref: 'DSKP T5 Bab 1', bm: 'Sukatan Membulat', en: 'Circular Measure' },
      'f5-c2': { form: 5, ref: 'DSKP T5 Bab 2', bm: 'Pembezaan', en: 'Differentiation' },
      'f5-c3': { form: 5, ref: 'DSKP T5 Bab 3', bm: 'Pengamiran', en: 'Integration' },
      'f5-c4': { form: 5, ref: 'DSKP T5 Bab 4', bm: 'Pilih Atur dan Gabungan', en: 'Permutation and Combination' },
      'f5-c5': { form: 5, ref: 'DSKP T5 Bab 5', bm: 'Taburan Kebarangkalian', en: 'Probability Distributions' },
      'f5-c6': { form: 5, ref: 'DSKP T5 Bab 6', bm: 'Fungsi Trigonometri', en: 'Trigonometric Functions' },
      'f5-c7': { form: 5, ref: 'DSKP T5 Bab 7', bm: 'Pengaturcaraan Linear', en: 'Linear Programming' },
      'f5-c8': { form: 5, ref: 'DSKP T5 Bab 8', bm: 'Kinematik Gerakan Linear', en: 'Kinematics of Linear Motion' }
    }
  };

  function getCountdownDays(examDateStr) {
    if (!examDateStr || !/^\d{4}-\d{2}-\d{2}$/.test(examDateStr)) return null;
    const now = new Date();
    const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    const [y, m, d] = examDateStr.split('-').map(Number);
    const targetUtc = Date.UTC(y, m - 1, d);
    return Math.ceil((targetUtc - todayUtc) / 86400000);
  }

  function getParentRadarAdvice(radar, lang) {
    const l = lang === 'en' ? 'en' : 'bm';
    const r = radar || {};
    const counts = {
      P: Math.max(0, Math.floor(Number(r.P) || 0)),
      K: Math.max(0, Math.floor(Number(r.K) || 0)),
      J: Math.max(0, Math.floor(Number(r.J) || 0))
    };
    const maxVal = Math.max(counts.P, counts.K, counts.J);
    let topCode = 'none';
    if (maxVal > 0) {
      if (counts.P === maxVal) topCode = 'P';
      else if (counts.K === maxVal) topCode = 'K';
      else topCode = 'J';
    }

    const advice = {
      none: {
        bm: {
          headline: 'Tiada pola kesilapan ketara lagi',
          action: 'Teruskan latihan ringan TP1–TP2 selama 10 minit sehari dan semak semula radar selepas beberapa soalan.'
        },
        en: {
          headline: 'No major error pattern yet',
          action: 'Keep up gentle 10-minute TP1–TP2 sessions daily and revisit this radar after a few more questions.'
        }
      },
      P: {
        bm: {
          headline: 'Fokus utama: Konsep & pemilihan rumus [P]',
          action: 'Buka Poster visual dan Nota Tanpa Lompat bagi bab terlemah, kemudian buat Semakan Pantas 1 soalan sebelum latihan kiraan.'
        },
        en: {
          headline: 'Top focus: Concept & formula selection [P]',
          action: 'Review the visual poster and Zero-Leap notes for the weakest chapter, then try the 1-question quick check before solving drills.'
        }
      },
      K: {
        bm: {
          headline: 'Fokus utama: Kaedah & aliran langkah [K]',
          action: 'Gunakan Mod Dibimbing serta contoh K1/N1 langkah demi langkah supaya anak lebih yakin menyusun jalan kerja dengan teratur.'
        },
        en: {
          headline: 'Top focus: Method & working flow [K]',
          action: 'Use Guided Mode and K1/N1 worked examples to build confidence in structuring each line of working clearly.'
        }
      },
      J: {
        bm: {
          headline: 'Fokus utama: Ketelitian jawapan & tanda [J]',
          action: 'Ajak anak menyemak semula tanda +/-, pembundaran dan unit pada baris akhir sebelum menghantar jawapan.'
        },
        en: {
          headline: 'Top focus: Final value & sign accuracy [J]',
          action: 'Encourage a calm 10-second check of +/- signs, rounding, and units on the final line before submitting.'
        }
      }
    };

    const chosen = advice[topCode][l];
    return {
      topCode,
      headline: chosen.headline,
      action: chosen.action
    };
  }

  function buildParentReportText(state, chapters, gamesStats, lang) {
    const l = lang === 'en' ? 'en' : 'bm';
    const st = state || {};
    const profile = st.profile || {};
    const chaps = Array.isArray(chapters) ? chapters : [];
    const name = profile.name ? profile.name : (l === 'bm' ? 'Pelajar AddMath Mudah' : 'AddMath Mudah Student');
    const formLabel = profile.form === 5 ? (l === 'bm' ? 'Tingkatan 5' : 'Form 5') : (l === 'bm' ? 'Tingkatan 4' : 'Form 4');
    const grade = profile.targetGrade || 'A';
    const daysLeft = getCountdownDays(profile.examDate);

    const masteryVals = chaps.map((c) => Number((st.mastery && st.mastery[c.id]) || 0));
    const avgMastery = chaps.length
      ? Math.round(masteryVals.reduce((a, b) => a + b, 0) / chaps.length)
      : 0;
    const bankDone = Object.values(st.masterBankDone || {}).filter(Boolean).length;
    const posterChecks = Object.values(st.posterChecksDone || {}).filter(Boolean).length;

    const radar = st.radar || { P: 0, K: 0, J: 0, ok: 0 };
    const radarAdvice = getParentRadarAdvice(radar, l);
    const gs = gamesStats || { clearedModeLevels: 0, totalModeLevels: 231, earnedStars: 0, totalStars: 693 };

    const weakest = chaps
      .slice()
      .sort((a, b) => ((st.mastery && st.mastery[a.id]) || 0) - ((st.mastery && st.mastery[b.id]) || 0))
      .slice(0, 3)
      .map((c) => {
        const title = (c.title && (c.title[l] || c.title.bm)) || c.id;
        const pct = (st.mastery && st.mastery[c.id]) || 0;
        return `- ${title} (${pct}%)`;
      })
      .join('\n');

    const dateLine = daysLeft !== null
      ? (l === 'bm'
        ? `Tarikh Sasaran: ${profile.examDate} (${daysLeft >= 0 ? `${daysLeft} hari lagi` : 'telah berlalu'})`
        : `Target Exam Date: ${profile.examDate} (${daysLeft >= 0 ? `${daysLeft} days left` : 'passed'})`)
      : (l === 'bm' ? 'Tarikh Sasaran: Belum ditetapkan' : 'Target Exam Date: Not set yet');

    if (l === 'bm') {
      return [
        `LAPORAN KEMAJUAN ADDMATH MUDAH (${dskpInfo.version})`,
        `========================================`,
        `Pelajar: ${name} (${formLabel})`,
        `Sasaran Gred SPM: ${grade}`,
        dateLine,
        ``,
        `RINGKASAN PRESTASI`,
        `- Penguasaan Purata (18 Bab): ${avgMastery}%`,
        `- XP Terkumpul: ${st.xp || 0} XP | Streak: ${st.streak || 1} hari`,
        `- Soalan Latihan Diselesaikan: ${st.solvedCount || 0} (KBAT: ${st.kbatSolved || 0})`,
        `- Contoh SPM Bank Dikuasai: ${bankDone}/180`,
        `- Semakan Poster Selesai: ${posterChecks}/18`,
        `- Cabaran 7 Games: ${gs.clearedModeLevels || 0}/${gs.totalModeLevels || 231} mod-level | ${gs.earnedStars || 0}/${gs.totalStars || 693} bintang`,
        ``,
        `RADAR KESILAPAN (P / K / J)`,
        `- [P] Pengetahuan / Konsep: ${radar.P || 0}`,
        `- [K] Kaedah / Langkah Kiraan: ${radar.K || 0}`,
        `- [J] Jawapan / Kecuaian Tanda: ${radar.J || 0}`,
        `- Jawapan Tepat: ${radar.ok || 0}`,
        `Cadangan Tindakan: ${radarAdvice.action}`,
        ``,
        `3 BAB UTAMA UNTUK FOKUS SETERUSNYA`,
        weakest || '- Tiada data bab lagi',
        ``,
        `Nota: Data ini disimpan 100% secara tempatan di pelayar peranti pelajar (bukan server luaran).`
      ].join('\n');
    }

    return [
      `ADDMATH MUDAH PROGRESS REPORT (${dskpInfo.version})`,
      `========================================`,
      `Student: ${name} (${formLabel})`,
      `Target SPM Grade: ${grade}`,
      dateLine,
      ``,
      `PERFORMANCE SNAPSHOT`,
      `- Average Mastery (18 Chapters): ${avgMastery}%`,
      `- Total XP: ${st.xp || 0} XP | Streak: ${st.streak || 1} day(s)`,
      `- Practice Questions Solved: ${st.solvedCount || 0} (HOTS: ${st.kbatSolved || 0})`,
      `- SPM Master Bank Completed: ${bankDone}/180`,
      `- Poster Quick-Checks Passed: ${posterChecks}/18`,
      `- 7 Games Arcade: ${gs.clearedModeLevels || 0}/${gs.totalModeLevels || 231} mode-levels | ${gs.earnedStars || 0}/${gs.totalStars || 693} stars`,
      ``,
      `ERROR RADAR (P / K / J)`,
      `- [P] Concept / Formula Selection: ${radar.P || 0}`,
      `- [K] Method / Working Steps: ${radar.K || 0}`,
      `- [J] Final Answer / Sign Slips: ${radar.J || 0}`,
      `- Correct Answers: ${radar.ok || 0}`,
      `Recommended Next Action: ${radarAdvice.action}`,
      ``,
      `TOP 3 CHAPTERS TO FOCUS ON NEXT`,
      weakest || '- No chapter data yet',
      ``,
      `Note: All progress is stored 100% locally in the student's browser (no external server).`
    ].join('\n');
  }

  App.onboarding = {
    diagnosticQuestions,
    evaluateDiagnostic,
    getPosterQuickCheck,
    dskpInfo,
    getCountdownDays,
    getParentRadarAdvice,
    buildParentReportText
  };
})(window.AddMathApp);
