/**
 * AddMath Mudah — Panduan Mula Pantas (Pelajar, Ibu Bapa & Peta Ciri)
 * Node-VM-safe, zero external dependencies, instant plain-text rendering.
 */
(function (root) {
  'use strict';

  const App = (root.AddMathApp = root.AddMathApp || {});

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function pickLang(obj, lang) {
    if (obj == null) return '';
    if (typeof obj === 'string') return obj;
    return lang === 'en' ? (obj.en || obj.bm || '') : (obj.bm || obj.en || '');
  }

  function normalizeRadar(radar) {
    const r = radar || {};
    return {
      P: Math.max(0, Math.floor(Number(r.P) || 0)),
      K: Math.max(0, Math.floor(Number(r.K) || 0)),
      J: Math.max(0, Math.floor(Number(r.J) || 0)),
      ok: Math.max(0, Math.floor(Number(r.ok) || 0))
    };
  }

  function fallbackParentRadarAdvice(radar, lang) {
    const l = lang === 'en' ? 'en' : 'bm';
    const r = normalizeRadar(radar);
    const maxVal = Math.max(r.P, r.K, r.J);
    let topCode = 'none';
    if (maxVal > 0) {
      if (r.P === maxVal) topCode = 'P';
      else if (r.K === maxVal) topCode = 'K';
      else topCode = 'J';
    }

    const adviceMap = {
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

    const chosen = adviceMap[topCode][l];
    return { topCode, headline: chosen.headline, action: chosen.action };
  }

  function getParentRadarAdvice(radar, lang) {
    if (App.onboarding && typeof App.onboarding.getParentRadarAdvice === 'function') {
      return App.onboarding.getParentRadarAdvice(radar, lang);
    }
    return fallbackParentRadarAdvice(radar, lang);
  }

  const guideData = {
    header: {
      title: {
        bm: 'Panduan Mula Pantas (Pelajar & Ibu Bapa)',
        en: 'Quick Start Guide (Students & Parents)'
      },
      subtitle: {
        bm: 'Ikut aliran 4 langkah mudah atau pilih laluan mengikut situasi anda sekarang.',
        en: 'Follow a calm 4-step study loop or pick a quick path tailored to your goal today.'
      },
      showLabel: {
        bm: 'Buka Panduan',
        en: 'Show Guide'
      },
      hideLabel: {
        bm: 'Sembunyikan',
        en: 'Hide Guide'
      }
    },
    tabs: [
      { id: 'student', label: { bm: 'Pelajar', en: 'For Students' } },
      { id: 'parent', label: { bm: 'Ibu Bapa & Guru', en: 'For Parents & Teachers' } },
      { id: 'features', label: { bm: 'Peta Ciri & FAQ', en: 'Features & FAQ' } }
    ],
    studentSteps: [
      {
        num: 1,
        title: { bm: 'Diagnostik 2 Minit', en: '2-Minute Diagnostic' },
        desc: {
          bm: 'Jawab 6 soalan ringkas untuk mengesan bab asas yang perlu diberi keutamaan dahulu.',
          en: 'Answer 6 short check-in items to spot which core chapters to strengthen first.'
        },
        btnLabel: { bm: 'Mula Diagnostik 2 Minit', en: 'Start 2-Min Diagnostic' },
        attr: 'id="btn-guide-diag"',
        primary: true
      },
      {
        num: 2,
        title: { bm: 'Nota Visual & Video HD', en: 'Visual Notes & HD Videos' },
        desc: {
          bm: 'Fahami konsep teras menggunakan Poster, Makmal Interaktif dan video pilihan tanpa tergesa-gesa.',
          en: 'Build intuition using posters, interactive labs, and curated HD lessons at a calm pace.'
        },
        btnLabel: { bm: 'Buka Nota Konsep', en: 'Open Concept Notes' },
        attr: 'data-starter-go="concept"',
        primary: false
      },
      {
        num: 3,
        title: { bm: 'Contoh SPM K1/N1 & TP1–2', en: 'SPM K1/N1 & Gentle TP1–2' },
        desc: {
          bm: 'Ikut aliran pemarkahan K1/N1, kemudian mulakan latihan asas TP1–2 sebelum naik ke tahap sukar.',
          en: 'Follow K1/N1 marking steps, then practice gentle TP1–2 drills before tackling harder tiers.'
        },
        btnLabel: { bm: 'Mula Latihan TP1–2', en: 'Try Gentle TP1–2' },
        attr: 'data-starter-go="practice-easy"',
        primary: false
      },
      {
        num: 4,
        title: { bm: '7 Games & Kuiz Tanpa Masa', en: '7 Games & Untimed Quiz' },
        desc: {
          bm: 'Ulang kaji secara santai melalui 7 permainan interaktif atau mod kuiz belajar tanpa tekanan jam.',
          en: 'Reinforce skills through 7 interactive arcade games or an untimed relaxed quiz session.'
        },
        btnLabel: { bm: 'Buka 7 Games', en: 'Explore 7 Games' },
        attr: 'data-nav="games"',
        primary: false
      }
    ],
    quickPaths: [
      {
        id: 'weak-basics',
        title: { bm: 'Asas Masih Lemah', en: 'Weak Basics' },
        desc: {
          bm: 'Aktifkan mod selesa A+ Fokus & buka asas Tingkatan 4 Bab 1.',
          en: 'Turn on A+ Focus comfort mode and start with Form 4 Chapter 1 basics.'
        }
      },
      {
        id: 'exam-sprint',
        title: { bm: 'Pecutan Ulang Kaji', en: 'Exam Revision' },
        desc: {
          bm: 'Terus ke Kuiz Konsep (sedia dengan Mod Belajar tanpa masa).',
          en: 'Jump to Concept Quiz with untimed Study Mode ready.'
        }
      },
      {
        id: 'homework-help',
        title: { bm: 'Semak Kerja Rumah', en: 'Homework Help' },
        desc: {
          bm: 'Buka Penyelesai Pintar untuk melihat pecahan kerja langkah demi langkah.',
          en: 'Open Smart Solver to inspect step-by-step worked derivations.'
        }
      },
      {
        id: 'score-a-plus',
        title: { bm: 'Sasaran A+ KBAT', en: 'Score A+ HOTS' },
        desc: {
          bm: 'Terus ke latihan TP5–6 untuk mengasah kemahiran penaakulan tinggi.',
          en: 'Head straight to TP5–6 HOTS practice to stretch problem-solving skills.'
        }
      }
    ],
    parentSteps: [
      {
        num: 1,
        title: { bm: 'Minit 1: Semak Kemajuan', en: 'Minute 1: Check Progress' },
        desc: {
          bm: 'Buka tab Rekod untuk melihat peratus penguasaan purata 18 bab, XP, streak harian dan bintang 7 Games.',
          en: 'Open the Stats tab to view average mastery across 18 chapters, XP, daily streak, and 7 Games stars.'
        }
      },
      {
        num: 2,
        title: { bm: 'Minit 2: Baca Radar [P]/[K]/[J]', en: 'Minute 2: Read Error Radar' },
        desc: {
          bm: '[P] Konsep: ulang kaji Poster & nota. [K] Kaedah: guna Mod Dibimbing & contoh K1/N1. [J] Ketelitian: semak tanda +/- dan unit akhir.',
          en: '[P] Concept: revisit posters & notes. [K] Method: use Guided Mode & K1/N1 examples. [J] Accuracy: double-check +/- signs and final units.'
        }
      },
      {
        num: 3,
        title: { bm: 'Minit 3: Simpan atau Kongsi', en: 'Minute 3: Save or Share' },
        desc: {
          bm: 'Salin ringkasan WhatsApp atau cetak PDF satu halaman untuk dikongsi bersama anak atau tutor.',
          en: 'Copy the WhatsApp summary or print a clean single-page PDF to share with your child or tutor.'
        }
      }
    ],
    peaceOfMind: {
      title: {
        bm: 'Jaminan Tenang untuk Ibu Bapa',
        en: 'Parent Peace of Mind'
      },
      items: [
        {
          bm: '100% percuma, sifar iklan dan tiada pembelian dalam aplikasi.',
          en: '100% free, zero ads, and no in-app purchases.'
        },
        {
          bm: 'Tiada pendaftaran akaun atau kata laluan diperlukan.',
          en: 'No account sign-up, login, or password required.'
        },
        {
          bm: 'Privasi setempat: semua kemajuan disimpan dalam pelayar peranti sahaja.',
          en: 'Local-first privacy: all progress stays safely inside your device browser.'
        },
        {
          bm: 'Mesra luar talian selepas muatan pertama, sesuai untuk pelan data rendah.',
          en: 'Offline-friendly after first load, ideal for low-data or rural households.'
        }
      ]
    },
    glossary: [
      {
        term: { bm: 'Utama', en: 'Home' },
        desc: {
          bm: 'Pusat kawalan harian: diagnostik, pelan fokus, galeri 18 poster dan senarai semua bab.',
          en: 'Daily hub with diagnostic check-in, study plan, 18-poster gallery, and full chapter list.'
        }
      },
      {
        term: { bm: 'Belajar', en: 'Learn' },
        desc: {
          bm: 'Nota visual, Makmal Interaktif, 180 contoh SPM Bank, Penyelesai Pintar dan latihan TP1–TP6.',
          en: 'Visual notes, interactive labs, 180 SPM bank examples, Smart Solver, and TP1–TP6 drills.'
        }
      },
      {
        term: { bm: '7 Games', en: '7 Games' },
        desc: {
          bm: '7 permainan matematik merentas 11 tahap dan 3 mod kesukaran (sehingga 693 bintang).',
          en: '7 arcade math games across 11 levels and 3 difficulty modes (up to 693 stars).'
        }
      },
      {
        term: { bm: 'Kuiz', en: 'Quiz' },
        desc: {
          bm: 'Pilih Mod Belajar tanpa masa dengan penerangan segera atau Mod Kilat 60 saat.',
          en: 'Choose untimed Study Mode with instant explanations or the 60-second Blitz challenge.'
        }
      },
      {
        term: { bm: 'Cikgu AI', en: 'AI Coach' },
        desc: {
          bm: 'Enjin simbolik luar talian sentiasa tersedia; sambungan Gemini API bersifat pilihan sahaja.',
          en: 'Built-in offline symbolic solver works anytime; external Gemini API key is strictly optional.'
        }
      },
      {
        term: { bm: 'Rekod', en: 'Stats' },
        desc: {
          bm: 'Laporan ibu bapa, Radar Kesilapan, sandaran fail .json dan Bilik Kebal Rumus.',
          en: 'Parent progress report, Error Radar, .json backup tools, and Formula Vault.'
        }
      },
      {
        term: { bm: 'TP1–TP6', en: 'TP1–TP6' },
        desc: {
          bm: 'Tahap Penguasaan KSSM: TP1–2 (asas lembut), TP3–4 (sederhana), TP5–6 (KBAT SPM).',
          en: 'KSSM mastery tiers: TP1–2 (gentle basics), TP3–4 (core), TP5–6 (SPM HOTS).'
        }
      },
      {
        term: { bm: 'K1 / N1', en: 'K1 / N1' },
        desc: {
          bm: 'Kod pemarkahan SPM: K1 untuk kaedah kerja yang betul, N1 untuk nilai akhir yang tepat.',
          en: 'SPM marking codes: K1 awards valid method steps, N1 awards the exact final value.'
        }
      },
      {
        term: { bm: '[P] / [K] / [J]', en: '[P] / [K] / [J]' },
        desc: {
          bm: 'P = pemilihan konsep/rumus, K = susunan kaedah/kiraan, J = ketepatan tanda/nilai akhir.',
          en: 'P = concept/formula choice, K = method/working steps, J = final sign/value accuracy.'
        }
      },
      {
        term: { bm: 'A+ Fokus', en: 'A+ Focus' },
        desc: {
          bm: 'Mod paparan kertas krim hangat dengan teks lebih besar dan jarak baris yang menenangkan.',
          en: 'Warm cream comfort mode with enlarged text, math sizing, and generous line spacing.'
        }
      },
      {
        term: { bm: 'BM / EN DLP', en: 'BM / EN Switch' },
        desc: {
          bm: 'Tukar antara Bahasa Melayu dan Bahasa Inggeris pada bila-bila masa dengan satu klik.',
          en: 'Switch seamlessly between Malay and English labels, notes, and drills in one click.'
        }
      },
      {
        term: { bm: 'Kempen G → A+', en: 'G → A+ Campaign' },
        desc: {
          bm: 'Laluan tuisyen 3 fasa berpandu dengan Meter Gred SPM langsung, Cikgu mentor dan Beku Streak mingguan.',
          en: 'Guided 3-phase tuition path with live SPM Grade Forecast, Cikgu mentor, and weekly Streak Freeze.'
        }
      },
      {
        term: { bm: 'Penyelamat Algebra', en: 'Algebra Rescue' },
        desc: {
          bm: '6 misi 5 minit untuk menutup lubang asas T1–T3 (tanda, pecahan, pemfaktoran, indeks, y = mx + c).',
          en: '6 five-minute missions patching Form 1–3 algebra traps (signs, fractions, factorising, indices, y = mx + c).'
        }
      },
      {
        term: { bm: 'Kelas 4 Langkah', en: '4-Beat Tuition Class' },
        desc: {
          bm: 'Hook Visual → Bina Kerja K1/N1 → Misi Game → Tiket Keluar yang menghantar soalan salah ke Klinik Baiki.',
          en: 'Visual Hook → K1/N1 Builder → Chapter Game Mission → Solo Exit Ticket feeding the Mistake Repair Clinic.'
        }
      },
      {
        term: { bm: 'Arena Ujian SPM', en: 'SPM Exam Arena' },
        desc: {
          bm: '4 Bos Mini dan peperiksaan penuh Kertas 1 (80m) & Kertas 2 (100m) dengan rubrik kendiri K1/N1.',
          en: '4 Mini Bosses plus Full Timed Paper 1 (80m) & Paper 2 (100m) with K1/N1 self-marking rubrics.'
        }
      },
      {
        term: { bm: 'Sandaran .json', en: '.json Backup' },
        desc: {
          bm: 'Eksport dan import fail kemajuan tempatan untuk memindahkan rekod ke telefon atau komputer lain.',
          en: 'Export and import a small local file to move progress safely across phones or laptops.'
        }
      }
    ]
  };

  const faqItems = [
    {
      q: {
        bm: 'Bolehkah pelajar yang lemah atau baru bermula dari kosong guna aplikasi ini?',
        en: 'Can students with weak or zero foundation use this app?'
      },
      a: {
        bm: 'Ya, sangat sesuai. Mulakan dengan Diagnostik 2 Minit, aktifkan mod selesa A+ Fokus, baca Poster visual dan buat latihan asas TP1–TP2 dahulu. Setiap soalan menyediakan petunjuk langkah demi langkah tanpa penalti markah negatif.',
        en: 'Yes, it is built for gentle starts. Begin with the 2-Minute Diagnostic, turn on A+ Focus comfort mode, read the visual posters, and practice TP1–TP2 basics first. Every drill includes guided hints with zero negative scoring.'
      }
    },
    {
      q: {
        bm: 'Adakah aplikasi ini berfungsi tanpa internet (luar talian)?',
        en: 'Does it work offline without an internet connection?'
      },
      a: {
        bm: 'Ya. Selepas dibuka sekali semasa ada internet, nota, contoh SPM, 7 Games, kuiz dan enjin simbolik tersimpan dalam cache pelayar supaya boleh digunakan semula secara luar talian. Video YouTube dan sambungan Gemini API pilihan sahaja yang memerlukan internet.',
        en: 'Yes. After one online load, core notes, SPM examples, all 7 games, quizzes, and the symbolic solver are cached for offline study. Only YouTube videos and the optional Gemini API connection require internet access.'
      }
    },
    {
      q: {
        bm: 'Adakah data dan maklumat anak saya selamat?',
        en: 'Is my child\'s data safe and private?'
      },
      a: {
        bm: 'Selamat sepenuhnya. Tiada akaun, tiada iklan dan tiada pangkalan data pelayan luaran yang mengumpul nama atau skor anak anda. Semua rekod kemajuan disimpan 100% di dalam pelayar peranti yang digunakan sahaja.',
        en: 'Completely private. There are no accounts, no ads, and no external tracking servers collecting your child\'s name or scores. Every piece of progress stays 100% inside the local browser on your device.'
      }
    },
    {
      q: {
        bm: 'Bagaimanakah cara memindahkan rekod kemajuan ke telefon atau komputer riba lain?',
        en: 'How do I move progress to another phone or laptop?'
      },
      a: {
        bm: 'Buka tab Rekod, tekan Eksport Sandaran (.json) dan simpan fail kecil tersebut (contohnya hantar ke diri sendiri melalui WhatsApp atau emel). Pada peranti baharu, buka tab Rekod dan tekan Import Sandaran (.json) untuk menyambung semula kemajuan.',
        en: 'Open the Stats tab, tap Export Backup (.json), and keep the tiny file (for example, share it to yourself via email or messaging). On the new device, open Stats and tap Import Backup (.json) to restore everything.'
      }
    },
    {
      q: {
        bm: 'Adakah ini kertas peperiksaan SPM sebenar atau latihan selaras KSSM?',
        en: 'Are these official SPM past papers or KSSM-aligned practice?'
      },
      a: {
        bm: 'Semua latihan, contoh bank dan kuiz ialah soalan asal atau diadaptasi bergaya SPM yang selaras dengan DSKP KSSM Matematik Tambahan Tingkatan 4 dan 5. Ia BUKAN kertas peperiksaan rasmi Lembaga Peperiksaan Malaysia (LPM).',
        en: 'All practice drills, worked bank items, and quizzes are original or SPM-style adapted exercises aligned with the KSSM Form 4 and 5 DSKP syllabus. They are NOT official past-year papers from Lembaga Peperiksaan Malaysia (LPM).'
      }
    }
  ];

  function renderChevronSvg(isOpen) {
    const rot = isOpen ? ' style="transform:rotate(180deg)"' : '';
    return `<svg class="guide-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${rot}><polyline points="6 9 12 15 18 9"></polyline></svg>`;
  }

  function renderStudentTabHtml(activeChapObj, l) {
    const chapTitleRaw = activeChapObj && activeChapObj.title
      ? pickLang(activeChapObj.title, l)
      : (l === 'en' ? 'current chapter' : 'bab semasa');
    const chapTitle = escapeHtml(chapTitleRaw);

    const stepsHtml = guideData.studentSteps
      .map((step) => {
        const desc = escapeHtml(pickLang(step.desc, l));
        const chapNote = step.num === 2
          ? `<div class="guide-step-meta">${l === 'en' ? `Active chapter: ${chapTitle}` : `Bab aktif: ${chapTitle}`}</div>`
          : '';
        const btnCls = step.primary ? 'btn btn-primary btn-sm' : 'btn btn-ghost btn-sm';
        return `<div class="guide-step-box">
          <div class="guide-step-num" aria-hidden="true">${step.num}</div>
          <div class="guide-step-title">${escapeHtml(pickLang(step.title, l))}</div>
          <p class="guide-step-desc">${desc}</p>
          ${chapNote}
          <div class="guide-step-cta">
            <button type="button" class="${btnCls}" ${step.attr}>${escapeHtml(pickLang(step.btnLabel, l))}</button>
          </div>
        </div>`;
      })
      .join('');

    const pathsHtml = guideData.quickPaths
      .map((p) => `<button type="button" class="guide-path-btn" data-guide-path="${escapeHtml(p.id)}">
        <span class="guide-path-title">${escapeHtml(pickLang(p.title, l))}</span>
        <span class="guide-path-desc">${escapeHtml(pickLang(p.desc, l))}</span>
      </button>`)
      .join('');

    const goalHeading = l === 'en' ? 'Pick Your Goal Right Now' : 'Pilih Situasi Anda';

    return `<div class="guide-panel" role="tabpanel" id="guide-panel-student" aria-labelledby="guide-tab-student">
      <div class="guide-steps-grid">${stepsHtml}</div>
      <div class="guide-subhead">${goalHeading}</div>
      <div class="guide-path-grid">${pathsHtml}</div>
    </div>`;
  }

  function renderParentTabHtml(state, l) {
    const advice = getParentRadarAdvice(state && state.radar, l);
    const comfortOn = Boolean(state && state.comfortMode);

    const routineHtml = guideData.parentSteps
      .map((step) => `<div class="guide-step-box">
        <div class="guide-step-num" aria-hidden="true">${step.num}</div>
        <div class="guide-step-title">${escapeHtml(pickLang(step.title, l))}</div>
        <p class="guide-step-desc">${escapeHtml(pickLang(step.desc, l))}</p>
      </div>`)
      .join('');

    const peaceItems = guideData.peaceOfMind.items
      .map((item) => `<li>${escapeHtml(pickLang(item, l))}</li>`)
      .join('');

    const liveLabel = l === 'en' ? 'Live Radar Focus for Your Child' : 'Fokus Semasa Radar Anak Anda';
    const reportBtn = l === 'en' ? "Open Child's Progress Report" : 'Buka Laporan Kemajuan Anak';
    const comfortBtn = l === 'en'
      ? (comfortOn ? 'Large Text A+ (On)' : 'Toggle Large Text A+')
      : (comfortOn ? 'Teks Besar A+ (Aktif)' : 'Aktifkan Teks Besar A+');
    const codesBtn = l === 'en' ? 'Understand TP1–TP6 & K1/N1' : 'Fahami Kod TP1–TP6 & K1/N1';

    return `<div class="guide-panel" role="tabpanel" id="guide-panel-parent" aria-labelledby="guide-tab-parent">
      <div class="guide-subhead">${l === 'en' ? '3-Minute Weekly Check-in Routine' : 'Rutin Semakan Mingguan 3 Minit'}</div>
      <div class="guide-parent-grid">${routineHtml}</div>
      <div class="guide-parent-info-row">
        <div class="guide-info-box">
          <div class="guide-info-title">${liveLabel}</div>
          <div class="guide-info-lead">${escapeHtml(advice.headline)}</div>
          <p class="guide-info-text">${escapeHtml(advice.action)}</p>
        </div>
        <div class="guide-info-box">
          <div class="guide-info-title">${escapeHtml(pickLang(guideData.peaceOfMind.title, l))}</div>
          <ul class="guide-info-list">${peaceItems}</ul>
        </div>
      </div>
      <div class="guide-actions-row">
        <button type="button" class="btn btn-primary btn-sm" data-nav="profile">${escapeHtml(reportBtn)}</button>
        <button type="button" class="btn btn-ghost btn-sm" id="btn-guide-parent-comfort" aria-pressed="${comfortOn ? 'true' : 'false'}">${escapeHtml(comfortBtn)}</button>
        <button type="button" class="btn btn-ghost btn-sm" data-guide-tab="features">${escapeHtml(codesBtn)}</button>
      </div>
    </div>`;
  }

  function renderFeaturesTabHtml(openFaq, l) {
    const glossaryHtml = guideData.glossary
      .map((item) => `<div class="guide-glossary-item">
        <div class="guide-glossary-term">${escapeHtml(pickLang(item.term, l))}</div>
        <div class="guide-glossary-desc">${escapeHtml(pickLang(item.desc, l))}</div>
      </div>`)
      .join('');

    const faqHtml = faqItems
      .map((item, idx) => {
        const isOpen = openFaq === idx;
        return `<div class="guide-faq-item">
          <button type="button" class="guide-faq-btn" data-guide-faq="${idx}" aria-expanded="${isOpen ? 'true' : 'false'}" aria-controls="guide-faq-panel-${idx}">
            <span>${escapeHtml(pickLang(item.q, l))}</span>
            ${renderChevronSvg(isOpen)}
          </button>
          <div class="guide-faq-panel" id="guide-faq-panel-${idx}"${isOpen ? '' : ' hidden'}>
            <p>${escapeHtml(pickLang(item.a, l))}</p>
          </div>
        </div>`;
      })
      .join('');

    return `<div class="guide-panel" role="tabpanel" id="guide-panel-features" aria-labelledby="guide-tab-features">
      <div class="guide-subhead">${l === 'en' ? 'Feature & Code Glossary' : 'Peta Ciri & Kod Penting'}</div>
      <div class="guide-glossary-grid">${glossaryHtml}</div>
      <div class="guide-subhead">${l === 'en' ? 'Frequently Asked Questions' : 'Soalan Lazim (FAQ)'}</div>
      <div class="guide-faq-list">${faqHtml}</div>
    </div>`;
  }

  function renderGuideSectionHtml(state, activeChapObj, lang, uiState) {
    const l = lang === 'en' ? 'en' : 'bm';
    const ui = uiState || {};
    const expanded = Boolean(ui.expanded);
    const activeTab = ui.tab === 'parent' || ui.tab === 'features' ? ui.tab : 'student';
    const openFaq = Number.isInteger(ui.openFaq) ? ui.openFaq : null;

    const title = escapeHtml(pickLang(guideData.header.title, l));
    const sub = escapeHtml(pickLang(guideData.header.subtitle, l));
    const toggleLabel = escapeHtml(pickLang(expanded ? guideData.header.hideLabel : guideData.header.showLabel, l));
    const sectionAria = escapeHtml(title);

    let bodyHtml = '';
    if (expanded) {
      const tabsHtml = guideData.tabs
        .map((tab) => {
          const isActive = tab.id === activeTab;
          return `<button type="button" class="guide-tab${isActive ? ' active' : ''}" id="guide-tab-${tab.id}" role="tab" aria-selected="${isActive ? 'true' : 'false'}" aria-controls="guide-panel-${tab.id}" data-guide-tab="${tab.id}">${escapeHtml(pickLang(tab.label, l))}</button>`;
        })
        .join('');

      let panelHtml = '';
      if (activeTab === 'parent') {
        panelHtml = renderParentTabHtml(state, l);
      } else if (activeTab === 'features') {
        panelHtml = renderFeaturesTabHtml(openFaq, l);
      } else {
        panelHtml = renderStudentTabHtml(activeChapObj, l);
      }

      bodyHtml = `<div id="guide-studio-body">
        <div class="guide-tabs" role="tablist" aria-label="${l === 'en' ? 'Quick Start Guide sections' : 'Bahagian Panduan Mula Pantas'}">${tabsHtml}</div>
        ${panelHtml}
      </div>`;
    }

    return `<section class="card guide-studio-card no-print" id="guide-to-start-section" aria-label="${sectionAria}">
      <div class="guide-hdr">
        <div class="guide-hdr-copy">
          <h2 class="guide-title">${title}</h2>
          <p class="guide-sub">${sub}</p>
        </div>
        <button type="button" class="btn btn-ghost btn-sm guide-toggle-btn" id="btn-toggle-guide" aria-expanded="${expanded ? 'true' : 'false'}" aria-controls="guide-studio-body">
          <span>${toggleLabel}</span>
          ${renderChevronSvg(expanded)}
        </button>
      </div>
      ${bodyHtml}
    </section>`;
  }

  App.guide = {
    guideData,
    faqItems,
    getParentRadarAdvice,
    renderGuideSectionHtml
  };
})(typeof window !== 'undefined' ? window : globalThis);
