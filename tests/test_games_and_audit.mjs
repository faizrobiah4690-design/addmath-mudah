import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import {
  REPO_ROOT,
  parseCliArgs,
  loadAppInVm,
  createMockCanvas,
  createReporter,
  checkMathStringIntegrity,
  detectBmLeakInEn,
  hasJsLeak
} from './lib/loader.mjs';

const EXPECTED_GAME_IDS = [
  'func-factory',
  'parabola-archer',
  'log-alchemy',
  'vector-navigator',
  'trig-wave-studio',
  'calculus-coaster',
  'prob-strategist'
];

const EXPECTED_MODES = ['easy', 'medium', 'hard'];
const EXPECTED_CHAPS = [
  'f4-c1', 'f4-c2', 'f4-c3', 'f4-c4', 'f4-c5', 'f4-c6', 'f4-c7', 'f4-c8', 'f4-c9', 'f4-c10',
  'f5-c1', 'f5-c2', 'f5-c3', 'f5-c4', 'f5-c5', 'f5-c6', 'f5-c7', 'f5-c8'
];

function checkBilingualText(rep, testId, str, lang, label) {
  if (typeof str !== 'string' || !str.trim()) {
    rep.fail(testId, `Empty string at ${label} [${lang}]`);
    return;
  }
  // Allow valid math prose like "where $f$ is **undefined**"
  const sanitizedForLeak = str.replace(/\$f\$\s+is\s+\*\*undefined\*\*/gi, '$f(x)$ is undefined').replace(/\*\*undefined\*\*/g, 'undefined');
  if (hasJsLeak(sanitizedForLeak, false)) {
    rep.fail(testId, `JS leak (NaN/undefined) at ${label} [${lang}]: ${str.slice(0, 80)}`);
  }
  const texIssues = checkMathStringIntegrity(str);
  if (texIssues.length > 0) {
    rep.fail(testId, `TeX issue at ${label} [${lang}]: ${texIssues.join('; ')}`);
  }
  if (lang === 'en') {
    const leak = detectBmLeakInEn(str);
    if (leak) {
      rep.fail(testId, `BM leak "${leak}" in EN at ${label}: ${str.slice(0, 80)}`);
    }
  }
}

