// Gutter trail: fills the spine line as the page scrolls and lights the burrow markers.
// Active only at >= 1100px. Full line and all markers lit under reduced motion or at the page bottom.

export function initTrail(lenis = null) {
  const root = document.querySelector('[data-trail-root]');
  const trail = root?.querySelector('.trail');
  if (!root || !trail) return;

  const markers = [...root.querySelectorAll('.burrow')];
  const desktop = window.matchMedia('(min-width: 1100px)');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  let rootTop = 0;
  let height = 0;
  let stops = [];
  let ticking = false;
  const cssDriven = CSS.supports('animation-timeline: view()');

  const measure = () => {
    const r = root.getBoundingClientRect();
    rootTop = r.top + window.scrollY;
    height = root.offsetHeight;
    trail.style.setProperty('--trail-h', height + 'px');
    stops = markers.map((m) => {
      const b = m.getBoundingClientRect();
      return b.top + window.scrollY + b.height / 2 - rootTop;
    });
  };

  const update = () => {
    ticking = false;
    if (!desktop.matches) return;

    const scrollY = window.scrollY;
    const atBottom =
      scrollY + window.innerHeight >=
      document.documentElement.scrollHeight - 2;
    const y =
      (reduce.matches && !document.documentElement.classList.contains('force-motion')) || atBottom
        ? height
        : Math.min(
            Math.max(scrollY + window.innerHeight * 0.55 - rootTop, 0),
            height
          );

    // Fallback for browsers without scroll-driven animations; otherwise CSS moves the line.
    if (!cssDriven) trail.style.setProperty('--p', height ? (y / height).toFixed(4) : '0');
    markers.forEach((m, i) => m.classList.toggle('is-lit', y >= stops[i]));
  };

  const schedule = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  };

  const refresh = () => {
    measure();
    schedule();
  };

  refresh();
  if (lenis) lenis.on('scroll', schedule);
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', refresh);
  new ResizeObserver(refresh).observe(root);
  desktop.addEventListener('change', refresh);
  document.fonts?.ready?.then(refresh);
}
