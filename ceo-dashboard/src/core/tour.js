
// ---------- light and dark, and the tour (0.8.0) ----------
// Mendy's ask (18 Dec 2026): a moon/sun switch for dark and light, short tour cards with arrows to the features when
// Abigail signs on the first time, and a question-mark button to see the tour again anytime.
// Two settings are kept in this browser only (localStorage), never patient data: the light/dark choice and whether
// the tour was seen. With no choice made, the page follows the phone's or computer's own light/dark setting.
const THEME_KEY = 'ceoDashTheme', TOUR_KEY = 'ceoDashTourSeen', TOUR_VERSION = '1';
const MEMO = {}; // when the browser blocks storage, the choice still lasts this visit
const store = {
  get: k => { let v = null; try { v = localStorage.getItem(k); } catch (e) { v = null; } return v != null ? v : (k in MEMO ? MEMO[k] : null); },
  set: (k, v) => { MEMO[k] = v; try { localStorage.setItem(k, v); } catch (e) { /* storage off: MEMO keeps it */ } }
};
const darkQuery = () => { try { return window.matchMedia('(prefers-color-scheme: dark)'); } catch (e) { return null; } };
// Three choices (Mendy, 18 Dec): match the phone or computer (the default), always light, or always dark.
const THEME_CHOICES = [
  { v: 'system', label: 'Match this device', icon: 'system' },
  { v: 'light', label: 'Light', icon: 'sun' },
  { v: 'dark', label: 'Dark', icon: 'moon' }
];
function themePref() { const s = store.get(THEME_KEY); return s === 'dark' || s === 'light' ? s : 'system'; }
const deviceDark = () => { const q = darkQuery(); return !!(q && q.matches); };
function themeNow() { const p = themePref(); return p === 'system' ? (deviceDark() ? 'dark' : 'light') : p; }
function applyTheme() {
  const t = themeNow(); document.documentElement.setAttribute('data-theme', t);
  if (WEB) { let m = document.querySelector('meta[name="theme-color"]'); if (!m) { m = document.createElement('meta'); m.setAttribute('name', 'theme-color'); document.head.append(m); } m.setAttribute('content', t === 'dark' ? '#162033' : '#FFFFFF'); }
  // The button shows the choice in force: a screen for Match this device, the sun for Light, the moon for Dark.
  const b = APP.themeBtn;
  if (b) {
    const p = themePref(), c = THEME_CHOICES.find(x => x.v === p);
    b.textContent = ''; b.append(svgIcon(ICON[c.icon], 18));
    const w = 'Appearance: ' + c.label + (p === 'system' ? ' (' + t + ' now)' : '');
    b.setAttribute('aria-label', w); b.title = w; b.setAttribute('aria-haspopup', 'menu'); b.setAttribute('aria-expanded', THEME_MENU.el ? 'true' : 'false');
  }
  if (THEME_MENU.el) paintThemeMenu(true);
}
function setTheme(v) { store.set(THEME_KEY, v); applyTheme(); if (TOUR.on) tourPlace(); }
function watchTheme() { const q = darkQuery(); if (q && q.addEventListener) q.addEventListener('change', () => { if (themePref() === 'system' || THEME_MENU.el) applyTheme(); }); }

