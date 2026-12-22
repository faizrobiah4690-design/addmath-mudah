/**
 * AddMath Mudah — Katalog Penuh 18 Bab KSSM (100% Aktif!) & Bank Cabaran Kilat 60s (T4 & T5)
 */
window.AddMathApp = window.AddMathApp || {};

(function (App) {
  'use strict';

  // All 18 KSSM Chapters (Form 4 Ch 1–10 & Form 5 Ch 1–8) are now 100% UNLOCKED & ACTIVE!
  App.upcomingStages = [];

  // Full Form 4 & Form 5 60s Concept Blitz Bank (22 High-Yield SPM Reflex Questions!)
  App.blitzBank = [
    {
      chapId: 'f4-c1',
      q: { bm: 'Hubungan manakah BUKAN suatu fungsi?', en: 'Which relation is NOT a valid function?' },
      options: { bm: ['Satu-ke-satu', 'Banyak-ke-satu', 'Satu-ke-banyak'], en: ['One-to-one', 'Many-to-one', 'One-to-many'] },
      ans: 2,
      explain: {
        bm: 'Dalam suatu fungsi, setiap objek hanya boleh memetakan tepat satu imej. Hubungan satu-ke-banyak gagal ujian garis mencancang.',
        en: 'In a function, every object must map to exactly one image. A one-to-many relation fails the vertical line test.'
      }
    },
    {
      chapId: 'f4-c2',
      q: { bm: 'Apakah Hasil Tambah Punca (HTP) bagi ax² + bx + c = 0?', en: 'What is the Sum of Roots (SOR) of ax² + bx + c = 0?' },
      options: { bm: ['b / a', '−b / a', 'c / a'], en: ['b / a', '−b / a', 'c / a'] },
      ans: 1,
      explain: {
        bm: 'Membahagi dengan $a$ memberi $x^2 + \\frac{b}{a}x + \\frac{c}{a} = 0$. Bandingkan dengan $x^2 - (\\text{HTP})x + (\\text{HDP}) = 0$ untuk mendapat $\\alpha + \\beta = -\\frac{b}{a}$.',
        en: 'Dividing by $a$ gives $x^2 + \\frac{b}{a}x + \\frac{c}{a} = 0$. Comparing with $x^2 - (\\text{SOR})x + (\\text{POR}) = 0$ gives $\\alpha + \\beta = -\\frac{b}{a}$.'
      }
    },
    {
      chapId: 'f4-c2',
      q: { bm: 'Syarat bagi dua punca nyata dan SAMA ialah:', en: 'The condition for two EQUAL real roots is:' },
      options: { bm: ['b² − 4ac = 0', 'b² − 4ac > 0', 'b² − 4ac < 0'], en: ['b² − 4ac = 0', 'b² − 4ac > 0', 'b² − 4ac < 0'] },
      ans: 0,
      explain: {
        bm: 'Apabila pembezalayan $b^2 - 4ac = 0$, bahagian $\\pm\\sqrt{0}$ lenyap lalu menghasilkan dua punca nyata yang sama (graf menyentuh paksi-$x$).',
        en: 'When the discriminant $b^2 - 4ac = 0$, the $\\pm\\sqrt{0}$ term vanishes, yielding two equal real roots (the curve touches the $x$-axis).'
      }
    },
    {
      chapId: 'f4-c4',
      q: { bm: 'Konjugat bagi (3 + √5) ialah:', en: 'The conjugate surd of (3 + √5) is:' },
      options: { bm: ['−3 + √5', '3 − √5', '3 + 5'], en: ['−3 + √5', '3 − √5', '3 + 5'] },
      ans: 1,
      explain: {
        bm: 'Konjugat hanya menukar tanda di tengah sahaja. $(3+\\sqrt{5})(3-\\sqrt{5}) = 9 - 5 = 4$, menjadikan penyebut nombor nisbah.',
        en: 'A conjugate flips only the middle sign. $(3+\\sqrt{5})(3-\\sqrt{5}) = 9 - 5 = 4$, rationalizing the denominator.'
      }
    },
    {
      chapId: 'f4-c4',
      q: { bm: 'Nilai bagi logₐ 1 (dengan a > 0, a ≠ 1) ialah:', en: 'The value of logₐ 1 (for a > 0, a ≠ 1) is:' },
      options: { bm: ['1', 'a', '0'], en: ['1', 'a', '0'] },
      ans: 2,
      explain: {
        bm: 'Kerana sebarang asas bukan sifar berkuasa sifar memberi $a^0 = 1$, maka $\\log_a 1 = 0$.',
        en: 'Because any valid base raised to the zero power satisfies $a^0 = 1$, it follows that $\\log_a 1 = 0$.'
      }
    },
    {
      chapId: 'f4-c5',
      q: { bm: 'Syarat wujudnya Hasil Tambah Ketakterhinggaan S∞ bagi JG (Janjang Geometri) ialah:', en: 'Sum to Infinity S∞ of a GP (Geometric Progression) exists when:' },
      options: { bm: ['|r| < 1', 'r > 1', 'r = 1'], en: ['|r| < 1', 'r > 1', 'r = 1'] },
      ans: 0,
      explain: {
        bm: 'Hanya apabila $-1 < r < 1$ (iaitu $|r| < 1$), sebutan $r^n \\to 0$ semasa $n \\to \\infty$ supaya $S_\\infty = \\frac{a}{1-r}$ tertakrif.',
        en: 'Only when $-1 < r < 1$ (i.e. $|r| < 1$) does $r^n \\to 0$ as $n \\to \\infty$, making $S_\\infty = \\frac{a}{1-r}$ converge.'
      }
    },
    {
      chapId: 'f4-c5',
      q: { bm: 'Bagaimanakah mencari sebutan ke-n (Tₙ) daripada hasil tambah Sₙ?', en: 'How do you find the n-th term Tₙ from cumulative sum Sₙ?' },
      options: { bm: ['Sₙ + Sₙ₋₁', 'Sₙ − Sₙ₋₁', 'Sₙ / n'], en: ['Sₙ + Sₙ₋₁', 'Sₙ − Sₙ₋₁', 'Sₙ / n'] },
      ans: 1,
      explain: {
        bm: '$S_n$ ialah jumlah sehingga sebutan ke-$n$, jadi menolak jumlah sebelumnya $S_{n-1}$ meninggalkan tepat $T_n$.',
        en: '$S_n$ sums up to the $n$-th term, so subtracting the prior sum $S_{n-1}$ isolates exactly $T_n$.'
      }
    },
    {
      chapId: 'f4-c7',
      q: { bm: 'Bagi dua garis yang BERSERENJANG, hasil darab kecerunan m₁m₂ ialah:', en: 'For two PERPENDICULAR lines, the product of gradients m₁m₂ is:' },
      options: { bm: ['1', '0', '−1'], en: ['1', '0', '−1'] },
      ans: 2,
      explain: {
        bm: 'Garis berserenjang mempunyai kecerunan salingan negatif ($m_2 = -1/m_1$), maka $m_1 m_2 = -1$.',
        en: 'Perpendicular lines have negative reciprocal slopes ($m_2 = -1/m_1$), giving $m_1 m_2 = -1$.'
      }
    },
    {
      chapId: 'f4-c8',
      q: { bm: 'Magnitud vektor r = 3i − 4j ialah:', en: 'The magnitude of vector r = 3i − 4j is:' },
      options: { bm: ['5', '7', '−1'], en: ['5', '7', '−1'] },
      ans: 0,
      explain: {
        bm: 'Guna Pythagoras: $|\\mathbf{r}| = \\sqrt{3^2 + (-4)^2} = \\sqrt{9 + 16} = \\sqrt{25} = 5$. Ingat tanda negatif hilang apabila dikuasaduakan.',
        en: 'By Pythagoras: $|\\mathbf{r}| = \\sqrt{3^2 + (-4)^2} = \\sqrt{9 + 16} = \\sqrt{25} = 5$. Squaring removes the negative sign.'
      }
    },
    {
      chapId: 'f4-c9',
      q: { bm: 'Petua manakah sesuai apabila diberi 3 sisi (SSS) bagi sebuah segi tiga?', en: 'Which rule solves a triangle when given all 3 sides (SSS)?' },
      options: { bm: ['Petua Sinus', 'Petua Kosinus', 'Teorem Pythagoras'], en: ['Sine Rule', 'Cosine Rule', 'Pythagoras Theorem'] },
      ans: 1,
      explain: {
        bm: 'Petua Kosinus ($a^2 = b^2 + c^2 - 2bc\\cos A$) boleh mencari sudut tanpa memerlukan sebarang pasangan sisi-sudut bertentangan.',
        en: 'The Cosine Rule ($a^2 = b^2 + c^2 - 2bc\\cos A$) finds angles when no opposite side-angle pair is known.'
      }
    },
    {
      chapId: 'f4-c10',
      q: { bm: 'Rumus Indeks Gubahan Ī (dengan pemberat wᵢ) ialah:', en: 'The Weighted Composite Index Ī formula (with weights wᵢ) is:' },
      options: { bm: ['∑Iᵢ / n', '∑(Iᵢ wᵢ) / ∑wᵢ', '∑(Iᵢ wᵢ) / 100'], en: ['∑Iᵢ / n', '∑(Iᵢ wᵢ) / ∑wᵢ', '∑(Iᵢ wᵢ) / 100'] },
      ans: 1,
      explain: {
        bm: 'Sentiasa bahagi dengan jumlah pemberat sebenar $\\sum w_i$, bukan sentiasa $100$ (kecuali jumlah pemberat memang peratusan 100%).',
        en: 'Always divide by the actual sum of weights $\\sum w_i$, not automatically by $100$ unless the weights sum to $100$.'
      }
    },
    {
      chapId: 'f5-c1',
      q: { bm: 'Dalam rumus luas sektor A = ½r²θ, sudut θ MESTI dalam unit:', en: 'In sector area A = ½r²θ, angle θ MUST be measured in:' },
      options: { bm: ['Darjah (°)', 'Radian (rad)', 'Sentimeter'], en: ['Degrees (°)', 'Radians (rad)', 'Centimetres'] },
      ans: 1,
      explain: {
        bm: 'Rumus $s = r\\theta$ dan $A = \\frac{1}{2}r^2\\theta$ diterbitkan khusus daripada definisi radian. Tukar darjah dengan darab $\\frac{\\pi}{180}$.',
        en: 'Both $s = r\\theta$ and $A = \\frac{1}{2}r^2\\theta$ are derived from radian measure. Convert degrees by multiplying by $\\frac{\\pi}{180}$.'
      }
    },
    {
      chapId: 'f5-c2',
      q: { bm: 'Pada titik maksimum suatu lengkung, dy/dx = 0 dan d²y/dx² ialah:', en: 'At a local MAXIMUM point of a curve, dy/dx = 0 and d²y/dx² is:' },
      options: { bm: ['Negatif (< 0)', 'Positif (> 0)', 'Tak tertakrif'], en: ['Negative (< 0)', 'Positive (> 0)', 'Undefined'] },
      ans: 0,
      explain: {
        bm: 'Kecerunan menurun daripada positif ke negatif melalui puncak, jadi kadar perubahan kecerunan ($d^2y/dx^2$) adalah negatif ($< 0$).',
        en: 'The gradient decreases from positive to negative over a peak, so the second derivative ($d^2y/dx^2$) is negative ($< 0$).'
      }
    },
    {
      chapId: 'f5-c3',
      q: { bm: 'Apakah hasil kamiran tak tentu ∫ (2x + 1)³ dx?', en: 'What is the indefinite integral ∫ (2x + 1)³ dx?' },
      options: { bm: ['(2x+1)⁴ / 4 + c', '(2x+1)⁴ / 8 + c', '6(2x+1)² + c'], en: ['(2x+1)⁴ / 4 + c', '(2x+1)⁴ / 8 + c', '6(2x+1)² + c'] },
      ans: 1,
      explain: {
        bm: 'Naikkan kuasa kepada $4$, bahagi dengan kuasa baharu ($4$) DAN bahagi lagi dengan pekali $x$ dalam kurungan ($2$): $4 \\times 2 = 8$.',
        en: 'Raise the power to $4$, divide by the new power ($4$) AND by the inner $x$-coefficient ($2$): $4 \\times 2 = 8$.'
      }
    },
    {
      chapId: 'f5-c3',
      q: { bm: 'Rumus isi padu kisaran 360° mengelilingi paksi-x ialah:', en: 'The volume of 360° revolution about the x-axis is:' },
      options: { bm: ['∫ y² dx', 'π ∫ y dx', 'π ∫ y² dx'], en: ['∫ y² dx', 'π ∫ y dx', 'π ∫ y² dx'] },
      ans: 2,
      explain: {
        bm: 'Setiap hirisan bulatan mempunyai luas $\\pi y^2$, jadi isi padu ialah $\\pi \\int y^2\\,dx$. Jangan lupa kedua-dua $\\pi$ dan kuasa dua!',
        en: 'Each circular disc slice has area $\\pi y^2$, so the volume is $\\pi \\int y^2\\,dx$. Never drop either $\\pi$ or the square!'
      }
    },
    {
      chapId: 'f5-c4',
      q: { bm: 'Nilai bagi 0! (sifar faktorial) ialah:', en: 'The exact value of 0! (zero factorial) is:' },
      options: { bm: ['0', '1', 'Tak tertakrif'], en: ['0', '1', 'Undefined'] },
      ans: 1,
      explain: {
        bm: 'Mengikut takrifan kombinatorik, hanya terdapat $1$ cara untuk menyusun set kosong, dan ini memastikan rumus ${}^nC_0 = 1$ sah.',
        en: 'By convention there is exactly $1$ way to arrange zero objects, keeping ${}^nC_0 = 1$ consistent.'
      }
    },
    {
      chapId: 'f5-c4',
      q: { bm: 'Memilih 4 ahli jawatankuasa tanpa jawatan daripada 10 orang menggunakan:', en: 'Choosing 4 unranked committee members out of 10 people uses:' },
      options: { bm: ['¹⁰C₄', '¹⁰P₄', '10! / 4!'], en: ['¹⁰C₄', '¹⁰P₄', '10! / 4!'] },
      ans: 0,
      explain: {
        bm: 'Tiada jawatan/pangkat bermakna susunan tidak penting, maka gunakan gabungan ${}^{10}C_4$ dan bukannya pilih atur ${}^{10}P_4$.',
        en: 'Unranked members mean order does not matter, so use combinations ${}^{10}C_4$ rather than permutations ${}^{10}P_4$.'
      }
    },
    {
      chapId: 'f5-c5',
      q: { bm: 'Jika X ~ N(60, 25), apakah nilai sisihan piawai σ?', en: 'If X ~ N(60, 25), what is the standard deviation σ?' },
      options: { bm: ['25', '5', '60'], en: ['25', '5', '60'] },
      ans: 1,
      explain: {
        bm: 'Tatatanda $N(\\mu, \\sigma^2)$ meletakkan varians di tempat kedua. Oleh itu $\\sigma^2 = 25 \\implies \\sigma = \\sqrt{25} = 5$.',
        en: 'The notation $N(\\mu, \\sigma^2)$ lists variance second. Therefore $\\sigma^2 = 25 \\implies \\sigma = \\sqrt{25} = 5$.'
      }
    },
    {
      chapId: 'f5-c6',
      q: { bm: 'Dalam Sukuan II (90° < θ < 180°), nisbah trigonometri manakah POSITIF?', en: 'In Quadrant II (90° < θ < 180°), which trig ratio is POSITIVE?' },
      options: { bm: ['sin θ', 'kos θ', 'tan θ'], en: ['sin θ', 'cos θ', 'tan θ'] },
      ans: 0,
      explain: {
        bm: 'Ingat hukum ASTC (Add Sugar To Coffee): Sukuan I (Semua), II (**S**in), III (**T**an), IV (**K**os).',
        en: 'Recall the ASTC rule (Add Sugar To Coffee): Q1 (All), Q2 (**S**in), Q3 (**T**an), Q4 (**C**os).'
      }
    },
    {
      chapId: 'f5-c6',
      q: { bm: 'Identiti sudut berganda bagi sin 2A ialah:', en: 'The double-angle identity for sin 2A is:' },
      options: { bm: ['2 sin A', 'sin²A − kos²A', '2 sin A kos A'], en: ['2 sin A', 'sin²A − cos²A', '2 sin A cos A'] },
      ans: 2,
      explain: {
        bm: 'Gantikan $B = A$ ke dalam $\\sin(A+B) = \\sin A\\cos B + \\cos A\\sin B$ untuk memperoleh $2\\sin A\\cos A$.',
        en: 'Substitute $B = A$ into $\\sin(A+B) = \\sin A\\cos B + \\cos A\\sin B$ to obtain $2\\sin A\\cos A$.'
      }
    },
    {
      chapId: 'f5-c7',
      q: { bm: 'Dalam Pengaturcaraan Linear, "y sekurang-kurangnya 3 kali x" bermaksud:', en: 'In Linear Programming, "y is at least 3 times x" translates to:' },
      options: { bm: ['y ≤ 3x', 'y ≥ 3x', 'x ≥ 3y'], en: ['y ≤ 3x', 'y ≥ 3x', 'x ≥ 3y'] },
      ans: 1,
      explain: {
        bm: 'Frasa "sekurang-kurangnya" menetapkan batas minimum, iaitu nilai lebih besar atau sama dengan ($\\ge$).',
        en: 'The phrase "at least" sets a minimum floor, meaning greater than or equal to ($\\ge$).'
      }
    },
    {
      chapId: 'f5-c8',
      q: { bm: 'Dalam Kinematik, zarah berhenti seketika / menukar arah apabila:', en: 'In Kinematics, a particle is instantaneously at rest / changes direction when:' },
      options: { bm: ['s = 0', 'v = 0', 'a = 0'], en: ['s = 0', 'v = 0', 'a = 0'] },
      ans: 1,
      explain: {
        bm: 'Zarah berhenti seketika apabila halajunya $v = 0$. Sesaran $s = 0$ bermaksud ia kembali ke titik asal $O$.',
        en: 'A particle stops momentarily when velocity $v = 0$. Displacement $s = 0$ means it has returned to the origin $O$.'
      }
    }
  ];
})(window.AddMathApp);
