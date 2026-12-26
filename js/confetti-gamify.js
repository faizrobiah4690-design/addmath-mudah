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
  const WEEK_RE = /^\d{4}-W\d{2}$/;
  const CHAP_ID_RE = /^f[45]-c(?:10|[1-9])$/;
  const ALG_ID_RE = /^alg-[1-6]$/;
  const VALID_SPM_GRADES = new Set(['G', 'E', 'D', 'C', 'C+', 'B', 'B+', 'A-', 'A', 'A+']);
  const VALID_ERR_CODES = new Set(['P', 'K', 'J']);

  const B64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

  function utf8ToBytes(str) {
    const out = [];
    const s = String(str);
    for (let i = 0; i < s.length; i++) {
      let c = s.charCodeAt(i);
      if (c < 0x80) {
        out.push(c);
      } else if (c < 0x800) {
        out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
      } else if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length) {
        const c2 = s.charCodeAt(++i);
        const cp = 0x10000 + (((c & 0x3ff) << 10) | (c2 & 0x3ff));
        out.push(
          0xf0 | (cp >> 18),
          0x80 | ((cp >> 12) & 0x3f),
          0x80 | ((cp >> 6) & 0x3f),
          0x80 | (cp & 0x3f)
        );
      } else {
        out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
      }
    }
    return out;
  }

  function bytesToUtf8(bytes) {
    let out = '';
    let i = 0;
    while (i < bytes.length) {
      const b1 = bytes[i++];
      if (b1 < 0x80) {
        out += String.fromCharCode(b1);
      } else if ((b1 & 0xe0) === 0xc0 && i < bytes.length) {
        const b2 = bytes[i++];
        out += String.fromCharCode(((b1 & 0x1f) << 6) | (b2 & 0x3f));
      } else if ((b1 & 0xf0) === 0xe0 && i + 1 < bytes.length) {
        const b2 = bytes[i++];
        const b3 = bytes[i++];
        out += String.fromCharCode(((b1 & 0x0f) << 12) | ((b2 & 0x3f) << 6) | (b3 & 0x3f));
      } else if ((b1 & 0xf8) === 0xf0 && i + 2 < bytes.length) {
        const b2 = bytes[i++];
        const b3 = bytes[i++];
        const b4 = bytes[i++];
        let cp = ((b1 & 0x07) << 18) | ((b2 & 0x3f) << 12) | ((b3 & 0x3f) << 6) | (b4 & 0x3f);
        cp -= 0x10000;
        out += String.fromCharCode(0xd800 + (cp >> 10), 0xdc00 + (cp & 0x3ff));
      }
    }
    return out;
  }

  function encodeBase64Url(str) {
    const bytes = utf8ToBytes(str);
    let out = '';
    for (let i = 0; i < bytes.length; i += 3) {
      const b0 = bytes[i];
      const b1 = i + 1 < bytes.length ? bytes[i + 1] : 0;
      const b2 = i + 2 < bytes.length ? bytes[i + 2] : 0;
      out += B64_CHARS[b0 >> 2];
      out += B64_CHARS[((b0 & 3) << 4) | (b1 >> 4)];
      if (i + 1 < bytes.length) out += B64_CHARS[((b1 & 15) << 2) | (b2 >> 6)];
      if (i + 2 < bytes.length) out += B64_CHARS[b2 & 63];
    }
    return out;
  }

  function decodeBase64Url(b64) {
    const clean = String(b64 || '').replace(/\s+/g, '');
    if (!clean || /[^A-Za-z0-9\-_]/.test(clean) || (clean.length % 4) === 1) {
      throw new Error('Invalid base64url characters');
    }
    const bytes = [];
    for (let i = 0; i < clean.length; i += 4) {
      const c0 = B64_CHARS.indexOf(clean[i]);
      const c1 = B64_CHARS.indexOf(clean[i + 1]);
      const c2 = i + 2 < clean.length ? B64_CHARS.indexOf(clean[i + 2]) : -1;
      const c3 = i + 3 < clean.length ? B64_CHARS.indexOf(clean[i + 3]) : -1;
      if (c0 < 0 || c1 < 0) throw new Error('Corrupt base64url block');
      bytes.push((c0 << 2) | (c1 >> 4));
      if (c2 >= 0) bytes.push(((c1 & 15) << 4) | (c2 >> 2));
      if (c3 >= 0) bytes.push(((c2 & 3) << 6) | c3);
    }
    return bytesToUtf8(bytes);
  }

  function getIsoWeekKey(d) {
    const dt = d instanceof Date ? new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())) : new Date();
    const dayNum = dt.getUTCDay() || 7;
    dt.setUTCDate(dt.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(dt.getUTCFullYear(), 0, 1));
    const weekNo = Math.ceil((((dt - yearStart) / 86400000) + 1) / 7);
    return `${dt.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
  }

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
    },
    tuition: {
      algebraDone: {},
      algebraFastTracked: false,
      algebraDiagScore: null,
      classesDone: {},
      mistakeQueue: [],
      comebackCount: 0,
      examHistory: [],
      streakFreeze: {
        available: 1,
        weekKey: '',
        lastSavedDate: ''
      }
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

    const rawTuition = isPlainObject(raw.tuition) ? raw.tuition : {};
    const cleanAlgDone = {};
    if (isPlainObject(rawTuition.algebraDone)) {
      Object.keys(rawTuition.algebraDone).forEach((k) => {
        if (FORBIDDEN_KEYS.has(k) || !ALG_ID_RE.test(k)) return;
        const entry = rawTuition.algebraDone[k];
        if (!isPlainObject(entry)) return;
        const dStr = typeof entry.date === 'string' && DATE_RE.test(entry.date.trim()) ? entry.date.trim() : '';
        cleanAlgDone[k] = {
          bestScore: Math.min(5, nonNegInt(entry.bestScore, 0)),
          passed: Boolean(entry.passed),
          date: dStr
        };
      });
    }

    let cleanAlgDiag = null;
    if (rawTuition.algebraDiagScore !== null && rawTuition.algebraDiagScore !== undefined && rawTuition.algebraDiagScore !== '') {
      const n = Number(rawTuition.algebraDiagScore);
      if (Number.isFinite(n) && n >= 0 && n <= 6) cleanAlgDiag = Math.floor(n);
    }

    const cleanClassesDone = {};
    if (isPlainObject(rawTuition.classesDone)) {
      Object.keys(rawTuition.classesDone).forEach((k) => {
        if (FORBIDDEN_KEYS.has(k) || !CHAP_ID_RE.test(k)) return;
        const entry = rawTuition.classesDone[k];
        if (!isPlainObject(entry)) return;
        const dStr = typeof entry.date === 'string' && DATE_RE.test(entry.date.trim()) ? entry.date.trim() : '';
        cleanClassesDone[k] = {
          passed: Boolean(entry.passed),
          bestExit: Math.min(3, nonNegInt(entry.bestExit, 0)),
          k1Done: Boolean(entry.k1Done),
          gameDone: Boolean(entry.gameDone),
          date: dStr
        };
      });
    }

    const cleanMistakeQueue = [];
    if (Array.isArray(rawTuition.mistakeQueue)) {
      rawTuition.mistakeQueue.slice(0, 40).forEach((item) => {
        if (!isPlainObject(item)) return;
        const id = typeof item.id === 'string' ? item.id.trim().slice(0, 80) : '';
        const chapId = typeof item.chapId === 'string' && (CHAP_ID_RE.test(item.chapId) || ALG_ID_RE.test(item.chapId)) ? item.chapId : 'f4-c1';
        if (!id) return;
        const code = typeof item.code === 'string' && VALID_ERR_CODES.has(item.code) ? item.code : 'K';
        const dueDate = typeof item.dueDate === 'string' && DATE_RE.test(item.dueDate.trim()) ? item.dueDate.trim() : '';
        cleanMistakeQueue.push({
          id,
          chapId,
          code,
          prompt: typeof item.prompt === 'string' ? item.prompt.slice(0, 320) : '',
          answer: typeof item.answer === 'string' ? item.answer.slice(0, 120) : String(item.answer == null ? '' : item.answer).slice(0, 120),
          hint: typeof item.hint === 'string' ? item.hint.slice(0, 260) : '',
          explain: typeof item.explain === 'string' ? item.explain.slice(0, 360) : '',
          dueDate,
          intervalDays: Math.min(30, Math.max(1, nonNegInt(item.intervalDays, 1))),
          streak: Math.min(10, nonNegInt(item.streak, 0))
        });
      });
    }

    const cleanExamHistory = [];
    if (Array.isArray(rawTuition.examHistory)) {
      rawTuition.examHistory.slice(0, 30).forEach((item) => {
        if (!isPlainObject(item)) return;
        const gradeRaw = typeof item.grade === 'string' ? item.grade.trim().toUpperCase() : '';
        const dStr = typeof item.date === 'string' && DATE_RE.test(item.date.trim()) ? item.date.trim() : '';
        cleanExamHistory.push({
          id: typeof item.id === 'string' ? item.id.slice(0, 60) : 'exam',
          paper: item.paper === 'p2' ? 'p2' : 'p1',
          titleBm: typeof item.titleBm === 'string' ? item.titleBm.slice(0, 100) : '',
          titleEn: typeof item.titleEn === 'string' ? item.titleEn.slice(0, 100) : '',
          score: Math.min(100, nonNegNum(item.score, 0)),
          maxMarks: Math.min(100, Math.max(1, nonNegNum(item.maxMarks, 20))),
          pct: Math.min(100, nonNegNum(item.pct, 0)),
          grade: VALID_SPM_GRADES.has(gradeRaw) ? gradeRaw : 'G',
          date: dStr
        });
      });
    }

    const rawFreeze = isPlainObject(rawTuition.streakFreeze) ? rawTuition.streakFreeze : {};
    const freezeWeek = typeof rawFreeze.weekKey === 'string' && WEEK_RE.test(rawFreeze.weekKey.trim()) ? rawFreeze.weekKey.trim() : '';
    const freezeLast = typeof rawFreeze.lastSavedDate === 'string' && DATE_RE.test(rawFreeze.lastSavedDate.trim()) ? rawFreeze.lastSavedDate.trim() : '';
    const freezeAvail = rawFreeze.available === 0 ? 0 : 1;

    merged.tuition = {
      algebraDone: cleanAlgDone,
      algebraFastTracked: Boolean(rawTuition.algebraFastTracked),
      algebraDiagScore: cleanAlgDiag,
      classesDone: cleanClassesDone,
      mistakeQueue: cleanMistakeQueue,
      comebackCount: nonNegInt(rawTuition.comebackCount, 0),
      examHistory: cleanExamHistory,
      streakFreeze: {
        available: freezeAvail,
        weekKey: freezeWeek,
        lastSavedDate: freezeLast
      }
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

  function touchDailySession(st, dateOverride) {
    if (!isPlainObject(st)) return false;
    if (!isPlainObject(st.studyLog)) {
      st.studyLog = Object.assign({}, defaultState.studyLog);
    }
    if (!isPlainObject(st.tuition)) {
      st.tuition = JSON.parse(JSON.stringify(defaultState.tuition));
    }
    if (!isPlainObject(st.tuition.streakFreeze)) {
      st.tuition.streakFreeze = { available: 1, weekKey: '', lastSavedDate: '' };
    }
    const freezeArmed = Boolean(st.tuition.streakFreeze.weekKey);
    const now = dateOverride instanceof Date ? dateOverride : new Date();
    const today = formatLocalDate(now);
    const curWeek = getIsoWeekKey(now);
    let freezeChanged = false;
    if (st.tuition.streakFreeze.weekKey !== curWeek) {
      st.tuition.streakFreeze.available = 1;
      st.tuition.streakFreeze.weekKey = curWeek;
      freezeChanged = true;
    }

    const last = typeof st.studyLog.lastDate === 'string' && DATE_RE.test(st.studyLog.lastDate.trim())
      ? st.studyLog.lastDate.trim()
      : '';
    if (last === today) return freezeChanged;

    if (!last) {
      st.streak = Math.max(1, nonNegInt(st.streak, 1));
    } else {
      const diff = dayDiffUtc(last, today);
      if (diff === 1) {
        st.streak = Math.max(1, nonNegInt(st.streak, 1)) + 1;
      } else if (diff === 2 && freezeArmed && st.tuition.streakFreeze.available > 0) {
        st.tuition.streakFreeze.available = Math.max(0, st.tuition.streakFreeze.available - 1);
        st.tuition.streakFreeze.lastSavedDate = today;
        st.streak = Math.max(1, nonNegInt(st.streak, 1)) + 1;
      } else {
        st.streak = 1;
      }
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
      version: '6.0',
      exportedAt: new Date().toISOString(),
      state: sanitizeState(st)
    };
    return JSON.stringify(payload, null, 2);
  }

  function exportProgressCode(st) {
    const clean = sanitizeState(st);
    const mbKeys = Object.keys(clean.masterBankDone || {}).filter((k) => clean.masterBankDone[k]).slice(0, 180);
    const payload = {
      v: 6,
      p: {
        n: clean.profile.name,
        f: clean.profile.form,
        g: clean.profile.targetGrade,
        d: clean.profile.examDate
      },
      x: clean.xp,
      s: clean.streak,
      m: clean.mastery,
      mb: mbKeys,
      ad: clean.tuition.algebraDone,
      af: clean.tuition.algebraFastTracked ? 1 : 0,
      cd: clean.tuition.classesDone,
      eh: clean.tuition.examHistory.slice(0, 15)
    };
    return 'AM6-' + encodeBase64Url(JSON.stringify(payload));
  }

  function importProgressCode(codeStr, currentState) {
    const lang = (currentState && currentState.lang === 'en') ? 'en' : 'bm';
    if (typeof codeStr !== 'string') {
      return { ok: false, state: null, error: lang === 'bm' ? 'Kod kemajuan tidak sah.' : 'Invalid progress code.' };
    }
    const trimmed = codeStr.trim();
    if (!trimmed.startsWith('AM6-')) {
      return {
        ok: false,
        state: null,
        error: lang === 'bm' ? 'Kod mesti bermula dengan "AM6-".' : 'Progress code must start with "AM6-".'
      };
    }
    let decoded;
    try {
      const jsonStr = decodeBase64Url(trimmed.slice(4));
      decoded = JSON.parse(jsonStr);
    } catch (_) {
      return {
        ok: false,
        state: null,
        error: lang === 'bm' ? 'Kod kemajuan rosak atau tidak lengkap.' : 'Progress code is corrupted or incomplete.'
      };
    }
    if (!isPlainObject(decoded) || decoded.v !== 6) {
      return {
        ok: false,
        state: null,
        error: lang === 'bm' ? 'Versi kod kemajuan tidak disokong.' : 'Unsupported progress code version.'
      };
    }
    const base = sanitizeState(currentState || null);
    if (isPlainObject(decoded.p)) {
      if (typeof decoded.p.n === 'string') base.profile.name = decoded.p.n.trim().slice(0, 60);
      if (Number(decoded.p.f) === 5 || Number(decoded.p.f) === 4) base.profile.form = Number(decoded.p.f);
      if (typeof decoded.p.g === 'string' && VALID_GRADES.has(decoded.p.g.toUpperCase())) base.profile.targetGrade = decoded.p.g.toUpperCase();
      if (typeof decoded.p.d === 'string' && DATE_RE.test(decoded.p.d)) base.profile.examDate = decoded.p.d;
    }
    base.xp = Math.max(base.xp, nonNegInt(decoded.x, 0));
    base.streak = Math.max(base.streak, nonNegInt(decoded.s, 1));
    if (isPlainObject(decoded.m)) {
      Object.keys(decoded.m).forEach((k) => {
        if (FORBIDDEN_KEYS.has(k) || !CHAP_ID_RE.test(k)) return;
        base.mastery[k] = Math.max(base.mastery[k] || 0, Math.min(100, nonNegNum(decoded.m[k], 0)));
      });
    }
    if (Array.isArray(decoded.mb)) {
      decoded.mb.slice(0, 180).forEach((k) => {
        if (typeof k === 'string' && !FORBIDDEN_KEYS.has(k) && /^f[45]-c(?:10|[1-9]):\d+\.\d+$/.test(k)) {
          base.masterBankDone[k] = true;
        }
      });
    }
    if (isPlainObject(decoded.ad)) {
      Object.keys(decoded.ad).forEach((k) => {
        if (FORBIDDEN_KEYS.has(k) || !ALG_ID_RE.test(k)) return;
        if (isPlainObject(decoded.ad[k])) base.tuition.algebraDone[k] = decoded.ad[k];
      });
    }
    if (decoded.af) base.tuition.algebraFastTracked = true;
    if (isPlainObject(decoded.cd)) {
      Object.keys(decoded.cd).forEach((k) => {
        if (FORBIDDEN_KEYS.has(k) || !CHAP_ID_RE.test(k)) return;
        if (isPlainObject(decoded.cd[k])) base.tuition.classesDone[k] = decoded.cd[k];
      });
    }
    if (Array.isArray(decoded.eh)) {
      base.tuition.examHistory = decoded.eh.slice(0, 30);
    }
    return { ok: true, state: sanitizeState(base), error: null };
  }

  const KNOWN_STATE_KEYS = [
    'lang', 'theme', 'xp', 'streak', 'solvedCount', 'mastery',
    'masterBankDone', 'conceptsDone', 'radar', 'chapterErrors',
    'posterChecksDone', 'profile', 'games', 'studyLog', 'tuition'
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
    exportProgressCode,
    importProgressCode,
    getRankInfo,
    getIsoWeekKey,
    formatLocalDate,
    touchDailySession,
    fireConfetti
  };
})(window.AddMathApp);
