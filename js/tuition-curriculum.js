/**
 * AddMath Mudah v6.0 — 3-Phase Tuition Campaign Curriculum, Live SPM Grade Forecast,
 * Warm Malaysian Cikgu SVG Companion & Spaced-Repetition Mistake Repair Queue.
 * Pure zero-build IIFE attaching to window.AddMathApp.tuition.
 */
window.AddMathApp = window.AddMathApp || {};

(function (App) {
  'use strict';

  const PHASES = [
    {
      id: 'p1',
      tier: 1,
      badge: { bm: 'Fasa 1 • G → C+', en: 'Phase 1 • G → C+' },
      title: { bm: 'Penyelamat Algebra & Jaring Keselamatan', en: 'Algebra Rescue & Safety Net' },
      desc: {
        bm: 'Tutup lubang asas Tingkatan 1–3 dulu, kemudian kutip markah mudah wajib Kertas 1 & 2.',
        en: 'Patch Form 1–3 algebra gaps first, then collect guaranteed high-yield SPM marks.'
      },
      chapters: ['f4-c1', 'f4-c2', 'f4-c4', 'f4-c5', 'f4-c6', 'f4-c10']
    },
    {
      id: 'p2',
      tier: 2,
      badge: { bm: 'Fasa 2 • C+ → B+', en: 'Phase 2 • C+ → B+' },
      title: { bm: 'Penguasaan Teras K1/N1', en: 'Core K1/N1 Mastery' },
      desc: {
        bm: 'Bina jalan kerja lengkap merentasi algebra, geometri, vektor, sukatan membulat & kalkulus asas.',
        en: 'Build complete K1/N1 working across systems, geometry, vectors, circular measure & core calculus.'
      },
      chapters: ['f4-c3', 'f4-c7', 'f4-c8', 'f4-c9', 'f5-c1', 'f5-c2', 'f5-c3', 'f5-c4']
    },
    {
      id: 'p3',
      tier: 3,
      badge: { bm: 'Fasa 3 • B+ → A+', en: 'Phase 3 • B+ → A+' },
      title: { bm: 'Penamat Gred A / A+ & Bos SPM', en: 'A / A+ Finisher & SPM Bosses' },
      desc: {
        bm: 'Tawan topik pembeza gred tinggi Tingkatan 5 & lulus peperiksaan penuh Kertas 1 & 2.',
        en: 'Conquer high-leverage Form 5 topics and crush full timed Paper 1 & Paper 2 exams.'
      },
      chapters: ['f5-c5', 'f5-c6', 'f5-c7', 'f5-c8']
    }
  ];

  const ALGEBRA_SKILLS = [
    {
      id: 'alg-1',
      icon: '±',
      title: { bm: 'Tanda Negatif & Kurungan', en: 'Negative Signs & Brackets' },
      short: { bm: 'Tanda & Kurungan', en: 'Signs & Brackets' },
      linkedChaps: ['f4-c1', 'f4-c2', 'f4-c3']
    },
    {
      id: 'alg-2',
      icon: '⇄',
      title: { bm: 'Tukar Perkara Rumus', en: 'Changing Subject of Formula' },
      short: { bm: 'Perkara Rumus', en: 'Formula Subject' },
      linkedChaps: ['f4-c1', 'f4-c6', 'f4-c10']
    },
    {
      id: 'alg-3',
      icon: '÷',
      title: { bm: 'Pecahan Algebra', en: 'Algebraic Fractions' },
      short: { bm: 'Pecahan Algebra', en: 'Algebra Fractions' },
      linkedChaps: ['f4-c1', 'f4-c4', 'f5-c2']
    },
    {
      id: 'alg-4',
      icon: '()',
      title: { bm: 'Pemfaktoran Kuadratik', en: 'Quadratic Factorisation' },
      short: { bm: 'Pemfaktoran', en: 'Factorisation' },
      linkedChaps: ['f4-c2', 'f5-c2', 'f5-c6']
    },
    {
      id: 'alg-5',
      icon: 'xⁿ',
      title: { bm: 'Indeks & Punca Asas', en: 'Basic Indices & Roots' },
      short: { bm: 'Indeks Asas', en: 'Basic Indices' },
      linkedChaps: ['f4-c4', 'f4-c5', 'f5-c3']
    },
    {
      id: 'alg-6',
      icon: '↗',
      title: { bm: 'Garis Lurus y = mx + c', en: 'Straight Line y = mx + c' },
      short: { bm: 'Garis Lurus', en: 'Linear Line' },
      linkedChaps: ['f4-c6', 'f4-c7', 'f5-c7']
    }
  ];

  const CHAPTER_GAME_MAP = {
    'f4-c1': { gameId: 'func-factory', level: 1, mode: 'easy' },
    'f4-c2': { gameId: 'parabola-archer', level: 1, mode: 'easy' },
    'f4-c3': { gameId: 'parabola-archer', level: 8, mode: 'easy' },
    'f4-c4': { gameId: 'log-alchemy', level: 1, mode: 'easy' },
    'f4-c5': { gameId: 'log-alchemy', level: 5, mode: 'easy' },
    'f4-c6': { gameId: 'vector-navigator', level: 1, mode: 'easy' },
    'f4-c7': { gameId: 'vector-navigator', level: 4, mode: 'easy' },
    'f4-c8': { gameId: 'vector-navigator', level: 7, mode: 'easy' },
    'f4-c9': { gameId: 'vector-navigator', level: 9, mode: 'easy' },
    'f4-c10': { gameId: 'log-alchemy', level: 9, mode: 'easy' },
    'f5-c1': { gameId: 'trig-wave-studio', level: 1, mode: 'easy' },
    'f5-c2': { gameId: 'calculus-coaster', level: 1, mode: 'easy' },
    'f5-c3': { gameId: 'calculus-coaster', level: 5, mode: 'easy' },
    'f5-c4': { gameId: 'prob-strategist', level: 1, mode: 'easy' },
    'f5-c5': { gameId: 'prob-strategist', level: 4, mode: 'medium' },
    'f5-c6': { gameId: 'trig-wave-studio', level: 6, mode: 'medium' },
    'f5-c7': { gameId: 'prob-strategist', level: 8, mode: 'medium' },
    'f5-c8': { gameId: 'calculus-coaster', level: 8, mode: 'medium' }
  };

  const PAPER_CHAPTERS = {
    p1: ['f4-c1', 'f4-c2', 'f4-c4', 'f4-c5', 'f4-c7', 'f4-c8', 'f5-c1', 'f5-c2', 'f5-c3', 'f5-c4', 'f5-c5', 'f5-c6'],
    p2: ['f4-c3', 'f4-c6', 'f4-c9', 'f4-c10', 'f5-c2', 'f5-c3', 'f5-c5', 'f5-c6', 'f5-c7', 'f5-c8']
  };

  const GRADE_LADDER = [
    { grade: 'A+', min: 90, color: '#047857' },
    { grade: 'A', min: 80, color: '#059669' },
    { grade: 'A-', min: 70, color: '#0f766e' },
    { grade: 'B+', min: 65, color: '#1d4ed8' },
    { grade: 'B', min: 60, color: '#2563eb' },
    { grade: 'C+', min: 55, color: '#0369a1' },
    { grade: 'C', min: 50, color: '#b45309' },
    { grade: 'D', min: 45, color: '#c2410c' },
    { grade: 'E', min: 40, color: '#dc2626' },
    { grade: 'G', min: 0, color: '#991b1b' }
  ];

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatLocalDate(d) {
    if (App.gamify && typeof App.gamify.formatLocalDate === 'function') {
      return App.gamify.formatLocalDate(d);
    }
    const dt = d instanceof Date ? d : new Date();
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
  }

  function addDaysStr(dateStr, days) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr || ''));
    const dt = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date();
    dt.setDate(dt.getDate() + Math.max(0, Number(days) || 0));
    return formatLocalDate(dt);
  }

  function ensureTuitionState(state) {
    if (!state || typeof state !== 'object') return null;
    if (!state.tuition || typeof state.tuition !== 'object') {
      state.tuition = {
        algebraDone: {},
        algebraFastTracked: false,
        algebraDiagScore: null,
        classesDone: {},
        mistakeQueue: [],
        comebackCount: 0,
        examHistory: [],
        streakFreeze: { available: 1, weekKey: '', lastSavedDate: '' }
      };
    }
    const t = state.tuition;
    if (!t.algebraDone || typeof t.algebraDone !== 'object') t.algebraDone = {};
    if (!t.classesDone || typeof t.classesDone !== 'object') t.classesDone = {};
    if (!Array.isArray(t.mistakeQueue)) t.mistakeQueue = [];
    if (!Array.isArray(t.examHistory)) t.examHistory = [];
    if (!t.streakFreeze || typeof t.streakFreeze !== 'object') {
      t.streakFreeze = { available: 1, weekKey: '', lastSavedDate: '' };
    }
    return t;
  }

  function gradeFromPct(pct) {
    const p = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
    for (let i = 0; i < GRADE_LADDER.length; i++) {
      if (p >= GRADE_LADDER[i].min) {
        const cur = GRADE_LADDER[i];
        const next = i > 0 ? GRADE_LADDER[i - 1] : null;
        return {
          grade: cur.grade,
          color: cur.color,
          nextGrade: next ? next.grade : 'A+',
          nextMinPct: next ? next.min : 100,
          pointsToNext: next ? Math.max(0, next.min - p) : 0
        };
      }
    }
    return { grade: 'G', color: '#991b1b', nextGrade: 'E', nextMinPct: 40, pointsToNext: 40 };
  }

  function getAlgebraStats(state) {
    const t = ensureTuitionState(state);
    if (!t) return { passed: 0, total: 6, fastTracked: false, complete: false };
    let passed = 0;
    ALGEBRA_SKILLS.forEach((s) => {
      if (t.algebraDone[s.id] && t.algebraDone[s.id].passed) passed++;
    });
    const fastTracked = Boolean(t.algebraFastTracked);
    return {
      passed,
      total: ALGEBRA_SKILLS.length,
      fastTracked,
      complete: fastTracked || passed === ALGEBRA_SKILLS.length
    };
  }

  function getPhaseStatus(state, phase) {
    const t = ensureTuitionState(state);
    const done = phase.chapters.filter((cid) => Boolean(t && t.classesDone[cid] && t.classesDone[cid].passed)).length;
    const total = phase.chapters.length;
    return { done, total, complete: done === total, pct: total ? Math.round((done / total) * 100) : 0 };
  }

  function getChapterReadiness(state, chapId) {
    const mastery = Math.min(100, Number((state && state.mastery && state.mastery[chapId]) || 0));
    const cls = state && state.tuition && state.tuition.classesDone && state.tuition.classesDone[chapId];
    const clsScore = cls && cls.passed ? 100 : (cls && cls.k1Done ? 50 : 0);
    let bankDone = 0;
    if (state && state.masterBankDone) {
      Object.keys(state.masterBankDone).forEach((k) => {
        if (k.startsWith(chapId + ':') && state.masterBankDone[k]) bankDone++;
      });
    }
    const bankScore = Math.min(100, (bankDone / 10) * 100);
    return Math.round(mastery * 0.45 + clsScore * 0.35 + bankScore * 0.20);
  }

  function computeSpmGradeForecast(state, chapters) {
    const t = ensureTuitionState(state) || { algebraDone: {}, classesDone: {}, examHistory: [], algebraFastTracked: false };
    const chapList = Array.isArray(chapters) && chapters.length ? chapters : (App.chapters || []);
    const totalChaps = Math.max(18, chapList.length);

    // 1. Algebra Rescue (10% weight)
    const algStats = getAlgebraStats(state);
    const algPct = algStats.fastTracked ? 100 : Math.round((algStats.passed / algStats.total) * 100);

    // 2. Tuition Classes completed (30% weight)
    const classesPassed = Object.keys(t.classesDone).filter((k) => t.classesDone[k] && t.classesDone[k].passed).length;
    const classesPct = Math.min(100, Math.round((classesPassed / totalChaps) * 100));

    // 3. Master Bank + Chapter Mastery (20% weight)
    const bankDone = state && state.masterBankDone
      ? Object.keys(state.masterBankDone).filter((k) => state.masterBankDone[k]).length
      : 0;
    const bankPct = Math.min(100, Math.round((bankDone / (totalChaps * 10)) * 100));
    const avgMastery = chapList.length
      ? Math.round(chapList.reduce((sum, c) => sum + Math.min(100, Number((state && state.mastery && state.mastery[c.id]) || 0)), 0) / chapList.length)
      : 0;
    const studyPct = Math.round(bankPct * 0.55 + avgMastery * 0.45);

    // 4. 7 Games Stars (10% weight)
    let gamesPct = 0;
    if (App.games && typeof App.games.getOverallStats === 'function' && state) {
      try {
        const gs = App.games.getOverallStats(state);
        gamesPct = gs.totalStars ? Math.min(100, Math.round((gs.earnedStars / Math.min(gs.totalStars, 231)) * 100)) : 0;
      } catch (_) {
        gamesPct = 0;
      }
    }

    // 5. Exam History (30% weight — best recent per paper)
    const p1Exams = t.examHistory.filter((e) => e.paper === 'p1');
    const p2Exams = t.examHistory.filter((e) => e.paper === 'p2');
    const bestP1 = p1Exams.length ? Math.max(...p1Exams.map((e) => Number(e.pct) || 0)) : 0;
    const bestP2 = p2Exams.length ? Math.max(...p2Exams.map((e) => Number(e.pct) || 0)) : 0;
    const examAvg = (bestP1 + bestP2) / 2;

    const rawTotal = algPct * 0.10 + classesPct * 0.30 + studyPct * 0.20 + gamesPct * 0.10 + examAvg * 0.30;
    const pct = Math.min(100, Math.max(0, Math.round(rawTotal)));

    const p1ChapAvg = Math.round(PAPER_CHAPTERS.p1.reduce((s, cid) => s + getChapterReadiness(state, cid), 0) / PAPER_CHAPTERS.p1.length);
    const p2ChapAvg = Math.round(PAPER_CHAPTERS.p2.reduce((s, cid) => s + getChapterReadiness(state, cid), 0) / PAPER_CHAPTERS.p2.length);
    const paper1Pct = Math.min(100, Math.round(p1ChapAvg * 0.55 + algPct * 0.10 + bestP1 * 0.35));
    const paper2Pct = Math.min(100, Math.round(p2ChapAvg * 0.60 + bestP2 * 0.40));

    const gInfo = gradeFromPct(pct);
    return {
      pct,
      grade: gInfo.grade,
      color: gInfo.color,
      paper1Pct,
      paper2Pct,
      nextGrade: gInfo.nextGrade,
      nextMinPct: gInfo.nextMinPct,
      pointsToNext: gInfo.pointsToNext,
      breakdown: {
        algebra: algPct,
        classes: classesPct,
        bank: studyPct,
        games: gamesPct,
        exams: Math.round(examAvg)
      },
      phaseStatus: {
        p1: getPhaseStatus(state, PHASES[0]),
        p2: getPhaseStatus(state, PHASES[1]),
        p3: getPhaseStatus(state, PHASES[2])
      },
      disclaimer: {
        bm: 'Anggaran persediaan berasaskan kemajuan latihan & simulasi dalam aplikasi (bukan gred rasmi LPM).',
        en: 'Readiness estimate based on in-app classes, practice & mock exams (not an official LPM grade).'
      }
    };
  }

  function getDueMistakes(state, todayOverride) {
    const t = ensureTuitionState(state);
    if (!t) return [];
    const today = typeof todayOverride === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(todayOverride)
      ? todayOverride
      : formatLocalDate(new Date());
    return t.mistakeQueue.filter((item) => !item.dueDate || item.dueDate <= today);
  }

  function enqueueMistake(state, item, todayOverride) {
    const t = ensureTuitionState(state);
    if (!t || !item || !item.prompt) return false;
    const today = typeof todayOverride === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(todayOverride)
      ? todayOverride
      : formatLocalDate(new Date());
    const chapId = item.chapId || 'f4-c1';
    const rawKey = `${chapId}:${String(item.prompt).replace(/\s+/g, ' ').trim().slice(0, 60)}`;
    const safeId = item.id ? String(item.id).slice(0, 80) : rawKey;

    const existing = t.mistakeQueue.find((m) => m.id === safeId || (m.chapId === chapId && m.prompt === String(item.prompt).slice(0, 320)));
    if (existing) {
      existing.dueDate = today;
      existing.streak = 0;
      existing.intervalDays = 1;
      return true;
    }
    t.mistakeQueue.unshift({
      id: safeId,
      chapId,
      code: (item.code === 'P' || item.code === 'K' || item.code === 'J') ? item.code : 'K',
      prompt: String(item.prompt).slice(0, 320),
      answer: String(item.answer == null ? '' : item.answer).slice(0, 120),
      hint: String(item.hint || '').slice(0, 260),
      explain: String(item.explain || '').slice(0, 360),
      dueDate: today,
      intervalDays: 1,
      streak: 0
    });
    if (t.mistakeQueue.length > 40) t.mistakeQueue = t.mistakeQueue.slice(0, 40);
    return true;
  }

  function markMistakeRepaired(state, mistakeId, passed, todayOverride) {
    const t = ensureTuitionState(state);
    if (!t) return { removed: false, found: false };
    const idx = t.mistakeQueue.findIndex((m) => m.id === mistakeId);
    if (idx < 0) return { removed: false, found: false };
    const today = typeof todayOverride === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(todayOverride)
      ? todayOverride
      : formatLocalDate(new Date());
    const item = t.mistakeQueue[idx];

    if (passed) {
      item.streak = (item.streak || 0) + 1;
      t.comebackCount = (t.comebackCount || 0) + 1;
      if (item.streak >= 3) {
        t.mistakeQueue.splice(idx, 1);
        return { removed: true, found: true, comebackCount: t.comebackCount };
      }
      item.intervalDays = item.streak === 1 ? 3 : 7;
      item.dueDate = addDaysStr(today, item.intervalDays);
      return { removed: false, found: true, nextDue: item.dueDate, streak: item.streak };
    }
    item.streak = 0;
    item.intervalDays = 1;
    item.dueDate = today;
    return { removed: false, found: true, nextDue: today, streak: 0 };
  }

  function getNextRecommendedMission(state, chapters) {
    const t = ensureTuitionState(state) || { algebraDone: {}, algebraFastTracked: false, classesDone: {} };
    const due = getDueMistakes(state);
    if (due.length >= 3) {
      return {
        type: 'repair',
        id: 'repair',
        count: due.length,
        labelBm: `Klinik Baiki Kesilapan (${due.length} soalan)`,
        labelEn: `Mistake Repair Clinic (${due.length} items)`
      };
    }

    const algStats = getAlgebraStats(state);
    if (!algStats.complete) {
      const nextAlg = ALGEBRA_SKILLS.find((s) => !(t.algebraDone[s.id] && t.algebraDone[s.id].passed)) || ALGEBRA_SKILLS[0];
      return {
        type: 'algebra',
        id: nextAlg.id,
        labelBm: `Penyelamat Algebra: ${nextAlg.title.bm}`,
        labelEn: `Algebra Rescue: ${nextAlg.title.en}`
      };
    }

    const recList = Array.isArray(state && state.profile && state.profile.recommendedChaps)
      ? state.profile.recommendedChaps
      : [];

    const orderedPhases = [PHASES[0], PHASES[1], PHASES[2]];
    for (const ph of orderedPhases) {
      const phaseChaps = ph.chapters.slice().sort((a, b) => {
        const ra = recList.includes(a) ? 0 : 1;
        const rb = recList.includes(b) ? 0 : 1;
        return ra - rb;
      });
      const nextChap = phaseChaps.find((cid) => !(t.classesDone[cid] && t.classesDone[cid].passed));
      if (nextChap) {
        const chObj = (chapters || App.chapters || []).find((c) => c.id === nextChap);
        return {
          type: 'class',
          id: nextChap,
          phase: ph.id,
          labelBm: chObj ? `Kelas ${chObj.code.bm}: ${chObj.title.bm}` : `Kelas ${nextChap}`,
          labelEn: chObj ? `Class ${chObj.code.en}: ${chObj.title.en}` : `Class ${nextChap}`
        };
      }
    }

    return {
      type: 'exam',
      id: 'full-p1',
      labelBm: 'Peperiksaan Penuh Kertas 1 SPM (80m)',
      labelEn: 'Full Timed SPM Paper 1 (80m)'
    };
  }

  function renderCikguAvatarSvg(mood, size) {
    const px = Math.max(36, Math.min(120, Number(size) || 64));
    const m = String(mood || 'welcome');
    let mouth = '<path d="M25 41 Q32 46 39 41" fill="none" stroke="#7c2d12" stroke-width="2.4" stroke-linecap="round"/>';
    let badge = '#0f766e';
    let sparkle = '';
    if (m === 'celebrate' || m === 'cheer') {
      mouth = '<path d="M24 39 Q32 49 40 39" fill="#fff" stroke="#7c2d12" stroke-width="2.2" stroke-linecap="round"/>';
      badge = '#059669';
      sparkle = '<path d="M52 10 L53.5 14 L57.5 15.5 L53.5 17 L52 21 L50.5 17 L46.5 15.5 L50.5 14 Z" fill="#f59e0b"/>';
    } else if (m === 'repair') {
      mouth = '<path d="M26 42 Q32 45 38 42" fill="none" stroke="#7c2d12" stroke-width="2.2" stroke-linecap="round"/>';
      badge = '#b45309';
      sparkle = '<circle cx="52" cy="14" r="6" fill="#fef3c7" stroke="#b45309" stroke-width="1.6"/><text x="52" y="17.5" text-anchor="middle" font-size="8" font-weight="800" fill="#b45309">+</text>';
    } else if (m === 'boss') {
      mouth = '<path d="M25 42 L39 41" fill="none" stroke="#7c2d12" stroke-width="2.4" stroke-linecap="round"/>';
      badge = '#1d4ed8';
      sparkle = '<polygon points="52,7 55,13 61,14 56,18 58,24 52,20 46,24 48,18 43,14 49,13" fill="#dc2626"/>';
    }

    return `<svg class="cikgu-svg" width="${px}" height="${px}" viewBox="0 0 64 64" role="img" aria-label="Cikgu AddMath Mudah">
      <circle cx="32" cy="32" r="30" fill="#eff4ff" stroke="#1d4ed8" stroke-width="2.4"/>
      <path d="M13 58 C15 47 23 44 32 44 C41 44 49 47 51 58 Z" fill="#1d4ed8"/>
      <path d="M26 45 L32 54 L38 45 Z" fill="#ffffff"/>
      <rect x="29.5" y="48" width="5" height="9" rx="2" fill="${badge}"/>
      <circle cx="32" cy="30" r="14.5" fill="#f3c6a5"/>
      <path d="M17 27 C17 15 24 12 32 12 C40 12 47 15 47 27 C44 22 39 20 32 20 C25 20 20 22 17 27 Z" fill="#1e293b"/>
      <rect x="21" y="27" width="9" height="6.5" rx="3" fill="rgba(255,255,255,0.65)" stroke="#1e293b" stroke-width="2"/>
      <rect x="34" y="27" width="9" height="6.5" rx="3" fill="rgba(255,255,255,0.65)" stroke="#1e293b" stroke-width="2"/>
      <line x1="30" y1="30" x2="34" y2="30" stroke="#1e293b" stroke-width="2"/>
      <circle cx="25.5" cy="30.2" r="1.5" fill="#0f172a"/>
      <circle cx="38.5" cy="30.2" r="1.5" fill="#0f172a"/>
      ${mouth}
      ${sparkle}
    </svg>`;
  }

  function getCikguMessage(state, forecast, lang) {
    const bm = lang === 'bm';
    const t = ensureTuitionState(state) || { streakFreeze: {}, mistakeQueue: [] };
    const today = formatLocalDate(new Date());
    const due = getDueMistakes(state, today);
    const name = (state && state.profile && state.profile.name) ? state.profile.name.trim() : '';
    const greet = name ? `${name}, ` : '';

    if (t.streakFreeze && t.streakFreeze.lastSavedDate === today) {
      return {
        mood: 'cheer',
        text: bm
          ? `${greet}syabas datang semula! Beku Streak mingguan telah menyelamatkan rekod ${state.streak} hari anda. Jom sambung perlahan 15 minit hari ini.`
          : `${greet}welcome back! Your weekly Streak Freeze saved your ${state.streak}-day streak. Let's do a calm 15-minute session today.`
      };
    }

    if (due.length >= 3) {
      return {
        mood: 'repair',
        text: bm
          ? `${greet}ada ${due.length} soalan dalam Klinik Baiki Kesilapan! Jangan risau — setiap soalan yang berjaya dibaiki beri +20 Comeback XP.`
          : `${greet}you have ${due.length} cards waiting in the Mistake Repair Clinic! No stress — every fixed card earns +20 Comeback XP.`
      };
    }

    const r = (state && state.radar) || { P: 0, K: 0, J: 0 };
    if (forecast.pct >= 80) {
      return {
        mood: 'celebrate',
        text: bm
          ? `${greet}anggaran gred anda sudah ${forecast.grade} (${forecast.pct}%)! Masa asah kelajuan dengan Peperiksaan Penuh Kertas 1 & 2 untuk kunci A+.`
          : `${greet}your readiness is already ${forecast.grade} (${forecast.pct}%)! Time to sharpen exam speed on Full Paper 1 & 2 to lock in A+.`
      };
    }
    if (forecast.pct >= 55) {
      return {
        mood: 'cheer',
        text: bm
          ? `${greet}laju betul kemajuan anda (${forecast.grade}, ${forecast.pct}%)! Tinggal ${forecast.pointsToNext} mata lagi untuk naik ke ${forecast.nextGrade}.`
          : `${greet}awesome momentum (${forecast.grade}, ${forecast.pct}%)! Just ${forecast.pointsToNext} points away from ${forecast.nextGrade}.`
      };
    }
    if ((r.J || 0) > (r.P || 0) && (r.J || 0) >= 3) {
      return {
        mood: 'coach',
        text: bm
          ? `${greet}konsep anda makin kuat — cuma hati-hati tanda (+/-) dan bundar! Misi 5 minit Penyelamat Algebra sangat membantu.`
          : `${greet}your concepts are solid — just watch sign flips (+/-) and rounding! A 5-min Algebra Rescue drill will fix that fast.`
      };
    }
    return {
      mood: 'welcome',
      text: bm
        ? `${greet}jangan takut kalau asas rasa lemah. Kita naik satu kelas 15 minit setiap hari — dari G ke A+ bersama-sama!`
        : `${greet}never worry if your basics feel shaky. One calm 15-minute tuition class a day will carry you from G to A+!`
    };
  }

  function renderCampaignHubHtml(state, chapters, lang, uiState) {
    const bm = lang === 'bm';
    const L = (a, b) => (bm ? a : b);
    const t = ensureTuitionState(state) || { algebraDone: {}, algebraFastTracked: false, classesDone: {}, mistakeQueue: [], streakFreeze: { available: 1 } };
    const chapList = Array.isArray(chapters) && chapters.length ? chapters : (App.chapters || []);
    const forecast = computeSpmGradeForecast(state, chapList);
    const algStats = getAlgebraStats(state);
    const dueMistakes = getDueMistakes(state);
    const nextMission = getNextRecommendedMission(state, chapList);
    const cikgu = getCikguMessage(state, forecast, lang);
    const selectedPhase = (uiState && uiState.phase) || (forecast.phaseStatus.p1.complete ? (forecast.phaseStatus.p2.complete ? 'p3' : 'p2') : 'p1');
    const activePhaseObj = PHASES.find((p) => p.id === selectedPhase) || PHASES[0];
    const freezeAvail = t.streakFreeze ? t.streakFreeze.available : 1;

    let primaryCtaAttr = `data-start-tuition-class="${nextMission.id}"`;
    let primaryCtaLabel = L('Mula Kelas 15 Minit Hari Ini →', 'Start Today’s 15-Min Class →');
    if (nextMission.type === 'algebra') {
      primaryCtaAttr = `data-start-alg="${nextMission.id}"`;
      primaryCtaLabel = L('Mula Penyelamat Algebra (5 min) →', 'Start Algebra Rescue (5 min) →');
    } else if (nextMission.type === 'repair') {
      primaryCtaAttr = 'data-open-repair="1"';
      primaryCtaLabel = L(`Baiki Kesilapan Sekarang (${dueMistakes.length}) →`, `Repair Mistakes Now (${dueMistakes.length}) →`);
    } else if (nextMission.type === 'exam') {
      primaryCtaAttr = `data-start-exam="${nextMission.id}"`;
      primaryCtaLabel = L('Cabar Kertas 1 SPM (80m) →', 'Challenge SPM Paper 1 (80m) →');
    }

    const gradeScalePills = ['G', 'E', 'D', 'C', 'C+', 'B', 'B+', 'A-', 'A', 'A+']
      .map((g) => `<span class="tc-grade-pip ${g === forecast.grade ? 'active' : ''}">${g}</span>`)
      .join('');

    const algebraStrip = activePhaseObj.id === 'p1' ? `
      <div class="tc-alg-strip">
        <div class="tc-alg-head">
          <div>
            <strong>⚡ ${L('Penyelamat Algebra T1–T3', 'Form 1–3 Algebra Rescue')}</strong>
            <span class="tc-alg-meta xp-num">${algStats.fastTracked ? L('Lulus Pantas ✓', 'Fast-Tracked ✓') : `${algStats.passed}/${algStats.total} ${L('selesai', 'cleared')}`}</span>
          </div>
          ${!algStats.fastTracked ? `<button type="button" class="btn btn-outline btn-sm" data-start-alg-diag="1">⚡ ${L('Ujian Pantas (6 Soalan)', 'Fast-Track Test (6Q)')}</button>` : ''}
        </div>
        <div class="tc-alg-pills">
          ${ALGEBRA_SKILLS.map((sk) => {
            const done = Boolean(t.algebraDone[sk.id] && t.algebraDone[sk.id].passed);
            const isNext = !algStats.complete && nextMission.type === 'algebra' && nextMission.id === sk.id;
            return `<button type="button" class="tc-alg-pill ${done ? 'done' : ''} ${isNext ? 'is-next' : ''}" data-start-alg="${sk.id}">
              <span>${done ? '✅' : sk.icon}</span>
              <span>${escapeHtml(bm ? sk.short.bm : sk.short.en)}</span>
            </button>`;
          }).join('')}
        </div>
      </div>
    ` : '';

    const nodeCards = activePhaseObj.chapters.map((cid, idx) => {
      const chObj = chapList.find((c) => c.id === cid);
      const clsInfo = t.classesDone[cid];
      const passed = Boolean(clsInfo && clsInfo.passed);
      const partial = Boolean(clsInfo && (clsInfo.k1Done || clsInfo.gameDone) && !passed);
      const isNext = nextMission.type === 'class' && nextMission.id === cid;
      const numLbl = chObj ? `T${chObj.form}•B${chObj.num}` : cid;
      const numLblEn = chObj ? `F${chObj.form}•C${chObj.num}` : cid;
      const titleLbl = chObj ? (bm ? chObj.title.bm : chObj.title.en) : cid;
      const statusCls = passed ? 'done' : (isNext ? 'is-next' : (partial ? 'partial' : 'ready'));
      const statusTxt = passed
        ? L('Lulus ✓', 'Passed ✓')
        : (isNext ? L('Seterusnya', 'Up Next') : (partial ? L('Sedang jalan', 'In Progress') : L('Mula', 'Start')));
      return `
        <button type="button" class="tc-node-card ${statusCls}" data-start-tuition-class="${cid}">
          <span class="tc-node-orb xp-num">${passed ? '✓' : (idx + 1)}</span>
          <span class="tc-node-body">
            <span class="tc-node-code">${bm ? numLbl : numLblEn}</span>
            <span class="tc-node-title">${escapeHtml(titleLbl)}</span>
          </span>
          <span class="tc-node-tag">${statusTxt}</span>
        </button>
      `;
    }).join('');

    return `
      <section id="tuition-campaign-hub" class="tc-hub" aria-label="${L('Kempen Tuisyen G ke A+', 'G to A+ Tuition Campaign')}">
        <div class="tc-top-grid">
          <div class="tc-grade-panel">
            <div class="tc-eyebrow">${L('METER GRED SPM LANGSUNG', 'LIVE SPM GRADE FORECAST')}</div>
            <div class="tc-grade-row">
              <div class="tc-grade-badge" style="--grade-col:${forecast.color};">
                <span class="tc-grade-letter">${forecast.grade}</span>
                <span class="tc-grade-pct xp-num">${forecast.pct}%</span>
              </div>
              <div class="tc-paper-bars">
                <div class="tc-mini-bar">
                  <div class="tc-mini-bar-lbl"><span>${L('Kertas 1 (80m)', 'Paper 1 (80m)')}</span><span class="xp-num">${forecast.paper1Pct}%</span></div>
                  <div class="tc-track"><div class="tc-fill" style="width:${forecast.paper1Pct}%;background:var(--primary);"></div></div>
                </div>
                <div class="tc-mini-bar">
                  <div class="tc-mini-bar-lbl"><span>${L('Kertas 2 (100m)', 'Paper 2 (100m)')}</span><span class="xp-num">${forecast.paper2Pct}%</span></div>
                  <div class="tc-track"><div class="tc-fill" style="width:${forecast.paper2Pct}%;background:var(--secondary);"></div></div>
                </div>
                <div class="tc-freeze-row">
                  <span class="tc-freeze-pill xp-num">🛡️ ${L(`Beku Streak: ${freezeAvail}/1 minggu ini`, `Streak Freeze: ${freezeAvail}/1 this week`)}</span>
                  ${t.comebackCount > 0 ? `<span class="tc-comeback-pill xp-num">🔥 ${L(`${t.comebackCount} Baiki`, `${t.comebackCount} Comebacks`)}</span>` : ''}
                </div>
              </div>
            </div>
            <div class="tc-grade-scale" aria-hidden="true">${gradeScalePills}</div>
            <div class="tc-disclaimer">${escapeHtml(bm ? forecast.disclaimer.bm : forecast.disclaimer.en)}</div>
          </div>

          <div class="tc-cikgu-panel">
            <div class="tc-cikgu-row">
              ${renderCikguAvatarSvg(cikgu.mood, 66)}
              <div class="tc-cikgu-bubble">
                <div class="tc-cikgu-name">👨‍🏫 ${L('Cikgu AddMath', 'Coach Cikgu')}</div>
                <p class="tc-cikgu-msg">${escapeHtml(cikgu.text)}</p>
              </div>
            </div>
            <div class="tc-next-line">
              <span class="tc-next-kicker">${L('MISI HARI INI:', 'TODAY’S MISSION:')}</span>
              <strong>${escapeHtml(bm ? nextMission.labelBm : nextMission.labelEn)}</strong>
            </div>
            <div class="tc-cta-row">
              <button type="button" class="btn btn-primary" ${primaryCtaAttr}>${primaryCtaLabel}</button>
              ${dueMistakes.length > 0 && nextMission.type !== 'repair'
                ? `<button type="button" class="btn btn-outline btn-sm" data-open-repair="1">🛠️ ${L(`Klinik Baiki (${dueMistakes.length})`, `Repair Deck (${dueMistakes.length})`)}</button>`
                : ''}
              <button type="button" class="btn btn-secondary btn-sm" data-nav="blitz">📝 ${L('Arena Ujian SPM', 'SPM Exam Arena')}</button>
            </div>
          </div>
        </div>

        <div class="tc-phase-bar" role="tablist" aria-label="${L('3 Fasa Kempen SPM', '3 SPM Campaign Phases')}">
          ${PHASES.map((ph) => {
            const st = forecast.phaseStatus[ph.id];
            const active = ph.id === activePhaseObj.id;
            return `<button type="button" role="tab" aria-selected="${active ? 'true' : 'false'}" class="tc-phase-tab ${active ? 'active' : ''}" data-campaign-phase="${ph.id}">
              <span class="tc-phase-badge">${bm ? ph.badge.bm : ph.badge.en}</span>
              <span class="tc-phase-title">${bm ? ph.title.bm : ph.title.en}</span>
              <span class="tc-phase-prog xp-num">${st.done}/${st.total} ${L('bab', 'ch')}</span>
            </button>`;
          }).join('')}
        </div>

        <div class="tc-phase-body">
          <p class="tc-phase-desc">${escapeHtml(bm ? activePhaseObj.desc.bm : activePhaseObj.desc.en)}</p>
          ${algebraStrip}
          <div class="tc-nodes-grid">${nodeCards}</div>
        </div>
      </section>
    `;
  }

  App.tuition = {
    PHASES,
    ALGEBRA_SKILLS,
    CHAPTER_GAME_MAP,
    GRADE_LADDER,
    ensureTuitionState,
    gradeFromPct,
    getAlgebraStats,
    getPhaseStatus,
    getChapterReadiness,
    computeSpmGradeForecast,
    getNextRecommendedMission,
    enqueueMistake,
    getDueMistakes,
    markMistakeRepaired,
    renderCikguAvatarSvg,
    getCikguMessage,
    renderCampaignHubHtml
  };
})(window.AddMathApp);
