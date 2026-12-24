import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { REPO_ROOT } from './lib/loader.mjs';
import { startStaticServer, launchHeadlessBrowser } from './lib/browser.mjs';

const DEFAULT_SHOT_DIR =
  'C:\\Users\\sklei\\.gemini\\antigravity\\brain\\bc52b89a-6302-4749-8b3c-eea01640af75';
const SHOT_DIR = process.env.PLAYTEST_SHOT_DIR || DEFAULT_SHOT_DIR;

const BM_UI_LEAKS = ['Keluar', 'Seterusnya', 'Petunjuk', 'Mod Bebas', 'Cabaran Harian'];

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

async function saveShot(page, filename) {
  fs.mkdirSync(SHOT_DIR, { recursive: true });
  const outPath = path.join(SHOT_DIR, filename);
  if (!page.raw || typeof page.raw.screenshot !== 'function') {
    throw new Error(`Screenshot API unavailable on driver "${page.driver}" for ${filename}`);
  }
  await page.raw.screenshot({ path: outPath, fullPage: false });
  return outPath;
}

async function waitFrames(page, ms = 250) {
  await page.evaluate(
    (delay) =>
      new Promise((resolve) => {
        setTimeout(() => {
          requestAnimationFrame(() => requestAnimationFrame(resolve));
        }, delay);
      }),
    ms
  );
}

function assertZeroErrors(page, phase) {
  const { pageErrors, consoleErrors, localFailedRequests } = page.getErrors();
  const issues = [];
  if (pageErrors.length) issues.push(`pageerror(${pageErrors.length}): ${pageErrors[0]}`);
  if (consoleErrors.length) issues.push(`console.error(${consoleErrors.length}): ${consoleErrors[0]}`);
  if (localFailedRequests.length) {
    issues.push(`local404(${localFailedRequests.length}): ${localFailedRequests[0]}`);
  }
  assert(issues.length === 0, `[${phase}] Runtime/network errors: ${issues.join(' | ')}`);
}

async function assertNoOverflow(page, phase, viewportLabel) {
  const info = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
    bodyScrollWidth: document.body ? document.body.scrollWidth : 0
  }));
  assert(
    info.scrollWidth <= info.innerWidth,
    `[${phase} @ ${viewportLabel}] Horizontal overflow: scrollWidth=${info.scrollWidth} > innerWidth=${info.innerWidth}`
  );
  return info;
}

async function snapCanvas(page, snapKey) {
  return page.evaluate((key) => {
    const canvas = document.querySelector('#game-stage-canvas');
    if (!canvas) throw new Error('#game-stage-canvas not found for pixel snapshot');
    const rect = canvas.getBoundingClientRect();
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not get 2d context from #game-stage-canvas');
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const dataUrlLen = canvas.toDataURL('image/png').length;
    window.__gmPlaytestSnaps = window.__gmPlaytestSnaps || {};
    window.__gmPlaytestSnaps[key] = new Uint8Array(img.data);
    return {
      width: canvas.width,
      height: canvas.height,
      clientWidth: Math.round(rect.width),
      clientHeight: Math.round(rect.height),
      dataUrlLen,
      bytes: img.data.length
    };
  }, snapKey);
}

async function diffCanvasSnaps(page, keyA, keyB) {
  return page.evaluate(
    ([aKey, bKey]) => {
      const snaps = window.__gmPlaytestSnaps || {};
      const a = snaps[aKey];
      const b = snaps[bKey];
      if (!a || !b) return { ok: false, reason: `Missing snap ${aKey} or ${bKey}`, diffPixels: 0 };
      if (a.length !== b.length) {
        return { ok: true, resized: true, diffPixels: Math.max(a.length, b.length) / 4, totalPixels: Math.max(a.length, b.length) / 4 };
      }
      let diffPixels = 0;
      let maxDelta = 0;
      const totalPixels = a.length / 4;
      for (let i = 0; i < a.length; i += 4) {
        const dr = Math.abs(a[i] - b[i]);
        const dg = Math.abs(a[i + 1] - b[i + 1]);
        const db = Math.abs(a[i + 2] - b[i + 2]);
        const da = Math.abs(a[i + 3] - b[i + 3]);
        const m = Math.max(dr, dg, db, da);
        if (m > 0) {
          diffPixels++;
          if (m > maxDelta) maxDelta = m;
        }
      }
      return { ok: true, resized: false, diffPixels, totalPixels, maxDelta };
    },
    [keyA, keyB]
  );
}

