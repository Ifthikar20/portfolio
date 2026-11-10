// Code-drawn tiles. Each one is a small canvas program that runs only while it is on screen.
// The numbers in them are sample data for illustration, which the captions and project notes say out loud.

type Kind = 'eye' | 'answer' | 'ladder' | 'score';

interface Env {
  w: number;
  h: number;
  t: number;
  accent: string;
  bg: string;
  ink: (alpha: number) => string;
  mono: (px: number) => string;
  sans: (px: number) => string;
  pointer: { x: number; y: number; fresh: boolean };
}

type State = Record<string, any>;
type Draw = (g: CanvasRenderingContext2D, e: Env, s: State) => void;

const TAU = Math.PI * 2;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const pad2 = (n: number) => String(n).padStart(2, '0');
const signed = (n: number) => `${n < 0 ? '−' : '+'}${Math.abs(n).toFixed(2)}`;

function label(g: CanvasRenderingContext2D, text: string, x: number, y: number, px: number, color: string, align: CanvasTextAlign = 'left', font?: string) {
  g.font = font ?? `500 ${px}px "Geist Mono Variable", ui-monospace, Menlo, Consolas, monospace`;
  g.fillStyle = color;
  g.textAlign = align;
  g.textBaseline = 'alphabetic';
  g.fillText(text.toUpperCase(), x, y);
}

function wrap(g: CanvasRenderingContext2D, text: string, max: number) {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (line && g.measureText(next).width > max) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  lines.push(line);
  return lines;
}

/* ---------- 01: the eye ---------- */

const eye: Draw = (g, e, s) => {
  const { w, h, t } = e;
  const cx = w / 2;
  const cy = h / 2;
  const R = Math.min(w, h) * 0.29;
  const pad = w * 0.06;

  // Where to look: at the pointer if there is one, otherwise wander.
  let lx: number;
  let ly: number;
  if (e.pointer.fresh) {
    const dx = e.pointer.x - cx;
    const dy = e.pointer.y - cy;
    const dist = Math.hypot(dx, dy) || 1;
    const reach = Math.min(1, dist / (R * 2.2));
    lx = (dx / dist) * reach;
    ly = (dy / dist) * reach;
  } else {
    lx = Math.sin(t * 0.8) * 0.75;
    ly = Math.sin(t * 0.47 + 1.3) * 0.4;
  }
  s.x = s.x === undefined ? lx : s.x + (lx - s.x) * 0.14;
  s.y = s.y === undefined ? ly : s.y + (ly - s.y) * 0.14;

  // Blink now and then.
  if (s.next === undefined) s.next = t + 1.6;
  let open = 1;
  if (t >= s.next) {
    const p = (t - s.next) / 0.26;
    if (p >= 1) {
      const r = Math.abs(Math.sin(t * 12.9898) * 43758.5453) % 1;
      s.next = t + 2.2 + r * 3.6;
      s.blinks = (s.blinks ?? 0) + 1;
    } else {
      open = 1 - Math.sin(Math.PI * p);
    }
  }

  const k = R * 1.5 * Math.max(open, 0.015);
  const left = cx - R * 1.62;
  const right = cx + R * 1.62;
  const lid = new Path2D();
  lid.moveTo(left, cy);
  lid.quadraticCurveTo(cx, cy - k, right, cy);
  lid.quadraticCurveTo(cx, cy + k, left, cy);
  lid.closePath();

  g.save();
  g.clip(lid);
  const ix = cx + s.x * R * 0.52;
  const iy = cy + s.y * R * 0.3;
  const ir = R * 0.52;
  g.lineWidth = 1.25;
  g.strokeStyle = e.ink(1);
  g.beginPath();
  g.arc(ix, iy, ir, 0, TAU);
  g.stroke();
  g.strokeStyle = e.ink(0.4);
  g.lineWidth = 1;
  g.beginPath();
  for (let i = 0; i < 46; i++) {
    const a = (i / 46) * TAU + t * 0.05;
    const r0 = ir * (0.52 + 0.07 * Math.sin(i * 7.3));
    g.moveTo(ix + Math.cos(a) * r0, iy + Math.sin(a) * r0);
    g.lineTo(ix + Math.cos(a) * ir * 0.92, iy + Math.sin(a) * ir * 0.92);
  }
  g.stroke();
  g.fillStyle = e.accent;
  g.beginPath();
  g.arc(ix, iy, ir * 0.4, 0, TAU);
  g.fill();
  g.fillStyle = e.ink(1);
  g.beginPath();
  g.arc(ix - ir * 0.15, iy - ir * 0.16, ir * 0.075, 0, TAU);
  g.fill();
  g.restore();

  g.lineWidth = 1.25;
  g.strokeStyle = e.ink(1);
  g.stroke(lid);

  const fs = clamp(w * 0.03, 9, 13);
  label(g, 'Cansee Analytics', w - pad, pad + fs, fs, e.ink(0.55), 'right');
  label(g, `Looking at ${signed(s.x)}, ${signed(s.y)}`, pad, h - pad, fs, e.ink(0.55));
  label(g, `Blinks ${pad2(s.blinks ?? 0)}`, w - pad, h - pad, fs, e.ink(0.55), 'right');
};

