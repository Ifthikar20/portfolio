// Client entry. Loaded once. Page changes are handled by Astro's ClientRouter, so anything tied to
// page content is set up on `astro:page-load` and torn down on `astro:before-swap`.
import { startClocks, initDials } from './clock';
import { initReveal } from './reveal';
import { initProjects } from './projects';
import { initMedia } from './media';
import { initLive } from './live';
import { initLightbox } from './lightbox';
import { startCursorTag, initScramble } from './cursor';
import { startBit } from './bit';

type Cleanup = (() => void) | void;
let cleanups: Cleanup[] = [];

function markCurrentLink() {
  const here = location.pathname.replace(/\/+$/, '') || '/';
  document.querySelectorAll<HTMLAnchorElement>('.site-nav a:not([data-external])').forEach((a) => {
    const path = new URL(a.href).pathname.replace(/\/+$/, '') || '/';
    if (path === here) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
}

function pageInit() {
  markCurrentLink();
  const setups = [initReveal, initProjects, initMedia, initLive, initLightbox, initDials, initScramble];
  cleanups = setups.map((setup) => {
    try {
      return setup();
    } catch (err) {
      console.error(err);
    }
  });
}

function pageDestroy() {
  for (const fn of cleanups) {
    try {
      if (fn) fn();
    } catch (err) {
      console.error(err);
    }
  }
  cleanups = [];
}

// The incoming <html> has no classes, so re-mark it before the new page is painted.
document.addEventListener('astro:after-swap', () => document.documentElement.classList.add('js'));
document.addEventListener('astro:before-swap', pageDestroy);
document.addEventListener('astro:page-load', pageInit);

// "Print or save as PDF" on the Information page.
document.addEventListener('click', (event) => {
  if ((event.target as Element | null)?.closest?.('[data-print]')) window.print();
});

startClocks();
startCursorTag();
startBit();