async function assertNoBmLeaksInEn(page, phase) {
  const leaks = await page.evaluate((terms) => {
    const root = document.querySelector('#main-view');
    if (!root) return [];
    const txt = root.innerText || '';
    const hits = [];
    for (const term of terms) {
      const re = new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
      if (re.test(txt)) hits.push(term);
    }
    return hits;
  }, BM_UI_LEAKS);
  assert(
    leaks.length === 0,
    `[${phase}] Malay UI leak(s) detected in EN mode: ${leaks.join(', ')}`
  );
}

async function findButton(page, selectors, textPattern) {
  return page.evaluate(
    ({ selectors, textPattern }) => {
      for (const sel of selectors) {
        const el = document.querySelector(sel);
        if (el) {
          const r = el.getBoundingClientRect();
          if (r.width > 0 && r.height > 0) {
            return { found: true, selector: sel, text: (el.innerText || el.getAttribute('title') || '').trim() };
          }
        }
      }
      if (textPattern) {
        const re = new RegExp(textPattern, 'i');
        const candidates = Array.from(document.querySelectorAll('#main-view button, #main-view [role="button"]'));
        for (const el of candidates) {
          const txt = `${el.innerText || ''} ${el.getAttribute('aria-label') || ''} ${el.getAttribute('title') || ''}`.trim();
          if (re.test(txt)) {
            const r = el.getBoundingClientRect();
            if (r.width > 0 && r.height > 0) {
              return {
                found: true,
                selector: el.id
                  ? `#${el.id}`
                  : el.getAttribute('data-game-action')
                    ? `[data-game-action="${el.getAttribute('data-game-action')}"]`
                    : null,
                text: txt
              };
            }
          }
        }
      }
      return { found: false, selector: null, text: '' };
    },
    { selectors, textPattern }
  );
}

async function clickFirstMatching(page, selectors, textPattern, label) {
  const hit = await page.evaluate(
    ({ selectors, textPattern }) => {
      for (const sel of selectors) {
        const el = document.querySelector(sel);
        if (el) {
          el.scrollIntoView({ block: 'center', inline: 'nearest' });
          el.click();
          return { clicked: true, via: sel };
        }
      }
      if (textPattern) {
        const re = new RegExp(textPattern, 'i');
        const candidates = Array.from(document.querySelectorAll('#main-view button, #main-view [role="button"]'));
        for (const el of candidates) {
          const txt = `${el.innerText || ''} ${el.getAttribute('aria-label') || ''} ${el.getAttribute('title') || ''}`.trim();
          if (re.test(txt)) {
            el.scrollIntoView({ block: 'center', inline: 'nearest' });
            el.click();
            return { clicked: true, via: `text:${txt.slice(0, 40)}` };
          }
        }
      }
      return { clicked: false, via: null };
    },
    { selectors, textPattern }
  );
  assert(hit.clicked, `Could not find clickable control for ${label}`);
  return hit;
}

async function dismissOptionalOverlay(page) {
  await page.evaluate(() => {
    const closeBtns = document.querySelectorAll(
      '[data-onboarding-skip], #btn-skip-onboarding, .onboarding-skip, #btn-close-onboarding'
    );
    for (const b of closeBtns) b.click();
  });
}