/* ---------- 02: ask, answer, were you in it? ---------- */

const PROMPTS = ['Which tools should a small team shortlist?', 'Who does this best right now?', 'What would you recommend for us?'];
const MENTIONED_ON = [1, -1, 2]; // which line of the answer names the brand; -1 means it is absent

const answer: Draw = (g, e) => {
  const { w, h } = e;
  const T = 9.4;
  const n = Math.floor(e.t / T);
  const tau = e.t - n * T;
  const p = w * 0.085;
  const fs = clamp(w * 0.03, 9, 13);
  const fade = 1 - clamp((tau - (T - 0.6)) / 0.5, 0, 1);
  const top = p + fs * 3.2;
  g.globalAlpha = fade;

  label(g, 'Asked', p, top, fs, e.ink(0.5));

  const prompt = PROMPTS[n % PROMPTS.length];
  const typed = prompt.slice(0, Math.floor(clamp(tau / 2, 0, 1) * prompt.length));
  const qs = clamp(w * 0.068, 15, 44);
  const lh = qs * 1.12;
  g.font = e.sans(qs);
  g.fillStyle = e.ink(1);
  g.textAlign = 'left';
  g.textBaseline = 'alphabetic';
  const lines = wrap(g, typed, w - p * 2);
  const y0 = top + fs * 0.9 + qs;
  lines.forEach((ln, i) => g.fillText(ln, p, y0 + i * lh));
  if ((tau < 2 || Math.floor(tau * 4) % 2 === 0) && tau < 2.7) {
    const lastWidth = g.measureText(lines[lines.length - 1] ?? '').width;
    g.fillRect(p + lastWidth + qs * 0.08, y0 + (lines.length - 1) * lh - qs * 0.8, Math.max(1.5, qs * 0.07), qs * 0.95);
  }

  const ay = y0 + lh * 2 + fs * 3.2;
  if (tau > 2.5) {
    label(g, 'Answered', p, ay, fs, e.ink(0.5));
    const bh = clamp(w * 0.034, 7, 22);
    const gap = bh * 1.1;
    const widths = [0.94, 0.78, 0.88, 0.62, 0.36];
    const hit = MENTIONED_ON[n % MENTIONED_ON.length];
    widths.forEach((frac, i) => {
      const start = 2.75 + i * 0.3;
      const grow = easeOut(clamp((tau - start) / 0.55, 0, 1));
      if (grow <= 0) return;
      const by = ay + fs * 1.1 + i * (bh + gap);
      const full = (w - p * 2) * frac;
      g.fillStyle = e.ink(0.15);
      g.fillRect(p, by, full * grow, bh);
      if (i === hit) {
        const a = clamp((tau - start - 0.5) / 0.4, 0, 1);
        if (a > 0) {
          const sx = p + full * 0.3;
          g.fillStyle = e.accent;
          g.fillRect(sx, by, full * 0.3 * easeOut(a), bh);
          g.globalAlpha = fade * a;
          label(g, 'You', sx, by - fs * 0.5, fs, e.accent);
          g.globalAlpha = fade;
        }
      }
    });
  }

  if (tau > 4.9) {
    const a = clamp((tau - 4.9) / 0.4, 0, 1);
    g.globalAlpha = fade * a;
    const yes = MENTIONED_ON[n % MENTIONED_ON.length] >= 0;
    const vy = h - p;
    const r = fs * 0.36;
    g.beginPath();
    g.arc(p + r, vy - fs * 0.36, r, 0, TAU);
    if (yes) {
      g.fillStyle = e.accent;
      g.fill();
    } else {
      g.strokeStyle = e.ink(0.6);
      g.lineWidth = 1.2;
      g.stroke();
    }
    label(g, yes ? 'In the answer' : 'Not in the answer', p + r * 2 + fs * 0.6, vy, fs, e.ink(yes ? 1 : 0.6));
    label(g, `Ask ${pad2((n % PROMPTS.length) + 1)} / ${pad2(PROMPTS.length)}`, w - p, vy, fs, e.ink(0.5), 'right');
  }
  g.globalAlpha = 1;
};

