
// ---------- the dashboard page (on LightningStep's robots.txt page, opened at #ceo/...) ----------
const APP = { page: 'home', period: 'month', params: new URLSearchParams(), loadedAt: null, main: null, nav: null, seg: null, upd: null, timers: [] };
const PAGES = [
  { id: 'home', name: 'Home', icon: 'home', period: true },
  { id: 'today', name: "Today's check-in", icon: 'today' },
  { id: 'attendance', name: 'Attendance', icon: 'attend', period: true },
  { id: 'census', name: 'Census and stays', icon: 'census' },
  { id: 'money', name: 'Money and follow-through', icon: 'money' },
  { id: 'board', name: 'Board summary', icon: 'board' },
  { id: 'report', name: 'Build a report', icon: 'report' }
];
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
  document.head.innerHTML = '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>CEO Dashboard · CrossHope</title>';
  const fav = document.createElement('link'); fav.rel = 'icon'; fav.href = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 30"><rect width="30" height="30" rx="8" fill="#1E3557"/><path d="M15 7v16M7 15h16" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>'); document.head.append(fav);
  document.head.append($$('style', {}, CSS));
  document.body.innerHTML = ''; document.body.removeAttribute('style');
  APP.seg = $$('div', { cls: 'seg', role: 'group', 'aria-label': 'Time period' });
  APP.upd = $$('span', { cls: 'upd' });
  const refresh = $$('button', { cls: 'btn', type: 'button', onclick: () => { clearCache(); route(); } }, svgIcon(ICON.refresh, 16), 'Refresh');
  const top = $$('header', { cls: 'top' }, $$('a', { cls: 'brand', href: hashFor('home', { p: APP.period }), 'aria-label': 'CrossHope CEO Dashboard home' }, LOGO(), $$('span', { cls: 'chip', text: 'CEO Dashboard' })), $$('div', { cls: 'sp' }), APP.seg, APP.upd, refresh);
  APP.nav = $$('nav', { cls: 'side', 'aria-label': 'Dashboard pages' });
  APP.main = $$('main', { id: 'ceo-main' });
  document.body.append(top, $$('div', { cls: 'wrap' }, APP.nav, APP.main));
  window.addEventListener('hashchange', route);
}
function paintNav() {
  const n = APP.nav; n.innerHTML = '';
  PAGES.forEach(p => n.append($$('a', { href: hashFor(p.id, p.period ? { p: APP.period } : null), 'aria-current': APP.page === p.id ? 'page' : null }, svgIcon(ICON[p.icon], 18), p.name)));
  const saved = savedReports();
  if (saved.length) { n.append($$('div', { cls: 'div' }), $$('div', { cls: 'lbl', text: 'Your saved reports' })); saved.forEach(s => n.append($$('a', { cls: 'saved', href: hashFor('report', { saved: s.id }) }, s.name))); }
  n.append($$('div', { cls: 'div' }), $$('a', { href: '/home' }, svgIcon(ICON.back, 18), 'Back to LightningStep'),
    $$('p', { cls: 'note', text: (SESSION.user ? 'Signed in as ' + SESSION.user + '. ' : '') + 'Read only: nothing here changes LightningStep.' }));
}
function paintSeg(show) {
  APP.seg.innerHTML = ''; APP.seg.style.display = show ? '' : 'none'; if (!show) return;
  PERIOD_KEYS.forEach(k => APP.seg.append($$('button', { type: 'button', 'aria-pressed': String(APP.period === k), text: periodRange(k).label, onclick: () => { APP.period = k; go(APP.page, Object.assign(Object.fromEntries(APP.params), { p: k })); } })));
}
function stamp() { APP.loadedAt = new Date(); APP.upd.textContent = 'Updated ' + time12(APP.loadedAt); }
function showError(e) {
  APP.main.innerHTML = '';
  if (e && e.signedOut) APP.main.append($$('div', { cls: 'banner', role: 'alert' }, 'LightningStep signed you out. ', $$('a', { href: '/home', target: '_blank', rel: 'noopener', text: 'Sign in to LightningStep' }), ', then click Refresh here.'));
  else APP.main.append($$('div', { cls: 'banner', role: 'alert', text: 'Something didn’t load: ' + ((e && e.message) || e) + '. Click Refresh. If it keeps happening, tell Mendy.' }));
}
let ROUTE_N = 0;
async function route() {
  const h = parseHash(); APP.page = h.page; APP.params = h.params; if (h.period) APP.period = h.period;
  APP.timers.forEach(t => clearInterval(t)); APP.timers = [];
  const me = ++ROUTE_N; const page = PAGES.find(p => p.id === APP.page);
  paintSeg(!!page.period); paintNav();
  APP.main.innerHTML = ''; APP.main.append(loadingBox());
  try {
    await boot(); paintNav();
    const box = $$('div'); await RENDER[APP.page](box);
    if (me !== ROUTE_N) return;
    APP.main.innerHTML = ''; APP.main.append(box); stamp(); window.scrollTo(0, 0);
  } catch (e) { if (me === ROUTE_N) showError(e); console.error(e); }
}
const RENDER = {};
const foot = t => $$('p', { cls: 'foot', text: t + ' CEO Dashboard ' + VERSION + '.' });
