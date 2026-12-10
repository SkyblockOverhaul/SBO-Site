// Interactive engine for the SBO GUI demo: hub, settings and events screens.
// Markup follows the site spec (sections 6 and 7); CSS lives in gui.css.
// All DOM is built with createElement and textContent. The one exception is the
// SVG icon strings from ICONS, which are trusted data from data.js and are parsed through a <template>.

import {
  VERSION,
  SETTINGS_TITLE,
  CATEGORIES,
  THEME_BASE,
  SIZES,
  HUB,
  COMMANDS,
  CREDITS,
  EVENTS,
  ICONS,
  MC_COLORS,
} from './data.js';

const SCREENS = ['hub', 'settings', 'events'];
const SCROLLERS = '.cfg-categories, .cfg-body, .cfg-details-scroll, .ev-body, .hub-news-list, .hub-commands-list';
const CODE = new RegExp(`§([${MC_COLORS}r])`, 'i');
const REDUCED = '(prefers-reduced-motion: reduce)';
const HOVER = '(hover: hover)';
const ALL_TILES = [...HUB.main, ...HUB.tools];
const CATS = new Map(CATEGORIES.map((c) => [c.id, c]));

// ---------- module helpers (no state) ----------

// Element builder. Keys: text, class, style (object), true -> bare attribute, false/null/undefined skipped.
function h(tag, props = {}, ...kids) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (key === 'text') node.textContent = String(value);
    else if (key === 'class') node.className = String(value);
    else if (key === 'style') {
      for (const [prop, v] of Object.entries(value)) node.style.setProperty(prop, String(v));
    } else if (value === true) node.setAttribute(key, '');
    else node.setAttribute(key, String(value));
  }
  for (const kid of kids.flat()) {
    if (kid === null || kid === undefined || kid === false) continue;
    node.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return node;
}

const plain = (s = '') => String(s).replace(/§./g, '');

// Text lines: "\n" starts a line, §x opens a colored span until the next code, §r closes it.
function richText(text) {
  const frag = document.createDocumentFragment();
  for (const line of String(text ?? '').split('\n')) {
    const div = h('div', { class: 'cfg-line' });
    let cur = div;
    line.split(CODE).forEach((part, i) => {
      if (i % 2 === 0) {
        if (part) cur.append(part);
        return;
      }
      const code = part.toLowerCase();
      if (code === 'r') {
        cur = div;
      } else {
        cur = h('span', { class: `mc-${code}` });
        div.append(cur);
      }
    });
    frag.append(div);
  }
  return frag;
}

function joinNodes(nodes, sep) {
  return nodes.flatMap((n, i) => (i ? [sep, n] : [n]));
}

// Trusted SVG markup from data.js, parsed through a template so the markup never reaches the live DOM as a string.
function icon(name, cls) {
  const markup = ICONS[name];
  if (!markup) return null;
  const tpl = document.createElement('template');
  tpl.innerHTML = markup;
  const svg = tpl.content.querySelector('svg');
  if (!svg) return null;
  svg.setAttribute('class', cls);
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  return svg;
}

function closeButton(cls, act = 'close') {
  const btn = h('button', {
    class: ['sbo-close', cls].filter(Boolean).join(' '),
    type: 'button',
    title: 'Close',
    'aria-label': 'Close window',
    'data-act': act,
    'data-k': act,
  });
  const svg = icon('close', 'sbo-close-icon');
  if (svg) btn.append(svg);
  return btn;
}

// Index over the static data: parents (needs/needsOff inside a group), children, groups, owners.
function buildIndex() {
  const byId = new Map();
  const parent = new Map();
  const kids = new Map();
  const cat = new Map();
  const sub = new Map();
  const groups = new Map();
  const list = new Map();
  for (const c of CATEGORIES) {
    const gs = [];
    const all = [];
    if (c.entries) {
      let group = { sub: null, desc: '', items: [] };
      gs.push(group);
      for (const entry of c.entries) {
        if (entry.sub !== undefined) {
          group = { sub: entry.sub, desc: entry.desc ?? '', items: [] };
          gs.push(group);
        } else {
          group.items.push(entry);
        }
      }
    }
    for (const g of gs) {
      g.items.forEach((e, i) => {
        byId.set(e.id, e);
        cat.set(e.id, c);
        sub.set(e.id, g.sub);
        all.push(e);
        const refs = [...(e.needs ?? []), ...(e.needsOff ?? [])];
        for (let j = i - 1; j >= 0; j -= 1) {
          if (refs.includes(g.items[j].id)) {
            const p = g.items[j].id;
            parent.set(e.id, p);
            if (!kids.has(p)) kids.set(p, []);
            kids.get(p).push(e);
            break;
          }
        }
      });
    }
    groups.set(c.id, gs.filter((g) => g.items.length > 0));
    list.set(c.id, all);
  }
  return { byId, parent, kids, cat, sub, groups, list };
}

const INDEX = buildIndex();

const DEFAULTS = {};
for (const e of INDEX.byId.values()) {
  if ('value' in e) DEFAULTS[e.id] = Array.isArray(e.value) ? [...e.value] : e.value;
}

const cloneValue = (v) => (Array.isArray(v) ? [...v] : v);

function rootOf(id) {
  let cur = id;
  while (INDEX.parent.has(cur)) cur = INDEX.parent.get(cur);
  return cur;
}

// Depth-first walk of the options under an entry: [{ e, depth, last }], depth 1 for direct children.
function walk(id, depth = 1, out = []) {
  const list = INDEX.kids.get(id) ?? [];
  list.forEach((e, i) => {
    out.push({ e, depth, last: i === list.length - 1 });
    walk(e.id, depth + 1, out);
  });
  return out;
}

// Port of ConfigGui.kt packed(): a wide tile waits while a row holds only one narrow tile.
function packed(items) {
  const out = [];
  const waiting = [];
  let rowOpen = false;
  for (const e of items) {
    if (!isWide(e)) {
      out.push(e);
      rowOpen = !rowOpen;
      if (!rowOpen) {
        out.push(...waiting);
        waiting.length = 0;
      }
    } else if (rowOpen) {
      waiting.push(e);
    } else {
      out.push(e);
    }
  }
  out.push(...waiting);
  return out;
}

const isWide = (e) => e.kind !== 'bool' && e.kind !== 'color';

function matchEntry(e, q) {
  const hay = [e.name, plain(e.desc)];
  if (e.kind === 'choice') for (const o of e.options) hay.push(o.label, plain(o.desc));
  if (e.kind === 'multi') hay.push(...e.options);
  return hay.some((s) => s && s.toLowerCase().includes(q));
}

function matchingIds(q) {
  const ids = new Set();
  for (const [id, e] of INDEX.byId) if (matchEntry(e, q)) ids.add(id);
  return ids;
}

// ---------- the GUI ----------

