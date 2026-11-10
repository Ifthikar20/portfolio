// Bit: a 13x14 pixel walker that crosses the bottom of the window as the page scrolls.
// Its position is the scroll progress, so it doubles as a (very small) progress bar.
// It blinks, glances at the cursor, dozes off at the end of a page, and has something to say when pressed.

const W = 13;
const H = 14;
const SIZE = 39; // CSS pixels: three per sprite pixel
const MARGIN = 16;

// Body only. Legs, eyes and the spark above the head are drawn per frame.
const BODY = [
  '.............',
  '.............',
  '.............',
  '...#######...',
  '..#########..',
  '.###########.',
  '.###########.',
  '.###########.',
  '.###########.',
  '.###########.',
  '.###########.',
  '..#########..',
];

const LINES = [
  'what should we build next?',
  'scroll, and i walk.',
  'ideas first. syntax later.',
  'the + beside a project opens its story.',
  'ship it.',
];

export function startBit() {
  const el = document.querySelector<HTMLElement>('.bit');
  const canvas = el?.querySelector('canvas');
  const bubble = el?.querySelector<HTMLElement>('.bit-say');
  const g = canvas?.getContext('2d');
  if (!el || !canvas || !bubble || !g) return;

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;

  let x = MARGIN;
  let target = MARGIN;
  let facing = 1;
  let walking = false;
  let step = 0;
  let lastStep = 0;
  let raf = 0;
  let blinkUntil = 0;
  let burstUntil = 0;
  let asleep = false;
  let idleSince = performance.now();
  let look = { dx: 0, dy: 0 };
  let line = 0;
  let sayTimer = 0;
  let drawn = '';

  const progress = () => {
    const max = root.scrollHeight - window.innerHeight;
    return max > 4 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
  };

  const retarget = () => {
    target = MARGIN + progress() * Math.max(0, window.innerWidth - SIZE - MARGIN * 2);
  };

  const draw = (now: number) => {
    const blinking = now < blinkUntil;
    const burst = now < burstUntil;
    const bob = walking && step % 2 ? -1 : 0;
    const ex = walking ? facing : look.dx;
    const ey = walking ? 0 : look.dy;
    const style = getComputedStyle(root);
    const ink = style.getPropertyValue('--ink').trim() || '#0e0e0d';
    const paper = style.getPropertyValue('--paper').trim() || '#f3f2ee';
    const accent = style.getPropertyValue('--accent').trim() || '#ff4a1c';

    // Skip identical frames.
    const key = [bob, ex, ey, blinking, burst, asleep, walking ? step % 2 : -1, ink].join('|');
    if (key === drawn) return;
    drawn = key;

    g.clearRect(0, 0, W, H);
    g.fillStyle = ink;
    BODY.forEach((row, r) => {
      const from = row.indexOf('#');
      if (from >= 0) g.fillRect(from, r + bob, row.lastIndexOf('#') - from + 1, 1);
    });
    const lifted = walking ? step % 2 : -1;
    g.fillRect(3, 12, 2, lifted === 0 ? 1 : 2);
    g.fillRect(8, 12, 2, lifted === 1 ? 1 : 2);

    g.fillStyle = paper;
    if (blinking || asleep) {
      g.fillRect(4 + ex, 7 + bob, 2, 1);
      g.fillRect(8 + ex, 7 + bob, 2, 1);
    } else {
      g.fillRect(4 + ex, 6 + ey + bob, 1, 2);
      g.fillRect(8 + ex, 6 + ey + bob, 1, 2);
    }

    if (!asleep) {
      g.fillStyle = accent;
      if (burst) {
        g.fillRect(6, 0, 1, 3);
        g.fillRect(5, 1, 3, 1);
      } else {
        g.fillRect(6, 1 + bob, 1, 1);
      }
    }
  };

  const frame = (now: number) => {
    const distance = target - x;
    walking = Math.abs(distance) > 0.75;
    if (walking) {
      x += still ? distance : distance * 0.12 + Math.sign(distance) * 0.25;
      if ((target - x) * distance < 0) x = target; // do not overshoot
      facing = distance > 0 ? 1 : -1;
      if (now - lastStep > 105) {
        step++;
        lastStep = now;
      }
      idleSince = now;
      asleep = false;
    } else {
      x = target;
    }
    el.style.setProperty('--x', `${x.toFixed(1)}px`);
    draw(now);
    raf = walking || now < burstUntil || now < blinkUntil ? requestAnimationFrame(frame) : 0;
    if (!raf) draw(now);
  };

  const kick = () => {
    if (!raf) raf = requestAnimationFrame(frame);
  };

  const say = (text: string, ms = 3600) => {
    bubble.textContent = text;
    const width = bubble.offsetWidth;
    const left = x + SIZE / 2 - width / 2;
    const shift = left < 8 ? 8 - left : left + width > window.innerWidth - 8 ? window.innerWidth - 8 - (left + width) : 0;
    bubble.style.setProperty('--shift', `${shift.toFixed(0)}px`);
    bubble.classList.add('on');
    window.clearTimeout(sayTimer);
    sayTimer = window.setTimeout(() => bubble.classList.remove('on'), ms);
  };

  // Idle life: blink every few seconds; doze if left alone at the end of a page.
  const idle = () => {
    const now = performance.now();
    if (!walking) {
      if (!asleep && progress() > 0.97 && now - idleSince > 6000) {
        asleep = true;
        say('z z z', 2200);
      } else if (!asleep) {
        blinkUntil = now + 150;
      }
      kick();
    }
    window.setTimeout(idle, 2400 + Math.random() * 3200);
  };

  const onScroll = () => {
    retarget();
    kick();
  };

  el.addEventListener('click', () => {
    const now = performance.now();
    asleep = false;
    idleSince = now;
    burstUntil = now + 650;
    if (!still) canvas.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-10px)' }, { transform: 'translateY(0)' }], { duration: 340, easing: 'cubic-bezier(0.3, 0, 0.3, 1)' });
    say(LINES[line++ % LINES.length]);
    kick();
  });

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  window.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType !== 'mouse' || walking || asleep) return;
      const cx = x + SIZE / 2;
      const dx = event.clientX - cx;
      const above = window.innerHeight - event.clientY;
      const next = { dx: Math.abs(dx) < 70 ? 0 : dx > 0 ? 1 : -1, dy: above > 140 && Math.abs(dx) < 160 ? -1 : 0 };
      if (next.dx !== look.dx || next.dy !== look.dy) {
        look = next;
        draw(performance.now());
      }
    },
    { passive: true },
  );
  // A new page starts at the top and may have a different theme.
  document.addEventListener('astro:page-load', () => {
    drawn = '';
    onScroll();
    draw(performance.now());
  });

  retarget();
  x = target;
  el.style.setProperty('--x', `${x.toFixed(1)}px`);
  draw(performance.now());
  window.setTimeout(idle, 2600);

  try {
    if (!sessionStorage.getItem('bit:met')) {
      sessionStorage.setItem('bit:met', '1');
      window.setTimeout(() => say('hi, i’m bit. i walk as you scroll.', 4600), 2400);
    }
  } catch {
    /* storage unavailable: skip the greeting */
  }
}
