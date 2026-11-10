// Digital clocks ([data-clock]) tick for the life of the tab; analog dials ([data-analog]) run per page.

const formatters = new Map<string, Intl.DateTimeFormat>();

function formatter(tz: string) {
  let f = formatters.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
      ...(tz === 'local' ? {} : { timeZone: tz }),
    });
    formatters.set(tz, f);
  }
  return f;
}

function wallTime(tz: string, date: Date) {
  const parts = formatter(tz).formatToParts(date);
  const pick = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  return { h: pick('hour'), m: pick('minute'), s: pick('second') };
}

export function startClocks() {
  const tick = () => {
    const now = new Date();
    document.querySelectorAll<HTMLElement>('[data-clock]').forEach((el) => {
      const text = formatter(el.dataset.tz || 'local').format(now);
      if (el.textContent !== text) el.textContent = text;
    });
    window.setTimeout(tick, 1000 - (Date.now() % 1000) + 4);
  };
  tick();
}

function describeOffset(tz: string) {
  const now = new Date();
  const here = wallTime('local', now);
  const there = wallTime(tz, now);
  let diff = here.h * 60 + here.m - (there.h * 60 + there.m);
  if (diff > 720) diff -= 1440;
  if (diff < -720) diff += 1440;
  if (diff === 0) return 'Same time as Dallas.';
  const abs = Math.abs(diff);
  const hours = Math.floor(abs / 60);
  const mins = abs % 60;
  const amount = [hours ? `${hours} h` : '', mins ? `${mins} min` : ''].filter(Boolean).join(' ');
  return `${amount} ${diff > 0 ? 'ahead of' : 'behind'} Dallas.`;
}

export function initDials() {
  document.querySelectorAll<HTMLElement>('[data-offset]').forEach((el) => {
    el.textContent = describeOffset(el.dataset.tz || 'America/Chicago');
  });

  const dials = [...document.querySelectorAll<SVGElement>('[data-analog]')];
  if (!dials.length) return;

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let raf = 0;
  let stamp = -1;
  let cached: { h: number; m: number; s: number }[] = [];

  const frame = () => {
    const now = new Date();
    const second = Math.floor(now.getTime() / 1000);
    if (second !== stamp) {
      stamp = second;
      cached = dials.map((d) => wallTime(d.dataset.tz || 'local', now));
    }
    const ms = still ? 0 : now.getMilliseconds() / 1000;
    dials.forEach((dial, i) => {
      const { h, m, s } = cached[i];
      const sec = s + ms;
      const min = m + sec / 60;
      const hour = (h % 12) + min / 60;
      dial.style.setProperty('--s', `${(sec * 6).toFixed(2)}deg`);
      dial.style.setProperty('--m', `${(min * 6).toFixed(2)}deg`);
      dial.style.setProperty('--h', `${(hour * 30).toFixed(2)}deg`);
    });
    raf = requestAnimationFrame(frame);
  };
  frame();
  return () => cancelAnimationFrame(raf);
}
