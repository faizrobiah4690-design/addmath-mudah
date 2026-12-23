#!/usr/bin/env node
/**
 * AddMath Mudah — Deterministic YouTube Search, Quality & Captions Probe
 * Subcommands:
 *   node scripts/yt-probe.mjs search "<query>" [--max 10]
 *   node scripts/yt-probe.mjs inspect <videoId1> [videoId2 ...]
 *   node scripts/yt-probe.mjs verify-file <path/to/slice.json|js/video-library.js>
 *
 * Checks:
 *   - playabilityStatus.status === 'OK'
 *   - playabilityStatus.playableInEmbed === true
 *   - streamingData max video height >= 720 (HD)
 *   - captionTracks (mandatory English captions for lang==='en')
 *   - duration bounds (90s <= lengthSeconds <= 2700s)
 *   - bilingual whyHelps & plain-text hygiene (no $, **, raw HTML, BM leaks in EN)
 *
 * Zero external dependencies (Node 22 native fetch).
 */

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const REPORT_DIR = 'D:\\AntigravityStorage\\scratch\\addmath-videos';
const REPORT_PATH = path.join(REPORT_DIR, 'verify-report.json');

const HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Accept-Language': 'en-US,en;q=0.9,ms;q=0.8'
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function extractJsonObject(html, marker) {
  const idx = html.indexOf(marker);
  if (idx === -1) return null;
  const start = html.indexOf('{', idx + marker.length - 1);
  if (start === -1) return null;
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let i = start; i < html.length; i++) {
    const ch = html[i];
    if (inStr) {
      if (esc) {
        esc = false;
      } else if (ch === '\\') {
        esc = true;
      } else if (ch === '"') {
        inStr = false;
      }
      continue;
    }
    if (ch === '"') {
      inStr = true;
    } else if (ch === '{') {
      depth++;
    } else if (ch === '}') {
      depth--;
      if (depth === 0) {
        try {
          return JSON.parse(html.slice(start, i + 1));
        } catch {
          return null;
        }
      }
    }
  }
  return null;
}

function formatDuration(sec) {
  const s = Math.max(0, Math.round(Number(sec) || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }
  return `${m}:${String(rem).padStart(2, '0')}`;
}

function extractVideoId(raw) {
  const s = String(raw || '').trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(s)) return s;
  const m = s.match(/(?:v=|youtu\.be\/|\/embed\/|\/shorts\/)([a-zA-Z0-9_-]{11})/);
  return m ? m[1] : s;
}

function loadExpectedChapters() {
  const sb = {
    window: {},
    console,
    Math,
    Number,
    String,
    Array,
    Object,
    Boolean,
    JSON,
    RegExp,
    parseInt,
    parseFloat,
    isNaN,
    isFinite
  };
  sb.window = sb;
  sb.globalThis = sb;
  vm.createContext(sb);
  for (const rel of [
    'js/math-utils.js',
    'js/chapters-f4a.js',
    'js/chapters-f4b.js',
    'js/chapters-f5a.js',
    'js/chapters-f5b.js'
  ]) {
    const code = fs.readFileSync(path.join(REPO_ROOT, rel), 'utf8');
    vm.runInContext(code, sb, { filename: rel });
  }
  const map = new Map();
  for (const ch of sb.AddMathApp?.chapters || []) {
    map.set(ch.id, {
      id: ch.id,
      form: ch.form,
      num: ch.num,
      title: ch.title,
      conceptCount: (ch.concepts || []).length,
      concepts: (ch.concepts || []).map((c) => c.title)
    });
  }
  return map;
}

