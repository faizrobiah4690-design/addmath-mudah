import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { REPO_ROOT, loadAppInVm, createReporter } from './lib/loader.mjs';
import { startStaticServer, launchHeadlessBrowser, assertDomMathAndMediaClean } from './lib/browser.mjs';

export async function runTuitionV6Tests({ strict = false } = {}) {
  const rep = createReporter('Tuition-Game Edutainment v6.0', { strict });
  const { App, loadErrors } = loadAppInVm({ onLine: true });
  rep.assert('TV6-00', loadErrors.length === 0, `VM load errors: ${loadErrors.map((e) => e.script + ': ' + e.error).join(' | ')}`);

  // TV6-01: State sanitization, Weekly Streak Freeze & AM6 Progress Share Code
  {
    const G = App.gamify;
    rep.assert('TV6-01', Boolean(G && G.defaultState && G.defaultState.tuition), 'defaultState.tuition missing');
    rep.assert('TV6-01', typeof G.exportProgressCode === 'function' && typeof G.importProgressCode === 'function', 'AM6 progress code helpers missing');

    // Prototype pollution & bounds sanitization
    const polluted = G.sanitizeState({
      xp: 250,
      tuition: {
        algebraDone: {
          'alg-1': { bestScore: 99, passed: true, date: '2026-12-01' },
          '__proto__': { hacked: true },
          'bad-key': { bestScore: 3, passed: true }
        },
        classesDone: {
          'f4-c1': { passed: true, bestExit: 7, k1Done: true, gameDone: false, date: '2026-12-02' },
          'f9-c9': { passed: true }
        },
        algebraDiagScore: 12,
        mistakeQueue: Array.from({ length: 55 }, (_, i) => ({
          id: 'm-' + i,
          chapId: 'f4-c1',
          code: i % 2 === 0 ? 'K' : 'Z',
          prompt: 'Q ' + i,
          answer: '1',
          dueDate: '2026-12-01',
          intervalDays: 1,
          streak: 0
        })),
        streakFreeze: { available: 5, weekKey: '2026-W52', lastSavedDate: '' }
      }
    });
    rep.assert('TV6-01', polluted.tuition.algebraDone['alg-1'].bestScore === 5, 'algebraDone.bestScore must clamp to 5');
    rep.assert('TV6-01', !Object.prototype.hasOwnProperty.call(polluted.tuition.algebraDone, 'bad-key'), 'invalid alg key must be stripped');
    rep.assert('TV6-01', polluted.tuition.classesDone['f4-c1'].bestExit === 3, 'classesDone.bestExit must clamp to 3');
    rep.assert('TV6-01', !polluted.tuition.classesDone['f9-c9'], 'invalid chapter key must be stripped');
    rep.assert('TV6-01', polluted.tuition.algebraDiagScore === null, 'out-of-range algebraDiagScore must reset to null');
    rep.assert('TV6-01', polluted.tuition.mistakeQueue.length === 40, 'mistakeQueue must cap at 40 items');
    rep.assert('TV6-01', polluted.tuition.mistakeQueue[1].code === 'K', 'invalid error code must fallback to K');
    rep.assert('TV6-01', polluted.tuition.streakFreeze.available === 1, 'streakFreeze.available must clamp to 0..1');

    // Weekly Streak Freeze test: miss exactly 1 day (diff === 2) -> streak preserved!
    const fState = G.sanitizeState({
      streak: 5,
      studyLog: { lastDate: '2026-12-20', sessions: 5 },
      tuition: { streakFreeze: { available: 1, weekKey: G.getIsoWeekKey(new Date(2026, 11, 22)), lastSavedDate: '' } }
    });
    const touched = G.touchDailySession(fState, new Date(2026, 11, 22));
    rep.assert('TV6-01', touched === true, 'touchDailySession should report change on new day');
    rep.assert('TV6-01', fState.streak === 6, `Expected streak freeze to save & increment streak to 6, got ${fState.streak}`);
    rep.assert('TV6-01', fState.tuition.streakFreeze.available === 0, 'streak freeze should decrement to 0 after use');
    rep.assert('TV6-01', fState.tuition.streakFreeze.lastSavedDate === '2026-12-22', 'lastSavedDate should record today');

    // Next week replenishes freeze
    G.touchDailySession(fState, new Date(2026, 11, 29));
    rep.assert('TV6-01', fState.tuition.streakFreeze.available === 1, 'new ISO week must replenish streakFreeze to 1');

    // AM6 progress share code round-trip + malformed rejection
    const srcState = G.sanitizeState({
      xp: 420,
      streak: 9,
      profile: { name: 'Siti Aisyah', form: 5, targetGrade: 'A+', examDate: '2027-11-10' },
      mastery: { 'f4-c1': 80, 'f5-c2': 65 },
      masterBankDone: { 'f4-c1:1.1': true, 'f4-c2:2.1': true },
      tuition: {
        algebraDone: { 'alg-1': { bestScore: 5, passed: true, date: '2026-12-20' } },
        algebraFastTracked: true,
        classesDone: { 'f4-c1': { passed: true, bestExit: 3, k1Done: true, gameDone: true, date: '2026-12-20' } },
        examHistory: [{ id: 'boss-p1-f4', paper: 'p1', titleBm: 'K1 Boss', titleEn: 'P1 Boss', score: 16, maxMarks: 20, pct: 80, grade: 'A', date: '2026-12-20' }]
      }
    });
    const code = G.exportProgressCode(srcState);
    rep.assert('TV6-01', code.startsWith('AM6-'), 'Exported progress code must start with AM6-');
    const restored = G.importProgressCode(code, G.sanitizeState(null));
    rep.assert('TV6-01', restored.ok === true, `AM6 import failed: ${restored.error}`);
    rep.assert('TV6-01', restored.state.xp === 420 && restored.state.streak === 9, 'AM6 import must preserve XP & streak');
    rep.assert('TV6-01', restored.state.profile.name === 'Siti Aisyah' && restored.state.tuition.algebraFastTracked === true, 'AM6 import must preserve profile & tuition');
    rep.assert('TV6-01', restored.state.masterBankDone['f4-c1:1.1'] === true, 'AM6 import must preserve masterBankDone');
    rep.assert('TV6-01', G.importProgressCode('BAD-123', srcState).ok === false, 'Must reject wrong prefix');
    rep.assert('TV6-01', G.importProgressCode('AM6-!!!invalid!!!', srcState).ok === false, 'Must reject corrupted base64url');
  }

  // TV6-02: 3-Phase Campaign Curriculum, Grade Forecast monotonicity & Cikgu SVG
  {
    const T = App.tuition;
    rep.assert('TV6-02', Boolean(T && Array.isArray(T.PHASES) && T.PHASES.length === 3), 'Expected 3 campaign phases');
    const allPhaseChaps = T.PHASES.flatMap((p) => p.chapters);
    rep.assert('TV6-02', new Set(allPhaseChaps).size === 18, `Expected 18 unique chapters across phases, got ${new Set(allPhaseChaps).size}`);

    const gameIds = new Set(Object.values(T.CHAPTER_GAME_MAP).map((m) => m.gameId));
    rep.assert('TV6-02', Object.keys(T.CHAPTER_GAME_MAP).length === 18, 'CHAPTER_GAME_MAP must map all 18 chapters');
    rep.assert('TV6-02', gameIds.size === 7, `Expected all 7 games mapped across chapters, got ${gameIds.size}`);

    const emptySt = App.gamify.sanitizeState(null);
    const lowFc = T.computeSpmGradeForecast(emptySt, App.chapters);
    rep.assert('TV6-02', lowFc.grade === 'G' && lowFc.pct === 0, `Empty state forecast expected G (0%), got ${lowFc.grade} (${lowFc.pct}%)`);

    const midSt = App.gamify.sanitizeState({
      tuition: {
        algebraFastTracked: true,
        classesDone: Object.fromEntries(allPhaseChaps.slice(0, 9).map((id) => [id, { passed: true, bestExit: 3, k1Done: true, gameDone: true, date: '2026-12-20' }])),
        examHistory: [{ id: 'full-p1', paper: 'p1', titleBm: 'K1', titleEn: 'P1', score: 60, maxMarks: 80, pct: 75, grade: 'A-', date: '2026-12-20' }]
      },
      mastery: Object.fromEntries(allPhaseChaps.slice(0, 9).map((id) => [id, 70])),
      masterBankDone: Object.fromEntries(allPhaseChaps.slice(0, 6).map((id) => [id + ':1.1', true]))
    });
    const midFc = T.computeSpmGradeForecast(midSt, App.chapters);
    rep.assert('TV6-02', midFc.pct > lowFc.pct && midFc.paper1Pct > lowFc.paper1Pct, 'Grade forecast must rise monotonically with progress');

    const svg = T.renderCikguAvatarSvg('celebrate', 60);
    rep.assert('TV6-02', svg.includes('<svg') && svg.includes('</svg>'), 'Cikgu avatar SVG malformed');
    const hubBm = T.renderCampaignHubHtml(emptySt, App.chapters, 'bm', {});
    const hubEn = T.renderCampaignHubHtml(emptySt, App.chapters, 'en', {});
    rep.assert('TV6-02', hubBm.includes('tuition-campaign-hub') && hubEn.includes('tuition-campaign-hub'), 'Campaign hub HTML missing root ID');
    rep.assert('TV6-02', !hubBm.includes('undefined') && !hubEn.includes('undefined'), 'Campaign hub leaked undefined');
  }

  // TV6-03: Algebra Rescue Engine (6 missions, diagnostic fast-track, rescue pills)
  {
    const AR = App.algebraRescue;
    rep.assert('TV6-03', Boolean(AR && AR.MISSIONS.length === 6), 'Expected 6 Algebra Rescue missions');
    for (const m of AR.MISSIONS) {
      rep.assert('TV6-03', m.questions.length === 5, `Mission ${m.id} must have 5 questions`);
      for (const q of m.questions) {
        rep.assert('TV6-03', q.options.bm.length === 3 && q.options.en.length === 3, `BM/EN options mismatch in ${m.id}`);
        rep.assert('TV6-03', q.ans >= 0 && q.ans < 3, `Invalid ans index in ${m.id}`);
      }
    }
    const diagQs = AR.getDiagnosticQuestions();
    rep.assert('TV6-03', diagQs.length === 6, 'Diagnostic fast-track must have 6 questions');
    for (const ch of App.chapters) {
      const pill = AR.getRescuePill(ch.id, 'K', 'bm');
      rep.assert('TV6-03', Boolean(pill && pill.missionId && pill.cta), `Missing rescue pill for ${ch.id}`);
    }
  }

  // TV6-04: 4-Beat Interactive Tuition Class K1/N1 Builder (all 18 chaps) & Mistake Repair Clinic
  {
    const TC = App.tuitionClass;
    const T = App.tuition;
    for (const ch of App.chapters) {
      for (const lang of ['bm', 'en']) {
        const exList = TC.buildK1N1Exercises(ch.id, lang);
        rep.assert('TV6-04', exList.length === 2, `Expected 2 K1/N1 exercises for ${ch.id} [${lang}]`);
        for (const ex of exList) {
          rep.assert('TV6-04', ex.trapChoices.length === 3 && ex.trapChoices.filter((c) => c.isTrap).length === 1, `Trap choice invariant failed in ${ch.id} [${lang}]`);
          rep.assert('TV6-04', ex.steps.length >= 2, `Expected >=2 K1/N1 steps in ${ch.id} [${lang}]`);
          for (const st of ex.steps) {
            rep.assert('TV6-04', st.options.length === 3 && st.options.filter((o) => o.isCorrect).length === 1, `Step option invariant failed in ${ch.id} [${lang}]`);
          }
        }
      }
    }

    // Spaced-repetition Mistake Repair queue lifecycle (3 passes graduates card)
    const rState = App.gamify.sanitizeState(null);
    T.enqueueMistake(rState, { chapId: 'f4-c1', code: 'K', prompt: 'Test Q', answer: '5', hint: 'H', explain: 'E' }, '2026-12-01');
    rep.assert('TV6-04', T.getDueMistakes(rState, '2026-12-01').length === 1, 'Enqueued mistake should be due immediately');
    const cardId = rState.tuition.mistakeQueue[0].id;
    T.markMistakeRepaired(rState, cardId, true, '2026-12-01');
    rep.assert('TV6-04', T.getDueMistakes(rState, '2026-12-01').length === 0, 'Pass #1 should schedule card in future (+3d)');
    T.markMistakeRepaired(rState, cardId, true, '2026-12-04');
    const finalRes = T.markMistakeRepaired(rState, cardId, true, '2026-12-11');
    rep.assert('TV6-04', finalRes.removed === true && rState.tuition.mistakeQueue.length === 0, 'Pass #3 must graduate card off mistakeQueue');
    rep.assert('TV6-04', rState.tuition.comebackCount === 3, 'comebackCount should increment on each repair pass');
  }

  // TV6-05: SPM Exam Simulator (all 6 presets, exact mark sums, Full P1 80m & P2 100m)
  {
    const ES = App.examSim;
    rep.assert('TV6-05', ES.PRESETS.length === 6, 'Expected 6 exam presets');
    for (const p of ES.PRESETS) {
      const items = ES.buildPaperItems(p, 'bm');
      const sumMarks = items.reduce((s, it) => s + it.marks, 0);
      rep.assert('TV6-05', items.length >= 2 && sumMarks === p.maxMarks, `Preset ${p.id} marks sum ${sumMarks} != ${p.maxMarks}`);
    }
    const p1 = ES.getPreset('full-p1');
    const p2 = ES.getPreset('full-p2');
    rep.assert('TV6-05', p1.maxMarks === 80 && p2.maxMarks === 100, 'Full Paper 1 must be 80m and Paper 2 must be 100m');
  }

  // TV6-06: Headless Browser E2E (1 sequential tab at a time, desktop 1280x800, mobile 390x844 & offline)
  let server = null;
  let browser = null;
  let ctx = null;
  try {
    server = await startStaticServer(REPO_ROOT);
    browser = await launchHeadlessBrowser();
    ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    const consoleErrors = [];
    const pageErrors = [];
    const notFound = [];
    if (page.raw && typeof page.raw.on === 'function') {
      page.raw.on('console', (msg) => {
        if (msg.type() === 'error') {
          const txt = msg.text();
          if (!/cdn\.jsdelivr|fonts\.googleapis|fonts\.gstatic/i.test(txt)) consoleErrors.push(txt);
        }
      });
      page.raw.on('pageerror', (err) => pageErrors.push(err.message));
      page.raw.on('response', (resp) => {
        if (resp.status() === 404 && resp.url().startsWith(server.baseUrl)) notFound.push(resp.url());
      });
    }

    // 1. Campaign Hub & 3 Phases
    await page.goto(server.baseUrl);
    await page.waitForSelector('#tuition-campaign-hub');
    await page.waitForSelector('.tc-grade-letter');
    await assertDomMathAndMediaClean(page, 'TV6-06 Campaign Hub');
    const deskOverflowHome = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    rep.assert('TV6-06', !deskOverflowHome, 'Desktop overflow on Campaign Hub');
    for (const ph of ['p2', 'p3', 'p1']) {
      await page.click(`[data-campaign-phase="${ph}"]`);
      const activePhase = await page.evaluate(() => document.querySelector('.tc-phase-tab.active')?.getAttribute('data-campaign-phase') || '');
      rep.assert('TV6-06', activePhase === ph, `Expected active phase ${ph}, got ${activePhase}`);
    }

    // 2. Algebra Rescue Diagnostic Fast-Track (6/6) & Full Mission Clear (alg-1: 5/5)
    await page.click('[data-start-alg-diag="1"]');
    await page.waitForSelector('#algebra-rescue-root');
    await assertDomMathAndMediaClean(page, 'TV6-06 Algebra Diagnostic', { expectMath: true });
    for (const ansIdx of [1, 0, 0, 1, 1, 1]) {
      await page.click(`[data-alg-opt="${ansIdx}"]`);
      await page.waitForSelector('[data-alg-next="1"]');
      await page.click('[data-alg-next="1"]');
    }
    const diagDoneTxt = await page.evaluate(() => document.getElementById('algebra-rescue-root')?.textContent || '');
    rep.assert('TV6-06', diagDoneTxt.includes('6 / 6'), `Expected 6 / 6 in Algebra Fast-Track, got: ${diagDoneTxt.slice(0, 120)}`);
    const diagSaved = await page.evaluate(() => JSON.parse(localStorage.getItem('addmath_mudah_state_v1') || '{}'));
    rep.assert('TV6-06', diagSaved.tuition?.algebraFastTracked === true, 'algebraFastTracked should persist true');
    await page.click('[data-exit-tuition="1"]');
    await page.waitForSelector('#tuition-campaign-hub');

    await page.click('[data-start-alg="alg-1"]');
    await page.waitForSelector('#algebra-rescue-root');
    await assertDomMathAndMediaClean(page, 'TV6-06 Algebra Mission', { expectMath: true });
    for (const ansIdx of [1, 0, 1, 1, 0]) {
      await page.click(`[data-alg-opt="${ansIdx}"]`);
      await page.waitForSelector('[data-alg-next="1"]');
      await page.click('[data-alg-next="1"]');
    }
    const algDoneTxt = await page.evaluate(() => document.getElementById('algebra-rescue-root')?.textContent || '');
    rep.assert('TV6-06', algDoneTxt.includes('5 / 5'), `Expected 5 / 5 in alg-1, got: ${algDoneTxt.slice(0, 120)}`);
    await page.click('[data-exit-tuition="1"]');
    await page.waitForSelector('#tuition-campaign-hub');

    // 3. 4-Beat Tuition Class Full Flow (f4-c1): Beat 1 -> Beat 2 (both K1/N1 items) -> Beat 3 Game Launch/Return -> Beat 4 Exit Ticket -> Beat 5 Summary
    await page.click('[data-start-tuition-class="f4-c1"]');
    await page.waitForSelector('#tuition-class-root');
    await page.click('[data-tc-hook-opt="0"]');
    await page.waitForSelector('.tc-feedback.ok');
    await page.click('[data-tc-beat="2"]');

    for (let item = 0; item < 2; item++) {
      await page.waitForSelector('[data-tc-trap-opt="0"]');
      if (item === 0) await assertDomMathAndMediaClean(page, 'TV6-06 K1/N1 Builder', { expectMath: true });
      for (let ti = 0; ti < 3; ti++) {
        const solved = await page.evaluate(() => Boolean(document.querySelector('[data-tc-start-build="1"]')));
        if (solved) break;
        await page.click(`[data-tc-trap-opt="${ti}"]`);
      }
      await page.waitForSelector('[data-tc-start-build="1"]');
      await page.click('[data-tc-start-build="1"]');

      for (let stepTry = 0; stepTry < 15; stepTry++) {
        const doneThisItem = await page.evaluate(() => Boolean(document.querySelector('[data-tc-trap-opt="0"]') || document.querySelector('[data-tc-beat="3"].btn-primary')));
        if (doneThisItem) break;
        const beforeCount = await page.evaluate(() => document.querySelectorAll('.tc-locked-line').length);
        for (let oi = 0; oi < 3; oi++) {
          const btnExists = await page.evaluate((i) => Boolean(document.querySelector(`[data-tc-build-opt="${i}"]`)), oi);
          if (!btnExists) break;
          await page.click(`[data-tc-build-opt="${oi}"]`);
          const progressed = await page.evaluate((bc) => (
            document.querySelectorAll('.tc-locked-line').length > bc ||
            Boolean(document.querySelector('[data-tc-trap-opt="0"]')) ||
            Boolean(document.querySelector('[data-tc-beat="3"].btn-primary'))
          ), beforeCount);
          if (progressed) break;
        }
      }
    }
    await page.waitForSelector('[data-tc-beat="3"].btn-primary');
    const k1Saved = await page.evaluate(() => JSON.parse(localStorage.getItem('addmath_mudah_state_v1') || '{}'));
    rep.assert('TV6-06', k1Saved.tuition?.classesDone?.['f4-c1']?.k1Done === true, 'f4-c1 k1Done should persist true after Beat 2');
    await page.click('[data-tc-beat="3"].btn-primary');

    // Beat 3 -> Launch Game -> Return Bar -> Beat 4
    await page.waitForSelector('[data-tc-launch-game]');
    await page.click('[data-tc-launch-game]');
    await page.waitForSelector('[data-tuition-return-class="f4-c1"]');
    await page.click('[data-tuition-return-class="f4-c1"]');
    await page.waitForSelector('#tc-exit-inp');

    // Beat 4: submit wrong answer -> verify rescue pill & mistakeQueue enqueue, then finish 3 Exit Ticket items
    for (let ei = 0; ei < 3; ei++) {
      await page.fill('#tc-exit-inp', '999999');
      await page.click('[data-tc-exit-check="1"]');
      await page.waitForSelector('[data-tc-exit-next="1"]');
      if (ei === 0) {
        const hasPill = await page.evaluate(() => Boolean(document.querySelector('.tc-feedback [data-start-alg]')));
        rep.assert('TV6-06', hasPill, 'Missed Beat 4 Exit Ticket must show Just-In-Time Algebra Rescue Pill');
      }
      await page.click('[data-tc-exit-next="1"]');
    }
    await page.waitForSelector('.tc-big-score');
    const exitSaved = await page.evaluate(() => JSON.parse(localStorage.getItem('addmath_mudah_state_v1') || '{}'));
    rep.assert('TV6-06', (exitSaved.tuition?.mistakeQueue || []).length >= 1, 'Missed Exit Ticket items should enqueue into mistakeQueue');
    await page.click('[data-exit-tuition="1"]');

    // 4. Mistake Repair Clinic smoke check via seeded state (hint + verify + summary)
    await page.evaluate(() => {
      const raw = JSON.parse(localStorage.getItem('addmath_mudah_state_v1') || '{}');
      raw.tuition = raw.tuition || {};
      raw.tuition.mistakeQueue = [{
        id: 'smoke-m1', chapId: 'f4-c1', code: 'K',
        prompt: 'Solve $x + 2 = 5$', answer: '3',
        hint: 'Subtract 2', explain: 'x = 3',
        dueDate: '2020-01-01', intervalDays: 1, streak: 0
      }];
      localStorage.setItem('addmath_mudah_state_v1', JSON.stringify(raw));
    });
    await page.reload();
    await page.waitForSelector('[data-open-repair="1"]');
    await page.click('[data-open-repair="1"]');
    await page.waitForSelector('#tuition-repair-root');
    await assertDomMathAndMediaClean(page, 'TV6-06 Repair Clinic', { expectMath: true });
    await page.click('[data-tc-repair-hint="1"]');
    await page.fill('#tc-repair-inp', '3');
    await page.click('[data-tc-repair-check="1"]');
    await page.waitForSelector('.tc-feedback.ok');
    await page.click('[data-tc-repair-next="1"]');
    await page.waitForSelector('[data-exit-tuition="1"]');
    await page.click('[data-exit-tuition="1"]');

    // 5. Learn Tab integration (CTA + Practice Rescue Pill)
    await page.click('#side-main-nav [data-nav="learn"]');
    await page.waitForSelector('[data-start-tuition-class]');
    await page.click('.mode-tabs .mode-tab[data-subtab="practice"]');
    await page.waitForSelector('#practice-ans-input');
    await page.fill('#practice-ans-input', '999999');
    await page.click('#btn-check-ans');
    const practicePill = await page.evaluate(() => Boolean(document.querySelector('#practice-feedback-box [data-start-alg]')));
    rep.assert('TV6-06', practicePill, 'Practice wrong answer must show Just-In-Time Algebra Rescue Pill');

    // 6. Exam Arena on Quiz & Exam tab (boss-p1-f4 pause/resume/rubric + full-p1 14Q & full-p2 12Q)
    await page.click('#side-main-nav [data-nav="blitz"]');
    await page.waitForSelector('#spm-exam-arena');
    await assertDomMathAndMediaClean(page, 'TV6-06 Exam Arena');
    rep.assert('TV6-06', await page.evaluate(() => Boolean(document.getElementById('btn-start-study-quiz') && document.getElementById('btn-start-blitz'))), 'Existing Quiz buttons must remain visible on blitz tab');
    await page.click('[data-start-exam="boss-p1-f4"]');
    await page.waitForSelector('#spm-exam-root');
    await assertDomMathAndMediaClean(page, 'TV6-06 Active Exam', { expectMath: true });
    await page.click('[data-exam-pause="1"]');
    await page.click('[data-exam-pause="1"]');
    await page.click('[data-exam-submit="1"]');
    await page.waitForSelector('[data-exam-finalize="1"]');
    const rubChecks = await page.evaluate(() => {
      const boxes = Array.from(document.querySelectorAll('[data-exam-rubric]'));
      return boxes.length;
    });
    if (rubChecks > 0) await page.click('[data-exam-rubric]');
    await page.click('[data-exam-finalize="1"]');
    await page.waitForSelector('#spm-exam-root .tc-grade-letter');
    const examSaved = await page.evaluate(() => JSON.parse(localStorage.getItem('addmath_mudah_state_v1') || '{}'));
    rep.assert('TV6-06', (examSaved.tuition?.examHistory || []).length >= 1, 'Exam result should persist into examHistory');
    await page.click('[data-exit-exam="1"]');

    await page.click('[data-start-exam="full-p1"]');
    await page.waitForSelector('#spm-exam-root');
    const p1Count = await page.evaluate(() => document.querySelectorAll('.tc-exam-q-card').length);
    rep.assert('TV6-06', p1Count === 14, `Expected 14 items in Full Paper 1, got ${p1Count}`);
    await page.click('[data-exit-exam="1"]');

    await page.click('[data-start-exam="full-p2"]');
    await page.waitForSelector('#spm-exam-root');
    const p2Count = await page.evaluate(() => document.querySelectorAll('.tc-exam-q-card').length);
    rep.assert('TV6-06', p2Count === 12, `Expected 12 items in Full Paper 2, got ${p2Count}`);
    await page.click('[data-exit-exam="1"]');

    // 7. Profile AM6 share code round-trip (copy -> wipe XP -> restore -> verify XP)
    await page.click('#side-main-nav [data-nav="profile"]');
    await page.waitForSelector('#btn-copy-prog-code');
    const beforeXp = await page.evaluate(() => (JSON.parse(localStorage.getItem('addmath_mudah_state_v1') || '{}').xp) || 0);
    await page.click('#btn-copy-prog-code');
    const codeVal = await page.evaluate(() => document.getElementById('inp-restore-prog-code')?.value || '');
    rep.assert('TV6-06', codeVal.startsWith('AM6-') && beforeXp > 0, `Expected AM6- code with XP>0, got xp=${beforeXp}`);
    await page.evaluate(() => {
      const raw = JSON.parse(localStorage.getItem('addmath_mudah_state_v1') || '{}');
      raw.xp = 0;
      localStorage.setItem('addmath_mudah_state_v1', JSON.stringify(raw));
    });
    await page.reload();
    await page.click('#side-main-nav [data-nav="profile"]');
    await page.fill('#inp-restore-prog-code', codeVal);
    await page.click('#btn-restore-prog-code');
    const afterXp = await page.evaluate(() => (JSON.parse(localStorage.getItem('addmath_mudah_state_v1') || '{}').xp) || 0);
    rep.assert('TV6-06', afterXp === beforeXp, `Expected restored XP ${beforeXp}, got ${afterXp}`);

    // 8. Mobile 390x844 overflow check (Campaign Hub, Tuition Class, Exam Arena) + BM<->EN toggle
    await page.setViewportSize({ width: 390, height: 844 });
    await page.click('#bottom-nav [data-nav="home"]');
    await page.waitForSelector('#tuition-campaign-hub');
    const mobOverflowHome = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    rep.assert('TV6-06', !mobOverflowHome, 'Mobile 390x844 overflow on Campaign Hub');
    await page.click('[data-start-tuition-class="f4-c2"]');
    await page.waitForSelector('#tuition-class-root');
    const mobOverflowCls = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    rep.assert('TV6-06', !mobOverflowCls, 'Mobile 390x844 overflow on Tuition Class');
    await page.click('#btn-lang-en');
    await page.waitForTimeout(100);
    const enTxt = await page.evaluate(() => document.getElementById('tuition-class-root')?.textContent || '');
    rep.assert('TV6-06', enTxt.includes('Visual Hook'), 'EN toggle did not translate Tuition Class stepper');
    await page.click('#bottom-nav [data-nav="blitz"]');
    await page.waitForSelector('#spm-exam-arena');
    const mobOverflowExam = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    rep.assert('TV6-06', !mobOverflowExam, 'Mobile 390x844 overflow on Exam Arena');

    rep.assert('TV6-06', consoleErrors.length === 0, `Console errors: ${consoleErrors.join(' | ')}`);
    rep.assert('TV6-06', pageErrors.length === 0, `Page errors: ${pageErrors.join(' | ')}`);
    rep.assert('TV6-06', notFound.length === 0, `404 URLs: ${notFound.join(' | ')}`);

    await ctx.close();
    ctx = null;

    // 9. Second sequential offline context (KaTeX blocked) -> verify fallback math cleanly renders
    ctx = await browser.newContext({ offline: true, viewport: { width: 1280, height: 800 } });
    const offPage = await ctx.newPage();
    await offPage.goto(server.baseUrl);
    await offPage.waitForSelector('#tuition-campaign-hub');
    await assertDomMathAndMediaClean(offPage, 'TV6-06 Offline Hub', { expectMath: false, expectFallbackOnly: false });
    await offPage.click('[data-start-alg="alg-1"]');
    await offPage.waitForSelector('#algebra-rescue-root');
    await assertDomMathAndMediaClean(offPage, 'TV6-06 Offline Algebra', { expectMath: true, expectFallbackOnly: true });
    await offPage.click('[data-exit-tuition="1"]');
    await offPage.click('[data-start-tuition-class="f4-c1"]');
    await offPage.waitForSelector('#tuition-class-root');
    await offPage.click('[data-tc-beat="2"]');
    await offPage.waitForSelector('[data-tc-trap-opt="0"]');
    await assertDomMathAndMediaClean(offPage, 'TV6-06 Offline K1/N1', { expectMath: true, expectFallbackOnly: true });
    await offPage.click('[data-exit-tuition="1"]');
    await offPage.click('#side-main-nav [data-nav="blitz"]');
    await offPage.click('[data-start-exam="boss-p1-f4"]');
    await offPage.waitForSelector('#spm-exam-root');
    await assertDomMathAndMediaClean(offPage, 'TV6-06 Offline Exam', { expectMath: true, expectFallbackOnly: true });
  } catch (err) {
    rep.assert('TV6-06', false, `Browser E2E exception: ${err.message}`);
  } finally {
    if (ctx) await ctx.close();
    if (browser) await browser.close();
    if (server) await server.close();
  }

  return rep.summarize();
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const res = await runTuitionV6Tests({ strict: true });
  process.exit(res.totalFail > 0 ? 1 : 0);
}
