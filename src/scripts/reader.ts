const READER_FONT_KEY = 'lab-reader-font';
const DESKTOP_SIDENOTE_QUERY = '(min-width: 1220px)';

type ReaderFontMode = 'sans' | 'serif';

let lightboxRoot: HTMLDivElement | null = null;
let lightboxLastFocus: HTMLElement | null = null;
let globalListenersBound = false;

/* ==========================================================================
 * 1. SERIF / SANS READER TYPOGRAPHY TOGGLE
 * ========================================================================== */
function getStoredReaderFont(): ReaderFontMode {
  try {
    const saved = localStorage.getItem(READER_FONT_KEY);
    return saved === 'serif' ? 'serif' : 'sans';
  } catch {
    return 'sans';
  }
}

function applyReaderFont(mode: ReaderFontMode): void {
  if (mode === 'serif') {
    document.documentElement.dataset.readerFont = 'serif';
  } else {
    delete document.documentElement.dataset.readerFont;
  }

  document.querySelectorAll<HTMLButtonElement>('[data-reader-font-toggle]').forEach((btn) => {
    const isSerif = mode === 'serif';
    btn.setAttribute('aria-pressed', String(isSerif));
    btn.classList.toggle('is-active', isSerif);
    const label = btn.querySelector<HTMLElement>('[data-reader-font-label]');
    if (label) {
      label.textContent = isSerif ? 'Serif' : 'Sans';
    }
  });
}

function initReaderFontToggle(): void {
  const current = getStoredReaderFont();
  applyReaderFont(current);

  document.querySelectorAll<HTMLButtonElement>('[data-reader-font-toggle]').forEach((btn) => {
    if (btn.dataset.readerBound === 'true') return;
    btn.dataset.readerBound = 'true';

    btn.addEventListener('click', () => {
      const next: ReaderFontMode =
        document.documentElement.dataset.readerFont === 'serif' ? 'sans' : 'serif';
      try {
        localStorage.setItem(READER_FONT_KEY, next);
      } catch {
        // Ignore storage errors in restricted browsing modes
      }
      applyReaderFont(next);
    });
  });
}

/* ==========================================================================
 * 2. COPY BIBTEX BUTTON
 * ========================================================================== */
async function copyPlainText(text: string): Promise<boolean> {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }

  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();

  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  } finally {
    document.body.removeChild(textarea);
  }
  return ok;
}

function initBibtexCopy(): void {
  document.querySelectorAll<HTMLButtonElement>('[data-copy-bibtex]').forEach((btn) => {
    if (btn.dataset.bibtexBound === 'true') return;
    btn.dataset.bibtexBound = 'true';

    let resetTimer: number | undefined;

    btn.addEventListener('click', async () => {
      const card = btn.closest('.bibtex-card');
      const source = card?.querySelector<HTMLElement>('[data-bibtex-source]')?.textContent?.trim();
      if (!source) return;

      const ok = await copyPlainText(source);
      if (!ok) return;

      const label = btn.querySelector<HTMLElement>('[data-copy-bibtex-label]');
      btn.classList.add('is-copied');
      if (label) label.textContent = 'Copied!';

      if (resetTimer !== undefined) {
        window.clearTimeout(resetTimer);
      }
      resetTimer = window.setTimeout(() => {
        btn.classList.remove('is-copied');
        if (label) label.textContent = 'Copy BibTeX';
      }, 1800);
    });
  });
}

/* ==========================================================================
 * 3. IMAGE LIGHTBOX OVERLAY
 * ========================================================================== */
function ensureLightbox(): HTMLDivElement {
  if (lightboxRoot && document.body.contains(lightboxRoot)) {
    return lightboxRoot;
  }

  const overlay = document.createElement('div');
  overlay.className = 'lab-lightbox';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'Image viewer');
  overlay.hidden = true;

  overlay.innerHTML = `
    <div class="lab-lightbox__dialog" data-lightbox-dialog>
      <div class="lab-lightbox__bar">
        <span class="lab-lightbox__alt" data-lightbox-alt-view></span>
        <button
          type="button"
          class="btn-tactile btn-tactile--sm lab-lightbox__close"
          data-lightbox-close
          aria-label="Close image viewer"
        >
          Close (Esc)
        </button>
      </div>
      <div class="lab-lightbox__media">
        <img class="lab-lightbox__img" data-lightbox-img alt="" />
      </div>
      <p class="lab-lightbox__caption" data-lightbox-caption-view hidden></p>
    </div>
  `;

  overlay.addEventListener('click', (event) => {
    if (event.target === overlay) {
      closeLightbox();
    }
  });

  const closeBtn = overlay.querySelector<HTMLButtonElement>('[data-lightbox-close]');
  closeBtn?.addEventListener('click', closeLightbox);

  document.body.appendChild(overlay);
  lightboxRoot = overlay;
  return overlay;
}

