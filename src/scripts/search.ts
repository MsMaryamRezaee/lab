interface PagefindSearchResultData {
  url: string;
  excerpt: string;
  meta?: {
    title?: string;
  };
}

interface PagefindSearchResult {
  id: string;
  data: () => Promise<PagefindSearchResultData>;
}

interface PagefindInstance {
  init?: () => Promise<void>;
  search: (query: string) => Promise<{ results: PagefindSearchResult[] }>;
}

let pagefindPromise: Promise<PagefindInstance | null> | null = null;
let keydownBound = false;
let activeSearchController: {
  openModal: () => void;
  closeModal: () => void;
  isHidden: () => boolean;
  handleNavKey: (event: KeyboardEvent) => void;
} | null = null;

async function loadPagefind(): Promise<PagefindInstance | null> {
  if (!pagefindPromise) {
    pagefindPromise = (async () => {
      try {
        const dynamicImport = new Function('p', 'return import(p)') as (
          path: string,
        ) => Promise<PagefindInstance>;
        const mod = await dynamicImport('/pagefind/pagefind.js');
        if (typeof mod.init === 'function') {
          await mod.init();
        }
        return mod;
      } catch {
        return null;
      }
    })();
  }
  return pagefindPromise;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  return tag === 'input' || tag === 'textarea' || tag === 'select' || target.isContentEditable;
}

function bindGlobalSearchShortcuts(): void {
  if (keydownBound) return;
  keydownBound = true;

  document.addEventListener('keydown', (event) => {
    const ctrl = activeSearchController;
    if (!ctrl) return;

    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      if (ctrl.isHidden()) {
        ctrl.openModal();
      } else {
        ctrl.closeModal();
      }
      return;
    }

    if (event.key === '/' && ctrl.isHidden() && !isEditableElement(event.target)) {
      event.preventDefault();
      ctrl.openModal();
      return;
    }

    if (ctrl.isHidden()) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      ctrl.closeModal();
      return;
    }

    ctrl.handleNavKey(event);
  });
}