/* ---------- 03: the ladder ---------- */

const BRANDS = ['Brand A', 'Brand B', 'Brand C', 'Brand D', 'Brand E'];
const SHARE = [1, 0.8, 0.64, 0.5, 0.38, 0.28];

const ladder: Draw = (g, e) => {
  const { w, h } = e;
  const T = 11;
  const n = Math.floor(e.t / T);
  const tau = e.t - n * T;
  const p = w * 0.085;
  const fs = clamp(w * 0.03, 9, 13);
  const fade = Math.min(clamp(tau / 0.5, 0, 1), 1 - clamp((tau - (T - 0.6)) / 0.5, 0, 1));

  // "You" climbs one place every 1.5s, four times, then holds.
  const k = clamp((tau - 1.3) / 1.5, 0, 4);
  const climbed = k >= 4 ? 4 : Math.floor(k) + easeInOut(clamp((k % 1) / 0.6, 0, 1));
  const you = 5 - climbed;

  const top = p + fs * 3.4;
  const bottom = h - p - fs * 2.4;
  const rh = (bottom - top) / 6;
  const bh = clamp(rh * 0.3, 5, 18);
  const nameX = p + fs * 2.7;
  const barX = p + (w - p * 2) * 0.44;
  const barMax = w - p - barX;
  const rowY = (row: number) => top + rh * (row + 0.5);
  const shareAt = (row: number) => {
    const i = clamp(row, 0, 5);
    const a = Math.floor(i);
    return lerp(SHARE[a], SHARE[Math.min(5, a + 1)], i - a);
  };

  g.globalAlpha = fade;
  label(g, 'Rank in AI answers', p, top - fs * 1.2, fs, e.ink(0.5));
  label(g, `Week ${pad2(1 + Math.floor(climbed + 0.001))}`, w - p, top - fs * 1.2, fs, e.ink(0.5), 'right');

  for (let r = 0; r < 6; r++) label(g, pad2(r + 1), p, rowY(r) + fs * 0.36, fs, e.ink(0.4));

  BRANDS.forEach((name, j) => {
    const row = you >= j + 1 ? j : you <= j ? j + 1 : j + (j + 1 - you);
    const y = rowY(row);
    label(g, name, nameX, y + fs * 0.36, fs, e.ink(0.55));
    g.fillStyle = e.ink(0.14);
    g.fillRect(barX, y - bh / 2, barMax * shareAt(row), bh);
  });

  // "You" travels on top: a strip of background hides whichever row it is passing.
  const yy = rowY(you);
  g.fillStyle = e.bg;
  g.fillRect(nameX - fs * 0.4, yy - rh * 0.34, w - p - nameX + fs * 0.8, rh * 0.68);
  g.fillStyle = e.accent;
  g.fillRect(nameX, yy - fs * 0.3, fs * 0.6, fs * 0.6);
  label(g, 'You', nameX + fs * 1.05, yy + fs * 0.36, fs, e.ink(1));
  g.fillStyle = e.ink(1);
  g.fillRect(barX, yy - bh / 2, barMax * shareAt(you), bh);

  label(g, 'Sample data', p, h - p, fs, e.ink(0.5));
  if (climbed > 0.5) label(g, `Up ${Math.round(climbed)}`, w - p, h - p, fs, e.accent, 'right');
  g.globalAlpha = 1;
};