function openLightbox(src: string, alt: string, caption: string, trigger: HTMLElement): void {
  const overlay = ensureLightbox();
  const img = overlay.querySelector<HTMLImageElement>('[data-lightbox-img]');
  const altView = overlay.querySelector<HTMLElement>('[data-lightbox-alt-view]');
  const captionView = overlay.querySelector<HTMLElement>('[data-lightbox-caption-view]');
  const closeBtn = overlay.querySelector<HTMLButtonElement>('[data-lightbox-close]');

  if (!img) return;

  lightboxLastFocus = trigger;
  img.src = src;
  img.alt = alt;

  if (altView) {
    altView.textContent = alt || 'Figure preview';
  }
  if (captionView) {
    if (caption.trim()) {
      captionView.textContent = caption;
      captionView.hidden = false;
    } else {
      captionView.textContent = '';
      captionView.hidden = true;
    }
  }

  overlay.hidden = false;
  document.documentElement.style.overflow = 'hidden';
  closeBtn?.focus();
}

function closeLightbox(): void {
  if (!lightboxRoot || lightboxRoot.hidden) return;
  lightboxRoot.hidden = true;
  document.documentElement.style.overflow = '';
  lightboxLastFocus?.focus();
  lightboxLastFocus = null;
}

function initLightbox(): void {
  document.querySelectorAll<HTMLElement>('[data-lightbox-src]').forEach((trigger) => {
    if (trigger.dataset.lightboxBound === 'true') return;
    trigger.dataset.lightboxBound = 'true';

    trigger.addEventListener('click', () => {
      const src = trigger.dataset.lightboxSrc;
      if (!src) return;
      const alt = trigger.dataset.lightboxAlt ?? '';
      const caption = trigger.dataset.lightboxCaption ?? '';
      openLightbox(src, alt, caption, trigger);
    });
  });

  document
    .querySelectorAll<HTMLImageElement>(
      '.prose img:not(.lab-figure__img):not(.compare-slider__img):not(.lab-lightbox__img)',
    )
    .forEach((img) => {
      if (
        img.dataset.lightboxBound === 'true' ||
        img.hasAttribute('data-no-lightbox') ||
        img.closest('a, [data-lightbox-src], [data-compare-slider]')
      ) {
        return;
      }

      img.dataset.lightboxBound = 'true';
      img.setAttribute('role', 'button');
      img.setAttribute('tabindex', '0');
      const alt = img.alt ?? '';
      img.setAttribute('aria-label', alt ? `Inspect image: ${alt}` : 'Inspect image');

      const open = () => {
        const src = img.currentSrc || img.getAttribute('src') || '';
        if (!src) return;
        const figcaption = img.closest('figure')?.querySelector('figcaption')?.textContent?.trim();
        const caption = figcaption || img.title || '';
        openLightbox(src, alt, caption, img);
      };

      img.addEventListener('click', open);
      img.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          open();
        }
      });
    });
}

/* ==========================================================================
 * 4. COMPARE SLIDER INTERACTION
 * ========================================================================== */
function initCompareSliders(): void {
  document.querySelectorAll<HTMLElement>('[data-compare-slider]').forEach((slider) => {
    if (slider.dataset.compareBound === 'true') return;
    slider.dataset.compareBound = 'true';

    const input = slider.querySelector<HTMLInputElement>('[data-compare-input]');
    if (!input) return;

    const beforeLabel = slider.dataset.beforeLabel ?? 'Before';
    const afterLabel = slider.dataset.afterLabel ?? 'After';

    const sync = (value: number) => {
      const clamped = Math.min(100, Math.max(0, Math.round(value)));
      slider.style.setProperty('--compare-pos', `${clamped}%`);
      input.value = String(clamped);
      input.setAttribute(
        'aria-valuetext',
        `${clamped}% ${beforeLabel}, ${100 - clamped}% ${afterLabel}`,
      );
    };

    input.addEventListener('input', () => {
      sync(Number(input.value));
    });

    input.addEventListener('change', () => {
      sync(Number(input.value));
    });

    const setDragging = (active: boolean) => {
      slider.classList.toggle('is-dragging', active);
    };

    input.addEventListener('pointerdown', () => setDragging(true));
    input.addEventListener('pointerup', () => setDragging(false));
    input.addEventListener('pointercancel', () => setDragging(false));
    input.addEventListener('blur', () => setDragging(false));

    sync(Number(input.value) || 50);
  });
}

