// Pinned scroll scene for the mod section (spec sections 2, 8 and 11.1).
// Scroll progress picks the step. Shot steps show in-world screenshots,
// GUI steps show the interactive window from ./gui/gui.js.
import { createGui } from './gui/gui.js';

const PIN_QUERY = new URLSearchParams(location.search).has('motion')
  ? '(min-width: 1100px)'
  : '(min-width: 1100px) and (prefers-reduced-motion: no-preference)';
const COMPACT_MAX_W = 640;
const COMPACT_FIT = 1.4;
const COMPACT_H = 460;
const GUI_W = 676;
const GUI_H = 380;
const FIT_MIN = 0.75;
const FIT_MAX = 2;
const GAP = 16;
// Sticky padding (2 x 1.25rem / 1rem, about 36px) plus the gaps between the blocks.
const PIN_CHROME = 84;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export function initTour(lenis) {
  const tour = document.querySelector('[data-tour]');
  const frame = document.getElementById('tour-stage');
  const guiEl = document.getElementById('gui');
  if (!tour || !frame || !guiEl) return;

  const sticky = frame.parentElement;
  const stepBar = tour.querySelector('.tour__steps');
  const progress = tour.querySelector('.tour__progress');
  const note = tour.querySelector('.tour__note');
  const shotNote = tour.querySelector('.tour__shot-note');

  // Captions line up with the step buttons by index. Only visible steps count.
  const allBtns = [...tour.querySelectorAll('.tour__btn')];
  const allTexts = [...tour.querySelectorAll('.tour__text')];
  const steps = allBtns
    .map((btn, k) => ({ btn, text: allTexts[k] }))
    .filter(({ btn }) => !btn.hidden);
  if (!steps.length) return;

  const btns = steps.map((s) => s.btn);
  const texts = steps.map((s) => s.text).filter(Boolean);
  const visibleShots = btns.filter((b) => b.dataset.kind === 'shot').map((b) => b.dataset.shot);
  const shots = [...tour.querySelectorAll('img.tour__shot')].filter((img) =>
    visibleShots.includes(img.dataset.shot),
  );

  // Show what exists. Shots without a file stay hidden, the GUI replaces the fallback list.
  if (shots.length) {
    shots.forEach((img) => { img.hidden = false; });
    frame.classList.add('has-shots');
  }
  texts.forEach((t) => { t.hidden = false; });
  tour.querySelector('.gui-fallback')?.remove();
  guiEl.hidden = false;

  const gui = createGui(guiEl, {
    onNavigate: (screen) => {
      const i = btns.findIndex((b) => b.dataset.screen === screen);
      if (i >= 0) select(i, { fromGui: true });
    },
  });

  // starts[i] = scroll offset of step i in viewport heights (sum of the weights before it).
  const starts = [];
  let sumWeights = 0;
  for (const b of btns) {
    starts.push(sumWeights);
    sumWeights += Number(b.dataset.weight) || 0;
  }

  const pinMq = window.matchMedia(PIN_QUERY);
  let active = 0;
  let pinned = false;
  let header = 64;
  let tourTop = 0;
  let frameRaf = 0;

  // Height of an element even while it is hidden.
  function measureHeight(el) {
    if (!el) return 0;
    const was = el.hidden;
    el.hidden = false;
    const h = el.offsetHeight;
    el.hidden = was;
    return h;
  }

  // Captions swap, so reserve the height of the tallest one.
  function tallestCaption() {
    let max = 0;
    texts.forEach((t) => {
      const was = t.classList.contains('is-active');
      t.classList.add('is-active');
      max = Math.max(max, t.offsetHeight);
      t.classList.toggle('is-active', was);
    });
    return max;
  }

  function layout() {
    pinned = pinMq.matches;
    tour.classList.toggle('is-pinned', pinned);
    header = document.querySelector('.site-header')?.offsetHeight || 64;
    const vh = window.innerHeight;
    const w = sticky.clientWidth;

    let frameW;
    let frameH;
    if (!pinned && w < COMPACT_MAX_W) {
      gui.setLayout({ fit: COMPACT_FIT, compact: true, width: w / COMPACT_FIT, height: COMPACT_H });
      frameW = w;
      frameH = COMPACT_H * COMPACT_FIT;
    } else {
      let fit = w / GUI_W;
      if (pinned) {
        const shotsH = shots.length ? measureHeight(shotNote) + GAP : 0;
        const availH =
          vh -
          header -
          stepBar.offsetHeight -
          progress.offsetHeight -
          tallestCaption() -
          note.offsetHeight -
          shotsH -
          PIN_CHROME;
        fit = Math.min(fit, availH / GUI_H);
      }
      fit = clamp(fit, FIT_MIN, FIT_MAX);
      gui.setLayout({ fit, compact: false });
      frameW = GUI_W * fit;
      frameH = GUI_H * fit;
    }

    frame.style.setProperty('--frame-w', `${frameW}px`);
    frame.style.setProperty('--frame-h', `${frameH}px`);
    tour.style.height = pinned ? `${vh - header + sumWeights * vh}px` : '';
    tourTop = tour.getBoundingClientRect().top + window.scrollY;
    onScroll();
  }

  function onScroll() {
    if (!pinned) return;
    const vh = window.innerHeight;
    const total = sumWeights * vh;
    const p = clamp(window.scrollY - (tourTop - header), 0, total);
    tour.style.setProperty('--p', total ? String(p / total) : '0');

    let i = 0;
    starts.forEach((s, k) => {
      if (s * vh <= p) i = k;
    });
    if (i !== active) activate(i);
  }

  function requestScroll() {
    if (frameRaf) return;
    frameRaf = requestAnimationFrame(() => {
      frameRaf = 0;
      onScroll();
    });
  }

  function activate(i, { fromGui = false } = {}) {
    active = i;
    const kind = btns[i].dataset.kind;

    btns.forEach((b, k) => {
      if (k === i) b.setAttribute('aria-current', 'step');
      else b.removeAttribute('aria-current');
    });
    texts.forEach((t, k) => t.classList.toggle('is-active', k === i));

    let backdrop = null;
    if (kind === 'shot') {
      const name = btns[i].dataset.shot;
      shots.forEach((img) => {
        img.classList.toggle('is-shown', img.dataset.shot === name);
        img.classList.remove('is-backdrop');
      });
      guiEl.hidden = true;
    } else {
      // A GUI step keeps the last shot before it as a blurred backdrop.
      for (let k = i - 1; k >= 0; k--) {
        if (btns[k].dataset.kind === 'shot') {
          backdrop = btns[k].dataset.shot;
          break;
        }
      }
      shots.forEach((img) => {
        img.classList.remove('is-shown');
        img.classList.toggle('is-backdrop', img.dataset.shot === backdrop);
      });
      guiEl.hidden = false;
      if (!fromGui) gui.open(btns[i].dataset.screen);
    }

    if (shotNote) shotNote.hidden = !(kind === 'shot' || backdrop !== null);
  }

  function select(i, opts = {}) {
    if (!pinned) {
      activate(i, opts);
      return;
    }
    const y = tourTop - header + starts[i] * window.innerHeight + 2;
    if (lenis) lenis.scrollTo(y, { duration: 1.0 });
    else window.scrollTo({ top: y, behavior: 'smooth' });
    if (opts.fromGui) activate(i, opts);
  }

  btns.forEach((b, i) => b.addEventListener('click', () => select(i)));

  window.addEventListener('scroll', requestScroll, { passive: true });
  window.addEventListener('resize', () => layout());
  pinMq.addEventListener('change', () => layout());
  new ResizeObserver(() => layout()).observe(sticky);
  document.fonts?.ready.then(() => layout());

  // Start the first GUI step when the frame comes into view, so the window animation plays there.
  const io = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      activate(active);
    },
    { threshold: 0.25 },
  );
  io.observe(frame);

  layout();
}
