import type MermaidAPI from 'mermaid';

let mermaidInstance: typeof MermaidAPI | null = null;
let renderCounter = 0;
let listenersBound = false;

function readCssToken(style: CSSStyleDeclaration, name: string): string {
  return style.getPropertyValue(name).trim();
}

function buildThemeConfig() {
  const style = getComputedStyle(document.documentElement);
  const isDark = document.documentElement.dataset.theme === 'dark';

  const bgSurface = readCssToken(style, '--bg-surface');
  const bgRecessed = readCssToken(style, '--bg-recessed');
  const bgCanvas = readCssToken(style, '--bg-canvas');
  const textPrimary = readCssToken(style, '--text-primary');
  const textSecondary = readCssToken(style, '--text-secondary');
  const textMuted = readCssToken(style, '--text-muted');
  const accentYellow = readCssToken(style, '--accent-yellow');
  const accentViolet = readCssToken(style, '--accent-violet');
  const borderStrong = readCssToken(style, '--border-strong');
  const fontSans = readCssToken(style, '--font-sans');

  return {
    startOnLoad: false,
    securityLevel: 'strict' as const,
    theme: 'base' as const,
    fontFamily: fontSans,
    themeVariables: {
      darkMode: isDark,
      background: bgRecessed,
      mainBkg: bgSurface,
      secondBkg: bgCanvas,
      tertiaryColor: bgRecessed,
      primaryColor: bgSurface,
      primaryTextColor: textPrimary,
      primaryBorderColor: accentViolet,
      secondaryColor: bgCanvas,
      secondaryTextColor: textSecondary,
      secondaryBorderColor: accentYellow,
      tertiaryTextColor: textSecondary,
      tertiaryBorderColor: borderStrong,
      lineColor: borderStrong,
      textColor: textPrimary,
      nodeBorder: accentViolet,
      clusterBkg: bgCanvas,
      clusterBorder: borderStrong,
      defaultLinkColor: accentViolet,
      titleColor: textPrimary,
      edgeLabelBackground: bgSurface,
      actorBkg: bgSurface,
      actorBorder: accentViolet,
      actorTextColor: textPrimary,
      actorLineColor: borderStrong,
      signalColor: textPrimary,
      signalTextColor: textPrimary,
      labelBoxBkgColor: bgSurface,
      labelBoxBorderColor: borderStrong,
      labelTextColor: textPrimary,
      noteBkgColor: bgCanvas,
      noteBorderColor: accentYellow,
      noteTextColor: textPrimary,
      activationBkgColor: bgCanvas,
      activationBorderColor: accentYellow,
      sectionBkgColor: bgSurface,
      altSectionBkgColor: bgRecessed,
      gridColor: borderStrong,
      fontFamily: fontSans,
      cScale0: bgSurface,
      cScale1: bgCanvas,
      cScale2: bgRecessed,
      cScaleLabel0: textPrimary,
      cScaleLabel1: textSecondary,
      cScaleLabel2: textMuted,
    },
  };
}

export async function renderMermaidDiagrams(): Promise<void> {
  const containers = Array.from(document.querySelectorAll<HTMLElement>('[data-mermaid]'));
  if (containers.length === 0) return;

  if (!mermaidInstance) {
    const mod = await import('mermaid');
    mermaidInstance = mod.default;
  }

  mermaidInstance.initialize(buildThemeConfig());

  for (const container of containers) {
    const source =
      container.dataset.mermaidSource ??
      container.querySelector('.mermaid-fallback')?.textContent ??
      '';
    const trimmed = source.trim();
    if (!trimmed) continue;

    renderCounter += 1;
    const renderId = `lab-mermaid-${renderCounter}`;

    try {
      const { svg, bindFunctions } = await mermaidInstance.render(renderId, trimmed);
      container.innerHTML = svg;
      container.dataset.mermaidRendered = 'true';
      bindFunctions?.(container);
    } catch {
      // Keep readable fallback block if diagram syntax fails
      if (!container.querySelector('.mermaid-fallback')) {
        const pre = document.createElement('pre');
        pre.className = 'mermaid-fallback';
        pre.textContent = trimmed;
        container.replaceChildren(pre);
      }
    }
  }
}

function handleThemeChange(): void {
  if (document.querySelectorAll('[data-mermaid]').length === 0) return;
  window.requestAnimationFrame(() => {
    void renderMermaidDiagrams();
  });
}

export function initMermaid(): void {
  if (!listenersBound) {
    listenersBound = true;
    window.addEventListener('lab:theme-change', handleThemeChange);
    document.addEventListener('lab:theme-change', handleThemeChange);
  }
  void renderMermaidDiagrams();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initMermaid);
} else {
  initMermaid();
}

document.addEventListener('astro:page-load', initMermaid);
