import { fileURLToPath } from 'node:url';
import {
  loadAppInVm,
  createReporter,
  detectBmLeakInEn,
  hasJsLeak
} from './lib/loader.mjs';

export async function runVideoLibraryTests({ strict = false } = {}) {
  const rep = createReporter('Tier 6: Curated HD YouTube Video Library Integrity', { strict });
  const { App, loadErrors } = loadAppInVm();

  rep.define('VID-01', 'App.videoLibrary & App.videoUi registration');
  rep.assert('VID-01', loadErrors.length === 0, 'VM script load errors detected', JSON.stringify(loadErrors[0]));
  rep.assert('VID-01', Boolean(App?.videoLibrary && typeof App.videoLibrary === 'object'), 'App.videoLibrary missing');
  rep.assert('VID-01', Boolean(App?.videoUi && typeof App.videoUi.renderChapterPlaylistHtml === 'function'), 'App.videoUi missing');

  const chapters = App?.chapters || [];
  const lib = App?.videoLibrary || {};

  rep.define('VID-02', '100% Chapter Overview & Subtopic Coverage (18 chapters, 57 subtopics)');
  const seenIds = new Map();
  let totalSubtopics = 0;
  let totalSlots = 0;

  for (const ch of chapters) {
    const entry = lib[ch.id];
    rep.assert('VID-02', Boolean(entry), `Missing videoLibrary entry for ${ch.id}`);
    if (!entry) continue;
    rep.assert('VID-02', Boolean(entry.overview && entry.overview.id), `Missing overview video for ${ch.id}`);
    rep.assert(
      'VID-02',
      Array.isArray(entry.subtopics) && entry.subtopics.length === ch.concepts.length,
      `Subtopic video count mismatch on ${ch.id}: got ${entry.subtopics?.length}, expected ${ch.concepts.length}`
    );
    totalSubtopics += Array.isArray(entry.subtopics) ? entry.subtopics.length : 0;

    const all = [];
    if (entry.overview) all.push({ loc: `${ch.id}.overview`, v: entry.overview });
    (entry.subtopics || []).forEach((arr, idx) => {
      rep.assert('VID-02', Array.isArray(arr) && arr.length >= 1, `Empty video array at ${ch.id}.subtopics[${idx}]`);
      (arr || []).forEach((v, vi) => all.push({ loc: `${ch.id}.subtopics[${idx}][${vi}]`, v }));
    });

    for (const { loc, v } of all) {
      totalSlots++;
      const id = String(v?.id || '');
      rep.assert('VID-02', /^[a-zA-Z0-9_-]{11}$/.test(id), `Invalid 11-char YouTube ID at ${loc}: ${id}`);
      rep.assert('VID-02', !seenIds.has(id), `Duplicate YouTube ID ${id} at ${loc} (already in ${seenIds.get(id)})`);
      seenIds.set(id, loc);
    }
  }
  rep.assert('VID-02', totalSubtopics === 57, `Expected 57 subtopics covered, got ${totalSubtopics}`);
  rep.assert('VID-02', totalSlots >= 75, `Expected >=75 curated video slots, got ${totalSlots}`);

  rep.define('VID-03', 'HD resolution, mandatory EN captions, duration bounds & plain-text hygiene');
  for (const ch of chapters) {
    const entry = lib[ch.id];
    if (!entry) continue;
    const all = [
      { loc: `${ch.id}.overview`, v: entry.overview },
      ...(entry.subtopics || []).flatMap((arr, idx) =>
        (arr || []).map((v, vi) => ({ loc: `${ch.id}.subtopics[${idx}][${vi}]`, v }))
      )
    ];
    for (const { loc, v } of all) {
      rep.assert('VID-03', Boolean(v.title && v.channel && v.duration && v.hd), `Missing required metadata at ${loc}`);
      rep.assert('VID-03', /^(720p|1080p|1440p|2160p)$/.test(v.hd), `Non-HD label "${v.hd}" at ${loc}`);
      rep.assert('VID-03', v.durationSec >= 90 && v.durationSec <= 2700, `Out-of-range duration (${v.durationSec}s) at ${loc}`);
      rep.assert('VID-03', v.lang === 'en' || v.lang === 'bm', `Invalid lang "${v.lang}" at ${loc}`);
      if (v.lang === 'en') {
        rep.assert(
          'VID-03',
          Array.isArray(v.captions) && v.captions.some((c) => /^en/i.test(c)),
          `English video missing EN captions at ${loc}`
        );
      }
      const bmWhy = v.whyHelps?.bm || '';
      const enWhy = v.whyHelps?.en || '';
      rep.assert('VID-03', bmWhy.length >= 15 && enWhy.length >= 15, `Missing/short whyHelps at ${loc}`);
      rep.assert('VID-03', !/\$|\*\*|<[a-zA-Z/]/.test(bmWhy + enWhy), `Raw $, **, or HTML leak in whyHelps at ${loc}`);
      rep.assert('VID-03', !hasJsLeak(bmWhy, true) && !hasJsLeak(enWhy, true), `JS leak in whyHelps at ${loc}`);
      const leak = detectBmLeakInEn(enWhy);
      rep.assert('VID-03', !leak, `BM leak "${leak}" in whyHelps.en at ${loc}`);
    }
  }

  rep.define('VID-04', 'UI renderer produces safe click-to-play facade (zero eager iframes)');
  for (const ch of chapters) {
    const html = App.videoUi.renderChapterPlaylistHtml(ch);
    rep.assert('VID-04', html.includes('chapter-video-panel') && !html.includes('<iframe'), `Playlist facade failed or eager iframe on ${ch.id}`);
    rep.assert('VID-04', html.includes('data-play-yt='), `Missing play button on ${ch.id}`);
    ch.concepts.forEach((_, idx) => {
      const subHtml = App.videoUi.renderSubtopicVideosHtml(ch.id, idx);
      rep.assert('VID-04', subHtml.includes('video-subtopic-strip') && !subHtml.includes('<iframe'), `Subtopic strip failed or eager iframe on ${ch.id}:${idx}`);
    });
  }

  return rep.summarize();
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const res = await runVideoLibraryTests({ strict: process.argv.includes('--strict') });
  process.exit(res.ok ? 0 : 1);
}
