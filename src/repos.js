const API = 'https://api.github.com/orgs/SkyblockOverhaul/repos?type=public&per_page=100&sort=pushed';
const FALLBACK = '/repos.json';
const KEY = 'sbo:repos:v1';
const TTL = 3600000;
const NO_DESC = 'No description yet.';
const SVG_NS = 'http://www.w3.org/2000/svg';
const STAR_POINTS = '8,1 10,6 15.5,6 11,9.5 12.8,15 8,11.7 3.2,15 5,9.5 0.5,6 6,6';
const RTF = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
const UNITS = [
  ['year', 31536000],
  ['month', 2592000],
  ['week', 604800],
  ['day', 86400],
  ['hour', 3600],
  ['minute', 60],
];

export function trimRepo(r) {
  return {
    name: r.name,
    description: r.description,
    html_url: r.html_url,
    language: r.language,
    stargazers_count: r.stargazers_count,
    pushed_at: r.pushed_at,
    archived: r.archived,
    fork: r.fork,
  };
}

export async function initRepos() {
  let activeList = null;
  try {
    const root = document.querySelector('[data-repos]');
    if (!root) return;
    activeList = root.querySelector('[data-repo-list="active"]');
    const archivedList = root.querySelector('[data-repo-list="archived"]');
    const archivedWrap = root.querySelector('[data-repo-archived]');

    let repos = readCache();

    if (!repos) {
      try {
        const res = await fetch(API, {
          headers: { Accept: 'application/vnd.github+json' },
          signal: AbortSignal.timeout?.(6000),
        });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data)) {
            repos = data.map(trimRepo);
            writeCache(repos);
          }
        }
      } catch {
        repos = null;
      }
    }

    if (!repos) {
      try {
        const res = await fetch(FALLBACK);
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data)) repos = data.map(trimRepo);
        }
      } catch {
        repos = null;
      }
    }

    if (!repos) {
      renderError(activeList);
      return;
    }

    const byPushed = (a, b) =>
      (Date.parse(b.pushed_at) || 0) - (Date.parse(a.pushed_at) || 0);
    const visible = repos.filter(r => !r.fork);
    const active = visible.filter(r => !r.archived).sort(byPushed);
    const archived = visible.filter(r => r.archived).sort(byPushed);

    if (activeList) {
      activeList.replaceChildren(...active.map(r => buildRow(r, false)));
      activeList.removeAttribute('aria-busy');
    }

    if (archived.length && archivedList && archivedWrap) {
      archivedList.replaceChildren(...archived.map(r => buildRow(r, true)));
      archivedWrap.hidden = false;
    }
  } catch {
    if (activeList) renderError(activeList);
  }
}

function readCache() {
  try {
    const cached = JSON.parse(sessionStorage.getItem(KEY));
    if (cached && Date.now() - cached.t < TTL && Array.isArray(cached.repos)) {
      return cached.repos;
    }
  } catch {
    // Storage unavailable or corrupt: fall through to fetch.
  }
  return null;
}

function writeCache(repos) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ t: Date.now(), repos }));
  } catch {
    // Storage unavailable: nothing to do.
  }
}

function h(tag, className) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  return node;
}

function starIcon() {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', 'repo__star');
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('width', '12');
  svg.setAttribute('height', '12');
  svg.setAttribute('aria-hidden', 'true');
  const poly = document.createElementNS(SVG_NS, 'polygon');
  poly.setAttribute('points', STAR_POINTS);
  svg.append(poly);
  return svg;
}

function fullDate(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

function relative(iso) {
  const diff = (new Date(iso) - Date.now()) / 1000;
  for (const [unit, secs] of UNITS) {
    if (Math.abs(diff) >= secs) return RTF.format(Math.round(diff / secs), unit);
  }
  return 'just now';
}

function buildRow(r, archived) {
  const li = h('li', archived ? 'repo repo--archived' : 'repo');

  const main = h('div', 'repo__main');
  const name = h('a', 'repo__name');
  name.href = r.html_url;
  name.textContent = r.name;
  const desc = h('p', 'repo__desc');
  desc.textContent = r.description || NO_DESC;
  main.append(name, desc);

  const lang = h('span', 'repo__lang');
  const srLang = h('span', 'sr-only');
  srLang.textContent = 'Language: ';
  lang.append(srLang, document.createTextNode(r.language || ''));

  const stars = h('span', 'repo__stars');
  const srStars = h('span', 'sr-only');
  srStars.textContent = ' stars';
  stars.append(starIcon(), document.createTextNode(String(r.stargazers_count ?? 0)), srStars);

  const time = h('time', 'repo__updated');
  if (r.pushed_at) time.dateTime = r.pushed_at;
  time.title = fullDate(r.pushed_at);
  time.textContent = relative(r.pushed_at);

  li.append(main, lang, stars, time);
  return li;
}

function renderError(activeList) {
  if (!activeList) return;
  const li = h('li', 'repo repo--status');
  li.append(document.createTextNode("Couldn't load the repository list. "));
  const link = h('a');
  link.href = 'https://github.com/SkyblockOverhaul';
  link.textContent = 'View them on GitHub';
  li.append(link);
  activeList.replaceChildren(li);
  activeList.removeAttribute('aria-busy');
}
