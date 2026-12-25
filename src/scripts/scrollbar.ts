interface GuideItem {
  el: HTMLElement;
  label: string;
  level: 2 | 3;
  btn: HTMLButtonElement;
  mobileBtn: HTMLButtonElement | null;
  targetY: number;
}

const HEADER_OFFSET = 88;
const IDLE_DELAY_MS = 1400;
const TOP_FAB_THRESHOLD = 360;

let teardownScrollbar: (() => void) | null = null;

function extractHeadingLabel(el: HTMLElement): string {
  const explicit = el.dataset.scrollSection?.trim();
  if (explicit) return explicit;
  const clone = el.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('.heading-anchor, .sr-only').forEach((n) => n.remove());
  return (clone.textContent ?? '').replace(/^#\s*|\s*#$/g, '').trim();
}

function collectSectionElements(): Array<{ el: HTMLElement; label: string; level: 2 | 3 }> {
  const isArticle = document.body.dataset.articleScroll === 'true';
  const raw: Array<{ el: HTMLElement; label: string; level: 2 | 3 }> = [];

  if (isArticle) {
    const headings = document.querySelectorAll<HTMLElement>('.prose h2[id], .prose h3[id]');
    headings.forEach((el) => {
      const label = extractHeadingLabel(el);
      if (!label) return;
      const level: 2 | 3 = el.tagName.toLowerCase() === 'h3' ? 3 : 2;
      raw.push({ el, label, level });
    });
  } else {
    const sections = document.querySelectorAll<HTMLElement>('[data-scroll-section]');
    sections.forEach((el) => {
      const label = extractHeadingLabel(el);
      if (!label) return;
      raw.push({ el, label, level: 2 });
    });
  }

  return raw;
}

function createArrowUpSvg(): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('width', '16');
  svg.setAttribute('height', '16');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', 'lab-icon');

  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', 'M12 19V5');
  const poly = document.createElementNS(ns, 'polyline');
  poly.setAttribute('points', '6 11 12 5 18 11');

  svg.appendChild(path);
  svg.appendChild(poly);
  return svg;
}

