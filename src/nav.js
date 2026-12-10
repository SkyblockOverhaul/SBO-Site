// Header state, anchor scrolling, active section link and mobile menu.
// `lenis` is a Lenis instance, or null when reduced motion is requested.

export function initNav(lenis) {
  const header = document.querySelector('.site-header');
  if (!header) return;

  const toggle = header.querySelector('.nav__toggle');
  const links = [...document.querySelectorAll('.nav__link')];
  const isOpen = () => header.classList.contains('is-open');

  // 1. Header state.
  const updateHeader = () => {
    header.classList.toggle('is-scrolled', window.scrollY > 8);
  };
  window.addEventListener('scroll', updateHeader, { passive: true });
  updateHeader();

  // 4. Mobile menu.
  const setOpen = (open) => {
    header.classList.toggle('is-open', open);
    if (toggle) {
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    }
    if (lenis) {
      if (open) lenis.stop();
      else lenis.start();
    } else {
      document.documentElement.style.overflow = open ? 'hidden' : '';
    }
  };

  if (toggle) {
    toggle.addEventListener('click', () => setOpen(!isOpen()));
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen()) {
      setOpen(false);
      if (toggle) toggle.focus();
    }
  });

  const desktopMq = window.matchMedia('(min-width: 860px)');
  desktopMq.addEventListener('change', (e) => {
    if (e.matches) setOpen(false);
  });

  // 2. Anchor clicks.
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || a.classList.contains('skip-link')) return;

    const id = a.getAttribute('href').slice(1);
    const target = document.getElementById(id);
    if (!target) return;

    e.preventDefault();
    setOpen(false);

    if (lenis) {
      const offset = -(header.offsetHeight + 16);
      lenis.scrollTo(target, { offset, duration: 1.1 });
    } else {
      target.scrollIntoView({ block: 'start' });
    }

    history.pushState(null, '', '#' + id);
    target.focus({ preventScroll: true });
  });

  // 3. Active section.
  const sectionIds = ['top', 'mod', 'team', 'source', 'support'];
  const sections = sectionIds
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  if (sections.length && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const current = '#' + entry.target.id;
          links.forEach((link) => {
            if (link.getAttribute('href') === current && current !== '#top') {
              link.setAttribute('aria-current', 'true');
            } else {
              link.removeAttribute('aria-current');
            }
          });
        });
      },
      { rootMargin: '-40% 0px -55% 0px' }
    );
    sections.forEach((section) => observer.observe(section));
  }
}
