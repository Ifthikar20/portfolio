// Entrances: statements rise line by line, everything else fades up as it enters the viewport.

const prefersStill = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Splits a block into visual lines, animates them in, then restores the original markup so it reflows freely. */
function riseByLine(el: HTMLElement): () => void {
  if (prefersStill()) {
    el.classList.add('lines-ready', 'lines-in');
    return () => {};
  }

  const original = el.innerHTML;
  let cancelled = false;
  let timer = 0;

  const run = () => {
    if (cancelled) return;
    const units: HTMLElement[] = [];
    const flow = document.createDocumentFragment();
    for (const node of [...el.childNodes]) {
      if (node.nodeType === Node.TEXT_NODE) {
        for (const token of (node.textContent ?? '').split(/(\s+)/)) {
          if (!token) continue;
          if (/^\s+$/.test(token)) {
            flow.append(' ');
          } else {
            const word = document.createElement('span');
            word.style.display = 'inline-block';
            word.textContent = token;
            flow.append(word);
            units.push(word);
          }
        }
      } else if (node instanceof HTMLElement) {
        node.style.display = 'inline-block';
        flow.append(node);
        units.push(node);
      }
    }
    el.replaceChildren(flow);

    const lineHeight = parseFloat(getComputedStyle(el).lineHeight) || 24;
    const groups: HTMLElement[][] = [];
    let top = -Infinity;
    for (const unit of units) {
      // Compare bottoms: words of different sizes share a baseline, not a top edge.
      const bottom = unit.offsetTop + unit.offsetHeight;
      if (Math.abs(bottom - top) > lineHeight * 0.55) {
        groups.push([]);
        top = bottom;
      }
      groups[groups.length - 1].push(unit);
    }

    el.replaceChildren(
      ...groups.map((group, i) => {
        const line = document.createElement('span');
        line.className = 'line';
        const inner = document.createElement('span');
        inner.className = 'line-in';
        inner.style.setProperty('--i', String(i));
        group.forEach((unit, j) => {
          if (j) inner.append(' ');
          inner.append(unit);
        });
        line.append(inner);
        return line;
      }),
    );

    el.classList.add('lines-ready');
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('lines-in')));
    timer = window.setTimeout(
      () => {
        if (!cancelled) el.innerHTML = original;
      },
      1150 + groups.length * 85 + 2000,
    );
  };

  const fonts = document.fonts?.ready ?? Promise.resolve();
  Promise.race([fonts, new Promise((resolve) => setTimeout(resolve, 1200))]).then(run);

  return () => {
    cancelled = true;
    clearTimeout(timer);
  };
}

export function initReveal() {
  const cleanups: (() => void)[] = [];
  document.querySelectorAll<HTMLElement>('[data-lines]:not(.lines-ready)').forEach((el) => cleanups.push(riseByLine(el)));

  const targets = [...document.querySelectorAll<HTMLElement>('[data-reveal]:not(.in)')];
  if (!('IntersectionObserver' in window) || prefersStill()) {
    targets.forEach((el) => el.classList.add('in'));
    return () => cleanups.forEach((fn) => fn());
  }

  const timers: number[] = [];
  const observer = new IntersectionObserver(
    (entries) => {
      const arriving = entries.filter((e) => e.isIntersecting).map((e) => e.target as HTMLElement);
      // Stagger things that arrive together, reading order: top to bottom, then left to right.
      arriving.sort((a, b) => {
        const ra = a.getBoundingClientRect();
        const rb = b.getBoundingClientRect();
        return Math.abs(ra.top - rb.top) > 24 ? ra.top - rb.top : ra.left - rb.left;
      });
      arriving.forEach((el, i) => {
        const delay = Math.min(i, 7) * 80;
        el.style.setProperty('--d', `${delay}ms`);
        el.classList.add('in');
        observer.unobserve(el);
        // Once settled, drop the entrance rules so the element's own hover transitions apply again.
        timers.push(
          window.setTimeout(() => {
            el.removeAttribute('data-reveal');
            el.style.removeProperty('--d');
          }, delay + 1500),
        );
      });
    },
    { rootMargin: '0px 0px -6% 0px', threshold: 0.04 },
  );
  targets.forEach((el) => observer.observe(el));

  return () => {
    observer.disconnect();
    timers.forEach((t) => clearTimeout(t));
    cleanups.forEach((fn) => fn());
  };
}