// The appearance menu: opens under the button; Esc, a tap outside or a choice closes it; up and down arrows move.
const THEME_MENU = { el: null };
function toggleThemeMenu() { if (THEME_MENU.el) closeThemeMenu(true); else openThemeMenu(); }
function openThemeMenu() {
  if (THEME_MENU.el || !APP.themeBtn || TOUR.on) return;
  THEME_MENU.el = $$('div', { cls: 'thmenu', role: 'menu', 'aria-label': 'Appearance' });
  paintThemeMenu(); document.body.append(THEME_MENU.el); placeThemeMenu();
  APP.themeBtn.setAttribute('aria-expanded', 'true');
  const cur = THEME_MENU.el.querySelector('[aria-checked="true"]'); if (cur) cur.focus({ preventScroll: true });
  document.addEventListener('pointerdown', themeMenuOutside, true); document.addEventListener('keydown', themeMenuKey, true);
  window.addEventListener('resize', placeThemeMenu); window.addEventListener('scroll', placeThemeMenu, true);
}
function paintThemeMenu(keepFocus) {
  const m = THEME_MENU.el; if (!m) return;
  const p = themePref(), had = keepFocus && m.contains(document.activeElement) ? document.activeElement.dataset.v : null;
  m.textContent = '';
  m.append($$('div', { cls: 'thhead', 'aria-hidden': 'true', text: 'Appearance' }));
  THEME_CHOICES.forEach(c => m.append($$('button', { type: 'button', role: 'menuitemradio', 'aria-checked': String(c.v === p), 'data-v': c.v, onclick: () => { setTheme(c.v); closeThemeMenu(true); } },
    svgIcon(ICON[c.icon], 18), $$('span', { cls: 'l' }, c.label, c.v === 'system' ? $$('span', { cls: 's', text: 'Your device is on ' + (deviceDark() ? 'dark' : 'light') }) : null),
    $$('span', { cls: 'ck', 'aria-hidden': 'true' }, c.v === p ? svgIcon(ICON.check, 16) : null))));
  if (had) { const f = m.querySelector('[data-v="' + had + '"]'); if (f) f.focus({ preventScroll: true }); }
}
function placeThemeMenu() {
  const m = THEME_MENU.el, b = APP.themeBtn; if (!m || !b) return;
  const r = b.getBoundingClientRect(), vw = document.documentElement.clientWidth, w = m.offsetWidth;
  m.style.top = Math.round(r.bottom + 8) + 'px'; m.style.left = Math.round(Math.max(8, Math.min(vw - w - 8, r.right - w))) + 'px';
}
function closeThemeMenu(focusBtn) {
  if (!THEME_MENU.el) return;
  THEME_MENU.el.remove(); THEME_MENU.el = null;
  document.removeEventListener('pointerdown', themeMenuOutside, true); document.removeEventListener('keydown', themeMenuKey, true);
  window.removeEventListener('resize', placeThemeMenu); window.removeEventListener('scroll', placeThemeMenu, true);
  if (APP.themeBtn) { APP.themeBtn.setAttribute('aria-expanded', 'false'); if (focusBtn) APP.themeBtn.focus({ preventScroll: true }); }
}
function themeMenuOutside(e) { const m = THEME_MENU.el, b = APP.themeBtn; if (m && !m.contains(e.target) && !(b && b.contains(e.target))) closeThemeMenu(false); }
function themeMenuKey(e) {
  const m = THEME_MENU.el; if (!m) return;
  const items = [...m.querySelectorAll('button')], k = items.indexOf(document.activeElement);
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeThemeMenu(true); }
  else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const d = e.key === 'ArrowDown' ? 1 : -1; items[k < 0 ? (d > 0 ? 0 : items.length - 1) : (k + d + items.length) % items.length].focus(); }
  else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); items[e.key === 'Home' ? 0 : items.length - 1].focus(); }
  else if (e.key === 'Tab') closeThemeMenu(true); // focus back on the button; the browser's Tab moves on from there
}

