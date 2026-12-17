
// ---------- start ----------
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