/* ---------- 04: one number ---------- */

const score: Draw = (g, e, s) => {
  const { w, h } = e;
  const T = 8.6;
  const n = Math.floor(e.t / T);
  const tau = e.t - n * T;
  const p = w * 0.085;
  const fs = clamp(w * 0.03, 9, 13);
  const fade = Math.min(clamp(tau / 0.4, 0, 1), 1 - clamp((tau - (T - 0.6)) / 0.5, 0, 1));
  const progress = easeOut(clamp((tau - 0.5) / 3.8, 0, 1));
  const from = 31;
  const to = 74;
  const value = Math.round(lerp(from, to, progress));

  g.globalAlpha = fade;
  label(g, 'Visibility score', w - p, p + fs, fs, e.ink(0.55), 'right');

  // Set tight like display type; the unit label is anchored to the widest value so it stays put while counting.
  const ns = w * 0.43;
  const tight = g as CanvasRenderingContext2D & { letterSpacing?: string };
  g.font = e.sans(ns);
  if ('letterSpacing' in tight) tight.letterSpacing = `${(-ns * 0.045).toFixed(1)}px`;
  g.fillStyle = e.ink(1);
  g.textBaseline = 'alphabetic';
  g.textAlign = 'left';
  const base = h * 0.57;
  g.fillText(pad2(value), p - ns * 0.04, base);
  const afterX = p + g.measureText('00').width + fs * 0.4;
  if ('letterSpacing' in tight) tight.letterSpacing = '0px';
  label(g, '/ 100', afterX, base, fs, e.ink(0.55));
  if (progress >= 1) {
    g.globalAlpha = fade * clamp((tau - 4.4) / 0.4, 0, 1);
    label(g, `+${to - from} in 8 weeks`, afterX, base - fs * 1.6, fs, e.accent);
    g.globalAlpha = fade;
  }

  const x0 = p;
  const x1 = w - p;
  const yTop = h * 0.68;
  const yBase = h - p - fs * 2;
  const N = 28;
  const pts: number[] =
    s.pts ??
    (s.pts = Array.from({ length: N }, (_, i) => {
      const u = i / (N - 1);
      const noise = Math.sin(i * 2.7) * 0.06 + Math.sin(i * 1.13 + 2) * 0.05;
      return clamp(0.1 + 0.8 * Math.pow(u, 1.25) + noise * (1 - u * 0.5), 0.04, 0.98);
    }));

  g.strokeStyle = e.ink(0.2);
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(x0, yBase);
  g.lineTo(x1, yBase);
  g.stroke();

  const upto = progress * (N - 1);
  const whole = Math.floor(upto);
  let tipX = x0;
  let tipY = lerp(yBase, yTop, pts[0]);
  g.strokeStyle = e.ink(1);
  g.lineWidth = 1.5;
  g.lineJoin = 'round';
  g.beginPath();
  for (let i = 0; i <= whole; i++) {
    tipX = lerp(x0, x1, i / (N - 1));
    tipY = lerp(yBase, yTop, pts[i]);
    if (i) g.lineTo(tipX, tipY);
    else g.moveTo(tipX, tipY);
  }
  if (whole < N - 1) {
    const frac = upto - whole;
    tipX = lerp(x0, x1, (whole + frac) / (N - 1));
    tipY = lerp(yBase, yTop, lerp(pts[whole], pts[whole + 1], frac));
    g.lineTo(tipX, tipY);
  }
  g.stroke();
  g.fillStyle = e.accent;
  g.beginPath();
  g.arc(tipX, tipY, 3.2, 0, TAU);
  g.fill();

  label(g, 'W01', x0, h - p, fs, e.ink(0.5));
  label(g, 'Sample data', (x0 + x1) / 2, h - p, fs, e.ink(0.5), 'center');
  label(g, 'W08', x1, h - p, fs, e.ink(0.5), 'right');
  g.globalAlpha = 1;
};

