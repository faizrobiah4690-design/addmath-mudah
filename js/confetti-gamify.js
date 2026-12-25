/**
 * AddMath Mudah — Enjin Gamifikasi, Misi Harian, Profil Diagnostik & Konfeti Perayaan
 */
window.AddMathApp = window.AddMathApp || {};

(function (App) {
  'use strict';

  const STORAGE_KEY = 'addmath_mudah_state_v1';
  const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
  const VALID_GRADES = new Set(['A+', 'A', 'A-', 'B+', 'B', 'C+', 'C', 'D', 'E']);
  const VALID_COMFORT = new Set(['beginner', 'developing', 'confident']);
  const VALID_GAME_MODES = ['easy', 'medium', 'hard'];
  const VALID_GAME_TRAILS = new Set(['cobalt', 'emerald', 'solar', 'nova']);
  const VALID_SUB_TABS = new Set(['concept', 'bank', 'solver', 'practice']);
  const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
  const CHAP_ID_RE = /^f[45]-c(?:10|[1-9])$/;

  const defaultState = {
    lang: 'bm',
    theme: 'light',
    comfortMode: false,
    xp: 0,
    streak: 1,
    combo: 0,
    solvedCount: 0,
    kbatSolved: 0,
    labsExplored: {},
    mastery: {}, // { 'f4-c1': 25, ... } (0..100)
    masterBankDone: {}, // { 'f4-c1:1.1': true, ... } (180 Master SPM Bank)
    conceptsDone: {}, // { 'f4-c1:0': true, ... } (Subtopic self-check tracker)
    postersViewed: {},
    posterChecksDone: {}, // { 'f4-c1': true, ... }
    radar: { P: 0, K: 0, J: 0, ok: 0 }, // Misconception diagnostic tracker
    chapterErrors: {}, // { 'f4-c1': { P: 0, K: 0, J: 0 } }
    quests: { lab: false, solve3: false, kbat1: false },
    highBlitz: 0,
    profile: {
      name: '',
      form: 4,
      targetGrade: 'A',
      examDate: '',
      comfortLevel: 'beginner',
      onboarded: false,
      diagnosticDone: false,
      diagnosticScore: null,
      recommendedChaps: []
    },
    games: {
      unlockedAll: false,
      progress: {},
      muted: false,
      bgmOn: false,
      trail: 'cobalt',
      dailyDone: {},
      dailyStreak: 0,
      bestScores: {}
    },
    studyLog: {
      lastDate: '',
      sessions: 0,
      studyQuizAnswered: 0,
      lastChapterId: 'f4-c1',
      lastSubTab: 'concept',
      guideDismissed: false
    }
  };

  function isPlainObject(val) {
    return Boolean(val && typeof val === 'object' && !Array.isArray(val));
  }

  function nonNegNum(val, fallback) {
    if (typeof val !== 'number' && typeof val !== 'string') return fallback;
    if (typeof val === 'string' && !val.trim()) return fallback;
    const n = Number(val);
    return Number.isFinite(n) && n >= 0 ? n : fallback;
  }

  function nonNegInt(val, fallback) {
    return Math.floor(nonNegNum(val, fallback));
  }

  function cloneBoolMap(rawObj, onlyTrue = false) {
    const out = {};
    if (!isPlainObject(rawObj)) return out;
    Object.keys(rawObj).forEach((k) => {
      if (FORBIDDEN_KEYS.has(k)) return;
      if (onlyTrue) {
        if (rawObj[k]) out[k] = true;
      } else {
        out[k] = Boolean(rawObj[k]);
      }
    });
    return out;
  }

  function sanitizeState(raw) {
    const base = JSON.parse(JSON.stringify(defaultState));
    if (!isPlainObject(raw)) return base;

    const merged = Object.assign({}, base);
    merged.lang = raw.lang === 'en' ? 'en' : 'bm';
    merged.theme = raw.theme === 'dark' ? 'dark' : 'light';
    merged.comfortMode = Boolean(raw.comfortMode);
    merged.xp = nonNegInt(raw.xp, base.xp);
    merged.streak = nonNegInt(raw.streak, base.streak);
    merged.combo = nonNegInt(raw.combo, base.combo);
    merged.solvedCount = nonNegInt(raw.solvedCount, base.solvedCount);
    merged.kbatSolved = nonNegInt(raw.kbatSolved, base.kbatSolved);
    merged.highBlitz = nonNegInt(raw.highBlitz, base.highBlitz);

    merged.labsExplored = cloneBoolMap(raw.labsExplored);
    merged.masterBankDone = cloneBoolMap(raw.masterBankDone);
    merged.conceptsDone = cloneBoolMap(raw.conceptsDone);
    merged.postersViewed = cloneBoolMap(raw.postersViewed);
    merged.posterChecksDone = cloneBoolMap(raw.posterChecksDone, true);

    const cleanMastery = {};
    if (isPlainObject(raw.mastery)) {
      Object.keys(raw.mastery).forEach((k) => {
        if (FORBIDDEN_KEYS.has(k)) return;
        cleanMastery[k] = Math.min(100, nonNegNum(raw.mastery[k], 0));
      });
    }
    merged.mastery = cleanMastery;

    const rawRadar = isPlainObject(raw.radar) ? raw.radar : {};
    merged.radar = {
      P: nonNegInt(rawRadar.P, base.radar.P),
      K: nonNegInt(rawRadar.K, base.radar.K),
      J: nonNegInt(rawRadar.J, base.radar.J),
      ok: nonNegInt(rawRadar.ok, base.radar.ok)
    };

    const cleanChapErrors = {};
    if (isPlainObject(raw.chapterErrors)) {
      Object.keys(raw.chapterErrors).forEach((chapId) => {
        if (FORBIDDEN_KEYS.has(chapId)) return;
        const entry = raw.chapterErrors[chapId];
        if (!isPlainObject(entry)) return;
        cleanChapErrors[chapId] = {
          P: nonNegInt(entry.P, 0),
          K: nonNegInt(entry.K, 0),
          J: nonNegInt(entry.J, 0)
        };
      });
    }
    merged.chapterErrors = cleanChapErrors;

    const rawQuests = isPlainObject(raw.quests) ? raw.quests : {};
    merged.quests = {
      lab: Boolean(rawQuests.lab),
      solve3: Boolean(rawQuests.solve3),
      kbat1: Boolean(rawQuests.kbat1)
    };

    const rawProfile = isPlainObject(raw.profile) ? raw.profile : {};
    const cleanName = typeof rawProfile.name === 'string' ? rawProfile.name.trim().slice(0, 60) : '';
    const cleanForm = Number(rawProfile.form) === 5 ? 5 : 4;
    const rawGrade = typeof rawProfile.targetGrade === 'string' ? rawProfile.targetGrade.trim().toUpperCase() : '';
    const cleanGrade = VALID_GRADES.has(rawGrade) ? rawGrade : base.profile.targetGrade;
    const rawDate = typeof rawProfile.examDate === 'string' ? rawProfile.examDate.trim() : '';
    const cleanDate = DATE_RE.test(rawDate) ? rawDate : '';
    const rawComfort = typeof rawProfile.comfortLevel === 'string' ? rawProfile.comfortLevel.trim().toLowerCase() : '';
    const cleanComfort = VALID_COMFORT.has(rawComfort) ? rawComfort : base.profile.comfortLevel;
    const rawDiagScore = rawProfile.diagnosticScore;
    let cleanDiagScore = null;
    if (rawDiagScore !== null && rawDiagScore !== undefined && rawDiagScore !== '') {
      const n = Number(rawDiagScore);
      if (Number.isFinite(n) && n >= 0 && n <= 100) cleanDiagScore = n;
    }
    const cleanRecommended = [];
    if (Array.isArray(rawProfile.recommendedChaps)) {
      rawProfile.recommendedChaps.forEach((id) => {
        if (typeof id === 'string' && CHAP_ID_RE.test(id) && !cleanRecommended.includes(id) && cleanRecommended.length < 18) {
          cleanRecommended.push(id);
        }
      });
    }
    merged.profile = {
      name: cleanName,
      form: cleanForm,
      targetGrade: cleanGrade,
      examDate: cleanDate,
      comfortLevel: cleanComfort,
      onboarded: Boolean(rawProfile.onboarded),
      diagnosticDone: Boolean(rawProfile.diagnosticDone),
      diagnosticScore: cleanDiagScore,
      recommendedChaps: cleanRecommended
    };

    const rawGames = isPlainObject(raw.games) ? raw.games : {};
    const cleanProgress = {};
    if (isPlainObject(rawGames.progress)) {
      Object.keys(rawGames.progress).forEach((gameId) => {
        if (FORBIDDEN_KEYS.has(gameId)) return;
        const rawLevels = rawGames.progress[gameId];
        if (!isPlainObject(rawLevels)) return;
        const cleanLevels = {};
        Object.keys(rawLevels).forEach((lvlKey) => {
          if (FORBIDDEN_KEYS.has(lvlKey)) return;
          const lvlNum = Number(lvlKey);
          if (!Number.isInteger(lvlNum) || lvlNum < 1 || lvlNum > 11) return;
          const rawModes = rawLevels[lvlKey];
          if (!isPlainObject(rawModes)) return;
          const cleanModes = {};
          VALID_GAME_MODES.forEach((m) => {
            if (rawModes[m] !== undefined) {
              cleanModes[m] = Math.min(3, nonNegInt(rawModes[m], 0));
            }
          });
          if (Object.keys(cleanModes).length) cleanLevels[String(lvlNum)] = cleanModes;
        });
        if (Object.keys(cleanLevels).length) cleanProgress[gameId] = cleanLevels;
      });
    }
    const cleanDailyDone = {};
    if (isPlainObject(rawGames.dailyDone)) {
      Object.keys(rawGames.dailyDone).forEach((dk) => {
        if (FORBIDDEN_KEYS.has(dk) || !DATE_RE.test(dk)) return;
        const entry = rawGames.dailyDone[dk];
        if (!isPlainObject(entry)) return;
        cleanDailyDone[dk] = {
          score: nonNegInt(entry.score, 0),
          stars: Math.min(3, nonNegInt(entry.stars, 0))
        };
      });
    }
    const cleanBestScores = {};
    if (isPlainObject(rawGames.bestScores)) {
      Object.keys(rawGames.bestScores).forEach((bk) => {
        if (FORBIDDEN_KEYS.has(bk) || bk.length > 64) return;
        cleanBestScores[bk] = nonNegInt(rawGames.bestScores[bk], 0);
      });
    }
    const rawTrail = typeof rawGames.trail === 'string' ? rawGames.trail.trim().toLowerCase() : '';
    merged.games = {
      unlockedAll: Boolean(rawGames.unlockedAll),
      progress: cleanProgress,
      muted: Boolean(rawGames.muted),
      bgmOn: Boolean(rawGames.bgmOn),
      trail: VALID_GAME_TRAILS.has(rawTrail) ? rawTrail : 'cobalt',
      dailyDone: cleanDailyDone,
      dailyStreak: nonNegInt(rawGames.dailyStreak, 0),
      bestScores: cleanBestScores
    };

    const rawLog = isPlainObject(raw.studyLog) ? raw.studyLog : {};
    const rawLastDate = typeof rawLog.lastDate === 'string' ? rawLog.lastDate.trim() : '';
    const rawLastChap = typeof rawLog.lastChapterId === 'string' ? rawLog.lastChapterId.trim() : '';
    const rawLastSubTab = typeof rawLog.lastSubTab === 'string' ? rawLog.lastSubTab.trim().toLowerCase() : '';
    merged.studyLog = {
      lastDate: DATE_RE.test(rawLastDate) ? rawLastDate : '',
      sessions: nonNegInt(rawLog.sessions, 0),
      studyQuizAnswered: nonNegInt(rawLog.studyQuizAnswered, 0),
      lastChapterId: CHAP_ID_RE.test(rawLastChap) ? rawLastChap : 'f4-c1',
      lastSubTab: VALID_SUB_TABS.has(rawLastSubTab) ? rawLastSubTab : 'concept',
      guideDismissed: Boolean(rawLog.guideDismissed)
    };

    return merged;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return sanitizeState(null);
      return sanitizeState(JSON.parse(raw));
    } catch (_) {
      return sanitizeState(null);
    }
  }

  function formatLocalDate(d) {
    const dt = d instanceof Date ? d : new Date();
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const day = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function dayDiffUtc(fromStr, toStr) {
    if (!DATE_RE.test(fromStr) || !DATE_RE.test(toStr)) return NaN;
    const [fy, fm, fd] = fromStr.split('-').map(Number);
    const [ty, tm, td] = toStr.split('-').map(Number);
    return Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / 86400000);
  }

  function touchDailySession(st) {
    if (!isPlainObject(st)) return false;
    if (!isPlainObject(st.studyLog)) {
      st.studyLog = Object.assign({}, defaultState.studyLog);
    }
    const today = formatLocalDate(new Date());
    const last = typeof st.studyLog.lastDate === 'string' && DATE_RE.test(st.studyLog.lastDate.trim())
      ? st.studyLog.lastDate.trim()
      : '';
    if (last === today) return false;

    if (!last) {
      st.streak = Math.max(1, nonNegInt(st.streak, 1));
    } else if (dayDiffUtc(last, today) === 1) {
      st.streak = Math.max(1, nonNegInt(st.streak, 1)) + 1;
    } else {
      st.streak = 1;
    }
    st.studyLog.sessions = nonNegInt(st.studyLog.sessions, 0) + 1;
    st.studyLog.lastDate = today;
    return true;
  }

  function saveState(st) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(st));
    } catch (_) {}
  }

  function exportBackupJson(st) {
    const payload = {
      app: 'AddMath Mudah',
      version: '5.0',
      exportedAt: new Date().toISOString(),
      state: sanitizeState(st)
    };
    return JSON.stringify(payload, null, 2);
  }

  const KNOWN_STATE_KEYS = [
    'lang', 'theme', 'xp', 'streak', 'solvedCount', 'mastery',
    'masterBankDone', 'conceptsDone', 'radar', 'chapterErrors',
    'posterChecksDone', 'profile', 'games', 'studyLog'
  ];

  function importBackupJson(jsonStr) {
    if (typeof jsonStr !== 'string' || !jsonStr.trim()) {
      return { ok: false, state: null, error: 'Fail JSON kosong atau tidak sah.' };
    }
    let parsed;
    try {
      parsed = JSON.parse(jsonStr);
    } catch (err) {
      return { ok: false, state: null, error: 'Format JSON rosak: ' + (err && err.message ? err.message : 'parse error') };
    }
    if (!isPlainObject(parsed)) {
      return { ok: false, state: null, error: 'Struktur data sandaran mesti berbentuk objek JSON.' };
    }
    const candidate = isPlainObject(parsed.state) ? parsed.state : parsed;
    const hasKnownKey = KNOWN_STATE_KEYS.some((k) => Object.prototype.hasOwnProperty.call(candidate, k));
    if (!hasKnownKey) {
      return { ok: false, state: null, error: 'Fail ini tidak mengandungi data kemajuan AddMath Mudah yang sah.' };
    }
    const clean = sanitizeState(candidate);
    return { ok: true, state: clean, error: null };
  }

  function getRankInfo(xp, lang) {
    const safeXp = nonNegNum(xp, 0);
    const ranks = [
      { min: 0, bm: 'Perintis AddMath', en: 'AddMath Novice' },
      { min: 120, bm: 'Penjelajah Algebra', en: 'Algebra Explorer' },
      { min: 300, bm: 'Wira Fungsi & Graf', en: 'Function & Graph Hero' },
      { min: 600, bm: 'Pendekar KBAT', en: 'HOTS Tactician' },
      { min: 1000, bm: 'Legenda A+ SPM', en: 'SPM A+ Legend' }
    ];
    let current = ranks[0];
    let nextMin = 120;
    for (let i = 0; i < ranks.length; i++) {
      if (safeXp >= ranks[i].min) {
        current = ranks[i];
        nextMin = ranks[i + 1] ? ranks[i + 1].min : ranks[i].min + 500;
      }
    }
    const level = Math.floor(safeXp / 100) + 1;
    const pct = Math.min(100, Math.round(((safeXp % 100) / 100) * 100));
    return {
      level,
      title: lang === 'bm' ? current.bm : current.en,
      pct,
      nextMin
    };
  }

  // Lightweight HTML5 Canvas Confetti Burst (respects prefers-reduced-motion)
  function fireConfetti() {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      try {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      } catch (_) {}
    }
    if (typeof requestAnimationFrame !== 'function') return;
    if (typeof document === 'undefined' || !document.getElementById) return;
    const canvas = document.getElementById('confetti-canvas');
    if (!canvas || typeof canvas.getContext !== 'function') return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.width = window.innerWidth || 800;
    canvas.height = window.innerHeight || 600;
    const colors = ['#1d4ed8', '#0f766e', '#059669', '#b45309', '#dc2626'];
    const pieces = Array.from({ length: 55 }, () => ({
      x: canvas.width * 0.5 + (Math.random() - 0.5) * 160,
      y: canvas.height * 0.42,
      vx: (Math.random() - 0.5) * 11,
      vy: -Math.random() * 10 - 4,
      size: Math.random() * 6 + 4,
      color: colors[Math.floor(Math.random() * colors.length)],
      rot: Math.random() * Math.PI
    }));
    let frame = 0;
    function step() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      pieces.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.36;
        p.rot += 0.1;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
        ctx.restore();
      });
      frame++;
      if (frame < 65) requestAnimationFrame(step);
      else ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    requestAnimationFrame(step);
  }

  App.gamify = {
    STORAGE_KEY,
    defaultState,
    sanitizeState,
    loadState,
    saveState,
    exportBackupJson,
    importBackupJson,
    getRankInfo,
    touchDailySession,
    fireConfetti
  };
})(window.AddMathApp);