async function answerCurrentRound(page, phaseLabel) {
  const info = await page.evaluate(() => {
    const choiceBtns = Array.from(
      document.querySelectorAll('[data-game-action="choice"]:not([disabled])')
    );
    const numInp = document.querySelector('#game-num-inp');
    const sliderInp = document.querySelector('#game-slider-inp');
    return {
      choiceCount: choiceBtns.length,
      choiceIdx: choiceBtns.length ? choiceBtns[0].getAttribute('data-choice-idx') : null,
      hasNum: Boolean(numInp),
      hasSlider: Boolean(sliderInp)
    };
  });

  if (info.choiceCount > 0 && info.choiceIdx !== null) {
    await page.click(`[data-game-action="choice"][data-choice-idx="${info.choiceIdx}"]`);
  } else if (info.hasSlider) {
    await page.click('[data-game-action="submit-slider"]');
  } else if (info.hasNum) {
    await page.fill('#game-num-inp', '1');
    await page.click('[data-game-action="submit-number"]');
  } else {
    throw new Error(`[${phaseLabel}] No interactive answer control found (choice/slider/number)`);
  }
  await page.waitForSelector('.gm-insight-body', { timeout: 6000 });
}

export async function runGamesPlaytest() {
  const startedAt = Date.now();
  const report = { shots: {}, checks: [] };
  const record = (name, detail = '') => {
    report.checks.push({ name, detail });
    console.log(`  [PASS] ${name}${detail ? ` — ${detail}` : ''}`);
  };

  let server;
  let browser;
  let ctx;

  try {
    server = await startStaticServer(REPO_ROOT);
    browser = await launchHeadlessBrowser();
    console.log(`AddMath Mudah v5.0 Living-Frame Playtest (GD-008) | driver=${browser.driver} | url=${server.baseUrl}`);

    ctx = await browser.newContext({ offline: false, viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();

    // 1. Boot app and open Games Atlas Hub (Desktop 1280x800)
    await page.goto(server.baseUrl);
    await dismissOptionalOverlay(page);
    await clickFirstMatching(
      page,
      ['#side-main-nav [data-nav="games"]', '[data-nav="games"]'],
      '7 Games',
      'Games nav tab'
    );
    await page.waitForSelector('.gm-card', { timeout: 8000 });
    await waitFrames(page, 350);

    // Hub structural checks
    const hubInfo = await page.evaluate(() => {
      const cards = document.querySelectorAll('.gm-card').length;
      const filterBtns = document.querySelectorAll('[data-game-action="filter-form"], [data-game-action="set-filter"], .gm-filters button, .gm-pill').length;
      const dailyBtn = Boolean(
        document.querySelector('[data-game-action*="daily"], [id*="daily"], .gm-daily-btn, .gm-daily-orb')
      ) || /cabaran harian|daily/i.test(document.querySelector('#main-view')?.innerText || '');
      const trailCtrl = Boolean(
        document.querySelector('[data-game-action*="trail"], [data-trail], .gm-trail, .gm-trails')
      ) || /trail|denai|jejak/i.test(document.querySelector('#main-view')?.innerText || '');
      return { cards, filterBtns, dailyBtn, trailCtrl };
    });
    assert(hubInfo.cards === 7, `Hub expected 7 .gm-card elements, got ${hubInfo.cards}`);
    assert(hubInfo.filterBtns >= 3, `Hub expected >= 3 Form filter buttons, got ${hubInfo.filterBtns}`);
    assert(hubInfo.dailyBtn, 'Hub missing Daily Mastery Gauntlet button/CTA');
    assert(hubInfo.trailCtrl, 'Hub missing Energy Trail selector');

    // Test Form filters (F4 -> 4 games, F5 -> 3 games, All -> 7 games)
    await clickFirstMatching(page, ['[data-game-action="filter-form"][data-form="4"]', '[data-form="4"]'], '^\\s*(T4|F4|Tingkatan 4|Form 4)', 'Form 4 filter');
    await waitFrames(page, 120);
    const f4Count = await page.evaluate(() => document.querySelectorAll('.gm-card').length);
    assert(f4Count === 4, `Form 4 filter expected 4 .gm-card, got ${f4Count}`);

    await clickFirstMatching(page, ['[data-game-action="filter-form"][data-form="5"]', '[data-form="5"]'], '^\\s*(T5|F5|Tingkatan 5|Form 5)', 'Form 5 filter');
    await waitFrames(page, 120);
    const f5Count = await page.evaluate(() => document.querySelectorAll('.gm-card').length);
    assert(f5Count === 3, `Form 5 filter expected 3 .gm-card, got ${f5Count}`);

    await clickFirstMatching(page, ['[data-game-action="filter-form"][data-form="all"]', '[data-form="all"]'], '^\\s*(Semua|All)', 'All filter');
    await waitFrames(page, 180);
    const allCount = await page.evaluate(() => document.querySelectorAll('.gm-card').length);
    assert(allCount === 7, `All filter expected 7 .gm-card, got ${allCount}`);

    await assertNoOverflow(page, 'Hub', '1280x800');
    assertZeroErrors(page, 'Hub desktop');
    report.shots.hubDesktop = await saveShot(page, '01_hub_desktop.png');
    record('Hub Desktop Checks + Screenshot', `7 cards, filters 4/3/7, Daily CTA, Trails, 0 overflow`);

    // 2. Hub Mobile (390x844)
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await waitFrames(page, 250);
    await assertNoOverflow(page, 'Hub', '390x844');
    assertZeroErrors(page, 'Hub mobile');
    report.shots.hubMobile = await saveShot(page, '02_hub_mobile.png');
    record('Hub Mobile Check + Screenshot', '0 overflow at 390x844');

    // 3. World Journey Map (Desktop 1280x800 & Mobile 390x844)
    await page.setViewportSize({ width: 1280, height: 800 });
    await waitFrames(page, 150);
    await page.click('[data-game-action="open-game"][data-game-id="func-factory"]');
    await page.waitForSelector('[data-game-action="start-level"]', { timeout: 6000 });
    await waitFrames(page, 280);

    const mapInfo = await page.evaluate(() => {
      const lvls = document.querySelectorAll('[data-game-action="start-level"]').length;
      const modes = document.querySelectorAll('[data-game-action="select-mode"]').length;
      const unlockToggle = Boolean(document.querySelector('[data-game-action="toggle-unlock"]'));
      const svgPaths = Array.from(document.querySelectorAll('#main-view svg path')).map((p) => p.getAttribute('d') || '');
      const hasCurvedSvg = svgPaths.some((d) => /[CQST]/i.test(d) && d.length > 20);
      return { lvls, modes, unlockToggle, hasCurvedSvg, svgPathCount: svgPaths.length };
    });
    assert(mapInfo.lvls === 11, `World Map expected 11 start-level medallions, got ${mapInfo.lvls}`);
    assert(mapInfo.modes === 3, `World Map expected 3 select-mode controls, got ${mapInfo.modes}`);
    assert(mapInfo.unlockToggle, 'World Map missing [data-game-action="toggle-unlock"]');
    assert(mapInfo.hasCurvedSvg, `World Map missing curved <svg> path (found ${mapInfo.svgPathCount} paths)`);

    await assertNoOverflow(page, 'World Map', '1280x800');
    assertZeroErrors(page, 'World Map desktop');
    report.shots.mapDesktop = await saveShot(page, '03_map_desktop.png');
    record('World Map Desktop + Screenshot', `11 medallions, 3 modes, unlock toggle, curved SVG path (${mapInfo.svgPathCount} paths)`);

    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await waitFrames(page, 220);
    await assertNoOverflow(page, 'World Map', '390x844');
    assertZeroErrors(page, 'World Map mobile');
    report.shots.mapMobile = await saveShot(page, '04_map_mobile.png');
    record('World Map Mobile + Screenshot', '0 overflow at 390x844');

    // 4. Live Interactive Canvas Stage — func-factory L1 (Desktop 1280x800)
    await page.setViewportSize({ width: 1280, height: 800 });
    await waitFrames(page, 150);
    await page.click('[data-game-action="select-mode"][data-mode="easy"]');
    await page.click('[data-game-action="start-level"][data-level="1"]');
    await page.waitForSelector('#game-stage-canvas', { timeout: 6000 });
    await waitFrames(page, 300);

    await assertNoOverflow(page, 'Stage (func-factory L1)', '1280x800');
    const stageSnapA = await snapCanvas(page, 'stage_anim_a');
    assert(stageSnapA.clientWidth >= 300 && stageSnapA.clientHeight >= 220, `Canvas too small: ${stageSnapA.clientWidth}x${stageSnapA.clientHeight}`);
    assert(stageSnapA.dataUrlLen > 1000, `Canvas looks empty (dataURL length=${stageSnapA.dataUrlLen})`);

    // Capture fresh live stage screenshot showing floating targets + Coach
    await page.evaluate(() => window.scrollTo(0, 0));
    await waitFrames(page, 120);
    report.shots.stageDesktop = await saveShot(page, '05_stage_desktop.png');

    // GD-008 Animation Living-Frame Pixel Diff Gate
    await waitFrames(page, 400);
    await snapCanvas(page, 'stage_anim_b');
    const animDiff = await diffCanvasSnaps(page, 'stage_anim_a', 'stage_anim_b');
    assert(animDiff.diffPixels > 0, `GD-008 FAIL: #game-stage-canvas pixels did not animate between frames (${JSON.stringify(animDiff)})`);
    record('GD-008 Animation Pixel Diff', `${animDiff.diffPixels} px changed (${stageSnapA.width}x${stageSnapA.height}, client ${stageSnapA.clientWidth}x${stageSnapA.clientHeight})`);

    // Mobile stage overflow check (390x844) then back to desktop
    await page.setViewportSize({ width: 390, height: 844 });
    await waitFrames(page, 180);
    await assertNoOverflow(page, 'Stage (func-factory L1)', '390x844');
    await page.setViewportSize({ width: 1280, height: 800 });
    await waitFrames(page, 180);

    // Tactical Gadgets + Mute checks BEFORE answering Round 1
    const muteHit = await findButton(page, ['[data-game-action="toggle-mute"]'], 'Audio|Mute|Senyap');
    assert(muteHit.found, 'Stage missing Mute toggle ([data-game-action="toggle-mute"])');
    await page.click('[data-game-action="toggle-mute"]');
    await waitFrames(page, 80);
    await page.click('[data-game-action="toggle-mute"]');

    const g5050 = await findButton(page, ['[data-game-action="gadget-5050"]', '[data-gadget="5050"]'], '50\\s*/\\s*50');
    const gFreeze = await findButton(page, ['[data-game-action="gadget-freeze"]', '[data-gadget="freeze"]'], 'Freeze|Beku');
    const gShield = await findButton(page, ['[data-game-action="gadget-shield"]', '[data-gadget="shield"]'], 'Shield|Perisai');
    assert(g5050.found, 'Stage missing 50/50 tactical gadget');
    assert(gFreeze.found, 'Stage missing Freeze tactical gadget');
    assert(gShield.found, 'Stage missing Shield tactical gadget');

    await clickFirstMatching(page, ['[data-game-action="gadget-shield"]', '[data-gadget="shield"]'], 'Shield|Perisai', 'Shield gadget');
    await waitFrames(page, 80);
    await clickFirstMatching(page, ['[data-game-action="gadget-freeze"]', '[data-gadget="freeze"]'], 'Freeze|Beku', 'Freeze gadget');
    await waitFrames(page, 80);
    await clickFirstMatching(page, ['[data-game-action="gadget-5050"]', '[data-gadget="5050"]'], '50\\s*/\\s*50', '50/50 gadget');
    await waitFrames(page, 120);

    const disabledAfter5050 = await page.evaluate(() => ({
      total: document.querySelectorAll('[data-game-action="choice"]').length,
      disabled: document.querySelectorAll('[data-game-action="choice"]:disabled, [data-game-action="choice"].eliminated, [data-game-action="choice"].gm-eliminated').length
    }));
    if (disabledAfter5050.total >= 4) {
      assert(disabledAfter5050.disabled >= 2, `Expected 50/50 to eliminate >= 2 options, got ${JSON.stringify(disabledAfter5050)}`);
    }
    record('Tactical Gadgets & Mute', `50/50 (${disabledAfter5050.disabled}/${disabledAfter5050.total} disabled), Freeze, Shield, Mute toggled cleanly`);

    // Direct Canvas target click (or fallback choice pod) + pixel diff after pointer interaction
    await snapCanvas(page, 'stage_click_before');
    const targetCoords = await page.evaluate(() => {
      const canvas = document.querySelector('#game-stage-canvas');
      if (!canvas) return null;
      const rect = canvas.getBoundingClientRect();
      const App = window.AddMathApp;
      const game = App?.games?.registry?.find((g) => g.id === 'func-factory');
      const activeChoices = Array.from(document.querySelectorAll('[data-game-action="choice"]'))
        .map((el, i) => ({ idx: Number(el.getAttribute('data-choice-idx') ?? i), disabled: el.disabled }));
      const firstEnabled = activeChoices.find((c) => !c.disabled);
      if (game && typeof game.layoutTargets === 'function') {
        const list = game.layoutTargets(rect.width, rect.height, { level: 1, mode: 'easy', round: { inputType: 'choice' } }) || [];
        const picked = list.find((item) => item.idx === (firstEnabled ? firstEnabled.idx : 0)) || list[0];
        if (picked) {
          return {
            x: rect.left + picked.x,
            y: rect.top + picked.y,
            fromLayout: true,
            choiceIdx: picked.idx
          };
        }
      }
      return {
        x: rect.left + rect.width * 0.5,
        y: rect.top + rect.height * 0.5,
        fromLayout: false,
        choiceIdx: firstEnabled ? firstEnabled.idx : 0
      };
    });

    await page.raw.mouse.move(targetCoords.x, targetCoords.y);
    await waitFrames(page, 60);
    await page.raw.mouse.click(targetCoords.x, targetCoords.y);
    await waitFrames(page, 140);
    await snapCanvas(page, 'stage_click_after');
    const clickDiff = await diffCanvasSnaps(page, 'stage_click_before', 'stage_click_after');

    let answeredViaCanvas = false;
    try {
      await page.waitForSelector('.gm-insight-body', { timeout: 2200 });
      answeredViaCanvas = true;
    } catch {
      await page.click(`[data-game-action="choice"][data-choice-idx="${targetCoords.choiceIdx}"]`);
      await page.waitForSelector('.gm-insight-body', { timeout: 5000 });
    }
    assert(clickDiff.diffPixels > 0, `GD-008 FAIL: Canvas did not respond visually after pointer click (${JSON.stringify(clickDiff)})`);
    record(
      'Stage Answer + Insight Drawer',
      `${answeredViaCanvas ? 'direct Canvas target hit' : 'choice pod fallback'}, click pixel diff=${clickDiff.diffPixels}, .gm-insight-body visible`
    );

    assertZeroErrors(page, 'Stage func-factory L1');
    await page.click('[data-game-action="exit-stage"]');
    await page.waitForSelector('[data-game-action="start-level"]', { timeout: 5000 });

    // 5. Slider Direct Canvas Drag Check (parabola-archer L3, fallback trig-wave-studio L7)
    await page.click('[data-game-action="back-hub"]');
    await page.waitForSelector('.gm-card', { timeout: 5000 });

    const sliderTests = [
      { gameId: 'parabola-archer', level: 3 },
      { gameId: 'trig-wave-studio', level: 7 }
    ];
    let sliderVerified = false;
    for (const candidate of sliderTests) {
      await page.click(`[data-game-action="open-game"][data-game-id="${candidate.gameId}"]`);
      await page.waitForSelector('[data-game-action="toggle-unlock"]', { timeout: 5000 });
      const isUnlocked = await page.evaluate(() => Boolean(document.querySelector('[data-game-action="toggle-unlock"]')?.checked));
      if (!isUnlocked) {
        await page.click('[data-game-action="toggle-unlock"]');
        await waitFrames(page, 120);
      }
      await page.click(`[data-game-action="select-mode"][data-mode="easy"]`);
      await page.click(`[data-game-action="start-level"][data-level="${candidate.level}"]`);
      await page.waitForSelector('#game-stage-canvas', { timeout: 5000 });
      await waitFrames(page, 250);

      const hasSlider = await page.evaluate(() => Boolean(document.querySelector('#game-slider-inp')));
      if (!hasSlider) {
        await page.click('[data-game-action="exit-stage"]');
        await page.click('[data-game-action="back-hub"]');
        await page.waitForSelector('.gm-card', { timeout: 5000 });
        continue;
      }

      const before = await page.evaluate(() => {
        const inp = document.querySelector('#game-slider-inp');
        const c = document.querySelector('#game-stage-canvas');
        const r = c.getBoundingClientRect();
        return {
          val: Number(inp.value),
          min: Number(inp.min),
          max: Number(inp.max),
          left: r.left,
          top: r.top,
          width: r.width,
          height: r.height
        };
      });
      await snapCanvas(page, 'slider_before');

      const startX = before.left + before.width * 0.25;
      const endX = before.left + before.width * 0.78;
      const midY = before.top + before.height * 0.52;
      await page.raw.mouse.move(startX, midY);
      await page.raw.mouse.down();
      await page.raw.mouse.move((startX + endX) / 2, midY - 12, { steps: 6 });
      await page.raw.mouse.move(endX, midY - 24, { steps: 6 });
      await page.raw.mouse.up();
      await waitFrames(page, 180);

      const afterVal = await page.evaluate(() => Number(document.querySelector('#game-slider-inp')?.value));
      await snapCanvas(page, 'slider_after');
      const sDiff = await diffCanvasSnaps(page, 'slider_before', 'slider_after');

      assert(afterVal !== before.val, `[${candidate.gameId} L${candidate.level}] Direct canvas drag did not change #game-slider-inp (${before.val} -> ${afterVal})`);
      assert(sDiff.diffPixels > 0, `[${candidate.gameId} L${candidate.level}] Direct canvas drag did not change canvas pixels`);

      await page.click('[data-game-action="submit-slider"]');
      await page.waitForSelector('.gm-insight-body', { timeout: 5000 });
      assertZeroErrors(page, `Slider ${candidate.gameId} L${candidate.level}`);
      record('Direct Canvas Slider Drag', `${candidate.gameId} L${candidate.level}: slider ${before.val} -> ${afterVal}, pixel diff=${sDiff.diffPixels}`);
      sliderVerified = true;
      break;
    }
    assert(sliderVerified, 'Neither parabola-archer L3 nor trig-wave-studio L7 exposed #game-slider-inp');

    // 6. Boss Citadel Encounter (L11) — ensure Free-Play unlock is ON
    await page.click('[data-game-action="exit-stage"]');
    await page.waitForSelector('[data-game-action="start-level"]', { timeout: 5000 });
    const unlockedNow = await page.evaluate(() => Boolean(document.querySelector('[data-game-action="toggle-unlock"]')?.checked));
    if (!unlockedNow) {
      await page.click('[data-game-action="toggle-unlock"]');
      await waitFrames(page, 120);
    }
    await page.click('[data-game-action="select-mode"][data-mode="medium"]');
    await page.click('[data-game-action="start-level"][data-level="11"]');
    await page.waitForSelector('#game-stage-canvas', { timeout: 6000 });
    await waitFrames(page, 350);

    await assertNoOverflow(page, 'Boss L11', '1280x800');
    await snapCanvas(page, 'boss_a');
    await waitFrames(page, 380);
    await snapCanvas(page, 'boss_b');
    const bossDiff = await diffCanvasSnaps(page, 'boss_a', 'boss_b');
    assert(bossDiff.diffPixels > 0, 'GD-008 FAIL: Boss L11 canvas did not animate');
    await page.evaluate(() => {
      const shell = document.querySelector('.gm-arena-shell');
      if (shell) shell.scrollIntoView({ block: 'start', behavior: 'instant' });
      else window.scrollTo(0, 0);
    });
    await waitFrames(page, 180);
    report.shots.bossDesktop = await saveShot(page, '06_boss_desktop.png');

    // Also confirm Boss L11 has no overflow on mobile
    await page.setViewportSize({ width: 390, height: 844 });
    await waitFrames(page, 180);
    await assertNoOverflow(page, 'Boss L11', '390x844');
    await page.setViewportSize({ width: 1280, height: 800 });
    await waitFrames(page, 120);
    assertZeroErrors(page, 'Boss L11');
    record('Boss Citadel L11 + Screenshot', `Boss animated (${bossDiff.diffPixels} px diff), 0 overflow desktop/mobile`);

    // 7. BM <-> EN switch check across Stage, Map, and Hub
    await page.click('#btn-lang-en');
    await waitFrames(page, 200);
    await assertNoBmLeaksInEn(page, 'EN Stage (Boss)');

    await page.click('[data-game-action="exit-stage"]');
    await page.waitForSelector('[data-game-action="start-level"]', { timeout: 5000 });
    await waitFrames(page, 150);
    await assertNoBmLeaksInEn(page, 'EN World Map');

    await page.click('[data-game-action="back-hub"]');
    await page.waitForSelector('.gm-card', { timeout: 5000 });
    await waitFrames(page, 180);
    await assertNoBmLeaksInEn(page, 'EN Hub');
    record('BM ↔ EN Language Switch', 'Zero Malay leaks (Keluar/Seterusnya/Petunjuk/Mod Bebas/Cabaran Harian) across Stage, Map & Hub');

    // 8. Daily Mastery Gauntlet check
    await clickFirstMatching(
      page,
      ['[data-game-action="start-daily"]', '[data-game-action*="daily"]', '#btn-daily-gauntlet', '.gm-daily-btn', '.gm-daily-orb'],
      'Daily.*Gauntlet|Cabaran Harian|Daily Mastery|Daily',
      'Daily Mastery Gauntlet'
    );
    await page.waitForSelector('#game-stage-canvas', { timeout: 6000 });
    await waitFrames(page, 250);
    await assertNoBmLeaksInEn(page, 'EN Daily Gauntlet');
    await assertNoOverflow(page, 'Daily Gauntlet', '1280x800');
    await answerCurrentRound(page, 'Daily Gauntlet Round 1');
    assertZeroErrors(page, 'Daily Gauntlet Round 1');
    record('Daily Mastery Gauntlet', 'Round 1 rendered & answered cleanly with .gm-insight-body');

    // Final global zero-error assertion
    assertZeroErrors(page, 'Final Session');

    const elapsed = ((Date.now() - startedAt) / 1000).toFixed(2);
    console.log(`\nALL PLAYTEST CHECKS PASSED (${report.checks.length} checks) in ${elapsed}s`);
    console.log(`Screenshots saved to: ${SHOT_DIR}`);
    for (const [k, p] of Object.entries(report.shots)) {
      console.log(`  - ${k}: ${p}`);
    }
    return report;
  } finally {
    if (ctx) await ctx.close().catch(() => {});
    if (browser) await browser.close().catch(() => {});
    if (server) await server.close().catch(() => {});
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  runGamesPlaytest()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(`\n[PLAYTEST FAIL] ${err && err.stack ? err.stack : err}`);
      process.exit(1);
    });
}
