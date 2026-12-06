// Project sections: the "+" that opens the write-up, and the grid density control.

type ViewTransitionDoc = Document & { startViewTransition?: (cb: () => void) => { finished: Promise<void> } };

export function initProjects() {
  const sections = [...document.querySelectorAll<HTMLElement>('[data-project]')];
  if (!sections.length) return;

  const controller = new AbortController();
  const { signal } = controller;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const doc = document as ViewTransitionDoc;

  const setColumns = (section: HTMLElement, cols: string) => {
    if (section.dataset.cols === cols) return;

    const apply = () => {
      section.dataset.cols = cols;
      section.querySelectorAll<HTMLButtonElement>('.density button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cols === cols)));

      // Larger tiles need larger image candidates.
      const sizes = `(max-width: 700px) ${cols === '2' ? 100 : 50}vw, ${({ '2': 34, '3': 25 } as Record<string, number>)[cols] ?? 17}vw`;
      section.querySelectorAll<HTMLImageElement>('.tile-media > img').forEach((img) => (img.sizes = sizes));

      // If the title bar is pinned, keep the top of the grid in view instead of landing mid-way through it.
      const headerHeight = document.querySelector('.site-header')?.getBoundingClientRect().height ?? 0;
      const top = section.getBoundingClientRect().top;
      if (top < headerHeight) window.scrollTo({ top: window.scrollY + top - headerHeight, behavior: 'instant' });
    };

    if (!doc.startViewTransition || still) {
      apply();
      return;
    }

    // Name each tile for the length of the transition so the browser moves and resizes them individually.
    // The header and this section's title bar are named too, which keeps them painted above the moving tiles.
    const tiles = [...section.querySelectorAll<HTMLElement>('.tile')];
    const chrome = [document.querySelector<HTMLElement>('.site-header'), section.querySelector<HTMLElement>('.project-bar')];
    tiles.forEach((tile, i) => (tile.style.viewTransitionName = `tile-${i}`));
    chrome.forEach((el, i) => el && (el.style.viewTransitionName = `chrome-${i}`));
    const clear = () => [...tiles, ...chrome].forEach((el) => el && (el.style.viewTransitionName = ''));
    try {
      doc.startViewTransition(apply).finished.finally(clear);
    } catch {
      clear();
      apply();
    }
  };

  for (const section of sections) {
    const toggle = section.querySelector<HTMLButtonElement>('.project-toggle');
    const about = section.querySelector<HTMLElement>('.project-desc');
    toggle?.addEventListener(
      'click',
      () => {
        const open = !section.hasAttribute('data-open');
        section.toggleAttribute('data-open', open);
        toggle.setAttribute('aria-expanded', String(open));
        about?.toggleAttribute('inert', !open);
        toggle.dataset.cursor = open ? 'Close' : 'About';
      },
      { signal },
    );

    section.querySelectorAll<HTMLButtonElement>('.density button').forEach((button) => {
      button.addEventListener('click', () => setColumns(section, button.dataset.cols ?? '4'), { signal });
    });
  }

  return () => controller.abort();
}
