/**
 * Global Elastic Motion Controller
 * - Unified elastic sliding hover blob + active capsule engine ([data-elastic-rail])
 *   with cross-page persistence across Astro View Transitions
 * - Cursor-tracking specular spotlight on tactile hero/feature cards (.surface-spotlight)
 * - Progressive spring scroll-reveal with sibling stagger ([data-reveal], [data-stagger])
 * - Route navigation loading beam
 * - Monospace metric roll-up ([data-count-up])
 */

interface RailRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

declare global {
  interface Window {
    __labRailState?: Record<string, RailRect>;
  }
}

let revealObserver: IntersectionObserver | null = null;
let routerListenersBound = false;

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  );
}

/* ==========================================================================
 * 1. ELASTIC SLIDING RAIL ENGINE (Nav Bar · Track Filter Bar · Segmented Controls)
 * ========================================================================== */
function measureItem(item: HTMLElement): RailRect {
  return {
    x: item.offsetLeft,
    y: item.offsetTop,
    w: item.offsetWidth,
    h: item.offsetHeight,
  };
}

function applyRect(
  el: HTMLElement,
  prefix: 'a' | 'r',
  rect: RailRect,
): void {
  el.style.setProperty(`--${prefix}x`, `${rect.x}px`);
  el.style.setProperty(`--${prefix}y`, `${rect.y}px`);
  el.style.setProperty(`--${prefix}w`, `${rect.w}px`);
  el.style.setProperty(`--${prefix}h`, `${rect.h}px`);
}