// ----- the tour -----
const isPhone = () => window.matchMedia('(max-width:760px)').matches;
const shown = el => { if (!el || !el.isConnected) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'; };
const navLink = id => document.querySelector((isPhone() ? '.tabs' : 'nav.side') + ' a[href^="#ceo/' + id + '"]');
const textOf = v => typeof v === 'function' ? v() : v;
// Each stop: a title, a short text, and the thing the arrow points at (none for the welcome card). Shown on Home.
const TOUR_STOPS = [
  { title: 'Welcome to your CEO dashboard', text: 'Live numbers from LightningStep, on your phone and your computer. It’s read only: nothing here changes LightningStep. Here’s a one-minute look around.' },
  { title: 'Your pages', el: () => (isPhone() ? document.querySelector('.tabs') : document.querySelector('nav.side')),
    text: () => isPhone() ? 'Tap a page along the bottom. More holds Money, Board summary and Build a report.' : 'Home, Today’s check-in, Attendance, Census and stays, Money, Board summary and Build a report.' },
  { title: 'Pick the stretch', el: () => APP.seg, text: 'Yesterday, this week, this month or last month. Home and Attendance follow what you pick.' },
  { title: 'The main numbers', el: () => document.querySelector('#ceo-main .tiles'), text: 'Each box compares with the same stretch before: green when it moved the good way, orange when it didn’t.' },
  { title: 'Checked against Malky’s sheet', el: () => document.querySelector('#ceo-main .tiles .mk.ok'), optional: true,
    text: 'The green double check means those attended days match Malky’s master billing sheet. “LightningStep only” means her sheet doesn’t cover that number.' },
  { title: 'Needs your eye', el: () => document.getElementById('ceo-eye'), text: 'Things worth a look right now. Tap one to open it.' },
  { title: 'Today’s check-in', el: () => navLink('today'), text: 'Each morning: who was absent and why, who left, whose notes aren’t signed, and a green “Up to date” once the day is done.' },
  { title: 'Board summary and reports', el: () => (isPhone() ? document.querySelector('.tabs .more') : navLink('board')),
    text: () => isPhone() ? 'Under More: the Board summary (a month against the month before, ready to print or email), Money, and Build a report with Excel.' : 'A month against the month before, ready to print or email. Build a report, just below, makes any report with Excel and CSV.' },
  { title: 'Refresh', el: () => document.querySelector('.top .refresh'), text: 'Each page loads fresh from LightningStep when you open it. Refresh pulls everything again.' },
  { title: 'Light or dark', el: () => APP.themeBtn, text: 'Tap here for Light, Dark, or Match this device to follow your phone’s or computer’s own setting. Your choice stays on this device.' },
  { title: 'Ask for a change', el: () => APP.fbBtn, text: 'Want something added, or did something look wrong? Tap here to tell Mendy. Type it, add a screenshot, or record a voice memo.' },
  { title: 'See this again anytime', el: () => APP.helpBtn, text: 'Tap the question mark to go through this tour again.' }
];
const TOUR = { on: false, i: 0, stops: [], el: null, box: null, offered: false, run: 0, inert: [], ro: null, rt: 0, w: 0 };
const tourSeen = () => store.get(TOUR_KEY) === TOUR_VERSION;
function waitFor(f, ms) {
  return new Promise(res => { const t0 = Date.now(); (function tick() { let v = null; try { v = f(); } catch (e) { v = null; } if (v || Date.now() - t0 > ms) return res(v || null); setTimeout(tick, 150); })(); });
}
// First visit: start once Home has drawn. Any page: the question mark starts it (it opens Home first).
function maybeStartTour() { if (TOUR.offered || TOUR.on || tourSeen() || APP.page !== 'home') return; TOUR.offered = true; setTimeout(() => { if (APP.page === 'home' && !TOUR.on && !tourSeen()) startTour(); }, 700); }
async function startTour() {
  if (TOUR.on) return;
  const run = ++TOUR.run; TOUR.on = true; toggleSheet(false); closeThemeMenu(false);
  if (APP.page !== 'home') go('home', { p: APP.period });
  const ready = await waitFor(() => (run !== TOUR.run || APP.page === 'home' && shown(document.querySelector('#ceo-main .tiles')) ? true : null), 25000);
  if (run !== TOUR.run) return;
  // She moved to another page (or Home couldn't load) while it waited: don't build the tour there.
  if (!ready || APP.page !== 'home') { TOUR.on = false; if (!ready) toast('The tour needs Home to finish loading. Try the question mark again in a moment.', 3500); return; }
  closeThemeMenu(false);
  window.scrollTo(0, 0);
  // Malky's line fills in a moment after the tiles. Keep its stop while it's still loading; tourShow skips it then if
  // it didn't turn green. Every other stop needs its feature on screen now.
  TOUR.stops = TOUR_STOPS.filter(s => !s.el || shown(s.el()) || (s.optional && WEB && document.querySelector('#ceo-main .tiles .mk.wait')));
  const hole = $$('div', { cls: 'tour-hole none' }), arrow = $$('div', { cls: 'tour-arrow', 'aria-hidden': 'true' });
  const card = $$('div', { cls: 'tour-card', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'tour-title', 'aria-describedby': 'tour-text' });
  const block = $$('div', { cls: 'tour-block', 'aria-hidden': 'true', onclick: e => e.stopPropagation() });
  const live = $$('div', { cls: 'tour-live', 'aria-live': 'polite', 'aria-atomic': 'true' }); // screen readers hear each step
  TOUR.box = { hole, arrow, card, block, live };
  document.body.append(block, hole, card, live);
  // The page behind the card can't be reached with Tab or clicks while the tour is open.
  TOUR.inert = [document.querySelector('header.top'), document.querySelector('.wrap'), document.querySelector('nav.tabs')].filter(Boolean);
  TOUR.inert.forEach(n => { n.inert = true; });
  TOUR.w = window.innerWidth; window.addEventListener('resize', tourResize); window.addEventListener('scroll', tourPlace, true); document.addEventListener('keydown', tourKey, true);
  // Numbers filling in can move the feature: keep the lit box and the card on it.
  try { TOUR.ro = new ResizeObserver(() => requestAnimationFrame(tourPlace)); TOUR.ro.observe(APP.main); } catch (e) { TOUR.ro = null; }
  tourShow(0);
}
// A rotated phone or a resized window can change which feature a stop points at (the side menu or the bottom tabs):
// find it again, with its words, once the size settles.
function tourResize() {
  tourPlace(); const w = window.innerWidth; if (w === TOUR.w) return;
  clearTimeout(TOUR.rt); TOUR.rt = setTimeout(() => { if (TOUR.on) { TOUR.w = window.innerWidth; tourShow(TOUR.i, 0, true); } }, 250);
}
function tourKey(e) {
  if (!TOUR.on) return;
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); endTour(); }
  else if (e.key === 'ArrowRight') { e.preventDefault(); tourShow(TOUR.i + 1, 1); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); tourShow(TOUR.i - 1, -1); }
}
function endTour(quiet) {
  if (TOUR.box) store.set(TOUR_KEY, TOUR_VERSION); // seen once a card has shown; a tour cut off while loading isn't
  TOUR.run++;
  if (TOUR.box) Object.values(TOUR.box).forEach(n => n.remove());
  TOUR.inert.forEach(n => { n.inert = false; }); TOUR.inert = [];
  if (TOUR.ro) { TOUR.ro.disconnect(); TOUR.ro = null; } clearTimeout(TOUR.rt);
  window.removeEventListener('resize', tourResize); window.removeEventListener('scroll', tourPlace, true); document.removeEventListener('keydown', tourKey, true);
  TOUR.on = false; TOUR.box = null; TOUR.el = null;
  if (!quiet && APP.helpBtn) APP.helpBtn.focus();
}
function tourShow(i, dir, again) {
  if (!TOUR.on || !TOUR.box) return;
  if (i < 0) i = 0;
  if (i >= TOUR.stops.length) return endTour();
  // The Malky stop is kept while its line loads; leave it out once the line has settled without turning green, or when
  // its turn comes and it isn't there.
  const settled = !document.querySelector('#ceo-main .tiles .mk.wait');
  for (let k = TOUR.stops.length - 1; k >= 0; k--) {
    const st = TOUR.stops[k];
    if (st.optional && !shown(st.el()) && (settled || k === i)) { TOUR.stops.splice(k, 1); if (k < i || (k === i && dir < 0)) i--; }
  }
  if (i < 0) i = 0;
  if (i >= TOUR.stops.length) return endTour();
  TOUR.i = i; const s = TOUR.stops[i]; const n = TOUR.stops.length;
  let el = s.el ? s.el() : null; if (el && !shown(el)) el = null;
  TOUR.el = el;
  // Bring it into view first (the top bar and the phone's tabs stay put on their own).
  if (el && !el.closest('.top') && !el.closest('.tabs')) {
    const r = el.getBoundingClientRect(), topBar = document.querySelector('.top'), tb = topBar ? topBar.getBoundingClientRect().bottom : 0;
    const bottomBar = isPhone() && document.querySelector('.tabs') ? document.querySelector('.tabs').getBoundingClientRect().height : 0;
    if (r.top < tb + 8 || r.bottom > window.innerHeight - bottomBar - 8) window.scrollBy(0, r.top - tb - Math.max(16, (window.innerHeight - tb - bottomBar - Math.min(r.height, 300)) / 3));
  }
  const { card, arrow, live } = TOUR.box;
  const had = card.contains(document.activeElement) ? document.activeElement.dataset.k : null;
  card.textContent = '';
  const last = i === n - 1;
  const dots = $$('div', { cls: 'tour-dots', 'aria-hidden': 'true' }, Array.from({ length: n }, (_, k) => $$('i', { cls: k === i ? 'on' : '' })));
  const next = $$('button', { cls: 'btn main', type: 'button', 'data-k': 'next', onclick: () => tourShow(i + 1, 1) }, last ? 'Done' : 'Next');
  const words = textOf(s.text);
  // The arrow stays a direct child of the card so it shows past the edge; only the inside scrolls on a short screen.
  card.append(arrow, $$('div', { cls: 'tour-body' }, $$('button', { cls: 'tour-x', type: 'button', 'data-k': 'x', 'aria-label': 'Close the tour', onclick: () => endTour() }, '×'),
    $$('h3', { id: 'tour-title', text: s.title }), $$('p', { id: 'tour-text', text: words }), dots,
    $$('div', { cls: 'tour-row' }, $$('span', { cls: 'tour-n', text: (i + 1) + ' of ' + n }), i > 0 ? $$('button', { cls: 'btn', type: 'button', 'data-k': 'back', onclick: () => tourShow(i - 1, -1) }, 'Back') : $$('button', { cls: 'btn', type: 'button', 'data-k': 'skip', onclick: () => endTour() }, 'Skip'), next)));
  if (!again) live.textContent = 'Step ' + (i + 1) + ' of ' + n + '. ' + s.title + '. ' + words;
  tourPlace();
  const keep = again && had ? card.querySelector('[data-k="' + had + '"]') : null;
  (keep || next).focus({ preventScroll: true });
}
// Puts the lit-up box on the feature and the card beside it, with the arrow on the card's edge lined up with the
// feature's middle. Tries below, above, right, left, in that order, and keeps the card on screen.
function tourPlace() {
  if (!TOUR.on || !TOUR.box) return;
  const { hole, card, arrow } = TOUR.box, el = TOUR.el, vw = document.documentElement.clientWidth, vh = window.innerHeight, M = 12, GAP = 16, PAD = 6;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  if (!el || !shown(el)) {
    hole.className = 'tour-hole none'; hole.removeAttribute('style'); arrow.style.display = 'none';
    card.style.left = Math.max(M, (vw - card.offsetWidth) / 2) + 'px'; card.style.top = Math.max(M, (vh - card.offsetHeight) / 2.4) + 'px'; card.dataset.side = 'none'; return;
  }
  const cw = card.offsetWidth, ch = card.offsetHeight;
  const boxOf = e => { const b = e.getBoundingClientRect(); return { left: clamp(b.left - PAD, 2, vw - 2), top: clamp(b.top - PAD, 2, vh - 2), right: clamp(b.right + PAD, 2, vw - 2), bottom: clamp(b.bottom + PAD, 2, vh - 2) }; };
  const roomOf = r => ({ bottom: vh - r.bottom, top: r.top, right: vw - r.right, left: r.left });
  const fitsIn = (room, sd) => (sd === 'bottom' || sd === 'top' ? room[sd] >= ch + GAP + M : room[sd] >= cw + GAP + M);
  // A feature too big to leave room for the card on any side (the four number boxes on a phone): point at its first
  // part instead, so the arrow always lands on what the card talks about.
  let t = el, r = boxOf(t), room = roomOf(r);
  while (!['bottom', 'top', 'right', 'left'].some(sd => fitsIn(room, sd)) && t.firstElementChild && shown(t.firstElementChild)) { t = t.firstElementChild; r = boxOf(t); room = roomOf(r); }
  hole.className = 'tour-hole'; Object.assign(hole.style, { left: r.left + 'px', top: r.top + 'px', width: (r.right - r.left) + 'px', height: (r.bottom - r.top) + 'px' });
  arrow.style.display = '';
  const side = ['bottom', 'top', 'right', 'left'].find(sd => fitsIn(room, sd)) || (room.bottom >= room.top ? 'bottom' : 'top');
  const cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2;
  let x, y;
  if (side === 'bottom' || side === 'top') { x = clamp(cx - cw / 2, M, vw - cw - M); y = side === 'bottom' ? r.bottom + GAP : r.top - GAP - ch; y = clamp(y, M, vh - ch - M); }
  else { y = clamp(cy - ch / 2, M, vh - ch - M); x = side === 'right' ? r.right + GAP : r.left - GAP - cw; }
  card.style.left = Math.round(x) + 'px'; card.style.top = Math.round(y) + 'px'; card.dataset.side = side;
  const H = 8; // half the arrow square
  if (side === 'bottom' || side === 'top') { arrow.style.left = Math.round(clamp(cx - x - H, 10, cw - 26)) + 'px'; arrow.style.top = (side === 'bottom' ? -H : ch - H) + 'px'; }
  else { arrow.style.top = Math.round(clamp(cy - y - H, 10, ch - 26)) + 'px'; arrow.style.left = (side === 'right' ? -H : cw - H) + 'px'; }
}
