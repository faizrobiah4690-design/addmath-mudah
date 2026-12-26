/**
 * AddMath Mudah v4.0 — Pengawal Antara Muka Utama (Dwi-Bahasa BM / EN, 7 Games, Diagnostik & DSKP)
 */
window.AddMathApp = window.AddMathApp || {};

(function (App) {
  'use strict';
  const U = App.utils;
  const G = App.gamify;

  let state = G.loadState();
  App.lang = state.lang || 'bm';

  let currentView = 'home'; // 'home' | 'learn' | 'games' | 'blitz' | 'tutor' | 'profile'
  let activeChapterId = 'f4-c1';
  let activeSubTab = 'concept'; // 'concept' | 'bank' | 'solver' | 'practice'
  let activeTier = 1; // 1, 2, 3 (always reset to 1 on chapter open/switch)
  let currentQuestion = null;
  let draftAnswer = '';
  let lastWrongAttempt = '';
  let coachOutput = null;
  let guidedActive = false;
  let guidedIndex = 0;
  let showFullSolution = false;
  let customEqResult = '';
  let tutorMessages = [];
  let blitzTimer = null;
  let blitzAdvanceTimeout = null;
  let blitzDeck = [];
  let blitzState = {
    mode: 'blitz', // 'blitz' | 'study'
    active: false,
    finished: false,
    timeLeft: 60,
    score: 0,
    correctCount: 0,
    answeredCount: 0,
    streak: 0,
    idx: 0,
    lockedChoice: null,
    missedItems: []
  };
  let homeFormFilter = 'all'; // 'all' | '4' | '5'
  let homeChapSearch = '';
  let solverRunCount = 0;
  let mbankSearch = '';
  let mbankOpenMistake = {};
  let mbankOpenScheme = {};
  let mbankExpandAll = false;
  let vaultSearch = '';
  let showHomePosterStrip = false;
  let activePosterModalChapId = null;
  let posterQuizFeedback = null; // { chapId, chosen, correct, msg }
  let clinicCollapsed = false;
  let workedRevealState = {}; // { 'f4-c1:0': revealedStepCount | null }

  // Onboarding & Diagnostic UI state
  let diagActive = false;
  let diagIndex = 0;
  let diagAnswers = {};
  let diagResult = null;
  let showProfileEditorOnHome = false;
  let backupStatusMsg = null; // { ok, text }
  let reportCopyMsg = '';
  let activeTuitionMode = null; // null | 'class' | 'algebra' | 'repair' | 'exam'
  let campaignUiState = { phase: null };
  let progCodeStatus = null; // { ok, text }
  let progCodeValue = '';

  function L(bm, en) {
    return App.lang === 'bm' ? bm : en;
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\x22/g, '&quot;')
      .replace(/\x27/g, '&#39;');
  }

  function ensureExtendedState() {
    if (!state.profile || typeof state.profile !== 'object') {
      state.profile = {
        name: '', form: 4, targetGrade: 'A', examDate: '', comfortLevel: 'beginner',
        onboarded: false, diagnosticDone: false, diagnosticScore: null, recommendedChaps: []
      };
    }
    if (!Array.isArray(state.profile.recommendedChaps)) state.profile.recommendedChaps = [];
    if (!state.radar || typeof state.radar !== 'object') state.radar = { P: 0, K: 0, J: 0, ok: 0 };
    if (!state.chapterErrors || typeof state.chapterErrors !== 'object') state.chapterErrors = {};
    if (!state.posterChecksDone || typeof state.posterChecksDone !== 'object') state.posterChecksDone = {};
    if (!state.postersViewed || typeof state.postersViewed !== 'object') state.postersViewed = {};
    if (!state.games || typeof state.games !== 'object') state.games = { unlockedAll: false, progress: {} };
    if (!state.studyLog || typeof state.studyLog !== 'object') {
      state.studyLog = { lastDate: '', sessions: 0, studyQuizAnswered: 0, lastChapterId: 'f4-c1', lastSubTab: 'concept', guideDismissed: false };
    }
    if (typeof state.studyLog.lastChapterId !== 'string' || !state.studyLog.lastChapterId) state.studyLog.lastChapterId = 'f4-c1';
    if (typeof state.studyLog.lastSubTab !== 'string' || !state.studyLog.lastSubTab) state.studyLog.lastSubTab = 'concept';
    if (typeof state.studyLog.guideDismissed !== 'boolean') state.studyLog.guideDismissed = false;
    if (!state.mastery || typeof state.mastery !== 'object') state.mastery = {};
    if (!state.quests || typeof state.quests !== 'object') state.quests = { lab: false, solve3: false, kbat1: false };
  }

  ensureExtendedState();
  if (typeof G.touchDailySession === 'function' && G.touchDailySession(state)) {
    G.saveState(state);
  }
  if (Array.isArray(App.chapters) && App.chapters.some((c) => c.id === state.studyLog.lastChapterId)) {
    activeChapterId = state.studyLog.lastChapterId;
  }
  if (['concept', 'bank', 'solver', 'practice'].includes(state.studyLog.lastSubTab)) {
    activeSubTab = state.studyLog.lastSubTab;
  }

  let guideUiState = {
    expanded: !state.profile.onboarded && !state.studyLog.guideDismissed,
    tab: 'student',
    openFaq: null
  };

  function persistLastLocation(chapId, subTab) {
    ensureExtendedState();
    let changed = false;
    if (chapId && Array.isArray(App.chapters) && App.chapters.some((c) => c.id === chapId) && state.studyLog.lastChapterId !== chapId) {
      state.studyLog.lastChapterId = chapId;
      changed = true;
    }
    if (subTab && ['concept', 'bank', 'solver', 'practice'].includes(subTab) && state.studyLog.lastSubTab !== subTab) {
      state.studyLog.lastSubTab = subTab;
      changed = true;
    }
    if (changed) G.saveState(state);
  }

  function renderGuideHtml() {
    if (App.guide && typeof App.guide.renderGuideSectionHtml === 'function') {
      return App.guide.renderGuideSectionHtml(state, getActiveChapter(), App.lang, guideUiState);
    }
    return '';
  }

  function refreshGuideSection() {
    const el = document.getElementById('guide-to-start-section');
    const html = renderGuideHtml();
    if (el && html) {
      el.outerHTML = html;
    } else {
      renderMain();
    }
  }

  function safeScrollTop() {
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function recordRadarError(code, chapId) {
    ensureExtendedState();
    const norm = (code === 'P' || code === 'K' || code === 'J') ? code : 'K';
    state.radar[norm] = (state.radar[norm] || 0) + 1;
    if (chapId) {
      if (!state.chapterErrors[chapId]) state.chapterErrors[chapId] = { P: 0, K: 0, J: 0 };
      state.chapterErrors[chapId][norm] = (state.chapterErrors[chapId][norm] || 0) + 1;
    }
    G.saveState(state);
  }

  function getClinic(chapId) {
    return (App.teacherClinic && App.teacherClinic[chapId]) || null;
  }

  function getPosterChapters() {
    return App.chapters.filter((c) => {
      const cl = getClinic(c.id);
      return cl && cl.poster;
    });
  }

  function getGamesStatsSafe() {
    if (App.games && typeof App.games.getOverallStats === 'function') {
      return App.games.getOverallStats(state);
    }
    return { totalGames: 7, totalLevels: 77, totalModeLevels: 231, clearedModeLevels: 0, totalStars: 693, earnedStars: 0, perGame: [] };
  }

  function awardXP(pts, chapId) {
    ensureExtendedState();
    const gain = Math.max(0, Number(pts) || 0);
    state.xp = (state.xp || 0) + gain;
    if (chapId) {
      const curM = state.mastery[chapId] || 0;
      state.mastery[chapId] = Math.min(100, curM + 3);
    }
    G.saveState(state);
    renderHeader();
  }

  function getGameHelpers() {
    return {
      lang: App.lang,
      isDark: state.theme === 'dark',
      awardXP,
      saveState: (s) => G.saveState(s),
      recordError: (chapId, code) => recordRadarError(code, chapId),
      renderHeader,
      openChapter: (chapId) => {
        if (App.games && typeof App.games.unmount === 'function') App.games.unmount();
        activeTuitionMode = null;
        activeChapterId = chapId;
        activeTier = 1;
        activeSubTab = 'concept';
        persistLastLocation(activeChapterId, activeSubTab);
        currentQuestion = null;
        currentView = 'learn';
        renderMain();
        safeScrollTop();
      },
      returnToTuitionClass: (chapId) => {
        if (App.games && typeof App.games.unmount === 'function') App.games.unmount();
        if (App.tuitionClass) App.tuitionClass.openClass(chapId, App.lang, 4);
        activeTuitionMode = 'class';
        currentView = 'home';
        renderMain();
        safeScrollTop();
      }
    };
  }

  function getTuitionHelpers() {
    return {
      awardXP,
      saveState: () => G.saveState(state),
      render: () => renderMain(),
      launchGameMission: (gameId, levelNum, mode, chapId) => {
        activeTuitionMode = null;
        currentView = 'games';
        renderMain();
        if (App.games && typeof App.games.launchMission === 'function') {
          App.games.launchMission(gameId, levelNum, mode, state, getGameHelpers(), { chapId });
        }
        safeScrollTop();
      }
    };
  }

  function getRecommendedChapters() {
    ensureExtendedState();
    const recs = [];
    (state.profile.recommendedChaps || []).forEach((id) => {
      const found = App.chapters.find((c) => c.id === id);
      if (found && !recs.some((r) => r.id === id) && recs.length < 3) recs.push(found);
    });
    if (recs.length < 3) {
      const sorted = App.chapters
        .slice()
        .filter((c) => !recs.some((r) => r.id === c.id))
        .sort((a, b) => {
          const aFormMatch = Number(a.form) === Number(state.profile.form) ? 0 : 1;
          const bFormMatch = Number(b.form) === Number(state.profile.form) ? 0 : 1;
          const aM = state.mastery[a.id] || 0;
          const bM = state.mastery[b.id] || 0;
          if (aM !== bM) return aM - bM;
          return aFormMatch - bFormMatch;
        });
      for (let i = 0; i < sorted.length && recs.length < 3; i++) {
        recs.push(sorted[i]);
      }
    }
    return recs;
  }

  function openPosterModal(chapId) {
    const cl = getClinic(chapId);
    const ch = App.chapters.find((c) => c.id === chapId);
    if (!cl || !cl.poster || !ch) return;
    activePosterModalChapId = chapId;
    ensureExtendedState();

    // Track view without passive XP (XP is earned via active quick-check below!)
    if (!state.postersViewed[chapId]) {
      state.postersViewed[chapId] = true;
      G.saveState(state);
    }

    if (posterQuizFeedback && posterQuizFeedback.chapId !== chapId) {
      posterQuizFeedback = null;
    }

    const posterChaps = getPosterChapters();
    const idx = posterChaps.findIndex((c) => c.id === chapId);
    const prevP = posterChaps[(idx - 1 + posterChaps.length) % posterChaps.length];
    const nextP = posterChaps[(idx + 1) % posterChaps.length];

    const qc = App.onboarding && typeof App.onboarding.getPosterQuickCheck === 'function'
      ? App.onboarding.getPosterQuickCheck(chapId)
      : null;
    const checkDone = Boolean(state.posterChecksDone[chapId]);

    let modal = document.getElementById('poster-lightbox-root');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'poster-lightbox-root';
      document.body.appendChild(modal);
    }

    const qcHtml = qc ? `
      <div class="poster-quiz-box">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
          <strong style="color:var(--secondary);font-size:0.86rem;">🧠 ${L('Uji Ingatan Poster (+15 XP)', 'Poster Quick-Check (+15 XP)')}</strong>
          ${checkDone ? `<span class="spm-badge spm-N1">✅ ${L('Selesai', 'Earned')}</span>` : `<span class="spm-badge spm-P1">${L('1 Soalan Pantas', '1 Quick Question')}</span>`}
        </div>
        <div style="font-size:0.9rem;font-weight:600;margin-bottom:8px;">${U.renderMixed(U.t(qc.q, App.lang))}</div>
        <div class="poster-quiz-opts">
          ${(qc.options[App.lang] || qc.options.bm).map((opt, i) => {
            let cls = 'btn btn-outline btn-sm';
            if (posterQuizFeedback && posterQuizFeedback.chapId === chapId) {
              if (i === qc.ans) cls = 'btn btn-accent btn-sm';
              else if (i === posterQuizFeedback.chosen && !posterQuizFeedback.correct) cls = 'btn btn-danger btn-sm';
            }
            return `<button type="button" class="${cls}" style="justify-content:flex-start;text-align:left;" data-poster-qc-chap="${chapId}" data-poster-qc-idx="${i}">${U.renderMixed(opt)}</button>`;
          }).join('')}
        </div>
        ${posterQuizFeedback && posterQuizFeedback.chapId === chapId ? `
          <div class="${posterQuizFeedback.correct ? 'tip-box' : 'trap-box'}" style="margin-top:8px;${posterQuizFeedback.correct ? 'background:var(--accent-soft);border-color:var(--success);' : ''}">
            <strong>${posterQuizFeedback.correct ? '✅ ' : '💡 '}${U.renderMixed(posterQuizFeedback.msg)}</strong>
            <div style="margin-top:4px;font-size:0.82rem;">${U.renderMixed(U.t(qc.explain, App.lang))}</div>
          </div>
        ` : ''}
      </div>
    ` : '';

    modal.innerHTML = `
      <div class="poster-modal-backdrop anim-in" id="poster-modal-backdrop">
        <div class="poster-modal-box" role="dialog" aria-modal="true" aria-label="${escapeHtml(U.t(cl.posterTitle, App.lang))}">
          <div class="poster-modal-hdr">
            <div style="font-weight:800;font-size:0.88rem;color:var(--primary);flex:1;min-width:160px;">
              🖼️ ${U.t(ch.code, App.lang)}: ${U.t(ch.title, App.lang)}
              ${checkDone ? `<span style="color:var(--accent);margin-left:6px;font-size:0.78rem;">✓ +15 XP</span>` : ''}
            </div>
            <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
              <button type="button" class="btn btn-outline btn-sm" data-open-poster="${prevP.id}" title="${escapeHtml(U.t(prevP.title, App.lang))}">◀</button>
              <span style="font-size:0.75rem;font-weight:800;color:var(--text-muted);">${idx + 1}/${posterChaps.length}</span>
              <button type="button" class="btn btn-outline btn-sm" data-open-poster="${nextP.id}" title="${escapeHtml(U.t(nextP.title, App.lang))}">▶</button>
              <button type="button" class="btn btn-primary btn-sm" data-poster-jump-chap="${ch.id}">🩺 ${L('Buka Klinik Bab', 'Open Chapter Clinic')}</button>
              <button type="button" class="btn btn-outline btn-sm" id="btn-close-poster-modal" aria-label="${L('Tutup Poster', 'Close Poster')}">✕</button>
            </div>
          </div>
          <div class="poster-modal-body">
            <img src="${cl.poster}" alt="${escapeHtml(U.t(cl.posterTitle, App.lang))}">
            <div class="tip-box" style="text-align:left;margin-top:10px;">
              <strong>🗣️ ${U.renderMixed(U.t(cl.vocabBridge, App.lang))}</strong>
            </div>
            ${qcHtml}
          </div>
        </div>
      </div>
    `;
  }

  function closePosterModal() {
    activePosterModalChapId = null;
    posterQuizFeedback = null;
    const modal = document.getElementById('poster-lightbox-root');
    if (modal) modal.innerHTML = '';
  }

  function renderTeacherClinicHtml(ch) {
    const cl = getClinic(ch.id);
    if (!cl) return '';
    return `
      <div class="card clinic-card">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:${clinicCollapsed ? '0' : '10px'};">
          <div>
            <div style="font-size:0.74rem;font-weight:800;color:var(--primary);">🩺 ${L('KLINIK CIKGU PAKAR & NOTA VISUAL PANTAS', 'EXPERIENCED TEACHER CLINIC & VISUAL POSTER')}</div>
            <h3 style="font-size:1.08rem;margin-top:2px;">${L('Ubat "Sakit Kepala" Pelajar, Analogi Ingatan & Kamus Ayat SPM', 'Student Pain-Killer Guide, Memory Hooks & SPM Phrase Decoder')}</h3>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
            ${cl.poster ? `<button type="button" class="btn btn-primary btn-sm" data-open-poster="${ch.id}">🔍 ${L('Besarkan Poster Penuh', 'Zoom Full Poster')}</button>` : ''}
            <button type="button" class="btn btn-outline btn-sm" id="btn-toggle-clinic">
              ${clinicCollapsed ? `▼ ${L('Buka Klinik', 'Expand Clinic')}` : `▲ ${L('Lipat Klinik', 'Fold Clinic')}`}
            </button>
          </div>
        </div>
        ${clinicCollapsed ? '' : `
        <div class="${cl.poster ? 'clinic-hero-grid' : ''}">
          ${cl.poster ? `
            <div class="poster-thumb-wrap" data-open-poster="${ch.id}" title="${L('Klik untuk zum poster penuh', 'Click to zoom full poster')}">
              <img class="poster-thumb-img" src="${cl.poster}" alt="${escapeHtml(U.t(cl.posterTitle, App.lang))}" loading="lazy">
              <div class="poster-zoom-pill">🔍 ${L('Zum & Kuiz Poster (+15 XP)', 'Zoom & Quick-Check (+15 XP)')}</div>
            </div>
          ` : ''}
          <div>
            <div class="trap-box" style="margin-top:0;margin-bottom:10px;">
              <strong>🩹 ${L('Kenapa Ramai Pelajar Sangkut Bab Ini:', 'Why Students Struggle Here:')}</strong><br>
              ${U.renderMixed(U.t(cl.painSummary, App.lang))}
            </div>
            ${cl.vocabBridge ? `
              <div class="tip-box" style="margin-top:0;margin-bottom:10px;">
                🗣️ ${U.renderMixed(U.t(cl.vocabBridge, App.lang))}
              </div>
            ` : ''}
            <div style="font-weight:800;font-size:0.94rem;margin-top:6px;">🧠 ${L('Analogi Mudah Faham & Mnemonik Ingatan Kekal:', 'Real-Life Mental Models & Memory Hooks:')}</div>
            <div class="mental-grid">
              ${(cl.mentalModels || []).map((m) => `
                <div class="mental-item">
                  <div class="mental-tag">${m.icon} ${U.t(m.tag, App.lang)}</div>
                  <div style="font-weight:800;font-size:0.9rem;margin-bottom:4px;">${U.renderMixed(U.t(m.title, App.lang))}</div>
                  <div style="font-size:0.84rem;color:var(--text-muted);line-height:1.45;white-space:pre-line;">${U.renderMixed(U.t(m.desc, App.lang))}</div>
                </div>
              `).join('')}
            </div>
          </div>
        </div>

        <div style="margin-top:16px;">
          <div style="font-weight:800;font-size:0.94rem;margin-bottom:8px;">🔑 ${L('Kamus Ayat Peperiksaan SPM ("Nampak Ayat Ini → Tangan Terus Tulis Ini!"):', 'SPM Exam-Phrase Decoder ("See This Phrase → Write This Step Instantly!"):')}</div>
          ${(cl.triggers || []).map((tr) => `
            <div class="trigger-row">
              <div style="font-weight:800;color:var(--text);margin-bottom:3px;">📌 ${U.renderMixed(U.t(tr.cue, App.lang))}</div>
              <div style="color:var(--text-muted);">👉 <strong>${L('Tindakan Segera:', 'Instant Step:')}</strong> ${U.renderMixed(U.t(tr.action, App.lang))}</div>
            </div>
          `).join('')}
        </div>

        ${cl.rxFix ? `
          <div style="margin-top:14px;">
            <div style="font-weight:800;font-size:0.94rem;">⚖️ ${L('Diagnosis Pantas: Silap Biasa vs Cara Selamat Markah Penuh', 'Quick Rx: Classic Mistake vs Full-Mark Method')}</div>
            <div class="rx-compare">
              <div class="rx-wrong">
                <strong style="color:var(--danger);">❌ ${L('Jangan Tulis Begini:', 'Never Write This:')}</strong><br>
                ${U.renderMixed(U.t(cl.rxFix.wrong, App.lang))}
              </div>
              <div class="rx-right">
                <strong style="color:var(--accent);">✅ ${L('Cara Cikgu Cemerlang:', 'Experienced Teacher Way:')}</strong><br>
                ${U.renderMixed(U.t(cl.rxFix.right, App.lang))}
              </div>
            </div>
          </div>
        ` : ''}
        `}
      </div>
    `;
  }

  function getChapBankList(chapId) {
    return (App.masterBank && App.masterBank[chapId]) || [];
  }

  function getChapBankStats(chapId) {
    const list = getChapBankList(chapId);
    const doneMap = state.masterBankDone || {};
    let done = 0;
    list.forEach((it) => {
      if (doneMap[chapId + ':' + it.code]) done++;
    });
    return { done, total: list.length };
  }

  function getTotalBankStats() {
    let done = 0;
    let total = 0;
    App.chapters.forEach((c) => {
      const st = getChapBankStats(c.id);
      done += st.done;
      total += st.total;
    });
    return { done, total };
  }

  function getActiveChapter() {
    return App.chapters.find((c) => c.id === activeChapterId) || App.chapters[0];
  }

  function applyTheme() {
    document.documentElement.setAttribute('data-theme', state.theme || 'light');
    document.documentElement.setAttribute('data-comfort', state.comfortMode ? 'on' : 'off');
  }

  function getChapConceptStats(ch) {
    const list = Array.isArray(ch.concepts) ? ch.concepts : [];
    const doneMap = state.conceptsDone || {};
    let done = 0;
    list.forEach((_, idx) => {
      if (doneMap[ch.id + ':' + idx]) done++;
    });
    return { done, total: list.length };
  }

  function ensureQuestion() {
    const ch = getActiveChapter();
    if (!currentQuestion || currentQuestion._chapId !== ch.id || currentQuestion.tier !== activeTier || currentQuestion._lang !== App.lang) {
      currentQuestion = ch.generateQuestion(activeTier, App.lang);
      currentQuestion._chapId = ch.id;
      currentQuestion._lang = App.lang;
      draftAnswer = '';
      lastWrongAttempt = '';
      coachOutput = null;
      guidedActive = false;
      guidedIndex = 0;
      showFullSolution = false;
    }
  }

  function saveDraftAnswer() {
    const inp = document.getElementById('practice-ans-input');
    if (inp) draftAnswer = inp.value;
  }

  function renderHeader() {
    const rank = G.getRankInfo(state.xp, App.lang);
    document.getElementById('hdr-xp').textContent = `${state.xp} XP`;
    document.getElementById('hdr-streak').textContent = `🔥 ${state.streak}`;
    document.getElementById('brand-sub').textContent = L('KSSM T4 & T5 • 7 Games & Diagnostik', 'KSSM F4 & F5 • 7 Games & Coach');
    document.getElementById('btn-lang-bm').classList.toggle('active', App.lang === 'bm');
    document.getElementById('btn-lang-en').classList.toggle('active', App.lang === 'en');
    document.getElementById('btn-theme').textContent = state.theme === 'dark' ? '☀️' : '🌙';
    const topGuideBtn = document.getElementById('btn-top-guide');
    if (topGuideBtn) {
      topGuideBtn.textContent = L('📖 Panduan', '📖 Guide');
      topGuideBtn.classList.toggle('active', currentView === 'home' && guideUiState.expanded);
      topGuideBtn.setAttribute('aria-expanded', currentView === 'home' && guideUiState.expanded ? 'true' : 'false');
    }
    const comfortBtn = document.getElementById('btn-comfort');
    if (comfortBtn) {
      comfortBtn.classList.toggle('active', Boolean(state.comfortMode));
      comfortBtn.setAttribute('aria-pressed', state.comfortMode ? 'true' : 'false');
      comfortBtn.textContent = state.comfortMode ? L('A+ Fokus ✓', 'A+ Focus ✓') : L('A+ Fokus', 'A+ Focus');
    }

    const navMap = [
      { id: 'home', bm: 'Utama', en: 'Home', ico: '🏠' },
      { id: 'learn', bm: 'Belajar', en: 'Learn', ico: '📘' },
      { id: 'games', bm: '7 Games', en: '7 Games', ico: '🎮' },
      { id: 'blitz', bm: 'Kuiz & Ujian', en: 'Quiz & Exam', ico: '⚡' },
      { id: 'tutor', bm: 'Cikgu AI', en: 'AI Coach', ico: '🧠' },
      { id: 'profile', bm: 'Rekod', en: 'Stats', ico: '🏆' }
    ];

    const bnav = document.getElementById('bottom-nav');
    bnav.innerHTML = navMap.map((n) => `
      <button type="button" class="bnav-btn ${currentView === n.id ? 'active' : ''}" data-nav="${n.id}"${currentView === n.id ? ' aria-current="page"' : ''}>
        <span class="bnav-ico">${n.ico}</span>
        <span>${L(n.bm, n.en)}</span>
      </button>
    `).join('');

    const snav = document.getElementById('side-main-nav');
    snav.innerHTML = navMap.map((n) => `
      <button type="button" class="side-link ${currentView === n.id ? 'active' : ''}" data-nav="${n.id}"${currentView === n.id ? ' aria-current="page"' : ''}>
        <span>${n.ico}</span><span>${L(n.bm, n.en)}</span>
      </button>
    `).join('') + `<div style="margin-top:10px;font-size:0.76rem;color:var(--text-muted);padding:0 8px;">Lv.${rank.level} • ${rank.title}</div>`;

    const schaps = document.getElementById('side-chap-list');
    const f4Chaps = App.chapters.filter((c) => c.form === 4);
    const f5Chaps = App.chapters.filter((c) => c.form === 5);
    const renderSideGroup = (list) => list.map((c) => {
      const m = state.mastery[c.id] || 0;
      return `<button type="button" class="chap-mini-btn ${currentView === 'learn' && activeChapterId === c.id ? 'active' : ''}" data-open-chap="${c.id}">
        <span><strong>${c.num}.</strong> ${U.t(c.title, App.lang)}</span>
        <span style="font-size:0.74rem;color:var(--accent);font-weight:800;">${m}%</span>
      </button>`;
    }).join('');
    schaps.innerHTML =
      `<div style="font-size:0.74rem;font-weight:800;color:var(--primary);margin-bottom:5px;">${L('TINGKATAN 4 (BAB 1–10)', 'FORM 4 (CH 1–10)')}</div>` +
      renderSideGroup(f4Chaps) +
      `<div style="font-size:0.74rem;font-weight:800;color:var(--primary);margin:12px 0 5px;">${L('TINGKATAN 5 (BAB 1–8)', 'FORM 5 (CH 1–8)')}</div>` +
      renderSideGroup(f5Chaps);
  }

  function renderFooter() {
    const footer = document.getElementById('app-footer');
    if (!footer) return;
    const dskp = (App.onboarding && App.onboarding.dskpInfo) || {
      version: 'v4.0 • Disember 2026',
      curriculum: {
        bm: 'Selaras dengan DSKP KSSM Matematik Tambahan Tingkatan 4 & 5, BPK KPM.',
        en: 'Aligned with KSSM Additional Mathematics Form 4 & 5 DSKP, BPK MOE Malaysia.'
      },
      provenance: {
        bm: 'Semua soalan ialah soalan asal / diadaptasi bergaya SPM — BUKAN kertas rasmi Lembaga Peperiksaan Malaysia (LPM).',
        en: 'All items are original / SPM-style adapted learning questions — NOT official LPM exam papers.'
      },
      editorial: {
        bm: 'Data disimpan 100% secara tempatan di pelayar peranti anda.',
        en: 'Progress data is stored 100% locally in your browser.'
      }
    };
    footer.innerHTML = `
      <div class="footer-grid">
        <div>
          <div class="footer-title">📚 ${L('Penjajaran Kurikulum KSSM DSKP', 'KSSM DSKP Curriculum Alignment')}</div>
          <div>${escapeHtml(U.t(dskp.curriculum, App.lang))}</div>
        </div>
        <div>
          <div class="footer-title">⚖️ ${L('Sumber & Penafian Soalan', 'Question Provenance & Notice')}</div>
          <div>${escapeHtml(U.t(dskp.provenance, App.lang))}</div>
        </div>
        <div>
          <div class="footer-title">🔒 ${L('Privasi & Status Edisi', 'Privacy & Editorial Status')}</div>
          <div>${escapeHtml(U.t(dskp.editorial, App.lang))}</div>
          <div style="margin-top:4px;font-weight:700;color:var(--primary);">AddMath Mudah • ${escapeHtml(dskp.version)}</div>
        </div>
      </div>
    `;
  }

  function renderOnboardingOrPlanHtml() {
    ensureExtendedState();
    const p = state.profile;
    const dqs = (App.onboarding && App.onboarding.diagnosticQuestions) || [];

    if (!p.onboarded || showProfileEditorOnHome || diagActive) {
      let diagHtml = '';
      if (diagActive && dqs.length) {
        if (diagResult) {
          diagHtml = `
            <div class="diag-result-box anim-in">
              <div style="font-weight:800;color:var(--secondary);margin-bottom:4px;">
                🎯 ${L(`Keputusan Diagnostik: ${diagResult.score}/${diagResult.total}`, `Diagnostic Result: ${diagResult.score}/${diagResult.total}`)}
              </div>
              <p style="font-size:0.88rem;margin-bottom:10px;">${U.renderMixed(U.t(diagResult.summary, App.lang))}</p>
              <div class="rec-chap-row">
                ${(diagResult.recommendedChaps || []).map((id) => {
                  const c = App.chapters.find((x) => x.id === id);
                  if (!c) return '';
                  return `<button type="button" class="rec-chap-chip" data-open-chap-easy="${c.id}">📌 ${U.t(c.code, App.lang)}: ${U.t(c.title, App.lang)}</button>`;
                }).join('')}
              </div>
              <button type="button" class="btn btn-primary btn-sm" id="btn-close-diag-done">✅ ${L('Simpan & Lihat Pelan Hari Ini', 'Save & View Study Plan')}</button>
            </div>
          `;
        } else {
          const item = dqs[diagIndex] || dqs[0];
          const opts = item.options[App.lang] || item.options.bm;
          const pct = Math.round(((diagIndex + 1) / dqs.length) * 100);
          const picked = diagAnswers[item.id];
          diagHtml = `
            <div class="diag-card anim-in">
              <div class="diag-progress-row">
                <span>🧭 ${L(`Ujian Diagnostik Pantas: Soalan ${diagIndex + 1} / ${dqs.length}`, `Quick Diagnostic: Question ${diagIndex + 1} / ${dqs.length}`)}</span>
                <span>${pct}%</span>
              </div>
              <div class="xp-bar-wrap" style="background:var(--border);height:7px;">
                <div class="xp-bar-fill" style="width:${pct}%;background:var(--primary-solid);"></div>
              </div>
              <div style="font-size:0.98rem;font-weight:700;margin-top:12px;">${U.renderMixed(U.t(item.q, App.lang))}</div>
              <div class="diag-options">
                ${opts.map((opt, idx) => `
                  <button type="button" class="btn btn-outline diag-opt-btn ${Number(picked) === idx ? 'selected' : ''}" data-diag-opt="${idx}" data-diag-qid="${item.id}">
                    <span style="font-weight:800;margin-right:8px;">${String.fromCharCode(65 + idx)}.</span> ${U.renderMixed(opt)}
                  </button>
                `).join('')}
              </div>
              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-top:12px;">
                <button type="button" class="btn btn-outline btn-sm" id="btn-cancel-diag">${L('Batal', 'Cancel')}</button>
                <div style="display:flex;gap:8px;">
                  ${diagIndex > 0 ? `<button type="button" class="btn btn-outline btn-sm" id="btn-diag-prev">◀ ${L('Sebelum', 'Prev')}</button>` : ''}
                  ${diagIndex + 1 < dqs.length
                    ? `<button type="button" class="btn btn-primary btn-sm" id="btn-diag-next" ${picked === undefined ? 'disabled' : ''}>${L('Seterusnya →', 'Next →')}</button>`
                    : `<button type="button" class="btn btn-accent btn-sm" id="btn-diag-finish" ${picked === undefined ? 'disabled' : ''}>✅ ${L('Lihat Keputusan', 'See Result')}</button>`}
                </div>
              </div>
            </div>
          `;
        }
      }

      return `
        <div class="card onboarding-card anim-in">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:8px;">
            <div>
              <div class="onboarding-eyebrow">🎯 ${L('TETAPAN PERIBADI & DIAGNOSTIK 6 SOALAN', 'PERSONAL SETUP & 6-QUESTION DIAGNOSTIC')}</div>
              <h2 style="font-size:1.12rem;margin-bottom:4px;">${L('Sesuaikan Laluan Belajar AddMath Anda', 'Personalize Your AddMath Study Path')}</h2>
              <p style="font-size:0.84rem;color:var(--text-muted);">
                ${L('Isi ringkas di bawah atau ambil Ujian Diagnostik 6 soalan supaya kami boleh cadangkan 3 bab paling penting untuk anda mula.', 'Fill in a quick profile or take the 6-question Diagnostic so we can recommend the top 3 chapters to start with.')}
              </p>
            </div>
            ${p.onboarded ? `<button type="button" class="btn btn-outline btn-sm" id="btn-cancel-edit-profile">✕ ${L('Tutup', 'Close')}</button>` : ''}
          </div>

          <div class="profile-form-grid">
            <div class="form-field">
              <label for="onb-name">${L('Nama / Panggilan (Pilihan)', 'Name / Nickname (Optional)')}</label>
              <input id="onb-name" type="text" class="math-input" maxlength="60" value="${escapeHtml(p.name)}" placeholder="${L('Contoh: Amir / Sarah', 'e.g. Amir / Sarah')}">
            </div>
            <div class="form-field">
              <label for="onb-form">${L('Tingkatan', 'Form')}</label>
              <select id="onb-form" class="math-input">
                <option value="4" ${Number(p.form) === 4 ? 'selected' : ''}>${L('Tingkatan 4 (10 Bab)', 'Form 4 (10 Chapters)')}</option>
                <option value="5" ${Number(p.form) === 5 ? 'selected' : ''}>${L('Tingkatan 5 (8 Bab)', 'Form 5 (8 Chapters)')}</option>
              </select>
            </div>
            <div class="form-field">
              <label for="onb-grade">${L('Sasaran Gred SPM', 'Target SPM Grade')}</label>
              <select id="onb-grade" class="math-input">
                ${['A+', 'A', 'A-', 'B+', 'B', 'C+', 'C', 'D', 'E'].map((g) => `<option value="${g}" ${p.targetGrade === g ? 'selected' : ''}>${g}</option>`).join('')}
              </select>
            </div>
            <div class="form-field">
              <label for="onb-exam-date">${L('Tarikh Peperiksaan Sasaran', 'Target Exam Date')}</label>
              <input id="onb-exam-date" type="date" class="math-input" value="${escapeHtml(p.examDate)}">
            </div>
            <div class="form-field">
              <label for="onb-comfort">${L('Tahap Keyakinan Semasa', 'Current Confidence Level')}</label>
              <select id="onb-comfort" class="math-input">
                <option value="beginner" ${p.comfortLevel === 'beginner' ? 'selected' : ''}>${L('Asas — Perlukan Bimbingan Perlahan', 'Beginner — Need Step-by-Step Guide')}</option>
                <option value="developing" ${p.comfortLevel === 'developing' ? 'selected' : ''}>${L('Sederhana — Sedang Kukuhkan Asas', 'Developing — Building Consistency')}</option>
                <option value="confident" ${p.comfortLevel === 'confident' ? 'selected' : ''}>${L('Yakin — Sedia Cabaran KBAT', 'Confident — Ready for HOTS')}</option>
              </select>
            </div>
          </div>

          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <button type="button" class="btn btn-primary btn-sm" id="btn-start-diag">🧭 ${L('Mula Diagnostik 6 Soalan (+25 XP)', 'Start 6-Q Diagnostic (+25 XP)')}</button>
            <button type="button" class="btn btn-secondary btn-sm" id="btn-save-profile">💾 ${L('Simpan Profil & Teruskan', 'Save Profile & Continue')}</button>
            ${!p.onboarded ? `<button type="button" class="btn btn-outline btn-sm" id="btn-skip-onboarding">${L('Langkau Buat Masa Ini', 'Skip for Now')}</button>` : ''}
          </div>
          ${diagHtml}
        </div>
      `;
    }

    // Compact personalized "Pelan Hari Ini" banner when onboarded
    const daysLeft = App.onboarding && typeof App.onboarding.getCountdownDays === 'function'
      ? App.onboarding.getCountdownDays(p.examDate)
      : null;
    const recs = getRecommendedChapters();
    const greetingName = p.name ? `, ${escapeHtml(p.name)}` : '';
    const countdownBadge = daysLeft !== null
      ? `<span class="countdown-pill countdown-num">📅 ${daysLeft >= 0 ? L(`${daysLeft} hari ke peperiksaan`, `${daysLeft} days to exam`) : L('Tarikh peperiksaan berlalu', 'Exam date passed')}</span>`
      : `<span class="countdown-pill">🎯 ${L(`Sasaran: ${escapeHtml(p.targetGrade || 'A')}`, `Target: ${escapeHtml(p.targetGrade || 'A')}`)}</span>`;

    return `
      <div class="study-plan-banner anim-in">
        <div class="study-plan-hdr">
          <div>
            <div style="font-size:0.73rem;font-weight:800;color:var(--secondary);letter-spacing:0.02em;">
              🗓️ ${L(`PELAN HARI INI${greetingName} • TINGKATAN ${p.form}`, `TODAY'S PLAN${greetingName} • FORM ${p.form}`)}
            </div>
            <h2 style="font-size:1.05rem;margin-top:2px;">
              ${L(`Sasaran ${escapeHtml(p.targetGrade || 'A')} — Fokus 3 Bab Cadangan Ini (~10–20 min/hari):`, `Target ${escapeHtml(p.targetGrade || 'A')} — Focus on These 3 Chapters (~10–20 min/day):`)}
            </h2>
          </div>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            ${countdownBadge}
            <button type="button" class="btn btn-outline btn-sm" id="btn-edit-profile-home">✏️ ${L('Edit Profil / Ulang Diagnostik', 'Edit Profile / Retake Diagnostic')}</button>
          </div>
        </div>
        <div class="rec-chap-row">
          ${recs.map((rc) => {
            const m = state.mastery[rc.id] || 0;
            return `<button type="button" class="rec-chap-chip" data-open-chap-easy="${rc.id}">
              <span>🎯</span>
              <span>${U.t(rc.code, App.lang)}: ${U.t(rc.title, App.lang)}</span>
              <span class="xp-num" style="color:var(--primary);">(${m}%)</span>
            </button>`;
          }).join('')}
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-primary btn-sm" data-open-chap-easy="${recs[0] ? recs[0].id : 'f4-c1'}">🌱 ${L('Latihan TP1–2 Bab Utama', 'Practice TP1–2 Priority')}</button>
          <button type="button" class="btn btn-secondary btn-sm" data-nav="games">🎮 ${L('Buka 7 Games (77 Level)', 'Open 7 Games (77 Levels)')}</button>
          ${p.diagnosticDone && p.diagnosticScore !== null ? `<span class="stat-pill">🧭 ${L(`Diagnostik: ${p.diagnosticScore}/6`, `Diagnostic: ${p.diagnosticScore}/6`)}</span>` : ''}
        </div>
      </div>
    `;
  }

  function renderHomeChapGridHtml() {
    const visibleChaps = (homeFormFilter === 'all'
      ? App.chapters
      : App.chapters.filter((c) => String(c.form) === homeFormFilter)).filter((c) => {
      const kw = homeChapSearch.trim().toLowerCase();
      if (!kw) return true;
      return `${U.t(c.code, App.lang)} ${U.t(c.title, App.lang)} ${U.t(c.subtitle, App.lang)}`.toLowerCase().includes(kw);
    });

    if (!visibleChaps.length) {
      return `<div class="card" style="grid-column:1 / -1;text-align:center;color:var(--text-muted);">${L('Tiada bab sepadan dengan carian anda.', 'No chapters match your search.')}</div>`;
    }

    return visibleChaps.map((c) => {
      const m = state.mastery[c.id] || 0;
      const bSt = getChapBankStats(c.id);
      const cSt = getChapConceptStats(c);
      const statusCls = m >= 70 ? 'chap-status-strong' : (m > 0 || cSt.done > 0 ? 'chap-status-mid' : 'chap-status-new');
      const statusLbl = m >= 70
        ? L('🌟 Mantap!', '🌟 Strong!')
        : (m > 0 || cSt.done > 0 ? L('📖 Sedang Belajar', '📖 In Progress') : L('🌱 Baru Mula', '🌱 Fresh Start'));
      return `
        <div class="chap-card" tabindex="0" role="button" data-open-chap="${c.id}">
          <div style="display:flex;gap:12px;align-items:flex-start;">
            <div class="chap-icon" style="background:${c.color}">${c.icon}</div>
            <div style="flex:1;min-width:0;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
                <span style="font-size:0.73rem;font-weight:800;color:var(--primary);">${U.t(c.code, App.lang)} • ${U.t(c.spmWeight, App.lang)}</span>
                <span class="chap-status-pill ${statusCls}">${statusLbl}</span>
              </div>
              <div style="font-weight:800;font-size:1rem;margin:2px 0;">${U.t(c.title, App.lang)}</div>
              <div style="font-size:0.82rem;color:var(--text-muted);">${U.t(c.subtitle, App.lang)}</div>
            </div>
          </div>
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px;flex-wrap:wrap;">
              <span style="font-size:0.75rem;font-weight:700;" class="xp-num">${L('Penguasaan TP1–TP6', 'TP1–TP6 Mastery')}: ${m}% • ${L('Nota', 'Notes')}: ${cSt.done}/${cSt.total}</span>
              <div style="display:flex;gap:5px;flex-wrap:wrap;">
                ${getClinic(c.id) && getClinic(c.id).poster ? `
                  <button type="button" class="btn btn-outline btn-sm" style="padding:3px 8px;min-height:28px;font-size:0.73rem;" data-open-poster="${c.id}">
                    🖼️ ${L('Poster', 'Poster')}
                  </button>
                ` : ''}
                <button type="button" class="btn btn-outline btn-sm" style="padding:3px 9px;min-height:28px;font-size:0.73rem;" data-open-bank-chap="${c.id}">
                  📋 ${L(`Contoh SPM (${bSt.done}/${bSt.total})`, `SPM Bank (${bSt.done}/${bSt.total})`)}
                </button>
              </div>
            </div>
            <div class="xp-bar-wrap" style="background:var(--border);height:7px;">
              <div class="xp-bar-fill" style="width:${m}%;background:${c.color};"></div>
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  function renderHomeView(container) {
    ensureExtendedState();
    const rank = G.getRankInfo(state.xp, App.lang);
    const q1 = state.quests.lab ? '✅' : '⬜';
    const q2 = state.quests.solve3 ? '✅' : '⬜';
    const q3 = state.quests.kbat1 ? '✅' : '⬜';
    const totalBank = getTotalBankStats();
    const bankPct = totalBank.total ? Math.round((totalBank.done / totalBank.total) * 100) : 0;
    const gStats = getGamesStatsSafe();
    const activeChapObj = getActiveChapter();
    const hasProgress = (state.xp || 0) > 0 || (state.solvedCount || 0) > 0 || Object.keys(state.mastery || {}).length > 0 || Object.keys(state.conceptsDone || {}).length > 0 || Object.keys(state.masterBankDone || {}).length > 0;
    const subTabLblMap = {
      concept: L('Asas & Graf', 'Basics & Lab'),
      bank: L('Bank SPM', 'SPM Bank'),
      solver: L('Smart Solver', 'Smart Solver'),
      practice: L('Latihan TP1–6', 'Practice TP1–6')
    };

    if (activeTuitionMode === 'class' && App.tuitionClass) {
      App.tuitionClass.renderClassView(container, state, App.lang);
      return;
    }
    if (activeTuitionMode === 'algebra' && App.algebraRescue) {
      App.algebraRescue.renderView(container, state, App.lang);
      return;
    }
    if (activeTuitionMode === 'repair' && App.tuitionClass) {
      App.tuitionClass.renderRepairView(container, state, App.lang);
      return;
    }

    const campaignHubHtml = App.tuition && typeof App.tuition.renderCampaignHubHtml === 'function'
      ? App.tuition.renderCampaignHubHtml(state, App.chapters, App.lang, campaignUiState)
      : '';

    container.innerHTML = `
      ${campaignHubHtml}

      <div class="hero-banner">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
          <span style="background:rgba(255,255,255,0.2);padding:4px 12px;border-radius:999px;font-size:0.76rem;font-weight:800;">
            Lv.${rank.level} • ${rank.title}
          </span>
          <span class="xp-num" style="font-size:0.82rem;font-weight:700;">Combo 🔥 x${state.combo || 0}</span>
        </div>
        <h1 style="margin-top:10px;">${L('Kuasai Semua 18 Bab AddMath T4 & T5 Secara Visual!', 'Master All 18 Form 4 & 5 AddMath Chapters Visually!')}</h1>
        <p>${L('Silibus penuh KSSM (T4 Bab 1–10 & T5 Bab 1–8) lengkap dengan 7 Permainan Interaktif (77 Level), Diagnostik Pintar, Nota Mula Dari Kosong & 180 Soalan SPM (K1/N1)!', 'Complete KSSM syllabus (F4 Ch 1–10 & F5 Ch 1–8) with 7 Interactive Games (77 Levels), Smart Diagnostic, Start-From-Zero Notes & 180 SPM Questions (K1/N1)!')}</p>
        <div class="xp-num" style="font-size:0.78rem;font-weight:700;">${L('Kemajuan Tahap Seterusnya', 'Next Rank Progress')} (${state.xp} XP)</div>
        <div class="xp-bar-wrap"><div class="xp-bar-fill" style="width:${rank.pct}%"></div></div>
        ${hasProgress ? `
          <div class="continue-strip">
            <span class="continue-strip-info">
              ▶️ ${L('Sambung Belajar:', 'Continue Learning:')} ${U.t(activeChapObj.code, App.lang)} (${U.t(activeChapObj.title, App.lang)}) • ${subTabLblMap[activeSubTab] || subTabLblMap.concept}
            </span>
            <div class="continue-strip-actions">
              <button type="button" class="btn btn-primary btn-sm" data-open-chap="${activeChapObj.id}">${L('Sambung →', 'Resume →')}</button>
              <button type="button" class="btn btn-outline btn-sm" id="btn-hero-open-guide">📖 ${L('Panduan Mula', 'Start Guide')}</button>
            </div>
          </div>
        ` : ''}
      </div>

      ${renderOnboardingOrPlanHtml()}

      ${renderGuideHtml()}

      <div class="quick-hub-grid">
        <div class="card" style="border-color:var(--secondary);border-left:5px solid var(--secondary);">
          <div style="min-width:0;">
            <div style="font-size:0.74rem;font-weight:800;color:var(--secondary);">🎮 ${L('BAHARU v4.0 • ARKED 7 PERMAINAN INTERAKTIF', 'NEW v4.0 • 7-GAME INTERACTIVE ARCADE')}</div>
            <h3 style="font-size:1.04rem;margin:2px 0 4px;">${L('7 Games Matematik × 11 Level × 3 Mod (Mudah / Sederhana / Sukar)', '7 Math Games × 11 Levels × 3 Modes (Easy / Medium / Hard)')}</h3>
            <div style="font-size:0.84rem;color:var(--text-muted);" class="xp-num">
              ${L(`Kemajuan: ${gStats.clearedModeLevels}/${gStats.totalModeLevels} mod-level • ${gStats.earnedStars}/${gStats.totalStars} ★ bintang`, `Progress: ${gStats.clearedModeLevels}/${gStats.totalModeLevels} mode-levels • ${gStats.earnedStars}/${gStats.totalStars} ★ stars`)}
            </div>
          </div>
          <button type="button" class="btn btn-secondary" data-nav="games">🎮 ${L('Main 7 Games Sekarang →', 'Play 7 Games Now →')}</button>
        </div>

        <div class="card" style="border-color:var(--primary);border-left:5px solid var(--primary);">
          <div style="min-width:0;">
            <div style="font-size:0.75rem;font-weight:800;color:var(--primary);">📋 ${L('BANK SOALAN MASTER SPM • 18 BAB LENGKAP', 'MASTER SPM QUESTION BANK • ALL 18 CHAPTERS')}</div>
            <h3 style="font-size:1.05rem;margin:2px 0 4px;">${L('180 Contoh Soalan SPM, Kesilapan Lazim & Skema Jawapan (K1/N1)', '180 SPM Exam Questions, Common Mistakes & Correct K1/N1 Methods')}</h3>
            <div style="font-size:0.84rem;color:var(--text-muted);" class="xp-num">
              ${L(`10 soalan bergaya SPM setiap bab merentasi 18 bab T4 & T5 • Dikuasai: ${totalBank.done} / ${totalBank.total} (${bankPct}%)`, `10 SPM-style questions per chapter across 18 F4 & F5 chapters • Mastered: ${totalBank.done} / ${totalBank.total} (${bankPct}%)`)}
            </div>
            <div class="xp-bar-wrap" style="background:var(--border);height:8px;margin-top:8px;">
              <div class="xp-bar-fill" style="width:${bankPct}%;background:var(--success);"></div>
            </div>
          </div>
          <button type="button" class="btn btn-primary" data-open-bank-chap="${activeChapterId}">📋 ${L('Teroka Bank 180 Soalan SPM →', 'Explore 180 SPM Bank →')}</button>
        </div>
      </div>

      <div class="starter-launchpad">
        <div class="starter-badge">🌱 ${L('LALUAN PELAJAR LEMAH • MULA DARI KOSONG', 'BEGINNER-FRIENDLY PATH • START FROM ZERO')}</div>
        <h2 style="font-size:1.12rem;margin-bottom:4px;">${L('Rasa AddMath Susah? Jangan Risau — Ikut 3 Langkah Tenang Ini:', 'Feel AddMath Is Hard? No Stress — Follow These 3 Calm Steps:')}</h2>
        <p style="font-size:0.84rem;color:var(--text-muted);margin-bottom:4px;">
          ${L('Setiap bab direka supaya awak faham daripada asas Tingkatan 1–3, nampak langkah pertama bila buntu, dan faham "Kenapa?" di setiap baris kiraan.', 'Every chapter connects from Form 1–3 basics, shows what to write first when stuck, and explains "Why?" at every single line.')}
        </p>
        <div class="starter-steps">
          <button type="button" class="starter-step-card" data-starter-go="concept">
            <span class="starter-step-num">1</span>
            <span class="starter-step-title">🌱 ${L('Faham Asas & Analogi', 'Grasp Basics & Analogy')}</span>
            <span class="starter-step-desc">${L(`Buka ${U.t(activeChapObj.code, App.lang)} (${U.t(activeChapObj.title, App.lang)}) & baca cerita mudah dulu.`, `Open ${U.t(activeChapObj.code, App.lang)} (${U.t(activeChapObj.title, App.lang)}) & read the simple analogy first.`)}</span>
          </button>
          <button type="button" class="starter-step-card" data-starter-go="bank">
            <span class="starter-step-num">2</span>
            <span class="starter-step-title">📝 ${L('Lihat Contoh Tanpa Lompat', 'See Zero-Leap Examples')}</span>
            <span class="starter-step-desc">${L('Tengok cara cikgu jawab & elak perangkap markah SPM.', 'See exact teacher steps & avoid common SPM traps.')}</span>
          </button>
          <button type="button" class="starter-step-card" data-starter-go="practice-easy">
            <span class="starter-step-num">3</span>
            <span class="starter-step-title">🎯 ${L('Cuba Latihan Aras Asas', 'Try Easy TP1 Practice')}</span>
            <span class="starter-step-desc">${L('Mula soalan paling senang (TP1–2) dengan bimbingan langkah.', 'Start with gentle TP1–2 questions with step-by-step hints.')}</span>
          </button>
        </div>
        <div class="starter-actions">
          <button type="button" class="btn btn-accent btn-sm" data-starter-go="concept">🚀 ${L(`Mula Belajar ${U.t(activeChapObj.code, App.lang)} Sekarang →`, `Start Learning ${U.t(activeChapObj.code, App.lang)} Now →`)}</button>
          <button type="button" class="btn btn-outline btn-sm" id="btn-home-comfort-toggle">
            ${state.comfortMode ? `✅ ${L('Mod Fokus & Teks Besar: AKTIF', 'Focus & Large Text: ON')}` : `🧘 ${L('Aktifkan Mod Fokus & Teks Besar (A+)', 'Turn On Focus & Large Text (A+)')}`}
          </button>
        </div>
      </div>

      ${getPosterChapters().length ? `
        <div class="card" style="border-color:var(--success);">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
            <div style="flex:1;min-width:220px;">
              <div style="font-size:0.75rem;font-weight:800;color:var(--accent);">🩺 ${L('KLINIK CIKGU PAKAR • ULANG KAJI VISUAL PANTAS', 'EXPERIENCED TEACHER CLINIC • VISUAL REVISION')}</div>
              <h3 style="font-size:1.05rem;margin:2px 0 4px;">🖼️ ${L(`Galeri Poster Infografik & Ujian Ingatan (${getPosterChapters().length} Bab Aktif)`, `Visual Poster Gallery & Quick-Checks (${getPosterChapters().length} Chapters Live)`)}</h3>
              <div style="font-size:0.84rem;color:var(--text-muted);">
                ${L('Klik mana-mana poster untuk zum penuh & jawab 1 soalan Uji Ingatan (+15 XP)!', 'Tap any poster to zoom full screen & pass a 1-question Quick-Check (+15 XP)!')}
              </div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="btn btn-outline btn-sm" id="btn-toggle-poster-gallery">
                ${showHomePosterStrip ? `🙈 ${L('Tutup Galeri', 'Hide Gallery')}` : `🖼️ ${L('Lihat Semua Poster', 'Browse All Posters')}`}
              </button>
              <button type="button" class="btn btn-accent btn-sm" data-open-poster="${getClinic(activeChapterId) ? activeChapterId : getPosterChapters()[0].id}">
                🔍 ${L('Zum Poster Semasa', 'Zoom Active Poster')}
              </button>
            </div>
          </div>
          ${showHomePosterStrip ? `
            <div class="poster-strip anim-in">
              ${getPosterChapters().map((pc) => {
                const pcl = getClinic(pc.id);
                return `
                  <div class="poster-mini-card" data-open-poster="${pc.id}">
                    <img src="${pcl.poster}" alt="${escapeHtml(U.t(pc.title, App.lang))}" loading="lazy">
                    <div class="poster-mini-lbl">
                      <span style="color:var(--primary);">${L('T' + pc.form + '•B' + pc.num, 'F' + pc.form + '•C' + pc.num)}:</span> ${U.t(pc.title, App.lang)}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          ` : ''}
        </div>
      ` : ''}

      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;flex-wrap:wrap;gap:8px;">
          <div>
            <h3 style="font-size:1.02rem;">🎯 ${L('Misi Harian Anda (~10–20 minit/hari)', 'Daily Quests (~10–20 mins/day)')}</h3>
            <div style="font-size:0.78rem;color:var(--text-muted);">${L('Tempoh realistik untuk membina tabiat konsisten tanpa tekanan.', 'Realistic pacing to build steady habits without burnout.')}</div>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" data-nav="blitz">⚡ ${L('Buka Kuiz Konsep', 'Open Concept Quiz')}</button>
        </div>
        <div style="display:grid;gap:8px;font-size:0.87rem;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 10px;background:var(--surface-alt);border-radius:10px;">
            <span>${q1} ${L('Teroka 1 Makmal Graf Interaktif', 'Explore 1 Interactive Graph Lab')} <strong style="color:var(--text-muted);">(~5 min • +30 XP)</strong></span>
            <button type="button" class="btn btn-outline btn-sm" data-starter-go="concept">🔬 ${L('Buka Lab', 'Open Lab')}</button>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 10px;background:var(--surface-alt);border-radius:10px;">
            <span class="xp-num">${q2} ${L(`Selesaikan 3 Soalan Latihan (${Math.min(3, state.solvedCount)}/3)`, `Solve 3 Practice Questions (${Math.min(3, state.solvedCount)}/3)`)} <strong style="color:var(--text-muted);">(~10 min • +50 XP)</strong></span>
            <button type="button" class="btn btn-outline btn-sm" data-starter-go="practice-easy">🎯 ${L('Latih TP1–2', 'Practice TP1–2')}</button>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 10px;background:var(--surface-alt);border-radius:10px;">
            <span>${q3} ${L('Tewaskan 1 Soalan Aras KBAT TP5–TP6', 'Conquer 1 HOTS TP5–TP6 Problem')} <strong style="color:var(--text-muted);">(~5–10 min • +80 XP)</strong></span>
            <button type="button" class="btn btn-outline btn-sm" data-starter-go="practice-hots">👑 ${L('Cuba KBAT', 'Try HOTS')}</button>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 10px;background:var(--secondary-soft);border:1px solid rgba(15,118,110,0.28);border-radius:10px;">
            <span>🎮 ${L('Cabaran Bonus: Selesaikan 1 Level di Arked 7 Games', 'Bonus Quest: Clear 1 Level in the 7 Games Arcade')} <strong style="color:var(--secondary);">(~5 min • XP & ★)</strong></span>
            <button type="button" class="btn btn-secondary btn-sm" data-nav="games">🎮 ${L('Main Game', 'Play Game')}</button>
          </div>
        </div>
      </div>

      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin:14px 0 10px;">
        <h3 style="font-size:1.08rem;">📚 ${L('Silibus Lengkap KSSM (18/18 Bab Aktif!)', 'Complete KSSM Syllabus (18/18 Chapters Unlocked!)')}</h3>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button type="button" class="btn btn-sm ${homeFormFilter === 'all' ? 'btn-primary' : 'btn-outline'}" data-form-filter="all">${L('Semua (18)', 'All (18)')}</button>
          <button type="button" class="btn btn-sm ${homeFormFilter === '4' ? 'btn-primary' : 'btn-outline'}" data-form-filter="4">${L('Tingkatan 4 (10)', 'Form 4 (10)')}</button>
          <button type="button" class="btn btn-sm ${homeFormFilter === '5' ? 'btn-primary' : 'btn-outline'}" data-form-filter="5">${L('Tingkatan 5 (8)', 'Form 5 (8)')}</button>
        </div>
      </div>

      <div class="home-search-row">
        <label for="home-chap-search" class="sr-only">${L('Cari bab atau topik', 'Search chapter or topic')}</label>
        <input id="home-chap-search" type="text" class="home-search-input" value="${escapeHtml(homeChapSearch)}" placeholder="${L('🔍 Cari bab atau topik (cth: fungsi, kuadratik, pembezaan, vektor)...', '🔍 Search chapter or topic (e.g. functions, quadratic, differentiation, vectors)...')}">
        <span id="home-search-clear-wrap">${homeChapSearch ? `<button type="button" class="btn btn-outline btn-sm" id="btn-clear-home-search">✕ ${L('Padam', 'Clear')}</button>` : ''}</span>
      </div>

      <div class="grid-2" id="home-chap-grid">
        ${renderHomeChapGridHtml()}
      </div>
    `;
  }

  function renderMasterBankProgHtml(ch) {
    const cSt = getChapBankStats(ch.id);
    const tSt = getTotalBankStats();
    const pct = cSt.total ? Math.round((cSt.done / cSt.total) * 100) : 0;
    return `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;font-size:0.8rem;font-weight:800;margin-top:10px;" class="xp-num">
        <span style="color:var(--accent);">🏅 ${L(`Dikuasai Bab Ini: ${cSt.done} / ${cSt.total} Soalan`, `Chapter Mastered: ${cSt.done} / ${cSt.total} Questions`)}</span>
        <span style="color:var(--primary);">📊 ${L(`Jumlah Keseluruhan SPM: ${tSt.done} / ${tSt.total}`, `Total SPM Bank: ${tSt.done} / ${tSt.total}`)}</span>
      </div>
      <div class="xp-bar-wrap" style="background:var(--border);height:8px;margin-top:6px;">
        <div class="xp-bar-fill" style="width:${pct}%;background:var(--success);"></div>
      </div>
    `;
  }

  function renderMasterBankCardsHtml(ch) {
    const list = getChapBankList(ch.id);
    const kw = mbankSearch.trim().toLowerCase();
    const filtered = kw
      ? list.filter((it) => {
          const rawM = it.mistakes && (it.mistakes[App.lang] || it.mistakes.bm);
          const mistakesText = (Array.isArray(rawM) ? rawM : []).join(' ');
          const hay = `${it.code} ${U.t(it.topic, App.lang)} ${U.t(it.q, App.lang)} ${mistakesText}`.toLowerCase();
          return hay.includes(kw);
        })
      : list;

    if (!filtered.length) {
      return `<div class="card" style="text-align:center;color:var(--text-muted);">${L('Tiada soalan sepadan dengan kata kunci carian anda.', 'No questions match your search filter.')}</div>`;
    }

    const doneMap = state.masterBankDone || {};
    return filtered.map((it) => {
      const key = ch.id + ':' + it.code;
      const isDone = Boolean(doneMap[key]);
      const showM = mbankExpandAll || Boolean(mbankOpenMistake[key]);
      const showS = mbankExpandAll || Boolean(mbankOpenScheme[key]);
      const rawMistakes = it.mistakes && (it.mistakes[App.lang] || it.mistakes.bm);
      const mistakesArr = Array.isArray(rawMistakes) ? rawMistakes : [];

      return `
        <div class="mbank-card ${isDone ? 'mastered' : ''}">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap;">
            <div>
              <span class="spm-badge spm-P1">${L('Soalan', 'Question')} ${it.code}</span>
              <strong style="font-size:0.98rem;">${U.renderMixed(U.t(it.topic, App.lang))}</strong>
            </div>
            <div style="display:flex;align-items:center;gap:6px;">
              ${isDone ? `<span class="spm-badge spm-N1">✅ ${L('Dikuasai', 'Mastered')}</span>` : ''}
              <span style="font-size:0.76rem;font-weight:800;color:var(--primary);">[${it.marks} ${L('Markah', 'Marks')}]</span>
            </div>
          </div>

          <div class="mbank-qbox">${U.renderMixed(U.t(it.q, App.lang))}</div>

          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-sm ${showM ? 'btn-primary' : 'btn-outline'}" data-mbank-mistake="${key}">
              ⚠️ ${showM ? L('Tutup Kesilapan Lazim', 'Hide Common Mistakes') : L('Kesilapan Lazim Murid', 'Common Mistakes')}
            </button>
            <button type="button" class="btn btn-sm ${showS ? 'btn-accent' : 'btn-outline'}" data-mbank-scheme="${key}">
              ✅ ${showS ? L('Tutup Skema Jawapan', 'Hide Marking Scheme') : L('Cara Menjawab & Skema K1/N1', 'Correct Method & K1/N1 Scheme')}
            </button>
            <button type="button" class="btn btn-sm ${isDone ? 'btn-accent' : 'btn-outline'}" data-mbank-done="${key}">
              ${isDone ? `🏅 ${L('Telah Dikuasai ✓', 'Mastered ✓')}` : `🏅 ${L('Faham & Kuasai (+10 XP)', 'Mark Mastered (+10 XP)')}`}
            </button>
          </div>

          ${showM ? `
            <div class="mbank-mistake-panel anim-in">
              <div style="font-weight:800;color:var(--danger);margin-bottom:6px;">
                ⚠️ ${L('Kesilapan Lazim Murid (Elakkan Hilang Markah!):', 'Common Student Mistakes (Avoid Losing Marks!):')}
              </div>
              <ul style="padding-left:18px;display:grid;gap:5px;">
                ${mistakesArr.map((mItem) => `<li>${U.renderMixed(mItem)}</li>`).join('')}
              </ul>
            </div>
          ` : ''}

          ${showS ? `
            <div class="mbank-scheme-panel anim-in">
              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:4px;">
                <strong style="color:var(--accent);">✅ ${L('Cara Menjawab Betul & Skema Pemarkahan SPM:', 'Correct Solution Method & SPM Marking Scheme:')}</strong>
                <span style="font-size:0.73rem;font-weight:700;color:var(--text-muted);">K1 = ${L('Kaedah', 'Method')} • N1 = ${L('Jawapan Tepat', 'Accuracy')}</span>
              </div>
              ${(Array.isArray(it.scheme) ? it.scheme : []).map((st) => {
                if (!st) return '';
                const whyStr = st.why ? U.t(st.why, App.lang).trim() : '';
                return `
                  <div class="mbank-scheme-row">
                    <div class="mbank-scheme-main">
                      <span class="spm-badge spm-${st.badge}">${st.badge}</span>
                      <span>${U.renderMixed(U.t(st, App.lang))}</span>
                    </div>
                    ${whyStr ? `<div class="scheme-why">💡 <strong>${L('Kenapa?', 'Why?')}</strong> ${U.renderMixed(whyStr)}</div>` : ''}
                  </div>
                `;
              }).join('')}
            </div>
          ` : ''}
        </div>
      `;
    }).join('');
  }

  function renderWorkedExampleHtml(ex, exKey) {
    if (!ex) return '';
    const titleStr = ex.title ? U.t(ex.title, App.lang).trim() : '';
    const probStr = ex.problem ? U.t(ex.problem, App.lang).trim() : '';
    const steps = Array.isArray(ex.steps) ? ex.steps : [];
    const trapStr = ex.trap ? U.t(ex.trap, App.lang).trim() : '';
    const revealLimit = exKey && typeof workedRevealState[exKey] === 'number' ? workedRevealState[exKey] : null;
    const isStepMode = revealLimit !== null && steps.length > 1;
    const shownCount = isStepMode ? Math.min(steps.length, Math.max(1, revealLimit)) : steps.length;
    const hasMoreSteps = isStepMode && shownCount < steps.length;

    return `
      <div class="concept-worked" ${exKey ? `data-worked-box="${exKey}"` : ''}>
        <div class="worked-hdr-row">
          <div class="worked-hdr" style="margin-bottom:0;">
            📝 ${titleStr ? U.renderMixed(titleStr) : L('Contoh Terpandu Langkah demi Langkah', 'Step-by-Step Worked Example')}
          </div>
          ${exKey && steps.length > 1 ? `
            <button type="button" class="worked-mode-btn ${isStepMode ? 'active' : ''}" data-worked-stepmode="${exKey}">
              ${isStepMode ? `📄 ${L('Tunjuk Semua Langkah', 'Show All Steps')}` : `🎯 ${L('Mod 1-per-1 (Fokus)', '1-by-1 Focus Mode')}`}
            </button>
          ` : ''}
        </div>
        ${probStr ? `<div class="worked-problem">${U.renderMixed(probStr)}</div>` : ''}
        ${steps.length ? `
          <div class="worked-steps">
            ${steps.map((st, idx) => {
              if (!st) return '';
              const lblStr = st.label ? U.t(st.label, App.lang).trim() : '';
              const texStr = st.tex ? U.t(st.tex, App.lang).trim() : '';
              const whyStr = st.why ? U.t(st.why, App.lang).trim() : '';
              const hiddenCls = isStepMode && idx >= shownCount ? ' step-hidden' : '';
              return `
                <div class="worked-step${hiddenCls}">
                  <div class="worked-step-lbl">
                    <span class="worked-step-num">${L('Langkah', 'Step')} ${idx + 1}</span>
                    <span>${U.renderMixed(lblStr)}</span>
                  </div>
                  ${texStr ? `<div class="worked-tex">${U.renderTex(texStr, true)}</div>` : ''}
                  ${whyStr ? `<div class="worked-why">💡 <strong>${L('Kenapa?', 'Why?')}</strong> ${U.renderMixed(whyStr)}</div>` : ''}
                </div>
              `;
            }).join('')}
          </div>
          ${hasMoreSteps ? `
            <div class="worked-reveal-bar">
              <span style="font-size:0.8rem;font-weight:700;color:var(--primary);">
                🧭 ${L(`Sedang lihat Langkah ${shownCount} / ${steps.length} — Cuba teka langkah seterusnya dulu!`, `Viewing Step ${shownCount} / ${steps.length} — Try predicting the next step first!`)}
              </span>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                <button type="button" class="btn btn-primary btn-sm" data-worked-next="${exKey}">
                  ${L(`Tunjuk Langkah ${shownCount + 1} →`, `Reveal Step ${shownCount + 1} →`)}
                </button>
                <button type="button" class="btn btn-outline btn-sm" data-worked-all="${exKey}">
                  ${L('Tunjuk Semua', 'Show All')}
                </button>
              </div>
            </div>
          ` : ''}
        ` : ''}
        ${trapStr ? `<div class="worked-trap">⚠️ <strong>${L('Perangkap SPM:', 'SPM Trap:')}</strong> ${U.renderMixed(trapStr)}</div>` : ''}
      </div>
    `;
  }

  function renderLearnView(container) {
    const ch = getActiveChapter();
    ensureQuestion();
    const chapBank = getChapBankStats(ch.id);
    const curIdx = App.chapters.findIndex((c) => c.id === ch.id);
    const prevCh = App.chapters[(curIdx - 1 + App.chapters.length) % App.chapters.length];
    const nextCh = App.chapters[(curIdx + 1) % App.chapters.length];
    const f4List = App.chapters.filter((c) => c.form === 4);
    const f5List = App.chapters.filter((c) => c.form === 5);

    const chapSelector = `
      <div class="card" style="padding:12px 14px;margin-bottom:12px;">
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
          <button type="button" class="btn btn-outline btn-sm" data-switch-chap="${prevCh.id}" title="${escapeHtml(U.t(prevCh.title, App.lang))}">◀</button>
          <select id="learn-chap-select" class="chap-select" aria-label="${L('Pilih Bab', 'Select Chapter')}">
            <optgroup label="${L('Tingkatan 4 (Bab 1–10)', 'Form 4 (Chapters 1–10)')}">
              ${f4List.map((c) => `<option value="${c.id}" ${c.id === ch.id ? 'selected' : ''}>${L('T4 Bab', 'F4 Ch')} ${c.num}: ${U.t(c.title, App.lang)}</option>`).join('')}
            </optgroup>
            <optgroup label="${L('Tingkatan 5 (Bab 1–8)', 'Form 5 (Chapters 1–8)')}">
              ${f5List.map((c) => `<option value="${c.id}" ${c.id === ch.id ? 'selected' : ''}>${L('T5 Bab', 'F5 Ch')} ${c.num}: ${U.t(c.title, App.lang)}</option>`).join('')}
            </optgroup>
          </select>
          <button type="button" class="btn btn-outline btn-sm" data-switch-chap="${nextCh.id}" title="${escapeHtml(U.t(nextCh.title, App.lang))}">▶</button>
          <button type="button" class="btn btn-primary btn-sm" style="margin-left:auto;" data-start-tuition-class="${ch.id}">🎯 ${L('Kelas Tuisyen Bab Ini', 'Start Tuition Class')}</button>
        </div>
        <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:8px;align-items:center;">
          <span style="font-size:0.74rem;font-weight:800;color:var(--primary);margin-right:2px;">${L(`T${ch.form}:`, `F${ch.form}:`)}</span>
          ${(ch.form === 4 ? f4List : f5List).map((c) => `
            <button type="button" class="btn btn-sm ${c.id === ch.id ? 'btn-primary' : 'btn-outline'}" style="padding:4px 9px;min-height:30px;font-size:0.76rem;" data-switch-chap="${c.id}">
              ${c.num}
            </button>
          `).join('')}
          <button type="button" class="btn btn-outline btn-sm" style="padding:4px 9px;min-height:30px;font-size:0.74rem;margin-left:auto;" data-switch-chap="${ch.form === 4 ? 'f5-c1' : 'f4-c1'}">
            ⇄ ${ch.form === 4 ? L('Ke T5', 'Go to F5') : L('Ke T4', 'Go to F4')}
          </button>
        </div>
      </div>
    `;

    const tabsHtml = `
      <div class="mode-tabs">
        <button type="button" class="mode-tab ${activeSubTab === 'concept' ? 'active' : ''}" data-subtab="concept">1️⃣ ${L('Faham Asas & Graf', '1. Basics & Visual Lab')}</button>
        <button type="button" class="mode-tab ${activeSubTab === 'bank' ? 'active' : ''}" data-subtab="bank">2️⃣ ${L(`Contoh SPM (${chapBank.total})`, `2. SPM Bank (${chapBank.total})`)}</button>
        <button type="button" class="mode-tab ${activeSubTab === 'solver' ? 'active' : ''}" data-subtab="solver">3️⃣ ${L('Smart Solver', '3. Smart Solver')}</button>
        <button type="button" class="mode-tab ${activeSubTab === 'practice' ? 'active' : ''}" data-subtab="practice">4️⃣ ${L('Latihan TP1–6', '4. Practice TP1–6')}</button>
      </div>
    `;

    let bodyHtml = '';

    if (activeSubTab === 'concept') {
      const lab = App.visualLabs[ch.id];
      const cStats = getChapConceptStats(ch);
      const cPct = cStats.total ? Math.round((cStats.done / cStats.total) * 100) : 0;
      const doneConcepts = state.conceptsDone || {};
      bodyHtml = `
        <div class="card">
          <div style="font-size:0.78rem;font-weight:800;color:var(--primary);">${U.t(ch.code, App.lang)} • ${U.t(ch.spmWeight, App.lang)}</div>
          <h2 style="font-size:1.3rem;margin:2px 0 6px;">${U.t(ch.title, App.lang)}</h2>
          <p style="font-size:0.9rem;color:var(--text-muted);">${U.t(ch.subtitle, App.lang)}</p>
        </div>

        <div class="subtopic-roadmap">
          <div class="roadmap-top">
            <div>
              <div style="font-size:0.74rem;font-weight:800;color:var(--primary);">🗺️ ${L('PETA BELAJAR BAB INI • LOMPAT TERUS KE SUBTOPIK', 'CHAPTER ROADMAP • JUMP TO ANY SUBTOPIC')}</div>
              <div style="font-size:0.84rem;color:var(--text-muted);margin-top:2px;">
                ${L(`Subtopik difahami: <strong>${cStats.done} / ${cStats.total}</strong> (${cPct}%) — tandakan setiap subtopik bila dah faham!`, `Subtopics understood: <strong>${cStats.done} / ${cStats.total}</strong> (${cPct}%) — check off each subtopic as you go!`)}
              </div>
            </div>
            <button type="button" class="btn btn-outline btn-sm" id="btn-roadmap-comfort">
              ${state.comfortMode ? `✅ ${L('Teks Besar: AKTIF', 'Large Text: ON')}` : `🧘 ${L('Teks Besar (A+)', 'Large Text (A+)')}`}
            </button>
          </div>
          <div class="xp-bar-wrap" style="background:var(--border);height:8px;">
            <div class="xp-bar-fill" style="width:${cPct}%;background:var(--success);"></div>
          </div>
          <div class="roadmap-pills">
            ${(ch.concepts || []).map((sec, idx) => {
              const isDone = Boolean(doneConcepts[ch.id + ':' + idx]);
              return `<button type="button" class="roadmap-pill ${isDone ? 'done' : ''}" data-jump-concept="concept-sec-${idx}">${isDone ? '✅' : '📘'} ${U.t(sec.title, App.lang)}</button>`;
            }).join('')}
          </div>
        </div>

        ${App.videoUi ? App.videoUi.renderChapterPlaylistHtml(ch) : ''}

        ${renderTeacherClinicHtml(ch)}

        ${lab ? `
        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap;margin-bottom:4px;">
            <h3 style="font-size:1.05rem;">🔬 ${U.t(lab.title, App.lang)}</h3>
            <button type="button" class="btn btn-outline btn-sm" id="btn-reset-lab" style="padding:4px 10px;min-height:30px;font-size:0.75rem;">🔄 ${L('Set Semula', 'Reset')}</button>
          </div>
          <p style="font-size:0.85rem;color:var(--text-muted);margin-bottom:12px;">${U.t(lab.desc, App.lang)}</p>
          <canvas id="active-lab-canvas" class="lab-canvas"></canvas>
          <div id="lab-readout" style="margin-top:10px;font-size:0.84rem;font-weight:700;color:var(--primary);background:var(--primary-soft);padding:8px 12px;border-radius:10px;"></div>
          <div id="lab-sliders">
            ${lab.controls.map((ctrl) => `
              <div class="slider-row">
                <div style="display:flex;justify-content:space-between;font-size:0.83rem;font-weight:700;">
                  <span>${U.t(ctrl.label, App.lang)}</span>
                  <span id="lbl-val-${ctrl.id}" class="xp-num">${ctrl.default}</span>
                </div>
                <input type="range" data-lab-ctrl="${ctrl.id}" min="${ctrl.min}" max="${ctrl.max}" step="${ctrl.step}" value="${ctrl.default}">
              </div>
            `).join('')}
          </div>
        </div>` : ''}

        ${ch.concepts.map((sec, idx) => {
          const prereqStr = sec.prereq ? U.t(sec.prereq, App.lang).trim() : '';
          const firstStepStr = sec.firstStep ? U.t(sec.firstStep, App.lang).trim() : '';
          const cKey = ch.id + ':' + idx;
          const isUnderstood = Boolean(doneConcepts[cKey]);
          return `
            <div class="card concept-card ${isUnderstood ? 'understood' : ''}" id="concept-sec-${idx}">
              <div class="concept-card-hdr">
                <h3 style="font-size:1.05rem;margin:0;flex:1;">${U.t(sec.title, App.lang)}</h3>
                ${isUnderstood ? `<span class="chap-status-pill chap-status-strong">✅ ${L('Sudah Faham', 'Understood')}</span>` : ''}
              </div>
              ${prereqStr ? `
                <div class="concept-prereq">
                  <div class="concept-callout-hdr">🌱 ${L('Asas & Analogi (Mula Dari Kosong)', 'Start From Basics & Analogy')}</div>
                  <div class="concept-callout-body">${U.renderMixed(prereqStr)}</div>
                </div>
              ` : ''}
              <div class="concept-body">${U.renderMixed(U.t(sec.body, App.lang))}</div>
              ${firstStepStr ? `
                <div class="concept-firststep">
                  <div class="concept-callout-hdr">🧭 ${L('Tak Tahu Mula? Buat Ini Dulu', 'Stuck? Do This First')}</div>
                  <div class="concept-callout-body">${U.renderMixed(firstStepStr)}</div>
                </div>
              ` : ''}
              ${(sec.formulas || []).map((f) => `
                <div class="formula-box">
                  <div style="font-size:0.75rem;font-weight:700;color:var(--text-muted);margin-bottom:4px;">${U.t(f.label, App.lang)}</div>
                  <div>${U.renderTex(U.t(f.tex, App.lang), true)}</div>
                </div>
              `).join('')}
              ${sec.workedExample ? renderWorkedExampleHtml(sec.workedExample, cKey) : ''}
              ${sec.tip ? `<div class="tip-box">💡 <strong>${L('Tip Pintar:', 'Smart Tip:')}</strong> ${U.renderMixed(U.t(sec.tip, App.lang))}</div>` : ''}
              ${App.videoUi ? App.videoUi.renderSubtopicVideosHtml(ch.id, idx) : ''}
              <div class="concept-footer">
                <span style="font-size:0.8rem;color:var(--text-muted);font-weight:600;">
                  ${isUnderstood ? L('Tahniah! Teruskan ke subtopik seterusnya atau cuba latihan.', 'Great job! Move to the next subtopic or try practice.') : L('Faham bahagian ini? Tandakan untuk simpan kemajuan!', 'Got this part? Check it off to save progress!')}
                </span>
                <button type="button" class="btn btn-sm ${isUnderstood ? 'btn-accent' : 'btn-outline'}" data-concept-done="${cKey}">
                  ${isUnderstood ? `✅ ${L('Dah Faham ✓', 'Understood ✓')}` : `✅ ${L('Saya Dah Faham (+10 XP)', 'I Understand This (+10 XP)')}`}
                </button>
              </div>
            </div>
          `;
        }).join('')}

        <div class="card">
          <h3 style="font-size:1.02rem;color:var(--danger);">⚠️ ${L('Radar Perangkap Lazim SPM', 'Common SPM Exam Traps')}</h3>
          ${ch.traps.map((tr) => `
            <div class="trap-box">
              <strong>${U.t(tr.title, App.lang)}:</strong> ${U.renderMixed(U.t(tr.desc, App.lang))}
            </div>
          `).join('')}
          <div style="margin-top:14px;">
            <button type="button" class="btn btn-primary" data-subtab="bank">
              📋 ${L(`Lihat ${chapBank.total} Contoh Soalan SPM, Kesilapan Lazim & Cara Menjawab Betul Bab Ini →`, `View All ${chapBank.total} SPM Exam Examples, Common Mistakes & Marking Schemes →`)}
            </button>
          </div>
        </div>
      `;
    } else if (activeSubTab === 'bank') {
      const safeSearch = escapeHtml(mbankSearch);
      bodyHtml = `
        <div class="card" style="border-color:var(--primary);">
          <div style="font-size:0.76rem;font-weight:800;color:var(--primary);">${U.t(ch.code, App.lang)} • ${L('BANK SOALAN MASTER SPM', 'MASTER SPM QUESTION BANK')}</div>
          <h2 style="font-size:1.22rem;margin:2px 0 6px;">📋 ${U.t(ch.title, App.lang)} — ${L('Contoh Soalan, Kesilapan Lazim & Skema Pemarkahan', 'Exam Questions, Common Mistakes & Marking Scheme')}</h2>
          <p style="font-size:0.86rem;color:var(--text-muted);">
            ${U.renderMixed(L('Cuba fikirkan jalan kerja dahulu, kemudian semak **Kesilapan Lazim Murid** dan **Cara Menjawab Betul (K1 = Kaedah, N1 = Jawapan Tepat)** supaya tidak hilang markah dalam peperiksaan sebenar!', 'Attempt mentally or on paper first, then inspect **Common Student Mistakes** and **Correct Analytical Working (K1 = Method, N1 = Accuracy)** so you never drop marks in the exam!'))}
          </p>
          <div id="mbank-prog-wrap">${renderMasterBankProgHtml(ch)}</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;">
            <input id="mbank-search-inp" type="text" class="math-input" style="flex:1;min-width:200px;padding:9px 12px;font-size:0.9rem;" value="${safeSearch}" placeholder="${L('Cari subtopik atau kata kunci dalam bab ini...', 'Filter by subtopic or keyword...')}">
            <button type="button" class="btn btn-outline btn-sm" id="btn-mbank-expand-all">
              ${mbankExpandAll ? `🙈 ${L('Tutup Semua Huraian', 'Collapse All')}` : `👁️ ${L('Buka Semua Kesilapan & Jawapan', 'Reveal All Mistakes & Schemes')}`}
            </button>
          </div>
        </div>
        <div id="mbank-list-wrap">${renderMasterBankCardsHtml(ch)}</div>
      `;
    } else if (activeSubTab === 'solver') {
      bodyHtml = `
        <div class="card" style="border-color:var(--primary);border-top:5px solid var(--primary);">
          <div style="font-size:0.74rem;font-weight:800;color:var(--primary);margin-bottom:2px;">⚡ ${L('BAHAGIAN A • ENJIN SIMBOLIK BEBAS', 'PART A • FREE-FORM SYMBOLIC ENGINE')}</div>
          <h3 style="font-size:1.08rem;">✨ ${L('Penyelesai Persamaan Bebas (Taip Soalan Sendiri)', 'Free-Form Equation Solver (Type Your Own Problem)')}</h3>
          <p style="font-size:0.84rem;color:var(--text-muted);margin:4px 0 10px;">
            ${L('Taip persamaan linear, serentak 2×2 (;), kuadratik, kalkulus (d/dx, kamiran tentu), nilai mutlak, logaritma, atau jujukan — enjin mengira langkah secara langsung:', 'Type linear, 2×2 simultaneous (;), quadratic, calculus (d/dx, definite integral), modulus, log, or sequence problems — computed live:')}
          </p>
          <div class="intent-chips">
            <button type="button" class="intent-chip" data-sample-eq="3x - 5 = 2x + 7">3x − 5 = 2x + 7</button>
            <button type="button" class="intent-chip" data-sample-eq="2x + y = 7; x - y = 2">2x + y = 7; x − y = 2</button>
            <button type="button" class="intent-chip" data-sample-eq="3x^2 - 11x - 4 = 0">3x² − 11x − 4 = 0</button>
            <button type="button" class="intent-chip" data-sample-eq="d/dx(3x^3 - 5x^2 + 4x)">d/dx(3x³ − 5x² + 4x)</button>
            <button type="button" class="intent-chip" data-sample-eq="int(0, 2, 3x^2 + 1)">∫₀² (3x² + 1) dx</button>
            <button type="button" class="intent-chip" data-sample-eq="int(6x^2 - 4x + 5)">∫(6x² − 4x + 5) dx</button>
            <button type="button" class="intent-chip" data-sample-eq="|3x - 6| = 12">|3x − 6| = 12</button>
            <button type="button" class="intent-chip" data-sample-eq="32, 16, 8">32, 16, 8</button>
          </div>
          <div style="display:flex;gap:8px;margin-top:6px;flex-wrap:wrap;">
            <input id="custom-eq-inp" type="text" class="math-input" style="flex:1;min-width:200px;" placeholder="${L('Contoh: 3x - 5 = 2x + 7 atau 2x + y = 7; x - y = 2', 'e.g. 3x - 5 = 2x + 7 or 2x + y = 7; x - y = 2')}">
            <button type="button" class="btn btn-primary" id="btn-solve-custom-eq">⚡ ${L('Kira Langkah', 'Solve Steps')}</button>
          </div>
          ${customEqResult ? `<div class="step-item anim-in" style="margin-top:12px;white-space:pre-line;">${U.renderMixed(customEqResult)}</div>` : ''}
        </div>

        <div style="display:flex;align-items:center;gap:8px;margin:16px 0 10px;">
          <span class="ai-mode-badge ai-mode-offline">🧮 ${L('BAHAGIAN B • KALKULATOR TEMPLAT BAB', 'PART B • CHAPTER TEMPLATE CALCULATORS')}</span>
          <span style="font-size:0.8rem;color:var(--text-muted);font-weight:600;">${U.t(ch.code, App.lang)}: ${U.t(ch.title, App.lang)}</span>
        </div>

        ${ch.solvers.map((s, idx) => `
          <div class="card" data-solver-card="${idx}">
            <h3 style="font-size:1.06rem;">🧮 ${U.t(s.title, App.lang)}</h3>
            <p style="font-size:0.85rem;color:var(--text-muted);margin-bottom:12px;">${U.t(s.desc, App.lang)}</p>
            <div class="grid-2" style="margin-bottom:12px;">
              ${s.inputs.map((inp) => `
                <div>
                  <label style="font-size:0.78rem;font-weight:700;display:block;margin-bottom:4px;">${U.t(inp.label, App.lang)}</label>
                  <input type="number" step="any" class="math-input solver-inp-${idx}" data-solver-live="${idx}" data-inp-id="${inp.id}" value="${inp.default}">
                </div>
              `).join('')}
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="btn btn-primary" data-run-solver="${idx}">⚡ ${L('Kira & Jana Langkah SPM', 'Compute & Generate SPM Steps')}</button>
              <button type="button" class="btn btn-outline" data-rand-solver="${idx}">🎲 ${L('Cuba Nilai Rawak Baru', 'Try Random Values')}</button>
            </div>
            <div id="solver-out-${idx}" style="margin-top:14px;">
              <div style="font-size:0.84rem;color:var(--text-muted);padding:10px 12px;background:var(--surface-alt);border-radius:10px;border:1px dashed var(--border);">
                👆 ${L('Masukkan sebarang nombor anda di atas atau klik "Cuba Nilai Rawak Baru", kemudian tekan "Kira & Jana Langkah SPM".', 'Enter your own numbers above or click "Try Random Values", then press "Compute & Generate SPM Steps".')}
              </div>
            </div>
          </div>
        `).join('')}
      `;
    } else {
      const q = currentQuestion;
      const gSteps = q.guidedSteps || [];
      const safeVal = escapeHtml(draftAnswer || '');

      bodyHtml = `
        <div class="practice-calm-strip">
          <span>🌱 <strong>${L('Jangan takut salah!', 'Don’t fear mistakes!')}</strong> ${L('Latihan sentiasa bermula di TP1–TP2 (Asas). Naik ke TP3–4 dan TP5–6 apabila sudah yakin!', 'Practice always starts at TP1–TP2 (Basics). Climb to TP3–4 and TP5–6 whenever you feel ready!')}</span>
          <button type="button" class="btn btn-outline btn-sm" data-subtab="concept">📘 ${L('Rujuk Nota Bab Ini', 'Review Chapter Notes')}</button>
        </div>

        <div class="card">
          <div class="tier-staircase" aria-label="${L('Tangga Kemajuan TP1 hingga TP6', 'TP1 to TP6 Progression Staircase')}">
            <span class="staircase-step ${activeTier === 1 ? 'active' : ''}">1. TP1–2 (${L('Asas', 'Basics')})</span>
            <span class="staircase-arrow">→</span>
            <span class="staircase-step ${activeTier === 2 ? 'active' : ''}">2. TP3–4 (${L('Sederhana', 'Medium')})</span>
            <span class="staircase-arrow">→</span>
            <span class="staircase-step ${activeTier === 3 ? 'active' : ''}">3. TP5–6 (${L('KBAT', 'HOTS')})</span>
          </div>

          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button type="button" class="btn btn-sm ${activeTier === 1 ? 'btn-primary' : 'btn-outline'}" data-tier="1">🌱 ${L('Asas (TP1–2)', 'Easy (TP1–2)')}</button>
              <button type="button" class="btn btn-sm ${activeTier === 2 ? 'btn-primary' : 'btn-outline'}" data-tier="2">🔥 ${L('Sederhana (TP3–4)', 'Medium (TP3–4)')}</button>
              <button type="button" class="btn btn-sm ${activeTier === 3 ? 'btn-primary' : 'btn-outline'}" data-tier="3">👑 ${L('KBAT (TP5–6)', 'HOTS (TP5–6)')}</button>
            </div>
            <button type="button" class="btn btn-outline btn-sm" id="btn-new-q">🎲 ${L('Jana Soalan Baru', 'New Random Question')}</button>
          </div>

          <div style="display:flex;justify-content:space-between;font-size:0.76rem;font-weight:800;color:var(--primary);margin-bottom:8px;">
            <span>${q.tpLabel} • ${q.subtopic ? U.t(q.subtopic, App.lang) : ''}</span>
            <span>[${q.marks} ${L('Markah SPM', 'SPM Marks')}]</span>
          </div>

          <div style="font-size:1.03rem;font-weight:600;background:var(--surface-alt);padding:14px;border-radius:12px;border:1px solid var(--border);margin-bottom:14px;">
            ${U.renderMixed(q.prompt)}
          </div>

          <label for="practice-ans-input" style="font-size:0.8rem;font-weight:700;">${L('Jawapan Anda:', 'Your Answer:')}</label>
          ${q.answerType === 'choice' ? `
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin:6px 0 8px;">
              ${['1', '2', '3'].map((optNum) => `
                <button type="button" class="btn btn-sm ${String(draftAnswer).trim() === optNum ? 'btn-primary' : 'btn-outline'}" data-choice-pick="${optNum}">
                  ${L('Pilihan', 'Option')} ${optNum}
                </button>
              `).join('')}
            </div>
          ` : ''}
          <input id="practice-ans-input" type="text" class="math-input" style="margin-top:4px;" value="${safeVal}" placeholder="${q.placeholder ? U.t(q.placeholder, App.lang) : L('Masukkan nilai atau pecahan (cth: 5 atau -3/2)', 'Enter number or fraction (e.g. 5 or -3/2)')}">
          <div class="keypad-row">
            ${[
              { lbl: '−', val: '-' },
              { lbl: '/', val: '/' },
              { lbl: '.', val: '.' },
              { lbl: ',', val: ', ' },
              { lbl: 'π', val: 'π' },
              { lbl: '√(', val: 'sqrt(' }
            ].map((k) => `<button type="button" class="key-chip" data-key-ins="${k.val}">${k.lbl}</button>`).join('')}
            <button type="button" class="key-chip" id="btn-key-clear" title="${L('Padam', 'Clear')}">⌫ ${L('Padam', 'Clear')}</button>
          </div>

          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-primary" id="btn-check-ans">✅ ${L('Semak Jawapan', 'Check Answer')}</button>
            <button type="button" class="btn btn-accent" id="btn-start-guided">🧭 ${L(guidedActive ? 'Tutup Mod Langkah' : 'Bimbing Langkah demi Langkah', guidedActive ? 'Hide Step Guide' : 'Guide Me Step-by-Step')}</button>
            <button type="button" class="btn btn-outline" id="btn-show-sol">📖 ${L(showFullSolution ? 'Sembunyi Skema' : 'Jana Skema Penuh SPM', showFullSolution ? 'Hide Working' : 'Generate Full SPM Working')}</button>
          </div>

          <div id="practice-feedback-box"></div>

          ${guidedActive && gSteps.length ? `
            <div id="guided-box-anchor" class="guided-step-card anim-in">
              ${gSteps.slice(0, guidedIndex).map((doneSt, idx) => `
                <div class="step-done-row">
                  ✅ <strong>${L('Langkah', 'Step')} ${idx + 1}:</strong> ${U.renderMixed(U.t(doneSt.prompt, App.lang))} ➔ <strong>${doneSt.expected}</strong>
                </div>
              `).join('')}

              <div style="font-size:0.8rem;font-weight:800;color:var(--accent);margin-bottom:6px;">
                🧭 ${L(`Bimbingan Interaktif: Langkah ${guidedIndex + 1} daripada ${gSteps.length}`, `Interactive Step ${guidedIndex + 1} of ${gSteps.length}`)}
              </div>
              <div style="font-size:0.93rem;margin-bottom:8px;">${U.renderMixed(U.t(gSteps[guidedIndex].prompt, App.lang))}</div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <input id="guided-step-inp" type="text" class="math-input" style="flex:1;min-width:170px;" placeholder="${L('Kira nilai langkah ini...', 'Enter value for this step...')}">
                <button type="button" class="btn btn-primary" id="btn-verify-step">${L('Semak Langkah', 'Verify Step')}</button>
                <button type="button" class="btn btn-outline btn-sm" id="btn-hint-step">💡 ${L('Petunjuk', 'Hint')}</button>
              </div>
              <div id="guided-step-msg" style="margin-top:8px;font-size:0.86rem;"></div>
            </div>
          ` : ''}

          ${showFullSolution ? `
            <div id="full-sol-anchor" class="anim-in" style="margin-top:14px;">
              <h4 style="margin-bottom:8px;">📋 ${L('Skema Jalan Kerja Dijana Mengikut Soalan Ini', 'Generated SPM Step-by-Step Working')}</h4>
              ${q.steps.map((st) => `
                <div class="step-item anim-in">
                  <div><span class="spm-badge spm-${st.badge}">${st.badge}</span><strong>${U.renderMixed(st.title)}</strong></div>
                  <div style="margin:6px 0;">${U.renderTex(st.tex, true)}</div>
                  <div style="font-size:0.82rem;color:var(--text-muted);">💡 ${U.renderMixed(st.why)}</div>
                </div>
              `).join('')}
            </div>
          ` : ''}

          <div class="coach-panel">
            <div style="font-weight:800;font-size:0.93rem;">🧠 ${L('Sangkut? Beritahu Cikgu Pintar Di Mana Awak Keliru:', 'Stuck? Tell the Smart Coach Where You Are Confused:')}</div>
            <div class="intent-chips">
              <button type="button" class="intent-chip" data-intent-ask="${L('Jana pelan langkah demi langkah', 'Generate step by step plan')}">⚡ ${L('Jana Pelan Langkah', 'Generate Step Plan')}</button>
              <button type="button" class="intent-chip" data-intent-ask="${L('Saya tak tahu nak mula dari mana', 'How do I start?')}">🙋 ${L('Tak tahu nak mula', 'How do I start?')}</button>
              <button type="button" class="intent-chip" data-intent-ask="${L('Rumus mana perlu saya guna?', 'Which formula should I use?')}">📐 ${L('Rumus mana?', 'Which formula?')}</button>
              <button type="button" class="intent-chip" data-intent-ask="${L('Kenapa jawapan saya salah?', 'Why was I wrong?')}">🔍 ${L('Kenapa saya salah?', 'Why was I wrong?')}</button>
              <button type="button" class="intent-chip" data-intent-ask="${L('Terangkan konsep soalan ini', 'Explain the concept behind this')}">💡 ${L('Terangkan konsep', 'Explain concept')}</button>
              ${getClinic(ch.id) ? `<button type="button" class="intent-chip" data-intent-ask="${L('Berikan analogi mudah ingat dan mnemonik klinik cikgu', 'Give me the teacher memory trick and mental model')}">🩺 ${L('Analogi Cikgu', 'Memory Trick')}</button>` : ''}
            </div>
            <div style="display:flex;gap:8px;margin-top:6px;">
              <input id="intent-free-inp" type="text" class="math-input" style="background:var(--surface);" placeholder="${L('Taip masalah awak (cth: jana step / keliru tanda negatif)...', 'Type what you need (e.g. show steps / confused about sign)...')}">
              <button type="button" class="btn btn-primary" id="btn-ask-intent">${L('Tanya', 'Ask')}</button>
            </div>
            ${coachOutput ? `
              <div id="coach-reply-anchor" class="anim-in" style="margin-top:10px;background:var(--surface);border-radius:12px;padding:12px;border-left:4px solid var(--primary);">
                <div style="font-size:0.74rem;font-weight:800;color:var(--primary);margin-bottom:4px;">${coachOutput.tag}</div>
                <div style="font-size:0.89rem;white-space:pre-line;">${U.renderMixed(coachOutput.reply)}</div>
              </div>
            ` : ''}
          </div>
        </div>
      `;
    }

    let nextBarHtml = '';
    if (activeSubTab === 'concept') {
      nextBarHtml = `
        <div class="learn-next-bar">
          <div class="learn-next-text">🧭 ${L('Selesai baca asas & graf? Langkah 2: Lihat 10 Contoh Soalan SPM + Skema K1/N1.', 'Finished basics & visual lab? Step 2: Check 10 SPM Exam Questions + K1/N1 schemes.')}</div>
          <button type="button" class="btn btn-secondary btn-sm" data-subtab="bank">2️⃣ ${L('Ke Contoh SPM →', 'Go to SPM Bank →')}</button>
        </div>`;
    } else if (activeSubTab === 'bank') {
      nextBarHtml = `
        <div class="learn-next-bar">
          <div class="learn-next-text">🧭 ${L('Dah faham cara jawab? Langkah 3: Uji persamaan sendiri di Smart Solver.', 'Got the marking scheme? Step 3: Test your own equations in Smart Solver.')}</div>
          <button type="button" class="btn btn-secondary btn-sm" data-subtab="solver">3️⃣ ${L('Ke Smart Solver →', 'Go to Smart Solver →')}</button>
        </div>`;
    } else if (activeSubTab === 'solver') {
      nextBarHtml = `
        <div class="learn-next-bar">
          <div class="learn-next-text">🧭 ${L('Sedia cuba sendiri? Langkah 4: Latihan TP1–TP6 berpandu.', 'Ready to try solo? Step 4: Guided TP1–TP6 Practice.')}</div>
          <button type="button" class="btn btn-secondary btn-sm" data-subtab="practice">4️⃣ ${L('Ke Latihan TP1–6 →', 'Go to Practice TP1–6 →')}</button>
        </div>`;
    } else {
      nextBarHtml = `
        <div class="learn-next-bar">
          <div class="learn-next-text">🎮 ${L('Mantap! Kukuhkan refleks dengan 7 Games Interaktif (77 Level).', 'Awesome! Lock in your instincts with 7 Interactive Games (77 Levels).')}</div>
          <button type="button" class="btn btn-secondary btn-sm" data-nav="games">🎮 ${L('Main 7 Games →', 'Play 7 Games →')}</button>
        </div>`;
    }

    container.innerHTML = chapSelector + tabsHtml + bodyHtml + nextBarHtml;
    if (activeSubTab === 'concept') initActiveLab(ch.id);
  }

  function initActiveLab(chapId) {
    const lab = App.visualLabs[chapId];
    const canvas = document.getElementById('active-lab-canvas');
    if (!lab || !canvas) return;

    const getVals = () => {
      const vals = {};
      document.querySelectorAll('[data-lab-ctrl]').forEach((el) => {
        vals[el.getAttribute('data-lab-ctrl')] = parseFloat(el.value);
      });
      return vals;
    };

    const draw = () => {
      const vals = getVals();
      const info = lab.render(canvas, vals, App.lang, state.theme === 'dark');
      const ro = document.getElementById('lab-readout');
      if (ro) ro.textContent = info;
    };

    draw();
    document.querySelectorAll('[data-lab-ctrl]').forEach((el) => {
      el.addEventListener('input', () => {
        const id = el.getAttribute('data-lab-ctrl');
        const lbl = document.getElementById('lbl-val-' + id);
        if (lbl) lbl.textContent = el.value;
        if (!state.quests.lab) {
          state.quests.lab = true;
          awardXP(30);
        }
        draw();
      });
    });
  }

  function runSolverCard(ch, idx, isRandom = false) {
    const solver = ch.solvers[idx];
    const outEl = document.getElementById('solver-out-' + idx);
    if (!solver || !outEl) return;
    outEl.dataset.opened = '1';
    solverRunCount++;
    const vals = {};
    const pairs = [];
    document.querySelectorAll('.solver-inp-' + idx).forEach((inp) => {
      const k = inp.getAttribute('data-inp-id');
      vals[k] = inp.value;
      pairs.push(`${k}=${inp.value}`);
    });
    const res = solver.solve(vals, App.lang);
    const badgePrefix = isRandom
      ? `🎲 ${L('SET RAWAK BARU DIJANA', 'NEW RANDOM VALUES GENERATED')} (#${solverRunCount})`
      : `⚡ ${L('DIKIRA SECARA DINAMIK', 'COMPUTED LIVE')} (#${solverRunCount})`;

    outEl.innerHTML = '';
    void outEl.offsetWidth;
    outEl.innerHTML = `
      <div class="anim-in">
        <div class="formula-box" style="margin-bottom:12px;border-left-color:var(--success);">
          <div style="font-size:0.75rem;font-weight:800;color:var(--accent);margin-bottom:4px;">
            ${badgePrefix} • <span style="color:var(--primary);">[${escapeHtml(pairs.join(', '))}]</span>
          </div>
          <div>${U.renderTex(res.problemTex, true)}</div>
        </div>
        ${res.steps.map((st) => `
          <div class="step-item anim-in">
            <div><span class="spm-badge spm-${st.badge}">${st.badge}</span><strong>${U.renderMixed(st.title)}</strong></div>
            <div style="margin:6px 0;">${U.renderTex(st.tex, true)}</div>
            <div style="font-size:0.82rem;color:var(--text-muted);">💡 ${U.renderMixed(st.why)}</div>
          </div>
        `).join('')}
        <div class="tip-box" style="border-color:var(--success);background:var(--accent-soft);">
          <strong>🎯 ${L('Jawapan Akhir:', 'Final Result:')}</strong> ${U.renderTex(res.finalTex, false)}
        </div>
        ${res.trapWarning ? `<div class="trap-box">⚠️ ${U.renderMixed(res.trapWarning)}</div>` : ''}
      </div>
    `;
  }

  function pickDifferent(prevStr, genFn) {
    let candidate = genFn();
    for (let tries = 0; tries < 15 && String(candidate) === String(prevStr); tries++) {
      candidate = genFn();
    }
    return candidate;
  }

  function randomizeSolverInputs(ch, idx) {
    const solver = ch.solvers[idx];
    if (!solver) return;
    const inputs = Array.from(document.querySelectorAll('.solver-inp-' + idx));

    inputs.forEach((inp) => {
      const id = inp.getAttribute('data-inp-id');
      const prev = inp.value;
      const nextVal = pickDifferent(prev, () => {
        if (id === 'mode') return U.pick([1, 2]);
        if (id === 'quad') return U.pick([1, 2, 3, 4]);
        if (id === 'dr') return U.pick([0.25, 0.5, 1.5, 2, 3, -2]);
        if (id === 'theta') return U.pick([0.6, 0.9, 1.2, 1.5, 1.8, 2.2, 2.5]);
        if (id === 'n' || id === 'm') return U.randInt(4, 10);
        if (id === 'r' && solver.id === 'perm-comb-solver') return U.randInt(1, 4);
        if (id === 'r' || id === 'sd' || id === 'T') return U.randInt(3, 12);
        if (id === 'A') return U.pick([30, 40, 45, 60, 75, 110]);
        if (id === 'opp') return U.pick([3, 4, 5, 7]);
        if (id === 'hyp') return U.pick([8, 10, 12, 13, 15]);
        if (id === 'mu') return U.pick([45, 50, 60, 70, 80, 100]);
        if (id === 'S') return U.pick([35, 45, 50, 60, 70]);
        if (id === 'M') return U.pick([70, 80, 90, 105, 120]);
        if (/^i\d/.test(id)) return U.randInt(105, 155);
        if (/^w\d/.test(id)) return U.randInt(1, 8);
        if (id === 'b' && solver.id === 'surd-rationalizer') return U.pick([2, 3, 5, 6, 7, 10]);
        if (id === 'a' && solver.id === 'log-base-solver') return U.pick([2, 3, 4, 5, 10]);
        if (id === 'b' && solver.id === 'log-base-solver') return U.pick([8, 16, 25, 27, 64, 81, 125]);
        if (solver.id === 'sas-triangle-solver') return U.randInt(5, 15);
        if (solver.id === 'lp-vertex-optimizer' && (id === 'p' || id === 'q')) return U.pick([15, 20, 25, 30, 35, 40, 50]);
        return U.randInt(-6, 10, true);
      });
      inp.value = nextVal;
      inp.classList.remove('inp-flash');
      void inp.offsetWidth;
      inp.classList.add('inp-flash');
    });

    if (solver.id === 'binomial-normal-solver') {
      const muEl = inputs.find((el) => el.getAttribute('data-inp-id') === 'mu');
      const sdEl = inputs.find((el) => el.getAttribute('data-inp-id') === 'sd');
      const xEl = inputs.find((el) => el.getAttribute('data-inp-id') === 'x');
      if (muEl && sdEl && xEl) {
        const mu = Number(muEl.value) || 60;
        const sd = Number(sdEl.value) || 5;
        xEl.value = pickDifferent(xEl.value, () => U.round(mu + U.pick([-1.8, -1.2, -0.6, 0.5, 0.8, 1.25, 1.5, 2.0]) * sd, 1));
      }
    }

    runSolverCard(ch, idx, true);
  }

  function clearBlitzTimers() {
    if (blitzTimer) { clearInterval(blitzTimer); blitzTimer = null; }
    if (blitzAdvanceTimeout) { clearTimeout(blitzAdvanceTimeout); blitzAdvanceTimeout = null; }
  }

  function startQuizSession(mode) {
    clearBlitzTimers();
    blitzDeck = App.blitzBank.map((_, i) => i);
    for (let i = blitzDeck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [blitzDeck[i], blitzDeck[j]] = [blitzDeck[j], blitzDeck[i]];
    }
    blitzState = {
      mode: mode === 'study' ? 'study' : 'blitz',
      active: true,
      finished: false,
      timeLeft: 60,
      score: 0,
      correctCount: 0,
      answeredCount: 0,
      streak: 0,
      idx: 0,
      lockedChoice: null,
      missedItems: []
    };
    renderMain();
    if (blitzState.mode === 'blitz') {
      blitzTimer = setInterval(() => {
        if (blitzState.lockedChoice !== null) return;
        blitzState.timeLeft--;
        if (blitzState.timeLeft <= 0) {
          finishBlitzRound();
          return;
        }
        if (currentView === 'blitz') {
          const timerEl = document.getElementById('blitz-timer-val');
          if (timerEl) {
            timerEl.textContent = `⏱️ ${blitzState.timeLeft}s`;
            if (blitzState.timeLeft <= 10) {
              timerEl.style.color = 'var(--danger)';
              timerEl.style.fontSize = '1.08rem';
            }
          }
        }
      }, 1000);
    }
  }

  function finishBlitzRound() {
    clearBlitzTimers();
    blitzState.active = false;
    blitzState.finished = true;
    blitzState.lockedChoice = null;
    if (blitzState.mode === 'blitz' && blitzState.score > (state.highBlitz || 0)) {
      state.highBlitz = blitzState.score;
    }
    if (blitzState.score > 0) {
      awardXP(blitzState.score);
      G.fireConfetti();
    } else {
      G.saveState(state);
    }
    if (currentView === 'blitz') renderMain();
  }

  function renderBlitzView(container) {
    if (!blitzState.active && blitzState.finished) {
      const acc = blitzState.answeredCount ? Math.round((blitzState.correctCount / blitzState.answeredCount) * 100) : 0;
      const isStudy = blitzState.mode === 'study';
      const missed = Array.isArray(blitzState.missedItems) ? blitzState.missedItems : [];

      container.innerHTML = `
        <div class="card anim-in" style="text-align:center;padding:26px 18px;">
          <div style="font-size:2.6rem;">${isStudy ? '📘' : '🏆'}</div>
          <h2 style="margin:8px 0;">${isStudy ? L('Sesi Belajar Santai Selesai!', 'Study Quiz Complete!') : L('Pusingan Kilat Selesai!', 'Blitz Round Complete!')}</h2>
          <p style="color:var(--text-muted);margin-bottom:14px;" class="xp-num">
            ${L(`Ketepatan anda: ${blitzState.correctCount} / ${blitzState.answeredCount} betul (${acc}%)`, `Your accuracy: ${blitzState.correctCount} / ${blitzState.answeredCount} correct (${acc}%)`)}
          </p>
          <div class="grid-2" style="max-width:460px;margin:0 auto 18px;text-align:center;">
            <div class="step-item" style="margin-bottom:0;">
              <div style="font-size:0.76rem;color:var(--text-muted);font-weight:700;">${L('XP Diperoleh', 'XP Earned')}</div>
              <div class="xp-num" style="font-size:1.35rem;font-weight:800;color:var(--accent);">+${blitzState.score} XP</div>
            </div>
            <div class="step-item" style="margin-bottom:0;">
              <div style="font-size:0.76rem;color:var(--text-muted);font-weight:700;">${L('Rekod Kilat Tertinggi', 'Best Blitz Score')}</div>
              <div class="xp-num" style="font-size:1.35rem;font-weight:800;color:var(--primary);">${state.highBlitz || 0}</div>
            </div>
          </div>

          ${missed.length ? `
            <div style="margin-top:16px;text-align:left;max-width:680px;margin-left:auto;margin-right:auto;">
              <h3 style="font-size:0.98rem;color:var(--danger);margin-bottom:8px;">
                🔍 ${L(`Semakan Soalan Terlepas (${missed.length})`, `Missed-Questions Explanation Review (${missed.length})`)}
              </h3>
              <div class="quiz-missed-list">
                ${missed.map((m) => {
                  const opts = (m.item.options && (m.item.options[App.lang] || m.item.options.bm)) || [];
                  const explain = m.item.explain ? U.t(m.item.explain, App.lang) : '';
                  return `
                    <div class="quiz-missed-item">
                      <div style="font-weight:700;margin-bottom:4px;">${U.renderMixed(U.t(m.item.q, App.lang))}</div>
                      <div style="font-size:0.82rem;color:var(--danger);">${L('Jawapan anda:', 'Your pick:')} ${U.renderMixed(opts[m.chosen] || '—')}</div>
                      <div style="font-size:0.82rem;color:var(--accent);font-weight:700;">${L('Jawapan betul:', 'Correct answer:')} ${U.renderMixed(opts[m.item.ans] || '—')}</div>
                      ${explain ? `<div style="font-size:0.82rem;color:var(--text-muted);margin-top:4px;">💡 ${U.renderMixed(explain)}</div>` : ''}
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          ` : `
            <div class="tip-box" style="max-width:460px;margin:0 auto 14px;background:var(--accent-soft);border-color:var(--success);">
              🎉 ${L('Hebat! Tiada soalan terlepas dalam sesi ini.', 'Awesome! Zero missed questions in this session.')}
            </div>
          `}

          <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin-top:16px;">
            <button type="button" class="btn btn-secondary" id="btn-start-study-quiz">📘 ${L('Mod Belajar Santai', 'Untimed Study Mode')}</button>
            <button type="button" class="btn btn-primary" id="btn-start-blitz">⚡ ${L('Main Kilat 60s', 'Play 60s Blitz')}</button>
            <button type="button" class="btn btn-outline" data-nav="learn">← ${L('Kembali ke Belajar', 'Back to Learn')}</button>
          </div>
        </div>
      `;
      return;
    }

    if (activeTuitionMode === 'exam' && App.examSim) {
      App.examSim.renderSessionView(container, state, App.lang);
      return;
    }

    if (!blitzState.active) {
      const examArenaHtml = App.examSim && typeof App.examSim.renderArenaCardHtml === 'function'
        ? App.examSim.renderArenaCardHtml(state, App.lang)
        : '';
      container.innerHTML = `
        <div class="card" style="text-align:center;padding:24px 18px;">
          <div style="font-size:2.4rem;">⚡</div>
          <h2 style="margin:6px 0;">${L('Kuiz Konsep KSSM (22 Soalan T4 & T5)', 'KSSM Concept Quiz (22 F4 & F5 Items)')}</h2>
          <p style="color:var(--text-muted);max-width:520px;margin:0 auto 10px;">
            ${L('Pilih gaya belajar yang selesa untuk anda! Tiada penalti markah negatif dalam mana-mana mod.', 'Pick the pace that suits you best! Zero negative marks in either mode.')}
          </p>
          <div class="xp-num" style="font-weight:800;margin-bottom:10px;color:var(--primary);">🏆 ${L('Rekod Kilat Tertinggi:', 'Best Blitz Score:')} ${state.highBlitz || 0}</div>

          <div class="quiz-mode-grid">
            <div class="quiz-mode-card is-study">
              <div>
                <div style="font-size:0.74rem;font-weight:800;color:var(--secondary);margin-bottom:4px;">🧘 ${L('TANPA MASA • TIADA TEKANAN', 'UNTIMED • ZERO STRESS')}</div>
                <h3 style="font-size:1.05rem;margin-bottom:4px;">📘 ${L('Mod Belajar Santai — Tanpa Masa', 'Untimed Study Mode')}</h3>
                <p style="font-size:0.84rem;color:var(--text-muted);">
                  ${L('Jawab mengikut kadar sendiri, baca penerangan penuh selepas setiap soalan, dan tekan Seterusnya bila dah sedia. +10 XP setiap jawapan betul!', 'Answer at your own pace, read the full explanation after every item, and press Next when ready. +10 XP per correct answer!')}
                </p>
              </div>
              <button type="button" class="btn btn-secondary" id="btn-start-study-quiz">📘 ${L('Mula Mod Belajar Santai', 'Start Study Mode')}</button>
            </div>

            <div class="quiz-mode-card is-blitz">
              <div>
                <div style="font-size:0.74rem;font-weight:800;color:var(--primary);margin-bottom:4px;">⏱️ ${L('CABARAN 60 SAAT • SIFAR PENALTI', '60-SECOND CHALLENGE • ZERO PENALTY')}</div>
                <h3 style="font-size:1.05rem;margin-bottom:4px;">⚡ ${L('Mod Kilat 60 Saat', '60s Concept Blitz')}</h3>
                <p style="font-size:0.84rem;color:var(--text-muted);">
                  ${L('Uji refleks formula dalam 60 saat! Jawapan betul beri +15 XP, jawapan salah tiada tolak markah + semakan penerangan penuh di akhir pusingan.', 'Test formula recall in 60 seconds! Right answers earn +15 XP, wrong picks never subtract score, plus full missed-question explanations at the end.')}
                </p>
              </div>
              <button type="button" class="btn btn-primary" id="btn-start-blitz">🚀 ${L('Mula Kuiz Kilat 60s!', 'Start 60s Blitz!')}</button>
            </div>
          </div>
        </div>
        ${examArenaHtml}
      `;
      return;
    }

    const qBankIdx = blitzDeck.length ? blitzDeck[blitzState.idx % blitzDeck.length] : (blitzState.idx % App.blitzBank.length);
    const item = App.blitzBank[qBankIdx];
    const opts = App.lang === 'bm' ? item.options.bm : item.options.en;
    const locked = blitzState.lockedChoice;
    const isStudy = blitzState.mode === 'study';
    const explainTxt = item.explain ? U.t(item.explain, App.lang) : '';

    container.innerHTML = `
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;font-weight:800;margin-bottom:14px;">
          ${isStudy
            ? `<span style="color:var(--secondary);font-size:0.95rem;" class="xp-num">🧘 ${L(`Belajar Santai • Soalan ${blitzState.idx + 1}`, `Study Mode • Q${blitzState.idx + 1}`)}</span>`
            : `<span id="blitz-timer-val" style="color:var(--danger);font-size:${blitzState.timeLeft <= 10 ? '1.08rem' : '1rem'};" class="xp-num">⏱️ ${blitzState.timeLeft}s</span>`}
          <span style="color:var(--accent);" class="xp-num">⭐ ${L('Skor:', 'Score:')} ${blitzState.score} ${blitzState.streak >= 2 ? `• 🔥 x${blitzState.streak}` : ''}</span>
          <button type="button" class="btn btn-outline btn-sm" id="btn-end-blitz">⏹️ ${L('Tamat & Simpan', 'Finish & Save')}</button>
        </div>
        <h3 style="font-size:1.08rem;margin-bottom:16px;">${U.renderMixed(U.t(item.q, App.lang))}</h3>
        <div style="display:grid;gap:10px;">
          ${opts.map((opt, i) => {
            let cls = 'btn btn-outline blitz-opt';
            let icon = '';
            if (locked !== null) {
              if (i === item.ans) { cls += ' blitz-correct'; icon = '✅'; }
              else if (i === locked) { cls += ' blitz-wrong'; icon = '❌'; }
            }
            return `<button type="button" class="${cls}" data-blitz-opt="${i}"><span>${U.renderMixed(opt)}</span><span>${icon}</span></button>`;
          }).join('')}
        </div>
        ${locked !== null ? `
          <div class="quiz-explain-card anim-in" style="${locked !== item.ans ? 'border-color:var(--danger);border-left-color:var(--danger);background:var(--danger-soft);' : ''}">
            <div style="font-weight:800;color:${locked === item.ans ? 'var(--accent)' : 'var(--danger)'};margin-bottom:4px;">
              ${locked === item.ans
                ? `🎉 ${L(`Tepat sekali! +${isStudy ? 10 : 15} XP`, `Spot on! +${isStudy ? 10 : 15} XP`)}`
                : `💡 ${L(`Kurang tepat (tiada tolak markah!). Jawapan betul: ${opts[item.ans]}`, `Not quite (zero penalty!). Right answer: ${opts[item.ans]}`)}`}
            </div>
            ${explainTxt ? `<div style="font-size:0.86rem;color:var(--text);">${U.renderMixed(explainTxt)}</div>` : ''}
            ${isStudy ? `
              <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap;">
                <button type="button" class="btn btn-secondary btn-sm" id="btn-study-next">${L('Soalan Seterusnya →', 'Next Question →')}</button>
              </div>
            ` : ''}
          </div>
        ` : ''}
      </div>
    `;
  }

  function renderTutorView(container) {
    const ch = getActiveChapter();
    if (tutorMessages.length === 0) {
      tutorMessages.push({
        role: 'bot',
        text: L(
          `Hai! Saya **Cikgu Pintar AddMath** awak 👋\nTaip sebarang persamaan seperti \`3x - 5 = 2x + 7\`, \`2x + y = 7; x - y = 2\`, \`2x^2 - 7x + 3 = 0\`, \`d/dx(3x^3 - 5x^2 + 4x)\`, \`int(0, 2, 3x^2 + 1)\`, \`|2x - 4| = 10\`, atau jujukan \`18, 6, 2\` untuk langkah kiraan langsung!`,
          `Hi! I'm your **Smart AddMath Coach** 👋\nType any equation like \`3x - 5 = 2x + 7\`, \`2x + y = 7; x - y = 2\`, \`2x^2 - 7x + 3 = 0\`, \`d/dx(3x^3 - 5x^2 + 4x)\`, \`int(0, 2, 3x^2 + 1)\`, \`|2x - 4| = 10\`, or sequence \`18, 6, 2\` for live steps!`
        )
      });
    }

    let hasKey = false;
    try { hasKey = Boolean(localStorage.getItem('addmath_gemini_key')); } catch (e) {}
    container.innerHTML = `
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:8px;flex-wrap:wrap;gap:8px;">
          <div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">
              <h3 style="font-size:1.08rem;">🧠 ${L('Cikgu AI AddMath', 'Smart AddMath Coach')}</h3>
              <span class="ai-mode-badge ${hasKey ? 'ai-mode-online' : 'ai-mode-offline'}">
                ${hasKey ? `🟢 ${L('AI Gemini Aktif', 'Gemini AI Active')}` : `⚙️ ${L('Luar Talian: Enjin Simbolik & Bank KSSM', 'Offline: Symbolic Engine & KSSM Bank')}`}
              </span>
            </div>
            <div style="font-size:0.76rem;color:var(--text-muted);">${L('Bab Dipilih:', 'Active Topic:')} ${U.t(ch.title, App.lang)}</div>
          </div>
          <button type="button" class="btn btn-outline btn-sm" id="btn-config-key">🔑 ${hasKey ? L('Urus Kunci Gemini API', 'Manage Gemini Key') : L('Sambung Gemini API (Pilihan)', 'Optional Gemini Key')}</button>
        </div>

        <div class="privacy-note-box">
          🔒 <strong>${L('Nota Privasi & Ibu Bapa:', 'Parent & Privacy Notice:')}</strong>
          ${L(
            'Tanpa kunci API, Cikgu AI beroperasi 100% secara luar talian menggunakan Enjin Simbolik & Bank KSSM (tiada data pelajar dihantar ke mana-mana pelayan). Jika ibu bapa/guru memasukkan kunci Gemini API sendiri, kunci disimpan secara tempatan di pelayar peranti ini sahaja dan hanya digunakan bila anda menghantar soalan.',
            'Without an API key, the Coach runs 100% offline using our built-in Symbolic Engine & KSSM Bank (zero student data leaves your device). If a parent or teacher adds a Gemini API key, it is stored only in this browser and used solely when sending questions.'
          )}
        </div>

        <div id="tutor-stream" class="chat-stream" style="margin-top:10px;">
          ${tutorMessages.map((m) => `<div class="msg-bubble ${m.role === 'user' ? 'msg-user' : 'msg-bot'}">${U.renderMixed(m.text)}</div>`).join('')}
        </div>

        <div class="intent-chips" style="margin-top:10px;">
          ${getClinic(ch.id) ? `<button type="button" class="intent-chip" data-tutor-chip="${L('Berikan analogi mudah ingat dan kata kunci peperiksaan bab ini', 'Give me the mental models and exam-phrase decoder for this chapter')}">🩺 ${L('Klinik & Analogi Cikgu', 'Teacher Clinic & Tricks')}</button>` : ''}
          <button type="button" class="intent-chip" data-tutor-chip="${L('Apakah kesilapan lazim dan contoh soalan SPM bab ini?', 'What are the common mistakes and SPM examples for this chapter?')}">⚠️ ${L('Kesilapan Lazim & Skema SPM', 'Common Mistakes & SPM Scheme')}</button>
          <button type="button" class="intent-chip" data-tutor-chip="3x - 5 = 2x + 7">3x − 5 = 2x + 7</button>
          <button type="button" class="intent-chip" data-tutor-chip="2x + y = 7; x - y = 2">2x + y = 7; x − y = 2</button>
          <button type="button" class="intent-chip" data-tutor-chip="int(0, 2, 3x^2 + 1)">∫₀² (3x² + 1) dx</button>
          <button type="button" class="intent-chip" data-tutor-chip="d/dx(3x^3 - 5x^2 + 4x)">d/dx(3x³ − 5x² + 4x)</button>
        </div>

        <div style="display:flex;gap:8px;margin-top:8px;">
          <input id="tutor-inp" type="text" class="math-input" placeholder="${L('Taip persamaan atau persoalan konsep...', 'Type an equation or concept question...')}">
          <button type="button" class="btn btn-primary" id="btn-send-tutor">${L('Hantar', 'Send')}</button>
        </div>
      </div>
    `;
    const stream = document.getElementById('tutor-stream');
    if (stream) stream.scrollTop = stream.scrollHeight;
  }

  function renderVaultChaptersHtml() {
    const kw = vaultSearch.trim().toLowerCase();
    const list = kw
      ? App.chapters.filter((c) => {
          const hay = `${U.t(c.code, App.lang)} ${U.t(c.title, App.lang)} ${(c.concepts || []).flatMap((s) => s.formulas || []).map((f) => U.t(f.label, App.lang) + ' ' + U.t(f.tex, App.lang)).join(' ')}`.toLowerCase();
          return hay.includes(kw);
        })
      : App.chapters;

    if (!list.length) {
      return `<div style="text-align:center;color:var(--text-muted);padding:14px;">${L('Tiada rumus sepadan dengan kata kunci carian anda.', 'No formulas match your search query.')}</div>`;
    }

    return list.map((c) => `
      <div style="margin-bottom:16px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">
          <div style="font-weight:800;color:var(--primary);">${U.t(c.code, App.lang)} — ${U.t(c.title, App.lang)}</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            ${getClinic(c.id) && getClinic(c.id).poster ? `
              <button type="button" class="btn btn-outline btn-sm" style="padding:3px 9px;min-height:28px;font-size:0.73rem;" data-open-poster="${c.id}">
                🖼️ ${L('Poster Visual', 'Visual Poster')}
              </button>
            ` : ''}
            <button type="button" class="btn btn-outline btn-sm" style="padding:3px 9px;min-height:28px;font-size:0.73rem;" data-open-chap="${c.id}">
              📘 ${L('Buka Bab', 'Open Chapter')}
            </button>
          </div>
        </div>
        ${(c.concepts || []).flatMap((s) => s.formulas || []).map((f) => `
          <div class="formula-box">
            <small style="color:var(--text-muted);font-weight:700;">${U.t(f.label, App.lang)}</small>
            <div>${U.renderTex(U.t(f.tex, App.lang), true)}</div>
          </div>
        `).join('')}
      </div>
    `).join('');
  }

  function renderProfileView(container) {
    ensureExtendedState();
    const r = state.radar || { P: 0, K: 0, J: 0, ok: 0 };
    const p = state.profile;
    const totalBank = getTotalBankStats();
    const gStats = getGamesStatsSafe();
    const avgMastery = App.chapters.length
      ? Math.round(App.chapters.reduce((sum, c) => sum + (state.mastery[c.id] || 0), 0) / App.chapters.length)
      : 0;
    const posterChecksDoneCount = Object.values(state.posterChecksDone || {}).filter(Boolean).length;
    const safeVault = escapeHtml(vaultSearch);
    const dskp = (App.onboarding && App.onboarding.dskpInfo) || null;

    const topErrorChaps = Object.keys(state.chapterErrors || {})
      .map((cid) => {
        const err = state.chapterErrors[cid] || { P: 0, K: 0, J: 0 };
        const total = (err.P || 0) + (err.K || 0) + (err.J || 0);
        return { cid, err, total };
      })
      .filter((x) => x.total > 0)
      .sort((a, b) => b.total - a.total)
      .slice(0, 4);

    container.innerHTML = `
      <div class="card report-card">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
          <div>
            <div style="font-size:0.74rem;font-weight:800;color:var(--primary);">📄 ${L('LAPORAN IBU BAPA & GURU', 'PARENT & TEACHER REPORT')}</div>
            <h3 style="font-size:1.12rem;margin-top:2px;">
              ${escapeHtml(p.name || L('Pelajar AddMath Mudah', 'AddMath Mudah Student'))} • ${L(`Tingkatan ${p.form} • Sasaran ${p.targetGrade}`, `Form ${p.form} • Target ${p.targetGrade}`)}
            </h3>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-primary btn-sm" id="btn-print-report">🖨️ ${L('Cetak Laporan', 'Print Report')}</button>
            <button type="button" class="btn btn-secondary btn-sm" id="btn-copy-report">📋 ${L('Salin Ringkasan WhatsApp', 'Copy WhatsApp Summary')}</button>
          </div>
        </div>
        ${reportCopyMsg ? `<div class="tip-box" style="margin-top:4px;margin-bottom:8px;background:var(--accent-soft);border-color:var(--success);">${escapeHtml(reportCopyMsg)}</div>` : ''}

        <div class="report-summary-grid">
          <div class="game-stat-tile">
            <div class="game-stat-num">${avgMastery}%</div>
            <div class="game-stat-lbl">${L('Purata 18 Bab', 'Avg 18 Chapters')}</div>
          </div>
          <div class="game-stat-tile">
            <div class="game-stat-num">${state.solvedCount || 0}</div>
            <div class="game-stat-lbl">${L('Latihan Betul', 'Practice Solved')}</div>
          </div>
          <div class="game-stat-tile">
            <div class="game-stat-num">${totalBank.done}/${totalBank.total}</div>
            <div class="game-stat-lbl">${L('Bank SPM', 'SPM Bank')}</div>
          </div>
          <div class="game-stat-tile">
            <div class="game-stat-num">${gStats.earnedStars}/${gStats.totalStars} ★</div>
            <div class="game-stat-lbl">${L('7 Games', '7 Games')}</div>
          </div>
        </div>

        <div class="step-item" style="margin-bottom:0;">
          <strong>🖼️ ${L('Semakan Poster Aktif:', 'Poster Quick-Checks:')}</strong> <span class="xp-num">${posterChecksDoneCount}/18</span> •
          <strong>🧭 ${L('Diagnostik:', 'Diagnostic:')}</strong> <span class="xp-num">${p.diagnosticDone && p.diagnosticScore !== null ? `${p.diagnosticScore}/6` : L('Belum diambil', 'Not taken yet')}</span>
        </div>

        ${(() => {
          if (App.onboarding && typeof App.onboarding.getParentRadarAdvice === 'function') {
            const adv = App.onboarding.getParentRadarAdvice(r, App.lang);
            if (adv && (adv.headline || adv.action)) {
              return `
                <div class="parent-advice-box">
                  <div class="parent-advice-headline">💬 ${escapeHtml(adv.headline || '')}</div>
                  <div class="parent-advice-action">${escapeHtml(adv.action || '')}</div>
                </div>
              `;
            }
          }
          return '';
        })()}
      </div>

      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
          <h3 style="font-size:1.08rem;">📊 ${L('Rekod Prestasi & Analisis Kesilapan Anda', 'Your Learning Progress & Error Radar')}</h3>
          <button type="button" class="btn btn-outline btn-sm" id="btn-reset-progress">🔄 ${L('Set Semula Rekod', 'Reset Progress')}</button>
        </div>
        <p style="font-size:0.84rem;color:var(--text-muted);margin-bottom:12px;">
          ${L('Sistem merekod jenis kesilapan setiap kali jawapan salah supaya awak tahu bahagian mana perlu diperkemaskan:', 'Every incorrect attempt is categorized so you know exactly which skill to sharpen:')}
        </p>
        <div class="grid-2">
          <div class="step-item"><strong>✅ ${L('Soalan Latihan Dijawab Betul', 'Practice Questions Solved')}:</strong> ${state.solvedCount}</div>
          <div class="step-item"><strong>📋 ${L('Bank Soalan SPM Dikuasai', 'Master SPM Bank Mastered')}:</strong> ${totalBank.done} / ${totalBank.total}</div>
          <div class="step-item"><strong>📘 ${L('Silap Pilih Formula / Konsep [P]', 'Concept / Formula Errors [P]')}:</strong> ${r.P}</div>
          <div class="step-item"><strong>🔧 ${L('Silap Langkah Kiraan / Algebra [K]', 'Method / Algebra Errors [K]')}:</strong> ${r.K}</div>
          <div class="step-item"><strong>🎯 ${L('Cuai Tanda (+/-) / Bundar [J]', 'Sign / Accuracy Slips [J]')}:</strong> ${r.J}</div>
        </div>

        <div class="legend-grid">
          <div class="legend-box">
            <strong>${L('Petunjuk Kod Radar Kesilapan [P / K / J]', 'Error Radar Code Legend [P / K / J]')}</strong>
            <div class="legend-row"><span class="legend-code legend-P">[P]</span><span>${L('Pengetahuan / Konsep — tersilap pilih rumus, syarat atau konsep.', 'Concept — picked the wrong formula, condition, or rule.')}</span></div>
            <div class="legend-row"><span class="legend-code legend-K">[K]</span><span>${L('Kaedah — tersilap langkah algebra, penggantian atau berhenti di langkah tengah.', 'Method — algebra slip, wrong substitution, or stopped mid-step.')}</span></div>
            <div class="legend-row"><span class="legend-code legend-J">[J]</span><span>${L('Jawapan / Cuai — terbalik tanda (+/-), salah bundar, atau titik perpuluhan.', 'Accuracy Slip — sign flip (+/-), rounding miss, or decimal slip.')}</span></div>
          </div>
          <div class="legend-box">
            <strong>${L('Petunjuk Kod Skema SPM (K1 / N1)', 'SPM Marking Code Legend (K1 / N1)')}</strong>
            <div class="legend-row"><span class="legend-code legend-K1">K1</span><span>${L('Markah Kaedah — diberikan apabila jalan kerja betul ditunjukkan dengan jelas.', 'Method Mark — awarded for showing a valid correct working step.')}</span></div>
            <div class="legend-row"><span class="legend-code legend-N1">N1</span><span>${L('Markah Jawapan Tepat — diberikan untuk nilai akhir yang tepat termasuk tanda & unit.', 'Accuracy Mark — awarded for the exact final answer including sign & units.')}</span></div>
          </div>
        </div>

        ${topErrorChaps.length ? `
          <div style="margin-top:12px;">
            <strong style="font-size:0.86rem;">📌 ${L('Bab Paling Banyak Kesilapan (Fokus Ulang Kaji):', 'Top Chapters With Recorded Errors:')}</strong>
            <div class="rec-chap-row" style="margin-top:6px;">
              ${topErrorChaps.map((x) => {
                const c = App.chapters.find((ch) => ch.id === x.cid);
                const lbl = c ? `${U.t(c.code, App.lang)}: ${U.t(c.title, App.lang)}` : x.cid;
                return `<button type="button" class="rec-chap-chip" data-open-chap-easy="${x.cid}">${lbl} <span class="xp-num" style="color:var(--danger);">[P:${x.err.P} K:${x.err.K} J:${x.err.J}]</span></button>`;
              }).join('')}
            </div>
          </div>
        ` : ''}
      </div>

      <div class="card no-print">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
          <h3 style="font-size:1.05rem;">👤 ${L('Profil Pelajar & Ulang Diagnostik', 'Student Profile & Diagnostic')}</h3>
          <button type="button" class="btn btn-outline btn-sm" id="btn-retake-diag">🧭 ${L('Ulang Diagnostik 6 Soalan', 'Retake 6-Q Diagnostic')}</button>
        </div>
        <div class="profile-form-grid">
          <div class="form-field">
            <label for="prof-name">${L('Nama', 'Name')}</label>
            <input id="prof-name" type="text" class="math-input" maxlength="60" value="${escapeHtml(p.name)}">
          </div>
          <div class="form-field">
            <label for="prof-form">${L('Tingkatan', 'Form')}</label>
            <select id="prof-form" class="math-input">
              <option value="4" ${Number(p.form) === 4 ? 'selected' : ''}>${L('Tingkatan 4', 'Form 4')}</option>
              <option value="5" ${Number(p.form) === 5 ? 'selected' : ''}>${L('Tingkatan 5', 'Form 5')}</option>
            </select>
          </div>
          <div class="form-field">
            <label for="prof-grade">${L('Sasaran Gred SPM', 'Target SPM Grade')}</label>
            <select id="prof-grade" class="math-input">
              ${['A+', 'A', 'A-', 'B+', 'B', 'C+', 'C', 'D', 'E'].map((g) => `<option value="${g}" ${p.targetGrade === g ? 'selected' : ''}>${g}</option>`).join('')}
            </select>
          </div>
          <div class="form-field">
            <label for="prof-exam-date">${L('Tarikh Peperiksaan', 'Exam Date')}</label>
            <input id="prof-exam-date" type="date" class="math-input" value="${escapeHtml(p.examDate)}">
          </div>
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="btn-profile-edit-save">💾 ${L('Simpan Perubahan Profil', 'Save Profile Changes')}</button>
      </div>

      <div class="card no-print">
        <h3 style="font-size:1.05rem;">💾 ${L('Sandaran & Pulihkan Data (.json)', 'Backup & Restore Progress (.json)')}</h3>
        <p style="font-size:0.84rem;color:var(--text-muted);margin-top:4px;">
          ${L('Simpan salinan kemajuan anda sebelum menukar peranti atau memadam cache pelayar. Fail disahkan secara automatik sebelum dipulihkan.', 'Export a backup copy before switching devices or clearing browser cache. Files are validated before restoring.')}
        </p>
        <div class="backup-controls">
          <button type="button" class="btn btn-secondary btn-sm" id="btn-export-json">⬇️ ${L('Muat Turun Sandaran (.json)', 'Export Backup (.json)')}</button>
          <button type="button" class="btn btn-outline btn-sm" id="btn-import-json">⬆️ ${L('Pulihkan Sandaran (.json)', 'Import Backup (.json)')}</button>
          <input id="input-import-json" type="file" accept="application/json,.json" style="display:none;">
        </div>
        <div class="tc-share-code-box">
          <div style="font-size:0.84rem;font-weight:800;">🔑 ${L('Kod Kongsi Kemajuan (AM6-...) — Pindah Peranti 1 Ketik', 'Shareable Progress Code (AM6-...) — 1-Tap Transfer')}</div>
          <div class="tc-share-code-row">
            <button type="button" class="btn btn-primary btn-sm" id="btn-copy-prog-code">📋 ${L('Salin Kod AM6', 'Copy AM6 Code')}</button>
            <input id="inp-restore-prog-code" type="text" class="math-input" style="flex:1;min-width:180px;padding:7px 10px;font-size:0.82rem;" value="${escapeHtml(progCodeValue)}" placeholder="AM6-...">
            <button type="button" class="btn btn-outline btn-sm" id="btn-restore-prog-code">↩️ ${L('Pulihkan Kod', 'Restore Code')}</button>
          </div>
          ${progCodeStatus ? `<div class="${progCodeStatus.ok ? 'tip-box' : 'trap-box'}" style="margin-top:8px;">${escapeHtml(progCodeStatus.text)}</div>` : ''}
        </div>
        ${backupStatusMsg ? `
          <div class="${backupStatusMsg.ok ? 'tip-box' : 'trap-box'}" style="margin-top:10px;${backupStatusMsg.ok ? 'background:var(--accent-soft);border-color:var(--success);' : ''}">
            ${backupStatusMsg.ok ? '✅ ' : '⚠️ '}${escapeHtml(backupStatusMsg.text)}
          </div>
        ` : ''}
        <div class="privacy-note-box">
          🔒 <strong>${L('Notis Privasi & Penyimpanan Tempatan:', 'Privacy & Local Storage Notice:')}</strong>
          ${L(
            'Semua profil, XP, rekod kesilapan, dan bintang 7 Games disimpan 100% di localStorage pelayar anda sahaja. Tiada akaun wajib, tiada penjejakan pihak ketiga.',
            'All profile info, XP, error stats, and 7 Games stars stay 100% inside your browser localStorage. No mandatory account and zero third-party tracking.'
          )}
        </div>
      </div>

      ${dskp ? `
        <div class="card">
          <h3 style="font-size:1.05rem;">📚 ${L('Penjajaran KSSM DSKP & Ketelusan Kandungan', 'KSSM DSKP Alignment & Transparency')}</h3>
          <p style="font-size:0.84rem;color:var(--text-muted);margin:6px 0;">${escapeHtml(U.t(dskp.curriculum, App.lang))}</p>
          <div class="tip-box" style="margin-top:8px;">
            <strong>⚖️ ${L('Penafian Sumber Soalan:', 'Question Provenance Disclaimer:')}</strong> ${escapeHtml(U.t(dskp.provenance, App.lang))}
          </div>
          <div style="font-size:0.82rem;color:var(--text-muted);margin-top:8px;">
            <strong>🔎 ${L('Status Editorial:', 'Editorial Status:')}</strong> ${escapeHtml(U.t(dskp.editorial, App.lang))} • <strong>${escapeHtml(dskp.version)}</strong>
          </div>
        </div>
      ` : ''}

      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
          <h3 style="font-size:1.08rem;">📖 ${L('Koleksi Formula Lengkap KSSM (18 Bab T4 & T5)', 'KSSM Master Formula Sheet (All 18 Chapters)')}</h3>
          <input id="vault-search-inp" type="text" class="math-input" style="max-width:300px;padding:8px 12px;font-size:0.88rem;" value="${safeVault}" placeholder="${L('Cari topik atau nama formula...', 'Search topic or formula...')}">
        </div>
        <div id="vault-list-wrap">${renderVaultChaptersHtml()}</div>
      </div>
    `;
  }

  function renderMain() {
    applyTheme();
    renderHeader();
    renderFooter();
    const main = document.getElementById('main-view');
    if (currentView === 'home') renderHomeView(main);
    else if (currentView === 'learn') renderLearnView(main);
    else if (currentView === 'games') {
      if (App.games && typeof App.games.renderGamesView === 'function') {
        App.games.renderGamesView(main, state, getGameHelpers());
      } else {
        main.innerHTML = `<div class="card">${L('Modul 7 Games belum dimuatkan.', '7 Games module is not loaded.')}</div>`;
      }
    } else if (currentView === 'blitz') renderBlitzView(main);
    else if (currentView === 'tutor') renderTutorView(main);
    else renderProfileView(main);
  }

  function readHomeOnboardingFields() {
    const n = document.getElementById('onb-name');
    const f = document.getElementById('onb-form');
    const g = document.getElementById('onb-grade');
    const d = document.getElementById('onb-exam-date');
    const c = document.getElementById('onb-comfort');
    if (n) state.profile.name = n.value.trim().slice(0, 60);
    if (f) state.profile.form = Number(f.value) === 5 ? 5 : 4;
    if (g) state.profile.targetGrade = g.value || 'A';
    if (d) state.profile.examDate = d.value || '';
    if (c) state.profile.comfortLevel = c.value || 'beginner';
  }

  // Live input delegation
  document.addEventListener('input', (e) => {
    const gamesRoot = e.target.closest && e.target.closest('#games-root');
    if (gamesRoot && App.games && typeof App.games.handleInput === 'function') {
      App.games.handleInput(e, state, getGameHelpers());
      return;
    }
    if (App.tuitionClass && activeTuitionMode === 'class' && App.tuitionClass.handleInput(e)) return;
    if (App.tuitionClass && activeTuitionMode === 'repair' && App.tuitionClass.handleInput(e)) return;
    if (App.examSim && activeTuitionMode === 'exam' && App.examSim.handleInput(e)) return;

    if (e.target.id === 'inp-restore-prog-code') {
      progCodeValue = e.target.value;
      return;
    }
    if (e.target.id === 'practice-ans-input') {
      draftAnswer = e.target.value;
    }
    if (e.target.id === 'mbank-search-inp') {
      mbankSearch = e.target.value;
      const listWrap = document.getElementById('mbank-list-wrap');
      if (listWrap) listWrap.innerHTML = renderMasterBankCardsHtml(getActiveChapter());
      return;
    }
    if (e.target.id === 'vault-search-inp') {
      vaultSearch = e.target.value;
      const vWrap = document.getElementById('vault-list-wrap');
      if (vWrap) vWrap.innerHTML = renderVaultChaptersHtml();
      return;
    }
    if (e.target.id === 'home-chap-search') {
      homeChapSearch = e.target.value;
      const gridEl = document.getElementById('home-chap-grid');
      if (gridEl) gridEl.innerHTML = renderHomeChapGridHtml();
      const clearWrap = document.getElementById('home-search-clear-wrap');
      if (clearWrap) {
        clearWrap.innerHTML = homeChapSearch
          ? `<button type="button" class="btn btn-outline btn-sm" id="btn-clear-home-search">✕ ${L('Padam', 'Clear')}</button>`
          : '';
      }
      return;
    }

    const liveIdx = e.target.getAttribute && e.target.getAttribute('data-solver-live');
    if (liveIdx !== null && liveIdx !== undefined) {
      const outEl = document.getElementById('solver-out-' + liveIdx);
      if (outEl && outEl.dataset.opened === '1') {
        runSolverCard(getActiveChapter(), Number(liveIdx));
      }
    }
  });

  document.addEventListener('change', (e) => {
    const gamesRoot = e.target.closest && e.target.closest('#games-root');
    if (gamesRoot && App.games && typeof App.games.handleInput === 'function') {
      App.games.handleInput(e, state, getGameHelpers());
      return;
    }
    if (App.examSim && activeTuitionMode === 'exam' && App.examSim.handleInput(e)) return;

    if (e.target.id === 'learn-chap-select') {
      activeChapterId = e.target.value;
      activeTier = 1;
      currentQuestion = null;
      persistLastLocation(activeChapterId, activeSubTab);
      renderMain();
      return;
    }

    if (e.target.id === 'input-import-json') {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const res = G.importBackupJson(String(reader.result || ''));
        if (res.ok && res.state) {
          state = res.state;
          ensureExtendedState();
          App.lang = state.lang || 'bm';
          G.saveState(state);
          backupStatusMsg = { ok: true, text: L('Sandaran berjaya dipulihkan! Semua kemajuan telah dikemas kini.', 'Backup restored successfully! All progress has been updated.') };
        } else {
          backupStatusMsg = { ok: false, text: res.error || L('Fail sandaran tidak sah.', 'Invalid backup file.') };
        }
        renderMain();
      };
      reader.onerror = () => {
        backupStatusMsg = { ok: false, text: L('Gagal membaca fail sandaran.', 'Failed to read backup file.') };
        renderMain();
      };
      reader.readAsText(file);
    }
  });

  document.addEventListener('click', async (e) => {
    const hit = (id) => Boolean(e.target.closest && e.target.closest('#' + id));

    // Tuition Campaign return from Games Mission
    const returnClsBtn = e.target.closest && e.target.closest('[data-tuition-return-class]');
    if (returnClsBtn) {
      const rcid = returnClsBtn.getAttribute('data-tuition-return-class');
      if (App.games && typeof App.games.unmount === 'function') App.games.unmount();
      if (App.tuitionClass) App.tuitionClass.openClass(rcid, App.lang, 4);
      activeTuitionMode = 'class';
      currentView = 'home';
      renderMain();
      safeScrollTop();
      return;
    }

    // Games stage click delegation
    const gamesRoot = e.target.closest && e.target.closest('#games-root');
    if (gamesRoot && App.games && typeof App.games.handleClick === 'function') {
      const handled = App.games.handleClick(e, state, getGameHelpers());
      if (handled) return;
    }

    // Tuition v6.0 global actions
    const phaseBtn = e.target.closest && e.target.closest('[data-campaign-phase]');
    if (phaseBtn) {
      campaignUiState.phase = phaseBtn.getAttribute('data-campaign-phase');
      renderMain();
      return;
    }
    const startAlgDiagBtn = e.target.closest && e.target.closest('[data-start-alg-diag]');
    if (startAlgDiagBtn && App.algebraRescue) {
      App.algebraRescue.startDiagnostic();
      activeTuitionMode = 'algebra';
      currentView = 'home';
      renderMain();
      safeScrollTop();
      return;
    }
    const startAlgBtn = e.target.closest && e.target.closest('[data-start-alg]');
    if (startAlgBtn && App.algebraRescue) {
      App.algebraRescue.startMission(startAlgBtn.getAttribute('data-start-alg'));
      activeTuitionMode = 'algebra';
      currentView = 'home';
      renderMain();
      safeScrollTop();
      return;
    }
    const startClsBtn = e.target.closest && e.target.closest('[data-start-tuition-class]');
    if (startClsBtn && App.tuitionClass) {
      App.tuitionClass.openClass(startClsBtn.getAttribute('data-start-tuition-class'), App.lang, 1);
      activeTuitionMode = 'class';
      currentView = 'home';
      renderMain();
      safeScrollTop();
      return;
    }
    const openRepairBtn = e.target.closest && e.target.closest('[data-open-repair]');
    if (openRepairBtn && App.tuitionClass) {
      App.tuitionClass.openRepairClinic();
      activeTuitionMode = 'repair';
      currentView = 'home';
      renderMain();
      safeScrollTop();
      return;
    }
    const startExamBtn = e.target.closest && e.target.closest('[data-start-exam]');
    if (startExamBtn && App.examSim) {
      clearBlitzTimers();
      blitzState.active = false;
      App.examSim.startExam(startExamBtn.getAttribute('data-start-exam'), App.lang, getTuitionHelpers());
      activeTuitionMode = 'exam';
      currentView = 'blitz';
      renderMain();
      safeScrollTop();
      return;
    }
    if (e.target.closest && e.target.closest('[data-exit-tuition]')) {
      activeTuitionMode = null;
      currentView = 'home';
      renderMain();
      safeScrollTop();
      return;
    }
    if (e.target.closest && e.target.closest('[data-exit-exam]')) {
      if (App.examSim && typeof App.examSim.unmount === 'function') App.examSim.unmount();
      activeTuitionMode = null;
      currentView = 'blitz';
      renderMain();
      safeScrollTop();
      return;
    }
    if (activeTuitionMode === 'algebra' && App.algebraRescue && App.algebraRescue.handleClick(e, state, App.lang, getTuitionHelpers())) return;
    if ((activeTuitionMode === 'class' || activeTuitionMode === 'repair') && App.tuitionClass && App.tuitionClass.handleClick(e, state, App.lang, getTuitionHelpers())) return;
    if (activeTuitionMode === 'exam' && App.examSim && App.examSim.handleClick(e, state, App.lang, getTuitionHelpers())) return;

    if (hit('btn-close-poster-modal') || e.target.id === 'poster-modal-backdrop') {
      closePosterModal();
      return;
    }

    // Poster active quick-check answer
    const pqcBtn = e.target.closest && e.target.closest('[data-poster-qc-idx]');
    if (pqcBtn) {
      const cid = pqcBtn.getAttribute('data-poster-qc-chap');
      const idx = Number(pqcBtn.getAttribute('data-poster-qc-idx'));
      const qc = App.onboarding && typeof App.onboarding.getPosterQuickCheck === 'function'
        ? App.onboarding.getPosterQuickCheck(cid)
        : null;
      if (qc) {
        const isCorrect = idx === qc.ans;
        if (isCorrect) {
          if (!state.posterChecksDone[cid]) {
            state.posterChecksDone[cid] = true;
            awardXP(15, cid);
            G.fireConfetti();
            posterQuizFeedback = { chapId: cid, chosen: idx, correct: true, msg: L('Tepat! Anda memperoleh +15 XP untuk semakan poster ini.', 'Spot on! You earned +15 XP for this poster quick-check.') };
          } else {
            posterQuizFeedback = { chapId: cid, chosen: idx, correct: true, msg: L('Tepat! (+15 XP telah dikreditkan sebelum ini).', 'Correct! (+15 XP was already earned earlier).') };
          }
        } else {
          recordRadarError('P', cid);
          posterQuizFeedback = { chapId: cid, chosen: idx, correct: false, msg: L('Belum tepat — semak penerangan di bawah & cuba semula!', 'Not quite — check the explanation below & try again!') };
        }
        openPosterModal(cid);
      }
      return;
    }

    const jumpFromPoster = e.target.closest && e.target.closest('[data-poster-jump-chap]');
    if (jumpFromPoster) {
      if (App.games && typeof App.games.unmount === 'function') App.games.unmount();
      activeChapterId = jumpFromPoster.getAttribute('data-poster-jump-chap');
      activeTier = 1;
      activeSubTab = 'concept';
      persistLastLocation(activeChapterId, activeSubTab);
      currentQuestion = null;
      currentView = 'learn';
      closePosterModal();
      renderMain();
      safeScrollTop();
      return;
    }

    const openPosterBtn = e.target.closest && e.target.closest('[data-open-poster]');
    if (openPosterBtn) {
      e.stopPropagation();
      openPosterModal(openPosterBtn.getAttribute('data-open-poster'));
      return;
    }

    // Onboarding & Diagnostic actions
    if (hit('btn-start-diag')) {
      readHomeOnboardingFields();
      diagActive = true;
      diagIndex = 0;
      diagAnswers = {};
      diagResult = null;
      renderMain();
      return;
    }
    if (hit('btn-cancel-diag')) {
      diagActive = false;
      diagResult = null;
      renderMain();
      return;
    }
    if (hit('btn-cancel-edit-profile')) {
      showProfileEditorOnHome = false;
      diagActive = false;
      renderMain();
      return;
    }
    if (hit('btn-edit-profile-home')) {
      showProfileEditorOnHome = true;
      diagActive = false;
      diagResult = null;
      renderMain();
      safeScrollTop();
      return;
    }
    const diagOpt = e.target.closest && e.target.closest('[data-diag-opt]');
    if (diagOpt) {
      const qid = diagOpt.getAttribute('data-diag-qid');
      const idx = Number(diagOpt.getAttribute('data-diag-opt'));
      diagAnswers[qid] = idx;
      renderMain();
      return;
    }
    if (hit('btn-diag-prev')) {
      diagIndex = Math.max(0, diagIndex - 1);
      renderMain();
      return;
    }
    if (hit('btn-diag-next')) {
      const total = (App.onboarding && App.onboarding.diagnosticQuestions && App.onboarding.diagnosticQuestions.length) || 6;
      diagIndex = Math.min(total - 1, diagIndex + 1);
      renderMain();
      return;
    }
    if (hit('btn-diag-finish')) {
      if (App.onboarding && typeof App.onboarding.evaluateDiagnostic === 'function') {
        const res = App.onboarding.evaluateDiagnostic(diagAnswers, state.profile.form);
        diagResult = res;
        const firstTime = !state.profile.diagnosticDone;
        state.profile.onboarded = true;
        state.profile.diagnosticDone = true;
        state.profile.diagnosticScore = res.score;
        state.profile.recommendedChaps = res.recommendedChaps.slice();
        state.profile.comfortLevel = res.level || state.profile.comfortLevel;
        if (firstTime) awardXP(25);
        else G.saveState(state);
        G.fireConfetti();
        renderMain();
      }
      return;
    }
    if (hit('btn-close-diag-done')) {
      diagActive = false;
      diagResult = null;
      showProfileEditorOnHome = false;
      renderMain();
      return;
    }
    if (hit('btn-save-profile')) {
      readHomeOnboardingFields();
      state.profile.onboarded = true;
      showProfileEditorOnHome = false;
      G.saveState(state);
      renderMain();
      return;
    }
    if (hit('btn-skip-onboarding')) {
      state.profile.onboarded = true;
      showProfileEditorOnHome = false;
      G.saveState(state);
      renderMain();
      return;
    }

    // Profile tab edit & retake diagnostic
    if (hit('btn-profile-edit-save')) {
      const n = document.getElementById('prof-name');
      const f = document.getElementById('prof-form');
      const g = document.getElementById('prof-grade');
      const d = document.getElementById('prof-exam-date');
      if (n) state.profile.name = n.value.trim().slice(0, 60);
      if (f) state.profile.form = Number(f.value) === 5 ? 5 : 4;
      if (g) state.profile.targetGrade = g.value || 'A';
      if (d) state.profile.examDate = d.value || '';
      state.profile.onboarded = true;
      G.saveState(state);
      reportCopyMsg = L('Profil berjaya disimpan.', 'Profile saved successfully.');
      renderMain();
      return;
    }
    if (hit('btn-retake-diag')) {
      currentView = 'home';
      showProfileEditorOnHome = true;
      diagActive = true;
      diagIndex = 0;
      diagAnswers = {};
      diagResult = null;
      renderMain();
      safeScrollTop();
      return;
    }

    // Parent/Teacher Report print & copy
    if (hit('btn-print-report')) {
      if (typeof window !== 'undefined' && typeof window.print === 'function') window.print();
      return;
    }
    if (hit('btn-copy-report')) {
      let txt = App.onboarding && typeof App.onboarding.buildParentReportText === 'function'
        ? App.onboarding.buildParentReportText(state, App.chapters, getGamesStatsSafe(), App.lang)
        : '';
      if (App.tuition && typeof App.tuition.computeSpmGradeForecast === 'function') {
        const fc = App.tuition.computeSpmGradeForecast(state, App.chapters);
        const alg = App.tuition.getAlgebraStats(state);
        const clsPassed = Object.keys((state.tuition && state.tuition.classesDone) || {}).filter((k) => state.tuition.classesDone[k].passed).length;
        const extra = App.lang === 'bm'
          ? `\nAnggaran Gred SPM: ${fc.grade} (${fc.pct}%) | Kertas 1: ${fc.paper1Pct}% | Kertas 2: ${fc.paper2Pct}%\nKelas Tuisyen: ${clsPassed}/18 | Algebra Rescue: ${alg.fastTracked ? 'Lulus Pantas' : alg.passed + '/6'}`
          : `\nLive SPM Grade Forecast: ${fc.grade} (${fc.pct}%) | Paper 1: ${fc.paper1Pct}% | Paper 2: ${fc.paper2Pct}%\nTuition Classes: ${clsPassed}/18 | Algebra Rescue: ${alg.fastTracked ? 'Fast-Tracked' : alg.passed + '/6'}`;
        txt = (txt || '') + extra;
      }
      if (txt && typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        try {
          await navigator.clipboard.writeText(txt);
          reportCopyMsg = L('Ringkasan laporan disalin! Sedia tampal ke WhatsApp ibu bapa/guru.', 'Report summary copied! Ready to paste into WhatsApp.');
        } catch (_) {
          window.prompt(L('Salin ringkasan laporan di bawah:', 'Copy the report summary below:'), txt);
          reportCopyMsg = L('Gunakan Ctrl+C / salin manual dari kotak dialog.', 'Copy manually from the dialog box.');
        }
      } else if (txt && typeof window !== 'undefined' && typeof window.prompt === 'function') {
        window.prompt(L('Salin ringkasan laporan di bawah:', 'Copy the report summary below:'), txt);
        reportCopyMsg = L('Sedia disalin untuk WhatsApp.', 'Ready to copy for WhatsApp.');
      }
      renderMain();
      return;
    }

    if (hit('btn-copy-prog-code') && typeof G.exportProgressCode === 'function') {
      const code = G.exportProgressCode(state);
      progCodeValue = code;
      const inpEl = document.getElementById('inp-restore-prog-code');
      if (inpEl) inpEl.value = code;
      if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        try {
          await navigator.clipboard.writeText(code);
          progCodeStatus = { ok: true, text: L('Kod AM6 disalin ke papan keratan!', 'AM6 progress code copied to clipboard!') };
        } catch (_) {
          progCodeStatus = { ok: true, text: L('Kod AM6 dijana dalam kotak di atas — salin manual.', 'AM6 code generated in box above — copy manually.') };
        }
      } else {
        progCodeStatus = { ok: true, text: L('Kod AM6 dijana dalam kotak di atas.', 'AM6 code generated in box above.') };
      }
      renderMain();
      return;
    }

    if (hit('btn-restore-prog-code') && typeof G.importProgressCode === 'function') {
      const inpEl = document.getElementById('inp-restore-prog-code');
      const res = G.importProgressCode(inpEl ? inpEl.value : '', state);
      if (res.ok && res.state) {
        state = res.state;
        ensureExtendedState();
        G.saveState(state);
        progCodeStatus = { ok: true, text: L('Kemajuan berjaya dipulihkan dari kod AM6!', 'Progress restored from AM6 code!') };
      } else {
        progCodeStatus = { ok: false, text: res.error || L('Kod tidak sah.', 'Invalid code.') };
      }
      renderMain();
      return;
    }

    // JSON Backup Export & Import
    if (hit('btn-export-json')) {
      const jsonStr = G.exportBackupJson(state);
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `addmath-mudah-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      backupStatusMsg = { ok: true, text: L('Fail sandaran .json telah dimuat turun!', 'Backup .json file downloaded!') };
      renderMain();
      return;
    }
    if (hit('btn-import-json')) {
      const fileInp = document.getElementById('input-import-json');
      if (fileInp) fileInp.click();
      return;
    }

    if (hit('btn-comfort') || hit('btn-home-comfort-toggle') || hit('btn-roadmap-comfort')) {
      state.comfortMode = !state.comfortMode;
      G.saveState(state);
      applyTheme();
      renderMain();
      return;
    }

    if (hit('btn-toggle-clinic')) {
      clinicCollapsed = !clinicCollapsed;
      renderMain();
      return;
    }

    if (hit('btn-clear-home-search')) {
      homeChapSearch = '';
      const inp = document.getElementById('home-chap-search');
      if (inp) { inp.value = ''; inp.focus(); }
      const gridEl = document.getElementById('home-chap-grid');
      if (gridEl) gridEl.innerHTML = renderHomeChapGridHtml();
      const clearWrap = document.getElementById('home-search-clear-wrap');
      if (clearWrap) clearWrap.innerHTML = '';
      if (!gridEl) renderMain();
      return;
    }

    if (hit('btn-top-guide') || hit('btn-hero-open-guide')) {
      if (currentView === 'games' && App.games && typeof App.games.unmount === 'function') App.games.unmount();
      if (currentView === 'blitz') { clearBlitzTimers(); blitzState.active = false; }
      currentView = 'home';
      guideUiState.expanded = true;
      state.studyLog.guideDismissed = false;
      G.saveState(state);
      renderMain();
      document.getElementById('guide-to-start-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }

    if (hit('btn-toggle-guide')) {
      guideUiState.expanded = !guideUiState.expanded;
      state.studyLog.guideDismissed = !guideUiState.expanded;
      G.saveState(state);
      refreshGuideSection();
      renderHeader();
      return;
    }

    const guideTabBtn = e.target.closest && e.target.closest('[data-guide-tab]');
    if (guideTabBtn) {
      const nextTab = guideTabBtn.getAttribute('data-guide-tab');
      if (['student', 'parent', 'features'].includes(nextTab)) {
        guideUiState.tab = nextTab;
        refreshGuideSection();
      }
      return;
    }

    const guideFaqBtn = e.target.closest && e.target.closest('[data-guide-faq]');
    if (guideFaqBtn) {
      const idx = Number(guideFaqBtn.getAttribute('data-guide-faq'));
      guideUiState.openFaq = guideUiState.openFaq === idx ? null : idx;
      refreshGuideSection();
      return;
    }

    if (hit('btn-guide-diag')) {
      if (currentView !== 'home') currentView = 'home';
      showProfileEditorOnHome = true;
      diagActive = true;
      diagIndex = 0;
      diagAnswers = {};
      diagResult = null;
      renderMain();
      document.querySelector('.onboarding-card')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }

    if (hit('btn-guide-parent-comfort')) {
      state.comfortMode = !state.comfortMode;
      G.saveState(state);
      applyTheme();
      renderMain();
      return;
    }

    const guidePathBtn = e.target.closest && e.target.closest('[data-guide-path]');
    if (guidePathBtn) {
      const pId = guidePathBtn.getAttribute('data-guide-path');
      if (pId === 'weak-basics') {
        state.comfortMode = true;
        activeChapterId = 'f4-c1';
        activeSubTab = 'concept';
        activeTier = 1;
        currentQuestion = null;
        currentView = 'learn';
        persistLastLocation(activeChapterId, activeSubTab);
        G.saveState(state);
        renderMain();
        safeScrollTop();
      } else if (pId === 'exam-sprint') {
        currentView = 'blitz';
        renderMain();
        safeScrollTop();
      } else if (pId === 'homework-help') {
        activeSubTab = 'solver';
        currentView = 'learn';
        persistLastLocation(activeChapterId, activeSubTab);
        renderMain();
        safeScrollTop();
      } else if (pId === 'score-a-plus') {
        activeSubTab = 'practice';
        activeTier = 3;
        currentQuestion = null;
        currentView = 'learn';
        persistLastLocation(activeChapterId, activeSubTab);
        renderMain();
        safeScrollTop();
      }
      return;
    }

    const openChapEasy = e.target.closest && e.target.closest('[data-open-chap-easy]');
    if (openChapEasy) {
      if (App.games && typeof App.games.unmount === 'function') App.games.unmount();
      activeChapterId = openChapEasy.getAttribute('data-open-chap-easy');
      activeTier = 1;
      activeSubTab = 'practice';
      persistLastLocation(activeChapterId, activeSubTab);
      currentQuestion = null;
      currentView = 'learn';
      renderMain();
      safeScrollTop();
      return;
    }

    const starterBtn = e.target.closest && e.target.closest('[data-starter-go]');
    if (starterBtn) {
      const target = starterBtn.getAttribute('data-starter-go');
      currentView = 'learn';
      if (target === 'practice-easy') {
        activeTier = 1;
        activeSubTab = 'practice';
        currentQuestion = null;
      } else if (target === 'practice-hots') {
        activeTier = 3;
        activeSubTab = 'practice';
        currentQuestion = null;
      } else {
        activeSubTab = target || 'concept';
      }
      persistLastLocation(activeChapterId, activeSubTab);
      renderMain();
      safeScrollTop();
      return;
    }

    const jumpConcept = e.target.closest && e.target.closest('[data-jump-concept]');
    if (jumpConcept) {
      const targetId = jumpConcept.getAttribute('data-jump-concept');
      document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }

    const conceptDoneBtn = e.target.closest && e.target.closest('[data-concept-done]');
    if (conceptDoneBtn) {
      const key = conceptDoneBtn.getAttribute('data-concept-done');
      state.conceptsDone = state.conceptsDone || {};
      if (!state.conceptsDone[key]) {
        state.conceptsDone[key] = true;
        const curM = state.mastery[activeChapterId] || 0;
        state.mastery[activeChapterId] = Math.min(100, curM + 4);
        awardXP(10);
        const cSt = getChapConceptStats(getActiveChapter());
        if (cSt.total > 0 && cSt.done === cSt.total) G.fireConfetti();
      } else {
        delete state.conceptsDone[key];
        G.saveState(state);
      }
      renderMain();
      return;
    }

    const workedModeBtn = e.target.closest && e.target.closest('[data-worked-stepmode]');
    if (workedModeBtn) {
      const key = workedModeBtn.getAttribute('data-worked-stepmode');
      workedRevealState[key] = typeof workedRevealState[key] === 'number' ? null : 1;
      const box = document.querySelector(`[data-worked-box="${key}"]`);
      const idx = Number(String(key).split(':')[1]);
      const sec = getActiveChapter().concepts && getActiveChapter().concepts[idx];
      if (box && sec && sec.workedExample) {
        box.outerHTML = renderWorkedExampleHtml(sec.workedExample, key);
      } else {
        renderMain();
      }
      return;
    }

    const workedNextBtn = e.target.closest && e.target.closest('[data-worked-next]');
    if (workedNextBtn) {
      const key = workedNextBtn.getAttribute('data-worked-next');
      const cur = typeof workedRevealState[key] === 'number' ? workedRevealState[key] : 1;
      workedRevealState[key] = cur + 1;
      const box = document.querySelector(`[data-worked-box="${key}"]`);
      const idx = Number(String(key).split(':')[1]);
      const sec = getActiveChapter().concepts && getActiveChapter().concepts[idx];
      if (box && sec && sec.workedExample) {
        box.outerHTML = renderWorkedExampleHtml(sec.workedExample, key);
      } else {
        renderMain();
      }
      return;
    }

    const workedAllBtn = e.target.closest && e.target.closest('[data-worked-all]');
    if (workedAllBtn) {
      const key = workedAllBtn.getAttribute('data-worked-all');
      workedRevealState[key] = null;
      const box = document.querySelector(`[data-worked-box="${key}"]`);
      const idx = Number(String(key).split(':')[1]);
      const sec = getActiveChapter().concepts && getActiveChapter().concepts[idx];
      if (box && sec && sec.workedExample) {
        box.outerHTML = renderWorkedExampleHtml(sec.workedExample, key);
      } else {
        renderMain();
      }
      return;
    }

    if (hit('btn-toggle-poster-gallery')) {
      showHomePosterStrip = !showHomePosterStrip;
      renderMain();
      return;
    }

    if (hit('btn-reset-lab')) {
      const ch = getActiveChapter();
      const lab = App.visualLabs && App.visualLabs[ch.id];
      if (lab) {
        (lab.controls || []).forEach((ctrl) => {
          const inp = document.querySelector(`[data-lab-ctrl="${ctrl.id}"]`);
          const lbl = document.getElementById('lbl-val-' + ctrl.id);
          if (inp) inp.value = ctrl.default;
          if (lbl) lbl.textContent = ctrl.default;
        });
        initActiveLab(ch.id);
      }
      return;
    }

    if (hit('btn-reset-progress')) {
      const ok = window.confirm(L(
        'Adakah anda pasti mahu set semula semua XP, penguasaan bab, bintang 7 Games dan rekod latihan kepada sifar?',
        'Are you sure you want to reset all XP, chapter mastery, 7 Games stars, and practice stats to zero?'
      ));
      if (ok) {
        state = G.sanitizeState({ lang: App.lang, theme: state.theme, comfortMode: state.comfortMode });
        ensureExtendedState();
        backupStatusMsg = null;
        reportCopyMsg = '';
        G.saveState(state);
        renderMain();
      }
      return;
    }

    const navBtn = e.target.closest && e.target.closest('[data-nav]');
    if (navBtn) {
      const nextView = navBtn.getAttribute('data-nav');
      if (nextView === 'games' && currentView === 'games' && App.games && typeof App.games.resetToHub === 'function') {
        App.games.resetToHub();
      } else if (currentView === 'games' && nextView !== 'games' && App.games && typeof App.games.unmount === 'function') {
        App.games.unmount();
      }
      if (currentView === 'blitz' && nextView !== 'blitz') {
        clearBlitzTimers();
        blitzState.active = false;
      }
      if (App.examSim && typeof App.examSim.unmount === 'function') App.examSim.unmount();
      activeTuitionMode = null;
      currentView = nextView;
      renderMain();
      safeScrollTop();
      return;
    }

    const formBtn = e.target.closest && e.target.closest('[data-form-filter]');
    if (formBtn) {
      homeFormFilter = formBtn.getAttribute('data-form-filter');
      renderMain();
      return;
    }

    const openBankChap = e.target.closest && e.target.closest('[data-open-bank-chap]');
    if (openBankChap) {
      activeChapterId = openBankChap.getAttribute('data-open-bank-chap');
      activeSubTab = 'bank';
      activeTier = 1;
      persistLastLocation(activeChapterId, activeSubTab);
      currentQuestion = null;
      currentView = 'learn';
      renderMain();
      safeScrollTop();
      return;
    }

    const openChap = e.target.closest && e.target.closest('[data-open-chap]');
    if (openChap) {
      if (App.games && typeof App.games.unmount === 'function') App.games.unmount();
      activeChapterId = openChap.getAttribute('data-open-chap');
      activeTier = 1;
      persistLastLocation(activeChapterId, activeSubTab);
      currentQuestion = null;
      currentView = 'learn';
      renderMain();
      safeScrollTop();
      return;
    }

    const swChap = e.target.closest && e.target.closest('[data-switch-chap]');
    if (swChap) {
      activeChapterId = swChap.getAttribute('data-switch-chap');
      activeTier = 1;
      persistLastLocation(activeChapterId, activeSubTab);
      currentQuestion = null;
      renderMain();
      return;
    }

    const subBtn = e.target.closest && e.target.closest('[data-subtab]');
    if (subBtn) {
      activeSubTab = subBtn.getAttribute('data-subtab');
      persistLastLocation(activeChapterId, activeSubTab);
      renderMain();
      safeScrollTop();
      return;
    }

    function materializeExpandAllForChapter(chapId) {
      getChapBankList(chapId).forEach((it) => {
        const key = chapId + ':' + it.code;
        mbankOpenMistake[key] = true;
        mbankOpenScheme[key] = true;
      });
      mbankExpandAll = false;
      const expBtn = document.getElementById('btn-mbank-expand-all');
      if (expBtn) expBtn.innerHTML = `👁️ ${L('Buka Semua Kesilapan & Jawapan', 'Reveal All Mistakes & Schemes')}`;
    }

    if (hit('btn-mbank-expand-all')) {
      mbankExpandAll = !mbankExpandAll;
      if (!mbankExpandAll) {
        mbankOpenMistake = {};
        mbankOpenScheme = {};
      }
      renderMain();
      return;
    }

    const mbMistakeBtn = e.target.closest && e.target.closest('[data-mbank-mistake]');
    if (mbMistakeBtn) {
      const k = mbMistakeBtn.getAttribute('data-mbank-mistake');
      if (mbankExpandAll) {
        materializeExpandAllForChapter(activeChapterId);
        mbankOpenMistake[k] = false;
      } else {
        mbankOpenMistake[k] = !mbankOpenMistake[k];
      }
      const listWrap = document.getElementById('mbank-list-wrap');
      if (listWrap) listWrap.innerHTML = renderMasterBankCardsHtml(getActiveChapter());
      else renderMain();
      return;
    }

    const mbSchemeBtn = e.target.closest && e.target.closest('[data-mbank-scheme]');
    if (mbSchemeBtn) {
      const k = mbSchemeBtn.getAttribute('data-mbank-scheme');
      if (mbankExpandAll) {
        materializeExpandAllForChapter(activeChapterId);
        mbankOpenScheme[k] = false;
      } else {
        mbankOpenScheme[k] = !mbankOpenScheme[k];
      }
      const listWrap = document.getElementById('mbank-list-wrap');
      if (listWrap) listWrap.innerHTML = renderMasterBankCardsHtml(getActiveChapter());
      else renderMain();
      return;
    }

    const mbDoneBtn = e.target.closest && e.target.closest('[data-mbank-done]');
    if (mbDoneBtn) {
      const k = mbDoneBtn.getAttribute('data-mbank-done');
      state.masterBankDone = state.masterBankDone || {};
      if (!state.masterBankDone[k]) {
        state.masterBankDone[k] = true;
        const curM = state.mastery[activeChapterId] || 0;
        state.mastery[activeChapterId] = Math.min(100, curM + 5);
        awardXP(10);
        const cSt = getChapBankStats(activeChapterId);
        if (cSt.done === cSt.total) G.fireConfetti();
      } else {
        delete state.masterBankDone[k];
        G.saveState(state);
        renderHeader();
      }
      const chNow = getActiveChapter();
      const progWrap = document.getElementById('mbank-prog-wrap');
      const listWrap = document.getElementById('mbank-list-wrap');
      if (progWrap && listWrap) {
        progWrap.innerHTML = renderMasterBankProgHtml(chNow);
        listWrap.innerHTML = renderMasterBankCardsHtml(chNow);
      } else {
        renderMain();
      }
      return;
    }

    const tierBtn = e.target.closest && e.target.closest('[data-tier]');
    if (tierBtn) {
      activeTier = Number(tierBtn.getAttribute('data-tier'));
      currentQuestion = null;
      renderMain();
      return;
    }

    const solverBtn = e.target.closest && e.target.closest('[data-run-solver]');
    if (solverBtn) {
      runSolverCard(getActiveChapter(), Number(solverBtn.getAttribute('data-run-solver')));
      return;
    }

    const randBtn = e.target.closest && e.target.closest('[data-rand-solver]');
    if (randBtn) {
      randomizeSolverInputs(getActiveChapter(), Number(randBtn.getAttribute('data-rand-solver')));
      return;
    }

    const sampleEq = e.target.closest && e.target.closest('[data-sample-eq]');
    if (sampleEq) {
      const eq = sampleEq.getAttribute('data-sample-eq');
      customEqResult = await App.coach.askSmartTutor(eq, getActiveChapter(), App.lang);
      renderMain();
      const inp = document.getElementById('custom-eq-inp');
      if (inp) inp.value = eq;
      return;
    }

    if (hit('btn-solve-custom-eq')) {
      const inp = document.getElementById('custom-eq-inp');
      if (inp && inp.value.trim()) {
        const eq = inp.value.trim();
        customEqResult = await App.coach.askSmartTutor(eq, getActiveChapter(), App.lang);
        renderMain();
        const inpAfter = document.getElementById('custom-eq-inp');
        if (inpAfter) inpAfter.value = eq;
      }
      return;
    }

    const choicePick = e.target.closest && e.target.closest('[data-choice-pick]');
    if (choicePick) {
      const val = choicePick.getAttribute('data-choice-pick');
      draftAnswer = val;
      const inp = document.getElementById('practice-ans-input');
      if (inp) inp.value = val;
      document.getElementById('btn-check-ans')?.click();
      return;
    }

    if (hit('btn-key-clear')) {
      const inp = document.getElementById('practice-ans-input');
      if (inp) { inp.value = ''; draftAnswer = ''; inp.focus(); }
      return;
    }

    const keyIns = e.target.closest && e.target.closest('[data-key-ins]');
    if (keyIns) {
      const inp = document.getElementById('practice-ans-input');
      if (inp) {
        const ins = keyIns.getAttribute('data-key-ins');
        const st = inp.selectionStart ?? inp.value.length;
        const en = inp.selectionEnd ?? inp.value.length;
        inp.value = inp.value.slice(0, st) + ins + inp.value.slice(en);
        draftAnswer = inp.value;
        inp.focus();
        inp.setSelectionRange(st + ins.length, st + ins.length);
      }
      return;
    }

    if (hit('btn-new-q')) {
      currentQuestion = null;
      renderMain();
      return;
    }

    const openGuidedNow = e.target.closest && e.target.closest('[data-open-guided-now]');
    if (openGuidedNow) {
      saveDraftAnswer();
      guidedActive = true;
      guidedIndex = 0;
      renderMain();
      document.getElementById('guided-box-anchor')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      return;
    }

    if (hit('btn-check-ans')) {
      const inp = document.getElementById('practice-ans-input');
      const box = document.getElementById('practice-feedback-box');
      if (!inp || !box) return;
      draftAnswer = inp.value;
      const res = U.evaluateAnswer(currentQuestion, inp.value, App.lang);
      if (res.correct) {
        state.combo = (state.combo || 0) + 1;
        state.solvedCount = (state.solvedCount || 0) + 1;
        state.radar.ok = (state.radar.ok || 0) + 1;
        if (activeTier === 3) { state.kbatSolved = (state.kbatSolved || 0) + 1; state.quests.kbat1 = true; }
        if (state.solvedCount >= 3) state.quests.solve3 = true;
        const gain = activeTier * 20 + Math.min(20, state.combo * 5);
        const curM = state.mastery[activeChapterId] || 0;
        state.mastery[activeChapterId] = Math.min(100, curM + activeTier * 12);
        awardXP(gain);
        G.fireConfetti();
        box.innerHTML = `<div class="tip-box anim-in" style="border-color:var(--success);background:var(--accent-soft);font-weight:700;">🎉 ${U.renderMixed(res.feedback)} (+${gain} XP • Combo x${state.combo})</div>`;
      } else {
        state.combo = 0;
        lastWrongAttempt = inp.value;
        const rawCode = res.errorCode || (res.feedback.includes('[P]') ? 'P' : (res.feedback.includes('[K]') ? 'K' : (res.feedback.includes('[J]') ? 'J' : 'K')));
        if (String(inp.value || '').trim().length > 0) {
          recordRadarError(rawCode, activeChapterId);
          if (App.tuition && typeof App.tuition.enqueueMistake === 'function') {
            App.tuition.enqueueMistake(state, {
              chapId: activeChapterId,
              code: rawCode,
              prompt: currentQuestion.prompt,
              answer: String(currentQuestion.expectedText || currentQuestion.answerDisplay || currentQuestion.answer || ''),
              hint: currentQuestion.steps && currentQuestion.steps[0] ? (currentQuestion.steps[0].title || '') : '',
              explain: currentQuestion.steps && currentQuestion.steps[0] ? (currentQuestion.steps[0].why || '') : ''
            });
            G.saveState(state);
          }
        } else {
          G.saveState(state);
        }
        const rescuePill = App.algebraRescue && typeof App.algebraRescue.getRescuePill === 'function'
          ? App.algebraRescue.getRescuePill(activeChapterId, rawCode, App.lang)
          : null;
        const badgeCls = rawCode === 'P' ? 'legend-P' : (rawCode === 'K' ? 'legend-K' : 'legend-J');
        const hasGuide = Array.isArray(currentQuestion.guidedSteps) && currentQuestion.guidedSteps.length > 0;
        box.innerHTML = `
          <div class="trap-box anim-in">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px;">
              <span class="legend-code ${badgeCls}">[${rawCode}]</span>
              <strong>${L('Semakan Jawapan:', 'Answer Diagnosis:')}</strong>
            </div>
            <div>${U.renderMixed(res.feedback)}</div>
            <div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap;">
              ${hasGuide ? `<button type="button" class="btn btn-accent btn-sm" data-open-guided-now="1">🧭 ${L('Bimbing Langkah Soalan Ini', 'Guide Me Through This Question')}</button>` : ''}
              ${rescuePill ? `<button type="button" class="btn btn-outline btn-sm" data-start-alg="${rescuePill.missionId}">${escapeHtml(rescuePill.cta)}</button>` : ''}
            </div>
          </div>
        `;
      }
      return;
    }

    if (hit('btn-start-guided')) {
      saveDraftAnswer();
      guidedActive = !guidedActive;
      if (guidedActive) guidedIndex = 0;
      renderMain();
      if (guidedActive) {
        document.getElementById('guided-box-anchor')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
      return;
    }

    if (hit('btn-hint-step')) {
      const gSteps = currentQuestion.guidedSteps || [];
      const stepObj = gSteps[guidedIndex];
      const msg = document.getElementById('guided-step-msg');
      if (stepObj && msg) {
        msg.innerHTML = `<span style="color:var(--primary);font-weight:700;">💡 ${U.renderMixed(U.t(stepObj.hint, App.lang))}</span>`;
      }
      return;
    }

    if (hit('btn-verify-step')) {
      saveDraftAnswer();
      const gSteps = currentQuestion.guidedSteps || [];
      const stepObj = gSteps[guidedIndex];
      const inp = document.getElementById('guided-step-inp');
      const msg = document.getElementById('guided-step-msg');
      if (!stepObj || !inp || !msg) return;
      const v = U.parseStudentNumber(inp.value);
      const expNum = U.parseStudentNumber(stepObj.expected);
      const stepTol = Math.max(stepObj.tol || 0.02, Math.abs(expNum) * 0.01);
      if (Number.isFinite(v) && Number.isFinite(expNum) && Math.abs(v - expNum) <= stepTol) {
        if (guidedIndex + 1 < gSteps.length) {
          guidedIndex++;
          awardXP(5);
          renderMain();
        } else {
          draftAnswer = currentQuestion.answerType === 'pair' && Array.isArray(currentQuestion.correctValue)
            ? currentQuestion.correctValue.join(', ')
            : String(stepObj.expected);
          renderMain();
          const msgAfter = document.getElementById('guided-step-msg');
          if (msgAfter) {
            msgAfter.innerHTML = `<span style="color:var(--accent);font-weight:800;">🎉 ${L('Semua langkah tepat! Jawapan telah diisi di atas — tekan "Semak Jawapan" untuk dapat XP penuh!', 'All steps verified! Final value filled above — press "Check Answer" for full XP!')}</span>`;
          }
        }
      } else {
        msg.innerHTML = `<span style="color:var(--danger);font-weight:700;">💡 ${U.renderMixed(U.t(stepObj.hint, App.lang))}</span>`;
      }
      return;
    }

    if (hit('btn-show-sol')) {
      saveDraftAnswer();
      showFullSolution = !showFullSolution;
      renderMain();
      if (showFullSolution) {
        document.getElementById('full-sol-anchor')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
      return;
    }

    const intentChip = e.target.closest && e.target.closest('[data-intent-ask]');
    if (intentChip) {
      saveDraftAnswer();
      coachOutput = App.coach.coachOnQuestion(intentChip.getAttribute('data-intent-ask'), currentQuestion, getActiveChapter(), lastWrongAttempt || draftAnswer, App.lang);
      if (coachOutput.openGuided) guidedActive = true;
      renderMain();
      document.getElementById('coach-reply-anchor')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      return;
    }

    if (hit('btn-ask-intent')) {
      saveDraftAnswer();
      const inp = document.getElementById('intent-free-inp');
      if (inp && inp.value.trim()) {
        coachOutput = App.coach.coachOnQuestion(inp.value.trim(), currentQuestion, getActiveChapter(), lastWrongAttempt || draftAnswer, App.lang);
        if (coachOutput.openGuided) guidedActive = true;
        renderMain();
        document.getElementById('coach-reply-anchor')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
      return;
    }

    if (hit('btn-start-study-quiz')) {
      startQuizSession('study');
      return;
    }

    if (hit('btn-start-blitz')) {
      startQuizSession('blitz');
      return;
    }

    if (hit('btn-study-next')) {
      if (!blitzState.active) return;
      blitzState.lockedChoice = null;
      blitzState.idx++;
      if (blitzState.idx >= App.blitzBank.length) {
        finishBlitzRound();
        return;
      }
      renderMain();
      return;
    }

    if (hit('btn-end-blitz')) {
      finishBlitzRound();
      return;
    }

    const blitzOpt = e.target.closest && e.target.closest('[data-blitz-opt]');
    if (blitzOpt && blitzState.active && blitzState.lockedChoice === null) {
      const chosen = Number(blitzOpt.getAttribute('data-blitz-opt'));
      const qBankIdx = blitzDeck.length ? blitzDeck[blitzState.idx % blitzDeck.length] : (blitzState.idx % App.blitzBank.length);
      const item = App.blitzBank[qBankIdx];
      blitzState.lockedChoice = chosen;
      blitzState.answeredCount++;
      if (blitzState.mode === 'study') {
        state.studyLog.studyQuizAnswered = (state.studyLog.studyQuizAnswered || 0) + 1;
        G.saveState(state);
      }
      if (chosen === item.ans) {
        blitzState.score += blitzState.mode === 'study' ? 10 : 15;
        blitzState.correctCount++;
        blitzState.streak++;
      } else {
        blitzState.streak = 0;
        blitzState.missedItems.push({ item, chosen });
      }
      renderMain();
      if (blitzState.mode === 'blitz') {
        blitzAdvanceTimeout = setTimeout(() => {
          if (!blitzState.active) return;
          blitzState.lockedChoice = null;
          blitzState.idx++;
          if (currentView === 'blitz') renderMain();
        }, 900);
      }
      return;
    }

    const tChip = e.target.closest && e.target.closest('[data-tutor-chip]');
    if (tChip) {
      const txt = tChip.getAttribute('data-tutor-chip');
      tutorMessages.push({ role: 'user', text: txt });
      const rep = await App.coach.askSmartTutor(txt, getActiveChapter(), App.lang);
      tutorMessages.push({ role: 'bot', text: rep });
      renderMain();
      return;
    }

    if (hit('btn-send-tutor')) {
      const inp = document.getElementById('tutor-inp');
      if (inp && inp.value.trim()) {
        const txt = inp.value.trim();
        tutorMessages.push({ role: 'user', text: txt });
        inp.value = '';
        renderMain();
        const rep = await App.coach.askSmartTutor(txt, getActiveChapter(), App.lang);
        tutorMessages.push({ role: 'bot', text: rep });
        renderMain();
      }
      return;
    }

    if (hit('btn-config-key')) {
      let cur = '';
      try { cur = localStorage.getItem('addmath_gemini_key') || ''; } catch (e) {}
      const next = window.prompt(L('Masukkan kunci Gemini API (pilihan ibu bapa/guru; biarkan kosong untuk Mod Luar Talian):', 'Enter Gemini API Key (optional parent/teacher key; leave blank for Offline Mode):'), cur);
      if (next !== null) {
        try {
          if (next.trim()) localStorage.setItem('addmath_gemini_key', next.trim());
          else localStorage.removeItem('addmath_gemini_key');
        } catch (e) {}
        renderMain();
      }
      return;
    }

    if (hit('btn-lang-bm') || hit('btn-lang-en')) {
      if (currentView === 'games' && App.games && typeof App.games.unmount === 'function') App.games.unmount();
      App.lang = hit('btn-lang-bm') ? 'bm' : 'en';
      state.lang = App.lang;
      currentQuestion = null;
      G.saveState(state);
      renderMain();
      return;
    }

    if (hit('btn-theme')) {
      if (currentView === 'games' && App.games && typeof App.games.unmount === 'function') App.games.unmount();
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      G.saveState(state);
      renderMain();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && activePosterModalChapId) {
      closePosterModal();
      return;
    }

    const inGames = currentView === 'games' || (e.target && e.target.closest && e.target.closest('#games-root'));
    if (inGames && App.games && typeof App.games.handleKeydown === 'function') {
      const handled = App.games.handleKeydown(e, state, getGameHelpers());
      if (handled) return;
    }

    if (e.key === 'Enter' || e.key === ' ') {
      const chapCard = e.target && e.target.closest && e.target.closest('.chap-card');
      if (chapCard && e.target === chapCard) {
        e.preventDefault();
        chapCard.click();
        return;
      }
    }

    if (e.key !== 'Enter') return;
    if (e.target.id === 'practice-ans-input') document.getElementById('btn-check-ans')?.click();
    else if (e.target.id === 'guided-step-inp') document.getElementById('btn-verify-step')?.click();
    else if (e.target.id === 'intent-free-inp') document.getElementById('btn-ask-intent')?.click();
    else if (e.target.id === 'custom-eq-inp') document.getElementById('btn-solve-custom-eq')?.click();
    else if (e.target.id === 'tutor-inp') document.getElementById('btn-send-tutor')?.click();
  });

  window.addEventListener('resize', () => {
    if (currentView === 'learn' && activeSubTab === 'concept') {
      const ch = getActiveChapter();
      const lab = App.visualLabs && App.visualLabs[ch.id];
      const canvas = document.getElementById('active-lab-canvas');
      if (lab && canvas) {
        const vals = {};
        document.querySelectorAll('[data-lab-ctrl]').forEach((el) => {
          vals[el.getAttribute('data-lab-ctrl')] = parseFloat(el.value);
        });
        const info = lab.render(canvas, vals, App.lang, state.theme === 'dark');
        const ro = document.getElementById('lab-readout');
        if (ro) ro.textContent = info;
      }
    }
  });

  App.rerender = renderMain;
  App.onKatexReady = () => {
    if (currentView === 'games' || (currentView === 'blitz' && blitzState.active)) return;
    if (document.querySelector('#main-view .math-fallback')) renderMain();
  };

  window.addEventListener('DOMContentLoaded', () => {
    renderMain();
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator && window.location && window.location.protocol === 'https:') {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  });
})(window.AddMathApp);