export function createGui(stage, { onNavigate } = {}) {
  const values = {};
  for (const [k, v] of Object.entries(DEFAULTS)) values[k] = cloneValue(v);

  const st = {
    screen: null,
    painted: undefined,
    page: 'burrows',
    query: '',
    picked: null,
    hovered: null,
    hoverSub: null,
    evSort: 'year',
    evSize: 'global',
    evDeleted: false,
    modal: null,
    modalOpener: null,
    multi: null,
    fit: 1,
    compact: false,
    width: 0,
    height: 0,
    zoom: 1,
    lastBodyKey: null,
  };
  let ui = null; // settings refs: sidebar, body, details, search, clear

  const toastsEl = h('div', { class: 'guilib-toasts', 'aria-live': 'polite' });
  let toastNode = null;
  let toastUndo = null;
  let toastTimer = 0;
  let leaveTimer = 0;

  const reduced = () => matchMedia(REDUCED).matches;
  const hoverable = () => matchMedia(HOVER).matches;

  // ----- entry state -----
  const isOn = (id) => {
    const e = INDEX.byId.get(id);
    if (!e) return true;
    if (e.kind === 'bool') return !!values[id];
    if (e.kind === 'choice' && e.options.some((o) => o.id === 'off')) return values[id] !== 'off';
    return true;
  };
  const switchable = (e) => e.kind === 'bool' || (e.kind === 'choice' && e.options.some((o) => o.id === 'off'));
  const isOff = (e) => switchable(e) && !isOn(e.id);
  const needsOf = (e) => [
    ...(e.needs ?? []).map((id) => ({ id, want: true })),
    ...(e.needsOff ?? []).map((id) => ({ id, want: false })),
  ];
  const needOk = (n) => isOn(n.id) === n.want;
  const locked = (e) => needsOf(e).some((n) => !needOk(n));
  const descendants = (id) => walk(id);
  const recList = () => [...INDEX.byId.values()].filter((e) => e.rec && isOff(e));
  const term = () => st.query.trim().toLowerCase();

  // ----- global effects -----
  const applyGlobals = () => {
    const theme = values.theme ?? 'sbo-dark';
    stage.dataset.theme = THEME_BASE[theme] ?? theme;
    stage.dataset.blur = values.backgroundBlur ? 'on' : 'off';
  };

  const zoomFor = (screen) => {
    const fit = st.fit;
    if (st.compact) return fit;
    let size = values.uiScale ?? 'auto';
    if (screen === 'events' && st.evSize !== 'global') size = st.evSize;
    if (size === 'auto') return Math.min(fit, 2);
    const n = Number(size);
    const z = Number.isFinite(n) && n > 0 ? Math.min(fit, n) : fit;
    return Math.min(z, 2);
  };

  const applyZoom = () => {
    st.zoom = zoomFor(st.screen);
    stage.style.setProperty('--gui-zoom', String(st.zoom));
  };

  // ----- focus and scroll helpers -----
  const activeKey = () => {
    const a = document.activeElement;
    return a && stage.contains(a) ? a.dataset.k : undefined;
  };

  const focusKey = (key) => {
    if (!key) return;
    const el = [...stage.querySelectorAll('[data-k]')].find((n) => n.dataset.k === key);
    if (el && document.activeElement !== el) el.focus({ preventScroll: true });
  };

  const scrollSnapshot = () => [...stage.querySelectorAll(SCROLLERS)].map((el) => el.scrollTop);
  const scrollRestore = (snap) => {
    [...stage.querySelectorAll(SCROLLERS)].forEach((el, i) => {
      if (snap[i] !== undefined) el.scrollTop = snap[i];
    });
  };

  // ----- controls -----
  const control = (e, ctx, labelId) => {
    const id = e.id;
    const lock = locked(e);
    const key = `${ctx}:${e.kind}:${id}`;
    switch (e.kind) {
      case 'bool': {
        const on = isOn(id);
        return h(
          'button',
          {
            class: `guilib-switch${on ? ' checked' : ''}`,
            type: 'button',
            role: 'switch',
            'aria-checked': String(on),
            'aria-labelledby': labelId,
            'data-act': 'toggle',
            'data-id': id,
            'data-k': key,
            disabled: lock,
          },
          h('span', { class: 'guilib-switch-track' }, h('span', { class: 'guilib-switch-thumb' })),
        );
      }
      case 'slider': {
        const v = values[id];
        const span = e.max - e.min;
        const pct = span > 0 ? ((v - e.min) / span) * 100 : 0;
        return h(
          'div',
          { class: 'cfg-slider-field' },
          h('input', {
            class: 'cfg-slider',
            type: 'range',
            min: e.min,
            max: e.max,
            step: e.step,
            value: v,
            'aria-labelledby': labelId,
            'data-act': 'slide',
            'data-id': id,
            'data-k': key,
            disabled: lock,
            style: { '--p': `${pct}%` },
          }),
          h('span', { class: 'cfg-slider-value', text: String(v) }),
        );
      }
      case 'number':
        return h('input', {
          class: 'cfg-number',
          type: 'number',
          inputmode: 'decimal',
          min: e.min,
          max: e.max,
          step: e.step,
          value: values[id],
          'aria-labelledby': labelId,
          'data-act': 'number',
          'data-id': id,
          'data-k': key,
          disabled: lock,
        });
      case 'color': {
        const v = String(values[id]);
        return h(
          'label',
          { class: 'guilib-color-input', title: 'Pick a color' },
          h('span', { class: 'guilib-color-swatch', style: { 'background-color': v } }),
          h('span', { class: 'guilib-color-hex', text: v.toUpperCase() }),
          h('input', {
            class: 'sr-only',
            type: 'color',
            value: v.toLowerCase(),
            'aria-labelledby': labelId,
            'data-act': 'color',
            'data-id': id,
            'data-k': key,
            disabled: lock,
          }),
        );
      }
      case 'choice': {
        const sel = h(
          'select',
          {
            class: 'cfg-select',
            'aria-labelledby': labelId,
            'data-act': 'choice',
            'data-id': id,
            'data-k': key,
            disabled: lock,
          },
          ...e.options.map((o) =>
            h('option', { value: o.id, title: o.desc ? plain(o.desc) : undefined, text: o.label }),
          ),
        );
        sel.value = values[id];
        return sel;
      }
      case 'multi': {
        const chosen = e.options.filter((o) => values[id].includes(o));
        return h(
          'button',
          {
            class: 'cfg-select guilib-select multiple',
            type: 'button',
            'aria-haspopup': 'true',
            'aria-expanded': String(st.multi === id),
            'aria-labelledby': labelId,
            'data-act': 'multi',
            'data-id': id,
            'data-k': key,
            disabled: lock,
          },
          h('span', { class: 'guilib-select-value', text: chosen.length ? chosen.join(', ') : 'None' }),
        );
      }
      case 'button':
        return h(
          'button',
          {
            class: 'cfg-button',
            type: 'button',
            'data-act': 'button',
            'data-id': id,
            'data-k': key,
            disabled: lock,
            text: e.text,
          },
        );
      default:
        return null;
    }
  };

  const needsLine = (list, ctx) =>
    h(
      'div',
      { class: 'cfg-row-needs' },
      'Needs: ',
      ...joinNodes(
        list.map((n) => {
          const target = INDEX.byId.get(n.id);
          const label = `${target?.name ?? n.id}${n.want ? '' : ' off'}`;
          return h('button', {
            class: `cfg-needs-link ${needOk(n) ? 'ok' : 'missing'}`,
            type: 'button',
            'data-act': 'jump',
            'data-id': n.id,
            'data-k': `jump:${ctx}:${n.id}`,
            text: label,
          });
        }),
        ', ',
      ),
    );

  const placeButton = (e) => {
    const parentId = INDEX.parent.get(e.id);
    const c = INDEX.cat.get(e.id);
    const s = INDEX.sub.get(e.id);
    const kids = [];
    if (parentId) {
      kids.push(h('span', { class: 'cfg-row-option-of', text: `Option of ${INDEX.byId.get(parentId).name} · ` }));
    }
    kids.push(`${c.name}${s ? ` › ${s}` : ''} ↗`);
    const title = parentId
      ? `Show it in the options of ${INDEX.byId.get(parentId).name}`
      : 'Show it in its category';
    return h(
      'button',
      { class: 'cfg-row-place', type: 'button', title, 'data-act': 'show', 'data-id': e.id, 'data-k': `show:${e.id}` },
      ...kids,
    );
  };

  // A row for search results and the Recommended page.
  const rowNode = (e, { depth = 0, ctx, place }) => {
    const lock = locked(e);
    const cls = ['cfg-row'];
    if (INDEX.parent.has(e.id)) cls.push('option-hit');
    if (isOff(e)) cls.push('off');
    if (lock) cls.push('locked');
    if (e.kind === 'bool') cls.push('switch');
    const labelId = `cfg-rname-${e.id}`;
    const textKids = [h('div', { class: 'cfg-row-name', id: labelId, text: e.name })];
    if (isOff(e) && e.rec) textKids.push(h('div', { class: 'cfg-row-recommended', text: 'Recommended' }));
    if (place) textKids.push(placeButton(e));
    if (lock) textKids.push(needsLine(needsOf(e), ctx));
    return h(
      'div',
      {
        class: cls.join(' '),
        style: { 'margin-left': `${depth * 8}px` },
        'data-id': e.id,
        'data-act': 'row',
        'data-k': `row:${ctx}:${e.id}`,
      },
      h('div', { class: 'cfg-row-text' }, ...textKids),
      h('div', { class: 'cfg-row-control' }, control(e, ctx, labelId)),
    );
  };

  // An option row inside the details panel.
  const optionRow = ({ e, depth, last }) => {
    const lock = locked(e);
    const parentId = INDEX.parent.get(e.id);
    const needsOther = needsOf(e).filter((n) => n.id !== parentId);
    const cls = ['cfg-row', 'option'];
    if (depth >= 2) cls.push('nested');
    if (last) cls.push('last');
    if (e.kind === 'choice' || e.kind === 'multi') cls.push('stacked');
    if (lock) cls.push('locked');
    if (isOff(e)) cls.push('off');
    if (e.kind === 'bool') cls.push('switch');
    const labelId = `cfg-oname-${e.id}`;
    const textKids = [h('div', { class: 'cfg-row-name', id: labelId, text: e.name })];
    if (lock && needsOther.length) textKids.push(needsLine(needsOther, 'o'));
    return h(
      'div',
      {
        class: cls.join(' '),
        style: { 'margin-left': `${(depth - 1) * 8}px` },
        'data-id': e.id,
      },
      h('div', { class: 'cfg-row-text', title: e.desc ? plain(e.desc) : undefined }, ...textKids),
      h('div', { class: 'cfg-row-control' }, control(e, 'o', labelId)),
    );
  };

  const tileNode = (e) => {
    const kids = descendants(e.id);
    const isO = isOff(e);
    const lock = locked(e);
    const disabledCount = kids.filter((k) => isOff(k.e)).length;
    const cls = ['cfg-tile'];
    if (isO) cls.push('off');
    if (st.picked === e.id) cls.push('picked');
    if (lock) cls.push('locked');
    if (isWide(e)) cls.push('wide');
    if (e.kind === 'color') cls.push('color');
    const parts = [];
    if (isO && e.rec) parts.push(h('span', { class: 'cfg-tile-recommended', title: 'We recommend turning this on', text: 'Recommended' }));
    if (kids.length) parts.push(`${kids.length} option${kids.length === 1 ? '' : 's'}`);
    if (disabledCount > 0 && !isO) parts.push(`${disabledCount} disabled`);
    const labelId = `cfg-name-${e.id}`;
    const nameBtn = h(
      'button',
      {
        class: 'cfg-tile-name',
        type: 'button',
        id: labelId,
        'data-act': 'pick',
        'data-id': e.id,
        'data-k': `pick:${e.id}`,
        'aria-pressed': String(st.picked === e.id),
        'aria-controls': 'cfg-details',
      },
      e.name,
      e.wip ? h('span', { class: 'cfg-wip', title: 'Work in progress', text: 'WIP' }) : null,
    );
    const optionLine = parts.length ? h('div', { class: 'cfg-tile-options' }, ...joinNodes(parts, ' · ')) : null;
    const node = h(
      'div',
      { class: cls.join(' '), id: `cfg-row-${e.id}`, 'data-id': e.id },
      h('div', { class: 'cfg-tile-text' }, nameBtn, optionLine),
      h('div', { class: 'cfg-row-control' }, control(e, 'tile', labelId)),
    );
    if (hoverable()) {
      node.addEventListener('pointerenter', () => {
        st.hovered = e.id;
        renderDetails();
      });
      node.addEventListener('pointerleave', () => {
        st.hovered = null;
        renderDetails();
      });
    }
    return node;
  };

  // ----- settings: sidebar, body, details -----
  const renderSidebar = () => {
    const q = term();
    const ids = q ? matchingIds(q) : null;
    const nodes = [];
    const recs = recList().length;
    if (recs > 0 || st.page === 'recommended') {
      const active = !ids && st.page === 'recommended';
      nodes.push(
        h(
          'button',
          {
            class: `cfg-category home${active ? ' active' : ''}`,
            type: 'button',
            'data-act': 'page',
            'data-page': 'recommended',
            'data-k': 'page:recommended',
            'aria-current': active ? 'page' : undefined,
          },
          h('span', { class: 'cfg-category-name', text: 'Recommended' }),
          h('span', { class: 'cfg-count', text: String(recs) }),
        ),
      );
    }
    let section = null;
    for (const c of CATEGORIES) {
      if (c.section !== section) {
        section = c.section;
        nodes.push(h('div', { class: 'cfg-section', text: section }));
      }
      const hits = ids ? (INDEX.list.get(c.id) ?? []).filter((e) => ids.has(e.id)).length : 0;
      const active = !ids && st.page === c.id;
      const cls = ['cfg-category'];
      if (active) cls.push('active');
      if (ids && hits === 0) cls.push('no-hits');
      const kids = [h('span', { class: 'cfg-category-name', text: c.name })];
      if (ids && hits > 0) kids.push(h('span', { class: 'cfg-count', text: String(hits) }));
      nodes.push(
        h(
          'button',
          {
            class: cls.join(' '),
            type: 'button',
            'data-act': 'page',
            'data-page': c.id,
            'data-k': `page:${c.id}`,
            'aria-current': active ? 'page' : undefined,
          },
          ...kids,
        ),
      );
    }
    ui.sidebar.replaceChildren(...nodes);
  };

  const detailCard = (e) => {
    const c = INDEX.cat.get(e.id);
    const s = INDEX.sub.get(e.id);
    const tags = [];
    if (e.wip) tags.push(h('span', { class: 'cfg-tag wip', text: 'Work in progress' }));
    if (e.rec) tags.push(h('span', { class: 'cfg-tag recommended', text: 'Recommended' }));
    const opts = descendants(e.id);
    let optionsNode = null;
    if (opts.length) {
      const note =
        switchable(e) && isOff(e) && opts.some((o) => locked(o.e))
          ? h('div', { class: 'cfg-details-note', text: 'Turn it on to change these.' })
          : null;
      optionsNode = [
        h('div', { class: 'cfg-details-divider' }),
        note,
        h('div', { class: 'cfg-options' }, ...opts.map((o) => optionRow(o))),
      ];
    }
    const needs = needsOf(e);
    return h(
      'div',
      { class: 'cfg-details-card' },
      h('div', { class: 'cfg-details-path', text: s ? `${c.name} › ${s}` : c.name }),
      h(
        'div',
        { class: 'cfg-details-head' },
        h('div', { class: 'cfg-details-name', id: 'cfg-dname', text: e.name }),
        e.kind === 'bool' ? h('div', { class: 'cfg-row-control' }, control(e, 'd', 'cfg-dname')) : null,
      ),
      tags.length ? h('div', { class: 'cfg-details-tags' }, ...tags) : null,
      h('div', { class: 'cfg-details-text' }, richText(e.desc)),
      needs.length ? needsLine(needs, 'd') : null,
      optionsNode,
      h(
        'div',
        { class: 'cfg-details-footer' },
        e.since ? h('span', { class: 'cfg-details-since', text: `Added in ${e.since}` }) : null,
        h('button', {
          class: 'cfg-button cfg-details-reset',
          type: 'button',
          title: 'Set it and its options back to their defaults',
          'data-act': 'reset',
          'data-id': e.id,
          'data-k': `reset:${e.id}`,
          text: 'Reset',
        }),
      ),
    );
  };

  const subCard = (s) =>
    h(
      'div',
      { class: 'cfg-details-card' },
      h('div', { class: 'cfg-details-path', text: s.cat.name }),
      h('div', { class: 'cfg-details-head' }, h('div', { class: 'cfg-details-name', text: s.sub })),
      h('div', { class: 'cfg-details-text' }, richText(s.desc)),
    );

  function renderDetails() {
    if (!ui) return;
    const key = activeKey();
    const targetId = st.picked ?? st.hovered;
    const e = targetId ? INDEX.byId.get(targetId) : null;
    let node;
    if (e) node = detailCard(e);
    else if (st.hoverSub) node = subCard(st.hoverSub);
    else node = h('div', { class: 'cfg-details-empty', text: 'Click a setting to see what it does and change its options.' });
    ui.details.replaceChildren(node);
    focusKey(key);
  }

  const categoryNodes = (c) => {
    const nodes = [
      h('h1', { class: 'cfg-page-title', text: c.name }),
      h('div', { class: 'cfg-page-description' }, richText(c.desc)),
    ];
    if (!c.entries) {
      nodes.push(h('div', { class: 'cfg-empty', text: 'This category is only in the game.' }));
      return nodes;
    }
    for (const g of INDEX.groups.get(c.id)) {
      const group = h('div', { class: 'cfg-group' });
      if (g.sub !== null) {
        const subNode = h(
          'div',
          { class: 'cfg-sub', 'data-sub': g.sub },
          h('div', { class: 'cfg-sub-head' }, h('h2', { class: 'cfg-sub-title', text: g.sub })),
        );
        if (g.desc && hoverable()) {
          subNode.addEventListener('pointerenter', () => {
            st.hoverSub = { cat: c, sub: g.sub, desc: g.desc };
            renderDetails();
          });
          subNode.addEventListener('pointerleave', () => {
            st.hoverSub = null;
            renderDetails();
          });
        }
        group.append(subNode);
      }
      const roots = g.items.filter((e) => !INDEX.parent.has(e.id));
      group.append(h('div', { class: 'cfg-grid' }, ...packed(roots).map((e) => tileNode(e))));
      nodes.push(group);
    }
    return nodes;
  };

  const recommendedNodes = () => {
    const list = recList();
    const nodes = [h('h1', { class: 'cfg-page-title', text: 'Recommended' })];
    if (!list.length) {
      nodes.push(h('div', { class: 'cfg-page-description' }, richText('You use every feature we recommend.')));
      return nodes;
    }
    nodes.push(
      h('div', { class: 'cfg-page-description' }, richText('Features we think every Diana player should use. You have these turned off.')),
      h(
        'div',
        { class: 'cfg-new-actions' },
        h('button', {
          class: 'cfg-button',
          type: 'button',
          title: 'Turn every feature below on',
          'data-act': 'enable-all',
          'data-k': 'enable-all',
          text: 'Enable all',
        }),
      ),
      ...list.map((e) => rowNode(e, { depth: 0, ctx: 'r', place: false })),
    );
    return nodes;
  };

  const resultRows = (e, depth, ids) => [
    rowNode(e, { depth, ctx: 's', place: true }),
    ...(INDEX.kids.get(e.id) ?? []).filter((k) => ids.has(k.id)).flatMap((k) => resultRows(k, depth + 1, ids)),
  ];

  const searchNodes = (q, ids) => {
    if (!ids.size) {
      return [h('div', { class: 'cfg-empty', text: `No settings match "${st.query.trim()}".` })];
    }
    const nodes = [
      h('div', { class: 'cfg-results-info', text: ids.size === 1 ? '1 setting found' : `${ids.size} settings found` }),
    ];
    for (const c of CATEGORIES) {
      const list = INDEX.list.get(c.id) ?? [];
      const tops = list.filter((e) => ids.has(e.id) && !(INDEX.parent.has(e.id) && ids.has(INDEX.parent.get(e.id))));
      if (!tops.length) continue;
      nodes.push(
        h(
          'div',
          { class: 'cfg-result-group' },
          h('h2', { class: 'cfg-result-category', text: c.name }),
          ...tops.flatMap((e) => resultRows(e, 0, ids)),
        ),
      );
    }
    return nodes;
  };

  function renderBody() {
    const q = term();
    let nodes;
    if (q) nodes = searchNodes(q, matchingIds(q));
    else if (st.page === 'recommended') nodes = recommendedNodes();
    else nodes = categoryNodes(CATS.get(st.page) ?? CATEGORIES[0]);
    ui.body.replaceChildren(...nodes);
  }

  // Re-render the sidebar, body and details, keeping focus and scroll.
  function refreshParts() {
    if (!ui || st.screen !== 'settings') return;
    const key = activeKey();
    const snap = scrollSnapshot();
    const bodyKey = term() ? '\u0000search' : st.page;
    renderSidebar();
    renderBody();
    renderDetails();
    scrollRestore(snap);
    if (bodyKey !== st.lastBodyKey) {
      ui.body.scrollTop = 0;
      st.lastBodyKey = bodyKey;
    }
    renderMenu();
    applyGlobals();
    applyZoom();
    focusKey(key);
  }

  function fillSettings() {
    renderSidebar();
    renderBody();
    renderDetails();
    st.lastBodyKey = term() ? '\u0000search' : st.page;
  }

  // Multi-select popover: appended to the stage, positioned in GUI px.
  function renderMenu() {
    stage.querySelectorAll('.guilib-select-menu').forEach((n) => n.remove());
    if (!st.multi || !ui) return;
    const e = INDEX.byId.get(st.multi);
    const btn = ui.body.querySelector(`[data-act="multi"][data-id="${st.multi}"]`);
    if (!e || !btn) {
      st.multi = null;
      return;
    }
    const chosen = values[e.id];
    const menu = h(
      'div',
      { class: 'guilib-select-menu', 'data-lenis-prevent': true },
      ...e.options.map((opt, i) => {
        const on = chosen.includes(opt);
        return h(
          'label',
          { class: `guilib-option${on ? ' selected' : ''}` },
          h('input', {
            type: 'checkbox',
            checked: on,
            'data-act': 'multi-opt',
            'data-id': e.id,
            'data-opt': opt,
            'data-k': `mo:${e.id}:${i}`,
          }),
          opt,
        );
      }),
    );
    const z = st.zoom || 1;
    const sr = stage.getBoundingClientRect();
    const br = btn.getBoundingClientRect();
    menu.style.left = `${(br.left - sr.left) / z}px`;
    menu.style.top = `${(br.bottom - sr.top) / z + 2}px`;
    menu.style.minWidth = `${br.width / z}px`;
    stage.append(menu);
  }

  function closeMulti(refocus) {
    const id = st.multi;
    st.multi = null;
    refreshParts();
    if (refocus && id) ui?.body.querySelector(`[data-act="multi"][data-id="${id}"]`)?.focus({ preventScroll: true });
  }

  // ----- reveal (place link, needs jump) -----
  function reveal(id, pickId) {
    const entry = INDEX.byId.get(id);
    if (!entry || !ui) return;
    st.page = INDEX.cat.get(id).id;
    st.query = '';
    ui.search.value = '';
    ui.clear.hidden = true;
    st.picked = pickId;
    st.hovered = null;
    st.multi = null;
    refreshParts();
    const root = rootOf(id);
    requestAnimationFrame(() => {
      const tile = ui?.body.querySelector(`.cfg-tile[data-id="${root}"]`);
      if (!tile || !ui) return;
      ui.body.scrollTop = tile.offsetTop - 24;
      tile.classList.add('highlighted');
      setTimeout(() => tile.classList.remove('highlighted'), 2000);
    });
  }

  function setPage(page) {
    st.page = page;
    st.query = '';
    st.picked = null;
    st.multi = null;
    if (ui) {
      ui.search.value = '';
      ui.clear.hidden = true;
    }
    refreshParts();
  }

  function clearSearch() {
    st.query = '';
    ui.search.value = '';
    ui.clear.hidden = true;
    refreshParts();
    ui.search.focus();
  }

  // ----- toast -----
  function hideToast() {
    if (!toastNode) return;
    const node = toastNode;
    clearTimeout(toastTimer);
    clearTimeout(leaveTimer);
    node.classList.add('leaving');
    leaveTimer = setTimeout(
      () => {
        if (toastNode === node) {
          toastsEl.replaceChildren();
          toastNode = null;
          toastUndo = null;
        }
      },
      reduced() ? 0 : 180,
    );
  }

  function toast(title, message, undo = null) {
    clearTimeout(toastTimer);
    clearTimeout(leaveTimer);
    toastUndo = undo;
    toastNode = h(
      'div',
      { class: 'guilib-toast', role: 'status' },
      h('span', { class: 'guilib-toast-accent', 'aria-hidden': 'true' }),
      h(
        'div',
        { class: 'guilib-toast-body' },
        h('div', { class: 'guilib-toast-title', text: title }),
        h('div', { class: 'guilib-toast-message', text: message }),
        undo ? h('button', { class: 'guilib-toast-action', type: 'button', 'data-act': 'undo', 'data-k': 'undo', text: 'Undo' }) : null,
      ),
    );
    toastsEl.replaceChildren(toastNode);
    toastTimer = setTimeout(hideToast, 3000);
  }

  // ----- hub -----
  function hubTile(t, cls, featured) {
    return h(
      'button',
      { class: `hub-tile ${cls}`, type: 'button', 'data-act': 'tile', 'data-tile': t.id, 'data-k': `tile:${t.id}` },
      h('div', { class: 'hub-tile-icon' }, icon(t.icon, 'hub-icon')),
      h(
        'div',
        { class: 'hub-tile-text' },
        h('div', { class: 'hub-tile-title', text: t.title }),
        h('div', { class: 'hub-tile-description', text: t.desc }),
        h('div', { class: 'hub-tile-command', text: t.cmd }),
      ),
      featured ? h('span', { class: 'hub-featured-arrow', 'aria-hidden': 'true', text: '→' }) : null,
    );
  }

  function toolTile(t) {
    const tip = t.supporter ? `${t.desc}. Supporter feature: only for ${t.supporter}.` : `${t.desc}. ${t.cmd}`;
    return h(
      'button',
      { class: 'hub-tile hub-tool', type: 'button', title: tip, 'data-act': 'tile', 'data-tile': t.id, 'data-k': `tile:${t.id}` },
      h('div', { class: 'hub-tile-icon' }, icon(t.icon, 'hub-icon')),
      h(
        'div',
        { class: 'hub-tile-text' },
        h('div', { class: 'hub-tile-title', text: t.title }),
        t.supporter
          ? h('div', { class: 'hub-premium', text: 'Supporter' })
          : h('div', { class: 'hub-tile-command', text: t.cmd }),
      ),
    );
  }

  function footerLink(l, external) {
    return h('a', {
      class: 'hub-footer-link',
      href: l.url,
      title: l.desc,
      target: external ? '_blank' : undefined,
      rel: external ? 'noopener' : undefined,
      text: l.title,
    });
  }

  function hubNode() {
    const footer = h(
      'div',
      { class: 'hub-footer' },
      h('span', { class: 'hub-footer-text', text: 'SBO is free. Support it on' }),
      ...HUB.support.map((l) => footerLink(l, true)),
      h('span', { class: 'hub-footer-dot', text: '·' }),
      ...HUB.community.map((l) => footerLink(l, l.url.startsWith('http'))),
      h('div', { class: 'hub-footer-spacer' }),
      h('button', {
        class: 'hub-footer-link',
        type: 'button',
        title: 'Credits and thanks',
        'data-act': 'credits',
        'data-k': 'credits',
        text: 'Credits',
      }),
    );
    return h(
      'div',
      { class: 'hub-window' },
      h(
        'div',
        { class: 'hub-hero' },
        h(
          'div',
          { class: 'hub-brand' },
          h(
            'div',
            { class: 'hub-emblem-badge' },
            h('img', { class: 'hub-emblem', src: HUB.emblem, width: 17, height: 20, alt: 'SBO' }),
          ),
          h(
            'div',
            { class: 'hub-hero-text' },
            h('h1', { class: 'hub-title', text: HUB.title }),
            h('div', { class: 'hub-tagline', text: HUB.tagline }),
          ),
        ),
        closeButton(''),
      ),
      h(
        'div',
        { class: 'hub-body' },
        h('div', { class: 'hub-main' }, ...HUB.main.map((t) => hubTile(t, t.cls, t.cls === 'hub-featured'))),
        h(
          'div',
          { class: 'hub-lower' },
          h('div', { class: 'hub-tools' }, ...HUB.tools.map((t) => toolTile(t))),
          h(
            'div',
            { class: 'hub-news' },
            h('div', { class: 'hub-news-title', text: "What's new" }),
            h('div', { class: 'hub-news-version', text: VERSION }),
            h(
              'div',
              { class: 'hub-news-list guilib-autohide', 'data-lenis-prevent': true },
              h('div', { class: 'hub-news-empty', text: HUB.newsEmpty }),
            ),
            h('a', {
              class: 'hub-news-button',
              href: HUB.releases,
              target: '_blank',
              rel: 'noopener',
              text: 'Release notes',
            }),
          ),
        ),
      ),
      footer,
    );
  }

  // ----- settings shell -----
  function settingsNode() {
    const input = h('input', {
      class: 'cfg-search-input',
      type: 'search',
      placeholder: 'Search all settings…',
      'aria-label': 'Search all settings',
      'data-act': 'search',
      'data-k': 'search',
    });
    input.value = st.query;
    const clear = h('button', {
      class: 'cfg-search-clear',
      type: 'button',
      title: 'Clear the search',
      'aria-label': 'Clear the search',
      'data-act': 'clear',
      'data-k': 'clear',
      text: '✕',
    });
    clear.hidden = !st.query;
    const sidebar = h('div', { class: 'cfg-categories guilib-autohide', 'data-region': 'sidebar', 'data-lenis-prevent': true });
    const body = h('div', { class: 'cfg-body guilib-autohide', 'data-region': 'body', 'data-lenis-prevent': true });
    const details = h('div', { class: 'cfg-details-scroll guilib-autohide', 'data-region': 'details', 'data-lenis-prevent': true });
    ui = { sidebar, body, details, search: input, clear };
    return h(
      'div',
      { class: 'cfg-window' },
      h(
        'header',
        { class: 'cfg-header' },
        h('button', {
          class: 'cfg-back',
          type: 'button',
          title: 'Back',
          'aria-label': 'Back to the start screen',
          'data-act': 'back',
          'data-k': 'back',
          text: '‹',
        }),
        h('span', { class: 'cfg-title', text: SETTINGS_TITLE }),
        h('div', { class: 'cfg-search' }, input, clear),
        h(
          'button',
          {
            class: 'cfg-saves-button',
            type: 'button',
            title: 'Switch, make and share setting presets',
            'data-act': 'presets',
            'data-k': 'presets',
          },
          h('span', { class: 'cfg-saves-label', text: 'Preset:' }),
          h('span', { class: 'cfg-saves-name', text: 'Default' }),
        ),
        closeButton('cfg-close'),
      ),
      h(
        'div',
        { class: 'cfg-main' },
        h('nav', { class: 'cfg-sidebar', 'aria-label': 'Setting categories' }, sidebar),
        body,
        h('aside', { class: 'cfg-details', id: 'cfg-details', 'aria-label': 'Selected setting' }, details),
      ),
    );
  }

  // ----- events -----
  const uiLabel = () => SIZES.find((s) => s.id === values.uiScale)?.label ?? 'Auto';

  function summary(stats) {
    return h(
      'div',
      { class: 'ev-summary' },
      ...stats.map(([label, value]) => {
        const code = (label.match(/§([0-9a-fA-F])/) ?? [])[1];
        return h(
          'div',
          { class: 'ev-stat' },
          h('div', { class: `ev-stat-label${code ? ` mc-${code.toLowerCase()}` : ''}`, text: plain(label) }),
          h('div', { class: 'ev-stat-value', text: value }),
        );
      }),
    );
  }

  function eventsNode() {
    const size = h(
      'select',
      { class: 'ev-scale-select', 'aria-label': 'Window size', 'data-act': 'ev-size', 'data-k': 'ev-size' },
      h('option', { value: 'global', text: `Size: Global (${uiLabel()})` }),
      ...SIZES.map((s) => h('option', { value: s.id, text: `Size: ${s.label}` })),
    );
    size.value = st.evSize;
    const sorts = h(
      'div',
      { class: 'guilib-segmented', role: 'radiogroup', 'aria-labelledby': 'ev-sort-label' },
      ...EVENTS.sorts.map(([id, label]) => {
        const on = st.evSort === id;
        return h('button', {
          class: `guilib-segment${on ? ' selected' : ''}`,
          type: 'button',
          role: 'radio',
          'aria-checked': String(on),
          tabindex: on ? '0' : '-1',
          'data-act': 'sort',
          'data-sort': id,
          'data-k': `sort:${id}`,
          text: label,
        });
      }),
    );
    const cards = [
      h(
        'div',
        { class: 'ev-card ev-total' },
        h(
          'div',
          { class: 'ev-card-head' },
          h('span', { class: 'ev-year', text: 'All events' }),
          h('div', { class: 'ev-spacer' }),
          h('button', {
            class: 'primary',
            type: 'button',
            'data-act': 'ev-open',
            'data-k': 'ev-open:total',
            text: 'Total Overview',
          }),
        ),
        summary(EVENTS.total),
      ),
    ];
    if (!st.evDeleted) {
      for (const y of EVENTS.years) {
        cards.push(
          h(
            'div',
            { class: 'ev-card' },
            h(
              'div',
              { class: 'ev-card-head' },
              h('span', { class: 'ev-year', text: `Year ${y.year}` }),
              ...y.badges.map((b) => h('span', { class: 'ev-badge', text: b })),
              h('div', { class: 'ev-spacer' }),
              h(
                'div',
                { class: 'ev-buttons' },
                h('button', { type: 'button', 'data-act': 'ev-open', 'data-k': `ev-open:${y.year}`, text: 'Details' }),
                h('button', {
                  class: 'ev-danger',
                  type: 'button',
                  'data-act': 'ev-delete',
                  'data-k': `ev-delete:${y.year}`,
                  text: 'Delete',
                }),
              ),
            ),
            summary(y.stats),
          ),
        );
      }
    }
    return h(
      'div',
      { class: 'ev-window' },
      h(
        'header',
        { class: 'ev-header' },
        h('span', { class: 'ev-title', text: 'Events' }),
        h('span', { class: 'ev-count', text: `${EVENTS.pastCount} past events` }),
        h('div', { class: 'ev-spacer' }),
        size,
        closeButton('ev-close'),
      ),
      h(
        'div',
        { class: 'ev-toolbar' },
        h('span', { class: 'ev-toolbar-label', id: 'ev-sort-label', text: 'Sort' }),
        sorts,
      ),
      h('div', { class: 'ev-body guilib-autohide', 'data-lenis-prevent': true }, ...cards),
    );
  }

  // ----- closed state and modals -----
  function closedNode() {
    return h(
      'div',
      { class: 'gui-closed' },
      h('p', { text: 'Window closed.' }),
      h('button', { type: 'button', 'data-act': 'reopen', 'data-k': 'reopen', text: 'Open /sbo' }),
    );
  }

  function modalNode() {
    let dialog;
    if (st.modal === 'commands') {
      dialog = h(
        'div',
        { class: 'hub-commands', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'gui-modal-title' },
        h(
          'div',
          { class: 'hub-commands-header' },
          h('h2', { id: 'gui-modal-title', class: 'hub-card-title', text: 'Commands' }),
          closeButton('', 'modal-close'),
        ),
        h(
          'div',
          { class: 'hub-commands-list guilib-autohide', 'data-lenis-prevent': true },
          ...COMMANDS.map(([name, desc]) =>
            h(
              'div',
              { class: 'hub-command' },
              h('div', { class: 'hub-command-name', text: `/${name}` }),
              h('div', { class: 'hub-command-description', text: desc }),
            ),
          ),
        ),
      );
    } else if (st.modal === 'credits') {
      dialog = h(
        'div',
        {
          class: 'hub-commands hub-credits',
          role: 'dialog',
          'aria-modal': 'true',
          'aria-labelledby': 'gui-modal-title',
        },
        h(
          'div',
          { class: 'hub-commands-header' },
          h('h2', { id: 'gui-modal-title', class: 'hub-card-title', text: 'Credits' }),
          closeButton('', 'modal-close'),
        ),
        h(
          'div',
          { class: 'hub-commands-list guilib-autohide', 'data-lenis-prevent': true },
          ...CREDITS.links.map((l) =>
            h(
              'a',
              { class: 'hub-credit', href: l.url, target: '_blank', rel: 'noopener' },
              h('div', { class: 'hub-command-name', text: l.title }),
              h('div', { class: 'hub-command-description', text: l.desc }),
            ),
          ),
        ),
        h('div', { class: 'hub-thanks', text: CREDITS.thanks }),
        h('div', { class: 'hub-made-by', text: CREDITS.madeBy }),
      );
    } else {
      const year = EVENTS.years[0]?.year ?? '';
      dialog = h(
        'div',
        { class: 'ev-modal', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'gui-modal-title' },
        h('div', { class: 'ev-modal-title', id: 'gui-modal-title', text: `Delete the event of year ${year}?` }),
        h('div', { class: 'ev-modal-text', text: 'You can undo it for a few seconds, the total stays.' }),
        h(
          'div',
          { class: 'ev-buttons ev-modal-buttons' },
          h('button', { type: 'button', 'data-act': 'modal-close', 'data-k': 'modal-cancel', text: 'Cancel' }),
          h('button', {
            class: 'ev-danger-filled',
            type: 'button',
            'data-act': 'ev-delete-confirm',
            'data-k': 'ev-confirm',
            text: 'Delete',
          }),
        ),
      );
    }
    return h('div', { class: 'guilib-modal-backdrop', 'data-act': 'modal-close-backdrop' }, dialog);
  }

  // ----- painting -----
  // Full rebuild of the stage for the current screen.
  function paint(opts = {}) {
    const focus = 'focus' in opts ? opts.focus : activeKey();
    const sameScreen = st.painted === st.screen;
    const snap = sameScreen ? scrollSnapshot() : null;
    applyGlobals();
    applyZoom();
    ui = null;
    const nodes = [];
    if (st.screen === null) nodes.push(closedNode());
    else if (st.screen === 'hub') nodes.push(hubNode());
    else if (st.screen === 'settings') nodes.push(settingsNode());
    else nodes.push(eventsNode());
    if (st.modal) nodes.push(modalNode());
    stage.replaceChildren(...nodes, toastsEl);
    st.painted = st.screen;
    if (st.screen === 'settings') fillSettings();
    renderMenu();
    if (snap) scrollRestore(snap);
    if (opts.modalFocus) {
      stage.querySelector('.guilib-modal-backdrop button')?.focus({ preventScroll: true });
    } else {
      focusKey(focus);
    }
  }

  // Switch screen. Returns false when it was already showing.
  function show(screen) {
    if (st.screen === screen) return false;
    st.screen = screen;
    st.modal = null;
    st.modalOpener = null;
    st.multi = null;
    st.hovered = null;
    st.hoverSub = null;
    if (screen === 'settings') {
      st.page = 'burrows';
      st.query = '';
      st.picked = null;
    }
    if (screen === 'events') st.evDeleted = false;
    paint();
    return true;
  }

  // Screen change made by the user: also reports it to the page.
  function go(screen) {
    if (show(screen)) onNavigate?.(screen);
  }

  function close() {
    st.screen = null;
    st.modal = null;
    st.multi = null;
    paint({ focus: 'reopen' });
  }

  function openModal(kind, opener) {
    st.modalOpener = opener?.dataset.k ?? null;
    st.modal = kind;
    paint({ modalFocus: true });
  }

  function closeModal() {
    const key = st.modalOpener;
    st.modal = null;
    st.modalOpener = null;
    paint({ focus: key });
  }

  function confirmDelete() {
    st.modal = null;
    st.modalOpener = null;
    st.evDeleted = true;
    paint({ focus: null });
    const year = EVENTS.years[0]?.year ?? '';
    toast('Events', `Year ${year} deleted.`, () => {
      st.evDeleted = false;
      paint();
    });
  }

  function tileClick(el) {
    const tile = ALL_TILES.find((x) => x.id === el.dataset.tile);
    if (!tile) return;
    if (tile.screen) {
      go(tile.screen);
      return;
    }
    if (tile.modal) {
      openModal(tile.modal, el);
      return;
    }
    const prefix = tile.supporter ? `Supporter feature: only for ${tile.supporter}. ` : '';
    toast(tile.title, `${prefix}Opens in game with ${tile.cmd}.`);
  }

  function resetEntry(id) {
    const ids = [id, ...descendants(id).map((d) => d.e.id)];
    for (const x of ids) {
      if (x in DEFAULTS) values[x] = cloneValue(DEFAULTS[x]);
    }
  }

  // ----- dispatch -----
  function act(el, t) {
    const name = el.dataset.act;
    const id = el.dataset.id;
    switch (name) {
      case 'close':
        close();
        break;
      case 'reopen':
      case 'back':
        go('hub');
        break;
      case 'tile':
        tileClick(el);
        break;
      case 'credits':
        openModal('credits', el);
        break;
      case 'modal-close':
        closeModal();
        break;
      case 'modal-close-backdrop':
        if (t === el) closeModal();
        break;
      case 'presets':
        toast('Presets', 'Switch, make and share setting presets. Opens in game.');
        break;
      case 'clear':
        clearSearch();
        break;
      case 'page':
        setPage(el.dataset.page);
        break;
      case 'enable-all':
        for (const e of recList()) values[e.id] = true;
        refreshParts();
        break;
      case 'pick':
        st.picked = st.picked === id ? null : id;
        refreshParts();
        break;
      case 'row':
        st.picked = id;
        refreshParts();
        break;
      case 'show':
        reveal(id, rootOf(id));
        break;
      case 'jump':
        reveal(id, id);
        break;
      case 'toggle':
        values[id] = !values[id];
        if (values[id] && descendants(id).length) st.picked = id;
        refreshParts();
        break;
      case 'reset':
        resetEntry(id);
        refreshParts();
        break;
      case 'multi':
        st.multi = st.multi === id ? null : id;
        refreshParts();
        break;
      case 'button': {
        const e = INDEX.byId.get(id);
        if (e?.action === 'events') go('events');
        else toast(e?.name ?? '', 'Opens in game.');
        break;
      }
      case 'ev-open':
        toast('Events', 'Opens the full tracker in game.');
        break;
      case 'ev-delete':
        openModal('delete', el);
        break;
      case 'ev-delete-confirm':
        confirmDelete();
        break;
      case 'sort':
        st.evSort = el.dataset.sort;
        paint({ focus: `sort:${st.evSort}` });
        break;
      case 'undo':
        if (toastUndo) {
          const undo = toastUndo;
          toastUndo = null;
          hideToast();
          undo();
        }
        break;
      default:
        break;
    }
  }

  function emptyBodyClick(t) {
    if (!st.picked || !ui || !ui.body.contains(t)) return;
    if (t.closest('.cfg-tile, .cfg-row, .cfg-sub, .cfg-group, button, input, select, label, a, .guilib-select-menu')) return;
    st.picked = null;
    refreshParts();
  }

  stage.addEventListener('click', (ev) => {
    const t = ev.target;
    const el = t.closest('[data-act]');
    if (st.multi && !t.closest('.guilib-select-menu') && el?.dataset.act !== 'multi') {
      closeMulti(false);
    }
    if (!el || !stage.contains(el)) {
      emptyBodyClick(t);
      return;
    }
    act(el, t);
  });

  stage.addEventListener('input', (ev) => {
    const t = ev.target;
    const el = t.closest('[data-act]');
    if (!el) return;
    const id = el.dataset.id;
    if (el.dataset.act === 'search') {
      st.query = t.value;
      if (ui) ui.clear.hidden = !t.value;
      refreshParts();
    } else if (el.dataset.act === 'slide') {
      const e = INDEX.byId.get(id);
      const span = e.max - e.min;
      t.style.setProperty('--p', `${span > 0 ? ((Number(t.value) - e.min) / span) * 100 : 0}%`);
      const out = el.parentElement?.querySelector('.cfg-slider-value');
      if (out) out.textContent = t.value;
    } else if (el.dataset.act === 'color') {
      const label = el.closest('.guilib-color-input');
      label?.querySelector('.guilib-color-swatch')?.style.setProperty('background-color', t.value);
      const hex = label?.querySelector('.guilib-color-hex');
      if (hex) hex.textContent = t.value.toUpperCase();
    }
  });

  stage.addEventListener('change', (ev) => {
    const t = ev.target;
    const el = t.closest('[data-act]');
    if (!el) return;
    const id = el.dataset.id;
    const e = INDEX.byId.get(id);
    switch (el.dataset.act) {
      case 'choice':
        values[id] = t.value;
        refreshParts();
        break;
      case 'number': {
        let n = Number.parseFloat(t.value);
        if (!Number.isFinite(n)) n = values[id];
        if (e?.min !== undefined) n = Math.max(e.min, n);
        if (e?.max !== undefined) n = Math.min(e.max, n);
        values[id] = n;
        refreshParts();
        break;
      }
      case 'slide':
        values[id] = Number(t.value);
        refreshParts();
        break;
      case 'color':
        values[id] = t.value.toUpperCase();
        refreshParts();
        break;
      case 'multi-opt': {
        const set = new Set(values[id]);
        if (t.checked) set.add(el.dataset.opt);
        else set.delete(el.dataset.opt);
        values[id] = e.options.filter((o) => set.has(o));
        refreshParts();
        break;
      }
      case 'ev-size':
        st.evSize = t.value;
        paint({ focus: 'ev-size' });
        break;
      default:
        break;
    }
  });

  stage.addEventListener('keydown', (ev) => {
    const t = ev.target;
    if (ev.key === 'Escape') {
      if (st.multi) {
        ev.preventDefault();
        closeMulti(true);
        return;
      }
      if (st.modal) {
        ev.preventDefault();
        closeModal();
        return;
      }
      if (ui && ui.search.value) {
        ev.preventDefault();
        clearSearch();
      }
      return;
    }
    if (t.dataset?.act === 'sort' && (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight')) {
      ev.preventDefault();
      const btns = [...stage.querySelectorAll('[data-act="sort"]')];
      const step = ev.key === 'ArrowRight' ? 1 : btns.length - 1;
      const next = btns[(btns.indexOf(t) + step) % btns.length];
      st.evSort = next.dataset.sort;
      paint({ focus: `sort:${st.evSort}` });
    }
  });

  applyGlobals();

  return {
    open(screen) {
      if (!SCREENS.includes(screen)) return;
      show(screen);
    },
    get screen() {
      return st.screen;
    },
    setLayout({ fit, compact, width, height } = {}) {
      if (fit !== undefined) st.fit = Number.isFinite(fit) && fit > 0 ? fit : 1;
      if (compact !== undefined) st.compact = !!compact;
      if (width !== undefined) st.width = width;
      if (height !== undefined) st.height = height;
      stage.classList.toggle('is-compact', st.compact);
      if (st.compact) {
        stage.style.setProperty('--gui-w', `${st.width}px`);
        stage.style.setProperty('--gui-h', `${st.height}px`);
      } else {
        stage.style.removeProperty('--gui-w');
        stage.style.removeProperty('--gui-h');
      }
      applyZoom();
    },
  };
}
