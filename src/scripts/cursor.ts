// A small tag that trails the cursor over anything marked [data-cursor], and the caption scramble on tiles.

export function startCursorTag() {
  const tag = document.querySelector<HTMLElement>('.cursor-tag');
  if (!tag || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;

  let x = 0;
  let y = 0;
  let tx = 0;
  let ty = 0;
  let raf = 0;
  let on = false;

  const frame = () => {
    x += (tx - x) * 0.24;
    y += (ty - y) * 0.24;
    tag.style.setProperty('--x', `${x.toFixed(1)}px`);
    tag.style.setProperty('--y', `${y.toFixed(1)}px`);
    raf = on || Math.abs(tx - x) > 0.5 || Math.abs(ty - y) > 0.5 ? requestAnimationFrame(frame) : 0;
  };

  const hide = () => {
    on = false;
    tag.classList.remove('on');
  };

  document.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType !== 'mouse') return;
      const target = (event.target as Element | null)?.closest?.<HTMLElement>('[data-cursor]');
      if (!target) {
        hide();
        return;
      }
      const text = target.dataset.cursor ?? '';
      if (tag.textContent !== text) tag.textContent = text;
      const width = tag.offsetWidth;
      tx = Math.min(event.clientX + 14, window.innerWidth - width - 8);
      ty = Math.min(event.clientY + 18, window.innerHeight - 28);
      if (!on) {
        x = tx;
        y = ty;
      }
      on = true;
      tag.classList.add('on');
      if (!raf) raf = requestAnimationFrame(frame);
    },
    { passive: true },
  );
  // What is under the pointer changes on scroll and on page swaps without any pointer event.
  document.addEventListener('scroll', hide, { passive: true });
  document.addEventListener('astro:before-swap', hide);
  document.documentElement.addEventListener('pointerleave', hide);
}

const GLYPHS = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789_./';
const running = new WeakMap<HTMLElement, number>();

function scramble(el: HTMLElement) {
  const final = el.dataset.text ?? (el.dataset.text = el.textContent ?? '');
  window.clearInterval(running.get(el));
  let step = 0;
  const window_ = 5;
  const id = window.setInterval(() => {
    step++;
    el.textContent = [...final].map((ch, i) => (ch !== ' ' && i < step && i >= step - window_ ? GLYPHS[(Math.random() * GLYPHS.length) | 0] : ch)).join('');
    if (step >= final.length + window_) {
      window.clearInterval(id);
      el.textContent = final;
    }
  }, 30);
  running.set(el, id);
}

export function initScramble() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const onOver = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return;
    const tile = (event.target as Element | null)?.closest?.<HTMLElement>('.tile');
    if (!tile || (event.relatedTarget instanceof Node && tile.contains(event.relatedTarget))) return;
    const name = tile.querySelector<HTMLElement>('.cap-name');
    if (name) scramble(name);
  };
  document.addEventListener('pointerover', onOver, { passive: true });
  return () => document.removeEventListener('pointerover', onOver);
}
