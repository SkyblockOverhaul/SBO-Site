import 'lenis/dist/lenis.css';
import './gui/gui.css';
import Lenis from 'lenis';
import { initNav } from './nav.js';
import { initTour } from './tour.js';
import { initTrail } from './trail.js';
import { initRepos } from './repos.js';

// ?motion=1 ignores the OS reduced-motion setting (for testing on machines with animations turned off).
const forceMotion = new URLSearchParams(location.search).has('motion');
if (forceMotion) document.documentElement.classList.add('force-motion');
const reduce = !forceMotion && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const lenis = reduce ? null : new Lenis({ autoRaf: true, lerp: 0.12 });

initNav(lenis);
initTour(lenis);
initTrail(lenis);
initRepos();
