/**
 * AddMath Mudah — Core-Isolated HD Video Library UI (Academic Studio v4.2)
 * Zero-bloat click-to-play YouTube facade with mandatory captions (cc_load_policy=1),
 * collapsible Chapter HD Video Playlist, and compact Subtopic Video Strips.
 */
window.AddMathApp = window.AddMathApp || {};

(function (App) {
  'use strict';

  const PLAY_SVG =
    '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">' +
    '<path d="M8 5.14v13.72a1 1 0 0 0 1.5.86l11-6.86a1 1 0 0 0 0-1.72l-11-6.86A1 1 0 0 0 8 5.14z"/>' +
    '</svg>';

  const EXTERNAL_SVG =
    '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>' +
    '<polyline points="15 3 21 3 21 9"/>' +
    '<line x1="10" y1="14" x2="21" y2="3"/>' +
    '</svg>';

  const CLOSE_SVG =
    '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<line x1="18" y1="6" x2="6" y2="18"/>' +
    '<line x1="6" y1="6" x2="18" y2="18"/>' +
    '</svg>';

  const VIDEO_ICON_SVG =
    '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<rect x="2" y="4" width="20" height="16" rx="3"/>' +
    '<polygon points="10 9 16 12 10 15 10 9" fill="currentColor" stroke="none"/>' +
    '</svg>';

  let playlistExpanded = false;
  let bound = false;

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function L(bm, en) {
    return App.lang === 'en' ? en : bm;
  }

  function getEntry(chapId) {
    const lib = App.videoLibrary;
    return lib && lib[chapId] ? lib[chapId] : null;
  }

  function formatCaptionSummary(captions) {
    if (!Array.isArray(captions) || !captions.length) return '';
    const hasManualEn = captions.some((c) => /^en.*manual/i.test(c));
    const hasAutoEn = captions.some((c) => /^en/i.test(c));
    const hasMs = captions.some((c) => /^ms/i.test(c));
    const parts = [];
    if (hasManualEn) parts.push('EN');
    else if (hasAutoEn) parts.push('EN auto');
    if (hasMs) parts.push('MS');
    return parts.length ? parts.join(' + ') : captions[0];
  }

  function formatMetaLine(v) {
    const parts = [esc(v.channel), esc(v.duration), esc(v.hd) + ' HD'];
    const cc = formatCaptionSummary(v.captions);
    if (cc) parts.push('CC: ' + esc(cc));
    return parts.join(' · ');
  }

  function safeYtId(id) {
    const s = String(id || '').trim();
    return /^[a-zA-Z0-9_-]{11}$/.test(s) ? s : '';
  }

  function renderVideoCardHtml(v, slotKey, opts) {
    const id = safeYtId(v.id);
    if (!id) return '';
    const title = esc(v.title);
    const meta = formatMetaLine(v);
    const watchUrl = 'https://www.youtube.com/watch?v=' + id;
    const thumbUrl = 'https://i.ytimg.com/vi/' + id + '/mqdefault.jpg';
    const why = v.whyHelps ? esc(App.lang === 'en' ? v.whyHelps.en : v.whyHelps.bm) : '';
    const isFeatured = Boolean(opts && opts.featured);
    const roleLabel = opts && opts.roleLabel ? '<div class="video-role-label">' + esc(opts.roleLabel) + '</div>' : '';

    return (
      '<article class="video-item' + (isFeatured ? ' video-item-featured' : '') + '" data-video-card="' + esc(slotKey) + '">' +
        '<div class="video-media-col">' +
          '<div class="video-facade" data-video-mount="' + esc(slotKey) + '">' +
            '<button type="button" class="video-thumb-btn" data-play-yt="' + id + '" data-yt-title="' + title + '" data-yt-slot="' + esc(slotKey) + '" aria-label="' + esc(L('Tonton video: ', 'Play video: ') + v.title) + '">' +
              '<img class="video-thumb-img" src="' + thumbUrl + '" alt="' + title + '" loading="lazy" decoding="async" referrerpolicy="no-referrer">' +
              '<span class="video-play-overlay">' + PLAY_SVG + '</span>' +
              '<span class="video-dur-tag">' + esc(v.duration) + '</span>' +
            '</button>' +
          '</div>' +
        '</div>' +
        '<div class="video-info-col">' +
          roleLabel +
          '<h4 class="video-title">' + title + '</h4>' +
          '<div class="video-meta">' + meta + '</div>' +
          (why ? '<p class="video-why">' + why + '</p>' : '') +
          '<div class="video-actions">' +
            '<button type="button" class="video-btn video-btn-primary" data-play-yt="' + id + '" data-yt-title="' + title + '" data-yt-slot="' + esc(slotKey) + '">' +
              PLAY_SVG.replace('width="22" height="22"', 'width="14" height="14"') +
              '<span>' + esc(L('Tonton Di Sini', 'Watch Inline')) + '</span>' +
            '</button>' +
            '<a class="video-btn video-btn-outline" href="' + watchUrl + '" target="_blank" rel="noopener noreferrer">' +
              '<span>' + esc(L('Buka di YouTube', 'Open on YouTube')) + '</span>' +
              EXTERNAL_SVG +
            '</a>' +
          '</div>' +
        '</div>' +
      '</article>'
    );
  }

  function renderChapterPlaylistHtml(ch) {
    if (!ch || !ch.id) return '';
    const entry = getEntry(ch.id);
    if (!entry || !entry.overview) return '';

    const subArrays = Array.isArray(entry.subtopics) ? entry.subtopics : [];
    const totalCount = 1 + subArrays.reduce((acc, arr) => acc + (Array.isArray(arr) ? arr.length : 0), 0);
    const concepts = Array.isArray(ch.concepts) ? ch.concepts : [];
    const U = App.utils;

    const overviewHtml = renderVideoCardHtml(entry.overview, 'ov-' + ch.id, {
      featured: true,
      roleLabel: L('Gambaran Keseluruhan Bab', 'Chapter Overview')
    });

    const listRowsHtml = subArrays
      .map((arr, idx) => {
        if (!Array.isArray(arr) || !arr.length) return '';
        const conTitle = concepts[idx] && U ? U.t(concepts[idx].title, App.lang) : L('Subtopik ', 'Subtopic ') + (idx + 1);
        const cards = arr
          .map((v, vi) =>
            '<div class="video-playlist-row">' +
              '<div class="video-playlist-row-main">' +
                '<a class="video-playlist-link" href="https://www.youtube.com/watch?v=' + safeYtId(v.id) + '" target="_blank" rel="noopener noreferrer">' +
                  esc(v.title) +
                '</a>' +
                '<div class="video-meta">' + formatMetaLine(v) + '</div>' +
              '</div>' +
              '<button type="button" class="video-btn video-btn-outline video-btn-compact" data-jump-subvideo="sub-vid-' + esc(ch.id + '-' + idx) + '">' +
                esc(L('Lompat', 'Jump')) +
              '</button>' +
            '</div>'
          )
          .join('');
        return (
          '<div class="video-playlist-group">' +
            '<div class="video-playlist-subhead">' + esc(conTitle) + '</div>' +
            cards +
          '</div>'
        );
      })
      .join('');

    return (
      '<section class="card video-panel no-print" id="chapter-video-panel" aria-label="' + esc(L('Video Pilihan HD Bab Ini', 'Curated HD Videos for This Chapter')) + '">' +
        '<div class="video-panel-hdr">' +
          '<div class="video-panel-heading">' +
            '<span class="video-panel-icon">' + VIDEO_ICON_SVG + '</span>' +
            '<div>' +
              '<h3 class="video-panel-title">' + esc(L('Video Pilihan HD Bab Ini', 'Curated HD Videos for This Chapter')) + '</h3>' +
              '<p class="video-panel-sub">' + esc(L(
                totalCount + ' video HD (720p/1080p) dengan kapsyen Bahasa Inggeris untuk pemahaman visual dan langkah kiraan.',
                totalCount + ' verified HD videos (720p/1080p) with English captions for visual intuition and worked steps.'
              )) + '</p>' +
            '</div>' +
          '</div>' +
          '<button type="button" class="video-btn video-btn-outline" id="btn-toggle-video-playlist" aria-expanded="' + (playlistExpanded ? 'true' : 'false') + '" aria-controls="chapter-video-list">' +
            esc(playlistExpanded ? L('Tutup Senarai', 'Hide List') : L('Senarai Subtopik (' + (totalCount - 1) + ')', 'Subtopic List (' + (totalCount - 1) + ')')) +
          '</button>' +
        '</div>' +
        overviewHtml +
        '<div id="chapter-video-list" class="video-playlist-list"' + (playlistExpanded ? '' : ' hidden') + '>' +
          listRowsHtml +
        '</div>' +
      '</section>'
    );
  }

  function renderSubtopicVideosHtml(chapId, conceptIdx) {
    const entry = getEntry(chapId);
    if (!entry || !Array.isArray(entry.subtopics)) return '';
    const videos = entry.subtopics[conceptIdx];
    if (!Array.isArray(videos) || !videos.length) return '';

    const cards = videos
      .map((v, vi) => renderVideoCardHtml(v, 'sub-' + chapId + '-' + conceptIdx + '-' + vi, { featured: false }))
      .join('');

    return (
      '<section class="video-subtopic-strip no-print" id="sub-vid-' + esc(chapId + '-' + conceptIdx) + '" aria-label="' + esc(L('Video Penerangan Subtopik Ini', 'Subtopic Video Explanations')) + '">' +
        '<div class="video-subtopic-hdr">' +
          '<span class="video-panel-icon">' + VIDEO_ICON_SVG + '</span>' +
          '<h4 class="video-subtopic-title">' + esc(L('Video Penerangan Subtopik Ini', 'Subtopic Video Explanations')) + '</h4>' +
          '<span class="video-subtopic-count">' + esc(videos.length + ' ' + L('video HD', 'HD video' + (videos.length > 1 ? 's' : ''))) + '</span>' +
        '</div>' +
        '<div class="video-subtopic-grid">' + cards + '</div>' +
      '</section>'
    );
  }

  function closeInlinePlayer(slotKey) {
    const card = document.querySelector('[data-video-card="' + slotKey + '"]');
    if (!card) return;
    const mount = card.querySelector('[data-video-mount]');
    if (!mount) return;
    const origId = safeYtId(mount.getAttribute('data-orig-id'));
    const origTitle = mount.getAttribute('data-orig-title') || '';
    const origDur = mount.getAttribute('data-orig-dur') || '';
    if (!origId) return;

    const notice = card.querySelector('.video-embed-toolbar');
    if (notice) notice.remove();
    const tip = card.querySelector('.video-file-tip');
    if (tip) tip.remove();
    card.classList.remove('is-playing');

    const thumbUrl = 'https://i.ytimg.com/vi/' + origId + '/mqdefault.jpg';
    mount.innerHTML =
      '<button type="button" class="video-thumb-btn" data-play-yt="' + origId + '" data-yt-title="' + esc(origTitle) + '" data-yt-slot="' + esc(slotKey) + '" aria-label="' + esc(L('Tonton video: ', 'Play video: ') + origTitle) + '">' +
        '<img class="video-thumb-img" src="' + thumbUrl + '" alt="' + esc(origTitle) + '" loading="lazy" decoding="async" referrerpolicy="no-referrer">' +
        '<span class="video-play-overlay">' + PLAY_SVG + '</span>' +
        '<span class="video-dur-tag">' + esc(origDur) + '</span>' +
      '</button>';
  }

  function openInlinePlayer(triggerEl) {
    if (!triggerEl) return;
    const id = safeYtId(triggerEl.getAttribute('data-play-yt'));
    const slotKey = triggerEl.getAttribute('data-yt-slot');
    const title = triggerEl.getAttribute('data-yt-title') || 'YouTube Video';
    if (!id || !slotKey) return;

    // Close any other currently mounted player so only 1 YouTube iframe runs at a time (RAM hygiene)
    document.querySelectorAll('.video-item.is-playing').forEach((other) => {
      const otherKey = other.getAttribute('data-video-card');
      if (otherKey && otherKey !== slotKey) closeInlinePlayer(otherKey);
    });

    const card = document.querySelector('[data-video-card="' + slotKey + '"]');
    if (!card) return;
    const mount = card.querySelector('[data-video-mount]');
    if (!mount) return;

    const durTag = mount.querySelector('.video-dur-tag');
    mount.setAttribute('data-orig-id', id);
    mount.setAttribute('data-orig-title', title);
    mount.setAttribute('data-orig-dur', durTag ? durTag.textContent : '');

    card.classList.add('is-playing');

    const src =
      'https://www.youtube-nocookie.com/embed/' +
      id +
      '?autoplay=1&rel=0&cc_load_policy=1&modestbranding=1';

    mount.innerHTML =
      '<iframe class="video-iframe" src="' + src + '" title="' + esc(title) + '" ' +
      'allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" ' +
      'referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>';

    const oldBar = card.querySelector('.video-embed-toolbar');
    if (oldBar) oldBar.remove();
    const toolbar = document.createElement('div');
    toolbar.className = 'video-embed-toolbar';
    toolbar.innerHTML =
      '<span class="video-meta">' + esc(L('Kapsyen auto diaktifkan (CC).', 'Captions enabled by default (CC).')) + '</span>' +
      '<button type="button" class="video-btn video-btn-outline video-btn-compact" data-close-yt="' + esc(slotKey) + '">' +
        CLOSE_SVG +
        '<span>' + esc(L('Tutup Pemain', 'Close Player')) + '</span>' +
      '</button>';
    mount.parentNode.appendChild(toolbar);

    const oldTip = card.querySelector('.video-file-tip');
    if (oldTip) oldTip.remove();
    if (window.location && window.location.protocol === 'file:') {
      const tip = document.createElement('div');
      tip.className = 'video-file-tip';
      tip.innerHTML =
        esc(L(
          'Mod fail tempatan (file://) mungkin menyekat pemain benam YouTube. Jika skrin gelap, tekan "Buka di YouTube" untuk tontonan lancar.',
          'Local file mode (file://) may block embedded YouTube players. If the player shows an error, click "Open on YouTube" to watch directly.'
        ));
      mount.parentNode.appendChild(tip);
    }
  }

  function handleDelegatedClick(e) {
    const toggleBtn = e.target.closest && e.target.closest('#btn-toggle-video-playlist');
    if (toggleBtn) {
      playlistExpanded = !playlistExpanded;
      const list = document.getElementById('chapter-video-list');
      if (list) list.hidden = !playlistExpanded;
      toggleBtn.setAttribute('aria-expanded', playlistExpanded ? 'true' : 'false');
      const count = list ? list.querySelectorAll('.video-playlist-row').length : 0;
      toggleBtn.textContent = playlistExpanded
        ? L('Tutup Senarai', 'Hide List')
        : L('Senarai Subtopik (' + count + ')', 'Subtopic List (' + count + ')');
      return true;
    }

    const jumpBtn = e.target.closest && e.target.closest('[data-jump-subvideo]');
    if (jumpBtn) {
      const targetId = jumpBtn.getAttribute('data-jump-subvideo');
      const el = targetId ? document.getElementById(targetId) : null;
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.classList.remove('video-highlight');
        void el.offsetWidth;
        el.classList.add('video-highlight');
      }
      return true;
    }

    const playBtn = e.target.closest && e.target.closest('[data-play-yt]');
    if (playBtn) {
      openInlinePlayer(playBtn);
      return true;
    }

    const closeBtn = e.target.closest && e.target.closest('[data-close-yt]');
    if (closeBtn) {
      closeInlinePlayer(closeBtn.getAttribute('data-close-yt'));
      return true;
    }

    return false;
  }

  function bindDelegatedEvents() {
    if (bound) return;
    bound = true;
    document.addEventListener('click', (e) => {
      handleDelegatedClick(e);
    });
    // Graceful thumbnail fallback if offline or image fails to load
    document.addEventListener(
      'error',
      (e) => {
        const img = e.target;
        if (img && img.tagName === 'IMG' && img.classList.contains('video-thumb-img')) {
          img.style.display = 'none';
          const btn = img.closest('.video-thumb-btn');
          if (btn) btn.classList.add('thumb-fallback');
        }
      },
      true
    );
  }

  App.videoUi = {
    renderChapterPlaylistHtml,
    renderSubtopicVideosHtml,
    openInlinePlayer,
    closeInlinePlayer,
    bindDelegatedEvents
  };

  bindDelegatedEvents();
})(window.AddMathApp);
