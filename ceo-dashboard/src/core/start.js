
// ---------- start ----------
// 0.6.1: after "Sign in again", App Service comes back to /#token=<its session token>. Take that out of the address bar
// and history at once, and go back to the page the person was on (only the page's name is kept, for this tab).
if (WEB && /^#token=/.test(location.hash)) { let back = '#ceo'; try { back = sessionStorage.getItem('ceo-after-signin') || back; sessionStorage.removeItem('ceo-after-signin'); } catch (e) { /* storage off */ } if (!/^#ceo(\/[a-z]+)?(\?[\w=&%.-]*)?$/.test(back)) back = '#ceo'; history.replaceState(null, '', location.pathname + back); }
if (WEB) { buildFrame(); route(); return; }
// On robots.txt the dashboard runs only when the address ends in #ceo... (other CrossHope tools use robots.txt too).
if (location.pathname === '/robots.txt') {
  let started = false;
  const start = () => { if (started || !/^#ceo/.test(location.hash)) return; started = true; window.removeEventListener('hashchange', start); buildFrame(); route(); };
  if (/^#ceo/.test(location.hash)) start(); else window.addEventListener('hashchange', start);
  return;
}
launcher();
})();
