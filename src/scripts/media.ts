// Video tiles: fetch a clip shortly before it scrolls into view, play only while visible,
// and draw a thin playhead along the tile's bottom edge.

export function initMedia() {
  const videos = [...document.querySelectorAll<HTMLVideoElement>('.tile video[data-src]')];
  if (!videos.length) return;

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const inView = new Set<HTMLVideoElement>();
  const playing = new Set<HTMLVideoElement>();
  let raf = 0;
  let covered = false; // true while the lightbox is open over the page

  const drawPlayheads = () => {
    for (const video of playing) {
      const bar = video.parentElement?.querySelector<HTMLElement>('.playhead');
      if (bar && video.duration) bar.style.transform = `scaleX(${(video.currentTime / video.duration).toFixed(4)})`;
    }
    raf = playing.size ? requestAnimationFrame(drawPlayheads) : 0;
  };

  const load = (video: HTMLVideoElement) => {
    if (!video.getAttribute('src') && video.dataset.src) {
      video.src = video.dataset.src;
      video.preload = 'auto';
    }
  };

  const play = (video: HTMLVideoElement) => {
    if (still || covered) return;
    load(video);
    video
      .play()
      .then(() => {
        playing.add(video);
        if (!raf) raf = requestAnimationFrame(drawPlayheads);
      })
      .catch(() => {
        /* autoplay refused: the poster stays, and the clip still plays in the viewer */
      });
  };

  const pause = (video: HTMLVideoElement) => {
    video.pause();
    playing.delete(video);
  };

  const near = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        load(entry.target as HTMLVideoElement);
        near.unobserve(entry.target);
      }
    },
    { rootMargin: '700px 0px' },
  );

  const visible = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const video = entry.target as HTMLVideoElement;
        if (entry.isIntersecting) {
          inView.add(video);
          play(video);
        } else {
          inView.delete(video);
          pause(video);
        }
      }
    },
    { threshold: 0.2 },
  );

  videos.forEach((video) => {
    near.observe(video);
    visible.observe(video);
  });

  const onViewer = (event: Event) => {
    covered = (event as CustomEvent<boolean>).detail;
    if (covered) videos.forEach(pause);
    else inView.forEach(play);
  };
  document.addEventListener('viewer:toggle', onViewer);

  return () => {
    near.disconnect();
    visible.disconnect();
    cancelAnimationFrame(raf);
    document.removeEventListener('viewer:toggle', onViewer);
    videos.forEach((video) => video.pause());
  };
}