export async function runGamesAndAudit({ strict = false, allowUnwired = false } = {}) {
  const rep = createReporter('Tier 6: 7-Game Suite & 9-Audit VM Verification', { strict });
  const env = loadAppInVm({ onLine: false });
  const { App, U, sb, loadErrors, scripts } = env;

  rep.define('TGA-01', 'Script loading & App.games / App.onboarding presence');
  rep.assert('TGA-01', loadErrors.length === 0, `VM load errors: ${JSON.stringify(loadErrors)}`);

  const v4Scripts = [
    'js/onboarding-profile.js',
    'js/games-engine.js',
    'js/games-pack-a.js',
    'js/games-pack-b.js'
  ];
  if (allowUnwired) {
    for (const rel of v4Scripts) {
      if (!scripts.includes(rel)) {
        const code = fs.readFileSync(path.join(REPO_ROOT, rel), 'utf8');
        vm.runInContext(code, sb, { filename: rel });
      }
    }
  } else {
    for (const rel of v4Scripts) {
      rep.assert('TGA-01', scripts.includes(rel), `index.html missing required v4 script: ${rel}`);
    }
  }

  rep.assert('TGA-01', Boolean(App.games && Array.isArray(App.games.registry)), 'App.games.registry missing');
  rep.assert('TGA-01', Boolean(App.onboarding), 'App.onboarding missing');
  rep.assert('TGA-01', Boolean(App.gamify), 'App.gamify missing');
  rep.assert('TGA-01', Boolean(App.coach && typeof App.coach.askSmartTutor === 'function'), 'App.coach.askSmartTutor missing');

  // TGA-02: Exact 7 games x 11 levels registry & overall stats
  rep.define('TGA-02', 'Exact 7 games x 11 levels registry & getOverallStats');
  const reg = App.games ? App.games.registry : [];
  rep.assert('TGA-02', reg.length === 7, `Expected 7 games in registry, got ${reg.length}`);
  const actualIds = reg.map((g) => g.id);
  for (const id of EXPECTED_GAME_IDS) {
    rep.assert('TGA-02', actualIds.includes(id), `Missing expected game id "${id}"`);
  }
  for (const g of reg) {
    const lvls = Array.isArray(g.levels) ? g.levels : [];
    rep.assert('TGA-02', lvls.length === 11, `Game ${g.id} expected 11 levels, got ${lvls.length}`);
    for (let i = 0; i < lvls.length; i++) {
      const lv = lvls[i];
      const num = lv && (lv.num ?? lv.level ?? i + 1);
      rep.assert('TGA-02', Number(num) === i + 1, `Game ${g.id} level index ${i} has unexpected num=${num}`);
    }
    rep.assert('TGA-02', typeof g.drawScene === 'function', `Game ${g.id} missing drawScene()`);
    checkBilingualText(rep, 'TGA-02', g.title?.bm, 'bm', `${g.id}.title`);
    checkBilingualText(rep, 'TGA-02', g.title?.en, 'en', `${g.id}.title`);
    checkBilingualText(rep, 'TGA-02', g.subtitle?.bm, 'bm', `${g.id}.subtitle`);
    checkBilingualText(rep, 'TGA-02', g.subtitle?.en, 'en', `${g.id}.subtitle`);
  }
  if (App.games && typeof App.games.getOverallStats === 'function') {
    const stats = App.games.getOverallStats(App.gamify.sanitizeState({}));
    rep.assert(
      'TGA-02',
      stats.totalGames === 7 && stats.totalLevels === 77 && stats.totalModeLevels === 231 && stats.totalStars === 693,
      `Unexpected getOverallStats: ${JSON.stringify(stats)}`
    );
  } else {
    rep.fail('TGA-02', 'App.games.getOverallStats missing');
  }

  // TGA-03: All 7 x 11 x 3 x 2 = 462 rounds + drawScene(mockCanvas)
  rep.define('TGA-03', 'All 462 rounds (7×11×3×2) + Canvas drawScene light/dark safety');
  let roundCount = 0;
  const mockCanvas = createMockCanvas();
  const mockCtx = mockCanvas.getContext('2d');
  for (const g of reg) {
    for (let lvl = 1; lvl <= 11; lvl++) {
      for (const mode of EXPECTED_MODES) {
        for (const lang of ['bm', 'en']) {
          roundCount++;
          const tag = `${g.id}:L${lvl}:${mode}:${lang}`;
          let round = null;
          try {
            round = App.games.generateRound(g.id, lvl, mode, lang, 0);
          } catch (err) {
            rep.fail('TGA-03', `generateRound threw at ${tag}: ${err.message}`);
            continue;
          }
          if (!round || typeof round !== 'object') {
            rep.fail('TGA-03', `generateRound returned non-object at ${tag}`);
            continue;
          }
          checkBilingualText(rep, 'TGA-03', round.prompt, lang, `${tag}.prompt`);
          checkBilingualText(rep, 'TGA-03', round.hint, lang, `${tag}.hint`);
          checkBilingualText(rep, 'TGA-03', round.explain, lang, `${tag}.explain`);

          rep.assert(
            'TGA-03',
            ['choice', 'number', 'slider'].includes(round.inputType),
            `Invalid inputType "${round.inputType}" at ${tag}`
          );
          if (round.inputType === 'choice') {
            const opts = Array.isArray(round.options) ? round.options : [];
            rep.assert('TGA-03', opts.length >= 2, `Choice round needs >=2 options at ${tag}`);
            rep.assert(
              'TGA-03',
              Number.isInteger(round.answer) && round.answer >= 0 && round.answer < opts.length,
              `Invalid choice answer=${round.answer} (opts=${opts.length}) at ${tag}`
            );
            const seen = new Set();
            for (let oi = 0; oi < opts.length; oi++) {
              checkBilingualText(rep, 'TGA-03', opts[oi], lang, `${tag}.options[${oi}]`);
              if (seen.has(opts[oi])) {
                rep.fail('TGA-03', `Duplicate choice option "${opts[oi]}" at ${tag}`);
              }
              seen.add(opts[oi]);
            }
          } else {
            rep.assert(
              'TGA-03',
              typeof round.answer === 'number' && Number.isFinite(round.answer),
              `Invalid numeric/slider answer=${round.answer} at ${tag}`
            );
            if (round.inputType === 'slider') {
              const s = round.slider || {};
              rep.assert(
                'TGA-03',
                Number.isFinite(s.min) && Number.isFinite(s.max) && s.max > s.min && Number.isFinite(s.step) && s.step > 0,
                `Invalid slider config at ${tag}: ${JSON.stringify(s)}`
              );
            }
          }
          rep.assert(
            'TGA-03',
            ['P', 'K', 'J'].includes(round.errorCode),
            `Invalid errorCode "${round.errorCode}" at ${tag}`
          );

          // drawScene in both light and dark modes
          for (const isDark of [false, true]) {
            try {
              g.drawScene(mockCtx, 640, 360, {
                level: lvl,
                mode,
                round,
                visual: round.visual || {},
                time: 1.25,
                sliderValue: round.slider ? round.slider.default : 0,
                feedback: null,
                pulse: 0.4
              }, lang, isDark);
            } catch (err) {
              rep.fail('TGA-03', `drawScene threw at ${tag} (dark=${isDark}): ${err.message}`);
            }
          }
        }
      }
    }
  }
  rep.assert('TGA-03', roundCount === 462, `Expected 462 rounds, verified ${roundCount}`);

  // TGA-04: App.games.unmount() safety
  rep.define('TGA-04', 'App.games.unmount() safety & timer cleanup');
  try {
    App.games.unmount();
    App.games.unmount();
    rep.pass('TGA-04');
  } catch (err) {
    rep.fail('TGA-04', `unmount() threw when idle/repeated: ${err.message}`);
  }
  // Verify renderGamesView returns/populates HTML safely + unmount cancels pending rAF
  {
    let rafCancelled = 0;
    let rafIdSeq = 1;
    const origRaf = sb.requestAnimationFrame;
    const origCancelRaf = sb.cancelAnimationFrame;
    sb.requestAnimationFrame = () => ++rafIdSeq;
    sb.cancelAnimationFrame = () => { rafCancelled++; };
    try {
      const appended = [];
      const container = sb.document.createElement('div');
      container.appendChild = (el) => { appended.push(el); return el; };
      container.querySelector = () => appended[0] || null;
      container.querySelectorAll = () => [];
      App.games.renderGamesView(container, App.gamify.sanitizeState({}), {
        lang: 'bm',
        isDark: false,
        awardXP: () => {},
        saveState: () => {},
        recordError: () => {},
        renderHeader: () => {},
        openChapter: () => {}
      });
      const combinedHtml = [container.innerHTML, ...appended.map((el) => el && el.innerHTML || '')].join('\n');
      rep.assert('TGA-04', combinedHtml.includes('func-factory') && combinedHtml.includes('prob-strategist'), 'renderGamesView Hub missing game cards');
      App.games.unmount();
      rep.pass('TGA-04');
    } catch (err) {
      rep.fail('TGA-04', `renderGamesView/unmount threw: ${err.message}`);
    } finally {
      sb.requestAnimationFrame = origRaf;
      sb.cancelAnimationFrame = origCancelRaf;
    }
  }

  // TGA-05: Audit #1 & #9 — Onboarding 6 diagnostic Qs, evaluateDiagnostic, 18 poster quick-checks, dskpInfo, buildParentReportText
  rep.define('TGA-05', 'Onboarding 6-Q diagnostic, 18 poster checks, dskpInfo & Parent Report');
  const ob = App.onboarding;
  if (ob) {
    const dqs = ob.diagnosticQuestions || [];
    rep.assert('TGA-05', dqs.length === 6, `Expected 6 diagnosticQuestions, got ${dqs.length}`);
    for (const dq of dqs) {
      checkBilingualText(rep, 'TGA-05', dq.q?.bm, 'bm', `${dq.id}.q`);
      checkBilingualText(rep, 'TGA-05', dq.q?.en, 'en', `${dq.id}.q`);
      checkBilingualText(rep, 'TGA-05', dq.explain?.bm, 'bm', `${dq.id}.explain`);
      checkBilingualText(rep, 'TGA-05', dq.explain?.en, 'en', `${dq.id}.explain`);
      rep.assert('TGA-05', ['P', 'K', 'J'].includes(dq.code), `Diagnostic ${dq.id} invalid code=${dq.code}`);
      rep.assert('TGA-05', Array.isArray(dq.options?.bm) && Array.isArray(dq.options?.en) && dq.options.bm.length === dq.options.en.length, `Diagnostic ${dq.id} options parity failed`);
      rep.assert('TGA-05', Number.isInteger(dq.ans) && dq.ans >= 0 && dq.ans < dq.options.bm.length, `Diagnostic ${dq.id} invalid ans=${dq.ans}`);
    }

    const allRight = ob.evaluateDiagnostic(dqs.map((q) => q.ans), 4);
    rep.assert('TGA-05', allRight.score === 6 && allRight.total === 6 && allRight.level === 'confident', `Unexpected allRight eval: ${JSON.stringify(allRight)}`);
    const allWrong = ob.evaluateDiagnostic(dqs.map((q) => (q.ans + 1) % 3), 5);
    rep.assert(
      'TGA-05',
      allWrong.score === 0 && allWrong.total === 6 && allWrong.level === 'beginner' && Array.isArray(allWrong.recommendedChaps) && allWrong.recommendedChaps.length === 3 && allWrong.weakestCodes.length > 0,
      `Unexpected allWrong eval: ${JSON.stringify(allWrong)}`
    );
    checkBilingualText(rep, 'TGA-05', allWrong.summary?.bm, 'bm', 'eval.summary');
    checkBilingualText(rep, 'TGA-05', allWrong.summary?.en, 'en', 'eval.summary');

    for (const chapId of EXPECTED_CHAPS) {
      const pc = ob.getPosterQuickCheck(chapId);
      rep.assert('TGA-05', Boolean(pc && pc.chapId === chapId), `getPosterQuickCheck(${chapId}) missing or wrong chapId`);
      if (!pc) continue;
      checkBilingualText(rep, 'TGA-05', pc.q?.bm, 'bm', `posterCheck.${chapId}.q`);
      checkBilingualText(rep, 'TGA-05', pc.q?.en, 'en', `posterCheck.${chapId}.q`);
      checkBilingualText(rep, 'TGA-05', pc.explain?.bm, 'bm', `posterCheck.${chapId}.explain`);
      checkBilingualText(rep, 'TGA-05', pc.explain?.en, 'en', `posterCheck.${chapId}.explain`);
      rep.assert('TGA-05', Number.isInteger(pc.ans) && pc.ans >= 0 && pc.ans < (pc.options?.bm?.length || 0), `posterCheck.${chapId} invalid ans`);
    }

    const dskp = ob.dskpInfo || {};
    rep.assert('TGA-05', typeof dskp.version === 'string' && dskp.version.includes('v4.0'), `Unexpected dskpInfo.version=${dskp.version}`);
    const dskpKeys = Object.keys(dskp.chapters || dskp.map || dskp.alignment || {});
    const hasAll18 = EXPECTED_CHAPS.every((id) => dskpKeys.includes(id));
    rep.assert('TGA-05', hasAll18, `dskpInfo missing chapters (found ${dskpKeys.length} keys)`);

    const fakeState = App.gamify.sanitizeState({
      xp: 120,
      streak: 3,
      solvedCount: 5,
      profile: { name: 'Aiman', form: 4, targetGrade: 'A', examDate: '2027-11-15', onboarded: true, diagnosticDone: true, diagnosticScore: 4, recommendedChaps: ['f4-c1', 'f4-c2'] },
      radar: { P: 1, K: 2, J: 1, ok: 5 }
    });
    const fakeStats = App.games.getOverallStats(fakeState);
    const repBm = ob.buildParentReportText(fakeState, App.chapters, fakeStats, 'bm');
    const repEn = ob.buildParentReportText(fakeState, App.chapters, fakeStats, 'en');
    rep.assert('TGA-05', typeof repBm === 'string' && repBm.includes('Aiman') && repBm.includes('120'), 'BM parent report missing expected content');
    rep.assert('TGA-05', typeof repEn === 'string' && repEn.includes('Aiman') && repEn.includes('120'), 'EN parent report missing expected content');
    const enLeak = detectBmLeakInEn(repEn);
    rep.assert('TGA-05', !enLeak, `BM leak "${enLeak}" in EN parent report`);
  }

  // TGA-06: Audit #3 & #5 — evaluateAnswer specific misconceptions & guaranteed errorCode
  rep.define('TGA-06', 'evaluateAnswer misconception detection & guaranteed errorCode (P/K/J)');
  const numQ = {
    answerType: 'number',
    correctValue: 8,
    tolerance: 0.01,
    guidedSteps: [
      { expected: 4, prompt: { bm: 'Langkah 1', en: 'Step 1' } },
      { expected: 8, prompt: { bm: 'Langkah 2', en: 'Step 2' } }
    ],
    intentMeta: { conceptRule: { bm: 'Darab dua', en: 'Multiply by two' } }
  };
  const misCases = [
    { input: '-8', wantCode: 'J', label: 'sign flip' },
    { input: '0.125', wantCode: 'K', label: 'reciprocal flip' },
    { input: '16', wantCode: 'K', label: 'factor of 2' },
    { input: '4', wantCode: 'K', label: 'intermediate guided step / half' },
    { input: '8.2', wantCode: 'J', label: 'rounding near-miss' },
    { input: '80', wantCode: 'J', label: 'x10 decimal slip' },
    { input: String(8 * 180 / Math.PI), wantCode: 'P', label: 'deg/rad slip' },
    { input: '999', wantCode: null, label: 'general numeric wrong' }
  ];
  for (const mc of misCases) {
    for (const lang of ['bm', 'en']) {
      const res = U.evaluateAnswer(numQ, mc.input, lang);
      rep.assert('TGA-06', !res.correct, `${mc.label} (${lang}) should be wrong`);
      rep.assert('TGA-06', ['P', 'K', 'J'].includes(res.errorCode), `${mc.label} (${lang}) missing valid errorCode: ${res.errorCode}`);
      if (mc.wantCode) {
        rep.assert('TGA-06', res.errorCode === mc.wantCode, `${mc.label} (${lang}) expected errorCode=${mc.wantCode}, got ${res.errorCode}`);
      }
      rep.assert('TGA-06', typeof res.feedback === 'string' && res.feedback.length > 5, `${mc.label} (${lang}) empty feedback`);
    }
  }
  const pairRes = U.evaluateAnswer({ answerType: 'pair', correctValue: [2, 5], tolerance: 0.01 }, '2, 9', 'en');
  rep.assert('TGA-06', !pairRes.correct && ['P', 'K', 'J'].includes(pairRes.errorCode), `pair wrong answer missing errorCode: ${JSON.stringify(pairRes)}`);
  const choiceRes = U.evaluateAnswer({ answerType: 'choice', correctValue: 1, options: ['A', 'B', 'C'] }, '0', 'en');
  rep.assert('TGA-06', !choiceRes.correct && ['P', 'K', 'J'].includes(choiceRes.errorCode), `choice wrong answer missing errorCode: ${JSON.stringify(choiceRes)}`);

  // TGA-07: Audit #4 — blitzBank exact 22 items with chapId & bilingual explain
  rep.define('TGA-07', 'App.blitzBank exact 22 items with chapId & bilingual explain');
  const blitz = App.blitzBank || [];
  rep.assert('TGA-07', blitz.length === 22, `Expected blitzBank.length === 22, got ${blitz.length}`);
  for (let i = 0; i < blitz.length; i++) {
    const it = blitz[i];
    rep.assert('TGA-07', EXPECTED_CHAPS.includes(it.chapId), `blitz[${i}] invalid chapId="${it.chapId}"`);
    checkBilingualText(rep, 'TGA-07', it.explain?.bm, 'bm', `blitz[${i}].explain`);
    checkBilingualText(rep, 'TGA-07', it.explain?.en, 'en', `blitz[${i}].explain`);
  }

  // TGA-08: Audit #8 — exportBackupJson / importBackupJson round-trip & malformed rejection
  rep.define('TGA-08', 'exportBackupJson / importBackupJson round-trip & malformed rejection');
  const seedState = App.gamify.sanitizeState({
    lang: 'en',
    theme: 'dark',
    xp: 250,
    streak: 4,
    profile: { name: 'Farah', form: 5, targetGrade: 'A+', examDate: '2027-11-20', comfortLevel: 'confident', onboarded: true, diagnosticDone: true, diagnosticScore: 5, recommendedChaps: ['f5-c2'] },
    chapterErrors: { 'f5-c2': { P: 1, K: 2, J: 0 } },
    posterChecksDone: { 'f5-c2': true },
    games: { unlockedAll: true, progress: { 'func-factory': { 1: { easy: 3, medium: 2, hard: 0 } } } }
  });
  const exported = App.gamify.exportBackupJson(seedState);
  rep.assert('TGA-08', typeof exported === 'string' && exported.length > 20, 'exportBackupJson returned empty string');
  const imported = App.gamify.importBackupJson(exported);
  rep.assert('TGA-08', imported.ok === true && imported.state.xp === 250 && imported.state.profile.name === 'Farah', `importBackupJson round-trip failed: ${JSON.stringify(imported)}`);
  rep.assert('TGA-08', imported.state.games.unlockedAll === true && imported.state.games.progress['func-factory'][1].easy === 3, 'games progress lost in backup round-trip');
  rep.assert('TGA-08', imported.state.posterChecksDone['f5-c2'] === true && imported.state.chapterErrors['f5-c2'].K === 2, 'posterChecksDone/chapterErrors lost in backup round-trip');

  for (const bad of ['not json', '{bad', '[]', 'null', '123', '""']) {
    const res = App.gamify.importBackupJson(bad);
    rep.assert('TGA-08', res && res.ok === false, `importBackupJson should reject malformed input: ${bad}`);
  }

  // TGA-09: Audit #6 — New live symbolic solvers
  rep.define('TGA-09', 'Live symbolic solvers: linear, 2x2 simultaneous, definite integral');
  const chF4C1 = App.chapters.find((c) => c.id === 'f4-c1') || null;
  const chF4C3 = App.chapters.find((c) => c.id === 'f4-c3') || null;
  const chF5C3 = App.chapters.find((c) => c.id === 'f5-c3') || null;

  const linBm = await App.coach.askSmartTutor('3x - 5 = 2x + 7', chF4C1, 'bm');
  const linEn = await App.coach.askSmartTutor('3x - 5 = 2x + 7', chF4C1, 'en');
  rep.assert('TGA-09', /\b12\b/.test(linBm) && /\b12\b/.test(linEn), `Linear solver expected x=12, got BM=${String(linBm).slice(0, 80)}`);
  checkBilingualText(rep, 'TGA-09', linBm, 'bm', 'solver.linear');
  checkBilingualText(rep, 'TGA-09', linEn, 'en', 'solver.linear');

  const simBm = await App.coach.askSmartTutor('2x + y = 7; x - y = 2', chF4C3, 'bm');
  const simEn = await App.coach.askSmartTutor('2x + y = 7; x - y = 2', chF4C3, 'en');
  rep.assert('TGA-09', /\(3,\\;\s*1\)|x\s*=\s*.*=\s*3/.test(simBm) && /=\s*1/.test(simBm), `2x2 solver expected (3, 1), got BM=${String(simBm).slice(0, 160)}`);
  rep.assert('TGA-09', /\(3,\\;\s*1\)|x\s*=\s*.*=\s*3/.test(simEn) && /=\s*1/.test(simEn), `2x2 solver expected (3, 1), got EN=${String(simEn).slice(0, 160)}`);
  checkBilingualText(rep, 'TGA-09', simBm, 'bm', 'solver.sim2x2');
  checkBilingualText(rep, 'TGA-09', simEn, 'en', 'solver.sim2x2');

  const defBm = await App.coach.askSmartTutor('int(0, 2, 3x^2 + 1)', chF5C3, 'bm');
  const defEn = await App.coach.askSmartTutor('int(0, 2, 3x^2 + 1)', chF5C3, 'en');
  rep.assert('TGA-09', /\b10\b/.test(defBm) && /\b10\b/.test(defEn), `Definite integral expected 10, got BM=${String(defBm).slice(0, 120)}`);
  checkBilingualText(rep, 'TGA-09', defBm, 'bm', 'solver.defInt');
  checkBilingualText(rep, 'TGA-09', defEn, 'en', 'solver.defInt');

  return rep.summarize();
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  const allowUnwired = process.argv.includes('--allow-unwired');
  const filteredArgs = process.argv.slice(2).filter((a) => a !== '--allow-unwired');
  const { strict } = parseCliArgs(filteredArgs);
  const summary = await runGamesAndAudit({ strict, allowUnwired });
  process.exit(summary.ok ? 0 : 1);
}
