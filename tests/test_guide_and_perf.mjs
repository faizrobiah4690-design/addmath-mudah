import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  REPO_ROOT,
  loadAppInVm,
  createReporter,
  detectBmLeakInEn,
  hasJsLeak
} from './lib/loader.mjs';

function stripHtmlTags(html) {
  return String(html || '')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function fmtLocalDate(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function localDateOffset(daysAgo) {
  const now = new Date();
  return fmtLocalDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysAgo));
}

function readRepoFile(relPath) {
  return fs.readFileSync(path.join(REPO_ROOT, relPath), 'utf8');
}

function hasNonBlockingLink(html, hrefPattern) {
  const linkTags = html.match(/<link\b[^>]*>/gi) || [];
  const matching = linkTags.filter((tag) => hrefPattern.test(tag) && /rel=["']stylesheet["']/i.test(tag));
  if (matching.length === 0) return { found: false, ok: false, detail: 'matching stylesheet link not found' };
  const nonBlocking = matching.filter(
    (tag) => /media=["']print["']/i.test(tag) && /\bonload\s*=/i.test(tag)
  );
  return {
    found: true,
    ok: nonBlocking.length > 0,
    detail: nonBlocking.length > 0 ? 'ok' : matching[0]
  };
}

export async function runGuideAndPerfTests({ strict = false } = {}) {
  const rep = createReporter('Tier 6: Guide Studio, Parent Radar, Perf & Security Gates', { strict });
  const { App, loadErrors } = loadAppInVm();

  // TGP-01: App.guide & renderGuideSectionHtml across tabs, expanded states, FAQ indices & languages
  rep.define('TGP-01', 'App.guide renderGuideSectionHtml (tabs, expanded, FAQ 0..4, BM/EN hygiene)');
  rep.assert('TGP-01', loadErrors.length === 0, 'VM script load errors detected', JSON.stringify(loadErrors[0]));
  rep.assert(
    'TGP-01',
    Boolean(App?.guide && typeof App.guide.renderGuideSectionHtml === 'function'),
    'App.guide.renderGuideSectionHtml missing'
  );

  if (App?.guide && typeof App.guide.renderGuideSectionHtml === 'function' && App?.gamify) {
    const sampleState = App.gamify.sanitizeState({
      radar: { P: 2, K: 1, J: 0, ok: 4 },
      comfortMode: false
    });
    const activeChap = (App.chapters && App.chapters[0]) || { id: 'f4-c1', title: { bm: 'Fungsi', en: 'Functions' } };
    const tabs = ['student', 'parent', 'features'];
    const langs = ['bm', 'en'];

    for (const lang of langs) {
      // Collapsed state
      const collapsedHtml = App.guide.renderGuideSectionHtml(sampleState, activeChap, lang, {
        expanded: false,
        tab: 'student',
        openFaq: null
      });
      rep.assert('TGP-01', typeof collapsedHtml === 'string' && collapsedHtml.length > 0, `Collapsed guide HTML empty [${lang}]`);
      rep.assert('TGP-01', collapsedHtml.includes('id="guide-to-start-section"'), `Missing #guide-to-start-section (collapsed) [${lang}]`);
      rep.assert('TGP-01', collapsedHtml.includes('id="btn-toggle-guide"'), `Missing #btn-toggle-guide (collapsed) [${lang}]`);
      rep.assert('TGP-01', /id="btn-toggle-guide"[^>]*aria-expanded="false"|aria-expanded="false"[^>]*id="btn-toggle-guide"/i.test(collapsedHtml), `Collapsed #btn-toggle-guide missing aria-expanded="false" [${lang}]`);
      rep.assert('TGP-01', !hasJsLeak(collapsedHtml, false), `JS leak in collapsed guide HTML [${lang}]`);
      if (lang === 'en') {
        const leak = detectBmLeakInEn(stripHtmlTags(collapsedHtml));
        rep.assert('TGP-01', !leak, `BM leak "${leak}" in collapsed guide EN text`);
      }

      // Expanded across all 3 tabs
      for (const tab of tabs) {
        const faqIndices = tab === 'features' ? [0, 1, 2, 3, 4] : [null];
        for (const openFaq of faqIndices) {
          const html = App.guide.renderGuideSectionHtml(sampleState, activeChap, lang, {
            expanded: true,
            tab,
            openFaq
          });
          const tag = `${lang}:${tab}:faq=${openFaq}`;
          rep.assert('TGP-01', typeof html === 'string' && html.length > 0, `Empty guide HTML at ${tag}`);
          rep.assert('TGP-01', html.includes('id="guide-to-start-section"'), `Missing #guide-to-start-section at ${tag}`);
          rep.assert('TGP-01', html.includes('id="btn-toggle-guide"'), `Missing #btn-toggle-guide at ${tag}`);
          rep.assert('TGP-01', /id="btn-toggle-guide"[^>]*aria-expanded="true"|aria-expanded="true"[^>]*id="btn-toggle-guide"/i.test(html), `Expanded #btn-toggle-guide missing aria-expanded="true" at ${tag}`);
          rep.assert('TGP-01', html.includes('data-guide-tab="student"'), `Missing student tab button at ${tag}`);
          rep.assert('TGP-01', html.includes('data-guide-tab="parent"'), `Missing parent tab button at ${tag}`);
          rep.assert('TGP-01', html.includes('data-guide-tab="features"'), `Missing features tab button at ${tag}`);

          if (tab === 'student') {
            rep.assert('TGP-01', html.includes('id="btn-guide-diag"'), `Missing #btn-guide-diag at ${tag}`);
            rep.assert('TGP-01', html.includes('data-guide-path='), `Missing [data-guide-path=] buttons at ${tag}`);
            for (const pathKey of ['weak-basics', 'exam-sprint', 'homework-help', 'score-a-plus']) {
              rep.assert('TGP-01', html.includes(`data-guide-path="${pathKey}"`), `Missing path "${pathKey}" at ${tag}`);
            }
          } else if (tab === 'parent') {
            rep.assert('TGP-01', html.includes('id="btn-guide-parent-comfort"'), `Missing #btn-guide-parent-comfort at ${tag}`);
          } else if (tab === 'features') {
            for (let i = 0; i < 5; i++) {
              rep.assert('TGP-01', html.includes(`data-guide-faq="${i}"`), `Missing FAQ item ${i} at ${tag}`);
            }
            if (openFaq !== null) {
              const openBtnRe = new RegExp(
                `data-guide-faq="${openFaq}"[^>]*aria-expanded="true"|aria-expanded="true"[^>]*data-guide-faq="${openFaq}"`,
                'i'
              );
              rep.assert('TGP-01', openBtnRe.test(html), `FAQ button ${openFaq} missing aria-expanded="true" at ${tag}`);
            }
          }

          rep.assert('TGP-01', !hasJsLeak(html, false), `JS leak (NaN/undefined) in guide HTML at ${tag}`);
          if (lang === 'en') {
            const plain = stripHtmlTags(html);
            const leak = detectBmLeakInEn(plain);
            rep.assert('TGP-01', !leak, `BM leak "${leak}" in guide EN text at ${tag}`);
          }
        }
      }
    }
  }

  // TGP-02: Parent Radar Advice, Report Text & DSKP version compatibility
  rep.define('TGP-02', 'App.onboarding.getParentRadarAdvice, buildParentReportText & dskpInfo.version');
  const ob = App?.onboarding;
  rep.assert('TGP-02', Boolean(ob && typeof ob.getParentRadarAdvice === 'function'), 'App.onboarding.getParentRadarAdvice missing');
  rep.assert('TGP-02', Boolean(ob && typeof ob.buildParentReportText === 'function'), 'App.onboarding.buildParentReportText missing');
  rep.assert('TGP-02', Boolean(ob?.dskpInfo && String(ob.dskpInfo.version || '').includes('v4.0')), `dskpInfo.version must include "v4.0", got "${ob?.dskpInfo?.version}"`);

  if (ob && typeof ob.getParentRadarAdvice === 'function') {
    const cases = [
      { radar: { P: 3, K: 1, J: 0, ok: 2 }, expectedTop: 'P' },
      { radar: { P: 0, K: 4, J: 1, ok: 2 }, expectedTop: 'K' },
      { radar: { P: 0, K: 0, J: 5, ok: 2 }, expectedTop: 'J' },
      { radar: { P: 0, K: 0, J: 0, ok: 0 }, expectedTop: 'none' }
    ];
    for (const { radar, expectedTop } of cases) {
      for (const lang of ['bm', 'en']) {
        const res = ob.getParentRadarAdvice(radar, lang);
        const tag = `${JSON.stringify(radar)}:${lang}`;
        rep.assert('TGP-02', Boolean(res && typeof res === 'object'), `Advice not an object for ${tag}`);
        rep.assert('TGP-02', res?.topCode === expectedTop, `Expected topCode="${expectedTop}", got "${res?.topCode}" for ${tag}`);
        rep.assert('TGP-02', typeof res?.headline === 'string' && res.headline.trim().length > 0, `Empty headline for ${tag}`);
        rep.assert('TGP-02', typeof res?.action === 'string' && res.action.trim().length > 0, `Empty action for ${tag}`);
        rep.assert('TGP-02', !hasJsLeak(res?.headline || '', false) && !hasJsLeak(res?.action || '', false), `JS leak in advice for ${tag}`);
        if (lang === 'en') {
          const hLeak = detectBmLeakInEn(res?.headline || '');
          const aLeak = detectBmLeakInEn(res?.action || '');
          rep.assert('TGP-02', !hLeak, `BM leak "${hLeak}" in advice.headline EN for ${tag}`);
          rep.assert('TGP-02', !aLeak, `BM leak "${aLeak}" in advice.action EN for ${tag}`);
        }
      }
    }
  }

  if (ob && typeof ob.buildParentReportText === 'function' && App?.gamify && App?.games) {
    const repState = App.gamify.sanitizeState({
      radar: { P: 3, K: 1, J: 0, ok: 2 },
      profile: { name: 'Aina', form: 5, targetGrade: 'A', onboarded: true }
    });
    const gStats = App.games.getOverallStats(repState);
    const reportBm = ob.buildParentReportText(repState, App.chapters || [], gStats, 'bm');
    const reportEn = ob.buildParentReportText(repState, App.chapters || [], gStats, 'en');
    rep.assert('TGP-02', typeof reportBm === 'string' && reportBm.includes('Cadangan Tindakan:'), 'BM parent report missing "Cadangan Tindakan:"');
    rep.assert('TGP-02', typeof reportEn === 'string' && reportEn.includes('Recommended Next Action:'), 'EN parent report missing "Recommended Next Action:"');
    rep.assert('TGP-02', !hasJsLeak(reportBm, false) && !hasJsLeak(reportEn, false), 'JS leak in parent report text');
    const rLeak = detectBmLeakInEn(reportEn);
    rep.assert('TGP-02', !rLeak, `BM leak "${rLeak}" in EN parent report text`);
  }

  // TGP-03: Static Performance & Security Gates
  rep.define('TGP-03', 'Static Performance & Security Gates (defer, async CSS, manifest, SW, _headers, API key, CSS fixes, XSS)');
  const indexHtml = readRepoFile('index.html');
  const localScriptTags = [...indexHtml.matchAll(/<script\b[^>]*\bsrc=["'](?:\.\/)?js\/[^"']+["'][^>]*>/gi)].map((m) => m[0]);
  rep.assert('TGP-03', localScriptTags.length >= 20, `Expected >=20 local js/ script tags, got ${localScriptTags.length}`);
  for (const tag of localScriptTags) {
    rep.assert('TGP-03', /\bdefer\b/i.test(tag), `Local script missing defer attribute: ${tag}`);
  }

  for (const [label, pattern] of [
    ['Google Fonts', /fonts\.googleapis\.com/i],
    ['KaTeX CSS', /katex.*\.css/i],
    ['games-arcade.css', /games-arcade\.css/i]
  ]) {
    const chk = hasNonBlockingLink(indexHtml, pattern);
    rep.assert('TGP-03', chk.ok, `${label} stylesheet not non-render-blocking (media="print" + onload): ${chk.detail}`);
  }

  // manifest.json
  const manifestPath = path.join(REPO_ROOT, 'manifest.json');
  rep.assert('TGP-03', fs.existsSync(manifestPath), 'manifest.json missing');
  if (fs.existsSync(manifestPath)) {
    let manifest = null;
    try {
      manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    } catch (err) {
      rep.fail('TGP-03', `manifest.json invalid JSON: ${err.message}`);
    }
    if (manifest) {
      const icon192 = Array.isArray(manifest.icons)
        ? manifest.icons.find((ic) => String(ic?.src || '').includes('assets/icon-192.png'))
        : null;
      rep.assert('TGP-03', Boolean(icon192), 'manifest.json missing assets/icon-192.png icon entry');
      rep.assert('TGP-03', fs.existsSync(path.join(REPO_ROOT, 'assets/icon-192.png')), 'assets/icon-192.png file missing on disk');
    }
  }

  // sw.js
  const swPath = path.join(REPO_ROOT, 'sw.js');
  rep.assert('TGP-03', fs.existsSync(swPath), 'sw.js missing');
  if (fs.existsSync(swPath)) {
    const swSrc = fs.readFileSync(swPath, 'utf8');
    rep.assert('TGP-03', /const\s+CACHE_NAME\s*=\s*['"][^'"]+['"]/.test(swSrc), 'sw.js missing versioned CACHE_NAME');
    rep.assert('TGP-03', /addEventListener\s*\(\s*['"]install['"]/.test(swSrc), 'sw.js missing install listener');
    rep.assert('TGP-03', /addEventListener\s*\(\s*['"]activate['"]/.test(swSrc), 'sw.js missing activate listener');
    rep.assert('TGP-03', /addEventListener\s*\(\s*['"]fetch['"]/.test(swSrc), 'sw.js missing fetch listener');
    rep.assert('TGP-03', /\.method\s*!==?\s*['"]GET['"]|\.method\s*===?\s*['"]GET['"]/i.test(swSrc), 'sw.js missing GET method guard');
    rep.assert('TGP-03', /\.origin\s*(!==?|===?)\s*self\.location\.origin/.test(swSrc), 'sw.js missing same-origin guard');
  }

  // _headers
  const headersPath = path.join(REPO_ROOT, '_headers');
  rep.assert('TGP-03', fs.existsSync(headersPath), '_headers missing');
  if (fs.existsSync(headersPath)) {
    const hSrc = fs.readFileSync(headersPath, 'utf8');
    rep.assert('TGP-03', /Content-Security-Policy:/i.test(hSrc), '_headers missing Content-Security-Policy');
    rep.assert('TGP-03', /X-Content-Type-Options:\s*nosniff/i.test(hSrc), '_headers missing X-Content-Type-Options: nosniff');
    rep.assert('TGP-03', /X-Frame-Options:\s*DENY/i.test(hSrc), '_headers missing X-Frame-Options: DENY');
    rep.assert('TGP-03', /Referrer-Policy:/i.test(hSrc), '_headers missing Referrer-Policy');
  }

  // js/diagnostic-coach.js
  const coachSrc = readRepoFile('js/diagnostic-coach.js');
  rep.assert('TGP-03', !coachSrc.includes('?key='), 'js/diagnostic-coach.js must not pass API key via ?key= query parameter');
  rep.assert('TGP-03', /['"]x-goog-api-key['"]\s*:/i.test(coachSrc), 'js/diagnostic-coach.js missing x-goog-api-key header');
  rep.assert('TGP-03', coachSrc.includes('AbortController') && /typeof\s+AbortController\s*===?\s*['"]function['"]/.test(coachSrc), 'js/diagnostic-coach.js must use AbortController guarded for Node VM');

  // css/styles.css
  const stylesSrc = readRepoFile('css/styles.css');
  rep.assert('TGP-03', !stylesSrc.includes('100vw'), 'css/styles.css must contain zero 100vw occurrences');
  rep.assert('TGP-03', !stylesSrc.includes('body.comfort-mode'), 'css/styles.css must contain zero body.comfort-mode occurrences');

  // js/app.js
  const appSrc = readRepoFile('js/app.js');
  rep.assert('TGP-03', appSrc.includes('escapeHtml(pairs.join'), 'js/app.js runSolverCard must escape pairs.join with escapeHtml(...)');
  rep.assert('TGP-03', appSrc.includes('./sw.js') && /https:/i.test(appSrc), 'js/app.js must register ./sw.js guarded by https:');

  // TGP-04: studyLog sanitization, backup compatibility & touchDailySession
  rep.define('TGP-04', 'App.gamify.sanitizeState studyLog validation & touchDailySession streak logic');
  const G = App?.gamify;
  rep.assert('TGP-04', Boolean(G && typeof G.sanitizeState === 'function'), 'App.gamify.sanitizeState missing');
  rep.assert('TGP-04', Boolean(G && typeof G.touchDailySession === 'function'), 'App.gamify.touchDailySession missing');

  if (G && typeof G.sanitizeState === 'function') {
    const defLog = G.defaultState?.studyLog || {};
    rep.assert('TGP-04', defLog.lastChapterId === 'f4-c1', `Expected default lastChapterId='f4-c1', got '${defLog.lastChapterId}'`);
    rep.assert('TGP-04', defLog.lastSubTab === 'concept', `Expected default lastSubTab='concept', got '${defLog.lastSubTab}'`);
    rep.assert('TGP-04', defLog.guideDismissed === false, `Expected default guideDismissed=false, got '${defLog.guideDismissed}'`);

    const valid = G.sanitizeState({
      studyLog: {
        lastDate: '2026-12-20',
        sessions: 4,
        studyQuizAnswered: 9,
        lastChapterId: 'f5-c3',
        lastSubTab: 'solver',
        guideDismissed: true
      }
    });
    rep.assert('TGP-04', valid.studyLog.lastChapterId === 'f5-c3', 'Valid lastChapterId rejected');
    rep.assert('TGP-04', valid.studyLog.lastSubTab === 'solver', 'Valid lastSubTab rejected');
    rep.assert('TGP-04', valid.studyLog.guideDismissed === true, 'Valid guideDismissed rejected');

    // Invalid & prototype-polluting payload
    const pollutedInput = JSON.parse(
      '{"studyLog":{"lastChapterId":"f9-c99","lastSubTab":"__proto__","guideDismissed":"yes","__proto__":{"polluted":true},"constructor":"bad","prototype":"bad"}}'
    );
    const cleaned = G.sanitizeState(pollutedInput);
    rep.assert('TGP-04', cleaned.studyLog.lastChapterId === 'f4-c1', `Invalid lastChapterId not reset: ${cleaned.studyLog.lastChapterId}`);
    rep.assert('TGP-04', cleaned.studyLog.lastSubTab === 'concept', `Invalid lastSubTab not reset: ${cleaned.studyLog.lastSubTab}`);
    rep.assert('TGP-04', cleaned.studyLog.guideDismissed === true, 'Truthy guideDismissed should coerce to boolean true');
    rep.assert('TGP-04', !({}).polluted, 'Prototype pollution detected on Object.prototype');
    rep.assert('TGP-04', !Object.prototype.hasOwnProperty.call(cleaned.studyLog, 'constructor'), 'Forbidden key constructor leaked into studyLog');
    rep.assert('TGP-04', !Object.prototype.hasOwnProperty.call(cleaned.studyLog, 'prototype'), 'Forbidden key prototype leaked into studyLog');

    const badChap2 = G.sanitizeState({ studyLog: { lastChapterId: '../secret', lastSubTab: 'hack', guideDismissed: 0 } });
    rep.assert('TGP-04', badChap2.studyLog.lastChapterId === 'f4-c1', 'Path-traversal lastChapterId not rejected');
    rep.assert('TGP-04', badChap2.studyLog.lastSubTab === 'concept', 'Unknown lastSubTab not rejected');
    rep.assert('TGP-04', badChap2.studyLog.guideDismissed === false, 'Falsy guideDismissed should coerce to false');

    // Backward compatibility with old backup lacking new fields
    const oldBackup = JSON.stringify({
      app: 'AddMath Mudah',
      version: '4.0',
      state: {
        lang: 'en',
        xp: 150,
        streak: 3,
        studyLog: { lastDate: '2026-10-01', sessions: 2, studyQuizAnswered: 5 }
      }
    });
    const imp = G.importBackupJson(oldBackup);
    rep.assert('TGP-04', imp.ok === true, `Legacy backup import failed: ${imp.error}`);
    rep.assert('TGP-04', imp.state?.studyLog?.lastChapterId === 'f4-c1', 'Legacy backup missing default lastChapterId');
    rep.assert('TGP-04', imp.state?.studyLog?.lastSubTab === 'concept', 'Legacy backup missing default lastSubTab');
    rep.assert('TGP-04', imp.state?.studyLog?.guideDismissed === false, 'Legacy backup missing default guideDismissed');
    rep.assert('TGP-04', imp.state?.studyLog?.sessions === 2, 'Legacy backup sessions corrupted');
  }

  if (G && typeof G.touchDailySession === 'function') {
    const today = localDateOffset(0);
    const yesterday = localDateOffset(1);
    const twoDaysAgo = localDateOffset(2);

    // First visit
    const s1 = G.sanitizeState({ streak: 1, studyLog: { lastDate: '', sessions: 0 } });
    const r1 = G.touchDailySession(s1);
    rep.assert('TGP-04', r1 === true, 'First visit touchDailySession should return true');
    rep.assert('TGP-04', s1.studyLog.sessions === 1, `First visit sessions expected 1, got ${s1.studyLog.sessions}`);
    rep.assert('TGP-04', s1.studyLog.lastDate === today, `First visit lastDate expected ${today}, got ${s1.studyLog.lastDate}`);
    rep.assert('TGP-04', s1.streak === 1, `First visit streak expected 1, got ${s1.streak}`);

    // Same day (no-op)
    const r2 = G.touchDailySession(s1);
    rep.assert('TGP-04', r2 === false, 'Same-day touchDailySession should return false');
    rep.assert('TGP-04', s1.studyLog.sessions === 1, `Same-day sessions should remain 1, got ${s1.studyLog.sessions}`);
    rep.assert('TGP-04', s1.streak === 1, `Same-day streak should remain 1, got ${s1.streak}`);

    // Consecutive day (streak++)
    const s3 = G.sanitizeState({ streak: 3, studyLog: { lastDate: yesterday, sessions: 2 } });
    const r3 = G.touchDailySession(s3);
    rep.assert('TGP-04', r3 === true, 'Consecutive day touchDailySession should return true');
    rep.assert('TGP-04', s3.studyLog.sessions === 3, `Consecutive day sessions expected 3, got ${s3.studyLog.sessions}`);
    rep.assert('TGP-04', s3.studyLog.lastDate === today, `Consecutive day lastDate expected ${today}, got ${s3.studyLog.lastDate}`);
    rep.assert('TGP-04', s3.streak === 4, `Consecutive day streak expected 4, got ${s3.streak}`);

    // Missed gap (>= 2 days, streak resets to 1)
    const s4 = G.sanitizeState({ streak: 7, studyLog: { lastDate: twoDaysAgo, sessions: 5 } });
    const r4 = G.touchDailySession(s4);
    rep.assert('TGP-04', r4 === true, 'Missed gap touchDailySession should return true');
    rep.assert('TGP-04', s4.studyLog.sessions === 6, `Missed gap sessions expected 6, got ${s4.studyLog.sessions}`);
    rep.assert('TGP-04', s4.studyLog.lastDate === today, `Missed gap lastDate expected ${today}, got ${s4.studyLog.lastDate}`);
    rep.assert('TGP-04', s4.streak === 1, `Missed gap streak expected 1, got ${s4.streak}`);

    // Missing studyLog object defensively initialized
    const s5 = G.sanitizeState({ streak: 2 });
    delete s5.studyLog;
    const r5 = G.touchDailySession(s5);
    rep.assert('TGP-04', r5 === true && s5.studyLog?.sessions === 1 && s5.studyLog?.lastDate === today, 'Missing studyLog should initialize safely');
  }

  return rep.summarize();
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const res = await runGuideAndPerfTests({ strict: process.argv.includes('--strict') });
  process.exit(res.ok ? 0 : 1);
}
