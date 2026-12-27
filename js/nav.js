// =========================================================================
// Michael James Guitars — Unified Header & Sub-Navigation
// =========================================================================
// Single source of truth for .mjg-header and .play-tools-bar across every
// page of the site. Loaded synchronously right after #mjgNavMount so there
// is zero layout shift and all controls exist before DOMContentLoaded.
// =========================================================================

(function () {
    const mount = document.getElementById('mjgNavMount');
    if (!mount) return;

    const activeHref = (mount.dataset.active || '').trim();
    const subLabel = mount.dataset.subLabel || 'Play, Build &amp; Shop Cigar Box Guitars';
    const isPlayPage = mount.dataset.playPage === 'true';
    const shareId = mount.dataset.shareId || '';
    const shareTitle = mount.dataset.shareTitle || 'Share this page';

    function navLink(href, label) {
        const current = activeHref === href ? ' aria-current="page"' : '';
        return `<a href="${href}"${current}>${label}</a>`;
    }

    const tunerBtn = isPlayPage
        ? `<button type="button" class="play-tool-btn" data-open-tuner><i class="bi bi-soundwave" aria-hidden="true"></i>Tuner</button>`
        : `<a href="tuner.html" class="play-tool-btn"><i class="bi bi-soundwave" aria-hidden="true"></i>Tuner</a>`;

    const beatBtn = isPlayPage
        ? `<button type="button" class="play-tool-btn" data-open-metronome><i class="bi bi-stopwatch" aria-hidden="true"></i>Beat</button>`
        : `<a href="songs.html?open=metronome" class="play-tool-btn"><i class="bi bi-stopwatch" aria-hidden="true"></i>Beat</a>`;

    const looperBtn = `<a href="looper.html" class="play-tool-btn${activeHref === 'looper.html' ? ' is-active' : ''}"><i class="bi bi-arrow-repeat" aria-hidden="true"></i>Looper</a>`;

    const shareBtn = shareId
        ? `<button type="button" class="play-tool-btn" id="${shareId}" title="${shareTitle}" aria-label="${shareTitle}"><i class="bi bi-share" aria-hidden="true"></i>Share</button>`
        : `<button type="button" class="play-tool-btn" data-mjg-share title="Share this page" aria-label="Share this page"><i class="bi bi-share" aria-hidden="true"></i>Share</button>`;

    const aboutBtn = isPlayPage
        ? `<button type="button" class="play-tool-btn" data-bs-toggle="modal" data-bs-target="#exampleModal" title="About Lessons" aria-label="About Lessons"><i class="bi bi-question-circle" aria-hidden="true"></i>About</button>`
        : '';

    mount.outerHTML = `
<header class="mjg-header no-print"><div class="wrap">
  <a class="mjg-brand" href="index.html"><span class="brand-mark"><i class="bi bi-music-note-beamed" aria-hidden="true"></i></span>MICHAEL JAMES <span>GUITARS</span></a>
  <nav id="site-nav" class="mjg-nav"><div class="nav-inner">
    ${navLink('songs.html', 'Songs')}
    ${navLink('courses.html', 'Courses')}
    ${navLink('chords.html', 'Chords')}
    ${navLink('jam.html', 'Jam Session')}
    <span class="mjg-nav-divider" aria-hidden="true"></span>
    ${navLink('fretboard-builder.html', 'Fretboards')}
    ${navLink('body-builder.html', 'Bodies')}
    ${navLink('bridge-builder.html', 'Bridges')}
    <span class="mjg-nav-divider" aria-hidden="true"></span>
    ${navLink('shop.html', 'Shop')}
    ${navLink('about.html', 'About')}
  </div></nav>
  <div class="header-controls">
    <button type="button" class="nav-icon-btn" data-theme-toggle aria-label="Toggle dark mode"><i class="bi bi-moon-stars-fill" aria-hidden="true"></i></button>
    <button type="button" class="cart-btn" aria-label="Open cart" aria-controls="cart-drawer"><i class="bi bi-cart3" aria-hidden="true"></i><span class="cart-count" data-n="0"></span></button>
    <button type="button" class="nav-toggle" aria-expanded="false" aria-controls="site-nav" aria-label="Menu"><i class="bi bi-list" aria-hidden="true"></i></button>
  </div>
</div></header>
<div class="play-tools-bar no-print"><div class="wrap">
  <span class="play-tools-label">${subLabel}</span>
  <div class="play-tools-actions">
    ${tunerBtn}
    ${beatBtn}
    ${looperBtn}
    ${shareBtn}
    ${aboutBtn}
  </div>
</div></div>`;

    // Keep CSS variable --mjg-header-h in sync with the sticky header's collapsed height
    // so sticky elements below the header (e.g. .video-sticky-shell) never get clipped.
    const headerEl = document.querySelector('.mjg-header');
    const navEl = document.getElementById('site-nav');
    function syncHeaderHeight() {
        if (!headerEl) return;
        if (navEl && navEl.classList.contains('is-open')) return;
        const h = Math.ceil(headerEl.getBoundingClientRect().height);
        if (h > 0) {
            document.documentElement.style.setProperty('--mjg-header-h', h + 'px');
        }
    }
    syncHeaderHeight();
    window.addEventListener('resize', syncHeaderHeight, { passive: true });
    if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(syncHeaderHeight);
    }

    // Generic share button handler for pages without a page-specific share script
    const genericShare = document.querySelector('[data-mjg-share]');
    if (genericShare) {
        genericShare.addEventListener('click', async () => {
            const url = window.location.href;
            try {
                if (navigator.share) {
                    await navigator.share({ title: document.title, url });
                } else if (navigator.clipboard) {
                    await navigator.clipboard.writeText(url);
                    genericShare.innerHTML = '<i class="bi bi-check2" aria-hidden="true"></i>Copied';
                    setTimeout(() => {
                        genericShare.innerHTML = '<i class="bi bi-share" aria-hidden="true"></i>Share';
                    }, 1500);
                }
            } catch {}
        });
    }
})();