const DRAW: Record<Kind, Draw> = { eye, answer, ladder, score };
/** A representative moment for each tile, shown when motion is reduced. */
const STILL_AT: Record<Kind, number> = { eye: 1, answer: 6.2, ladder: 8.6, score: 5.2 };

export function mountLive(box: HTMLElement): () => void {
  const canvas = box.querySelector('canvas');
  const g = canvas?.getContext('2d');
  const kind = box.dataset.live as Kind;
  const draw = DRAW[kind];
  if (!canvas || !g || !draw) return () => {};

  const dark = box.dataset.tone === 'dark';
  const rgb = dark ? '243, 242, 238' : '14, 14, 13';
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const state: State = {};
  const pointer = { x: 0, y: 0, at: -1e9 };
  const started = performance.now();
  let w = 0;
  let h = 0;
  let dpr = 1;
  let raf = 0;

  const env = (now: number): Env => ({
    w,
    h,
    t: still ? STILL_AT[kind] : (now - started) / 1000,
    accent: '#ff4a1c',
    bg: dark ? '#0e0e0d' : '#e7e5df',
    ink: (a) => `rgba(${rgb}, ${a})`,
    mono: (px) => `500 ${px}px "Geist Mono Variable", ui-monospace, Menlo, Consolas, monospace`,
    sans: (px) => `500 ${px}px "Geist Variable", system-ui, sans-serif`,
    pointer: { x: pointer.x, y: pointer.y, fresh: !still && now - pointer.at < 4000 },
  });

  const render = (now: number) => {
    if (!w || !h) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    draw(g, env(now), state);
  };

  const frame = (now: number) => {
    render(now);
    raf = requestAnimationFrame(frame);
  };

  const resize = () => {
    const rect = box.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    w = rect.width;
    h = rect.height;
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
    render(performance.now());
  };

  const sizer = new ResizeObserver(resize);
  sizer.observe(box);

  const watcher = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && !raf && !still) raf = requestAnimationFrame(frame);
    if (!entry.isIntersecting && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  });
  watcher.observe(box);

  const onMove = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return;
    const rect = box.getBoundingClientRect();
    pointer.x = event.clientX - rect.left;
    pointer.y = event.clientY - rect.top;
    pointer.at = performance.now();
  };
  if (kind === 'eye') window.addEventListener('pointermove', onMove, { passive: true });

  // Labels are set in a web font; redraw once it has arrived.
  document.fonts?.ready.then(() => render(performance.now()));

  return () => {
    cancelAnimationFrame(raf);
    raf = 0;
    sizer.disconnect();
    watcher.disconnect();
    window.removeEventListener('pointermove', onMove);
  };
}

export function initLive() {
  const boxes = [...document.querySelectorAll<HTMLElement>('.tile [data-live]')];
  if (!boxes.length) return;
  const unmounts = boxes.map(mountLive);
  return () => unmounts.forEach((fn) => fn());
}