async function cmdSearch(query, maxResults = 10) {
  if (!query) {
    console.error('Usage: node scripts/yt-probe.mjs search "<query>" [--max 10]');
    process.exit(1);
  }
  const url = 'https://www.youtube.com/results?search_query=' + encodeURIComponent(query);
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) {
    throw new Error(`YouTube search HTTP ${res.status} for query: ${query}`);
  }
  const html = await res.text();
  const data =
    extractJsonObject(html, 'var ytInitialData = ') ||
    extractJsonObject(html, 'window["ytInitialData"] = ');
  if (!data) {
    throw new Error(`Failed to parse ytInitialData (len=${html.length})`);
  }
  const items = [];
  const seen = new Set();
  function walk(node) {
    if (!node || typeof node !== 'object' || items.length >= maxResults) return;
    if (node.videoRenderer && node.videoRenderer.videoId) {
      const vr = node.videoRenderer;
      const id = vr.videoId;
      if (!seen.has(id)) {
        seen.add(id);
        const lenText = vr.lengthText?.simpleText || '';
        const title = (vr.title?.runs || []).map((r) => r.text).join('') || '';
        const author = (vr.ownerText?.runs || []).map((r) => r.text).join('') || '';
        const views = vr.viewCountText?.simpleText || vr.shortViewCountText?.simpleText || '';
        const published = vr.publishedTimeText?.simpleText || '';
        const isShort =
          Boolean(vr.navigationEndpoint?.reelWatchEndpoint) ||
          /^[0-5]?[0-9]:[0-5][0-9]$/.test(lenText) &&
            Number(lenText.split(':')[0]) === 0 &&
            Number(lenText.split(':')[1]) < 60;
        const badges = (vr.badges || [])
          .map((b) => b.metadataBadgeRenderer?.label || '')
          .filter(Boolean);
        items.push({
          id,
          url: `https://www.youtube.com/watch?v=${id}`,
          title,
          author,
          duration: lenText,
          views,
          published,
          badges,
          isShort
        });
      }
      return;
    }
    if (Array.isArray(node)) {
      for (const x of node) walk(x);
    } else {
      for (const v of Object.values(node)) walk(v);
    }
  }
  walk(data);
  console.log(JSON.stringify({ query, count: items.length, results: items }, null, 2));
}

async function inspectOne(rawId) {
  const id = extractVideoId(rawId);
  if (!/^[a-zA-Z0-9_-]{11}$/.test(id)) {
    return {
      id: rawId,
      url: '',
      error: 'Invalid 11-character YouTube video ID',
      pass: false
    };
  }
  const url = `https://www.youtube.com/watch?v=${id}&hl=en`;
  let res;
  try {
    res = await fetch(url, { headers: HEADERS });
  } catch (err) {
    return { id, url, error: `Fetch error: ${err.message}`, pass: false };
  }
  if (!res.ok) {
    return { id, url, error: `HTTP ${res.status}`, status: `HTTP_${res.status}`, pass: false };
  }
  const html = await res.text();
  const data =
    extractJsonObject(html, 'var ytInitialPlayerResponse = ') ||
    extractJsonObject(html, 'ytInitialPlayerResponse = ');
  if (!data) {
    const gated = /captcha|consent\.youtube|unusual traffic|sorry/i.test(html);
    return {
      id,
      url,
      error: gated ? 'BLOCKED_BY_SITE_GATE (consent/captcha)' : 'No ytInitialPlayerResponse found',
      pass: false
    };
  }
  const ps = data.playabilityStatus || {};
  const vd = data.videoDetails || {};
  const mf = data.microformat?.playerMicroformatRenderer || {};
  const tracks = data.captions?.playerCaptionsTracklistRenderer?.captionTracks || [];
  const fmts = [
    ...(data.streamingData?.adaptiveFormats || []),
    ...(data.streamingData?.formats || [])
  ];
  const maxHeight = fmts.reduce((acc, f) => Math.max(acc, Number(f.height) || 0), 0);
  const captions = tracks.map((t) => ({
    lang: t.languageCode || '',
    kind: t.kind === 'asr' ? 'auto' : 'manual',
    name: t.name?.simpleText || (t.name?.runs || []).map((r) => r.text).join('') || ''
  }));
  const hasEnCaptions = captions.some((c) => c.lang === 'en' || c.lang.startsWith('en-'));
  const hasManualEnCaptions = captions.some(
    (c) => (c.lang === 'en' || c.lang.startsWith('en-')) && c.kind === 'manual'
  );
  const hasMsCaptions = captions.some((c) => c.lang === 'ms' || c.lang.startsWith('ms-'));
  const lengthSeconds = Number(vd.lengthSeconds) || 0;
  const status = ps.status || 'UNKNOWN';
  const playableInEmbed = Boolean(ps.playableInEmbed);
  const isHd = maxHeight >= 720;
  const inDurationRange = lengthSeconds >= 90 && lengthSeconds <= 2700;
  const pass =
    status === 'OK' &&
    playableInEmbed &&
    isHd &&
    inDurationRange;

  return {
    id,
    url: `https://www.youtube.com/watch?v=${id}`,
    title: vd.title || '',
    author: vd.author || mf.ownerChannelName || '',
    channelId: vd.channelId || '',
    lengthSeconds,
    duration: formatDuration(lengthSeconds),
    viewCount: Number(vd.viewCount) || 0,
    publishDate: mf.publishDate || mf.uploadDate || '',
    status,
    playableInEmbed,
    maxHeight,
    hdLabel: maxHeight >= 2160 ? '2160p' : maxHeight >= 1440 ? '1440p' : maxHeight >= 1080 ? '1080p' : maxHeight >= 720 ? '720p' : maxHeight ? `${maxHeight}p` : 'unknown',
    isHd,
    hasEnCaptions,
    hasManualEnCaptions,
    hasMsCaptions,
    captionsCount: captions.length,
    captions: captions.filter(
      (c) =>
        c.lang.startsWith('en') ||
        c.lang.startsWith('ms') ||
        c.lang.startsWith('id') ||
        c.lang.startsWith('zh')
    ),
    shortDescription: String(vd.shortDescription || '').replace(/\s+/g, ' ').slice(0, 280),
    inDurationRange,
    pass
  };
}

