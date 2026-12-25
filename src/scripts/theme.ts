export type LabTheme = 'light' | 'dark';

const STORAGE_KEY = 'lab-theme';
let mediaListenerBound = false;

function getCurrentTheme(): LabTheme {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

function syncToggleButtons(theme: LabTheme): void {
  const buttons = document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]');
  const isDark = theme === 'dark';
  buttons.forEach((btn) => {
    btn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
    btn.setAttribute(
      'aria-label',
      isDark ? 'Switch to light workbench theme' : 'Switch to dark workbench theme',
    );
  });
}

function applyTheme(theme: LabTheme, persist: boolean): void {
  document.documentElement.dataset.theme = theme;
  if (persist) {
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // Ignore storage quota/privacy errors
    }
  }
  syncToggleButtons(theme);
  document.dispatchEvent(
    new CustomEvent<{ theme: LabTheme }>('lab:theme-change', {
      detail: { theme },
    }),
  );
}

function initTheme(): void {
  const initialTheme = getCurrentTheme();
  syncToggleButtons(initialTheme);

  const buttons = document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]');
  buttons.forEach((btn) => {
    if (btn.dataset.themeBound === 'true') return;
    btn.dataset.themeBound = 'true';
    btn.addEventListener('click', () => {
      const next: LabTheme = getCurrentTheme() === 'dark' ? 'light' : 'dark';
      applyTheme(next, true);
    });
  });

  if (!mediaListenerBound && window.matchMedia) {
    mediaListenerBound = true;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onSchemeChange = (event: MediaQueryListEvent): void => {
      try {
        if (localStorage.getItem(STORAGE_KEY)) return;
      } catch {
        // Ignore storage errors
      }
      applyTheme(event.matches ? 'dark' : 'light', false);
    };

    if (typeof media.addEventListener === 'function') {
      media.addEventListener('change', onSchemeChange);
    }
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initTheme);
} else {
  initTheme();
}

document.addEventListener('astro:page-load', initTheme);