function initElasticRails(): void {
  const rails = Array.from(document.querySelectorAll<HTMLElement>('[data-elastic-rail]'));
  if (rails.length === 0) return;

  window.__labRailState = window.__labRailState ?? {};
  const reduced = prefersReducedMotion();

  rails.forEach((rail) => {
    if (rail.dataset.railBound === 'true') return;
    rail.dataset.railBound = 'true';

    const railKey = rail.dataset.elasticRail || '';
    const items = Array.from(rail.querySelectorAll<HTMLElement>('.elastic-rail__item'));
    if (items.length === 0) return;

    let hoverPill = rail.querySelector<HTMLElement>('.elastic-rail__hover');
    if (!hoverPill) {
      hoverPill = document.createElement('span');
      hoverPill.className = 'elastic-rail__hover';
      hoverPill.setAttribute('aria-hidden', 'true');
      rail.prepend(hoverPill);
    }

    let activePill = rail.querySelector<HTMLElement>('.elastic-rail__active');
    if (!activePill) {
      activePill = document.createElement('span');
      activePill.className = 'elastic-rail__active';
      activePill.setAttribute('aria-hidden', 'true');
      rail.prepend(activePill);
    }

    rail.classList.add('is-enhanced');

    const findActiveItem = (): HTMLElement | null =>
      items.find(
        (item) =>
          item.classList.contains('is-active') ||
          item.getAttribute('aria-pressed') === 'true' ||
          item.getAttribute('aria-current') === 'page',
      ) ?? null;

    const placeActive = (target: HTMLElement | null, instant: boolean): void => {
      if (!activePill) return;
      if (!target) {
        activePill.classList.remove('is-shown');
        return;
      }

      const rect = measureItem(target);
      if (rect.w === 0 && rect.h === 0) return;

      if (instant || reduced) {
        activePill.classList.add('is-instant');
        applyRect(activePill, 'a', rect);
        activePill.classList.add('is-shown');
        void activePill.offsetWidth;
        activePill.classList.remove('is-instant');
      } else {
        applyRect(activePill, 'a', rect);
        activePill.classList.add('is-shown');
      }

      if (railKey) {
        window.__labRailState![railKey] = rect;
      }
    };

    const moveHover = (target: HTMLElement): void => {
      if (!hoverPill) return;
      const rect = measureItem(target);
      if (rect.w === 0 && rect.h === 0) return;

      const wasHidden = !hoverPill.classList.contains('is-shown');
      if (wasHidden && !reduced) {
        hoverPill.style.transition = 'none';
        applyRect(hoverPill, 'r', rect);
        void hoverPill.offsetWidth;
        hoverPill.style.transition = '';
      } else {
        applyRect(hoverPill, 'r', rect);
      }
      hoverPill.classList.add('is-shown');
    };

    const hideHover = (): void => {
      hoverPill?.classList.remove('is-shown');
    };

    // Initial placement — if returning from another page with a saved rect, glide from old -> new!
    const currentActive = findActiveItem();
    const savedRect = railKey ? window.__labRailState![railKey] : undefined;

    if (currentActive && savedRect && !reduced) {
      const targetRect = measureItem(currentActive);
      const moved =
        Math.abs(targetRect.x - savedRect.x) > 1 ||
        Math.abs(targetRect.y - savedRect.y) > 1 ||
        Math.abs(targetRect.w - savedRect.w) > 1;

      if (moved && targetRect.w > 0) {
        activePill.classList.add('is-instant');
        applyRect(activePill, 'a', savedRect);
        activePill.classList.add('is-shown');
        void activePill.offsetWidth;
        activePill.classList.remove('is-instant');
        window.requestAnimationFrame(() => {
          placeActive(currentActive, false);
        });
      } else {
        placeActive(currentActive, true);
      }
    } else {
      placeActive(currentActive, true);
    }

    items.forEach((item) => {
      item.addEventListener('pointerenter', () => moveHover(item));
      item.addEventListener('focus', () => moveHover(item));
      item.addEventListener('click', () => {
        // Save current position before link navigation so destination page can glide from here,
        // and immediately snap/glide visually on click!
        if (item.tagName.toLowerCase() === 'a') {
          const prev = findActiveItem();
          if (railKey && prev) {
            window.__labRailState![railKey] = measureItem(prev);
          }
          placeActive(item, false);
        } else {
          // Client-side filter toggle updates active class synchronously or on next microtask
          queueMicrotask(() => {
            placeActive(findActiveItem() ?? item, false);
          });
        }
      });
    });

    rail.addEventListener('pointerleave', hideHover);
    rail.addEventListener('focusout', (event) => {
      if (!rail.contains(event.relatedTarget as Node | null)) {
        hideHover();
      }
    });

    // External sync event (e.g. URL query param pre-filtering on load)
    rail.addEventListener('lab:rail-sync', () => {
      placeActive(findActiveItem(), false);
    });

    // Re-measure cleanly on resize or font load
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => {
        placeActive(findActiveItem(), true);
      });
      ro.observe(rail);
    }
  });
}

/* ==========================================================================
 * 2. CURSOR-TRACKING SPECULAR SPOTLIGHT ON HERO / FEATURED CARDS
 * ========================================================================== */
function initCardSpotlights(): void {
  if (prefersReducedMotion()) return;
  const cards = Array.from(document.querySelectorAll<HTMLElement>('.surface-spotlight'));
  cards.forEach((card) => {
    if (card.dataset.spotlightBound === 'true') return;
    card.dataset.spotlightBound = 'true';

    card.addEventListener(
      'pointermove',
      (event) => {
        const rect = card.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        const x = ((event.clientX - rect.left) / rect.width) * 100;
        const y = ((event.clientY - rect.top) / rect.height) * 100;
        card.style.setProperty('--mx', `${x.toFixed(1)}%`);
        card.style.setProperty('--my', `${y.toFixed(1)}%`);
      },
      { passive: true },
    );
  });
}

/* ==========================================================================
 * 3. PROGRESSIVE SPRING SCROLL-REVEAL & STAGGER
 * ========================================================================== */
function revealElement(el: HTMLElement): void {
  el.classList.add('is-revealed');
  revealObserver?.unobserve(el);
}