async function cmdInspect(rawIds) {
  if (!rawIds.length) {
    console.error('Usage: node scripts/yt-probe.mjs inspect <id1> [id2 ...]');
    process.exit(1);
  }
  const results = [];
  for (let i = 0; i < rawIds.length; i++) {
    if (i > 0) await sleep(250);
    results.push(await inspectOne(rawIds[i]));
  }
  console.log(JSON.stringify(results, null, 2));
}

function loadLibraryFile(filePath) {
  const abs = path.isAbsolute(filePath) ? filePath : path.resolve(process.cwd(), filePath);
  const raw = fs.readFileSync(abs, 'utf8');
  if (abs.endsWith('.json')) {
    return { abs, data: JSON.parse(raw) };
  }
  const sb = { window: { AddMathApp: {} } };
  sb.globalThis = sb;
  vm.createContext(sb);
  vm.runInContext(raw, sb, { filename: abs });
  return { abs, data: sb.window.AddMathApp?.videoLibrary || {} };
}

const BM_LEAK_RE =
  /\b(dan|atau|ialah|adalah|apabila|pelajar|bahagian|kaedah|penerangan|membantu|faham|langkah|soalan|persamaan|kecerunan|sebutan|janjang|segi tiga|sukatan membulat|pembezaan|pengamiran|pilih atur|taburan|kinematik|jawapan)\b/i;

function checkWhyHelps(obj, loc, issues) {
  if (!obj || typeof obj !== 'object') {
    issues.push(`${loc}: missing whyHelps object`);
    return;
  }
  for (const k of ['bm', 'en']) {
    const val = typeof obj[k] === 'string' ? obj[k].trim() : '';
    if (!val || val.length < 15) {
      issues.push(`${loc}: whyHelps.${k} missing or too short (<15 chars)`);
      continue;
    }
    if (val.includes('$') || val.includes('**') || /<[a-zA-Z/][^>]*>/.test(val)) {
      issues.push(`${loc}: whyHelps.${k} contains raw $, **, or HTML`);
    }
    if (/\b(undefined|NaN|null|TODO|TBD)\b/.test(val)) {
      issues.push(`${loc}: whyHelps.${k} contains placeholder/JS leak`);
    }
    if (k === 'en' && BM_LEAK_RE.test(val)) {
      const m = val.match(BM_LEAK_RE);
      issues.push(`${loc}: BM leak "${m[0]}" in whyHelps.en`);
    }
  }
}

