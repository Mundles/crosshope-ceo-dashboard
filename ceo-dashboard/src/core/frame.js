
// ---------- the dashboard page (on LightningStep's robots.txt page, opened at #ceo/...) ----------
const APP = { page: 'home', period: 'month', params: new URLSearchParams(), loadedAt: null, main: null, nav: null, tabs: null, seg: null, upd: null, timers: [], themeBtn: null, helpBtn: null, fbBtn: null };
const PAGES = [
  { id: 'home', name: 'Home', icon: 'home', period: true },
  { id: 'today', name: "Today's check-in", icon: 'today' },
  { id: 'attendance', name: 'Attendance', icon: 'attend', period: true },
  { id: 'census', name: 'Census and stays', icon: 'census' },
  { id: 'money', name: 'Money and follow-through', icon: 'money' },
  { id: 'board', name: 'Board summary', icon: 'board' },
  { id: 'report', name: 'Build a report', icon: 'report' },
  // 0.9.0: the requests sent with the feature/problem button, from Mendy's mailbox. Only he sees this page.
  { id: 'requests', name: 'Requests', icon: 'inbox', admin: true }
];
// 0.5.0: on a phone the side menu becomes tabs at the bottom; the rest of the pages sit under More.
const TABS = [['home', 'Home', 'home'], ['today', 'Check-in', 'today'], ['attendance', 'Attendance', 'attend'], ['census', 'Census', 'census']];
const SAVED_KEY = 'ceoDashSavedReports'; // report settings only (dates, programs, split). Never patient data.
const savedReports = () => { try { return JSON.parse(localStorage.getItem(SAVED_KEY) || '[]') || []; } catch (e) { return []; } };
const setSavedReports = L => { try { localStorage.setItem(SAVED_KEY, JSON.stringify(L.slice(0, 20))); } catch (e) {} };
const hashFor = (page, params) => { const q = new URLSearchParams(params || {}).toString(); return '#ceo/' + page + (q ? '?' + q : ''); };
function go(page, params) { const h = hashFor(page, params); if (location.hash === h) route(); else location.hash = h; }
function parseHash() {
  const m = location.hash.match(/^#ceo\/?([a-z]*)\??(.*)$/); const page = m && PAGES.some(p => p.id === m[1]) ? m[1] : 'home';
  const params = new URLSearchParams(m ? m[2] : ''); const p = params.get('p');
  return { page, params, period: PERIOD_KEYS.includes(p) ? p : null };
}
function firstName() { return (SESSION.user || '').split(' ')[0] || ''; }
function greeting() { const h = new Date().getHours(); return (h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening') + (firstName() ? ', ' + firstName() : ''); }

function buildFrame() {
  document.title = 'CEO Dashboard · CrossHope';
  if (!WEB) { // the web app's own page already has its head (icons, home-screen settings)
    document.head.innerHTML = '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>CEO Dashboard · CrossHope</title>';
    const fav = document.createElement('link'); fav.rel = 'icon'; fav.type = 'image/svg+xml'; fav.href = 'data:image/svg+xml,' + encodeURIComponent(STAR_ICON_SVG); document.head.append(fav);
  }
  document.head.append($$('style', {}, CSS));
  applyTheme(); watchTheme();
  document.body.innerHTML = ''; document.body.removeAttribute('style');
  APP.seg = $$('div', { cls: 'seg', role: 'group', 'aria-label': 'Time period' });
  APP.upd = $$('span', { cls: 'upd' });
  const refresh = $$('button', { cls: 'btn refresh', type: 'button', 'aria-label': 'Refresh', onclick: () => { clearCache(); route(); } }, svgIcon(ICON.refresh, 16), $$('span', { cls: 'lbl', text: 'Refresh' }));
  APP.themeBtn = $$('button', { cls: 'ibtn theme', type: 'button', onclick: toggleThemeMenu });
  APP.helpBtn = $$('button', { cls: 'ibtn help', type: 'button', 'aria-label': 'Take the tour', title: 'Take the tour', onclick: startTour }, svgIcon(ICON.help, 20));
  // 0.9.0: "Request a feature or report a problem", next to the question mark on every page (web app only).
  APP.fbBtn = WEB ? $$('button', { cls: 'ibtn fb', type: 'button', 'aria-label': 'Request a feature or report a problem', title: 'Request a feature or report a problem', onclick: fbOpen }, svgIcon(ICON.chat, 20)) : null;
  applyTheme();
  APP.refreshBtn = refresh;
  const top = $$('header', { cls: 'top' }, $$('a', { cls: 'brand', href: hashFor('home', { p: APP.period }), 'aria-label': 'CrossHope CEO Dashboard home' }, LOGO(), $$('span', { cls: 'chip', text: 'CEO Dashboard' })), $$('div', { cls: 'sp' }), APP.seg, APP.upd, refresh, APP.themeBtn, APP.fbBtn, APP.helpBtn);
  APP.nav = $$('nav', { cls: 'side', 'aria-label': 'Dashboard pages' });
  APP.main = $$('main', { id: 'ceo-main' });
  APP.tabs = $$('nav', { cls: 'tabs', 'aria-label': 'Main pages' });
  const scrim = $$('div', { cls: 'scrim', 'aria-hidden': 'true', onclick: () => toggleSheet(false) });
  document.body.append(top, $$('div', { cls: 'wrap' }, APP.nav, APP.main), scrim, APP.tabs);
  window.addEventListener('hashchange', route);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('sheet')) toggleSheet(false); });
}
// The More sheet on a phone: the side menu slides up over the page.
function toggleSheet(open) {
  const on = open == null ? !document.body.classList.contains('sheet') : !!open;
  document.body.classList.toggle('sheet', on);
  const b = APP.tabs && APP.tabs.querySelector('.more'); if (b) b.setAttribute('aria-expanded', String(on));
}
function paintTabs() {
  const t = APP.tabs; if (!t) return; t.innerHTML = '';
  TABS.forEach(([id, name, icon]) => { const pg = PAGES.find(p => p.id === id); t.append($$('a', { href: hashFor(id, pg.period ? { p: APP.period } : null), 'aria-current': APP.page === id ? 'page' : null }, svgIcon(ICON[icon], 22), $$('span', { text: name }))); });
  const inMore = !TABS.some(x => x[0] === APP.page);
  t.append($$('button', { type: 'button', cls: 'more', 'aria-haspopup': 'true', 'aria-expanded': String(document.body.classList.contains('sheet')), 'aria-current': inMore ? 'page' : null, onclick: () => toggleSheet() }, svgIcon(ICON.more, 22), $$('span', { text: 'More' })));
}
function paintNav() {
  const n = APP.nav; n.innerHTML = '';
  PAGES.filter(p => !p.admin || SESSION.admin).forEach(p => n.append($$('a', { href: hashFor(p.id, p.period ? { p: APP.period } : null), 'aria-current': APP.page === p.id ? 'page' : null }, svgIcon(ICON[p.icon], 18), p.name)));
  const saved = savedReports();
  if (saved.length) { n.append($$('div', { cls: 'div' }), $$('div', { cls: 'lbl', text: 'Your saved reports' })); saved.forEach(s => n.append($$('a', { cls: 'saved', href: hashFor('report', { saved: s.id }) }, s.name))); }
  n.append($$('div', { cls: 'div' }), WEB ? $$('a', { href: lsHref('/home'), target: '_blank', rel: 'noopener' }, svgIcon(ICON.ext, 18), 'Open LightningStep') : $$('a', { href: '/home' }, svgIcon(ICON.back, 18), 'Back to LightningStep'),
    $$('p', { cls: 'note', text: (SESSION.user ? 'Signed in as ' + SESSION.user + '. ' : '') + 'Read only: nothing here changes LightningStep.' }));
  paintTabs();
}
function paintSeg(show) {
  APP.seg.innerHTML = ''; APP.seg.style.display = show ? '' : 'none'; if (!show) return;
  PERIOD_KEYS.forEach(k => APP.seg.append($$('button', { type: 'button', 'aria-pressed': String(APP.period === k), text: periodRange(k).label, onclick: () => { APP.period = k; go(APP.page, Object.assign(Object.fromEntries(APP.params), { p: k })); } })));
}
function stamp() { APP.loadedAt = new Date(); APP.upd.textContent = 'Updated ' + time12(APP.loadedAt); if (APP.refreshBtn) APP.refreshBtn.title = 'Refresh (updated ' + time12(APP.loadedAt) + ')'; }
function showError(e) {
  APP.main.innerHTML = '';
  if (e && e.signedOut && WEB) APP.main.append($$('div', { cls: 'banner', role: 'alert' }, 'Your Microsoft sign-in ended. ', $$('a', { href: mkSignInHref(), onclick: mkRemember, text: 'Sign in again' }), '.'));
  else if (e && e.signedOut) APP.main.append($$('div', { cls: 'banner', role: 'alert' }, 'LightningStep signed you out. ', $$('a', { href: '/home', target: '_blank', rel: 'noopener', text: 'Sign in to LightningStep' }), ', then click Refresh here.'));
  else APP.main.append($$('div', { cls: 'banner', role: 'alert', text: 'Something didn’t load: ' + ((e && e.message) || e) + '. Press Refresh. If it keeps happening, tell Mendy.' }));
}
let ROUTE_N = 0;
async function route() {
  const h = parseHash(); APP.page = h.page; APP.params = h.params; if (h.period) APP.period = h.period;
  if (TOUR.on && APP.page !== 'home') endTour(true); // the browser's Back (or a link) left Home mid-tour
  closeThemeMenu(false);
  APP.timers.forEach(t => clearInterval(t)); APP.timers = [];
  const me = ++ROUTE_N; const page = PAGES.find(p => p.id === APP.page); toggleSheet(false);
  paintSeg(!!page.period); paintNav();
  APP.main.innerHTML = ''; APP.main.append(loadingBox());
  try {
    await boot(); paintNav();
    if (page.admin && !SESSION.admin) { go('home', { p: APP.period }); return; }
    const box = $$('div'); await RENDER[APP.page](box);
    if (me !== ROUTE_N) return;
    APP.main.innerHTML = ''; APP.main.append(box); stamp(); if (!TOUR.on) window.scrollTo(0, 0);
    maybeStartTour();
  } catch (e) { if (me === ROUTE_N) showError(e); console.error(e); }
}
const RENDER = {};
const foot = t => $$('p', { cls: 'foot', text: t + ' CEO Dashboard ' + VERSION + '.' });
