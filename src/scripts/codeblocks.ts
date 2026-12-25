const COLLAPSE_HEIGHT_THRESHOLD = 440;

const COPY_ICON_SVG =
  '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>';

const CHECK_ICON_SVG =
  '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg>';

async function copyTextToClipboard(text: string): Promise<boolean> {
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

  let copied = false;
  try {
    copied = document.execCommand('copy');
  } catch {
    copied = false;
  } finally {
    document.body.removeChild(textarea);
  }
  return copied;
}

function enhancePre(pre: HTMLPreElement): void {
  if (pre.dataset.codeblockEnhanced === 'true') return;
  if (pre.closest('.code-block-shell')) {
    pre.dataset.codeblockEnhanced = 'true';
    return;
  }

  pre.dataset.codeblockEnhanced = 'true';

  const title = pre.dataset.title?.trim() ?? '';
  const lang = pre.dataset.lang?.trim() ?? '';
  const startsCollapsed = pre.dataset.collapsed === 'true';
  const isTall = pre.scrollHeight > COLLAPSE_HEIGHT_THRESHOLD;
  const shouldOfferToggle = startsCollapsed || isTall;

  const shell = document.createElement('div');
  shell.className = 'code-block-shell';
  if (startsCollapsed) {
    shell.classList.add('is-collapsed');
  }

  const header = document.createElement('div');
  header.className = 'code-block-header';

  const meta = document.createElement('div');
  meta.className = 'code-block-meta';

  const dots = document.createElement('span');
  dots.className = 'code-block-dots';
  dots.setAttribute('aria-hidden', 'true');
  dots.innerHTML = '<span></span><span></span><span></span>';
  meta.appendChild(dots);

  if (title) {
    const titleEl = document.createElement('span');
    titleEl.className = 'code-block-title';
    titleEl.textContent = title;
    meta.appendChild(titleEl);
  }

  if (lang && lang !== 'plaintext' && lang !== 'text') {
    const langEl = document.createElement('span');
    langEl.className = 'code-block-lang';
    langEl.textContent = lang;
    meta.appendChild(langEl);
  }

  const actions = document.createElement('div');
  actions.className = 'code-block-actions';

  if (shouldOfferToggle) {
    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'code-toggle-btn';
    toggleBtn.setAttribute('aria-expanded', String(!startsCollapsed));
    toggleBtn.textContent = startsCollapsed ? 'Expand' : 'Collapse';

    toggleBtn.addEventListener('click', () => {
      const collapsed = shell.classList.toggle('is-collapsed');
      toggleBtn.setAttribute('aria-expanded', String(!collapsed));
      toggleBtn.textContent = collapsed ? 'Expand' : 'Collapse';
    });

    actions.appendChild(toggleBtn);
  }

  const copyBtn = document.createElement('button');
  copyBtn.type = 'button';
  copyBtn.className = 'code-copy-btn';
  copyBtn.setAttribute('aria-label', 'Copy code to clipboard');
  copyBtn.innerHTML = `${COPY_ICON_SVG}<span>Copy</span>`;

  let resetTimer: number | undefined;

  copyBtn.addEventListener('click', async () => {
    const codeText = pre.querySelector('code')?.textContent ?? pre.textContent ?? '';
    const ok = await copyTextToClipboard(codeText);
    if (!ok) return;

    copyBtn.classList.add('is-copied');
    copyBtn.innerHTML = `${CHECK_ICON_SVG}<span>Copied</span>`;

    if (resetTimer !== undefined) {
      window.clearTimeout(resetTimer);
    }
    resetTimer = window.setTimeout(() => {
      copyBtn.classList.remove('is-copied');
      copyBtn.innerHTML = `${COPY_ICON_SVG}<span>Copy</span>`;
    }, 1800);
  });

  actions.appendChild(copyBtn);
  header.appendChild(meta);
  header.appendChild(actions);

  const parent = pre.parentNode;
  if (!parent) return;

  parent.insertBefore(shell, pre);
  shell.appendChild(header);
  shell.appendChild(pre);
}

export function initCodeBlocks(): void {
  const blocks = document.querySelectorAll<HTMLPreElement>(
    '.prose pre.astro-code:not([data-codeblock-enhanced="true"])',
  );
  blocks.forEach(enhancePre);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initCodeBlocks);
} else {
  initCodeBlocks();
}

document.addEventListener('astro:page-load', initCodeBlocks);