/* ==========================================================================
 * 5. SIDENOTE TOGGLE (MOBILE INLINE + DESKTOP HIGHLIGHT)
 * ========================================================================== */
function initSidenotes(): void {
  document.querySelectorAll<HTMLButtonElement>('[data-sidenote-trigger]').forEach((trigger) => {
    if (trigger.dataset.sidenoteBound === 'true') return;
    trigger.dataset.sidenoteBound = 'true';

    let pulseTimer: number | undefined;

    trigger.addEventListener('click', () => {
      const wrapper = trigger.closest('[data-sidenote-wrapper]');
      const body = wrapper?.querySelector<HTMLElement>('[data-sidenote-body]');
      if (!body) return;

      const isDesktopMargin = window.matchMedia(DESKTOP_SIDENOTE_QUERY).matches;
      if (isDesktopMargin) {
        body.classList.add('is-highlighted');
        if (pulseTimer !== undefined) window.clearTimeout(pulseTimer);
        pulseTimer = window.setTimeout(() => {
          body.classList.remove('is-highlighted');
        }, 1600);
        return;
      }

      const open = body.classList.toggle('is-open');
      trigger.setAttribute('aria-expanded', String(open));
    });
  });
}

/* ==========================================================================
 * 6. TACTILE SHARE DOCK (STAGGERED EXPAND + COPY POST LINK)
 * ========================================================================== */
function initShareDocks(): void {
  document.querySelectorAll<HTMLElement>('[data-share-dock]').forEach((dock) => {
    if (dock.dataset.shareBound === 'true') return;
    dock.dataset.shareBound = 'true';

    const trigger = dock.querySelector<HTMLButtonElement>('[data-share-trigger]');
    const copyBtn = dock.querySelector<HTMLButtonElement>('[data-copy-link]');

    trigger?.addEventListener('click', (event) => {
      event.stopPropagation();
      const open = dock.classList.toggle('is-open');
      trigger.setAttribute('aria-expanded', String(open));
      trigger.classList.toggle('is-active', open);
    });

    if (copyBtn) {
      let resetTimer: number | undefined;
      copyBtn.addEventListener('click', async () => {
        const url = window.location.href || copyBtn.dataset.copyLink || '';
        if (!url) return;
        const ok = await copyPlainText(url);
        if (!ok) return;

        copyBtn.classList.add('is-copied');
        copyBtn.setAttribute('title', 'Link copied!');

        if (resetTimer !== undefined) {
          window.clearTimeout(resetTimer);
        }
        resetTimer = window.setTimeout(() => {
          copyBtn.classList.remove('is-copied');
          copyBtn.setAttribute('title', 'Copy link');
        }, 1800);
      });
    }
  });
}

/* ==========================================================================
 * GLOBAL INIT
 * ========================================================================== */
export function initReader(): void {
  if (!globalListenersBound) {
    globalListenersBound = true;
    window.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        closeLightbox();
        document.querySelectorAll<HTMLElement>('[data-share-dock].is-open').forEach((dock) => {
          dock.classList.remove('is-open');
          const t = dock.querySelector<HTMLButtonElement>('[data-share-trigger]');
          t?.setAttribute('aria-expanded', 'false');
          t?.classList.remove('is-active');
        });
      }
    });

    document.addEventListener('click', (event) => {
      document.querySelectorAll<HTMLElement>('[data-share-dock].is-open').forEach((dock) => {
        if (!dock.contains(event.target as Node)) {
          dock.classList.remove('is-open');
          const t = dock.querySelector<HTMLButtonElement>('[data-share-trigger]');
          t?.setAttribute('aria-expanded', 'false');
          t?.classList.remove('is-active');
        }
      });
    });
  }

  initReaderFontToggle();
  initBibtexCopy();
  initLightbox();
  initCompareSliders();
  initSidenotes();
  initShareDocks();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initReader);
} else {
  initReader();
}

document.addEventListener('astro:page-load', initReader);
