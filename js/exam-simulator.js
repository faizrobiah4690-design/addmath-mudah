/**
 * AddMath Mudah v6.0 — Tiered SPM Exam Bosses & Full Paper 1 / Paper 2 Simulator
 * Combines auto-graded procedural problems + interactive K1/N1 rubric self-marking.
 * Pure zero-build IIFE attaching to window.AddMathApp.examSim.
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

  function pickText(obj, lang) {
    if (obj == null) return '';
    if (typeof obj === 'string') return obj;
    return obj[lang] || obj.bm || obj.en || '';
  }

  const PRESETS = [
    {
      id: 'boss-p1-f4',
      paper: 'p1',
      tierLabel: { bm: 'BOS MINI', en: 'MINI BOSS' },
      title: { bm: 'Kertas 1 Boss: Asas T4', en: 'Paper 1 Boss: Form 4 Core' },
      desc: { bm: '6 soalan pantas (T4 Bab 1, 2, 4, 5, 7, 8)', en: '6 quick items (F4 Ch 1, 2, 4, 5, 7, 8)' },
      maxMarks: 20,
      durationSec: 15 * 60,
      autoChaps: ['f4-c1', 'f4-c2', 'f4-c4', 'f4-c5'],
      bankChaps: ['f4-c7', 'f4-c8'],
      difficulty: 1
    },
    {
      id: 'boss-p1-f5',
      paper: 'p1',
      tierLabel: { bm: 'BOS MINI', en: 'MINI BOSS' },
      title: { bm: 'Kertas 1 Boss: Kalkulus & Trig T5', en: 'Paper 1 Boss: F5 Calculus & Trig' },
      desc: { bm: '6 soalan (T5 Bab 1, 2, 3, 4, 5, 6)', en: '6 items (F5 Ch 1, 2, 3, 4, 5, 6)' },
      maxMarks: 20,
      durationSec: 15 * 60,
      autoChaps: ['f5-c1', 'f5-c2', 'f5-c3', 'f5-c4'],
      bankChaps: ['f5-c5', 'f5-c6'],
      difficulty: 2
    },
    {
      id: 'boss-p2-ab',
      paper: 'p2',
      tierLabel: { bm: 'BOS MINI', en: 'MINI BOSS' },
      title: { bm: 'Kertas 2 Boss: Bhg A & B', en: 'Paper 2 Boss: Sec A & B' },
      desc: { bm: '4 soalan berstruktur K1/N1', en: '4 structured K1/N1 questions' },
      maxMarks: 25,
      durationSec: 20 * 60,
      autoChaps: ['f4-c3'],
      bankChaps: ['f4-c6', 'f5-c2', 'f5-c3'],
      difficulty: 2
    },
    {
      id: 'boss-p2-c',
      paper: 'p2',
      tierLabel: { bm: 'BOS MINI', en: 'MINI BOSS' },
      title: { bm: 'Kertas 2 Boss: Bhg C Elektif', en: 'Paper 2 Boss: Sec C Electives' },
      desc: { bm: '2 soalan elektif (Segi Tiga / Indeks / LP / Kinematik)', en: '2 electives (Triangles / Index / LP / Kinematics)' },
      maxMarks: 20,
      durationSec: 15 * 60,
      autoChaps: [],
      bankChaps: ['f4-c9', 'f4-c10', 'f5-c7', 'f5-c8'],
      electivePick: 2,
      difficulty: 3
    },
    {
      id: 'full-p1',
      paper: 'p1',
      tierLabel: { bm: 'PENUH SPM', en: 'FULL SPM' },
      title: { bm: 'Peperiksaan Penuh Kertas 1', en: 'Full Timed Paper 1' },
      desc: { bm: '14 soalan (12 Bhg A + 2 Bhg B) • 80 markah • 120 min', en: '14 items (12 Sec A + 2 Sec B) • 80 marks • 120 min' },
      maxMarks: 80,
      durationSec: 120 * 60,
      autoChaps: ['f4-c1', 'f4-c2', 'f4-c4', 'f4-c5', 'f4-c7', 'f4-c8', 'f5-c1', 'f5-c2', 'f5-c3', 'f5-c4'],
      bankChaps: ['f5-c5', 'f5-c6', 'f4-c3', 'f4-c6'],
      difficulty: 2
    },
    {
      id: 'full-p2',
      paper: 'p2',
      tierLabel: { bm: 'PENUH SPM', en: 'FULL SPM' },
      title: { bm: 'Peperiksaan Penuh Kertas 2', en: 'Full Timed Paper 2' },
      desc: { bm: '12 soalan (Bhg A/B/C) • 100 markah • 150 min', en: '12 items (Sec A/B/C) • 100 marks • 150 min' },
      maxMarks: 100,
      durationSec: 150 * 60,
      autoChaps: ['f4-c2', 'f4-c4', 'f5-c2', 'f5-c3'],
      bankChaps: ['f4-c3', 'f4-c6', 'f4-c8', 'f4-c9', 'f4-c10', 'f5-c5', 'f5-c7', 'f5-c8'],
      difficulty: 3
    }
  ];

  let timerId = null;
  let active = {
    preset: null,
    items: [],
    answers: {},
    rubricChecks: {}, // { 'itemIdx:stepIdx': true }
    secondsLeft: 0,
    paused: false,
    phase: 'idle', // 'idle' | 'taking' | 'rubric' | 'summary'
    result: null
  };

  function getPreset(id) {
    return PRESETS.find((p) => p.id === id) || PRESETS[0];
  }

  function clearTimer() {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
  }

  function formatClock(sec) {
    const s = Math.max(0, Math.floor(sec));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const r = s % 60;
    if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  function buildPaperItems(preset, lang) {
    const items = [];
    const totalCount = preset.autoChaps.length + (preset.electivePick ? preset.electivePick : preset.bankChaps.length);
    const avgMark = totalCount ? Math.round(preset.maxMarks / totalCount) : 5;

    preset.autoChaps.forEach((cid, idx) => {
      const ch = (App.chapters || []).find((c) => c.id === cid);
      if (!ch || typeof ch.generateQuestion !== 'function') return;
      try {
        const q = ch.generateQuestion(preset.difficulty, lang);
        items.push({
          idx: items.length,
          kind: 'auto',
          chapId: cid,
          marks: avgMark,
          prompt: q.prompt,
          answerDisplay: String(q.expectedText || q.answerDisplay || q.answer || ''),
          checkFn: typeof q.check === 'function' ? q.check : null,
          expectedRaw: q.answer,
          steps: q.steps || [],
          label: `${pickText(ch.code, lang)} • ${idx + 1}`
        });
      } catch (_) {}
    });

    const chosenBank = preset.electivePick ? preset.bankChaps.slice(0, preset.electivePick) : preset.bankChaps;
    chosenBank.forEach((cid) => {
      const bank = (App.masterBank && App.masterBank[cid]) || [];
      if (!bank.length) return;
      const q = bank[preset.paper === 'p2' ? Math.min(1, bank.length - 1) : 0];
      const scheme = (q.scheme || []).slice(0, 4);
      items.push({
        idx: items.length,
        kind: 'rubric',
        chapId: cid,
        marks: avgMark,
        prompt: pickText(q.q, lang),
        scheme,
        mistakes: (q.mistakes && (q.mistakes[lang] || q.mistakes.bm)) || [],
        label: `${cid.toUpperCase()} • ${q.code || ''}`
      });
    });

    // Normalize marks sum exactly to preset.maxMarks
    if (items.length) {
      const sumBefore = items.reduce((s, it) => s + it.marks, 0);
      items[items.length - 1].marks = Math.max(1, items[items.length - 1].marks + (preset.maxMarks - sumBefore));
    }
    return items;
  }

  function startExam(presetId, lang, helpers) {
    clearTimer();
    const preset = getPreset(presetId);
    active = {
      preset,
      items: buildPaperItems(preset, lang),
      answers: {},
      rubricChecks: {},
      secondsLeft: preset.durationSec,
      paused: false,
      phase: 'taking',
      result: null
    };
    if (typeof setInterval === 'function') {
      timerId = setInterval(() => {
        if (active.phase !== 'taking' || active.paused) return;
        active.secondsLeft = Math.max(0, active.secondsLeft - 1);
        const clockEl = typeof document !== 'undefined' ? document.getElementById('exam-clock-val') : null;
        if (clockEl) clockEl.textContent = formatClock(active.secondsLeft);
        if (active.secondsLeft <= 0) {
          clearTimer();
          active.phase = active.items.some((i) => i.kind === 'rubric') ? 'rubric' : 'summary';
          if (helpers && helpers.render) helpers.render();
        }
      }, 1000);
    }
  }

  function computeResult(state) {
    const preset = active.preset;
    let earned = 0;
    const perItem = active.items.map((item) => {
      let itemEarned = 0;
      if (item.kind === 'auto') {
        const val = active.answers[item.idx] || '';
        const ok = item.checkFn
          ? Boolean(item.checkFn(val))
          : (U && U.checkAnswer ? U.checkAnswer(val, item.expectedRaw) : String(val).trim() === String(item.expectedRaw).trim());
        itemEarned = ok ? item.marks : 0;
        if (!ok && state && App.tuition && App.tuition.enqueueMistake) {
          App.tuition.enqueueMistake(state, {
            chapId: item.chapId,
            code: 'K',
            prompt: item.prompt,
            answer: item.answerDisplay,
            hint: item.steps[0] ? (item.steps[0].title || '') : '',
            explain: item.steps[0] ? (item.steps[0].why || '') : ''
          });
        }
      } else {
        const totalSteps = Math.max(1, item.scheme.length);
        let ticked = 0;
        item.scheme.forEach((_, si) => {
          if (active.rubricChecks[`${item.idx}:${si}`]) ticked++;
        });
        itemEarned = Math.round((ticked / totalSteps) * item.marks);
      }
      earned += itemEarned;
      return { item, itemEarned };
    });

    const pct = Math.min(100, Math.round((earned / Math.max(1, preset.maxMarks)) * 100));
    const gInfo = App.tuition && App.tuition.gradeFromPct
      ? App.tuition.gradeFromPct(pct)
      : { grade: pct >= 80 ? 'A' : pct >= 50 ? 'C' : 'G', color: '#1d4ed8' };
    return {
      earned,
      maxMarks: preset.maxMarks,
      pct,
      grade: gInfo.grade,
      color: gInfo.color,
      perItem
    };
  }

  function finalizeExam(state, helpers) {
    clearTimer();
    const res = computeResult(state);
    active.result = res;
    active.phase = 'summary';
    const today = App.gamify && App.gamify.formatLocalDate ? App.gamify.formatLocalDate(new Date()) : '';
    const t = App.tuition && App.tuition.ensureTuitionState ? App.tuition.ensureTuitionState(state) : null;
    if (t) {
      t.examHistory.unshift({
        id: active.preset.id,
        paper: active.preset.paper,
        titleBm: active.preset.title.bm,
        titleEn: active.preset.title.en,
        score: res.earned,
        maxMarks: res.maxMarks,
        pct: res.pct,
        grade: res.grade,
        date: today
      });
      if (t.examHistory.length > 30) t.examHistory = t.examHistory.slice(0, 30);
    }
    const xp = Math.max(15, Math.round(res.pct * 0.8));
    if (helpers && helpers.awardXP) helpers.awardXP(xp);
    else if (helpers && helpers.saveState) helpers.saveState();
    if (res.pct >= 50 && App.gamify && App.gamify.fireConfetti) App.gamify.fireConfetti();
    return res;
  }

  function renderArenaCardHtml(state, lang) {
    const bm = lang === 'bm';
    const L = (a, b) => (bm ? a : b);
    const t = App.tuition && App.tuition.ensureTuitionState ? App.tuition.ensureTuitionState(state) : { examHistory: [] };
    const hist = (t.examHistory || []).slice(0, 4);

    return `
      <section id="spm-exam-arena" class="card tc-arena-card">
        <div class="tc-eyebrow">🏆 ${L('ARENA PEPERIKSAAN SPM • BOS MINI & KERTAS PENUH', 'SPM EXAM ARENA • MINI BOSSES & FULL PAPERS')}</div>
        <h3 style="font-size:1.12rem;margin:4px 0;">${L('Latih Kelajuan & Semak Skema K1/N1 Seperti Exam Sebenar', 'Train Real Exam Speed & K1/N1 Marking Schemes')}</h3>
        <p class="tc-muted" style="margin-bottom:12px;">
          ${L('Setiap peperiksaan menggabungkan soalan kiraan automatik + semakan kendiri rubrik K1/N1, dan terus mengemas kini Meter Gred SPM anda.', 'Each exam blends auto-graded problems + interactive K1/N1 rubric marking and updates your live SPM Grade Forecast.')}
        </p>
        <div class="tc-exam-grid">
          ${PRESETS.map((p) => `
            <div class="tc-exam-tile ${p.id.startsWith('full') ? 'is-full' : ''}">
              <div class="tc-exam-tile-top">
                <span class="tc-exam-pill">${bm ? p.tierLabel.bm : p.tierLabel.en}</span>
                <span class="tc-exam-marks xp-num">${p.maxMarks}m • ${Math.round(p.durationSec / 60)} min</span>
              </div>
              <h4>${escapeHtml(bm ? p.title.bm : p.title.en)}</h4>
              <p>${escapeHtml(bm ? p.desc.bm : p.desc.en)}</p>
              <button type="button" class="btn ${p.id.startsWith('full') ? 'btn-primary' : 'btn-secondary'} btn-sm" data-start-exam="${p.id}">🚀 ${L('Mula Ujian', 'Start Exam')}</button>
            </div>
          `).join('')}
        </div>
        ${hist.length ? `
          <div class="tc-exam-hist">
            <strong>📜 ${L('Rekod Ujian Terkini:', 'Recent Exam History:')}</strong>
            <div class="tc-exam-hist-list">
              ${hist.map((h) => `<span class="tc-hist-chip xp-num">${escapeHtml(bm ? h.titleBm : h.titleEn)}: <strong>${h.grade} (${h.pct}%)</strong></span>`).join('')}
            </div>
          </div>
        ` : ''}
      </section>
    `;
  }

  function renderSessionView(container, state, lang) {
    const bm = lang === 'bm';
    const L = (a, b) => (bm ? a : b);
    const preset = active.preset;
    if (!preset) {
      container.innerHTML = renderArenaCardHtml(state, lang);
      return;
    }

    if (active.phase === 'summary' && active.result) {
      const r = active.result;
      container.innerHTML = `
        <div id="spm-exam-root" class="tc-session-card anim-in">
          <div class="tc-session-top">
            <button type="button" class="btn btn-outline btn-sm" data-exit-exam="1">← ${L('Kembali ke Arena', 'Back to Arena')}</button>
            <span class="tc-step-badge">${escapeHtml(bm ? preset.title.bm : preset.title.en)}</span>
          </div>
          <div class="tc-summary-center">
            ${App.tuition ? App.tuition.renderCikguAvatarSvg(r.pct >= 50 ? 'celebrate' : 'repair', 66) : ''}
            <h2>${L('Keputusan Peperiksaan Simulasi', 'Mock Exam Results')}</h2>
            <div class="tc-grade-badge" style="--grade-col:${r.color};margin:10px auto;">
              <span class="tc-grade-letter">${r.grade}</span>
              <span class="tc-grade-pct xp-num">${r.earned}/${r.maxMarks} (${r.pct}%)</span>
            </div>
            <p class="tc-muted">${L('Meter Gred SPM langsung anda di Halaman Utama telah dikemas kini! Soalan automatik yang salah dihantar ke Klinik Baiki Kesilapan.', 'Your live SPM Grade Forecast on Home is now updated! Missed auto-graded items were queued in your Mistake Repair Clinic.')}</p>
            <div class="tc-cta-row" style="justify-content:center;margin-top:14px;">
              <button type="button" class="btn btn-outline" data-start-exam="${preset.id}">🔄 ${L('Ulang Kertas Ini', 'Retake Paper')}</button>
              <button type="button" class="btn btn-primary" data-exit-exam="1">${L('Selesai & Kembali', 'Done & Return')}</button>
            </div>
          </div>
        </div>
      `;
      return;
    }

    if (active.phase === 'rubric') {
      const rubricItems = active.items.filter((i) => i.kind === 'rubric');
      container.innerHTML = `
        <div id="spm-exam-root" class="tc-session-card anim-in">
          <div class="tc-session-top">
            <button type="button" class="btn btn-outline btn-sm" data-exit-exam="1">✕ ${L('Keluar', 'Exit')}</button>
            <span class="tc-step-badge">📋 ${L('Semakan Skema K1/N1', 'K1/N1 Rubric Self-Check')}</span>
          </div>
          <p class="tc-muted" style="margin-bottom:12px;">${L('Tandakan langkah K1/N1 yang berjaya anda tulis pada kertas conteng sebelum menjana gred akhir:', 'Tick every K1/N1 step you matched on your rough paper before calculating your final grade:')}</p>
          ${rubricItems.map((it) => `
            <div class="tc-exam-q-card">
              <div class="tc-ex-header"><strong>${escapeHtml(it.label)}</strong><span class="tc-marks-pill">[${it.marks}m]</span></div>
              <div class="tc-problem-card" style="margin:6px 0;">${renderRich(it.prompt)}</div>
              <div class="tc-muted" style="font-size:0.82rem;margin-bottom:6px;"><strong>${L('Jawapan anda:', 'Your notes:')}</strong> ${escapeHtml(active.answers[it.idx] || '—')}</div>
              <div class="tc-rubric-list">
                ${it.scheme.map((st, si) => {
                  const key = `${it.idx}:${si}`;
                  const checked = Boolean(active.rubricChecks[key]);
                  return `<label class="tc-rubric-row ${checked ? 'checked' : ''}">
                    <input type="checkbox" data-exam-rubric="${key}" ${checked ? 'checked' : ''}>
                    <span class="spm-badge spm-${st.badge || 'K1'}">${escapeHtml(st.badge || 'K1')}</span>
                    <span>${renderRich(pickText(st, lang))}</span>
                  </label>`;
                }).join('')}
              </div>
            </div>
          `).join('')}
          <div class="tc-beat-footer">
            <button type="button" class="btn btn-primary" data-exam-finalize="1">🏆 ${L('Kira Gred Akhir SPM →', 'Calculate Final SPM Grade →')}</button>
          </div>
        </div>
      `;
      return;
    }

    // Active taking phase
    container.innerHTML = `
      <div id="spm-exam-root" class="tc-session-card anim-in">
        <div class="tc-session-top">
          <button type="button" class="btn btn-outline btn-sm" data-exit-exam="1">← ${L('Keluar', 'Exit')}</button>
          <div class="tc-exam-clock-wrap">
            <span id="exam-clock-val" class="tc-exam-clock xp-num">${formatClock(active.secondsLeft)}</span>
            <button type="button" class="btn btn-outline btn-sm" data-exam-pause="1">${active.paused ? '▶ ' + L('Sambung', 'Resume') : '⏸ ' + L('Rehat', 'Pause')}</button>
          </div>
        </div>
        <h2 style="font-size:1.15rem;margin-bottom:10px;">${escapeHtml(bm ? preset.title.bm : preset.title.en)} (${preset.maxMarks}m)</h2>
        ${active.items.map((it, pos) => `
          <div class="tc-exam-q-card">
            <div class="tc-ex-header">
              <span class="tc-step-badge">${L(`Soalan ${pos + 1}`, `Q${pos + 1}`)} • ${escapeHtml(it.label)}</span>
              <span class="tc-marks-pill">[${it.marks}m]</span>
            </div>
            <div class="tc-problem-card" style="margin:6px 0;">${renderRich(it.prompt)}</div>
            ${it.kind === 'auto'
              ? `<input type="text" class="math-input" data-exam-ans="${it.idx}" value="${escapeHtml(active.answers[it.idx] || '')}" placeholder="${L('Jawapan akhir...', 'Final answer...')}">`
              : `<textarea class="math-input" rows="2" data-exam-ans="${it.idx}" placeholder="${L('Catatan jalan kerja K1/N1 ringkas...', 'Rough K1/N1 working notes...')}">${escapeHtml(active.answers[it.idx] || '')}</textarea>`}
          </div>
        `).join('')}
        <div class="tc-beat-footer">
          <button type="button" class="btn btn-primary" data-exam-submit="1">✅ ${L('Hantar & Semak Kertas →', 'Submit & Grade Paper →')}</button>
        </div>
      </div>
    `;
  }

  function handleInput(e) {
    const idxAttr = e.target.getAttribute && e.target.getAttribute('data-exam-ans');
    if (idxAttr !== null && idxAttr !== undefined) {
      active.answers[idxAttr] = e.target.value;
      return true;
    }
    const rubKey = e.target.getAttribute && e.target.getAttribute('data-exam-rubric');
    if (rubKey) {
      active.rubricChecks[rubKey] = Boolean(e.target.checked);
      return true;
    }
    return false;
  }

  function handleClick(e, state, lang, helpers) {
    if (e.target.closest && e.target.closest('[data-exam-pause]')) {
      active.paused = !active.paused;
      helpers?.render?.();
      return true;
    }
    if (e.target.closest && e.target.closest('[data-exam-submit]')) {
      const hasRubric = active.items.some((i) => i.kind === 'rubric');
      if (hasRubric) {
        clearTimer();
        active.phase = 'rubric';
      } else {
        finalizeExam(state, helpers);
      }
      helpers?.render?.();
      return true;
    }
    if (e.target.closest && e.target.closest('[data-exam-finalize]')) {
      finalizeExam(state, helpers);
      helpers?.render?.();
      return true;
    }
    return false;
  }

  App.examSim = {
    PRESETS,
    getPreset,
    buildPaperItems,
    startExam,
    finalizeExam,
    unmount: clearTimer,
    renderArenaCardHtml,
    renderSessionView,
    handleInput,
    handleClick,
    _getActive: () => active
  };
})(window.AddMathApp);