function initReveals(): void {
  if (revealObserver) {
    revealObserver.disconnect();
    revealObserver = null;
  }

  const targets = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'));
  if (targets.length === 0) return;

  if (prefersReducedMotion() || typeof IntersectionObserver === 'undefined') {
    targets.forEach((el) => el.classList.add('is-revealed'));
    return;
  }

  document.querySelectorAll<HTMLElement>('[data-stagger]').forEach((group) => {
    const step = Number(group.dataset.stagger) || 50;
    const children = Array.from(group.querySelectorAll<HTMLElement>('[data-reveal]'));
    children.forEach((child, idx) => {
      if (!child.style.getPropertyValue('--reveal-delay')) {
        child.style.setProperty('--reveal-delay', `${Math.min(idx * step, 300)}ms`);
      }
    });
  });

  revealObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          revealElement(entry.target as HTMLElement);
        }
      }
    },
    {
      rootMargin: '0px 0px -5% 0px',
      threshold: 0.05,
    },
  );

  const viewportH = window.innerHeight || document.documentElement.clientHeight;
  let aboveFoldIdx = 0;

  targets.forEach((el) => {
    if (el.classList.contains('is-revealed')) return;
    const rect = el.getBoundingClientRect();
    if (rect.top < viewportH * 0.94) {
      if (!el.style.getPropertyValue('--reveal-delay')) {
        el.style.setProperty('--reveal-delay', `${Math.min(aboveFoldIdx * 50, 240)}ms`);
      }
      aboveFoldIdx += 1;
      window.requestAnimationFrame(() => revealElement(el));
    } else {
      revealObserver!.observe(el);
    }
  });
}

/* ==========================================================================
 * 4. MONOSPACE METRIC ROLL-UP
 * ========================================================================== */
function initMetricCountUp(): void {
  const nodes = Array.from(document.querySelectorAll<HTMLElement>('[data-count-up]'));
  if (nodes.length === 0 || prefersReducedMotion()) return;

  nodes.forEach((el) => {
    if (el.dataset.countDone === 'true') return;
    el.dataset.countDone = 'true';

    const target = Number(el.dataset.countUp);
    if (!Number.isFinite(target) || target <= 0) return;

    const pad = Number(el.dataset.countPad) || 0;
    const duration = 460;
    const startTime = performance.now();

    const formatVal = (n: number) => (pad > 0 ? String(n).padStart(pad, '0') : String(n));

    const step = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      const eased = 1 - (1 - t) ** 3;
      const current = Math.round(eased * target);
      el.textContent = formatVal(current);
      if (t < 1) {
        window.requestAnimationFrame(step);
      } else {
        el.textContent = formatVal(target);
      }
    };

    el.textContent = formatVal(0);
    window.requestAnimationFrame(step);
  });
}

/* ==========================================================================
 * 5. ROUTE NAVIGATION LOADING BEAM
 * ========================================================================== */
function initRouteLoader(): void {
  if (routerListenersBound) return;
  routerListenersBound = true;

  let loader = document.querySelector<HTMLElement>('[data-route-loader]');

  const getLoader = (): HTMLElement | null => {
    if (!loader || !document.body.contains(loader)) {
      loader = document.querySelector<HTMLElement>('[data-route-loader]');
    }
    return loader;
  };

  document.addEventListener('astro:before-preparation', () => {
    const bar = getLoader();
    if (!bar) return;
    bar.classList.remove('is-completing');
    void bar.offsetWidth;
    bar.classList.add('is-loading');
  });

  document.addEventListener('astro:after-swap', () => {
    const bar = getLoader();
    if (!bar) return;
    bar.classList.remove('is-loading');
    bar.classList.add('is-completing');
  });
}

export function initMotion(): void {
  document.documentElement.classList.add('has-motion');
  initRouteLoader();
  initElasticRails();
  initCardSpotlights();
  initReveals();
  initMetricCountUp();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initMotion);
} else {
  initMotion();
}

document.addEventListener('astro:page-load', initMotion);
