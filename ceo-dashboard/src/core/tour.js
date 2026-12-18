
// ---------- light and dark, and the tour (0.8.0) ----------
// Mendy's ask (18 Dec 2026): a moon/sun switch for dark and light, short tour cards with arrows to the features when
// Abigail signs on the first time, and a question-mark button to see the tour again anytime.
// Two settings are kept in this browser only (localStorage), never patient data: the light/dark choice and whether
// the tour was seen. With no choice made, the page follows the phone's or computer's own light/dark setting.
const THEME_KEY = 'ceoDashTheme', TOUR_KEY = 'ceoDashTourSeen', TOUR_VERSION = '1';
const store = {
  get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* storage off: the choice lasts this visit only */ } }
};
const darkQuery = () => { try { return window.matchMedia('(prefers-color-scheme: dark)'); } catch (e) { return null; } };
function themeNow() { const s = store.get(THEME_KEY); if (s === 'dark' || s === 'light') return s; const q = darkQuery(); return q && q.matches ? 'dark' : 'light'; }
function applyTheme() {
  const t = themeNow(); document.documentElement.setAttribute('data-theme', t);
  if (WEB) { let m = document.querySelector('meta[name="theme-color"]'); if (!m) { m = document.createElement('meta'); m.setAttribute('name', 'theme-color'); document.head.append(m); } m.setAttribute('content', t === 'dark' ? '#162033' : '#FFFFFF'); }
  const b = APP.themeBtn;
  if (b) { b.textContent = ''; b.append(svgIcon(t === 'dark' ? ICON.sun : ICON.moon, 18)); const w = t === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'; b.setAttribute('aria-label', w); b.title = w; }
}
function toggleTheme() { store.set(THEME_KEY, themeNow() === 'dark' ? 'light' : 'dark'); applyTheme(); if (TOUR.on) tourPlace(); }
function watchTheme() { const q = darkQuery(); if (q && q.addEventListener) q.addEventListener('change', () => { if (!store.get(THEME_KEY)) applyTheme(); }); }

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
  { title: 'Light or dark', el: () => APP.themeBtn, text: 'Tap the moon for dark mode, the sun for light. Your choice stays on this device.' },
  { title: 'See this again anytime', el: () => APP.helpBtn, text: 'Tap the question mark to go through this tour again.' }
];
const TOUR = { on: false, i: 0, stops: [], el: null, box: null, offered: false };
const tourSeen = () => store.get(TOUR_KEY) === TOUR_VERSION;
function waitFor(f, ms) {
  return new Promise(res => { const t0 = Date.now(); (function tick() { let v = null; try { v = f(); } catch (e) { v = null; } if (v || Date.now() - t0 > ms) return res(v || null); setTimeout(tick, 150); })(); });
}
// First visit: start once Home has drawn. Any page: the question mark starts it (it opens Home first).
function maybeStartTour() { if (TOUR.offered || TOUR.on || tourSeen() || APP.page !== 'home') return; TOUR.offered = true; setTimeout(() => { if (APP.page === 'home') startTour(); }, 700); }
async function startTour() {
  if (TOUR.on) return;
  TOUR.on = true; toggleSheet(false);
  if (APP.page !== 'home') go('home', { p: APP.period });
  const ready = await waitFor(() => (APP.page === 'home' && shown(document.querySelector('#ceo-main .tiles')) ? true : null), 25000);
  if (!ready) { TOUR.on = false; toast('The tour needs Home to finish loading. Try the question mark again in a moment.', 3500); return; }
  window.scrollTo(0, 0);
  // Malky's line fills in a moment after the tiles; give it a few seconds, then leave its stop out if it isn't there.
  if (WEB) await waitFor(() => document.querySelector('#ceo-main .tiles .mk.ok'), 6000);
  TOUR.stops = TOUR_STOPS.filter(s => !s.el || shown(s.el()));
  const hole = $$('div', { cls: 'tour-hole none' }), arrow = $$('div', { cls: 'tour-arrow', 'aria-hidden': 'true' });
  const card = $$('div', { cls: 'tour-card', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'tour-title' });
  const block = $$('div', { cls: 'tour-block', 'aria-hidden': 'true', onclick: e => e.stopPropagation() });
  TOUR.box = { hole, arrow, card, block };
  document.body.append(block, hole, card);
  window.addEventListener('resize', tourPlace); window.addEventListener('scroll', tourPlace, true); document.addEventListener('keydown', tourKey, true);
  tourShow(0);
}
function tourKey(e) {
  if (!TOUR.on) return;
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); endTour(); }
  else if (e.key === 'ArrowRight') { e.preventDefault(); tourShow(TOUR.i + 1); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); tourShow(TOUR.i - 1); }
}
function endTour() {
  store.set(TOUR_KEY, TOUR_VERSION);
  if (TOUR.box) Object.values(TOUR.box).forEach(n => n.remove());
  window.removeEventListener('resize', tourPlace); window.removeEventListener('scroll', tourPlace, true); document.removeEventListener('keydown', tourKey, true);
  TOUR.on = false; TOUR.box = null; TOUR.el = null;
  if (APP.helpBtn) APP.helpBtn.focus();
}
function tourShow(i) {
  if (!TOUR.on) return;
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
  const { card, arrow } = TOUR.box; card.textContent = '';
  const last = i === n - 1;
  const dots = $$('div', { cls: 'tour-dots', 'aria-hidden': 'true' }, Array.from({ length: n }, (_, k) => $$('i', { cls: k === i ? 'on' : '' })));
  const next = $$('button', { cls: 'btn main', type: 'button', onclick: () => tourShow(i + 1) }, last ? 'Done' : 'Next');
  card.append(arrow, $$('button', { cls: 'tour-x', type: 'button', 'aria-label': 'Close the tour', onclick: endTour }, '×'),
    $$('h3', { id: 'tour-title', text: s.title }), $$('p', { text: textOf(s.text) }), dots,
    $$('div', { cls: 'tour-row' }, $$('span', { cls: 'tour-n', text: (i + 1) + ' of ' + n }), i > 0 ? $$('button', { cls: 'btn', type: 'button', onclick: () => tourShow(i - 1) }, 'Back') : $$('button', { cls: 'btn', type: 'button', onclick: endTour }, 'Skip'), next));
  tourPlace(); next.focus({ preventScroll: true });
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