async function cmdVerifyFile(filePath) {
  if (!filePath) {
    console.error('Usage: node scripts/yt-probe.mjs verify-file <path/to/file.json|js/video-library.js>');
    process.exit(1);
  }
  const { abs, data } = loadLibraryFile(filePath);
  const expected = loadExpectedChapters();
  const isFullLibrary = abs.endsWith('video-library.js');
  const chapterIds = Object.keys(data || {});

  const schemaIssues = [];
  const entries = []; // { loc, chapId, slot, video }

  if (isFullLibrary) {
    for (const expId of expected.keys()) {
      if (!data[expId]) {
        schemaIssues.push(`Missing chapter ${expId} in full library`);
      }
    }
  }

  for (const chId of chapterIds) {
    const exp = expected.get(chId);
    if (!exp) {
      schemaIssues.push(`Unknown chapter ID: ${chId}`);
      continue;
    }
    const chData = data[chId];
    if (!chData || typeof chData !== 'object') {
      schemaIssues.push(`${chId}: invalid chapter entry`);
      continue;
    }
    if (!chData.overview || !chData.overview.id) {
      schemaIssues.push(`${chId}.overview: missing overview video`);
    } else {
      entries.push({ loc: `${chId}.overview`, chapId: chId, slot: 'overview', video: chData.overview });
    }
    if (!Array.isArray(chData.subtopics)) {
      schemaIssues.push(`${chId}.subtopics: must be an array`);
      continue;
    }
    if (chData.subtopics.length !== exp.conceptCount) {
      schemaIssues.push(
        `${chId}.subtopics: expected ${exp.conceptCount} subtopic slots, got ${chData.subtopics.length}`
      );
    }
    chData.subtopics.forEach((arr, idx) => {
      if (!Array.isArray(arr) || arr.length === 0) {
        schemaIssues.push(`${chId}.subtopics[${idx}]: must be non-empty array (1-2 videos)`);
        return;
      }
      if (arr.length > 3) {
        schemaIssues.push(`${chId}.subtopics[${idx}]: too many videos (${arr.length}, max 3)`);
      }
      arr.forEach((v, vi) => {
        entries.push({
          loc: `${chId}.subtopics[${idx}][${vi}]`,
          chapId: chId,
          slot: `subtopic-${idx}`,
          video: v
        });
      });
    });
  }

  // Validate per-entry fields & deduplicate IDs for live probing
  const uniqueIds = new Map();
  for (const e of entries) {
    const v = e.video;
    const id = String(v.id || '').trim();
    if (!/^[a-zA-Z0-9_-]{11}$/.test(id)) {
      schemaIssues.push(`${e.loc}: invalid 11-char video id "${id}"`);
      continue;
    }
    if (!['en', 'bm'].includes(v.lang)) {
      schemaIssues.push(`${e.loc}: lang must be "en" or "bm", got "${v.lang}"`);
    }
    if (!v.title || !v.channel || !v.duration || !v.hd) {
      schemaIssues.push(`${e.loc}: missing required title/channel/duration/hd`);
    }
    if (v.lang === 'en' && (!Array.isArray(v.captions) || v.captions.length === 0)) {
      schemaIssues.push(`${e.loc}: English video missing captions list`);
    }
    checkWhyHelps(v.whyHelps, e.loc, schemaIssues);
    if (!uniqueIds.has(id)) {
      uniqueIds.set(id, []);
    }
    uniqueIds.get(id).push(e);
  }

  // Live probe every unique YouTube ID sequentially (250ms polite delay)
  const probed = new Map();
  const ids = [...uniqueIds.keys()];
  let gatedAbort = false;
  for (let i = 0; i < ids.length; i++) {
    if (i > 0) await sleep(250);
    const id = ids[i];
    const info = await inspectOne(id);
    probed.set(id, info);
    if (info.error && /BLOCKED_BY_SITE_GATE|HTTP_429/.test(info.error)) {
      gatedAbort = true;
      break;
    }
  }

  const videoFailures = [];
  let passVideos = 0;
  let enCount = 0;
  let enCaptionsOk = 0;
  let hdCount = 0;
  let manualEnCount = 0;

  for (const e of entries) {
    const v = e.video;
    const info = probed.get(v.id);
    if (!info) {
      videoFailures.push({ loc: e.loc, id: v.id, reasons: ['Not probed (aborted due to rate limit/gate)'] });
      continue;
    }
    const reasons = [];
    if (info.error) reasons.push(info.error);
    if (info.status !== 'OK') reasons.push(`status=${info.status}`);
    if (!info.playableInEmbed) reasons.push('playableInEmbed=false');
    if (!info.isHd) reasons.push(`not HD (maxHeight=${info.maxHeight})`);
    else hdCount++;
    if (!info.inDurationRange) reasons.push(`duration out of bounds (${info.lengthSeconds}s)`);
    if (v.lang === 'en') {
      enCount++;
      if (!info.hasEnCaptions) {
        reasons.push('English video has NO verified English captions');
      } else {
        enCaptionsOk++;
        if (info.hasManualEnCaptions) manualEnCount++;
      }
    }
    if (reasons.length > 0) {
      videoFailures.push({
        loc: e.loc,
        id: v.id,
        title: info.title || v.title,
        author: info.author || v.channel,
        maxHeight: info.maxHeight,
        reasons
      });
    } else {
      passVideos++;
    }
  }

  const ok = schemaIssues.length === 0 && videoFailures.length === 0 && !gatedAbort;
  const report = {
    verifiedAt: new Date().toISOString(),
    file: abs,
    ok,
    gatedAbort,
    chaptersChecked: chapterIds.length,
    totalSlots: entries.length,
    uniqueIds: ids.length,
    passSlots: passVideos,
    hdSlots: hdCount,
    enSlots: enCount,
    enCaptionsVerified: enCaptionsOk,
    enManualCaptions: manualEnCount,
    schemaIssues,
    videoFailures,
    probeDetails: Object.fromEntries(probed)
  };

  fs.mkdirSync(REPORT_DIR, { recursive: true });
  fs.writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2), 'utf8');

  console.log(`=== YouTube Verify Report: ${path.basename(abs)} ===`);
  console.log(
    `Result: ${ok ? 'PASS' : 'FAIL'} | Chapters: ${chapterIds.length} | Slots: ${passVideos}/${entries.length} PASS | Unique IDs: ${ids.length}`
  );
  console.log(
    `HD (>=720p): ${hdCount}/${entries.length} | EN Captions: ${enCaptionsOk}/${enCount} (Manual EN: ${manualEnCount})`
  );
  if (gatedAbort) console.log('WARNING: Aborted early due to site gate / HTTP 429.');
  if (schemaIssues.length) {
    console.log(`\nSchema Issues (${schemaIssues.length}):`);
    for (const s of schemaIssues.slice(0, 30)) console.log(`  - ${s}`);
    if (schemaIssues.length > 30) console.log(`  ... +${schemaIssues.length - 30} more`);
  }
  if (videoFailures.length) {
    console.log(`\nVideo Failures (${videoFailures.length}):`);
    for (const f of videoFailures.slice(0, 30)) {
      console.log(`  - [${f.loc}] ${f.id} (${f.author || '?'}): ${f.reasons.join('; ')}`);
    }
    if (videoFailures.length > 30) console.log(`  ... +${videoFailures.length - 30} more`);
  }
  console.log(`Full report saved: ${REPORT_PATH}`);
  if (!ok) process.exit(1);
}

async function main() {
  const args = process.argv.slice(2);
  const cmd = args[0];
  if (cmd === 'search') {
    let max = 10;
    const rest = [];
    for (let i = 1; i < args.length; i++) {
      if (args[i] === '--max' && i + 1 < args.length) {
        max = Math.min(25, Math.max(1, Number(args[++i]) || 10));
      } else {
        rest.push(args[i]);
      }
    }
    await cmdSearch(rest.join(' '), max);
  } else if (cmd === 'inspect') {
    await cmdInspect(args.slice(1));
  } else if (cmd === 'verify-file') {
    await cmdVerifyFile(args[1]);
  } else {
    console.log('Usage:');
    console.log('  node scripts/yt-probe.mjs search "<query>" [--max 10]');
    console.log('  node scripts/yt-probe.mjs inspect <videoId1> [videoId2 ...]');
    console.log('  node scripts/yt-probe.mjs verify-file <slice.json|js/video-library.js>');
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('yt-probe error:', err.message);
  process.exit(1);
});
