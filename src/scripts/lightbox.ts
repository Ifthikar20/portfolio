// Full-window viewer. A tile grows into it (View Transitions, where supported) and shrinks back on close.
import { mountLive } from './live';

type ViewTransitionDoc = Document & { startViewTransition?: (cb: () => void) => { finished: Promise<void> } };

export function initLightbox() {
  const dialog = document.querySelector<HTMLDialogElement>('dialog.lightbox');
  if (!dialog) return;

  const stage = dialog.querySelector<HTMLElement>('.lb-stage')!;
  const frame = dialog.querySelector<HTMLElement>('.lb-frame')!;
  const elProject = dialog.querySelector<HTMLElement>('.lb-project')!;
  const elFile = dialog.querySelector<HTMLElement>('.lb-file')!;
  const elCount = dialog.querySelector<HTMLElement>('.lb-count')!;
  const elCaption = dialog.querySelector<HTMLElement>('.lb-cap')!;

  const controller = new AbortController();
  const { signal } = controller;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const doc = document as ViewTransitionDoc;
  const pad = (n: number) => String(n).padStart(2, '0');

  let tiles: HTMLElement[] = [];
  let index = 0;
  let unmount: (() => void) | null = null;
  let busy = false;

  const mediaOf = (tile: HTMLElement) => tile.querySelector<HTMLElement>('.tile-media')!;

  const ratioOf = (tile: HTMLElement) => {
    const [a, b] = getComputedStyle(mediaOf(tile)).getPropertyValue('--ar').split('/').map((n) => parseFloat(n));
    return a && b ? a / b : a || 1;
  };

  const fit = () => {
    const tile = tiles[index];
    if (!tile) return;
    const style = getComputedStyle(stage);
    const availW = stage.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    const availH = stage.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
    const ratio = ratioOf(tile);
    const width = Math.max(40, Math.min(availW, availH * ratio));
    frame.style.width = `${width}px`;
    frame.style.height = `${width / ratio}px`;
  };

  const render = () => {
    unmount?.();
    unmount = null;
    const tile = tiles[index];
    const clone = mediaOf(tile).cloneNode(true) as HTMLElement;
    clone.style.viewTransitionName = '';

    clone.querySelectorAll('img').forEach((img) => {
      img.sizes = img.closest('.phone') ? '45vw' : '100vw';
      img.loading = 'eager';
    });

    const video = clone.querySelector('video');
    if (video) {
      clone.querySelector('.playhead')?.remove();
      video.src = video.dataset.src ?? '';
      video.controls = true;
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      if (!still) video.play().catch(() => {});
    }

    frame.replaceChildren(clone);
    fit();
    if (clone.dataset.live) unmount = mountLive(clone);

    const section = tile.closest<HTMLElement>('[data-project]');
    elProject.textContent = section?.querySelector('.project-toggle span')?.textContent ?? '';
    elFile.textContent = `, ${tile.dataset.file ?? ''}`;
    elCount.textContent = `${pad(index + 1)} / ${pad(tiles.length)}`;
    elCaption.textContent = tile.dataset.label ?? '';
  };

  const announce = (open: boolean) => document.dispatchEvent(new CustomEvent('viewer:toggle', { detail: open }));

  const open = (tile: HTMLElement) => {
    if (busy || dialog.open) return;
    const section = tile.closest<HTMLElement>('[data-project]');
    if (!section) return;
    tiles = [...section.querySelectorAll<HTMLElement>('.tile')];
    index = tiles.indexOf(tile);

    const show = () => {
      document.documentElement.classList.add('lb-open');
      dialog.showModal();
      render();
      announce(true);
    };

    if (!doc.startViewTransition || still) {
      show();
      return;
    }
    const media = mediaOf(tile);
    busy = true;
    media.style.viewTransitionName = 'viewer';
    doc
      .startViewTransition(() => {
        media.style.viewTransitionName = '';
        show();
        frame.style.viewTransitionName = 'viewer';
      })
      .finished.finally(() => {
        frame.style.viewTransitionName = '';
        busy = false;
      });
  };

  const close = () => {
    if (busy || !dialog.open) return;
    const tile = tiles[index];

    const hide = () => {
      unmount?.();
      unmount = null;
      frame.replaceChildren();
      dialog.close();
      document.documentElement.classList.remove('lb-open');
      announce(false);
      tile?.querySelector<HTMLElement>('.tile-open')?.focus({ preventScroll: true });
    };

    if (!doc.startViewTransition || still || !tile) {
      hide();
      return;
    }
    // Bring the tile on screen first so the frame has somewhere to land.
    tile.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    const media = mediaOf(tile);
    busy = true;
    frame.style.viewTransitionName = 'viewer';
    doc
      .startViewTransition(() => {
        frame.style.viewTransitionName = '';
        hide();
        media.style.viewTransitionName = 'viewer';
      })
      .finished.finally(() => {
        media.style.viewTransitionName = '';
        busy = false;
      });
  };

  const step = (by: number) => {
    if (busy || tiles.length < 2) return;
    index = (index + by + tiles.length) % tiles.length;
    if (still) {
      render();
      return;
    }
    frame.classList.add('swap');
    window.setTimeout(() => {
      render();
      frame.classList.remove('swap');
    }, 170);
  };

  // Tiles are role="button" wrappers; handle click and keyboard activation.
  document.addEventListener(
    'click',
    (event) => {
      const trigger = (event.target as Element | null)?.closest?.('.tile-open');
      const tile = trigger?.closest<HTMLElement>('.tile');
      if (tile && !dialog.contains(tile)) open(tile);
    },
    { signal },
  );
  document.addEventListener(
    'keydown',
    (event) => {
      if (dialog.open) {
        if (event.key === 'ArrowRight') step(1);
        if (event.key === 'ArrowLeft') step(-1);
        return;
      }
      if (event.key !== 'Enter' && event.key !== ' ') return;
      const trigger = (event.target as Element | null)?.closest?.('.tile-open');
      const tile = trigger?.closest<HTMLElement>('.tile');
      if (tile) {
        event.preventDefault();
        open(tile);
      }
    },
    { signal },
  );

  dialog.addEventListener(
    'cancel',
    (event) => {
      event.preventDefault();
      close();
    },
    { signal },
  );
  dialog.querySelector('.lb-close')?.addEventListener('click', close, { signal });
  dialog.querySelector('.lb-prev')?.addEventListener('click', () => step(-1), { signal });
  dialog.querySelector('.lb-next')?.addEventListener('click', () => step(1), { signal });
  stage.addEventListener(
    'click',
    (event) => {
      if (event.target === stage) close();
    },
    { signal },
  );
  window.addEventListener('resize', fit, { signal });

  return () => {
    controller.abort();
    unmount?.();
    if (dialog.open) dialog.close();
    document.documentElement.classList.remove('lb-open');
  };
}