function initSearchModal(): void {
  const modal = document.querySelector<HTMLElement>('[data-search-modal]');
  const input = modal?.querySelector<HTMLInputElement>('[data-search-input]');
  const statusEl = modal?.querySelector<HTMLElement>('[data-search-status]');
  const resultsEl = modal?.querySelector<HTMLElement>('[data-search-results]');

  if (!modal || !input || !statusEl || !resultsEl) return;
  if (modal.dataset.searchBound === 'true') return;
  modal.dataset.searchBound = 'true';

  bindGlobalSearchShortcuts();

  let selectedIndex = -1;
  let debounceTimer: number | null = null;
  let activeSearchToken = 0;
  let lastFocused: HTMLElement | null = null;

  function setStatus(message: string): void {
    statusEl!.textContent = message;
  }

  function updateSelectedHighlight(): void {
    const items = Array.from(resultsEl!.querySelectorAll<HTMLAnchorElement>('.search-result'));
    items.forEach((item, idx) => {
      const selected = idx === selectedIndex;
      item.classList.toggle('is-selected', selected);
      item.setAttribute('aria-selected', selected ? 'true' : 'false');
      if (selected) {
        item.scrollIntoView({ block: 'nearest' });
      }
    });
  }

  function renderEmpty(message: string): void {
    resultsEl!.innerHTML = '';
    const div = document.createElement('div');
    div.className = 'search-modal__empty';
    div.textContent = message;
    resultsEl!.appendChild(div);
  }

  async function runSearch(rawQuery: string): Promise<void> {
    const query = rawQuery.trim();
    const token = ++activeSearchToken;
    selectedIndex = -1;

    if (!query) {
      resultsEl!.innerHTML = '';
      setStatus('Type to search across all lab notes, guides, builds & snippets.');
      return;
    }

    setStatus('Searching index…');
    const pagefind = await loadPagefind();

    if (token !== activeSearchToken) return;

    if (!pagefind) {
      setStatus('Offline search index unavailable in dev mode.');
      renderEmpty(
        'Pagefind builds its static search index during `npm run build`. Run `npm run build` and `npm run preview` to test full-text offline search.',
      );
      return;
    }

    try {
      const response = await pagefind.search(query);
      if (token !== activeSearchToken) return;

      const sliced = response.results.slice(0, 10);
      if (sliced.length === 0) {
        setStatus(`0 matches for "${query}"`);
        renderEmpty(`No lab notes matched "${query}". Try a broader keyword or tag.`);
        return;
      }

      const items = await Promise.all(sliced.map((res) => res.data()));
      if (token !== activeSearchToken) return;

      resultsEl!.innerHTML = '';
      items.forEach((item, index) => {
        const link = document.createElement('a');
        link.href = item.url;
        link.className = 'search-result';
        link.setAttribute('role', 'option');
        link.setAttribute('aria-selected', 'false');

        const top = document.createElement('div');
        top.className = 'search-result__top';

        const title = document.createElement('span');
        title.className = 'search-result__title';
        title.textContent = item.meta?.title || item.url;

        const url = document.createElement('span');
        url.className = 'search-result__url mono';
        url.textContent = item.url.replace(/\/$/, '') || '/';

        top.appendChild(title);
        top.appendChild(url);

        const excerpt = document.createElement('p');
        excerpt.className = 'search-result__excerpt';
        excerpt.innerHTML = item.excerpt;

        link.appendChild(top);
        link.appendChild(excerpt);

        link.addEventListener('mouseenter', () => {
          selectedIndex = index;
          updateSelectedHighlight();
        });

        resultsEl!.appendChild(link);
      });

      const total = response.results.length;
      setStatus(
        `${total} ${total === 1 ? 'result' : 'results'} for "${query}"${total > 10 ? ' (showing top 10)' : ''}`,
      );
    } catch {
      setStatus('Search encountered an error.');
      renderEmpty('Could not query the local search index. Try refreshing the page.');
    }
  }

  function openModal(): void {
    if (!modal!.hidden) return;
    lastFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    modal!.hidden = false;
    document.documentElement.classList.add('has-modal-open');
    input!.focus();
    input!.select();
    void loadPagefind();
  }

  function closeModal(): void {
    if (modal!.hidden) return;
    modal!.hidden = true;
    document.documentElement.classList.remove('has-modal-open');
    lastFocused?.focus();
    lastFocused = null;
  }

  activeSearchController = {
    openModal,
    closeModal,
    isHidden: () => modal.hidden,
    handleNavKey: (event: KeyboardEvent) => {
      const items = Array.from(resultsEl.querySelectorAll<HTMLAnchorElement>('.search-result'));
      if (items.length === 0) return;

      if (event.key === 'ArrowDown') {
        event.preventDefault();
        selectedIndex = (selectedIndex + 1) % items.length;
        updateSelectedHighlight();
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        selectedIndex = selectedIndex <= 0 ? items.length - 1 : selectedIndex - 1;
        updateSelectedHighlight();
      } else if (event.key === 'Enter' && selectedIndex >= 0 && items[selectedIndex]) {
        event.preventDefault();
        closeModal();
        items[selectedIndex].click();
      }
    },
  };

  document.querySelectorAll<HTMLElement>('[data-open-search]').forEach((trigger) => {
    if (trigger.dataset.searchTriggerBound === 'true') return;
    trigger.dataset.searchTriggerBound = 'true';
    trigger.addEventListener('click', () => openModal());
  });

  modal.querySelectorAll<HTMLElement>('[data-close-search]').forEach((closer) => {
    closer.addEventListener('click', () => closeModal());
  });

  input.addEventListener('input', () => {
    if (debounceTimer !== null) {
      window.clearTimeout(debounceTimer);
    }
    debounceTimer = window.setTimeout(() => {
      void runSearch(input.value);
    }, 120);
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initSearchModal);
} else {
  initSearchModal();
}

document.addEventListener('astro:page-load', initSearchModal);
