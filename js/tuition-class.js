/**
 * AddMath Mudah v6.0 — 4-Beat Interactive Tuition Class, K1/N1 Working Builder
 * & Spaced-Repetition Mistake Repair Clinic.
 * Pure zero-build IIFE attaching to window.AddMathApp.tuitionClass.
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

  // Deterministic simple hash for stable option shuffling
  function hashStr(str) {
    let h = 2166136261;
    const s = String(str || '');
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function deterministicShuffle(arr, seedStr) {
    const out = arr.slice();
    let s = hashStr(seedStr) || 1;
    for (let i = out.length - 1; i > 0; i--) {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      const j = s % (i + 1);
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  function buildK1N1Exercises(chapId, lang) {
    const bank = (App.masterBank && App.masterBank[chapId]) || [];
    if (!bank.length) return [];
    const chosen = bank.slice(0, 2);
    const otherStepsPool = [];
    bank.forEach((item, bi) => {
      (item.scheme || []).forEach((st, si) => {
        otherStepsPool.push({
          bi,
          si,
          badge: st.badge || 'K1',
          text: pickText(st, lang)
        });
      });
    });

    const goodHabits = lang === 'bm'
      ? [
        'Tulis langkah kaedah dengan jelas (K1) sebelum menilai jawapan akhir.',
        'Semak tanda positif/negatif dan unit pada setiap baris kiraan.',
        'Pastikan syarat domain/julat soalan dipatuhi sepenuhnya.'
      ]
      : [
        'Write every method step clearly (K1) before evaluating the final value.',
        'Double-check positive/negative signs and units on each working line.',
        'Verify domain, quadrant, or sign restrictions from the question.'
      ];

    return chosen.map((q, qPos) => {
      const mistakesArr = (q.mistakes && (q.mistakes[lang] || q.mistakes.bm)) || [];
      const realMistake = mistakesArr[0] || (lang === 'bm' ? 'Mengabaikan tanda negatif.' : 'Ignoring the negative sign.');
      const trapChoices = deterministicShuffle([
        { text: realMistake, isTrap: true },
        { text: goodHabits[0], isTrap: false },
        { text: goodHabits[1], isTrap: false }
      ], `${chapId}:trap:${qPos}:${lang}`);

      const rawScheme = (q.scheme || []).slice(0, 3);
      const steps = rawScheme.map((st, sIdx) => {
        const correctText = pickText(st, lang);
        const distractors = [];
        // Prefer real mistakes/other steps from same chapter
        for (let k = 0; k < mistakesArr.length && distractors.length < 1; k++) {
          const mt = String(mistakesArr[k]);
          if (mt && mt !== correctText && !distractors.includes(mt)) distractors.push(mt);
        }
        for (let p = 0; p < otherStepsPool.length && distractors.length < 2; p++) {
          const cand = otherStepsPool[(p + qPos * 3 + sIdx) % otherStepsPool.length];
          if (cand.bi !== qPos && cand.text && cand.text !== correctText && !distractors.includes(cand.text)) {
            distractors.push(cand.text);
          }
        }
        while (distractors.length < 2) {
          distractors.push(
            lang === 'bm'
              ? `Terus tulis jawapan tanpa tunjuk kaedah (${distractors.length + 1}).`
              : `Skip working and guess final value (${distractors.length + 1}).`
          );
        }
        const options = deterministicShuffle([
          { text: correctText, isCorrect: true, badge: st.badge || 'K1' },
          { text: distractors[0], isCorrect: false, badge: '' },
          { text: distractors[1], isCorrect: false, badge: '' }
        ], `${chapId}:k1:${qPos}:${sIdx}:${lang}`);

        return {
          badge: st.badge || 'K1',
          correctText,
          why: st.why ? pickText(st.why, lang) : '',
          options
        };
      });

      return {
        code: q.code || String(qPos + 1),
        marks: q.marks || 3,
        topic: pickText(q.topic, lang),
        qText: pickText(q.q, lang),
        trapChoices,
        trapExplain: realMistake,
        steps
      };
    });
  }

  function getTierForChapter(chapId) {
    if (!App.tuition || !Array.isArray(App.tuition.PHASES)) return 1;
    for (const ph of App.tuition.PHASES) {
      if (ph.chapters.includes(chapId)) return ph.tier || 1;
    }
    return 1;
  }

  // Session state for 4-beat Tuition Class
  let classState = {
    chapId: 'f4-c1',
    beat: 1, // 1 | 2 | 3 | 4 | 5 (summary)
    hookAnswer: null,
    k1ExIdx: 0,
    k1Sub: 'trap', // 'trap' | 'build'
    k1TrapPicked: null,
    k1TrapSolved: false,
    k1StepIdx: 0,
    k1StepFeedback: null, // { ok, msg }
    k1CompletedSteps: [],
    k1Finished: false,
    exitQuestions: [],
    exitIdx: 0,
    exitDraft: '',
    exitLocked: false,
    exitResult: null, // { ok, msg, expected, rescuePill }
    exitScore: 0,
    exitHintShown: false
  };

  // Session state for Mistake Repair Clinic
  let repairState = {
    draft: '',
    hintShown: false,
    feedback: null, // { ok, msg, expected }
    sessionFixed: 0,
    currentId: null
  };

  function generateExitTicket(chapId, lang) {
    const ch = (App.chapters || []).find((c) => c.id === chapId);
    if (!ch || typeof ch.generateQuestion !== 'function') return [];
    const tier = getTierForChapter(chapId);
    const list = [];
    for (let i = 0; i < 3; i++) {
      try {
        const q = ch.generateQuestion(tier, lang);
        if (q) list.push(q);
      } catch (_) {}
    }
    return list;
  }

  function openClass(chapId, lang, startBeat) {
    const validChap = (App.chapters || []).some((c) => c.id === chapId) ? chapId : 'f4-c1';
    const beatNum = Number(startBeat) >= 1 && Number(startBeat) <= 4 ? Number(startBeat) : 1;
    if (beatNum === 4 && classState.chapId === validChap && classState.exitQuestions.length) {
      classState.beat = 4;
      return;
    }
    classState = {
      chapId: validChap,
      beat: beatNum,
      hookAnswer: null,
      k1ExIdx: 0,
      k1Sub: 'trap',
      k1TrapPicked: null,
      k1TrapSolved: false,
      k1StepIdx: 0,
      k1StepFeedback: null,
      k1CompletedSteps: [],
      k1Finished: false,
      exitQuestions: generateExitTicket(validChap, lang),
      exitIdx: 0,
      exitDraft: '',
      exitLocked: false,
      exitResult: null,
      exitScore: 0,
      exitHintShown: false
    };
  }

  function openRepairClinic() {
    repairState = {
      draft: '',
      hintShown: false,
      feedback: null,
      sessionFixed: 0,
      currentId: null
    };
  }

  function renderClassView(container, state, lang) {
    const bm = lang === 'bm';
    const L = (a, b) => (bm ? a : b);
    const ch = (App.chapters || []).find((c) => c.id === classState.chapId) || (App.chapters || [])[0];
    if (!ch) {
      container.innerHTML = `<div class="card">${L('Bab tidak ditemui.', 'Chapter not found.')}</div>`;
      return;
    }
    const t = App.tuition && App.tuition.ensureTuitionState ? App.tuition.ensureTuitionState(state) : null;
    const clinic = (App.teacherClinic && App.teacherClinic[ch.id]) || null;
    const mapEntry = (App.tuition && App.tuition.CHAPTER_GAME_MAP && App.tuition.CHAPTER_GAME_MAP[ch.id]) || { gameId: 'func-factory', level: 1, mode: 'easy' };
    const gameObj = App.games && Array.isArray(App.games.registry)
      ? App.games.registry.find((g) => g.id === mapEntry.gameId)
      : null;

    const beats = [
      { n: 1, lbl: L('1. Hook Visual', '1. Visual Hook') },
      { n: 2, lbl: L('2. Bina K1/N1', '2. K1/N1 Builder') },
      { n: 3, lbl: L('3. Misi Game', '3. Game Mission') },
      { n: 4, lbl: L('4. Tiket Keluar', '4. Exit Ticket') }
    ];

    const stepper = `
      <div class="tc-stepper" role="navigation" aria-label="${L('4 Langkah Kelas Tuisyen', '4 Tuition Class Beats')}">
        ${beats.map((b) => `<button type="button" class="tc-step-pill ${classState.beat === b.n ? 'active' : ''} ${classState.beat > b.n ? 'done' : ''}" data-tc-beat="${b.n}">${classState.beat > b.n ? '✅ ' : ''}${b.lbl}</button>`).join('')}
      </div>
    `;

    let body = '';

    // BEAT 1 — Cikgu Visual Hook
    if (classState.beat === 1) {
      const mm = clinic && clinic.mentalModels && clinic.mentalModels[0] ? clinic.mentalModels[0] : null;
      const qc = App.onboarding && App.onboarding.getPosterQuickCheck ? App.onboarding.getPosterQuickCheck(ch.id) : null;
      const qcOpts = qc ? (bm ? qc.options.bm : qc.options.en) : [];
      const cikguSvg = App.tuition ? App.tuition.renderCikguAvatarSvg('welcome', 58) : '';

      body = `
        <div class="tc-beat-panel anim-in">
          <div class="tc-cikgu-row" style="margin-bottom:12px;">
            ${cikguSvg}
            <div class="tc-cikgu-bubble">
              <div class="tc-cikgu-name">🎬 ${L('Langkah 1 (2 min): Faham Gambaran Besar', 'Beat 1 (2 min): See the Big Picture')}</div>
              <p class="tc-cikgu-msg">${renderRich(clinic ? pickText(clinic.painSummary, lang) : pickText(ch.subtitle, lang))}</p>
            </div>
          </div>

          ${mm ? `
            <div class="tc-hook-card">
              <div class="tc-hook-tag">${mm.icon || '💡'} ${escapeHtml(pickText(mm.tag, lang))}</div>
              <h3>${renderRich(pickText(mm.title, lang))}</h3>
              <p>${renderRich(pickText(mm.desc, lang))}</p>
            </div>
          ` : ''}

          ${clinic && clinic.poster ? `
            <div class="tc-poster-mini">
              <img src="${escapeHtml(clinic.poster)}" alt="${escapeHtml(pickText(clinic.posterTitle, lang))}" loading="lazy">
              <button type="button" class="btn btn-outline btn-sm" data-open-poster="${ch.id}">🔍 ${L('Zum Poster Penuh', 'Zoom Full Poster')}</button>
            </div>
          ` : ''}

          ${qc ? `
            <div class="tc-sanity-box">
              <div class="tc-sanity-kicker">⚡ ${L('Semakan Pantas (1 Soalan):', 'Quick Sanity Check (1Q):')}</div>
              <div class="tc-q-prompt" style="margin-top:6px;">${renderRich(pickText(qc.q, lang))}</div>
              <div class="tc-choice-list">
                ${qcOpts.map((opt, idx) => {
                  let cls = 'btn btn-outline tc-choice-btn';
                  let ico = '';
                  if (classState.hookAnswer !== null) {
                    if (idx === qc.ans) { cls += ' is-correct'; ico = '✅'; }
                    else if (idx === classState.hookAnswer) { cls += ' is-wrong'; ico = '💡'; }
                  }
                  return `<button type="button" class="${cls}" data-tc-hook-opt="${idx}"><span>${renderRich(opt)}</span><span>${ico}</span></button>`;
                }).join('')}
              </div>
              ${classState.hookAnswer !== null ? `
                <div class="tc-feedback ${classState.hookAnswer === qc.ans ? 'ok' : 'warn'} anim-in">
                  <strong>${classState.hookAnswer === qc.ans ? L('Fokus mantap! +10 XP', 'Sharp eye! +10 XP') : L('Bagus cuba! Ingat tip ini:', 'Nice try! Remember this:')}</strong>
                  <div>${renderRich(pickText(qc.explain, lang))}</div>
                </div>
              ` : ''}
            </div>
          ` : ''}

          <div class="tc-beat-footer">
            <button type="button" class="btn btn-primary" data-tc-beat="2">${L('Seterusnya: Bina Kerja K1/N1 →', 'Next: K1/N1 Working Builder →')}</button>
          </div>
        </div>
      `;
    } else if (classState.beat === 2) {
      // BEAT 2 — Interactive K1/N1 Working Builder
      const exercises = buildK1N1Exercises(ch.id, lang);
      const ex = exercises[classState.k1ExIdx] || exercises[0];
      if (!ex) {
        body = `<div class="tc-beat-panel"><p>${L('Tiada soalan K1/N1 buat masa ini.', 'No K1/N1 items available.')}</p><button type="button" class="btn btn-primary" data-tc-beat="3">${L('Terus ke Misi Game →', 'Continue to Game Mission →')}</button></div>`;
      } else if (classState.k1Finished) {
        body = `
          <div class="tc-beat-panel tc-summary-center anim-in">
            ${App.tuition ? App.tuition.renderCikguAvatarSvg('cheer', 64) : ''}
            <h3>${L('Mantap! Kerja K1/N1 Dikuasai! 🎉', 'Awesome! K1/N1 Working Locked In! 🎉')}</h3>
            <p class="tc-muted">${L('Anda sudah tahu perangkap biasa & urutan markah kaedah K1/N1 untuk bab ini (+25 XP).', 'You spotted the common exam traps and assembled the K1/N1 working steps (+25 XP).')}</p>
            <button type="button" class="btn btn-primary" data-tc-beat="3">${L('Langkah 3: Misi Game Bab Ini →', 'Beat 3: Chapter Game Mission →')}</button>
          </div>
        `;
      } else {
        const curStep = ex.steps[classState.k1StepIdx];
        body = `
          <div class="tc-beat-panel anim-in">
            <div class="tc-ex-header">
              <span class="tc-step-badge">🧱 ${L(`Latihan K1/N1 • Soalan ${classState.k1ExIdx + 1}/${exercises.length}`, `K1/N1 Builder • Item ${classState.k1ExIdx + 1}/${exercises.length}`)}</span>
              <span class="tc-marks-pill">[${ex.marks} ${L('markah', 'marks')}]</span>
            </div>
            <div class="tc-problem-card">
              <div class="tc-skill-tag">${escapeHtml(ex.code)} • ${escapeHtml(ex.topic)}</div>
              <div>${renderRich(ex.qText)}</div>
            </div>

            ${classState.k1Sub === 'trap' ? `
              <div class="tc-sub-card">
                <h4>🕵️ ${L('Sub-langkah A: Kesan & Matikan Perangkap Lazim!', 'Sub-step A: Spot & Disarm the Common Trap!')}</h4>
                <p class="tc-muted">${L('Antara 3 tabiat ini, yang mana KESILAPAN biasa yang menyebabkan hilang markah?', 'Which of these 3 statements is a common mistake that loses SPM marks?')}</p>
                <div class="tc-choice-list">
                  ${ex.trapChoices.map((tc, idx) => {
                    let cls = 'btn btn-outline tc-choice-btn tc-wrap-btn';
                    let ico = '';
                    if (classState.k1TrapPicked === idx) {
                      cls += tc.isTrap ? ' is-correct' : ' is-wrong';
                      ico = tc.isTrap ? '✅' : '↻';
                    }
                    return `<button type="button" class="${cls}" data-tc-trap-opt="${idx}"><span>${renderRich(tc.text)}</span><span>${ico}</span></button>`;
                  }).join('')}
                </div>
                ${classState.k1TrapSolved ? `
                  <div class="tc-feedback ok anim-in">
                    <strong>✅ ${L('Perangkap dikesan! Sekarang jom susun jalan kerja K1/N1.', 'Trap disarmed! Now let’s build the K1/N1 working.')}</strong>
                    <div style="margin-top:8px;">
                      <button type="button" class="btn btn-primary btn-sm" data-tc-start-build="1">${L('Mula Bina Langkah K1/N1 →', 'Build K1/N1 Steps →')}</button>
                    </div>
                  </div>
                ` : (classState.k1TrapPicked !== null ? `
                  <div class="tc-feedback warn anim-in">${L('Itu sebenarnya tabiat baik! Cari pernyataan yang menggambarkan kesilapan biasa pelajar.', 'That one is actually a good habit! Pick the statement describing a student mistake.')}</div>
                ` : '')}
              </div>
            ` : `
              <div class="tc-sub-card">
                <h4>🏗️ ${L(`Sub-langkah B: Pilih Baris Kerja ${classState.k1StepIdx + 1}/${ex.steps.length}`, `Sub-step B: Pick Working Line ${classState.k1StepIdx + 1}/${ex.steps.length}`)}</h4>
                ${classState.k1CompletedSteps.length ? `
                  <div class="tc-locked-lines">
                    ${classState.k1CompletedSteps.map((ls) => `
                      <div class="tc-locked-line">
                        <span class="tc-mark-stamp spm-${ls.badge}">${ls.badge} ✓</span>
                        <div>
                          <div>${renderRich(ls.text)}</div>
                          ${ls.why ? `<small class="tc-muted">💡 ${renderRich(ls.why)}</small>` : ''}
                        </div>
                      </div>
                    `).join('')}
                  </div>
                ` : ''}
                ${curStep ? `
                  <p class="tc-muted" style="margin:8px 0;">${L('Ketik baris kerja yang betul seterusnya untuk dapat cop markah:', 'Tap the correct next working line to stamp your mark:')}</p>
                  <div class="tc-choice-list">
                    ${curStep.options.map((op, idx) => `
                      <button type="button" class="btn btn-outline tc-choice-btn tc-wrap-btn" data-tc-build-opt="${idx}">
                        <span>${renderRich(op.text)}</span>
                      </button>
                    `).join('')}
                  </div>
                  ${classState.k1StepFeedback ? `
                    <div class="tc-feedback ${classState.k1StepFeedback.ok ? 'ok' : 'warn'} anim-in">${renderRich(classState.k1StepFeedback.msg)}</div>
                  ` : ''}
                ` : ''}
              </div>
            `}
          </div>
        `;
      }
    } else if (classState.beat === 3) {
      // BEAT 3 — Targeted Arcade Game Mission
      const gTitle = gameObj ? pickText(gameObj.title, lang) : mapEntry.gameId;
      const gDone = Boolean(t && t.classesDone[ch.id] && t.classesDone[ch.id].gameDone);
      body = `
        <div class="tc-beat-panel anim-in">
          <div class="tc-game-bridge">
            <div class="tc-eyebrow">🎮 ${L('Langkah 3 (5 min): Misi Arked Interaktif', 'Beat 3 (5 min): Interactive Arcade Mission')}</div>
            <h3>${escapeHtml(gTitle)} • Level ${mapEntry.level}</h3>
            <p class="tc-muted">
              ${L(
                `Mainkan level yang dipadankan terus dengan ${ch.code.bm} (${ch.title.bm}). Selepas menang atau tamat, ketik butang kembali di atas skrin game untuk terus ke Tiket Keluar.`,
                `Play the exact Canvas game level mapped to ${ch.code.en} (${ch.title.en}). Tap the top return bar afterward to jump right into Beat 4 Exit Ticket.`
              )}
            </p>
            ${gDone ? `<div class="tc-feedback ok">✅ ${L('Misi Game bab ini sudah pernah ditawan! Anda boleh ulang atau terus ke Langkah 4.', 'Chapter game mission cleared! Replay anytime or continue to Beat 4.')}</div>` : ''}
            <div class="tc-cta-row" style="margin-top:12px;">
              <button type="button" class="btn btn-secondary" data-tc-launch-game="${mapEntry.gameId}" data-tc-game-lvl="${mapEntry.level}" data-tc-game-mode="${mapEntry.mode}">🎮 ${L('Mula Misi Game Bab Ini →', 'Launch Chapter Game Mission →')}</button>
              <button type="button" class="btn btn-outline" data-tc-beat="4">${L('Terus ke Tiket Keluar (Langkah 4) →', 'Skip to Exit Ticket (Beat 4) →')}</button>
            </div>
          </div>
        </div>
      `;
    } else if (classState.beat === 4) {
      // BEAT 4 — Solo Exit Ticket (3 TP-scaled questions)
      const q = classState.exitQuestions[classState.exitIdx];
      if (!q) {
        body = `<div class="tc-beat-panel"><button type="button" class="btn btn-primary" data-tc-beat="5">${L('Lihat Rumusan Kelas →', 'See Class Summary →')}</button></div>`;
      } else {
        body = `
          <div class="tc-beat-panel anim-in">
            <div class="tc-ex-header">
              <span class="tc-step-badge xp-num">🏁 ${L(`Tiket Keluar ${classState.exitIdx + 1}/${classState.exitQuestions.length}`, `Exit Ticket ${classState.exitIdx + 1}/${classState.exitQuestions.length}`)}</span>
              <span class="tc-marks-pill">${escapeHtml(q.tpLabel || 'TP')}</span>
            </div>
            <div class="tc-problem-card">${renderRich(q.prompt)}</div>
            <label for="tc-exit-inp" class="tc-label">${L('Jawapan Anda:', 'Your Answer:')}</label>
            <input id="tc-exit-inp" type="text" class="math-input" value="${escapeHtml(classState.exitDraft)}" placeholder="${escapeHtml(q.placeholder ? pickText(q.placeholder, lang) : L('Masukkan jawapan...', 'Enter your answer...'))}" ${classState.exitLocked ? 'disabled' : ''}>
            <div class="keypad-row">
              ${['-', '/', '.', 'π', 'sqrt('].map((k) => `<button type="button" class="key-chip" data-tc-key="${k}" ${classState.exitLocked ? 'disabled' : ''}>${k === 'sqrt(' ? '√(' : k}</button>`).join('')}
            </div>
            <div class="tc-cta-row">
              ${!classState.exitLocked ? `<button type="button" class="btn btn-primary" data-tc-exit-check="1">✅ ${L('Semak Jawapan', 'Check Answer')}</button>` : ''}
              <button type="button" class="btn btn-outline btn-sm" data-tc-exit-hint="1">💡 ${L('Petunjuk', 'Hint')}</button>
            </div>
            ${classState.exitHintShown && q.steps && q.steps[0] ? `
              <div class="tc-rule-box" style="margin-top:10px;">
                <strong>💡 ${L('Langkah Pertama:', 'First Step:')}</strong> ${renderRich(q.steps[0].title || q.steps[0].why || '')}
              </div>
            ` : ''}
            ${classState.exitResult ? `
              <div class="tc-feedback ${classState.exitResult.ok ? 'ok' : 'warn'} anim-in">
                <strong>${escapeHtml(classState.exitResult.msg)}</strong>
                ${!classState.exitResult.ok && classState.exitResult.expected ? `<div>${L('Jawapan tepat:', 'Correct value:')} <strong>${escapeHtml(classState.exitResult.expected)}</strong></div>` : ''}
                ${!classState.exitResult.ok && classState.exitResult.rescuePill ? `
                  <div style="margin-top:8px;">
                    <button type="button" class="btn btn-outline btn-sm" data-start-alg="${classState.exitResult.rescuePill.missionId}">${escapeHtml(classState.exitResult.rescuePill.cta)}</button>
                  </div>
                ` : ''}
                <div style="margin-top:10px;">
                  <button type="button" class="btn btn-primary btn-sm" data-tc-exit-next="1">${classState.exitIdx + 1 < classState.exitQuestions.length ? L('Soalan Seterusnya →', 'Next Question →') : L('Tamatkan Kelas →', 'Complete Class →')}</button>
                </div>
              </div>
            ` : ''}
          </div>
        `;
      }
    } else {
      // BEAT 5 — Class Summary
      const passed = classState.exitScore >= 2;
      const forecast = App.tuition ? App.tuition.computeSpmGradeForecast(state, App.chapters) : { grade: 'G', pct: 0 };
      const nextMission = App.tuition ? App.tuition.getNextRecommendedMission(state, App.chapters) : null;
      body = `
        <div class="tc-beat-panel tc-summary-center anim-in">
          ${App.tuition ? App.tuition.renderCikguAvatarSvg(passed ? 'celebrate' : 'repair', 70) : ''}
          <h2>${passed ? L('Kelas Tuisyen Selesai! 🎉', 'Tuition Class Complete! 🎉') : L('Kerja Keras Hebat — Teruskan Repair!', 'Great Effort — Keep Repairing!')}</h2>
          <div class="tc-big-score xp-num">${classState.exitScore} / ${Math.max(1, classState.exitQuestions.length)}</div>
          <p class="tc-muted">
            ${passed
              ? L(`Tahniah! Anggaran gred SPM semasa anda kini ${forecast.grade} (${forecast.pct}%).`, `Awesome! Your live SPM readiness forecast is now ${forecast.grade} (${forecast.pct}%).`)
              : L('Soalan yang terlepas telah dimasukkan ke Klinik Baiki Kesilapan supaya anda boleh cuba semula (+20 Comeback XP).', 'Any missed questions were added to your Mistake Repair Clinic for calm spaced repetition (+20 Comeback XP).')}
          </p>
          <div class="tc-cta-row" style="justify-content:center;margin-top:14px;">
            <button type="button" class="btn btn-outline" data-exit-tuition="1">← ${L('Kembali ke Kempen', 'Back to Campaign')}</button>
            ${nextMission && nextMission.type === 'class' ? `<button type="button" class="btn btn-primary" data-start-tuition-class="${nextMission.id}">${L('Kelas Seterusnya →', 'Next Class →')}</button>` : ''}
            ${nextMission && nextMission.type === 'exam' ? `<button type="button" class="btn btn-primary" data-start-exam="${nextMission.id}">${L('Ke Arena Peperiksaan →', 'Go to Exam Arena →')}</button>` : ''}
          </div>
        </div>
      `;
    }

    container.innerHTML = `
      <div id="tuition-class-root" class="tc-session-card">
        <div class="tc-session-top">
          <button type="button" class="btn btn-outline btn-sm" data-exit-tuition="1">← ${L('Kembali ke Kempen', 'Back to Campaign')}</button>
          <span class="tc-step-badge">${escapeHtml(pickText(ch.code, lang))}: ${escapeHtml(pickText(ch.title, lang))}</span>
        </div>
        ${stepper}
        ${body}
      </div>
    `;
  }

  function renderRepairView(container, state, lang) {
    const bm = lang === 'bm';
    const L = (a, b) => (bm ? a : b);
    const due = App.tuition ? App.tuition.getDueMistakes(state) : [];
    const cikguSvg = App.tuition ? App.tuition.renderCikguAvatarSvg(due.length ? 'repair' : 'celebrate', 58) : '';

    if (!due.length && !repairState.feedback) {
      container.innerHTML = `
        <div id="tuition-repair-root" class="tc-session-card anim-in">
          <div class="tc-session-top">
            <button type="button" class="btn btn-outline btn-sm" data-exit-tuition="1">← ${L('Kembali ke Kempen', 'Back to Campaign')}</button>
            <span class="tc-step-badge">🛠️ ${L('Klinik Baiki Kesilapan', 'Mistake Repair Clinic')}</span>
          </div>
          <div class="tc-summary-center">
            ${cikguSvg}
            <h2>${L('Semua Kesilapan Telah Dibaiki! 🎉', 'All Due Mistakes Repaired! 🎉')}</h2>
            <p class="tc-muted">${L(`Rekod comeback anda: ${repairState.sessionFixed} soalan sesi ini. Kembali esok jika ada ulangan berjadual.`, `Session comebacks: ${repairState.sessionFixed}. Check back tomorrow if spaced items return.`)}</p>
            <button type="button" class="btn btn-primary" data-exit-tuition="1">${L('Kembali ke Kempen Tuisyen →', 'Return to Campaign →')}</button>
          </div>
        </div>
      `;
      return;
    }

    if (repairState.feedback) {
      container.innerHTML = `
        <div id="tuition-repair-root" class="tc-session-card anim-in">
          <div class="tc-session-top">
            <button type="button" class="btn btn-outline btn-sm" data-exit-tuition="1">← ${L('Kembali ke Kempen', 'Back to Campaign')}</button>
            <span class="tc-step-badge xp-num">🛠️ ${L(`Tinggal ${due.length} soalan`, `${due.length} due`)}</span>
          </div>
          <div class="tc-cikgu-row" style="margin-bottom:12px;">
            ${cikguSvg}
            <div class="tc-cikgu-bubble">
              <div class="tc-cikgu-name">🔥 ${L('Mod Comeback (+20 XP)', 'Comeback Mode (+20 XP)')}</div>
              <p class="tc-cikgu-msg">${escapeHtml(repairState.feedback.msg)}</p>
            </div>
          </div>
          <div class="tc-feedback ${repairState.feedback.ok ? 'ok' : 'warn'} anim-in">
            <strong>${escapeHtml(repairState.feedback.msg)}</strong>
            ${repairState.feedback.expected ? `<div>${L('Jawapan:', 'Answer:')} <strong>${escapeHtml(repairState.feedback.expected)}</strong></div>` : ''}
            <div style="margin-top:10px;">
              <button type="button" class="btn btn-primary btn-sm" data-tc-repair-next="1">${due.length ? L('Soalan Seterusnya →', 'Next Card →') : L('Lihat Rumusan →', 'See Summary →')}</button>
            </div>
          </div>
        </div>
      `;
      return;
    }

    const card = due[0];
    repairState.currentId = card.id;
    container.innerHTML = `
      <div id="tuition-repair-root" class="tc-session-card anim-in">
        <div class="tc-session-top">
          <button type="button" class="btn btn-outline btn-sm" data-exit-tuition="1">← ${L('Kembali ke Kempen', 'Back to Campaign')}</button>
          <span class="tc-step-badge xp-num">🛠️ ${L(`Tinggal ${due.length} soalan`, `${due.length} due`)}</span>
        </div>
        <div class="tc-cikgu-row" style="margin-bottom:12px;">
          ${cikguSvg}
          <div class="tc-cikgu-bubble">
            <div class="tc-cikgu-name">🔥 ${L('Mod Comeback (+20 XP)', 'Comeback Mode (+20 XP)')}</div>
            <p class="tc-cikgu-msg">${L('Jawab dengan tenang! Setiap soalan yang berjaya dibaiki 3 kali akan dipadam terus dari senarai kesilapan.', 'Take your time! Every mistake fixed 3 spaced times graduates off your deck forever.')}</p>
          </div>
        </div>
        <div class="tc-problem-card">
          <div class="tc-skill-tag">${escapeHtml(card.chapId.toUpperCase())} • [${escapeHtml(card.code)}] • ${L(`Rantaian: ${card.streak}/3`, `Streak: ${card.streak}/3`)}</div>
          <div>${renderRich(card.prompt)}</div>
        </div>
        <label for="tc-repair-inp" class="tc-label">${L('Jawapan Anda:', 'Your Answer:')}</label>
        <input id="tc-repair-inp" type="text" class="math-input" value="${escapeHtml(repairState.draft)}" placeholder="${L('Masukkan jawapan tepat...', 'Enter your answer...')}">
        <div class="tc-cta-row">
          <button type="button" class="btn btn-primary" data-tc-repair-check="1">✅ ${L('Semak Baiki', 'Verify Fix')}</button>
          ${card.hint ? `<button type="button" class="btn btn-outline btn-sm" data-tc-repair-hint="1">💡 ${L('Petunjuk Cikgu', 'Cikgu Hint')}</button>` : ''}
        </div>
        ${repairState.hintShown && card.hint ? `<div class="tc-rule-box" style="margin-top:10px;">${renderRich(card.hint)}</div>` : ''}
        ${repairState.feedback ? `
          <div class="tc-feedback ${repairState.feedback.ok ? 'ok' : 'warn'} anim-in">
            <strong>${escapeHtml(repairState.feedback.msg)}</strong>
            ${repairState.feedback.expected ? `<div>${L('Jawapan:', 'Answer:')} <strong>${escapeHtml(repairState.feedback.expected)}</strong></div>` : ''}
            <div style="margin-top:10px;">
              <button type="button" class="btn btn-primary btn-sm" data-tc-repair-next="1">${L('Soalan Seterusnya →', 'Next Card →')}</button>
            </div>
          </div>
        ` : ''}
      </div>
    `;
  }

  function handleInput(e) {
    if (e.target.id === 'tc-exit-inp') {
      classState.exitDraft = e.target.value;
      return true;
    }
    if (e.target.id === 'tc-repair-inp') {
      repairState.draft = e.target.value;
      return true;
    }
    return false;
  }

  function handleClick(e, state, lang, helpers) {
    const bm = lang === 'bm';
    const L = (a, b) => (bm ? a : b);
    const t = App.tuition && App.tuition.ensureTuitionState ? App.tuition.ensureTuitionState(state) : null;

    // Beat switcher
    const beatBtn = e.target.closest && e.target.closest('[data-tc-beat]');
    if (beatBtn) {
      const nextB = Number(beatBtn.getAttribute('data-tc-beat'));
      if (nextB >= 1 && nextB <= 5) {
        classState.beat = nextB;
        if (nextB === 4 && !classState.exitQuestions.length) {
          classState.exitQuestions = generateExitTicket(classState.chapId, lang);
        }
        helpers?.render?.();
        return true;
      }
    }

    // Beat 1 sanity check
    const hookOpt = e.target.closest && e.target.closest('[data-tc-hook-opt]');
    if (hookOpt && classState.hookAnswer === null) {
      const idx = Number(hookOpt.getAttribute('data-tc-hook-opt'));
      classState.hookAnswer = idx;
      const qc = App.onboarding && App.onboarding.getPosterQuickCheck ? App.onboarding.getPosterQuickCheck(classState.chapId) : null;
      if (qc && idx === qc.ans && helpers && helpers.awardXP) {
        helpers.awardXP(10, classState.chapId);
      }
      helpers?.render?.();
      return true;
    }

    // Beat 2 Trap spotter
    const trapOpt = e.target.closest && e.target.closest('[data-tc-trap-opt]');
    if (trapOpt && !classState.k1TrapSolved) {
      const idx = Number(trapOpt.getAttribute('data-tc-trap-opt'));
      const exercises = buildK1N1Exercises(classState.chapId, lang);
      const ex = exercises[classState.k1ExIdx];
      classState.k1TrapPicked = idx;
      if (ex && ex.trapChoices[idx] && ex.trapChoices[idx].isTrap) {
        classState.k1TrapSolved = true;
      }
      helpers?.render?.();
      return true;
    }

    if (e.target.closest && e.target.closest('[data-tc-start-build]')) {
      classState.k1Sub = 'build';
      classState.k1StepIdx = 0;
      classState.k1StepFeedback = null;
      classState.k1CompletedSteps = [];
      helpers?.render?.();
      return true;
    }

    // Beat 2 K1/N1 step picker
    const buildOpt = e.target.closest && e.target.closest('[data-tc-build-opt]');
    if (buildOpt) {
      const idx = Number(buildOpt.getAttribute('data-tc-build-opt'));
      const exercises = buildK1N1Exercises(classState.chapId, lang);
      const ex = exercises[classState.k1ExIdx];
      const curStep = ex && ex.steps[classState.k1StepIdx];
      if (!curStep) return true;
      const picked = curStep.options[idx];
      if (picked && picked.isCorrect) {
        classState.k1CompletedSteps.push({
          badge: curStep.badge,
          text: curStep.correctText,
          why: curStep.why
        });
        classState.k1StepIdx++;
        classState.k1StepFeedback = null;
        if (classState.k1StepIdx >= ex.steps.length) {
          if (classState.k1ExIdx + 1 < exercises.length) {
            classState.k1ExIdx++;
            classState.k1Sub = 'trap';
            classState.k1TrapPicked = null;
            classState.k1TrapSolved = false;
            classState.k1StepIdx = 0;
            classState.k1CompletedSteps = [];
          } else {
            classState.k1Finished = true;
            if (t) {
              const prev = t.classesDone[classState.chapId] || { passed: false, bestExit: 0, k1Done: false, gameDone: false, date: '' };
              prev.k1Done = true;
              t.classesDone[classState.chapId] = prev;
            }
            if (helpers && helpers.awardXP) helpers.awardXP(25, classState.chapId);
          }
        }
      } else {
        classState.k1StepFeedback = {
          ok: false,
          msg: L('Belum tepat — cuba semak semula langkah sebelumnya dan pilih kaedah K1/N1 yang sah.', 'Not quite — check the line above and pick the valid K1/N1 step.')
        };
      }
      helpers?.render?.();
      return true;
    }

    // Beat 3 Launch Canvas Game Mission
    const launchBtn = e.target.closest && e.target.closest('[data-tc-launch-game]');
    if (launchBtn) {
      const gid = launchBtn.getAttribute('data-tc-launch-game');
      const lvl = Number(launchBtn.getAttribute('data-tc-game-lvl')) || 1;
      const mode = launchBtn.getAttribute('data-tc-game-mode') || 'easy';
      if (helpers && typeof helpers.launchGameMission === 'function') {
        helpers.launchGameMission(gid, lvl, mode, classState.chapId);
      }
      return true;
    }

    // Beat 4 Keypad chips
    const keyChip = e.target.closest && e.target.closest('[data-tc-key]');
    if (keyChip && !classState.exitLocked) {
      classState.exitDraft += keyChip.getAttribute('data-tc-key') || '';
      const inp = typeof document !== 'undefined' ? document.getElementById('tc-exit-inp') : null;
      if (inp) inp.value = classState.exitDraft;
      return true;
    }

    if (e.target.closest && e.target.closest('[data-tc-exit-hint]')) {
      classState.exitHintShown = !classState.exitHintShown;
      helpers?.render?.();
      return true;
    }

    if (e.target.closest && e.target.closest('[data-tc-exit-check]') && !classState.exitLocked) {
      const q = classState.exitQuestions[classState.exitIdx];
      if (!q) return true;
      const ok = typeof q.check === 'function'
        ? Boolean(q.check(classState.exitDraft))
        : (U && U.checkAnswer ? U.checkAnswer(classState.exitDraft, q.answer) : String(classState.exitDraft).trim() === String(q.answer).trim());
      classState.exitLocked = true;
      if (ok) {
        classState.exitScore++;
        classState.exitResult = { ok: true, msg: L('Tepat sekali! +15 XP', 'Spot on! +15 XP'), expected: '', rescuePill: null };
        if (helpers && helpers.awardXP) helpers.awardXP(15, classState.chapId);
      } else {
        const expStr = String(q.expectedText || q.answerDisplay || q.answer || '');
        const pill = App.algebraRescue && App.algebraRescue.getRescuePill
          ? App.algebraRescue.getRescuePill(classState.chapId, 'K', lang)
          : null;
        if (App.tuition && App.tuition.enqueueMistake) {
          App.tuition.enqueueMistake(state, {
            chapId: classState.chapId,
            code: 'K',
            prompt: q.prompt,
            answer: expStr,
            hint: q.steps && q.steps[0] ? (q.steps[0].title || '') : '',
            explain: q.steps && q.steps[0] ? (q.steps[0].why || '') : ''
          });
        }
        if (helpers && helpers.saveState) helpers.saveState();
        classState.exitResult = {
          ok: false,
          msg: L('Takpe! Soalan ini dimasukkan ke Klinik Baiki Kesilapan.', 'No stress! Saved to your Mistake Repair Clinic.'),
          expected: expStr,
          rescuePill: pill
        };
      }
      helpers?.render?.();
      return true;
    }

    if (e.target.closest && e.target.closest('[data-tc-exit-next]')) {
      if (classState.exitIdx + 1 < classState.exitQuestions.length) {
        classState.exitIdx++;
        classState.exitDraft = '';
        classState.exitLocked = false;
        classState.exitResult = null;
        classState.exitHintShown = false;
      } else {
        classState.beat = 5;
        const passed = classState.exitScore >= 2;
        const today = App.gamify && App.gamify.formatLocalDate ? App.gamify.formatLocalDate(new Date()) : '';
        if (t) {
          const prev = t.classesDone[classState.chapId] || { passed: false, bestExit: 0, k1Done: false, gameDone: false, date: today };
          t.classesDone[classState.chapId] = {
            passed: Boolean(prev.passed || passed),
            bestExit: Math.max(prev.bestExit || 0, classState.exitScore),
            k1Done: Boolean(prev.k1Done || classState.k1Finished),
            gameDone: Boolean(prev.gameDone),
            date: today
          };
        }
        if (passed) {
          if (helpers && helpers.awardXP) helpers.awardXP(40, classState.chapId);
          if (App.gamify && App.gamify.fireConfetti) App.gamify.fireConfetti();
        } else if (helpers && helpers.saveState) {
          helpers.saveState();
        }
      }
      helpers?.render?.();
      return true;
    }

    // Repair Clinic actions
    if (e.target.closest && e.target.closest('[data-tc-repair-hint]')) {
      repairState.hintShown = !repairState.hintShown;
      helpers?.render?.();
      return true;
    }

    if (e.target.closest && e.target.closest('[data-tc-repair-check]')) {
      const due = App.tuition ? App.tuition.getDueMistakes(state) : [];
      const card = due.find((m) => m.id === repairState.currentId) || due[0];
      if (!card) return true;
      const ok = U && typeof U.approxEq === 'function' && Number.isFinite(Number(card.answer)) && Number.isFinite(Number(repairState.draft)) && String(repairState.draft).trim() !== ''
        ? U.approxEq(Number(repairState.draft), Number(card.answer), 0.05)
        : String(repairState.draft).trim().toLowerCase().replace(/\s+/g, '') === String(card.answer).trim().toLowerCase().replace(/\s+/g, '');
      if (App.tuition && App.tuition.markMistakeRepaired) {
        App.tuition.markMistakeRepaired(state, card.id, ok);
      }
      if (ok) {
        repairState.sessionFixed++;
        repairState.feedback = { ok: true, msg: L('Comeback hebat! +20 Comeback XP 🎉', 'Great comeback! +20 Comeback XP 🎉'), expected: '' };
        if (helpers && helpers.awardXP) helpers.awardXP(20, card.chapId);
      } else {
        repairState.feedback = { ok: false, msg: L('Belum tepat — semak penerangan & cuba lagi esok.', 'Not yet — review the tip and try again.'), expected: card.answer };
        if (helpers && helpers.saveState) helpers.saveState();
      }
      helpers?.render?.();
      return true;
    }

    if (e.target.closest && e.target.closest('[data-tc-repair-next]')) {
      repairState.draft = '';
      repairState.hintShown = false;
      repairState.feedback = null;
      helpers?.render?.();
      return true;
    }

    return false;
  }

  App.tuitionClass = {
    buildK1N1Exercises,
    openClass,
    openRepairClinic,
    getActiveChapterId: () => classState.chapId,
    renderClassView,
    renderRepairView,
    handleInput,
    handleClick
  };
})(window.AddMathApp);