function initKineticScrollbar(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  if (teardownScrollbar) {
    teardownScrollbar();
    teardownScrollbar = null;
  }

  document.getElementById('labScrollbar')?.remove();
  document.querySelectorAll('.lab-mobile-controls, .lab-toc-sheet').forEach((n) => n.remove());

  document.documentElement.classList.add('has-lab-scrollbar');

  const prefersReducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- Desktop Kinetic Scrollbar DOM ----
  const wrapper = document.createElement('div');
  wrapper.id = 'labScrollbar';
  wrapper.className = 'lab-scrollbar';

  const track = document.createElement('div');
  track.className = 'lab-scrollbar__track';
  track.setAttribute('aria-hidden', 'true');

  const trail = document.createElement('div');
  trail.className = 'lab-scrollbar__trail';

  const comet = document.createElement('div');
  comet.className = 'lab-scrollbar__comet';
  comet.dataset.direction = 'down';

  const thumb = document.createElement('div');
  thumb.className = 'lab-scrollbar__thumb';

  track.appendChild(trail);
  track.appendChild(comet);
  track.appendChild(thumb);
  wrapper.appendChild(track);

  // ---- Floating Mobile Controls (§ Sections FAB + Back to Top) ----
  const controls = document.createElement('div');
  controls.className = 'lab-mobile-controls';

  const sectionsFab = document.createElement('button');
  sectionsFab.type = 'button';
  sectionsFab.className = 'lab-sections-fab';
  sectionsFab.setAttribute('aria-label', 'Open page sections');
  sectionsFab.setAttribute('aria-haspopup', 'dialog');
  sectionsFab.setAttribute('aria-expanded', 'false');

  const fabSymbol = document.createElement('span');
  fabSymbol.className = 'lab-sections-fab__symbol';
  fabSymbol.textContent = '§';
  const fabText = document.createElement('span');
  fabText.textContent = 'Sections';
  sectionsFab.appendChild(fabSymbol);
  sectionsFab.appendChild(fabText);

  const topFab = document.createElement('button');
  topFab.type = 'button';
  topFab.className = 'lab-top-fab btn-disc';
  topFab.setAttribute('aria-label', 'Back to top');
  topFab.title = 'Back to top';
  topFab.appendChild(createArrowUpSvg());

  controls.appendChild(sectionsFab);
  controls.appendChild(topFab);

  // ---- Mobile Bottom-Sheet TOC Modal ----
  const tocSheet = document.createElement('div');
  tocSheet.className = 'lab-toc-sheet';
  tocSheet.hidden = true;

  const tocBackdrop = document.createElement('div');
  tocBackdrop.className = 'lab-toc-sheet__backdrop';

  const tocPanel = document.createElement('div');
  tocPanel.className = 'lab-toc-sheet__panel';
  tocPanel.setAttribute('role', 'dialog');
  tocPanel.setAttribute('aria-modal', 'true');
  tocPanel.setAttribute('aria-label', 'Page sections');

  const tocHandle = document.createElement('div');
  tocHandle.className = 'lab-toc-sheet__handle';
  tocHandle.setAttribute('aria-hidden', 'true');

  const tocHeader = document.createElement('div');
  tocHeader.className = 'lab-toc-sheet__header';

  const tocTitle = document.createElement('span');
  tocTitle.className = 'lab-toc-sheet__title';
  tocTitle.textContent = '§ Page sections';

  const tocCloseBtn = document.createElement('button');
  tocCloseBtn.type = 'button';
  tocCloseBtn.className = 'btn-tactile btn-tactile--sm';
  tocCloseBtn.textContent = 'Close';

  tocHeader.appendChild(tocTitle);
  tocHeader.appendChild(tocCloseBtn);

  const tocList = document.createElement('ul');
  tocList.className = 'lab-toc-sheet__list';

  tocPanel.appendChild(tocHandle);
  tocPanel.appendChild(tocHeader);
  tocPanel.appendChild(tocList);
  tocSheet.appendChild(tocBackdrop);
  tocSheet.appendChild(tocPanel);

  // ---- Build Section Guides (Desktop + Mobile Sheet) ----
  const sections = collectSectionElements();
  const guideItems: GuideItem[] = [];
  let guidesNav: HTMLElement | null = null;
  let isPointerInGuides = false;

  function setSheetOpen(open: boolean): void {
    tocSheet.hidden = !open;
    sectionsFab.setAttribute('aria-expanded', open ? 'true' : 'false');
    document.documentElement.classList.toggle('has-modal-open', open);
    if (!open) {
      sectionsFab.focus();
    }
  }

  function scrollToElement(el: HTMLElement): void {
    const isTop = el.dataset.scrollTop === 'true';
    const currentY = window.scrollY || document.documentElement.scrollTop || 0;
    const targetY = isTop
      ? 0
      : Math.max(0, el.getBoundingClientRect().top + currentY - HEADER_OFFSET);
    window.scrollTo({
      top: targetY,
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
  }

  if (sections.length > 0) {
    guidesNav = document.createElement('nav');
    guidesNav.className = 'lab-scrollbar__guides';
    guidesNav.setAttribute('aria-label', 'Page section index');

    sections.forEach(({ el, label, level }, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = level === 3 ? 'lab-guide lab-guide--sub' : 'lab-guide';
      btn.setAttribute('aria-label', `Jump to ${label}`);
      btn.style.setProperty('--guide-delay', `${Math.min(idx * 24, 180)}ms`);

      const labelSpan = document.createElement('span');
      labelSpan.className = 'lab-guide__label';
      labelSpan.textContent = label;

      const tickSpan = document.createElement('span');
      tickSpan.className = 'lab-guide__tick';
      tickSpan.setAttribute('aria-hidden', 'true');

      btn.appendChild(labelSpan);
      btn.appendChild(tickSpan);

      btn.addEventListener('click', (event) => {
        event.stopPropagation();
        scrollToElement(el);
        wakeScrollbar();
      });

      guidesNav!.appendChild(btn);

      const li = document.createElement('li');
      const mobileBtn = document.createElement('button');
      mobileBtn.type = 'button';
      mobileBtn.className =
        level === 3 ? 'lab-toc-sheet__btn lab-toc-sheet__btn--sub' : 'lab-toc-sheet__btn';
      mobileBtn.textContent = label;
      mobileBtn.addEventListener('click', () => {
        setSheetOpen(false);
        scrollToElement(el);
      });
      li.appendChild(mobileBtn);
      tocList.appendChild(li);

      guideItems.push({
        el,
        label,
        level,
        btn,
        mobileBtn,
        targetY: 0,
      });
    });

    guidesNav.addEventListener('mouseenter', () => {
      isPointerInGuides = true;
      wrapper.classList.add('is-hovered');
    });

    guidesNav.addEventListener('mouseleave', () => {
      isPointerInGuides = false;
      if (!isDragging) {
        wrapper.classList.remove('is-hovered');
      }
    });

    wrapper.appendChild(guidesNav);
    sectionsFab.classList.add('has-sections');
  }

  document.body.appendChild(wrapper);
  document.body.appendChild(controls);
  document.body.appendChild(tocSheet);

  const mobileProgressFill = document.querySelector<HTMLElement>('[data-mobile-progress]');

  // ---- Geometry & Kinetic Physics State ----
  let trackHeight = 0;
  let thumbHeight = 44;
  let maxThumbTop = 0;
  let maxScroll = 0;

  let isDragging = false;
  let dragStartY = 0;
  let dragStartScrollY = 0;
  let idleTimer: number | null = null;
  let lastActiveGuideIdx = -1;

  let lastScrollY = window.scrollY || document.documentElement.scrollTop || 0;
  let lastTimestamp = performance.now();
  let targetVelocity = 0;
  let smoothedVelocity = 0;
  let kineticRafId: number | null = null;

  function wakeScrollbar(): void {
    wrapper.classList.add('is-scrolling');
    if (idleTimer !== null) {
      window.clearTimeout(idleTimer);
    }
    idleTimer = window.setTimeout(() => {
      if (!isDragging) {
        wrapper.classList.remove('is-scrolling');
      }
    }, IDLE_DELAY_MS);
  }

  function positionGuides(): void {
    if (!guidesNav || guideItems.length === 0 || maxScroll <= 0 || trackHeight <= 0) return;

    const currentScroll = window.scrollY || document.documentElement.scrollTop || 0;
    const minTop = Math.min(48, Math.round(trackHeight * 0.08));
    const maxTop = Math.max(minTop, trackHeight - 16);
    const minGap = guideItems.length > 14 ? 16 : 22;

    const positions = guideItems.map((item) => {
      const y =
        item.el.dataset.scrollTop === 'true'
          ? 0
          : Math.max(0, item.el.getBoundingClientRect().top + currentScroll - HEADER_OFFSET);
      item.targetY = Math.min(maxScroll, y);
      const ratio = maxScroll > 0 ? item.targetY / maxScroll : 0;
      return Math.max(minTop, Math.min(maxTop, ratio * trackHeight));
    });

    for (let i = 1; i < positions.length; i += 1) {
      if (positions[i] - positions[i - 1] < minGap) {
        positions[i] = positions[i - 1] + minGap;
      }
    }

    if (positions[positions.length - 1] > maxTop) {
      positions[positions.length - 1] = maxTop;
      for (let i = positions.length - 2; i >= 0; i -= 1) {
        if (positions[i + 1] - positions[i] < minGap) {
          positions[i] = Math.max(minTop, positions[i + 1] - minGap);
        }
      }
    }

    guideItems.forEach((item, idx) => {
      item.btn.style.top = `${positions[idx]}px`;
    });
  }

  function updateActiveGuide(currentScrollY: number): void {
    if (guideItems.length === 0) return;

    let activeIdx = 0;
    if (maxScroll > 0 && currentScrollY >= maxScroll - 24) {
      activeIdx = guideItems.length - 1;
    } else {
      for (let i = 0; i < guideItems.length; i += 1) {
        if (guideItems[i].targetY - 140 <= currentScrollY) {
          activeIdx = i;
        }
      }
    }

    if (activeIdx !== lastActiveGuideIdx) {
      guideItems.forEach((item, idx) => {
        const isActive = idx === activeIdx;
        item.btn.classList.toggle('is-active', isActive);
        item.mobileBtn?.classList.toggle('is-active', isActive);
      });
      lastActiveGuideIdx = activeIdx;
    }
  }

  function renderScrollVisuals(currentScrollY: number): void {
    const progress = maxScroll > 0 ? Math.max(0, Math.min(1, currentScrollY / maxScroll)) : 0;
    const thumbTop = progress * maxThumbTop;

    thumb.style.transform = `translate3d(-50%, ${thumbTop}px, 0)`;

    const trailHeight = Math.max(0, Math.min(trackHeight, thumbTop + thumbHeight * 0.5));
    trail.style.height = `${trailHeight}px`;

    if (mobileProgressFill) {
      mobileProgressFill.style.width = `${(progress * 100).toFixed(2)}%`;
    }

    // Back-to-top & Mobile Sections FAB visibility
    topFab.classList.toggle('is-visible', currentScrollY > TOP_FAB_THRESHOLD);
    const showSectionsFab =
      document.body.dataset.articleScroll === 'true' || currentScrollY > 140;
    sectionsFab.classList.toggle('is-visible', showSectionsFab);

    if (!prefersReducedMotion) {
      const speed = Math.abs(smoothedVelocity);
      if (speed > 0.04) {
        const tailLength = Math.min(76, speed * 26);
        const opacity = Math.min(0.92, speed * 0.45);
        const goingDown = smoothedVelocity > 0;
        comet.dataset.direction = goingDown ? 'down' : 'up';

        const cometY = goingDown
          ? Math.max(0, thumbTop - tailLength + 8)
          : Math.min(trackHeight - tailLength, thumbTop + thumbHeight - 8);

        comet.style.height = `${tailLength.toFixed(1)}px`;
        comet.style.transform = `translate3d(-50%, ${cometY.toFixed(1)}px, 0)`;
        comet.style.opacity = opacity.toFixed(3);
      } else {
        comet.style.height = '0px';
        comet.style.opacity = '0';
      }
    }

    updateActiveGuide(currentScrollY);
  }

  function startKineticLoop(): void {
    if (kineticRafId !== null) return;

    const tick = (): void => {
      const currentScrollY = window.scrollY || document.documentElement.scrollTop || 0;

      smoothedVelocity += (targetVelocity - smoothedVelocity) * 0.24;
      targetVelocity *= 0.78;

      if (Math.abs(smoothedVelocity) < 0.015 && Math.abs(targetVelocity) < 0.015) {
        smoothedVelocity = 0;
        targetVelocity = 0;
        renderScrollVisuals(currentScrollY);
        kineticRafId = null;
        return;
      }

      renderScrollVisuals(currentScrollY);
      kineticRafId = window.requestAnimationFrame(tick);
    };

    kineticRafId = window.requestAnimationFrame(tick);
  }

  function updateGeometry(): void {
    const docHeight = Math.max(
      document.body.scrollHeight,
      document.documentElement.scrollHeight,
    );
    const winHeight = window.innerHeight || document.documentElement.clientHeight;
    maxScroll = Math.max(0, docHeight - winHeight);

    if (maxScroll <= 16) {
      wrapper.classList.remove('is-visible');
      if (mobileProgressFill) mobileProgressFill.style.width = '0%';
      topFab.classList.remove('is-visible');
      return;
    }

    wrapper.classList.add('is-visible');
    trackHeight = track.clientHeight;

    if (trackHeight > 0) {
      const rawThumbHeight = (winHeight / docHeight) * trackHeight;
      thumbHeight = Math.max(40, Math.min(rawThumbHeight, trackHeight * 0.72));
      maxThumbTop = Math.max(1, trackHeight - thumbHeight);
      thumb.style.height = `${thumbHeight}px`;
      positionGuides();
    }

    const currentScrollY = window.scrollY || document.documentElement.scrollTop || 0;
    renderScrollVisuals(currentScrollY);
  }

  // ---- Bound Listeners (stored for clean teardown across page swaps) ----
  const onScroll = (): void => {
    const now = performance.now();
    const currentScrollY = window.scrollY || document.documentElement.scrollTop || 0;
    const dt = Math.max(4, now - lastTimestamp);
    const dy = currentScrollY - lastScrollY;

    lastScrollY = currentScrollY;
    lastTimestamp = now;

    const instantVelocity = Math.max(-4.5, Math.min(4.5, dy / dt));
    targetVelocity = instantVelocity;

    wakeScrollbar();
    startKineticLoop();
  };

  const onMouseMove = (event: MouseEvent): void => {
    const wakeZone = guideItems.length > 0 && window.innerWidth > 900 ? 115 : 32;
    if (isPointerInGuides || window.innerWidth - event.clientX <= wakeZone) {
      wrapper.classList.add('is-hovered');
    } else if (!isDragging && wrapper.classList.contains('is-hovered')) {
      wrapper.classList.remove('is-hovered');
    }
  };

  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape' && !tocSheet.hidden) {
      setSheetOpen(false);
    }
  };

  const onLayoutChange = (): void => {
    window.requestAnimationFrame(updateGeometry);
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('mousemove', onMouseMove, { passive: true });
  document.addEventListener('keydown', onKeyDown);
  window.addEventListener('resize', updateGeometry, { passive: true });
  window.addEventListener('load', updateGeometry, { passive: true });
  document.addEventListener('lab:layout-change', onLayoutChange);

  thumb.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    event.preventDefault();
    try {
      thumb.setPointerCapture(event.pointerId);
    } catch {
      // Ignore capture errors
    }
    isDragging = true;
    dragStartY = event.clientY;
    dragStartScrollY = window.scrollY || document.documentElement.scrollTop || 0;
    wrapper.classList.add('is-dragging');
    wakeScrollbar();
  });

  thumb.addEventListener('pointermove', (event) => {
    if (!isDragging || maxThumbTop <= 0) return;
    event.preventDefault();
    const deltaY = event.clientY - dragStartY;
    const scrollRatio = deltaY / maxThumbTop;
    const nextScrollY = Math.max(0, Math.min(maxScroll, dragStartScrollY + scrollRatio * maxScroll));
    window.scrollTo(0, nextScrollY);
    wakeScrollbar();
  });

  function endDrag(event: PointerEvent): void {
    if (!isDragging) return;
    isDragging = false;
    try {
      thumb.releasePointerCapture(event.pointerId);
    } catch {
      // Ignore capture errors
    }
    wrapper.classList.remove('is-dragging');
    wakeScrollbar();
  }

  thumb.addEventListener('pointerup', endDrag);
  thumb.addEventListener('pointercancel', endDrag);

  track.addEventListener('click', (event) => {
    if (event.target === thumb || thumb.contains(event.target as Node) || maxThumbTop <= 0) {
      return;
    }
    const rect = track.getBoundingClientRect();
    const clickY = event.clientY - rect.top;
    const targetThumbTop = clickY - thumbHeight / 2;
    const progress = Math.max(0, Math.min(1, targetThumbTop / maxThumbTop));

    window.scrollTo({
      top: progress * maxScroll,
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
    wakeScrollbar();
  });

  sectionsFab.addEventListener('click', () => {
    setSheetOpen(tocSheet.hidden);
  });

  tocBackdrop.addEventListener('click', () => setSheetOpen(false));
  tocCloseBtn.addEventListener('click', () => setSheetOpen(false));

  topFab.addEventListener('click', () => {
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
  });

  let resizeObserver: ResizeObserver | null = null;
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(updateGeometry);
    resizeObserver.observe(document.documentElement);
    resizeObserver.observe(document.body);
  }

  teardownScrollbar = () => {
    if (idleTimer !== null) window.clearTimeout(idleTimer);
    if (kineticRafId !== null) window.cancelAnimationFrame(kineticRafId);
    window.removeEventListener('scroll', onScroll);
    document.removeEventListener('mousemove', onMouseMove);
    document.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('resize', updateGeometry);
    window.removeEventListener('load', updateGeometry);
    document.removeEventListener('lab:layout-change', onLayoutChange);
    resizeObserver?.disconnect();
    wrapper.remove();
    controls.remove();
    tocSheet.remove();
  };

  updateGeometry();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initKineticScrollbar);
} else {
  initKineticScrollbar();
}

document.addEventListener('astro:page-load', initKineticScrollbar);
